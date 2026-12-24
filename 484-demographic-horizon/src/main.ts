import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { PyramidRenderer } from './renderer';
import {
  CAPACITY_PER_POINT,
  advanceDecade,
  allocateSector,
  applyPolicy,
  computeFinalGrade,
  createInitialState,
  formatPop,
} from './simulation';
import type { SectorId, SimState } from './types';

interface SavedRecord {
  bestScore: number;
  bestGrade: string;
}

const DEFAULT_RECORD: SavedRecord = { bestScore: 0, bestGrade: '—' };

class DemographicHorizonGame {
  private state: SimState;
  private renderer: PyramidRenderer;
  private audio: GameAudio;
  private paused = false;
  private rafId = 0;
  private lastTs = 0;
  private lastGamepadButtons: boolean[] = [];

  // DOM refs
  private canvas: HTMLCanvasElement;
  private hudYear: HTMLElement;
  private hudStage: HTMLElement;
  private hudRound: HTMLElement;
  private hudPop: HTMLElement;
  private hudLife: HTMLElement;
  private hudStability: HTMLElement;
  private hudScore: HTMLElement;
  private budgetBadge: HTMLElement;
  private depYouth: HTMLElement;
  private depElderly: HTMLElement;
  private depTotal: HTMLElement;
  private sectorList: HTMLElement;
  private reportStrip: HTMLElement;
  private onboardingBar: HTMLElement;
  private btnForecast: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnAdvance: HTMLButtonElement;
  private overlayTitle: HTMLElement;
  private titleBest: HTMLElement;
  private overlayEvent: HTMLElement;
  private eventCard: HTMLElement;
  private eventBadge: HTMLElement;
  private eventTitle: HTMLElement;
  private eventDesc: HTMLElement;
  private eventImpact: HTMLElement;
  private overlayPolicy: HTMLElement;
  private policyKicker: HTMLElement;
  private policyGrid: HTMLElement;
  private overlayGameOver: HTMLElement;
  private summaryKicker: HTMLElement;
  private summaryGrade: HTMLElement;
  private summaryTitle: HTMLElement;
  private summaryVerdict: HTMLElement;
  private summaryGrid: HTMLElement;

  constructor() {
    this.canvas = document.getElementById('pyramid-canvas') as HTMLCanvasElement;
    this.hudYear = document.getElementById('hud-year')!;
    this.hudStage = document.getElementById('hud-stage')!;
    this.hudRound = document.getElementById('hud-round')!;
    this.hudPop = document.getElementById('hud-pop')!;
    this.hudLife = document.getElementById('hud-life')!;
    this.hudStability = document.getElementById('hud-stability')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.budgetBadge = document.getElementById('budget-badge')!;
    this.depYouth = document.getElementById('dep-youth')!;
    this.depElderly = document.getElementById('dep-elderly')!;
    this.depTotal = document.getElementById('dep-total')!;
    this.sectorList = document.getElementById('sector-list')!;
    this.reportStrip = document.getElementById('report-strip')!;
    this.onboardingBar = document.getElementById('onboarding-bar')!;
    this.btnForecast = document.getElementById('btn-forecast') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnAdvance = document.getElementById('btn-advance') as HTMLButtonElement;
    this.overlayTitle = document.getElementById('overlay-title')!;
    this.titleBest = document.getElementById('title-best')!;
    this.overlayEvent = document.getElementById('overlay-event')!;
    this.eventCard = document.getElementById('event-card')!;
    this.eventBadge = document.getElementById('event-badge')!;
    this.eventTitle = document.getElementById('event-title')!;
    this.eventDesc = document.getElementById('event-desc')!;
    this.eventImpact = document.getElementById('event-impact')!;
    this.overlayPolicy = document.getElementById('overlay-policy')!;
    this.policyKicker = document.getElementById('policy-kicker')!;
    this.policyGrid = document.getElementById('policy-grid')!;
    this.overlayGameOver = document.getElementById('overlay-gameover')!;
    this.summaryKicker = document.getElementById('summary-kicker')!;
    this.summaryGrade = document.getElementById('summary-grade')!;
    this.summaryTitle = document.getElementById('summary-title')!;
    this.summaryVerdict = document.getElementById('summary-verdict')!;
    this.summaryGrid = document.getElementById('summary-grid')!;

    this.state = createInitialState();
    this.renderer = new PyramidRenderer(this.canvas);
    this.audio = new GameAudio();

    this.bindEvents();
    this.registerWindowHandle();
    this.syncUI();
  }

  async init(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    this.renderer.resize();
    void this.audio.preload();

    const saved = await loadState<SavedRecord>('demographic_horizon_best', DEFAULT_RECORD);
    if (saved && Number.isFinite(saved.bestScore) && saved.bestScore > 0) {
      this.state.bestScore = saved.bestScore;
      this.state.bestGrade = saved.bestGrade || '—';
      this.syncUI();
    }

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    const unlockAudio = () => {
      this.audio.unlockAndStartBgm();
      this.updateMuteButton();
    };

    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    // Start & Replay CTAs
    document.getElementById('btn-start')!.addEventListener('click', () => {
      unlockAudio();
      this.audio.playAdvance();
      this.startNewGame();
    });

    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      unlockAudio();
      this.audio.playAdvance();
      this.startNewGame();
    });

    // Onboarding tip dismiss
    document.getElementById('btn-dismiss-tip')!.addEventListener('click', () => {
      this.audio.playClick();
      this.state.onboardingDismissed = true;
      this.syncUI();
      this.renderer.resize();
    });

    // Forecast toggle
    this.btnForecast.addEventListener('click', () => {
      this.audio.playClick();
      this.state.showForecastOverlay = !this.state.showForecastOverlay;
      this.syncUI();
    });

    // Audio mute toggle
    this.btnMute.addEventListener('click', () => {
      unlockAudio();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    // Advance decade
    this.btnAdvance.addEventListener('click', () => {
      unlockAudio();
      this.handleAdvanceDecade();
    });

    // Event continue
    document.getElementById('btn-event-continue')!.addEventListener('click', () => {
      this.audio.playClick();
      this.dismissEvent();
    });

    // Canvas hover & tap cohort inspection
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state.screen !== 'playing') return;
      const hit = this.renderer.hitTestCohort(e.clientX, e.clientY);
      this.state.hoveredCohortIndex = hit;
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.state.hoveredCohortIndex = null;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing') return;
      const hit = this.renderer.hitTestCohort(e.clientX, e.clientY);
      if (hit !== null) {
        this.audio.playClick();
        this.state.selectedCohortIndex = this.state.selectedCohortIndex === hit ? null : hit;
      } else {
        this.state.selectedCohortIndex = null;
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        unlockAudio();
        this.audio.playAdvance();
        this.startNewGame();
        return;
      }
      if (this.state.screen === 'event' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.playClick();
        this.dismissEvent();
        return;
      }
      if (this.state.screen !== 'playing') return;

      const delta = e.shiftKey ? -1 : 1;
      if (e.key === '1' || e.key === '!') {
        this.handleAllocate('schools', delta);
      } else if (e.key === '2' || e.key === '@') {
        this.handleAllocate('jobs', delta);
      } else if (e.key === '3' || e.key === '#') {
        this.handleAllocate('healthcare', delta);
      } else if (e.key === 'f' || e.key === 'F') {
        this.audio.playClick();
        this.state.showForecastOverlay = !this.state.showForecastOverlay;
        this.syncUI();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handleAdvanceDecade();
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.lastGamepadButtons[idx]);
      return now && !prev;
    };

    if (this.state.screen === 'title' && pressed(0)) {
      this.audio.unlockAndStartBgm();
      this.startNewGame();
    } else if (this.state.screen === 'event' && pressed(0)) {
      this.dismissEvent();
    } else if (this.state.screen === 'playing') {
      if (pressed(2)) this.handleAllocate('schools', 1);    // X
      if (pressed(3)) this.handleAllocate('jobs', 1);       // Y
      if (pressed(1)) this.handleAllocate('healthcare', 1); // B
      if (pressed(0) || pressed(9)) this.handleAdvanceDecade(); // A / Start
    }

    this.lastGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  startNewGame(): void {
    const bestScore = this.state.bestScore;
    const bestGrade = this.state.bestGrade;
    this.state = createInitialState(bestScore, bestGrade);
    this.state.screen = 'playing';
    this.syncUI();
    this.renderer.resize();
  }

  handleAllocate(sectorId: SectorId, delta: number): boolean {
    const ok = allocateSector(this.state, sectorId, delta);
    if (ok) {
      this.audio.playAllocate(delta > 0);
      navigator.vibrate?.(10);
      this.syncUI();
    }
    return ok;
  }

  handleAdvanceDecade(): void {
    if (this.state.screen !== 'playing') return;
    this.state.onboardingDismissed = true;
    this.state.selectedCohortIndex = null;

    const { overloadedSectors, triggeredEvent, ended } = advanceDecade(this.state);

    if (ended) {
      this.audio.playComplete();
      this.persistBestRecord();
    } else if (triggeredEvent || overloadedSectors.length > 0) {
      this.audio.playAlert();
      navigator.vibrate?.(25);
    } else {
      this.audio.playAdvance();
    }

    this.syncUI();
    this.renderer.resize();
  }

  dismissEvent(): void {
    if (this.state.screen !== 'event') return;
    this.state.activeEvent = null;
    if (this.state.availablePolicies.length > 0) {
      this.state.screen = 'policy';
    } else {
      this.state.screen = 'playing';
    }
    this.syncUI();
  }

  handlePickPolicy(policyId: string): void {
    const picked = applyPolicy(this.state, policyId);
    if (picked) {
      this.audio.playPolicy();
      navigator.vibrate?.(15);
      this.syncUI();
    }
  }

  private persistBestRecord(): void {
    const { grade } = computeFinalGrade(this.state);
    if (this.state.score > this.state.bestScore) {
      this.state.bestScore = this.state.score;
      this.state.bestGrade = grade;
      void saveState('demographic_horizon_best', {
        bestScore: this.state.bestScore,
        bestGrade: this.state.bestGrade,
      });
    }
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  private syncUI(): void {
    const s = this.state;

    // Top HUD
    this.hudYear.textContent = String(s.year);
    this.hudStage.textContent = `STAGE ${s.dtmStage} · ${s.dtmStageName}`;
    this.hudRound.textContent = `Decade ${Math.min(s.round, s.maxRounds)} / ${s.maxRounds}`;
    this.hudPop.textContent = formatPop(s.totalPop);
    this.hudLife.textContent = `${s.lifeExp.toFixed(1)}y`;
    this.hudStability.textContent = `${s.stability}%`;
    this.hudStability.className =
      'stat-value ' + (s.stability >= 65 ? 'good' : s.stability >= 35 ? 'warn' : 'crit');
    this.hudScore.textContent = String(s.score);

    this.btnForecast.classList.toggle('active', s.showForecastOverlay);
    this.updateMuteButton();

    // Budget & Dependency Ratios
    this.budgetBadge.textContent = `${s.budgetRemaining} / ${s.budgetTotal} PTS`;
    this.depYouth.textContent = s.dependency.youth.toFixed(1);
    this.depElderly.textContent = s.dependency.elderly.toFixed(1);
    this.depTotal.textContent = s.dependency.total.toFixed(1);

    // Onboarding tip
    this.onboardingBar.classList.toggle(
      'hidden',
      s.screen !== 'playing' || s.onboardingDismissed || s.round > 1
    );

    // Sector allocation cards
    this.renderSectorCards();

    // Report & Advance button
    this.reportStrip.textContent = s.lastRoundReport;
    this.btnAdvance.textContent =
      s.year >= 2040 ? 'COMPLETE CENTURY (2050) ▶' : `ADVANCE TO ${s.year + 10} ▶`;

    // Hide HUD chrome on title (full-bleed live pyramid) and under modals so zero text overlaps
    const topBar = document.getElementById('top-bar')!;
    const plannerPanel = document.getElementById('planner-panel')!;
    const workspace = document.querySelector('.workspace')!;
    const isTitle = s.screen === 'title';
    const isModal = s.screen === 'policy' || s.screen === 'event' || s.screen === 'gameover';

    topBar.classList.toggle('hud-hidden', isTitle);
    plannerPanel.classList.toggle('hud-hidden', isTitle);
    workspace.classList.toggle('fullscreen-canvas', isTitle);

    topBar.classList.toggle('hud-modal-hidden', isModal);
    plannerPanel.classList.toggle('hud-modal-hidden', isModal);

    // Overlays
    this.overlayTitle.classList.toggle('hidden', s.screen !== 'title');
    if (s.bestScore > 0) {
      this.titleBest.textContent = `Best Century: Grade ${s.bestGrade} · ${s.bestScore} pts`;
    } else {
      this.titleBest.textContent = '';
    }

    this.overlayEvent.classList.toggle('hidden', s.screen !== 'event');
    if (s.screen === 'event' && s.activeEvent) {
      this.eventCard.classList.toggle('warning', s.activeEvent.tone === 'warning');
      this.eventBadge.textContent = `${s.activeEvent.yearTriggered} · ${s.activeEvent.badge}`;
      this.eventTitle.textContent = s.activeEvent.title;
      this.eventDesc.textContent = s.activeEvent.description;
      this.eventImpact.textContent = s.activeEvent.impactSummary;
    }

    this.overlayPolicy.classList.toggle('hidden', s.screen !== 'policy');
    if (s.screen === 'policy') {
      this.policyKicker.textContent = `${s.year} POLICY REFORM · STAGE ${s.dtmStage}`;
      this.renderPolicyChoices();
    }

    this.overlayGameOver.classList.toggle('hidden', s.screen !== 'gameover');
    if (s.screen === 'gameover') {
      this.renderSummary();
    }

    this.syncWindowState();
  }

  private renderSectorCards(): void {
    const s = this.state;
    const order: SectorId[] = ['schools', 'jobs', 'healthcare'];
    const accentColor: Record<SectorId, string> = {
      schools: '#2dd4bf',
      jobs: '#38bdf8',
      healthcare: '#fbbf24',
    };

    this.sectorList.innerHTML = '';
    for (const id of order) {
      const sec = s.sectors[id];
      const utilPct = Math.round(sec.utilization * 100);
      const pillClass = utilPct > 105 ? 'crit' : utilPct >= 92 ? 'warn' : '';
      const barColor = utilPct > 105 ? '#f87171' : utilPct >= 92 ? '#fbbf24' : accentColor[id];
      const barWidth = Math.min(100, Math.round(sec.utilization * 85));

      const plannedAdd = sec.allocatedThisRound * CAPACITY_PER_POINT[id];
      const capIn20y = Math.round(sec.capacity * 0.94 + sec.pending10y + sec.pending20y + plannedAdd);
      const proj20Pct = Math.round((sec.demand20y / Math.max(capIn20y, 1)) * 100);

      const card = document.createElement('div');
      card.className = `sector-card${sec.overloaded ? ' overloaded' : ''}`;
      card.innerHTML = `
        <div class="sector-top">
          <div>
            <div class="sector-name">${sec.name}</div>
            <div class="sector-sub">${sec.groupLabel} · Now ${formatPop(sec.demandNow)}</div>
          </div>
          <span class="util-pill ${pillClass}">${utilPct}% load</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${barWidth}%; background:${barColor};"></div>
        </div>
        <div class="forecast-row">
          <span>+20y Need: ${formatPop(sec.demand20y)}</span>
          <strong>+20y Load: ${proj20Pct}%</strong>
        </div>
        <div class="alloc-controls">
          <button class="alloc-btn" data-sector="${id}" data-delta="-1" ${sec.allocatedThisRound <= 0 ? 'disabled' : ''}>−</button>
          <div class="alloc-readout">
            <strong>+${sec.allocatedThisRound} pts</strong>
            <span>+${formatPop(plannedAdd)} cap</span>
          </div>
          <button class="alloc-btn" data-sector="${id}" data-delta="1" ${s.budgetRemaining <= 0 ? 'disabled' : ''}>+</button>
        </div>
      `;

      card.querySelectorAll('button.alloc-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const delta = Number(el.dataset.delta);
          this.handleAllocate(id, delta);
        });
      });

      this.sectorList.appendChild(card);
    }
  }

  private renderPolicyChoices(): void {
    this.policyGrid.innerHTML = '';
    for (const card of this.state.availablePolicies) {
      const btn = document.createElement('button');
      btn.className = 'policy-option';
      btn.innerHTML = `
        <span class="policy-tag">${card.tag}</span>
        <div class="policy-name">${card.title}</div>
        <p class="policy-desc">${card.summary}</p>
        <div class="badge-row">
          ${card.impactBadges.map((b) => `<span class="impact-badge">${b}</span>`).join('')}
        </div>
      `;
      btn.addEventListener('click', () => this.handlePickPolicy(card.id));
      this.policyGrid.appendChild(btn);
    }
  }

  private renderSummary(): void {
    const s = this.state;
    const { grade, verdict } = computeFinalGrade(s);
    const startPop = s.history[0]?.totalPop ?? 18500;

    this.summaryKicker.textContent = s.crisisEnded
      ? `DEMOGRAPHIC CRISIS · YEAR ${s.year}`
      : `CENTURY COMPLETE · 1950–${s.year}`;
    this.summaryGrade.textContent = grade;
    this.summaryTitle.textContent = s.crisisEnded ? 'Infrastructure Overwhelmed' : 'Century Demographic Report';
    this.summaryVerdict.textContent = verdict;

    const stats = [
      { label: 'Final Score', value: String(s.score) },
      { label: 'Final DTM Stage', value: `Stage ${s.dtmStage}` },
      { label: 'Population', value: `${formatPop(startPop)} → ${formatPop(s.totalPop)}` },
      { label: 'Final Stability', value: `${s.stability}%` },
      { label: 'Total Dep. Ratio', value: s.dependency.total.toFixed(1) },
      { label: 'Policies Enacted', value: String(s.enactedPolicies.length) },
    ];

    this.summaryGrid.innerHTML = stats
      .map(
        (st) => `
        <div class="summary-stat">
          <span>${st.label}</span>
          <strong>${st.value}</strong>
        </div>
      `
      )
      .join('');
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.1, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (!this.paused) {
      this.pollGamepad();
      this.renderer.stepAnimation(this.state, dt);
    }
    this.renderer.render(this.state);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private syncWindowState(): void {
    if (!window.game) return;
    window.game.state.screen = this.state.screen === 'title' ? 'title' : this.state.screen === 'gameover' ? 'gameover' : 'playing';
    window.game.state.subscreen = this.state.screen;
    window.game.state.score = this.state.score;
    window.game.state.lives = Math.max(0, Math.ceil(this.state.stability / 25));
    window.game.state.year = this.state.year;
    window.game.state.round = this.state.round;
    window.game.state.dtmStage = this.state.dtmStage;
    window.game.state.stability = this.state.stability;
    window.game.state.budgetRemaining = this.state.budgetRemaining;
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        subscreen: 'title',
        score: 0,
        lives: 4,
        year: 1950,
        round: 1,
        dtmStage: 1,
        stability: 78,
        budgetRemaining: 10,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 30));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.renderer.stepAnimation(this.state, dt);
        }
        this.renderer.render(this.state);
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTs = performance.now();
      },
      startNewGame: () => this.startNewGame(),
      allocate: (sector: SectorId, delta: number) => this.handleAllocate(sector, delta),
      advanceDecade: () => this.handleAdvanceDecade(),
      pickPolicy: (policyId: string) => this.handlePickPolicy(policyId),
      dismissEvent: () => this.dismissEvent(),
    };
  }
}

const game = new DemographicHorizonGame();
void game.init();

import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { FiscalAudio } from './audio';
import { DashboardRenderer } from './renderer';
import {
  advanceOrFinish,
  computeQuarterlyInterest,
  computeTotalGdpImpact,
  createInitialState,
  LEVER_MAX,
  LEVER_MIN,
  spendingMultiplier,
  startCascade,
  stepCascade,
  taxMultiplier,
} from './simulation';
import type { GameMode, SavedStats, SimulationState } from './types';

const STATS_KEY = 'multiplier_mandate_stats_v1';

const DEFAULT_STATS: SavedStats = {
  schemaVersion: 1,
  highScore: 0,
  bestCampaignGrade: '-',
  termsCompleted: 0,
};

function fmtSigned(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  return `${sign}$${abs % 1 === 0 ? abs.toFixed(0) : abs.toFixed(1)}B`;
}

function gradeRank(g: string): number {
  const order: Record<string, number> = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0, '-': -1 };
  return order[g] ?? -1;
}

class MultiplierMandateApp {
  private state: SimulationState;
  private stats: SavedStats = { ...DEFAULT_STATS };
  private renderer: DashboardRenderer;
  private audio: FiscalAudio;
  private paused = false;
  private rafId = 0;
  private lastTs = 0;
  private lastGamepadStep = 0;
  private selectedMode: GameMode = 'campaign';

  // DOM References
  private el = {
    canvas: document.getElementById('dashboard-canvas') as HTMLCanvasElement,
    // Top bar
    quarterVal: document.getElementById('hud-quarter')!,
    scoreVal: document.getElementById('hud-score')!,
    creditBadge: document.getElementById('hud-credit')!,
    debtVal: document.getElementById('hud-debt')!,
    approvalVal: document.getElementById('hud-approval')!,
    approvalFill: document.getElementById('hud-approval-fill')!,
    btnGuide: document.getElementById('btn-guide') as HTMLButtonElement,
    btnMute: document.getElementById('btn-mute') as HTMLButtonElement,
    // Scenario card
    scenarioTag: document.getElementById('scenario-tag')!,
    scenarioTitle: document.getElementById('scenario-title')!,
    scenarioHeadline: document.getElementById('scenario-headline')!,
    mpcBadge: document.getElementById('mpc-badge')!,
    stabilizerPill: document.getElementById('stabilizer-pill')!,
    formulaKg: document.getElementById('formula-kg')!,
    formulaKt: document.getElementById('formula-kt')!,
    // Levers
    leversSection: document.getElementById('levers-section')!,
    spendingSlider: document.getElementById('slider-spending') as HTMLInputElement,
    taxSlider: document.getElementById('slider-tax') as HTMLInputElement,
    spendingVal: document.getElementById('val-spending')!,
    taxVal: document.getElementById('val-tax')!,
    // Forecast & Actions
    btnCalcAid: document.getElementById('btn-calc-aid') as HTMLButtonElement,
    forecastImpact: document.getElementById('forecast-impact')!,
    forecastDeficit: document.getElementById('forecast-deficit')!,
    forecastNewGdp: document.getElementById('forecast-new-gdp')!,
    btnResetLevers: document.getElementById('btn-reset-levers') as HTMLButtonElement,
    btnPrimary: document.getElementById('btn-primary-action') as HTMLButtonElement,
    // Result / Event feed
    eventFeed: document.getElementById('event-feed')!,
    tipBanner: document.getElementById('q1-tip')!,
    // Title overlay
    titleOverlay: document.getElementById('title-overlay')!,
    titleHighScore: document.getElementById('title-highscore')!,
    btnModeCampaign: document.getElementById('btn-mode-campaign') as HTMLButtonElement,
    btnModeEndless: document.getElementById('btn-mode-endless') as HTMLButtonElement,
    btnStart: document.getElementById('btn-start-game') as HTMLButtonElement,
    // Guide modal
    guideModal: document.getElementById('guide-modal')!,
    btnCloseGuide: document.getElementById('btn-close-guide') as HTMLButtonElement,
    // Game Over modal
    gameoverOverlay: document.getElementById('gameover-overlay')!,
    goBadge: document.getElementById('go-badge')!,
    goTitle: document.getElementById('go-title')!,
    goReason: document.getElementById('go-reason')!,
    goGrade: document.getElementById('go-grade')!,
    goScore: document.getElementById('go-score')!,
    goCredit: document.getElementById('go-credit')!,
    goApproval: document.getElementById('go-approval')!,
    btnPlayAgain: document.getElementById('btn-play-again') as HTMLButtonElement,
    btnBackTitle: document.getElementById('btn-back-title') as HTMLButtonElement,
  };

  constructor() {
    this.audio = new FiscalAudio();
    this.renderer = new DashboardRenderer(this.el.canvas);
    this.state = createInitialState('campaign', 0);

    this.bindEvents();
    this.registerWindowHandle();
    void this.hydrateStats();

    this.syncUI();
    this.startLoop();
  }

  private async hydrateStats(): Promise<void> {
    const raw = await loadState<Partial<SavedStats>>(STATS_KEY, DEFAULT_STATS);
    this.stats = {
      schemaVersion: 1,
      highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
      bestCampaignGrade:
        typeof raw?.bestCampaignGrade === 'string' ? raw.bestCampaignGrade : '-',
      termsCompleted: Number.isFinite(raw?.termsCompleted) ? Number(raw.termsCompleted) : 0,
    };
    this.state.highScore = Math.max(this.state.highScore, this.stats.highScore);
    this.syncUI();

    registerAutoSave(() => ({ [STATS_KEY]: this.stats }), {
      intervalMs: 15000,
      key: STATS_KEY,
    });
  }

  private async persistStats(): Promise<void> {
    if (this.state.score > this.stats.highScore) {
      this.stats.highScore = this.state.score;
    }
    if (this.state.screen === 'gameover' && this.state.victory && this.state.mode === 'campaign') {
      this.stats.termsCompleted += 1;
      if (gradeRank(this.state.finalGrade) > gradeRank(this.stats.bestCampaignGrade)) {
        this.stats.bestCampaignGrade = this.state.finalGrade;
      }
    }
    await saveState(STATS_KEY, this.stats);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    // First-gesture audio unlock
    const unlockOnce = () => {
      void this.audio.unlockAndStartBgm();
      this.updateMuteButton();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });

    // Mode toggles on title screen
    this.el.btnModeCampaign.addEventListener('click', () => {
      this.selectedMode = 'campaign';
      this.audio.playTick(10);
      this.syncUI();
    });
    this.el.btnModeEndless.addEventListener('click', () => {
      this.selectedMode = 'endless';
      this.audio.playTick(15);
      this.syncUI();
    });

    // Start CTA
    this.el.btnStart.addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.startGame(this.selectedMode);
    });

    // Sliders
    this.el.spendingSlider.addEventListener('input', () => {
      this.setLevers(Number(this.el.spendingSlider.value), this.state.deltaT, true);
    });
    this.el.taxSlider.addEventListener('input', () => {
      this.setLevers(this.state.deltaG, Number(this.el.taxSlider.value), true);
    });

    // Stepper buttons
    document.querySelectorAll<HTMLButtonElement>('[data-step-g]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.stepG || 0);
        this.setLevers(this.state.deltaG + delta, this.state.deltaT, true);
      });
    });
    document.querySelectorAll<HTMLButtonElement>('[data-step-t]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.stepT || 0);
        this.setLevers(this.state.deltaG, this.state.deltaT + delta, true);
      });
    });

    // Calc Aid toggle
    this.el.btnCalcAid.addEventListener('click', () => {
      this.state.calcAidEnabled = !this.state.calcAidEnabled;
      this.audio.playTick(this.state.calcAidEnabled ? 12 : -8);
      this.syncUI();
    });

    // Reset levers
    this.el.btnResetLevers.addEventListener('click', () => {
      if (this.state.phase !== 'planning') return;
      this.setLevers(0, 0, true);
    });

    // Primary Enact / Next Quarter CTA
    this.el.btnPrimary.addEventListener('click', () => {
      if (this.state.screen !== 'playing') return;
      if (this.state.phase === 'planning') {
        this.enactBudget();
      } else if (this.state.phase === 'resolved') {
        this.nextQuarter();
      }
    });

    // Guide & Mute
    this.el.btnGuide.addEventListener('click', () => {
      this.el.guideModal.classList.toggle('hidden');
      this.audio.playTick(6);
    });
    this.el.btnCloseGuide.addEventListener('click', () => {
      this.el.guideModal.classList.add('hidden');
      this.audio.playTick(-6);
    });
    this.el.guideModal.addEventListener('click', (e) => {
      if (e.target === this.el.guideModal) {
        this.el.guideModal.classList.add('hidden');
      }
    });

    this.el.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    // Game Over buttons
    this.el.btnPlayAgain.addEventListener('click', () => {
      this.startGame(this.state.mode);
    });
    this.el.btnBackTitle.addEventListener('click', () => {
      this.state.screen = 'title';
      this.syncUI();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.guideModal.classList.contains('hidden')) {
        this.el.guideModal.classList.add('hidden');
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        this.el.guideModal.classList.toggle('hidden');
        return;
      }
      if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        void this.audio.unlockAndStartBgm();
        this.startGame(this.selectedMode);
        return;
      }
      if (this.state.screen !== 'playing') return;

      if (e.key.toLowerCase() === 'f') {
        this.state.calcAidEnabled = !this.state.calcAidEnabled;
        this.syncUI();
        return;
      }

      if (this.state.phase === 'planning') {
        const step = e.shiftKey ? 5 : 1;
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          e.preventDefault();
          this.setLevers(this.state.deltaG + step, this.state.deltaT, true);
        } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          e.preventDefault();
          this.setLevers(this.state.deltaG - step, this.state.deltaT, true);
        } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
          e.preventDefault();
          this.setLevers(this.state.deltaG, this.state.deltaT + step, true);
        } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
          e.preventDefault();
          this.setLevers(this.state.deltaG, this.state.deltaT - step, true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.enactBudget();
        }
      } else if (this.state.phase === 'resolved' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.nextQuarter();
      }
    });
  }

  public startGame(mode: GameMode): void {
    this.selectedMode = mode;
    this.state = createInitialState(mode, Math.max(this.stats.highScore, this.state.highScore));
    this.state.screen = 'playing';
    this.audio.playEnactGavel();
    this.renderer.triggerRipple('#10b981', 140);
    this.el.guideModal.classList.add('hidden');
    this.syncUI();
  }

  public setLevers(deltaG: number, deltaT: number, withSound = false): void {
    if (this.state.screen !== 'playing' || this.state.phase !== 'planning') return;
    const clampedG = Math.max(LEVER_MIN, Math.min(LEVER_MAX, Math.round(deltaG)));
    const clampedT = Math.max(LEVER_MIN, Math.min(LEVER_MAX, Math.round(deltaT)));
    if (clampedG === this.state.deltaG && clampedT === this.state.deltaT) return;

    this.state.deltaG = clampedG;
    this.state.deltaT = clampedT;
    if (withSound) {
      this.audio.playTick(clampedG - clampedT);
    }
    this.syncUI();
  }

  public enactBudget(): void {
    if (this.state.screen !== 'playing' || this.state.phase !== 'planning') return;
    startCascade(this.state);
    this.audio.playEnactGavel();
    const total = computeTotalGdpImpact(this.state.deltaG, this.state.deltaT, this.state.scenario.mpc);
    this.renderer.triggerRipple(total >= 0 ? '#10b981' : '#f59e0b', 165);
    this.syncUI();
  }

  public nextQuarter(): void {
    if (this.state.screen !== 'playing' || this.state.phase !== 'resolved') return;
    const finishedTerm = advanceOrFinish(this.state);
    if (finishedTerm) {
      this.audio.playQuarterResult(this.state.victory ? 'positive' : 'danger');
      void this.persistStats();
    } else {
      this.audio.playTick(14);
      this.renderer.triggerRipple('#38bdf8', 130);
    }
    this.syncUI();
  }

  private pollGamepad(nowMs: number): void {
    if (this.state.screen !== 'playing' || nowMs - this.lastGamepadStep < 140) return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;

    const axX = pad.axes[0] || 0;
    const axY = pad.axes[1] || 0;

    if (this.state.phase === 'planning') {
      if (axX > 0.45 || pad.buttons[15]?.pressed) {
        this.lastGamepadStep = nowMs;
        this.setLevers(this.state.deltaG + 1, this.state.deltaT, true);
      } else if (axX < -0.45 || pad.buttons[14]?.pressed) {
        this.lastGamepadStep = nowMs;
        this.setLevers(this.state.deltaG - 1, this.state.deltaT, true);
      } else if (axY < -0.45 || pad.buttons[12]?.pressed) {
        this.lastGamepadStep = nowMs;
        this.setLevers(this.state.deltaG, this.state.deltaT + 1, true);
      } else if (axY > 0.45 || pad.buttons[13]?.pressed) {
        this.lastGamepadStep = nowMs;
        this.setLevers(this.state.deltaG, this.state.deltaT - 1, true);
      } else if (pad.buttons[0]?.pressed) {
        this.lastGamepadStep = nowMs + 220;
        this.enactBudget();
      }
    } else if (this.state.phase === 'resolved' && pad.buttons[0]?.pressed) {
      this.lastGamepadStep = nowMs + 220;
      this.nextQuarter();
    }
  }

  private stepSimulation(dt: number): void {
    if (this.state.screen === 'playing' && this.state.phase === 'cascading') {
      const { roundAdvanced, finished } = stepCascade(this.state, dt);
      if (roundAdvanced !== null) {
        const r = this.state.cascadeRounds[roundAdvanced];
        const isExp = (r?.totalDelta ?? 0) >= 0;
        this.audio.playCascadePulse(roundAdvanced, isExp);
        this.renderer.triggerRipple(isExp ? '#34d399' : '#fbbf24', 110 + roundAdvanced * 16);
      }
      if (finished) {
        const hasDanger = this.state.lastEvents.some((ev) => ev.severity === 'danger');
        const hasWarn = this.state.lastEvents.some((ev) => ev.severity === 'warning');
        this.audio.playQuarterResult(hasDanger ? 'danger' : hasWarn ? 'warning' : 'positive');
        void this.persistStats();
        this.syncUI();
      }
    }

    this.renderer.update(dt, this.state);
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused) {
        this.pollGamepad(ts);
        this.stepSimulation(dt);
      }
      this.renderer.render(this.state);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.el.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.el.btnMute.classList.toggle('is-muted', muted);
  }

  private syncUI(): void {
    const s = this.state;

    // Overlays visibility & full-bleed title canvas mode
    const appShell = document.getElementById('app-shell');
    const wasTitle = appShell?.classList.contains('is-title') ?? false;
    const isTitle = s.screen === 'title';
    appShell?.classList.toggle('is-title', isTitle);
    if (wasTitle !== isTitle) {
      requestAnimationFrame(() => this.renderer.resize());
    }
    this.el.titleOverlay.classList.toggle('hidden', !isTitle);
    this.el.gameoverOverlay.classList.toggle('hidden', s.screen !== 'gameover');

    // Title screen mode pills & high score
    this.el.btnModeCampaign.classList.toggle('active', this.selectedMode === 'campaign');
    this.el.btnModeEndless.classList.toggle('active', this.selectedMode === 'endless');
    this.el.titleHighScore.textContent =
      this.stats.highScore > 0
        ? `HIGH SCORE: ${this.stats.highScore.toLocaleString()}  |  BEST GRADE: ${this.stats.bestCampaignGrade}`
        : '8-QUARTER PARLIAMENTARY FISCAL SIMULATION';

    // Top bar telemetry
    this.el.quarterVal.textContent =
      s.mode === 'campaign' ? `Q${s.quarter} / ${s.maxQuarters}` : `Q${s.quarter} ∞`;
    this.el.scoreVal.textContent = s.score.toLocaleString();
    this.el.creditBadge.textContent = s.creditRating;
    this.el.creditBadge.className = `credit-pill rating-${s.creditRating.toLowerCase()}`;
    this.el.debtVal.textContent = `${s.debtToGdp.toFixed(1)}%`;
    this.el.approvalVal.textContent = `${s.approval}%`;
    this.el.approvalFill.style.width = `${s.approval}%`;
    this.el.approvalFill.style.background =
      s.approval >= 60 ? '#10b981' : s.approval >= 30 ? '#f59e0b' : '#ef4444';

    // Scenario briefing
    this.el.scenarioTag.textContent = s.scenario.tag;
    this.el.scenarioTag.className = `scenario-tag tag-${s.scenario.tag.toLowerCase()}`;
    this.el.scenarioTitle.textContent = s.scenario.title;
    this.el.scenarioHeadline.textContent = s.scenario.headline;
    this.el.mpcBadge.textContent = `MPC ${s.scenario.mpc.toFixed(2)}`;
    this.el.stabilizerPill.textContent = `Auto-Stabilizers: ${fmtSigned(s.autoStabilizerCushion)} cushion`;

    const kg = spendingMultiplier(s.scenario.mpc);
    const kt = taxMultiplier(s.scenario.mpc);
    this.el.formulaKg.textContent = `kG +${kg.toFixed(1)}× · 1/(1−MPC)`;
    this.el.formulaKt.textContent = `kT ${kt.toFixed(1)}× · −MPC/(1−MPC)`;

    // Levers
    const leversDisabled = s.phase !== 'planning';
    this.el.leversSection.classList.toggle('hidden', s.phase === 'resolved');
    this.el.spendingSlider.value = String(s.deltaG);
    this.el.taxSlider.value = String(s.deltaT);
    this.el.spendingSlider.disabled = leversDisabled;
    this.el.taxSlider.disabled = leversDisabled;
    document.querySelectorAll<HTMLButtonElement>('[data-step-g],[data-step-t]').forEach((b) => {
      b.disabled = leversDisabled;
    });
    this.el.btnResetLevers.disabled = leversDisabled || (s.deltaG === 0 && s.deltaT === 0);

    this.el.spendingVal.textContent = fmtSigned(s.deltaG);
    this.el.spendingVal.className = `lever-value ${s.deltaG > 0 ? 'pos' : s.deltaG < 0 ? 'neg' : ''}`;
    this.el.taxVal.textContent = fmtSigned(s.deltaT);
    this.el.taxVal.className = `lever-value ${s.deltaT < 0 ? 'pos' : s.deltaT > 0 ? 'neg' : ''}`;

    // Forecast & Calculator Aid
    this.el.btnCalcAid.textContent = s.calcAidEnabled ? 'CALC AID: ON' : 'CALC AID: OFF (+100)';
    this.el.btnCalcAid.classList.toggle('aid-off', !s.calcAidEnabled);

    const impact = computeTotalGdpImpact(s.deltaG, s.deltaT, s.scenario.mpc);
    const interest = computeQuarterlyInterest(s.nationalDebt, s.bondYield);
    const deficit = s.deltaG - s.deltaT + interest;
    const projectedGdp = s.startingGdp + impact;
    const projectedGap = projectedGdp - s.potentialGdp;

    if (s.calcAidEnabled || s.phase !== 'planning') {
      this.el.forecastImpact.textContent = fmtSigned(impact);
      this.el.forecastImpact.className = `metric-val ${impact >= 0 ? 'emerald' : 'amber'}`;
      this.el.forecastNewGdp.textContent = `$${Math.round(projectedGdp)}B (${fmtSigned(projectedGap)})`;
      this.el.forecastNewGdp.className = `metric-val ${Math.abs(projectedGap) <= 5 ? 'emerald' : ''}`;
    } else {
      this.el.forecastImpact.textContent = 'MANUAL MODE';
      this.el.forecastImpact.className = 'metric-val muted';
      this.el.forecastNewGdp.textContent = 'COMPUTE ΔG·kG + ΔT·kT';
      this.el.forecastNewGdp.className = 'metric-val muted';
    }
    this.el.forecastDeficit.textContent =
      deficit > 0 ? `+$${deficit}B Deficit` : deficit < 0 ? `-$${Math.abs(deficit)}B Surplus` : 'Balanced ($0B)';
    this.el.forecastDeficit.className = `metric-val ${deficit > 35 ? 'crimson' : deficit <= 0 ? 'emerald' : 'amber'}`;

    // Primary button state
    if (s.phase === 'planning') {
      this.el.btnPrimary.disabled = false;
      this.el.btnPrimary.textContent = 'ENACT BUDGET';
      this.el.btnPrimary.className = 'btn-primary';
    } else if (s.phase === 'cascading') {
      this.el.btnPrimary.disabled = true;
      this.el.btnPrimary.textContent = 'MULTIPLIER CASCADING...';
      this.el.btnPrimary.className = 'btn-primary is-busy';
    } else {
      this.el.btnPrimary.disabled = false;
      this.el.btnPrimary.textContent =
        s.mode === 'campaign' && s.quarter >= s.maxQuarters
          ? 'VIEW FINAL MANDATE'
          : `NEXT QUARTER (Q${s.quarter + 1})`;
      this.el.btnPrimary.className = 'btn-primary is-next';
    }

    // Q1 inline onboarding tip
    this.el.tipBanner.classList.toggle('hidden', s.quarter !== 1 || s.phase !== 'planning');

    // Event feed
    if (s.phase === 'resolved' && s.lastQuarterRecord) {
      const rec = s.lastQuarterRecord;
      const itemsHtml = [
        `<div class="event-item sev-neutral">
          <strong>Q${rec.quarter} Grade ${rec.grade} (+${rec.pointsEarned} pts)</strong>
          <span>Final GDP $${Math.round(rec.endingGdp)}B (Gap ${fmtSigned(rec.endingGap)}) · Debt ${rec.debtToGdpAfter.toFixed(1)}%</span>
        </div>`,
        ...rec.events.map(
          (ev) => `<div class="event-item sev-${ev.severity}">
            <strong>${ev.title}</strong>
            <span>${ev.detail}</span>
          </div>`
        ),
      ].join('');
      this.el.eventFeed.innerHTML = itemsHtml;
      this.el.eventFeed.classList.remove('hidden');
    } else {
      this.el.eventFeed.classList.add('hidden');
    }

    // Game Over modal
    if (s.screen === 'gameover') {
      this.el.goBadge.textContent = s.victory ? 'MANDATE COMPLETE' : 'TERM TERMINATED';
      this.el.goBadge.className = `go-badge ${s.victory ? 'win' : 'loss'}`;
      this.el.goTitle.textContent = s.victory
        ? 'Parliamentary Mandate Secured'
        : 'Fiscal Crisis';
      this.el.goReason.textContent = s.endReason;
      this.el.goGrade.textContent = s.finalGrade;
      this.el.goScore.textContent = s.score.toLocaleString();
      this.el.goCredit.textContent = s.creditRating;
      this.el.goApproval.textContent = `${s.approval}%`;
    }

    this.updateMuteButton();
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const s = self.state;
        const outputGap = Math.round((s.currentGdp - s.potentialGdp) * 10) / 10;
        return {
          screen: s.screen,
          mode: s.mode,
          phase: s.phase,
          quarter: s.quarter,
          score: s.score,
          lives: s.approval,
          approval: s.approval,
          debtToGdp: s.debtToGdp,
          creditRating: s.creditRating,
          currentGdp: s.currentGdp,
          potentialGdp: s.potentialGdp,
          outputGap,
          mpc: s.scenario.mpc,
          deltaG: s.deltaG,
          deltaT: s.deltaT,
          victory: s.victory,
          player: {
            x: s.deltaG,
            y: s.deltaT,
            approval: s.approval,
            debtToGdp: s.debtToGdp,
            creditRating: s.creditRating,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderer.render(self.state);
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      start(mode: GameMode = 'campaign') {
        self.startGame(mode);
      },
      setLevers(deltaG: number, deltaT: number) {
        self.setLevers(deltaG, deltaT, false);
      },
      enact() {
        self.enactBudget();
      },
      nextQuarter() {
        self.nextQuarter();
      },
    };
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely if fonts API rejects
    }
  }
  new MultiplierMandateApp();
}

void boot();

import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CommandAudio } from './audio';
import { CityMapRenderer } from './render/mapRenderer';
import { EpidemicChartRenderer } from './render/chartRenderer';
import { POLICIES, POLICY_ORDER } from './sim/config';
import { EpidemicEngine } from './sim/engine';
import { CrisisEvent, PolicyKey, SimOutcome, SimSnapshot, SimSpeed } from './types';

const HIGH_SCORE_KEY = 'pathogen_policy_best_score';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing required DOM element #${id}`);
  return node as T;
}

class PathogenPolicyApp {
  private engine: EpidemicEngine;
  private audio: CommandAudio;
  private mapRenderer: CityMapRenderer;
  private chartRenderer: EpidemicChartRenderer;

  private lastFrameTime = 0;
  private hudTick = 0;
  private renderedEventId: string | null = null;
  private renderedOutcome = false;

  // DOM references
  private titleOverlay = el<HTMLDivElement>('title-overlay');
  private startBtn = el<HTMLButtonElement>('btn-start');
  private gameoverOverlay = el<HTMLDivElement>('gameover-overlay');
  private replayBtn = el<HTMLButtonElement>('btn-replay');
  private eventOverlay = el<HTMLDivElement>('event-overlay');
  private eventBadge = el<HTMLSpanElement>('event-badge');
  private eventTitle = el<HTMLHeadingElement>('event-title');
  private eventHeadline = el<HTMLParagraphElement>('event-headline');
  private eventDesc = el<HTMLParagraphElement>('event-desc');
  private eventOptions = el<HTMLDivElement>('event-options');

  private dayValue = el<HTMLSpanElement>('hud-day');
  private rtValue = el<HTMLSpanElement>('hud-rt');
  private icuValue = el<HTMLSpanElement>('hud-icu');
  private icuBarFill = el<HTMLDivElement>('hud-icu-fill');
  private trustValue = el<HTMLSpanElement>('hud-trust');
  private trustBarFill = el<HTMLDivElement>('hud-trust-fill');
  private supplyValue = el<HTMLSpanElement>('hud-supply');
  private supplyBarFill = el<HTMLDivElement>('hud-supply-fill');
  private sirS = el<HTMLSpanElement>('sir-s');
  private sirI = el<HTMLSpanElement>('sir-i');
  private sirR = el<HTMLSpanElement>('sir-r');
  private sirSegS = el<HTMLDivElement>('sir-seg-s');
  private sirSegI = el<HTMLDivElement>('sir-seg-i');
  private sirSegR = el<HTMLDivElement>('sir-seg-r');

  private variantBadge = el<HTMLDivElement>('variant-badge');
  private overloadBanner = el<HTMLDivElement>('overload-banner');
  private overloadFill = el<HTMLDivElement>('overload-fill');

  private btnPlayPause = el<HTMLButtonElement>('btn-play-pause');
  private btnMute = el<HTMLButtonElement>('btn-mute');
  private speedButtons: HTMLButtonElement[] = [
    el<HTMLButtonElement>('btn-speed-1'),
    el<HTMLButtonElement>('btn-speed-2'),
    el<HTMLButtonElement>('btn-speed-4'),
  ];

  private districtName = el<HTMLDivElement>('dist-name');
  private districtRole = el<HTMLDivElement>('dist-role');
  private districtStats = el<HTMLDivElement>('dist-stats');
  private modifiersContainer = el<HTMLDivElement>('active-modifiers');
  private policyDeck = el<HTMLDivElement>('policy-deck');
  private tickerText = el<HTMLDivElement>('ticker-text');

  // Mobile tab controls
  private tabMapBtn = el<HTMLButtonElement>('tab-map');
  private tabPolicyBtn = el<HTMLButtonElement>('tab-policy');
  private mainGrid = el<HTMLDivElement>('command-grid');

  constructor() {
    this.audio = new CommandAudio();
    this.engine = new EpidemicEngine({
      onVariantEmergence: () => this.audio.play('variant'),
      onCrisisEvent: (ev: CrisisEvent) => {
        if (ev.id !== 'variant_b4') this.audio.play('alert');
      },
      onIcuWarning: () => this.audio.play('icu_warn'),
      onOutcome: (outcome: SimOutcome) => {
        this.audio.play(outcome.won ? 'win' : 'lose');
        if (outcome.score >= this.engine.bestScore) {
          void saveState(HIGH_SCORE_KEY, this.engine.bestScore);
        }
      },
    });

    this.mapRenderer = new CityMapRenderer(el<HTMLCanvasElement>('city-map-canvas'));
    this.chartRenderer = new EpidemicChartRenderer(el<HTMLCanvasElement>('epidemic-chart-canvas'));

    this.buildPolicyDeck();
    this.bindEvents();
    this.registerWindowGame();
    this.handleResize();

    void this.hydrateBestScore();
    this.syncHud(this.engine.getSnapshot(), true);

    requestAnimationFrame((ts) => this.loop(ts));
  }

  private async hydrateBestScore(): Promise<void> {
    const saved = await loadState<number>(HIGH_SCORE_KEY, 0);
    if (Number.isFinite(saved) && saved > 0) {
      this.engine.bestScore = saved;
    }
  }

  private buildPolicyDeck(): void {
    this.policyDeck.innerHTML = '';
    for (const key of POLICY_ORDER) {
      const spec = POLICIES[key];
      const card = document.createElement('div');
      card.className = 'policy-card';
      card.dataset.policy = key;

      const header = document.createElement('div');
      header.className = 'policy-header';
      header.innerHTML = `
        <div class="policy-title-group">
          <span class="policy-tag">${spec.icon}</span>
          <div>
            <div class="policy-name">${spec.name}</div>
            <div class="policy-sub">${spec.subtitle}</div>
          </div>
        </div>
        <div class="policy-effect" id="policy-effect-${key}"></div>
      `;

      const segRow = document.createElement('div');
      segRow.className = 'policy-levels';
      for (const lvl of spec.levels) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lvl-btn';
        btn.dataset.policy = key;
        btn.dataset.level = String(lvl.level);
        btn.innerHTML = `<span class="lvl-num">L${lvl.level}</span><span class="lvl-txt">${lvl.shortLabel}</span>`;
        btn.addEventListener('click', () => {
          void this.audio.unlockAndStart();
          const prev = this.engine.policies[key];
          if (prev !== lvl.level) {
            this.engine.setPolicy(key, lvl.level);
            this.audio.play(lvl.level > prev ? 'policy_up' : 'policy_down');
            this.syncHud(this.engine.getSnapshot(), true);
          }
        });
        segRow.appendChild(btn);
      }

      card.appendChild(header);
      card.appendChild(segRow);
      this.policyDeck.appendChild(card);
    }
  }

  private bindEvents(): void {
    const handleStart = () => {
      void this.audio.unlockAndStart();
      this.audio.play('click');
      this.renderedEventId = null;
      this.renderedOutcome = false;
      this.engine.start();
      this.syncHud(this.engine.getSnapshot(), true);
      this.handleResize();
    };

    this.startBtn.addEventListener('click', handleStart);
    this.replayBtn.addEventListener('click', handleStart);

    this.btnPlayPause.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.play('click');
      this.engine.paused = !this.engine.paused;
      this.syncHud(this.engine.getSnapshot(), true);
    });

    this.btnMute.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      this.btnMute.classList.toggle('is-muted', muted);
    });

    const speeds: SimSpeed[] = [1, 2, 4];
    this.speedButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.audio.play('click');
        this.engine.speed = speeds[idx];
        this.engine.paused = false;
        this.syncHud(this.engine.getSnapshot(), true);
      });
    });

    const mapCanvas = el<HTMLCanvasElement>('city-map-canvas');
    mapCanvas.addEventListener('pointerdown', (e) => {
      if (this.engine.screen !== 'playing') return;
      void this.audio.unlockAndStart();
      const hitId = this.mapRenderer.hitTest(e.clientX, e.clientY);
      if (hitId) {
        this.engine.selectedDistrictId = hitId;
        this.audio.play('click');
        this.syncHud(this.engine.getSnapshot(), true);
      }
    });

    // Mobile narrow-screen view toggle (Map+Curve vs Policy Deck)
    this.tabMapBtn.addEventListener('click', () => {
      this.mainGrid.dataset.mobileTab = 'map';
      this.tabMapBtn.classList.add('active');
      this.tabPolicyBtn.classList.remove('active');
      requestAnimationFrame(() => this.handleResize());
    });
    this.tabPolicyBtn.addEventListener('click', () => {
      this.mainGrid.dataset.mobileTab = 'policy';
      this.tabPolicyBtn.classList.add('active');
      this.tabMapBtn.classList.remove('active');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.engine.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (this.engine.screen !== 'playing') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.engine.paused = !this.engine.paused;
        this.syncHud(this.engine.getSnapshot(), true);
      } else if (e.key === '1') {
        this.engine.speed = 1;
        this.engine.paused = false;
        this.syncHud(this.engine.getSnapshot(), true);
      } else if (e.key === '2') {
        this.engine.speed = 2;
        this.engine.paused = false;
        this.syncHud(this.engine.getSnapshot(), true);
      } else if (e.key === '3' || e.key === '4') {
        this.engine.speed = 4;
        this.engine.paused = false;
        this.syncHud(this.engine.getSnapshot(), true);
      } else if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
        this.btnMute.classList.toggle('is-muted', muted);
      }
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  private handleResize(): void {
    this.mapRenderer.resize();
    this.chartRenderer.resize();
  }

  private loop(timestamp: number): void {
    if (this.lastFrameTime === 0) this.lastFrameTime = timestamp;
    const dt = Math.min(0.1, Math.max(0, (timestamp - this.lastFrameTime) / 1000));
    this.lastFrameTime = timestamp;

    this.engine.update(dt);
    const snap = this.engine.getSnapshot();

    this.mapRenderer.render(snap, dt);
    this.chartRenderer.render(snap);

    this.hudTick += dt;
    if (this.hudTick >= 0.08 || snap.activeEvent?.id !== this.renderedEventId || (snap.outcome && !this.renderedOutcome)) {
      this.hudTick = 0;
      this.syncHud(snap, false);
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }

  private syncHud(snap: SimSnapshot, force: boolean): void {
    // Overlays visibility
    const isTitle = snap.screen === 'title';
    const wasTitle = document.body.classList.contains('is-title');
    document.body.classList.toggle('is-title', isTitle);
    if (wasTitle !== isTitle) {
      requestAnimationFrame(() => this.handleResize());
    }
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.gameoverOverlay.classList.toggle('hidden', snap.screen !== 'gameover');

    // Sync mute label
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.btnMute.classList.toggle('is-muted', muted);

    // Top bar telemetry
    this.dayValue.textContent = `DAY ${Math.floor(snap.day)} / ${snap.maxDays}`;
    this.rtValue.textContent = snap.rt.toFixed(2);
    this.rtValue.className = `kpi-value ${snap.rt < 1.0 ? 'good' : snap.rt < 1.45 ? 'warn' : 'crit'}`;

    const hospRounded = Math.round(snap.hospitalized);
    const icuPct = Math.min(100, (hospRounded / snap.icuCapacity) * 100);
    const overCap = hospRounded > snap.icuCapacity;
    this.icuValue.textContent = `${hospRounded.toLocaleString()} / ${snap.icuCapacity.toLocaleString()}`;
    this.icuValue.className = `kpi-value ${overCap ? 'crit' : icuPct > 75 ? 'warn' : 'good'}`;
    this.icuBarFill.style.width = `${icuPct.toFixed(1)}%`;
    this.icuBarFill.className = `bar-fill ${overCap ? 'crit' : icuPct > 75 ? 'warn' : 'cyan'}`;

    const trustRound = Math.round(snap.civicTrust);
    this.trustValue.textContent = `${trustRound}%`;
    this.trustValue.className = `kpi-value ${trustRound < 25 ? 'crit' : trustRound < 50 ? 'warn' : 'good'}`;
    this.trustBarFill.style.width = `${trustRound}%`;
    this.trustBarFill.className = `bar-fill ${trustRound < 25 ? 'crit' : trustRound < 50 ? 'warn' : 'emerald'}`;

    const supplyRound = Math.round(snap.supply);
    this.supplyValue.textContent = `${supplyRound}%`;
    this.supplyValue.className = `kpi-value ${supplyRound < 25 ? 'crit' : supplyRound < 45 ? 'warn' : 'good'}`;
    this.supplyBarFill.style.width = `${supplyRound}%`;
    this.supplyBarFill.className = `bar-fill ${supplyRound < 25 ? 'crit' : supplyRound < 45 ? 'warn' : 'amber'}`;

    // SIR breakdown bar
    this.sirS.textContent = `S ${snap.susceptiblePct.toFixed(1)}%`;
    this.sirI.textContent = `I ${snap.infectedPct.toFixed(2)}%`;
    this.sirR.textContent = `R ${snap.recoveredPct.toFixed(1)}%`;
    this.sirSegS.style.width = `${snap.susceptiblePct.toFixed(1)}%`;
    this.sirSegI.style.width = `${Math.max(0.5, snap.infectedPct).toFixed(1)}%`;
    this.sirSegR.style.width = `${snap.recoveredPct.toFixed(1)}%`;

    // Variant & ICU overload alert indicators
    this.variantBadge.classList.toggle('hidden', !snap.variantActive);
    this.overloadBanner.classList.toggle('hidden', snap.icuOverloadPct <= 1);
    this.overloadFill.style.width = `${snap.icuOverloadPct.toFixed(1)}%`;

    // Speed & play/pause controls
    this.btnPlayPause.textContent = snap.paused ? '▶ RESUME' : '❚❚ PAUSE';
    this.btnPlayPause.classList.toggle('is-paused', snap.paused);
    const speeds: SimSpeed[] = [1, 2, 4];
    this.speedButtons.forEach((b, i) => {
      b.classList.toggle('active', snap.speed === speeds[i] && !snap.paused);
    });

    // Selected District Inspector
    const dist = snap.districts.find((d) => d.id === snap.selectedDistrictId) ?? snap.districts[0];
    if (dist) {
      const sPct = (dist.susceptible / dist.population) * 100;
      const iPct = (dist.infected / dist.population) * 100;
      const rPct = (dist.recovered / dist.population) * 100;
      this.districtName.textContent = dist.name;
      this.districtRole.textContent = `${dist.role} · Pop ${(dist.population / 1000).toFixed(0)}k`;
      this.districtStats.innerHTML = `
        <span>Rt <b>${dist.localRt.toFixed(2)}</b></span>
        <span>INF <b class="${iPct > 2 ? 'crit' : iPct > 0.7 ? 'warn' : 'cyan'}">${iPct.toFixed(2)}%</b></span>
        <span>IMMUNE <b>${rPct.toFixed(1)}%</b></span>
        <span>SUSC <b>${sPct.toFixed(1)}%</b></span>
        <span>ICU <b>${Math.round(dist.hospitalized)}</b></span>
      `;
    }

    // Active Modifiers pills
    if (snap.activeModifiers.length === 0) {
      this.modifiersContainer.innerHTML = `<span class="mod-pill neutral">City Systems Nominal</span>`;
    } else {
      this.modifiersContainer.innerHTML = snap.activeModifiers
        .map(
          (m) =>
            `<span class="mod-pill ${m.category}">${m.label} (${Math.ceil(m.daysRemaining)}d)</span>`
        )
        .join('');
    }

    // Policy buttons active state
    if (force || this.hudTick === 0) {
      for (const key of POLICY_ORDER) {
        const curLvl = snap.policies[key];
        const effEl = document.getElementById(`policy-effect-${key}`);
        if (effEl) effEl.textContent = POLICIES[key].levels[curLvl].effectSummary;
        const buttons = this.policyDeck.querySelectorAll<HTMLButtonElement>(`button[data-policy="${key}"]`);
        buttons.forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.level) === curLvl);
        });
      }
    }

    // Latest ticker log
    if (snap.eventLog.length > 0) {
      this.tickerText.textContent = snap.eventLog[0];
    }

    // Active Crisis Event modal
    const evId = snap.activeEvent?.id ?? null;
    if (evId !== this.renderedEventId) {
      this.renderedEventId = evId;
      if (snap.activeEvent) {
        this.renderEventModal(snap.activeEvent);
        this.eventOverlay.classList.remove('hidden');
      } else {
        this.eventOverlay.classList.add('hidden');
      }
    }

    // Game Over summary
    if (snap.screen === 'gameover' && snap.outcome && !this.renderedOutcome) {
      this.renderedOutcome = true;
      this.renderOutcomeModal(snap.outcome, snap.bestScore);
    }

    // Update window.game.state
    this.updateWindowGameState(snap);
  }

  private renderEventModal(ev: CrisisEvent): void {
    this.eventBadge.textContent =
      ev.category === 'variant'
        ? 'BIO-GENOMIC ALERT'
        : ev.category === 'supply'
          ? 'SUPPLY CHAIN CRISIS'
          : 'CIVIC DISRUPTION';
    this.eventBadge.className = `event-badge ${ev.category}`;
    this.eventTitle.textContent = ev.title;
    this.eventHeadline.textContent = ev.headline;
    this.eventDesc.textContent = ev.description;

    this.eventOptions.innerHTML = '';
    ev.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'event-option-btn';
      btn.innerHTML = `
        <span class="opt-label">${opt.label}</span>
        <span class="opt-tradeoff">${opt.tradeoff}</span>
      `;
      btn.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.audio.play('click');
        this.engine.resolveEvent(idx);
        this.syncHud(this.engine.getSnapshot(), true);
      });
      this.eventOptions.appendChild(btn);
    });
  }

  private renderOutcomeModal(outcome: SimOutcome, bestScore: number): void {
    el<HTMLDivElement>('go-badge').textContent = outcome.won ? 'OUTBREAK CONTAINED' : 'RESPONSE COLLAPSED';
    el<HTMLDivElement>('go-badge').className = `go-badge ${outcome.won ? 'win' : 'lose'}`;
    el<HTMLHeadingElement>('go-title').textContent = outcome.won
      ? 'City Health Task Force Succeeded'
      : 'Public Health Crisis Overwhelmed';
    el<HTMLParagraphElement>('go-reason').textContent = outcome.reason;
    el<HTMLDivElement>('go-grade').textContent = outcome.grade;
    el<HTMLDivElement>('go-grade').className = `go-grade grade-${outcome.grade.toLowerCase()}`;

    el<HTMLDivElement>('go-stats').innerHTML = `
      <div class="go-stat"><span>SCORE</span><strong>${outcome.score}</strong></div>
      <div class="go-stat"><span>BEST</span><strong>${bestScore}</strong></div>
      <div class="go-stat"><span>DAYS</span><strong>${outcome.daysCompleted} / 90</strong></div>
      <div class="go-stat"><span>PEAK ICU</span><strong>${outcome.peakHospitalized} / 1,200</strong></div>
      <div class="go-stat"><span>CIVIC TRUST</span><strong>${outcome.finalTrust}%</strong></div>
      <div class="go-stat"><span>IMMUNE %</span><strong>${outcome.finalImmunePct}%</strong></div>
    `;
  }

  private registerWindowGame(): void {
    const snap = this.engine.getSnapshot();
    window.game = {
      state: {
        screen: snap.screen,
        score: snap.score,
        lives: 3,
        day: snap.day,
        rt: snap.rt,
        hospitalized: snap.hospitalized,
        icuCapacity: snap.icuCapacity,
        civicTrust: snap.civicTrust,
        supply: snap.supply,
        variantActive: snap.variantActive,
        activeEventId: snap.activeEvent?.id ?? null,
        selectedDistrictId: snap.selectedDistrictId,
        policies: { ...snap.policies },
        player: { x: 0.56, y: 0.69 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.engine.update(dt);
        }
        const s = this.engine.getSnapshot();
        this.mapRenderer.render(s, 0.016);
        this.chartRenderer.render(s);
        this.syncHud(s, true);
      },
      pause: () => {
        this.engine.paused = true;
        this.syncHud(this.engine.getSnapshot(), true);
      },
      resume: () => {
        this.engine.paused = false;
        this.syncHud(this.engine.getSnapshot(), true);
      },
      start: () => {
        this.renderedEventId = null;
        this.renderedOutcome = false;
        this.engine.start();
        this.syncHud(this.engine.getSnapshot(), true);
        this.handleResize();
      },
      restart: () => {
        this.renderedEventId = null;
        this.renderedOutcome = false;
        this.engine.start();
        this.syncHud(this.engine.getSnapshot(), true);
        this.handleResize();
      },
      setPolicy: (key: PolicyKey, level: 0 | 1 | 2 | 3) => {
        this.engine.setPolicy(key, level);
        this.syncHud(this.engine.getSnapshot(), true);
      },
      resolveEvent: (optionIndex: number) => {
        this.engine.resolveEvent(optionIndex);
        this.syncHud(this.engine.getSnapshot(), true);
      },
      selectDistrict: (districtId: string) => {
        this.engine.selectedDistrictId = districtId;
        this.syncHud(this.engine.getSnapshot(), true);
      },
    };
  }

  private updateWindowGameState(snap: SimSnapshot): void {
    if (!window.game) return;
    window.game.state.screen = snap.screen;
    window.game.state.score = snap.score;
    window.game.state.lives = Math.max(0, Math.ceil((100 - snap.icuOverloadPct) / 34));
    window.game.state.day = Math.round(snap.day * 10) / 10;
    window.game.state.rt = Math.round(snap.rt * 100) / 100;
    window.game.state.hospitalized = Math.round(snap.hospitalized);
    window.game.state.icuCapacity = snap.icuCapacity;
    window.game.state.civicTrust = Math.round(snap.civicTrust);
    window.game.state.supply = Math.round(snap.supply);
    window.game.state.variantActive = snap.variantActive;
    window.game.state.activeEventId = snap.activeEvent?.id ?? null;
    window.game.state.selectedDistrictId = snap.selectedDistrictId;
    window.game.state.policies = { ...snap.policies };
  }
}

async function boot(): Promise<void> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue even if fonts.ready is unavailable
  }
  new PathogenPolicyApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}

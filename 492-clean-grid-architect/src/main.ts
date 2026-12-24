import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GridAudio } from './audio';
import { GridRenderer, loadRendererAssets } from './renderer';
import { SCENARIOS, getScenarioById } from './scenarios';
import { isBatterySurgeActive, isEmergencyHydroActive, simulateDay } from './simulation';
import type {
  ActiveDispatchState,
  DaySimulationResult,
  GameScreen,
  ResourceConfig,
  ResourceKey,
  SaveData,
  ScenarioDef,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedScenarioIndex: 0,
  bestStars: {},
  bestScore: {},
  totalScore: 0,
};

interface ResourceMeta {
  key: ResourceKey;
  label: string;
  unit: string;
  color: string;
  icon: string;
  tag: string;
}

const RESOURCE_META: ResourceMeta[] = [
  { key: 'solar', label: 'Solar PV', unit: 'MW', color: '#fbbf24', icon: 'assets/sprites/icon_solar.png', tag: '0 CO₂ • Midday peak' },
  { key: 'wind', label: 'Wind Farm', unit: 'MW', color: '#38bdf8', icon: 'assets/sprites/icon_wind.png', tag: '0 CO₂ • Evening breeze' },
  { key: 'batteryMWh', label: 'Grid Battery', unit: 'MWh', color: '#4ade80', icon: 'assets/sprites/icon_battery.png', tag: '0 CO₂ • Dusk bridge' },
  { key: 'hydro', label: 'Hydro Dam', unit: 'MW', color: '#2dd4bf', icon: 'assets/sprites/icon_hydro.png', tag: '0 CO₂ • Dispatchable' },
  { key: 'nuclear', label: 'Nuclear', unit: 'MW', color: '#8b5cf6', icon: 'assets/sprites/icon_nuclear.png', tag: '0 CO₂ • 24h baseload' },
  { key: 'coal', label: 'Legacy Coal', unit: 'MW', color: '#ea580c', icon: 'assets/sprites/icon_coal.png', tag: 'High CO₂ • Cheap' },
];

class CleanGridApp {
  private canvas: HTMLCanvasElement;
  private renderer!: GridRenderer;
  private audio = new GridAudio();

  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private screen: GameScreen = 'title';
  private mode: 'plan' | 'running' | 'paused' | 'finished' = 'plan';

  private scenario: ScenarioDef = SCENARIOS[0];
  private selectedTitleScenarioId: string = SCENARIOS[0].id;
  private config: ResourceConfig = { ...SCENARIOS[0].initialConfig };
  private dispatch: ActiveDispatchState = {
    loadShifting: false,
    hydroReleaseHours: [],
    batterySurgeHours: [],
    eventsEnabled: true,
  };
  private simResult: DaySimulationResult;

  private currentHour = 12;
  private simSpeed = 1; // 1x = 1.4 hours/sec, 2x = 2.8 hours/sec, 4x = 5.6 hours/sec
  private timeSec = 0;
  private lastRafMs = 0;
  private rafId = 0;
  private isScrubbing = false;
  private lastAlertEventId: string | null = null;
  private lastWarnHour = -1;
  private lastGamepadPoll = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM refs
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elResultOverlay = document.getElementById('result-overlay')!;
  private elHelpOverlay = document.getElementById('help-overlay')!;
  private elScenarioGrid = document.getElementById('scenario-grid')!;
  private elResourceList = document.getElementById('resource-list')!;
  private elStageCol = document.getElementById('stage-col')!;
  private elDispatchDock = document.getElementById('dispatch-dock')!;
  private elEventBanner = document.getElementById('event-banner')!;
  private elEventTag = document.getElementById('event-tag')!;
  private elEventText = document.getElementById('event-text')!;

  private elHudBadge = document.getElementById('hud-scenario-badge')!;
  private elHudName = document.getElementById('hud-scenario-name')!;
  private elHudClock = document.getElementById('hud-clock')!;
  private elHudPhase = document.getElementById('hud-phase')!;
  private elConsolePeak = document.getElementById('console-peak')!;

  private elGaugeStab = document.getElementById('gauge-stability')!;
  private elValStab = document.getElementById('val-stability')!;
  private elBarStab = document.getElementById('bar-stability')!;
  private elSubFreq = document.getElementById('sub-freq')!;
  private elSubBrownouts = document.getElementById('sub-brownouts')!;

  private elGaugeCost = document.getElementById('gauge-cost')!;
  private elValCost = document.getElementById('val-cost')!;
  private elBarCost = document.getElementById('bar-cost')!;
  private elMarkCost = document.getElementById('mark-cost')!;
  private elSubBill = document.getElementById('sub-bill')!;
  private elSubCap = document.getElementById('sub-cap')!;

  private elGaugeCarbon = document.getElementById('gauge-carbon')!;
  private elValCarbon = document.getElementById('val-carbon')!;
  private elBarCarbon = document.getElementById('bar-carbon')!;
  private elMarkCarbon = document.getElementById('mark-carbon')!;
  private elSubTarget = document.getElementById('sub-target')!;

  private btnRun = document.getElementById('btn-run') as HTMLButtonElement;
  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnHydro = document.getElementById('btn-hydro') as HTMLButtonElement;
  private elHydroPips = document.getElementById('hydro-pips')!;
  private btnBattSurge = document.getElementById('btn-batt-surge') as HTMLButtonElement;
  private btnLoadShift = document.getElementById('btn-load-shift') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private resourceControls = new Map<
    ResourceKey,
    { slider: HTMLInputElement; valEl: HTMLElement; card: HTMLElement; minus: HTMLButtonElement; plus: HTMLButtonElement }
  >();

  constructor() {
    this.canvas = document.getElementById('grid-canvas') as HTMLCanvasElement;
    this.simResult = simulateDay(this.scenario, this.config, this.dispatch);
  }

  async boot(): Promise<void> {
    await document.fonts.ready.catch(() => undefined);

    // Load saved progress safely
    const raw = await loadState<Partial<SaveData>>('clean_grid_save', DEFAULT_SAVE);
    this.saveData = {
      ...structuredClone(DEFAULT_SAVE),
      ...raw,
      unlockedScenarioIndex: Number.isFinite(raw?.unlockedScenarioIndex)
        ? Math.max(0, Math.min(SCENARIOS.length - 1, raw.unlockedScenarioIndex!))
        : 0,
      bestStars: raw?.bestStars && typeof raw.bestStars === 'object' ? { ...raw.bestStars } : {},
      bestScore: raw?.bestScore && typeof raw.bestScore === 'object' ? { ...raw.bestScore } : {},
      totalScore: Number.isFinite(raw?.totalScore) ? raw.totalScore! : 0,
    };

    this.unsubscribeAutoSave = registerAutoSave(() => ({ clean_grid_save: this.saveData }), {
      intervalMs: 12000,
    });

    const assets = await loadRendererAssets();
    this.renderer = new GridRenderer(this.canvas, assets);

    void this.audio.init();
    this.buildScenarioCards();
    this.buildResourceControls();
    this.bindEvents();
    this.loadScenario(this.scenario.id, false);
    document.body.classList.add('on-title');
    this.updateMuteIcon();
    this.registerWindowGame();

    this.lastRafMs = performance.now();
    this.rafId = requestAnimationFrame(this.onFrame);
  }

  private buildScenarioCards(): void {
    this.elScenarioGrid.innerHTML = '';
    SCENARIOS.forEach((sc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scenario-card' + (sc.id === this.selectedTitleScenarioId ? ' selected' : '');
      const stars = this.saveData.bestStars[sc.id] ?? 0;
      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'NEW';
      btn.innerHTML = `
        <div class="sc-head">
          <span>${sc.badge} · ${sc.name}</span>
          <span class="sc-stars">${starStr}</span>
        </div>
        <div class="sc-meta">CO₂ ≥ ${sc.carbonTargetPct}% · Cap $${sc.budgetCapLcoe.toFixed(3)}/kWh · Peak ${(sc.peakDemandMW / 1000).toFixed(1)} GW</div>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('tick', 0.45);
        this.selectedTitleScenarioId = sc.id;
        this.loadScenario(sc.id, false);
        this.buildScenarioCards();
      });
      this.elScenarioGrid.appendChild(btn);
    });
  }

  private buildResourceControls(): void {
    this.elResourceList.innerHTML = '';
    this.resourceControls.clear();

    for (const meta of RESOURCE_META) {
      const card = document.createElement('div');
      card.className = 'resource-card';

      const bounds = this.scenario.bounds[meta.key];
      const val = this.config[meta.key];

      card.innerHTML = `
        <div class="res-top">
          <img class="res-icon" src="${meta.icon}" alt="${meta.label}" />
          <div class="res-meta">
            <div class="res-name-row">
              <span class="res-name"><span class="res-dot" style="background:${meta.color};"></span>${meta.label}</span>
              <span class="res-value" data-val>${val.toLocaleString()} ${meta.unit}</span>
            </div>
            <div class="res-tags">
              <span>${meta.tag}</span>
              <span data-cap>Max ${(bounds.max / 1000).toFixed(1)}k</span>
            </div>
          </div>
        </div>
        <div class="res-controls">
          <button type="button" class="step-btn" data-minus aria-label="Decrease ${meta.label}">−</button>
          <input type="range" class="res-slider" min="${bounds.min}" max="${bounds.max}" step="${bounds.step}" value="${val}" style="accent-color:${meta.color};" />
          <button type="button" class="step-btn" data-plus aria-label="Increase ${meta.label}">+</button>
        </div>
      `;

      const slider = card.querySelector('.res-slider') as HTMLInputElement;
      const valEl = card.querySelector('[data-val]') as HTMLElement;
      const minus = card.querySelector('[data-minus]') as HTMLButtonElement;
      const plus = card.querySelector('[data-plus]') as HTMLButtonElement;

      const applyVal = (next: number) => {
        const b = this.scenario.bounds[meta.key];
        const clamped = Math.max(b.min, Math.min(b.max, Math.round(next / b.step) * b.step));
        if (this.config[meta.key] !== clamped) {
          this.config[meta.key] = clamped;
          this.audio.unlockAndStartBgm();
          this.audio.play('tick', 0.35);
          this.recomputeSimulation();
          this.syncResourceUI();
          this.syncHud();
        }
      };

      slider.addEventListener('input', () => applyVal(Number(slider.value)));
      minus.addEventListener('click', () => applyVal(this.config[meta.key] - this.scenario.bounds[meta.key].step));
      plus.addEventListener('click', () => applyVal(this.config[meta.key] + this.scenario.bounds[meta.key].step));

      this.resourceControls.set(meta.key, { slider, valEl, card, minus, plus });
      this.elResourceList.appendChild(card);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    // Start CTA on Title screen
    document.getElementById('btn-start-game')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('toggle', 0.6);
      this.startScenario(this.selectedTitleScenarioId);
    });

    // Scenario menu button in top bar
    document.getElementById('btn-scenario-menu')!.addEventListener('click', () => {
      this.audio.play('tick', 0.45);
      this.mode = 'paused';
      this.screen = 'title';
      this.buildScenarioCards();
      this.elTitleOverlay.classList.add('visible');
      this.elResultOverlay.classList.remove('visible');
      this.syncWindowState();
    });

    // Transport buttons
    this.btnRun.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.toggleRunPause();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.play('tick', 0.45);
      this.simSpeed = this.simSpeed === 1 ? 2 : this.simSpeed === 2 ? 4 : 1;
      this.btnSpeed.textContent = `${this.simSpeed}x`;
    });

    // Active dispatch buttons
    this.btnHydro.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.triggerHydro();
    });

    this.btnBattSurge.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.triggerBatterySurge();
    });

    this.btnLoadShift.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.toggleLoadShift();
    });

    // Utility buttons
    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteIcon();
    });

    document.getElementById('btn-help')!.addEventListener('click', () => {
      this.audio.play('tick', 0.45);
      this.elHelpOverlay.classList.add('visible');
    });
    document.getElementById('btn-close-help')!.addEventListener('click', () => {
      this.audio.play('tick', 0.45);
      this.elHelpOverlay.classList.remove('visible');
    });

    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.audio.play('toggle', 0.5);
      this.resetDay(false);
    });

    // Result modal buttons
    document.getElementById('btn-result-retry')!.addEventListener('click', () => {
      this.audio.play('toggle', 0.5);
      this.elResultOverlay.classList.remove('visible');
      this.resetDay(true);
    });

    document.getElementById('btn-result-next')!.addEventListener('click', () => {
      this.audio.play('toggle', 0.6);
      this.elResultOverlay.classList.remove('visible');
      const nextIdx = (this.scenario.index + 1) % SCENARIOS.length;
      this.startScenario(SCENARIOS[nextIdx].id);
    });

    // Interactive chart scrubbing (pointerdown / pointermove / pointerup)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      const h = this.renderer.hitTestChartHour(e.clientX, e.clientY);
      if (h !== null) {
        this.audio.unlockAndStartBgm();
        this.isScrubbing = true;
        this.canvas.setPointerCapture(e.pointerId);
        if (this.mode === 'running') this.mode = 'paused';
        this.currentHour = h;
        this.syncHud();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isScrubbing) return;
      const h = this.renderer.hitTestChartHour(e.clientX, e.clientY);
      if (h !== null) {
        this.currentHour = h;
        this.syncHud();
      }
    });

    const endScrub = () => {
      this.isScrubbing = false;
    };
    this.canvas.addEventListener('pointerup', endScrub);
    this.canvas.addEventListener('pointercancel', endScrub);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (this.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startScenario(this.selectedTitleScenarioId);
        return;
      }
      if (this.elHelpOverlay.classList.contains('visible') && e.code === 'Escape') {
        this.elHelpOverlay.classList.remove('visible');
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.toggleRunPause();
      } else if (e.code === 'KeyH') {
        this.triggerHydro();
      } else if (e.code === 'KeyB') {
        this.triggerBatterySurge();
      } else if (e.code === 'KeyL') {
        this.toggleLoadShift();
      } else if (e.code === 'KeyM') {
        this.audio.toggleMute();
        this.updateMuteIcon();
      } else if (e.code === 'ArrowRight') {
        if (this.mode === 'running') this.mode = 'paused';
        this.currentHour = Math.min(23, Math.floor(this.currentHour) + 1);
        this.syncHud();
      } else if (e.code === 'ArrowLeft') {
        if (this.mode === 'running') this.mode = 'paused';
        this.currentHour = Math.max(0, Math.floor(this.currentHour) - 1);
        this.syncHud();
      }
    });
  }

  public startScenario(scenarioId?: string): void {
    const id = scenarioId ?? this.selectedTitleScenarioId;
    this.selectedTitleScenarioId = id;
    this.loadScenario(id, false);
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.elTitleOverlay.classList.remove('visible');
    this.elResultOverlay.classList.remove('visible');
    this.elHelpOverlay.classList.remove('visible');
    this.syncHud();
    this.syncWindowState();
  }

  private loadScenario(id: string, keepConfig: boolean): void {
    this.scenario = getScenarioById(id);
    if (!keepConfig) {
      this.config = { ...this.scenario.initialConfig };
    }
    this.dispatch = {
      loadShifting: false,
      hydroReleaseHours: [],
      batterySurgeHours: [],
      eventsEnabled: true,
    };
    this.mode = 'plan';
    this.currentHour = 18; // Focus initial playhead right on the critical dusk peak!
    this.lastAlertEventId = null;
    this.lastWarnHour = -1;
    this.recomputeSimulation();
    this.syncResourceUI();
    this.syncHud();
  }

  private resetDay(keepConfig: boolean): void {
    this.loadScenario(this.scenario.id, keepConfig);
    this.screen = 'playing';
    this.syncWindowState();
  }

  public runDay(): void {
    if (this.screen !== 'playing') this.startScenario(this.scenario.id);
    if (this.mode === 'plan' || this.mode === 'finished') {
      this.dispatch.hydroReleaseHours = [];
      this.dispatch.batterySurgeHours = [];
      this.currentHour = 0;
      this.lastAlertEventId = null;
      this.lastWarnHour = -1;
      this.recomputeSimulation();
    }
    this.mode = 'running';
    this.audio.play('toggle', 0.55);
    this.syncHud();
    this.syncWindowState();
  }

  private toggleRunPause(): void {
    if (this.mode === 'running') {
      this.mode = 'paused';
      this.audio.play('tick', 0.45);
    } else if (this.mode === 'paused') {
      this.mode = 'running';
      this.audio.play('toggle', 0.5);
    } else {
      this.runDay();
      return;
    }
    this.syncHud();
    this.syncWindowState();
  }

  public triggerHydro(): boolean {
    if (this.dispatch.hydroReleaseHours.length >= this.scenario.hydroReserves) return false;
    const h = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
    if (isEmergencyHydroActive(h, this.dispatch.hydroReleaseHours)) return false;
    this.dispatch.hydroReleaseHours.push(h);
    this.audio.play('hydro', 0.75);
    navigator.vibrate?.(18);
    this.recomputeSimulation();
    this.syncHud();
    return true;
  }

  public triggerBatterySurge(): boolean {
    if (this.config.batteryMWh <= 0) return false;
    const h = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
    if (isBatterySurgeActive(h, this.dispatch.batterySurgeHours)) return false;
    if (this.dispatch.batterySurgeHours.length >= 2) return false;
    this.dispatch.batterySurgeHours.push(h);
    this.audio.play('battery', 0.7);
    navigator.vibrate?.(15);
    this.recomputeSimulation();
    this.syncHud();
    return true;
  }

  public toggleLoadShift(): void {
    this.dispatch.loadShifting = !this.dispatch.loadShifting;
    this.audio.play('toggle', 0.55);
    this.recomputeSimulation();
    this.syncHud();
  }

  private recomputeSimulation(): void {
    this.simResult = simulateDay(this.scenario, this.config, this.dispatch);
  }

  private syncResourceUI(): void {
    this.elConsolePeak.textContent = `Peak: ${(this.scenario.peakDemandMW / 1000).toFixed(1)} GW`;
    for (const meta of RESOURCE_META) {
      const ctrl = this.resourceControls.get(meta.key);
      if (!ctrl) continue;
      const b = this.scenario.bounds[meta.key];
      const val = this.config[meta.key];
      const locked = b.max === b.min;
      ctrl.slider.min = String(b.min);
      ctrl.slider.max = String(b.max);
      ctrl.slider.step = String(b.step);
      ctrl.slider.value = String(val);
      ctrl.slider.disabled = locked;
      ctrl.minus.disabled = locked || val <= b.min;
      ctrl.plus.disabled = locked || val >= b.max;
      ctrl.card.classList.toggle('locked', locked);
      ctrl.valEl.textContent = locked ? 'RETIRED' : `${val.toLocaleString()} ${meta.unit}`;
      const capEl = ctrl.card.querySelector('[data-cap]');
      if (capEl) capEl.textContent = locked ? '0 MW Cap' : `Max ${(b.max / 1000).toFixed(1)}k`;
    }
  }

  private syncHud(): void {
    const hIdx = Math.max(0, Math.min(23, Math.floor(this.currentHour)));
    const snap = this.simResult.hours[hIdx] ?? this.simResult.hours[0];

    this.elHudBadge.textContent = this.scenario.badge;
    this.elHudName.textContent = this.scenario.name;

    const mins = Math.floor((this.currentHour - Math.floor(this.currentHour)) * 60);
    this.elHudClock.textContent = `${String(hIdx).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    this.elHudPhase.textContent =
      this.mode === 'running' ? 'LIVE' : this.mode === 'paused' ? 'HOLD' : this.mode === 'finished' ? 'DONE' : 'PLAN';

    // Stability gauge (use worst-so-far in live run, or projected full-day min in plan mode)
    const stabVal = Math.round(this.simResult.minStabilityPct);
    this.elValStab.textContent = `${stabVal}%`;
    this.elBarStab.style.width = `${stabVal}%`;
    this.elBarStab.style.background = stabVal >= 75 ? 'var(--lime)' : stabVal >= 50 ? 'var(--amber)' : 'var(--crimson)';
    this.elGaugeStab.className = `gauge-pill ${stabVal >= 75 ? 'status-ok' : stabVal >= 50 ? 'status-warn' : 'status-bad'}`;
    this.elSubFreq.textContent = `${snap.frequencyHz.toFixed(2)} Hz`;
    this.elSubBrownouts.textContent = `${this.simResult.brownoutHours} brownout${this.simResult.brownoutHours === 1 ? '' : 's'}`;

    // Cost LCOE gauge (scale 0.06..0.15 $/kWh)
    const lcoe = this.simResult.lcoePerKwh;
    const cap = this.scenario.budgetCapLcoe;
    const costPct = Math.max(5, Math.min(100, ((lcoe - 0.05) / 0.10) * 100));
    const capPct = Math.max(5, Math.min(98, ((cap - 0.05) / 0.10) * 100));
    this.elValCost.textContent = `$${lcoe.toFixed(3)}/kWh`;
    this.elBarCost.style.width = `${costPct}%`;
    this.elBarCost.style.background = this.simResult.passedBudget ? 'var(--cyan)' : 'var(--crimson)';
    this.elMarkCost.style.left = `${capPct}%`;
    this.elGaugeCost.className = `gauge-pill ${this.simResult.passedBudget ? 'status-ok' : 'status-bad'}`;
    this.elSubBill.textContent = `$${this.simResult.householdMonthlyBill}/mo home`;
    this.elSubCap.textContent = `Cap $${cap.toFixed(3)}`;

    // Carbon reduction gauge
    const cPct = Math.round(this.simResult.carbonReductionPct);
    const cTarget = this.scenario.carbonTargetPct;
    this.elValCarbon.textContent = `${cPct}%`;
    this.elBarCarbon.style.width = `${cPct}%`;
    this.elBarCarbon.style.background = this.simResult.passedCarbon ? 'var(--teal)' : 'var(--amber)';
    this.elMarkCarbon.style.left = `${cTarget}%`;
    this.elGaugeCarbon.className = `gauge-pill ${this.simResult.passedCarbon ? 'status-ok' : 'status-warn'}`;
    this.elSubTarget.textContent = `Goal ${cTarget}%+`;

    // Transport button state
    if (this.mode === 'running') {
      this.btnRun.textContent = '⏸ PAUSE';
      this.btnRun.classList.add('running');
    } else if (this.mode === 'paused') {
      this.btnRun.textContent = '▶ RESUME';
      this.btnRun.classList.remove('running');
    } else {
      this.btnRun.textContent = '▶ RUN 24H';
      this.btnRun.classList.remove('running');
    }

    // Hydro release button + pips
    const hydroUsed = this.dispatch.hydroReleaseHours.length;
    const hydroActive = isEmergencyHydroActive(hIdx, this.dispatch.hydroReleaseHours);
    this.btnHydro.disabled = hydroUsed >= this.scenario.hydroReserves && !hydroActive;
    this.btnHydro.className = `btn-dispatch ${hydroActive ? 'hydro-active' : 'hydro-ready'}`;
    this.elHydroPips.innerHTML = Array.from({ length: this.scenario.hydroReserves }, (_, i) =>
      `<span class="pip ${i < this.scenario.hydroReserves - hydroUsed ? '' : 'used'}"></span>`,
    ).join('');

    // Battery surge button
    const battActive = isBatterySurgeActive(hIdx, this.dispatch.batterySurgeHours);
    const battLeft = 2 - this.dispatch.batterySurgeHours.length;
    this.btnBattSurge.disabled = this.config.batteryMWh <= 0 || (battLeft <= 0 && !battActive);
    this.btnBattSurge.className = `btn-dispatch ${battActive ? 'batt-active' : ''}`;
    this.btnBattSurge.textContent = battActive ? '⚡ Surge ACTIVE' : `⚡ Batt Surge (${battLeft})`;

    // Load shift toggle
    this.btnLoadShift.className = `btn-dispatch ${this.dispatch.loadShifting ? 'shift-on' : ''}`;
    this.btnLoadShift.textContent = `🌙 Load Shift: ${this.dispatch.loadShifting ? 'ON' : 'OFF'}`;

    // Event banner
    if (snap.activeEvent) {
      this.elEventBanner.className = 'visible';
      this.elEventTag.textContent = `EVENT ${String(snap.activeEvent.startHour).padStart(2, '0')}:00`;
      this.elEventText.textContent = `${snap.activeEvent.title}: ${snap.activeEvent.description}`;
    } else if (snap.brownout) {
      this.elEventBanner.className = 'visible';
      this.elEventTag.textContent = 'DUSK BROWNOUT';
      this.elEventText.textContent = `Shortfall of ${Math.round(snap.deficitMW).toLocaleString()} MW! Add Battery MWh or fire Hydro Release.`;
    } else {
      this.elEventBanner.className = '';
    }
  }

  private updateMuteIcon(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMute.classList.toggle('active', muted);
  }

  private finishDay(): void {
    this.mode = 'finished';
    this.screen = 'gameover';
    const res = this.simResult;

    if (res.won) {
      this.audio.play('win', 0.75);
      const prevStars = this.saveData.bestStars[this.scenario.id] ?? 0;
      const prevScore = this.saveData.bestScore[this.scenario.id] ?? 0;
      this.saveData.bestStars[this.scenario.id] = Math.max(prevStars, res.stars);
      this.saveData.bestScore[this.scenario.id] = Math.max(prevScore, res.score);
      this.saveData.unlockedScenarioIndex = Math.max(
        this.saveData.unlockedScenarioIndex,
        Math.min(SCENARIOS.length - 1, this.scenario.index + 1),
      );
      this.saveData.totalScore = Object.values(this.saveData.bestScore).reduce((a, b) => a + b, 0);
      void saveState('clean_grid_save', this.saveData);
    } else {
      this.audio.play('fail', 0.75);
    }

    const kicker = document.getElementById('result-kicker')!;
    const title = document.getElementById('result-title')!;
    const desc = document.getElementById('result-desc')!;
    const stats = document.getElementById('result-stats')!;
    const nextBtn = document.getElementById('btn-result-next') as HTMLButtonElement;

    kicker.textContent = `${this.scenario.badge} · ${this.scenario.name.toUpperCase()} — 24H REPORT`;
    if (res.won) {
      title.textContent = `GRID STABILIZED ${'★'.repeat(res.stars)}${'☆'.repeat(3 - res.stars)}`;
      desc.textContent = `You powered 10 million residents cleanly through the dusk peak with a score of ${res.score.toLocaleString()} pts.`;
      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = this.scenario.index < SCENARIOS.length - 1 ? 'NEXT SCENARIO →' : 'REPLAY CAMPAIGN →';
    } else {
      title.textContent = res.blackoutHour !== null ? 'REGIONAL BLACKOUT' : 'TARGET MISSED';
      desc.textContent = res.failReason ?? 'Adjust generation mix and battery storage, then run the day again.';
      nextBtn.style.display = 'none';
    }

    stats.innerHTML = `
      <div class="result-stat ${res.passedReliability ? 'pass' : 'fail'}">
        <span class="result-stat-label">Reliability</span>
        <span class="result-stat-val">${Math.round(res.minStabilityPct)}%</span>
        <span class="result-stat-sub">${res.brownoutHours} brownout hrs</span>
      </div>
      <div class="result-stat ${res.passedBudget ? 'pass' : 'fail'}">
        <span class="result-stat-label">LCOE Budget</span>
        <span class="result-stat-val">$${res.lcoePerKwh.toFixed(3)}</span>
        <span class="result-stat-sub">Cap $${this.scenario.budgetCapLcoe.toFixed(3)} · $${res.householdMonthlyBill}/mo</span>
      </div>
      <div class="result-stat ${res.passedCarbon ? 'pass' : 'fail'}">
        <span class="result-stat-label">CO₂ Cut</span>
        <span class="result-stat-val">${res.carbonReductionPct.toFixed(1)}%</span>
        <span class="result-stat-sub">Target ${this.scenario.carbonTargetPct}%+</span>
      </div>
    `;

    this.elResultOverlay.classList.add('visible');
    this.syncHud();
    this.syncWindowState();
  }

  private pollGamepad(nowMs: number): void {
    if (nowMs - this.lastGamepadPoll < 160) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    this.lastGamepadPoll = nowMs;

    if (pad.buttons[0]?.pressed) {
      if (this.screen === 'title') this.startScenario(this.selectedTitleScenarioId);
      else if (this.screen === 'playing') this.toggleRunPause();
    } else if (pad.buttons[2]?.pressed && this.screen === 'playing') {
      this.triggerHydro();
    } else if (pad.buttons[3]?.pressed && this.screen === 'playing') {
      this.triggerBatterySurge();
    } else if (pad.buttons[1]?.pressed && this.screen === 'playing') {
      this.toggleLoadShift();
    }
  }

  public stepSim(dtSec: number): void {
    const dt = Math.max(0, Math.min(0.25, dtSec));
    this.timeSec += dt;

    if (this.screen === 'title') {
      // Gentle ambient 24-hour loop behind title overlay
      this.currentHour = (this.currentHour + dt * 1.1) % 24;
      return;
    }

    if (this.screen === 'playing' && this.mode === 'running') {
      const prevHourIdx = Math.floor(this.currentHour);
      const hoursPerSec = 1.35 * this.simSpeed;
      this.currentHour += dt * hoursPerSec;

      const currHourIdx = Math.min(23, Math.floor(this.currentHour));
      const snap = this.simResult.hours[currHourIdx];

      if (snap?.activeEvent && snap.activeEvent.id !== this.lastAlertEventId) {
        this.lastAlertEventId = snap.activeEvent.id;
        this.audio.play('alert', 0.65);
      }
      if (snap?.brownout && currHourIdx !== this.lastWarnHour) {
        this.lastWarnHour = currHourIdx;
        this.audio.play('warn', 0.55);
      }

      // Immediate blackout check during live playback
      if (this.simResult.blackoutHour !== null && this.currentHour >= this.simResult.blackoutHour + 0.9) {
        this.currentHour = this.simResult.blackoutHour;
        this.finishDay();
        return;
      }

      if (this.currentHour >= 23.95) {
        this.currentHour = 23;
        this.finishDay();
        return;
      }

      if (currHourIdx !== prevHourIdx) {
        this.syncHud();
      } else {
        // Keep clock minutes smooth
        const mins = Math.floor((this.currentHour - Math.floor(this.currentHour)) * 60);
        this.elHudClock.textContent = `${String(currHourIdx).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
      }
    }
  }

  private getStageRect(): { x: number; y: number; w: number; h: number } {
    const stageBox = this.elStageCol.getBoundingClientRect();
    const dockBox = this.elDispatchDock.getBoundingClientRect();
    const bannerVisible = this.elEventBanner.classList.contains('visible');
    const bannerBox = bannerVisible ? this.elEventBanner.getBoundingClientRect() : null;
    const canvasBox = this.canvas.getBoundingClientRect();

    const x = Math.max(6, stageBox.left - canvasBox.left);
    const y = Math.max(6, stageBox.top - canvasBox.top);
    const w = Math.max(120, stageBox.width);
    const bottomEdge = bannerBox && bannerBox.height > 0 ? Math.min(dockBox.top, bannerBox.top) : dockBox.top;
    const bottom = Math.max(y + 120, bottomEdge - canvasBox.top - 8);
    return { x, y, w, h: Math.max(120, bottom - y) };
  }

  private onFrame = (nowMs: number): void => {
    const dt = Math.min(0.1, (nowMs - this.lastRafMs) / 1000);
    this.lastRafMs = nowMs;

    this.pollGamepad(nowMs);
    this.stepSim(dt);

    if (this.renderer) {
      this.renderer.render({
        timeSec: this.timeSec,
        scenario: this.scenario,
        config: this.config,
        dispatch: this.dispatch,
        sim: this.simResult,
        currentHour: this.currentHour,
        isRunning: this.mode === 'running',
        stageRect: this.getStageRect(),
      });
    }

    this.syncWindowState();
    this.rafId = requestAnimationFrame(this.onFrame);
  };

  private syncWindowState(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen,
      mode: this.mode,
      score: this.simResult.score || this.saveData.totalScore,
      lives: Math.max(0, 3 - this.simResult.brownoutHours),
      scenarioId: this.scenario.id,
      hour: Number(this.currentHour.toFixed(2)),
      stability: Math.round(this.simResult.minStabilityPct),
      lcoe: Number(this.simResult.lcoePerKwh.toFixed(4)),
      carbonPct: Number(this.simResult.carbonReductionPct.toFixed(1)),
      blackout: this.simResult.blackoutHour !== null,
      won: this.simResult.won,
      player: { x: Math.round(this.currentHour * 40), y: Math.round(this.simResult.minStabilityPct) },
    };
  }

  private registerWindowGame(): void {
    window.game = {
      state: {
        screen: this.screen,
        mode: this.mode,
        score: 0,
        lives: 3,
        scenarioId: this.scenario.id,
        hour: this.currentHour,
        stability: 100,
        lcoe: this.simResult.lcoePerKwh,
        carbonPct: this.simResult.carbonReductionPct,
        blackout: false,
        won: false,
        player: { x: 0, y: 100 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) this.stepSim(dt);
        this.syncHud();
        this.syncWindowState();
      },
      pause: () => {
        if (this.mode === 'running') this.mode = 'paused';
        this.syncHud();
        this.syncWindowState();
      },
      resume: () => {
        if (this.mode === 'paused') this.mode = 'running';
        this.syncHud();
        this.syncWindowState();
      },
      startScenario: (id?: string) => this.startScenario(id),
      runDay: () => this.runDay(),
      triggerHydro: () => this.triggerHydro(),
      triggerBatterySurge: () => this.triggerBatterySurge(),
      toggleLoadShift: () => this.toggleLoadShift(),
      setResource: (key: ResourceKey, value: number) => {
        const b = this.scenario.bounds[key];
        this.config[key] = Math.max(b.min, Math.min(b.max, value));
        this.recomputeSimulation();
        this.syncResourceUI();
        this.syncHud();
        this.syncWindowState();
      },
    };
    this.syncWindowState();
  }
}

const app = new CleanGridApp();
void app.boot();

import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { BindingStatus, LabState, MarketMetrics, PolicyMode } from './types';
import { SCENARIOS, formatMoneyArea, formatPrice, formatQty, getScenario } from './scenarios';
import { classifyElasticity, computeMarketMetrics } from './econ';
import { GraphRenderer } from './renderer';

const SAVE_KEY = 'price_wedge_lab_v1';

const audio = createAudio({
  bgmVolume: 0.28,
  sfxVolume: 0.65,
  defaultSfxMinGapMs: 35,
});

let audioLoaded = false;
let bgmStarted = false;

async function initAudio(): Promise<void> {
  if (audioLoaded) return;
  audioLoaded = true;
  await audio.load({
    bgm: 'assets/audio/bgm_lab.mp3',
    tick: 'assets/audio/sfx_tick.wav',
    click: 'assets/audio/sfx_click.wav',
    binding: 'assets/audio/sfx_binding.wav',
    nonbinding: 'assets/audio/sfx_nonbinding.wav',
    shock: 'assets/audio/sfx_shock.wav',
    reset: 'assets/audio/sfx_reset.wav',
    discover: 'assets/audio/sfx_discover.wav',
  });
}

function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted && !audio.isMuted()) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
  }
}

function slopeToSliderValue(slope: number): number {
  // Slider 0..100: left (0) = very inelastic (slope 2.4), right (100) = very elastic (slope 0.35)
  const t = (2.4 - slope) / (2.4 - 0.35);
  return Math.round(Math.max(0, Math.min(100, t * 100)));
}

function sliderValueToSlope(val: number): number {
  const t = Math.max(0, Math.min(100, val)) / 100;
  return 2.4 - t * (2.4 - 0.35);
}

function createInitialState(): LabState {
  const scenario = SCENARIOS[0];
  return {
    screen: 'title',
    scenarioId: scenario.id,
    mode: scenario.defaultMode,
    ceilingPrice: scenario.defaultCeilingNorm,
    floorPrice: scenario.defaultFloorNorm,
    demandSlope: scenario.defaultDemandSlope,
    supplySlope: scenario.defaultSupplySlope,
    shockTarget: 0,
    shockLevel: 0,
    time: 0,
    paused: false,
    muted: false,
    draggingBar: null,
    hoveredBar: null,
    discoveries: {
      nonBindingTested: false,
      bindingCeiling: false,
      bindingFloor: false,
      panicShockSqueeze: false,
      elasticityExplored: false,
    },
    score: 0,
    lastToast: '',
    toastTimer: 0,
  };
}

class PriceWedgeLabApp {
  private state: LabState = createInitialState();
  private renderer: GraphRenderer;
  private canvas: HTMLCanvasElement;
  private canvasWrap: HTMLElement;
  private rafId = 0;
  private lastFrameMs = 0;
  private lastTickPrice = -999;
  private prevStatus: BindingStatus = 'equilibrium';
  private gamepadCooldown = 0;

  // Cached DOM references
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private scenarioBar: HTMLElement;
  private modeBtns: NodeListOf<HTMLButtonElement>;
  private shockBtn: HTMLButtonElement;
  private resetBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private progressEl: HTMLElement;
  private hintEl: HTMLElement;
  private toastEl: HTMLElement;

  // Readout DOM elements
  private valPrice: HTMLElement;
  private valQty: HTMLElement;
  private valGapLabel: HTMLElement;
  private valGap: HTMLElement;
  private cardGap: HTMLElement;
  private valDwl: HTMLElement;
  private valCs: HTMLElement;
  private valPs: HTMLElement;

  // Elasticity controls
  private sliderDemand: HTMLInputElement;
  private sliderSupply: HTMLInputElement;
  private valEd: HTMLElement;
  private valEs: HTMLElement;
  private badgeEd: HTMLElement;
  private badgeEs: HTMLElement;
  private fillEd: HTMLElement;
  private fillEs: HTMLElement;

  // Margin note DOM
  private noteCard: HTMLElement;
  private noteTag: HTMLElement;
  private noteHeadline: HTMLElement;
  private noteBody: HTMLElement;
  private noteFormula: HTMLElement;

  constructor() {
    this.canvas = document.getElementById('lab-canvas') as HTMLCanvasElement;
    this.canvasWrap = document.getElementById('canvas-wrap') as HTMLElement;
    this.renderer = new GraphRenderer(this.canvas);

    this.titleOverlay = document.getElementById('title-overlay') as HTMLElement;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.scenarioBar = document.getElementById('scenario-bar') as HTMLElement;
    this.modeBtns = document.querySelectorAll<HTMLButtonElement>('[data-mode]');
    this.shockBtn = document.getElementById('btn-shock') as HTMLButtonElement;
    this.resetBtn = document.getElementById('btn-reset') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.progressEl = document.getElementById('lab-progress') as HTMLElement;
    this.hintEl = document.getElementById('canvas-hint') as HTMLElement;
    this.toastEl = document.getElementById('discovery-toast') as HTMLElement;

    this.valPrice = document.getElementById('val-price') as HTMLElement;
    this.valQty = document.getElementById('val-qty') as HTMLElement;
    this.valGapLabel = document.getElementById('val-gap-label') as HTMLElement;
    this.valGap = document.getElementById('val-gap') as HTMLElement;
    this.cardGap = document.getElementById('card-gap') as HTMLElement;
    this.valDwl = document.getElementById('val-dwl') as HTMLElement;
    this.valCs = document.getElementById('val-cs') as HTMLElement;
    this.valPs = document.getElementById('val-ps') as HTMLElement;

    this.sliderDemand = document.getElementById('slider-demand') as HTMLInputElement;
    this.sliderSupply = document.getElementById('slider-supply') as HTMLInputElement;
    this.valEd = document.getElementById('val-ed') as HTMLElement;
    this.valEs = document.getElementById('val-es') as HTMLElement;
    this.badgeEd = document.getElementById('badge-ed') as HTMLElement;
    this.badgeEs = document.getElementById('badge-es') as HTMLElement;
    this.fillEd = document.getElementById('fill-ed') as HTMLElement;
    this.fillEs = document.getElementById('fill-es') as HTMLElement;

    this.noteCard = document.getElementById('margin-note') as HTMLElement;
    this.noteTag = document.getElementById('note-tag') as HTMLElement;
    this.noteHeadline = document.getElementById('note-headline') as HTMLElement;
    this.noteBody = document.getElementById('note-body') as HTMLElement;
    this.noteFormula = document.getElementById('note-formula') as HTMLElement;

    this.buildScenarioButtons();
    this.bindEvents();
    this.updateDeviceHint();
    this.exposeWindowHandle();

    // Hydrate saved discoveries
    void loadState<{ discoveries?: Partial<LabState['discoveries']> }>(SAVE_KEY, {}).then((saved) => {
      if (saved?.discoveries) {
        this.state.discoveries = { ...this.state.discoveries, ...saved.discoveries };
        this.recomputeScore();
        this.syncHud(this.getMetrics());
      }
    });

    void initAudio();

    const initialMetrics = this.getMetrics();
    this.prevStatus = initialMetrics.status;
    this.handleResize();
    this.syncControlsToState();
    this.syncHud(initialMetrics);

    // Wait for offline fonts then render crisp text
    void document.fonts.ready.then(() => {
      this.renderer.render(this.state, this.getMetrics(), getScenario(this.state.scenarioId));
    });

    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  private getMetrics(): MarketMetrics {
    return computeMarketMetrics(this.state, getScenario(this.state.scenarioId));
  }

  private buildScenarioButtons(): void {
    this.scenarioBar.innerHTML = '';
    for (const sc of SCENARIOS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scenario-pill';
      btn.dataset.scenario = sc.id;
      btn.textContent = sc.shortName;
      btn.addEventListener('click', () => {
        unlockAndStartBgm();
        this.selectScenario(sc.id);
      });
      this.scenarioBar.appendChild(btn);
    }
  }

  private selectScenario(id: string): void {
    const sc = getScenario(id);
    this.state.scenarioId = sc.id;
    this.state.mode = sc.defaultMode;
    this.state.demandSlope = sc.defaultDemandSlope;
    this.state.supplySlope = sc.defaultSupplySlope;
    this.state.ceilingPrice = sc.defaultCeilingNorm;
    this.state.floorPrice = sc.defaultFloorNorm;
    this.state.shockTarget = 0;
    this.state.shockLevel = 0;
    audio.playSfx('click', { volume: 0.55 });
    this.syncControlsToState();
    const m = this.getMetrics();
    this.prevStatus = m.status;
    this.checkDiscoveries(m, false);
    this.syncHud(m);
  }

  private bindEvents(): void {
    // Start button (and clicking anywhere on overlay CTA)
    const startGame = (): void => {
      if (this.state.screen === 'playing') return;
      unlockAndStartBgm();
      this.state.screen = 'playing';
      document.body.classList.remove('is-title');
      this.titleOverlay.classList.add('hidden');
      this.titleOverlay.setAttribute('aria-hidden', 'true');
      this.handleResize();
      audio.playSfx('reset', { volume: 0.55 });
      const sc = getScenario(this.state.scenarioId);
      this.state.ceilingPrice = sc.defaultCeilingNorm;
      this.state.floorPrice = sc.defaultFloorNorm;
      const m = this.getMetrics();
      this.prevStatus = m.status;
      this.syncHud(m);
    };

    this.startBtn.addEventListener('click', startGame);

    // Policy mode toggles
    this.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAndStartBgm();
        const mode = btn.dataset.mode as PolicyMode;
        this.state.mode = mode;
        audio.playSfx('click', { volume: 0.5 });
        this.syncControlsToState();
        const m = this.getMetrics();
        this.handleStatusTransition(m);
        this.syncHud(m);
      });
    });

    // Panic Buying Shock button
    this.shockBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      this.toggleShock();
    });

    // Reset Equilibrium button
    this.resetBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      this.resetToEquilibrium();
    });

    // Mute button
    this.muteBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      const muted = audio.toggleMute();
      this.state.muted = muted;
      if (!muted && !bgmStarted) {
        bgmStarted = true;
        audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 400 });
      }
      this.muteBtn.textContent = muted ? '🔇' : '🔊';
      this.muteBtn.setAttribute('aria-label', muted ? 'Unmute Audio' : 'Mute Audio');
    });

    // Elasticity sliders
    this.sliderDemand.addEventListener('input', () => {
      unlockAndStartBgm();
      this.state.demandSlope = sliderValueToSlope(Number(this.sliderDemand.value));
      this.markDiscovery('elasticityExplored', 'Discovery: Elasticity & Wedge Impact');
      const m = this.getMetrics();
      this.syncHud(m);
    });

    this.sliderSupply.addEventListener('input', () => {
      unlockAndStartBgm();
      this.state.supplySlope = sliderValueToSlope(Number(this.sliderSupply.value));
      this.markDiscovery('elasticityExplored', 'Discovery: Elasticity & Wedge Impact');
      const m = this.getMetrics();
      this.syncHud(m);
    });

    // Direct canvas pointer dragging
    const getCanvasCoords = (e: PointerEvent): { x: number; y: number } => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing') return;
      unlockAndStartBgm();
      const { x, y } = getCanvasCoords(e);
      let hit = this.renderer.hitTestBar(x, y, this.state);

      // If user taps inside plot while in single-bar mode, immediately jump/drag that bar!
      if (!hit && this.state.mode !== 'both') {
        const plot = this.renderer.getPlotRect();
        if (x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h) {
          hit = this.state.mode;
        }
      }

      if (hit) {
        this.state.draggingBar = hit;
        this.canvas.setPointerCapture(e.pointerId);
        this.updateDraggedPrice(this.renderer.yToP(y), true);
        navigator.vibrate?.(10);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state.screen !== 'playing') return;
      const { x, y } = getCanvasCoords(e);
      if (this.state.draggingBar) {
        this.updateDraggedPrice(this.renderer.yToP(y), false);
      } else {
        const hit = this.renderer.hitTestBar(x, y, this.state);
        this.state.hoveredBar = hit;
        this.canvas.style.cursor = hit ? 'ns-resize' : 'default';
      }
    });

    const endDrag = (e: PointerEvent): void => {
      if (!this.state.draggingBar) return;
      this.state.draggingBar = null;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
      this.canvas.style.cursor = 'default';
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.target instanceof HTMLInputElement) return;

      const step = e.shiftKey ? 0.8 : 2.5;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        unlockAndStartBgm();
        this.nudgeActiveBar(step);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        unlockAndStartBgm();
        this.nudgeActiveBar(-step);
      } else if (e.key === 'p' || e.key === 'P') {
        unlockAndStartBgm();
        this.toggleShock();
      } else if (e.key === 'r' || e.key === 'R') {
        unlockAndStartBgm();
        this.resetToEquilibrium();
      } else if (e.key === 'c' || e.key === 'C') {
        unlockAndStartBgm();
        this.state.mode = 'ceiling';
        this.syncControlsToState();
        this.syncHud(this.getMetrics());
      } else if (e.key === 'f' || e.key === 'F') {
        unlockAndStartBgm();
        this.state.mode = 'floor';
        this.syncControlsToState();
        this.syncHud(this.getMetrics());
      } else if (e.key === 'b' || e.key === 'B') {
        unlockAndStartBgm();
        this.state.mode = 'both';
        this.syncControlsToState();
        this.syncHud(this.getMetrics());
      } else if (e.key === 'm' || e.key === 'M') {
        this.muteBtn.click();
      }
    });

    window.addEventListener('resize', () => this.handleResize());
  }

  private updateDeviceHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.hintEl.textContent = isCoarse
      ? 'Drag the glowing policy bar up or down along the price axis'
      : 'Drag policy bar up/down · ↑↓ Arrows to fine-tune · P Panic Shock · R Reset';
  }

  private updateDraggedPrice(newP: number, immediateClick: boolean): void {
    const clamped = Math.max(6, Math.min(94, newP));
    if (this.state.draggingBar === 'ceiling') {
      this.state.ceilingPrice = clamped;
    } else if (this.state.draggingBar === 'floor') {
      this.state.floorPrice = clamped;
    }

    if (immediateClick || Math.abs(clamped - this.lastTickPrice) >= 2.2) {
      this.lastTickPrice = clamped;
      audio.playSfx('tick', {
        volume: 0.32,
        rate: 0.85 + (clamped / 100) * 0.4,
      });
    }

    const m = this.getMetrics();
    this.handleStatusTransition(m);
    this.checkDiscoveries(m, true);
    this.syncHud(m);
  }

  private nudgeActiveBar(delta: number): void {
    if (this.state.mode === 'floor') {
      this.state.floorPrice = Math.max(6, Math.min(94, this.state.floorPrice + delta));
    } else {
      this.state.ceilingPrice = Math.max(6, Math.min(94, this.state.ceilingPrice + delta));
    }
    audio.playSfx('tick', { volume: 0.3 });
    const m = this.getMetrics();
    this.handleStatusTransition(m);
    this.checkDiscoveries(m, true);
    this.syncHud(m);
  }

  private toggleShock(): void {
    this.state.shockTarget = this.state.shockTarget > 0.5 ? 0 : 1;
    audio.playSfx(this.state.shockTarget > 0.5 ? 'shock' : 'reset', { volume: 0.65 });
    navigator.vibrate?.(18);
    this.syncControlsToState();
    const m = this.getMetrics();
    this.syncHud(m);
  }

  private resetToEquilibrium(): void {
    const sc = getScenario(this.state.scenarioId);
    this.state.shockTarget = 0;
    this.state.shockLevel = 0;
    this.state.demandSlope = sc.defaultDemandSlope;
    this.state.supplySlope = sc.defaultSupplySlope;
    this.state.ceilingPrice = 50; // Exactly at equilibrium (non-binding)
    this.state.floorPrice = 50;
    audio.playSfx('reset', { volume: 0.55 });
    this.syncControlsToState();
    const m = this.getMetrics();
    this.prevStatus = m.status;
    this.syncHud(m);
  }

  private handleStatusTransition(m: MarketMetrics): void {
    if (m.status === this.prevStatus) return;
    const wasBinding = this.prevStatus === 'binding-ceiling' || this.prevStatus === 'binding-floor' || this.prevStatus === 'deadlock';
    const isNowBinding = m.status === 'binding-ceiling' || m.status === 'binding-floor' || m.status === 'deadlock';
    if (!wasBinding && isNowBinding) {
      audio.playSfx('binding', { volume: 0.55 });
      navigator.vibrate?.(15);
    } else if (wasBinding && !isNowBinding) {
      audio.playSfx('nonbinding', { volume: 0.45 });
    }
    this.prevStatus = m.status;
  }

  private checkDiscoveries(m: MarketMetrics, userAction: boolean): void {
    if (!userAction && this.state.screen !== 'playing') return;
    if (
      m.status === 'non-binding-ceiling' ||
      m.status === 'non-binding-floor' ||
      m.status === 'non-binding-both'
    ) {
      if (userAction) {
        this.markDiscovery('nonBindingTested', 'Discovery: Non-Binding Control (Zero DWL)');
      }
    }
    if (m.status === 'binding-ceiling' && m.shortage > 2) {
      this.markDiscovery('bindingCeiling', 'Discovery: Binding Ceiling Shortage');
      if (this.state.shockLevel > 0.5) {
        this.markDiscovery('panicShockSqueeze', 'Discovery: Panic Shock Shortage Spike');
      }
    }
    if (m.status === 'binding-floor' && m.surplus > 2) {
      this.markDiscovery('bindingFloor', 'Discovery: Binding Floor Surplus');
    }
  }

  private markDiscovery(key: keyof LabState['discoveries'], label: string): void {
    if (this.state.discoveries[key]) return;
    this.state.discoveries[key] = true;
    this.recomputeScore();
    this.state.lastToast = label;
    this.state.toastTimer = 3.2;
    this.toastEl.textContent = `★ ${label}`;
    this.toastEl.classList.add('visible');
    audio.playSfx('discover', { volume: 0.6 });
    void saveState(SAVE_KEY, { discoveries: this.state.discoveries });
  }

  private recomputeScore(): void {
    const vals = Object.values(this.state.discoveries);
    const count = vals.filter(Boolean).length;
    this.state.score = count * 100;
  }

  private syncControlsToState(): void {
    const pills = this.scenarioBar.querySelectorAll<HTMLButtonElement>('.scenario-pill');
    pills.forEach((p) => {
      p.classList.toggle('active', p.dataset.scenario === this.state.scenarioId);
    });

    this.modeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === this.state.mode);
    });

    const shockOn = this.state.shockTarget > 0.5;
    this.shockBtn.classList.toggle('active', shockOn);
    this.shockBtn.textContent = shockOn ? '⚡ Clear Panic Shock' : '⚡ Panic Buying Shock';

    this.sliderDemand.value = String(slopeToSliderValue(this.state.demandSlope));
    this.sliderSupply.value = String(slopeToSliderValue(this.state.supplySlope));
  }

  private syncHud(m: MarketMetrics): void {
    const sc = getScenario(this.state.scenarioId);
    const discCount = Object.values(this.state.discoveries).filter(Boolean).length;
    this.progressEl.textContent = `${discCount}/5 Lab Notes`;

    // Live numeric readouts
    this.valPrice.textContent =
      m.status === 'deadlock' ? 'DEADLOCK' : formatPrice(m.marketPrice, sc);
    this.valQty.textContent = formatQty(m.qtyTransacted, sc);

    this.cardGap.classList.remove('tone-shortage', 'tone-surplus', 'tone-eq');
    if (m.status === 'deadlock') {
      this.valGapLabel.textContent = 'Market Status';
      this.valGap.textContent = 'NO TRADES';
      this.cardGap.classList.add('tone-shortage');
    } else if (m.shortage > 0.2) {
      this.valGapLabel.textContent = 'Shortage (Qd−Qs)';
      this.valGap.textContent = formatQty(m.shortage, sc);
      this.cardGap.classList.add('tone-shortage');
    } else if (m.surplus > 0.2) {
      this.valGapLabel.textContent = 'Surplus (Qs−Qd)';
      this.valGap.textContent = formatQty(m.surplus, sc);
      this.cardGap.classList.add('tone-surplus');
    } else {
      this.valGapLabel.textContent = 'Market Balance';
      this.valGap.textContent = 'Equilibrium';
      this.cardGap.classList.add('tone-eq');
    }

    this.valDwl.textContent = formatMoneyArea(m.deadweightLoss, sc);
    this.valCs.textContent = formatMoneyArea(m.consumerSurplus, sc);
    this.valPs.textContent = formatMoneyArea(m.producerSurplus, sc);

    // Elasticity gauges
    const edClass = classifyElasticity(m.demandElasticity);
    const esClass = classifyElasticity(m.supplyElasticity);
    this.valEd.textContent = `|Ed| ${m.demandElasticity.toFixed(2)}`;
    this.valEs.textContent = `Es ${m.supplyElasticity.toFixed(2)}`;
    this.badgeEd.textContent = edClass;
    this.badgeEs.textContent = esClass;
    this.badgeEd.dataset.kind = edClass.toLowerCase();
    this.badgeEs.dataset.kind = esClass.toLowerCase();
    this.fillEd.style.width = `${Math.min(100, Math.max(8, (m.demandElasticity / 2.8) * 100))}%`;
    this.fillEs.style.width = `${Math.min(100, Math.max(8, (m.supplyElasticity / 2.8) * 100))}%`;

    // Margin note
    this.noteCard.dataset.tone = m.note.tone;
    this.noteTag.textContent = m.note.tag;
    this.noteHeadline.textContent = m.note.headline;
    this.noteBody.textContent = m.note.body;
    this.noteFormula.textContent = m.note.formula ?? '';
  }

  private handleResize(): void {
    const rect = this.canvasWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.resize(rect.width, rect.height);
      this.renderer.render(this.state, this.getMetrics(), getScenario(this.state.scenarioId));
    }
  }

  private pollGamepad(dt: number): void {
    if (this.state.screen !== 'playing') return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const axisY = pad.axes[1] ?? 0;
      const dUp = pad.buttons[12]?.pressed ? -1 : 0;
      const dDown = pad.buttons[13]?.pressed ? 1 : 0;
      const move = Math.abs(axisY) > 0.25 ? axisY : dUp + dDown;
      if (Math.abs(move) > 0.1) {
        this.nudgeActiveBar(-move * dt * 36);
      }
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
      } else {
        if (pad.buttons[0]?.pressed) {
          this.toggleShock();
          this.gamepadCooldown = 0.35;
        } else if (pad.buttons[1]?.pressed) {
          this.resetToEquilibrium();
          this.gamepadCooldown = 0.35;
        }
      }
      break;
    }
  }

  private stepSimulation(dt: number): void {
    this.state.time += dt;

    // Gentle live demo motion while on title screen
    if (this.state.screen === 'title') {
      this.state.ceilingPrice = 44 + Math.sin(this.state.time * 0.85) * 14;
    }

    // Smoothly interpolate panic buying shock
    const prevShock = this.state.shockLevel;
    const diff = this.state.shockTarget - this.state.shockLevel;
    if (Math.abs(diff) > 0.002) {
      this.state.shockLevel += diff * Math.min(1, dt * 6.5);
    } else {
      this.state.shockLevel = this.state.shockTarget;
    }

    if (Math.abs(this.state.shockLevel - prevShock) > 0.001) {
      const m = this.getMetrics();
      this.handleStatusTransition(m);
      this.checkDiscoveries(m, true);
      this.syncHud(m);
    }

    // Toast fade timer
    if (this.state.toastTimer > 0) {
      this.state.toastTimer -= dt;
      if (this.state.toastTimer <= 0) {
        this.toastEl.classList.remove('visible');
      }
    }

    this.pollGamepad(dt);
  }

  private loop(nowMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (!this.state.paused) {
      this.stepSimulation(dt);
    }

    const sc = getScenario(this.state.scenarioId);
    const m = this.getMetrics();
    this.renderer.render(this.state, m, sc);

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private exposeWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const m = self.getMetrics();
        return {
          screen: self.state.screen,
          score: self.state.score,
          lives: 1,
          player: {
            scenarioId: self.state.scenarioId,
            mode: self.state.mode,
            ceilingPrice: Number(self.state.ceilingPrice.toFixed(2)),
            floorPrice: Number(self.state.floorPrice.toFixed(2)),
            shockActive: self.state.shockTarget > 0.5,
            status: m.status,
            shortage: Number(m.shortage.toFixed(2)),
            surplus: Number(m.surplus.toFixed(2)),
            deadweightLoss: Number(m.deadweightLoss.toFixed(2)),
          },
          metrics: m,
          discoveries: { ...self.state.discoveries },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        const sc = getScenario(self.state.scenarioId);
        const m = self.getMetrics();
        self.syncHud(m);
        self.renderer.render(self.state, m, sc);
      },
      pause() {
        self.state.paused = true;
      },
      resume() {
        self.state.paused = false;
      },
      setPolicy(opts) {
        if (opts.scenarioId) self.selectScenario(opts.scenarioId);
        if (opts.mode) self.state.mode = opts.mode;
        if (typeof opts.ceilingPrice === 'number') self.state.ceilingPrice = opts.ceilingPrice;
        if (typeof opts.floorPrice === 'number') self.state.floorPrice = opts.floorPrice;
        if (typeof opts.demandSlope === 'number') self.state.demandSlope = opts.demandSlope;
        if (typeof opts.supplySlope === 'number') self.state.supplySlope = opts.supplySlope;
        if (typeof opts.shock === 'boolean') {
          self.state.shockTarget = opts.shock ? 1 : 0;
          self.state.shockLevel = self.state.shockTarget;
        }
        self.syncControlsToState();
        const m = self.getMetrics();
        self.checkDiscoveries(m, true);
        self.syncHud(m);
        self.renderer.render(self.state, m, getScenario(self.state.scenarioId));
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PriceWedgeLabApp();
});

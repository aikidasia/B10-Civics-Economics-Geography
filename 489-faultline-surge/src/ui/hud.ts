import EventEmitter from 'eventemitter3';
import { SCENARIOS } from '../data/scenarios';
import {
  canFundMitigation,
  hasAdjacentMangrove,
  isHighRiskSector,
  isSectorWellMitigated,
  MITIGATION_SPECS,
} from '../simulation/riskModel';
import type {
  GameStateSnapshot,
  LayerState,
  MitigationType,
  ScenarioConfig,
  SectorData,
  SimulationOutcome,
} from '../types';
import type { MapScene } from '../scenes/MapScene';
import type { AudioController } from '../audio';

export class HudController {
  private readonly bus: EventEmitter;
  private readonly scene: MapScene;
  private readonly audio: AudioController;
  private toastTimeout: number | null = null;

  // DOM refs
  private readonly titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private readonly startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly hudRoot = document.getElementById('hud-root') as HTMLElement;
  private readonly scenarioBadge = document.getElementById('hud-scenario-title') as HTMLElement;
  private readonly hazardSub = document.getElementById('hud-hazard-sub') as HTMLElement;
  private readonly budgetVal = document.getElementById('hud-budget-val') as HTMLElement;
  private readonly budgetBar = document.getElementById('hud-budget-fill') as HTMLElement;
  private readonly alertsVal = document.getElementById('hud-alerts-val') as HTMLElement;
  private readonly muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly runBtn = document.getElementById('btn-run-sim') as HTMLButtonElement;
  private readonly clearBtn = document.getElementById('btn-clear-budget') as HTMLButtonElement;

  private readonly chkFaults = document.getElementById('layer-faults') as HTMLInputElement;
  private readonly chkSurge = document.getElementById('layer-surge') as HTMLInputElement;
  private readonly chkPop = document.getElementById('layer-population') as HTMLInputElement;

  private readonly inspectorEmpty = document.getElementById('inspector-empty') as HTMLElement;
  private readonly inspectorContent = document.getElementById('inspector-content') as HTMLElement;
  private readonly secTitle = document.getElementById('sec-title') as HTMLElement;
  private readonly secTerrain = document.getElementById('sec-terrain') as HTMLElement;
  private readonly secPop = document.getElementById('sec-pop') as HTMLElement;
  private readonly secStatus = document.getElementById('sec-status') as HTMLElement;
  private readonly secQuakeBar = document.getElementById('sec-quake-bar') as HTMLElement;
  private readonly secQuakePct = document.getElementById('sec-quake-pct') as HTMLElement;
  private readonly secSurgeBar = document.getElementById('sec-surge-bar') as HTMLElement;
  private readonly secSurgePct = document.getElementById('sec-surge-pct') as HTMLElement;
  private readonly mitList = document.getElementById('mitigation-list') as HTMLElement;

  private readonly simBanner = document.getElementById('sim-banner') as HTMLElement;
  private readonly simBannerText = document.getElementById('sim-banner-text') as HTMLElement;
  private readonly toastEl = document.getElementById('hud-toast') as HTMLElement;

  private readonly resultsModal = document.getElementById('results-modal') as HTMLElement;
  private readonly resGrade = document.getElementById('res-grade') as HTMLElement;
  private readonly resSubtitle = document.getElementById('res-subtitle') as HTMLElement;
  private readonly resCasBase = document.getElementById('res-cas-base') as HTMLElement;
  private readonly resCasMit = document.getElementById('res-cas-mit') as HTMLElement;
  private readonly resCasSaved = document.getElementById('res-cas-saved') as HTMLElement;
  private readonly resCostBase = document.getElementById('res-cost-base') as HTMLElement;
  private readonly resCostMit = document.getElementById('res-cost-mit') as HTMLElement;
  private readonly resCostSaved = document.getElementById('res-cost-saved') as HTMLElement;
  private readonly resBudgetUsed = document.getElementById('res-budget-used') as HTMLElement;
  private readonly resHighlights = document.getElementById('res-highlights') as HTMLElement;
  private readonly resVulns = document.getElementById('res-vulns') as HTMLElement;
  private readonly btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  private readonly btnNext = document.getElementById('btn-next-scenario') as HTMLButtonElement;

  private sceneReady = false;

  constructor(bus: EventEmitter, scene: MapScene, audio: AudioController) {
    this.bus = bus;
    this.scene = scene;
    this.audio = audio;

    this.startBtn.disabled = true;
    this.bindEvents();
    this.bindBus();
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      if (!this.sceneReady) return;
      this.scene.startGame();
    });

    this.chkFaults.addEventListener('change', () => this.scene.toggleLayer('faults'));
    this.chkSurge.addEventListener('change', () => this.scene.toggleLayer('surge'));
    this.chkPop.addEventListener('change', () => this.scene.toggleLayer('population'));

    this.runBtn.addEventListener('click', () => this.scene.runSimulation());
    this.clearBtn.addEventListener('click', () => this.scene.clearAllocations());

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.updateMuteButton(muted);
    });

    this.btnRetry.addEventListener('click', () => {
      this.resultsModal.classList.add('hidden');
      this.scene.retryCurrentScenario();
    });

    this.btnNext.addEventListener('click', () => {
      this.resultsModal.classList.add('hidden');
      const snap = this.scene.getStateSnapshot();
      const nextIndex = (snap.scenarioIndex + 1) % SCENARIOS.length;
      this.scene.loadScenario(nextIndex);
    });

    window.addEventListener('keydown', (e) => {
      const snap = this.scene.getStateSnapshot();
      if (snap.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        if (this.sceneReady) {
          e.preventDefault();
          this.scene.startGame();
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.updateMuteButton(muted);
      } else if (snap.screen === 'playing') {
        if (e.key === '1') this.scene.toggleLayer('faults');
        else if (e.key === '2') this.scene.toggleLayer('surge');
        else if (e.key === '3') this.scene.toggleLayer('population');
        else if (e.key === 'Escape') this.scene.deselectSector();
      }
    });
  }

  private bindBus(): void {
    this.bus.on('scene:ready', () => {
      this.sceneReady = true;
      this.startBtn.disabled = false;
      this.updateMuteButton(this.audio.isMuted());
    });

    this.bus.on(
      'state:changed',
      (payload: {
        snapshot: GameStateSnapshot;
        scenario: ScenarioConfig;
        selectedSector: SectorData | null;
        sectors: SectorData[];
      }) => {
        this.renderState(payload.snapshot, payload.scenario, payload.selectedSector, payload.sectors);
      }
    );

    this.bus.on('sim:phase', (payload: { phase: 'quake' | 'surge'; label: string }) => {
      this.simBanner.classList.remove('hidden', 'phase-quake', 'phase-surge');
      this.simBanner.classList.add(payload.phase === 'quake' ? 'phase-quake' : 'phase-surge');
      this.simBannerText.textContent = payload.label;
    });

    this.bus.on('sim:complete', (outcome: SimulationOutcome) => {
      this.simBanner.classList.add('hidden');
      this.renderResults(outcome);
    });

    this.bus.on('hud:toast', (msg: string) => {
      this.showToast(msg);
    });
  }

  private updateMuteButton(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.muteBtn.classList.toggle('is-muted', muted);
  }

  private showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimeout = null;
    }, 2400);
  }

  private renderState(
    snap: GameStateSnapshot,
    scenario: ScenarioConfig,
    selected: SectorData | null,
    sectors: SectorData[]
  ): void {
    const isTitle = snap.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudRoot.classList.toggle('hidden', isTitle);

    if (snap.screen !== 'gameover') {
      this.resultsModal.classList.add('hidden');
    }
    if (snap.screen !== 'simulating') {
      this.simBanner.classList.add('hidden');
    }

    this.scenarioBadge.textContent = `${scenario.title.toUpperCase()} (${scenario.index + 1}/${SCENARIOS.length})`;
    this.hazardSub.textContent = scenario.hazardSummary;

    this.budgetVal.textContent = `$${snap.budgetRemaining}M / $${snap.budgetTotal}M`;
    const budgetPct = Math.max(0, Math.min(100, (snap.budgetRemaining / snap.budgetTotal) * 100));
    this.budgetBar.style.width = `${budgetPct}%`;
    this.budgetBar.classList.toggle('is-low', snap.budgetRemaining <= 15);

    this.alertsVal.textContent =
      snap.highRiskUnmitigated > 0
        ? `${snap.highRiskUnmitigated} EXPOSED`
        : `${snap.protectedSectors} PROTECTED`;
    this.alertsVal.classList.toggle('status-danger', snap.highRiskUnmitigated > 0);
    this.alertsVal.classList.toggle('status-safe', snap.highRiskUnmitigated === 0);

    this.runBtn.disabled = snap.screen !== 'playing';
    this.clearBtn.disabled = snap.screen !== 'playing' || snap.budgetRemaining === snap.budgetTotal;

    this.chkFaults.checked = snap.layers.faults;
    this.chkSurge.checked = snap.layers.surge;
    this.chkPop.checked = snap.layers.population;

    this.renderInspector(selected, sectors, snap);
  }

  private renderInspector(
    sector: SectorData | null,
    sectors: SectorData[],
    snap: GameStateSnapshot
  ): void {
    if (!sector || sector.terrain === 'ocean') {
      this.inspectorEmpty.classList.remove('hidden');
      this.inspectorContent.classList.add('hidden');
      return;
    }

    this.inspectorEmpty.classList.add('hidden');
    this.inspectorContent.classList.remove('hidden');

    this.secTitle.textContent = `${sector.name} (${sector.id})`;
    this.secTerrain.textContent = sector.terrain.toUpperCase();
    this.secPop.textContent =
      sector.population > 0 ? `${sector.population.toLocaleString()} pop` : 'Uninhabited';

    const highRisk = isHighRiskSector(sector);
    const covered = isSectorWellMitigated(sector, sectors);
    const neighborMangrove = sector.terrain !== 'coast' && hasAdjacentMangrove(sector, sectors);

    if (highRisk && !covered) {
      this.secStatus.textContent = 'HIGH RISK — UNMITIGATED';
      this.secStatus.className = 'sec-status badge-danger';
    } else if (sector.mitigations.retrofit || sector.mitigations.mangrove || sector.mitigations.siren) {
      this.secStatus.textContent = 'MITIGATION ACTIVE';
      this.secStatus.className = 'sec-status badge-safe';
    } else if (neighborMangrove) {
      this.secStatus.textContent = 'INLAND MANGROVE BUFFER';
      this.secStatus.className = 'sec-status badge-info';
    } else {
      this.secStatus.textContent = 'MODERATE / LOW RISK';
      this.secStatus.className = 'sec-status badge-neutral';
    }

    const qPct = Math.round(sector.seismicRisk * 100);
    const sPct = Math.round(sector.surgeRisk * 100);
    this.secQuakeBar.style.width = `${qPct}%`;
    this.secQuakePct.textContent = `${qPct}%`;
    this.secSurgeBar.style.width = `${sPct}%`;
    this.secSurgePct.textContent = `${sPct}%`;

    // Build mitigation cards
    this.mitList.innerHTML = '';
    const types: MitigationType[] = ['retrofit', 'mangrove', 'siren'];
    for (const type of types) {
      const spec = MITIGATION_SPECS[type];
      const check = canFundMitigation(sector, type);
      const isFunded = sector.mitigations[type];
      const canAfford = snap.budgetRemaining >= spec.cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mit-card';
      if (isFunded) btn.classList.add('is-funded');
      if (!check.allowed) btn.classList.add('is-ineligible');
      else if (!isFunded && !canAfford) btn.classList.add('is-unaffordable');

      btn.disabled = snap.screen !== 'playing' || !check.allowed;

      const actionLabel = isFunded
        ? `REFUND +$${spec.cost}M`
        : !check.allowed
          ? check.reason ?? 'N/A'
          : `FUND $${spec.cost}M`;

      btn.innerHTML = `
        <div class="mit-head">
          <span class="mit-name">${spec.name}</span>
          <span class="mit-action">${actionLabel}</span>
        </div>
        <div class="mit-desc">${spec.description}</div>
      `;
      btn.addEventListener('click', () => {
        this.scene.toggleMitigation(type);
      });
      this.mitList.appendChild(btn);
    }
  }

  private renderResults(outcome: SimulationOutcome): void {
    this.resultsModal.classList.remove('hidden');

    this.resGrade.textContent = outcome.grade;
    this.resGrade.className = `grade-badge grade-${outcome.grade.toLowerCase()}`;
    this.resSubtitle.textContent = `${outcome.scenarioTitle} — Resilience Score ${outcome.score}/1000`;

    this.resCasBase.textContent = outcome.baselineCasualties.toLocaleString();
    this.resCasMit.textContent = outcome.mitigatedCasualties.toLocaleString();
    this.resCasSaved.textContent = `-${outcome.casualtyReductionPct}% (${outcome.casualtiesPrevented.toLocaleString()} saved)`;

    this.resCostBase.textContent = `$${outcome.baselineCost}M`;
    this.resCostMit.textContent = `$${outcome.mitigatedCost}M`;
    this.resCostSaved.textContent = `-${outcome.costReductionPct}% ($${outcome.costSaved}M saved)`;

    this.resBudgetUsed.textContent = `Budget Deployed: $${outcome.budgetSpent}M / $${outcome.budgetTotal}M across ${outcome.protectedCount} sectors`;

    this.resHighlights.innerHTML = outcome.highlights.map((h) => `<li>${h}</li>`).join('');
    this.resVulns.innerHTML = outcome.vulnerabilities.map((v) => `<li>${v}</li>`).join('');

    const snap = this.scene.getStateSnapshot();
    const isLast = snap.scenarioIndex >= SCENARIOS.length - 1;
    this.btnNext.textContent = isLast ? 'PLAY AGAIN' : 'NEXT SCENARIO';
  }
}

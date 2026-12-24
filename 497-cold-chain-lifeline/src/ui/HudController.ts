import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { GameAudio } from '../audio';
import {
  BACKROAD_REROUTE_COST,
  INTERCEPT_COST,
  RESUPPLY_BATCH_COST,
  SCENARIOS,
  SUPERCOOL_BONUS_HOURS,
  SUPERCOOL_COST,
} from '../scenarios';
import type { ColdChainSimulation } from '../simulation';
import type { PersistentSave, SimEvent } from '../types';

const STORAGE_KEY = 'cold_chain_lifeline_save_v1';
const DEFAULT_SAVE: PersistentSave = {
  bestScores: {},
  completedMissions: [],
};

export class HudController {
  private sim: ColdChainSimulation;
  private audio: GameAudio;
  private save: PersistentSave = { bestScores: {}, completedMissions: [] };

  private selectedMissionId: string = SCENARIOS[0].id;
  private activeModal:
    | { kind: 'storm'; shipmentId: string }
    | { kind: 'customs'; shipmentId: string; puzzleActive: boolean }
    | { kind: 'gameover' }
    | null = null;

  // Puzzle state
  private puzzleSelectedCodeId: string | null = null;
  private puzzleMatchedIds: Set<string> = new Set();
  private puzzleShuffledStamps: Array<{ id: string; stamp: string }> = [];

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private missionGrid = document.getElementById('mission-grid')!;
  private btnStartMission = document.getElementById('btn-start-mission') as HTMLButtonElement;
  private contextPanel = document.getElementById('context-panel')!;
  private alertStrip = document.getElementById('alert-strip')!;
  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalBox = document.getElementById('modal-box')!;

  private elFunds = document.getElementById('hud-funds')!;
  private elBatches = document.getElementById('hud-batches')!;
  private elImmunity = document.getElementById('hud-immunity')!;
  private elImmunityFill = document.getElementById('hud-immunity-fill')!;
  private elImmunityTarget = document.getElementById('hud-immunity-target')!;
  private elClock = document.getElementById('hud-clock')!;

  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnMenu = document.getElementById('btn-menu') as HTMLButtonElement;

  private lastContextKey = '';
  private lastAlertKey = '';

  constructor(sim: ColdChainSimulation, audio: GameAudio) {
    this.sim = sim;
    this.audio = audio;

    this.bindStaticListeners();
    this.sim.on('changed', () => this.renderAll());
    this.sim.on('event', (ev) => this.handleSimEvent(ev));

    void this.hydrateSave();
    this.renderMissionCards();
    this.renderAll();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<PersistentSave>(STORAGE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.save = {
          bestScores: { ...(loaded.bestScores ?? {}) },
          completedMissions: Array.isArray(loaded.completedMissions) ? [...loaded.completedMissions] : [],
        };
        this.renderMissionCards();
      }
    } catch {
      // ignore storage fallback errors
    }
  }

  private bindStaticListeners(): void {
    this.btnStartMission.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('dispatch');
      this.startMission(this.selectedMissionId);
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.paused = !this.sim.paused;
      this.renderTopHud();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.speed = this.sim.speed === 1 ? 2 : 1;
      this.renderTopHud();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
    });

    this.btnMenu.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.activeModal = null;
      this.sim.loadScenario(this.selectedMissionId, 'title');
      this.renderMissionCards();
      this.renderAll();
    });

    window.addEventListener('keydown', (e) => {
      if (this.sim.screen !== 'playing') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.sim.paused = !this.sim.paused;
        this.renderTopHud();
      } else if (e.key === '1') {
        this.sim.speed = 1;
        this.renderTopHud();
      } else if (e.key === '2') {
        this.sim.speed = 2;
        this.renderTopHud();
      }
    });
  }

  public startMission(missionId?: string): void {
    const id = missionId ?? this.selectedMissionId;
    this.selectedMissionId = id;
    this.activeModal = null;
    this.lastContextKey = '';
    this.lastAlertKey = '';
    this.sim.loadScenario(id, 'playing');
    this.renderAll();
  }

  private handleSimEvent(ev: SimEvent): void {
    switch (ev.type) {
      case 'dispatch':
        this.audio.playSfx('dispatch');
        break;
      case 'arrive_clinic':
      case 'region_protected':
        this.audio.playSfx('delivery');
        break;
      case 'arrive_hub':
      case 'resupply':
        this.audio.playSfx('click');
        break;
      case 'supercool':
        this.audio.playSfx('supercool');
        break;
      case 'spoil':
        this.audio.playSfx('spoil');
        break;
      case 'thermal_warning':
        this.audio.playSfx('warning');
        break;
      case 'storm_spawn':
      case 'storm_ground':
        this.audio.playSfx('storm_alert');
        break;
      case 'customs_hold':
        this.audio.playSfx('warning');
        break;
      case 'customs_clear':
        this.audio.playSfx('customs_clear');
        break;
      case 'gameover':
        if (this.sim.victory) {
          this.audio.playSfx('delivery');
          this.persistWinScore();
        } else {
          this.audio.playSfx('spoil');
        }
        this.activeModal = { kind: 'gameover' };
        this.renderModal();
        break;
    }
  }

  private persistWinScore(): void {
    const score = this.sim.computeScore();
    const id = this.sim.scenario.id;
    const prev = this.save.bestScores[id] ?? 0;
    if (score > prev) {
      this.save.bestScores[id] = score;
    }
    if (!this.save.completedMissions.includes(id)) {
      this.save.completedMissions.push(id);
    }
    void saveState(STORAGE_KEY, this.save);
  }

  public tickHud(): void {
    if (this.sim.screen !== 'playing') return;
    this.renderTopHud();
    this.renderAlerts();
    // Refresh live thermal readout if a shipment is selected
    if (this.sim.selectedShipmentId) {
      this.renderContextPanel(true);
    }
  }

  public renderAll(): void {
    const isTitle = this.sim.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle);

    if (isTitle) {
      this.alertStrip.innerHTML = '';
      this.modalBackdrop.classList.add('hidden');
      this.renderMissionCards();
      return;
    }

    this.renderTopHud();
    this.renderAlerts();
    this.renderContextPanel(false);
    this.renderModal();
  }

  private renderMissionCards(): void {
    this.missionGrid.innerHTML = '';
    for (const sc of SCENARIOS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mission-card${sc.id === this.selectedMissionId ? ' selected' : ''}`;
      const best = this.save.bestScores[sc.id];
      const bestHtml = best ? `<div class="mission-best">Best: ${best.toLocaleString()}</div>` : '';
      card.innerHTML = `
        <div class="mission-name">${sc.name}</div>
        <div class="mission-desc">${sc.difficulty} &bull; ${sc.batchThermalHours}h Dry-Ice</div>
        ${bestHtml}
      `;
      card.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx('click');
        this.selectedMissionId = sc.id;
        this.sim.loadScenario(sc.id, 'title');
        this.renderMissionCards();
      });
      this.missionGrid.appendChild(card);
    }
  }

  private renderTopHud(): void {
    const imm = this.sim.getGlobalImmunity();
    const target = this.sim.scenario.globalImmunityTarget;
    this.elFunds.textContent = `$${this.sim.funds.toLocaleString()}`;
    this.elBatches.textContent = `${this.sim.getTotalReadyBatches()} / ${this.sim.shipments.length}`;
    this.elImmunity.textContent = `${imm}%`;
    this.elImmunityFill.style.width = `${Math.min(100, imm)}%`;
    this.elImmunityTarget.style.left = `${Math.min(100, target)}%`;

    const hrs = Math.floor(this.sim.elapsedHours);
    const mins = Math.floor((this.sim.elapsedHours - hrs) * 60);
    this.elClock.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}h`;

    this.btnPause.textContent = this.sim.paused ? 'Resume' : 'Pause';
    this.btnPause.classList.toggle('active', this.sim.paused);
    this.btnSpeed.textContent = `${this.sim.speed}x`;
    this.btnSpeed.classList.toggle('active', this.sim.speed === 2);
    this.btnMute.textContent = this.audio.isMuted() ? 'Muted' : 'SFX On';
  }

  private renderAlerts(): void {
    const chips: Array<{ id: string; text: string; cls: string; onClick: () => void }> = [];

    for (const s of this.sim.shipments) {
      if (s.status === 'grounded_storm' && !s.waitingStorm) {
        chips.push({
          id: `storm-${s.id}`,
          text: `Storm Grounded ${s.id} — Resolve`,
          cls: '',
          onClick: () => {
            this.audio.playSfx('click');
            this.activeModal = { kind: 'storm', shipmentId: s.id };
            this.renderModal();
          },
        });
      } else if (s.status === 'held_customs') {
        chips.push({
          id: `customs-${s.id}`,
          text: `Customs Hold ${s.id} — Clear`,
          cls: 'cyan',
          onClick: () => {
            this.audio.playSfx('click');
            this.activeModal = { kind: 'customs', shipmentId: s.id, puzzleActive: false };
            this.renderModal();
          },
        });
      } else if (s.thermalHoursLeft <= 5.5) {
        chips.push({
          id: `temp-${s.id}`,
          text: `Thermal Alert ${s.id}: ${s.thermalHoursLeft.toFixed(1)}h`,
          cls: 'danger',
          onClick: () => {
            this.audio.playSfx('click');
            this.sim.selectShipment(s.id);
          },
        });
      }
    }

    const key = chips.map((c) => `${c.id}:${c.text}`).join('|');
    if (key === this.lastAlertKey) return;
    this.lastAlertKey = key;

    this.alertStrip.innerHTML = '';
    for (const c of chips) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `alert-chip ${c.cls}`;
      btn.textContent = c.text;
      btn.addEventListener('click', c.onClick);
      this.alertStrip.appendChild(btn);
    }
  }

  private renderContextPanel(forceThermalOnly: boolean): void {
    // 1. Selected Shipment Intervention Panel
    if (this.sim.selectedShipmentId) {
      const s = this.sim.shipments.find((sh) => sh.id === this.sim.selectedShipmentId);
      if (!s) {
        this.contextPanel.classList.add('hidden');
        this.lastContextKey = '';
        return;
      }

      const dest = this.sim.nodes.get(s.toId);
      const key = `shp:${s.id}:${s.status}:${Math.round(s.thermalHoursLeft * 10)}:${this.sim.funds}`;
      if (forceThermalOnly && key === this.lastContextKey) return;
      this.lastContextKey = key;

      const ratio = s.thermalHoursLeft / s.thermalMaxHours;
      const tempCls = ratio > 0.45 ? 'cyan' : ratio > 0.24 ? 'amber' : 'danger';
      const statusLabel =
        s.status === 'grounded_storm'
          ? 'Grounded (Storm)'
          : s.status === 'held_customs'
            ? 'Customs Checkpoint'
            : `${s.mode.toUpperCase()} Transit`;

      this.contextPanel.classList.remove('hidden');
      this.contextPanel.innerHTML = `
        <div class="panel-header">
          <h3 class="panel-title">${s.id} &rarr; ${dest?.name ?? s.toId}</h3>
          <span class="panel-badge ${s.status === 'moving' ? '' : 'amber'}">${statusLabel}</span>
        </div>
        <div class="panel-meta">
          Dry-Ice Timer: <strong class="hud-val ${tempCls}" style="font-size:14px;">${s.thermalHoursLeft.toFixed(1)}h / ${s.thermalMaxHours}h</strong>
          &nbsp;&bull;&nbsp; Payload: <strong>${s.doses} doses</strong>
        </div>
        <div class="action-row" id="shp-actions"></div>
      `;

      const row = this.contextPanel.querySelector('#shp-actions')!;

      if (s.status === 'grounded_storm') {
        const btnResolve = document.createElement('button');
        btnResolve.type = 'button';
        btnResolve.className = 'btn-warn';
        btnResolve.textContent = 'Storm Options';
        btnResolve.addEventListener('click', () => {
          this.activeModal = { kind: 'storm', shipmentId: s.id };
          this.renderModal();
        });
        row.appendChild(btnResolve);
      } else if (s.status === 'held_customs') {
        const btnCustoms = document.createElement('button');
        btnCustoms.type = 'button';
        btnCustoms.className = 'btn-primary';
        btnCustoms.textContent = 'Clear Customs';
        btnCustoms.addEventListener('click', () => {
          this.activeModal = { kind: 'customs', shipmentId: s.id, puzzleActive: false };
          this.renderModal();
        });
        row.appendChild(btnCustoms);
      }

      const btnSuper = document.createElement('button');
      btnSuper.type = 'button';
      btnSuper.className = 'btn-primary';
      btnSuper.disabled = this.sim.funds < SUPERCOOL_COST;
      btnSuper.textContent = `Supercool +${SUPERCOOL_BONUS_HOURS}h ($${SUPERCOOL_COST})`;
      btnSuper.addEventListener('click', () => this.sim.supercoolShipment(s.id));
      row.appendChild(btnSuper);

      const btnIntercept = document.createElement('button');
      btnIntercept.type = 'button';
      btnIntercept.className = 'btn-secondary';
      btnIntercept.disabled = this.sim.funds < INTERCEPT_COST;
      btnIntercept.textContent = `Intercept 50% ($${INTERCEPT_COST})`;
      btnIntercept.addEventListener('click', () => this.sim.interceptShipment(s.id));
      row.appendChild(btnIntercept);
      return;
    }

    // 2. Selected Node Dispatch Panel
    if (this.sim.selectedNodeId) {
      const node = this.sim.nodes.get(this.sim.selectedNodeId);
      if (!node) {
        this.contextPanel.classList.add('hidden');
        this.lastContextKey = '';
        return;
      }

      const key = `node:${node.id}:${node.batches}:${node.immunity}:${this.sim.funds}:${this.sim.storms.length}`;
      if (key === this.lastContextKey) return;
      this.lastContextKey = key;

      this.contextPanel.classList.remove('hidden');

      if (node.type === 'clinic') {
        const met = node.immunity >= node.targetImmunity;
        this.contextPanel.innerHTML = `
          <div class="panel-header">
            <h3 class="panel-title">${node.name}</h3>
            <span class="panel-badge ${met ? 'emerald' : ''}">${node.biome} Clinic</span>
          </div>
          <div class="panel-meta">
            Herd Immunity: <strong style="color:${met ? 'var(--emerald)' : 'var(--cyan)'}">${node.immunity}% / ${node.targetImmunity}% Target</strong>
            &nbsp;&bull;&nbsp; Pop: <strong>${node.population}k</strong>
            <br>Select a Manufacturing Plant or Transit Hub with batches to route vaccines here.
          </div>
        `;
        return;
      }

      const outbound = this.sim.getOutboundRoutes(node.id);
      this.contextPanel.innerHTML = `
        <div class="panel-header">
          <h3 class="panel-title">${node.name}</h3>
          <span class="panel-badge">${node.batches} Batch${node.batches === 1 ? '' : 'es'} Ready</span>
        </div>
        <div class="panel-meta">
          Dry-Ice Limit: <strong>${this.sim.scenario.batchThermalHours}h</strong> &bull;
          Tap a destination on the map or choose a route below:
        </div>
        <div class="route-list" id="route-list"></div>
        <div class="action-row" id="node-actions"></div>
      `;

      const list = this.contextPanel.querySelector('#route-list')!;
      for (const { route, dest } of outbound) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'route-btn';
        const stormed = this.sim.isRouteStormed(route.id);
        const thermalMargin = this.sim.scenario.batchThermalHours - route.transitHours;
        const riskText = stormed
          ? 'STORM RISK'
          : route.hasCustoms
            ? 'Customs Check'
            : thermalMargin <= 6
              ? 'Tight Temp'
              : 'Safe Temp';
        const disabled = node.batches <= 0 || this.sim.funds < route.cost;
        btn.disabled = disabled;

        const destInfo =
          dest.type === 'clinic' ? `${dest.immunity}%/${dest.targetImmunity}%` : 'Re-chill Hub';

        btn.innerHTML = `
          <div class="route-btn-left">
            <div class="route-dest">
              <span class="mode-tag ${route.mode}">${route.mode}</span>
              ${dest.name}
            </div>
            <div class="route-sub">${destInfo} &bull; ${riskText}</div>
          </div>
          <div class="route-stats">
            <div style="color:var(--cyan)">${route.transitHours}h</div>
            <div style="color:var(--text-muted)">$${route.cost}</div>
          </div>
        `;
        btn.addEventListener('click', () => {
          this.sim.dispatch(node.id, route.id);
        });
        list.appendChild(btn);
      }

      if (node.type === 'plant') {
        const actRow = this.contextPanel.querySelector('#node-actions')!;
        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.className = 'btn-secondary';
        buyBtn.disabled = this.sim.funds < RESUPPLY_BATCH_COST;
        buyBtn.textContent = `Produce +1 Batch ($${RESUPPLY_BATCH_COST})`;
        buyBtn.addEventListener('click', () => this.sim.buyResupplyBatch(node.id));
        actRow.appendChild(buyBtn);
      }
      return;
    }

    // 3. Default brief hint when nothing is selected
    const defaultKey = 'hint';
    if (this.lastContextKey === defaultKey) return;
    this.lastContextKey = defaultKey;
    this.contextPanel.classList.remove('hidden');
    this.contextPanel.innerHTML = `
      <div class="panel-header" style="margin-bottom:4px;">
        <h3 class="panel-title">Dispatch Command</h3>
        <span class="panel-badge">${this.sim.scenario.name}</span>
      </div>
      <div class="panel-meta" style="margin-bottom:0;">
        Tap any <strong>Plant</strong> or <strong>Hub</strong> to dispatch batches, or tap an active vehicle to Supercool or Intercept.
      </div>
    `;
  }

  private renderModal(): void {
    if (!this.activeModal) {
      this.modalBackdrop.classList.add('hidden');
      return;
    }

    // Validate target shipment still exists for storm/customs modals
    if (this.activeModal.kind === 'storm') {
      const s = this.sim.shipments.find((sh) => sh.id === this.activeModal!.kind && false);
      void s;
      const shp = this.sim.shipments.find((sh) => sh.id === (this.activeModal as { shipmentId: string }).shipmentId);
      if (!shp || shp.status !== 'grounded_storm') {
        this.activeModal = null;
        this.modalBackdrop.classList.add('hidden');
        return;
      }

      this.modalBackdrop.classList.remove('hidden');
      this.modalBox.className = 'modal-box storm';
      const route = this.sim.routes.get(shp.routeId);
      const backroadHrs = route?.backroadHours ?? Math.round(shp.transitHours * 1.9);

      this.modalBox.innerHTML = `
        <h2 class="modal-title">
          <span>Storm Grounded ${shp.id}</span>
          <span class="panel-badge amber">${shp.thermalHoursLeft.toFixed(1)}h Left</span>
        </h2>
        <p class="modal-body">
          Severe turbulence grounded this cargo aircraft. Waiting out the storm risks rapid dry-ice decay,
          or you can transfer the cold-box to a solar-fridge truck on bumpy backroads.
        </p>
        <div class="choice-stack" id="storm-choices"></div>
      `;

      const stack = this.modalBox.querySelector('#storm-choices')!;

      const btnWait = document.createElement('button');
      btnWait.type = 'button';
      btnWait.className = 'choice-btn';
      btnWait.innerHTML = `
        <div>
          <div class="choice-title">Wait Out Weather</div>
          <div class="choice-desc">Resume fast air transit once storm clears (thermal timer ticks faster)</div>
        </div>
        <div class="choice-cost">FREE</div>
      `;
      btnWait.addEventListener('click', () => {
        this.sim.resolveStormWait(shp.id);
        this.activeModal = null;
        this.renderModal();
      });
      stack.appendChild(btnWait);

      const btnRoad = document.createElement('button');
      btnRoad.type = 'button';
      btnRoad.className = 'choice-btn';
      btnRoad.disabled = this.sim.funds < BACKROAD_REROUTE_COST;
      btnRoad.innerHTML = `
        <div>
          <div class="choice-title">Switch to Solar-Fridge Truck</div>
          <div class="choice-desc">Bypass storm immediately via backroads (${backroadHrs}h total transit)</div>
        </div>
        <div class="choice-cost">$${BACKROAD_REROUTE_COST}</div>
      `;
      btnRoad.addEventListener('click', () => {
        this.sim.resolveStormReroute(shp.id);
        this.activeModal = null;
        this.renderModal();
      });
      stack.appendChild(btnRoad);
      return;
    }

    if (this.activeModal.kind === 'customs') {
      const shipmentId = this.activeModal.shipmentId;
      const shp = this.sim.shipments.find((sh) => sh.id === shipmentId);
      const hold = this.sim.customsHolds.get(shipmentId);
      if (!shp || !hold || shp.status !== 'held_customs') {
        this.activeModal = null;
        this.modalBackdrop.classList.add('hidden');
        return;
      }

      this.modalBackdrop.classList.remove('hidden');
      this.modalBox.className = 'modal-box customs';

      if (!this.activeModal.puzzleActive) {
        this.modalBox.innerHTML = `
          <h2 class="modal-title">
            <span>Customs Checkpoint</span>
            <span class="panel-badge">${shp.thermalHoursLeft.toFixed(1)}h Left</span>
          </h2>
          <p class="modal-body">
            Agents at <strong>${hold.checkpointName}</strong> are holding shipment <strong>${shp.id}</strong>.
            Choose how to clear the cold-chain manifest:
          </p>
          <div class="choice-stack" id="customs-choices"></div>
        `;

        const stack = this.modalBox.querySelector('#customs-choices')!;

        const btnPuzzle = document.createElement('button');
        btnPuzzle.type = 'button';
        btnPuzzle.className = 'choice-btn';
        btnPuzzle.innerHTML = `
          <div>
            <div class="choice-title">Verify Manifest (Mini-Puzzle)</div>
            <div class="choice-desc">Match 3 cryo-codes to customs stamps for free clearance + $45 bonus</div>
          </div>
          <div class="choice-cost" style="color:var(--emerald)">FREE +$45</div>
        `;
        btnPuzzle.addEventListener('click', () => {
          this.audio.playSfx('click');
          this.puzzleSelectedCodeId = null;
          this.puzzleMatchedIds.clear();
          this.puzzleShuffledStamps = [...hold.pairs]
            .map((p) => ({ id: p.id, stamp: p.stamp }))
            .reverse();
          this.activeModal = { kind: 'customs', shipmentId, puzzleActive: true };
          this.renderModal();
        });
        stack.appendChild(btnPuzzle);

        const btnPay = document.createElement('button');
        btnPay.type = 'button';
        btnPay.className = 'choice-btn';
        btnPay.disabled = this.sim.funds < hold.expediteCost;
        btnPay.innerHTML = `
          <div>
            <div class="choice-title">Expedite Priority Clearance</div>
            <div class="choice-desc">Instant border release with zero delay or dose loss</div>
          </div>
          <div class="choice-cost">$${hold.expediteCost}</div>
        `;
        btnPay.addEventListener('click', () => {
          this.sim.resolveCustomsExpedite(shipmentId);
          this.activeModal = null;
          this.renderModal();
        });
        stack.appendChild(btnPay);

        const btnSneak = document.createElement('button');
        btnSneak.type = 'button';
        btnSneak.className = 'choice-btn';
        btnSneak.innerHTML = `
          <div>
            <div class="choice-title">Use Unmonitored Back-Trail</div>
            <div class="choice-desc">Bypass checkpoint free (-2h thermal delay, 20% dose attrition)</div>
          </div>
          <div class="choice-cost" style="color:var(--amber)">RISK</div>
        `;
        btnSneak.addEventListener('click', () => {
          this.sim.resolveCustomsSneak(shipmentId);
          this.activeModal = null;
          this.renderModal();
        });
        stack.appendChild(btnSneak);
      } else {
        // Document-Matching Mini-Puzzle UI
        this.modalBox.innerHTML = `
          <h2 class="modal-title">
            <span>Verify Cryo-Manifest</span>
            <span class="panel-badge emerald">${this.puzzleMatchedIds.size}/3 Matched</span>
          </h2>
          <p class="modal-body" style="margin-bottom:8px;">
            Tap a <strong>Manifest Code</strong> on the left, then its matching <strong>Customs Stamp</strong> on the right.
          </p>
          <div class="puzzle-grid">
            <div class="puzzle-col" id="puzzle-codes"><div class="puzzle-col-title">Manifest Codes</div></div>
            <div class="puzzle-col" id="puzzle-stamps"><div class="puzzle-col-title">Customs Stamps</div></div>
          </div>
          <div class="action-row">
            <button id="btn-puzzle-back" class="btn-secondary" type="button">Back to Options</button>
          </div>
        `;

        const codesCol = this.modalBox.querySelector('#puzzle-codes')!;
        const stampsCol = this.modalBox.querySelector('#puzzle-stamps')!;

        for (const p of hold.pairs) {
          const btn = document.createElement('button');
          btn.type = 'button';
          const matched = this.puzzleMatchedIds.has(p.id);
          const selected = this.puzzleSelectedCodeId === p.id;
          btn.className = `puzzle-item${matched ? ' matched' : selected ? ' selected' : ''}`;
          btn.textContent = `${p.code} (${p.id.toUpperCase()})`;
          btn.disabled = matched;
          btn.addEventListener('click', () => {
            this.audio.playSfx('click');
            this.puzzleSelectedCodeId = p.id;
            this.renderModal();
          });
          codesCol.appendChild(btn);
        }

        for (const st of this.puzzleShuffledStamps) {
          const btn = document.createElement('button');
          btn.type = 'button';
          const matched = this.puzzleMatchedIds.has(st.id);
          btn.className = `puzzle-item${matched ? ' matched' : ''}`;
          btn.textContent = `${st.stamp} [${st.id.toUpperCase()}]`;
          btn.disabled = matched;
          btn.addEventListener('click', () => {
            if (!this.puzzleSelectedCodeId) return;
            if (this.puzzleSelectedCodeId === st.id) {
              this.audio.playSfx('customs_clear');
              this.puzzleMatchedIds.add(st.id);
              this.puzzleSelectedCodeId = null;
              if (this.puzzleMatchedIds.size >= hold.pairs.length) {
                this.sim.resolveCustomsPuzzle(shipmentId);
                this.activeModal = null;
              }
              this.renderModal();
            } else {
              this.audio.playSfx('warning');
              btn.classList.add('wrong');
              setTimeout(() => btn.classList.remove('wrong'), 320);
            }
          });
          stampsCol.appendChild(btn);
        }

        this.modalBox.querySelector('#btn-puzzle-back')!.addEventListener('click', () => {
          this.activeModal = { kind: 'customs', shipmentId, puzzleActive: false };
          this.renderModal();
        });
      }
      return;
    }

    if (this.activeModal.kind === 'gameover') {
      const won = Boolean(this.sim.victory);
      const score = this.sim.computeScore();
      const imm = this.sim.getGlobalImmunity();
      const { protectedCount, totalClinics } = this.sim.getProtectedClinicCount();
      const currentIdx = SCENARIOS.findIndex((s) => s.id === this.sim.scenario.id);
      const nextScenario = SCENARIOS[currentIdx + 1];

      this.modalBackdrop.classList.remove('hidden');
      this.modalBox.className = `modal-box ${won ? 'victory' : 'defeat'}`;
      this.modalBox.innerHTML = `
        <h2 class="modal-title">
          <span>${won ? 'Herd Immunity Achieved' : 'Cold-Chain Depleted'}</span>
          <span class="panel-badge ${won ? 'emerald' : 'amber'}">${won ? 'SUCCESS' : 'MISSION FAILED'}</span>
        </h2>
        <p class="modal-body">${this.sim.gameOverReason}</p>
        <div class="summary-stats">
          <div class="stat-box">
            <span class="hud-label">Global Immunity</span>
            <span class="hud-val emerald">${imm}%</span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Regions Protected</span>
            <span class="hud-val cyan">${protectedCount} / ${totalClinics}</span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Doses Delivered / Spoiled</span>
            <span class="hud-val">${this.sim.deliveredDoses} / <span style="color:var(--danger)">${this.sim.spoiledDoses}</span></span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Logistics Score</span>
            <span class="hud-val cyan">${score.toLocaleString()}</span>
          </div>
        </div>
        <div class="action-row" id="gameover-actions"></div>
      `;

      const row = this.modalBox.querySelector('#gameover-actions')!;

      const btnReplay = document.createElement('button');
      btnReplay.type = 'button';
      btnReplay.className = 'btn-primary';
      btnReplay.textContent = 'Replay Mission';
      btnReplay.addEventListener('click', () => {
        this.audio.playSfx('dispatch');
        this.startMission(this.sim.scenario.id);
      });
      row.appendChild(btnReplay);

      if (won && nextScenario) {
        const btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.className = 'btn-primary';
        btnNext.textContent = `Next: ${nextScenario.name}`;
        btnNext.addEventListener('click', () => {
          this.audio.playSfx('dispatch');
          this.startMission(nextScenario.id);
        });
        row.appendChild(btnNext);
      }

      const btnMenu = document.createElement('button');
      btnMenu.type = 'button';
      btnMenu.className = 'btn-secondary';
      btnMenu.textContent = 'Mission Select';
      btnMenu.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.activeModal = null;
        this.sim.loadScenario(this.sim.scenario.id, 'title');
        this.renderAll();
      });
      row.appendChild(btnMenu);
    }
  }
}

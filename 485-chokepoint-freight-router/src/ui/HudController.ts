import { ChokepointId, RouteEvaluation, TickerMessage } from '../types';
import { AudioController } from '../game/audio';
import { RadarScene } from '../game/RadarScene';
import { FreightSimulation } from '../game/simulation';
import { getRoutesBetween, PORTS } from '../game/worldData';

export class HudController {
  private sim: FreightSimulation;
  private audio: AudioController;
  private getScene: () => RadarScene | null;

  private selectedContractId: string | null = null;
  private selectedRouteId: string | null = null;
  private useSpotPriority = false;
  private inspectedChokepointId: ChokepointId | null = null;

  // Cached DOM references
  private hudLayer = document.getElementById('hud-layer') as HTMLElement;
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private endOverlay = document.getElementById('end-overlay') as HTMLElement;
  private hudDay = document.getElementById('hud-day') as HTMLElement;
  private hudPhase = document.getElementById('hud-phase') as HTMLElement;
  private hudBudget = document.getElementById('hud-budget') as HTMLElement;
  private hudOnTime = document.getElementById('hud-ontime') as HTMLElement;
  private hudRep = document.getElementById('hud-rep') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudActiveShips = document.getElementById('hud-active-ships') as HTMLElement;
  private queueCount = document.getElementById('queue-count') as HTMLElement;
  private contractList = document.getElementById('contract-list') as HTMLElement;
  private rightDrawer = document.getElementById('right-drawer') as HTMLElement;
  private radarTicker = document.getElementById('radar-ticker') as HTMLElement;
  private tickerText = document.getElementById('ticker-text') as HTMLElement;

  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btn1x = document.getElementById('btn-1x') as HTMLButtonElement;
  private btn2x = document.getElementById('btn-2x') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  constructor(sim: FreightSimulation, audio: AudioController, getScene: () => RadarScene | null) {
    this.sim = sim;
    this.audio = audio;
    this.getScene = getScene;

    this.bindControls();
    this.bindSimEvents();
    this.renderAll();
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('lock_in');
      this.startShift();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('lock_in');
      this.startShift();
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.setSpeed(0);
    });
    this.btn1x.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.setSpeed(1);
    });
    this.btn2x.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.sim.setSpeed(2);
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    // Keyboard shortcuts: Space = Pause/Resume, 1/2 = Speed, Esc = Close drawer
    window.addEventListener('keydown', (e) => {
      if (this.sim.screen !== 'playing') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.sim.setSpeed(this.sim.speed === 0 ? 1 : 0);
      } else if (e.key === '1') {
        this.sim.setSpeed(1);
      } else if (e.key === '2') {
        this.sim.setSpeed(2);
      } else if (e.key === 'Escape') {
        this.clearSelection();
      }
    });
  }

  private bindSimEvents(): void {
    this.sim.on('stateChanged', () => this.renderAll());
    this.sim.on('ticker', (msg: TickerMessage) => this.showTicker(msg));
    this.sim.on('sfx', (key) => this.audio.playSfx(key));
    this.sim.on('shiftEnded', () => this.showEndOverlay());
  }

  startShift(): void {
    this.selectedContractId = null;
    this.selectedRouteId = null;
    this.inspectedChokepointId = null;
    this.useSpotPriority = false;
    this.titleOverlay.classList.add('hidden');
    this.endOverlay.classList.add('hidden');
    this.hudLayer.style.display = 'flex';
    this.sim.startNewShift();
    // Auto-select the first contract so players immediately see route arcs on the map
    if (this.sim.contracts.length > 0) {
      this.selectContract(this.sim.contracts[0].id);
    }
    this.updateMuteLabel();
  }

  selectChokepoint(id: ChokepointId): void {
    if (this.sim.screen !== 'playing') return;
    this.audio.playSfx('click');
    this.selectedContractId = null;
    this.selectedRouteId = null;
    this.inspectedChokepointId = id;
    this.getScene()?.setRoutePreview([], null, null, null);
    this.renderRightDrawer();
  }

  clearSelection(): void {
    if (!this.selectedContractId && !this.inspectedChokepointId) return;
    this.selectedContractId = null;
    this.selectedRouteId = null;
    this.inspectedChokepointId = null;
    this.getScene()?.setRoutePreview([], null, null, null);
    this.renderContracts();
    this.renderRightDrawer();
  }

  selectContract(contractId: string): void {
    const contract = this.sim.contracts.find((c) => c.id === contractId);
    if (!contract) return;
    this.inspectedChokepointId = null;
    this.selectedContractId = contractId;
    this.useSpotPriority = false;

    const routes = getRoutesBetween(contract.from, contract.to);
    // Default to first unblocked route
    const firstValid = routes.find((r) => !this.sim.evaluateRoute(contract, r, false).blocked) ?? routes[0];
    this.selectedRouteId = firstValid?.id ?? null;

    this.getScene()?.setRoutePreview(routes, this.selectedRouteId, contract.from, contract.to);
    this.renderContracts();
    this.renderRightDrawer();
  }

  dispatchFirstContract(): boolean {
    if (this.sim.contracts.length === 0) return false;
    const c = this.sim.contracts[0];
    const routes = getRoutesBetween(c.from, c.to);
    const valid = routes.find((r) => !this.sim.evaluateRoute(c, r, false).blocked);
    if (!valid) return false;
    return this.sim.dispatchContract(c.id, valid.id, false);
  }

  private showTicker(msg: TickerMessage): void {
    this.tickerText.textContent = msg.text;
    this.radarTicker.classList.remove('alert', 'crisis');
    if (msg.severity === 'alert') this.radarTicker.classList.add('alert');
    if (msg.severity === 'crisis') this.radarTicker.classList.add('crisis');
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'MUTED' : 'AUDIO ON';
    this.btnMute.classList.toggle('active', !this.audio.isMuted());
  }

  private renderAll(): void {
    const snap = this.sim.getSnapshot();

    if (snap.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.endOverlay.classList.add('hidden');
      this.hudLayer.style.display = 'none';
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.hudLayer.style.display = 'flex';
    if (snap.screen === 'playing') {
      this.endOverlay.classList.add('hidden');
    }

    // Top bar stats
    const dayStr = String(Math.floor(snap.day)).padStart(2, '0');
    this.hudDay.textContent = `DAY ${dayStr} / ${snap.maxDays}`;
    this.hudPhase.textContent = snap.phase;
    this.hudPhase.classList.remove('crisis', 'holiday');
    if (snap.phase === 'CHOKEPOINT CRISIS') this.hudPhase.classList.add('crisis');
    if (snap.phase === 'HOLIDAY SURGE') this.hudPhase.classList.add('holiday');

    this.btnPause.classList.toggle('active', snap.speed === 0);
    this.btn1x.classList.toggle('active', snap.speed === 1);
    this.btn2x.classList.toggle('active', snap.speed === 2);

    this.hudBudget.textContent = snap.budgetK < 0 ? `-$${Math.abs(snap.budgetK)}k` : `$${snap.budgetK}k`;
    this.hudBudget.className = `stat-value ${snap.budgetK >= 250 ? 'good' : snap.budgetK >= 0 ? 'warn' : 'bad'}`;

    this.hudOnTime.textContent = `${snap.onTimeRate}%`;
    this.hudOnTime.className = `stat-value ${snap.onTimeRate >= 80 ? 'good' : snap.onTimeRate >= 60 ? 'warn' : 'bad'}`;

    this.hudRep.textContent = String(snap.reputation);
    this.hudRep.className = `stat-value ${snap.reputation >= 70 ? '' : snap.reputation >= 40 ? 'warn' : 'bad'}`;

    this.hudScore.textContent = String(snap.score);
    this.hudActiveShips.textContent = String(snap.vessels.length);

    // Ensure selected contract still exists
    if (this.selectedContractId && !snap.contracts.some((c) => c.id === this.selectedContractId)) {
      this.selectedContractId = null;
      this.selectedRouteId = null;
      this.getScene()?.setRoutePreview([], null, null, null);
    }

    this.renderContracts();
    this.renderRightDrawer();
  }

  private renderContracts(): void {
    const contracts = this.sim.contracts;
    this.queueCount.textContent = String(contracts.length);
    this.contractList.innerHTML = '';

    if (contracts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'contract-card';
      empty.style.cursor = 'default';
      empty.innerHTML = `<div class="cc-meta"><span>Scanning ports for new cargo manifests...</span></div>`;
      this.contractList.appendChild(empty);
      return;
    }

    for (const c of contracts) {
      const card = document.createElement('div');
      card.className = `contract-card type-${c.cargoType}${c.id === this.selectedContractId ? ' selected' : ''}`;
      const daysLeft = Math.max(0, Math.round((c.deadlineDay - this.sim.day) * 10) / 10);
      const urgent = daysLeft <= 14;

      card.innerHTML = `
        <div class="cc-top">
          <span class="cargo-tag">${c.cargoLabel}</span>
          <span class="cc-payout">$${c.payoutK}k</span>
        </div>
        <div class="cc-route">${PORTS[c.from].code} &rarr; ${PORTS[c.to].code}</div>
        <div class="cc-meta">
          <span>Draft ${c.draftM}m</span>
          <span class="${urgent ? 'urgent' : ''}">Due Day ${Math.ceil(c.deadlineDay)} (${daysLeft}d)</span>
        </div>
      `;

      card.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.selectContract(c.id);
      });
      this.contractList.appendChild(card);
    }
  }

  private renderRightDrawer(): void {
    if (this.inspectedChokepointId) {
      this.renderChokepointInspector(this.inspectedChokepointId);
      return;
    }

    const contract = this.sim.contracts.find((c) => c.id === this.selectedContractId);
    if (!contract) {
      this.rightDrawer.classList.add('hidden');
      this.rightDrawer.innerHTML = '';
      return;
    }

    this.rightDrawer.classList.remove('hidden');
    const routes = getRoutesBetween(contract.from, contract.to);
    const evals: RouteEvaluation[] = routes.map((r) =>
      this.sim.evaluateRoute(contract, r, r.id === this.selectedRouteId && this.useSpotPriority)
    );
    const activeEval = evals.find((e) => e.route.id === this.selectedRouteId) ?? evals[0];
    if (activeEval) {
      this.selectedRouteId = activeEval.route.id;
      this.getScene()?.setRoutePreview(routes, this.selectedRouteId, contract.from, contract.to);
    }

    const fromPort = PORTS[contract.from];
    const toPort = PORTS[contract.to];

    this.rightDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="drawer-title">${fromPort.name} &rarr; ${toPort.name}</div>
          <div class="drawer-sub">${contract.vesselName} &bull; ${contract.cargoLabel} &bull; Draft ${contract.draftM}m &bull; Due Day ${Math.ceil(contract.deadlineDay)}</div>
        </div>
        <button id="drawer-close" class="close-btn" type="button">&times;</button>
      </div>
      <div id="route-options-box" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div id="spot-slot-box"></div>
      <button id="btn-dispatch" class="dispatch-btn" type="button"></button>
    `;

    this.rightDrawer.querySelector('#drawer-close')?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.clearSelection();
    });

    const listEl = this.rightDrawer.querySelector('#route-options-box') as HTMLElement;
    for (const ev of evals) {
      const opt = document.createElement('div');
      const isSelected = ev.route.id === activeEval?.route.id;
      opt.className = `route-option${isSelected ? ' selected' : ''}${ev.blocked ? ' blocked' : ''}`;

      const riskCls = ev.riskLevel === 'LOW' ? 'risk-low' : ev.riskLevel === 'MODERATE' ? 'risk-mod' : 'risk-high';
      const chips = ev.route.chokepoints.length
        ? ev.route.chokepoints
            .map((cpId) => {
              const cp = this.sim.chokepoints[cpId];
              const cls =
                cp.status === 'CLOSED' || (cp.status === 'LOW_WATER' && contract.draftM > cp.lowWaterDraftM)
                  ? 'danger'
                  : cp.status !== 'NORMAL'
                    ? 'warn'
                    : '';
              const statusTag = cp.status === 'NORMAL' ? '' : ` (${cp.status.replace('_', ' ')})`;
              return `<span class="cp-chip ${cls}">${cp.name.replace('Strait of ', '').replace(' Canal', '')}${statusTag}</span>`;
            })
            .join('')
        : '<span class="cp-chip">Open Ocean Detour</span>';

      const lateNote = ev.willBeLate ? ' <span style="color:#f43f5e;">(LATE)</span>' : '';
      const netColor = ev.projectedNetK >= 0 ? '#34d399' : '#f43f5e';

      opt.innerHTML = `
        <div class="ro-header">
          <span class="ro-name">${ev.route.name}</span>
          <span class="risk-badge ${riskCls}">${ev.blocked ? 'BLOCKED' : ev.riskLevel}</span>
        </div>
        <div class="ro-grid">
          <div>ETA: <strong>${ev.estimatedDays}d</strong>${lateNote}</div>
          <div>Fuel: <strong>$${ev.fuelCostK}k</strong></div>
          <div>Fees: <strong>$${ev.transitFeeK + ev.spotFeeK}k</strong></div>
          <div>Est. Net: <strong style="color:${netColor};">${ev.projectedNetK >= 0 ? '+' : '-'}$${Math.abs(ev.projectedNetK)}k</strong></div>
        </div>
        <div class="ro-chokepoints">${chips}</div>
        ${ev.blockedReason ? `<div class="blocked-reason">${ev.blockedReason}</div>` : ''}
      `;

      opt.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.selectedRouteId = ev.route.id;
        this.useSpotPriority = false;
        this.renderRightDrawer();
      });
      listEl.appendChild(opt);
    }

    // Spot-market priority slot toggle if the selected route has congested/restricted chokepoints
    const spotBox = this.rightDrawer.querySelector('#spot-slot-box') as HTMLElement;
    if (activeEval && !activeEval.blocked && activeEval.spotAvailable) {
      const spotFeePreview = this.sim.evaluateRoute(contract, activeEval.route, true).spotFeeK;
      spotBox.innerHTML = `
        <label class="spot-toggle">
          <span><strong>Spot-Market Priority Slot</strong> (+$${spotFeePreview}k, saves ${activeEval.spotDaysSaved}d)</span>
          <input id="chk-spot" type="checkbox" ${this.useSpotPriority ? 'checked' : ''} />
        </label>
      `;
      spotBox.querySelector('#chk-spot')?.addEventListener('change', (e) => {
        this.useSpotPriority = (e.target as HTMLInputElement).checked;
        this.audio.playSfx('click');
        this.renderRightDrawer();
      });
    }

    // Dispatch button
    const btnDispatch = this.rightDrawer.querySelector('#btn-dispatch') as HTMLButtonElement;
    if (!activeEval || activeEval.blocked) {
      btnDispatch.disabled = true;
      btnDispatch.textContent = 'CORRIDOR BLOCKED';
    } else {
      btnDispatch.disabled = false;
      btnDispatch.textContent = `DISPATCH VESSEL ($${activeEval.totalCostK}k)`;
      btnDispatch.addEventListener('click', () => {
        const ok = this.sim.dispatchContract(contract.id, activeEval.route.id, this.useSpotPriority);
        if (ok) {
          if (this.sim.contracts.length > 0) {
            this.selectContract(this.sim.contracts[0].id);
          } else {
            this.clearSelection();
          }
        }
      });
    }
  }

  private renderChokepointInspector(id: ChokepointId): void {
    const cp = this.sim.chokepoints[id];
    this.rightDrawer.classList.remove('hidden');
    const draftNow = cp.status === 'LOW_WATER' ? cp.lowWaterDraftM : cp.normalDraftM;
    const statusColor = cp.status === 'CLOSED' ? '#f43f5e' : cp.status === 'NORMAL' ? '#34d399' : '#f59e0b';

    this.rightDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="drawer-title">${cp.name}</div>
          <div class="drawer-sub">Strategic Maritime Chokepoint Telemetry</div>
        </div>
        <button id="drawer-close" class="close-btn" type="button">&times;</button>
      </div>
      <div class="route-option" style="cursor:default;">
        <div class="ro-header">
          <span class="ro-name">STATUS</span>
          <span style="font-family:var(--font-display);font-size:13px;color:${statusColor};">${cp.status.replace('_', ' ')}</span>
        </div>
        <div class="ro-grid" style="margin-top:6px;">
          <div>Base Toll: <strong>$${cp.baseFeeK}k</strong></div>
          <div>Max Draft: <strong>${draftNow}m</strong></div>
          <div>Queue Delay: <strong>+${cp.delayDays}d</strong></div>
          <div>Spot Slot: <strong>${cp.spotFeeK > 0 ? `$${cp.spotFeeK}k` : 'N/A'}</strong></div>
        </div>
        <p style="font-size:11px;color:var(--text-dim);margin-top:8px;line-height:1.45;">${cp.statusDetail}</p>
      </div>
    `;

    this.rightDrawer.querySelector('#drawer-close')?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.clearSelection();
    });
  }

  private showEndOverlay(): void {
    const snap = this.sim.getSnapshot();
    const kicker = document.getElementById('end-kicker') as HTMLElement;
    const title = document.getElementById('end-title') as HTMLElement;
    const desc = document.getElementById('end-desc') as HTMLElement;
    const sumBudget = document.getElementById('sum-budget') as HTMLElement;
    const sumOnTime = document.getElementById('sum-ontime') as HTMLElement;
    const sumDeliveries = document.getElementById('sum-deliveries') as HTMLElement;
    const sumScore = document.getElementById('sum-score') as HTMLElement;

    const won = snap.day >= snap.maxDays && snap.budgetK > -150 && snap.reputation > 0;
    kicker.textContent = won ? `DIRECTOR RATING: GRADE ${snap.grade}` : 'SHIFT TERMINATED';
    title.textContent = won ? 'SHIFT COMPLETE' : 'OPERATIONS HALTED';
    desc.textContent = snap.endReason;

    sumBudget.textContent = snap.budgetK < 0 ? `-$${Math.abs(snap.budgetK)}k` : `$${snap.budgetK}k`;
    sumOnTime.textContent = `${snap.onTimeRate}%`;
    sumDeliveries.textContent = `${snap.deliveredOnTime} / ${snap.deliveredTotal}`;
    sumScore.textContent = String(snap.score);

    this.endOverlay.classList.remove('hidden');
  }
}

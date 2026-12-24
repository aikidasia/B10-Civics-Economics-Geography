import EventEmitter from 'eventemitter3';
import { ActuarialSimulation, STORM_SPECS } from './simulation';
import { AudioController } from './sfx';
import { PremiumPolicy, SurgeTier, YearReport, ZoneId } from './types';

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el;
}

export class GameUI {
  private sim: ActuarialSimulation;
  private bus: EventEmitter;
  private audio: AudioController;
  private activeTab: 'ledger' | 'invest' = 'ledger';
  private drawerOpen = true;

  constructor(sim: ActuarialSimulation, bus: EventEmitter, audio: AudioController) {
    this.sim = sim;
    this.bus = bus;
    this.audio = audio;
    this.bindEvents();
    this.render();
  }

  private bindEvents(): void {
    // Title screen CTA
    $('btn-start-game').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.bus.emit('game:start');
    });

    // Top bar actions
    $('btn-help').addEventListener('click', () => {
      this.audio.playClick();
      $('help-modal').classList.remove('hidden');
    });

    $('btn-close-help').addEventListener('click', () => {
      this.audio.playClick();
      $('help-modal').classList.add('hidden');
    });

    $('btn-mute').addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      $('btn-mute').textContent = muted ? 'Audio: OFF' : 'Audio: ON';
    });

    $('btn-drawer-toggle').addEventListener('click', () => {
      this.audio.playClick();
      this.drawerOpen = !this.drawerOpen;
      $('actuarial-panel').classList.toggle('collapsed', !this.drawerOpen);
    });

    // Panel Tabs
    $('tab-ledger').addEventListener('click', () => this.switchTab('ledger'));
    $('tab-invest').addEventListener('click', () => this.switchTab('invest'));

    // Elevation legend zone chips
    document.querySelectorAll<HTMLElement>('.legend-item').forEach((el) => {
      el.addEventListener('click', () => {
        this.audio.playClick();
        const zid = el.dataset.zone as ZoneId;
        this.bus.emit('zone:select', zid);
      });
    });

    // Surge preview buttons
    document.querySelectorAll<HTMLButtonElement>('.surge-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.surge as SurgeTier;
        this.audio.playToggle(tier !== 'none');
        this.bus.emit('surge:preview', tier);
      });
    });

    // Premium policy buttons
    document.querySelectorAll<HTMLButtonElement>('.policy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const policy = btn.dataset.policy as PremiumPolicy;
        this.audio.playClick();
        this.bus.emit('policy:change', policy);
      });
    });

    // Resilience investments
    $('btn-elev-shore').addEventListener('click', () => this.handleUpgrade('elev', 'shore'));
    $('btn-elev-terrace').addEventListener('click', () => this.handleUpgrade('elev', 'terrace'));
    $('btn-elev-ridge').addEventListener('click', () => this.handleUpgrade('elev', 'ridge'));
    $('btn-build-wetlands').addEventListener('click', () => this.handleUpgrade('wetlands'));
    $('btn-build-seawall').addEventListener('click', () => this.handleUpgrade('seawall'));

    // Simulate Year button
    $('btn-simulate-year').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.bus.emit('year:simulate');
    });

    // Restart button
    $('btn-restart').addEventListener('click', () => {
      this.audio.playClick();
      this.bus.emit('game:restart');
    });
  }

  private switchTab(tab: 'ledger' | 'invest'): void {
    this.audio.playClick();
    this.activeTab = tab;
    $('tab-ledger').classList.toggle('active', tab === 'ledger');
    $('tab-invest').classList.toggle('active', tab === 'invest');
    $('pane-ledger').classList.toggle('hidden', tab !== 'ledger');
    $('pane-invest').classList.toggle('hidden', tab !== 'invest');
  }

  private handleUpgrade(kind: 'elev' | 'wetlands' | 'seawall', zone?: ZoneId): void {
    let ok = false;
    if (kind === 'elev' && zone) ok = this.sim.upgradeElevation(zone);
    else if (kind === 'wetlands') ok = this.sim.upgradeWetlands();
    else if (kind === 'seawall') ok = this.sim.upgradeSeawall();

    if (ok) {
      this.audio.playBuild();
      this.bus.emit('state:changed');
    }
  }

  public showYearBanner(report: YearReport): void {
    const banner = $('storm-banner');
    banner.classList.remove('hidden', 'surge-high', 'surge-med');

    if (report.outcome === '100yr') banner.classList.add('surge-high');
    else if (report.outcome === '50yr') banner.classList.add('surge-med');

    const title = $('banner-title');
    const body = $('banner-body');

    if (report.outcome === 'calm') {
      title.textContent = `Year ${report.year} Settled · Calm Seas`;
      body.textContent = `Collected $${report.premiumCollectedM.toFixed(2)}M premiums (+$${report.interestEarnedM.toFixed(2)}M interest). Net: +$${report.netChangeM.toFixed(2)}M.`;
    } else {
      const label = STORM_SPECS[report.outcome].label;
      const wallNote = report.seawallBlocked
        ? 'Seawall held!'
        : report.seawallOvertopped
          ? 'Seawall OVERTOPPED!'
          : '';
      title.textContent = `Year ${report.year} · ${label} (${report.effectiveSurgeM.toFixed(2)}m)`;
      const sign = report.netChangeM >= 0 ? '+' : '-';
      body.textContent = `${wallNote} Claims: $${report.stormPayoutM.toFixed(2)}M · Premiums: $${report.premiumCollectedM.toFixed(2)}M · Net: ${sign}$${Math.abs(report.netChangeM).toFixed(2)}M.`;
    }
  }

  public render(): void {
    const snap = this.sim.getSnapshot();

    // Screen visibility
    $('title-overlay').classList.toggle('hidden', snap.screen !== 'title');
    $('hud-root').classList.toggle('hidden', snap.screen === 'title');
    $('btn-mute').textContent = this.audio.isMuted() ? 'Audio: OFF' : 'Audio: ON';

    // Top KPI strip
    $('kpi-year').textContent = `${Math.min(snap.year, snap.maxYears)} / ${snap.maxYears}`;
    $('kpi-slr').textContent = `+${snap.seaLevelRiseM.toFixed(2)}m`;

    const resEl = $('kpi-reserves');
    resEl.textContent = `${snap.reservesM < 0 ? '-' : ''}$${Math.abs(snap.reservesM).toFixed(2)}M`;
    resEl.className = `kpi-val ${snap.reservesM >= 3 ? 'good' : snap.reservesM >= 0.8 ? 'warn' : 'danger'}`;

    const credEl = $('kpi-credit');
    credEl.textContent = snap.creditRating;
    credEl.className = `kpi-val ${snap.creditIndex <= 2 ? 'good' : snap.creditIndex === 3 ? 'warn' : 'danger'}`;

    const presEl = $('kpi-pressure');
    presEl.textContent = `${Math.round(snap.pressure)}%`;
    presEl.className = `kpi-val ${snap.pressure >= 70 ? 'danger' : snap.pressure >= 45 ? 'warn' : ''}`;

    // Legend selection
    document.querySelectorAll<HTMLElement>('.legend-item').forEach((el) => {
      el.classList.toggle('selected', el.dataset.zone === snap.selectedZone);
    });

    // Surge preview bar
    document.querySelectorAll<HTMLButtonElement>('.surge-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.surge === snap.previewSurge);
    });
    const readout = $('preview-readout');
    if (snap.previewSurge === 'none') {
      readout.textContent = 'Select a return period to inspect flood depth';
    } else {
      const info = this.sim.getEffectiveSurgeM(snap.previewSurge);
      const dmg =
        snap.zones.shore.damageByTier[snap.previewSurge] +
        snap.zones.terrace.damageByTier[snap.previewSurge] +
        snap.zones.ridge.damageByTier[snap.previewSurge];
      const status = info.seawallBlocked
        ? 'Seawall Blocks'
        : info.seawallOvertopped
          ? 'Overtops Wall!'
          : 'Unwalled';
      readout.textContent = `Surge ${info.effectiveSurgeM.toFixed(2)}m · Est. Loss $${dmg.toFixed(2)}M (${status})`;
    }

    // EAL Table
    const tbody = $('eal-tbody');
    tbody.innerHTML = '';
    (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
      const z = snap.zones[zid];
      const tr = document.createElement('tr');
      tr.className = `zone-row${snap.selectedZone === zid ? ' selected' : ''}`;
      const effElev = z.baseElevationM + z.elevationLevel * 0.8;
      tr.innerHTML = `
        <td>${z.name}</td>
        <td class="num">${effElev.toFixed(1)}m</td>
        <td class="num">$${z.ealM.toFixed(2)}M</td>
        <td class="num">$${z.annualPremiumM.toFixed(2)}M</td>
      `;
      tr.addEventListener('click', () => {
        this.audio.playClick();
        this.bus.emit('zone:select', zid);
      });
      tbody.appendChild(tr);
    });

    const totalTr = document.createElement('tr');
    totalTr.className = 'total-row';
    totalTr.innerHTML = `
      <td>Total Pool</td>
      <td class="num">—</td>
      <td class="num">$${snap.totalEalM.toFixed(2)}M</td>
      <td class="num">$${snap.totalPremiumM.toFixed(2)}M</td>
    `;
    tbody.appendChild(totalTr);

    // Policy buttons
    document.querySelectorAll<HTMLButtonElement>('.policy-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.policy === snap.policy);
    });
    const ratioPct = snap.totalEalM > 0.01 ? Math.round((snap.totalPremiumM / snap.totalEalM) * 100) : 100;
    $('policy-margin-label').textContent = `${ratioPct}% of EAL`;

    const netExpected = snap.totalPremiumM - snap.totalEalM - snap.annualDebtServiceM;
    const netEl = $('stat-net-flow');
    netEl.textContent = `${netExpected >= 0 ? '+' : '-'}$${Math.abs(netExpected).toFixed(2)}M/yr`;
    netEl.style.color = netExpected >= 0 ? 'var(--accent-sage)' : 'var(--accent-coral)';
    $('stat-debt').textContent = `$${snap.annualDebtServiceM.toFixed(2)}M/yr`;

    // Solvency & Pressure meters
    const coverage = snap.reservesM / Math.max(0.25, snap.totalEalM);
    $('solvency-ratio-label').textContent = `Coverage: ${coverage.toFixed(1)}×`;
    const solvPct = Math.max(4, Math.min(100, (coverage / 6.0) * 100));
    const solvBar = $('solvency-bar');
    solvBar.style.width = `${solvPct}%`;
    const solvColor = coverage >= 3.0 ? 'var(--accent-sage)' : coverage >= 1.5 ? 'var(--accent-amber)' : 'var(--accent-coral)';
    solvBar.style.background = solvColor;
    const solvTxt = $('solvency-status-text');
    solvTxt.textContent = coverage >= 3.0 ? 'Strong' : coverage >= 1.5 ? 'Adequate' : 'Fragile';
    solvTxt.style.color = solvColor;

    const presBar = $('pressure-bar');
    presBar.style.width = `${snap.pressure}%`;
    presBar.style.background = snap.pressure >= 70 ? 'var(--accent-coral)' : snap.pressure >= 45 ? 'var(--accent-amber)' : 'var(--accent-sky)';
    $('pressure-status-text').textContent = `${Math.round(snap.pressure)}%`;

    const totalElev = snap.zones.shore.elevationLevel + snap.zones.terrace.elevationLevel + snap.zones.ridge.elevationLevel;
    $('defense-summary').textContent = `Wetlands Lv ${snap.wetlandLevel} · Seawall Lv ${snap.seawallLevel} (${snap.seawallCrestM > 0 ? snap.seawallCrestM.toFixed(2) + 'm' : 'None'}) · Stilts: ${totalElev}/9`;

    // Resilience Investment buttons
    $('lvl-elev-total').textContent = `${totalElev} / 9`;
    (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
      const btn = $(`btn-elev-${zid}`) as HTMLButtonElement;
      const cost = this.sim.getElevateCostM(zid);
      const label = zid === 'shore' ? 'Shore' : zid === 'terrace' ? 'Terrace' : 'Ridge';
      if (cost === null) {
        btn.innerHTML = `${label}<br>MAX`;
        btn.disabled = true;
      } else {
        btn.innerHTML = `${label} +0.8m<br>$${cost.toFixed(2)}M`;
        btn.disabled = snap.reservesM < cost || snap.isSimulatingStorm;
      }
    });

    $('lvl-wetlands').textContent = `Lv ${snap.wetlandLevel} / 3`;
    const wCost = this.sim.getWetlandCostM();
    const wBtn = $('btn-build-wetlands') as HTMLButtonElement;
    if (wCost === null) {
      $('cost-wetlands').textContent = 'MAX';
      wBtn.disabled = true;
    } else {
      $('cost-wetlands').textContent = `$${wCost.toFixed(2)}M`;
      wBtn.disabled = snap.reservesM < wCost || snap.isSimulatingStorm;
    }

    $('lvl-seawall').textContent = `Lv ${snap.seawallLevel} / 3`;
    const sCost = this.sim.getSeawallCostM();
    const sBtn = $('btn-build-seawall') as HTMLButtonElement;
    if (sCost === null) {
      $('cost-seawall').textContent = 'MAX';
      sBtn.disabled = true;
    } else {
      $('cost-seawall').textContent = `$${sCost.toFixed(2)}M`;
      sBtn.disabled = snap.reservesM < sCost || snap.isSimulatingStorm;
    }

    // Simulate Year button
    const simBtn = $('btn-simulate-year') as HTMLButtonElement;
    simBtn.disabled = snap.isSimulatingStorm || snap.pendingEvent !== null || snap.screen !== 'playing';
    simBtn.textContent = snap.isSimulatingStorm
      ? 'Simulating Storm Surge...'
      : `Simulate Year ${Math.min(snap.year, snap.maxYears)} →`;

    // Pending Event Modal (Lobbying / Bailout) — wait until storm wave animation completes
    const eventModal = $('event-modal');
    if (snap.pendingEvent && snap.screen === 'playing' && !snap.isSimulatingStorm) {
      eventModal.classList.remove('hidden');
      $('event-tag').textContent = snap.pendingEvent.tag;
      $('event-title').textContent = snap.pendingEvent.title;
      $('event-body').textContent = snap.pendingEvent.body;
      const choicesEl = $('event-choices');
      choicesEl.innerHTML = '';
      snap.pendingEvent.choices.forEach((choice) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-effect">${choice.effectText}</span>`;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          choice.apply();
          this.bus.emit('state:changed');
        });
        choicesEl.appendChild(btn);
      });
    } else {
      eventModal.classList.add('hidden');
    }

    // Victory / Default End Modal — wait until storm wave animation completes
    const endModal = $('end-modal');
    if (snap.screen === 'gameover' && !snap.isSimulatingStorm) {
      endModal.classList.remove('hidden');
      const won = snap.victory === true;
      const fmtRes = `${snap.reservesM < 0 ? '-' : ''}$${Math.abs(snap.reservesM).toFixed(2)}M`;
      $('end-tag').textContent = won ? '20-Year Actuarial Certification' : 'Municipal Pool Default';
      $('end-title').textContent = won ? 'Coastal Town Solvent!' : 'Insurance Fund Insolvent';
      $('end-body').textContent = won
        ? `You guided the town safely to Year 20 with ${fmtRes} in reserves and a ${snap.creditRating} municipal credit rating despite +${snap.seaLevelRiseM.toFixed(2)}m of sea-level rise.`
        : `Rising surges and underpriced risk exhausted the town's reserves (${fmtRes}, Credit: ${snap.creditRating}). Adjust risk-reflective pricing and invest earlier in foundations and wetlands.`;
      $('end-stats').innerHTML = `
        <div class="mini-stat"><div class="mini-stat-label">Final Reserves</div><div class="mini-stat-val">${fmtRes}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Credit Rating</div><div class="mini-stat-val">${snap.creditRating}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Damage Prevented</div><div class="mini-stat-val">$${snap.totalAvoidedDamageM.toFixed(2)}M</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Actuarial Score</div><div class="mini-stat-val">${snap.score}</div></div>
      `;
    } else {
      endModal.classList.add('hidden');
    }
  }
}

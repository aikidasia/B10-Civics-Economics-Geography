import { ECON_TIPS, NATION_ORDER, NATIONS } from '../econ/config';
import type { TradeSimulation } from '../econ/simulation';
import type { SoundController } from '../audio/sound';
import type { GameStateSnapshot, NationId, ShiftSummary } from '../types';

export class HudController {
  private sim: TradeSimulation;
  private sound: SoundController;

  private topBar = document.getElementById('top-bar')!;
  private bottomDock = document.getElementById('bottom-dock')!;
  private eventBanner = document.getElementById('event-banner')!;
  private nationsGrid = document.getElementById('nations-grid')!;
  private invoiceList = document.getElementById('invoice-list')!;

  private shiftLabel = document.getElementById('shift-label')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudVolume = document.getElementById('hud-volume')!;
  private barVolume = document.getElementById('bar-volume')!;
  private scaleBeam = document.getElementById('scale-beam')!;
  private hudBalance = document.getElementById('hud-balance')!;
  private hudCpi = document.getElementById('hud-cpi')!;
  private barCpi = document.getElementById('bar-cpi')!;
  private hudScore = document.getElementById('hud-score')!;

  private btnEcon = document.getElementById('btn-econ')!;
  private btnPause = document.getElementById('btn-pause')!;
  private btnMute = document.getElementById('btn-mute')!;

  private tooltipEl = document.getElementById('econ-tooltip')!;
  private tipTitle = document.getElementById('tip-title')!;
  private tipBody = document.getElementById('tip-body')!;
  private tipBullets = document.getElementById('tip-bullets')!;
  private btnCloseTip = document.getElementById('btn-close-tip')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start')!;

  private summaryOverlay = document.getElementById('summary-overlay')!;
  private summaryKicker = document.getElementById('summary-kicker')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryStats = document.getElementById('summary-stats')!;
  private summaryTakeaway = document.getElementById('summary-takeaway')!;
  private btnNextShift = document.getElementById('btn-next-shift')!;
  private btnRestart = document.getElementById('btn-restart')!;

  private pauseOverlay = document.getElementById('pause-overlay')!;
  private btnResume = document.getElementById('btn-resume')!;
  private btnPauseRestart = document.getElementById('btn-pause-restart')!;

  private currentShift = 1;
  private lastUiRenderMs = 0;

  constructor(sim: TradeSimulation, sound: SoundController) {
    this.sim = sim;
    this.sound = sound;

    this.bindStaticControls();
    this.bindSimulationEvents();
    this.syncMuteLabel();
  }

  private bindStaticControls(): void {
    this.btnStart.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.play('click');
      this.currentShift = 1;
      this.sim.startShift(1);
    });

    this.btnNextShift.addEventListener('click', () => {
      this.sound.play('click');
      this.currentShift += 1;
      this.sim.startShift(this.currentShift);
    });

    this.btnRestart.addEventListener('click', () => {
      this.sound.play('click');
      this.sim.startShift(this.currentShift);
    });

    this.btnPause.addEventListener('click', () => {
      this.sound.play('click');
      if (this.sim.getScreen() === 'playing') this.sim.pause();
      else if (this.sim.getScreen() === 'paused') this.sim.resume();
    });

    this.btnResume.addEventListener('click', () => {
      this.sound.play('click');
      this.sim.resume();
    });

    this.btnPauseRestart.addEventListener('click', () => {
      this.sound.play('click');
      this.sim.startShift(this.currentShift);
    });

    this.btnMute.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.toggleMute();
      this.syncMuteLabel();
    });

    this.btnEcon.addEventListener('click', () => {
      this.sound.play('click');
      if (this.tooltipEl.classList.contains('hidden')) {
        this.showTip('forex');
      } else {
        this.tooltipEl.classList.add('hidden');
      }
    });

    this.btnCloseTip.addEventListener('click', () => {
      this.sound.play('click');
      this.tooltipEl.classList.add('hidden');
    });

    // Clickable economics info dots (works on both desktop hover/click & mobile tap)
    document.querySelectorAll<HTMLElement>('.info-dot').forEach((dot) => {
      const tipKey = dot.dataset.tip ?? 'forex';
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.play('click');
        this.showTip(tipKey);
      });
    });

    // Event delegation for dynamic Nation cards & Invoice cards
    this.nationsGrid.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('button[data-action]');
      if (!target) return;
      const nationId = target.dataset.nation as NationId;
      const action = target.dataset.action;
      if (!nationId || !action) return;

      if (action === 'tariff-up') {
        this.sim.adjustTariff(nationId, 1);
      } else if (action === 'tariff-down') {
        this.sim.adjustTariff(nationId, -1);
      } else if (action === 'match') {
        this.sim.launchRestriction(nationId);
      }
    });

    this.invoiceList.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('button[data-action]');
      if (!target) return;
      const invId = Number(target.dataset.id);
      const action = target.dataset.action;
      if (!invId || !action) return;

      if (action === 'route') {
        this.sim.routeInvoice(invId);
      } else if (action === 'pass') {
        this.sound.play('click');
        this.sim.passInvoice(invId);
      }
    });
  }

  private bindSimulationEvents(): void {
    this.sim.on('screenChange', (screen) => {
      this.titleOverlay.classList.toggle('hidden', screen !== 'title');
      this.pauseOverlay.classList.toggle('hidden', screen !== 'paused');
      this.summaryOverlay.classList.toggle('hidden', screen !== 'gameover');

      const showHud = screen === 'playing';
      this.topBar.classList.toggle('hidden', !showHud);
      this.bottomDock.classList.toggle('hidden', !showHud);
      if (!showHud) {
        this.eventBanner.classList.add('hidden');
        this.tooltipEl.classList.add('hidden');
      }
    });

    this.sim.on('routed', () => {
      this.sound.play('crane', { volume: 0.72 });
      this.sound.play('dispatch', { volume: 0.65 });
      this.render(this.sim.getSnapshot(), true);
    });

    this.sim.on('tariff', () => {
      this.sound.play('tariff', { volume: 0.7 });
      this.render(this.sim.getSnapshot(), true);
    });

    this.sim.on('concession', () => {
      this.sound.play('concession', { volume: 0.85 });
      this.render(this.sim.getSnapshot(), true);
    });

    this.sim.on('crash', () => {
      this.sound.play('crash', { volume: 0.8 });
      this.render(this.sim.getSnapshot(), true);
    });

    this.sim.on('shiftEnd', (summary) => {
      this.sound.play('shift_end', { volume: 0.75 });
      this.renderSummary(summary);
    });

    this.sim.on('update', (snap) => {
      this.render(snap, false);
    });
  }

  public syncMuteLabel(): void {
    const muted = this.sound.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  private showTip(key: string): void {
    const tip = ECON_TIPS[key] ?? ECON_TIPS.forex;
    this.tipTitle.textContent = tip.title;
    this.tipBody.textContent = tip.body;
    this.tipBullets.innerHTML = tip.bullets.map((b) => `<li>${b}</li>`).join('');
    this.tooltipEl.classList.remove('hidden');
  }

  public render(snap: GameStateSnapshot, force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastUiRenderMs < 110) return;
    this.lastUiRenderMs = now;

    // Top bar stats
    this.shiftLabel.textContent = `SHIFT ${snap.shift}`;
    const mins = Math.floor(snap.timeLeft / 60);
    const secs = Math.floor(snap.timeLeft % 60);
    this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.hudTimer.className = `hud-value ${snap.timeLeft < 20 ? 'warn' : ''}`;

    this.hudVolume.textContent = `${snap.volume.toLocaleString()} / ${snap.targetVolume.toLocaleString()}`;
    const volPct = Math.min(100, (snap.volume / Math.max(1, snap.targetVolume)) * 100);
    this.barVolume.style.width = `${volPct.toFixed(1)}%`;
    this.barVolume.style.background = volPct >= 100 ? 'var(--emerald)' : 'var(--cyan)';

    // Trade Balance Scale tilt (-18 deg deficit .. +18 deg surplus)
    const tilt = Math.max(-18, Math.min(18, (snap.currentAccount / 2200) * 18));
    this.scaleBeam.style.transform = `rotate(${tilt.toFixed(1)}deg)`;
    const balSign = snap.currentAccount >= 0 ? '+' : '';
    this.hudBalance.textContent = `${balSign}${snap.currentAccount.toLocaleString()} HBD`;
    this.hudBalance.className = `hud-value ${snap.currentAccount < -1600 ? 'bad' : snap.currentAccount >= 0 ? 'good' : 'warn'}`;

    // Domestic CPI
    this.hudCpi.textContent = snap.cpi.toFixed(1);
    this.hudCpi.className = `hud-value ${snap.cpi >= 124 ? 'bad' : snap.cpi >= 112 ? 'warn' : 'good'}`;
    const cpiPct = Math.max(0, Math.min(100, ((snap.cpi - 95) / 40) * 100));
    this.barCpi.style.width = `${cpiPct.toFixed(1)}%`;
    this.barCpi.style.background = snap.cpi >= 124 ? 'var(--danger)' : snap.cpi >= 112 ? 'var(--amber)' : 'var(--emerald)';

    // Treasury score
    const scoreSign = snap.score >= 0 ? '+' : '';
    this.hudScore.textContent = `${scoreSign}${snap.score.toLocaleString()} HBD`;
    this.hudScore.className = `hud-value ${snap.score >= 0 ? 'good' : 'bad'}`;

    // Market Event Banner
    if (snap.banner) {
      this.eventBanner.textContent = snap.banner.text;
      this.eventBanner.className = snap.banner.kind === 'crash' ? 'crash' : snap.banner.kind === 'good' ? 'good' : '';
    } else {
      this.eventBanner.className = 'hidden';
    }

    this.renderNations(snap);
    this.renderInvoices(snap);
  }

  private renderNations(snap: GameStateSnapshot): void {
    const cardsHtml = NATION_ORDER.map((id) => {
      const n = snap.nations[id];
      const cfg = NATIONS[id];
      const pct = ((n.rate - n.baseRate) / n.baseRate) * 100;
      const sign = pct >= 0 ? '+' : '';
      const strengthClass = pct >= 4 ? 'strong' : pct <= -4 ? 'weak' : 'neutral';
      const strengthText = pct >= 4 ? 'HBD ↑' : pct <= -4 ? 'HBD ↓' : 'EVEN';
      const fxHint =
        pct >= 4
          ? 'Imports cheaper • Exports ↓'
          : pct <= -4
            ? 'Exports boom • Imports ↓'
            : 'Balanced FX conversion';

      const sparkline = this.buildSparkline(n.history, cfg.colorHex, n.baseRate);
      const matchReady = n.retaliatoryTariff > 0 && n.restrictionTimer === 0 && n.restrictionCooldown === 0;
      const matchDisabled = n.restrictionTimer > 0 || n.restrictionCooldown > 0;
      const matchLabel =
        n.restrictionTimer > 0
          ? `QUOTA ${Math.ceil(n.restrictionTimer)}s`
          : n.restrictionCooldown > 0
            ? `CD ${Math.ceil(n.restrictionCooldown)}s`
            : 'MATCH';

      return `
        <div class="nation-card ${n.crashFlashTimer > 0 ? 'flash-crash' : ''}" style="border-top-color:${cfg.colorHex};">
          <div class="nation-top">
            <span class="nation-name" style="color:${cfg.colorHex};">${id} ${cfg.name}</span>
            <span class="fx-tag ${strengthClass}">${strengthText}</span>
          </div>
          <div class="rate-row">
            <span class="rate-num">${n.rate.toFixed(2)}</span>
            <span class="rate-delta ${pct >= 0 ? 'up' : 'down'}">${sign}${pct.toFixed(1)}%</span>
          </div>
          ${sparkline}
          <div class="fx-effect-hint">${fxHint}</div>
          <div class="retal-row">
            <span>TARIFF: <strong>${n.ourTariff}%</strong></span>
            <span class="retal-val ${n.retaliatoryTariff > 0 ? 'active' : ''}">RETAL: ${n.retaliatoryTariff}%</span>
          </div>
          <div class="tariff-controls">
            <div class="tariff-btn-group">
              <button class="mini-btn" data-action="tariff-down" data-nation="${id}" ${n.ourTariff === 0 ? 'disabled' : ''}>−</button>
              <button class="mini-btn" data-action="tariff-up" data-nation="${id}" ${n.ourTariff === 30 ? 'disabled' : ''}>+</button>
            </div>
            <button class="match-btn ${matchReady ? 'ready' : ''}" data-action="match" data-nation="${id}" ${matchDisabled ? 'disabled' : ''} title="Launch matching trade restriction to force partner tariff concession">${matchLabel}</button>
          </div>
        </div>
      `;
    }).join('');

    this.nationsGrid.innerHTML = cardsHtml;
  }

  private buildSparkline(history: number[], color: string, baseRate: number): string {
    const w = 120;
    const h = 24;
    const min = Math.min(...history, baseRate * 0.85);
    const max = Math.max(...history, baseRate * 1.15);
    const span = Math.max(0.01, max - min);

    const pts = history
      .map((val, i) => {
        const x = (i / Math.max(1, history.length - 1)) * w;
        const y = h - 3 - ((val - min) / span) * (h - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const baseY = h - 3 - ((baseRate - min) / span) * (h - 6);
    return `
      <svg class="sparkline-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="0" y1="${baseY.toFixed(1)}" x2="${w}" y2="${baseY.toFixed(1)}" stroke="rgba(255,255,255,0.18)" stroke-dasharray="3 3" stroke-width="1" />
        <polyline fill="none" stroke="${color}" stroke-width="2" points="${pts}" />
      </svg>
    `;
  }

  private renderInvoices(snap: GameStateSnapshot): void {
    const slots: string[] = [];
    for (let i = 0; i < 3; i++) {
      const inv = snap.invoices[i];
      if (!inv) {
        slots.push(`<div class="empty-slot">AWAITING VESSEL<br/>MANIFEST...</div>`);
        continue;
      }
      const cfg = NATIONS[inv.nationId];
      const val = this.sim.evaluateInvoice(inv);
      const timerPct = Math.max(0, Math.min(100, (inv.timeLeft / inv.maxTime) * 100));
      const hbdSign = val.netHbd >= 0 ? '+' : '';
      const fxSign = val.fxDeltaPct >= 0 ? '+' : '';
      const cargoShort = inv.cargo === 'ELECTRONICS' ? 'ELEC' : 'AGRI';

      slots.push(`
        <div class="invoice-card" style="border-left-color:${cfg.colorHex};">
          <div class="inv-head">
            <span class="inv-dir ${inv.direction.toLowerCase()}">${inv.direction}</span>
            <span class="inv-cargo" style="color:${cfg.colorHex};">${inv.nationId} &bull; ${cargoShort}</span>
          </div>
          <div class="inv-amounts">
            <span class="inv-foreign">${inv.foreignAmount.toLocaleString()} ${inv.nationId} @ ${snap.nations[inv.nationId].rate.toFixed(2)}</span>
            <span class="inv-hbd ${val.netHbd >= 0 ? 'profit' : 'loss'}">${hbdSign}${val.netHbd} HBD</span>
          </div>
          <div class="inv-mods">
            <span class="mod-pill ${val.fxDeltaPct >= 0 ? 'pos' : 'neg'}">FX ${fxSign}${val.fxDeltaPct}%</span>
            ${val.tariffDeltaPct !== 0 ? `<span class="mod-pill ${inv.direction === 'EXPORT' ? 'neg' : 'pos'}">TAR ${val.tariffDeltaPct > 0 ? '+' : ''}${val.tariffDeltaPct}%</span>` : ''}
          </div>
          <div class="inv-timer-track">
            <div class="inv-timer-bar" style="width:${timerPct.toFixed(1)}%; background:${timerPct < 28 ? 'var(--coral)' : 'var(--cyan)'};"></div>
          </div>
          <div class="inv-actions">
            <button class="btn-route" data-action="route" data-id="${inv.id}">ROUTE [${i + 1}]</button>
            <button class="btn-pass" data-action="pass" data-id="${inv.id}">PASS</button>
          </div>
        </div>
      `);
    }
    this.invoiceList.innerHTML = slots.join('');
  }

  private renderSummary(summary: ShiftSummary): void {
    this.summaryKicker.textContent = summary.won
      ? `SHIFT ${summary.shiftNumber} CLEARED • RANK ${summary.rank}`
      : `SHIFT ${summary.shiftNumber} HALTED • PORT ALERT`;
    this.summaryTitle.textContent = summary.won ? 'TRADE LEDGER BALANCED' : 'TERMINAL DEFICIT / CPI ALERT';

    const balSign = summary.currentAccount >= 0 ? '+' : '';
    const scoreSign = summary.score >= 0 ? '+' : '';
    this.summaryStats.innerHTML = `
      <div class="summary-box">
        <div class="k">NET TREASURY</div>
        <div class="v" style="color:${summary.score >= 0 ? 'var(--emerald)' : 'var(--coral)'};">${scoreSign}${summary.score.toLocaleString()} HBD</div>
      </div>
      <div class="summary-box">
        <div class="k">TRADE VOLUME</div>
        <div class="v" style="color:var(--cyan);">${summary.volume.toLocaleString()} / ${summary.targetVolume.toLocaleString()}</div>
      </div>
      <div class="summary-box">
        <div class="k">CURRENT ACCOUNT</div>
        <div class="v" style="color:${summary.currentAccount >= 0 ? 'var(--emerald)' : 'var(--amber)'};">${balSign}${summary.currentAccount.toLocaleString()} HBD</div>
      </div>
      <div class="summary-box">
        <div class="k">PEAK CPI / CONCESSIONS</div>
        <div class="v">${summary.peakCpi.toFixed(1)} CPI &bull; ${summary.concessionsWon} WON</div>
      </div>
    `;

    this.summaryTakeaway.innerHTML = `<strong>${summary.reason}</strong><br/><br/>${summary.takeaway}`;
    this.btnNextShift.classList.toggle('hidden', !summary.won);
  }
}

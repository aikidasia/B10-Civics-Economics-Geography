import { CafeAudio } from './audio';
import { EconomyEngine } from './economy';
import { BreakEvenGraph } from './graph';
import {
  DAYS_PER_MONTH,
  DaySummary,
  MONTHLY_PROFIT_GOAL,
  StaffLevel,
  SupplierTier,
} from './types';

export class CafeUI {
  private economy: EconomyEngine;
  private audio: CafeAudio;
  private graph: BreakEvenGraph;
  private onStartGame: () => void;
  private onRestartGame: () => void;
  private onContinueMonth: () => void;

  private hudRoot: HTMLElement;
  private titleOverlay: HTMLElement;
  private gameoverOverlay: HTMLElement;
  private ledgerPanel: HTMLElement;
  private breakdownBanner: HTMLElement;
  private queueBadge: HTMLElement;
  private trapBanner: HTMLElement;
  private dayToast: HTMLElement;
  private toastTimer: number | null = null;

  // KPI elements
  private kpiDay: HTMLElement;
  private kpiCash: HTMLElement;
  private kpiToday: HTMLElement;
  private kpiMonth: HTMLElement;
  private bepPill: HTMLElement;
  private fRev: HTMLElement;
  private fVar: HTMLElement;
  private fMargin: HTMLElement;
  private fFixed: HTMLElement;
  private goalPct: HTMLElement;
  private goalBarFill: HTMLElement;

  // Control elements
  private sliderCoffee: HTMLInputElement;
  private valCoffee: HTMLElement;
  private lblDemand: HTMLElement;
  private lblCapacity: HTMLElement;
  private btnBundleToggle: HTMLButtonElement;
  private bundlePriceRow: HTMLElement;
  private sliderBundle: HTMLInputElement;
  private valBundle: HTMLElement;
  private lblBundleMeta: HTMLElement;
  private btnPause: HTMLButtonElement;
  private btn1x: HTMLButtonElement;
  private btn2x: HTMLButtonElement;
  private btn4x: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  constructor(
    economy: EconomyEngine,
    audio: CafeAudio,
    callbacks: {
      onStartGame: () => void;
      onRestartGame: () => void;
      onContinueMonth: () => void;
    },
  ) {
    this.economy = economy;
    this.audio = audio;
    this.onStartGame = callbacks.onStartGame;
    this.onRestartGame = callbacks.onRestartGame;
    this.onContinueMonth = callbacks.onContinueMonth;

    const get = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el as T;
    };

    this.hudRoot = get('hud-root');
    this.titleOverlay = get('title-overlay');
    this.gameoverOverlay = get('gameover-overlay');
    this.ledgerPanel = get('ledger-panel');
    this.breakdownBanner = get('breakdown-banner');
    this.queueBadge = get('queue-badge');
    this.trapBanner = get('trap-banner');
    this.dayToast = get('day-toast');

    this.kpiDay = get('kpi-day');
    this.kpiCash = get('kpi-cash');
    this.kpiToday = get('kpi-today');
    this.kpiMonth = get('kpi-month');
    this.bepPill = get('bep-pill');
    this.fRev = get('f-rev');
    this.fVar = get('f-var');
    this.fMargin = get('f-margin');
    this.fFixed = get('f-fixed');
    this.goalPct = get('goal-pct');
    this.goalBarFill = get('goal-bar-fill');

    this.sliderCoffee = get<HTMLInputElement>('slider-coffee-price');
    this.valCoffee = get('val-coffee-price');
    this.lblDemand = get('lbl-demand');
    this.lblCapacity = get('lbl-capacity');
    this.btnBundleToggle = get<HTMLButtonElement>('btn-bundle-toggle');
    this.bundlePriceRow = get('bundle-price-row');
    this.sliderBundle = get<HTMLInputElement>('slider-bundle-price');
    this.valBundle = get('val-bundle-price');
    this.lblBundleMeta = get('lbl-bundle-meta');
    this.btnPause = get<HTMLButtonElement>('btn-pause');
    this.btn1x = get<HTMLButtonElement>('btn-1x');
    this.btn2x = get<HTMLButtonElement>('btn-2x');
    this.btn4x = get<HTMLButtonElement>('btn-4x');
    this.btnMute = get<HTMLButtonElement>('btn-mute');

    this.graph = new BreakEvenGraph(get<HTMLCanvasElement>('be-graph'));
    this.bindEvents();
    this.syncAll();
  }

  private bindEvents(): void {
    // Title CTA (button, backdrop tap, or Enter/Space)
    const triggerStart = () => {
      if (this.economy.state.screen !== 'title') return;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.onStartGame();
    };
    const startBtn = document.getElementById('btn-start-game');
    startBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerStart();
    });
    this.titleOverlay.addEventListener('click', () => triggerStart());
    window.addEventListener('keydown', (e) => {
      if (this.economy.state.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        triggerStart();
      }
    });

    // Game-over CTAs
    document.getElementById('btn-continue-month')?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.onContinueMonth();
    });
    document.getElementById('btn-restart-game')?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.onRestartGame();
    });

    // Mobile compact tabs
    const tabGraph = document.getElementById('tab-graph');
    const tabControls = document.getElementById('tab-controls');
    tabGraph?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.ledgerPanel.setAttribute('data-tab', 'graph');
      tabGraph.classList.add('active');
      tabControls?.classList.remove('active');
      this.renderGraph(0);
    });
    tabControls?.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.ledgerPanel.setAttribute('data-tab', 'controls');
      tabControls.classList.add('active');
      tabGraph?.classList.remove('active');
    });

    // Coffee Price Slider
    this.sliderCoffee.addEventListener('input', () => {
      this.economy.setCoffeePrice(parseFloat(this.sliderCoffee.value));
    });

    // Bundle Toggle & Slider
    this.btnBundleToggle.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.economy.setBundleEnabled(!this.economy.state.settings.bundleEnabled);
    });
    this.sliderBundle.addEventListener('input', () => {
      this.economy.setBundlePrice(parseFloat(this.sliderBundle.value));
    });

    // Supplier Tier Segmented Control
    document.querySelectorAll('#seg-supplier .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.getAttribute('data-tier') as SupplierTier | null;
        if (!tier) return;
        this.audio.playSfx('click');
        this.economy.setSupplier(tier);
      });
    });

    // Staffing Shift Segmented Control
    document.querySelectorAll('#seg-staff .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const staff = btn.getAttribute('data-staff') as StaffLevel | null;
        if (!staff) return;
        this.audio.playSfx('click');
        this.economy.setStaff(staff);
      });
    });

    // Simulation Speed & Mute
    this.btnPause.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.economy.setSpeed(this.economy.state.speed === 0 ? 1 : 0);
    });
    this.btn1x.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.economy.setSpeed(1);
    });
    this.btn2x.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.economy.setSpeed(2);
    });
    this.btn4x.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.economy.setSpeed(4);
    });
    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    // Breakdown Repair Buttons
    document.getElementById('btn-repair-quick')?.addEventListener('click', () => {
      this.economy.repairMachine(false);
    });
    document.getElementById('btn-repair-full')?.addEventListener('click', () => {
      this.economy.repairMachine(true);
    });

    // Economy event hooks
    this.economy.on('stateChanged', () => this.syncAll());
    this.economy.on('dayEnded', (summary) => this.showDayToast(summary));
    this.economy.on('monthEnded', (won) => this.showGameOverModal(won, false));
    this.economy.on('bankrupt', () => this.showGameOverModal(false, true));
  }

  public syncAll(): void {
    const s = this.economy.state;
    const m = this.economy.getMetrics();

    // Screen visibility
    this.titleOverlay.classList.toggle('hud-hidden', s.screen !== 'title');
    this.hudRoot.classList.toggle('hud-hidden', s.screen === 'title');
    this.gameoverOverlay.classList.toggle('hud-hidden', s.screen !== 'gameover');

    // Top KPIs
    this.kpiDay.textContent = `${s.day} / ${DAYS_PER_MONTH}`;
    this.kpiCash.textContent = this.fmtMoney(s.cash, false);
    this.kpiCash.className = `kpi-value ${s.cash < 200 ? 'neg' : ''}`;

    const todayNet = this.economy.getTodayLiveProfit();
    this.kpiToday.textContent = this.fmtMoney(todayNet, true);
    this.kpiToday.className = `kpi-value ${todayNet >= 0 ? 'pos' : 'neg'}`;

    this.kpiMonth.textContent = this.fmtMoney(s.monthProfit, true);
    this.kpiMonth.className = `kpi-value ${s.monthProfit >= 0 ? 'pos' : 'neg'}`;

    // Speed buttons
    this.btnPause.classList.toggle('active', s.speed === 0);
    this.btnPause.textContent = s.speed === 0 ? '▶' : '⏸';
    this.btn1x.classList.toggle('active', s.speed === 1);
    this.btn2x.classList.toggle('active', s.speed === 2);
    this.btn4x.classList.toggle('active', s.speed === 4);
    this.btnMute.textContent = this.audio.isMuted() ? '🔇' : '🔊';

    // Breakdown & Queue alerts
    this.breakdownBanner.classList.toggle('hud-hidden', !s.breakdown.active);
    this.queueBadge.classList.toggle('hud-hidden', !s.queueOverflowing);

    // Break-Even Pill & Underpricing Trap Warning
    if (m.isUnderpricingTrap) {
      this.bepPill.textContent = 'TRAP: NEVER BREAKS EVEN';
      this.bepPill.className = 'bep-pill trap';
      this.trapBanner.classList.remove('hud-hidden');
      const lossPerCup = Math.abs(Math.min(m.coffeeUnitMargin, m.contributionMargin));
      this.trapBanner.textContent = `⚠ UNDERPRICING TRAP: Losing $${lossPerCup.toFixed(2)} per cup! Every sale drains cash no matter how busy the cafe gets.`;
    } else if (m.breakEvenUnits !== null) {
      const bepCeil = Math.ceil(m.breakEvenUnits);
      this.bepPill.textContent = `BEP: ${bepCeil} cups/day`;
      this.bepPill.className = `bep-pill ${bepCeil <= m.projectedDailySales ? 'ok' : 'warn'}`;
      this.trapBanner.classList.add('hud-hidden');
    }

    // Formula Strip
    this.fRev.textContent = `$${m.effectiveRevPerOrder.toFixed(2)}`;
    this.fVar.textContent = `$${m.effectiveVarPerOrder.toFixed(2)}`;
    this.fMargin.textContent = `${m.contributionMargin >= 0 ? '+' : '-'}$${Math.abs(m.contributionMargin).toFixed(2)}`;
    this.fMargin.className = `f-val ${m.contributionMargin > 0 ? 'pos' : 'neg'}`;
    this.fFixed.textContent = `$${m.dailyFixedCost}`;

    // Sliders & Toggles
    this.sliderCoffee.value = s.settings.coffeePrice.toFixed(2);
    this.valCoffee.textContent = `$${s.settings.coffeePrice.toFixed(2)}`;
    this.lblDemand.textContent = `Est. Demand: ~${m.expectedDailyDemand}/day`;
    this.lblCapacity.textContent = `Capacity: ${m.dailyCapacity}/day`;

    this.btnBundleToggle.textContent = s.settings.bundleEnabled ? 'ON' : 'OFF';
    this.btnBundleToggle.classList.toggle('on', s.settings.bundleEnabled);
    this.bundlePriceRow.classList.toggle('hud-hidden', !s.settings.bundleEnabled);
    this.sliderBundle.value = s.settings.bundlePrice.toFixed(2);
    this.valBundle.textContent = `+$${s.settings.bundlePrice.toFixed(2)}`;
    this.lblBundleMeta.textContent = s.settings.bundleEnabled
      ? `~${Math.round(m.bundleAttachRate * 100)}% attach • Book cost $3.50`
      : 'Book cost $3.50 • Boosts spend';

    // Segmented buttons
    document.querySelectorAll('#seg-supplier .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tier') === s.settings.supplier);
    });
    document.querySelectorAll('#seg-staff .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-staff') === s.settings.staff);
    });

    // Monthly Goal Bar
    const pct = Math.max(0, Math.min(100, Math.round((s.monthProfit / MONTHLY_PROFIT_GOAL) * 100)));
    this.goalPct.textContent = `${pct}%`;
    this.goalBarFill.style.width = `${pct}%`;

    this.renderGraph(0);
  }

  public renderGraph(dt: number): void {
    if (this.economy.state.screen === 'title') return;
    this.graph.render(this.economy.getMetrics(), this.economy.state.todayCups, dt);
  }

  private showDayToast(summary: DaySummary): void {
    const sign = summary.profit >= 0 ? '+' : '-';
    const tag = summary.hitBreakEven ? '✓ Beat Break-Even' : '✗ Below Break-Even';
    this.dayToast.textContent = `Day ${summary.day}: ${summary.cupsSold} cups • ${sign}$${Math.abs(Math.round(summary.profit))} (${tag})`;
    this.dayToast.classList.add('visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.dayToast.classList.remove('visible');
    }, 2800);
  }

  private showGameOverModal(won: boolean, bankrupt: boolean): void {
    const s = this.economy.state;
    const badge = document.getElementById('go-badge');
    const title = document.getElementById('go-title');
    const sub = document.getElementById('go-subtitle');
    const contBtn = document.getElementById('btn-continue-month');

    if (bankrupt) {
      if (badge) badge.textContent = 'Cafe Closed — Overdraft Limit';
      if (title) title.textContent = 'Out of Working Capital';
      if (sub) sub.textContent = 'Fixed costs or negative unit margins drained your cash reserve. Raise menu prices above variable cost and match staffing to daily volume!';
      contBtn?.classList.add('hud-hidden');
    } else if (won) {
      if (badge) badge.textContent = `Month ${s.month} Complete — Grade A`;
      if (title) title.textContent = 'Sustainable Profit!';
      if (sub) sub.textContent = 'Your neighborhood bookstore-cafe beat its Break-Even Point consistently and hit its monthly profit goal!';
      contBtn?.classList.remove('hud-hidden');
      if (contBtn) contBtn.textContent = `Continue Month ${s.month + 1}`;
    } else {
      if (badge) badge.textContent = `Month ${s.month} Complete`;
      if (title) title.textContent = 'Month Finished';
      if (sub) sub.textContent = `You finished Month ${s.month} with ${this.fmtMoney(s.monthProfit, true)} net profit. Try optimizing Book-and-Brew bundles and bulk bean contracts to pass $1,000!`;
      contBtn?.classList.remove('hud-hidden');
      if (contBtn) contBtn.textContent = `Continue Month ${s.month + 1}`;
    }

    const goProfit = document.getElementById('go-profit');
    const goBepDays = document.getElementById('go-bep-days');
    const goCups = document.getElementById('go-cups');
    const goCash = document.getElementById('go-cash');

    if (goProfit) goProfit.textContent = this.fmtMoney(s.monthProfit, true);
    if (goBepDays) goBepDays.textContent = `${s.breakEvenDaysMonth} / ${DAYS_PER_MONTH}`;
    if (goCups) goCups.textContent = `${s.totalCupsMonth} (${s.totalBundlesMonth} bundles)`;
    if (goCash) goCash.textContent = this.fmtMoney(s.cash, false);
  }

  private fmtMoney(amount: number, showSign: boolean): string {
    const rounded = Math.round(amount);
    const abs = Math.abs(rounded).toLocaleString('en-US');
    if (rounded < 0) return `-$${abs}`;
    return showSign && rounded > 0 ? `+$${abs}` : `$${abs}`;
  }
}

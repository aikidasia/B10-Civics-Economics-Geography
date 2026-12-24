import { MARKET_CONFIG, formatPrice } from './rounds';
import {
  CurveType,
  EmergencyToolsState,
  MarketMetrics,
  MarketRound,
  RoundPhase,
  ScreenState,
  ShiftDir,
} from './types';

export interface UIHandlers {
  onStart: () => void;
  onPlayAgain: () => void;
  onStartEndless: () => void;
  onDiagnose: (curve: CurveType, dir: ShiftDir) => void;
  onPriceChange: (price: number) => void;
  onRingBell: () => void;
  onUseTool: (tool: 'subsidy' | 'freeze' | 'reserve') => void;
  onToggleMute: () => void;
}

export class MarketUI {
  private topHud = document.getElementById('top-hud')!;
  private playLayout = document.getElementById('play-layout')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private helpOverlay = document.getElementById('help-overlay')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;

  private hudRound = document.getElementById('hud-round')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudStabilityBar = document.getElementById('hud-stability-bar')!;
  private hudStabilityVal = document.getElementById('hud-stability-val')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private statusDot = document.getElementById('status-dot')!;
  private statusText = document.getElementById('status-text')!;
  private feedbackToast = document.getElementById('feedback-toast')!;
  private toastTitle = document.getElementById('toast-title')!;
  private toastBody = document.getElementById('toast-body')!;

  private marketBadge = document.getElementById('market-badge')!;
  private shockTag = document.getElementById('shock-tag')!;
  private headlineText = document.getElementById('headline-text')!;

  private stepDiagnose = document.getElementById('step-diagnose')!;
  private stepPrice = document.getElementById('step-price')!;
  private priceHint = document.getElementById('price-hint')!;
  private priceDisplay = document.getElementById('price-display')!;
  private qtyDisplay = document.getElementById('qty-display')!;
  private priceSlider = document.getElementById('price-slider') as HTMLInputElement;
  private btnRingBell = document.getElementById('btn-ring-bell') as HTMLButtonElement;

  private toolSubsidy = document.getElementById('tool-subsidy') as HTMLButtonElement;
  private toolFreeze = document.getElementById('tool-freeze') as HTMLButtonElement;
  private toolReserve = document.getElementById('tool-reserve') as HTMLButtonElement;
  private countSubsidy = document.getElementById('count-subsidy')!;
  private countFreeze = document.getElementById('count-freeze')!;
  private countReserve = document.getElementById('count-reserve')!;

  private summaryTitle = document.getElementById('summary-title')!;
  private summarySubtitle = document.getElementById('summary-subtitle')!;
  private sumScore = document.getElementById('sum-score')!;
  private sumAccuracy = document.getElementById('sum-accuracy')!;
  private sumStreak = document.getElementById('sum-streak')!;
  private sumRounds = document.getElementById('sum-rounds')!;

  private toastTimer: number | null = null;

  constructor(private handlers: UIHandlers) {
    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.handlers.onStart();
    });
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.handlers.onPlayAgain();
    });
    document.getElementById('btn-endless')?.addEventListener('click', () => {
      this.handlers.onStartEndless();
    });

    const openHelp = () => this.helpOverlay.classList.remove('hidden');
    const closeHelp = () => this.helpOverlay.classList.add('hidden');
    document.getElementById('btn-title-help')?.addEventListener('click', openHelp);
    document.getElementById('btn-help')?.addEventListener('click', openHelp);
    document.getElementById('btn-close-help')?.addEventListener('click', closeHelp);

    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());

    // Step 1: 2x2 diagnosis buttons
    document.querySelectorAll<HTMLButtonElement>('.diag-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const curve = btn.dataset.curve as CurveType;
        const dir = btn.dataset.dir as ShiftDir;
        this.handlers.onDiagnose(curve, dir);
      });
    });

    // Step 2: Price slider & +/- nudge buttons
    this.priceSlider.addEventListener('input', () => {
      this.handlers.onPriceChange(parseFloat(this.priceSlider.value));
    });

    document.getElementById('btn-price-down')?.addEventListener('click', () => {
      const step = parseFloat(this.priceSlider.step) || 0.25;
      const min = parseFloat(this.priceSlider.min);
      const next = Math.max(min, parseFloat(this.priceSlider.value) - step);
      this.priceSlider.value = String(next);
      this.handlers.onPriceChange(next);
    });

    document.getElementById('btn-price-up')?.addEventListener('click', () => {
      const step = parseFloat(this.priceSlider.step) || 0.25;
      const max = parseFloat(this.priceSlider.max);
      const next = Math.min(max, parseFloat(this.priceSlider.value) + step);
      this.priceSlider.value = String(next);
      this.handlers.onPriceChange(next);
    });

    this.btnRingBell.addEventListener('click', () => this.handlers.onRingBell());

    // Emergency tools
    this.toolSubsidy.addEventListener('click', () => this.handlers.onUseTool('subsidy'));
    this.toolFreeze.addEventListener('click', () => this.handlers.onUseTool('freeze'));
    this.toolReserve.addEventListener('click', () => this.handlers.onUseTool('reserve'));

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!this.helpOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape' || e.key === 'Enter') closeHelp();
        return;
      }
      if (!this.titleOverlay.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.handlers.onStart();
        }
        return;
      }
      if (this.playLayout.classList.contains('hidden')) return;

      if (e.key === 'm' || e.key === 'M') {
        this.handlers.onToggleMute();
        return;
      }

      if (!this.stepDiagnose.classList.contains('hidden')) {
        if (e.key === '1') this.handlers.onDiagnose('supply', 'left');
        if (e.key === '2') this.handlers.onDiagnose('supply', 'right');
        if (e.key === '3') this.handlers.onDiagnose('demand', 'left');
        if (e.key === '4') this.handlers.onDiagnose('demand', 'right');
      } else if (!this.stepPrice.classList.contains('hidden')) {
        const step = parseFloat(this.priceSlider.step) || 0.25;
        const cur = parseFloat(this.priceSlider.value);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = Math.max(parseFloat(this.priceSlider.min), cur - step);
          this.priceSlider.value = String(next);
          this.handlers.onPriceChange(next);
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          const next = Math.min(parseFloat(this.priceSlider.max), cur + step);
          this.priceSlider.value = String(next);
          this.handlers.onPriceChange(next);
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.handlers.onRingBell();
        }
      }
    });
  }

  setScreen(screen: ScreenState): void {
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.summaryOverlay.classList.toggle('hidden', screen !== 'gameover');
    this.topHud.classList.toggle('hidden', screen !== 'playing');
    this.playLayout.classList.toggle('hidden', screen !== 'playing');
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  showToast(title: string, body: string, kind: 'correct' | 'coach' | 'alert', ms = 4200): void {
    this.toastTitle.textContent = title;
    this.toastBody.textContent = body;
    this.feedbackToast.className = kind;
    this.feedbackToast.classList.remove('hidden');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
      this.toastTimer = null;
    }, ms);
  }

  hideToast(): void {
    this.feedbackToast.classList.add('hidden');
  }

  updateRound(
    round: MarketRound,
    roundIndex: number,
    totalRounds: number,
    endless: boolean,
    phase: RoundPhase,
    metrics: MarketMetrics
  ): void {
    this.hudRound.textContent = endless ? `R${roundIndex + 1}` : `${roundIndex + 1}/${totalRounds}`;
    const cfg = MARKET_CONFIG[round.market];

    this.marketBadge.textContent = cfg.label;
    this.marketBadge.className = `market-badge ${round.market}`;
    this.shockTag.textContent = round.tag;
    this.headlineText.textContent = round.headline;

    this.stepDiagnose.classList.toggle('hidden', phase !== 'diagnose');
    this.stepPrice.classList.toggle('hidden', phase === 'diagnose');

    this.priceSlider.min = String(cfg.minPrice);
    this.priceSlider.max = String(cfg.maxPrice);
    this.priceSlider.step = String(cfg.stepPrice);
    this.priceSlider.value = String(metrics.price);

    this.updateMetrics(round, phase, metrics);
  }

  updateMetrics(round: MarketRound, phase: RoundPhase, metrics: MarketMetrics): void {
    const cfg = MARKET_CONFIG[round.market];
    this.priceDisplay.textContent = formatPrice(round.market, metrics.price);

    if (phase === 'diagnose') {
      this.statusDot.className = 'status-dot equilibrium';
      this.statusText.textContent = 'Step 1: Diagnose which curve shifts!';
      return;
    }

    if (metrics.status === 'surplus') {
      this.statusDot.className = 'status-dot surplus';
      this.statusText.textContent = `SURPLUS (+${metrics.excess} unsold ${cfg.unit}) — Lower Price!`;
      this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#ffd166">Surplus +${metrics.excess}</span>`;
      this.priceHint.textContent = 'Crates piling up! Lower P';
      this.btnRingBell.classList.remove('ready');
      this.btnRingBell.textContent = 'Ring Bell — Lock Equilibrium';
    } else if (metrics.status === 'shortage') {
      const gap = Math.abs(metrics.excess);
      this.statusDot.className = 'status-dot shortage';
      this.statusText.textContent = `SHORTAGE (−${gap} waiting buyers) — Raise Price!`;
      this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#ff866b">Shortage −${gap}</span>`;
      this.priceHint.textContent = 'Queue growing! Raise P';
      this.btnRingBell.classList.remove('ready');
      this.btnRingBell.textContent = 'Ring Bell — Lock Equilibrium';
    } else {
      this.statusDot.className = 'status-dot equilibrium';
      this.statusText.textContent = `EQUILIBRIUM! P* = ${formatPrice(round.market, metrics.eqPrice)} | Q* = ${metrics.eqQty} ${cfg.unit}`;
      this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#42e894">Market Cleared!</span>`;
      this.priceHint.textContent = 'Balanced! Ring the bell!';
      this.btnRingBell.classList.add('ready');
      this.btnRingBell.textContent = 'RING BELL — CLEAR MARKET!';
    }
  }

  updateHud(score: number, streak: number, stability: number): void {
    this.hudScore.textContent = String(Math.round(score));
    this.hudStreak.textContent = `${streak}`;
    const stab = Math.max(0, Math.min(100, Math.round(stability)));
    this.hudStabilityVal.textContent = `${stab}%`;
    this.hudStabilityBar.style.width = `${stab}%`;
  }

  updateTools(tools: EmergencyToolsState, phase: RoundPhase): void {
    const canUse = phase === 'price';
    this.countSubsidy.textContent = tools.subsidyActive ? 'ACTIVE' : `×${tools.subsidyCharges}`;
    this.countFreeze.textContent =
      tools.freezeTimer > 0 ? `${Math.ceil(tools.freezeTimer)}s` : `×${tools.freezeCharges}`;
    this.countReserve.textContent = tools.reserveActive ? 'ACTIVE' : `×${tools.reserveCharges}`;

    this.toolSubsidy.disabled = !canUse || tools.subsidyActive || tools.subsidyCharges <= 0;
    this.toolFreeze.disabled = !canUse || tools.freezeTimer > 0 || tools.freezeCharges <= 0;
    this.toolReserve.disabled = !canUse || tools.reserveActive || tools.reserveCharges <= 0;

    this.toolSubsidy.classList.toggle('active', tools.subsidyActive);
    this.toolFreeze.classList.toggle('active', tools.freezeTimer > 0);
    this.toolReserve.classList.toggle('active', tools.reserveActive);
  }

  showSummary(
    victory: boolean,
    score: number,
    correctDiagnoses: number,
    totalDiagnoses: number,
    bestStreak: number,
    roundsCleared: number
  ): void {
    this.summaryTitle.textContent = victory ? 'Bazaar Mastered!' : 'Market Instability!';
    this.summarySubtitle.textContent = victory
      ? 'Superb work, Analyst! You cleared every regional shock and kept Coffee & Bicycles in equilibrium.'
      : 'Extreme shortages and surpluses overwhelmed the bazaar. Reset the stalls and try again!';
    this.sumScore.textContent = String(Math.round(score));
    const acc = totalDiagnoses > 0 ? Math.round((correctDiagnoses / totalDiagnoses) * 100) : 100;
    this.sumAccuracy.textContent = `${acc}%`;
    this.sumStreak.textContent = String(bestStreak);
    this.sumRounds.textContent = String(roundsCleared);
  }
}

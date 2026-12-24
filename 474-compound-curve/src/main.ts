import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CreditPayMode, FinanceState, LifeEventCard, MilestoneDef, SavedRecords, ScreenState } from './types';
import {
  MILESTONES,
  TOTAL_QUARTERS,
  createInitialFinanceState,
  formatCurrency,
  getNetWorth,
  getPortfolioExpectedAPR,
  stepQuarter,
} from './finance';
import { pickEventForQuarter } from './events';
import { CanvasView, SpriteAssets, drawBadgeIcon, drawEventIcon, loadAllAssets } from './canvasView';

const DEFAULT_RECORDS: SavedRecords = {
  bestNetWorth: 0,
  bestCreditScore: 650,
  runsCompleted: 0,
  totalBadgesUnlocked: [],
};

class CompoundCurveApp {
  private screen: ScreenState = 'title';
  private finance: FinanceState = createInitialFinanceState();
  private records: SavedRecords = { ...DEFAULT_RECORDS };
  private activeEvent: LifeEventCard | null = null;
  private autoRun = false;
  private autoTimer = 0;
  private paused = false;
  private toastTimer = 0;
  private lastRafTime = 0;
  private audioUnlocked = false;

  private audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.65,
    muteStorageKey: 'compound_curve_muted',
  });

  private assets: SpriteAssets = {
    backdrop: null,
    protagonist: null,
    badges: null,
    events: null,
    loaded: false,
  };
  private view: CanvasView;

  // DOM Elements
  private elUiRoot = document.getElementById('ui-root')!;
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elTitleBest = document.getElementById('title-best')!;
  private elSpacer = document.getElementById('canvas-spacer')!;
  private elHudAge = document.getElementById('hud-age')!;
  private elHudNetWorth = document.getElementById('hud-networth')!;
  private elHudEFund = document.getElementById('hud-efund')!;
  private elHudIndex = document.getElementById('hud-index')!;
  private elHudDebt = document.getElementById('hud-debt')!;
  private elCfIncome = document.getElementById('cf-income')!;
  private elCfEssentials = document.getElementById('cf-essentials')!;
  private elSurplus = document.getElementById('lbl-surplus')!;
  private elSliderEF = document.getElementById('slider-efund') as HTMLInputElement;
  private elSliderInv = document.getElementById('slider-invest') as HTMLInputElement;
  private elSliderLife = document.getElementById('slider-life') as HTMLInputElement;
  private elValEF = document.getElementById('val-efund-mo')!;
  private elValInv = document.getElementById('val-invest-mo')!;
  private elValLife = document.getElementById('val-life-mo')!;
  private elTagInvRate = document.getElementById('tag-inv-rate')!;
  private elLblApr = document.getElementById('lbl-apr')!;
  private elCcHint = document.getElementById('cc-hint')!;
  private elQuarterNote = document.getElementById('quarter-note')!;
  private elBtnStart = document.getElementById('btn-start')!;
  private elBtnAdvance = document.getElementById('btn-advance')!;
  private elBtnAuto = document.getElementById('btn-auto')!;
  private elBtnMute = document.getElementById('btn-mute')!;
  private elBtnRestart = document.getElementById('btn-restart')!;
  private elBadgeStrip = document.getElementById('badge-strip')!;

  // Modals & Toast
  private elDecisionModal = document.getElementById('decision-modal')!;
  private elModalCat = document.getElementById('modal-cat')!;
  private elModalTitle = document.getElementById('modal-title')!;
  private elModalDesc = document.getElementById('modal-desc')!;
  private elModalChoices = document.getElementById('modal-choices')!;
  private elModalIconCanvas = document.getElementById('modal-icon-canvas') as HTMLCanvasElement;

  private elToast = document.getElementById('milestone-toast')!;
  private elToastTitle = document.getElementById('toast-title')!;
  private elToastSub = document.getElementById('toast-sub')!;
  private elToastCanvas = document.getElementById('toast-badge-canvas') as HTMLCanvasElement;

  private elSummaryModal = document.getElementById('summary-modal')!;
  private elSummaryBadgeCanvas = document.getElementById('summary-badge-canvas') as HTMLCanvasElement;
  private elSummaryTier = document.getElementById('summary-tier')!;
  private elSummaryHeadline = document.getElementById('summary-headline')!;
  private elSumNetWorth = document.getElementById('sum-networth')!;
  private elSumCompound = document.getElementById('sum-compound')!;
  private elSumCredit = document.getElementById('sum-credit')!;
  private elSumDebtInt = document.getElementById('sum-debt-int')!;
  private elSumInsight = document.getElementById('sum-insight')!;
  private elSumBadges = document.getElementById('sum-badges')!;
  private elBtnPlayAgain = document.getElementById('btn-play-again')!;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.view = new CanvasView(canvas, this.assets);

    this.bindEvents();
    this.registerWindowHandle();
    this.syncUI();
    this.initAsync();

    this.lastRafTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private async initAsync(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }

    const [loadedAssets, savedRec] = await Promise.all([
      loadAllAssets(),
      loadState<SavedRecords>('lifetime_records', DEFAULT_RECORDS),
      this.audio.load({
        bgm: 'assets/audio/bgm_warm_fintech.mp3',
        click: 'assets/audio/sfx_click.wav',
        advance: 'assets/audio/sfx_advance.wav',
        coin: 'assets/audio/sfx_coin.wav',
        badge: 'assets/audio/sfx_badge.wav',
        alert: 'assets/audio/sfx_alert.wav',
        debt: 'assets/audio/sfx_debt.wav',
        victory: 'assets/audio/sfx_victory.wav',
      }),
    ]);

    this.assets = loadedAssets;
    this.view.setAssets(loadedAssets);

    if (savedRec && typeof savedRec === 'object') {
      this.records = {
        ...DEFAULT_RECORDS,
        ...savedRec,
        bestNetWorth: Number.isFinite(savedRec.bestNetWorth) ? savedRec.bestNetWorth : 0,
        bestCreditScore: Number.isFinite(savedRec.bestCreditScore) ? savedRec.bestCreditScore : 650,
        runsCompleted: Number.isFinite(savedRec.runsCompleted) ? savedRec.runsCompleted : 0,
        totalBadgesUnlocked: Array.isArray(savedRec.totalBadgesUnlocked)
          ? savedRec.totalBadgesUnlocked
          : [],
      };
    }

    registerAutoSave(() => ({ lifetime_records: this.records }), { intervalMs: 15000 });
    this.updateTitleBest();
    this.updateMuteButton();
  }

  private unlockAudioOnce(): void {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
  }

  private updateTitleBest(): void {
    if (this.records.runsCompleted > 0 || this.records.bestNetWorth > 0) {
      this.elTitleBest.textContent = `Best Age 45 Net Worth: ${formatCurrency(this.records.bestNetWorth)} · Best Credit: ${this.records.bestCreditScore}`;
    } else {
      this.elTitleBest.textContent = 'Tip: Build a $1k emergency fund early & pay cards in full!';
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.view.handleResize());

    this.elBtnStart.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.audio.playSfx('click');
      this.startNewRun();
    });

    this.elBtnPlayAgain.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.audio.playSfx('click');
      this.startNewRun();
    });

    this.elBtnRestart.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.audio.playSfx('click');
      this.startNewRun();
    });

    this.elBtnMute.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.audio.toggleMute();
      this.updateMuteButton();
      if (!this.audio.isMuted()) {
        this.audio.playSfx('click');
      }
    });

    this.elBtnAdvance.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.advanceOneQuarter();
    });

    this.elBtnAuto.addEventListener('click', () => {
      this.unlockAudioOnce();
      this.audio.playSfx('click');
      this.setAutoRun(!this.autoRun);
    });

    // Cash-flow sliders
    this.elSliderEF.addEventListener('input', () => {
      this.finance.allocEmergency = Number(this.elSliderEF.value);
      this.syncUI();
    });
    this.elSliderInv.addEventListener('input', () => {
      this.finance.allocInvest = Number(this.elSliderInv.value);
      this.syncUI();
    });
    this.elSliderLife.addEventListener('input', () => {
      this.finance.allocLifestyle = Number(this.elSliderLife.value);
      this.syncUI();
    });

    // Credit card payoff strategy buttons
    document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.unlockAudioOnce();
        this.audio.playSfx('click');
        const mode = btn.dataset.mode as CreditPayMode;
        if (mode) {
          this.finance.creditPayMode = mode;
          this.syncUI();
        }
      });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.unlockAudioOnce();
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.unlockAudioOnce();
        this.startNewRun();
        return;
      }
      if (this.screen === 'playing') {
        if (this.activeEvent) {
          if (e.key === '1' || e.key === '2' || e.key === '3') {
            this.chooseEventOption(Number(e.key) - 1);
          }
          return;
        }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.unlockAudioOnce();
          this.advanceOneQuarter();
        }
      }
    });
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.elBtnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  private setAutoRun(enabled: boolean): void {
    this.autoRun = enabled;
    this.autoTimer = 0;
    this.elBtnAuto.classList.toggle('running', enabled);
    this.elBtnAuto.textContent = enabled ? '⏸ Pause' : '▶ Auto';
  }

  public startNewRun(): void {
    this.finance = createInitialFinanceState(4742026 + Math.floor(Math.random() * 10000));
    this.activeEvent = null;
    this.setAutoRun(false);
    this.screen = 'playing';
    this.elUiRoot.classList.remove('title-mode');
    this.elTitleOverlay.classList.add('hidden');
    this.elDecisionModal.classList.add('hidden');
    this.elSummaryModal.classList.add('hidden');
    this.syncUI();
  }

  public advanceOneQuarter(): void {
    if (this.screen !== 'playing' || this.activeEvent) return;

    const result = stepQuarter(this.finance);

    // Audio feedback for the quarter
    if (result.newlyUnlocked.length > 0) {
      this.audio.playSfx('badge');
      this.view.spawnCelebration();
      this.showMilestoneToast(result.newlyUnlocked[0]);
    } else if (this.finance.lastQuarterDebtInterest > 25) {
      this.audio.playSfx('debt', { jitter: 0.04 });
    } else if (this.finance.lastQuarterCompoundDelta >= 250) {
      this.audio.playSfx('coin', { jitter: 0.05 });
    } else {
      this.audio.playSfx('advance', { jitter: 0.04 });
    }

    // Check for Age 45 completion
    if (this.finance.quarter >= TOTAL_QUARTERS) {
      this.finishRun();
      return;
    }

    // Check for quarterly life event / decision
    const ev = pickEventForQuarter(this.finance);
    if (ev) {
      this.setAutoRun(false);
      this.openEventModal(ev);
    }

    this.syncUI();
  }

  private openEventModal(ev: LifeEventCard): void {
    this.activeEvent = ev;
    this.elModalCat.textContent = ev.category;
    this.elModalCat.classList.toggle('urgent', Boolean(ev.urgent));
    this.elModalTitle.textContent = ev.title;
    this.elModalDesc.textContent = ev.description;
    drawEventIcon(this.elModalIconCanvas, this.assets, ev.iconIndex);

    this.elModalChoices.innerHTML = '';
    ev.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.disabled = Boolean(choice.disabled);

      const tagClass =
        choice.tagStyle === 'good' ? 'good' : choice.tagStyle === 'warn' ? 'warn' : '';
      const subText = choice.disabled && choice.disabledReason
        ? `${choice.disabledReason} — ${choice.description}`
        : choice.description;

      btn.innerHTML = `
        <div class="choice-title">
          <span>${idx + 1}. ${choice.label}</span>
          <span class="choice-tag mono ${tagClass}">${choice.tag}</span>
        </div>
        <div class="choice-sub">${subText}</div>
      `;
      btn.addEventListener('click', () => {
        this.unlockAudioOnce();
        this.chooseEventOption(idx);
      });
      this.elModalChoices.appendChild(btn);
    });

    this.elDecisionModal.classList.remove('hidden');
    if (ev.urgent) {
      this.audio.playSfx('alert');
    } else {
      this.audio.playSfx('click');
    }
  }

  public chooseEventOption(index: number): void {
    if (!this.activeEvent) return;
    const choice = this.activeEvent.choices[index];
    if (!choice || choice.disabled) return;

    const note = choice.apply(this.finance);
    this.finance.lastQuarterNote = note;
    this.activeEvent = null;
    this.elDecisionModal.classList.add('hidden');
    this.audio.playSfx('click');
    this.syncUI();
  }

  private showMilestoneToast(m: MilestoneDef): void {
    this.elToastTitle.textContent = m.title;
    this.elToastSub.textContent = m.subtitle;
    drawBadgeIcon(this.elToastCanvas, this.assets, m.badgeIndex);
    this.elToast.classList.add('show');
    this.toastTimer = 4.2;
  }

  private finishRun(): void {
    this.setAutoRun(false);
    this.screen = 'gameover';
    this.audio.playSfx('victory');
    this.view.spawnCelebration();

    const nw = getNetWorth(this.finance);
    const score = this.finance.creditScore;

    // Persist lifetime bests
    this.records.runsCompleted += 1;
    this.records.bestNetWorth = Math.max(this.records.bestNetWorth, nw);
    this.records.bestCreditScore = Math.max(this.records.bestCreditScore, score);
    for (const id of this.finance.unlockedMilestones) {
      if (!this.records.totalBadgesUnlocked.includes(id)) {
        this.records.totalBadgesUnlocked.push(id);
      }
    }
    saveState('lifetime_records', this.records).catch(() => {});

    // Populate summary modal
    let headline = 'Building Momentum';
    let tier = 'Age 45 Trajectory Report';
    let badgeIdx = 1;
    if (nw >= 400000) {
      headline = 'Retirement Ready Champion!';
      tier = 'GOLD TIER · FINANCIAL FREEDOM';
      badgeIdx = 3;
    } else if (nw >= 200000) {
      headline = 'Strong Wealth Builder!';
      tier = 'SILVER TIER · ON TRACK';
      badgeIdx = 2;
    } else if (nw < 25000) {
      headline = 'Caught in the APR Snowball';
      tier = 'LESSON LEARNED · TRY AGAIN';
      badgeIdx = 0;
    }

    drawBadgeIcon(this.elSummaryBadgeCanvas, this.assets, badgeIdx);
    this.elSummaryTier.textContent = tier;
    this.elSummaryHeadline.textContent = headline;
    this.elSumNetWorth.textContent = formatCurrency(nw);
    this.elSumCompound.textContent = `+${formatCurrency(Math.max(0, this.finance.compoundEarned))}`;
    this.elSumCredit.textContent = `${score}`;
    this.elSumDebtInt.textContent = formatCurrency(this.finance.debtInterestPaid);

    const compoundShare =
      nw > 0 ? Math.min(99, Math.round((Math.max(0, this.finance.compoundEarned) / Math.max(1, nw)) * 100)) : 0;

    if (this.finance.debtInterestPaid > 2500) {
      this.elSumInsight.textContent = `High-APR debt cost you ${formatCurrency(this.finance.debtInterestPaid)} in interest over 27 years! Next run, keep a $1,000+ emergency fund for car breakdowns and switch credit cards to Full Payoff so compound interest works strictly in your favor.`;
    } else {
      this.elSumInsight.textContent = `Compound growth generated ${compoundShare}% of your Age 45 net worth (${formatCurrency(this.finance.compoundEarned)} earned on ${formatCurrency(this.finance.principalContributed)} contributed)! Early automated index investing bent your curve dramatically upward.`;
    }

    this.elSumBadges.innerHTML = '';
    for (const id of this.finance.unlockedMilestones) {
      const def = MILESTONES.find((m) => m.id === id);
      if (def) {
        const el = document.createElement('span');
        el.className = 'mini-badge';
        el.textContent = `★ ${def.title}`;
        this.elSumBadges.appendChild(el);
      }
    }
    if (this.finance.unlockedMilestones.length === 0) {
      const el = document.createElement('span');
      el.className = 'mini-badge';
      el.textContent = 'Keep building your $1k Emergency Fund to unlock badges!';
      this.elSumBadges.appendChild(el);
    }

    this.elSummaryModal.classList.remove('hidden');
    this.syncUI();
  }

  private syncUI(): void {
    const f = this.finance;
    const nw = getNetWorth(f);

    this.elHudAge.textContent = `${f.age.toFixed(1)} / 45`;
    this.elHudNetWorth.textContent = formatCurrency(nw);
    this.elHudEFund.textContent = formatCurrency(f.emergencyFund);
    this.elHudIndex.textContent = formatCurrency(f.indexFund);
    this.elHudDebt.textContent = formatCurrency(f.creditCardDebt + f.loanDebt);

    const insMonthly = (f.hasComprehensiveAuto ? 65 : 0) + (f.hasHealthShield ? 45 : 0);
    const fixedMonthly = f.monthlyEssentials + insMonthly + (f.loanDebt > 0 ? f.loanMonthlyPayment : 0);
    const minCcMo = f.creditCardDebt > 0 ? Math.min(f.creditCardDebt, Math.max(35, Math.round(f.creditCardDebt * 0.02))) : 0;
    const plannedOut = fixedMonthly + f.allocEmergency + f.allocInvest + f.allocLifestyle + minCcMo;
    const surplus = Math.round(f.monthlyIncome - plannedOut);

    this.elCfIncome.textContent = formatCurrency(f.monthlyIncome);
    this.elCfEssentials.textContent = formatCurrency(fixedMonthly);
    this.elSurplus.textContent = `${surplus >= 0 ? '+' : ''}${formatCurrency(surplus)}/mo`;
    this.elSurplus.classList.toggle('neg', surplus < 0);

    // Adjust slider maxes gracefully as income grows
    const maxSlider = Math.max(1500, Math.round((f.monthlyIncome * 0.75) / 50) * 50);
    this.elSliderEF.max = String(maxSlider);
    this.elSliderInv.max = String(maxSlider);
    this.elSliderLife.max = String(maxSlider);

    this.elSliderEF.value = String(f.allocEmergency);
    this.elSliderInv.value = String(f.allocInvest);
    this.elSliderLife.value = String(f.allocLifestyle);

    this.elValEF.textContent = `${formatCurrency(f.allocEmergency)}/mo`;
    this.elValInv.textContent = `${formatCurrency(f.allocInvest)}/mo`;
    this.elValLife.textContent = `${formatCurrency(f.allocLifestyle)}/mo`;

    const expectedApr = (getPortfolioExpectedAPR(f.portfolioStyle) * 100).toFixed(1);
    this.elTagInvRate.textContent = `~${expectedApr}% APY`;
    this.elLblApr.textContent = `${(f.creditCardAPR * 100).toFixed(2)}% APR`;

    document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === f.creditPayMode);
    });

    if (f.creditPayMode === 'minimum') {
      this.elCcHint.textContent =
        'Warning: Paying only the 2% minimum lets 24.99% APR compound monthly and snowball debt!';
    } else if (f.creditPayMode === 'extra') {
      this.elCcHint.textContent =
        'Extra Paydown adds +$250/mo above minimum to shrink credit card balances faster.';
    } else {
      this.elCcHint.textContent =
        'Full Payoff clears your credit card balance whenever cash flow allows—$0 APR trap!';
    }

    this.elQuarterNote.textContent = f.lastQuarterNote;

    // Update unlocked gold badge strip
    this.elBadgeStrip.innerHTML = '';
    for (const id of f.unlockedMilestones) {
      const def = MILESTONES.find((m) => m.id === id);
      if (def) {
        const chip = document.createElement('span');
        chip.className = 'mini-badge';
        chip.textContent = `★ ${def.title}`;
        this.elBadgeStrip.appendChild(chip);
      }
    }
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    this.view.update(dt, this.finance);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.elToast.classList.remove('show');
      }
    }

    if (this.screen === 'playing' && this.autoRun && !this.activeEvent) {
      this.autoTimer += dt;
      if (this.autoTimer >= 0.45) {
        this.autoTimer = 0;
        this.advanceOneQuarter();
      }
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;

    this.stepSimulation(dt);
    this.view.render(this.screen, this.finance, this.elSpacer);

    requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        const nw = getNetWorth(app.finance);
        const stage =
          app.finance.age >= 42 ? 3 : app.finance.age >= 33 ? 2 : app.finance.age >= 24 ? 1 : 0;
        return {
          screen: app.screen,
          score: nw,
          lives: 1,
          age: app.finance.age,
          quarter: app.finance.quarter,
          netWorth: nw,
          creditScore: app.finance.creditScore,
          creditCardDebt: Math.round(app.finance.creditCardDebt),
          emergencyFund: Math.round(app.finance.emergencyFund),
          indexFund: Math.round(app.finance.indexFund),
          activeEventId: app.activeEvent ? app.activeEvent.id : null,
          player: { age: app.finance.age, stage },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.stepSimulation(dt);
        }
        app.view.render(app.screen, app.finance, app.elSpacer);
      },
      pause() {
        app.paused = true;
      },
      resume() {
        app.paused = false;
      },
      advanceQuarter() {
        app.advanceOneQuarter();
      },
      chooseOption(index: number) {
        app.chooseEventOption(index);
      },
    };
  }
}

new CompoundCurveApp();

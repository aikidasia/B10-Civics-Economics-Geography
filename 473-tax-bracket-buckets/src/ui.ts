import {
  MAX_INCOME,
  SCENARIOS,
  calculateProgressiveTax,
  calculateSalesTaxComparison,
  formatCurrency,
  formatPercent,
  getScenarioById,
} from './taxModel';
import type { RaiseComparison, ScenarioId } from './types';

export interface LabUICallbacks {
  onStart: () => void;
  onSelectScenario: (id: ScenarioId) => void;
  onSliderIncome: (income: number) => void;
  onPourStart: () => void;
  onPourEnd: () => void;
  onGiveRaise: (delta: number) => void;
  onReset: () => void;
  onToggleGrant: () => void;
  onToggleMute: () => void;
  onToggleSalesModal: (open: boolean) => void;
  onSalesRateChange: (ratePct: number) => void;
  onToggleExemptEssentials: () => void;
}

export class LabUI {
  private cb: LabUICallbacks;

  private titleOverlay: HTMLElement;
  private uiRoot: HTMLElement;
  private startBtn: HTMLButtonElement;

  private scenarioTabsEl: HTMLElement;
  private scoreEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private salesTaxBtn: HTMLButtonElement;

  private objectiveBar: HTMLElement;
  private objectiveText: HTMLElement;
  private nextScenarioBtn: HTMLButtonElement;

  private mythToast: HTMLElement;
  private mythMsg: HTMLElement;
  private mythTimeout: number | null = null;

  private valIncome: HTMLElement;
  private valTax: HTMLElement;
  private valTakehome: HTMLElement;
  private valMarginal: HTMLElement;
  private valEffective: HTMLElement;

  private pourBtn: HTMLButtonElement;
  private incomeSlider: HTMLInputElement;
  private sliderReadout: HTMLElement;
  private raise5kBtn: HTMLButtonElement;
  private raise10kBtn: HTMLButtonElement;
  private minus5kBtn: HTMLButtonElement;
  private grantBtn: HTMLButtonElement;
  private resetBtn: HTMLButtonElement;

  private salesModal: HTMLElement;
  private closeSalesBtn: HTMLButtonElement;
  private salesRateSlider: HTMLInputElement;
  private salesRateLabel: HTMLElement;
  private exemptBtn: HTMLButtonElement;
  private hhASpend: HTMLElement;
  private hhASalesPct: HTMLElement;
  private hhASalesBar: HTMLElement;
  private hhAIncPct: HTMLElement;
  private hhAIncBar: HTMLElement;
  private hhBSpend: HTMLElement;
  private hhBSalesPct: HTMLElement;
  private hhBSalesBar: HTMLElement;
  private hhBIncPct: HTMLElement;
  private hhBIncBar: HTMLElement;
  private salesTakeaway: HTMLElement;

  private tabButtons = new Map<ScenarioId, HTMLButtonElement>();
  private currentScenarioId: ScenarioId = 'first_job';

  constructor(callbacks: LabUICallbacks) {
    this.cb = callbacks;

    this.titleOverlay = this.must('title-overlay');
    this.uiRoot = this.must('ui-root');
    this.startBtn = this.must('btn-start-game') as HTMLButtonElement;

    this.scenarioTabsEl = this.must('scenario-tabs');
    this.scoreEl = this.must('hud-score');
    this.muteBtn = this.must('btn-mute') as HTMLButtonElement;
    this.salesTaxBtn = this.must('btn-sales-tax') as HTMLButtonElement;

    this.objectiveBar = this.must('objective-bar');
    this.objectiveText = this.must('objective-text');
    this.nextScenarioBtn = this.must('btn-next-scenario') as HTMLButtonElement;

    this.mythToast = this.must('myth-toast');
    this.mythMsg = this.must('myth-msg');

    this.valIncome = this.must('val-income');
    this.valTax = this.must('val-tax');
    this.valTakehome = this.must('val-takehome');
    this.valMarginal = this.must('val-marginal');
    this.valEffective = this.must('val-effective');

    this.pourBtn = this.must('btn-pour') as HTMLButtonElement;
    this.incomeSlider = this.must('income-slider') as HTMLInputElement;
    this.sliderReadout = this.must('slider-readout');
    this.raise5kBtn = this.must('btn-raise-5k') as HTMLButtonElement;
    this.raise10kBtn = this.must('btn-raise-10k') as HTMLButtonElement;
    this.minus5kBtn = this.must('btn-minus-5k') as HTMLButtonElement;
    this.grantBtn = this.must('btn-grant') as HTMLButtonElement;
    this.resetBtn = this.must('btn-reset') as HTMLButtonElement;

    this.salesModal = this.must('sales-tax-modal');
    this.closeSalesBtn = this.must('btn-close-sales') as HTMLButtonElement;
    this.salesRateSlider = this.must('sales-rate-slider') as HTMLInputElement;
    this.salesRateLabel = this.must('sales-rate-label');
    this.exemptBtn = this.must('btn-exempt-essentials') as HTMLButtonElement;
    this.hhASpend = this.must('hh-a-spend');
    this.hhASalesPct = this.must('hh-a-sales-pct');
    this.hhASalesBar = this.must('hh-a-sales-bar');
    this.hhAIncPct = this.must('hh-a-inc-pct');
    this.hhAIncBar = this.must('hh-a-inc-bar');
    this.hhBSpend = this.must('hh-b-spend');
    this.hhBSalesPct = this.must('hh-b-sales-pct');
    this.hhBSalesBar = this.must('hh-b-sales-bar');
    this.hhBIncPct = this.must('hh-b-inc-pct');
    this.hhBIncBar = this.must('hh-b-inc-bar');
    this.salesTakeaway = this.must('sales-takeaway');

    this.buildScenarioTabs();
    this.bindEvents();
  }

  private must(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private buildScenarioTabs(): void {
    this.scenarioTabsEl.innerHTML = '';
    for (const sc of SCENARIOS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scenario-tab';
      btn.dataset.scenario = sc.id;
      btn.innerHTML = `<span class="tab-check">○</span><span>${sc.shortTitle}</span>`;
      btn.addEventListener('click', () => this.cb.onSelectScenario(sc.id));
      this.scenarioTabsEl.appendChild(btn);
      this.tabButtons.set(sc.id, btn);
    }
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => this.cb.onStart());

    // Pour button: press & hold (mouse + touch via pointer events)
    const endPour = () => {
      this.pourBtn.classList.remove('pouring');
      this.cb.onPourEnd();
    };
    this.pourBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.pourBtn.classList.add('pouring');
      this.cb.onPourStart();
    });
    this.pourBtn.addEventListener('pointerup', endPour);
    this.pourBtn.addEventListener('pointerleave', endPour);
    this.pourBtn.addEventListener('pointercancel', endPour);

    this.incomeSlider.addEventListener('input', () => {
      this.cb.onSliderIncome(Number(this.incomeSlider.value));
    });

    this.raise5kBtn.addEventListener('click', () => this.cb.onGiveRaise(5_000));
    this.raise10kBtn.addEventListener('click', () => this.cb.onGiveRaise(10_000));
    this.minus5kBtn.addEventListener('click', () => this.cb.onGiveRaise(-5_000));
    this.grantBtn.addEventListener('click', () => this.cb.onToggleGrant());
    this.resetBtn.addEventListener('click', () => this.cb.onReset());

    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.salesTaxBtn.addEventListener('click', () => this.cb.onToggleSalesModal(true));
    this.closeSalesBtn.addEventListener('click', () => this.cb.onToggleSalesModal(false));

    this.salesRateSlider.addEventListener('input', () => {
      this.cb.onSalesRateChange(Number(this.salesRateSlider.value));
    });
    this.exemptBtn.addEventListener('click', () => this.cb.onToggleExemptEssentials());

    this.nextScenarioBtn.addEventListener('click', () => {
      const idx = SCENARIOS.findIndex((s) => s.id === this.currentScenarioId);
      const next = SCENARIOS[(idx + 1) % SCENARIOS.length];
      this.cb.onSelectScenario(next.id);
    });
  }

  public setStartReady(ready: boolean): void {
    this.startBtn.disabled = !ready;
    this.startBtn.textContent = ready ? 'Enter Lab' : 'Loading Lab...';
  }

  public showPlaying(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  public setPouringVisual(pouring: boolean): void {
    this.pourBtn.classList.toggle('pouring', pouring);
    this.pourBtn.textContent = pouring ? 'Pouring...' : 'Hold to Pour';
  }

  public updateMute(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  }

  public updateHUD(params: {
    income: number;
    safetyGrantActive: boolean;
    score: number;
    scenarioId: ScenarioId;
    completedScenarios: ScenarioId[];
  }): void {
    const { income, safetyGrantActive, score, scenarioId, completedScenarios } = params;
    this.currentScenarioId = scenarioId;
    const calc = calculateProgressiveTax(income, safetyGrantActive);

    this.scoreEl.textContent = score.toLocaleString('en-US');

    this.valIncome.textContent = formatCurrency(calc.income);
    this.valTax.textContent = formatCurrency(calc.totalTax);
    this.valTakehome.textContent = formatCurrency(calc.takeHomePay);
    this.valMarginal.textContent = `${Math.round(calc.marginalRate * 100)}%`;
    this.valEffective.textContent = formatPercent(calc.effectiveRate, 1);

    this.incomeSlider.value = String(Math.round(calc.income));
    this.sliderReadout.textContent = `${formatCurrency(calc.income)} / ${formatCurrency(MAX_INCOME)}`;

    this.grantBtn.textContent = safetyGrantActive ? 'Safety Grant: ON' : 'Safety Grant: OFF';
    this.grantBtn.classList.toggle('grant-on', safetyGrantActive);

    // Update scenario tabs
    for (const sc of SCENARIOS) {
      const btn = this.tabButtons.get(sc.id);
      if (!btn) continue;
      const isDone = completedScenarios.includes(sc.id);
      btn.classList.toggle('active', sc.id === scenarioId);
      btn.classList.toggle('completed', isDone);
      const checkEl = btn.querySelector('.tab-check');
      if (checkEl) checkEl.textContent = isDone ? '✓' : '○';
    }

    // Update objective bar
    const scDef = getScenarioById(scenarioId);
    const isCompleted = completedScenarios.includes(scenarioId);
    this.objectiveBar.classList.toggle('success', isCompleted);
    if (isCompleted) {
      this.objectiveText.innerHTML = `<strong>BALANCED!</strong> ${scDef.successText}`;
      const hasNext = scenarioId !== 'freeplay';
      this.nextScenarioBtn.classList.toggle('hidden', !hasNext);
    } else {
      this.objectiveText.innerHTML = `<strong>${scDef.title}:</strong> ${scDef.goalText}`;
      this.nextScenarioBtn.classList.add('hidden');
    }
  }

  public showMythBuster(comparison: RaiseComparison): void {
    if (!comparison.message) return;
    this.mythMsg.textContent = comparison.message;
    this.mythToast.classList.remove('hidden');
    if (this.mythTimeout !== null) {
      window.clearTimeout(this.mythTimeout);
    }
    this.mythTimeout = window.setTimeout(() => {
      this.mythToast.classList.add('hidden');
      this.mythTimeout = null;
    }, 6500);
  }

  public hideMythBuster(): void {
    this.mythToast.classList.add('hidden');
    if (this.mythTimeout !== null) {
      window.clearTimeout(this.mythTimeout);
      this.mythTimeout = null;
    }
  }

  public updateSalesTaxModal(open: boolean, ratePct: number, essentialsExempt: boolean): void {
    this.salesModal.classList.toggle('hidden', !open);
    this.salesRateSlider.value = String(ratePct);
    this.salesRateLabel.textContent = `${ratePct.toFixed(1)}%`;
    this.exemptBtn.textContent = essentialsExempt
      ? 'Essentials Exemption: ON'
      : 'Essentials Exemption: OFF';
    this.exemptBtn.classList.toggle('grant-on', essentialsExempt);

    const [hhA, hhB] = calculateSalesTaxComparison(ratePct, essentialsExempt);

    this.hhASpend.textContent = `Taxable essentials: ${formatCurrency(hhA.taxableSpending)} (${Math.round(hhA.spendingShare * 100)}% of income)`;
    this.hhASalesPct.textContent = `${formatPercent(hhA.salesEffectiveRate, 1)} (${formatCurrency(hhA.salesTaxPaid)})`;
    this.hhASalesBar.style.width = `${Math.min(100, (hhA.salesEffectiveRate / 0.12) * 100)}%`;
    this.hhAIncPct.textContent = `${formatPercent(hhA.incomeEffectiveRate, 1)} (${formatCurrency(hhA.incomeTaxPaid)})`;
    this.hhAIncBar.style.width = `${Math.min(100, (hhA.incomeEffectiveRate / 0.25) * 100)}%`;

    this.hhBSpend.textContent = `Taxable essentials: ${formatCurrency(hhB.taxableSpending)} (${Math.round(hhB.spendingShare * 100)}% of income)`;
    this.hhBSalesPct.textContent = `${formatPercent(hhB.salesEffectiveRate, 1)} (${formatCurrency(hhB.salesTaxPaid)})`;
    this.hhBSalesBar.style.width = `${Math.min(100, (hhB.salesEffectiveRate / 0.12) * 100)}%`;
    this.hhBIncPct.textContent = `${formatPercent(hhB.incomeEffectiveRate, 1)} (${formatCurrency(hhB.incomeTaxPaid)})`;
    this.hhBIncBar.style.width = `${Math.min(100, (hhB.incomeEffectiveRate / 0.25) * 100)}%`;

    const ratio = hhB.salesEffectiveRate > 0 ? hhA.salesEffectiveRate / hhB.salesEffectiveRate : 1;
    const isRelieved = hhA.salesEffectiveRate < 0.035;
    this.salesTakeaway.classList.toggle('balanced', isRelieved);

    if (ratePct === 0) {
      this.salesTakeaway.textContent =
        'With 0% sales tax, there is no regressive sales tax pinch—compare how the progressive income tax scales smoothly with ability to pay.';
    } else if (isRelieved) {
      this.salesTakeaway.textContent = `Balanced! Household A's sales tax burden dropped to ${formatPercent(hhA.salesEffectiveRate, 1)} of income, cushioning lower-income families against regressive flat-rate taxes.`;
    } else {
      this.salesTakeaway.textContent = `At ${ratePct.toFixed(1)}% flat sales tax, Household A pays ${ratio.toFixed(1)}× the share of income (${formatPercent(hhA.salesEffectiveRate, 1)}) compared to Household B (${formatPercent(hhB.salesEffectiveRate, 1)})—a classic regressive tax! Toggle Essentials Exemption or lower the rate below 3.5% burden.`;
    }
  }
}

import {
  DEPARTMENTS,
  POLICIES,
  computeMetrics,
} from '../simulation';
import {
  BudgetMetrics,
  DepartmentId,
  PolicyId,
  SimState,
} from '../types';

export interface HudCallbacks {
  onStartGame: () => void;
  onChangeTax: (kind: 'property' | 'sales', value: number) => void;
  onChangeAllocation: (dept: DepartmentId, value: number) => void;
  onTogglePolicy: (policyId: PolicyId) => void;
  onLockBudget: () => void;
  onEmergencyChoice: (choice: 'reserves' | 'bond' | 'cuts') => void;
  onContinueFromReport: () => void;
  onContinueEndless: () => void;
  onRestart: () => void;
  onToggleMute: () => boolean;
  onSelectDept: (dept: DepartmentId | null) => void;
}

export class HudController {
  private cb: HudCallbacks;
  private activeTab: 'budget' | 'policies' = 'budget';
  private onboardingDismissed = false;
  private mobileCollapsed = false;
  private controlsMounted = false;

  // Cached DOM references
  private topBar = document.getElementById('top-bar')!;
  private playLayout = document.getElementById('play-layout')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleBestRecord = document.getElementById('title-best-record')!;
  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalCard = document.getElementById('modal-card')!;

  private hudYear = document.getElementById('hud-year')!;
  private hudApproval = document.getElementById('hud-approval')!;
  private hudPop = document.getElementById('hud-pop')!;
  private hudReserves = document.getElementById('hud-reserves')!;
  private hudForecast = document.getElementById('hud-forecast')!;
  private hudForecastText = document.getElementById('hud-forecast-text')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnHelp = document.getElementById('btn-help')!;
  private btnMobileToggle = document.getElementById('mobile-ledger-toggle')!;
  private budgetPanel = document.getElementById('budget-panel')!;

  private onboardingBanner = document.getElementById('onboarding-banner')!;
  private buildingInspector = document.getElementById('building-inspector')!;
  private mayorQuote = document.getElementById('mayor-quote')!;

  private pieSvg = document.getElementById('pie-svg')!;
  private pieTotal = document.getElementById('pie-total')!;
  private sumRevenue = document.getElementById('sum-revenue')!;
  private sumSpending = document.getElementById('sum-spending')!;
  private balanceBarFill = document.getElementById('balance-bar-fill')!;
  private balanceStatusBadge = document.getElementById('balance-status-badge')!;

  private revSubtotal = document.getElementById('rev-subtotal')!;
  private spendSubtotal = document.getElementById('spend-subtotal')!;
  private revenueControls = document.getElementById('revenue-controls')!;
  private spendingControls = document.getElementById('spending-controls')!;
  private fixedCostsContainer = document.getElementById('fixed-costs-container')!;
  private policiesList = document.getElementById('policies-list')!;
  private policiesUnlockedCount = document.getElementById('policies-unlocked-count')!;

  private tabBudget = document.getElementById('tab-budget')!;
  private tabPolicies = document.getElementById('tab-policies')!;
  private panelBudgetView = document.getElementById('panel-budget-view')!;
  private panelPoliciesView = document.getElementById('panel-policies-view')!;
  private btnLockBudget = document.getElementById('btn-lock-budget') as HTMLButtonElement;

  constructor(callbacks: HudCallbacks) {
    this.cb = callbacks;
    this.bindStaticEvents();
  }

  private bindStaticEvents(): void {
    document.getElementById('btn-start-game')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onStartGame();
    });

    this.titleOverlay.addEventListener('click', () => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        this.cb.onStartGame();
      }
    });

    window.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !this.titleOverlay.classList.contains('hidden')) {
        e.preventDefault();
        this.cb.onStartGame();
      }
    });

    document.getElementById('onboarding-close')?.addEventListener('click', () => {
      this.onboardingDismissed = true;
      this.onboardingBanner.classList.add('hidden');
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.btnHelp.addEventListener('click', () => {
      this.showHelpModal();
    });

    this.btnMobileToggle.addEventListener('click', () => {
      this.mobileCollapsed = !this.mobileCollapsed;
      this.budgetPanel.classList.toggle('mobile-collapsed', this.mobileCollapsed);
      this.btnMobileToggle.textContent = this.mobileCollapsed ? 'Budget' : 'Map';
    });

    this.tabBudget.addEventListener('click', () => this.switchTab('budget'));
    this.tabPolicies.addEventListener('click', () => this.switchTab('policies'));

    this.btnLockBudget.addEventListener('click', () => {
      this.cb.onLockBudget();
    });
  }

  public setMutedIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  private switchTab(tab: 'budget' | 'policies'): void {
    this.activeTab = tab;
    this.tabBudget.classList.toggle('active', tab === 'budget');
    this.tabPolicies.classList.toggle('active', tab === 'policies');
    this.panelBudgetView.classList.toggle('hidden', tab !== 'budget');
    this.panelPoliciesView.classList.toggle('hidden', tab !== 'policies');
  }

  private mountSlidersOnce(): void {
    if (this.controlsMounted) return;
    this.controlsMounted = true;

    // 3 Revenue sources
    this.revenueControls.innerHTML = `
      <div class="control-card" id="card-prop-tax">
        <div class="control-top">
          <span class="control-name">Property Tax</span>
          <span class="control-val" id="val-prop-tax">1.4% ($19.3M)</span>
        </div>
        <input type="range" class="civic-slider" id="slider-prop-tax" min="0.5" max="3.0" step="0.1" value="1.4" aria-label="Property Tax Rate" />
        <div class="control-meta">
          <span>Steady municipal backbone</span>
          <span id="meta-prop-tax">Homeowners: Calm</span>
        </div>
      </div>
      <div class="control-card" id="card-sales-tax">
        <div class="control-top">
          <span class="control-name">Sales Tax</span>
          <span class="control-val" id="val-sales-tax">4.0% ($9.0M)</span>
        </div>
        <input type="range" class="civic-slider" id="slider-sales-tax" min="0.0" max="10.0" step="0.5" value="4.0" aria-label="Sales Tax Rate" />
        <div class="control-meta">
          <span id="meta-sales-retail">Downtown Retail: 100%</span>
          <span id="meta-sales-warn">Regressive above 5.5%</span>
        </div>
      </div>
      <div class="control-card" id="card-state-grants">
        <div class="control-top">
          <span class="control-name">State Grants</span>
          <span class="control-val" id="val-state-grants">$6.5M</span>
        </div>
        <div class="control-meta">
          <span>Bonus when Schools &amp; Libraries are healthy</span>
          <span id="meta-grants-bonus">Auto-matched</span>
        </div>
      </div>
    `;

    const propSlider = document.getElementById('slider-prop-tax') as HTMLInputElement;
    propSlider.addEventListener('input', () => {
      this.cb.onChangeTax('property', parseFloat(propSlider.value));
    });

    const salesSlider = document.getElementById('slider-sales-tax') as HTMLInputElement;
    salesSlider.addEventListener('input', () => {
      this.cb.onChangeTax('sales', parseFloat(salesSlider.value));
    });

    // 5 Spending categories
    this.spendingControls.innerHTML = DEPARTMENTS.map(
      (d) => `
      <div class="control-card" id="card-dept-${d.id}" data-dept="${d.id}">
        <div class="control-top">
          <span class="control-name">
            <span class="swatch-dot" style="background:${d.color}"></span>
            ${d.name}
            <span class="status-chip healthy" id="chip-${d.id}">Healthy</span>
          </span>
          <span class="control-val" id="val-${d.id}">$${d.baseNeed.toFixed(1)}M</span>
        </div>
        <input type="range" class="civic-slider" id="slider-${d.id}" min="1.0" max="24.0" step="0.5" value="${d.baseNeed.toFixed(1)}" aria-label="${d.name} Budget" />
        <div class="control-meta">
          <span id="need-${d.id}">Need: $${d.baseNeed.toFixed(1)}M</span>
          <span id="tip-${d.id}">${d.shortName}</span>
        </div>
      </div>
    `
    ).join('');

    for (const d of DEPARTMENTS) {
      const slider = document.getElementById(`slider-${d.id}`) as HTMLInputElement;
      slider.addEventListener('input', () => {
        this.cb.onChangeAllocation(d.id, parseFloat(slider.value));
      });
      const card = document.getElementById(`card-dept-${d.id}`);
      card?.addEventListener('click', () => {
        this.cb.onSelectDept(d.id);
      });
    }
  }

  public render(state: SimState, metrics?: BudgetMetrics): void {
    const m = metrics ?? computeMetrics(state);
    this.mountSlidersOnce();

    // Screen visibility
    const isTitle = state.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.topBar.classList.toggle('hidden', isTitle);
    this.playLayout.classList.toggle('hidden', isTitle);

    if (isTitle) {
      this.titleBestRecord.textContent =
        state.bestScore > 0 ? `Best Mayoral Score: ${state.bestScore.toLocaleString()}` : '';
      this.modalBackdrop.classList.add('hidden');
      return;
    }

    // Onboarding tip auto-hides after Year 1 or if dismissed
    this.onboardingBanner.classList.toggle('hidden', this.onboardingDismissed || state.year > 1);

    // Top Civic Bar
    this.hudYear.textContent = state.endlessMode
      ? `Year ${state.year} (Endless)`
      : `Year ${state.year} / ${state.maxYears}`;
    this.hudApproval.textContent = `${state.approval}%`;
    this.hudApproval.style.color =
      state.approval >= 65 ? '#15803d' : state.approval >= 42 ? '#b45309' : '#b91c1c';
    this.hudPop.textContent = state.population.toLocaleString();
    this.hudReserves.textContent = `${state.reserves < 0 ? '-' : ''}$${Math.abs(state.reserves).toFixed(1)}M`;
    this.hudReserves.style.color = state.reserves >= 3 ? '#15803d' : state.reserves >= 0 ? '#b45309' : '#b91c1c';

    // Winter Forecast Pill
    const isSevere = state.winterSeverity === 'severe';
    this.hudForecast.classList.toggle('severe', isSevere);
    const winterLabel =
      state.winterSeverity === 'mild'
        ? 'Winter: Mild ($0.0M)'
        : state.winterSeverity === 'moderate'
          ? `❄️ Winter Freeze (+$${m.winterSurgeCost.toFixed(1)}M)`
          : `❄️ Heavy Blizzard (+$${m.winterSurgeCost.toFixed(1)}M)`;
    this.hudForecastText.textContent = winterLabel;

    // Mayor live quote
    this.mayorQuote.textContent = this.pickMayorQuote(state, m);

    // Live SVG Pie Chart
    this.renderPieChart(state, m);

    // Zero-Deficit Balance Meter
    this.sumRevenue.textContent = `$${m.totalRevenue.toFixed(1)}M`;
    this.sumSpending.textContent = `$${m.totalSpending.toFixed(1)}M`;
    const ratioPct = Math.min(100, Math.round((m.totalSpending / Math.max(0.1, m.totalRevenue)) * 100));
    this.balanceBarFill.style.width = `${ratioPct}%`;
    this.balanceBarFill.style.background = m.isBalanced ? '#16a34a' : '#dc2626';

    if (m.isBalanced) {
      this.balanceStatusBadge.className = 'balance-status-badge ok';
      this.balanceStatusBadge.textContent =
        m.balance > 0.05
          ? `Balanced: +$${m.balance.toFixed(1)}M Surplus`
          : `Zero-Deficit Balanced ($0.0M)`;
    } else {
      this.balanceStatusBadge.className = 'balance-status-badge deficit';
      this.balanceStatusBadge.textContent = `DEFICIT: -$${Math.abs(m.balance).toFixed(1)}M (Illegal!)`;
    }

    // Revenue readouts
    this.revSubtotal.textContent = `$${m.totalRevenue.toFixed(1)}M`;
    (document.getElementById('slider-prop-tax') as HTMLInputElement).value = state.propertyTaxRate.toFixed(1);
    document.getElementById('val-prop-tax')!.textContent =
      `${state.propertyTaxRate.toFixed(1)}% ($${m.propertyTaxRevenue.toFixed(1)}M)`;
    document.getElementById('meta-prop-tax')!.textContent =
      state.propertyTaxRate >= 2.1
        ? 'Homeowners: Strained!'
        : state.propertyTaxRate <= 1.2
          ? 'Homeowners: Thrilled'
          : 'Homeowners: Steady';

    (document.getElementById('slider-sales-tax') as HTMLInputElement).value = state.salesTaxRate.toFixed(1);
    document.getElementById('val-sales-tax')!.textContent =
      `${state.salesTaxRate.toFixed(1)}% ($${m.salesTaxRevenue.toFixed(1)}M)`;
    const retailPct = Math.round(m.retailMultiplier * 100);
    document.getElementById('meta-sales-retail')!.textContent = `Downtown Retail: ${retailPct}%`;
    document.getElementById('meta-sales-warn')!.textContent =
      state.salesTaxRate >= 6.0 ? 'Cooling retail & hurting families!' : 'Balanced retail rate';

    document.getElementById('val-state-grants')!.textContent = `$${m.stateGrantsRevenue.toFixed(1)}M`;

    // Spending readouts
    this.spendSubtotal.textContent = `$${m.totalSpending.toFixed(1)}M`;
    for (const d of DEPARTMENTS) {
      const val = state.allocations[d.id];
      const need = m.departmentNeeds[d.id];
      const health = m.departmentHealth[d.id];
      const slider = document.getElementById(`slider-${d.id}`) as HTMLInputElement;
      const maxSlider = Math.max(20, Math.ceil(need * 1.9));
      slider.max = String(maxSlider);
      slider.value = val.toFixed(1);

      document.getElementById(`val-${d.id}`)!.textContent = `$${val.toFixed(1)}M`;
      document.getElementById(`need-${d.id}`)!.textContent = `Target: $${need.toFixed(1)}M`;

      const chip = document.getElementById(`chip-${d.id}`)!;
      chip.className = `status-chip ${health}`;
      chip.textContent = health === 'healthy' ? 'Healthy' : health === 'strained' ? 'Strained' : 'Critical';

      const tip = document.getElementById(`tip-${d.id}`)!;
      if (d.id === 'waterPipes') {
        tip.textContent =
          m.waterBurstRisk >= 35 ? `⚠️ ${m.waterBurstRisk}% Burst Risk!` : 'Mains secure';
      } else {
        tip.textContent = `${Math.round(m.departmentRatios[d.id] * 100)}% funded`;
      }

      const card = document.getElementById(`card-dept-${d.id}`)!;
      card.classList.toggle('highlighted', state.selectedDept === d.id);
    }

    // Mandatory fixed costs (Winter surge, Bond debt, Policy upkeep)
    const fixedItems: string[] = [];
    if (m.winterSurgeCost > 0) {
      fixedItems.push(
        `<div class="fixed-cost-note"><span>❄️ Winter Heating &amp; Roads</span><strong>$${m.winterSurgeCost.toFixed(1)}M</strong></div>`
      );
    }
    if (m.debtServiceCost > 0) {
      fixedItems.push(
        `<div class="fixed-cost-note"><span>🏛️ Emergency Bond (${state.debtYearsRemaining}y left)</span><strong>$${m.debtServiceCost.toFixed(1)}M</strong></div>`
      );
    }
    if (m.policyUpkeepCost > 0) {
      fixedItems.push(
        `<div class="fixed-cost-note"><span>📜 Active Council Policies</span><strong>$${m.policyUpkeepCost.toFixed(1)}M</strong></div>`
      );
    }
    this.fixedCostsContainer.innerHTML = fixedItems.join('');

    // Policies tab
    this.renderPolicies(state);

    // Building Inspector card on left side when a building is clicked
    this.renderBuildingInspector(state, m);

    // Lock Budget Button
    if (m.isBalanced) {
      this.btnLockBudget.disabled = false;
      this.btnLockBudget.textContent = `Lock Year ${state.year} Budget`;
    } else {
      this.btnLockBudget.disabled = true;
      this.btnLockBudget.textContent = `Cut $${Math.abs(m.balance).toFixed(1)}M or Raise Tax to Balance`;
    }

    // Active Modal Screens
    if (state.screen === 'year_report' && state.lastReport) {
      this.showYearReportModal(state);
    } else if (state.screen === 'emergency' && state.pendingEmergency) {
      this.showEmergencyModal(state);
    } else if (state.screen === 'gameover') {
      this.showGameOverModal(state, false);
    } else if (state.screen === 'victory') {
      this.showGameOverModal(state, true);
    } else {
      this.modalBackdrop.classList.add('hidden');
    }
  }

  private renderPieChart(state: SimState, m: BudgetMetrics): void {
    const total = Math.max(0.1, m.departmentSpending);
    this.pieTotal.textContent = `$${m.totalSpending.toFixed(0)}M`;

    const r = 36;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const circles: string[] = [];

    for (const d of DEPARTMENTS) {
      const val = state.allocations[d.id];
      const frac = val / total;
      const dash = frac * circ;
      circles.push(
        `<circle cx="50" cy="50" r="${r}" fill="transparent" stroke="${d.color}" stroke-width="20" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`
      );
      offset += dash;
    }

    this.pieSvg.innerHTML =
      `<circle cx="50" cy="50" r="${r}" fill="transparent" stroke="#e2e8f0" stroke-width="20" />` +
      circles.join('') +
      `<circle cx="50" cy="50" r="24" fill="#fffdf7" />`;
  }

  private renderPolicies(state: SimState): void {
    const activeCount = POLICIES.filter((p) => state.activePolicies[p.id]).length;
    this.policiesUnlockedCount.textContent = `${activeCount} / ${POLICIES.length} Active`;

    this.policiesList.innerHTML = POLICIES.map((p) => {
      const unlocked = state.unlockedPolicies[p.id];
      const active = state.activePolicies[p.id];
      return `
        <div class="policy-card ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
          <div class="policy-header">
            <span class="policy-name">${p.name}</span>
            <span class="status-chip ${active ? 'healthy' : unlocked ? 'strained' : 'critical'}">
              ${active ? 'Active' : unlocked ? 'Unlocked' : `Yr ${p.unlockYear} / ${(p.unlockPop / 1000).toFixed(1)}k Pop`}
            </span>
          </div>
          <div class="policy-desc">${p.description}</div>
          <button class="policy-btn ${active ? 'enabled' : ''}" data-policy="${p.id}" ${!unlocked ? 'disabled' : ''}>
            ${!unlocked ? 'Locked' : active ? 'Disable Policy' : 'Enact Policy'}
          </button>
        </div>
      `;
    }).join('');

    this.policiesList.querySelectorAll<HTMLButtonElement>('button[data-policy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.policy as PolicyId;
        this.cb.onTogglePolicy(pid);
      });
    });
  }

  private renderBuildingInspector(state: SimState, m: BudgetMetrics): void {
    if (!state.selectedDept) {
      this.buildingInspector.classList.add('hidden');
      return;
    }
    const dept = DEPARTMENTS.find((d) => d.id === state.selectedDept);
    if (!dept) return;

    const health = m.departmentHealth[dept.id];
    const ratio = Math.round(m.departmentRatios[dept.id] * 100);
    this.buildingInspector.classList.remove('hidden');
    this.buildingInspector.innerHTML = `
      <div class="insp-title">
        <span>${dept.name}</span>
        <span class="status-chip ${health}">${ratio}% Funded</span>
      </div>
      <div style="color:#475569; margin-bottom:4px;">${dept.description}</div>
      <div style="font-size:12px; font-weight:700; color:${health === 'healthy' ? '#15803d' : '#b91c1c'};">
        ${health === 'healthy' ? 'Service running smoothly!' : dept.underfundWarning}
      </div>
    `;
  }

  private pickMayorQuote(state: SimState, m: BudgetMetrics): string {
    if (!m.isBalanced) {
      return `"Hold on! Law requires Spending <= Revenue. Trim $${Math.abs(m.balance).toFixed(1)}M or adjust taxes."`;
    }
    if (m.waterBurstRisk >= 40) {
      return `"Careful! Underfunded water pipes will trigger costly bursts next year."`;
    }
    if (state.salesTaxRate >= 6.0) {
      return `"High sales taxes are cooling downtown shops and squeezing families."`;
    }
    if (state.winterSeverity === 'severe') {
      return `"Blizzard forecast ahead! Keep reserves ready for winter road & heating surges."`;
    }
    if (m.balance >= 2.0) {
      return `"Looking sharp! That +$${m.balance.toFixed(1)}M surplus builds a strong rainy-day reserve."`;
    }
    return `"Budget is balanced! Check building rings before locking in Year ${state.year}."`;
  }

  private showYearReportModal(state: SimState): void {
    const r = state.lastReport!;
    this.modalBackdrop.classList.remove('hidden');
    this.modalCard.innerHTML = `
      <h2 class="modal-title">Year ${r.year} Town Hall Report</h2>
      <div class="modal-body">
        <div class="report-grid">
          <div class="report-tile">
            <div class="k">Budget Balance</div>
            <div class="v" style="color:#15803d">+$${r.surplus.toFixed(1)}M</div>
          </div>
          <div class="report-tile">
            <div class="k">Approval Shift</div>
            <div class="v" style="color:${r.approvalDelta >= 0 ? '#15803d' : '#b91c1c'}">
              ${r.approvalDelta >= 0 ? '+' : ''}${r.approvalDelta}% (Now ${state.approval}%)
            </div>
          </div>
          <div class="report-tile">
            <div class="k">City Growth</div>
            <div class="v">${r.popDelta >= 0 ? '+' : ''}${r.popDelta.toLocaleString()}</div>
          </div>
          <div class="report-tile">
            <div class="k">Downtown Retail</div>
            <div class="v">${r.retailHealth}%</div>
          </div>
        </div>
        <ul class="event-list">
          ${r.highlights.map((h) => `<li>${h}</li>`).join('')}
        </ul>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn primary" id="btn-report-next">
          ${state.pendingEmergency ? 'Address Civic Emergency →' : `Begin Year ${state.year} Budget →`}
        </button>
      </div>
    `;
    document.getElementById('btn-report-next')?.addEventListener('click', () => {
      this.cb.onContinueFromReport();
    });
  }

  private showEmergencyModal(state: SimState): void {
    const em = state.pendingEmergency!;
    const canPayReserves = state.reserves >= em.cost;
    const annualBond = Math.round(((em.cost * 1.2) / 3) * 10) / 10;

    this.modalBackdrop.classList.remove('hidden');
    this.modalCard.innerHTML = `
      <h2 class="modal-title" style="color:#b91c1c">🚨 Civic Emergency!</h2>
      <div class="modal-body">
        <p><strong>${em.title}</strong></p>
        <p>${em.description}</p>
        <p><strong>Emergency Cost:</strong> $${em.cost.toFixed(1)}M &nbsp;|&nbsp; <strong>Your Reserves:</strong> $${state.reserves.toFixed(1)}M</p>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn" id="btn-em-reserves" ${!canPayReserves ? 'disabled' : ''}>
          <span>Pay from Reserves ($${em.cost.toFixed(1)}M)</span>
          <span style="color:#15803d">+3% Approval</span>
        </button>
        <button class="modal-choice-btn" id="btn-em-bond">
          <span>Issue Emergency Bond (+$${annualBond.toFixed(1)}M/yr × 3y)</span>
          <span style="color:#b45309">-2% Approval</span>
        </button>
        <button class="modal-choice-btn" id="btn-em-cuts">
          <span>Emergency Service Cuts (No Debt)</span>
          <span style="color:#b91c1c">-${em.approvalPenaltyIfCut}% Approval</span>
        </button>
      </div>
    `;

    document.getElementById('btn-em-reserves')?.addEventListener('click', () => this.cb.onEmergencyChoice('reserves'));
    document.getElementById('btn-em-bond')?.addEventListener('click', () => this.cb.onEmergencyChoice('bond'));
    document.getElementById('btn-em-cuts')?.addEventListener('click', () => this.cb.onEmergencyChoice('cuts'));
  }

  private showGameOverModal(state: SimState, isVictory: boolean): void {
    this.modalBackdrop.classList.remove('hidden');
    this.modalCard.innerHTML = `
      <h2 class="modal-title" style="color:${isVictory ? '#15803d' : '#b91c1c'}">
        ${isVictory ? '🏆 Re-Elected! Term Complete!' : '📉 Term Ended'}
      </h2>
      <div class="modal-body">
        <p>${
          isVictory
            ? `Congratulations, Mayor! You balanced all ${state.maxYears} municipal budgets and guided your city to ${state.population.toLocaleString()} residents.`
            : state.gameOverReason
        }</p>
        <div class="report-grid">
          <div class="report-tile"><div class="k">Final Score</div><div class="v">${state.score.toLocaleString()}</div></div>
          <div class="report-tile"><div class="k">Best Score</div><div class="v">${state.bestScore.toLocaleString()}</div></div>
          <div class="report-tile"><div class="k">Approval</div><div class="v">${state.approval}%</div></div>
          <div class="report-tile"><div class="k">Reserves</div><div class="v">$${state.reserves.toFixed(1)}M</div></div>
        </div>
      </div>
      <div class="modal-actions">
        ${
          isVictory
            ? `<button class="modal-choice-btn primary" id="btn-endless">Continue Endless Term</button>`
            : ''
        }
        <button class="modal-choice-btn ${isVictory ? '' : 'primary'}" id="btn-restart">Start New Term</button>
      </div>
    `;

    document.getElementById('btn-endless')?.addEventListener('click', () => this.cb.onContinueEndless());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.cb.onRestart());
  }

  private showHelpModal(): void {
    this.modalBackdrop.classList.remove('hidden');
    this.modalCard.innerHTML = `
      <h2 class="modal-title">Civic Budgeting Guide</h2>
      <div class="modal-body">
        <ul class="event-list">
          <li><strong>Zero-Deficit Law:</strong> Total Spending must be &le; Total Revenue before locking each year's budget. Surpluses build Reserves.</li>
          <li><strong>Water Pipes:</strong> Underfunding Water Works causes expensive pipe bursts the following year!</li>
          <li><strong>Sales Tax Trade-off:</strong> Spiking Sales Tax (&ge; 6%) burdens lower-income households and cools downtown retail.</li>
          <li><strong>Winter Storms:</strong> Watch the top forecast banner—heavy winters spike heating and road repair costs.</li>
          <li><strong>Civic Emergencies:</strong> Keep Reserve Funds healthy so you don't have to borrow bonds or slash services!</li>
          <li><strong>Building Rings:</strong> Green = Healthy, Amber = Strained, Red = Critical. Tap any building to inspect it.</li>
        </ul>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn primary" id="btn-close-help">Got It!</button>
      </div>
    `;
    document.getElementById('btn-close-help')?.addEventListener('click', () => {
      this.modalBackdrop.classList.add('hidden');
    });
  }
}

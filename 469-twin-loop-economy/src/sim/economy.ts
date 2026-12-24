import EventEmitter from 'eventemitter3';
import {
  EconomySnapshot,
  LinkDef,
  LinkId,
  NodeId,
  ShockId,
  TrendState,
} from '../types';

export const LINK_DEFS: LinkDef[] = [
  {
    id: 'households-businesses',
    from: 'households',
    to: 'businesses',
    label: 'Core Twin Loop',
    moneyLabel: 'Wages & Spending',
    resourceLabel: 'Labor & Goods',
  },
  {
    id: 'households-government',
    from: 'households',
    to: 'government',
    label: 'Taxes & Transfers',
    moneyLabel: 'Taxes / Transfers',
  },
  {
    id: 'businesses-government',
    from: 'businesses',
    to: 'government',
    label: 'Civic Contracts',
    moneyLabel: 'Corp Tax / Gov Spend',
  },
  {
    id: 'households-banks',
    from: 'households',
    to: 'banks',
    label: 'Household Savings',
    moneyLabel: 'Savings Deposits',
  },
  {
    id: 'banks-businesses',
    from: 'banks',
    to: 'businesses',
    label: 'Investment Loans',
    moneyLabel: 'Capital Investment',
  },
];

export function findLinkId(a: NodeId, b: NodeId): LinkId | null {
  if (a === b) return null;
  for (const def of LINK_DEFS) {
    if ((def.from === a && def.to === b) || (def.from === b && def.to === a)) {
      return def.id;
    }
  }
  return null;
}

export class EconomySim extends EventEmitter {
  private links: Record<LinkId, boolean> = {
    'households-businesses': true,
    'households-government': true,
    'businesses-government': true,
    'households-banks': true,
    'banks-businesses': false, // Unwired at start to invite immediate click-and-drag wiring!
  };

  private shocks: Record<ShockId, boolean> = {
    taxCut: false,
    highSavings: false,
    investment: false,
    govSpending: false,
  };

  private gdp = 902;
  private targetGdp = 902;
  private gdpTrend: TrendState = 'steady';
  private gdpHistory: number[] = [];
  private historyTimer = 0;

  private householdIncome = 795;
  private businessRevenue = 745;
  private bankReserves = 260;
  private govBudget = 14;
  private moneyVelocity = 0.96;

  private callout =
    'Drag from Banks to Businesses to wire Investment Loans into the circular flow!';
  private calloutTone: TrendState = 'steady';

  constructor() {
    super();
    this.resetHistory(902);
  }

  private resetHistory(val: number): void {
    this.gdpHistory = [];
    for (let i = 0; i < 42; i++) {
      this.gdpHistory.push(val);
    }
  }

  public getSnapshot(): EconomySnapshot {
    const wiredCount = Object.values(this.links).filter(Boolean).length;
    return {
      gdp: Math.round(this.gdp),
      targetGdp: Math.round(this.targetGdp),
      gdpTrend: this.gdpTrend,
      gdpHistory: this.gdpHistory.slice(),
      householdIncome: Math.round(this.householdIncome),
      businessRevenue: Math.round(this.businessRevenue),
      bankReserves: Math.round(this.bankReserves),
      govBudget: Math.round(this.govBudget),
      moneyVelocity: this.moneyVelocity,
      taxRate: this.shocks.taxCut ? 0.08 : 0.2,
      savingsRate: this.shocks.highSavings ? 0.38 : 0.15,
      links: { ...this.links },
      shocks: { ...this.shocks },
      callout: this.callout,
      calloutTone: this.calloutTone,
      wiredCount,
      totalLinks: LINK_DEFS.length,
    };
  }

  public isLinked(id: LinkId): boolean {
    return this.links[id];
  }

  public toggleLinkByNodes(a: NodeId, b: NodeId): { changed: boolean; linkId: LinkId | null; connected: boolean } {
    const linkId = findLinkId(a, b);
    if (!linkId) return { changed: false, linkId: null, connected: false };

    const next = !this.links[linkId];
    this.links[linkId] = next;

    const def = LINK_DEFS.find((d) => d.id === linkId)!;
    if (next) {
      if (linkId === 'banks-businesses') {
        this.callout =
          'Investment Loans wired! Banks now channel savings into Businesses — Town Income expands!';
        this.calloutTone = 'expanding';
      } else if (linkId === 'households-businesses') {
        this.callout =
          'Core Twin Loop restored! Labor, goods, wages, and spending flow again.';
        this.calloutTone = 'expanding';
      } else {
        this.callout = `${def.label} connected! ${def.moneyLabel} now active in the town loop.`;
        this.calloutTone = 'expanding';
      }
    } else {
      if (linkId === 'households-businesses') {
        this.callout =
          'Core Twin Loop severed! Reconnect Households and Businesses to revive town income.';
        this.calloutTone = 'contracting';
      } else if (linkId === 'banks-businesses') {
        this.callout =
          'Investment Loans disconnected! Savings pool in Banks without reaching Businesses.';
        this.calloutTone = 'contracting';
      } else {
        this.callout = `${def.label} disconnected. Drag between the buildings to rewire it.`;
        this.calloutTone = 'contracting';
      }
    }

    this.emit('linkChanged', { linkId, connected: next });
    this.emit('update', this.getSnapshot());
    return { changed: true, linkId, connected: next };
  }

  public toggleShock(shock: ShockId): boolean {
    const next = !this.shocks[shock];
    this.shocks[shock] = next;

    if (next) {
      switch (shock) {
        case 'taxCut':
          this.callout =
            'Tax Cut! Disposable income jumps — consumer spending spikes and pipelines glow bright green!';
          this.calloutTone = 'expanding';
          break;
        case 'highSavings':
          this.callout =
            'Higher Savings Rate! Cash pools in Bank Reserves while Business Revenue drops in stagnation.';
          this.calloutTone = 'contracting';
          break;
        case 'investment':
          if (!this.links['banks-businesses']) {
            // Auto-connect investment link or explain clearly? Let's auto-wire it so the button always feels rewarding!
            this.links['banks-businesses'] = true;
            this.emit('linkChanged', { linkId: 'banks-businesses', connected: true });
            this.callout =
              'New Business Investment! Banks wired capital directly into Firms — Town Income surges!';
          } else {
            this.callout =
              'New Business Investment! Banks inject capital loans into Firms — production & GDP expand!';
          }
          this.calloutTone = 'expanding';
          break;
        case 'govSpending':
          if (!this.links['households-government']) {
            this.links['households-government'] = true;
            this.emit('linkChanged', { linkId: 'households-government', connected: true });
          }
          if (!this.links['businesses-government']) {
            this.links['businesses-government'] = true;
            this.emit('linkChanged', { linkId: 'businesses-government', connected: true });
          }
          this.callout =
            'Public Transfers & Civic Spending! Government injects demand into Households & Businesses.';
          this.calloutTone = 'expanding';
          break;
      }
    } else {
      this.callout = 'Economic shock eased — circular flow adjusting toward equilibrium.';
      this.calloutTone = 'steady';
    }

    this.emit('shockChanged', { shock, active: next });
    this.emit('update', this.getSnapshot());
    return next;
  }

  public resetShocks(): void {
    this.shocks = {
      taxCut: false,
      highSavings: false,
      investment: false,
      govSpending: false,
    };
    this.callout =
      'Baseline Restored! Tax rate (20%) and savings rate (15%) returned to balanced equilibrium.';
    this.calloutTone = 'steady';
    this.emit('reset');
    this.emit('update', this.getSnapshot());
  }

  public step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    const coreWired = this.links['households-businesses'];
    const hhGovWired = this.links['households-government'];
    const bizGovWired = this.links['businesses-government'];
    const hhBankWired = this.links['households-banks'];
    const bankBizWired = this.links['banks-businesses'];

    const taxRate = this.shocks.taxCut ? 0.08 : 0.2;
    const savingsRate = this.shocks.highSavings ? 0.38 : 0.15;

    // Effective leakages
    const effectiveTaxLeak = (hhGovWired ? taxRate * 0.65 : 0) + (bizGovWired ? taxRate * 0.35 : 0);
    const effectiveSavingsLeak = hhBankWired ? savingsRate : 0.04;

    // Injections
    const baseConsumptionDemand = coreWired ? 560 : 120;
    const baseInvestment = bankBizWired ? 155 : 0;
    const shockInvestment = bankBizWired && this.shocks.investment ? 130 : 0;
    const baseGovTransfers = hhGovWired ? 95 : 0;
    const baseGovPurchases = bizGovWired ? 105 : 0;
    const shockGov =
      (hhGovWired ? 65 : 0) + (bizGovWired ? 85 : 0);
    const govInjection = baseGovTransfers + baseGovPurchases + (this.shocks.govSpending ? shockGov : 0);

    // Keynesian-style multiplier: 1 / (leakage factor)
    const leakageDenom = Math.max(0.32, effectiveTaxLeak + effectiveSavingsLeak + 0.26);
    const multiplier = Math.min(2.45, 0.72 / leakageDenom);

    const autonomousDemand =
      baseConsumptionDemand + baseInvestment + shockInvestment + govInjection;

    // Target GDP
    let rawTargetGdp = autonomousDemand * multiplier;
    if (!coreWired) {
      rawTargetGdp *= 0.35;
    }
    this.targetGdp = Math.max(180, Math.min(1950, rawTargetGdp));

    // Smoothly approach target GDP
    const prevGdp = this.gdp;
    const rate = 2.4;
    this.gdp += (this.targetGdp - this.gdp) * (1 - Math.exp(-rate * clampedDt));

    const deltaPerSec = clampedDt > 0.0001 ? (this.gdp - prevGdp) / clampedDt : 0;
    if (deltaPerSec > 8 || (this.gdp > 1160 && !this.shocks.highSavings)) {
      this.gdpTrend = 'expanding';
    } else if (deltaPerSec < -8 || this.gdp < 840 || this.shocks.highSavings) {
      this.gdpTrend = 'contracting';
    } else {
      this.gdpTrend = 'steady';
    }

    // Derived sector metrics
    const disposableIncome = this.gdp * (1 - effectiveTaxLeak);
    const targetHouseholdIncome =
      disposableIncome + (hhGovWired ? (this.shocks.govSpending ? 140 : 65) : 0);
    const consumerSpending = coreWired ? disposableIncome * (1 - effectiveSavingsLeak) : 80;
    const targetBusinessRevenue =
      consumerSpending +
      baseInvestment +
      shockInvestment +
      (bizGovWired ? baseGovPurchases + (this.shocks.govSpending ? 85 : 0) : 0);

    const savingsInflow = hhBankWired ? disposableIncome * savingsRate : 20;
    const loanOutflow = bankBizWired ? baseInvestment + shockInvestment : 0;
    const targetBankReserves = Math.max(
      40,
      Math.min(720, 120 + (savingsInflow - loanOutflow * 0.55) * 1.45)
    );

    const taxRevenue = this.gdp * effectiveTaxLeak;
    const targetGovBudget = taxRevenue - govInjection * 0.85;

    const smooth = 1 - Math.exp(-3.0 * clampedDt);
    this.householdIncome += (targetHouseholdIncome - this.householdIncome) * smooth;
    this.businessRevenue += (targetBusinessRevenue - this.businessRevenue) * smooth;
    this.bankReserves += (targetBankReserves - this.bankReserves) * smooth;
    this.govBudget += (targetGovBudget - this.govBudget) * smooth;

    // Money velocity drives pipeline pulse speed & visual intensity
    const targetVelocity = coreWired
      ? Math.max(0.42, Math.min(2.15, (this.gdp / 980) * (this.shocks.highSavings ? 0.72 : 1.0)))
      : 0.25;
    this.moneyVelocity += (targetVelocity - this.moneyVelocity) * smooth;

    // Sparkline sampling every 0.35s
    this.historyTimer += clampedDt;
    if (this.historyTimer >= 0.35) {
      this.historyTimer -= 0.35;
      this.gdpHistory.push(Math.round(this.gdp));
      if (this.gdpHistory.length > 42) {
        this.gdpHistory.shift();
      }
      this.emit('update', this.getSnapshot());
    }
  }
}

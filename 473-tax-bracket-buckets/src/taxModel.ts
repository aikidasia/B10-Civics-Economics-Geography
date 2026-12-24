import type {
  BracketConfig,
  BracketFill,
  HouseholdSalesComparison,
  RaiseComparison,
  ScenarioDef,
  ScenarioId,
  TaxCalculation,
} from './types';

export const MAX_INCOME = 200_000;
export const TOP_BRACKET_CAP = 150_000;

export const TAX_BRACKETS: BracketConfig[] = [
  {
    id: 0,
    label: '10% Tier',
    rate: 0.10,
    min: 0,
    max: 11_000,
    colorHex: '#22d3ee',
    colorInt: 0x22d3ee,
    glowInt: 0x67e8f9,
  },
  {
    id: 1,
    label: '12% Tier',
    rate: 0.12,
    min: 11_000,
    max: 44_725,
    colorHex: '#14b8a6',
    colorInt: 0x14b8a6,
    glowInt: 0x5eead4,
  },
  {
    id: 2,
    label: '22% Tier',
    rate: 0.22,
    min: 44_725,
    max: 95_375,
    colorHex: '#f59e0b',
    colorInt: 0xf59e0b,
    glowInt: 0xfcd34d,
  },
  {
    id: 3,
    label: '24% Tier',
    rate: 0.24,
    min: 95_375,
    max: TOP_BRACKET_CAP,
    colorHex: '#fb7185',
    colorInt: 0xfb7185,
    glowInt: 0xfda4af,
  },
];

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'first_job',
    shortTitle: '1. First Job',
    title: 'First Job ($30,000)',
    goalText: 'Pour income to $30,000 (±$1,500) to fill Tier 1 (10%) and spill into Tier 2 (12%).',
    successText: 'Balanced! Your effective rate is 11.3%—lower than your 12% marginal bracket!',
    initialIncome: 0,
    initialSafetyGrant: false,
    rewardScore: 250,
  },
  {
    id: 'raise_myth',
    shortTitle: '2. Raise Myth',
    title: 'The Big Raise Myth',
    goalText: 'You earn $42,000 (12% tier). Tap +$5k or +$10k Raise to cross $44,725 and bust the myth!',
    successText: 'Myth Busted! Only the extra dollars above $44,725 were taxed at 22%—Take-Home Pay rose!',
    initialIncome: 42_000,
    initialSafetyGrant: false,
    rewardScore: 350,
  },
  {
    id: 'sales_tax',
    shortTitle: '3. Sales Tax',
    title: 'Sales Tax Pinch',
    goalText: 'Open Sales Tax Lab & reduce Household A ($25k) sales tax burden below 3.5% of income.',
    successText: 'Balanced! Exempting essentials or lowering flat sales tax relieves the regressive pinch!',
    initialIncome: 25_000,
    initialSafetyGrant: true,
    openSalesModal: true,
    rewardScore: 400,
  },
  {
    id: 'freeplay',
    shortTitle: '4. Civic Lab',
    title: 'Civic Services Freeplay',
    goalText: 'Pour past $150,000 to spill overflow into the Community Services Reservoir for Civic Score!',
    successText: 'Community Services Funded! Keep experimenting with raises, grants, and sales tax.',
    initialIncome: 65_000,
    initialSafetyGrant: false,
    rewardScore: 500,
  },
];

export function getScenarioById(id: ScenarioId): ScenarioDef {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function calculateProgressiveTax(
  rawIncome: number,
  safetyGrantActive: boolean
): TaxCalculation {
  const income = Math.max(0, Math.min(MAX_INCOME, Math.round(rawIncome)));
  let grossTax = 0;
  let marginalRate = TAX_BRACKETS[0].rate;

  const brackets: BracketFill[] = TAX_BRACKETS.map((cfg) => {
    const capacity = cfg.max - cfg.min;
    const dollarsInBucket = Math.max(0, Math.min(capacity, income - cfg.min));
    const fillRatio = capacity > 0 ? dollarsInBucket / capacity : 0;
    const taxInBucket = dollarsInBucket * cfg.rate;
    const takeHomeInBucket = dollarsInBucket - taxInBucket;
    const isActive = income > cfg.min;
    const isFull = dollarsInBucket >= capacity - 0.5;
    if (isActive) {
      marginalRate = cfg.rate;
    }
    grossTax += taxInBucket;
    return {
      config: cfg,
      capacity,
      dollarsInBucket,
      fillRatio,
      taxInBucket,
      takeHomeInBucket,
      isFull,
      isActive,
    };
  });

  const overflowIncome = Math.max(0, income - TOP_BRACKET_CAP);
  const overflowTax = overflowIncome * 0.24;
  grossTax += overflowTax;

  // Safety Grant: progressive low-income credit up to $1,200 phasing out between $15k and $30k
  let safetyGrantCredit = 0;
  if (safetyGrantActive && income > 0 && income < 30_000) {
    const maxCredit = 1_200;
    const phaseFactor = income <= 15_000 ? 1 : Math.max(0, (30_000 - income) / 15_000);
    safetyGrantCredit = Math.min(grossTax, Math.round(maxCredit * phaseFactor));
  }

  const totalTax = Math.max(0, Math.round(grossTax - safetyGrantCredit));
  const takeHomePay = Math.max(0, income - totalTax);
  const effectiveRate = income > 0 ? totalTax / income : 0;
  const civicContribution = overflowIncome; // overflows > $150k fill the community tank directly

  return {
    income,
    brackets,
    overflowIncome,
    overflowTax,
    grossTax,
    safetyGrantCredit,
    totalTax,
    takeHomePay,
    marginalRate,
    effectiveRate,
    civicContribution,
  };
}

export function compareRaise(
  prevIncome: number,
  newIncome: number,
  safetyGrantActive: boolean
): RaiseComparison {
  const before = calculateProgressiveTax(prevIncome, safetyGrantActive);
  const after = calculateProgressiveTax(newIncome, safetyGrantActive);
  const deltaIncome = after.income - before.income;
  const deltaTax = after.totalTax - before.totalTax;
  const deltaTakeHome = after.takeHomePay - before.takeHomePay;
  const crossedBracket = after.marginalRate > before.marginalRate;

  // Find threshold crossed (top active bracket min)
  const topBracket = TAX_BRACKETS.find((b) => b.rate === after.marginalRate);
  const threshold = topBracket ? topBracket.min : 0;
  const extraDollarsInHigherTier = crossedBracket
    ? Math.max(0, after.income - threshold)
    : 0;

  let message = '';
  if (crossedBracket) {
    message = `Crossing into the ${Math.round(after.marginalRate * 100)}% bracket ONLY taxed the extra ${formatCurrency(extraDollarsInHigherTier)} above ${formatCurrency(threshold)}. Your Take-Home Pay INCREASED by +${formatCurrency(deltaTakeHome)}!`;
  } else if (deltaIncome > 0) {
    message = `Your +${formatCurrency(deltaIncome)} raise stayed in the ${Math.round(after.marginalRate * 100)}% tier. Take-Home Pay increased by +${formatCurrency(deltaTakeHome)}.`;
  }

  return {
    prevIncome: before.income,
    newIncome: after.income,
    deltaIncome,
    prevMarginalRate: before.marginalRate,
    newMarginalRate: after.marginalRate,
    crossedBracket,
    deltaTax,
    deltaTakeHome,
    extraDollarsInHigherTier,
    message,
  };
}

export function calculateSalesTaxComparison(
  salesTaxRatePct: number,
  essentialsExempt: boolean
): [HouseholdSalesComparison, HouseholdSalesComparison] {
  const rate = Math.max(0, salesTaxRatePct) / 100;
  const exemptMultiplier = essentialsExempt ? 0.45 : 1.0;

  const hhAIncome = 25_000;
  const hhATaxable = Math.round(20_000 * exemptMultiplier);
  const hhASalesTax = Math.round(hhATaxable * rate);
  const hhAIncCalc = calculateProgressiveTax(hhAIncome, false);

  const hhBIncome = 125_000;
  const hhBTaxable = Math.round(35_000 * (essentialsExempt ? 0.72 : 1.0));
  const hhBSalesTax = Math.round(hhBTaxable * rate);
  const hhBIncCalc = calculateProgressiveTax(hhBIncome, false);

  return [
    {
      name: 'Household A',
      income: hhAIncome,
      taxableSpending: hhATaxable,
      spendingShare: hhATaxable / hhAIncome,
      salesTaxPaid: hhASalesTax,
      salesEffectiveRate: hhASalesTax / hhAIncome,
      incomeTaxPaid: hhAIncCalc.totalTax,
      incomeEffectiveRate: hhAIncCalc.effectiveRate,
    },
    {
      name: 'Household B',
      income: hhBIncome,
      taxableSpending: hhBTaxable,
      spendingShare: hhBTaxable / hhBIncome,
      salesTaxPaid: hhBSalesTax,
      salesEffectiveRate: hhBSalesTax / hhBIncome,
      incomeTaxPaid: hhBIncCalc.totalTax,
      incomeEffectiveRate: hhBIncCalc.effectiveRate,
    },
  ];
}

export function formatCurrency(value: number): string {
  return '$' + Math.round(value).toLocaleString('en-US');
}

export function formatPercent(ratio: number, decimals = 1): string {
  return (ratio * 100).toFixed(decimals) + '%';
}

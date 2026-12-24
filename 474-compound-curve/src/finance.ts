import { FinanceState, HistoryPoint, MilestoneDef } from './types';

export const TOTAL_QUARTERS = 108; // 27 years: Age 18 -> 45
export const START_AGE = 18;
export const HYSA_APY = 0.042; // 4.2% APY Emergency Fund
export const COMPOUNDING_N = 12; // Monthly compounding (n = 12)
export const QUARTER_YEARS = 0.25; // t = 0.25 years per quarter

export const MILESTONES: MilestoneDef[] = [
  {
    id: 'efund_1k',
    title: 'First $1,000 Safety Net',
    subtitle: 'Your emergency fund can now absorb sudden car repairs.',
    badgeIndex: 0,
  },
  {
    id: 'efund_3mo',
    title: '3-Month Emergency Cushion',
    subtitle: 'Full 3 months of essential expenses saved at 4.2% APY!',
    badgeIndex: 0,
  },
  {
    id: 'debt_free',
    title: 'Debt-Free Champion',
    subtitle: 'Zero high-APR credit card debt—interest works for you, not against you.',
    badgeIndex: 1,
  },
  {
    id: 'prime_credit',
    title: 'Prime Credit (750+)',
    subtitle: 'Low utilization and on-time payments unlocked top-tier credit.',
    badgeIndex: 1,
  },
  {
    id: 'invest_25k',
    title: 'Compound Takeoff ($25k)',
    subtitle: 'Your diversified index fund crossed $25,000 and is snowballing!',
    badgeIndex: 2,
  },
  {
    id: 'networth_100k',
    title: 'Six-Figure Club ($100k)',
    subtitle: '$100,000 Net Worth! Compound interest is now a powerhouse.',
    badgeIndex: 2,
  },
  {
    id: 'networth_250k',
    title: 'Quarter-Millionaire',
    subtitle: '$250,000 Net Worth—your early discipline paid off massively.',
    badgeIndex: 3,
  },
  {
    id: 'age45_ready',
    title: 'Age 45 Retirement Ready',
    subtitle: 'Reached Age 45 with $400,000+ Net Worth and financial freedom!',
    badgeIndex: 3,
  },
];

/**
 * Exact Compound Interest Formula:
 * A = P * (1 + r / n)^(n * t)
 */
export function compoundAmount(
  principal: number,
  annualRate: number,
  n: number = COMPOUNDING_N,
  years: number = QUARTER_YEARS
): number {
  if (principal <= 0) return 0;
  return principal * Math.pow(1 + annualRate / n, n * years);
}

/** Deterministic PRNG (Mulberry32) so sim() and runs are reproducible & smooth */
export function nextRand(state: FinanceState): number {
  let t = (state.rngSeed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getNetWorth(state: FinanceState): number {
  return Math.round(state.emergencyFund + state.indexFund - state.creditCardDebt - state.loanDebt);
}

export function getPortfolioExpectedAPR(style: FinanceState['portfolioStyle']): number {
  if (style === 'balanced') return 0.062;
  if (style === 'hype') return 0.065; // higher risk, noisy
  return 0.082; // diversified low-cost total-market index fund
}

export function createInitialFinanceState(seed = 4742026): FinanceState {
  const initial: FinanceState = {
    quarter: 0,
    age: START_AGE,
    monthlyIncome: 2400,
    monthlyEssentials: 1450,
    emergencyFund: 500,
    indexFund: 0,
    creditCardDebt: 0,
    creditLimit: 3500,
    creditCardAPR: 0.2499,
    loanDebt: 0,
    loanAPR: 0.065,
    loanMonthlyPayment: 0,
    creditScore: 650,
    onTimeQuarters: 0,
    missedQuarters: 0,
    hasComprehensiveAuto: false,
    hasHealthShield: false,
    hasEmployerMatch: false,
    portfolioStyle: 'index',
    carReliabilityPenalty: 0,
    allocEmergency: 250,
    allocInvest: 250,
    allocLifestyle: 450,
    creditPayMode: 'full',
    principalContributed: 500,
    compoundEarned: 0,
    debtInterestPaid: 0,
    everHadCardDebt: false,
    unlockedMilestones: [],
    lastQuarterNote: 'Age 18 Q1: Set your monthly savings, investing, and credit card plan, then advance!',
    lastQuarterCompoundDelta: 0,
    lastQuarterDebtInterest: 0,
    history: [],
    seenEvents: [],
    rngSeed: seed,
  };

  initial.history.push(makeHistoryPoint(initial));
  return initial;
}

export function makeHistoryPoint(state: FinanceState, milestoneBadgeIndex?: number): HistoryPoint {
  const totalAssets = Math.round(state.emergencyFund + state.indexFund);
  const totalDebt = Math.round(state.creditCardDebt + state.loanDebt);
  return {
    quarter: state.quarter,
    age: Number((START_AGE + state.quarter * 0.25).toFixed(2)),
    netWorth: totalAssets - totalDebt,
    totalAssets,
    emergencyFund: Math.round(state.emergencyFund),
    indexFund: Math.round(state.indexFund),
    totalDebt,
    creditCardDebt: Math.round(state.creditCardDebt),
    loanDebt: Math.round(state.loanDebt),
    creditScore: Math.round(state.creditScore),
    compoundEarnedCumulative: Math.round(state.compoundEarned),
    principalContributedCumulative: Math.round(state.principalContributed),
    interestPaidCumulative: Math.round(state.debtInterestPaid),
    milestoneBadgeIndex,
  };
}

export interface QuarterStepResult {
  newlyUnlocked: MilestoneDef[];
  marketReturnPct: number;
}

/**
 * Advances the simulation by 1 quarter (3 months, t = 0.25 years)
 * using exact A = P(1 + r/n)^(nt) compounding for savings, index fund, and credit card debt.
 */
export function stepQuarter(state: FinanceState): QuarterStepResult {
  if (state.quarter >= TOTAL_QUARTERS) {
    return { newlyUnlocked: [], marketReturnPct: 0 };
  }

  state.quarter += 1;
  state.age = Number((START_AGE + state.quarter * 0.25).toFixed(2));

  // Organic annual career growth (~3.5% raise every 4 quarters) + modest inflation (~2%)
  if (state.quarter % 4 === 0) {
    state.monthlyIncome = Math.round(state.monthlyIncome * 1.036);
    state.monthlyEssentials = Math.round(state.monthlyEssentials * 1.018);
    // Credit limit grows slowly with responsible age & income
    if (state.creditScore >= 680) {
      state.creditLimit = Math.min(25000, Math.round(state.creditLimit + 600));
    }
  }

  // 1. Compound existing balances for the quarter using A = P(1 + r/n)^(nt)
  const eFundBefore = state.emergencyFund;
  const eFundAfter = compoundAmount(eFundBefore, HYSA_APY, COMPOUNDING_N, QUARTER_YEARS);
  const eFundGain = eFundAfter - eFundBefore;
  state.emergencyFund = eFundAfter;

  // Market return for index / balanced / hype portfolio
  const rand = nextRand(state);
  let annualMarketRate = getPortfolioExpectedAPR(state.portfolioStyle);
  if (state.portfolioStyle === 'index') {
    // Realistic quarterly variation around ~8.2% annual
    annualMarketRate += (rand - 0.48) * 0.12;
  } else if (state.portfolioStyle === 'balanced') {
    annualMarketRate += (rand - 0.5) * 0.05;
  } else {
    // Hype single stock: wild swings!
    annualMarketRate += (rand - 0.54) * 0.42;
  }
  const idxBefore = state.indexFund;
  const idxAfter = compoundAmount(idxBefore, annualMarketRate, COMPOUNDING_N, QUARTER_YEARS);
  const idxGain = idxAfter - idxBefore;
  state.indexFund = Math.max(0, idxAfter);

  const quarterCompound = eFundGain + idxGain;
  state.compoundEarned += quarterCompound;
  state.lastQuarterCompoundDelta = Math.round(quarterCompound);

  // 2. Credit Card Debt compounding at high APR (24.99% default) using exact A = P(1 + r/n)^(nt)
  let ccInterest = 0;
  if (state.creditCardDebt > 0) {
    state.everHadCardDebt = true;
    const ccAfter = compoundAmount(state.creditCardDebt, state.creditCardAPR, COMPOUNDING_N, QUARTER_YEARS);
    ccInterest = ccAfter - state.creditCardDebt;
    state.creditCardDebt = ccAfter;
    state.debtInterestPaid += ccInterest;
  }

  // 3. Loan interest compounding
  let loanInterest = 0;
  if (state.loanDebt > 0) {
    const loanAfter = compoundAmount(state.loanDebt, state.loanAPR, COMPOUNDING_N, QUARTER_YEARS);
    loanInterest = loanAfter - state.loanDebt;
    state.loanDebt = loanAfter;
    state.debtInterestPaid += loanInterest;
  }
  state.lastQuarterDebtInterest = Math.round(ccInterest + loanInterest);

  // 4. Monthly cash flow over the 3 months of this quarter
  const insuranceAdd = (state.hasComprehensiveAuto ? 65 : 0) + (state.hasHealthShield ? 45 : 0);
  const loanReqMonthly = state.loanDebt > 0 ? Math.min(state.loanDebt / 3, state.loanMonthlyPayment) : 0;
  const fixedMonthly = state.monthlyEssentials + insuranceAdd + loanReqMonthly;
  const quarterlyCashIn = state.monthlyIncome * 3;
  const quarterlyFixedOut = fixedMonthly * 3;

  // Pay down loan principal
  if (state.loanDebt > 0) {
    const paidLoan = Math.min(state.loanDebt, loanReqMonthly * 3);
    state.loanDebt = Math.max(0, state.loanDebt - paidLoan);
    if (state.loanDebt < 1) {
      state.loanDebt = 0;
      state.loanMonthlyPayment = 0;
    }
  }

  let availableForQuarter = quarterlyCashIn - quarterlyFixedOut;
  const lifestyleCost = state.allocLifestyle * 3;
  availableForQuarter -= lifestyleCost;

  // Credit Card Payment based on selected strategy
  let ccPaidThisQuarter = 0;
  let paidOnTime = true;
  if (state.creditCardDebt > 0) {
    const minPaymentQuarter = Math.min(
      state.creditCardDebt,
      Math.max(105, state.creditCardDebt * 0.06) // ~2%/mo minimum
    );

    let targetPay = minPaymentQuarter;
    if (state.creditPayMode === 'extra') {
      targetPay = Math.min(state.creditCardDebt, minPaymentQuarter + 750);
    } else if (state.creditPayMode === 'full') {
      targetPay = state.creditCardDebt;
    }

    if (availableForQuarter >= targetPay) {
      ccPaidThisQuarter = targetPay;
      availableForQuarter -= targetPay;
      state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
    } else if (availableForQuarter >= minPaymentQuarter) {
      // Pay what we have above minimum
      ccPaidThisQuarter = Math.max(minPaymentQuarter, availableForQuarter);
      availableForQuarter -= ccPaidThisQuarter;
      state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
    } else {
      // Pull from emergency fund to avoid default if possible
      const shortfall = minPaymentQuarter - Math.max(0, availableForQuarter);
      if (state.emergencyFund >= shortfall) {
        state.emergencyFund -= shortfall;
        ccPaidThisQuarter = minPaymentQuarter;
        availableForQuarter = Math.min(0, availableForQuarter);
        state.creditCardDebt = Math.max(0, state.creditCardDebt - ccPaidThisQuarter);
      } else {
        paidOnTime = false;
      }
    }
  }

  // If cash flow is negative (overspending lifestyle), deficit goes onto the high-APR credit card!
  if (availableForQuarter < 0) {
    state.creditCardDebt += Math.abs(availableForQuarter);
    state.everHadCardDebt = true;
    availableForQuarter = 0;
  }

  // Allocate remaining positive cash flow to Emergency Fund & Index Fund
  const desiredEF = state.allocEmergency * 3;
  const desiredInv = state.allocInvest * 3;
  const desiredTotal = desiredEF + desiredInv;

  let actualEF = 0;
  let actualInv = 0;
  if (desiredTotal > 0 && availableForQuarter > 0) {
    const scale = Math.min(1, availableForQuarter / desiredTotal);
    actualEF = desiredEF * scale;
    actualInv = desiredInv * scale;
    const leftover = availableForQuarter - (actualEF + actualInv);
    // Any extra cash flow surplus goes into Emergency Fund as safe buffer
    actualEF += leftover;
  } else if (availableForQuarter > 0) {
    actualEF = availableForQuarter;
  }

  state.emergencyFund += actualEF;
  state.principalContributed += actualEF;

  // Employer 401(k) Match: +50% match up to 5% of quarterly income when investing!
  let matchBonus = 0;
  if (state.hasEmployerMatch && actualInv > 0) {
    matchBonus = Math.min(actualInv * 0.5, quarterlyCashIn * 0.05);
  }
  state.indexFund += actualInv + matchBonus;
  state.principalContributed += actualInv;

  // 5. Update Credit Score (300..850)
  if (paidOnTime) {
    state.onTimeQuarters += 1;
  } else {
    state.missedQuarters += 1;
  }
  state.creditScore = computeCreditScore(state);

  // 6. Check Milestones
  const newlyUnlocked = evaluateMilestones(state);
  const badgeIdx = newlyUnlocked.length > 0 ? newlyUnlocked[0].badgeIndex : undefined;

  // 7. Build friendly quarterly feedback note
  const notes: string[] = [];
  if (state.lastQuarterCompoundDelta > 0) {
    notes.push(`Compound growth earned +$${state.lastQuarterCompoundDelta.toLocaleString()}`);
  } else if (state.lastQuarterCompoundDelta < 0) {
    notes.push(`Market dip: -$${Math.abs(state.lastQuarterCompoundDelta).toLocaleString()} (stay diversified!)`);
  }
  if (ccInterest > 8) {
    notes.push(`Card APR added +$${Math.round(ccInterest).toLocaleString()} in interest!`);
  } else if (matchBonus > 0) {
    notes.push(`Employer match added +$${Math.round(matchBonus).toLocaleString()}!`);
  }
  if (!paidOnTime) {
    notes.push('Missed minimum payment—credit score took a hit!');
  }
  state.lastQuarterNote =
    notes.length > 0
      ? `Age ${state.age.toFixed(1)}: ${notes.join(' · ')}`
      : `Age ${state.age.toFixed(1)}: Steady quarter! Cash flow balanced.`;

  state.history.push(makeHistoryPoint(state, badgeIdx));

  return {
    newlyUnlocked,
    marketReturnPct: annualMarketRate * 100,
  };
}

export function computeCreditScore(state: FinanceState): number {
  // Base score starts around 620
  // 1. Payment history (up to +105, penalties for missed)
  const paymentBoost = Math.min(105, state.onTimeQuarters * 2.2) - state.missedQuarters * 48;

  // 2. Credit Utilization (30% of FICO)
  const utilization = state.creditLimit > 0 ? state.creditCardDebt / state.creditLimit : 0;
  let utilScore = 0;
  if (utilization <= 0.01) utilScore = 75;
  else if (utilization <= 0.1) utilScore = 82;
  else if (utilization <= 0.3) utilScore = 48;
  else if (utilization <= 0.5) utilScore = -18;
  else if (utilization <= 0.8) utilScore = -75;
  else utilScore = -130;

  // 3. Length of Credit History (up to +48 over 27 years)
  const ageHistory = Math.min(48, (state.quarter / TOTAL_QUARTERS) * 48);

  // 4. Debt-to-Income & Payoff bonus
  const annualIncome = Math.max(1, state.monthlyIncome * 12);
  const dti = (state.creditCardDebt + state.loanDebt) / annualIncome;
  const dtiAdj = dti < 0.15 ? 20 : dti < 0.4 ? 0 : -Math.min(60, (dti - 0.4) * 80);

  const raw = 605 + paymentBoost + utilScore + ageHistory + dtiAdj;
  return Math.max(300, Math.min(850, Math.round(raw)));
}

export function evaluateMilestones(state: FinanceState): MilestoneDef[] {
  const unlocked: MilestoneDef[] = [];
  const nw = getNetWorth(state);

  const checks: Record<string, boolean> = {
    efund_1k: state.emergencyFund >= 1000,
    efund_3mo: state.emergencyFund >= state.monthlyEssentials * 3,
    debt_free:
      state.creditCardDebt <= 0 &&
      ((state.everHadCardDebt && state.quarter >= 4) || state.quarter >= 28),
    prime_credit: state.creditScore >= 750,
    invest_25k: state.indexFund >= 25000,
    networth_100k: nw >= 100000,
    networth_250k: nw >= 250000,
    age45_ready: state.quarter >= TOTAL_QUARTERS && nw >= 400000,
  };

  for (const m of MILESTONES) {
    if (!state.unlockedMilestones.includes(m.id) && checks[m.id]) {
      state.unlockedMilestones.push(m.id);
      unlocked.push(m);
    }
  }
  return unlocked;
}

export function formatCurrency(amount: number): string {
  const neg = amount < 0;
  const abs = Math.abs(Math.round(amount));
  if (abs >= 1_000_000) {
    return `${neg ? '-' : ''}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${neg ? '-' : ''}$${abs.toLocaleString('en-US')}`;
}

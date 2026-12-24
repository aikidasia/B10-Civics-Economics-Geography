import { getScenarioForQuarter } from './scenarios';
import type {
  CascadeRound,
  CreditRating,
  FiscalEventNotice,
  GameMode,
  QuarterRecord,
  SimulationState,
} from './types';

export const CAMPAIGN_QUARTERS = 8;
export const LEVER_MIN = -60;
export const LEVER_MAX = 60;
export const AUTO_STABILIZER_RATE = 0.15; // Automatic stabilizers dampen 15% of raw shock
export const DEFAULT_DEBT_TO_GDP = 145; // Sovereign default threshold (%)

export function spendingMultiplier(mpc: number): number {
  return 1 / (1 - mpc);
}

export function taxMultiplier(mpc: number): number {
  return -mpc / (1 - mpc);
}

export function computeTotalGdpImpact(deltaG: number, deltaT: number, mpc: number): number {
  return deltaG * spendingMultiplier(mpc) + deltaT * taxMultiplier(mpc);
}

export function computeCascadeRounds(
  deltaG: number,
  deltaT: number,
  mpc: number,
  startingGdp: number
): CascadeRound[] {
  const rounds: CascadeRound[] = [];
  const totalImpact = computeTotalGdpImpact(deltaG, deltaT, mpc);

  // Round 0: Initial direct spending injection + first-round household consumption from tax change
  const r0Spend = deltaG;
  const r0Tax = -mpc * deltaT;
  const r0Total = r0Spend + r0Tax;

  let cumulative = startingGdp + r0Total;
  rounds.push({
    roundIndex: 0,
    label: 'R0 Direct',
    spendingPart: r0Spend,
    taxPart: r0Tax,
    totalDelta: r0Total,
    cumulativeGdp: cumulative,
  });

  // Rounds 1..3: Induced consumption ripples
  let prevSpend = r0Spend;
  let prevTax = r0Tax;
  let summed = r0Total;

  for (let i = 1; i <= 3; i++) {
    const s = prevSpend * mpc;
    const t = prevTax * mpc;
    const tot = s + t;
    summed += tot;
    cumulative = startingGdp + summed;
    rounds.push({
      roundIndex: i,
      label: `R${i} ×MPC`,
      spendingPart: s,
      taxPart: t,
      totalDelta: tot,
      cumulativeGdp: cumulative,
    });
    prevSpend = s;
    prevTax = t;
  }

  // Round 4+: Tail geometric sum so total matches exact analytical multiplier
  const tailTotal = totalImpact - summed;
  const totalSpend = deltaG * spendingMultiplier(mpc);
  const totalTax = deltaT * taxMultiplier(mpc);
  const sumSpend = rounds.reduce((acc, r) => acc + r.spendingPart, 0);
  const sumTax = rounds.reduce((acc, r) => acc + r.taxPart, 0);

  rounds.push({
    roundIndex: 4,
    label: 'R4+ Tail',
    spendingPart: totalSpend - sumSpend,
    taxPart: totalTax - sumTax,
    totalDelta: tailTotal,
    cumulativeGdp: startingGdp + totalImpact,
  });

  return rounds;
}

export function evaluateCreditRating(debtToGdp: number): {
  rating: CreditRating;
  bondYield: number;
} {
  if (debtToGdp < 80) {
    return { rating: 'AAA', bondYield: 3.0 };
  }
  if (debtToGdp < 100) {
    return { rating: 'AA', bondYield: 4.5 };
  }
  if (debtToGdp < 120) {
    return { rating: 'BBB', bondYield: 7.0 };
  }
  return { rating: 'JUNK', bondYield: 11.5 };
}

export function ratingRank(rating: CreditRating): number {
  switch (rating) {
    case 'AAA':
      return 3;
    case 'AA':
      return 2;
    case 'BBB':
      return 1;
    case 'JUNK':
      return 0;
  }
}

export function computeQuarterlyInterest(nationalDebt: number, bondYield: number): number {
  // Semi-annualized fiscal debt-service weight so credit downgrades visibly bite
  return Math.round(nationalDebt * (bondYield / 100) * 0.5);
}

export function createInitialState(mode: GameMode, highScore: number): SimulationState {
  const scenario = getScenarioForQuarter(1);
  const autoStabilizersActive = true;
  const cushion = autoStabilizersActive ? -Math.round(scenario.rawShock * AUTO_STABILIZER_RATE) : 0;
  const netShock = scenario.rawShock + cushion;
  const startingGdp = scenario.potentialGdp + netShock;
  const nationalDebt = 650;
  const debtToGdp = (nationalDebt / startingGdp) * 100;
  const { rating, bondYield } = evaluateCreditRating(debtToGdp);
  const quarterlyInterest = computeQuarterlyInterest(nationalDebt, bondYield);

  return {
    screen: 'title',
    mode,
    phase: 'planning',
    quarter: 1,
    maxQuarters: mode === 'campaign' ? CAMPAIGN_QUARTERS : Infinity,
    scenario,

    potentialGdp: scenario.potentialGdp,
    currentGdp: startingGdp,
    startingGdp,
    autoStabilizerCushion: cushion,
    autoStabilizersActive,

    deltaG: 0,
    deltaT: 0,

    nationalDebt,
    debtToGdp,
    creditRating: rating,
    bondYield,
    quarterlyInterest,

    approval: 76,
    consecutiveRecession: 0,
    consecutiveInflation: 0,

    cascadeRounds: [],
    cascadeProgress: 0,
    cascadeDuration: 2.1,
    cascadeDisplayedGdp: startingGdp,
    cascadeActiveRound: -1,

    score: 0,
    highScore,
    manualBonusUsed: false,
    calcAidEnabled: true,
    history: [],
    debtCurve: [{ quarter: 0, debtToGdp: 65.0, rating: 'AAA' }],
    lastEvents: [],
    lastQuarterRecord: null,

    victory: false,
    endReason: '',
    finalGrade: 'B',
  };
}

export function beginQuarter(state: SimulationState, quarter: number): void {
  const scenario = getScenarioForQuarter(quarter);
  state.quarter = quarter;
  state.scenario = scenario;
  state.potentialGdp = scenario.potentialGdp;

  // Carry over a 25% momentum hangover from any unresolved previous gap
  const prevGap = state.lastQuarterRecord ? state.lastQuarterRecord.endingGap : 0;
  const carryover = Math.round(prevGap * 0.25);

  const rawCombined = scenario.rawShock + carryover;
  const cushion = state.autoStabilizersActive
    ? -Math.round(rawCombined * AUTO_STABILIZER_RATE)
    : 0;
  const netShock = rawCombined + cushion;

  state.autoStabilizerCushion = cushion;
  state.startingGdp = scenario.potentialGdp + netShock;
  state.currentGdp = state.startingGdp;
  state.cascadeDisplayedGdp = state.startingGdp;
  state.deltaG = 0;
  state.deltaT = 0;
  state.phase = 'planning';
  state.cascadeRounds = [];
  state.cascadeProgress = 0;
  state.cascadeActiveRound = -1;
  state.quarterlyInterest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
}

export function startCascade(state: SimulationState): void {
  if (state.phase !== 'planning') return;
  state.cascadeRounds = computeCascadeRounds(
    state.deltaG,
    state.deltaT,
    state.scenario.mpc,
    state.startingGdp
  );
  state.cascadeProgress = 0;
  state.cascadeActiveRound = 0;
  state.cascadeDisplayedGdp = state.startingGdp;
  state.phase = 'cascading';
}

export function stepCascade(state: SimulationState, dt: number): {
  roundAdvanced: number | null;
  finished: boolean;
} {
  if (state.phase !== 'cascading') {
    return { roundAdvanced: null, finished: false };
  }

  const prevRound = state.cascadeActiveRound;
  state.cascadeProgress = Math.min(1, state.cascadeProgress + dt / state.cascadeDuration);

  const totalRounds = state.cascadeRounds.length;
  const scaled = state.cascadeProgress * totalRounds;
  const activeIdx = Math.min(totalRounds - 1, Math.floor(scaled));
  const localT = Math.min(1, scaled - activeIdx);
  const eased = 1 - Math.pow(1 - localT, 3);

  const prevCum = activeIdx === 0 ? state.startingGdp : state.cascadeRounds[activeIdx - 1].cumulativeGdp;
  const currCum = state.cascadeRounds[activeIdx].cumulativeGdp;
  state.cascadeDisplayedGdp = prevCum + (currCum - prevCum) * eased;
  state.cascadeActiveRound = activeIdx;

  const roundAdvanced = activeIdx > prevRound ? activeIdx : null;

  if (state.cascadeProgress >= 1) {
    resolveQuarter(state);
    return { roundAdvanced, finished: true };
  }

  return { roundAdvanced, finished: false };
}

export function resolveQuarter(state: SimulationState): void {
  const mpc = state.scenario.mpc;
  const totalImpact = computeTotalGdpImpact(state.deltaG, state.deltaT, mpc);
  const endingGdp = Math.round((state.startingGdp + totalImpact) * 10) / 10;
  const startingGap = Math.round((state.startingGdp - state.potentialGdp) * 10) / 10;
  const endingGap = Math.round((endingGdp - state.potentialGdp) * 10) / 10;
  const absError = Math.abs(endingGap);

  const prevRating = state.creditRating;
  const interest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
  const deficit = state.deltaG - state.deltaT + interest;
  const nextDebt = Math.max(0, Math.round(state.nationalDebt + deficit));
  const nextDebtToGdp = Math.round((nextDebt / Math.max(400, endingGdp)) * 1000) / 10;
  const { rating: nextRating, bondYield: nextYield } = evaluateCreditRating(nextDebtToGdp);

  const events: FiscalEventNotice[] = [];
  let approvalDelta = 0;

  // 1. Output Gap Accuracy & Unrest Evaluation
  if (absError <= 5) {
    approvalDelta += 8;
    state.consecutiveRecession = 0;
    state.consecutiveInflation = 0;
    events.push({
      id: 'precision',
      title: 'Bullseye Equilibrium',
      detail: `Closed the output gap within $${absError.toFixed(1)}B of Potential GDP (+8% Approval).`,
      severity: 'positive',
    });
  } else if (absError <= 15) {
    approvalDelta += 3;
    state.consecutiveRecession = 0;
    state.consecutiveInflation = 0;
  } else if (endingGap < -15) {
    state.consecutiveRecession += 1;
    state.consecutiveInflation = 0;
    const pen = Math.min(20, Math.round(8 + (absError - 15) * 0.25));
    approvalDelta -= pen;
    if (state.consecutiveRecession >= 2) {
      approvalDelta -= 8;
      events.push({
        id: 'strikes',
        title: 'National Labor Strikes',
        detail: `Prolonged recession (${state.consecutiveRecession} quarters) sparked nationwide walkouts (-${pen + 8}% Approval).`,
        severity: 'danger',
      });
    } else {
      events.push({
        id: 'unemployment',
        title: 'Rising Unemployment',
        detail: `Economy stayed $${absError.toFixed(0)}B below potential, hurting jobs (-${pen}% Approval).`,
        severity: 'warning',
      });
    }
  } else {
    state.consecutiveInflation += 1;
    state.consecutiveRecession = 0;
    const pen = Math.min(20, Math.round(8 + (absError - 15) * 0.25));
    approvalDelta -= pen;
    if (state.consecutiveInflation >= 2) {
      approvalDelta -= 8;
      events.push({
        id: 'unrest',
        title: 'Cost-of-Living Unrest',
        detail: `Back-to-back overheating eroded household wages (-${pen + 8}% Approval).`,
        severity: 'danger',
      });
    } else {
      events.push({
        id: 'inflation',
        title: 'Price Overheating',
        detail: `Output ran $${absError.toFixed(0)}B above potential, accelerating inflation (-${pen}% Approval).`,
        severity: 'warning',
      });
    }
  }

  // 2. Credit Rating Changes & Bond Interest Spiral
  if (ratingRank(nextRating) < ratingRank(prevRating)) {
    approvalDelta -= 10;
    events.push({
      id: 'downgrade',
      title: `Credit Downgrade: ${prevRating} → ${nextRating}`,
      detail: `Debt hit ${nextDebtToGdp.toFixed(1)}% of GDP. Bond yields spiked to ${nextYield.toFixed(1)}%!`,
      severity: 'danger',
    });
  } else if (ratingRank(nextRating) > ratingRank(prevRating)) {
    approvalDelta += 5;
    events.push({
      id: 'upgrade',
      title: `Credit Upgrade: ${prevRating} → ${nextRating}`,
      detail: `Fiscal discipline lowered borrowing costs to ${nextYield.toFixed(1)}% (+5% Approval).`,
      severity: 'positive',
    });
  }

  // 3. Harsh Austerity / Capital Flight Check
  if (state.deltaG <= -35 || state.deltaT >= 35) {
    approvalDelta -= 6;
    if (nextRating === 'BBB' || nextRating === 'JUNK') {
      approvalDelta -= 4;
      events.push({
        id: 'capital_flight',
        title: 'Austerity Backlash & Capital Flight',
        detail: 'Steep fiscal shock under weak credit spooked investors and voters (-10% Approval).',
        severity: 'danger',
      });
    } else {
      events.push({
        id: 'austerity',
        title: 'Public Austerity Pushback',
        detail: 'Abrupt budget cuts or steep tax hikes strained household confidence (-6% Approval).',
        severity: 'warning',
      });
    }
  }

  // 4. Balanced Budget Multiplier Acclaim
  if (state.deltaG >= 10 && state.deltaT >= 10 && Math.abs(state.deltaG - state.deltaT) <= 5 && absError <= 15) {
    events.push({
      id: 'balanced_budget',
      title: 'Balanced-Budget Multiplier Mastery',
      detail: 'Expanded GDP with near-zero net deficit! (+120 Bonus Points)',
      severity: 'positive',
    });
  }

  // Update core state
  state.currentGdp = endingGdp;
  state.cascadeDisplayedGdp = endingGdp;
  state.nationalDebt = nextDebt;
  state.debtToGdp = nextDebtToGdp;
  state.creditRating = nextRating;
  state.bondYield = nextYield;
  state.quarterlyInterest = computeQuarterlyInterest(nextDebt, nextYield);
  state.approval = Math.max(0, Math.min(100, Math.round(state.approval + approvalDelta)));

  // Quarter Grade & Score
  let grade: QuarterRecord['grade'] = 'D';
  let basePoints = 80;
  if (absError <= 4 && nextRating !== 'JUNK') {
    grade = 'S';
    basePoints = 400;
  } else if (absError <= 10) {
    grade = 'A';
    basePoints = 310;
  } else if (absError <= 20) {
    grade = 'B';
    basePoints = 220;
  } else if (absError <= 35) {
    grade = 'C';
    basePoints = 140;
  }

  const creditBonus = ratingRank(nextRating) * 35;
  const manualBonus = !state.calcAidEnabled && absError <= 12 ? 100 : 0;
  const balancedBonus =
    state.deltaG >= 10 && state.deltaT >= 10 && Math.abs(state.deltaG - state.deltaT) <= 5 && absError <= 15
      ? 120
      : 0;
  const pointsEarned = basePoints + creditBonus + manualBonus + balancedBonus;
  state.score += pointsEarned;
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }

  const record: QuarterRecord = {
    quarter: state.quarter,
    scenarioTitle: state.scenario.title,
    mpc,
    potentialGdp: state.potentialGdp,
    startingGdp: state.startingGdp,
    endingGdp,
    startingGap,
    endingGap,
    deltaG: state.deltaG,
    deltaT: state.deltaT,
    totalMultiplierImpact: Math.round(totalImpact * 10) / 10,
    quarterlyInterest: interest,
    deficit,
    debtAfter: nextDebt,
    debtToGdpAfter: nextDebtToGdp,
    creditRatingAfter: nextRating,
    approvalAfter: state.approval,
    grade,
    pointsEarned,
    events,
  };

  state.history.push(record);
  state.debtCurve.push({
    quarter: state.quarter,
    debtToGdp: nextDebtToGdp,
    rating: nextRating,
  });
  state.lastEvents = events;
  state.lastQuarterRecord = record;
  state.phase = 'resolved';

  // Check immediate loss conditions
  if (state.approval <= 0) {
    finalizeGame(state, false, 'Vote of No Confidence: Citizen approval collapsed to 0%.');
  } else if (state.debtToGdp >= DEFAULT_DEBT_TO_GDP) {
    finalizeGame(
      state,
      false,
      `Sovereign Debt Default: Debt-to-GDP spiraled to ${state.debtToGdp.toFixed(1)}%.`
    );
  }
}

export function advanceOrFinish(state: SimulationState): boolean {
  if (state.screen !== 'playing' || state.phase !== 'resolved') return false;

  if (state.mode === 'campaign' && state.quarter >= state.maxQuarters) {
    finalizeGame(
      state,
      true,
      `Completed your ${state.maxQuarters}-quarter parliamentary mandate with ${state.creditRating} credit and ${state.approval}% approval.`
    );
    return true;
  }

  beginQuarter(state, state.quarter + 1);
  return false;
}

export function finalizeGame(state: SimulationState, victory: boolean, reason: string): void {
  state.screen = 'gameover';
  state.victory = victory;
  state.endReason = reason;

  if (!victory) {
    state.finalGrade = 'F';
    return;
  }

  const avgError =
    state.history.length > 0
      ? state.history.reduce((acc, r) => acc + Math.abs(r.endingGap), 0) / state.history.length
      : 99;

  if (avgError <= 6 && (state.creditRating === 'AAA' || state.creditRating === 'AA') && state.approval >= 75) {
    state.finalGrade = 'S';
  } else if (avgError <= 12 && state.creditRating !== 'JUNK' && state.approval >= 60) {
    state.finalGrade = 'A';
  } else if (avgError <= 20 && state.approval >= 40) {
    state.finalGrade = 'B';
  } else if (avgError <= 32) {
    state.finalGrade = 'C';
  } else {
    state.finalGrade = 'D';
  }
}

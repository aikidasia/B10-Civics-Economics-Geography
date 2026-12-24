import type {
  Cohort,
  DecadeSnapshot,
  DependencyGroup,
  DependencyRatios,
  PolicyCard,
  SectorId,
  SectorState,
  ShockEvent,
  SimState,
} from './types';

export const COHORT_LABELS = [
  '0–4', '5–9', '10–14', '15–19', '20–24', '25–29', '30–34', '35–39',
  '40–44', '45–49', '50–54', '55–59', '60–64', '65–69', '70–74', '75–79', '80+',
];

export const DTM_STAGES: { stage: number; short: string; name: string; desc: string }[] = [
  { stage: 1, short: 'S1', name: 'High Stationary', desc: 'High births & deaths; wide base' },
  { stage: 2, short: 'S2', name: 'Early Expanding', desc: 'Deaths fall fast; youth bulge grows' },
  { stage: 3, short: 'S3', name: 'Late Expanding', desc: 'Births decline; working-age boom' },
  { stage: 4, short: 'S4', name: 'Low Stationary', desc: 'Low births & deaths; balanced column' },
  { stage: 5, short: 'S5', name: 'Declining / Aging', desc: 'Ultra-low births; inverted top-heavy' },
];

export const POLICY_CATALOG: PolicyCard[] = [
  {
    id: 'clean_water',
    title: 'Clean Water & Sanitation',
    tag: 'Public Health',
    minStage: 1,
    maxStage: 3,
    summary: 'Modern municipal waterworks slash childhood mortality and launch Stage 2 growth.',
    impactBadges: ['Deaths -9/1k', 'Life Exp +6y', 'Youth Surge'],
    effect: { cdrDelta: -9.5, lifeExpDelta: 6 },
  },
  {
    id: 'vaccine_rollout',
    title: 'National Vaccine Rollout',
    tag: 'Public Health',
    minStage: 1,
    maxStage: 3,
    summary: 'Nationwide immunization programs dramatically raise survival across all age brackets.',
    impactBadges: ['Deaths -7/1k', 'Life Exp +5y', 'Health +10%'],
    effect: { cdrDelta: -7.0, lifeExpDelta: 5, sectorBoost: { sector: 'healthcare', percent: 0.1 } },
  },
  {
    id: 'girls_education',
    title: "Girls' Secondary Education",
    tag: 'Social Reform',
    minStage: 1,
    maxStage: 4,
    summary: 'Universal secondary schooling for girls lowers fertility rates and grows future GDP.',
    impactBadges: ['Births -8/1k', '+1 Budget/Decade', 'Schools +12%'],
    effect: { cbrDelta: -8.0, budgetBonus: 1, sectorBoost: { sector: 'schools', percent: 0.12 } },
  },
  {
    id: 'family_planning',
    title: 'Maternal & Family Clinics',
    tag: 'Healthcare',
    minStage: 2,
    maxStage: 4,
    summary: 'Accessible reproductive healthcare moderates rapid birth booms and stabilizes families.',
    impactBadges: ['Births -7/1k', 'Deaths -2/1k', 'Health +10%'],
    effect: { cbrDelta: -7.0, cdrDelta: -2.0, lifeExpDelta: 2, sectorBoost: { sector: 'healthcare', percent: 0.1 } },
  },
  {
    id: 'urbanization',
    title: 'Urban Transit & Housing',
    tag: 'Economy',
    minStage: 2,
    maxStage: 5,
    summary: 'Rapid urbanization shifts labor into industry, lowering birth rates and expanding jobs.',
    impactBadges: ['Births -6/1k', 'Jobs +18%', '+1 Budget/Decade'],
    effect: { cbrDelta: -6.0, budgetBonus: 1, sectorBoost: { sector: 'jobs', percent: 0.18 } },
  },
  {
    id: 'stem_academies',
    title: 'STEM & Research Grants',
    tag: 'Innovation',
    minStage: 2,
    maxStage: 5,
    summary: 'High-tech universities retain domestic talent and shield against skilled worker emigration.',
    impactBadges: ['Brain Drain -55%', 'Jobs +14%', 'Schools +10%'],
    effect: {
      brainDrainShield: 0.55,
      sectorBoost: { sector: 'jobs', percent: 0.14 },
    },
  },
  {
    id: 'geriatric_care',
    title: 'Geriatric Medicine Network',
    tag: 'Longevity',
    minStage: 3,
    maxStage: 5,
    summary: 'Advanced eldercare extends healthy life expectancy and expands hospital capacity.',
    impactBadges: ['Life Exp +6y', 'Deaths -2/1k', 'Health +22%'],
    effect: { lifeExpDelta: 6, cdrDelta: -2.0, sectorBoost: { sector: 'healthcare', percent: 0.22 } },
  },
  {
    id: 'automation_pension',
    title: 'Automation & Pension Fund',
    tag: 'Fiscal Reform',
    minStage: 3,
    maxStage: 5,
    summary: 'Productivity gains and sovereign funds sustain retirees as the workforce shrinks.',
    impactBadges: ['Health/Pension +28%', '+2 Budget/Decade'],
    effect: { budgetBonus: 2, sectorBoost: { sector: 'healthcare', percent: 0.28 } },
  },
  {
    id: 'childcare_grants',
    title: 'Universal Childcare Credits',
    tag: 'Family Policy',
    minStage: 4,
    maxStage: 5,
    summary: 'Subsidized childcare supports young families, gently lifting ultra-low birth rates.',
    impactBadges: ['Births +3.5/1k', 'Schools +15%'],
    effect: { cbrDelta: 3.5, sectorBoost: { sector: 'schools', percent: 0.15 } },
  },
  {
    id: 'skilled_immigration',
    title: 'Skilled Talent Compact',
    tag: 'Labor Policy',
    minStage: 3,
    maxStage: 5,
    summary: 'Welcomes young professionals (ages 20–39) to rebalance an aging workforce.',
    impactBadges: ['20–39 Cohort +10%', 'Jobs +12%'],
    effect: { workingInflowPct: 0.1, sectorBoost: { sector: 'jobs', percent: 0.12 } },
  },
];

export function groupForCohort(index: number): DependencyGroup {
  if (index <= 2) return 'youth';     // 0-4, 5-9, 10-14
  if (index <= 12) return 'working';  // 15-64
  return 'elderly';                   // 65+
}

export function cloneCohorts(cohorts: Cohort[]): Cohort[] {
  return cohorts.map((c) => ({ ...c }));
}

export function createInitialCohorts(): Cohort[] {
  // Stage 1 wide-base rapid-mortality pyramid (~18.5M total = 18,500 thousands)
  const baseDistribution = [
    1720, 1450, 1240, 1070, 930, 810, 700, 600,
    510, 425, 345, 270, 200, 138, 86, 48, 28,
  ];
  return COHORT_LABELS.map((label, index) => {
    const half = baseDistribution[index];
    // Slight realistic sex ratio: slightly more male births, slightly higher female longevity
    const maleFactor = index < 4 ? 1.025 : index > 11 ? 0.88 : 1.0;
    const femaleFactor = index < 4 ? 0.975 : index > 11 ? 1.12 : 1.0;
    return {
      index,
      label,
      minAge: index * 5,
      maxAge: index === 16 ? 100 : index * 5 + 4,
      group: groupForCohort(index),
      male: Math.round(half * maleFactor),
      female: Math.round(half * femaleFactor),
    };
  });
}

export function computeGroupTotals(cohorts: Cohort[]): {
  youth: number;
  working: number;
  elderly: number;
  total: number;
} {
  let youth = 0;
  let working = 0;
  let elderly = 0;
  for (const c of cohorts) {
    const sum = c.male + c.female;
    if (c.group === 'youth') youth += sum;
    else if (c.group === 'working') working += sum;
    else elderly += sum;
  }
  return { youth, working, elderly, total: youth + working + elderly };
}

export function computeDependency(cohorts: Cohort[]): DependencyRatios {
  const { youth, working, elderly } = computeGroupTotals(cohorts);
  const denom = Math.max(working, 1);
  const y = (youth / denom) * 100;
  const e = (elderly / denom) * 100;
  return {
    youth: Math.round(y * 10) / 10,
    elderly: Math.round(e * 10) / 10,
    total: Math.round((y + e) * 10) / 10,
  };
}

export function classifyDtmStage(cbr: number, cdr: number, cohorts: Cohort[]): { stage: number; name: string } {
  const { elderly, total } = computeGroupTotals(cohorts);
  const elderlyShare = elderly / Math.max(total, 1);

  let stage = 1;
  if (cbr >= 26 && cdr >= 23) {
    stage = 1;
  } else if (cbr >= 25) {
    stage = 2;
  } else if (cbr >= 15) {
    stage = 3;
  } else if (cbr >= 10.5 && elderlyShare < 0.21) {
    stage = 4;
  } else {
    stage = 5;
  }
  const info = DTM_STAGES[stage - 1];
  return { stage, name: info.name };
}

/**
 * Advances cohorts by 5 years (one 5-year bracket step).
 * Calling twice advances one 10-year decade.
 */
function stepCohortsFiveYears(cohorts: Cohort[], cbr: number, cdr: number, lifeExp: number): Cohort[] {
  const next = cloneCohorts(cohorts);
  const { total } = computeGroupTotals(cohorts);

  // Survival curve driven by CDR and life expectancy
  // Higher CDR penalizes infancy and all ages; higher lifeExp lifts 60+ survival
  const cdrNorm = Math.max(0, Math.min(1, (cdr - 6) / 30)); // 0 = very low mortality, 1 = high mortality
  const lifeBonus = Math.max(-0.15, Math.min(0.28, (lifeExp - 55) / 110));

  function survival5y(ageIdx: number, isFemale: boolean): number {
    const sexBonus = isFemale ? 0.012 : 0;
    if (ageIdx === 0) return Math.min(0.992, 0.96 - cdrNorm * 0.14 + sexBonus);
    if (ageIdx <= 4) return Math.min(0.996, 0.985 - cdrNorm * 0.055 + sexBonus);
    if (ageIdx <= 9) return Math.min(0.993, 0.978 - cdrNorm * 0.065 + sexBonus);
    if (ageIdx === 10) return Math.min(0.985, 0.955 - cdrNorm * 0.08 + lifeBonus * 0.12 + sexBonus);
    if (ageIdx === 11) return Math.min(0.975, 0.925 - cdrNorm * 0.09 + lifeBonus * 0.2 + sexBonus);
    if (ageIdx === 12) return Math.min(0.96, 0.88 - cdrNorm * 0.1 + lifeBonus * 0.3 + sexBonus);
    if (ageIdx === 13) return Math.min(0.93, 0.81 - cdrNorm * 0.11 + lifeBonus * 0.4 + sexBonus);
    if (ageIdx === 14) return Math.min(0.88, 0.72 - cdrNorm * 0.12 + lifeBonus * 0.48 + sexBonus);
    if (ageIdx === 15) return Math.min(0.80, 0.58 - cdrNorm * 0.12 + lifeBonus * 0.55 + sexBonus);
    // 80+ retention
    return Math.min(0.62, 0.36 - cdrNorm * 0.1 + lifeBonus * 0.52 + sexBonus);
  }

  // Shift cohorts upward by 1 bracket (5 years)
  // Top bracket 80+ accumulates survivors from 75-79 and retained 80+
  next[16].male = Math.round(
    cohorts[15].male * survival5y(15, false) + cohorts[16].male * survival5y(16, false)
  );
  next[16].female = Math.round(
    cohorts[15].female * survival5y(15, true) + cohorts[16].female * survival5y(16, true)
  );

  for (let i = 15; i >= 1; i--) {
    next[i].male = Math.round(cohorts[i - 1].male * survival5y(i - 1, false));
    next[i].female = Math.round(cohorts[i - 1].female * survival5y(i - 1, true));
  }

  // Births over 5 years: (CBR / 1000) * totalPop * 5, scaled slightly by share of reproductive-age women (15-44)
  let fertileWomen = 0;
  for (let i = 3; i <= 8; i++) fertileWomen += cohorts[i].female;
  const fertileShare = fertileWomen / Math.max(total, 1);
  const fertileMultiplier = Math.max(0.62, Math.min(1.38, fertileShare / 0.22));
  const fiveYearBirths = (cbr / 1000) * total * 5 * fertileMultiplier;
  const infantSurv = Math.min(0.99, 0.97 - cdrNorm * 0.12);
  const survivingBirths = fiveYearBirths * infantSurv;

  next[0].male = Math.max(40, Math.round(survivingBirths * 0.51));
  next[0].female = Math.max(40, Math.round(survivingBirths * 0.49));

  return next;
}

/**
 * Natural secular demographic drift per decade so the nation naturally progresses
 * through DTM Stages 1->5 across the century, accelerated or shaped by player policies.
 */
function driftRatesForNextDecade(cbr: number, cdr: number, lifeExp: number, nextRound: number): {
  cbr: number;
  cdr: number;
  lifeExp: number;
} {
  let nextCbr = cbr;
  let nextCdr = cdr;
  let nextLife = lifeExp;

  // Early decades: mortality drops first (Stage 1 -> Stage 2)
  if (nextRound <= 3) {
    nextCdr = Math.max(7.5, cdr - 5.2);
    nextCbr = Math.max(10, cbr - 1.5);
    nextLife = Math.min(86, lifeExp + 4.2);
  } else if (nextRound <= 6) {
    // Mid-century: fertility begins falling (Stage 2 -> Stage 3 -> Stage 4)
    nextCdr = Math.max(6.8, cdr - 2.0);
    nextCbr = Math.max(8.5, cbr - 5.2);
    nextLife = Math.min(87, lifeExp + 3.2);
  } else {
    // Late century: aging & low fertility (Stage 4 -> Stage 5)
    nextCdr = Math.min(12.5, Math.max(7.5, cdr + 0.5));
    nextCbr = Math.max(7.2, cbr - 2.8);
    nextLife = Math.min(89, lifeExp + 2.0);
  }

  return {
    cbr: Math.round(nextCbr * 10) / 10,
    cdr: Math.round(nextCdr * 10) / 10,
    lifeExp: Math.round(nextLife * 10) / 10,
  };
}

export function projectCohorts(
  cohorts: Cohort[],
  cbr: number,
  cdr: number,
  lifeExp: number,
  currentRound: number,
  decadesAhead: number
): Cohort[] {
  let simCohorts = cloneCohorts(cohorts);
  let rCbr = cbr;
  let rCdr = cdr;
  let rLife = lifeExp;

  for (let d = 1; d <= decadesAhead; d++) {
    const drifted = driftRatesForNextDecade(rCbr, rCdr, rLife, currentRound + d);
    rCbr = drifted.cbr;
    rCdr = drifted.cdr;
    rLife = drifted.lifeExp;
    simCohorts = stepCohortsFiveYears(simCohorts, rCbr, rCdr, rLife);
    simCohorts = stepCohortsFiveYears(simCohorts, rCbr, rCdr, rLife);
  }
  return simCohorts;
}

// Capacity gained per 1 budget point (in thousands of citizens served)
export const CAPACITY_PER_POINT: Record<SectorId, number> = {
  schools: 1150,
  jobs: 2400,
  healthcare: 650,
};

export function refreshForecastAndSectors(state: SimState): void {
  const proj10 = projectCohorts(state.cohorts, state.cbr, state.cdr, state.lifeExp, state.round, 1);
  const proj20 = projectCohorts(state.cohorts, state.cbr, state.cdr, state.lifeExp, state.round, 2);
  state.forecast20y = proj20;

  const nowTotals = computeGroupTotals(state.cohorts);
  const t10 = computeGroupTotals(proj10);
  const t20 = computeGroupTotals(proj20);

  state.totalPop = nowTotals.total;
  state.dependency = computeDependency(state.cohorts);
  const stageInfo = classifyDtmStage(state.cbr, state.cdr, state.cohorts);
  state.dtmStage = stageInfo.stage;
  state.dtmStageName = stageInfo.name;

  const map: Record<SectorId, { now: number; d10: number; d20: number }> = {
    schools: { now: nowTotals.youth, d10: t10.youth, d20: t20.youth },
    jobs: { now: nowTotals.working, d10: t10.working, d20: t20.working },
    healthcare: { now: nowTotals.elderly, d10: t10.elderly, d20: t20.elderly },
  };

  for (const id of ['schools', 'jobs', 'healthcare'] as SectorId[]) {
    const s = state.sectors[id];
    s.demandNow = map[id].now;
    s.demand10y = map[id].d10;
    s.demand20y = map[id].d20;
    s.utilization = s.demandNow / Math.max(s.capacity, 1);
    s.overloaded = s.utilization > 1.05;
  }
}

export function createInitialState(bestScore = 0, bestGrade = '—'): SimState {
  const cohorts = createInitialCohorts();
  const cbr = 38.0;
  const cdr = 29.5;
  const lifeExp = 44.0;
  const totals = computeGroupTotals(cohorts);

  const sectors: Record<SectorId, SectorState> = {
    schools: {
      id: 'schools',
      name: 'Schools',
      targetGroup: 'youth',
      groupLabel: 'Youth 0–14',
      capacity: Math.round(totals.youth * 1.12),
      pending10y: 0,
      pending20y: 0,
      allocatedThisRound: 0,
      demandNow: totals.youth,
      demand10y: totals.youth,
      demand20y: totals.youth,
      utilization: 0.89,
      overloaded: false,
    },
    jobs: {
      id: 'jobs',
      name: 'Jobs & Industry',
      targetGroup: 'working',
      groupLabel: 'Working 15–64',
      capacity: Math.round(totals.working * 1.12),
      pending10y: 0,
      pending20y: 0,
      allocatedThisRound: 0,
      demandNow: totals.working,
      demand10y: totals.working,
      demand20y: totals.working,
      utilization: 0.89,
      overloaded: false,
    },
    healthcare: {
      id: 'healthcare',
      name: 'Healthcare & Pensions',
      targetGroup: 'elderly',
      groupLabel: 'Elderly 65+',
      capacity: Math.round(totals.elderly * 1.25),
      pending10y: 0,
      pending20y: 0,
      allocatedThisRound: 0,
      demandNow: totals.elderly,
      demand10y: totals.elderly,
      demand20y: totals.elderly,
      utilization: 0.8,
      overloaded: false,
    },
  };

  const state: SimState = {
    screen: 'title',
    year: 1950,
    round: 1,
    maxRounds: 10,
    cohorts,
    displayCohorts: cloneCohorts(cohorts),
    forecast20y: cloneCohorts(cohorts),
    cbr,
    cdr,
    lifeExp,
    dtmStage: 1,
    dtmStageName: 'High Stationary',
    totalPop: totals.total,
    dependency: computeDependency(cohorts),
    stability: 78,
    score: 0,
    budgetTotal: 10,
    budgetRemaining: 10,
    budgetBonusPermanent: 0,
    brainDrainShield: 0,
    sectors,
    enactedPolicies: [],
    availablePolicies: [],
    activeEvent: null,
    history: [],
    showForecastOverlay: true,
    hoveredCohortIndex: null,
    selectedCohortIndex: null,
    lastRoundReport: '1950 Baseline: Allocate planning points for the next 20-year demographic wave.',
    crisisEnded: false,
    bestScore,
    bestGrade,
    onboardingDismissed: false,
  };

  refreshForecastAndSectors(state);
  state.history.push(makeSnapshot(state));
  return state;
}

export function makeSnapshot(state: SimState): DecadeSnapshot {
  return {
    year: state.year,
    round: state.round,
    totalPop: state.totalPop,
    cbr: state.cbr,
    cdr: state.cdr,
    lifeExp: state.lifeExp,
    dtmStage: state.dtmStage,
    stability: state.stability,
    dependency: { ...state.dependency },
  };
}

export function allocateSector(state: SimState, sectorId: SectorId, delta: number): boolean {
  if (state.screen !== 'playing') return false;
  const s = state.sectors[sectorId];
  if (delta > 0 && state.budgetRemaining <= 0) return false;
  if (delta < 0 && s.allocatedThisRound <= 0) return false;
  s.allocatedThisRound += delta;
  state.budgetRemaining -= delta;
  return true;
}

function choosePoliciesForRound(state: SimState): PolicyCard[] {
  const remaining = POLICY_CATALOG.filter((p) => !state.enactedPolicies.includes(p.id));
  const stageMatched = remaining.filter(
    (p) => state.dtmStage >= p.minStage && state.dtmStage <= p.maxStage
  );
  const pool = stageMatched.length >= 3 ? stageMatched : remaining;
  // Deterministic yet varied selection based on round
  const picked: PolicyCard[] = [];
  const copy = [...pool];
  while (picked.length < 3 && copy.length > 0) {
    const idx = (state.round * 7 + picked.length * 3) % copy.length;
    picked.push(copy.splice(idx, 1)[0]);
  }
  return picked;
}

function maybeTriggerShockEvent(state: SimState): ShockEvent | null {
  // Scripted realistic demographic shocks at key decades
  if (state.year === 1970) {
    // Post-war / Development Baby Boom
    state.cohorts[0].male = Math.round(state.cohorts[0].male * 1.24);
    state.cohorts[0].female = Math.round(state.cohorts[0].female * 1.24);
    return {
      id: 'baby_boom',
      title: 'Generational Baby Boom',
      badge: 'DEMOGRAPHIC SURGE',
      tone: 'mixed',
      description:
        'Rising optimism and improved maternal health sparked a sudden surge in births. Expect a sharp wave hitting Schools now and Jobs in 20 years.',
      impactSummary: 'Age 0–4 cohort +24% immediately',
      yearTriggered: state.year,
    };
  }

  if (state.year === 1990) {
    // Skilled Worker Emigration (Brain Drain)
    const shrink = 0.16 * (1 - state.brainDrainShield);
    for (let i = 4; i <= 7; i++) {
      // Ages 20-39
      state.cohorts[i].male = Math.round(state.cohorts[i].male * (1 - shrink));
      state.cohorts[i].female = Math.round(state.cohorts[i].female * (1 - shrink));
    }
    const pctText = Math.round(shrink * 100);
    return {
      id: 'brain_drain',
      title: 'Skilled Worker Emigration (Brain Drain)',
      badge: 'LABOR SHOCK',
      tone: 'warning',
      description:
        state.brainDrainShield > 0
          ? `Global competition drew young professionals abroad, though your STEM & Research Grants cut losses in half.`
          : `Foreign tech hubs recruited thousands of young adults (ages 20–39), shrinking your working-age base and raising dependency ratios.`,
      impactSummary: `Ages 20–39 shrunk by -${pctText}%`,
      yearTriggered: state.year,
    };
  }

  if (state.year === 2020) {
    // Longevity Breakthrough
    state.lifeExp = Math.min(91, Math.round((state.lifeExp + 4.5) * 10) / 10);
    for (let i = 13; i <= 16; i++) {
      state.cohorts[i].male = Math.round(state.cohorts[i].male * 1.18);
      state.cohorts[i].female = Math.round(state.cohorts[i].female * 1.18);
    }
    return {
      id: 'longevity_leap',
      title: 'Longevity Breakthrough',
      badge: 'MEDICAL LEAP',
      tone: 'positive',
      description:
        'Breakthrough cardiovascular and preventative therapies extend lifespans dramatically. Elderly cohorts swell—prepare Healthcare & Pensions!',
      impactSummary: 'Life Exp +4.5y · Ages 65+ increased +18%',
      yearTriggered: state.year,
    };
  }

  return null;
}

export function advanceDecade(state: SimState): {
  overloadedSectors: SectorId[];
  triggeredEvent: ShockEvent | null;
  ended: boolean;
} {
  // 1. Apply infrastructure build pipeline:
  // Each point invested this round delivers 45% immediately (next decade) and 55% in 20 years
  for (const id of ['schools', 'jobs', 'healthcare'] as SectorId[]) {
    const s = state.sectors[id];
    const added = s.allocatedThisRound * CAPACITY_PER_POINT[id];
    const immediate = Math.round(added * 0.45);
    const delayed = Math.round(added * 0.55);

    // Subtle depreciation (3%) so idle infrastructure ages realistically
    s.capacity = Math.round(s.capacity * 0.97 + s.pending10y + immediate);
    s.pending10y = s.pending20y + delayed;
    s.pending20y = 0;
    s.allocatedThisRound = 0;
  }

  // 2. Advance time & drift vital rates
  state.year += 10;
  state.round += 1;

  const drifted = driftRatesForNextDecade(state.cbr, state.cdr, state.lifeExp, state.round);
  state.cbr = drifted.cbr;
  state.cdr = drifted.cdr;
  state.lifeExp = drifted.lifeExp;

  // 3. Step population cohorts twice (2 × 5 years = 10 years)
  state.cohorts = stepCohortsFiveYears(state.cohorts, state.cbr, state.cdr, state.lifeExp);
  state.cohorts = stepCohortsFiveYears(state.cohorts, state.cbr, state.cdr, state.lifeExp);

  // 4. Maybe trigger a dramatic demographic event
  const triggeredEvent = maybeTriggerShockEvent(state);
  state.activeEvent = triggeredEvent;

  // 5. Recompute totals, dependency ratios, DTM stage, and sector utilizations
  refreshForecastAndSectors(state);

  // 6. Score & Stability evaluation
  const overloadedSectors: SectorId[] = [];
  let stabilityDelta = 0;
  let roundScore = 0;

  for (const id of ['schools', 'jobs', 'healthcare'] as SectorId[]) {
    const s = state.sectors[id];
    if (s.utilization > 1.05) {
      overloadedSectors.push(id);
      const excess = s.utilization - 1.05;
      const penalty = Math.min(18, Math.ceil(excess * 38) + 4);
      stabilityDelta -= penalty;
    } else if (s.utilization >= 0.72) {
      // Sweet spot: efficient planning without massive waste
      stabilityDelta += 2.5;
      roundScore += 120;
    } else {
      stabilityDelta += 1.5;
      roundScore += 85;
    }
  }

  if (overloadedSectors.length === 0) {
    roundScore += 150; // All sectors balanced bonus
  }

  // Demographic dividend bonus: healthy total dependency ratio (< 65) adds extra budget & score
  const dividendBonus = state.dependency.total < 62 ? 2 : state.dependency.total < 75 ? 1 : 0;
  roundScore += dividendBonus * 45;

  state.stability = Math.max(0, Math.min(100, Math.round(state.stability + stabilityDelta)));
  state.score += Math.round(roundScore * (0.6 + state.stability / 160));

  // Next round budget
  state.budgetTotal = Math.min(16, 10 + dividendBonus + state.budgetBonusPermanent);
  state.budgetRemaining = state.budgetTotal;

  // Build concise decade report
  if (overloadedSectors.length === 0) {
    state.lastRoundReport = `${state.year}: All sectors balanced! Stability ${stabilityDelta >= 0 ? '+' : ''}${Math.round(stabilityDelta)}%${dividendBonus > 0 ? ` · Demographic Dividend (+${dividendBonus} pts)` : ''}.`;
  } else {
    const names = overloadedSectors.map((id) => state.sectors[id].name).join(' & ');
    state.lastRoundReport = `${state.year}: ${names} overloaded! Stability ${Math.round(stabilityDelta)}%.`;
  }

  state.history.push(makeSnapshot(state));

  // 7. Check end conditions
  if (state.stability <= 0) {
    state.crisisEnded = true;
    state.screen = 'gameover';
    return { overloadedSectors, triggeredEvent, ended: true };
  }

  if (state.year >= 2050) {
    state.screen = 'gameover';
    return { overloadedSectors, triggeredEvent, ended: true };
  }

  // 8. Transition to Event modal (if any) or Policy Reform modal
  state.availablePolicies = choosePoliciesForRound(state);
  if (triggeredEvent) {
    state.screen = 'event';
  } else if (state.availablePolicies.length > 0) {
    state.screen = 'policy';
  } else {
    state.screen = 'playing';
  }

  return { overloadedSectors, triggeredEvent, ended: false };
}

export function applyPolicy(state: SimState, policyId: string): PolicyCard | null {
  const card = state.availablePolicies.find((p) => p.id === policyId);
  if (!card) return null;

  state.enactedPolicies.push(card.id);
  const eff = card.effect;

  if (eff.cbrDelta) {
    state.cbr = Math.max(6.5, Math.min(44, Math.round((state.cbr + eff.cbrDelta) * 10) / 10));
  }
  if (eff.cdrDelta) {
    state.cdr = Math.max(5.5, Math.min(36, Math.round((state.cdr + eff.cdrDelta) * 10) / 10));
  }
  if (eff.lifeExpDelta) {
    state.lifeExp = Math.min(92, Math.round((state.lifeExp + eff.lifeExpDelta) * 10) / 10);
  }
  if (eff.budgetBonus) {
    state.budgetBonusPermanent += eff.budgetBonus;
    state.budgetTotal = Math.min(16, state.budgetTotal + eff.budgetBonus);
    state.budgetRemaining = Math.min(16, state.budgetRemaining + eff.budgetBonus);
  }
  if (eff.sectorBoost) {
    const s = state.sectors[eff.sectorBoost.sector];
    s.capacity = Math.round(s.capacity * (1 + eff.sectorBoost.percent));
  }
  if (eff.brainDrainShield) {
    state.brainDrainShield = Math.min(0.8, state.brainDrainShield + eff.brainDrainShield);
  }
  if (eff.workingInflowPct) {
    for (let i = 4; i <= 7; i++) {
      state.cohorts[i].male = Math.round(state.cohorts[i].male * (1 + eff.workingInflowPct));
      state.cohorts[i].female = Math.round(state.cohorts[i].female * (1 + eff.workingInflowPct));
    }
  }

  state.score += 100;
  refreshForecastAndSectors(state);
  state.lastRoundReport = `Policy Enacted: ${card.title}. Forecast updated for ${state.year + 20}.`;
  state.screen = 'playing';
  return card;
}

export function computeFinalGrade(state: SimState): { grade: string; verdict: string } {
  if (state.crisisEnded) {
    return {
      grade: 'D',
      verdict: 'Infrastructure collapsed under unaddressed demographic strain before 2050.',
    };
  }
  const avgStability =
    state.history.reduce((acc, h) => acc + h.stability, 0) / Math.max(state.history.length, 1);

  if (state.score >= 4300 && avgStability >= 76) {
    return {
      grade: 'S',
      verdict: 'Master Demographer! Your 20-year foresight guided the nation smoothly across all DTM transitions.',
    };
  }
  if (state.score >= 3500 && avgStability >= 65) {
    return {
      grade: 'A',
      verdict: 'Exemplary Planning! Schools, jobs, and eldercare kept pace with every generational wave.',
    };
  }
  if (state.score >= 2700 && avgStability >= 50) {
    return {
      grade: 'B',
      verdict: 'Solid Stewardship. A few infrastructure bottlenecks appeared, but national stability held firm.',
    };
  }
  return {
    grade: 'C',
    verdict: 'Turbulent Century. Sudden youth bulges and aging cohorts strained public capacity.',
  };
}

export function formatPop(thousands: number): string {
  if (thousands >= 1000) {
    return `${(thousands / 1000).toFixed(2)}M`;
  }
  return `${Math.round(thousands)}K`;
}

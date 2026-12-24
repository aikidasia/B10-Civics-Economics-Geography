import {
  BudgetMetrics,
  BuildingHealth,
  CivicEmergency,
  DepartmentId,
  DepartmentMeta,
  PolicyId,
  PolicyMeta,
  SimState,
  YearReport,
} from './types';

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    id: 'schools',
    name: 'Public Schools',
    shortName: 'Schools',
    color: '#f59e0b',
    baseNeed: 10.0,
    description: 'Drives family growth, student outcomes, and unlocks State Education Grant bonuses.',
    underfundWarning: 'Crowded classrooms hurt approval and slow city growth.',
    spriteKey: 'building_school',
  },
  {
    id: 'transit',
    name: 'Transit Hub',
    shortName: 'Transit',
    color: '#0ea5e9',
    baseNeed: 6.5,
    description: 'Keeps commuters moving and boosts downtown retail sales tax revenue.',
    underfundWarning: 'Bus delays cool downtown retail and frustrate commuters.',
    spriteKey: 'building_transit',
  },
  {
    id: 'fireEms',
    name: 'Fire & EMS',
    shortName: 'Fire/EMS',
    color: '#ef4444',
    baseNeed: 6.0,
    description: 'Fast emergency response lowers damage from winter storms and civic crises.',
    underfundWarning: 'Slow response times make emergencies far more costly.',
    spriteKey: 'building_fire_ems',
  },
  {
    id: 'libraries',
    name: 'Public Libraries',
    shortName: 'Libraries',
    color: '#8b5cf6',
    baseNeed: 3.5,
    description: 'Affordable community anchor that lifts morale and softens tax frustration.',
    underfundWarning: 'Shorter hours upset families, seniors, and students.',
    spriteKey: 'building_library',
  },
  {
    id: 'waterPipes',
    name: 'Water Pipes',
    shortName: 'Water',
    color: '#14b8a6',
    baseNeed: 5.5,
    description: 'Maintains aging water mains and filtration to prevent costly pipe bursts.',
    underfundWarning: 'Underfunding triggers expensive pipe bursts next year!',
    spriteKey: 'building_water_works',
  },
];

export const POLICIES: PolicyMeta[] = [
  {
    id: 'greenInitiatives',
    name: 'Green Initiatives',
    unlockYear: 2,
    unlockPop: 46500,
    description: 'Weatherizes civic buildings & adds solar microgrids: -35% Winter Storm costs, +$1.8M/yr Green State Grant, +3 approval/yr. Upkeep: $1.2M/yr.',
    annualCost: 1.2,
  },
  {
    id: 'megaprojectGrants',
    name: 'Megaproject Grants',
    unlockYear: 3,
    unlockPop: 49500,
    description: 'Unlocks +$4.5M/yr in matching State Infrastructure Grants whenever Public Schools and Transit are funded at 85%+.',
    annualCost: 0.8,
  },
  {
    id: 'austerityMeasures',
    name: 'Austerity Measures',
    unlockYear: 2,
    unlockPop: 45000,
    description: 'Emergency belt-tightening: cuts department baseline needs by 12% to balance tight budgets, at the cost of -5 approval/yr and slower growth.',
    annualCost: 0.0,
  },
];

const EMERGENCY_POOL: CivicEmergency[] = [
  {
    id: 'bridge_crack',
    title: 'Riverfront Bridge Fracture',
    description: 'Inspectors found a structural crack on the commuter bridge. Immediate shoring is required to keep buses and trucks rolling.',
    cost: 4.2,
    affectedDept: 'transit',
    approvalPenaltyIfCut: 9,
  },
  {
    id: 'grid_transformer',
    title: 'Substation Transformer Failure',
    description: 'A peak-load surge knocked out a downtown electrical transformer, threatening school heating and streetlights.',
    cost: 3.8,
    affectedDept: 'fireEms',
    approvalPenaltyIfCut: 8,
  },
  {
    id: 'flu_surge',
    title: 'Winter EMS & Clinic Surge',
    description: 'A regional flu wave spiked ambulance calls across town, straining Fire/EMS overtime and medical supplies.',
    cost: 3.5,
    affectedDept: 'fireEms',
    approvalPenaltyIfCut: 9,
  },
  {
    id: 'roof_storm',
    title: 'Civic Roof Wind Damage',
    description: 'High gusts tore tiles off the Public Library and Elementary wings, needing rapid waterproofing before rain arrives.',
    cost: 3.2,
    affectedDept: 'libraries',
    approvalPenaltyIfCut: 7,
  },
  {
    id: 'main_valve',
    title: 'Pumping Station Valve Rupture',
    description: 'A high-pressure main valve failed at the Water Works, requiring overnight replacement crews.',
    cost: 4.5,
    affectedDept: 'waterPipes',
    approvalPenaltyIfCut: 10,
  },
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function getWinterForecast(year: number): { severity: 'mild' | 'moderate' | 'severe'; baseCost: number } {
  // Predictable seasonal pattern so players can plan reserves!
  if (year === 1) return { severity: 'mild', baseCost: 0.0 };
  if (year % 2 === 0) {
    // Even years bring noticeable winter storm surges
    const cost = round1(2.2 + Math.min(year, 10) * 0.45);
    return { severity: year >= 4 ? 'severe' : 'moderate', baseCost: cost };
  }
  return { severity: 'moderate', baseCost: round1(1.0 + year * 0.15) };
}

export function createInitialState(bestScore = 0): SimState {
  const winter = getWinterForecast(1);
  return {
    screen: 'title',
    year: 1,
    maxYears: 8,
    endlessMode: false,
    population: 45000,
    approval: 72,
    reserves: 6.0,
    propertyTaxRate: 1.4,
    salesTaxRate: 4.0,
    allocations: {
      schools: 10.0,
      transit: 6.5,
      fireEms: 6.0,
      libraries: 3.5,
      waterPipes: 5.5,
    },
    activePolicies: {
      greenInitiatives: false,
      megaprojectGrants: false,
      austerityMeasures: false,
    },
    unlockedPolicies: {
      greenInitiatives: false,
      megaprojectGrants: false,
      austerityMeasures: false,
    },
    debtYearsRemaining: 0,
    debtAnnualPayment: 0,
    winterSeverity: winter.severity,
    winterBaseCost: winter.baseCost,
    pipeUnderfundCarryover: 0,
    pipeBurstActive: false,
    pendingEmergency: null,
    lastReport: null,
    score: 0,
    bestScore,
    selectedDept: null,
    gameOverReason: '',
  };
}

export function computeMetrics(state: SimState): BudgetMetrics {
  const popScale = state.population / 45000;
  const austerityFactor = state.activePolicies.austerityMeasures ? 0.88 : 1.0;

  const departmentNeeds: Record<DepartmentId, number> = {
    schools: round1(10.0 * popScale * austerityFactor),
    transit: round1(6.5 * popScale * austerityFactor),
    fireEms: round1(6.0 * popScale * austerityFactor),
    libraries: round1(3.5 * popScale * austerityFactor),
    waterPipes: round1(5.5 * popScale * austerityFactor),
  };

  const departmentRatios = {} as Record<DepartmentId, number>;
  const departmentHealth = {} as Record<DepartmentId, BuildingHealth>;

  for (const dept of DEPARTMENTS) {
    const need = Math.max(0.5, departmentNeeds[dept.id]);
    const ratio = state.allocations[dept.id] / need;
    departmentRatios[dept.id] = ratio;
    if (ratio >= 0.9) {
      departmentHealth[dept.id] = 'healthy';
    } else if (ratio >= 0.65) {
      departmentHealth[dept.id] = 'strained';
    } else {
      departmentHealth[dept.id] = 'critical';
    }
  }

  // Sales tax regressive cooling effect on downtown retail
  let retailMultiplier = 1.0;
  if (state.salesTaxRate > 5.0) {
    // Spiking sales tax cools downtown retail progressively
    retailMultiplier -= (state.salesTaxRate - 5.0) * 0.065;
  } else if (state.salesTaxRate <= 3.0) {
    retailMultiplier += (3.0 - state.salesTaxRate) * 0.03;
  }
  // Good transit lifts downtown foot traffic
  retailMultiplier += Math.max(-0.1, Math.min(0.12, (departmentRatios.transit - 0.85) * 0.3));
  retailMultiplier = Math.max(0.62, Math.min(1.18, retailMultiplier));

  // Revenue sources ($M)
  const propertyTaxRevenue = round1(state.propertyTaxRate * 13.8 * popScale);
  const salesTaxRevenue = round1(state.salesTaxRate * 2.25 * popScale * retailMultiplier);

  // State Grants: base + merit bonus for healthy Schools & Libraries + policies
  let stateGrantsRevenue = 4.8 + (state.year - 1) * 0.25;
  if (departmentRatios.schools >= 0.95) stateGrantsRevenue += 1.2;
  if (departmentRatios.libraries >= 0.9) stateGrantsRevenue += 0.5;
  if (state.activePolicies.greenInitiatives) stateGrantsRevenue += 1.8;
  if (
    state.activePolicies.megaprojectGrants &&
    departmentRatios.schools >= 0.85 &&
    departmentRatios.transit >= 0.85
  ) {
    stateGrantsRevenue += 4.5;
  }
  stateGrantsRevenue = round1(stateGrantsRevenue);

  const totalRevenue = round1(propertyTaxRevenue + salesTaxRevenue + stateGrantsRevenue);

  // Spending ($M)
  const departmentSpending = round1(
    state.allocations.schools +
      state.allocations.transit +
      state.allocations.fireEms +
      state.allocations.libraries +
      state.allocations.waterPipes
  );

  // Winter Storm Surge reduced by Green Initiatives and healthy Fire/EMS
  let winterSurgeCost = state.winterBaseCost;
  if (state.activePolicies.greenInitiatives) winterSurgeCost *= 0.65;
  if (departmentRatios.fireEms >= 1.0) winterSurgeCost *= 0.9;
  winterSurgeCost = round1(winterSurgeCost);

  const debtServiceCost = state.debtYearsRemaining > 0 ? round1(state.debtAnnualPayment) : 0;

  let policyUpkeepCost = 0;
  for (const p of POLICIES) {
    if (state.activePolicies[p.id]) policyUpkeepCost += p.annualCost;
  }
  policyUpkeepCost = round1(policyUpkeepCost);

  const totalSpending = round1(departmentSpending + winterSurgeCost + debtServiceCost + policyUpkeepCost);
  const balance = round1(totalRevenue - totalSpending);
  const isBalanced = balance >= -0.001;

  // Water Pipe Burst Risk for NEXT year
  let waterBurstRisk = 0;
  if (departmentRatios.waterPipes < 0.85) {
    waterBurstRisk = Math.min(100, Math.round((0.85 - departmentRatios.waterPipes) * 210));
  }

  // Projected Approval Delta
  let approvalDelta = 0;
  for (const dept of DEPARTMENTS) {
    const r = departmentRatios[dept.id];
    const weight = dept.id === 'schools' ? 1.3 : dept.id === 'libraries' ? 1.15 : 1.0;
    if (r >= 1.05) approvalDelta += 2.2 * weight;
    else if (r >= 0.9) approvalDelta += 0.9 * weight;
    else if (r >= 0.7) approvalDelta -= 2.0 * weight;
    else approvalDelta -= 5.2 * weight;
  }

  // Tax impact on approval
  if (state.propertyTaxRate > 1.8) {
    approvalDelta -= (state.propertyTaxRate - 1.8) * 9.0;
  } else if (state.propertyTaxRate <= 1.2) {
    approvalDelta += (1.2 - state.propertyTaxRate) * 4.0;
  }

  if (state.salesTaxRate > 5.0) {
    // Regressive sales tax hurts lower-income households strongly
    approvalDelta -= (state.salesTaxRate - 5.0) * 3.4;
  } else if (state.salesTaxRate <= 3.0) {
    approvalDelta += (3.0 - state.salesTaxRate) * 1.4;
  }

  if (state.activePolicies.greenInitiatives) approvalDelta += 3;
  if (state.activePolicies.austerityMeasures) approvalDelta -= 5;

  const projectedApprovalDelta = Math.round(approvalDelta);

  return {
    propertyTaxRevenue,
    salesTaxRevenue,
    stateGrantsRevenue,
    totalRevenue,
    departmentSpending,
    winterSurgeCost,
    debtServiceCost,
    policyUpkeepCost,
    totalSpending,
    balance,
    isBalanced,
    retailMultiplier,
    departmentNeeds,
    departmentRatios,
    departmentHealth,
    projectedApprovalDelta,
    waterBurstRisk,
  };
}

export function getResidentBubbleForChange(
  kind: 'property' | 'sales' | DepartmentId,
  state: SimState,
  metrics: BudgetMetrics
): { target: DepartmentId | 'residential' | 'townHall'; text: string; tone: 'good' | 'warn' | 'bad' } {
  if (kind === 'property') {
    if (state.propertyTaxRate >= 2.1) {
      return { target: 'residential', text: 'Whoa! High property taxes are squeezing homeowners!', tone: 'bad' };
    }
    if (state.propertyTaxRate <= 1.1) {
      return { target: 'residential', text: 'Low property taxes! Great time to settle down here.', tone: 'good' };
    }
    return { target: 'residential', text: 'Fair property tax rate—keep our services strong!', tone: 'good' };
  }

  if (kind === 'sales') {
    if (state.salesTaxRate >= 6.5) {
      return { target: 'residential', text: 'Spiking sales tax hurts families & cools downtown shops!', tone: 'bad' };
    }
    if (state.salesTaxRate >= 5.5) {
      return { target: 'transit', text: 'Downtown retail is slowing down from that sales tax.', tone: 'warn' };
    }
    if (state.salesTaxRate <= 3.0) {
      return { target: 'residential', text: 'Affordable sales tax! Downtown cafés are bustling!', tone: 'good' };
    }
    return { target: 'townHall', text: 'Sales tax looks steady for local merchants.', tone: 'good' };
  }

  const health = metrics.departmentHealth[kind];
  const messages: Record<DepartmentId, Record<BuildingHealth, string>> = {
    schools: {
      healthy: 'Our classrooms are thriving—new supplies and teachers!',
      strained: 'Class sizes are creeping up at the public school.',
      critical: 'Schools are severely underfunded! Parents are speaking out!',
    },
    transit: {
      healthy: 'Buses and trams run right on time—downtown is booming!',
      strained: 'Commuters are waiting longer at the Transit Hub.',
      critical: 'Transit routes slashed! Workers can barely reach downtown!',
    },
    fireEms: {
      healthy: 'Fire & EMS crews are fully staffed and ready!',
      strained: 'Firehouse equipment needs funding before winter hits.',
      critical: 'Response times are dangerously slow! Fund Fire & EMS!',
    },
    libraries: {
      healthy: 'Story hour and study rooms are packed at the Library!',
      strained: 'The Public Library had to trim weekend hours.',
      critical: 'Library shelves are bare—residents miss their community hub!',
    },
    waterPipes: {
      healthy: 'Water pressure is spotless and mains are well-maintained.',
      strained: 'Old pipes are creaking—watch out for winter bursts!',
      critical: 'Warning! Underfunded water pipes will burst next year!',
    },
  };

  const tone = health === 'healthy' ? 'good' : health === 'strained' ? 'warn' : 'bad';
  return { target: kind, text: messages[kind][health], tone };
}

export function advanceFiscalYear(state: SimState): {
  report: YearReport;
  triggeredEmergency: CivicEmergency | null;
} {
  const metrics = computeMetrics(state);
  const highlights: string[] = [];

  // 1. Add surplus to reserves
  state.reserves = round1(state.reserves + metrics.balance);
  if (metrics.balance > 0.2) {
    highlights.push(`Added +$${metrics.balance.toFixed(1)}M surplus to City Reserves.`);
  } else {
    highlights.push(`Passed a razor-sharp balanced zero-deficit budget!`);
  }

  // 2. Check carry-over Water Pipe Burst from PREVIOUS year's underfunding!
  let pipeBurstOccurred = false;
  let pipeBurstCost = 0;
  if (state.pipeUnderfundCarryover >= 35) {
    // Deterministic high-risk burst when water pipes were underfunded last year
    pipeBurstOccurred = true;
    pipeBurstCost = round1(3.2 + (state.pipeUnderfundCarryover / 100) * 3.4);
    state.reserves = round1(state.reserves - pipeBurstCost);
    highlights.push(`WATER MAIN BURST! Last year's underfunding cost $${pipeBurstCost.toFixed(1)}M in emergency repairs.`);
  }
  state.pipeBurstActive = pipeBurstOccurred;

  // Store THIS year's water pipe risk for NEXT year
  state.pipeUnderfundCarryover = metrics.waterBurstRisk;
  if (metrics.waterBurstRisk >= 35) {
    highlights.push(`Warning: Aging water pipes are underfunded (${metrics.waterBurstRisk}% burst risk next year!).`);
  }

  // 3. Winter Storm report note
  if (metrics.winterSurgeCost > 0) {
    highlights.push(
      `Winter heating & snowplows cost $${metrics.winterSurgeCost.toFixed(1)}M${
        state.activePolicies.greenInitiatives ? ' (reduced by Green Initiatives!)' : '.'
      }`
    );
  }

  // 4. Sales Tax cooling note
  if (state.salesTaxRate >= 6.0) {
    highlights.push(`High sales tax (${state.salesTaxRate.toFixed(1)}%) cooled downtown retail to ${Math.round(metrics.retailMultiplier * 100)}%.`);
  }

  // 5. Approval & Population Growth
  let approvalDelta = metrics.projectedApprovalDelta;
  if (pipeBurstOccurred) approvalDelta -= 7;
  state.approval = Math.max(0, Math.min(100, Math.round(state.approval + approvalDelta)));

  const growthRate =
    0.025 +
    (metrics.departmentRatios.schools - 0.85) * 0.04 +
    (metrics.retailMultiplier - 1.0) * 0.05 -
    Math.max(0, state.propertyTaxRate - 1.9) * 0.025 -
    (state.activePolicies.austerityMeasures ? 0.018 : 0);

  const popDelta = Math.round(state.population * Math.max(-0.04, Math.min(0.08, growthRate)));
  state.population = Math.max(25000, state.population + popDelta);

  // 6. Decrement bond debt timer
  if (state.debtYearsRemaining > 0) {
    state.debtYearsRemaining -= 1;
    if (state.debtYearsRemaining === 0) {
      state.debtAnnualPayment = 0;
      highlights.push('Emergency municipal bond fully paid off!');
    }
  }

  // 7. Score calculation
  const yearPoints = Math.round(
    state.approval * 12 +
      (state.population / 1000) * 15 +
      Math.max(0, state.reserves) * 20 -
      (pipeBurstOccurred ? 180 : 0)
  );
  state.score += Math.max(100, yearPoints);
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
  }

  // 8. Advance year & check policy unlocks
  const finishedYear = state.year;
  state.year += 1;

  const newPoliciesUnlocked: PolicyId[] = [];
  for (const p of POLICIES) {
    if (!state.unlockedPolicies[p.id]) {
      const meetsYearAndPop = state.year >= p.unlockYear && state.population >= p.unlockPop;
      const austerityFallback = p.id === 'austerityMeasures' && state.reserves < 2.5;
      if (meetsYearAndPop || austerityFallback) {
        state.unlockedPolicies[p.id] = true;
        newPoliciesUnlocked.push(p.id);
        highlights.push(`New Council Policy Unlocked: ${p.name}!`);
      }
    }
  }

  // 9. Next year's Winter Forecast
  const nextWinter = getWinterForecast(state.year);
  state.winterSeverity = nextWinter.severity;
  state.winterBaseCost = nextWinter.baseCost;

  // 10. Check Game Over or Victory
  if (state.approval < 20) {
    state.screen = 'gameover';
    state.gameOverReason = 'Approval fell below 20%. Residents voted for a recall election!';
  } else if (state.reserves < -12) {
    state.screen = 'gameover';
    state.gameOverReason = 'City Reserves collapsed into insolvency (-$12M). The state appointed an emergency manager.';
  } else if (!state.endlessMode && finishedYear >= state.maxYears) {
    state.screen = 'victory';
  }

  // 11. Trigger a Civic Emergency on Years 2, 4, 6 (or 40% chance in endless) if still playing
  let triggeredEmergency: CivicEmergency | null = null;
  if (state.screen === 'playing') {
    const shouldTrigger =
      finishedYear === 2 || finishedYear === 4 || finishedYear === 6 || (finishedYear > 8 && finishedYear % 2 === 0);
    if (shouldTrigger) {
      const base = EMERGENCY_POOL[(finishedYear + Math.floor(state.population / 500)) % EMERGENCY_POOL.length];
      // Healthy Fire/EMS reduces emergency bill by 25%
      const fireDiscount = metrics.departmentRatios.fireEms >= 0.95 ? 0.75 : 1.0;
      triggeredEmergency = {
        ...base,
        cost: round1(base.cost * fireDiscount),
      };
      state.pendingEmergency = triggeredEmergency;
    }
  }

  const report: YearReport = {
    year: finishedYear,
    totalRevenue: metrics.totalRevenue,
    totalSpending: metrics.totalSpending,
    surplus: metrics.balance,
    winterCost: metrics.winterSurgeCost,
    pipeBurstOccurred,
    pipeBurstCost,
    approvalDelta,
    popDelta,
    retailHealth: Math.round(metrics.retailMultiplier * 100),
    highlights,
    newPoliciesUnlocked,
  };
  state.lastReport = report;

  if (state.screen === 'playing') {
    state.screen = 'year_report';
  }

  return { report, triggeredEmergency };
}

export function resolveEmergencyChoice(
  state: SimState,
  choice: 'reserves' | 'bond' | 'cuts'
): string {
  const em = state.pendingEmergency;
  if (!em) return '';
  let outcome = '';
  if (choice === 'reserves' && state.reserves >= em.cost) {
    state.reserves = round1(state.reserves - em.cost);
    state.approval = Math.min(100, state.approval + 3);
    outcome = `Paid $${em.cost.toFixed(1)}M from Reserves. Residents applauded your preparedness (+3% Approval)!`;
  } else if (choice === 'bond') {
    const annual = round1((em.cost * 1.2) / 3);
    state.debtAnnualPayment = round1(state.debtAnnualPayment + annual);
    state.debtYearsRemaining = Math.max(state.debtYearsRemaining, 3);
    state.approval = Math.max(0, state.approval - 2);
    outcome = `Issued an Emergency Bond (+$${annual.toFixed(1)}M/yr debt service for 3 years).`;
  } else {
    state.approval = Math.max(0, state.approval - em.approvalPenaltyIfCut);
    state.allocations[em.affectedDept] = round1(Math.max(1.0, state.allocations[em.affectedDept] - 1.5));
    outcome = `Enacted emergency cuts to cover the crisis (-${em.approvalPenaltyIfCut}% Approval).`;
  }
  state.pendingEmergency = null;
  if (state.approval < 20) {
    state.screen = 'gameover';
    state.gameOverReason = 'Emergency cuts pushed Mayor Approval below 20%!';
  } else {
    state.screen = 'playing';
  }
  return outcome;
}

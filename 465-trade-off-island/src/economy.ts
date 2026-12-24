import {
  DemandGoal,
  EconomySnapshot,
  IslandEvent,
  PointClassification,
  TechUpgrade,
} from './types';

export const BASE_MAX_FOOD = 100;
export const BASE_MAX_BOATS = 20;
export const PPF_CONCAVITY = 1.75; // Bowed-out curve -> increasing opportunity cost
export const CYCLE_DURATION_SEC = 3.0;

export function createInitialTechs(): TechUpgrade[] {
  return [
    {
      id: 'hydroponics',
      name: 'Hydroponic Terraces',
      cost: 40,
      effectText: '+45% Food Cap (Vertical PPF Shift)',
      foodMult: 1.45,
      boatMult: 1.0,
      owned: false,
    },
    {
      id: 'composite_hulls',
      name: 'Composite Hulls',
      cost: 50,
      effectText: '+45% Boat Cap (Horizontal PPF Shift)',
      foodMult: 1.0,
      boatMult: 1.45,
      owned: false,
    },
    {
      id: 'solar_microgrid',
      name: 'Solar Microgrid',
      cost: 70,
      effectText: '+35% Entire PPF + Golden Frontier',
      foodMult: 1.35,
      boatMult: 1.35,
      owned: false,
    },
    {
      id: 'luxury_pavilions',
      name: 'Artisan Pavilions',
      cost: 100,
      effectText: '+25% Entire PPF + Luxury Goods',
      foodMult: 1.25,
      boatMult: 1.25,
      unlocksLuxury: true,
      owned: false,
    },
  ];
}

export const EVENT_POOL: IslandEvent[] = [
  {
    id: 'fish_demand_spike',
    tag: 'GLOBAL TRADE EVENT',
    title: 'Global Fish Demand Spike!',
    description:
      'Neighboring ports are paying a huge premium for freshly built fishing fleets. Will you slide labor toward the shipyard?',
    choices: [
      {
        label: 'Export Fleet Push',
        detail: '+65% Boat value for 18s (higher food opportunity cost!)',
        effectId: 'fish_boom',
      },
      {
        label: 'Keep Balanced Trade',
        detail: 'Gain +22 Research Points immediately without shifting.',
        effectId: 'steady_rp',
      },
    ],
  },
  {
    id: 'tech_breakthrough',
    tag: 'SCIENCE BREAKTHROUGH',
    title: 'Kelp Fertilizer Discovery!',
    description:
      'Island botanists found a nutrient-rich seaweed blend that boosts coastal crop yields.',
    choices: [
      {
        label: 'Deploy on Terraces',
        detail: '+18% temporary productivity boost for 18s & +18 RP.',
        effectId: 'kelp_boost',
      },
      {
        label: 'License Patent Abroad',
        detail: 'Gain +42 Research Points immediately toward Tech Shifts.',
        effectId: 'patent_rp',
      },
    ],
  },
  {
    id: 'emergency_stimulus',
    tag: 'POLICY CHOICE',
    title: 'Coastal Stimulus Grant',
    description:
      'A regional trade council offers emergency funding. How should the island invest this scarce capital?',
    choices: [
      {
        label: 'Solar R&D Lab',
        detail: 'Instant +35 Research Points to accelerate PPF expansion.',
        effectId: 'stimulus_rp',
      },
      {
        label: 'Market Festival Subsidy',
        detail: 'Instant +260 Score and +30% Food value for 18s.',
        effectId: 'stimulus_food',
      },
    ],
  },
  {
    id: 'tropical_squall',
    tag: 'WEATHER SHOCK',
    title: 'Passing Tropical Squall',
    description:
      'Storm clouds dim the solar panels! Without backup power, the PPF temporarily contracts inward by 15%.',
    choices: [
      {
        label: 'Ride Out the Squall',
        detail: 'PPF contracts -15% for 12s, then awards +30 RP resilience bonus.',
        effectId: 'squall_contract',
      },
      {
        label: 'Run Backup Batteries (-15 RP)',
        detail: 'Spend 15 RP (if available) to keep the full frontier active.',
        effectId: 'squall_shield',
      },
    ],
  },
  {
    id: 'harvest_festival',
    tag: 'SEASONAL DEMAND',
    title: 'Sunlit Harvest Festival',
    description:
      'Island ferries bring visitors eager for fresh coastal produce and harbor boat tours.',
    choices: [
      {
        label: 'Prioritize Farm Feast',
        detail: '+60% Food value for 18s (slide left toward Food Crops).',
        effectId: 'food_boom',
      },
      {
        label: 'Host Harbor Regatta',
        detail: '+60% Boat value for 18s (slide right toward Fishing Boats).',
        effectId: 'fish_boom',
      },
    ],
  },
];

/**
 * Given boat output `b` on a frontier with capacities (maxBoats, maxFood),
 * returns the maximum feasible food output on the bowed-out PPF curve.
 */
export function frontierFoodAtBoats(
  boats: number,
  maxBoats: number,
  maxFood: number
): number {
  const x = Math.max(0, Math.min(1, boats / Math.max(0.001, maxBoats)));
  const inner = Math.max(0, 1 - Math.pow(x, PPF_CONCAVITY));
  return maxFood * Math.pow(inner, 1 / PPF_CONCAVITY);
}

/**
 * Given slider parameter u in [0, 1] (0 = all food, 1 = all boats)
 * and utilization in [0.15, 1.0], returns exact (boats, food) point.
 */
export function pointFromAllocation(
  u: number,
  utilization: number,
  maxBoats: number,
  maxFood: number
): { boats: number; food: number } {
  const clampedU = Math.max(0, Math.min(1, u));
  const clampedUtil = Math.max(0.15, Math.min(1.0, utilization));
  const bFrontier = clampedU * maxBoats;
  const fFrontier = frontierFoodAtBoats(bFrontier, maxBoats, maxFood);
  return {
    boats: bFrontier * clampedUtil,
    food: fFrontier * clampedUtil,
  };
}

/**
 * Exact Marginal Opportunity Cost: |df/db| at allocation fraction u in [0, 1].
 * Returns tons of food sacrificed per +1 extra fishing boat.
 */
export function marginalCostFoodPerBoat(
  u: number,
  maxBoats: number,
  maxFood: number
): number {
  const x = Math.max(0.02, Math.min(0.985, u));
  const p = PPF_CONCAVITY;
  const baseRatio = maxFood / Math.max(0.001, maxBoats);
  const numerator = Math.pow(x, p - 1);
  const denom = Math.pow(Math.max(0.004, 1 - Math.pow(x, p)), 1 - 1 / p);
  return baseRatio * (numerator / denom);
}

/**
 * Evaluates normalized frontier radius r = ((b/B)^p + (f/F)^p)^(1/p).
 * r ≈ 1 -> Efficient; r < 1 -> Inefficient interior; r > 1 -> Unattainable exterior.
 */
export function frontierRadius(
  boats: number,
  food: number,
  maxBoats: number,
  maxFood: number
): number {
  const xb = Math.max(0, boats) / Math.max(0.001, maxBoats);
  const yf = Math.max(0, food) / Math.max(0.001, maxFood);
  const sum = Math.pow(xb, PPF_CONCAVITY) + Math.pow(yf, PPF_CONCAVITY);
  return Math.pow(sum, 1 / PPF_CONCAVITY);
}

export class EconomyEngine {
  public state: EconomySnapshot;
  private eventCooldown = 16;
  private eventIndex = 0;

  constructor() {
    this.state = this.buildInitialState();
  }

  private buildInitialState(): EconomySnapshot {
    const maxFood = BASE_MAX_FOOD;
    const maxBoats = BASE_MAX_BOATS;
    const allocation = 0.5;
    const utilization = 1.0;
    const pt = pointFromAllocation(allocation, utilization, maxBoats, maxFood);
    const moc = marginalCostFoodPerBoat(allocation, maxBoats, maxFood);

    return {
      screen: 'title',
      score: 0,
      researchPoints: 15,
      cycle: 1,
      cycleProgress: 0,
      allocation,
      utilization,
      maxFood,
      maxBoats,
      prevMaxFood: maxFood,
      prevMaxBoats: maxBoats,
      food: pt.food,
      boats: pt.boats,
      marginalCostFoodPerBoat: moc,
      classification: 'efficient',
      diagnosticMessage:
        'Efficient frontier! Full labor & solar power active (+50% RP bonus).',
      probe: null,
      goldenFrontier: false,
      luxuryUnlocked: false,
      luxuryBonusPerCycle: 0,
      shockMult: 1.0,
      shockTimer: 0,
      techs: createInitialTechs(),
      demand: this.makeStandardDemand(1, maxBoats, maxFood),
      demandMet: true,
      activeEvent: null,
      tierName: 'Coastal Village',
      victoryShown: false,
      lives: 3,
      player: {
        allocation,
        utilization,
        food: pt.food,
        boats: pt.boats,
      },
    };
  }

  private makeStandardDemand(
    cycle: number,
    maxBoats: number,
    maxFood: number
  ): DemandGoal {
    const mode = cycle % 3;
    if (mode === 1) {
      const minB = Math.round(maxBoats * 0.42);
      const minF = Math.round(maxFood * 0.65);
      return {
        id: `bal_${cycle}`,
        title: 'Balanced Harbor & Harvest',
        description: `Reach at least ${minF}t Food and ${minB} Boats on the curve for +30% bonus.`,
        minBoats: minB,
        minFood: minF,
        foodValueMult: 1.0,
        boatValueMult: 1.0,
        timeRemaining: 24,
      };
    }
    if (mode === 2) {
      const minB = Math.round(maxBoats * 0.68);
      const minF = Math.round(maxFood * 0.35);
      return {
        id: `fleet_${cycle}`,
        title: 'Fishing Fleet Expansion',
        description: `Build at least ${minB} Boats (with ≥ ${minF}t Food) to supply coastal markets.`,
        minBoats: minB,
        minFood: minF,
        foodValueMult: 0.95,
        boatValueMult: 1.35,
        timeRemaining: 24,
      };
    }
    const minB = Math.round(maxBoats * 0.25);
    const minF = Math.round(maxFood * 0.82);
    return {
      id: `harvest_${cycle}`,
      title: 'Island Food Reserve',
      description: `Harvest at least ${minF}t Food (with ≥ ${minB} Boats) for winter stores.`,
      minBoats: minB,
      minFood: minF,
      foodValueMult: 1.35,
      boatValueMult: 0.95,
      timeRemaining: 24,
    };
  }

  public reset(): void {
    this.eventCooldown = 16;
    this.eventIndex = 0;
    this.state = this.buildInitialState();
    this.state.screen = 'playing';
  }

  public recomputeCapacities(saveGhost = false): void {
    const s = this.state;
    if (saveGhost) {
      s.prevMaxFood = s.maxFood;
      s.prevMaxBoats = s.maxBoats;
    }
    let fMult = 1.0;
    let bMult = 1.0;
    let ownedCount = 0;
    let luxury = false;
    for (const t of s.techs) {
      if (t.owned) {
        fMult *= t.foodMult;
        bMult *= t.boatMult;
        ownedCount++;
        if (t.unlocksLuxury) luxury = true;
      }
    }
    s.maxFood = BASE_MAX_FOOD * fMult * s.shockMult;
    s.maxBoats = BASE_MAX_BOATS * bMult * s.shockMult;
    s.goldenFrontier = ownedCount >= 1;
    s.luxuryUnlocked = luxury;
    s.luxuryBonusPerCycle = luxury ? 18 : 0;

    if (ownedCount === 0) s.tierName = 'Coastal Village';
    else if (ownedCount === 1) s.tierName = 'Solar Outpost';
    else if (ownedCount === 2) s.tierName = 'Trade Harbor';
    else if (ownedCount === 3) s.tierName = 'Golden Archipelago';
    else s.tierName = 'Frontier Master';

    this.recomputeOutputs();
  }

  public recomputeOutputs(): void {
    const s = this.state;
    const pt = pointFromAllocation(s.allocation, s.utilization, s.maxBoats, s.maxFood);
    s.boats = pt.boats;
    s.food = pt.food;
    s.marginalCostFoodPerBoat = marginalCostFoodPerBoat(
      s.allocation,
      s.maxBoats,
      s.maxFood
    );
    s.player = {
      allocation: s.allocation,
      utilization: s.utilization,
      food: s.food,
      boats: s.boats,
    };

    if (s.probe && s.probe.timer > 0) {
      s.classification = 'unattainable';
      s.diagnosticMessage =
        'Unattainable exterior point! Invest in Tech Shifts to expand the PPF outward.';
    } else if (s.utilization >= 0.975) {
      s.utilization = 1.0;
      s.classification = 'efficient';
      s.diagnosticMessage =
        'Efficient frontier! Full labor & solar power active (+50% RP bonus).';
    } else {
      const idlePct = Math.round((1 - s.utilization) * 100);
      s.classification = 'inefficient';
      s.diagnosticMessage = `Inefficient interior point (${idlePct}% idle labor/solar). Drag outward for free extra output!`;
    }

    s.demandMet =
      s.boats >= s.demand.minBoats - 0.15 && s.food >= s.demand.minFood - 0.5;
  }

  public setAllocation(u: number, utilization = 1.0): void {
    this.state.allocation = Math.max(0, Math.min(1, u));
    this.state.utilization = Math.max(0.2, Math.min(1.0, utilization));
    this.state.probe = null;
    this.recomputeOutputs();
  }

  public snapToFrontier(): void {
    this.state.utilization = 1.0;
    this.state.probe = null;
    this.recomputeOutputs();
  }

  /**
   * Handles a direct click/drag on the PPF chart in data coordinates (boats, food).
   */
  public inspectPoint(boats: number, food: number): PointClassification {
    const s = this.state;
    const b = Math.max(0, boats);
    const f = Math.max(0, food);
    const r = frontierRadius(b, f, s.maxBoats, s.maxFood);

    if (r > 1.055) {
      // Unattainable exterior point
      s.probe = { boats: b, food: f, timer: 4.5 };
      this.recomputeOutputs();
      return 'unattainable';
    }

    // Determine angular allocation u from (b/B, f/F) projected to curve
    const xb = b / Math.max(0.001, s.maxBoats);
    const u = Math.max(0, Math.min(1, xb / Math.max(0.001, r)));

    s.probe = null;
    s.allocation = u;
    if (r >= 0.935) {
      s.utilization = 1.0;
      this.recomputeOutputs();
      return 'efficient';
    } else {
      s.utilization = Math.max(0.2, r);
      this.recomputeOutputs();
      return 'inefficient';
    }
  }

  public buyTech(id: TechUpgrade['id']): boolean {
    const s = this.state;
    const tech = s.techs.find((t) => t.id === id);
    if (!tech || tech.owned || s.researchPoints < tech.cost) return false;
    s.researchPoints -= tech.cost;
    tech.owned = true;
    s.score += tech.cost * 5;
    this.recomputeCapacities(true);
    return true;
  }

  public allTechsOwned(): boolean {
    return this.state.techs.every((t) => t.owned);
  }

  public triggerNextEvent(): IslandEvent {
    const ev = EVENT_POOL[this.eventIndex % EVENT_POOL.length];
    this.eventIndex++;
    this.state.activeEvent = ev;
    return ev;
  }

  public resolveEventChoice(effectId: string): string {
    const s = this.state;
    s.activeEvent = null;
    this.eventCooldown = 20;

    switch (effectId) {
      case 'fish_boom':
        s.demand = {
          id: 'ev_fish_boom',
          title: 'Global Fish Export Boom!',
          description: `Boat value +65%! Target ≥ ${Math.round(s.maxBoats * 0.72)} Boats.`,
          minBoats: Math.round(s.maxBoats * 0.72),
          minFood: Math.round(s.maxFood * 0.2),
          foodValueMult: 1.0,
          boatValueMult: 1.65,
          timeRemaining: 18,
        };
        this.recomputeOutputs();
        return 'Fish Export Boom active (+65% Boat value)!';
      case 'food_boom':
        s.demand = {
          id: 'ev_food_boom',
          title: 'Harvest Festival Feast!',
          description: `Food value +60%! Target ≥ ${Math.round(s.maxFood * 0.8)}t Food.`,
          minBoats: Math.round(s.maxBoats * 0.2),
          minFood: Math.round(s.maxFood * 0.8),
          foodValueMult: 1.6,
          boatValueMult: 1.0,
          timeRemaining: 18,
        };
        this.recomputeOutputs();
        return 'Harvest Feast active (+60% Food value)!';
      case 'steady_rp':
        s.researchPoints += 22;
        return 'Earned +22 Research Points!';
      case 'kelp_boost':
        s.shockMult = 1.18;
        s.shockTimer = 18;
        s.researchPoints += 18;
        this.recomputeCapacities(false);
        return 'Kelp Fertilizer boosted frontier +18% & +18 RP!';
      case 'patent_rp':
        s.researchPoints += 42;
        return 'Patent licensed for +42 Research Points!';
      case 'stimulus_rp':
        s.researchPoints += 35;
        return 'Solar R&D funded (+35 RP)!';
      case 'stimulus_food':
        s.score += 260;
        s.demand.foodValueMult = 1.3;
        return 'Festival Subsidy: +260 Score & +30% Food value!';
      case 'squall_contract':
        s.shockMult = 0.85;
        s.shockTimer = 12;
        s.researchPoints += 30;
        this.recomputeCapacities(false);
        return 'Tropical Squall: PPF temporarily contracted -15% (+30 RP resilience)!';
      case 'squall_shield':
        if (s.researchPoints >= 15) {
          s.researchPoints -= 15;
          return 'Backup batteries held the full frontier (-15 RP)!';
        }
        s.shockMult = 0.85;
        s.shockTimer = 10;
        this.recomputeCapacities(false);
        return 'Not enough RP — squall briefly contracted PPF -15%!';
      default:
        return 'Island policy updated!';
    }
  }

  /**
   * Advances simulation by dt seconds. Returns flags for cycle completion,
   * newly triggered event, or victory milestone.
   */
  public step(dt: number): {
    cycleCompleted: boolean;
    eventTriggered: boolean;
    victoryReached: boolean;
    rpEarned: number;
    scoreEarned: number;
  } {
    const res = {
      cycleCompleted: false,
      eventTriggered: false,
      victoryReached: false,
      rpEarned: 0,
      scoreEarned: 0,
    };

    const s = this.state;
    if (s.screen !== 'playing' || s.activeEvent) {
      return res;
    }

    // Expire unattainable probe pin gently
    if (s.probe) {
      s.probe.timer -= dt;
      if (s.probe.timer <= 0) {
        s.probe = null;
        this.recomputeOutputs();
      }
    }

    // Expire temporary shock
    if (s.shockTimer > 0) {
      s.shockTimer -= dt;
      if (s.shockTimer <= 0) {
        s.shockTimer = 0;
        s.shockMult = 1.0;
        this.recomputeCapacities(false);
      }
    }

    // Demand goal timer
    s.demand.timeRemaining -= dt;
    if (s.demand.timeRemaining <= 0) {
      s.demand = this.makeStandardDemand(s.cycle + 1, s.maxBoats, s.maxFood);
      this.recomputeOutputs();
    }

    // Event timer
    this.eventCooldown -= dt;
    if (this.eventCooldown <= 0) {
      this.triggerNextEvent();
      res.eventTriggered = true;
      return res;
    }

    // Production cycle progress
    s.cycleProgress += dt / CYCLE_DURATION_SEC;
    if (s.cycleProgress >= 1.0) {
      s.cycleProgress -= 1.0;
      s.cycle += 1;
      res.cycleCompleted = true;

      const isEff = s.utilization >= 0.975;
      const effMult = isEff ? 1.5 : 0.65 * s.utilization;
      const demandBonus = s.demandMet ? 1.3 : 1.0;

      const weightedOutput =
        s.food * 0.45 * s.demand.foodValueMult +
        s.boats * 2.3 * s.demand.boatValueMult;

      const rpEarned = Math.max(
        3,
        Math.round((weightedOutput / 11.5) * effMult * demandBonus)
      );
      const scoreEarned = Math.round(
        weightedOutput * effMult * demandBonus + s.luxuryBonusPerCycle * 4
      );

      s.researchPoints += rpEarned;
      s.score += scoreEarned;
      res.rpEarned = rpEarned;
      res.scoreEarned = scoreEarned;

      if (!s.victoryShown && this.allTechsOwned()) {
        s.victoryShown = true;
        res.victoryReached = true;
      }
    }

    return res;
  }
}

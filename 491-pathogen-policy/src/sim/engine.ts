import {
  ActiveModifier,
  CrisisEvent,
  DistrictState,
  HistoryPoint,
  PolicyKey,
  ScreenState,
  SimOutcome,
  SimSnapshot,
  SimSpeed,
} from '../types';
import { DISTRICTS, POLICIES, SIM_CONFIG } from './config';
import { CRISIS_POOL, VARIANT_EMERGENCE_EVENT } from './events';

export interface EngineCallbacks {
  onVariantEmergence?: () => void;
  onCrisisEvent?: (event: CrisisEvent) => void;
  onIcuWarning?: () => void;
  onOutcome?: (outcome: SimOutcome) => void;
}

export class EpidemicEngine {
  screen: ScreenState = 'title';
  day = 0;
  paused = false;
  speed: SimSpeed = 1;
  variantActive = false;
  variantDay: number | null = null;
  baseR0: number = SIM_CONFIG.initialBaseR0;
  rt: number = SIM_CONFIG.initialBaseR0;

  civicTrust: number = SIM_CONFIG.initialTrust;
  supply: number = SIM_CONFIG.initialSupply;
  icuOverloadDays = 0;
  totalDaysOverIcu = 0;
  peakHospitalized = 0;

  policies: Record<PolicyKey, 0 | 1 | 2 | 3> = {
    vaccination: 1,
    ventilation: 1,
    testing: 1,
    gathering: 0,
  };

  districts: DistrictState[] = [];
  selectedDistrictId = 'midtown';
  activeModifiers: ActiveModifier[] = [];
  activeEvent: CrisisEvent | null = null;
  triggeredEventIds = new Set<string>();
  eventLog: string[] = [];
  history: HistoryPoint[] = [];
  outcome: SimOutcome | null = null;
  bestScore = 0;

  private accumulatorDays = 0;
  private lastHistoryDay = -1;
  private lastCrisisDay = 10;
  private lastIcuWarnDay = -5;
  private modCounter = 0;
  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks = {}) {
    this.callbacks = callbacks;
    this.reset('title');
  }

  reset(nextScreen: ScreenState = 'playing'): void {
    this.screen = nextScreen;
    this.day = 0;
    this.paused = false;
    this.speed = 1;
    this.variantActive = false;
    this.variantDay = null;
    this.baseR0 = SIM_CONFIG.initialBaseR0;
    this.civicTrust = SIM_CONFIG.initialTrust;
    this.supply = SIM_CONFIG.initialSupply;
    this.icuOverloadDays = 0;
    this.totalDaysOverIcu = 0;
    this.peakHospitalized = 0;
    this.accumulatorDays = 0;
    this.lastHistoryDay = -1;
    this.lastCrisisDay = 10;
    this.lastIcuWarnDay = -5;

    this.policies = {
      vaccination: 1,
      ventilation: 1,
      testing: 1,
      gathering: 0,
    };

    this.activeModifiers = [];
    this.activeEvent = null;
    this.triggeredEventIds.clear();
    this.outcome = null;
    this.selectedDistrictId = 'midtown';

    // Seed initial outbreak primarily in Midtown Core and Harbor Ward
    this.districts = DISTRICTS.map((cfg) => {
      const seedRate =
        cfg.id === 'midtown'
          ? 0.0042
          : cfg.id === 'harbor'
            ? 0.0024
            : cfg.id === 'university'
              ? 0.0018
              : 0.0009;
      const infected = cfg.population * seedRate;
      const recovered = cfg.population * 0.02;
      const susceptible = cfg.population - infected - recovered;
      const hospitalized = infected * SIM_CONFIG.baseHospRate * 0.7;
      return {
        id: cfg.id,
        name: cfg.name,
        role: cfg.role,
        population: cfg.population,
        susceptible,
        infected,
        recovered,
        vaccinated: 0,
        hospitalized,
        localRt: this.baseR0 * cfg.densityFactor,
        disruptionTag: null,
      };
    });

    this.eventLog = [
      'Day 0: Novel respiratory pathogen detected in Midtown Core & Harbor Ward.',
      'Objective: Reach Day 90 keeping hospitalizations below 1,200 ICU beds & Civic Trust > 0%.',
    ];

    this.recomputeRt();
    this.history = [];
    this.recordHistoryPoint();
  }

  start(): void {
    this.reset('playing');
  }

  setPolicy(key: PolicyKey, level: 0 | 1 | 2 | 3): void {
    const clamped = Math.max(0, Math.min(3, Math.round(level))) as 0 | 1 | 2 | 3;
    if (this.policies[key] === clamped) return;
    this.policies[key] = clamped;
    const spec = POLICIES[key];
    const lvlSpec = spec.levels[clamped];
    this.pushLog(`Day ${Math.floor(this.day)}: ${spec.name} set to ${lvlSpec.shortLabel} (L${clamped}).`);
    this.recomputeRt();
  }

  resolveEvent(optionIndex: number): void {
    if (!this.activeEvent) return;
    const opt = this.activeEvent.options[optionIndex] ?? this.activeEvent.options[0];
    if (!opt) return;

    if (opt.trustDelta) {
      this.civicTrust = this.clamp(this.civicTrust + opt.trustDelta, 0, 100);
    }
    if (opt.supplyDelta) {
      this.supply = this.clamp(this.supply + opt.supplyDelta, 0, 100);
    }
    if (opt.policyAdjust) {
      for (const [k, delta] of Object.entries(opt.policyAdjust)) {
        const pKey = k as PolicyKey;
        const next = this.clamp(this.policies[pKey] + (delta ?? 0), 0, 3) as 0 | 1 | 2 | 3;
        this.policies[pKey] = next;
      }
    }
    if (opt.addModifier) {
      this.activeModifiers.push({
        id: `mod_${++this.modCounter}`,
        ...opt.addModifier,
      });
    }

    this.pushLog(`Day ${Math.floor(this.day)}: [${this.activeEvent.title}] → ${opt.label}.`);
    this.activeEvent = null;
    this.recomputeRt();
  }

  update(realDeltaSeconds: number): void {
    if (this.screen !== 'playing' || this.paused || this.activeEvent) return;
    const dtDays = realDeltaSeconds * SIM_CONFIG.daysPerRealSecondAt1x * this.speed;
    this.stepDays(dtDays);
  }

  stepDays(totalDtDays: number): void {
    if (this.screen !== 'playing') return;
    this.accumulatorDays += Math.max(0, totalDtDays);
    const h = SIM_CONFIG.subStepDays;

    while (this.accumulatorDays >= h && this.screen === 'playing' && !this.activeEvent) {
      this.accumulatorDays -= h;
      this.integrateStep(h);
    }
  }

  private integrateStep(dt: number): void {
    this.day = Math.min(SIM_CONFIG.maxDays, this.day + dt);

    // Tick active modifiers
    for (let i = this.activeModifiers.length - 1; i >= 0; i--) {
      this.activeModifiers[i].daysRemaining -= dt;
      if (this.activeModifiers[i].daysRemaining <= 0) {
        this.activeModifiers.splice(i, 1);
      }
    }

    // Aggregate modifier multipliers
    let modRtMult = 1.0;
    let modVaxMult = 1.0;
    let modTestingMult = 1.0;
    let modHospMult = 1.0;
    let modTrustPerDay = 0;
    let modSupplyPerDay = 0;

    // Clear district tags then reapply from active modifiers
    for (const d of this.districts) {
      d.disruptionTag = null;
    }
    for (const m of this.activeModifiers) {
      if (m.rtMult) modRtMult *= m.rtMult;
      if (m.vaxMult) modVaxMult *= m.vaxMult;
      if (m.testingMult) modTestingMult *= m.testingMult;
      if (m.hospRateMult) modHospMult *= m.hospRateMult;
      if (m.trustPerDay) modTrustPerDay += m.trustPerDay;
      if (m.supplyPerDay) modSupplyPerDay += m.supplyPerDay;
      if (m.districtId && m.districtTag) {
        const target = this.districts.find((d) => d.id === m.districtId);
        if (target) target.disruptionTag = m.districtTag;
      }
    }

    // Supply penalty when supply is critically low (< 30%)
    const supplyEfficiency = this.supply < 30 ? 0.55 + (this.supply / 30) * 0.45 : 1.0;

    // Trust scales vaccine uptake & gathering compliance
    const trustCompliance = 0.65 + (this.civicTrust / 100) * 0.42;

    const pVax = POLICIES.vaccination.levels[this.policies.vaccination];
    const pVent = POLICIES.ventilation.levels[this.policies.ventilation];
    const pTest = POLICIES.testing.levels[this.policies.testing];
    const pGath = POLICIES.gathering.levels[this.policies.gathering];

    // Effective policy Rt multipliers
    const testEffect = 1 - (1 - pTest.rtMultiplier) * modTestingMult * supplyEfficiency;
    const gathEffect = 1 - (1 - pGath.rtMultiplier) * Math.min(1.0, trustCompliance);
    const ventEffect = 1 - (1 - pVent.rtMultiplier) * (0.75 + 0.25 * supplyEfficiency);
    const policyRtMult = pVax.rtMultiplier * ventEffect * testEffect * gathEffect * modRtMult;

    // Vaccination daily rate (S -> R)
    const effectiveVaxRate =
      pVax.vaxDailyRate * modVaxMult * supplyEfficiency * (0.55 + 0.55 * (this.civicTrust / 100));

    // Pre-snapshot infected fractions for commuter coupling
    const infFracById = new Map<string, number>();
    for (const d of this.districts) {
      infFracById.set(d.id, d.infected / d.population);
    }

    const gamma = SIM_CONFIG.recoveryRatePerDay;
    let totalPop = 0;
    let totalHosp = 0;
    let weightedRt = 0;

    for (let i = 0; i < this.districts.length; i++) {
      const d = this.districts[i];
      const cfg = DISTRICTS[i];
      const N = d.population;
      const sFrac = d.susceptible / N;
      const ownInfFrac = d.infected / N;

      // Neighbor infection pressure
      let neighborSum = 0;
      for (const nid of cfg.neighbors) {
        neighborSum += infFracById.get(nid) ?? 0;
      }
      const avgNeighborInf = cfg.neighbors.length > 0 ? neighborSum / cfg.neighbors.length : 0;
      const effectiveInfFrac =
        ownInfFrac * (1 - SIM_CONFIG.commuterCoupling) + avgNeighborInf * SIM_CONFIG.commuterCoupling;

      // Effective reproduction number in this district
      const districtR0Eff = this.baseR0 * cfg.densityFactor * policyRtMult;
      const localRt = districtR0Eff * sFrac;
      d.localRt = localRt;

      const beta = districtR0Eff * gamma;
      const newInfections = Math.min(d.susceptible, beta * d.susceptible * effectiveInfFrac * dt);
      const newRecoveries = Math.min(d.infected, gamma * d.infected * dt);
      const newVaccinated = Math.min(d.susceptible - newInfections, effectiveVaxRate * d.susceptible * dt);

      d.susceptible = Math.max(0, d.susceptible - newInfections - newVaccinated);
      d.infected = Math.max(0, d.infected + newInfections - newRecoveries);
      d.recovered = Math.min(N, d.recovered + newRecoveries + newVaccinated);
      d.vaccinated = Math.min(N, d.vaccinated + newVaccinated);

      // Lagged ICU hospitalization demand
      const vaxProtection = 1 - 0.35 * (d.vaccinated / N);
      const targetHosp = d.infected * SIM_CONFIG.baseHospRate * vaxProtection * modHospMult;
      d.hospitalized = Math.max(0, d.hospitalized + (targetHosp - d.hospitalized) * SIM_CONFIG.hospLagRate * dt);

      totalPop += N;
      totalHosp += d.hospitalized;
      weightedRt += localRt * N;
    }

    this.rt = totalPop > 0 ? weightedRt / totalPop : 0;
    if (totalHosp > this.peakHospitalized) {
      this.peakHospitalized = totalHosp;
    }

    // Update Civic Trust & Supply meters
    let trustDelta =
      pVax.trustDeltaPerDay +
      pVent.trustDeltaPerDay +
      pTest.trustDeltaPerDay +
      pGath.trustDeltaPerDay +
      modTrustPerDay;

    let supplyDelta =
      pVax.supplyDeltaPerDay +
      pVent.supplyDeltaPerDay +
      pTest.supplyDeltaPerDay +
      pGath.supplyDeltaPerDay +
      modSupplyPerDay;

    // Active outbreak also slightly weighs on economy when infections are very high
    const totalInfPct = this.getTotals().infectedPct;
    if (totalInfPct > 2.5) {
      supplyDelta -= (totalInfPct - 2.5) * 0.12;
    }

    // ICU overload check
    if (totalHosp > SIM_CONFIG.icuCapacity) {
      const severityFactor = Math.min(2.0, totalHosp / SIM_CONFIG.icuCapacity);
      this.icuOverloadDays += dt * severityFactor;
      this.totalDaysOverIcu += dt;
      trustDelta -= 1.35 * severityFactor;
      if (this.day - this.lastIcuWarnDay >= 4) {
        this.lastIcuWarnDay = this.day;
        this.callbacks.onIcuWarning?.();
        this.pushLog(`Day ${Math.floor(this.day)}: WARNING — ICU Capacity exceeded (${Math.round(totalHosp)} / ${SIM_CONFIG.icuCapacity})!`);
      }
    } else {
      this.icuOverloadDays = Math.max(0, this.icuOverloadDays - SIM_CONFIG.overloadRecoveryPerDay * dt);
    }

    this.civicTrust = this.clamp(this.civicTrust + trustDelta * dt, 0, 100);
    this.supply = this.clamp(this.supply + supplyDelta * dt, 0, 100);

    // Record history every 0.5 days
    if (this.day - this.lastHistoryDay >= 0.5 || this.day >= SIM_CONFIG.maxDays) {
      this.recordHistoryPoint();
    }

    // Check variant & crisis events
    this.checkEvents(totalHosp);

    // Check Win / Loss conditions
    this.checkOutcome(totalHosp);
  }

  private checkEvents(totalHosp: number): void {
    // 1. Mandatory Variant B.4 emergence around Day 30
    if (!this.variantActive && this.day >= SIM_CONFIG.variantTriggerDay) {
      this.variantActive = true;
      this.variantDay = Math.floor(this.day);
      this.baseR0 = SIM_CONFIG.variantBaseR0;
      this.triggeredEventIds.add(VARIANT_EMERGENCE_EVENT.id);
      this.activeEvent = VARIANT_EMERGENCE_EVENT;
      this.pushLog(`Day ${Math.floor(this.day)}: ALERT — Variant B.4 "Aether" emerged! Base R0 jumped to ${this.baseR0.toFixed(2)}.`);
      this.recomputeRt();
      this.callbacks.onVariantEmergence?.();
      this.callbacks.onCrisisEvent?.(VARIANT_EMERGENCE_EVENT);
      return;
    }

    // 2. Dynamic crisis events spaced at least 10 days apart
    if (this.day - this.lastCrisisDay < 10 || this.day > SIM_CONFIG.maxDays - 6) return;

    const ctx = {
      gatheringLevel: this.policies.gathering,
      testingLevel: this.policies.testing,
      vaxLevel: this.policies.vaccination,
      trust: this.civicTrust,
      supply: this.supply,
      hospRatio: totalHosp / SIM_CONFIG.icuCapacity,
    };

    for (const tpl of CRISIS_POOL) {
      if (this.triggeredEventIds.has(tpl.id)) continue;
      if (this.day < tpl.minDay) continue;
      if (tpl.requiresVariant && !this.variantActive) continue;
      if (tpl.condition && !tpl.condition(ctx)) continue;

      this.triggeredEventIds.add(tpl.id);
      this.lastCrisisDay = this.day;
      this.activeEvent = tpl.event;
      this.pushLog(`Day ${Math.floor(this.day)}: CRISIS — ${tpl.event.title}.`);
      this.callbacks.onCrisisEvent?.(tpl.event);
      break;
    }
  }

  private checkOutcome(totalHosp: number): void {
    if (this.icuOverloadDays >= SIM_CONFIG.overloadDaysToCollapse) {
      this.finishRun(false, 'ICU capacity was overwhelmed for too long, causing regional hospital collapse.');
      return;
    }
    if (this.civicTrust <= 0.01) {
      this.finishRun(false, 'Civic Trust collapsed to 0%, halting public-health compliance across the city.');
      return;
    }

    const totals = this.getTotals();
    // Early containment victory after variant emergence
    if (this.day >= 52 && this.variantActive && totals.infectedPct < 0.04 && this.rt < 0.78 && totalHosp < 80) {
      this.finishRun(true, 'Outbreak fully contained ahead of schedule with ICU capacity protected!');
      return;
    }

    if (this.day >= SIM_CONFIG.maxDays) {
      this.finishRun(true, '90-day outbreak navigated with ICU capacity intact and civic trust preserved!');
    }
  }

  private finishRun(won: boolean, reason: string): void {
    const totals = this.getTotals();
    const icuMarginScore = won
      ? Math.max(0, 1 - this.peakHospitalized / (SIM_CONFIG.icuCapacity * 1.15)) * 420
      : 0;
    const trustScore = this.civicTrust * 3.2;
    const supplyScore = this.supply * 2.2;
    const immuneScore = totals.recoveredPct * 1.8;
    const overloadPenalty = this.totalDaysOverIcu * 25;

    const score = Math.max(
      0,
      Math.round((won ? 250 : 0) + icuMarginScore + trustScore + supplyScore + immuneScore - overloadPenalty)
    );

    let grade: SimOutcome['grade'] = 'F';
    if (won) {
      if (score >= 760 && this.totalDaysOverIcu < 0.5) grade = 'S';
      else if (score >= 620) grade = 'A';
      else if (score >= 480) grade = 'B';
      else grade = 'C';
    }

    if (score > this.bestScore) {
      this.bestScore = score;
    }

    this.outcome = {
      won,
      reason,
      grade,
      score,
      peakHospitalized: Math.round(this.peakHospitalized),
      daysOverIcu: Math.round(this.totalDaysOverIcu * 10) / 10,
      finalTrust: Math.round(this.civicTrust),
      finalSupply: Math.round(this.supply),
      finalImmunePct: Math.round(totals.recoveredPct * 10) / 10,
      daysCompleted: Math.floor(this.day),
    };
    this.screen = 'gameover';
    this.activeEvent = null;
    this.callbacks.onOutcome?.(this.outcome);
  }

  recomputeRt(): void {
    let modRtMult = 1.0;
    let modTestingMult = 1.0;
    for (const m of this.activeModifiers) {
      if (m.rtMult) modRtMult *= m.rtMult;
      if (m.testingMult) modTestingMult *= m.testingMult;
    }
    const supplyEfficiency = this.supply < 30 ? 0.55 + (this.supply / 30) * 0.45 : 1.0;
    const trustCompliance = 0.65 + (this.civicTrust / 100) * 0.42;

    const pVax = POLICIES.vaccination.levels[this.policies.vaccination];
    const pVent = POLICIES.ventilation.levels[this.policies.ventilation];
    const pTest = POLICIES.testing.levels[this.policies.testing];
    const pGath = POLICIES.gathering.levels[this.policies.gathering];

    const testEffect = 1 - (1 - pTest.rtMultiplier) * modTestingMult * supplyEfficiency;
    const gathEffect = 1 - (1 - pGath.rtMultiplier) * Math.min(1.0, trustCompliance);
    const ventEffect = 1 - (1 - pVent.rtMultiplier) * (0.75 + 0.25 * supplyEfficiency);
    const policyRtMult = pVax.rtMultiplier * ventEffect * testEffect * gathEffect * modRtMult;

    let totalPop = 0;
    let weightedRt = 0;
    for (let i = 0; i < this.districts.length; i++) {
      const d = this.districts[i];
      const cfg = DISTRICTS[i];
      const sFrac = d.susceptible / d.population;
      d.localRt = this.baseR0 * cfg.densityFactor * policyRtMult * sFrac;
      weightedRt += d.localRt * d.population;
      totalPop += d.population;
    }
    this.rt = totalPop > 0 ? weightedRt / totalPop : 0;
  }

  getTotals(): {
    totalPop: number;
    susceptiblePct: number;
    infectedPct: number;
    recoveredPct: number;
    vaccinatedPct: number;
    hospitalized: number;
  } {
    let totalPop = 0;
    let s = 0;
    let inf = 0;
    let r = 0;
    let v = 0;
    let h = 0;
    for (const d of this.districts) {
      totalPop += d.population;
      s += d.susceptible;
      inf += d.infected;
      r += d.recovered;
      v += d.vaccinated;
      h += d.hospitalized;
    }
    return {
      totalPop,
      susceptiblePct: (s / totalPop) * 100,
      infectedPct: (inf / totalPop) * 100,
      recoveredPct: (r / totalPop) * 100,
      vaccinatedPct: (v / totalPop) * 100,
      hospitalized: h,
    };
  }

  private recordHistoryPoint(): void {
    this.lastHistoryDay = this.day;
    const t = this.getTotals();
    this.history.push({
      day: this.day,
      susceptiblePct: t.susceptiblePct,
      infectedPct: t.infectedPct,
      recoveredPct: t.recoveredPct,
      hospitalized: t.hospitalized,
      rt: this.rt,
      trust: this.civicTrust,
      supply: this.supply,
    });
  }

  private pushLog(entry: string): void {
    this.eventLog.unshift(entry);
    if (this.eventLog.length > 14) {
      this.eventLog.length = 14;
    }
  }

  getSnapshot(): SimSnapshot {
    const t = this.getTotals();
    const icuOverloadPct = Math.min(100, (this.icuOverloadDays / SIM_CONFIG.overloadDaysToCollapse) * 100);
    const liveScore = this.outcome
      ? this.outcome.score
      : Math.max(0, Math.round(this.day * 4 + this.civicTrust * 2 + this.supply * 1.5 - this.totalDaysOverIcu * 20));

    return {
      screen: this.screen,
      day: this.day,
      maxDays: SIM_CONFIG.maxDays,
      paused: this.paused,
      speed: this.speed,
      variantActive: this.variantActive,
      variantDay: this.variantDay,
      baseR0: this.baseR0,
      rt: this.rt,
      totalPop: t.totalPop,
      susceptiblePct: t.susceptiblePct,
      infectedPct: t.infectedPct,
      recoveredPct: t.recoveredPct,
      vaccinatedPct: t.vaccinatedPct,
      hospitalized: t.hospitalized,
      icuCapacity: SIM_CONFIG.icuCapacity,
      icuOverloadPct,
      civicTrust: this.civicTrust,
      supply: this.supply,
      policies: { ...this.policies },
      districts: this.districts.map((d) => ({ ...d })),
      selectedDistrictId: this.selectedDistrictId,
      activeModifiers: this.activeModifiers.map((m) => ({ ...m })),
      activeEvent: this.activeEvent,
      eventLog: [...this.eventLog],
      history: this.history,
      outcome: this.outcome,
      score: liveScore,
      bestScore: this.bestScore,
    };
  }

  private clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, v));
  }
}

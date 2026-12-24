import {
  BuildingBlueprint,
  CreditRating,
  PendingEvent,
  PremiumPolicy,
  SimSnapshot,
  StormOutcome,
  SurgeTier,
  YearReport,
  ZoneId,
  ZoneState,
} from './types';

export const CREDIT_SCALE: CreditRating[] = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'Junk'];

export const STORM_SPECS: Record<'10yr' | '50yr' | '100yr', { prob: number; baseSurgeM: number; label: string }> = {
  '10yr': { prob: 0.10, baseSurgeM: 1.85, label: '10-Year Surge' },
  '50yr': { prob: 0.02, baseSurgeM: 3.45, label: '50-Year Surge' },
  '100yr': { prob: 0.01, baseSurgeM: 4.85, label: '100-Year Surge' },
};

export const SEAWALL_CRESTS_M = [0, 2.25, 3.25, 4.25];
export const WETLAND_COSTS_M = [0.9, 1.25, 1.6];
export const SEAWALL_COSTS_M = [1.2, 1.65, 2.1];
export const ELEV_BASE_COSTS_M: Record<ZoneId, number[]> = {
  shore: [0.9, 1.15, 1.4],
  terrace: [1.0, 1.25, 1.5],
  ridge: [0.8, 1.0, 1.2],
};

export const BUILDINGS: BuildingBlueprint[] = [
  // Zone A: Low-Lying Shore (0-2m)
  { id: 'sh-1', zone: 'shore', u: 0.39, v: 0.12, spriteKey: 'house_shore', baseElevationM: 1.1, propertyValueM: 1.4 },
  { id: 'sh-2', zone: 'shore', u: 0.44, v: 0.25, spriteKey: 'house_shore', baseElevationM: 1.25, propertyValueM: 1.4 },
  { id: 'sh-3', zone: 'shore', u: 0.48, v: 0.40, spriteKey: 'house_shore', baseElevationM: 1.15, propertyValueM: 1.5 },
  { id: 'sh-4', zone: 'shore', u: 0.49, v: 0.55, spriteKey: 'house_shore', baseElevationM: 1.2, propertyValueM: 1.5 },
  { id: 'sh-5', zone: 'shore', u: 0.45, v: 0.72, spriteKey: 'house_shore', baseElevationM: 1.3, propertyValueM: 1.3 },
  { id: 'sh-6', zone: 'shore', u: 0.42, v: 0.87, spriteKey: 'house_shore', baseElevationM: 1.15, propertyValueM: 1.3 },

  // Zone B: Mid-Terrace (2-5m)
  { id: 'tr-1', zone: 'terrace', u: 0.57, v: 0.14, spriteKey: 'house_terrace', baseElevationM: 3.2, propertyValueM: 1.8 },
  { id: 'tr-2', zone: 'terrace', u: 0.62, v: 0.32, spriteKey: 'house_terrace', baseElevationM: 3.35, propertyValueM: 1.8 },
  { id: 'tr-3', zone: 'terrace', u: 0.67, v: 0.50, spriteKey: 'house_terrace', baseElevationM: 3.15, propertyValueM: 1.9 },
  { id: 'tr-4', zone: 'terrace', u: 0.63, v: 0.69, spriteKey: 'house_terrace', baseElevationM: 3.4, propertyValueM: 1.8 },
  { id: 'tr-5', zone: 'terrace', u: 0.58, v: 0.86, spriteKey: 'house_terrace', baseElevationM: 3.25, propertyValueM: 1.7 },

  // Zone C: High Ridge (5m+)
  { id: 'rg-1', zone: 'ridge', u: 0.81, v: 0.17, spriteKey: 'house_ridge', baseElevationM: 5.5, propertyValueM: 2.2 },
  { id: 'rg-2', zone: 'ridge', u: 0.86, v: 0.40, spriteKey: 'house_ridge', baseElevationM: 5.7, propertyValueM: 2.2 },
  { id: 'rg-3', zone: 'ridge', u: 0.84, v: 0.64, spriteKey: 'house_ridge', baseElevationM: 5.55, propertyValueM: 2.2 },
  { id: 'rg-4', zone: 'ridge', u: 0.79, v: 0.85, spriteKey: 'house_ridge', baseElevationM: 5.65, propertyValueM: 2.2 },
];

export class ActuarialSimulation {
  private snap: SimSnapshot;
  private rngState = 133742;

  constructor() {
    this.snap = this.createInitialState();
    this.recomputeActuarialMetrics();
  }

  private createInitialState(): SimSnapshot {
    const makeZone = (id: ZoneId, name: string, bandLabel: string, baseElevationM: number): ZoneState => {
      const bldgs = BUILDINGS.filter((b) => b.zone === id);
      const totalValueM = bldgs.reduce((acc, b) => acc + b.propertyValueM, 0);
      return {
        id,
        name,
        bandLabel,
        baseElevationM,
        elevationLevel: 0,
        buildingCount: bldgs.length,
        extraExposureM: 0,
        totalValueM,
        ealM: 0,
        annualPremiumM: 0,
        damageByTier: { '10yr': 0, '50yr': 0, '100yr': 0 },
      };
    };

    return {
      screen: 'title',
      year: 1,
      maxYears: 20,
      seaLevelRiseM: 0,
      reservesM: 4.5,
      creditRating: 'AA',
      creditIndex: 1,
      policy: 'balanced',
      pressure: 20,
      wetlandLevel: 0,
      seawallLevel: 0,
      seawallCrestM: 0,
      bailoutCount: 0,
      annualDebtServiceM: 0,
      totalEalM: 0,
      totalPremiumM: 0,
      totalAvoidedDamageM: 0,
      totalPaidClaimsM: 0,
      selectedZone: null,
      previewSurge: 'none',
      isSimulatingStorm: false,
      victory: null,
      score: 0,
      zones: {
        shore: makeZone('shore', 'Low Shore', '0–2m', 1.2),
        terrace: makeZone('terrace', 'Mid Terrace', '2–5m', 3.25),
        ridge: makeZone('ridge', 'High Ridge', '5m+', 5.6),
      },
      lastReport: null,
      pendingEvent: null,
    };
  }

  public reset(screen: 'title' | 'playing' = 'playing'): SimSnapshot {
    this.rngState = 133742 + Math.floor(Math.random() * 9000);
    this.snap = this.createInitialState();
    this.snap.screen = screen;
    this.recomputeActuarialMetrics();
    return this.getSnapshot();
  }

  public getSnapshot(): SimSnapshot {
    return this.snap;
  }

  public setScreen(screen: 'title' | 'playing' | 'gameover'): void {
    this.snap.screen = screen;
  }

  public setSelectedZone(zone: ZoneId | null): void {
    this.snap.selectedZone = zone;
  }

  public setPreviewSurge(tier: SurgeTier): void {
    this.snap.previewSurge = tier;
  }

  public setPolicy(policy: PremiumPolicy): void {
    this.snap.policy = policy;
    this.recomputeActuarialMetrics();
  }

  public setSimulatingStorm(active: boolean): void {
    this.snap.isSimulatingStorm = active;
  }

  /** Effective surge height in meters for a given storm return tier. */
  public getEffectiveSurgeM(tier: '10yr' | '50yr' | '100yr'): {
    rawSurgeM: number;
    effectiveSurgeM: number;
    seawallBlocked: boolean;
    seawallOvertopped: boolean;
  } {
    const base = STORM_SPECS[tier].baseSurgeM;
    const rawSurgeM = base + this.snap.seaLevelRiseM;
    const wetlandAttenuationM = this.snap.wetlandLevel * 0.35;
    const effectiveSurgeM = Math.max(0.4, rawSurgeM - wetlandAttenuationM);
    const crest = SEAWALL_CRESTS_M[this.snap.seawallLevel];
    const seawallBlocked = crest > 0 && effectiveSurgeM <= crest;
    const seawallOvertopped = crest > 0 && effectiveSurgeM > crest;
    return { rawSurgeM, effectiveSurgeM, seawallBlocked, seawallOvertopped };
  }

  /** Computes zone damage in $M for a given storm tier. */
  public computeZoneDamageM(
    zoneId: ZoneId,
    tier: '10yr' | '50yr' | '100yr',
    ignoreMitigation = false
  ): number {
    const z = this.snap.zones[zoneId];
    const baseSurge = STORM_SPECS[tier].baseSurgeM + this.snap.seaLevelRiseM;
    const wetlandAtten = ignoreMitigation ? 0 : this.snap.wetlandLevel * 0.35;
    const effectiveSurge = Math.max(0.4, baseSurge - wetlandAtten);
    const elevBoost = ignoreMitigation ? 0 : z.elevationLevel * 0.8;
    const effElev = z.baseElevationM + elevBoost;

    const depth = effectiveSurge - effElev;
    if (depth <= 0) return 0;

    // Damage ratio scales smoothly with flood depth (0..2.8m => up to 62% of structure value)
    let damageRatio = Math.min(0.62, 0.12 + depth * 0.18);

    // Wetlands also shrink flood-zone area (-12% per level)
    if (!ignoreMitigation && this.snap.wetlandLevel > 0) {
      damageRatio *= 1 - this.snap.wetlandLevel * 0.12;
    }

    // Seawall blocks up to its crest; if overtopped, wave spills over with minimal protection
    if (!ignoreMitigation && this.snap.seawallLevel > 0) {
      const crest = SEAWALL_CRESTS_M[this.snap.seawallLevel];
      if (effectiveSurge <= crest) {
        damageRatio *= 0.10; // 90% blocked (minor seepage only)
      } else {
        damageRatio *= 0.96; // Overtopped!
      }
    }

    const exposure = z.totalValueM + z.extraExposureM;
    return Number((exposure * damageRatio).toFixed(3));
  }

  /** Checks if an individual building is flooded under a given surge tier. */
  public isBuildingAtRisk(b: BuildingBlueprint, tier: SurgeTier): boolean {
    if (tier === 'none') return false;
    const z = this.snap.zones[b.zone];
    const { effectiveSurgeM, seawallBlocked } = this.getEffectiveSurgeM(tier);
    if (seawallBlocked) return false;
    const effElev = b.baseElevationM + z.elevationLevel * 0.8;
    return effectiveSurgeM > effElev;
  }

  public recomputeActuarialMetrics(): void {
    this.snap.seawallCrestM = SEAWALL_CRESTS_M[this.snap.seawallLevel];
    let totalEal = 0;

    (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
      const z = this.snap.zones[zid];
      const d10 = this.computeZoneDamageM(zid, '10yr');
      const d50 = this.computeZoneDamageM(zid, '50yr');
      const d100 = this.computeZoneDamageM(zid, '100yr');
      z.damageByTier = { '10yr': d10, '50yr': d50, '100yr': d100 };

      // Geometric probability EAL = sum(P_i * Damage_i)
      const eal =
        STORM_SPECS['10yr'].prob * d10 +
        STORM_SPECS['50yr'].prob * d50 +
        STORM_SPECS['100yr'].prob * d100;
      z.ealM = Number(eal.toFixed(3));
      totalEal += z.ealM;
    });

    this.snap.totalEalM = Number(totalEal.toFixed(3));

    // Compute premiums based on selected pricing policy
    const totalBldgs =
      this.snap.zones.shore.buildingCount +
      this.snap.zones.terrace.buildingCount +
      this.snap.zones.ridge.buildingCount;

    let totalPrem = 0;
    (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
      const z = this.snap.zones[zid];
      let prem = 0;
      if (this.snap.policy === 'subsidized') {
        // Underprices total risk at 65% and flattens across all properties
        prem = this.snap.totalEalM * 0.65 * (z.buildingCount / totalBldgs);
      } else if (this.snap.policy === 'balanced') {
        // 100% EAL with partial cross-subsidy
        const flatShare = this.snap.totalEalM * (z.buildingCount / totalBldgs);
        prem = z.ealM * 0.65 + flatShare * 0.35;
      } else {
        // Risk-Reflective Actuarial: prices each zone at 122% of its true EAL + small ridge base fee
        prem = z.ealM * 1.22 + (z.ealM < 0.01 ? 0.02 : 0);
      }
      z.annualPremiumM = Number(prem.toFixed(3));
      totalPrem += z.annualPremiumM;
    });

    this.snap.totalPremiumM = Number(totalPrem.toFixed(3));
    this.updateCreditRating();
    this.updateScore();
  }

  private updateCreditRating(): void {
    const eal = Math.max(0.25, this.snap.totalEalM);
    const ratio = this.snap.reservesM / eal;

    let idx: number;
    if (this.snap.reservesM < -5.5 || this.snap.bailoutCount >= 3) idx = 6; // Junk
    else if (this.snap.reservesM < 0) idx = 5; // B
    else if (ratio >= 8.0 && this.snap.bailoutCount === 0) idx = 0; // AAA
    else if (ratio >= 5.0 && this.snap.bailoutCount === 0) idx = 1; // AA
    else if (ratio >= 3.2) idx = 2; // A
    else if (ratio >= 1.8) idx = 3; // BBB
    else if (ratio >= 0.8) idx = 4; // BB
    else idx = 5; // B

    // Bailouts penalize max achievable credit rating
    idx = Math.min(6, Math.max(idx, this.snap.bailoutCount * 2));

    this.snap.creditIndex = idx;
    this.snap.creditRating = CREDIT_SCALE[idx];
  }

  private updateScore(): void {
    const creditBonus = (6 - this.snap.creditIndex) * 400;
    const reservePts = Math.max(0, Math.round(this.snap.reservesM * 250));
    const avoidedPts = Math.round(this.snap.totalAvoidedDamageM * 180);
    const yearPts = (this.snap.year - 1) * 120;
    this.snap.score = Math.max(0, creditBonus + reservePts + avoidedPts + yearPts);
  }

  public getElevateCostM(zoneId: ZoneId): number | null {
    const lvl = this.snap.zones[zoneId].elevationLevel;
    if (lvl >= 3) return null;
    return ELEV_BASE_COSTS_M[zoneId][lvl];
  }

  public getWetlandCostM(): number | null {
    if (this.snap.wetlandLevel >= 3) return null;
    return WETLAND_COSTS_M[this.snap.wetlandLevel];
  }

  public getSeawallCostM(): number | null {
    if (this.snap.seawallLevel >= 3) return null;
    return SEAWALL_COSTS_M[this.snap.seawallLevel];
  }

  public upgradeElevation(zoneId: ZoneId): boolean {
    const cost = this.getElevateCostM(zoneId);
    if (cost === null || this.snap.reservesM < cost) return false;
    this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
    this.snap.zones[zoneId].elevationLevel += 1;
    this.snap.pressure = Math.max(0, this.snap.pressure - 4);
    this.recomputeActuarialMetrics();
    return true;
  }

  public upgradeWetlands(): boolean {
    const cost = this.getWetlandCostM();
    if (cost === null || this.snap.reservesM < cost) return false;
    this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
    this.snap.wetlandLevel += 1;
    this.snap.pressure = Math.max(0, this.snap.pressure - 3);
    this.recomputeActuarialMetrics();
    return true;
  }

  public upgradeSeawall(): boolean {
    const cost = this.getSeawallCostM();
    if (cost === null || this.snap.reservesM < cost) return false;
    this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
    this.snap.seawallLevel += 1;
    this.snap.pressure = Math.max(0, this.snap.pressure - 5);
    this.recomputeActuarialMetrics();
    return true;
  }

  private nextRand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  /** Rolls and settles one full simulation year. */
  public simulateYear(forcedOutcome?: StormOutcome): YearReport | null {
    if (this.snap.screen !== 'playing' || this.snap.pendingEvent) return null;

    // Roll storm outcome using geometric return probabilities
    let outcome: StormOutcome;
    if (forcedOutcome) {
      outcome = forcedOutcome;
    } else {
      const r = this.nextRand();
      // Slight climate amplification on storm frequency in later decade
      const climateBump = this.snap.year >= 11 ? 1.25 : 1.0;
      const p100 = STORM_SPECS['100yr'].prob * climateBump;
      const p50 = STORM_SPECS['50yr'].prob * climateBump;
      const p10 = STORM_SPECS['10yr'].prob * climateBump;
      if (r < p100) outcome = '100yr';
      else if (r < p100 + p50) outcome = '50yr';
      else if (r < p100 + p50 + p10) outcome = '10yr';
      else outcome = 'calm';
    }

    const damageByZone: Record<ZoneId, number> = { shore: 0, terrace: 0, ridge: 0 };
    let rawSurgeM = 0;
    let effectiveSurgeM = 0;
    let seawallBlocked = false;
    let seawallOvertopped = false;
    let stormPayoutM = 0;

    if (outcome !== 'calm') {
      const surgeInfo = this.getEffectiveSurgeM(outcome);
      rawSurgeM = Number(surgeInfo.rawSurgeM.toFixed(2));
      effectiveSurgeM = Number(surgeInfo.effectiveSurgeM.toFixed(2));
      seawallBlocked = surgeInfo.seawallBlocked;
      seawallOvertopped = surgeInfo.seawallOvertopped;

      (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
        const dmg = this.computeZoneDamageM(zid, outcome, false);
        const unmitigated = this.computeZoneDamageM(zid, outcome, true);
        damageByZone[zid] = dmg;
        stormPayoutM += dmg;
        this.snap.totalAvoidedDamageM = Number(
          (this.snap.totalAvoidedDamageM + Math.max(0, unmitigated - dmg)).toFixed(3)
        );
      });
    }

    stormPayoutM = Number(stormPayoutM.toFixed(3));
    this.snap.totalPaidClaimsM = Number((this.snap.totalPaidClaimsM + stormPayoutM).toFixed(3));

    const premiumCollectedM = this.snap.totalPremiumM;
    // Investment yield on positive reserves scales with municipal credit rating
    const yieldRate = this.snap.creditIndex <= 1 ? 0.045 : this.snap.creditIndex <= 3 ? 0.03 : 0.015;
    const interestEarnedM =
      this.snap.reservesM > 0 ? Number((this.snap.reservesM * yieldRate).toFixed(3)) : 0;
    const debtPaidM = this.snap.annualDebtServiceM;

    const netChangeM = Number((premiumCollectedM + interestEarnedM - debtPaidM - stormPayoutM).toFixed(3));
    this.snap.reservesM = Number((this.snap.reservesM + netChangeM).toFixed(3));

    // Update developer & political lobbying pressure
    const pressureDelta =
      this.snap.policy === 'subsidized' ? -9 : this.snap.policy === 'balanced' ? 2 : 9;
    this.snap.pressure = Math.max(0, Math.min(100, this.snap.pressure + pressureDelta));

    // Advance year & sea-level rise
    const settledYear = this.snap.year;
    if (this.snap.year < this.snap.maxYears) {
      this.snap.year += 1;
      // Accelerating sea-level rise (~0.04m early -> ~0.07m late, reaching ~1.05m by Year 20)
      const slrStep = 0.04 + (this.snap.year / this.snap.maxYears) * 0.03;
      this.snap.seaLevelRiseM = Number((this.snap.seaLevelRiseM + slrStep).toFixed(2));
    } else {
      this.snap.year += 1; // Triggers Year 20 completion check
    }

    this.recomputeActuarialMetrics();

    const report: YearReport = {
      year: settledYear,
      outcome,
      rawSurgeM,
      effectiveSurgeM,
      seawallBlocked,
      seawallOvertopped,
      premiumCollectedM,
      interestEarnedM,
      debtPaidM,
      stormPayoutM,
      netChangeM,
      damageByZone,
      reservesAfterM: this.snap.reservesM,
      creditAfter: this.snap.creditRating,
    };
    this.snap.lastReport = report;

    // Check insolvency / bailout / end-of-term / lobbying events
    this.evaluatePostYearTriggers(settledYear);

    return report;
  }

  private evaluatePostYearTriggers(settledYear: number): void {
    // 1. Insolvent reserves (< 0) -> Bailout Loan or Municipal Default
    if (this.snap.reservesM < 0) {
      if (this.snap.bailoutCount >= 2 || this.snap.creditRating === 'Junk') {
        this.snap.victory = false;
        this.snap.screen = 'gameover';
        return;
      }
      this.snap.pendingEvent = {
        kind: 'bailout',
        tag: 'Solvency Emergency',
        title: 'Insurance Pool Deficit — State Bailout Needed',
        body: `Storm payouts pushed municipal reserves to -$${Math.abs(this.snap.reservesM).toFixed(2)}M. Accept an emergency State Liquidity Loan to keep the town insured, or declare default.`,
        choices: [
          {
            id: 'accept_bailout',
            title: 'Accept State Bailout Loan (+$3.50M)',
            effectText: '+$3.50M reserves · +$0.45M/yr debt service · Credit downgrade',
            apply: () => {
              this.snap.reservesM = Number((this.snap.reservesM + 3.5).toFixed(3));
              this.snap.bailoutCount += 1;
              this.snap.annualDebtServiceM = Number((this.snap.annualDebtServiceM + 0.45).toFixed(2));
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
              this.checkYear20Completion();
            },
          },
          {
            id: 'declare_default',
            title: 'Declare Pool Default',
            effectText: 'End actuarial term immediately',
            apply: () => {
              this.snap.pendingEvent = null;
              this.snap.victory = false;
              this.snap.screen = 'gameover';
            },
          },
        ],
      };
      return;
    }

    // 2. Reached end of Year 20?
    if (this.checkYear20Completion()) return;

    // 3. Developer Lobbying Event (high pressure or milestone years 5, 10, 15)
    if (
      this.snap.pressure >= 70 ||
      settledYear === 5 ||
      settledYear === 10 ||
      settledYear === 15
    ) {
      this.triggerDeveloperEvent(settledYear);
    }
  }

  private checkYear20Completion(): boolean {
    if (this.snap.year > this.snap.maxYears) {
      this.snap.year = this.snap.maxYears;
      const solvent = this.snap.reservesM >= 0 && this.snap.creditIndex <= 3; // BBB or better
      this.snap.victory = solvent;
      this.snap.screen = 'gameover';
      return true;
    }
    return false;
  }

  private triggerDeveloperEvent(year: number): void {
    const highPressure = this.snap.pressure >= 70;
    this.snap.pendingEvent = {
      kind: 'lobbying',
      tag: highPressure ? 'Political Pressure Peak' : `Year ${year} Coastal Council`,
      title: highPressure
        ? 'Developers Demand Premium Freeze'
        : 'Waterfront Condo Proposal (Low Shore)',
      body: highPressure
        ? 'Real-estate lobbyists are pressuring City Council over risk-reflective insurance rates. They threaten to block resilience budgets unless you offer concessions.'
        : 'A coastal consortium proposes new luxury villas along the 0–2m Low-Lying Shore. Approving brings an immediate fee windfall, but expands flood exposure.',
      choices: highPressure
        ? [
            {
              id: 'concede_subsidy',
              title: 'Switch to Subsidized Rates Temporarily',
              effectText: 'Policy -> Subsidized · -30% Pressure',
              apply: () => {
                this.snap.policy = 'subsidized';
                this.snap.pressure = Math.max(0, this.snap.pressure - 30);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
            {
              id: 'fund_rebate',
              title: 'Offer Elevation Grant Rebate (-$0.65M)',
              effectText: '-$0.65M reserves · -25% Pressure · Keep policy',
              apply: () => {
                this.snap.reservesM = Number((this.snap.reservesM - 0.65).toFixed(3));
                this.snap.pressure = Math.max(0, this.snap.pressure - 25);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
            {
              id: 'hold_firm',
              title: 'Hold Firm on Actuarial Science',
              effectText: 'Keep policy & reserves · Pressure stays high',
              apply: () => {
                this.snap.pressure = Math.max(50, this.snap.pressure - 10);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
          ]
        : [
            {
              id: 'approve_raw',
              title: 'Approve Standard Beachfront Condos',
              effectText: '+$0.85M fee windfall · +$2.4M Shore flood exposure · -18% Pressure',
              apply: () => {
                this.snap.reservesM = Number((this.snap.reservesM + 0.85).toFixed(3));
                this.snap.zones.shore.extraExposureM = Number(
                  (this.snap.zones.shore.extraExposureM + 2.4).toFixed(2)
                );
                this.snap.pressure = Math.max(0, this.snap.pressure - 18);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
            {
              id: 'require_stilts',
              title: 'Mandate Elevated Pilings (Compromise)',
              effectText: '+$0.35M fee · +$0.8M Terrace exposure · -8% Pressure',
              apply: () => {
                this.snap.reservesM = Number((this.snap.reservesM + 0.35).toFixed(3));
                this.snap.zones.terrace.extraExposureM = Number(
                  (this.snap.zones.terrace.extraExposureM + 0.8).toFixed(2)
                );
                this.snap.pressure = Math.max(0, this.snap.pressure - 8);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
            {
              id: 'reject_zoning',
              title: 'Reject — Preserve Coastal Buffer',
              effectText: 'No new flood exposure · +14% Pressure',
              apply: () => {
                this.snap.pressure = Math.min(100, this.snap.pressure + 14);
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
              },
            },
          ],
    };
  }
}

import {
  BondOperation,
  EconomicShock,
  EconomySnapshot,
  GameScreen,
  HearingEvent,
  LagImpulse,
  ProjectionPoint,
  QuarterRecord,
  VoteState,
} from '../types';

const SHOCK_DECK: EconomicShock[] = [
  {
    id: 'energy_spike',
    title: 'Global Energy Supply Spike',
    headline: 'Crude oil and natural gas prices jump 28% amid shipping disruptions. Cost-push inflation rises.',
    inflationDelta: 1.35,
    unemploymentDelta: 0.25,
    gdpDelta: -0.55,
    severity: 'crimson',
  },
  {
    id: 'supply_crunch',
    title: 'Semiconductor & Freight Bottleneck',
    headline: 'Port congestion and component shortages push goods prices higher while slowing factory output.',
    inflationDelta: 1.1,
    unemploymentDelta: 0.2,
    gdpDelta: -0.45,
    severity: 'amber',
  },
  {
    id: 'tech_boom',
    title: 'Automation & Productivity Surge',
    headline: 'Rapid industrial adoption lifts real output while easing unit labor cost pressures.',
    inflationDelta: -0.55,
    unemploymentDelta: -0.3,
    gdpDelta: 0.95,
    severity: 'emerald',
  },
  {
    id: 'credit_freeze',
    title: 'Regional Banking Credit Crunch',
    headline: 'Commercial lenders tighten underwriting abruptly, dampening investment and hiring.',
    inflationDelta: -0.5,
    unemploymentDelta: 0.95,
    gdpDelta: -1.1,
    severity: 'crimson',
  },
  {
    id: 'fiscal_wave',
    title: 'Parliamentary Fiscal Stimulus Package',
    headline: 'Large infrastructure and household transfers boost aggregate demand and tighten labor markets.',
    inflationDelta: 0.95,
    unemploymentDelta: -0.5,
    gdpDelta: 0.85,
    severity: 'amber',
  },
  {
    id: 'commodity_glut',
    title: 'Global Commodity Deflation',
    headline: 'Bumper harvests and weaker overseas demand pull raw material prices sharply downward.',
    inflationDelta: -0.9,
    unemploymentDelta: 0.35,
    gdpDelta: -0.35,
    severity: 'amber',
  },
];

// Deterministic PRNG (Mulberry32) so sim() and playtests are repeatable while still lively
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TARGET_INFLATION = 2.0;
export const NATURAL_UNEMPLOYMENT = 4.5;
export const POTENTIAL_GDP = 2.2;
export const NEUTRAL_REAL_RATE = 1.5;

export class EconomyEngine {
  private rng = mulberry32(4712026);
  private screen: GameScreen = 'title';
  private quarter = 1;
  private readonly maxTermQuarters = 20;
  private endlessMode = false;
  private autoPlay = false;

  // Player policy levers
  private policyRate = 3.75; // 0.00 to 10.00 in 0.25 steps
  private prevPolicyRate = 3.75;
  private bondOps: BondOperation = 'NEUTRAL';
  private prevBondOps: BondOperation = 'NEUTRAL';
  private reserveRatio = 10; // 2 to 20 in 2% steps

  // Core macro indicators (start slightly warm so player has immediate decisions)
  private inflation = 3.5;
  private unemployment = 4.1;
  private gdpGrowth = 2.7;
  private credibility = 78;
  private inflationExpectations = 2.8;
  private volatility = 0;

  // Scoring & streak
  private score = 0;
  private bestScore = 0;
  private softLandingQuarters = 0;
  private softLandingStreak = 0;

  // Multi-quarter policy transmission queue (index 0 = oldest/closest to full pass-through, index 3 = newest)
  private lagQueue: LagImpulse[] = [];
  private history: QuarterRecord[] = [];

  // Events & political pressure
  private activeShock: EconomicShock | null = null;
  private usedShockIds = new Set<string>();
  private nextShockQuarter = 3;

  private activeHearing: HearingEvent | null = null;
  private hearingFeedback: string | null = null;
  private lastHearingQuarter = -3;
  private driftQuarters = 0;

  private vote: VoteState | null = null;
  private survivedVotes = 0;
  private voteCooldownUntil = 0;

  private endReason = '';
  private grade: 'S' | 'A' | 'B' | 'C' | 'F' = 'B';

  constructor(bestScore = 0) {
    this.bestScore = bestScore;
    this.reset('title');
  }

  public setBestScore(best: number): void {
    if (best > this.bestScore) this.bestScore = best;
  }

  public reset(initialScreen: GameScreen = 'playing'): void {
    this.rng = mulberry32(4712026 + Math.floor(Math.random() * 997));
    this.screen = initialScreen;
    this.quarter = 1;
    this.endlessMode = false;
    this.autoPlay = false;

    this.policyRate = 3.75;
    this.prevPolicyRate = 3.75;
    this.bondOps = 'NEUTRAL';
    this.prevBondOps = 'NEUTRAL';
    this.reserveRatio = 10;

    this.inflation = 3.5;
    this.unemployment = 4.1;
    this.gdpGrowth = 2.7;
    this.credibility = 78;
    this.inflationExpectations = 2.8;
    this.volatility = 0;

    this.score = 0;
    this.softLandingQuarters = 0;
    this.softLandingStreak = 0;

    // Seed 3 neutral-slightly-accommodative pipeline impulses from prior committee
    this.lagQueue = [
      { stance: -0.35, quartersLeft: 1, label: 'Prior Easing' },
      { stance: -0.2, quartersLeft: 2, label: 'Prior Easing' },
      { stance: 0.0, quartersLeft: 3, label: 'Neutral' },
    ];

    this.history = [
      {
        quarter: 0,
        inflation: 3.1,
        unemployment: 4.3,
        gdpGrowth: 2.5,
        policyRate: 3.5,
        credibility: 80,
        bondOps: 'NEUTRAL',
        reserveRatio: 10,
      },
      {
        quarter: 1,
        inflation: this.inflation,
        unemployment: this.unemployment,
        gdpGrowth: this.gdpGrowth,
        policyRate: this.policyRate,
        credibility: this.credibility,
        bondOps: this.bondOps,
        reserveRatio: this.reserveRatio,
      },
    ];

    this.activeShock = null;
    this.usedShockIds.clear();
    this.nextShockQuarter = 3;
    this.activeHearing = null;
    this.hearingFeedback = null;
    this.lastHearingQuarter = -3;
    this.driftQuarters = 0;
    this.vote = null;
    this.survivedVotes = 0;
    this.voteCooldownUntil = 0;
    this.endReason = '';
    this.grade = 'B';
  }

  public startFromTitle(): void {
    if (this.screen === 'title') {
      this.screen = 'playing';
    }
  }

  public setPolicyRate(rate: number): void {
    const clamped = Math.max(0, Math.min(10, Math.round(rate * 4) / 4));
    this.policyRate = clamped;
  }

  public adjustPolicyRate(delta: number): void {
    this.setPolicyRate(this.policyRate + delta);
  }

  public setBondOps(op: BondOperation): void {
    this.bondOps = op;
  }

  public setReserveRatio(ratio: number): void {
    const clamped = Math.max(2, Math.min(20, Math.round(ratio / 2) * 2));
    this.reserveRatio = clamped;
  }

  public adjustReserveRatio(delta: number): void {
    this.setReserveRatio(this.reserveRatio + delta);
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled;
  }

  public toggleAutoPlay(): boolean {
    this.autoPlay = !this.autoPlay;
    return this.autoPlay;
  }

  public continueEndless(): void {
    if (this.screen === 'victory') {
      this.endlessMode = true;
      this.screen = 'playing';
    }
  }

  public dismissShock(): void {
    this.activeShock = null;
  }

  /**
   * Computes current monetary policy stance:
   * Positive = Contractionary (tightening, cools inflation, raises unemployment)
   * Negative = Expansionary (easing, stimulates growth, raises inflation)
   */
  public computeCurrentStance(
    rate = this.policyRate,
    bondOps = this.bondOps,
    reserveRatio = this.reserveRatio,
    expectations = this.inflationExpectations
  ): number {
    const realRate = rate - expectations;
    const rateStance = (realRate - NEUTRAL_REAL_RATE) * 0.72;
    const bondStance = bondOps === 'QT' ? 0.85 : bondOps === 'QE' ? -0.85 : 0;
    // Lower reserve ratio expands money multiplier (100/RR), higher restricts credit
    const reserveStance = (reserveRatio - 10) * 0.11;
    return Number((rateStance + bondStance + reserveStance).toFixed(2));
  }

  private getStanceLabel(stance: number): string {
    if (stance >= 1.35) return 'Strongly Contractionary';
    if (stance >= 0.4) return 'Contractionary';
    if (stance <= -1.35) return 'Strongly Expansionary';
    if (stance <= -0.4) return 'Expansionary';
    return 'Neutral Calibration';
  }

  /**
   * Advance simulation by one fiscal quarter.
   * Returns event tags for SFX/visual cues.
   */
  public advanceQuarter(): {
    shockTriggered: boolean;
    hearingTriggered: boolean;
    voteTriggered: boolean;
    victory: boolean;
    gameover: boolean;
    softLandingHit: boolean;
  } {
    const result = {
      shockTriggered: false,
      hearingTriggered: false,
      voteTriggered: false,
      victory: false,
      gameover: false,
      softLandingHit: false,
    };

    if (this.screen !== 'playing') return result;

    this.quarter += 1;
    this.hearingFeedback = null;

    // 1. Check for whipsaw overreaction
    const rateJump = Math.abs(this.policyRate - this.prevPolicyRate);
    const bondFlip =
      (this.prevBondOps === 'QE' && this.bondOps === 'QT') ||
      (this.prevBondOps === 'QT' && this.bondOps === 'QE');

    if (rateJump >= 1.25 || bondFlip) {
      const penalty = (rateJump >= 1.25 ? (rateJump - 0.75) * 0.7 : 0) + (bondFlip ? 0.7 : 0);
      this.volatility = Math.min(3.0, this.volatility + penalty);
      this.credibility = Math.max(0, this.credibility - Math.round(penalty * 3.5));
    } else {
      this.volatility = Math.max(0, this.volatility * 0.65 - 0.08);
    }

    // 2. Push current policy stance into the 4-quarter lag pipeline
    const currentStance = this.computeCurrentStance();
    const impulseLabel =
      currentStance > 0.35 ? 'Tightening' : currentStance < -0.35 ? 'Easing' : 'Neutral';

    // Age existing impulses and drop completed ones
    for (const item of this.lagQueue) {
      item.quartersLeft -= 1;
    }
    const arrivingNow = this.lagQueue.filter((i) => i.quartersLeft <= 0);
    this.lagQueue = this.lagQueue.filter((i) => i.quartersLeft > 0);
    this.lagQueue.push({
      stance: currentStance,
      quartersLeft: 4,
      label: impulseLabel,
    });

    // Weighted multi-quarter transmission:
    // GDP reacts fastest (Q+1, Q+2), Unemployment reacts mid (Q+2, Q+3), Inflation reacts slowest (Q+3, Q+4)
    const getStanceAtLag = (quartersLeft: number): number => {
      const found = this.lagQueue.find((i) => i.quartersLeft === quartersLeft);
      return found ? found.stance : 0;
    };
    const tailStance = arrivingNow.length > 0 ? arrivingNow[0].stance : getStanceAtLag(1);
    const lag1 = getStanceAtLag(3); // 1 quarter ago
    const lag2 = getStanceAtLag(2); // 2 quarters ago
    const lag3 = getStanceAtLag(1); // 3 quarters ago
    const lag4 = tailStance;        // 4 quarters ago

    const gdpImpulse = 0.25 * currentStance + 0.45 * lag1 + 0.2 * lag2 + 0.1 * lag3;
    const unempImpulse = 0.1 * lag1 + 0.4 * lag2 + 0.35 * lag3 + 0.15 * lag4;
    const inflImpulse = 0.05 * lag1 + 0.25 * lag2 + 0.45 * lag3 + 0.25 * lag4;

    // 3. Occasional economic shock
    let shockInfl = 0;
    let shockUnemp = 0;
    let shockGdp = 0;
    if (this.quarter >= this.nextShockQuarter && this.quarter < this.maxTermQuarters) {
      const available = SHOCK_DECK.filter((s) => !this.usedShockIds.has(s.id));
      const pool = available.length > 0 ? available : SHOCK_DECK;
      const chosen = pool[Math.floor(this.rng() * pool.length)];
      this.usedShockIds.add(chosen.id);
      this.activeShock = chosen;
      shockInfl = chosen.inflationDelta;
      shockUnemp = chosen.unemploymentDelta;
      shockGdp = chosen.gdpDelta;
      this.nextShockQuarter = this.quarter + 3 + Math.floor(this.rng() * 3);
      result.shockTriggered = true;
    } else if (this.activeShock && this.quarter > this.nextShockQuarter - 2) {
      this.activeShock = null;
    }

    // 4. Macroeconomic Dynamics (Phillips Curve + Okun's Law + Expectations Anchoring)
    const noise = (this.rng() - 0.5) * 0.22;
    const whipsawWave =
      this.volatility > 0.4 ? Math.sin(this.quarter * 1.9) * this.volatility * 0.48 : 0;

    // GDP Growth responds to policy impulse and mean-reverts toward potential GDP
    const targetGdp = POTENTIAL_GDP - gdpImpulse * 0.95 + shockGdp + whipsawWave;
    this.gdpGrowth = this.gdpGrowth * 0.45 + targetGdp * 0.55 + noise * 0.6;
    this.gdpGrowth = clamp(this.gdpGrowth, -8.5, 9.5);

    // Okun's Law: Unemployment rises when GDP < Potential, plus lagged policy transmission
    const okunDelta = (POTENTIAL_GDP - this.gdpGrowth) * 0.28 + unempImpulse * 0.32 + shockUnemp;
    const naturalPull = (NATURAL_UNEMPLOYMENT - this.unemployment) * 0.12;
    this.unemployment = clamp(this.unemployment + okunDelta + naturalPull + noise * 0.3, 1.8, 16.0);

    // Inflation Expectations: anchored near 2% when credibility is high, drifts toward actual inflation when credibility is low
    const anchorWeight = clamp(this.credibility / 100, 0.2, 0.92);
    const targetExpectations =
      TARGET_INFLATION * anchorWeight + this.inflation * (1 - anchorWeight);
    this.inflationExpectations = this.inflationExpectations * 0.6 + targetExpectations * 0.4;

    // Phillips Curve: Tight labor market (unemployment < natural) pushes inflation up; slack pulls it down
    const laborGap = NATURAL_UNEMPLOYMENT - this.unemployment;
    const phillipsPressure = laborGap * 0.38;
    const directPolicyCooling = -inflImpulse * 0.55;
    const nextInflation =
      this.inflation * 0.52 +
      this.inflationExpectations * 0.48 +
      phillipsPressure +
      directPolicyCooling +
      shockInfl +
      whipsawWave * 0.65 +
      noise * 0.5;
    this.inflation = clamp(nextInflation, -4.5, 14.0);

    // 5. Mandate Evaluation, Credibility, & Score
    const inflError = Math.abs(this.inflation - TARGET_INFLATION);
    const unempError = Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT);

    const inSoftLanding = inflError <= 0.65 && unempError <= 0.9;
    if (inSoftLanding) {
      this.softLandingQuarters += 1;
      this.softLandingStreak += 1;
      this.credibility = Math.min(100, this.credibility + 3.5);
      this.driftQuarters = Math.max(0, this.driftQuarters - 1);
      result.softLandingHit = true;
    } else {
      this.softLandingStreak = 0;
      const severeDrift =
        this.inflation > 4.2 || this.inflation < 0.4 || this.unemployment > 6.6;
      if (severeDrift) {
        this.driftQuarters += 1;
        const credLoss = Math.min(12, inflError * 1.7 + unempError * 1.5);
        this.credibility = Math.max(0, this.credibility - credLoss);
      } else if (inflError <= 1.1 && unempError <= 1.3) {
        this.credibility = Math.min(100, this.credibility + 1.0);
        this.driftQuarters = Math.max(0, this.driftQuarters - 1);
      } else {
        this.credibility = Math.max(0, this.credibility - 2.0);
      }
    }

    const quarterScore = Math.max(
      0,
      Math.round(120 - inflError * 26 - unempError * 22 + (inSoftLanding ? 45 : 0))
    );
    this.score += quarterScore;
    if (this.score > this.bestScore) this.bestScore = this.score;

    this.prevPolicyRate = this.policyRate;
    this.prevBondOps = this.bondOps;

    // Record history
    this.history.push({
      quarter: this.quarter,
      inflation: round2(this.inflation),
      unemployment: round2(this.unemployment),
      gdpGrowth: round2(this.gdpGrowth),
      policyRate: round2(this.policyRate),
      credibility: Math.round(this.credibility),
      bondOps: this.bondOps,
      reserveRatio: this.reserveRatio,
    });
    if (this.history.length > 28) {
      this.history.shift();
    }

    // 6. Check Collapse Game Over
    if (this.inflation >= 11.5) {
      this.screen = 'gameover';
      this.autoPlay = false;
      this.endReason = `Hyperinflation Spiral (${this.inflation.toFixed(1)}%): Price stability collapsed and the currency lost public trust.`;
      this.grade = 'F';
      result.gameover = true;
      return result;
    }
    if (this.inflation <= -3.2) {
      this.screen = 'gameover';
      this.autoPlay = false;
      this.endReason = `Deflationary Depression (${this.inflation.toFixed(1)}%): Falling prices froze credit and paralyzed household spending.`;
      this.grade = 'F';
      result.gameover = true;
      return result;
    }
    if (this.unemployment >= 13.5) {
      this.screen = 'gameover';
      this.autoPlay = false;
      this.endReason = `Severe Economic Depression (${this.unemployment.toFixed(1)}% unemployment): Prolonged overtightening triggered mass job losses.`;
      this.grade = 'F';
      result.gameover = true;
      return result;
    }

    // 7. Check Emergency Independence-Stripping Vote
    const extremePoliticalCrisis =
      this.credibility <= 26 ||
      (this.driftQuarters >= 4 && this.credibility <= 42);
    if (extremePoliticalCrisis && this.quarter >= this.voteCooldownUntil) {
      this.triggerEmergencyVote();
      result.voteTriggered = true;
      return result;
    }

    // 8. Check Term Complete Victory (End of Year 5 = Q20)
    if (!this.endlessMode && this.quarter >= this.maxTermQuarters) {
      this.screen = 'victory';
      this.autoPlay = false;
      this.grade = this.computeGrade();
      this.endReason =
        this.grade === 'S' || this.grade === 'A'
          ? `Masterful Soft Landing! You guided inflation to ${this.inflation.toFixed(1)}% and unemployment to ${this.unemployment.toFixed(1)}% while defending central bank independence.`
          : `Five-Year Term Complete. The economy endured turbulence, ending at ${this.inflation.toFixed(1)}% inflation and ${this.unemployment.toFixed(1)}% unemployment.`;
      result.victory = true;
      return result;
    }

    // 9. Check Committee Hearing Trigger
    const hearingDue =
      this.quarter - this.lastHearingQuarter >= 4 &&
      (this.credibility <= 58 ||
        this.driftQuarters >= 2 ||
        this.volatility >= 1.35 ||
        this.quarter === 8 ||
        this.quarter === 14);
    if (hearingDue) {
      this.triggerHearing();
      result.hearingTriggered = true;
      return result;
    }

    return result;
  }

  private computeGrade(): 'S' | 'A' | 'B' | 'C' | 'F' {
    const finalPenalty =
      Math.abs(this.inflation - TARGET_INFLATION) * 10 +
      Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) * 10;
    const composite = this.score / 22 + this.credibility * 0.45 + this.softLandingQuarters * 4 - finalPenalty;
    if (composite >= 115) return 'S';
    if (composite >= 88) return 'A';
    if (composite >= 62) return 'B';
    return 'C';
  }

  public triggerHearing(): void {
    this.autoPlay = false;
    this.lastHearingQuarter = this.quarter;
    this.screen = 'hearing';
    this.activeHearing = this.buildContextualHearing();
  }

  private buildContextualHearing(): HearingEvent {
    const stance = this.computeCurrentStance();
    if (this.inflation >= 4.0) {
      return {
        id: 'hearing_inflation',
        title: 'Parliamentary Banking Committee — Inflation Inquiry',
        contextTag: `CPI AT ${this.inflation.toFixed(1)}% (TARGET 2.0%)`,
        chairQuote: `Governor, household purchasing power is eroding at ${this.inflation.toFixed(1)}% inflation. Why hasn't the committee crushed this price surge already?`,
        options: [
          {
            id: 'hawkish',
            label: 'Pledge Resolute Tightening',
            sublabel: 'Anchor expectations firmly to 2.0% (Best if stance is contractionary)',
            credibilityDelta: stance >= 0.35 ? 11 : -7,
            expectationShift: -0.45,
            outcomeText:
              stance >= 0.35
                ? 'Markets applaud your resolve. Your tight policy backs up your words (+11 Credibility).'
                : 'Legislators accuse you of empty hawkish rhetoric while keeping rates too loose (-7 Credibility).',
          },
          {
            id: 'lag_patience',
            label: 'Cite Multi-Quarter Policy Lags',
            sublabel: 'Explain that queued tightening is already moving through the pipeline',
            credibilityDelta: this.lagQueue.some((l) => l.stance > 0.3) ? 8 : -4,
            expectationShift: -0.15,
            outcomeText:
              this.lagQueue.some((l) => l.stance > 0.3)
                ? 'Committee economists verify your pipeline tightening and grant breathing room (+8 Credibility).'
                : 'Skeptics point out there is little tightening queued in the pipeline (-4 Credibility).',
          },
          {
            id: 'protect_jobs',
            label: 'Prioritize Employment Stability',
            sublabel: 'Argue against crashing the labor market to chase immediate disinflation',
            credibilityDelta: this.unemployment > 5.2 ? 6 : -6,
            expectationShift: 0.25,
            outcomeText:
              this.unemployment > 5.2
                ? 'Labor-district representatives nod in relief (+6 Credibility), though inflation expectations edge up.'
                : 'With unemployment still low, bond markets fear you are soft on inflation (-6 Credibility).',
          },
        ],
      };
    }

    if (this.unemployment >= 6.0) {
      return {
        id: 'hearing_jobs',
        title: 'Parliamentary Oversight — Labor Market Hearing',
        contextTag: `UNEMPLOYMENT AT ${this.unemployment.toFixed(1)}%`,
        chairQuote: `Factories are idling and unemployment has climbed to ${this.unemployment.toFixed(1)}%. Are you engineering a recession from your ivory console?`,
        options: [
          {
            id: 'dovish_pivot',
            label: 'Signal Accommodative Support',
            sublabel: 'Commit to easing credit conditions to restore full employment',
            credibilityDelta: stance <= -0.25 ? 10 : -5,
            expectationShift: 0.25,
            outcomeText:
              stance <= -0.25
                ? 'Your easing posture aligns with your testimony, calming lawmakers (+10 Credibility).'
                : 'Lawmakers demand action, not speeches, while policy remains tight (-5 Credibility).',
          },
          {
            id: 'dual_mandate',
            label: 'Defend Dual-Mandate Balance',
            sublabel: 'Stress calibrated cuts without reigniting inflation expectations',
            credibilityDelta: 7,
            expectationShift: -0.1,
            outcomeText:
              'A measured, institutional defense earns bipartisan respect (+7 Credibility).',
          },
          {
            id: 'blame_shocks',
            label: 'Attribute Downturn to External Shocks',
            sublabel: 'Insist monetary tools cannot offset real-sector disruptions overnight',
            credibilityDelta: this.activeShock ? 5 : -8,
            expectationShift: 0,
            outcomeText: this.activeShock
              ? 'The committee accepts that recent external shocks compounded the slowdown (+5 Credibility).'
              : 'Without a clear external shock, the defense sounds evasive (-8 Credibility).',
          },
        ],
      };
    }

    if (this.volatility >= 1.2) {
      return {
        id: 'hearing_whipsaw',
        title: 'Emergency Monetary Stability Review',
        contextTag: 'MARKET VOLATILITY ALERT',
        chairQuote:
          'Bond desks are reeling from abrupt rate reversals at your helm. Businesses cannot plan capital investment when policy whipsaws every quarter.',
        options: [
          {
            id: 'gradualism',
            label: 'Commit to Gradual 25bp Adjustments',
            sublabel: 'Restore predictability and smooth forward guidance',
            credibilityDelta: 9,
            expectationShift: -0.15,
            outcomeText:
              'Bond yields stabilize immediately on your pledge of steady calibration (+9 Credibility).',
          },
          {
            id: 'agility',
            label: 'Defend Nimble Data-Dependent Pivots',
            sublabel: 'Argue fast conditions require bold steering',
            credibilityDelta: -4,
            expectationShift: 0.1,
            outcomeText:
              'Analysts remain wary of further sudden rate swings (-4 Credibility).',
          },
          {
            id: 'transparency',
            label: 'Publish Full Lag-Pipeline Forecasts',
            sublabel: 'Open the committee’s internal quarterly projections to the public',
            credibilityDelta: 7,
            expectationShift: -0.1,
            outcomeText:
              'Greater transparency rebuilds institutional trust across markets (+7 Credibility).',
          },
        ],
      };
    }

    return {
      id: 'hearing_midterm',
      title: 'Semi-Annual Monetary Policy Report',
      contextTag: `Q${((this.quarter - 1) % 4) + 1} · YEAR ${Math.floor((this.quarter - 1) / 4) + 1}`,
      chairQuote: `Inflation stands at ${this.inflation.toFixed(1)}% and unemployment at ${this.unemployment.toFixed(1)}%. How do you justify the committee's current policy stance to Parliament?`,
      options: [
        {
          id: 'independence',
          label: 'Reaffirm Independent Mandate',
          sublabel: 'Keep monetary levers insulated from short-term political cycles',
          credibilityDelta: 8,
          expectationShift: -0.1,
          outcomeText:
            'Investors reward your firm defense of central bank independence (+8 Credibility).',
        },
        {
          id: 'soft_landing',
          label: 'Highlight Soft-Landing Trajectory',
          sublabel: 'Point to balanced inflation and employment calibration',
          credibilityDelta:
            Math.abs(this.inflation - TARGET_INFLATION) <= 1.0 &&
            Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) <= 1.1
              ? 11
              : -3,
          expectationShift: -0.1,
          outcomeText:
            Math.abs(this.inflation - TARGET_INFLATION) <= 1.0 &&
            Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) <= 1.1
              ? 'The numbers speak for themselves—the chamber applauds your steady helm (+11 Credibility).'
              : 'Lawmakers note the economy is still noticeably off-target (-3 Credibility).',
        },
        {
          id: 'cautious_watch',
          label: 'Signal Vigilance Against Shocks',
          sublabel: 'Keep all three tools—rates, bonds, and reserves—at the ready',
          credibilityDelta: 5,
          expectationShift: 0,
          outcomeText:
            'A prudent, disciplined briefing keeps markets calm (+5 Credibility).',
        },
      ],
    };
  }

  public resolveHearingOption(optionId: string): string {
    if (this.screen !== 'hearing' || !this.activeHearing) return '';
    const opt = this.activeHearing.options.find((o) => o.id === optionId);
    if (!opt) return '';

    this.credibility = clamp(this.credibility + opt.credibilityDelta, 0, 100);
    this.inflationExpectations = clamp(
      this.inflationExpectations + opt.expectationShift,
      -1.0,
      10.0
    );
    this.hearingFeedback = opt.outcomeText;
    this.activeHearing = null;
    this.screen = 'playing';

    if (this.credibility <= 22 && this.quarter >= this.voteCooldownUntil) {
      this.triggerEmergencyVote();
    }
    return opt.outcomeText;
  }

  public triggerEmergencyVote(): void {
    this.autoPlay = false;
    this.screen = 'vote';
    // Base AYE votes (for stripping independence) depend on how low credibility is and economic pain
    const pain =
      Math.abs(this.inflation - TARGET_INFLATION) * 4.5 +
      Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) * 4.2;
    const baseAye = Math.round(clamp(62 - this.credibility * 0.55 + pain * 0.65 + this.survivedVotes * 4, 38, 76));

    this.vote = {
      active: true,
      phase: 'testimony',
      ayeVotes: 0,
      nayVotes: 0,
      targetAye: baseAye,
      targetNay: 100 - baseAye,
      totalSeats: 100,
      reason: `Credibility fell to ${Math.round(this.credibility)}% amid prolonged economic drift. Parliament has called an emergency floor vote to strip Central Bank Independence.`,
      testimonyOptions: [
        {
          id: 'constitutional_defense',
          label: 'Invoke Monetary Independence Charter',
          sublabel: 'Warn that politicized interest rates ignite runaway inflation',
          nayBonus: this.inflation >= 3.2 ? 12 : 6,
          outcomeText: 'Moderate fiscal conservatives rally behind institutional independence.',
        },
        {
          id: 'bind_target',
          label: 'Pledge Strict Policy Rule Accountability',
          sublabel: 'Agree to transparent quarterly target reviews while keeping rate authority',
          nayBonus: 9,
          outcomeText: 'Swing-seat legislators appreciate your transparent accountability pledge.',
        },
        {
          id: 'market_warning',
          label: 'Warn of Immediate Bond-Market Selloff',
          sublabel: 'Present Treasury yield-spike projections if independence is revoked',
          nayBonus: this.credibility >= 18 ? 11 : 4,
          outcomeText: 'Finance committee members hesitate as bond-yield charts circulate the chamber.',
        },
      ],
      selectedOutcome: '',
      passed: false,
    };
  }

  public startVoteRollCall(testimonyId: string): void {
    if (!this.vote || this.vote.phase !== 'testimony') return;
    const opt = this.vote.testimonyOptions.find((o) => o.id === testimonyId);
    const bonus = opt ? opt.nayBonus : 5;
    const finalAye = clamp(this.vote.targetAye - bonus, 26, 78);
    this.vote.targetAye = finalAye;
    this.vote.targetNay = 100 - finalAye;
    this.vote.selectedOutcome = opt ? opt.outcomeText : '';
    this.vote.phase = 'counting';
    this.vote.ayeVotes = 0;
    this.vote.nayVotes = 0;
  }

  /** Step the animated vote roll-call tally. Returns true when a tick occurred. */
  public stepVoteTally(stepCount = 2): { ticked: boolean; finished: boolean; passed: boolean } {
    if (!this.vote || this.vote.phase !== 'counting') {
      return { ticked: false, finished: false, passed: false };
    }
    let ticked = false;
    for (let i = 0; i < stepCount; i++) {
      const remAye = this.vote.targetAye - this.vote.ayeVotes;
      const remNay = this.vote.targetNay - this.vote.nayVotes;
      if (remAye <= 0 && remNay <= 0) break;
      ticked = true;
      const pickAye = this.rng() < remAye / (remAye + remNay);
      if (pickAye && remAye > 0) this.vote.ayeVotes += 1;
      else if (remNay > 0) this.vote.nayVotes += 1;
      else if (remAye > 0) this.vote.ayeVotes += 1;
    }

    if (this.vote.ayeVotes >= this.vote.targetAye && this.vote.nayVotes >= this.vote.targetNay) {
      this.vote.phase = 'resolved';
      this.vote.passed = this.vote.ayeVotes >= 51;
      return { ticked, finished: true, passed: this.vote.passed };
    }
    return { ticked, finished: false, passed: false };
  }

  public finalizeVote(): void {
    if (!this.vote || this.vote.phase !== 'resolved') return;
    if (this.vote.passed) {
      this.screen = 'gameover';
      this.endReason = `Loss of Independence (${this.vote.ayeVotes} AYE – ${this.vote.nayVotes} NAY): Parliament passed the Emergency Oversight Act, stripping the Central Bank of independent rate-setting authority.`;
      this.grade = 'F';
      this.vote = null;
    } else {
      this.survivedVotes += 1;
      this.credibility = Math.max(this.credibility, 38);
      this.voteCooldownUntil = this.quarter + 4;
      this.hearingFeedback = `Independence Retained (${this.vote.nayVotes} NAY – ${this.vote.ayeVotes} AYE). Stabilize the economy immediately!`;
      this.vote = null;
      this.screen = 'playing';
    }
  }

  /** Forward 4-quarter deterministic projection assuming current levers hold */
  public computeProjections(): ProjectionPoint[] {
    const pts: ProjectionPoint[] = [];
    let infl = this.inflation;
    let unemp = this.unemployment;
    let gdp = this.gdpGrowth;
    let exp = this.inflationExpectations;
    const queue = this.lagQueue.map((q) => ({ ...q }));
    const curStance = this.computeCurrentStance();

    for (let step = 1; step <= 4; step++) {
      for (const item of queue) item.quartersLeft -= 1;
      const arriving = queue.filter((i) => i.quartersLeft <= 0);
      const active = queue.filter((i) => i.quartersLeft > 0);
      active.push({ stance: curStance, quartersLeft: 4, label: '' });
      queue.length = 0;
      queue.push(...active);

      const at = (ql: number) => queue.find((i) => i.quartersLeft === ql)?.stance ?? curStance;
      const lag1 = at(3);
      const lag2 = at(2);
      const lag3 = at(1);
      const lag4 = arriving[0]?.stance ?? lag3;

      const gdpImp = 0.25 * curStance + 0.45 * lag1 + 0.2 * lag2 + 0.1 * lag3;
      const unempImp = 0.1 * lag1 + 0.4 * lag2 + 0.35 * lag3 + 0.15 * lag4;
      const inflImp = 0.05 * lag1 + 0.25 * lag2 + 0.45 * lag3 + 0.25 * lag4;

      gdp = clamp(gdp * 0.45 + (POTENTIAL_GDP - gdpImp * 0.95) * 0.55, -8, 9);
      unemp = clamp(
        unemp + (POTENTIAL_GDP - gdp) * 0.28 + unempImp * 0.32 + (NATURAL_UNEMPLOYMENT - unemp) * 0.12,
        1.8,
        15
      );
      const anchor = clamp(this.credibility / 100, 0.2, 0.92);
      exp = exp * 0.6 + (TARGET_INFLATION * anchor + infl * (1 - anchor)) * 0.4;
      infl = clamp(
        infl * 0.52 + exp * 0.48 + (NATURAL_UNEMPLOYMENT - unemp) * 0.38 - inflImp * 0.55,
        -4,
        13.5
      );

      pts.push({
        quarter: this.quarter + step,
        inflation: round2(infl),
        unemployment: round2(unemp),
        policyRate: this.policyRate,
      });
    }
    return pts;
  }

  public getSnapshot(): EconomySnapshot {
    const netStance = this.computeCurrentStance();
    return {
      screen: this.screen,
      quarter: this.quarter,
      maxTermQuarters: this.maxTermQuarters,
      endlessMode: this.endlessMode,
      autoPlay: this.autoPlay,
      policyRate: this.policyRate,
      bondOps: this.bondOps,
      reserveRatio: this.reserveRatio,
      inflation: round2(this.inflation),
      unemployment: round2(this.unemployment),
      gdpGrowth: round2(this.gdpGrowth),
      credibility: Math.round(this.credibility),
      inflationExpectations: round2(this.inflationExpectations),
      volatility: round2(this.volatility),
      score: this.score,
      bestScore: this.bestScore,
      softLandingQuarters: this.softLandingQuarters,
      softLandingStreak: this.softLandingStreak,
      lagQueue: this.lagQueue.map((i) => ({ ...i })),
      history: this.history.map((h) => ({ ...h })),
      projections: this.computeProjections(),
      activeShock: this.activeShock ? { ...this.activeShock } : null,
      activeHearing: this.activeHearing ? { ...this.activeHearing } : null,
      hearingFeedback: this.hearingFeedback,
      vote: this.vote ? { ...this.vote } : null,
      endReason: this.endReason,
      grade: this.grade,
      stanceLabel: this.getStanceLabel(netStance),
      netStance,
    };
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

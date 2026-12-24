export type GameScreen = 'title' | 'playing' | 'hearing' | 'vote' | 'victory' | 'gameover';

export type BondOperation = 'QE' | 'NEUTRAL' | 'QT';

export interface LagImpulse {
  /** Positive = contractionary (cools inflation/growth), Negative = expansionary (stimulates growth/inflation) */
  stance: number;
  /** Quarters remaining until fully transmitted (4 down to 1) */
  quartersLeft: number;
  /** Source summary for UI clarity */
  label: string;
}

export interface QuarterRecord {
  quarter: number;
  inflation: number;
  unemployment: number;
  gdpGrowth: number;
  policyRate: number;
  credibility: number;
  bondOps: BondOperation;
  reserveRatio: number;
}

export interface EconomicShock {
  id: string;
  title: string;
  headline: string;
  inflationDelta: number;
  unemploymentDelta: number;
  gdpDelta: number;
  severity: 'amber' | 'crimson' | 'emerald';
}

export interface HearingOption {
  id: string;
  label: string;
  sublabel: string;
  credibilityDelta: number;
  expectationShift: number;
  outcomeText: string;
}

export interface HearingEvent {
  id: string;
  title: string;
  chairQuote: string;
  contextTag: string;
  options: HearingOption[];
}

export interface VoteState {
  active: boolean;
  phase: 'testimony' | 'counting' | 'resolved';
  ayeVotes: number;
  nayVotes: number;
  targetAye: number;
  targetNay: number;
  totalSeats: number;
  reason: string;
  testimonyOptions: {
    id: string;
    label: string;
    sublabel: string;
    nayBonus: number;
    outcomeText: string;
  }[];
  selectedOutcome: string;
  passed: boolean;
}

export interface ProjectionPoint {
  quarter: number;
  inflation: number;
  unemployment: number;
  policyRate: number;
}

export interface EconomySnapshot {
  screen: GameScreen;
  quarter: number;
  maxTermQuarters: number;
  endlessMode: boolean;
  autoPlay: boolean;
  policyRate: number;
  bondOps: BondOperation;
  reserveRatio: number;
  inflation: number;
  unemployment: number;
  gdpGrowth: number;
  credibility: number;
  inflationExpectations: number;
  volatility: number;
  score: number;
  bestScore: number;
  softLandingQuarters: number;
  softLandingStreak: number;
  lagQueue: LagImpulse[];
  history: QuarterRecord[];
  projections: ProjectionPoint[];
  activeShock: EconomicShock | null;
  activeHearing: HearingEvent | null;
  hearingFeedback: string | null;
  vote: VoteState | null;
  endReason: string;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  stanceLabel: string;
  netStance: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    quarter: number;
    inflation: number;
    unemployment: number;
    policyRate: number;
    credibility: number;
    player: {
      policyRate: number;
      bondOps: BondOperation;
      reserveRatio: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  advanceQuarter(): void;
  startNewGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export type GameScreen = 'title' | 'playing' | 'gameover';
export type GameMode = 'campaign' | 'endless';
export type QuarterPhase = 'planning' | 'cascading' | 'resolved';
export type CreditRating = 'AAA' | 'AA' | 'BBB' | 'JUNK';
export type EventSeverity = 'positive' | 'warning' | 'danger' | 'neutral';

export interface EconomicScenario {
  quarter: number;
  title: string;
  headline: string;
  mpc: number;
  rawShock: number; // Billions USD before automatic stabilizers
  potentialGdp: number; // Billions USD
  tag: 'RECESSION' | 'INFLATION' | 'STAGFLATION';
}

export interface CascadeRound {
  roundIndex: number;
  label: string;
  spendingPart: number;
  taxPart: number;
  totalDelta: number;
  cumulativeGdp: number;
}

export interface FiscalEventNotice {
  id: string;
  title: string;
  detail: string;
  severity: EventSeverity;
}

export interface QuarterRecord {
  quarter: number;
  scenarioTitle: string;
  mpc: number;
  potentialGdp: number;
  startingGdp: number;
  endingGdp: number;
  startingGap: number;
  endingGap: number;
  deltaG: number;
  deltaT: number;
  totalMultiplierImpact: number;
  quarterlyInterest: number;
  deficit: number;
  debtAfter: number;
  debtToGdpAfter: number;
  creditRatingAfter: CreditRating;
  approvalAfter: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  pointsEarned: number;
  events: FiscalEventNotice[];
}

export interface SimulationState {
  screen: GameScreen;
  mode: GameMode;
  phase: QuarterPhase;
  quarter: number;
  maxQuarters: number; // 8 for campaign, Infinity for endless
  scenario: EconomicScenario;

  // Core macro values (in $ Billions)
  potentialGdp: number;
  currentGdp: number;
  startingGdp: number;
  autoStabilizerCushion: number; // $B cushioned by automatic stabilizers
  autoStabilizersActive: boolean;

  // Player levers ($ Billions)
  deltaG: number;
  deltaT: number;

  // Debt & credit
  nationalDebt: number;
  debtToGdp: number;
  creditRating: CreditRating;
  bondYield: number; // % annual rate
  quarterlyInterest: number; // $B paid this quarter

  // Citizen stability
  approval: number; // 0..100
  consecutiveRecession: number;
  consecutiveInflation: number;

  // Cascade animation state
  cascadeRounds: CascadeRound[];
  cascadeProgress: number; // 0..1
  cascadeDuration: number; // seconds
  cascadeDisplayedGdp: number;
  cascadeActiveRound: number;

  // Scoring & history
  score: number;
  highScore: number;
  manualBonusUsed: boolean;
  calcAidEnabled: boolean;
  history: QuarterRecord[];
  debtCurve: Array<{ quarter: number; debtToGdp: number; rating: CreditRating }>;
  lastEvents: FiscalEventNotice[];
  lastQuarterRecord: QuarterRecord | null;

  // End state
  victory: boolean;
  endReason: string;
  finalGrade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface SavedStats {
  schemaVersion: number;
  highScore: number;
  bestCampaignGrade: string;
  termsCompleted: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: GameMode;
    phase: QuarterPhase;
    quarter: number;
    score: number;
    lives: number; // mapped to approval (0-100) for contract compatibility
    approval: number;
    debtToGdp: number;
    creditRating: CreditRating;
    currentGdp: number;
    potentialGdp: number;
    outputGap: number;
    mpc: number;
    deltaG: number;
    deltaT: number;
    victory: boolean;
    player: {
      x: number;
      y: number;
      approval: number;
      debtToGdp: number;
      creditRating: CreditRating;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(mode?: GameMode): void;
  setLevers(deltaG: number, deltaT: number): void;
  enact(): void;
  nextQuarter(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

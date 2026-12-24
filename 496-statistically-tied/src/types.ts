export type ScreenMode = 'title' | 'playing' | 'dispute' | 'feedback' | 'gameover';

export type StratumId = 'urban' | 'suburban' | 'rural';

export type EditorialCall = 'vance' | 'tie' | 'thorne';

export interface CandidateInfo {
  id: 'vance' | 'thorne';
  name: string;
  shortName: string;
  party: string;
  color: string;
  accentBg: string;
}

export interface StratumConfig {
  id: StratumId;
  label: string;
  censusShare: number; // 0..1, sums to 1 across 3 strata
  trueVanceShare: number; // 0..1
  phoneWeight: number; // channel dependency 0..1
  phoneRespRate: number; // 0..1
  onlineRespRate: number; // 0..1
  noiseSeed: number; // -1..1 deterministic noise direction
}

export interface BreakingNewsEvent {
  triggerAfterSec: number;
  headline: string;
  detail: string;
  tag: string;
  effects: {
    stratumId: StratumId;
    phoneRespDelta?: number;
    onlineRespDelta?: number;
    trueVanceDelta?: number;
  }[];
}

export interface DisputeOption {
  id: string;
  title: string;
  metricLabel: string;
  metricValue: (snap: PollSnapshot) => string;
  explanation: string;
  isCorrect: boolean;
}

export interface CandidateDispute {
  challenger: 'vance' | 'thorne';
  challengerTitle: string;
  quote: string;
  timeLimitSec: number;
  options: DisputeOption[];
}

export interface RoundConfig {
  id: number;
  dayLabel: string;
  regionName: string;
  regionCode: string;
  electoralWeight: number;
  briefing: string;
  stipend: number;
  deadlineSec: number;
  strata: Record<StratumId, StratumConfig>;
  breakingNews?: BreakingNewsEvent;
  dispute?: CandidateDispute;
}

export interface StratumMetrics {
  id: StratumId;
  label: string;
  censusPct: number;
  rawSamplePct: number;
  weightedPct: number;
  weightMultiplier: number;
  idealWeight: number;
  phoneRespPct: number;
  onlineRespPct: number;
  effectiveRespPct: number;
  status: 'balanced' | 'under' | 'over';
}

export interface PollSnapshot {
  sampleSize: number;
  sampleCost: number;
  moe: number; // percentage points, e.g. 3.1 for ±3.1%
  rawVancePct: number;
  rawThornePct: number;
  weightedVancePct: number;
  weightedThornePct: number;
  trueVancePct: number;
  trueThornePct: number;
  vanceCI: [number, number];
  thorneCI: [number, number];
  ciOverlap: boolean;
  overlapRange: [number, number] | null;
  biasPp: number; // total variation distance in percentage points
  biasLevel: 'low' | 'moderate' | 'severe';
  avgPhoneRespPct: number;
  avgOnlineRespPct: number;
  strata: Record<StratumId, StratumMetrics>;
}

export interface CallEvaluation {
  call: EditorialCall | 'timeout';
  grade: 'gold' | 'accurate' | 'cautious' | 'violation' | 'miscall' | 'timeout';
  headline: string;
  summary: string;
  credibilityDelta: number;
  scoreDelta: number;
  isAccurate: boolean;
  snapshot: PollSnapshot;
}

export interface RoundRecord {
  roundId: number;
  regionName: string;
  call: EditorialCall | 'timeout';
  grade: CallEvaluation['grade'];
  isAccurate: boolean;
  sampleSize: number;
  moe: number;
  weightedVancePct: number;
  trueVancePct: number;
  disputeWon?: boolean;
}

export interface SavedRecords {
  bestScore: number;
  bestAccuracyPct: number;
  gamesCompleted: number;
}

export interface GameHandleState {
  screen: ScreenMode;
  score: number;
  lives: number;
  credibility: number;
  budget: number;
  roundIndex: number;
  totalRounds: number;
  timeRemaining: number;
  sampleSize: number;
  moe: number;
  ciOverlap: boolean;
  biasPp: number;
  breakingNewsActive: boolean;
  player: {
    credibility: number;
    budget: number;
    accurateCalls: number;
  };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

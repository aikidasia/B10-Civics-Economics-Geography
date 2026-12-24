export type GameScreen = 'title' | 'playing' | 'gameover';

export type AdvisorId = 'ops' | 'counsel' | 'press' | 'security';

export type DirectiveCategory =
  | 'LOGISTICS'
  | 'INFRASTRUCTURE'
  | 'CURFEW'
  | 'DETENTION'
  | 'PRESS'
  | 'SURVEILLANCE';

export type DirectiveRisk = 'TARGETED RELIEF' | 'REQUIRES SUNSET' | 'HIGH RIGHTS RISK';

export type DecisionType = 'approve' | 'sunset' | 'veto';

export interface AdvisorProfile {
  id: AdvisorId;
  name: string;
  role: string;
  avatar: string;
}

export interface ActionOutcome {
  response: number;
  liberties: number;
  baseline: number;
  trust: number;
  /** Temporary liberty dip restored automatically when sunset expires */
  tempLibertyDip?: number;
  summary: string;
}

export interface DirectiveDef {
  id: string;
  code: string;
  title: string;
  category: DirectiveCategory;
  risk: DirectiveRisk;
  summary: string;
  sunsetTurns: number;
  /** Whether this directive is considered constitutional overreach (detention/censorship/warrantless) */
  isOverreach: boolean;
  /** Whether judicial freeze allows narrow sunset-limited approval (targeted relief only) */
  allowUnderFreeze: boolean;
  outcomes: Record<DecisionType, ActionOutcome>;
}

export interface DayBriefing {
  day: number;
  wireTime: string;
  wireHeadline: string;
  wireBody: string;
  advisorId: AdvisorId;
  advisorQuote: string;
  dailyPressure: number;
  directives: [DirectiveDef, DirectiveDef];
}

export interface ActiveSunset {
  directiveId: string;
  code: string;
  shortTitle: string;
  turnsRemaining: number;
  restoreLiberties: number;
}

export interface DecisionRecord {
  day: number;
  directiveId: string;
  code: string;
  title: string;
  decision: DecisionType;
  appliedResponse: number;
  appliedLiberties: number;
  appliedBaseline: number;
  appliedTrust: number;
  note: string;
}

export interface CampaignResult {
  victory: boolean;
  reason: string;
  grade: string;
  score: number;
  summary: string;
}

export interface LifetimeStats {
  bestScore: number;
  bestGrade: string;
  campaignsWon: number;
  campaignsPlayed: number;
}

export interface GameState {
  screen: GameScreen;
  day: number;
  totalDays: number;
  response: number;
  liberties: number;
  baseline: number;
  trust: number;
  score: number;
  lives: number;
  player: {
    day: number;
    sunsetsEnforced: number;
    overreachesBlocked: number;
    baselineDrops: number;
  };
  protestTurns: number;
  judicialFreezeTurns: number;
  activeSunsets: ActiveSunset[];
  dayDecisions: Record<string, DecisionRecord>;
  recentEvents: string[];
  history: DecisionRecord[];
  result: CampaignResult | null;
  paused: boolean;
  elapsed: number;
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  decide(directiveId: string, decision: DecisionType): boolean;
  nextDay(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

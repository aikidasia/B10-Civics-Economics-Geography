export type ScreenState = 'title' | 'playing' | 'emergency' | 'victory' | 'stall';

export type EmergencyTacticId = 'speech' | 'store' | 'rider';

export interface AmendmentCard {
  id: string;
  title: string;
  description: string;
  yeasDelta: number;
  perkDelta: number;
  clearsBottleneckId?: string;
  controversial?: boolean;
  argumentPrompt?: string;
  compromisePerkCost?: number;
  compromiseBonusYeas?: number;
  used?: boolean;
}

export interface Bottleneck {
  id: string;
  label: string;
  description: string;
  cleared: boolean;
}

export interface ConferenceClause {
  id: string;
  section: string;
  houseText: string;
  senateText: string;
  compromiseText: string;
  choice: 'mismatched' | 'house' | 'senate' | 'compromise';
}

export interface ActiveArgument {
  amendmentTitle: string;
  prompt: string;
  perkCost: number;
  bonusYeas: number;
}

export interface ChamberConfig {
  id: string;
  shortName: string;
  name: string;
  totalSeats: number;
  neededYeas: number;
  startingYeas: number;
  sessionSeconds: number;
  isConference?: boolean;
  bottlenecks: Omit<Bottleneck, 'cleared'>[];
  amendments: AmendmentCard[];
  conferenceClauses?: Omit<ConferenceClause, 'choice'>[];
}

export interface TacticUsage {
  speech: boolean;
  store: boolean;
  rider: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  stageIndex: number; // 0..3 active chambers, 4 = President's Desk
  stageName: string;
  yeas: number;
  neededYeas: number;
  totalSeats: number;
  timeRemaining: number;
  maxTime: number;
  clockFrozenSeconds: number;
  perks: number; // 0..100
  score: number;
  lives: number;
  bottlenecks: Bottleneck[];
  amendments: AmendmentCard[];
  conferenceClauses: ConferenceClause[];
  activeArgument: ActiveArgument | null;
  tacticsUsed: TacticUsage;
  compromisesMade: number;
  amendmentsPassed: number;
  stallReason: string;
  civicsLesson: string;
  player: {
    chamberIndex: number;
    billIntegrity: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  applyAmendment(id: string): void;
  applyCompromise(): void;
  reconcileClause(clauseId: string, choice: 'house' | 'senate' | 'compromise'): void;
  attemptAdvance(): void;
  deployTactic(tactic: EmergencyTacticId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

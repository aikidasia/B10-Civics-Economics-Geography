export type PartyId = 'LU' | 'GH' | 'CR' | 'FM' | 'NF';

export interface PartyDef {
  id: PartyId;
  name: string;
  shortName: string;
  ideology: number; // -2 (Far Left) to +2 (Far Right)
  color: string;
  tagline: string;
}

export interface ShockEvent {
  id: string;
  title: string;
  detail: string;
  econPenalty: number;
  confPenalty: number;
  polarizationDelta: number;
}

export interface CrisisBill {
  quarter: number;
  title: string;
  summary: string;
  ideology: number; // -2 to +2
  econBoost: number; // economy gained on full passage
  deadlockPenalty: number; // economy lost if blocked
  supportByParty: Record<PartyId, number>; // 0..1 natural Aye fraction in legislature
  presSupports: boolean; // whether the fixed-term President supports signing as-is
  shock?: ShockEvent;
}

export interface ConsoleOutcome {
  stamp: string;
  stampClass: 'stamp-pass' | 'stamp-comp' | 'stamp-veto' | 'stamp-snap' | 'stamp-warn';
  note: string;
  econDelta: number;
}

export interface ParliamentaryState {
  seats: Record<PartyId, number>;
  coalition: Record<PartyId, boolean>;
  confidence: number; // 0..100
  economy: number; // 0..100
  billsPassed: number;
  deadlockTurns: number;
  collapses: number;
  resolvedThisQuarter: boolean;
  lastOutcome: ConsoleOutcome | null;
}

export interface PresidentialState {
  seats: Record<PartyId, number>;
  presidentParty: PartyId;
  termRemaining: number; // starts at 16 quarters (4-year fixed term)
  polarization: number; // 0..100, rises with Executive Orders & shocks
  economy: number; // 0..100
  billsPassed: number;
  deadlockTurns: number;
  vetoes: number;
  vetoesOverridden: number;
  execOrders: number;
  resolvedThisQuarter: boolean;
  lastOutcome: ConsoleOutcome | null;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface SavedProgress {
  bestAvgEconomy: number;
  runsCompleted: number;
}

export interface GameState {
  screen: ScreenMode;
  quarter: number;
  maxQuarters: number;
  score: number;
  lives: number;
  parl: ParliamentaryState;
  pres: PresidentialState;
  history: Array<{ quarter: number; parlEcon: number; presEcon: number }>;
  player: {
    parlEconomy: number;
    presEconomy: number;
    parlCoalitionSeats: number;
    presAyeSeats: number;
  };
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  reset(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

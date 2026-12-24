export type AccordId = 'health' | 'maritime' | 'climate';
export type ComplianceTier = 'voluntary' | 'subsidized' | 'binding';
export type GameScreen = 'title' | 'playing' | 'gameover';
export type TargetMode = 'none' | 'lobby' | 'airlift';

export interface AccordState {
  id: AccordId;
  name: string;
  shortName: string;
  tier: ComplianceTier;
  sovereignSafeguard: boolean;
  ratified: boolean;
  vetoCount: number;
  clauseDraftedThisTurn: boolean;
}

export interface PermanentMember {
  id: string;
  name: string;
  shortCode: string;
  seatIndex: number; // 0..4 along the semicircular table
  approval: number; // 0..100
  sovereigntySensitivity: 'high' | 'medium' | 'low';
  optedOut: boolean;
  alliedBlocId: string;
  favoredAccord: AccordId;
}

export interface RegionalBloc {
  id: string;
  name: string;
  shortName: string;
  support: number; // 0..100
  optedOut: boolean;
  crisisSeverity: number; // 0 = calm, 1..2 = crisis
  seatSide: 'left' | 'right';
  seatSlot: number; // 0 or 1
  // Normalized map coordinates relative to the central globe center (-1..1)
  mapOffsetX: number;
  mapOffsetY: number;
}

export interface ActiveCrisis {
  id: string;
  type: 'pandemic' | 'leak';
  title: string;
  description: string;
  turnsRemaining: number;
  targetBlocId?: string;
  implicatedP5Id?: string;
  resolved: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number; // Global Trust scaled or remaining turns
  turn: number;
  maxTurns: number;
  diplomaticCapital: number;
  maxCapital: number;
  globalTrust: number;
  gaConsensus: number;
  activeAccordId: AccordId;
  targetMode: TargetMode;
  selectedBlocId: string | null;
  airliftsThisTurn: number;
  accords: Record<AccordId, AccordState>;
  p5Members: PermanentMember[];
  blocs: RegionalBloc[];
  activeCrisis: ActiveCrisis | null;
  vetoRiskCount: number;
  ratifiedCount: number;
  won: boolean;
  endReason: string;
  player: {
    x: number;
    y: number;
    role: string;
  };
}

export interface AirliftEventPayload {
  blocId: string;
  fromX: number;
  fromY: number;
  toOffsetX: number;
  toOffsetY: number;
  agency: 'WHO' | 'UNICEF';
}

export interface VoteResultPayload {
  accordId: AccordId;
  outcome: 'ratified' | 'vetoed' | 'tabled';
  vetoMember?: PermanentMember;
  gaConsensus: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSession(): void;
  restartSession(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

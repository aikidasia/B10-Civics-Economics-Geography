export type MarketType = 'coffee' | 'bicycle';
export type CurveType = 'supply' | 'demand';
export type ShiftDir = 'left' | 'right';
export type ScreenState = 'title' | 'playing' | 'gameover';
export type RoundPhase = 'diagnose' | 'price' | 'cleared';

export interface MarketRound {
  id: number;
  market: MarketType;
  headline: string;
  tag: string;
  curve: CurveType;
  direction: ShiftDir;
  shiftAmount: number; // positive = right, negative = left
  explanation: string;
  extreme?: boolean;
}

export interface MarketMetrics {
  price: number;
  minPrice: number;
  maxPrice: number;
  stepPrice: number;
  basePrice: number;
  qd: number;
  qs: number;
  eqPrice: number;
  eqQty: number;
  excess: number; // qs - qd (>0 surplus, <0 shortage)
  tolerance: number;
  status: 'surplus' | 'shortage' | 'equilibrium';
  transactedQty: number;
}

export interface EmergencyToolsState {
  subsidyCharges: number;
  freezeCharges: number;
  reserveCharges: number;
  subsidyActive: boolean;
  freezeTimer: number;
  reserveActive: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  phase: RoundPhase;
  roundIndex: number;
  totalRounds: number;
  endless: boolean;
  market: MarketType;
  score: number;
  lives: number;
  stability: number;
  streak: number;
  bestStreak: number;
  correctDiagnoses: number;
  totalDiagnoses: number;
  roundsCleared: number;
  price: number;
  eqPrice: number;
  eqQty: number;
  status: 'surplus' | 'shortage' | 'equilibrium';
  excess: number;
  player: {
    market: MarketType;
    price: number;
    phase: RoundPhase;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  diagnose(curve: CurveType, dir: ShiftDir): void;
  setPrice(price: number): void;
  ringBell(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

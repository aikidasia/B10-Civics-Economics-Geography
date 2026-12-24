export type Jurisdiction = 'federal' | 'state' | 'concurrent';

export interface PolicyCard {
  id: string;
  docket: string;
  title: string;
  detail: string;
  correctZone: Jurisdiction;
  isSupremacyConflict?: boolean;
  constitutionalBasis: string;
  explanation: string;
  tier: 1 | 2 | 3;
}

export interface ShiftConfig {
  day: number;
  name: string;
  subtitle: string;
  quota: number;
  timeLimitSec: number;
  spawnIntervalSec: number;
  maxQueue: number;
  supremacyChance: number;
  maxTier: 1 | 2 | 3;
}

export interface MissedRuling {
  card: PolicyCard;
  chosenZone: Jurisdiction;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'summary' | 'gameover';
  day: number;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  sortedCount: number;
  quota: number;
  totalAttempts: number;
  accuracy: number;
  timeRemaining: number;
  lockedOut: boolean;
  lockoutRemaining: number;
  queueCount: number;
  selectedCardId: string | null;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(day?: number): void;
  sortSelectedOrFirst(zone: Jurisdiction): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

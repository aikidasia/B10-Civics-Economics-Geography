export interface LatLon {
  lat: number; // -90 (South) to +90 (North)
  lon: number; // -180 (West) to +180 (East)
}

export interface RescueHub {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Mission {
  id: number;
  callsign: string;
  vessel: string;
  region: string;
  lat: number;
  lon: number;
  baseLat: number;
  baseLon: number;
  toleranceDeg: number;
  hasFog: boolean;
  hasCurrent: boolean;
  driftLatPerSec: number;
  driftLonPerSec: number;
  tutorialHint?: string;
}

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface DispatchOutcome {
  success: boolean;
  distanceDeg: number;
  swappedNS: boolean;
  swappedEW: boolean;
  pointsAwarded: number;
  fuelDelta: number;
  message: string;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number; // fuel percentage (0-100) for standard playtest contract
  fuel: number;
  callNumber: number;
  rescues: number;
  attempts: number;
  streak: number;
  bestStreak: number;
  dispatching: boolean;
  pinned: LatLon | null;
  target: LatLon | null;
  player: {
    lat: number;
    lon: number;
    pinned: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  pinCoordinate(lat: number, lon: number): void;
  dispatch(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

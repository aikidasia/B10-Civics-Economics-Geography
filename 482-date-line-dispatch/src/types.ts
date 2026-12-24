export type ScreenState = 'title' | 'playing' | 'shift_complete' | 'gameover';

export type IdlDirection = 'none' | 'east' | 'west';

export interface AirportHub {
  id: string;
  code: string;
  city: string;
  lat: number;       // Geographic latitude (-90 to +90)
  lon: number;       // Geographic longitude (-180 to +180)
  zoneLon: number;   // 15-degree meridian longitude (-180 to +180)
  utcOffset: number; // Exact zoneLon / 15 (-11 to +12)
}

export interface FlightRequest {
  id: string;
  callsign: string;
  origin: AirportHub;
  dest: AirportHub;
  depDayIndex: number; // 0 = May 14
  depHour: number;     // 0..23
  durationHours: number;
  expectedArrHour: number;
  expectedDayDelta: -1 | 0 | 1;
  idlCrossing: IdlDirection;
  isVip: boolean;
  maxTime: number;
  timeLeft: number;
}

export interface ActiveFlight {
  id: string;
  callsign: string;
  origin: AirportHub;
  dest: AirportHub;
  isVip: boolean;
  idlCrossing: IdlDirection;
  progress: number; // 0..1
  durationSec: number;
  idlFlashed: boolean;
}

export interface RebookOption {
  hour: number;
  dayDelta: -1 | 0 | 1;
  label: string;
  isCorrect: boolean;
}

export interface RebookAlert {
  id: string;
  callsign: string;
  origin: AirportHub;
  dest: AirportHub;
  reason: string;
  timeLeft: number;
  maxTime: number;
  options: RebookOption[];
  isVip: boolean;
}

export interface ShiftConfig {
  shiftNumber: number;
  name: string;
  targetFlights: number;
  maxConcurrent: number;
  spawnIntervalSec: number;
  baseTimerSec: number;
  vipChance: number;
  idlChance: number;
  hubPool: string[];
}

export interface GameStats {
  dispatched: number;
  perfect: number;
  missed: number;
  rebooksSaved: number;
  idlCrossed: number;
  bestStreak: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestShift: number;
  totalIdlCrossed: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    highScore: number;
    lives: number;
    reputation: number;
    shift: number;
    streak: number;
    queueCount: number;
    rebookCount: number;
    player: {
      selectedFlightId: string | null;
      inputHour: number;
      inputDayDelta: -1 | 0 | 1;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftNum?: number): void;
  solveSelected(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

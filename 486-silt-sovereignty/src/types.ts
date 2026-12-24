export type ScreenState = 'title' | 'playing' | 'gameover';
export type SeasonType = 'wet' | 'dry';
export type NationId = 'vardania' | 'kaelor' | 'samarra';
export type DiplomacyActionType = 'incentive' | 'sanction' | 'mediate';

export interface NationState {
  id: NationId;
  name: string;
  trust: number; // 0..100
  incentiveBuffTimer: number; // seconds remaining of trust/satisfaction cushion
  sanctionTimer: number; // seconds remaining of forced compliance
}

export interface BasinControls {
  vardaniaRelease: number; // 0.15..1.0
  vardaniaSiltGate: boolean;
  vardaniaFishLadder: boolean;
  kaelorRelease: number; // 0.20..1.0
  kaelorSiltGate: boolean;
  kaelorFishLadder: boolean;
}

export interface CrisisChoice {
  id: string;
  label: string;
  effectText: string;
  costCp: number;
  actionType: DiplomacyActionType | 'override';
}

export interface CrisisEvent {
  id: string;
  title: string;
  description: string;
  nation: NationId;
  choices: CrisisChoice[];
}

export interface SimulationState {
  screen: ScreenState;
  paused: boolean;
  speedMultiplier: 1 | 2;
  year: number; // 1..5
  season: SeasonType;
  seasonIndex: number; // 0..9 (10 total seasons)
  seasonProgress: number; // 0..1
  seasonDurationSec: number;

  // Environmental shock modifiers for current season
  droughtFactor: number; // 1.0 normal, < 1.0 drought, > 1.0 heavy monsoon

  // Core Hydrology & Ecology
  naturalInflow: number; // 0..120
  reservoirLevel: number; // 0..100
  hydroOutput: number; // 0..100 MW
  midstreamFlow: number; // 0..100
  deltaFlow: number; // 0..100
  siltDelivery: number; // 0..100
  salinity: number; // 0..40 ppt
  riceYield: number; // 0..100%
  fishHealth: number; // 0..100%

  // Diplomacy & Treaty
  nations: Record<NationId, NationState>;
  treatyStability: number; // 0..100
  commissionCp: number; // 0..120
  selectedTarget: NationId;
  activeCrisis: CrisisEvent | null;
  crisesResolved: number;
  crisisCooldownSec: number;
  criticalDeltaTimer: number;
  criticalTrustTimer: number;

  // Controls
  controls: BasinControls;

  // Outcome & Score
  victory: boolean;
  endReason: string;
  score: number;
  highScore: number;
  lastBanner: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  treatiesRatified: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    player: {
      year: number;
      season: SeasonType;
      treatyStability: number;
      salinity: number;
      riceYield: number;
      hydroOutput: number;
      fishHealth: number;
      commissionCp: number;
      activeCrisis: string | null;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restart(): void;
  stepSeason(): void;
  setVardaniaRelease(value: number): void;
  setKaelorRelease(value: number): void;
  triggerTestCrisis(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

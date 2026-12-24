export type DiffusionType = 'hierarchical' | 'contagious' | 'relocation' | 'stimulus';
export type BarrierType = 'mountain' | 'language' | 'policy';
export type NodeTier = 'hearth' | 'hub' | 'town' | 'enclave';

export interface MapNode {
  id: string;
  name: string;
  /** Normalized X coordinate on the 2048x1024 parchment world map (0..1) */
  u: number;
  /** Normalized Y coordinate on the 2048x1024 parchment world map (0..1) */
  v: number;
  tier: NodeTier;
  /** Activation time in seconds within the scenario wave (0..duration) */
  arriveAt: number;
  /** Parent node ID that transmits the cultural trait here */
  fromId?: string;
  /** Short educational note shown on hover/tap */
  note: string;
  /** If true (Stimulus Diffusion), this node receives the twisted hybrid variant */
  isHybrid?: boolean;
  /** Hybrid trait name shown in tooltip when mutated */
  hybridLabel?: string;
  /** Optional label offset placement to prevent overlap on dense regions */
  labelPos?: 'above' | 'below' | 'left' | 'right';
}

export interface MapBarrier {
  id: string;
  name: string;
  type: BarrierType;
  /** Polyline points in normalized map coordinates (0..1) */
  points: Array<{ u: number; v: number }>;
  /** Time in seconds when the diffusion wave collides with this barrier */
  triggerAt: number;
  /** Short note explaining the barrier's effect */
  note: string;
  /** If true (Stimulus), triggers the hybrid adaptation twist animation */
  twistsToHybrid?: boolean;
  hybridAnnouncement?: string;
}

export interface HiddenTradeRoute {
  name: string;
  note: string;
  points: Array<{ u: number; v: number }>;
}

export interface ScenarioConfig {
  id: string;
  title: string;
  era: string;
  startYear: number;
  endYear: number;
  hearthName: string;
  traitCategory: string;
  brief: string;
  mechanism: DiffusionType;
  barrier: BarrierType;
  unlockCost: number;
  /** Total wave animation duration in seconds at 1x speed */
  duration: number;
  /** Initial camera focus in normalized coordinates and zoom level */
  focus: { u: number; v: number; zoom: number };
  nodes: MapNode[];
  barriers: MapBarrier[];
  hiddenRoute: HiddenTradeRoute;
  explanation: {
    mechanismText: string;
    barrierText: string;
  };
}

export interface SaveState {
  schemaVersion: number;
  researchPoints: number;
  highScore: number;
  streak: number;
  bestStreak: number;
  unlockedIds: string[];
  solvedIds: string[];
  revealedRouteIds: string[];
  activeScenarioId: string;
}

export interface TooltipData {
  kind: string;
  name: string;
  note: string;
  badge?: string;
  screenX: number;
  screenY: number;
}

export interface PredictionResult {
  scenarioId: string;
  mechanismCorrect: boolean;
  barrierCorrect: boolean;
  fullyCorrect: boolean;
  pointsAwarded: number;
  speedBonus: number;
  streakMultiplier: number;
  streak: number;
  revealedRoute: HiddenTradeRoute | null;
  newlyAffordableIds: string[];
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    researchPoints: number;
    streak: number;
    scenarioId: string;
    waveProgress: number;
    playing: boolean;
    speed: 1 | 2;
    solvedCount: number;
    unlockedCount: number;
    player: { x: number; y: number; zoom: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectScenario(id: string): boolean;
  submitPrediction(mechanism: DiffusionType, barrier: BarrierType): PredictionResult | null;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

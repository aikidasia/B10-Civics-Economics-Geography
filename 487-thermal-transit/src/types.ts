export type TileType =
  | 'vacant'
  | 'road'
  | 'parking'
  | 'commercial'
  | 'residential'
  | 'mixed_use'
  | 'park'
  | 'rail'
  | 'station';

export type ToolId =
  | 'rail'
  | 'station'
  | 'mixed_use'
  | 'park'
  | 'cool_roof'
  | 'demolish'
  | 'repair';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface Tile {
  x: number;
  y: number;
  type: TileType;
  /** True if tile is a streetcar rail laid over an existing arterial road */
  overRoad: boolean;
  /** Reflective white elastomeric + solar cool-roof retrofit */
  coolRoof: boolean;
  /** Current smoothed surface temperature in Celsius */
  temp: number;
  /** Computed target surface temperature in Celsius */
  targetTemp: number;
  /** Building power outage caused by extreme heat */
  brownout: boolean;
  /** Buckled/overheated rail track stalling trams */
  scorched: boolean;
  /** True when a station is connected to at least one other intact station */
  connected: boolean;
  /** Visual variant seed (0..3) for architectural diversity */
  variant: number;
  /** Animation pulse timer when newly built or repaired */
  buildAnim: number;
}

export interface ToolConfig {
  id: ToolId;
  name: string;
  shortName: string;
  cost: number;
  hotkey: string;
  description: string;
  accent: string;
}

export interface GridPoint {
  x: number;
  y: number;
}

export interface Tram {
  id: number;
  path: GridPoint[];
  /** Float index along path (0 .. path.length - 1) */
  progress: number;
  direction: 1 | -1;
  speed: number;
  stalled: boolean;
  color: string;
}

export interface Car {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  color: string;
  stalled: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'smoke' | 'sparkle' | 'leaf' | 'heat' | 'repair';
}

export interface FloatingText {
  wx: number;
  wy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface CityMetrics {
  budget: number;
  avgTemp: number;
  peakTemp: number;
  walkability: number;
  emissions: number;
  commuteMin: number;
  population: number;
  connectedStations: number;
  activeTrams: number;
  brownoutCount: number;
  scorchedCount: number;
  parkingCount: number;
  parkCount: number;
  coolRoofCount: number;
  incomePerCycle: number;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  sfx:
    | 'rail'
    | 'park'
    | 'place'
    | 'roof'
    | 'demolish'
    | 'repair'
    | 'error';
  cost?: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: { x: number; y: number };
    thermalView: boolean;
    selectedTool: ToolId;
    speed: number;
    heatSpikeActive: boolean;
    boomActive: boolean;
    victoryAchieved: boolean;
    metrics: CityMetrics;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  toggleThermal(force?: boolean): void;
  selectTool(tool: ToolId): void;
  applyToolAt(x: number, y: number, tool?: ToolId): ActionResult;
  triggerHeatSpike(): void;
  useSubsidy(): boolean;
  reset(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export const GRID_COLS = 28;
export const GRID_ROWS = 16;

export type BiomeId =
  | 'ocean'
  | 'rainforest'
  | 'savanna'
  | 'desert'
  | 'mediterranean'
  | 'temperate'
  | 'boreal'
  | 'tundra'
  | 'alpine';

export type ClimateToolId =
  | 'inspect'
  | 'land'
  | 'ocean'
  | 'mountain'
  | 'warm_current'
  | 'cold_current'
  | 'wind_flip';

export type AdaptationId =
  | 'house_stilt'
  | 'house_adobe'
  | 'house_villa'
  | 'house_dome'
  | 'crop_rice'
  | 'crop_dates'
  | 'crop_olives'
  | 'crop_barley';

export type ToolId = ClimateToolId | AdaptationId;

export type CurrentType = 'none' | 'warm' | 'cold';

export type PresetId = 'rain_shadow_lab' | 'mediterranean_atlas' | 'dual_continents' | 'random' | 'clear';

export interface BiomeDefinition {
  id: BiomeId;
  code: string;
  name: string;
  colorHex: string;
  colorInt: number;
  contourInt: number;
  description: string;
  tempHint: string;
  rainHint: string;
}

export interface AdaptationDefinition {
  id: AdaptationId;
  kind: 'housing' | 'crop';
  name: string;
  shortName: string;
  spriteKey: string;
  spritePath: string;
  idealBiomes: BiomeId[];
  compatibleBiomes: BiomeId[];
  whyItWorks: string;
  mismatchHint: string;
}

export interface TileData {
  col: number;
  row: number;
  isLand: boolean;
  /** 0 = sea level / ocean, 1 = lowland, 2 = highland/mountain, 3 = alpine peak */
  elevation: number;
  current: CurrentType;
  isVolcano: boolean;

  // Computed climate values
  latDeg: number;
  tempC: number;
  rainMm: number;
  moisture: number;
  isWindward: boolean;
  isRainShadow: boolean;
  warmCurrentNear: boolean;
  coldCurrentNear: boolean;
  volcanicCooling: number;

  biome: BiomeId;
  prevBiome: BiomeId;
  stableTicks: number;

  // Human adaptation
  adaptation: AdaptationId | null;
  adaptationStatus: 'none' | 'thriving' | 'compatible' | 'stressed';
}

export interface WindBand {
  id: string;
  name: string;
  startRow: number;
  endRow: number;
  /** +1 = West to East (→), -1 = East to West (←) */
  dir: 1 | -1;
}

export interface VolcanoEvent {
  active: boolean;
  col: number;
  row: number;
  remainingSec: number;
  durationSec: number;
  plumeRadius: number;
}

export interface GoalItem {
  id: string;
  title: string;
  hint: string;
  completed: boolean;
}

export interface AtlasStats {
  score: number;
  highScore: number;
  activeBiomes: BiomeId[];
  thrivingCount: number;
  stressedCount: number;
  rainShadowCount: number;
  windwardCount: number;
  volcanoTriggeredCount: number;
}

export interface PersistedAtlasData {
  schemaVersion: number;
  highScore: number;
  completedGoalIds: string[];
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    highScore: number;
    lives: number;
    paused: boolean;
    activeTool: ToolId;
    activeBiomes: number;
    thrivingAdaptations: number;
    volcanoActive: boolean;
    goalsCompleted: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  triggerVolcano(): void;
  selectTool(tool: ToolId): void;
  applyPreset(preset: PresetId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export type TerrainType = 'river' | 'bank' | 'meadow' | 'highland';

export type BuildingId =
  | 'paddy'
  | 'dyke'
  | 'village'
  | 'dock'
  | 'mill'
  | 'greenroof'
  | 'clinic'
  | 'waterworks'
  | 'solar'
  | 'civic_hub';

export type ToolId = BuildingId | 'launch_raft' | 'demolish';

export type EraId = 1 | 2 | 3 | 4 | 5;

export interface BuildingDef {
  id: BuildingId;
  name: string;
  shortName: string;
  era: EraId;
  cost: number;
  allowedTerrain: TerrainType[];
  spriteKey: string;
  description: string;
  riceRate: number;
  coinRate: number;
  popBonus: number;
  smogRate: number;       // positive emits smog, negative absorbs smog
  healthBonus: number;
  cleanWaterBonus: number;
  energyMw: number;       // positive generates clean energy, negative consumes
}

export interface MasteryChallenge {
  domain: string;
  badgeTitle: string;
  badgeSkill: string;
  question: string;
  choices: string[];
  correctIndex: number;
  hint: string;
  successNote: string;
}

export interface EraDef {
  id: EraId;
  name: string;
  subtitle: string;
  goalSummary: string;
  atmosphereTint: number;
  atmosphereAlpha: number;
  challenge: MasteryChallenge;
}

export interface TileState {
  col: number;
  row: number;
  terrain: TerrainType;
  building: BuildingId | null;
  flooded: boolean;
  protectedByDyke: boolean;
  builtAtTime: number;
}

export interface RaftEntity {
  id: number;
  progress: number; // 0 to 1 along river spline
  speed: number;
  cargoRice: number;
  cargoSpice: number;
  rewardCoins: number;
}

export interface SmogCloud {
  id: number;
  x: number; // normalized 0..1 of grid width
  y: number; // normalized 0..1 of grid height
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export interface WorldPopup {
  id: number;
  col: number;
  row: number;
  text: string;
  color: string;
}

export interface BadgeRecord {
  era: EraId;
  earned: boolean;
  earnedAtScore: number;
}

export interface SimEvent {
  type: 'build' | 'demolish' | 'raft_launch' | 'raft_deliver' | 'monsoon_start' | 'monsoon_end' | 'era_unlock' | 'toast';
  col?: number;
  row?: number;
  text?: string;
  color?: string;
  alert?: boolean;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    era: EraId;
    coins: number;
    rice: number;
    population: number;
    waterLevel: number;
    smogLevel: number;
    healthIndex: number;
    cleanGridPct: number;
    monsoonActive: boolean;
    engineeringGoalMet: boolean;
    badgesEarned: number;
    raftsDelivered: number;
    selectedTool: ToolId;
    paused: boolean;
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openMasteryModal(): void;
  openBadgesModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

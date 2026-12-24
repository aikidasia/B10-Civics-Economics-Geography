export type ToolType = 'dairy' | 'grain' | 'cold_hub' | 'rail' | 'clear';
export type BuildingType = 'none' | 'metropolis' | 'dairy' | 'grain' | 'cold_hub' | 'rail';
export type RingTier = 0 | 1 | 2 | 3; // 0 = Metropolis, 1 = Inner, 2 = Middle, 3 = Outer
export type ShockType = 'none' | 'drought' | 'fuel_spike' | 'market_boom';
export type ScreenState = 'title' | 'playing' | 'victory' | 'gameover';

export interface TileData {
  gx: number;
  gy: number;
  ring: RingTier;
  distance: number; // Euclidean distance from center (4,4)
  building: BuildingType;
  harvestProgress: number; // 0..1
  chilled: boolean; // Within Cold-Storage Hub radius
  railLinked: boolean; // Connected to active Express Rail network
  activeRail: boolean; // For rail tiles: connected to Metropolis
}

export interface Point2D {
  gx: number;
  gy: number;
}

export interface Shipment {
  id: number;
  cargo: 'dairy' | 'grain';
  mode: 'truck' | 'rail';
  chilled: boolean;
  path: Point2D[];
  segmentIndex: number;
  segmentT: number; // 0..1 along current segment
  gx: number;
  gy: number;
  angle: number;
  freshness: number; // 0..100
  spoilRatePerSec: number;
  speedTilesPerSec: number;
  baseCalories: number;
  baseValue: number;
  transportCost: number;
}

export interface DeliveryPopup {
  id: number;
  gx: number;
  gy: number;
  text: string;
  subtext?: string;
  color: string;
  ttl: number;
  maxTtl: number;
}

export interface ShockState {
  phase: 'calm' | 'warning' | 'active';
  type: ShockType;
  timer: number;
  duration: number;
}

export interface SimSnapshot {
  screen: ScreenState;
  budget: number;
  foodSecurity: number;
  score: number;
  cycle: number;
  cycleProgress: number;
  metropolisLevel: number;
  growthProgress: number; // 0..100 to next level
  caloriesDelivered: number;
  caloriesDemand: number;
  freshDelivered: number;
  grainDelivered: number;
  varietyTargetFreshRatio: number; // 0.35 normal, 0.50 during market boom
  projectedRent: number;
  projectedEnergy: number;
  projectedPolicyCost: number;
  projectedIncome: number;
  avgFreshness: number;
  spoilageCount: number;
  deliveriesCount: number;
  cropSubsidy: boolean;
  localBoost: boolean;
  speedMultiplier: 1 | 2;
  paused: boolean;
  shock: ShockState;
  endlessMode: boolean;
}

export interface BuildingConfig {
  type: Exclude<BuildingType, 'none' | 'metropolis'>;
  label: string;
  cost: number;
  energyUpkeep: number;
  baseCalories: number;
  baseValue: number;
  harvestSeconds: number;
  spoilPerSec: number;
  description: string;
}

export const GRID_SIZE = 9;
export const CENTER_X = 4;
export const CENTER_Y = 4;
export const CYCLE_SECONDS = 10;

export const RING_CONFIG: Record<RingTier, { name: string; rent: number; shortLabel: string }> = {
  0: { name: 'Metropolis Hub', rent: 0, shortLabel: 'CITY' },
  1: { name: 'Inner Ring', rent: 16, shortLabel: 'INNER · $16' },
  2: { name: 'Middle Ring', rent: 9, shortLabel: 'MIDDLE · $9' },
  3: { name: 'Outer Ring', rent: 4, shortLabel: 'OUTER · $4' },
};

export const BUILDING_CONFIG: Record<Exclude<BuildingType, 'none' | 'metropolis'>, BuildingConfig> = {
  dairy: {
    type: 'dairy',
    label: 'Dairy & Fresh Veg',
    cost: 60,
    energyUpkeep: 0,
    baseCalories: 36,
    baseValue: 48,
    harvestSeconds: 5.0,
    spoilPerSec: 17.5, // High perishability: spoils >50% from Outer Ring without cold chain
    description: 'High value & nutrition, rapid spoilage over distance. Ideal in Inner Ring or linked to Cold Chains.',
  },
  grain: {
    type: 'grain',
    label: 'Grain & Livestock',
    cost: 45,
    energyUpkeep: 0,
    baseCalories: 42,
    baseValue: 32,
    harvestSeconds: 5.5,
    spoilPerSec: 2.2, // Very durable
    description: 'Durable staple crop with low spoilage. Thrives in low-rent Outer Ring; vulnerable to Drought.',
  },
  cold_hub: {
    type: 'cold_hub',
    label: 'Cold-Storage Hub',
    cost: 90,
    energyUpkeep: 6,
    baseCalories: 0,
    baseValue: 0,
    harvestSeconds: 0,
    spoilPerSec: 0,
    description: 'Chills all farms within 1 tile (incl. diagonals), cutting transit spoilage by 65% and buffering shocks.',
  },
  rail: {
    type: 'rail',
    label: 'Refrigerated Express Rail',
    cost: 50,
    energyUpkeep: 4,
    baseCalories: 0,
    baseValue: 0,
    harvestSeconds: 0,
    spoilPerSec: 0,
    description: 'Connect from the Metropolis outward. Linked farms dispatch fast refrigerated railcars (-80% spoilage, immune to Fuel Spikes).',
  },
};

export const SHOCK_INFO: Record<Exclude<ShockType, 'none'>, { title: string; warning: string; active: string }> = {
  drought: {
    title: 'Regional Drought',
    warning: 'Dry winds approaching! Outer-ring grain harvests will drop sharply. Prepare Crop Subsidy or inner backups.',
    active: 'Outer-ring grain output reduced by 65%! Activate Crop Subsidy or rely on Middle/Inner farms.',
  },
  fuel_spike: {
    title: 'Fuel Price Spike',
    warning: 'Diesel prices surging! Truck costs will double soon. Express Rail and Fuel Relief protect margins.',
    active: 'Truck transport costs 2x & slower speeds! Refrigerated Express Rail is unaffected.',
  },
  market_boom: {
    title: 'Metropolis Market Boom',
    warning: 'Urban dietary demand expanding! City will require balanced Fresh Produce + Grain with +35% freshness bonus.',
    active: 'City demands 50/50 Fresh & Grain variety! Fresh deliveries earn +35% bonus revenue.',
  },
};

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    budget: number;
    foodSecurity: number;
    metropolisLevel: number;
    cycle: number;
    shock: ShockType;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  selectTool(tool: ToolType): void;
  place(gx: number, gy: number, tool?: ToolType): boolean;
  triggerShock(type: Exclude<ShockType, 'none'>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

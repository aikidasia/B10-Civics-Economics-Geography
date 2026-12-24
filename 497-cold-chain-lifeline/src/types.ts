export type NodeType = 'plant' | 'hub' | 'clinic';
export type RegionBiome = 'industrial' | 'urban' | 'highland' | 'island';
export type RouteMode = 'air' | 'road' | 'sea';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface MapNodeConfig {
  id: string;
  name: string;
  type: NodeType;
  biome: RegionBiome;
  /** Normalized coordinates [0..1] on the 1600x800 map canvas */
  nx: number;
  ny: number;
  /** Initial vaccine batches stocked at this node */
  initialBatches: number;
  /** Population in thousands (for clinics) */
  population: number;
  /** Target herd immunity percentage (0..100) for clinics */
  targetImmunity: number;
  /** Starting immunity percentage (0..100) for clinics */
  initialImmunity?: number;
}

export interface MapRouteConfig {
  id: string;
  from: string;
  to: string;
  mode: RouteMode;
  /** Transit time in simulated hours */
  transitHours: number;
  /** Dispatch cost in USD */
  cost: number;
  /** Whether this corridor crosses an international border checkpoint */
  hasCustoms?: boolean;
  /** Whether a road backroad fallback exists when air is grounded by storms */
  backroadHours?: number;
  /** Curve offset in world pixels for visual separation */
  curveOffset?: number;
}

export interface ScenarioConfig {
  id: string;
  name: string;
  difficulty: string;
  description: string;
  startingFunds: number;
  batchThermalHours: number;
  batchDoses: number;
  globalImmunityTarget: number;
  equitableFloor: number;
  stormIntervalHours: number;
  customsChance: number;
  nodes: MapNodeConfig[];
  routes: MapRouteConfig[];
}

export interface NodeState extends MapNodeConfig {
  batches: number;
  immunity: number;
  protectedAwarded: boolean;
  dosesReceived: number;
}

export interface StormState {
  id: string;
  routeId: string;
  /** World center position for rendering */
  x: number;
  y: number;
  remainingHours: number;
  maxHours: number;
}

export interface CustomsPuzzlePair {
  id: string;
  code: string;
  stamp: string;
}

export interface CustomsHoldState {
  shipmentId: string;
  checkpointName: string;
  expediteCost: number;
  pairs: CustomsPuzzlePair[];
}

export type ShipmentStatus = 'moving' | 'grounded_storm' | 'held_customs';

export interface ShipmentState {
  id: string;
  routeId: string;
  fromId: string;
  toId: string;
  mode: RouteMode;
  /** 0..1 progress along route */
  progress: number;
  transitHours: number;
  thermalHoursLeft: number;
  thermalMaxHours: number;
  doses: number;
  status: ShipmentStatus;
  reroutedByRoad: boolean;
  customsChecked: boolean;
  warningPlayed: boolean;
  /** If grounded by storm, whether player explicitly chose to wait it out */
  waitingStorm: boolean;
}

export interface SimEvent {
  type:
    | 'dispatch'
    | 'arrive_clinic'
    | 'arrive_hub'
    | 'spoil'
    | 'supercool'
    | 'intercept'
    | 'storm_spawn'
    | 'storm_ground'
    | 'storm_reroute'
    | 'customs_hold'
    | 'customs_clear'
    | 'region_protected'
    | 'thermal_warning'
    | 'resupply'
    | 'gameover';
  message: string;
  x?: number;
  y?: number;
  shipmentId?: string;
  nodeId?: string;
  positive?: boolean;
}

export interface PersistentSave {
  bestScores: Record<string, number>;
  completedMissions: string[];
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    missionId: string;
    score: number;
    funds: number;
    globalImmunity: number;
    targetImmunity: number;
    elapsedHours: number;
    paused: boolean;
    speed: 1 | 2;
    activeShipments: number;
    readyBatches: number;
    deliveredDoses: number;
    spoiledDoses: number;
    victory: boolean | null;
    lives: number;
    player: { selectedNodeId: string | null; selectedShipmentId: string | null };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(missionId?: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export type PortId =
  | 'shanghai'
  | 'singapore'
  | 'jebel_ali'
  | 'rotterdam'
  | 'new_york'
  | 'los_angeles'
  | 'santos';

export type ChokepointId = 'panama' | 'suez' | 'malacca' | 'hormuz';

export type StormZoneId =
  | 'south_china_sea'
  | 'north_atlantic'
  | 'cape_horn_seas'
  | 'indian_monsoon';

export type ChokepointStatus =
  | 'NORMAL'
  | 'LOW_WATER'
  | 'CONGESTION'
  | 'PIRACY_ALERT'
  | 'CLOSED';

export type CargoType = 'container' | 'grain' | 'electronics';

export type ShiftPhase = 'NORMAL OPS' | 'CHOKEPOINT CRISIS' | 'HOLIDAY SURGE';

export interface PortDef {
  id: PortId;
  name: string;
  code: string;
  region: string;
  lon: number;
  lat: number;
}

export interface ChokepointState {
  id: ChokepointId;
  name: string;
  lon: number;
  lat: number;
  baseFeeK: number; // in $k
  normalDraftM: number;
  lowWaterDraftM: number;
  status: ChokepointStatus;
  statusDaysLeft: number;
  delayDays: number;
  spotFeeK: number; // surging priority slot fee
  statusDetail: string;
}

export interface StormZoneState {
  id: StormZoneId;
  name: string;
  lon: number;
  lat: number;
  radiusDeg: number;
  active: boolean;
  daysLeft: number;
  extraFuelK: number;
  delayDays: number;
}

export interface RouteDef {
  id: string;
  from: PortId;
  to: PortId;
  name: string;
  baseDays: number;
  baseFuelK: number;
  chokepoints: ChokepointId[];
  stormZones: StormZoneId[];
  /** Waypoints as [lon, lat] pairs. Consecutive jumps > 180 deg lon wrap across antimeridian. */
  waypoints: [number, number][];
}

export interface CargoContract {
  id: string;
  cargoType: CargoType;
  cargoLabel: string;
  vesselName: string;
  from: PortId;
  to: PortId;
  draftM: number;
  createdDay: number;
  deadlineDay: number;
  windowDays: number;
  payoutK: number;
  latePenaltyK: number;
  expiresDay: number;
}

export interface RouteEvaluation {
  route: RouteDef;
  blocked: boolean;
  blockedReason: string | null;
  fuelCostK: number;
  transitFeeK: number;
  spotFeeK: number;
  spotAvailable: boolean;
  spotDaysSaved: number;
  totalCostK: number;
  estimatedDays: number;
  projectedArrivalDay: number;
  willBeLate: boolean;
  projectedNetK: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  warnings: string[];
}

export interface ActiveVessel {
  id: string;
  contract: CargoContract;
  route: RouteDef;
  useSpotPriority: boolean;
  startDay: number;
  totalDays: number;
  elapsedDays: number;
  progress: number; // 0..1
  costPaidK: number;
  stormHit: boolean;
  extraDelayApplied: number;
  lon: number;
  lat: number;
  headingRad: number;
}

export interface RadarPingEvent {
  lon: number;
  lat: number;
  color: 'cyan' | 'amber' | 'red' | 'green' | 'magenta';
  label?: string;
}

export interface TickerMessage {
  text: string;
  severity: 'info' | 'alert' | 'crisis';
}

export interface SimulationSnapshot {
  screen: GameScreen;
  day: number;
  maxDays: number;
  phase: ShiftPhase;
  speed: 0 | 1 | 2;
  budgetK: number;
  reputation: number;
  score: number;
  deliveredTotal: number;
  deliveredOnTime: number;
  onTimeRate: number;
  contracts: CargoContract[];
  vessels: ActiveVessel[];
  chokepoints: Record<ChokepointId, ChokepointState>;
  storms: Record<StormZoneId, StormZoneState>;
  endReason: string;
  grade: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    day: number;
    budgetK: number;
    onTimeRate: number;
    activeVessels: number;
    pendingContracts: number;
    player: { reputation: number; phase: ShiftPhase };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  dispatchFirst(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

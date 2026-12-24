export type ViewMode = '2d' | '3d';
export type WeatherMode = 'clear' | 'rain' | 'fog';
export type ScreenState = 'title' | 'playing' | 'testing' | 'result';
export type GradeStatus = 'accessible' | 'steep' | 'cliff' | 'hazard';

export interface Vec2 {
  x: number;
  z: number;
}

export interface StreamPoint {
  x: number;
  z: number;
  width: number; // world units
  deep: boolean;
}

export interface FordZone {
  x: number;
  z: number;
  radius: number;
  label: string;
}

export interface ScenicSpot {
  x: number;
  z: number;
  radius: number;
  label: string;
}

export interface MapFeatureLabel {
  x: number;
  z: number;
  text: string;
  subtext?: string;
  kind: 'peak' | 'cliff' | 'valley' | 'saddle';
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  brief: string;
  hint: string;
  maxGrade: number; // percent, e.g. 15
  budgetMeters: number; // max recommended trail length in meters
  baseElevation: number; // e.g. 100m
  contourInterval: number; // e.g. 10m
  floodElevation: number; // segments below this wash out in Heavy Rain
  autoStormAtProgress?: number; // 0..1 hiker progress to trigger storm shift
  trailhead: Vec2;
  helipad: Vec2;
  fordZones: FordZone[];
  scenicSpots: ScenicSpot[];
  labels: MapFeatureLabel[];
  streamPath: StreamPoint[];
  getElevation: (x: number, z: number) => number;
}

export interface Waypoint {
  x: number;
  z: number;
  elevation: number;
  isTrailhead?: boolean;
  isHelipad?: boolean;
}

export interface TrailSegment {
  from: Waypoint;
  to: Waypoint;
  lengthMeters: number;
  avgGrade: number;
  maxGrade: number;
  status: GradeStatus;
  crossesStream: boolean;
  hasBridge: boolean;
  bridgePos?: Vec2;
  lowWashoutRisk: boolean;
  failureReason?: string;
}

export interface RouteSummary {
  totalLengthMeters: number;
  maxGrade: number;
  avgGrade: number;
  hasCliffFailure: boolean;
  hasStreamHazard: boolean;
  hasWashoutRisk: boolean;
  reachesHelipad: boolean;
  visitedScenic: boolean;
  bridgeCount: number;
  validForClear: boolean;
}

export interface LevelResult {
  success: boolean;
  stars: number;
  score: number;
  title: string;
  reason: string;
  tip: string;
  lengthMeters: number;
  maxGrade: number;
  stormSurvived: boolean;
  scenicVisited: boolean;
}

export interface SaveData {
  schemaVersion: number;
  starsByLevel: Record<number, number>;
  bestScoreByLevel: Record<number, number>;
  highScore: number;
  unlockedLevel: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    mode: ViewMode;
    weather: WeatherMode;
    levelId: number;
    score: number;
    lives: number;
    waypoints: number;
    reachesHelipad: boolean;
    maxGrade: number;
    totalLength: number;
    testing: boolean;
    hikerProgress: number;
    player: { x: number; y: number; z: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadLevel(levelId: number): void;
  setViewMode(mode: ViewMode): void;
  setWeather(weather: WeatherMode): void;
  plotSampleRoute(): void;
  startTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

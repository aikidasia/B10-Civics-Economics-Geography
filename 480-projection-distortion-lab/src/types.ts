export type ProjectionId = 'mercator' | 'robinson' | 'gall-peters';

export type LabMode = 'unwrap' | 'compare' | 'match' | 'delivery' | 'safari';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface LonLat {
  lon: number; // degrees [-180, 180]
  lat: number; // degrees [-90, 90]
}

export interface Point2D {
  x: number;
  y: number;
}

export interface TissotData {
  lon: number;
  lat: number;
  x: number;
  y: number;
  semiMajor: number; // normalized radius
  semiMinor: number; // normalized radius
  angleRad: number;  // ellipse rotation in map plane
  areaScale: number; // relative to equator unit area (1.0 = true equal-area)
  shapeRatio: number; // a / b (1.0 = conformal circle)
}

export interface CountrySpec {
  id: string;
  name: string;
  trueAreaKm2: number;
  centroid: LonLat;
  color: string;
  stroke: string;
  fact: string;
  polygons: LonLat[][];
}

export interface ProjectionMeta {
  id: ProjectionId;
  name: string;
  year: string;
  badges: Array<{ label: string; kind: 'ok' | 'warn' | 'mid' }>;
  note: string;
  bestFor: string;
}

export interface GameState {
  screen: ScreenState;
  mode: LabMode;
  projection: ProjectionId;
  unwrap: number; // 0 = 3D sphere, 1 = flat 2D map
  tissotVisible: boolean;
  scaleLat: number; // 0..75 degrees
  score: number;
  bestScore: number;
  lives: number;
  completedStations: string[];
  player: {
    selectedCountry: string;
    dragLat: number;
    shipProgress: number;
    challengeRound: number;
  };
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setMode(mode: LabMode): void;
  setProjection(proj: ProjectionId): void;
  setUnwrap(val: number): void;
  toggleTissot(on?: boolean): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

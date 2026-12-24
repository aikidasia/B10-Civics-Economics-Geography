export type AppScreen = 'title' | 'playing' | 'gameover';
export type ViewMode = 'redistrict' | 'electoral';
export type Party = 'blue' | 'coral' | 'tie';
export type GeometryGrade = 'A' | 'B' | 'C' | 'D' | 'F';
export type ECAllocationRule = 'winner-take-all' | 'proportional' | 'district';

export interface HexCell {
  id: string;
  q: number;
  r: number;
  /** Population in thousands (e.g. 12 = 12,000 voters) */
  pop: number;
  /** Base population before suburban growth waves */
  basePop: number;
  /** Blue vote share in [0, 1]; Coral share is (1 - blueShare) */
  blueShare: number;
  /** Base blue share before suburban growth waves */
  baseBlueShare: number;
  /** Assigned district index (1..numDistricts), or 0 if unassigned */
  district: number;
  /** Region tag for visual/scenario flavor */
  region: 'urban' | 'suburb' | 'rural';
  /** Remaining visual pulse timer (seconds) when suburban growth hits */
  growthPulse: number;
  /** Last population delta from growth wave (for floating callout) */
  lastGrowthDelta: number;
  /** Remaining gold flash timer (seconds) when auto-straightened */
  straightenFlash: number;
}

export interface SuburbanWave {
  /** Seconds into scenario when wave triggers automatically */
  triggerAtSec: number;
  title: string;
  description: string;
  /** Targeted hex IDs with population & lean shifts */
  changes: Array<{
    q: number;
    r: number;
    popDelta: number;
    blueDelta: number;
  }>;
}

export interface ScenarioDef {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  briefing: string;
  numDistricts: number;
  /** Allowed population deviation from ideal (e.g. 0.05 = +/- 5%) */
  popTolerance: number;
  /** Minimum average compactness (0..100) to certify */
  minCompactness: number;
  /** Maximum efficiency gap (0..1) to certify */
  maxEfficiencyGap: number;
  hexes: Array<{
    q: number;
    r: number;
    pop: number;
    blueShare: number;
    district: number;
    region: 'urban' | 'suburb' | 'rural';
  }>;
  waves: SuburbanWave[];
}

export interface DistrictStats {
  district: number;
  hexCount: number;
  pop: number;
  idealPop: number;
  popDiffPct: number; // e.g. +0.032 for +3.2%
  popValid: boolean;
  blueVotes: number;
  coralVotes: number;
  blueShare: number;
  winner: Party;
  contiguous: boolean;
  componentCount: number;
  perimeterEdges: number;
  compactness: number; // 0..100
  tooThin: boolean;
  centroidQ: number;
  centroidR: number;
}

export interface MapMetrics {
  totalPop: number;
  idealPop: number;
  assignedHexes: number;
  totalHexes: number;
  stateBlueVotes: number;
  stateCoralVotes: number;
  stateBlueShare: number;
  blueSeats: number;
  coralSeats: number;
  tieSeats: number;
  avgCompactness: number;
  minCompactness: number;
  geometryGrade: GeometryGrade;
  thinDistricts: number[];
  splitDistricts: number[];
  outOfPopDistricts: number[];
  /** Efficiency gap in [0, 1]; >0.10 signals packing/cracking distortion */
  efficiencyGap: number;
  /** Positive favors Blue, negative favors Coral */
  efficiencyAdvantage: 'blue' | 'coral' | 'balanced';
  distortionNote: string;
  districts: DistrictStats[];
  allAssigned: boolean;
  canCertify: boolean;
  failReasons: string[];
}

export interface StraightenResult {
  applied: boolean;
  hexId: string;
  q: number;
  r: number;
  fromDistrict: number;
  toDistrict: number;
  compactnessDelta: number;
  message: string;
}

export interface ECState {
  id: string;
  name: string;
  abbr: string;
  /** Total Electoral Votes (2 Senate + House seats) */
  ev: number;
  /** Voting population in millions */
  popMillions: number;
  /** Blue vote share in [0.20, 0.80] */
  blueShare: number;
  /** Grid column & row for stylized national cartogram */
  col: number;
  row: number;
  /** Number of congressional districts (ev - 2) */
  houseSeats: number;
}

export interface GameHandle {
  state: {
    screen: AppScreen;
    mode: ViewMode;
    scenarioId: string;
    score: number;
    certifiedCount: number;
    selectedDistrict: number;
    assignedHexes: number;
    totalHexes: number;
    avgCompactness: number;
    efficiencyGap: number;
    canCertify: boolean;
    wavesTriggered: number;
    autoStraightenCount: number;
    player: { x: number; y: number };
    lives: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setMode(mode: ViewMode): void;
  loadScenario(id: string): void;
  triggerStraighten(): StraightenResult;
  triggerNextWave(): boolean;
  certify(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

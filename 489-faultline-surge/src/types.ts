export type TerrainType = 'ocean' | 'coast' | 'inland' | 'mountain';

export type MitigationType = 'retrofit' | 'mangrove' | 'siren';

export type GameScreen = 'title' | 'playing' | 'simulating' | 'gameover';

export type ResilienceGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface GridPoint {
  col: number;
  row: number;
}

export interface MitigationSpec {
  id: MitigationType;
  name: string;
  shortName: string;
  cost: number; // in $M
  description: string;
  eligibleNote: string;
  color: string;
  spriteKey: string;
}

export interface SectorMitigations {
  retrofit: boolean;
  mangrove: boolean;
  siren: boolean;
}

export interface SectorData {
  id: string; // e.g., "D-05"
  col: number;
  row: number;
  name: string;
  terrain: TerrainType;
  population: number; // residents (0 for ocean/uninhabited)
  seismicRisk: number; // 0..1
  surgeRisk: number; // 0..1
  mitigations: SectorMitigations;
}

export interface LayerState {
  faults: boolean;
  surge: boolean;
  population: boolean;
}

export interface ScenarioConfig {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  hazardSummary: string;
  quakeLabel: string;
  stormLabel: string;
  budget: number; // $M
  cols: number;
  rows: number;
  faultLines: GridPoint[][];
  epicenter: GridPoint;
  stormTrack: GridPoint[];
  mapTint: number;
  sectors: Omit<SectorData, 'mitigations'>[];
}

export interface SectorImpact {
  sectorId: string;
  sectorName: string;
  col: number;
  row: number;
  baselineCasualties: number;
  mitigatedCasualties: number;
  baselineCost: number; // $M
  mitigatedCost: number; // $M
  quakeDamage: number; // 0..1
  surgeDamage: number; // 0..1
  hadMitigation: boolean;
  mangroveNeighborProtected: boolean;
}

export interface SimulationOutcome {
  scenarioId: string;
  scenarioTitle: string;
  grade: ResilienceGrade;
  score: number; // 0..1000
  baselineCasualties: number;
  mitigatedCasualties: number;
  casualtiesPrevented: number;
  casualtyReductionPct: number;
  baselineCost: number; // $M
  mitigatedCost: number; // $M
  costSaved: number; // $M
  costReductionPct: number;
  budgetTotal: number;
  budgetSpent: number;
  protectedCount: number;
  highlights: string[];
  vulnerabilities: string[];
  sectorImpacts: SectorImpact[];
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  scenarioIndex: number;
  scenarioTitle: string;
  budgetTotal: number;
  budgetRemaining: number;
  layers: LayerState;
  selectedSectorId: string | null;
  highRiskUnmitigated: number;
  protectedSectors: number;
  muted: boolean;
  simPhase: 'idle' | 'quake' | 'surge' | 'complete';
  lastGrade: ResilienceGrade | null;
  player: {
    x: number;
    y: number;
    selectedCol: number;
    selectedRow: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectSector(col: number, row: number): void;
  toggleLayer(layer: keyof LayerState): void;
  toggleMitigation(type: MitigationType): void;
  runSimulation(): void;
  loadScenario(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

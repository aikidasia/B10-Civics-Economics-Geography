export type ResourceKey = 'solar' | 'wind' | 'hydro' | 'nuclear' | 'coal' | 'batteryMWh';

export interface ResourceConfig {
  solar: number;       // MW installed
  wind: number;        // MW installed
  hydro: number;       // MW installed
  nuclear: number;     // MW installed
  coal: number;        // MW installed
  batteryMWh: number;  // MWh energy storage capacity
}

export interface ResourceBounds {
  min: number;
  max: number;
  step: number;
}

export interface GridEvent {
  id: string;
  startHour: number;
  durationHours: number;
  title: string;
  description: string;
  solarMultiplier?: number;
  windMultiplier?: number;
  demandBonusMW?: number;
}

export interface ScenarioDef {
  id: string;
  index: number;
  badge: string;
  name: string;
  subtitle: string;
  peakDemandMW: number;
  demandProfile: number[]; // 24 normalized weights
  solarProfile: number[];  // 24 capacity factors 0..1
  windProfile: number[];   // 24 capacity factors 0..1
  budgetCapLcoe: number;   // max $/kWh
  carbonTargetPct: number; // min % CO2 reduction vs coal baseline
  hydroReserves: number;   // emergency hydro charges per day
  initialConfig: ResourceConfig;
  bounds: Record<ResourceKey, ResourceBounds>;
  events: GridEvent[];
}

export interface ActiveDispatchState {
  loadShifting: boolean;
  hydroReleaseHours: number[];   // hours where emergency hydro was triggered (lasts 2h each)
  batterySurgeHours: number[];   // hours where battery surge was triggered (lasts 2h each)
  eventsEnabled: boolean;        // true during live run, false in clean forecast preview if desired
}

export interface HourlySnapshot {
  hour: number;
  demandMW: number;
  baseDemandMW: number;
  nuclearMW: number;
  coalMW: number;
  hydroMW: number;
  emergencyHydroMW: number;
  windMW: number;
  solarMW: number;
  batteryDischargeMW: number;
  batteryChargeMW: number;
  batterySocMWh: number;
  batterySocPct: number;
  curtailedMW: number;
  totalSupplyMW: number;
  deficitMW: number;
  frequencyHz: number;
  brownout: boolean;
  activeEvent: GridEvent | null;
}

export interface DaySimulationResult {
  hours: HourlySnapshot[];
  totalDemandMWh: number;
  totalCleanMWh: number;
  totalCoalMWh: number;
  lcoePerKwh: number;
  householdMonthlyBill: number;
  carbonReductionPct: number;
  brownoutHours: number;
  maxDeficitMW: number;
  minStabilityPct: number;
  finalStabilityPct: number;
  blackoutHour: number | null; // first hour where blackout threshold is crossed
  passedReliability: boolean;
  passedBudget: boolean;
  passedCarbon: boolean;
  won: boolean;
  stars: number;
  score: number;
  failReason: string | null;
}

export interface SaveData {
  schemaVersion: number;
  unlockedScenarioIndex: number;
  bestStars: Record<string, number>;
  bestScore: Record<string, number>;
  totalScore: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: 'plan' | 'running' | 'paused' | 'finished';
    score: number;
    lives: number;
    scenarioId: string;
    hour: number;
    stability: number;
    lcoe: number;
    carbonPct: number;
    blackout: boolean;
    won: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startScenario(scenarioId?: string): void;
  runDay(): void;
  triggerHydro(): boolean;
  triggerBatterySurge(): boolean;
  toggleLoadShift(): void;
  setResource(key: ResourceKey, value: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

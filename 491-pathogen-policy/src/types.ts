export type ScreenState = 'title' | 'playing' | 'gameover';

export type PolicyKey = 'vaccination' | 'ventilation' | 'testing' | 'gathering';

export type SimSpeed = 1 | 2 | 4;

export interface Point2D {
  x: number; // normalized 0..1 on map canvas
  y: number; // normalized 0..1 on map canvas
}

export interface DistrictConfig {
  id: string;
  name: string;
  role: string;
  population: number;
  densityFactor: number; // multiplier on transmission
  center: Point2D;
  polygon: Point2D[];
  neighbors: string[];
  isMedicalHub?: boolean;
}

export interface DistrictState {
  id: string;
  name: string;
  role: string;
  population: number;
  susceptible: number;
  infected: number;
  recovered: number;
  vaccinated: number;
  hospitalized: number;
  localRt: number;
  disruptionTag: string | null;
}

export interface PolicyLevelSpec {
  level: 0 | 1 | 2 | 3;
  shortLabel: string;
  effectSummary: string;
  rtMultiplier: number;       // multiplicative impact on transmission (1.0 = no change)
  vaxDailyRate: number;       // fraction of susceptible vaccinated per day (for vaccination)
  trustDeltaPerDay: number;   // daily civic trust change
  supplyDeltaPerDay: number;  // daily supply/economy change
}

export interface PolicySpec {
  key: PolicyKey;
  name: string;
  subtitle: string;
  icon: string;
  levels: [PolicyLevelSpec, PolicyLevelSpec, PolicyLevelSpec, PolicyLevelSpec];
}

export interface ActiveModifier {
  id: string;
  label: string;
  category: 'variant' | 'supply' | 'civic' | 'mitigation';
  daysRemaining: number;
  rtMult?: number;
  vaxMult?: number;
  testingMult?: number;
  hospRateMult?: number;
  trustPerDay?: number;
  supplyPerDay?: number;
  districtId?: string;
  districtTag?: string;
}

export interface CrisisOption {
  label: string;
  tradeoff: string;
  trustDelta?: number;
  supplyDelta?: number;
  policyAdjust?: Partial<Record<PolicyKey, number>>; // relative delta or clamped
  addModifier?: Omit<ActiveModifier, 'id'>;
  clearModifierPrefix?: string;
}

export interface CrisisEvent {
  id: string;
  title: string;
  category: 'variant' | 'supply' | 'civic';
  severity: 'warning' | 'critical';
  headline: string;
  description: string;
  districtId?: string;
  options: CrisisOption[];
}

export interface HistoryPoint {
  day: number;
  susceptiblePct: number;
  infectedPct: number;
  recoveredPct: number;
  hospitalized: number;
  rt: number;
  trust: number;
  supply: number;
}

export interface SimOutcome {
  won: boolean;
  reason: string;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  score: number;
  peakHospitalized: number;
  daysOverIcu: number;
  finalTrust: number;
  finalSupply: number;
  finalImmunePct: number;
  daysCompleted: number;
}

export interface SimSnapshot {
  screen: ScreenState;
  day: number;
  maxDays: number;
  paused: boolean;
  speed: SimSpeed;
  variantActive: boolean;
  variantDay: number | null;
  baseR0: number;
  rt: number;
  totalPop: number;
  susceptiblePct: number;
  infectedPct: number;
  recoveredPct: number;
  vaccinatedPct: number;
  hospitalized: number;
  icuCapacity: number;
  icuOverloadPct: number; // 0..100, reaches 100 -> defeat
  civicTrust: number;     // 0..100, reaches 0 -> defeat
  supply: number;         // 0..100
  policies: Record<PolicyKey, 0 | 1 | 2 | 3>;
  districts: DistrictState[];
  selectedDistrictId: string;
  activeModifiers: ActiveModifier[];
  activeEvent: CrisisEvent | null;
  eventLog: string[];
  history: HistoryPoint[];
  outcome: SimOutcome | null;
  score: number;
  bestScore: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    day: number;
    rt: number;
    hospitalized: number;
    icuCapacity: number;
    civicTrust: number;
    supply: number;
    variantActive: boolean;
    activeEventId: string | null;
    selectedDistrictId: string;
    policies: Record<PolicyKey, number>;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  setPolicy(key: PolicyKey, level: 0 | 1 | 2 | 3): void;
  resolveEvent(optionIndex: number): void;
  selectDistrict(districtId: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

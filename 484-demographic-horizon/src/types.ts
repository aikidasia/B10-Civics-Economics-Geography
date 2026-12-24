export type ScreenState = 'title' | 'playing' | 'policy' | 'event' | 'gameover';

export type SectorId = 'schools' | 'jobs' | 'healthcare';

export type DependencyGroup = 'youth' | 'working' | 'elderly';

export interface Cohort {
  index: number;
  label: string;       // e.g. "0-4", "5-9", ..., "80+"
  minAge: number;
  maxAge: number;
  group: DependencyGroup;
  male: number;        // in thousands
  female: number;      // in thousands
}

export interface SectorState {
  id: SectorId;
  name: string;
  targetGroup: DependencyGroup;
  groupLabel: string;
  capacity: number;         // population in thousands it can serve cleanly
  pending10y: number;       // capacity arriving in 10 years
  pending20y: number;       // capacity arriving in 20 years
  allocatedThisRound: number; // budget points allocated this round
  demandNow: number;        // current population in target group (thousands)
  demand10y: number;        // projected demand in 10 years
  demand20y: number;        // projected demand in 20 years
  utilization: number;      // demandNow / capacity (1.0 = 100%)
  overloaded: boolean;
}

export interface PolicyEffect {
  cbrDelta?: number;         // multiplicative or additive shift to CBR (per 1000)
  cdrDelta?: number;         // shift to CDR (per 1000)
  lifeExpDelta?: number;     // years added to life expectancy
  budgetBonus?: number;      // permanent bonus budget points per round
  sectorBoost?: { sector: SectorId; percent: number };
  brainDrainShield?: number; // 0..1 mitigation
  workingInflowPct?: number; // one-time % boost to 20-39 cohorts
}

export interface PolicyCard {
  id: string;
  title: string;
  tag: string;
  minStage: number;
  maxStage: number;
  summary: string;
  impactBadges: string[];
  effect: PolicyEffect;
}

export interface ShockEvent {
  id: string;
  title: string;
  badge: string;
  tone: 'warning' | 'positive' | 'mixed';
  description: string;
  impactSummary: string;
  yearTriggered: number;
}

export interface DependencyRatios {
  youth: number;    // per 100 working-age
  elderly: number;  // per 100 working-age
  total: number;    // youth + elderly
}

export interface DecadeSnapshot {
  year: number;
  round: number;
  totalPop: number;
  cbr: number;      // crude birth rate per 1,000
  cdr: number;      // crude death rate per 1,000
  lifeExp: number;
  dtmStage: number; // 1..5
  stability: number;
  dependency: DependencyRatios;
}

export interface SimState {
  screen: ScreenState;
  year: number;             // 1950..2050
  round: number;            // 1..10
  maxRounds: number;        // 10
  cohorts: Cohort[];
  displayCohorts: Cohort[]; // smoothly interpolated for canvas
  forecast20y: Cohort[];    // projected 20 years ahead
  cbr: number;              // births per 1,000/yr
  cdr: number;              // deaths per 1,000/yr
  lifeExp: number;          // years
  dtmStage: number;         // 1..5
  dtmStageName: string;
  totalPop: number;         // thousands
  dependency: DependencyRatios;
  stability: number;        // 0..100
  score: number;
  budgetTotal: number;
  budgetRemaining: number;
  budgetBonusPermanent: number;
  brainDrainShield: number;
  sectors: Record<SectorId, SectorState>;
  enactedPolicies: string[];
  availablePolicies: PolicyCard[];
  activeEvent: ShockEvent | null;
  history: DecadeSnapshot[];
  showForecastOverlay: boolean;
  hoveredCohortIndex: number | null;
  selectedCohortIndex: number | null;
  lastRoundReport: string;
  crisisEnded: boolean;
  bestScore: number;
  bestGrade: string;
  onboardingDismissed: boolean;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    year: number;
    round: number;
    dtmStage: number;
    stability: number;
    budgetRemaining: number;
    player: {
      x: number;
      y: number;
    };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(): void;
  allocate(sector: SectorId, delta: number): boolean;
  advanceDecade(): void;
  pickPolicy(policyId: string): void;
  dismissEvent(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

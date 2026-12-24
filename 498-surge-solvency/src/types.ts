export type ZoneId = 'shore' | 'terrace' | 'ridge';

export type SurgeTier = 'none' | '10yr' | '50yr' | '100yr';

export type StormOutcome = 'calm' | '10yr' | '50yr' | '100yr';

export type PremiumPolicy = 'subsidized' | 'balanced' | 'risk_reflective';

export type CreditRating = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'B' | 'Junk';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface BuildingBlueprint {
  id: string;
  zone: ZoneId;
  u: number; // Normalized X (0..1) on coastal_map.png
  v: number; // Normalized Y (0..1) on coastal_map.png
  spriteKey: 'house_shore' | 'house_terrace' | 'house_ridge';
  baseElevationM: number;
  propertyValueM: number; // In $ Millions
}

export interface ZoneState {
  id: ZoneId;
  name: string;
  bandLabel: string;
  baseElevationM: number;
  elevationLevel: number; // 0..3 (+0.8m per level)
  buildingCount: number;
  extraExposureM: number; // From approved developer projects
  totalValueM: number;
  ealM: number;
  annualPremiumM: number;
  damageByTier: Record<'10yr' | '50yr' | '100yr', number>;
}

export interface YearReport {
  year: number;
  outcome: StormOutcome;
  rawSurgeM: number;
  effectiveSurgeM: number;
  seawallBlocked: boolean;
  seawallOvertopped: boolean;
  premiumCollectedM: number;
  interestEarnedM: number;
  debtPaidM: number;
  stormPayoutM: number;
  netChangeM: number;
  damageByZone: Record<ZoneId, number>;
  reservesAfterM: number;
  creditAfter: CreditRating;
}

export interface EventChoice {
  id: string;
  title: string;
  effectText: string;
  apply: () => void;
}

export interface PendingEvent {
  kind: 'lobbying' | 'bailout';
  tag: string;
  title: string;
  body: string;
  choices: EventChoice[];
}

export interface SimSnapshot {
  screen: ScreenMode;
  year: number;
  maxYears: number;
  seaLevelRiseM: number;
  reservesM: number;
  creditRating: CreditRating;
  creditIndex: number; // 0 = AAA .. 6 = Junk
  policy: PremiumPolicy;
  pressure: number; // 0..100
  wetlandLevel: number; // 0..3
  seawallLevel: number; // 0..3
  seawallCrestM: number;
  bailoutCount: number;
  annualDebtServiceM: number;
  totalEalM: number;
  totalPremiumM: number;
  totalAvoidedDamageM: number;
  totalPaidClaimsM: number;
  selectedZone: ZoneId | null;
  previewSurge: SurgeTier;
  isSimulatingStorm: boolean;
  victory: boolean | null;
  score: number;
  zones: Record<ZoneId, ZoneState>;
  lastReport: YearReport | null;
  pendingEvent: PendingEvent | null;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    year: number;
    reservesM: number;
    creditRating: CreditRating;
    totalEalM: number;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(): void;
  setSurgePreview(tier: SurgeTier): void;
  setPolicy(policy: PremiumPolicy): void;
  simulateYear(forcedOutcome?: StormOutcome): YearReport | null;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

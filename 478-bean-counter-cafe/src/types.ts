export type SupplierTier = 'retail' | 'bulk' | 'wholesale';
export type StaffLevel = 'solo' | 'one' | 'two';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface SupplierConfig {
  id: SupplierTier;
  label: string;
  dailyFixedCost: number;
  varCostPerCup: number;
}

export interface StaffConfig {
  id: StaffLevel;
  label: string;
  dailyFixedCost: number;
  dailyCapacity: number;
  baristaCount: number;
  serviceSpeedMult: number;
}

export const SUPPLIERS: Record<SupplierTier, SupplierConfig> = {
  retail: {
    id: 'retail',
    label: 'Local Retail',
    dailyFixedCost: 0,
    varCostPerCup: 2.10,
  },
  bulk: {
    id: 'bulk',
    label: 'Roaster Bulk',
    dailyFixedCost: 22,
    varCostPerCup: 1.45,
  },
  wholesale: {
    id: 'wholesale',
    label: 'Wholesale Direct',
    dailyFixedCost: 50,
    varCostPerCup: 0.95,
  },
};

export const STAFF_LEVELS: Record<StaffLevel, StaffConfig> = {
  solo: {
    id: 'solo',
    label: 'Solo Founder',
    dailyFixedCost: 0,
    dailyCapacity: 38,
    baristaCount: 1,
    serviceSpeedMult: 1.0,
  },
  one: {
    id: 'one',
    label: '1 Barista',
    dailyFixedCost: 65,
    dailyCapacity: 75,
    baristaCount: 2,
    serviceSpeedMult: 1.55,
  },
  two: {
    id: 'two',
    label: '2 Baristas',
    dailyFixedCost: 130,
    dailyCapacity: 120,
    baristaCount: 2,
    serviceSpeedMult: 2.2,
  },
};

export const BASE_DAILY_FIXED_COST = 100; // Rent ($80/day) + Lease & Utilities ($20/day)
export const BOOK_WHOLESALE_COST = 3.50;
export const STARTING_CASH = 1200;
export const OVERDRAFT_LIMIT = -500;
export const MONTHLY_PROFIT_GOAL = 1000;
export const DAYS_PER_MONTH = 30;
export const DAY_DURATION_SECONDS = 18; // 18s per simulated cafe day at 1x speed

export interface PlayerSettings {
  coffeePrice: number;
  bundleEnabled: boolean;
  bundlePrice: number;
  supplier: SupplierTier;
  staff: StaffLevel;
}

export interface EconomyMetrics {
  dailyFixedCost: number;
  coffeeVarCost: number;
  bundleAttachRate: number;
  effectiveRevPerOrder: number;
  effectiveVarPerOrder: number;
  contributionMargin: number;
  coffeeUnitMargin: number;
  isUnderpricingTrap: boolean;
  breakEvenUnits: number | null; // null if contributionMargin <= 0
  expectedDailyDemand: number;
  dailyCapacity: number;
  projectedDailySales: number;
  projectedDailyProfit: number;
}

export interface DaySummary {
  day: number;
  cupsSold: number;
  bundlesSold: number;
  revenue: number;
  totalCost: number;
  profit: number;
  hitBreakEven: boolean;
}

export interface BreakdownState {
  active: boolean;
  nextBreakdownDay: number;
  totalRepairsPaid: number;
  repairCount: number;
}

export interface CafeState {
  screen: GameScreen;
  month: number;
  day: number;
  dayElapsed: number; // 0..DAY_DURATION_SECONDS
  speed: 0 | 1 | 2 | 4;
  cash: number;
  monthProfit: number;
  todayCups: number;
  todayBundles: number;
  todayRevenue: number;
  todayVarCost: number;
  todayFixedApplied: boolean;
  totalCupsMonth: number;
  totalBundlesMonth: number;
  breakEvenDaysMonth: number;
  queueOverflowing: boolean;
  bankrupt: boolean;
  settings: PlayerSettings;
  breakdown: BreakdownState;
  lastDaySummary: DaySummary | null;
}

export interface SaleEvent {
  isBundle: boolean;
  revenue: number;
  varCost: number;
  unitMargin: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    day: number;
    month: number;
    cash: number;
    monthProfit: number;
    todayCups: number;
    breakEvenUnits: number | null;
    isUnderpricingTrap: boolean;
    breakdownActive: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setCoffeePrice(price: number): void;
  triggerBreakdown(): void;
  repairMachine(fullOverhaul?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

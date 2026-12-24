export type DepartmentId = 'schools' | 'transit' | 'fireEms' | 'libraries' | 'waterPipes';

export type BuildingHealth = 'healthy' | 'strained' | 'critical';

export type PolicyId = 'greenInitiatives' | 'megaprojectGrants' | 'austerityMeasures';

export type ScreenMode = 'title' | 'playing' | 'emergency' | 'year_report' | 'gameover' | 'victory';

export interface DepartmentMeta {
  id: DepartmentId;
  name: string;
  shortName: string;
  color: string;
  baseNeed: number; // $M needed in Year 1
  description: string;
  underfundWarning: string;
  spriteKey: string;
}

export interface PolicyMeta {
  id: PolicyId;
  name: string;
  unlockYear: number;
  unlockPop: number;
  description: string;
  annualCost: number;
}

export interface CivicEmergency {
  id: string;
  title: string;
  description: string;
  cost: number; // $M
  affectedDept: DepartmentId;
  approvalPenaltyIfCut: number;
}

export interface YearReport {
  year: number;
  totalRevenue: number;
  totalSpending: number;
  surplus: number;
  winterCost: number;
  pipeBurstOccurred: boolean;
  pipeBurstCost: number;
  approvalDelta: number;
  popDelta: number;
  retailHealth: number;
  highlights: string[];
  newPoliciesUnlocked: PolicyId[];
}

export interface BudgetMetrics {
  propertyTaxRevenue: number;
  salesTaxRevenue: number;
  stateGrantsRevenue: number;
  totalRevenue: number;
  departmentSpending: number;
  winterSurgeCost: number;
  debtServiceCost: number;
  policyUpkeepCost: number;
  totalSpending: number;
  balance: number; // totalRevenue - totalSpending
  isBalanced: boolean;
  retailMultiplier: number; // 0.65 - 1.15 based on sales tax & transit
  departmentNeeds: Record<DepartmentId, number>;
  departmentRatios: Record<DepartmentId, number>;
  departmentHealth: Record<DepartmentId, BuildingHealth>;
  projectedApprovalDelta: number;
  waterBurstRisk: number; // 0 - 100%
}

export interface SimState {
  screen: ScreenMode;
  year: number;
  maxYears: number;
  endlessMode: boolean;
  population: number;
  approval: number; // 0 - 100
  reserves: number; // $M
  propertyTaxRate: number; // 0.5 - 3.0 (%)
  salesTaxRate: number; // 0.0 - 10.0 (%)
  allocations: Record<DepartmentId, number>; // $M
  activePolicies: Record<PolicyId, boolean>;
  unlockedPolicies: Record<PolicyId, boolean>;
  debtYearsRemaining: number;
  debtAnnualPayment: number;
  winterSeverity: 'mild' | 'moderate' | 'severe';
  winterBaseCost: number;
  pipeUnderfundCarryover: number; // 0 - 100 risk carried into this year
  pipeBurstActive: boolean;
  pendingEmergency: CivicEmergency | null;
  lastReport: YearReport | null;
  score: number;
  bestScore: number;
  selectedDept: DepartmentId | null;
  gameOverReason: string;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    year: number;
    approval: number;
    population: number;
    reserves: number;
    isBalanced: boolean;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  lockBudget(): boolean;
  setTax(kind: 'property' | 'sales', value: number): void;
  setAllocation(dept: DepartmentId, value: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

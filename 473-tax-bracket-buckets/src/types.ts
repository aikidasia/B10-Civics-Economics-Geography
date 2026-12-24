export interface BracketConfig {
  id: number;
  label: string;
  rate: number; // e.g., 0.10
  min: number;
  max: number; // upper cap of this cylinder
  colorHex: string;
  colorInt: number;
  glowInt: number;
}

export interface BracketFill {
  config: BracketConfig;
  capacity: number;
  dollarsInBucket: number;
  fillRatio: number; // 0..1
  taxInBucket: number;
  takeHomeInBucket: number;
  isFull: boolean;
  isActive: boolean;
}

export interface TaxCalculation {
  income: number;
  brackets: BracketFill[];
  overflowIncome: number; // income above top bracket cap (spills to Community Services)
  overflowTax: number;
  grossTax: number;
  safetyGrantCredit: number;
  totalTax: number;
  takeHomePay: number;
  marginalRate: number; // e.g., 0.10, 0.12, 0.22, 0.24
  effectiveRate: number; // totalTax / income (0 when income === 0)
  civicContribution: number; // overflow + small share of tax fueling Community Services
}

export interface RaiseComparison {
  prevIncome: number;
  newIncome: number;
  deltaIncome: number;
  prevMarginalRate: number;
  newMarginalRate: number;
  crossedBracket: boolean;
  deltaTax: number;
  deltaTakeHome: number;
  extraDollarsInHigherTier: number;
  message: string;
}

export interface HouseholdSalesComparison {
  name: string;
  income: number;
  taxableSpending: number;
  spendingShare: number;
  salesTaxPaid: number;
  salesEffectiveRate: number; // salesTaxPaid / income
  incomeTaxPaid: number;
  incomeEffectiveRate: number;
}

export type ScenarioId = 'first_job' | 'raise_myth' | 'sales_tax' | 'freeplay';

export interface ScenarioDef {
  id: ScenarioId;
  shortTitle: string;
  title: string;
  goalText: string;
  successText: string;
  initialIncome: number;
  initialSafetyGrant: boolean;
  openSalesModal?: boolean;
  rewardScore: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  player: {
    income: number;
    marginalRate: number;
    effectiveRate: number;
    takeHomePay: number;
  };
  scenarioId: ScenarioId;
  completedScenarios: ScenarioId[];
  salesTaxOpen: boolean;
  salesTaxRate: number;
  essentialsExempt: boolean;
  safetyGrantActive: boolean;
  pouring: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setIncome(income: number): void;
  giveRaise(amount: number): void;
  selectScenario(id: ScenarioId): void;
  toggleSalesTax(open?: boolean): void;
  setSalesTaxRate(ratePct: number): void;
  toggleEssentialsExempt(val?: boolean): void;
  toggleSafetyGrant(val?: boolean): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

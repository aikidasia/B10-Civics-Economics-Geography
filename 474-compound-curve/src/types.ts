export type ScreenState = 'title' | 'playing' | 'gameover';

export type CreditPayMode = 'minimum' | 'extra' | 'full';

export type PortfolioStyle = 'index' | 'balanced' | 'hype';

export interface HistoryPoint {
  quarter: number;
  age: number;
  netWorth: number;
  totalAssets: number;
  emergencyFund: number;
  indexFund: number;
  totalDebt: number;
  creditCardDebt: number;
  loanDebt: number;
  creditScore: number;
  compoundEarnedCumulative: number;
  principalContributedCumulative: number;
  interestPaidCumulative: number;
  milestoneBadgeIndex?: number;
}

export interface MilestoneDef {
  id: string;
  title: string;
  subtitle: string;
  badgeIndex: number; // 0: Shield, 1: Debt-Free Ribbon, 2: Laurel Arrow, 3: Sunburst Trophy
}

export interface DecisionChoice {
  id: string;
  label: string;
  tag: string;
  tagStyle?: 'good' | 'warn' | 'neutral';
  description: string;
  disabled?: boolean;
  disabledReason?: string;
  apply: (state: FinanceState) => string;
}

export interface LifeEventCard {
  id: string;
  category: string;
  urgent?: boolean;
  iconIndex: number; // 0: Car breakdown, 1: Credit card APR, 2: Index plant, 3: Briefcase
  title: string;
  description: string;
  choices: DecisionChoice[];
}

export interface FinanceState {
  quarter: number; // 0..108 (Age 18.0 to 45.0)
  age: number;
  monthlyIncome: number;
  monthlyEssentials: number;
  emergencyFund: number;
  indexFund: number;
  creditCardDebt: number;
  creditLimit: number;
  creditCardAPR: number; // e.g., 0.2499
  loanDebt: number;
  loanAPR: number;
  loanMonthlyPayment: number;
  creditScore: number; // 300..850
  onTimeQuarters: number;
  missedQuarters: number;
  hasComprehensiveAuto: boolean;
  hasHealthShield: boolean;
  hasEmployerMatch: boolean;
  portfolioStyle: PortfolioStyle;
  carReliabilityPenalty: number; // increases breakdown chance if skipped maintenance
  // Player monthly allocations
  allocEmergency: number;
  allocInvest: number;
  allocLifestyle: number;
  creditPayMode: CreditPayMode;
  // Lifetime counters for math transparency
  principalContributed: number;
  compoundEarned: number;
  debtInterestPaid: number;
  everHadCardDebt: boolean;
  // Progression
  unlockedMilestones: string[];
  lastQuarterNote: string;
  lastQuarterCompoundDelta: number;
  lastQuarterDebtInterest: number;
  history: HistoryPoint[];
  seenEvents: string[];
  rngSeed: number;
}

export interface SavedRecords {
  bestNetWorth: number;
  bestCreditScore: number;
  runsCompleted: number;
  totalBadgesUnlocked: string[];
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    age: number;
    quarter: number;
    netWorth: number;
    creditScore: number;
    creditCardDebt: number;
    emergencyFund: number;
    indexFund: number;
    activeEventId: string | null;
    player: { age: number; stage: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  advanceQuarter(): void;
  chooseOption(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

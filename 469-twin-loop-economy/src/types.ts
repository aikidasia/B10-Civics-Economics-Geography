export type NodeId = 'households' | 'businesses' | 'banks' | 'government';

export type LinkId =
  | 'households-businesses'
  | 'households-government'
  | 'businesses-government'
  | 'households-banks'
  | 'banks-businesses';

export type ShockId = 'taxCut' | 'highSavings' | 'investment' | 'govSpending';

export type TrendState = 'expanding' | 'contracting' | 'steady';

export interface LinkDef {
  id: LinkId;
  from: NodeId;
  to: NodeId;
  label: string;
  moneyLabel: string;
  resourceLabel?: string;
}

export interface EconomySnapshot {
  gdp: number;
  targetGdp: number;
  gdpTrend: TrendState;
  gdpHistory: number[];
  householdIncome: number;
  businessRevenue: number;
  bankReserves: number;
  govBudget: number;
  moneyVelocity: number;
  taxRate: number;
  savingsRate: number;
  links: Record<LinkId, boolean>;
  shocks: Record<ShockId, boolean>;
  callout: string;
  calloutTone: TrendState;
  wiredCount: number;
  totalLinks: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    player: {
      wiredCount: number;
      activeShocks: ShockId[];
    };
    economy: EconomySnapshot;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  triggerShock(shock: ShockId): void;
  resetShocks(): void;
  toggleLink(a: NodeId, b: NodeId): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

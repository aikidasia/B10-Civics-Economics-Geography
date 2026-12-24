export type MarketId = 'farm' | 'cafe' | 'airline' | 'water';

export type AirlineStrategy = 'high' | 'low';
export type RivalMode = 'rational' | 'cooperate' | 'inspect';

export interface FarmState {
  price: number;
  qty: number;
  sawZeroSales: boolean;
}

export interface CafeState {
  price: number;
  brandUpgrade: boolean;
  surgePricing: boolean;
}

export interface AirlineState {
  playerStrategy: AirlineStrategy;
  rivalStrategy: AirlineStrategy;
  rivalMode: RivalMode;
  testedCells: string[];
}

export interface WaterState {
  qty: number;
  regulatorCap: boolean;
  testedUnconstrained: boolean;
  testedRegulated: boolean;
}

export interface MasteryMap {
  farm: boolean;
  cafe: boolean;
  airline: boolean;
  water: boolean;
}

export interface EmpireState {
  screen: 'title' | 'playing' | 'gameover';
  activeMarket: MarketId;
  daysSimulated: number;
  totalProfit: number;
  mastery: MasteryMap;
  farm: FarmState;
  cafe: CafeState;
  airline: AirlineState;
  water: WaterState;
}

export interface FarmMetrics {
  marketPrice: number;
  price: number;
  qty: number;
  salesQty: number;
  zeroSales: boolean;
  mr: number;
  mc: number;
  atc: number;
  revenue: number;
  cost: number;
  profit: number;
  optQty: number;
  optProfit: number;
  isOptimal: boolean;
  insight: string;
  trafficStatus: string;
  tone: 'neutral' | 'optimal' | 'alert';
}

export interface CafeMetrics {
  price: number;
  qty: number;
  loyalQty: number;
  casualQty: number;
  mr: number;
  mc: number;
  atc: number;
  revenue: number;
  cost: number;
  profit: number;
  intercept: number;
  optQty: number;
  optPrice: number;
  optProfit: number;
  isOptimal: boolean;
  insight: string;
  trafficStatus: string;
  tone: 'neutral' | 'optimal' | 'alert';
}

export interface AirlineCell {
  player: AirlineStrategy;
  rival: AirlineStrategy;
  playerPayoff: number;
  rivalPayoff: number;
  label: string;
  isNash: boolean;
}

export interface AirlineMetrics {
  playerStrategy: AirlineStrategy;
  rivalStrategy: AirlineStrategy;
  playerPayoff: number;
  rivalPayoff: number;
  playerShare: number;
  rivalShare: number;
  isNash: boolean;
  cells: AirlineCell[];
  insight: string;
  trafficStatus: string;
  tone: 'neutral' | 'optimal' | 'alert';
}

export interface WaterMetrics {
  qty: number;
  price: number;
  mr: number;
  mc: number;
  atc: number;
  revenue: number;
  cost: number;
  profit: number;
  consumerSurplus: number;
  deadweightLoss: number;
  regulatorCap: boolean;
  capPrice: number;
  optMonopolyQty: number;
  optSocialQty: number;
  coverageRatio: number;
  isOptimal: boolean;
  insight: string;
  trafficStatus: string;
  tone: 'neutral' | 'optimal' | 'alert';
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    activeMarket: MarketId;
    masteryCount: number;
    daysSimulated: number;
    player: { x: number; y: number };
    empire: EmpireState;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectMarket(market: MarketId): void;
  lockInDay(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

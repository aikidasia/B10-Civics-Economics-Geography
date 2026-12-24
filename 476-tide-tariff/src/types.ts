export type GameScreen = 'title' | 'playing' | 'gameover';

export type SeasonName = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type CapLevel = 'off' | 'moderate' | 'strict';

export type GameOutcome =
  | null
  | 'victory'
  | 'fish_collapse'
  | 'air_collapse'
  | 'economic_bust';

export interface BoatState {
  id: string;
  name: string;
  captain: string;
  colorHex: string;
  textureKey: string;
  baseCatch: number;
  actualCatch: number;
  privateProfit: number;
  hasEcoNets: boolean;
  permitQuota: number;
  permitDelta: number;
  satisfaction: number;
  homeNormX: number;
  homeNormY: number;
}

export interface FactoryState {
  id: string;
  name: string;
  owner: string;
  baseEmission: number;
  actualEmission: number;
  baseProfit: number;
  privateProfit: number;
  marginalAbatementCost: number;
  hasScrubbers: boolean;
  permitQuota: number;
  permitDelta: number;
  satisfaction: number;
  normX: number;
  normY: number;
}

export interface PolicyState {
  pigouvianTax: 0 | 15 | 30 | 45;
  capLevel: CapLevel;
  cooperativeQuota: boolean;
  cooperativeStrength: number;
  sanctuaryBonus: number;
  citizenDividendActive: boolean;
}

export interface PermitTradeOffer {
  id: string;
  kind: 'emissions' | 'catch';
  sellerName: string;
  buyerName: string;
  sellerId: string;
  buyerId: string;
  units: number;
  pricePerUnit: number;
  efficiencyGain: number;
  executed: boolean;
}

export interface BanquetChoice {
  id: string;
  label: string;
  effectText: string;
  treasuryDelta: number;
  fishDelta: number;
  airDelta: number;
  profitDelta: number;
  satisfactionDelta: number;
  special?: 'strengthen_coop' | 'marine_sanctuary' | 'festival_boom' | 'tax_rebate';
}

export interface BanquetEvent {
  id: string;
  season: SeasonName;
  turn: number;
  title: string;
  speakerLeft: { name: string; role: string; quote: string };
  speakerRight: { name: string; role: string; quote: string };
  summary: string;
  choices: BanquetChoice[];
}

export interface TurnHistoryEntry {
  turn: number;
  season: SeasonName;
  fishStock: number;
  airQuality: number;
  treasury: number;
  privateProfit: number;
  externalCost: number;
  socialWelfare: number;
  taxRevenue: number;
  heatwave: boolean;
}

export interface TurnForecast {
  fishDelta: number;
  airDelta: number;
  estTaxRevenue: number;
  estPrivateProfit: number;
  estExternalCost: number;
  mpcMscRatio: number; // 0 = totally unpriced, 1 = social cost internalized
}

export interface SimState {
  screen: GameScreen;
  turn: number;
  maxTurns: number;
  season: SeasonName;
  fishStock: number;
  airQuality: number;
  treasury: number;
  cumulativeProfit: number;
  cumulativeExternalCost: number;
  cumulativeSocialWelfare: number;
  cumulativeTaxRevenue: number;
  tradesExecuted: number;
  heatwaveTurnsLeft: number;
  policy: PolicyState;
  boats: BoatState[];
  factories: FactoryState[];
  permitTrades: PermitTradeOffer[];
  activeBanquet: BanquetEvent | null;
  history: TurnHistoryEntry[];
  outcome: GameOutcome;
  lastTurnSummary: string;
  warnings: string[];
  score: number;
  selectedEntityId: string | null;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    turn: number;
    fishStock: number;
    airQuality: number;
    treasury: number;
    cumulativeProfit: number;
    outcome: GameOutcome;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  endTurn(): void;
  setTax(tax: 0 | 15 | 30 | 45): void;
  setCap(level: CapLevel): void;
  toggleCoop(): void;
  buyEcoNet(boatId?: string): boolean;
  buyScrubber(factoryId?: string): boolean;
  executeTrade(tradeId: string): boolean;
  resolveBanquet(choiceId: string): void;
  restartGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

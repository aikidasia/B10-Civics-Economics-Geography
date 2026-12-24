export type PolicyMode = 'ceiling' | 'floor' | 'both';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type BindingStatus =
  | 'equilibrium'
  | 'non-binding-ceiling'
  | 'non-binding-floor'
  | 'non-binding-both'
  | 'binding-ceiling'
  | 'binding-floor'
  | 'deadlock';

export interface ScenarioConfig {
  id: string;
  shortName: string;
  title: string;
  category: string;
  priceScale: number; // multiplier for normalized P (0..100)
  priceDecimals: number;
  priceUnit: string;
  qtyUnit: string;
  defaultDemandSlope: number; // b_d: steep (>1.2) = inelastic, flat (<0.8) = elastic
  defaultSupplySlope: number; // b_s
  defaultMode: PolicyMode;
  defaultCeilingNorm: number; // normalized 0..100
  defaultFloorNorm: number; // normalized 0..100
  blurb: string;
}

export interface Point2D {
  q: number;
  p: number;
}

export interface MarginNote {
  tag: string;
  tone: 'neutral' | 'ceiling' | 'floor' | 'shock' | 'deadlock';
  headline: string;
  body: string;
  formula?: string;
}

export interface MarketMetrics {
  // Base equilibrium (without shock)
  baseQStar: number;
  basePStar: number;
  // Current equilibrium (with current shockLevel)
  qStar: number;
  pStar: number;
  // Demand & Supply intercepts (normalized 0..100 scale)
  demandIntercept: number;
  baseDemandIntercept: number;
  supplyIntercept: number;
  demandSlope: number;
  supplySlope: number;
  // Point elasticities at current equilibrium
  demandElasticity: number; // |Ed|
  supplyElasticity: number; // Es
  // Policy outcome
  status: BindingStatus;
  ceilingBinding: boolean;
  floorBinding: boolean;
  marketPrice: number; // normalized
  qtyTransacted: number; // normalized
  qtyDemandedAtControl: number;
  qtySuppliedAtControl: number;
  shortage: number; // > 0 when binding ceiling
  surplus: number; // > 0 when binding floor
  // Welfare areas (in normalized units^2; multiply by priceScale for dollar value)
  consumerSurplus: number;
  producerSurplus: number;
  deadweightLoss: number;
  eqConsumerSurplus: number;
  eqProducerSurplus: number;
  // Polygons in (q, p) graph coordinates for rendering
  csPoly: Point2D[];
  psPoly: Point2D[];
  dwlPoly: Point2D[];
  // Contextual margin note
  note: MarginNote;
}

export interface DiscoveryFlags {
  nonBindingTested: boolean;
  bindingCeiling: boolean;
  bindingFloor: boolean;
  panicShockSqueeze: boolean;
  elasticityExplored: boolean;
}

export interface LabState {
  screen: ScreenState;
  scenarioId: string;
  mode: PolicyMode;
  ceilingPrice: number; // normalized 0..100
  floorPrice: number; // normalized 0..100
  demandSlope: number; // b_d in [0.3, 2.5]
  supplySlope: number; // b_s in [0.3, 2.5]
  shockTarget: number; // 0 or 1
  shockLevel: number; // smoothly interpolated 0..1
  time: number;
  paused: boolean;
  muted: boolean;
  draggingBar: 'ceiling' | 'floor' | null;
  hoveredBar: 'ceiling' | 'floor' | null;
  discoveries: DiscoveryFlags;
  score: number;
  lastToast: string;
  toastTimer: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    player: {
      scenarioId: string;
      mode: PolicyMode;
      ceilingPrice: number;
      floorPrice: number;
      shockActive: boolean;
      status: BindingStatus;
      shortage: number;
      surplus: number;
      deadweightLoss: number;
    };
    metrics: MarketMetrics;
    discoveries: DiscoveryFlags;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setPolicy(opts: {
    scenarioId?: string;
    mode?: PolicyMode;
    ceilingPrice?: number;
    floorPrice?: number;
    shock?: boolean;
    demandSlope?: number;
    supplySlope?: number;
  }): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

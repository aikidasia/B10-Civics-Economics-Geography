export type ScreenState = 'title' | 'playing' | 'gameover';

export type PointClassification = 'efficient' | 'inefficient' | 'unattainable';

export interface TechUpgrade {
  id: 'hydroponics' | 'composite_hulls' | 'solar_microgrid' | 'luxury_pavilions';
  name: string;
  cost: number;
  effectText: string;
  foodMult: number;
  boatMult: number;
  unlocksLuxury?: boolean;
  owned: boolean;
}

export interface DemandGoal {
  id: string;
  title: string;
  description: string;
  minBoats: number;
  minFood: number;
  foodValueMult: number;
  boatValueMult: number;
  timeRemaining: number;
}

export interface IslandEventChoice {
  label: string;
  detail: string;
  effectId: string;
}

export interface IslandEvent {
  id: string;
  tag: string;
  title: string;
  description: string;
  choices: IslandEventChoice[];
}

export interface UnattainableProbe {
  boats: number;
  food: number;
  timer: number;
}

export interface EconomySnapshot {
  screen: ScreenState;
  score: number;
  researchPoints: number;
  cycle: number;
  cycleProgress: number; // 0..1
  /** Slider allocation 0 (100% Food) to 1 (100% Boats) */
  allocation: number;
  /** Utilization 0.2..1.0 (1.0 = on frontier, < 1.0 = inefficient interior) */
  utilization: number;
  /** Current effective max capacities */
  maxFood: number;
  maxBoats: number;
  /** Previous frontier caps for ghost-curve comparison after tech shifts */
  prevMaxFood: number;
  prevMaxBoats: number;
  /** Active production output */
  food: number;
  boats: number;
  /** Marginal opportunity cost: tons of food given up per +1 boat */
  marginalCostFoodPerBoat: number;
  /** Current point diagnostic */
  classification: PointClassification;
  diagnosticMessage: string;
  /** Temporary unattainable test point pin */
  probe: UnattainableProbe | null;
  /** Whether golden expanded frontier visuals are active */
  goldenFrontier: boolean;
  /** Luxury goods unlocked */
  luxuryUnlocked: boolean;
  luxuryBonusPerCycle: number;
  /** Temporary shock multiplier (e.g. Tropical Squall inward shift) */
  shockMult: number;
  shockTimer: number;
  /** Tech upgrades */
  techs: TechUpgrade[];
  /** Current demand goal */
  demand: DemandGoal;
  demandMet: boolean;
  /** Active random event modal */
  activeEvent: IslandEvent | null;
  /** Tier name */
  tierName: string;
  /** Victory reached flag */
  victoryShown: boolean;
  /** Lives (for standard playtest contract compatibility) */
  lives: number;
  player: {
    allocation: number;
    utilization: number;
    food: number;
    boats: number;
  };
}

export interface GameHandle {
  state: EconomySnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  setAllocation(u: number, utilization?: number): void;
  inspectPoint(boats: number, food: number): PointClassification;
  buyTech(id: TechUpgrade['id']): boolean;
  triggerEventNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

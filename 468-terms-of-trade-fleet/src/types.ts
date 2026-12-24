export type GoodType = 'chips' | 'rice';
export type NationId = 'aurelia' | 'borealis';
export type TradePhase = 'specialize' | 'negotiate' | 'sailing' | 'results';
export type ExportVolume = 'conservative' | 'balanced' | 'full';
export type ScreenState = 'title' | 'playing' | 'gameover';

export interface NationCapacity {
  id: NationId;
  name: string;
  maxChips: number;
  maxRice: number;
  /** Opportunity cost of 1 Microchip in terms of Rice (maxRice / maxChips). */
  ocChipInRice: number;
  /** Opportunity cost of 1 Rice in terms of Microchips (maxChips / maxRice). */
  ocRiceInChip: number;
  /** Multiple-choice options for 1 Chip = ? Rice */
  ocChoices: number[];
}

export interface RoundConfig {
  id: number;
  name: string;
  briefing: string;
  aurelia: NationCapacity;
  borealis: NationCapacity;
  /** Correct comparative advantage assignment */
  correctSpec: Record<NationId, GoodType>;
  /** Slider bounds for Terms of Trade (Rice per 1 Chip) */
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
  sliderInitial: number;
}

export interface Point2D {
  chips: number;
  rice: number;
}

export interface NationTradeOutcome {
  autarky: Point2D;
  specialized: Point2D;
  postTrade: Point2D;
  gainChips: number;
  gainRice: number;
  wealthGain: number;
  exportGood: GoodType;
  exportQty: number;
  importGood: GoodType;
  importQty: number;
  beyondPPF: boolean;
}

export interface TradeEvaluation {
  accepted: boolean;
  rejectingNation?: NationId;
  reason: string;
  totRicePerChip: number;
  minValidToT: number;
  maxValidToT: number;
  aurelia: NationTradeOutcome;
  borealis: NationTradeOutcome;
  totalWealthGain: number;
  chipsPriceMult: number;
  ricePriceMult: number;
}

export interface MarketSaturation {
  chips: number; // 0..100
  rice: number;  // 0..100
}

export interface GameStateSnapshot {
  screen: ScreenState;
  phase: TradePhase;
  roundIndex: number;
  totalRounds: number;
  score: number;
  lives: number;
  wealth: number;
  firstTrySolves: number;
  totalBonusChips: number;
  totalBonusRice: number;
  saturation: MarketSaturation;
  player: {
    selectedOC: Record<NationId, number | null>;
    selectedSpec: Record<NationId, GoodType | null>;
    totRatio: number;
    volume: ExportVolume;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

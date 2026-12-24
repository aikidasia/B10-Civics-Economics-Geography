export type NationId = 'AUR' | 'VRD' | 'SOL';
export type CargoType = 'ELECTRONICS' | 'AGRICULTURAL';
export type InvoiceDirection = 'EXPORT' | 'IMPORT';
export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export interface NationConfig {
  id: NationId;
  name: string;
  currencyName: string;
  baseRate: number; // Foreign currency per 1 HBD
  colorHex: string;
  colorInt: number;
  volatility: number;
  retaliationRate: number;
  shipTexture: string;
  specialty: string;
}

export interface NationState {
  id: NationId;
  name: string;
  rate: number; // Current FC per 1 HBD
  baseRate: number;
  prevRate: number;
  history: number[]; // Sparkline points
  ourTariff: number; // 0, 15, or 30 (%)
  retaliatoryTariff: number; // 0, 15, or 30 (%)
  retaliationMeter: number; // 0..100
  restrictionTimer: number; // >0 when matching restriction is active
  restrictionCooldown: number; // >0 cooldown seconds
  concessionsWon: number;
  crashFlashTimer: number;
}

export interface Invoice {
  id: number;
  nationId: NationId;
  direction: InvoiceDirection;
  cargo: CargoType;
  foreignAmount: number; // Invoice face value in partner FC
  baseHbdValue: number; // Nominal HBD value at baseRate
  timeLeft: number;
  maxTime: number;
}

export interface InvoiceValuation {
  netHbd: number; // Profit/impact on treasury
  volumeHbd: number; // Trade volume contribution
  accountDelta: number; // + for export, - for import
  fxDeltaPct: number; // % impact from HBD appreciation/depreciation
  tariffDeltaPct: number; // % impact from tariffs
  cpiDelta: number; // Immediate CPI nudge
}

export interface MarketEvent {
  id: number;
  text: string;
  kind: 'info' | 'crash' | 'good';
  nationId?: NationId;
  timeLeft: number;
}

export interface ShiftSummary {
  shiftNumber: number;
  won: boolean;
  reason: string;
  rank: 'S' | 'A' | 'B' | 'C' | 'F';
  score: number;
  volume: number;
  targetVolume: number;
  currentAccount: number;
  cpi: number;
  peakCpi: number;
  concessionsWon: number;
  routedCount: number;
  takeaway: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  shift: number;
  timeLeft: number;
  score: number;
  lives: number;
  volume: number;
  targetVolume: number;
  currentAccount: number;
  cpi: number;
  peakCpi: number;
  concessionsWon: number;
  routedCount: number;
  player: {
    activeNation: NationId;
    treasury: number;
    cpi: number;
  };
  nations: Record<NationId, NationState>;
  invoices: Invoice[];
  banner: MarketEvent | null;
  summary: ShiftSummary | null;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftNum?: number): void;
  routeInvoice(invoiceId: number): boolean;
  adjustTariff(nationId: NationId, delta: number): void;
  launchRestriction(nationId: NationId): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

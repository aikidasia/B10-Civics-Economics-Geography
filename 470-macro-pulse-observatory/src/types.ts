export type GdpCategory = 'C' | 'I' | 'G' | 'NX' | 'EXCLUDED';

export type UnemploymentType = 'frictional' | 'structural' | 'cyclical';

export type CyclePhase = 'expansion' | 'peak' | 'contraction' | 'trough';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export type QuarterStage = 'sort' | 'deflate' | 'diagnose' | 'summary';

export interface AnomalyCheck {
  type: 'decimal_corrupt' | 'supply_shock';
  title: string;
  description: string;
  displayedAmount: number;
  correctedAmount: number;
  fixLabel: string;
  keepLabel: string;
  cpiDelta?: number;
  resolved: boolean;
  resolvedCorrectly?: boolean;
}

export interface ReceiptItem {
  id: string;
  code: string;
  description: string;
  amount: number; // in $B (can be negative for imports)
  category: GdpCategory;
  reason: string;
  suspiciousKeyword?: string;
  autoFlaggedExcluded?: boolean;
  anomaly?: AnomalyCheck;
}

export interface UnemploymentScenario {
  id: string;
  dispatch: string;
  type: UnemploymentType;
  explanation: string;
}

export interface QuarterHistoryPoint {
  label: string;
  realGdp: number;
  nominalGdp: number;
  cpi: number;
  phase: CyclePhase;
}

export interface QuarterData {
  index: number; // 1-based quarter number
  label: string; // e.g., "Q1 2026"
  receipts: ReceiptItem[];
  nominalGdp: number;
  cpi: number;
  realGdp: number;
  potentialGdp: number;
  phase: CyclePhase;
  phaseExplanation: string;
  macroWire: string;
  unemployment: UnemploymentScenario;
  deflatorChoices: number[];
}

export interface LedgerAssists {
  autoScanner: boolean; // Streak >= 1: highlights excluded keywords
  doubleCountShield: boolean; // Streak >= 2: auto-flags 1 excluded receipt
  cpiCalibrator: boolean; // Streak >= 3: narrows CPI slider & shows target zone
}

export interface AuditLogEntry {
  text: string;
  ok: boolean;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  quartersCertified: number;
}

export interface PublicGameState {
  screen: ScreenMode;
  stage: QuarterStage;
  quarterIndex: number;
  quarterLabel: string;
  score: number;
  lives: number;
  streak: number;
  accuracyPct: number;
  receiptsRemaining: number;
  nominalGdp: number;
  realGdp: number;
  player: {
    assistsUnlocked: number;
    quartersCertified: number;
  };
}

export interface GameHandle {
  state: PublicGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAudit(): void;
  sortCurrentReceipt(category: GdpCategory): void;
  resolveAnomaly(fix: boolean): void;
  lockRealGdp(value?: number): void;
  selectDiagnosis(unemployment: UnemploymentType, phase: CyclePhase): void;
  submitQuarterReport(): void;
  nextQuarter(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

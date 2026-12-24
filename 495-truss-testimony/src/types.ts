export type ScreenState = 'title' | 'playing' | 'retrofitting' | 'victory' | 'gameover';
export type InquiryStage = 1 | 2 | 3;
export type AxialForceType = 'tension' | 'compression';

export interface TrussNode {
  id: string;
  /** Normalized X along bridge span [0..1] */
  nx: number;
  /** Normalized Y relative to deck (0 = deck level, -1 = top chord) */
  ny: number;
  isSupport?: boolean;
}

export interface TrussMember {
  id: string;
  from: string;
  to: string;
  kind: 'top-chord' | 'bottom-chord' | 'vertical' | 'diagonal';
  /** Links to one of the 4 investigated diagonal struts if applicable */
  strutId?: string;
}

export interface StrutData {
  id: string;
  code: string;
  name: string;
  jointLabel: string;
  fromNode: string;
  toNode: string;
  /** Angle in degrees from horizontal */
  angleDeg: number;
  /** Applied axial force magnitude in kN */
  loadKN: number;
  /** Exact horizontal component F*cos(theta) */
  targetFx: number;
  /** Exact vertical component F*sin(theta) */
  targetFy: number;
  /** True structural stress type */
  axialType: AxialForceType;
  /** Stage 2: nominal steel yield strength before corrosion (kN) */
  nominalYieldKN: number;
  /** Stage 2: actual degraded yield strength (kN) */
  actualYieldKN: number;
  /** Stage 2: peak axial load under 48T+ freight convoy (kN) */
  peakFreightLoadKN: number;
  /** Stage 2: true safety factor = actualYieldKN / peakFreightLoadKN */
  trueSafetyFactor: number;
  /** Stage 2: whether SF < 1.50 (critical failure risk) */
  isCritical: boolean;
  /** Deferred maintenance dossier clues */
  yearsDeferred: number;
  corrosionNote: string;
  lastInspectionYear: number;
  // Runtime mutable state
  vectorSolved: boolean;
  playerFx: number;
  playerFy: number;
  scanned: boolean;
  verified: boolean;
  playerFlaggedCritical: boolean | null;
  retrofitted: boolean;
}

export interface FreightTruckSpec {
  id: string;
  name: string;
  tonnage: number;
  loadMultiplier: number;
  cost: number;
  description: string;
}

export interface HearingChoice {
  id: string;
  label: string;
  detail: string;
  isCorrect: boolean;
  feedback: string;
}

export interface HearingQuestion {
  id: string;
  speaker: string;
  role: string;
  prompt: string;
  evidenceHint: string;
  choices: HearingChoice[];
}

export interface GameStateSnapshot {
  screen: ScreenState;
  stage: InquiryStage;
  score: number;
  auditPoints: number;
  maxAuditPoints: number;
  budget: number;
  budgetCutTriggered: boolean;
  safetyFactor: number;
  selectedStrutId: string;
  showHeatmap: boolean;
  showVectors: boolean;
  hearingIndex: number;
  hearingPassedCount: number;
  activeTruckId: string | null;
  truckProgress: number;
  retrofitProgress: number;
  lives: number;
  player: {
    x: number;
    y: number;
    selectedStrut: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startInvestigation(): void;
  selectStrut(id: string): void;
  setStageForTest?(stage: InquiryStage): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

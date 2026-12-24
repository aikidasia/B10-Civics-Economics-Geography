export type GameScreen = 'title' | 'playing' | 'gameover';

export type VerdictType = 'authentic' | 'forgery';
export type ForgeryReason = 'date_mismatch' | 'synthetic_pigment';
export type WorkstationTab = 'spectrometer' | 'math' | 'pigment';

export interface DynastyInfo {
  id: string;
  name: string;
  startYear: number; // negative = BCE, positive = CE
  endYear: number;
  color: string;
  region: string;
}

export interface PigmentProfile {
  name: string;
  formula: string;
  eraNote: string;
  isSynthetic: boolean;
  firstUsedYear: number; // negative = BCE, positive = CE
  swatchHex: string;
  spectralPeaksNm: number[]; // e.g. [450, 610]
  microDescription: string;
}

export interface MathStepChoice {
  label: string;
  value: number;
  isCorrect: boolean;
  hint: string;
}

export interface ArtifactCase {
  id: string;
  catalogNo: string;
  title: string;
  spriteKey: string;
  spritePath: string;
  material: string;
  claimedDynastyId: string;
  claimedOrigin: string;
  provenanceNote: string;
  /** True remaining Carbon-14 percentage (e.g. 79.5 means 79.5%) */
  c14Percent: number;
  /** Target precision slider value (15..88) where the sample waveform locks */
  targetSliderValue: number;
  /** Sample waveform frequency & phase for oscilloscope visual variety */
  waveFreq: number;
  wavePhase: number;
  pigment: PigmentProfile;
  verdict: VerdictType;
  forgeryReason: ForgeryReason | null;
  curatorNote: string;
}

export interface ArtifactProgress {
  spectrometerLocked: boolean;
  sliderValue: number;
  mathStep: number; // 0..4 (4 = solved)
  mathMistakes: number;
  pigmentScanned: boolean;
  computedAgeBP: number | null;
  computedCalendarYear: number | null;
  submittedVerdict: VerdictType | null;
  submittedReason: ForgeryReason | null;
  isCorrect: boolean | null;
}

export interface AuditRecord {
  artifactId: string;
  title: string;
  claimedDynasty: string;
  expectedVerdict: VerdictType;
  expectedReason: ForgeryReason | null;
  playerVerdict: VerdictType;
  playerReason: ForgeryReason | null;
  correct: boolean;
  prestigeDelta: number;
}

export interface GameHandleState {
  screen: GameScreen;
  score: number;
  prestige: number;
  prestigeRank: string;
  lives: number;
  timeRemaining: number;
  artifactIndex: number;
  totalArtifacts: number;
  currentArtifactId: string | null;
  activeTab: WorkstationTab;
  spectrometerLocked: boolean;
  mathStep: number;
  pigmentScanned: boolean;
  correctCount: number;
  completedCount: number;
  player: {
    rank: string;
    prestige: number;
    magnifierActive: boolean;
  };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAudit(): void;
  setSlider(val: number): void;
  scanPigment(): void;
  submitVerdict(verdict: VerdictType, reason?: ForgeryReason): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

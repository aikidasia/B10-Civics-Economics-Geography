export type GameMode = 'standard' | 'rush';
export type ScreenState = 'title' | 'playing' | 'gameover';
export type VerdictChoice = 'strike_down' | 'uphold';
export type RationaleRole = 'majority' | 'dissent';

export interface ConstitutionalClause {
  id: string;
  shortTitle: string;
  citation: string;
  excerpt: string;
  principle: string;
}

export interface PrecedentCase {
  id: string;
  name: string;
  year: number;
  bookStyle: 'red' | 'navy';
  clauseHint: string;
  holding: string;
  statusNote: string;
  isOverturned?: boolean;
  overturnedBy?: string;
}

export interface RationaleOption {
  id: string;
  role: RationaleRole;
  label: string;
  text: string;
}

export interface DocketCase {
  id: string;
  docketNumber: string;
  title: string;
  statuteName: string;
  summary: string;
  lowerCourtRuling: string;
  expectedVerdict: VerdictChoice;
  expectedClauseId: string;
  expectedPrecedentIds: string[];
  requiresSupremacyAnchor: boolean;
  rationales: [RationaleOption, RationaleOption];
  verificationPassNote: string;
  hint: string;
}

export interface DraftState {
  clauseId: string | null;
  precedentIds: string[];
  verdict: VerdictChoice | null;
  rationaleId: string | null;
}

export interface VerificationResult {
  passed: boolean;
  stampText: string;
  stampSubtext: string;
  headline: string;
  explanation: string;
  errorType?: 'overturned' | 'supremacy' | 'clause' | 'precedent' | 'verdict' | 'rationale';
  pointsAwarded: number;
}

export interface CaseRecord {
  caseId: string;
  title: string;
  attempts: number;
  passedFirstTry: boolean;
  points: number;
}

export interface SaveData {
  schemaVersion: number;
  bestScoreStandard: number;
  bestScoreRush: number;
  bestAccuracy: number;
  docketsCompleted: number;
  muted: boolean;
}

export interface LinkConnection {
  fromEl: HTMLElement;
  toEl: HTMLElement;
  kind: 'clause' | 'precedent';
  isOverturned?: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    mode: GameMode;
    score: number;
    lives: number;
    caseIndex: number;
    totalCases: number;
    accuracy: number;
    timeRemaining: number;
    draft: DraftState;
    lastResult: VerificationResult | null;
    player: {
      rank: string;
      verifiedCount: number;
      streak: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectMode(mode: GameMode): void;
  startGame(mode?: GameMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

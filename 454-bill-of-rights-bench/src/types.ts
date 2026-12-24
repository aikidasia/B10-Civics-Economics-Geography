export type AmendmentId = '1st' | '4th' | '5th' | '6th' | '8th';

export type RulingSide = 'liberty' | 'government';

export type SpecialEventType = 'suppress' | 'contempt' | 'decorum' | 'fifth_privilege';

export type StampType = 'AFFIRMED' | 'OVERTURNED' | 'SUPPRESSED' | 'CONTEMPT';

export type GameScreen = 'title' | 'playing' | 'hearing' | 'gameover';

export type BenchStep = 'evidence' | 'amendment' | 'ruling' | 'feedback';

export interface AmendmentCard {
  id: AmendmentId;
  numeral: string;
  label: string;
  shortTitle: string;
  summary: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  tag: string;
  detail: string;
  /** Negative tips scale toward Individual Liberty; positive tips toward Government Interest. */
  scaleShift: number;
}

export interface LegalTestOption {
  id: string;
  name: string;
  description: string;
}

export interface SpecialEventChoice {
  id: string;
  label: string;
  isProper: boolean;
  stamp?: StampType;
  feedback: string;
  reputationDelta: number;
  scaleShift: number;
}

export interface SpecialCourtroomEvent {
  type: SpecialEventType;
  title: string;
  prompt: string;
  choices: SpecialEventChoice[];
}

export interface CaseData {
  id: string;
  docketNumber: string;
  title: string;
  category: string;
  summary: string;
  evidence: EvidenceItem[];
  specialEvent?: SpecialCourtroomEvent;
  correctAmendment: AmendmentId;
  legalTests: LegalTestOption[];
  correctTestId: string;
  libertyRulingLabel: string;
  libertyRulingSub: string;
  governmentRulingLabel: string;
  governmentRulingSub: string;
  correctRuling: RulingSide;
  appellateExplanation: string;
}

export interface ReviewQuestion {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface CaseOutcome {
  caseId: string;
  caseTitle: string;
  affirmed: boolean;
  amendmentCorrect: boolean;
  testCorrect: boolean;
  rulingCorrect: boolean;
  specialActionProper: boolean | null;
  reputationDelta: number;
  explanation: string;
}

export interface SavedLifetimeRecord {
  bestReputation: number;
  bestAffirmancePct: number;
  termsCompleted: number;
  totalAffirmed: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  step: BenchStep;
  caseIndex: number;
  totalCases: number;
  score: number;
  reputation: number;
  lives: number;
  affirmedCount: number;
  overturnedCount: number;
  consecutiveReversals: number;
  specialActionsProper: number;
  scaleBalance: number; // -1 (Individual Liberty) to +1 (Government Interest)
  inspectedEvidenceIds: string[];
  specialEventResolved: boolean;
  specialEventResultText: string | null;
  specialEventWasProper: boolean | null;
  selectedAmendment: AmendmentId | null;
  selectedTestId: string | null;
  selectedRuling: RulingSide | null;
  lastOutcome: CaseOutcome | null;
  hearingIndex: number;
  hearingCorrect: number;
  hearingTotal: number;
  hearingFeedback: string | null;
  removedFromBench: boolean;
  muted: boolean;
  player: {
    rank: string;
    reputation: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewTerm(): void;
  inspectEvidence(evidenceId: string): void;
  resolveSpecialEvent(choiceId: string): void;
  selectAmendment(id: AmendmentId): void;
  selectLegalTest(testId: string): void;
  selectRuling(side: RulingSide): void;
  submitRuling(): void;
  nextCase(): void;
  answerHearing(optionId: string): void;
  toggleMute(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

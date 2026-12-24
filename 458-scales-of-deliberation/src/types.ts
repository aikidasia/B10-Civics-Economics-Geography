export type CourtType = 'criminal' | 'civil';

export type BurdenStandard = 'beyond_reasonable_doubt' | 'preponderance';

export type VerdictChoice =
  | 'guilty'
  | 'not_guilty'
  | 'liable'
  | 'not_liable'
  | 'hung_jury';

export type ExhibitPlacement = 'table' | 'prosecution' | 'defense' | 'rejected';

export type ExhibitSide = 'prosecution' | 'defense' | 'inadmissible';

export interface ExhibitData {
  id: string;
  label: string;
  title: string;
  source: string;
  summary: string;
  side: ExhibitSide;
  /** Weight added to proof percentage (positive for prosecution/plaintiff, negative for defense, 0 if inadmissible). */
  weight: number;
  /** If true, this exhibit is inadmissible hearsay or illegally obtained and should be rejected. */
  inadmissible: boolean;
  /** Short judicial explanation shown if player weighs an inadmissible exhibit or rejects a valid one. */
  rulingNote: string;
}

export interface JurorData {
  id: string;
  name: string;
  role: string;
  /** Frame index in juror_portraits_4x2.png (valid indices: 0, 1, 2, 4, 5, 6). */
  portraitFrame: number;
  /** Initial lean before evidence is weighed: 'affirm' (Guilty/Liable), 'acquit' (Not Guilty/Not Liable), or 'undecided'. */
  initialLean: 'affirm' | 'acquit' | 'undecided';
  /** If set, this stubborn juror requires this specific exhibit to be weighed before voting 'affirm'. */
  keyExhibitId?: string;
  /** Proof threshold required for this juror to vote 'affirm' once keyExhibitId (if any) is weighed. */
  affirmThreshold: number;
  concernQuote: string;
  convincedQuote: string;
  skepticalQuote: string;
}

export interface CaseData {
  id: string;
  caseNumber: string;
  title: string;
  charge: string;
  courtType: CourtType;
  requiredStandard: BurdenStandard;
  /** Minimum proof % required to convict / find liable (90 for criminal, 51 for civil). */
  thresholdPercent: number;
  /** Starting neutral proof baseline on the scale before exhibits are weighed. */
  baselineProof: number;
  /** Expected correct verdict when valid evidence is properly filtered and weighed. */
  correctVerdict: VerdictChoice;
  /** Brief factual overview for the Case Brief modal. */
  summary: string;
  /** Educational civics takeaway displayed after ruling. */
  civicsLesson: string;
  exhibits: ExhibitData[];
  jurors: JurorData[];
}

export interface CaseResult {
  caseId: string;
  caseTitle: string;
  courtType: CourtType;
  chosenVerdict: VerdictChoice;
  chosenStandard: BurdenStandard;
  correct: boolean;
  mistrial: boolean;
  reputationDelta: number;
  hearsayCaught: number;
  hearsayTotal: number;
  finalProof: number;
}

export interface PersistentRecord {
  bestReputation: number;
  sessionsCompleted: number;
  perfectCases: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  caseIndex: number;
  totalCases: number;
  courtType: CourtType;
  proofPercent: number;
  thresholdPercent: number;
  jurorsAffirming: number;
  reputation: number;
  selectedExhibitId: string | null;
  player: {
    reputation: number;
    casesCleared: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

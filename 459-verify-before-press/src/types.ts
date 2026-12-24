export type Verdict =
  | 'Verified'
  | 'Misleading Context'
  | 'Opinion'
  | 'Uncorroborated';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export type LateralTabId = 'primary' | 'funding' | 'corroboration';

export type BadgeTone = 'verified' | 'caution' | 'danger' | 'neutral';

export interface LateralSource {
  id: LateralTabId;
  tabLabel: string;
  sourceName: string;
  badgeText: string;
  badgeTone: BadgeTone;
  summary: string;
  keyQuote: string;
  trustRating: string;
}

export interface BarDatum {
  label: string;
  value: number;
}

export interface BarChartExhibit {
  kind: 'bar-chart';
  title: string;
  unit: string;
  /** Y-axis minimum shown before Redline is toggled */
  shownMin: number;
  shownMax: number;
  /** True honest Y-axis minimum (0) shown when Redline is active */
  trueMin: number;
  trueMax: number;
  isMisleading: boolean;
  data: BarDatum[];
  redlineCallout: string;
  redlineDetail: string;
}

export interface LinePoint {
  label: string;
  value: number;
  inCherryPickedWindow?: boolean;
}

export interface LineChartExhibit {
  kind: 'line-chart';
  title: string;
  unit: string;
  shownMin: number;
  shownMax: number;
  fullMin: number;
  fullMax: number;
  isMisleading: boolean;
  points: LinePoint[];
  baselineValue?: number;
  baselineLabel?: string;
  redlineCallout: string;
  redlineDetail: string;
}

export interface TimelineNode {
  date: string;
  title: string;
  sourceTag: string;
  status: 'verified' | 'unverified' | 'altered';
  redlineNote: string;
}

export interface TimelineExhibit {
  kind: 'timeline';
  title: string;
  isMisleading: boolean;
  nodes: TimelineNode[];
  redlineCallout: string;
  redlineDetail: string;
}

export interface ToneSegment {
  text: string;
  kind: 'normal' | 'loaded' | 'fact';
}

export interface ToneExhibit {
  kind: 'tone-analysis';
  title: string;
  croppedHeader: string;
  segments: ToneSegment[];
  redlineCallout: string;
  redlineDetail: string;
}

export type CaseExhibit =
  | BarChartExhibit
  | LineChartExhibit
  | TimelineExhibit
  | ToneExhibit;

export interface FactCheckCase {
  id: string;
  caseCode: string;
  categoryLabel: string;
  headline: string;
  outlet: string;
  outletBadge: string;
  outletTone: BadgeTone;
  excerpt: string;
  deadlineSeconds: number;
  exhibit: CaseExhibit;
  sources: [LateralSource, LateralSource, LateralSource];
  correctVerdict: Verdict;
  feedbackTitle: string;
  feedbackExplanation: string;
  mediaLiteracyTakeaway: string;
}

export interface CaseResult {
  caseId: string;
  caseCode: string;
  headline: string;
  chosenVerdict: Verdict | 'Timed Out';
  correctVerdict: Verdict;
  isCorrect: boolean;
  pointsEarned: number;
  credibilityDelta: number;
  tabsInspected: number;
  usedRedline: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  highScore: number;
  credibility: number;
  lives: number;
  caseIndex: number;
  totalCases: number;
  timeRemaining: number;
  activeTab: LateralTabId;
  redlineActive: boolean;
  selectedVerdict: Verdict | null;
  lockdownRemaining: number;
  awaitingNextCase: boolean;
  muted: boolean;
  player: {
    correctCount: number;
    casesCompleted: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

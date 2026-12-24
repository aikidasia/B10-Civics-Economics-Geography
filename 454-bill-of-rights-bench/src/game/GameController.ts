import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASES, REVIEW_QUESTIONS } from '../data/cases';
import { bus } from '../events';
import type { CourtroomAudio } from '../audio';
import type {
  AmendmentId,
  BenchStep,
  CaseData,
  CaseOutcome,
  GameStateSnapshot,
  ReviewQuestion,
  RulingSide,
  SavedLifetimeRecord,
} from '../types';

const DEFAULT_RECORD: SavedLifetimeRecord = {
  bestReputation: 0,
  bestAffirmancePct: 0,
  termsCompleted: 0,
  totalAffirmed: 0,
};

const STORAGE_KEY_RECORD = 'bor_bench_lifetime_record';

export class GameController {
  private state: GameStateSnapshot;
  private audio: CourtroomAudio;
  private lifetimeRecord: SavedLifetimeRecord = { ...DEFAULT_RECORD };
  private outcomes: CaseOutcome[] = [];
  private hearingQueue: ReviewQuestion[] = [];
  private paused = false;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor(audio: CourtroomAudio) {
    this.audio = audio;
    this.state = this.createInitialState('title');
  }

  private createInitialState(screen: GameStateSnapshot['screen']): GameStateSnapshot {
    const rep = 75;
    return {
      screen,
      step: 'evidence',
      caseIndex: 0,
      totalCases: CASES.length,
      score: 0,
      reputation: rep,
      lives: 3,
      affirmedCount: 0,
      overturnedCount: 0,
      consecutiveReversals: 0,
      specialActionsProper: 0,
      scaleBalance: 0,
      inspectedEvidenceIds: [],
      specialEventResolved: false,
      specialEventResultText: null,
      specialEventWasProper: null,
      selectedAmendment: null,
      selectedTestId: null,
      selectedRuling: null,
      lastOutcome: null,
      hearingIndex: 0,
      hearingCorrect: 0,
      hearingTotal: 3,
      hearingFeedback: null,
      removedFromBench: false,
      muted: this.audio.isMuted(),
      player: {
        rank: this.computeRank(rep, 100, false),
        reputation: rep,
      },
    };
  }

  public async initStorage(): Promise<void> {
    try {
      const raw = await loadState<Partial<SavedLifetimeRecord>>(STORAGE_KEY_RECORD, DEFAULT_RECORD);
      this.lifetimeRecord = {
        bestReputation: Number.isFinite(raw?.bestReputation) ? Number(raw.bestReputation) : 0,
        bestAffirmancePct: Number.isFinite(raw?.bestAffirmancePct) ? Number(raw.bestAffirmancePct) : 0,
        termsCompleted: Number.isFinite(raw?.termsCompleted) ? Number(raw.termsCompleted) : 0,
        totalAffirmed: Number.isFinite(raw?.totalAffirmed) ? Number(raw.totalAffirmed) : 0,
      };
    } catch {
      this.lifetimeRecord = { ...DEFAULT_RECORD };
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({ [STORAGE_KEY_RECORD]: this.lifetimeRecord }),
      { intervalMs: 15000 }
    );
    this.emitState();
  }

  public getState(): GameStateSnapshot {
    return {
      ...this.state,
      inspectedEvidenceIds: [...this.state.inspectedEvidenceIds],
      player: { ...this.state.player },
    };
  }

  public getLifetimeRecord(): SavedLifetimeRecord {
    return { ...this.lifetimeRecord };
  }

  public getCurrentCase(): CaseData {
    return CASES[Math.min(this.state.caseIndex, CASES.length - 1)];
  }

  public getCurrentHearingQuestion(): ReviewQuestion | null {
    if (this.state.screen !== 'hearing') return null;
    return this.hearingQueue[this.state.hearingIndex] ?? null;
  }

  public getOutcomes(): CaseOutcome[] {
    return [...this.outcomes];
  }

  public startNewTerm(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('gavel', 0.85);
    this.outcomes = [];
    this.hearingQueue = [];
    this.state = this.createInitialState('playing');
    this.state.muted = this.audio.isMuted();
    bus.emit('bench:gavel-strike', 0.9);
    bus.emit('bench:scale-tilt', 0);
    this.emitState();
  }

  public setStep(step: BenchStep): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    this.audio.play('parchment', 0.65);
    this.state.step = step;
    this.emitState();
  }

  public inspectEvidence(evidenceId: string): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    const currentCase = this.getCurrentCase();
    const item = currentCase.evidence.find((e) => e.id === evidenceId);
    if (!item) return;

    this.audio.unlockAndStartBgm();
    if (!this.state.inspectedEvidenceIds.includes(evidenceId)) {
      this.state.inspectedEvidenceIds.push(evidenceId);
      this.state.scaleBalance = this.clampBalance(this.state.scaleBalance + item.scaleShift);
      this.audio.play('parchment', 0.72);
      this.audio.play('scale_chime', 0.52);
      bus.emit('bench:scale-tilt', this.state.scaleBalance);

      // Trigger subtle courtroom murmur when a case has a special event and player inspects 2nd exhibit
      if (currentCase.specialEvent && this.state.inspectedEvidenceIds.length === 2) {
        this.audio.play('murmur', 0.55);
        bus.emit('bench:murmur');
      }
    } else {
      this.audio.play('click', 0.4);
    }
    this.emitState();
  }

  public resolveSpecialEvent(choiceId: string): void {
    if (this.state.screen !== 'playing' || this.state.specialEventResolved) return;
    const currentCase = this.getCurrentCase();
    const evt = currentCase.specialEvent;
    if (!evt) return;

    const choice = evt.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    this.state.specialEventResolved = true;
    this.state.specialEventResultText = choice.feedback;
    this.state.specialEventWasProper = choice.isProper;
    this.state.reputation = this.clampRep(this.state.reputation + choice.reputationDelta);
    this.state.scaleBalance = this.clampBalance(this.state.scaleBalance + choice.scaleShift);

    if (choice.isProper) {
      this.state.specialActionsProper += 1;
      this.state.score += 50;
      this.audio.play('gavel', 0.85);
      bus.emit('bench:gavel-strike', 1.0);
    } else {
      this.audio.play('overturn', 0.65);
    }

    if (choice.stamp) {
      this.audio.play('stamp', 0.85);
      bus.emit('bench:stamp', choice.stamp);
    }
    bus.emit('bench:scale-tilt', this.state.scaleBalance);
    this.syncPlayerSummary();
    this.emitState();
  }

  public selectAmendment(id: AmendmentId): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    this.state.selectedAmendment = id;
    this.audio.play('parchment', 0.7);
    this.emitState();
  }

  public selectLegalTest(testId: string): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    this.state.selectedTestId = testId;
    this.audio.play('click', 0.6);
    this.emitState();
  }

  public selectRuling(side: RulingSide): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    this.state.selectedRuling = side;
    const shift = side === 'liberty' ? -0.35 : 0.35;
    this.state.scaleBalance = this.clampBalance(this.state.scaleBalance * 0.5 + shift);
    this.audio.play('scale_chime', 0.65);
    bus.emit('bench:scale-tilt', this.state.scaleBalance);
    this.emitState();
  }

  public submitRuling(): void {
    if (this.state.screen !== 'playing' || this.state.step === 'feedback') return;
    if (!this.state.selectedAmendment || !this.state.selectedTestId || !this.state.selectedRuling) {
      return;
    }

    const currentCase = this.getCurrentCase();
    const amendmentCorrect = this.state.selectedAmendment === currentCase.correctAmendment;
    const testCorrect = this.state.selectedTestId === currentCase.correctTestId;
    const rulingCorrect = this.state.selectedRuling === currentCase.correctRuling;
    const affirmed = amendmentCorrect && testCorrect && rulingCorrect;

    let repDelta = 0;
    if (affirmed) {
      const inspectedAll = this.state.inspectedEvidenceIds.length >= currentCase.evidence.length;
      repDelta = inspectedAll ? 12 : 9;
      this.state.affirmedCount += 1;
      this.state.consecutiveReversals = 0;
      this.state.score += inspectedAll ? 150 : 120;
    } else {
      const partialCredit = (amendmentCorrect ? 1 : 0) + (testCorrect ? 1 : 0) + (rulingCorrect ? 1 : 0);
      repDelta = partialCredit >= 2 ? -16 : -22;
      this.state.overturnedCount += 1;
      this.state.consecutiveReversals += 1;
      this.state.lives = Math.max(0, this.state.lives - 1);
    }

    this.state.reputation = this.clampRep(this.state.reputation + repDelta);
    const outcome: CaseOutcome = {
      caseId: currentCase.id,
      caseTitle: currentCase.title,
      affirmed,
      amendmentCorrect,
      testCorrect,
      rulingCorrect,
      specialActionProper: currentCase.specialEvent ? this.state.specialEventWasProper : null,
      reputationDelta: repDelta,
      explanation: currentCase.appellateExplanation,
    };

    this.outcomes.push(outcome);
    this.state.lastOutcome = outcome;
    this.state.step = 'feedback';

    // Courtroom audiovisual feedback
    this.audio.play('gavel', 0.9);
    this.audio.play('stamp', 0.85);
    bus.emit('bench:gavel-strike', 1.15);
    bus.emit('bench:stamp', affirmed ? 'AFFIRMED' : 'OVERTURNED');

    if (affirmed) {
      this.audio.play('affirm', 0.8);
    } else {
      this.audio.play('overturn', 0.8);
    }

    this.syncPlayerSummary();
    this.emitState();
  }

  public nextCase(): void {
    if (this.state.screen !== 'playing' || this.state.step !== 'feedback') return;
    this.audio.play('parchment', 0.7);

    // Check if Mandatory Judicial Review Hearing is triggered
    const needsHearing =
      (this.state.reputation <= 38 || this.state.consecutiveReversals >= 2) &&
      this.state.caseIndex < CASES.length - 1;

    if (needsHearing) {
      this.startJudicialReviewHearing();
      return;
    }

    if (this.state.caseIndex + 1 >= CASES.length) {
      this.finishTerm(false);
      return;
    }

    this.advanceToCase(this.state.caseIndex + 1);
  }

  private startJudicialReviewHearing(): void {
    this.audio.play('murmur', 0.75);
    this.audio.play('overturn', 0.65);
    bus.emit('bench:murmur');

    // Pick 3 review questions deterministically based on caseIndex
    const offset = this.state.caseIndex % REVIEW_QUESTIONS.length;
    this.hearingQueue = [];
    for (let i = 0; i < 3; i++) {
      this.hearingQueue.push(REVIEW_QUESTIONS[(offset + i) % REVIEW_QUESTIONS.length]);
    }

    this.state.screen = 'hearing';
    this.state.hearingIndex = 0;
    this.state.hearingCorrect = 0;
    this.state.hearingTotal = this.hearingQueue.length;
    this.state.hearingFeedback = null;
    this.emitState();
  }

  public answerHearing(optionId: string): void {
    if (this.state.screen !== 'hearing') return;
    const q = this.getCurrentHearingQuestion();
    if (!q) return;

    const correct = optionId === q.correctOptionId;
    if (correct) {
      this.state.hearingCorrect += 1;
      this.audio.play('affirm', 0.7);
      this.state.hearingFeedback = `Correct: ${q.explanation}`;
    } else {
      this.audio.play('overturn', 0.7);
      this.state.hearingFeedback = `Incorrect: ${q.explanation}`;
    }

    if (this.state.hearingIndex + 1 < this.hearingQueue.length) {
      this.state.hearingIndex += 1;
      this.emitState();
      return;
    }

    // Hearing complete: require at least 2/3 correct to retain bench
    const passed = this.state.hearingCorrect >= 2;
    if (passed) {
      this.state.reputation = this.clampRep(Math.max(55, this.state.reputation + 22));
      this.state.consecutiveReversals = 0;
      this.state.lives = Math.max(1, this.state.lives);
      this.audio.play('gavel', 0.9);
      bus.emit('bench:gavel-strike', 1.0);
      bus.emit('bench:stamp', 'AFFIRMED');
      this.advanceToCase(this.state.caseIndex + 1);
    } else {
      this.finishTerm(true);
    }
  }

  private advanceToCase(nextIndex: number): void {
    this.state.screen = 'playing';
    this.state.caseIndex = nextIndex;
    this.state.step = 'evidence';
    this.state.scaleBalance = 0;
    this.state.inspectedEvidenceIds = [];
    this.state.specialEventResolved = false;
    this.state.specialEventResultText = null;
    this.state.specialEventWasProper = null;
    this.state.selectedAmendment = null;
    this.state.selectedTestId = null;
    this.state.selectedRuling = null;
    this.state.lastOutcome = null;
    this.state.hearingFeedback = null;
    bus.emit('bench:scale-tilt', 0);
    this.syncPlayerSummary();
    this.emitState();
  }

  private finishTerm(removedFromBench: boolean): void {
    this.state.screen = 'gameover';
    this.state.removedFromBench = removedFromBench;
    this.syncPlayerSummary();

    const casesHeard = this.state.affirmedCount + this.state.overturnedCount;
    const pct = casesHeard > 0 ? Math.round((this.state.affirmedCount / casesHeard) * 100) : 0;

    this.lifetimeRecord = {
      bestReputation: Math.max(this.lifetimeRecord.bestReputation, this.state.reputation),
      bestAffirmancePct: Math.max(this.lifetimeRecord.bestAffirmancePct, pct),
      termsCompleted: this.lifetimeRecord.termsCompleted + 1,
      totalAffirmed: this.lifetimeRecord.totalAffirmed + this.state.affirmedCount,
    };

    void saveState(STORAGE_KEY_RECORD, this.lifetimeRecord).catch(() => {});

    if (removedFromBench) {
      this.audio.play('overturn', 0.85);
    } else {
      this.audio.play('affirm', 0.85);
    }
    this.emitState();
  }

  public toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.state.muted = muted;
    this.emitState();
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public sim(_seconds: number): void {
    // Deterministic hook for automated playtesting; animations are frame-driven in BenchScene
    if (this.paused) return;
  }

  public dispose(): void {
    if (this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave();
      this.unsubscribeAutoSave = null;
    }
  }

  private clampRep(val: number): number {
    return Math.max(0, Math.min(100, Math.round(val)));
  }

  private clampBalance(val: number): number {
    return Math.max(-1, Math.min(1, val));
  }

  private computeRank(rep: number, affirmPct: number, removed: boolean): string {
    if (removed) return 'Removed by Appellate Panel';
    if (rep >= 90 && affirmPct >= 85) return 'Chief Constitutional Jurist';
    if (rep >= 75 && affirmPct >= 70) return 'Distinguished Federal Magistrate';
    if (rep >= 55) return 'Circuit Bench Jurist';
    return 'Probationary Magistrate';
  }

  private syncPlayerSummary(): void {
    const heard = this.state.affirmedCount + this.state.overturnedCount;
    const pct = heard > 0 ? Math.round((this.state.affirmedCount / heard) * 100) : 100;
    this.state.player = {
      reputation: this.state.reputation,
      rank: this.computeRank(this.state.reputation, pct, this.state.removedFromBench),
    };
  }

  private emitState(): void {
    bus.emit('state:changed', this.getState());
  }
}

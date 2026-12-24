import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { StudioAudio } from './audio';
import { AnalyticsCanvas } from './canvasBg';
import {
  INITIAL_BUDGET,
  INITIAL_CREDIBILITY,
  MIN_SAMPLE_SIZE,
  ROUNDS,
} from './data';
import {
  computePollSnapshot,
  evaluateEditorialCall,
  maxAffordableSampleSize,
} from './simulation';
import type {
  CallEvaluation,
  CandidateDispute,
  EditorialCall,
  GameHandleState,
  PollSnapshot,
  RoundRecord,
  SavedRecords,
  ScreenMode,
  StratumId,
} from './types';
import { StudioUI, type UIViewState } from './ui';

const DEFAULT_RECORDS: SavedRecords = {
  bestScore: 0,
  bestAccuracyPct: 0,
  gamesCompleted: 0,
};

class StatisticallyTiedGame {
  private audio: StudioAudio;
  private bgCanvas: AnalyticsCanvas;
  private ui: StudioUI;

  private screen: ScreenMode = 'title';
  private roundIndex = 0;
  private credibility = INITIAL_CREDIBILITY;
  private budget = INITIAL_BUDGET;
  private score = 0;
  private sampleSize = 400;
  private weights: Record<StratumId, number> = { urban: 1, suburban: 1, rural: 1 };
  private timeRemaining = ROUNDS[0].deadlineSec;
  private roundElapsed = 0;
  private newsTriggered = false;
  private tutorialDismissed = false;
  private records: RoundRecord[] = [];
  private lastEvaluation: CallEvaluation | null = null;
  private activeDispute: CandidateDispute | null = null;
  private disputeTimeRemaining = 0;
  private disputeResult: { won: boolean; message: string } | null = null;
  private savedRecords: SavedRecords = { ...DEFAULT_RECORDS };

  private paused = false;
  private rafId = 0;
  private lastFrameTime = 0;
  private lastCountdownSec = 11;

  constructor() {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    const root = document.getElementById('app') as HTMLElement;

    this.audio = new StudioAudio();
    this.bgCanvas = new AnalyticsCanvas(canvas);
    this.ui = new StudioUI(root, {
      onStartGame: () => this.startNewRun(),
      onRestartGame: () => this.startNewRun(),
      onSampleSizeChange: (n) => this.setSampleSize(n),
      onWeightChange: (id, val) => this.setWeight(id, val),
      onResetWeights: () => this.resetWeights(),
      onMakeCall: (call) => this.submitCall(call),
      onDisputeChoice: (optId) => this.resolveDispute(optId),
      onNextRound: () => this.advanceAfterModal(),
      onToggleMute: () => this.toggleMute(),
      onDismissTutorial: () => {
        this.audio.playClick();
        this.tutorialDismissed = true;
        this.syncUI();
      },
    });

    this.registerWindowHandle();
    this.bindKeyboard();
    this.hydrateRecords();
    this.syncUI(true);
    this.startLoop();
  }

  private async hydrateRecords(): Promise<void> {
    try {
      const loaded = await loadState<SavedRecords>('polling_records_v1', DEFAULT_RECORDS);
      if (loaded && typeof loaded === 'object') {
        this.savedRecords = {
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          bestAccuracyPct: Number.isFinite(loaded.bestAccuracyPct) ? loaded.bestAccuracyPct : 0,
          gamesCompleted: Number.isFinite(loaded.gamesCompleted) ? loaded.gamesCompleted : 0,
        };
        if (this.screen === 'title' || this.screen === 'gameover') {
          this.syncUI(true);
        }
      }
    } catch {
      // Fallback already set
    }
  }

  private persistRecords(): void {
    const total = this.records.length;
    const accurate = this.records.filter((r) => r.isAccurate).length;
    const accPct = total > 0 ? Math.round((accurate / total) * 100) : 0;

    this.savedRecords = {
      bestScore: Math.max(this.savedRecords.bestScore, this.score),
      bestAccuracyPct: Math.max(this.savedRecords.bestAccuracyPct, accPct),
      gamesCompleted: this.savedRecords.gamesCompleted + 1,
    };
    saveState('polling_records_v1', this.savedRecords).catch(() => {});
  }

  private startNewRun(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.audio.startBgm();

    this.roundIndex = 0;
    this.credibility = INITIAL_CREDIBILITY;
    this.budget = INITIAL_BUDGET;
    this.score = 0;
    this.records = [];
    this.tutorialDismissed = false;
    this.loadRound(0);
  }

  private loadRound(index: number): void {
    this.roundIndex = index;
    const round = ROUNDS[index];
    if (index > 0) {
      this.budget += round.stipend;
    }
    const maxN = maxAffordableSampleSize(this.budget);
    this.sampleSize = Math.min(200, maxN);
    this.weights = { urban: 1, suburban: 1, rural: 1 };
    this.timeRemaining = round.deadlineSec;
    this.roundElapsed = 0;
    this.newsTriggered = false;
    this.lastEvaluation = null;
    this.activeDispute = null;
    this.disputeResult = null;
    this.lastCountdownSec = 11;
    this.screen = 'playing';
    this.syncUI(true);
  }

  private setSampleSize(n: number): void {
    if (this.screen !== 'playing') return;
    const maxN = maxAffordableSampleSize(this.budget);
    const clamped = Math.max(MIN_SAMPLE_SIZE, Math.min(maxN, Math.round(n / 25) * 25));
    if (clamped !== this.sampleSize) {
      this.sampleSize = clamped;
      this.audio.playTick();
      this.syncUI();
    }
  }

  private setWeight(stratumId: StratumId, val: number): void {
    if (this.screen !== 'playing') return;
    const clamped = Math.max(0.3, Math.min(3.5, Math.round(val * 20) / 20));
    if (Math.abs(clamped - this.weights[stratumId]) > 0.001) {
      this.weights[stratumId] = clamped;
      this.audio.playTick();
      this.syncUI();
    }
  }

  private resetWeights(): void {
    if (this.screen !== 'playing') return;
    this.audio.playClick();
    this.weights = { urban: 1, suburban: 1, rural: 1 };
    this.syncUI();
  }

  private submitCall(call: EditorialCall | 'timeout'): void {
    if (this.screen !== 'playing') return;
    const round = ROUNDS[this.roundIndex];
    const snap = this.currentSnapshot();

    // Deduct sample cost when publishing
    if (call !== 'timeout') {
      this.budget = Math.max(0, this.budget - snap.sampleCost);
    }

    const evaluation = evaluateEditorialCall(call, snap, this.timeRemaining);
    this.lastEvaluation = evaluation;
    this.credibility = Math.max(0, Math.min(100, this.credibility + evaluation.credibilityDelta));
    this.score = Math.max(0, this.score + evaluation.scoreDelta);

    this.records.push({
      roundId: round.id,
      regionName: round.regionName,
      call,
      grade: evaluation.grade,
      isAccurate: evaluation.isAccurate,
      sampleSize: snap.sampleSize,
      moe: snap.moe,
      weightedVancePct: snap.weightedVancePct,
      trueVancePct: snap.trueVancePct,
    });

    if (evaluation.isAccurate) {
      this.audio.playSuccess();
    } else {
      this.audio.playError();
    }

    // Trigger Live Candidate Dispute if configured for this round and not a timeout
    if (round.dispute && call !== 'timeout') {
      this.activeDispute = round.dispute;
      this.disputeTimeRemaining = round.dispute.timeLimitSec;
      this.disputeResult = null;
      this.screen = 'dispute';
      this.audio.playDisputeAlert();
    } else {
      this.screen = 'feedback';
    }

    this.syncUI(true);
  }

  private resolveDispute(optionId: string): void {
    if (this.screen !== 'dispute' || !this.activeDispute || this.disputeResult) return;
    const opt = this.activeDispute.options.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.isCorrect) {
      this.credibility = Math.min(100, this.credibility + 10);
      this.score += 150;
      this.audio.playSuccess();
      this.disputeResult = { won: true, message: opt.explanation };
    } else {
      this.credibility = Math.max(0, this.credibility - 8);
      this.audio.playError();
      this.disputeResult = { won: false, message: opt.explanation };
    }

    const lastRec = this.records[this.records.length - 1];
    if (lastRec) lastRec.disputeWon = opt.isCorrect;

    this.syncUI(true);
  }

  private advanceAfterModal(): void {
    this.audio.playClick();
    if (this.screen === 'dispute') {
      this.screen = 'feedback';
      this.syncUI(true);
      return;
    }

    if (this.screen === 'feedback') {
      if (this.roundIndex >= ROUNDS.length - 1 || this.credibility <= 0) {
        this.screen = 'gameover';
        this.persistRecords();
        this.syncUI(true);
      } else {
        this.loadRound(this.roundIndex + 1);
      }
    }
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    this.syncUI();
  }

  private currentSnapshot(): PollSnapshot {
    return computePollSnapshot(
      ROUNDS[this.roundIndex],
      this.sampleSize,
      this.weights,
      this.newsTriggered
    );
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    this.bgCanvas.setTelemetry(this.sampleSize, this.screen === 'title');
    this.bgCanvas.render(dt);

    if (this.screen === 'playing') {
      const round = ROUNDS[this.roundIndex];
      this.roundElapsed += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);

      // Trigger mid-round Breaking News event
      if (
        !this.newsTriggered &&
        round.breakingNews &&
        this.roundElapsed >= round.breakingNews.triggerAfterSec
      ) {
        this.newsTriggered = true;
        this.audio.playBreakingNews();
        this.syncUI(true);
        return;
      }

      // Countdown audio pulse in final 10s
      const ceilSec = Math.ceil(this.timeRemaining);
      if (ceilSec <= 10 && ceilSec > 0 && ceilSec < this.lastCountdownSec) {
        this.lastCountdownSec = ceilSec;
        this.audio.playCountdownTick();
      }

      if (this.timeRemaining <= 0) {
        this.submitCall('timeout');
        return;
      }

      this.syncUI();
    } else if (this.screen === 'dispute' && !this.disputeResult) {
      this.disputeTimeRemaining = Math.max(0, this.disputeTimeRemaining - dt);
      if (this.disputeTimeRemaining <= 0) {
        this.credibility = Math.max(0, this.credibility - 8);
        this.audio.playError();
        this.disputeResult = {
          won: false,
          message: 'Live segment ended before a methodology rebuttal was aired.',
        };
        this.syncUI(true);
      } else {
        this.syncUI();
      }
    }
  }

  private syncUI(forceRebuild = false): void {
    const snap = this.currentSnapshot();
    const viewState: UIViewState = {
      screen: this.screen,
      roundIndex: this.roundIndex,
      round: ROUNDS[this.roundIndex],
      credibility: this.credibility,
      budget: this.budget,
      score: this.score,
      timeRemaining: this.timeRemaining,
      snapshot: snap,
      weights: { ...this.weights },
      newsTriggered: this.newsTriggered,
      tutorialDismissed: this.tutorialDismissed,
      muted: this.audio.isMuted(),
      records: this.records,
      lastEvaluation: this.lastEvaluation,
      activeDispute: this.activeDispute,
      disputeTimeRemaining: this.disputeTimeRemaining,
      disputeResult: this.disputeResult,
      savedRecords: this.savedRecords,
    };

    this.ui.render(viewState, forceRebuild);
    this.updateWindowGameState(snap);
  }

  private buildHandleState(snap: PollSnapshot): GameHandleState {
    const normalizedScreen: ScreenMode =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'gameover'
          ? 'gameover'
          : 'playing';
    return {
      screen: normalizedScreen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.credibility / 25)),
      credibility: this.credibility,
      budget: this.budget,
      roundIndex: this.roundIndex,
      totalRounds: ROUNDS.length,
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      sampleSize: snap.sampleSize,
      moe: Number(snap.moe.toFixed(2)),
      ciOverlap: snap.ciOverlap,
      biasPp: Number(snap.biasPp.toFixed(2)),
      breakingNewsActive: this.newsTriggered,
      player: {
        credibility: this.credibility,
        budget: this.budget,
        accurateCalls: this.records.filter((r) => r.isAccurate).length,
      },
    };
  }

  private updateWindowGameState(snap: PollSnapshot): void {
    if (window.game) {
      window.game.state = this.buildHandleState(snap);
    }
  }

  private registerWindowHandle(): void {
    const snap = this.currentSnapshot();
    window.game = {
      state: this.buildHandleState(snap),
      sim: (seconds: number) => {
        const total = Math.max(0, Number(seconds) || 0);
        const step = 1 / 30;
        let rem = total;
        while (rem > 0) {
          const dt = Math.min(step, rem);
          this.stepSimulation(dt);
          rem -= dt;
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
    };
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewRun();
        return;
      }
      if (this.screen === 'playing') {
        if (e.key === '1') this.submitCall('vance');
        else if (e.key === '2') this.submitCall('tie');
        else if (e.key === '3') this.submitCall('thorne');
      } else if (
        (this.screen === 'feedback' || (this.screen === 'dispute' && this.disputeResult)) &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        this.advanceAfterModal();
      } else if (this.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewRun();
      }
    });
  }

  private startLoop(): void {
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.stepSimulation(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new StatisticallyTiedGame();
});

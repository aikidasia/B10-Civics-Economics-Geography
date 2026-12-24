import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { NewsroomAudio } from './audio';
import { FACT_CHECK_CASES } from './data/cases';
import { DeskCanvas } from './deskCanvas';
import type {
  CaseResult,
  FactCheckCase,
  GameStateSnapshot,
  LateralTabId,
  ScreenMode,
  Verdict,
} from './types';
import { renderExhibitMarkup } from './visuals';

const STORAGE_KEY_BEST = 'vbp_high_score';
const VERDICTS: Verdict[] = [
  'Verified',
  'Misleading Context',
  'Opinion',
  'Uncorroborated',
];
const TAB_ORDER: LateralTabId[] = ['primary', 'funding', 'corroboration'];
const LOCKDOWN_SECONDS = 2.6;

class VerifyBeforePressGame {
  private readonly audio = new NewsroomAudio();
  private readonly deskCanvas: DeskCanvas;

  private screen: ScreenMode = 'title';
  private paused = false;
  private score = 0;
  private highScore = 0;
  private credibility = 100;
  private caseIndex = 0;
  private timeRemaining = 85;
  private activeTab: LateralTabId = 'primary';
  private inspectedTabs = new Set<LateralTabId>(['primary']);
  private redlineActive = false;
  private usedRedlineOnCase = false;
  private selectedVerdict: Verdict | null = null;
  private lockdownRemaining = 0;
  private awaitingNextCase = false;
  private results: CaseResult[] = [];
  private lastRafTime = 0;

  // Cached DOM references
  private readonly elTitleOverlay = document.getElementById('title-overlay')!;
  private readonly elHudBar = document.getElementById('hud-bar')!;
  private readonly elDeskWorkspace = document.getElementById('desk-workspace')!;
  private readonly elFeedbackOverlay = document.getElementById('feedback-overlay')!;
  private readonly elSummaryOverlay = document.getElementById('summary-overlay')!;
  private readonly elLockdownBanner = document.getElementById('lockdown-banner')!;
  private readonly elLockdownTimer = document.getElementById('lockdown-timer')!;
  private readonly elTitleBest = document.getElementById('title-best-score')!;

  private readonly elHudCase = document.getElementById('hud-case')!;
  private readonly elHudCredValue = document.getElementById('hud-cred-value')!;
  private readonly elHudCredFill = document.getElementById('hud-cred-fill')!;
  private readonly elHudTimer = document.getElementById('hud-timer')!;
  private readonly elHudScore = document.getElementById('hud-score')!;
  private readonly elMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly elCaseCode = document.getElementById('case-code')!;
  private readonly elCaseCategory = document.getElementById('case-category')!;
  private readonly elCaseOutlet = document.getElementById('case-outlet')!;
  private readonly elCaseOutletBadge = document.getElementById('case-outlet-badge')!;
  private readonly elCaseHeadline = document.getElementById('case-headline')!;
  private readonly elCaseExcerpt = document.getElementById('case-excerpt')!;
  private readonly elExhibitTitle = document.getElementById('exhibit-title')!;
  private readonly elExhibitBody = document.getElementById('exhibit-body')!;
  private readonly elRedlineBtn = document.getElementById('btn-redline') as HTMLButtonElement;

  private readonly elTabButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-tab]'),
  );
  private readonly elSourcesProgress = document.getElementById('sources-progress')!;
  private readonly elSourceName = document.getElementById('source-name')!;
  private readonly elSourceBadge = document.getElementById('source-badge')!;
  private readonly elSourceSummary = document.getElementById('source-summary')!;
  private readonly elSourceQuote = document.getElementById('source-quote')!;
  private readonly elSourceTrust = document.getElementById('source-trust')!;

  private readonly elVerdictButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-verdict]'),
  );
  private readonly elPublishBtn = document.getElementById('btn-publish') as HTMLButtonElement;

  private readonly elFeedbackBadge = document.getElementById('feedback-badge')!;
  private readonly elFeedbackTitle = document.getElementById('feedback-title')!;
  private readonly elFeedbackDelta = document.getElementById('feedback-delta')!;
  private readonly elFeedbackExplanation = document.getElementById('feedback-explanation')!;
  private readonly elFeedbackTakeaway = document.getElementById('feedback-takeaway')!;
  private readonly elFeedbackVerdicts = document.getElementById('feedback-verdicts')!;
  private readonly elNextCaseBtn = document.getElementById('btn-next-case') as HTMLButtonElement;

  private readonly elSummaryRank = document.getElementById('summary-rank')!;
  private readonly elSummaryScore = document.getElementById('summary-score')!;
  private readonly elSummaryBest = document.getElementById('summary-best')!;
  private readonly elSummaryCred = document.getElementById('summary-cred')!;
  private readonly elSummaryAcc = document.getElementById('summary-acc')!;
  private readonly elSummaryList = document.getElementById('summary-list')!;

  constructor() {
    const canvas = document.getElementById('desk-canvas') as HTMLCanvasElement;
    this.deskCanvas = new DeskCanvas(canvas);
    this.bindEvents();
    this.exposeWindowHandle();
    void this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    await Promise.all([
      this.audio.init(),
      this.loadPersistentBest(),
      document.fonts?.ready?.catch(() => undefined),
    ]);
    this.updateMuteButton();
    this.syncTitleBest();
    this.renderScreenVisibility();
    this.lastRafTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private async loadPersistentBest(): Promise<void> {
    try {
      const saved = await loadState<number>(STORAGE_KEY_BEST, 0);
      this.highScore = Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch {
      this.highScore = 0;
    }
  }

  private syncTitleBest(): void {
    this.elTitleBest.textContent =
      this.highScore > 0 ? `BEST SHIFT: ${this.highScore.toLocaleString()} PTS` : 'SHIFT QUEUE: 6 CASES';
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.deskCanvas.resize());

    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startShift();
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startShift();
    });

    this.elMuteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.elRedlineBtn.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.awaitingNextCase) return;
      this.audio.unlockAndStartBgm();
      this.toggleRedline();
    });

    this.elTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.screen !== 'playing' || this.awaitingNextCase) return;
        const tab = btn.dataset.tab as LateralTabId | undefined;
        if (!tab) return;
        this.audio.unlockAndStartBgm();
        this.selectTab(tab);
      });
    });

    this.elVerdictButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.screen !== 'playing' || this.awaitingNextCase) return;
        const verdict = btn.dataset.verdict as Verdict | undefined;
        if (!verdict) return;
        this.audio.unlockAndStartBgm();
        this.selectVerdict(verdict);
      });
    });

    this.elPublishBtn.addEventListener('click', () => {
      if (this.screen !== 'playing' || this.awaitingNextCase || !this.selectedVerdict) return;
      this.audio.unlockAndStartBgm();
      this.submitVerdict(this.selectedVerdict);
    });

    this.elNextCaseBtn.addEventListener('click', () => {
      if (!this.awaitingNextCase || this.lockdownRemaining > 0) return;
      this.audio.playClick();
      this.advanceCase();
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'm' && (e.ctrlKey || e.metaKey)) return;

      if (this.screen === 'title' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startShift();
        return;
      }

      if (this.screen === 'gameover' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startShift();
        return;
      }

      if (this.screen !== 'playing') return;

      if (this.awaitingNextCase) {
        if ((key === 'enter' || key === ' ') && this.lockdownRemaining <= 0) {
          e.preventDefault();
          this.audio.playClick();
          this.advanceCase();
        }
        return;
      }

      if (key === '1') this.selectTab('primary');
      else if (key === '2') this.selectTab('funding');
      else if (key === '3') this.selectTab('corroboration');
      else if (key === 'r') this.toggleRedline();
      else if (key === 'v') this.selectVerdict('Verified');
      else if (key === 'c') this.selectVerdict('Misleading Context');
      else if (key === 'o') this.selectVerdict('Opinion');
      else if (key === 'u') this.selectVerdict('Uncorroborated');
      else if (key === 'enter' && this.selectedVerdict) {
        e.preventDefault();
        this.submitVerdict(this.selectedVerdict);
      }
    });
  }

  private getCurrentCase(): FactCheckCase {
    return FACT_CHECK_CASES[Math.min(this.caseIndex, FACT_CHECK_CASES.length - 1)];
  }

  startShift(): void {
    this.screen = 'playing';
    this.score = 0;
    this.credibility = 100;
    this.caseIndex = 0;
    this.results = [];
    this.lockdownRemaining = 0;
    this.awaitingNextCase = false;
    this.deskCanvas.setLockdownIntensity(0);
    this.loadCase(0);
    this.renderScreenVisibility();
    this.audio.playCaseIncoming();
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    const c = this.getCurrentCase();
    this.timeRemaining = c.deadlineSeconds;
    this.activeTab = 'primary';
    this.inspectedTabs = new Set<LateralTabId>(['primary']);
    this.redlineActive = false;
    this.usedRedlineOnCase = false;
    this.selectedVerdict = null;
    this.awaitingNextCase = false;
    this.deskCanvas.triggerRedlineScan(false);

    // Populate Claim Card
    this.elCaseCode.textContent = c.caseCode;
    this.elCaseCategory.textContent = c.categoryLabel;
    this.elCaseOutlet.textContent = c.outlet;
    this.elCaseOutletBadge.textContent = c.outletBadge;
    this.elCaseOutletBadge.className = `badge badge--${c.outletTone}`;
    this.elCaseHeadline.textContent = c.headline;
    this.elCaseExcerpt.textContent = c.excerpt;
    this.elExhibitTitle.textContent = c.exhibit.title;

    this.renderExhibit();
    this.renderLateralReading();
    this.renderVerdictButtons();
    this.updateHud();
  }

  private toggleRedline(): void {
    this.redlineActive = !this.redlineActive;
    if (this.redlineActive) {
      this.usedRedlineOnCase = true;
    }
    this.audio.playRedline();
    this.deskCanvas.triggerRedlineScan(this.redlineActive);
    this.renderExhibit();
  }

  private renderExhibit(): void {
    const c = this.getCurrentCase();
    this.elExhibitBody.innerHTML = renderExhibitMarkup(c.exhibit, this.redlineActive);
    this.elRedlineBtn.classList.toggle('is-active', this.redlineActive);
    this.elRedlineBtn.setAttribute('aria-pressed', String(this.redlineActive));
    this.elRedlineBtn.textContent = this.redlineActive
      ? 'REDLINE: ACTIVE'
      : 'REDLINE INSPECTOR';
    document
      .getElementById('claim-card')
      ?.classList.toggle('is-redline-active', this.redlineActive);
  }

  private selectTab(tab: LateralTabId): void {
    if (this.activeTab !== tab) {
      this.audio.playClick();
    }
    this.activeTab = tab;
    this.inspectedTabs.add(tab);
    this.renderLateralReading();
  }

  private renderLateralReading(): void {
    const c = this.getCurrentCase();
    const src = c.sources.find((s) => s.id === this.activeTab) ?? c.sources[0];

    this.elTabButtons.forEach((btn) => {
      const id = btn.dataset.tab as LateralTabId;
      const isActive = id === this.activeTab;
      const isInspected = this.inspectedTabs.has(id);
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-inspected', isInspected);
      btn.setAttribute('aria-selected', String(isActive));
    });

    this.elSourcesProgress.textContent = `${this.inspectedTabs.size}/3 SOURCES CHECKED`;
    this.elSourcesProgress.classList.toggle('is-complete', this.inspectedTabs.size === 3);

    this.elSourceName.textContent = src.sourceName;
    this.elSourceBadge.textContent = src.badgeText;
    this.elSourceBadge.className = `badge badge--${src.badgeTone}`;
    this.elSourceSummary.textContent = src.summary;
    this.elSourceQuote.textContent = src.keyQuote;
    this.elSourceTrust.textContent = `SOURCE TYPE: ${src.trustRating}`;
  }

  private selectVerdict(verdict: Verdict): void {
    this.selectedVerdict = verdict;
    this.audio.playClick();
    this.renderVerdictButtons();
  }

  private renderVerdictButtons(): void {
    this.elVerdictButtons.forEach((btn) => {
      const v = btn.dataset.verdict as Verdict;
      const selected = v === this.selectedVerdict;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });

    this.elPublishBtn.disabled = !this.selectedVerdict || this.awaitingNextCase;
  }

  private submitVerdict(chosen: Verdict | 'Timed Out'): void {
    if (this.awaitingNextCase) return;
    const c = this.getCurrentCase();
    const isCorrect = chosen === c.correctVerdict;
    const isPublishedUnverifiedRumor =
      c.correctVerdict === 'Uncorroborated' && chosen === 'Verified';

    let pointsEarned = 0;
    let credDelta = 0;

    if (isCorrect) {
      const speedBonus = Math.round(Math.max(0, this.timeRemaining) * 3);
      const lateralBonus = this.inspectedTabs.size === 3 ? 150 : this.inspectedTabs.size * 35;
      const redlineBonus = this.usedRedlineOnCase ? 100 : 0;
      pointsEarned = 250 + speedBonus + lateralBonus + redlineBonus;
      credDelta = this.credibility < 100 ? Math.min(5, 100 - this.credibility) : 0;
      this.score += pointsEarned;
      this.credibility = Math.min(100, this.credibility + credDelta);
      this.audio.playStampVerified();
    } else {
      credDelta = isPublishedUnverifiedRumor ? -30 : -20;
      this.credibility = Math.max(0, this.credibility + credDelta);
      this.lockdownRemaining = LOCKDOWN_SECONDS;
      this.deskCanvas.setLockdownIntensity(1);
      this.audio.playStampWrong();
      this.audio.playLockdown();
    }

    this.results.push({
      caseId: c.id,
      caseCode: c.caseCode,
      headline: c.headline,
      chosenVerdict: chosen,
      correctVerdict: c.correctVerdict,
      isCorrect,
      pointsEarned,
      credibilityDelta: credDelta,
      tabsInspected: this.inspectedTabs.size,
      usedRedline: this.usedRedlineOnCase,
    });

    this.awaitingNextCase = true;
    this.updateHud();
    this.showFeedbackModal(c, chosen, isCorrect, pointsEarned, credDelta, isPublishedUnverifiedRumor);
  }

  private showFeedbackModal(
    c: FactCheckCase,
    chosen: Verdict | 'Timed Out',
    isCorrect: boolean,
    pointsEarned: number,
    credDelta: number,
    publishedRumor: boolean,
  ): void {
    this.elFeedbackBadge.textContent = isCorrect
      ? 'VERDICT CONFIRMED'
      : publishedRumor
        ? 'RUMOR PUBLISHED — LOCKDOWN'
        : chosen === 'Timed Out'
          ? 'DEADLINE MISSED — LOCKDOWN'
          : 'EDITORIAL ERROR — LOCKDOWN';
    this.elFeedbackBadge.className = `feedback-badge ${
      isCorrect ? 'feedback-badge--pass' : 'feedback-badge--fail'
    }`;

    this.elFeedbackTitle.textContent = c.feedbackTitle;

    if (isCorrect) {
      const credNote = credDelta > 0 ? ` • +${credDelta}% CREDIBILITY` : ' • CREDIBILITY HELD';
      this.elFeedbackDelta.textContent = `+${pointsEarned} PTS${credNote}`;
      this.elFeedbackDelta.className = 'feedback-delta feedback-delta--pass';
    } else {
      this.elFeedbackDelta.textContent = `${credDelta}% NEWSROOM CREDIBILITY`;
      this.elFeedbackDelta.className = 'feedback-delta feedback-delta--fail';
    }

    this.elFeedbackVerdicts.innerHTML = `
      <span class="fv-pill">YOUR TAG: <strong>${chosen}</strong></span>
      <span class="fv-pill fv-pill--answer">ACTUAL: <strong>${c.correctVerdict}</strong></span>
    `;
    this.elFeedbackExplanation.textContent = c.feedbackExplanation;
    this.elFeedbackTakeaway.textContent = `TAKEAWAY: ${c.mediaLiteracyTakeaway}`;

    this.updateNextCaseButton();
    this.elFeedbackOverlay.classList.remove('is-hidden');
  }

  private updateNextCaseButton(): void {
    const isFinal =
      this.credibility <= 0 || this.caseIndex >= FACT_CHECK_CASES.length - 1;
    if (this.lockdownRemaining > 0) {
      this.elNextCaseBtn.disabled = true;
      this.elNextCaseBtn.textContent = `LOCKDOWN (${this.lockdownRemaining.toFixed(1)}s)...`;
    } else {
      this.elNextCaseBtn.disabled = false;
      this.elNextCaseBtn.textContent = isFinal ? 'VIEW SHIFT REPORT' : 'NEXT CASE →';
    }
  }

  private advanceCase(): void {
    this.elFeedbackOverlay.classList.add('is-hidden');
    this.deskCanvas.setLockdownIntensity(0);

    if (this.credibility <= 0 || this.caseIndex >= FACT_CHECK_CASES.length - 1) {
      this.finishShift();
      return;
    }

    this.loadCase(this.caseIndex + 1);
    this.audio.playCaseIncoming();
  }

  private finishShift(): void {
    this.screen = 'gameover';
    this.awaitingNextCase = false;
    this.lockdownRemaining = 0;
    this.deskCanvas.setLockdownIntensity(0);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState(STORAGE_KEY_BEST, this.highScore);
    }

    const correctCount = this.results.filter((r) => r.isCorrect).length;
    const total = FACT_CHECK_CASES.length;
    const accuracyPct = Math.round((correctCount / total) * 100);

    let rank = 'DESK REPORTER';
    if (this.credibility <= 0) {
      rank = 'PRESS SUSPENDED';
    } else if (correctCount === total && this.credibility >= 90) {
      rank = 'CHIEF VERIFICATION EDITOR';
    } else if (correctCount >= 4) {
      rank = 'SENIOR FACT-CHECKER';
    }

    this.elSummaryRank.textContent = rank;
    this.elSummaryRank.className = `summary-rank ${
      this.credibility <= 0 ? 'summary-rank--fail' : 'summary-rank--pass'
    }`;
    this.elSummaryScore.textContent = `${this.score.toLocaleString()} PTS`;
    this.elSummaryBest.textContent = `${this.highScore.toLocaleString()} PTS`;
    this.elSummaryCred.textContent = `${this.credibility}%`;
    this.elSummaryAcc.textContent = `${correctCount}/${total} (${accuracyPct}%)`;

    this.elSummaryList.innerHTML = this.results
      .map(
        (r) => `
          <div class="summary-row ${r.isCorrect ? 'is-pass' : 'is-fail'}">
            <div class="summary-row-main">
              <span class="summary-code">${r.caseCode}</span>
              <span class="summary-headline">${r.headline}</span>
            </div>
            <div class="summary-row-meta">
              <span class="summary-tag">${r.isCorrect ? '✓' : '✕'} ${r.chosenVerdict}</span>
              ${
                r.isCorrect
                  ? `<span class="summary-pts">+${r.pointsEarned}</span>`
                  : `<span class="summary-ans">Actual: ${r.correctVerdict}</span>`
              }
            </div>
          </div>
        `,
      )
      .join('');

    this.syncTitleBest();
    this.renderScreenVisibility();
    this.audio.playShiftComplete();
  }

  private renderScreenVisibility(): void {
    this.elTitleOverlay.classList.toggle('is-hidden', this.screen !== 'title');
    this.elHudBar.classList.toggle('is-hidden', this.screen !== 'playing');
    this.elDeskWorkspace.classList.toggle('is-hidden', this.screen !== 'playing');
    this.elSummaryOverlay.classList.toggle('is-hidden', this.screen !== 'gameover');
    if (this.screen !== 'playing') {
      this.elFeedbackOverlay.classList.add('is-hidden');
      this.elLockdownBanner.classList.add('is-hidden');
    }
  }

  private updateHud(): void {
    const total = FACT_CHECK_CASES.length;
    this.elHudCase.textContent = `CASE ${this.caseIndex + 1} / ${total}`;
    this.elHudCredValue.textContent = `${this.credibility}%`;
    this.elHudCredFill.style.width = `${this.credibility}%`;
    this.elHudCredFill.className = `cred-fill ${
      this.credibility >= 70
        ? 'cred-fill--high'
        : this.credibility >= 40
          ? 'cred-fill--mid'
          : 'cred-fill--low'
    }`;

    const secs = Math.max(0, Math.ceil(this.timeRemaining));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.elHudTimer.textContent = `${mm}:${ss}`;
    this.elHudTimer.classList.toggle('is-urgent', secs <= 15 && !this.awaitingNextCase);
    this.elHudScore.textContent = `${this.score.toLocaleString()} PTS`;

    const inLockdown = this.lockdownRemaining > 0;
    this.elLockdownBanner.classList.toggle('is-hidden', !inLockdown);
    if (inLockdown) {
      this.elLockdownTimer.textContent = `${this.lockdownRemaining.toFixed(1)}s`;
    }
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.elMuteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
    this.elMuteBtn.classList.toggle('is-muted', muted);
    this.elMuteBtn.setAttribute('aria-pressed', String(muted));
  }

  private step(dt: number): void {
    this.deskCanvas.update(dt);

    if (this.screen === 'playing' && !this.paused) {
      if (this.lockdownRemaining > 0) {
        this.lockdownRemaining = Math.max(0, this.lockdownRemaining - dt);
        this.deskCanvas.setLockdownIntensity(
          Math.min(1, this.lockdownRemaining / LOCKDOWN_SECONDS),
        );
        this.updateNextCaseButton();
        this.updateHud();
      } else if (!this.awaitingNextCase) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this.submitVerdict('Timed Out');
        } else {
          this.updateHud();
        }
      }
    }

    this.deskCanvas.render();
  }

  private loop(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;
    this.step(dt);
    requestAnimationFrame((t) => this.loop(t));
  }

  private getSnapshot(): GameStateSnapshot {
    const correctCount = this.results.filter((r) => r.isCorrect).length;
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      credibility: this.credibility,
      lives: Math.ceil(this.credibility / 20),
      caseIndex: this.caseIndex,
      totalCases: FACT_CHECK_CASES.length,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      activeTab: this.activeTab,
      redlineActive: this.redlineActive,
      selectedVerdict: this.selectedVerdict,
      lockdownRemaining: Math.round(this.lockdownRemaining * 10) / 10,
      awaitingNextCase: this.awaitingNextCase,
      muted: this.audio.isMuted(),
      player: {
        correctCount,
        casesCompleted: this.results.length,
      },
    };
  }

  private exposeWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startShift(): void {
        self.startShift();
      },
    };
  }
}

// Keep unused constant references clean for verdict order validation
void VERDICTS;
void TAB_ORDER;

new VerifyBeforePressGame();

import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { DeskAudio } from './audio';
import {
  CONSTITUTIONAL_CLAUSES,
  DOCKET_CASES,
  PRECEDENT_CASES,
  getClauseById,
  getPrecedentById,
} from './data/cases';
import { DeskCanvas } from './deskCanvas';
import type {
  CaseRecord,
  DocketCase,
  DraftState,
  GameMode,
  LinkConnection,
  RationaleOption,
  SaveData,
  ScreenState,
  VerificationResult,
} from './types';
import { verifyOpinionDraft } from './verifier';

const RUSH_DURATION_SECONDS = 180;
const RUSH_BONUS_SECONDS = 12;

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScoreStandard: 0,
  bestScoreRush: 0,
  bestAccuracy: 0,
  docketsCompleted: 0,
  muted: false,
};

interface ActiveDrag {
  kind: 'clause' | 'precedent';
  id: string;
  label: string;
  sourceEl: HTMLElement;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
}

class MarbleDocketGame {
  private canvas: DeskCanvas;
  private audio: DeskAudio;
  private saveData: SaveData = { ...DEFAULT_SAVE };

  private screen: ScreenState = 'title';
  private mode: GameMode = 'standard';
  private paused = false;

  private caseIndex = 0;
  private score = 0;
  private lives = 3;
  private streak = 0;
  private attemptsOnCurrent = 0;
  private totalSubmissions = 0;
  private firstTryPasses = 0;
  private timeRemaining = RUSH_DURATION_SECONDS;
  private lastTickSecond = -1;
  private hintVisible = false;

  private draft: DraftState = {
    clauseId: null,
    precedentIds: [],
    verdict: null,
    rationaleId: null,
  };
  private currentRationaleOrder: [RationaleOption, RationaleOption] =
    DOCKET_CASES[0].rationales;
  private lastResult: VerificationResult | null = null;
  private caseRecords: CaseRecord[] = [];
  private activeDrag: ActiveDrag | null = null;
  private lastFrameTime = performance.now();

  // DOM References
  private appShell = document.getElementById('app-shell')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;
  private dragGhost = document.getElementById('drag-ghost')!;

  private hudModePill = document.getElementById('hud-mode-pill')!;
  private hudCase = document.getElementById('hud-case')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudAccuracy = document.getElementById('hud-accuracy')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudTimerChip = document.getElementById('hud-timer-chip')!;

  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnMenu = document.getElementById('btn-menu') as HTMLButtonElement;

  private clauseListEl = document.getElementById('clause-list')!;
  private clauseInspectorText = document.getElementById('clause-inspector-text')!;
  private precedentListEl = document.getElementById('precedent-list')!;
  private digestStatusEl = document.getElementById('digest-status')!;
  private digestTextEl = document.getElementById('digest-text')!;

  private docketNumberEl = document.getElementById('docket-number')!;
  private statuteNameEl = document.getElementById('statute-name')!;
  private caseTitleEl = document.getElementById('case-title')!;
  private statuteSummaryEl = document.getElementById('statute-summary')!;
  private lowerRulingEl = document.getElementById('lower-ruling')!;
  private requiredCountLabel = document.getElementById('required-count-label')!;
  private hintInlineEl = document.getElementById('hint-inline')!;

  private slotClauseEl = document.getElementById('slot-clause')!;
  private precedentSlotsEl = document.getElementById('precedent-slots')!;
  private btnStrike = document.getElementById('btn-strike') as HTMLButtonElement;
  private btnUphold = document.getElementById('btn-uphold') as HTMLButtonElement;
  private rationaleGridEl = document.getElementById('rationale-grid')!;
  private btnClear = document.getElementById('btn-clear') as HTMLButtonElement;
  private btnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;

  private stampSealEl = document.getElementById('stamp-seal')!;
  private stampSealMainEl = document.getElementById('stamp-seal-main')!;
  private stampSealSubEl = document.getElementById('stamp-seal-sub')!;

  private feedbackBarEl = document.getElementById('feedback-bar')!;
  private feedbackHeadlineEl = document.getElementById('feedback-headline')!;
  private feedbackTextEl = document.getElementById('feedback-text')!;
  private btnFeedbackNext = document.getElementById('btn-feedback-next') as HTMLButtonElement;

  private modeStandardBtn = document.getElementById('mode-standard') as HTMLButtonElement;
  private modeRushBtn = document.getElementById('mode-rush') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private recStandardEl = document.getElementById('rec-standard')!;
  private recRushEl = document.getElementById('rec-rush')!;
  private recAccuracyEl = document.getElementById('rec-accuracy')!;

  private summaryKickerEl = document.getElementById('summary-kicker')!;
  private summaryTitleEl = document.getElementById('summary-title')!;
  private summarySubtitleEl = document.getElementById('summary-subtitle')!;
  private sumScoreEl = document.getElementById('sum-score')!;
  private sumAccuracyEl = document.getElementById('sum-accuracy')!;
  private sumVerifiedEl = document.getElementById('sum-verified')!;
  private summaryListEl = document.getElementById('summary-list')!;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  private btnSwitchMode = document.getElementById('btn-switch-mode') as HTMLButtonElement;

  constructor() {
    const canvasEl = document.getElementById('desk-canvas') as HTMLCanvasElement;
    const linksCanvasEl = document.getElementById('links-canvas') as HTMLCanvasElement;
    this.canvas = new DeskCanvas(canvasEl, linksCanvasEl);
    this.audio = new DeskAudio(false);

    this.buildStaticLibraryCards();
    this.bindEvents();
    this.registerWindowHandle();
    void this.hydrateSave();

    this.lastFrameTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('marble_docket_records', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          schemaVersion: 1,
          bestScoreStandard: Number.isFinite(raw.bestScoreStandard)
            ? Number(raw.bestScoreStandard)
            : 0,
          bestScoreRush: Number.isFinite(raw.bestScoreRush)
            ? Number(raw.bestScoreRush)
            : 0,
          bestAccuracy: Number.isFinite(raw.bestAccuracy)
            ? Number(raw.bestAccuracy)
            : 0,
          docketsCompleted: Number.isFinite(raw.docketsCompleted)
            ? Number(raw.docketsCompleted)
            : 0,
          muted: Boolean(raw.muted),
        };
      }
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }

    this.updateRecordDisplay();
    this.updateMuteLabel();

    registerAutoSave(() => ({ marble_docket_records: this.saveData }), {
      intervalMs: 15000,
    });
  }

  private persistSave(): void {
    void saveState('marble_docket_records', this.saveData);
    this.updateRecordDisplay();
  }

  private updateRecordDisplay(): void {
    this.recStandardEl.textContent = String(this.saveData.bestScoreStandard);
    this.recRushEl.textContent = String(this.saveData.bestScoreRush);
    this.recAccuracyEl.textContent = `${this.saveData.bestAccuracy}%`;
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }

  private buildStaticLibraryCards(): void {
    // Constitutional Clauses
    this.clauseListEl.innerHTML = '';
    for (const clause of CONSTITUTIONAL_CLAUSES) {
      const card = document.createElement('div');
      card.className = 'clause-card';
      card.dataset.clauseId = clause.id;
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="clause-card-top">
          <span class="clause-title">${clause.shortTitle}</span>
          <span class="clause-cite">${clause.citation}</span>
        </div>
        <div class="clause-principle">${clause.principle}</div>
      `;

      card.addEventListener('mouseenter', () => {
        this.clauseInspectorText.textContent = `"${clause.excerpt}"`;
      });
      card.addEventListener('pointerdown', (e) => {
        if (this.screen !== 'playing' || this.lastResult?.passed) return;
        this.clauseInspectorText.textContent = `"${clause.excerpt}"`;
        this.beginPointerDrag(e, 'clause', clause.id, clause.shortTitle, card);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.toggleClauseLink(clause.id);
        }
      });

      this.clauseListEl.appendChild(card);
    }

    // Leather-Bound Precedents
    this.precedentListEl.innerHTML = '';
    for (const prec of PRECEDENT_CASES) {
      const book = document.createElement('div');
      book.className = 'book-card';
      book.dataset.precedentId = prec.id;
      book.tabIndex = 0;
      const imgSrc =
        prec.bookStyle === 'red'
          ? 'assets/sprites/leather_book_red.png'
          : 'assets/sprites/leather_book_navy.png';

      book.innerHTML = `
        <img class="book-thumb" src="${imgSrc}" alt="" draggable="false" />
        <div class="book-info">
          <div class="book-name-row">
            <span class="book-name">${prec.name}</span>
            <span class="book-year">${prec.year}</span>
          </div>
          <div class="book-sub">${prec.clauseHint}</div>
        </div>
      `;

      book.addEventListener('mouseenter', () => {
        this.showPrecedentDigest(prec.id);
      });
      book.addEventListener('pointerdown', (e) => {
        if (this.screen !== 'playing' || this.lastResult?.passed) return;
        this.showPrecedentDigest(prec.id);
        this.beginPointerDrag(e, 'precedent', prec.id, `${prec.name} (${prec.year})`, book);
      });
      book.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.togglePrecedentLink(prec.id);
        }
      });

      this.precedentListEl.appendChild(book);
    }
  }

  private showPrecedentDigest(id: string): void {
    const prec = getPrecedentById(id);
    if (!prec) return;
    this.digestStatusEl.textContent = `${prec.name} (${prec.year}) — ${prec.statusNote}`;
    this.digestTextEl.textContent = prec.holding;
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.canvas.resize();
      this.syncCanvasLinks();
    });

    // Mode selection on Title
    this.modeStandardBtn.addEventListener('click', () => this.selectMode('standard'));
    this.modeRushBtn.addEventListener('click', () => this.selectMode('rush'));
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startGame(this.mode);
    });

    // Top HUD actions
    this.btnHint.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playPaper();
      this.hintVisible = !this.hintVisible;
      this.hintInlineEl.classList.toggle('visible', this.hintVisible);
      this.syncCanvasLinks();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.saveData.muted = muted;
      this.updateMuteLabel();
      this.persistSave();
    });

    this.btnMenu.addEventListener('click', () => {
      this.audio.playPaper();
      this.screen = 'title';
      this.appShell.classList.add('hidden');
      this.summaryOverlay.classList.add('hidden');
      this.titleOverlay.classList.remove('hidden');
      this.canvas.setConnections([]);
    });

    // Opinion Draft interactions
    this.slotClauseEl.addEventListener('click', () => {
      if (this.draft.clauseId && !this.lastResult?.passed) {
        this.draft.clauseId = null;
        this.audio.playUnlink();
        this.clearRemandBanner();
        this.renderDraft();
      }
    });

    this.btnStrike.addEventListener('click', () => {
      if (this.lastResult?.passed) return;
      this.audio.unlockAndStartBgm();
      this.audio.playPaper();
      this.draft.verdict = 'strike_down';
      this.clearRemandBanner();
      this.renderDraft();
    });

    this.btnUphold.addEventListener('click', () => {
      if (this.lastResult?.passed) return;
      this.audio.unlockAndStartBgm();
      this.audio.playPaper();
      this.draft.verdict = 'uphold';
      this.clearRemandBanner();
      this.renderDraft();
    });

    this.btnClear.addEventListener('click', () => {
      if (this.lastResult?.passed) return;
      this.audio.playUnlink();
      this.draft = {
        clauseId: null,
        precedentIds: [],
        verdict: null,
        rationaleId: null,
      };
      this.clearRemandBanner();
      this.renderDraft();
    });

    this.btnSubmit.addEventListener('click', () => this.submitOpinion());

    this.btnFeedbackNext.addEventListener('click', () => {
      if (this.lastResult?.passed) {
        this.advanceCase();
      } else {
        this.clearRemandBanner();
        this.audio.playPaper();
      }
    });

    // Summary actions
    this.btnPlayAgain.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.startGame(this.mode);
    });
    this.btnSwitchMode.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const nextMode: GameMode = this.mode === 'standard' ? 'rush' : 'standard';
      this.selectMode(nextMode);
      this.startGame(nextMode);
    });

    // Global Pointer Dragging
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', () => this.cancelDrag());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startGame(this.mode);
      } else if (this.screen === 'playing' && e.key === 'Enter') {
        if (this.lastResult?.passed) {
          this.advanceCase();
        } else if (!this.btnSubmit.disabled) {
          this.submitOpinion();
        }
      }
    });
  }

  private beginPointerDrag(
    e: PointerEvent,
    kind: 'clause' | 'precedent',
    id: string,
    label: string,
    sourceEl: HTMLElement
  ): void {
    this.audio.unlockAndStartBgm();
    this.activeDrag = {
      kind,
      id,
      label,
      sourceEl,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      moved: false,
    };
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.activeDrag) return;
    const dx = e.clientX - this.activeDrag.startX;
    const dy = e.clientY - this.activeDrag.startY;
    if (!this.activeDrag.moved && Math.hypot(dx, dy) > 8) {
      this.activeDrag.moved = true;
      this.dragGhost.textContent = this.activeDrag.label;
      this.dragGhost.style.display = 'block';
    }
    if (!this.activeDrag.moved) return;

    this.activeDrag.currentX = e.clientX;
    this.activeDrag.currentY = e.clientY;
    this.dragGhost.style.left = `${e.clientX}px`;
    this.dragGhost.style.top = `${e.clientY}px`;

    const rect = this.activeDrag.sourceEl.getBoundingClientRect();
    const fromX = this.activeDrag.kind === 'clause' ? rect.right : rect.left;
    const fromY = rect.top + rect.height * 0.5;
    this.canvas.setDragTether({
      fromX,
      fromY,
      toX: e.clientX,
      toY: e.clientY,
      kind: this.activeDrag.kind,
    });

    this.highlightDropTarget(e.clientX, e.clientY);
  }

  private highlightDropTarget(x: number, y: number): void {
    const slots = document.querySelectorAll<HTMLElement>('.drop-slot');
    slots.forEach((s) => s.classList.remove('drag-over'));
    if (!this.activeDrag) return;

    const target = this.findDropSlotAt(x, y, this.activeDrag.kind);
    if (target) {
      target.classList.add('drag-over');
    }
  }

  private findDropSlotAt(
    x: number,
    y: number,
    kind: 'clause' | 'precedent'
  ): HTMLElement | null {
    const selector =
      kind === 'clause' ? '[data-slot="clause"]' : '[data-slot="precedent"]';
    const candidates = document.querySelectorAll<HTMLElement>(selector);
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (x >= r.left - 18 && x <= r.right + 18 && y >= r.top - 14 && y <= r.bottom + 14) {
        return el;
      }
    }
    return null;
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.activeDrag) return;
    const drag = this.activeDrag;
    this.cancelDrag();

    if (!drag.moved) {
      // Click-to-link fallback!
      if (drag.kind === 'clause') {
        this.toggleClauseLink(drag.id);
      } else {
        this.togglePrecedentLink(drag.id);
      }
      return;
    }

    // Check drop on slot or anywhere over the opinion draft card
    const opinionRect = document.getElementById('opinion-card')!.getBoundingClientRect();
    const droppedOnOpinion =
      e.clientX >= opinionRect.left - 16 &&
      e.clientX <= opinionRect.right + 16 &&
      e.clientY >= opinionRect.top - 16 &&
      e.clientY <= opinionRect.bottom + 16;

    const slot = this.findDropSlotAt(e.clientX, e.clientY, drag.kind);
    if (slot || droppedOnOpinion) {
      if (drag.kind === 'clause') {
        this.linkClause(drag.id);
      } else {
        const slotIdx = slot?.dataset.index ? Number(slot.dataset.index) : undefined;
        this.linkPrecedent(drag.id, slotIdx);
      }
    }
  }

  private cancelDrag(): void {
    this.activeDrag = null;
    this.dragGhost.style.display = 'none';
    this.canvas.setDragTether(null);
    document
      .querySelectorAll<HTMLElement>('.drop-slot.drag-over')
      .forEach((s) => s.classList.remove('drag-over'));
  }

  private getCurrentCase(): DocketCase {
    return DOCKET_CASES[Math.min(this.caseIndex, DOCKET_CASES.length - 1)];
  }

  private getRequiredPrecedentCount(): number {
    return this.getCurrentCase().expectedPrecedentIds.length;
  }

  private toggleClauseLink(clauseId: string): void {
    if (this.lastResult?.passed) return;
    if (this.draft.clauseId === clauseId) {
      this.draft.clauseId = null;
      this.audio.playUnlink();
    } else {
      this.linkClause(clauseId);
      return;
    }
    this.clearRemandBanner();
    this.renderDraft();
  }

  private linkClause(clauseId: string): void {
    if (this.lastResult?.passed) return;
    this.draft.clauseId = clauseId;
    this.audio.playLink();
    const r = this.slotClauseEl.getBoundingClientRect();
    this.canvas.triggerLinkSparkle(r.left + r.width * 0.5, r.top + r.height * 0.5);
    this.clearRemandBanner();
    this.renderDraft();
  }

  private togglePrecedentLink(precedentId: string): void {
    if (this.lastResult?.passed) return;
    const existingIdx = this.draft.precedentIds.indexOf(precedentId);
    if (existingIdx >= 0) {
      this.draft.precedentIds.splice(existingIdx, 1);
      this.audio.playUnlink();
      this.clearRemandBanner();
      this.renderDraft();
      return;
    }
    this.linkPrecedent(precedentId);
  }

  private linkPrecedent(precedentId: string, targetSlotIndex?: number): void {
    if (this.lastResult?.passed) return;
    const maxSlots = this.getRequiredPrecedentCount();
    const existingIdx = this.draft.precedentIds.indexOf(precedentId);
    if (existingIdx >= 0) return;

    if (
      typeof targetSlotIndex === 'number' &&
      targetSlotIndex >= 0 &&
      targetSlotIndex < maxSlots
    ) {
      this.draft.precedentIds[targetSlotIndex] = precedentId;
      // Compact any sparse holes if user dropped into slot 1 before slot 0
      this.draft.precedentIds = this.draft.precedentIds.filter(Boolean);
    } else if (this.draft.precedentIds.length < maxSlots) {
      this.draft.precedentIds.push(precedentId);
    } else {
      // Replace last slot so clicking a new book feels responsive
      this.draft.precedentIds[maxSlots - 1] = precedentId;
    }

    this.audio.playLink();
    const slotEls = this.precedentSlotsEl.querySelectorAll<HTMLElement>('.drop-slot');
    const lastSlot = slotEls[Math.min(this.draft.precedentIds.length - 1, slotEls.length - 1)];
    if (lastSlot) {
      const r = lastSlot.getBoundingClientRect();
      this.canvas.triggerLinkSparkle(r.left + r.width * 0.5, r.top + r.height * 0.5);
    }
    this.clearRemandBanner();
    this.renderDraft();
  }

  public selectMode(mode: GameMode): void {
    this.mode = mode;
    this.modeStandardBtn.classList.toggle('active', mode === 'standard');
    this.modeRushBtn.classList.toggle('active', mode === 'rush');
  }

  public startGame(mode?: GameMode): void {
    if (mode) this.selectMode(mode);
    this.screen = 'playing';
    this.paused = false;
    this.caseIndex = 0;
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.attemptsOnCurrent = 0;
    this.totalSubmissions = 0;
    this.firstTryPasses = 0;
    this.timeRemaining = RUSH_DURATION_SECONDS;
    this.lastTickSecond = -1;
    this.caseRecords = [];

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.appShell.classList.remove('hidden');

    this.hudModePill.textContent =
      this.mode === 'rush' ? 'DOCKET RUSH' : 'STANDARD REVIEW';
    this.hudModePill.classList.toggle('rush', this.mode === 'rush');

    this.audio.playPaper();
    this.loadCase(0);
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    const c = this.getCurrentCase();
    this.attemptsOnCurrent = 0;
    this.lastResult = null;
    this.hintVisible = false;
    this.draft = {
      clauseId: null,
      precedentIds: [],
      verdict: null,
      rationaleId: null,
    };

    // Deterministic alternating order for Majority vs. Dissenting so players read carefully
    this.currentRationaleOrder =
      index % 2 === 1 ? [c.rationales[1], c.rationales[0]] : [c.rationales[0], c.rationales[1]];

    this.docketNumberEl.textContent = c.docketNumber;
    this.statuteNameEl.textContent = c.statuteName;
    this.caseTitleEl.textContent = c.title;
    this.statuteSummaryEl.textContent = c.summary;
    this.lowerRulingEl.textContent = `Lower Court: ${c.lowerCourtRuling}`;
    this.hintInlineEl.textContent = `Bench Hint: ${c.hint}`;
    this.hintInlineEl.classList.remove('visible');

    const precCount = c.expectedPrecedentIds.length;
    this.requiredCountLabel.textContent = `1 Clause • ${precCount} Precedent${
      precCount > 1 ? 's' : ''
    }`;

    this.stampSealEl.classList.remove('visible', 'verified');
    this.feedbackBarEl.classList.remove('visible', 'pass', 'fail');

    this.renderDraft();
    this.updateHud();
  }

  private clearRemandBanner(): void {
    if (this.lastResult && !this.lastResult.passed) {
      this.lastResult = null;
      this.stampSealEl.classList.remove('visible', 'verified');
      this.feedbackBarEl.classList.remove('visible', 'pass', 'fail');
    }
  }

  private renderDraft(): void {
    const c = this.getCurrentCase();
    const maxSlots = c.expectedPrecedentIds.length;

    // 1. Clause Slot
    const clause = getClauseById(this.draft.clauseId);
    if (clause) {
      this.slotClauseEl.classList.add('filled');
      this.slotClauseEl.innerHTML = `
        <span class="slot-value">${clause.shortTitle}</span>
        <button class="slot-remove" type="button" aria-label="Remove clause">✕</button>
      `;
    } else {
      this.slotClauseEl.classList.remove('filled');
      this.slotClauseEl.innerHTML = `<span class="slot-placeholder">Drop or click a Clause</span>`;
    }

    // 2. Precedent Slots
    this.precedentSlotsEl.innerHTML = '';
    for (let i = 0; i < maxSlots; i++) {
      const slot = document.createElement('div');
      slot.className = 'drop-slot';
      slot.dataset.slot = 'precedent';
      slot.dataset.index = String(i);
      slot.tabIndex = 0;

      const precId = this.draft.precedentIds[i] ?? null;
      const prec = getPrecedentById(precId);
      if (prec) {
        slot.classList.add('filled');
        slot.innerHTML = `
          <span class="slot-value">${prec.name} (${prec.year})</span>
          <button class="slot-remove" type="button" aria-label="Remove precedent">✕</button>
        `;
        slot.addEventListener('click', () => {
          if (this.lastResult?.passed) return;
          this.draft.precedentIds.splice(i, 1);
          this.audio.playUnlink();
          this.clearRemandBanner();
          this.renderDraft();
        });
      } else {
        const placeholder =
          i === 0
            ? 'Drop or click Primary Precedent'
            : 'Drop or click Supremacy / Review Anchor';
        slot.innerHTML = `<span class="slot-placeholder">${placeholder}</span>`;
      }
      this.precedentSlotsEl.appendChild(slot);
    }

    // 3. Verdict buttons
    this.btnStrike.classList.toggle('selected-strike', this.draft.verdict === 'strike_down');
    this.btnUphold.classList.toggle('selected-uphold', this.draft.verdict === 'uphold');

    // 4. Rationale cards
    this.rationaleGridEl.innerHTML = '';
    this.currentRationaleOrder.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rationale-option';
      if (this.draft.rationaleId === opt.id) {
        btn.classList.add('selected');
      }
      const tag = idx === 0 ? 'Opinion Rationale A' : 'Opinion Rationale B';
      btn.innerHTML = `
        <div class="rationale-tag">${tag}</div>
        <div class="rationale-text">${opt.text}</div>
      `;
      btn.addEventListener('click', () => {
        if (this.lastResult?.passed) return;
        this.audio.unlockAndStartBgm();
        this.audio.playPaper();
        this.draft.rationaleId = opt.id;
        this.clearRemandBanner();
        this.renderDraft();
      });
      this.rationaleGridEl.appendChild(btn);
    });

    // 5. Highlight linked source cards on left/right panels
    this.clauseListEl
      .querySelectorAll<HTMLElement>('.clause-card')
      .forEach((el) => {
        el.classList.toggle('linked', el.dataset.clauseId === this.draft.clauseId);
      });

    this.precedentListEl
      .querySelectorAll<HTMLElement>('.book-card')
      .forEach((el) => {
        const id = el.dataset.precedentId ?? '';
        el.classList.toggle('linked', this.draft.precedentIds.includes(id));
      });

    // 6. Enable/disable Stamp & Submit button
    const ready =
      Boolean(this.draft.clauseId) &&
      this.draft.precedentIds.length === maxSlots &&
      Boolean(this.draft.verdict) &&
      Boolean(this.draft.rationaleId) &&
      !this.lastResult?.passed;
    this.btnSubmit.disabled = !ready;

    requestAnimationFrame(() => this.syncCanvasLinks());
  }

  private syncCanvasLinks(): void {
    if (this.screen !== 'playing') {
      this.canvas.setConnections([]);
      return;
    }

    const connections: LinkConnection[] = [];

    if (this.draft.clauseId) {
      const fromEl = this.clauseListEl.querySelector<HTMLElement>(
        `[data-clause-id="${this.draft.clauseId}"]`
      );
      if (fromEl) {
        connections.push({
          fromEl,
          toEl: this.slotClauseEl,
          kind: 'clause',
        });
      }
    }

    const precSlotEls = this.precedentSlotsEl.querySelectorAll<HTMLElement>('.drop-slot');
    this.draft.precedentIds.forEach((precId, idx) => {
      const fromEl = this.precedentListEl.querySelector<HTMLElement>(
        `[data-precedent-id="${precId}"]`
      );
      const toEl = precSlotEls[idx];
      if (fromEl && toEl) {
        connections.push({
          fromEl,
          toEl,
          kind: 'precedent',
        });
      }
    });

    this.canvas.setConnections(connections);
  }

  private submitOpinion(): void {
    if (this.screen !== 'playing' || this.btnSubmit.disabled) return;
    this.audio.unlockAndStartBgm();

    const currentCase = this.getCurrentCase();
    this.attemptsOnCurrent += 1;
    this.totalSubmissions += 1;

    const result = verifyOpinionDraft(
      currentCase,
      this.draft,
      this.attemptsOnCurrent,
      this.streak
    );
    this.lastResult = result;

    // Tactile Rubber Stamp Slam!
    this.audio.playStamp();
    navigator.vibrate?.(result.passed ? 18 : [20, 40, 20]);

    const opinionRect = document.getElementById('opinion-card')!.getBoundingClientRect();
    this.canvas.triggerStampEffect(
      opinionRect.left + opinionRect.width * 0.5,
      opinionRect.top + opinionRect.height * 0.46,
      result.passed
    );

    this.stampSealMainEl.textContent = result.stampText;
    this.stampSealSubEl.textContent = result.stampSubtext;
    this.stampSealEl.classList.remove('visible');
    void this.stampSealEl.offsetWidth; // restart slam animation
    this.stampSealEl.classList.add('visible');
    this.stampSealEl.classList.toggle('verified', result.passed);

    this.feedbackHeadlineEl.textContent = result.headline;
    this.feedbackTextEl.textContent = result.explanation;
    this.feedbackBarEl.classList.add('visible');
    this.feedbackBarEl.classList.toggle('pass', result.passed);
    this.feedbackBarEl.classList.toggle('fail', !result.passed);

    if (result.passed) {
      this.score += result.pointsAwarded;
      const passedFirstTry = this.attemptsOnCurrent === 1;
      if (passedFirstTry) {
        this.firstTryPasses += 1;
        this.streak += 1;
        if (this.mode === 'rush') {
          this.timeRemaining = Math.min(
            RUSH_DURATION_SECONDS,
            this.timeRemaining + RUSH_BONUS_SECONDS
          );
        }
      } else {
        this.streak = 0;
      }

      this.caseRecords.push({
        caseId: currentCase.id,
        title: currentCase.title,
        attempts: this.attemptsOnCurrent,
        passedFirstTry,
        points: result.pointsAwarded,
      });

      this.btnFeedbackNext.textContent =
        this.caseIndex + 1 < DOCKET_CASES.length
          ? 'Next Docket Case →'
          : 'View Clerk Summary →';

      setTimeout(() => this.audio.playVerified(), 140);
    } else {
      this.streak = 0;
      this.btnFeedbackNext.textContent = 'Revise Draft';
      setTimeout(() => this.audio.playRemanded(), 140);
    }

    this.btnSubmit.disabled = true;
    this.updateHud();
  }

  private advanceCase(): void {
    this.audio.playPaper();
    if (this.caseIndex + 1 < DOCKET_CASES.length) {
      this.loadCase(this.caseIndex + 1);
    } else {
      this.finishDocket(false);
    }
  }

  private finishDocket(timedOut: boolean): void {
    this.screen = 'gameover';
    this.canvas.setConnections([]);

    // Speed bonus in Docket Rush if completed before deadline
    if (!timedOut && this.mode === 'rush') {
      this.score += Math.round(this.timeRemaining * 4);
    }

    const accuracy = this.computeAccuracy();
    const verifiedCount = this.caseRecords.length;

    if (this.mode === 'standard') {
      this.saveData.bestScoreStandard = Math.max(
        this.saveData.bestScoreStandard,
        this.score
      );
    } else {
      this.saveData.bestScoreRush = Math.max(this.saveData.bestScoreRush, this.score);
    }
    this.saveData.bestAccuracy = Math.max(this.saveData.bestAccuracy, accuracy);
    if (!timedOut) {
      this.saveData.docketsCompleted += 1;
    }
    this.persistSave();

    const rank = this.computeRank(verifiedCount, accuracy, timedOut);
    this.summaryKickerEl.textContent = timedOut
      ? 'Filing Deadline Expired'
      : `Docket Adjourned • ${rank}`;
    this.summaryTitleEl.textContent = timedOut
      ? 'Daily Filing Deadline Reached'
      : 'Clerk Performance Summary';
    this.summarySubtitleEl.textContent = timedOut
      ? `The chambers clock closed with ${verifiedCount} of ${DOCKET_CASES.length} opinions verified. Review your precedent chains and try again!`
      : `You verified all ${verifiedCount} appellate opinions under ${
          this.mode === 'rush' ? 'Docket Rush' : 'Standard Review'
        } and earned the distinction of ${rank}.`;

    this.sumScoreEl.textContent = String(this.score);
    this.sumAccuracyEl.textContent = `${accuracy}%`;
    this.sumVerifiedEl.textContent = `${verifiedCount}/${DOCKET_CASES.length}`;

    this.summaryListEl.innerHTML = '';
    for (const c of DOCKET_CASES) {
      const rec = this.caseRecords.find((r) => r.caseId === c.id);
      const row = document.createElement('div');
      row.className = 'summary-row';
      const status = rec
        ? rec.passedFirstTry
          ? `✓ Verified (1st try • +${rec.points})`
          : `✓ Verified (${rec.attempts} tries • +${rec.points})`
        : '— Pending';
      row.innerHTML = `<span><strong>${c.docketNumber}</strong> ${c.title}</span><span>${status}</span>`;
      this.summaryListEl.appendChild(row);
    }

    this.btnSwitchMode.textContent =
      this.mode === 'standard' ? 'Try Docket Rush (3:00)' : 'Switch to Standard Review';

    this.summaryOverlay.classList.remove('hidden');
  }

  private computeAccuracy(): number {
    if (this.totalSubmissions === 0) return 100;
    return Math.round((this.caseRecords.length / this.totalSubmissions) * 100);
  }

  private computeRank(verified: number, accuracy: number, timedOut: boolean): string {
    if (timedOut || verified < DOCKET_CASES.length) return 'Junior Appellate Clerk';
    if (accuracy >= 95) return 'Chief Appellate Clerk';
    if (accuracy >= 75) return 'Senior Judicial Clerk';
    return 'Associate Law Clerk';
  }

  private updateHud(): void {
    this.hudCase.textContent = `${Math.min(this.caseIndex + 1, DOCKET_CASES.length)}/${
      DOCKET_CASES.length
    }`;
    this.hudScore.textContent = String(this.score);
    this.hudAccuracy.textContent = `${this.computeAccuracy()}%`;

    if (this.mode === 'rush') {
      const secs = Math.max(0, Math.ceil(this.timeRemaining));
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      this.hudTimer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      this.hudTimerChip.classList.toggle('timer-urgent', secs <= 20 && this.screen === 'playing');
    } else {
      this.hudTimer.textContent = 'UNTIMED';
      this.hudTimerChip.classList.remove('timer-urgent');
    }
  }

  private stepSimulation(dt: number): void {
    this.canvas.step(dt);

    if (
      this.screen === 'playing' &&
      !this.paused &&
      this.mode === 'rush' &&
      !this.lastResult?.passed
    ) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      const secInt = Math.ceil(this.timeRemaining);
      if (secInt !== this.lastTickSecond) {
        this.lastTickSecond = secInt;
        this.updateHud();
        if (secInt > 0 && secInt <= 15) {
          this.audio.playTick();
        }
      }
      if (this.timeRemaining <= 0) {
        this.audio.playRemanded();
        this.finishDocket(true);
      }
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.stepSimulation(dt);
    this.canvas.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          mode: self.mode,
          score: self.score,
          lives: self.lives,
          caseIndex: self.caseIndex,
          totalCases: DOCKET_CASES.length,
          accuracy: self.computeAccuracy(),
          timeRemaining: Math.round(self.timeRemaining * 10) / 10,
          draft: {
            clauseId: self.draft.clauseId,
            precedentIds: [...self.draft.precedentIds],
            verdict: self.draft.verdict,
            rationaleId: self.draft.rationaleId,
          },
          lastResult: self.lastResult,
          player: {
            rank: self.computeRank(
              self.caseRecords.length,
              self.computeAccuracy(),
              self.screen === 'gameover' && self.caseRecords.length < DOCKET_CASES.length
            ),
            verifiedCount: self.caseRecords.length,
            streak: self.streak,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.canvas.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      selectMode(mode: GameMode) {
        self.selectMode(mode);
      },
      startGame(mode?: GameMode) {
        self.startGame(mode);
      },
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }
  new MarbleDocketGame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}

import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from '../audio';
import { AmbientCanvas } from '../canvas/AmbientCanvas';
import { drawBusinessCycleWave } from '../canvas/CycleWaveChart';
import {
  formatBillions,
  generateQuarter,
  INITIAL_HISTORY,
} from '../data/economics';
import type {
  AuditLogEntry,
  CyclePhase,
  GameHandle,
  GdpCategory,
  LedgerAssists,
  PublicGameState,
  QuarterData,
  QuarterHistoryPoint,
  QuarterStage,
  ReceiptItem,
  SaveData,
  ScreenMode,
  UnemploymentType,
} from '../types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  quartersCertified: 0,
};

const BIN_META: Array<{
  cat: GdpCategory;
  key: string;
  code: string;
  name: string;
  sub: string;
  color: string;
}> = [
  { cat: 'C', key: '1', code: 'C', name: 'Consumption', sub: 'Household goods & services', color: '#38bdf8' },
  { cat: 'I', key: '2', code: 'I', name: 'Investment', sub: 'Capital, housing, inventory', color: '#34d399' },
  { cat: 'G', key: '3', code: 'G', name: 'Government', sub: 'Public goods & payroll', color: '#fbbf24' },
  { cat: 'NX', key: '4', code: 'NX', name: 'Net Exports', sub: 'Exports (+X) & Imports (-M)', color: '#a78bfa' },
  { cat: 'EXCLUDED', key: '5', code: 'EX', name: 'Excluded', sub: 'Intermediate, used, transfers', color: '#fb7185' },
];

const PHASE_META: Array<{ id: CyclePhase; label: string; hint: string }> = [
  { id: 'expansion', label: 'Expansion', hint: 'Rising Real GDP & hiring' },
  { id: 'peak', label: 'Peak', hint: 'Cycle high & overheating' },
  { id: 'contraction', label: 'Contraction', hint: 'Falling Real GDP (Recession)' },
  { id: 'trough', label: 'Trough', hint: 'Cycle floor before recovery' },
];

const LABOR_META: Array<{ id: UnemploymentType; label: string; hint: string }> = [
  { id: 'frictional', label: 'Frictional', hint: 'Between jobs / new grad' },
  { id: 'structural', label: 'Structural', hint: 'Skills obsolete / tech shift' },
  { id: 'cyclical', label: 'Cyclical', hint: 'Downturn / recession layoffs' },
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GameController {
  private readonly root: HTMLElement;
  private readonly ambient: AmbientCanvas;
  private readonly audio: ObservatoryAudio;

  private screen: ScreenMode = 'title';
  private stage: QuarterStage = 'sort';
  private paused = false;
  private animTime = 0;
  private rafId = 0;
  private lastFrameMs = 0;

  private save: SaveData = { ...DEFAULT_SAVE };
  private unsubscribeAutoSave: (() => void) | null = null;

  // Run state
  private quarterIndex = 1;
  private currentQuarter: QuarterData;
  private history: QuarterHistoryPoint[] = [...INITIAL_HISTORY];
  private score = 0;
  private lives = 3;
  private streak = 0;
  private quartersCertifiedRun = 0;

  // Stage 1: Receipt sorting
  private receiptCursor = 0;
  private tallies: Record<'C' | 'I' | 'G' | 'NX', number> = { C: 0, I: 0, G: 0, NX: 0 };
  private excludedCount = 0;
  private auditLog: AuditLogEntry[] = [];
  private quarterCorrectOps = 0;
  private quarterTotalOps = 0;
  private feedbackText = 'Audit each transaction into C, I, G, NX, or Excluded.';
  private feedbackTone: 'neutral' | 'ok' | 'err' | 'warn' = 'neutral';

  // Stage 2: Deflator
  private deflatorValue = 500;
  private deflatorCorrect = false;

  // Stage 3: Diagnosis
  private selectedPhase: CyclePhase | null = null;
  private selectedLabor: UnemploymentType | null = null;
  private phaseCorrect = false;
  private laborCorrect = false;
  private lastQuarterAccuracy = 100;
  private lastQuarterPoints = 0;
  private newlyUnlockedAssist: string | null = null;

  // Drag state
  private dragActive = false;
  private dragGhost: HTMLElement | null = null;
  private hoveredBin: HTMLElement | null = null;

  // Cached chart canvas for 60fps wave animation
  private activeWaveCanvas: HTMLCanvasElement | null = null;

  constructor(root: HTMLElement, bgCanvas: HTMLCanvasElement) {
    this.root = root;
    this.ambient = new AmbientCanvas(bgCanvas);
    this.audio = new ObservatoryAudio();
    this.currentQuarter = generateQuarter(1, this.getAssists());
    this.bindGlobalEvents();
  }

  public async init(): Promise<void> {
    await this.hydrateSave();
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        macro_pulse_save: this.buildSaveSnapshot(),
      }),
      { intervalMs: 12000 }
    );
    this.render();
    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('macro_pulse_save', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.save = {
          schemaVersion: 1,
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          bestStreak: Number.isFinite(raw.bestStreak) ? Number(raw.bestStreak) : 0,
          quartersCertified: Number.isFinite(raw.quartersCertified)
            ? Number(raw.quartersCertified)
            : 0,
        };
      }
    } catch {
      this.save = { ...DEFAULT_SAVE };
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.save.highScore, this.score),
      bestStreak: Math.max(this.save.bestStreak, this.streak),
      quartersCertified: this.save.quartersCertified,
    };
  }

  private persistSave(): void {
    this.save = this.buildSaveSnapshot();
    void saveState('macro_pulse_save', this.save);
  }

  public getAssists(): LedgerAssists {
    return {
      autoScanner: this.streak >= 1,
      doubleCountShield: this.streak >= 2,
      cpiCalibrator: this.streak >= 3,
    };
  }

  private countAssists(): number {
    const a = this.getAssists();
    return Number(a.autoScanner) + Number(a.doubleCountShield) + Number(a.cpiCalibrator);
  }

  private getCurrentAccuracyPct(): number {
    if (this.quarterTotalOps === 0) return 100;
    return Math.round((this.quarterCorrectOps / this.quarterTotalOps) * 100);
  }

  public getPublicState(): PublicGameState {
    const receiptsRemaining =
      this.stage === 'sort'
        ? Math.max(0, this.currentQuarter.receipts.length - this.receiptCursor)
        : 0;
    return {
      screen: this.screen,
      stage: this.stage,
      quarterIndex: this.quarterIndex,
      quarterLabel: this.currentQuarter.label,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      accuracyPct: this.getCurrentAccuracyPct(),
      receiptsRemaining,
      nominalGdp: this.tallies.C + this.tallies.I + this.tallies.G + this.tallies.NX,
      realGdp: this.currentQuarter.realGdp,
      player: {
        assistsUnlocked: this.countAssists(),
        quartersCertified: this.quartersCertifiedRun,
      },
    };
  }

  public createHandle(): GameHandle {
    const controller = this;
    return {
      get state() {
        return controller.getPublicState();
      },
      sim: (seconds: number) => this.sim(seconds),
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startAudit: () => this.startNewRun(),
      sortCurrentReceipt: (cat: GdpCategory) => this.handleSort(cat),
      resolveAnomaly: (fix: boolean) => this.handleAnomalyChoice(fix),
      lockRealGdp: (val?: number) => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          this.deflatorValue = Math.round(val);
        }
        this.handleLockRealGdp();
      },
      selectDiagnosis: (unemployment: UnemploymentType, phase: CyclePhase) => {
        this.selectedLabor = unemployment;
        this.selectedPhase = phase;
        this.render();
      },
      submitQuarterReport: () => this.handleSubmitQuarter(),
      nextQuarter: () => this.advanceToNextQuarter(),
    };
  }

  private bindGlobalEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private readonly onResize = (): void => {
    this.ambient.resize();
    this.renderWaveIfPresent();
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (key === 'm') {
      this.toggleMute();
      return;
    }

    if (this.screen === 'title') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (this.screen === 'gameover') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (this.stage === 'sort') {
      const curr = this.getActiveReceipt();
      if (curr?.anomaly && !curr.anomaly.resolved) {
        if (key === 'f' || key === 'enter') {
          e.preventDefault();
          this.handleAnomalyChoice(true);
        }
        return;
      }
      if (key === '1') this.handleSort('C');
      else if (key === '2') this.handleSort('I');
      else if (key === '3') this.handleSort('G');
      else if (key === '4') this.handleSort('NX');
      else if (key === '5') this.handleSort('EXCLUDED');
    } else if (this.stage === 'deflate') {
      if (key === 'arrowleft') {
        this.adjustDeflator(-5);
      } else if (key === 'arrowright') {
        this.adjustDeflator(5);
      } else if (key === 'enter') {
        e.preventDefault();
        this.handleLockRealGdp();
      }
    } else if (this.stage === 'diagnose') {
      if (key === 'enter' && this.selectedPhase && this.selectedLabor) {
        e.preventDefault();
        this.handleSubmitQuarter();
      }
    } else if (this.stage === 'summary') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.advanceToNextQuarter();
      }
    }
  };

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - this.lastFrameMs) / 1000, 0.1);
      this.lastFrameMs = now;
      if (!this.paused) {
        this.stepVisuals(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepVisuals(dt);
    }
  }

  private stepVisuals(dt: number): void {
    this.animTime += dt;
    this.ambient.step(dt);
    this.ambient.render();
    this.renderWaveIfPresent();
  }

  private renderWaveIfPresent(): void {
    if (!this.activeWaveCanvas || !document.contains(this.activeWaveCanvas)) {
      this.activeWaveCanvas = null;
      return;
    }
    if (this.screen === 'title') {
      drawBusinessCycleWave(this.activeWaveCanvas, {
        points: [],
        animatedTime: this.animTime,
        previewMode: true,
      });
    } else if (this.stage === 'diagnose' || this.stage === 'summary') {
      drawBusinessCycleWave(this.activeWaveCanvas, {
        points: this.history.slice(-6),
        potentialGdp: this.currentQuarter.potentialGdp,
        highlightLast: true,
        animatedTime: this.animTime,
      });
    }
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    const btn = this.root.querySelector<HTMLButtonElement>('#btn-mute');
    if (btn) {
      btn.textContent = this.audio.isMuted() ? '🔇' : '🔊';
      btn.setAttribute('aria-label', this.audio.isMuted() ? 'Unmute audio' : 'Mute audio');
    }
  }

  public startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.screen = 'playing';
    this.quarterIndex = 1;
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.quartersCertifiedRun = 0;
    this.history = [...INITIAL_HISTORY];
    this.setupQuarter(1);
  }

  private setupQuarter(qIndex: number): void {
    this.quarterIndex = qIndex;
    this.currentQuarter = generateQuarter(qIndex, this.getAssists());
    this.stage = 'sort';
    this.receiptCursor = 0;
    this.tallies = { C: 0, I: 0, G: 0, NX: 0 };
    this.excludedCount = 0;
    this.auditLog = [];
    this.quarterCorrectOps = 0;
    this.quarterTotalOps = 0;
    this.selectedPhase = null;
    this.selectedLabor = null;
    this.newlyUnlockedAssist = null;
    this.feedbackText = `Quarter ${this.currentQuarter.label} opened — sort 6 receipts to compute Nominal GDP.`;
    this.feedbackTone = 'neutral';
    this.render();
  }

  private getActiveReceipt(): ReceiptItem | null {
    return this.currentQuarter.receipts[this.receiptCursor] ?? null;
  }

  public handleAnomalyChoice(fix: boolean): void {
    const receipt = this.getActiveReceipt();
    if (!receipt?.anomaly || receipt.anomaly.resolved) return;

    this.audio.unlockAndStartBgm();
    receipt.anomaly.resolved = true;
    receipt.anomaly.resolvedCorrectly = fix;
    this.quarterTotalOps++;

    if (fix) {
      this.quarterCorrectOps++;
      this.score += 75;
      this.audio.play('register', 1.15);
      this.feedbackText = `✓ Anomaly corrected! Receipt restored to ${formatBillions(receipt.amount)}. Now sort it.`;
      this.feedbackTone = 'ok';
      this.auditLog.unshift({
        text: `✓ Spot-check passed (+75 pts): Fixed ${receipt.code} to ${formatBillions(receipt.amount)}`,
        ok: true,
      });
      this.ambient.spawnBurst(window.innerWidth * 0.45, window.innerHeight * 0.45, '#fbbf24', 18);
    } else {
      this.audio.play('error');
      this.feedbackText = `✗ Anomaly missed! Auto-audit restored ${receipt.code} to ${formatBillions(receipt.amount)}.`;
      this.feedbackTone = 'err';
      this.auditLog.unshift({
        text: `✗ Missed ${receipt.anomaly.title} on ${receipt.code} — auto-restored.`,
        ok: false,
      });
    }
    this.render();
  }

  public handleSort(chosen: GdpCategory, binEl?: HTMLElement | null): void {
    if (this.screen !== 'playing' || this.stage !== 'sort') return;
    const receipt = this.getActiveReceipt();
    if (!receipt) return;

    if (receipt.anomaly && !receipt.anomaly.resolved) {
      this.audio.play('anomaly');
      this.feedbackText = '⚠ Resolve the active telemetry anomaly before sorting this receipt!';
      this.feedbackTone = 'warn';
      this.render();
      return;
    }

    this.audio.unlockAndStartBgm();
    const isCorrect = chosen === receipt.category;
    this.quarterTotalOps++;

    // Always log the true category to tallies so Nominal GDP is accurate for Stage 2
    if (receipt.category === 'EXCLUDED') {
      this.excludedCount++;
    } else {
      this.tallies[receipt.category] += receipt.amount;
    }

    const binRect = binEl?.getBoundingClientRect();
    const burstX = binRect ? binRect.left + binRect.width / 2 : window.innerWidth * 0.5;
    const burstY = binRect ? binRect.top + binRect.height / 2 : window.innerHeight * 0.8;

    if (isCorrect) {
      this.quarterCorrectOps++;
      this.score += 100;
      this.audio.play('register');
      const binColor = BIN_META.find((b) => b.cat === chosen)?.color ?? '#34d399';
      this.ambient.spawnBurst(burstX, burstY, binColor, 20);
      const valTag =
        receipt.category === 'EXCLUDED'
          ? 'Excluded (not counted)'
          : `${formatBillions(receipt.amount, true)} → ${receipt.category}`;
      this.feedbackText = `✓ ${valTag} — ${receipt.reason}`;
      this.feedbackTone = 'ok';
      this.auditLog.unshift({
        text: `✓ ${receipt.code} (${receipt.category}): ${valTag}`,
        ok: true,
      });
    } else {
      this.audio.play('error');
      this.feedbackText = `✗ Belongs in ${receipt.category}: ${receipt.reason}`;
      this.feedbackTone = 'err';
      this.auditLog.unshift({
        text: `✗ ${receipt.code}: Sent to ${chosen}, belongs in ${receipt.category}.`,
        ok: false,
      });
    }

    this.receiptCursor++;

    // Check if next receipt has an anomaly -> play alert chime
    const nextReceipt = this.getActiveReceipt();
    if (nextReceipt?.anomaly && !nextReceipt.anomaly.resolved) {
      this.audio.play('anomaly');
    }

    if (this.receiptCursor >= this.currentQuarter.receipts.length) {
      // Transition to Stage 2: CPI Deflator
      this.stage = 'deflate';
      // Start slider at Nominal GDP so the player visually pulls it down (deflates it!)
      this.deflatorValue = this.currentQuarter.nominalGdp;
      this.feedbackText = `Nominal GDP tallied at ${formatBillions(this.currentQuarter.nominalGdp)}. Deflate using CPI ${this.currentQuarter.cpi}.`;
      this.feedbackTone = 'neutral';
    }

    this.render();
  }

  private adjustDeflator(delta: number): void {
    const min = Math.max(150, Math.round(this.currentQuarter.realGdp * 0.65));
    const max = Math.round(this.currentQuarter.nominalGdp * 1.25);
    this.deflatorValue = Math.max(min, Math.min(max, this.deflatorValue + delta));
    this.audio.play('tick');
    this.updateDeflatorReadoutDom();
  }

  private updateDeflatorReadoutDom(): void {
    const valEl = this.root.querySelector<HTMLElement>('#deflator-val');
    const slider = this.root.querySelector<HTMLInputElement>('#deflator-slider');
    const realBar = this.root.querySelector<HTMLElement>('#bar-real-fill');
    const realBarLabel = this.root.querySelector<HTMLElement>('#bar-real-label');
    if (valEl) valEl.textContent = formatBillions(this.deflatorValue);
    if (slider) slider.value = String(this.deflatorValue);
    const maxRef = Math.max(this.currentQuarter.nominalGdp, this.deflatorValue, 1);
    const pct = Math.min(100, Math.max(8, Math.round((this.deflatorValue / maxRef) * 100)));
    if (realBar) realBar.style.width = `${pct}%`;
    if (realBarLabel) realBarLabel.textContent = formatBillions(this.deflatorValue);

    this.root.querySelectorAll<HTMLButtonElement>('.chip-btn').forEach((btn) => {
      const chipVal = Number(btn.dataset.val);
      btn.classList.toggle('selected', chipVal === this.deflatorValue);
    });
  }

  public handleLockRealGdp(): void {
    if (this.screen !== 'playing' || this.stage !== 'deflate') return;
    this.audio.unlockAndStartBgm();

    const exact = this.currentQuarter.realGdp;
    const isCorrect = Math.abs(this.deflatorValue - exact) <= 2;
    this.deflatorCorrect = isCorrect;
    this.quarterTotalOps++;

    if (isCorrect) {
      this.quarterCorrectOps++;
      this.score += 180;
      this.audio.play('lock');
      this.ambient.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, '#34d399', 26);
      this.feedbackText = `✓ Real GDP locked at ${formatBillions(exact)}! Inflation distortion stripped out.`;
      this.feedbackTone = 'ok';
    } else {
      this.audio.play('error');
      this.feedbackText = `✗ Computed ${formatBillions(this.deflatorValue)}, exact Real GDP is ${formatBillions(exact)} ((${this.currentQuarter.nominalGdp} ÷ ${this.currentQuarter.cpi}) × 100).`;
      this.feedbackTone = 'err';
    }

    // Plot this quarter onto the Business-Cycle Wave history
    this.history.push({
      label: this.currentQuarter.label,
      realGdp: this.currentQuarter.realGdp,
      nominalGdp: this.currentQuarter.nominalGdp,
      cpi: this.currentQuarter.cpi,
      phase: this.currentQuarter.phase,
    });

    this.stage = 'diagnose';
    this.render();
  }

  public handleSubmitQuarter(): void {
    if (this.screen !== 'playing' || this.stage !== 'diagnose') return;
    if (!this.selectedPhase || !this.selectedLabor) return;

    this.audio.unlockAndStartBgm();
    this.phaseCorrect = this.selectedPhase === this.currentQuarter.phase;
    this.laborCorrect = this.selectedLabor === this.currentQuarter.unemployment.type;

    this.quarterTotalOps += 2;
    let bonusPts = 0;
    if (this.phaseCorrect) {
      this.quarterCorrectOps++;
      bonusPts += 150;
    }
    if (this.laborCorrect) {
      this.quarterCorrectOps++;
      bonusPts += 150;
    }

    const acc = this.getCurrentAccuracyPct();
    this.lastQuarterAccuracy = acc;

    const prevAssists = this.countAssists();

    if (acc >= 80) {
      this.streak++;
      bonusPts += this.streak * 50;
      this.quartersCertifiedRun++;
      this.save.quartersCertified++;
      this.audio.play('certify');
      this.ambient.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.4, '#38bdf8', 32);
    } else if (acc >= 50) {
      this.streak = 0;
      this.quartersCertifiedRun++;
      this.save.quartersCertified++;
      this.audio.play('lock');
    } else {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.audio.play('error');
    }

    this.score += bonusPts;
    this.lastQuarterPoints = bonusPts;

    const newAssists = this.countAssists();
    this.newlyUnlockedAssist = null;
    if (newAssists > prevAssists) {
      if (this.streak === 1) this.newlyUnlockedAssist = 'Auto-Flag Scanner Unlocked (highlights Excluded keywords)';
      else if (this.streak === 2) this.newlyUnlockedAssist = 'Double-Count Shield Unlocked (auto-tags 1 Excluded item/Q)';
      else if (this.streak === 3) this.newlyUnlockedAssist = 'CPI Pre-Calibrator Unlocked (displays target Real GDP band)';
    }

    this.persistSave();

    this.feedbackText =
      acc >= 50
        ? `✓ ${this.currentQuarter.label} report certified (${acc}% accuracy). Ready for next quarter.`
        : `⚠ ${this.currentQuarter.label} accuracy below 50% — Bureau Integrity seal lost.`;
    this.feedbackTone = acc >= 50 ? 'ok' : 'err';

    if (this.lives <= 0) {
      this.screen = 'gameover';
    } else {
      this.stage = 'summary';
    }
    this.render();
  }

  public advanceToNextQuarter(): void {
    if (this.screen !== 'playing') return;
    this.audio.play('click');
    this.setupQuarter(this.quarterIndex + 1);
  }

  // ================= POINTER DRAG & DROP =================
  private startReceiptDrag(e: PointerEvent, cardEl: HTMLElement): void {
    const receipt = this.getActiveReceipt();
    if (!receipt || (receipt.anomaly && !receipt.anomaly.resolved)) return;
    if ((e.target as HTMLElement)?.closest('button')) return;

    this.audio.unlockAndStartBgm();
    this.dragActive = true;

    const ghost = cardEl.cloneNode(true) as HTMLElement;
    ghost.classList.add('dragging');
    ghost.style.left = `${e.clientX - 170}px`;
    ghost.style.top = `${e.clientY - 56}px`;
    document.body.appendChild(ghost);
    this.dragGhost = ghost;
    cardEl.style.opacity = '0.35';
  }

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (!this.dragActive || !this.dragGhost) return;
    this.dragGhost.style.left = `${e.clientX - 170}px`;
    this.dragGhost.style.top = `${e.clientY - 56}px`;

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const bin = el?.closest<HTMLElement>('.bin-btn') ?? null;
    if (this.hoveredBin && this.hoveredBin !== bin) {
      this.hoveredBin.classList.remove('drop-hover');
    }
    this.hoveredBin = bin;
    if (bin) {
      bin.classList.add('drop-hover');
    }
  };

  private readonly onPointerUp = (): void => {
    if (!this.dragActive) return;
    this.dragActive = false;

    const targetBin = this.hoveredBin;
    if (targetBin) {
      targetBin.classList.remove('drop-hover');
    }
    this.hoveredBin = null;

    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }

    const origCard = this.root.querySelector<HTMLElement>('#active-receipt-card');
    if (origCard) {
      origCard.style.opacity = '1';
    }

    if (targetBin) {
      const cat = targetBin.dataset.cat as GdpCategory | undefined;
      if (cat) {
        this.handleSort(cat, targetBin);
      }
    }
  };

  // ================= RENDERING =================
  private render(): void {
    this.activeWaveCanvas = null;

    if (this.screen === 'title') {
      this.renderTitle();
    } else if (this.screen === 'gameover') {
      this.renderGameOver();
    } else {
      this.renderGameplay();
    }

    this.renderWaveIfPresent();
  }

  private renderTitle(): void {
    const hasRecords = this.save.highScore > 0 || this.save.quartersCertified > 0;
    this.root.innerHTML = `
      <div class="title-screen">
        <div class="title-card">
          <div class="title-header-row">
            <img class="bureau-emblem" src="assets/sprites/bureau_emblem.png" alt="National Statistics Bureau Emblem" />
            <div class="title-headings">
              <div class="title-kicker">National Statistics Bureau • Telemetry Deck</div>
              <h1 class="title-main">MACRO PULSE OBSERVATORY</h1>
            </div>
          </div>

          <p class="title-sub">
            Step into the Chief Statistician console. Audit raw transactions into C, I, G, and Net Exports,
            strip inflation with the CPI Deflator, and diagnose each quarter’s business cycle.
          </p>

          <div class="title-wave-wrap">
            <canvas id="title-wave-canvas"></canvas>
          </div>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. Audit Receipts</strong>
              <span>Sort C, I, G, NX &amp; filter Excluded double-counts.</span>
            </div>
            <div class="pillar-chip">
              <strong>2. Deflate CPI</strong>
              <span>Convert Nominal GDP into Real GDP accurately.</span>
            </div>
            <div class="pillar-chip">
              <strong>3. Diagnose Cycle</strong>
              <span>Read the Real GDP wave &amp; classify unemployment.</span>
            </div>
          </div>

          ${
            hasRecords
              ? `<div class="title-records">
                  <span>Best Score: <b>${this.save.highScore.toLocaleString('en-US')}</b></span>
                  <span>Best Streak: <b>${this.save.bestStreak}Q</b></span>
                  <span>Certified Quarters: <b>${this.save.quartersCertified}</b></span>
                </div>`
              : ''
          }

          <button id="btn-start-audit" class="btn-primary" type="button">BEGIN AUDIT</button>
        </div>
      </div>
    `;

    this.activeWaveCanvas = this.root.querySelector<HTMLCanvasElement>('#title-wave-canvas');
    this.root.querySelector('#btn-start-audit')?.addEventListener('click', () => {
      this.startNewRun();
    });
  }

  private renderTopHud(): string {
    const step1 = this.stage === 'sort' ? 'active' : 'done';
    const step2 = this.stage === 'deflate' ? 'active' : this.stage === 'sort' ? '' : 'done';
    const step3 = this.stage === 'diagnose' ? 'active' : this.stage === 'summary' ? 'done' : '';

    const sealsHtml = [0, 1, 2]
      .map((i) => `<span class="seal-dot ${i < this.lives ? '' : 'lost'}" title="Bureau Integrity Seal"></span>`)
      .join('');

    return `
      <header class="top-hud">
        <div class="hud-left">
          <img class="hud-emblem" src="assets/sprites/bureau_emblem.png" alt="" />
          <div class="hud-quarter">${escapeHtml(this.currentQuarter.label)}</div>
          <div class="stage-stepper">
            <span class="step-pill ${step1}">1. RECEIPTS</span>
            <span class="step-pill ${step2}">2. CPI DEFLATOR</span>
            <span class="step-pill ${step3}">3. CYCLE &amp; LABOR</span>
          </div>
        </div>
        <div class="hud-right">
          <div class="hud-metric">
            <span class="hud-metric-label">Score</span>
            <span class="hud-metric-val cyan">${this.score.toLocaleString('en-US')}</span>
          </div>
          <div class="hud-metric">
            <span class="hud-metric-label">Accuracy</span>
            <span class="hud-metric-val emerald">${this.getCurrentAccuracyPct()}%</span>
          </div>
          <div class="hud-metric">
            <span class="hud-metric-label">Streak</span>
            <span class="hud-metric-val amber">${this.streak}Q</span>
          </div>
          <div class="seals-wrap" aria-label="Bureau Integrity: ${this.lives} of 3">
            ${sealsHtml}
          </div>
          <button id="btn-mute" class="btn-icon" type="button" aria-label="${this.audio.isMuted() ? 'Unmute audio' : 'Mute audio'}">
            ${this.audio.isMuted() ? '🔇' : '🔊'}
          </button>
        </div>
      </header>
    `;
  }

  private renderAssistBar(): string {
    const a = this.getAssists();
    const feedbackCls = this.feedbackTone === 'neutral' ? '' : this.feedbackTone;
    return `
      <div class="assist-bar">
        <div class="assist-badges">
          <span class="assist-tag ${a.autoScanner ? '' : 'locked'}">
            ${a.autoScanner ? '✓ Scanner' : '🔒 Scanner (1Q)'}
          </span>
          <span class="assist-tag ${a.doubleCountShield ? '' : 'locked'}">
            ${a.doubleCountShield ? '✓ Shield' : '🔒 Shield (2Q)'}
          </span>
          <span class="assist-tag ${a.cpiCalibrator ? '' : 'locked'}">
            ${a.cpiCalibrator ? '✓ CPI Guide' : '🔒 CPI Guide (3Q)'}
          </span>
        </div>
        <div class="feedback-banner ${feedbackCls}">${escapeHtml(this.feedbackText)}</div>
      </div>
    `;
  }

  private renderGameplay(): void {
    let stageHtml = '';
    if (this.stage === 'sort') stageHtml = this.renderSortStageHtml();
    else if (this.stage === 'deflate') stageHtml = this.renderDeflateStageHtml();
    else if (this.stage === 'diagnose') stageHtml = this.renderDiagnoseStageHtml();
    else stageHtml = this.renderSummaryStageHtml();

    this.root.innerHTML = `
      ${this.renderTopHud()}
      ${this.renderAssistBar()}
      <main class="stage-body">
        ${stageHtml}
      </main>
    `;

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => this.toggleMute());

    if (this.stage === 'sort') this.bindSortStageEvents();
    else if (this.stage === 'deflate') this.bindDeflateStageEvents();
    else if (this.stage === 'diagnose') this.bindDiagnoseStageEvents();
    else this.bindSummaryStageEvents();
  }

  private formatReceiptDescWithScanner(r: ReceiptItem): string {
    const safe = escapeHtml(r.description);
    if (!this.getAssists().autoScanner || !r.suspiciousKeyword) return safe;
    const kw = escapeHtml(r.suspiciousKeyword);
    return safe.replace(kw, `<mark class="scanner-hl">${kw}</mark>`);
  }

  private renderSortStageHtml(): string {
    const receipt = this.getActiveReceipt();
    const total = this.currentQuarter.receipts.length;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const nominalSoFar = this.tallies.C + this.tallies.I + this.tallies.G + this.tallies.NX;

    let cardHtml = '';
    if (receipt) {
      const hasActiveAnomaly = Boolean(receipt.anomaly && !receipt.anomaly.resolved);
      const displayVal = hasActiveAnomaly && receipt.anomaly
        ? receipt.anomaly.displayedAmount
        : receipt.amount;
      const amtCls = hasActiveAnomaly
        ? 'corrupted'
        : displayVal < 0
          ? 'negative'
          : '';

      cardHtml = `
        <div id="active-receipt-card" class="receipt-card ${hasActiveAnomaly ? 'anomaly-active' : ''}">
          <div class="receipt-meta-row">
            <span class="receipt-id">${escapeHtml(receipt.code)} • TELEMETRY RECEIPT</span>
            ${
              receipt.autoFlaggedExcluded
                ? '<span class="auto-flag-pill">AUTO-FLAGGED: EXCLUDED</span>'
                : `<span>${this.receiptCursor + 1} / ${total}</span>`
            }
          </div>
          <div class="receipt-desc">${this.formatReceiptDescWithScanner(receipt)}</div>
          <div class="receipt-value-row">
            <span class="receipt-amount ${amtCls}">${formatBillions(displayVal, receipt.category === 'NX')}</span>
            <span class="receipt-hint">
              ${
                hasActiveAnomaly
                  ? '⚠ Spot-check anomaly below first'
                  : isCoarse
                    ? 'Drag receipt or tap a bin below'
                    : 'Drag to bin, click a bin, or press 1–5'
              }
            </span>
          </div>
          ${
            hasActiveAnomaly && receipt.anomaly
              ? `
                <div class="anomaly-box">
                  <div class="anomaly-header">
                    <span>⚠ ${escapeHtml(receipt.anomaly.title)}</span>
                    <span>SPOT CHECK</span>
                  </div>
                  <div class="anomaly-msg">${escapeHtml(receipt.anomaly.description)}</div>
                  <div class="anomaly-actions">
                    <button id="btn-anomaly-fix" class="btn-anomaly-fix" type="button">${escapeHtml(receipt.anomaly.fixLabel)}</button>
                    <button id="btn-anomaly-keep" class="btn-anomaly-keep" type="button">${escapeHtml(receipt.anomaly.keepLabel)}</button>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      `;
    }

    const logHtml =
      this.auditLog.length === 0
        ? '<div class="log-item">Waiting for first audited transaction...</div>'
        : this.auditLog
            .slice(0, 5)
            .map((entry) => `<div class="log-item ${entry.ok ? 'ok' : 'err'}">${escapeHtml(entry.text)}</div>`)
            .join('');

    const binsHtml = BIN_META.map(
      (b) => `
        <button class="bin-btn" data-cat="${b.cat}" type="button">
          <span class="bin-key">${b.key}</span>
          <span class="bin-code">${b.code}</span>
          <span class="bin-name">${b.name}</span>
          <span class="bin-sub">${b.sub}</span>
        </button>
      `
    ).join('');

    const queueStripHtml = this.currentQuarter.receipts
      .map((item, idx) => {
        const cls = idx < this.receiptCursor ? 'done' : idx === this.receiptCursor ? 'current' : '';
        const icon = idx < this.receiptCursor ? '✓' : idx === this.receiptCursor ? '▶' : `#${idx + 1}`;
        return `<div class="queue-slot ${cls}">${icon} ${escapeHtml(item.code.replace('TX-', ''))}</div>`;
      })
      .join('');

    return `
      <div class="sort-layout">
        <div class="audit-desk">
          <section class="receipt-stage">
            <div class="desk-header" style="margin-bottom:0;">
              <span class="desk-title">Incoming Receipt Tray</span>
              <span class="desk-counter">Remaining: ${Math.max(0, total - this.receiptCursor)} of ${total}</span>
            </div>
            <div class="receipt-queue-strip">${queueStripHtml}</div>
            <div class="receipt-card-wrap">${cardHtml}</div>
          </section>

          <aside class="ledger-panel">
            <div class="desk-header">
              <span class="desk-title">Live Nominal Ledger</span>
              <span class="desk-counter">Excluded: ${this.excludedCount}</span>
            </div>
            <div class="ledger-formula">
              <span>C + I + G + NX</span>
              <strong>${formatBillions(nominalSoFar)}</strong>
            </div>
            <div class="ledger-rows">
              <div class="ledger-row"><span><i class="dot" style="background:var(--cyan)"></i>Consumption (C)</span><b>${formatBillions(this.tallies.C)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--emerald)"></i>Investment (I)</span><b>${formatBillions(this.tallies.I)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--amber)"></i>Government (G)</span><b>${formatBillions(this.tallies.G)}</b></div>
              <div class="ledger-row"><span><i class="dot" style="background:var(--violet)"></i>Net Exports (NX)</span><b>${formatBillions(this.tallies.NX, true)}</b></div>
            </div>
            <div class="ledger-log">${logHtml}</div>
          </aside>
        </div>

        <section class="bins-grid" aria-label="GDP Sorting Bins">
          ${binsHtml}
        </section>
      </div>
    `;
  }

  private bindSortStageEvents(): void {
    const card = this.root.querySelector<HTMLElement>('#active-receipt-card');
    card?.addEventListener('pointerdown', (e) => this.startReceiptDrag(e, card));

    this.root.querySelector('#btn-anomaly-fix')?.addEventListener('click', () => {
      this.handleAnomalyChoice(true);
    });
    this.root.querySelector('#btn-anomaly-keep')?.addEventListener('click', () => {
      this.handleAnomalyChoice(false);
    });

    this.root.querySelectorAll<HTMLButtonElement>('.bin-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat as GdpCategory | undefined;
        if (cat) this.handleSort(cat, btn);
      });
    });
  }

  private renderDeflateStageHtml(): string {
    const q = this.currentQuarter;
    const inflationPct = q.cpi - 100;
    const inflationLabel =
      inflationPct >= 0 ? `+${inflationPct}% inflation vs base` : `${inflationPct}% deflation vs base`;
    const minSlider = Math.max(150, Math.round(q.realGdp * 0.65));
    const maxSlider = Math.round(q.nominalGdp * 1.25);
    const maxRef = Math.max(q.nominalGdp, this.deflatorValue, 1);
    const nomPct = Math.round((q.nominalGdp / maxRef) * 100);
    const realPct = Math.min(100, Math.max(8, Math.round((this.deflatorValue / maxRef) * 100)));

    const chipsHtml = q.deflatorChoices
      .map(
        (v) => `
        <button class="chip-btn ${v === this.deflatorValue ? 'selected' : ''}" data-val="${v}" type="button">
          ${formatBillions(v)}
        </button>
      `
      )
      .join('');

    const calibratorNote = this.getAssists().cpiCalibrator
      ? `<div class="assist-tag" style="text-align:center;">CPI Guide Active: Target Real GDP is between ${formatBillions(q.realGdp - 20)} and ${formatBillions(q.realGdp + 20)}</div>`
      : '';

    return `
      <div class="deflate-layout">
        <section class="panel-box">
          <h2 class="panel-heading">Nominal Telemetry &amp; CPI Index</h2>
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Audited Nominal GDP</div>
              <div class="kpi-value" style="color:var(--amber)">${formatBillions(q.nominalGdp)}</div>
              <div class="kpi-sub">Current-dollar output</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">CPI Price Index</div>
              <div class="kpi-value" style="color:var(--cyan)">${q.cpi}</div>
              <div class="kpi-sub">${inflationLabel} (Base 100)</div>
            </div>
          </div>

          <div class="formula-banner">
            <strong>Real GDP = (Nominal GDP ÷ CPI) × 100</strong><br/>
            (${formatBillions(q.nominalGdp)} ÷ ${q.cpi}) × 100
          </div>

          <div class="bars-compare">
            <div class="bar-row">
              <div class="bar-row-head"><span>Nominal GDP (Inflated)</span><span>${formatBillions(q.nominalGdp)}</span></div>
              <div class="bar-track"><div class="bar-fill nominal" style="width:${nomPct}%"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>Your Real GDP Estimate</span><span id="bar-real-label">${formatBillions(this.deflatorValue)}</span></div>
              <div class="bar-track"><div id="bar-real-fill" class="bar-fill real" style="width:${realPct}%"></div></div>
            </div>
          </div>
          ${calibratorNote}
        </section>

        <section class="panel-box">
          <h2 class="panel-heading">Deflator Console</h2>
          <div class="deflate-readout">
            <span class="kpi-label" style="margin:0;">Selected Real GDP</span>
            <span id="deflator-val" class="deflate-readout-val">${formatBillions(this.deflatorValue)}</span>
          </div>

          <div class="slider-controls">
            <button class="step-btn" data-step="-10" type="button">-10</button>
            <button class="step-btn" data-step="-1" type="button">-1</button>
            <input id="deflator-slider" type="range" min="${minSlider}" max="${maxSlider}" step="1" value="${this.deflatorValue}" aria-label="Real GDP Deflator Slider" />
            <button class="step-btn" data-step="1" type="button">+1</button>
            <button class="step-btn" data-step="10" type="button">+10</button>
          </div>

          <div class="kpi-label" style="margin-top:4px;">Or Quick-Select Readout</div>
          <div class="quick-chips">${chipsHtml}</div>

          <button id="btn-lock-gdp" class="btn-primary" style="margin-top:auto;" type="button">
            LOCK REAL GDP →
          </button>
        </section>
      </div>
    `;
  }

  private bindDeflateStageEvents(): void {
    const slider = this.root.querySelector<HTMLInputElement>('#deflator-slider');
    slider?.addEventListener('input', () => {
      this.deflatorValue = Number(slider.value);
      this.audio.play('tick');
      this.updateDeflatorReadoutDom();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.adjustDeflator(Number(btn.dataset.step));
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.deflatorValue = Number(btn.dataset.val);
        this.audio.play('click');
        this.updateDeflatorReadoutDom();
      });
    });

    this.root.querySelector('#btn-lock-gdp')?.addEventListener('click', () => {
      this.handleLockRealGdp();
    });
  }

  private renderDiagnoseStageHtml(): string {
    const q = this.currentQuarter;
    const prev = this.history[this.history.length - 2];
    const deltaPct = prev
      ? (((q.realGdp - prev.realGdp) / prev.realGdp) * 100).toFixed(1)
      : '0.0';
    const deltaSign = Number(deltaPct) >= 0 ? '+' : '';

    const phaseCards = PHASE_META.map(
      (p) => `
        <button class="choice-card ${this.selectedPhase === p.id ? 'selected' : ''}" data-phase="${p.id}" type="button">
          <strong>${p.label}</strong>
          <span>${p.hint}</span>
        </button>
      `
    ).join('');

    const laborCards = LABOR_META.map(
      (l) => `
        <button class="choice-card ${this.selectedLabor === l.id ? 'selected' : ''}" data-labor="${l.id}" type="button">
          <strong>${l.label}</strong>
          <span>${l.hint}</span>
        </button>
      `
    ).join('');

    const canSubmit = Boolean(this.selectedPhase && this.selectedLabor);

    return `
      <div class="diagnose-layout">
        <section class="wave-panel">
          <div class="desk-header" style="margin:0;">
            <span class="panel-heading" style="font-size:15px;">Business-Cycle Wave (${escapeHtml(q.label)})</span>
            <span class="desk-counter">Real GDP: <b style="color:var(--emerald)">${formatBillions(q.realGdp)}</b> (${deltaSign}${deltaPct}%)</span>
          </div>
          <div class="wave-canvas-wrap">
            <canvas id="cycle-wave-canvas"></canvas>
          </div>
          <div class="macro-wire">
            <strong>Telemetry Wire:</strong> ${escapeHtml(q.macroWire)}
          </div>
          <div class="choice-grid-4">
            ${phaseCards}
          </div>
        </section>

        <section class="panel-box">
          <h2 class="panel-heading">Labor Market Dispatch</h2>
          <div class="labor-scenario-box">
            <span class="labor-scenario-tag">Field Report • Unemployment Classification</span>
            ${escapeHtml(q.unemployment.dispatch)}
          </div>

          <div class="kpi-label" style="margin:0;">Classify Unemployment Type</div>
          <div class="choice-grid-3">
            ${laborCards}
          </div>

          <button id="btn-submit-quarter" class="btn-primary" style="margin-top:auto;" type="button" ${canSubmit ? '' : 'disabled'}>
            CERTIFY QUARTERLY REPORT
          </button>
        </section>
      </div>
    `;
  }

  private bindDiagnoseStageEvents(): void {
    this.activeWaveCanvas = this.root.querySelector<HTMLCanvasElement>('#cycle-wave-canvas');

    this.root.querySelectorAll<HTMLButtonElement>('[data-phase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPhase = btn.dataset.phase as CyclePhase;
        this.audio.play('click');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-labor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedLabor = btn.dataset.labor as UnemploymentType;
        this.audio.play('click');
        this.render();
      });
    });

    this.root.querySelector('#btn-submit-quarter')?.addEventListener('click', () => {
      this.handleSubmitQuarter();
    });
  }

  private renderSummaryStageHtml(): string {
    const q = this.currentQuarter;
    const acc = this.lastQuarterAccuracy;
    const isWarn = acc < 50;
    const gradeLabel = acc >= 90 ? 'HONORS AUDIT' : acc >= 80 ? 'CERTIFIED' : acc >= 50 ? 'PASSED' : 'AUDIT WARNING';

    return `
      <div class="center-modal-wrap">
        <div class="summary-card">
          <div class="summary-top">
            <div>
              <div class="title-kicker" style="margin-bottom:2px;">${escapeHtml(q.label)} Quarterly Report</div>
              <div class="summary-grade ${isWarn ? 'warn' : ''}">${gradeLabel}</div>
            </div>
            <img class="bureau-emblem" style="width:54px;height:54px;" src="assets/sprites/bureau_emblem.png" alt="" />
          </div>

          <div class="summary-stats">
            <div class="stat-tile"><div class="lbl">Accuracy</div><div class="val">${acc}%</div></div>
            <div class="stat-tile"><div class="lbl">Real GDP</div><div class="val" style="color:var(--emerald)">${formatBillions(q.realGdp)}</div></div>
            <div class="stat-tile"><div class="lbl">Streak</div><div class="val" style="color:var(--amber)">${this.streak}Q</div></div>
            <div class="stat-tile"><div class="lbl">Quarter Bonus</div><div class="val">+${this.lastQuarterPoints}</div></div>
          </div>

          <div class="summary-notes">
            <div class="summary-note ${this.deflatorCorrect ? 'ok' : 'err'}">
              ${this.deflatorCorrect ? '✓' : '✗'} <b>CPI Deflation:</b> Nominal ${formatBillions(q.nominalGdp)} ÷ CPI ${q.cpi} × 100 = Real GDP ${formatBillions(q.realGdp)}.
            </div>
            <div class="summary-note ${this.phaseCorrect ? 'ok' : 'err'}">
              ${this.phaseCorrect ? '✓' : '✗'} <b>Cycle Phase (${q.phase.toUpperCase()}):</b> ${escapeHtml(q.phaseExplanation)}
            </div>
            <div class="summary-note ${this.laborCorrect ? 'ok' : 'err'}">
              ${this.laborCorrect ? '✓' : '✗'} <b>Unemployment (${q.unemployment.type.toUpperCase()}):</b> ${escapeHtml(q.unemployment.explanation)}
            </div>
            ${
              this.newlyUnlockedAssist
                ? `<div class="summary-note unlock">★ ASSIST UNLOCKED: ${escapeHtml(this.newlyUnlockedAssist)}</div>`
                : ''
            }
            ${
              isWarn
                ? `<div class="summary-note err">⚠ Accuracy below 50% — 1 Bureau Integrity Seal lost (${this.lives} remaining).</div>`
                : ''
            }
          </div>

          <div class="summary-actions">
            <button id="btn-next-quarter" class="btn-primary" type="button">
              NEXT QUARTER (${escapeHtml(generateQuarter(this.quarterIndex + 1, this.getAssists()).label)}) →
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private bindSummaryStageEvents(): void {
    this.root.querySelector('#btn-next-quarter')?.addEventListener('click', () => {
      this.advanceToNextQuarter();
    });
  }

  private renderGameOver(): void {
    this.root.innerHTML = `
      <div class="center-modal-wrap">
        <div class="summary-card">
          <div class="summary-top">
            <div>
              <div class="title-kicker" style="color:var(--coral);">Bureau Integrity Exhausted</div>
              <div class="summary-grade warn">AUDIT SUSPENDED</div>
            </div>
            <img class="bureau-emblem" style="width:58px;height:58px;opacity:0.75;" src="assets/sprites/bureau_emblem.png" alt="" />
          </div>

          <p class="title-sub" style="text-align:left;">
            Too many quarterly telemetry discrepancies triggered a Bureau recalibration. Review your metrics and launch a fresh audit cycle.
          </p>

          <div class="summary-stats">
            <div class="stat-tile"><div class="lbl">Final Score</div><div class="val">${this.score.toLocaleString('en-US')}</div></div>
            <div class="stat-tile"><div class="lbl">Best Score</div><div class="val" style="color:var(--emerald)">${this.save.highScore.toLocaleString('en-US')}</div></div>
            <div class="stat-tile"><div class="lbl">Quarters</div><div class="val" style="color:var(--amber)">${this.quartersCertifiedRun}</div></div>
            <div class="stat-tile"><div class="lbl">Best Streak</div><div class="val">${this.save.bestStreak}Q</div></div>
          </div>

          <div class="summary-actions">
            <button id="btn-restart-audit" class="btn-primary" type="button">RESTART AUDIT</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-restart-audit')?.addEventListener('click', () => {
      this.startNewRun();
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.unsubscribeAutoSave?.();
    this.audio.dispose();
  }
}

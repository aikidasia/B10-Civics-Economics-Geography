import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio/sfx';
import {
  ARTIFACT_CATALOG,
  computeCalendarYear,
  computeRadiocarbonAgeBP,
  getDynastyById,
  getPrestigeRank,
} from './data/artifacts';
import { LabScene } from './scenes/LabScene';
import type {
  ArtifactCase,
  ArtifactProgress,
  AuditRecord,
  ForgeryReason,
  GameHandle,
  GameScreen,
  VerdictType,
  WorkstationTab,
} from './types';
import { WorkstationUI, type UISnapshot } from './ui/WorkstationUI';

const AUDIT_DURATION_SEC = 360; // 6-minute audit deadline for 6 artifacts
const SAVE_KEY = 'relic_forensics_lab_best';

class RelicForensicsApp {
  private phaserGame!: Phaser.Game;
  private labScene!: LabScene;
  private ui!: WorkstationUI;
  private audio: LabAudio;

  private screen: GameScreen = 'title';
  private paused = false;
  private timeRemaining = AUDIT_DURATION_SEC;
  private prestige = 50;
  private score = 0;
  private bestPrestige = 0;
  private lives = 3;

  private batch: ArtifactCase[] = [...ARTIFACT_CATALOG];
  private artifactIndex = 0;
  private activeTab: WorkstationTab = 'spectrometer';
  private magnifierActive = false;
  private mathHint = '';
  private records: AuditRecord[] = [];
  private lastVerdictResult: {
    correct: boolean;
    prestigeDelta: number;
    note: string;
  } | null = null;

  private progress: ArtifactProgress = this.createFreshProgress();
  private rafId = 0;
  private lastFrameMs = 0;

  constructor() {
    this.audio = new LabAudio();
    void this.audio.preload();
    void this.hydrateBestScore();
    this.boot();
  }

  private async hydrateBestScore(): Promise<void> {
    const saved = await loadState<{ bestPrestige: number }>(SAVE_KEY, {
      bestPrestige: 0,
    });
    this.bestPrestige = saved?.bestPrestige ?? 0;
    this.renderUI();
  }

  private createFreshProgress(): ArtifactProgress {
    return {
      spectrometerLocked: false,
      sliderValue: 50,
      mathStep: 0,
      mathMistakes: 0,
      pigmentScanned: false,
      computedAgeBP: null,
      computedCalendarYear: null,
      submittedVerdict: null,
      submittedReason: null,
      isCorrect: null,
    };
  }

  private boot(): void {
    const overlayEl = document.getElementById('ui-overlay');
    if (!overlayEl) throw new Error('Missing #ui-overlay');

    this.labScene = new LabScene();
    this.labScene.setOnReady(() => {
      this.labScene.setArtifact(this.getCurrentArtifact());
      this.renderUI();
    });

    this.ui = new WorkstationUI(overlayEl, {
      onStartAudit: () => this.startAudit(),
      onSelectTab: (tab) => this.selectTab(tab),
      onSliderChange: (val) => this.setSlider(val),
      onLockSpectrometer: () => this.lockSpectrometer(),
      onSelectMathChoice: (ok, hint) => this.handleMathChoice(ok, hint),
      onScanPigment: () => this.scanPigment(),
      onSubmitVerdict: (verdict, reason) => this.submitVerdict(verdict, reason),
      onNextArtifact: () => this.nextArtifact(),
      onToggleMagnifier: () => this.toggleMagnifier(),
      onToggleMute: () => this.toggleMute(),
    });

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'phaser-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0d131a',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      scene: [this.labScene],
    };

    this.phaserGame = new Phaser.Game(config);

    // Keyboard shortcuts for fast desktop play
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing' || this.paused) return;
      if (e.key === '1') this.selectTab('spectrometer');
      else if (e.key === '2') this.selectTab('math');
      else if (e.key === '3') this.selectTab('pigment');
      else if (e.key === 'm' || e.key === 'M') this.toggleMagnifier();
      else if (
        this.activeTab === 'spectrometer' &&
        !this.progress.spectrometerLocked
      ) {
        if (e.key === 'ArrowLeft' || e.key === 'a') {
          this.setSlider(Math.max(5, this.progress.sliderValue - 1));
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          this.setSlider(Math.min(95, this.progress.sliderValue + 1));
        } else if (e.key === 'Enter' || e.key === ' ') {
          this.lockSpectrometer();
        }
      }
    });

    this.exposeWindowGame();
    this.renderUI();

    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.step(dtSec);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getCurrentArtifact(): ArtifactCase {
    return this.batch[this.artifactIndex] ?? ARTIFACT_CATALOG[0];
  }

  public startAudit(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();

    this.screen = 'playing';
    this.paused = false;
    this.timeRemaining = AUDIT_DURATION_SEC;
    this.prestige = 50;
    this.score = 0;
    this.lives = 3;
    this.artifactIndex = 0;
    this.records = [];
    this.lastVerdictResult = null;
    this.activeTab = 'spectrometer';
    this.mathHint = '';
    this.magnifierActive = false;
    this.batch = [...ARTIFACT_CATALOG];
    this.progress = this.createFreshProgress();

    this.ui.resetTransientState();
    this.labScene.setMagnifier(false);
    this.labScene.setArtifact(this.getCurrentArtifact());
    this.syncHandleState();
    this.renderUI();
  }

  private selectTab(tab: WorkstationTab): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.activeTab = tab;
    this.syncHandleState();
    this.renderUI();
  }

  public setSlider(val: number): void {
    if (this.screen !== 'playing' || this.progress.spectrometerLocked) return;
    this.audio.unlockAndStartBgm();
    const clamped = Math.max(5, Math.min(95, Math.round(val)));
    this.progress.sliderValue = clamped;

    const art = this.getCurrentArtifact();
    const diff = Math.abs(clamped - art.targetSliderValue);
    const closeness = Math.max(0, 1 - diff / 26);

    this.audio.playSliderTick(closeness);
    this.labScene.setSpectrometerState(closeness, false);
    this.syncHandleState();
    this.renderUI();
  }

  private lockSpectrometer(): void {
    if (this.screen !== 'playing' || this.progress.spectrometerLocked) return;
    const art = this.getCurrentArtifact();
    const diff = Math.abs(this.progress.sliderValue - art.targetSliderValue);
    if (diff > 3) {
      this.audio.playErrorBuzz();
      return;
    }

    this.progress.sliderValue = art.targetSliderValue;
    this.progress.spectrometerLocked = true;
    this.score += 50;
    this.audio.playSpecLock();
    this.labScene.setSpectrometerState(1, true);
    this.syncHandleState();
    this.renderUI();
  }

  private handleMathChoice(isCorrect: boolean, hint: string): void {
    if (
      this.screen !== 'playing' ||
      !this.progress.spectrometerLocked ||
      this.progress.mathStep >= 4
    ) {
      return;
    }
    this.audio.unlockAndStartBgm();

    if (isCorrect) {
      this.progress.mathStep += 1;
      this.mathHint = '';
      this.score += 40;

      if (this.progress.mathStep >= 4) {
        const art = this.getCurrentArtifact();
        this.progress.computedAgeBP = computeRadiocarbonAgeBP(art.c14Percent);
        this.progress.computedCalendarYear = computeCalendarYear(art.c14Percent);
        this.audio.playFormulaSolved();
      } else {
        this.audio.playCardSnap();
      }
    } else {
      this.progress.mathMistakes += 1;
      this.mathHint = hint;
      this.audio.playErrorBuzz();
    }

    this.syncHandleState();
    this.renderUI();
  }

  public scanPigment(): void {
    if (this.screen !== 'playing' || this.progress.pigmentScanned) return;
    this.audio.unlockAndStartBgm();
    this.progress.pigmentScanned = true;
    this.score += 40;
    this.audio.playPigmentScan();
    this.labScene.triggerPigmentScan();
    this.syncHandleState();
    this.renderUI();
  }

  public submitVerdict(verdict: VerdictType, reason?: ForgeryReason): void {
    if (this.screen !== 'playing' || this.progress.submittedVerdict !== null) {
      return;
    }
    this.audio.unlockAndStartBgm();

    const art = this.getCurrentArtifact();
    const expected = art.verdict;
    const expectedReason = art.forgeryReason;

    let isCorrect = false;
    if (verdict === 'authentic' && expected === 'authentic') {
      isCorrect = true;
    } else if (
      verdict === 'forgery' &&
      expected === 'forgery' &&
      (!reason || reason === expectedReason)
    ) {
      isCorrect = true;
    }

    const prestigeDelta = isCorrect ? 10 : -14;
    this.prestige = Math.max(0, Math.min(100, this.prestige + prestigeDelta));
    if (isCorrect) {
      this.score += 150;
    } else {
      this.lives = Math.max(0, this.lives - 1);
    }

    this.progress.submittedVerdict = verdict;
    this.progress.submittedReason = reason ?? null;
    this.progress.isCorrect = isCorrect;

    this.records.push({
      artifactId: art.id,
      title: art.title,
      claimedDynasty: getDynastyById(art.claimedDynastyId).name,
      expectedVerdict: expected,
      expectedReason,
      playerVerdict: verdict,
      playerReason: reason ?? null,
      correct: isCorrect,
      prestigeDelta,
    });

    this.lastVerdictResult = {
      correct: isCorrect,
      prestigeDelta,
      note: art.curatorNote,
    };

    this.audio.playStampThud();
    this.audio.playVerdictResult(isCorrect);
    this.labScene.showVerdictStamp(verdict);
    this.syncHandleState();
    this.renderUI();
  }

  private nextArtifact(): void {
    this.audio.playClick();
    if (this.artifactIndex >= this.batch.length - 1) {
      this.finishAudit();
      return;
    }

    this.artifactIndex += 1;
    this.activeTab = 'spectrometer';
    this.mathHint = '';
    this.lastVerdictResult = null;
    this.progress = this.createFreshProgress();
    this.ui.resetTransientState();
    this.labScene.setArtifact(this.getCurrentArtifact());
    this.syncHandleState();
    this.renderUI();
  }

  private finishAudit(): void {
    this.screen = 'gameover';
    if (this.prestige > this.bestPrestige) {
      this.bestPrestige = this.prestige;
      void saveState(SAVE_KEY, { bestPrestige: this.bestPrestige });
    }
    this.syncHandleState();
    this.renderUI();
  }

  private toggleMagnifier(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.magnifierActive = !this.magnifierActive;
    this.labScene.setMagnifier(this.magnifierActive);
    this.syncHandleState();
    this.renderUI();
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    this.renderUI();
  }

  public step(dtSec: number): void {
    if (this.paused) return;

    this.ui.tickOscilloscope(dtSec);

    if (this.screen === 'playing' && !this.lastVerdictResult) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dtSec);
      this.syncHandleState();
      this.ui.render(this.buildSnapshot());

      if (this.timeRemaining <= 0) {
        this.finishAudit();
      }
    }
  }

  private buildSnapshot(): UISnapshot {
    return {
      screen: this.screen,
      timeRemaining: this.timeRemaining,
      prestige: this.prestige,
      score: this.score,
      bestPrestige: this.bestPrestige,
      artifactIndex: this.artifactIndex,
      totalArtifacts: this.batch.length,
      artifact: this.getCurrentArtifact(),
      progress: this.progress,
      activeTab: this.activeTab,
      magnifierActive: this.magnifierActive,
      muted: this.audio.isMuted(),
      mathHint: this.mathHint,
      records: this.records,
      lastVerdictResult: this.lastVerdictResult,
    };
  }

  private renderUI(): void {
    this.ui.render(this.buildSnapshot());
  }

  private syncHandleState(): void {
    if (!window.game) return;
    const rank = getPrestigeRank(this.prestige);
    window.game.state = {
      screen: this.screen,
      score: this.score,
      prestige: this.prestige,
      prestigeRank: rank,
      lives: this.lives,
      timeRemaining: Number(this.timeRemaining.toFixed(2)),
      artifactIndex: this.artifactIndex,
      totalArtifacts: this.batch.length,
      currentArtifactId: this.getCurrentArtifact()?.id ?? null,
      activeTab: this.activeTab,
      spectrometerLocked: this.progress.spectrometerLocked,
      mathStep: this.progress.mathStep,
      pigmentScanned: this.progress.pigmentScanned,
      correctCount: this.records.filter((r) => r.correct).length,
      completedCount: this.records.length,
      player: {
        rank,
        prestige: this.prestige,
        magnifierActive: this.magnifierActive,
      },
    };
  }

  private exposeWindowGame(): void {
    const handle: GameHandle = {
      state: {
        screen: this.screen,
        score: this.score,
        prestige: this.prestige,
        prestigeRank: getPrestigeRank(this.prestige),
        lives: this.lives,
        timeRemaining: this.timeRemaining,
        artifactIndex: this.artifactIndex,
        totalArtifacts: this.batch.length,
        currentArtifactId: this.getCurrentArtifact()?.id ?? null,
        activeTab: this.activeTab,
        spectrometerLocked: this.progress.spectrometerLocked,
        mathStep: this.progress.mathStep,
        pigmentScanned: this.progress.pigmentScanned,
        correctCount: 0,
        completedCount: 0,
        player: {
          rank: getPrestigeRank(this.prestige),
          prestige: this.prestige,
          magnifierActive: this.magnifierActive,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
          this.labScene?.stepSimulation(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startAudit: () => this.startAudit(),
      setSlider: (val: number) => this.setSlider(val),
      scanPigment: () => this.scanPigment(),
      submitVerdict: (verdict: VerdictType, reason?: ForgeryReason) =>
        this.submitVerdict(verdict, reason),
    };
    window.game = handle;
    this.syncHandleState();
  }
}

async function init(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  new RelicForensicsApp();
}

void init();

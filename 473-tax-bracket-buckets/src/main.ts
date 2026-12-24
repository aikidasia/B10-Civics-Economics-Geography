import Phaser from 'phaser';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import {
  MAX_INCOME,
  TOP_BRACKET_CAP,
  calculateProgressiveTax,
  calculateSalesTaxComparison,
  compareRaise,
  getScenarioById,
} from './taxModel';
import type { GameHandle, GameStateSnapshot, ScenarioId } from './types';
import { LabUI } from './ui';

class TaxBracketGame {
  private audio: LabAudio;
  private ui: LabUI;
  private scene: LabScene;
  private phaserGame: Phaser.Game;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private income = 0;
  private score = 0;
  private civicBonusAwarded = 0;
  private scenarioId: ScenarioId = 'first_job';
  private completedScenarios = new Set<ScenarioId>();

  private safetyGrantActive = false;
  private salesTaxOpen = false;
  private salesTaxRate = 8.0;
  private essentialsExempt = false;
  private pouring = false;
  private paused = false;

  private lastFrameTs = 0;
  private rafId: number | null = null;
  private bubbleTimer = 0;

  constructor() {
    this.audio = new LabAudio();

    this.ui = new LabUI({
      onStart: () => this.startGame(),
      onSelectScenario: (id) => this.selectScenario(id),
      onSliderIncome: (val) => this.setIncome(val, false),
      onPourStart: () => this.startPouring(),
      onPourEnd: () => this.stopPouring(),
      onGiveRaise: (delta) => this.giveRaise(delta),
      onReset: () => this.resetCurrentScenario(),
      onToggleGrant: () => this.toggleSafetyGrant(),
      onToggleMute: () => this.toggleMute(),
      onToggleSalesModal: (open) => this.toggleSalesTax(open),
      onSalesRateChange: (rate) => this.setSalesTaxRate(rate),
      onToggleExemptEssentials: () => this.toggleEssentialsExempt(),
    });
    this.ui.setStartReady(false);
    this.ui.updateMute(this.audio.isMuted());

    this.scene = new LabScene({
      onValvePourStart: () => this.startPouring(),
      onValvePourEnd: () => this.stopPouring(),
      onTierOverflow: (tierIdx) => {
        this.audio.playSplash();
        this.audio.playBubble(tierIdx);
      },
      onReady: () => {
        this.ui.setStartReady(true);
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#08101c',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    this.bindKeyboard();
    this.bindContextRecovery();
    this.registerWindowHandle();
    this.startLoop();
  }

  private bindContextRecovery(): void {
    window.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (e.repeat && e.code !== 'Space') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!this.pouring) this.startPouring();
      } else if (e.code === 'ArrowUp' || e.code === 'ArrowRight') {
        e.preventDefault();
        this.giveRaise(5_000);
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') {
        e.preventDefault();
        this.giveRaise(-5_000);
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      } else if (e.code === 'KeyS') {
        this.toggleSalesTax(!this.salesTaxOpen);
      } else if (e.code === 'Escape' && this.salesTaxOpen) {
        this.toggleSalesTax(false);
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && this.pouring) {
        this.stopPouring();
      }
    });
  }

  private startLoop(): void {
    this.lastFrameTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTs) / 1000));
      this.lastFrameTs = now;
      if (!this.paused) {
        this.stepPour(dt);
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stepPour(dt: number): void {
    if (this.screen !== 'playing' || !this.pouring) return;

    const pourRatePerSec = 28_000;
    const nextIncome = Math.min(MAX_INCOME, this.income + pourRatePerSec * dt);
    if (nextIncome !== this.income) {
      this.income = nextIncome;
      this.audio.updatePourPitch(this.income / MAX_INCOME);
      this.bubbleTimer += dt;
      if (this.bubbleTimer >= 0.24) {
        this.bubbleTimer = 0;
        const calc = calculateProgressiveTax(this.income, this.safetyGrantActive);
        const tierIdx = calc.brackets.filter((b) => b.isActive).length - 1;
        this.audio.playBubble(Math.max(0, tierIdx));
      }
      this.syncAll();
      this.evaluateScenarioGoals();
    } else {
      this.stopPouring();
    }
  }

  public startGame(): void {
    if (this.screen === 'playing') return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.screen = 'playing';
    this.scene.setDemoMode(false);
    this.ui.showPlaying();
    this.selectScenario('first_job', true);
  }

  public selectScenario(id: ScenarioId, silent = false): void {
    if (!silent) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
    }
    this.stopPouring();
    this.scenarioId = id;
    const def = getScenarioById(id);
    this.income = def.initialIncome;
    this.safetyGrantActive = def.initialSafetyGrant;
    this.salesTaxOpen = Boolean(def.openSalesModal);
    if (id === 'sales_tax') {
      this.salesTaxRate = 8.0;
      this.essentialsExempt = false;
    }
    this.ui.hideMythBuster();
    this.scene.snapVisualIncome(this.income);
    this.syncAll();
    this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
  }

  public resetCurrentScenario(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.selectScenario(this.scenarioId, true);
  }

  public startPouring(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    if (this.income >= MAX_INCOME) return;
    this.pouring = true;
    this.ui.setPouringVisual(true);
    this.audio.startPour(this.income / MAX_INCOME);
    this.scene.setTargetState(this.income, this.safetyGrantActive, true);
  }

  public stopPouring(): void {
    if (!this.pouring) return;
    this.pouring = false;
    this.ui.setPouringVisual(false);
    this.audio.stopPour();
    this.scene.setTargetState(this.income, this.safetyGrantActive, false);
  }

  public setIncome(rawIncome: number, playClick = true): void {
    if (playClick) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
    }
    const prev = this.income;
    const clamped = Math.max(0, Math.min(MAX_INCOME, Math.round(rawIncome)));
    this.income = clamped;
    if (clamped > prev) {
      const cmp = compareRaise(prev, clamped, this.safetyGrantActive);
      if (cmp.crossedBracket) {
        this.ui.showMythBuster(cmp);
      }
    }
    this.syncAll();
    this.evaluateScenarioGoals();
  }

  public giveRaise(delta: number): void {
    this.audio.unlockAndStartBgm();
    const prev = this.income;
    const next = Math.max(0, Math.min(MAX_INCOME, Math.round(prev + delta)));
    if (next === prev) return;
    this.income = next;

    if (delta > 0) {
      this.audio.playRaise();
      const cmp = compareRaise(prev, next, this.safetyGrantActive);
      this.ui.showMythBuster(cmp);
    } else {
      this.audio.playClick();
    }

    this.syncAll();
    this.evaluateScenarioGoals();
  }

  public toggleSafetyGrant(force?: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.safetyGrantActive = force !== undefined ? force : !this.safetyGrantActive;
    this.syncAll();
    this.evaluateScenarioGoals();
  }

  public toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.updateMute(muted);
  }

  public toggleSalesTax(open?: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.salesTaxOpen = open !== undefined ? open : !this.salesTaxOpen;
    this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
    this.evaluateScenarioGoals();
  }

  public setSalesTaxRate(ratePct: number): void {
    this.audio.unlockAndStartBgm();
    this.salesTaxRate = Math.max(0, Math.min(12, ratePct));
    this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
    this.evaluateScenarioGoals();
  }

  public toggleEssentialsExempt(force?: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.essentialsExempt = force !== undefined ? force : !this.essentialsExempt;
    this.ui.updateSalesTaxModal(this.salesTaxOpen, this.salesTaxRate, this.essentialsExempt);
    this.evaluateScenarioGoals();
  }

  private evaluateScenarioGoals(): void {
    if (this.screen !== 'playing') return;

    // Award incremental Civic Score when overflowing into Community Services (> $150k)
    const overflow = Math.max(0, this.income - TOP_BRACKET_CAP);
    const desiredBonus = Math.floor(overflow / 5_000) * 25;
    if (desiredBonus > this.civicBonusAwarded) {
      this.score += desiredBonus - this.civicBonusAwarded;
      this.civicBonusAwarded = desiredBonus;
      this.syncHUDOnly();
    }

    if (this.completedScenarios.has(this.scenarioId)) return;

    let achieved = false;
    if (this.scenarioId === 'first_job') {
      achieved = this.income >= 28_500 && this.income <= 31_500;
    } else if (this.scenarioId === 'raise_myth') {
      achieved = this.income >= 45_000;
    } else if (this.scenarioId === 'sales_tax') {
      const [hhA] = calculateSalesTaxComparison(this.salesTaxRate, this.essentialsExempt);
      achieved = hhA.salesEffectiveRate < 0.035;
    } else if (this.scenarioId === 'freeplay') {
      achieved = this.income >= 155_000;
    }

    if (achieved) {
      const def = getScenarioById(this.scenarioId);
      this.completedScenarios.add(this.scenarioId);
      this.score += def.rewardScore;
      this.audio.playChime();
      this.scene.triggerSuccessFlash();
      if (this.pouring) {
        this.stopPouring();
      }
      this.syncHUDOnly();
    }
  }

  private syncHUDOnly(): void {
    this.ui.updateHUD({
      income: this.income,
      safetyGrantActive: this.safetyGrantActive,
      score: this.score,
      scenarioId: this.scenarioId,
      completedScenarios: Array.from(this.completedScenarios),
    });
  }

  private syncAll(): void {
    this.scene.setTargetState(this.income, this.safetyGrantActive, this.pouring);
    this.syncHUDOnly();
  }

  private getSnapshot(): GameStateSnapshot {
    const calc = calculateProgressiveTax(this.income, this.safetyGrantActive);
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      player: {
        income: calc.income,
        marginalRate: calc.marginalRate,
        effectiveRate: calc.effectiveRate,
        takeHomePay: calc.takeHomePay,
      },
      scenarioId: this.scenarioId,
      completedScenarios: Array.from(this.completedScenarios),
      salesTaxOpen: this.salesTaxOpen,
      salesTaxRate: this.salesTaxRate,
      essentialsExempt: this.essentialsExempt,
      safetyGrantActive: this.safetyGrantActive,
      pouring: this.pouring,
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepPour(dt);
          self.scene.stepSim(dt);
        }
      },
      pause(): void {
        self.paused = true;
        self.phaserGame.scene.pause('LabScene');
      },
      resume(): void {
        self.paused = false;
        self.phaserGame.scene.resume('LabScene');
      },
      setIncome(income: number): void {
        self.setIncome(income, false);
      },
      giveRaise(amount: number): void {
        self.giveRaise(amount);
      },
      selectScenario(id: ScenarioId): void {
        self.selectScenario(id, true);
      },
      toggleSalesTax(open?: boolean): void {
        self.toggleSalesTax(open);
      },
      setSalesTaxRate(ratePct: number): void {
        self.setSalesTaxRate(ratePct);
      },
      toggleEssentialsExempt(val?: boolean): void {
        self.toggleEssentialsExempt(val);
      },
      toggleSafetyGrant(val?: boolean): void {
        self.toggleSafetyGrant(val);
      },
      startGame(): void {
        self.startGame();
      },
    };
    window.game = handle;
  }

  public dispose(): void {
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback fonts
    }
  }
  new TaxBracketGame();
}

void bootstrap();

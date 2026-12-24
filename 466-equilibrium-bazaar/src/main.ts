import Phaser from 'phaser';
import { MarketAudio } from './audio';
import { SupplyDemandGraph } from './graph';
import {
  CAMPAIGN_ROUNDS,
  MARKET_CONFIG,
  computeMarketMetrics,
  formatPrice,
  getRoundByIndex,
} from './rounds';
import { MarketScene } from './scenes/MarketScene';
import {
  CurveType,
  EmergencyToolsState,
  GameStateSnapshot,
  MarketMetrics,
  MarketRound,
  RoundPhase,
  ScreenState,
  ShiftDir,
} from './types';
import { MarketUI } from './ui';

class EquilibriumBazaarGame {
  private audio = new MarketAudio();
  private scene: MarketScene;
  private phaserGame: Phaser.Game;
  private graph: SupplyDemandGraph;
  private ui: MarketUI;

  private screen: ScreenState = 'title';
  private phase: RoundPhase = 'diagnose';
  private endless = false;
  private roundIndex = 0;
  private currentRound: MarketRound = CAMPAIGN_ROUNDS[0];

  private score = 0;
  private stability = 100;
  private streak = 0;
  private bestStreak = 0;
  private correctDiagnoses = 0;
  private totalDiagnoses = 0;
  private roundsCleared = 0;

  private price = MARKET_CONFIG.coffee.basePrice;
  private tools: EmergencyToolsState = {
    subsidyCharges: 2,
    freezeCharges: 2,
    reserveCharges: 2,
    subsidyActive: false,
    freezeTimer: 0,
    reserveActive: false,
  };

  private paused = false;
  private timeSec = 0;
  private lastRafMs = 0;
  private roundTransitionTimer = 0;

  constructor() {
    this.scene = new MarketScene();
    this.scene.setAudioCallbacks(
      () => this.audio.play('crate', { volume: 0.65, minGapMs: 140 }),
      () => this.audio.play('queue', { volume: 0.6, minGapMs: 320 })
    );

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#2b1d14',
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

    const graphCanvas = document.getElementById('sd-graph') as HTMLCanvasElement;
    this.graph = new SupplyDemandGraph(graphCanvas);

    this.ui = new MarketUI({
      onStart: () => this.startGame(false),
      onPlayAgain: () => this.startGame(false),
      onStartEndless: () => this.startGame(true),
      onDiagnose: (curve, dir) => this.diagnose(curve, dir),
      onPriceChange: (p) => this.setPrice(p),
      onRingBell: () => this.ringBell(),
      onUseTool: (tool) => this.useTool(tool),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
      },
    });

    this.ui.setMuted(this.audio.isMuted());
    this.ui.setScreen('title');

    // WebGL context loss guard
    window.addEventListener('webglcontextlost', (e) => e.preventDefault());

    // Register deterministic window.game handle
    this.exposeWindowHandle();

    // Start graph & simulation loop
    this.lastRafMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRafMs) / 1000));
      this.lastRafMs = now;
      if (!this.paused) {
        this.step(dt);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private getEffectiveShifts(): { demandShift: number; supplyShift: number } {
    let demandShift = this.currentRound.curve === 'demand' ? this.currentRound.shiftAmount : 0;
    let supplyShift = this.currentRound.curve === 'supply' ? this.currentRound.shiftAmount : 0;
    if (this.tools.subsidyActive) {
      supplyShift += 15;
    }
    return { demandShift, supplyShift };
  }

  private getCurrentMetrics(): MarketMetrics {
    const { demandShift, supplyShift } = this.getEffectiveShifts();
    return computeMarketMetrics(
      this.currentRound.market,
      this.price,
      this.phase === 'diagnose' ? 0 : demandShift,
      this.phase === 'diagnose' ? 0 : supplyShift,
      this.tools.reserveActive
    );
  }

  startGame(endless: boolean): void {
    void this.audio.initOnGesture();
    this.endless = endless;
    this.screen = 'playing';
    this.roundIndex = 0;
    this.score = 0;
    this.stability = 100;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctDiagnoses = 0;
    this.totalDiagnoses = 0;
    this.roundsCleared = 0;
    this.roundTransitionTimer = 0;
    this.tools = {
      subsidyCharges: 2,
      freezeCharges: 2,
      reserveCharges: 2,
      subsidyActive: false,
      freezeTimer: 0,
      reserveActive: false,
    };

    this.ui.setScreen('playing');
    this.ui.hideToast();
    this.loadRound(0);
  }

  private loadRound(index: number): void {
    this.roundIndex = index;
    this.currentRound = getRoundByIndex(index);
    this.phase = 'diagnose';
    this.tools.subsidyActive = false;
    this.tools.reserveActive = false;
    this.price = MARKET_CONFIG[this.currentRound.market].basePrice;
    this.graph.resetAnimation();

    const metrics = this.getCurrentMetrics();
    this.ui.updateRound(
      this.currentRound,
      this.roundIndex,
      CAMPAIGN_ROUNDS.length,
      this.endless,
      this.phase,
      metrics
    );
    this.ui.updateHud(this.score, this.streak, this.stability);
    this.ui.updateTools(this.tools, this.phase);
    this.syncSceneVisuals(metrics);
    this.audio.play('shock', { volume: 0.72 });
  }

  diagnose(curve: CurveType, dir: ShiftDir): void {
    if (this.screen !== 'playing' || this.phase !== 'diagnose') return;
    void this.audio.initOnGesture();

    this.totalDiagnoses++;
    const isCorrect =
      curve === this.currentRound.curve && dir === this.currentRound.direction;

    if (isCorrect) {
      this.correctDiagnoses++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const bonus = 150 + Math.min(this.streak, 5) * 25;
      this.score += bonus;
      this.audio.play('correct', { volume: 0.85 });
      this.ui.showToast(
        `Spot On! +${bonus} pts`,
        this.currentRound.explanation,
        'correct',
        4600
      );
    } else {
      this.streak = 0;
      this.stability = Math.max(10, this.stability - 8);
      this.audio.play('wrong', { volume: 0.8 });
      const curveLabel = this.currentRound.curve === 'supply' ? 'Supply' : 'Demand';
      const dirLabel = this.currentRound.direction === 'left' ? 'Left (Decrease)' : 'Right (Increase)';
      this.ui.showToast(
        `Actually: ${curveLabel} shifts ${dirLabel}`,
        this.currentRound.explanation,
        'coach',
        5400
      );
    }

    this.phase = 'price';
    const metrics = this.getCurrentMetrics();
    this.ui.updateRound(
      this.currentRound,
      this.roundIndex,
      CAMPAIGN_ROUNDS.length,
      this.endless,
      this.phase,
      metrics
    );
    this.ui.updateHud(this.score, this.streak, this.stability);
    this.ui.updateTools(this.tools, this.phase);
    this.syncSceneVisuals(metrics);
  }

  setPrice(nextPrice: number): void {
    if (this.screen !== 'playing' || this.phase !== 'price') return;
    void this.audio.initOnGesture();
    const cfg = MARKET_CONFIG[this.currentRound.market];
    const snapped =
      Math.round(Math.max(cfg.minPrice, Math.min(cfg.maxPrice, nextPrice)) / cfg.stepPrice) *
      cfg.stepPrice;
    if (Math.abs(snapped - this.price) < 0.0001) return;

    this.price = snapped;
    this.audio.play('click', { volume: 0.45, minGapMs: 45 });

    const metrics = this.getCurrentMetrics();
    this.ui.updateMetrics(this.currentRound, this.phase, metrics);
    this.syncSceneVisuals(metrics);
  }

  ringBell(): boolean {
    if (this.screen !== 'playing' || this.phase !== 'price') return false;
    void this.audio.initOnGesture();

    const metrics = this.getCurrentMetrics();
    const cfg = MARKET_CONFIG[this.currentRound.market];

    if (metrics.status === 'equilibrium') {
      this.phase = 'cleared';
      this.roundsCleared++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const exactBonus = Math.abs(metrics.price - metrics.eqPrice) < cfg.stepPrice * 0.5 ? 100 : 0;
      const roundPts = 250 + exactBonus + Math.min(this.streak, 6) * 30;
      this.score += roundPts;
      this.stability = Math.min(100, this.stability + 12);

      this.audio.play('bell', { volume: 0.95 });
      this.scene.triggerEquilibriumCelebration();
      this.ui.updateHud(this.score, this.streak, this.stability);
      this.ui.updateTools(this.tools, this.phase);
      this.ui.showToast(
        `Equilibrium Cleared! +${roundPts} pts`,
        `New P* = ${formatPrice(this.currentRound.market, metrics.eqPrice)}, Q* = ${metrics.eqQty} ${cfg.unit}.`,
        'correct',
        2600
      );

      this.roundTransitionTimer = 1.65;
      return true;
    }

    // Off-equilibrium coaching
    this.audio.play('wrong', { volume: 0.72 });
    this.stability = Math.max(0, this.stability - 7);
    this.ui.updateHud(this.score, this.streak, this.stability);

    if (metrics.status === 'surplus') {
      this.ui.showToast(
        `Surplus of ${metrics.excess} ${cfg.unit}!`,
        'Unsold crates are piling up! Slide the Price Lever DOWN to attract buyers.',
        'alert',
        3400
      );
    } else {
      this.ui.showToast(
        `Shortage of ${Math.abs(metrics.excess)} ${cfg.unit}!`,
        'Queues are overflowing! Slide the Price Lever UP to balance supply and demand.',
        'alert',
        3400
      );
    }

    if (this.stability <= 0) {
      this.finishRun(false);
    }
    return false;
  }

  useTool(tool: 'subsidy' | 'freeze' | 'reserve'): void {
    if (this.screen !== 'playing' || this.phase !== 'price') return;
    void this.audio.initOnGesture();

    if (tool === 'subsidy' && this.tools.subsidyCharges > 0 && !this.tools.subsidyActive) {
      this.tools.subsidyCharges--;
      this.tools.subsidyActive = true;
      this.audio.play('tool');
      this.scene.triggerToolSparkle('SUBSIDY ACTIVE!');
      this.ui.showToast(
        'Emergency Subsidy Deployed!',
        'Supply shifts Right (+15) for this round, easing costs and prices.',
        'correct',
        3400
      );
    } else if (tool === 'freeze' && this.tools.freezeCharges > 0 && this.tools.freezeTimer <= 0) {
      this.tools.freezeCharges--;
      this.tools.freezeTimer = 10;
      this.audio.play('tool');
      this.scene.triggerToolSparkle('PRICE FREEZE!');
      this.ui.showToast(
        'Temporary Price Freeze!',
        'Market panic halted — Stability drain frozen for 10 seconds.',
        'correct',
        3400
      );
    } else if (tool === 'reserve' && this.tools.reserveCharges > 0 && !this.tools.reserveActive) {
      this.tools.reserveCharges--;
      this.tools.reserveActive = true;
      this.audio.play('tool');
      this.scene.triggerToolSparkle('BUFFER STOCK!');
      this.ui.showToast(
        'Market Buffer Reserve!',
        'Buffer stock absorbs excess shortages/surpluses, widening the equilibrium zone.',
        'correct',
        3400
      );
    } else {
      return;
    }

    const metrics = this.getCurrentMetrics();
    this.ui.updateMetrics(this.currentRound, this.phase, metrics);
    this.ui.updateTools(this.tools, this.phase);
    this.syncSceneVisuals(metrics);
  }

  private finishRun(victory: boolean): void {
    this.screen = 'gameover';
    this.ui.setScreen('gameover');
    this.ui.showSummary(
      victory,
      this.score,
      this.correctDiagnoses,
      this.totalDiagnoses,
      this.bestStreak,
      this.roundsCleared
    );
    this.syncSceneVisuals(this.getCurrentMetrics());
  }

  private syncSceneVisuals(metrics: MarketMetrics): void {
    this.scene.setVisualState({
      screen: this.screen,
      market: this.currentRound.market,
      phase: this.phase,
      status: metrics.status,
      excess: metrics.excess,
    });
  }

  step(dt: number): void {
    this.timeSec += dt;

    if (this.screen === 'playing') {
      if (this.tools.freezeTimer > 0) {
        this.tools.freezeTimer = Math.max(0, this.tools.freezeTimer - dt);
        this.ui.updateTools(this.tools, this.phase);
      }

      if (this.phase === 'price') {
        const metrics = this.getCurrentMetrics();
        if (metrics.status !== 'equilibrium' && this.tools.freezeTimer <= 0) {
          const severity = this.currentRound.extreme ? 1.55 : 0.85;
          const drain = (Math.abs(metrics.excess) / 38) * severity * dt;
          this.stability = Math.max(0, this.stability - drain);
          this.ui.updateHud(this.score, this.streak, this.stability);
          if (this.stability <= 0) {
            this.finishRun(false);
          }
        }
      } else if (this.phase === 'cleared' && this.roundTransitionTimer > 0) {
        this.roundTransitionTimer -= dt;
        if (this.roundTransitionTimer <= 0) {
          const nextIdx = this.roundIndex + 1;
          if (!this.endless && nextIdx >= CAMPAIGN_ROUNDS.length) {
            this.finishRun(true);
          } else {
            this.loadRound(nextIdx);
          }
        }
      }

      // Draw glowing Supply & Demand graph
      const { demandShift, supplyShift } = this.getEffectiveShifts();
      this.graph.stepAndDraw(
        {
          market: this.currentRound.market,
          phase: this.phase,
          targetDemandShift: demandShift,
          targetSupplyShift: supplyShift,
          metrics: this.getCurrentMetrics(),
          timeSec: this.timeSec,
        },
        dt
      );
    }

    this.refreshWindowState();
  }

  private getSnapshot(): GameStateSnapshot {
    const metrics = this.getCurrentMetrics();
    return {
      screen: this.screen,
      phase: this.phase,
      roundIndex: this.roundIndex,
      totalRounds: CAMPAIGN_ROUNDS.length,
      endless: this.endless,
      market: this.currentRound.market,
      score: Math.round(this.score),
      lives: Math.ceil(this.stability / 25),
      stability: Math.round(this.stability),
      streak: this.streak,
      bestStreak: this.bestStreak,
      correctDiagnoses: this.correctDiagnoses,
      totalDiagnoses: this.totalDiagnoses,
      roundsCleared: this.roundsCleared,
      price: metrics.price,
      eqPrice: metrics.eqPrice,
      eqQty: metrics.eqQty,
      status: metrics.status,
      excess: metrics.excess,
      player: {
        market: this.currentRound.market,
        price: metrics.price,
        phase: this.phase,
      },
    };
  }

  private refreshWindowState(): void {
    if (window.game) {
      window.game.state = this.getSnapshot();
    }
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(false),
      diagnose: (curve, dir) => this.diagnose(curve, dir),
      setPrice: (p) => this.setPrice(p),
      ringBell: () => this.ringBell(),
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font loading reports an error
  }
  new EquilibriumBazaarGame();
}

void boot();

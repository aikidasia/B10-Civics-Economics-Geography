import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  ACTION_SCENARIOS,
  BRANCH_META,
  CHECK_DEFS,
  UPGRADE_DEFS,
  WAVE_CONFIGS,
} from '../data/civics';
import { gameEvents } from '../events';
import { soundEngine } from '../audio/soundEngine';
import {
  ActivePacket,
  BranchId,
  CheckId,
  GameStateSnapshot,
  HazardType,
  RunStats,
  ScreenMode,
  UpgradeId,
} from '../types';

interface Point2D {
  x: number;
  y: number;
}

interface RippleWave {
  from: Point2D;
  to: Point2D;
  progress: number;
  duration: number;
  color: number;
  width: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface PacketVisual {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  barFill: Phaser.GameObjects.Graphics;
  reticle: Phaser.GameObjects.Graphics;
  branchTag: Phaser.GameObjects.Text;
  titleText: Phaser.GameObjects.Text;
  clueText: Phaser.GameObjects.Text;
  cardW: number;
  cardH: number;
}

export class CircuitScene extends Phaser.Scene {
  private screenMode: ScreenMode = 'title';
  private paused = false;
  private bestScore = 0;

  private stats: RunStats = this.createInitialStats();
  private upgradeRanks: Record<UpgradeId, number> = {
    override_relay: 0,
    judicial_amp: 0,
    senate_fasttrack: 0,
    surge_dampener: 0,
    stabilizer_repair: 0,
  };

  // Layout & display objects
  private bgSprite!: Phaser.GameObjects.Image;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private effectGfx!: Phaser.GameObjects.Graphics;
  private alertOverlay!: Phaser.GameObjects.Rectangle;
  private coreSprite!: Phaser.GameObjects.Image;
  private domeSprites: Record<BranchId, Phaser.GameObjects.Image> = {} as Record<
    BranchId,
    Phaser.GameObjects.Image
  >;
  private domeLabels: Record<BranchId, Phaser.GameObjects.Text> = {} as Record<
    BranchId,
    Phaser.GameObjects.Text
  >;
  private domePos: Record<BranchId, Point2D> = {
    legislative: { x: 320, y: 200 },
    executive: { x: 960, y: 200 },
    judicial: { x: 640, y: 540 },
  };
  private corePos: Point2D = { x: 640, y: 340 };
  private domeScale = 0.34;
  private coreScale = 0.42;

  // Simulation state
  private packets: ActivePacket[] = [];
  private packetVisuals = new Map<number, PacketVisual>();
  private nextPacketUid = 1;
  private selectedPacketUid: number | null = null;

  private waveSpawnedCount = 0;
  private waveResolvedCount = 0;
  private spawnTimerSec = 0;
  private ambientTime = 0;
  private hazardTimerSec = 0;
  private activeHazard: HazardType | null = null;
  private hazardRemainingSec = 0;
  private alertFlashAlpha = 0;
  private goldFlashAlpha = 0;
  private ripples: RippleWave[] = [];
  private sparks: SparkParticle[] = [];
  private lastGamepadButtons: boolean[] = [false, false, false, false];
  private scenarioQueue: number[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private boundStart = () => this.startNewRun();
  private boundFireCheck = (id: CheckId) => this.handleCheckTrigger(id);
  private boundBuyUpgrade = (id: UpgradeId) => this.buyUpgrade(id);
  private boundNextWave = () => this.startNextWave();
  private boundReplay = () => this.startNewRun();
  private boundPauseToggle = (p: boolean) => {
    this.paused = p;
  };

  constructor() {
    super({ key: 'CircuitScene' });
  }

  public preload(): void {
    this.load.image('marble_bg', 'assets/backgrounds/marble_circuit_bg.png');
    this.load.image('dome_legislative', 'assets/sprites/dome_legislative.png');
    this.load.image('dome_executive', 'assets/sprites/dome_executive.png');
    this.load.image('dome_judicial', 'assets/sprites/dome_judicial.png');
    this.load.image('core_nexus', 'assets/sprites/core_nexus.png');
  }

  public create(): void {
    this.resetRuntimeState();

    // Load persisted best score safely
    void loadState<number>('high_score', 0).then((saved) => {
      if (Number.isFinite(saved) && saved > this.bestScore) {
        this.bestScore = saved;
        this.stats.bestScore = saved;
        this.emitHud();
      }
    });

    // Background image
    this.bgSprite = this.add.image(0, 0, 'marble_bg').setOrigin(0.5).setDepth(0);

    // Conduits & animated pulses
    this.conduitGfx = this.add.graphics().setDepth(2);

    // Central Constitutional Core Nexus
    this.coreSprite = this.add.image(0, 0, 'core_nexus').setOrigin(0.5).setDepth(4);

    // Three Marble Domes
    const branches: BranchId[] = ['legislative', 'executive', 'judicial'];
    for (const b of branches) {
      const sprite = this.add
        .image(0, 0, `dome_${b}`)
        .setOrigin(0.5)
        .setDepth(5)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => this.onDomeClicked(b));
      this.domeSprites[b] = sprite;

      const label = this.add
        .text(0, 0, BRANCH_META[b].name, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: '15px',
          color: BRANCH_META[b].hex,
          stroke: '#070c11',
          strokeThickness: 4,
          align: 'center',
        })
        .setOrigin(0.5, 0)
        .setDepth(6);
      this.domeLabels[b] = label;
    }

    // VFX graphics layer (ripples & sparks above domes, below packets)
    this.effectGfx = this.add.graphics().setDepth(7);

    // Alert red screen flash overlay
    this.alertOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xff2b44, 0)
      .setOrigin(0, 0)
      .setDepth(25);

    // Layout for current viewport
    this.layoutCircuit(this.scale.width, this.scale.height);

    // Resize handling
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutCircuit(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Keyboard controls
    this.input.keyboard?.on('keydown-ONE', () => this.handleCheckTrigger('override'));
    this.input.keyboard?.on('keydown-TWO', () => this.handleCheckTrigger('judicial_review'));
    this.input.keyboard?.on('keydown-THREE', () => this.handleCheckTrigger('senate_confirm'));
    this.input.keyboard?.on('keydown-FOUR', () => this.handleCheckTrigger('impeach'));
    this.input.keyboard?.on('keydown-TAB', (ev: KeyboardEvent) => {
      ev.preventDefault();
      this.cycleSelectedPacket();
    });

    // Event bus bindings
    gameEvents.on('ui:start', this.boundStart);
    gameEvents.on('ui:fire_check', this.boundFireCheck);
    gameEvents.on('ui:buy_upgrade', this.boundBuyUpgrade);
    gameEvents.on('ui:next_wave', this.boundNextWave);
    gameEvents.on('ui:replay', this.boundReplay);
    gameEvents.on('ui:pause_toggle', this.boundPauseToggle);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      gameEvents.off('ui:start', this.boundStart);
      gameEvents.off('ui:fire_check', this.boundFireCheck);
      gameEvents.off('ui:buy_upgrade', this.boundBuyUpgrade);
      gameEvents.off('ui:next_wave', this.boundNextWave);
      gameEvents.off('ui:replay', this.boundReplay);
      gameEvents.off('ui:pause_toggle', this.boundPauseToggle);
    });

    this.screenMode = 'title';
    gameEvents.emit('screen:change', 'title', this.getStatsCopy());
    this.emitHud();
  }

  private createInitialStats(): RunStats {
    return {
      score: 0,
      bestScore: this.bestScore,
      stability: 100,
      maxStability: 100,
      streak: 0,
      maxStreak: 0,
      multiplier: 1,
      credits: 0,
      wave: 1,
      totalWaves: WAVE_CONFIGS.length,
      remainingInWave: WAVE_CONFIGS[0].packetCount,
      correctCount: 0,
      wrongCount: 0,
      overloadCount: 0,
      victory: false,
    };
  }

  private resetRuntimeState(): void {
    this.clearAllPackets();
    this.ripples = [];
    this.sparks = [];
    this.activeHazard = null;
    this.hazardRemainingSec = 0;
    this.alertFlashAlpha = 0;
    this.goldFlashAlpha = 0;
    this.paused = false;
    this.nextPacketUid = 1;
    this.selectedPacketUid = null;
    this.stats = this.createInitialStats();
    this.upgradeRanks = {
      override_relay: 0,
      judicial_amp: 0,
      senate_fasttrack: 0,
      surge_dampener: 0,
      stabilizer_repair: 0,
    };
  }

  private layoutCircuit(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(240, h);

    // Cover-scale background
    if (this.bgSprite) {
      this.bgSprite.setPosition(safeW * 0.5, safeH * 0.5);
      const scaleX = safeW / this.bgSprite.width;
      const scaleY = safeH / this.bgSprite.height;
      this.bgSprite.setScale(Math.max(scaleX, scaleY));
    }

    if (this.alertOverlay) {
      this.alertOverlay.setSize(safeW, safeH);
    }

    // Reserve safe vertical margins for Top HUD and Bottom Console
    const isShort = safeH < 460;
    const topMargin = isShort ? 56 : 78;
    const bottomMargin = isShort ? 74 : 112;
    const usableH = Math.max(140, safeH - topMargin - bottomMargin);
    const usableW = Math.max(280, safeW - 40);

    const cx = safeW * 0.5;
    const cy = topMargin + usableH * 0.5;
    this.corePos = { x: cx, y: cy + usableH * 0.03 };

    const radiusX = Math.min(usableW * 0.34, usableH * 0.58, 340);
    const radiusY = Math.min(usableH * 0.38, 200);

    // Triangle arrangement: Legislative top-left, Executive top-right, Judicial bottom-center
    this.domePos.legislative = {
      x: cx - radiusX,
      y: cy - radiusY * 0.62,
    };
    this.domePos.executive = {
      x: cx + radiusX,
      y: cy - radiusY * 0.62,
    };
    this.domePos.judicial = {
      x: cx,
      y: cy + radiusY * 0.88,
    };

    const minDim = Math.min(usableW, usableH);
    this.domeScale = Phaser.Math.Clamp(minDim / 1550, 0.19, 0.34);
    this.coreScale = Phaser.Math.Clamp(minDim / 1150, 0.24, 0.44);

    if (this.coreSprite) {
      this.coreSprite.setPosition(this.corePos.x, this.corePos.y).setScale(this.coreScale);
    }

    const labelFontPx = isShort ? 11 : 14;
    const branches: BranchId[] = ['legislative', 'executive', 'judicial'];
    for (const b of branches) {
      const sprite = this.domeSprites[b];
      const label = this.domeLabels[b];
      if (!sprite || !label) continue;
      const p = this.domePos[b];
      sprite.setPosition(p.x, p.y).setScale(this.domeScale);
      const halfH = (sprite.height * this.domeScale) * 0.38;
      // Place Judicial label cleanly above its dome so it never collides with the bottom console
      const labelOffsetY = b === 'judicial' ? -halfH - 20 : halfH + 4;
      label
        .setPosition(p.x, p.y + labelOffsetY)
        .setFontSize(`${labelFontPx}px`);
    }

    // Reposition active packets immediately
    this.syncPacketVisualPositions();
  }

  public startNewRun(): void {
    soundEngine.unlockAndStartBgm();
    soundEngine.playSfx('upgrade_click', { volume: 0.7 });

    this.resetRuntimeState();
    this.screenMode = 'playing';
    this.beginWave(1);
    gameEvents.emit('screen:change', 'playing', this.getStatsCopy());
  }

  private beginWave(waveNum: number): void {
    const cfg = WAVE_CONFIGS[Math.min(waveNum - 1, WAVE_CONFIGS.length - 1)];
    this.stats.wave = waveNum;
    this.stats.remainingInWave = cfg.packetCount;
    this.waveSpawnedCount = 0;
    this.waveResolvedCount = 0;
    this.spawnTimerSec = 0.8; // Spawn first packet quickly so gameplay starts immediately
    this.activeHazard = null;
    this.hazardRemainingSec = 0;
    this.hazardTimerSec = cfg.hazards.length > 0 ? 6.5 : 999;
    this.buildScenarioQueue(waveNum, cfg.packetCount);

    gameEvents.emit('hazard:change', null);
    gameEvents.emit('toast:show', {
      kind: 'gold',
      text: `WAVE ${waveNum}: ${cfg.title.toUpperCase()}`,
      durationMs: 2400,
    });
    this.emitHud();
  }

  private buildScenarioQueue(waveNum: number, count: number): void {
    const eligible = ACTION_SCENARIOS.map((s, idx) => ({ s, idx })).filter(
      (item) => item.s.minWave <= waveNum
    );
    this.scenarioQueue = [];

    // Ensure wave 1 teaches all 4 core checks cleanly first
    if (waveNum === 1) {
      this.scenarioQueue.push(0, 1, 2, 3);
    }

    while (this.scenarioQueue.length < count) {
      const pick = eligible[Math.floor(Math.random() * eligible.length)].idx;
      // Avoid repeating the exact same scenario back-to-back
      if (
        this.scenarioQueue.length > 0 &&
        this.scenarioQueue[this.scenarioQueue.length - 1] === pick &&
        eligible.length > 1
      ) {
        continue;
      }
      this.scenarioQueue.push(pick);
    }
  }

  public startNextWave(): void {
    if (this.screenMode !== 'upgrade') return;
    soundEngine.playSfx('upgrade_click', { volume: 0.7 });
    this.screenMode = 'playing';
    this.beginWave(this.stats.wave + 1);
    gameEvents.emit('screen:change', 'playing', this.getStatsCopy());
  }

  public buyUpgrade(upgradeId: UpgradeId): boolean {
    if (this.screenMode !== 'upgrade') return false;
    const def = UPGRADE_DEFS.find((u) => u.id === upgradeId);
    if (!def) return false;
    const rank = this.upgradeRanks[upgradeId];
    if (rank >= def.maxRank) return false;

    const cost = def.baseCost + rank * def.costStep;
    if (this.stats.credits < cost) return false;

    if (def.isConsumable && this.stats.stability >= this.stats.maxStability) {
      return false;
    }

    this.stats.credits -= cost;
    this.upgradeRanks[upgradeId] += 1;

    if (upgradeId === 'stabilizer_repair') {
      this.stats.stability = Math.min(this.stats.maxStability, this.stats.stability + 22);
    }

    soundEngine.playSfx('upgrade_click', { volume: 0.8 });
    this.emitHud();
    this.emitUpgradeSync();
    return true;
  }

  private emitUpgradeSync(): void {
    const nextCfg = WAVE_CONFIGS[Math.min(this.stats.wave, WAVE_CONFIGS.length - 1)];
    gameEvents.emit('upgrades:sync', {
      credits: this.stats.credits,
      ranks: { ...this.upgradeRanks },
      waveCleared: this.stats.wave,
      nextWaveTitle: nextCfg ? nextCfg.title : 'Final Wave',
    });
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.1);
    this.pollGamepad();
    this.stepSimulation(dtSec);
  }

  public stepSimulation(dtSec: number): void {
    const clampedDt = Math.max(0, Math.min(dtSec, 0.25));
    this.ambientTime += clampedDt;

    // Gentle core nexus rotation
    if (this.coreSprite) {
      const spinSpeed = this.activeHazard === 'power_surge' ? 0.9 : 0.28;
      this.coreSprite.rotation += spinSpeed * clampedDt;
    }

    // Decay screen flashes
    if (this.alertFlashAlpha > 0) {
      this.alertFlashAlpha = Math.max(0, this.alertFlashAlpha - clampedDt * 2.1);
      this.alertOverlay?.setFillStyle(0xff2b44, this.alertFlashAlpha * 0.34);
    } else if (this.goldFlashAlpha > 0) {
      this.goldFlashAlpha = Math.max(0, this.goldFlashAlpha - clampedDt * 2.5);
      this.alertOverlay?.setFillStyle(0xf6d374, this.goldFlashAlpha * 0.18);
    }

    // Advance ripples & sparks
    this.updateRipplesAndSparks(clampedDt);

    if (this.screenMode === 'playing' && !this.paused) {
      this.updateGameplay(clampedDt);
    }

    this.drawConduitsAndEffects();
  }

  private updateGameplay(dtSec: number): void {
    const cfg = WAVE_CONFIGS[Math.min(this.stats.wave - 1, WAVE_CONFIGS.length - 1)];

    // Hazard lifecycle
    if (this.activeHazard) {
      this.hazardRemainingSec -= dtSec;
      if (this.hazardRemainingSec <= 0) {
        this.activeHazard = null;
        gameEvents.emit('hazard:change', null);
      }
    } else if (cfg.hazards.length > 0 && this.waveSpawnedCount >= 2 && this.waveSpawnedCount < cfg.packetCount) {
      this.hazardTimerSec -= dtSec;
      if (this.hazardTimerSec <= 0) {
        this.triggerWaveHazard(cfg.hazards);
        this.hazardTimerSec = 10.5;
      }
    }

    // Spawn packets
    if (this.waveSpawnedCount < cfg.packetCount && this.packets.length < cfg.maxConcurrent) {
      this.spawnTimerSec -= dtSec;
      if (this.spawnTimerSec <= 0) {
        this.spawnNextPacket(cfg);
        this.spawnTimerSec = cfg.spawnIntervalSec;
      }
    }

    // Advance active packets along conduits
    const dampenerRank = this.upgradeRanks.surge_dampener;
    const surgeSpeedBoost = this.activeHazard === 'power_surge' ? Math.max(1.08, 1.32 - dampenerRank * 0.08) : 1.0;
    const gridlockFactor = this.activeHazard === 'gridlock' ? 0.72 : 1.0;

    for (let i = this.packets.length - 1; i >= 0; i--) {
      const pkt = this.packets[i];
      const step = dtSec * surgeSpeedBoost * gridlockFactor;
      pkt.elapsedSec += step;
      pkt.progress = Math.min(1, pkt.elapsedSec / pkt.durationSec);
      pkt.isSurgeAffected = this.activeHazard === 'power_surge';

      if (pkt.progress >= 1) {
        this.handlePacketOverload(pkt);
      }
    }

    // Auto-select most urgent packet if none selected
    if (this.selectedPacketUid === null || !this.packets.some((p) => p.uid === this.selectedPacketUid)) {
      this.selectMostUrgentPacket();
    }

    this.syncPacketVisualPositions();

    // Check wave completion
    if (this.waveResolvedCount >= cfg.packetCount && this.packets.length === 0 && this.stats.stability > 0) {
      this.completeCurrentWave();
    }
  }

  private triggerWaveHazard(pool: HazardType[]): void {
    const hazard = pool[Math.floor(Math.random() * pool.length)];
    soundEngine.playSfx('hazard_surge', { volume: 0.72 });

    if (hazard === 'dual_branch') {
      const cfg = WAVE_CONFIGS[Math.min(this.stats.wave - 1, WAVE_CONFIGS.length - 1)];
      if (this.waveSpawnedCount < cfg.packetCount) {
        this.spawnNextPacket(cfg);
      }
      gameEvents.emit('toast:show', {
        kind: 'hazard',
        text: 'DUAL-BRANCH CRISIS: Two constitutional actions active!',
        durationMs: 2800,
      });
      this.activeHazard = 'dual_branch';
      this.hazardRemainingSec = 4.5;
    } else if (hazard === 'power_surge') {
      this.activeHazard = 'power_surge';
      this.hazardRemainingSec = 6.0;
      gameEvents.emit('toast:show', {
        kind: 'hazard',
        text: 'POWER SURGE: Conduit velocity boosted for 6s!',
        durationMs: 2600,
      });
    } else {
      this.activeHazard = 'gridlock';
      this.hazardRemainingSec = 5.5;
      gameEvents.emit('toast:show', {
        kind: 'hazard',
        text: 'LEGISLATIVE GRIDLOCK: Conduit flow slowed — stabilize carefully!',
        durationMs: 2600,
      });
    }

    gameEvents.emit('hazard:change', this.activeHazard);
  }

  private spawnNextPacket(cfg: (typeof WAVE_CONFIGS)[number]): void {
    const idx = this.scenarioQueue[this.waveSpawnedCount] ?? 0;
    const scenario = ACTION_SCENARIOS[idx];
    this.waveSpawnedCount += 1;

    // Apply Override Relay Booster slowdown on Executive packets
    let duration = cfg.travelDurationSec / scenario.speedMult;
    if (scenario.sourceBranch === 'executive' && this.upgradeRanks.override_relay > 0) {
      duration *= 1 + this.upgradeRanks.override_relay * 0.12;
    }

    const packet: ActivePacket = {
      uid: this.nextPacketUid++,
      scenario,
      sourceBranch: scenario.sourceBranch,
      progress: 0.04,
      durationSec: duration,
      elapsedSec: duration * 0.04,
      isSurgeAffected: this.activeHazard === 'power_surge',
    };

    this.packets.push(packet);
    this.createPacketVisual(packet);

    if (this.selectedPacketUid === null) {
      this.selectedPacketUid = packet.uid;
    }

    // Subtle spawn ripple
    const start = this.domePos[packet.sourceBranch];
    this.ripples.push({
      from: { ...start },
      to: { ...this.corePos },
      progress: 0,
      duration: 0.65,
      color: BRANCH_META[packet.sourceBranch].color,
      width: 4,
    });

    soundEngine.playSfx('packet_spawn', { volume: 0.55 });
  }

  private createPacketVisual(packet: ActivePacket): void {
    const isShort = this.scale.height < 460;
    const cardW = isShort ? 208 : 248;
    const cardH = isShort ? 62 : 76;

    const container = this.add.container(0, 0).setDepth(14);
    const bg = this.add.graphics();
    const barFill = this.add.graphics();
    const reticle = this.add.graphics();

    const branchMeta = BRANCH_META[packet.sourceBranch];
    const branchTag = this.add
      .text(-cardW * 0.5 + 10, -cardH * 0.5 + 6, `FROM ${branchMeta.short}`, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? '9px' : '10px',
        color: branchMeta.hex,
      })
      .setOrigin(0, 0);

    const titleText = this.add
      .text(-cardW * 0.5 + 10, -cardH * 0.5 + (isShort ? 18 : 20), packet.scenario.label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? '12px' : '14px',
        color: '#f5f7f3',
      })
      .setOrigin(0, 0);

    const clueText = this.add
      .text(-cardW * 0.5 + 10, -cardH * 0.5 + (isShort ? 34 : 38), packet.scenario.clue, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? '9px' : '10px',
        color: '#9eb1be',
        wordWrap: { width: cardW - 20 },
      })
      .setOrigin(0, 0);

    container.add([reticle, bg, barFill, branchTag, titleText, clueText]);
    container.setSize(cardW, cardH);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', () => {
      if (this.screenMode !== 'playing' || this.paused) return;
      this.selectedPacketUid = packet.uid;
      soundEngine.playSfx('select_ping', { volume: 0.5 });
      this.syncPacketVisualPositions();
    });

    this.packetVisuals.set(packet.uid, {
      container,
      bg,
      barFill,
      reticle,
      branchTag,
      titleText,
      clueText,
      cardW,
      cardH,
    });
  }

  private syncPacketVisualPositions(): void {
    const activeCount = this.packets.length;
    for (let i = 0; i < activeCount; i++) {
      const pkt = this.packets[i];
      const vis = this.packetVisuals.get(pkt.uid);
      if (!vis) continue;

      const start = this.domePos[pkt.sourceBranch];
      const end = this.corePos;
      const t = Phaser.Math.Clamp(pkt.progress, 0, 1);

      // Slight lateral offset when multiple packets share a conduit so cards never overlap
      let offsetY = 0;
      if (activeCount > 1) {
        const sameBranchIndex = this.packets
          .filter((p) => p.sourceBranch === pkt.sourceBranch)
          .findIndex((p) => p.uid === pkt.uid);
        if (sameBranchIndex > 0) {
          offsetY = sameBranchIndex * 34;
        }
      }

      const x = Phaser.Math.Linear(start.x, end.x, t);
      const y = Phaser.Math.Linear(start.y, end.y, t) + offsetY;
      vis.container.setPosition(x, y);

      const isSelected = pkt.uid === this.selectedPacketUid;
      const urgentColor =
        pkt.progress > 0.72 ? 0xff4b5c : pkt.progress > 0.45 ? 0xffb347 : 0x2be4d2;

      vis.bg.clear();
      vis.bg.fillStyle(0x0c141d, 0.94);
      vis.bg.fillRoundedRect(-vis.cardW * 0.5, -vis.cardH * 0.5, vis.cardW, vis.cardH, 8);
      vis.bg.lineStyle(isSelected ? 2.5 : 1.5, isSelected ? 0xffe394 : urgentColor, 1);
      vis.bg.strokeRoundedRect(-vis.cardW * 0.5, -vis.cardH * 0.5, vis.cardW, vis.cardH, 8);

      // Progress bar along bottom of card
      const barPad = 8;
      const barW = vis.cardW - barPad * 2;
      const barH = 5;
      const barY = vis.cardH * 0.5 - 9;
      vis.barFill.clear();
      vis.barFill.fillStyle(0x1f2d3a, 1);
      vis.barFill.fillRoundedRect(-barW * 0.5, barY, barW, barH, 2);
      vis.barFill.fillStyle(urgentColor, 1);
      vis.barFill.fillRoundedRect(-barW * 0.5, barY, barW * (1 - t), barH, 2);

      // Selected targeting brackets
      vis.reticle.clear();
      if (isSelected) {
        const pulse = 3 + Math.sin(this.ambientTime * 7) * 2;
        const rx = vis.cardW * 0.5 + pulse;
        const ry = vis.cardH * 0.5 + pulse;
        vis.reticle.lineStyle(2, 0xf0c75e, 0.85);
        vis.reticle.strokeRoundedRect(-rx, -ry, rx * 2, ry * 2, 10);
      }
    }
  }

  private onDomeClicked(branch: BranchId): void {
    if (this.screenMode !== 'playing' || this.paused) return;
    // Clicking the Judicial dome fires Judicial Review directly!
    if (branch === 'judicial') {
      this.handleCheckTrigger('judicial_review');
      return;
    }
    // Clicking Legislative dome selects the most urgent packet or flashes hint
    soundEngine.playSfx('select_ping', { volume: 0.45 });
    const target = this.getSelectedPacket();
    if (target && CHECK_DEFS[target.scenario.expectedCheck].branch === branch) {
      gameEvents.emit('toast:show', {
        kind: 'gold',
        text: `Select exact ${BRANCH_META[branch].short} check button [1–4] below!`,
        durationMs: 1800,
      });
    }
  }

  public handleCheckTrigger(checkId: CheckId): boolean {
    if (this.screenMode !== 'playing' || this.paused) return false;
    const packet = this.getSelectedPacket();
    if (!packet) return false;

    const checkDef = CHECK_DEFS[checkId];
    const isCorrect = packet.scenario.expectedCheck === checkId;
    const pktPos = this.getPacketPosition(packet);
    const checkDomePos = this.domePos[checkDef.branch];

    if (isCorrect) {
      this.stats.correctCount += 1;
      this.stats.streak += 1;
      this.stats.maxStreak = Math.max(this.stats.maxStreak, this.stats.streak);
      this.stats.multiplier = Math.min(5, 1 + Math.floor(this.stats.streak / 3));

      const speedBonus = Math.round((1 - packet.progress) * 60);
      const overrideBonus =
        checkId === 'override' ? this.upgradeRanks.override_relay * 35 : 0;
      const gainedScore = (100 + speedBonus + overrideBonus) * this.stats.multiplier;
      const gainedCredits = 22 + this.upgradeRanks.senate_fasttrack * 15 + this.stats.multiplier * 4;

      this.stats.score += gainedScore;
      this.stats.credits += gainedCredits;
      if (this.stats.score > this.bestScore) {
        this.bestScore = this.stats.score;
        this.stats.bestScore = this.bestScore;
      }

      if (checkId === 'judicial_review' && this.upgradeRanks.judicial_amp > 0) {
        this.stats.stability = Math.min(
          this.stats.maxStability,
          this.stats.stability + this.upgradeRanks.judicial_amp * 5
        );
      }

      // Bright gold ripple along conduits!
      this.triggerGoldCircuitRipple(checkDomePos, pktPos);
      this.spawnSparks(pktPos.x, pktPos.y, 0xffe394, 20);
      this.spawnFloatingText(pktPos.x, pktPos.y - 18, `+${gainedScore}`, '#ffe394');
      this.pulseDome(checkDef.branch, 0xffe394);
      this.goldFlashAlpha = 0.75;

      soundEngine.playSfx('chime_gold', { volume: 0.82, jitter: 0.04 });
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(15);
      }

      gameEvents.emit('check:feedback', { checkId, ok: true });
      gameEvents.emit('toast:show', {
        kind: 'gold',
        text: `CIRCUIT STABILIZED · ${checkDef.shortLabel} (${this.stats.multiplier}x)`,
        durationMs: 1700,
      });

      this.removePacket(packet.uid);
      this.waveResolvedCount += 1;
      this.stats.remainingInWave = Math.max(0, this.stats.remainingInWave - 1);
      this.selectMostUrgentPacket();
      this.emitHud();
      return true;
    } else {
      // Wrong / non-constitutional check fired!
      this.stats.wrongCount += 1;
      this.stats.streak = 0;
      this.stats.multiplier = 1;

      const dampMult = Math.max(0.35, 1 - this.upgradeRanks.surge_dampener * 0.22);
      const damage = Math.round(16 * dampMult);
      this.applyStabilityDamage(damage, pktPos);

      const expected = CHECK_DEFS[packet.scenario.expectedCheck];
      gameEvents.emit('check:feedback', { checkId, ok: false });
      gameEvents.emit('toast:show', {
        kind: 'alert',
        text: `SEPARATION OF POWERS ALERT! ${packet.scenario.label} requires ${expected.label}.`,
        durationMs: 3200,
      });

      this.emitHud();
      return false;
    }
  }

  private handlePacketOverload(packet: ActivePacket): void {
    this.stats.overloadCount += 1;
    this.stats.streak = 0;
    this.stats.multiplier = 1;

    const dampMult = Math.max(0.35, 1 - this.upgradeRanks.surge_dampener * 0.22);
    const damage = Math.round(20 * dampMult);
    this.applyStabilityDamage(damage, this.corePos);

    const expected = CHECK_DEFS[packet.scenario.expectedCheck];
    gameEvents.emit('toast:show', {
      kind: 'alert',
      text: `CONDUIT OVERLOAD! ${packet.scenario.label} was unchecked (use ${expected.shortLabel}).`,
      durationMs: 3000,
    });

    this.removePacket(packet.uid);
    this.waveResolvedCount += 1;
    this.stats.remainingInWave = Math.max(0, this.stats.remainingInWave - 1);
    this.selectMostUrgentPacket();
    this.emitHud();
  }

  private applyStabilityDamage(amount: number, impactPos: Point2D): void {
    this.stats.stability = Math.max(0, this.stats.stability - amount);
    this.alertFlashAlpha = 1.0;
    this.cameras.main.shake(180, 0.006);
    this.spawnSparks(impactPos.x, impactPos.y, 0xff4b5c, 18);
    this.spawnFloatingText(impactPos.x, impactPos.y - 20, `-${amount}% STABILITY`, '#ff6b7b');

    // Red alert ripple
    this.ripples.push({
      from: { ...impactPos },
      to: { ...this.corePos },
      progress: 0,
      duration: 0.45,
      color: 0xff3b52,
      width: 8,
    });

    soundEngine.playSfx('alert_buzz', { volume: 0.85 });
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([35, 25, 35]);
    }

    if (this.stats.stability <= 0) {
      this.endRun(false);
    }
  }

  private completeCurrentWave(): void {
    soundEngine.playSfx('wave_fanfare', { volume: 0.85 });
    this.goldFlashAlpha = 1.0;

    // Gold celebration ripples along entire triangle
    this.ripples.push(
      { from: { ...this.domePos.legislative }, to: { ...this.domePos.executive }, progress: 0, duration: 0.75, color: 0xffe394, width: 9 },
      { from: { ...this.domePos.executive }, to: { ...this.domePos.judicial }, progress: 0, duration: 0.75, color: 0xffe394, width: 9 },
      { from: { ...this.domePos.judicial }, to: { ...this.domePos.legislative }, progress: 0, duration: 0.75, color: 0xffe394, width: 9 }
    );

    // Wave clear bonus credits
    this.stats.credits += 45 + this.stats.wave * 10;
    this.stats.score += 200 * this.stats.wave;
    if (this.stats.score > this.bestScore) {
      this.bestScore = this.stats.score;
      this.stats.bestScore = this.bestScore;
      void saveState('high_score', this.bestScore);
    }

    if (this.stats.wave >= WAVE_CONFIGS.length) {
      this.endRun(true);
      return;
    }

    this.screenMode = 'upgrade';
    this.emitHud();
    this.emitUpgradeSync();
    gameEvents.emit('screen:change', 'upgrade', this.getStatsCopy());
  }

  private endRun(victory: boolean): void {
    this.clearAllPackets();
    this.stats.victory = victory;
    this.screenMode = 'gameover';

    if (this.stats.score > this.bestScore) {
      this.bestScore = this.stats.score;
      this.stats.bestScore = this.bestScore;
    }
    void saveState('high_score', this.bestScore);

    this.emitHud();
    gameEvents.emit('screen:change', 'gameover', this.getStatsCopy());
  }

  private triggerGoldCircuitRipple(fromDome: Point2D, hitPoint: Point2D): void {
    this.ripples.push(
      { from: { ...fromDome }, to: { ...hitPoint }, progress: 0, duration: 0.42, color: 0xffe394, width: 10 },
      { from: { ...hitPoint }, to: { ...this.corePos }, progress: 0, duration: 0.48, color: 0xf0c75e, width: 8 },
      { from: { ...this.corePos }, to: { ...this.domePos.legislative }, progress: 0, duration: 0.58, color: 0x2be4d2, width: 5 },
      { from: { ...this.corePos }, to: { ...this.domePos.executive }, progress: 0, duration: 0.58, color: 0x2be4d2, width: 5 },
      { from: { ...this.corePos }, to: { ...this.domePos.judicial }, progress: 0, duration: 0.58, color: 0x2be4d2, width: 5 }
    );
  }

  private pulseDome(branch: BranchId, tintColor: number): void {
    const sprite = this.domeSprites[branch];
    if (!sprite) return;
    sprite.setTint(tintColor);
    this.tweens.add({
      targets: sprite,
      scaleX: this.domeScale * 1.12,
      scaleY: this.domeScale * 1.12,
      duration: 110,
      yoyo: true,
      ease: 'Sine.easeOut',
      onComplete: () => {
        sprite.clearTint();
        sprite.setScale(this.domeScale);
      },
    });
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 140;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.28,
        size: 2.5 + Math.random() * 3,
        color,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        color,
        stroke: '#080e14',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private updateRipplesAndSparks(dtSec: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.progress += dtSec / r.duration;
      if (r.progress >= 1) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dtSec;
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      s.vx *= 0.94;
      s.vy *= 0.94;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }
  }

  private drawConduitsAndEffects(): void {
    this.conduitGfx.clear();
    this.effectGfx.clear();

    const leg = this.domePos.legislative;
    const exec = this.domePos.executive;
    const jud = this.domePos.judicial;
    const core = this.corePos;

    // Outer constitutional triangle conduits (gold & teal dual rail)
    this.drawDualConduit(leg, exec, 0xf0c75e, 0x2be4d2, 0.45);
    this.drawDualConduit(exec, jud, 0xf0c75e, 0x2be4d2, 0.45);
    this.drawDualConduit(jud, leg, 0xf0c75e, 0x2be4d2, 0.45);

    // Inner spokes from each dome into the Constitutional Core Nexus
    this.drawDualConduit(leg, core, 0xf0c75e, 0x2be4d2, 0.78);
    this.drawDualConduit(exec, core, 0xff9a52, 0xf0c75e, 0.78);
    this.drawDualConduit(jud, core, 0x2be4d2, 0xf0c75e, 0.78);

    // Ambient traveling teal/gold energy pulses along conduits
    const pulseT1 = (this.ambientTime * 0.35) % 1;
    const pulseT2 = (this.ambientTime * 0.35 + 0.5) % 1;
    this.drawPulseOrb(leg, exec, pulseT1, 0x2be4d2, 4);
    this.drawPulseOrb(exec, jud, pulseT2, 0xf0c75e, 4);
    this.drawPulseOrb(jud, leg, pulseT1, 0x2be4d2, 4);

    // Subtle glowing ring around core nexus
    const coreGlowColor = this.stats.stability <= 35 ? 0xff4b5c : 0xf0c75e;
    const ringRadius = 56 * (this.coreScale / 0.42);
    const pulseAlpha = 0.25 + 0.15 * Math.sin(this.ambientTime * 4);
    this.conduitGfx.lineStyle(3, coreGlowColor, pulseAlpha);
    this.conduitGfx.strokeCircle(core.x, core.y, ringRadius);

    // Active gold/red ripple waves
    for (const r of this.ripples) {
      const alpha = Math.max(0, 1 - r.progress);
      const px = Phaser.Math.Linear(r.from.x, r.to.x, r.progress);
      const py = Phaser.Math.Linear(r.from.y, r.to.y, r.progress);

      // Glowing trail segment
      const tailT = Math.max(0, r.progress - 0.28);
      const tx = Phaser.Math.Linear(r.from.x, r.to.x, tailT);
      const ty = Phaser.Math.Linear(r.from.y, r.to.y, tailT);

      this.effectGfx.lineStyle(r.width * 1.8, r.color, alpha * 0.35);
      this.effectGfx.lineBetween(tx, ty, px, py);
      this.effectGfx.lineStyle(r.width * 0.75, 0xffffff, alpha * 0.85);
      this.effectGfx.lineBetween(tx, ty, px, py);

      this.effectGfx.fillStyle(r.color, alpha);
      this.effectGfx.fillCircle(px, py, r.width * 1.1);
    }

    // Sparks
    for (const s of this.sparks) {
      const a = Math.max(0, 1 - s.life / s.maxLife);
      this.effectGfx.fillStyle(s.color, a);
      this.effectGfx.fillCircle(s.x, s.y, s.size * a);
    }
  }

  private drawDualConduit(
    a: Point2D,
    b: Point2D,
    outerColor: number,
    innerColor: number,
    alpha: number
  ): void {
    const surgeAlpha = this.activeHazard === 'power_surge' ? 0.25 : 0;
    this.conduitGfx.lineStyle(10, outerColor, 0.14 + surgeAlpha * 0.4);
    this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);

    this.conduitGfx.lineStyle(4, outerColor, alpha * 0.65);
    this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);

    this.conduitGfx.lineStyle(1.6, innerColor, Math.min(1, alpha + 0.15));
    this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);
  }

  private drawPulseOrb(a: Point2D, b: Point2D, t: number, color: number, radius: number): void {
    const x = Phaser.Math.Linear(a.x, b.x, t);
    const y = Phaser.Math.Linear(a.y, b.y, t);
    this.conduitGfx.fillStyle(color, 0.25);
    this.conduitGfx.fillCircle(x, y, radius * 2.1);
    this.conduitGfx.fillStyle(color, 0.9);
    this.conduitGfx.fillCircle(x, y, radius);
  }

  private getPacketPosition(packet: ActivePacket): Point2D {
    const start = this.domePos[packet.sourceBranch];
    return {
      x: Phaser.Math.Linear(start.x, this.corePos.x, packet.progress),
      y: Phaser.Math.Linear(start.y, this.corePos.y, packet.progress),
    };
  }

  private getSelectedPacket(): ActivePacket | null {
    if (this.packets.length === 0) return null;
    if (this.selectedPacketUid !== null) {
      const found = this.packets.find((p) => p.uid === this.selectedPacketUid);
      if (found) return found;
    }
    this.selectMostUrgentPacket();
    return this.packets.find((p) => p.uid === this.selectedPacketUid) ?? this.packets[0] ?? null;
  }

  private selectMostUrgentPacket(): void {
    if (this.packets.length === 0) {
      this.selectedPacketUid = null;
      return;
    }
    let best = this.packets[0];
    for (const p of this.packets) {
      if (p.progress > best.progress) best = p;
    }
    this.selectedPacketUid = best.uid;
  }

  private cycleSelectedPacket(): void {
    if (this.packets.length <= 1) return;
    const idx = this.packets.findIndex((p) => p.uid === this.selectedPacketUid);
    const nextIdx = (idx + 1) % this.packets.length;
    this.selectedPacketUid = this.packets[nextIdx].uid;
    soundEngine.playSfx('select_ping', { volume: 0.45 });
    this.syncPacketVisualPositions();
  }

  private removePacket(uid: number): void {
    const idx = this.packets.findIndex((p) => p.uid === uid);
    if (idx !== -1) this.packets.splice(idx, 1);
    const vis = this.packetVisuals.get(uid);
    if (vis) {
      vis.container.destroy(true);
      this.packetVisuals.delete(uid);
    }
  }

  private clearAllPackets(): void {
    for (const vis of this.packetVisuals.values()) {
      vis.container.destroy(true);
    }
    this.packetVisuals.clear();
    this.packets = [];
    this.selectedPacketUid = null;
  }

  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad || this.screenMode !== 'playing' || this.paused) return;

    const map: CheckId[] = ['override', 'judicial_review', 'senate_confirm', 'impeach'];
    for (let i = 0; i < 4; i++) {
      const pressed = Boolean(pad.buttons[i]?.pressed);
      if (pressed && !this.lastGamepadButtons[i]) {
        this.handleCheckTrigger(map[i]);
      }
      this.lastGamepadButtons[i] = pressed;
    }
  }

  private getStatsCopy(): RunStats {
    return { ...this.stats };
  }

  private emitHud(): void {
    gameEvents.emit('hud:update', this.getStatsCopy());
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public getSnapshot(): GameStateSnapshot {
    const sel = this.getSelectedPacket();
    return {
      screen: this.screenMode,
      score: this.stats.score,
      lives: Math.ceil(this.stats.stability / 20),
      stability: this.stats.stability,
      wave: this.stats.wave,
      streak: this.stats.streak,
      credits: this.stats.credits,
      activePackets: this.packets.length,
      selectedPacketLabel: sel ? sel.scenario.label : null,
      activeHazard: this.activeHazard,
      player: {
        x: Math.round(this.corePos.x),
        y: Math.round(this.corePos.y),
        selectedPacketUid: this.selectedPacketUid,
      },
    };
  }
}

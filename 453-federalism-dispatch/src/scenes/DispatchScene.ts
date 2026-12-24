import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DispatchAudio } from '../audio';
import { POLICY_DECK, SHIFTS } from '../data/policies';
import {
  GameStateSnapshot,
  Jurisdiction,
  MissedRuling,
  PolicyCard,
  ShiftConfig,
} from '../types';

interface EnvelopeItem {
  card: PolicyCard;
  container: Phaser.GameObjects.Container;
  slotIndex: number;
  homeX: number;
  homeY: number;
  isDragging: boolean;
  dragStartX: number;
  dragStartY: number;
  selectFrame: Phaser.GameObjects.Graphics;
  pulseTween?: Phaser.Tweens.Tween;
}

interface VennMetrics {
  cx: number;
  cy: number;
  radius: number;
  offset: number;
  leftX: number;
  rightX: number;
  trayY: number;
  trayH: number;
  cardW: number;
  cardH: number;
  hudH: number;
  isCompact: boolean;
}

const COLOR_NAVY_FILL = 0x112b52;
const COLOR_NAVY_STROKE = 0x62b0f0;
const COLOR_CRIMSON_FILL = 0x5c1725;
const COLOR_CRIMSON_STROKE = 0xe86c82;
const COLOR_GOLD_FILL = 0x99701c;
const COLOR_GOLD_STROKE = 0xf5d273;
const COLOR_INK = '#10203a';

const ZONE_LABELS: Record<Jurisdiction, string> = {
  federal: 'FEDERAL ONLY',
  concurrent: 'CONCURRENT',
  state: 'STATE ONLY',
};

export class DispatchScene extends Phaser.Scene {
  private audio!: DispatchAudio;

  // Game state
  private screen: 'title' | 'playing' | 'summary' | 'gameover' = 'title';
  private dayIndex = 0; // 0-based into SHIFTS
  private score = 0;
  private highScore = 0;
  private lives = 5;
  private readonly maxLives = 5;
  private streak = 0;
  private bestStreak = 0;
  private sortedCount = 0;
  private totalAttempts = 0;
  private injunctionCount = 0;
  private timeRemaining = 95;
  private spawnTimer = 0;
  private lockoutRemaining = 0;
  private lockoutDuration = 2.6;
  private paused = false;

  private deckPool: PolicyCard[] = [];
  private queue: EnvelopeItem[] = [];
  private selectedItem: EnvelopeItem | null = null;
  private hoveredZone: Jurisdiction | null = null;
  private missedRulings: MissedRuling[] = [];

  // Visuals
  private metrics!: VennMetrics;
  private deskBg!: Phaser.GameObjects.Image;
  private deskShade!: Phaser.GameObjects.Rectangle;
  private vennGfx!: Phaser.GameObjects.Graphics;
  private highlightGfx!: Phaser.GameObjects.Graphics;
  private trayGfx!: Phaser.GameObjects.Graphics;

  private sealFederal!: Phaser.GameObjects.Image;
  private sealState!: Phaser.GameObjects.Image;
  private sealConcurrent!: Phaser.GameObjects.Image;

  private zoneTextFederal!: Phaser.GameObjects.Text;
  private zoneSubFederal!: Phaser.GameObjects.Text;
  private zoneTextState!: Phaser.GameObjects.Text;
  private zoneSubState!: Phaser.GameObjects.Text;
  private zoneTextConcurrent!: Phaser.GameObjects.Text;
  private zoneSubConcurrent!: Phaser.GameObjects.Text;
  private targetCallout!: Phaser.GameObjects.Text;
  private trayLabel!: Phaser.GameObjects.Text;

  // HUD
  private hudContainer!: Phaser.GameObjects.Container;
  private hudBg!: Phaser.GameObjects.Rectangle;
  private hudDayText!: Phaser.GameObjects.Text;
  private hudQuotaText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private hudTimerText!: Phaser.GameObjects.Text;
  private hudLivesLabel!: Phaser.GameObjects.Text;
  private hudLivesGfx!: Phaser.GameObjects.Graphics;
  private muteBtnBg!: Phaser.GameObjects.Rectangle;
  private muteBtnText!: Phaser.GameObjects.Text;

  // Feedback banner
  private feedbackContainer!: Phaser.GameObjects.Container;
  private feedbackBg!: Phaser.GameObjects.Graphics;
  private feedbackIcon!: Phaser.GameObjects.Image;
  private feedbackTitle!: Phaser.GameObjects.Text;
  private feedbackBody!: Phaser.GameObjects.Text;
  private feedbackTimer = 0;

  // Lockout overlay
  private lockoutContainer!: Phaser.GameObjects.Container;
  private lockoutDim!: Phaser.GameObjects.Rectangle;
  private lockoutCard!: Phaser.GameObjects.Graphics;
  private lockoutGavel!: Phaser.GameObjects.Image;
  private lockoutTitle!: Phaser.GameObjects.Text;
  private lockoutReason!: Phaser.GameObjects.Text;
  private lockoutBarGfx!: Phaser.GameObjects.Graphics;
  private lockoutCountdownText!: Phaser.GameObjects.Text;

  // Title & Summary overlays
  private titleOverlay!: Phaser.GameObjects.Container;
  private summaryOverlay!: Phaser.GameObjects.Container;

  // Particle texture key
  private readonly sparkKey = 'gold_spark_tex';
  private pointerX = 640;
  private pointerY = 360;
  private isCoarsePointer = false;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DispatchScene' });
  }

  public preload(): void {
    this.load.image('desk_bg', 'assets/backgrounds/dispatch_desk.png');
    this.load.image('env_standard', 'assets/sprites/envelope_standard.png');
    this.load.image('env_supremacy', 'assets/sprites/envelope_supremacy.png');
    this.load.image('seal_federal', 'assets/sprites/seal_federal.png');
    this.load.image('seal_state', 'assets/sprites/seal_state.png');
    this.load.image('seal_concurrent', 'assets/sprites/seal_concurrent.png');
    this.load.image('stamp_gold', 'assets/sprites/stamp_gold.png');
    this.load.image('gavel', 'assets/sprites/gavel_injunction.png');
  }

  public create(): void {
    this.resetRunFlags();
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);

    this.audio = new DispatchAudio();
    void this.hydrateSave();
    this.ensureSparkTexture();

    // Background desk
    this.deskBg = this.add.image(0, 0, 'desk_bg').setOrigin(0.5).setDepth(0);
    this.deskShade = this.add
      .rectangle(0, 0, 100, 100, 0x08162a, 0.24)
      .setOrigin(0.5)
      .setDepth(1);

    // Venn & tray graphics layers
    this.vennGfx = this.add.graphics().setDepth(5);
    this.highlightGfx = this.add.graphics().setDepth(6);
    this.trayGfx = this.add.graphics().setDepth(7);

    // Jurisdiction seals
    this.sealFederal = this.add.image(0, 0, 'seal_federal').setDepth(8).setAlpha(0.95);
    this.sealState = this.add.image(0, 0, 'seal_state').setDepth(8).setAlpha(0.95);
    this.sealConcurrent = this.add.image(0, 0, 'seal_concurrent').setDepth(9).setAlpha(0.96);

    // Zone text labels
    this.zoneTextFederal = this.add
      .text(0, 0, 'FEDERAL ONLY', {
        fontFamily: 'Spectral, serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#e8f3ff',
        stroke: '#09182e',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.zoneSubFederal = this.add
      .text(0, 0, 'Enumerated · Art. I, Sec. 8\n[1] · Supremacy Authority', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#b7d8f7',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.zoneTextState = this.add
      .text(0, 0, 'STATE ONLY', {
        fontFamily: 'Spectral, serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffeef1',
        stroke: '#2e0810',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.zoneSubState = this.add
      .text(0, 0, 'Reserved · 10th Amendment\n[3] · Local & State Powers', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#f5c2cb',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.zoneTextConcurrent = this.add
      .text(0, 0, 'CONCURRENT', {
        fontFamily: 'Spectral, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fff6da',
        stroke: '#362304',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.zoneSubConcurrent = this.add
      .text(0, 0, 'Shared Powers\n[2] · Both', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#f7e1a0',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.targetCallout = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff3c4',
        backgroundColor: '#0a1c36',
        padding: { left: 10, right: 10, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setDepth(15)
      .setVisible(false);

    this.trayLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#9ec5eb',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.buildHud();
    this.buildFeedbackBanner();
    this.buildLockoutOverlay();
    this.buildTitleOverlay();
    this.buildSummaryOverlay();

    this.bindInputs();

    // Layout once now and on resize
    this.layout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.clearQueue();
    });

    this.registerWindowHandle();
  }

  private resetRunFlags(): void {
    this.screen = 'title';
    this.dayIndex = 0;
    this.score = 0;
    this.lives = this.maxLives;
    this.streak = 0;
    this.bestStreak = 0;
    this.sortedCount = 0;
    this.totalAttempts = 0;
    this.injunctionCount = 0;
    this.timeRemaining = SHIFTS[0].timeLimitSec;
    this.spawnTimer = 0;
    this.lockoutRemaining = 0;
    this.paused = false;
    this.selectedItem = null;
    this.hoveredZone = null;
    this.missedRulings = [];
    this.queue = [];
  }

  private async hydrateSave(): Promise<void> {
    const savedHigh = await loadState<number>('high_score', 0);
    if (Number.isFinite(savedHigh) && savedHigh > this.highScore) {
      this.highScore = savedHigh;
    }
  }

  private ensureSparkTexture(): void {
    if (this.textures.exists(this.sparkKey)) return;
    const g = this.add.graphics();
    g.fillStyle(0xffdf7a, 1);
    g.fillCircle(8, 8, 7);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(8, 8, 3);
    g.generateTexture(this.sparkKey, 16, 16);
    g.destroy();
  }

  private buildHud(): void {
    this.hudContainer = this.add.container(0, 0).setDepth(40);
    this.hudBg = this.add.rectangle(0, 0, 1280, 54, 0x09172c, 0.94).setOrigin(0, 0);
    const bottomRule = this.add.rectangle(0, 53, 1280, 2, 0xd4ad52, 0.7).setOrigin(0, 0);
    bottomRule.setName('hudRule');

    this.hudDayText = this.add
      .text(0, 0, 'DAY 1 · MORNING DOCKET', {
        fontFamily: 'Spectral, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f7e4b4',
      })
      .setOrigin(0, 0.5);

    this.hudQuotaText = this.add
      .text(0, 0, 'QUOTA 0/8', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#9fd2ff',
      })
      .setOrigin(0.5);

    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffe28a',
      })
      .setOrigin(0.5);

    this.hudStreakText = this.add
      .text(0, 0, 'STREAK x0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#7ef0b8',
      })
      .setOrigin(0.5);

    this.hudLivesLabel = this.add
      .text(0, 0, 'AUDIT', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c7ddf5',
      })
      .setOrigin(1, 0.5);

    this.hudLivesGfx = this.add.graphics();

    this.hudTimerText = this.add
      .text(0, 0, '01:35', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(1, 0.5);

    this.muteBtnBg = this.add
      .rectangle(0, 0, 44, 36, 0x163159, 1)
      .setStrokeStyle(1.5, 0xd4ad52, 0.85)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(0, 0, 'SFX', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f7e4b4',
      })
      .setOrigin(0.5);

    this.muteBtnBg.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      void this.audio.initAndUnlock();
      const muted = this.audio.toggleMute();
      this.muteBtnText.setText(muted ? 'OFF' : 'SFX');
      this.muteBtnBg.setFillStyle(muted ? 0x3b1824 : 0x163159, 1);
      if (!muted) this.audio.playSfx('click');
    });

    this.hudContainer.add([
      this.hudBg,
      bottomRule,
      this.hudDayText,
      this.hudQuotaText,
      this.hudScoreText,
      this.hudStreakText,
      this.hudLivesLabel,
      this.hudLivesGfx,
      this.hudTimerText,
      this.muteBtnBg,
      this.muteBtnText,
    ]);
    this.hudContainer.setScrollFactor(0, 0, true);
  }

  private buildFeedbackBanner(): void {
    this.feedbackContainer = this.add.container(0, 0).setDepth(55).setVisible(false);
    this.feedbackBg = this.add.graphics();
    this.feedbackIcon = this.add.image(-250, 0, 'gavel').setDisplaySize(44, 44);
    this.feedbackTitle = this.add
      .text(-215, -14, 'COURT INJUNCTION', {
        fontFamily: 'Spectral, serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffd1d9',
      })
      .setOrigin(0, 0.5);
    this.feedbackBody = this.add
      .text(-215, 9, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#ffffff',
        wordWrap: { width: 470 },
      })
      .setOrigin(0, 0.5);

    this.feedbackContainer.add([
      this.feedbackBg,
      this.feedbackIcon,
      this.feedbackTitle,
      this.feedbackBody,
    ]);
  }

  private buildLockoutOverlay(): void {
    this.lockoutContainer = this.add.container(0, 0).setDepth(75).setVisible(false);
    this.lockoutDim = this.add
      .rectangle(0, 0, 1280, 720, 0x2b0710, 0.68)
      .setOrigin(0.5)
      .setInteractive(); // Blocks clicks during lockout
    this.lockoutCard = this.add.graphics();
    this.lockoutGavel = this.add.image(0, -68, 'gavel').setDisplaySize(76, 76);
    this.lockoutTitle = this.add
      .text(0, -10, 'INJUNCTION AUDIT — DESK LOCKED', {
        fontFamily: 'Spectral, serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffd9df',
      })
      .setOrigin(0.5);
    this.lockoutReason = this.add
      .text(0, 30, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#fff2f4',
        align: 'center',
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5);
    this.lockoutBarGfx = this.add.graphics();
    this.lockoutCountdownText = this.add
      .text(0, 95, 'Resuming in 2.6s...', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffcf70',
      })
      .setOrigin(0.5);

    this.lockoutContainer.add([
      this.lockoutDim,
      this.lockoutCard,
      this.lockoutGavel,
      this.lockoutTitle,
      this.lockoutReason,
      this.lockoutBarGfx,
      this.lockoutCountdownText,
    ]);
  }

  private buildTitleOverlay(): void {
    this.titleOverlay = this.add.container(0, 0).setDepth(90);
    this.rebuildTitleOverlayContent(this.scale.width, this.scale.height);
  }

  private rebuildTitleOverlayContent(w: number, h: number): void {
    this.titleOverlay.removeAll(true);
    const compact = w < 760 || h < 500;
    const panelW = Math.min(w - 32, compact ? 520 : 660);
    const panelH = Math.min(h - 32, compact ? 330 : 410);

    const dim = this.add
      .rectangle(w / 2, h / 2, w, h, 0x061326, 0.72)
      .setInteractive();

    const card = this.add.graphics();
    const x0 = w / 2 - panelW / 2;
    const y0 = h / 2 - panelH / 2;
    card.fillStyle(0x0c1f3d, 0.96);
    card.fillRoundedRect(x0, y0, panelW, panelH, 14);
    card.lineStyle(2.5, 0xdcb65c, 0.95);
    card.strokeRoundedRect(x0, y0, panelW, panelH, 14);
    card.lineStyle(1, 0x5ca4e6, 0.45);
    card.strokeRoundedRect(x0 + 8, y0 + 8, panelW - 16, panelH - 16, 10);

    // Three seals crest row
    const sealSize = compact ? 46 : 62;
    const sealY = y0 + (compact ? 42 : 56);
    const sFed = this.add.image(w / 2 - sealSize * 1.15, sealY, 'seal_federal').setDisplaySize(sealSize, sealSize);
    const sCon = this.add.image(w / 2, sealY - 4, 'seal_concurrent').setDisplaySize(sealSize * 1.08, sealSize * 1.08);
    const sSta = this.add.image(w / 2 + sealSize * 1.15, sealY, 'seal_state').setDisplaySize(sealSize, sealSize);

    const title = this.add
      .text(w / 2, sealY + (compact ? 46 : 62), 'FEDERALISM DISPATCH', {
        fontFamily: 'Spectral, serif',
        fontSize: compact ? '28px' : '38px',
        fontStyle: 'bold',
        color: '#f9e7bc',
        stroke: '#061224',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(
        w / 2,
        title.y + (compact ? 32 : 40),
        'Sort constitutional rulings into Federal, State, or Concurrent jurisdiction.\nEnforce the Supremacy Clause when states overstep federal authority.',
        {
          fontFamily: 'SpaceMono, monospace',
          fontSize: compact ? '12px' : '13px',
          color: '#cfe3fa',
          align: 'center',
          wordWrap: { width: panelW - 48 },
        },
      )
      .setOrigin(0.5);

    // 3-zone legend chips
    const chipY = sub.y + (compact ? 44 : 58);
    const chipW = Math.min(176, (panelW - 64) / 3);
    const chipH = compact ? 42 : 48;
    const chips: Array<{ dx: number; fill: number; stroke: number; label: string; sub: string }> = [
      { dx: -(chipW + 10), fill: COLOR_NAVY_FILL, stroke: COLOR_NAVY_STROKE, label: 'FEDERAL', sub: 'Art. I Enumerated' },
      { dx: 0, fill: COLOR_GOLD_FILL, stroke: COLOR_GOLD_STROKE, label: 'CONCURRENT', sub: 'Shared Powers' },
      { dx: chipW + 10, fill: COLOR_CRIMSON_FILL, stroke: COLOR_CRIMSON_STROKE, label: 'STATE', sub: '10th Amend.' },
    ];
    const chipObjects: Phaser.GameObjects.GameObject[] = [];
    for (const c of chips) {
      const g = this.add.graphics();
      g.fillStyle(c.fill, 0.92);
      g.fillRoundedRect(w / 2 + c.dx - chipW / 2, chipY - chipH / 2, chipW, chipH, 8);
      g.lineStyle(1.5, c.stroke, 0.9);
      g.strokeRoundedRect(w / 2 + c.dx - chipW / 2, chipY - chipH / 2, chipW, chipH, 8);
      const t1 = this.add
        .text(w / 2 + c.dx, chipY - 8, c.label, {
          fontFamily: 'Spectral, serif',
          fontSize: compact ? '13px' : '15px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(w / 2 + c.dx, chipY + 10, c.sub, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#e5eef9',
        })
        .setOrigin(0.5);
      chipObjects.push(g, t1, t2);
    }

    // Start CTA button
    const btnY = y0 + panelH - (compact ? 44 : 58);
    const btnW = compact ? 220 : 250;
    const btnH = 50;
    const btnBg = this.add
      .rectangle(w / 2, btnY, btnW, btnH, 0xd4a438, 1)
      .setStrokeStyle(2.5, 0xfff0be, 1)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(w / 2, btnY, 'START SHIFT', {
        fontFamily: 'Spectral, serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#111c30',
      })
      .setOrigin(0.5);

    const startHandler = () => {
      void this.audio.initAndUnlock();
      this.audio.playSfx('click');
      this.startShift(1);
    };
    btnBg.on('pointerdown', startHandler);
    btnBg.on('pointerover', () => btnBg.setFillStyle(0xe8bc52, 1));
    btnBg.on('pointerout', () => btnBg.setFillStyle(0xd4a438, 1));

    const hintText = this.add
      .text(
        w / 2,
        btnY + 34,
        this.isCoarsePointer
          ? 'Drag envelopes or tap to select & route'
          : 'Drag envelopes, click to route, or press [1] [2] [3]',
        {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#9ec5eb',
        },
      )
      .setOrigin(0.5);

    this.titleOverlay.add([
      dim,
      card,
      sFed,
      sCon,
      sSta,
      title,
      sub,
      ...chipObjects,
      btnBg,
      btnText,
      hintText,
    ]);
    this.titleOverlay.setVisible(this.screen === 'title');
  }

  private buildSummaryOverlay(): void {
    this.summaryOverlay = this.add.container(0, 0).setDepth(92).setVisible(false);
  }

  private showSummaryOverlay(victory: boolean): void {
    this.summaryOverlay.removeAll(true);
    const w = this.scale.width;
    const h = this.scale.height;
    const compact = w < 760 || h < 500;
    const shift = SHIFTS[this.dayIndex];
    const hasNextDay = victory && this.dayIndex < SHIFTS.length - 1;

    const panelW = Math.min(w - 32, compact ? 520 : 620);
    const hasMisses = this.missedRulings.length > 0;
    const panelH = Math.min(h - 28, compact ? (hasMisses ? 345 : 290) : hasMisses ? 440 : 350);
    const x0 = w / 2 - panelW / 2;
    const y0 = h / 2 - panelH / 2;

    const dim = this.add.rectangle(w / 2, h / 2, w, h, 0x061224, 0.78).setInteractive();
    const card = this.add.graphics();
    card.fillStyle(0x0c1f3d, 0.97);
    card.fillRoundedRect(x0, y0, panelW, panelH, 14);
    card.lineStyle(2.5, victory ? 0xe5bf5e : 0xe05d72, 0.96);
    card.strokeRoundedRect(x0, y0, panelW, panelH, 14);

    const icon = this.add
      .image(w / 2, y0 + 38, victory ? 'stamp_gold' : 'gavel')
      .setDisplaySize(compact ? 48 : 60, compact ? 48 : 60);

    const header = this.add
      .text(
        w / 2,
        y0 + (compact ? 74 : 84),
        victory ? `${shift.name.toUpperCase()} — COMPLETE` : 'DISPATCH AUDIT SUSPENSION',
        {
          fontFamily: 'Spectral, serif',
          fontSize: compact ? '20px' : '25px',
          fontStyle: 'bold',
          color: victory ? '#fae4a7' : '#ffc9d2',
        },
      )
      .setOrigin(0.5);

    const acc = this.totalAttempts > 0 ? Math.round((this.sortedCount / this.totalAttempts) * 100) : 100;
    const statsText = this.add
      .text(
        w / 2,
        header.y + (compact ? 36 : 44),
        `SCORE: ${this.score}   ·   ACCURACY: ${acc}%   ·   BEST STREAK: x${this.bestStreak}\nSORTED: ${this.sortedCount}/${shift.quota}   ·   HIGH SCORE: ${this.highScore}`,
        {
          fontFamily: 'SpaceMono, monospace',
          fontSize: compact ? '12px' : '14px',
          fontStyle: 'bold',
          color: '#dceeff',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    const extras: Phaser.GameObjects.GameObject[] = [];
    if (hasMisses) {
      const reviewY = statsText.y + (compact ? 38 : 48);
      const revHead = this.add
        .text(x0 + 24, reviewY, 'INJUNCTION REVIEW:', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ff9ead',
        })
        .setOrigin(0, 0.5);
      extras.push(revHead);

      const shown = this.missedRulings.slice(0, compact ? 1 : 2);
      shown.forEach((m, idx) => {
        const line = this.add
          .text(
            x0 + 24,
            reviewY + 20 + idx * 44,
            `• ${m.card.title} → ${ZONE_LABELS[m.card.correctZone]} (${m.card.constitutionalBasis})`,
            {
              fontFamily: 'SpaceMono, monospace',
              fontSize: compact ? '11px' : '12px',
              color: '#f3f7fc',
              wordWrap: { width: panelW - 48 },
            },
          )
          .setOrigin(0, 0);
        extras.push(line);
      });
    }

    const btnY = y0 + panelH - 42;
    const primaryLabel = hasNextDay
      ? `NEXT: DAY ${this.dayIndex + 2}`
      : victory
      ? 'PLAY AGAIN'
      : 'RETRY SHIFT';

    const btnBg = this.add
      .rectangle(w / 2, btnY, 240, 48, victory ? 0xd4a438 : 0xc73c54, 1)
      .setStrokeStyle(2, 0xfff2cc, 0.95)
      .setInteractive({ useHandCursor: true });
    const btnTxt = this.add
      .text(w / 2, btnY, primaryLabel, {
        fontFamily: 'Spectral, serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: victory ? '#111c30' : '#ffffff',
      })
      .setOrigin(0.5);

    btnBg.on('pointerdown', () => {
      void this.audio.initAndUnlock();
      this.audio.playSfx('click');
      if (hasNextDay) {
        this.startShift(this.dayIndex + 2);
      } else if (victory) {
        this.score = 0;
        this.startShift(1);
      } else {
        this.startShift(this.dayIndex + 1);
      }
    });

    this.summaryOverlay.add([dim, card, icon, header, statsText, ...extras, btnBg, btnTxt]);
    this.summaryOverlay.setVisible(true);
  }

  private bindInputs(): void {
    // Pointer move / click on Venn zones for tap-to-select + tap-zone accessibility
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      if (this.screen === 'playing' && this.lockoutRemaining <= 0 && this.selectedItem && !this.selectedItem.isDragging) {
        this.setHoveredZone(this.getZoneAt(p.x, p.y));
      }
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      void this.audio.initAndUnlock();

      if (this.screen !== 'playing' || this.lockoutRemaining > 0) return;
      // Ignore if clicking an envelope or HUD button
      if (currentlyOver.length > 0) return;

      const zone = this.getZoneAt(p.x, p.y);
      if (zone && this.selectedItem) {
        this.routeEnvelope(this.selectedItem, zone, p.x, p.y);
      }
    });

    // Keyboard shortcuts: 1 = Federal, 2 = Concurrent, 3 = State, Enter/Space = Start/Next
    this.input.keyboard?.on('keydown-ONE', () => this.tryKeyboardRoute('federal'));
    this.input.keyboard?.on('keydown-TWO', () => this.tryKeyboardRoute('concurrent'));
    this.input.keyboard?.on('keydown-THREE', () => this.tryKeyboardRoute('state'));
    this.input.keyboard?.on('keydown-ENTER', () => this.handlePrimaryShortcut());
    this.input.keyboard?.on('keydown-SPACE', () => this.handlePrimaryShortcut());
    this.input.keyboard?.on('keydown-M', () => {
      void this.audio.initAndUnlock();
      const muted = this.audio.toggleMute();
      this.muteBtnText.setText(muted ? 'OFF' : 'SFX');
    });
  }

  private handlePrimaryShortcut(): void {
    if (this.screen === 'title') {
      void this.audio.initAndUnlock();
      this.audio.playSfx('click');
      this.startShift(1);
    } else if (this.screen === 'summary') {
      this.audio.playSfx('click');
      if (this.dayIndex < SHIFTS.length - 1) {
        this.startShift(this.dayIndex + 2);
      } else {
        this.score = 0;
        this.startShift(1);
      }
    } else if (this.screen === 'gameover') {
      this.audio.playSfx('click');
      this.startShift(this.dayIndex + 1);
    }
  }

  private tryKeyboardRoute(zone: Jurisdiction): void {
    if (this.screen !== 'playing' || this.lockoutRemaining > 0) return;
    const target = this.selectedItem ?? this.queue[0];
    if (!target) return;
    const pt = this.getZoneCenter(zone);
    this.routeEnvelope(target, zone, pt.x, pt.y);
  }

  public startShift(dayNumber = 1): void {
    const idx = Phaser.Math.Clamp(dayNumber - 1, 0, SHIFTS.length - 1);
    this.dayIndex = idx;
    const shift = SHIFTS[this.dayIndex];

    if (idx === 0 && this.screen !== 'playing') {
      this.score = 0;
    }

    this.screen = 'playing';
    this.lives = this.maxLives;
    this.streak = 0;
    this.bestStreak = 0;
    this.sortedCount = 0;
    this.totalAttempts = 0;
    this.injunctionCount = 0;
    this.timeRemaining = shift.timeLimitSec;
    this.spawnTimer = 0.6;
    this.lockoutRemaining = 0;
    this.missedRulings = [];
    this.selectedItem = null;
    this.setHoveredZone(null);

    this.titleOverlay.setVisible(false);
    this.summaryOverlay.setVisible(false);
    this.lockoutContainer.setVisible(false);
    this.feedbackContainer.setVisible(false);

    this.clearQueue();
    this.deckPool = this.buildDeckForShift(shift);

    // Immediately deal 3 starting policy envelopes so play starts with zero wait
    for (let i = 0; i < 3; i++) {
      this.spawnEnvelope();
    }
    if (this.queue.length > 0) {
      this.selectEnvelope(this.queue[0]);
    }

    this.updateHud();
    this.audio.startBgm();
  }

  private buildDeckForShift(shift: ShiftConfig): PolicyCard[] {
    const regulars = POLICY_DECK.filter((c) => !c.isSupremacyConflict && c.tier <= shift.maxTier);
    const supremacies = POLICY_DECK.filter((c) => c.isSupremacyConflict && c.tier <= shift.maxTier);
    const pool: PolicyCard[] = [];

    // Ensure balanced federal/state/concurrent mix + supremacy conflicts
    const shuffledReg = Phaser.Utils.Array.Shuffle([...regulars]);
    const shuffledSup = Phaser.Utils.Array.Shuffle([...supremacies]);

    const needed = shift.quota + 10;
    let regIdx = 0;
    let supIdx = 0;
    for (let i = 0; i < needed; i++) {
      const injectSup =
        i >= 2 &&
        shuffledSup.length > 0 &&
        (Math.random() < shift.supremacyChance || (i === 3 && shift.day === 1));
      if (injectSup) {
        pool.push(shuffledSup[supIdx % shuffledSup.length]);
        supIdx++;
      } else {
        pool.push(shuffledReg[regIdx % shuffledReg.length]);
        regIdx++;
      }
    }
    return pool;
  }

  private clearQueue(): void {
    for (const item of this.queue) {
      item.pulseTween?.stop();
      item.container.destroy();
    }
    this.queue = [];
    this.selectedItem = null;
  }

  private spawnEnvelope(): void {
    const shift = SHIFTS[this.dayIndex];
    if (this.queue.length >= shift.maxQueue) return;

    // Pick next card avoiding exact duplicate currently in queue
    let card = this.deckPool.shift();
    if (!card) {
      this.deckPool = this.buildDeckForShift(shift);
      card = this.deckPool.shift()!;
    }

    // Find first open slot 0..maxQueue-1
    const usedSlots = new Set(this.queue.map((q) => q.slotIndex));
    let slotIndex = 0;
    while (usedSlots.has(slotIndex) && slotIndex < shift.maxQueue) {
      slotIndex++;
    }

    const pos = this.getSlotPosition(slotIndex);
    const { cardW, cardH, isCompact } = this.metrics;

    const container = this.add.container(pos.x, pos.y + 80).setDepth(22);

    // Soft drop shadow
    const shadow = this.add.rectangle(4, 6, cardW - 6, cardH - 6, 0x040c18, 0.48);

    // Raster envelope sprite scaled uniformly to fit within both cardW and cardH
    const isSup = Boolean(card.isSupremacyConflict);
    const texKey = isSup ? 'env_supremacy' : 'env_standard';
    const bodyWidthPx = isSup ? 322 : 335;
    const bodyHeightPx = isSup ? 245 : 258;
    const scale = Math.min(cardW / bodyWidthPx, cardH / bodyHeightPx);
    const drawW = bodyWidthPx * scale;
    const drawH = bodyHeightPx * scale;
    const sprite = this.add.image(0, 0, texKey).setScale(scale);

    // Soft drop shadow matched to rendered envelope bounds
    shadow.setSize(drawW - 4, drawH - 4);

    // Selection highlight bracket
    const selectFrame = this.add.graphics();

    // Header badge / docket number positioned cleanly below brass clasp
    const badgeY = -drawH * 0.21;
    const badgeBg = this.add.rectangle(
      0,
      badgeY,
      drawW * 0.84,
      isCompact ? 15 : 19,
      isSup ? 0xa81d31 : 0x16345e,
      0.95,
    );
    const badgeTxt = this.add
      .text(0, badgeY, isSup ? '⚠ SUPREMACY' : `DOCKET ${card.docket}`, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: isCompact ? '8px' : '10px',
        fontStyle: 'bold',
        color: isSup ? '#fff2cc' : '#d6ebff',
      })
      .setOrigin(0.5);

    // Policy title
    const titleTxt = this.add
      .text(0, isCompact ? drawH * 0.1 : drawH * 0.03, card.title, {
        fontFamily: 'Spectral, serif',
        fontSize: isCompact ? '11px' : '15px',
        fontStyle: 'bold',
        color: COLOR_INK,
        align: 'center',
        wordWrap: { width: drawW - 16 },
      })
      .setOrigin(0.5);

    // Detail subtitle (hidden on very short mobile screens to keep card uncluttered)
    const detailTxt = this.add
      .text(0, drawH * 0.28, card.detail, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '10px',
        color: '#344966',
        align: 'center',
        wordWrap: { width: drawW - 18 },
      })
      .setOrigin(0.5)
      .setVisible(!isCompact);

    container.add([shadow, sprite, selectFrame, badgeBg, badgeTxt, titleTxt, detailTxt]);
    container.setSize(drawW, drawH);
    container.setData('drawW', drawW);
    container.setData('drawH', drawH);
    container.setInteractive({ draggable: true, useHandCursor: true });

    const item: EnvelopeItem = {
      card,
      container,
      slotIndex,
      homeX: pos.x,
      homeY: pos.y,
      isDragging: false,
      dragStartX: pos.x,
      dragStartY: pos.y,
      selectFrame,
    };

    if (isSup) {
      this.audio.playSfx('supremacy');
      item.pulseTween = this.tweens.add({
        targets: sprite,
        scaleX: scale * 1.03,
        scaleY: scale * 1.03,
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Slide-in entrance
    this.tweens.add({
      targets: container,
      y: pos.y,
      duration: 240,
      ease: 'Back.easeOut',
    });

    container.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.lockoutRemaining > 0) return;
      void this.audio.initAndUnlock();
      this.audio.playSfx('pickup');
      item.dragStartX = p.x;
      item.dragStartY = p.y;
      this.selectEnvelope(item);
    });

    container.on('dragstart', () => {
      if (this.screen !== 'playing' || this.lockoutRemaining > 0) return;
      item.isDragging = true;
      container.setDepth(45);
      this.tweens.add({
        targets: container,
        scaleX: 1.08,
        scaleY: 1.08,
        duration: 100,
        ease: 'Quad.easeOut',
      });
    });

    container.on('drag', (p: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (!item.isDragging || this.lockoutRemaining > 0) return;
      const vx = dragX - container.x;
      container.setPosition(dragX, dragY);
      container.setAngle(Phaser.Math.Clamp(vx * 0.45, -10, 10));
      this.setHoveredZone(this.getZoneAt(p.x, p.y));
    });

    container.on('dragend', (p: Phaser.Input.Pointer) => {
      if (!item.isDragging) return;
      item.isDragging = false;
      container.setAngle(0);

      const zone = this.getZoneAt(p.x, p.y);
      if (zone && this.lockoutRemaining <= 0 && this.screen === 'playing') {
        this.routeEnvelope(item, zone, p.x, p.y);
        return;
      }

      // Return smoothly to tray slot
      this.setHoveredZone(null);
      container.setDepth(22);
      this.tweens.add({
        targets: container,
        x: item.homeX,
        y: item.homeY,
        scaleX: 1,
        scaleY: 1,
        duration: 180,
        ease: 'Back.easeOut',
      });
    });

    this.queue.push(item);
    if (!this.selectedItem) {
      this.selectEnvelope(item);
    }
  }

  private selectEnvelope(item: EnvelopeItem | null): void {
    this.selectedItem = item;
    for (const q of this.queue) {
      q.selectFrame.clear();
      if (q === item) {
        const hw = this.metrics.cardW / 2 + 4;
        const hh = this.metrics.cardH / 2 + 4;
        q.selectFrame.lineStyle(3, 0xffdc70, 1);
        q.selectFrame.strokeRoundedRect(-hw, -hh, hw * 2, hh * 2, 8);
      }
    }
  }

  private routeEnvelope(item: EnvelopeItem, chosenZone: Jurisdiction, dropX: number, dropY: number): void {
    const idx = this.queue.indexOf(item);
    if (idx === -1) return;

    this.queue.splice(idx, 1);
    if (this.selectedItem === item) {
      this.selectedItem = null;
    }
    this.setHoveredZone(null);
    this.totalAttempts++;

    const card = item.card;
    const isCorrect = chosenZone === card.correctZone;

    // Clean up envelope visual
    item.pulseTween?.stop();
    item.container.disableInteractive();

    if (isCorrect) {
      this.sortedCount++;
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      const basePts = card.isSupremacyConflict ? 160 : 100;
      const streakBonus = Math.min(this.streak - 1, 8) * 20;
      const gained = basePts + streakBonus;
      this.score += gained;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState('high_score', this.highScore);
      }

      // Snap envelope into zone and stamp golden seal
      const stampPt = this.getZoneCenter(chosenZone);
      const sx = Phaser.Math.Linear(dropX, stampPt.x, 0.45);
      const sy = Phaser.Math.Linear(dropY, stampPt.y, 0.45);

      this.tweens.add({
        targets: item.container,
        x: sx,
        y: sy,
        scaleX: 0.45,
        scaleY: 0.45,
        alpha: 0,
        duration: 210,
        ease: 'Cubic.easeIn',
        onComplete: () => item.container.destroy(),
      });

      this.playGoldenStampVfx(sx, sy, gained, card.isSupremacyConflict);
      this.audio.playSfx('stamp', 1 + Math.min(this.streak * 0.025, 0.22));
      this.showFeedback(
        true,
        card.isSupremacyConflict ? 'SUPREMACY ENFORCED' : `FILED: ${ZONE_LABELS[chosenZone]}`,
        `${card.title} — ${card.constitutionalBasis}`,
      );
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
    } else {
      // Misrouted -> Constitutional Court Injunction!
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.injunctionCount++;
      this.missedRulings.push({ card, chosenZone });

      this.tweens.add({
        targets: item.container,
        alpha: 0,
        scaleX: 0.85,
        scaleY: 0.85,
        duration: 180,
        onComplete: () => item.container.destroy(),
      });

      this.cameras.main.shake(220, 0.008);
      this.audio.playSfx('injunction');
      this.flashZoneError(chosenZone);

      const title = card.isSupremacyConflict
        ? 'SUPREMACY CLAUSE INJUNCTION'
        : 'CONSTITUTIONAL COURT INJUNCTION';
      this.showFeedback(false, title, card.explanation);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 40, 30]);
      }

      // Trigger Desk Lockout on critical Supremacy violation or every 2nd injunction
      const triggerLockout =
        this.lives > 0 && (Boolean(card.isSupremacyConflict) || this.injunctionCount % 2 === 0);
      if (triggerLockout) {
        this.startDeskLockout(card.explanation);
      }
    }

    // Select next available envelope
    if (this.queue.length > 0) {
      this.selectEnvelope(this.queue[0]);
    } else if (this.sortedCount < SHIFTS[this.dayIndex].quota && this.lives > 0) {
      this.spawnEnvelope();
    }

    this.updateHud();
    this.checkShiftEnd();
  }

  private playGoldenStampVfx(x: number, y: number, points: number, supremacy?: boolean): void {
    // Ink bloom expanding rings
    const ring1 = this.add.circle(x, y, 22, 0xffdf75, 0.45).setDepth(50);
    ring1.setStrokeStyle(4, 0xfff3ba, 0.95);
    this.tweens.add({
      targets: ring1,
      scaleX: 3.1,
      scaleY: 3.1,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring1.destroy(),
    });

    const ring2 = this.add.circle(x, y, 14, 0xd49b2a, 0.25).setDepth(50);
    ring2.setStrokeStyle(2.5, 0xf7cf68, 0.85);
    this.tweens.add({
      targets: ring2,
      scaleX: 4.2,
      scaleY: 4.2,
      alpha: 0,
      duration: 540,
      ease: 'Quad.easeOut',
      onComplete: () => ring2.destroy(),
    });

    // Golden seal stamp slam
    const stamp = this.add
      .image(x, y, 'stamp_gold')
      .setDepth(52)
      .setDisplaySize(96, 96)
      .setScale(0.7)
      .setAlpha(0.95);
    const targetScale = stamp.scaleX * 0.62;
    this.tweens.add({
      targets: stamp,
      scaleX: targetScale,
      scaleY: targetScale,
      angle: Phaser.Math.Between(-10, 10),
      duration: 130,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.tweens.add({
          targets: stamp,
          alpha: 0,
          duration: 520,
          delay: 240,
          ease: 'Quad.easeOut',
          onComplete: () => stamp.destroy(),
        });
      },
    });

    // Golden spark burst
    const emitter = this.add.particles(x, y, this.sparkKey, {
      speed: { min: 70, max: 210 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 460,
      quantity: 14,
      emitting: false,
    });
    emitter.setDepth(53);
    emitter.explode(14);
    this.time.delayedCall(520, () => emitter.destroy());

    // Floating score popup
    const label = supremacy ? `+${points} SUPREMACY!` : `+${points}`;
    const pop = this.add
      .text(x, y - 28, label, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffe680',
        stroke: '#0a1930',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(54);
    this.tweens.add({
      targets: pop,
      y: y - 76,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => pop.destroy(),
    });
  }

  private flashZoneError(zone: Jurisdiction): void {
    const pt = this.getZoneCenter(zone);
    const flash = this.add.circle(pt.x, pt.y, this.metrics.radius * 0.72, 0xe82c48, 0.35).setDepth(48);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  private showFeedback(positive: boolean, title: string, body: string): void {
    const w = this.scale.width;
    const bannerW = Math.min(w - 32, 600);
    const bannerH = 66;

    this.feedbackBg.clear();
    this.feedbackBg.fillStyle(positive ? 0x0f2d24 : 0x4a101b, 0.95);
    this.feedbackBg.fillRoundedRect(-bannerW / 2, -bannerH / 2, bannerW, bannerH, 10);
    this.feedbackBg.lineStyle(2, positive ? 0x62d99b : 0xf26b80, 0.95);
    this.feedbackBg.strokeRoundedRect(-bannerW / 2, -bannerH / 2, bannerW, bannerH, 10);

    this.feedbackIcon
      .setTexture(positive ? 'stamp_gold' : 'gavel')
      .setDisplaySize(40, 40)
      .setPosition(-bannerW / 2 + 30, 0);

    this.feedbackTitle
      .setText(title)
      .setColor(positive ? '#aef5ce' : '#ffd1d9')
      .setPosition(-bannerW / 2 + 60, -14);

    this.feedbackBody
      .setText(body)
      .setWordWrapWidth(bannerW - 76)
      .setPosition(-bannerW / 2 + 60, 10);

    this.feedbackContainer.setPosition(w / 2, this.metrics.hudH + 42);
    this.feedbackContainer.setVisible(true).setAlpha(1);
    this.feedbackTimer = positive ? 2.4 : 4.2;
  }

  private startDeskLockout(reason: string): void {
    this.lockoutDuration = 2.6;
    this.lockoutRemaining = this.lockoutDuration;
    this.audio.playSfx('lockout');

    const w = this.scale.width;
    const h = this.scale.height;
    const cardW = Math.min(w - 36, 520);
    const cardH = 240;

    this.lockoutContainer.setPosition(w / 2, h / 2).setVisible(true);
    this.lockoutDim.setSize(w, h);
    this.lockoutCard.clear();
    this.lockoutCard.fillStyle(0x2e0912, 0.96);
    this.lockoutCard.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
    this.lockoutCard.lineStyle(3, 0xf25c73, 0.95);
    this.lockoutCard.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);

    this.lockoutReason.setText(reason).setWordWrapWidth(cardW - 44);
    this.updateLockoutBar();
  }

  private updateLockoutBar(): void {
    const barW = Math.min(this.scale.width - 100, 380);
    const barH = 12;
    const pct = Phaser.Math.Clamp(this.lockoutRemaining / this.lockoutDuration, 0, 1);

    this.lockoutBarGfx.clear();
    this.lockoutBarGfx.fillStyle(0x140408, 0.9);
    this.lockoutBarGfx.fillRoundedRect(-barW / 2, 68, barW, barH, 6);
    this.lockoutBarGfx.fillStyle(0xf25c73, 1);
    this.lockoutBarGfx.fillRoundedRect(-barW / 2, 68, barW * pct, barH, 6);

    this.lockoutCountdownText.setText(`Audit hold — resuming in ${Math.max(0, this.lockoutRemaining).toFixed(1)}s`);
  }

  private checkShiftEnd(): void {
    const shift = SHIFTS[this.dayIndex];
    if (this.lives <= 0 || this.timeRemaining <= 0) {
      this.screen = 'gameover';
      this.lockoutRemaining = 0;
      this.lockoutContainer.setVisible(false);
      this.audio.playSfx('injunction');
      void saveState('high_score', this.highScore);
      this.showSummaryOverlay(false);
      return;
    }

    if (this.sortedCount >= shift.quota) {
      // Time bonus
      const timeBonus = Math.round(this.timeRemaining * 5);
      this.score += timeBonus;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
      void saveState('high_score', this.highScore);
      this.screen = 'summary';
      this.lockoutRemaining = 0;
      this.lockoutContainer.setVisible(false);
      this.audio.playSfx('shift_complete');
      this.showSummaryOverlay(true);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;

    // Gentle ambient pulse on Venn seals even on title screen
    const pulse = 1 + Math.sin(this.time.now * 0.0022) * 0.025;
    const baseSeal = this.metrics ? Math.min(this.metrics.radius * 0.44, 78) : 64;
    if (this.sealFederal) {
      this.sealFederal.setDisplaySize(
        baseSeal * (this.hoveredZone === 'federal' ? 1.12 : pulse),
        baseSeal * (this.hoveredZone === 'federal' ? 1.12 : pulse),
      );
      this.sealState.setDisplaySize(
        baseSeal * (this.hoveredZone === 'state' ? 1.12 : pulse),
        baseSeal * (this.hoveredZone === 'state' ? 1.12 : pulse),
      );
      const cSeal = baseSeal * 0.92;
      this.sealConcurrent.setDisplaySize(
        cSeal * (this.hoveredZone === 'concurrent' ? 1.14 : pulse),
        cSeal * (this.hoveredZone === 'concurrent' ? 1.14 : pulse),
      );
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) {
        this.feedbackContainer.setVisible(false);
      }
    }

    if (this.screen !== 'playing') return;

    // Desk lockout countdown
    if (this.lockoutRemaining > 0) {
      this.lockoutRemaining -= dt;
      if (this.lockoutRemaining <= 0) {
        this.lockoutRemaining = 0;
        this.lockoutContainer.setVisible(false);
        this.audio.playSfx('unlock');
      } else {
        this.updateLockoutBar();
      }
      return;
    }

    // Shift timer
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.updateHud();
      this.checkShiftEnd();
      return;
    }

    // Envelope arrival pacing
    const shift = SHIFTS[this.dayIndex];
    if (this.queue.length < shift.maxQueue) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnvelope();
        this.spawnTimer = shift.spawnIntervalSec;
      }
    }

    this.updateHud();
  }

  private getZoneAt(x: number, y: number): Jurisdiction | null {
    if (!this.metrics) return null;
    const { leftX, rightX, cy, radius } = this.metrics;
    const dL = Phaser.Math.Distance.Between(x, y, leftX, cy);
    const dR = Phaser.Math.Distance.Between(x, y, rightX, cy);
    const inLeft = dL <= radius;
    const inRight = dR <= radius;
    if (inLeft && inRight) return 'concurrent';
    if (inLeft) return 'federal';
    if (inRight) return 'state';
    return null;
  }

  private getZoneCenter(zone: Jurisdiction): { x: number; y: number } {
    const { leftX, rightX, cx, cy, offset } = this.metrics;
    if (zone === 'federal') return { x: leftX - offset * 0.28, y: cy };
    if (zone === 'state') return { x: rightX + offset * 0.28, y: cy };
    return { x: cx, y: cy };
  }

  private setHoveredZone(zone: Jurisdiction | null): void {
    if (this.hoveredZone === zone) return;
    this.hoveredZone = zone;
    this.drawZoneHighlight();
  }

  private drawZoneHighlight(): void {
    this.highlightGfx.clear();
    if (!this.hoveredZone || !this.metrics) {
      this.targetCallout.setVisible(false);
      return;
    }

    const { leftX, rightX, cy, radius } = this.metrics;
    const isSup = Boolean(this.selectedItem?.card.isSupremacyConflict);

    if (this.hoveredZone === 'federal') {
      this.highlightGfx.lineStyle(5, 0x8fd0ff, 0.98);
      this.highlightGfx.strokeCircle(leftX, cy, radius + 3);
      this.targetCallout
        .setText(isSup ? 'ENFORCE FEDERAL SUPREMACY' : 'ROUTE TO FEDERAL ONLY')
        .setPosition(leftX - this.metrics.offset * 0.25, cy - radius - 14)
        .setVisible(true);
    } else if (this.hoveredZone === 'state') {
      this.highlightGfx.lineStyle(5, 0xff8fa3, 0.98);
      this.highlightGfx.strokeCircle(rightX, cy, radius + 3);
      this.targetCallout
        .setText(isSup ? '⚠ ALLOW STATE CLAIM?' : 'ROUTE TO STATE ONLY')
        .setPosition(rightX + this.metrics.offset * 0.25, cy - radius - 14)
        .setVisible(true);
    } else {
      // Highlight intersection lens
      this.drawIntersectionLens(this.highlightGfx, 0xffe484, 0.28, 0xfff2b2, 4);
      this.targetCallout
        .setText('ROUTE TO SHARED CONCURRENT')
        .setPosition(this.metrics.cx, cy - radius * 0.85)
        .setVisible(true);
    }
  }

  private drawIntersectionLens(
    gfx: Phaser.GameObjects.Graphics,
    fillColor: number,
    fillAlpha: number,
    strokeColor: number,
    lineWidth: number,
  ): void {
    const { leftX, rightX, cy, radius, offset } = this.metrics;
    const alpha = Math.acos(Phaser.Math.Clamp(offset / radius, 0, 0.99));

    // Sample polygon along right arc of left circle + left arc of right circle
    const pts: Phaser.Math.Vector2[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = -alpha + (2 * alpha * i) / steps;
      pts.push(new Phaser.Math.Vector2(leftX + Math.cos(a) * radius, cy + Math.sin(a) * radius));
    }
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI - alpha + (2 * alpha * i) / steps;
      pts.push(new Phaser.Math.Vector2(rightX + Math.cos(a) * radius, cy + Math.sin(a) * radius));
    }

    gfx.fillStyle(fillColor, fillAlpha);
    gfx.fillPoints(pts, true);
    gfx.lineStyle(lineWidth, strokeColor, 0.95);
    gfx.strokePoints(pts, true);
  }

  private getSlotPosition(slotIndex: number): { x: number; y: number } {
    const shift = SHIFTS[this.dayIndex];
    const count = shift.maxQueue;
    const { cardW, trayY } = this.metrics;
    const gap = Math.min(18, Math.max(8, (this.scale.width - count * cardW) / (count + 2)));
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (this.scale.width - totalW) / 2 + cardW / 2;
    return {
      x: startX + slotIndex * (cardW + gap),
      y: trayY + 8,
    };
  }

  private layout(w: number, h: number): void {
    const isCompact = w < 860 || h < 500;
    const hudH = isCompact ? 46 : 54;
    const trayH = Math.round(Phaser.Math.Clamp(h * 0.27, isCompact ? 112 : 148, 186));
    const trayY = h - trayH / 2 - 8;

    // Fit two overlapping circles inside available middle area
    const availH = h - hudH - trayH - 28;
    const availW = w - 36;
    const maxRByH = availH * 0.46;
    const maxRByW = availW / 3.45;
    const radius = Math.max(72, Math.min(maxRByH, maxRByW, 205));
    const offset = radius * (isCompact ? 0.68 : 0.62);
    const cx = w / 2;
    const cy = hudH + availH / 2 + 8;

    const cardW = Math.round(Phaser.Math.Clamp((w - 56) / 4.25, 130, 212));
    const cardH = Math.round(Math.min(trayH - 28, cardW * 0.72));

    this.metrics = {
      cx,
      cy,
      radius,
      offset,
      leftX: cx - offset,
      rightX: cx + offset,
      trayY,
      trayH,
      cardW,
      cardH,
      hudH,
      isCompact,
    };

    // Cover background cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);
    this.deskShade.setPosition(w / 2, h / 2).setSize(w, h);

    // Draw Venn Console
    this.vennGfx.clear();
    // Subtle outer blueprint calibration ring
    this.vennGfx.lineStyle(1, 0x5ca4e6, 0.25);
    this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius + 12);
    this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius + 12);

    // Left Federal circle
    this.vennGfx.fillStyle(COLOR_NAVY_FILL, 0.84);
    this.vennGfx.fillCircle(this.metrics.leftX, cy, radius);
    this.vennGfx.lineStyle(3, COLOR_NAVY_STROKE, 0.92);
    this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius);
    this.vennGfx.lineStyle(1.5, 0xd9b45a, 0.55);
    this.vennGfx.strokeCircle(this.metrics.leftX, cy, radius - 7);

    // Right State circle
    this.vennGfx.fillStyle(COLOR_CRIMSON_FILL, 0.84);
    this.vennGfx.fillCircle(this.metrics.rightX, cy, radius);
    this.vennGfx.lineStyle(3, COLOR_CRIMSON_STROKE, 0.92);
    this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius);
    this.vennGfx.lineStyle(1.5, 0xd9b45a, 0.55);
    this.vennGfx.strokeCircle(this.metrics.rightX, cy, radius - 7);

    // Center Concurrent lens
    this.drawIntersectionLens(this.vennGfx, COLOR_GOLD_FILL, 0.88, COLOR_GOLD_STROKE, 3);

    // Position seals & labels cleanly without overlap on compact screens
    const fedCenterX = this.metrics.leftX - offset * (isCompact ? 0.54 : 0.42);
    const stateCenterX = this.metrics.rightX + offset * (isCompact ? 0.54 : 0.42);
    const sealSize = Math.min(radius * (isCompact ? 0.40 : 0.44), 78);

    this.sealFederal.setPosition(fedCenterX, cy - radius * 0.26).setDisplaySize(sealSize, sealSize);
    this.zoneTextFederal
      .setText(isCompact ? 'FEDERAL' : 'FEDERAL ONLY')
      .setFontSize(isCompact ? '12px' : '20px')
      .setPosition(fedCenterX, cy + radius * 0.22);
    this.zoneSubFederal
      .setText(isCompact ? 'Enumerated\n[1] Supremacy' : 'Enumerated · Art. I, Sec. 8\n[1] · Supremacy Authority')
      .setFontSize(isCompact ? '8px' : '12px')
      .setPosition(fedCenterX, cy + radius * 0.48);

    this.sealState.setPosition(stateCenterX, cy - radius * 0.26).setDisplaySize(sealSize, sealSize);
    this.zoneTextState
      .setText(isCompact ? 'STATE' : 'STATE ONLY')
      .setFontSize(isCompact ? '12px' : '20px')
      .setPosition(stateCenterX, cy + radius * 0.22);
    this.zoneSubState
      .setText(isCompact ? '10th Amend.\n[3] Reserved' : 'Reserved · 10th Amendment\n[3] · Local & State Powers')
      .setFontSize(isCompact ? '8px' : '12px')
      .setPosition(stateCenterX, cy + radius * 0.48);

    this.sealConcurrent
      .setPosition(cx, cy - radius * 0.26)
      .setDisplaySize(sealSize * 0.88, sealSize * 0.88);
    this.zoneTextConcurrent
      .setText(isCompact ? 'SHARED' : 'CONCURRENT')
      .setFontSize(isCompact ? '11px' : '17px')
      .setPosition(cx, cy + radius * 0.20);
    this.zoneSubConcurrent
      .setText(isCompact ? 'Concurrent\n[2]' : 'Shared Powers\n[2] · Both')
      .setFontSize(isCompact ? '8px' : '11px')
      .setPosition(cx, cy + radius * 0.46);

    // Draw Incoming Dispatch Tray
    this.trayGfx.clear();
    const trayTop = h - trayH - 12;
    this.trayGfx.fillStyle(0x071529, 0.9);
    this.trayGfx.fillRoundedRect(14, trayTop, w - 28, trayH + 4, 12);
    this.trayGfx.lineStyle(1.8, 0x5696d4, 0.72);
    this.trayGfx.strokeRoundedRect(14, trayTop, w - 28, trayH + 4, 12);

    this.trayLabel
      .setText(
        this.isCoarsePointer
          ? 'INCOMING DISPATCH DOCKET — DRAG OR TAP ENVELOPE, THEN TAP ZONE'
          : 'INCOMING DISPATCH DOCKET — DRAG TO VENN ZONE OR PRESS [1] FED · [2] CONCURRENT · [3] STATE',
      )
      .setFontSize(isCompact ? '10px' : '12px')
      .setPosition(w / 2, trayTop + 13);

    // Reposition HUD
    this.hudBg.setSize(w, hudH);
    const rule = this.hudContainer.getByName('hudRule') as Phaser.GameObjects.Rectangle | null;
    if (rule) {
      rule.setPosition(0, hudH - 2).setSize(w, 2);
    }
    const leftSafe = w < 900 ? 54 : 18;
    const midY = hudH / 2;
    this.hudDayText.setFontSize(isCompact ? '13px' : '17px').setPosition(leftSafe, midY);
    this.hudQuotaText.setFontSize(isCompact ? '12px' : '14px').setPosition(w * 0.34, midY);
    this.hudScoreText.setFontSize(isCompact ? '12px' : '14px').setPosition(w * 0.48, midY);
    this.hudStreakText.setFontSize(isCompact ? '11px' : '13px').setPosition(w * 0.60, midY);
    this.hudLivesLabel.setFontSize(isCompact ? '10px' : '12px').setPosition(w * 0.735, midY);
    this.hudTimerText.setFontSize(isCompact ? '14px' : '17px').setPosition(w - 72, midY);
    this.muteBtnBg.setPosition(w - 34, midY);
    this.muteBtnText.setPosition(w - 34, midY);

    // Reposition active envelopes in queue
    for (const item of this.queue) {
      const pos = this.getSlotPosition(item.slotIndex);
      item.homeX = pos.x;
      item.homeY = pos.y;
      if (!item.isDragging) {
        item.container.setPosition(pos.x, pos.y);
      }
    }

    this.updateHud();
    this.drawZoneHighlight();

    if (this.screen === 'title') {
      this.rebuildTitleOverlayContent(w, h);
    } else if (this.screen === 'summary' || this.screen === 'gameover') {
      this.showSummaryOverlay(this.screen === 'summary');
    }
    if (this.lockoutRemaining > 0) {
      this.lockoutContainer.setPosition(w / 2, h / 2);
      this.lockoutDim.setSize(w, h);
    }
  }

  private updateHud(): void {
    const shift = SHIFTS[this.dayIndex];
    this.hudDayText.setText(this.metrics?.isCompact ? `DAY ${shift.day}` : shift.name.toUpperCase());
    this.hudQuotaText.setText(`QUOTA ${this.sortedCount}/${shift.quota}`);
    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudStreakText.setText(`STREAK x${this.streak}`);

    const mins = Math.floor(this.timeRemaining / 60);
    const secs = Math.floor(this.timeRemaining % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.hudTimerText
      .setText(timeStr)
      .setColor(this.timeRemaining <= 15 ? '#ff7a8a' : '#ffffff');

    // Integrity pips
    this.hudLivesGfx.clear();
    const w = this.scale.width;
    const midY = this.metrics.hudH / 2;
    const startX = w * 0.755;
    const pipR = this.metrics.isCompact ? 5 : 6;
    const pipGap = pipR * 2.7;
    for (let i = 0; i < this.maxLives; i++) {
      const px = startX + i * pipGap;
      const alive = i < this.lives;
      this.hudLivesGfx.fillStyle(alive ? 0xf2c95c : 0x3b1b26, 1);
      this.hudLivesGfx.fillCircle(px, midY, pipR);
      this.hudLivesGfx.lineStyle(1.5, alive ? 0xfff2c2 : 0x8f3a4d, 0.9);
      this.hudLivesGfx.strokeCircle(px, midY, pipR);
    }
  }

  private getSnapshot(): GameStateSnapshot {
    const shift = SHIFTS[this.dayIndex];
    const acc = this.totalAttempts > 0 ? Math.round((this.sortedCount / this.totalAttempts) * 100) : 100;
    return {
      screen: this.screen,
      day: shift.day,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: this.maxLives,
      streak: this.streak,
      bestStreak: this.bestStreak,
      sortedCount: this.sortedCount,
      quota: shift.quota,
      totalAttempts: this.totalAttempts,
      accuracy: acc,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      lockedOut: this.lockoutRemaining > 0,
      lockoutRemaining: Math.round(this.lockoutRemaining * 10) / 10,
      queueCount: this.queue.length,
      selectedCardId: this.selectedItem?.card.id ?? null,
      player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) },
    };
  }

  private registerWindowHandle(): void {
    const scene = this;
    window.game = {
      get state(): GameStateSnapshot {
        return scene.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(stepDt);
        }
      },
      pause(): void {
        scene.paused = true;
      },
      resume(): void {
        scene.paused = false;
      },
      startShift(day?: number): void {
        scene.startShift(day ?? 1);
      },
      sortSelectedOrFirst(zone: Jurisdiction): boolean {
        if (scene.screen !== 'playing' || scene.lockoutRemaining > 0) return false;
        const target = scene.selectedItem ?? scene.queue[0];
        if (!target) return false;
        const pt = scene.getZoneCenter(zone);
        scene.routeEnvelope(target, zone, pt.x, pt.y);
        return true;
      },
    };
  }
}

import Phaser from 'phaser';
import { gameEvents } from '../events';
import type { GameStateSnapshot } from '../types';

interface ChamberNode {
  label: string;
  rx: number; // normalized X on background (0..1)
  ry: number; // normalized Y on background (0..1)
}

// 5 Capitol Cutaway Stations aligned to the architectural rooms of capitol_cutaway.png
const CHAMBER_NODES: ChamberNode[] = [
  { label: '1. House Subcomm.', rx: 0.19, ry: 0.59 },
  { label: '2. Rules Comm.', rx: 0.21, ry: 0.35 },
  { label: '3. Senate Floor', rx: 0.79, ry: 0.35 },
  { label: '4. Conference', rx: 0.81, ry: 0.59 },
  { label: "President's Desk", rx: 0.50, ry: 0.47 },
];

export class CapitolScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private pipelineGfx!: Phaser.GameObjects.Graphics;
  private glowGfx!: Phaser.GameObjects.Graphics;

  private billSprite!: Phaser.GameObjects.Image;
  private staffSprite!: Phaser.GameObjects.Image;
  private memberLeft!: Phaser.GameObjects.Sprite;
  private memberRight!: Phaser.GameObjects.Sprite;
  private gavelSprite!: Phaser.GameObjects.Image;

  private redTapeIcons: Phaser.GameObjects.Image[] = [];
  private stationBadges: Phaser.GameObjects.Container[] = [];
  private sparkles: { gfx: Phaser.GameObjects.Arc; vx: number; vy: number; life: number }[] = [];

  private currentStage = 0;
  private latestState: GameStateSnapshot | null = null;
  private billPos = { x: 0, y: 0 };
  private bgBounds = { x: 0, y: 0, w: 1280, h: 720 };
  private elapsed = 0;
  private memberMood: 'neutral' | 'arguing' | 'agreeing' | 'passed' = 'neutral';
  private moodResetTimer = 0;

  private resizeHandler?: () => void;
  private eventUnsubs: (() => void)[] = [];

  constructor() {
    super('CapitolScene');
  }

  public preload(): void {
    this.load.image('capitol_bg', 'assets/backgrounds/capitol_cutaway.png');
    this.load.image('bill_parchment', 'assets/sprites/bill_parchment.png');
    this.load.image('staff_director', 'assets/sprites/staff_director.png');
    this.load.image('red_tape', 'assets/sprites/red_tape.png');
    this.load.image('gavel_icon', 'assets/sprites/gavel_icon.png');
    this.load.spritesheet('committee_member', 'assets/sprites/committee_member_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('senator_member', 'assets/sprites/senator_member_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  public create(): void {
    this.elapsed = 0;
    this.sparkles = [];
    this.redTapeIcons = [];
    this.stationBadges = [];

    // 1. Capitol Cutaway Background
    this.bg = this.add.image(0, 0, 'capitol_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Pipeline track + aura graphics
    this.pipelineGfx = this.add.graphics().setDepth(2);
    this.glowGfx = this.add.graphics().setDepth(5);

    // 3. Chamber Station Badges
    for (let i = 0; i < CHAMBER_NODES.length; i++) {
      const container = this.add.container(0, 0).setDepth(3);
      const pillBg = this.add.graphics();
      pillBg.fillStyle(0x101c30, 0.86);
      pillBg.lineStyle(2, 0xd9a441, 0.9);
      pillBg.fillRoundedRect(-68, -15, 136, 30, 8);
      pillBg.strokeRoundedRect(-68, -15, 136, 30, 8);

      const label = this.add
        .text(0, 0, CHAMBER_NODES[i].label, {
          fontFamily: 'Spectral, Georgia, serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f6eedc',
        })
        .setOrigin(0.5, 0.5);

      container.add([pillBg, label]);
      container.setData('pillBg', pillBg);
      container.setData('label', label);
      this.stationBadges.push(container);
    }

    // 4. Animated Committee Members (2 seated lawmakers in the active chamber)
    this.memberLeft = this.add
      .sprite(0, 0, 'committee_member', 0)
      .setOrigin(0.5, 0.85)
      .setDepth(6);
    this.memberRight = this.add
      .sprite(0, 0, 'senator_member', 0)
      .setOrigin(0.5, 0.85)
      .setDepth(6);

    // 5. Staff Director & Glowing Parchment Bill
    this.staffSprite = this.add
      .image(0, 0, 'staff_director')
      .setOrigin(0.5, 0.9)
      .setDepth(8);

    this.billSprite = this.add
      .image(0, 0, 'bill_parchment')
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    // 6. Red-Tape Hazard Icons (up to 2 active bottlenecks)
    for (let i = 0; i < 2; i++) {
      const rt = this.add
        .image(0, 0, 'red_tape')
        .setOrigin(0.5, 0.5)
        .setDepth(10)
        .setVisible(false);
      this.redTapeIcons.push(rt);
    }

    // 7. Gavel Strike Prop (animates when votes pass)
    this.gavelSprite = this.add
      .image(0, 0, 'gavel_icon')
      .setOrigin(0.5, 0.5)
      .setDepth(12)
      .setAlpha(0);

    // Subscribe to game events
    this.bindEvents();

    // Responsive layout
    this.layout();
    this.snapActorsToStage(this.currentStage);

    this.resizeHandler = () => {
      this.layout();
      this.snapActorsToStage(this.currentStage);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      for (const unsub of this.eventUnsubs) unsub();
      this.eventUnsubs = [];
    });
  }

  private bindEvents(): void {
    const onState = (state: GameStateSnapshot) => {
      this.latestState = state;
      if (state.activeArgument) {
        this.setMemberMood('arguing', 0);
      } else if (this.memberMood === 'arguing') {
        this.setMemberMood('neutral', 0);
      }
      this.updateRedTapeVisuals();
      this.drawPipeline();
    };

    const onAmendment = (payload: { yeasDelta: number; clearedTape: boolean }) => {
      this.setMemberMood('agreeing', 1.6);
      this.spawnSparkles(this.billPos.x, this.billPos.y, payload.clearedTape ? 0x5ad4e3 : 0x6ef0b4, 14);
    };

    const onArgument = () => {
      this.setMemberMood('arguing', 0);
      this.cameras.main.shake(180, 0.004);
      this.spawnSparkles(this.billPos.x, this.billPos.y - 20, 0xff5a5a, 14);
    };

    const onCompromise = () => {
      this.setMemberMood('agreeing', 2.0);
      this.spawnSparkles(this.billPos.x, this.billPos.y, 0xf3c86b, 18);
    };

    const onChamberCleared = (payload: { fromStage: number; toStage: number }) => {
      this.setMemberMood('passed', 1.4);
      this.playGavelStrike(this.billPos.x, this.billPos.y - 35);
      this.spawnSparkles(this.billPos.x, this.billPos.y, 0xf3c86b, 26);

      this.currentStage = Math.min(payload.toStage, CHAMBER_NODES.length - 1);
      const target = this.getNodeWorldPos(this.currentStage);

      this.tweens.killTweensOf(this.billPos);
      this.tweens.add({
        targets: this.billPos,
        x: target.x,
        y: target.y,
        duration: 750,
        ease: 'Cubic.easeInOut',
        onComplete: () => {
          this.updateRedTapeVisuals();
          this.drawPipeline();
        },
      });
    };

    const onTactic = () => {
      this.spawnSparkles(this.billPos.x, this.billPos.y, 0x5ad4e3, 22);
      this.cameras.main.flash(220, 90, 212, 227, false);
    };

    const onVictory = () => {
      this.setMemberMood('passed', 0);
      const center = this.getNodeWorldPos(4);
      this.spawnSparkles(center.x, center.y, 0xf3c86b, 40);
      this.spawnSparkles(center.x, center.y, 0x5ad4e3, 30);
    };

    const onStall = () => {
      this.setMemberMood('arguing', 0);
      this.cameras.main.shake(260, 0.006);
    };

    gameEvents.on('state:changed', onState);
    gameEvents.on('fx:amendment', onAmendment);
    gameEvents.on('fx:argument', onArgument);
    gameEvents.on('fx:compromise', onCompromise);
    gameEvents.on('fx:chamber-cleared', onChamberCleared);
    gameEvents.on('fx:tactic', onTactic);
    gameEvents.on('fx:victory', onVictory);
    gameEvents.on('fx:stall', onStall);

    this.eventUnsubs.push(
      () => gameEvents.off('state:changed', onState),
      () => gameEvents.off('fx:amendment', onAmendment),
      () => gameEvents.off('fx:argument', onArgument),
      () => gameEvents.off('fx:compromise', onCompromise),
      () => gameEvents.off('fx:chamber-cleared', onChamberCleared),
      () => gameEvents.off('fx:tactic', onTactic),
      () => gameEvents.off('fx:victory', onVictory),
      () => gameEvents.off('fx:stall', onStall)
    );
  }

  private setMemberMood(mood: 'neutral' | 'arguing' | 'agreeing' | 'passed', duration: number): void {
    this.memberMood = mood;
    this.moodResetTimer = duration;
    const frameMap = { neutral: 0, arguing: 1, agreeing: 2, passed: 3 };
    const f = frameMap[mood];
    if (this.memberLeft && this.memberLeft.scene) this.memberLeft.setFrame(f);
    if (this.memberRight && this.memberRight.scene) this.memberRight.setFrame(f);
  }

  private playGavelStrike(x: number, y: number): void {
    this.gavelSprite.setPosition(x, y).setAlpha(1).setScale(0.32).setAngle(-35);
    this.tweens.add({
      targets: this.gavelSprite,
      angle: 12,
      duration: 140,
      ease: 'Back.easeIn',
      yoyo: true,
      repeat: 1,
      onYoyo: () => {
        this.cameras.main.shake(90, 0.003);
      },
      onComplete: () => {
        this.tweens.add({
          targets: this.gavelSprite,
          alpha: 0,
          duration: 300,
        });
      },
    });
  }

  private spawnSparkles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 55 + Math.random() * 110;
      const arc = this.add.circle(x, y, 3 + Math.random() * 3, color, 0.95).setDepth(13);
      this.sparkles.push({
        gfx: arc,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0.75 + Math.random() * 0.4,
      });
    }
  }

  private getNodeWorldPos(stageIdx: number): { x: number; y: number } {
    const node = CHAMBER_NODES[Math.min(stageIdx, CHAMBER_NODES.length - 1)];
    return {
      x: this.bgBounds.x + node.rx * this.bgBounds.w,
      y: this.bgBounds.y + node.ry * this.bgBounds.h,
    };
  }

  private layout(): void {
    const vw = this.scale.width;
    const vh = this.scale.height;

    // Cover-fit Capitol cutaway in upper/center playable region (leaving room for bottom dock)
    const texW = 2048;
    const texH = 1024;
    const scale = Math.max(vw / texW, vh / texH);
    const drawW = texW * scale;
    const drawH = texH * scale;
    const centerX = vw * 0.5;
    const centerY = vh * 0.44; // shift slightly up so bottom HUD dock never hides the rooms

    this.bg.setPosition(centerX, centerY).setDisplaySize(drawW, drawH);
    this.bgBounds = {
      x: centerX - drawW * 0.5,
      y: centerY - drawH * 0.5,
      w: drawW,
      h: drawH,
    };

    const unit = Math.min(vw, vh) / 720;
    const clampedUnit = Phaser.Math.Clamp(unit, 0.55, 1.15);

    this.billSprite.setScale(0.27 * clampedUnit);
    this.staffSprite.setScale(0.42 * clampedUnit);
    this.memberLeft.setScale(0.36 * clampedUnit);
    this.memberRight.setScale(0.36 * clampedUnit);
    for (const rt of this.redTapeIcons) {
      rt.setScale(0.24 * clampedUnit);
    }

    // Position chamber station badges
    for (let i = 0; i < CHAMBER_NODES.length; i++) {
      const pos = this.getNodeWorldPos(i);
      this.stationBadges[i].setPosition(pos.x, pos.y + 44 * clampedUnit);
      this.stationBadges[i].setScale(clampedUnit * 0.92);
    }

    this.drawPipeline();
    this.updateRedTapeVisuals();
  }

  private snapActorsToStage(stageIdx: number): void {
    const pos = this.getNodeWorldPos(stageIdx);
    this.billPos.x = pos.x;
    this.billPos.y = pos.y;
    this.positionActors();
  }

  private positionActors(): void {
    const unit = Phaser.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
    const bob = Math.sin(this.elapsed * 3.2) * 5 * unit;

    this.billSprite.setPosition(this.billPos.x, this.billPos.y - 10 * unit + bob);
    this.staffSprite.setPosition(this.billPos.x - 52 * unit, this.billPos.y + 34 * unit);

    // Position the two committee lawmakers flanking the active chamber
    const activePos = this.getNodeWorldPos(this.currentStage);
    const argueJitter =
      this.memberMood === 'arguing' ? Math.sin(this.elapsed * 24) * 2.5 * unit : 0;

    this.memberLeft.setPosition(activePos.x - 86 * unit + argueJitter, activePos.y + 26 * unit);
    this.memberRight.setPosition(activePos.x + 86 * unit - argueJitter, activePos.y + 26 * unit);
  }

  private updateRedTapeVisuals(): void {
    const unit = Phaser.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
    const activeBottlenecks = (this.latestState?.bottlenecks ?? []).filter((b) => !b.cleared);
    const stagePos = this.getNodeWorldPos(this.currentStage);

    for (let i = 0; i < this.redTapeIcons.length; i++) {
      const icon = this.redTapeIcons[i];
      if (i < activeBottlenecks.length && this.latestState?.screen !== 'victory') {
        const offsetX = activeBottlenecks.length === 1 ? 48 * unit : (i === 0 ? 44 : -44) * unit;
        icon.setVisible(true);
        icon.setPosition(stagePos.x + offsetX, stagePos.y - 34 * unit);
      } else {
        icon.setVisible(false);
      }
    }
  }

  private drawPipeline(): void {
    this.pipelineGfx.clear();

    // Draw golden legislative pipeline connecting chambers 0 -> 1 -> 2 -> 3 -> 4
    for (let i = 0; i < CHAMBER_NODES.length - 1; i++) {
      const a = this.getNodeWorldPos(i);
      const b = this.getNodeWorldPos(i + 1);
      const passed = i < this.currentStage;

      this.pipelineGfx.lineStyle(passed ? 6 : 4, passed ? 0x36b37e : 0xd9a441, passed ? 0.9 : 0.45);
      this.pipelineGfx.beginPath();
      this.pipelineGfx.moveTo(a.x, a.y);
      this.pipelineGfx.lineTo(b.x, b.y);
      this.pipelineGfx.strokePath();
    }

    // Highlight active station badge
    for (let i = 0; i < this.stationBadges.length; i++) {
      const badge = this.stationBadges[i];
      const pillBg = badge.getData('pillBg') as Phaser.GameObjects.Graphics;
      const isCurrent = i === this.currentStage;
      const isDone = i < this.currentStage;
      pillBg.clear();
      pillBg.fillStyle(isCurrent ? 0x1a3356 : isDone ? 0x123b2c : 0x101c30, 0.9);
      pillBg.lineStyle(2, isCurrent ? 0xf3c86b : isDone ? 0x36b37e : 0x7c8ea6, 0.95);
      pillBg.fillRoundedRect(-68, -15, 136, 30, 8);
      pillBg.strokeRoundedRect(-68, -15, 136, 30, 8);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    if (this.moodResetTimer > 0) {
      this.moodResetTimer -= dt;
      if (this.moodResetTimer <= 0 && !this.latestState?.activeArgument) {
        this.setMemberMood('neutral', 0);
      }
    }

    // Sync stage if restarted
    if (this.latestState && this.latestState.stageIndex !== this.currentStage) {
      if (this.latestState.stageIndex === 0 && this.currentStage > 0) {
        this.currentStage = 0;
        this.snapActorsToStage(0);
        this.drawPipeline();
        this.updateRedTapeVisuals();
      }
    }

    this.positionActors();

    // Glowing parchment aura
    this.glowGfx.clear();
    const unit = Phaser.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
    const pulse = 1 + Math.sin(this.elapsed * 4) * 0.14;
    const isFrozen = (this.latestState?.clockFrozenSeconds ?? 0) > 0;
    const auraColor = isFrozen ? 0x5ad4e3 : 0xf3c86b;
    this.glowGfx.fillStyle(auraColor, 0.22);
    this.glowGfx.fillCircle(this.billSprite.x, this.billSprite.y, 44 * unit * pulse);
    this.glowGfx.fillStyle(0x5ad4e3, 0.14);
    this.glowGfx.fillCircle(this.billSprite.x, this.billSprite.y, 30 * unit * pulse);

    // Pulse red tape icons
    const rtPulse = 0.24 * unit * (1 + Math.sin(this.elapsed * 7) * 0.08);
    for (const rt of this.redTapeIcons) {
      if (rt.visible) {
        rt.setScale(rtPulse);
        rt.setAngle(Math.sin(this.elapsed * 5) * 6);
      }
    }

    // Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.gfx.destroy();
        this.sparkles.splice(i, 1);
      } else {
        s.gfx.x += s.vx * dt;
        s.gfx.y += s.vy * dt;
        s.vy += 120 * dt;
        s.gfx.setAlpha(Math.min(1, s.life * 1.4));
      }
    }
  }
}

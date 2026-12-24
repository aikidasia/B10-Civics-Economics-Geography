import Phaser from 'phaser';
import { bus } from '../events';
import type { StampType } from '../types';

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class BenchScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Graphics;

  // Brass Justice Scale assembly
  private scaleRoot!: Phaser.GameObjects.Container;
  private scalePillar!: Phaser.GameObjects.Image;
  private scaleBeam!: Phaser.GameObjects.Image;
  private leftPan!: Phaser.GameObjects.Image;
  private rightPan!: Phaser.GameObjects.Image;
  private leftPanLabel!: Phaser.GameObjects.Text;
  private rightPanLabel!: Phaser.GameObjects.Text;

  // Gavel assembly
  private gavelRoot!: Phaser.GameObjects.Container;
  private soundBlock!: Phaser.GameObjects.Image;
  private gavelSprite!: Phaser.GameObjects.Image;

  // Stamp overlay on canvas
  private stampContainer!: Phaser.GameObjects.Container;
  private stampBg!: Phaser.GameObjects.Graphics;
  private stampText!: Phaser.GameObjects.Text;

  // Ambient dust motes
  private motes: DustMote[] = [];

  // Scale spring physics state
  private targetBalance = 0; // -1 (Liberty) to +1 (State)
  private currentBalance = 0;
  private balanceVelocity = 0;
  private idleTime = 0;

  private boundOnTilt!: (bal: number) => void;
  private boundOnGavel!: (intensity?: number) => void;
  private boundOnStamp!: (stamp: StampType) => void;
  private boundOnMurmur!: () => void;
  private boundOnResize!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'BenchScene' });
  }

  public preload(): void {
    this.load.image('bench_bg', 'assets/backgrounds/bench_bg.png');
    this.load.image('scale_pillar', 'assets/sprites/scale_pillar.png');
    this.load.image('scale_beam', 'assets/sprites/scale_beam.png');
    this.load.image('scale_pan', 'assets/sprites/scale_pan.png');
    this.load.image('gavel', 'assets/sprites/gavel.png');
    this.load.image('sound_block', 'assets/sprites/sound_block.png');
    this.load.image('seal_emblem', 'assets/sprites/seal_emblem.png');
  }

  public create(): void {
    this.targetBalance = 0;
    this.currentBalance = 0;
    this.balanceVelocity = 0;
    this.idleTime = 0;
    this.motes = [];

    // Background mahogany courtroom bench
    this.bg = this.add.image(0, 0, 'bench_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm lamp glow vignette
    this.vignette = this.add.graphics().setDepth(1);

    // Build Brass Justice Scale assembly
    this.scaleRoot = this.add.container(0, 0).setDepth(4);
    this.scalePillar = this.add.image(0, 0, 'scale_pillar').setOrigin(0.5, 0.96);
    // Beam pivots at the upper collar of the pillar
    this.scaleBeam = this.add.image(0, -252, 'scale_beam').setOrigin(0.5, 0.62);
    // Pans hang from left/right beam tips; ring center is near top of 256x256 pan texture
    this.leftPan = this.add.image(-172, -252, 'scale_pan').setOrigin(0.5, 0.07);
    this.rightPan = this.add.image(172, -252, 'scale_pan').setOrigin(0.5, 0.07);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'VarelaRound, sans-serif',
      fontSize: '18px',
      color: '#fdf3dc',
      backgroundColor: '#26140acc',
      padding: { x: 8, y: 3 },
      align: 'center',
    };
    this.leftPanLabel = this.add.text(-172, -16, 'LIBERTY', labelStyle).setOrigin(0.5, 0.5);
    this.rightPanLabel = this.add.text(172, -16, 'STATE', labelStyle).setOrigin(0.5, 0.5);

    this.scaleRoot.add([
      this.scalePillar,
      this.leftPan,
      this.rightPan,
      this.scaleBeam,
      this.leftPanLabel,
      this.rightPanLabel,
    ]);

    // Build Wooden Gavel & Sound Block assembly
    this.gavelRoot = this.add.container(0, 0).setDepth(5);
    this.soundBlock = this.add.image(0, 42, 'sound_block').setOrigin(0.5, 0.5).setScale(0.68);
    this.gavelSprite = this.add.image(-42, -14, 'gavel').setOrigin(0.28, 0.72).setScale(0.64).setAngle(-12);
    this.gavelRoot.add([this.soundBlock, this.gavelSprite]);

    // Appellate Review Stamp impression (animates onto desk)
    this.stampContainer = this.add.container(0, 0).setDepth(12).setAlpha(0);
    this.stampBg = this.add.graphics();
    this.stampText = this.add
      .text(0, 0, 'AFFIRMED', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#1b5e36',
      })
      .setOrigin(0.5, 0.5);
    this.stampContainer.add([this.stampBg, this.stampText]);

    // Ambient warm golden dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < 18; i++) {
      const mote = this.add
        .circle(
          Phaser.Math.Between(20, Math.max(40, w - 20)),
          Phaser.Math.Between(20, Math.max(40, h - 20)),
          Phaser.Math.FloatBetween(1.4, 3.2),
          0xf4d38a,
          0.22
        )
        .setDepth(2);
      this.motes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(-6, 8),
        vy: Phaser.Math.FloatBetween(-9, -3),
        baseAlpha: Phaser.Math.FloatBetween(0.12, 0.32),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Bind events
    this.boundOnTilt = (bal: number) => {
      this.targetBalance = Phaser.Math.Clamp(bal, -1, 1);
      this.spawnBrassGlints();
    };
    this.boundOnGavel = (intensity = 1) => {
      this.animateGavelStrike(intensity);
    };
    this.boundOnStamp = (stamp: StampType) => {
      this.animateStampSlam(stamp);
    };
    this.boundOnMurmur = () => {
      this.cameras.main.shake(180, 0.0025);
    };
    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutBench(gameSize.width, gameSize.height);
    };

    bus.on('bench:scale-tilt', this.boundOnTilt);
    bus.on('bench:gavel-strike', this.boundOnGavel);
    bus.on('bench:stamp', this.boundOnStamp);
    bus.on('bench:murmur', this.boundOnMurmur);
    this.scale.on('resize', this.boundOnResize);

    this.events.once('shutdown', () => {
      bus.off('bench:scale-tilt', this.boundOnTilt);
      bus.off('bench:gavel-strike', this.boundOnGavel);
      bus.off('bench:stamp', this.boundOnStamp);
      bus.off('bench:murmur', this.boundOnMurmur);
      this.scale.off('resize', this.boundOnResize);
    });

    this.layoutBench(this.scale.width, this.scale.height);
  }

  private layoutBench(width: number, height: number): void {
    if (!this.bg) return;

    // Cover-fit mahogany bench background
    const bgScale = Math.max(width / this.bg.width, height / this.bg.height);
    this.bg.setPosition(width * 0.5, height * 0.5).setScale(bgScale);

    // Keep vignette cleared (bench_bg.png already has painterly desk-lamp lighting)
    this.vignette.clear();

    // Position Brass Scale in the left bench showcase zone with comfortable left margin
    const compact = width < 920 || height < 460;
    const scaleX = width < 640 ? width * 0.24 : Math.max(138, Math.min(width * 0.15, 200));
    const scaleY = height * (compact ? 0.62 : 0.61);
    const desiredScaleH = Math.min(height * 0.4, width * 0.23, 300);
    const scaleFactor = Phaser.Math.Clamp(desiredScaleH / 380, 0.34, 0.72);
    this.scaleRoot.setPosition(scaleX, scaleY).setScale(scaleFactor);

    // Position Gavel & Sound Block cleanly below the scale base and above the bottom readout
    const gavelScale = Phaser.Math.Clamp(scaleFactor * 0.8, 0.3, 0.56);
    this.gavelRoot.setPosition(scaleX + 8, Math.min(height - 122, scaleY + 96 * scaleFactor)).setScale(gavelScale);
    this.gavelRoot.setVisible(height > 470 && width >= 640);

    // Position stamp overlay cleanly above the scale
    this.stampContainer.setPosition(scaleX, height * 0.2);
  }

  private animateGavelStrike(intensity: number): void {
    if (!this.gavelSprite) return;
    this.tweens.killTweensOf(this.gavelSprite);
    this.gavelSprite.setAngle(-12);

    this.tweens.chain({
      targets: this.gavelSprite,
      tweens: [
        { angle: -42, duration: 110, ease: 'Cubic.easeOut' },
        {
          angle: 14,
          duration: 85,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            this.cameras.main.shake(130, 0.004 * intensity);
            this.spawnImpactSparks();
          },
        },
        { angle: -12, duration: 240, ease: 'Back.easeOut' },
      ],
    });
  }

  private animateStampSlam(stamp: StampType): void {
    if (!this.stampContainer) return;
    const isGreen = stamp === 'AFFIRMED';
    const isAmber = stamp === 'SUPPRESSED';
    const colorHex = isGreen ? '#1b5e36' : isAmber ? '#7a4b12' : '#961e1e';
    const strokeNum = isGreen ? 0x1b5e36 : isAmber ? 0x7a4b12 : 0x961e1e;

    this.stampText.setText(stamp).setColor(colorHex);
    const padX = 24;
    const padY = 12;
    const boxW = Math.max(180, this.stampText.width + padX * 2);
    const boxH = this.stampText.height + padY * 2;

    this.stampBg.clear();
    this.stampBg.fillStyle(0xf8f0df, 0.92);
    this.stampBg.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 8);
    this.stampBg.lineStyle(5, strokeNum, 0.95);
    this.stampBg.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 8);

    this.tweens.killTweensOf(this.stampContainer);
    this.stampContainer.setAlpha(0).setScale(1.85).setAngle(-9);

    this.tweens.chain({
      targets: this.stampContainer,
      tweens: [
        { alpha: 1, scale: 0.92, duration: 140, ease: 'Cubic.easeIn' },
        { scale: 1.0, duration: 120, ease: 'Back.easeOut' },
        { alpha: 1, duration: 1650 },
        { alpha: 0, duration: 420, ease: 'Sine.easeIn' },
      ],
    });
  }

  private spawnBrassGlints(): void {
    if (!this.scaleRoot) return;
    const cx = this.scaleRoot.x;
    const cy = this.scaleRoot.y - 160 * this.scaleRoot.scaleY;
    for (let i = 0; i < 6; i++) {
      const p = this.add
        .circle(
          cx + Phaser.Math.Between(-50, 50),
          cy + Phaser.Math.Between(-25, 25),
          Phaser.Math.FloatBetween(2, 4),
          0xf7d882,
          0.85
        )
        .setDepth(10);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-24, 24),
        y: p.y - Phaser.Math.Between(18, 42),
        alpha: 0,
        scale: 0.2,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnImpactSparks(): void {
    if (!this.gavelRoot || !this.gavelRoot.visible) return;
    const cx = this.gavelRoot.x + 10;
    const cy = this.gavelRoot.y + 12;
    for (let i = 0; i < 8; i++) {
      const ang = Phaser.Math.FloatBetween(-Math.PI, 0);
      const dist = Phaser.Math.FloatBetween(18, 44);
      const p = this.add.circle(cx, cy, Phaser.Math.FloatBetween(2, 3.6), 0xf3cc74, 0.9).setDepth(11);
      this.tweens.add({
        targets: p,
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        alpha: 0,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.idleTime += dt;

    // Smooth spring physics for the Brass Justice Scale beam
    const subtleIdle = Math.sin(this.idleTime * 1.4) * 0.04;
    const desired = Phaser.Math.Clamp(this.targetBalance + subtleIdle, -1, 1);
    const springK = 22;
    const damping = 5.4;
    const accel = (desired - this.currentBalance) * springK - this.balanceVelocity * damping;
    this.balanceVelocity += accel * dt;
    this.currentBalance += this.balanceVelocity * dt;

    // Rotate beam and keep pans hanging vertically from the rotated hook tips
    const maxAngleRad = Phaser.Math.DegToRad(16);
    const beamAngleRad = this.currentBalance * maxAngleRad;
    this.scaleBeam.setRotation(beamAngleRad);

    const pivotY = -252;
    const armLen = 172;
    const cos = Math.cos(beamAngleRad);
    const sin = Math.sin(beamAngleRad);

    const leftTipX = -armLen * cos;
    const leftTipY = pivotY - armLen * sin;
    const rightTipX = armLen * cos;
    const rightTipY = pivotY + armLen * sin;

    this.leftPan.setPosition(leftTipX, leftTipY);
    this.rightPan.setPosition(rightTipX, rightTipY);
    // Subtle pendulum sway on the hanging pans
    const panSway = -this.balanceVelocity * 0.08;
    this.leftPan.setRotation(panSway);
    this.rightPan.setRotation(panSway);

    this.leftPanLabel.setPosition(leftTipX, leftTipY + 232);
    this.rightPanLabel.setPosition(rightTipX, rightTipY + 232);

    // Drift ambient dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.motes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.idleTime * 1.6 + m.phase));
      if (m.sprite.y < -10) {
        m.sprite.y = h + 10;
        m.sprite.x = Phaser.Math.Between(10, Math.max(20, w - 10));
      }
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
    }
  }
}

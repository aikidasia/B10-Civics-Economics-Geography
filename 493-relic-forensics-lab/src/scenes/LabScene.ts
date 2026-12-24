import Phaser from 'phaser';
import { ARTIFACT_CATALOG } from '../data/artifacts';
import type { ArtifactCase, VerdictType } from '../types';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

export class LabScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private artifactSprite!: Phaser.GameObjects.Image;
  private artifactShadow!: Phaser.GameObjects.Ellipse;
  private calibrationGfx!: Phaser.GameObjects.Graphics;
  private scanLineGfx!: Phaser.GameObjects.Graphics;
  private dustGfx!: Phaser.GameObjects.Graphics;
  private loupeContainer!: Phaser.GameObjects.Container;
  private loupeZoomSprite!: Phaser.GameObjects.Image;
  private loupeMaskGfx!: Phaser.GameObjects.Graphics;
  private loupeRingGfx!: Phaser.GameObjects.Graphics;
  private stampContainer!: Phaser.GameObjects.Container;

  private dustMotes: DustMote[] = [];
  private currentArtifact: ArtifactCase = ARTIFACT_CATALOG[0];
  private resonance01 = 0;
  private isLocked = false;
  private scanProgress = -1; // 0..1 when scanning
  private magnifierEnabled = false;
  private pointerX = 0;
  private pointerY = 0;
  private pointerInBench = false;

  private benchCenterX = 360;
  private benchCenterY = 360;
  private artifactBaseScale = 0.65;
  private elapsed = 0;

  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  public setOnReady(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  public preload(): void {
    this.load.image('lab_bench', 'assets/backgrounds/lab_bench.png');
    for (const art of ARTIFACT_CATALOG) {
      if (!this.textures.exists(art.spriteKey)) {
        this.load.image(art.spriteKey, art.spritePath);
      }
    }
  }

  public create(): void {
    this.elapsed = 0;
    this.scanProgress = -1;
    this.magnifierEnabled = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerInBench = false;
    this.dustMotes = [];

    this.bgImage = this.add.image(0, 0, 'lab_bench').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle ambient shadow under the artifact
    this.artifactShadow = this.add
      .ellipse(0, 0, 260, 220, 0x05080c, 0.14)
      .setDepth(2);

    this.artifactSprite = this.add
      .image(0, 0, this.currentArtifact.spriteKey)
      .setOrigin(0.5, 0.5)
      .setDepth(4);

    // Calibration reticle & decay halo
    this.calibrationGfx = this.add.graphics().setDepth(5);
    this.scanLineGfx = this.add.graphics().setDepth(7);
    this.dustGfx = this.add.graphics().setDepth(8);

    // Interactive Magnifier Loupe (zoomed-in circular lens over artifact)
    this.loupeMaskGfx = this.add.graphics().setVisible(false);
    this.loupeZoomSprite = this.add
      .image(0, 0, this.currentArtifact.spriteKey)
      .setOrigin(0.5, 0.5)
      .setDepth(11)
      .setVisible(false);
    const mask = this.loupeMaskGfx.createGeometryMask();
    this.loupeZoomSprite.setMask(mask);

    this.loupeRingGfx = this.add.graphics().setDepth(12).setVisible(false);
    this.loupeContainer = this.add.container(0, 0).setDepth(12);

    // Verdict stamp overlay container
    this.stampContainer = this.add.container(0, 0).setDepth(15).setVisible(false);

    // Spawn gentle atmospheric dust motes
    for (let i = 0; i < 28; i++) {
      this.dustMotes.push({
        x: Math.random() * this.scale.width,
        y: Math.random() * this.scale.height,
        vx: (Math.random() - 0.5) * 12,
        vy: -4 - Math.random() * 10,
        radius: 1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      this.pointerInBench = this.isPointNearArtifact(p.x, p.y);
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      this.pointerInBench = this.isPointNearArtifact(p.x, p.y);
    });

    this.layout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', this.handleShutdown, this);

    this.onReadyCallback?.();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  private handleShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
  }

  private layout(width: number, height: number): void {
    if (!this.bgImage || !this.artifactSprite) return;

    // Cover-scale background
    const tex = this.textures.get('lab_bench').getSourceImage();
    const bgW = tex?.width || 2048;
    const bgH = tex?.height || 1024;
    const coverScale = Math.max(width / bgW, height / bgH);
    this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(coverScale);

    // Place artifact cleanly in the unobstructed lab bench zone
    const isPortraitNarrow = width <= 680;
    if (isPortraitNarrow) {
      this.benchCenterX = width * 0.5;
      this.benchCenterY = Math.max(130, height * 0.28);
      const maxDim = Math.min(width * 0.52, height * 0.26);
      this.artifactBaseScale = Math.max(0.28, maxDim / 512);
    } else {
      const drawerWidth = Math.min(470, Math.max(320, width * 0.41));
      const openWidth = Math.max(260, width - drawerWidth - 28);
      this.benchCenterX = openWidth * 0.5 + 14;
      this.benchCenterY = height * 0.54;
      const maxDim = Math.min(openWidth * 0.72, height * 0.54, 380);
      this.artifactBaseScale = Math.max(0.36, maxDim / 512);
    }

    this.artifactSprite
      .setPosition(this.benchCenterX, this.benchCenterY)
      .setScale(this.artifactBaseScale);

    const shadowW = 390 * this.artifactBaseScale;
    const shadowH = 340 * this.artifactBaseScale;
    this.artifactShadow
      .setPosition(this.benchCenterX + 8, this.benchCenterY + 14)
      .setSize(shadowW, shadowH);

    this.stampContainer.setPosition(this.benchCenterX, this.benchCenterY);
  }

  public setArtifact(artifact: ArtifactCase): void {
    this.currentArtifact = artifact;
    this.resonance01 = 0;
    this.isLocked = false;
    this.scanProgress = -1;
    this.stampContainer.setVisible(false);
    this.stampContainer.removeAll(true);

    if (this.artifactSprite && this.textures.exists(artifact.spriteKey)) {
      this.artifactSprite.setTexture(artifact.spriteKey);
      this.loupeZoomSprite.setTexture(artifact.spriteKey);

      // Gentle archival entrance animation
      this.tweens.killTweensOf(this.artifactSprite);
      this.artifactSprite
        .setAlpha(0)
        .setScale(this.artifactBaseScale * 0.9)
        .setAngle(-3);
      this.tweens.add({
        targets: this.artifactSprite,
        alpha: 1,
        scale: this.artifactBaseScale,
        angle: 0,
        duration: 340,
        ease: 'Cubic.easeOut',
      });
    }
  }

  public setSpectrometerState(resonance01: number, locked: boolean): void {
    this.resonance01 = Phaser.Math.Clamp(resonance01, 0, 1);
    this.isLocked = locked;
  }

  public setMagnifier(enabled: boolean): void {
    this.magnifierEnabled = enabled;
    if (enabled && !this.pointerInBench) {
      this.pointerX = this.benchCenterX;
      this.pointerY = this.benchCenterY;
      this.pointerInBench = true;
    }
    if (!enabled) {
      this.loupeZoomSprite.setVisible(false);
      this.loupeRingGfx.setVisible(false);
    }
  }

  public triggerPigmentScan(): void {
    this.scanProgress = 0;
  }

  public showVerdictStamp(verdict: VerdictType): void {
    this.stampContainer.removeAll(true);
    this.stampContainer.setPosition(this.benchCenterX, this.benchCenterY);
    this.stampContainer.setVisible(true);

    const isAuth = verdict === 'authentic';
    const colorHex = isAuth ? '#3fd28a' : '#e05252';
    const colorNum = isAuth ? 0x3fd28a : 0xe05252;
    const label = isAuth ? 'AUTHENTIC' : 'FORGERY';

    const bg = this.add.graphics();
    bg.fillStyle(0x0b1118, 0.86);
    bg.lineStyle(4, colorNum, 0.96);
    bg.fillRoundedRect(-116, -34, 232, 68, 8);
    bg.strokeRoundedRect(-116, -34, 232, 68, 8);
    bg.lineStyle(1.5, colorNum, 0.55);
    bg.strokeRoundedRect(-108, -26, 216, 52, 5);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: colorHex,
        letterSpacing: 4,
      })
      .setOrigin(0.5, 0.5);

    this.stampContainer.add([bg, text]);
    this.stampContainer.setScale(1.85).setAlpha(0).setAngle(isAuth ? -9 : 11);

    this.tweens.add({
      targets: this.stampContainer,
      scale: 1,
      alpha: 1,
      duration: 210,
      ease: 'Back.easeOut',
    });

    this.cameras.main.shake(150, 0.005);
  }

  private isPointNearArtifact(px: number, py: number): boolean {
    const r = 240 * this.artifactBaseScale;
    const dx = px - this.benchCenterX;
    const dy = py - this.benchCenterY;
    return dx * dx + dy * dy <= r * r;
  }

  public stepSimulation(dtSec: number): void {
    this.elapsed += dtSec;

    // Dust motes drift
    this.dustGfx.clear();
    for (const m of this.dustMotes) {
      m.x += m.vx * dtSec;
      m.y += m.vy * dtSec;
      if (m.y < -10) {
        m.y = this.scale.height + 10;
        m.x = Math.random() * this.scale.width;
      }
      if (m.x < -10) m.x = this.scale.width + 10;
      if (m.x > this.scale.width + 10) m.x = -10;
      const flicker = 0.65 + 0.35 * Math.sin(this.elapsed * 1.8 + m.phase);
      this.dustGfx.fillStyle(0xf2d79c, m.alpha * flicker);
      this.dustGfx.fillCircle(m.x, m.y, m.radius);
    }

    // Calibration ring around artifact
    this.calibrationGfx.clear();
    const baseR = 232 * this.artifactBaseScale;
    const ringColor = this.isLocked
      ? 0x3fd28a
      : this.resonance01 > 0.72
        ? 0x35e2d2
        : 0xc8a055;
    const ringAlpha = this.isLocked ? 0.55 : 0.16 + this.resonance01 * 0.35;

    this.calibrationGfx.lineStyle(1.5, ringColor, ringAlpha);
    this.calibrationGfx.strokeCircle(this.benchCenterX, this.benchCenterY, baseR);

    // Rotating subtle telemetry arcs
    const arcAngle = this.elapsed * (0.35 + this.resonance01 * 0.6);
    this.calibrationGfx.lineStyle(2.5, ringColor, ringAlpha + 0.12);
    this.calibrationGfx.beginPath();
    this.calibrationGfx.arc(
      this.benchCenterX,
      this.benchCenterY,
      baseR + 8,
      arcAngle,
      arcAngle + 0.9,
    );
    this.calibrationGfx.strokePath();
    this.calibrationGfx.beginPath();
    this.calibrationGfx.arc(
      this.benchCenterX,
      this.benchCenterY,
      baseR + 8,
      arcAngle + Math.PI,
      arcAngle + Math.PI + 0.9,
    );
    this.calibrationGfx.strokePath();

    // Pigment laser sweep VFX
    this.scanLineGfx.clear();
    if (this.scanProgress >= 0) {
      this.scanProgress += dtSec * 1.35;
      if (this.scanProgress >= 1) {
        this.scanProgress = -1;
      } else {
        const span = 210 * this.artifactBaseScale;
        const y = Phaser.Math.Linear(
          this.benchCenterY - span,
          this.benchCenterY + span,
          this.scanProgress,
        );
        this.scanLineGfx.lineStyle(3, 0x35e2d2, 0.92);
        this.scanLineGfx.lineBetween(
          this.benchCenterX - span,
          y,
          this.benchCenterX + span,
          y,
        );
        this.scanLineGfx.fillStyle(0x35e2d2, 0.14);
        this.scanLineGfx.fillRect(this.benchCenterX - span, y - 14, span * 2, 28);
      }
    }

    // Interactive Magnifier Loupe
    if (this.magnifierEnabled && this.pointerInBench) {
      const loupeR = Math.min(72, Math.max(50, this.scale.width * 0.065));
      const zoomFactor = 2.15;
      const dx = this.pointerX - this.benchCenterX;
      const dy = this.pointerY - this.benchCenterY;

      this.loupeMaskGfx.clear();
      this.loupeMaskGfx.fillStyle(0xffffff, 1);
      this.loupeMaskGfx.fillCircle(this.pointerX, this.pointerY, loupeR);

      this.loupeZoomSprite
        .setVisible(true)
        .setScale(this.artifactBaseScale * zoomFactor)
        .setPosition(
          this.pointerX - dx * zoomFactor,
          this.pointerY - dy * zoomFactor,
        );

      this.loupeRingGfx.clear().setVisible(true);
      this.loupeRingGfx.lineStyle(4, 0xc8a055, 0.95);
      this.loupeRingGfx.strokeCircle(this.pointerX, this.pointerY, loupeR);
      this.loupeRingGfx.lineStyle(1.5, 0x35e2d2, 0.75);
      this.loupeRingGfx.strokeCircle(this.pointerX, this.pointerY, loupeR - 5);
      // Crosshair ticks
      this.loupeRingGfx.lineBetween(
        this.pointerX - 10,
        this.pointerY,
        this.pointerX + 10,
        this.pointerY,
      );
      this.loupeRingGfx.lineBetween(
        this.pointerX,
        this.pointerY - 10,
        this.pointerX,
        this.pointerY + 10,
      );
    } else {
      this.loupeZoomSprite.setVisible(false);
      this.loupeRingGfx.setVisible(false);
    }
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSimulation(dtSec);
  }
}

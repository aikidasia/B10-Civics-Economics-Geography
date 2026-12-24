import Phaser from 'phaser';
import {
  MAX_INCOME,
  TAX_BRACKETS,
  TOP_BRACKET_CAP,
  calculateProgressiveTax,
  formatCurrency,
} from '../taxModel';
import type { TaxCalculation } from '../types';

interface BucketRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BubbleParticle {
  bucketIdx: number; // 0..3 or 4 for community
  nx: number; // 0..1 inside bucket width
  ny: number; // 0..1 inside liquid height (0=bottom, 1=top)
  speed: number;
  radius: number;
  alpha: number;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export interface LabSceneCallbacks {
  onValvePourStart: () => void;
  onValvePourEnd: () => void;
  onTierOverflow: (tierIndex: number) => void;
  onReady: () => void;
}

export class LabScene extends Phaser.Scene {
  private callbacks: LabSceneCallbacks;

  private bgImage!: Phaser.GameObjects.Image;
  private valveSprite!: Phaser.GameObjects.Image;
  private communityIcon!: Phaser.GameObjects.Image;

  private pipesGfx!: Phaser.GameObjects.Graphics;
  private liquidGfx!: Phaser.GameObjects.Graphics;
  private glassGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private bucketHeaderTexts: Phaser.GameObjects.Text[] = [];
  private bucketRangeTexts: Phaser.GameObjects.Text[] = [];
  private bucketFooterTexts: Phaser.GameObjects.Text[] = [];
  private communityTitleText!: Phaser.GameObjects.Text;
  private communityValueText!: Phaser.GameObjects.Text;
  private grantBadgeText!: Phaser.GameObjects.Text;
  private valveHintText!: Phaser.GameObjects.Text;

  private bucketRects: BucketRect[] = [];
  private communityRect: BucketRect = { x: 0, y: 0, w: 100, h: 160 };

  // Simulation state
  private targetIncome = 0;
  private visualIncome = 0;
  private safetyGrantActive = false;
  private isPouring = false;
  private demoMode = true;
  private simTime = 0;
  private greenFlashAlpha = 0;
  private prevFullCount = 0;

  private bubbles: BubbleParticle[] = [];
  private sparkles: SparkleParticle[] = [];
  private valvePointerDown = false;

  constructor(callbacks: LabSceneCallbacks) {
    super({ key: 'LabScene' });
    this.callbacks = callbacks;
  }

  public init(): void {
    this.simTime = 0;
    this.greenFlashAlpha = 0;
    this.prevFullCount = 0;
    this.valvePointerDown = false;
    this.bubbles = [];
    this.sparkles = [];
    this.bucketHeaderTexts = [];
    this.bucketRangeTexts = [];
    this.bucketFooterTexts = [];
  }

  public preload(): void {
    this.load.image('lab_bg', 'assets/backgrounds/lab_bg.png');
    this.load.image('valve', 'assets/sprites/valve.png');
    this.load.image('community_icon', 'assets/sprites/community_icon.png');
  }

  public create(): void {
    this.bgImage = this.add.image(0, 0, 'lab_bg').setOrigin(0.5, 0.5).setDepth(0);

    this.pipesGfx = this.add.graphics().setDepth(2);
    this.liquidGfx = this.add.graphics().setDepth(4);
    this.glassGfx = this.add.graphics().setDepth(6);
    this.fxGfx = this.add.graphics().setDepth(8);

    this.valveSprite = this.add
      .image(0, 0, 'valve')
      .setOrigin(0.5, 0.5)
      .setDepth(7)
      .setInteractive({ useHandCursor: true });

    this.valveSprite.on('pointerdown', () => {
      if (this.demoMode) return;
      this.valvePointerDown = true;
      this.callbacks.onValvePourStart();
    });

    this.input.on('pointerup', () => {
      if (this.valvePointerDown) {
        this.valvePointerDown = false;
        this.callbacks.onValvePourEnd();
      }
    });

    this.communityIcon = this.add
      .image(0, 0, 'community_icon')
      .setOrigin(0.5, 0.5)
      .setDepth(7);

    // Create bucket labels
    for (let i = 0; i < TAX_BRACKETS.length; i++) {
      const b = TAX_BRACKETS[i];
      const header = this.add
        .text(0, 0, `${Math.round(b.rate * 100)}%`, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: b.colorHex,
          stroke: '#06101c',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setDepth(9);

      const range = this.add
        .text(0, 0, `${this.shortMoney(b.min)}–${this.shortMoney(b.max)}`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#cbd5e1',
          stroke: '#06101c',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(9);

      const footer = this.add
        .text(0, 0, '$0\nTax: $0', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f1f5f9',
          align: 'center',
          stroke: '#06101c',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0)
        .setDepth(9);

      this.bucketHeaderTexts.push(header);
      this.bucketRangeTexts.push(range);
      this.bucketFooterTexts.push(footer);
    }

    this.communityTitleText = this.add
      .text(0, 0, 'COMMUNITY\nSERVICES', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#34d399',
        align: 'center',
        stroke: '#06101c',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(9);

    this.communityValueText = this.add
      .text(0, 0, 'Overflow\n$0', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a7f3d0',
        align: 'center',
        stroke: '#06101c',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(9);

    this.grantBadgeText = this.add
      .text(0, 0, 'SAFETY GRANT', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#042f2e',
        backgroundColor: '#34d399',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10)
      .setVisible(false);

    this.valveHintText = this.add
      .text(0, 0, 'HOLD VALVE', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#67e8f9',
        stroke: '#06101c',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(9);

    // Seed ambient bubbles
    for (let i = 0; i < 28; i++) {
      this.bubbles.push({
        bucketIdx: i % 5,
        nx: 0.14 + Math.random() * 0.72,
        ny: Math.random(),
        speed: 0.18 + Math.random() * 0.34,
        radius: 2 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.4,
      });
    }

    this.layoutScene(this.scale.width, this.scale.height);

    this.scale.off('resize', this.handleResize, this);
    this.scale.on('resize', this.handleResize, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.callbacks.onReady();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private shortMoney(n: number): string {
    if (n === 0) return '$0';
    if (n >= 1000) {
      const k = n / 1000;
      return '$' + (Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)) + 'k';
    }
    return '$' + n;
  }

  private layoutScene(w: number, h: number): void {
    // Cover background image cleanly
    if (this.bgImage) {
      this.bgImage.setPosition(w / 2, h / 2);
      const tex = this.textures.get('lab_bg').getSourceImage();
      const scaleX = w / (tex.width || 2048);
      const scaleY = h / (tex.height || 1024);
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    const isShort = h <= 460;
    const isNarrow = w <= 720;

    // Safe vertical band between top HUD and bottom telemetry+controls
    const topSafe = isShort ? 82 : 132;
    const bottomSafe = isShort ? 108 : isNarrow ? 178 : 154;
    const usableH = Math.max(115, h - topSafe - bottomSafe);
    const sidePad = Math.max(18, Math.min(64, w * 0.045));
    const usableW = Math.max(260, w - sidePad * 2);

    // 4 progressive buckets + 1 slightly narrower community reservoir on the right
    const gap = Math.max(16, Math.min(44, usableW * 0.036));
    const totalSlots = 4.85; // 4 buckets (1.0 each) + 0.85 community tank
    const bucketW = Math.min(148, Math.max(58, (usableW - gap * 4) / totalSlots));
    const commW = bucketW * 0.85;
    const totalRowW = bucketW * 4 + commW + gap * 4;
    const startX = (w - totalRowW) / 2;

    const stepDrop = isShort ? 5 : 9;
    const headerReserve = isShort ? 34 : 50;
    const footerReserve = isShort ? 26 : 36;
    const maxBucketH = Math.max(70, Math.min(238, usableH - headerReserve - footerReserve - stepDrop * 4));

    this.bucketRects = [];
    for (let i = 0; i < 4; i++) {
      const bx = startX + i * (bucketW + gap);
      const by = topSafe + headerReserve + i * stepDrop;
      this.bucketRects.push({ x: bx, y: by, w: bucketW, h: maxBucketH });
    }

    const cx = startX + 4 * (bucketW + gap);
    const cy = topSafe + headerReserve + 4 * stepDrop;
    this.communityRect = { x: cx, y: cy, w: commW, h: maxBucketH };

    // Position pour valve cleanly above left-side of Bucket 0
    const b0 = this.bucketRects[0];
    const valveScale = isShort ? 0.22 : Math.min(0.32, bucketW / 360);
    this.valveSprite
      .setPosition(b0.x + b0.w * 0.28, Math.max(topSafe + 12, b0.y - (isShort ? 20 : 30)))
      .setScale(valveScale);

    this.valveHintText
      .setPosition(b0.x + b0.w * 0.28, this.valveSprite.y - (isShort ? 16 : 26))
      .setFontSize(isShort ? '10px' : '11px')
      .setVisible(!this.demoMode && !isShort);

    // Position community emblem inside upper center of community tank
    const iconScale = Math.min(0.28, (commW * 0.56) / 256);
    this.communityIcon
      .setPosition(
        this.communityRect.x + this.communityRect.w * 0.5,
        this.communityRect.y + this.communityRect.h * 0.36
      )
      .setScale(iconScale);

    // Position bucket texts cleanly above rims
    const headerFont = isShort ? '15px' : isNarrow ? '16px' : '20px';
    const rangeFont = isShort ? '9px' : '11px';
    const footerFont = isShort ? '10px' : '12px';

    for (let i = 0; i < 4; i++) {
      const r = this.bucketRects[i];
      const cxMid = r.x + r.w * 0.5;
      const headerY = r.y - (isShort ? 14 : 19);
      const rangeY = r.y - 3;

      this.bucketHeaderTexts[i]
        .setFontSize(headerFont)
        .setPosition(i === 0 ? r.x + r.w - 4 : cxMid, headerY)
        .setOrigin(i === 0 ? 1 : 0.5, 1);

      this.bucketRangeTexts[i]
        .setFontSize(rangeFont)
        .setPosition(i === 0 ? r.x + r.w - 4 : cxMid, rangeY)
        .setOrigin(i === 0 ? 1 : 0.5, 1);

      this.bucketFooterTexts[i]
        .setFontSize(footerFont)
        .setPosition(cxMid, r.y + r.h + (isShort ? 3 : 6));
    }

    this.communityTitleText
      .setFontSize(isShort ? '10px' : '13px')
      .setPosition(this.communityRect.x + this.communityRect.w * 0.5, this.communityRect.y - 4);

    this.communityValueText
      .setFontSize(isShort ? '10px' : '11px')
      .setPosition(
        this.communityRect.x + this.communityRect.w * 0.5,
        this.communityRect.y + this.communityRect.h + (isShort ? 3 : 6)
      );

    this.grantBadgeText.setPosition(b0.x + b0.w * 0.5, b0.y + b0.h - 16);
  }

  public setDemoMode(demo: boolean): void {
    this.demoMode = demo;
    if (this.valveHintText) {
      this.valveHintText.setVisible(!demo && this.scale.height > 460);
    }
  }

  public setTargetState(income: number, safetyGrant: boolean, pouring: boolean): void {
    this.targetIncome = Math.max(0, Math.min(MAX_INCOME, income));
    this.safetyGrantActive = safetyGrant;
    this.isPouring = pouring;
  }

  public snapVisualIncome(income: number): void {
    this.targetIncome = Math.max(0, Math.min(MAX_INCOME, income));
    this.visualIncome = this.targetIncome;
    const calc = calculateProgressiveTax(this.visualIncome, this.safetyGrantActive);
    this.prevFullCount = calc.brackets.filter((b) => b.isFull).length;
  }

  public triggerSuccessFlash(): void {
    this.greenFlashAlpha = 1.0;
    // Burst celebratory emerald sparkles from all buckets
    for (let i = 0; i < this.bucketRects.length; i++) {
      const r = this.bucketRects[i];
      for (let k = 0; k < 10; k++) {
        this.sparkles.push({
          x: r.x + Math.random() * r.w,
          y: r.y + Math.random() * r.h * 0.6,
          vx: (Math.random() - 0.5) * 110,
          vy: -40 - Math.random() * 110,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.5,
          color: k % 2 === 0 ? 0x34d399 : 0x67e8f9,
          size: 2.5 + Math.random() * 3,
        });
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSim(dt);
  }

  public stepSim(dt: number): void {
    this.simTime += dt;

    if (this.demoMode) {
      // Gentle animated title background cycle ($10k -> $165k -> $10k)
      const wave = 0.5 - 0.5 * Math.cos(this.simTime * 0.42);
      this.visualIncome = 8_000 + wave * 160_000;
    } else {
      // Smoothly lerp visual income toward target
      const diff = this.targetIncome - this.visualIncome;
      if (Math.abs(diff) < 40) {
        this.visualIncome = this.targetIncome;
      } else {
        this.visualIncome += diff * Math.min(1, dt * 11);
      }
    }

    if (this.greenFlashAlpha > 0) {
      this.greenFlashAlpha = Math.max(0, this.greenFlashAlpha - dt * 1.35);
    }

    const calc = calculateProgressiveTax(this.visualIncome, this.safetyGrantActive);

    // Detect newly filled bucket for audio splash/bubble
    if (!this.demoMode) {
      const fullCount = calc.brackets.filter((b) => b.isFull).length;
      if (fullCount > this.prevFullCount) {
        this.callbacks.onTierOverflow(fullCount);
        // Spawn splash droplets at the newly overflowing bucket
        const targetIdx = Math.min(3, fullCount);
        const r = this.bucketRects[targetIdx];
        if (r) {
          for (let k = 0; k < 8; k++) {
            this.sparkles.push({
              x: r.x + r.w * 0.25,
              y: r.y + r.h * 0.4,
              vx: (Math.random() - 0.3) * 70,
              vy: -30 - Math.random() * 60,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.3,
              color: TAX_BRACKETS[targetIdx].glowInt,
              size: 2.2 + Math.random() * 2,
            });
          }
        }
      }
      this.prevFullCount = fullCount;
    }

    // Update bubbles
    for (const b of this.bubbles) {
      b.ny += b.speed * dt;
      if (b.ny > 0.96) {
        b.ny = 0.04;
        b.nx = 0.12 + Math.random() * 0.76;
      }
    }

    // Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 150 * dt;
      if (sp.life >= sp.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }

    this.drawApparatus(calc);
  }

  private drawApparatus(calc: TaxCalculation): void {
    if (!this.pipesGfx || this.bucketRects.length < 4) return;

    this.pipesGfx.clear();
    this.liquidGfx.clear();
    this.glassGfx.clear();
    this.fxGfx.clear();

    // 1. Draw connecting overflow spouts between buckets & into community reservoir
    for (let i = 0; i < 4; i++) {
      const src = this.bucketRects[i];
      const dst = i < 3 ? this.bucketRects[i + 1] : this.communityRect;
      const spoutY = src.y + 14;
      const startX = src.x + src.w;
      const endX = dst.x + dst.w * 0.22;

      // Glass pipe housing
      this.pipesGfx.lineStyle(10, 0x1e3a5f, 0.7);
      this.pipesGfx.beginPath();
      this.pipesGfx.moveTo(startX - 2, spoutY);
      this.pipesGfx.lineTo(endX, spoutY);
      this.pipesGfx.lineTo(endX, dst.y + 12);
      this.pipesGfx.strokePath();

      this.pipesGfx.lineStyle(2, 0x67e8f9, 0.35);
      this.pipesGfx.beginPath();
      this.pipesGfx.moveTo(startX - 2, spoutY - 4);
      this.pipesGfx.lineTo(endX + 4, spoutY - 4);
      this.pipesGfx.strokePath();

      // Active liquid overflow stream
      const isSpilling =
        i < 3
          ? calc.brackets[i].isFull && calc.brackets[i + 1].dollarsInBucket > 0
          : calc.brackets[3].isFull && calc.overflowIncome > 0;

      if (isSpilling) {
        const streamColor = i < 3 ? TAX_BRACKETS[i].colorInt : 0x34d399;
        const dstFill =
          i < 3
            ? calc.brackets[i + 1].fillRatio
            : Math.min(1, calc.overflowIncome / (MAX_INCOME - TOP_BRACKET_CAP));
        const surfaceY = dst.y + dst.h - Math.max(4, dst.h * dstFill);

        // Glowing flow inside pipe + vertical waterfall into next cylinder
        this.liquidGfx.lineStyle(5, streamColor, 0.9);
        this.liquidGfx.beginPath();
        this.liquidGfx.moveTo(startX - 2, spoutY);
        this.liquidGfx.lineTo(endX, spoutY);
        this.liquidGfx.lineTo(endX, surfaceY);
        this.liquidGfx.strokePath();

        // Animated flow pulse dashes
        const pulse = (this.simTime * 80) % 18;
        this.fxGfx.fillStyle(0xffffff, 0.65);
        for (let py = spoutY + pulse; py < surfaceY - 4; py += 18) {
          this.fxGfx.fillCircle(endX, py, 2.2);
        }
      }
    }

    // 2. Draw pouring stream from main valve into Bucket 0
    const b0 = this.bucketRects[0];
    const valveTipX = this.valveSprite.x;
    const valveTipY = this.valveSprite.y + this.valveSprite.displayHeight * 0.44;
    const b0SurfaceY = b0.y + b0.h - Math.max(4, b0.h * calc.brackets[0].fillRatio);

    if (this.isPouring || this.demoMode) {
      const streamW = this.isPouring ? 7 : 4;
      this.liquidGfx.lineStyle(streamW, 0x22d3ee, 0.88);
      this.liquidGfx.beginPath();
      this.liquidGfx.moveTo(valveTipX, valveTipY);
      this.liquidGfx.lineTo(valveTipX, b0SurfaceY);
      this.liquidGfx.strokePath();

      this.fxGfx.lineStyle(2, 0xe0f2fe, 0.7);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(valveTipX - 1, valveTipY);
      this.fxGfx.lineTo(valveTipX - 1, b0SurfaceY);
      this.fxGfx.strokePath();
    }

    // Subtle interactive pulse ring on valve when waiting for player
    if (!this.demoMode && !this.isPouring && this.visualIncome < 500) {
      const pulseR = 26 + Math.sin(this.simTime * 4) * 5;
      this.fxGfx.lineStyle(2, 0x22d3ee, 0.45 + 0.25 * Math.sin(this.simTime * 4));
      this.fxGfx.strokeCircle(this.valveSprite.x, this.valveSprite.y, pulseR);
    }

    // 3. Draw 4 Progressive Tax Bracket Glass Cylinders
    for (let i = 0; i < 4; i++) {
      const r = this.bucketRects[i];
      const bf = calc.brackets[i];
      this.drawCylinder(
        r,
        bf.fillRatio,
        bf.config.colorInt,
        bf.config.glowInt,
        bf.config.rate,
        i,
        bf.isActive
      );

      // Update live bucket footer labels
      const dollarsText = formatCurrency(bf.dollarsInBucket);
      const taxText = `Tax: ${formatCurrency(bf.taxInBucket)}`;
      this.bucketFooterTexts[i].setText(`${dollarsText}\n${taxText}`);
    }

    // 4. Draw Community Services Reservoir (Overflow > $150k)
    const overflowCap = MAX_INCOME - TOP_BRACKET_CAP;
    const commFill = Math.min(1, calc.overflowIncome / overflowCap);
    this.drawCylinder(
      this.communityRect,
      commFill,
      0x10b981,
      0x6ee7b7,
      0,
      4,
      calc.overflowIncome > 0
    );
    this.communityValueText.setText(`Overflow\n${formatCurrency(calc.overflowIncome)}`);

    // Safety grant badge visibility on Tier 1
    const showGrant = this.safetyGrantActive && calc.safetyGrantCredit > 0;
    this.grantBadgeText
      .setVisible(showGrant)
      .setText(`GRANT -${formatCurrency(calc.safetyGrantCredit)}`);

    // 5. Draw celebratory sparkles
    for (const sp of this.sparkles) {
      const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
      this.fxGfx.fillStyle(sp.color, alpha);
      this.fxGfx.fillCircle(sp.x, sp.y, sp.size);
    }
  }

  private drawCylinder(
    r: BucketRect,
    fillRatio: number,
    colorInt: number,
    glowInt: number,
    taxRate: number,
    bucketIdx: number,
    isActive: boolean
  ): void {
    const pad = 4;
    const innerX = r.x + pad;
    const innerW = r.w - pad * 2;
    const innerH = r.h - pad * 2;
    const innerBottom = r.y + r.h - pad;

    // Dark translucent glass backing
    this.pipesGfx.fillStyle(0x091526, 0.72);
    this.pipesGfx.fillRoundedRect(r.x, r.y, r.w, r.h, 10);

    // Liquid column
    if (fillRatio > 0.002) {
      const clamped = Math.min(1, fillRatio);
      const liqH = Math.max(4, innerH * clamped);
      const liqTop = innerBottom - liqH;

      // Main glowing water body (Take-Home portion + full liquid body)
      const bodyColor = this.greenFlashAlpha > 0.1 ? 0x34d399 : colorInt;
      this.liquidGfx.fillStyle(bodyColor, 0.68);
      this.liquidGfx.fillRoundedRect(innerX, liqTop, innerW, liqH, {
        tl: 3,
        tr: 3,
        bl: 7,
        br: 7,
      });

      // Distinct Tax Slice band at top of liquid column (shows exact % taxed in THIS tier!)
      if (taxRate > 0 && liqH > 10) {
        const taxH = Math.max(4, liqH * taxRate);
        this.liquidGfx.fillStyle(0x091322, 0.44);
        this.liquidGfx.fillRect(innerX, liqTop, innerW, taxH);

        // Crisp separator line between Tax slice and Take-Home water below
        this.liquidGfx.lineStyle(1.5, glowInt, 0.85);
        this.liquidGfx.beginPath();
        this.liquidGfx.moveTo(innerX, liqTop + taxH);
        this.liquidGfx.lineTo(innerX + innerW, liqTop + taxH);
        this.liquidGfx.strokePath();
      }

      // Animated wavy meniscus top surface
      this.liquidGfx.lineStyle(2.5, glowInt, 0.95);
      this.liquidGfx.beginPath();
      const segs = 12;
      for (let s = 0; s <= segs; s++) {
        const px = innerX + (innerW * s) / segs;
        const amp = this.isPouring || this.demoMode ? 2.6 : 1.3;
        const py = liqTop + Math.sin(this.simTime * 5.2 + s * 0.8 + bucketIdx * 1.4) * amp;
        if (s === 0) this.liquidGfx.moveTo(px, py);
        else this.liquidGfx.lineTo(px, py);
      }
      this.liquidGfx.strokePath();

      // Rising bubbles inside liquid
      for (const b of this.bubbles) {
        if (b.bucketIdx !== bucketIdx) continue;
        const bx = innerX + b.nx * innerW;
        const by = innerBottom - b.ny * liqH;
        if (by > liqTop + 4) {
          this.liquidGfx.fillStyle(0xffffff, b.alpha);
          this.liquidGfx.fillCircle(bx, by, b.radius);
        }
      }
    }

    // Measurement graduation ticks on right inside wall
    this.glassGfx.lineStyle(1, 0x94a3b8, 0.35);
    for (let t = 1; t <= 3; t++) {
      const ty = r.y + (r.h * t) / 4;
      this.glassGfx.beginPath();
      this.glassGfx.moveTo(r.x + r.w - 10, ty);
      this.glassGfx.lineTo(r.x + r.w - 3, ty);
      this.glassGfx.strokePath();
    }

    // Specular vertical glass highlight on left edge
    this.glassGfx.fillStyle(0xffffff, 0.14);
    this.glassGfx.fillRoundedRect(r.x + 6, r.y + 8, 5, r.h - 16, 3);

    // Outer glass cylinder rim & glow
    const borderColor =
      this.greenFlashAlpha > 0.05
        ? 0x34d399
        : isActive
          ? glowInt
          : 0x334155;
    const borderAlpha = this.greenFlashAlpha > 0.05 ? 1 : isActive ? 0.9 : 0.65;
    const borderWidth = this.greenFlashAlpha > 0.05 ? 3.5 : isActive ? 2.4 : 1.8;

    this.glassGfx.lineStyle(borderWidth, borderColor, borderAlpha);
    this.glassGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 10);

    // Bright green success overlay glow
    if (this.greenFlashAlpha > 0.02) {
      this.fxGfx.fillStyle(0x34d399, this.greenFlashAlpha * 0.32);
      this.fxGfx.fillRoundedRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    }
  }
}

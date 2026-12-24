import Phaser from 'phaser';
import { CRITICAL_THRESHOLD } from '../sim';
import { BoatState, FactoryState, SimState } from '../types';

interface BoatVisual {
  id: string;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  ecoBadge: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Arc;
  angle: number;
  phase: number;
  orbitRx: number;
  orbitRy: number;
  speed: number;
  wakeTimer: number;
  baseScaleMult: number;
}

interface FactoryVisual {
  id: string;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  warnRing: Phaser.GameObjects.Arc;
  smokeTimer: number;
  isCleanTexture: boolean;
}

interface FishSchoolVisual {
  sprite: Phaser.GameObjects.Image;
  homeNormX: number;
  homeNormY: number;
  phase: number;
  speed: number;
  rx: number;
  ry: number;
}

interface SmokePuff {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface WakeRing {
  gfx: Phaser.GameObjects.Arc;
  life: number;
  maxLife: number;
}

const BG_W = 2048;
const BG_H = 1024;

export class BayScene extends Phaser.Scene {
  private simState!: SimState;
  private onSelectEntity!: (id: string) => void;
  private onReady?: () => void;

  private bg!: Phaser.GameObjects.Image;
  private murkyOverlay!: Phaser.GameObjects.Rectangle;
  private heatOverlay!: Phaser.GameObjects.Rectangle;
  private smogLayer: Phaser.GameObjects.Arc[] = [];
  private bayWarnRing!: Phaser.GameObjects.Arc;

  private fishVisuals: FishSchoolVisual[] = [];
  private boatVisuals: BoatVisual[] = [];
  private factoryVisuals: FactoryVisual[] = [];
  private smokePuffs: SmokePuff[] = [];
  private wakeRings: WakeRing[] = [];

  private bgScale = 1;
  private bgOffsetX = 0;
  private bgOffsetY = 0;
  private simClock = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('BayScene');
  }

  init(data: {
    simState: SimState;
    onSelectEntity: (id: string) => void;
    onReady?: () => void;
  }): void {
    this.simState = data.simState;
    this.onSelectEntity = data.onSelectEntity;
    this.onReady = data.onReady;
    this.smogLayer = [];
    this.fishVisuals = [];
    this.boatVisuals = [];
    this.factoryVisuals = [];
    this.smokePuffs = [];
    this.wakeRings = [];
    this.simClock = 0;
  }

  preload(): void {
    this.load.image('coastal_bay', 'assets/backgrounds/coastal_bay.png');
    this.load.image('boat_base', 'assets/sprites/boat_base.png');
    this.load.image('boat_coral', 'assets/sprites/boat_coral.png');
    this.load.image('boat_gold', 'assets/sprites/boat_gold.png');
    this.load.image('boat_teal', 'assets/sprites/boat_teal.png');
    this.load.image('boat_emerald', 'assets/sprites/boat_emerald.png');
    this.load.image('factory_base', 'assets/sprites/factory_base.png');
    this.load.image('factory_clean', 'assets/sprites/factory_clean.png');
    this.load.image('fish_school', 'assets/sprites/fish_school.png');
  }

  create(): void {
    // 1. Background coastal bay diorama
    this.bg = this.add.image(0, 0, 'coastal_bay').setOrigin(0, 0).setDepth(0);

    // 2. Dynamic murky water overlay (tints bay when fish stock drops)
    this.murkyOverlay = this.add
      .rectangle(0, 0, 100, 100, 0x4f471d, 0)
      .setOrigin(0, 0)
      .setDepth(2);

    // 3. Underwater fish schools (10 schools across the bay)
    const fishAnchors = [
      { x: 0.16, y: 0.30, rx: 0.04, ry: 0.03, spd: 0.52 },
      { x: 0.28, y: 0.42, rx: 0.05, ry: 0.035, spd: 0.45 },
      { x: 0.18, y: 0.56, rx: 0.045, ry: 0.03, spd: 0.58 },
      { x: 0.36, y: 0.62, rx: 0.05, ry: 0.03, spd: 0.48 },
      { x: 0.52, y: 0.50, rx: 0.045, ry: 0.03, spd: 0.55 },
      { x: 0.44, y: 0.33, rx: 0.04, ry: 0.028, spd: 0.50 },
      { x: 0.26, y: 0.76, rx: 0.05, ry: 0.025, spd: 0.44 },
      { x: 0.50, y: 0.74, rx: 0.04, ry: 0.025, spd: 0.53 },
      { x: 0.12, y: 0.44, rx: 0.035, ry: 0.03, spd: 0.47 },
      { x: 0.61, y: 0.44, rx: 0.035, ry: 0.025, spd: 0.51 },
    ];
    fishAnchors.forEach((a, idx) => {
      const sp = this.add
        .image(0, 0, 'fish_school')
        .setDepth(3)
        .setAlpha(0.75)
        .setTint(0xc8f7ff);
      this.fishVisuals.push({
        sprite: sp,
        homeNormX: a.x,
        homeNormY: a.y,
        phase: idx * 0.85,
        speed: a.spd,
        rx: a.rx,
        ry: a.ry,
      });
    });

    // 4. Bay ecological warning ring (pulses when fish stock <= 25%)
    this.bayWarnRing = this.add
      .circle(0, 0, 120, 0xff4d4d, 0)
      .setStrokeStyle(4, 0xff595e, 0.85)
      .setDepth(4)
      .setVisible(false);

    // 5. Five distinct fishing boats
    this.simState.boats.forEach((boat, idx) => {
      const ring = this.add
        .circle(0, 0, 34, 0xffffff, 0)
        .setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(boat.colorHex).color, 0.85)
        .setDepth(6)
        .setVisible(false);

      const sprite = this.add
        .image(0, 0, boat.textureKey)
        .setDepth(7)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => {
        this.onSelectEntity(boat.id);
      });

      const label = this.add
        .text(0, 0, boat.name, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '12px',
          color: '#f8f4e8',
          backgroundColor: 'rgba(10, 26, 41, 0.72)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(9);

      const ecoBadge = this.add
        .text(0, 0, 'ECO', {
          fontFamily: 'LilitaOne, sans-serif',
          fontSize: '11px',
          color: '#072212',
          backgroundColor: '#56d884',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 1)
        .setDepth(9)
        .setVisible(boat.hasEcoNets);

      // boat_gold.png has 512x128 canvas with body height 118 vs base 97 -> 0.822 scale match
      const baseScaleMult = boat.textureKey === 'boat_gold' ? 97 / 118 : 1.0;

      this.boatVisuals.push({
        id: boat.id,
        sprite,
        label,
        ecoBadge,
        ring,
        angle: idx * 1.1,
        phase: idx * 1.35,
        orbitRx: 0.042 + (idx % 3) * 0.014,
        orbitRy: 0.035 + (idx % 2) * 0.015,
        speed: 0.36 + (idx % 3) * 0.08,
        wakeTimer: idx * 0.12,
        baseScaleMult,
      });
    });

    // 6. Four shoreline factories
    this.simState.factories.forEach((fac) => {
      const warnRing = this.add
        .circle(0, 0, 48, 0xff595e, 0)
        .setStrokeStyle(3, 0xff595e, 0.9)
        .setDepth(7)
        .setVisible(false);

      const sprite = this.add
        .image(0, 0, fac.hasScrubbers ? 'factory_clean' : 'factory_base')
        .setDepth(8)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => {
        this.onSelectEntity(fac.id);
      });

      const label = this.add
        .text(0, 0, fac.name, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '12px',
          color: '#ffd166',
          backgroundColor: 'rgba(10, 26, 41, 0.78)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(10);

      this.factoryVisuals.push({
        id: fac.id,
        sprite,
        label,
        warnRing,
        smokeTimer: Math.random() * 0.35,
        isCleanTexture: fac.hasScrubbers,
      });
    });

    // 7. Ambient smog cloud puffs drifting across the upper bay/town
    for (let i = 0; i < 14; i++) {
      const cloud = this.add
        .circle(0, 0, 70 + (i % 4) * 32, 0x3b4045, 0)
        .setDepth(14);
      cloud.setData('nx', 0.1 + ((i * 0.09) % 0.85));
      cloud.setData('ny', 0.12 + ((i * 0.13) % 0.72));
      cloud.setData('spd', 0.008 + (i % 3) * 0.004);
      this.smogLayer.push(cloud);
    }

    // 8. Heatwave shimmer overlay
    this.heatOverlay = this.add
      .rectangle(0, 0, 100, 100, 0xff7b25, 0)
      .setOrigin(0, 0)
      .setDepth(15);

    // Initial responsive layout
    this.layoutWorld(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutWorld(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.syncVisualsFromState();
    if (this.onReady) this.onReady();
  }

  private normToWorld(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.bgOffsetX + nx * BG_W * this.bgScale,
      y: this.bgOffsetY + ny * BG_H * this.bgScale,
    };
  }

  private layoutWorld(w: number, h: number): void {
    // Cover-fit 2048x1024 coastal bay diorama cleanly across any aspect ratio
    const scaleX = w / BG_W;
    const scaleY = h / BG_H;
    this.bgScale = Math.max(scaleX, scaleY);

    // Slightly favor showing the right-side town/factories on narrow screens
    const renderedW = BG_W * this.bgScale;
    const renderedH = BG_H * this.bgScale;
    this.bgOffsetX = (w - renderedW) * 0.62;
    this.bgOffsetY = (h - renderedH) * 0.5;

    this.bg.setPosition(this.bgOffsetX, this.bgOffsetY).setScale(this.bgScale);

    this.murkyOverlay.setPosition(0, 0).setSize(w, h);
    this.heatOverlay.setPosition(0, 0).setSize(w, h);

    const bayCenter = this.normToWorld(0.36, 0.54);
    this.bayWarnRing.setPosition(bayCenter.x, bayCenter.y);

    // Scale boats & factories proportionally to diorama scale
    const boatBaseScale = 0.40 * this.bgScale;
    this.boatVisuals.forEach((bv) => {
      bv.sprite.setScale(boatBaseScale * bv.baseScaleMult);
    });

    const facBaseScale = 0.44 * this.bgScale;
    this.factoryVisuals.forEach((fv, idx) => {
      const fac = this.simState.factories[idx];
      const pos = this.normToWorld(fac.normX, fac.normY);
      fv.sprite.setPosition(pos.x, pos.y);
      // factory_clean.png is 512x512 with body height 255 vs factory_base 241
      const cleanMult = fv.isCleanTexture ? 241 / 255 : 1.0;
      fv.sprite.setScale(facBaseScale * cleanMult);
      fv.label.setPosition(pos.x, pos.y + 44 * this.bgScale);
      fv.warnRing.setPosition(pos.x, pos.y).setRadius(52 * this.bgScale);
    });

    const fishScale = 0.24 * this.bgScale;
    this.fishVisuals.forEach((fv) => {
      fv.sprite.setScale(fishScale);
    });
  }

  public syncVisualsFromState(): void {
    if (!this.bg) return;

    const facBaseScale = 0.44 * this.bgScale;
    this.factoryVisuals.forEach((fv, idx) => {
      const fac = this.simState.factories[idx];
      if (!fac) return;
      if (fac.hasScrubbers && !fv.isCleanTexture) {
        fv.isCleanTexture = true;
        fv.sprite.setTexture('factory_clean');
        fv.sprite.setScale(facBaseScale * (241 / 255));
      } else if (!fac.hasScrubbers && fv.isCleanTexture) {
        fv.isCleanTexture = false;
        fv.sprite.setTexture('factory_base');
        fv.sprite.setScale(facBaseScale);
      }
      const isSelected = this.simState.selectedEntityId === fac.id;
      const isCriticalAir = this.simState.airQuality <= CRITICAL_THRESHOLD;
      fv.warnRing.setVisible(isSelected || isCriticalAir);
      fv.warnRing.setStrokeStyle(
        3,
        isSelected ? 0xf4b942 : 0xff595e,
        isSelected ? 0.95 : 0.85
      );
    });

    this.boatVisuals.forEach((bv, idx) => {
      const boat = this.simState.boats[idx];
      if (!boat) return;
      bv.ecoBadge.setVisible(boat.hasEcoNets);
      const isSelected = this.simState.selectedEntityId === boat.id;
      bv.ring.setVisible(isSelected);
    });

    // Update murky water tint based on fish stock
    const fishDeficit = Math.max(0, (78 - this.simState.fishStock) / 78);
    this.murkyOverlay.setAlpha(fishDeficit * 0.42);

    // Update fish school visibility based on fishStock
    const visibleSchools = Math.ceil((this.simState.fishStock / 100) * this.fishVisuals.length);
    this.fishVisuals.forEach((fv, idx) => {
      const active = idx < visibleSchools && this.simState.fishStock > 2;
      fv.sprite.setVisible(active);
      fv.sprite.setAlpha(active ? 0.45 + 0.35 * (this.simState.fishStock / 100) : 0);
    });

    this.bayWarnRing.setVisible(this.simState.fishStock <= CRITICAL_THRESHOLD);
  }

  public spawnPopup(targetId: string, text: string, color = '#ffd166'): void {
    let x = this.scale.width * 0.5;
    let y = this.scale.height * 0.45;

    const bv = this.boatVisuals.find((b) => b.id === targetId);
    if (bv) {
      x = bv.sprite.x;
      y = bv.sprite.y - 24;
    } else {
      const fv = this.factoryVisuals.find((f) => f.id === targetId);
      if (fv) {
        x = fv.sprite.x;
        y = fv.sprite.y - 36;
      }
    }

    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '18px',
        color,
        stroke: '#0a1c2b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: txt,
      y: y - 46,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  public flashTurnFeedback(): void {
    this.simState.boats.forEach((b) => {
      this.spawnPopup(b.id, `+$${b.privateProfit}`, '#80ed99');
    });
    this.simState.factories.forEach((f) => {
      this.spawnPopup(f.id, `+$${f.privateProfit}`, '#ffd166');
    });
  }

  public stepSimulation(dtSec: number): void {
    this.simClock += dtSec;

    // 1. Animate fish schools
    this.fishVisuals.forEach((fv) => {
      if (!fv.sprite.visible) return;
      const t = this.simClock * fv.speed + fv.phase;
      const nx = fv.homeNormX + Math.cos(t) * fv.rx;
      const ny = fv.homeNormY + Math.sin(t * 1.15) * fv.ry;
      const dx = -Math.sin(t) * fv.rx;
      const dy = Math.cos(t * 1.15) * fv.ry * 1.15;
      const pos = this.normToWorld(nx, ny);
      fv.sprite.setPosition(pos.x, pos.y);
      fv.sprite.setRotation(Math.atan2(dy, dx));
    });

    // 2. Animate 5 fishing boats (smooth patrol + gentle bobbing + wake rings)
    this.boatVisuals.forEach((bv, idx) => {
      const boat: BoatState | undefined = this.simState.boats[idx];
      if (!boat) return;

      const t = this.simClock * bv.speed + bv.phase;
      const nx = boat.homeNormX + Math.cos(t) * bv.orbitRx;
      const ny = boat.homeNormY + Math.sin(t * 0.85) * bv.orbitRy;
      const dx = -Math.sin(t) * bv.orbitRx;
      const dy = Math.cos(t * 0.85) * bv.orbitRy * 0.85;

      const pos = this.normToWorld(nx, ny);
      const bobY = Math.sin(this.simClock * 3.1 + idx) * 2.2;
      bv.sprite.setPosition(pos.x, pos.y + bobY);
      bv.angle = Math.atan2(dy, dx);
      bv.sprite.setRotation(bv.angle);

      bv.ring.setPosition(pos.x, pos.y + bobY);
      bv.label.setPosition(pos.x, pos.y + 24 * this.bgScale);
      bv.ecoBadge.setPosition(pos.x, pos.y - 22 * this.bgScale);

      // Subtle boat wake ripples
      bv.wakeTimer -= dtSec;
      if (bv.wakeTimer <= 0 && this.wakeRings.length < 36) {
        bv.wakeTimer = 0.42;
        const sternX = pos.x - Math.cos(bv.angle) * 24 * this.bgScale;
        const sternY = pos.y - Math.sin(bv.angle) * 24 * this.bgScale;
        const wake = this.add
          .circle(sternX, sternY, 5 * this.bgScale, 0xffffff, 0)
          .setStrokeStyle(1.6, 0xdff8ff, 0.55)
          .setDepth(5);
        this.wakeRings.push({ gfx: wake, life: 0, maxLife: 1.1 });
      }
    });

    // Update wake rings
    for (let i = this.wakeRings.length - 1; i >= 0; i--) {
      const w = this.wakeRings[i];
      w.life += dtSec;
      const p = w.life / w.maxLife;
      if (p >= 1) {
        w.gfx.destroy();
        this.wakeRings.splice(i, 1);
      } else {
        w.gfx.setScale(1 + p * 2.3);
        w.gfx.setAlpha((1 - p) * 0.55);
      }
    }

    // 3. Factory smoke plumes (scale density & darkness by emissions)
    this.factoryVisuals.forEach((fv, idx) => {
      const fac: FactoryState | undefined = this.simState.factories[idx];
      if (!fac) return;

      const emitRatio = Math.max(0.25, Math.min(1.4, fac.actualEmission / 5.5));
      fv.smokeTimer -= dtSec * emitRatio;
      if (fv.smokeTimer <= 0 && this.smokePuffs.length < 65) {
        fv.smokeTimer = fac.hasScrubbers ? 0.55 : 0.24;
        const pos = this.normToWorld(fac.normX, fac.normY);
        const stackOffsetX = (Math.random() > 0.5 ? 14 : 26) * this.bgScale;
        const stackOffsetY = -22 * this.bgScale;

        const puffColor = fac.hasScrubbers
          ? 0xdce8ee
          : this.simState.airQuality < 45
            ? 0x2d3033
            : 0x54595e;
        const puffAlpha = fac.hasScrubbers ? 0.35 : 0.62;
        const puff = this.add
          .circle(pos.x + stackOffsetX, pos.y + stackOffsetY, 10 * this.bgScale, puffColor, puffAlpha)
          .setDepth(12);

        this.smokePuffs.push({
          gfx: puff,
          vx: (-18 - Math.random() * 16) * this.bgScale,
          vy: (-14 - Math.random() * 14) * this.bgScale,
          life: 0,
          maxLife: 2.2 + Math.random() * 0.8,
          startScale: 0.7,
          endScale: fac.hasScrubbers ? 1.8 : 3.2,
        });
      }

      if (fv.warnRing.visible) {
        const pulse = 0.55 + 0.45 * Math.sin(this.simClock * 5.2);
        fv.warnRing.setAlpha(pulse);
      }
    });

    // Update smoke puffs
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.life += dtSec;
      const p = s.life / s.maxLife;
      if (p >= 1) {
        s.gfx.destroy();
        this.smokePuffs.splice(i, 1);
      } else {
        s.gfx.x += s.vx * dtSec;
        s.gfx.y += s.vy * dtSec;
        s.gfx.setScale(s.startScale + (s.endScale - s.startScale) * p);
        s.gfx.setAlpha((1 - p) * 0.55);
      }
    }

    // 4. Ambient smog haze drifting over bay when airQuality < 75%
    const smogSeverity = Math.max(0, (76 - this.simState.airQuality) / 76);
    this.smogLayer.forEach((cloud) => {
      let nx = (cloud.getData('nx') as number) - (cloud.getData('spd') as number) * dtSec;
      if (nx < -0.1) nx = 1.1;
      cloud.setData('nx', nx);
      const ny = cloud.getData('ny') as number;
      const pos = this.normToWorld(nx, ny);
      cloud.setPosition(pos.x, pos.y);
      cloud.setAlpha(smogSeverity * 0.28);
    });

    // 5. Heatwave shimmer & bay warning ring pulse
    if (this.simState.heatwaveTurnsLeft > 0) {
      const shimmer = 0.12 + 0.06 * Math.sin(this.simClock * 3.5);
      this.heatOverlay.setAlpha(shimmer);
    } else {
      this.heatOverlay.setAlpha(0);
    }

    if (this.bayWarnRing.visible) {
      const pulse = 0.4 + 0.55 * Math.abs(Math.sin(this.simClock * 4.2));
      this.bayWarnRing.setAlpha(pulse);
      this.bayWarnRing.setScale(0.95 + 0.1 * Math.sin(this.simClock * 4.2));
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSimulation(dtSec);
  }
}

import Phaser from 'phaser';
import type { BasinSimulation } from '../simulation';
import type { NationId } from '../types';

interface Vec2 {
  x: number;
  y: number;
}

interface FlowParticle {
  t: number; // 0..1 along path
  branch: number; // 0..3 delta branch index
  speed: number;
  offset: number;
  size: number;
}

interface FishParticle {
  t: number; // 1..0 upstream
  branch: number;
  speed: number;
  wobblePhase: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

// Normalized (0..1) river centerline matching assets/backgrounds/watershed_map.png
const MAIN_RIVER_NORM: Vec2[] = [
  { x: 0.01, y: 0.21 },
  { x: 0.08, y: 0.24 },
  { x: 0.13, y: 0.27 },
  { x: 0.16, y: 0.37 },
  { x: 0.22, y: 0.37 },
  { x: 0.26, y: 0.36 }, // Vardania Dam
  { x: 0.31, y: 0.43 },
  { x: 0.35, y: 0.54 },
  { x: 0.40, y: 0.59 },
  { x: 0.44, y: 0.52 },
  { x: 0.47, y: 0.42 }, // Kaelor Barrage
  { x: 0.51, y: 0.43 },
  { x: 0.54, y: 0.51 },
  { x: 0.58, y: 0.53 },
  { x: 0.63, y: 0.47 },
  { x: 0.67, y: 0.48 },
  { x: 0.70, y: 0.51 }, // Delta apex
];

const DELTA_BRANCHES_NORM: Vec2[][] = [
  [
    { x: 0.70, y: 0.51 },
    { x: 0.75, y: 0.41 },
    { x: 0.80, y: 0.32 },
    { x: 0.86, y: 0.28 },
  ],
  [
    { x: 0.70, y: 0.51 },
    { x: 0.77, y: 0.46 },
    { x: 0.83, y: 0.42 },
    { x: 0.89, y: 0.43 },
  ],
  [
    { x: 0.70, y: 0.51 },
    { x: 0.78, y: 0.55 },
    { x: 0.84, y: 0.57 },
    { x: 0.89, y: 0.60 },
  ],
  [
    { x: 0.70, y: 0.51 },
    { x: 0.74, y: 0.61 },
    { x: 0.79, y: 0.68 },
    { x: 0.83, y: 0.74 },
  ],
];

function samplePolyline(pts: Vec2[], t: number): { x: number; y: number; angle: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const segCount = pts.length - 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

export class WatershedScene extends Phaser.Scene {
  private sim!: BasinSimulation;
  private onSelectNation?: (nation: NationId) => void;
  private onReady?: () => void;

  private mapSprite!: Phaser.GameObjects.Image;
  private damVardania!: Phaser.GameObjects.Image;
  private damKaelor!: Phaser.GameObjects.Image;
  private riceVillage!: Phaser.GameObjects.Image;
  private compassRose!: Phaser.GameObjects.Image;

  private borderGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private weatherGraphics!: Phaser.GameObjects.Graphics;

  private labelVardania!: Phaser.GameObjects.Text;
  private labelKaelor!: Phaser.GameObjects.Text;
  private labelSamarra!: Phaser.GameObjects.Text;

  private currentParticles: FlowParticle[] = [];
  private siltParticles: FlowParticle[] = [];
  private fishParticles: FishParticle[] = [];
  private rainDrops: RainDrop[] = [];

  private mapRect = { x: 0, y: 0, w: 1280, h: 720 };
  private elapsed = 0;

  constructor() {
    super({ key: 'WatershedScene' });
  }

  public bindContext(
    sim: BasinSimulation,
    onSelectNation: (nation: NationId) => void,
    onReady: () => void
  ): void {
    this.sim = sim;
    this.onSelectNation = onSelectNation;
    this.onReady = onReady;
  }

  preload(): void {
    this.load.image('watershed_map', 'assets/backgrounds/watershed_map.png');
    this.load.image('dam_vardania', 'assets/sprites/dam_vardania.png');
    this.load.image('dam_kaelor', 'assets/sprites/dam_kaelor.png');
    this.load.image('compass_rose', 'assets/sprites/compass_rose.png');
    this.load.image('rice_village', 'assets/sprites/rice_village.png');
  }

  create(): void {
    this.elapsed = 0;

    this.mapSprite = this.add.image(0, 0, 'watershed_map').setOrigin(0.5, 0.5).setDepth(0);
    this.borderGraphics = this.add.graphics().setDepth(2);
    this.fxGraphics = this.add.graphics().setDepth(4);

    // Interactive map structures
    this.damVardania = this.add
      .image(0, 0, 'dam_vardania')
      .setDepth(6)
      .setInteractive({ useHandCursor: true });
    this.damVardania.on('pointerdown', () => this.onSelectNation?.('vardania'));

    this.damKaelor = this.add
      .image(0, 0, 'dam_kaelor')
      .setDepth(6)
      .setInteractive({ useHandCursor: true });
    this.damKaelor.on('pointerdown', () => this.onSelectNation?.('kaelor'));

    this.riceVillage = this.add
      .image(0, 0, 'rice_village')
      .setDepth(5)
      .setAlpha(0.92)
      .setInteractive({ useHandCursor: true });
    this.riceVillage.on('pointerdown', () => this.onSelectNation?.('samarra'));

    this.compassRose = this.add.image(0, 0, 'compass_rose').setDepth(7).setAlpha(0.88);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Spectral, Georgia, serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4ead2',
      stroke: '#10201d',
      strokeThickness: 4,
      align: 'center',
    };

    this.labelVardania = this.add.text(0, 0, 'VARDANIA\nHIGHLANDS', labelStyle).setOrigin(0.5).setDepth(8);
    this.labelKaelor = this.add.text(0, 0, 'KAELOR\nVALLEY', labelStyle).setOrigin(0.5).setDepth(8);
    this.labelSamarra = this.add.text(0, 0, 'SAMARRA\nDELTA', labelStyle).setOrigin(0.5).setDepth(8);

    this.weatherGraphics = this.add.graphics().setDepth(9);

    this.initParticles();
    this.layoutMap(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutMap(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.onReady?.();
  }

  private initParticles(): void {
    this.currentParticles = [];
    for (let i = 0; i < 88; i++) {
      this.currentParticles.push({
        t: (i / 88) % 1,
        branch: i % 4,
        speed: 0.055 + (i % 7) * 0.008,
        offset: ((i % 5) - 2) * 2.2,
        size: 2.2 + (i % 3) * 0.8,
      });
    }

    this.siltParticles = [];
    for (let i = 0; i < 72; i++) {
      this.siltParticles.push({
        t: (0.28 + (i / 72) * 0.72) % 1,
        branch: i % 4,
        speed: 0.042 + (i % 5) * 0.007,
        offset: ((i % 7) - 3) * 2.8,
        size: 2.5 + (i % 3) * 1.1,
      });
    }

    this.fishParticles = [];
    for (let i = 0; i < 18; i++) {
      this.fishParticles.push({
        t: (i / 18) % 1,
        branch: i % 4,
        speed: 0.032 + (i % 4) * 0.006,
        wobblePhase: i * 1.3,
      });
    }

    this.rainDrops = [];
    for (let i = 0; i < 55; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        len: 10 + Math.random() * 14,
        speed: 0.45 + Math.random() * 0.35,
      });
    }
  }

  private mapToScreen(nx: number, ny: number): Vec2 {
    return {
      x: this.mapRect.x + nx * this.mapRect.w,
      y: this.mapRect.y + ny * this.mapRect.h,
    };
  }

  private layoutMap(viewW: number, viewH: number): void {
    if (!this.mapSprite) return;

    // Cover viewport while keeping the river band centered cleanly
    const texW = 2048;
    const texH = 1024;
    const scale = Math.max(viewW / texW, viewH / texH);
    const drawW = texW * scale;
    const drawH = texH * scale;

    this.mapSprite.setPosition(viewW * 0.5, viewH * 0.5);
    this.mapSprite.setDisplaySize(drawW, drawH);

    this.mapRect = {
      x: viewW * 0.5 - drawW * 0.5,
      y: viewH * 0.5 - drawH * 0.5,
      w: drawW,
      h: drawH,
    };

    const unitScale = Math.min(viewW, viewH) / 720;

    // Position Vardania Dam along upper gorge river at (0.26, 0.36)
    const vPos = this.mapToScreen(0.265, 0.365);
    this.damVardania.setPosition(vPos.x, vPos.y);
    this.damVardania.setScale(0.27 * Math.max(0.7, unitScale));
    this.damVardania.setRotation(0.32);

    // Position Kaelor Barrage along midstream S-bend crest at (0.48, 0.415)
    const kPos = this.mapToScreen(0.485, 0.415);
    this.damKaelor.setPosition(kPos.x, kPos.y);
    this.damKaelor.setScale(0.26 * Math.max(0.7, unitScale));
    this.damKaelor.setRotation(0.18);

    // Position Samarra delta rice settlement
    const rPos = this.mapToScreen(0.785, 0.50);
    this.riceVillage.setPosition(rPos.x, rPos.y);
    this.riceVillage.setScale(0.24 * Math.max(0.7, unitScale));

    // Compass rose in deep coastal sea (anchored inside visible viewport top-right)
    this.compassRose.setPosition(viewW - Math.max(48, 58 * unitScale), Math.max(96, 118 * unitScale));
    this.compassRose.setScale(0.24 * Math.max(0.62, unitScale));

    // Region cartographic labels (positioned in upper-mid open map space clear of top/bottom HUD)
    const fontSize = Math.max(12, Math.round(15 * Math.max(0.8, unitScale)));
    const lv = this.mapToScreen(0.19, 0.24);
    const lk = this.mapToScreen(0.51, 0.26);
    const ls = this.mapToScreen(0.78, 0.24);

    this.labelVardania.setPosition(lv.x, lv.y).setFontSize(fontSize);
    this.labelKaelor.setPosition(lk.x, lk.y).setFontSize(fontSize);
    this.labelSamarra.setPosition(ls.x, ls.y).setFontSize(fontSize);

    this.drawCartographicBorders();
  }

  private drawCartographicBorders(): void {
    const g = this.borderGraphics;
    g.clear();

    // Subtle dashed antique-gold national borders separating Vardania | Kaelor | Samarra
    const drawDashedBorder = (pts: Vec2[]) => {
      g.lineStyle(2, 0xe8c77b, 0.48);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = this.mapToScreen(pts[i].x, pts[i].y);
        const b = this.mapToScreen(pts[i + 1].x, pts[i + 1].y);
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const step = 14;
        for (let d = 0; d < dist; d += step) {
          const t0 = d / dist;
          const t1 = Math.min(1, (d + 7) / dist);
          g.beginPath();
          g.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
          g.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
          g.strokePath();
        }
      }
    };

    drawDashedBorder([
      { x: 0.36, y: 0.04 },
      { x: 0.35, y: 0.32 },
      { x: 0.37, y: 0.55 },
      { x: 0.34, y: 0.94 },
    ]);

    drawDashedBorder([
      { x: 0.64, y: 0.04 },
      { x: 0.66, y: 0.34 },
      { x: 0.65, y: 0.56 },
      { x: 0.63, y: 0.94 },
    ]);
  }

  private sampleBasinPoint(t: number, branchIdx: number): { x: number; y: number; angle: number } {
    if (t <= 0.72) {
      const local = t / 0.72;
      const p = samplePolyline(MAIN_RIVER_NORM, local);
      const s = this.mapToScreen(p.x, p.y);
      return { x: s.x, y: s.y, angle: p.angle };
    }
    const local = (t - 0.72) / 0.28;
    const branch = DELTA_BRANCHES_NORM[branchIdx % DELTA_BRANCHES_NORM.length];
    const p = samplePolyline(branch, local);
    const s = this.mapToScreen(p.x, p.y);
    return { x: s.x, y: s.y, angle: p.angle };
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.elapsed += dt;

    if (!this.sim) return;
    this.sim.tick(dt);
    const st = this.sim.state;

    // Subtle animated compass rose drift
    this.compassRose.setRotation(Math.sin(this.elapsed * 0.4) * 0.04);

    // Draw dynamic river currents, silt, fish, saltwater intrusion, and selection rings
    const g = this.fxGraphics;
    g.clear();

    const flowFactor = 0.35 + (st.deltaFlow / 100) * 1.45;
    const animScale = st.paused ? 0.15 : st.speedMultiplier;

    // 1. Dynamic Saltwater Intrusion Plume creeping inland up the 4 delta branches
    const saltRatio = Phaser.Math.Clamp((st.salinity - 4) / 26, 0, 1);
    if (saltRatio > 0.04) {
      const pulse = 0.75 + 0.25 * Math.sin(this.elapsed * 3.5);
      const isDanger = st.salinity >= 15;
      const plumeColor = isDanger ? 0x9ce8f2 : 0xb5eef5;
      for (const branch of DELTA_BRANCHES_NORM) {
        const steps = 10;
        for (let i = 0; i < steps; i++) {
          const fracFromSea = i / steps;
          if (fracFromSea > saltRatio) break;
          const branchT = 1 - fracFromSea;
          const p = samplePolyline(branch, branchT);
          const sp = this.mapToScreen(p.x, p.y);
          const radius = (12 + (1 - fracFromSea) * 18) * (0.7 + saltRatio * 0.5);
          const alpha = (1 - fracFromSea / Math.max(saltRatio, 0.05)) * (0.28 + saltRatio * 0.32) * pulse;
          g.fillStyle(plumeColor, alpha);
          g.fillCircle(sp.x, sp.y, radius);
        }
      }
      if (isDanger) {
        // Subtle brackish warning halo around delta apex
        const apex = this.mapToScreen(0.79, 0.50);
        g.lineStyle(2.5, 0xff7673, 0.35 + 0.35 * pulse);
        g.strokeCircle(apex.x, apex.y, 48 + pulse * 10);
      }
    }

    // 2. Animated River Currents
    for (const p of this.currentParticles) {
      p.t = (p.t + p.speed * flowFactor * animScale * dt) % 1;
      const pt = this.sampleBasinPoint(p.t, p.branch);
      const nx = -Math.sin(pt.angle) * p.offset;
      const ny = Math.cos(pt.angle) * p.offset;
      const len = 7 + flowFactor * 6;
      g.lineStyle(p.size * 0.7, 0x9cf0f5, 0.42 + Math.min(0.35, flowFactor * 0.2));
      g.beginPath();
      g.moveTo(pt.x + nx - Math.cos(pt.angle) * len * 0.5, pt.y + ny - Math.sin(pt.angle) * len * 0.5);
      g.lineTo(pt.x + nx + Math.cos(pt.angle) * len * 0.5, pt.y + ny + Math.sin(pt.angle) * len * 0.5);
      g.strokePath();
    }

    // 3. Visible Golden Silt / Sediment Particles
    const siltIntensity = Phaser.Math.Clamp(st.siltDelivery / 100, 0.08, 1);
    const activeSiltCount = Math.floor(this.siltParticles.length * siltIntensity);
    const startT = st.controls.vardaniaSiltGate ? 0.27 : 0.49;
    for (let i = 0; i < activeSiltCount; i++) {
      const p = this.siltParticles[i];
      p.t += p.speed * (0.55 + flowFactor * 0.65) * animScale * dt;
      if (p.t >= 1 || p.t < startT) {
        p.t = startT + Math.random() * 0.04;
      }
      const pt = this.sampleBasinPoint(p.t, p.branch);
      const nx = -Math.sin(pt.angle) * p.offset * 1.4;
      const ny = Math.cos(pt.angle) * p.offset * 1.4;
      const alpha = (st.controls.vardaniaSiltGate || st.controls.kaelorSiltGate ? 0.72 : 0.3);
      g.fillStyle(0xe6b450, alpha);
      g.fillCircle(pt.x + nx, pt.y + ny, p.size);
    }

    // 4. Migratory Fish Schools swimming upstream
    const fishCount = Math.floor(this.fishParticles.length * (st.fishHealth / 100));
    const maxUpstreamT = st.controls.kaelorFishLadder
      ? st.controls.vardaniaFishLadder
        ? 0.14
        : 0.30
      : 0.52;
    for (let i = 0; i < fishCount; i++) {
      const f = this.fishParticles[i];
      f.t -= f.speed * animScale * dt;
      if (f.t < maxUpstreamT) {
        f.t = 0.96;
      }
      const pt = this.sampleBasinPoint(f.t, f.branch);
      const wobble = Math.sin(this.elapsed * 5 + f.wobblePhase) * 4.5;
      const nx = -Math.sin(pt.angle) * wobble;
      const ny = Math.cos(pt.angle) * wobble;
      g.fillStyle(0xdcfaff, 0.85);
      g.fillEllipse(pt.x + nx, pt.y + ny, 6, 3);
    }

    // 5. Highlight ring around selected nation's map landmark
    const selPos =
      st.selectedTarget === 'vardania'
        ? this.damVardania
        : st.selectedTarget === 'kaelor'
          ? this.damKaelor
          : this.riceVillage;
    const ringPulse = 0.55 + 0.35 * Math.sin(this.elapsed * 4);
    g.lineStyle(2.5, 0xd4a853, ringPulse);
    g.strokeCircle(selPos.x, selPos.y, 34 + ringPulse * 5);

    // 6. Seasonal Weather Atmosphere (Wet Monsoon rain vs Dry golden sun haze)
    const wg = this.weatherGraphics;
    wg.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    if (st.season === 'wet') {
      wg.fillStyle(0x164a54, 0.08);
      wg.fillRect(0, 0, w, h);
      wg.lineStyle(1.2, 0xc9f2ff, 0.24);
      for (const drop of this.rainDrops) {
        drop.x = (drop.x + drop.speed * 0.25 * dt * animScale) % 1;
        drop.y = (drop.y + drop.speed * dt * animScale) % 1;
        const rx = drop.x * w;
        const ry = drop.y * h;
        wg.beginPath();
        wg.moveTo(rx, ry);
        wg.lineTo(rx + drop.len * 0.35, ry + drop.len);
        wg.strokePath();
      }
    } else {
      const droughtBoost = st.droughtFactor < 0.9 ? 0.14 : 0.08;
      wg.fillStyle(0xd99b38, droughtBoost);
      wg.fillRect(0, 0, w, h);
    }
  }
}

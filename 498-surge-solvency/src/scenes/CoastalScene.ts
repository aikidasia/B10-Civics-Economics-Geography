import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { ActuarialSimulation, BUILDINGS } from '../simulation';
import { BuildingBlueprint, SurgeTier, YearReport, ZoneId } from '../types';

interface BuildingNode {
  bp: BuildingBlueprint;
  shadow: Phaser.GameObjects.Rectangle;
  stilts: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  riskRing: Phaser.GameObjects.Arc;
  badgeBg: Phaser.GameObjects.Rectangle;
  badgeText: Phaser.GameObjects.Text;
}

interface MapTransform {
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
}

const SHORELINE_U = [
  { v: 0.0, u: 0.30 },
  { v: 0.16, u: 0.37 },
  { v: 0.32, u: 0.40 },
  { v: 0.48, u: 0.43 },
  { v: 0.64, u: 0.42 },
  { v: 0.82, u: 0.38 },
  { v: 1.0, u: 0.36 },
];

const CONTOUR_2M_U = [
  { v: 0.0, u: 0.45 },
  { v: 0.18, u: 0.50 },
  { v: 0.35, u: 0.56 },
  { v: 0.52, u: 0.58 },
  { v: 0.68, u: 0.54 },
  { v: 0.85, u: 0.50 },
  { v: 1.0, u: 0.47 },
];

const CONTOUR_5M_U = [
  { v: 0.0, u: 0.69 },
  { v: 0.20, u: 0.73 },
  { v: 0.42, u: 0.77 },
  { v: 0.64, u: 0.76 },
  { v: 0.84, u: 0.71 },
  { v: 1.0, u: 0.68 },
];

const WETLAND_SLOTS: Array<{ u: number; v: number; minLvl: number; scale: number }> = [
  { u: 0.37, v: 0.22, minLvl: 1, scale: 0.32 },
  { u: 0.41, v: 0.56, minLvl: 1, scale: 0.34 },
  { u: 0.39, v: 0.38, minLvl: 2, scale: 0.33 },
  { u: 0.38, v: 0.76, minLvl: 2, scale: 0.32 },
  { u: 0.34, v: 0.10, minLvl: 3, scale: 0.30 },
  { u: 0.36, v: 0.90, minLvl: 3, scale: 0.31 },
];

const SEAWALL_SLOTS: Array<{ u: number; v: number; angle: number }> = [
  { u: 0.33, v: 0.10, angle: 0.25 },
  { u: 0.38, v: 0.25, angle: 0.16 },
  { u: 0.41, v: 0.40, angle: 0.12 },
  { u: 0.43, v: 0.55, angle: -0.05 },
  { u: 0.40, v: 0.71, angle: -0.18 },
  { u: 0.37, v: 0.87, angle: -0.14 },
];

export class CoastalScene extends Phaser.Scene {
  private sim!: ActuarialSimulation;
  private bus!: EventEmitter;
  private mapBg!: Phaser.GameObjects.Image;
  private contourGfx!: Phaser.GameObjects.Graphics;
  private waveGfx!: Phaser.GameObjects.Graphics;
  private surgeGfx!: Phaser.GameObjects.Graphics;
  private zoneLabels: Record<ZoneId, Phaser.GameObjects.Text> = {} as Record<ZoneId, Phaser.GameObjects.Text>;
  private buildingNodes: BuildingNode[] = [];
  private wetlandSprites: Phaser.GameObjects.Image[] = [];
  private seawallSprites: Phaser.GameObjects.Image[] = [];
  private mapTx: MapTransform = { x: 0, y: 0, w: 1280, h: 720, scale: 1 };

  private animTime = 0;
  private stormAnimActive = false;
  private stormAnimTimer = 0;
  private stormAnimDuration = 1.35;
  private stormAnimSurgeM = 0;
  private stormAnimBlocked = false;
  private stormAnimOvertopped = false;
  private stormAnimTier: SurgeTier = 'none';
  private stormCompleteCb: (() => void) | null = null;
  private boundResizeHandler: (() => void) | null = null;

  constructor() {
    super({ key: 'CoastalScene' });
  }

  public bindContext(sim: ActuarialSimulation, bus: EventEmitter): void {
    this.sim = sim;
    this.bus = bus;
  }

  public preload(): void {
    this.load.image('coastal_map', 'assets/backgrounds/coastal_map.png');
    this.load.image('house_shore', 'assets/sprites/house_shore.png');
    this.load.image('house_terrace', 'assets/sprites/house_terrace.png');
    this.load.image('house_ridge', 'assets/sprites/house_ridge.png');
    this.load.image('wetland_patch', 'assets/sprites/wetland_patch.png');
    this.load.image('seawall_segment', 'assets/sprites/seawall_segment.png');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#163b4b');
    this.animTime = 0;
    this.stormAnimActive = false;
    this.buildingNodes = [];
    this.wetlandSprites = [];
    this.seawallSprites = [];

    // 1. Background coastal elevation map
    this.mapBg = this.add.image(0, 0, 'coastal_map').setOrigin(0, 0).setDepth(0);

    // 2. Topographic contour overlay + animated ocean waves
    this.contourGfx = this.add.graphics().setDepth(2);
    this.waveGfx = this.add.graphics().setDepth(3);

    // 3. Wetland patches (hidden until unlocked)
    WETLAND_SLOTS.forEach((slot) => {
      const img = this.add.image(0, 0, 'wetland_patch').setDepth(4).setVisible(false);
      img.setData('slot', slot);
      this.wetlandSprites.push(img);
    });

    // 4. Seawall segments (hidden until unlocked)
    SEAWALL_SLOTS.forEach((slot) => {
      const img = this.add.image(0, 0, 'seawall_segment').setDepth(5).setVisible(false);
      img.setData('slot', slot);
      this.seawallSprites.push(img);
    });

    // 5. Buildings with stilt risers, risk rings, and elevation badges
    BUILDINGS.forEach((bp) => {
      const shadow = this.add.rectangle(0, 0, 28, 24, 0x08161f, 0.42).setDepth(6);
      const stilts = this.add.graphics().setDepth(7);
      const sprite = this.add.image(0, 0, bp.spriteKey).setDepth(8);
      const riskRing = this.add.circle(0, 0, 26, 0xf06458, 0.25).setStrokeStyle(2.5, 0xf06458, 0.95).setDepth(9).setVisible(false);
      const badgeBg = this.add.rectangle(0, 0, 44, 15, 0x0b1d28, 0.88).setStrokeStyle(1, 0x7dc4d6, 0.6).setDepth(14);
      const badgeText = this.add
        .text(0, 0, `${bp.baseElevationM.toFixed(1)}m`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '10px',
          color: '#eef6f9',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(15);

      this.buildingNodes.push({ bp, shadow, stilts, sprite, riskRing, badgeBg, badgeText });
    });

    // 6. Translucent animated storm-surge water layer (above shore & buildings for flood readability)
    this.surgeGfx = this.add.graphics().setDepth(11);

    // 7. Zone contour labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: 'rgba(10, 24, 34, 0.72)',
      padding: { x: 6, y: 3 },
    };
    this.zoneLabels = {
      shore: this.add.text(0, 0, 'ZONE A · SHORE 0–2m', labelStyle).setOrigin(0.5).setDepth(16),
      terrace: this.add.text(0, 0, 'ZONE B · TERRACE 2–5m', labelStyle).setOrigin(0.5).setDepth(16),
      ridge: this.add.text(0, 0, 'ZONE C · RIDGE 5m+', labelStyle).setOrigin(0.5).setDepth(16),
    };

    // Direct tap/click on map selects elevation zone
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (!this.sim || this.sim.getSnapshot().screen !== 'playing') return;
      const u = (ptr.x - this.mapTx.x) / this.mapTx.w;
      const v = (ptr.y - this.mapTx.y) / this.mapTx.h;
      if (u < 0.25 || u > 1.0 || v < 0 || v > 1) return;
      const c2 = this.sampleCurveU(CONTOUR_2M_U, v);
      const c5 = this.sampleCurveU(CONTOUR_5M_U, v);
      const zone: ZoneId = u < c2 ? 'shore' : u < c5 ? 'terrace' : 'ridge';
      this.bus.emit('zone:select', zone);
    });

    this.boundResizeHandler = () => this.layoutMap();
    this.scale.on('resize', this.boundResizeHandler);
    this.events.once('shutdown', () => {
      if (this.boundResizeHandler) {
        this.scale.off('resize', this.boundResizeHandler);
        this.boundResizeHandler = null;
      }
    });

    this.layoutMap();
    this.syncFromState();
    this.bus.emit('scene:ready');
  }

  public layoutMap(): void {
    if (!this.mapBg) return;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const isPlaying = this.sim ? this.sim.getSnapshot().screen !== 'title' : false;
    const compact = vh <= 480 || vw <= 720;
    const topBarH = isPlaying ? (compact ? 44 : vw <= 920 ? 46 : 54) : 0;
    const sidebarW = isPlaying && !compact ? (vw <= 920 ? 300 : 356) : 0;

    const availW = Math.max(320, vw - sidebarW);
    const availH = Math.max(240, vh - topBarH);

    // coastal_map is 2048x1024 (2:1). Fit so u=[0.18..0.98] fills availW and full height fills availH
    const texW = 2048;
    const texH = 1024;
    const scaleY = availH / texH;
    const scaleX = availW / (texW * 0.84);
    const scale = Math.max(scaleY, scaleX * 0.92);

    const drawW = texW * scale;
    const drawH = texH * scale;
    // Align right side of map with right edge of available map area so Ridge (u=0.80..0.90) is always visible
    const x = availW - drawW + (drawW - availW) * 0.06;
    const y = topBarH + (availH - drawH) * 0.5;

    this.mapTx = { x, y, w: drawW, h: drawH, scale };
    this.mapBg.setPosition(x, y).setDisplaySize(drawW, drawH);

    this.repositionEntities();
    this.drawContours();
  }

  private uvToWorld(u: number, v: number): { x: number; y: number } {
    return {
      x: this.mapTx.x + u * this.mapTx.w,
      y: this.mapTx.y + v * this.mapTx.h,
    };
  }

  private sampleCurveU(pts: Array<{ v: number; u: number }>, v: number): number {
    const clamped = Math.max(0, Math.min(1, v));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (clamped >= a.v && clamped <= b.v) {
        const t = (clamped - a.v) / Math.max(0.0001, b.v - a.v);
        return a.u + (b.u - a.u) * t;
      }
    }
    return pts[pts.length - 1].u;
  }

  private repositionEntities(): void {
    const s = this.mapTx.scale;

    this.wetlandSprites.forEach((img) => {
      const slot = img.getData('slot') as { u: number; v: number; minLvl: number; scale: number };
      const pos = this.uvToWorld(slot.u, slot.v);
      img.setPosition(pos.x, pos.y).setScale(slot.scale * s * 1.15);
    });

    this.seawallSprites.forEach((img) => {
      const slot = img.getData('slot') as { u: number; v: number; angle: number };
      const pos = this.uvToWorld(slot.u, slot.v);
      img.setPosition(pos.x, pos.y).setRotation(slot.angle).setScale(0.55 * s);
    });

    this.buildingNodes.forEach((node) => {
      const pos = this.uvToWorld(node.bp.u, node.bp.v);
      const baseScale = node.bp.zone === 'ridge' ? 0.36 : node.bp.zone === 'terrace' ? 0.33 : 0.30;
      const elevLvl = this.sim ? this.sim.getSnapshot().zones[node.bp.zone].elevationLevel : 0;
      const liftPx = elevLvl * 4.5 * s;

      node.shadow.setPosition(pos.x + 3 * s, pos.y + 4 * s).setScale(s * 1.6);
      node.sprite.setPosition(pos.x, pos.y - liftPx).setScale(baseScale * s * 1.05);
      node.riskRing.setPosition(pos.x, pos.y - liftPx).setScale(s * 1.15);
      node.badgeBg.setPosition(pos.x, pos.y + 24 * s);
      node.badgeText.setPosition(pos.x, pos.y + 24 * s);

      // Draw crisp elevated pier stilts when upgraded
      node.stilts.clear();
      if (elevLvl > 0) {
        const w = 18 * s;
        const h = liftPx + 8 * s;
        node.stilts.lineStyle(Math.max(1.5, 2.2 * s), 0xd8e8ee, 0.95);
        node.stilts.beginPath();
        node.stilts.moveTo(pos.x - w * 0.5, pos.y - liftPx + 6 * s);
        node.stilts.lineTo(pos.x - w * 0.5, pos.y + 6 * s);
        node.stilts.moveTo(pos.x + w * 0.5, pos.y - liftPx + 6 * s);
        node.stilts.lineTo(pos.x + w * 0.5, pos.y + 6 * s);
        node.stilts.moveTo(pos.x, pos.y - liftPx + 8 * s);
        node.stilts.lineTo(pos.x, pos.y + 8 * s);
        node.stilts.strokePath();
        // Cross-brace
        node.stilts.lineStyle(Math.max(1, 1.3 * s), 0x6fd38a, 0.85);
        node.stilts.strokeRect(pos.x - w * 0.55, pos.y - liftPx + 2 * s, w * 1.1, Math.max(4, h * 0.4));
      }
    });

    // Zone labels placed neatly in unobstructed map areas
    const shorePos = this.uvToWorld(0.34, 0.48);
    const terracePos = this.uvToWorld(0.62, 0.06);
    const ridgePos = this.uvToWorld(0.84, 0.06);
    this.zoneLabels.shore.setPosition(shorePos.x, shorePos.y);
    this.zoneLabels.terrace.setPosition(terracePos.x, terracePos.y);
    this.zoneLabels.ridge.setPosition(ridgePos.x, ridgePos.y);
  }

  public syncFromState(): void {
    if (!this.sim || !this.mapBg) return;
    const snap = this.sim.getSnapshot();

    // Wetlands visibility
    this.wetlandSprites.forEach((img) => {
      const slot = img.getData('slot') as { minLvl: number };
      img.setVisible(snap.wetlandLevel >= slot.minLvl);
    });

    // Seawall visibility & tier tint
    this.seawallSprites.forEach((img) => {
      img.setVisible(snap.seawallLevel > 0);
      if (snap.seawallLevel === 1) img.setTint(0xd7dfe3);
      else if (snap.seawallLevel === 2) img.setTint(0xb8d4e0);
      else if (snap.seawallLevel >= 3) img.setTint(0x9ee0d8);
      else img.clearTint();
    });

    // Active preview or storm tier for building risk indicators
    const activeTier: SurgeTier = this.stormAnimActive ? this.stormAnimTier : snap.previewSurge;

    this.buildingNodes.forEach((node) => {
      const z = snap.zones[node.bp.zone];
      const effElev = node.bp.baseElevationM + z.elevationLevel * 0.8;
      const atRisk = this.sim.isBuildingAtRisk(node.bp, activeTier);

      node.badgeText.setText(z.elevationLevel > 0 ? `${effElev.toFixed(1)}m↑` : `${effElev.toFixed(1)}m`);
      if (atRisk) {
        node.badgeBg.setFillStyle(0x521518, 0.94).setStrokeStyle(1.4, 0xf06458, 1);
        node.badgeText.setColor('#ffd4d0');
        node.riskRing.setVisible(true);
      } else if (z.elevationLevel > 0) {
        node.badgeBg.setFillStyle(0x0f2e25, 0.92).setStrokeStyle(1.2, 0x6fd38a, 0.9);
        node.badgeText.setColor('#b9f7cb');
        node.riskRing.setVisible(false);
      } else {
        node.badgeBg.setFillStyle(0x0b1d28, 0.88).setStrokeStyle(1, 0x7dc4d6, 0.55);
        node.badgeText.setColor('#eef6f9');
        node.riskRing.setVisible(false);
      }
    });

    this.repositionEntities();
    this.drawContours();
  }

  private drawContours(): void {
    if (!this.contourGfx) return;
    this.contourGfx.clear();
    const snap = this.sim ? this.sim.getSnapshot() : null;
    const selected = snap?.selectedZone ?? null;

    // Highlight selected elevation band with subtle translucent tint
    if (selected) {
      const leftCurve =
        selected === 'shore' ? SHORELINE_U : selected === 'terrace' ? CONTOUR_2M_U : CONTOUR_5M_U;
      const rightCurve =
        selected === 'shore'
          ? CONTOUR_2M_U
          : selected === 'terrace'
            ? CONTOUR_5M_U
            : [
                { v: 0, u: 1 },
                { v: 1, u: 1 },
              ];
      const color = selected === 'shore' ? 0xf4b942 : selected === 'terrace' ? 0x38c9b8 : 0x6fd38a;
      this.contourGfx.fillStyle(color, 0.14);
      this.contourGfx.beginPath();
      leftCurve.forEach((pt, i) => {
        const p = this.uvToWorld(pt.u, pt.v);
        if (i === 0) this.contourGfx.moveTo(p.x, p.y);
        else this.contourGfx.lineTo(p.x, p.y);
      });
      for (let i = rightCurve.length - 1; i >= 0; i--) {
        const p = this.uvToWorld(rightCurve[i].u, rightCurve[i].v);
        this.contourGfx.lineTo(p.x, p.y);
      }
      this.contourGfx.closePath();
      this.contourGfx.fillPath();
    }

    // Crisp dashed-feel topographic contour lines for 2m and 5m boundaries
    const drawCurve = (pts: Array<{ v: number; u: number }>, color: number, alpha: number) => {
      this.contourGfx.lineStyle(2, color, alpha);
      this.contourGfx.beginPath();
      pts.forEach((pt, idx) => {
        const p = this.uvToWorld(pt.u, pt.v);
        if (idx === 0) this.contourGfx.moveTo(p.x, p.y);
        else this.contourGfx.lineTo(p.x, p.y);
      });
      this.contourGfx.strokePath();
    };

    drawCurve(CONTOUR_2M_U, 0xffe09e, 0.58);
    drawCurve(CONTOUR_5M_U, 0xc3e8b5, 0.58);
  }

  public playStormAnimation(report: YearReport, onComplete: () => void): void {
    this.stormAnimActive = true;
    this.stormAnimTimer = 0;
    this.stormAnimDuration = report.outcome === 'calm' ? 0.55 : 1.35;
    this.stormAnimSurgeM = report.effectiveSurgeM;
    this.stormAnimBlocked = report.seawallBlocked;
    this.stormAnimOvertopped = report.seawallOvertopped;
    this.stormAnimTier = report.outcome === 'calm' ? 'none' : report.outcome;
    this.stormCompleteCb = onComplete;

    this.syncFromState();

    // Floating map feedback for storm outcome
    const centerShore = this.uvToWorld(0.49, 0.45);
    if (report.outcome === 'calm') {
      this.spawnFloatText(centerShore.x, centerShore.y, `YEAR ${report.year} · CALM SEAS`, '#6fd38a');
    } else if (report.seawallBlocked) {
      this.spawnFloatText(centerShore.x, centerShore.y, `SEAWALL HELD! (${report.effectiveSurgeM.toFixed(1)}m)`, '#38c9b8');
    } else {
      const msg = report.seawallOvertopped
        ? `SEAWALL OVERTOPPED! -$${report.stormPayoutM.toFixed(2)}M`
        : `${report.outcome.toUpperCase()} SURGE! -$${report.stormPayoutM.toFixed(2)}M`;
      this.spawnFloatText(centerShore.x, centerShore.y, msg, '#ff857a');

      // Per-zone damage callouts
      (['shore', 'terrace', 'ridge'] as ZoneId[]).forEach((zid) => {
        const dmg = report.damageByZone[zid];
        if (dmg > 0.01) {
          const u = zid === 'shore' ? 0.46 : zid === 'terrace' ? 0.62 : 0.82;
          const p = this.uvToWorld(u, 0.55);
          this.spawnFloatText(p.x, p.y + 18, `-$${dmg.toFixed(2)}M`, '#ffd166');
        }
      });
    }
  }

  private spawnFloatText(x: number, y: number, text: string, color: string): void {
    const lbl = this.add
      .text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color,
        backgroundColor: 'rgba(9, 22, 31, 0.88)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(24);

    this.tweens.add({
      targets: lbl,
      y: y - 44,
      alpha: 0,
      duration: 1500,
      ease: 'Cubic.easeOut',
      onComplete: () => lbl.destroy(),
    });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.animTime += dt;

    if (this.stormAnimActive) {
      this.stormAnimTimer += dt;
      if (this.stormAnimTimer >= this.stormAnimDuration) {
        this.stormAnimActive = false;
        const cb = this.stormCompleteCb;
        this.stormCompleteCb = null;
        this.syncFromState();
        if (cb) cb();
      }
    }

    this.drawAmbientWaves();
    this.drawSurgeLayer();

    // Pulse risk rings
    const pulse = 0.55 + Math.sin(this.animTime * 6.5) * 0.35;
    for (const node of this.buildingNodes) {
      if (node.riskRing.visible) {
        node.riskRing.setAlpha(pulse);
      }
    }
  }

  private drawAmbientWaves(): void {
    if (!this.waveGfx) return;
    this.waveGfx.clear();
    const slr = this.sim ? this.sim.getSnapshot().seaLevelRiseM : 0;

    for (let w = 0; w < 3; w++) {
      const phase = ((this.animTime * 0.22 + w * 0.33) % 1);
      const alpha = Math.sin(phase * Math.PI) * 0.32;
      const offsetU = -0.14 + phase * 0.14 + slr * 0.015;
      this.waveGfx.lineStyle(2, 0xd8f5ff, alpha);
      this.waveGfx.beginPath();
      for (let i = 0; i <= 18; i++) {
        const v = i / 18;
        const baseU = this.sampleCurveU(SHORELINE_U, v) + offsetU + Math.sin(v * 14 + this.animTime * 2 + w) * 0.005;
        const p = this.uvToWorld(baseU, v);
        if (i === 0) this.waveGfx.moveTo(p.x, p.y);
        else this.waveGfx.lineTo(p.x, p.y);
      }
      this.waveGfx.strokePath();
    }
  }

  private drawSurgeLayer(): void {
    if (!this.surgeGfx || !this.sim) return;
    this.surgeGfx.clear();

    const snap = this.sim.getSnapshot();
    let surgeM = 0;
    let blocked = false;
    let overtopped = false;
    let sweepProgress = 1;
    let tint = 0x2ea8e6;
    let fillAlpha = 0.38;

    if (this.stormAnimActive && this.stormAnimTier !== 'none') {
      surgeM = this.stormAnimSurgeM;
      blocked = this.stormAnimBlocked;
      overtopped = this.stormAnimOvertopped;
      // Sweep inland then recede smoothly
      const norm = this.stormAnimTimer / this.stormAnimDuration;
      sweepProgress = norm < 0.55 ? Phaser.Math.Easing.Cubic.Out(norm / 0.55) : 1 - Phaser.Math.Easing.Sine.In((norm - 0.55) / 0.45);
      tint = this.stormAnimTier === '100yr' ? 0xe85a50 : this.stormAnimTier === '50yr' ? 0xf0a63a : 0x2ea8e6;
      fillAlpha = 0.48;
    } else if (snap.previewSurge !== 'none') {
      const info = this.sim.getEffectiveSurgeM(snap.previewSurge);
      surgeM = info.effectiveSurgeM;
      blocked = info.seawallBlocked;
      overtopped = info.seawallOvertopped;
      tint = snap.previewSurge === '100yr' ? 0xe85a50 : snap.previewSurge === '50yr' ? 0xf0a63a : 0x2ea8e6;
      fillAlpha = 0.34;
    } else {
      return;
    }

    // Compute how far inland the surge front reaches in normalized map U
    const samples = 24;
    const frontPoints: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= samples; i++) {
      const v = i / samples;
      const shoreU = this.sampleCurveU(SHORELINE_U, v);
      const u2m = this.sampleCurveU(CONTOUR_2M_U, v);
      const u5m = this.sampleCurveU(CONTOUR_5M_U, v);

      let targetU = shoreU;
      if (blocked) {
        // Water piles up right against the seawall!
        targetU = shoreU + 0.015;
      } else if (surgeM <= 2.0) {
        const t = Math.max(0, surgeM / 2.0);
        targetU = shoreU + (u2m - shoreU) * t;
      } else if (surgeM <= 5.0) {
        const t = (surgeM - 2.0) / 3.0;
        targetU = u2m + (u5m - u2m) * t;
      } else {
        const t = Math.min(1, (surgeM - 5.0) / 2.2);
        targetU = u5m + (0.94 - u5m) * t;
      }

      const waveJitter = Math.sin(v * 16 + this.animTime * 4.5) * 0.006;
      const currentU = shoreU - 0.12 + (targetU - (shoreU - 0.12)) * sweepProgress + waveJitter;
      frontPoints.push(this.uvToWorld(currentU, v));
    }

    const topLeft = this.uvToWorld(0, 0);
    const botLeft = this.uvToWorld(0, 1);

    this.surgeGfx.fillStyle(tint, fillAlpha);
    this.surgeGfx.beginPath();
    this.surgeGfx.moveTo(topLeft.x, topLeft.y);
    frontPoints.forEach((p) => this.surgeGfx.lineTo(p.x, p.y));
    this.surgeGfx.lineTo(botLeft.x, botLeft.y);
    this.surgeGfx.closePath();
    this.surgeGfx.fillPath();

    // Foaming wave crest along the inland surge front
    this.surgeGfx.lineStyle(3, overtopped ? 0xffd1c9 : 0xe0f8ff, 0.9);
    this.surgeGfx.beginPath();
    frontPoints.forEach((p, idx) => {
      if (idx === 0) this.surgeGfx.moveTo(p.x, p.y);
      else this.surgeGfx.lineTo(p.x, p.y);
    });
    this.surgeGfx.strokePath();
  }
}

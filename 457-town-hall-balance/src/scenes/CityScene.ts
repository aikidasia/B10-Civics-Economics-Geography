import Phaser from 'phaser';
import { DEPARTMENTS } from '../simulation';
import { BudgetMetrics, BuildingHealth, DepartmentId, SimState } from '../types';

export interface BuildingPlacement {
  id: DepartmentId | 'townHall' | 'residential1' | 'residential2';
  spriteKey: string;
  label: string;
  x: number;
  y: number;
  scale: number;
  deptId?: DepartmentId;
}

const WORLD_W = 2048;
const WORLD_H = 1024;

const BUILDING_LAYOUT: BuildingPlacement[] = [
  { id: 'townHall', spriteKey: 'building_town_hall', label: 'Town Hall', x: 890, y: 285, scale: 0.68 },
  { id: 'waterPipes', spriteKey: 'building_water_works', label: 'Water Works', x: 1295, y: 345, scale: 0.64, deptId: 'waterPipes' },
  { id: 'schools', spriteKey: 'building_school', label: 'Public School', x: 465, y: 445, scale: 0.64, deptId: 'schools' },
  { id: 'fireEms', spriteKey: 'building_fire_ems', label: 'Fire & EMS', x: 1220, y: 575, scale: 0.62, deptId: 'fireEms' },
  { id: 'libraries', spriteKey: 'building_library', label: 'Public Library', x: 675, y: 600, scale: 0.62, deptId: 'libraries' },
  { id: 'transit', spriteKey: 'building_transit', label: 'Transit Hub', x: 965, y: 745, scale: 0.68, deptId: 'transit' },
  { id: 'residential1', spriteKey: 'building_residential', label: 'Westside Homes', x: 345, y: 705, scale: 0.6 },
  { id: 'residential2', spriteKey: 'building_residential', label: 'Riverview Homes', x: 1410, y: 735, scale: 0.6 },
];

interface BuildingVisual {
  placement: BuildingPlacement;
  sprite: Phaser.GameObjects.Image;
  ringGfx: Phaser.GameObjects.Graphics;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  health: BuildingHealth;
  baseScale: number;
}

interface SpeechBubble {
  container: Phaser.GameObjects.Container;
  expiresAt: number;
}

interface SnowFlake {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
}

interface WaterDrop {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class CityScene extends Phaser.Scene {
  private buildings = new Map<string, BuildingVisual>();
  private bubbles: SpeechBubble[] = [];
  private snowFlakes: SnowFlake[] = [];
  private waterDrops: WaterDrop[] = [];
  private winterTintOverlay: Phaser.GameObjects.Rectangle | null = null;
  private pipeBurstBadge: Phaser.GameObjects.Container | null = null;
  private pipeBurstActive = false;
  private winterActive = false;
  private elapsedSec = 0;
  private waterSpawnAccum = 0;
  private onSelectBuilding?: (deptId: DepartmentId) => void;
  private currentSelectedDept: DepartmentId | null = null;
  private isReady = false;
  private pendingState: { state: SimState; metrics: BudgetMetrics } | null = null;
  private resizeHandler?: () => void;

  constructor() {
    super({ key: 'CityScene' });
  }

  setSelectCallback(cb: (deptId: DepartmentId) => void): void {
    this.onSelectBuilding = cb;
  }

  preload(): void {
    this.load.image('city_bg', 'assets/backgrounds/city_meadow_bg.png');
    this.load.image('building_town_hall', 'assets/sprites/building_town_hall.png');
    this.load.image('building_school', 'assets/sprites/building_school.png');
    this.load.image('building_transit', 'assets/sprites/building_transit.png');
    this.load.image('building_fire_ems', 'assets/sprites/building_fire_ems.png');
    this.load.image('building_library', 'assets/sprites/building_library.png');
    this.load.image('building_water_works', 'assets/sprites/building_water_works.png');
    this.load.image('building_residential', 'assets/sprites/building_residential.png');
  }

  create(): void {
    // Reset per-run state cleanly
    this.buildings.clear();
    this.bubbles = [];
    this.snowFlakes = [];
    this.waterDrops = [];
    this.elapsedSec = 0;
    this.waterSpawnAccum = 0;
    this.currentSelectedDept = null;
    this.isReady = true;

    this.cameras.main.setBackgroundColor('#5ca949');
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);

    // Background ground plane
    const bg = this.add.image(WORLD_W / 2, WORLD_H / 2, 'city_bg');
    bg.setOrigin(0.5, 0.5);
    bg.setDepth(0);

    // Subtle winter atmospheric overlay (alpha 0 unless winter storm)
    this.winterTintOverlay = this.add
      .rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 0xcbe8ff, 0)
      .setDepth(500);

    // Place buildings sorted by Y for proper isometric painter's order
    const sorted = [...BUILDING_LAYOUT].sort((a, b) => a.y - b.y);
    for (const b of sorted) {
      const ringGfx = this.add.graphics().setDepth(b.y - 10);
      const sprite = this.add.image(b.x, b.y, b.spriteKey);
      sprite.setOrigin(0.5, 0.72);
      sprite.setScale(b.scale);
      sprite.setDepth(b.y);

      // Interactive tap/click on department buildings
      if (b.deptId) {
        sprite.setInteractive({ useHandCursor: true });
        sprite.on('pointerdown', () => {
          this.onSelectBuilding?.(b.deptId!);
          this.pulseBuilding(b.id);
        });
        sprite.on('pointerover', () => {
          this.tweens.add({
            targets: sprite,
            scale: b.scale * 1.05,
            duration: 110,
            ease: 'Quad.easeOut',
          });
        });
        sprite.on('pointerout', () => {
          this.tweens.add({
            targets: sprite,
            scale: b.scale,
            duration: 130,
            ease: 'Quad.easeOut',
          });
        });
      }

      // Clean readable floating label pill beneath building base
      const labelBg = this.add.graphics().setDepth(b.y + 40);
      const labelText = this.add
        .text(b.x, b.y + 40, b.label, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#fffdf7',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(b.y + 41);

      const visual: BuildingVisual = {
        placement: b,
        sprite,
        ringGfx,
        labelBg,
        labelText,
        health: 'healthy',
        baseScale: b.scale,
      };
      this.buildings.set(b.id, visual);
      this.drawLabelPill(visual);
    }

    // Pipe burst alert badge (hidden until a water main bursts)
    this.createPipeBurstBadge();

    // Pre-create reusable snow particles
    for (let i = 0; i < 42; i++) {
      const flake = this.add
        .circle(
          Phaser.Math.Between(0, WORLD_W),
          Phaser.Math.Between(0, WORLD_H),
          Phaser.Math.Between(3, 6),
          0xffffff,
          0.85
        )
        .setDepth(650)
        .setVisible(false);
      this.snowFlakes.push({
        gfx: flake,
        vx: Phaser.Math.FloatBetween(-45, -15),
        vy: Phaser.Math.FloatBetween(65, 130),
      });
    }

    // Responsive camera framing
    this.updateCameraLayout();
    this.resizeHandler = () => this.updateCameraLayout();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.isReady = false;
    });

    if (this.pendingState) {
      this.syncState(this.pendingState.state, this.pendingState.metrics);
      this.pendingState = null;
    }
  }

  private createPipeBurstBadge(): void {
    const water = this.buildings.get('waterPipes');
    const bx = water ? water.placement.x - 85 : 1210;
    const by = water ? water.placement.y + 42 : 387;

    const container = this.add.container(bx, by).setDepth(700).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(0xdc2626, 0.96);
    bg.lineStyle(3, 0xffffff, 1);
    bg.fillRoundedRect(-86, -22, 172, 44, 14);
    bg.strokeRoundedRect(-86, -22, 172, 44, 14);

    const txt = this.add
      .text(0, 0, 'PIPE BURST!', {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '22px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);

    container.add([bg, txt]);
    this.pipeBurstBadge = container;
  }

  public updateCameraLayout(): void {
    if (!this.cameras?.main) return;
    const vw = this.scale.width;
    const vh = this.scale.height;

    // Minimum zoom that guarantees the 2048x1024 meadow background covers 100% of the viewport
    const coverZoom = Math.max(vw / WORLD_W, vh / WORLD_H);

    // Reserve space for right-side budget panel on desktop/landscape (> 640px)
    const panelWidth = vw > 900 ? 390 : vw > 640 ? 330 : 0;
    const usableW = Math.max(320, vw - panelWidth);
    const usableH = Math.max(260, vh - 56);

    const fitZoom = Math.min(usableW / 1280, usableH / 760);
    const zoom = Math.max(coverZoom, Math.min(1.05, fitZoom));

    this.cameras.main.setZoom(zoom);

    // Center the civic core at (865, 515) inside the open left area
    const offsetWorldX = (panelWidth * 0.48) / zoom;
    this.cameras.main.centerOn(865 + offsetWorldX, 515);
  }

  public syncState(state: SimState, metrics: BudgetMetrics): void {
    if (!this.isReady) {
      this.pendingState = { state, metrics };
      return;
    }

    this.currentSelectedDept = state.selectedDept;
    this.pipeBurstActive = state.pipeBurstActive;
    this.winterActive = state.winterSeverity === 'severe' || (state.winterSeverity === 'moderate' && state.year > 1);

    // Update each building's health state
    for (const dept of DEPARTMENTS) {
      const v = this.buildings.get(dept.id);
      if (v) {
        v.health = metrics.departmentHealth[dept.id];
        this.drawLabelPill(v);
      }
    }

    // Town hall reflects overall approval
    const th = this.buildings.get('townHall');
    if (th) {
      th.health = state.approval >= 65 ? 'healthy' : state.approval >= 42 ? 'strained' : 'critical';
      this.drawLabelPill(th);
    }

    // Residential neighborhoods reflect tax burden & approval
    const resHealth: BuildingHealth =
      state.salesTaxRate >= 6.5 || state.propertyTaxRate >= 2.2 || state.approval < 42
        ? 'critical'
        : state.salesTaxRate >= 5.5 || state.propertyTaxRate >= 1.9 || state.approval < 62
          ? 'strained'
          : 'healthy';
    for (const key of ['residential1', 'residential2']) {
      const rv = this.buildings.get(key);
      if (rv) {
        rv.health = resHealth;
        this.drawLabelPill(rv);
      }
    }

    if (this.pipeBurstBadge) {
      this.pipeBurstBadge.setVisible(this.pipeBurstActive);
    }
    if (this.winterTintOverlay) {
      const targetAlpha = state.winterSeverity === 'severe' ? 0.22 : state.winterSeverity === 'moderate' && state.year > 1 ? 0.1 : 0;
      this.tweens.add({
        targets: this.winterTintOverlay,
        alpha: targetAlpha,
        duration: 400,
      });
    }
    for (const f of this.snowFlakes) {
      f.gfx.setVisible(this.winterActive);
    }
  }

  private drawLabelPill(v: BuildingVisual): void {
    const g = v.labelBg;
    g.clear();
    const padX = 14;
    const w = Math.max(106, v.labelText.width + padX * 2 + 12);
    const h = 30;
    const cx = v.placement.x;
    const cy = v.placement.y + 42;

    const isSelected = Boolean(v.placement.deptId && v.placement.deptId === this.currentSelectedDept);
    const borderCol = isSelected ? 0xfacc15 : 0x16243d;
    const dotCol = v.health === 'healthy' ? 0x22c55e : v.health === 'strained' ? 0xf59e0b : 0xef4444;

    g.fillStyle(0x16243d, 0.9);
    g.lineStyle(isSelected ? 3 : 2, borderCol, 1);
    g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);
    g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);

    // Status dot on left of pill
    g.fillStyle(dotCol, 1);
    g.fillCircle(cx - w / 2 + 13, cy, 5.5);

    v.labelText.setPosition(cx + 6, cy);
  }

  public pulseBuilding(id: string): void {
    const v = this.buildings.get(id);
    if (!v) return;
    this.tweens.killTweensOf(v.sprite);
    this.tweens.add({
      targets: v.sprite,
      scaleX: v.baseScale * 1.09,
      scaleY: v.baseScale * 1.09,
      duration: 120,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  public celebrateYear(): void {
    for (const v of this.buildings.values()) {
      if (v.health === 'healthy') {
        this.pulseBuilding(v.placement.id);
      }
    }
  }

  public showResidentBubble(
    target: DepartmentId | 'residential' | 'townHall',
    text: string,
    tone: 'good' | 'warn' | 'bad'
  ): void {
    if (!this.isReady) return;

    const targetKey =
      target === 'residential'
        ? Math.random() < 0.5
          ? 'residential1'
          : 'residential2'
        : target;
    const b = this.buildings.get(targetKey);
    if (!b) return;

    // Keep at most 2 active speech bubbles so the map stays clean
    while (this.bubbles.length >= 2) {
      const oldest = this.bubbles.shift();
      oldest?.container.destroy();
    }

    const bx = Phaser.Math.Clamp(b.placement.x, 300, 1180);
    const by = Math.max(120, b.placement.y - 120);

    const container = this.add.container(bx, by).setDepth(900);
    const accent = tone === 'good' ? 0x16a34a : tone === 'warn' ? 0xd97706 : 0xdc2626;

    const txt = this.add
      .text(0, 0, text, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#16243d',
        wordWrap: { width: 280 },
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    const w = Math.max(170, txt.width + 32);
    const h = Math.max(46, txt.height + 24);

    const bg = this.add.graphics();
    bg.fillStyle(0xfffdf7, 0.98);
    bg.lineStyle(3, 0x16243d, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);

    // Colored top accent bar
    bg.fillStyle(accent, 1);
    bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 4, w - 16, 5, 3);

    // Speech bubble pointer triangle
    bg.fillStyle(0xfffdf7, 1);
    bg.fillTriangle(-10, h / 2 - 2, 10, h / 2 - 2, 0, h / 2 + 14);
    bg.lineStyle(3, 0x16243d, 1);
    bg.lineBetween(-10, h / 2, 0, h / 2 + 14);
    bg.lineBetween(10, h / 2, 0, h / 2 + 14);

    container.add([bg, txt]);
    container.setScale(0.3);
    this.tweens.add({
      targets: container,
      scale: 1,
      y: by - 10,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.bubbles.push({
      container,
      expiresAt: this.elapsedSec + 4.4,
    });
  }

  public stepSimulation(dtSec: number): void {
    this.elapsedSec += dtSec;

    // 1. Animate isometric status glows & pulsing warning rings beneath buildings
    for (const v of this.buildings.values()) {
      const g = v.ringGfx;
      g.clear();
      const cx = v.placement.x;
      const cy = v.placement.y + 8;
      const isSelected = Boolean(v.placement.deptId && v.placement.deptId === this.currentSelectedDept);

      const color = v.health === 'healthy' ? 0x22c55e : v.health === 'strained' ? 0xf59e0b : 0xef4444;
      const pulseSpeed = v.health === 'critical' ? 5.5 : v.health === 'strained' ? 3.2 : 1.8;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsedSec * pulseSpeed + cx * 0.01);

      const rx = 122 + (isSelected ? 12 : 0) + pulse * (v.health === 'critical' ? 14 : 6);
      const ry = rx * 0.52;

      // Soft ground status glow
      g.fillStyle(color, v.health === 'critical' ? 0.24 + pulse * 0.14 : 0.16 + pulse * 0.06);
      g.fillEllipse(cx, cy, rx * 2, ry * 2);

      // Crisp outer warning ring
      g.lineStyle(isSelected ? 5 : 3.5, color, 0.72 + pulse * 0.28);
      g.strokeEllipse(cx, cy, rx * 2, ry * 2);
    }

    // 2. Expire old speech bubbles smoothly
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (this.elapsedSec >= b.expiresAt) {
        b.container.destroy();
        this.bubbles.splice(i, 1);
      }
    }

    // 3. Winter storm snow drift
    if (this.winterActive) {
      for (const f of this.snowFlakes) {
        f.gfx.x += f.vx * dtSec;
        f.gfx.y += f.vy * dtSec;
        if (f.gfx.y > WORLD_H + 10) f.gfx.y = -10;
        if (f.gfx.x < -10) f.gfx.x = WORLD_W + 10;
      }
    }

    // 4. Pipe burst water geyser particles
    if (this.pipeBurstActive) {
      this.waterSpawnAccum += dtSec;
      const water = this.buildings.get('waterPipes');
      const gx = water ? water.placement.x - 95 : 1380;
      const gy = water ? water.placement.y + 82 : 445;

      while (this.waterSpawnAccum >= 0.055) {
        this.waterSpawnAccum -= 0.055;
        const drop = this.add.circle(gx, gy, Phaser.Math.Between(4, 7), 0x38bdf8, 0.92).setDepth(680);
        this.waterDrops.push({
          gfx: drop,
          vx: Phaser.Math.FloatBetween(-95, 95),
          vy: Phaser.Math.FloatBetween(-240, -140),
          life: 0,
          maxLife: Phaser.Math.FloatBetween(0.55, 0.9),
        });
      }

      if (this.pipeBurstBadge) {
        const s = 1 + 0.07 * Math.sin(this.elapsedSec * 7);
        this.pipeBurstBadge.setScale(s);
      }
    }

    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.life += dtSec;
      d.vy += 520 * dtSec;
      d.gfx.x += d.vx * dtSec;
      d.gfx.y += d.vy * dtSec;
      d.gfx.setAlpha(Math.max(0, 1 - d.life / d.maxLife));
      if (d.life >= d.maxLife) {
        d.gfx.destroy();
        this.waterDrops.splice(i, 1);
      }
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSimulation(dtSec);
  }
}

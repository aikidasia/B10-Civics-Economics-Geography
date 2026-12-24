import Phaser from 'phaser';
import { EconomySnapshot } from '../types';

interface SlotCoord {
  nx: number; // Normalized 0..1 inside island_diorama image
  ny: number;
  scale: number;
}

interface WorkerActor {
  sprite: Phaser.GameObjects.Image;
  idleTag: Phaser.GameObjects.Text;
  role: 'farm' | 'boat' | 'idle';
  homeX: number;
  homeY: number;
  phase: number;
}

const FARM_SLOTS: SlotCoord[] = [
  { nx: 0.25, ny: 0.24, scale: 0.34 },
  { nx: 0.32, ny: 0.27, scale: 0.34 },
  { nx: 0.21, ny: 0.32, scale: 0.36 },
  { nx: 0.29, ny: 0.35, scale: 0.36 },
  { nx: 0.37, ny: 0.36, scale: 0.35 },
  { nx: 0.24, ny: 0.42, scale: 0.37 },
  { nx: 0.33, ny: 0.44, scale: 0.37 },
  { nx: 0.41, ny: 0.44, scale: 0.35 },
];

const BOAT_SLOTS: SlotCoord[] = [
  { nx: 0.62, ny: 0.64, scale: 0.34 },
  { nx: 0.72, ny: 0.66, scale: 0.35 },
  { nx: 0.56, ny: 0.74, scale: 0.36 },
  { nx: 0.68, ny: 0.76, scale: 0.37 },
  { nx: 0.79, ny: 0.73, scale: 0.36 },
  { nx: 0.48, ny: 0.78, scale: 0.35 },
  { nx: 0.85, ny: 0.62, scale: 0.32 },
  { nx: 0.63, ny: 0.84, scale: 0.38 },
];

const SOLAR_SLOTS: SlotCoord[] = [
  { nx: 0.48, ny: 0.19, scale: 0.29 },
  { nx: 0.55, ny: 0.21, scale: 0.3 },
  { nx: 0.61, ny: 0.24, scale: 0.29 },
  { nx: 0.52, ny: 0.27, scale: 0.3 },
];

const LUXURY_SLOTS: SlotCoord[] = [
  { nx: 0.74, ny: 0.34, scale: 0.36 },
  { nx: 0.82, ny: 0.39, scale: 0.35 },
];

const SHIPYARD_SLOT: SlotCoord = { nx: 0.54, ny: 0.59, scale: 0.44 };

export class DioramaScene extends Phaser.Scene {
  private islandBg!: Phaser.GameObjects.Image;
  private oceanGraphics!: Phaser.GameObjects.Graphics;
  private waveSparkles: { x: number; y: number; phase: number; len: number }[] = [];
  private farmSprites: Phaser.GameObjects.Image[] = [];
  private boatSprites: Phaser.GameObjects.Image[] = [];
  private solarSprites: Phaser.GameObjects.Image[] = [];
  private luxurySprites: Phaser.GameObjects.Image[] = [];
  private shipyardSprite!: Phaser.GameObjects.Image;
  private workers: WorkerActor[] = [];
  private goldenAura!: Phaser.GameObjects.Arc;
  private clouds: Phaser.GameObjects.Ellipse[] = [];

  private latestState: EconomySnapshot | null = null;
  private elapsed = 0;
  private islandRect = { x: 0, y: 0, w: 800, h: 400, scale: 0.5 };
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'DioramaScene' });
  }

  public setReadyCallback(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  public preload(): void {
    this.load.image('island_bg', 'assets/backgrounds/island_diorama.png');
    this.load.image('crop_plot', 'assets/sprites/crop_plot.png');
    this.load.image('fishing_boat', 'assets/sprites/fishing_boat.png');
    this.load.image('solar_array', 'assets/sprites/solar_array.png');
    this.load.image('shipyard_dock', 'assets/sprites/shipyard_dock.png');
    this.load.image('luxury_villa', 'assets/sprites/luxury_villa.png');
    this.load.image('islander', 'assets/sprites/islander.png');
  }

  public create(): void {
    this.elapsed = 0;
    this.farmSprites = [];
    this.boatSprites = [];
    this.solarSprites = [];
    this.luxurySprites = [];
    this.workers = [];
    this.clouds = [];

    // Sparkling ocean backdrop fill
    this.oceanGraphics = this.add.graphics().setDepth(0);

    // Subtle sunlit golden expansion glow behind island
    this.goldenAura = this.add
      .circle(0, 0, 220, 0xffd54f, 0)
      .setDepth(1)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Main coastal island diorama artwork
    this.islandBg = this.add.image(0, 0, 'island_bg').setDepth(2);

    // Create wave sparkles
    this.waveSparkles = [];
    for (let i = 0; i < 28; i++) {
      this.waveSparkles.push({
        x: Math.random(),
        y: Math.random(),
        phase: Math.random() * Math.PI * 2,
        len: 12 + Math.random() * 20,
      });
    }

    // Create farm crop plots
    for (let i = 0; i < FARM_SLOTS.length; i++) {
      const sp = this.add.image(0, 0, 'crop_plot').setDepth(4 + i * 0.05);
      this.farmSprites.push(sp);
    }

    // Create solar arrays on the rocky ridge
    for (let i = 0; i < SOLAR_SLOTS.length; i++) {
      const sp = this.add.image(0, 0, 'solar_array').setDepth(5 + i * 0.05);
      this.solarSprites.push(sp);
    }

    // Create luxury artisan pavilions on the eastern meadow
    for (let i = 0; i < LUXURY_SLOTS.length; i++) {
      const sp = this.add
        .image(0, 0, 'luxury_villa')
        .setDepth(6 + i * 0.05)
        .setVisible(false);
      this.luxurySprites.push(sp);
    }

    // Create shipyard dock in the cove
    this.shipyardSprite = this.add
      .image(0, 0, 'shipyard_dock')
      .setDepth(7);

    // Create fishing boats in the harbor water
    for (let i = 0; i < BOAT_SLOTS.length; i++) {
      const sp = this.add.image(0, 0, 'fishing_boat').setDepth(8 + i * 0.05);
      this.boatSprites.push(sp);
    }

    // Create tiny animated islander workers
    for (let i = 0; i < 7; i++) {
      const sp = this.add
        .image(0, 0, 'islander')
        .setOrigin(0.5, 0.88)
        .setDepth(10 + i * 0.05);
      const idleTag = this.add
        .text(0, 0, 'Zzz', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#fff3c4',
          stroke: '#0b4f6c',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(15)
        .setVisible(false);
      this.workers.push({
        sprite: sp,
        idleTag,
        role: i < 4 ? 'farm' : 'boat',
        homeX: 0,
        homeY: 0,
        phase: i * 1.15,
      });
    }

    // Soft sunlit drifting clouds
    for (let i = 0; i < 3; i++) {
      const c = this.add
        .ellipse(
          100 + i * 260,
          70 + i * 48,
          130 + i * 24,
          36,
          0xffffff,
          0.22
        )
        .setDepth(14);
      this.clouds.push(c);
    }

    this.layoutDiorama(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    if (this.latestState) {
      this.syncEconomy(this.latestState);
    }

    this.onReadyCallback?.();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutDiorama(gameSize.width, gameSize.height);
  }

  private islandPoint(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.islandRect.x + (nx - 0.5) * this.islandRect.w,
      y: this.islandRect.y + (ny - 0.5) * this.islandRect.h,
    };
  }

  private layoutDiorama(vw: number, vh: number): void {
    const isPortrait = vw <= 720 && vh > vw;
    const isTitle = !this.latestState || this.latestState.screen === 'title';

    // Frame island nicely in left half during gameplay (or full center on title screen)
    const panelEl = document.getElementById('ppf-panel');
    const panelW =
      !isTitle && !isPortrait && panelEl
        ? Math.max(330, panelEl.getBoundingClientRect().width + 20)
        : Math.min(472, Math.max(350, vw * 0.4));
    const availW = isTitle
      ? vw * 0.96
      : isPortrait
        ? vw * 0.98
        : Math.max(260, vw - panelW);
    const availH = isTitle
      ? vh * 0.92
      : isPortrait
        ? vh * 0.44
        : vh * 0.88;

    const imgW = 2048;
    const imgH = 1024;
    const scaleMult = isTitle ? 1.04 : isPortrait ? 1.02 : 0.94;
    const scale = Math.min(availW / imgW, availH / imgH) * scaleMult;
    const cx = isTitle ? vw * 0.5 : isPortrait ? vw * 0.5 : availW * 0.5;
    const cy = isTitle ? vh * 0.52 : isPortrait ? vh * 0.24 : vh * 0.53;

    this.islandRect = {
      x: cx,
      y: cy,
      w: imgW * scale,
      h: imgH * scale,
      scale,
    };

    this.islandBg.setPosition(cx, cy).setScale(scale);
    this.goldenAura.setPosition(cx, cy).setRadius(this.islandRect.w * 0.46);

    const spriteScaleUnit = scale * 1.15;

    FARM_SLOTS.forEach((slot, i) => {
      const p = this.islandPoint(slot.nx, slot.ny);
      this.farmSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
    });

    SOLAR_SLOTS.forEach((slot, i) => {
      const p = this.islandPoint(slot.nx, slot.ny);
      this.solarSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
    });

    LUXURY_SLOTS.forEach((slot, i) => {
      const p = this.islandPoint(slot.nx, slot.ny);
      this.luxurySprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
    });

    const dockP = this.islandPoint(SHIPYARD_SLOT.nx, SHIPYARD_SLOT.ny);
    this.shipyardSprite
      .setPosition(dockP.x, dockP.y)
      .setScale(SHIPYARD_SLOT.scale * spriteScaleUnit);

    BOAT_SLOTS.forEach((slot, i) => {
      const p = this.islandPoint(slot.nx, slot.ny);
      this.boatSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
    });

    this.workers.forEach((w) => {
      w.sprite.setScale(0.24 * spriteScaleUnit);
    });

    if (this.latestState) {
      this.assignWorkerHomes(this.latestState);
    }
  }

  public syncEconomy(state: EconomySnapshot): void {
    const screenChanged =
      !this.latestState || this.latestState.screen !== state.screen;
    this.latestState = state;
    if (!this.islandBg) return;

    if (screenChanged) {
      this.layoutDiorama(this.scale.width, this.scale.height);
    }

    // Scale visible crop plots with current food output
    const foodRatio = Math.min(1, state.food / Math.max(1, state.maxFood));
    const activeFarms =
      state.food < 1 ? 0 : Math.max(1, Math.round(foodRatio * FARM_SLOTS.length));
    this.farmSprites.forEach((sp, i) => {
      const visible = i < activeFarms;
      sp.setVisible(visible);
      if (visible) {
        sp.setAlpha(state.utilization < 0.97 ? 0.85 : 1);
      }
    });

    // Scale visible boats with current boat output
    const boatRatio = Math.min(1, state.boats / Math.max(1, state.maxBoats));
    const activeBoats =
      state.boats < 0.3 ? 0 : Math.max(1, Math.round(boatRatio * BOAT_SLOTS.length));
    this.boatSprites.forEach((sp, i) => {
      sp.setVisible(i < activeBoats);
    });

    // Solar panels scale with utilization & tech upgrades
    const ownedTechs = state.techs.filter((t) => t.owned).length;
    const activeSolars = Math.min(SOLAR_SLOTS.length, 2 + Math.ceil(ownedTechs * 0.6));
    this.solarSprites.forEach((sp, i) => {
      sp.setVisible(i < activeSolars);
      sp.setAlpha(state.shockMult < 1 ? 0.65 : 1);
    });

    // Luxury artisan pavilions
    this.luxurySprites.forEach((sp) => {
      sp.setVisible(state.luxuryUnlocked);
    });

    // Golden frontier aura
    this.goldenAura.setFillStyle(
      0xffd54f,
      state.goldenFrontier ? 0.14 : 0
    );

    this.assignWorkerHomes(state);
  }

  private assignWorkerHomes(state: EconomySnapshot): void {
    const total = this.workers.length;
    const activeCount = Math.max(1, Math.round(total * state.utilization));
    const boatWorkers = Math.round(activeCount * state.allocation);
    const farmWorkers = activeCount - boatWorkers;

    let idleIdx = 0;
    this.workers.forEach((w, idx) => {
      if (idx < farmWorkers) {
        w.role = 'farm';
        const slot = FARM_SLOTS[idx % FARM_SLOTS.length];
        const p = this.islandPoint(slot.nx + 0.02, slot.ny + 0.03);
        w.homeX = p.x;
        w.homeY = p.y;
        w.idleTag.setVisible(false);
      } else if (idx < farmWorkers + boatWorkers) {
        w.role = 'boat';
        const boatIdx = idx - farmWorkers;
        const p = this.islandPoint(
          SHIPYARD_SLOT.nx - 0.05 + (boatIdx % 4) * 0.038,
          SHIPYARD_SLOT.ny + 0.01 + Math.floor(boatIdx / 4) * 0.03
        );
        w.homeX = p.x;
        w.homeY = p.y;
        w.idleTag.setVisible(false);
      } else {
        w.role = 'idle';
        // Resting along the sandy cove beach without overlapping
        const p = this.islandPoint(
          0.34 + idleIdx * 0.055,
          0.56 + (idleIdx % 2) * 0.03
        );
        idleIdx++;
        w.homeX = p.x;
        w.homeY = p.y;
        w.idleTag.setVisible(true);
      }
    });
  }

  public triggerExpansionVfx(label: string): void {
    if (!this.islandBg) return;
    const { x, y, w } = this.islandRect;
    const ring = this.add
      .circle(x, y, w * 0.18, 0xffd54f, 0.0)
      .setStrokeStyle(5, 0xffe066, 0.95)
      .setDepth(20);

    this.tweens.add({
      targets: ring,
      scale: 2.6,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    const banner = this.add
      .text(x, y - this.islandRect.h * 0.2, `✨ ${label}`, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '26px',
        color: '#fff9d6',
        stroke: '#0b4f6c',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(22);

    this.tweens.add({
      targets: banner,
      y: banner.y - 42,
      alpha: 0,
      duration: 1450,
      ease: 'Quad.easeOut',
      onComplete: () => banner.destroy(),
    });
  }

  public spawnCyclePopup(rpEarned: number, isEfficient: boolean): void {
    if (!this.islandBg || !this.latestState || this.latestState.screen !== 'playing') {
      return;
    }
    const p = this.islandPoint(0.5, 0.36);
    const text = isEfficient ? `+${rpEarned} RP ★` : `+${rpEarned} RP`;
    const color = isEfficient ? '#ffe382' : '#d7eff7';
    const popup = this.add
      .text(p.x, p.y, text, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '18px',
        color,
        stroke: '#0b4f6c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.tweens.add({
      targets: popup,
      y: popup.y - 36,
      alpha: 0,
      duration: 1050,
      ease: 'Quad.easeOut',
      onComplete: () => popup.destroy(),
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.elapsed += dt;

    // Draw ocean gradient & animated sparkles
    const vw = this.scale.width;
    const vh = this.scale.height;
    this.oceanGraphics.clear();
    this.oceanGraphics.fillGradientStyle(0x1692b3, 0x1692b3, 0x0d6f8e, 0x0d6f8e, 1);
    this.oceanGraphics.fillRect(0, 0, vw, vh);

    this.oceanGraphics.lineStyle(2, 0xcff5ff, 0.32);
    for (const s of this.waveSparkles) {
      const sx = ((s.x * vw + this.elapsed * 10) % (vw + 40)) - 20;
      const sy = s.y * vh;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.2 + s.phase);
      this.oceanGraphics.lineStyle(2, 0xe2fbff, 0.14 + pulse * 0.28);
      this.oceanGraphics.beginPath();
      this.oceanGraphics.moveTo(sx, sy);
      this.oceanGraphics.lineTo(sx + s.len, sy);
      this.oceanGraphics.strokePath();
    }

    // Gentle boat bobbing
    BOAT_SLOTS.forEach((slot, i) => {
      const sp = this.boatSprites[i];
      if (!sp.visible) return;
      const base = this.islandPoint(slot.nx, slot.ny);
      const bobY = Math.sin(this.elapsed * 2.4 + i * 1.1) * 3.5;
      const driftX = Math.cos(this.elapsed * 1.1 + i * 0.8) * 4;
      sp.setPosition(base.x + driftX, base.y + bobY);
      sp.setAngle(Math.sin(this.elapsed * 2.1 + i) * 2.5);
    });

    // Gentle worker movement & idle bubbles
    for (const w of this.workers) {
      if (w.role === 'idle') {
        w.sprite.setPosition(w.homeX, w.homeY);
        w.sprite.setAngle(0);
        w.idleTag.setPosition(
          w.homeX + 4,
          w.homeY - 26 + Math.sin(this.elapsed * 3 + w.phase) * 3
        );
      } else {
        const walkX = Math.sin(this.elapsed * 1.9 + w.phase) * 9;
        const hopY = Math.abs(Math.sin(this.elapsed * 5.2 + w.phase)) * -3.5;
        w.sprite.setPosition(w.homeX + walkX, w.homeY + hopY);
        w.sprite.setFlipX(Math.cos(this.elapsed * 1.9 + w.phase) < 0);
      }
    }

    // Drifting clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x += (12 + i * 5) * dt;
      if (c.x > vw + 120) c.x = -120;
    }

    // Pulse golden aura if expanded
    if (this.latestState?.goldenFrontier) {
      const a = 0.11 + 0.05 * Math.sin(this.elapsed * 2.4);
      this.goldenAura.setFillStyle(0xffd54f, a);
    }
  }
}

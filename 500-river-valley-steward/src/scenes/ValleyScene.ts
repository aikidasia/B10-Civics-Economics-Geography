import Phaser from 'phaser';
import { BUILDINGS, ERAS, GRID_COLS, GRID_ROWS, RIVER_CENTER_ROWS } from '../data';
import { ValleySimulation } from '../simulation';
import { BuildingId } from '../types';

const TILE_SIZE = 72;
const WORLD_W = GRID_COLS * TILE_SIZE;
const WORLD_H = GRID_ROWS * TILE_SIZE;

export class ValleyScene extends Phaser.Scene {
  private sim!: ValleySimulation;
  private onTileClick!: (col: number, row: number) => void;
  private onHoverTile!: (col: number | null, row: number | null) => void;

  private waterTileSprites: Array<{ sprite: Phaser.GameObjects.TileSprite; baseX: number; baseY: number }> = [];
  private waterScrollX = 0;
  private buildingSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private raftSprites: Map<number, Phaser.GameObjects.Image> = new Map();
  private smogGraphics!: Phaser.GameObjects.Graphics;
  private weatherGraphics!: Phaser.GameObjects.Graphics;
  private energyGraphics!: Phaser.GameObjects.Graphics;
  private hoverGraphics!: Phaser.GameObjects.Graphics;
  private atmosphereRect!: Phaser.GameObjects.Rectangle;
  private rainDrops: Array<{ x: number; y: number; len: number; speed: number }> = [];
  private hoverCol: number | null = null;
  private hoverRow: number | null = null;
  private resizeHandler: (() => void) | null = null;

  constructor() {
    super('ValleyScene');
  }

  setCallbacks(
    sim: ValleySimulation,
    onTileClick: (col: number, row: number) => void,
    onHoverTile: (col: number | null, row: number | null) => void
  ): void {
    this.sim = sim;
    this.onTileClick = onTileClick;
    this.onHoverTile = onHoverTile;
  }

  preload(): void {
    this.load.image('terrain_grass', 'assets/terrain_grass.png');
    this.load.image('terrain_highland', 'assets/terrain_highland.png');
    this.load.image('terrain_water', 'assets/terrain_water.png');

    this.load.image('paddy', 'assets/sprites/paddy.png');
    this.load.image('dyke', 'assets/sprites/dyke.png');
    this.load.image('village', 'assets/sprites/village.png');
    this.load.image('dock', 'assets/sprites/dock.png');
    this.load.image('raft', 'assets/sprites/raft.png');
    this.load.image('mill', 'assets/sprites/mill.png');
    this.load.image('greenroof', 'assets/sprites/greenroof.png');
    this.load.image('clinic', 'assets/sprites/clinic.png');
    this.load.image('waterworks', 'assets/sprites/waterworks.png');
    this.load.image('solar', 'assets/sprites/solar.png');
    this.load.image('civic_hub', 'assets/sprites/civic_hub.png');
  }

  create(): void {
    this.buildingSprites.clear();
    this.raftSprites.clear();
    this.hoverCol = null;
    this.hoverRow = null;

    // 1. Base seamless meadow grass across the entire valley
    this.add
      .tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 'terrain_grass')
      .setTileScale(0.28, 0.28)
      .setDepth(1);

    // 2. Render highland plateaus, fertile riverbanks, and animated river water tiles seamlessly
    const terrainGfx = this.add.graphics().setDepth(4);
    this.waterTileSprites = [];

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.sim.grid[r][c];
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;

        if (tile.terrain === 'highland') {
          this.add
            .tileSprite(cx, cy, TILE_SIZE + 1, TILE_SIZE + 1, 'terrain_highland')
            .setTileScale(0.26, 0.26)
            .setTilePosition(c * TILE_SIZE, r * TILE_SIZE)
            .setDepth(2);
          // Subtle warm ridge highlight
          terrainGfx.lineStyle(2, 0xe8c47a, 0.28);
          terrainGfx.strokeRect(c * TILE_SIZE + 1, r * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        } else if (tile.terrain === 'river') {
          const wts = this.add
            .tileSprite(cx, cy, TILE_SIZE + 2, TILE_SIZE + 2, 'terrain_water')
            .setTileScale(0.32, 0.32)
            .setTilePosition(c * TILE_SIZE, r * TILE_SIZE)
            .setDepth(3);
          this.waterTileSprites.push({ sprite: wts, baseX: c * TILE_SIZE, baseY: r * TILE_SIZE });

          // Soft recessed riverbank edge where river meets land
          terrainGfx.lineStyle(3, 0x164a4d, 0.45);
          if (r > 0 && this.sim.grid[r - 1][c].terrain !== 'river') {
            terrainGfx.lineBetween(c * TILE_SIZE, r * TILE_SIZE + 1, (c + 1) * TILE_SIZE, r * TILE_SIZE + 1);
          }
          if (r < GRID_ROWS - 1 && this.sim.grid[r + 1][c].terrain !== 'river') {
            terrainGfx.lineBetween(c * TILE_SIZE, (r + 1) * TILE_SIZE - 1, (c + 1) * TILE_SIZE, (r + 1) * TILE_SIZE - 1);
          }
        } else if (tile.terrain === 'bank') {
          // Fertile golden-loam riverbank tint & soft shoreline marker
          terrainGfx.fillStyle(0xd9c27a, 0.14);
          terrainGfx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }

        // Subtle atlas gridlines
        terrainGfx.lineStyle(1, 0x14261e, tile.terrain === 'river' ? 0.1 : 0.18);
        terrainGfx.strokeRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }

    // Ornate golden-teak atlas border around the valley map
    terrainGfx.lineStyle(5, 0xc89b4b, 0.85);
    terrainGfx.strokeRect(-2.5, -2.5, WORLD_W + 5, WORLD_H + 5);

    // 3. Clean-grid energy lines, hover highlight, smog clouds, monsoon rain, era atmosphere tint
    this.energyGraphics = this.add.graphics().setDepth(42);
    this.hoverGraphics = this.add.graphics().setDepth(45);
    this.smogGraphics = this.add.graphics().setDepth(55);
    this.weatherGraphics = this.add.graphics().setDepth(60);
    this.atmosphereRect = this.add
      .rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 0xffdca8, 0.05)
      .setDepth(65);

    // Pre-seed raindrop array
    this.rainDrops = [];
    for (let i = 0; i < 64; i++) {
      this.rainDrops.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        len: 12 + Math.random() * 14,
        speed: 380 + Math.random() * 200,
      });
    }

    // 4. Pointer interaction (click/tap and hover)
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const col = Math.floor(worldPt.x / TILE_SIZE);
      const row = Math.floor(worldPt.y / TILE_SIZE);
      if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
        if (col !== this.hoverCol || row !== this.hoverRow) {
          this.hoverCol = col;
          this.hoverRow = row;
          this.onHoverTile(col, row);
        }
      } else if (this.hoverCol !== null || this.hoverRow !== null) {
        this.hoverCol = null;
        this.hoverRow = null;
        this.onHoverTile(null, null);
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const col = Math.floor(worldPt.x / TILE_SIZE);
      const row = Math.floor(worldPt.y / TILE_SIZE);
      if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
        this.hoverCol = col;
        this.hoverRow = row;
        this.onTileClick(col, row);
      }
    });

    // 5. Responsive camera framing (called in create + on resize, cleaned up on shutdown)
    this.resizeHandler = () => this.layoutCamera();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }
    });

    this.layoutCamera();
    this.syncBuildings();
  }

  private layoutCamera(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const vw = this.scale.width;
    const vh = this.scale.height;

    // Reserve safe top & bottom breathing room for the HUD bars
    const topHudReserve = vh < 480 ? 58 : 82;
    const bottomHudReserve = vh < 480 ? 82 : 108;
    const availW = Math.max(240, vw - 24);
    const availH = Math.max(180, vh - topHudReserve - bottomHudReserve);

    const zoom = Math.min(availW / WORLD_W, availH / WORLD_H);
    cam.setZoom(zoom);

    // Offset camera vertically so the valley sits centered between top and bottom HUDs
    const verticalOffsetPx = (topHudReserve - bottomHudReserve) * 0.5;
    cam.centerOn(WORLD_W / 2, WORLD_H / 2 - verticalOffsetPx / zoom);
  }

  spawnFloatingText(col: number, row: number, text: string, color = '#f7f1e3'): void {
    const x = col * TILE_SIZE + TILE_SIZE / 2;
    const y = row * TILE_SIZE + TILE_SIZE * 0.25;
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#101d18',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(80);

    this.tweens.add({
      targets: label,
      y: y - 36,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private getRiverPoint(progress: number): { x: number; y: number } {
    const clamped = Phaser.Math.Clamp(progress, 0, 1);
    const fCol = clamped * (GRID_COLS - 1);
    const c0 = Math.floor(fCol);
    const c1 = Math.min(GRID_COLS - 1, c0 + 1);
    const t = fCol - c0;
    const r0 = RIVER_CENTER_ROWS[c0];
    const r1 = RIVER_CENTER_ROWS[c1];
    const rInterp = r0 + (r1 - r0) * t;
    return {
      x: fCol * TILE_SIZE + TILE_SIZE * 0.5,
      y: rInterp * TILE_SIZE + TILE_SIZE * 0.52,
    };
  }

  private syncBuildings(): void {
    const activeKeys = new Set<string>();
    const solarPositions: Array<{ x: number; y: number }> = [];
    const hubPositions: Array<{ x: number; y: number }> = [];

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.sim.grid[r][c];
        const key = `${c},${r}`;
        if (!tile.building) continue;

        activeKeys.add(key);
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;

        if (tile.building === 'solar') solarPositions.push({ x: cx, y: cy });
        if (tile.building === 'civic_hub') hubPositions.push({ x: cx, y: cy });

        let sprite = this.buildingSprites.get(key);
        const expectedTex = BUILDINGS[tile.building].spriteKey;

        if (!sprite || sprite.texture.key !== expectedTex) {
          if (sprite) sprite.destroy();
          sprite = this.add
            .image(cx, cy - 3, expectedTex)
            .setDisplaySize(TILE_SIZE * 1.12, TILE_SIZE * 1.12)
            .setDepth(10 + r * 2);
          this.buildingSprites.set(key, sprite);

          // Tactile build pop-in animation
          sprite.setScale(sprite.scaleX * 0.55);
          this.tweens.add({
            targets: sprite,
            displayWidth: TILE_SIZE * 1.12,
            displayHeight: TILE_SIZE * 1.12,
            duration: 240,
            ease: 'Back.easeOut',
          });
        }

        // Visual flood warning tint on unprotected flooded tiles
        if (tile.flooded) {
          sprite.setTint(0x7cc8ff);
        } else {
          sprite.clearTint();
        }
      }
    }

    // Remove demolished sprites
    for (const [key, sprite] of this.buildingSprites.entries()) {
      if (!activeKeys.has(key)) {
        sprite.destroy();
        this.buildingSprites.delete(key);
      }
    }

    // Render radiant Era 5 Clean-Grid solar energy lines between Solar Canopies and Civic Hubs
    this.energyGraphics.clear();
    if (solarPositions.length > 0 && (hubPositions.length > 0 || solarPositions.length > 1)) {
      const pulse = 0.35 + 0.25 * Math.sin(this.sim.elapsedTime * 3.5);
      this.energyGraphics.lineStyle(2.5, 0x7df5d4, pulse);
      for (const s of solarPositions) {
        for (const h of hubPositions) {
          this.energyGraphics.lineBetween(s.x, s.y - 8, h.x, h.y - 10);
        }
      }
      if (hubPositions.length === 0 && solarPositions.length > 1) {
        for (let i = 0; i < solarPositions.length - 1; i++) {
          this.energyGraphics.lineBetween(
            solarPositions[i].x,
            solarPositions[i].y - 8,
            solarPositions[i + 1].x,
            solarPositions[i + 1].y - 8
          );
        }
      }
    }
  }

  private syncRafts(): void {
    const aliveIds = new Set<number>();
    for (const raft of this.sim.rafts) {
      aliveIds.add(raft.id);
      const pos = this.getRiverPoint(raft.progress);
      const bobY = Math.sin(this.sim.elapsedTime * 4 + raft.id) * 2.5;
      let sprite = this.raftSprites.get(raft.id);
      if (!sprite) {
        sprite = this.add
          .image(pos.x, pos.y, 'raft')
          .setDisplaySize(TILE_SIZE * 0.92, TILE_SIZE * 0.92)
          .setDepth(35);
        this.raftSprites.set(raft.id, sprite);
      }
      sprite.setPosition(pos.x, pos.y + bobY);
    }

    for (const [id, sprite] of this.raftSprites.entries()) {
      if (!aliveIds.has(id)) {
        sprite.destroy();
        this.raftSprites.delete(id);
      }
    }
  }

  private drawHoverOverlay(): void {
    this.hoverGraphics.clear();
    if (this.hoverCol === null || this.hoverRow === null) return;
    const c = this.hoverCol;
    const r = this.hoverRow;
    const x = c * TILE_SIZE;
    const y = r * TILE_SIZE;

    let color = 0x48c98a;
    if (this.sim.selectedTool === 'demolish') {
      color = this.sim.grid[r][c].building ? 0xf0944d : 0x888888;
    } else if (this.sim.selectedTool === 'launch_raft') {
      color = 0x49c5d3;
    } else {
      const check = this.sim.canPlaceBuilding(c, r, this.sim.selectedTool as BuildingId);
      color = check.ok ? 0x48c98a : 0xe7695b;

      // Show dyke protection radius preview
      if (this.sim.selectedTool === 'dyke' && check.ok) {
        this.hoverGraphics.fillStyle(0x49c5d3, 0.16);
        for (let rr = Math.max(0, r - 2); rr <= Math.min(GRID_ROWS - 1, r + 2); rr++) {
          for (let cc = Math.max(0, c - 2); cc <= Math.min(GRID_COLS - 1, c + 2); cc++) {
            if (Math.abs(rr - r) + Math.abs(cc - c) <= 2) {
              this.hoverGraphics.fillRect(cc * TILE_SIZE + 2, rr * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            }
          }
        }
      }
    }

    this.hoverGraphics.fillStyle(color, 0.22);
    this.hoverGraphics.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    this.hoverGraphics.lineStyle(3, color, 0.92);
    this.hoverGraphics.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
  }

  private drawSmogAndWeather(dt: number): void {
    // 1. Drifting smog clouds
    this.smogGraphics.clear();
    if (this.sim.smogClouds.length > 0) {
      for (const cloud of this.sim.smogClouds) {
        const cx = cloud.x * WORLD_W;
        const cy = cloud.y * WORLD_H;
        const rad = cloud.radius * WORLD_W;
        this.smogGraphics.fillStyle(0x4b4642, cloud.alpha * 0.72);
        this.smogGraphics.fillCircle(cx, cy, rad);
        this.smogGraphics.fillStyle(0x635b52, cloud.alpha * 0.5);
        this.smogGraphics.fillCircle(cx + rad * 0.45, cy - rad * 0.15, rad * 0.75);
      }
    }

    // 2. Monsoon rain streaks & water surge sheen
    this.weatherGraphics.clear();
    if (this.sim.monsoonActive) {
      this.weatherGraphics.fillStyle(0x1b3a4b, 0.16);
      this.weatherGraphics.fillRect(0, 0, WORLD_W, WORLD_H);
      this.weatherGraphics.lineStyle(1.6, 0xbbeeff, 0.58);
      for (const drop of this.rainDrops) {
        drop.x -= drop.speed * 0.25 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > WORLD_H) {
          drop.y = -15;
          drop.x = Math.random() * (WORLD_W + 120);
        }
        this.weatherGraphics.lineBetween(drop.x, drop.y, drop.x - drop.len * 0.25, drop.y + drop.len);
      }
    }

    // 3. Era atmosphere tint evolution
    const eraDef = ERAS[this.sim.era];
    this.atmosphereRect.setFillStyle(eraDef.atmosphereTint, eraDef.atmosphereAlpha);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);

    // Gentle scrolling river current (faster during monsoon!)
    const flowSpeed = this.sim.monsoonActive ? 42 : 20;
    this.waterScrollX -= flowSpeed * dt;
    const waveY = Math.sin(this.sim.elapsedTime * 0.9) * 3.5;
    for (const entry of this.waterTileSprites) {
      entry.sprite.tilePositionX = entry.baseX + this.waterScrollX;
      entry.sprite.tilePositionY = entry.baseY + waveY;
    }

    this.syncBuildings();
    this.syncRafts();
    this.drawHoverOverlay();
    this.drawSmogAndWeather(dt);
  }
}

import Phaser from 'phaser';
import { AtlasAudio } from '../audio';
import { ADAPTATION_LIST, BIOMES } from '../data';
import { ClimateSimulation } from '../simulation';
import { AdaptationId, GRID_COLS, GRID_ROWS, TileData, ToolId } from '../types';

interface CloudPuff {
  x: number;
  y: number;
  row: number;
  speed: number;
  scale: number;
  alpha: number;
  moisture: number;
  raining: boolean;
}

interface SparkleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  radius: number;
}

interface AshParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
}

export interface SceneCallbacks {
  onHoverTile?: (tile: TileData | null) => void;
  onToast?: (message: string, kind: 'info' | 'success' | 'warn' | 'volcano') => void;
  onStatsChanged?: () => void;
}

export class AtlasScene extends Phaser.Scene {
  public sim!: ClimateSimulation;
  public audio!: AtlasAudio;
  public activeTool: ToolId = 'land';
  public isTitleScreen = true;

  private callbacks: SceneCallbacks = {};
  private oceanBg!: Phaser.GameObjects.TileSprite;
  private mapGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private latLabels: Phaser.GameObjects.Text[] = [];

  private spriteLayer!: Phaser.GameObjects.Container;
  private tileSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private mountainSprites: Map<string, Phaser.GameObjects.Image> = new Map();

  private clouds: CloudPuff[] = [];
  private sparkles: SparkleFx[] = [];
  private ashParticles: AshParticle[] = [];

  // Map layout metrics in screen space
  private mapX = 0;
  private mapY = 0;
  private tileW = 36;
  private tileH = 36;

  private hoveredCol = -1;
  private hoveredRow = -1;
  private isPointerDown = false;
  private lastPaintedKey = '';
  private animTime = 0;
  private needsTileRedraw = true;
  private resizeBound = false;

  constructor() {
    super({ key: 'AtlasScene' });
  }

  public bindDependencies(sim: ClimateSimulation, audio: AtlasAudio, callbacks: SceneCallbacks): void {
    this.sim = sim;
    this.audio = audio;
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('ocean_atlas', 'assets/backgrounds/ocean_atlas.png');
    this.load.image('mountain_peak', 'assets/sprites/mountain_peak.png');
    this.load.image('volcano_peak', 'assets/sprites/volcano_peak.png');
    for (const item of ADAPTATION_LIST) {
      this.load.image(item.spriteKey, item.spritePath);
    }
  }

  public create(): void {
    this.tileSprites.clear();
    this.mountainSprites.clear();
    this.latLabels = [];
    this.sparkles = [];
    this.ashParticles = [];
    this.hoveredCol = -1;
    this.hoveredRow = -1;
    this.isPointerDown = false;
    this.needsTileRedraw = true;

    // Seamless bathymetric ocean backdrop (power-of-two texture with hardware repeat)
    const w = this.scale.width;
    const h = this.scale.height;
    this.oceanBg = this.add.tileSprite(0, 0, w, h, 'ocean_atlas').setOrigin(0, 0).setDepth(0);
    this.oceanBg.setAlpha(0.95);

    this.mapGraphics = this.add.graphics().setDepth(2);
    this.spriteLayer = this.add.container(0, 0).setDepth(4);
    this.overlayGraphics = this.add.graphics().setDepth(6);
    this.fxGraphics = this.add.graphics().setDepth(8);

    // Create latitude guide labels
    const latDefs = [
      { row: 1, text: '65°N Polar' },
      { row: 4, text: '45°N Temp' },
      { row: 6, text: '23°N Tropic' },
      { row: 8, text: '0° Equator' },
      { row: 10, text: '23°S Tropic' },
      { row: 12, text: '45°S Temp' },
      { row: 14, text: '65°S Polar' },
    ];
    for (const ld of latDefs) {
      const txt = this.add
        .text(0, 0, ld.text, {
          fontFamily: 'AtlasBody, sans-serif',
          fontSize: '11px',
          color: ld.row === 8 ? '#f5c969' : '#7dd3fc',
          backgroundColor: 'rgba(7,19,38,0.68)',
          padding: { x: 4, y: 2 },
        })
        .setDepth(7)
        .setOrigin(0, 0.5)
        .setData('row', ld.row);
      this.latLabels.push(txt);
    }

    this.initClouds();
    this.layoutMap(w, h);
    this.syncSprites();

    // Pointer input
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.isTitleScreen) return;
      this.handlePointerMove(p.x, p.y);
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.isTitleScreen) return;
      this.audio.unlockAndStartBgm();
      this.isPointerDown = true;
      this.lastPaintedKey = '';
      this.handlePointerMove(p.x, p.y);
      this.applyActiveToolAt(this.hoveredCol, this.hoveredRow, false);
    });

    this.input.on('pointerup', () => {
      this.isPointerDown = false;
      this.lastPaintedKey = '';
    });

    this.input.on('gameout', () => {
      this.isPointerDown = false;
      this.hoveredCol = -1;
      this.hoveredRow = -1;
      this.callbacks.onHoverTile?.(null);
    });

    // Resize listener with shutdown cleanup
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutMap(gameSize.width, gameSize.height);
    };
    if (!this.resizeBound) {
      this.scale.on('resize', onResize);
      this.resizeBound = true;
      this.events.once('shutdown', () => {
        this.scale.off('resize', onResize);
        this.resizeBound = false;
      });
    }
  }

  public layoutMap(viewW: number, viewH: number): void {
    if (!this.oceanBg) return;
    this.oceanBg.setSize(viewW, viewH);

    // Reserve safe top & bottom margins for HUD bars
    const compact = viewH < 480 || viewW < 860;
    const topSafe = compact ? 50 : 62;
    const bottomSafe = compact ? 92 : 106;
    const sideSafe = compact ? 14 : 26;

    const availW = Math.max(200, viewW - sideSafe * 2);
    const availH = Math.max(160, viewH - topSafe - bottomSafe);

    const tileSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
    this.tileW = Math.max(12, tileSize);
    this.tileH = Math.max(12, tileSize);

    const mapTotalW = this.tileW * GRID_COLS;
    const mapTotalH = this.tileH * GRID_ROWS;
    this.mapX = Math.floor((viewW - mapTotalW) * 0.5);
    this.mapY = Math.floor(topSafe + (availH - mapTotalH) * 0.5);

    // Position latitude labels along left edge of map
    for (const lbl of this.latLabels) {
      const row = lbl.getData('row') as number;
      const y = this.mapY + row * this.tileH;
      lbl.setPosition(Math.max(6, this.mapX + 4), y);
      lbl.setVisible(this.tileW >= 18);
    }

    this.needsTileRedraw = true;
    this.repositionSprites();
  }

  public markDirty(): void {
    this.needsTileRedraw = true;
    this.syncSprites();
  }

  public spawnBiomeSparkle(tile: TileData): void {
    const cx = this.mapX + (tile.col + 0.5) * this.tileW;
    const cy = this.mapY + (tile.row + 0.5) * this.tileH;
    const colInt = BIOMES[tile.biome].contourInt;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 16 + Math.random() * 28;
      this.sparkles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 6,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4,
        color: colInt,
        radius: 2 + Math.random() * 2,
      });
    }
  }

  public spawnAdaptationSparkle(col: number, row: number, thriving: boolean): void {
    const cx = this.mapX + (col + 0.5) * this.tileW;
    const cy = this.mapY + (row + 0.5) * this.tileH;
    const color = thriving ? 0x4ade80 : 0xfbbf24;
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 44;
      this.sparkles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        color,
        radius: 2.2 + Math.random() * 2.5,
      });
    }
  }

  private initClouds(): void {
    this.clouds = [];
    for (let i = 0; i < 34; i++) {
      const row = Math.floor((i / 34) * GRID_ROWS);
      this.clouds.push({
        x: Math.random() * GRID_COLS,
        y: row + 0.2 + Math.random() * 0.6,
        row,
        speed: 0.65 + Math.random() * 0.55,
        scale: 0.7 + Math.random() * 0.6,
        alpha: 0.35 + Math.random() * 0.3,
        moisture: 0.8,
        raining: false,
      });
    }
  }

  private screenToGrid(sx: number, sy: number): { col: number; row: number } | null {
    const col = Math.floor((sx - this.mapX) / this.tileW);
    const row = Math.floor((sy - this.mapY) / this.tileH);
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return { col, row };
  }

  private handlePointerMove(sx: number, sy: number): void {
    const cell = this.screenToGrid(sx, sy);
    if (!cell) {
      this.hoveredCol = -1;
      this.hoveredRow = -1;
      this.callbacks.onHoverTile?.(null);
      return;
    }

    this.hoveredCol = cell.col;
    this.hoveredRow = cell.row;
    const tile = this.sim.getTile(cell.col, cell.row);
    this.callbacks.onHoverTile?.(tile);

    if (this.isPointerDown) {
      const isDragTool =
        this.activeTool === 'land' ||
        this.activeTool === 'ocean' ||
        this.activeTool === 'mountain' ||
        this.activeTool === 'warm_current' ||
        this.activeTool === 'cold_current';
      if (isDragTool) {
        this.applyActiveToolAt(cell.col, cell.row, true);
      }
    }
  }

  private applyActiveToolAt(col: number, row: number, isDrag: boolean): void {
    if (col < 0 || row < 0) return;
    const key = `${col},${row}`;
    if (isDrag && this.lastPaintedKey === key) return;
    this.lastPaintedKey = key;

    let changed = false;
    switch (this.activeTool) {
      case 'inspect':
        this.audio.play('click', { volume: 0.35 });
        return;
      case 'land':
        changed = this.sim.paintLand(col, row);
        if (changed) this.audio.play('sculpt', { volume: 0.45 });
        break;
      case 'ocean':
        changed = this.sim.paintOcean(col, row);
        if (changed) this.audio.play('sculpt', { volume: 0.35 });
        break;
      case 'mountain':
        changed = this.sim.paintMountain(col, row);
        if (changed) this.audio.play('sculpt', { volume: 0.55 });
        break;
      case 'warm_current':
        changed = this.sim.paintCurrent(col, row, 'warm');
        if (changed) this.audio.play('whoosh', { volume: 0.45 });
        break;
      case 'cold_current':
        changed = this.sim.paintCurrent(col, row, 'cold');
        if (changed) this.audio.play('whoosh', { volume: 0.45 });
        break;
      case 'wind_flip': {
        const band = this.sim.flipWindBand(row);
        const arrow = band.dir === 1 ? 'West → East' : 'East → West';
        this.audio.play('whoosh', { volume: 0.55 });
        this.callbacks.onToast?.(`Flipped ${band.name} to blow ${arrow}.`, 'info');
        changed = true;
        break;
      }
      default: {
        // Human adaptation (Housing or Crop)
        const res = this.sim.placeAdaptation(col, row, this.activeTool as AdaptationId);
        if (res.status === 'invalid') {
          this.audio.play('mismatch', { volume: 0.45 });
          this.callbacks.onToast?.(res.message, 'warn');
        } else if (res.status === 'thriving') {
          this.audio.play('adapt', { volume: 0.6 });
          this.spawnAdaptationSparkle(col, row, true);
          this.callbacks.onToast?.(res.message, 'success');
          changed = true;
        } else if (res.status === 'compatible') {
          this.audio.play('chime', { volume: 0.45 });
          this.spawnAdaptationSparkle(col, row, false);
          this.callbacks.onToast?.(res.message, 'info');
          changed = true;
        } else {
          this.audio.play('mismatch', { volume: 0.5 });
          this.callbacks.onToast?.(res.message, 'warn');
          changed = true;
        }
        break;
      }
    }

    if (changed) {
      this.needsTileRedraw = true;
      this.syncSprites();
      this.callbacks.onStatsChanged?.();
      const tile = this.sim.getTile(col, row);
      this.callbacks.onHoverTile?.(tile);
    }
  }

  public syncSprites(): void {
    if (!this.spriteLayer) return;

    const neededMountains = new Set<string>();
    const neededAdaptations = new Set<string>();

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.sim.tiles[r][c];
        const key = `${c},${r}`;

        // Mountain or Volcano raster sprite
        if (t.isLand && (t.elevation >= 2 || t.isVolcano)) {
          neededMountains.add(key);
          const texKey = t.isVolcano ? 'volcano_peak' : 'mountain_peak';
          let spr = this.mountainSprites.get(key);
          if (!spr) {
            spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.56);
            this.spriteLayer.add(spr);
            this.mountainSprites.set(key, spr);
          } else if (spr.texture.key !== texKey) {
            spr.setTexture(texKey);
          }
          spr.setData('elev', t.elevation);
          spr.setData('col', c);
          spr.setData('row', r);
          spr.setDepth(r * 2);
        }

        // Adaptation (Housing / Crop) raster sprite
        if (t.isLand && t.adaptation) {
          neededAdaptations.add(key);
          const texKey = t.adaptation;
          let spr = this.tileSprites.get(key);
          if (!spr) {
            spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.54);
            this.spriteLayer.add(spr);
            this.tileSprites.set(key, spr);
          } else if (spr.texture.key !== texKey) {
            spr.setTexture(texKey);
          }
          spr.setData('col', c);
          spr.setData('row', r);
          spr.setDepth(r * 2 + 1);
        }
      }
    }

    // Remove stale sprites
    for (const [key, spr] of this.mountainSprites.entries()) {
      if (!neededMountains.has(key)) {
        spr.destroy();
        this.mountainSprites.delete(key);
      }
    }
    for (const [key, spr] of this.tileSprites.entries()) {
      if (!neededAdaptations.has(key)) {
        spr.destroy();
        this.tileSprites.delete(key);
      }
    }

    this.repositionSprites();
  }

  private repositionSprites(): void {
    const baseScale = this.tileW / 256;
    for (const spr of this.mountainSprites.values()) {
      const c = spr.getData('col') as number;
      const r = spr.getData('row') as number;
      const elev = (spr.getData('elev') as number) || 2;
      const scaleMult = elev >= 3 ? 1.18 : 0.96;
      spr.setPosition(
        this.mapX + (c + 0.5) * this.tileW,
        this.mapY + (r + 0.5) * this.tileH,
      );
      spr.setScale(baseScale * scaleMult);
    }

    for (const spr of this.tileSprites.values()) {
      const c = spr.getData('col') as number;
      const r = spr.getData('row') as number;
      spr.setPosition(
        this.mapX + (c + 0.5) * this.tileW,
        this.mapY + (r + 0.5) * this.tileH,
      );
      spr.setScale(baseScale * 0.92);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.animTime += dt;

    // Gentle bathymetric drift on ocean background
    if (this.oceanBg) {
      this.oceanBg.tilePositionX += dt * 4;
      this.oceanBg.tilePositionY += dt * 1.2;
    }

    this.sim.step(dt);

    if (this.needsTileRedraw) {
      this.drawTerrainLayer();
      this.needsTileRedraw = false;
    }

    this.updateClouds(dt);
    this.updateEffects(dt);
    this.drawDynamicOverlays();
  }

  private drawTerrainLayer(): void {
    const g = this.mapGraphics;
    g.clear();

    const tw = this.tileW;
    const th = this.tileH;

    // Outer luminous atlas frame
    g.lineStyle(1.5, 0x5ce1e6, 0.35);
    g.strokeRoundedRect(this.mapX - 2, this.mapY - 2, GRID_COLS * tw + 4, GRID_ROWS * th + 4, 8);

    // Subtle grid hairlines over ocean
    g.lineStyle(1, 0x38bdf8, 0.08);
    for (let c = 1; c < GRID_COLS; c++) {
      g.lineBetween(this.mapX + c * tw, this.mapY, this.mapX + c * tw, this.mapY + GRID_ROWS * th);
    }
    for (let r = 1; r < GRID_ROWS; r++) {
      g.lineBetween(this.mapX, this.mapY + r * th, this.mapX + GRID_COLS * tw, this.mapY + r * th);
    }

    // Pass 1: Glowing continental coastal shelf halo under land tiles
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.sim.tiles[r][c];
        if (!t.isLand) continue;
        const x = this.mapX + c * tw;
        const y = this.mapY + r * th;
        g.fillStyle(0x38bdf8, 0.22);
        g.fillRoundedRect(x - 3, y - 3, tw + 6, th + 6, 7);
      }
    }

    // Pass 2: Color-coded Köppen biome landmasses + crisp elevation contours
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.sim.tiles[r][c];
        if (!t.isLand) continue;
        const x = this.mapX + c * tw;
        const y = this.mapY + r * th;
        const bDef = BIOMES[t.biome];

        g.fillStyle(bDef.colorInt, 0.96);
        g.fillRoundedRect(x + 0.5, y + 0.5, tw - 1, th - 1, 5);

        // Luminous contour highlight ring
        g.lineStyle(1.1, bDef.contourInt, 0.42);
        g.strokeRoundedRect(x + 2, y + 2, tw - 4, th - 4, 4);

        // Subtle windward moisture sheen or rain shadow desert ripple
        if (t.isWindward) {
          g.lineStyle(1.2, 0x67e8f9, 0.5);
          g.strokeRoundedRect(x + 3.5, y + 3.5, tw - 7, th - 7, 3);
        } else if (t.isRainShadow) {
          g.lineStyle(1.1, 0xfde68a, 0.42);
          g.lineBetween(x + 5, y + th * 0.65, x + tw - 5, y + th * 0.65);
        }
      }
    }
  }

  private updateClouds(dt: number): void {
    const stepMult = this.sim.paused ? 0.15 : 1;
    for (const cl of this.clouds) {
      const colIdx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(cl.x)));
      const rowIdx = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(cl.y)));
      const dir = this.sim.getEffectiveWindDir(rowIdx, colIdx);
      cl.x += dir * cl.speed * dt * stepMult;
      if (cl.x < 0) cl.x += GRID_COLS;
      if (cl.x >= GRID_COLS) cl.x -= GRID_COLS;

      const tile = this.sim.getTile(colIdx, rowIdx);
      if (tile) {
        cl.moisture = tile.moisture;
        cl.raining = tile.isLand && (tile.isWindward || tile.rainMm > 1400);
        // Clouds thin out dramatically in arid rain shadows!
        const targetAlpha = tile.isRainShadow ? 0.12 : tile.isWindward ? 0.72 : 0.44;
        cl.alpha += (targetAlpha - cl.alpha) * Math.min(1, dt * 3);
      }
    }
  }

  private updateEffects(dt: number): void {
    // Sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }

    // Volcanic ash plume particles
    if (this.sim.volcano.active && !this.sim.paused) {
      const vx = this.mapX + (this.sim.volcano.col + 0.5) * this.tileW;
      const vy = this.mapY + (this.sim.volcano.row + 0.5) * this.tileH;
      if (this.ashParticles.length < 70 && Math.random() < 0.75) {
        const windDir = this.sim.getWindBandForRow(this.sim.volcano.row).dir;
        this.ashParticles.push({
          x: vx + (Math.random() - 0.5) * this.tileW * 0.4,
          y: vy + (Math.random() - 0.5) * this.tileH * 0.4,
          vx: windDir * (20 + Math.random() * 42) + (Math.random() - 0.5) * 24,
          vy: -14 + (Math.random() - 0.5) * 32,
          life: 0,
          maxLife: 1.6 + Math.random() * 1.4,
          radius: this.tileW * (0.32 + Math.random() * 0.45),
        });
      }
    }

    for (let i = this.ashParticles.length - 1; i >= 0; i--) {
      const p = this.ashParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.radius += dt * 7;
      if (p.life >= p.maxLife) {
        this.ashParticles.splice(i, 1);
      }
    }
  }

  private drawDynamicOverlays(): void {
    const g = this.overlayGraphics;
    const fx = this.fxGraphics;
    g.clear();
    fx.clear();

    const tw = this.tileW;
    const th = this.tileH;
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.2);

    // 1. Latitude band guide lines (Equator emphasized in gold)
    const guideRows = [2, 5, 8, 11, 14];
    for (const r of guideRows) {
      const y = this.mapY + r * th;
      const isEq = r === 8;
      g.lineStyle(isEq ? 1.5 : 1, isEq ? 0xf5c969 : 0x7dd3fc, isEq ? 0.45 : 0.18);
      g.lineBetween(this.mapX, y, this.mapX + GRID_COLS * tw, y);
    }

    // 2. Prevailing wind direction arrows per latitude band
    for (const band of this.sim.windBands) {
      const midRow = (band.startRow + band.endRow + 1) * 0.5;
      const y = this.mapY + midRow * th;
      const dir = band.dir;
      const drift = ((this.animTime * 18) % (tw * 4)) * dir;
      g.lineStyle(1.4, 0xbae6fd, 0.34);
      for (let c = 2; c < GRID_COLS - 1; c += 5) {
        const x = this.mapX + c * tw + drift * 0.25;
        const len = Math.max(8, tw * 0.42);
        const x0 = x - (len * 0.5) * dir;
        const x1 = x + (len * 0.5) * dir;
        g.lineBetween(x0, y, x1, y);
        g.lineBetween(x1, y, x1 - 4 * dir, y - 3.5);
        g.lineBetween(x1, y, x1 - 4 * dir, y + 3.5);
      }
    }

    // 3. Glowing Warm & Cold Ocean Current Ribbons (connected stream + animated chevrons)
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.sim.tiles[r][c];
        if (t.isLand || t.current === 'none') continue;
        const cx = this.mapX + (c + 0.5) * tw;
        const cy = this.mapY + (r + 0.5) * th;
        const isWarm = t.current === 'warm';
        const color = isWarm ? 0xff7b54 : 0x38bdf8;
        const coreColor = isWarm ? 0xfde68a : 0xe0f2fe;

        // Connect ribbon smoothly to right, down, and diagonal neighbors of same current type
        const neighbors: Array<[number, number]> = [[1, 0], [0, 1], [1, 1], [-1, 1]];
        for (const [dc, dr] of neighbors) {
          const n = this.sim.getTile(c + dc, r + dr);
          if (n && !n.isLand && n.current === t.current) {
            const nx = this.mapX + (n.col + 0.5) * tw;
            const ny = this.mapY + (n.row + 0.5) * th;
            g.lineStyle(tw * 0.44, color, 0.26 + pulse * 0.1);
            g.lineBetween(cx, cy, nx, ny);
            g.lineStyle(2.2, coreColor, 0.55);
            g.lineBetween(cx, cy, nx, ny);
          }
        }

        // Soft glowing ribbon node aura
        g.fillStyle(color, 0.28 + pulse * 0.14);
        g.fillCircle(cx, cy, tw * 0.42);

        // Animated flow chevron inside current tile
        const wave = Math.sin(this.animTime * 4 + c * 0.7 + r * 0.5) * 2.5;
        g.lineStyle(2, coreColor, 0.85);
        g.lineBetween(cx - tw * 0.2, cy + wave, cx + tw * 0.16, cy + wave);
        g.lineBetween(cx + tw * 0.16, cy + wave, cx + tw * 0.04, cy + wave - 3.5);
        g.lineBetween(cx + tw * 0.16, cy + wave, cx + tw * 0.04, cy + wave + 3.5);
      }
    }

    // 4. Adaptation Status Rings (Thriving Emerald / Stressed Amber)
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.sim.tiles[r][c];
        if (!t.isLand || !t.adaptation) continue;
        const cx = this.mapX + (c + 0.5) * tw;
        const cy = this.mapY + (r + 0.5) * th;

        if (t.adaptationStatus === 'thriving') {
          g.lineStyle(2, 0x4ade80, 0.55 + pulse * 0.35);
          g.strokeCircle(cx, cy, tw * 0.44);
        } else if (t.adaptationStatus === 'compatible') {
          g.lineStyle(1.6, 0x7dd3fc, 0.6);
          g.strokeCircle(cx, cy, tw * 0.42);
        } else if (t.adaptationStatus === 'stressed') {
          g.lineStyle(2.2, 0xfbbf24, 0.45 + pulse * 0.5);
          g.strokeCircle(cx, cy, tw * 0.45);
        }
      }
    }

    // 5. Animated Moisture Clouds & Orographic Rain Streaks
    for (const cl of this.clouds) {
      const px = this.mapX + cl.x * tw;
      const py = this.mapY + cl.y * th;
      const rad = tw * 0.28 * cl.scale;
      const cloudColor = cl.raining ? 0xbae6fd : 0xf0f9ff;

      fx.fillStyle(cloudColor, cl.alpha);
      fx.fillCircle(px - rad * 0.55, py, rad * 0.78);
      fx.fillCircle(px + rad * 0.45, py + 1, rad * 0.72);
      fx.fillCircle(px, py - rad * 0.32, rad * 0.85);

      if (cl.raining) {
        fx.lineStyle(1.2, 0x38bdf8, 0.72);
        const dropOffset = (this.animTime * 28) % 8;
        fx.lineBetween(px - 4, py + rad * 0.4 + dropOffset * 0.4, px - 6, py + rad * 0.9 + dropOffset * 0.4);
        fx.lineBetween(px + 3, py + rad * 0.5 + dropOffset * 0.5, px + 1, py + rad * 1.0 + dropOffset * 0.5);
      }
    }

    // 6. Volcanic Ash Plume & Cooling Aura
    if (this.sim.volcano.active) {
      const vx = this.mapX + (this.sim.volcano.col + 0.5) * tw;
      const vy = this.mapY + (this.sim.volcano.row + 0.5) * th;
      const auraRad = this.sim.volcano.plumeRadius * tw * 0.85;
      fx.fillStyle(0x1e293b, 0.22);
      fx.fillCircle(vx, vy, auraRad);
      fx.lineStyle(2, 0xff7b54, 0.45 + pulse * 0.4);
      fx.strokeCircle(vx, vy, tw * (0.65 + pulse * 0.25));
    }

    for (const p of this.ashParticles) {
      const alpha = (1 - p.life / p.maxLife) * 0.48;
      fx.fillStyle(0x475569, alpha);
      fx.fillCircle(p.x, p.y, p.radius);
    }

    // 7. Sparkle Foliage Particles
    for (const s of this.sparkles) {
      const alpha = 1 - s.life / s.maxLife;
      fx.fillStyle(s.color, alpha);
      fx.fillCircle(s.x, s.y, s.radius * (0.6 + alpha * 0.5));
    }

    // 8. Hovered Tile Gold Cartographic Reticle
    if (!this.isTitleScreen && this.hoveredCol >= 0 && this.hoveredRow >= 0) {
      const hx = this.mapX + this.hoveredCol * tw;
      const hy = this.mapY + this.hoveredRow * th;
      fx.lineStyle(2, 0xf5c969, 0.95);
      fx.strokeRoundedRect(hx + 1, hy + 1, tw - 2, th - 2, 5);
    }
  }
}

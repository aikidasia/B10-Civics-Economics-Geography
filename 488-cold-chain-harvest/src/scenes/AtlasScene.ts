import Phaser from 'phaser';
import {
  BUILDING_CONFIG,
  CENTER_X,
  CENTER_Y,
  GRID_SIZE,
  RING_CONFIG,
  type DeliveryPopup,
  type TileData,
  type ToolType,
} from '../types';
import type { GameSimulation } from '../simulation';

interface VehicleVisual {
  sprite: Phaser.GameObjects.Image;
  lastMode: 'truck' | 'rail';
}

interface PopupVisual {
  container: Phaser.GameObjects.Container;
  id: number;
}

export class AtlasScene extends Phaser.Scene {
  public sim!: GameSimulation;
  public selectedTool: ToolType = 'dairy';
  public onHoverInfo?: (html: string | null) => void;
  public onFirstGesture?: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private railGraphics!: Phaser.GameObjects.Graphics;
  private vehicleBarGraphics!: Phaser.GameObjects.Graphics;
  private hoverGraphics!: Phaser.GameObjects.Graphics;

  private tileSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private vehicleVisuals: Map<number, VehicleVisual> = new Map();
  private popupVisuals: Map<number, PopupVisual> = new Map();
  private ringLabels: Phaser.GameObjects.Text[] = [];

  private boardX = 0;
  private boardY = 0;
  private tileSize = 60;
  private hoverTile: { gx: number; gy: number } | null = null;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private tileUpdatedHandler?: (tile: TileData) => void;
  private popupHandler?: (popup: DeliveryPopup) => void;
  private lastDroughtVisual = false;

  constructor() {
    super('AtlasScene');
  }

  public preload(): void {
    this.load.image('atlas_map', 'assets/backgrounds/atlas_map.png');
    this.load.image('metropolis', 'assets/sprites/metropolis.png');
    this.load.image('dairy_farm', 'assets/sprites/dairy_farm.png');
    this.load.image('grain_farm', 'assets/sprites/grain_farm.png');
    this.load.image('cold_hub', 'assets/sprites/cold_hub.png');
    this.load.image('farm_truck', 'assets/sprites/farm_truck.png');
    this.load.image('railcar', 'assets/sprites/railcar.png');
  }

  public create(): void {
    this.tileSprites.clear();
    this.vehicleVisuals.clear();
    this.popupVisuals.clear();
    this.ringLabels = [];
    this.hoverTile = null;

    // 1. Background illustrated-atlas map
    this.bgImage = this.add.image(0, 0, 'atlas_map').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Layered graphics for grid, rings, chill auras, rails, vehicles, and hover
    this.gridGraphics = this.add.graphics().setDepth(2);
    this.railGraphics = this.add.graphics().setDepth(4);
    this.overlayGraphics = this.add.graphics().setDepth(12);
    this.vehicleBarGraphics = this.add.graphics().setDepth(22);
    this.hoverGraphics = this.add.graphics().setDepth(24);

    // 3. Concentric Von Thünen ring labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'AtlasSerif, serif',
      fontSize: '12px',
      color: '#3a291a',
      backgroundColor: '#f6eedce6',
      padding: { x: 6, y: 2 },
    };
    const texts = [
      'INNER RING · HIGH RENT ($16)',
      'MIDDLE RING · MIXED ($9)',
      'OUTER RING · LOW RENT ($4)',
    ];
    for (const txt of texts) {
      const t = this.add.text(0, 0, txt, labelStyle).setOrigin(0.5, 0.5).setDepth(14);
      this.ringLabels.push(t);
    }

    // 4. Layout & sync existing tiles
    this.layoutBoard(this.scale.width, this.scale.height);
    this.syncAllTileSprites();

    // 5. Pointer input (hover + click/tap to build)
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const cell = this.screenToGrid(pointer.x, pointer.y);
      this.hoverTile = cell;
      this.emitHoverTooltip();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.onFirstGesture?.();
      const cell = this.screenToGrid(pointer.x, pointer.y);
      if (!cell) return;
      this.hoverTile = cell;
      if (this.sim.screen === 'playing') {
        const placed = this.sim.placeTool(cell.gx, cell.gy, this.selectedTool);
        if (placed) {
          this.syncAllTileSprites();
          this.emitHoverTooltip();
        }
      }
    });

    // 6. Listen to simulation events
    this.tileUpdatedHandler = () => {
      this.syncAllTileSprites();
    };
    this.popupHandler = (popup: DeliveryPopup) => {
      this.spawnPopupVisual(popup);
    };
    this.sim.on('tileUpdated', this.tileUpdatedHandler);
    this.sim.on('popup', this.popupHandler);

    // 7. Resize listener
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutBoard(gameSize.width, gameSize.height);
      this.syncAllTileSprites();
    };
    this.scale.on('resize', this.resizeHandler);

    // 8. Cleanup on shutdown
    this.events.once('shutdown', () => {
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
      if (this.tileUpdatedHandler) this.sim.off('tileUpdated', this.tileUpdatedHandler);
      if (this.popupHandler) this.sim.off('popup', this.popupHandler);
    });
  }

  public setSelectedTool(tool: ToolType): void {
    this.selectedTool = tool;
    this.emitHoverTooltip();
  }

  public refreshBoardAfterReset(): void {
    for (const v of this.vehicleVisuals.values()) v.sprite.destroy();
    this.vehicleVisuals.clear();
    for (const p of this.popupVisuals.values()) p.container.destroy();
    this.popupVisuals.clear();
    this.syncAllTileSprites();
  }

  private layoutBoard(width: number, height: number): void {
    // Cover viewport with atlas_map.png
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(bgScale);

    // Reserve safe margins for top HUD (+ shock banner) and bottom dock (+ info strip)
    const compact = height <= 460;
    const topSafe = compact ? 52 : 122;
    const bottomSafe = compact ? 62 : 124;
    const sideSafe = 24;

    const availW = Math.max(240, width - sideSafe * 2);
    const availH = Math.max(220, height - topSafe - bottomSafe);
    this.tileSize = Math.floor(Math.min(availW, availH) / GRID_SIZE);
    const boardPx = this.tileSize * GRID_SIZE;
    this.boardX = Math.floor((width - boardPx) * 0.5);
    this.boardY = Math.floor(topSafe + (availH - boardPx) * 0.5);

    // Position concentric ring labels along top of each ring
    const centerPx = this.gridToScreen(CENTER_X, CENTER_Y);
    const ringOffsets = [1.52, 2.52, 3.52];
    const fontSize = Math.max(9, Math.min(12, Math.floor(this.tileSize * 0.19)));
    for (let i = 0; i < this.ringLabels.length; i++) {
      this.ringLabels[i]
        .setFontSize(fontSize)
        .setPosition(centerPx.x, centerPx.y - ringOffsets[i] * this.tileSize)
        .setVisible(this.tileSize >= 32);
    }

    this.drawStaticGrid();
  }

  private gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.boardX + (gx + 0.5) * this.tileSize,
      y: this.boardY + (gy + 0.5) * this.tileSize,
    };
  }

  private screenToGrid(sx: number, sy: number): { gx: number; gy: number } | null {
    const gx = Math.floor((sx - this.boardX) / this.tileSize);
    const gy = Math.floor((sy - this.boardY) / this.tileSize);
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
    return { gx, gy };
  }

  private drawStaticGrid(): void {
    const g = this.gridGraphics;
    g.clear();

    const boardPx = this.tileSize * GRID_SIZE;

    // Warm parchment map backing plate with inked double border
    g.fillStyle(0xf5ecda, 0.72);
    g.fillRoundedRect(this.boardX - 8, this.boardY - 8, boardPx + 16, boardPx + 16, 12);
    g.lineStyle(2.5, 0x5d4630, 0.9);
    g.strokeRoundedRect(this.boardX - 8, this.boardY - 8, boardPx + 16, boardPx + 16, 12);

    const droughtActive = this.sim.shock.phase === 'active' && this.sim.shock.type === 'drought';

    // Draw each tile with subtle Von Thünen ring tint
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.tiles[gy][gx];
        const px = this.boardX + gx * this.tileSize;
        const py = this.boardY + gy * this.tileSize;

        let fillColor = 0xe9dbb8;
        let fillAlpha = 0.52;
        if (tile.ring === 0) {
          fillColor = 0xe2c79d;
          fillAlpha = 0.75;
        } else if (tile.ring === 1) {
          fillColor = 0xc8dbb6; // Lush sage inner ring
          fillAlpha = 0.56;
        } else if (tile.ring === 2) {
          fillColor = 0xdde0ba; // Olive middle ring
          fillAlpha = 0.48;
        } else {
          fillColor = droughtActive ? 0xdba96b : 0xeadab5; // Parched amber in drought
          fillAlpha = droughtActive ? 0.62 : 0.46;
        }

        g.fillStyle(fillColor, fillAlpha);
        g.fillRect(px + 1, py + 1, this.tileSize - 2, this.tileSize - 2);

        // Chilled frost wash
        if (tile.chilled && tile.ring !== 0) {
          g.fillStyle(0x63b7dc, 0.24);
          g.fillRect(px + 2, py + 2, this.tileSize - 4, this.tileSize - 4);
        }

        // Crisp inked cartographic grid lines
        g.lineStyle(1, 0x6e563d, 0.32);
        g.strokeRect(px, py, this.tileSize, this.tileSize);
      }
    }

    // Concentric dashed inked Von Thünen ring boundaries around Metropolis
    const center = this.gridToScreen(CENTER_X, CENTER_Y);
    const ringRadii = [1.5 * this.tileSize, 2.5 * this.tileSize, 3.65 * this.tileSize];
    const ringColors = [0x4a7846, 0x99702b, 0x7d6245];
    for (let i = 0; i < ringRadii.length; i++) {
      this.drawDashedCircle(g, center.x, center.y, ringRadii[i], ringColors[i], 0.72, 2);
    }
  }

  private drawDashedCircle(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    color: number,
    alpha: number,
    lineWidth: number,
  ): void {
    g.lineStyle(lineWidth, color, alpha);
    const segments = 48;
    const step = (Math.PI * 2) / segments;
    for (let i = 0; i < segments; i += 2) {
      g.beginPath();
      g.arc(cx, cy, radius, i * step, (i + 1.15) * step, false);
      g.strokePath();
    }
  }

  private syncAllTileSprites(): void {
    const activeKeys = new Set<string>();

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.tiles[gy][gx];
        const key = `${gx},${gy}`;
        let tex: string | null = null;
        if (tile.building === 'metropolis') tex = 'metropolis';
        else if (tile.building === 'dairy') tex = 'dairy_farm';
        else if (tile.building === 'grain') tex = 'grain_farm';
        else if (tile.building === 'cold_hub') tex = 'cold_hub';

        if (!tex) {
          const existing = this.tileSprites.get(key);
          if (existing) {
            existing.destroy();
            this.tileSprites.delete(key);
          }
          continue;
        }

        activeKeys.add(key);
        const pos = this.gridToScreen(gx, gy);
        const scale = (this.tileSize * (tile.building === 'metropolis' ? 0.98 : 0.88)) / 256;

        let sprite = this.tileSprites.get(key);
        if (!sprite || sprite.texture.key !== tex) {
          if (sprite) sprite.destroy();
          sprite = this.add.image(pos.x, pos.y, tex).setDepth(tile.building === 'metropolis' ? 10 : 6);
          this.tileSprites.set(key, sprite);
        }
        sprite.setPosition(pos.x, pos.y).setScale(scale);
      }
    }

    for (const [key, sp] of this.tileSprites.entries()) {
      if (!activeKeys.has(key)) {
        sp.destroy();
        this.tileSprites.delete(key);
      }
    }

    this.drawStaticGrid();
    this.drawRailNetwork();
  }

  private drawRailNetwork(): void {
    const g = this.railGraphics;
    g.clear();

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.tiles[gy][gx];
        if (tile.building !== 'rail') continue;

        const c = this.gridToScreen(gx, gy);
        const trackColor = tile.activeRail ? 0x246b8f : 0x7c6a58;
        const sleeperColor = tile.activeRail ? 0x9fd8f0 : 0xc4b59d;

        // Track ballast pad
        g.fillStyle(tile.activeRail ? 0xd9eef6 : 0xe4d9c3, 0.9);
        g.fillRoundedRect(
          c.x - this.tileSize * 0.24,
          c.y - this.tileSize * 0.24,
          this.tileSize * 0.48,
          this.tileSize * 0.48,
          5,
        );

        let connectedAny = false;
        for (const [dx, dy] of dirs) {
          const nb = this.sim.getTile(gx + dx, gy + dy);
          if (nb && (nb.building === 'rail' || nb.building === 'metropolis')) {
            connectedAny = true;
            const nc = this.gridToScreen(gx + dx, gy + dy);
            const mx = (c.x + nc.x) * 0.5;
            const my = (c.y + nc.y) * 0.5;

            // Frost-insulated rail bed
            g.lineStyle(Math.max(6, this.tileSize * 0.17), sleeperColor, 0.95);
            g.lineBetween(c.x, c.y, mx, my);

            // Twin steel rails
            const perpX = -dy * Math.max(2, this.tileSize * 0.055);
            const perpY = dx * Math.max(2, this.tileSize * 0.055);
            g.lineStyle(2, trackColor, 1);
            g.lineBetween(c.x + perpX, c.y + perpY, mx + perpX, my + perpY);
            g.lineBetween(c.x - perpX, c.y - perpY, mx - perpX, my - perpY);
          }
        }

        // Station hub node
        g.fillStyle(trackColor, 1);
        g.fillCircle(c.x, c.y, Math.max(4, this.tileSize * (connectedAny ? 0.09 : 0.13)));
        if (tile.activeRail) {
          g.fillStyle(0xe8f9ff, 1);
          g.fillCircle(c.x, c.y, Math.max(2, this.tileSize * 0.04));
        }
      }
    }
  }

  private spawnPopupVisual(popup: DeliveryPopup): void {
    const pos = this.gridToScreen(popup.gx, popup.gy);
    const container = this.add.container(pos.x, pos.y - this.tileSize * 0.2).setDepth(30);

    const bg = this.add.graphics();
    const title = this.add
      .text(0, popup.subtext ? -6 : 0, popup.text, {
        fontFamily: 'AtlasSerif, serif',
        fontSize: '12px',
        color: '#fff9ef',
      })
      .setOrigin(0.5, 0.5);

    let maxW = title.width;
    let totalH = title.height;
    const children: Phaser.GameObjects.GameObject[] = [bg, title];

    if (popup.subtext) {
      const sub = this.add
        .text(0, 7, popup.subtext, {
          fontFamily: 'AtlasSans, sans-serif',
          fontSize: '10px',
          color: '#f5e8cf',
        })
        .setOrigin(0.5, 0.5);
      maxW = Math.max(maxW, sub.width);
      totalH += sub.height;
      children.push(sub);
    }

    const padX = 7;
    const padY = 4;
    const colorNum = Phaser.Display.Color.HexStringToColor(popup.color).color;
    bg.fillStyle(colorNum, 0.92);
    bg.fillRoundedRect(-(maxW * 0.5 + padX), -(totalH * 0.5 + padY), maxW + padX * 2, totalH + padY * 2, 6);
    bg.lineStyle(1, 0xfff3dc, 0.7);
    bg.strokeRoundedRect(-(maxW * 0.5 + padX), -(totalH * 0.5 + padY), maxW + padX * 2, totalH + padY * 2, 6);

    container.add(children);
    this.popupVisuals.set(popup.id, { container, id: popup.id });
  }

  private emitHoverTooltip(): void {
    if (!this.onHoverInfo) return;
    if (!this.hoverTile) {
      this.onHoverInfo(null);
      return;
    }

    const tile = this.sim.getTile(this.hoverTile.gx, this.hoverTile.gy);
    if (!tile) {
      this.onHoverInfo(null);
      return;
    }

    const ringInfo = RING_CONFIG[tile.ring];
    if (tile.building === 'metropolis') {
      this.onHoverInfo(
        `<strong>Metropolis Hub (Lv ${this.sim.metropolisLevel}):</strong> Needs ${this.sim.getCaloriesDemand()} Cal/cycle with Fresh + Grain variety. Connect Express Rail directly to this hub!`,
      );
      return;
    }

    if (this.selectedTool === 'dairy' || this.selectedTool === 'grain') {
      const est = this.sim.estimateFreshness(tile.gx, tile.gy, this.selectedTool);
      const cfg = BUILDING_CONFIG[this.selectedTool];
      const freshTag =
        est.freshness < 55
          ? `<span style="color:#ff9e96">~${est.freshness}% Fresh (SPOILS!)</span>`
          : `<span style="color:#a9eb9b">~${est.freshness}% Fresh</span>`;
      const modeTag = est.mode === 'rail' ? 'Refrig. Rail' : est.chilled ? 'Chilled Truck' : 'Standard Truck';
      this.onHoverInfo(
        `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) · Build <strong>${cfg.label}</strong> ($${cfg.cost}) → ${modeTag}, Est. Arrival: ${freshTag}`,
      );
      return;
    }

    if (this.selectedTool === 'cold_hub') {
      this.onHoverInfo(
        `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) · <strong>Cold-Storage Hub</strong> ($90, -$6/c Energy): Chills all 8 adjacent tiles (-65% spoilage).`,
      );
      return;
    }

    if (this.selectedTool === 'rail') {
      this.onHoverInfo(
        `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) · <strong>Express Rail</strong> ($50, -$4/c Energy): Link outward from the Metropolis to dispatch fast refrigerated railcars.`,
      );
      return;
    }

    this.onHoverInfo(
      `<strong>${ringInfo.name}</strong> · ${tile.building === 'none' ? 'Empty tile' : `Clear ${BUILDING_CONFIG[tile.building].label} for 50% refund`}.`,
    );
  }

  public update(_time: number, delta: number): void {
    // Advance simulation smoothly
    this.sim.step(delta / 1000);

    // Refresh outer-ring drought tint if shock state changed
    const droughtNow = this.sim.shock.phase === 'active' && this.sim.shock.type === 'drought';
    if (droughtNow !== this.lastDroughtVisual) {
      this.lastDroughtVisual = droughtNow;
      this.drawStaticGrid();
    }

    // 1. Draw farm harvest progress arcs & chill/rail badges
    this.drawTileOverlays();

    // 2. Sync animated trucks & refrigerated railcars + crisp freshness bars
    this.syncVehicles();

    // 3. Animate floating delivery popups
    this.syncPopups(delta / 1000);

    // 4. Draw hover cursor & placement preview
    this.drawHoverPreview();
  }

  private drawTileOverlays(): void {
    const g = this.overlayGraphics;
    g.clear();

    const droughtActive = this.sim.shock.phase === 'active' && this.sim.shock.type === 'drought';

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.tiles[gy][gx];
        if (tile.building !== 'dairy' && tile.building !== 'grain') continue;

        const c = this.gridToScreen(gx, gy);
        const r = Math.max(6, this.tileSize * 0.14);
        const bx = c.x + this.tileSize * 0.28;
        const by = c.y - this.tileSize * 0.28;

        // Harvest progress ring
        g.fillStyle(0x2c2117, 0.72);
        g.fillCircle(bx, by, r + 1.5);
        g.lineStyle(2.5, tile.building === 'dairy' ? 0x8fd67c : 0xf2c14e, 1);
        g.beginPath();
        g.arc(bx, by, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tile.harvestProgress, false);
        g.strokePath();

        // Frost badge if chilled or rail-linked
        if (tile.railLinked || tile.chilled) {
          const fx = c.x - this.tileSize * 0.29;
          const fy = c.y - this.tileSize * 0.29;
          g.fillStyle(tile.railLinked ? 0x1e6e99 : 0x5ab0d6, 0.95);
          g.fillCircle(fx, fy, Math.max(4, this.tileSize * 0.1));
          g.lineStyle(1.5, 0xf2fbff, 1);
          g.strokeCircle(fx, fy, Math.max(4, this.tileSize * 0.1));
        }

        // Drought stress ring on outer grain
        if (droughtActive && tile.building === 'grain' && tile.ring === 3 && !this.sim.cropSubsidy) {
          g.lineStyle(2, 0xc9422a, 0.85);
          g.strokeRect(
            c.x - this.tileSize * 0.44,
            c.y - this.tileSize * 0.44,
            this.tileSize * 0.88,
            this.tileSize * 0.88,
          );
        }
      }
    }
  }

  private syncVehicles(): void {
    const activeIds = new Set<number>();
    const barG = this.vehicleBarGraphics;
    barG.clear();

    for (const s of this.sim.shipments) {
      activeIds.add(s.id);
      const pos = this.gridToScreen(s.gx, s.gy);
      const tex = s.mode === 'rail' ? 'railcar' : 'farm_truck';

      let vis = this.vehicleVisuals.get(s.id);
      if (!vis) {
        const sprite = this.add.image(pos.x, pos.y, tex).setDepth(20);
        vis = { sprite, lastMode: s.mode };
        this.vehicleVisuals.set(s.id, vis);
      }

      const targetW = this.tileSize * (s.mode === 'rail' ? 0.56 : 0.46);
      const scale = targetW / 256;
      vis.sprite.setPosition(pos.x, pos.y).setScale(scale).setRotation(s.angle);

      // Crisp Freshness Bar above every moving vehicle
      const barW = Math.max(20, this.tileSize * 0.46);
      const barH = 5;
      const bx = pos.x - barW * 0.5;
      const by = pos.y - this.tileSize * 0.28;
      const pct = Math.max(0, Math.min(1, s.freshness / 100));

      barG.fillStyle(0x231a12, 0.85);
      barG.fillRoundedRect(bx - 1, by - 1, barW + 2, barH + 2, 2);

      let col = 0x5cb85c; // Fresh green
      if (s.freshness < 55) col = 0xd94336; // Spoiling red
      else if (s.freshness < 78) col = 0xe8a838; // Warning amber
      else if (s.chilled) col = 0x4fc3f7; // Crisp frost-chilled

      barG.fillStyle(col, 1);
      barG.fillRect(bx, by, barW * pct, barH);
    }

    for (const [id, vis] of this.vehicleVisuals.entries()) {
      if (!activeIds.has(id)) {
        vis.sprite.destroy();
        this.vehicleVisuals.delete(id);
      }
    }
  }

  private syncPopups(dt: number): void {
    const aliveIds = new Set(this.sim.popups.map((p) => p.id));
    for (const [id, pv] of this.popupVisuals.entries()) {
      if (!aliveIds.has(id)) {
        pv.container.destroy();
        this.popupVisuals.delete(id);
        continue;
      }
      const model = this.sim.popups.find((p) => p.id === id);
      if (model) {
        pv.container.y -= 18 * dt;
        const lifeRatio = Math.max(0, model.ttl / model.maxTtl);
        pv.container.setAlpha(Math.min(1, lifeRatio * 1.8));
      }
    }
  }

  private drawHoverPreview(): void {
    const g = this.hoverGraphics;
    g.clear();
    if (!this.hoverTile || this.sim.screen !== 'playing') return;

    const { gx, gy } = this.hoverTile;
    const check = this.sim.canPlace(gx, gy, this.selectedTool);
    const px = this.boardX + gx * this.tileSize;
    const py = this.boardY + gy * this.tileSize;

    // Preview Cold-Storage Hub chill radius (3x3 tiles)
    if (this.selectedTool === 'cold_hub' && check.ok) {
      g.fillStyle(0x4cb5e0, 0.2);
      g.lineStyle(2, 0x2a789c, 0.75);
      const rx = Math.max(0, gx - 1);
      const ry = Math.max(0, gy - 1);
      const rx2 = Math.min(GRID_SIZE - 1, gx + 1);
      const ry2 = Math.min(GRID_SIZE - 1, gy + 1);
      g.fillRect(
        this.boardX + rx * this.tileSize,
        this.boardY + ry * this.tileSize,
        (rx2 - rx + 1) * this.tileSize,
        (ry2 - ry + 1) * this.tileSize,
      );
      g.strokeRect(
        this.boardX + rx * this.tileSize,
        this.boardY + ry * this.tileSize,
        (rx2 - rx + 1) * this.tileSize,
        (ry2 - ry + 1) * this.tileSize,
      );
    }

    const borderCol = check.ok ? 0x2c6e2f : 0xb5302a;
    g.lineStyle(3, borderCol, 0.95);
    g.strokeRect(px + 2, py + 2, this.tileSize - 4, this.tileSize - 4);
  }
}

import { GRID_SIZE, TILE_H, TILE_W, tempToThermalRGB } from './constants';
import { CitySimulation } from './simulation';
import { GridPoint, Tile, ToolId } from './types';

export class IsometricRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public width = 1280;
  public height = 720;
  public dpr = 1;

  // Camera state
  public camX = 0;
  public camY = 0;
  public zoom = 1.0;

  // Thermal blend (0 = street view, 1 = full thermal infrared overlay)
  public thermalBlend = 0;
  public hoveredTile: GridPoint | null = null;
  public selectedTool: ToolId = 'rail';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.resize();
    this.centerCamera();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public centerCamera(): void {
    // Center of 14x14 diamond in world isometric coordinates
    const centerIso = this.gridToWorld((GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2);
    this.camX = centerIso.x;
    this.camY = centerIso.y - 10;

    // Fit nicely across desktop, editor pane (~820px), and phone viewports
    const boardPixelW = GRID_SIZE * TILE_W + 140;
    const boardPixelH = GRID_SIZE * TILE_H + 220;
    const fitZoom = Math.min(this.width / boardPixelW, this.height / boardPixelH);
    this.zoom = Math.max(0.58, Math.min(1.22, fitZoom * 1.05));
  }

  public gridToWorld(gx: number, gy: number): { x: number; y: number } {
    return {
      x: (gx - gy) * (TILE_W * 0.5),
      y: (gx + gy) * (TILE_H * 0.5),
    };
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: (wx - this.camX) * this.zoom + this.width * 0.5,
      y: (wy - this.camY) * this.zoom + this.height * 0.5,
    };
  }

  public screenToGrid(sx: number, sy: number): GridPoint | null {
    const wx = (sx - this.width * 0.5) / this.zoom + this.camX;
    const wy = (sy - this.height * 0.5) / this.zoom + this.camY;
    const halfW = TILE_W * 0.5;
    const halfH = TILE_H * 0.5;
    const gx = Math.floor((wx / halfW + wy / halfH) * 0.5);
    const gy = Math.floor((wy / halfH - wx / halfW) * 0.5);
    if (gx >= 0 && gy >= 0 && gx < GRID_SIZE && gy < GRID_SIZE) {
      return { x: gx, y: gy };
    }
    return null;
  }

  public render(sim: CitySimulation, thermalTarget: boolean, dt: number): void {
    const target = thermalTarget ? 1 : 0;
    this.thermalBlend += (target - this.thermalBlend) * Math.min(1, dt * 7.5);
    if (Math.abs(this.thermalBlend - target) < 0.005) this.thermalBlend = target;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Sky / Backdrop gradient (shifts to deep thermal navy in IR mode)
    this.drawBackdrop(ctx, sim);

    // Camera transform
    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // 2. Isometric base island slab underneath the 14x14 city
    this.drawCitySlab(ctx);

    // 3. Draw tiles back-to-front (painter's order: x + y ascending)
    for (let sum = 0; sum <= (GRID_SIZE - 1) * 2; sum++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const y = sum - x;
        if (y < 0 || y >= GRID_SIZE) continue;
        const tile = sim.grid[y][x];
        this.drawTile(ctx, sim, tile);
      }
    }

    // 4. Animated commuter cars on roads
    this.drawCars(ctx, sim);

    // 5. Sleek animated light-rail trams
    this.drawTrams(ctx, sim);

    // 6. Thermal Infrared Overlay (smooth radiant heat-map + isotherm contours)
    if (this.thermalBlend > 0.01) {
      this.drawThermalOverlay(ctx, sim, this.thermalBlend);
    }

    // 7. Hovered tile cursor & build preview
    if (this.hoveredTile) {
      const ht = sim.getTile(this.hoveredTile.x, this.hoveredTile.y);
      if (ht) {
        this.drawHoverHighlight(ctx, ht);
      }
    }

    // 8. Particles & floating texts
    this.drawParticles(ctx, sim);
    this.drawFloatingTexts(ctx, sim);

    ctx.restore();

    // 9. Subtle screen-edge thermal vignette / heatwave pulse
    if (sim.heatSpikeActive) {
      const pulse = 0.12 + 0.08 * Math.sin(sim.simTime * 5.2);
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.3,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, 'rgba(249, 115, 22, 0)');
      grad.addColorStop(1, `rgba(239, 68, 68, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.thermalBlend > 0.05) {
      // Subtle IR viewfinder corner brackets
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.42 * this.thermalBlend})`;
      ctx.lineWidth = 2;
      const m = 18;
      const b = 18;
      // Top-left, top-right, bottom-left, bottom-right subtle corners
      ctx.beginPath();
      ctx.moveTo(m, m + b); ctx.lineTo(m, m); ctx.lineTo(m + b, m);
      ctx.moveTo(this.width - m - b, m); ctx.lineTo(this.width - m, m); ctx.lineTo(this.width - m, m + b);
      ctx.moveTo(m, this.height - m - b); ctx.lineTo(m, this.height - m); ctx.lineTo(m + b, this.height - m);
      ctx.moveTo(this.width - m - b, this.height - m); ctx.lineTo(this.width - m, this.height - m); ctx.lineTo(this.width - m, this.height - m - b);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    if (this.thermalBlend > 0.5) {
      grad.addColorStop(0, '#070b16');
      grad.addColorStop(1, '#0f172a');
    } else if (sim.heatSpikeActive) {
      grad.addColorStop(0, '#2a2224');
      grad.addColorStop(1, '#1d2730');
    } else {
      grad.addColorStop(0, '#162836');
      grad.addColorStop(1, '#1e3a44');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle architectural blueprint grid dots in backdrop
    ctx.fillStyle =
      this.thermalBlend > 0.5
        ? 'rgba(56, 189, 248, 0.08)'
        : 'rgba(148, 210, 189, 0.07)';
    const step = 36;
    for (let y = 18; y < this.height; y += step) {
      for (let x = 18; x < this.width; x += step) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  private drawCitySlab(ctx: CanvasRenderingContext2D): void {
    const top = this.gridToWorld(0, 0);
    const right = this.gridToWorld(GRID_SIZE, 0);
    const bottom = this.gridToWorld(GRID_SIZE, GRID_SIZE);
    const left = this.gridToWorld(0, GRID_SIZE);
    const depth = 22;

    // Left foundation wall
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(bottom.x, bottom.y + depth);
    ctx.lineTo(left.x, left.y + depth);
    ctx.closePath();
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    // Right foundation wall
    ctx.beginPath();
    ctx.moveTo(bottom.x, bottom.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(right.x, right.y + depth);
    ctx.lineTo(bottom.x, bottom.y + depth);
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // Subtle rim highlight
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(left.x, left.y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(148, 210, 189, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawTile(ctx: CanvasRenderingContext2D, sim: CitySimulation, tile: Tile): void {
    const p = this.gridToWorld(tile.x, tile.y);
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;

    // Ground diamond color by tile type
    let groundFill = '#8aa88b'; // vacant dry urban meadow
    if (tile.type === 'road') groundFill = '#3b424d';
    else if (tile.type === 'parking') groundFill = '#313742';
    else if (tile.type === 'park') groundFill = '#3f9b5e';
    else if (tile.type === 'commercial') groundFill = '#64748b';
    else if (tile.type === 'residential') groundFill = '#789879';
    else if (tile.type === 'mixed_use') groundFill = '#5da47a';
    else if (tile.type === 'rail') groundFill = tile.overRoad ? '#3b424d' : '#6c8d7a';
    else if (tile.type === 'station') groundFill = '#4b6875';

    // Base isometric diamond
    this.fillDiamond(ctx, p.x, p.y, hw, hh, groundFill, 'rgba(15, 23, 42, 0.28)');

    // Type-specific crisp eco-urbanist isometric structures
    const popScale = tile.buildAnim > 0 ? 1 + Math.sin(tile.buildAnim * Math.PI) * 0.12 : 1;
    ctx.save();
    if (popScale !== 1) {
      ctx.translate(p.x, p.y + hh);
      ctx.scale(1, popScale);
      ctx.translate(-p.x, -(p.y + hh));
    }

    switch (tile.type) {
      case 'vacant':
        this.drawVacantDetails(ctx, p.x, p.y, tile);
        break;
      case 'road':
        this.drawRoadDetails(ctx, sim, tile, p.x, p.y);
        break;
      case 'parking':
        this.drawParkingLot(ctx, p.x, p.y, tile);
        break;
      case 'park':
        this.drawPark(ctx, p.x, p.y, tile);
        break;
      case 'commercial':
        this.drawCommercial(ctx, p.x, p.y, tile, sim.boomActive);
        break;
      case 'residential':
        this.drawResidential(ctx, p.x, p.y, tile);
        break;
      case 'mixed_use':
        this.drawMixedUse(ctx, p.x, p.y, tile, sim.boomActive);
        break;
      case 'rail':
        if (tile.overRoad) {
          this.drawRoadDetails(ctx, sim, tile, p.x, p.y);
        }
        this.drawRailTrack(ctx, sim, tile, p.x, p.y);
        break;
      case 'station':
        this.drawRailTrack(ctx, sim, tile, p.x, p.y);
        this.drawStation(ctx, p.x, p.y, tile);
        break;
    }

    ctx.restore();

    // Brownout or Scorched warning badge
    if (tile.brownout) {
      const blink = 0.55 + 0.45 * Math.sin(sim.simTime * 8 + tile.x);
      this.drawStatusBadge(ctx, p.x, p.y - 26, '⚡', `rgba(251, 191, 36, ${blink})`, '#78350f');
    } else if (tile.scorched) {
      const blink = 0.6 + 0.4 * Math.sin(sim.simTime * 9 + tile.y);
      this.drawStatusBadge(ctx, p.x, p.y - 12, '🔥', `rgba(249, 115, 22, ${blink})`, '#7c2d12');
    }
  }

  private fillDiamond(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hw: number,
    hh: number,
    fill: string,
    stroke?: string
  ): void {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + hw, y + hh);
    ctx.lineTo(x, y + hh * 2);
    ctx.lineTo(x - hw, y + hh);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    height: number,
    topColor: string,
    leftColor: string,
    rightColor: string,
    strokeColor = 'rgba(15, 23, 42, 0.35)'
  ): void {
    // Base center is (cx, cy); top diamond sits at cy - height
    const topY = cy - height;

    // Left wall
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Right wall
    ctx.beginPath();
    ctx.moveTo(cx + rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx + rx, cy);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();
    ctx.stroke();

    // Roof diamond
    ctx.beginPath();
    ctx.moveTo(cx, topY - ry);
    ctx.lineTo(cx + rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx - rx, topY);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.stroke();
  }

  private drawVacantDetails(ctx: CanvasRenderingContext2D, x: number, y: number, tile: Tile): void {
    const cy = y + TILE_H * 0.5;
    // Subtle grass tufts
    ctx.fillStyle = 'rgba(54, 102, 66, 0.45)';
    const off = (tile.variant - 1.5) * 6;
    ctx.beginPath();
    ctx.ellipse(x + off, cy, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawRoadDetails(
    ctx: CanvasRenderingContext2D,
    sim: CitySimulation,
    tile: Tile,
    x: number,
    y: number
  ): void {
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;
    const cx = x;
    const cy = y + hh;

    // Subtle sidewalk curb border
    this.fillDiamond(ctx, x, y + 2, hw - 4, hh - 2, '#47505e');

    // Dashed yellow centerlines connecting to neighboring roads
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);

    const dirs: [number, number, number, number][] = [
      [1, 0, x + hw * 0.5, y + hh * 1.5],
      [-1, 0, x - hw * 0.5, y + hh * 0.5],
      [0, 1, x - hw * 0.5, y + hh * 1.5],
      [0, -1, x + hw * 0.5, y + hh * 0.5],
    ];
    for (const [dx, dy, ex, ey] of dirs) {
      const nb = sim.getTile(tile.x + dx, tile.y + dy);
      if (nb && sim.isRoadTraversable(nb)) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  private drawParkingLot(ctx: CanvasRenderingContext2D, x: number, y: number, tile: Tile): void {
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;
    // Dark heat-absorbing asphalt surface
    this.fillDiamond(ctx, x, y + 2, hw - 3, hh - 1.5, '#272c35', '#1e293b');

    // White painted parking stall lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      const ox = x + i * 10;
      const oy = y + hh + i * 5;
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + 5);
      ctx.lineTo(ox + 10, oy - 5);
      ctx.stroke();
    }

    // 2 tiny parked cars baking on the asphalt
    const parkedColors = ['#cbd5e1', '#94a3b8', '#f87171', '#60a5fa'];
    for (let i = 0; i < 2; i++) {
      const px = x + (i === 0 ? -11 : 10);
      const py = y + hh + (i === 0 ? -2 : 3);
      ctx.fillStyle = parkedColors[(tile.variant + i) % parkedColors.length];
      ctx.beginPath();
      ctx.ellipse(px, py, 6, 3.2, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.fillRect(px - 2, py - 2, 4, 2);
    }
  }

  private drawPark(ctx: CanvasRenderingContext2D, x: number, y: number, tile: Tile): void {
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;
    const cy = y + hh;

    // Lush permeable turf with bioswale pond or path
    this.fillDiamond(ctx, x, y + 2, hw - 4, hh - 2, '#47b86e');

    // Permeable gravel path / bioswale water feature
    ctx.fillStyle = tile.variant % 2 === 0 ? '#38bdf8' : '#d6d3c4';
    ctx.beginPath();
    ctx.ellipse(x + 2, cy + 2, 11, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // 3 layered eco-urbanist trees with soft ground shadows
    const treePositions = [
      { dx: -13, dy: -2, r: 9.5, c: '#22c55e', top: '#86efac' },
      { dx: 12, dy: -4, r: 8.5, c: '#16a34a', top: '#4ade80' },
      { dx: -1, dy: -9, r: 10.5, c: '#15803d', top: '#4ade80' },
    ];
    for (const tr of treePositions) {
      const tx = x + tr.dx;
      const ty = cy + tr.dy;
      // Shadow
      ctx.fillStyle = 'rgba(15, 40, 25, 0.28)';
      ctx.beginPath();
      ctx.ellipse(tx + 3, ty + 6, tr.r * 0.9, tr.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      // Trunk
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 1.5, ty - 2, 3, 7);
      // Foliage canopy
      ctx.fillStyle = tr.c;
      ctx.beginPath();
      ctx.arc(tx, ty - 6, tr.r, 0, Math.PI * 2);
      ctx.fill();
      // Sunlit canopy crown
      ctx.fillStyle = tr.top;
      ctx.beginPath();
      ctx.arc(tx - 2.2, ty - 8.5, tr.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCommercial(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tile: Tile,
    boomActive: boolean
  ): void {
    const cy = y + TILE_H * 0.5;
    const h = 34 + tile.variant * 7;
    const dim = tile.brownout;
    const topColor = tile.coolRoof
      ? '#f8fafc'
      : dim
        ? '#334155'
        : '#475569';
    const leftColor = dim ? '#1e293b' : '#64748b';
    const rightColor = dim ? '#0f172a' : '#3b4b61';

    this.drawIsoBox(ctx, x, cy + 4, 24, 12, h, topColor, leftColor, rightColor);

    // Glass curtain-wall windows
    const winColor = dim
      ? 'rgba(30, 41, 59, 0.6)'
      : boomActive
        ? 'rgba(254, 240, 138, 0.85)'
        : 'rgba(125, 211, 252, 0.65)';
    ctx.fillStyle = winColor;
    for (let row = 0; row < 4; row++) {
      const wy = cy - 4 - row * 7;
      if (wy < cy - h + 6) break;
      ctx.fillRect(x - 18, wy, 12, 3.2);
      ctx.fillRect(x + 6, wy, 12, 3.2);
    }

    if (tile.coolRoof) {
      this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
    } else {
      // Dark HVAC box on unretrofitted roof
      this.drawIsoBox(ctx, x + 2, cy + 3 - h, 7, 3.5, 4, '#64748b', '#475569', '#334155');
    }
  }

  private drawResidential(ctx: CanvasRenderingContext2D, x: number, y: number, tile: Tile): void {
    const cy = y + TILE_H * 0.5;
    const h = 17 + (tile.variant % 2) * 4;
    const dim = tile.brownout;
    const topColor = tile.coolRoof ? '#f8fafc' : dim ? '#475569' : '#9a6b52';
    const leftColor = dim ? '#334155' : '#cbd5e1';
    const rightColor = dim ? '#1e293b' : '#94a3b8';

    this.drawIsoBox(ctx, x, cy + 4, 20, 10, h, topColor, leftColor, rightColor);

    // Small windows
    ctx.fillStyle = dim ? '#1e293b' : '#fef08a';
    ctx.fillRect(x - 13, cy - 6, 5, 4);
    ctx.fillRect(x + 8, cy - 6, 5, 4);

    if (tile.coolRoof) {
      this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
    }
  }

  private drawMixedUse(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tile: Tile,
    boomActive: boolean
  ): void {
    const cy = y + TILE_H * 0.5;
    const h = 27 + (tile.variant % 2) * 5;
    const dim = tile.brownout;

    // Warm eco-timber & terracotta mid-rise with green terrace
    const topColor = tile.coolRoof ? '#f8fafc' : dim ? '#334155' : '#4ade80';
    const leftColor = dim ? '#334155' : '#e2a378';
    const rightColor = dim ? '#1e293b' : '#c07a52';

    this.drawIsoBox(ctx, x, cy + 4, 23, 11.5, h, topColor, leftColor, rightColor);

    // Ground-floor retail awning (glowing in teal/gold)
    ctx.fillStyle = dim ? '#1e293b' : boomActive ? '#facc15' : '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(x - 21, cy - 3);
    ctx.lineTo(x - 2, cy + 6);
    ctx.lineTo(x - 2, cy + 10);
    ctx.lineTo(x - 21, cy + 1);
    ctx.closePath();
    ctx.fill();

    // Upper apartment windows
    ctx.fillStyle = dim ? '#0f172a' : '#fef9c3';
    for (let row = 1; row <= 2; row++) {
      const wy = cy - 6 - row * 7;
      ctx.fillRect(x - 16, wy, 10, 3.2);
      ctx.fillRect(x + 6, wy, 10, 3.2);
    }

    if (tile.coolRoof) {
      this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
    }
  }

  private drawCoolRoofBadge(ctx: CanvasRenderingContext2D, x: number, topY: number): void {
    // Crisp white reflective sheen + mini blue solar panel strip
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(x, topY - 4);
    ctx.lineTo(x + 9, topY + 0.5);
    ctx.lineTo(x, topY + 5);
    ctx.lineTo(x - 9, topY + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawRailTrack(
    ctx: CanvasRenderingContext2D,
    sim: CitySimulation,
    tile: Tile,
    x: number,
    y: number
  ): void {
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;
    const cx = x;
    const cy = y + hh;

    const dirs: [number, number, number, number][] = [
      [1, 0, x + hw * 0.5, y + hh * 1.5],
      [-1, 0, x - hw * 0.5, y + hh * 0.5],
      [0, 1, x - hw * 0.5, y + hh * 1.5],
      [0, -1, x + hw * 0.5, y + hh * 0.5],
    ];

    const connectedDirs = dirs.filter(([dx, dy]) => {
      const nb = sim.getTile(tile.x + dx, tile.y + dy);
      return nb !== null && sim.isRailTile(nb);
    });

    // Gravel ballast bed
    ctx.strokeStyle = tile.scorched ? '#7c2d12' : '#475569';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (connectedDirs.length === 0) {
      ctx.moveTo(cx - 12, cy - 6);
      ctx.lineTo(cx + 12, cy + 6);
    } else {
      for (const [, , ex, ey] of connectedDirs) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
      }
    }
    ctx.stroke();

    // Sleek silver-cyan guide rail
    ctx.strokeStyle = tile.scorched ? '#f97316' : '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (connectedDirs.length === 0) {
      ctx.moveTo(cx - 12, cy - 6);
      ctx.lineTo(cx + 12, cy + 6);
    } else {
      for (const [, , ex, ey] of connectedDirs) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
      }
    }
    ctx.stroke();

    // Center metallic glint
    ctx.fillStyle = tile.scorched ? '#fde047' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStation(ctx: CanvasRenderingContext2D, x: number, y: number, tile: Tile): void {
    const cy = y + TILE_H * 0.5;
    // Sleek glass & steel transit canopy
    const canopyTop = tile.coolRoof
      ? '#f8fafc'
      : tile.connected
        ? '#2dd4bf'
        : '#94a3b8';
    this.drawIsoBox(ctx, x, cy - 2, 22, 11, 14, canopyTop, '#0f766e', '#115e59');

    // Glowing transit hub beacon
    ctx.fillStyle = tile.connected ? '#5eead4' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(x, cy - 19, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (tile.coolRoof) {
      this.drawCoolRoofBadge(ctx, x, cy - 16);
    }
  }

  private drawCars(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    for (const car of sim.cars) {
      const gx = car.x + (car.tx - car.x) * car.progress;
      const gy = car.y + (car.ty - car.y) * car.progress;
      const p = this.gridToWorld(gx, gy);
      const cy = p.y + TILE_H * 0.5;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(p.x, cy + 2, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Car body
      ctx.fillStyle = car.stalled ? '#ef4444' : car.color;
      ctx.beginPath();
      ctx.roundRect(p.x - 5.5, cy - 3.5, 11, 6, 2.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  private drawTrams(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    for (const tram of sim.trams) {
      if (tram.path.length < 2) continue;
      // Draw 2 articulated sleek light-rail cars
      for (let seg = 0; seg < 2; seg++) {
        const segProg = Math.max(
          0,
          Math.min(tram.path.length - 1, tram.progress - seg * 0.28 * tram.direction)
        );
        const idx = Math.min(tram.path.length - 2, Math.floor(segProg));
        const frac = segProg - idx;
        const a = tram.path[idx];
        const b = tram.path[idx + 1];
        const gx = a.x + (b.x - a.x) * frac;
        const gy = a.y + (b.y - a.y) * frac;
        const p = this.gridToWorld(gx, gy);
        const cy = p.y + TILE_H * 0.5;

        // Soft cyan underglow
        ctx.fillStyle = tram.stalled
          ? 'rgba(249, 115, 22, 0.38)'
          : 'rgba(45, 212, 191, 0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x, cy + 2, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sleek tram carriage
        this.drawIsoBox(
          ctx,
          p.x,
          cy + 1,
          9,
          4.5,
          8,
          '#f8fafc',
          tram.stalled ? '#f97316' : tram.color,
          '#0f766e',
          'rgba(15, 23, 42, 0.65)'
        );
      }
    }
  }

  private drawThermalOverlay(
    ctx: CanvasRenderingContext2D,
    sim: CitySimulation,
    alpha: number
  ): void {
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;

    ctx.save();
    // 1. Darken street detail slightly so IR false-color pops vividly
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = sim.grid[y][x];
        const p = this.gridToWorld(x, y);
        const [r, g, b] = tempToThermalRGB(tile.temp);
        this.fillDiamond(
          ctx,
          p.x,
          p.y,
          hw,
          hh,
          `rgba(${r}, ${g}, ${b}, ${0.56 * alpha})`,
          `rgba(255, 255, 255, ${0.14 * alpha})`
        );
      }
    }

    // 2. Soft radiant thermal plumes on extreme hotspots (>40°C) & cool parks (<29°C)
    ctx.globalCompositeOperation = 'screen';
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = sim.grid[y][x];
        if (tile.temp < 40 && tile.temp > 28.5) continue;
        const p = this.gridToWorld(x, y);
        const cy = p.y + hh;
        const [r, g, b] = tempToThermalRGB(tile.temp);
        const rad = tile.temp >= 40 ? 44 : 38;
        const grad = ctx.createRadialGradient(p.x, cy, 4, p.x, cy, rad);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.42 * alpha})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Crisp numeric temperature readouts on hotspot/coolspot tiles
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = sim.grid[y][x];
        if ((x + y) % 2 !== 0 && tile.temp < 41.5 && tile.type !== 'park') continue;
        const p = this.gridToWorld(x, y);
        const cy = p.y + hh;
        ctx.fillStyle = `rgba(10, 15, 25, ${0.66 * alpha})`;
        ctx.beginPath();
        ctx.roundRect(p.x - 15, cy - 7, 30, 14, 5);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * alpha})`;
        ctx.fillText(`${tile.temp.toFixed(0)}°`, p.x, cy + 0.5);
      }
    }
    ctx.restore();
  }

  private drawHoverHighlight(ctx: CanvasRenderingContext2D, tile: Tile): void {
    const p = this.gridToWorld(tile.x, tile.y);
    const hw = TILE_W * 0.5;
    const hh = TILE_H * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + hw, p.y + hh);
    ctx.lineTo(p.x, p.y + hh * 2);
    ctx.lineTo(p.x - hw, p.y + hh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(94, 234, 212, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Floating temperature badge right above hovered tile
    const label = `${tile.temp.toFixed(1)}°C`;
    ctx.font = '700 11px "Space Mono", monospace';
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(13, 23, 30, 0.9)';
    ctx.beginPath();
    ctx.roundRect(p.x - tw * 0.5, p.y - 18, tw, 18, 6);
    ctx.fill();
    const [r, g, b] = tempToThermalRGB(tile.temp);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y - 9);
    ctx.restore();
  }

  private drawStatusBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    icon: string,
    bg: string,
    border: string
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, y + 0.5);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    for (const pt of sim.particles) {
      const w = this.gridToWorld(pt.x, pt.y);
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(w.x, w.y + TILE_H * 0.5 - (1 - alpha) * 24, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    ctx.save();
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      const w = this.gridToWorld(ft.wx, ft.wy);
      const frac = 1 - ft.life / ft.maxLife;
      const y = w.y - 10 - frac * 34;
      ctx.globalAlpha = Math.min(1, ft.life * 2);
      ctx.fillStyle = 'rgba(9, 15, 22, 0.85)';
      ctx.fillText(ft.text, w.x + 1, y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, w.x, y);
    }
    ctx.restore();
  }
}

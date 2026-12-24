import {
  axialToPixel,
  buildHexLookup,
  DIR_TO_CORNERS,
  HEX_DIRS,
  hexCorners,
  hexKey,
  pixelToAxial,
} from './hexMath';
import { DISTRICT_COLORS } from './scenarios';
import type { HexCell, MapMetrics } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export class HexMapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private hexSize = 36;
  private originX = 0;
  private originY = 0;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private hoveredHexId: string | null = null;
  private particles: Particle[] = [];
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  public setHoveredHex(id: string | null): void {
    this.hoveredHexId = id;
  }

  public spawnBurst(q: number, r: number, color: string, count = 14): void {
    const pos = this.axialToScreen(q, r);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 0.9,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  public resize(hexes: HexCell[]): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const cssW = Math.max(280, Math.floor(rect?.width ?? window.innerWidth));
    const cssH = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = cssW;
    this.height = cssH;

    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;

    this.fitToHexes(hexes);
  }

  public fitToHexes(hexes: HexCell[]): void {
    if (hexes.length === 0) return;
    // Compute unit bounds at size = 1
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const h of hexes) {
      const p = axialToPixel(h.q, h.r, 1);
      if (p.x - 1 < minX) minX = p.x - 1;
      if (p.x + 1 > maxX) maxX = p.x + 1;
      if (p.y - 1.15 < minY) minY = p.y - 1.15;
      if (p.y + 1.15 > maxY) maxY = p.y + 1.15;
    }

    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const padX = Math.max(24, this.width * 0.07);
    const padY = Math.max(28, this.height * 0.08);

    const sizeX = (this.width - padX * 2) / spanX;
    const sizeY = (this.height - padY * 2) / spanY;
    this.hexSize = Math.max(18, Math.min(54, Math.min(sizeX, sizeY)));

    const midUnitX = (minX + maxX) / 2;
    const midUnitY = (minY + maxY) / 2;
    this.originX = this.width / 2 - midUnitX * this.hexSize;
    this.originY = this.height / 2 - midUnitY * this.hexSize;
  }

  public axialToScreen(q: number, r: number): { x: number; y: number } {
    const p = axialToPixel(q, r, this.hexSize);
    return { x: this.originX + p.x, y: this.originY + p.y };
  }

  public hitTest(clientX: number, clientY: number, hexes: HexCell[]): HexCell | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left - this.originX;
    const y = clientY - rect.top - this.originY;
    const { q, r } = pixelToAxial(x, y, this.hexSize);
    const id = hexKey(q, r);
    for (const h of hexes) {
      if (h.id === id) return h;
    }
    return null;
  }

  public update(dt: number, hexes: HexCell[]): void {
    this.time += dt;
    for (const h of hexes) {
      if (h.growthPulse > 0) h.growthPulse = Math.max(0, h.growthPulse - dt);
      if (h.straightenFlash > 0) h.straightenFlash = Math.max(0, h.straightenFlash - dt);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
  }

  private voterFillColor(blueShare: number): { fill: string; leanText: string } {
    // Crisp data-journalism palette: Blue / Purple Swing / Coral-Red
    if (blueShare >= 0.66) return { fill: '#1D4ED8', leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
    if (blueShare >= 0.56) return { fill: '#2563EB', leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
    if (blueShare >= 0.525) return { fill: '#3B82F6', leanText: `B+${Math.round((blueShare - 0.5) * 200)}` };
    if (blueShare > 0.475) return { fill: '#7C3AED', leanText: 'SWING' };
    if (blueShare > 0.43) return { fill: '#F43F5E', leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
    if (blueShare > 0.35) return { fill: '#E11D48', leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
    return { fill: '#BE123C', leanText: `C+${Math.round((0.5 - blueShare) * 200)}` };
  }

  public render(hexes: HexCell[], metrics: MapMetrics, selectedDistrict: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Editorial slate background with subtle cartographic grid
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = 40;
    ctx.beginPath();
    for (let x = (this.originX % gridStep); x < this.width; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = (this.originY % gridStep); y < this.height; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Subtle radial spotlight behind the map
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      this.hexSize * 1.5,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.6
    );
    grad.addColorStop(0, 'rgba(30, 58, 138, 0.16)');
    grad.addColorStop(1, 'rgba(11, 18, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    const lookup = buildHexLookup(hexes);
    const drawRadius = this.hexSize * 0.955;

    // 2. Draw hex fills + population labels
    for (const h of hexes) {
      const { x, y } = this.axialToScreen(h.q, h.r);
      const corners = hexCorners(x, y, drawRadius);
      const { fill, leanText } = this.voterFillColor(h.blueShare);

      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 6; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();

      // Base precinct color
      ctx.fillStyle = fill;
      ctx.globalAlpha = h.district === 0 ? 0.52 : 0.84;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Subtle district tint overlay when assigned
      if (h.district > 0) {
        const dc = DISTRICT_COLORS[h.district] ?? DISTRICT_COLORS[1];
        ctx.fillStyle = dc.stroke;
        ctx.globalAlpha = 0.11;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Hover highlight
      if (h.id === this.hoveredHexId) {
        const brushColor = DISTRICT_COLORS[selectedDistrict]?.stroke ?? '#F8FAFC';
        ctx.fillStyle = brushColor;
        ctx.globalAlpha = 0.24;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Auto-straighten gold flash
      if (h.straightenFlash > 0) {
        const alpha = Math.min(1, h.straightenFlash / 1.5);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.45 * alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(254, 240, 138, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Suburban growth pulse ring
      if (h.growthPulse > 0) {
        const phase = 1 - h.growthPulse / 3.2;
        const ringR = this.hexSize * (0.5 + phase * 1.15);
        ctx.beginPath();
        ctx.arc(x, y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(52, 211, 153, ${Math.max(0, 1 - phase)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Crisp population text
      const popFontPx = Math.max(10, Math.round(this.hexSize * 0.34));
      ctx.font = `700 ${popFontPx}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillText(`${h.pop}k`, x + 1, y - (this.hexSize >= 28 ? 4 : 0) + 1);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(`${h.pop}k`, x, y - (this.hexSize >= 28 ? 4 : 0));

      // Sub-label: party lean or growth delta
      if (this.hexSize >= 26) {
        const subFontPx = Math.max(8, Math.round(this.hexSize * 0.21));
        ctx.font = `400 ${subFontPx}px "Space Mono", monospace`;
        if (h.growthPulse > 0 && h.lastGrowthDelta > 0) {
          ctx.fillStyle = '#6EE7B7';
          ctx.fillText(`+${h.lastGrowthDelta}k`, x, y + popFontPx * 0.72);
        } else {
          ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
          ctx.fillText(leanText, x, y + popFontPx * 0.72);
        }
      }
    }

    // 3. Glowing District Borders (outer perimeter edges of each district)
    const borderRadius = this.hexSize * 0.98;
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 3.2);

    for (let d = 1; d <= metrics.districts.length; d++) {
      const ds = metrics.districts[d - 1];
      if (!ds || ds.hexCount === 0) continue;
      const dc = DISTRICT_COLORS[d] ?? DISTRICT_COLORS[1];
      const isAlert = !ds.contiguous || ds.tooThin;

      ctx.save();
      ctx.beginPath();
      for (const h of hexes) {
        if (h.district !== d) continue;
        const { x, y } = this.axialToScreen(h.q, h.r);
        const corners = hexCorners(x, y, borderRadius);
        for (let dir = 0; dir < 6; dir++) {
          const [dq, dr] = HEX_DIRS[dir];
          const neighbor = lookup.get(hexKey(h.q + dq, h.r + dr));
          if (!neighbor || neighbor.district !== d) {
            const [cA, cB] = DIR_TO_CORNERS[dir];
            ctx.moveTo(corners[cA].x, corners[cA].y);
            ctx.lineTo(corners[cB].x, corners[cB].y);
          }
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (isAlert) {
        ctx.setLineDash([7, 5]);
      }

      // Outer luminous bloom stroke
      ctx.shadowColor = isAlert ? 'rgba(248, 113, 113, 0.95)' : dc.glow;
      ctx.shadowBlur = (isAlert ? 16 : 13) * pulse;
      ctx.strokeStyle = isAlert ? '#FCA5A5' : dc.stroke;
      ctx.lineWidth = Math.max(3, this.hexSize * 0.105);
      ctx.stroke();

      // Inner razor-sharp highlight
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Floating District Centroid Badges
    for (const ds of metrics.districts) {
      if (ds.hexCount === 0) continue;
      const dc = DISTRICT_COLORS[ds.district] ?? DISTRICT_COLORS[1];
      const pos = this.axialToScreen(ds.centroidQ, ds.centroidR);
      const statusTag = !ds.contiguous
        ? 'SPLIT'
        : ds.tooThin
        ? 'THIN'
        : ds.popValid
        ? '✓'
        : `${ds.popDiffPct > 0 ? '+' : ''}${Math.round(ds.popDiffPct * 100)}%`;

      const label = `D${ds.district} ${statusTag}`;
      ctx.font = `700 ${Math.max(10, Math.round(this.hexSize * 0.25))}px "Space Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 12;
      const bh = Math.max(17, Math.round(this.hexSize * 0.42));
      const badgeY = pos.y + this.hexSize * 0.48;
      const bx = pos.x - bw / 2;
      const by = badgeY - bh / 2;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = !ds.contiguous || ds.tooThin ? '#F87171' : ds.popValid ? dc.stroke : '#FBBF24';
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = !ds.contiguous || ds.tooThin ? '#FCA5A5' : '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pos.x, badgeY + 0.5);
      ctx.restore();
    }

    // 5. Celebration particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

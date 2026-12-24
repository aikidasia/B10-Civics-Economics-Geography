import { DISTRICTS } from '../sim/config';
import { DistrictState, Point2D, SimSnapshot } from '../types';

interface MapTransform {
  ox: number;
  oy: number;
  w: number;
  h: number;
}

export class CityMapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;
  private width = 640;
  private height = 360;
  private dpr = 1;
  private transform: MapTransform = { ox: 0, oy: 0, w: 640, h: 360 };
  private animTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D map context');
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/backgrounds/city_map_base.png';
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.round(rect.width);
    this.height = Math.round(rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Compute cover-fit rect for 2:1 city_map_base.png so geography stays aligned
    const imgAspect = 2.0;
    const viewAspect = this.width / this.height;
    let drawW = this.width;
    let drawH = this.height;
    let ox = 0;
    let oy = 0;
    if (viewAspect > imgAspect) {
      drawW = this.width;
      drawH = this.width / imgAspect;
      oy = (this.height - drawH) * 0.5;
    } else {
      drawH = this.height;
      drawW = this.height * imgAspect;
      ox = (this.width - drawW) * 0.5;
    }
    this.transform = { ox, oy, w: drawW, h: drawH };
  }

  private toScreen(p: Point2D): Point2D {
    return {
      x: this.transform.ox + p.x * this.transform.w,
      y: this.transform.oy + p.y * this.transform.h,
    };
  }

  hitTest(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // 1. Check exact polygon containment
    for (const cfg of DISTRICTS) {
      const poly = cfg.polygon.map((p) => this.toScreen(p));
      if (this.pointInPoly(x, y, poly)) {
        return cfg.id;
      }
    }

    // 2. Nearest centroid fallback within generous touch radius
    let bestId: string | null = null;
    let bestDist = 72;
    for (const cfg of DISTRICTS) {
      const c = this.toScreen(cfg.center);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestDist) {
        bestDist = d;
        bestId = cfg.id;
      }
    }
    return bestId;
  }

  private pointInPoly(x: number, y: number, poly: Point2D[]): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  render(snapshot: SimSnapshot, dtSeconds: number): void {
    this.animTime += dtSeconds;
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    if (W < 2 || H < 2) return;

    ctx.clearRect(0, 0, W, H);

    // 1. Base satellite map
    if (this.bgReady) {
      ctx.drawImage(this.bgImage, this.transform.ox, this.transform.oy, this.transform.w, this.transform.h);
      // Darken slightly so data overlays pop
      ctx.fillStyle = 'rgba(7, 13, 24, 0.34)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#091221';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Subtle tactical scanline sweep
    const sweepX = ((this.animTime * 0.14) % 1.35 - 0.15) * W;
    const sweepGrad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 18, 0);
    sweepGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    sweepGrad.addColorStop(0.85, 'rgba(34, 211, 238, 0.055)');
    sweepGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, 0, W, H);

    const byId = new Map<string, DistrictState>();
    for (const d of snapshot.districts) byId.set(d.id, d);

    // 3. Draw district polygons tinted by local infection density
    for (const cfg of DISTRICTS) {
      const st = byId.get(cfg.id);
      if (!st) continue;
      const infPct = (st.infected / st.population) * 100;
      const selected = snapshot.selectedDistrictId === cfg.id && snapshot.screen !== 'title';
      const color = this.infectionColor(infPct);
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (2.2 + Math.min(4, infPct * 1.1)) + cfg.center.x * 7);
      const fillAlpha = Math.min(0.46, 0.12 + infPct * 0.085 + pulse * Math.min(0.11, infPct * 0.025));

      const poly = cfg.polygon.map((p) => this.toScreen(p));
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();

      ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${fillAlpha.toFixed(3)})`;
      ctx.fill();

      ctx.lineWidth = selected ? 2.4 : 1.25;
      ctx.strokeStyle = selected
        ? '#38bdf8'
        : `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.min(0.85, 0.35 + infPct * 0.14).toFixed(3)})`;
      ctx.stroke();
    }

    // 4. Draw transit commuter links & animated flow dots
    const drawnPairs = new Set<string>();
    for (const cfg of DISTRICTS) {
      const a = this.toScreen(cfg.center);
      const stA = byId.get(cfg.id);
      for (const nid of cfg.neighbors) {
        const key = cfg.id < nid ? `${cfg.id}_${nid}` : `${nid}_${cfg.id}`;
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);

        const nCfg = DISTRICTS.find((d) => d.id === nid);
        const stB = byId.get(nid);
        if (!nCfg || !stA || !stB) continue;

        const b = this.toScreen(nCfg.center);
        const avgInfPct = ((stA.infected / stA.population + stB.infected / stB.population) * 50);
        const col = this.infectionColor(avgInfPct);

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.28)`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated transit dot
        const t = (this.animTime * (0.35 + snapshot.speed * 0.08) + cfg.center.x * 2.1) % 1;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.85)`;
        ctx.fill();
      }
    }

    // 5. Draw pulsing hotspot rings, medical hub badge, and crisp district chips
    const compact = W < 540;
    for (const cfg of DISTRICTS) {
      const st = byId.get(cfg.id);
      if (!st) continue;
      const c = this.toScreen(cfg.center);
      const infPct = (st.infected / st.population) * 100;
      const col = this.infectionColor(infPct);
      const selected = snapshot.selectedDistrictId === cfg.id && snapshot.screen !== 'title';

      // Concentric outbreak ripple
      const phase = (this.animTime * (0.65 + Math.min(1.4, infPct * 0.35)) + cfg.center.y * 3) % 1;
      const maxR = (compact ? 22 : 34) + Math.min(24, infPct * 7);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6 + phase * maxR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${((1 - phase) * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Core node dot
      ctx.beginPath();
      ctx.arc(c.x, c.y, selected ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${col.r}, ${col.g}, ${col.b})`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = selected ? '#ffffff' : '#08101e';
      ctx.stroke();

      // Label chip (clamped inside canvas bounds)
      const shortName = compact ? cfg.name.split(' ')[0] : cfg.name;
      const statStr = `${infPct.toFixed(1)}% INF`;
      const tagStr = st.disruptionTag;

      ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 11px "Chakra Petch", sans-serif';
      const nameW = ctx.measureText(shortName).width;
      ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
      const statW = ctx.measureText(statStr).width;
      const chipW = Math.max(nameW, statW) + 16;
      const chipH = tagStr ? (compact ? 40 : 44) : compact ? 29 : 33;

      let bx = c.x - chipW * 0.5;
      let by = c.y + 10;
      bx = Math.max(8, Math.min(W - chipW - 8, bx));
      by = Math.max(8, Math.min(H - chipH - 8, by));

      // Chip backing plate
      ctx.fillStyle = selected ? 'rgba(12, 26, 46, 0.94)' : 'rgba(8, 16, 30, 0.84)';
      this.roundRect(ctx, bx, by, chipW, chipH, 6);
      ctx.fill();
      ctx.lineWidth = selected ? 1.6 : 1;
      ctx.strokeStyle = selected ? '#38bdf8' : `rgba(${col.r}, ${col.g}, ${col.b}, 0.55)`;
      ctx.stroke();

      // District name
      ctx.fillStyle = '#e2e8f0';
      ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(shortName, bx + chipW * 0.5, by + 4);

      // Stat line
      ctx.fillStyle = `rgb(${col.r}, ${col.g}, ${col.b})`;
      ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 10.5px "Space Mono", monospace';
      ctx.fillText(statStr, bx + chipW * 0.5, by + (compact ? 16 : 18));

      // Disruption tag pill if active
      if (tagStr) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 8.5px "Space Mono", monospace';
        ctx.fillText(`! ${tagStr}`, bx + chipW * 0.5, by + (compact ? 28 : 31));
      }

      // Medical hub indicator on Civic Center
      if (cfg.isMedicalHub) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.fillText('+ ICU HUB', c.x, c.y - 18);
      }
    }

    // 6. Subtle vignette edge
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 9, 18, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  private infectionColor(infPct: number): { r: number; g: number; b: number } {
    if (infPct < 0.7) {
      return { r: 34, g: 211, b: 238 }; // cyan
    }
    if (infPct < 2.0) {
      const t = (infPct - 0.7) / 1.3;
      return {
        r: Math.round(34 + (245 - 34) * t),
        g: Math.round(211 + (158 - 211) * t),
        b: Math.round(238 + (11 - 238) * t),
      };
    }
    const t = Math.min(1, (infPct - 2.0) / 2.2);
    return {
      r: Math.round(245 + (244 - 245) * t),
      g: Math.round(158 + (63 - 158) * t),
      b: Math.round(11 + (94 - 11) * t),
    };
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

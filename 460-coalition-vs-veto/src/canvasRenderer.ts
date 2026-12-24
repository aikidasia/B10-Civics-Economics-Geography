import { PARTY_ORDER, getParty } from './data';
import { PartyId } from './types';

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

/**
 * Full-viewport live animated civic-infographic background canvas.
 * Draws subtle slate blueprint grid, dual economic telemetry pulse waves,
 * and particle bursts on major legislative events.
 */
export class AmbientBgCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private time = 0;
  private particles: Particle[] = [];
  private parlEcon = 42;
  private presEcon = 42;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setTelemetry(parlEcon: number, presEcon: number): void {
    this.parlEcon = parlEcon;
    this.presEcon = presEcon;
  }

  public burst(side: 'left' | 'right' | 'center', color: string, count = 24): void {
    const cx = side === 'left' ? this.width * 0.25 : side === 'right' ? this.width * 0.75 : this.width * 0.5;
    const cy = this.height * 0.45;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.5,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  public update(dt: number): void {
    this.time += dt;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Deep slate radial backdrop
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.3, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    grad.addColorStop(0, '#16233d');
    grad.addColorStop(1, '#0b1120');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle civic blueprint grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
    ctx.lineWidth = 1;
    const step = 44;
    ctx.beginPath();
    for (let x = (this.time * 4) % step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Dual ambient telemetry waves (Parliamentary cyan + Presidential amber)
    this.drawWave(ctx, w, h * 0.78, '#38bdf8', 0.14, 18, 0.008, this.time * 0.9, this.parlEcon / 100);
    this.drawWave(ctx, w, h * 0.84, '#fbbf24', 0.12, 16, 0.007, -this.time * 0.75, this.presEcon / 100);

    // Event particles
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawWave(
    ctx: CanvasRenderingContext2D,
    w: number,
    baseY: number,
    color: string,
    alpha: number,
    amp: number,
    freq: number,
    phase: number,
    level: number
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const yOffset = (0.5 - level) * 40;
    for (let x = 0; x <= w; x += 18) {
      const y = baseY + yOffset + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.5 - phase) * (amp * 0.45);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

interface SeatPos {
  x: number;
  y: number;
  angle: number; // PI (left) down to 0 (right)
  partyId: PartyId;
  active: boolean;
}

export interface HemicycleRenderData {
  mode: 'parliamentary' | 'presidential';
  seats: Record<PartyId, number>;
  activeByParty: Record<PartyId, number>; // how many seats in each party are highlighted (coalition or Aye)
  centerValue: string;
  centerSub: string;
  centerColor: string;
  hoveredParty: PartyId | null;
}

/**
 * High-DPI semicircular 100-seat legislative arc renderer.
 * 5 concentric rows: 12 + 16 + 20 + 24 + 28 = 100 seats exactly.
 */
export class HemicycleRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 400;
  private height = 220;
  private seatsLayout: SeatPos[] = [];
  private pulse = 0;
  private lastData: HemicycleRenderData | null = null;
  private readonly rowCounts = [12, 16, 20, 24, 28];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(180, Math.floor(rect.width));
    this.height = Math.max(84, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public hitTestParty(clientX: number, clientY: number): PartyId | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let best: PartyId | null = null;
    let bestDist = 26 * 26;
    for (const s of this.seatsLayout) {
      const dx = s.x - x;
      const dy = s.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        best = s.partyId;
      }
    }
    return best;
  }

  public render(data: HemicycleRenderData, dt: number): void {
    this.pulse += dt * 3.2;
    this.lastData = data;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.9;
    const maxRadius = Math.min(w * 0.44, h * 0.8);
    const minRadius = maxRadius * 0.44;
    const seatRadius = Math.max(2.6, Math.min(6.2, maxRadius * 0.036));

    // Generate 100 seat coordinates across 5 concentric semicircular rows
    const rawCoords: Array<{ x: number; y: number; angle: number }> = [];
    for (let rIdx = 0; rIdx < this.rowCounts.length; rIdx++) {
      const count = this.rowCounts[rIdx];
      const radius = minRadius + ((maxRadius - minRadius) * rIdx) / (this.rowCounts.length - 1);
      for (let i = 0; i < count; i++) {
        // Angle from PI (far left) to 0 (far right)
        const t = count === 1 ? 0.5 : i / (count - 1);
        const angle = Math.PI * (1 - t);
        rawCoords.push({
          x: cx + Math.cos(angle) * radius,
          y: cy - Math.sin(angle) * radius,
          angle,
        });
      }
    }

    // Sort strictly left-to-right by angle so parties form crisp ideological wedges
    rawCoords.sort((a, b) => b.angle - a.angle);

    // Assign party & active status to each of the 100 seats
    const seatList: SeatPos[] = [];
    let cursor = 0;
    for (const id of PARTY_ORDER) {
      const total = data.seats[id];
      const activeCount = data.activeByParty[id];
      for (let i = 0; i < total && cursor < rawCoords.length; i++, cursor++) {
        const pt = rawCoords[cursor];
        seatList.push({
          x: pt.x,
          y: pt.y,
          angle: pt.angle,
          partyId: id,
          active: i < activeCount,
        });
      }
    }
    this.seatsLayout = seatList;

    // Subtle outer guide arc
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, maxRadius + seatRadius + 4, Math.PI, 0);
    ctx.stroke();

    // 51-Seat Majority radial threshold marker (top center, angle PI/2)
    this.drawThresholdLine(ctx, cx, cy, minRadius - 8, maxRadius + seatRadius + 10, Math.PI * 0.49, '51 MAJ', '#38bdf8');

    // Presidential chamber also shows the 67-seat (2/3) Veto Override radial line!
    if (data.mode === 'presidential') {
      const overrideAngle = Math.PI * (1 - 0.67);
      this.drawThresholdLine(ctx, cx, cy, minRadius - 8, maxRadius + seatRadius + 10, overrideAngle, '67 2/3', '#fbbf24');
    }
    ctx.restore();

    // Draw all 100 seats
    const glowPulse = 0.5 + 0.5 * Math.sin(this.pulse);
    for (const s of seatList) {
      const party = getParty(s.partyId);
      const isHover = data.hoveredParty === s.partyId;

      ctx.save();
      if (s.active) {
        ctx.shadowColor = party.color;
        ctx.shadowBlur = isHover ? 12 : 6 + glowPulse * 4;
        ctx.fillStyle = party.color;
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = party.color;
        ctx.globalAlpha = isHover ? 0.55 : 0.24;
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, isHover ? seatRadius * 1.18 : seatRadius, 0, Math.PI * 2);
      ctx.fill();

      if (s.active) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center Chamber Readout
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const valSize = Math.max(12, Math.min(25, maxRadius * 0.17));
    const subSize = Math.max(8, Math.min(11, maxRadius * 0.082));

    ctx.font = `700 ${valSize}px "ChakraPetch", sans-serif`;
    ctx.fillStyle = data.centerColor;
    ctx.fillText(data.centerValue, cx, cy - subSize - 4);

    ctx.font = `700 ${subSize}px "ChakraPetch", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(data.centerSub, cx, cy - 1);
    ctx.restore();
  }

  private drawThresholdLine(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r0: number,
    r1: number,
    angle: number,
    label: string,
    color: string
  ): void {
    const x0 = cx + Math.cos(angle) * r0;
    const y0 = cy - Math.sin(angle) * r0;
    const x1 = cx + Math.cos(angle) * r1;
    const y1 = cy - Math.sin(angle) * r1;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = color;
    ctx.font = '700 10px "ChakraPetch", sans-serif';
    ctx.textAlign = angle > Math.PI * 0.4 ? 'center' : 'left';
    ctx.fillText(label, x1 + (angle > Math.PI * 0.4 ? 0 : 4), Math.max(12, y1 - 3));
    ctx.restore();
  }

  public getLastData(): HemicycleRenderData | null {
    return this.lastData;
  }
}

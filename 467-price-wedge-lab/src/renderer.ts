import type { LabState, MarketMetrics, Point2D, ScenarioConfig } from './types';
import { demandPriceAtQ, supplyPriceAtQ } from './econ';
import { formatPrice } from './scenarios';

export interface PlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_DOMAIN = 100;

function clipPolygonToBox(pts: Point2D[], minQ: number, maxQ: number, minP: number, maxP: number): Point2D[] {
  const clipEdge = (
    poly: Point2D[],
    inside: (p: Point2D) => boolean,
    intersect: (a: Point2D, b: Point2D) => Point2D,
  ): Point2D[] => {
    if (poly.length === 0) return [];
    const out: Point2D[] = [];
    for (let i = 0; i < poly.length; i++) {
      const curr = poly[i];
      const prev = poly[(i + poly.length - 1) % poly.length];
      const currIn = inside(curr);
      const prevIn = inside(prev);
      if (currIn) {
        if (!prevIn) out.push(intersect(prev, curr));
        out.push(curr);
      } else if (prevIn) {
        out.push(intersect(prev, curr));
      }
    }
    return out;
  };

  let res = pts;
  res = clipEdge(
    res,
    (p) => p.q >= minQ,
    (a, b) => {
      const t = (minQ - a.q) / (b.q - a.q || 1e-6);
      return { q: minQ, p: a.p + t * (b.p - a.p) };
    },
  );
  res = clipEdge(
    res,
    (p) => p.q <= maxQ,
    (a, b) => {
      const t = (maxQ - a.q) / (b.q - a.q || 1e-6);
      return { q: maxQ, p: a.p + t * (b.p - a.p) };
    },
  );
  res = clipEdge(
    res,
    (p) => p.p >= minP,
    (a, b) => {
      const t = (minP - a.p) / (b.p - a.p || 1e-6);
      return { q: a.q + t * (b.q - a.q), p: minP };
    },
  );
  res = clipEdge(
    res,
    (p) => p.p <= maxP,
    (a, b) => {
      const t = (maxP - a.p) / (b.p - a.p || 1e-6);
      return { q: a.q + t * (b.q - a.q), p: maxP };
    },
  );
  return res;
}

function polygonCentroid(pts: Point2D[]): Point2D | null {
  if (pts.length < 3) return null;
  let cx = 0;
  let cy = 0;
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const cross = a.q * b.p - b.q * a.p;
    area2 += cross;
    cx += (a.q + b.q) * cross;
    cy += (a.p + b.p) * cross;
  }
  if (Math.abs(area2) < 1e-4) return null;
  return { q: cx / (3 * area2), p: cy / (3 * area2) };
}

function clipLineToBox(
  q0: number,
  p0: number,
  q1: number,
  p1: number,
  minQ = 0,
  maxQ = MAX_DOMAIN,
  minP = 0,
  maxP = MAX_DOMAIN,
): [Point2D, Point2D] | null {
  // Liang-Barsky
  const dq = q1 - q0;
  const dp = p1 - p0;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dq, q0 - minQ],
    [dq, maxQ - q0],
    [-dp, p0 - minP],
    [dp, maxP - p0],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return [
    { q: q0 + t0 * dq, p: p0 + t0 * dp },
    { q: q0 + t1 * dq, p: p0 + t1 * dp },
  ];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export class GraphRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 600;
  private height = 450;
  private dpr = 1;
  private plot: PlotRect = { x: 70, y: 36, w: 460, h: 350 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  resize(cssWidth: number, cssHeight: number): void {
    this.width = Math.max(240, Math.floor(cssWidth));
    this.height = Math.max(220, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    const compact = this.width < 480 || this.height < 360;
    const padLeft = compact ? 68 : 74;
    const padRight = compact ? 24 : 34;
    const padTop = compact ? 18 : 28;
    const padBottom = compact ? 42 : 52;

    this.plot = {
      x: padLeft,
      y: padTop,
      w: Math.max(120, this.width - padLeft - padRight),
      h: Math.max(120, this.height - padTop - padBottom),
    };
  }

  getPlotRect(): PlotRect {
    return this.plot;
  }

  qToX(q: number): number {
    return this.plot.x + (q / MAX_DOMAIN) * this.plot.w;
  }

  pToY(p: number): number {
    return this.plot.y + (1 - p / MAX_DOMAIN) * this.plot.h;
  }

  yToP(y: number): number {
    const norm = (1 - (y - this.plot.y) / this.plot.h) * MAX_DOMAIN;
    return Math.max(4, Math.min(96, norm));
  }

  hitTestBar(x: number, y: number, state: LabState): 'ceiling' | 'floor' | null {
    if (x < this.plot.x - 16 || x > this.plot.x + this.plot.w + 24) return null;
    const grabRadius = 24; // 48px vertical touch target

    const hasCeiling = state.mode === 'ceiling' || state.mode === 'both';
    const hasFloor = state.mode === 'floor' || state.mode === 'both';

    const distC = hasCeiling ? Math.abs(y - this.pToY(state.ceilingPrice)) : Infinity;
    const distF = hasFloor ? Math.abs(y - this.pToY(state.floorPrice)) : Infinity;

    if (distC <= grabRadius && distC <= distF) return 'ceiling';
    if (distF <= grabRadius) return 'floor';
    return null;
  }

  render(state: LabState, metrics: MarketMetrics, scenario: ScenarioConfig): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Warm archival textbook paper backdrop
    ctx.fillStyle = '#FBF8F1';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle warm paper corner vignette
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      Math.min(this.width, this.height) * 0.25,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78,
    );
    vig.addColorStop(0, 'rgba(255,255,255,0)');
    vig.addColorStop(1, 'rgba(180, 166, 138, 0.13)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    const { x, y, w, h } = this.plot;

    // 2. Plot paper surface + crisp engineering grid
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(x, y, w, h);

    for (let i = 0; i <= 10; i++) {
      const gx = this.qToX(i * 10);
      const gy = this.pToY(i * 10);
      const isMajor = i % 2 === 0;

      ctx.strokeStyle = isMajor ? 'rgba(148, 138, 118, 0.28)' : 'rgba(148, 138, 118, 0.13)';
      ctx.lineWidth = isMajor ? 1 : 0.75;

      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // 3. Clipped plot interior: Surplus polygons, DWL, curves, shortage/surplus stripes
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Consumer Surplus polygon (sky blue)
    this.drawWelfarePoly(
      metrics.csPoly,
      'rgba(37, 137, 224, 0.23)',
      'rgba(2, 132, 199, 0.45)',
      'CS',
      '#0369A1',
      false,
    );

    // Producer Surplus polygon (emerald teal)
    this.drawWelfarePoly(
      metrics.psPoly,
      'rgba(16, 168, 120, 0.23)',
      'rgba(5, 150, 105, 0.45)',
      'PS',
      '#047857',
      false,
    );

    // Deadweight Loss wedge (warm amber/coral with diagonal hatch)
    this.drawWelfarePoly(
      metrics.dwlPoly,
      'rgba(234, 88, 12, 0.30)',
      'rgba(194, 65, 12, 0.72)',
      'DWL',
      '#9A3412',
      true,
    );

    // Equilibrium dashed guide lines
    const eqX = this.qToX(metrics.qStar);
    const eqY = this.pToY(metrics.pStar);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, eqY);
    ctx.lineTo(eqX, eqY);
    ctx.lineTo(eqX, y + h);
    ctx.stroke();
    ctx.restore();

    // Vertical transacted quantity guide line when binding
    if (metrics.status === 'binding-ceiling' || metrics.status === 'binding-floor') {
      const qtX = this.qToX(metrics.qtyTransacted);
      const pD = Math.min(MAX_DOMAIN, Math.max(0, demandPriceAtQ(metrics.qtyTransacted, metrics.demandIntercept, metrics.demandSlope)));
      const pS = Math.min(MAX_DOMAIN, Math.max(0, supplyPriceAtQ(metrics.qtyTransacted, metrics.supplyIntercept, metrics.supplySlope)));
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(194, 65, 12, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(qtX, this.pToY(Math.max(pD, pS)));
      ctx.lineTo(qtX, y + h);
      ctx.stroke();
      ctx.restore();
    }

    // Ghosted original Demand curve D₀ during Panic Buying Shock
    if (state.shockLevel > 0.03) {
      this.drawCurve(
        0,
        demandPriceAtQ(0, metrics.baseDemandIntercept, metrics.demandSlope),
        MAX_DOMAIN,
        demandPriceAtQ(MAX_DOMAIN, metrics.baseDemandIntercept, metrics.demandSlope),
        'rgba(37, 99, 235, 0.34)',
        2.2,
        [6, 5],
        'D₀',
        true,
      );

      // Shift arrow from D₀ to D₁
      const arrowP = Math.min(82, Math.max(22, metrics.pStar + 8));
      const qOld = (metrics.baseDemandIntercept - arrowP) / metrics.demandSlope;
      const qNew = (metrics.demandIntercept - arrowP) / metrics.demandSlope;
      if (qOld > 6 && qNew < 94 && qNew - qOld > 2) {
        const ax0 = this.qToX(qOld) + 6;
        const ax1 = this.qToX(qNew) - 6;
        const ay = this.pToY(arrowP);
        if (ax1 - ax0 > 10) {
          ctx.save();
          ctx.strokeStyle = '#DC2626';
          ctx.fillStyle = '#DC2626';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ax0, ay);
          ctx.lineTo(ax1, ay);
          ctx.stroke();
          // Arrowhead
          ctx.beginPath();
          ctx.moveTo(ax1 + 2, ay);
          ctx.lineTo(ax1 - 7, ay - 4.5);
          ctx.lineTo(ax1 - 7, ay + 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Active Supply curve (S)
    this.drawCurve(
      0,
      supplyPriceAtQ(0, metrics.supplyIntercept, metrics.supplySlope),
      MAX_DOMAIN,
      supplyPriceAtQ(MAX_DOMAIN, metrics.supplyIntercept, metrics.supplySlope),
      '#059669',
      3.2,
      [],
      'S',
      false,
    );

    // Active Demand curve (D or D₁)
    this.drawCurve(
      0,
      demandPriceAtQ(0, metrics.demandIntercept, metrics.demandSlope),
      MAX_DOMAIN,
      demandPriceAtQ(MAX_DOMAIN, metrics.demandIntercept, metrics.demandSlope),
      state.shockLevel > 0.2 ? '#1D4ED8' : '#2563EB',
      3.2,
      [],
      state.shockLevel > 0.2 ? 'D₁' : 'D',
      false,
    );

    // Pulsing Red Shortage Warning Stripe (Binding Ceiling)
    if (metrics.status === 'binding-ceiling' && metrics.shortage > 0.2) {
      this.drawGapStripe(
        metrics.qtySuppliedAtControl,
        metrics.qtyDemandedAtControl,
        metrics.marketPrice,
        'shortage',
        `SHORTAGE: ${metrics.shortage.toFixed(1)}${scenario.qtyUnit}`,
        state.time,
      );
    }

    // Violet Surplus Stripe (Binding Floor)
    if (metrics.status === 'binding-floor' && metrics.surplus > 0.2) {
      this.drawGapStripe(
        metrics.qtyDemandedAtControl,
        metrics.qtySuppliedAtControl,
        metrics.marketPrice,
        'surplus',
        `SURPLUS: ${metrics.surplus.toFixed(1)}${scenario.qtyUnit}`,
        state.time,
      );
    }

    // Equilibrium marker dot
    ctx.save();
    ctx.beginPath();
    ctx.arc(eqX, eqY, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#1B2432';
    ctx.stroke();

    // Small E* label near equilibrium
    const eqLabelX = eqX + 10;
    const eqLabelY = eqY - 12;
    ctx.font = '700 12px "SpaceMono", monospace';
    ctx.fillStyle = '#1B2432';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('E*', eqLabelX, eqLabelY);
    ctx.restore();

    ctx.restore(); // End plot clip

    // 4. Crisp Axes & Tick Marks
    this.drawAxes(metrics, scenario);

    // 5. Draggable Glowing Policy Bars (drawn over plot & slightly past right edge for handle)
    const hasCeiling = state.mode === 'ceiling' || state.mode === 'both';
    const hasFloor = state.mode === 'floor' || state.mode === 'both';

    if (hasFloor) {
      this.drawPolicyBar(
        'floor',
        state.floorPrice,
        metrics.floorBinding || metrics.status === 'deadlock',
        state.draggingBar === 'floor',
        state.hoveredBar === 'floor',
        scenario,
        state.time,
      );
    }
    if (hasCeiling) {
      this.drawPolicyBar(
        'ceiling',
        state.ceilingPrice,
        metrics.ceilingBinding || metrics.status === 'deadlock',
        state.draggingBar === 'ceiling',
        state.hoveredBar === 'ceiling',
        scenario,
        state.time,
      );
    }

    // 6. Panic Shock badge inside top-left of plot when active
    if (state.shockLevel > 0.15) {
      ctx.save();
      const pulse = 0.7 + 0.3 * Math.sin(state.time * 6.5);
      const bx = x + 12;
      const by = y + 10;
      const label = '⚡ PANIC BUYING SHOCK (D₀ → D₁)';
      ctx.font = '700 11px "SpaceMono", monospace';
      const tw = ctx.measureText(label).width;
      drawRoundedRect(ctx, bx, by, tw + 18, 24, 6);
      ctx.fillStyle = `rgba(220, 38, 38, ${0.88 + 0.1 * pulse})`;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 9, by + 12);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawWelfarePoly(
    rawPoly: Point2D[],
    fill: string,
    stroke: string,
    label: string,
    labelColor: string,
    hatched: boolean,
  ): void {
    const poly = clipPolygonToBox(rawPoly, 0, MAX_DOMAIN, 0, MAX_DOMAIN);
    if (poly.length < 3) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const px = this.qToX(poly[i].q);
      const py = this.pToY(poly[i].p);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    if (hatched) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(194, 65, 12, 0.25)';
      ctx.lineWidth = 1.4;
      const step = 9;
      for (let d = -this.plot.h; d < this.plot.w + this.plot.h; d += step) {
        ctx.beginPath();
        ctx.moveTo(this.plot.x + d, this.plot.y);
        ctx.lineTo(this.plot.x + d - this.plot.h, this.plot.y + this.plot.h);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Draw label at centroid if polygon is large enough visually
    const centroid = polygonCentroid(poly);
    if (centroid) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of poly) {
        const sx = this.qToX(p.q);
        const sy = this.pToY(p.p);
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy);
        maxY = Math.max(maxY, sy);
      }
      if (maxX - minX > 22 && maxY - minY > 18) {
        const cx = this.qToX(centroid.q);
        const cy = this.pToY(centroid.p);
        ctx.font = '700 12px "SpaceMono", monospace';
        const tw = ctx.measureText(label).width;
        drawRoundedRect(ctx, cx - tw / 2 - 5, cy - 9, tw + 10, 18, 4);
        ctx.fillStyle = 'rgba(255, 253, 249, 0.82)';
        ctx.fill();
        ctx.fillStyle = labelColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, cy);
      }
    }

    ctx.restore();
  }

  private drawCurve(
    q0: number,
    p0: number,
    q1: number,
    p1: number,
    color: string,
    lineWidth: number,
    dash: number[],
    tag: string,
    isGhost: boolean,
  ): void {
    const clipped = clipLineToBox(q0, p0, q1, p1);
    if (!clipped) return;
    const [a, b] = clipped;
    const x0 = this.qToX(a.q);
    const y0 = this.pToY(a.p);
    const x1 = this.qToX(b.q);
    const y1 = this.pToY(b.p);

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    if (dash.length > 0) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Endcap badge near right/upper end of curve (pulled inward 18px so it never clips)
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const inset = Math.min(20, len * 0.2);
    const bx = x1 - (dx / len) * inset;
    const by = y1 - (dy / len) * inset;

    ctx.font = '700 12px "SpaceMono", monospace';
    const r = 11;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = isGhost ? 'rgba(255, 253, 249, 0.88)' : color;
    ctx.fill();
    if (isGhost) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = isGhost ? color : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, bx, by + 0.5);

    ctx.restore();
  }

  private drawGapStripe(
    qLeft: number,
    qRight: number,
    priceNorm: number,
    kind: 'shortage' | 'surplus',
    label: string,
    time: number,
  ): void {
    const clampedL = Math.max(0, Math.min(MAX_DOMAIN, qLeft));
    const clampedR = Math.max(0, Math.min(MAX_DOMAIN, qRight));
    if (clampedR - clampedL < 0.4) return;

    const xL = this.qToX(clampedL);
    const xR = this.qToX(clampedR);
    const barY = this.pToY(priceNorm);
    const bandH = 18;
    const isShortage = kind === 'shortage';

    // Position stripe just below ceiling bar (for shortage) or just above floor bar (for surplus)
    const stripeY = isShortage ? barY + 2 : barY - bandH - 2;
    const pulse = 0.5 + 0.5 * Math.sin(time * (isShortage ? 6.2 : 3.5));

    const ctx = this.ctx;
    ctx.save();

    // Glowing backdrop
    if (isShortage) {
      ctx.shadowColor = `rgba(239, 68, 68, ${0.35 + 0.35 * pulse})`;
      ctx.shadowBlur = 12 + 6 * pulse;
    }

    drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
    ctx.fillStyle = isShortage
      ? `rgba(239, 68, 68, ${0.28 + 0.22 * pulse})`
      : `rgba(124, 58, 237, ${0.22 + 0.12 * pulse})`;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Animated diagonal hazard stripes clipped to the gap band
    ctx.save();
    drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
    ctx.clip();
    const stripeSpacing = 12;
    const offset = (time * (isShortage ? 34 : 18)) % stripeSpacing;
    ctx.strokeStyle = isShortage
      ? `rgba(220, 38, 38, ${0.52 + 0.28 * pulse})`
      : `rgba(109, 40, 217, 0.42)`;
    ctx.lineWidth = 4.5;
    for (let sx = xL - bandH - stripeSpacing + offset; sx < xR + bandH + stripeSpacing; sx += stripeSpacing) {
      ctx.beginPath();
      ctx.moveTo(sx, stripeY + bandH + 2);
      ctx.lineTo(sx + bandH, stripeY - 2);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp border around gap
    drawRoundedRect(ctx, xL, stripeY, xR - xL, bandH, 4);
    ctx.strokeStyle = isShortage ? '#DC2626' : '#6D28D9';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vertical end-cap dots at Q_s and Q_d on the bar
    for (const px of [xL, xR]) {
      ctx.beginPath();
      ctx.arc(px, barY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isShortage ? '#DC2626' : '#6D28D9';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Callout pill centered over/under the gap (clamped inside plot)
    ctx.font = '700 11px "SpaceMono", monospace';
    const tw = ctx.measureText(label).width;
    const pillW = tw + 14;
    const pillH = 20;
    const midX = (xL + xR) * 0.5;
    const pillX = Math.max(this.plot.x + 6, Math.min(this.plot.x + this.plot.w - pillW - 6, midX - pillW / 2));
    const pillY = isShortage
      ? Math.min(this.plot.y + this.plot.h - pillH - 4, stripeY + bandH + 4)
      : Math.max(this.plot.y + 4, stripeY - pillH - 4);

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 5);
    ctx.fillStyle = isShortage ? '#B91C1C' : '#5B21B6';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  private drawAxes(metrics: MarketMetrics, scenario: ScenarioConfig): void {
    const ctx = this.ctx;
    const { x, y, w, h } = this.plot;
    const compact = this.width < 480;

    ctx.save();
    // Sharp textbook axes
    ctx.strokeStyle = '#1B2432';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();

    // Subtle top/right border
    ctx.strokeStyle = 'rgba(27, 36, 50, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();

    // Equilibrium P* and Q* axis coordinates
    const eqX = this.qToX(metrics.qStar);
    const eqY = this.pToY(metrics.pStar);

    // Ticks
    ctx.font = `${compact ? 10 : 11}px "SpaceMono", monospace`;
    ctx.fillStyle = '#556070';

    for (let i = 0; i <= 5; i++) {
      const val = i * 20;
      // Y-axis ticks (Price)
      const py = this.pToY(val);
      ctx.strokeStyle = '#1B2432';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 5, py);
      ctx.lineTo(x, py);
      ctx.stroke();

      if (Math.abs(py - eqY) > 14) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatPrice(val, scenario), x - 9, py);
      }

      // X-axis ticks (Quantity)
      const qx = this.qToX(val);
      ctx.beginPath();
      ctx.moveTo(qx, y + h);
      ctx.lineTo(qx, y + h + 5);
      ctx.stroke();

      if (Math.abs(qx - eqX) > 18) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${val}k`, qx, y + h + 8);
      }
    }

    // Equilibrium P* and Q* axis markers
    ctx.font = '700 10px "SpaceMono", monospace';

    // P* pill on Y-axis
    const pStarText = 'P*';
    drawRoundedRect(ctx, x - 28, eqY - 8, 22, 16, 4);
    ctx.fillStyle = '#1B2432';
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pStarText, x - 17, eqY + 0.5);

    // Q* pill on X-axis
    drawRoundedRect(ctx, eqX - 11, y + h + 4, 22, 16, 4);
    ctx.fillStyle = '#1B2432';
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.fillText('Q*', eqX, y + h + 12.5);

    // Axis titles
    ctx.font = `700 ${compact ? 11 : 12}px "Spectral", Georgia, serif`;
    ctx.fillStyle = '#1B2432';

    // X-axis title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`Quantity (${scenario.qtyUnit})`, x + w / 2, this.height - 6);

    // Y-axis title (rotated)
    ctx.save();
    ctx.translate(14, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`Price (${scenario.priceUnit})`, 0, 0);
    ctx.restore();

    ctx.restore();
  }

  private drawPolicyBar(
    kind: 'ceiling' | 'floor',
    priceNorm: number,
    isBinding: boolean,
    isDragging: boolean,
    isHovered: boolean,
    scenario: ScenarioConfig,
    time: number,
  ): void {
    const ctx = this.ctx;
    const { x, w } = this.plot;
    const barY = this.pToY(priceNorm);
    const isCeiling = kind === 'ceiling';

    const activeColor = isCeiling ? '#DC2626' : '#6D28D9';
    const glowColor = isCeiling ? 'rgba(220, 38, 38, 0.45)' : 'rgba(109, 40, 217, 0.42)';
    const idleColor = '#64748B';
    const lineColor = isBinding ? activeColor : idleColor;

    ctx.save();

    // Glowing aura behind bar
    const glowPulse = isBinding ? 0.65 + 0.35 * Math.sin(time * 4.2) : 0.35;
    ctx.strokeStyle = isBinding ? glowColor : 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = isDragging ? 11 : isHovered ? 9 : 7;
    ctx.beginPath();
    ctx.moveTo(x, barY);
    ctx.lineTo(x + w, barY);
    ctx.stroke();

    // Main policy bar line
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = isDragging ? 3.5 : 2.8;
    if (!isBinding) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(x, barY);
    ctx.lineTo(x + w, barY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Non-binding status pill (positioned right-of-center to avoid CS/PS labels)
    if (!isBinding) {
      const nbText = `${isCeiling ? 'CEILING' : 'FLOOR'}: NON-BINDING (No Market Effect)`;
      ctx.font = '700 10.5px "SpaceMono", monospace';
      const tw = ctx.measureText(nbText).width;
      const pillW = tw + 16;
      const pillX = Math.max(x + 10, x + w * 0.52 - pillW * 0.5);
      const pillY = isCeiling ? barY - 25 : barY + 7;
      if (pillW < w - 16) {
        drawRoundedRect(ctx, pillX, pillY, pillW, 19, 5);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.96)';
        ctx.fill();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(nbText, pillX + 8, pillY + 9.5);
      }
    }

    // Tactile draggable pill handle on the right side of the bar
    const handleText = `${isCeiling ? 'CEILING' : 'FLOOR'} ${formatPrice(priceNorm, scenario)}`;
    ctx.font = '700 11px "SpaceMono", monospace';
    const textW = ctx.measureText(handleText).width;
    const handleW = textW + 30;
    const handleH = 26;
    const handleX = x + w - handleW + 8;
    const handleY = barY - handleH / 2;

    if (isBinding || isDragging || isHovered) {
      ctx.shadowColor = isBinding ? glowColor : 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = isDragging ? 14 : 8 * glowPulse;
    }

    drawRoundedRect(ctx, handleX, handleY, handleW, handleH, 13);
    ctx.fillStyle = isBinding ? activeColor : isDragging || isHovered ? '#334155' : '#475569';
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = isDragging ? 2.2 : 1.5;
    ctx.stroke();

    // Grip dots (2x3 tactile dots on left of handle)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.beginPath();
        ctx.arc(handleX + 10 + c * 4, handleY + 8 + r * 5, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Label text
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(handleText, handleX + 20, barY + 0.5);

    ctx.restore();
  }
}

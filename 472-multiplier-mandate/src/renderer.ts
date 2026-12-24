import {
  computeQuarterlyInterest,
  computeTotalGdpImpact,
  DEFAULT_DEBT_TO_GDP,
  evaluateCreditRating,
} from './simulation';
import type { CreditRating, SimulationState } from './types';

interface RippleRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

function ratingColor(rating: CreditRating): string {
  switch (rating) {
    case 'AAA':
      return '#10b981';
    case 'AA':
      return '#38bdf8';
    case 'BBB':
      return '#f59e0b';
    case 'JUNK':
      return '#ef4444';
  }
}

function formatSignedB(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}$${Math.abs(rounded).toFixed(Math.abs(rounded % 1) > 0.05 ? 1 : 0)}B`;
}

export class DashboardRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;

  private width = 800;
  private height = 600;
  private dpr = 1;

  private time = 0;
  private beamAngle = 0;
  private beamVelocity = 0;
  private ripples: RippleRing[] = [];
  private particles: AmbientParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/bg_treasury.jpg';

    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.006 - Math.random() * 0.01,
        r: 1 + Math.random() * 1.8,
        alpha: 0.12 + Math.random() * 0.25,
      });
    }

    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(220, Math.floor(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
  }

  public triggerRipple(color: string, maxRadius = 150): void {
    this.ripples.push({
      radius: 14,
      maxRadius,
      alpha: 0.85,
      color,
    });
  }

  public update(dt: number, state: SimulationState): void {
    this.time += dt;

    // Target scale tilt angle based on GDP gap (or gentle breathing wave on title screen)
    let targetAngle = 0;
    if (state.screen === 'title') {
      targetAngle = Math.sin(this.time * 0.9) * 0.14;
    } else {
      const displayGdp =
        state.phase === 'cascading' ? state.cascadeDisplayedGdp : state.currentGdp;
      const gap = displayGdp - state.potentialGdp;
      // Negative gap tilts left (negative angle), positive tilts right
      targetAngle = Math.max(-0.28, Math.min(0.28, (gap / 90) * 0.26));
    }

    // Spring-damper physics for tactile executive scale motion
    const stiffness = 36;
    const damping = 7.5;
    const accel = (targetAngle - this.beamAngle) * stiffness - this.beamVelocity * damping;
    this.beamVelocity += accel * dt;
    this.beamAngle += this.beamVelocity * dt;

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5) + dt * 28;
      r.alpha -= dt * 0.95;
      if (r.alpha <= 0.01) {
        this.ripples.splice(i, 1);
      }
    }

    // Update ambient telemetry particles
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }
  }

  public render(state: SimulationState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;

    this.drawBackdrop(ctx, w, h);

    const pad = w < 520 ? 10 : 16;
    const gapY = w < 520 ? 10 : 14;
    const upperH = Math.floor((h - pad * 2 - gapY) * 0.57);
    const lowerH = h - pad * 2 - gapY - upperH;

    this.drawFiscalScalePanel(ctx, pad, pad, w - pad * 2, upperH, state);
    this.drawDebtCurvePanel(ctx, pad, pad + upperH + gapY, w - pad * 2, lowerH, state);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#091019';
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded && this.bgImage.width > 0) {
      const imgAspect = this.bgImage.width / this.bgImage.height;
      const canvasAspect = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (canvasAspect > imgAspect) {
        dh = w / imgAspect;
        dy = (h - dh) * 0.5;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle executive blueprint grid
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.045)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    // Ambient floating dust/data motes
    for (const p of this.particles) {
      ctx.fillStyle = `rgba(52, 211, 153, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPanelFrame(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 22, 34, 0.84)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawFiscalScalePanel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    state: SimulationState
  ): void {
    this.drawPanelFrame(ctx, x, y, w, h);

    const compact = w < 520 || h < 230;
    const displayGdp =
      state.phase === 'cascading' ? state.cascadeDisplayedGdp : state.currentGdp;
    const gap = displayGdp - state.potentialGdp;
    const absGap = Math.abs(gap);

    const statusColor =
      absGap <= 5 ? '#10b981' : gap < 0 ? '#38bdf8' : '#f59e0b';
    const gapLabel =
      absGap <= 5
        ? 'EQUILIBRIUM'
        : gap < 0
          ? `RECESSION GAP ${formatSignedB(gap)}`
          : `INFLATION GAP ${formatSignedB(gap)}`;

    // Panel Header
    ctx.save();
    ctx.font = `700 ${compact ? 11 : 13}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FISCAL-STIMULUS EQUILIBRIUM SCALE', x + 14, y + 19);

    // Status pill on right
    ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
    const pillW = Math.min(w * 0.54, ctx.measureText(gapLabel).width + 20);
    const pillX = x + w - pillW - 12;
    const pillY = y + 8;
    ctx.fillStyle = `${statusColor}22`;
    ctx.strokeStyle = `${statusColor}88`;
    ctx.lineWidth = 1;
    this.roundRect(ctx, pillX, pillY, pillW, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = statusColor;
    ctx.textAlign = 'center';
    ctx.fillText(gapLabel, pillX + pillW / 2, pillY + 11.5);
    ctx.restore();

    // Scale center & geometry
    const showCascade =
      (state.phase === 'cascading' || state.phase === 'resolved') &&
      state.cascadeRounds.length > 0;
    const cx = showCascade && w > 540 ? x + w * 0.34 : x + w * 0.5;
    const meterReserve = compact ? 38 : 52;
    const pivotY = y + 34 + (h - 34 - meterReserve) * (compact ? 0.34 : 0.44);
    const beamHalf = Math.min(compact ? 78 : 120, (showCascade && w > 540 ? w * 0.27 : w * 0.36));

    // Ripples around fulcrum
    ctx.save();
    for (const r of this.ripples) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, pivotY, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Equilibrium halo behind fulcrum
    ctx.save();
    const glow = ctx.createRadialGradient(cx, pivotY, 4, cx, pivotY, beamHalf * 0.95);
    glow.addColorStop(0, `${statusColor}33`);
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, pivotY, beamHalf * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Vertical pillar & base
    const baseY = y + h - meterReserve - 10;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(cx, baseY);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, cx - 34, baseY - 6, 68, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Reference level horizon line
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - beamHalf - 16, pivotY);
    ctx.lineTo(cx + beamHalf + 16, pivotY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tilting beam endpoints
    const cosA = Math.cos(this.beamAngle);
    const sinA = Math.sin(this.beamAngle);
    const lx = cx - beamHalf * cosA;
    const ly = pivotY - beamHalf * sinA;
    const rx = cx + beamHalf * cosA;
    const ry = pivotY + beamHalf * sinA;

    // Beam shadow/glow
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = statusColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hanging pans
    const panDrop = compact ? 30 : 38;
    const panW = compact ? 58 : 76;
    this.drawScalePan(
      ctx,
      lx,
      ly,
      panDrop,
      panW,
      'CURRENT GDP',
      `$${Math.round(displayGdp)}B`,
      statusColor,
      compact
    );
    this.drawScalePan(
      ctx,
      rx,
      ry,
      panDrop,
      panW,
      'POTENTIAL',
      `$${Math.round(state.potentialGdp)}B`,
      '#fbbf24',
      compact
    );

    // Fulcrum jewel
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cascade Waterfall panel on right half (when cascading/resolved on wide enough canvas)
    if (showCascade && w > 540) {
      this.drawCascadeWaterfall(
        ctx,
        x + w * 0.62,
        y + 42,
        w * 0.35,
        h - 42 - meterReserve - 6,
        state
      );
    }

    // Bottom horizontal Output Gap Gauge bar
    this.drawGapGauge(
      ctx,
      x + 16,
      y + h - meterReserve + 6,
      w - 32,
      meterReserve - 14,
      state,
      displayGdp,
      compact
    );
  }

  private drawScalePan(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    drop: number,
    panW: number,
    label: string,
    value: string,
    accent: string,
    compact: boolean
  ): void {
    const panY = anchorY + drop;
    ctx.save();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(anchorX - panW * 0.38, panY);
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(anchorX + panW * 0.38, panY);
    ctx.stroke();

    // Glowing tray
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, anchorX - panW / 2, panY, panW, compact ? 32 : 38, 7);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${compact ? 9 : 10}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, anchorX, panY + (compact ? 10 : 12));

    ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(value, anchorX, panY + (compact ? 23 : 27));
    ctx.restore();
  }

  private drawCascadeWaterfall(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    state: SimulationState
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(9, 16, 26, 0.72)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`MULTIPLIER CASCADE (MPC ${state.scenario.mpc.toFixed(2)})`, x + 10, y + 8);

    const rounds = state.cascadeRounds;
    const maxAbs = Math.max(
      12,
      ...rounds.map((r) => Math.abs(r.totalDelta))
    );

    const rowAreaY = y + 28;
    const rowH = Math.max(18, Math.floor((h - 36) / rounds.length));
    const barStartX = x + 76;
    const barMaxW = Math.max(40, w - 142);

    rounds.forEach((r, idx) => {
      const ry = rowAreaY + idx * rowH;
      const isReached =
        state.phase === 'resolved' || idx <= state.cascadeActiveRound;
      const isActive =
        state.phase === 'cascading' && idx === state.cascadeActiveRound;

      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = isReached ? '#e2e8f0' : '#475569';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, x + 10, ry + rowH * 0.5);

      // Bar track
      const barY = ry + rowH * 0.24;
      const barH = Math.max(8, rowH * 0.52);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
      this.roundRect(ctx, barStartX, barY, barMaxW, barH, 3);
      ctx.fill();

      if (isReached) {
        const ratio = Math.min(1, Math.abs(r.totalDelta) / maxAbs);
        const fillW = Math.max(3, ratio * barMaxW);
        const col = r.totalDelta >= 0 ? '#10b981' : '#f59e0b';
        ctx.fillStyle = isActive ? '#34d399' : col;
        if (isActive) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 10;
        }
        this.roundRect(ctx, barStartX, barY, fillW, barH, 3);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = isReached
        ? r.totalDelta >= 0
          ? '#34d399'
          : '#fbbf24'
        : '#475569';
      ctx.textAlign = 'right';
      ctx.fillText(
        isReached ? formatSignedB(r.totalDelta) : '--',
        x + w - 10,
        ry + rowH * 0.5
      );
    });

    ctx.restore();
  }

  private drawGapGauge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    state: SimulationState,
    displayGdp: number,
    compact: boolean
  ): void {
    const trackY = y + h * 0.45;
    const trackH = 10;
    const maxRange = 120; // -$120B to +$120B
    const toX = (gapVal: number) => {
      const clamped = Math.max(-maxRange, Math.min(maxRange, gapVal));
      return x + ((clamped + maxRange) / (maxRange * 2)) * w;
    };

    ctx.save();
    // Background bar
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, trackY - trackH / 2, w, trackH, 5);
    ctx.fill();
    ctx.stroke();

    // Equilibrium sweet spot (±$5B)
    const eqLeft = toX(-5);
    const eqRight = toX(5);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.fillRect(eqLeft, trackY - trackH / 2, eqRight - eqLeft, trackH);

    // Center 0 tick
    const zeroX = toX(0);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(zeroX, trackY - 9);
    ctx.lineTo(zeroX, trackY + 9);
    ctx.stroke();

    // Forecast marker when planning & calcAidEnabled
    if (state.screen === 'playing' && state.phase === 'planning' && state.calcAidEnabled) {
      const impact = computeTotalGdpImpact(state.deltaG, state.deltaT, state.scenario.mpc);
      const projGap = state.startingGdp + impact - state.potentialGdp;
      const projX = toX(projGap);
      const currX = toX(state.startingGdp - state.potentialGdp);

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(currX, trackY);
      ctx.lineTo(projX, trackY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(projX, trackY - 12);
      ctx.lineTo(projX - 5, trackY - 19);
      ctx.lineTo(projX + 5, trackY - 19);
      ctx.closePath();
      ctx.fill();
    }

    // Current GDP gap marker
    const curGap = displayGdp - state.potentialGdp;
    const markerX = toX(curGap);
    const markerColor =
      Math.abs(curGap) <= 5 ? '#10b981' : curGap < 0 ? '#38bdf8' : '#f59e0b';
    ctx.fillStyle = markerColor;
    ctx.shadowColor = markerColor;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(markerX, trackY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Axis labels
    ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
    ctx.fillStyle = '#64748b';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('-$120B RECESSION', x, trackY + 9);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#10b981';
    ctx.fillText('0B POTENTIAL', zeroX, trackY + 9);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.fillText('+$120B INFLATION', x + w, trackY + 9);
    ctx.restore();
  }

  private drawDebtCurvePanel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    state: SimulationState
  ): void {
    this.drawPanelFrame(ctx, x, y, w, h);

    const compact = w < 520 || h < 180;

    // Header row
    ctx.save();
    ctx.font = `700 ${compact ? 10.5 : 13}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      compact ? 'DEBT-TO-GDP CURVE' : 'NATIONAL DEBT-TO-GDP CURVE & CREDIT TIERS',
      x + 14,
      y + 18
    );

    const debtSummary = compact
      ? `$${Math.round(state.nationalDebt)}B · ${state.bondYield.toFixed(1)}% · $${state.quarterlyInterest}B/Q`
      : `DEBT $${Math.round(state.nationalDebt)}B  |  YIELD ${state.bondYield.toFixed(1)}%  |  INT $${state.quarterlyInterest}B/Q`;
    ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
    ctx.fillStyle = ratingColor(state.creditRating);
    ctx.textAlign = 'right';
    ctx.fillText(debtSummary, x + w - 14, y + 18);
    ctx.restore();

    const plotX = x + 46;
    const plotY = y + 34;
    const plotW = w - 62;
    const plotH = h - 58;
    if (plotW < 60 || plotH < 40) return;

    const minY = 40;
    const maxY = 155;
    const toPlotY = (pct: number) => {
      const clamped = Math.max(minY, Math.min(maxY, pct));
      return plotY + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
    };

    ctx.save();
    // Shaded Credit Tier Bands
    const bands: Array<{ lo: number; hi: number; fill: string; label: string; color: string }> = [
      { lo: 40, hi: 80, fill: 'rgba(16, 185, 129, 0.08)', label: 'AAA', color: '#10b981' },
      { lo: 80, hi: 100, fill: 'rgba(56, 189, 248, 0.08)', label: 'AA', color: '#38bdf8' },
      { lo: 100, hi: 120, fill: 'rgba(245, 158, 11, 0.10)', label: 'BBB', color: '#f59e0b' },
      { lo: 120, hi: 155, fill: 'rgba(239, 68, 68, 0.12)', label: 'JUNK', color: '#ef4444' },
    ];

    for (const b of bands) {
      const yTop = toPlotY(b.hi);
      const yBot = toPlotY(b.lo);
      ctx.fillStyle = b.fill;
      ctx.fillRect(plotX, yTop, plotW, yBot - yTop);

      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = `${b.color}cc`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, plotX + plotW - 6, (yTop + yBot) * 0.5);
    }

    // Horizontal threshold lines & Y-axis labels
    const ticks = [60, 80, 100, 120, DEFAULT_DEBT_TO_GDP];
    for (const t of ticks) {
      const ty = toPlotY(t);
      ctx.strokeStyle =
        t === DEFAULT_DEBT_TO_GDP
          ? 'rgba(239, 68, 68, 0.7)'
          : 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = t === DEFAULT_DEBT_TO_GDP ? 1.4 : 1;
      if (t === DEFAULT_DEBT_TO_GDP) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX, ty);
      ctx.lineTo(plotX + plotW, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = t === DEFAULT_DEBT_TO_GDP ? '#f87171' : '#64748b';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${t}%`, plotX - 6, ty);
    }

    // X-axis domain
    const maxQ = Math.max(
      state.mode === 'campaign' ? state.maxQuarters : 8,
      state.quarter + 1
    );
    const toPlotX = (q: number) => plotX + (q / maxQ) * plotW;

    // Historical debt curve
    const pts = state.debtCurve;
    if (pts.length > 0) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = 'rgba(52, 211, 153, 0.45)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const px = toPlotX(pt.quarter);
        const py = toPlotY(pt.debtToGdp);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Projected next quarter dashed segment during planning
      if (state.screen === 'playing' && state.phase === 'planning') {
        const last = pts[pts.length - 1];
        const impact = computeTotalGdpImpact(state.deltaG, state.deltaT, state.scenario.mpc);
        const projGdp = Math.max(400, state.startingGdp + impact);
        const interest = computeQuarterlyInterest(state.nationalDebt, state.bondYield);
        const projDebt = Math.max(0, state.nationalDebt + state.deltaG - state.deltaT + interest);
        const projPct = (projDebt / projGdp) * 100;
        const projRating = evaluateCreditRating(projPct).rating;
        const pCol = ratingColor(projRating);

        const lx = toPlotX(last.quarter);
        const ly = toPlotY(last.debtToGdp);
        const nx = toPlotX(state.quarter);
        const ny = toPlotY(projPct);

        ctx.strokeStyle = pCol;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = pCol;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`→ ${projPct.toFixed(1)}%`, Math.min(plotX + plotW - 56, nx + 7), ny - 2);
      }

      // Nodes
      pts.forEach((pt, idx) => {
        const px = toPlotX(pt.quarter);
        const py = toPlotY(pt.debtToGdp);
        const col = ratingColor(pt.rating);
        const isLast = idx === pts.length - 1;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, isLast ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (isLast) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });
    }

    // X-axis quarter ticks
    ctx.font = '700 9px "Space Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let q = 0; q <= maxQ; q++) {
      if (maxQ > 10 && q % 2 !== 0 && q !== maxQ) continue;
      ctx.fillText(q === 0 ? 'START' : `Q${q}`, toPlotX(q), plotY + plotH + 6);
    }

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
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}

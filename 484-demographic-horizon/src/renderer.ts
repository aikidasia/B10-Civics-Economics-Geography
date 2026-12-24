import { COHORT_LABELS, DTM_STAGES, formatPop } from './simulation';
import type { Cohort, SectorId, SimState } from './types';

interface BarRect {
  index: number;
  y: number;
  h: number;
  xLeft: number;
  xRight: number;
}

// 5 iconic DTM stage silhouette shapes (in thousands per sex) for the live title backdrop
const DEMO_STAGE_SHAPES: number[][] = [
  // Stage 1: Wide concave base
  [1750, 1460, 1220, 1020, 860, 720, 600, 490, 390, 305, 235, 175, 125, 82, 48, 25, 12],
  // Stage 2: Expanding steep triangle
  [2150, 1920, 1690, 1460, 1250, 1060, 890, 740, 605, 485, 385, 300, 225, 160, 105, 62, 34],
  // Stage 3: Bulging beehive / dividend
  [1350, 1520, 1680, 1780, 1820, 1740, 1590, 1410, 1210, 1020, 840, 670, 520, 390, 275, 175, 105],
  // Stage 4: Balanced column
  [1120, 1140, 1180, 1220, 1250, 1270, 1290, 1280, 1260, 1220, 1160, 1080, 990, 870, 720, 540, 360],
  // Stage 5: Inverted aging urn
  [680, 740, 820, 920, 1040, 1160, 1290, 1390, 1450, 1480, 1460, 1390, 1290, 1160, 990, 780, 560],
];

export class PyramidRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 560;
  private dpr = 1;
  private barRects: BarRect[] = [];
  private animTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.round(rect.width);
    this.height = Math.round(rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  stepAnimation(state: SimState, dt: number): void {
    this.animTime += dt;
    // Smoothly interpolate displayCohorts toward live cohorts
    const rate = Math.min(1, dt * 6.5);
    for (let i = 0; i < state.cohorts.length; i++) {
      const target = state.cohorts[i];
      const disp = state.displayCohorts[i];
      disp.male += (target.male - disp.male) * rate;
      disp.female += (target.female - disp.female) * rate;
    }
  }

  hitTestCohort(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const b of this.barRects) {
      if (y >= b.y - 2 && y <= b.y + b.h + 2 && x >= b.xLeft && x <= b.xRight) {
        return b.index;
      }
    }
    return null;
  }

  render(state: SimState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;

    // 1. Background editorial slate gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#0b1322');
    bgGrad.addColorStop(1, '#101d33');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.lineWidth = 1;
    const gridStep = 32;
    ctx.beginPath();
    for (let gx = gridStep; gx < w; gx += gridStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (let gy = gridStep; gy < h; gy += gridStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    if (state.screen === 'title') {
      this.renderTitleDemo(ctx, w, h);
      ctx.restore();
      return;
    }

    const compact = w < 520 || h < 420;
    const topStripH = compact ? 44 : 56;
    const bottomStripH = compact ? 42 : 54;
    const sidePad = compact ? 14 : 26;

    // 2. DTM Stage 1-5 Transition Timeline at top
    this.renderDtmTimeline(ctx, state, sidePad, 10, w - sidePad * 2, topStripH - 8, compact);

    // 3. Main Population Pyramid
    const pyrTop = topStripH + (compact ? 18 : 26);
    const pyrBottom = h - bottomStripH - (compact ? 14 : 18);
    const pyrH = Math.max(120, pyrBottom - pyrTop);
    this.renderPyramid(ctx, state, sidePad, pyrTop, w - sidePad * 2, pyrH, compact);

    // 4. Bottom Century Vital-Rates & Progress Strip
    this.renderBottomSparkline(ctx, state, sidePad, h - bottomStripH + 2, w - sidePad * 2, bottomStripH - 10, compact);

    // 5. Tooltip callout for hovered/selected cohort
    const activeIdx = state.hoveredCohortIndex ?? state.selectedCohortIndex;
    if (activeIdx !== null && activeIdx >= 0 && activeIdx < state.cohorts.length) {
      this.renderCohortTooltip(ctx, state, activeIdx, w, h);
    }

    ctx.restore();
  }

  private renderTitleDemo(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Morph smoothly across Stages 1->5 in a calm 15-second loop
    const cycle = (this.animTime * 0.28) % 5;
    const idxA = Math.floor(cycle);
    const idxB = (idxA + 1) % 5;
    const t = cycle - idxA;
    const smooth = t * t * (3 - 2 * t);

    const shapeA = DEMO_STAGE_SHAPES[idxA];
    const shapeB = DEMO_STAGE_SHAPES[idxB];

    const centerX = w * 0.5;
    const spineW = 44;
    const maxBarW = Math.min(w * 0.36, 300);
    const topY = h * 0.12;
    const botY = h * 0.88;
    const rowH = (botY - topY) / 17;
    const maxVal = 2250;

    // Subtle radial glow behind center
    const rad = ctx.createRadialGradient(centerX, h * 0.5, 20, centerX, h * 0.5, Math.max(w, h) * 0.45);
    rad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    rad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 17; i++) {
      const val = shapeA[i] + (shapeB[i] - shapeA[i]) * smooth;
      const barW = (val / maxVal) * maxBarW;
      const y = botY - (i + 1) * rowH + 2;
      const bh = Math.max(4, rowH - 5);

      // Male left
      const mGrad = ctx.createLinearGradient(centerX - spineW / 2 - barW, 0, centerX - spineW / 2, 0);
      mGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
      mGrad.addColorStop(1, 'rgba(14, 165, 233, 0.16)');
      ctx.fillStyle = mGrad;
      this.roundRect(ctx, centerX - spineW / 2 - barW, y, barW, bh, 3);
      ctx.fill();

      // Female right
      const fGrad = ctx.createLinearGradient(centerX + spineW / 2, 0, centerX + spineW / 2 + barW, 0);
      fGrad.addColorStop(0, 'rgba(244, 63, 94, 0.16)');
      fGrad.addColorStop(1, 'rgba(251, 113, 133, 0.36)');
      ctx.fillStyle = fGrad;
      this.roundRect(ctx, centerX + spineW / 2, y, barW, bh, 3);
      ctx.fill();
    }

    // Subtle Stage indicator at bottom of title backdrop
    const stageInfo = DTM_STAGES[idxA];
    ctx.font = '600 12px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText(`PREVIEW · STAGE ${stageInfo.stage}: ${stageInfo.name.toUpperCase()}`, centerX, h - 18);
  }

  private renderDtmTimeline(
    ctx: CanvasRenderingContext2D,
    state: SimState,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean
  ): void {
    // Container plate
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    const segW = w / 5;
    for (let i = 0; i < DTM_STAGES.length; i++) {
      const info = DTM_STAGES[i];
      const sx = x + i * segW;
      const isCurrent = state.dtmStage === info.stage;
      const isPast = state.dtmStage > info.stage;

      if (isCurrent) {
        const activeGrad = ctx.createLinearGradient(sx, y, sx + segW, y + h);
        activeGrad.addColorStop(0, 'rgba(14, 165, 233, 0.32)');
        activeGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
        ctx.fillStyle = activeGrad;
        this.roundRect(ctx, sx + 2, y + 2, segW - 4, h - 4, 6);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (isPast) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
        this.roundRect(ctx, sx + 2, y + 2, segW - 4, h - 4, 6);
        ctx.fill();
      }

      if (i > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, y + 7);
        ctx.lineTo(sx, y + h - 7);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = compact ? '700 11px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = isCurrent ? '#f8fafc' : isPast ? '#6ee7b7' : '#94a3b8';
      const label = compact ? `S${info.stage}` : `STAGE ${info.stage}`;
      ctx.fillText(label, sx + segW * 0.5, y + (compact ? h * 0.36 : h * 0.34));

      ctx.font = compact ? '400 9px "Space Mono", monospace' : '400 10px "Space Mono", monospace';
      ctx.fillStyle = isCurrent ? '#bae6fd' : '#64748b';
      const subLabel = compact ? info.name.split(' ')[0] : info.name;
      ctx.fillText(subLabel, sx + segW * 0.5, y + (compact ? h * 0.7 : h * 0.68));
    }
  }

  private renderPyramid(
    ctx: CanvasRenderingContext2D,
    state: SimState,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean
  ): void {
    const centerX = x + w * 0.5;
    const spineW = compact ? 42 : 52;
    const bracketRailW = compact ? 10 : 62;
    const maxBarW = Math.max(40, (w - spineW) * 0.5 - bracketRailW - 8);

    // Header labels: MALE (left) | AGE | FEMALE (right)
    const headerY = y - 10;
    ctx.font = compact ? '700 11px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('◀ MALE', centerX - spineW * 0.5 - 8, headerY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('AGE', centerX, headerY);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fb7185';
    ctx.fillText('FEMALE ▶', centerX + spineW * 0.5 + 8, headerY);

    // Compute dynamic scale from max cohort bar (including forecast so overlay never clips)
    let maxCohortVal = 1200;
    for (let i = 0; i < state.displayCohorts.length; i++) {
      const c = state.displayCohorts[i];
      const f = state.forecast20y[i];
      maxCohortVal = Math.max(maxCohortVal, c.male, c.female, f.male, f.female);
    }
    // Round up nicely for clean axis ticks
    const scaleMax = Math.ceil(maxCohortVal / 500) * 500;

    // Vertical guide lines at 25%, 50%, 75%, 100%
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    for (const frac of [0.25, 0.5, 0.75, 1.0]) {
      const dx = maxBarW * frac;
      ctx.beginPath();
      ctx.moveTo(centerX - spineW * 0.5 - dx, y);
      ctx.lineTo(centerX - spineW * 0.5 - dx, y + h);
      ctx.moveTo(centerX + spineW * 0.5 + dx, y);
      ctx.lineTo(centerX + spineW * 0.5 + dx, y + h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Dependency group background bands & bracket labels
    const rowH = h / 17;
    const groupBands: {
      id: SectorId;
      label: string;
      minIdx: number;
      maxIdx: number;
      color: string;
      bg: string;
    }[] = [
      { id: 'schools', label: 'YOUTH', minIdx: 0, maxIdx: 2, color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.04)' },
      { id: 'jobs', label: 'WORK', minIdx: 3, maxIdx: 12, color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.03)' },
      { id: 'healthcare', label: '65+', minIdx: 13, maxIdx: 16, color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.045)' },
    ];

    for (const band of groupBands) {
      const topRowY = y + h - (band.maxIdx + 1) * rowH;
      const bandH = (band.maxIdx - band.minIdx + 1) * rowH;
      ctx.fillStyle = band.bg;
      ctx.fillRect(x, topRowY, w, bandH);

      // Left subtle vertical bracket bar
      ctx.fillStyle = band.color;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x + 2, topRowY + 2, 3, bandH - 4);
      ctx.globalAlpha = 1;

      if (!compact) {
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = band.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(band.label, x + 10, topRowY + bandH * 0.5);
      }
    }

    // Draw cohort bars
    this.barRects = [];
    const activeIdx = state.hoveredCohortIndex ?? state.selectedCohortIndex;

    for (let i = 0; i < 17; i++) {
      const disp = state.displayCohorts[i];
      const fore = state.forecast20y[i];
      const rowTop = y + h - (i + 1) * rowH;
      const padV = Math.max(1.5, rowH * 0.14);
      const bh = Math.max(4, rowH - padV * 2);
      const by = rowTop + padV;

      const mW = Math.max(2, (disp.male / scaleMax) * maxBarW);
      const fW = Math.max(2, (disp.female / scaleMax) * maxBarW);

      const isHighlighted = activeIdx === i;
      const isDimmed = activeIdx !== null && activeIdx !== i;

      this.barRects.push({
        index: i,
        y: rowTop,
        h: rowH,
        xLeft: centerX - spineW * 0.5 - maxBarW,
        xRight: centerX + spineW * 0.5 + maxBarW,
      });

      ctx.globalAlpha = isDimmed ? 0.55 : 1.0;

      // Male bar (left)
      const mGrad = ctx.createLinearGradient(centerX - spineW * 0.5 - mW, 0, centerX - spineW * 0.5, 0);
      if (disp.group === 'youth') {
        mGrad.addColorStop(0, '#2dd4bf');
        mGrad.addColorStop(1, '#0284c7');
      } else if (disp.group === 'elderly') {
        mGrad.addColorStop(0, '#fbbf24');
        mGrad.addColorStop(1, '#0284c7');
      } else {
        mGrad.addColorStop(0, '#38bdf8');
        mGrad.addColorStop(1, '#0369a1');
      }
      ctx.fillStyle = mGrad;
      this.roundRect(ctx, centerX - spineW * 0.5 - mW, by, mW, bh, 3);
      ctx.fill();

      // Female bar (right)
      const fGrad = ctx.createLinearGradient(centerX + spineW * 0.5, 0, centerX + spineW * 0.5 + fW, 0);
      if (disp.group === 'youth') {
        fGrad.addColorStop(0, '#be123c');
        fGrad.addColorStop(1, '#f472b6');
      } else if (disp.group === 'elderly') {
        fGrad.addColorStop(0, '#be123c');
        fGrad.addColorStop(1, '#fbbf24');
      } else {
        fGrad.addColorStop(0, '#be123c');
        fGrad.addColorStop(1, '#fb7185');
      }
      ctx.fillStyle = fGrad;
      this.roundRect(ctx, centerX + spineW * 0.5, by, fW, bh, 3);
      ctx.fill();

      // Highlight stroke on hovered/selected cohort
      if (isHighlighted) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.6;
        this.roundRect(ctx, centerX - spineW * 0.5 - mW, by, mW, bh, 3);
        ctx.stroke();
        this.roundRect(ctx, centerX + spineW * 0.5, by, fW, bh, 3);
        ctx.stroke();
      }

      // 20-Year Forecast dashed ghost outline
      if (state.showForecastOverlay) {
        const fmW = Math.max(2, (fore.male / scaleMax) * maxBarW);
        const ffW = Math.max(2, (fore.female / scaleMax) * maxBarW);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(centerX - spineW * 0.5 - fmW, by + 0.5, fmW, bh - 1);
        ctx.strokeRect(centerX + spineW * 0.5, by + 0.5, ffW, bh - 1);
        ctx.setLineDash([]);
      }

      ctx.globalAlpha = 1.0;

      // Center spine age label
      ctx.font = isHighlighted
        ? '700 11px "Space Mono", monospace'
        : compact
        ? '400 9px "Space Mono", monospace'
        : '400 10px "Space Mono", monospace';
      ctx.fillStyle = isHighlighted ? '#f8fafc' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(COHORT_LABELS[i], centerX, rowTop + rowH * 0.5);
    }

    // X-axis tick labels at bottom of pyramid
    ctx.font = '400 9px "Space Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textBaseline = 'top';
    for (const frac of [0.5, 1.0]) {
      const valLabel = formatPop(scaleMax * frac);
      const dx = maxBarW * frac;
      ctx.textAlign = 'center';
      ctx.fillText(valLabel, centerX - spineW * 0.5 - dx, y + h + 3);
      ctx.fillText(valLabel, centerX + spineW * 0.5 + dx, y + h + 3);
    }

    // Floating overload / strain indicator badges on the right margin of each tier
    for (const band of groupBands) {
      const sector = state.sectors[band.id];
      if (sector.utilization < 0.92) continue;

      const topRowY = y + h - (band.maxIdx + 1) * rowH;
      const bandH = (band.maxIdx - band.minIdx + 1) * rowH;
      const badgeX = x + w - (compact ? 26 : 34);
      const badgeY = topRowY + bandH * 0.5;
      const isCrit = sector.utilization > 1.05;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (isCrit ? 6.0 : 3.0));

      // Pulsing halo
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, (compact ? 14 : 18) + pulse * 5, 0, Math.PI * 2);
      ctx.fillStyle = isCrit
        ? `rgba(239, 68, 68, ${0.28 - pulse * 0.16})`
        : `rgba(245, 158, 11, ${0.22 - pulse * 0.12})`;
      ctx.fill();

      // Solid indicator badge
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, compact ? 13 : 16, 0, Math.PI * 2);
      ctx.fillStyle = isCrit ? '#dc2626' : '#d97706';
      ctx.fill();
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Crisp vector icon inside badge
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      if (band.id === 'healthcare') {
        // Medical cross
        ctx.fillRect(badgeX - 2, badgeY - 6, 4, 12);
        ctx.fillRect(badgeX - 6, badgeY - 2, 12, 4);
      } else if (band.id === 'schools') {
        // Simple book/school chevron icon
        ctx.beginPath();
        ctx.moveTo(badgeX - 6, badgeY - 2);
        ctx.lineTo(badgeX, badgeY - 6);
        ctx.lineTo(badgeX + 6, badgeY - 2);
        ctx.lineTo(badgeX, badgeY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(badgeX - 4, badgeY + 2, 8, 3);
      } else {
        // Briefcase / industry icon
        ctx.strokeRect(badgeX - 5, badgeY - 3, 10, 7);
        ctx.beginPath();
        ctx.moveTo(badgeX - 2.5, badgeY - 3);
        ctx.lineTo(badgeX - 2.5, badgeY - 5.5);
        ctx.lineTo(badgeX + 2.5, badgeY - 5.5);
        ctx.lineTo(badgeX + 2.5, badgeY - 3);
        ctx.stroke();
      }

      // Percentage tag beneath badge
      const pct = Math.round(sector.utilization * 100);
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isCrit ? '#fca5a5' : '#fde68a';
      ctx.fillText(`${pct}%`, badgeX, badgeY + (compact ? 15 : 18));
    }
  }

  private renderBottomSparkline(
    ctx: CanvasRenderingContext2D,
    state: SimState,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean
  ): void {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    const legendW = compact ? 112 : 168;
    const chartX = x + legendW;
    const chartW = Math.max(60, w - legendW - 14);
    const chartY = y + 8;
    const chartH = Math.max(14, h - 16);

    // Legend on left
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`● CBR ${state.cbr.toFixed(1)}`, x + 10, y + h * 0.34);
    ctx.fillStyle = '#fb7185';
    ctx.fillText(`● CDR ${state.cdr.toFixed(1)}`, x + 10, y + h * 0.68);

    // Draw CBR & CDR curves across 1950..2050
    const hist = state.history;
    const maxRate = 45;

    // Subtle baseline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath();
    ctx.moveTo(chartX, chartY + chartH);
    ctx.lineTo(chartX + chartW, chartY + chartH);
    ctx.stroke();

    const drawCurve = (getter: (snap: (typeof hist)[0]) => number, color: string) => {
      if (hist.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const px = chartX + (i / 10) * chartW;
        const val = Math.min(maxRate, Math.max(0, getter(hist[i])));
        const py = chartY + chartH - (val / maxRate) * chartH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current dot
      const last = hist[hist.length - 1];
      const lx = chartX + ((hist.length - 1) / 10) * chartW;
      const ly = chartY + chartH - (Math.min(maxRate, getter(last)) / maxRate) * chartH;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawCurve((s) => s.cbr, '#38bdf8');
    drawCurve((s) => s.cdr, '#fb7185');

    // Century year endpoints
    ctx.font = '400 9px "Space Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillText('1950', chartX, y + h - 2);
    ctx.textAlign = 'right';
    ctx.fillText('2050', chartX + chartW, y + h - 2);
  }

  private renderCohortTooltip(
    ctx: CanvasRenderingContext2D,
    state: SimState,
    index: number,
    canvasW: number,
    canvasH: number
  ): void {
    const c = state.cohorts[index];
    const bar = this.barRects[index];
    if (!c || !bar) return;

    const total = c.male + c.female;
    const sharePct = ((total / Math.max(state.totalPop, 1)) * 100).toFixed(1);
    const groupName =
      c.group === 'youth'
        ? 'Youth (0–14 · Schools)'
        : c.group === 'working'
        ? 'Working-Age (15–64 · Jobs)'
        : 'Elderly (65+ · Healthcare)';

    const futureIdx = Math.min(16, index + 4);
    const futureNote =
      index >= 13
        ? 'Remains in Elderly 65+ tier'
        : futureIdx >= 13
        ? `Retires to ${COHORT_LABELS[futureIdx]} in +20y`
        : `Advances to ${COHORT_LABELS[futureIdx]} in +20y`;

    const boxW = Math.min(238, canvasW - 24);
    const boxH = 88;
    let bx = canvasW * 0.5 - boxW * 0.5;
    let by = bar.y - boxH - 10;
    if (by < 64) {
      by = bar.y + bar.h + 10;
    }
    bx = Math.max(12, Math.min(canvasW - boxW - 12, bx));
    by = Math.max(12, Math.min(canvasH - boxH - 12, by));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, bx, by, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`AGES ${c.label}  ·  ${formatPop(total)} (${sharePct}%)`, bx + 11, by + 9);

    ctx.font = '400 11px "Space Mono", monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(`M: ${formatPop(c.male)}   F: ${formatPop(c.female)}`, bx + 11, by + 30);

    ctx.fillStyle = c.group === 'youth' ? '#2dd4bf' : c.group === 'elderly' ? '#fbbf24' : '#93c5fd';
    ctx.fillText(groupName, bx + 11, by + 48);

    ctx.fillStyle = '#fde047';
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillText(`+20y: ${futureNote}`, bx + 11, by + 67);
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
}

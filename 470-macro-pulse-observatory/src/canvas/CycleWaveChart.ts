import type { QuarterHistoryPoint } from '../types';

export interface WaveChartOptions {
  points: QuarterHistoryPoint[];
  potentialGdp?: number;
  highlightLast?: boolean;
  animatedTime: number;
  previewMode?: boolean;
}

export function drawBusinessCycleWave(
  canvas: HTMLCanvasElement,
  opts: WaveChartOptions
): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const padL = opts.previewMode ? 18 : 48;
  const padR = opts.previewMode ? 18 : 26;
  const padT = opts.previewMode ? 16 : 24;
  const padB = opts.previewMode ? 18 : 30;
  const plotW = Math.max(10, w - padL - padR);
  const plotH = Math.max(10, h - padT - padB);

  // Subtle coordinate grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  const gridRows = 4;
  for (let i = 0; i <= gridRows; i++) {
    const gy = padT + (plotH * i) / gridRows;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(w - padR, gy);
    ctx.stroke();
  }

  if (opts.previewMode) {
    // Live animated sine-like macro wave for Title Screen
    const t = opts.animatedTime;
    // Potential trendline
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.beginPath();
    ctx.moveTo(padL, h - padB - plotH * 0.25);
    ctx.lineTo(w - padR, padT + plotH * 0.28);
    ctx.stroke();
    ctx.restore();

    // Animated glowing wave
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = padL + u * plotW;
      const trendY = h - padB - plotH * (0.25 + u * 0.45);
      const wave = Math.sin(u * Math.PI * 3.2 - t * 1.1) * (plotH * 0.24);
      const y = trendY + wave;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Moving pulse dot
    const dotU = (t * 0.16) % 1;
    const dotX = padL + dotU * plotW;
    const dotY =
      h - padB - plotH * (0.25 + dotU * 0.45) +
      Math.sin(dotU * Math.PI * 3.2 - t * 1.1) * (plotH * 0.24);
    ctx.fillStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const pts = opts.points;
  if (pts.length === 0) return;

  const vals = pts.map((p) => p.realGdp);
  if (opts.potentialGdp) vals.push(opts.potentialGdp);
  const minVal = Math.floor((Math.min(...vals) - 25) / 20) * 20;
  const maxVal = Math.ceil((Math.max(...vals) + 25) / 20) * 20;
  const span = Math.max(40, maxVal - minVal);

  const toX = (idx: number): number => {
    const innerPad = 24;
    if (pts.length === 1) return padL + plotW * 0.5;
    return padL + innerPad + (idx / (pts.length - 1)) * Math.max(10, plotW - innerPad * 2);
  };
  const toY = (val: number): number => padT + plotH - ((val - minVal) / span) * plotH;

  // Y-axis ticks
  ctx.fillStyle = '#64748b';
  ctx.font = '10px "Space Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= gridRows; i++) {
    const val = Math.round(maxVal - (span * i) / gridRows);
    const gy = padT + (plotH * i) / gridRows;
    ctx.fillText(`$${val}B`, padL - 7, gy);
  }

  // Potential GDP Trendline
  if (opts.potentialGdp) {
    const startPotential = opts.potentialGdp - (pts.length - 1) * 5;
    const y0 = toY(startPotential);
    const y1 = toY(opts.potentialGdp);
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(w - padR, y1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.88)';
    ctx.textAlign = 'left';
    ctx.fillText('POTENTIAL GDP TREND', padL + 8, Math.max(padT + 10, y0 - 11));
    ctx.restore();
  }

  // Coordinates for plotted points
  const coords = pts.map((p, i) => ({ x: toX(i), y: toY(p.realGdp), p }));

  // Area fill under curve
  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.01)');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(coords[0].x, h - padB);
  ctx.lineTo(coords[0].x, coords[0].y);
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = (curr.x + next.x) / 2;
    ctx.bezierCurveTo(midX, curr.y, midX, next.y, next.x, next.y);
  }
  ctx.lineTo(coords[coords.length - 1].x, h - padB);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Glowing curve stroke
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(coords[0].x, coords[0].y);
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = (curr.x + next.x) / 2;
    ctx.bezierCurveTo(midX, curr.y, midX, next.y, next.x, next.y);
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // Nodes & labels
  coords.forEach((c, idx) => {
    const isLast = idx === coords.length - 1 && opts.highlightLast;
    if (isLast) {
      const pulse = 8 + Math.sin(opts.animatedTime * 4.5) * 3.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = isLast ? '#34d399' : '#38bdf8';
    ctx.shadowColor = isLast ? '#34d399' : '#38bdf8';
    ctx.shadowBlur = isLast ? 12 : 6;
    ctx.beginPath();
    ctx.arc(c.x, c.y, isLast ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Value label above node
    ctx.fillStyle = isLast ? '#a7f3d0' : '#cbd5e1';
    ctx.font = isLast ? '700 11px "Space Mono", monospace' : '10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`$${c.p.realGdp}B`, c.x, c.y - 9);

    // Quarter label along X-axis
    ctx.fillStyle = isLast ? '#38bdf8' : '#94a3b8';
    ctx.font = '10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(c.p.label.replace(' 20', " '"), c.x, h - padB + 8);
  });
}

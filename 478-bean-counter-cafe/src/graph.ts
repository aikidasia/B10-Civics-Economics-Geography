import { EconomyMetrics } from './types';

export class BreakEvenGraph {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pulsePhase = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context for Break-Even Graph');
    this.ctx = ctx;
  }

  public render(metrics: EconomyMetrics, todayCups: number, dt = 0.016): void {
    this.pulsePhase += dt * 4.5;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width));
    const h = Math.max(120, Math.round(rect.height));

    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Warm parchment backdrop
    ctx.fillStyle = '#fffaf1';
    ctx.fillRect(0, 0, w, h);

    // Chart margins
    const padL = 44;
    const padR = 14;
    const padT = 22;
    const padB = 26;
    const cw = w - padL - padR;
    const ch = h - padT - padB;

    const maxQ = 120;
    const revAtMax = metrics.effectiveRevPerOrder * maxQ;
    const costAtMax = metrics.dailyFixedCost + metrics.effectiveVarPerOrder * maxQ;
    const rawMaxY = Math.max(revAtMax, costAtMax, metrics.dailyFixedCost * 2.2, 450);
    const maxY = Math.ceil(rawMaxY / 100) * 100;

    const xOf = (q: number) => padL + (Math.max(0, Math.min(maxQ, q)) / maxQ) * cw;
    const yOf = (val: number) => padT + ch - (Math.max(0, Math.min(maxY, val)) / maxY) * ch;

    // Subtle horizontal gridlines
    ctx.strokeStyle = '#efe2ce';
    ctx.lineWidth = 1;
    ctx.font = '700 9.5px SpaceMono, monospace';
    ctx.fillStyle = '#7b5f4a';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const val = (maxY / ySteps) * i;
      const y = yOf(val);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + cw, y);
      ctx.stroke();
      ctx.fillText(`$${Math.round(val)}`, padL - 5, y);
    }

    // X-axis ticks (0, 30, 60, 90, 120)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let q = 0; q <= maxQ; q += 30) {
      const x = xOf(q);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ch);
      ctx.stroke();
      ctx.fillText(`${q}`, x, padT + ch + 4);
    }

    // Axis title
    ctx.fillStyle = '#6f5340';
    ctx.font = '400 9.5px VarelaRound, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Cups/Day →', padL + cw, padT + ch + 14);

    // Shaded Loss & Profit Wedges
    const bep = metrics.breakEvenUnits;
    if (bep !== null && bep <= maxQ) {
      const bepX = xOf(bep);
      const bepVal = metrics.effectiveRevPerOrder * bep;
      const bepY = yOf(bepVal);

      // Loss wedge (0 to BEP)
      ctx.fillStyle = 'rgba(196, 60, 53, 0.10)';
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(0));
      ctx.lineTo(xOf(0), yOf(metrics.dailyFixedCost));
      ctx.lineTo(bepX, bepY);
      ctx.closePath();
      ctx.fill();

      // Profit wedge (BEP to maxQ)
      ctx.fillStyle = 'rgba(45, 122, 79, 0.13)';
      ctx.beginPath();
      ctx.moveTo(bepX, bepY);
      ctx.lineTo(xOf(maxQ), yOf(revAtMax));
      ctx.lineTo(xOf(maxQ), yOf(costAtMax));
      ctx.closePath();
      ctx.fill();
    } else {
      // Entire range is in loss zone (either BEP > 120 or underpricing trap)
      ctx.fillStyle = 'rgba(196, 60, 53, 0.11)';
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(0));
      ctx.lineTo(xOf(0), yOf(metrics.dailyFixedCost));
      ctx.lineTo(xOf(maxQ), yOf(costAtMax));
      ctx.lineTo(xOf(maxQ), yOf(revAtMax));
      ctx.closePath();
      ctx.fill();
    }

    // Staff Capacity vertical marker (subtle warm slate)
    const capX = xOf(metrics.dailyCapacity);
    ctx.save();
    ctx.strokeStyle = 'rgba(99, 61, 38, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(capX, padT);
    ctx.lineTo(capX, padT + ch);
    ctx.stroke();
    ctx.restore();

    // Fixed Cost horizontal dashed baseline
    const fixedY = yOf(metrics.dailyFixedCost);
    ctx.save();
    ctx.strokeStyle = '#c97a16';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, fixedY);
    ctx.lineTo(padL + cw, fixedY);
    ctx.stroke();
    ctx.restore();

    // Total Cost line (coral/rust)
    ctx.strokeStyle = '#c43c35';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(metrics.dailyFixedCost));
    ctx.lineTo(xOf(maxQ), yOf(costAtMax));
    ctx.stroke();

    // Total Revenue line (emerald green, or muted warning orange if underpricing trap)
    ctx.strokeStyle = metrics.isUnderpricingTrap ? '#d97706' : '#2d7a4f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(0));
    ctx.lineTo(xOf(maxQ), yOf(revAtMax));
    ctx.stroke();

    // Axes border
    ctx.strokeStyle = '#b9976f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + ch);
    ctx.lineTo(padL + cw, padT + ch);
    ctx.stroke();

    // Break-Even Point intersection marker
    if (bep !== null && bep <= maxQ && !metrics.isUnderpricingTrap) {
      const bx = xOf(bep);
      const by = yOf(metrics.effectiveRevPerOrder * bep);

      // Vertical drop line to x-axis
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 122, 79, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, padT + ch);
      ctx.stroke();
      ctx.restore();

      // Glowing intersection dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d7a4f';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Callout pill
      const label = `BEP ${Math.ceil(bep)}`;
      ctx.font = '700 10px SpaceMono, monospace';
      const tw = ctx.measureText(label).width + 10;
      const pillX = Math.max(padL + 4, Math.min(padL + cw - tw - 2, bx - tw / 2));
      const pillY = Math.max(padT + 2, by - 22);
      ctx.fillStyle = '#2d7a4f';
      this.roundRect(ctx, pillX, pillY, tw, 15, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + tw / 2, pillY + 7.5);
    } else if (metrics.isUnderpricingTrap) {
      // Diverging lines warning badge inside graph
      const msg = 'Lines Diverge — Never Breaks Even!';
      ctx.font = '700 10.5px VarelaRound, sans-serif';
      const tw = ctx.measureText(msg).width + 14;
      const px = padL + (cw - tw) / 2;
      const py = padT + 14;
      ctx.fillStyle = 'rgba(196, 60, 53, 0.92)';
      this.roundRect(ctx, px, py, tw, 19, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, px + tw / 2, py + 9.5);
    }

    // Today's Live Sales Marker
    if (todayCups > 0) {
      const tx = xOf(todayCups);
      const tRevY = yOf(metrics.effectiveRevPerOrder * todayCups);
      const pulse = 4.2 + Math.sin(this.pulsePhase) * 1.1;

      ctx.save();
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(tx, padT);
      ctx.lineTo(tx, padT + ch);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(tx, tRevY, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fffaf1';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Compact Top Legend
    ctx.font = '700 9.5px VarelaRound, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const items = [
      { color: metrics.isUnderpricingTrap ? '#d97706' : '#2d7a4f', label: 'Revenue' },
      { color: '#c43c35', label: 'Total Cost' },
      { color: '#c97a16', label: 'Fixed' },
      { color: '#3b2416', label: `Today (${todayCups})` },
    ];
    let lx = padL + 2;
    const ly = 10;
    for (const item of items) {
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, ly - 3, 8, 6);
      lx += 11;
      ctx.fillStyle = '#3b2416';
      ctx.fillText(item.label, lx, ly);
      lx += ctx.measureText(item.label).width + 9;
    }

    ctx.restore();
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

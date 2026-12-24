import { SimSnapshot } from '../types';

export class EpidemicChartRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 500;
  private height = 180;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D chart context');
    this.ctx = ctx;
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
  }

  render(snapshot: SimSnapshot): void {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    if (W < 2 || H < 2) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#081120';
    ctx.fillRect(0, 0, W, H);

    const compact = H < 140 || W < 360;
    const padL = compact ? 38 : 46;
    const padR = compact ? 12 : 16;
    const padT = compact ? 18 : 22;
    const padB = compact ? 20 : 24;
    const plotW = Math.max(20, W - padL - padR);
    const plotH = Math.max(20, H - padT - padB);

    // Dynamic Y scale for ICU Hospitalizations (always shows ICU threshold comfortably)
    let maxHospSeen = snapshot.icuCapacity * 1.45;
    for (const pt of snapshot.history) {
      if (pt.hospitalized * 1.15 > maxHospSeen) {
        maxHospSeen = pt.hospitalized * 1.15;
      }
    }
    const maxY = Math.ceil(maxHospSeen / 200) * 200;

    const xOfDay = (d: number) => padL + (d / snapshot.maxDays) * plotW;
    const yOfHosp = (h: number) => padT + plotH - (Math.min(h, maxY) / maxY) * plotH;

    // 1. Danger zone above ICU Capacity
    const icuY = yOfHosp(snapshot.icuCapacity);
    const dangerGrad = ctx.createLinearGradient(0, padT, 0, icuY);
    dangerGrad.addColorStop(0, 'rgba(244, 63, 94, 0.24)');
    dangerGrad.addColorStop(1, 'rgba(244, 63, 94, 0.06)');
    ctx.fillStyle = dangerGrad;
    ctx.fillRect(padL, padT, plotW, Math.max(0, icuY - padT));

    // 2. Subtle gridlines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    const yTicks = [0, Math.round(maxY * 0.5), maxY];
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const val of yTicks) {
      const y = yOfHosp(val);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillText(val >= 1000 ? `${(val / 1000).toFixed(1)}k` : `${val}`, padL - 6, y);
    }

    const xTicks = [0, 30, 60, 90];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const d of xTicks) {
      const x = xOfDay(d);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
      ctx.fillText(`D${d}`, x, padT + plotH + 5);
    }

    // 3. Variant B.4 vertical marker if triggered
    if (snapshot.variantDay !== null) {
      const vx = xOfDay(snapshot.variantDay);
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(vx, padT);
      ctx.lineTo(vx, padT + plotH);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 9.5px "Space Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('VARIANT B.4', Math.min(vx + 4, padL + plotW - 72), padT + 3);
    }

    // 4. ICU Capacity dashed crimson threshold line
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, icuY);
    ctx.lineTo(padL + plotW, icuY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fb7185';
    ctx.font = '700 9.5px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`ICU CAP ${snapshot.icuCapacity}`, padL + plotW - 4, icuY - 3);

    const hist = snapshot.history;
    if (hist.length > 0) {
      // 5. Infected % secondary curve (amber, scaled so 5% inf -> ~80% plot height)
      const infMaxPct = Math.max(4.5, ...hist.map((p) => p.infectedPct * 1.15));
      const yOfInf = (pct: number) => padT + plotH - (Math.min(pct, infMaxPct) / infMaxPct) * plotH;

      ctx.beginPath();
      hist.forEach((pt, i) => {
        const x = xOfDay(pt.day);
        const y = yOfInf(pt.infectedPct);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 6. Hospitalizations primary area + curve (cyan when safe, crimson when over ICU cap)
      const overCap = snapshot.hospitalized > snapshot.icuCapacity;
      const lineCol = overCap ? '#f43f5e' : '#22d3ee';

      ctx.beginPath();
      hist.forEach((pt, i) => {
        const x = xOfDay(pt.day);
        const y = yOfHosp(pt.hospitalized);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      const lastPt = hist[hist.length - 1];
      ctx.lineTo(xOfDay(lastPt.day), padT + plotH);
      ctx.lineTo(xOfDay(hist[0].day), padT + plotH);
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      if (overCap) {
        areaGrad.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
        areaGrad.addColorStop(1, 'rgba(244, 63, 94, 0.03)');
      } else {
        areaGrad.addColorStop(0, 'rgba(34, 211, 238, 0.36)');
        areaGrad.addColorStop(1, 'rgba(34, 211, 238, 0.03)');
      }
      ctx.fillStyle = areaGrad;
      ctx.fill();

      ctx.beginPath();
      hist.forEach((pt, i) => {
        const x = xOfDay(pt.day);
        const y = yOfHosp(pt.hospitalized);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Live playhead dot
      const lx = xOfDay(lastPt.day);
      const ly = yOfHosp(lastPt.hospitalized);
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = lineCol;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }

    // 7. Crisp top-left inline legend
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('━ ICU BEDS', padL, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('━ INFECTED %', padL + 84, 4);
  }
}

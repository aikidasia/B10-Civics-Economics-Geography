import { MARKET_CONFIG, formatPrice } from './rounds';
import { MarketMetrics, MarketType, RoundPhase } from './types';

export interface GraphRenderState {
  market: MarketType;
  phase: RoundPhase;
  targetDemandShift: number;
  targetSupplyShift: number;
  metrics: MarketMetrics;
  timeSec: number;
}

export class SupplyDemandGraph {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animDemandShift = 0;
  private animSupplyShift = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for Supply & Demand graph');
    this.ctx = ctx;
  }

  resetAnimation(): void {
    this.animDemandShift = 0;
    this.animSupplyShift = 0;
  }

  stepAndDraw(state: GraphRenderState, dtSec: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // Smoothly interpolate curve shifts once diagnosed
    const goalD = state.phase === 'diagnose' ? 0 : state.targetDemandShift;
    const goalS = state.phase === 'diagnose' ? 0 : state.targetSupplyShift;
    const rate = Math.min(1, dtSec * 6.5);
    this.animDemandShift += (goalD - this.animDemandShift) * rate;
    this.animSupplyShift += (goalS - this.animSupplyShift) * rate;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padL = 50;
    const padR = 18;
    const padT = 22;
    const padB = 30;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const cfg = MARKET_CONFIG[state.market];
    const qToX = (q: number) => padL + (q / 100) * plotW;
    const pToY = (p: number) =>
      padT + plotH - ((p - cfg.minPrice) / (cfg.maxPrice - cfg.minPrice)) * plotH;

    // Background
    ctx.fillStyle = '#17120e';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255, 247, 232, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gx = padL + (plotW * i) / 4;
      const gy = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, padT);
      ctx.lineTo(gx, padT + plotH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
    }

    // Clip curves to plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    const drawCurve = (
      isSupply: boolean,
      shift: number,
      color: string,
      dashed: boolean,
      glow: boolean
    ) => {
      const pLow = cfg.minPrice;
      const pHigh = cfg.maxPrice;
      const qAtLow = isSupply ? cfg.slope * pLow + shift : 100 - cfg.slope * pLow + shift;
      const qAtHigh = isSupply ? cfg.slope * pHigh + shift : 100 - cfg.slope * pHigh + shift;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 1.8 : 3.2;
      if (dashed) ctx.setLineDash([5, 5]);
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.moveTo(qToX(qAtLow), pToY(pLow));
      ctx.lineTo(qToX(qAtHigh), pToY(pHigh));
      ctx.stroke();
      ctx.restore();
    };

    // Baseline ghost curves if shifted
    if (Math.abs(this.animSupplyShift) > 1) {
      drawCurve(true, 0, 'rgba(78, 227, 215, 0.35)', true, false);
    }
    if (Math.abs(this.animDemandShift) > 1) {
      drawCurve(false, 0, 'rgba(255, 134, 107, 0.35)', true, false);
    }

    // Shaded Surplus / Shortage wedge in price phase
    if (state.phase !== 'diagnose') {
      const { price, qd, qs, eqPrice, eqQty, status } = state.metrics;
      if (status !== 'equilibrium') {
        const yP = pToY(price);
        const yEq = pToY(eqPrice);
        const xEq = qToX(eqQty);
        const xD = qToX(qd);
        const xS = qToX(qs);

        ctx.fillStyle =
          status === 'surplus' ? 'rgba(242, 169, 59, 0.28)' : 'rgba(229, 91, 66, 0.28)';
        ctx.beginPath();
        ctx.moveTo(xEq, yEq);
        ctx.lineTo(xD, yP);
        ctx.lineTo(xS, yP);
        ctx.closePath();
        ctx.fill();

        // Horizontal gap bar showing Surplus/Shortage width
        ctx.strokeStyle = status === 'surplus' ? '#ffd166' : '#ff7b63';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(xD, yP);
        ctx.lineTo(xS, yP);
        ctx.stroke();

        // Label inside or near gap
        const midX = (xD + xS) * 0.5;
        ctx.font = '700 11px VarelaRound, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = status === 'surplus' ? '#ffe08a' : '#ffb3a3';
        ctx.fillText(
          status === 'surplus' ? 'SURPLUS' : 'SHORTAGE',
          Math.max(padL + 36, Math.min(padL + plotW - 36, midX)),
          status === 'surplus' ? yP - 7 : yP + 15
        );
      }
    }

    // Active glowing Supply (S) and Demand (D) curves
    drawCurve(true, this.animSupplyShift, '#34d1c6', false, true);
    drawCurve(false, this.animDemandShift, '#ff7357', false, true);

    // Current horizontal Price Line
    const curY = pToY(state.metrics.price);
    ctx.save();
    ctx.strokeStyle =
      state.metrics.status === 'equilibrium' && state.phase !== 'diagnose'
        ? '#42e894'
        : '#ffd166';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, curY);
    ctx.lineTo(padL + plotW, curY);
    ctx.stroke();
    ctx.restore();

    // Equilibrium intersection dot (P*, Q*)
    const curEqPrice =
      (100 + this.animDemandShift - this.animSupplyShift) / (2 * cfg.slope);
    const curEqQty = 50 + (this.animDemandShift + this.animSupplyShift) / 2;
    const eqX = qToX(curEqQty);
    const eqY = pToY(curEqPrice);

    const pulse = 1 + 0.22 * Math.sin(state.timeSec * 5.2);
    ctx.save();
    ctx.fillStyle =
      state.metrics.status === 'equilibrium' && state.phase !== 'diagnose'
        ? 'rgba(66, 232, 148, 0.35)'
        : 'rgba(255, 209, 102, 0.25)';
    ctx.beginPath();
    ctx.arc(eqX, eqY, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      state.metrics.status === 'equilibrium' && state.phase !== 'diagnose'
        ? '#42e894'
        : '#ffd166';
    ctx.beginPath();
    ctx.arc(eqX, eqY, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#17120e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Curve badges S / D
    ctx.font = '700 12px SpaceMono, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4ee3d7';
    const sTopQ = Math.min(92, Math.max(8, cfg.slope * (cfg.maxPrice * 0.9) + this.animSupplyShift));
    ctx.fillText(Math.abs(this.animSupplyShift) > 2 ? 'S₂' : 'S', qToX(sTopQ) - 10, padT + 14);

    ctx.fillStyle = '#ff866b';
    const dBotQ = Math.min(92, Math.max(8, 100 - cfg.slope * (cfg.minPrice * 1.4) + this.animDemandShift));
    ctx.fillText(Math.abs(this.animDemandShift) > 2 ? 'D₂' : 'D', qToX(dBotQ) - 10, padT + plotH - 8);

    ctx.restore(); // end clip

    // Axes
    ctx.strokeStyle = 'rgba(255, 247, 232, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Y-axis Price ticks
    ctx.fillStyle = '#d9c3a3';
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const pMid = (cfg.minPrice + cfg.maxPrice) / 2;
    ctx.fillText(formatPrice(state.market, cfg.maxPrice), padL - 6, padT + 4);
    ctx.fillText(formatPrice(state.market, pMid), padL - 6, padT + plotH / 2);
    ctx.fillText(formatPrice(state.market, cfg.minPrice), padL - 6, padT + plotH - 2);

    // X-axis Quantity ticks & label
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('0', padL, padT + plotH + 6);
    ctx.fillText('50', padL + plotW / 2, padT + plotH + 6);
    ctx.fillText('100', padL + plotW - 4, padT + plotH + 6);

    ctx.fillStyle = '#ffd166';
    ctx.font = '700 10px VarelaRound, sans-serif';
    ctx.fillText(`Quantity (${cfg.unit})`, padL + plotW / 2, padT + plotH + 16);

    // Price label rotated on left? Keep compact top-left 'P'
    ctx.textAlign = 'left';
    ctx.fillText('Price', 5, 4);

    ctx.restore();
  }
}

import { frontierFoodAtBoats } from './economy';
import { EconomySnapshot } from './types';

export interface PPFChartCallbacks {
  onInspectPoint: (boats: number, food: number, isDrag: boolean) => void;
}

export class PPFChart {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: PPFChartCallbacks;
  private dragging = false;
  private displayMaxBoats = 26;
  private displayMaxFood = 130;

  // Chart plot margins in CSS pixels
  private pad = { top: 20, right: 18, bottom: 34, left: 46 };
  private cssW = 360;
  private cssH = 220;

  constructor(canvas: HTMLCanvasElement, callbacks: PPFChartCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for PPFChart');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.resize();
    this.bindEvents();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(110, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = w;
    this.cssH = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private bindEvents(): void {
    const handlePointer = (e: PointerEvent, isDrag: boolean) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const { boats, food } = this.pixelToData(px, py);
      this.callbacks.onInspectPoint(boats, food, isDrag);
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      handlePointer(e, false);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      handlePointer(e, true);
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private plotBounds() {
    const x0 = this.pad.left;
    const y0 = this.pad.top;
    const w = Math.max(60, this.cssW - this.pad.left - this.pad.right);
    const h = Math.max(50, this.cssH - this.pad.top - this.pad.bottom);
    return { x0, y0, w, h, x1: x0 + w, y1: y0 + h };
  }

  private dataToPixel(boats: number, food: number): { x: number; y: number } {
    const b = this.plotBounds();
    const x = b.x0 + (boats / this.displayMaxBoats) * b.w;
    const y = b.y1 - (food / this.displayMaxFood) * b.h;
    return { x, y };
  }

  private pixelToData(px: number, py: number): { boats: number; food: number } {
    const b = this.plotBounds();
    const nx = Math.max(0, Math.min(1.05, (px - b.x0) / b.w));
    const ny = Math.max(0, Math.min(1.05, (b.y1 - py) / b.h));
    return {
      boats: nx * this.displayMaxBoats,
      food: ny * this.displayMaxFood,
    };
  }

  public render(state: EconomySnapshot, dt: number): void {
    // Smoothly scale axes to keep ~26% exterior space for testing unattainable points
    const targetMaxB = Math.max(26, state.maxBoats * 1.28);
    const targetMaxF = Math.max(130, state.maxFood * 1.28);
    const lerp = Math.min(1, dt * 6);
    this.displayMaxBoats += (targetMaxB - this.displayMaxBoats) * lerp;
    this.displayMaxFood += (targetMaxF - this.displayMaxFood) * lerp;

    const ctx = this.ctx;
    const { x0, y0, w, h, x1, y1 } = this.plotBounds();

    ctx.clearRect(0, 0, this.cssW, this.cssH);

    // Subtle paper background
    ctx.fillStyle = '#fffefb';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Grid lines
    ctx.strokeStyle = '#efe5d1';
    ctx.lineWidth = 1;
    const gridSteps = 4;
    for (let i = 1; i <= gridSteps; i++) {
      const gx = x0 + (w * i) / gridSteps;
      const gy = y1 - (h * i) / gridSteps;
      ctx.beginPath();
      ctx.moveTo(gx, y0);
      ctx.lineTo(gx, y1);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x1, gy);
      ctx.stroke();
    }

    // Feasible interior shaded region
    ctx.save();
    ctx.beginPath();
    const startPt = this.dataToPixel(0, state.maxFood);
    ctx.moveTo(x0, y1);
    ctx.lineTo(startPt.x, startPt.y);
    const steps = 64;
    for (let i = 1; i <= steps; i++) {
      const bVal = (state.maxBoats * i) / steps;
      const fVal = frontierFoodAtBoats(bVal, state.maxBoats, state.maxFood);
      const p = this.dataToPixel(bVal, fVal);
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(x0, y1);
    ctx.closePath();

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    if (state.goldenFrontier) {
      grad.addColorStop(0, 'rgba(246, 185, 24, 0.22)');
      grad.addColorStop(1, 'rgba(22, 138, 173, 0.14)');
    } else {
      grad.addColorStop(0, 'rgba(25, 135, 84, 0.14)');
      grad.addColorStop(1, 'rgba(22, 138, 173, 0.14)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Region watermarks (Feasible / Unattainable)
    ctx.save();
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.fillStyle = 'rgba(19, 54, 71, 0.34)';
    ctx.textAlign = 'left';
    ctx.fillText('INEFFICIENT', x0 + 8, y1 - 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(214, 69, 69, 0.45)';
    ctx.fillText('UNATTAINABLE', x1 - 6, y0 + 13);
    ctx.restore();

    // Previous frontier ghost curve (after tech upgrades)
    if (
      Math.abs(state.prevMaxBoats - state.maxBoats) > 0.5 ||
      Math.abs(state.prevMaxFood - state.maxFood) > 1.0
    ) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(105, 138, 152, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const bVal = (state.prevMaxBoats * i) / steps;
        const fVal = frontierFoodAtBoats(
          bVal,
          state.prevMaxBoats,
          state.prevMaxFood
        );
        const p = this.dataToPixel(bVal, fVal);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Demand Target crosshair/zone
    const demPt = this.dataToPixel(state.demand.minBoats, state.demand.minFood);
    if (demPt.x <= x1 && demPt.y >= y0) {
      ctx.save();
      ctx.strokeStyle = state.demandMet
        ? 'rgba(25, 135, 84, 0.55)'
        : 'rgba(217, 155, 0, 0.65)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(demPt.x, demPt.y);
      ctx.lineTo(demPt.x, y1);
      ctx.moveTo(x0, demPt.y);
      ctx.lineTo(demPt.x, demPt.y);
      ctx.stroke();

      ctx.fillStyle = state.demandMet ? '#198754' : '#d99b00';
      ctx.beginPath();
      ctx.arc(demPt.x, demPt.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main bowed-out PPF curve
    ctx.save();
    if (state.goldenFrontier) {
      ctx.shadowColor = 'rgba(246, 185, 24, 0.55)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#e09a00';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 3.5;
    }
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const bVal = (state.maxBoats * i) / steps;
      const fVal = frontierFoodAtBoats(bVal, state.maxBoats, state.maxFood);
      const p = this.dataToPixel(bVal, fVal);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();

    // Axes
    ctx.strokeStyle = '#133647';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Axis ticks & labels
    ctx.fillStyle = '#4b6b7a';
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= gridSteps; i++) {
      const val = Math.round((this.displayMaxFood * i) / gridSteps);
      const gy = y1 - (h * i) / gridSteps;
      ctx.fillText(String(val), x0 - 6, gy);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= gridSteps; i++) {
      const val = Math.round((this.displayMaxBoats * i) / gridSteps);
      const gx = x0 + (w * i) / gridSteps;
      ctx.fillText(String(val), gx, y1 + 5);
    }

    // Axis titles
    ctx.fillStyle = '#0b4f6c';
    ctx.font = '700 11px VarelaRound, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fishing Boats →', x0 + w * 0.5, this.cssH - 13);

    ctx.save();
    ctx.translate(12, y0 + h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Food Crops (t) →', 0, 0);
    ctx.restore();

    // Active production point & tangent slope line
    const activePt = this.dataToPixel(state.boats, state.food);

    // Dotted projection lines to axes
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(19, 54, 71, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(activePt.x, activePt.y);
    ctx.lineTo(activePt.x, y1);
    ctx.moveTo(x0, activePt.y);
    ctx.lineTo(activePt.x, activePt.y);
    ctx.stroke();
    ctx.restore();

    // Tangent slope visualization when efficient
    if (state.utilization >= 0.975 && state.allocation > 0.03 && state.allocation < 0.97) {
      const slopeData = -state.marginalCostFoodPerBoat;
      const dBoats = this.displayMaxBoats * 0.11;
      const pA = this.dataToPixel(
        state.boats - dBoats,
        state.food - slopeData * dBoats
      );
      const pB = this.dataToPixel(
        state.boats + dBoats,
        state.food + slopeData * dBoats
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      ctx.restore();
    }

    // Active Point Handle
    const dotColor =
      state.utilization >= 0.975
        ? state.goldenFrontier
          ? '#f59e0b'
          : '#198754'
        : '#d97706';

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = dotColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(activePt.x, activePt.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(activePt.x, activePt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Unattainable Exterior Probe Pin
    if (state.probe && state.probe.timer > 0) {
      const probePt = this.dataToPixel(state.probe.boats, state.probe.food);
      const clampedX = Math.min(x1 - 8, Math.max(x0 + 8, probePt.x));
      const clampedY = Math.max(y0 + 8, Math.min(y1 - 8, probePt.y));

      ctx.save();
      ctx.strokeStyle = '#d64545';
      ctx.fillStyle = '#fde2e2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // X mark
      ctx.beginPath();
      ctx.moveTo(clampedX - 3.5, clampedY - 3.5);
      ctx.lineTo(clampedX + 3.5, clampedY + 3.5);
      ctx.moveTo(clampedX + 3.5, clampedY - 3.5);
      ctx.lineTo(clampedX - 3.5, clampedY + 3.5);
      ctx.stroke();
      ctx.restore();
    }
  }
}

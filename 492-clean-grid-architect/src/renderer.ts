import type {
  ActiveDispatchState,
  DaySimulationResult,
  HourlySnapshot,
  ResourceConfig,
  ScenarioDef,
} from './types';

export interface RendererAssets {
  mapBg: HTMLImageElement | null;
  icons: Record<'solar' | 'wind' | 'hydro' | 'nuclear' | 'coal' | 'battery', HTMLImageElement | null>;
}

export interface ChartRect {
  x: number;
  y: number;
  w: number;
  h: number;
  plotX: number;
  plotY: number;
  plotW: number;
  plotH: number;
}

export interface RenderFrameInput {
  timeSec: number;
  scenario: ScenarioDef;
  config: ResourceConfig;
  dispatch: ActiveDispatchState;
  sim: DaySimulationResult;
  currentHour: number; // 0..23.99
  isRunning: boolean;
  stageRect: { x: number; y: number; w: number; h: number };
}

const COLORS = {
  nuclear: '#8b5cf6',
  nuclearFill: 'rgba(139, 92, 246, 0.72)',
  coal: '#ea580c',
  coalFill: 'rgba(234, 88, 12, 0.62)',
  hydro: '#2dd4bf',
  hydroFill: 'rgba(45, 212, 191, 0.72)',
  wind: '#38bdf8',
  windFill: 'rgba(56, 189, 248, 0.72)',
  solar: '#fbbf24',
  solarFill: 'rgba(251, 191, 36, 0.78)',
  battery: '#4ade80',
  batteryFill: 'rgba(74, 222, 128, 0.80)',
  demand: '#f8fafc',
  deficit: 'rgba(248, 113, 113, 0.45)',
  deficitStroke: '#f87171',
  soc: '#86efac',
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadRendererAssets(): Promise<RendererAssets> {
  const [mapBg, solar, wind, hydro, nuclear, coal, battery] = await Promise.all([
    loadImage('assets/backgrounds/control_room_map.png'),
    loadImage('assets/sprites/icon_solar.png'),
    loadImage('assets/sprites/icon_wind.png'),
    loadImage('assets/sprites/icon_hydro.png'),
    loadImage('assets/sprites/icon_nuclear.png'),
    loadImage('assets/sprites/icon_coal.png'),
    loadImage('assets/sprites/icon_battery.png'),
  ]);
  return {
    mapBg,
    icons: { solar, wind, hydro, nuclear, coal, battery },
  };
}

export class GridRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: RendererAssets;
  private dpr = 1;
  private width = 1280;
  private height = 720;
  public lastChartRect: ChartRect = { x: 0, y: 0, w: 0, h: 0, plotX: 0, plotY: 0, plotW: 0, plotH: 0 };

  constructor(canvas: HTMLCanvasElement, assets: RendererAssets) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.assets = assets;
    this.resize();
  }

  setAssets(assets: RendererAssets): void {
    this.assets = assets;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  /** Converts a canvas client X coordinate to an hour in [0, 23] if inside the chart plot */
  hitTestChartHour(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const c = this.lastChartRect;
    if (c.plotW <= 10) return null;
    if (x >= c.plotX - 10 && x <= c.plotX + c.plotW + 10 && y >= c.plotY - 12 && y <= c.plotY + c.plotH + 24) {
      const t = Math.max(0, Math.min(1, (x - c.plotX) / c.plotW));
      return t * 23;
    }
    return null;
  }

  render(input: RenderFrameInput): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Full-bleed dark control-room cartographic background
    this.drawBackground(ctx, input.timeSec);

    const { stageRect } = input;
    if (stageRect.w > 80 && stageRect.h > 80) {
      // Split stage vertically into Power-Flow Topology strip (top) and 24h Load Curve chart (bottom)
      const compact = stageRect.h < 310;
      const topoH = compact ? Math.max(66, Math.round(stageRect.h * 0.27)) : Math.min(138, Math.round(stageRect.h * 0.26));
      const gap = compact ? 6 : 10;

      const topoRect = {
        x: stageRect.x,
        y: stageRect.y,
        w: stageRect.w,
        h: topoH,
      };
      const chartBox = {
        x: stageRect.x,
        y: stageRect.y + topoH + gap,
        w: stageRect.w,
        h: Math.max(110, stageRect.h - topoH - gap),
      };

      const hourIdx = Math.max(0, Math.min(23, Math.floor(input.currentHour)));
      const snap = input.sim.hours[hourIdx] ?? input.sim.hours[0];

      this.drawTopologyStrip(ctx, topoRect, snap, input);
      this.drawLoadCurveChart(ctx, chartBox, snap, input);
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, timeSec: number): void {
    ctx.fillStyle = '#060f1d';
    ctx.fillRect(0, 0, this.width, this.height);

    const bg = this.assets.mapBg;
    if (bg && bg.naturalWidth > 0) {
      // Cover-fit map backdrop
      const imgRatio = bg.naturalWidth / bg.naturalHeight;
      const viewRatio = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let drawX = 0;
      let drawY = 0;
      if (viewRatio > imgRatio) {
        drawH = this.width / imgRatio;
        drawY = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgRatio;
        drawX = (this.width - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.drawImage(bg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Subtle control-room vignette
    const grad = ctx.createRadialGradient(
      this.width * 0.42,
      this.height * 0.48,
      this.width * 0.12,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.78,
    );
    grad.addColorStop(0, 'rgba(6, 15, 29, 0.15)');
    grad.addColorStop(1, 'rgba(3, 8, 17, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle animated radar sweep line
    const sweepX = ((timeSec * 38) % (this.width + 240)) - 120;
    const sweepGrad = ctx.createLinearGradient(sweepX - 80, 0, sweepX + 20, 0);
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    sweepGrad.addColorStop(0.85, 'rgba(56, 189, 248, 0.045)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(sweepX - 80, 0, 100, this.height);
  }

  private drawTopologyStrip(
    ctx: CanvasRenderingContext2D,
    rect: { x: number; y: number; w: number; h: number },
    snap: HourlySnapshot,
    input: RenderFrameInput,
  ): void {
    // Frosted card container
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fillStyle = 'rgba(8, 19, 36, 0.76)';
    ctx.fill();
    ctx.strokeStyle = snap.brownout ? 'rgba(248, 113, 113, 0.65)' : 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const compact = rect.h < 90;
    const nodes: Array<{
      key: 'solar' | 'wind' | 'hydro' | 'nuclear' | 'coal' | 'battery';
      label: string;
      mw: number;
      cap: number;
      color: string;
      extra?: string;
    }> = [
      { key: 'solar', label: 'SOLAR', mw: snap.solarMW, cap: input.config.solar, color: COLORS.solar },
      { key: 'wind', label: 'WIND', mw: snap.windMW, cap: input.config.wind, color: COLORS.wind },
      {
        key: 'hydro',
        label: 'HYDRO',
        mw: snap.hydroMW + snap.emergencyHydroMW,
        cap: input.config.hydro + (snap.emergencyHydroMW > 0 ? 1800 : 0),
        color: COLORS.hydro,
        extra: snap.emergencyHydroMW > 0 ? 'SURGE' : undefined,
      },
      { key: 'nuclear', label: 'NUCLEAR', mw: snap.nuclearMW, cap: input.config.nuclear, color: COLORS.nuclear },
      { key: 'coal', label: 'COAL', mw: snap.coalMW, cap: input.config.coal, color: COLORS.coal },
      {
        key: 'battery',
        label: 'BATTERY',
        mw: snap.batteryDischargeMW > 0 ? snap.batteryDischargeMW : -snap.batteryChargeMW,
        cap: input.config.batteryMWh,
        color: COLORS.battery,
        extra: `${Math.round(snap.batterySocPct)}%`,
      },
    ];

    // Reserve right slot for the 10M METRO GRID HUB
    const totalSlots = nodes.length + 1;
    const slotW = rect.w / totalSlots;
    const hubX = rect.x + slotW * (totalSlots - 0.5);
    const hubY = rect.y + rect.h * 0.5;
    const busY = rect.y + rect.h * 0.52;

    // Draw glowing shared transmission bus line connecting stations to Metro Hub
    ctx.save();
    ctx.strokeStyle = snap.brownout ? 'rgba(248, 113, 113, 0.45)' : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rect.x + slotW * 0.5, busY);
    ctx.lineTo(hubX - 24, busY);
    ctx.stroke();

    // Animated power pulses traveling along the bus toward the Metro Hub
    const pulseCount = 6;
    for (let i = 0; i < pulseCount; i++) {
      const p = ((input.timeSec * (input.isRunning ? 0.55 : 0.22) + i / pulseCount) % 1);
      const px = rect.x + slotW * 0.5 + p * (hubX - 24 - (rect.x + slotW * 0.5));
      ctx.beginPath();
      ctx.arc(px, busY, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = snap.brownout ? '#f87171' : '#38bdf8';
      ctx.shadowColor = snap.brownout ? '#f87171' : '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.fill();
    }
    ctx.restore();

    const iconSize = compact ? Math.min(34, rect.h - 28) : Math.min(54, rect.h - 46);

    nodes.forEach((n, idx) => {
      const cx = rect.x + slotW * (idx + 0.5);
      const cy = rect.y + (compact ? rect.h * 0.40 : rect.h * 0.42);
      const activeRatio = n.key === 'battery'
        ? Math.min(1, Math.abs(n.mw) / Math.max(400, n.cap * 0.35))
        : n.cap > 0 ? Math.min(1, n.mw / n.cap) : 0;

      // Subtle animated glow halo beneath each station
      ctx.save();
      const pulse = 0.78 + 0.22 * Math.sin(input.timeSec * (2.5 + activeRatio * 4) + idx);
      const haloR = iconSize * (0.48 + activeRatio * 0.22 * pulse);
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, haloR);
      halo.addColorStop(0, n.mw !== 0 ? `${n.color}55` : 'rgba(100,116,139,0.12)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Animated wind rotor ring or hydro surge ring
      if (n.key === 'wind' && n.mw > 100) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.6;
        const ang = input.timeSec * (2.2 + activeRatio * 5);
        ctx.beginPath();
        ctx.arc(cx, cy - iconSize * 0.1, iconSize * 0.42, ang, ang + 1.2);
        ctx.stroke();
      } else if (n.key === 'hydro' && snap.emergencyHydroMW > 0) {
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.2;
        const r = iconSize * (0.44 + 0.14 * ((input.timeSec * 2) % 1));
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (n.key === 'battery' && n.cap > 0) {
        // Mini battery SoC arc ring
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, iconSize * 0.52, -Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        ctx.strokeStyle = snap.batteryDischargeMW > 0 ? '#4ade80' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          iconSize * 0.52,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + (Math.PI * 2) * (snap.batterySocPct / 100),
        );
        ctx.stroke();
      }

      // Draw crisp isometric raster icon
      const img = this.assets.icons[n.key];
      if (img && img.naturalWidth > 0) {
        ctx.globalAlpha = n.cap > 0 || n.mw > 0 ? 1.0 : 0.35;
        ctx.drawImage(img, cx - iconSize * 0.5, cy - iconSize * 0.5, iconSize, iconSize);
      }
      ctx.restore();

      // Label + Live MW readout
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11px "Space Mono", monospace';
      const mwText = n.key === 'battery'
        ? (n.mw > 5 ? `+${(n.mw / 1000).toFixed(1)}GW` : n.mw < -5 ? `${(n.mw / 1000).toFixed(1)}GW` : `${Math.round(snap.batterySocPct)}%`)
        : `${(n.mw / 1000).toFixed(1)}GW`;
      ctx.fillStyle = n.mw !== 0 ? n.color : '#64748b';
      ctx.fillText(mwText, cx, rect.y + rect.h - (compact ? 22 : 28));

      ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(n.extra ? `${n.label} ${n.extra}` : n.label, cx, rect.y + rect.h - (compact ? 11 : 14));
      ctx.restore();
    });

    // Metro Grid Hub node (10M Residents)
    ctx.save();
    const hubR = compact ? 20 : 28;
    const hubPulse = 0.85 + 0.15 * Math.sin(input.timeSec * (snap.brownout ? 10 : 2.6));
    ctx.beginPath();
    ctx.arc(hubX, hubY - (compact ? 4 : 6), hubR * hubPulse, 0, Math.PI * 2);
    ctx.fillStyle = snap.brownout ? 'rgba(248, 113, 113, 0.22)' : 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = snap.brownout ? '#f87171' : '#38bdf8';
    ctx.shadowColor = snap.brownout ? '#f87171' : '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 12px "Space Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${(snap.demandMW / 1000).toFixed(1)}`, hubX, hubY - (compact ? 8 : 11));
    ctx.font = compact ? '700 8px "Chakra Petch", sans-serif' : '700 9px "Chakra Petch", sans-serif';
    ctx.fillStyle = snap.brownout ? '#fca5a5' : '#7dd3fc';
    ctx.fillText('GW LOAD', hubX, hubY + (compact ? 3 : 3));

    ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
    ctx.fillStyle = snap.brownout ? '#f87171' : '#e2e8f0';
    ctx.fillText(snap.brownout ? 'BROWNOUT!' : 'METRO 10M', hubX, rect.y + rect.h - (compact ? 11 : 14));
    ctx.restore();
  }

  private drawLoadCurveChart(
    ctx: CanvasRenderingContext2D,
    box: { x: number; y: number; w: number; h: number },
    activeSnap: HourlySnapshot,
    input: RenderFrameInput,
  ): void {
    const compact = box.h < 220;
    this.roundRect(ctx, box.x, box.y, box.w, box.h, 10);
    ctx.fillStyle = 'rgba(7, 17, 33, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const padL = compact ? 42 : 52;
    const padR = compact ? 34 : 44;
    const padT = compact ? 24 : 32;
    const padB = compact ? 24 : 30;
    const plotX = box.x + padL;
    const plotY = box.y + padT;
    const plotW = Math.max(80, box.w - padL - padR);
    const plotH = Math.max(60, box.h - padT - padB);

    this.lastChartRect = { x: box.x, y: box.y, w: box.w, h: box.h, plotX, plotY, plotW, plotH };

    const hours = input.sim.hours;
    let maxVal = input.scenario.peakDemandMW * 1.24;
    for (const h of hours) {
      maxVal = Math.max(maxVal, h.demandMW * 1.15, (h.totalSupplyMW + h.batteryChargeMW) * 1.08);
    }
    // Round maxVal up to clean 2,000 MW step
    const yMax = Math.ceil(maxVal / 2000) * 2000;

    const xForHour = (hr: number) => plotX + (hr / 23) * plotW;
    const yForMW = (mw: number) => plotY + plotH - (Math.max(0, Math.min(yMax, mw)) / yMax) * plotH;
    const yForPct = (pct: number) => plotY + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

    // Header title + compact legend
    ctx.save();
    ctx.font = compact ? '700 10px "Chakra Petch", sans-serif' : '700 12px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const chartTitle = box.w < 680 ? '24H LOAD CURVE' : '24-HOUR STACKED LOAD CURVE (SCRUB OR PLAY)';
    ctx.fillText(chartTitle, plotX, box.y + padT * 0.5);

    if (box.w >= 460) {
      const legendItems = [
        { label: 'Nuclear', color: COLORS.nuclear },
        { label: 'Coal', color: COLORS.coal },
        { label: 'Hydro', color: COLORS.hydro },
        { label: 'Wind', color: COLORS.wind },
        { label: 'Solar', color: COLORS.solar },
        { label: 'Batt', color: COLORS.battery },
      ];
      let lx = box.x + box.w - padR;
      ctx.textAlign = 'right';
      ctx.font = compact ? '700 9px "Chakra Petch", sans-serif' : '700 10px "Chakra Petch", sans-serif';
      for (let i = legendItems.length - 1; i >= 0; i--) {
        const it = legendItems[i];
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(it.label, lx, box.y + padT * 0.5);
        const tw = ctx.measureText(it.label).width;
        ctx.fillStyle = it.color;
        ctx.fillRect(lx - tw - 10, box.y + padT * 0.5 - 3.5, 7, 7);
        lx -= tw + (compact ? 16 : 20);
      }
    }
    ctx.restore();

    // Dusk Peak shading band (17:00 - 21:00)
    ctx.save();
    const duskX1 = xForHour(17);
    const duskX2 = xForHour(21);
    const duskGrad = ctx.createLinearGradient(duskX1, plotY, duskX1, plotY + plotH);
    duskGrad.addColorStop(0, 'rgba(251, 146, 60, 0.16)');
    duskGrad.addColorStop(1, 'rgba(251, 146, 60, 0.03)');
    ctx.fillStyle = duskGrad;
    ctx.fillRect(duskX1, plotY, duskX2 - duskX1, plotH);

    ctx.font = '700 9px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.textAlign = 'center';
    ctx.fillText('DUSK PEAK', (duskX1 + duskX2) * 0.5, plotY + 11);
    ctx.restore();

    // Gridlines (Y axis GW + X axis hours)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const yTicks = 4;
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i++) {
      const mw = (yMax / yTicks) * i;
      const y = yForMW(mw);
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();
      ctx.fillText(`${(mw / 1000).toFixed(0)}G`, plotX - 6, y);
    }

    // Right Y axis: Battery SoC %
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(134, 239, 172, 0.65)';
    ctx.fillText('100%', plotX + plotW + 5, plotY + 2);
    ctx.fillText('50%', plotX + plotW + 5, plotY + plotH * 0.5);
    ctx.fillText('0%', plotX + plotW + 5, plotY + plotH - 2);

    // X axis labels every 3 hours
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#7c93b0';
    for (let h = 0; h <= 23; h += 3) {
      const x = xForHour(h);
      ctx.beginPath();
      ctx.moveTo(x, plotY);
      ctx.lineTo(x, plotY + plotH);
      ctx.stroke();
      ctx.fillText(`${String(h).padStart(2, '0')}:00`, x, plotY + plotH + 6);
    }
    ctx.restore();

    // Compute stacked generation layers per hour
    const layers: Array<{ key: string; fill: string; stroke: string; vals: number[] }> = [
      { key: 'nuclear', fill: COLORS.nuclearFill, stroke: COLORS.nuclear, vals: hours.map((h) => h.nuclearMW) },
      { key: 'coal', fill: COLORS.coalFill, stroke: COLORS.coal, vals: hours.map((h) => h.coalMW) },
      { key: 'hydro', fill: COLORS.hydroFill, stroke: COLORS.hydro, vals: hours.map((h) => h.hydroMW + h.emergencyHydroMW) },
      { key: 'wind', fill: COLORS.windFill, stroke: COLORS.wind, vals: hours.map((h) => h.windMW) },
      { key: 'solar', fill: COLORS.solarFill, stroke: COLORS.solar, vals: hours.map((h) => h.solarMW) },
      { key: 'battery', fill: COLORS.batteryFill, stroke: COLORS.battery, vals: hours.map((h) => h.batteryDischargeMW) },
    ];

    const cumPrev = new Array(24).fill(0);
    const cumCurr = new Array(24).fill(0);

    for (const layer of layers) {
      let hasAny = false;
      for (let h = 0; h < 24; h++) {
        cumCurr[h] = cumPrev[h] + layer.vals[h];
        if (layer.vals[h] > 1) hasAny = true;
      }

      if (hasAny) {
        ctx.save();
        ctx.beginPath();
        for (let h = 0; h < 24; h++) {
          const x = xForHour(h);
          const y = yForMW(cumCurr[h]);
          if (h === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let h = 23; h >= 0; h--) {
          ctx.lineTo(xForHour(h), yForMW(cumPrev[h]));
        }
        ctx.closePath();
        ctx.fillStyle = layer.fill;
        ctx.fill();

        // Crisp luminous top edge
        ctx.beginPath();
        for (let h = 0; h < 24; h++) {
          const x = xForHour(h);
          const y = yForMW(cumCurr[h]);
          if (h === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      for (let h = 0; h < 24; h++) cumPrev[h] = cumCurr[h];
    }

    // Highlight crimson Deficit / Brownout zones where totalSupply < demand
    ctx.save();
    for (let h = 0; h < 23; h++) {
      const a = hours[h];
      const b = hours[h + 1];
      if (a.deficitMW > 30 || b.deficitMW > 30) {
        ctx.beginPath();
        ctx.moveTo(xForHour(h), yForMW(a.demandMW));
        ctx.lineTo(xForHour(h + 1), yForMW(b.demandMW));
        ctx.lineTo(xForHour(h + 1), yForMW(b.totalSupplyMW));
        ctx.lineTo(xForHour(h), yForMW(a.totalSupplyMW));
        ctx.closePath();
        ctx.fillStyle = COLORS.deficit;
        ctx.fill();
      }
    }
    ctx.restore();

    // Battery State of Charge (%) dashed neon curve
    if (input.config.batteryMWh > 0) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = COLORS.soc;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let h = 0; h < 24; h++) {
        const x = xForHour(h);
        const y = yForPct(hours[h].batterySocPct);
        if (h === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Glowing Regional Demand Curve (bold white line)
    ctx.save();
    ctx.strokeStyle = COLORS.demand;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(224, 242, 254, 0.8)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let h = 0; h < 24; h++) {
      const x = xForHour(h);
      const y = yForMW(hours[h].demandMW);
      if (h === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Scenario Grid Event markers along top of plot
    ctx.save();
    for (const ev of input.scenario.events) {
      const ex = xForHour(ev.startHour);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(ex, plotY + 2);
      ctx.lineTo(ex + 5, plotY + 8);
      ctx.lineTo(ex, plotY + 14);
      ctx.lineTo(ex - 5, plotY + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Interactive Playhead cursor line + floating telemetry readout
    const px = xForHour(Math.max(0, Math.min(23, input.currentHour)));
    ctx.save();
    ctx.strokeStyle = activeSnap.brownout ? '#f87171' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.shadowColor = activeSnap.brownout ? '#f87171' : '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(px, plotY);
    ctx.lineTo(px, plotY + plotH);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Playhead demand dot
    const dy = yForMW(activeSnap.demandMW);
    ctx.beginPath();
    ctx.arc(px, dy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = activeSnap.brownout ? '#ef4444' : '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Floating compact telemetry box (auto-flips left/right so it never clips)
    const tipW = 148;
    const tipH = activeSnap.deficitMW > 60 ? 68 : 54;
    const tipX = px + tipW + 14 > plotX + plotW ? px - tipW - 10 : px + 10;
    const tipY = Math.max(plotY + 6, Math.min(plotY + plotH - tipH - 6, plotY + 16));

    this.roundRect(ctx, tipX, tipY, tipW, tipH, 6);
    ctx.fillStyle = 'rgba(6, 15, 29, 0.92)';
    ctx.fill();
    ctx.strokeStyle = activeSnap.brownout ? 'rgba(248, 113, 113, 0.8)' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`${String(activeSnap.hour).padStart(2, '0')}:00 TELEMETRY`, tipX + 8, tipY + 6);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`DEM: ${(activeSnap.demandMW / 1000).toFixed(2)} GW`, tipX + 8, tipY + 21);
    ctx.fillStyle = activeSnap.brownout ? '#f87171' : '#4ade80';
    ctx.fillText(`SUP: ${(activeSnap.totalSupplyMW / 1000).toFixed(2)} GW`, tipX + 8, tipY + 35);

    if (activeSnap.deficitMW > 60) {
      ctx.fillStyle = '#f87171';
      ctx.fillText(`DEFICIT: -${Math.round(activeSnap.deficitMW)} MW`, tipX + 8, tipY + 49);
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

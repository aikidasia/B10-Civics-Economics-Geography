import { FinanceState, ScreenState } from './types';
import { TOTAL_QUARTERS, formatCurrency } from './finance';

export interface SpriteAssets {
  backdrop: HTMLImageElement | null;
  protagonist: HTMLImageElement | null;
  badges: HTMLImageElement | null;
  events: HTMLImageElement | null;
  loaded: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadAllAssets(): Promise<SpriteAssets> {
  const [backdrop, protagonist, badges, events] = await Promise.all([
    loadImage('assets/backgrounds/fintech_backdrop.png'),
    loadImage('assets/sprites/protagonist_stages_4x1.png'),
    loadImage('assets/sprites/milestone_badges_4x1.png'),
    loadImage('assets/sprites/event_icons_4x1.png'),
  ]);
  return { backdrop, protagonist, badges, events, loaded: true };
}

/** Draw one of the 4 shiny gold badges (0..3) into a square helper canvas */
export function drawBadgeIcon(
  canvas: HTMLCanvasElement,
  assets: SpriteAssets,
  badgeIndex: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const idx = Math.max(0, Math.min(3, badgeIndex));
  if (assets.badges) {
    // Each cell is 512x512; badge artwork sits comfortably in y: 200..512, x: 96..416
    const sx = idx * 512 + 92;
    const sy = 196;
    const sw = 328;
    const sh = 316;
    ctx.drawImage(assets.badges, sx, sy, sw, sh, 4, 4, canvas.width - 8, canvas.height - 8);
  } else {
    ctx.fillStyle = '#E8A838';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw one of the 4 life-event prop icons (0..3) into a square helper canvas */
export function drawEventIcon(
  canvas: HTMLCanvasElement,
  assets: SpriteAssets,
  iconIndex: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const idx = Math.max(0, Math.min(3, iconIndex));
  if (assets.events) {
    // Each cell is 256x256; icons sit in y: 48..256
    const sx = idx * 256 + 4;
    const sy = 44;
    const sw = 248;
    const sh = 212;
    ctx.drawImage(assets.events, sx, sy, sw, sh, 6, 8, canvas.width - 12, canvas.height - 16);
  }
}

export class CanvasView {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: SpriteAssets;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private animTime = 0;
  private displayCreditScore = 650;
  private hoverNormX: number | null = null;
  private chartRect = { x: 0, y: 0, w: 0, h: 0 };
  private particles: ConfettiParticle[] = [];

  constructor(canvas: HTMLCanvasElement, assets: SpriteAssets) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.assets = assets;
    this.handleResize();

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (
        x >= this.chartRect.x &&
        x <= this.chartRect.x + this.chartRect.w &&
        y >= this.chartRect.y &&
        y <= this.chartRect.y + this.chartRect.h
      ) {
        this.hoverNormX = (x - this.chartRect.x) / Math.max(1, this.chartRect.w);
      } else {
        this.hoverNormX = null;
      }
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hoverNormX = null;
    });
  }

  public setAssets(assets: SpriteAssets): void {
    this.assets = assets;
  }

  public handleResize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public spawnCelebration(): void {
    const cx = this.chartRect.w > 0 ? this.chartRect.x + this.chartRect.w * 0.5 : this.width * 0.35;
    const cy = this.chartRect.h > 0 ? this.chartRect.y + this.chartRect.h * 0.35 : this.height * 0.4;
    const colors = ['#E8A838', '#F5C451', '#1A8A68', '#2BB673', '#E06D53', '#FFFFFF'];
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.4;
      const speed = 90 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.2 + Math.random() * 0.7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  public update(dt: number, finance: FinanceState): void {
    this.animTime += dt;
    // Smooth spring-like interpolation for the Credit Score Dial
    this.displayCreditScore += (finance.creditScore - this.displayCreditScore) * Math.min(1, dt * 6.5);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
  }

  public render(screen: ScreenState, finance: FinanceState, spacerEl: HTMLElement | null): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Warm Illustrated Fintech Backdrop
    this.drawBackdrop(ctx);

    if (screen === 'title') {
      this.drawTitlePreviewCurve(ctx);
      return;
    }

    // 2. Measure the safe canvas-spacer region so we never overlap HUD or Control Panel
    const rect = spacerEl
      ? spacerEl.getBoundingClientRect()
      : new DOMRect(16, 72, this.width - 360, this.height - 96);

    const pad = 4;
    const areaX = Math.max(8, rect.left + pad);
    const areaY = Math.max(64, rect.top + pad);
    const areaW = Math.max(240, rect.width - pad * 2);
    const areaH = Math.max(190, rect.height - pad * 2 - 34); // leave room for bottom badge strip

    const compact = areaH < 320 || areaW < 420;
    const topRowH = compact ? Math.min(108, areaH * 0.36) : Math.min(156, areaH * 0.31);
    const gap = compact ? 8 : 12;

    // Top row: Protagonist Life-Stage Card (left) + Credit Score Dial (right)
    const dialW = compact ? Math.min(176, areaW * 0.45) : Math.min(255, areaW * 0.38);
    const charW = Math.max(120, areaW - dialW - gap);

    this.drawCharacterCard(ctx, areaX, areaY, charW, topRowH, finance, compact);
    this.drawCreditScoreDial(ctx, areaX + charW + gap, areaY, dialW, topRowH, finance, compact);

    // Bottom main area: Live Compound Net-Worth & Debt Trajectory Chart
    const chartY = areaY + topRowH + gap;
    const chartH = Math.max(110, areaH - topRowH - gap);
    this.chartRect = { x: areaX, y: chartY, w: areaW, h: chartH };
    this.drawTrajectoryChart(ctx, areaX, chartY, areaW, chartH, finance, compact);

    // 3. Confetti celebration particles
    this.drawParticles(ctx);
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.assets.backdrop) {
      const img = this.assets.backdrop;
      const scale = Math.max(this.width / img.width, this.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle animated sunlit warmth shimmer
    const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
    const shift = 0.03 * Math.sin(this.animTime * 0.7);
    grad.addColorStop(0, `rgba(255, 245, 224, ${0.14 + shift})`);
    grad.addColorStop(1, 'rgba(250, 246, 240, 0.06)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawTitlePreviewCurve(ctx: CanvasRenderingContext2D): void {
    // Animated glowing exponential curve in the background behind the title card
    const padX = this.width * 0.08;
    const baseY = this.height * 0.82;
    const spanX = this.width * 0.84;
    const spanY = this.height * 0.52;
    const steps = 60;

    ctx.save();
    // Area fill under compound curve
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = padX + u * spanX;
      const curveVal = (Math.pow(1.08, u * 27) - 1) / (Math.pow(1.08, 27) - 1);
      const wave = Math.sin(this.animTime * 1.4 + u * 5) * 4;
      const y = baseY - curveVal * spanY + wave;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(padX + spanX, baseY);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, baseY - spanY, 0, baseY);
    fill.addColorStop(0, 'rgba(26, 138, 104, 0.22)');
    fill.addColorStop(1, 'rgba(26, 138, 104, 0.01)');
    ctx.fillStyle = fill;
    ctx.fill();

    // Glowing emerald line
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = padX + u * spanX;
      const curveVal = (Math.pow(1.08, u * 27) - 1) / (Math.pow(1.08, 27) - 1);
      const wave = Math.sin(this.animTime * 1.4 + u * 5) * 4;
      const y = baseY - curveVal * spanY + wave;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#1A8A68';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Moving golden dot riding the compound curve
    const tDot = (this.animTime * 0.14) % 1;
    const dotX = padX + tDot * spanX;
    const dotVal = (Math.pow(1.08, tDot * 27) - 1) / (Math.pow(1.08, 27) - 1);
    const dotY = baseY - dotVal * spanY;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#F5C451';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1A8A68';
    ctx.stroke();
    ctx.restore();
  }

  private drawRoundCard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius = 16
  ): void {
    ctx.save();
    ctx.shadowColor = 'rgba(45, 38, 28, 0.09)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(255, 252, 247, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(182, 164, 140, 0.36)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  private drawCharacterCard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    finance: FinanceState,
    compact: boolean
  ): void {
    this.drawRoundCard(ctx, x, y, w, h, 16);

    // Determine life stage 0..3 from Age 18..45
    let stage = 0;
    let stageLabel = 'Starting Out';
    if (finance.age >= 42) {
      stage = 3;
      stageLabel = 'Financial Freedom';
    } else if (finance.age >= 33) {
      stage = 2;
      stageLabel = 'Prime Earner';
    } else if (finance.age >= 24) {
      stage = 1;
      stageLabel = 'Early Career';
    }

    const avatarSize = Math.min(h - 18, compact ? 74 : 114);
    const ax = x + 12;
    const ay = y + (h - avatarSize) * 0.5;

    // Circular warm frame for protagonist portrait
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#F3EAD9';
    ctx.fill();
    ctx.clip();

    if (this.assets.protagonist) {
      const bob = Math.sin(this.animTime * 2.4) * 1.8;
      // Crop waist-up portrait cleanly from 512x512 cell
      const sx = stage * 512 + 104;
      const sy = 212;
      const sw = 304;
      const sh = 300;
      ctx.drawImage(this.assets.protagonist, sx, sy, sw, sh, ax, ay + bob, avatarSize, avatarSize);
    }
    ctx.restore();

    // Subtle gold ring around portrait
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(217, 148, 34, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Text column beside portrait
    const tx = ax + avatarSize + 14;
    const maxTw = Math.max(60, w - (tx - x) - 12);

    ctx.save();
    ctx.fillStyle = '#1A8A68';
    ctx.font = `700 ${compact ? 11 : 12}px VarelaRound, sans-serif`;
    ctx.fillText(`STAGE ${stage + 1} · ${stageLabel.toUpperCase()}`, tx, y + (compact ? 24 : 30), maxTw);

    ctx.fillStyle = '#1F2A37';
    ctx.font = `700 ${compact ? 16 : 20}px SpaceMono, monospace`;
    ctx.fillText(`Age ${finance.age.toFixed(1)}`, tx, y + (compact ? 45 : 56), maxTw);

    // Compound interest earned callout
    ctx.fillStyle = '#5A6572';
    ctx.font = `${compact ? 11 : 12.5}px VarelaRound, sans-serif`;
    ctx.fillText('Compound Interest Earned:', tx, y + (compact ? 64 : 80), maxTw);

    ctx.fillStyle = finance.compoundEarned >= 0 ? '#1A8A68' : '#D44D44';
    ctx.font = `700 ${compact ? 15 : 19}px SpaceMono, monospace`;
    ctx.fillText(
      `+${formatCurrency(Math.max(0, finance.compoundEarned))}`,
      tx,
      y + (compact ? 83 : 103),
      maxTw
    );

    // Live exact formula pill if space allows
    if (!compact && h >= 132) {
      const pillY = y + h - 30;
      ctx.fillStyle = '#FFF7E6';
      ctx.beginPath();
      ctx.roundRect(tx, pillY, Math.min(205, maxTw), 21, 7);
      ctx.fill();
      ctx.fillStyle = '#9E650D';
      ctx.font = '700 11px SpaceMono, monospace';
      ctx.fillText('A = P(1 + r/n)^(nt) · n=12', tx + 8, pillY + 14, maxTw - 12);
    }
    ctx.restore();
  }

  private drawCreditScoreDial(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    finance: FinanceState,
    compact: boolean
  ): void {
    this.drawRoundCard(ctx, x, y, w, h, 16);

    const cx = x + w * 0.5;
    const radius = Math.min(w * 0.35, h * (compact ? 0.41 : 0.45));
    const cy = y + h * (compact ? 0.61 : 0.65);
    const thickness = compact ? 9 : 13;

    // Title
    ctx.save();
    ctx.fillStyle = '#5A6572';
    ctx.font = `700 ${compact ? 10.5 : 12}px VarelaRound, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CREDIT SCORE DIAL', cx, y + (compact ? 18 : 23));

    // 5 FICO color zones across semicircle (PI -> 2*PI)
    const zones: [number, number, string][] = [
      [300, 580, '#D44D44'], // Poor
      [580, 670, '#E68A3E'], // Fair
      [670, 740, '#E8B938'], // Good
      [740, 800, '#59B56F'], // Very Good
      [800, 850, '#1A8A68'], // Exceptional
    ];

    const scoreToAngle = (s: number) => {
      const clamped = Math.max(300, Math.min(850, s));
      return Math.PI + ((clamped - 300) / 550) * Math.PI;
    };

    ctx.lineCap = 'butt';
    ctx.lineWidth = thickness;
    for (const [lo, hi, col] of zones) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, scoreToAngle(lo) + 0.015, scoreToAngle(hi) - 0.015);
      ctx.strokeStyle = col;
      ctx.stroke();
    }

    // Animated needle
    const angle = scoreToAngle(this.displayCreditScore);
    const nx = cx + Math.cos(angle) * (radius - thickness * 0.1);
    const ny = cy + Math.sin(angle) * (radius - thickness * 0.1);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = '#1F2A37';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#1F2A37';
    ctx.fill();

    // Numeric Score
    const score = Math.round(this.displayCreditScore);
    let tier = 'Good';
    let tierColor = '#B4750E';
    if (score >= 800) {
      tier = 'Exceptional';
      tierColor = '#1A8A68';
    } else if (score >= 740) {
      tier = 'Very Good';
      tierColor = '#2E9158';
    } else if (score < 580) {
      tier = 'Poor';
      tierColor = '#D44D44';
    } else if (score < 670) {
      tier = 'Fair';
      tierColor = '#C96D24';
    }

    ctx.fillStyle = '#1F2A37';
    ctx.font = `700 ${compact ? 18 : 23}px SpaceMono, monospace`;
    ctx.fillText(`${score}`, cx, cy + (compact ? 22 : 28));

    // Utilization subtitle
    const utilPct = finance.creditLimit > 0 ? Math.round((finance.creditCardDebt / finance.creditLimit) * 100) : 0;
    ctx.fillStyle = utilPct > 30 ? '#D44D44' : tierColor;
    ctx.font = `700 ${compact ? 10 : 11.5}px VarelaRound, sans-serif`;
    ctx.fillText(`${tier} · ${utilPct}% Util`, cx, y + h - (compact ? 6 : 10));
    ctx.restore();
  }

  private drawTrajectoryChart(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    finance: FinanceState,
    compact: boolean
  ): void {
    this.drawRoundCard(ctx, x, y, w, h, 16);

    const padL = compact ? 52 : 66;
    const padR = 18;
    const padT = compact ? 32 : 38;
    const padB = compact ? 24 : 30;
    const plotX = x + padL;
    const plotY = y + padT;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(60, h - padT - padB);

    // Header & Legend
    ctx.save();
    ctx.fillStyle = '#1F2A37';
    ctx.font = `700 ${compact ? 12.5 : 14.5}px VarelaRound, sans-serif`;
    ctx.fillText('Wealth Trajectory (Age 18 → 45)', x + 14, y + (compact ? 20 : 24));

    // Legend pills on right
    const legendItems = [
      { label: 'Net Worth', color: '#1A8A68' },
      { label: 'Assets', color: '#D99422' },
      { label: 'Debt', color: '#D44D44' },
    ];
    let lx = x + w - 14;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px VarelaRound, sans-serif`;
    ctx.textAlign = 'right';
    for (let i = legendItems.length - 1; i >= 0; i--) {
      const item = legendItems[i];
      ctx.fillStyle = '#3E4A59';
      ctx.fillText(item.label, lx, y + (compact ? 20 : 24));
      const tw = ctx.measureText(item.label).width;
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(lx - tw - 7, y + (compact ? 16 : 20), 4, 0, Math.PI * 2);
      ctx.fill();
      lx -= tw + 22;
    }
    ctx.textAlign = 'left';

    // Determine Y bounds dynamically from history
    const hist = finance.history;
    let minVal = 0;
    let maxVal = 25000;
    for (const pt of hist) {
      if (pt.netWorth < minVal) minVal = pt.netWorth;
      if (pt.totalAssets > maxVal) maxVal = pt.totalAssets;
      if (pt.totalDebt > maxVal) maxVal = pt.totalDebt;
    }
    // Add nice headroom
    maxVal = Math.ceil((maxVal * 1.15) / 5000) * 5000;
    if (minVal < 0) minVal = Math.floor((minVal * 1.15) / 2500) * 2500;
    const valSpan = Math.max(1000, maxVal - minVal);

    const mapX = (quarter: number) => plotX + (quarter / TOTAL_QUARTERS) * plotW;
    const mapY = (val: number) => plotY + plotH - ((val - minVal) / valSpan) * plotH;

    // Horizontal Gridlines & Y-axis labels
    const gridSteps = 4;
    ctx.font = `700 ${compact ? 10 : 11}px SpaceMono, monospace`;
    ctx.textAlign = 'right';
    for (let i = 0; i <= gridSteps; i++) {
      const v = minVal + (valSpan * i) / gridSteps;
      const gy = mapY(v);
      ctx.strokeStyle = Math.abs(v) < 1 ? 'rgba(31, 42, 55, 0.25)' : 'rgba(182, 164, 140, 0.24)';
      ctx.lineWidth = Math.abs(v) < 1 ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();

      ctx.fillStyle = '#6B7280';
      ctx.fillText(formatCurrency(v), plotX - 7, gy + 4);
    }

    // X-axis Age ticks (18, 25, 30, 35, 40, 45)
    ctx.textAlign = 'center';
    const ageTicks = [18, 25, 30, 35, 40, 45];
    for (const ageTick of ageTicks) {
      const qTick = (ageTick - 18) * 4;
      const gx = mapX(qTick);
      ctx.fillStyle = '#6B7280';
      ctx.fillText(`${ageTick}`, gx, plotY + plotH + (compact ? 15 : 18));
    }

    if (hist.length > 0) {
      // 1. Debt Curve (Coral-Red fill + stroke so APR snowball is super visible!)
      const hasAnyDebt = hist.some((p) => p.totalDebt > 0);
      if (hasAnyDebt) {
        ctx.beginPath();
        ctx.moveTo(mapX(hist[0].quarter), mapY(0));
        for (const pt of hist) {
          ctx.lineTo(mapX(pt.quarter), mapY(pt.totalDebt));
        }
        ctx.lineTo(mapX(hist[hist.length - 1].quarter), mapY(0));
        ctx.closePath();
        ctx.fillStyle = 'rgba(212, 77, 68, 0.14)';
        ctx.fill();

        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const px = mapX(pt.quarter);
          const py = mapY(pt.totalDebt);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = '#D44D44';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // 2. Total Assets Curve (Gold dashed line)
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      hist.forEach((pt, idx) => {
        const px = mapX(pt.quarter);
        const py = mapY(pt.totalAssets);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#D99422';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 3. Net Worth Area Fill + Main Emerald Curve
      ctx.beginPath();
      ctx.moveTo(mapX(hist[0].quarter), mapY(Math.max(0, minVal)));
      for (const pt of hist) {
        ctx.lineTo(mapX(pt.quarter), mapY(pt.netWorth));
      }
      ctx.lineTo(mapX(hist[hist.length - 1].quarter), mapY(Math.max(0, minVal)));
      ctx.closePath();
      const nwGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      nwGrad.addColorStop(0, 'rgba(26, 138, 104, 0.28)');
      nwGrad.addColorStop(1, 'rgba(26, 138, 104, 0.02)');
      ctx.fillStyle = nwGrad;
      ctx.fill();

      ctx.beginPath();
      hist.forEach((pt, idx) => {
        const px = mapX(pt.quarter);
        const py = mapY(pt.netWorth);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#1A8A68';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Milestone gold dots along the curve
      for (const pt of hist) {
        if (pt.milestoneBadgeIndex !== undefined) {
          const mx = mapX(pt.quarter);
          const my = mapY(pt.netWorth);
          ctx.beginPath();
          ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#F5C451';
          ctx.fill();
          ctx.strokeStyle = '#9E650D';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      // Live pulsing head dot at latest quarter
      const last = hist[hist.length - 1];
      const lxHead = mapX(last.quarter);
      const lyHead = mapY(last.netWorth);
      const pulse = 5 + Math.sin(this.animTime * 4) * 2;
      ctx.beginPath();
      ctx.arc(lxHead, lyHead, pulse + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 138, 104, 0.22)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lxHead, lyHead, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#1A8A68';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Interactive hover tooltip
      if (this.hoverNormX !== null && hist.length > 1) {
        const targetQ = Math.round(this.hoverNormX * TOTAL_QUARTERS);
        let closest = hist[0];
        let bestDist = Infinity;
        for (const pt of hist) {
          const d = Math.abs(pt.quarter - targetQ);
          if (d < bestDist) {
            bestDist = d;
            closest = pt;
          }
        }
        const hx = mapX(closest.quarter);
        const hy = mapY(closest.netWorth);

        ctx.strokeStyle = 'rgba(31, 42, 55, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, plotY);
        ctx.lineTo(hx, plotY + plotH);
        ctx.stroke();

        const boxW = 152;
        const boxH = 66;
        const bx = hx + 12 + boxW > plotX + plotW ? hx - boxW - 12 : hx + 12;
        const by = Math.max(plotY + 4, Math.min(plotY + plotH - boxH - 4, hy - boxH * 0.5));

        ctx.fillStyle = 'rgba(31, 42, 55, 0.92)';
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 10);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#F5C451';
        ctx.font = '700 11px SpaceMono, monospace';
        ctx.fillText(`Age ${closest.age.toFixed(1)} · Score ${closest.creditScore}`, bx + 9, by + 17);
        ctx.fillStyle = '#6EE7B7';
        ctx.fillText(`Net:  ${formatCurrency(closest.netWorth)}`, bx + 9, by + 35);
        ctx.fillStyle = '#FCA5A5';
        ctx.fillText(`Debt: ${formatCurrency(closest.totalDebt)}`, bx + 9, by + 53);
      }
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }
  }
}

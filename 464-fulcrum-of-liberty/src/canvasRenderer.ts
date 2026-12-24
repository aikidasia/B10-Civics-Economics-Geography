import type { DecisionType, GameState } from './types';

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const MAP_NODES = [
  { x: 0.24, y: 0.32, label: 'NORTH SPAN' },
  { x: 0.44, y: 0.66, label: 'SOUTH DOCK' },
  { x: 0.60, y: 0.44, label: 'HARBOR GRID' },
  { x: 0.76, y: 0.28, label: 'EAST BASIN' },
  { x: 0.51, y: 0.26, label: 'CIVIC CORE' },
];

export class CanvasRenderer {
  private bgCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private fulcrumCanvas: HTMLCanvasElement;
  private fulcrumCtx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;

  private width = 1280;
  private height = 720;
  private time = 0;

  // Spring physics for fulcrum needle (-1 = full liberty tilt, +1 = full security tilt)
  private needleAngle = 0;
  private needleVel = 0;
  private shockwaves: Shockwave[] = [];

  constructor(bgCanvas: HTMLCanvasElement, fulcrumCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    const bgCtx = bgCanvas.getContext('2d');
    if (!bgCtx) throw new Error('Could not acquire 2D context for bg-canvas');
    this.bgCtx = bgCtx;

    this.fulcrumCanvas = fulcrumCanvas;
    const fCtx = fulcrumCanvas.getContext('2d');
    if (!fCtx) throw new Error('Could not acquire 2D context for fulcrum-canvas');
    this.fulcrumCtx = fCtx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/bg_command_desk.png';

    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.bgCanvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.bgCanvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fRect = this.fulcrumCanvas.getBoundingClientRect();
    const fw = Math.max(200, Math.round(fRect.width || 220));
    const fh = Math.max(50, Math.round(fRect.height || 60));
    this.fulcrumCanvas.width = Math.floor(fw * dpr);
    this.fulcrumCanvas.height = Math.floor(fh * dpr);
    this.fulcrumCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public triggerStampEffect(decision: DecisionType): void {
    const color =
      decision === 'sunset'
        ? 'rgba(245, 158, 11, 0.85)'
        : decision === 'veto'
        ? 'rgba(239, 68, 68, 0.85)'
        : 'rgba(56, 189, 248, 0.85)';
    this.shockwaves.push({
      x: this.width * 0.5,
      y: this.height * 0.56,
      radius: 28,
      maxRadius: Math.min(this.width, this.height) * 0.55,
      alpha: 0.72,
      color,
    });
  }

  public render(dt: number, state: GameState): void {
    this.time += dt;
    this.renderBackground(dt, state);
    this.renderFulcrum(dt, state);
  }

  private renderBackground(dt: number, state: GameState): void {
    const ctx = this.bgCtx;
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, w, h);

    // Draw generated coastal crisis map with subtle slow drift
    if (this.bgReady && this.bgImage.naturalWidth > 0) {
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      if (viewAspect > imgAspect) {
        drawW = w * 1.04;
        drawH = drawW / imgAspect;
      } else {
        drawH = h * 1.04;
        drawW = drawH * imgAspect;
      }
      const driftX = Math.sin(this.time * 0.14) * 8;
      const driftY = Math.cos(this.time * 0.11) * 6;
      const dx = (w - drawW) * 0.5 + driftX;
      const dy = (h - drawH) * 0.5 + driftY;

      ctx.save();
      ctx.globalAlpha = 0.44;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
      ctx.restore();
    }

    // Subtle dark slate vignette for crisp card legibility
    const baseGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.18,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.75,
    );
    baseGrad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
    baseGrad.addColorStop(1, 'rgba(9, 14, 26, 0.82)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle golden radar scan sweep across the map
    const sweepY = ((this.time * 42) % (h + 120)) - 60;
    const sweepGrad = ctx.createLinearGradient(0, sweepY - 36, 0, sweepY + 36);
    sweepGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
    sweepGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.08)');
    sweepGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, sweepY - 36, w, 72);

    // Regional crisis nodes on the tactical map
    const stabilizedRatio = Math.max(0, Math.min(1, state.response / 75));
    for (let i = 0; i < MAP_NODES.length; i++) {
      const node = MAP_NODES[i];
      const nx = node.x * w;
      const ny = node.y * h;
      const isStable = i / MAP_NODES.length < stabilizedRatio;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.6 + i * 1.4);
      const nodeColor = isStable ? '52, 211, 153' : state.response < 30 ? '239, 68, 68' : '245, 158, 11';

      ctx.beginPath();
      ctx.arc(nx, ny, 6 + pulse * 10, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${nodeColor}, ${0.32 * (1 - pulse * 0.5)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${nodeColor}, 0.85)`;
      ctx.fill();
    }

    // Stamp shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += dt * 440;
      sw.alpha = Math.max(0, sw.alpha - dt * 1.35);
      if (sw.alpha <= 0.01 || sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Pulsing crimson vignette when Civil Liberties enter the warning zone (<= 40)
    if (state.screen === 'playing' && state.liberties <= 40) {
      const severity = Math.min(1, (42 - state.liberties) / 42);
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 4.2);
      const edgeAlpha = (0.28 + severity * 0.34) * pulse;
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.32,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.68,
      );
      vig.addColorStop(0, 'rgba(185, 28, 28, 0)');
      vig.addColorStop(0.7, `rgba(185, 28, 28, ${edgeAlpha * 0.45})`);
      vig.addColorStop(1, `rgba(220, 38, 38, ${edgeAlpha})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Crisp crimson inner frame border pulse
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + 0.4 * pulse})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.restore();
    }
  }

  private renderFulcrum(dt: number, state: GameState): void {
    const ctx = this.fulcrumCtx;
    const rect = this.fulcrumCanvas.getBoundingClientRect();
    const w = Math.max(130, Math.round(rect.width || 220));
    const h = Math.max(40, Math.round(rect.height || 60));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(w * dpr);
    const targetH = Math.floor(h * dpr);
    if (this.fulcrumCanvas.width !== targetW || this.fulcrumCanvas.height !== targetH) {
      this.fulcrumCanvas.width = targetW;
      this.fulcrumCanvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, w, h);

    // Target tilt: difference between Emergency Response (Security) and Civil Liberties
    // Negative tilts left (Liberty-heavy), Positive tilts right (Security-heavy), 0 is Equilibrium
    const diff = (state.response - state.liberties) / 60;
    const clampedTarget = Math.max(-1, Math.min(1, diff));

    // Spring-damper physics for mechanical brass needle
    const stiffness = 36;
    const damping = 7.5;
    const accel = (clampedTarget - this.needleAngle) * stiffness - this.needleVel * damping;
    this.needleVel += accel * Math.min(dt, 0.05);
    this.needleAngle += this.needleVel * Math.min(dt, 0.05);

    const cx = w * 0.5;
    const cy = h - 7;
    const r = Math.max(14, Math.min(w * 0.34, h - 22));

    // Outer calibrated arc
    const startA = Math.PI * 1.12;
    const endA = Math.PI * 1.88;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Central golden equilibrium sweet-spot
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.4, Math.PI * 1.6);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Crimson extreme bands
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, Math.PI * 1.24);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.76, endA);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Tick marks along arc
    for (let i = 0; i <= 8; i++) {
      const a = startA + ((endA - startA) * i) / 8;
      const inner = r - (i === 4 ? 7 : 4);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
      ctx.strokeStyle = i === 4 ? '#fcd34d' : 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = i === 4 ? 2 : 1;
      ctx.stroke();
    }

    // Animated fulcrum needle
    const needleRad = Math.PI * 1.5 + this.needleAngle * (Math.PI * 0.36);
    const tipX = cx + Math.cos(needleRad) * (r - 2);
    const tipY = cy + Math.sin(needleRad) * (r - 2);
    const isBalanced = Math.abs(this.needleAngle) < 0.28;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = isBalanced ? '#fcd34d' : state.liberties <= 40 ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Brass pivot hub
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d4af37';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp side labels
    const fontSize = w < 170 ? 8 : 9;
    ctx.font = `700 ${fontSize}px SpaceMono, monospace`;
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'left';
    ctx.fillText('LIBERTY', 4, h - 4);

    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'right';
    ctx.fillText('SECURITY', w - 4, h - 4);

    ctx.fillStyle = isBalanced ? '#fde68a' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(isBalanced ? 'EQUILIBRIUM' : 'FULCRUM TILT', cx, 10);
  }
}

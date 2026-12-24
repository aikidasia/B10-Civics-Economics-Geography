import type { LinkConnection } from './types';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface InkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface StampShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface DragTether {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: 'clause' | 'precedent';
}

export class DeskCanvas {
  private bgCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private fxCanvas: HTMLCanvasElement;
  private fxCtx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private motes: DustMote[] = [];
  private particles: InkParticle[] = [];
  private shockwaves: StampShockwave[] = [];
  private connections: LinkConnection[] = [];
  private dragTether: DragTether | null = null;
  private shakeTime = 0;
  private shakeIntensity = 0;

  constructor(bgCanvas: HTMLCanvasElement, fxCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    this.fxCanvas = fxCanvas;
    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    if (!bgCtx || !fxCtx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.bgCtx = bgCtx;
    this.fxCtx = fxCtx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/marble_desk.png';

    this.initMotes();
    this.resize();
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        vx: (Math.random() - 0.5) * 9,
        vy: -4 - Math.random() * 7,
        radius: 1.1 + Math.random() * 2.0,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);

    for (const c of [this.bgCanvas, this.fxCanvas]) {
      c.width = Math.round(this.width * this.dpr);
      c.height = Math.round(this.height * this.dpr);
      c.style.width = `${this.width}px`;
      c.style.height = `${this.height}px`;
    }
  }

  public setConnections(connections: LinkConnection[]): void {
    this.connections = connections;
  }

  public setDragTether(tether: DragTether | null): void {
    this.dragTether = tether;
  }

  public triggerStampEffect(x: number, y: number, passed: boolean): void {
    this.shakeTime = 0.24;
    this.shakeIntensity = passed ? 5 : 7;

    const primaryColor = passed ? '#9e1b24' : '#b8252a';
    const accentColor = passed ? '#c89b3c' : '#7f1d1d';

    this.shockwaves.push({
      x,
      y,
      radius: 18,
      maxRadius: 155,
      alpha: 0.72,
      color: primaryColor,
    });

    const count = passed ? 26 : 18;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 195;
      const maxLife = 0.45 + Math.random() * 0.45;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.2 + Math.random() * 3.8,
        color: i % 3 === 0 ? accentColor : primaryColor,
        alpha: 0.94,
        life: maxLife,
        maxLife,
      });
    }
  }

  public triggerLinkSparkle(x: number, y: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 95;
      const maxLife = 0.35 + Math.random() * 0.3;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.8 + Math.random() * 2.6,
        color: i % 2 === 0 ? '#f0c75e' : '#fff5cc',
        alpha: 0.95,
        life: maxLife,
        maxLife,
      });
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.time += clampedDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
    }

    for (const m of this.motes) {
      m.x += m.vx * clampedDt;
      m.y += m.vy * clampedDt;
      if (m.y < -12) {
        m.y = this.height + 12;
        m.x = Math.random() * this.width;
      }
      if (m.x < -12) m.x = this.width + 12;
      if (m.x > this.width + 12) m.x = -12;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= clampedDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= Math.pow(0.08, clampedDt);
      p.vy *= Math.pow(0.08, clampedDt);
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += 340 * clampedDt;
      s.alpha = Math.max(0, 1 - s.radius / s.maxRadius) * 0.7;
      if (s.radius >= s.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  public render(): void {
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      const decay = this.shakeTime / 0.24;
      sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
    }

    // --- LAYER 1: Marble Desk Background + Dust Motes ---
    const bg = this.bgCtx;
    bg.save();
    bg.scale(this.dpr, this.dpr);
    bg.translate(sx, sy);

    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewRatio = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let ox = 0;
      let oy = 0;
      if (viewRatio > imgRatio) {
        drawH = this.width / imgRatio;
        oy = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgRatio;
        ox = (this.width - drawW) * 0.5;
      }
      bg.drawImage(this.bgImg, ox, oy, drawW, drawH);
    } else {
      const grad = bg.createLinearGradient(0, 0, this.width, this.height);
      grad.addColorStop(0, '#f4ede0');
      grad.addColorStop(0.5, '#ede2cf');
      grad.addColorStop(1, '#dfd1b8');
      bg.fillStyle = grad;
      bg.fillRect(0, 0, this.width, this.height);
    }

    const vig = bg.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      this.width * 0.22,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 250, 240, 0.04)');
    vig.addColorStop(1, 'rgba(34, 22, 12, 0.24)');
    bg.fillStyle = vig;
    bg.fillRect(0, 0, this.width, this.height);

    for (const m of this.motes) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.8 + m.phase);
      bg.beginPath();
      bg.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      bg.fillStyle = `rgba(212, 168, 72, ${(m.alpha * pulse).toFixed(3)})`;
      bg.fill();
    }
    bg.restore();

    // --- LAYER 2: Foreground Gold Precedent Links & Stamp FX ---
    const fx = this.fxCtx;
    fx.save();
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, this.fxCanvas.width, this.fxCanvas.height);
    fx.scale(this.dpr, this.dpr);
    fx.translate(sx, sy);

    for (const conn of this.connections) {
      if (!conn.fromEl.isConnected || !conn.toEl.isConnected) continue;
      const fromRect = conn.fromEl.getBoundingClientRect();
      const toRect = conn.toEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) continue;

      const isFromLeft = fromRect.left < toRect.left;
      const x1 = isFromLeft ? fromRect.right - 2 : fromRect.left + 2;
      const y1 = fromRect.top + fromRect.height * 0.5;
      const x2 = isFromLeft ? toRect.left + 2 : toRect.right - 2;
      const y2 = toRect.top + toRect.height * 0.5;

      this.drawGoldCurve(fx, x1, y1, x2, y2, conn.kind === 'clause', false);
    }

    if (this.dragTether) {
      this.drawGoldCurve(
        fx,
        this.dragTether.fromX,
        this.dragTether.fromY,
        this.dragTether.toX,
        this.dragTether.toY,
        this.dragTether.kind === 'clause',
        true
      );
    }

    for (const s of this.shockwaves) {
      fx.save();
      fx.beginPath();
      fx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      fx.strokeStyle = s.color;
      fx.globalAlpha = s.alpha;
      fx.lineWidth = 3;
      fx.stroke();
      fx.restore();
    }

    for (const p of this.particles) {
      fx.save();
      fx.globalAlpha = p.alpha;
      fx.fillStyle = p.color;
      fx.beginPath();
      fx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      fx.fill();
      fx.restore();
    }

    fx.restore();
  }

  private drawGoldCurve(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    isClause: boolean,
    isDashed: boolean
  ): void {
    const dx = Math.abs(x2 - x1);
    const cpOffset = Math.max(36, Math.min(115, dx * 0.48));
    const dir = x2 >= x1 ? 1 : -1;
    const cx1 = x1 + dir * cpOffset;
    const cy1 = y1;
    const cx2 = x2 - dir * cpOffset;
    const cy2 = y2;

    ctx.save();
    // Soft dark drop shadow for crisp readability over parchment
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 2);
    ctx.bezierCurveTo(cx1, cy1 + 2, cx2, cy2 + 2, x2, y2 + 2);
    ctx.strokeStyle = 'rgba(34, 22, 10, 0.22)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Outer warm gold glow
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
    ctx.strokeStyle = isClause
      ? 'rgba(224, 173, 60, 0.45)'
      : 'rgba(218, 160, 48, 0.48)';
    ctx.lineWidth = isDashed ? 6 : 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp metallic gold thread
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, '#b98324');
    grad.addColorStop(0.5, '#fae08c');
    grad.addColorStop(1, '#c48f2c');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.8;
    if (isDashed) {
      ctx.setLineDash([8, 6]);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Travelling golden spark pulse along linked threads
    if (!isDashed) {
      const t = (this.time * 0.55 + (isClause ? 0 : 0.4)) % 1;
      const inv = 1 - t;
      const px =
        inv * inv * inv * x1 +
        3 * inv * inv * t * cx1 +
        3 * inv * t * t * cx2 +
        t * t * t * x2;
      const py =
        inv * inv * inv * y1 +
        3 * inv * inv * t * cy1 +
        3 * inv * t * t * cy2 +
        t * t * t * y2;

      ctx.beginPath();
      ctx.arc(px, py, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff8d6';
      ctx.shadowColor = '#f0c14b';
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Brass pin rivets at both endpoints
    for (const [bx, by] of [
      [x1, y1],
      [x2, y2],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = '#f2cf74';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#6f4b10';
      ctx.stroke();
    }

    ctx.restore();
  }
}

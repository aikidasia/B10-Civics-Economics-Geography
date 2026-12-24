interface DataPing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  color: string;
}

export class AnalyticsCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private pings: DataPing[] = [];
  private elapsed = 0;
  private sampleSize = 400;
  private isTitle = true;
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.initPings();
    this.resize();
    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
  }

  private initPings(): void {
    this.pings = [];
    for (let i = 0; i < 42; i++) {
      const isVance = i % 2 === 0;
      this.pings.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.012,
        radius: 1.5 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        color: isVance ? '#22d3ee' : '#f59e0b',
      });
    }
  }

  setTelemetry(sampleSize: number, isTitle: boolean): void {
    this.sampleSize = sampleSize;
    this.isTitle = isTitle;
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  render(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    this.elapsed += dt;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Deep navy/slate broadcast backdrop
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.28,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, '#13203b');
    grad.addColorStop(0.55, '#0b1120');
    grad.addColorStop(1, '#060a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Crisp tactical coordinate grid
    const gridSize = 48;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (this.elapsed * 4) % gridSize; x < this.width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Animated telemetry curves (stronger on title screen, subtle during play)
    const curveAlpha = this.isTitle ? 0.32 : 0.1;
    this.drawBellWave(ctx, this.height * 0.58, '#22d3ee', curveAlpha, 0.0, 44);
    this.drawBellWave(ctx, this.height * 0.62, '#f59e0b', curveAlpha * 0.9, 1.8, 38);

    // Sampling pings — more active nodes as sample size n grows
    const activeCount = this.isTitle
      ? 36
      : Math.min(this.pings.length, Math.max(10, Math.round((this.sampleSize / 2500) * this.pings.length)));

    for (let i = 0; i < activeCount; i++) {
      const p = this.pings[i];
      p.x = (p.x + p.vx * dt + 1) % 1;
      p.y = (p.y + p.vy * dt + 1) % 1;
      const px = p.x * this.width;
      const py = p.y * this.height;
      const pulse = 0.45 + 0.55 * Math.sin(this.elapsed * 2.4 + p.phase);

      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = (this.isTitle ? 0.35 : 0.2) * pulse;
      ctx.fill();

      // Subtle radar ring on select nodes
      if (i % 6 === 0) {
        ctx.beginPath();
        ctx.arc(px, py, p.radius + pulse * 10, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = (this.isTitle ? 0.14 : 0.07) * (1 - pulse * 0.5);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private drawBellWave(
    ctx: CanvasRenderingContext2D,
    baseY: number,
    color: string,
    alpha: number,
    phaseOffset: number,
    amplitude: number
  ): void {
    ctx.save();
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * this.width;
      const distFromCenter = (t - 0.5) * 3.4;
      const bell = Math.exp(-distFromCenter * distFromCenter);
      const wave =
        Math.sin(t * 10 + this.elapsed * 0.8 + phaseOffset) * 10 +
        Math.cos(t * 5 - this.elapsed * 0.5 + phaseOffset) * 6;
      const y = baseY - bell * amplitude * 1.6 + wave * 0.6;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }
}

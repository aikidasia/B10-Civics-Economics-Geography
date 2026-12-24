interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

export class AmbientCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private bgImg: HTMLImageElement | null = null;
  private bgLoaded = false;
  private readonly motes: Mote[] = [];
  private readonly particles: Particle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for ambient canvas');
    }
    this.ctx = context;
    this.loadBackground();
    this.resize();
    this.initMotes();
  }

  private loadBackground(): void {
    const img = new Image();
    img.onload = () => {
      this.bgImg = img;
      this.bgLoaded = true;
    };
    img.src = 'assets/backgrounds/observatory_bg.png';
  }

  private initMotes(): void {
    this.motes.length = 0;
    for (let i = 0; i < 34; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 12,
        r: 1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.25,
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public spawnBurst(x: number, y: number, color: string, count = 18): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 60 + Math.random() * 170;
      const maxLife = 0.45 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: maxLife,
        maxLife,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.time += clamped;

    for (const m of this.motes) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.y < -10) {
        m.y = this.height + 10;
        m.x = Math.random() * this.width;
      }
      if (m.x < -10) m.x = this.width + 10;
      if (m.x > this.width + 10) m.x = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= clamped;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clamped;
      p.y += p.vy * clamped;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  public render(): void {
    const { ctx, width: w, height: h } = this;
    ctx.clearRect(0, 0, w, h);

    // Base obsidian fill
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    // Draw generated observatory backdrop scaled cover
    if (this.bgLoaded && this.bgImg) {
      const iw = this.bgImg.naturalWidth || 2048;
      const ih = this.bgImg.naturalHeight || 1024;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
    }

    // Subtle animated horizontal scan beam
    const scanY = ((this.time * 38) % (h + 160)) - 80;
    const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
    scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    scanGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.045)');
    scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 40, w, 80);

    // Subtle ambient telemetry pulse wave along bottom edge
    ctx.save();
    ctx.beginPath();
    const baseY = h - 22;
    for (let x = 0; x <= w; x += 14) {
      const y =
        baseY +
        Math.sin(x * 0.011 + this.time * 1.6) * 6 +
        Math.sin(x * 0.029 - this.time * 0.9) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Floating telemetry motes
    for (const m of this.motes) {
      ctx.fillStyle = `rgba(56, 189, 248, ${m.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Celebratory particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

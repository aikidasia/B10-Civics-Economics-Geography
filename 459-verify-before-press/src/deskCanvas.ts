interface DeskMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  tint: 'cyan' | 'amber';
}

export class DeskCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bgImage: HTMLImageElement;
  private bgLoaded = false;

  private width = 1280;
  private height = 720;
  private elapsed = 0;
  private scanPulse = 0;
  private lockdownIntensity = 0;
  private redlineMode = false;
  private motes: DeskMote[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for desk canvas');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/newsroom_desk.png';

    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.003 - Math.random() * 0.007,
        r: 1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.24,
        tint: i % 3 === 0 ? 'amber' : 'cyan',
      });
    }

    this.resize();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  triggerRedlineScan(active: boolean): void {
    this.redlineMode = active;
    this.scanPulse = 1.0;
  }

  setLockdownIntensity(value: number): void {
    this.lockdownIntensity = Math.max(0, Math.min(1, value));
  }

  update(dt: number): void {
    this.elapsed += dt;
    if (this.scanPulse > 0) {
      this.scanPulse = Math.max(0, this.scanPulse - dt * 1.45);
    }

    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    }
  }

  render(): void {
    const { ctx, width: w, height: h } = this;
    ctx.clearRect(0, 0, w, h);

    // Base dark slate fill
    ctx.fillStyle = '#08101c';
    ctx.fillRect(0, 0, w, h);

    // Cover-scaled generated newsroom glass desk background
    if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const imgW = this.bgImage.naturalWidth;
      const imgH = this.bgImage.naturalHeight;
      const scale = Math.max(w / imgW, h / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const dx = (w - drawW) * 0.5;
      const dy = (h - drawH) * 0.5;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);

      // Subtle dark glass tint for crisp card legibility
      ctx.fillStyle = 'rgba(7, 13, 24, 0.42)';
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle animated glass light sweep across the desk
    const sweepPos = ((this.elapsed * 0.065) % 1.5) - 0.25;
    const sweepGrad = ctx.createLinearGradient(
      w * (sweepPos - 0.2),
      0,
      w * (sweepPos + 0.2),
      h,
    );
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    sweepGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.045)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated telemetry corner reticles on the glass surface
    ctx.save();
    ctx.strokeStyle = this.redlineMode
      ? 'rgba(244, 63, 94, 0.22)'
      : 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    const pad = 18;
    const arm = 20;
    // Top-left & bottom-right subtle etched desk marks
    ctx.beginPath();
    ctx.moveTo(pad, pad + arm);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + arm, pad);
    ctx.moveTo(w - pad - arm, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.lineTo(w - pad, h - pad - arm);
    ctx.stroke();
    ctx.restore();

    // Floating glass dust / ambient bokeh motes
    for (const m of this.motes) {
      const px = m.x * w;
      const py = m.y * h;
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 1.8 + m.x * 12);
      ctx.fillStyle =
        m.tint === 'amber'
          ? `rgba(245, 158, 11, ${m.alpha * pulse})`
          : `rgba(56, 189, 248, ${m.alpha * pulse})`;
      ctx.beginPath();
      ctx.arc(px, py, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Redline Inspector horizontal laser scan sweep
    if (this.scanPulse > 0.01) {
      const progress = 1 - this.scanPulse;
      const y = progress * h;
      const grad = ctx.createLinearGradient(0, y - 48, 0, y + 18);
      const color = this.redlineMode ? '244, 63, 94' : '56, 189, 248';
      grad.addColorStop(0, `rgba(${color}, 0)`);
      grad.addColorStop(0.75, `rgba(${color}, ${0.22 * this.scanPulse})`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 48, w, 66);

      ctx.strokeStyle = `rgba(${color}, ${0.65 * this.scanPulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Publishing Lockdown red pulse vignette
    if (this.lockdownIntensity > 0.01) {
      const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
      const alpha = 0.32 * this.lockdownIntensity * pulse;
      const rad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.22,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72,
      );
      rad.addColorStop(0, 'rgba(225, 29, 72, 0)');
      rad.addColorStop(1, `rgba(225, 29, 72, ${alpha})`);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

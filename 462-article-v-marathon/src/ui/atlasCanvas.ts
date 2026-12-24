import { ArticleVSimulation } from '../engine/simulation';
import { StateEntity } from '../types';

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

interface FloatingToast {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface TileRect {
  code: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class AtlasCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: ArticleVSimulation;
  private bgImg = new Image();
  private goldSealImg = new Image();
  private archiveSealImg = new Image();
  private bgReady = false;
  private goldSealReady = false;
  private archiveSealReady = false;

  private tileRects: TileRect[] = [];
  private particles: Particle[] = [];
  private toasts: FloatingToast[] = [];
  private time = 0;
  private width = 1280;
  private height = 720;

  onSelectState?: (code: string) => void;

  constructor(canvas: HTMLCanvasElement, sim: ArticleVSimulation) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.sim = sim;

    this.bgImg.onload = () => (this.bgReady = true);
    this.bgImg.src = 'assets/backgrounds/civic_atlas_table.png';

    this.goldSealImg.onload = () => (this.goldSealReady = true);
    this.goldSealImg.src = 'assets/sprites/wax_seal_gold.png';

    this.archiveSealImg.onload = () => (this.archiveSealReady = true);
    this.archiveSealImg.src = 'assets/sprites/wax_seal_archive.png';

    this.bindInput();
    this.resize();
  }

  private bindInput(): void {
    const getPos = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.sim.screen !== 'playing') return;
      const pos = getPos(e);
      const hit = this.hitTest(pos.x, pos.y);
      this.sim.hoveredStateCode = hit ? hit.code : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.sim.screen !== 'playing') return;
      const pos = getPos(e);
      const hit = this.hitTest(pos.x, pos.y);
      if (hit) {
        this.sim.selectedStateCode = hit.code;
        this.onSelectState?.(hit.code);
      }
    });
  }

  private hitTest(x: number, y: number): TileRect | null {
    for (const r of this.tileRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnRatifyBurst(stateCode: string): void {
    const rect = this.tileRects.find((r) => r.code === stateCode);
    if (!rect) return;
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
      const speed = 45 + Math.random() * 85;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0.7 + Math.random() * 0.4,
        maxLife: 1.1,
        size: 2.5 + Math.random() * 3,
        color: i % 2 === 0 ? '#f7dc94' : '#4be3a2',
      });
    }
    if (this.toasts.length >= 4) {
      this.toasts.shift();
    }
    this.toasts.push({
      x: cx,
      y: cy - 8,
      text: `${stateCode} RATIFIED!`,
      color: '#f7dc94',
      life: 1.15,
      maxLife: 1.15,
    });
  }

  spawnStateToast(stateCode: string, text: string, color = '#7be6f0'): void {
    const rect = this.tileRects.find((r) => r.code === stateCode);
    if (!rect) return;
    this.toasts.push({
      x: rect.x + rect.w * 0.5,
      y: rect.y + 4,
      text,
      color,
      life: 1.1,
      maxLife: 1.1,
    });
  }

  render(dt: number): void {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Background image (cover fit)
    ctx.fillStyle = '#0f1b2d';
    ctx.fillRect(0, 0, w, h);
    if (this.bgReady) {
      const imgRatio = this.bgImg.width / this.bgImg.height;
      const viewRatio = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        dh = w / imgRatio;
        dy = (h - dh) * 0.5;
      } else {
        dw = h * imgRatio;
        dx = (w - dw) * 0.5;
      }
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    }

    // 2. Compute safe cartogram bounds (clear of top HUD, bottom HUD, and right parchment scroll on desktop)
    const isCompact = w <= 960 || h <= 500;
    const padLeft = isCompact ? 14 : 26;
    const padRight = isCompact ? 14 : 312;
    const padTop = isCompact ? 66 : 92;
    const padBottom = isCompact ? 98 : 114;

    const availW = Math.max(240, w - padLeft - padRight);
    const availH = Math.max(160, h - padTop - padBottom);

    const cols = 11;
    const rows = 8;
    const gap = Math.max(4, Math.min(8, Math.floor(availW / 115)));
    const tileSize = Math.floor(
      Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows),
    );
    const mapW = cols * tileSize + (cols - 1) * gap;
    const mapH = rows * tileSize + (rows - 1) * gap;
    const originX = Math.floor(padLeft + (availW - mapW) * 0.5);
    const originY = Math.floor(padTop + (availH - mapH) * 0.5);

    // Subtle map plate header
    ctx.save();
    ctx.font = `700 ${Math.max(11, Math.min(14, tileSize * 0.24))}px SpaceMono, monospace`;
    ctx.fillStyle = 'rgba(230, 194, 110, 0.45)';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.sim.phase === 'congress'
        ? 'CONGRESSIONAL DELEGATIONS · 50-STATE CIVIC ATLAS'
        : 'ARTICLE V RATIFICATION ATLAS · 38 OF 50 REQUIRED',
      originX + mapW * 0.5,
      originY - 10,
    );
    ctx.restore();

    // 3. Draw all 50 state tiles
    this.tileRects = [];
    for (const st of this.sim.states) {
      const x = originX + st.col * (tileSize + gap);
      const y = originY + st.row * (tileSize + gap);
      this.tileRects.push({ code: st.code, x, y, w: tileSize, h: tileSize });
      this.drawStateTile(ctx, st, x, y, tileSize);
    }

    // 4. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Floating Toasts
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.toasts.splice(i, 1);
        continue;
      }
      t.y -= 24 * dt;
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 12px SpaceMono, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 18, 30, 0.85)';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // 6. Parchment Scroll Seal Stamp Banner (Congress Pass / Victory / Archive)
    if (this.sim.sealBanner) {
      this.drawSealStamp(ctx, w, h);
    }
  }

  private drawStateTile(
    ctx: CanvasRenderingContext2D,
    st: StateEntity,
    x: number,
    y: number,
    size: number,
  ): void {
    const isSelected = this.sim.selectedStateCode === st.code;
    const isHovered = this.sim.hoveredStateCode === st.code;
    const threatened = this.sim.isStateThreatened(st);

    // 3D flip scaleX during ratification flip
    let scaleX = 1;
    let scaleY = 1;
    if (st.status === 'ratified' && st.flipAnim < 1) {
      scaleX = Math.max(0.08, Math.abs(Math.cos(st.flipAnim * Math.PI)));
      scaleY = 1 + Math.sin(st.flipAnim * Math.PI) * 0.12;
    } else if (st.pulseTimer > 0) {
      const bump = Math.sin((st.pulseTimer / 0.7) * Math.PI) * 0.08;
      scaleX = 1 + bump;
      scaleY = 1 + bump;
    }

    const cx = x + size * 0.5;
    const cy = y + size * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-size * 0.5, -size * 0.5);

    const r = Math.max(5, size * 0.14);

    // Status palette
    let fill = '#2b4363';
    let stroke = 'rgba(180, 200, 225, 0.32)';
    if (st.status === 'opposed') {
      fill = '#662b35';
      stroke = 'rgba(225, 118, 128, 0.45)';
    } else if (st.status === 'uncommitted') {
      fill = '#2a4263';
      stroke = 'rgba(166, 196, 228, 0.36)';
    } else if (st.status === 'leaning') {
      fill = '#216e7a';
      stroke = 'rgba(104, 214, 224, 0.65)';
    } else if (st.status === 'ratified') {
      fill = '#1a7a58';
      stroke = '#f2cc72';
    }

    // Celebratory glow on ratified tiles
    if (st.status === 'ratified') {
      const shimmer = 0.25 + 0.15 * Math.sin(this.time * 3 + st.col * 0.7);
      ctx.shadowColor = st.glowTimer > 0 ? '#f7dc94' : `rgba(242, 204, 114, ${shimmer})`;
      ctx.shadowBlur = st.glowTimer > 0 ? 18 : 8;
    }

    this.roundRect(ctx, 0, 0, size, size, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Ratifying progress fill overlay in Phase 2
    if (this.sim.phase === 'ratification' && st.status !== 'ratified' && st.ratifyProgress > 0.02) {
      ctx.save();
      this.roundRect(ctx, 0, 0, size, size, r);
      ctx.clip();
      const fillH = size * st.ratifyProgress;
      ctx.fillStyle = 'rgba(52, 199, 138, 0.35)';
      ctx.fillRect(0, size - fillH, size, fillH);
      ctx.restore();
    }

    // Tile border
    this.roundRect(ctx, 0, 0, size, size, r);
    ctx.lineWidth = isSelected ? 2.6 : st.status === 'ratified' ? 2 : 1.2;
    ctx.strokeStyle = isSelected
      ? '#fff0bd'
      : isHovered
        ? '#e6c26e'
        : threatened
          ? `rgba(255, 118, 92, ${0.55 + 0.4 * Math.sin(this.time * 7)})`
          : stroke;
    ctx.stroke();

    // State 2-letter code
    const codeFontSize = Math.max(11, Math.floor(size * 0.31));
    ctx.font = `700 ${codeFontSize}px SpaceMono, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = st.status === 'ratified' ? '#fff7dd' : '#eef3fa';
    ctx.fillText(st.code, size * 0.5, size * 0.42);

    // Bottom readout inside tile: House seats (Phase 1) or Support % / ★ (Phase 2)
    if (size >= 38) {
      const subFontSize = Math.max(8.5, Math.floor(size * 0.19));
      ctx.font = `700 ${subFontSize}px SpaceMono, monospace`;
      ctx.fillStyle = st.status === 'ratified' ? '#f7dc94' : 'rgba(220, 232, 245, 0.8)';
      const subText =
        st.status === 'ratified'
          ? '★ YES'
          : this.sim.phase === 'congress'
            ? `${st.houseSeats}H·${Math.round(st.support)}%`
            : `${Math.round(st.support)}%`;
      ctx.fillText(subText, size * 0.5, size * 0.74);
    }

    // Tiny top-left pip for Urban (cyan) vs Rural (amber)
    if (size >= 34) {
      ctx.fillStyle = st.urbanRural === 'urban' ? '#7de0f0' : '#eab664';
      ctx.beginPath();
      ctx.arc(6, 6, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Top-right pip for Large state (diamond/bright dot)
      if (st.sizeBloc === 'large') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fillRect(size - 8.5, 4, 4.2, 4.2);
      }
    }

    ctx.restore();
  }

  private drawSealStamp(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const b = this.sim.sealBanner;
    if (!b) return;
    const t = b.elapsed;
    const slam = Math.min(1, t / 0.24);
    const fadeOut = t > b.duration - 0.45 ? Math.max(0, (b.duration - t) / 0.45) : 1;

    ctx.save();
    ctx.globalAlpha = fadeOut;

    const cx = w * 0.5;
    const cy = h * 0.47;

    // Parchment ribbon behind seal
    const ribbonW = Math.min(540, w - 32);
    const ribbonH = 92;
    ctx.fillStyle = b.kind === 'archive' ? 'rgba(42, 16, 20, 0.94)' : 'rgba(244, 234, 213, 0.96)';
    ctx.strokeStyle = b.kind === 'archive' ? '#d96b66' : '#c49a45';
    ctx.lineWidth = 3;
    this.roundRect(ctx, cx - ribbonW * 0.5, cy - ribbonH * 0.5 + 32, ribbonW, ribbonH, 12);
    ctx.fill();
    ctx.stroke();

    // Wax seal slamming down
    const sealScale = 2.4 - 1.4 * Math.pow(slam, 0.45);
    const sealSize = 112 * sealScale;
    const img = b.kind === 'archive' ? this.archiveSealImg : this.goldSealImg;
    const ready = b.kind === 'archive' ? this.archiveSealReady : this.goldSealReady;
    if (ready) {
      ctx.drawImage(img, cx - sealSize * 0.5, cy - 58 - sealSize * 0.5, sealSize, sealSize);
    }

    // Banner text
    ctx.textAlign = 'center';
    ctx.fillStyle = b.kind === 'archive' ? '#ffd9d6' : '#1f160c';
    ctx.font = '700 20px Spectral, Georgia, serif';
    ctx.fillText(b.title, cx, cy + 26);

    ctx.fillStyle = b.kind === 'archive' ? '#f0b6b0' : '#5a462c';
    ctx.font = '700 12px SpaceMono, monospace';
    ctx.fillText(b.subtitle, cx, cy + 52);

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
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

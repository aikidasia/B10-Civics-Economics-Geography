import { TRUSS_MEMBERS, TRUSS_NODES } from './data';
import type { InquiryStage, ScreenState, StrutData } from './types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface BridgeRenderContext {
  screen: ScreenState;
  stage: InquiryStage;
  struts: StrutData[];
  selectedStrutId: string;
  showHeatmap: boolean;
  showVectors: boolean;
  truckProgress: number; // -0.25 .. 1.25 when active, -1 when idle
  truckLoadMultiplier: number;
  retrofitProgress: number; // 0 .. 1
  errorShake: number; // 0 .. 1
  time: number;
}

export class BridgeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private truckImg: HTMLImageElement;
  private bgLoaded = false;
  private truckLoaded = false;
  private width = 800;
  private height = 500;
  private dpr = 1;
  private sparks: Spark[] = [];

  // Cached screen coordinates of nodes for hit-testing
  private nodeScreenPos = new Map<string, { x: number; y: number }>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/river_blueprint_bg.png';

    this.truckImg = new Image();
    this.truckImg.onload = () => {
      this.truckLoaded = true;
    };
    this.truckImg.src = 'assets/sprites/freight_truck.png';
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(220, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  spawnSparks(strutId: string, color: string, count = 16): void {
    const strut = TRUSS_MEMBERS.find((m) => m.strutId === strutId);
    if (!strut) return;
    const p1 = this.nodeScreenPos.get(strut.from);
    const p2 = this.nodeScreenPos.get(strut.to);
    if (!p1 || !p2) return;
    const mx = (p1.x + p2.x) * 0.5;
    const my = (p1.y + p2.y) * 0.5;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.sparks.push({
        x: mx + (Math.random() - 0.5) * 30,
        y: my + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        color,
      });
    }
  }

  updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
    }
  }

  /** Hit-test click/tap in canvas CSS coordinates to select one of S1..S4 */
  hitTestStrut(clientX: number, clientY: number, struts: StrutData[]): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let bestId: string | null = null;
    let bestDist = 34;

    for (const s of struts) {
      const p1 = this.nodeScreenPos.get(s.fromNode);
      const p2 = this.nodeScreenPos.get(s.toNode);
      if (!p1 || !p2) continue;
      const dist = pointToSegmentDist(x, y, p1.x, p1.y, p2.x, p2.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = s.id;
      }
    }
    return bestId;
  }

  getSelectedStrutAnchor(selectedStrutId: string, struts: StrutData[]): { x: number; y: number } {
    const s = struts.find((st) => st.id === selectedStrutId);
    if (!s) return { x: this.width * 0.5, y: this.height * 0.5 };
    const p1 = this.nodeScreenPos.get(s.fromNode);
    const p2 = this.nodeScreenPos.get(s.toNode);
    if (!p1 || !p2) return { x: this.width * 0.5, y: this.height * 0.5 };
    return { x: (p1.x + p2.x) * 0.5, y: (p1.y + p2.y) * 0.5 };
  }

  render(rc: BridgeRenderContext): void {
    const { ctx, width: w, height: h } = this;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle camera shake on structural error
    if (rc.errorShake > 0.01) {
      const mag = rc.errorShake * 7;
      ctx.translate(
        Math.sin(rc.time * 55) * mag,
        Math.cos(rc.time * 47) * mag * 0.6
      );
    }

    // 1. Background image (cover fit)
    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, w, h);
    if (this.bgLoaded) {
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const canvasAspect = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (canvasAspect > imgAspect) {
        dh = w / imgAspect;
        dy = (h - dh) * 0.55;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) * 0.5;
      }
      ctx.globalAlpha = 0.88;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // 2. Crisp technical blueprint grid overlay
    this.drawBlueprintGrid(ctx, w, h);

    // 3. Subtle animated river shimmer near bottom
    this.drawRiverShimmer(ctx, w, h, rc.time);

    // Compute bridge geometry anchored to river abutments
    const spanLeft = w * 0.12;
    const spanRight = w * 0.88;
    const spanW = spanRight - spanLeft;
    const deckY = h * 0.59;
    const trussH = Math.min(h * 0.29, spanW * 0.22);

    // Compute live freight deflection curve when a truck is crossing
    const truckOnBridge = rc.truckProgress >= -0.05 && rc.truckProgress <= 1.05;
    const truckNx = Math.max(0, Math.min(1, rc.truckProgress));
    const maxDeflect =
      truckOnBridge && rc.retrofitProgress < 0.8
        ? 11 * rc.truckLoadMultiplier * (1 - rc.retrofitProgress * 0.7)
        : truckOnBridge
          ? 2.5
          : 0;

    this.nodeScreenPos.clear();
    for (const node of TRUSS_NODES) {
      const x = spanLeft + node.nx * spanW;
      // Elastic parabolic deflection greatest under truck
      let dy = 0;
      if (!node.isSupport && maxDeflect > 0) {
        const proximity = Math.exp(-Math.pow((node.nx - truckNx) / 0.28, 2));
        const spanFactor = Math.sin(node.nx * Math.PI);
        dy = maxDeflect * proximity * spanFactor;
      }
      const y = deckY + node.ny * trussH + dy;
      this.nodeScreenPos.set(node.id, { x, y });
    }

    // 4. Concrete piers & bridge deck roadway
    this.drawPiersAndDeck(ctx, spanLeft, spanRight, deckY, h, rc.retrofitProgress);

    // 5. Truss members (with heatmap glow & retrofit steel sheen)
    const strutMap = new Map(rc.struts.map((s) => [s.id, s]));
    for (const member of TRUSS_MEMBERS) {
      const p1 = this.nodeScreenPos.get(member.from);
      const p2 = this.nodeScreenPos.get(member.to);
      if (!p1 || !p2) continue;

      const strut = member.strutId ? strutMap.get(member.strutId) : undefined;
      const isSelected = strut?.id === rc.selectedStrutId && rc.screen === 'playing';

      this.drawTrussMember(ctx, p1, p2, member.kind, strut, isSelected, rc, truckOnBridge, truckNx);
    }

    // 6. Gusset plates & pinned joints
    for (const node of TRUSS_NODES) {
      const p = this.nodeScreenPos.get(node.id);
      if (!p) continue;
      ctx.save();
      ctx.fillStyle = node.isSupport ? '#94a3b8' : '#1e293b';
      ctx.strokeStyle = rc.retrofitProgress > 0.6 ? '#34d399' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, node.isSupport ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Small joint ID label
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.font = '600 10px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(node.id, p.x, node.ny < 0 ? p.y - 11 : p.y + 18);
      ctx.restore();
    }

    // 7. Freight Truck Sprite crossing deck
    if (rc.truckProgress >= -0.22 && rc.truckProgress <= 1.22) {
      this.drawFreightTruck(ctx, spanLeft, spanW, deckY, rc.truckProgress, maxDeflect, rc.time);
    }

    // 8. Force Vector & Strut Badges overlay
    if (rc.showVectors && rc.screen !== 'title') {
      for (const s of rc.struts) {
        this.drawStrutOverlay(ctx, s, s.id === rc.selectedStrutId, rc);
      }
    }

    // 9. Sparks (retrofit welding or crack warning)
    for (const sp of this.sparks) {
      const alpha = 1 - sp.life / sp.maxLife;
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRiverShimmer(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    ctx.save();
    const waterTop = h * 0.78;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const y = waterTop + i * ((h - waterTop) / 9);
      const offset = Math.sin(time * 0.9 + i * 1.4) * 28;
      const segW = 70 + (i % 3) * 45;
      const x = ((i * 173 + time * 14) % (w + segW)) - segW + offset;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + segW, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPiersAndDeck(
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    deckY: number,
    h: number,
    retrofitProgress: number
  ): void {
    ctx.save();
    // Approach road extensions
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, deckY, left + 4, 11);
    ctx.fillRect(right - 4, deckY, ctx.canvas.width, 11);

    // Main steel deck girder
    ctx.fillStyle = retrofitProgress > 0.5 ? '#1e3a5f' : '#263349';
    ctx.fillRect(left, deckY, right - left, 10);
    ctx.strokeStyle = retrofitProgress > 0.5 ? '#34d399' : '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, deckY, right - left, 10);

    // Concrete bearing piers under B0 and B5
    const drawPier = (px: number) => {
      ctx.fillStyle = '#141e30';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - 16, deckY + 10);
      ctx.lineTo(px + 16, deckY + 10);
      ctx.lineTo(px + 24, h);
      ctx.lineTo(px - 24, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawPier(left);
    drawPier(right);
    ctx.restore();
  }

  private drawTrussMember(
    ctx: CanvasRenderingContext2D,
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    kind: string,
    strut: StrutData | undefined,
    isSelected: boolean,
    rc: BridgeRenderContext,
    truckOnBridge: boolean,
    truckNx: number
  ): void {
    ctx.save();

    let strokeColor = '#475569';
    let glowColor = '';
    let lineW = kind === 'bottom-chord' || kind === 'top-chord' ? 6 : 4;

    if (strut) {
      lineW = isSelected ? 9 : 7;

      // Determine heatmap / tension-compression color
      if (strut.retrofitted || rc.retrofitProgress > 0.65) {
        strokeColor = '#34d399';
        glowColor = 'rgba(52, 211, 153, 0.55)';
      } else if (rc.showHeatmap) {
        // Compute live stress ratio
        const strutMidNx =
          ((TRUSS_NODES.find((n) => n.id === strut.fromNode)?.nx ?? 0.5) +
            (TRUSS_NODES.find((n) => n.id === strut.toNode)?.nx ?? 0.5)) *
          0.5;
        const truckBoost = truckOnBridge
          ? Math.exp(-Math.pow((strutMidNx - truckNx) / 0.25, 2)) * 0.35 * rc.truckLoadMultiplier
          : 0;

        if (strut.isCritical) {
          const pulse = 0.65 + 0.35 * Math.sin(rc.time * (truckOnBridge ? 9 : 4));
          strokeColor = truckBoost > 0.15 ? '#ff2a55' : '#f43f5e';
          glowColor = `rgba(244, 63, 94, ${0.45 + pulse * 0.45})`;
        } else if (strut.axialType === 'tension') {
          strokeColor = '#38bdf8';
          glowColor = 'rgba(56, 189, 248, 0.45)';
        } else {
          strokeColor = '#fbbf24';
          glowColor = 'rgba(251, 191, 36, 0.4)';
        }
      } else {
        strokeColor = strut.vectorSolved
          ? strut.axialType === 'compression'
            ? '#fb7185'
            : '#38bdf8'
          : '#94a3b8';
      }

      if (isSelected) {
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 18;
      } else if (glowColor) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;
      }
    } else if (rc.retrofitProgress > 0.65) {
      strokeColor = '#38bdf8';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.3)';
      ctx.shadowBlur = 6;
    }

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Inner steel flange highlight
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Selection halo ring around midpoint
    if (strut && isSelected) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const r = 18 + Math.sin(rc.time * 5) * 2.5;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crack hazard icon on critical un-retrofitted struts during Stage 2+ or when scanned
    if (
      strut &&
      strut.isCritical &&
      !strut.retrofitted &&
      rc.retrofitProgress < 0.5 &&
      (rc.showHeatmap || strut.scanned || strut.verified)
    ) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 6, my - 7);
      ctx.lineTo(mx + 2, my - 1);
      ctx.lineTo(mx - 3, my + 2);
      ctx.lineTo(mx + 5, my + 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawStrutOverlay(
    ctx: CanvasRenderingContext2D,
    strut: StrutData,
    isSelected: boolean,
    rc: BridgeRenderContext
  ): void {
    const p1 = this.nodeScreenPos.get(strut.fromNode);
    const p2 = this.nodeScreenPos.get(strut.toNode);
    if (!p1 || !p2) return;

    const mx = (p1.x + p2.x) * 0.5;
    const my = (p1.y + p2.y) * 0.5;
    const labelOffsetY = strut.id === 'S1' || strut.id === 'S4' ? -24 : 24;

    ctx.save();
    // Badge pill
    const badgeText = strut.retrofitted
      ? `${strut.code} ✓ SF 2.45`
      : rc.stage === 1
        ? `${strut.code} · ${strut.loadKN}kN · ${strut.angleDeg}°`
        : strut.scanned || strut.verified
          ? `${strut.code} · SF ${strut.trueSafetyFactor.toFixed(2)}`
          : `${strut.code} · ${strut.axialType === 'compression' ? 'COMP' : 'TENS'}`;

    ctx.font = '700 11px "Space Mono", monospace';
    const textW = ctx.measureText(badgeText).width;
    const bw = textW + 14;
    const bh = 22;
    const bx = mx - bw * 0.5;
    const by = my + labelOffsetY - bh * 0.5;

    ctx.fillStyle = isSelected ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 17, 31, 0.88)';
    ctx.strokeStyle = strut.retrofitted
      ? '#34d399'
      : isSelected
        ? '#fbbf24'
        : strut.vectorSolved && rc.stage === 1
          ? '#38bdf8'
          : 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = isSelected ? 2 : 1.2;

    roundRect(ctx, bx, by, bw, bh, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = strut.retrofitted
      ? '#6ee7b7'
      : isSelected
        ? '#fde68a'
        : '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, mx, by + bh * 0.5 + 0.5);

    // If Stage 1 and vector solved, draw small glowing Fx/Fy check arrows
    if (strut.vectorSolved && !strut.retrofitted) {
      const arrowLen = 22;
      const color = strut.axialType === 'compression' ? '#fb7185' : '#38bdf8';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + arrowLen, my);
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, my - arrowLen * 0.85);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawFreightTruck(
    ctx: CanvasRenderingContext2D,
    spanLeft: number,
    spanW: number,
    deckY: number,
    progress: number,
    maxDeflect: number,
    time: number
  ): void {
    const truckX = spanLeft + progress * spanW;
    const truckW = Math.min(138, Math.max(88, spanW * 0.19));
    const truckH = truckW * 0.5;
    const spanFactor =
      progress >= 0 && progress <= 1 ? Math.sin(progress * Math.PI) : 0;
    const bounce = Math.sin(time * 24) * 1.1;
    const wheelY = deckY + maxDeflect * spanFactor + bounce;

    ctx.save();
    if (this.truckLoaded) {
      // Freight truck wheels sit near bottom of sprite (y0=217..252 of 256)
      ctx.drawImage(this.truckImg, truckX - truckW * 0.5, wheelY - truckH + 3, truckW, truckH);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(truckX - 45, wheelY - 26, 90, 22);
    }

    // Subtle headlight cone
    const grad = ctx.createLinearGradient(truckX + truckW * 0.45, wheelY - 12, truckX + truckW * 0.9, wheelY - 8);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(truckX + truckW * 0.45, wheelY - 16);
    ctx.lineTo(truckX + truckW * 0.95, wheelY - 24);
    ctx.lineTo(truckX + truckW * 0.95, wheelY - 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

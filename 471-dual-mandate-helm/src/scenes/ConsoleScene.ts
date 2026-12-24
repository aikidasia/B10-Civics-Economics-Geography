import Phaser from 'phaser';
import { EconomySnapshot } from '../types';

interface FlowParticle {
  t: number; // 0..1 along conduit
  speed: number;
  size: number;
  offsetY: number;
}

interface BayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class ConsoleScene extends Phaser.Scene {
  private bgSprite?: Phaser.GameObjects.Image;
  private emblemSprite?: Phaser.GameObjects.Image;
  private gfx?: Phaser.GameObjects.Graphics;
  private spotlightGfx?: Phaser.GameObjects.Graphics;

  // Dynamic text labels managed in canvas for crisp gauge & chart telemetry
  private labelPool: Map<string, Phaser.GameObjects.Text> = new Map();

  private snapshot: EconomySnapshot | null = null;
  private onTickCallback: ((dtSeconds: number) => void) | null = null;

  // Smooth spring-damped visual state
  private dispInflation = 3.5;
  private dispUnemployment = 4.1;
  private dispForecastInfl = 3.5;
  private dispForecastUnemp = 4.1;
  private dispReserve = 10;
  private spotlightAlpha = 0;
  private elapsed = 0;

  private particles: FlowParticle[] = [];
  private bayRect: BayRect = { x: 24, y: 64, w: 1232, h: 480 };

  constructor() {
    super({ key: 'ConsoleScene' });
  }

  public bindCallbacks(
    getSnapshot: () => EconomySnapshot,
    onTick: (dtSeconds: number) => void
  ): void {
    this.snapshot = getSnapshot();
    this.onTickCallback = onTick;
  }

  public syncSnapshot(snap: EconomySnapshot): void {
    this.snapshot = snap;
  }

  public preload(): void {
    if (!this.textures.exists('console_bg')) {
      this.load.image('console_bg', 'assets/backgrounds/console_bg.png');
    }
    if (!this.textures.exists('bank_emblem')) {
      this.load.image('bank_emblem', 'assets/sprites/bank_emblem.png');
    }
  }

  public create(): void {
    // Reset per-run collections on scene create/restart
    this.labelPool.clear();
    this.particles = [];
    for (let i = 0; i < 26; i++) {
      this.particles.push({
        t: i / 26,
        speed: 0.22 + (i % 5) * 0.035,
        size: 2.5 + (i % 3) * 1.1,
        offsetY: ((i % 5) - 2) * 2.4,
      });
    }

    this.bgSprite = this.add.image(0, 0, 'console_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.gfx = this.add.graphics().setDepth(10);
    this.emblemSprite = this.add.image(0, 0, 'bank_emblem').setOrigin(0.5, 0.5).setDepth(15);
    this.spotlightGfx = this.add.graphics().setDepth(40);

    // Pre-create reusable canvas labels
    const mono = (size: number, color = '#f3efe4', bold = true): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: '"SpaceMono", monospace',
      fontSize: `${size}px`,
      fontStyle: bold ? 'bold' : 'normal',
      color,
    });
    const serif = (size: number, color = '#e6d6b0', bold = true): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: '"Spectral", Georgia, serif',
      fontSize: `${size}px`,
      fontStyle: bold ? 'bold' : 'normal',
      color,
    });

    const defs: [string, string, Phaser.Types.GameObjects.Text.TextStyle][] = [
      ['infl_title', 'INFLATION (CPI)', serif(13, '#d9c391')],
      ['infl_val', '3.5%', mono(24, '#f3efe4')],
      ['infl_sub', 'TARGET 2.0%', mono(10, '#78c99d')],
      ['unemp_title', 'UNEMPLOYMENT', serif(13, '#d9c391')],
      ['unemp_val', '4.1%', mono(24, '#f3efe4')],
      ['unemp_sub', 'NATURAL 4.5%', mono(10, '#78c99d')],
      ['flow_title', 'OPEN-MARKET BOND FLOW & POLICY LAG PIPELINE', serif(12, '#d9c391')],
      ['node_cb', 'CENTRAL BANK', mono(10, '#e6d6b0')],
      ['node_bank', 'BANKS', mono(10, '#e6d6b0')],
      ['node_mkt', 'MARKETS', mono(10, '#e6d6b0')],
      ['bank_rr', 'RR 10%', mono(10, '#c8a45c')],
      ['flow_mode', 'NEUTRAL', mono(10, '#c7d0dc')],
      ['lag_lbl', 'LAG QUEUE:', mono(10, '#9aa7b8')],
      ['lag_0', 'Q+1', mono(10, '#f3efe4')],
      ['lag_1', 'Q+2', mono(10, '#f3efe4')],
      ['lag_2', 'Q+3', mono(10, '#f3efe4')],
      ['lag_3', 'Q+4', mono(10, '#f3efe4')],
      ['chart_title', 'QUARTERLY HISTORY & 4Q PROJECTION', serif(12, '#d9c391')],
      ['chart_leg_i', '— CPI', mono(10, '#f07167')],
      ['chart_leg_u', '— UNEMP', mono(10, '#7ec4cf')],
      ['chart_leg_r', '— RATE', mono(10, '#e0b865')],
      ['chart_y_hi', '10%', mono(9, '#8c99ab', false)],
      ['chart_y_mid', '5%', mono(9, '#8c99ab', false)],
      ['chart_y_tgt', '2%', mono(9, '#6cc796', true)],
      ['chart_y_lo', '0%', mono(9, '#8c99ab', false)],
    ];

    for (const [key, text, style] of defs) {
      const obj = this.add.text(0, 0, text, style).setOrigin(0.5, 0.5).setDepth(20);
      this.labelPool.set(key, obj);
    }

    this.handleResize(this.scale.gameSize);
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private handleResize = (gameSize: Phaser.Structs.Size): void => {
    const w = Math.max(320, gameSize.width);
    const h = Math.max(240, gameSize.height);

    if (this.bgSprite) {
      this.bgSprite.setPosition(w / 2, h / 2);
      const scale = Math.max(w / 2048, h / 1024);
      this.bgSprite.setScale(scale);
    }

    // Measure the DOM transparent instrument bay so canvas instruments never overlap HUD bars
    const bayEl = document.getElementById('canvas-window');
    if (bayEl) {
      const r = bayEl.getBoundingClientRect();
      if (r.width > 120 && r.height > 80) {
        this.bayRect = {
          x: r.left,
          y: r.top,
          w: r.width,
          h: r.height,
        };
        return;
      }
    }

    // Fallback safe rect
    const topPad = h < 450 ? 44 : 58;
    const botPad = h < 450 ? 116 : 162;
    this.bayRect = {
      x: 16,
      y: topPad,
      w: w - 32,
      h: Math.max(120, h - topPad - botPad),
    };
  };

  public stepSimulationVisuals(dtSeconds: number): void {
    this.elapsed += dtSeconds;

    if (this.onTickCallback) {
      this.onTickCallback(dtSeconds);
    }

    const snap = this.snapshot;
    if (!snap) return;

    // Smooth needle damping
    const lerpRate = Math.min(1, dtSeconds * 6.5);
    const titleBreath = snap.screen === 'title' ? Math.sin(this.elapsed * 1.1) * 0.35 : 0;
    const targetInfl = snap.inflation + titleBreath;
    const targetUnemp = snap.unemployment - titleBreath * 0.45;
    const forecastPt = snap.projections[2] ?? snap.projections[0];
    const targetFInfl = forecastPt ? forecastPt.inflation : targetInfl;
    const targetFUnemp = forecastPt ? forecastPt.unemployment : targetUnemp;

    this.dispInflation += (targetInfl - this.dispInflation) * lerpRate;
    this.dispUnemployment += (targetUnemp - this.dispUnemployment) * lerpRate;
    this.dispForecastInfl += (targetFInfl - this.dispForecastInfl) * lerpRate;
    this.dispForecastUnemp += (targetFUnemp - this.dispForecastUnemp) * lerpRate;
    this.dispReserve += (snap.reserveRatio - this.dispReserve) * lerpRate;

    // Spotlight alpha for hearings & emergency votes
    const wantSpot = snap.screen === 'hearing' || snap.screen === 'vote' ? 1 : 0;
    this.spotlightAlpha += (wantSpot - this.spotlightAlpha) * Math.min(1, dtSeconds * 5);

    // Advance bond-flow particles
    const dir = snap.bondOps === 'QE' ? 1 : snap.bondOps === 'QT' ? -1 : 0.32;
    const speedMult = snap.bondOps === 'NEUTRAL' ? 0.5 : 1.35;
    for (const p of this.particles) {
      p.t += dir * p.speed * speedMult * dtSeconds;
      if (p.t > 1) p.t -= 1;
      if (p.t < 0) p.t += 1;
    }

    this.renderConsole(snap);
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = Math.min(0.1, delta / 1000);
    // Keep bayRect synced if CSS layout shifted
    const bayEl = document.getElementById('canvas-window');
    if (bayEl) {
      const r = bayEl.getBoundingClientRect();
      if (r.width > 120 && r.height > 80) {
        this.bayRect.x = r.left;
        this.bayRect.y = r.top;
        this.bayRect.w = r.width;
        this.bayRect.h = r.height;
      }
    }
    this.stepSimulationVisuals(dtSeconds);
  }

  private renderConsole(snap: EconomySnapshot): void {
    const g = this.gfx;
    const sg = this.spotlightGfx;
    if (!g || !sg) return;

    g.clear();
    sg.clear();

    const { x, y, w, h } = this.bayRect;
    const compact = h < 235 || w < 760;
    const padX = compact ? 10 : 20;
    const padY = compact ? 6 : 12;

    const innerX = x + padX;
    const innerY = y + padY;
    const innerW = Math.max(260, w - padX * 2);
    const innerH = Math.max(130, h - padY * 2);

    // Layout: Left Gauge (26%), Center Stack (48%), Right Gauge (26%)
    const gaugeColW = Math.min(innerW * 0.27, innerH * 0.96, 310);
    const centerW = Math.max(200, innerW - gaugeColW * 2 - (compact ? 14 : 28));
    const leftCenterX = innerX + gaugeColW * 0.5;
    const rightCenterX = innerX + innerW - gaugeColW * 0.5;
    const gaugeCenterY = innerY + innerH * 0.5;
    const gaugeR = Math.max(46, Math.min(gaugeColW * 0.45, innerH * 0.44, 128));

    // Draw Left Gauge: Inflation (-2% to 10%)
    this.drawDualMandateGauge(
      g,
      leftCenterX,
      gaugeCenterY,
      gaugeR,
      this.dispInflation,
      this.dispForecastInfl,
      -2,
      10,
      [
        { from: -2, to: 1.0, color: 0x4ea8de },   // Deflation risk
        { from: 1.0, to: 1.5, color: 0xe9b44c },  // Low amber
        { from: 1.5, to: 2.5, color: 0x3fb97c },  // 2% Target green
        { from: 2.5, to: 4.0, color: 0xe9b44c },  // Warm amber
        { from: 4.0, to: 10.0, color: 0xd9534f }, // Overheating red
      ],
      2.0,
      'infl',
      compact
    );

    // Draw Right Gauge: Unemployment (2% to 12%)
    this.drawDualMandateGauge(
      g,
      rightCenterX,
      gaugeCenterY,
      gaugeR,
      this.dispUnemployment,
      this.dispForecastUnemp,
      2,
      12,
      [
        { from: 2.0, to: 3.5, color: 0xe9b44c },  // Overheated tight labor
        { from: 3.5, to: 5.5, color: 0x3fb97c },  // Natural rate green
        { from: 5.5, to: 7.2, color: 0xe9b44c },  // Rising slack
        { from: 7.2, to: 12.0, color: 0xd9534f }, // Recession red
      ],
      4.5,
      'unemp',
      compact
    );

    // Center Stack: Top = Bond Flow + Lag Queue (46%), Bottom = History & Projection Chart (54%)
    const centerX = innerX + gaugeColW + (compact ? 7 : 14);
    const gapY = compact ? 6 : 12;
    const flowH = Math.max(66, Math.floor((innerH - gapY) * 0.46));
    const chartH = Math.max(70, innerH - flowH - gapY);

    this.drawBondFlowPanel(g, centerX, innerY, centerW, flowH, snap, compact);
    this.drawHistoryChart(g, centerX, innerY + flowH + gapY, centerW, chartH, snap, compact);

    // Dramatic Spotlight Overlay during Hearings & Emergency Vote
    if (this.spotlightAlpha > 0.01) {
      const sw = this.scale.width;
      const sh = this.scale.height;
      sg.fillStyle(0x06080c, 0.72 * this.spotlightAlpha);
      sg.fillRect(0, 0, sw, sh);

      // Theatrical overhead spotlight cone
      const sway = Math.sin(this.elapsed * 0.8) * 18;
      sg.fillStyle(0xf6dfa8, 0.075 * this.spotlightAlpha);
      sg.beginPath();
      sg.moveTo(sw * 0.5 - 65, 0);
      sg.lineTo(sw * 0.5 + 65, 0);
      sg.lineTo(sw * 0.5 + 340 + sway, sh);
      sg.lineTo(sw * 0.5 - 340 + sway, sh);
      sg.closePath();
      sg.fillPath();

      sg.fillStyle(0xffe7b3, 0.055 * this.spotlightAlpha);
      sg.beginPath();
      sg.moveTo(sw * 0.5 - 30, 0);
      sg.lineTo(sw * 0.5 + 30, 0);
      sg.lineTo(sw * 0.5 + 210 + sway, sh);
      sg.lineTo(sw * 0.5 - 210 + sway, sh);
      sg.closePath();
      sg.fillPath();
    }
  }

  private drawDualMandateGauge(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    r: number,
    value: number,
    forecastValue: number,
    minVal: number,
    maxVal: number,
    zones: { from: number; to: number; color: number }[],
    targetVal: number,
    prefix: 'infl' | 'unemp',
    compact: boolean
  ): void {
    const startAngle = Phaser.Math.DegToRad(140);
    const endAngle = Phaser.Math.DegToRad(400);
    const span = endAngle - startAngle;
    const valToAngle = (v: number) =>
      startAngle + Phaser.Math.Clamp((v - minVal) / (maxVal - minVal), 0, 1) * span;

    // Outer recessed shadow & brushed brass bezel
    g.fillStyle(0x0a0d12, 0.82);
    g.fillCircle(cx, cy + 3, r + 9);

    g.lineStyle(compact ? 5 : 7, 0x9b7a3c, 1);
    g.strokeCircle(cx, cy, r + 4);
    g.lineStyle(2, 0xe4c57e, 0.85);
    g.strokeCircle(cx, cy, r + 6.5);

    // Dial face (deep Swiss charcoal-slate)
    g.fillStyle(0x131922, 0.96);
    g.fillCircle(cx, cy, r);
    g.lineStyle(1.5, 0x2c3645, 0.9);
    g.strokeCircle(cx, cy, r - 3);

    // Colored mandate zone arcs
    const arcR = r * 0.82;
    const arcW = compact ? 6 : 9;
    for (const z of zones) {
      g.lineStyle(arcW, z.color, 0.85);
      g.beginPath();
      g.arc(cx, cy, arcR, valToAngle(z.from), valToAngle(z.to), false);
      g.strokePath();
    }

    // Target notch marker
    const tgtAng = valToAngle(targetVal);
    g.lineStyle(2.5, 0x78e0a8, 1);
    g.beginPath();
    g.moveTo(cx + Math.cos(tgtAng) * (arcR - arcW), cy + Math.sin(tgtAng) * (arcR - arcW));
    g.lineTo(cx + Math.cos(tgtAng) * (arcR + arcW * 0.9), cy + Math.sin(tgtAng) * (arcR + arcW * 0.9));
    g.strokePath();

    // Precision tick marks
    const tickCount = 12;
    for (let i = 0; i <= tickCount; i++) {
      const ang = startAngle + (i / tickCount) * span;
      const major = i % 2 === 0;
      const rIn = arcR - (major ? 12 : 7);
      const rOut = arcR - 2;
      g.lineStyle(major ? 1.8 : 1, major ? 0xd9c391 : 0x6b7788, 0.9);
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      g.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      g.strokePath();
    }

    // Lag-forecast ghost needle (subtle translucent brass-cyan indicator showing where policy is pushing)
    const fAng = valToAngle(forecastValue);
    g.lineStyle(2, 0x9ad1d4, 0.48);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(fAng) * (r * 0.72), cy + Math.sin(fAng) * (r * 0.72));
    g.strokePath();
    g.fillStyle(0x9ad1d4, 0.7);
    g.fillCircle(cx + Math.cos(fAng) * (r * 0.72), cy + Math.sin(fAng) * (r * 0.72), 3);

    // Primary tactile needle
    const nAng = valToAngle(value);
    const tipX = cx + Math.cos(nAng) * (r * 0.76);
    const tipY = cy + Math.sin(nAng) * (r * 0.76);
    const tailX = cx - Math.cos(nAng) * (r * 0.22);
    const tailY = cy - Math.sin(nAng) * (r * 0.22);

    g.lineStyle(compact ? 3 : 4, 0xf3efe4, 0.96);
    g.beginPath();
    g.moveTo(tailX, tailY);
    g.lineTo(tipX, tipY);
    g.strokePath();

    // Crimson/brass needle tip accent
    const midTipX = cx + Math.cos(nAng) * (r * 0.56);
    const midTipY = cy + Math.sin(nAng) * (r * 0.56);
    g.lineStyle(compact ? 2.5 : 3.2, 0xe05d53, 1);
    g.beginPath();
    g.moveTo(midTipX, midTipY);
    g.lineTo(tipX, tipY);
    g.strokePath();

    // Center brass cap
    g.fillStyle(0xc8a45c, 1);
    g.fillCircle(cx, cy, compact ? 6 : 8);
    g.fillStyle(0x1b222c, 1);
    g.fillCircle(cx, cy, compact ? 2.5 : 3.5);

    // Subtle curved glass specular highlight
    g.lineStyle(2, 0xffffff, 0.11);
    g.beginPath();
    g.arc(cx, cy, r * 0.9, Phaser.Math.DegToRad(210), Phaser.Math.DegToRad(320), false);
    g.strokePath();

    // Digital readout inset plate at bottom of dial
    const plateW = Math.min(r * 1.15, 108);
    const plateH = compact ? 26 : 34;
    const plateY = cy + r * 0.44;
    g.fillStyle(0x0c1016, 0.95);
    g.fillRoundedRect(cx - plateW / 2, plateY - plateH / 2, plateW, plateH, 5);
    g.lineStyle(1.2, 0x8f723c, 0.85);
    g.strokeRoundedRect(cx - plateW / 2, plateY - plateH / 2, plateW, plateH, 5);

    // Update labels
    const titleLbl = this.labelPool.get(`${prefix}_title`);
    const valLbl = this.labelPool.get(`${prefix}_val`);
    const subLbl = this.labelPool.get(`${prefix}_sub`);

    const inGreen =
      prefix === 'infl'
        ? Math.abs(value - 2.0) <= 0.65
        : Math.abs(value - 4.5) <= 0.95;
    const inDanger =
      prefix === 'infl' ? value >= 4.2 || value <= 0.4 : value >= 6.8;

    const valColor = inDanger ? '#f07167' : inGreen ? '#5cd697' : '#f3d179';

    if (titleLbl) {
      titleLbl
        .setFontSize(compact ? 10 : 13)
        .setPosition(cx, cy - r * 0.36)
        .setVisible(true);
    }
    if (valLbl) {
      valLbl
        .setFontSize(compact ? 16 : 22)
        .setColor(valColor)
        .setText(`${value.toFixed(1)}%`)
        .setPosition(cx, plateY)
        .setVisible(true);
    }
    if (subLbl) {
      subLbl
        .setFontSize(compact ? 9 : 10)
        .setPosition(cx, cy + r * 0.78)
        .setVisible(!compact);
    }
  }

  private drawBondFlowPanel(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    snap: EconomySnapshot,
    compact: boolean
  ): void {
    // Panel recessed dark slate + brushed brass trim
    g.fillStyle(0x11161f, 0.9);
    g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1.5, 0x9b7a3c, 0.8);
    g.strokeRoundedRect(x, y, w, h, 8);

    const titleLbl = this.labelPool.get('flow_title');
    if (titleLbl) {
      titleLbl
        .setFontSize(compact ? 9 : 11)
        .setPosition(x + w * 0.5, y + (compact ? 10 : 14));
    }

    // Conduit row: 3 nodes at 16%, 50%, 84% of width
    const conduitY = y + h * (compact ? 0.48 : 0.47);
    const n1X = x + w * 0.16;
    const n2X = x + w * 0.5;
    const n3X = x + w * 0.84;
    const nodeR = compact ? 14 : Math.min(22, h * 0.17);

    // Brass-and-glass conduit pipe
    const pipeH = compact ? 8 : 11;
    g.fillStyle(0x090c11, 0.95);
    g.fillRect(n1X, conduitY - pipeH / 2, n3X - n1X, pipeH);
    g.lineStyle(1.2, 0x6f5a32, 0.9);
    g.strokeRect(n1X, conduitY - pipeH / 2, n3X - n1X, pipeH);

    // Bond-flow particles
    const pColor =
      snap.bondOps === 'QE' ? 0x5cd697 : snap.bondOps === 'QT' ? 0xf07167 : 0xc8a45c;
    for (const p of this.particles) {
      const px = n1X + p.t * (n3X - n1X);
      const py = conduitY + p.offsetY * (compact ? 0.45 : 0.7);
      g.fillStyle(pColor, snap.bondOps === 'NEUTRAL' ? 0.45 : 0.9);
      g.fillCircle(px, py, compact ? p.size * 0.75 : p.size);
    }

    // Node 1: Central Bank (with emblem sprite!)
    g.fillStyle(0x18202c, 1);
    g.fillCircle(n1X, conduitY, nodeR + 3);
    g.lineStyle(2, 0xc8a45c, 1);
    g.strokeCircle(n1X, conduitY, nodeR + 3);
    if (this.emblemSprite) {
      this.emblemSprite.setPosition(n1X, conduitY);
      this.emblemSprite.setDisplaySize(nodeR * 1.9, nodeR * 1.9);
      this.emblemSprite.setVisible(true);
    }

    // Node 2: Commercial Banks (Reserve Ratio vault ring)
    g.fillStyle(0x18202c, 1);
    g.fillCircle(n2X, conduitY, nodeR + 3);
    const rrRatio = Phaser.Math.Clamp(this.dispReserve / 20, 0.1, 1);
    g.lineStyle(compact ? 3 : 4.5, 0x2c3645, 1);
    g.strokeCircle(n2X, conduitY, nodeR + 1);
    g.lineStyle(compact ? 3 : 4.5, 0xe0b865, 1);
    g.beginPath();
    g.arc(
      n2X,
      conduitY,
      nodeR + 1,
      -Math.PI / 2,
      -Math.PI / 2 + rrRatio * Math.PI * 2,
      false
    );
    g.strokePath();

    // Node 3: Markets / Real Economy
    const mktGlow =
      snap.inflation > 4.2 ? 0xf07167 : snap.unemployment > 6.5 ? 0x4ea8de : 0x5cd697;
    g.fillStyle(0x18202c, 1);
    g.fillCircle(n3X, conduitY, nodeR + 3);
    g.lineStyle(2, mktGlow, 0.95);
    g.strokeCircle(n3X, conduitY, nodeR + 3);
    // Mini candlestick icon inside Markets node
    g.fillStyle(mktGlow, 0.85);
    g.fillRect(n3X - 7, conduitY - 2, 3, 8);
    g.fillRect(n3X - 1.5, conduitY - 7, 3, 13);
    g.fillRect(n3X + 4, conduitY - 4, 3, 10);

    // Node labels
    const showNodeLabels = h >= 92;
    const lblY = conduitY + nodeR + (compact ? 8 : 13);
    this.labelPool.get('node_cb')?.setFontSize(compact ? 8 : 9).setPosition(n1X, lblY).setVisible(showNodeLabels);
    this.labelPool.get('node_bank')?.setFontSize(compact ? 8 : 9).setPosition(n2X, lblY).setVisible(showNodeLabels);
    this.labelPool.get('node_mkt')?.setFontSize(compact ? 8 : 9).setPosition(n3X, lblY).setVisible(showNodeLabels);
    this.labelPool
      .get('bank_rr')
      ?.setFontSize(compact ? 8 : 10)
      .setText(`${snap.reserveRatio}%`)
      .setPosition(n2X, conduitY);

    const modeText =
      snap.bondOps === 'QE'
        ? 'QE → LIQUIDITY INFLOW'
        : snap.bondOps === 'QT'
          ? '← QT LIQUIDITY DRAIN'
          : 'OPEN-MARKET NEUTRAL';
    const modeColor =
      snap.bondOps === 'QE' ? '#5cd697' : snap.bondOps === 'QT' ? '#f07167' : '#aeb8c6';
    this.labelPool
      .get('flow_mode')
      ?.setFontSize(compact ? 8 : 9)
      .setColor(modeColor)
      .setText(modeText)
      .setPosition(x + w * 0.5, conduitY - nodeR - (compact ? 6 : 9));

    // Bottom row inside panel: 4-Quarter Policy Lag Pipeline
    const pipeRowY = y + h - (compact ? 11 : 17);
    const lblX = x + (compact ? 42 : 52);
    this.labelPool.get('lag_lbl')?.setFontSize(compact ? 8 : 9).setPosition(lblX, pipeRowY);

    const slotsStart = x + (compact ? 82 : 102);
    const slotsW = Math.max(90, w - (compact ? 94 : 118));
    const slotGap = 6;
    const slotW = (slotsW - slotGap * 3) / 4;
    const slotH = compact ? 15 : 19;

    // Order left-to-right: Q+1 (arriving next), Q+2, Q+3, Q+4 (newest)
    for (let idx = 0; idx < 4; idx++) {
      const ql = idx + 1;
      const imp = snap.lagQueue.find((item) => item.quartersLeft === ql);
      const st = imp ? imp.stance : 0;
      const sx = slotsStart + idx * (slotW + slotGap);
      const fill =
        st > 0.35 ? 0x6b2c2c : st < -0.35 ? 0x1f523a : 0x222a36;
      const stroke =
        st > 0.35 ? 0xf07167 : st < -0.35 ? 0x5cd697 : 0x5c6878;

      g.fillStyle(fill, 0.92);
      g.fillRoundedRect(sx, pipeRowY - slotH / 2, slotW, slotH, 4);
      g.lineStyle(1.2, stroke, 0.95);
      g.strokeRoundedRect(sx, pipeRowY - slotH / 2, slotW, slotH, 4);

      const tag = st > 0.35 ? 'TIGHT' : st < -0.35 ? 'EASE' : 'NEUT';
      this.labelPool
        .get(`lag_${idx}`)
        ?.setFontSize(compact ? 8 : 9)
        .setText(compact ? `Q+${ql}` : `Q+${ql} ${tag}`)
        .setPosition(sx + slotW / 2, pipeRowY);
    }
  }

  private drawHistoryChart(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    snap: EconomySnapshot,
    compact: boolean
  ): void {
    g.fillStyle(0x11161f, 0.92);
    g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1.5, 0x9b7a3c, 0.8);
    g.strokeRoundedRect(x, y, w, h, 8);

    const headerY = y + (compact ? 11 : 14);
    this.labelPool
      .get('chart_title')
      ?.setFontSize(compact ? 9 : 11)
      .setOrigin(0, 0.5)
      .setPosition(x + 12, headerY);

    // Legend on right side of header
    this.labelPool
      .get('chart_leg_r')
      ?.setFontSize(compact ? 8 : 9)
      .setOrigin(1, 0.5)
      .setPosition(x + w - 10, headerY);
    this.labelPool
      .get('chart_leg_u')
      ?.setFontSize(compact ? 8 : 9)
      .setOrigin(1, 0.5)
      .setPosition(x + w - (compact ? 56 : 68), headerY);
    this.labelPool
      .get('chart_leg_i')
      ?.setFontSize(compact ? 8 : 9)
      .setOrigin(1, 0.5)
      .setPosition(x + w - (compact ? 108 : 132), headerY);

    const plotX = x + 32;
    const plotY = y + (compact ? 22 : 28);
    const plotW = Math.max(80, w - 44);
    const plotH = Math.max(36, h - (compact ? 30 : 38));

    // Plot area backdrop
    g.fillStyle(0x0b0f15, 0.9);
    g.fillRect(plotX, plotY, plotW, plotH);

    const minY = 0;
    const maxY = 10;
    const valToY = (v: number) =>
      plotY + plotH - Phaser.Math.Clamp((v - minY) / (maxY - minY), 0, 1) * plotH;

    // 2.0% inflation target corridor band (1.5% to 2.5%)
    const bandTop = valToY(2.5);
    const bandBot = valToY(1.5);
    g.fillStyle(0x3fb97c, 0.14);
    g.fillRect(plotX, bandTop, plotW, bandBot - bandTop);
    g.lineStyle(1, 0x3fb97c, 0.45);
    g.beginPath();
    g.moveTo(plotX, valToY(2.0));
    g.lineTo(plotX + plotW, valToY(2.0));
    g.strokePath();

    // Horizontal gridlines (0%, 5%, 10%)
    g.lineStyle(1, 0x263142, 0.7);
    for (const gv of [0, 5, 10]) {
      const gy = valToY(gv);
      g.beginPath();
      g.moveTo(plotX, gy);
      g.lineTo(plotX + plotW, gy);
      g.strokePath();
    }

    // Y-axis labels
    this.labelPool.get('chart_y_hi')?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(10));
    this.labelPool.get('chart_y_mid')?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(5));
    this.labelPool.get('chart_y_tgt')?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(2));
    this.labelPool.get('chart_y_lo')?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(0));

    // Combine recent history (up to 14 quarters) + 4 projected quarters
    const hist = snap.history.slice(-14);
    const proj = snap.projections;
    const totalCols = Math.max(8, hist.length + proj.length - 1);
    const colX = (i: number) => plotX + (i / totalCols) * plotW;

    // Divider line at current quarter ("NOW")
    const nowIdx = hist.length - 1;
    const nowX = colX(nowIdx);
    g.lineStyle(1, 0xc8a45c, 0.4);
    g.beginPath();
    g.moveTo(nowX, plotY);
    g.lineTo(nowX, plotY + plotH);
    g.strokePath();

    // Helper to draw solid history + dashed projection
    const drawSeries = (
      histVals: number[],
      projVals: number[],
      color: number,
      width: number
    ) => {
      if (histVals.length >= 2) {
        g.lineStyle(width, color, 0.95);
        g.beginPath();
        for (let i = 0; i < histVals.length; i++) {
          const px = colX(i);
          const py = valToY(histVals[i]);
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
      // Dashed projection segment
      if (histVals.length >= 1 && projVals.length > 0) {
        g.lineStyle(width * 0.85, color, 0.52);
        let prevX = colX(histVals.length - 1);
        let prevY = valToY(histVals[histVals.length - 1]);
        for (let j = 0; j < projVals.length; j++) {
          const nx = colX(histVals.length + j);
          const ny = valToY(projVals[j]);
          // Draw 2 short dashes per segment
          const mx = (prevX + nx) * 0.5;
          const my = (prevY + ny) * 0.5;
          g.beginPath();
          g.moveTo(prevX, prevY);
          g.lineTo(prevX + (mx - prevX) * 0.72, prevY + (my - prevY) * 0.72);
          g.moveTo(mx, my);
          g.lineTo(mx + (nx - mx) * 0.72, my + (ny - my) * 0.72);
          g.strokePath();
          prevX = nx;
          prevY = ny;
        }
      }
    };

    drawSeries(
      hist.map((h) => h.policyRate),
      proj.map((p) => p.policyRate),
      0xe0b865,
      1.8
    );
    drawSeries(
      hist.map((h) => h.unemployment),
      proj.map((p) => p.unemployment),
      0x7ec4cf,
      2.2
    );
    drawSeries(
      hist.map((h) => h.inflation),
      proj.map((p) => p.inflation),
      0xf07167,
      2.4
    );

    // Current-quarter dots
    if (hist.length > 0) {
      const last = hist[hist.length - 1];
      g.fillStyle(0xe0b865, 1);
      g.fillCircle(nowX, valToY(last.policyRate), 3);
      g.fillStyle(0x7ec4cf, 1);
      g.fillCircle(nowX, valToY(last.unemployment), 3.2);
      g.fillStyle(0xf07167, 1);
      g.fillCircle(nowX, valToY(last.inflation), 3.4);
    }
  }
}

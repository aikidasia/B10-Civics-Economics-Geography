import type { StrutData } from './types';

export function renderVectorDiagram(canvas: HTMLCanvasElement, strut: StrutData): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(220, Math.floor(rect.width || 320));
  const h = Math.max(120, Math.floor(rect.height || 148));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Dark slate technical background
  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, w, h);

  // Subtle millimeter grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 16; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 16; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const originX = 34;
  const originY = h - 24;
  const availX = w - originX - 78;
  const availY = originY - 22;

  const rad = (strut.angleDeg * Math.PI) / 180;
  const maxXVal = Math.max(strut.loadKN * Math.cos(rad), strut.playerFx, strut.loadKN * 0.65);
  const maxYVal = Math.max(strut.loadKN * Math.sin(rad), strut.playerFy, strut.loadKN * 0.55);
  const scale = Math.min(availX / maxXVal, availY / maxYVal) * 0.92;

  const fxTargetPx = strut.loadKN * Math.cos(rad) * scale;
  const fyTargetPx = strut.loadKN * Math.sin(rad) * scale;

  const fxPlayerPx = Math.min(availX + 12, strut.playerFx * scale);
  const fyPlayerPx = Math.min(availY + 4, strut.playerFy * scale);

  // Axes
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(originX - 8, originY);
  ctx.lineTo(w - 10, originY);
  ctx.moveTo(originX, originY + 8);
  ctx.lineTo(originX, 10);
  ctx.stroke();

  // Dashed projection guides from true resultant tip
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.beginPath();
  ctx.moveTo(originX + fxTargetPx, originY - fyTargetPx);
  ctx.lineTo(originX + fxTargetPx, originY);
  ctx.moveTo(originX + fxTargetPx, originY - fyTargetPx);
  ctx.lineTo(originX, originY - fyTargetPx);
  ctx.stroke();
  ctx.restore();

  // Angle arc
  const arcR = Math.min(34, Math.max(20, fxTargetPx * 0.28));
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(originX, originY, arcR, -rad, 0);
  ctx.stroke();

  // Helper to draw arrow
  const drawArrow = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    lineW: number
  ) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    const head = 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - head * Math.cos(ang - 0.42), y1 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x1 - head * Math.cos(ang + 0.42), y1 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  };

  // Player Fx (cyan)
  drawArrow(originX, originY, originX + fxPlayerPx, originY, '#38bdf8', 3);
  // Player Fy (pink)
  drawArrow(
    originX + fxPlayerPx,
    originY,
    originX + fxPlayerPx,
    originY - fyPlayerPx,
    '#f472b6',
    3
  );

  // Resultant F (bright white/gold)
  const resultantColor = strut.vectorSolved
    ? strut.axialType === 'compression'
      ? '#fb7185'
      : '#38bdf8'
    : '#f8fafc';
  drawArrow(
    originX,
    originY,
    originX + fxTargetPx,
    originY - fyTargetPx,
    resultantColor,
    2.5
  );

  // Origin pin
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(originX, originY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Non-overlapping technical labels
  ctx.font = '700 11px "Space Mono", monospace';

  // Top-left legend for F & angle so it never collides with arrows
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`F = ${strut.loadKN} kN`, 10, 16);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`θ = ${strut.angleDeg}°`, 112, 16);

  // Fx label cleanly centered below horizontal arrow
  ctx.fillStyle = '#38bdf8';
  const fxLabelX = Math.max(originX + 4, originX + fxPlayerPx * 0.5 - 24);
  ctx.fillText(`Fx=${strut.playerFx}`, fxLabelX, originY + 15);

  // Fy label cleanly to the right of vertical arrow
  ctx.fillStyle = '#f472b6';
  const fyLabelX = Math.min(w - 64, originX + fxPlayerPx + 8);
  const fyLabelY = Math.max(28, originY - Math.max(16, fyPlayerPx * 0.5) + 4);
  ctx.fillText(`Fy=${strut.playerFy}`, fyLabelX, fyLabelY);

  ctx.restore();
}

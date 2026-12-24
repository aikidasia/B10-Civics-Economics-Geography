import {
  FARM_MAX_QTY,
  cafeATC,
  cafeMC,
  farmATC,
  farmMC,
  waterATC,
  waterDemandP,
  waterMC,
  waterMR,
} from '../economics';
import {
  AirlineMetrics,
  AirlineStrategy,
  CafeMetrics,
  FarmMetrics,
  WaterMetrics,
} from '../types';

const W = 420;
const H = 196;
const PAD_L = 38;
const PAD_R = 14;
const PAD_T = 14;
const PAD_B = 26;
const PW = W - PAD_L - PAD_R;
const PH = H - PAD_T - PAD_B;

function sx(q: number, maxQ: number): number {
  return PAD_L + (Math.max(0, Math.min(maxQ, q)) / maxQ) * PW;
}

function sy(p: number, maxP: number): number {
  return PAD_T + PH - (Math.max(0, Math.min(maxP, p)) / maxP) * PH;
}

function polylinePath(points: Array<[number, number]>): string {
  return points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

function buildAxes(maxQ: number, maxP: number, xLabel: string): string {
  const yTicks = [0, maxP * 0.25, maxP * 0.5, maxP * 0.75, maxP];
  const xTicks = [0, maxQ * 0.25, maxQ * 0.5, maxQ * 0.75, maxQ];
  let out = '';

  for (const yt of yTicks) {
    const y = sy(yt, maxP);
    out += `<line x1="${PAD_L}" y1="${y.toFixed(1)}" x2="${W - PAD_R}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`;
    out += `<text x="${PAD_L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="9.5" font-family="SpaceMono, monospace">$${yt.toFixed(0)}</text>`;
  }

  for (const xt of xTicks) {
    const x = sx(xt, maxQ);
    out += `<line x1="${x.toFixed(1)}" y1="${PAD_T}" x2="${x.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>`;
    out += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="SpaceMono, monospace">${xt.toFixed(0)}</text>`;
  }

  // Axis lines
  out += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PH}" stroke="#64748b" stroke-width="1.4"/>`;
  out += `<line x1="${PAD_L}" y1="${PAD_T + PH}" x2="${W - PAD_R}" y2="${PAD_T + PH}" stroke="#64748b" stroke-width="1.4"/>`;
  out += `<text x="${W - PAD_R}" y="${H - 1}" text-anchor="end" fill="#cbd5e1" font-size="9" font-family="ChakraPetch, sans-serif">${xLabel}</text>`;
  return out;
}

export function renderFarmChart(m: FarmMetrics): string {
  const maxQ = FARM_MAX_QTY;
  const maxP = 14;

  // MC curve
  const mcPts: Array<[number, number]> = [];
  const atcPts: Array<[number, number]> = [];
  for (let q = 10; q <= maxQ; q += 2) {
    mcPts.push([sx(q, maxQ), sy(farmMC(q), maxP)]);
    const atc = farmATC(q);
    if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
  }

  // Profit / Loss shading
  let profitRect = '';
  if (!m.zeroSales && m.qty > 0) {
    const x0 = sx(0, maxQ);
    const x1 = sx(m.qty, maxQ);
    const yP = sy(m.price, maxP);
    const yATC = sy(Math.min(maxP, m.atc), maxP);
    const top = Math.min(yP, yATC);
    const h = Math.abs(yATC - yP);
    const fill = m.profit >= 0 ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.24)';
    profitRect = `<rect x="${x0.toFixed(1)}" y="${top.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"/>`;
  }

  const yEq = sy(m.marketPrice, maxP);
  const yPlayer = sy(m.price, maxP);
  const xPlayer = sx(m.qty, maxQ);
  const yMC = sy(m.mc, maxP);

  return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, 'Output Q (bushels)')}
      ${profitRect}
      <!-- Market Equilibrium D = MR = $8 -->
      <line x1="${PAD_L}" y1="${yEq.toFixed(1)}" x2="${W - PAD_R}" y2="${yEq.toFixed(1)}" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="6,3"/>
      <text x="${W - PAD_R - 4}" y="${(yEq - 5).toFixed(1)}" text-anchor="end" fill="#38bdf8" font-size="10" font-family="ChakraPetch, sans-serif">Market D = MR ($8)</text>

      <!-- ATC & MC -->
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="2"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      <!-- Player price line if different from market -->
      ${
        Math.abs(m.price - m.marketPrice) > 0.05
          ? `<line x1="${PAD_L}" y1="${yPlayer.toFixed(1)}" x2="${W - PAD_R}" y2="${yPlayer.toFixed(1)}" stroke="${m.zeroSales ? '#f43f5e' : '#34d399'}" stroke-width="1.8"/>`
          : ''
      }

      <!-- Vertical guide at player Q -->
      <line x1="${xPlayer.toFixed(1)}" y1="${PAD_T}" x2="${xPlayer.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>

      <!-- Optimal MR = MC marker -->
      <circle cx="${sx(m.optQty, maxQ).toFixed(1)}" cy="${sy(m.marketPrice, maxP).toFixed(1)}" r="4.5" fill="none" stroke="#34d399" stroke-width="2"/>

      <!-- Player current MC & Price dots -->
      <circle cx="${xPlayer.toFixed(1)}" cy="${yMC.toFixed(1)}" r="4.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.5"/>
      <circle cx="${xPlayer.toFixed(1)}" cy="${yPlayer.toFixed(1)}" r="5.5" fill="${m.zeroSales ? '#f43f5e' : '#34d399'}" stroke="#ffffff" stroke-width="1.8"/>

      ${
        m.zeroSales
          ? `<rect x="${PAD_L + 42}" y="${PAD_T + 14}" width="260" height="24" rx="6" fill="rgba(136,19,55,0.92)" stroke="#fb7185"/>
             <text x="${PAD_L + 172}" y="${PAD_T + 30}" text-anchor="middle" fill="#ffe4e6" font-size="11" font-family="ChakraPetch, sans-serif">PRICE > $8.00 — ZERO SALES!</text>`
          : ''
      }
    </svg>
  `;
}

export function renderCafeChart(m: CafeMetrics, brandUpgrade: boolean): string {
  const maxQ = 100;
  const maxP = 20;
  const a = m.intercept;

  const dPts: Array<[number, number]> = [];
  const mrPts: Array<[number, number]> = [];
  const mcPts: Array<[number, number]> = [];
  const atcPts: Array<[number, number]> = [];

  for (let q = 0; q <= maxQ; q += 2) {
    const pD = a - 0.1 * q;
    if (pD >= 0 && pD <= maxP) dPts.push([sx(q, maxQ), sy(pD, maxP)]);
    const mr = a - 0.2 * q;
    if (mr >= 0 && mr <= maxP) mrPts.push([sx(q, maxQ), sy(mr, maxP)]);
    mcPts.push([sx(q, maxQ), sy(cafeMC(q), maxP)]);
    if (q >= 10) {
      const atc = cafeATC(q, brandUpgrade);
      if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
    }
  }

  let profitRect = '';
  if (m.qty > 0) {
    const x0 = sx(0, maxQ);
    const x1 = sx(m.qty, maxQ);
    const yP = sy(m.price, maxP);
    const yATC = sy(Math.min(maxP, m.atc), maxP);
    const fill = m.profit >= 0 ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.24)';
    profitRect = `<rect x="${x0.toFixed(1)}" y="${Math.min(yP, yATC).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${Math.abs(yATC - yP).toFixed(1)}" fill="${fill}"/>`;
  }

  const xQ = sx(m.qty, maxQ);
  const yP = sy(m.price, maxP);
  const yMR = sy(Math.max(0, m.mr), maxP);
  const yMC = sy(m.mc, maxP);

  return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, 'Output Q (cups/day)')}
      ${profitRect}
      <path d="${polylinePath(dPts)}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
      <path d="${polylinePath(mrPts)}" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-dasharray="5,3"/>
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="1.9"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      <!-- Vertical guide -->
      <line x1="${xQ.toFixed(1)}" y1="${PAD_T}" x2="${xQ.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>

      <!-- MR=MC target ring -->
      <circle cx="${sx(m.optQty, maxQ).toFixed(1)}" cy="${sy(cafeMC(m.optQty), maxP).toFixed(1)}" r="4.5" fill="none" stroke="#34d399" stroke-width="2"/>

      <circle cx="${xQ.toFixed(1)}" cy="${yMR.toFixed(1)}" r="4" fill="#2dd4bf" stroke="#0f172a" stroke-width="1.3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yMC.toFixed(1)}" r="4" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yP.toFixed(1)}" r="5.5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.8"/>
    </svg>
  `;
}

export function renderWaterChart(m: WaterMetrics): string {
  const maxQ = 90;
  const maxP = 22;

  const dPts: Array<[number, number]> = [];
  const mrPts: Array<[number, number]> = [];
  const mcPts: Array<[number, number]> = [];
  const atcPts: Array<[number, number]> = [];

  for (let q = 0; q <= maxQ; q += 2) {
    const pD = waterDemandP(q);
    if (pD >= 0 && pD <= maxP) dPts.push([sx(q, maxQ), sy(pD, maxP)]);
    const mr = waterMR(q);
    if (mr >= 0 && mr <= maxP) mrPts.push([sx(q, maxQ), sy(mr, maxP)]);
    mcPts.push([sx(q, maxQ), sy(waterMC(q), maxP)]);
    if (q >= 12) {
      const atc = waterATC(q);
      if (atc <= maxP) atcPts.push([sx(q, maxQ), sy(atc, maxP)]);
    }
  }

  // Consumer Surplus polygon (above price line, below demand, 0..qty)
  const csPoly = `${sx(0, maxQ).toFixed(1)},${sy(20, maxP).toFixed(1)} ${sx(m.qty, maxQ).toFixed(1)},${sy(waterDemandP(m.qty), maxP).toFixed(1)} ${sx(m.qty, maxQ).toFixed(1)},${sy(m.price, maxP).toFixed(1)} ${sx(0, maxQ).toFixed(1)},${sy(m.price, maxP).toFixed(1)}`;

  // Deadweight Loss triangle between qty and optSocialQty (60)
  let dwlPoly = '';
  if (m.deadweightLoss > 0.5) {
    const x1 = sx(m.qty, maxQ);
    const x2 = sx(m.optSocialQty, maxQ);
    const yD1 = sy(waterDemandP(m.qty), maxP);
    const yMC1 = sy(waterMC(m.qty), maxP);
    const yEq = sy(waterDemandP(m.optSocialQty), maxP);
    dwlPoly = `<polygon points="${x1.toFixed(1)},${yD1.toFixed(1)} ${x1.toFixed(1)},${yMC1.toFixed(1)} ${x2.toFixed(1)},${yEq.toFixed(1)}" fill="rgba(244,63,94,0.34)" stroke="#fb7185" stroke-width="1"/>`;
  }

  // Profit rectangle
  const x0 = sx(0, maxQ);
  const xQ = sx(m.qty, maxQ);
  const yP = sy(m.price, maxP);
  const yATC = sy(Math.min(maxP, m.atc), maxP);
  const profFill = m.profit >= 0 ? 'rgba(56,189,248,0.18)' : 'rgba(244,63,94,0.22)';
  const profRect = `<rect x="${x0.toFixed(1)}" y="${Math.min(yP, yATC).toFixed(1)}" width="${(xQ - x0).toFixed(1)}" height="${Math.abs(yATC - yP).toFixed(1)}" fill="${profFill}"/>`;

  const yCap = sy(m.capPrice, maxP);

  return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${buildAxes(maxQ, maxP, 'Output Q (ML/day)')}
      <!-- Consumer Surplus -->
      <polygon points="${csPoly}" fill="rgba(16,185,129,0.24)"/>
      <!-- Profit / Loss -->
      ${profRect}
      <!-- Deadweight Loss -->
      ${dwlPoly}

      <path d="${polylinePath(dPts)}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
      <path d="${polylinePath(mrPts)}" fill="none" stroke="#2dd4bf" stroke-width="1.9" stroke-dasharray="5,3"/>
      <path d="${polylinePath(atcPts)}" fill="none" stroke="#a78bfa" stroke-width="1.8"/>
      <path d="${polylinePath(mcPts)}" fill="none" stroke="#f59e0b" stroke-width="2.4"/>

      ${
        m.regulatorCap
          ? `<line x1="${PAD_L}" y1="${yCap.toFixed(1)}" x2="${W - PAD_R}" y2="${yCap.toFixed(1)}" stroke="#34d399" stroke-width="2" stroke-dasharray="6,3"/>
             <text x="${W - PAD_R - 4}" y="${(yCap - 4).toFixed(1)}" text-anchor="end" fill="#34d399" font-size="9.5" font-family="ChakraPetch, sans-serif">Regulator Cap ($8)</text>`
          : ''
      }

      <line x1="${xQ.toFixed(1)}" y1="${PAD_T}" x2="${xQ.toFixed(1)}" y2="${PAD_T + PH}" stroke="rgba(248,250,252,0.35)" stroke-dasharray="3,3"/>
      <circle cx="${xQ.toFixed(1)}" cy="${yP.toFixed(1)}" r="5.5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.8"/>
    </svg>
  `;
}

export function renderAirlineMatrix(
  m: AirlineMetrics,
  onSelectCell: (p: AirlineStrategy, r: AirlineStrategy) => void
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'matrix-wrap';

  const grid = document.createElement('div');
  grid.className = 'matrix-grid';

  const corner = document.createElement('div');
  corner.className = 'matrix-head';
  corner.innerHTML = `<span>You \\ Rival</span><small>Profit ($K)</small>`;
  grid.appendChild(corner);

  const colHigh = document.createElement('div');
  colHigh.className = 'matrix-head';
  colHigh.innerHTML = `<span style="color:#fb923c">SkyVex High</span><small>$320 Fare</small>`;
  grid.appendChild(colHigh);

  const colLow = document.createElement('div');
  colLow.className = 'matrix-head';
  colLow.innerHTML = `<span style="color:#fb923c">SkyVex Discount</span><small>$200 Fare</small>`;
  grid.appendChild(colLow);

  const rows: Array<{ strat: AirlineStrategy; title: string; sub: string }> = [
    { strat: 'high', title: 'AeroPulse High', sub: '$320 Fare' },
    { strat: 'low', title: 'AeroPulse Discount', sub: '$200 Fare' },
  ];

  for (const row of rows) {
    const rh = document.createElement('div');
    rh.className = 'matrix-head';
    rh.innerHTML = `<span style="color:#38bdf8">${row.title}</span><small>${row.sub}</small>`;
    grid.appendChild(rh);

    for (const rStrat of ['high', 'low'] as AirlineStrategy[]) {
      const cell = m.cells.find((c) => c.player === row.strat && c.rival === rStrat)!;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'matrix-cell';
      if (m.playerStrategy === row.strat && m.rivalStrategy === rStrat) {
        btn.classList.add('selected');
      }
      if (cell.isNash) {
        btn.classList.add('nash');
      }
      btn.innerHTML = `
        <div class="cell-payoffs">
          <span class="pay-you">$${cell.playerPayoff}K</span>
          <span style="color:#64748b">/</span>
          <span class="pay-rival">$${cell.rivalPayoff}K</span>
        </div>
        <div class="cell-tag ${cell.isNash ? 'nash-tag' : ''}">${cell.isNash ? '★ Nash Eq.' : cell.label}</div>
      `;
      btn.addEventListener('click', () => onSelectCell(row.strat, rStrat));
      grid.appendChild(btn);
    }
  }

  wrap.appendChild(grid);
  return wrap;
}

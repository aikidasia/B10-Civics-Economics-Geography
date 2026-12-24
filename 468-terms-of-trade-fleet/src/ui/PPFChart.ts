import { NationCapacity, Point2D } from '../types';

export interface PPFChartRenderState {
  nation: NationCapacity;
  accentColor: string;
  autarky: Point2D;
  specialized?: Point2D;
  postTrade?: Point2D;
  postTradeAccepted?: boolean;
  showGainBadge?: boolean;
}

/**
 * Renders a crisp, readable SVG Production Possibilities Frontier (PPF) chart
 * showing linear PPF, feasible region, Autarky point, Specialized production point,
 * and post-trade consumption point strictly beyond the PPF!
 */
export function renderPPFChart(svgEl: SVGSVGElement, state: PPFChartRenderState): void {
  const { nation, accentColor, autarky, specialized, postTrade, postTradeAccepted } = state;

  // Coordinate space: viewBox 0 0 180 140
  const padL = 32;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = 180 - padL - padR;
  const plotH = 140 - padT - padB;

  // Give 22% headroom beyond maxChips & maxRice so post-trade points beyond the PPF fit comfortably!
  const axisMaxX = Math.max(nation.maxChips * 1.24, postTrade ? postTrade.chips * 1.12 : 1);
  const axisMaxY = Math.max(nation.maxRice * 1.24, postTrade ? postTrade.rice * 1.12 : 1);

  const toX = (chips: number) => padL + (chips / axisMaxX) * plotW;
  const toY = (rice: number) => padT + plotH - (rice / axisMaxY) * plotH;

  const x0 = padL;
  const y0 = padT + plotH;
  const xMax = toX(nation.maxChips);
  const yMax = toY(nation.maxRice);

  const autX = toX(autarky.chips);
  const autY = toY(autarky.rice);

  let extraMarkup = '';

  // Specialized production dot
  if (specialized) {
    const spX = toX(specialized.chips);
    const spY = toY(specialized.rice);
    extraMarkup += `
      <line x1="${autX.toFixed(1)}" y1="${autY.toFixed(1)}" x2="${spX.toFixed(1)}" y2="${spY.toFixed(1)}"
            stroke="${accentColor}" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.65"/>
      <circle cx="${spX.toFixed(1)}" cy="${spY.toFixed(1)}" r="4.5" fill="${accentColor}" stroke="#071422" stroke-width="1.4"/>
      <text x="${(spX + (specialized.chips > 0 ? -16 : 6)).toFixed(1)}" y="${(spY + (specialized.chips > 0 ? -7 : 4)).toFixed(1)}"
            fill="${accentColor}" font-family="SpaceMono" font-size="8.5" font-weight="700">PROD</text>
    `;
  }

  // Post-trade consumption point (beyond PPF when accepted!)
  if (postTrade) {
    const ptX = toX(postTrade.chips);
    const ptY = toY(postTrade.rice);
    const ptColor = postTradeAccepted ? '#34d399' : '#f45b69';

    extraMarkup += `
      <line x1="${autX.toFixed(1)}" y1="${autY.toFixed(1)}" x2="${ptX.toFixed(1)}" y2="${ptY.toFixed(1)}"
            stroke="${ptColor}" stroke-width="1.8" stroke-dasharray="2.5 2"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="8" fill="${ptColor}" opacity="0.22"/>
      <circle cx="${ptX.toFixed(1)}" cy="${ptY.toFixed(1)}" r="4.8" fill="${ptColor}" stroke="#ffffff" stroke-width="1.4"/>
      <text x="${Math.min(168, ptX + 6).toFixed(1)}" y="${Math.max(12, ptY - 5).toFixed(1)}"
            fill="${ptColor}" font-family="SpaceMono" font-size="8.5" font-weight="700">${postTradeAccepted ? 'TRADE+' : 'LOSS'}</text>
    `;
  }

  svgEl.innerHTML = `
    <!-- Gridlines -->
    <line x1="${x0}" y1="${yMax.toFixed(1)}" x2="${(padL + plotW).toFixed(1)}" y2="${yMax.toFixed(1)}" stroke="rgba(152,184,208,0.14)" stroke-width="1"/>
    <line x1="${xMax.toFixed(1)}" y1="${padT}" x2="${xMax.toFixed(1)}" y2="${y0}" stroke="rgba(152,184,208,0.14)" stroke-width="1"/>

    <!-- Feasible PPF Region -->
    <polygon points="${x0},${y0} ${x0},${yMax.toFixed(1)} ${xMax.toFixed(1)},${y0}"
             fill="${accentColor}" fill-opacity="0.14"/>

    <!-- Axes -->
    <line x1="${x0}" y1="${padT - 4}" x2="${x0}" y2="${y0}" stroke="#98b8d0" stroke-width="1.4"/>
    <line x1="${x0}" y1="${y0}" x2="${padL + plotW + 4}" y2="${y0}" stroke="#98b8d0" stroke-width="1.4"/>

    <!-- Linear PPF Frontier -->
    <line x1="${x0}" y1="${yMax.toFixed(1)}" x2="${xMax.toFixed(1)}" y2="${y0}"
          stroke="${accentColor}" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Axis Intercept Labels -->
    <text x="${x0 - 4}" y="${(yMax + 3).toFixed(1)}" text-anchor="end" fill="#f5b942" font-family="SpaceMono" font-size="9">${nation.maxRice}</text>
    <text x="${xMax.toFixed(1)}" y="${y0 + 11}" text-anchor="middle" fill="#38bdf8" font-family="SpaceMono" font-size="9">${nation.maxChips}</text>

    <!-- Axis Titles -->
    <text x="4" y="${padT + 2}" fill="#f5b942" font-family="ChakraPetch" font-size="9" font-weight="700">RICE</text>
    <text x="${padL + plotW + 2}" y="${y0 + 21}" text-anchor="end" fill="#38bdf8" font-family="ChakraPetch" font-size="9" font-weight="700">MICROCHIPS</text>

    <!-- Autarky Midpoint -->
    <circle cx="${autX.toFixed(1)}" cy="${autY.toFixed(1)}" r="3.6" fill="#98b8d0" stroke="#071422" stroke-width="1.2"/>
    <text x="${(autX + 5).toFixed(1)}" y="${(autY + 10).toFixed(1)}" fill="#98b8d0" font-family="SpaceMono" font-size="8">AUT</text>

    ${extraMarkup}
  `;
}

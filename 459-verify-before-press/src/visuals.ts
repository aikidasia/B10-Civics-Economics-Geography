import type {
  BarChartExhibit,
  CaseExhibit,
  LineChartExhibit,
  TimelineExhibit,
  ToneExhibit,
} from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderBarChart(exhibit: BarChartExhibit, redline: boolean): string {
  const minVal = redline ? exhibit.trueMin : exhibit.shownMin;
  const maxVal = redline ? exhibit.trueMax : exhibit.shownMax;
  const range = Math.max(0.001, maxVal - minVal);
  const w = 440;
  const h = 172;
  const padL = 48;
  const padR = 16;
  const padT = 32;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const accent =
    redline && exhibit.isMisleading
      ? '#fb7185'
      : redline && !exhibit.isMisleading
        ? '#34d399'
        : '#38bdf8';

  // 4 horizontal gridlines
  let gridSvg = '';
  for (let i = 0; i <= 3; i++) {
    const frac = i / 3;
    const y = padT + plotH * (1 - frac);
    const val = minVal + range * frac;
    const label = `${val.toFixed(val % 1 === 0 ? 0 : 1)}${exhibit.unit}`;
    gridSvg += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}"
        stroke="rgba(148,163,184,0.18)" stroke-dasharray="${i === 0 ? '' : '3 3'}" />
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="${i === 0 && redline && exhibit.isMisleading ? '#fda4af' : '#94a3b8'}"
        font-family="Space Mono, monospace" font-size="10">${escapeHtml(label)}</text>
    `;
  }

  const count = exhibit.data.length;
  const slotW = plotW / count;
  const barW = Math.min(54, slotW * 0.56);

  let barsSvg = '';
  exhibit.data.forEach((d, idx) => {
    const norm = Math.max(0.02, Math.min(1, (d.value - minVal) / range));
    const bh = norm * plotH;
    const bx = padL + idx * slotW + (slotW - barW) * 0.5;
    const by = padT + plotH - bh;
    const cx = bx + barW * 0.5;
    barsSvg += `
      <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}"
        rx="4" fill="url(#barGrad)" stroke="${accent}" stroke-width="1.2" />
      <text x="${cx.toFixed(1)}" y="${(by - 5).toFixed(1)}" text-anchor="middle"
        fill="#f1f5f9" font-family="Space Mono, monospace" font-size="10.5" font-weight="700">
        ${d.value.toFixed(1)}${escapeHtml(exhibit.unit)}
      </text>
      <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle"
        fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" font-weight="600">
        ${escapeHtml(d.label)}
      </text>
    `;
  });

  // Redline axis callout overlay directly on SVG (placed cleanly above plot area)
  let overlaySvg = '';
  if (redline && exhibit.isMisleading) {
    overlaySvg = `
      <rect x="${padL - 44}" y="${padT + plotH - 13}" width="42" height="18" rx="4"
        fill="rgba(225,29,72,0.28)" stroke="#f43f5e" stroke-width="1.4" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}"
        stroke="#f43f5e" stroke-width="2" />
      <text x="${padL + 6}" y="13" fill="#fda4af"
        font-family="Space Mono, monospace" font-size="10" font-weight="700">
        TRUE 0% BASELINE RESTORED (ONLY +0.9 PTS)
      </text>
    `;
  } else if (redline && !exhibit.isMisleading) {
    overlaySvg = `
      <rect x="${padL - 42}" y="${padT + plotH - 13}" width="40" height="18" rx="4"
        fill="rgba(16,185,129,0.25)" stroke="#34d399" stroke-width="1.4" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}"
        stroke="#34d399" stroke-width="2" />
      <text x="${w - padR - 4}" y="13" text-anchor="end" fill="#6ee7b7"
        font-family="Space Mono, monospace" font-size="10" font-weight="700">
        0% BASELINE VERIFIED (-38.1%)
      </text>
    `;
  }

  return `
    <svg class="exhibit-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(exhibit.title)}">
      <defs>
        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.88" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.22" />
        </linearGradient>
      </defs>
      ${gridSvg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      ${barsSvg}
      ${overlaySvg}
    </svg>
  `;
}

function renderLineChart(exhibit: LineChartExhibit, redline: boolean): string {
  const visiblePoints = redline
    ? exhibit.points
    : exhibit.points.filter((p) => p.inCherryPickedWindow);
  const minVal = redline ? exhibit.fullMin : exhibit.shownMin;
  const maxVal = redline ? exhibit.fullMax : exhibit.shownMax;
  const range = Math.max(0.001, maxVal - minVal);

  const w = 440;
  const h = 170;
  const padL = 46;
  const padR = 20;
  const padT = 28;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const coords = visiblePoints.map((pt, idx) => {
    const x =
      visiblePoints.length <= 1
        ? padL + plotW * 0.5
        : padL + (idx / (visiblePoints.length - 1)) * plotW;
    const norm = (pt.value - minVal) / range;
    const y = padT + plotH * (1 - norm);
    return { ...pt, x, y };
  });

  let gridSvg = '';
  for (let i = 0; i <= 3; i++) {
    const frac = i / 3;
    const y = padT + plotH * (1 - frac);
    const val = minVal + range * frac;
    gridSvg += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}"
        stroke="rgba(148,163,184,0.18)" stroke-dasharray="${i === 0 ? '' : '3 3'}" />
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="#94a3b8" font-family="Space Mono, monospace" font-size="10">
        ${val.toFixed(0)}${escapeHtml(exhibit.unit)}
      </text>
    `;
  }

  let baselineSvg = '';
  if (redline && typeof exhibit.baselineValue === 'number') {
    const by = padT + plotH * (1 - (exhibit.baselineValue - minVal) / range);
    baselineSvg = `
      <line x1="${padL}" y1="${by.toFixed(1)}" x2="${w - padR}" y2="${by.toFixed(1)}"
        stroke="#34d399" stroke-width="1.4" stroke-dasharray="5 4" />
      <text x="${w - padR}" y="${(by - 5).toFixed(1)}" text-anchor="end"
        fill="#6ee7b7" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        ${escapeHtml(exhibit.baselineLabel ?? 'Prior Avg')}
      </text>
    `;
  }

  let cherryBoxSvg = '';
  if (redline && coords.length >= 3) {
    const xStart = coords[0].x - 8;
    const xEnd = coords[2].x + 10;
    cherryBoxSvg = `
      <rect x="${xStart.toFixed(1)}" y="${padT}" width="${(xEnd - xStart).toFixed(1)}" height="${plotH}"
        fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="1.3" stroke-dasharray="4 3" rx="4" />
      <text x="${((xStart + xEnd) * 0.5).toFixed(1)}" y="14" text-anchor="middle"
        fill="#fda4af" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        BLOG CROP (W1–W3)
      </text>
    `;
  }

  const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const strokeColor = redline ? '#38bdf8' : '#f97316';

  let dotsSvg = '';
  coords.forEach((c) => {
    const dotColor = redline && c.inCherryPickedWindow ? '#f43f5e' : strokeColor;
    dotsSvg += `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.2"
        fill="#0f172a" stroke="${dotColor}" stroke-width="2.2" />
      <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle"
        fill="#f1f5f9" font-family="Space Mono, monospace" font-size="9.5" font-weight="700">
        ${c.value.toFixed(1)}%
      </text>
      <text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle"
        fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="10.5" font-weight="600">
        ${escapeHtml(c.label)}
      </text>
    `;
  });

  return `
    <svg class="exhibit-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(exhibit.title)}">
      ${gridSvg}
      ${cherryBoxSvg}
      ${baselineSvg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.45)" stroke-width="1.2" />
      <polyline points="${polyPoints}" fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
      ${dotsSvg}
    </svg>
  `;
}

function renderTimeline(exhibit: TimelineExhibit, redline: boolean): string {
  const nodesHtml = exhibit.nodes
    .map((node) => {
      const redlineClass = redline
        ? node.status === 'verified'
          ? 'tl-node--verified'
          : 'tl-node--alert'
        : '';
      const noteHtml = redline
        ? `<div class="tl-redline-note">${escapeHtml(node.redlineNote)}</div>`
        : '';
      return `
        <div class="tl-node ${redlineClass}">
          <div class="tl-date">${escapeHtml(node.date)}</div>
          <div class="tl-dot"></div>
          <div class="tl-title">${escapeHtml(node.title)}</div>
          <div class="tl-source">${escapeHtml(node.sourceTag)}</div>
          ${noteHtml}
        </div>
      `;
    })
    .join('');

  return `<div class="timeline-track ${redline ? 'is-redline' : ''}">${nodesHtml}</div>`;
}

function renderToneAnalysis(exhibit: ToneExhibit, redline: boolean): string {
  const headerBanner = redline
    ? `<div class="tone-cropped-banner">RESTORED CROPPED HEADER: ${escapeHtml(exhibit.croppedHeader)}</div>`
    : `<div class="tone-cropped-banner tone-cropped-banner--hidden">SCREENSHOT HEADER CROPPED — TOGGLE REDLINE TO INSPECT</div>`;

  const body = exhibit.segments
    .map((seg) => {
      if (!redline || seg.kind === 'normal') {
        return escapeHtml(seg.text);
      }
      if (seg.kind === 'loaded') {
        return `<mark class="tone-mark tone-mark--loaded">${escapeHtml(seg.text)}</mark>`;
      }
      return `<mark class="tone-mark tone-mark--fact">${escapeHtml(seg.text)}</mark>`;
    })
    .join('');

  const legend = redline
    ? `<div class="tone-legend">
         <span class="tone-pill tone-pill--loaded">Red = Subjective Value Judgment</span>
         <span class="tone-pill tone-pill--fact">Green = Verifiable Fact</span>
       </div>`
    : '';

  return `
    <div class="tone-card ${redline ? 'is-redline' : ''}">
      ${headerBanner}
      <p class="tone-quote">“${body}”</p>
      ${legend}
    </div>
  `;
}

export function renderExhibitMarkup(exhibit: CaseExhibit, redline: boolean): string {
  let inner = '';
  if (exhibit.kind === 'bar-chart') {
    inner = renderBarChart(exhibit, redline);
  } else if (exhibit.kind === 'line-chart') {
    inner = renderLineChart(exhibit, redline);
  } else if (exhibit.kind === 'timeline') {
    inner = renderTimeline(exhibit, redline);
  } else {
    inner = renderToneAnalysis(exhibit, redline);
  }

  const isAlert =
    exhibit.kind === 'tone-analysis' || exhibit.isMisleading;
  const calloutClass = isAlert ? 'redline-callout--alert' : 'redline-callout--verified';

  const callout = redline
    ? `<div class="redline-callout ${calloutClass}">
         <span class="redline-callout-tag">${escapeHtml(exhibit.redlineCallout)}</span>
         <span class="redline-callout-detail">${escapeHtml(exhibit.redlineDetail)}</span>
       </div>`
    : '';

  return `${inner}${callout}`;
}

import {
  buildMathStepChoices,
  computeCalendarYear,
  computeRadiocarbonAgeBP,
  formatCalendarYear,
  formatDynastySpan,
  getDynastyById,
  getPrestigeRank,
  isYearInDynasty,
  SILK_ROAD_DYNASTIES,
} from '../data/artifacts';
import type {
  ArtifactCase,
  ArtifactProgress,
  AuditRecord,
  ForgeryReason,
  GameScreen,
  VerdictType,
  WorkstationTab,
} from '../types';

export interface UICallbacks {
  onStartAudit: () => void;
  onSelectTab: (tab: WorkstationTab) => void;
  onSliderChange: (val: number) => void;
  onLockSpectrometer: () => void;
  onSelectMathChoice: (isCorrect: boolean, hint: string) => void;
  onScanPigment: () => void;
  onSubmitVerdict: (verdict: VerdictType, reason?: ForgeryReason) => void;
  onNextArtifact: () => void;
  onToggleMagnifier: () => void;
  onToggleMute: () => void;
}

export interface UISnapshot {
  screen: GameScreen;
  timeRemaining: number;
  prestige: number;
  score: number;
  bestPrestige: number;
  artifactIndex: number;
  totalArtifacts: number;
  artifact: ArtifactCase;
  progress: ArtifactProgress;
  activeTab: WorkstationTab;
  magnifierActive: boolean;
  muted: boolean;
  mathHint: string;
  records: AuditRecord[];
  lastVerdictResult: {
    correct: boolean;
    prestigeDelta: number;
    note: string;
  } | null;
}

export class WorkstationUI {
  private root: HTMLElement;
  private cb: UICallbacks;
  private showFormulaModal = false;
  private showForgeryReasonPicker = false;
  private scopeCanvas: HTMLCanvasElement | null = null;
  private scopeAnimPhase = 0;
  private latestSnapshot: UISnapshot | null = null;
  private lastStructureKey = '';

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.cb = callbacks;
  }

  public resetTransientState(): void {
    this.showForgeryReasonPicker = false;
  }

  public render(snap: UISnapshot): void {
    this.latestSnapshot = snap;

    const structureKey = [
      snap.screen,
      snap.artifactIndex,
      snap.activeTab,
      snap.progress.spectrometerLocked,
      snap.progress.mathStep,
      snap.progress.pigmentScanned,
      snap.progress.submittedVerdict ?? 'none',
      this.showFormulaModal,
      this.showForgeryReasonPicker,
      snap.magnifierActive,
      snap.muted,
      snap.mathHint,
    ].join('|');

    if (structureKey !== this.lastStructureKey) {
      this.lastStructureKey = structureKey;
      this.rebuildDOM(snap);
    } else {
      this.updateLiveReadouts(snap);
    }
  }

  public tickOscilloscope(dtSec: number): void {
    this.scopeAnimPhase += dtSec * 3.2;
    if (
      this.latestSnapshot &&
      this.latestSnapshot.screen === 'playing' &&
      this.latestSnapshot.activeTab === 'spectrometer' &&
      this.scopeCanvas
    ) {
      this.drawOscilloscope(this.scopeCanvas, this.latestSnapshot);
    }
  }

  private formatClock(seconds: number): string {
    const s = Math.max(0, Math.ceil(seconds));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  private getResonance01(snap: UISnapshot): number {
    const diff = Math.abs(
      snap.progress.sliderValue - snap.artifact.targetSliderValue,
    );
    return Math.max(0, 1 - diff / 26);
  }

  private updateLiveReadouts(snap: UISnapshot): void {
    const timerEl = this.root.querySelector<HTMLElement>('[data-timer-val]');
    if (timerEl) {
      timerEl.textContent = this.formatClock(snap.timeRemaining);
      timerEl.className =
        'hud-val' +
        (snap.timeRemaining <= 20
          ? ' timer-crit'
          : snap.timeRemaining <= 60
            ? ' timer-warn'
            : '');
    }

    const resValEl = this.root.querySelector<HTMLElement>('[data-res-val]');
    const lockBtn = this.root.querySelector<HTMLButtonElement>('[data-lock-btn]');
    if (resValEl) {
      const resPct = Math.round(this.getResonance01(snap) * 100);
      resValEl.textContent = snap.progress.spectrometerLocked
        ? `LOCKED • ${snap.artifact.c14Percent.toFixed(1)}% C-14`
        : `Signal Match: ${resPct}%`;
    }
    if (lockBtn && !snap.progress.spectrometerLocked) {
      const diff = Math.abs(
        snap.progress.sliderValue - snap.artifact.targetSliderValue,
      );
      const canLock = diff <= 3;
      lockBtn.disabled = !canLock;
      lockBtn.textContent = canLock
        ? 'LOCK C-14 READING'
        : 'ALIGN CYAN WAVE TO AMBER SIGNAL';
    }
  }

  private rebuildDOM(snap: UISnapshot): void {
    this.scopeCanvas = null;

    if (snap.screen === 'title') {
      this.root.innerHTML = `
        <div class="title-screen">
          <div class="title-card">
            <div class="title-eyebrow">Silk Road Museum Authentication Unit</div>
            <h1 class="title-heading">Relic Forensics Lab</h1>
            <p class="title-subtitle">
              Authenticate suspected ancient Silk Road manuscripts and bronze relics before the museum audit deadline. Measure Carbon-14 decay, solve logarithmic dates, and expose modern synthetic forgeries.
            </p>
            <div class="title-pillars">
              <div class="pillar-chip">
                <span class="p-num">STEP 01</span>
                <span class="p-label">C-14 Spectrometer</span>
              </div>
              <div class="pillar-chip">
                <span class="p-num">STEP 02</span>
                <span class="p-label">Log Decay Cards</span>
              </div>
              <div class="pillar-chip">
                <span class="p-num">STEP 03</span>
                <span class="p-label">Pigment &amp; Era</span>
              </div>
            </div>
            <button type="button" class="primary-cta" id="btn-start-audit">Begin Audit Batch</button>
            ${
              snap.bestPrestige > 0
                ? `<div class="title-best">Best Audit Prestige: ${snap.bestPrestige} (${getPrestigeRank(snap.bestPrestige)})</div>`
                : ''
            }
          </div>
        </div>
      `;
      this.root
        .querySelector('#btn-start-audit')
        ?.addEventListener('click', () => this.cb.onStartAudit());
      return;
    }

    if (snap.screen === 'gameover') {
      const correctCount = snap.records.filter((r) => r.correct).length;
      const total = snap.totalArtifacts;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const rank = getPrestigeRank(snap.prestige);
      const timedOut = snap.timeRemaining <= 0 && snap.records.length < total;

      const rowsHtml = snap.records
        .map(
          (r) => `
          <div class="audit-row">
            <div>
              <strong style="color:var(--parchment)">${r.title}</strong>
              <div style="font-size:11px;font-family:var(--font-mono);color:var(--parchment-muted)">
                ${r.claimedDynasty} • ${r.expectedVerdict.toUpperCase()}${
                  r.expectedReason === 'date_mismatch'
                    ? ' (Date Mismatch)'
                    : r.expectedReason === 'synthetic_pigment'
                      ? ' (Synthetic Pigment)'
                      : ''
                }
              </div>
            </div>
            <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${
              r.correct ? 'var(--emerald)' : 'var(--crimson)'
            }">${r.correct ? 'VERIFIED' : 'MISSED'} (${r.prestigeDelta >= 0 ? '+' : ''}${r.prestigeDelta})</span>
          </div>
        `,
        )
        .join('');

      this.root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="title-eyebrow" style="text-align:center">${
              timedOut ? 'Audit Funding Deadline Reached' : 'Museum Audit Batch Complete'
            }</div>
            <h2 class="title-heading" style="font-size:30px;text-align:center;margin-bottom:6px">${rank}</h2>
            <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:10px">
              <div class="hud-pill"><span class="hud-label">Prestige</span><span class="hud-val" style="color:var(--cyan)">${snap.prestige}/100</span></div>
              <div class="hud-pill"><span class="hud-label">Accuracy</span><span class="hud-val" style="color:var(--emerald)">${correctCount}/${total} (${accuracy}%)</span></div>
              <div class="hud-pill"><span class="hud-label">Score</span><span class="hud-val" style="color:var(--amber)">${snap.score}</span></div>
            </div>
            <div class="audit-summary-list">${rowsHtml || '<div class="audit-row">No artifacts stamped before deadline.</div>'}</div>
            <div style="text-align:center">
              <button type="button" class="primary-cta" id="btn-replay-audit">Audit New Batch</button>
            </div>
          </div>
        </div>
      `;
      this.root
        .querySelector('#btn-replay-audit')
        ?.addEventListener('click', () => this.cb.onStartAudit());
      return;
    }

    // PLAYING HUD + WORKSTATION
    const art = snap.artifact;
    const prog = snap.progress;
    const claimedDynasty = getDynastyById(art.claimedDynastyId);
    const rank = getPrestigeRank(snap.prestige);
    const timerClass =
      snap.timeRemaining <= 20
        ? ' timer-crit'
        : snap.timeRemaining <= 60
          ? ' timer-warn'
          : '';

    const tabContentHtml =
      snap.activeTab === 'spectrometer'
        ? this.renderSpectrometerTab(snap)
        : snap.activeTab === 'math'
          ? this.renderMathTab(snap)
          : this.renderPigmentTimelineTab(snap);

    const verdictFooterHtml = this.renderVerdictFooter(snap);
    const formulaModalHtml = this.showFormulaModal
      ? this.renderFormulaModal()
      : '';

    this.root.innerHTML = `
      <div class="top-hud">
        <div class="hud-group interactive">
          <div class="hud-pill">
            <span class="hud-label">Queue</span>
            <span class="hud-val">${snap.artifactIndex + 1} / ${snap.totalArtifacts}</span>
          </div>
          <div class="hud-pill">
            <span class="hud-label">Audit</span>
            <span class="hud-val${timerClass}" data-timer-val>${this.formatClock(snap.timeRemaining)}</span>
          </div>
          <div class="hud-pill">
            <span class="hud-label">Prestige</span>
            <div class="prestige-bar-wrap"><div class="prestige-bar-fill" style="width:${snap.prestige}%"></div></div>
            <span class="hud-val" style="color:var(--cyan)">${snap.prestige}</span>
            <span class="hud-label" style="color:var(--amber)">${rank}</span>
          </div>
        </div>
        <div class="hud-group interactive">
          <button type="button" class="icon-btn ${this.showFormulaModal ? 'active' : ''}" id="btn-formula" title="Formula Reference">? Formula</button>
          <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">${snap.muted ? 'Muted' : 'Audio On'}</button>
        </div>
      </div>

      <div class="workspace-grid">
        <div class="bench-column">
          <div class="artifact-dossier interactive">
            <div class="dossier-top">
              <span class="dossier-cat">CATALOG ${art.catalogNo}</span>
              <span class="dossier-dynasty-badge">Claimed: ${claimedDynasty.name}</span>
            </div>
            <h2 class="dossier-title">${art.title}</h2>
            <p class="dossier-meta">${art.material} — ${art.provenanceNote}</p>
          </div>

          <div class="bench-bottom-controls interactive">
            <button type="button" class="icon-btn ${snap.magnifierActive ? 'active' : ''}" id="btn-magnifier">
              ${snap.magnifierActive ? 'Loupe: ON' : 'Magnify Relic'}
            </button>
            <div class="bench-chip">
              C-14: <strong>${prog.spectrometerLocked ? `${art.c14Percent.toFixed(1)}%` : 'Pending'}</strong>
            </div>
            <div class="bench-chip">
              Date: <strong>${prog.computedCalendarYear !== null ? formatCalendarYear(prog.computedCalendarYear) : 'Unsolved'}</strong>
            </div>
          </div>
        </div>

        <aside class="workstation-panel interactive">
          <div class="step-tabs">
            <button type="button" class="step-tab ${snap.activeTab === 'spectrometer' ? 'active' : ''} ${prog.spectrometerLocked ? 'done' : ''}" data-tab="spectrometer">
              <span class="done-dot"></span>1. C-14
            </button>
            <button type="button" class="step-tab ${snap.activeTab === 'math' ? 'active' : ''} ${prog.mathStep >= 4 ? 'done' : ''}" data-tab="math">
              <span class="done-dot"></span>2. Math
            </button>
            <button type="button" class="step-tab ${snap.activeTab === 'pigment' ? 'active' : ''} ${prog.pigmentScanned ? 'done' : ''}" data-tab="pigment">
              <span class="done-dot"></span>3. Era &amp; Dye
            </button>
          </div>

          <div class="tab-body">${tabContentHtml}</div>
          <div class="verdict-footer">${verdictFooterHtml}</div>
        </aside>
      </div>
      ${formulaModalHtml}
    `;

    this.bindPlayingEvents(snap);

    if (snap.activeTab === 'spectrometer') {
      this.scopeCanvas = this.root.querySelector<HTMLCanvasElement>('#spec-scope-canvas');
      if (this.scopeCanvas) {
        this.drawOscilloscope(this.scopeCanvas, snap);
      }
    }
  }

  private renderSpectrometerTab(snap: UISnapshot): string {
    const prog = snap.progress;
    const resPct = Math.round(this.getResonance01(snap) * 100);
    const canLock =
      Math.abs(prog.sliderValue - snap.artifact.targetSliderValue) <= 3;

    return `
      <div class="scope-canvas-wrap">
        <canvas id="spec-scope-canvas" width="420" height="138"></canvas>
        <div class="scope-legend">
          <span style="color:var(--amber)">● Sample C-14 Decay</span>
          <span style="color:var(--cyan)">● Tunable Beam</span>
        </div>
      </div>

      <div class="scope-readout-row">
        <span class="hud-label">Spectrometer</span>
        <span class="hud-val" style="color:${prog.spectrometerLocked ? 'var(--emerald)' : 'var(--cyan)'}" data-res-val>
          ${
            prog.spectrometerLocked
              ? `LOCKED • ${snap.artifact.c14Percent.toFixed(1)}% C-14`
              : `Signal Match: ${resPct}%`
          }
        </span>
      </div>

      <div class="slider-controls">
        <button type="button" class="nudge-btn" id="btn-nudge-minus" ${prog.spectrometerLocked ? 'disabled' : ''}>−</button>
        <input
          type="range"
          min="5"
          max="95"
          step="1"
          value="${prog.sliderValue}"
          class="spec-slider"
          id="spec-slider-input"
          ${prog.spectrometerLocked ? 'disabled' : ''}
        />
        <button type="button" class="nudge-btn" id="btn-nudge-plus" ${prog.spectrometerLocked ? 'disabled' : ''}>+</button>
      </div>

      ${
        prog.spectrometerLocked
          ? `<button type="button" class="lock-btn locked" id="btn-goto-math">C-14 = ${snap.artifact.c14Percent.toFixed(1)}% MEASURED → SOLVE LOG DATE</button>`
          : `<button type="button" class="lock-btn" id="btn-lock-spec" data-lock-btn ${canLock ? '' : 'disabled'}>${
              canLock ? 'LOCK C-14 READING' : 'ALIGN CYAN WAVE TO AMBER SIGNAL'
            }</button>`
      }
    `;
  }

  private renderMathTab(snap: UISnapshot): string {
    const prog = snap.progress;
    const art = snap.artifact;

    if (!prog.spectrometerLocked) {
      return `
        <div class="math-formula-strip" style="text-align:center;padding:18px 12px">
          <div style="color:var(--amber);font-weight:700;margin-bottom:6px">C-14 Reading Required First</div>
          <div style="font-size:12px;color:var(--parchment-muted);margin-bottom:12px">
            Align the spectrometer beam on Step 1 to measure the sample’s remaining Carbon-14 percentage (N / N₀).
          </div>
          <button type="button" class="lock-btn" id="btn-back-spec">Open C-14 Spectrometer</button>
        </div>
      `;
    }

    const ratio = (art.c14Percent / 100).toFixed(3);
    const lnVal = Math.log(art.c14Percent / 100).toFixed(3);
    const ageBP = computeRadiocarbonAgeBP(art.c14Percent);
    const calYear = computeCalendarYear(art.c14Percent);

    const pills = [
      { label: '1. N/N₀', val: prog.mathStep > 0 ? ratio : '—' },
      { label: '2. ln()', val: prog.mathStep > 1 ? lnVal : '—' },
      { label: '3. Age BP', val: prog.mathStep > 2 ? `${ageBP}` : '—' },
      {
        label: '4. Year',
        val: prog.mathStep > 3 ? formatCalendarYear(calYear) : '—',
      },
    ];

    const pillsHtml = pills
      .map((p, i) => {
        const cls =
          i < prog.mathStep
            ? 'done'
            : i === prog.mathStep
              ? 'current'
              : '';
        return `<div class="math-slot-pill ${cls}"><div>${p.label}</div><strong>${p.val}</strong></div>`;
      })
      .join('');

    if (prog.mathStep >= 4) {
      return `
        <div class="math-slots-progress">${pillsHtml}</div>
        <div class="math-solved-box">
          <div class="hud-label" style="color:var(--emerald)">Radiocarbon Calendar Date Solved</div>
          <div class="math-solved-year">${formatCalendarYear(calYear)}</div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--parchment-muted);margin-bottom:10px">
            t = −5,730 × ln(${ratio}) ÷ ln(2) = ${ageBP.toLocaleString()} yr BP
          </div>
          <button type="button" class="lock-btn locked" id="btn-goto-pigment">Cross-Check Pigment &amp; Timeline →</button>
        </div>
      `;
    }

    const stepData = buildMathStepChoices(art, prog.mathStep);
    const cardsHtml = stepData.choices
      .map(
        (c, idx) => `
        <button type="button" class="math-card-btn" data-math-choice="${idx}">
          ${c.label}
        </button>
      `,
      )
      .join('');

    return `
      <div class="math-slots-progress">${pillsHtml}</div>
      <div class="math-formula-strip">
        <div>t = −5,730 × ln(N / N₀) ÷ ln(2) &nbsp;|&nbsp; N / N₀ = <span class="eq-highlight">${art.c14Percent.toFixed(1)}%</span></div>
        <div style="margin-top:4px;color:var(--amber)">Active Slot: <span class="eq-highlight">${stepData.equationSlot}</span></div>
      </div>
      <p class="math-prompt">${stepData.prompt}</p>
      <div class="math-cards-grid">${cardsHtml}</div>
      ${snap.mathHint ? `<div class="math-hint-box">${snap.mathHint}</div>` : ''}
    `;
  }

  private renderPigmentTimelineTab(snap: UISnapshot): string {
    const art = snap.artifact;
    const prog = snap.progress;
    const claimed = getDynastyById(art.claimedDynastyId);

    const pigmentHtml = prog.pigmentScanned
      ? `
        <div class="pigment-card">
          <div class="pigment-header">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="pigment-swatch" style="background:${art.pigment.swatchHex}"></span>
              <div>
                <strong style="font-size:15px;color:var(--parchment)">${art.pigment.name}</strong>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--parchment-muted)">${art.pigment.formula}</div>
              </div>
            </div>
            <span class="pigment-badge ${art.pigment.isSynthetic ? 'synthetic' : 'natural'}">
              ${art.pigment.isSynthetic ? 'SYNTHETIC' : 'HISTORICAL'}
            </span>
          </div>
          <div style="font-size:13px;color:var(--parchment);line-height:1.35;margin-bottom:4px">${art.pigment.eraNote}</div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--cyan)">
            Peaks: ${art.pigment.spectralPeaksNm.join('nm, ')}nm • ${art.pigment.microDescription}
          </div>
        </div>
      `
      : `
        <div class="pigment-card" style="text-align:center">
          <div style="font-size:13px;color:var(--parchment-muted);margin-bottom:8px">
            Run micro-Raman laser spectroscopy on the artifact’s pigment and patina sample.
          </div>
          <button type="button" class="lock-btn" id="btn-scan-pigment">RUN PIGMENT SPECTRUM SCAN</button>
        </div>
      `;

    // Interactive Silk Road Dynasty Timeline (-300 to 1950)
    const minY = -300;
    const maxY = 1950;
    const toPct = (y: number) =>
      Math.max(0, Math.min(100, ((y - minY) / (maxY - minY)) * 100));

    const barsHtml = SILK_ROAD_DYNASTIES.map((d, idx) => {
      const left = toPct(d.startYear);
      const right = toPct(d.endYear);
      const top = 16 + (idx % 4) * 18;
      const isClaimed = d.id === art.claimedDynastyId;
      return `
        <div
          class="dynasty-bar ${isClaimed ? 'claimed' : ''}"
          style="left:${left}%;width:${Math.max(6, right - left)}%;top:${top}px;background:${d.color}"
          title="${d.name}: ${formatDynastySpan(d)}"
        >${d.name.replace(' Dynasty', '').replace(' Empire', '').replace(' Era', '')}</div>
      `;
    }).join('');

    let pinHtml = '';
    let matchSummary = `<span style="color:var(--parchment-muted)">Solve Step 2 Log Math to plot the C-14 date pin.</span>`;

    if (prog.computedCalendarYear !== null) {
      const pinLeft = toPct(prog.computedCalendarYear);
      const matchesClaim = isYearInDynasty(
        prog.computedCalendarYear,
        art.claimedDynastyId,
      );
      pinHtml = `
        <div class="timeline-pin" style="left:${pinLeft}%">
          <div class="timeline-pin-label">${formatCalendarYear(prog.computedCalendarYear)}</div>
        </div>
      `;
      matchSummary = matchesClaim
        ? `<span style="color:var(--emerald);font-weight:700">✓ Date (${formatCalendarYear(prog.computedCalendarYear)}) matches ${claimed.name} (${formatDynastySpan(claimed)})</span>`
        : `<span style="color:#ff8080;font-weight:700">✕ Date Mismatch! ${formatCalendarYear(prog.computedCalendarYear)} falls outside ${claimed.name} (${formatDynastySpan(claimed)})</span>`;
    }

    return `
      ${pigmentHtml}
      <div class="timeline-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="hud-label">Silk Road Dynasty Timeline</span>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--amber)">Claimed: ${claimed.name} (${formatDynastySpan(claimed)})</span>
        </div>
        <div class="timeline-track">
          ${barsHtml}
          ${pinHtml}
        </div>
        <div class="timeline-axis">
          <span>300 BCE</span>
          <span>250 CE</span>
          <span>800 CE</span>
          <span>1350 CE</span>
          <span>1950 CE</span>
        </div>
        <div style="font-size:12px;margin-top:6px;line-height:1.35">${matchSummary}</div>
      </div>
    `;
  }

  private renderVerdictFooter(snap: UISnapshot): string {
    if (snap.lastVerdictResult) {
      const r = snap.lastVerdictResult;
      const isLast = snap.artifactIndex >= snap.totalArtifacts - 1;
      return `
        <div class="result-banner ${r.correct ? 'ok' : 'bad'}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--font-mono);font-size:13px;color:${
              r.correct ? 'var(--emerald)' : '#ff8e8e'
            }">${r.correct ? 'AUTHENTICATION ACCURATE' : 'AUDIT ERROR'} (${
              r.prestigeDelta >= 0 ? '+' : ''
            }${r.prestigeDelta} Prestige)</strong>
          </div>
          <div style="font-size:12.5px;line-height:1.35;color:var(--parchment)">${r.note}</div>
          <button type="button" class="primary-cta" style="padding:9px 18px;font-size:15px;min-height:42px;width:100%" id="btn-next-artifact">
            ${isLast ? 'View Final Audit Review' : 'Inspect Next Artifact →'}
          </button>
        </div>
      `;
    }

    if (this.showForgeryReasonPicker) {
      return `
        <div class="reason-picker">
          <div class="reason-picker-label">Select Primary Forgery Evidence:</div>
          <div class="reason-btn-row">
            <button type="button" class="reason-btn" id="btn-reason-date">Date Mismatch</button>
            <button type="button" class="reason-btn" id="btn-reason-pigment">Synthetic Pigment</button>
          </div>
          <button type="button" style="background:none;border:none;color:var(--parchment-muted);font-family:var(--font-mono);font-size:11px;cursor:pointer;padding:2px" id="btn-reason-cancel">Cancel</button>
        </div>
      `;
    }

    const art = snap.artifact;
    const prog = snap.progress;
    const claimed = getDynastyById(art.claimedDynastyId);
    const dateStatus =
      prog.computedCalendarYear === null
        ? { text: 'Unsolved', color: 'var(--parchment-muted)' }
        : isYearInDynasty(prog.computedCalendarYear, art.claimedDynastyId)
          ? {
              text: `${formatCalendarYear(prog.computedCalendarYear)} ✓`,
              color: 'var(--emerald)',
            }
          : {
              text: `${formatCalendarYear(prog.computedCalendarYear)} ✕`,
              color: '#ff8e8e',
            };

    const pigmentStatus = !prog.pigmentScanned
      ? { text: 'Unscanned', color: 'var(--parchment-muted)' }
      : art.pigment.isSynthetic
        ? { text: `${art.pigment.name} ✕`, color: '#ff8e8e' }
        : { text: `${art.pigment.name} ✓`, color: 'var(--emerald)' };

    const evidenceSummaryHtml = `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:2px">
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">C-14 Ratio</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${prog.spectrometerLocked ? 'var(--cyan)' : 'var(--parchment-muted)'}">${prog.spectrometerLocked ? `${art.c14Percent.toFixed(1)}%` : 'Pending'}</div>
        </div>
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">Vs ${claimed.name.split(' ')[0]}</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${dateStatus.color}">${dateStatus.text}</div>
        </div>
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">Pigment</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${pigmentStatus.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${pigmentStatus.text}</div>
        </div>
      </div>
    `;

    return `
      ${evidenceSummaryHtml}
      <div class="verdict-btn-row">
        <button type="button" class="verdict-btn authentic" id="btn-stamp-authentic">STAMP AUTHENTIC</button>
        <button type="button" class="verdict-btn forgery" id="btn-stamp-forgery">STAMP FORGERY</button>
      </div>
    `;
  }

  private renderFormulaModal(): string {
    return `
      <div class="modal-backdrop" id="formula-modal-bg">
        <div class="modal-card" style="max-width:460px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h3 style="margin:0;font-size:22px;color:var(--brass-bright)">Forensic Field Guide</h3>
            <button type="button" class="icon-btn" id="btn-close-formula">Close</button>
          </div>
          <div class="math-formula-strip" style="margin-bottom:12px">
            <div><strong style="color:var(--cyan)">Carbon-14 Half-Life:</strong> T½ = 5,730 years</div>
            <div style="margin-top:6px"><strong style="color:var(--cyan)">Decay Formula:</strong> t = −5,730 × ln(N / N₀) ÷ ln(2)</div>
            <div style="margin-top:6px"><strong style="color:var(--amber)">Constants:</strong> ln(2) ≈ 0.693 &nbsp;|&nbsp; −5,730 / ln(2) ≈ −8,267</div>
            <div style="margin-top:6px"><strong style="color:var(--emerald)">Calendar Date:</strong> Year = 1950 − t (negative = BCE)</div>
          </div>
          <p style="font-size:14px;line-height:1.45;color:var(--parchment-muted);margin:0">
            <strong>Watch for clever forgeries:</strong> Some forgers paint modern synthetic pigments (such as <em>Prussian Blue</em>, 1706 CE, or <em>Cadmium Yellow</em>, 1817 CE) onto genuinely ancient blank parchment! Always check <strong>both</strong> the C-14 timeline date and the pigment spectrum before stamping.
          </p>
        </div>
      </div>
    `;
  }

  private bindPlayingEvents(snap: UISnapshot): void {
    this.root.querySelector('#btn-formula')?.addEventListener('click', () => {
      this.showFormulaModal = !this.showFormulaModal;
      this.render(snap);
    });
    this.root
      .querySelector('#btn-close-formula')
      ?.addEventListener('click', () => {
        this.showFormulaModal = false;
        this.render(snap);
      });
    this.root
      .querySelector('#formula-modal-bg')
      ?.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).id === 'formula-modal-bg') {
          this.showFormulaModal = false;
          this.render(snap);
        }
      });

    this.root
      .querySelector('#btn-mute')
      ?.addEventListener('click', () => this.cb.onToggleMute());

    this.root
      .querySelector('#btn-magnifier')
      ?.addEventListener('click', () => this.cb.onToggleMagnifier());

    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as WorkstationTab;
        this.cb.onSelectTab(tab);
      });
    });

    // Spectrometer controls
    const slider =
      this.root.querySelector<HTMLInputElement>('#spec-slider-input');
    slider?.addEventListener('input', () => {
      this.cb.onSliderChange(Number(slider.value));
    });
    this.root
      .querySelector('#btn-nudge-minus')
      ?.addEventListener('click', () => {
        this.cb.onSliderChange(Math.max(5, snap.progress.sliderValue - 1));
      });
    this.root
      .querySelector('#btn-nudge-plus')
      ?.addEventListener('click', () => {
        this.cb.onSliderChange(Math.min(95, snap.progress.sliderValue + 1));
      });
    this.root
      .querySelector('#btn-lock-spec')
      ?.addEventListener('click', () => this.cb.onLockSpectrometer());
    this.root
      .querySelector('#btn-goto-math')
      ?.addEventListener('click', () => this.cb.onSelectTab('math'));
    this.root
      .querySelector('#btn-back-spec')
      ?.addEventListener('click', () => this.cb.onSelectTab('spectrometer'));

    // Math choice buttons
    if (
      snap.activeTab === 'math' &&
      snap.progress.spectrometerLocked &&
      snap.progress.mathStep < 4
    ) {
      const stepData = buildMathStepChoices(
        snap.artifact,
        snap.progress.mathStep,
      );
      this.root
        .querySelectorAll<HTMLButtonElement>('[data-math-choice]')
        .forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.mathChoice);
            const choice = stepData.choices[idx];
            if (!choice) return;
            if (!choice.isCorrect) {
              btn.classList.add('wrong');
              setTimeout(() => btn.classList.remove('wrong'), 350);
            }
            this.cb.onSelectMathChoice(choice.isCorrect, choice.hint);
          });
        });
    }

    this.root
      .querySelector('#btn-goto-pigment')
      ?.addEventListener('click', () => this.cb.onSelectTab('pigment'));

    // Pigment scan
    this.root
      .querySelector('#btn-scan-pigment')
      ?.addEventListener('click', () => this.cb.onScanPigment());

    // Verdict buttons
    this.root
      .querySelector('#btn-stamp-authentic')
      ?.addEventListener('click', () => this.cb.onSubmitVerdict('authentic'));

    this.root
      .querySelector('#btn-stamp-forgery')
      ?.addEventListener('click', () => {
        this.showForgeryReasonPicker = true;
        this.render(snap);
      });

    this.root
      .querySelector('#btn-reason-date')
      ?.addEventListener('click', () => {
        this.showForgeryReasonPicker = false;
        this.cb.onSubmitVerdict('forgery', 'date_mismatch');
      });

    this.root
      .querySelector('#btn-reason-pigment')
      ?.addEventListener('click', () => {
        this.showForgeryReasonPicker = false;
        this.cb.onSubmitVerdict('forgery', 'synthetic_pigment');
      });

    this.root
      .querySelector('#btn-reason-cancel')
      ?.addEventListener('click', () => {
        this.showForgeryReasonPicker = false;
        this.render(snap);
      });

    this.root
      .querySelector('#btn-next-artifact')
      ?.addEventListener('click', () => this.cb.onNextArtifact());
  }

  private drawOscilloscope(canvas: HTMLCanvasElement, snap: UISnapshot): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle dark oscilloscope grid
    ctx.strokeStyle = 'rgba(53, 226, 210, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const art = snap.artifact;
    const targetNorm = art.targetSliderValue / 100;
    const playerNorm = snap.progress.sliderValue / 100;
    const res = this.getResonance01(snap);

    const drawDecayWave = (
      norm: number,
      strokeStyle: string,
      glowColor: string,
      lineWidth: number,
    ) => {
      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();

      const decayK = 0.8 + norm * 2.2;
      const freq = art.waveFreq + (norm - targetNorm) * 6.5;

      for (let x = 0; x <= w; x += 3) {
        const u = x / w;
        const env = Math.exp(-decayK * u * 1.15);
        const carrier = Math.sin(
          u * Math.PI * 2 * freq + art.wavePhase + this.scopeAnimPhase,
        );
        const y = h * 0.84 - env * (h * 0.56) + carrier * env * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Amber sample signal
    drawDecayWave(targetNorm, '#f4a83b', '#f4a83b', 2.2);

    // Cyan tunable player beam (turns emerald when locked)
    const beamColor = snap.progress.spectrometerLocked
      ? '#3fd28a'
      : res > 0.88
        ? '#7efcf0'
        : '#35e2d2';
    drawDecayWave(playerNorm, beamColor, beamColor, 2.5);
  }
}

import { CANDIDATES, MAX_SAMPLE_SIZE, MIN_SAMPLE_SIZE, ROUNDS, SAMPLE_STEP, TUTORIAL_TIPS } from './data';
import { STRATUM_IDS, maxAffordableSampleSize } from './simulation';
import type {
  CallEvaluation,
  CandidateDispute,
  EditorialCall,
  PollSnapshot,
  RoundConfig,
  RoundRecord,
  SavedRecords,
  ScreenMode,
  StratumId,
} from './types';

export interface UIViewState {
  screen: ScreenMode;
  roundIndex: number;
  round: RoundConfig;
  credibility: number;
  budget: number;
  score: number;
  timeRemaining: number;
  snapshot: PollSnapshot;
  weights: Record<StratumId, number>;
  newsTriggered: boolean;
  tutorialDismissed: boolean;
  muted: boolean;
  records: RoundRecord[];
  lastEvaluation: CallEvaluation | null;
  activeDispute: CandidateDispute | null;
  disputeTimeRemaining: number;
  disputeResult: { won: boolean; message: string } | null;
  savedRecords: SavedRecords;
}

export interface UIHandlers {
  onStartGame: () => void;
  onRestartGame: () => void;
  onSampleSizeChange: (n: number) => void;
  onWeightChange: (stratumId: StratumId, value: number) => void;
  onResetWeights: () => void;
  onMakeCall: (call: EditorialCall) => void;
  onDisputeChoice: (optionId: string) => void;
  onNextRound: () => void;
  onToggleMute: () => void;
  onDismissTutorial: () => void;
}

export class StudioUI {
  private root: HTMLElement;
  private handlers: UIHandlers;
  private lastScreen: ScreenMode | null = null;
  private lastRoundId = -1;
  private lastNewsState = false;
  private lastDisputeResultKey = '';
  private lastTutorialDismissed = false;

  // Cached DOM refs for smooth 60Hz updates without rebuilding input elements while dragging
  private refs: Record<string, HTMLElement | null> = {};

  constructor(root: HTMLElement, handlers: UIHandlers) {
    this.root = root;
    this.handlers = handlers;
  }

  render(state: UIViewState, forceRebuild = false): void {
    const disputeKey = state.disputeResult
      ? `${state.disputeResult.won}:${state.disputeResult.message}`
      : '';
    const structureChanged =
      forceRebuild ||
      state.screen !== this.lastScreen ||
      state.round.id !== this.lastRoundId ||
      state.newsTriggered !== this.lastNewsState ||
      disputeKey !== this.lastDisputeResultKey ||
      state.tutorialDismissed !== this.lastTutorialDismissed;

    if (structureChanged) {
      this.lastScreen = state.screen;
      this.lastRoundId = state.round.id;
      this.lastNewsState = state.newsTriggered;
      this.lastDisputeResultKey = disputeKey;
      this.lastTutorialDismissed = state.tutorialDismissed;
      this.buildScreen(state);
    }

    if (state.screen === 'playing') {
      this.patchPlayingTelemetry(state);
    } else if (state.screen === 'dispute') {
      this.patchDisputeTimer(state);
    }
  }

  private buildScreen(state: UIViewState): void {
    this.refs = {};
    if (state.screen === 'title') {
      this.root.innerHTML = this.renderTitleHTML(state);
      this.root.querySelector('[data-action="start"]')?.addEventListener('click', () => {
        this.handlers.onStartGame();
      });
      this.root.querySelector('[data-action="mute"]')?.addEventListener('click', () => {
        this.handlers.onToggleMute();
      });
      return;
    }

    if (state.screen === 'gameover') {
      this.root.innerHTML = this.renderGameOverHTML(state);
      this.root.querySelector('[data-action="restart"]')?.addEventListener('click', () => {
        this.handlers.onRestartGame();
      });
      return;
    }

    // Playing, Dispute, or Feedback all share the live studio workspace shell
    this.root.innerHTML = `
      <div class="studio-shell">
        ${this.renderTopBarHTML(state)}
        <main class="studio-grid">
          ${this.renderLeftPanelHTML(state)}
          ${this.renderCenterPanelHTML(state)}
          ${this.renderRightPanelHTML(state)}
        </main>
        ${state.screen === 'dispute' && state.activeDispute ? this.renderDisputeModalHTML(state) : ''}
        ${state.screen === 'feedback' && state.lastEvaluation ? this.renderFeedbackModalHTML(state) : ''}
      </div>
    `;

    this.bindPlayingEvents();
    this.cachePlayingRefs();
  }

  private renderTitleHTML(state: UIViewState): string {
    const hasRecord = state.savedRecords.gamesCompleted > 0;
    return `
      <div class="title-overlay">
        <div class="title-topbar">
          <div class="live-badge"><span class="live-dot"></span>MERIDIAN CIVIC POLLING INSTITUTE</div>
          <button class="icon-btn" data-action="mute" aria-label="Toggle audio">
            ${state.muted ? 'AUDIO OFF' : 'AUDIO ON'}
          </button>
        </div>

        <div class="title-card">
          <div class="title-kicker">NONPARTISAN ELECTION ANALYTICS LAB</div>
          <h1 class="title-heading">STATISTICALLY TIED</h1>
          <p class="title-subtitle">
            Calibrate stratified samples, neutralize non-response bias, and report honest 95% confidence intervals before morning broadcast deadlines.
          </p>

          <div class="title-pillars">
            <div class="pillar">
              <div class="pillar-num">MoE ≈ 98 / √n</div>
              <div class="pillar-desc">Expand sample size <strong>n</strong> to narrow error bars</div>
            </div>
            <div class="pillar">
              <div class="pillar-num">WEIGHT STRATA</div>
              <div class="pillar-desc">Correct silent rural &amp; online cohort skew</div>
            </div>
            <div class="pillar">
              <div class="pillar-num">HONEST CALLS</div>
              <div class="pillar-desc">Flag Statistical Ties when intervals overlap</div>
            </div>
          </div>

          <div class="title-actions">
            <button class="primary-cta" data-action="start">LAUNCH POLLING DESK</button>
            ${
              hasRecord
                ? `<div class="record-pill">BEST SCORE: <span>${state.savedRecords.bestScore}</span> · BEST ACCURACY: <span>${state.savedRecords.bestAccuracyPct}%</span></div>`
                : `<div class="record-pill">6 REGIONS · VANCE (CIVIC UNITY) vs THORNE (REFORM COALITION)</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderTopBarHTML(state: UIViewState): string {
    const credColor =
      state.credibility >= 70 ? '#22d3ee' : state.credibility >= 45 ? '#f59e0b' : '#f43f5e';
    return `
      <header class="top-hud">
        <div class="hud-brand">
          <span class="live-dot"></span>
          <div class="hud-title-group">
            <span class="hud-brand-name">STATISTICALLY TIED</span>
            <span class="hud-day-badge">${state.round.dayLabel} · <strong>${state.round.regionName.toUpperCase()}</strong></span>
          </div>
        </div>

        <div class="hud-metrics">
          <div class="hud-stat">
            <span class="hud-label">CREDIBILITY</span>
            <div class="cred-wrap">
              <div class="cred-track">
                <div class="cred-fill" id="ref-cred-fill" style="width:${state.credibility}%;background:${credColor}"></div>
              </div>
              <span class="hud-val mono" id="ref-cred-val">${state.credibility}%</span>
            </div>
          </div>

          <div class="hud-stat">
            <span class="hud-label">BUDGET</span>
            <span class="hud-val mono accent-gold" id="ref-budget-val">$${state.budget.toLocaleString()}</span>
          </div>

          <div class="hud-stat">
            <span class="hud-label">SCORE</span>
            <span class="hud-val mono" id="ref-score-val">${state.score}</span>
          </div>

          <div class="hud-stat deadline-stat" id="ref-deadline-box">
            <span class="hud-label">DEADLINE</span>
            <span class="hud-val mono" id="ref-deadline-val">${Math.ceil(state.timeRemaining)}s</span>
          </div>

          <button class="icon-btn mute-btn" data-action="mute" aria-label="Toggle audio" id="ref-mute-btn">
            ${state.muted ? 'MUTED' : 'SOUND'}
          </button>
        </div>
      </header>
    `;
  }

  private renderLeftPanelHTML(state: UIViewState): string {
    const maxN = maxAffordableSampleSize(state.budget);
    const snap = state.snapshot;
    const dialsHTML = ROUNDS.map((r, idx) => {
      const rec = state.records.find((x) => x.roundId === r.id);
      const isActive = idx === state.roundIndex;
      let stroke = '#334155';
      let badge = r.regionCode;
      if (rec) {
        if (!rec.isAccurate) stroke = '#f43f5e';
        else if (rec.call === 'vance') stroke = '#22d3ee';
        else if (rec.call === 'thorne') stroke = '#f59e0b';
        else stroke = '#a78bfa';
      } else if (isActive) {
        stroke = '#38bdf8';
      }
      const dashOffset = rec ? 0 : isActive ? 28 : 88;
      return `
        <div class="region-dial ${isActive ? 'active' : ''} ${rec ? 'done' : ''}" title="${r.regionName}">
          <svg viewBox="0 0 40 40" class="dial-svg">
            <circle cx="20" cy="20" r="15" class="dial-bg" />
            <circle cx="20" cy="20" r="15" class="dial-ring" style="stroke:${stroke};stroke-dashoffset:${dashOffset}" />
          </svg>
          <span class="dial-code mono">${badge}</span>
        </div>
      `;
    }).join('');

    const presets = [100, 400, 900, 1600, 2500];

    return `
      <section class="panel panel-left">
        <div class="panel-header">
          <span class="panel-title">REGION DIALS</span>
          <span class="panel-sub mono">${state.roundIndex + 1}/${ROUNDS.length}</span>
        </div>
        <div class="dials-row">${dialsHTML}</div>
        <p class="region-briefing">${state.round.briefing}</p>

        <div class="divider"></div>

        <div class="panel-header">
          <span class="panel-title">SAMPLE SIZE (n)</span>
          <span class="panel-sub mono accent-cyan" id="ref-n-readout">n = ${snap.sampleSize}</span>
        </div>

        <div class="moe-kpi-row">
          <div class="kpi-box">
            <span class="kpi-label">95% MoE</span>
            <span class="kpi-value mono" id="ref-moe-val">±${snap.moe.toFixed(1)}%</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">WAVE COST</span>
            <span class="kpi-value mono accent-gold" id="ref-cost-val">$${snap.sampleCost}</span>
          </div>
        </div>

        <div class="slider-wrap">
          <input
            type="range"
            id="ref-n-slider"
            class="studio-slider cyan-slider"
            min="${MIN_SAMPLE_SIZE}"
            max="${MAX_SAMPLE_SIZE}"
            step="${SAMPLE_STEP}"
            value="${snap.sampleSize}"
            aria-label="Sample size n"
          />
          <div class="slider-ticks mono">
            <span>100 (±9.8%)</span>
            <span>900 (±3.3%)</span>
            <span>2500 (±2.0%)</span>
          </div>
        </div>

        <div class="preset-row">
          ${presets
            .map(
              (n) => `
            <button
              class="preset-chip mono ${snap.sampleSize === n ? 'active' : ''}"
              data-preset-n="${n}"
              ${n > maxN ? 'disabled' : ''}
            >${n}</button>
          `
            )
            .join('')}
        </div>

        <div class="divider"></div>

        <div class="panel-header">
          <span class="panel-title">COHORT RESPONSE RATES</span>
          <span class="panel-sub mono">PHONE vs ONLINE</span>
        </div>
        <div class="channel-bars">
          <div class="channel-row">
            <div class="channel-meta">
              <span>Phone Landline/Cell</span>
              <span class="mono" id="ref-phone-resp">${snap.avgPhoneRespPct.toFixed(0)}%</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill phone-fill" id="ref-phone-bar" style="width:${snap.avgPhoneRespPct}%"></div>
            </div>
          </div>
          <div class="channel-row">
            <div class="channel-meta">
              <span>Online Digital Panel</span>
              <span class="mono" id="ref-online-resp">${snap.avgOnlineRespPct.toFixed(0)}%</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill online-fill" id="ref-online-bar" style="width:${snap.avgOnlineRespPct}%"></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  private renderCenterPanelHTML(state: UIViewState): string {
    const snap = state.snapshot;
    const showNews = state.newsTriggered && state.round.breakingNews;
    const showTutorial = state.round.id === 1 && !state.tutorialDismissed;

    return `
      <section class="panel panel-center">
        ${
          showNews && state.round.breakingNews
            ? `
          <div class="breaking-banner">
            <span class="breaking-tag">${state.round.breakingNews.tag}</span>
            <div class="breaking-text">
              <strong>${state.round.breakingNews.headline}</strong> — ${state.round.breakingNews.detail}
            </div>
          </div>
        `
            : ''
        }

        ${
          showTutorial
            ? `
          <div class="tutorial-banner">
            <div class="tutorial-body">
              <div class="tutorial-title">QUICK-START LAB GUIDE</div>
              <div class="tutorial-steps">
                ${TUTORIAL_TIPS.map((t) => `<span>${t}</span>`).join('')}
              </div>
            </div>
            <button class="dismiss-btn" data-action="dismiss-tutorial">GOT IT</button>
          </div>
        `
            : ''
        }

        <div class="panel-header">
          <span class="panel-title">95% CONFIDENCE INTERVAL ARENA</span>
          <span class="ci-status-pill mono ${snap.ciOverlap ? 'overlap' : 'separated'}" id="ref-ci-pill">
            ${snap.ciOverlap ? 'INTERVALS OVERLAP' : 'INTERVALS SEPARATED'}
          </span>
        </div>

        <div class="ci-arena">
          <div class="ci-scale mono">
            <span>30%</span>
            <span>40%</span>
            <span class="scale-mid">50%</span>
            <span>60%</span>
            <span>70%</span>
          </div>

          <div class="ci-chart-area">
            <div class="ci-midline"></div>
            <div class="ci-overlap-band" id="ref-overlap-band"></div>

            <!-- Candidate A: Elena Vance -->
            <div class="ci-candidate-row">
              <div class="ci-cand-header">
                <div class="cand-ident">
                  <span class="cand-swatch" style="background:${CANDIDATES.vance.color}"></span>
                  <span class="cand-name">${CANDIDATES.vance.name}</span>
                  <span class="cand-party">${CANDIDATES.vance.party}</span>
                </div>
                <div class="cand-numbers mono">
                  <span class="cand-pct accent-cyan" id="ref-vance-pct">${snap.weightedVancePct.toFixed(1)}%</span>
                  <span class="cand-range" id="ref-vance-range">[${snap.vanceCI[0].toFixed(1)}% – ${snap.vanceCI[1].toFixed(1)}%]</span>
                </div>
              </div>
              <div class="ci-track">
                <div class="ci-raw-marker vance-raw" id="ref-vance-raw" title="Raw Unweighted Estimate"></div>
                <div class="ci-bar vance-bar" id="ref-vance-bar">
                  <span class="ci-cap left"></span>
                  <span class="ci-dot"></span>
                  <span class="ci-cap right"></span>
                </div>
              </div>
            </div>

            <!-- Candidate B: Marcus Thorne -->
            <div class="ci-candidate-row">
              <div class="ci-cand-header">
                <div class="cand-ident">
                  <span class="cand-swatch" style="background:${CANDIDATES.thorne.color}"></span>
                  <span class="cand-name">${CANDIDATES.thorne.name}</span>
                  <span class="cand-party">${CANDIDATES.thorne.party}</span>
                </div>
                <div class="cand-numbers mono">
                  <span class="cand-pct accent-gold" id="ref-thorne-pct">${snap.weightedThornePct.toFixed(1)}%</span>
                  <span class="cand-range" id="ref-thorne-range">[${snap.thorneCI[0].toFixed(1)}% – ${snap.thorneCI[1].toFixed(1)}%]</span>
                </div>
              </div>
              <div class="ci-track">
                <div class="ci-raw-marker thorne-raw" id="ref-thorne-raw" title="Raw Unweighted Estimate"></div>
                <div class="ci-bar thorne-bar" id="ref-thorne-bar">
                  <span class="ci-cap left"></span>
                  <span class="ci-dot"></span>
                  <span class="ci-cap right"></span>
                </div>
              </div>
            </div>
          </div>

          <div class="ci-legend">
            <span><i class="legend-diamond"></i> Raw Unweighted</span>
            <span><i class="legend-bar"></i> Weighted 95% CI (±MoE)</span>
            <span class="mono" id="ref-raw-vs-weighted">
              RAW: ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%
            </span>
          </div>
        </div>

        <div class="editorial-desk">
          <div class="desk-label">EDITORIAL CALL · LOCK &amp; PUBLISH BEFORE DEADLINE</div>
          <div class="call-buttons">
            <button class="call-btn call-vance" data-call="vance">
              <span class="call-key mono">1</span>
              <span class="call-main">CALL: VANCE</span>
              <span class="call-sub">Civic Unity</span>
            </button>
            <button class="call-btn call-tie" data-call="tie">
              <span class="call-key mono">2</span>
              <span class="call-main">STATISTICAL TIE</span>
              <span class="call-sub">Overlapping CIs</span>
            </button>
            <button class="call-btn call-thorne" data-call="thorne">
              <span class="call-key mono">3</span>
              <span class="call-main">CALL: THORNE</span>
              <span class="call-sub">Reform Coalition</span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  private renderRightPanelHTML(state: UIViewState): string {
    const snap = state.snapshot;
    const strataHTML = STRATUM_IDS.map((id) => {
      const m = snap.strata[id];
      return `
        <div class="stratum-card" id="ref-stratum-card-${id}">
          <div class="stratum-top">
            <div class="stratum-title-wrap">
              <span class="stratum-name">${m.label}</span>
              <span class="stratum-status ${m.status}" id="ref-st-status-${id}">
                ${m.status === 'balanced' ? 'BALANCED' : m.status === 'under' ? 'UNDER-WEIGHTED' : 'OVER-WEIGHTED'}
              </span>
            </div>
            <span class="stratum-mult mono" id="ref-st-mult-${id}">${m.weightMultiplier.toFixed(2)}×</span>
          </div>

          <div class="stratum-numbers mono">
            <span>Census: <strong>${m.censusPct.toFixed(0)}%</strong></span>
            <span>Raw: <strong id="ref-st-raw-${id}">${m.rawSamplePct.toFixed(0)}%</strong></span>
            <span>Weighted: <strong class="accent-cyan" id="ref-st-w-${id}">${m.weightedPct.toFixed(1)}%</strong></span>
          </div>

          <div class="gauge-track">
            <div class="gauge-raw" id="ref-st-rawbar-${id}" style="width:${Math.min(100, m.rawSamplePct * 1.4)}%"></div>
            <div class="gauge-weighted" id="ref-st-wbar-${id}" style="width:${Math.min(100, m.weightedPct * 1.4)}%"></div>
            <div class="gauge-target-pin" style="left:${Math.min(96, m.censusPct * 1.4)}%" title="Census Target ${m.censusPct.toFixed(0)}%"></div>
          </div>

          <input
            type="range"
            class="studio-slider weight-slider"
            data-stratum="${id}"
            id="ref-st-slider-${id}"
            min="0.30"
            max="3.50"
            step="0.05"
            value="${m.weightMultiplier.toFixed(2)}"
            aria-label="${m.label} weight multiplier"
          />

          <div class="stratum-resp mono">
            <span>Phone: <strong id="ref-st-phone-${id}">${m.phoneRespPct.toFixed(0)}%</strong></span>
            <span>Online: <strong id="ref-st-online-${id}">${m.onlineRespPct.toFixed(0)}%</strong></span>
          </div>
        </div>
      `;
    }).join('');

    return `
      <section class="panel panel-right">
        <div class="panel-header">
          <span class="panel-title">DEMOGRAPHIC WEIGHTING</span>
          <button class="reset-btn mono" data-action="reset-weights">RESET 1.0×</button>
        </div>

        <div class="bias-banner ${snap.biasLevel}" id="ref-bias-banner">
          <span class="bias-label">NON-RESPONSE BIAS</span>
          <span class="bias-value mono" id="ref-bias-val">${snap.biasPp.toFixed(1)} pp · ${snap.biasLevel.toUpperCase()}</span>
        </div>

        <div class="strata-list">${strataHTML}</div>
      </section>
    `;
  }

  private renderDisputeModalHTML(state: UIViewState): string {
    const dispute = state.activeDispute;
    if (!dispute) return '';
    const snap = state.snapshot;
    const accent = dispute.challenger === 'vance' ? CANDIDATES.vance.color : CANDIDATES.thorne.color;

    if (state.disputeResult) {
      return `
        <div class="modal-backdrop">
          <div class="modal-card dispute-card">
            <div class="modal-kicker ${state.disputeResult.won ? 'good' : 'bad'}">
              ${state.disputeResult.won ? 'LIVE FACT-CHECK VERIFIED · +10 CREDIBILITY' : 'FACT-CHECK MISSED · -8 CREDIBILITY'}
            </div>
            <p class="dispute-result-msg">${state.disputeResult.message}</p>
            <button class="primary-cta" data-action="next-round">VIEW ROUND REPORT</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop">
        <div class="modal-card dispute-card">
          <div class="dispute-header">
            <span class="breaking-tag">LIVE CANDIDATE DISPUTE</span>
            <span class="dispute-timer mono" id="ref-dispute-timer">${Math.ceil(state.disputeTimeRemaining)}s</span>
          </div>
          <div class="dispute-speaker" style="color:${accent}">${dispute.challengerTitle}</div>
          <blockquote class="dispute-quote">${dispute.quote}</blockquote>
          <div class="dispute-prompt">Select the methodology evidence that defends your studio’s report:</div>
          <div class="dispute-options">
            ${dispute.options
              .map(
                (opt) => `
              <button class="dispute-opt-btn" data-dispute-opt="${opt.id}">
                <div class="opt-top">
                  <span class="opt-title">${opt.title}</span>
                  <span class="opt-badge mono">${opt.metricLabel}</span>
                </div>
                <div class="opt-value mono">${opt.metricValue(snap)}</div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderFeedbackModalHTML(state: UIViewState): string {
    const ev = state.lastEvaluation;
    if (!ev) return '';
    const snap = ev.snapshot;
    const isGood = ev.isAccurate;
    const isLastRound = state.roundIndex >= ROUNDS.length - 1;
    const credSign = ev.credibilityDelta >= 0 ? '+' : '';

    return `
      <div class="modal-backdrop">
        <div class="modal-card feedback-card">
          <div class="modal-kicker ${isGood ? 'good' : 'bad'}">${ev.headline}</div>
          <p class="feedback-summary">${ev.summary}</p>

          <div class="feedback-compare">
            <div class="compare-col">
              <div class="compare-label">YOUR WEIGHTED ESTIMATE</div>
              <div class="compare-vals mono">
                <span class="accent-cyan">Vance ${snap.weightedVancePct.toFixed(1)}%</span>
                <span class="accent-gold">Thorne ${snap.weightedThornePct.toFixed(1)}%</span>
              </div>
              <div class="compare-sub mono">n = ${snap.sampleSize} · MoE ±${snap.moe.toFixed(1)}% · Bias ${snap.biasPp.toFixed(1)}pp</div>
            </div>
            <div class="compare-col">
              <div class="compare-label">TRUE ELECTORATE RESULT</div>
              <div class="compare-vals mono">
                <span class="accent-cyan">Vance ${snap.trueVancePct.toFixed(1)}%</span>
                <span class="accent-gold">Thorne ${snap.trueThornePct.toFixed(1)}%</span>
              </div>
              <div class="compare-sub mono">Raw Unweighted was ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%</div>
            </div>
          </div>

          <div class="feedback-deltas mono">
            <span class="${ev.credibilityDelta >= 0 ? 'good' : 'bad'}">CREDIBILITY ${credSign}${ev.credibilityDelta}%</span>
            <span class="accent-gold">SCORE +${ev.scoreDelta}</span>
          </div>

          <button class="primary-cta" data-action="next-round">
            ${isLastRound ? 'VIEW ELECTION NIGHT SUMMARY' : `ADVANCE TO ${ROUNDS[state.roundIndex + 1].regionName.toUpperCase()}`}
          </button>
        </div>
      </div>
    `;
  }

  private renderGameOverHTML(state: UIViewState): string {
    const total = state.records.length;
    const accurate = state.records.filter((r) => r.isAccurate).length;
    const accPct = total > 0 ? Math.round((accurate / total) * 100) : 0;

    let letter = 'C';
    if (accPct >= 95 && state.credibility >= 85) letter = 'A+';
    else if (accPct >= 80 && state.credibility >= 70) letter = 'A';
    else if (accPct >= 65 && state.credibility >= 55) letter = 'B';
    else if (accPct < 45 || state.credibility < 35) letter = 'D';

    return `
      <div class="summary-overlay">
        <div class="summary-card">
          <div class="title-kicker">ELECTION NIGHT FINAL AUDIT</div>
          <div class="summary-hero">
            <div class="grade-badge">${letter}</div>
            <div class="summary-hero-stats">
              <h2 class="summary-title">EDITORIAL ACCURACY REPORT</h2>
              <div class="summary-kpis mono">
                <div><span>SCORE</span><strong>${state.score}</strong></div>
                <div><span>ACCURATE CALLS</span><strong>${accurate}/${total} (${accPct}%)</strong></div>
                <div><span>CREDIBILITY</span><strong>${state.credibility}%</strong></div>
                <div><span>BEST SCORE</span><strong class="accent-gold">${state.savedRecords.bestScore}</strong></div>
              </div>
            </div>
          </div>

          <div class="summary-table">
            ${state.records
              .map(
                (r) => `
              <div class="summary-row">
                <span class="row-region">${r.regionName}</span>
                <span class="row-call mono">${r.call === 'tie' ? 'STATISTICAL TIE' : r.call === 'timeout' ? 'MISSED' : `CALL: ${r.call.toUpperCase()}`}</span>
                <span class="row-est mono">Est ${r.weightedVancePct.toFixed(1)}% vs True ${r.trueVancePct.toFixed(1)}%</span>
                <span class="row-badge ${r.isAccurate ? 'good' : 'bad'} mono">${r.isAccurate ? 'VERIFIED' : 'MISS'}</span>
              </div>
            `
              )
              .join('')}
          </div>

          <button class="primary-cta" data-action="restart">PLAY AGAIN</button>
        </div>
      </div>
    `;
  }

  private bindPlayingEvents(): void {
    this.root.querySelector('[data-action="mute"]')?.addEventListener('click', () => {
      this.handlers.onToggleMute();
    });
    this.root.querySelector('[data-action="reset-weights"]')?.addEventListener('click', () => {
      this.handlers.onResetWeights();
    });
    this.root.querySelector('[data-action="dismiss-tutorial"]')?.addEventListener('click', () => {
      this.handlers.onDismissTutorial();
    });
    this.root.querySelector('[data-action="next-round"]')?.addEventListener('click', () => {
      this.handlers.onNextRound();
    });

    const nSlider = this.root.querySelector('#ref-n-slider') as HTMLInputElement | null;
    nSlider?.addEventListener('input', () => {
      this.handlers.onSampleSizeChange(Number(nSlider.value));
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-preset-n]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.presetN);
        if (Number.isFinite(val)) this.handlers.onSampleSizeChange(val);
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-stratum]').forEach((input) => {
      input.addEventListener('input', () => {
        const id = input.dataset.stratum as StratumId;
        this.handlers.onWeightChange(id, Number(input.value));
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-call]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const call = btn.dataset.call as EditorialCall;
        this.handlers.onMakeCall(call);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-dispute-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = btn.dataset.disputeOpt;
        if (optId) this.handlers.onDisputeChoice(optId);
      });
    });
  }

  private cachePlayingRefs(): void {
    const ids = [
      'ref-cred-fill',
      'ref-cred-val',
      'ref-budget-val',
      'ref-score-val',
      'ref-deadline-box',
      'ref-deadline-val',
      'ref-mute-btn',
      'ref-n-readout',
      'ref-moe-val',
      'ref-cost-val',
      'ref-n-slider',
      'ref-phone-resp',
      'ref-phone-bar',
      'ref-online-resp',
      'ref-online-bar',
      'ref-ci-pill',
      'ref-overlap-band',
      'ref-vance-pct',
      'ref-vance-range',
      'ref-vance-raw',
      'ref-vance-bar',
      'ref-thorne-pct',
      'ref-thorne-range',
      'ref-thorne-raw',
      'ref-thorne-bar',
      'ref-raw-vs-weighted',
      'ref-bias-banner',
      'ref-bias-val',
    ];
    for (const id of ids) {
      this.refs[id] = this.root.querySelector(`#${id}`);
    }
    for (const s of STRATUM_IDS) {
      for (const prefix of [
        'ref-st-status-',
        'ref-st-mult-',
        'ref-st-raw-',
        'ref-st-w-',
        'ref-st-rawbar-',
        'ref-st-wbar-',
        'ref-st-slider-',
        'ref-st-phone-',
        'ref-st-online-',
      ]) {
        const key = `${prefix}${s}`;
        this.refs[key] = this.root.querySelector(`#${key}`);
      }
    }
  }

  private patchPlayingTelemetry(state: UIViewState): void {
    const snap = state.snapshot;
    const maxN = maxAffordableSampleSize(state.budget);

    // Top HUD
    const credFill = this.refs['ref-cred-fill'];
    if (credFill) {
      credFill.style.width = `${state.credibility}%`;
      credFill.style.background =
        state.credibility >= 70 ? '#22d3ee' : state.credibility >= 45 ? '#f59e0b' : '#f43f5e';
    }
    this.setText('ref-cred-val', `${state.credibility}%`);
    this.setText('ref-budget-val', `$${state.budget.toLocaleString()}`);
    this.setText('ref-score-val', `${state.score}`);
    this.setText('ref-deadline-val', `${Math.ceil(state.timeRemaining)}s`);
    this.setText('ref-mute-btn', state.muted ? 'MUTED' : 'SOUND');

    const deadlineBox = this.refs['ref-deadline-box'];
    if (deadlineBox) {
      deadlineBox.classList.toggle('urgent', state.timeRemaining <= 10);
    }

    // Left panel sample size & channels
    this.setText('ref-n-readout', `n = ${snap.sampleSize}`);
    this.setText('ref-moe-val', `±${snap.moe.toFixed(1)}%`);
    this.setText('ref-cost-val', `$${snap.sampleCost}`);
    const nSlider = this.refs['ref-n-slider'] as HTMLInputElement | null;
    if (nSlider && Number(nSlider.value) !== snap.sampleSize) {
      nSlider.value = String(snap.sampleSize);
    }
    this.root.querySelectorAll<HTMLButtonElement>('[data-preset-n]').forEach((btn) => {
      const n = Number(btn.dataset.presetN);
      btn.classList.toggle('active', n === snap.sampleSize);
      btn.disabled = n > maxN;
    });

    this.setText('ref-phone-resp', `${snap.avgPhoneRespPct.toFixed(0)}%`);
    this.setText('ref-online-resp', `${snap.avgOnlineRespPct.toFixed(0)}%`);
    const phoneBar = this.refs['ref-phone-bar'];
    if (phoneBar) phoneBar.style.width = `${snap.avgPhoneRespPct}%`;
    const onlineBar = this.refs['ref-online-bar'];
    if (onlineBar) onlineBar.style.width = `${snap.avgOnlineRespPct}%`;

    // Center panel Confidence Intervals (mapped to 30%..70% axis)
    const toAxisPct = (v: number) => Math.max(0, Math.min(100, ((v - 30) / 40) * 100));

    const pill = this.refs['ref-ci-pill'];
    if (pill) {
      pill.textContent = snap.ciOverlap ? 'INTERVALS OVERLAP' : 'INTERVALS SEPARATED';
      pill.className = `ci-status-pill mono ${snap.ciOverlap ? 'overlap' : 'separated'}`;
    }

    this.setText('ref-vance-pct', `${snap.weightedVancePct.toFixed(1)}%`);
    this.setText('ref-vance-range', `[${snap.vanceCI[0].toFixed(1)}% – ${snap.vanceCI[1].toFixed(1)}%]`);
    this.setText('ref-thorne-pct', `${snap.weightedThornePct.toFixed(1)}%`);
    this.setText('ref-thorne-range', `[${snap.thorneCI[0].toFixed(1)}% – ${snap.thorneCI[1].toFixed(1)}%]`);
    this.setText(
      'ref-raw-vs-weighted',
      `RAW: ${snap.rawVancePct.toFixed(1)}% / ${snap.rawThornePct.toFixed(1)}%`
    );

    const vBar = this.refs['ref-vance-bar'];
    if (vBar) {
      const left = toAxisPct(snap.vanceCI[0]);
      const right = toAxisPct(snap.vanceCI[1]);
      vBar.style.left = `${left}%`;
      vBar.style.width = `${Math.max(1.5, right - left)}%`;
    }
    const tBar = this.refs['ref-thorne-bar'];
    if (tBar) {
      const left = toAxisPct(snap.thorneCI[0]);
      const right = toAxisPct(snap.thorneCI[1]);
      tBar.style.left = `${left}%`;
      tBar.style.width = `${Math.max(1.5, right - left)}%`;
    }

    const vRaw = this.refs['ref-vance-raw'];
    if (vRaw) vRaw.style.left = `${toAxisPct(snap.rawVancePct)}%`;
    const tRaw = this.refs['ref-thorne-raw'];
    if (tRaw) tRaw.style.left = `${toAxisPct(snap.rawThornePct)}%`;

    const overlapBand = this.refs['ref-overlap-band'];
    if (overlapBand) {
      if (snap.ciOverlap && snap.overlapRange) {
        const left = toAxisPct(snap.overlapRange[0]);
        const right = toAxisPct(snap.overlapRange[1]);
        overlapBand.style.display = 'block';
        overlapBand.style.left = `${left}%`;
        overlapBand.style.width = `${Math.max(0.8, right - left)}%`;
      } else {
        overlapBand.style.display = 'none';
      }
    }

    // Right panel weighting gauges
    const biasBanner = this.refs['ref-bias-banner'];
    if (biasBanner) biasBanner.className = `bias-banner ${snap.biasLevel}`;
    this.setText('ref-bias-val', `${snap.biasPp.toFixed(1)} pp · ${snap.biasLevel.toUpperCase()}`);

    for (const id of STRATUM_IDS) {
      const m = snap.strata[id];
      const statusEl = this.refs[`ref-st-status-${id}`];
      if (statusEl) {
        statusEl.className = `stratum-status ${m.status}`;
        statusEl.textContent =
          m.status === 'balanced'
            ? 'BALANCED'
            : m.status === 'under'
              ? 'UNDER-WEIGHTED'
              : 'OVER-WEIGHTED';
      }
      this.setText(`ref-st-mult-${id}`, `${m.weightMultiplier.toFixed(2)}×`);
      this.setText(`ref-st-raw-${id}`, `${m.rawSamplePct.toFixed(0)}%`);
      this.setText(`ref-st-w-${id}`, `${m.weightedPct.toFixed(1)}%`);
      this.setText(`ref-st-phone-${id}`, `${m.phoneRespPct.toFixed(0)}%`);
      this.setText(`ref-st-online-${id}`, `${m.onlineRespPct.toFixed(0)}%`);

      const rawBar = this.refs[`ref-st-rawbar-${id}`];
      if (rawBar) rawBar.style.width = `${Math.min(100, m.rawSamplePct * 1.4)}%`;
      const wBar = this.refs[`ref-st-wbar-${id}`];
      if (wBar) wBar.style.width = `${Math.min(100, m.weightedPct * 1.4)}%`;
      const slider = this.refs[`ref-st-slider-${id}`] as HTMLInputElement | null;
      if (slider && Math.abs(Number(slider.value) - m.weightMultiplier) > 0.001) {
        slider.value = m.weightMultiplier.toFixed(2);
      }
    }
  }

  private patchDisputeTimer(state: UIViewState): void {
    const el = this.root.querySelector('#ref-dispute-timer');
    if (el) {
      el.textContent = `${Math.ceil(state.disputeTimeRemaining)}s`;
    }
  }

  private setText(refKey: string, text: string): void {
    const el = this.refs[refKey];
    if (el && el.textContent !== text) {
      el.textContent = text;
    }
  }
}

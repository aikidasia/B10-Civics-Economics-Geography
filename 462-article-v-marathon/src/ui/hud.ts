import {
  ArticleVSimulation,
  COST_COMPROMISE,
  COST_COUNTER,
  COST_LOBBY_BLOC,
  COST_LOBBY_STATE,
  HOUSE_THRESHOLD,
  HOUSE_TOTAL,
  RATIFY_THRESHOLD,
  SENATE_THRESHOLD,
  SENATE_TOTAL,
  STATES_TOTAL,
} from '../engine/simulation';
import { BlocTag } from '../types';
import { CivicAudio } from '../engine/audio';

const ARCH_LENGTH = 145; // Matches SVG path arc length for r=46 semicircle (pi * 46 ~= 144.5)

export class HudController {
  private sim: ArticleVSimulation;
  private audio: CivicAudio;

  private hudLayer = document.getElementById('hud-layer')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;

  private phasePill = document.getElementById('phase-pill')!;
  private capBarFill = document.getElementById('cap-bar-fill')!;
  private capVal = document.getElementById('cap-val')!;

  private archHouse = document.getElementById('arch-house')!;
  private archHouseFill = document.getElementById('arch-house-fill')!;
  private houseCount = document.getElementById('house-count')!;

  private archSenate = document.getElementById('arch-senate')!;
  private archSenateFill = document.getElementById('arch-senate-fill')!;
  private senateCount = document.getElementById('senate-count')!;

  private archStates = document.getElementById('arch-states')!;
  private archStatesFill = document.getElementById('arch-states-fill')!;
  private statesCount = document.getElementById('states-count')!;

  private sunsetBox = document.getElementById('sunset-box')!;
  private sunsetVal = document.getElementById('sunset-val')!;

  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnScrollToggle = document.getElementById('btn-scroll-toggle') as HTMLButtonElement;
  private btnScrollClose = document.getElementById('btn-scroll-close') as HTMLButtonElement;
  private parchmentScroll = document.getElementById('parchment-scroll')!;

  private clausesList = document.getElementById('clauses-list')!;
  private blocSummary = document.getElementById('bloc-summary')!;

  private lobbyAlert = document.getElementById('lobby-alert')!;
  private lobbyTimer = document.getElementById('lobby-timer')!;
  private lobbyTitle = document.getElementById('lobby-title')!;
  private lobbyDesc = document.getElementById('lobby-desc')!;
  private btnAlertCompromise = document.getElementById('btn-alert-compromise') as HTMLButtonElement;
  private btnAlertCounter = document.getElementById('btn-alert-counter') as HTMLButtonElement;

  private inspCode = document.getElementById('insp-code')!;
  private inspName = document.getElementById('insp-name')!;
  private inspTags = document.getElementById('insp-tags')!;
  private inspPct = document.getElementById('insp-pct')!;
  private inspSeats = document.getElementById('insp-seats')!;
  private btnLobbyState = document.getElementById('btn-lobby-state') as HTMLButtonElement;

  private btnCounter = document.getElementById('btn-counter') as HTMLButtonElement;
  private btnCompromise = document.getElementById('btn-compromise') as HTMLButtonElement;
  private blocButtons: HTMLButtonElement[] = [];

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private gameoverSeal = document.getElementById('gameover-seal') as HTMLImageElement;
  private gameoverEyebrow = document.getElementById('gameover-eyebrow')!;
  private gameoverTitle = document.getElementById('gameover-title')!;
  private gameoverDesc = document.getElementById('gameover-desc')!;
  private goStates = document.getElementById('go-states')!;
  private goCongress = document.getElementById('go-congress')!;
  private goTime = document.getElementById('go-time')!;
  private goScore = document.getElementById('go-score')!;

  private lastClauseSignature = '';

  onStartGame?: () => void;

  constructor(sim: ArticleVSimulation, audio: CivicAudio) {
    this.sim = sim;
    this.audio = audio;
    this.blocButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.btn-bloc'));
    this.bindControls();
    this.renderClauses();
    this.sync();
  }

  private bindControls(): void {
    const startHandler = () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('stamp');
      this.onStartGame?.();
    };

    this.btnStart.addEventListener('click', startHandler);
    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.onStartGame?.();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.play('click');
      this.sim.speedMultiplier = this.sim.speedMultiplier === 1 ? 2 : 1;
      this.btnSpeed.textContent = `${this.sim.speedMultiplier}×`;
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.play('click');
      this.sim.paused = !this.sim.paused;
      this.btnPause.textContent = this.sim.paused ? '▶' : '⏸';
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.btnScrollToggle.addEventListener('click', () => {
      this.audio.play('parchment');
      this.parchmentScroll.classList.toggle('open');
    });

    this.btnScrollClose.addEventListener('click', () => {
      this.audio.play('click');
      this.parchmentScroll.classList.remove('open');
    });

    for (const btn of this.blocButtons) {
      btn.addEventListener('click', () => {
        const bloc = btn.dataset.bloc as BlocTag;
        if (this.sim.lobbyBloc(bloc)) {
          this.audio.play('chime');
          this.sync();
        }
      });
    }

    this.btnLobbyState.addEventListener('click', () => {
      if (this.sim.selectedStateCode && this.sim.lobbyState(this.sim.selectedStateCode)) {
        this.audio.play('chime', 1.12);
        this.sync();
      }
    });

    const doCounter = () => {
      if (this.sim.counterCampaign()) {
        this.audio.play('chime', 1.08);
        this.sync();
      }
    };
    const doCompromise = () => {
      if (this.sim.compromise()) {
        this.audio.play('parchment');
        this.sync();
      }
    };

    this.btnCounter.addEventListener('click', doCounter);
    this.btnAlertCounter.addEventListener('click', doCounter);
    this.btnCompromise.addEventListener('click', doCompromise);
    this.btnAlertCompromise.addEventListener('click', doCompromise);
  }

  private renderClauses(): void {
    const targetedId = this.sim.activeLobby?.targetClauseId ?? '';
    const sig = this.sim.clauses.map((c) => c.selectedIndex).join('') + '|' + targetedId;
    if (sig === this.lastClauseSignature) return;
    this.lastClauseSignature = sig;

    this.clausesList.innerHTML = '';
    for (const group of this.sim.clauses) {
      const isTargeted = targetedId === group.id;
      const block = document.createElement('div');
      block.className = `clause-block${isTargeted ? ' targeted' : ''}`;

      const title = document.createElement('div');
      title.className = 'clause-title';
      title.innerHTML = `<span>${group.title}</span>${isTargeted ? '<span class="clause-alert-dot">LOBBY TARGET</span>' : ''}`;
      block.appendChild(title);

      const row = document.createElement('div');
      row.className = 'clause-toggle-row';

      group.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = `clause-btn${group.selectedIndex === idx ? ' active' : ''}`;
        btn.innerHTML = `${opt.label}<span class="clause-delta">${opt.summary}</span>`;
        btn.addEventListener('click', () => {
          if (this.sim.selectClause(group.id, idx as 0 | 1)) {
            this.audio.play('parchment');
            this.renderClauses();
            this.sync();
          }
        });
        row.appendChild(btn);
      });

      block.appendChild(row);
      this.clausesList.appendChild(block);
    }
  }

  private formatSunset(months: number): string {
    const total = Math.ceil(months);
    const years = Math.floor(total / 12);
    const rem = total % 12;
    return `${years}Y ${rem.toString().padStart(2, '0')}M`;
  }

  sync(): void {
    const s = this.sim;

    // Screen visibility
    this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
    this.hudLayer.classList.toggle('hidden', s.screen === 'title');
    this.gameoverOverlay.classList.toggle('hidden', s.screen !== 'gameover');

    if (s.screen === 'gameover') {
      const won = s.outcome === 'ratified';
      this.gameoverSeal.src = won
        ? 'assets/sprites/wax_seal_gold.png'
        : 'assets/sprites/wax_seal_archive.png';
      this.gameoverEyebrow.textContent = won
        ? 'ARTICLE V · CONSTITUTIONAL VICTORY'
        : 'ARTICLE V · SUNSET DEADLINE EXPIRED';
      this.gameoverTitle.textContent = won
        ? '28th Amendment Ratified!'
        : 'Proposal Sent to Archive';
      this.gameoverDesc.textContent = won
        ? 'By forging a cross-regional coalition across Rural, Urban, Large, and Small states, your amendment cleared both the 2/3 congressional and 3/4 state thresholds.'
        : s.phase === 'congress'
          ? 'Article V requires a 2/3 supermajority in both chambers before states can even vote. Balance amendment clauses to unite both populous House delegations and small-state Senators.'
          : `Your amendment reached ${s.ratifiedCount} of 38 required states before the sunset deadline. Under Article V, falling even one state short archives the proposal.`;
      this.goStates.textContent = `${s.ratifiedCount}/${STATES_TOTAL}`;
      this.goCongress.textContent = `${s.houseVotes}H · ${s.senateVotes}S`;
      this.goTime.textContent = this.formatSunset(s.monthsRemaining);
      this.goScore.textContent = s.score.toLocaleString();
    }

    // Phase & Capital
    this.phasePill.textContent =
      s.phase === 'congress' ? 'PHASE 1 · CONGRESS (2/3)' : 'PHASE 2 · RATIFICATION (3/4)';
    this.phasePill.classList.toggle('phase-2', s.phase === 'ratification');
    this.capBarFill.style.width = `${Math.round((s.capital / s.maxCapital) * 100)}%`;
    this.capVal.textContent = `${Math.floor(s.capital)}`;

    // SVG Arches
    const houseRatio = Math.min(1, s.houseVotes / HOUSE_TOTAL);
    this.archHouseFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - houseRatio)}`;
    this.houseCount.textContent = `${s.houseVotes}/${HOUSE_TOTAL}`;
    this.archHouse.classList.toggle('met', s.houseVotes >= HOUSE_THRESHOLD);

    const senateRatio = Math.min(1, s.senateVotes / SENATE_TOTAL);
    this.archSenateFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - senateRatio)}`;
    this.senateCount.textContent = `${s.senateVotes}/${SENATE_TOTAL}`;
    this.archSenate.classList.toggle('met', s.senateVotes >= SENATE_THRESHOLD);

    const statesRatio = Math.min(1, s.ratifiedCount / STATES_TOTAL);
    this.archStatesFill.style.strokeDashoffset = `${ARCH_LENGTH * (1 - statesRatio)}`;
    this.statesCount.textContent = `${s.ratifiedCount}/${STATES_TOTAL}`;
    this.archStates.classList.toggle('dimmed', s.phase === 'congress');
    this.archStates.classList.toggle('met-emerald', s.ratifiedCount >= RATIFY_THRESHOLD);

    // Sunset timer
    this.sunsetVal.textContent = this.formatSunset(s.monthsRemaining);
    this.sunsetBox.classList.toggle('warn', s.monthsRemaining <= 18 && s.monthsRemaining > 6);
    this.sunsetBox.classList.toggle('urgent', s.monthsRemaining <= 6);

    // Pause / Speed / Mute sync
    this.btnSpeed.textContent = `${s.speedMultiplier}×`;
    this.btnPause.textContent = s.paused ? 'PLAY' : 'II';
    this.btnMute.textContent = this.audio.isMuted() ? 'MUTE' : 'SFX';

    // Special Interest Lobby Alert
    if (s.activeLobby && s.screen === 'playing') {
      this.lobbyAlert.classList.remove('hidden');
      this.lobbyTimer.textContent = `${Math.ceil(s.activeLobby.remainingSec)}s`;
      this.lobbyTitle.textContent = s.activeLobby.title;
      this.lobbyDesc.textContent = s.activeLobby.description;
      this.btnAlertCompromise.disabled = s.capital < COST_COMPROMISE;
      this.btnAlertCounter.disabled = s.capital < COST_COUNTER;
    } else {
      this.lobbyAlert.classList.add('hidden');
    }

    // Clauses & Bloc summary
    this.renderClauses();
    const avgs = s.getBlocAverageSupport();
    this.blocSummary.innerHTML = (['rural', 'urban', 'large', 'small'] as BlocTag[])
      .map(
        (b) =>
          `<div class="bloc-stat"><span>${b.toUpperCase()}</span><strong class="${avgs[b] < 55 ? 'low' : ''}">${avgs[b]}%</strong></div>`,
      )
      .join('');

    // State Inspector
    const st = s.states.find((x) => x.code === (s.hoveredStateCode ?? s.selectedStateCode));
    if (st) {
      this.inspCode.textContent = st.code;
      this.inspName.textContent = st.name;
      const ur = st.urbanRural === 'urban' ? 'Urban' : 'Rural';
      const sz = st.sizeBloc === 'large' ? 'Large' : 'Small';
      const statusLabel =
        st.status === 'ratified'
          ? 'RATIFIED'
          : st.status === 'leaning'
            ? 'Leaning'
            : st.status === 'uncommitted'
              ? 'Uncommitted'
              : 'Opposed';
      this.inspTags.textContent = `${st.region} · ${ur} · ${sz} · ${statusLabel}`;
      this.inspPct.textContent = st.status === 'ratified' ? 'YES' : `${Math.round(st.support)}%`;
      this.inspSeats.textContent = `${st.houseSeats} House · 2 Senate`;
      this.btnLobbyState.disabled =
        st.status === 'ratified' || s.capital < COST_LOBBY_STATE || s.screen !== 'playing';
      this.btnLobbyState.textContent =
        st.status === 'ratified' ? 'Ratified ★' : `Lobby ${st.code} (${COST_LOBBY_STATE})`;
    }

    // Action button affordability
    for (const btn of this.blocButtons) {
      btn.disabled = s.capital < COST_LOBBY_BLOC || s.screen !== 'playing';
    }
    this.btnCounter.disabled = s.capital < COST_COUNTER || s.screen !== 'playing';
    this.btnCompromise.disabled = s.capital < COST_COMPROMISE || s.screen !== 'playing';
  }
}

import { PIPELINE_LABELS } from '../data/legislation';
import { gameEvents } from '../events';
import { isMuted, playSfx, toggleMute, unlockAndStartBgm } from '../audio';
import type { GameEngine } from '../game/GameEngine';
import type { GameStateSnapshot } from '../types';

export class GameUI {
  private engine: GameEngine;
  private toastTimeout: number | null = null;

  private topHud = document.getElementById('top-hud')!;
  private bottomDock = document.getElementById('bottom-dock')!;
  private pipelineSteps = document.getElementById('pipeline-steps')!;
  private hudPerks = document.getElementById('hud-perks')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudTimerLabel = document.getElementById('hud-timer-label')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private toastBanner = document.getElementById('toast-banner')!;

  private chamberName = document.getElementById('chamber-name')!;
  private bottleneckStrip = document.getElementById('bottleneck-strip')!;
  private voteBarFill = document.getElementById('vote-bar-fill')!;
  private voteBarThreshold = document.getElementById('vote-bar-threshold')!;
  private voteCountLabel = document.getElementById('vote-count-label')!;
  private chamberBody = document.getElementById('chamber-body')!;

  private btnAdvance = document.getElementById('btn-advance') as HTMLButtonElement;
  private btnAdvanceLabel = document.getElementById('btn-advance-label')!;
  private btnAdvanceSub = document.getElementById('btn-advance-sub')!;

  private btnTacticSpeech = document.getElementById('tactic-speech') as HTMLButtonElement;
  private btnTacticStore = document.getElementById('tactic-store') as HTMLButtonElement;
  private btnTacticRider = document.getElementById('tactic-rider') as HTMLButtonElement;

  private titleModal = document.getElementById('title-modal')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private emergencyModal = document.getElementById('emergency-modal')!;
  private emSpeech = document.getElementById('em-speech') as HTMLButtonElement;
  private emStore = document.getElementById('em-store') as HTMLButtonElement;
  private emRider = document.getElementById('em-rider') as HTMLButtonElement;

  private outcomeModal = document.getElementById('outcome-modal')!;
  private outcomeKicker = document.getElementById('outcome-kicker')!;
  private outcomeTitle = document.getElementById('outcome-title')!;
  private outcomeDesc = document.getElementById('outcome-desc')!;
  private outcomeCivics = document.getElementById('outcome-civics')!;
  private outScore = document.getElementById('out-score')!;
  private outPerks = document.getElementById('out-perks')!;
  private outStage = document.getElementById('out-stage')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private lastStructureKey = '';

  constructor(engine: GameEngine) {
    this.engine = engine;
    this.bindControls();
    this.bindEvents();
    this.updateMuteIcon();
    this.render(this.engine.getSnapshot());
  }

  private bindControls(): void {
    const startAction = () => {
      unlockAndStartBgm();
      playSfx('click');
      this.engine.start();
    };

    this.btnStart.addEventListener('click', startAction);
    this.btnRestart.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('click');
      this.engine.restart();
    });

    this.btnMute.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleMute();
      this.updateMuteIcon();
    });

    this.btnAdvance.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.attemptAdvance();
    });

    this.btnTacticSpeech.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('speech');
    });
    this.btnTacticStore.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('store');
    });
    this.btnTacticRider.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('rider');
    });

    this.emSpeech.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('speech');
    });
    this.emStore.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('store');
    });
    this.emRider.addEventListener('click', () => {
      unlockAndStartBgm();
      this.engine.deployTactic('rider');
    });

    // Keyboard shortcuts for desktop accessibility
    window.addEventListener('keydown', (e) => {
      const snap = this.engine.getSnapshot();
      if (snap.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startAction();
        return;
      }
      if (snap.screen === 'playing') {
        if (e.key === 'm' || e.key === 'M') {
          toggleMute();
          this.updateMuteIcon();
        } else if (e.key === 'v' || e.key === 'V') {
          this.engine.attemptAdvance();
        } else if ((e.key === 'c' || e.key === 'C') && snap.activeArgument) {
          this.engine.applyCompromise();
        } else if (e.key === '1' || e.key === '2' || e.key === '3') {
          const idx = Number(e.key) - 1;
          const amend = snap.amendments[idx];
          if (amend && !amend.used) this.engine.applyAmendment(amend.id);
        }
      }
    });
  }

  private bindEvents(): void {
    gameEvents.on('state:changed', (state) => this.render(state));
    gameEvents.on('toast', ({ text, tone }) => this.showToast(text, tone ?? 'info'));
  }

  private updateMuteIcon(): void {
    this.btnMute.textContent = isMuted() ? '🔇' : '🔊';
  }

  private showToast(text: string, tone: 'info' | 'good' | 'warn'): void {
    if (this.engine.getSnapshot().screen !== 'playing') {
      this.toastBanner.classList.remove('visible');
      return;
    }
    this.toastBanner.textContent = text;
    this.toastBanner.className = `visible ${tone === 'info' ? '' : tone}`;
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
    }, 3400);
  }

  private render(state: GameStateSnapshot): void {
    const isPlaying = state.screen === 'playing';

    if (!isPlaying) {
      this.toastBanner.classList.remove('visible');
    }

    this.titleModal.classList.toggle('hidden', state.screen !== 'title');
    this.topHud.classList.toggle('hidden', !isPlaying);
    this.bottomDock.classList.toggle('hidden', !isPlaying);
    this.emergencyModal.classList.toggle('hidden', state.screen !== 'emergency');
    this.outcomeModal.classList.toggle(
      'hidden',
      state.screen !== 'victory' && state.screen !== 'stall'
    );

    if (state.screen === 'emergency') {
      this.emSpeech.disabled = state.tacticsUsed.speech;
      this.emStore.disabled = state.tacticsUsed.store;
      this.emRider.disabled = state.tacticsUsed.rider;
    }

    if (state.screen === 'victory' || state.screen === 'stall') {
      const won = state.screen === 'victory';
      this.outcomeKicker.textContent = won
        ? 'Public Law Enacted • Clean Water Act'
        : 'Legislative Pipeline Stalled';
      this.outcomeTitle.textContent = won ? 'Signed Into Law!' : 'Bill Stalled in Congress';
      this.outcomeTitle.style.color = won ? '#6ef0b4' : '#ff8c8c';
      this.outcomeDesc.textContent = won
        ? `H.R. 452 cleared all four Capitol committees with identical bicameral text and reached the President's Desk!`
        : state.stallReason;
      this.outcomeCivics.textContent = state.civicsLesson;
      this.outScore.textContent = String(state.score);
      this.outPerks.textContent = `${state.perks}%`;
      this.outStage.textContent = `${Math.min(state.stageIndex, 4)} / 4`;
    }

    if (!isPlaying) return;

    // Update top HUD numbers
    this.hudPerks.textContent = `${state.perks}%`;
    this.hudScore.textContent = String(state.score);

    if (state.clockFrozenSeconds > 0) {
      this.hudTimerLabel.textContent = 'SPEECH HOLD';
      this.hudTimer.textContent = `${Math.ceil(state.clockFrozenSeconds)}s`;
      this.hudTimer.className = 'stat-value timer-frozen';
    } else {
      this.hudTimerLabel.textContent = 'Session';
      this.hudTimer.textContent = `${Math.ceil(state.timeRemaining)}s`;
      this.hudTimer.className =
        state.timeRemaining <= 12 ? 'stat-value timer-urgent' : 'stat-value';
    }

    // Pipeline stepper
    this.pipelineSteps.innerHTML = PIPELINE_LABELS.map((lbl, idx) => {
      const cls =
        idx < state.stageIndex ? 'done' : idx === state.stageIndex ? 'active' : '';
      const arrow = idx < PIPELINE_LABELS.length - 1 ? '<span class="pipe-arrow">▸</span>' : '';
      return `<span class="pipe-step ${cls}">${lbl}</span>${arrow}`;
    }).join('');

    // Chamber name & vote bar
    this.chamberName.textContent = state.stageName;
    const pct = Math.min(100, (state.yeas / state.totalSeats) * 100);
    const threshPct = Math.min(100, (state.neededYeas / state.totalSeats) * 100);
    this.voteBarFill.style.width = `${pct}%`;
    this.voteBarFill.classList.toggle('passing', state.yeas >= state.neededYeas);
    this.voteBarThreshold.style.left = `${threshPct}%`;
    this.voteCountLabel.textContent = `${state.yeas} / ${state.neededYeas} Yeas (${state.totalSeats} seats)`;

    // Bottleneck strip
    const activeBottlenecks = state.bottlenecks.filter((b) => !b.cleared);
    if (activeBottlenecks.length === 0) {
      this.bottleneckStrip.innerHTML = `<span class="clear-pill">✓ Red Tape Clear</span>`;
    } else {
      this.bottleneckStrip.innerHTML = activeBottlenecks
        .map((b) => `<span class="red-tape-pill">⚠ Red Tape: ${b.label}</span>`)
        .join('');
    }

    // Advance / Send to President button
    const isConference = state.conferenceClauses.length > 0;
    const mismatchedCount = state.conferenceClauses.filter(
      (c) => c.choice === 'mismatched'
    ).length;
    const hasRisk = activeBottlenecks.length > 0 || mismatchedCount > 0;

    this.btnAdvance.classList.toggle('caution', hasRisk);
    if (isConference) {
      this.btnAdvanceLabel.textContent = "Send to President's Desk";
      this.btnAdvanceSub.textContent =
        mismatchedCount > 0
          ? `⚠ ${mismatchedCount} text mismatch(es) will stall!`
          : state.yeas >= state.neededYeas
            ? 'Identical text ready — sign into law!'
            : `Need ${state.neededYeas - state.yeas} more Yea(s)`;
    } else {
      this.btnAdvanceLabel.textContent = 'Call Committee Vote';
      this.btnAdvanceSub.textContent =
        activeBottlenecks.length > 0
          ? '⚠ Active Red Tape will stall bill!'
          : state.yeas >= state.neededYeas
            ? 'Majority reached — advance bill!'
            : `Need ${state.neededYeas - state.yeas} more Yea(s)`;
    }

    // Emergency tactics buttons
    this.btnTacticSpeech.disabled = state.tacticsUsed.speech;
    this.btnTacticStore.disabled = state.tacticsUsed.store;
    this.btnTacticRider.disabled = state.tacticsUsed.rider;

    // Rebuild chamber body only when interactive state changes (avoids flicker on timer ticks)
    const structureKey = JSON.stringify({
      stage: state.stageIndex,
      arg: state.activeArgument?.amendmentTitle ?? null,
      amends: state.amendments.map((a) => a.used),
      conf: state.conferenceClauses.map((c) => c.choice),
    });

    if (structureKey !== this.lastStructureKey) {
      this.lastStructureKey = structureKey;
      this.renderChamberBody(state);
    }
  }

  private renderChamberBody(state: GameStateSnapshot): void {
    // 1. Controversial Amendment Argument -> Compromise Pressure panel
    if (state.activeArgument) {
      const arg = state.activeArgument;
      this.chamberBody.innerHTML = `
        <div class="argument-box">
          <div class="argument-copy">
            <div class="argument-title">🔥 Floor Argument: ${arg.amendmentTitle}</div>
            <div class="argument-desc">${arg.prompt}</div>
          </div>
          <button class="btn-compromise" id="btn-compromise">
            Apply Compromise Pressure<br>
            <small>Trade -${arg.perkCost}% Perks → +${arg.bonusYeas} Stubborn Yeas</small>
          </button>
        </div>
      `;
      document.getElementById('btn-compromise')?.addEventListener('click', () => {
        unlockAndStartBgm();
        this.engine.applyCompromise();
      });
      return;
    }

    // 2. Bicameral Conference Committee Reconciliation Panel
    if (state.conferenceClauses.length > 0) {
      const rowsHtml = state.conferenceClauses
        .map((c) => {
          const matched = c.choice !== 'mismatched';
          return `
            <div class="conf-row ${matched ? 'matched' : ''}">
              <div class="conf-sec">${c.section}</div>
              <div class="conf-ver"><strong>House:</strong> ${c.houseText}</div>
              <div class="conf-ver"><strong>Senate:</strong> ${c.senateText}</div>
              <div class="conf-actions">
                <button class="conf-btn ${c.choice === 'house' ? 'selected' : ''}" data-cid="${c.id}" data-choice="house">House</button>
                <button class="conf-btn primary ${c.choice === 'compromise' ? 'selected' : ''}" data-cid="${c.id}" data-choice="compromise">Reconcile</button>
                <button class="conf-btn ${c.choice === 'senate' ? 'selected' : ''}" data-cid="${c.id}" data-choice="senate">Senate</button>
                <span class="conf-status ${matched ? 'ok' : 'diff'}">${matched ? 'MATCHED' : 'DIFFERS'}</span>
              </div>
            </div>
          `;
        })
        .join('');

      this.chamberBody.innerHTML = `<div class="conference-grid">${rowsHtml}</div>`;
      this.chamberBody.querySelectorAll<HTMLButtonElement>('.conf-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          unlockAndStartBgm();
          const cid = btn.dataset.cid!;
          const choice = btn.dataset.choice as 'house' | 'senate' | 'compromise';
          this.engine.reconcileClause(cid, choice);
        });
      });
      return;
    }

    // 3. Targeted Amendment Cards
    const cardsHtml = state.amendments
      .map((a) => {
        const cls = [
          'amend-card',
          a.controversial ? 'controversial' : '',
          a.clearsBottleneckId ? 'clears-tape' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const tags: string[] = [];
        if (a.yeasDelta > 0) tags.push(`<span class="tag tag-yea">+${a.yeasDelta} Yeas</span>`);
        if (a.clearsBottleneckId) tags.push(`<span class="tag tag-tape">Clears Red Tape</span>`);
        if (a.controversial) tags.push(`<span class="tag tag-risk">⚠ Controversial</span>`);
        if (a.perkDelta < 0) tags.push(`<span class="tag tag-perk">${a.perkDelta}% Perks</span>`);

        return `
          <button class="${cls}" data-aid="${a.id}" ${a.used ? 'disabled' : ''}>
            <div class="card-top">
              <span class="card-title">${a.used ? '✓ ' : ''}${a.title}</span>
            </div>
            <div class="card-desc">${a.description}</div>
            <div class="card-tags">${tags.join('')}</div>
          </button>
        `;
      })
      .join('');

    this.chamberBody.innerHTML = `<div class="cards-grid">${cardsHtml}</div>`;
    this.chamberBody.querySelectorAll<HTMLButtonElement>('.amend-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAndStartBgm();
        this.engine.applyAmendment(btn.dataset.aid!);
      });
    });
  }
}

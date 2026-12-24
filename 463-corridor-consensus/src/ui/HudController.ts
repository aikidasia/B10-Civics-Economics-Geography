import { gameAudio, SfxKey } from '../audio';
import { CORRIDOR_SEGMENTS, STAKEHOLDERS, VISION_LABELS } from '../data';
import { CorridorSim } from '../simulation';
import { VisionType } from '../types';

export class HudController {
  private sim: CorridorSim;
  private toastTimer: number | null = null;
  private lastModalKey = '';

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private titleModal = document.getElementById('title-modal')!;
  private eventModal = document.getElementById('event-modal')!;
  private eventModalContent = document.getElementById('event-modal-content')!;
  private stakeholderDrawer = document.getElementById('stakeholder-drawer')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private elPhase = document.getElementById('hud-phase')!;
  private elBudget = document.getElementById('hud-budget')!;
  private elPetitions = document.getElementById('hud-petitions')!;
  private elConsensusVal = document.getElementById('hud-consensus-val')!;
  private elConsensusBar = document.getElementById('hud-consensus-bar')!;
  private elTrustVal = document.getElementById('hud-trust-val')!;
  private elTrustBar = document.getElementById('hud-trust-bar')!;
  private elRecallBadge = document.getElementById('hud-recall-badge')!;
  private elRecallVal = document.getElementById('hud-recall-val')!;
  private elBestScore = document.getElementById('best-score-badge')!;

  private elSegName = document.getElementById('selected-seg-name')!;
  private elSegHint = document.getElementById('selected-seg-hint')!;
  private btnPhaseCta = document.getElementById('btn-phase-cta') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnDrawerClose = document.getElementById('drawer-close') as HTMLButtonElement;

  private visionButtons: HTMLButtonElement[];

  constructor(sim: CorridorSim) {
    this.sim = sim;
    this.visionButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.vision-btn'));

    this.bindEvents();
    this.render();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      void gameAudio.initAndUnlock();
      gameAudio.playSfx('hearing_bell', 0.65);
      this.sim.startGame();
    });

    this.btnRestart.addEventListener('click', () => {
      void gameAudio.initAndUnlock();
      gameAudio.playSfx('pin_click');
      this.sim.restartGame();
    });

    this.btnMute.addEventListener('click', () => {
      void gameAudio.initAndUnlock();
      const muted = gameAudio.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'Sound On';
    });

    this.btnDrawerClose.addEventListener('click', () => {
      this.sim.selectStakeholder(null);
    });

    this.btnPhaseCta.addEventListener('click', () => {
      void gameAudio.initAndUnlock();
      this.sim.triggerPhaseAction();
    });

    for (const btn of this.visionButtons) {
      btn.addEventListener('click', () => {
        void gameAudio.initAndUnlock();
        const vision = btn.dataset.vision as VisionType;
        const segId = this.sim.selectedSegmentId ?? 0;
        this.sim.assignSegmentVision(segId, vision);
      });
    }

    this.sim.on('state-changed', () => this.render());
    this.sim.on('toast', (msg: string) => this.showToast(msg));
    this.sim.on('sfx', (key: SfxKey) => gameAudio.playSfx(key));
  }

  private showToast(message: string): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
      this.toastTimer = null;
    }, 3800);
  }

  render(): void {
    const isTitle = this.sim.screen === 'title';
    this.titleModal.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle || this.sim.screen === 'gameover');

    this.elBestScore.textContent =
      this.sim.saveRecord.bestScore > 0
        ? `Best Council Score: ${this.sim.saveRecord.bestScore} (${this.sim.saveRecord.wins} Approved)`
        : 'Best Council Score: —';

    this.btnMute.textContent = gameAudio.isMuted() ? 'Muted' : 'Sound On';

    // Top HUD values
    const phaseLabels: Record<string, string> = {
      planning_1: 'Round 1 · Draft Plan',
      hearing_1: 'Public Hearing #1',
      developer_bid: 'Developer Bid Event',
      planning_2: 'Round 2 · Revise Plan',
      hearing_2: 'Public Hearing #2',
      planning_3: 'Final Hybrid Plan',
      council_vote: 'City Council Vote',
      ended: 'Session Complete',
    };
    this.elPhase.textContent = phaseLabels[this.sim.phase] ?? this.sim.phase;
    this.elBudget.textContent = `$${this.sim.budget.toFixed(1)}M`;
    this.elPetitions.textContent = `${this.sim.petitionsVerified} verified`;

    const consensus = this.sim.getConsensus();
    this.elConsensusVal.textContent = `${consensus}%`;
    this.elConsensusBar.style.width = `${consensus}%`;
    this.elConsensusBar.style.backgroundColor =
      consensus >= 62 ? 'var(--sage)' : consensus >= 45 ? 'var(--ochre)' : 'var(--danger)';

    this.elTrustVal.textContent = `${this.sim.publicTrust}%`;
    this.elTrustBar.style.width = `${this.sim.publicTrust}%`;
    this.elTrustBar.style.backgroundColor =
      this.sim.publicTrust >= 55
        ? 'var(--creek)'
        : this.sim.publicTrust >= 38
          ? 'var(--ochre)'
          : 'var(--danger)';

    const showRecall = this.sim.recallRisk > 0 || this.sim.publicTrust < 40;
    this.elRecallBadge.classList.toggle('hidden', !showRecall);
    this.elRecallVal.textContent = `${Math.round(this.sim.recallRisk)}%`;

    // Bottom Proposal Builder
    if (this.sim.selectedSegmentId !== null) {
      const segCfg = CORRIDOR_SEGMENTS[this.sim.selectedSegmentId];
      const segState = this.sim.segments[this.sim.selectedSegmentId];
      this.elSegName.textContent = `${segCfg.name}${segState.locked ? ' (Locked)' : ''}`;
      this.elSegHint.textContent = `${VISION_LABELS[segState.vision]} · ${segCfg.zoneNote}`;

      for (const btn of this.visionButtons) {
        const v = btn.dataset.vision as VisionType;
        btn.classList.toggle('active', segState.vision === v);
        btn.disabled = Boolean(segState.locked);
      }
    } else {
      this.elSegName.textContent = 'Select a Segment';
      this.elSegHint.textContent = 'Tap any rail segment to assign a vision';
      for (const btn of this.visionButtons) {
        btn.classList.remove('active');
        btn.disabled = false;
      }
    }

    // Primary Phase CTA
    if (this.sim.phase === 'planning_1') {
      this.btnPhaseCta.textContent = 'Convene Public Hearing #1';
      this.btnPhaseCta.classList.remove('council-mode');
    } else if (this.sim.phase === 'planning_2') {
      this.btnPhaseCta.textContent = 'Convene Public Hearing #2';
      this.btnPhaseCta.classList.remove('council-mode');
    } else if (this.sim.phase === 'planning_3') {
      this.btnPhaseCta.textContent = 'Present to City Council';
      this.btnPhaseCta.classList.add('council-mode');
    }

    // Stakeholder Drawer
    this.renderStakeholderDrawer();

    // Modals (Public Hearing, Developer Bid, End Outcome)
    this.renderEventModal();
  }

  private renderStakeholderDrawer(): void {
    const id = this.sim.selectedStakeholderId;
    if (!id || this.sim.screen !== 'playing' || this.isModalPhase()) {
      this.stakeholderDrawer.classList.add('hidden');
      return;
    }

    const cfg = STAKEHOLDERS.find((s) => s.id === id)!;
    const rt = this.sim.stakeholders[id];

    this.stakeholderDrawer.classList.remove('hidden');
    const portrait = document.getElementById('drawer-portrait') as HTMLImageElement;
    portrait.src = cfg.portraitUrl;
    portrait.alt = cfg.repName;
    portrait.style.borderColor =
      rt.approval >= 60 ? 'var(--sage)' : rt.approval >= 45 ? 'var(--ochre)' : 'var(--danger)';

    document.getElementById('drawer-name')!.textContent = `${cfg.repName} (${cfg.groupName})`;
    document.getElementById('drawer-role')!.textContent = rt.organizedOpposition
      ? `${cfg.role} · ORGANIZED OPPOSITION`
      : cfg.role;

    document.getElementById('drawer-approval-val')!.textContent = `${rt.approval}%`;
    const bar = document.getElementById('drawer-approval-bar')!;
    bar.style.width = `${rt.approval}%`;
    bar.style.backgroundColor =
      rt.approval >= 60 ? 'var(--sage)' : rt.approval >= 45 ? 'var(--ochre)' : 'var(--danger)';

    const quoteEl = document.getElementById('drawer-quote')!;
    quoteEl.textContent = `"${rt.quote}"`;
    quoteEl.style.borderLeftColor =
      rt.approval >= 60 ? 'var(--sage)' : rt.approval >= 45 ? 'var(--ochre)' : 'var(--danger)';

    const chips = document.getElementById('drawer-chips')!;
    chips.innerHTML = cfg.priorities.map((p) => `<span class="chip">${p}</span>`).join('');
  }

  private isModalPhase(): boolean {
    return (
      this.sim.phase === 'hearing_1' ||
      this.sim.phase === 'hearing_2' ||
      this.sim.phase === 'developer_bid' ||
      this.sim.phase === 'ended'
    );
  }

  private renderEventModal(): void {
    if (!this.isModalPhase() || this.sim.screen === 'title') {
      this.eventModal.classList.add('hidden');
      this.lastModalKey = '';
      return;
    }

    const modalKey = `${this.sim.phase}_${this.sim.petitionsVerified}_${this.sim.outcome?.finalScore ?? 0}`;
    if (modalKey === this.lastModalKey) return;
    this.lastModalKey = modalKey;

    this.eventModal.classList.remove('hidden');

    if (this.sim.phase === 'hearing_1' || this.sim.phase === 'hearing_2') {
      const roundNum = this.sim.phase === 'hearing_1' ? 1 : 2;
      const actions = this.sim.getActiveHearingActions();

      const voicesHtml = STAKEHOLDERS.map((cfg) => {
        const rt = this.sim.stakeholders[cfg.id];
        const statusClass =
          rt.approval < 45 || rt.organizedOpposition
            ? 'status-red'
            : rt.approval < 60
              ? 'status-amber'
              : 'status-green';
        return `
          <div class="voice-card ${statusClass}">
            <img src="${cfg.portraitUrl}" alt="${cfg.repName}" />
            <div>
              <div style="font-weight:700;font-size:14px;">${cfg.groupName} · ${rt.approval}% ${rt.organizedOpposition ? '⚠ OPPOSED' : ''}</div>
              <div style="font-size:12.5px;color:var(--ink-muted);margin-top:3px;line-height:1.35;">"${rt.quote}"</div>
            </div>
          </div>
        `;
      }).join('');

      const choicesHtml = actions
        .map((a) => {
          const locked = Boolean(a.minPetitions && this.sim.petitionsVerified < a.minPetitions);
          return `
            <button class="choice-btn" data-hearing-action="${a.id}" type="button" ${locked ? 'disabled' : ''}>
              <span>
                <span class="choice-title">${a.title}</span>
                <span class="choice-desc">${a.description}</span>
              </span>
              <span class="choice-tag">${a.tag}</span>
            </button>
          `;
        })
        .join('');

      this.eventModalContent.innerHTML = `
        <div class="modal-kicker">Transparent Public Hearing #${roundNum}</div>
        <h2 class="modal-title">Neighborhood Feedback & Amendments</h2>
        <p class="modal-subtitle">Listen to every corridor neighborhood. Addressing red-ringed groups prevents Organized Opposition at the City Council vote.</p>
        <div class="hearing-voices">${voicesHtml}</div>
        <div class="choice-list">${choicesHtml}</div>
      `;

      this.eventModalContent.querySelectorAll<HTMLButtonElement>('[data-hearing-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sim.resolveHearingAction(btn.dataset.hearingAction!);
        });
      });
      return;
    }

    if (this.sim.phase === 'developer_bid') {
      const canCompromise = this.sim.petitionsVerified >= 3;
      this.eventModalContent.innerHTML = `
        <div class="modal-kicker" style="color:var(--terracotta);">Urgent Mid-Session Proposal</div>
        <h2 class="modal-title">Corporate Developer Bid Arrives!</h2>
        <p class="modal-subtitle">
          <strong>Apex Corridor Partners</strong> offers <strong>+$6.0M quick cash</strong> to acquire Main Plaza for a commercial complex. Residents worry it will displace small shops and worsen creek runoff—unless you counter with a <strong>Compromise Clause</strong>.
        </p>
        <div class="choice-list">
          <button class="choice-btn" data-dev-choice="compromise" type="button" ${canCompromise ? '' : 'disabled'}>
            <span>
              <span class="choice-title">Counter with Compromise Clause (Recommended)</span>
              <span class="choice-desc">Enforce a smaller footprint, mandatory pocket parks, and local-shop storefronts on Main Plaza.</span>
            </span>
            <span class="choice-tag">${canCompromise ? '+$3.0M · +12 Trust' : `Needs 3 Petitions (${this.sim.petitionsVerified}/3)`}</span>
          </button>
          <button class="choice-btn" data-dev-choice="rejected" type="button">
            <span>
              <span class="choice-title">Reject Corporate Bid Outright</span>
              <span class="choice-desc">Keep all 6 corridor segments 100% public. No developer cash, but strong grassroots goodwill.</span>
            </span>
            <span class="choice-tag">+10 Trust · +6 Shops/Homes</span>
          </button>
          <button class="choice-btn" data-dev-choice="accepted" type="button">
            <span>
              <span class="choice-title">Accept Quick Cash Offer</span>
              <span class="choice-desc">Take +$6.0M immediately, but privatizing Main Plaza slashes Public Trust and sparks Recall Risk.</span>
            </span>
            <span class="choice-tag" style="background:#fde8e6;color:var(--danger);">+$6.0M · -28 Trust</span>
          </button>
        </div>
      `;

      this.eventModalContent.querySelectorAll<HTMLButtonElement>('[data-dev-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sim.resolveDeveloperBid(btn.dataset.devChoice as 'compromise' | 'rejected' | 'accepted');
        });
      });
      return;
    }

    if (this.sim.phase === 'ended' && this.sim.outcome) {
      const o = this.sim.outcome;
      const kicker =
        o.reason === 'recall_petition'
          ? 'Recall Petition Triggered'
          : o.won
            ? 'City Council Resolution Approved!'
            : 'City Council Vote Failed';
      const title =
        o.reason === 'recall_petition'
          ? 'Facilitation Halted by Recall'
          : o.won
            ? `Corridor Plan Passed (${o.yesVotes}–${o.noVotes})`
            : `Proposal Voted Down (${o.yesVotes}–${o.noVotes})`;

      const seatsHtml =
        o.councilSeats.length > 0
          ? `<div class="council-grid">${o.councilSeats
              .map(
                (seat) => `
                <div class="seat-card ${seat.voteYes ? 'vote-yes' : 'vote-no'}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:13px;">${seat.name}</strong>
                    <span class="seat-vote-badge" style="color:${seat.voteYes ? 'var(--sage)' : 'var(--danger)'};">${seat.voteYes ? 'YES' : 'NO'}</span>
                  </div>
                  <div style="font-size:11px;color:var(--ink-muted);">${seat.role}</div>
                  <div style="font-size:12px;margin-top:2px;">${seat.reason}</div>
                </div>
              `,
              )
              .join('')}</div>`
          : '';

      this.eventModalContent.innerHTML = `
        <div class="modal-kicker" style="color:${o.won ? 'var(--sage)' : 'var(--danger)'};">${kicker}</div>
        <h2 class="modal-title">${title}</h2>
        <p class="modal-subtitle">${o.summary}</p>
        ${seatsHtml}
        <div class="score-summary">
          <div class="score-tile">
            <div class="hud-label">Council Score</div>
            <div class="hud-value">${o.finalScore}</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Consensus</div>
            <div class="hud-value">${this.sim.getConsensus()}%</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Public Trust</div>
            <div class="hud-value">${this.sim.publicTrust}%</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Petitions</div>
            <div class="hud-value">${this.sim.petitionsVerified}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button id="btn-play-again" class="primary-cta" type="button">New Facilitation</button>
        </div>
      `;

      document.getElementById('btn-play-again')?.addEventListener('click', () => {
        gameAudio.playSfx('pin_click');
        this.sim.restartGame();
      });
    }
  }
}

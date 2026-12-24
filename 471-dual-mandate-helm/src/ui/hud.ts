import { EconomyEngine } from '../sim/economy';
import { SoundController } from '../audio/sound';
import { BondOperation, EconomySnapshot } from '../types';

export interface HudCallbacks {
  onStateChanged: (snap: EconomySnapshot) => void;
  onSaveBest: (bestScore: number) => void;
}

export class HudController {
  private engine: EconomyEngine;
  private sound: SoundController;
  private callbacks: HudCallbacks;

  private autoPlayAccum = 0;
  private voteAccum = 0;
  private paused = false;

  // Cached DOM references
  private elTitleOverlay!: HTMLElement;
  private elTopQuarter!: HTMLElement;
  private elTopGdp!: HTMLElement;
  private elTopCredVal!: HTMLElement;
  private elTopCredBar!: HTMLElement;
  private elTopScore!: HTMLElement;
  private elMuteBtn!: HTMLButtonElement;
  private elHelpBtn!: HTMLButtonElement;

  private elShockBanner!: HTMLElement;
  private elShockTitle!: HTMLElement;
  private elShockBody!: HTMLElement;
  private elShockTag!: HTMLElement;

  private elFeedbackToast!: HTMLElement;

  // Lever controls
  private elRateVal!: HTMLElement;
  private elRateReal!: HTMLElement;
  private elRateSlider!: HTMLInputElement;
  private elRateDown!: HTMLButtonElement;
  private elRateUp!: HTMLButtonElement;

  private elBondQe!: HTMLButtonElement;
  private elBondNeut!: HTMLButtonElement;
  private elBondQt!: HTMLButtonElement;

  private elReserveVal!: HTMLElement;
  private elReserveMult!: HTMLElement;
  private elReserveDown!: HTMLButtonElement;
  private elReserveUp!: HTMLButtonElement;

  private elStanceBadge!: HTMLElement;
  private elNextQuarterBtn!: HTMLButtonElement;
  private elAutoBtn!: HTMLButtonElement;

  // Modals
  private elHearingOverlay!: HTMLElement;
  private elHearingTag!: HTMLElement;
  private elHearingTitle!: HTMLElement;
  private elHearingQuote!: HTMLElement;
  private elHearingOptions!: HTMLElement;

  private elVoteOverlay!: HTMLElement;
  private elVoteReason!: HTMLElement;
  private elVoteAyeCount!: HTMLElement;
  private elVoteNayCount!: HTMLElement;
  private elVoteAyeBar!: HTMLElement;
  private elVoteNayBar!: HTMLElement;
  private elVoteTestimonyBox!: HTMLElement;
  private elVoteOutcomeBox!: HTMLElement;
  private elVoteContinueBtn!: HTMLButtonElement;

  private elEndOverlay!: HTMLElement;
  private elEndBadge!: HTMLElement;
  private elEndTitle!: HTMLElement;
  private elEndReason!: HTMLElement;
  private elEndStats!: HTMLElement;
  private elEndEndlessBtn!: HTMLButtonElement;
  private elEndRestartBtn!: HTMLButtonElement;

  private elHelpOverlay!: HTMLElement;
  private elHelpCloseBtn!: HTMLButtonElement;

  private lastHearingId: string | null = null;
  private lastVotePhase: string | null = null;

  constructor(engine: EconomyEngine, sound: SoundController, callbacks: HudCallbacks) {
    this.engine = engine;
    this.sound = sound;
    this.callbacks = callbacks;
    this.bindDom();
    this.bindEvents();
    this.render(this.engine.getSnapshot());
  }

  private q<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing HUD element #${id}`);
    return el as T;
  }

  private bindDom(): void {
    this.elTitleOverlay = this.q('title-overlay');
    this.elTopQuarter = this.q('hud-quarter');
    this.elTopGdp = this.q('hud-gdp');
    this.elTopCredVal = this.q('hud-cred-val');
    this.elTopCredBar = this.q('hud-cred-bar');
    this.elTopScore = this.q('hud-score');
    this.elMuteBtn = this.q<HTMLButtonElement>('btn-mute');
    this.elHelpBtn = this.q<HTMLButtonElement>('btn-help');

    this.elShockBanner = this.q('shock-banner');
    this.elShockTitle = this.q('shock-title');
    this.elShockBody = this.q('shock-body');
    this.elShockTag = this.q('shock-tag');
    this.elFeedbackToast = this.q('feedback-toast');

    this.elRateVal = this.q('rate-val');
    this.elRateReal = this.q('rate-real');
    this.elRateSlider = this.q<HTMLInputElement>('rate-slider');
    this.elRateDown = this.q<HTMLButtonElement>('rate-down');
    this.elRateUp = this.q<HTMLButtonElement>('rate-up');

    this.elBondQe = this.q<HTMLButtonElement>('bond-qe');
    this.elBondNeut = this.q<HTMLButtonElement>('bond-neutral');
    this.elBondQt = this.q<HTMLButtonElement>('bond-qt');

    this.elReserveVal = this.q('reserve-val');
    this.elReserveMult = this.q('reserve-mult');
    this.elReserveDown = this.q<HTMLButtonElement>('reserve-down');
    this.elReserveUp = this.q<HTMLButtonElement>('reserve-up');

    this.elStanceBadge = this.q('stance-badge');
    this.elNextQuarterBtn = this.q<HTMLButtonElement>('btn-next-quarter');
    this.elAutoBtn = this.q<HTMLButtonElement>('btn-auto-play');

    this.elHearingOverlay = this.q('hearing-overlay');
    this.elHearingTag = this.q('hearing-tag');
    this.elHearingTitle = this.q('hearing-title');
    this.elHearingQuote = this.q('hearing-quote');
    this.elHearingOptions = this.q('hearing-options');

    this.elVoteOverlay = this.q('vote-overlay');
    this.elVoteReason = this.q('vote-reason');
    this.elVoteAyeCount = this.q('vote-aye-count');
    this.elVoteNayCount = this.q('vote-nay-count');
    this.elVoteAyeBar = this.q('vote-aye-bar');
    this.elVoteNayBar = this.q('vote-nay-bar');
    this.elVoteTestimonyBox = this.q('vote-testimony-box');
    this.elVoteOutcomeBox = this.q('vote-outcome-box');
    this.elVoteContinueBtn = this.q<HTMLButtonElement>('btn-vote-continue');

    this.elEndOverlay = this.q('end-overlay');
    this.elEndBadge = this.q('end-badge');
    this.elEndTitle = this.q('end-title');
    this.elEndReason = this.q('end-reason');
    this.elEndStats = this.q('end-stats');
    this.elEndEndlessBtn = this.q<HTMLButtonElement>('btn-end-endless');
    this.elEndRestartBtn = this.q<HTMLButtonElement>('btn-end-restart');

    this.elHelpOverlay = this.q('help-overlay');
    this.elHelpCloseBtn = this.q<HTMLButtonElement>('btn-help-close');
  }

  private bindEvents(): void {
    // Title CTA — start immediately on click/tap
    const startBtn = this.q<HTMLButtonElement>('btn-start-game');
    startBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('quarter');
      this.engine.startFromTitle();
      this.emitAndRender();
    });

    // Policy Rate controls
    this.elRateSlider.addEventListener('input', () => {
      this.sound.unlockAndStartBgm();
      this.engine.setPolicyRate(parseFloat(this.elRateSlider.value));
      this.sound.play('tick', { volume: 0.45 });
      this.emitAndRender();
    });

    this.elRateDown.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.engine.adjustPolicyRate(-0.25);
      this.sound.play('lever');
      this.emitAndRender();
    });

    this.elRateUp.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.engine.adjustPolicyRate(0.25);
      this.sound.play('lever');
      this.emitAndRender();
    });

    // Open-Market Bond Operations
    const bindBond = (btn: HTMLButtonElement, op: BondOperation) => {
      btn.addEventListener('click', () => {
        this.sound.unlockAndStartBgm();
        this.engine.setBondOps(op);
        this.sound.play('bond');
        this.emitAndRender();
      });
    };
    bindBond(this.elBondQe, 'QE');
    bindBond(this.elBondNeut, 'NEUTRAL');
    bindBond(this.elBondQt, 'QT');

    // Reserve Requirements
    this.elReserveDown.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.engine.adjustReserveRatio(-2);
      this.sound.play('lever');
      this.emitAndRender();
    });

    this.elReserveUp.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.engine.adjustReserveRatio(2);
      this.sound.play('lever');
      this.emitAndRender();
    });

    // Advance Quarter & Auto-Play
    this.elNextQuarterBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.handleAdvanceQuarter();
    });

    this.elAutoBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.engine.toggleAutoPlay();
      this.autoPlayAccum = 0;
      this.sound.play('tick');
      this.emitAndRender();
    });

    // Mute & Help
    this.elMuteBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.elMuteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
      this.elMuteBtn.classList.toggle('muted', muted);
    });

    this.elHelpBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('tick');
      this.elHelpOverlay.classList.remove('hidden');
    });

    this.elHelpCloseBtn.addEventListener('click', () => {
      this.sound.play('tick');
      this.elHelpOverlay.classList.add('hidden');
    });

    this.q('btn-dismiss-shock').addEventListener('click', () => {
      this.engine.dismissShock();
      this.emitAndRender();
    });

    // Vote continue
    this.elVoteContinueBtn.addEventListener('click', () => {
      this.sound.play('gavel');
      this.engine.finalizeVote();
      const snap = this.engine.getSnapshot();
      if (snap.screen === 'gameover') {
        this.sound.play('gameover');
      }
      this.emitAndRender();
    });

    // End screen actions
    this.elEndEndlessBtn.addEventListener('click', () => {
      this.sound.play('quarter');
      this.engine.continueEndless();
      this.emitAndRender();
    });

    this.elEndRestartBtn.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('quarter');
      this.restartGame();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const snap = this.engine.getSnapshot();
      if (snap.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.sound.play('quarter');
        this.engine.startFromTitle();
        this.emitAndRender();
        return;
      }
      if (e.code === 'Escape') {
        this.elHelpOverlay.classList.add('hidden');
        return;
      }
      if (snap.screen !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.handleAdvanceQuarter();
      } else if (e.code === 'KeyP') {
        this.engine.toggleAutoPlay();
        this.sound.play('tick');
        this.emitAndRender();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        this.engine.adjustPolicyRate(0.25);
        this.sound.play('lever');
        this.emitAndRender();
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        this.engine.adjustPolicyRate(-0.25);
        this.sound.play('lever');
        this.emitAndRender();
      } else if (e.code === 'KeyQ') {
        this.engine.setBondOps('QE');
        this.sound.play('bond');
        this.emitAndRender();
      } else if (e.code === 'KeyW') {
        this.engine.setBondOps('NEUTRAL');
        this.sound.play('bond');
        this.emitAndRender();
      } else if (e.code === 'KeyE') {
        this.engine.setBondOps('QT');
        this.sound.play('bond');
        this.emitAndRender();
      } else if (e.code === 'KeyM') {
        const muted = this.sound.toggleMute();
        this.elMuteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
        this.elMuteBtn.classList.toggle('muted', muted);
      }
    });
  }

  public restartGame(): void {
    this.lastHearingId = null;
    this.lastVotePhase = null;
    this.autoPlayAccum = 0;
    this.voteAccum = 0;
    this.engine.reset('playing');
    this.emitAndRender();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public handleAdvanceQuarter(): void {
    const ev = this.engine.advanceQuarter();
    if (ev.gameover) {
      this.sound.play('gameover');
    } else if (ev.victory) {
      this.sound.play('victory');
    } else if (ev.voteTriggered || ev.hearingTriggered) {
      this.sound.play('gavel');
    } else if (ev.shockTriggered) {
      this.sound.play('shock');
    } else {
      this.sound.play('quarter');
    }

    const snap = this.engine.getSnapshot();
    this.callbacks.onSaveBest(snap.bestScore);
    this.emitAndRender();
  }

  /** Called every frame by ConsoleScene (or window.game.sim) */
  public tick(dtSeconds: number): void {
    if (this.paused) return;
    const snap = this.engine.getSnapshot();

    if (snap.screen === 'playing' && snap.autoPlay) {
      this.autoPlayAccum += dtSeconds;
      if (this.autoPlayAccum >= 2.2) {
        this.autoPlayAccum = 0;
        this.handleAdvanceQuarter();
      }
    } else {
      this.autoPlayAccum = 0;
    }

    if (snap.screen === 'vote' && snap.vote?.phase === 'counting') {
      this.voteAccum += dtSeconds;
      if (this.voteAccum >= 0.055) {
        this.voteAccum = 0;
        const step = this.engine.stepVoteTally(2);
        if (step.ticked) {
          this.sound.play('voteTick', { volume: 0.55 });
        }
        if (step.finished) {
          this.sound.play(step.passed ? 'gameover' : 'victory');
        }
        this.emitAndRender();
      }
    }
  }

  public emitAndRender(): void {
    const snap = this.engine.getSnapshot();
    this.render(snap);
    this.callbacks.onStateChanged(snap);
  }

  public render(snap: EconomySnapshot): void {
    // Title overlay — hide gameplay HUD chrome while on title so only live Phaser canvas shows behind
    const isTitle = snap.screen === 'title';
    this.elTitleOverlay.classList.toggle('hidden', !isTitle);
    document.querySelector('.top-bar')?.classList.toggle('hidden', isTitle);
    document.querySelector('.lever-deck')?.classList.toggle('hidden', isTitle);

    // Top telemetry ribbon
    const qInYear = ((snap.quarter - 1) % 4) + 1;
    const yr = Math.floor((snap.quarter - 1) / 4) + 1;
    const termSuffix = snap.endlessMode ? ' · ENDLESS' : ` / 5`;
    this.elTopQuarter.textContent = `Q${qInYear} · YR ${yr}${termSuffix}`;

    const gdpSign = snap.gdpGrowth >= 0 ? '+' : '';
    this.elTopGdp.textContent = `${gdpSign}${snap.gdpGrowth.toFixed(1)}%`;
    this.elTopGdp.className =
      'metric-val ' + (snap.gdpGrowth < 0 ? 'danger' : snap.gdpGrowth >= 1.5 ? 'good' : 'warn');

    this.elTopCredVal.textContent = `${snap.credibility}%`;
    this.elTopCredBar.style.width = `${snap.credibility}%`;
    this.elTopCredBar.className =
      'cred-fill ' + (snap.credibility <= 35 ? 'danger' : snap.credibility <= 58 ? 'warn' : 'good');

    this.elTopScore.textContent = `${snap.score}`;

    // Shock banner
    if (snap.activeShock && snap.screen === 'playing') {
      this.elShockBanner.classList.remove('hidden');
      this.elShockBanner.dataset.severity = snap.activeShock.severity;
      this.elShockTitle.textContent = snap.activeShock.title;
      this.elShockBody.textContent = snap.activeShock.headline;
      const parts: string[] = [];
      if (snap.activeShock.inflationDelta !== 0) {
        parts.push(
          `CPI ${snap.activeShock.inflationDelta > 0 ? '+' : ''}${snap.activeShock.inflationDelta.toFixed(1)}%`
        );
      }
      if (snap.activeShock.unemploymentDelta !== 0) {
        parts.push(
          `UNEMP ${snap.activeShock.unemploymentDelta > 0 ? '+' : ''}${snap.activeShock.unemploymentDelta.toFixed(1)}%`
        );
      }
      if (snap.activeShock.gdpDelta !== 0) {
        parts.push(
          `GDP ${snap.activeShock.gdpDelta > 0 ? '+' : ''}${snap.activeShock.gdpDelta.toFixed(1)}%`
        );
      }
      this.elShockTag.textContent = parts.join(' · ');
    } else {
      this.elShockBanner.classList.add('hidden');
    }

    // Hearing feedback toast
    if (snap.hearingFeedback && snap.screen === 'playing') {
      this.elFeedbackToast.textContent = snap.hearingFeedback;
      this.elFeedbackToast.classList.remove('hidden');
    } else {
      this.elFeedbackToast.classList.add('hidden');
    }

    // Bottom Lever Controls
    this.elRateVal.textContent = `${snap.policyRate.toFixed(2)}%`;
    const realRate = snap.policyRate - snap.inflationExpectations;
    this.elRateReal.textContent = `Real ${realRate >= 0 ? '+' : ''}${realRate.toFixed(1)}%`;
    this.elRateSlider.value = snap.policyRate.toFixed(2);

    this.elBondQe.classList.toggle('active', snap.bondOps === 'QE');
    this.elBondNeut.classList.toggle('active', snap.bondOps === 'NEUTRAL');
    this.elBondQt.classList.toggle('active', snap.bondOps === 'QT');

    this.elReserveVal.textContent = `${snap.reserveRatio}%`;
    this.elReserveMult.textContent = `Mult ${(100 / snap.reserveRatio).toFixed(1)}×`;

    this.elStanceBadge.textContent = snap.stanceLabel;
    this.elStanceBadge.className =
      'stance-pill ' +
      (snap.netStance > 0.35 ? 'tight' : snap.netStance < -0.35 ? 'ease' : 'neutral');

    this.elAutoBtn.textContent = snap.autoPlay ? 'PAUSE AUTO' : 'AUTO-RUN';
    this.elAutoBtn.classList.toggle('active', snap.autoPlay);

    // Committee Hearing Overlay
    if (snap.screen === 'hearing' && snap.activeHearing) {
      this.elHearingOverlay.classList.remove('hidden');
      if (this.lastHearingId !== snap.activeHearing.id + '_' + snap.quarter) {
        this.lastHearingId = snap.activeHearing.id + '_' + snap.quarter;
        this.elHearingTag.textContent = snap.activeHearing.contextTag;
        this.elHearingTitle.textContent = snap.activeHearing.title;
        this.elHearingQuote.textContent = `“${snap.activeHearing.chairQuote}”`;
        this.elHearingOptions.innerHTML = '';
        for (const opt of snap.activeHearing.options) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'hearing-choice-btn';
          btn.innerHTML = `<span class="choice-main">${opt.label}</span><span class="choice-sub">${opt.sublabel}</span>`;
          btn.addEventListener('click', () => {
            this.sound.play('lever');
            this.engine.resolveHearingOption(opt.id);
            const after = this.engine.getSnapshot();
            if (after.screen === 'vote') {
              this.sound.play('gavel');
            }
            this.emitAndRender();
          });
          this.elHearingOptions.appendChild(btn);
        }
      }
    } else {
      this.elHearingOverlay.classList.add('hidden');
    }

    // Emergency Independence Vote Overlay
    if (snap.screen === 'vote' && snap.vote) {
      this.elVoteOverlay.classList.remove('hidden');
      this.elVoteReason.textContent = snap.vote.reason;
      this.elVoteAyeCount.textContent = `${snap.vote.ayeVotes}`;
      this.elVoteNayCount.textContent = `${snap.vote.nayVotes}`;
      this.elVoteAyeBar.style.width = `${snap.vote.ayeVotes}%`;
      this.elVoteNayBar.style.width = `${snap.vote.nayVotes}%`;

      if (this.lastVotePhase !== snap.vote.phase) {
        this.lastVotePhase = snap.vote.phase;
        if (snap.vote.phase === 'testimony') {
          this.elVoteTestimonyBox.classList.remove('hidden');
          this.elVoteOutcomeBox.classList.add('hidden');
          this.elVoteTestimonyBox.innerHTML =
            '<div class="vote-subhead">FINAL EMERGENCY TESTIMONY — SWAY UNDECIDED LEGISLATORS</div>';
          for (const opt of snap.vote.testimonyOptions) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'hearing-choice-btn';
            btn.innerHTML = `<span class="choice-main">${opt.label}</span><span class="choice-sub">${opt.sublabel}</span>`;
            btn.addEventListener('click', () => {
              this.sound.play('gavel');
              this.engine.startVoteRollCall(opt.id);
              this.emitAndRender();
            });
            this.elVoteTestimonyBox.appendChild(btn);
          }
        } else if (snap.vote.phase === 'counting') {
          this.elVoteTestimonyBox.classList.add('hidden');
          this.elVoteOutcomeBox.classList.remove('hidden');
          this.elVoteOutcomeBox.textContent =
            snap.vote.selectedOutcome + ' Roll call in progress… (51 AYE strips independence)';
          this.elVoteContinueBtn.classList.add('hidden');
        } else {
          this.elVoteTestimonyBox.classList.add('hidden');
          this.elVoteOutcomeBox.classList.remove('hidden');
          this.elVoteOutcomeBox.textContent = snap.vote.passed
            ? `BILL PASSED (${snap.vote.ayeVotes}–${snap.vote.nayVotes}): Central Bank Independence Revoked.`
            : `BILL DEFEATED (${snap.vote.nayVotes}–${snap.vote.ayeVotes}): Independence Retained!`;
          this.elVoteContinueBtn.classList.remove('hidden');
          this.elVoteContinueBtn.textContent = snap.vote.passed
            ? 'ACCEPT VERDICT'
            : 'RETURN TO HELM';
        }
      }
    } else {
      this.elVoteOverlay.classList.add('hidden');
      this.lastVotePhase = null;
    }

    // End-of-Term / Game Over Overlay
    if (snap.screen === 'victory' || snap.screen === 'gameover') {
      this.elEndOverlay.classList.remove('hidden');
      const isWin = snap.screen === 'victory';
      this.elEndBadge.textContent = isWin ? `GRADE ${snap.grade}` : 'TERM ENDED';
      this.elEndBadge.className = 'end-badge ' + (isWin ? 'win' : 'loss');
      this.elEndTitle.textContent = isWin
        ? 'SOFT LANDING — TERM COMPLETE'
        : 'HELM RELINQUISHED';
      this.elEndReason.textContent = snap.endReason;
      this.elEndStats.innerHTML = `
        <div class="stat-box"><span>FINAL CPI</span><strong>${snap.inflation.toFixed(1)}%</strong></div>
        <div class="stat-box"><span>UNEMP</span><strong>${snap.unemployment.toFixed(1)}%</strong></div>
        <div class="stat-box"><span>CREDIBILITY</span><strong>${snap.credibility}%</strong></div>
        <div class="stat-box"><span>SCORE</span><strong>${snap.score}</strong></div>
      `;
      this.elEndEndlessBtn.classList.toggle('hidden', !isWin);
    } else {
      this.elEndOverlay.classList.add('hidden');
    }
  }
}

import { AMENDMENT_CARDS } from '../data/cases';
import { bus } from '../events';
import type { GameController } from '../game/GameController';
import type { AmendmentId, GameStateSnapshot, RulingSide } from '../types';

export class CourtroomUI {
  private container: HTMLElement;
  private controller: GameController;
  private boundRender: (state: GameStateSnapshot) => void;

  constructor(container: HTMLElement, controller: GameController) {
    this.container = container;
    this.controller = controller;
    this.boundRender = (state) => this.render(state);
    bus.on('state:changed', this.boundRender);
    this.render(this.controller.getState());
  }

  public destroy(): void {
    bus.off('state:changed', this.boundRender);
  }

  private render(state: GameStateSnapshot): void {
    if (state.screen === 'title') {
      this.renderTitleScreen();
      return;
    }

    if (state.screen === 'gameover') {
      this.renderBenchSummary(state);
      return;
    }

    if (state.screen === 'hearing') {
      this.renderHearingModal(state);
      return;
    }

    this.renderCourtroomDesk(state);
  }

  private renderTitleScreen(): void {
    const rec = this.controller.getLifetimeRecord();
    const hasRecord = rec.termsCompleted > 0;

    this.container.innerHTML = `
      <div class="title-screen interactive">
        <div class="title-card">
          <img class="title-seal" src="assets/sprites/seal_emblem.png" alt="Federal Judicial Seal" />
          <p class="title-kicker">United States District Bench &middot; Civics Edition</p>
          <h1 class="title-heading">Bill of Rights Bench</h1>
          <p class="title-subtitle">
            Preside over eight constitutional disputes. Inspect evidence, match the governing
            Amendment and legal test, and weigh individual liberty against government interest.
          </p>
          ${
            hasRecord
              ? `<div class="title-record">Best Affirmance: ${rec.bestAffirmancePct}% &middot; Peak Reputation: ${rec.bestReputation}/100</div>`
              : ''
          }
          <button type="button" id="btn-start-term" class="btn-primary">Start Bench</button>
        </div>
      </div>
    `;

    const titleEl = this.container.querySelector<HTMLElement>('.title-screen');
    const triggerStart = () => {
      if (this.controller.getState().screen === 'title') {
        this.controller.startNewTerm();
      }
    };
    titleEl?.addEventListener('click', triggerStart);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        window.removeEventListener('keydown', onKey);
        triggerStart();
      }
    };
    window.addEventListener('keydown', onKey);
  }

  private renderHudBar(state: GameStateSnapshot): string {
    const lowRep = state.reputation <= 40;
    const muteLabel = state.muted ? 'Sound: Off' : 'Sound: On';
    return `
      <header class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Docket</span>
            <strong>Case ${state.caseIndex + 1} / ${state.totalCases}</strong>
          </div>
          <div class="hud-pill interactive" title="Judicial Reputation">
            <span>Reputation</span>
            <div class="rep-track">
              <div class="rep-fill ${lowRep ? 'low' : ''}" style="width: ${state.reputation}%"></div>
            </div>
            <strong>${state.reputation}</strong>
          </div>
          <div class="hud-pill interactive">
            <span>Affirmed</span>
            <strong>${state.affirmedCount}</strong>
          </div>
        </div>
        <div class="hud-group">
          <button type="button" id="btn-mute-toggle" class="hud-icon-btn interactive" aria-label="Toggle Audio">
            ${muteLabel}
          </button>
        </div>
      </header>
    `;
  }

  private renderCourtroomDesk(state: GameStateSnapshot): void {
    const currentCase = this.controller.getCurrentCase();
    const balanceLabel =
      state.scaleBalance < -0.15
        ? 'Tilting: Individual Liberty'
        : state.scaleBalance > 0.15
          ? 'Tilting: Government Interest'
          : 'Scales Balanced';

    const inspectedCount = state.inspectedEvidenceIds.length;
    const totalEvidence = currentCase.evidence.length;

    let bodyHtml = '';
    let footerHtml = '';

    if (state.step === 'evidence') {
      const evidenceCards = currentCase.evidence
        .map((ev) => {
          const isInspected = state.inspectedEvidenceIds.includes(ev.id);
          return `
            <button type="button" class="evidence-card ${isInspected ? 'inspected' : ''}" data-evidence="${ev.id}">
              <div class="evidence-card-head">
                <span>${ev.title}</span>
                <span class="evidence-badge">${isInspected ? 'Reviewed' : ev.tag}</span>
              </div>
              <div class="evidence-text">
                ${isInspected ? ev.detail : 'Tap to unseal and inspect this exhibit.'}
              </div>
            </button>
          `;
        })
        .join('');

      let incidentHtml = '';
      if (currentCase.specialEvent) {
        const evt = currentCase.specialEvent;
        if (!state.specialEventResolved) {
          const choiceBtns = evt.choices
            .map(
              (c, idx) => `
              <button type="button" class="${idx === 0 ? 'btn-brass' : 'btn-crimson'}" data-event-choice="${c.id}">
                ${c.label}
              </button>`
            )
            .join('');
          incidentHtml = `
            <div class="incident-box">
              <div class="incident-title">Courtroom Incident &mdash; ${evt.title}</div>
              <div class="incident-desc">${evt.prompt}</div>
              <div class="incident-actions">${choiceBtns}</div>
            </div>
          `;
        } else {
          incidentHtml = `
            <div class="incident-box resolved">
              <div class="incident-title">Bench Order Recorded</div>
              <div class="incident-desc">${state.specialEventResultText ?? ''}</div>
            </div>
          `;
        }
      }

      bodyHtml = `
        <div class="case-brief-box">
          <strong>${currentCase.category}:</strong> ${currentCase.summary}
        </div>
        <div class="section-label">
          <span>Case Evidence Files (${inspectedCount}/${totalEvidence} Reviewed)</span>
          <span>Tap exhibits to weigh facts</span>
        </div>
        <div class="evidence-grid">${evidenceCards}</div>
        ${incidentHtml}
      `;

      const eventPending = Boolean(currentCase.specialEvent && !state.specialEventResolved);
      footerHtml = `
        <span class="footer-status">
          ${eventPending ? 'Address the courtroom incident before selecting an Amendment.' : 'Inspect exhibits, then select the governing Amendment.'}
        </span>
        <button type="button" id="btn-to-amendment" class="btn-primary" ${eventPending ? 'disabled' : ''}>
          Select Amendment &rarr;
        </button>
      `;
    } else if (state.step === 'amendment') {
      const cards = AMENDMENT_CARDS.map((am) => {
        const selected = state.selectedAmendment === am.id;
        return `
          <button type="button" class="amendment-card ${selected ? 'selected' : ''}" data-amendment="${am.id}">
            <div class="amendment-num">${am.numeral}</div>
            <div class="amendment-name">${am.label}</div>
            <div class="amendment-summary">${am.summary}</div>
          </button>
        `;
      }).join('');

      bodyHtml = `
        <div class="case-brief-box">
          <strong>Issue Before the Bench:</strong> ${currentCase.summary}
        </div>
        <div class="section-label">
          <span>Bill of Rights Parchment Deck</span>
          <span>Select the governing Amendment</span>
        </div>
        <div class="amendment-grid">${cards}</div>
      `;

      footerHtml = `
        <button type="button" id="btn-back-evidence" class="btn-brass">&larr; Evidence</button>
        <button type="button" id="btn-to-ruling" class="btn-primary" ${state.selectedAmendment ? '' : 'disabled'}>
          Apply Legal Test &rarr;
        </button>
      `;
    } else if (state.step === 'ruling') {
      const testsHtml = currentCase.legalTests
        .map((t) => {
          const selected = state.selectedTestId === t.id;
          return `
            <button type="button" class="choice-btn ${selected ? 'selected' : ''}" data-test="${t.id}">
              <span class="choice-btn-title">${t.name}</span>
              <span class="choice-btn-sub">${t.description}</span>
            </button>
          `;
        })
        .join('');

      const canRule = Boolean(state.selectedAmendment && state.selectedTestId && state.selectedRuling);

      bodyHtml = `
        <div class="section-label">
          <span>Step 3A &middot; Governing Legal Test</span>
          <span>Selected: ${state.selectedAmendment ?? ''} Amendment</span>
        </div>
        <div class="choice-list">${testsHtml}</div>
        <div class="section-label">
          <span>Step 3B &middot; Constitutional Balance Ruling</span>
          <span>Weigh Liberty vs. Government Interest</span>
        </div>
        <div class="ruling-pair">
          <button type="button" class="choice-btn ${state.selectedRuling === 'liberty' ? 'selected' : ''}" data-ruling="liberty">
            <span class="choice-btn-title">${currentCase.libertyRulingLabel}</span>
            <span class="choice-btn-sub">${currentCase.libertyRulingSub}</span>
          </button>
          <button type="button" class="choice-btn ${state.selectedRuling === 'government' ? 'selected' : ''}" data-ruling="government">
            <span class="choice-btn-title">${currentCase.governmentRulingLabel}</span>
            <span class="choice-btn-sub">${currentCase.governmentRulingSub}</span>
          </button>
        </div>
      `;

      footerHtml = `
        <button type="button" id="btn-back-amendment" class="btn-brass">&larr; Amendment</button>
        <button type="button" id="btn-submit-ruling" class="btn-primary" ${canRule ? '' : 'disabled'}>
          Strike Gavel &amp; Rule
        </button>
      `;
    } else if (state.step === 'feedback' && state.lastOutcome) {
      const out = state.lastOutcome;
      const repSign = out.reputationDelta >= 0 ? `+${out.reputationDelta}` : `${out.reputationDelta}`;
      bodyHtml = `
        <div class="feedback-banner ${out.affirmed ? '' : 'overturned'}">
          <div>
            <div style="font-family: 'VarelaRound', sans-serif; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em;">
              Circuit Court of Appeals Decision
            </div>
            <div style="font-size: 17px; font-weight: 700; margin-top: 2px;">
              ${out.affirmed ? 'Your constitutional ruling stands!' : 'Your ruling was reversed on appeal.'}
              (${repSign} Reputation)
            </div>
          </div>
          <div class="stamp-badge ${out.affirmed ? 'affirmed' : 'overturned'}">
            ${out.affirmed ? 'AFFIRMED' : 'OVERTURNED'}
          </div>
        </div>
        <div class="feedback-breakdown">
          <div class="breakdown-item ${out.amendmentCorrect ? 'ok' : 'miss'}">
            <strong>Amendment</strong>
            ${out.amendmentCorrect ? 'Matched: ' : 'Correct: '}${currentCase.correctAmendment} Amendment
          </div>
          <div class="breakdown-item ${out.testCorrect ? 'ok' : 'miss'}">
            <strong>Legal Test</strong>
            ${out.testCorrect ? 'Applied Properly' : 'Misapplied Test'}
          </div>
          <div class="breakdown-item ${out.rulingCorrect ? 'ok' : 'miss'}">
            <strong>Balance Ruling</strong>
            ${out.rulingCorrect ? 'Constitutionally Sound' : 'Reversed on Balance'}
          </div>
        </div>
        <div class="case-brief-box">
          <strong>Appellate Opinion:</strong> ${out.explanation}
        </div>
      `;

      const isLast = state.caseIndex + 1 >= state.totalCases;
      footerHtml = `
        <span class="footer-status">
          ${state.reputation <= 38 || state.consecutiveReversals >= 2 ? 'Warning: Appellate Panel Judicial Review pending!' : 'Docket opinion recorded.'}
        </span>
        <button type="button" id="btn-next-case" class="btn-primary">
          ${isLast ? 'View Bench Summary &rarr;' : 'Next Case &rarr;'}
        </button>
      `;
    }

    const tabClass = (t: 'evidence' | 'amendment' | 'ruling') => {
      if (state.step === t) return 'step-tab active';
      if (t === 'evidence' && state.step !== 'evidence') return 'step-tab done';
      if (t === 'amendment' && (state.step === 'ruling' || state.step === 'feedback')) return 'step-tab done';
      if (t === 'ruling' && state.step === 'feedback') return 'step-tab done';
      return 'step-tab';
    };

    this.container.innerHTML = `
      ${this.renderHudBar(state)}
      <main class="bench-workspace">
        <aside class="scale-stage-col">
          <div class="scale-readout">
            <div class="scale-readout-title">Brass Justice Scale</div>
            <div class="scale-readout-balance">${balanceLabel}</div>
            <div class="scale-readout-hint">Liberty &larr; &bull; &rarr; State</div>
          </div>
        </aside>
        <section class="docket-panel interactive">
          <div class="docket-header">
            <div>
              <div class="docket-case-num">${currentCase.docketNumber}</div>
              <h2 class="docket-title">${currentCase.title}</h2>
            </div>
            <div class="step-tabs">
              <button type="button" class="${tabClass('evidence')}" data-step-tab="evidence">1. Evidence</button>
              <button type="button" class="${tabClass('amendment')}" data-step-tab="amendment">2. Amendment</button>
              <button type="button" class="${tabClass('ruling')}" data-step-tab="ruling">3. Ruling</button>
            </div>
          </div>
          <div class="docket-body">${bodyHtml}</div>
          <div class="docket-footer">${footerHtml}</div>
        </section>
      </main>
    `;

    this.bindDeskListeners(state);
  }

  private bindDeskListeners(state: GameStateSnapshot): void {
    this.container.querySelector('#btn-mute-toggle')?.addEventListener('click', () => {
      this.controller.toggleMute();
    });

    if (state.step !== 'feedback') {
      const currentCase = this.controller.getCurrentCase();
      const eventPending = Boolean(currentCase.specialEvent && !state.specialEventResolved);

      this.container.querySelectorAll<HTMLButtonElement>('[data-step-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.stepTab as 'evidence' | 'amendment' | 'ruling';
          if (target === 'evidence') this.controller.setStep('evidence');
          else if (target === 'amendment' && !eventPending) this.controller.setStep('amendment');
          else if (target === 'ruling' && !eventPending && state.selectedAmendment) {
            this.controller.setStep('ruling');
          }
        });
      });
    }

    this.container.querySelectorAll<HTMLButtonElement>('[data-evidence]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.evidence) this.controller.inspectEvidence(btn.dataset.evidence);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-event-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.eventChoice) this.controller.resolveSpecialEvent(btn.dataset.eventChoice);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-amendment]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.amendment) {
          this.controller.selectAmendment(btn.dataset.amendment as AmendmentId);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-test]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.test) this.controller.selectLegalTest(btn.dataset.test);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-ruling]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.ruling) this.controller.selectRuling(btn.dataset.ruling as RulingSide);
      });
    });

    this.container.querySelector('#btn-to-amendment')?.addEventListener('click', () => {
      this.controller.setStep('amendment');
    });
    this.container.querySelector('#btn-back-evidence')?.addEventListener('click', () => {
      this.controller.setStep('evidence');
    });
    this.container.querySelector('#btn-to-ruling')?.addEventListener('click', () => {
      this.controller.setStep('ruling');
    });
    this.container.querySelector('#btn-back-amendment')?.addEventListener('click', () => {
      this.controller.setStep('amendment');
    });
    this.container.querySelector('#btn-submit-ruling')?.addEventListener('click', () => {
      this.controller.submitRuling();
    });
    this.container.querySelector('#btn-next-case')?.addEventListener('click', () => {
      this.controller.nextCase();
    });
  }

  private renderHearingModal(state: GameStateSnapshot): void {
    const q = this.controller.getCurrentHearingQuestion();
    if (!q) return;

    const optionsHtml = q.options
      .map(
        (opt) => `
        <button type="button" class="choice-btn" data-hearing-opt="${opt.id}">
          <span class="choice-btn-title">${opt.label}</span>
        </button>`
      )
      .join('');

    this.container.innerHTML = `
      ${this.renderHudBar(state)}
      <div class="modal-backdrop interactive">
        <div class="modal-card hearing">
          <div class="incident-title">Mandatory Judicial Review Hearing</div>
          <h2 class="docket-title">Appellate Panel Summons (${state.hearingIndex + 1} / ${state.hearingTotal})</h2>
          <p style="margin: 0; font-size: 14.5px; color: var(--ink-muted);">
            Repeated reversals have triggered a review of your seat. Answer at least 2 of 3 constitutional principles accurately to retain your bench.
          </p>
          ${
            state.hearingFeedback
              ? `<div class="case-brief-box">${state.hearingFeedback}</div>`
              : ''
          }
          <div class="case-brief-box">
            <strong>Panel Question:</strong> ${q.prompt}
          </div>
          <div class="choice-list">${optionsHtml}</div>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-mute-toggle')?.addEventListener('click', () => {
      this.controller.toggleMute();
    });
    this.container.querySelectorAll<HTMLButtonElement>('[data-hearing-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.hearingOpt) this.controller.answerHearing(btn.dataset.hearingOpt);
      });
    });
  }

  private renderBenchSummary(state: GameStateSnapshot): void {
    const heard = state.affirmedCount + state.overturnedCount;
    const affirmPct = heard > 0 ? Math.round((state.affirmedCount / heard) * 100) : 0;
    const rec = this.controller.getLifetimeRecord();

    this.container.innerHTML = `
      <div class="modal-backdrop interactive">
        <div class="modal-card" style="text-align: center; align-items: center;">
          <img class="title-seal" src="assets/sprites/seal_emblem.png" alt="Judicial Seal" />
          <p class="title-kicker">${state.removedFromBench ? 'Appellate Panel Removal' : 'Term Concluded'}</p>
          <h2 class="title-heading" style="font-size: 30px;">${state.player.rank}</h2>
          <div class="summary-stats" style="width: 100%;">
            <div class="stat-tile">
              <div class="val">${heard}</div>
              <div class="lbl">Cases Heard</div>
            </div>
            <div class="stat-tile">
              <div class="val">${affirmPct}%</div>
              <div class="lbl">Affirmance Rate</div>
            </div>
            <div class="stat-tile">
              <div class="val">${state.reputation}/100</div>
              <div class="lbl">Reputation</div>
            </div>
          </div>
          <div class="case-brief-box" style="width: 100%; text-align: left;">
            <strong>Docket Record:</strong> ${state.affirmedCount} Affirmed, ${state.overturnedCount} Overturned,
            ${state.specialActionsProper} Special Bench Orders upheld.
            Lifetime Best: ${rec.bestAffirmancePct}% Affirmance &middot; ${rec.bestReputation}/100 Reputation.
          </div>
          <button type="button" id="btn-restart-term" class="btn-primary">Preside New Term</button>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-restart-term')?.addEventListener('click', () => {
      this.controller.startNewTerm();
    });
  }
}

import EventEmitter from 'eventemitter3';
import { DeliberationScene } from '../scenes/DeliberationScene';
import { CourtAudio } from '../audio';
import {
  BurdenStandard,
  CaseData,
  CaseResult,
  ExhibitData,
  ExhibitPlacement,
  JurorData,
  PersistentRecord,
  VerdictChoice,
} from '../types';

export class CourtroomUI {
  private bus: EventEmitter;
  private scene: DeliberationScene;
  private audio: CourtAudio;
  private onSaveRecord: (rep: number, perfectCount: number) => void;

  // Cached DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleRecord = document.getElementById('title-record')!;

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private courtBadge = document.getElementById('court-badge')!;
  private caseTitle = document.getElementById('case-title')!;
  private caseCharge = document.getElementById('case-charge')!;
  private hudCaseNum = document.getElementById('hud-case-num')!;
  private hudRep = document.getElementById('hud-rep')!;
  private btnBrief = document.getElementById('btn-brief') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private proofValue = document.getElementById('proof-value')!;
  private proofFill = document.getElementById('proof-fill')!;
  private proofThresholdPin = document.getElementById('proof-threshold-pin')!;
  private proofThresholdTag = document.getElementById('proof-threshold-tag')!;
  private standardPill = document.getElementById('standard-pill')!;
  private hintBanner = document.getElementById('hint-banner')!;

  private dossierId = document.getElementById('dossier-id')!;
  private dossierTitle = document.getElementById('dossier-title')!;
  private dossierSource = document.getElementById('dossier-source')!;
  private dossierBody = document.getElementById('dossier-body')!;
  private dossierActions = document.getElementById('dossier-actions')!;
  private btnWeighPros = document.getElementById('btn-weigh-pros') as HTMLButtonElement;
  private btnWeighDef = document.getElementById('btn-weigh-def') as HTMLButtonElement;
  private btnReject = document.getElementById('btn-reject') as HTMLButtonElement;
  private btnResetExhibit = document.getElementById('btn-reset-exhibit') as HTMLButtonElement;

  private jurorSummaryChip = document.getElementById('juror-summary-chip')!;
  private btnOpenVerdict = document.getElementById('btn-open-verdict') as HTMLButtonElement;

  // Modals
  private verdictModal = document.getElementById('verdict-modal')!;
  private verdictModalTitle = document.getElementById('verdict-modal-title')!;
  private verdictChoicesEl = document.getElementById('verdict-choices')!;
  private standardChoicesEl = document.getElementById('standard-choices')!;
  private verdictPollNote = document.getElementById('verdict-poll-note')!;
  private btnCancelVerdict = document.getElementById('btn-cancel-verdict') as HTMLButtonElement;
  private btnSubmitVerdict = document.getElementById('btn-submit-verdict') as HTMLButtonElement;

  private briefModal = document.getElementById('brief-modal')!;
  private briefTitle = document.getElementById('brief-title')!;
  private briefMeta = document.getElementById('brief-meta')!;
  private briefSummary = document.getElementById('brief-summary')!;
  private briefRules = document.getElementById('brief-rules')!;
  private btnCloseBrief = document.getElementById('btn-close-brief') as HTMLButtonElement;

  private rulingModal = document.getElementById('ruling-modal')!;
  private rulingStamp = document.getElementById('ruling-stamp')!;
  private rulingTitle = document.getElementById('ruling-title')!;
  private rulingDelta = document.getElementById('ruling-delta')!;
  private rulingFeedback = document.getElementById('ruling-feedback')!;
  private rulingCivics = document.getElementById('ruling-civics')!;
  private btnNextCase = document.getElementById('btn-next-case') as HTMLButtonElement;

  private summaryModal = document.getElementById('summary-modal')!;
  private summaryStamp = document.getElementById('summary-stamp')!;
  private summarySub = document.getElementById('summary-sub')!;
  private summaryLedger = document.getElementById('summary-ledger')!;
  private summaryStats = document.getElementById('summary-stats')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private selectedStandard: BurdenStandard | null = null;
  private selectedVerdict: VerdictChoice | null = null;
  private hintTimer: number | null = null;

  constructor(
    bus: EventEmitter,
    scene: DeliberationScene,
    audio: CourtAudio,
    onSaveRecord: (rep: number, perfectCount: number) => void
  ) {
    this.bus = bus;
    this.scene = scene;
    this.audio = audio;
    this.onSaveRecord = onSaveRecord;

    // Gate start button until scene-ready
    this.btnStart.disabled = true;
    this.bindDomEvents();
    this.bindBusEvents();
    this.syncMuteLabel();
  }

  public showRecord(record: PersistentRecord): void {
    if (record.sessionsCompleted > 0) {
      this.titleRecord.textContent = `Best Foreperson Standing: ${record.bestReputation}/100 • Sessions Completed: ${record.sessionsCompleted}`;
    } else {
      this.titleRecord.textContent = '5 Alternating Criminal & Civil Cases • Drag or Click Evidence Folders';
    }
  }

  private bindDomEvents(): void {
    const startGame = () => {
      if (this.btnStart.disabled) return;
      this.titleOverlay.classList.add('hidden');
      this.hudTop.classList.remove('hidden');
      this.hudBottom.classList.remove('hidden');
      this.scene.startNewSession();
    };

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      startGame();
    });

    this.titleOverlay.addEventListener('click', () => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        startGame();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (
        !this.titleOverlay.classList.contains('hidden') &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        startGame();
      }
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.syncMuteLabel();
    });

    this.btnBrief.addEventListener('click', () => {
      this.audio.playSfx('paper');
      this.openBriefModal();
    });

    this.btnCloseBrief.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.briefModal.classList.add('hidden');
    });

    this.btnWeighPros.addEventListener('click', () => {
      const ex = this.scene.getSelectedExhibit();
      if (ex) this.scene.placeExhibit(ex.id, 'prosecution');
    });

    this.btnWeighDef.addEventListener('click', () => {
      const ex = this.scene.getSelectedExhibit();
      if (ex) this.scene.placeExhibit(ex.id, 'defense');
    });

    this.btnReject.addEventListener('click', () => {
      const ex = this.scene.getSelectedExhibit();
      if (ex) this.scene.placeExhibit(ex.id, 'rejected');
    });

    this.btnResetExhibit.addEventListener('click', () => {
      const ex = this.scene.getSelectedExhibit();
      if (ex) this.scene.placeExhibit(ex.id, 'table');
    });

    this.btnOpenVerdict.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.openVerdictModal();
    });

    this.btnCancelVerdict.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.verdictModal.classList.add('hidden');
    });

    this.standardChoicesEl.querySelectorAll<HTMLButtonElement>('.choice-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.selectedStandard = btn.dataset.standard as BurdenStandard;
        this.standardChoicesEl
          .querySelectorAll('.choice-card')
          .forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });

    this.btnSubmitVerdict.addEventListener('click', () => {
      if (!this.selectedStandard || !this.selectedVerdict) {
        this.audio.playSfx('warning');
        this.verdictPollNote.textContent =
          'Please select BOTH the legal burden of proof standard and a verdict before stamping.';
        return;
      }
      this.verdictModal.classList.add('hidden');
      const result = this.scene.submitVerdict(this.selectedVerdict, this.selectedStandard);
      this.openRulingModal(result);
    });

    this.btnNextCase.addEventListener('click', () => {
      this.audio.playSfx('paper');
      this.rulingModal.classList.add('hidden');
      this.scene.advanceAfterRuling();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.playSfx('gavel');
      this.summaryModal.classList.add('hidden');
      this.hudTop.classList.remove('hidden');
      this.hudBottom.classList.remove('hidden');
      this.scene.startNewSession();
    });
  }

  private bindBusEvents(): void {
    this.bus.on('scene-ready', () => {
      this.btnStart.disabled = false;
    });

    this.bus.on(
      'case-loaded',
      (payload: {
        caseData: CaseData;
        caseIndex: number;
        totalCases: number;
        reputation: number;
      }) => {
        const { caseData, caseIndex, totalCases, reputation } = payload;
        const isCrim = caseData.courtType === 'criminal';
        this.courtBadge.textContent = isCrim ? 'CRIMINAL TRIAL' : 'CIVIL DISPUTE';
        this.courtBadge.className = `court-badge ${isCrim ? 'criminal' : 'civil'}`;
        this.caseTitle.textContent = `${caseData.caseNumber}: ${caseData.title}`;
        this.caseCharge.textContent = caseData.charge;
        this.hudCaseNum.textContent = `${caseIndex + 1}/${totalCases}`;
        this.hudRep.textContent = String(reputation);

        this.proofThresholdPin.style.left = `${caseData.thresholdPercent}%`;
        this.proofThresholdTag.textContent = isCrim ? '90% DOUBT' : '51% PREPONDERANCE';
        this.proofThresholdTag.className = `proof-threshold-tag ${isCrim ? '' : 'civil'}`;
        this.standardPill.innerHTML = isCrim
          ? 'Beyond a Reasonable Doubt<br/>Unanimous (6/6)'
          : 'Preponderance of Evidence<br/>Majority (≥4/6)';

        this.btnWeighPros.textContent = isCrim ? 'Weigh for Prosecution' : 'Weigh for Plaintiff';

        // Case 1 guided onboarding tip
        if (caseIndex === 0) {
          this.showHint(
            'Tip: Drag or click folders to weigh verified evidence on the Brass Scale, and stamp Hearsay into the Crimson Tray.',
            false,
            8500
          );
        } else {
          this.showHint(
            isCrim
              ? `Criminal Trial convened: Requires ≥90% proof and a unanimous 6/6 jury to convict.`
              : `Civil Dispute convened: Requires >50% proof and a majority (≥4/6) jury to find liable.`,
            false,
            6000
          );
        }
      }
    );

    this.bus.on(
      'exhibit-selected',
      (payload: { exhibit: ExhibitData | null; placement: ExhibitPlacement }) => {
        const { exhibit, placement } = payload;
        if (!exhibit) {
          this.dossierActions.classList.add('hidden');
          return;
        }
        this.dossierId.textContent = exhibit.label;
        this.dossierTitle.textContent = exhibit.title;
        this.dossierSource.textContent = exhibit.source;
        this.dossierBody.textContent = exhibit.summary;
        this.dossierActions.classList.remove('hidden');
        this.btnResetExhibit.classList.toggle('hidden', placement === 'table');
      }
    );

    this.bus.on(
      'state-updated',
      (payload: {
        snapshot: { proofPercent: number; thresholdPercent: number; reputation: number };
        caseData: CaseData;
        affirming: number;
        acquitting: number;
        undecided: number;
      }) => {
        const { snapshot, caseData, affirming, acquitting } = payload;
        this.hudRep.textContent = String(snapshot.reputation);
        this.proofValue.textContent = `${snapshot.proofPercent}% / REQ ${snapshot.thresholdPercent}%`;
        this.proofFill.style.width = `${snapshot.proofPercent}%`;
        this.proofFill.classList.toggle(
          'cleared',
          snapshot.proofPercent >= snapshot.thresholdPercent
        );

        const isCrim = caseData.courtType === 'criminal';
        const affirmWord = isCrim ? 'Guilty' : 'Liable';
        const acquitWord = isCrim ? 'Not Guilty' : 'Not Liable';
        this.jurorSummaryChip.innerHTML = `Jury Poll: <strong>${affirming}/6 ${affirmWord}</strong> • ${acquitting}/6 ${acquitWord}`;
      }
    );

    this.bus.on('judicial-notice', (payload: { text: string; isWarning: boolean }) => {
      this.showHint(payload.text, payload.isWarning, 5200);
    });

    this.bus.on(
      'juror-clicked',
      (payload: { juror: JurorData; vote: string; quote: string }) => {
        this.showHint(
          `Juror ${payload.juror.name} (${payload.juror.role}): "${payload.quote}"`,
          false,
          5600
        );
      }
    );

    this.bus.on('request-verdict-modal', () => {
      this.openVerdictModal();
    });

    this.bus.on(
      'session-complete',
      (payload: { results: CaseResult[]; reputation: number }) => {
        this.openSummaryModal(payload.results, payload.reputation);
      }
    );
  }

  private openBriefModal(): void {
    const c = this.scene.getCurrentCase();
    this.briefTitle.textContent = `${c.caseNumber} — ${c.title}`;
    this.briefMeta.textContent = `${c.courtType === 'criminal' ? 'CRIMINAL COURT' : 'CIVIL COURT'} • ${c.charge}`;
    this.briefSummary.textContent = c.summary;
    this.briefRules.innerHTML =
      c.courtType === 'criminal'
        ? '<strong>Criminal Standard:</strong> Must reach <strong>≥90%</strong> verified proof ("Beyond a Reasonable Doubt") AND a <strong>6/6 Unanimous</strong> jury to convict. Otherwise, acquit (Not Guilty). Applying a 51% civil standard causes a Mistrial.'
        : '<strong>Civil Standard:</strong> Must exceed <strong>50%</strong> verified proof ("Preponderance of the Evidence") AND a <strong>≥4/6 Majority</strong> jury to find Liable. Otherwise, find Not Liable.';
    this.briefModal.classList.remove('hidden');
  }

  private openVerdictModal(): void {
    const c = this.scene.getCurrentCase();
    const snap = this.scene.getSnapshot();
    const isCrim = c.courtType === 'criminal';

    this.verdictModalTitle.textContent = `Verdict Form — ${c.title}`;
    this.selectedStandard = null;
    this.selectedVerdict = null;

    this.standardChoicesEl
      .querySelectorAll('.choice-card')
      .forEach((b) => b.classList.remove('selected'));

    const options: Array<{ id: VerdictChoice; title: string; desc: string }> = isCrim
      ? [
          {
            id: 'guilty',
            title: 'GUILTY',
            desc: 'Requires ≥90% proof & 6/6 unanimous jury.',
          },
          {
            id: 'not_guilty',
            title: 'NOT GUILTY',
            desc: 'Reasonable doubt remains (<90% proof).',
          },
          {
            id: 'hung_jury',
            title: 'HUNG JURY',
            desc: 'Deadlock — triggers mistrial & review board.',
          },
        ]
      : [
          {
            id: 'liable',
            title: 'LIABLE',
            desc: 'Requires >50% proof & majority (≥4/6) jury.',
          },
          {
            id: 'not_liable',
            title: 'NOT LIABLE',
            desc: 'Plaintiff did not prove claim >50%.',
          },
          {
            id: 'hung_jury',
            title: 'HUNG JURY',
            desc: 'Deadlock — triggers mistrial & review board.',
          },
        ];

    this.verdictChoicesEl.innerHTML = '';
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card';
      btn.dataset.verdict = opt.id;
      btn.innerHTML = `<strong>${opt.title}</strong><span>${opt.desc}</span>`;
      btn.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.selectedVerdict = opt.id;
        this.verdictChoicesEl
          .querySelectorAll('.choice-card')
          .forEach((b) => b.classList.toggle('selected', b === btn));
      });
      this.verdictChoicesEl.appendChild(btn);
    }

    this.verdictPollNote.innerHTML = `<strong>Current Scale Reading:</strong> ${snap.proofPercent}% proof (Threshold: ${snap.thresholdPercent}%) • <strong>Jurors Affirming:</strong> ${snap.jurorsAffirming}/6.`;
    this.verdictModal.classList.remove('hidden');
  }

  private openRulingModal(result: CaseResult): void {
    const c = this.scene.getCurrentCase();
    const isGood = result.correct && !result.mistrial;

    this.rulingStamp.textContent = isGood
      ? 'VERDICT UPHELD'
      : result.chosenStandard !== c.requiredStandard
        ? 'MISTRIAL — WRONG STANDARD'
        : result.chosenVerdict === 'hung_jury'
          ? 'MISTRIAL — HUNG JURY'
          : 'REVIEW BOARD REPRIMAND';
    this.rulingStamp.className = `ruling-stamp ${isGood ? 'good' : 'bad'}`;
    this.rulingTitle.textContent = `${c.title} — Court Ruling`;

    const sign = result.reputationDelta >= 0 ? '+' : '';
    this.rulingDelta.textContent = `Foreperson Standing: ${sign}${result.reputationDelta} pts • Hearsay Filtered: ${result.hearsayCaught}/${result.hearsayTotal} • Scale Proof: ${result.finalProof}%`;

    if (isGood) {
      this.rulingFeedback.textContent = `Exemplary deliberation! You applied the proper ${
        c.courtType === 'criminal' ? 'Beyond a Reasonable Doubt' : 'Preponderance of the Evidence'
      } standard and delivered the legally sound verdict (${result.chosenVerdict
        .replace('_', ' ')
        .toUpperCase()}).`;
    } else if (result.chosenStandard !== c.requiredStandard) {
      this.rulingFeedback.textContent = `MISTRIAL DECLARED: You applied the wrong constitutional burden of proof! ${
        c.courtType === 'criminal'
          ? 'Applying a 51% civil preponderance standard to a criminal felony violates Due Process.'
          : 'Civil disputes use Preponderance of the Evidence (>50%), not the 90% criminal standard.'
      }`;
    } else if (result.chosenVerdict === 'hung_jury') {
      this.rulingFeedback.textContent =
        'The trial ended in a Hung Jury. The Public Review Board recorded a reputation penalty for failing to reach a verdict.';
    } else {
      this.rulingFeedback.textContent = `The Public Review Board overturned the verdict. Based on the admissible evidence (${result.finalProof}% proof vs. ${c.thresholdPercent}% required), the legally sound verdict was ${c.correctVerdict
        .replace('_', ' ')
        .toUpperCase()}.`;
    }

    this.rulingCivics.innerHTML = `<strong>Civic Principle:</strong> ${c.civicsLesson}`;

    const isLast =
      this.scene.getSnapshot().reputation <= 0 ||
      this.scene.getSnapshot().caseIndex + 1 >= this.scene.getSnapshot().totalCases;
    this.btnNextCase.textContent = isLast ? 'VIEW REVIEW BOARD REPORT' : 'NEXT CASE ON DOCKET';
    this.rulingModal.classList.remove('hidden');
  }

  private openSummaryModal(results: CaseResult[], reputation: number): void {
    const perfectCount = results.filter((r) => r.correct).length;
    const totalHearsayCaught = results.reduce((s, r) => s + r.hearsayCaught, 0);
    const totalHearsay = results.reduce((s, r) => s + r.hearsayTotal, 0);

    this.onSaveRecord(reputation, perfectCount);

    let rank = 'DISTINGUISHED FOREPERSON';
    let good = true;
    if (reputation < 40) {
      rank = 'DISMISSED BY REVIEW BOARD';
      good = false;
    } else if (reputation < 75) {
      rank = 'UNDER JUDICIAL REVIEW';
      good = false;
    } else if (reputation < 90) {
      rank = 'HONORABLE CITIZEN JUROR';
    }

    this.summaryStamp.textContent = rank;
    this.summaryStamp.className = `ruling-stamp ${good ? 'good' : 'bad'}`;
    this.summarySub.textContent = `Final Foreperson Standing: ${reputation}/100 • Cases Upheld: ${perfectCount}/${results.length}`;

    this.summaryLedger.innerHTML = '';
    for (const r of results) {
      const row = document.createElement('div');
      row.className = 'ledger-row';
      row.innerHTML = `
        <span><strong>${r.caseTitle}</strong> (${r.courtType.toUpperCase()}) — ${r.chosenVerdict.replace('_', ' ').toUpperCase()}</span>
        <span class="ledger-badge ${r.correct ? 'ok' : 'err'}">${r.correct ? 'UPHELD' : r.mistrial ? 'MISTRIAL' : 'OVERTURNED'}</span>
      `;
      this.summaryLedger.appendChild(row);
    }

    this.summaryStats.innerHTML = `<strong>Hearsay &amp; Exclusionary Accuracy:</strong> ${totalHearsayCaught}/${totalHearsay} inadmissible exhibits properly filtered.<br/><strong>Key Takeaway:</strong> Criminal trials demand Beyond a Reasonable Doubt (≥90% &amp; unanimous), while Civil disputes require a Preponderance of the Evidence (&gt;50% &amp; majority).`;

    this.summaryModal.classList.remove('hidden');
  }

  private showHint(text: string, isWarning: boolean, durationMs: number): void {
    this.hintBanner.textContent = text;
    this.hintBanner.classList.toggle('warning', isWarning);
    this.hintBanner.classList.remove('hidden');
    if (this.hintTimer !== null) {
      window.clearTimeout(this.hintTimer);
    }
    this.hintTimer = window.setTimeout(() => {
      this.hintBanner.classList.add('hidden');
      this.hintTimer = null;
    }, durationMs);
  }

  private syncMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  }
}

import {
  BarrierType,
  DiffusionType,
  PredictionResult,
  SaveState,
  ScenarioConfig,
  TooltipData,
} from '../types';
import { BARRIER_META, MECHANISM_META, SCENARIOS, getScenarioById } from '../data/scenarios';
import { GameAudio } from '../systems/audio';

export interface HudActions {
  onStartGame: () => void;
  onSelectScenario: (id: string) => void;
  onUnlockScenario: (id: string) => boolean;
  onSubmitPrediction: (mechanism: DiffusionType, barrier: BarrierType) => PredictionResult | null;
  onTogglePlay: () => boolean;
  onReplay: () => void;
  onToggleSpeed: () => 1 | 2;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
}

export class HudController {
  private audio: GameAudio;
  private actions: HudActions;

  private selectedMechanism: DiffusionType | null = null;
  private selectedBarrier: BarrierType | null = null;
  private toastTimer: number | null = null;
  private currentSave!: SaveState;
  private currentScenario: ScenarioConfig = SCENARIOS[0];

  // Cached DOM references
  private titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnScenarios = document.getElementById('btn-scenarios') as HTMLButtonElement;
  private hudScenarioName = document.getElementById('hud-scenario-name') as HTMLSpanElement;
  private hudScenarioEra = document.getElementById('hud-scenario-era') as HTMLSpanElement;
  private hudRp = document.getElementById('hud-rp') as HTMLSpanElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLSpanElement;
  private btnTogglePanel = document.getElementById('btn-toggle-panel') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private diagnosisPanel = document.getElementById('diagnosis-panel') as HTMLElement;
  private btnClosePanel = document.getElementById('btn-close-panel') as HTMLButtonElement;
  private panelTitle = document.getElementById('panel-title') as HTMLHeadingElement;
  private panelHearth = document.getElementById('panel-hearth') as HTMLDivElement;
  private panelBrief = document.getElementById('panel-brief') as HTMLDivElement;
  private step1Status = document.getElementById('step1-status') as HTMLSpanElement;
  private step2Status = document.getElementById('step2-status') as HTMLSpanElement;
  private btnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;

  private btnPlayPause = document.getElementById('btn-play-pause') as HTMLButtonElement;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private timelinePhase = document.getElementById('timeline-phase') as HTMLSpanElement;
  private timelineYear = document.getElementById('timeline-year') as HTMLSpanElement;
  private timelineFill = document.getElementById('timeline-fill') as HTMLDivElement;

  private btnZoomOut = document.getElementById('btn-zoom-out') as HTMLButtonElement;
  private btnZoomReset = document.getElementById('btn-zoom-reset') as HTMLButtonElement;
  private btnZoomIn = document.getElementById('btn-zoom-in') as HTMLButtonElement;

  private tooltipEl = document.getElementById('map-tooltip') as HTMLDivElement;
  private ttKind = document.getElementById('tt-kind') as HTMLDivElement;
  private ttName = document.getElementById('tt-name') as HTMLDivElement;
  private ttNote = document.getElementById('tt-note') as HTMLDivElement;
  private ttBadge = document.getElementById('tt-badge') as HTMLDivElement;

  private toastBanner = document.getElementById('toast-banner') as HTMLDivElement;

  private scenarioModal = document.getElementById('scenario-modal') as HTMLDivElement;
  private scenarioGrid = document.getElementById('scenario-grid') as HTMLDivElement;
  private btnCloseScenarios = document.getElementById('btn-close-scenarios') as HTMLButtonElement;

  private feedbackModal = document.getElementById('feedback-modal') as HTMLDivElement;
  private fbTitle = document.getElementById('fb-title') as HTMLHeadingElement;
  private fbBanner = document.getElementById('fb-banner') as HTMLDivElement;
  private fbVerdict = document.getElementById('fb-verdict') as HTMLSpanElement;
  private fbPoints = document.getElementById('fb-points') as HTMLSpanElement;
  private fbBody = document.getElementById('fb-body') as HTMLDivElement;
  private fbRoute = document.getElementById('fb-route') as HTMLDivElement;
  private btnCloseFeedback = document.getElementById('btn-close-feedback') as HTMLButtonElement;
  private btnFbReplay = document.getElementById('btn-fb-replay') as HTMLButtonElement;
  private btnFbNext = document.getElementById('btn-fb-next') as HTMLButtonElement;

  constructor(audio: GameAudio, actions: HudActions) {
    this.audio = audio;
    this.actions = actions;
    this.bindEvents();
    this.updateMuteIcon();
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Begin Fieldwork';
  }

  public hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
    const uiRoot = document.getElementById('ui-root');
    uiRoot?.classList.remove('hud-hidden');
    if (window.innerHeight <= 460) {
      this.diagnosisPanel.classList.add('collapsed');
    }
  }

  public syncState(save: SaveState, scenario: ScenarioConfig): void {
    this.currentSave = save;
    this.currentScenario = scenario;

    this.hudScenarioName.textContent = scenario.title;
    this.hudScenarioEra.textContent = scenario.era;
    this.hudRp.textContent = String(save.researchPoints);
    this.hudStreak.textContent = `${save.streak}×`;

    this.panelTitle.textContent = scenario.title;
    this.panelHearth.textContent = `Hearth: ${scenario.hearthName}`;
    this.panelBrief.textContent = scenario.brief;

    this.clearSelections();
    this.renderScenarioModal();
  }

  public updateWaveBar(progress: number, year: number, phaseLabel: string): void {
    this.timelineFill.style.width = `${Math.round(progress * 100)}%`;
    this.timelinePhase.textContent = phaseLabel;
    this.timelineYear.textContent = year < 0 ? `${Math.abs(year)} BCE` : `Year ${year}`;
  }

  public setPlayButtonState(playing: boolean): void {
    this.btnPlayPause.textContent = playing ? '⏸' : '▶';
  }

  public setSpeedButtonState(speed: 1 | 2): void {
    this.btnSpeed.textContent = `${speed}×`;
    this.btnSpeed.classList.toggle('active', speed === 2);
  }

  public showTooltip(tip: TooltipData | null): void {
    if (!tip) {
      this.tooltipEl.classList.remove('visible');
      return;
    }
    this.ttKind.textContent = tip.kind;
    this.ttName.textContent = tip.name;
    this.ttNote.textContent = tip.note;
    if (tip.badge) {
      this.ttBadge.textContent = tip.badge;
      this.ttBadge.style.display = 'inline-block';
    } else {
      this.ttBadge.style.display = 'none';
    }

    this.tooltipEl.classList.add('visible');
    const pad = 16;
    const rect = this.tooltipEl.getBoundingClientRect();
    let x = tip.screenX + 16;
    let y = tip.screenY - rect.height - 12;
    if (x + rect.width + pad > window.innerWidth) {
      x = Math.max(pad, tip.screenX - rect.width - 16);
    }
    if (y < pad) {
      y = Math.min(window.innerHeight - rect.height - pad, tip.screenY + 18);
    }
    this.tooltipEl.style.left = `${Math.round(x)}px`;
    this.tooltipEl.style.top = `${Math.round(y)}px`;
  }

  public showToast(message: string): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('show');
    }, 3200);
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.actions.onStartGame();
    });

    this.btnScenarios.addEventListener('click', () => {
      this.audio.playClick();
      this.renderScenarioModal();
      this.scenarioModal.classList.remove('hidden');
    });

    this.btnCloseScenarios.addEventListener('click', () => {
      this.audio.playClick();
      this.scenarioModal.classList.add('hidden');
    });

    this.scenarioModal.addEventListener('click', (e) => {
      if (e.target === this.scenarioModal) {
        this.scenarioModal.classList.add('hidden');
      }
    });

    this.btnTogglePanel.addEventListener('click', () => {
      this.audio.playClick();
      this.diagnosisPanel.classList.toggle('collapsed');
    });

    this.btnClosePanel.addEventListener('click', () => {
      this.audio.playClick();
      this.diagnosisPanel.classList.add('collapsed');
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteIcon();
    });

    // Mechanism choice buttons
    document.querySelectorAll<HTMLButtonElement>('#mechanism-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const val = btn.dataset.mechanism as DiffusionType;
        this.selectedMechanism = val;
        document
          .querySelectorAll('#mechanism-choices .choice-btn')
          .forEach((b) => b.classList.toggle('selected', b === btn));
        this.step1Status.textContent = MECHANISM_META[val].label.replace(' Diffusion', '');
        this.updateSubmitEnabled();
      });
    });

    // Barrier choice buttons
    document.querySelectorAll<HTMLButtonElement>('#barrier-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const val = btn.dataset.barrier as BarrierType;
        this.selectedBarrier = val;
        document
          .querySelectorAll('#barrier-choices .choice-btn')
          .forEach((b) => b.classList.toggle('selected', b === btn));
        this.step2Status.textContent = BARRIER_META[val].label;
        this.updateSubmitEnabled();
      });
    });

    this.btnSubmit.addEventListener('click', () => {
      if (!this.selectedMechanism || !this.selectedBarrier) return;
      const result = this.actions.onSubmitPrediction(this.selectedMechanism, this.selectedBarrier);
      if (result) {
        this.showFeedbackModal(result);
      }
    });

    this.btnPlayPause.addEventListener('click', () => {
      this.audio.playClick();
      const playing = this.actions.onTogglePlay();
      this.setPlayButtonState(playing);
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.playClick();
      this.actions.onReplay();
      this.setPlayButtonState(true);
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.playClick();
      const speed = this.actions.onToggleSpeed();
      this.setSpeedButtonState(speed);
    });

    this.btnZoomIn.addEventListener('click', () => {
      this.audio.playClick();
      this.actions.onZoomIn();
    });
    this.btnZoomOut.addEventListener('click', () => {
      this.audio.playClick();
      this.actions.onZoomOut();
    });
    this.btnZoomReset.addEventListener('click', () => {
      this.audio.playClick();
      this.actions.onZoomReset();
    });

    this.btnCloseFeedback.addEventListener('click', () => {
      this.audio.playClick();
      this.feedbackModal.classList.add('hidden');
    });

    this.btnFbReplay.addEventListener('click', () => {
      this.audio.playClick();
      this.feedbackModal.classList.add('hidden');
      this.actions.onReplay();
      this.setPlayButtonState(true);
    });

    this.btnFbNext.addEventListener('click', () => {
      this.audio.playClick();
      this.feedbackModal.classList.add('hidden');
      this.renderScenarioModal();
      this.scenarioModal.classList.remove('hidden');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        if ((e.key === 'Enter' || e.key === ' ') && !this.btnStart.disabled) {
          e.preventDefault();
          this.btnStart.click();
        }
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        this.btnPlayPause.click();
      } else if (e.key === 'r' || e.key === 'R') {
        this.btnReplay.click();
      } else if (e.key === 'm' || e.key === 'M') {
        this.btnMute.click();
      } else if (e.key === 'Escape') {
        this.scenarioModal.classList.add('hidden');
        this.feedbackModal.classList.add('hidden');
      }
    });
  }

  private clearSelections(): void {
    this.selectedMechanism = null;
    this.selectedBarrier = null;
    document
      .querySelectorAll('#mechanism-choices .choice-btn, #barrier-choices .choice-btn')
      .forEach((b) => b.classList.remove('selected'));
    this.step1Status.textContent = 'Select one';
    this.step2Status.textContent = 'Select one';
    this.updateSubmitEnabled();
  }

  private updateSubmitEnabled(): void {
    this.btnSubmit.disabled = !(this.selectedMechanism && this.selectedBarrier);
  }

  private updateMuteIcon(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  private renderScenarioModal(): void {
    if (!this.currentSave) return;
    this.scenarioGrid.innerHTML = '';

    for (const sc of SCENARIOS) {
      const unlocked = this.currentSave.unlockedIds.includes(sc.id);
      const solved = this.currentSave.solvedIds.includes(sc.id);
      const isActive = sc.id === this.currentScenario.id;

      const card = document.createElement('div');
      card.className = `scenario-card${isActive ? ' active' : ''}${unlocked ? '' : ' locked'}`;

      const statusClass = solved ? 'solved' : unlocked ? 'open' : 'locked';
      const statusText = solved ? '✓ Diagnosed' : unlocked ? 'Open' : `${sc.unlockCost} RP`;

      card.innerHTML = `
        <div class="sc-top">
          <span class="sc-name">${sc.title}</span>
          <span class="sc-status ${statusClass}">${statusText}</span>
        </div>
        <div class="sc-meta"><strong>${sc.era}</strong> · ${sc.hearthName}</div>
        <div class="sc-meta">${sc.traitCategory}</div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          this.audio.playClick();
          this.scenarioModal.classList.add('hidden');
          this.actions.onSelectScenario(sc.id);
        });
      } else {
        const canAfford = this.currentSave.researchPoints >= sc.unlockCost;
        const unlockBtn = document.createElement('button');
        unlockBtn.className = 'sc-unlock-btn';
        unlockBtn.disabled = !canAfford;
        unlockBtn.textContent = canAfford
          ? `Unlock Scenario (${sc.unlockCost} RP)`
          : `Need ${sc.unlockCost} RP`;
        unlockBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.actions.onUnlockScenario(sc.id)) {
            this.scenarioModal.classList.add('hidden');
          }
        });
        card.appendChild(unlockBtn);
      }

      this.scenarioGrid.appendChild(card);
    }
  }

  private showFeedbackModal(result: PredictionResult): void {
    const sc = getScenarioById(result.scenarioId);
    this.fbTitle.textContent = `Field Report: ${sc.title}`;

    this.fbBanner.classList.remove('success', 'partial', 'miss');
    if (result.fullyCorrect) {
      this.fbBanner.classList.add('success');
      this.fbVerdict.textContent =
        result.streak > 1
          ? `Spot-On Diagnosis! (${result.streak}× Streak)`
          : 'Spot-On Diagnosis!';
      this.fbPoints.textContent = `+${result.pointsAwarded} RP`;
    } else if (result.mechanismCorrect || result.barrierCorrect) {
      this.fbBanner.classList.add('partial');
      this.fbVerdict.textContent = result.mechanismCorrect
        ? 'Mechanism Correct — Check the Barrier!'
        : 'Barrier Correct — Check the Mechanism!';
      this.fbPoints.textContent = `+${result.pointsAwarded} RP`;
    } else {
      this.fbBanner.classList.add('miss');
      this.fbVerdict.textContent = 'Re-Examine the Wave Pattern';
      this.fbPoints.textContent = '+0 RP';
    }

    const bonusLine =
      result.fullyCorrect && (result.speedBonus > 0 || result.streakMultiplier > 1)
        ? `<p style="margin:0 0 10px;color:#8d5114;font-weight:700;">Speed Bonus: +${result.speedBonus} RP · Streak Multiplier: ${result.streakMultiplier.toFixed(1)}×</p>`
        : '';

    this.fbBody.innerHTML = `
      ${bonusLine}
      <p style="margin:0 0 8px;"><strong>Mechanism:</strong> ${sc.explanation.mechanismText}</p>
      <p style="margin:0;"><strong>Barrier Effect:</strong> ${sc.explanation.barrierText}</p>
    `;

    if (result.revealedRoute) {
      this.fbRoute.style.display = 'block';
      this.fbRoute.innerHTML = `<strong>✦ Hidden Historical Trade Route Revealed:</strong> ${result.revealedRoute.name} — ${result.revealedRoute.note}`;
    } else {
      this.fbRoute.style.display = 'none';
    }

    this.btnFbNext.textContent =
      result.newlyAffordableIds.length > 0 ? 'Unlock New Scenario →' : 'Scenario Atlas →';

    this.feedbackModal.classList.remove('hidden');
  }
}

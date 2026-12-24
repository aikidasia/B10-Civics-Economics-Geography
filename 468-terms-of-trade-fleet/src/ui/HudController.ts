import {
  evaluateTrade,
  getSaturationMultiplier,
  ROUNDS,
  updateMarketSaturation,
  validateSpecialization,
} from '../economics';
import { SoundController } from '../audio';
import { HarborScene } from '../scenes/HarborScene';
import {
  ExportVolume,
  GameStateSnapshot,
  GoodType,
  MarketSaturation,
  NationId,
  TradeEvaluation,
  TradePhase,
} from '../types';
import { renderPPFChart } from './PPFChart';

export class HudController {
  private sound: SoundController;
  private getScene: () => HarborScene | null;

  private state: GameStateSnapshot;
  private roundFirstTry = true;
  private lastEvaluation: TradeEvaluation | null = null;

  // DOM elements
  private titleOverlay = document.getElementById('title-overlay')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;
  private topHud = document.getElementById('top-hud')!;
  private ledgerDock = document.getElementById('ledger-dock')!;
  private feedbackBanner = document.getElementById('feedback-banner')!;

  private hudRound = document.getElementById('hud-round')!;
  private hudRoundName = document.getElementById('hud-round-name')!;
  private hudWealth = document.getElementById('hud-wealth')!;
  private step1Chip = document.getElementById('step-1-chip')!;
  private step2Chip = document.getElementById('step-2-chip')!;
  private step3Chip = document.getElementById('step-3-chip')!;

  private satChipsBar = document.getElementById('sat-chips-bar')!;
  private satRiceBar = document.getElementById('sat-rice-bar')!;
  private satChipsMult = document.getElementById('sat-chips-mult')!;
  private satRiceMult = document.getElementById('sat-rice-mult')!;

  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start-game') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart-game') as HTMLButtonElement;
  private actionBtn = document.getElementById('action-btn') as HTMLButtonElement;

  private ppfAurelia = document.getElementById('ppf-aurelia') as unknown as SVGSVGElement;
  private ppfBorealis = document.getElementById('ppf-borealis') as unknown as SVGSVGElement;

  private aurMaxChips = document.getElementById('aur-max-chips')!;
  private aurMaxRice = document.getElementById('aur-max-rice')!;
  private borMaxChips = document.getElementById('bor-max-chips')!;
  private borMaxRice = document.getElementById('bor-max-rice')!;

  private aurOcContainer = document.getElementById('aur-oc-choices')!;
  private borOcContainer = document.getElementById('bor-oc-choices')!;
  private aurSpecContainer = document.getElementById('aur-spec-choices')!;
  private borSpecContainer = document.getElementById('bor-spec-choices')!;
  private aurGainReadout = document.getElementById('aur-gain-readout')!;
  private borGainReadout = document.getElementById('bor-gain-readout')!;

  private scaleStatus = document.getElementById('scale-status')!;
  private scaleBeamGroup = document.getElementById('scale-beam-group')!;
  private scaleBeam = document.getElementById('scale-beam')!;
  private scaleRiceLabel = document.getElementById('scale-rice-label')!;
  private totReadout = document.getElementById('tot-readout')!;
  private totSlider = document.getElementById('tot-slider') as HTMLInputElement;
  private tickMin = document.getElementById('tick-min')!;
  private tickMax = document.getElementById('tick-max')!;
  private volSelector = document.getElementById('vol-selector')!;

  private summaryRank = document.getElementById('summary-rank')!;
  private summaryMessage = document.getElementById('summary-message')!;
  private summaryWealth = document.getElementById('summary-wealth')!;
  private summaryAccuracy = document.getElementById('summary-accuracy')!;
  private summaryChips = document.getElementById('summary-chips')!;
  private summaryRice = document.getElementById('summary-rice')!;

  constructor(sound: SoundController, getScene: () => HarborScene | null) {
    this.sound = sound;
    this.getScene = getScene;
    this.state = this.createInitialState();
    this.bindEvents();
    this.updateMuteButton();
  }

  private createInitialState(): GameStateSnapshot {
    const r0 = ROUNDS[0];
    return {
      screen: 'title',
      phase: 'specialize',
      roundIndex: 0,
      totalRounds: ROUNDS.length,
      score: 0,
      lives: 3,
      wealth: 0,
      firstTrySolves: 0,
      totalBonusChips: 0,
      totalBonusRice: 0,
      saturation: { chips: 10, rice: 10 },
      player: {
        selectedOC: { aurelia: null, borealis: null },
        selectedSpec: { aurelia: null, borealis: null },
        totRatio: r0.sliderInitial,
        volume: 'balanced',
      },
    };
  }

  public getState(): GameStateSnapshot {
    return this.state;
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.startGame());
    this.btnRestart.addEventListener('click', () => this.restartGame());

    this.btnMute.addEventListener('click', () => {
      this.sound.toggleMute();
      this.updateMuteButton();
    });

    // Specialization buttons
    const handleSpecClick = (e: Event) => {
      if (this.state.phase !== 'specialize') return;
      const btn = (e.target as HTMLElement).closest('button[data-nation]') as HTMLButtonElement | null;
      if (!btn) return;
      const nation = btn.dataset.nation as NationId;
      const good = btn.dataset.good as GoodType;
      this.state.player.selectedSpec[nation] = good;
      this.sound.play('click');
      this.renderSpecButtons();
    };
    this.aurSpecContainer.addEventListener('click', handleSpecClick);
    this.borSpecContainer.addEventListener('click', handleSpecClick);

    // Terms-of-Trade slider
    this.totSlider.addEventListener('input', () => {
      if (this.state.phase !== 'negotiate') return;
      this.state.player.totRatio = parseFloat(this.totSlider.value);
      this.renderTradePreview();
    });

    // Cargo Volume selector
    this.volSelector.addEventListener('click', (e) => {
      if (this.state.phase !== 'negotiate') return;
      const btn = (e.target as HTMLElement).closest('button[data-vol]') as HTMLButtonElement | null;
      if (!btn) return;
      this.state.player.volume = btn.dataset.vol as ExportVolume;
      this.sound.play('click');
      this.renderVolumeButtons();
      this.renderTradePreview();
    });

    // Primary action button (Lock Specialization / Propose Deal / Next Round)
    this.actionBtn.addEventListener('click', () => this.handlePrimaryAction());

    // Keyboard shortcut: Enter to trigger primary action
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (this.state.screen === 'title') {
          this.startGame();
        } else if (this.state.screen === 'playing' && !this.actionBtn.disabled) {
          this.handlePrimaryAction();
        } else if (this.state.screen === 'gameover') {
          this.restartGame();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.updateMuteButton();
      }
    });
  }

  private updateMuteButton(): void {
    const muted = this.sound.isMuted();
    this.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  }

  public startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('click');
    this.state = this.createInitialState();
    this.state.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.ledgerDock.classList.remove('hidden');

    this.getScene()?.setTitleMode(false);
    this.loadRound(0);
  }

  public restartGame(): void {
    this.startGame();
  }

  private loadRound(index: number): void {
    const round = ROUNDS[index];
    this.state.roundIndex = index;
    this.state.phase = 'specialize';
    this.roundFirstTry = true;
    this.lastEvaluation = null;

    this.state.player.selectedOC = { aurelia: null, borealis: null };
    this.state.player.selectedSpec = { aurelia: null, borealis: null };
    this.state.player.totRatio = round.sliderInitial;

    this.hudRound.textContent = `R${round.id}/${ROUNDS.length}`;
    this.hudRoundName.textContent = round.name;
    this.aurMaxChips.textContent = String(round.aurelia.maxChips);
    this.aurMaxRice.textContent = String(round.aurelia.maxRice);
    this.borMaxChips.textContent = String(round.borealis.maxChips);
    this.borMaxRice.textContent = String(round.borealis.maxRice);

    // Populate OC multiple choice buttons
    this.buildOcChoices('aurelia', this.aurOcContainer, round.aurelia.ocChoices);
    this.buildOcChoices('borealis', this.borOcContainer, round.borealis.ocChoices);

    // Configure slider range
    this.totSlider.min = String(round.sliderMin);
    this.totSlider.max = String(round.sliderMax);
    this.totSlider.step = String(round.sliderStep);
    this.totSlider.value = String(round.sliderInitial);
    this.tickMin.textContent = round.sliderMin.toFixed(1);
    this.tickMax.textContent = round.sliderMax.toFixed(1);

    this.setPhaseUI('specialize');
    this.showFeedback(round.briefing, 'info');
    this.renderHeaderStats();
    this.renderSpecButtons();
    this.renderVolumeButtons();
    this.renderBaselinePPFs();
  }

  private buildOcChoices(nation: NationId, container: HTMLElement, choices: number[]): void {
    container.innerHTML = '';
    for (const val of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = `${val.toFixed(1)}R`;
      btn.dataset.val = String(val);
      btn.addEventListener('click', () => {
        if (this.state.phase !== 'specialize') return;
        this.state.player.selectedOC[nation] = val;
        this.sound.play('click');
        Array.from(container.querySelectorAll('button')).forEach((b) => {
          b.classList.toggle('selected', b === btn);
        });
      });
      container.appendChild(btn);
    }
  }

  private renderSpecButtons(): void {
    const updateGroup = (container: HTMLElement, nation: NationId) => {
      const chosen = this.state.player.selectedSpec[nation];
      const locked = this.state.phase !== 'specialize';
      Array.from(container.querySelectorAll('button')).forEach((btn) => {
        const good = btn.dataset.good as GoodType;
        btn.disabled = locked;
        btn.classList.toggle('selected', chosen === good);
        btn.classList.toggle('chips-sel', chosen === good && good === 'chips');
        btn.classList.toggle('rice-sel', chosen === good && good === 'rice');
      });
    };
    updateGroup(this.aurSpecContainer, 'aurelia');
    updateGroup(this.borSpecContainer, 'borealis');

    const ocLocked = this.state.phase !== 'specialize';
    [this.aurOcContainer, this.borOcContainer].forEach((c) => {
      Array.from(c.querySelectorAll('button')).forEach((b) => {
        (b as HTMLButtonElement).disabled = ocLocked;
      });
    });
  }

  private renderVolumeButtons(): void {
    const enabled = this.state.phase === 'negotiate';
    Array.from(this.volSelector.querySelectorAll('button')).forEach((btn) => {
      const b = btn as HTMLButtonElement;
      b.disabled = !enabled;
      b.classList.toggle('selected', b.dataset.vol === this.state.player.volume);
    });
  }

  private renderHeaderStats(): void {
    this.hudWealth.textContent = `$${this.state.wealth.toLocaleString()}`;
    this.state.score = this.state.wealth;

    const updateSat = (level: number, bar: HTMLElement, multEl: HTMLElement) => {
      const mult = getSaturationMultiplier(level);
      bar.style.width = `${Math.max(6, level)}%`;
      bar.classList.toggle('warn', level >= 55);
      multEl.textContent = `${mult.toFixed(2)}x`;
      multEl.classList.toggle('saturated', mult < 1.0);
    };
    updateSat(this.state.saturation.chips, this.satChipsBar, this.satChipsMult);
    updateSat(this.state.saturation.rice, this.satRiceBar, this.satRiceMult);
  }

  private setPhaseUI(phase: TradePhase): void {
    this.state.phase = phase;

    this.step1Chip.className = `step-chip ${phase === 'specialize' ? 'active' : 'done'}`;
    this.step2Chip.className = `step-chip ${phase === 'negotiate' ? 'active' : phase === 'sailing' || phase === 'results' ? 'done' : ''}`;
    this.step3Chip.className = `step-chip ${phase === 'sailing' || phase === 'results' ? 'active' : ''}`;

    this.totSlider.disabled = phase !== 'negotiate';
    this.renderSpecButtons();
    this.renderVolumeButtons();

    if (phase === 'specialize') {
      this.scaleStatus.textContent = 'STEP 1';
      this.actionBtn.textContent = 'Lock Specialization';
      this.actionBtn.disabled = false;
      this.scaleBeamGroup.setAttribute('transform', 'rotate(0 130 22)');
      this.scaleBeam.setAttribute('fill', '#98b8d0');
    } else if (phase === 'negotiate') {
      this.scaleStatus.textContent = 'NEGOTIATE';
      this.actionBtn.textContent = 'Propose Trade Deal';
      this.actionBtn.disabled = false;
      this.renderTradePreview();
    } else if (phase === 'sailing') {
      this.scaleStatus.textContent = 'SAILING';
      this.actionBtn.textContent = 'Fleet Sailing...';
      this.actionBtn.disabled = true;
    } else if (phase === 'results') {
      this.scaleStatus.textContent = 'SEALED';
      const isLast = this.state.roundIndex >= ROUNDS.length - 1;
      this.actionBtn.textContent = isLast ? 'View Fleet Report' : `Next Strait (R${this.state.roundIndex + 2})`;
      this.actionBtn.disabled = false;
    }
  }

  private showFeedback(text: string, kind: 'info' | 'error' | 'success'): void {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.classList.remove('hidden', 'error', 'success');
    if (kind === 'error') this.feedbackBanner.classList.add('error');
    if (kind === 'success') this.feedbackBanner.classList.add('success');
  }

  private renderBaselinePPFs(): void {
    const round = ROUNDS[this.state.roundIndex];
    const aurAut = { chips: round.aurelia.maxChips / 2, rice: round.aurelia.maxRice / 2 };
    const borAut = { chips: round.borealis.maxChips / 2, rice: round.borealis.maxRice / 2 };

    renderPPFChart(this.ppfAurelia, {
      nation: round.aurelia,
      accentColor: '#f4c152',
      autarky: aurAut,
    });
    renderPPFChart(this.ppfBorealis, {
      nation: round.borealis,
      accentColor: '#34d1bf',
      autarky: borAut,
    });

    this.aurGainReadout.classList.remove('negative');
    this.borGainReadout.classList.remove('negative');
    this.aurGainReadout.innerHTML = `<span>Autarky: ${aurAut.chips}C / ${aurAut.rice}R</span><span>On PPF</span>`;
    this.borGainReadout.innerHTML = `<span>Autarky: ${borAut.chips}C / ${borAut.rice}R</span><span>On PPF</span>`;

    const initToT = this.state.player.totRatio;
    this.totReadout.textContent = `1 Chip = ${initToT.toFixed(2)} Rice`;
    this.scaleRiceLabel.textContent = `${initToT.toFixed(1)} RICE`;
  }

  private renderTradePreview(): void {
    const round = ROUNDS[this.state.roundIndex];
    const evalRes = evaluateTrade(
      round,
      this.state.player.totRatio,
      this.state.player.volume,
      this.state.saturation,
    );
    this.lastEvaluation = evalRes;

    const tot = evalRes.totRicePerChip;
    this.totReadout.textContent = `1 Chip = ${tot.toFixed(2)} Rice`;
    this.scaleRiceLabel.textContent = `${tot.toFixed(2)} RICE`;

    // Tilt the balance beam visually relative to the midpoint of the valid band
    const midValid = (evalRes.minValidToT + evalRes.maxValidToT) / 2;
    const rawTilt = (tot - midValid) * 7.5;
    const clampedTilt = Math.max(-16, Math.min(16, rawTilt));
    this.scaleBeamGroup.setAttribute('transform', `rotate(${clampedTilt.toFixed(1)} 130 22)`);

    // Glowing gold when strictly inside mutually beneficial band, crimson outside
    this.scaleBeam.setAttribute('fill', evalRes.accepted ? '#ffe08a' : '#f45b69');
    this.scaleStatus.textContent = evalRes.accepted ? 'MUTUAL GAIN' : 'OUT OF BAND';

    // Update both PPF charts with live specialized & projected post-trade dots
    renderPPFChart(this.ppfAurelia, {
      nation: round.aurelia,
      accentColor: '#f4c152',
      autarky: evalRes.aurelia.autarky,
      specialized: evalRes.aurelia.specialized,
      postTrade: evalRes.aurelia.postTrade,
      postTradeAccepted: evalRes.aurelia.beyondPPF && evalRes.accepted,
    });

    renderPPFChart(this.ppfBorealis, {
      nation: round.borealis,
      accentColor: '#34d1bf',
      autarky: evalRes.borealis.autarky,
      specialized: evalRes.borealis.specialized,
      postTrade: evalRes.borealis.postTrade,
      postTradeAccepted: evalRes.borealis.beyondPPF && evalRes.accepted,
    });

    const formatGain = (
      el: HTMLElement,
      o: TradeEvaluation['aurelia'],
      maxChips: number,
      maxRice: number,
    ) => {
      const ppfPct = Math.round(((o.postTrade.chips / maxChips + o.postTrade.rice / maxRice) - 1) * 100);
      const ok = o.beyondPPF && evalRes.accepted;
      el.classList.toggle('negative', !ok);
      const badge = ppfPct > 0 ? `+${ppfPct}% > PPF` : `${ppfPct}% PPF`;
      el.innerHTML = `<span>Post: ${o.postTrade.chips}C / ${o.postTrade.rice}R</span><span>${badge}</span>`;
    };
    formatGain(this.aurGainReadout, evalRes.aurelia, round.aurelia.maxChips, round.aurelia.maxRice);
    formatGain(this.borGainReadout, evalRes.borealis, round.borealis.maxChips, round.borealis.maxRice);
  }

  private handlePrimaryAction(): void {
    const round = ROUNDS[this.state.roundIndex];

    if (this.state.phase === 'specialize') {
      const check = validateSpecialization(
        round,
        this.state.player.selectedOC,
        this.state.player.selectedSpec,
      );
      if (!check.valid) {
        this.roundFirstTry = false;
        this.sound.play('reject');
        this.showFeedback(check.message, 'error');
        return;
      }

      this.sound.play('lock');
      this.showFeedback(check.message, 'success');
      this.setPhaseUI('negotiate');
      return;
    }

    if (this.state.phase === 'negotiate') {
      const evalRes = evaluateTrade(
        round,
        this.state.player.totRatio,
        this.state.player.volume,
        this.state.saturation,
      );
      this.lastEvaluation = evalRes;

      if (!evalRes.accepted) {
        this.roundFirstTry = false;
        this.sound.play('reject');
        if (evalRes.rejectingNation) {
          this.getScene()?.flashRejection(evalRes.rejectingNation);
        }
        this.showFeedback(evalRes.reason, 'error');
        return;
      }

      // Deal accepted! Launch container ships!
      this.sound.play('accept');
      this.sound.play('horn');
      this.setPhaseUI('sailing');
      this.showFeedback(evalRes.reason, 'success');

      const scene = this.getScene();
      const finalizeRound = () => {
        this.sound.play('coins');
        if (this.roundFirstTry) {
          this.state.firstTrySolves += 1;
        }
        this.state.wealth += evalRes.totalWealthGain;
        this.state.totalBonusChips += Math.max(0, evalRes.aurelia.gainChips) + Math.max(0, evalRes.borealis.gainChips);
        this.state.totalBonusRice += Math.max(0, evalRes.aurelia.gainRice) + Math.max(0, evalRes.borealis.gainRice);

        // Apply Market Saturation update
        const prevSat = { ...this.state.saturation };
        this.state.saturation = updateMarketSaturation(
          this.state.saturation,
          this.state.player.volume,
          round,
        );

        const satWarning =
          this.state.saturation.chips >= 55 && prevSat.chips < 55
            ? ' Warning: Global Microchips market is now saturated (price multiplier lowered)!'
            : this.state.saturation.rice >= 55 && prevSat.rice < 55
            ? ' Warning: Global Rice market is now saturated (price multiplier lowered)!'
            : '';

        this.renderHeaderStats();
        this.setPhaseUI('results');
        this.showFeedback(
          `Cargo delivered! +$${evalRes.totalWealthGain.toLocaleString()} Fleet Wealth earned beyond both PPFs.${satWarning}`,
          'success',
        );
      };

      if (scene) {
        scene.launchTradeVoyage({
          aureliaExportGood: evalRes.aurelia.exportGood,
          aureliaExportQty: evalRes.aurelia.exportQty,
          borealisExportGood: evalRes.borealis.exportGood,
          borealisExportQty: evalRes.borealis.exportQty,
          aurWealthGain: evalRes.aurelia.wealthGain,
          borWealthGain: evalRes.borealis.wealthGain,
          onComplete: finalizeRound,
        });
      } else {
        finalizeRound();
      }
      return;
    }

    if (this.state.phase === 'results') {
      this.sound.play('click');
      if (this.state.roundIndex + 1 < ROUNDS.length) {
        this.loadRound(this.state.roundIndex + 1);
      } else {
        this.showSummary();
      }
    }
  }

  private showSummary(): void {
    this.state.screen = 'gameover';
    this.summaryOverlay.classList.remove('hidden');

    const rank =
      this.state.firstTrySolves >= 5 && this.state.wealth >= 4200
        ? 'S'
        : this.state.firstTrySolves >= 4
        ? 'A'
        : 'B';

    this.summaryRank.textContent = rank;
    this.summaryWealth.textContent = `$${this.state.wealth.toLocaleString()}`;
    this.summaryAccuracy.textContent = `${this.state.firstTrySolves} / ${ROUNDS.length}`;
    this.summaryChips.textContent = `+${this.state.totalBonusChips}`;
    this.summaryRice.textContent = `+${this.state.totalBonusRice}`;
    this.summaryMessage.textContent =
      rank === 'S'
        ? 'Masterful economic diplomacy! Both ports achieved sustained gains beyond their PPFs while managing global market saturation.'
        : 'Strong maritime trade accord! Review opportunity costs and balanced export volumes to reach Rank S.';
  }
}

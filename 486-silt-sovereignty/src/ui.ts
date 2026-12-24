import type { BasinAudio } from './audio';
import type { BasinSimulation } from './simulation';
import type { CrisisEvent, NationId, SimulationState } from './types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el as T;
}

function trustColor(val: number): string {
  if (val >= 65) return '#38a878';
  if (val >= 40) return '#e29b38';
  return '#d9534f';
}

function releaseDescriptor(val: number): string {
  const pct = Math.round(val * 100);
  if (pct <= 35) return `Hoard (${pct}%)`;
  if (pct >= 75) return `Flood (${pct}%)`;
  return `Balanced (${pct}%)`;
}

export class BasinUI {
  private readonly sim: BasinSimulation;
  private readonly audio: BasinAudio;
  private bannerTimeout: number | null = null;
  private activeMobileTab: NationId = 'vardania';

  private readonly topBar = byId<HTMLElement>('top-bar');
  private readonly bottomDockWrap = byId<HTMLElement>('bottom-dock-wrap');
  private readonly titleOverlay = byId<HTMLElement>('title-overlay');
  private readonly crisisOverlay = byId<HTMLElement>('crisis-overlay');
  private readonly endOverlay = byId<HTMLElement>('end-overlay');
  private readonly eventBanner = byId<HTMLElement>('event-banner');

  private readonly seasonBadge = byId<HTMLElement>('season-badge');
  private readonly seasonLabel = byId<HTMLElement>('season-label');
  private readonly seasonProgressFill = byId<HTMLElement>('season-progress-fill');
  private readonly stabilityPill = byId<HTMLElement>('stability-pill');
  private readonly stabilityFill = byId<HTMLElement>('stability-fill');
  private readonly stabilityVal = byId<HTMLElement>('stability-val');
  private readonly cpVal = byId<HTMLElement>('cp-val');

  private readonly btnStart = byId<HTMLButtonElement>('btn-start');
  private readonly btnRestart = byId<HTMLButtonElement>('btn-restart');
  private readonly btnPause = byId<HTMLButtonElement>('btn-pause');
  private readonly btnSpeed = byId<HTMLButtonElement>('btn-speed');
  private readonly btnStep = byId<HTMLButtonElement>('btn-step');
  private readonly btnMute = byId<HTMLButtonElement>('btn-mute');
  private readonly titleBestScore = byId<HTMLElement>('title-best-score');

  private readonly sliderVardania = byId<HTMLInputElement>('slider-vardania');
  private readonly sliderKaelor = byId<HTMLInputElement>('slider-kaelor');
  private readonly vardaniaReleaseLabel = byId<HTMLElement>('vardania-release-label');
  private readonly kaelorReleaseLabel = byId<HTMLElement>('kaelor-release-label');
  private readonly btnVardaniaSilt = byId<HTMLButtonElement>('btn-vardania-silt');
  private readonly btnVardaniaFish = byId<HTMLButtonElement>('btn-vardania-fish');
  private readonly btnKaelorSilt = byId<HTMLButtonElement>('btn-kaelor-silt');
  private readonly btnKaelorFish = byId<HTMLButtonElement>('btn-kaelor-fish');

  private readonly btnIncentive = byId<HTMLButtonElement>('btn-diplo-incentive');
  private readonly btnSanction = byId<HTMLButtonElement>('btn-diplo-sanction');
  private readonly btnMediate = byId<HTMLButtonElement>('btn-diplo-mediate');

  private readonly crisisTitle = byId<HTMLElement>('crisis-title');
  private readonly crisisDesc = byId<HTMLElement>('crisis-desc');
  private readonly crisisChoices = byId<HTMLElement>('crisis-choices');

  private readonly endEyebrow = byId<HTMLElement>('end-eyebrow');
  private readonly endTitle = byId<HTMLElement>('end-title');
  private readonly endDesc = byId<HTMLElement>('end-desc');
  private readonly endStability = byId<HTMLElement>('end-stability');
  private readonly endRice = byId<HTMLElement>('end-rice');
  private readonly endFish = byId<HTMLElement>('end-fish');
  private readonly endScore = byId<HTMLElement>('end-score');

  constructor(sim: BasinSimulation, audio: BasinAudio) {
    this.sim = sim;
    this.audio = audio;

    // Gate start button until Phaser scene finishes create()
    this.btnStart.disabled = true;

    this.bindControls();
    this.bindSimEvents();
  }

  public setReady(): void {
    this.btnStart.disabled = false;
    this.render(this.sim.state);
  }

  public focusNation(nation: NationId): void {
    this.audio.playClick();
    this.sim.selectTarget(nation);
    this.setMobileTab(nation);
  }

  private setMobileTab(nation: NationId): void {
    this.activeMobileTab = nation;
    const tabs = document.querySelectorAll<HTMLButtonElement>('#mobile-tab-bar [data-tab]');
    tabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === nation);
    });
    (['vardania', 'kaelor', 'samarra'] as NationId[]).forEach((id) => {
      const card = document.getElementById(`card-${id}`);
      card?.classList.toggle('mobile-active', id === nation);
    });
  }

  private bindControls(): void {
    const startAction = () => {
      if (this.btnStart.disabled) return;
      this.audio.unlockAndStartBgm();
      this.audio.playDiplomacy();
      this.sim.startNewGame();
    };

    this.btnStart.addEventListener('click', startAction);

    // Allow Enter/Space on title screen to start immediately
    window.addEventListener('keydown', (e) => {
      if (this.sim.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startAction();
      } else if (this.sim.state.screen === 'playing' && e.key === ' ') {
        e.preventDefault();
        this.audio.playClick();
        this.sim.togglePause();
      }
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playDiplomacy();
      this.sim.startNewGame();
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.togglePause();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.toggleSpeed();
    });

    this.btnStep.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSeason();
      this.sim.stepToNextSeason();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'Sound On';
    });

    // Dam sliders
    this.sliderVardania.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playGate();
      this.sim.setVardaniaRelease(Number(this.sliderVardania.value) / 100);
    });

    this.sliderKaelor.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playGate();
      this.sim.setKaelorRelease(Number(this.sliderKaelor.value) / 100);
    });

    // Gate & Fish Ladder toggles
    this.btnVardaniaSilt.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlush();
      this.sim.toggleVardaniaSiltGate();
    });

    this.btnVardaniaFish.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playGate();
      this.sim.toggleVardaniaFishLadder();
    });

    this.btnKaelorSilt.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlush();
      this.sim.toggleKaelorSiltGate();
    });

    this.btnKaelorFish.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playGate();
      this.sim.toggleKaelorFishLadder();
    });

    // Envoy target selector
    document.querySelectorAll<HTMLButtonElement>('.target-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target as NationId | undefined;
        if (!target) return;
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.selectTarget(target);
      });
    });

    // Mobile tabs
    document.querySelectorAll<HTMLButtonElement>('#mobile-tab-bar [data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as NationId | undefined;
        if (!tab) return;
        this.audio.playClick();
        this.setMobileTab(tab);
      });
    });

    // Diplomacy Actions
    this.btnIncentive.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.sim.deployDiplomacy('incentive')) this.audio.playDiplomacy();
    });

    this.btnSanction.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.sim.deployDiplomacy('sanction')) this.audio.playDiplomacy();
    });

    this.btnMediate.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.sim.deployDiplomacy('mediate')) this.audio.playDiplomacy();
    });
  }

  private bindSimEvents(): void {
    this.sim.on('stateChanged', (state) => this.render(state));

    this.sim.on('banner', (text) => this.showBanner(text));

    this.sim.on('seasonChanged', () => {
      this.audio.playSeason();
    });

    this.sim.on('crisisTriggered', (crisis) => {
      this.audio.playCrisis();
      this.renderCrisisModal(crisis, this.sim.state.commissionCp);
    });

    this.sim.on('gameOver', (victory, state) => {
      if (victory) this.audio.playVictory();
      else this.audio.playDefeat();
      this.renderEndModal(state);
    });
  }

  private showBanner(text: string): void {
    this.eventBanner.textContent = text;
    this.eventBanner.classList.add('visible');
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.eventBanner.classList.remove('visible');
    }, 4800);
  }

  private renderCrisisModal(crisis: CrisisEvent, currentCp: number): void {
    this.crisisTitle.textContent = crisis.title;
    this.crisisDesc.textContent = crisis.description;
    this.crisisChoices.innerHTML = '';

    for (const choice of crisis.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn crisis-choice-btn';
      btn.disabled = currentCp < choice.costCp;

      const left = document.createElement('div');
      left.className = 'crisis-choice-main';

      const title = document.createElement('span');
      title.className = 'crisis-choice-title';
      title.textContent = choice.label;

      const effect = document.createElement('span');
      effect.className = 'crisis-choice-effect';
      effect.textContent = choice.effectText;

      left.append(title, effect);

      const cost = document.createElement('span');
      cost.className = 'crisis-choice-cost';
      cost.textContent = choice.costCp > 0 ? `${choice.costCp} CP` : 'Free';

      btn.append(left, cost);
      btn.addEventListener('click', () => {
        if (this.sim.resolveCrisis(choice.id)) {
          this.audio.playDiplomacy();
        }
      });
      this.crisisChoices.appendChild(btn);
    }
  }

  private renderEndModal(state: SimulationState): void {
    this.endEyebrow.textContent = state.victory
      ? '5-Year Transboundary Treaty Complete'
      : 'River Commission Emergency Dissolution';
    this.endTitle.textContent = state.victory ? 'Basin Pact Ratified' : 'Treaty Collapsed';
    this.endDesc.textContent = state.endReason;
    this.endStability.textContent = `${Math.round(state.treatyStability)}%`;
    this.endRice.textContent = `${Math.round(state.riceYield)}%`;
    this.endFish.textContent = `${Math.round(state.fishHealth)}%`;
    this.endScore.textContent = `${state.score} (Best ${state.highScore})`;
  }

  public render(s: SimulationState): void {
    const isTitle = s.screen === 'title';
    const isPlaying = s.screen === 'playing';
    const isOver = s.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.topBar.classList.toggle('hidden', isTitle);
    this.bottomDockWrap.classList.toggle('hidden', isTitle);
    this.crisisOverlay.classList.toggle('hidden', !isPlaying || !s.activeCrisis);
    this.endOverlay.classList.toggle('hidden', !isOver);

    if (s.highScore > 0) {
      this.titleBestScore.textContent = `Best Treaty Score: ${s.highScore}`;
      this.titleBestScore.classList.remove('hidden');
    }

    if (isTitle) return;

    // Top Bar
    const seasonName = s.season === 'wet' ? 'Wet Monsoon' : 'Dry Season';
    this.seasonLabel.textContent = `Year ${s.year}/5 · ${seasonName}`;
    this.seasonBadge.classList.toggle('dry', s.season === 'dry');
    this.seasonProgressFill.style.width = `${Math.round(s.seasonProgress * 100)}%`;

    const stab = Math.round(s.treatyStability);
    this.stabilityVal.textContent = `${stab}%`;
    this.stabilityFill.style.width = `${stab}%`;
    this.stabilityFill.style.backgroundColor = trustColor(stab);
    this.stabilityPill.className = `stat-pill ${stab >= 65 ? 'good' : stab >= 40 ? 'warn' : 'danger'}`;

    this.cpVal.textContent = `${Math.floor(s.commissionCp)} CP`;
    this.btnPause.textContent = s.paused ? 'Resume' : 'Pause';
    this.btnSpeed.textContent = `${s.speedMultiplier}x`;
    this.btnMute.textContent = this.audio.isMuted() ? 'Muted' : 'Sound On';

    // Trust bars & card highlights
    (['vardania', 'kaelor', 'samarra'] as NationId[]).forEach((id) => {
      const val = Math.round(s.nations[id].trust);
      const fill = byId<HTMLElement>(`trust-${id}-fill`);
      const label = byId<HTMLElement>(`trust-${id}-val`);
      fill.style.width = `${val}%`;
      fill.style.backgroundColor = trustColor(val);
      label.textContent = `${val}%`;

      const card = byId<HTMLElement>(`card-${id}`);
      card.classList.toggle('highlighted', s.selectedTarget === id);
      card.classList.toggle('mobile-active', this.activeMobileTab === id);
    });

    // Gauges
    byId<HTMLElement>('hydro-val').textContent = `${Math.round(s.hydroOutput)} MW`;
    byId<HTMLElement>('reservoir-val').textContent = `${Math.round(s.reservoirLevel)}%`;
    byId<HTMLElement>('midflow-val').textContent = `${Math.round(s.midstreamFlow)}%`;
    byId<HTMLElement>('fish-val').textContent = `${Math.round(s.fishHealth)}%`;

    const salEl = byId<HTMLElement>('salinity-val');
    salEl.textContent = `${s.salinity.toFixed(1)} ppt`;
    salEl.style.color = s.salinity >= 15 ? '#ff7673' : s.salinity >= 11 ? '#f5b95b' : '#67e0a3';

    const riceEl = byId<HTMLElement>('rice-val');
    riceEl.textContent = `${Math.round(s.riceYield)}%`;
    riceEl.style.color = s.riceYield < 45 ? '#ff7673' : s.riceYield < 65 ? '#f5b95b' : '#67e0a3';

    // Sliders & toggles
    this.sliderVardania.value = String(Math.round(s.controls.vardaniaRelease * 100));
    this.vardaniaReleaseLabel.textContent = releaseDescriptor(s.controls.vardaniaRelease);

    this.sliderKaelor.value = String(Math.round(s.controls.kaelorRelease * 100));
    this.kaelorReleaseLabel.textContent = releaseDescriptor(s.controls.kaelorRelease);

    this.btnVardaniaSilt.textContent = `Silt Gate: ${s.controls.vardaniaSiltGate ? 'Open' : 'Closed'}`;
    this.btnVardaniaSilt.classList.toggle('active', s.controls.vardaniaSiltGate);

    this.btnVardaniaFish.textContent = `Fish Ladder: ${s.controls.vardaniaFishLadder ? 'On' : 'Off'}`;
    this.btnVardaniaFish.classList.toggle('active', s.controls.vardaniaFishLadder);

    this.btnKaelorSilt.textContent = `Silt Flush: ${s.controls.kaelorSiltGate ? 'Open' : 'Closed'}`;
    this.btnKaelorSilt.classList.toggle('active', s.controls.kaelorSiltGate);

    this.btnKaelorFish.textContent = `Fish Ladder: ${s.controls.kaelorFishLadder ? 'On' : 'Off'}`;
    this.btnKaelorFish.classList.toggle('active', s.controls.kaelorFishLadder);

    // Target pills & Diplomacy buttons
    document.querySelectorAll<HTMLButtonElement>('.target-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.target === s.selectedTarget);
    });

    const locked = Boolean(s.activeCrisis) || !isPlaying;
    this.btnIncentive.disabled = locked || s.commissionCp < 20;
    this.btnSanction.disabled = locked || s.commissionCp < 15;
    this.btnMediate.disabled = locked || s.commissionCp < 25;
  }
}

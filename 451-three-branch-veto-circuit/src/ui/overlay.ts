import { UPGRADE_DEFS } from '../data/civics';
import { gameEvents, ToastPayload } from '../events';
import { soundEngine } from '../audio/soundEngine';
import { CheckId, RunStats, ScreenMode, UpgradeId } from '../types';

export class OverlayUI {
  private hudTop = document.getElementById('hud-top')!;
  private consoleBottom = document.getElementById('console-bottom')!;
  private consoleHint = document.getElementById('console-hint')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private stabilityText = document.getElementById('hud-stability-text')!;
  private stabilityFill = document.getElementById('hud-stability-fill')!;
  private waveText = document.getElementById('hud-wave')!;
  private remainingText = document.getElementById('hud-remaining')!;
  private scoreText = document.getElementById('hud-score')!;
  private streakText = document.getElementById('hud-streak')!;
  private creditsText = document.getElementById('hud-credits')!;

  private modalTitle = document.getElementById('modal-title')!;
  private modalUpgrade = document.getElementById('modal-upgrade')!;
  private modalRef = document.getElementById('modal-ref')!;
  private modalGameOver = document.getElementById('modal-gameover')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnNextWave = document.getElementById('btn-next-wave') as HTMLButtonElement;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private btnRef = document.getElementById('btn-ref') as HTMLButtonElement;
  private btnCloseRef = document.getElementById('btn-close-ref') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private upgradeEyebrow = document.getElementById('upgrade-eyebrow')!;
  private upgradeCredits = document.getElementById('upgrade-credits')!;
  private upgradeGrid = document.getElementById('upgrade-grid')!;

  private gameoverEyebrow = document.getElementById('gameover-eyebrow')!;
  private gameoverTitle = document.getElementById('gameover-title')!;
  private gameoverDesc = document.getElementById('gameover-desc')!;
  private statScore = document.getElementById('stat-score')!;
  private statBest = document.getElementById('stat-best')!;
  private statAccuracy = document.getElementById('stat-accuracy')!;
  private statStreak = document.getElementById('stat-streak')!;

  private toastTimer: number | null = null;
  private refOpen = false;

  constructor() {
    this.setupControls();
    this.subscribeEvents();
    this.updatePointerHint();
    this.syncMuteLabel();
  }

  private setupControls(): void {
    this.btnStart.addEventListener('click', () => {
      gameEvents.emit('ui:start');
    });

    this.btnNextWave.addEventListener('click', () => {
      gameEvents.emit('ui:next_wave');
    });

    this.btnReplay.addEventListener('click', () => {
      gameEvents.emit('ui:replay');
    });

    this.btnRef.addEventListener('click', () => this.toggleReferenceModal());
    this.btnCloseRef.addEventListener('click', () => this.toggleReferenceModal(false));

    this.btnMute.addEventListener('click', () => {
      soundEngine.toggleMute();
      this.syncMuteLabel();
    });

    const checkButtons = document.querySelectorAll<HTMLButtonElement>('.check-btn');
    checkButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const checkId = btn.dataset.check as CheckId | undefined;
        if (checkId) {
          gameEvents.emit('ui:fire_check', checkId);
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && this.modalTitle.classList.contains('active')) {
        e.preventDefault();
        gameEvents.emit('ui:start');
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        soundEngine.toggleMute();
        this.syncMuteLabel();
      } else if (e.key === 'h' || e.key === 'H' || e.key === '?') {
        if (this.hudTop.classList.contains('visible')) {
          this.toggleReferenceModal();
        }
      } else if (e.key === 'Escape' && this.refOpen) {
        this.toggleReferenceModal(false);
      }
    });
  }

  private subscribeEvents(): void {
    gameEvents.on('hud:update', (stats) => this.renderHud(stats));
    gameEvents.on('screen:change', (screen, stats) => this.renderScreen(screen, stats));
    gameEvents.on('toast:show', (payload) => this.showToast(payload));
    gameEvents.on('check:feedback', ({ checkId, ok }) => this.flashCheckButton(checkId, ok));
    gameEvents.on('upgrades:sync', (payload) => this.renderUpgrades(payload));
  }

  private updatePointerHint(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)')?.matches;
    this.consoleHint.textContent = isTouch
      ? 'Tap an action packet or tap its matching institutional check below'
      : 'Click a packet (or Tab to switch) · Press 1–4 or click an institutional check';
  }

  private syncMuteLabel(): void {
    const muted = soundEngine.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  private toggleReferenceModal(forceState?: boolean): void {
    this.refOpen = forceState !== undefined ? forceState : !this.refOpen;
    this.modalRef.classList.toggle('active', this.refOpen);
    gameEvents.emit('ui:pause_toggle', this.refOpen);
  }

  private renderHud(stats: RunStats): void {
    this.stabilityText.textContent = `${Math.round(stats.stability)}%`;
    this.stabilityFill.style.width = `${Math.max(0, Math.min(100, stats.stability))}%`;
    this.stabilityFill.classList.toggle('low', stats.stability <= 35);

    this.waveText.textContent = `${stats.wave} / ${stats.totalWaves}`;
    this.remainingText.textContent = String(stats.remainingInWave);
    this.scoreText.textContent = stats.score.toLocaleString();
    this.streakText.textContent = `x${stats.multiplier}${stats.streak > 0 ? ` (${stats.streak})` : ''}`;
    this.creditsText.textContent = String(stats.credits);
  }

  private renderScreen(screen: ScreenMode, stats: RunStats): void {
    this.refOpen = false;
    this.modalRef.classList.remove('active');

    this.modalTitle.classList.toggle('active', screen === 'title');
    this.modalUpgrade.classList.toggle('active', screen === 'upgrade');
    this.modalGameOver.classList.toggle('active', screen === 'gameover');

    const showHud = screen === 'playing' || screen === 'upgrade';
    this.hudTop.classList.toggle('visible', showHud);
    this.consoleBottom.classList.toggle('visible', screen === 'playing');

    if (screen === 'gameover') {
      this.renderGameOver(stats);
    }
  }

  private renderUpgrades(payload: {
    credits: number;
    ranks: Record<UpgradeId, number>;
    waveCleared: number;
    nextWaveTitle: string;
  }): void {
    this.upgradeEyebrow.textContent = `Wave ${payload.waveCleared} Stabilized · Next: ${payload.nextWaveTitle}`;
    this.upgradeCredits.textContent = `${payload.credits} Credits`;
    this.upgradeGrid.innerHTML = '';

    for (const def of UPGRADE_DEFS) {
      const rank = payload.ranks[def.id] ?? 0;
      const maxed = !def.isConsumable && rank >= def.maxRank;
      const cost = def.baseCost + rank * def.costStep;
      const canAfford = payload.credits >= cost && !maxed;

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-head">
            <span class="upgrade-name">${def.name}</span>
            <span class="upgrade-rank">${def.isConsumable ? 'REPAIR' : `RANK ${rank}/${def.maxRank}`}</span>
          </div>
          <div class="upgrade-desc">${def.description}</div>
        </div>
        <button class="buy-btn" type="button" ${canAfford ? '' : 'disabled'}>
          ${maxed ? 'MAXED OUT' : `INSTALL · ${cost} CREDITS`}
        </button>
      `;

      const btn = card.querySelector('button')!;
      btn.addEventListener('click', () => {
        gameEvents.emit('ui:buy_upgrade', def.id);
      });
      this.upgradeGrid.appendChild(card);
    }
  }

  private renderGameOver(stats: RunStats): void {
    const totalAttempts = stats.correctCount + stats.wrongCount + stats.overloadCount;
    const accuracy =
      totalAttempts > 0 ? Math.round((stats.correctCount / totalAttempts) * 100) : 0;

    if (stats.victory) {
      this.gameoverEyebrow.textContent = 'All 6 Constitutional Waves Stabilized';
      this.gameoverTitle.textContent = 'Republic Circuit Balanced!';
      this.gameoverDesc.textContent =
        'Outstanding constitutional engineering! Every branch overreach was checked cleanly and the Separation of Powers holds strong.';
    } else {
      this.gameoverEyebrow.textContent = `Grid Collapse on Wave ${stats.wave}`;
      this.gameoverTitle.textContent = 'Separation of Powers Fault';
      this.gameoverDesc.textContent =
        'Unchecked institutional actions overloaded the Constitutional Core. Review the checks matrix and reactivate the circuit!';
    }

    this.statScore.textContent = stats.score.toLocaleString();
    this.statBest.textContent = stats.bestScore.toLocaleString();
    this.statAccuracy.textContent = `${accuracy}%`;
    this.statStreak.textContent = String(stats.maxStreak);
  }

  private showToast(payload: ToastPayload): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastBanner.className = `banner-toast show ${payload.kind}`;
    this.toastBanner.textContent = payload.text;

    const ms = payload.durationMs ?? 2200;
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('show');
    }, ms);
  }

  private flashCheckButton(checkId: CheckId, ok: boolean): void {
    const btn = document.querySelector<HTMLButtonElement>(`.check-btn[data-check="${checkId}"]`);
    if (!btn) return;
    const cls = ok ? 'flash-good' : 'flash-bad';
    btn.classList.remove('flash-good', 'flash-bad');
    // Force reflow for rapid triggers
    void btn.offsetWidth;
    btn.classList.add(cls);
    window.setTimeout(() => btn.classList.remove(cls), 260);
  }
}

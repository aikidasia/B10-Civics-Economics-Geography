import { EconomySim } from '../sim/economy';
import { SoundManager } from '../audio/sound';
import { EconomySnapshot, ShockId } from '../types';

export class HudController {
  private economy: EconomySim;
  private soundMgr: SoundManager;
  private onStartGame: () => void;

  private titleOverlay: HTMLElement;
  private hudLayer: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private elGdp: HTMLElement;
  private elTrend: HTMLElement;
  private elSparkLine: SVGPathElement;
  private elSparkFill: SVGPathElement;

  private elHouseholds: HTMLElement;
  private elBusinesses: HTMLElement;
  private elBanks: HTMLElement;
  private elGovernment: HTMLElement;
  private pillBanks: HTMLElement;
  private pillBusinesses: HTMLElement;

  private elCallout: HTMLElement;
  private shockButtons: Record<ShockId, HTMLButtonElement>;
  private btnReset: HTMLButtonElement;

  constructor(
    economy: EconomySim,
    soundMgr: SoundManager,
    onStartGame: () => void
  ) {
    this.economy = economy;
    this.soundMgr = soundMgr;
    this.onStartGame = onStartGame;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudLayer = document.getElementById('hud-layer')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.elGdp = document.getElementById('hud-gdp')!;
    this.elTrend = document.getElementById('hud-trend')!;
    this.elSparkLine = document.getElementById('sparkline-line') as unknown as SVGPathElement;
    this.elSparkFill = document.getElementById('sparkline-fill') as unknown as SVGPathElement;

    this.elHouseholds = document.getElementById('hud-households')!;
    this.elBusinesses = document.getElementById('hud-businesses')!;
    this.elBanks = document.getElementById('hud-banks')!;
    this.elGovernment = document.getElementById('hud-government')!;
    this.pillBanks = document.getElementById('pill-banks')!;
    this.pillBusinesses = document.getElementById('pill-businesses')!;

    this.elCallout = document.getElementById('hud-callout')!;
    this.btnReset = document.getElementById('btn-shock-reset') as HTMLButtonElement;

    this.shockButtons = {
      taxCut: document.getElementById('btn-shock-taxCut') as HTMLButtonElement,
      highSavings: document.getElementById('btn-shock-highSavings') as HTMLButtonElement,
      investment: document.getElementById('btn-shock-investment') as HTMLButtonElement,
      govSpending: document.getElementById('btn-shock-govSpending') as HTMLButtonElement,
    };

    this.applyDeviceCopy();
    this.bindEvents();
    this.render(this.economy.getSnapshot());
  }

  private applyDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hint = document.getElementById('legend-wire-hint');
    if (hint && isCoarse) {
      hint.textContent = '⚡ Drag or tap two buildings to wire';
    }
  }

  private bindEvents(): void {
    // Start button (and tapping anywhere on overlay dismisses smoothly)
    const startHandler = () => {
      this.soundMgr.unlockAndStartBgm();
      this.soundMgr.playSfx('wireConnect', { volume: 0.65 });
      this.showPlayingHud();
      this.onStartGame();
    };

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      startHandler();
    });
    this.titleOverlay.addEventListener('click', startHandler);

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      const muted = this.soundMgr.toggleMute();
      this.updateMuteIcon(muted);
    });
    this.updateMuteIcon(this.soundMgr.isMuted());

    // Economic shock buttons
    (Object.keys(this.shockButtons) as ShockId[]).forEach((shock) => {
      this.shockButtons[shock].addEventListener('click', () => {
        this.soundMgr.unlockAndStartBgm();
        const active = this.economy.toggleShock(shock);
        if (active) {
          this.soundMgr.playSfx(shock === 'highSavings' ? 'shockLeak' : 'shockBoost', {
            volume: 0.72,
          });
        } else {
          this.soundMgr.playSfx('reset', { volume: 0.55 });
        }
      });
    });

    // Reset / Normalise button
    this.btnReset.addEventListener('click', () => {
      this.soundMgr.unlockAndStartBgm();
      this.economy.resetShocks();
      this.soundMgr.playSfx('reset', { volume: 0.65 });
    });

    // Subscribe to live simulation updates
    this.economy.on('update', (snap: EconomySnapshot) => {
      this.render(snap);
    });
  }

  public showPlayingHud(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
  }

  private updateMuteIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMute.classList.toggle('muted', muted);
  }

  public render(snap: EconomySnapshot): void {
    this.elGdp.textContent = `$${snap.gdp.toLocaleString()}`;

    this.elTrend.className = `trend-badge ${snap.gdpTrend}`;
    if (snap.gdpTrend === 'expanding') {
      this.elTrend.textContent = '▲ Expanding';
    } else if (snap.gdpTrend === 'contracting') {
      this.elTrend.textContent = '▼ Contracting';
    } else {
      this.elTrend.textContent = '● Steady';
    }

    this.elHouseholds.textContent = `$${snap.householdIncome.toLocaleString()}`;
    this.elBusinesses.textContent = `$${snap.businessRevenue.toLocaleString()}`;
    this.elBanks.textContent = `$${snap.bankReserves.toLocaleString()}`;
    const gb = snap.govBudget;
    this.elGovernment.textContent = `${gb >= 0 ? '+' : '-'}$${Math.abs(gb)}`;

    this.pillBanks.classList.toggle('highlight-gold', snap.shocks.highSavings || snap.bankReserves > 260);
    this.pillBusinesses.classList.toggle(
      'highlight-green',
      snap.shocks.taxCut || snap.shocks.investment
    );

    this.elCallout.textContent = snap.callout;
    this.elCallout.className = `status-callout ${snap.calloutTone}`;

    // Sync shock button active states
    this.shockButtons.taxCut.classList.toggle('active-boost', snap.shocks.taxCut);
    this.shockButtons.investment.classList.toggle('active-boost', snap.shocks.investment);
    this.shockButtons.govSpending.classList.toggle('active-boost', snap.shocks.govSpending);
    this.shockButtons.highSavings.classList.toggle('active-leak', snap.shocks.highSavings);

    this.renderSparkline(snap);
  }

  private renderSparkline(snap: EconomySnapshot): void {
    const hist = snap.gdpHistory;
    if (hist.length < 2) return;

    const w = 92;
    const h = 36;
    const minV = Math.min(500, ...hist) - 40;
    const maxV = Math.max(1350, ...hist) + 40;
    const span = Math.max(1, maxV - minV);

    let lineD = '';
    for (let i = 0; i < hist.length; i++) {
      const x = (i / (hist.length - 1)) * w;
      const y = h - 3 - ((hist[i] - minV) / span) * (h - 6);
      lineD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }

    const fillD = `${lineD} L${w},${h} L0,${h} Z`;
    this.elSparkLine.setAttribute('d', lineD.trim());
    this.elSparkFill.setAttribute('d', fillD.trim());

    const stroke =
      snap.gdpTrend === 'expanding'
        ? '#10b981'
        : snap.gdpTrend === 'contracting'
          ? '#e05a47'
          : '#d97706';
    const fill =
      snap.gdpTrend === 'expanding'
        ? 'rgba(16, 185, 129, 0.24)'
        : snap.gdpTrend === 'contracting'
          ? 'rgba(224, 90, 71, 0.22)'
          : 'rgba(217, 119, 6, 0.2)';

    this.elSparkLine.setAttribute('stroke', stroke);
    this.elSparkFill.setAttribute('fill', fill);
  }
}

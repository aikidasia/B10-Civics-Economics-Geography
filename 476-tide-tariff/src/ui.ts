import {
  COOP_BROKER_COST,
  CRITICAL_THRESHOLD,
  ECO_NET_COST,
  SCRUBBER_COST,
  forecastTurn,
  getStewardGrade,
} from './sim';
import { CapLevel, SimState } from './types';

export interface UICallbacks {
  onStart: () => void;
  onSetTax: (tax: 0 | 15 | 30 | 45) => void;
  onSetCap: (level: CapLevel) => void;
  onToggleCoop: () => void;
  onBuyEcoNet: (boatId?: string) => void;
  onBuyScrubber: (factoryId?: string) => void;
  onExecuteTrade: (tradeId: string) => void;
  onEndTurn: () => void;
  onBanquetChoice: (choiceId: string) => void;
  onPlayAgain: () => void;
  onToggleMute: () => boolean;
  onCloseInspector: () => void;
}

export class UIController {
  private callbacks: UICallbacks;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private alertStack = document.getElementById('alert-stack')!;
  private permitPanel = document.getElementById('permit-panel')!;
  private permitCapBadge = document.getElementById('permit-cap-badge')!;
  private permitCardsList = document.getElementById('permit-cards-list')!;
  private entityInspector = document.getElementById('entity-inspector')!;

  private meterFish = document.getElementById('meter-fish')!;
  private meterAir = document.getElementById('meter-air')!;
  private valFish = document.getElementById('val-fish')!;
  private barFish = document.getElementById('bar-fish')!;
  private valAir = document.getElementById('val-air')!;
  private barAir = document.getElementById('bar-air')!;
  private valTreasury = document.getElementById('val-treasury')!;
  private valProfit = document.getElementById('val-profit')!;
  private valSeason = document.getElementById('val-season')!;
  private valTurn = document.getElementById('val-turn')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private cardTax = document.getElementById('card-tax')!;
  private chipTax = document.getElementById('chip-tax')!;
  private descTax = document.getElementById('desc-tax')!;
  private ctrlTax = document.getElementById('ctrl-tax')!;

  private cardCap = document.getElementById('card-cap')!;
  private chipCap = document.getElementById('chip-cap')!;
  private descCap = document.getElementById('desc-cap')!;
  private ctrlCap = document.getElementById('ctrl-cap')!;

  private cardCoop = document.getElementById('card-coop')!;
  private chipCoop = document.getElementById('chip-coop')!;
  private descCoop = document.getElementById('desc-coop')!;
  private btnCoop = document.getElementById('btn-coop') as HTMLButtonElement;

  private cardTech = document.getElementById('card-tech')!;
  private chipTech = document.getElementById('chip-tech')!;
  private btnEcoNet = document.getElementById('btn-eco-net') as HTMLButtonElement;
  private btnScrubber = document.getElementById('btn-scrubber') as HTMLButtonElement;

  private forecastLine = document.getElementById('forecast-line')!;
  private btnNextTurn = document.getElementById('btn-next-turn') as HTMLButtonElement;

  private banquetModal = document.getElementById('banquet-modal')!;
  private banquetEyebrow = document.getElementById('banquet-eyebrow')!;
  private banquetTitle = document.getElementById('banquet-title')!;
  private banquetLeft = document.getElementById('banquet-left')!;
  private banquetRight = document.getElementById('banquet-right')!;
  private banquetSummary = document.getElementById('banquet-summary')!;
  private banquetChoices = document.getElementById('banquet-choices')!;

  private gameoverModal = document.getElementById('gameover-modal')!;
  private goEyebrow = document.getElementById('go-eyebrow')!;
  private goTitle = document.getElementById('go-title')!;
  private goSubtitle = document.getElementById('go-subtitle')!;
  private goStats = document.getElementById('go-stats')!;
  private goCostBox = document.getElementById('go-cost-box')!;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.bindEvents();
  }

  public markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Stewardship';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());

    this.ctrlTax.querySelectorAll<HTMLButtonElement>('button[data-tax]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.tax) as 0 | 15 | 30 | 45;
        this.callbacks.onSetTax(val);
      });
    });

    this.ctrlCap.querySelectorAll<HTMLButtonElement>('button[data-cap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.cap as CapLevel;
        this.callbacks.onSetCap(val);
      });
    });

    this.btnCoop.addEventListener('click', () => this.callbacks.onToggleCoop());
    this.btnEcoNet.addEventListener('click', () => this.callbacks.onBuyEcoNet());
    this.btnScrubber.addEventListener('click', () => this.callbacks.onBuyScrubber());
    this.btnNextTurn.addEventListener('click', () => this.callbacks.onEndTurn());
    this.btnPlayAgain.addEventListener('click', () => this.callbacks.onPlayAgain());

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });
  }

  public setMutedIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public render(state: SimState): void {
    const isTitle = state.screen === 'title';
    const isPlaying = state.screen === 'playing';
    const isGameOver = state.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', !isPlaying);

    // Top meters
    const fishPct = Math.round(state.fishStock);
    const airPct = Math.round(state.airQuality);
    this.valFish.textContent = `${fishPct}%`;
    this.barFish.style.width = `${fishPct}%`;
    this.barFish.classList.toggle('low', fishPct <= CRITICAL_THRESHOLD);
    this.meterFish.classList.toggle('danger', fishPct <= CRITICAL_THRESHOLD);

    this.valAir.textContent = `${airPct}%`;
    this.barAir.style.width = `${airPct}%`;
    this.barAir.classList.toggle('low', airPct <= CRITICAL_THRESHOLD);
    this.meterAir.classList.toggle('danger', airPct <= CRITICAL_THRESHOLD);

    this.valTreasury.textContent = `$${state.treasury}`;
    this.valProfit.textContent = `$${state.cumulativeProfit}`;
    this.valSeason.textContent = state.season;
    this.valTurn.textContent = `Turn ${state.turn} / ${state.maxTurns}`;

    // Alerts & heatwave stack
    if (isPlaying && state.warnings.length > 0) {
      this.alertStack.classList.remove('hidden');
      this.alertStack.innerHTML = '';
      state.warnings.forEach((w) => {
        const pill = document.createElement('div');
        pill.className = w.includes('HEATWAVE') ? 'alert-pill heatwave' : 'alert-pill';
        pill.textContent = w;
        this.alertStack.appendChild(pill);
      });
    } else {
      this.alertStack.classList.add('hidden');
    }

    // Policy Card 1: Pigouvian Tax
    const tax = state.policy.pigouvianTax;
    this.chipTax.textContent = `$${tax} / unit`;
    this.cardTax.classList.toggle('active-policy', tax > 0);
    this.descTax.textContent =
      tax === 0
        ? 'MPC < MSC (Unpriced externality)'
        : tax === 15
          ? 'Partial social cost pricing'
          : tax === 30
            ? 'MPC ≈ MSC (Balanced pricing)'
            : 'Strong internalizing tax';
    this.ctrlTax.querySelectorAll<HTMLButtonElement>('button[data-tax]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.tax) === tax);
    });

    // Policy Card 2: Cap & Trade
    const cap = state.policy.capLevel;
    this.chipCap.textContent = cap === 'off' ? 'Off' : cap === 'moderate' ? 'Moderate' : 'Strict';
    this.cardCap.classList.toggle('active-policy', cap !== 'off');
    this.descCap.textContent =
      cap === 'off'
        ? 'Open-access commons'
        : cap === 'moderate'
          ? 'Permits tradable (-35% cap)'
          : 'Strict eco-cap (-55% cap)';
    this.ctrlCap.querySelectorAll<HTMLButtonElement>('button[data-cap]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cap === cap);
    });

    // Policy Card 3: Fleet Co-op
    const coop = state.policy.cooperativeQuota;
    this.chipCoop.textContent = coop ? 'Active' : 'Inactive';
    this.cardCoop.classList.toggle('active-policy', coop);
    this.descCoop.textContent = coop
      ? '5 fleets share sustainable quota'
      : `Voluntary catch pact ($${COOP_BROKER_COST})`;
    this.btnCoop.textContent = coop ? 'Dissolve Pact' : `Broker Pact ($${COOP_BROKER_COST})`;
    this.btnCoop.classList.toggle('active', coop);
    this.btnCoop.disabled = !coop && state.treasury < COOP_BROKER_COST;

    // Policy Card 4: Clean-Tech
    const upgradedBoats = state.boats.filter((b) => b.hasEcoNets).length;
    const upgradedFacs = state.factories.filter((f) => f.hasScrubbers).length;
    const totalUpgrades = upgradedBoats + upgradedFacs;
    this.chipTech.textContent = `${totalUpgrades} / 9`;
    this.cardTech.classList.toggle('active-policy', totalUpgrades > 0);

    const anyBoatLeft = upgradedBoats < state.boats.length;
    const anyFacLeft = upgradedFacs < state.factories.length;
    this.btnEcoNet.textContent = anyBoatLeft ? `Eco-Net $${ECO_NET_COST}` : 'All Boats Eco';
    this.btnEcoNet.disabled = !anyBoatLeft || state.treasury < ECO_NET_COST;

    this.btnScrubber.textContent = anyFacLeft ? `Scrubber $${SCRUBBER_COST}` : 'All Clean';
    this.btnScrubber.disabled = !anyFacLeft || state.treasury < SCRUBBER_COST;

    // Turn forecast
    const fc = forecastTurn(state);
    const fSign = fc.fishDelta >= 0 ? '+' : '';
    const aSign = fc.airDelta >= 0 ? '+' : '';
    this.forecastLine.textContent = `Est. Fish: ${fSign}${fc.fishDelta}% | Air: ${aSign}${fc.airDelta}% | Tax: +$${fc.estTaxRevenue}`;
    this.btnNextTurn.disabled = state.activeBanquet !== null;

    // Permit Market Drawer
    this.renderPermitMarket(state, isPlaying);

    // Selected Entity Inspector
    this.renderEntityInspector(state, isPlaying);

    // Banquet Modal
    this.renderBanquetModal(state);

    // Game Over Summary Modal
    this.renderGameOverModal(state, isGameOver);
  }

  private renderPermitMarket(state: SimState, isPlaying: boolean): void {
    if (!isPlaying || state.policy.capLevel === 'off' || state.permitTrades.length === 0) {
      this.permitPanel.classList.add('hidden');
      return;
    }

    this.permitPanel.classList.remove('hidden');
    this.permitCapBadge.textContent =
      state.policy.capLevel === 'strict' ? 'Strict Cap' : 'Moderate Cap';
    this.permitCardsList.innerHTML = '';

    state.permitTrades.forEach((trade) => {
      const card = document.createElement('div');
      card.className = trade.executed ? 'permit-card done' : 'permit-card';

      const kind = document.createElement('div');
      kind.className = 'permit-card-kind';
      kind.textContent = trade.kind === 'emissions' ? 'Carbon / Smog Permit' : 'Catch Quota Permit';

      const route = document.createElement('div');
      route.className = 'permit-card-route';
      route.textContent = `${trade.sellerName} → ${trade.buyerName} (${trade.units}u @ $${trade.pricePerUnit})`;

      const meta = document.createElement('div');
      meta.className = 'permit-card-meta';
      meta.innerHTML = `<span>Efficiency Gain</span><strong>+$${trade.efficiencyGain}</strong>`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-trade';
      btn.disabled = trade.executed;
      btn.textContent = trade.executed ? '✓ Cleared' : 'Clear Permit Trade';
      btn.addEventListener('click', () => this.callbacks.onExecuteTrade(trade.id));

      card.append(kind, route, meta, btn);
      this.permitCardsList.appendChild(card);
    });
  }

  private renderEntityInspector(state: SimState, isPlaying: boolean): void {
    if (!isPlaying || !state.selectedEntityId) {
      this.entityInspector.classList.add('hidden');
      return;
    }

    const boat = state.boats.find((b) => b.id === state.selectedEntityId);
    const fac = state.factories.find((f) => f.id === state.selectedEntityId);
    if (!boat && !fac) {
      this.entityInspector.classList.add('hidden');
      return;
    }

    this.entityInspector.classList.remove('hidden');
    this.entityInspector.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'insp-head';
    const title = document.createElement('span');
    title.className = 'insp-title';
    title.textContent = boat ? boat.name : fac!.name;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'insp-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.callbacks.onCloseInspector());
    head.append(title, closeBtn);

    const sub = document.createElement('div');
    sub.className = 'insp-sub';
    sub.textContent = boat
      ? `${boat.captain} · Fishing Trawler`
      : `${fac!.owner} · Abatement Cost $${fac!.marginalAbatementCost}/u`;

    this.entityInspector.append(head, sub);

    const addRow = (k: string, v: string) => {
      const r = document.createElement('div');
      r.className = 'insp-row';
      r.innerHTML = `<span>${k}</span><strong>${v}</strong>`;
      this.entityInspector.appendChild(r);
    };

    if (boat) {
      addRow('Catch Impact', `${boat.actualCatch.toFixed(1)} stock/turn`);
      addRow('Turn Profit', `$${boat.privateProfit}`);
      addRow('Eco-Nets', boat.hasEcoNets ? 'Installed (-44% depletion)' : 'Standard Nets');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'insp-upgrade-btn';
      btn.disabled = boat.hasEcoNets || state.treasury < ECO_NET_COST;
      btn.textContent = boat.hasEcoNets
        ? '✓ Eco-Nets Active'
        : `Subsidize Eco-Nets ($${ECO_NET_COST})`;
      btn.addEventListener('click', () => this.callbacks.onBuyEcoNet(boat.id));
      this.entityInspector.appendChild(btn);
    } else if (fac) {
      addRow('Smog Output', `${fac.actualEmission.toFixed(1)} units/turn`);
      addRow('Turn Profit', `$${fac.privateProfit}`);
      addRow('Scrubbers', fac.hasScrubbers ? 'Installed (-55% smog)' : 'Unfiltered Stacks');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'insp-upgrade-btn';
      btn.disabled = fac.hasScrubbers || state.treasury < SCRUBBER_COST;
      btn.textContent = fac.hasScrubbers
        ? '✓ Clean Scrubbers Active'
        : `Subsidize Scrubbers ($${SCRUBBER_COST})`;
      btn.addEventListener('click', () => this.callbacks.onBuyScrubber(fac.id));
      this.entityInspector.appendChild(btn);
    }
  }

  private renderBanquetModal(state: SimState): void {
    const b = state.activeBanquet;
    if (!b || state.screen !== 'playing') {
      this.banquetModal.classList.add('hidden');
      return;
    }

    this.banquetModal.classList.remove('hidden');
    this.banquetEyebrow.textContent = `${b.season.toUpperCase()} HARVEST BANQUET · TURN ${b.turn}`;
    this.banquetTitle.textContent = b.title;
    this.banquetLeft.innerHTML = `
      <div class="speaker-name">${b.speakerLeft.name}</div>
      <div class="speaker-role">${b.speakerLeft.role}</div>
      <div class="speaker-quote">${b.speakerLeft.quote}</div>
    `;
    this.banquetRight.innerHTML = `
      <div class="speaker-name">${b.speakerRight.name}</div>
      <div class="speaker-role">${b.speakerRight.role}</div>
      <div class="speaker-quote">${b.speakerRight.quote}</div>
    `;
    this.banquetSummary.textContent = b.summary;

    this.banquetChoices.innerHTML = '';
    b.choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'banquet-choice-btn';
      btn.innerHTML = `<span class="choice-label">${c.label}</span><span class="choice-effect">${c.effectText}</span>`;
      btn.addEventListener('click', () => this.callbacks.onBanquetChoice(c.id));
      this.banquetChoices.appendChild(btn);
    });
  }

  private renderGameOverModal(state: SimState, isGameOver: boolean): void {
    if (!isGameOver) {
      this.gameoverModal.classList.add('hidden');
      return;
    }

    this.gameoverModal.classList.remove('hidden');
    const gradeInfo = getStewardGrade(state);

    if (state.outcome === 'victory') {
      this.goEyebrow.textContent = `STEWARDSHIP GRADE: ${gradeInfo.grade} · ${gradeInfo.label.toUpperCase()}`;
      this.goTitle.textContent = 'Coastal Commons Sustained!';
      this.goSubtitle.textContent =
        'You guided the bay through all 4 seasons, balancing private livelihoods with true social cost.';
    } else if (state.outcome === 'fish_collapse') {
      this.goEyebrow.textContent = `TRAGEDY OF THE COMMONS · TURN ${state.turn}`;
      this.goTitle.textContent = 'Fishery Collapsed!';
      this.goSubtitle.textContent =
        'Unchecked overfishing and smog stress depleted the bay below recovery. Try combining Pigouvian taxes, Cap & Trade, or Co-op Quotas early.';
    } else if (state.outcome === 'air_collapse') {
      this.goEyebrow.textContent = `NEGATIVE EXTERNALITY CRISIS · TURN ${state.turn}`;
      this.goTitle.textContent = 'Toxic Smog Overwhelmed the Bay!';
      this.goSubtitle.textContent =
        'Unpriced factory emissions choked the town and poisoned the cove. Price emissions or subsidize Smokestack Scrubbers to shift MPC to MSC.';
    } else {
      this.goEyebrow.textContent = `FISCAL CRISIS · TURN ${state.turn}`;
      this.goTitle.textContent = 'Town Treasury Insolvent!';
      this.goSubtitle.textContent =
        'Harbor funds ran dry. Use Pigouvian tax revenue and permit market gains to finance clean-tech upgrades sustainably.';
    }

    this.goStats.innerHTML = `
      <div class="summary-stat">
        <div class="summary-stat-label">Fish Stock</div>
        <div class="summary-stat-val">${Math.round(state.fishStock)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Air Quality</div>
        <div class="summary-stat-val">${Math.round(state.airQuality)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Town Profit</div>
        <div class="summary-stat-val">$${state.cumulativeProfit}</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Permits Traded</div>
        <div class="summary-stat-val">${state.tradesExecuted}</div>
      </div>
    `;

    this.goCostBox.innerHTML = `
      <strong>Private vs. Social Cost Ledger:</strong><br/>
      Cumulative Private Profit: <strong>$${state.cumulativeProfit}</strong> &nbsp;|&nbsp;
      Pigouvian Tax Raised: <strong>$${state.cumulativeTaxRevenue}</strong><br/>
      Unpriced External Damage: <strong>-$${state.cumulativeExternalCost}</strong> &nbsp;|&nbsp;
      Net True Social Welfare: <strong>$${state.cumulativeSocialWelfare}</strong>
    `;
  }
}

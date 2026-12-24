import {
  isAudioMuted,
  playAlert,
  playCash,
  playMastery,
  playTab,
  playTick,
  playToggle,
  toggleAudioMute,
  unlockAndStartBgm,
} from '../audio';
import {
  FARM_MARKET_PRICE,
  FARM_MAX_QTY,
  calcAirlineMetrics,
  calcCafeMetrics,
  calcFarmMetrics,
  calcWaterMetrics,
} from '../economics';
import { StorefrontScene } from '../scenes/StorefrontScene';
import { AirlineStrategy, EmpireState, MarketId } from '../types';
import {
  renderAirlineMatrix,
  renderCafeChart,
  renderFarmChart,
  renderWaterChart,
} from './charts';

const MARKET_META: Record<
  MarketId,
  { name: string; tag: string; subtitle: string; brief: string }
> = {
  farm: {
    name: 'Golden Acre Wheat Farm',
    tag: 'Perfect Competition',
    subtitle: 'Price-taker market: identical wheat, horizontal Demand = MR = $8.00.',
    brief:
      'Many sellers offer identical bushels at the $8.00 equilibrium price. Raising price above $8.00 drops sales to $0 immediately. Maximize profit by setting Output where MR = MC (Q = 50 bu).',
  },
  cafe: {
    name: 'Roast & Hearth Cafe',
    tag: 'Monopolistic Competition',
    subtitle: 'Differentiated brand: loyal regulars stay while casual traffic reacts to price.',
    brief:
      'Brand differentiation gives you a downward-sloping Demand curve. Balance margin vs. volume at MR = MC. Artisan Roastery boosts loyal regulars; Morning Rush shifts demand higher.',
  },
  airline: {
    name: 'AeroPulse Air vs. SkyVex',
    tag: 'Oligopoly Duopoly',
    subtitle: 'Strategic interdependence: rival pricing shapes your payoff in a 2×2 game.',
    brief:
      'In a duopoly, each firm considers its rival’s best response. High fares earn $180K each, yet cutting fares to $200 is a dominant strategy—locking both airlines into the ($110K, $110K) Nash Equilibrium.',
  },
  water: {
    name: 'AquaGrid Municipal Water',
    tag: 'Regulated Monopoly',
    subtitle: 'Sole utility supplier: compare Monopoly MR = MC against Regulated P = MC.',
    brief:
      'An unconstrained monopoly restricts output to MR = MC (Q = 36 ML, $12.80), earning high profit but creating Deadweight Loss. Enabling the Regulator Cap ($8.00) restores socially optimal flow (Q = 60 ML, $0 DWL).',
  },
};

export class DashboardController {
  private state: EmpireState;
  private scene?: StorefrontScene;
  private onSave?: (state: EmpireState) => void;
  private toastTimer?: number;
  private lastFarmZero = false;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.store-tab'));
  private hudMastery = document.getElementById('hud-mastery')!;
  private hudProfit = document.getElementById('hud-profit')!;
  private btnBrief = document.getElementById('btn-brief') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private briefModal = document.getElementById('brief-modal')!;
  private briefList = document.getElementById('brief-list')!;
  private btnCloseBrief = document.getElementById('btn-close-brief') as HTMLButtonElement;
  private stageName = document.getElementById('stage-name')!;
  private stageTag = document.getElementById('stage-tag')!;
  private stageSubtitle = document.getElementById('stage-subtitle')!;
  private trafficPill = document.getElementById('traffic-pill')!;
  private trafficText = document.getElementById('traffic-text')!;
  private kpiGrid = document.getElementById('kpi-grid')!;
  private visualTitle = document.getElementById('visual-title')!;
  private visualLegend = document.getElementById('visual-legend')!;
  private chartHost = document.getElementById('chart-host')!;
  private controlsHost = document.getElementById('controls-host')!;
  private insightBox = document.getElementById('insight-box')!;
  private btnLockDay = document.getElementById('btn-lock-day') as HTMLButtonElement;
  private toastBanner = document.getElementById('toast-banner')!;

  constructor(initialState: EmpireState, onSave?: (state: EmpireState) => void) {
    this.state = initialState;
    this.onSave = onSave;
    this.bindStaticEvents();
    this.updateMuteButton();
    this.renderAll();
  }

  public attachScene(scene: StorefrontScene): void {
    this.scene = scene;
    this.scene.setTitleMode(this.state.screen === 'title');
    this.syncScene();
  }

  public getState(): EmpireState {
    return this.state;
  }

  public getMasteryCount(): number {
    const m = this.state.mastery;
    return [m.farm, m.cafe, m.airline, m.water].filter(Boolean).length;
  }

  public startGame(): void {
    if (this.state.screen === 'playing') return;
    unlockAndStartBgm();
    playTab();
    this.state.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.scene?.setTitleMode(false);
    this.renderAll();
  }

  public selectMarket(market: MarketId): void {
    if (this.state.activeMarket === market) return;
    unlockAndStartBgm();
    playTab();
    this.state.activeMarket = market;
    this.renderAll();
  }

  public lockInDay(): void {
    unlockAndStartBgm();
    this.state.daysSimulated += 1;

    const mId = this.state.activeMarket;
    let dayProfit = 0;
    let newlyMastered = false;
    let toastMsg = '';
    let isWarn = false;

    if (mId === 'farm') {
      const m = calcFarmMetrics(this.state.farm);
      dayProfit = Math.round(m.profit);
      if (m.zeroSales) {
        isWarn = true;
        playAlert();
        toastMsg = `Day ${this.state.daysSimulated}: $0 sales! Price > $8.00 drove buyers to rivals (Loss $${Math.abs(dayProfit)}).`;
        this.scene?.triggerDayCelebration('$0 SALES!', '#fb7185');
      } else {
        if (m.isOptimal && !this.state.mastery.farm) {
          this.state.mastery.farm = true;
          newlyMastered = true;
        }
        toastMsg = m.isOptimal
          ? `Day ${this.state.daysSimulated}: Optimal MR = MC locked! +$${dayProfit} profit.`
          : `Day ${this.state.daysSimulated}: Simulated Wheat Farm (${dayProfit >= 0 ? '+' : ''}$${dayProfit}).`;
        this.scene?.triggerDayCelebration(`${dayProfit >= 0 ? '+' : ''}$${dayProfit}`, dayProfit >= 0 ? '#34d399' : '#fb7185');
      }
    } else if (mId === 'cafe') {
      const m = calcCafeMetrics(this.state.cafe);
      dayProfit = Math.round(m.profit);
      if (m.isOptimal && !this.state.mastery.cafe) {
        this.state.mastery.cafe = true;
        newlyMastered = true;
      }
      toastMsg = m.isOptimal
        ? `Day ${this.state.daysSimulated}: Cafe MR = MC sweet spot! +$${dayProfit} profit.`
        : `Day ${this.state.daysSimulated}: Served ${m.qty} cups (${dayProfit >= 0 ? '+' : ''}$${dayProfit}).`;
      this.scene?.triggerDayCelebration(`${dayProfit >= 0 ? '+' : ''}$${dayProfit}`, dayProfit >= 0 ? '#34d399' : '#fb7185');
    } else if (mId === 'airline') {
      const m = calcAirlineMetrics(this.state.airline);
      dayProfit = m.playerPayoff; // in $K, added as score points
      if (m.isNash && !this.state.mastery.airline) {
        this.state.mastery.airline = true;
        newlyMastered = true;
      }
      toastMsg = m.isNash
        ? `Day ${this.state.daysSimulated}: Nash Equilibrium locked! +$${dayProfit}K profit.`
        : `Day ${this.state.daysSimulated}: Duopoly outcome — +$${dayProfit}K vs Rival $${m.rivalPayoff}K.`;
      this.scene?.triggerDayCelebration(m.isNash ? 'NASH EQ +$110K' : `+$${dayProfit}K`, '#38bdf8');
    } else {
      const m = calcWaterMetrics(this.state.water);
      dayProfit = Math.round(m.profit);
      if (m.regulatorCap) this.state.water.testedRegulated = true;
      else this.state.water.testedUnconstrained = true;

      if (m.isOptimal && !this.state.mastery.water) {
        this.state.mastery.water = true;
        newlyMastered = true;
      }
      toastMsg = m.regulatorCap && m.isOptimal
        ? `Day ${this.state.daysSimulated}: Socially Optimal P = MC! $0 DWL, CS $${m.consumerSurplus.toFixed(0)}.`
        : m.isOptimal
          ? `Day ${this.state.daysSimulated}: Monopoly MR = MC locked! Profit +$${dayProfit}, DWL $${m.deadweightLoss.toFixed(0)}.`
          : `Day ${this.state.daysSimulated}: Water Grid ran at Q = ${m.qty} ML (Profit ${dayProfit >= 0 ? '+' : ''}$${dayProfit}).`;
      this.scene?.triggerDayCelebration(
        m.regulatorCap && m.isOptimal ? '0 DWL • FULL FLOW' : `+$${dayProfit}`,
        '#34d399'
      );
    }

    this.state.totalProfit += dayProfit;

    if (newlyMastered) {
      playMastery();
      const count = this.getMasteryCount();
      this.showToast(
        count === 4
          ? 'EMPIRE MASTERED! All 4 Market Structures conquered!'
          : `MASTERY UNLOCKED (${count}/4): ${MARKET_META[mId].tag}!`,
        false
      );
    } else if (!isWarn) {
      playCash();
      this.showToast(toastMsg, false);
    } else {
      this.showToast(toastMsg, true);
    }

    this.renderAll();
    this.onSave?.(this.state);
  }

  private bindStaticEvents(): void {
    this.startBtn.addEventListener('click', () => this.startGame());
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) this.startGame();
    });

    for (const btn of this.tabButtons) {
      btn.addEventListener('click', () => {
        const market = btn.dataset.market as MarketId;
        if (market) this.selectMarket(market);
      });
    }

    this.btnLockDay.addEventListener('click', () => this.lockInDay());

    this.btnMute.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleAudioMute();
      this.updateMuteButton();
    });

    this.btnBrief.addEventListener('click', () => {
      unlockAndStartBgm();
      playTab();
      this.renderBriefModal();
      this.briefModal.classList.remove('hidden');
    });

    this.btnCloseBrief.addEventListener('click', () => {
      playTab();
      this.briefModal.classList.add('hidden');
    });

    this.briefModal.addEventListener('click', (e) => {
      if (e.target === this.briefModal) {
        this.briefModal.classList.add('hidden');
      }
    });
  }

  private updateMuteButton(): void {
    const muted = isAudioMuted();
    this.btnMute.textContent = muted ? 'Muted' : 'SFX';
    this.btnMute.style.opacity = muted ? '0.65' : '1';
  }

  private showToast(msg: string, isWarn: boolean): void {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.toggle('warn', isWarn);
    this.toastBanner.classList.add('show');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('show');
    }, 2800);
  }

  private renderBriefModal(): void {
    const order: MarketId[] = ['farm', 'cafe', 'airline', 'water'];
    this.briefList.innerHTML = order
      .map((id) => {
        const meta = MARKET_META[id];
        const done = this.state.mastery[id];
        return `
          <div class="brief-item">
            <h4>
              <span>${meta.name} — ${meta.tag}</span>
              <span style="color:${done ? '#34d399' : '#94a3b8'}">${done ? '★ Mastered' : 'In Progress'}</span>
            </h4>
            <p>${meta.brief}</p>
          </div>
        `;
      })
      .join('');
  }

  private renderAll(): void {
    const mId = this.state.activeMarket;
    const meta = MARKET_META[mId];

    // Title overlay visibility
    const isTitle = this.state.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    document.getElementById('ui-root')?.classList.toggle('on-title', isTitle);

    // Top bar tabs & badges
    for (const btn of this.tabButtons) {
      const id = btn.dataset.market as MarketId;
      const mastered = this.state.mastery[id];
      btn.classList.toggle('active', id === mId);
      btn.classList.toggle('mastered', mastered);
      const badge = btn.querySelector('.tab-badge');
      if (badge) {
        badge.textContent = mastered
          ? '★'
          : id === 'farm'
            ? 'PC'
            : id === 'cafe'
              ? 'MC'
              : id === 'airline'
                ? 'OL'
                : 'MO';
      }
    }

    this.hudMastery.textContent = `${this.getMasteryCount()}/4`;
    this.hudProfit.textContent = `${this.state.totalProfit >= 0 ? '$' : '-$'}${Math.abs(this.state.totalProfit).toLocaleString()}`;
    this.hudProfit.style.color = this.state.totalProfit >= 0 ? '#34d399' : '#fb7185';

    // Stage header
    this.stageName.textContent = meta.name;
    this.stageTag.textContent = meta.tag;
    this.stageSubtitle.textContent = meta.subtitle;

    if (mId === 'farm') this.renderFarmView();
    else if (mId === 'cafe') this.renderCafeView();
    else if (mId === 'airline') this.renderAirlineView();
    else this.renderWaterView();

    this.syncScene();
  }

  private syncScene(): void {
    if (!this.scene) return;
    this.scene.syncVisualState({
      market: this.state.activeMarket,
      farm: calcFarmMetrics(this.state.farm),
      cafe: calcCafeMetrics(this.state.cafe),
      airline: calcAirlineMetrics(this.state.airline),
      water: calcWaterMetrics(this.state.water),
    });
  }

  private setStatusAndInsight(traffic: string, insight: string, tone: 'neutral' | 'optimal' | 'alert'): void {
    this.trafficText.textContent = traffic;
    this.trafficPill.classList.toggle('alert', tone === 'alert');
    this.trafficPill.classList.toggle('optimal', tone === 'optimal');

    this.insightBox.textContent = insight;
    this.insightBox.classList.toggle('alert', tone === 'alert');
    this.insightBox.classList.toggle('optimal', tone === 'optimal');
  }

  private setKPIs(items: Array<{ label: string; value: string; cls?: string }>): void {
    this.kpiGrid.innerHTML = items
      .map(
        (it) => `
        <div class="kpi-box">
          <div class="kpi-label">${it.label}</div>
          <div class="kpi-value ${it.cls ?? ''}">${it.value}</div>
        </div>
      `
      )
      .join('');
  }

  private setLegend(items: Array<{ label: string; color: string }>): void {
    this.visualLegend.innerHTML = items
      .map(
        (it) => `<span class="legend-item"><span class="legend-swatch" style="background:${it.color}"></span>${it.label}</span>`
      )
      .join('');
  }

  private buildSliderRow(opts: {
    label: string;
    valueText: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (v: number) => void;
  }): HTMLElement {
    const row = document.createElement('div');
    row.className = 'control-row';

    const top = document.createElement('div');
    top.className = 'control-top';
    top.innerHTML = `<span class="control-label">${opts.label}</span><span class="control-val">${opts.valueText}</span>`;

    const line = document.createElement('div');
    line.className = 'slider-line';

    const dec = document.createElement('button');
    dec.type = 'button';
    dec.className = 'step-btn';
    dec.textContent = '−';
    dec.addEventListener('click', () => {
      const next = Math.max(opts.min, Number((opts.value - opts.step).toFixed(2)));
      opts.onChange(next);
    });

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(opts.min);
    input.max = String(opts.max);
    input.step = String(opts.step);
    input.value = String(opts.value);
    input.addEventListener('input', () => {
      opts.onChange(Number(input.value));
    });

    const inc = document.createElement('button');
    inc.type = 'button';
    inc.className = 'step-btn';
    inc.textContent = '+';
    inc.addEventListener('click', () => {
      const next = Math.min(opts.max, Number((opts.value + opts.step).toFixed(2)));
      opts.onChange(next);
    });

    line.append(dec, input, inc);
    row.append(top, line);
    return row;
  }

  private renderFarmView(): void {
    const m = calcFarmMetrics(this.state.farm);
    if (m.zeroSales && !this.lastFarmZero) {
      this.state.farm.sawZeroSales = true;
      playAlert();
    }
    this.lastFarmZero = m.zeroSales;

    this.setKPIs([
      { label: 'Sales', value: `${m.salesQty} bu`, cls: m.zeroSales ? 'neg' : 'sky' },
      { label: 'MR / MC', value: `$${m.mr.toFixed(1)} / $${m.mc.toFixed(1)}`, cls: m.isOptimal ? 'pos' : '' },
      { label: 'ATC', value: `$${m.atc.toFixed(2)}` },
      {
        label: 'Daily Profit',
        value: `${m.profit >= 0 ? '+' : '-'}$${Math.abs(m.profit).toFixed(0)}`,
        cls: m.profit >= 0 ? 'pos' : 'neg',
      },
    ]);

    this.visualTitle.textContent = 'Perfect Competition: MR = MC & ATC';
    this.setLegend([
      { label: 'D=MR ($8)', color: '#38bdf8' },
      { label: 'MC', color: '#f59e0b' },
      { label: 'ATC', color: '#a78bfa' },
    ]);
    this.chartHost.innerHTML = renderFarmChart(m);

    this.controlsHost.innerHTML = '';
    this.controlsHost.appendChild(
      this.buildSliderRow({
        label: `Wheat Price (Market Eq: $${FARM_MARKET_PRICE.toFixed(2)})`,
        valueText: `$${this.state.farm.price.toFixed(2)}`,
        min: 5,
        max: 11,
        step: 0.25,
        value: this.state.farm.price,
        onChange: (v) => {
          unlockAndStartBgm();
          playTick();
          this.state.farm.price = v;
          this.renderAll();
        },
      })
    );
    this.controlsHost.appendChild(
      this.buildSliderRow({
        label: 'Wheat Output Quantity (Q)',
        valueText: `${this.state.farm.qty} bu`,
        min: 10,
        max: FARM_MAX_QTY,
        step: 2,
        value: this.state.farm.qty,
        onChange: (v) => {
          unlockAndStartBgm();
          playTick();
          this.state.farm.qty = v;
          this.renderAll();
        },
      })
    );

    this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
  }

  private renderCafeView(): void {
    const m = calcCafeMetrics(this.state.cafe);

    this.setKPIs([
      { label: 'Patrons', value: `${m.loyalQty}L + ${m.casualQty}C`, cls: 'sky' },
      { label: 'MR / MC', value: `$${m.mr.toFixed(1)} / $${m.mc.toFixed(1)}`, cls: m.isOptimal ? 'pos' : '' },
      { label: 'Price', value: `$${m.price.toFixed(2)}` },
      {
        label: 'Daily Profit',
        value: `${m.profit >= 0 ? '+' : '-'}$${Math.abs(m.profit).toFixed(0)}`,
        cls: m.profit >= 0 ? 'pos' : 'neg',
      },
    ]);

    this.visualTitle.textContent = 'Monopolistic Competition: Brand Demand';
    this.setLegend([
      { label: 'Demand', color: '#38bdf8' },
      { label: 'MR', color: '#2dd4bf' },
      { label: 'MC', color: '#f59e0b' },
      { label: 'ATC', color: '#a78bfa' },
    ]);
    this.chartHost.innerHTML = renderCafeChart(m, this.state.cafe.brandUpgrade);

    this.controlsHost.innerHTML = '';
    this.controlsHost.appendChild(
      this.buildSliderRow({
        label: 'Latte Price (Moves along Demand)',
        valueText: `$${this.state.cafe.price.toFixed(2)}`,
        min: 4,
        max: 17,
        step: 0.25,
        value: this.state.cafe.price,
        onChange: (v) => {
          unlockAndStartBgm();
          playTick();
          this.state.cafe.price = v;
          this.renderAll();
        },
      })
    );

    const toggleRow = document.createElement('div');
    toggleRow.className = 'toggle-row';

    const brandBtn = document.createElement('button');
    brandBtn.type = 'button';
    brandBtn.className = `toggle-btn ${this.state.cafe.brandUpgrade ? 'on' : ''}`;
    brandBtn.innerHTML = `<span>Artisan Roastery (+Loyalty)</span><span class="toggle-pill">${this.state.cafe.brandUpgrade ? 'ON' : 'OFF'}</span>`;
    brandBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playToggle();
      this.state.cafe.brandUpgrade = !this.state.cafe.brandUpgrade;
      this.renderAll();
    });

    const surgeBtn = document.createElement('button');
    surgeBtn.type = 'button';
    surgeBtn.className = `toggle-btn ${this.state.cafe.surgePricing ? 'on' : ''}`;
    surgeBtn.innerHTML = `<span>Morning Surge (+Demand)</span><span class="toggle-pill">${this.state.cafe.surgePricing ? 'ON' : 'OFF'}</span>`;
    surgeBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playToggle();
      this.state.cafe.surgePricing = !this.state.cafe.surgePricing;
      this.renderAll();
    });

    toggleRow.append(brandBtn, surgeBtn);
    this.controlsHost.appendChild(toggleRow);

    this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
  }

  private renderAirlineView(): void {
    const m = calcAirlineMetrics(this.state.airline);

    this.setKPIs([
      { label: 'Your Profit', value: `$${m.playerPayoff}K`, cls: 'sky' },
      { label: 'Rival Profit', value: `$${m.rivalPayoff}K`, cls: 'warn' },
      { label: 'Market Share', value: `${Math.round(m.playerShare * 100)}%`, cls: 'pos' },
      { label: 'Outcome', value: m.isNash ? 'NASH EQ' : 'UNSTABLE', cls: m.isNash ? 'pos' : 'warn' },
    ]);

    this.visualTitle.textContent = 'Oligopoly 2×2 Payoff Matrix (Click Cell or Pick Strategy)';
    this.setLegend([
      { label: 'You (AeroPulse)', color: '#38bdf8' },
      { label: 'Rival (SkyVex)', color: '#fb923c' },
      { label: 'Nash Eq.', color: '#fbbf24' },
    ]);

    this.chartHost.innerHTML = '';
    this.chartHost.appendChild(
      renderAirlineMatrix(m, (pStrat, rStrat) => {
        unlockAndStartBgm();
        playToggle();
        this.state.airline.playerStrategy = pStrat;
        this.state.airline.rivalStrategy = rStrat;
        const key = `${pStrat}-${rStrat}`;
        if (!this.state.airline.testedCells.includes(key)) {
          this.state.airline.testedCells.push(key);
        }
        this.renderAll();
      })
    );

    this.controlsHost.innerHTML = '';
    const stratRow = document.createElement('div');
    stratRow.className = 'toggle-row';

    const chooseStrategy = (pStrat: AirlineStrategy) => {
      unlockAndStartBgm();
      playToggle();
      this.state.airline.playerStrategy = pStrat;
      // Rival responds according to rational best-response (dominant strategy is Discount 'low')
      if (this.state.airline.rivalMode === 'rational') {
        this.state.airline.rivalStrategy = 'low';
      } else if (this.state.airline.rivalMode === 'cooperate') {
        this.state.airline.rivalStrategy = pStrat;
      }
      const key = `${this.state.airline.playerStrategy}-${this.state.airline.rivalStrategy}`;
      if (!this.state.airline.testedCells.includes(key)) {
        this.state.airline.testedCells.push(key);
      }
      this.renderAll();
    };

    const btnHigh = document.createElement('button');
    btnHigh.type = 'button';
    btnHigh.className = `toggle-btn ${this.state.airline.playerStrategy === 'high' ? 'on' : ''}`;
    btnHigh.innerHTML = `<span>Set High Fare ($320)</span><span class="toggle-pill">HIGH</span>`;
    btnHigh.addEventListener('click', () => chooseStrategy('high'));

    const btnLow = document.createElement('button');
    btnLow.type = 'button';
    btnLow.className = `toggle-btn ${this.state.airline.playerStrategy === 'low' ? 'on' : ''}`;
    btnLow.innerHTML = `<span>Set Discount ($200)</span><span class="toggle-pill">LOW</span>`;
    btnLow.addEventListener('click', () => chooseStrategy('low'));

    stratRow.append(btnHigh, btnLow);

    const modeRow = document.createElement('div');
    modeRow.className = 'toggle-row';
    const rationalBtn = document.createElement('button');
    rationalBtn.type = 'button';
    rationalBtn.className = `toggle-btn ${this.state.airline.rivalMode === 'rational' ? 'on' : ''}`;
    rationalBtn.innerHTML = `<span>Rival AI: Rational Best-Response</span><span class="toggle-pill">${this.state.airline.rivalMode === 'rational' ? 'ACTIVE' : 'OFF'}</span>`;
    rationalBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playToggle();
      this.state.airline.rivalMode = this.state.airline.rivalMode === 'rational' ? 'cooperate' : 'rational';
      if (this.state.airline.rivalMode === 'rational') {
        this.state.airline.rivalStrategy = 'low';
      } else {
        this.state.airline.rivalStrategy = this.state.airline.playerStrategy;
      }
      this.renderAll();
    });
    modeRow.appendChild(rationalBtn);

    this.controlsHost.append(stratRow, modeRow);
    this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
  }

  private renderWaterView(): void {
    const m = calcWaterMetrics(this.state.water);

    this.setKPIs([
      { label: 'Price / Qty', value: `$${m.price.toFixed(1)} / ${m.qty}`, cls: 'sky' },
      {
        label: 'Profit',
        value: `${m.profit >= 0 ? '+' : '-'}$${Math.abs(m.profit).toFixed(0)}`,
        cls: m.profit >= 0 ? 'pos' : 'neg',
      },
      { label: 'Cons. Surplus', value: `$${m.consumerSurplus.toFixed(0)}`, cls: 'pos' },
      { label: 'Deadweight Loss', value: `$${m.deadweightLoss.toFixed(0)}`, cls: m.deadweightLoss > 5 ? 'neg' : 'pos' },
    ]);

    this.visualTitle.textContent = 'Regulated Monopoly: CS, Profit & Deadweight Loss';
    this.setLegend([
      { label: 'Demand', color: '#38bdf8' },
      { label: 'MR', color: '#2dd4bf' },
      { label: 'MC', color: '#f59e0b' },
      { label: 'CS', color: '#10b981' },
      { label: 'DWL', color: '#f43f5e' },
    ]);
    this.chartHost.innerHTML = renderWaterChart(m);

    this.controlsHost.innerHTML = '';
    this.controlsHost.appendChild(
      this.buildSliderRow({
        label: m.regulatorCap ? 'Regulated Output (Ceiling P ≤ $8.00)' : 'Monopoly Output (Q)',
        valueText: `${m.qty} ML`,
        min: m.regulatorCap ? 60 : 12,
        max: 80,
        step: 2,
        value: m.qty,
        onChange: (v) => {
          unlockAndStartBgm();
          playTick();
          this.state.water.qty = v;
          this.renderAll();
        },
      })
    );

    const toggleRow = document.createElement('div');
    toggleRow.className = 'toggle-row';
    const capBtn = document.createElement('button');
    capBtn.type = 'button';
    capBtn.className = `toggle-btn ${this.state.water.regulatorCap ? 'on' : ''}`;
    capBtn.innerHTML = `<span>Regulator Price Cap (P = MC = $8.00)</span><span class="toggle-pill">${this.state.water.regulatorCap ? 'ON' : 'OFF'}</span>`;
    capBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playToggle();
      this.state.water.regulatorCap = !this.state.water.regulatorCap;
      if (this.state.water.regulatorCap) {
        this.state.water.qty = 60;
      } else {
        this.state.water.qty = 36;
      }
      this.renderAll();
    });
    toggleRow.appendChild(capBtn);
    this.controlsHost.appendChild(toggleRow);

    this.setStatusAndInsight(m.trafficStatus, m.insight, m.tone);
  }
}

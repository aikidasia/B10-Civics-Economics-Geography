import type { DrawerTab, EmergencyCapLevel, FarmPlot, GameState } from './types';
import {
  computeFarmAreaM2,
  computeFarmNetVolumeM3,
  estimateFarmGrossExtractionM3,
  estimateValleyTotals,
  executeMarketTrade,
  getWeatherInfo,
  retrofitFarmToDrip,
  setEmergencyCap,
  upgradeCatchment,
  verifyFarmCalculation,
} from './simulation';
import type { ValleyAudio } from './audio';

export interface UIActions {
  onStartGame: () => void;
  onReplayGame: () => void;
  onRunYear: () => void;
  onStateMutated: () => void;
}

export class ValleyUI {
  private state: GameState;
  private audio: ValleyAudio;
  private actions: UIActions;

  // Cached DOM nodes
  private topHud = document.getElementById('top-hud')!;
  private bottomDock = document.getElementById('bottom-dock')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private endOverlay = document.getElementById('end-overlay')!;
  private sideDrawer = document.getElementById('side-drawer')!;
  private drawerTitle = document.getElementById('drawer-title')!;
  private drawerSubtitle = document.getElementById('drawer-subtitle')!;
  private drawerContent = document.getElementById('drawer-content')!;
  private shortageBanner = document.getElementById('shortage-banner')!;
  private shortageText = document.getElementById('shortage-text')!;
  private reportToast = document.getElementById('report-toast')!;
  private reportTitle = document.getElementById('report-title')!;
  private reportBody = document.getElementById('report-body')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
  private btnRunYear = document.getElementById('btn-run-year') as HTMLButtonElement;
  private btnRunLabel = document.getElementById('btn-run-label')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private btnCloseDrawer = document.getElementById('btn-close-drawer') as HTMLButtonElement;
  private btnCloseReport = document.getElementById('btn-close-report') as HTMLButtonElement;
  private marketBadge = document.getElementById('market-badge')!;
  private titleBest = document.getElementById('title-best')!;

  private calcFeedback: { type: 'ok' | 'err' | 'info'; text: string } | null = null;
  private calcAreaDraft = '';
  private calcVolDraft = '';

  constructor(state: GameState, audio: ValleyAudio, actions: UIActions) {
    this.state = state;
    this.audio = audio;
    this.actions = actions;
    this.bindStaticEvents();
  }

  setStateRef(state: GameState): void {
    this.state = state;
    this.calcFeedback = null;
    this.calcAreaDraft = '';
    this.calcVolDraft = '';
  }

  markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Engineering';
    this.render();
  }

  openDrawer(tab: DrawerTab, farmId?: string): void {
    if (farmId) {
      this.state.selectedFarmId = farmId;
      this.calcFeedback = null;
      this.calcAreaDraft = '';
      this.calcVolDraft = '';
    }
    this.state.activeDrawer = tab;
    this.render();
  }

  showReportToast(): void {
    const r = this.state.lastReport;
    if (!r) return;
    this.reportTitle.textContent = `Year ${r.year} Hydrology Report`;
    this.reportBody.textContent = r.summaryText;
    this.reportToast.classList.remove('hidden');
  }

  private bindStaticEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('season');
      this.actions.onStartGame();
    });

    this.btnReplay.addEventListener('click', () => {
      this.audio.play('season');
      this.actions.onReplayGame();
    });

    this.btnRunYear.addEventListener('click', () => {
      if (this.state.isSimulatingYear) return;
      this.audio.unlockAndStartBgm();
      this.actions.onRunYear();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.btnHelp.addEventListener('click', () => {
      this.audio.play('click');
      this.openDrawer(this.state.activeDrawer === 'help' ? null : 'help');
    });

    this.btnCloseDrawer.addEventListener('click', () => {
      this.audio.play('click');
      this.openDrawer(null);
    });

    this.btnCloseReport.addEventListener('click', () => {
      this.audio.play('click');
      this.reportToast.classList.add('hidden');
    });

    const tabButtons = document.querySelectorAll<HTMLButtonElement>('[data-panel]');
    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('click');
        const panel = btn.dataset.panel as DrawerTab;
        this.openDrawer(this.state.activeDrawer === panel ? null : panel);
      });
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === 'Escape' && this.state.activeDrawer) {
        this.openDrawer(null);
      } else if (ev.key === 'Enter' && this.state.screen === 'title' && !this.btnStart.disabled) {
        this.btnStart.click();
      } else if (ev.key === ' ' && this.state.screen === 'playing' && !this.state.isSimulatingYear) {
        ev.preventDefault();
        this.actions.onRunYear();
      }
    });
  }

  render(): void {
    const s = this.state;
    this.btnMute.textContent = this.audio.isMuted() ? '🔇' : '🔊';

    // Screen visibility
    const isTitle = s.screen === 'title';
    const isPlaying = s.screen === 'playing';
    const isEnd = s.screen === 'gameover' || s.screen === 'victory';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.topHud.classList.toggle('hidden', !isPlaying);
    this.bottomDock.classList.toggle('hidden', !isPlaying);
    this.endOverlay.classList.toggle('hidden', !isEnd);

    if (isTitle) {
      this.sideDrawer.classList.add('hidden');
      this.shortageBanner.classList.add('hidden');
      this.reportToast.classList.add('hidden');
      if (s.bestScore > 0) {
        this.titleBest.textContent = `Best Sustainability Score: ${s.bestScore.toLocaleString()}`;
        this.titleBest.classList.remove('hidden');
      } else {
        this.titleBest.classList.add('hidden');
      }
      return;
    }

    if (isEnd) {
      this.sideDrawer.classList.add('hidden');
      this.shortageBanner.classList.add('hidden');
      this.reportToast.classList.add('hidden');
      this.renderEndScreen();
      return;
    }

    // Update Top HUD Telemetry
    const wInfo = getWeatherInfo(s.year);
    const totals = estimateValleyTotals(s);

    document.getElementById('hud-year-val')!.textContent = `${s.year} / ${s.maxYears}`;
    const weatherEl = document.getElementById('hud-weather-badge')!;
    weatherEl.textContent = wInfo.label;
    weatherEl.className = `weather-badge ${s.weather}`;

    document.getElementById('hud-aquifer-val')!.textContent = `${s.aquifer.volumeM3.toLocaleString()} m³`;
    document.getElementById('hud-depth-val')!.textContent = `${s.aquifer.waterTableDepthM.toFixed(1)} m depth`;

    const netSign = totals.netBalanceM3 >= 0 ? '+' : '';
    const balEl = document.getElementById('hud-balance-val')!;
    balEl.textContent = `${netSign}${totals.netBalanceM3.toLocaleString()} m³`;
    balEl.style.color = totals.netBalanceM3 >= 0 ? '#7ef0a6' : '#ff9c8f';
    document.getElementById('hud-re-val')!.textContent =
      `Rech ${Math.round(totals.expectedRechargeM3 / 1000)}k · Ext ${Math.round(totals.totalExtractionM3 / 1000)}k`;

    const wellsPill = document.getElementById('hud-wells-pill')!;
    const wellsVal = document.getElementById('hud-wells-val')!;
    wellsPill.classList.remove('status-ok', 'status-low', 'status-dry');
    if (s.aquifer.townWellStatus === 'healthy') {
      wellsPill.classList.add('status-ok');
      wellsVal.textContent = 'Healthy';
    } else if (s.aquifer.townWellStatus === 'low') {
      wellsPill.classList.add('status-low');
      wellsVal.textContent = 'Low Margin';
    } else {
      wellsPill.classList.add('status-dry');
      wellsVal.textContent = 'SHORTAGE!';
    }

    document.getElementById('hud-funds-val')!.textContent = `$${s.valleyCredits.toLocaleString()}`;
    document.getElementById('hud-health-val')!.textContent = `${s.communityHealth}%`;

    // Critical Shortage Alert Banner
    if (s.aquifer.townWellStatus === 'dry') {
      this.shortageText.textContent = `CRITICAL WATER SHORTAGE: Water table (${s.aquifer.waterTableDepthM.toFixed(1)} m) is below Willow Creek's 28 m shallow wells! Cut pumping or risk collapse.`;
      this.shortageBanner.classList.remove('hidden');
    } else {
      this.shortageBanner.classList.add('hidden');
    }

    // Bottom Dock Active States & Market Badge
    const openOffers = s.marketOffers.filter((o) => !o.executed).length;
    this.marketBadge.textContent = String(openOffers);
    this.marketBadge.classList.toggle('hidden', openOffers === 0);

    document.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.panel === s.activeDrawer);
    });

    this.btnRunYear.disabled = s.isSimulatingYear;
    this.btnRunLabel.textContent = s.isSimulatingYear
      ? 'Simulating...'
      : `Run Year ${s.year}`;

    // Side Drawer rendering
    if (s.activeDrawer) {
      this.sideDrawer.classList.remove('hidden');
      if (s.activeDrawer === 'calculator') this.renderCalculatorDrawer();
      else if (s.activeDrawer === 'policy') this.renderPolicyDrawer();
      else if (s.activeDrawer === 'market') this.renderMarketDrawer();
      else if (s.activeDrawer === 'help') this.renderHelpDrawer();
    } else {
      this.sideDrawer.classList.add('hidden');
    }
  }

  private renderCalculatorDrawer(): void {
    this.drawerTitle.textContent = 'Irrigation Volume Calculator';
    this.drawerSubtitle.textContent = 'Compute exact Area & Volume (m³) to eliminate over-watering waste';

    const farm =
      this.state.farms.find((f) => f.id === this.state.selectedFarmId) ?? this.state.farms[0];
    const exactArea = computeFarmAreaM2(farm);
    const exactVol = computeFarmNetVolumeM3(farm);
    const estGross = estimateFarmGrossExtractionM3(farm, this.state.policy);

    const farmChipsHtml = this.state.farms
      .map(
        (f) => `
      <button class="farm-chip ${f.id === farm.id ? 'active' : ''}" data-select-farm="${f.id}">
        <span>${f.verifiedThisYear ? '✓ ' : ''}${f.name.replace(' Farm', '')}</span>
        <small>${f.irrigationType === 'pivot' ? 'Center-Pivot' : 'Drip Zone'} · ${f.viability}%</small>
      </button>
    `,
      )
      .join('');

    const diagramSvg =
      farm.irrigationType === 'pivot'
        ? `<svg class="geo-diagram" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r="36" fill="#d8f0d8" stroke="#2c8a4b" stroke-width="2.5"/>
            <line x1="45" y1="45" x2="81" y2="45" stroke="#1b82b8" stroke-width="2.5"/>
            <circle cx="45" cy="45" r="3.5" fill="#1b82b8"/>
            <text x="61" y="38" font-size="8.5" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">r=${farm.radiusM}m</text>
          </svg>`
        : `<svg class="geo-diagram" viewBox="0 0 90 90">
            <rect x="10" y="20" width="70" height="46" rx="4" fill="#d8f0d8" stroke="#2c8a4b" stroke-width="2.5"/>
            <line x1="14" y1="32" x2="76" y2="32" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="14" y1="44" x2="76" y2="44" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="14" y1="56" x2="76" y2="56" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="45" y="15" font-size="9" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">L=${farm.lengthM}m</text>
            <text x="45" y="80" font-size="9" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">W=${farm.widthM}m</text>
          </svg>`;

    const formulaText =
      farm.irrigationType === 'pivot'
        ? `Area = π × r² (π ≈ 3.14)  |  Volume = Area × depth`
        : `Area = L × W  |  Volume = Area × depth`;

    const dimsText =
      farm.irrigationType === 'pivot'
        ? `Shape: <strong>Circular Center-Pivot</strong><br/>Radius (r): <span class="mono">${farm.radiusM} m</span><br/>Target Crop Depth (d): <span class="mono">${farm.targetDepthM.toFixed(2)} m</span>`
        : `Shape: <strong>Rectangular Drip Zone</strong><br/>Dimensions: <span class="mono">${farm.lengthM} m × ${farm.widthM} m</span><br/>Target Crop Depth (d): <span class="mono">${farm.targetDepthM.toFixed(2)} m</span>`;

    const feedbackHtml = this.calcFeedback
      ? `<div class="feedback-msg ${this.calcFeedback.type}">${this.calcFeedback.text}</div>`
      : farm.verifiedThisYear
        ? `<div class="feedback-msg ok">✓ Verified for Year ${this.state.year}: Exact crop need is ${exactVol.toLocaleString()} m³ (-12% waste saved!).</div>`
        : `<div class="feedback-msg info">Verify exact Area &amp; Volume to eliminate 12% over-watering waste on this plot.</div>`;

    const areaVal = this.calcAreaDraft || (farm.verifiedThisYear ? String(exactArea) : '');
    const volVal = this.calcVolDraft || (farm.verifiedThisYear ? String(exactVol) : '');

    this.drawerContent.innerHTML = `
      <div class="farm-selector">${farmChipsHtml}</div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>${farm.name} · ${farm.cropName}</span>
          <span class="tag ${farm.irrigationType === 'drip' ? 'green' : 'amber'}">${Math.round(farm.efficiency * 100)}% Eff.</span>
        </div>
        <div class="geo-box">
          ${diagramSvg}
          <div class="geo-specs">${dimsText}</div>
        </div>
        <div class="formula-pill">${formulaText}</div>
        <div class="calc-row">
          <div class="calc-input-group">
            <label for="inp-area">Plot Area (m²)</label>
            <input id="inp-area" class="calc-input" type="number" inputmode="decimal" placeholder="Enter m²" value="${areaVal}" />
          </div>
          <div class="calc-input-group">
            <label for="inp-vol">Crop Volume (m³)</label>
            <input id="inp-vol" class="calc-input" type="number" inputmode="decimal" placeholder="Enter m³" value="${volVal}" />
          </div>
        </div>
        <div class="calc-row">
          <button id="btn-verify-calc" class="btn-sm green" style="flex:1;">Verify &amp; Apply</button>
          <button id="btn-hint-calc" class="btn-sm outline">Auto-Compute</button>
        </div>
        ${feedbackHtml}
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Seasonal Irrigation Allocation</span>
          <span class="mono">${Math.round(farm.allocationPct * 100)}%</span>
        </div>
        <div class="slider-row">
          <input id="rng-alloc" type="range" min="60" max="110" step="5" value="${Math.round(farm.allocationPct * 100)}" />
        </div>
        <div class="stat-grid-2">
          <div class="mini-stat"><span>Est. Gross Pumping</span><strong class="mono">${estGross.toLocaleString()} m³</strong></div>
          <div class="mini-stat"><span>Annual Quota</span><strong class="mono">${farm.quotaM3.toLocaleString()} m³</strong></div>
          <div class="mini-stat"><span>Farm Viability</span><strong class="mono">${farm.viability}%</strong></div>
          <div class="mini-stat"><span>Last Crop Yield</span><strong class="mono">${farm.lastYieldPct}%</strong></div>
        </div>
        ${
          farm.canRetrofitDrip
            ? `<button id="btn-retrofit" class="btn-sm blue" ${this.state.valleyCredits < 9500 ? 'disabled' : ''}>
                Retrofit to Drip Zone ($9,500) → 94% Eff.
              </button>`
            : `<div class="feedback-msg ok" style="font-size:12px;">High-efficiency Drip Irrigation installed (94% delivery).</div>`
        }
      </div>
    `;

    // Bind interactive events
    this.drawerContent.querySelectorAll<HTMLButtonElement>('[data-select-farm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.state.selectedFarmId = btn.dataset.selectFarm!;
        this.calcFeedback = null;
        this.calcAreaDraft = '';
        this.calcVolDraft = '';
        this.render();
      });
    });

    const inpArea = document.getElementById('inp-area') as HTMLInputElement;
    const inpVol = document.getElementById('inp-vol') as HTMLInputElement;
    inpArea.addEventListener('input', () => {
      this.calcAreaDraft = inpArea.value;
    });
    inpVol.addEventListener('input', () => {
      this.calcVolDraft = inpVol.value;
    });

    document.getElementById('btn-hint-calc')!.addEventListener('click', () => {
      this.audio.play('click');
      this.calcAreaDraft = String(exactArea);
      this.calcVolDraft = String(exactVol);
      inpArea.value = this.calcAreaDraft;
      inpVol.value = this.calcVolDraft;
      this.calcFeedback = {
        type: 'info',
        text: `Computed: Area = ${exactArea.toLocaleString()} m² × ${farm.targetDepthM} m = ${exactVol.toLocaleString()} m³. Click Verify & Apply!`,
      };
      this.render();
    });

    document.getElementById('btn-verify-calc')!.addEventListener('click', () => {
      const a = Number(inpArea.value);
      const v = Number(inpVol.value);
      const res = verifyFarmCalculation(farm, a, v);
      if (res.ok) {
        if (!farm.verifiedThisYear) {
          farm.verifiedThisYear = true;
          this.state.verifiedCalculationsTotal += 1;
          this.state.score += 180;
        }
        this.audio.play('success');
        this.calcFeedback = { type: 'ok', text: res.message };
        this.actions.onStateMutated();
      } else {
        this.audio.play('alert', 0.45);
        this.calcFeedback = { type: 'err', text: res.message };
      }
      this.render();
    });

    const rngAlloc = document.getElementById('rng-alloc') as HTMLInputElement;
    rngAlloc.addEventListener('input', () => {
      farm.allocationPct = Number(rngAlloc.value) / 100;
      this.actions.onStateMutated();
      this.render();
    });

    const btnRetrofit = document.getElementById('btn-retrofit');
    if (btnRetrofit) {
      btnRetrofit.addEventListener('click', () => {
        const r = retrofitFarmToDrip(this.state, farm.id);
        if (r.ok) {
          this.audio.play('success');
          this.calcFeedback = {
            type: 'ok',
            text: `Retrofitted ${farm.name} to rectangular Drip Irrigation! Re-verify its new L × W volume.`,
          };
          this.calcAreaDraft = '';
          this.calcVolDraft = '';
          this.actions.onStateMutated();
          this.render();
        }
      });
    }
  }

  private renderPolicyDrawer(): void {
    this.drawerTitle.textContent = 'Water Policy & Catchments';
    this.drawerSubtitle.textContent = 'Manage tiered pricing, emergency caps, and rainwater harvesting';

    const p = this.state.policy;
    const nextCost = p.catchmentLevel === 1 ? 8500 : p.catchmentLevel === 2 ? 12000 : 0;

    this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title">
          <span>Tiered Water Pricing</span>
          <span class="tag">Commons Economics</span>
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>Base Tier (within quota)</span>
            <span class="mono">$${p.basePrice.toFixed(2)} / m³</span>
          </div>
          <input id="rng-base-price" type="range" min="0.06" max="0.24" step="0.02" value="${p.basePrice.toFixed(2)}" />
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>Excess Tier (above quota)</span>
            <span class="mono">$${p.excessPrice.toFixed(2)} / m³</span>
          </div>
          <input id="rng-excess-price" type="range" min="0.25" max="0.95" step="0.05" value="${p.excessPrice.toFixed(2)}" />
        </div>
        <p style="font-size:12px; color:#4e626f; line-height:1.4;">
          Higher excess pricing curbs wasteful over-pumping and funds catchments, while moderate base pricing keeps farms financially viable.
        </p>
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Emergency Extraction Cap</span>
          <span class="tag ${p.emergencyCapPct > 0 ? 'red' : 'green'}">${p.emergencyCapPct === 0 ? 'Inactive' : `-${p.emergencyCapPct}% Cut`}</span>
        </div>
        <div class="cap-group">
          <button class="cap-btn ${p.emergencyCapPct === 0 ? 'active' : ''}" data-cap="0">No Cap</button>
          <button class="cap-btn ${p.emergencyCapPct === 15 ? 'active' : ''}" data-cap="15">-15% Cap</button>
          <button class="cap-btn ${p.emergencyCapPct === 30 ? 'active' : ''}" data-cap="30">-30% Strict</button>
        </div>
        <p style="font-size:12px; color:#4e626f; line-height:1.4;">
          Mandate temporary cutbacks during dry spells and droughts to keep the water table above Willow Creek's 28 m shallow town wells.
        </p>
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Rainwater Harvesting Catchments</span>
          <span class="tag green">Level ${p.catchmentLevel} / 3</span>
        </div>
        <div class="stat-grid-2">
          <div class="mini-stat"><span>Stored Rainwater</span><strong class="mono">${p.catchmentStoredM3.toLocaleString()} m³</strong></div>
          <div class="mini-stat"><span>Basin Capacity</span><strong class="mono">${p.catchmentCapacityM3.toLocaleString()} m³</strong></div>
        </div>
        ${
          p.catchmentLevel < 3
            ? `<button id="btn-upgrade-catchment" class="btn-sm green" ${this.state.valleyCredits < nextCost ? 'disabled' : ''}>
                Expand Catchment to Lv.${p.catchmentLevel + 1} ($${nextCost.toLocaleString()})
              </button>`
            : `<div class="feedback-msg ok" style="font-size:12px;">Maximum rainwater catchment network built!</div>`
        }
      </div>
    `;

    const rngBase = document.getElementById('rng-base-price') as HTMLInputElement;
    const rngExcess = document.getElementById('rng-excess-price') as HTMLInputElement;

    rngBase.addEventListener('input', () => {
      this.state.policy.basePrice = Number(rngBase.value);
      this.actions.onStateMutated();
      this.render();
    });
    rngExcess.addEventListener('input', () => {
      this.state.policy.excessPrice = Number(rngExcess.value);
      this.actions.onStateMutated();
      this.render();
    });

    this.drawerContent.querySelectorAll<HTMLButtonElement>('[data-cap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        setEmergencyCap(this.state, Number(btn.dataset.cap) as EmergencyCapLevel);
        this.actions.onStateMutated();
        this.render();
      });
    });

    const btnUp = document.getElementById('btn-upgrade-catchment');
    if (btnUp) {
      btnUp.addEventListener('click', () => {
        const res = upgradeCatchment(this.state);
        if (res.ok) {
          this.audio.play('water');
          this.actions.onStateMutated();
          this.render();
        }
      });
    }
  }

  private renderMarketDrawer(): void {
    this.drawerTitle.textContent = 'Local Water Quota Market';
    this.drawerSubtitle.textContent = 'Reallocate seasonal water allowances without increasing total valley pumping';

    const farmQuotaRows = this.state.farms
      .map((f) => {
        const need = estimateFarmGrossExtractionM3(f, this.state.policy);
        const diff = f.quotaM3 - need;
        const badgeClass = diff >= 0 ? 'green' : 'red';
        const diffLabel = diff >= 0 ? `+${diff.toLocaleString()} m³ surplus` : `${diff.toLocaleString()} m³ deficit`;
        return `
          <div class="mini-stat" style="grid-column: span 2; flex-direction: row; justify-content: space-between; align-items: center;">
            <div>
              <strong style="display:block; font-size:13px;">${f.name}</strong>
              <span>Quota: ${f.quotaM3.toLocaleString()} m³ · Need: ${need.toLocaleString()} m³</span>
            </div>
            <span class="tag ${badgeClass}">${diffLabel}</span>
          </div>
        `;
      })
      .join('');

    const offersHtml =
      this.state.marketOffers.length === 0
        ? `<div class="feedback-msg info">No pending quota trades this season.</div>`
        : this.state.marketOffers
            .map((o) => {
              const seller = this.state.farms.find((f) => f.id === o.sellerFarmId)?.name ?? o.sellerFarmId;
              const buyer = this.state.farms.find((f) => f.id === o.buyerFarmId)?.name ?? o.buyerFarmId;
              const totalCost = Math.round(o.volumeM3 * o.pricePerM3);
              return `
                <div class="panel-card">
                  <div class="panel-card-title">
                    <span>Quota Transfer · ${o.volumeM3.toLocaleString()} m³</span>
                    <span class="tag ${o.executed ? 'green' : 'amber'}">${o.executed ? 'Completed' : `$${o.pricePerM3.toFixed(2)}/m³`}</span>
                  </div>
                  <p style="font-size:13px; color:#3a505c;">
                    <strong>${seller}</strong> sells <span class="mono">${o.volumeM3.toLocaleString()} m³</span> allowance to <strong>${buyer}</strong> for <span class="mono">$${totalCost.toLocaleString()}</span>.
                  </p>
                  ${
                    o.executed
                      ? `<div class="feedback-msg ok" style="font-size:12px;">✓ Trade settled! Both farms gained financial viability.</div>`
                      : `<button class="btn-sm green" data-trade-id="${o.id}">Approve &amp; Settle Trade</button>`
                  }
                </div>
              `;
            })
            .join('');

    this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title"><span>Farm Allowances vs. Demand</span></div>
        <div class="stat-grid-2">${farmQuotaRows}</div>
      </div>
      ${offersHtml}
    `;

    this.drawerContent.querySelectorAll<HTMLButtonElement>('[data-trade-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = executeMarketTrade(this.state, btn.dataset.tradeId!);
        if (ok) {
          this.audio.play('trade');
          this.actions.onStateMutated();
          this.render();
        }
      });
    });
  }

  private renderHelpDrawer(): void {
    this.drawerTitle.textContent = 'Hydrological Field Guide';
    this.drawerSubtitle.textContent = 'How to sustain Willow Creek Valley for 10 years';

    this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title"><span>1. Protect Shallow Town Wells (28 m)</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          If total pumping exceeds rainfall recharge, the blue underground water table drops. If it falls below the <strong>28.0 m red dashed line</strong> for 2 consecutive years, Willow Creek runs dry and the campaign fails.
        </p>
      </div>
      <div class="panel-card">
        <div class="panel-card-title"><span>2. Compute Exact Farm Volumes</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          Tap any farm (or open <strong>Calculator</strong>) to compute Area (<span class="mono">π×r²</span> for circular pivots, <span class="mono">L×W</span> for rectangular drip zones) and Volume (<span class="mono">Area × depth</span>). Verified plots eliminate 12% over-watering waste!
        </p>
      </div>
      <div class="panel-card">
        <div class="panel-card-title"><span>3. Policy, Catchments &amp; Quotas</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          Raise <strong>Excess Pricing</strong> to deter over-pumping, expand <strong>Rainwater Catchments</strong> to buffer droughts, approve <strong>Quota Trades</strong> so surplus farms help deficit farms, and use <strong>Emergency Caps</strong> during severe droughts.
        </p>
      </div>
    `;
  }

  private renderEndScreen(): void {
    const s = this.state;
    const isWin = s.screen === 'victory';
    const badge = document.getElementById('end-badge')!;
    badge.textContent = isWin ? `SUSTAINABILITY GRADE: ${s.grade}` : 'WATER CRISIS';
    badge.className = `end-badge ${isWin ? '' : 'fail'}`;

    document.getElementById('end-title')!.textContent = isWin
      ? 'Valley Aquifer Sustained!'
      : 'Community Water Collapse';
    document.getElementById('end-summary')!.textContent = s.endReason;

    const viableFarms = s.farms.filter((f) => f.viability > 0).length;
    document.getElementById('end-stats')!.innerHTML = `
      <div class="mini-stat"><span>Final Score</span><strong class="mono">${s.score.toLocaleString()}</strong></div>
      <div class="mini-stat"><span>Best Score</span><strong class="mono">${s.bestScore.toLocaleString()}</strong></div>
      <div class="mini-stat"><span>Final Water Table</span><strong class="mono">${s.aquifer.waterTableDepthM.toFixed(1)} m</strong></div>
      <div class="mini-stat"><span>Thriving Farms</span><strong class="mono">${viableFarms} / ${s.farms.length}</strong></div>
      <div class="mini-stat"><span>Verified Calculations</span><strong class="mono">${s.verifiedCalculationsTotal}</strong></div>
      <div class="mini-stat"><span>Quota Trades Settled</span><strong class="mono">${s.tradesCompletedTotal}</strong></div>
    `;
  }
}

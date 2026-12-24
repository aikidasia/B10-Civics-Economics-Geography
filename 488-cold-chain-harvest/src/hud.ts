import { BUILDING_CONFIG, SHOCK_INFO, type SimSnapshot, type ToolType } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onContinue: () => void;
  onSelectTool: (tool: ToolType) => void;
  onToggleSubsidy: () => void;
  onToggleLocalBoost: () => void;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onToggleMute: () => boolean;
}

const TOOL_DEFAULT_INFO: Record<ToolType, string> = {
  dairy: `<strong>Dairy &amp; Fresh Veg ($60):</strong> ${BUILDING_CONFIG.dairy.description}`,
  grain: `<strong>Grain &amp; Livestock ($45):</strong> ${BUILDING_CONFIG.grain.description}`,
  cold_hub: `<strong>Cold-Storage Hub ($90):</strong> ${BUILDING_CONFIG.cold_hub.description}`,
  rail: `<strong>Refrigerated Express Rail ($50):</strong> ${BUILDING_CONFIG.rail.description}`,
  clear: '<strong>Clear Tile:</strong> Demolish any farm, Cold Hub, or Rail for a 50% budget refund.',
};

export class AtlasHud {
  private hudRoot = document.getElementById('hud-root')!;
  private titleModal = document.getElementById('title-modal')!;
  private endModal = document.getElementById('end-modal')!;

  private budgetEl = document.getElementById('hud-budget')!;
  private netEl = document.getElementById('hud-net')!;
  private securityEl = document.getElementById('hud-security')!;
  private securityBarEl = document.getElementById('hud-security-bar')!;
  private cityLvEl = document.getElementById('hud-city-lv')!;
  private demandEl = document.getElementById('hud-demand')!;
  private freshChipEl = document.getElementById('hud-fresh-chip')!;
  private grainChipEl = document.getElementById('hud-grain-chip')!;
  private upkeepEl = document.getElementById('hud-upkeep')!;
  private avgFreshEl = document.getElementById('hud-freshness-avg')!;
  private scoreEl = document.getElementById('hud-score')!;
  private cycleEl = document.getElementById('hud-cycle')!;

  private shockBanner = document.getElementById('shock-banner')!;
  private shockTitle = document.getElementById('shock-title')!;
  private shockDesc = document.getElementById('shock-desc')!;
  private shockTimer = document.getElementById('shock-timer')!;

  private infoStrip = document.getElementById('info-strip')!;
  private btnSpeed = document.getElementById('btn-speed')!;
  private btnPause = document.getElementById('btn-pause')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnHelp = document.getElementById('btn-help')!;
  private btnSubsidy = document.getElementById('btn-subsidy')!;
  private btnLocalBoost = document.getElementById('btn-local-boost')!;
  private subsidyState = document.getElementById('subsidy-state')!;
  private boostState = document.getElementById('boost-state')!;

  private btnStart = document.getElementById('btn-start')!;
  private btnRestart = document.getElementById('btn-restart')!;
  private btnContinue = document.getElementById('btn-continue')!;

  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endScore = document.getElementById('end-score')!;
  private endLevel = document.getElementById('end-level')!;
  private endCycles = document.getElementById('end-cycles')!;
  private endFresh = document.getElementById('end-fresh')!;

  private toolButtons: HTMLButtonElement[];
  private selectedTool: ToolType = 'dairy';
  private hoverOverride: string | null = null;

  constructor(private cb: HudCallbacks) {
    this.toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn[data-tool]'));

    this.btnStart.addEventListener('click', () => this.cb.onStart());
    this.btnRestart.addEventListener('click', () => this.cb.onRestart());
    this.btnContinue.addEventListener('click', () => this.cb.onContinue());

    this.btnSpeed.addEventListener('click', () => this.cb.onToggleSpeed());
    this.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteLabel(muted);
    });
    this.btnHelp.addEventListener('click', () => {
      this.titleModal.classList.remove('hud-hidden');
      this.btnStart.textContent = 'Resume Planning';
    });

    this.btnSubsidy.addEventListener('click', () => this.cb.onToggleSubsidy());
    this.btnLocalBoost.addEventListener('click', () => this.cb.onToggleLocalBoost());

    for (const btn of this.toolButtons) {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolType;
        this.setSelectedTool(tool);
        this.cb.onSelectTool(tool);
      });
    }
  }

  public setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'Audio On';
    this.btnMute.classList.toggle('active', muted);
  }

  public setSelectedTool(tool: ToolType): void {
    this.selectedTool = tool;
    for (const btn of this.toolButtons) {
      btn.classList.toggle('selected', btn.dataset.tool === tool);
    }
    this.renderInfoStrip();
  }

  public setHoverInfo(html: string | null): void {
    this.hoverOverride = html;
    this.renderInfoStrip();
  }

  private renderInfoStrip(): void {
    this.infoStrip.innerHTML = this.hoverOverride ?? TOOL_DEFAULT_INFO[this.selectedTool];
  }

  public update(snap: SimSnapshot): void {
    // Modal visibility
    if (snap.screen === 'title') {
      this.titleModal.classList.remove('hud-hidden');
      this.btnStart.textContent = 'Start Planning';
      this.hudRoot.classList.add('hud-hidden');
      this.endModal.classList.add('hud-hidden');
      return;
    }

    this.titleModal.classList.add('hud-hidden');
    this.hudRoot.classList.remove('hud-hidden');

    if (snap.screen === 'gameover' || snap.screen === 'victory') {
      this.endModal.classList.remove('hud-hidden');
      const isWin = snap.screen === 'victory';
      this.endKicker.textContent = isWin ? 'Regional Mastery Achieved' : 'Regional Supply Report';
      this.endTitle.textContent = isWin ? 'Resilient Metropolis!' : 'Food Security Crisis';
      this.endSubtitle.textContent = isWin
        ? 'Your Von Thünen rings and cold-chain corridors fed a Level 5 Metropolis through regional shocks!'
        : 'Deliveries fell short of urban demand. Balance Inner Ring produce, Outer Ring grain, and Cold Chains.';
      this.endScore.textContent = String(snap.score);
      this.endLevel.textContent = `Lv ${snap.metropolisLevel}`;
      this.endCycles.textContent = String(snap.cycle - 1);
      this.endFresh.textContent = `${snap.avgFreshness}%`;
      this.btnContinue.classList.toggle('hud-hidden', !isWin);
    } else {
      this.endModal.classList.add('hud-hidden');
    }

    // Core Stats
    const totalUpkeep = snap.projectedRent + snap.projectedEnergy + snap.projectedPolicyCost;
    const netCycle = snap.projectedIncome - totalUpkeep;
    this.budgetEl.textContent = `$${snap.budget}`;
    this.netEl.textContent = `(${netCycle >= 0 ? '+' : ''}$${netCycle}/c)`;
    this.netEl.style.color = netCycle >= 0 ? '#3b6b37' : '#b5302a';

    this.securityEl.textContent = `${snap.foodSecurity}%`;
    this.securityBarEl.style.width = `${snap.foodSecurity}%`;
    this.securityBarEl.style.backgroundColor =
      snap.foodSecurity >= 65 ? '#4a7846' : snap.foodSecurity >= 35 ? '#c77d1c' : '#b5302a';

    this.cityLvEl.textContent = `Lv ${snap.metropolisLevel}`;
    this.demandEl.textContent = `${snap.caloriesDelivered}/${snap.caloriesDemand} Cal`;
    this.freshChipEl.textContent = `Fresh ${snap.freshDelivered}`;
    this.grainChipEl.textContent = `Grain ${snap.grainDelivered}`;

    this.upkeepEl.textContent = `$${totalUpkeep}/c`;
    this.avgFreshEl.textContent = `Avg Fresh: ${snap.avgFreshness}%`;

    this.scoreEl.textContent = String(snap.score);
    this.cycleEl.textContent = `Cycle ${snap.cycle}`;

    // Controls state
    this.btnSpeed.textContent = `${snap.speedMultiplier}x`;
    this.btnSpeed.classList.toggle('active', snap.speedMultiplier === 2);
    this.btnPause.textContent = snap.paused ? 'Resume' : 'Pause';
    this.btnPause.classList.toggle('active', snap.paused);

    // Policies
    this.btnSubsidy.classList.toggle('policy-on', snap.cropSubsidy);
    this.subsidyState.textContent = snap.cropSubsidy ? 'ACTIVE · -$20/c' : 'Off · $20/c';
    this.btnLocalBoost.classList.toggle('policy-on', snap.localBoost);
    this.boostState.textContent = snap.localBoost ? 'ACTIVE · -$15/c' : 'Off · $15/c';

    // Shock banner
    if (snap.shock.phase === 'calm' || snap.shock.type === 'none') {
      this.shockBanner.classList.add('hud-hidden');
    } else {
      const info = SHOCK_INFO[snap.shock.type];
      this.shockBanner.classList.remove('hud-hidden');
      this.shockBanner.classList.toggle('warning', snap.shock.phase === 'warning');
      this.shockBanner.classList.toggle('boom', snap.shock.type === 'market_boom' && snap.shock.phase === 'active');
      this.shockTitle.textContent =
        snap.shock.phase === 'warning' ? `Alert: ${info.title}` : info.title;
      this.shockDesc.textContent = snap.shock.phase === 'warning' ? info.warning : info.active;
      this.shockTimer.textContent = `${Math.ceil(snap.shock.timer)}s`;
    }
  }
}

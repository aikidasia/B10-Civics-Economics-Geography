import { EconomySnapshot, IslandEvent, TechUpgrade } from './types';

export interface UICallbacks {
  onStart: () => void;
  onRestart: () => void;
  onSliderInput: (u: number) => void;
  onSnapToCurve: () => void;
  onBuyTech: (id: TechUpgrade['id']) => void;
  onEventChoice: (effectId: string) => void;
  onToggleMute: () => void;
}

export class GameUI {
  private callbacks: UICallbacks;

  private titleOverlay: HTMLElement;
  private hudLayer: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnSnap: HTMLButtonElement;
  private slider: HTMLInputElement;

  private hudTier: HTMLElement;
  private hudScore: HTMLElement;
  private hudRp: HTMLElement;
  private hudCycleLabel: HTMLElement;
  private hudCycleFill: HTMLElement;

  private demandTitle: HTMLElement;
  private demandStatus: HTMLElement;
  private demandDesc: HTMLElement;

  private statusBadge: HTMLElement;
  private diagStrip: HTMLElement;
  private diagText: HTMLElement;
  private valFood: HTMLElement;
  private valBoats: HTMLElement;
  private valMoc: HTMLElement;
  private valUtil: HTMLElement;

  private techGrid: HTMLElement;
  private techButtons = new Map<TechUpgrade['id'], HTMLButtonElement>();

  private eventModal: HTMLElement;
  private eventTag: HTMLElement;
  private eventTitle: HTMLElement;
  private eventDesc: HTMLElement;
  private eventChoices: HTMLElement;
  private renderedEventId: string | null = null;

  private victoryModal: HTMLElement;
  private victoryDesc: HTMLElement;
  private btnContinue: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.titleOverlay = this.el('title-overlay');
    this.hudLayer = this.el('hud-layer');
    this.btnStart = this.el('btn-start') as HTMLButtonElement;
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.btnSnap = this.el('btn-snap') as HTMLButtonElement;
    this.slider = this.el('alloc-slider') as HTMLInputElement;

    this.hudTier = this.el('hud-tier');
    this.hudScore = this.el('hud-score');
    this.hudRp = this.el('hud-rp');
    this.hudCycleLabel = this.el('hud-cycle-label');
    this.hudCycleFill = this.el('hud-cycle-fill');

    this.demandTitle = this.el('demand-title');
    this.demandStatus = this.el('demand-status');
    this.demandDesc = this.el('demand-desc');

    this.statusBadge = this.el('status-badge');
    this.diagStrip = this.el('diag-strip');
    this.diagText = this.el('diag-text');
    this.valFood = this.el('val-food');
    this.valBoats = this.el('val-boats');
    this.valMoc = this.el('val-moc');
    this.valUtil = this.el('val-util');

    this.techGrid = this.el('tech-grid');

    this.eventModal = this.el('event-modal');
    this.eventTag = this.el('event-tag');
    this.eventTitle = this.el('event-title');
    this.eventDesc = this.el('event-desc');
    this.eventChoices = this.el('event-choices');

    this.victoryModal = this.el('victory-modal');
    this.victoryDesc = this.el('victory-desc');
    this.btnContinue = this.el('btn-continue') as HTMLButtonElement;
    this.btnRestart = this.el('btn-restart') as HTMLButtonElement;

    this.bindEvents();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());

    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());

    this.btnSnap.addEventListener('click', () => this.callbacks.onSnapToCurve());

    this.slider.addEventListener('input', () => {
      const u = parseFloat(this.slider.value) / 100;
      this.callbacks.onSliderInput(u);
    });

    this.btnContinue.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
    });

    this.btnRestart.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      this.callbacks.onRestart();
    });
  }

  public setMutedIcon(muted: boolean): void {
    this.btnMute.innerHTML = muted
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffd866" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }

  public showVictory(state: EconomySnapshot): void {
    this.victoryDesc.textContent = `You unlocked every Tech Shift, expanded your island PPF to ${Math.round(state.maxFood)}t Food & ${Math.round(state.maxBoats)} Boats, and reached ${state.score} Prosperity Score!`;
    this.victoryModal.classList.remove('hidden');
  }

  private ensureTechButtons(techs: TechUpgrade[]): void {
    if (this.techButtons.size > 0) return;
    this.techGrid.innerHTML = '';
    for (const t of techs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tech-btn';
      btn.innerHTML = `
        <div class="tech-top">
          <span class="tech-name">${t.name}</span>
          <span class="tech-cost">${t.cost} RP</span>
        </div>
        <div class="tech-effect">${t.effectText}</div>
      `;
      btn.addEventListener('click', () => this.callbacks.onBuyTech(t.id));
      this.techGrid.appendChild(btn);
      this.techButtons.set(t.id, btn);
    }
  }

  private renderEventModal(ev: IslandEvent | null): void {
    if (!ev) {
      this.eventModal.classList.add('hidden');
      this.renderedEventId = null;
      return;
    }
    if (this.renderedEventId === ev.id) return;
    this.renderedEventId = ev.id;

    this.eventTag.textContent = ev.tag;
    this.eventTitle.textContent = ev.title;
    this.eventDesc.textContent = ev.description;
    this.eventChoices.innerHTML = '';

    for (const c of ev.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<strong>${c.label}</strong><span>${c.detail}</span>`;
      btn.addEventListener('click', () => this.callbacks.onEventChoice(c.effectId));
      this.eventChoices.appendChild(btn);
    }

    this.eventModal.classList.remove('hidden');
  }

  public render(state: EconomySnapshot): void {
    const isTitle = state.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudLayer.classList.toggle('hidden', isTitle);

    this.hudTier.textContent = state.tierName;
    this.hudScore.textContent = state.score.toLocaleString();
    this.hudRp.textContent = `${state.researchPoints} RP`;
    this.hudCycleLabel.textContent = `Cycle ${state.cycle}`;
    this.hudCycleFill.style.width = `${Math.round(state.cycleProgress * 100)}%`;

    // Demand goal strip
    this.demandTitle.textContent = state.demand.title;
    this.demandDesc.textContent = state.demand.description;
    this.demandStatus.textContent = state.demandMet ? 'MET +30%' : 'TARGET';
    this.demandStatus.classList.toggle('met', state.demandMet);

    // Classification badge & diagnostic strip
    const cls = state.classification;
    this.statusBadge.className = `status-badge ${cls}`;
    this.statusBadge.textContent =
      cls === 'efficient'
        ? 'EFFICIENT'
        : cls === 'inefficient'
          ? 'INEFFICIENT'
          : 'UNATTAINABLE';

    this.diagStrip.className = `diag-strip ${cls}`;
    this.diagText.textContent = state.diagnosticMessage;
    this.btnSnap.classList.toggle('visible', cls === 'inefficient');

    // Readouts
    this.valFood.textContent = `${state.food.toFixed(1)} t`;
    this.valBoats.textContent = state.boats.toFixed(1);
    const mocVal = state.marginalCostFoodPerBoat;
    this.valMoc.textContent =
      mocVal > 25 ? '1 Boat > 25 t' : `1 Boat = ${mocVal.toFixed(1)} t`;

    const utilPct = Math.round(state.utilization * 100);
    this.valUtil.textContent =
      utilPct >= 98 ? '100% Labor Active' : `${utilPct}% Active (Idle!)`;

    // Sync slider without breaking user drag
    const targetSliderVal = Math.round(state.allocation * 1000) / 10;
    if (Math.abs(parseFloat(this.slider.value) - targetSliderVal) > 0.6) {
      this.slider.value = String(targetSliderVal);
    }

    // Tech upgrade buttons
    this.ensureTechButtons(state.techs);
    for (const t of state.techs) {
      const btn = this.techButtons.get(t.id);
      if (!btn) continue;
      const costEl = btn.querySelector('.tech-cost');
      const affordable = !t.owned && state.researchPoints >= t.cost;
      btn.classList.toggle('owned', t.owned);
      btn.classList.toggle('affordable', affordable);
      btn.disabled = t.owned || !affordable;
      if (costEl) {
        costEl.textContent = t.owned ? 'OWNED ✓' : `${t.cost} RP`;
      }
    }

    // Event modal
    this.renderEventModal(state.activeEvent);
  }
}

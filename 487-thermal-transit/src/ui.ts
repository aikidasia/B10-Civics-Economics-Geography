import {
  GOAL_EMISSIONS,
  GOAL_TEMP,
  GOAL_WALKABILITY,
  HEAT_SPIKE_INTERVAL,
  TILE_LABELS,
  TOOLS,
  TOOL_MAP,
} from './constants';
import { CitySimulation } from './simulation';
import { Tile, ToolId } from './types';

export interface UICallbacks {
  onStart: () => void;
  onSelectTool: (tool: ToolId) => void;
  onToggleThermal: () => void;
  onCycleSpeed: () => void;
  onToggleMute: () => void;
  onReset: () => void;
  onSubsidy: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenter: () => void;
  onContinueEndless: () => void;
}

const TOOL_SVGS: Record<ToolId, string> = {
  rail: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M4 19L20 5M7 10l4 4M13 6l4 4M4 14l5 5"/></svg>`,
  station: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#2dd4bf" stroke-width="2"><rect x="4" y="5" width="16" height="12" rx="3"/><path d="M8 17l-2 3M16 17l2 3M9 11h6"/></svg>`,
  mixed_use: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2"><path d="M4 20V8l8-4 8 4v12H4z"/><path d="M9 20v-5h6v5M9 10h2M13 10h2"/></svg>`,
  park: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><circle cx="12" cy="9" r="5"/><path d="M12 14v6M8 20h8"/></svg>`,
  cool_roof: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" stroke-width="2"><path d="M3 13l9-6 9 6-9 6-9-6z"/><path d="M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5"/></svg>`,
  demolish: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2"><path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/></svg>`,
  repair: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.2 2.2-2-2 2.2-2.2z"/></svg>`,
};

export class UIController {
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudLayer = document.getElementById('hud-layer')!;
  private sideFloat = document.getElementById('side-float')!;
  private victoryModal = document.getElementById('victory-modal')!;

  private valBudget = document.getElementById('val-budget')!;
  private valTemp = document.getElementById('val-temp')!;
  private valWalk = document.getElementById('val-walk')!;
  private valEmit = document.getElementById('val-emissions')!;
  private valCommute = document.getElementById('val-commute')!;

  private goalWalk = document.getElementById('goal-walk')!;
  private goalTemp = document.getElementById('goal-temp')!;
  private goalEmit = document.getElementById('goal-emit')!;
  private heatwaveLabel = document.getElementById('heatwave-label')!;
  private heatwaveFill = document.getElementById('heatwave-fill')!;

  private btnThermal = document.getElementById('btn-thermal')!;
  private btnSpeed = document.getElementById('btn-speed')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnSubsidy = document.getElementById('btn-subsidy')!;
  private thermalLegend = document.getElementById('thermal-legend')!;
  private inspectorBar = document.getElementById('inspector-bar')!;
  private eventBanner = document.getElementById('event-banner')!;
  private toolDock = document.getElementById('tool-dock')!;

  private toolButtons = new Map<ToolId, HTMLButtonElement>();
  private bannerTimeout: number | null = null;

  constructor(private cb: UICallbacks) {
    this.buildToolDock();
    this.bindControls();
  }

  private buildToolDock(): void {
    this.toolDock.innerHTML = '';
    for (const tool of TOOLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.dataset.tool = tool.id;
      btn.title = `${tool.name} ($${tool.cost}) [${tool.hotkey}]: ${tool.description}`;
      btn.innerHTML = `
        <span class="tool-key">${tool.hotkey}</span>
        ${TOOL_SVGS[tool.id]}
        <span class="tool-name">${tool.shortName}</span>
        <span class="tool-cost">$${tool.cost}</span>
      `;
      btn.addEventListener('click', () => this.cb.onSelectTool(tool.id));
      this.toolDock.appendChild(btn);
      this.toolButtons.set(tool.id, btn);
    }
  }

  private bindControls(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => this.cb.onStart());
    this.btnThermal.addEventListener('click', () => this.cb.onToggleThermal());
    this.btnSpeed.addEventListener('click', () => this.cb.onCycleSpeed());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    document.getElementById('btn-reset')!.addEventListener('click', () => this.cb.onReset());
    this.btnSubsidy.addEventListener('click', () => this.cb.onSubsidy());
    document.getElementById('btn-zoom-in')!.addEventListener('click', () => this.cb.onZoomIn());
    document.getElementById('btn-zoom-out')!.addEventListener('click', () => this.cb.onZoomOut());
    document.getElementById('btn-center')!.addEventListener('click', () => this.cb.onCenter());
    document.getElementById('btn-continue')!.addEventListener('click', () => {
      this.victoryModal.classList.remove('visible');
      this.cb.onContinueEndless();
    });
    document.getElementById('btn-new-city')!.addEventListener('click', () => {
      this.victoryModal.classList.remove('visible');
      this.cb.onReset();
    });
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hud-hidden');
    this.sideFloat.classList.remove('hud-hidden');
  }

  public showVictory(sim: CitySimulation): void {
    document.getElementById('v-temp')!.textContent = `${sim.metrics.avgTemp.toFixed(1)}°C`;
    document.getElementById('v-walk')!.textContent = `${sim.metrics.walkability}/100`;
    document.getElementById('v-emit')!.textContent = `${sim.metrics.emissions}%`;
    document.getElementById('v-trams')!.textContent = `${sim.metrics.activeTrams}`;
    this.victoryModal.classList.add('visible');
  }

  public setSelectedTool(toolId: ToolId): void {
    for (const [id, btn] of this.toolButtons) {
      btn.classList.toggle('selected', id === toolId);
    }
    const cfg = TOOL_MAP[toolId];
    this.inspectorBar.innerHTML = `<strong>${cfg.name} ($${cfg.cost})</strong> · ${cfg.description}`;
  }

  public setThermalActive(active: boolean): void {
    this.btnThermal.classList.toggle('active', active);
    this.thermalLegend.classList.toggle('visible', active);
    this.btnThermal.textContent = active ? '🌡 IR Active [T]' : '🌡 Thermal IR [T]';
  }

  public setSpeed(speed: number): void {
    if (speed === 0) {
      this.btnSpeed.textContent = '⏸ Paused';
      this.btnSpeed.classList.remove('active');
    } else if (speed === 1) {
      this.btnSpeed.textContent = '▶ 1×';
      this.btnSpeed.classList.add('active');
    } else {
      this.btnSpeed.textContent = '⏩ 2×';
      this.btnSpeed.classList.add('active');
    }
  }

  public setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public showBanner(message: string, tone: 'info' | 'hot' | 'boom' = 'info'): void {
    this.eventBanner.textContent = message;
    this.eventBanner.className = `show ${tone === 'info' ? '' : tone}`;
    if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);
    this.bannerTimeout = window.setTimeout(() => {
      this.eventBanner.classList.remove('show');
    }, 4400);
  }

  public updateHoveredTile(tile: Tile | null, toolId: ToolId): void {
    if (!tile) {
      const cfg = TOOL_MAP[toolId];
      this.inspectorBar.innerHTML = `<strong>${cfg.name} ($${cfg.cost})</strong> · ${cfg.description}`;
      return;
    }
    const statusParts: string[] = [];
    if (tile.coolRoof) statusParts.push('Cool Roof');
    if (tile.connected) statusParts.push('Connected Hub');
    if (tile.brownout) statusParts.push('⚡ BROWNOUT');
    if (tile.scorched) statusParts.push('🔥 SCORCHED RAIL');
    const statusStr = statusParts.length > 0 ? ` · ${statusParts.join(', ')}` : '';
    const tempF = (tile.temp * 9) / 5 + 32;
    this.inspectorBar.innerHTML = `<strong>${TILE_LABELS[tile.type]}</strong> · Surface: <strong>${tile.temp.toFixed(1)}°C</strong> (${tempF.toFixed(0)}°F)${statusStr}`;
  }

  public updateMetrics(sim: CitySimulation): void {
    const m = sim.metrics;
    this.valBudget.textContent = `$${m.budget.toLocaleString()}`;
    this.valTemp.textContent = `${m.avgTemp.toFixed(1)}°C`;
    this.valTemp.className =
      'metric-val ' + (m.avgTemp <= GOAL_TEMP ? 'good' : m.avgTemp <= 35.5 ? 'warn' : 'hot');

    this.valWalk.textContent = `${m.walkability}/100`;
    this.valWalk.className =
      'metric-val ' + (m.walkability >= GOAL_WALKABILITY ? 'good' : m.walkability >= 50 ? 'warn' : 'hot');

    this.valEmit.textContent = `${m.emissions}%`;
    this.valEmit.className =
      'metric-val ' + (m.emissions <= GOAL_EMISSIONS ? 'good' : m.emissions <= 58 ? 'warn' : 'hot');

    this.valCommute.textContent = `${m.commuteMin}m`;
    this.valCommute.className =
      'metric-val ' + (m.commuteMin <= 22 ? 'good' : m.commuteMin <= 34 ? 'warn' : 'hot');

    // Goals
    const walkDone = m.walkability >= GOAL_WALKABILITY;
    const tempDone = m.avgTemp <= GOAL_TEMP;
    const emitDone = m.emissions <= GOAL_EMISSIONS;
    this.goalWalk.textContent = `${walkDone ? '✓' : '○'} Walk ≥ ${GOAL_WALKABILITY}`;
    this.goalWalk.classList.toggle('done', walkDone);
    this.goalTemp.textContent = `${tempDone ? '✓' : '○'} Temp ≤ ${GOAL_TEMP}°C`;
    this.goalTemp.classList.toggle('done', tempDone);
    this.goalEmit.textContent = `${emitDone ? '✓' : '○'} Emit ≤ ${GOAL_EMISSIONS}%`;
    this.goalEmit.classList.toggle('done', emitDone);

    // Heatwave progress bar
    if (sim.heatSpikeActive) {
      this.heatwaveLabel.textContent = `🔥 HEATWAVE (${Math.ceil(sim.heatSpikeRemaining)}s)`;
      this.heatwaveFill.style.width = '100%';
    } else {
      const pct = Math.min(100, Math.round((sim.heatSpikeTimer / HEAT_SPIKE_INTERVAL) * 100));
      this.heatwaveLabel.textContent = 'Next Heatwave';
      this.heatwaveFill.style.width = `${pct}%`;
    }

    // Emergency Subsidy visibility
    this.btnSubsidy.classList.toggle('visible', sim.canUseSubsidy());

    // Pulse repair tool when brownouts or scorched tracks exist
    const repairBtn = this.toolButtons.get('repair');
    if (repairBtn) {
      repairBtn.classList.toggle('alert-pulse', m.brownoutCount + m.scorchedCount > 0);
    }
  }
}

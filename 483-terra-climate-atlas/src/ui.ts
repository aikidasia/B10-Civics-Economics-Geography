import { AtlasAudio } from './audio';
import { ADAPTATION_LIST, ADAPTATIONS, BIOMES, LAND_BIOME_ORDER, PRESET_LIST } from './data';
import { AtlasScene } from './scenes/AtlasScene';
import { ClimateSimulation } from './simulation';
import { ClimateToolId, PresetId, TileData, ToolId } from './types';

interface ClimateToolMeta {
  id: ClimateToolId;
  label: string;
  dotColor: string;
  keyHint: string;
}

const CLIMATE_TOOLS: ClimateToolMeta[] = [
  { id: 'inspect', label: 'Inspect', dotColor: '#f5c969', keyHint: '1' },
  { id: 'land', label: 'Sculpt Land', dotColor: '#4ade80', keyHint: '2' },
  { id: 'ocean', label: 'Carve Ocean', dotColor: '#1d4ed8', keyHint: '3' },
  { id: 'mountain', label: 'Mountain', dotColor: '#cbd5e1', keyHint: '4' },
  { id: 'warm_current', label: 'Warm Current', dotColor: '#ff7b54', keyHint: '5' },
  { id: 'cold_current', label: 'Cold Current', dotColor: '#38bdf8', keyHint: '6' },
  { id: 'wind_flip', label: 'Flip Wind', dotColor: '#bae6fd', keyHint: '7' },
];

export class AtlasUI {
  private sim: ClimateSimulation;
  private scene: AtlasScene;
  private audio: AtlasAudio;
  private onStartCallback: () => void;

  private titleOverlay: HTMLElement;
  private topBar: HTMLElement;
  private midLayer: HTMLElement;
  private bottomDock: HTMLElement;

  private scoreEl: HTMLElement;
  private biomesEl: HTMLElement;
  private goalSummaryEl: HTMLElement;
  private volcanoPill: HTMLElement;
  private volcanoTimerEl: HTMLElement;

  private playPauseBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private solarSlider: HTMLInputElement;
  private solarValEl: HTMLElement;

  private toastEl: HTMLElement;
  private toastTimer: number | null = null;

  private inspectorCard: HTMLElement;
  private inspSwatch: HTMLElement;
  private inspName: HTMLElement;
  private inspCode: HTMLElement;
  private inspTemp: HTMLElement;
  private inspRain: HTMLElement;
  private inspLat: HTMLElement;
  private inspElev: HTMLElement;
  private inspTags: HTMLElement;

  private legendDrawer: HTMLElement;
  private goalsDrawer: HTMLElement;
  private presetsDrawer: HTMLElement;
  private goalsListEl: HTMLElement;

  private climateStrip: HTMLElement;
  private adaptStrip: HTMLElement;
  private toolButtons: Map<ToolId, HTMLButtonElement> = new Map();

  constructor(
    sim: ClimateSimulation,
    scene: AtlasScene,
    audio: AtlasAudio,
    onStartCallback: () => void,
  ) {
    this.sim = sim;
    this.scene = scene;
    this.audio = audio;
    this.onStartCallback = onStartCallback;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.topBar = document.getElementById('top-bar')!;
    this.midLayer = document.getElementById('mid-layer')!;
    this.bottomDock = document.getElementById('bottom-dock')!;

    this.scoreEl = document.getElementById('hud-score')!;
    this.biomesEl = document.getElementById('hud-biomes')!;
    this.goalSummaryEl = document.getElementById('hud-goal-summary')!;
    this.volcanoPill = document.getElementById('hud-volcano-pill')!;
    this.volcanoTimerEl = document.getElementById('hud-volcano-timer')!;

    this.playPauseBtn = document.getElementById('btn-playpause') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.solarSlider = document.getElementById('solar-slider') as HTMLInputElement;
    this.solarValEl = document.getElementById('solar-val')!;
    this.toastEl = document.getElementById('toast-banner')!;

    this.inspectorCard = document.getElementById('inspector-card')!;
    this.inspSwatch = document.getElementById('insp-swatch')!;
    this.inspName = document.getElementById('insp-name')!;
    this.inspCode = document.getElementById('insp-code')!;
    this.inspTemp = document.getElementById('insp-temp')!;
    this.inspRain = document.getElementById('insp-rain')!;
    this.inspLat = document.getElementById('insp-lat')!;
    this.inspElev = document.getElementById('insp-elev')!;
    this.inspTags = document.getElementById('insp-tags')!;

    this.legendDrawer = document.getElementById('legend-drawer')!;
    this.goalsDrawer = document.getElementById('goals-drawer')!;
    this.presetsDrawer = document.getElementById('presets-drawer')!;
    this.goalsListEl = document.getElementById('goals-list')!;

    this.climateStrip = document.getElementById('tools-climate')!;
    this.adaptStrip = document.getElementById('tools-adapt')!;

    this.buildToolbars();
    this.buildLegend();
    this.buildPresets();
    this.bindEvents();
    this.selectTool('land');
    this.refreshHUD();
  }

  private buildToolbars(): void {
    this.climateStrip.innerHTML = '';
    for (const tool of CLIMATE_TOOLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.dataset.tool = tool.id;
      btn.innerHTML = `<span class="tool-dot" style="background:${tool.dotColor};box-shadow:0 0 6px ${tool.dotColor};"></span><span>${tool.label}</span>`;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('click', { volume: 0.4 });
        this.selectTool(tool.id);
      });
      this.climateStrip.appendChild(btn);
      this.toolButtons.set(tool.id, btn);
    }

    this.adaptStrip.innerHTML = '';
    for (const item of ADAPTATION_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.dataset.tool = item.id;
      btn.innerHTML = `<img src="${item.spritePath}" alt="" /><span>${item.shortName}</span>`;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('click', { volume: 0.4 });
        this.selectTool(item.id);
      });
      this.adaptStrip.appendChild(btn);
      this.toolButtons.set(item.id, btn);
    }
  }

  private buildLegend(): void {
    const list = document.getElementById('legend-list')!;
    list.innerHTML = '';
    for (const id of LAND_BIOME_ORDER) {
      const b = BIOMES[id];
      const row = document.createElement('div');
      row.className = 'legend-row';
      row.innerHTML = `
        <span class="biome-swatch" style="background:${b.colorHex};margin-top:3px;"></span>
        <div>
          <div class="legend-name">${b.name} <span class="koppen-code">${b.code}</span></div>
          <div class="legend-desc">${b.tempHint} • ${b.rainHint} — ${b.description}</div>
        </div>
      `;
      list.appendChild(row);
    }
  }

  private buildPresets(): void {
    const list = document.getElementById('presets-list')!;
    list.innerHTML = '';
    for (const preset of PRESET_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-item';
      btn.innerHTML = `
        <div class="preset-item-title">${preset.name}</div>
        <div class="preset-item-desc">${preset.description}</div>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.play('click', { volume: 0.45 });
        this.applyPreset(preset.id);
        this.closeDrawers();
      });
      list.appendChild(btn);
    }
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('start-btn')!;
    startBtn.addEventListener('click', () => this.dismissTitle());

    document.getElementById('goal-btn')!.addEventListener('click', () => {
      this.audio.play('click', { volume: 0.35 });
      this.toggleDrawer(this.goalsDrawer);
    });

    document.getElementById('btn-legend')!.addEventListener('click', () => {
      this.audio.play('click', { volume: 0.35 });
      this.toggleDrawer(this.legendDrawer);
    });

    document.getElementById('btn-presets')!.addEventListener('click', () => {
      this.audio.play('click', { volume: 0.35 });
      this.toggleDrawer(this.presetsDrawer);
    });

    this.playPauseBtn.addEventListener('click', () => {
      this.audio.play('click', { volume: 0.4 });
      this.sim.paused = !this.sim.paused;
      this.refreshHUD();
    });

    document.getElementById('btn-volcano')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.triggerVolcano();
      this.scene.markDirty();
      this.refreshHUD();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'Muted' : 'Audio On';
    });

    // Dock tab switching
    document.querySelectorAll<HTMLButtonElement>('.dock-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        this.audio.play('click', { volume: 0.35 });
        const mode = tab.dataset.tab;
        document.querySelectorAll('.dock-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        if (mode === 'adapt') {
          this.climateStrip.classList.add('hud-hidden');
          this.adaptStrip.classList.remove('hud-hidden');
          if (!this.scene.activeTool.startsWith('house_') && !this.scene.activeTool.startsWith('crop_')) {
            this.selectTool('house_stilt');
          }
        } else {
          this.adaptStrip.classList.add('hud-hidden');
          this.climateStrip.classList.remove('hud-hidden');
          if (this.scene.activeTool.startsWith('house_') || this.scene.activeTool.startsWith('crop_')) {
            this.selectTool('land');
          }
        }
      });
    });

    // Axial tilt slider
    this.solarSlider.addEventListener('input', () => {
      const deg = Number(this.solarSlider.value);
      this.solarValEl.textContent = `${deg > 0 ? '+' : ''}${deg}°`;
      this.sim.setAxialTilt(deg);
      this.scene.markDirty();
      this.refreshHUD();
    });

    // Close drawer buttons
    document.querySelectorAll<HTMLButtonElement>('.drawer-close').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click', { volume: 0.3 });
        this.closeDrawers();
      });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      if (this.scene.isTitleScreen) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          this.dismissTitle();
        }
        return;
      }
      if (ev.key === ' ') {
        ev.preventDefault();
        this.sim.paused = !this.sim.paused;
        this.refreshHUD();
      } else if (ev.key === 'v' || ev.key === 'V') {
        this.sim.triggerVolcano();
        this.scene.markDirty();
        this.refreshHUD();
      } else if (ev.key === 'l' || ev.key === 'L') {
        this.toggleDrawer(this.legendDrawer);
      } else if (ev.key === 'm' || ev.key === 'M') {
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? 'Muted' : 'Audio On';
      } else if (ev.key >= '1' && ev.key <= '7') {
        const idx = Number(ev.key) - 1;
        const tool = CLIMATE_TOOLS[idx];
        if (tool) this.selectTool(tool.id);
      } else if (ev.key === 'Escape') {
        this.closeDrawers();
      }
    });
  }

  public dismissTitle(): void {
    if (!this.scene.isTitleScreen) return;
    this.scene.isTitleScreen = false;
    this.titleOverlay.classList.add('hud-hidden');
    this.topBar.classList.remove('hud-hidden');
    this.midLayer.classList.remove('hud-hidden');
    this.bottomDock.classList.remove('hud-hidden');
    this.audio.unlockAndStartBgm();
    this.audio.play('chime', { volume: 0.5 });
    this.onStartCallback();
    this.showToast(
      'Sculpt mountains, ocean currents, or flip winds—then switch to Housing & Crops to adapt settlements!',
      'info',
    );
    this.refreshHUD();
  }

  public selectTool(tool: ToolId): void {
    this.scene.activeTool = tool;
    for (const [id, btn] of this.toolButtons.entries()) {
      btn.classList.toggle('active', id === tool);
    }
  }

  public applyPreset(preset: PresetId): void {
    this.sim.applyPreset(preset, true);
    this.scene.markDirty();
    this.refreshHUD();
  }

  private closeDrawers(): void {
    this.legendDrawer.classList.add('hud-hidden');
    this.goalsDrawer.classList.add('hud-hidden');
    this.presetsDrawer.classList.add('hud-hidden');
  }

  private toggleDrawer(target: HTMLElement): void {
    const wasHidden = target.classList.contains('hud-hidden');
    this.closeDrawers();
    if (wasHidden) {
      target.classList.remove('hud-hidden');
    }
  }

  public showToast(message: string, kind: 'info' | 'success' | 'warn' | 'volcano' = 'info'): void {
    this.toastEl.textContent = message;
    this.toastEl.className = `visible ${kind}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 4200);
  }

  public updateInspector(tile: TileData | null): void {
    if (!tile) {
      this.inspectorCard.classList.add('empty');
      return;
    }
    this.inspectorCard.classList.remove('empty');
    const bDef = BIOMES[tile.biome];
    this.inspSwatch.style.background = bDef.colorHex;
    this.inspName.textContent = bDef.name;
    this.inspCode.textContent = bDef.code;
    this.inspTemp.textContent = `${Math.round(tile.tempC)}°C`;
    this.inspRain.textContent = `${tile.rainMm} mm`;

    const latLabel =
      tile.latDeg === 0
        ? '0° Eq'
        : tile.latDeg > 0
          ? `${tile.latDeg}°N`
          : `${Math.abs(tile.latDeg)}°S`;
    this.inspLat.textContent = latLabel;

    const elevMeters = !tile.isLand ? 0 : tile.elevation === 1 ? 350 : tile.elevation === 2 ? 2200 : 4100;
    this.inspElev.textContent = `${elevMeters} m`;

    const tags: Array<{ text: string; cls: string }> = [];
    if (tile.isWindward) tags.push({ text: 'Orographic Rain', cls: '' });
    if (tile.isRainShadow) tags.push({ text: 'Rain Shadow', cls: 'dry' });
    if (tile.warmCurrentNear || tile.current === 'warm') tags.push({ text: 'Warm Current', cls: 'warm' });
    if (tile.coldCurrentNear || tile.current === 'cold') tags.push({ text: 'Cold Current', cls: '' });
    if (tile.volcanicCooling > 0.5) tags.push({ text: `Ash -${Math.round(tile.volcanicCooling)}°C`, cls: 'warm' });
    if (tile.isVolcano) tags.push({ text: 'Volcano Peak', cls: 'warm' });

    if (tile.adaptation) {
      const aDef = ADAPTATIONS[tile.adaptation];
      const statusText =
        tile.adaptationStatus === 'thriving'
          ? `${aDef.shortName}: Thriving`
          : tile.adaptationStatus === 'compatible'
            ? `${aDef.shortName}: Mild Fit`
            : `${aDef.shortName}: Stressed`;
      tags.push({
        text: statusText,
        cls: tile.adaptationStatus === 'thriving' ? 'good' : 'dry',
      });
    }

    this.inspTags.innerHTML = tags
      .map((tg) => `<span class="insp-tag ${tg.cls}">${tg.text}</span>`)
      .join('');
  }

  public refreshHUD(): void {
    this.scoreEl.textContent = String(this.sim.stats.score);
    this.biomesEl.textContent = `${this.sim.stats.activeBiomes.length}/8`;
    this.playPauseBtn.textContent = this.sim.paused ? 'Resume' : 'Pause';
    this.playPauseBtn.classList.toggle('active', this.sim.paused);

    if (this.sim.volcano.active) {
      this.volcanoPill.classList.remove('hud-hidden');
      this.volcanoTimerEl.textContent = `${Math.ceil(this.sim.volcano.remainingSec)}s`;
    } else {
      this.volcanoPill.classList.add('hud-hidden');
    }

    const doneCount = this.sim.goals.filter((g) => g.completed).length;
    const nextGoal = this.sim.getNextGoal();
    this.goalSummaryEl.textContent = nextGoal
      ? `Goal ${doneCount + 1}/${this.sim.goals.length}: ${nextGoal.title}`
      : `All ${this.sim.goals.length} Atlas Goals Mastered!`;

    this.goalsListEl.innerHTML = this.sim.goals
      .map(
        (g) => `
        <div class="goal-item ${g.completed ? 'done' : ''}">
          <div class="goal-check">${g.completed ? '✓' : ''}</div>
          <div>
            <div style="font-weight:700;color:${g.completed ? '#bbf7d0' : '#fff'};">${g.title}</div>
            <div style="font-size:11.5px;color:#9db8d4;margin-top:2px;">${g.hint}</div>
          </div>
        </div>
      `,
      )
      .join('');
  }
}

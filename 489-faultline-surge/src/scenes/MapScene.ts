import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { SCENARIOS, cloneScenarioSectors } from '../data/scenarios';
import {
  canFundMitigation,
  computeBudgetSpent,
  evaluateDisaster,
  isHighRiskSector,
  isSectorProtected,
  isSectorWellMitigated,
  MITIGATION_SPECS,
} from '../simulation/riskModel';
import type {
  GameScreen,
  GameStateSnapshot,
  LayerState,
  MitigationType,
  ResilienceGrade,
  ScenarioConfig,
  SectorData,
  SimulationOutcome,
} from '../types';
import type { AudioController } from '../audio';

interface MapRect {
  x: number;
  y: number;
  width: number;
  height: number;
  cellW: number;
  cellH: number;
}

interface SectorSprites {
  city?: Phaser.GameObjects.Image;
  retrofit?: Phaser.GameObjects.Image;
  mangrove?: Phaser.GameObjects.Image;
  siren?: Phaser.GameObjects.Image;
  popLabel?: Phaser.GameObjects.Text;
}

export class MapScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private audio!: AudioController;

  private screen: GameScreen = 'title';
  private scenarioIndex = 0;
  private scenario: ScenarioConfig = SCENARIOS[0];
  private sectors: SectorData[] = [];
  private layers: LayerState = {
    faults: true,
    surge: true,
    population: true,
  };

  private selectedCol = -1;
  private selectedRow = -1;
  private hoverCol = -1;
  private hoverRow = -1;

  private elapsed = 0;
  private simTimer = 0;
  private simPhase: 'idle' | 'quake' | 'surge' | 'complete' = 'idle';
  private lastOutcome: SimulationOutcome | null = null;
  private lastGrade: ResilienceGrade | null = null;
  private score = 0;
  private paused = false;

  private mapRect: MapRect = { x: 0, y: 0, width: 720, height: 480, cellW: 60, cellH: 60 };

  // Display objects recreated on create()
  private bgImage!: Phaser.GameObjects.Image;
  private frameGfx!: Phaser.GameObjects.Graphics;
  private heatGfx!: Phaser.GameObjects.Graphics;
  private vectorGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private coordLabels: Phaser.GameObjects.Text[] = [];
  private sectorSprites: Map<string, SectorSprites> = new Map();
  private spriteLayer!: Phaser.GameObjects.Container;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  // Gamepad repeat throttle
  private padCooldown = 0;

  constructor() {
    super('MapScene');
  }

  init(data?: { bus?: EventEmitter; audio?: AudioController }): void {
    if (data?.bus) this.bus = data.bus;
    if (data?.audio) this.audio = data.audio;
    this.screen = 'title';
    this.scenarioIndex = 0;
    this.scenario = SCENARIOS[0];
    this.sectors = cloneScenarioSectors(this.scenario);
    this.layers = { faults: true, surge: true, population: true };
    this.selectedCol = -1;
    this.selectedRow = -1;
    this.hoverCol = -1;
    this.hoverRow = -1;
    this.elapsed = 0;
    this.simTimer = 0;
    this.simPhase = 'idle';
    this.lastOutcome = null;
    this.lastGrade = null;
    this.score = 0;
    this.paused = false;
    this.coordLabels = [];
    this.sectorSprites = new Map();
  }

  preload(): void {
    if (!this.textures.exists('gis_region_map')) {
      this.load.image('gis_region_map', 'assets/backgrounds/gis_region_map.png');
    }
    if (!this.textures.exists('city_hub')) {
      this.load.image('city_hub', 'assets/sprites/city_hub.png');
    }
    if (!this.textures.exists('mitigation_retrofit')) {
      this.load.image('mitigation_retrofit', 'assets/sprites/mitigation_retrofit.png');
    }
    if (!this.textures.exists('mitigation_mangrove')) {
      this.load.image('mitigation_mangrove', 'assets/sprites/mitigation_mangrove.png');
    }
    if (!this.textures.exists('mitigation_siren')) {
      this.load.image('mitigation_siren', 'assets/sprites/mitigation_siren.png');
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x070d14);

    this.bgImage = this.add.image(0, 0, 'gis_region_map').setOrigin(0, 0).setDepth(1);
    this.bgImage.setTint(this.scenario.mapTint);

    this.heatGfx = this.add.graphics().setDepth(2);
    this.frameGfx = this.add.graphics().setDepth(3);
    this.spriteLayer = this.add.container(0, 0).setDepth(4);
    this.vectorGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(6);

    this.rebuildSectorSprites();
    this.handleResize(this.scale.gameSize);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize);
    };
    this.scale.on('resize', this.resizeHandler);

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') {
        this.hoverCol = -1;
        this.hoverRow = -1;
        return;
      }
      const cell = this.screenToCell(pointer.x, pointer.y);
      this.hoverCol = cell ? cell.col : -1;
      this.hoverRow = cell ? cell.row : -1;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio?.unlockAndStartBgm();
      if (this.screen !== 'playing') return;
      const cell = this.screenToCell(pointer.x, pointer.y);
      if (cell) {
        this.selectSector(cell.col, cell.row);
      }
    });

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.clearSectorSprites();
      this.clearCoordLabels();
    });

    this.emitFullState();
    this.bus?.emit('scene:ready');
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.1);
    this.stepSimulation(dt);
    this.pollGamepad(dt);
    this.redrawFrame();
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;
    if (this.screen === 'simulating') {
      const prevPhase = this.simPhase;
      this.simTimer += dt;

      if (this.simTimer < 2.2) {
        this.simPhase = 'quake';
        if (prevPhase !== 'quake') {
          this.audio?.playSfx('quake', { volume: 0.78 });
          this.bus?.emit('sim:phase', {
            phase: 'quake',
            label: this.scenario.quakeLabel,
          });
        }
        // Subtle camera shake during seismic rupture
        const intensity = Math.max(0, 1 - this.simTimer / 2.0) * 0.0055;
        if (intensity > 0.0008 && this.cameras?.main) {
          this.cameras.main.shake(90, intensity, false);
        }
      } else if (this.simTimer < 4.6) {
        this.simPhase = 'surge';
        if (prevPhase !== 'surge') {
          this.audio?.playSfx('surge', { volume: 0.78 });
          this.bus?.emit('sim:phase', {
            phase: 'surge',
            label: this.scenario.stormLabel,
          });
        }
      } else {
        this.simPhase = 'complete';
        this.screen = 'gameover';
        this.lastOutcome = evaluateDisaster(this.scenario, this.sectors);
        this.lastGrade = this.lastOutcome.grade;
        this.score = this.lastOutcome.score;
        this.audio?.playSfx('results', { volume: 0.8 });
        this.bus?.emit('sim:complete', this.lastOutcome);
        this.emitFullState();
      }
    }
  }

  public simDeterministic(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const stepDt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(stepDt);
    }
    this.redrawFrame();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public startGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playSfx('select', { volume: 0.7 });
    this.screen = 'playing';
    this.simPhase = 'idle';
    this.simTimer = 0;
    // Auto-select the highest-risk metro sector so the player immediately sees the Sector Inspector in action!
    const hot = this.findHighestRiskSector();
    if (hot) {
      this.selectedCol = hot.col;
      this.selectedRow = hot.row;
    }
    this.emitFullState();
  }

  public loadScenario(index: number): void {
    const safeIdx = ((index % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length;
    this.scenarioIndex = safeIdx;
    this.scenario = SCENARIOS[safeIdx];
    this.sectors = cloneScenarioSectors(this.scenario);
    this.screen = 'playing';
    this.simPhase = 'idle';
    this.simTimer = 0;
    this.lastOutcome = null;
    this.bgImage?.setTint(this.scenario.mapTint);
    this.rebuildSectorSprites();
    this.layoutSectorSprites();

    const hot = this.findHighestRiskSector();
    if (hot) {
      this.selectedCol = hot.col;
      this.selectedRow = hot.row;
    } else {
      this.selectedCol = -1;
      this.selectedRow = -1;
    }
    this.audio?.playSfx('select', { volume: 0.65 });
    this.emitFullState();
  }

  public retryCurrentScenario(): void {
    this.screen = 'playing';
    this.simPhase = 'idle';
    this.simTimer = 0;
    this.lastOutcome = null;
    this.audio?.playSfx('select', { volume: 0.65 });
    this.emitFullState();
  }

  public clearAllocations(): void {
    if (this.screen !== 'playing') return;
    for (const s of this.sectors) {
      s.mitigations.retrofit = false;
      s.mitigations.mangrove = false;
      s.mitigations.siren = false;
    }
    this.syncMitigationSprites();
    this.audio?.playSfx('refund', { volume: 0.65 });
    this.emitFullState();
  }

  public toggleLayer(layer: keyof LayerState): void {
    this.audio?.unlockAndStartBgm();
    this.layers[layer] = !this.layers[layer];
    this.audio?.playSfx('toggle', { volume: 0.65 });
    this.syncMitigationSprites();
    this.emitFullState();
  }

  public selectSector(col: number, row: number): void {
    if (col < 0 || col >= this.scenario.cols || row < 0 || row >= this.scenario.rows) return;
    this.selectedCol = col;
    this.selectedRow = row;
    const sec = this.getSector(col, row);
    if (sec && isHighRiskSector(sec) && !isSectorWellMitigated(sec, this.sectors)) {
      this.audio?.playSfx('warning', { volume: 0.55 });
    } else {
      this.audio?.playSfx('select', { volume: 0.6 });
    }
    this.emitFullState();
  }

  public deselectSector(): void {
    this.selectedCol = -1;
    this.selectedRow = -1;
    this.emitFullState();
  }

  public toggleMitigation(type: MitigationType): void {
    if (this.screen !== 'playing') return;
    const sec = this.getSelectedSector();
    if (!sec) return;
    const check = canFundMitigation(sec, type);
    if (!check.allowed) {
      this.audio?.playSfx('warning', { volume: 0.5 });
      return;
    }

    const spec = MITIGATION_SPECS[type];
    const currentlyFunded = sec.mitigations[type];
    if (currentlyFunded) {
      sec.mitigations[type] = false;
      this.audio?.playSfx('refund', { volume: 0.7 });
    } else {
      const remaining = this.scenario.budget - computeBudgetSpent(this.sectors);
      if (remaining < spec.cost) {
        this.audio?.playSfx('warning', { volume: 0.65 });
        this.bus?.emit('hud:toast', `Insufficient budget — need $${spec.cost}M ($${remaining}M left)`);
        return;
      }
      sec.mitigations[type] = true;
      this.audio?.playSfx('fund', { volume: 0.75 });
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
    }

    this.syncMitigationSprites();
    this.emitFullState();
  }

  public runSimulation(): void {
    if (this.screen !== 'playing') return;
    this.audio?.unlockAndStartBgm();
    this.screen = 'simulating';
    this.simTimer = 0;
    this.simPhase = 'idle';
    this.lastOutcome = evaluateDisaster(this.scenario, this.sectors);
    this.emitFullState();
  }

  public getStateSnapshot(): GameStateSnapshot {
    const spent = computeBudgetSpent(this.sectors);
    const selected = this.getSelectedSector();
    let highRiskUnmitigated = 0;
    let protectedSectors = 0;
    for (const s of this.sectors) {
      if (isSectorProtected(s)) protectedSectors++;
      if (isHighRiskSector(s) && !isSectorWellMitigated(s, this.sectors)) {
        highRiskUnmitigated++;
      }
    }
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, 5 - highRiskUnmitigated),
      scenarioIndex: this.scenarioIndex,
      scenarioTitle: this.scenario.title,
      budgetTotal: this.scenario.budget,
      budgetRemaining: this.scenario.budget - spent,
      layers: { ...this.layers },
      selectedSectorId: selected ? selected.id : null,
      highRiskUnmitigated,
      protectedSectors,
      muted: this.audio?.isMuted() ?? false,
      simPhase: this.simPhase,
      lastGrade: this.lastGrade,
      player: {
        x: selected ? Math.round(this.mapRect.x + (selected.col + 0.5) * this.mapRect.cellW) : 0,
        y: selected ? Math.round(this.mapRect.y + (selected.row + 0.5) * this.mapRect.cellH) : 0,
        selectedCol: this.selectedCol,
        selectedRow: this.selectedRow,
      },
    };
  }

  public getSelectedSector(): SectorData | null {
    if (this.selectedCol < 0 || this.selectedRow < 0) return null;
    return this.getSector(this.selectedCol, this.selectedRow);
  }

  public getScenario(): ScenarioConfig {
    return this.scenario;
  }

  public getSectors(): SectorData[] {
    return this.sectors;
  }

  private getSector(col: number, row: number): SectorData | null {
    const idx = row * this.scenario.cols + col;
    return this.sectors[idx] ?? null;
  }

  private findHighestRiskSector(): SectorData | null {
    let best: SectorData | null = null;
    let bestScore = -1;
    for (const s of this.sectors) {
      if (s.terrain === 'ocean') continue;
      const risk = (s.seismicRisk + s.surgeRisk) * (s.population / 1000);
      if (risk > bestScore) {
        bestScore = risk;
        best = s;
      }
    }
    return best;
  }

  private emitFullState(): void {
    this.bus?.emit('state:changed', {
      snapshot: this.getStateSnapshot(),
      scenario: this.scenario,
      selectedSector: this.getSelectedSector(),
      sectors: this.sectors,
    });
  }

  private computeMapRect(vw: number, vh: number): MapRect {
    const isPortrait = vw < 680;
    const isCompact = vw < 980 || vh < 520;

    let topInset = isCompact ? 50 : 60;
    let bottomInset = isCompact ? 14 : 20;
    let leftInset = 236;
    let rightInset = 282;

    if (isPortrait) {
      topInset = 54;
      leftInset = 14;
      rightInset = 14;
      bottomInset = Math.round(vh * 0.44);
    } else if (isCompact) {
      leftInset = 178;
      rightInset = 208;
    }

    const availW = Math.max(240, vw - leftInset - rightInset - 20);
    const availH = Math.max(160, vh - topInset - bottomInset - 18);

    // Maintain 12:8 (1.5) grid aspect ratio cleanly inside available space
    const targetAspect = this.scenario.cols / this.scenario.rows;
    let mapW = availW;
    let mapH = mapW / targetAspect;
    if (mapH > availH) {
      mapH = availH;
      mapW = mapH * targetAspect;
    }

    const x = Math.round(leftInset + (availW - mapW) / 2 + 10);
    const y = Math.round(topInset + (availH - mapH) / 2 + 10);

    return {
      x,
      y,
      width: Math.round(mapW),
      height: Math.round(mapH),
      cellW: mapW / this.scenario.cols,
      cellH: mapH / this.scenario.rows,
    };
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const vw = gameSize.width || window.innerWidth;
    const vh = gameSize.height || window.innerHeight;
    this.cameras.main.setViewport(0, 0, vw, vh);
    this.mapRect = this.computeMapRect(vw, vh);

    if (this.bgImage) {
      this.bgImage.setPosition(this.mapRect.x, this.mapRect.y);
      this.bgImage.setDisplaySize(this.mapRect.width, this.mapRect.height);
    }

    this.rebuildCoordLabels();
    this.layoutSectorSprites();
    this.redrawFrame();
  }

  private clearCoordLabels(): void {
    for (const lbl of this.coordLabels) {
      lbl.destroy();
    }
    this.coordLabels = [];
  }

  private rebuildCoordLabels(): void {
    this.clearCoordLabels();
    const { x, y, cellW, cellH } = this.mapRect;
    const fontSize = cellW < 42 ? '9px' : '11px';
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize,
      color: '#7dd3fc',
    };

    for (let c = 0; c < this.scenario.cols; c++) {
      const lbl = this.add
        .text(x + (c + 0.5) * cellW, y - 10, String(c + 1).padStart(2, '0'), style)
        .setOrigin(0.5, 0.5)
        .setAlpha(0.75)
        .setDepth(5);
      this.coordLabels.push(lbl);
    }
    const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    for (let r = 0; r < this.scenario.rows; r++) {
      const lbl = this.add
        .text(x - 11, y + (r + 0.5) * cellH, rowLetters[r], style)
        .setOrigin(0.5, 0.5)
        .setAlpha(0.75)
        .setDepth(5);
      this.coordLabels.push(lbl);
    }
  }

  private clearSectorSprites(): void {
    for (const entry of this.sectorSprites.values()) {
      entry.city?.destroy();
      entry.retrofit?.destroy();
      entry.mangrove?.destroy();
      entry.siren?.destroy();
      entry.popLabel?.destroy();
    }
    this.sectorSprites.clear();
  }

  private rebuildSectorSprites(): void {
    this.clearSectorSprites();
    for (const s of this.sectors) {
      if (s.terrain === 'ocean') continue;
      const entry: SectorSprites = {};

      if (s.population >= 12000) {
        entry.city = this.add.image(0, 0, 'city_hub').setOrigin(0.5, 0.5).setAlpha(0.88);
        this.spriteLayer.add(entry.city);
      }

      if (s.population >= 24000) {
        entry.popLabel = this.add
          .text(0, 0, `${Math.round(s.population / 1000)}k`, {
            fontFamily: '"Space Mono", monospace',
            fontSize: '10px',
            color: '#fef3c7',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 1);
        this.spriteLayer.add(entry.popLabel);
      }

      entry.retrofit = this.add.image(0, 0, 'mitigation_retrofit').setOrigin(0.5, 0.5).setVisible(false);
      entry.mangrove = this.add.image(0, 0, 'mitigation_mangrove').setOrigin(0.5, 0.5).setVisible(false);
      entry.siren = this.add.image(0, 0, 'mitigation_siren').setOrigin(0.5, 0.5).setVisible(false);
      this.spriteLayer.add([entry.retrofit, entry.mangrove, entry.siren]);

      this.sectorSprites.set(s.id, entry);
    }
    this.syncMitigationSprites();
  }

  private layoutSectorSprites(): void {
    const { x, y, cellW, cellH } = this.mapRect;
    const minDim = Math.min(cellW, cellH);

    for (const s of this.sectors) {
      const entry = this.sectorSprites.get(s.id);
      if (!entry) continue;
      const cx = x + (s.col + 0.5) * cellW;
      const cy = y + (s.row + 0.5) * cellH;

      if (entry.city) {
        const popFactor = s.population >= 50000 ? 0.56 : s.population >= 30000 ? 0.48 : 0.38;
        const size = minDim * popFactor;
        entry.city.setPosition(cx, cy).setDisplaySize(size, size);
      }

      if (entry.popLabel) {
        entry.popLabel.setPosition(cx, y + (s.row + 0.96) * cellH);
        entry.popLabel.setFontSize(minDim < 44 ? 8 : 10);
      }

      // Arrange active mitigation badges neatly in upper corners / mid-left so they never overlap popLabel
      const iconSize = Math.max(15, minDim * 0.35);
      if (entry.retrofit) {
        entry.retrofit
          .setPosition(x + (s.col + 0.24) * cellW, y + (s.row + 0.24) * cellH)
          .setDisplaySize(iconSize, iconSize);
      }
      if (entry.mangrove) {
        entry.mangrove
          .setPosition(x + (s.col + 0.24) * cellW, y + (s.row + 0.62) * cellH)
          .setDisplaySize(iconSize * 1.02, iconSize * 1.02);
      }
      if (entry.siren) {
        entry.siren
          .setPosition(x + (s.col + 0.76) * cellW, y + (s.row + 0.24) * cellH)
          .setDisplaySize(iconSize * 0.92, iconSize * 0.92);
      }
    }
    this.syncMitigationSprites();
  }

  private syncMitigationSprites(): void {
    for (const s of this.sectors) {
      const entry = this.sectorSprites.get(s.id);
      if (!entry) continue;
      if (entry.city) {
        entry.city.setVisible(this.layers.population);
      }
      if (entry.popLabel) {
        entry.popLabel.setVisible(this.layers.population);
      }
      entry.retrofit?.setVisible(s.mitigations.retrofit);
      entry.mangrove?.setVisible(s.mitigations.mangrove);
      entry.siren?.setVisible(s.mitigations.siren);
    }
  }

  private screenToCell(px: number, py: number): { col: number; row: number } | null {
    const { x, y, width, height, cellW, cellH } = this.mapRect;
    if (px < x || px >= x + width || py < y || py >= y + height) return null;
    const col = Math.floor((px - x) / cellW);
    const row = Math.floor((py - y) / cellH);
    if (col < 0 || col >= this.scenario.cols || row < 0 || row >= this.scenario.rows) return null;
    return { col, row };
  }

  private pollGamepad(dt: number): void {
    if (this.screen !== 'playing') return;
    if (this.padCooldown > 0) {
      this.padCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return;

    const dx = Math.abs(pad.axes[0] ?? 0) > 0.5 ? Math.sign(pad.axes[0]) : (pad.buttons[15]?.pressed ? 1 : pad.buttons[14]?.pressed ? -1 : 0);
    const dy = Math.abs(pad.axes[1] ?? 0) > 0.5 ? Math.sign(pad.axes[1]) : (pad.buttons[13]?.pressed ? 1 : pad.buttons[12]?.pressed ? -1 : 0);

    if (dx !== 0 || dy !== 0) {
      const curCol = this.selectedCol < 0 ? 6 : this.selectedCol;
      const curRow = this.selectedRow < 0 ? 3 : this.selectedRow;
      const nextCol = Phaser.Math.Clamp(curCol + dx, 0, this.scenario.cols - 1);
      const nextRow = Phaser.Math.Clamp(curRow + dy, 0, this.scenario.rows - 1);
      this.selectSector(nextCol, nextRow);
      this.padCooldown = 0.18;
      return;
    }
    if (pad.buttons[0]?.pressed) {
      this.toggleMitigation('retrofit');
      this.padCooldown = 0.25;
    } else if (pad.buttons[1]?.pressed) {
      this.toggleMitigation('mangrove');
      this.padCooldown = 0.25;
    } else if (pad.buttons[2]?.pressed) {
      this.toggleMitigation('siren');
      this.padCooldown = 0.25;
    } else if (pad.buttons[9]?.pressed) {
      this.runSimulation();
      this.padCooldown = 0.4;
    }
  }

  private redrawFrame(): void {
    const { x, y, width, height, cellW, cellH } = this.mapRect;
    const t = this.elapsed;

    this.heatGfx.clear();
    this.frameGfx.clear();
    this.vectorGfx.clear();
    this.fxGfx.clear();

    // 1. Subtle outer GIS map border
    this.frameGfx.lineStyle(1.5, 0x38bdf8, 0.45);
    this.frameGfx.strokeRect(x - 1, y - 1, width + 2, height + 2);

    // 2. Per-sector GIS dataset overlays
    for (const s of this.sectors) {
      const sx = x + s.col * cellW;
      const sy = y + s.row * cellH;
      const cx = sx + cellW * 0.5;
      const cy = sy + cellH * 0.5;

      // Subtle tactical grid border
      this.frameGfx.lineStyle(1, 0x94a3b8, s.terrain === 'ocean' ? 0.08 : 0.16);
      this.frameGfx.strokeRect(sx, sy, cellW, cellH);

      if (s.terrain === 'ocean') continue;

      // Layer 1: Tectonic Seismic Intensity Heatmap
      if (this.layers.faults && s.seismicRisk >= 0.22) {
        const alpha = 0.12 + s.seismicRisk * 0.34;
        const color = s.seismicRisk >= 0.65 ? 0xef4444 : 0xf97316;
        this.heatGfx.fillStyle(color, alpha);
        this.heatGfx.fillRect(sx + 1, sy + 1, cellW - 2, cellH - 2);
      }

      // Layer 2: Coastal Storm-Surge Contours
      if (this.layers.surge && s.surgeRisk >= 0.18) {
        const alpha = 0.14 + s.surgeRisk * 0.36;
        const color = s.surgeRisk >= 0.65 ? 0x06b6d4 : 0x38bdf8;
        this.heatGfx.fillStyle(color, alpha);
        this.heatGfx.fillRect(sx + 1, sy + 1, cellW - 2, cellH - 2);

        // Stepped cyan contour lines inside high-surge coastal zones
        this.vectorGfx.lineStyle(1.2, 0x67e8f9, 0.5);
        const inset = 5;
        this.vectorGfx.strokeRoundedRect(sx + inset, sy + inset, cellW - inset * 2, cellH - inset * 2, 4);
      }

      // Layer 3: Population Density Heat Wash
      if (this.layers.population && s.population >= 10000) {
        const popNorm = Math.min(1, s.population / 64000);
        const popColor = popNorm >= 0.65 ? 0xfb7185 : 0xfbbf24;
        this.heatGfx.fillStyle(popColor, 0.12 + popNorm * 0.2);
        this.heatGfx.fillCircle(cx, cy, Math.min(cellW, cellH) * (0.28 + popNorm * 0.16));
      }

      // Protected sector emerald/cyan shield border
      if (isSectorProtected(s)) {
        this.vectorGfx.lineStyle(2, 0x10b981, 0.85);
        this.vectorGfx.strokeRect(sx + 2, sy + 2, cellW - 4, cellH - 4);
      }

      // Glowing red warning ring on high-risk unmitigated populated sectors!
      if (isHighRiskSector(s) && !isSectorWellMitigated(s, this.sectors)) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + s.col * 0.7 + s.row * 0.9);
        const baseR = Math.min(cellW, cellH) * 0.36;
        const r = baseR + pulse * 4;
        this.vectorGfx.lineStyle(2.2, 0xff3b30, 0.45 + pulse * 0.5);
        this.vectorGfx.strokeCircle(cx, cy, r);
        this.vectorGfx.lineStyle(1, 0xfca5a5, 0.25 + pulse * 0.35);
        this.vectorGfx.strokeCircle(cx, cy, r + 3.5);
      }

      // Hover highlight
      if (s.col === this.hoverCol && s.row === this.hoverRow && this.screen === 'playing') {
        this.vectorGfx.lineStyle(1.8, 0xe2e8f0, 0.75);
        this.vectorGfx.strokeRect(sx + 1, sy + 1, cellW - 2, cellH - 2);
      }

      // Selected sector targeting reticle
      if (s.col === this.selectedCol && s.row === this.selectedRow) {
        const corner = Math.min(cellW, cellH) * 0.24;
        this.vectorGfx.lineStyle(2.5, 0x38bdf8, 1);
        // Top-left bracket
        this.vectorGfx.beginPath();
        this.vectorGfx.moveTo(sx + 1, sy + corner);
        this.vectorGfx.lineTo(sx + 1, sy + 1);
        this.vectorGfx.lineTo(sx + corner, sy + 1);
        // Top-right bracket
        this.vectorGfx.moveTo(sx + cellW - corner, sy + 1);
        this.vectorGfx.lineTo(sx + cellW - 1, sy + 1);
        this.vectorGfx.lineTo(sx + cellW - 1, sy + corner);
        // Bottom-right bracket
        this.vectorGfx.moveTo(sx + cellW - 1, sy + cellH - corner);
        this.vectorGfx.lineTo(sx + cellW - 1, sy + cellH - 1);
        this.vectorGfx.lineTo(sx + cellW - corner, sy + cellH - 1);
        // Bottom-left bracket
        this.vectorGfx.moveTo(sx + corner, sy + cellH - 1);
        this.vectorGfx.lineTo(sx + 1, sy + cellH - 1);
        this.vectorGfx.lineTo(sx + 1, sy + cellH - corner);
        this.vectorGfx.strokePath();
      }
    }

    // 3. Draw Tectonic Fault Line vectors (always visible during quake phase or when faults layer enabled)
    if (this.layers.faults || this.simPhase === 'quake') {
      const quakeBoost = this.simPhase === 'quake' ? 1 : 0;
      const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);

      for (const line of this.scenario.faultLines) {
        // Outer glow
        this.vectorGfx.lineStyle(quakeBoost ? 10 : 7, 0xef4444, quakeBoost ? 0.55 : 0.25 * pulse);
        this.strokeGridPolyline(this.vectorGfx, line);
        // Inner amber core
        this.vectorGfx.lineStyle(quakeBoost ? 3.5 : 2.4, quakeBoost ? 0xfef08a : 0xff7849, 0.95);
        this.strokeGridPolyline(this.vectorGfx, line);
      }

      // Epicenter diamond marker
      const ex = x + this.scenario.epicenter.col * cellW;
      const ey = y + this.scenario.epicenter.row * cellH;
      const er = 6 + 2 * Math.sin(t * 4);
      this.vectorGfx.lineStyle(2, 0xfef08a, 0.9);
      this.vectorGfx.strokeCircle(ex, ey, er);
    }

    // 4. Draw Cyclone Storm Track vector (when surge layer enabled or during surge phase)
    if (this.layers.surge || this.simPhase === 'surge') {
      const pts = this.scenario.stormTrack;
      // Soft track cone glow
      this.vectorGfx.lineStyle(8, 0x06b6d4, 0.18);
      this.strokeGridPolyline(this.vectorGfx, pts);
      // Dashed cyan storm trajectory
      this.vectorGfx.lineStyle(2, 0x67e8f9, 0.85);
      this.strokeDashedGridPolyline(this.vectorGfx, pts, 8, 6, (t * 24) % 14);

      // Offshore cyclone watch icon at track start (when not mid-surge)
      if (this.simPhase !== 'surge') {
        const start = pts[0];
        const sx = x + start.col * cellW;
        const sy = y + start.row * cellH;
        this.drawCycloneSpiral(this.vectorGfx, sx, sy, 14, t * 2.4, 0.72);
      }
    }

    // 5. Active Disaster Simulation VFX
    if (this.screen === 'simulating') {
      this.drawDisasterFx();
    }
  }

  private drawDisasterFx(): void {
    const { x, y, width, cellW, cellH } = this.mapRect;
    const impacts = this.lastOutcome?.sectorImpacts ?? [];

    if (this.simPhase === 'quake') {
      const p = Phaser.Math.Clamp(this.simTimer / 2.2, 0, 1);
      const ex = x + this.scenario.epicenter.col * cellW;
      const ey = y + this.scenario.epicenter.row * cellH;
      const maxR = width * 0.85;

      // 3 expanding seismic shockwaves
      for (let w = 0; w < 3; w++) {
        const wp = Phaser.Math.Clamp((p - w * 0.16) / 0.7, 0, 1);
        if (wp <= 0 || wp >= 1) continue;
        const r = wp * maxR;
        const alpha = (1 - wp) * 0.85;
        this.fxGfx.lineStyle(w === 0 ? 5 : 2.5, w === 0 ? 0xfef08a : 0xf97316, alpha);
        this.fxGfx.strokeCircle(ex, ey, r);
      }

      // Sector impact / retrofit shield flashes as wave passes
      const waveR = p * maxR;
      for (const imp of impacts) {
        const cx = x + (imp.col + 0.5) * cellW;
        const cy = y + (imp.row + 0.5) * cellH;
        const d = Math.hypot(cx - ex, cy - ey);
        if (d < waveR && d > waveR - cellW * 2.2) {
          const sec = this.getSector(imp.col, imp.row);
          const shielded = sec?.mitigations.retrofit || sec?.mitigations.siren;
          this.fxGfx.fillStyle(shielded ? 0x10b981 : 0xef4444, shielded ? 0.35 : 0.45);
          this.fxGfx.fillRect(x + imp.col * cellW + 2, y + imp.row * cellH + 2, cellW - 4, cellH - 4);
        }
      }
    } else if (this.simPhase === 'surge') {
      const p = Phaser.Math.Clamp((this.simTimer - 2.2) / 2.4, 0, 1);
      const pts = this.scenario.stormTrack;
      const pos = this.sampleGridPolyline(pts, p);
      const cx = x + pos.col * cellW;
      const cy = y + pos.row * cellH;

      // Large sweeping cyclone eye
      this.fxGfx.fillStyle(0x06b6d4, 0.16);
      this.fxGfx.fillCircle(cx, cy, cellW * 1.45);
      this.drawCycloneSpiral(this.fxGfx, cx, cy, cellW * 0.85, this.elapsed * 6.5, 0.95);

      // Sweeping storm-surge wave crest hitting coastal sectors
      if (p > 0.32) {
        const surgeP = (p - 0.32) / 0.68;
        for (const imp of impacts) {
          const sec = this.getSector(imp.col, imp.row);
          if (!sec || sec.surgeRisk < 0.25) continue;
          const sx = x + (imp.col + 0.5) * cellW;
          const sy = y + (imp.row + 0.5) * cellH;
          const buffered = sec.mitigations.mangrove;
          const pulse = Math.sin(surgeP * Math.PI);
          this.fxGfx.fillStyle(buffered ? 0x10b981 : 0x38bdf8, 0.42 * pulse);
          this.fxGfx.fillRect(x + imp.col * cellW + 2, y + imp.row * cellH + 2, cellW - 4, cellH - 4);
          if (buffered) {
            this.fxGfx.lineStyle(2.5, 0x34d399, 0.9 * pulse);
            this.fxGfx.strokeCircle(sx, sy, cellW * 0.42 * (0.7 + 0.3 * surgeP));
          }
        }
      }
    }
  }

  private drawCycloneSpiral(
    gfx: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    angleOffset: number,
    alpha: number
  ): void {
    gfx.lineStyle(2.5, 0xa5f3fc, alpha);
    gfx.strokeCircle(cx, cy, radius * 0.26);
    for (let arm = 0; arm < 3; arm++) {
      const baseAngle = angleOffset + (arm * Math.PI * 2) / 3;
      gfx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const f = i / 16;
        const a = baseAngle + f * 2.1;
        const r = radius * (0.28 + f * 0.72);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.strokePath();
    }
  }

  private strokeGridPolyline(gfx: Phaser.GameObjects.Graphics, pts: { col: number; row: number }[]): void {
    const { x, y, cellW, cellH } = this.mapRect;
    if (pts.length < 2) return;
    gfx.beginPath();
    gfx.moveTo(x + pts[0].col * cellW, y + pts[0].row * cellH);
    for (let i = 1; i < pts.length; i++) {
      gfx.lineTo(x + pts[i].col * cellW, y + pts[i].row * cellH);
    }
    gfx.strokePath();
  }

  private strokeDashedGridPolyline(
    gfx: Phaser.GameObjects.Graphics,
    pts: { col: number; row: number }[],
    dashLen: number,
    gapLen: number,
    offset: number
  ): void {
    const { x, y, cellW, cellH } = this.mapRect;
    const cycle = dashLen + gapLen;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = x + pts[i].col * cellW;
      const ay = y + pts[i].row * cellH;
      const bx = x + pts[i + 1].col * cellW;
      const by = y + pts[i + 1].row * cellH;
      const dist = Math.hypot(bx - ax, by - ay);
      if (dist <= 0) continue;
      const ux = (bx - ax) / dist;
      const uy = (by - ay) / dist;
      let d = -offset;
      while (d < dist) {
        const s = Math.max(0, d);
        const e = Math.min(dist, d + dashLen);
        if (e > s) {
          gfx.beginPath();
          gfx.moveTo(ax + ux * s, ay + uy * s);
          gfx.lineTo(ax + ux * e, ay + uy * e);
          gfx.strokePath();
        }
        d += cycle;
      }
    }
  }

  private sampleGridPolyline(pts: { col: number; row: number }[], t: number): { col: number; row: number } {
    if (pts.length === 0) return { col: 0, row: 0 };
    if (pts.length === 1) return pts[0];
    const scaled = Phaser.Math.Clamp(t, 0, 1) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(scaled));
    const frac = scaled - i;
    return {
      col: pts[i].col + (pts[i + 1].col - pts[i].col) * frac,
      row: pts[i].row + (pts[i + 1].row - pts[i].row) * frac,
    };
  }
}

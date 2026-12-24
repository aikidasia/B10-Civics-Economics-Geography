import { ADAPTATIONS, BIOMES, INITIAL_GOALS } from './data';
import {
  AdaptationId,
  AtlasStats,
  BiomeId,
  CurrentType,
  GRID_COLS,
  GRID_ROWS,
  GoalItem,
  PresetId,
  TileData,
  VolcanoEvent,
  WindBand,
} from './types';

export interface SimCallbacks {
  onBiomeStabilized?: (tile: TileData) => void;
  onGoalCompleted?: (goal: GoalItem) => void;
  onVolcanoStarted?: (ev: VolcanoEvent) => void;
  onVolcanoEnded?: () => void;
  onToast?: (message: string, kind: 'info' | 'success' | 'warn' | 'volcano') => void;
}

export class ClimateSimulation {
  public readonly cols = GRID_COLS;
  public readonly rows = GRID_ROWS;
  public tiles: TileData[][] = [];
  public windBands: WindBand[] = [];
  public axialTiltDeg = 0;
  public paused = false;
  public goalsEnabled = false;
  public simTimeSec = 0;
  public autoVolcanoTimer = 75;

  public volcano: VolcanoEvent = {
    active: false,
    col: 14,
    row: 8,
    remainingSec: 0,
    durationSec: 18,
    plumeRadius: 6,
  };

  public goals: GoalItem[] = INITIAL_GOALS.map((g) => ({ ...g }));
  public stats: AtlasStats = {
    score: 0,
    highScore: 0,
    activeBiomes: [],
    thrivingCount: 0,
    stressedCount: 0,
    rainShadowCount: 0,
    windwardCount: 0,
    volcanoTriggeredCount: 0,
  };

  private callbacks: SimCallbacks;
  private tickAccumulator = 0;
  private chimeCooldown = 0;
  private goalBonusPoints = 0;
  private rngState = 1337;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.initWindBands();
    this.initGrid();
    this.applyPreset('rain_shadow_lab', false);
  }

  private rand(): number {
    // Deterministic LCG for clean reproducible presets & sim
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  public initWindBands(): void {
    this.windBands = [
      { id: 'polar_n', name: 'N. Polar Easterlies', startRow: 0, endRow: 2, dir: -1 },
      { id: 'west_n', name: 'N. Westerlies', startRow: 3, endRow: 5, dir: 1 },
      { id: 'trade_n', name: 'N. Trade Winds', startRow: 6, endRow: 7, dir: -1 },
      { id: 'trade_s', name: 'S. Trade Winds', startRow: 8, endRow: 9, dir: -1 },
      { id: 'west_s', name: 'S. Westerlies', startRow: 10, endRow: 12, dir: 1 },
      { id: 'polar_s', name: 'S. Polar Easterlies', startRow: 13, endRow: 15, dir: -1 },
    ];
  }

  public getWindBandForRow(row: number): WindBand {
    for (const band of this.windBands) {
      if (row >= band.startRow && row <= band.endRow) return band;
    }
    return this.windBands[0];
  }

  public getEffectiveWindDir(row: number, col?: number): 1 | -1 {
    const baseDir = this.getWindBandForRow(row).dir;
    if (this.volcano.active && col !== undefined) {
      const dist = Math.hypot(col - this.volcano.col, row - this.volcano.row);
      if (dist <= this.volcano.plumeRadius * 0.65) {
        return (baseDir * -1) as 1 | -1;
      }
    }
    return baseDir;
  }

  public flipWindBand(row: number): WindBand {
    const band = this.getWindBandForRow(row);
    band.dir = (band.dir * -1) as 1 | -1;
    this.recomputeClimate(false);
    return band;
  }

  public rowToLatitude(row: number): number {
    // Row 0 = +75°N, Row 7.5 = 0° Equator, Row 15 = -75°S
    const norm = (row + 0.5) / this.rows; // 0..1
    return Math.round((0.5 - norm) * 150);
  }

  private initGrid(): void {
    this.tiles = [];
    for (let r = 0; r < this.rows; r++) {
      const rowArr: TileData[] = [];
      const latDeg = this.rowToLatitude(r);
      for (let c = 0; c < this.cols; c++) {
        rowArr.push({
          col: c,
          row: r,
          isLand: false,
          elevation: 0,
          current: 'none',
          isVolcano: false,
          latDeg,
          tempC: 18,
          rainMm: 900,
          moisture: 1,
          isWindward: false,
          isRainShadow: false,
          warmCurrentNear: false,
          coldCurrentNear: false,
          volcanicCooling: 0,
          biome: 'ocean',
          prevBiome: 'ocean',
          stableTicks: 0,
          adaptation: null,
          adaptationStatus: 'none',
        });
      }
      this.tiles.push(rowArr);
    }
  }

  public getTile(col: number, row: number): TileData | null {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return this.tiles[row][col];
  }

  public applyPreset(preset: PresetId, announce = true): void {
    this.initWindBands();
    this.initGrid();
    this.volcano.active = false;
    this.volcano.remainingSec = 0;

    const setLand = (c: number, r: number, elev = 1) => {
      const t = this.getTile(c, r);
      if (t) {
        t.isLand = true;
        t.elevation = elev;
        t.current = 'none';
      }
    };
    const setCurrent = (c: number, r: number, type: CurrentType) => {
      const t = this.getTile(c, r);
      if (t && !t.isLand) {
        t.current = type;
      }
    };

    if (preset === 'rain_shadow_lab') {
      // Sculpt a rich central-west continent spanning Polar North to Temperate South
      // with a coastal mountain chain demonstrating clear orographic rainfall & rain shadow
      for (let r = 1; r <= 14; r++) {
        for (let c = 5; c <= 17; c++) {
          const dx = (c - 11) / 6.5;
          const dy = (r - 7.5) / 6.8;
          const wobble = Math.sin(r * 0.7) * 0.14 + Math.cos(c * 0.6) * 0.12;
          if (dx * dx + dy * dy + wobble < 0.92) {
            setLand(c, r, 1);
          }
        }
      }
      // Eastern tropical archipelago for extra rainforest & trade wind contrast
      for (let r = 6; r <= 10; r++) {
        for (let c = 21; c <= 24; c++) {
          if (Math.hypot(c - 22.5, r - 8) < 2.3) {
            setLand(c, r, 1);
          }
        }
      }
      // Coastal mountain chain in Westerlies (N) and Trade Winds (Tropics)
      const mountainCoords: Array<[number, number, number]> = [
        [9, 4, 2], [9, 5, 3], [10, 6, 2], [11, 7, 3], [11, 8, 2],
        [10, 9, 2], [9, 10, 3], [9, 11, 2], [12, 3, 2],
      ];
      for (const [c, r, el] of mountainCoords) {
        setLand(c, r, el);
      }
      // Volcano peak on the ridge
      const vTile = this.getTile(11, 7);
      if (vTile) vTile.isVolcano = true;

      // Warm ocean current along western temperate coast & eastern tropics
      for (const [c, r] of [[4, 5], [4, 6], [5, 7], [5, 8], [19, 7], [20, 8], [20, 9]]) {
        setCurrent(c, r, 'warm');
      }
      // Cold ocean current along southern west coast & northern east coast
      for (const [c, r] of [[5, 11], [5, 12], [6, 13], [17, 3], [18, 4]]) {
        setCurrent(c, r, 'cold');
      }
      // Example thriving rainforest stilt house on the eastern tropical island
      const starterTile = this.getTile(22, 8);
      if (starterTile && starterTile.isLand) {
        starterTile.adaptation = 'house_stilt';
      }
    } else if (preset === 'mediterranean_atlas') {
      // Twin landmasses framing a luminous inland sea around 30°–45°N & S
      for (let r = 1; r <= 14; r++) {
        for (let c = 4; c <= 23; c++) {
          const inSea = c >= 10 && c <= 17 && r >= 5 && r <= 9;
          const inOuter = Math.hypot((c - 13.5) / 10.5, (r - 7.5) / 6.8) < 0.96;
          if (inOuter && !inSea) {
            setLand(c, r, 1);
          }
        }
      }
      // Northern alpine barrier
      for (let c = 9; c <= 18; c++) {
        setLand(c, 3, c % 2 === 0 ? 3 : 2);
      }
      const vTile = this.getTile(14, 3);
      if (vTile) vTile.isVolcano = true;
      // Warm inland sea current & western warm stream
      for (const [c, r] of [[11, 6], [12, 6], [13, 6], [14, 7], [15, 7], [3, 5], [3, 6]]) {
        setCurrent(c, r, 'warm');
      }
      for (const [c, r] of [[12, 11], [24, 9], [24, 10]]) {
        setCurrent(c, r, 'cold');
      }
    } else if (preset === 'dual_continents') {
      // West continent
      for (let r = 1; r <= 14; r++) {
        for (let c = 3; c <= 10; c++) {
          if (Math.hypot((c - 6.5) / 4.2, (r - 7.5) / 6.8) < 0.95) {
            setLand(c, r, 1);
          }
        }
      }
      // East continent
      for (let r = 2; r <= 13; r++) {
        for (let c = 17; c <= 24; c++) {
          if (Math.hypot((c - 20.5) / 4.2, (r - 7.5) / 6.0) < 0.95) {
            setLand(c, r, 1);
          }
        }
      }
      // Mountain spines
      for (let r = 3; r <= 12; r++) {
        setLand(5, r, r % 3 === 0 ? 3 : 2);
        if (r >= 5 && r <= 10) setLand(21, r, 2);
      }
      const vTile = this.getTile(5, 7);
      if (vTile) vTile.isVolcano = true;

      for (const [c, r] of [[12, 7], [13, 7], [14, 6], [15, 5], [16, 5]]) {
        setCurrent(c, r, 'warm');
      }
      for (const [c, r] of [[2, 9], [2, 10], [2, 11], [25, 4], [25, 5]]) {
        setCurrent(c, r, 'cold');
      }
    } else if (preset === 'random') {
      this.rngState = (Date.now() & 0xfffffff) ^ 0x5a3c1;
      const centers = [
        { c: 7 + this.rand() * 5, r: 4 + this.rand() * 8, rx: 4 + this.rand() * 2.5, ry: 4 + this.rand() * 2.5 },
        { c: 16 + this.rand() * 6, r: 4 + this.rand() * 8, rx: 4 + this.rand() * 2.5, ry: 3.5 + this.rand() * 2.5 },
      ];
      for (let r = 1; r < this.rows - 1; r++) {
        for (let c = 2; c < this.cols - 2; c++) {
          for (const ctr of centers) {
            const d = Math.hypot((c - ctr.c) / ctr.rx, (r - ctr.r) / ctr.ry);
            if (d + (this.rand() - 0.5) * 0.35 < 0.95) {
              setLand(c, r, 1);
            }
          }
        }
      }
      // Scatter a mountain ridge on land
      let placedVolcano = false;
      for (let r = 2; r < this.rows - 2; r++) {
        for (let c = 3; c < this.cols - 3; c++) {
          const t = this.tiles[r][c];
          if (t.isLand && this.rand() < 0.14) {
            t.elevation = this.rand() < 0.35 ? 3 : 2;
            if (!placedVolcano && r >= 5 && r <= 10) {
              t.isVolcano = true;
              placedVolcano = true;
            }
          }
        }
      }
      // Scatter ocean currents near coasts
      for (let r = 2; r < this.rows - 2; r++) {
        for (let c = 1; c < this.cols - 1; c++) {
          const t = this.tiles[r][c];
          if (!t.isLand && this.hasAdjacentLand(c, r) && this.rand() < 0.22) {
            t.current = this.rand() < 0.55 ? 'warm' : 'cold';
          }
        }
      }
    }

    this.recomputeClimate(false);
    if (announce) {
      const label =
        preset === 'clear'
          ? 'Ocean canvas cleared—sculpt your own continents!'
          : preset === 'random'
            ? 'Generated a new planetary archipelago!'
            : 'Loaded atlas map template.';
      this.callbacks.onToast?.(label, 'info');
    }
  }

  private hasAdjacentLand(col: number, row: number): boolean {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dc, dr] of dirs) {
      const n = this.getTile(col + dc, row + dr);
      if (n?.isLand) return true;
    }
    return false;
  }

  public hasAdjacentOcean(col: number, row: number): boolean {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dc, dr] of dirs) {
      const n = this.getTile(col + dc, row + dr);
      if (n && !n.isLand) return true;
    }
    return false;
  }

  public setAxialTilt(deg: number): void {
    this.axialTiltDeg = Math.max(-24, Math.min(24, deg));
    this.recomputeClimate(false);
  }

  public paintLand(col: number, row: number): boolean {
    const t = this.getTile(col, row);
    if (!t) return false;
    if (t.isLand && t.elevation === 1) return false;
    t.isLand = true;
    t.elevation = 1;
    t.current = 'none';
    t.isVolcano = false;
    this.recomputeClimate(false);
    return true;
  }

  public paintOcean(col: number, row: number): boolean {
    const t = this.getTile(col, row);
    if (!t) return false;
    if (!t.isLand && t.current === 'none') return false;
    t.isLand = false;
    t.elevation = 0;
    t.isVolcano = false;
    t.current = 'none';
    t.adaptation = null;
    t.adaptationStatus = 'none';
    this.recomputeClimate(false);
    return true;
  }

  public paintMountain(col: number, row: number): boolean {
    const t = this.getTile(col, row);
    if (!t) return false;
    if (t.isLand && t.elevation >= 3) return false;
    t.isLand = true;
    t.current = 'none';
    t.elevation = t.elevation < 2 ? 2 : 3;
    this.recomputeClimate(false);
    return true;
  }

  public paintCurrent(col: number, row: number, type: CurrentType): boolean {
    const t = this.getTile(col, row);
    if (!t || t.isLand) return false;
    if (t.current === type) return false;
    t.current = type;
    this.recomputeClimate(false);
    return true;
  }

  public placeAdaptation(
    col: number,
    row: number,
    adaptId: AdaptationId,
  ): { ok: boolean; status: 'thriving' | 'compatible' | 'stressed' | 'invalid'; message: string } {
    const t = this.getTile(col, row);
    if (!t || !t.isLand) {
      return {
        ok: false,
        status: 'invalid',
        message: 'Place housing and crops on land tiles—not open ocean!',
      };
    }

    const def = ADAPTATIONS[adaptId];
    t.adaptation = adaptId;
    const status = this.evaluateAdaptation(t);
    t.adaptationStatus = status;
    this.updateStatsAndGoals();

    const biomeName = BIOMES[t.biome].name;
    if (status === 'thriving') {
      return {
        ok: true,
        status,
        message: `Thriving! ${def.name} excels in ${biomeName}. ${def.whyItWorks}`,
      };
    }
    if (status === 'compatible') {
      return {
        ok: true,
        status,
        message: `Adapted: ${def.name} works in ${biomeName}, though it prefers ${def.idealBiomes.map((b) => BIOMES[b].name).join(' / ')}.`,
      };
    }
    return {
      ok: true,
      status: 'stressed',
      message: `${def.name} is stressed in ${biomeName}. ${def.mismatchHint}`,
    };
  }

  public triggerVolcano(preferredCol?: number, preferredRow?: number): VolcanoEvent {
    let targetCol = preferredCol ?? -1;
    let targetRow = preferredRow ?? -1;

    if (targetCol < 0) {
      // Find existing volcano tile, or tallest mountain, or center land
      const volcanoes: TileData[] = [];
      const mountains: TileData[] = [];
      const lands: TileData[] = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.tiles[r][c];
          if (t.isVolcano) volcanoes.push(t);
          else if (t.isLand && t.elevation >= 2) mountains.push(t);
          else if (t.isLand) lands.push(t);
        }
      }
      const chosen =
        volcanoes[0] ??
        mountains[Math.floor(this.rand() * mountains.length)] ??
        lands[Math.floor(this.rand() * lands.length)] ??
        this.tiles[7][12];
      targetCol = chosen.col;
      targetRow = chosen.row;
      chosen.isLand = true;
      chosen.elevation = Math.max(2, chosen.elevation);
      chosen.isVolcano = true;
    }

    this.volcano = {
      active: true,
      col: targetCol,
      row: targetRow,
      remainingSec: 18,
      durationSec: 18,
      plumeRadius: 7.5,
    };
    this.stats.volcanoTriggeredCount += 1;
    this.recomputeClimate(false);
    this.callbacks.onVolcanoStarted?.(this.volcano);
    this.callbacks.onToast?.(
      'Volcanic Eruption! Ash aerosols are blocking sunlight (cooling temperatures) and deflecting nearby winds.',
      'volcano',
    );
    return this.volcano;
  }

  public step(dtSec: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dtSec, 0.25);
    this.simTimeSec += clampedDt;
    if (this.chimeCooldown > 0) this.chimeCooldown -= clampedDt;

    // Volcano lifecycle
    if (this.volcano.active) {
      this.volcano.remainingSec -= clampedDt;
      if (this.volcano.remainingSec <= 0) {
        this.volcano.active = false;
        this.volcano.remainingSec = 0;
        this.recomputeClimate(false);
        this.callbacks.onVolcanoEnded?.();
        this.callbacks.onToast?.('Volcanic ash plume has settled—solar warming & winds restored.', 'info');
      }
    } else {
      this.autoVolcanoTimer -= clampedDt;
      if (this.autoVolcanoTimer <= 0) {
        this.autoVolcanoTimer = 85;
        this.triggerVolcano();
      }
    }

    this.tickAccumulator += clampedDt;
    if (this.tickAccumulator >= 0.45) {
      this.tickAccumulator = 0;
      this.recomputeClimate(true);
    }
  }

  public recomputeClimate(advanceStability: boolean): void {
    // 1. Pre-collect ocean currents for coastal radius influence
    const currents: Array<{ col: number; row: number; type: CurrentType }> = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const t = this.tiles[r][c];
        if (!t.isLand && t.current !== 'none') {
          currents.push({ col: c, row: r, type: t.current });
        }
      }
    }

    const volcanoStrength = this.volcano.active
      ? Math.sin((this.volcano.remainingSec / this.volcano.durationSec) * Math.PI) * 0.65 + 0.35
      : 0;

    // 2. Compute Temperature & Current Proximity
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const t = this.tiles[r][c];
        t.isWindward = false;
        t.isRainShadow = false;
        t.warmCurrentNear = false;
        t.coldCurrentNear = false;
        t.volcanicCooling = 0;

        // Effective latitude shifts with axial tilt
        const effLat = Math.abs(t.latDeg - this.axialTiltDeg * 0.65);
        const rad = (Math.min(90, effLat) * Math.PI) / 180;
        // Equator ~29°C, 45° ~13°C, 65° ~-1°C (Tundra), 75° ~-8°C (Alpine/Ice)
        let temp = -16 + 45 * Math.pow(Math.cos(rad), 1.18);

        // Altitude lapse rate
        if (t.isLand) {
          if (t.elevation === 2) temp -= 7.5;
          else if (t.elevation >= 3) temp -= 15.5;
        }

        // Ocean current thermal influence
        let currentTempDelta = 0;
        for (const cur of currents) {
          const dist = Math.hypot(c - cur.col, r - cur.row);
          if (dist <= 3.6) {
            const weight = 1 - dist / 3.8;
            if (cur.type === 'warm') {
              currentTempDelta += 6.2 * weight;
              t.warmCurrentNear = true;
            } else if (cur.type === 'cold') {
              currentTempDelta -= 5.8 * weight;
              t.coldCurrentNear = true;
            }
          }
        }
        temp += Math.max(-7.5, Math.min(7.5, currentTempDelta));

        // Volcanic aerosol cooling (global mild + strong regional plume)
        if (this.volcano.active) {
          const distV = Math.hypot(c - this.volcano.col, r - this.volcano.row);
          const regional = distV < this.volcano.plumeRadius ? (1 - distV / this.volcano.plumeRadius) * 8.5 : 0;
          const cooling = (2.2 + regional) * volcanoStrength;
          t.volcanicCooling = Math.round(cooling * 10) / 10;
          temp -= cooling;
        }

        t.tempC = Math.round(temp * 10) / 10;
      }
    }

    // 3. March moisture packets along prevailing wind direction (2 passes for planetary wrap)
    for (let r = 0; r < this.rows; r++) {
      const band = this.getWindBandForRow(r);
      const dir = band.dir;
      const absLat = Math.abs(this.rowToLatitude(r));
      // ITCZ near equator & storm tracks near 45°–55° carry richer base moisture; subtropics (~25°) are drier
      const latHumidity =
        absLat < 16 ? 1.18 : absLat < 32 ? 0.72 : absLat < 56 ? 0.96 : 0.65;

      let moisture = 0.85 * latHumidity;
      let shadowCarry = 0;

      for (let pass = 0; pass < 2; pass++) {
        for (let step = 0; step < this.cols; step++) {
          const c = dir === 1 ? step : this.cols - 1 - step;
          const t = this.tiles[r][c];

          if (!t.isLand) {
            // Ocean recharges atmospheric moisture
            let recharge = 0.24 * latHumidity;
            if (t.current === 'warm') recharge += 0.22;
            if (t.current === 'cold') recharge -= 0.14;
            moisture = Math.max(0.25, Math.min(1.45, moisture + recharge));
            shadowCarry = Math.max(0, shadowCarry - 0.55);
            if (pass === 1) {
              t.moisture = moisture;
              t.rainMm = Math.round(600 + moisture * 900);
            }
          } else {
            // Land receives rain from incoming moisture
            let localRain = 260 + moisture * 1180;

            if (t.warmCurrentNear) localRain += 280;
            if (t.coldCurrentNear) localRain -= 260;

            // Check if next tile downwind is a mountain -> pre-orographic lift on windward foot
            const nextC = (c + dir + this.cols) % this.cols;
            const nextTile = this.tiles[r][nextC];

            if (t.elevation >= 2) {
              // Orographic lift right on mountain!
              if (moisture > 0.42) {
                localRain += 620 * moisture;
                t.isWindward = true;
              }
              // Mountain strips moisture & casts leeward rain shadow
              moisture = Math.max(0.08, moisture * 0.24);
              shadowCarry = t.elevation >= 3 ? 4.2 : 3.2;
            } else {
              if (nextTile.isLand && nextTile.elevation >= 2 && moisture > 0.38) {
                // Lush windward coastal slope right in front of mountains!
                localRain += 640 * moisture;
                t.isWindward = true;
              }
              if (shadowCarry > 0.3) {
                // Leeward Rain Shadow!
                localRain -= 540 * Math.min(1, shadowCarry * 0.45);
                t.isRainShadow = true;
                shadowCarry = Math.max(0, shadowCarry - 0.95);
              }
              // Gradual continental drying
              moisture = Math.max(0.12, moisture - 0.12);
            }

            if (pass === 1) {
              t.moisture = Math.max(0, Math.min(1.5, moisture));
              t.rainMm = Math.max(40, Math.round(localRain));
            }
          }
        }
      }
    }

    // 4. Classify Köppen Biomes & Check Stabilization + Adaptations
    let stabilizedThisTick: TileData | null = null;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const t = this.tiles[r][c];
        const nextBiome = this.classifyBiome(t);
        t.prevBiome = t.biome;
        t.biome = nextBiome;

        if (t.isLand) {
          if (t.biome === t.prevBiome) {
            if (advanceStability) {
              t.stableTicks += 1;
              if (t.stableTicks === 4 && !stabilizedThisTick) {
                stabilizedThisTick = t;
              }
            }
          } else {
            t.stableTicks = 0;
          }
        } else {
          t.stableTicks = 0;
        }

        t.adaptationStatus = t.adaptation ? this.evaluateAdaptation(t) : 'none';
      }
    }

    if (stabilizedThisTick && this.chimeCooldown <= 0) {
      this.chimeCooldown = 3.2;
      this.callbacks.onBiomeStabilized?.(stabilizedThisTick);
    }

    this.updateStatsAndGoals();
  }

  private classifyBiome(t: TileData): BiomeId {
    if (!t.isLand) return 'ocean';

    const temp = t.tempC;
    const rain = t.rainMm;
    const absLat = Math.abs(t.latDeg);

    // High Alpine peaks or deep glacial cold
    if (t.elevation >= 3 && temp < 4) return 'alpine';
    if (temp < -4.5) return 'alpine';

    // Polar Tundra
    if (temp < 1.0) return 'tundra';

    // Boreal / Taiga
    if (temp < 8.5) {
      if (rain < 260) return 'tundra';
      return 'boreal';
    }

    // Arid Desert (Rain Shadow or very dry subtropics / cold current coast)
    if (rain < 520 || (t.isRainShadow && rain < 680 && temp >= 12)) {
      return 'desert';
    }

    // Mediterranean Coast (Csa): Mid-latitude coastal warmth with moderate rainfall
    const coastal = this.hasAdjacentOcean(t.col, t.row);
    if (
      temp >= 12.5 &&
      temp <= 23.5 &&
      rain >= 520 &&
      rain <= 1050 &&
      (coastal || (absLat >= 24 && absLat <= 48))
    ) {
      return 'mediterranean';
    }

    // Tropical Rainforest (Af)
    if (temp >= 21.0 && rain >= 1450) {
      return 'rainforest';
    }

    // Tropical Savanna (Aw)
    if (temp >= 20.5 && rain >= 520) {
      return 'savanna';
    }

    // Temperate Forest (Cfb)
    return 'temperate';
  }

  public evaluateAdaptation(t: TileData): 'none' | 'thriving' | 'compatible' | 'stressed' {
    if (!t.adaptation || !t.isLand) return 'none';
    const def = ADAPTATIONS[t.adaptation];
    if (def.idealBiomes.includes(t.biome)) return 'thriving';
    if (def.compatibleBiomes.includes(t.biome)) return 'compatible';
    return 'stressed';
  }

  private updateStatsAndGoals(): void {
    const biomeSet = new Set<BiomeId>();
    const adaptedTypes = new Set<AdaptationId>();
    let thriving = 0;
    let compatible = 0;
    let stressed = 0;
    let rainShadowDesert = 0;
    let windwardCount = 0;
    let medCount = 0;

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const t = this.tiles[r][c];
        if (!t.isLand) continue;
        biomeSet.add(t.biome);
        if (t.isWindward) windwardCount++;
        if (t.isRainShadow && t.biome === 'desert') rainShadowDesert++;
        if (t.biome === 'mediterranean') medCount++;

        if (t.adaptation) {
          if (t.adaptationStatus === 'thriving') {
            thriving++;
            adaptedTypes.add(t.adaptation);
          } else if (t.adaptationStatus === 'compatible') {
            compatible++;
          } else if (t.adaptationStatus === 'stressed') {
            stressed++;
          }
        }
      }
    }

    // Check discovery goals only once active gameplay begins
    if (this.goalsEnabled) {
      const checks: Record<string, boolean> = {
        rain_shadow: rainShadowDesert >= 2 && windwardCount >= 2,
        med_coast: medCount >= 2,
        adapt_three: thriving >= 3 && adaptedTypes.size >= 2,
        biome_diversity: biomeSet.size >= 6,
        volcano_test: this.stats.volcanoTriggeredCount >= 1,
      };

      for (const g of this.goals) {
        if (!g.completed && checks[g.id]) {
          g.completed = true;
          this.goalBonusPoints += 250;
          this.callbacks.onGoalCompleted?.(g);
          this.callbacks.onToast?.(`Goal Completed: ${g.title}! +250 pts`, 'success');
        }
      }
    }

    const score =
      biomeSet.size * 40 +
      thriving * 120 +
      compatible * 45 +
      rainShadowDesert * 15 +
      this.goalBonusPoints;

    this.stats.score = score;
    if (score > this.stats.highScore) {
      this.stats.highScore = score;
    }
    this.stats.activeBiomes = Array.from(biomeSet);
    this.stats.thrivingCount = thriving;
    this.stats.stressedCount = stressed;
    this.stats.rainShadowCount = rainShadowDesert;
    this.stats.windwardCount = windwardCount;
  }

  public getNextGoal(): GoalItem | null {
    return this.goals.find((g) => !g.completed) ?? null;
  }
}

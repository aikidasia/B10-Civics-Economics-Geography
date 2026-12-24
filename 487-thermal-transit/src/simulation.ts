import EventEmitter from 'eventemitter3';
import {
  BASE_AMBIENT_TEMP,
  BROWNOUT_THRESHOLD,
  GOAL_EMISSIONS,
  GOAL_TEMP,
  GOAL_WALKABILITY,
  GRID_SIZE,
  HEAT_SPIKE_BONUS,
  HEAT_SPIKE_DURATION,
  HEAT_SPIKE_INTERVAL,
  SCORCH_THRESHOLD,
  STARTING_BUDGET,
  SUBSIDY_COOLDOWN,
  SUBSIDY_GRANT,
  TAX_INTERVAL,
  TILE_HEAT_OFFSET,
  TOOL_MAP,
} from './constants';
import {
  ActionResult,
  Car,
  CityMetrics,
  FloatingText,
  GridPoint,
  Particle,
  Tile,
  TileType,
  ToolId,
  Tram,
} from './types';

export interface SimEvents {
  banner: (msg: string, tone: 'info' | 'hot' | 'boom') => void;
  sfx: (kind: string) => void;
  victory: (metrics: CityMetrics) => void;
  metricsChanged: (metrics: CityMetrics) => void;
}

const CAR_COLORS = ['#e2e8f0', '#94a3b8', '#f87171', '#60a5fa', '#fbbf24', '#cbd5e1'];
const TRAM_COLORS = ['#2dd4bf', '#38bdf8', '#34d399', '#a7f3d0'];

export class CitySimulation extends EventEmitter<SimEvents> {
  public readonly size = GRID_SIZE;
  public grid: Tile[][] = [];
  public trams: Tram[] = [];
  public cars: Car[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public budget = STARTING_BUDGET;
  public simTime = 0;
  public heatSpikeTimer = 14; // first heatwave arrives after ~22s
  public heatSpikeActive = false;
  public heatSpikeRemaining = 0;
  public heatSpikeDamageTick = 0;
  public heatwavesSurvived = 0;

  public taxTimer = 0;
  public boomActive = false;
  public boomRemaining = 0;
  public boomCooldown = 0;

  public subsidyCooldown = 0;
  public victoryAchieved = false;
  public endlessMode = false;

  public metrics: CityMetrics = {
    budget: STARTING_BUDGET,
    avgTemp: 38.0,
    peakTemp: 44.0,
    walkability: 22,
    emissions: 84,
    commuteMin: 45,
    population: 120,
    connectedStations: 0,
    activeTrams: 0,
    brownoutCount: 0,
    scorchedCount: 0,
    parkingCount: 0,
    parkCount: 0,
    coolRoofCount: 0,
    incomePerCycle: 120,
  };

  private nextEntityId = 1;
  private prevConnectedStations = 0;

  constructor() {
    super();
    this.reset();
  }

  public reset(): void {
    this.grid = [];
    this.trams = [];
    this.cars = [];
    this.particles = [];
    this.floatingTexts = [];
    this.budget = STARTING_BUDGET;
    this.simTime = 0;
    this.heatSpikeTimer = 14;
    this.heatSpikeActive = false;
    this.heatSpikeRemaining = 0;
    this.heatSpikeDamageTick = 0;
    this.heatwavesSurvived = 0;
    this.taxTimer = 0;
    this.boomActive = false;
    this.boomRemaining = 0;
    this.boomCooldown = 0;
    this.subsidyCooldown = 0;
    this.victoryAchieved = false;
    this.endlessMode = false;
    this.prevConnectedStations = 0;

    this.buildInitialMetropolis();
    this.computeTargetTemperatures();
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        this.grid[y][x].temp = this.grid[y][x].targetTemp;
      }
    }
    this.rebuildRailNetwork(false);
    this.spawnInitialCars();
    this.recalculateMetrics();
  }

  private buildInitialMetropolis(): void {
    // 14x14 pre-built car-congested, asphalt-heavy metropolis
    // Legend:
    // . = vacant, R = road, P = parking, C = commercial, H = residential, G = park
    const layout = [
      'HH.G..R..H..HH',
      'H..H..R..H.H..',
      '..PP..R..PP...',
      'RRRRRRRRRRRRRR',
      '..CP..R..PC...',
      '..CC..R..CP..H',
      '..PP..R..PP...',
      'HHCP..R..CC.HH',
      '..PP..R..PC...',
      '..CC..R..PP...',
      'RRRRRRRRRRRRRR',
      '..PP..R..HP...',
      'H..H..R..H..G.',
      'HH....R.....HH',
    ];

    for (let y = 0; y < this.size; y++) {
      const row: Tile[] = [];
      for (let x = 0; x < this.size; x++) {
        const ch = layout[y]?.[x] ?? '.';
        let type: TileType = 'vacant';
        if (ch === 'R') type = 'road';
        else if (ch === 'P') type = 'parking';
        else if (ch === 'C') type = 'commercial';
        else if (ch === 'H') type = 'residential';
        else if (ch === 'G') type = 'park';

        row.push({
          x,
          y,
          type,
          overRoad: false,
          coolRoof: false,
          temp: BASE_AMBIENT_TEMP,
          targetTemp: BASE_AMBIENT_TEMP,
          brownout: false,
          scorched: false,
          connected: false,
          variant: (x * 7 + y * 13) % 4,
          buildAnim: 0,
        });
      }
      this.grid.push(row);
    }
  }

  public inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.size && y < this.size;
  }

  public getTile(x: number, y: number): Tile | null {
    return this.inBounds(x, y) ? this.grid[y][x] : null;
  }

  public isRailTile(t: Tile): boolean {
    return t.type === 'rail' || t.type === 'station';
  }

  public isRoadTraversable(t: Tile): boolean {
    return t.type === 'road' || (t.type === 'rail' && t.overRoad);
  }

  public canApplyCoolRoof(t: Tile): boolean {
    return (
      !t.coolRoof &&
      (t.type === 'commercial' ||
        t.type === 'residential' ||
        t.type === 'mixed_use' ||
        t.type === 'station')
    );
  }

  public applyTool(x: number, y: number, toolId: ToolId): ActionResult {
    const tile = this.getTile(x, y);
    if (!tile) {
      return { ok: false, message: 'Out of city bounds', sfx: 'error' };
    }

    const cfg = TOOL_MAP[toolId];

    // Special check for repair (only valid on damaged tiles)
    if (toolId === 'repair') {
      if (!tile.brownout && !tile.scorched) {
        return {
          ok: false,
          message: 'Select a browned-out building or scorched rail to repair',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} (or use Subsidy!)`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      tile.brownout = false;
      tile.scorched = false;
      tile.temp = Math.min(tile.temp, 34.5);
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'repair', 12);
      this.addFloatingText(x, y, 'REPAIRED!', '#4ade80');
      this.rebuildRailNetwork(false);
      this.recalculateMetrics();
      return { ok: true, message: 'Grid & track restored!', sfx: 'repair', cost: cfg.cost };
    }

    if (toolId === 'cool_roof') {
      if (!this.canApplyCoolRoof(tile)) {
        return {
          ok: false,
          message: tile.coolRoof
            ? 'Already has a Cool Roof retrofit'
            : 'Apply Cool Roof to buildings or transit stations',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} for Cool Roof`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      tile.coolRoof = true;
      tile.brownout = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'sparkle', 10);
      this.addFloatingText(x, y, '-5.5°C ROOF', '#e0f2fe');
      this.computeTargetTemperatures();
      this.recalculateMetrics();
      return { ok: true, message: 'Reflective Cool Roof installed (-5.5°C)', sfx: 'roof', cost: cfg.cost };
    }

    if (toolId === 'demolish') {
      if (tile.type === 'vacant') {
        return { ok: false, message: 'Tile is already clear', sfx: 'error' };
      }
      const wasParking = tile.type === 'parking';
      const cost = wasParking ? cfg.cost : Math.round(cfg.cost * 0.75);
      if (this.budget < cost) {
        return { ok: false, message: `Need $${cost} to clear`, sfx: 'error' };
      }
      this.budget -= cost;
      if (tile.type === 'rail' && tile.overRoad) {
        tile.type = 'road';
        tile.overRoad = false;
      } else {
        tile.type = 'vacant';
        tile.overRoad = false;
      }
      tile.coolRoof = false;
      tile.brownout = false;
      tile.scorched = false;
      tile.connected = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'smoke', 9);
      this.addFloatingText(
        x,
        y,
        wasParking ? 'ASPHALT CLEARED!' : 'CLEARED',
        wasParking ? '#5eead4' : '#fca5a5'
      );
      this.computeTargetTemperatures();
      this.rebuildRailNetwork(false);
      this.recalculateMetrics();
      return {
        ok: true,
        message: wasParking
          ? 'Paved parking lot removed! Heat island dropping.'
          : 'Tile cleared to vacant land',
        sfx: 'demolish',
        cost,
      };
    }

    if (toolId === 'rail') {
      if (tile.type === 'rail' || tile.type === 'station') {
        return { ok: false, message: 'Light rail already here', sfx: 'error' };
      }
      if (tile.type !== 'vacant' && tile.type !== 'road' && tile.type !== 'parking') {
        return {
          ok: false,
          message: 'Lay rail on vacant lots, roads, or parking lots',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} for Light Rail`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      const onRoad = tile.type === 'road';
      tile.type = 'rail';
      tile.overRoad = onRoad;
      tile.coolRoof = false;
      tile.brownout = false;
      tile.scorched = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'sparkle', 8);
      this.addFloatingText(x, y, `-$${cfg.cost}`, '#7dd3fc');
      this.computeTargetTemperatures();
      this.rebuildRailNetwork(true);
      this.recalculateMetrics();
      return { ok: true, message: 'Light-rail corridor laid', sfx: 'rail', cost: cfg.cost };
    }

    if (toolId === 'station') {
      if (tile.type === 'station') {
        return { ok: false, message: 'Transit Hub already here', sfx: 'error' };
      }
      if (
        tile.type !== 'vacant' &&
        tile.type !== 'parking' &&
        tile.type !== 'rail'
      ) {
        return {
          ok: false,
          message: 'Place Transit Hubs on vacant lots, parking lots, or rail',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} for Transit Hub`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      tile.type = 'station';
      tile.overRoad = false;
      tile.coolRoof = false;
      tile.brownout = false;
      tile.scorched = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'sparkle', 14);
      this.addFloatingText(x, y, 'TRANSIT HUB', '#2dd4bf');
      this.computeTargetTemperatures();
      this.rebuildRailNetwork(true);
      this.recalculateMetrics();
      return { ok: true, message: 'Transit Hub built! Connect 2+ hubs with rail.', sfx: 'rail', cost: cfg.cost };
    }

    if (toolId === 'mixed_use') {
      if (tile.type === 'mixed_use') {
        return { ok: false, message: 'Mixed-Use Housing already here', sfx: 'error' };
      }
      if (
        tile.type !== 'vacant' &&
        tile.type !== 'parking' &&
        tile.type !== 'residential'
      ) {
        return {
          ok: false,
          message: 'Build Mixed-Use on vacant lots, parking lots, or old housing',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} for Mixed-Use`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      tile.type = 'mixed_use';
      tile.overRoad = false;
      tile.brownout = false;
      tile.scorched = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'sparkle', 10);
      this.addFloatingText(x, y, '+WALKABLE', '#fde047');
      this.computeTargetTemperatures();
      this.recalculateMetrics();
      return { ok: true, message: 'Mixed-Use Housing built!', sfx: 'place', cost: cfg.cost };
    }

    if (toolId === 'park') {
      if (tile.type === 'park') {
        return { ok: false, message: 'Tree Park already here', sfx: 'error' };
      }
      if (tile.type !== 'vacant' && tile.type !== 'parking') {
        return {
          ok: false,
          message: 'Plant Tree Parks on vacant lots or parking lots',
          sfx: 'error',
        };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, message: `Need $${cfg.cost} for Tree Park`, sfx: 'error' };
      }
      this.budget -= cfg.cost;
      tile.type = 'park';
      tile.overRoad = false;
      tile.coolRoof = false;
      tile.brownout = false;
      tile.scorched = false;
      tile.buildAnim = 1;
      this.spawnTileParticles(x, y, 'leaf', 14);
      this.addFloatingText(x, y, '-6.8°C COOL', '#4ade80');
      this.computeTargetTemperatures();
      this.recalculateMetrics();
      return { ok: true, message: 'Permeable Tree Park planted! Cooling nearby blocks.', sfx: 'park', cost: cfg.cost };
    }

    return { ok: false, message: 'Invalid tool', sfx: 'error' };
  }

  public canUseSubsidy(): boolean {
    if (this.subsidyCooldown > 0) return false;
    return (
      this.metrics.brownoutCount > 0 ||
      this.metrics.scorchedCount > 0 ||
      this.heatSpikeActive ||
      this.budget < 160
    );
  }

  public useEmergencySubsidy(): boolean {
    if (!this.canUseSubsidy()) return false;
    this.subsidyCooldown = SUBSIDY_COOLDOWN;
    this.budget += SUBSIDY_GRANT;

    let repaired = 0;
    for (let y = 0; y < this.size && repaired < 4; y++) {
      for (let x = 0; x < this.size && repaired < 4; x++) {
        const t = this.grid[y][x];
        if (t.brownout || t.scorched) {
          t.brownout = false;
          t.scorched = false;
          t.temp = Math.min(t.temp, 35);
          t.buildAnim = 1;
          this.spawnTileParticles(x, y, 'repair', 10);
          this.addFloatingText(x, y, 'RESTORED!', '#4ade80');
          repaired++;
        }
      }
    }

    this.rebuildRailNetwork(false);
    this.recalculateMetrics();
    this.emit('sfx', 'repair');
    this.emit(
      'banner',
      repaired > 0
        ? `Emergency Green Subsidy: +$${SUBSIDY_GRANT} & ${repaired} tiles restored!`
        : `Emergency Green Subsidy: +$${SUBSIDY_GRANT} for cooling projects!`,
      'boom'
    );
    return true;
  }

  public triggerHeatSpike(): void {
    if (this.heatSpikeActive) return;
    this.heatSpikeActive = true;
    this.heatSpikeRemaining = HEAT_SPIKE_DURATION;
    this.heatSpikeTimer = 0;
    this.heatSpikeDamageTick = 1.6;
    this.computeTargetTemperatures();
    this.emit('sfx', 'heatSpike');
    this.emit(
      'banner',
      'SUMMER HEAT SPIKE! +6.5°C surge — Overheated blocks risk grid brownouts!',
      'hot'
    );
  }

  public step(dt: number): void {
    const clamped = Math.min(dt, 0.1);
    this.simTime += clamped;

    // Cooldowns
    if (this.subsidyCooldown > 0) {
      this.subsidyCooldown = Math.max(0, this.subsidyCooldown - clamped);
    }
    if (this.boomCooldown > 0) {
      this.boomCooldown = Math.max(0, this.boomCooldown - clamped);
    }
    if (this.boomActive) {
      this.boomRemaining -= clamped;
      if (this.boomRemaining <= 0) {
        this.boomActive = false;
        this.boomRemaining = 0;
      }
    }

    // Heat spike cycle
    if (this.heatSpikeActive) {
      this.heatSpikeRemaining -= clamped;
      this.heatSpikeDamageTick -= clamped;
      if (this.heatSpikeDamageTick <= 0) {
        this.heatSpikeDamageTick = 2.6;
        this.applyHeatSpikeDamage();
      }
      if (this.heatSpikeRemaining <= 0) {
        this.heatSpikeActive = false;
        this.heatSpikeRemaining = 0;
        this.heatwavesSurvived++;
        this.computeTargetTemperatures();
        this.emit('banner', 'Heatwave subsided — surface temperatures normalizing.', 'info');
      }
    } else {
      this.heatSpikeTimer += clamped;
      if (this.heatSpikeTimer >= HEAT_SPIKE_INTERVAL) {
        this.triggerHeatSpike();
      }
    }

    // Smooth temperature diffusion & build animation decay
    let sumTemp = 0;
    let peakTemp = -99;
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const t = this.grid[y][x];
        t.temp += (t.targetTemp - t.temp) * Math.min(1, clamped * 1.45);
        if (t.buildAnim > 0) {
          t.buildAnim = Math.max(0, t.buildAnim - clamped * 2.4);
        }
        sumTemp += t.temp;
        if (t.temp > peakTemp) peakTemp = t.temp;

        // Ambient heat shimmer particles on very hot or scorched tiles
        if ((t.scorched || t.temp > 42.5) && Math.random() < clamped * 0.45) {
          this.spawnTileParticles(x, y, 'heat', 1);
        }
      }
    }
    this.metrics.avgTemp = sumTemp / (this.size * this.size);
    this.metrics.peakTemp = peakTemp;

    // Tax & Commercial Boom cycle
    this.taxTimer += clamped;
    if (this.taxTimer >= TAX_INTERVAL) {
      this.taxTimer -= TAX_INTERVAL;
      this.recalculateMetrics();
      const mult = this.boomActive ? 1.55 : 1.0;
      const earned = Math.round(this.metrics.incomePerCycle * mult);
      this.budget += earned;

      // Check Commercial Boom trigger
      if (
        !this.boomActive &&
        this.boomCooldown <= 0 &&
        this.metrics.walkability >= 65 &&
        this.metrics.brownoutCount === 0
      ) {
        this.boomActive = true;
        this.boomRemaining = 12;
        this.boomCooldown = 28;
        const bonus = 280;
        this.budget += bonus;
        this.emit('sfx', 'boom');
        this.emit(
          'banner',
          `COMMERCIAL BOOM! High walkability attracted green retail (+$${bonus} & 1.5× tax)!`,
          'boom'
        );
        // Celebrate on mixed-use & commercial tiles
        for (let y = 0; y < this.size; y++) {
          for (let x = 0; x < this.size; x++) {
            const t = this.grid[y][x];
            if (t.type === 'mixed_use' || t.type === 'commercial') {
              if (Math.random() < 0.45) {
                this.spawnTileParticles(x, y, 'sparkle', 4);
              }
            }
          }
        }
      }

      // Check Victory Condition
      if (
        !this.victoryAchieved &&
        this.metrics.walkability >= GOAL_WALKABILITY &&
        this.metrics.avgTemp <= GOAL_TEMP &&
        this.metrics.emissions <= GOAL_EMISSIONS
      ) {
        this.victoryAchieved = true;
        this.emit('sfx', 'victory');
        this.emit('victory', this.metrics);
      }

      this.emit('metricsChanged', this.metrics);
    }

    this.updateTrams(clamped);
    this.updateCars(clamped);
    this.updateParticles(clamped);
    this.updateFloatingTexts(clamped);
  }

  private applyHeatSpikeDamage(): void {
    const hotBuildings: Tile[] = [];
    const hotTracks: Tile[] = [];

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const t = this.grid[y][x];
        if (
          !t.coolRoof &&
          !t.brownout &&
          (t.type === 'commercial' || t.type === 'residential' || t.type === 'mixed_use') &&
          t.temp >= BROWNOUT_THRESHOLD
        ) {
          hotBuildings.push(t);
        }
        if (
          !t.scorched &&
          (t.type === 'rail' || t.type === 'station') &&
          !t.coolRoof &&
          t.temp >= SCORCH_THRESHOLD
        ) {
          hotTracks.push(t);
        }
      }
    }

    let triggered = false;
    if (hotBuildings.length > 0 && this.metrics.brownoutCount < 5) {
      // Pick hottest building
      hotBuildings.sort((a, b) => b.temp - a.temp);
      const target = hotBuildings[0];
      target.brownout = true;
      this.addFloatingText(target.x, target.y, 'BROWNOUT!', '#fb7185');
      this.spawnTileParticles(target.x, target.y, 'heat', 8);
      triggered = true;
    }

    if (hotTracks.length > 0 && this.metrics.scorchedCount < 2) {
      hotTracks.sort((a, b) => b.temp - a.temp);
      const rail = hotTracks[0];
      rail.scorched = true;
      this.addFloatingText(rail.x, rail.y, 'SCORCHED RAIL!', '#f97316');
      this.spawnTileParticles(rail.x, rail.y, 'heat', 8);
      triggered = true;
    }

    if (triggered) {
      this.emit('sfx', 'brownout');
      this.recalculateMetrics();
    }
  }

  public computeTargetTemperatures(): void {
    const ambient = BASE_AMBIENT_TEMP + (this.heatSpikeActive ? HEAT_SPIKE_BONUS : 0);

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const tile = this.grid[y][x];
        let temp = ambient + TILE_HEAT_OFFSET[tile.type];
        if (tile.overRoad) temp += 2.2;
        if (tile.coolRoof) temp -= 5.5;

        // Spatial radiation from surrounding tiles (radius 2)
        let influence = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue;
            const dist = Math.abs(dx) + Math.abs(dy);
            if (dist > 2) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (!this.inBounds(nx, ny)) continue;
            const nb = this.grid[ny][nx];

            if (nb.type === 'park') {
              influence += dist === 1 ? -2.7 : -1.25;
            } else if (nb.type === 'parking') {
              influence += dist === 1 ? 1.7 : 0.65;
            } else if (nb.type === 'road') {
              influence += dist === 1 ? 0.75 : 0.25;
            } else if (nb.type === 'commercial' && !nb.coolRoof) {
              influence += dist === 1 ? 0.45 : 0;
            }
            if (nb.coolRoof && dist === 1) {
              influence -= 0.85;
            }
          }
        }

        // Clamp radial influence so extreme clustering stays physically grounded
        influence = Math.max(-10.5, Math.min(8.0, influence));
        tile.targetTemp = Math.max(21.5, Math.min(49.5, temp + influence));
      }
    }
  }

  public rebuildRailNetwork(notifyNewConnection: boolean): void {
    const stations: Tile[] = [];
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const t = this.grid[y][x];
        t.connected = false;
        if (t.type === 'station') stations.push(t);
      }
    }

    const routes: GridPoint[][] = [];
    const pairedKeys = new Set<string>();

    for (let i = 0; i < stations.length; i++) {
      const start = stations[i];
      // BFS to find reachable stations along rail/station tiles
      const visited = new Set<string>();
      const parent = new Map<string, GridPoint | null>();
      const queue: GridPoint[] = [{ x: start.x, y: start.y }];
      const startKey = `${start.x},${start.y}`;
      visited.add(startKey);
      parent.set(startKey, null);

      const foundTargets: Tile[] = [];

      while (queue.length > 0) {
        const cur = queue.shift()!;
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dy] of dirs) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (!this.inBounds(nx, ny)) continue;
          const key = `${nx},${ny}`;
          if (visited.has(key)) continue;
          const nt = this.grid[ny][nx];
          if (!this.isRailTile(nt)) continue;
          visited.add(key);
          parent.set(key, cur);
          if (nt.type === 'station') {
            foundTargets.push(nt);
          }
          queue.push({ x: nx, y: ny });
        }
      }

      if (foundTargets.length > 0) {
        start.connected = true;
        // Connect to the farthest or second station for nice long tram corridors
        const target = foundTargets[foundTargets.length - 1];
        target.connected = true;
        const pairId =
          start.x * 100 + start.y < target.x * 100 + target.y
            ? `${start.x},${start.y}-${target.x},${target.y}`
            : `${target.x},${target.y}-${start.x},${start.y}`;
        if (!pairedKeys.has(pairId)) {
          pairedKeys.add(pairId);
          // Reconstruct path
          const path: GridPoint[] = [];
          let curr: GridPoint | null = { x: target.x, y: target.y };
          while (curr) {
            path.push(curr);
            curr = parent.get(`${curr.x},${curr.y}`) ?? null;
          }
          path.reverse();
          if (path.length >= 2) {
            routes.push(path);
          }
        }
      }
    }

    // Rebuild trams cleanly for active routes (up to 6 trams)
    const activeRoutes = routes.slice(0, 6);
    this.trams = activeRoutes.map((path, idx) => ({
      id: this.nextEntityId++,
      path,
      progress: (idx * 0.37) % Math.max(1, path.length - 1),
      direction: idx % 2 === 0 ? 1 : -1,
      speed: 2.1 + (idx % 3) * 0.25,
      stalled: false,
      color: TRAM_COLORS[idx % TRAM_COLORS.length],
    }));

    const connectedCount = stations.filter((s) => s.connected).length;
    if (notifyNewConnection && connectedCount > this.prevConnectedStations && connectedCount >= 2) {
      this.emit('sfx', 'tramChime');
      this.emit(
        'banner',
        `Light-Rail Line Online! ${this.trams.length} electric tram${this.trams.length > 1 ? 's' : ''} running — emissions dropping!`,
        'boom'
      );
    }
    this.prevConnectedStations = connectedCount;
  }

  private updateTrams(dt: number): void {
    for (const tram of this.trams) {
      if (tram.path.length < 2) continue;
      // Check if any tile on this tram's route is scorched
      let hasScorch = false;
      for (const pt of tram.path) {
        if (this.grid[pt.y][pt.x].scorched) {
          hasScorch = true;
          break;
        }
      }
      tram.stalled = hasScorch;
      if (tram.stalled) continue;

      tram.progress += tram.direction * tram.speed * dt;
      const maxIdx = tram.path.length - 1;
      if (tram.progress >= maxIdx) {
        tram.progress = maxIdx;
        tram.direction = -1;
      } else if (tram.progress <= 0) {
        tram.progress = 0;
        tram.direction = 1;
      }
    }
  }

  private spawnInitialCars(): void {
    this.cars = [];
    const roadTiles: GridPoint[] = [];
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (this.isRoadTraversable(this.grid[y][x])) {
          roadTiles.push({ x, y });
        }
      }
    }
    for (let i = 0; i < 16 && roadTiles.length > 0; i++) {
      const pt = roadTiles[(i * 5) % roadTiles.length];
      this.spawnCarAt(pt.x, pt.y);
    }
  }

  private spawnCarAt(x: number, y: number): void {
    const nb = this.getRoadNeighbors(x, y);
    if (nb.length === 0) return;
    const next = nb[Math.floor(Math.random() * nb.length)];
    this.cars.push({
      id: this.nextEntityId++,
      x,
      y,
      tx: next.x,
      ty: next.y,
      progress: Math.random(),
      speed: 1.15 + Math.random() * 0.55,
      color: CAR_COLORS[this.nextEntityId % CAR_COLORS.length],
      stalled: false,
    });
  }

  private getRoadNeighbors(x: number, y: number): GridPoint[] {
    const out: GridPoint[] = [];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (this.inBounds(nx, ny) && this.isRoadTraversable(this.grid[ny][nx])) {
        out.push({ x: nx, y: ny });
      }
    }
    return out;
  }

  private updateCars(dt: number): void {
    // Target car count scales with emissions (fewer cars as rail ridership grows!)
    const desiredCars = Math.max(3, Math.round((this.metrics.emissions / 100) * 18));
    if (this.cars.length > desiredCars) {
      this.cars.length = desiredCars;
    } else if (this.cars.length < desiredCars && Math.random() < dt * 2) {
      // Find a road tile to spawn on
      for (let tries = 0; tries < 8; tries++) {
        const rx = Math.floor(Math.random() * this.size);
        const ry = Math.floor(Math.random() * this.size);
        if (this.isRoadTraversable(this.grid[ry][rx])) {
          this.spawnCarAt(rx, ry);
          break;
        }
      }
    }

    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];
      if (!this.isRoadTraversable(this.grid[car.y][car.x])) {
        this.cars.splice(i, 1);
        continue;
      }

      // Cars stall if adjacent building has a brownout (traffic signals out!)
      car.stalled = this.metrics.brownoutCount > 0 && this.hasAdjacentBrownout(car.x, car.y);
      if (car.stalled) continue;

      car.progress += car.speed * dt;
      if (car.progress >= 1) {
        const prevX = car.x;
        const prevY = car.y;
        car.x = car.tx;
        car.y = car.ty;
        car.progress = 0;
        const nbs = this.getRoadNeighbors(car.x, car.y);
        if (nbs.length === 0) {
          this.cars.splice(i, 1);
          continue;
        }
        // Prefer continuing forward rather than immediate U-turn
        const forward = nbs.filter((n) => n.x !== prevX || n.y !== prevY);
        const pool = forward.length > 0 ? forward : nbs;
        const next = pool[Math.floor(Math.random() * pool.length)];
        car.tx = next.x;
        car.ty = next.y;
      }

      // Tiny exhaust puff in high-emission state
      if (Math.random() < dt * 0.4) {
        const cx = car.x + (car.tx - car.x) * car.progress;
        const cy = car.y + (car.ty - car.y) * car.progress;
        this.particles.push({
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.4 - Math.random() * 0.2,
          life: 0.7,
          maxLife: 0.7,
          size: 2.5,
          color: 'rgba(148, 163, 184, 0.55)',
          kind: 'smoke',
        });
      }
    }
  }

  private hasAdjacentBrownout(x: number, y: number): boolean {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const t = this.getTile(x + dx, y + dy);
        if (t && t.brownout) return true;
      }
    }
    return false;
  }

  public recalculateMetrics(): void {
    let sumTemp = 0;
    let peakTemp = -99;
    let parkingCount = 0;
    let parkCount = 0;
    let coolRoofCount = 0;
    let brownoutCount = 0;
    let scorchedCount = 0;
    let mixedUseCount = 0;
    let commercialCount = 0;
    let residentialCount = 0;
    let connectedStations = 0;

    const connectedStationCoords: GridPoint[] = [];
    const parkCoords: GridPoint[] = [];

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const t = this.grid[y][x];
        sumTemp += t.temp;
        if (t.temp > peakTemp) peakTemp = t.temp;
        if (t.type === 'parking') parkingCount++;
        if (t.type === 'park') {
          parkCount++;
          parkCoords.push({ x, y });
        }
        if (t.coolRoof) coolRoofCount++;
        if (t.brownout) brownoutCount++;
        if (t.scorched) scorchedCount++;
        if (t.type === 'mixed_use') mixedUseCount++;
        if (t.type === 'commercial') commercialCount++;
        if (t.type === 'residential') residentialCount++;
        if (t.type === 'station' && t.connected) {
          connectedStations++;
          connectedStationCoords.push({ x, y });
        }
      }
    }

    // Coverage score: fraction of inhabited/commercial buildings near connected stations or parks
    let buildingsTotal = 0;
    let transitCovered = 0;
    let parkCovered = 0;

    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const t = this.grid[y][x];
        if (t.type === 'commercial' || t.type === 'residential' || t.type === 'mixed_use') {
          buildingsTotal++;
          if (
            connectedStationCoords.some(
              (s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 3
            )
          ) {
            transitCovered++;
          }
          if (parkCoords.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) <= 2)) {
            parkCovered++;
          }
        }
      }
    }

    const transitRatio = buildingsTotal > 0 ? transitCovered / buildingsTotal : 0;
    const parkRatio = buildingsTotal > 0 ? parkCovered / buildingsTotal : 0;

    const activeTrams = this.trams.filter((tr) => !tr.stalled).length;

    // Walkability (0..100)
    const rawWalk =
      36 +
      transitRatio * 34 +
      parkRatio * 22 +
      Math.min(18, mixedUseCount * 3.0) +
      Math.min(12, connectedStations * 3.2) +
      Math.min(8, parkCount * 0.9) -
      parkingCount * 0.95 -
      brownoutCount * 4.5 -
      scorchedCount * 4.0;
    const walkability = Math.max(0, Math.min(100, Math.round(rawWalk)));

    // Emissions (8%..95%)
    const rawEmit =
      74 +
      parkingCount * 0.85 -
      transitRatio * 32 -
      activeTrams * 6.5 -
      mixedUseCount * 1.6 -
      parkCount * 1.3 -
      coolRoofCount * 0.7 +
      brownoutCount * 2.5;
    const emissions = Math.max(8, Math.min(95, Math.round(rawEmit)));

    // Commute time (11..54 min)
    const rawCommute =
      45 -
      transitRatio * 15 -
      activeTrams * 3.2 -
      mixedUseCount * 0.65 +
      parkingCount * 0.25 +
      brownoutCount * 2.2 +
      scorchedCount * 3.5;
    const commuteMin = Math.max(11, Math.min(54, Math.round(rawCommute)));

    const population =
      residentialCount * 12 + mixedUseCount * 24 + commercialCount * 8;

    // Tax income per 5s cycle
    const activeBuildings =
      commercialCount * 9 + mixedUseCount * 13 + residentialCount * 4;
    const walkBonus = Math.round(walkability * 1.15);
    const transitBonus = activeTrams * 18;
    const outagePenalty = brownoutCount * 18 + scorchedCount * 12;
    const incomePerCycle = Math.max(
      45,
      activeBuildings + walkBonus + transitBonus - outagePenalty
    );

    this.metrics = {
      budget: Math.round(this.budget),
      avgTemp: sumTemp / (this.size * this.size),
      peakTemp,
      walkability,
      emissions,
      commuteMin,
      population,
      connectedStations,
      activeTrams,
      brownoutCount,
      scorchedCount,
      parkingCount,
      parkCount,
      coolRoofCount,
      incomePerCycle,
    };
  }

  public spawnTileParticles(
    gx: number,
    gy: number,
    kind: Particle['kind'],
    count: number
  ): void {
    const palette: Record<Particle['kind'], string[]> = {
      smoke: ['#cbd5e1', '#94a3b8'],
      sparkle: ['#fde047', '#5eead4', '#ffffff'],
      leaf: ['#4ade80', '#22c55e', '#86efac'],
      heat: ['#fb923c', '#f43f5e', '#fde047'],
      repair: ['#38bdf8', '#4ade80', '#fef08a'],
    };
    const colors = palette[kind];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: gx + (Math.random() - 0.5) * 0.55,
        y: gy + (Math.random() - 0.5) * 0.55,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -0.6 - Math.random() * 1.0,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1,
        size: kind === 'heat' ? 3.5 : 3 + Math.random() * 2.5,
        color: colors[i % colors.length],
        kind,
      });
    }
  }

  public addFloatingText(gx: number, gy: number, text: string, color: string): void {
    this.floatingTexts.push({
      wx: gx,
      wy: gy,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt * 0.35;
      p.y += p.vy * dt * 0.35;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }
}

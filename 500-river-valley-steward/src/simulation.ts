import {
  BUILDINGS,
  ERAS,
  GRID_COLS,
  GRID_ROWS,
  RIVER_CENTER_ROWS,
  generateValleyTerrain,
} from './data';
import {
  BadgeRecord,
  BuildingId,
  EraId,
  RaftEntity,
  SimEvent,
  SmogCloud,
  TileState,
  ToolId,
} from './types';

export interface SavedValleyData {
  schemaVersion: number;
  era: EraId;
  coins: number;
  rice: number;
  score: number;
  raftsDelivered: number;
  badges: BadgeRecord[];
  buildings: Array<{ col: number; row: number; id: BuildingId }>;
}

export class ValleySimulation {
  grid: TileState[][] = [];
  era: EraId = 1;
  coins = 180;
  rice = 60;
  population = 24;
  score = 0;

  waterLevel = 42;      // 0..100 (flood danger > 72)
  smogLevel = 0;        // 0..100 (efficiency penalty > 25)
  healthIndex = 82;     // 0..100
  cleanWater = 70;      // 0..100
  cleanGridPct = 0;     // 0..100

  monsoonTimer = 18;
  monsoonActive = false;
  monsoonDuration = 0;

  rafts: RaftEntity[] = [];
  raftsDelivered = 0;
  private nextRaftId = 1;
  private raftSpawnTimer = 6;

  smogClouds: SmogCloud[] = [];
  private nextCloudId = 1;

  badges: BadgeRecord[] = [
    { era: 1, earned: false, earnedAtScore: 0 },
    { era: 2, earned: false, earnedAtScore: 0 },
    { era: 3, earned: false, earnedAtScore: 0 },
    { era: 4, earned: false, earnedAtScore: 0 },
    { era: 5, earned: false, earnedAtScore: 0 },
  ];

  selectedTool: ToolId = 'paddy';
  paused = false;
  elapsedTime = 0;
  private economyAccum = 0;
  private pendingEvents: SimEvent[] = [];

  constructor() {
    this.resetNewValley();
  }

  resetNewValley(): void {
    const terrain = generateValleyTerrain();
    this.grid = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const row: TileState[] = [];
      for (let c = 0; c < GRID_COLS; c++) {
        row.push({
          col: c,
          row: r,
          terrain: terrain[r][c],
          building: null,
          flooded: false,
          protectedByDyke: false,
          builtAtTime: 0,
        });
      }
      this.grid.push(row);
    }

    // Place a charming starter riverside village & starter paddy so the valley feels alive immediately
    this.grid[2][5].building = 'village';
    this.grid[3][4].building = 'paddy';

    this.era = 1;
    this.coins = 180;
    this.rice = 60;
    this.score = 100;
    this.waterLevel = 42;
    this.smogLevel = 0;
    this.healthIndex = 82;
    this.cleanWater = 72;
    this.cleanGridPct = 0;
    this.monsoonTimer = 18;
    this.monsoonActive = false;
    this.monsoonDuration = 0;
    this.rafts = [];
    this.raftsDelivered = 0;
    this.raftSpawnTimer = 5;
    this.smogClouds = [];
    this.selectedTool = 'paddy';
    this.elapsedTime = 0;
    this.economyAccum = 0;
    this.badges = [1, 2, 3, 4, 5].map((e) => ({
      era: e as EraId,
      earned: false,
      earnedAtScore: 0,
    }));

    this.recomputeDerivedStats();
  }

  hydrate(raw: Partial<SavedValleyData> | null | undefined): void {
    if (!raw || typeof raw !== 'object') return;
    this.resetNewValley();
    // Clear starter buildings if save has its own layout
    if (Array.isArray(raw.buildings) && raw.buildings.length > 0) {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          this.grid[r][c].building = null;
        }
      }
      for (const b of raw.buildings) {
        if (
          b &&
          Number.isInteger(b.row) &&
          Number.isInteger(b.col) &&
          b.row >= 0 &&
          b.row < GRID_ROWS &&
          b.col >= 0 &&
          b.col < GRID_COLS &&
          BUILDINGS[b.id]
        ) {
          this.grid[b.row][b.col].building = b.id;
        }
      }
    }

    if (raw.era && raw.era >= 1 && raw.era <= 5) this.era = raw.era;
    if (Number.isFinite(raw.coins)) this.coins = Math.max(0, raw.coins!);
    if (Number.isFinite(raw.rice)) this.rice = Math.max(0, raw.rice!);
    if (Number.isFinite(raw.score)) this.score = Math.max(0, raw.score!);
    if (Number.isFinite(raw.raftsDelivered)) {
      this.raftsDelivered = Math.max(0, raw.raftsDelivered!);
    }
    if (Array.isArray(raw.badges)) {
      for (const b of raw.badges) {
        const target = this.badges.find((x) => x.era === b?.era);
        if (target && typeof b.earned === 'boolean') {
          target.earned = b.earned;
          target.earnedAtScore = Number.isFinite(b.earnedAtScore) ? b.earnedAtScore : 0;
        }
      }
    }
    this.recomputeDerivedStats();
  }

  serialize(): SavedValleyData {
    const buildings: Array<{ col: number; row: number; id: BuildingId }> = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const b = this.grid[r][c].building;
        if (b) buildings.push({ col: c, row: r, id: b });
      }
    }
    return {
      schemaVersion: 1,
      era: this.era,
      coins: Math.round(this.coins),
      rice: Math.round(this.rice),
      score: Math.round(this.score),
      raftsDelivered: this.raftsDelivered,
      badges: this.badges.map((b) => ({ ...b })),
      buildings,
    };
  }

  drainEvents(): SimEvent[] {
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  countBuildings(id: BuildingId): number {
    let n = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (this.grid[r][c].building === id) n++;
      }
    }
    return n;
  }

  canPlaceBuilding(col: number, row: number, id: BuildingId): { ok: boolean; reason?: string } {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
      return { ok: false, reason: 'Outside valley bounds' };
    }
    const def = BUILDINGS[id];
    if (def.era > this.era) {
      return { ok: false, reason: `Unlocks in Era ${def.era}` };
    }
    const tile = this.grid[row][col];
    if (tile.building !== null) {
      return { ok: false, reason: 'Tile already occupied' };
    }
    if (!def.allowedTerrain.includes(tile.terrain)) {
      const allowed = def.allowedTerrain.join(' or ');
      return { ok: false, reason: `Requires ${allowed} terrain` };
    }
    if (this.coins < def.cost) {
      return { ok: false, reason: `Needs ${def.cost} Coins` };
    }
    return { ok: true };
  }

  applyToolAt(col: number, row: number): boolean {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return false;
    const tile = this.grid[row][col];

    if (this.selectedTool === 'demolish') {
      if (!tile.building) return false;
      const refund = Math.round(BUILDINGS[tile.building].cost * 0.5);
      tile.building = null;
      this.coins += refund;
      this.recomputeDerivedStats();
      this.pendingEvents.push({
        type: 'demolish',
        col,
        row,
        text: `+${refund} Coins`,
        color: '#f2c45a',
      });
      return true;
    }

    if (this.selectedTool === 'launch_raft') {
      return this.launchBambooRaft();
    }

    const id = this.selectedTool;
    const check = this.canPlaceBuilding(col, row, id);
    if (!check.ok) {
      if (check.reason) {
        this.pendingEvents.push({
          type: 'toast',
          text: check.reason,
          alert: true,
        });
      }
      return false;
    }

    const def = BUILDINGS[id];
    this.coins -= def.cost;
    tile.building = id;
    tile.builtAtTime = this.elapsedTime;
    this.score += 45 + def.era * 15;
    this.recomputeDerivedStats();

    this.pendingEvents.push({
      type: 'build',
      col,
      row,
      text: `${def.shortName} Built!`,
      color: '#9cf5c7',
    });

    // Launching a dock immediately launches a welcoming raft!
    if (id === 'dock') {
      this.launchBambooRaft(true);
    }

    return true;
  }

  launchBambooRaft(freeLaunch = false): boolean {
    if (this.era < 2) {
      this.pendingEvents.push({
        type: 'toast',
        text: 'Unlock Era 2 (Maritime Trade) to launch bamboo rafts!',
        alert: true,
      });
      return false;
    }
    const docks = this.countBuildings('dock');
    if (docks === 0) {
      this.pendingEvents.push({
        type: 'toast',
        text: 'Build a River Trade Dock on a riverbank first!',
        alert: true,
      });
      return false;
    }
    if (this.rafts.length >= 6) {
      this.pendingEvents.push({
        type: 'toast',
        text: 'River traffic is full! Wait for a raft to deliver.',
      });
      return false;
    }

    const cargoRice = freeLaunch ? 6 : Math.min(12, Math.max(3, Math.floor(this.rice * 0.15)));
    if (!freeLaunch && this.rice >= cargoRice) {
      this.rice -= cargoRice;
    }
    const cargoSpice = Math.round((cargoRice * 2) / 3); // 3:2 balanced cargo ratio!
    const rewardCoins = 28 + docks * 10 + cargoRice * 2;

    this.rafts.push({
      id: this.nextRaftId++,
      progress: 0.02,
      speed: 0.075 + Math.min(0.04, this.waterLevel * 0.0005),
      cargoRice,
      cargoSpice,
      rewardCoins,
    });

    this.pendingEvents.push({
      type: 'raft_launch',
      col: 1,
      row: RIVER_CENTER_ROWS[1],
      text: `Raft Launched (${cargoRice}:${cargoSpice})`,
      color: '#88e8f2',
    });
    return true;
  }

  getEngineeringGoalStatus(): { met: boolean; progressText: string } {
    if (this.era === 1) {
      const paddies = this.countBuildings('paddy');
      const dykes = this.countBuildings('dyke');
      const met = paddies >= 3 && dykes >= 2;
      return {
        met,
        progressText: `Paddies ${paddies}/3 • Dykes ${dykes}/2${met ? ' — Ready to Verify!' : ''}`,
      };
    }
    if (this.era === 2) {
      const docks = this.countBuildings('dock');
      const met = docks >= 2 && this.raftsDelivered >= 3;
      return {
        met,
        progressText: `Docks ${docks}/2 • Rafts Delivered ${this.raftsDelivered}/3${met ? ' — Ready to Verify!' : ''}`,
      };
    }
    if (this.era === 3) {
      const mills = this.countBuildings('mill');
      const roofs = this.countBuildings('greenroof');
      const met = mills >= 2 && roofs >= 2 && this.smogLevel <= 25;
      return {
        met,
        progressText: `Mills ${mills}/2 • Green Roofs ${roofs}/2 • Smog ${Math.round(this.smogLevel)}% (≤25%)${met ? ' — Ready!' : ''}`,
      };
    }
    if (this.era === 4) {
      const clinics = this.countBuildings('clinic');
      const waterworks = this.countBuildings('waterworks');
      const met = clinics >= 1 && waterworks >= 1 && this.healthIndex >= 85;
      return {
        met,
        progressText: `Clinics ${clinics}/1 • Waterworks ${waterworks}/1 • Health ${Math.round(this.healthIndex)}% (≥85%)${met ? ' — Ready!' : ''}`,
      };
    }
    // Era 5
    const solars = this.countBuildings('solar');
    const hubs = this.countBuildings('civic_hub');
    const met = solars >= 2 && hubs >= 1 && this.cleanGridPct >= 100 && this.smogLevel <= 10;
    const allEarned = this.badges.every((b) => b.earned);
    if (allEarned) {
      return {
        met: false,
        progressText: 'All 5 Era Badges Earned! Valley thriving in Solar Sandbox.',
      };
    }
    return {
      met,
      progressText: `Solar ${solars}/2 • Civic Hub ${hubs}/1 • Grid ${Math.round(this.cleanGridPct)}%${met ? ' — Ready!' : ''}`,
    };
  }

  completeCurrentEraMastery(): boolean {
    const badge = this.badges.find((b) => b.era === this.era);
    if (badge && !badge.earned) {
      badge.earned = true;
      badge.earnedAtScore = Math.round(this.score);
    }
    this.score += 250 * this.era;
    this.coins += 90 + this.era * 25;

    const unlockedNext = this.era < 5;
    if (this.era < 5) {
      this.era = (this.era + 1) as EraId;
      // Auto-select flagship building of the new era
      const eraTool: Record<EraId, ToolId> = {
        1: 'paddy',
        2: 'dock',
        3: 'mill',
        4: 'clinic',
        5: 'solar',
      };
      this.selectedTool = eraTool[this.era];
    }

    this.recomputeDerivedStats();
    this.pendingEvents.push({
      type: 'era_unlock',
      text: unlockedNext
        ? `Era ${this.era}: ${ERAS[this.era].name} Unlocked!`
        : 'Grand Steward Capstone Complete!',
      color: '#f4cd74',
    });
    return unlockedNext;
  }

  recomputeDerivedStats(): void {
    // 1. Mark dyke-protected tiles (Manhattan distance <= 2 from any dyke)
    const dykeCoords: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        this.grid[r][c].protectedByDyke = false;
        if (this.grid[r][c].building === 'dyke') {
          dykeCoords.push({ r, c });
        }
      }
    }
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        for (const d of dykeCoords) {
          if (Math.abs(d.r - r) + Math.abs(d.c - c) <= 2) {
            this.grid[r][c].protectedByDyke = true;
            break;
          }
        }
      }
    }

    // 2. Tally population, clean water, health target, and clean energy grid
    let pop = 10;
    let cw = 64;
    let healthBase = 72;
    let energyGen = 0;
    let energyDemand = 12; // baseline town demand

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const b = this.grid[r][c].building;
        if (!b) continue;
        const def = BUILDINGS[b];
        pop += def.popBonus;
        cw += def.cleanWaterBonus;
        healthBase += def.healthBonus;
        if (def.energyMw > 0) energyGen += def.energyMw;
        else if (def.energyMw < 0) energyDemand += Math.abs(def.energyMw);
      }
    }

    this.population = pop;
    this.cleanWater = Math.max(15, Math.min(100, cw - this.smogLevel * 0.25));
    const riceHealthBonus = this.rice >= 20 ? 6 : -8;
    const smogPenalty = this.smogLevel * 0.45;
    const floodPenalty = this.monsoonActive && dykeCoords.length < 2 ? 8 : 0;
    this.healthIndex = Math.max(
      20,
      Math.min(100, healthBase + (this.cleanWater - 65) * 0.25 + riceHealthBonus - smogPenalty - floodPenalty)
    );
    this.cleanGridPct = energyDemand > 0 ? Math.min(100, Math.round((energyGen / energyDemand) * 100)) : 0;
  }

  step(dt: number): void {
    if (this.paused || dt <= 0) return;
    const clampedDt = Math.min(dt, 0.25);
    this.elapsedTime += clampedDt;

    // 1. Monsoon & Water Level Cycle
    const dykes = this.countBuildings('dyke');
    const waterworks = this.countBuildings('waterworks');
    const floodMitigation = dykes * 9 + waterworks * 6;

    if (!this.monsoonActive) {
      this.monsoonTimer -= clampedDt;
      const targetNormalWater = 42 + Math.sin(this.elapsedTime * 0.45) * 5;
      this.waterLevel += (targetNormalWater - this.waterLevel) * clampedDt * 1.4;
      if (this.monsoonTimer <= 0) {
        this.monsoonActive = true;
        this.monsoonDuration = 10;
        this.pendingEvents.push({
          type: 'monsoon_start',
          text:
            dykes >= 2
              ? 'Monsoon Surge! Your Flood Dykes are holding the river!'
              : 'Monsoon Flood Surge! Build Flood Dykes on riverbanks!',
          alert: dykes < 2,
        });
      }
    } else {
      this.monsoonDuration -= clampedDt;
      const peakWater = Math.max(54, 92 - floodMitigation);
      this.waterLevel += (peakWater - this.waterLevel) * clampedDt * 1.1;
      if (this.monsoonDuration <= 0) {
        this.monsoonActive = false;
        this.monsoonTimer = 26;
        this.pendingEvents.push({
          type: 'monsoon_end',
          text: 'Monsoon receding — fertile silt enriches the valley!',
        });
      }
    }

    // Update tile flood states
    const isFloodHeight = this.waterLevel > 72;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.grid[r][c];
        t.flooded = isFloodHeight && t.terrain === 'bank' && !t.protectedByDyke && t.building !== 'dyke';
      }
    }

    // 2. Bamboo Rafts gliding downstream
    const docks = this.countBuildings('dock');
    if (this.era >= 2 && docks > 0) {
      this.raftSpawnTimer -= clampedDt;
      if (this.raftSpawnTimer <= 0 && this.rafts.length < Math.min(5, docks + 1)) {
        this.raftSpawnTimer = Math.max(5.5, 11 - docks * 1.8);
        this.launchBambooRaft(true);
      }
    }

    for (let i = this.rafts.length - 1; i >= 0; i--) {
      const raft = this.rafts[i];
      raft.progress += raft.speed * clampedDt;
      if (raft.progress >= 1.0) {
        this.rafts.splice(i, 1);
        this.raftsDelivered++;
        this.coins += raft.rewardCoins;
        this.score += 60;
        this.pendingEvents.push({
          type: 'raft_deliver',
          col: GRID_COLS - 1,
          row: RIVER_CENTER_ROWS[GRID_COLS - 1],
          text: `+${raft.rewardCoins} Trade Coins!`,
          color: '#f4cd74',
        });
      }
    }

    // 3. Smog Dynamics & Drifting Smog Clouds
    let netSmogRate = 0;
    let millCount = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const b = this.grid[r][c].building;
        if (!b) continue;
        netSmogRate += BUILDINGS[b].smogRate;
        if (b === 'mill') millCount++;
      }
    }
    // Gentle natural breeze dispersion if no mills are running
    if (millCount === 0) netSmogRate -= 2.5;
    this.smogLevel = Math.max(0, Math.min(100, this.smogLevel + netSmogRate * clampedDt * 0.75));

    const desiredClouds = this.smogLevel > 8 ? Math.min(14, Math.ceil(this.smogLevel / 8)) : 0;
    while (this.smogClouds.length < desiredClouds) {
      this.smogClouds.push({
        id: this.nextCloudId++,
        x: Math.random(),
        y: 0.15 + Math.random() * 0.7,
        vx: 0.015 + Math.random() * 0.02,
        vy: (Math.random() - 0.5) * 0.008,
        radius: 0.055 + Math.random() * 0.045,
        alpha: 0.25 + Math.random() * 0.25,
      });
    }
    while (this.smogClouds.length > desiredClouds) {
      this.smogClouds.pop();
    }
    for (const cloud of this.smogClouds) {
      cloud.x += cloud.vx * clampedDt;
      cloud.y += cloud.vy * clampedDt;
      if (cloud.x > 1.1) cloud.x = -0.1;
      if (cloud.y < 0.08 || cloud.y > 0.92) cloud.vy *= -1;
    }

    // 4. Economy & Health Tick (every 1.0s)
    this.economyAccum += clampedDt;
    if (this.economyAccum >= 1.0) {
      this.economyAccum -= 1.0;
      const smogEfficiency = this.smogLevel > 25 ? Math.max(0.45, 1 - (this.smogLevel - 25) * 0.008) : 1.0;

      let coinGain = 1.5; // baseline valley trade
      let riceGain = 0.5;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (!tile.building) continue;
          const def = BUILDINGS[tile.building];
          const tileMult = tile.flooded ? 0.35 : 1.0;
          coinGain += def.coinRate * tileMult * smogEfficiency;
          riceGain += def.riceRate * tileMult * (tile.terrain === 'bank' && tile.building === 'paddy' ? 1.2 : 1.0);
        }
      }

      this.coins = Math.max(0, this.coins + coinGain);
      this.rice = Math.max(0, this.rice + riceGain);
      this.score += Math.max(1, Math.round((coinGain + Math.max(0, riceGain)) * 0.35));
      this.recomputeDerivedStats();
    }
  }
}

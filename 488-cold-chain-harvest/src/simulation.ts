import EventEmitter from 'eventemitter3';
import {
  BUILDING_CONFIG,
  CENTER_X,
  CENTER_Y,
  CYCLE_SECONDS,
  GRID_SIZE,
  RING_CONFIG,
  type BuildingType,
  type DeliveryPopup,
  type Point2D,
  type RingTier,
  type ScreenState,
  type Shipment,
  type ShockState,
  type ShockType,
  type SimSnapshot,
  type TileData,
  type ToolType,
} from './types';

export interface SimEvents {
  stateChanged: (snap: SimSnapshot) => void;
  tileUpdated: (tile: TileData) => void;
  sfx: (key: 'place' | 'harvest' | 'dispatch' | 'spoil' | 'shock' | 'levelup' | 'click') => void;
  popup: (popup: DeliveryPopup) => void;
}

const SHOCK_ORDER: Exclude<ShockType, 'none'>[] = ['drought', 'fuel_spike', 'market_boom'];

export class GameSimulation extends EventEmitter<SimEvents> {
  public tiles: TileData[][] = [];
  public shipments: Shipment[] = [];
  public popups: DeliveryPopup[] = [];

  public screen: ScreenState = 'title';
  public budget = 260;
  public foodSecurity = 78;
  public score = 0;
  public cycle = 1;
  public cycleTimer = 0;
  public metropolisLevel = 1;
  public growthProgress = 0;

  public caloriesDelivered = 0;
  public freshDelivered = 0;
  public grainDelivered = 0;

  public totalFreshnessSum = 90;
  public deliveriesCount = 1;
  public spoilageCount = 0;

  public cropSubsidy = false;
  public localBoost = false;
  public speedMultiplier: 1 | 2 = 1;
  public paused = false;
  public endlessMode = false;

  public shock: ShockState = {
    phase: 'calm',
    type: 'none',
    timer: 26,
    duration: 26,
  };

  private nextShockIndex = 0;
  private nextShipmentId = 1;
  private nextPopupId = 1;
  private emitAccum = 0;

  constructor() {
    super();
    this.reset('title');
  }

  public reset(initialScreen: ScreenState = 'playing'): void {
    this.screen = initialScreen;
    this.budget = 260;
    this.foodSecurity = 78;
    this.score = 0;
    this.cycle = 1;
    this.cycleTimer = 0;
    this.metropolisLevel = 1;
    this.growthProgress = 0;
    this.caloriesDelivered = 0;
    this.freshDelivered = 0;
    this.grainDelivered = 0;
    this.totalFreshnessSum = 92;
    this.deliveriesCount = 1;
    this.spoilageCount = 0;
    this.cropSubsidy = false;
    this.localBoost = false;
    this.speedMultiplier = 1;
    this.paused = false;
    this.endlessMode = false;
    this.shipments = [];
    this.popups = [];
    this.nextShockIndex = 0;
    this.shock = {
      phase: 'calm',
      type: 'none',
      timer: 24,
      duration: 24,
    };

    this.tiles = [];
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      const row: TileData[] = [];
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const dx = gx - CENTER_X;
        const dy = gy - CENTER_Y;
        const dist = Math.hypot(dx, dy);
        const cheb = Math.max(Math.abs(dx), Math.abs(dy));
        let ring: RingTier = 3;
        if (cheb === 0) ring = 0;
        else if (cheb === 1) ring = 1;
        else if (cheb === 2) ring = 2;
        else ring = 3;

        row.push({
          gx,
          gy,
          ring,
          distance: dist,
          building: cheb === 0 ? 'metropolis' : 'none',
          harvestProgress: 0,
          chilled: false,
          railLinked: false,
          activeRail: false,
        });
      }
      this.tiles.push(row);
    }

    // Starter Von Thunen farms so deliveries are immediately alive
    this.tiles[CENTER_Y][CENTER_X - 1].building = 'dairy';
    this.tiles[CENTER_Y][CENTER_X - 1].harvestProgress = 0.65;
    this.tiles[CENTER_Y][CENTER_X + 3].building = 'grain';
    this.tiles[CENTER_Y][CENTER_X + 3].harvestProgress = 0.55;

    this.recomputeNetworks();
    this.emit('stateChanged', this.getSnapshot());
  }

  public startGame(): void {
    if (this.screen === 'title') {
      this.screen = 'playing';
      this.paused = false;
      this.emit('stateChanged', this.getSnapshot());
    }
  }

  public continueEndless(): void {
    this.endlessMode = true;
    this.screen = 'playing';
    this.paused = false;
    this.emit('stateChanged', this.getSnapshot());
  }

  public getTile(gx: number, gy: number): TileData | null {
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
    return this.tiles[gy][gx];
  }

  public getCaloriesDemand(): number {
    // Scales smoothly from 115 at Lv 1 to 320 at Lv 5+
    const base = 115 + (this.metropolisLevel - 1) * 52;
    return this.shock.phase === 'active' && this.shock.type === 'market_boom'
      ? Math.round(base * 1.15)
      : base;
  }

  public getVarietyTargetFreshRatio(): number {
    return this.shock.phase === 'active' && this.shock.type === 'market_boom' ? 0.48 : 0.32;
  }

  public canPlace(gx: number, gy: number, tool: ToolType): { ok: boolean; reason: string } {
    const tile = this.getTile(gx, gy);
    if (!tile) return { ok: false, reason: 'Out of bounds' };
    if (tile.building === 'metropolis') return { ok: false, reason: 'Metropolis Hub cannot be altered' };

    if (tool === 'clear') {
      if (tile.building === 'none') return { ok: false, reason: 'Tile is already empty' };
      return { ok: true, reason: 'Demolish for 50% refund' };
    }

    const cfg = BUILDING_CONFIG[tool];
    if (tile.building !== 'none') {
      return { ok: false, reason: 'Clear existing structure first' };
    }
    if (this.budget < cfg.cost) {
      return { ok: false, reason: `Need $${cfg.cost} (have $${Math.floor(this.budget)})` };
    }
    return { ok: true, reason: `Build ${cfg.label} ($${cfg.cost})` };
  }

  public placeTool(gx: number, gy: number, tool: ToolType): boolean {
    if (this.screen !== 'playing') return false;
    const check = this.canPlace(gx, gy, tool);
    if (!check.ok) return false;

    const tile = this.tiles[gy][gx];
    if (tool === 'clear') {
      if (tile.building !== 'none' && tile.building !== 'metropolis') {
        const refund = Math.round(BUILDING_CONFIG[tile.building].cost * 0.5);
        this.budget += refund;
        tile.building = 'none';
        tile.harvestProgress = 0;
        this.recomputeNetworks();
        this.emit('tileUpdated', tile);
        this.emit('sfx', 'click');
        this.addPopup(gx, gy, `+$${refund}`, 'Cleared', '#5d4a36');
        this.emit('stateChanged', this.getSnapshot());
        return true;
      }
      return false;
    }

    const cfg = BUILDING_CONFIG[tool];
    this.budget -= cfg.cost;
    tile.building = tool;
    tile.harvestProgress = 0.25;
    this.recomputeNetworks();
    this.emit('tileUpdated', tile);
    this.emit('sfx', 'place');

    // Warn player immediately if placing perishable dairy in outer ring without cold chain
    if (tool === 'dairy' && tile.ring === 3 && !tile.chilled && !tile.railLinked) {
      this.addPopup(gx, gy, 'High Spoilage Risk!', 'Add Cold Hub or Rail', '#b5302a');
    } else if (tool === 'rail' && !tile.activeRail) {
      this.addPopup(gx, gy, 'Unlinked Rail', 'Connect to City', '#c77d1c');
    } else if (tool === 'cold_hub') {
      this.addPopup(gx, gy, 'Cold Zone Active', '-65% Spoilage', '#2a789c');
    } else {
      this.addPopup(gx, gy, `-$${cfg.cost}`, cfg.label, '#4a7846');
    }

    this.emit('stateChanged', this.getSnapshot());
    return true;
  }

  public toggleSubsidy(): void {
    if (this.screen !== 'playing') return;
    this.cropSubsidy = !this.cropSubsidy;
    this.emit('sfx', 'click');
    this.emit('stateChanged', this.getSnapshot());
  }

  public toggleLocalBoost(): void {
    if (this.screen !== 'playing') return;
    this.localBoost = !this.localBoost;
    this.emit('sfx', 'click');
    this.emit('stateChanged', this.getSnapshot());
  }

  public toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.emit('sfx', 'click');
    this.emit('stateChanged', this.getSnapshot());
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.emit('sfx', 'click');
    this.emit('stateChanged', this.getSnapshot());
  }

  public triggerShockNow(type: Exclude<ShockType, 'none'>): void {
    this.shock = {
      phase: 'active',
      type,
      timer: 20,
      duration: 20,
    };
    this.emit('sfx', 'shock');
    this.emit('stateChanged', this.getSnapshot());
  }

  public recomputeNetworks(): void {
    // 1. Reset flags
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.tiles[gy][gx];
        t.chilled = false;
        t.activeRail = false;
        t.railLinked = false;
      }
    }

    // 2. Cold-Storage Hub chill aura (Chebyshev radius 1 -> 8 surrounding tiles)
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        if (this.tiles[gy][gx].building === 'cold_hub') {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nb = this.getTile(gx + dx, gy + dy);
              if (nb) nb.chilled = true;
            }
          }
        }
      }
    }

    // 3. BFS from Metropolis (4,4) through orthogonal rail tiles to mark activeRail
    const queue: Point2D[] = [{ gx: CENTER_X, gy: CENTER_Y }];
    const visited = new Set<string>([`${CENTER_X},${CENTER_Y}`]);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const [dx, dy] of dirs) {
        const nx = curr.gx + dx;
        const ny = curr.gy + dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        const nb = this.getTile(nx, ny);
        if (nb && nb.building === 'rail') {
          visited.add(key);
          nb.activeRail = true;
          queue.push({ gx: nx, gy: ny });
        }
      }
    }

    // 4. Farms orthogonally adjacent to an activeRail tile become railLinked
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.tiles[gy][gx];
        if (t.building === 'dairy' || t.building === 'grain') {
          for (const [dx, dy] of dirs) {
            const nb = this.getTile(gx + dx, gy + dy);
            if (nb && nb.activeRail) {
              t.railLinked = true;
              break;
            }
          }
        }
      }
    }
  }

  public estimateFreshness(gx: number, gy: number, cargo: 'dairy' | 'grain'): { freshness: number; mode: 'truck' | 'rail'; chilled: boolean } {
    const tile = this.getTile(gx, gy);
    if (!tile) return { freshness: 100, mode: 'truck', chilled: false };

    // Check if tile would be chilled or rail-linked
    let chilled = tile.chilled;
    let railLinked = tile.railLinked;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nb = this.getTile(gx + dx, gy + dy);
        if (nb?.building === 'cold_hub') chilled = true;
      }
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nb = this.getTile(gx + dx, gy + dy);
      if (nb?.activeRail) railLinked = true;
    }

    const mode: 'truck' | 'rail' = railLinked ? 'rail' : 'truck';
    const path = this.buildPathToCity(gx, gy, mode === 'rail');
    const pathLen = this.measurePathLength(path);
    const speed = this.getVehicleSpeed(mode, tile.ring);
    const transitSec = pathLen / Math.max(0.2, speed);
    const spoilRate = this.getSpoilRate(cargo, mode, chilled);
    const freshness = Math.max(5, Math.min(100, Math.round(100 - transitSec * spoilRate)));
    return { freshness, mode, chilled };
  }

  private getVehicleSpeed(mode: 'truck' | 'rail', originRing: RingTier): number {
    if (mode === 'rail') return 2.45;
    let speed = 0.92;
    if (this.shock.phase === 'active' && this.shock.type === 'fuel_spike') {
      speed *= this.localBoost ? 0.9 : 0.74;
    } else if (this.localBoost && originRing <= 2) {
      speed *= 1.18;
    }
    return speed;
  }

  private getSpoilRate(cargo: 'dairy' | 'grain', mode: 'truck' | 'rail', chilled: boolean): number {
    let rate = BUILDING_CONFIG[cargo].spoilPerSec;
    if (mode === 'rail') {
      rate *= 0.2; // Refrigerated railcar slashes spoilage by 80%
    } else if (chilled) {
      rate *= 0.35; // Cold-Storage Hub slashes spoilage by 65%
    }
    return rate;
  }

  private buildPathToCity(startGx: number, startGy: number, useRail: boolean): Point2D[] {
    if (useRail) {
      // Find shortest path through activeRail tiles to Metropolis (4,4)
      const startKey = `${startGx},${startGy}`;
      const queue: Point2D[] = [{ gx: startGx, gy: startGy }];
      const parent = new Map<string, Point2D | null>([[startKey, null]]);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let found = false;

      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (curr.gx === CENTER_X && curr.gy === CENTER_Y) {
          found = true;
          break;
        }
        for (const [dx, dy] of dirs) {
          const nx = curr.gx + dx;
          const ny = curr.gy + dy;
          const key = `${nx},${ny}`;
          if (parent.has(key)) continue;
          const nb = this.getTile(nx, ny);
          if (nb && (nb.activeRail || nb.building === 'metropolis')) {
            parent.set(key, curr);
            queue.push({ gx: nx, gy: ny });
          }
        }
      }

      if (found) {
        const path: Point2D[] = [];
        let cur: Point2D | null = { gx: CENTER_X, gy: CENTER_Y };
        while (cur) {
          path.push(cur);
          cur = parent.get(`${cur.gx},${cur.gy}`) ?? null;
        }
        path.reverse();
        return path;
      }
    }

    // Truck route: direct line to Metropolis with a gentle elbow if off-axis
    if (startGx === CENTER_X || startGy === CENTER_Y) {
      return [
        { gx: startGx, gy: startGy },
        { gx: CENTER_X, gy: CENTER_Y },
      ];
    }
    return [
      { gx: startGx, gy: startGy },
      { gx: CENTER_X, gy: startGy },
      { gx: CENTER_X, gy: CENTER_Y },
    ];
  }

  private measurePathLength(path: Point2D[]): number {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += Math.hypot(path[i].gx - path[i - 1].gx, path[i].gy - path[i - 1].gy);
    }
    return Math.max(0.5, total);
  }

  public step(rawDtSeconds: number): void {
    const clampedDt = Math.min(Math.max(rawDtSeconds, 0), 0.1);
    if (this.screen === 'gameover' || this.screen === 'victory') return;
    if (this.paused && this.screen === 'playing') return;

    // On title screen, run gentle live demo of trucks without draining food security
    const dt = clampedDt * (this.screen === 'title' ? 0.75 : this.speedMultiplier);

    // 1. Advance farm harvests
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.tiles[gy][gx];
        if (tile.building !== 'dairy' && tile.building !== 'grain') continue;

        const cfg = BUILDING_CONFIG[tile.building];
        let rateMult = 1.0;

        // Regional Drought hits Outer Ring grain farms hard unless subsidized
        if (
          this.screen === 'playing' &&
          this.shock.phase === 'active' &&
          this.shock.type === 'drought' &&
          tile.building === 'grain' &&
          tile.ring === 3
        ) {
          rateMult *= this.cropSubsidy ? 0.8 : 0.35;
        } else if (this.cropSubsidy && this.screen === 'playing') {
          rateMult *= 1.25;
        }

        tile.harvestProgress += (dt / cfg.harvestSeconds) * rateMult;
        if (tile.harvestProgress >= 1) {
          tile.harvestProgress -= 1;
          this.dispatchShipment(tile);
        }
      }
    }

    // 2. Advance active shipments
    for (let i = this.shipments.length - 1; i >= 0; i--) {
      const s = this.shipments[i];
      s.freshness = Math.max(5, s.freshness - s.spoilRatePerSec * dt);

      let remainingDist = s.speedTilesPerSec * dt;
      while (remainingDist > 0 && s.segmentIndex < s.path.length - 1) {
        const a = s.path[s.segmentIndex];
        const b = s.path[s.segmentIndex + 1];
        const segLen = Math.max(0.001, Math.hypot(b.gx - a.gx, b.gy - a.gy));
        const distLeftInSeg = (1 - s.segmentT) * segLen;

        if (remainingDist >= distLeftInSeg) {
          remainingDist -= distLeftInSeg;
          s.segmentIndex++;
          s.segmentT = 0;
        } else {
          s.segmentT += remainingDist / segLen;
          remainingDist = 0;
        }
      }

      if (s.segmentIndex >= s.path.length - 1) {
        this.arriveShipment(s);
        this.shipments.splice(i, 1);
      } else {
        const a = s.path[s.segmentIndex];
        const b = s.path[s.segmentIndex + 1];
        s.gx = a.gx + (b.gx - a.gx) * s.segmentT;
        s.gy = a.gy + (b.gy - a.gy) * s.segmentT;
        s.angle = Math.atan2(b.gy - a.gy, b.gx - a.gx);
      }
    }

    // 3. Advance popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].ttl -= clampedDt;
      if (this.popups[i].ttl <= 0) {
        this.popups.splice(i, 1);
      }
    }

    if (this.screen !== 'playing') return;

    // 4. Advance Shock scheduler
    this.shock.timer -= dt;
    if (this.shock.timer <= 0) {
      if (this.shock.phase === 'calm') {
        const nextType = SHOCK_ORDER[this.nextShockIndex % SHOCK_ORDER.length];
        this.nextShockIndex++;
        this.shock = { phase: 'warning', type: nextType, timer: 5, duration: 5 };
        this.emit('sfx', 'shock');
      } else if (this.shock.phase === 'warning') {
        this.shock = { phase: 'active', type: this.shock.type, timer: 20, duration: 20 };
        this.emit('sfx', 'shock');
      } else {
        this.shock = { phase: 'calm', type: 'none', timer: 22, duration: 22 };
      }
      this.emit('stateChanged', this.getSnapshot());
    }

    // 5. Advance Economic & Food Security Cycle
    this.cycleTimer += dt;
    if (this.cycleTimer >= CYCLE_SECONDS) {
      this.cycleTimer -= CYCLE_SECONDS;
      this.settleCycle();
    }

    // 6. Throttled UI state sync (~5 Hz)
    this.emitAccum += clampedDt;
    if (this.emitAccum >= 0.2) {
      this.emitAccum = 0;
      this.emit('stateChanged', this.getSnapshot());
    }
  }

  private dispatchShipment(tile: TileData): void {
    const cargo = tile.building as 'dairy' | 'grain';
    const cfg = BUILDING_CONFIG[cargo];
    const mode: 'truck' | 'rail' = tile.railLinked ? 'rail' : 'truck';
    const path = this.buildPathToCity(tile.gx, tile.gy, mode === 'rail');
    const speed = this.getVehicleSpeed(mode, tile.ring);
    const spoilRate = this.getSpoilRate(cargo, mode, tile.chilled);

    let transportCost = mode === 'rail' ? 2 : Math.round(tile.distance * 2.5);
    if (mode === 'truck' && this.shock.phase === 'active' && this.shock.type === 'fuel_spike') {
      transportCost = Math.round(transportCost * (this.localBoost ? 1.15 : 2.1));
    }

    const shipment: Shipment = {
      id: this.nextShipmentId++,
      cargo,
      mode,
      chilled: tile.chilled || mode === 'rail',
      path,
      segmentIndex: 0,
      segmentT: 0,
      gx: tile.gx,
      gy: tile.gy,
      angle: Math.atan2(path[1].gy - path[0].gy, path[1].gx - path[0].gx),
      freshness: 100,
      spoilRatePerSec: spoilRate,
      speedTilesPerSec: speed,
      baseCalories: cfg.baseCalories,
      baseValue: cfg.baseValue,
      transportCost,
    };

    this.shipments.push(shipment);
    if (this.screen === 'playing') {
      this.emit('sfx', 'dispatch');
    }
  }

  private arriveShipment(s: Shipment): void {
    if (this.screen !== 'playing') return;

    const freshRatio = s.freshness / 100;
    const deliveredCal = Math.max(4, Math.round(s.baseCalories * freshRatio));
    let grossValue = Math.round(s.baseValue * freshRatio);
    if (this.shock.phase === 'active' && this.shock.type === 'market_boom' && s.freshness >= 75) {
      grossValue = Math.round(grossValue * 1.35);
    }
    const netProfit = grossValue - s.transportCost;

    this.budget += netProfit;
    this.caloriesDelivered += deliveredCal;
    if (s.cargo === 'dairy') this.freshDelivered += deliveredCal;
    else this.grainDelivered += deliveredCal;

    this.totalFreshnessSum += s.freshness;
    this.deliveriesCount++;
    this.score += Math.round(deliveredCal * (0.5 + freshRatio * 0.8) * this.metropolisLevel);

    if (s.freshness < 55) {
      this.spoilageCount++;
      const spoiledPct = Math.round(100 - s.freshness);
      this.addPopup(CENTER_X, CENTER_Y - 0.35, `${spoiledPct}% Spoiled!`, `+${deliveredCal} Cal`, '#b5302a');
      this.emit('sfx', 'spoil');
    } else {
      const sign = netProfit >= 0 ? '+' : '';
      this.addPopup(
        CENTER_X,
        CENTER_Y - 0.35,
        `${sign}$${netProfit} · +${deliveredCal} Cal`,
        `${Math.round(s.freshness)}% Fresh`,
        s.chilled ? '#2a789c' : '#4a7846',
      );
      this.emit('sfx', 'harvest');
    }
  }

  private settleCycle(): void {
    const { rent, energy, policyCost } = this.computeCycleCosts();
    const totalUpkeep = rent + energy + policyCost;
    this.budget = Math.max(0, this.budget - totalUpkeep);

    const demand = this.getCaloriesDemand();
    const calRatio = Math.min(1.25, this.caloriesDelivered / Math.max(1, demand));
    const totalCal = Math.max(1, this.freshDelivered + this.grainDelivered);
    const freshShare = this.freshDelivered / totalCal;
    const grainShare = this.grainDelivered / totalCal;
    const targetFresh = this.getVarietyTargetFreshRatio();

    // Variety bonus when city receives both Fresh Produce and Durable Grain
    const hasVariety = freshShare >= targetFresh * 0.75 && grainShare >= 0.22;
    const varietyMod = hasVariety ? 1.0 : 0.78;
    const fulfillment = calRatio * varietyMod;

    // Cold hubs add slight food security buffer
    let coldHubCount = 0;
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        if (this.tiles[gy][gx].building === 'cold_hub') coldHubCount++;
      }
    }
    const bufferBonus = Math.min(4, coldHubCount * 1.5);

    if (fulfillment >= 0.92) {
      const secGain = Math.round(6 + (fulfillment - 0.92) * 18 + bufferBonus);
      this.foodSecurity = Math.min(100, this.foodSecurity + secGain);
      this.growthProgress += Math.round(36 + (fulfillment - 0.92) * 45);
      this.score += 120 * this.metropolisLevel;
      this.addPopup(CENTER_X, CENTER_Y + 0.45, `Cycle ${this.cycle} Met!`, `Security +${secGain}%`, '#4a7846');
    } else if (fulfillment >= 0.65) {
      const secDelta = Math.round((fulfillment - 0.85) * 28 + bufferBonus * 0.5);
      this.foodSecurity = Math.max(0, Math.min(100, this.foodSecurity + secDelta));
      this.growthProgress = Math.max(0, this.growthProgress + 10);
      this.addPopup(CENTER_X, CENTER_Y + 0.45, hasVariety ? 'Tight Supply' : 'Low Dietary Variety', `Rent/E -$${totalUpkeep}`, '#c77d1c');
    } else {
      const secDrop = Math.max(7, Math.round((0.88 - fulfillment) * 26 - bufferBonus));
      this.foodSecurity = Math.max(0, this.foodSecurity - secDrop);
      this.addPopup(CENTER_X, CENTER_Y + 0.45, `Food Shortage!`, `Security -${secDrop}%`, '#b5302a');
      this.emit('sfx', 'spoil');
    }

    // Level up Metropolis if growth reaches 100
    if (this.growthProgress >= 100) {
      this.growthProgress -= 100;
      this.metropolisLevel++;
      const grant = 75 + this.metropolisLevel * 20;
      this.budget += grant;
      this.score += 400 * this.metropolisLevel;
      this.addPopup(CENTER_X, CENTER_Y - 0.6, `Metropolis Lv ${this.metropolisLevel}!`, `Grant +$${grant}`, '#b84b2c');
      this.emit('sfx', 'levelup');

      if (this.metropolisLevel >= 5 && !this.endlessMode) {
        this.screen = 'victory';
      }
    }

    // Check Game Over
    if (this.foodSecurity <= 0) {
      this.foodSecurity = 0;
      this.screen = 'gameover';
    }

    // Reset cycle accumulators
    this.cycle++;
    this.caloriesDelivered = 0;
    this.freshDelivered = 0;
    this.grainDelivered = 0;

    this.emit('stateChanged', this.getSnapshot());
  }

  public computeCycleCosts(): { rent: number; energy: number; policyCost: number; estIncome: number } {
    let rent = 0;
    let energy = 0;
    let estIncome = 0;

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.tiles[gy][gx];
        if (t.building === 'none' || t.building === 'metropolis') continue;
        const cfg = BUILDING_CONFIG[t.building];
        rent += RING_CONFIG[t.ring].rent;
        energy += cfg.energyUpkeep;

        if (t.building === 'dairy' || t.building === 'grain') {
          const est = this.estimateFreshness(gx, gy, t.building);
          const cyclesPerSeason = CYCLE_SECONDS / cfg.harvestSeconds;
          const gross = cfg.baseValue * (est.freshness / 100);
          const transport = est.mode === 'rail' ? 2 : Math.round(t.distance * 2.5);
          estIncome += Math.max(0, (gross - transport) * cyclesPerSeason);
        }
      }
    }

    const policyCost = (this.cropSubsidy ? 20 : 0) + (this.localBoost ? 15 : 0);
    return { rent, energy, policyCost, estIncome: Math.round(estIncome) };
  }

  private addPopup(gx: number, gy: number, text: string, subtext: string | undefined, color: string): void {
    const popup: DeliveryPopup = {
      id: this.nextPopupId++,
      gx,
      gy,
      text,
      subtext,
      color,
      ttl: 1.9,
      maxTtl: 1.9,
    };
    this.popups.push(popup);
    if (this.popups.length > 14) {
      this.popups.shift();
    }
    this.emit('popup', popup);
  }

  public getSnapshot(): SimSnapshot {
    const costs = this.computeCycleCosts();
    return {
      screen: this.screen,
      budget: Math.round(this.budget),
      foodSecurity: Math.round(this.foodSecurity),
      score: Math.round(this.score),
      cycle: this.cycle,
      cycleProgress: this.cycleTimer / CYCLE_SECONDS,
      metropolisLevel: this.metropolisLevel,
      growthProgress: Math.min(100, Math.round(this.growthProgress)),
      caloriesDelivered: this.caloriesDelivered,
      caloriesDemand: this.getCaloriesDemand(),
      freshDelivered: this.freshDelivered,
      grainDelivered: this.grainDelivered,
      varietyTargetFreshRatio: this.getVarietyTargetFreshRatio(),
      projectedRent: costs.rent,
      projectedEnergy: costs.energy,
      projectedPolicyCost: costs.policyCost,
      projectedIncome: costs.estIncome,
      avgFreshness: Math.round(this.totalFreshnessSum / Math.max(1, this.deliveriesCount)),
      spoilageCount: this.spoilageCount,
      deliveriesCount: this.deliveriesCount,
      cropSubsidy: this.cropSubsidy,
      localBoost: this.localBoost,
      speedMultiplier: this.speedMultiplier,
      paused: this.paused,
      shock: { ...this.shock },
      endlessMode: this.endlessMode,
    };
  }
}

import EventEmitter from 'eventemitter3';
import {
  BACKROAD_REROUTE_COST,
  CUSTOMS_EXPEDITE_COST,
  INTERCEPT_COST,
  REGION_PROTECTED_BONUS,
  RESUPPLY_BATCH_COST,
  SCENARIOS,
  SUPERCOOL_BONUS_HOURS,
  SUPERCOOL_COST,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './scenarios';
import type {
  CustomsHoldState,
  CustomsPuzzlePair,
  GameScreen,
  MapRouteConfig,
  NodeState,
  ScenarioConfig,
  ShipmentState,
  SimEvent,
  StormState,
} from './types';

export interface RoutePoint {
  x: number;
  y: number;
  angle: number;
}

const CUSTOMS_CODE_POOL: Array<{ code: string; stamp: string }> = [
  { code: 'CRYO-70C', stamp: 'ULTRA-COLD SEAL' },
  { code: 'WHO-B42', stamp: 'HUMANITARIAN EXEMPT' },
  { code: 'DRY-ICE-9', stamp: 'THERMAL LOG OK' },
  { code: 'VAC-88X', stamp: 'BIO-SAFE MANIFEST' },
  { code: 'COLD-12K', stamp: 'PRIORITY TRANSIT' },
  { code: 'MED-309', stamp: 'CLINIC CONSIGNMENT' },
];

/** Real seconds per simulated hour at 1x speed (1.15s = 1h -> brisk, readable) */
export const REAL_SEC_PER_SIM_HOUR = 1.15;

export class ColdChainSimulation extends EventEmitter<{
  event: (ev: SimEvent) => void;
  changed: () => void;
}> {
  public screen: GameScreen = 'title';
  public scenario: ScenarioConfig = SCENARIOS[0];
  public nodes: Map<string, NodeState> = new Map();
  public routes: Map<string, MapRouteConfig> = new Map();
  public shipments: ShipmentState[] = [];
  public storms: StormState[] = [];
  public customsHolds: Map<string, CustomsHoldState> = new Map();

  public funds = 0;
  public elapsedHours = 0;
  public paused = false;
  public speed: 1 | 2 = 1;

  public selectedNodeId: string | null = null;
  public selectedShipmentId: string | null = null;

  public deliveredDoses = 0;
  public spoiledDoses = 0;
  public dispatchedBatches = 0;
  public customsClearedFree = 0;
  public victory: boolean | null = null;
  public gameOverReason = '';

  private nextShipmentSeq = 1;
  private nextStormSeq = 1;
  private stormCooldown = 7;
  private rngState = 1337;

  constructor() {
    super();
    this.loadScenario(SCENARIOS[0].id, 'title');
  }

  private rand(): number {
    // Deterministic LCG for reproducible playtesting
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  public loadScenario(scenarioId: string, targetScreen: GameScreen = 'playing'): void {
    const found = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
    this.scenario = found;
    this.screen = targetScreen;
    this.nodes.clear();
    this.routes.clear();
    this.shipments = [];
    this.storms = [];
    this.customsHolds.clear();

    for (const n of found.nodes) {
      this.nodes.set(n.id, {
        ...n,
        batches: n.initialBatches,
        immunity: n.initialImmunity ?? 0,
        protectedAwarded: false,
        dosesReceived: 0,
      });
    }
    for (const r of found.routes) {
      this.routes.set(r.id, { ...r });
    }

    this.funds = found.startingFunds;
    this.elapsedHours = 0;
    this.paused = false;
    this.speed = 1;
    this.selectedNodeId = targetScreen === 'playing' ? found.nodes[0].id : null;
    this.selectedShipmentId = null;

    this.deliveredDoses = 0;
    this.spoiledDoses = 0;
    this.dispatchedBatches = 0;
    this.customsClearedFree = 0;
    this.victory = null;
    this.gameOverReason = '';
    this.nextShipmentSeq = 1;
    this.nextStormSeq = 1;
    this.stormCooldown = Math.max(5.5, found.stormIntervalHours * 0.65);
    this.rngState = 49701 + scenarioId.length * 911;

    this.emit('changed');
  }

  public getNodeWorldPos(nodeId: string): { x: number; y: number } {
    const n = this.nodes.get(nodeId);
    if (!n) return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5 };
    return { x: n.nx * WORLD_WIDTH, y: n.ny * WORLD_HEIGHT };
  }

  public getRouteGeometry(
    route: MapRouteConfig,
    reverse = false
  ): { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number } {
    const a = this.getNodeWorldPos(reverse ? route.to : route.from);
    const b = this.getNodeWorldPos(reverse ? route.from : route.to);
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const offset = (route.curveOffset ?? 0) * (reverse ? -1 : 1);
    return {
      x0: a.x,
      y0: a.y,
      cx: mx + nx * offset,
      cy: my + ny * offset,
      x1: b.x,
      y1: b.y,
    };
  }

  public sampleRoute(route: MapRouteConfig, t: number, reverse = false): RoutePoint {
    const g = this.getRouteGeometry(route, reverse);
    const u = Math.max(0, Math.min(1, t));
    const inv = 1 - u;
    const x = inv * inv * g.x0 + 2 * inv * u * g.cx + u * u * g.x1;
    const y = inv * inv * g.y0 + 2 * inv * u * g.cy + u * u * g.y1;
    const tx = 2 * inv * (g.cx - g.x0) + 2 * u * (g.x1 - g.cx);
    const ty = 2 * inv * (g.cy - g.y0) + 2 * u * (g.y1 - g.cy);
    return { x, y, angle: Math.atan2(ty, tx) };
  }

  public getShipmentPosition(s: ShipmentState): RoutePoint {
    const r = this.routes.get(s.routeId);
    if (!r) return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5, angle: 0 };
    const reverse = r.from !== s.fromId;
    return this.sampleRoute(r, s.progress, reverse);
  }

  public getOutboundRoutes(nodeId: string): Array<{ route: MapRouteConfig; dest: NodeState }> {
    const result: Array<{ route: MapRouteConfig; dest: NodeState }> = [];
    for (const r of this.routes.values()) {
      if (r.from === nodeId) {
        const dest = this.nodes.get(r.to);
        if (dest) result.push({ route: r, dest });
      } else if (r.to === nodeId) {
        const dest = this.nodes.get(r.from);
        if (dest) result.push({ route: r, dest });
      }
    }
    return result;
  }

  public isRouteStormed(routeId: string): boolean {
    return this.storms.some((st) => st.routeId === routeId);
  }

  public selectNode(nodeId: string | null): void {
    this.selectedNodeId = nodeId;
    if (nodeId) {
      this.selectedShipmentId = null;
    }
    this.emit('changed');
  }

  public selectShipment(shipmentId: string | null): void {
    this.selectedShipmentId = shipmentId;
    if (shipmentId) {
      this.selectedNodeId = null;
    }
    this.emit('changed');
  }

  public dispatch(fromId: string, routeId: string): boolean {
    if (this.screen !== 'playing') return false;
    const origin = this.nodes.get(fromId);
    const route = this.routes.get(routeId);
    if (!origin || !route) return false;
    if (origin.batches <= 0) return false;
    if (this.funds < route.cost) return false;

    const toId = route.from === fromId ? route.to : route.to === fromId ? route.from : null;
    if (!toId) return false;

    origin.batches -= 1;
    this.funds -= route.cost;
    this.dispatchedBatches += 1;

    const shipment: ShipmentState = {
      id: `SHP-${this.nextShipmentSeq++}`,
      routeId: route.id,
      fromId,
      toId,
      mode: route.mode,
      progress: 0,
      transitHours: route.transitHours,
      thermalHoursLeft: this.scenario.batchThermalHours,
      thermalMaxHours: this.scenario.batchThermalHours,
      doses: this.scenario.batchDoses,
      status: 'moving',
      reroutedByRoad: false,
      customsChecked: false,
      warningPlayed: false,
      waitingStorm: false,
    };

    this.shipments.push(shipment);
    const pos = this.getNodeWorldPos(fromId);
    const dest = this.nodes.get(toId);
    this.emit('event', {
      type: 'dispatch',
      message: `Dispatched ${route.mode.toUpperCase()} batch to ${dest?.name ?? toId}`,
      x: pos.x,
      y: pos.y,
      shipmentId: shipment.id,
    });
    this.emit('changed');
    return true;
  }

  public buyResupplyBatch(plantId: string): boolean {
    if (this.screen !== 'playing') return false;
    const node = this.nodes.get(plantId);
    if (!node || node.type !== 'plant') return false;
    if (this.funds < RESUPPLY_BATCH_COST) return false;
    this.funds -= RESUPPLY_BATCH_COST;
    node.batches += 1;
    const pos = this.getNodeWorldPos(plantId);
    this.emit('event', {
      type: 'resupply',
      message: `+1 Fresh Batch at ${node.name}`,
      x: pos.x,
      y: pos.y,
      nodeId: plantId,
      positive: true,
    });
    this.emit('changed');
    return true;
  }

  public supercoolShipment(shipmentId: string): boolean {
    if (this.screen !== 'playing') return false;
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    if (!s || this.funds < SUPERCOOL_COST) return false;
    this.funds -= SUPERCOOL_COST;
    s.thermalHoursLeft = Math.min(s.thermalMaxHours, s.thermalHoursLeft + SUPERCOOL_BONUS_HOURS);
    s.warningPlayed = false;
    const pos = this.getShipmentPosition(s);
    this.emit('event', {
      type: 'supercool',
      message: `Supercooled! +${SUPERCOOL_BONUS_HOURS}h Dry-Ice`,
      x: pos.x,
      y: pos.y,
      shipmentId: s.id,
      positive: true,
    });
    this.emit('changed');
    return true;
  }

  public interceptShipment(shipmentId: string): boolean {
    if (this.screen !== 'playing') return false;
    const idx = this.shipments.findIndex((sh) => sh.id === shipmentId);
    if (idx === -1 || this.funds < INTERCEPT_COST) return false;
    const s = this.shipments[idx];
    this.funds -= INTERCEPT_COST;

    // Find nearest hub or plant to salvage half doses (as 1 half-credit or 1 re-chilled batch if >= 50 doses)
    const pos = this.getShipmentPosition(s);
    let nearest: NodeState | null = null;
    let bestDist = Infinity;
    for (const n of this.nodes.values()) {
      if (n.type === 'hub' || n.type === 'plant') {
        const np = this.getNodeWorldPos(n.id);
        const d = Math.hypot(np.x - pos.x, np.y - pos.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = n;
        }
      }
    }

    const salvagedDoses = Math.round(s.doses * 0.5);
    const lostDoses = s.doses - salvagedDoses;
    this.spoiledDoses += lostDoses;

    // Credit salvaged doses directly to nearest hub as a salvaged batch (if nearest exists)
    if (nearest) {
      nearest.batches += 1;
    }

    this.customsHolds.delete(s.id);
    this.shipments.splice(idx, 1);
    if (this.selectedShipmentId === s.id) {
      this.selectedShipmentId = null;
    }

    this.emit('event', {
      type: 'intercept',
      message: `Intercepted! Salvaged 50% at ${nearest?.name ?? 'Hub'}`,
      x: pos.x,
      y: pos.y,
      positive: true,
    });
    this.checkEndState();
    this.emit('changed');
    return true;
  }

  public resolveStormWait(shipmentId: string): boolean {
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    if (!s || s.status !== 'grounded_storm') return false;
    s.waitingStorm = true;
    this.emit('changed');
    return true;
  }

  public resolveStormReroute(shipmentId: string): boolean {
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    if (!s || s.status !== 'grounded_storm') return false;
    if (this.funds < BACKROAD_REROUTE_COST) return false;
    const route = this.routes.get(s.routeId);
    if (!route) return false;

    this.funds -= BACKROAD_REROUTE_COST;
    s.mode = 'road';
    s.reroutedByRoad = true;
    s.status = 'moving';
    s.waitingStorm = false;
    s.transitHours = route.backroadHours ?? Math.round(route.transitHours * 1.9);

    const pos = this.getShipmentPosition(s);
    this.emit('event', {
      type: 'storm_reroute',
      message: 'Rerouted to Solar-Fridge Truck!',
      x: pos.x,
      y: pos.y,
      shipmentId: s.id,
      positive: true,
    });
    this.emit('changed');
    return true;
  }

  public resolveCustomsExpedite(shipmentId: string): boolean {
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    const hold = this.customsHolds.get(shipmentId);
    if (!s || !hold || s.status !== 'held_customs') return false;
    if (this.funds < hold.expediteCost) return false;

    this.funds -= hold.expediteCost;
    s.status = 'moving';
    this.customsHolds.delete(shipmentId);
    const pos = this.getShipmentPosition(s);
    this.emit('event', {
      type: 'customs_clear',
      message: 'Customs Expedited!',
      x: pos.x,
      y: pos.y,
      shipmentId: s.id,
      positive: true,
    });
    this.emit('changed');
    return true;
  }

  public resolveCustomsPuzzle(shipmentId: string): boolean {
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    if (!s || s.status !== 'held_customs') return false;

    s.status = 'moving';
    this.customsHolds.delete(shipmentId);
    this.customsClearedFree += 1;
    this.funds += 45; // Compliance efficiency grant
    const pos = this.getShipmentPosition(s);
    this.emit('event', {
      type: 'customs_clear',
      message: 'Manifest Verified! +$45 Bonus',
      x: pos.x,
      y: pos.y,
      shipmentId: s.id,
      positive: true,
    });
    this.emit('changed');
    return true;
  }

  public resolveCustomsSneak(shipmentId: string): boolean {
    const s = this.shipments.find((sh) => sh.id === shipmentId);
    if (!s || s.status !== 'held_customs') return false;

    s.status = 'moving';
    this.customsHolds.delete(shipmentId);
    // Unmonitored trail: slower + 20% dose attrition
    const lost = Math.round(s.doses * 0.2);
    s.doses = Math.max(20, s.doses - lost);
    this.spoiledDoses += lost;
    s.thermalHoursLeft = Math.max(0.5, s.thermalHoursLeft - 2.0);

    const pos = this.getShipmentPosition(s);
    this.emit('event', {
      type: 'customs_clear',
      message: `Bypassed via Trail (-${lost} doses)`,
      x: pos.x,
      y: pos.y,
      shipmentId: s.id,
      positive: false,
    });
    this.emit('changed');
    return true;
  }

  public step(realDeltaSeconds: number): void {
    if (this.screen !== 'playing' || this.paused) return;
    const simDeltaHours = (realDeltaSeconds / REAL_SEC_PER_SIM_HOUR) * this.speed;
    if (simDeltaHours <= 0) return;

    this.elapsedHours += simDeltaHours;
    this.updateStorms(simDeltaHours);
    this.updateShipments(simDeltaHours);
    this.checkEndState();
  }

  private updateStorms(dtHours: number): void {
    // Decay existing storms
    for (let i = this.storms.length - 1; i >= 0; i--) {
      const st = this.storms[i];
      st.remainingHours -= dtHours;
      if (st.remainingHours <= 0) {
        this.storms.splice(i, 1);
        // Release any shipments grounded on this route
        for (const s of this.shipments) {
          if (s.routeId === st.routeId && s.status === 'grounded_storm') {
            s.status = 'moving';
            s.waitingStorm = false;
          }
        }
        this.emit('changed');
      }
    }

    // Spawn new storm on an air route periodically
    this.stormCooldown -= dtHours;
    if (this.stormCooldown <= 0 && this.storms.length < 2) {
      this.stormCooldown = this.scenario.stormIntervalHours * (0.85 + this.rand() * 0.35);
      const airRoutes = Array.from(this.routes.values()).filter(
        (r) => r.mode === 'air' && !this.isRouteStormed(r.id)
      );
      if (airRoutes.length > 0) {
        const chosen = airRoutes[Math.floor(this.rand() * airRoutes.length)];
        const mid = this.sampleRoute(chosen, 0.5, false);
        const duration = 5.5 + this.rand() * 3.5;
        this.storms.push({
          id: `STM-${this.nextStormSeq++}`,
          routeId: chosen.id,
          x: mid.x,
          y: mid.y,
          remainingHours: duration,
          maxHours: duration,
        });
        this.emit('event', {
          type: 'storm_spawn',
          message: 'Storm Front Detected on Air Corridor!',
          x: mid.x,
          y: mid.y,
        });
        this.emit('changed');
      }
    }
  }

  private updateShipments(dtHours: number): void {
    for (let i = this.shipments.length - 1; i >= 0; i--) {
      const s = this.shipments[i];
      const route = this.routes.get(s.routeId);
      if (!route) continue;

      // Thermal timer always ticks (slightly faster when grounded in storm)
      const decayMultiplier = s.status === 'grounded_storm' ? 1.25 : 1.0;
      s.thermalHoursLeft -= dtHours * decayMultiplier;

      // Low thermal warning at <= 5h
      if (!s.warningPlayed && s.thermalHoursLeft <= 5.0 && s.thermalHoursLeft > 0) {
        s.warningPlayed = true;
        const pos = this.getShipmentPosition(s);
        this.emit('event', {
          type: 'thermal_warning',
          message: `CRITICAL TEMP: ${s.id} (${s.thermalHoursLeft.toFixed(1)}h left)`,
          x: pos.x,
          y: pos.y,
          shipmentId: s.id,
        });
      }

      // Spoiled!
      if (s.thermalHoursLeft <= 0) {
        const pos = this.getShipmentPosition(s);
        this.spoiledDoses += s.doses;
        this.customsHolds.delete(s.id);
        this.shipments.splice(i, 1);
        if (this.selectedShipmentId === s.id) {
          this.selectedShipmentId = null;
        }
        this.emit('event', {
          type: 'spoil',
          message: `SPOILED! -${s.doses} Doses Lost`,
          x: pos.x,
          y: pos.y,
          positive: false,
        });
        this.emit('changed');
        continue;
      }

      // Check storm grounding on air routes
      if (s.status === 'moving' && s.mode === 'air' && !s.reroutedByRoad && this.isRouteStormed(s.routeId)) {
        if (s.progress >= 0.2 && s.progress <= 0.82) {
          s.status = 'grounded_storm';
          s.waitingStorm = false;
          const pos = this.getShipmentPosition(s);
          this.emit('event', {
            type: 'storm_ground',
            message: `Flight ${s.id} Grounded by Storm!`,
            x: pos.x,
            y: pos.y,
            shipmentId: s.id,
          });
          this.emit('changed');
          continue;
        }
      }

      if (s.status !== 'moving') {
        continue;
      }

      // Advance along route
      s.progress += dtHours / s.transitHours;

      // Check customs checkpoint at midpoint
      if (route.hasCustoms && !s.customsChecked && s.progress >= 0.5) {
        s.customsChecked = true;
        if (this.rand() <= this.scenario.customsChance) {
          s.status = 'held_customs';
          const dest = this.nodes.get(s.toId);
          const hold = this.createCustomsHold(s.id, `${dest?.name ?? 'Border'} Checkpoint`);
          this.customsHolds.set(s.id, hold);
          const pos = this.getShipmentPosition(s);
          this.emit('event', {
            type: 'customs_hold',
            message: `Customs Hold: ${s.id} needs clearance`,
            x: pos.x,
            y: pos.y,
            shipmentId: s.id,
          });
          this.emit('changed');
          continue;
        }
      }

      // Arrival!
      if (s.progress >= 1.0) {
        this.handleArrival(s);
        this.shipments.splice(i, 1);
        if (this.selectedShipmentId === s.id) {
          this.selectedShipmentId = null;
        }
        this.emit('changed');
      }
    }
  }

  private createCustomsHold(shipmentId: string, checkpointName: string): CustomsHoldState {
    const pool = [...CUSTOMS_CODE_POOL];
    const pairs: CustomsPuzzlePair[] = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      const pick = Math.floor(this.rand() * pool.length);
      const item = pool.splice(pick, 1)[0];
      pairs.push({
        id: `p${i}`,
        code: item.code,
        stamp: item.stamp,
      });
    }
    return {
      shipmentId,
      checkpointName,
      expediteCost: CUSTOMS_EXPEDITE_COST,
      pairs,
    };
  }

  private handleArrival(s: ShipmentState): void {
    const dest = this.nodes.get(s.toId);
    if (!dest) return;
    const pos = this.getNodeWorldPos(dest.id);

    if (dest.type === 'clinic') {
      // Convert doses into immunity percentage gain based on population
      const gain = Math.min(100 - dest.immunity, Math.round((s.doses / Math.max(40, dest.population)) * 46));
      dest.immunity = Math.min(100, dest.immunity + Math.max(8, gain));
      dest.dosesReceived += s.doses;
      this.deliveredDoses += s.doses;
      this.funds += 70; // Delivery operational reimbursement

      this.emit('event', {
        type: 'arrive_clinic',
        message: `+${Math.max(8, gain)}% Immunity at ${dest.name}`,
        x: pos.x,
        y: pos.y,
        nodeId: dest.id,
        positive: true,
      });

      if (!dest.protectedAwarded && dest.immunity >= dest.targetImmunity) {
        dest.protectedAwarded = true;
        this.funds += REGION_PROTECTED_BONUS;
        this.emit('event', {
          type: 'region_protected',
          message: `${dest.name} HERD IMMUNITY! +$${REGION_PROTECTED_BONUS}`,
          x: pos.x,
          y: pos.y - 24,
          nodeId: dest.id,
          positive: true,
        });
      }
    } else {
      // Arrived at hub or plant: re-chilled & ready for next leg!
      dest.batches += 1;
      this.emit('event', {
        type: 'arrive_hub',
        message: `Re-chilled at ${dest.name} (Ready)`,
        x: pos.x,
        y: pos.y,
        nodeId: dest.id,
        positive: true,
      });
    }
  }

  public getGlobalImmunity(): number {
    let totalPop = 0;
    let weighted = 0;
    for (const n of this.nodes.values()) {
      if (n.type === 'clinic') {
        totalPop += n.population;
        weighted += n.population * n.immunity;
      }
    }
    return totalPop > 0 ? Math.round(weighted / totalPop) : 0;
  }

  public getMinClinicImmunity(): number {
    let minVal = 100;
    for (const n of this.nodes.values()) {
      if (n.type === 'clinic') {
        minVal = Math.min(minVal, n.immunity);
      }
    }
    return minVal;
  }

  public getProtectedClinicCount(): { protectedCount: number; totalClinics: number } {
    let protectedCount = 0;
    let totalClinics = 0;
    for (const n of this.nodes.values()) {
      if (n.type === 'clinic') {
        totalClinics += 1;
        if (n.immunity >= n.targetImmunity) protectedCount += 1;
      }
    }
    return { protectedCount, totalClinics };
  }

  public getTotalReadyBatches(): number {
    let total = 0;
    for (const n of this.nodes.values()) {
      total += n.batches;
    }
    return total;
  }

  public computeScore(): number {
    const imm = this.getGlobalImmunity();
    const minImm = this.getMinClinicImmunity();
    const equityBonus = Math.round(minImm * 6);
    const fundsBonus = Math.round(this.funds * 0.5);
    const spoilPenalty = this.spoiledDoses * 2;
    const customsBonus = this.customsClearedFree * 120;
    return Math.max(0, imm * 15 + equityBonus + fundsBonus + customsBonus - spoilPenalty);
  }

  private checkEndState(): void {
    if (this.screen !== 'playing') return;

    const globalImm = this.getGlobalImmunity();
    const minImm = this.getMinClinicImmunity();
    const { protectedCount, totalClinics } = this.getProtectedClinicCount();

    // Victory: either all clinics hit target OR global >= target and every clinic >= equitableFloor
    if (
      protectedCount === totalClinics ||
      (globalImm >= this.scenario.globalImmunityTarget && minImm >= this.scenario.equitableFloor)
    ) {
      this.screen = 'gameover';
      this.victory = true;
      this.gameOverReason =
        protectedCount === totalClinics
          ? 'Every highland, urban, and island clinic reached target herd immunity!'
          : `Global herd immunity reached ${globalImm}% with equitable coverage across all regions!`;
      this.emit('event', {
        type: 'gameover',
        message: 'Mission Accomplished!',
        positive: true,
      });
      this.emit('changed');
      return;
    }

    // Defeat: no shipments in transit AND no affordable dispatches or resupplies possible
    if (this.shipments.length === 0) {
      const canDispatchAny = Array.from(this.nodes.values()).some((n) => {
        if (n.batches <= 0) return false;
        return this.getOutboundRoutes(n.id).some((o) => o.route.cost <= this.funds);
      });
      const canBuyResupply = this.funds >= RESUPPLY_BATCH_COST + 60;
      if (!canDispatchAny && !canBuyResupply) {
        this.screen = 'gameover';
        this.victory = false;
        this.gameOverReason =
          this.spoiledDoses > 0
            ? `Cold-chain supplies exhausted (${this.spoiledDoses} doses spoiled) before reaching ${this.scenario.globalImmunityTarget}% herd immunity.`
            : `Logistics budget and vaccine batches exhausted at ${globalImm}% global immunity.`;
        this.emit('event', {
          type: 'gameover',
          message: 'Cold-Chain Depleted',
          positive: false,
        });
        this.emit('changed');
      }
    }
  }
}

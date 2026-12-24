import EventEmitter from 'eventemitter3';
import {
  ActiveVessel,
  CargoContract,
  CargoType,
  ChokepointId,
  ChokepointState,
  GameScreen,
  PortId,
  RadarPingEvent,
  RouteDef,
  RouteEvaluation,
  ShiftPhase,
  SimulationSnapshot,
  StormZoneId,
  StormZoneState,
  TickerMessage,
} from '../types';
import {
  createInitialChokepoints,
  createInitialStorms,
  getRoutesBetween,
  PORTS,
  ROUTE_PAIRS,
  sampleRoutePosition,
} from './worldData';

const VESSEL_PREFIXES: Record<CargoType, string[]> = {
  container: ['MV HORIZON', 'MV MERIDIAN', 'MV PACIFICA', 'MV BOREALIS', 'MV VANGUARD', 'MV NORDIC'],
  grain: ['BULK TITAN', 'BULK HARVEST', 'BULK ATLAS', 'BULK CERES', 'BULK GOLIATH', 'BULK GRANARY'],
  electronics: ['EXP HYPERION', 'EXP QUANTUM', 'EXP VELOCITY', 'EXP NEBULA', 'EXP COMET', 'EXP VECTOR'],
};

const MAX_DAYS = 60;
const SECONDS_PER_DAY_1X = 2.6;

export interface SimEvents {
  stateChanged: () => void;
  radarPing: (ping: RadarPingEvent) => void;
  ticker: (msg: TickerMessage) => void;
  sfx: (key: 'ping' | 'lock_in' | 'alert' | 'crisis' | 'arrival' | 'penalty') => void;
  shiftEnded: () => void;
}

export class FreightSimulation extends EventEmitter<SimEvents> {
  screen: GameScreen = 'title';
  day = 1;
  maxDays = MAX_DAYS;
  speed: 0 | 1 | 2 = 1;
  budgetK = 500;
  reputation = 100;
  score = 0;
  deliveredTotal = 0;
  deliveredOnTime = 0;
  endReason = '';
  grade = 'B';

  contracts: CargoContract[] = [];
  vessels: ActiveVessel[] = [];
  chokepoints: Record<ChokepointId, ChokepointState> = createInitialChokepoints();
  storms: Record<StormZoneId, StormZoneState> = createInitialStorms();

  private idSeq = 1;
  private nextContractDay = 4;
  private nextEventDay = 7;
  private lastWholeDay = 1;
  private rngState = 4852026;
  private crisisScriptTriggered = new Set<number>();

  constructor() {
    super();
    this.resetWorld();
  }

  private rand(): number {
    // Deterministic LCG for reproducible simulations
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  private pick<T>(arr: T[]): T {
    return arr[Math.floor(this.rand() * arr.length)];
  }

  resetWorld(): void {
    this.day = 1;
    this.lastWholeDay = 1;
    this.speed = 1;
    this.budgetK = 500;
    this.reputation = 100;
    this.score = 0;
    this.deliveredTotal = 0;
    this.deliveredOnTime = 0;
    this.endReason = '';
    this.grade = 'B';
    this.contracts = [];
    this.vessels = [];
    this.chokepoints = createInitialChokepoints();
    this.storms = createInitialStorms();
    this.idSeq = 1;
    this.nextContractDay = 4.5;
    this.nextEventDay = 7;
    this.crisisScriptTriggered.clear();
    this.rngState = 4852026;

    // Seed 2 starter contracts immediately on Day 1 so player has instant agency
    this.spawnContract('shanghai', 'rotterdam', 'container');
    this.spawnContract('los_angeles', 'new_york', 'grain');
  }

  startNewShift(): void {
    this.screen = 'playing';
    this.resetWorld();
    this.speed = 1;
    this.emit('ticker', {
      text: 'Shift initiated. Select a contract in the Dispatch Queue to evaluate corridors and deploy vessels.',
      severity: 'info',
    });
    this.emit('sfx', 'ping');
    this.emit('stateChanged');
  }

  setSpeed(speed: 0 | 1 | 2): void {
    if (this.screen !== 'playing') return;
    this.speed = speed;
    this.emit('stateChanged');
  }

  getPhase(): ShiftPhase {
    if (this.day >= 41) return 'HOLIDAY SURGE';
    if (this.day >= 21) return 'CHOKEPOINT CRISIS';
    return 'NORMAL OPS';
  }

  getOnTimeRate(): number {
    if (this.deliveredTotal === 0) return 100;
    return Math.round((this.deliveredOnTime / this.deliveredTotal) * 100);
  }

  getSnapshot(): SimulationSnapshot {
    return {
      screen: this.screen,
      day: this.day,
      maxDays: this.maxDays,
      phase: this.getPhase(),
      speed: this.speed,
      budgetK: Math.round(this.budgetK),
      reputation: Math.round(this.reputation),
      score: Math.round(this.score),
      deliveredTotal: this.deliveredTotal,
      deliveredOnTime: this.deliveredOnTime,
      onTimeRate: this.getOnTimeRate(),
      contracts: this.contracts,
      vessels: this.vessels,
      chokepoints: this.chokepoints,
      storms: this.storms,
      endReason: this.endReason,
      grade: this.grade,
    };
  }

  /** Advance simulation by `dtSeconds` of real time (scales with speed). */
  step(dtSeconds: number, ignoreSpeed = false): void {
    if (this.screen !== 'playing') return;
    const mult = ignoreSpeed ? 1 : this.speed;
    if (mult === 0 || dtSeconds <= 0) return;

    const deltaDays = (dtSeconds * mult) / SECONDS_PER_DAY_1X;
    this.day = Math.min(this.maxDays, this.day + deltaDays);

    // Update chokepoints and storms timers
    for (const cp of Object.values(this.chokepoints)) {
      if (cp.status !== 'NORMAL') {
        cp.statusDaysLeft -= deltaDays;
        if (cp.statusDaysLeft <= 0) {
          cp.status = 'NORMAL';
          cp.statusDaysLeft = 0;
          cp.delayDays = 0;
          cp.spotFeeK = 0;
          cp.statusDetail = 'Normal transit restored.';
          this.emit('ticker', {
            text: `${cp.name} cleared — normal maritime transit resumed.`,
            severity: 'info',
          });
          this.emit('radarPing', { lon: cp.lon, lat: cp.lat, color: 'cyan', label: `${cp.name} CLEAR` });
        }
      }
    }

    for (const st of Object.values(this.storms)) {
      if (st.active) {
        st.daysLeft -= deltaDays;
        if (st.daysLeft <= 0) {
          st.active = false;
          st.daysLeft = 0;
          this.emit('ticker', {
            text: `${st.name} has dissipated. Sea lanes returning to calm conditions.`,
            severity: 'info',
          });
        }
      }
    }

    // Check scripted phase transitions & dynamic disruptions
    this.checkMilestonesAndEvents();

    // Expire overdue unassigned contracts
    for (let i = this.contracts.length - 1; i >= 0; i--) {
      const c = this.contracts[i];
      if (this.day >= c.expiresDay) {
        this.contracts.splice(i, 1);
        this.reputation = Math.max(0, this.reputation - 8);
        this.emit('ticker', {
          text: `Contract expired unassigned: ${c.vesselName} (${PORTS[c.from].code} → ${PORTS[c.to].code}). -8 Rep.`,
          severity: 'alert',
        });
        this.emit('sfx', 'penalty');
      }
    }

    // Spawn new contracts regularly (faster during Holiday Surge!)
    if (this.day >= this.nextContractDay && this.contracts.length < 4 && this.day < this.maxDays - 4) {
      this.spawnRandomContract();
      const phase = this.getPhase();
      const cadence = phase === 'HOLIDAY SURGE' ? 2.6 : phase === 'CHOKEPOINT CRISIS' ? 3.8 : 4.4;
      this.nextContractDay = this.day + cadence;
    }

    // Advance active vessels
    for (let i = this.vessels.length - 1; i >= 0; i--) {
      const v = this.vessels[i];

      // Check dynamic mid-voyage storm encounter
      if (!v.stormHit && v.progress > 0.25 && v.progress < 0.8) {
        for (const szId of v.route.stormZones) {
          const st = this.storms[szId];
          if (st.active) {
            const dist = Math.hypot(v.lon - st.lon, v.lat - st.lat);
            if (dist < st.radiusDeg * 1.15) {
              v.stormHit = true;
              v.totalDays += st.delayDays * 0.6;
              this.budgetK -= st.extraFuelK;
              this.emit('ticker', {
                text: `${v.contract.vesselName} rerouting around ${st.name}: +$${st.extraFuelK}k fuel burn & +${(st.delayDays * 0.6).toFixed(1)}d delay!`,
                severity: 'alert',
              });
              this.emit('radarPing', { lon: v.lon, lat: v.lat, color: 'amber' });
              this.emit('sfx', 'alert');
              break;
            }
          }
        }
      }

      v.elapsedDays += deltaDays;
      v.progress = Math.min(1, v.elapsedDays / Math.max(0.1, v.totalDays));
      const pos = sampleRoutePosition(v.route.waypoints, v.progress);
      v.lon = pos.lon;
      v.lat = pos.lat;
      v.headingRad = pos.headingRad;

      if (v.progress >= 1) {
        this.completeVesselDelivery(v);
        this.vessels.splice(i, 1);
      }
    }

    // Check failure conditions
    if (this.budgetK <= -150) {
      this.finishShift('OPERATIONAL INSOLVENCY — Operating budget fell below -$150k credit limit.');
      return;
    }
    if (this.reputation <= 0) {
      this.finishShift('CONTRACT TERMINATED — Fleet reputation collapsed due to missed deliveries.');
      return;
    }
    if (this.day >= this.maxDays) {
      this.finishShift('60-Day Global Freight Operations Shift Complete!');
      return;
    }

    const wholeDay = Math.floor(this.day);
    if (wholeDay !== this.lastWholeDay) {
      this.lastWholeDay = wholeDay;
      this.emit('stateChanged');
    }
  }

  private checkMilestonesAndEvents(): void {
    // Day 6: Panama Low Water (teaches draft limit mechanic!)
    if (this.day >= 6 && !this.crisisScriptTriggered.has(6)) {
      this.crisisScriptTriggered.add(6);
      this.applyChokepointDisruption(
        'panama',
        'LOW_WATER',
        11,
        3,
        48,
        'Gatun Lake drought! Draft limit cut to 12.0m — heavy Grain Tankers blocked.'
      );
    }

    // Day 14: Malacca Piracy / Congestion Alert
    if (this.day >= 14 && !this.crisisScriptTriggered.has(14)) {
      this.crisisScriptTriggered.add(14);
      this.applyChokepointDisruption(
        'malacca',
        'PIRACY_ALERT',
        9,
        2.5,
        28,
        'Maritime security alert in Strait of Malacca. Escort / priority convoy active.'
      );
    }

    // Day 21: Phase 2 — CHOKEPOINT CRISIS (Suez Canal Closure!)
    if (this.day >= 21 && !this.crisisScriptTriggered.has(21)) {
      this.crisisScriptTriggered.add(21);
      this.applyChokepointDisruption(
        'suez',
        'CLOSED',
        10,
        0,
        0,
        'GROUNDED VESSEL: Suez Canal CLOSED! Reroute around Cape of Good Hope.'
      );
      this.activateStorm('indian_monsoon', 8);
    }

    // Day 32: Suez reopens into heavy congestion with surging spot market + Hormuz alert
    if (this.day >= 32 && !this.crisisScriptTriggered.has(32)) {
      this.crisisScriptTriggered.add(32);
      this.applyChokepointDisruption(
        'suez',
        'CONGESTION',
        10,
        5.5,
        85,
        'Suez backlog: 5.5d queue! Surging spot-market priority slots ($85k).'
      );
      this.applyChokepointDisruption(
        'hormuz',
        'PIRACY_ALERT',
        9,
        3,
        42,
        'Strait of Hormuz security alert — war-risk escort & delays.'
      );
    }

    // Day 41: Phase 3 — HOLIDAY ELECTRONICS SURGE!
    if (this.day >= 41 && !this.crisisScriptTriggered.has(41)) {
      this.crisisScriptTriggered.add(41);
      this.emit('ticker', {
        text: 'HOLIDAY ELECTRONICS SURGE: High-payout express contracts arriving with tight delivery windows!',
        severity: 'crisis',
      });
      this.emit('sfx', 'crisis');
      this.applyChokepointDisruption(
        'panama',
        'CONGESTION',
        12,
        4.5,
        75,
        'Holiday rush queue at Panama Canal! Spot-market priority slot surged to $75k.'
      );
      this.activateStorm('south_china_sea', 9);
      this.spawnContract('shanghai', 'new_york', 'electronics');
      this.spawnContract('shanghai', 'rotterdam', 'electronics');
    }

    // Additional dynamic storms / disruptions on schedule
    if (this.day >= this.nextEventDay) {
      this.nextEventDay = this.day + 9 + this.rand() * 5;
      const stormIds: StormZoneId[] = ['south_china_sea', 'north_atlantic', 'cape_horn_seas', 'indian_monsoon'];
      const chosenStorm = this.pick(stormIds);
      if (!this.storms[chosenStorm].active) {
        this.activateStorm(chosenStorm, 7 + Math.floor(this.rand() * 4));
      }
    }
  }

  private applyChokepointDisruption(
    id: ChokepointId,
    status: ChokepointState['status'],
    durationDays: number,
    delayDays: number,
    spotFeeK: number,
    detail: string
  ): void {
    const cp = this.chokepoints[id];
    cp.status = status;
    cp.statusDaysLeft = durationDays;
    cp.delayDays = delayDays;
    cp.spotFeeK = spotFeeK;
    cp.statusDetail = detail;

    const isRed = status === 'CLOSED' || status === 'LOW_WATER';
    this.emit('radarPing', {
      lon: cp.lon,
      lat: cp.lat,
      color: isRed ? 'red' : 'amber',
      label: `${cp.name.toUpperCase()} ${status.replace('_', ' ')}`,
    });
    this.emit('ticker', {
      text: `${cp.name}: ${detail}`,
      severity: status === 'CLOSED' ? 'crisis' : 'alert',
    });
    this.emit('sfx', status === 'CLOSED' ? 'crisis' : 'alert');
    this.emit('stateChanged');
  }

  private activateStorm(id: StormZoneId, durationDays: number): void {
    const st = this.storms[id];
    st.active = true;
    st.daysLeft = durationDays;
    this.emit('radarPing', { lon: st.lon, lat: st.lat, color: 'amber', label: st.name.toUpperCase() });
    this.emit('ticker', {
      text: `WEATHER ALERT: ${st.name} active (${durationDays}d) — ships crossing face +$${st.extraFuelK}k fuel burn.`,
      severity: 'alert',
    });
    this.emit('sfx', 'alert');
    this.emit('stateChanged');
  }

  private spawnRandomContract(): void {
    const [from, to] = this.pick(ROUTE_PAIRS);
    const phase = this.getPhase();
    let cargoType: CargoType = 'container';
    const r = this.rand();
    if (phase === 'HOLIDAY SURGE') {
      cargoType = r < 0.52 ? 'electronics' : r < 0.78 ? 'container' : 'grain';
    } else if (phase === 'CHOKEPOINT CRISIS') {
      cargoType = r < 0.48 ? 'container' : r < 0.85 ? 'grain' : 'electronics';
    } else {
      cargoType = r < 0.58 ? 'container' : 'grain';
    }
    this.spawnContract(from, to, cargoType);
  }

  private spawnContract(from: PortId, to: PortId, cargoType: CargoType): void {
    const routes = getRoutesBetween(from, to);
    if (routes.length === 0) return;

    const fastest = routes.reduce((a, b) => (a.baseDays < b.baseDays ? a : b), routes[0]);
    const isElectronics = cargoType === 'electronics';
    const isGrain = cargoType === 'grain';

    const slack = isElectronics ? 3.5 : isGrain ? 9.5 : 7.0;
    const windowDays = Math.round(fastest.baseDays + slack);
    const draftM = isGrain ? 14.5 : isElectronics ? 10.5 : 11.2;
    const basePayout = Math.round(fastest.baseFuelK * 2.25 + (isElectronics ? 135 : isGrain ? 82 : 70));
    const latePenaltyK = Math.round(basePayout * (isElectronics ? 0.45 : 0.3));

    const prefix = this.pick(VESSEL_PREFIXES[cargoType]);
    const id = `C-${this.idSeq++}`;
    const contract: CargoContract = {
      id,
      cargoType,
      cargoLabel:
        cargoType === 'electronics'
          ? 'Holiday Electronics'
          : cargoType === 'grain'
            ? 'Bulk Grain Tanker'
            : 'Container Freight',
      vesselName: `${prefix} ${100 + this.idSeq}`,
      from,
      to,
      draftM,
      createdDay: this.day,
      windowDays,
      deadlineDay: Math.round((this.day + windowDays) * 10) / 10,
      payoutK: basePayout,
      latePenaltyK,
      expiresDay: this.day + 9,
    };

    this.contracts.push(contract);
    const p = PORTS[from];
    this.emit('radarPing', {
      lon: p.lon,
      lat: p.lat,
      color: isElectronics ? 'magenta' : 'cyan',
    });
    this.emit('stateChanged');
  }

  /** Calculate full landed freight economics, delays, draft compliance, and risk for a route. */
  evaluateRoute(contract: CargoContract, route: RouteDef, useSpotPriority: boolean): RouteEvaluation {
    let blocked = false;
    let blockedReason: string | null = null;
    let transitFeeK = 0;
    let spotFeeK = 0;
    let spotAvailable = false;
    let spotDaysSaved = 0;
    let delayDays = 0;
    let fuelCostK = route.baseFuelK;
    let riskScore = 0;
    const warnings: string[] = [];

    // Heavy grain tankers burn ~12% more bunker fuel
    if (contract.cargoType === 'grain') {
      fuelCostK = Math.round(fuelCostK * 1.12);
    }

    for (const cpId of route.chokepoints) {
      const cp = this.chokepoints[cpId];
      transitFeeK += cp.baseFeeK;

      if (cp.status === 'CLOSED') {
        blocked = true;
        blockedReason = `${cp.name} is CLOSED — select a detour corridor.`;
        riskScore += 3;
      } else if (cp.status === 'LOW_WATER') {
        if (contract.draftM > cp.lowWaterDraftM) {
          blocked = true;
          blockedReason = `DRAFT EXCEEDED at ${cp.name} (${contract.draftM}m > ${cp.lowWaterDraftM}m limit).`;
          riskScore += 3;
        } else {
          warnings.push(`${cp.name}: Low Water (+${cp.delayDays}d queue)`);
          spotAvailable = true;
          spotDaysSaved += cp.delayDays;
          if (useSpotPriority) {
            spotFeeK += cp.spotFeeK;
          } else {
            delayDays += cp.delayDays;
          }
          riskScore += 1;
        }
      } else if (cp.status === 'CONGESTION') {
        warnings.push(`${cp.name}: Congested (+${cp.delayDays}d)`);
        spotAvailable = true;
        spotDaysSaved += cp.delayDays;
        if (useSpotPriority) {
          spotFeeK += cp.spotFeeK;
        } else {
          delayDays += cp.delayDays;
        }
        riskScore += 1;
      } else if (cp.status === 'PIRACY_ALERT') {
        warnings.push(`${cp.name}: Security Alert`);
        spotAvailable = true;
        spotDaysSaved += cp.delayDays;
        if (useSpotPriority) {
          spotFeeK += cp.spotFeeK;
        } else {
          delayDays += cp.delayDays;
          riskScore += 2;
        }
      }
    }

    for (const szId of route.stormZones) {
      const st = this.storms[szId];
      if (st.active) {
        fuelCostK += st.extraFuelK;
        delayDays += st.delayDays;
        riskScore += 2;
        warnings.push(`${st.name} (+$${st.extraFuelK}k fuel, +${st.delayDays}d)`);
      }
    }

    // Electronics express ships sail 12% faster
    const speedFactor = contract.cargoType === 'electronics' ? 0.88 : 1.0;
    const estimatedDays = Math.round((route.baseDays * speedFactor + delayDays) * 10) / 10;
    const projectedArrivalDay = Math.round((this.day + estimatedDays) * 10) / 10;
    const willBeLate = projectedArrivalDay > contract.deadlineDay;
    const totalCostK = Math.round(fuelCostK + transitFeeK + spotFeeK);
    const expectedRevenue = willBeLate ? contract.payoutK - contract.latePenaltyK : contract.payoutK;
    const projectedNetK = Math.round(expectedRevenue - totalCostK);

    const riskLevel: RouteEvaluation['riskLevel'] =
      blocked || riskScore >= 3 || willBeLate ? 'HIGH' : riskScore >= 1 ? 'MODERATE' : 'LOW';

    return {
      route,
      blocked,
      blockedReason,
      fuelCostK,
      transitFeeK,
      spotFeeK,
      spotAvailable,
      spotDaysSaved,
      totalCostK,
      estimatedDays,
      projectedArrivalDay,
      willBeLate,
      projectedNetK,
      riskLevel,
      warnings,
    };
  }

  dispatchContract(contractId: string, routeId: string, useSpotPriority: boolean): boolean {
    if (this.screen !== 'playing') return false;
    const idx = this.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return false;
    const contract = this.contracts[idx];
    const routes = getRoutesBetween(contract.from, contract.to);
    const route = routes.find((r) => r.id === routeId);
    if (!route) return false;

    const evalRes = this.evaluateRoute(contract, route, useSpotPriority);
    if (evalRes.blocked) return false;

    // Deduct landed operating costs upfront
    this.budgetK -= evalRes.totalCostK;
    this.contracts.splice(idx, 1);

    const startPos = sampleRoutePosition(route.waypoints, 0);
    const vessel: ActiveVessel = {
      id: `V-${this.idSeq++}`,
      contract,
      route,
      useSpotPriority,
      startDay: this.day,
      totalDays: evalRes.estimatedDays,
      elapsedDays: 0,
      progress: 0,
      costPaidK: evalRes.totalCostK,
      stormHit: false,
      extraDelayApplied: 0,
      lon: startPos.lon,
      lat: startPos.lat,
      headingRad: startPos.headingRad,
    };

    this.vessels.push(vessel);
    this.emit('radarPing', {
      lon: startPos.lon,
      lat: startPos.lat,
      color: contract.cargoType === 'electronics' ? 'magenta' : 'cyan',
    });
    this.emit('ticker', {
      text: `Dispatched ${contract.vesselName} via ${route.name} ($${evalRes.totalCostK}k landed cost, ETA ${evalRes.estimatedDays}d).`,
      severity: 'info',
    });
    this.emit('sfx', 'lock_in');
    this.emit('stateChanged');
    return true;
  }

  private completeVesselDelivery(v: ActiveVessel): void {
    const onTime = this.day <= v.contract.deadlineDay + 0.15;
    this.deliveredTotal += 1;
    const dest = PORTS[v.contract.to];

    if (onTime) {
      this.deliveredOnTime += 1;
      const bonus = v.contract.cargoType === 'electronics' ? 35 : 0;
      const payout = v.contract.payoutK + bonus;
      this.budgetK += payout;
      this.reputation = Math.min(100, this.reputation + (v.contract.cargoType === 'electronics' ? 6 : 3));
      const profit = payout - v.costPaidK;
      this.score += Math.max(50, Math.round(120 + profit * 1.5 + bonus * 2));
      this.emit('radarPing', { lon: dest.lon, lat: dest.lat, color: 'green', label: `+$${payout}k` });
      this.emit('ticker', {
        text: `ON-TIME ARRIVAL: ${v.contract.vesselName} reached ${dest.name}! Payout +$${payout}k.`,
        severity: 'info',
      });
      this.emit('sfx', 'arrival');
    } else {
      const reduced = Math.max(0, v.contract.payoutK - v.contract.latePenaltyK);
      this.budgetK += reduced;
      this.reputation = Math.max(0, this.reputation - (v.contract.cargoType === 'electronics' ? 14 : 9));
      this.score += Math.max(0, Math.round(reduced * 0.25));
      this.emit('radarPing', { lon: dest.lon, lat: dest.lat, color: 'red', label: 'LATE' });
      this.emit('ticker', {
        text: `LATE DELIVERY: ${v.contract.vesselName} missed ${dest.name} window (-$${v.contract.latePenaltyK}k penalty).`,
        severity: 'alert',
      });
      this.emit('sfx', 'penalty');
    }
    this.emit('stateChanged');
  }

  private finishShift(reason: string): void {
    this.screen = 'gameover';
    this.speed = 0;
    this.endReason = reason;
    const onTime = this.getOnTimeRate();
    if (this.budgetK >= 950 && onTime >= 85 && this.reputation >= 80) {
      this.grade = 'S';
    } else if (this.budgetK >= 650 && onTime >= 75) {
      this.grade = 'A';
    } else if (this.budgetK >= 350 && onTime >= 60) {
      this.grade = 'B';
    } else if (this.budgetK > 0) {
      this.grade = 'C';
    } else {
      this.grade = 'D';
    }
    this.emit('shiftEnded');
    this.emit('stateChanged');
  }
}

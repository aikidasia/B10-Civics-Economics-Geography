import { CrisisEvent, HabitatState, WeatherState } from '../types';
import { buildCrisisDeck } from './Events';

// 1 Sol = 6 real seconds at 1x speed -> 30 Sols = 3 minutes at 1x (90s at 2x)
export const SECONDS_PER_SOL = 6.0;
const STORM_WARN_SOL = 7;
const STORM_START_SOL = 10;
const STORM_END_SOL = 24; // 14-sol dust storm (Sols 10..23 inclusive)

export interface SimCallbacks {
  onAlert?: (msg: string) => void;
  onEvent?: (ev: CrisisEvent) => void;
  onLog?: (msg: string) => void;
  onEnd?: (victory: boolean, reason: string) => void;
}

export class HabitatSim {
  public state: HabitatState;
  private deck: Record<string, CrisisEvent>;
  private callbacks: SimCallbacks;
  private lastAlertAt = -99;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.deck = buildCrisisDeck();
    this.state = this.createInitialState();
  }

  public createInitialState(): HabitatState {
    return {
      screen: 'title',
      victory: false,
      failReason: '',
      sol: 1.0,
      solProgress: 0.25, // Start in Martian morning sunlight
      targetSols: 30,

      o2Pct: 21.0,
      co2Ppm: 480,
      h2Buffer: 55,
      waterL: 480,

      cropHealth: 96,
      foodRations: 180,

      weather: 'clear',
      stormIntensity: 0,
      solarOutputKw: 18.0,
      powerDemandKw: 12.2,
      netPowerKw: 5.8,
      batteryKwh: 96,
      batteryMaxKwh: 120,
      batteryUpgrades: 0,
      brownout: false,

      crewAlive: 12,
      morale: 86,
      charterTrust: 84,
      crewSpeedFactor: 1.0,
      rationFactor: 1.0,
      sabotageActive: false,

      deltaO2: 0,
      deltaCo2: 0,
      deltaWater: 0,

      activeWarnings: [],
      lastLog: 'Sol 1: All dome seals nominal. Closed-loop life support online.',
      pendingEvent: null,
      triggeredEventIds: [],
      hypoxiaTimer: 0,
      score: 0,

      controls: {
        electrolysis: 55,
        sabatier: 55,
        hydroponics: 65,
        dormReroute: false,
        speed: 1,
      },
    };
  }

  public reset(startPlaying = false): void {
    this.deck = buildCrisisDeck();
    this.state = this.createInitialState();
    this.lastAlertAt = -99;
    if (startPlaying) {
      this.state.screen = 'playing';
    }
  }

  public setControl<K extends keyof HabitatState['controls']>(
    key: K,
    value: HabitatState['controls'][K]
  ): void {
    this.state.controls[key] = value;
  }

  public expandBattery(): boolean {
    const s = this.state;
    if (s.screen !== 'playing' || s.batteryUpgrades >= 3) return false;
    // Costs 25 kWh of stored energy + crew effort (requires >= 30 kWh in battery)
    if (s.batteryKwh < 30) {
      this.pushLog('Need at least 30 kWh stored to fabricate & wire a new battery rack.');
      return false;
    }
    s.batteryKwh -= 25;
    s.batteryUpgrades += 1;
    s.batteryMaxKwh += 40;
    this.pushLog(`Battery bank expanded to ${s.batteryMaxKwh} kWh (+40 kWh rack online).`);
    return true;
  }

  public resolveEvent(choiceId: string): boolean {
    const s = this.state;
    if (!s.pendingEvent) return false;
    const choice = s.pendingEvent.choices.find((c) => c.id === choiceId);
    if (!choice) return false;
    const summary = choice.apply(s);
    s.pendingEvent = null;
    this.pushLog(summary);
    return true;
  }

  public step(rawDtSeconds: number): void {
    const s = this.state;
    if (s.screen !== 'playing') return;
    if (s.pendingEvent) return; // Pause simulation while player resolves Charter Vote / Sabotage
    if (s.controls.speed === 0) return;

    const dt = Math.min(rawDtSeconds, 0.1) * s.controls.speed;
    const dSol = dt / SECONDS_PER_SOL;
    const prevSolInt = Math.floor(s.sol);
    s.sol += dSol;
    s.solProgress = (s.solProgress + dSol) % 1.0;

    // 1. Weather & Martian Dust Storm (Sols 10..23 = 14-sol storm)
    const solInt = Math.floor(s.sol);
    let weather: WeatherState = 'clear';
    let targetStorm = 0;
    if (solInt >= STORM_START_SOL && solInt < STORM_END_SOL) {
      weather = 'storm';
      // Peaks in middle of the 14-sol dust storm (0.68 to 0.82 solar reduction)
      const mid = (s.sol - STORM_START_SOL) / (STORM_END_SOL - STORM_START_SOL);
      targetStorm = 0.65 + 0.17 * Math.sin(mid * Math.PI);
    } else if (solInt >= STORM_WARN_SOL && solInt < STORM_START_SOL) {
      weather = 'warning';
      targetStorm = 0.12;
    }
    s.weather = weather;
    s.stormIntensity += (targetStorm - s.stormIntensity) * Math.min(1, dt * 1.4);

    // 2. Solar Power Generation (Martian daylight curve)
    // Daylight spans solProgress 0.12..0.88 with smooth sine peak; ambient diffuse light keeps min > 0
    const sunAngle = Math.sin(s.solProgress * Math.PI);
    const clearSolarKw = 4.0 + 25.0 * Math.pow(Math.max(0, sunAngle), 1.35);
    s.solarOutputKw = clearSolarKw * (1.0 - s.stormIntensity * 0.88);

    // 3. Power Demand & Brownout Physics
    const elecRate = s.controls.electrolysis / 100;
    const sabaRate = s.controls.sabatier / 100;
    const hydroRate = s.controls.hydroponics / 100;

    const baseHabitatKw = s.controls.dormReroute ? 1.8 : 7.3; // Dorm reroute saves 5.5 kW
    const elecKw = elecRate * 6.8;
    const sabaKw = sabaRate * 3.8;
    const hydroKw = hydroRate * 5.2;

    s.powerDemandKw = baseHabitatKw + elecKw + sabaKw + hydroKw;
    s.netPowerKw = s.solarOutputKw - s.powerDemandKw;

    // Battery storage integration (1 Sol = 24.6 Martian hours, scaled to kWh/sol for readability)
    const dKwh = s.netPowerKw * (dSol * 10.5);
    s.batteryKwh = Math.max(0, Math.min(s.batteryMaxKwh, s.batteryKwh + dKwh));
    s.brownout = s.batteryKwh <= 0.2 && s.netPowerKw < -0.1;

    // Power throttle factor if in brownout
    const powerFactor = s.brownout
      ? Math.max(0.2, s.solarOutputKw / Math.max(1, s.powerDemandKw))
      : 1.0;

    // 4. Stoichiometric Chemistry & Biology Rates (per Sol)
    // Crew (12 astronauts): -3.2% O2/sol, +720 ppm CO2/sol, -36 L water/sol (30L recoverable via urine/condensate, net -36 before Sabatier)
    const crewO2Use = 3.2;
    const crewCo2Gen = 740;
    const crewWaterNetUse = 32; // Net water lost before Sabatier recycling
    const crewFoodUse = 12 * s.rationFactor;

    // Electrolysis: 2H2O -> 2H2 + O2
    const waterAvailFactor = s.waterL > 20 ? 1.0 : Math.max(0.1, s.waterL / 20);
    const effElec = elecRate * powerFactor * waterAvailFactor;
    const elecO2Gen = effElec * 3.6;        // up to +3.6% O2/sol
    const elecWaterUse = effElec * 34;      // up to -34 L/sol
    const elecH2Gen = effElec * 75;         // feeds Sabatier

    // H2 Buffer connects Electrolysis -> Sabatier stoichiometrically
    const sabaH2Need = sabaRate * powerFactor * 70;
    const h2AvailRatio = sabaH2Need > 0.01 ? Math.min(1.0, (s.h2Buffer + elecH2Gen * dSol) / Math.max(1, sabaH2Need * dSol * 4 + 8)) : 1.0;
    const co2AvailRatio = Math.min(1.0, Math.max(0.15, (s.co2Ppm - 260) / 300));
    const effSaba = sabaRate * powerFactor * h2AvailRatio * co2AvailRatio;

    const sabaCo2Scrub = effSaba * 760;     // up to -760 ppm CO2/sol
    const sabaWaterGen = effSaba * 66;      // up to +66 L/sol recycled water!
    const sabaH2Use = effSaba * 70;

    s.h2Buffer = Math.max(0, Math.min(100, s.h2Buffer + (elecH2Gen - sabaH2Use) * dSol));

    // Biology (Hydroponics): CO2 + H2O + Light -> O2 + Food
    // Crops thrive when hydroponics >= 30%, water > 100L, CO2 > 320ppm, and not in brownout
    const cropSupport =
      hydroRate > 0.15 && s.waterL > 80 && s.co2Ppm > 280 && !s.brownout ? 1 : -1;
    const cropTargetDelta = cropSupport > 0 ? 12 * hydroRate : -22;
    s.cropHealth = Math.max(10, Math.min(100, s.cropHealth + cropTargetDelta * dSol));

    const effHydro = hydroRate * powerFactor * (s.cropHealth / 100) * waterAvailFactor;
    const hydroO2Gen = effHydro * 2.4;      // up to +2.4% O2/sol
    const hydroCo2Scrub = effHydro * 520;   // up to -520 ppm CO2/sol
    const hydroWaterUse = effHydro * 16;    // up to -16 L/sol
    const hydroFoodGen = effHydro * 19;     // up to +19 rations/sol

    // Sabotage secret leak if active
    const sabWaterLeak = s.sabotageActive ? 18 : 0;
    const sabFoodLeak = s.sabotageActive ? 5 : 0;
    const sabO2Leak = s.sabotageActive ? 0.55 : 0;

    // Net closed-loop deltas per Sol
    s.deltaO2 = elecO2Gen + hydroO2Gen - crewO2Use - sabO2Leak;
    s.deltaCo2 = crewCo2Gen - sabaCo2Scrub - hydroCo2Scrub;
    s.deltaWater = sabaWaterGen - crewWaterNetUse - elecWaterUse - hydroWaterUse - sabWaterLeak;
    const deltaFood = hydroFoodGen - crewFoodUse - sabFoodLeak;

    s.o2Pct = Math.max(10, Math.min(26, s.o2Pct + s.deltaO2 * dSol));
    s.co2Ppm = Math.max(250, Math.min(6000, s.co2Ppm + s.deltaCo2 * dSol));
    s.waterL = Math.max(0, Math.min(600, s.waterL + s.deltaWater * dSol));
    s.foodRations = Math.max(0, Math.min(400, s.foodRations + deltaFood * dSol));

    // 5. Crew Fatigue (O2 Depletion) & Morale Dynamics
    if (s.o2Pct < 18.5) {
      const severity = Math.min(1, (18.5 - s.o2Pct) / 4.0);
      s.crewSpeedFactor = Math.max(0.35, 1.0 - severity * 0.65);
    } else {
      s.crewSpeedFactor = 1.0;
    }

    let moraleDelta = 1.8; // Baseline steady recovery when life support is healthy
    if (s.controls.dormReroute) moraleDelta -= 6.5;
    if (s.brownout) moraleDelta -= 9.0;
    if (s.o2Pct < 18.5) moraleDelta -= 7.5;
    if (s.co2Ppm > 1500) moraleDelta -= 6.5;
    if (s.waterL < 120) moraleDelta -= 5.0;
    if (s.foodRations < 20) moraleDelta -= 8.0;
    if (s.cropHealth > 80 && hydroRate >= 0.4) moraleDelta += 1.6; // Green dome biophilia bonus!
    if (s.weather === 'storm') moraleDelta -= 1.2;

    s.morale = Math.max(0, Math.min(100, s.morale + moraleDelta * dSol));

    // 6. Warnings & Critical Failure Timers
    const warnings: string[] = [];
    if (s.o2Pct < 18.5) warnings.push('LOW O₂ — CREW FATIGUE');
    if (s.co2Ppm > 1500) warnings.push('HIGH CO₂ — SCRUBBER NEEDED');
    if (s.waterL < 140) warnings.push('LOW WATER — BOOST SABATIER');
    if (s.brownout) warnings.push('POWER BROWNOUT — REROUTE DORMS');
    if (s.controls.dormReroute) warnings.push('DORMS IN DARKNESS (-MORALE)');
    if (s.sabotageActive) warnings.push('UNEXPLAINED RESOURCE DRAIN');
    if (s.morale < 30) warnings.push('LOW MORALE — MUTINY RISK');
    s.activeWarnings = warnings;

    if (warnings.length > 0 && s.sol - this.lastAlertAt > 1.8) {
      this.lastAlertAt = s.sol;
      this.callbacks.onAlert?.(warnings[0]);
    }

    // Critical hypoxia / CO2 toxicity check
    if (s.o2Pct <= 14.2 || s.co2Ppm >= 4500) {
      s.hypoxiaTimer += dt;
    } else {
      s.hypoxiaTimer = Math.max(0, s.hypoxiaTimer - dt * 1.5);
    }

    // 7. Scheduled Sol Logs & Civics / Sabotage Events
    if (Math.floor(s.sol) > prevSolInt) {
      this.onNewSol(Math.floor(s.sol));
    }

    // 8. Score computation
    s.score = Math.round(
      (s.sol - 1) * 120 +
        s.morale * 10 +
        s.charterTrust * 8 +
        s.cropHealth * 4 +
        s.batteryUpgrades * 150
    );

    // 9. Win / Loss Checks
    if (s.hypoxiaTimer >= 4.5) {
      const cause =
        s.o2Pct <= 14.2
          ? 'Catastrophic Oxygen Depletion: Atmosphere dropped below breathable threshold.'
          : 'Acute CO₂ Toxicity: Unscrubbed carbon dioxide overwhelmed life support.';
      this.finishMission(false, cause);
      return;
    }
    if (s.morale <= 0.1) {
      this.finishMission(
        false,
        'Colony Charter Collapse: Crew morale hit zero and mutiny ended command.'
      );
      return;
    }
    if (s.waterL <= 0.1 && s.foodRations <= 0.1) {
      this.finishMission(
        false,
        'Closed-Loop Breakdown: Both water and food reserves exhausted.'
      );
      return;
    }
    if (s.sol >= s.targetSols + 0.01) {
      s.sol = s.targetSols;
      this.finishMission(
        true,
        'All 12 astronauts survived 30 Sols and the 14-day Martian dust storm with closed-loop life support intact!'
      );
    }
  }

  private onNewSol(solNum: number): void {
    const s = this.state;
    if (solNum === 7) {
      this.pushLog('Sol 7: Orbital radar detects a massive dust storm forming! Expand batteries.');
      this.triggerEvent('storm_prep_vote');
    } else if (solNum === 10) {
      this.pushLog('Sol 10: 14-SOL DUST STORM HAS ARRIVED! Solar output plummeting.');
      this.callbacks.onAlert?.('14-SOL DUST STORM ARRIVED — SOLAR DROPPING');
    } else if (solNum === 13) {
      s.sabotageActive = true;
      this.pushLog('Sol 13: Telemetry anomaly! Unexplained water & ration loss detected.');
      this.triggerEvent('sabotage_stash');
    } else if (solNum === 16) {
      this.triggerEvent('mid_storm_vote');
    } else if (solNum === 24) {
      this.pushLog('Sol 24: Skies clearing! Solar arrays recovering to full Martian daylight.');
    } else if (solNum === 25) {
      this.triggerEvent('final_charter_accord');
    }
  }

  private triggerEvent(id: string): void {
    const s = this.state;
    if (s.triggeredEventIds.includes(id)) return;
    const ev = this.deck[id];
    if (!ev) return;
    s.triggeredEventIds.push(id);
    s.pendingEvent = ev;
    this.callbacks.onEvent?.(ev);
  }

  private pushLog(msg: string): void {
    this.state.lastLog = msg;
    this.callbacks.onLog?.(msg);
  }

  private finishMission(victory: boolean, reason: string): void {
    const s = this.state;
    s.screen = 'gameover';
    s.victory = victory;
    s.failReason = reason;
    if (victory) {
      s.score += 1000;
    }
    this.callbacks.onEnd?.(victory, reason);
  }
}

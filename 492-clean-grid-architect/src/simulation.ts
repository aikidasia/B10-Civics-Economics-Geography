import type {
  ActiveDispatchState,
  DaySimulationResult,
  GridEvent,
  HourlySnapshot,
  ResourceConfig,
  ScenarioDef,
} from './types';

// Engineering & economic constants
const NUCLEAR_CF = 0.94;
const BATTERY_C_RATE = 0.36;          // Max MW charge/discharge per MWh of capacity
const BATTERY_SURGE_MULT = 1.42;      // +42% discharge ceiling during Battery Surge
const BATTERY_ROUNDTRIP_EFF = 0.88;
const BATTERY_CHARGE_EFF = Math.sqrt(BATTERY_ROUNDTRIP_EFF);
const BATTERY_DISCHARGE_EFF = Math.sqrt(BATTERY_ROUNDTRIP_EFF);
const EMERGENCY_HYDRO_MW = 1800;      // Instant zero-carbon reserve injection for 2 hours

// Daily amortized capital + fixed O&M ($/MW-day or $/MWh-day) & variable $/MWh
const COST_FIXED_PER_MW_DAY = {
  solar: 235,
  wind: 365,
  hydro: 480,
  nuclear: 1420,
  coal: 390,
};
const COST_VAR_PER_MWH = {
  solar: 0,
  wind: 0,
  hydro: 7,
  nuclear: 9,
  coal: 38,
};
const BATTERY_COST_PER_MWH_DAY = 105; // $/MWh-day amortized storage capital
const GRID_TD_BASE_PER_KWH = 0.032;   // Transmission & distribution baseline $/kWh
const LOAD_SHIFT_FEE_PER_KWH = 0.0035;
const EMERGENCY_HYDRO_USE_COST = 95000; // Spillway wear/reserve cost per activation
const HOUSEHOLD_MONTHLY_KWH = 900;

// Emissions (grams CO2 per kWh)
const COAL_CO2_G_PER_KWH = 900;
const BASELINE_CO2_G_PER_KWH = 720; // Legacy regional coal-dominated grid baseline

export function isEmergencyHydroActive(hour: number, releaseHours: number[]): boolean {
  return releaseHours.some((h) => hour >= h && hour < h + 2);
}

export function isBatterySurgeActive(hour: number, surgeHours: number[]): boolean {
  return surgeHours.some((h) => hour >= h && hour < h + 2);
}

export function getActiveEventAtHour(scenario: ScenarioDef, hour: number, eventsEnabled: boolean): GridEvent | null {
  if (!eventsEnabled) return null;
  for (const ev of scenario.events) {
    if (hour >= ev.startHour && hour < ev.startHour + ev.durationHours) {
      return ev;
    }
  }
  return null;
}

export function simulateDay(
  scenario: ScenarioDef,
  config: ResourceConfig,
  dispatch: ActiveDispatchState,
): DaySimulationResult {
  // Precompute 24-hour demand with optional Load Shifting Incentives
  const baseDemands = scenario.demandProfile.map((w) => Math.round(w * scenario.peakDemandMW));
  const shiftedDemands = [...baseDemands];

  if (dispatch.loadShifting) {
    // Shift 14% of evening peak (17:00-21:00) into overnight valley (00:00-05:00)
    let shiftedTotal = 0;
    for (let h = 17; h <= 21; h++) {
      const cut = shiftedDemands[h] * 0.14;
      shiftedDemands[h] -= cut;
      shiftedTotal += cut;
    }
    const perNightHour = shiftedTotal / 6;
    for (let h = 0; h <= 5; h++) {
      shiftedDemands[h] += perNightHour;
    }
  }

  // Battery starts the day at 35% state of charge (overnight carryover)
  let batterySocMWh = config.batteryMWh * 0.35;
  const maxBatteryPowerMW = config.batteryMWh * BATTERY_C_RATE;

  const hours: HourlySnapshot[] = [];
  let totalDemandMWh = 0;
  let totalCleanMWh = 0;
  let totalCoalMWh = 0;
  let totalVarCost = 0;

  let stability = 100;
  let minStabilityPct = 100;
  let brownoutHours = 0;
  let maxDeficitMW = 0;
  let blackoutHour: number | null = null;

  for (let h = 0; h < 24; h++) {
    const activeEvent = getActiveEventAtHour(scenario, h, dispatch.eventsEnabled);
    const baseDemandMW = shiftedDemands[h];
    const demandMW = baseDemandMW + (activeEvent?.demandBonusMW ?? 0);

    // Non-dispatchable clean baseload & renewables
    const nuclearMW = config.nuclear * NUCLEAR_CF;
    const solarMult = activeEvent?.solarMultiplier ?? 1;
    const windMult = activeEvent?.windMultiplier ?? 1;
    const solarMW = config.solar * scenario.solarProfile[h] * solarMult;
    const windMW = config.wind * scenario.windProfile[h] * windMult;

    // Hydro has 30% minimum river-flow baseload + up to 70% fast dispatchable
    const hydroMinMW = config.hydro * 0.30;
    const hydroDispatchCapMW = config.hydro * 0.70;

    // Emergency hydro release adds +1,800 MW instant zero-carbon reserve
    const emergencyHydroMW = isEmergencyHydroActive(h, dispatch.hydroReleaseHours)
      ? EMERGENCY_HYDRO_MW
      : 0;

    const cleanFixedMW = nuclearMW + solarMW + windMW + hydroMinMW + emergencyHydroMW;

    let hydroDispatchMW = 0;
    let coalMW = 0;
    let batteryChargeMW = 0;
    let batteryDischargeMW = 0;
    let curtailedMW = 0;

    if (cleanFixedMW >= demandMW) {
      // Clean surplus! Charge battery first, curtail remainder
      const surplusMW = cleanFixedMW - demandMW;
      if (config.batteryMWh > 0 && batterySocMWh < config.batteryMWh) {
        const roomMWh = config.batteryMWh - batterySocMWh;
        const maxAcceptMW = Math.min(maxBatteryPowerMW, roomMWh / BATTERY_CHARGE_EFF);
        batteryChargeMW = Math.min(surplusMW, maxAcceptMW);
        batterySocMWh += batteryChargeMW * BATTERY_CHARGE_EFF;
      }
      curtailedMW = Math.max(0, surplusMW - batteryChargeMW);
    } else {
      // Remaining net load after fixed clean generation
      let remaining = demandMW - cleanFixedMW;

      // 1. Dispatch clean Hydro first (zero carbon, fast ramp)
      hydroDispatchMW = Math.min(remaining, hydroDispatchCapMW);
      remaining -= hydroDispatchMW;

      // 2. Discharge Battery Storage next (clean stored energy)
      if (remaining > 0 && batterySocMWh > 0 && config.batteryMWh > 0) {
        const surgeMult = isBatterySurgeActive(h, dispatch.batterySurgeHours) ? BATTERY_SURGE_MULT : 1.0;
        const maxDeliverMW = Math.min(
          maxBatteryPowerMW * surgeMult,
          batterySocMWh * BATTERY_DISCHARGE_EFF,
        );
        batteryDischargeMW = Math.min(remaining, maxDeliverMW);
        batterySocMWh = Math.max(0, batterySocMWh - batteryDischargeMW / BATTERY_DISCHARGE_EFF);
        remaining -= batteryDischargeMW;
      }

      // 3. Dispatch legacy Coal last (high carbon fallback)
      if (remaining > 0 && config.coal > 0) {
        coalMW = Math.min(remaining, config.coal);
        remaining -= coalMW;
      }
    }

    const hydroMW = hydroMinMW + hydroDispatchMW;
    const totalSupplyMW = nuclearMW + coalMW + hydroMW + emergencyHydroMW + windMW + solarMW + batteryDischargeMW;
    const deficitMW = Math.max(0, demandMW - totalSupplyMW);

    // Frequency & grid stability physics
    const brownout = deficitMW > 60;
    if (brownout) {
      brownoutHours++;
      maxDeficitMW = Math.max(maxDeficitMW, deficitMW);
      const severity = Math.min(1, deficitMW / 1400);
      stability = Math.max(0, stability - (14 + severity * 34));
    } else {
      // Gentle stability recovery when supply meets demand cleanly
      stability = Math.min(100, stability + 4);
    }

    minStabilityPct = Math.min(minStabilityPct, stability);

    if (blackoutHour === null && (stability <= 35 || deficitMW >= 1500 || brownoutHours >= 4)) {
      blackoutHour = h;
    }

    const frequencyHz = brownout
      ? Math.max(58.4, 60.0 - (deficitMW / demandMW) * 9.5)
      : 60.0;

    // Accumulate energy & variable cost
    totalDemandMWh += demandMW;
    const deliveredClean = Math.max(0, demandMW - deficitMW - coalMW);
    totalCleanMWh += deliveredClean;
    totalCoalMWh += coalMW;

    totalVarCost +=
      hydroMW * COST_VAR_PER_MWH.hydro +
      nuclearMW * COST_VAR_PER_MWH.nuclear +
      coalMW * COST_VAR_PER_MWH.coal;

    const batterySocPct = config.batteryMWh > 0 ? (batterySocMWh / config.batteryMWh) * 100 : 0;

    hours.push({
      hour: h,
      demandMW,
      baseDemandMW,
      nuclearMW,
      coalMW,
      hydroMW,
      emergencyHydroMW,
      windMW,
      solarMW,
      batteryDischargeMW,
      batteryChargeMW,
      batterySocMWh,
      batterySocPct,
      curtailedMW,
      totalSupplyMW,
      deficitMW,
      frequencyHz,
      brownout,
      activeEvent,
    });
  }

  // Daily fixed capital costs
  const fixedCost =
    config.solar * COST_FIXED_PER_MW_DAY.solar +
    config.wind * COST_FIXED_PER_MW_DAY.wind +
    config.hydro * COST_FIXED_PER_MW_DAY.hydro +
    config.nuclear * COST_FIXED_PER_MW_DAY.nuclear +
    config.coal * COST_FIXED_PER_MW_DAY.coal +
    config.batteryMWh * BATTERY_COST_PER_MWH_DAY +
    dispatch.hydroReleaseHours.length * EMERGENCY_HYDRO_USE_COST;

  const deliveredMWh = Math.max(1, totalDemandMWh);
  const genLcoe = (fixedCost + totalVarCost) / (deliveredMWh * 1000);
  const lcoePerKwh = genLcoe + GRID_TD_BASE_PER_KWH + (dispatch.loadShifting ? LOAD_SHIFT_FEE_PER_KWH : 0);
  const householdMonthlyBill = Math.round(lcoePerKwh * HOUSEHOLD_MONTHLY_KWH);

  // Carbon reduction vs baseline coal grid
  const actualCO2 = totalCoalMWh * 1000 * COAL_CO2_G_PER_KWH;
  const baselineCO2 = deliveredMWh * 1000 * BASELINE_CO2_G_PER_KWH;
  const carbonReductionPct = Math.max(0, Math.min(100, (1 - actualCO2 / baselineCO2) * 100));

  const passedReliability = blackoutHour === null && brownoutHours <= 1 && minStabilityPct >= 60;
  const passedBudget = lcoePerKwh <= scenario.budgetCapLcoe + 0.0004;
  const passedCarbon = carbonReductionPct >= scenario.carbonTargetPct - 0.1;
  const won = passedReliability && passedBudget && passedCarbon;

  let failReason: string | null = null;
  if (!passedReliability) {
    failReason = blackoutHour !== null
      ? `Regional blackout triggered at ${String(blackoutHour).padStart(2, '0')}:00 due to dusk supply shortfall (${Math.round(maxDeficitMW).toLocaleString()} MW deficit).`
      : `Grid suffered ${brownoutHours} brownout hours. Add battery storage, dispatchable power, or fire Emergency Hydro during dusk drops.`;
  } else if (!passedCarbon) {
    failReason = `Carbon reduction reached ${carbonReductionPct.toFixed(1)}%, short of the ${scenario.carbonTargetPct}% target. Lower Coal MW and expand renewables.`;
  } else if (!passedBudget) {
    failReason = `LCOE cost hit $${lcoePerKwh.toFixed(3)}/kWh, exceeding the $${scenario.budgetCapLcoe.toFixed(3)}/kWh household budget cap. Trim excess capacity.`;
  }

  // Star rating & score
  let stars = 0;
  let score = 0;
  if (won) {
    stars = 1;
    const budgetMargin = scenario.budgetCapLcoe - lcoePerKwh;
    const carbonMargin = carbonReductionPct - scenario.carbonTargetPct;
    if (brownoutHours === 0 && (budgetMargin >= 0.004 || carbonMargin >= 6)) stars = 2;
    if (brownoutHours === 0 && budgetMargin >= 0.008 && carbonMargin >= 10) stars = 3;
    score = Math.round(
      1000 +
      minStabilityPct * 6 +
      Math.max(0, budgetMargin) * 45000 +
      Math.max(0, carbonMargin) * 28 +
      stars * 250,
    );
  }

  return {
    hours,
    totalDemandMWh,
    totalCleanMWh,
    totalCoalMWh,
    lcoePerKwh,
    householdMonthlyBill,
    carbonReductionPct,
    brownoutHours,
    maxDeficitMW,
    minStabilityPct,
    finalStabilityPct: stability,
    blackoutHour,
    passedReliability,
    passedBudget,
    passedCarbon,
    won,
    stars,
    score,
    failReason,
  };
}

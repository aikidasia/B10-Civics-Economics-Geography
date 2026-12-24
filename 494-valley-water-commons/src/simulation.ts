import type {
  AquiferState,
  EmergencyCapLevel,
  FarmPlot,
  GameState,
  MarketOffer,
  PolicyState,
  WeatherType,
  YearReport,
} from './types';

export const TOWN_EXTRACTION_M3 = 9500;
export const AQUIFER_MAX_M3 = 260000;
export const AQUIFER_MIN_M3 = 40000;
export const TOWN_WELL_DEPTH_M = 28.0;
export const MAX_YEARS = 10;

interface WeatherScheduleEntry {
  weather: WeatherType;
  rechargeM3: number;
  label: string;
}

const WEATHER_SCHEDULE: WeatherScheduleEntry[] = [
  { weather: 'normal', rechargeM3: 72000, label: 'Normal Rain' },
  { weather: 'dry', rechargeM3: 54000, label: 'Dry Spell' },
  { weather: 'wet', rechargeM3: 92000, label: 'Wet Season' },
  { weather: 'normal', rechargeM3: 74000, label: 'Normal Rain' },
  { weather: 'drought', rechargeM3: 44000, label: 'Severe Drought' },
  { weather: 'normal', rechargeM3: 75000, label: 'Normal Rain' },
  { weather: 'wet', rechargeM3: 95000, label: 'Wet Season' },
  { weather: 'dry', rechargeM3: 56000, label: 'Dry Spell' },
  { weather: 'drought', rechargeM3: 46000, label: 'Severe Drought' },
  { weather: 'normal', rechargeM3: 78000, label: 'Normal Rain' },
];

export function getWeatherInfo(year: number): WeatherScheduleEntry {
  const idx = Math.max(0, Math.min(WEATHER_SCHEDULE.length - 1, year - 1));
  return WEATHER_SCHEDULE[idx];
}

export function computeDepthFromVolume(volumeM3: number): number {
  const clamped = Math.max(AQUIFER_MIN_M3, Math.min(AQUIFER_MAX_M3, volumeM3));
  const ratio = (AQUIFER_MAX_M3 - clamped) / (AQUIFER_MAX_M3 - AQUIFER_MIN_M3);
  return Math.round((12.0 + ratio * 40.0) * 10) / 10;
}

export function computeWellStatus(depthM: number): 'healthy' | 'low' | 'dry' {
  if (depthM >= TOWN_WELL_DEPTH_M) return 'dry';
  if (depthM >= TOWN_WELL_DEPTH_M - 2.2) return 'low';
  return 'healthy';
}

export function computeFarmAreaM2(farm: FarmPlot): number {
  if (farm.irrigationType === 'pivot') {
    const r = farm.radiusM ?? 100;
    return Math.round(Math.PI * r * r);
  }
  const l = farm.lengthM ?? 150;
  const w = farm.widthM ?? 100;
  return Math.round(l * w);
}

export function computeFarmNetVolumeM3(farm: FarmPlot): number {
  return Math.round(computeFarmAreaM2(farm) * farm.targetDepthM);
}

/**
 * Estimates gross groundwater pump draw (m³) for a farm under current policy & settings.
 */
export function estimateFarmGrossExtractionM3(
  farm: FarmPlot,
  policy: PolicyState,
): number {
  if (farm.viability <= 0) return 0;
  const netTarget = computeFarmNetVolumeM3(farm);
  const wasteFactor = farm.verifiedThisYear ? 1.0 : 1.12;
  // Excess pricing nudges farms to trim voluntary waste slightly if over quota
  let plannedGross = (netTarget / farm.efficiency) * farm.allocationPct * wasteFactor;
  if (plannedGross > farm.quotaM3 && policy.excessPrice > 0.35) {
    const priceDamp = Math.min(0.16, (policy.excessPrice - 0.35) * 0.24);
    plannedGross *= 1 - priceDamp;
  }
  // Emergency cap enforces mandatory extraction cutback
  if (policy.emergencyCapPct > 0) {
    plannedGross *= 1 - policy.emergencyCapPct / 100;
  }
  return Math.round(plannedGross);
}

export function estimateValleyTotals(state: GameState): {
  farmExtractionM3: number;
  townExtractionM3: number;
  catchmentOffsetM3: number;
  totalExtractionM3: number;
  expectedRechargeM3: number;
  netBalanceM3: number;
} {
  const farmExtractionM3 = state.farms.reduce(
    (sum, f) => sum + estimateFarmGrossExtractionM3(f, state.policy),
    0,
  );
  const townExtractionM3 = TOWN_EXTRACTION_M3;
  const grossTotal = farmExtractionM3 + townExtractionM3;
  // Stored catchment water offsets groundwater pumping automatically
  const catchmentOffsetM3 = Math.min(
    state.policy.catchmentStoredM3,
    Math.round(farmExtractionM3 * 0.45),
  );
  const totalExtractionM3 = Math.max(0, grossTotal - catchmentOffsetM3);
  const expectedRechargeM3 = state.expectedRechargeM3;
  const netBalanceM3 = expectedRechargeM3 - totalExtractionM3;
  return {
    farmExtractionM3,
    townExtractionM3,
    catchmentOffsetM3,
    totalExtractionM3,
    expectedRechargeM3,
    netBalanceM3,
  };
}

export function verifyFarmCalculation(
  farm: FarmPlot,
  enteredAreaM2: number,
  enteredVolumeM3: number,
): { ok: boolean; exactArea: number; exactVolume: number; message: string } {
  const exactArea = computeFarmAreaM2(farm);
  const exactVolume = computeFarmNetVolumeM3(farm);

  // Accept either Math.PI (3.14159) or 3.14 within 2.5% tolerance
  const areaErr = Math.abs(enteredAreaM2 - exactArea) / Math.max(1, exactArea);
  const volErr = Math.abs(enteredVolumeM3 - exactVolume) / Math.max(1, exactVolume);

  if (areaErr <= 0.025 && volErr <= 0.025) {
    return {
      ok: true,
      exactArea,
      exactVolume,
      message: `Verified! Exact crop water need is ${exactVolume.toLocaleString()} m³. Over-watering waste (-12%) eliminated!`,
    };
  }
  if (areaErr > 0.025) {
    const formulaHint =
      farm.irrigationType === 'pivot'
        ? `Area = π × ${farm.radiusM}² ≈ ${exactArea.toLocaleString()} m²`
        : `Area = ${farm.lengthM} × ${farm.widthM} = ${exactArea.toLocaleString()} m²`;
    return {
      ok: false,
      exactArea,
      exactVolume,
      message: `Check your Area calculation. Hint: ${formulaHint}.`,
    };
  }
  return {
    ok: false,
    exactArea,
    exactVolume,
    message: `Area looks right! Now multiply Area × Depth (${farm.targetDepthM} m) for Volume in m³.`,
  };
}

export function generateMarketOffers(state: GameState): MarketOffer[] {
  const offers: MarketOffer[] = [];
  const surplusFarms = state.farms.filter((f) => {
    const need = estimateFarmGrossExtractionM3(f, state.policy);
    return f.viability > 0 && f.quotaM3 - need >= 2000;
  });
  const deficitFarms = state.farms.filter((f) => {
    const need = estimateFarmGrossExtractionM3(f, state.policy);
    return f.viability > 0 && need - f.quotaM3 >= 2000;
  });

  if (surplusFarms.length > 0 && deficitFarms.length > 0) {
    const seller = surplusFarms[0];
    const buyer = deficitFarms[0];
    const sellerSurplus = seller.quotaM3 - estimateFarmGrossExtractionM3(seller, state.policy);
    const buyerDeficit = estimateFarmGrossExtractionM3(buyer, state.policy) - buyer.quotaM3;
    const volumeM3 = Math.max(2000, Math.round(Math.min(sellerSurplus, buyerDeficit, 6000) / 500) * 500);
    const clearingPrice = Math.round(((state.policy.basePrice + state.policy.excessPrice) * 0.5) * 100) / 100;
    offers.push({
      id: `trade_y${state.year}_1`,
      sellerFarmId: seller.id,
      buyerFarmId: buyer.id,
      volumeM3,
      pricePerM3: clearingPrice,
      executed: false,
    });
  } else if (state.farms.length >= 3) {
    // Offer a smaller peer balancing trade between Meadow Drip and Sunridge Pivot
    const seller = state.farms[1];
    const buyer = state.farms[2];
    if (seller.quotaM3 >= 11000 && seller.viability > 0 && buyer.viability > 0) {
      const clearingPrice = Math.round(((state.policy.basePrice + state.policy.excessPrice) * 0.48) * 100) / 100;
      offers.push({
        id: `trade_y${state.year}_peer`,
        sellerFarmId: seller.id,
        buyerFarmId: buyer.id,
        volumeM3: 2500,
        pricePerM3: clearingPrice,
        executed: false,
      });
    }
  }
  return offers;
}

export function createInitialGameState(bestScore = 0): GameState {
  const initialAquiferVol = 185000;
  const depthM = computeDepthFromVolume(initialAquiferVol);
  const w1 = getWeatherInfo(1);

  const farms: FarmPlot[] = [
    {
      id: 'north_pivot',
      name: 'North Pivot Farm',
      cropName: 'Winter Wheat',
      irrigationType: 'pivot',
      radiusM: 120,
      targetDepthM: 0.40,
      efficiency: 0.78,
      allocationPct: 1.0,
      verifiedThisYear: false,
      quotaM3: 24000,
      viability: 86,
      lastYieldPct: 92,
      lastExtractionM3: 23200,
      canRetrofitDrip: true,
    },
    {
      id: 'meadow_drip',
      name: 'Meadow Drip Farm',
      cropName: 'Orchard & Greens',
      irrigationType: 'drip',
      lengthM: 180,
      widthM: 110,
      targetDepthM: 0.50,
      efficiency: 0.94,
      allocationPct: 1.0,
      verifiedThisYear: false,
      quotaM3: 15000,
      viability: 90,
      lastYieldPct: 96,
      lastExtractionM3: 10532,
      canRetrofitDrip: false,
    },
    {
      id: 'sunridge_pivot',
      name: 'Sunridge Pivot Farm',
      cropName: 'Valley Alfalfa',
      irrigationType: 'pivot',
      radiusM: 140,
      targetDepthM: 0.45,
      efficiency: 0.78,
      allocationPct: 1.0,
      verifiedThisYear: false,
      quotaM3: 28000,
      viability: 84,
      lastYieldPct: 94,
      lastExtractionM3: 35524,
      canRetrofitDrip: true,
    },
  ];

  const policy: PolicyState = {
    basePrice: 0.12,
    excessPrice: 0.45,
    emergencyCapPct: 0,
    catchmentLevel: 1,
    catchmentStoredM3: 4000,
    catchmentCapacityM3: 8000,
  };

  const aquifer: AquiferState = {
    volumeM3: initialAquiferVol,
    maxVolumeM3: AQUIFER_MAX_M3,
    minVolumeM3: AQUIFER_MIN_M3,
    waterTableDepthM: depthM,
    townWellDepthM: TOWN_WELL_DEPTH_M,
    consecutiveDryYears: 0,
    townWellStatus: computeWellStatus(depthM),
  };

  const state: GameState = {
    screen: 'title',
    year: 1,
    maxYears: MAX_YEARS,
    weather: w1.weather,
    expectedRechargeM3: w1.rechargeM3,
    score: 0,
    bestScore,
    lives: 2,
    valleyCredits: 22000,
    communityHealth: 92,
    aquifer,
    policy,
    farms,
    marketOffers: [],
    selectedFarmId: 'north_pivot',
    activeDrawer: null,
    isSimulatingYear: false,
    lastReport: null,
    endReason: '',
    grade: 'B',
    verifiedCalculationsTotal: 0,
    tradesCompletedTotal: 0,
  };

  state.marketOffers = generateMarketOffers(state);
  return state;
}

export function executeMarketTrade(state: GameState, offerId: string): boolean {
  const offer = state.marketOffers.find((o) => o.id === offerId && !o.executed);
  if (!offer) return false;
  const seller = state.farms.find((f) => f.id === offer.sellerFarmId);
  const buyer = state.farms.find((f) => f.id === offer.buyerFarmId);
  if (!seller || !buyer) return false;

  seller.quotaM3 = Math.max(4000, seller.quotaM3 - offer.volumeM3);
  buyer.quotaM3 += offer.volumeM3;
  seller.viability = Math.min(100, seller.viability + 5);
  buyer.viability = Math.min(100, buyer.viability + 4);
  offer.executed = true;
  state.tradesCompletedTotal += 1;
  state.score += 150;
  return true;
}

export function upgradeCatchment(state: GameState): { ok: boolean; cost: number } {
  if (state.policy.catchmentLevel >= 3) return { ok: false, cost: 0 };
  const cost = state.policy.catchmentLevel === 1 ? 8500 : 12000;
  if (state.valleyCredits < cost) return { ok: false, cost };
  state.valleyCredits -= cost;
  state.policy.catchmentLevel += 1;
  state.policy.catchmentCapacityM3 = state.policy.catchmentLevel * 8000;
  state.policy.catchmentStoredM3 = Math.min(
    state.policy.catchmentCapacityM3,
    state.policy.catchmentStoredM3 + 3500,
  );
  state.score += 250;
  return { ok: true, cost };
}

export function retrofitFarmToDrip(state: GameState, farmId: string): { ok: boolean; cost: number } {
  const farm = state.farms.find((f) => f.id === farmId);
  const cost = 9500;
  if (!farm || !farm.canRetrofitDrip || state.valleyCredits < cost) {
    return { ok: false, cost };
  }
  state.valleyCredits -= cost;
  const oldArea = computeFarmAreaM2(farm);
  // Convert circular pivot to an equivalent rectangular drip zone (~92% footprint, 94% efficiency)
  const rectArea = Math.round(oldArea * 0.92);
  const lengthM = Math.round(Math.sqrt(rectArea * 1.25) / 10) * 10;
  const widthM = Math.round((rectArea / lengthM) / 10) * 10;
  farm.irrigationType = 'drip';
  farm.radiusM = undefined;
  farm.lengthM = lengthM;
  farm.widthM = widthM;
  farm.efficiency = 0.94;
  farm.canRetrofitDrip = false;
  farm.verifiedThisYear = false;
  farm.viability = Math.min(100, farm.viability + 8);
  state.score += 350;
  return { ok: true, cost };
}

export function setEmergencyCap(state: GameState, level: EmergencyCapLevel): void {
  state.policy.emergencyCapPct = level;
}

/**
 * Advances one full hydrological year, updating aquifer volume, town wells,
 * farm yields/viability, valley credits, and win/loss conditions.
 */
export function simulateYearStep(state: GameState): YearReport {
  const wInfo = getWeatherInfo(state.year);
  const rainfallRechargeM3 = wInfo.rechargeM3;

  // 1. Rainwater catchment captures seasonal rain based on weather & level
  const capturePerLevel =
    wInfo.weather === 'wet' ? 6000 : wInfo.weather === 'normal' ? 4000 : wInfo.weather === 'dry' ? 1800 : 600;
  const rawCapture = capturePerLevel * state.policy.catchmentLevel;
  const spaceAvail = state.policy.catchmentCapacityM3 - state.policy.catchmentStoredM3;
  const catchmentCapturedM3 = Math.min(spaceAvail, rawCapture);
  state.policy.catchmentStoredM3 += catchmentCapturedM3;

  // 2. Calculate each farm's extraction, water fees, yield & viability
  let totalFarmExtraction = 0;
  let totalRevenue = 0;
  let totalYield = 0;
  let activeFarms = 0;

  for (const farm of state.farms) {
    if (farm.viability <= 0) {
      farm.lastExtractionM3 = 0;
      farm.lastYieldPct = 0;
      continue;
    }
    activeFarms += 1;
    const grossExt = estimateFarmGrossExtractionM3(farm, state.policy);
    farm.lastExtractionM3 = grossExt;
    totalFarmExtraction += grossExt;

    // Effective water delivered to crops
    const netTarget = computeFarmNetVolumeM3(farm);
    const effectiveDelivered = grossExt * farm.efficiency * (farm.verifiedThisYear ? 1.0 : 0.91);
    const ratio = effectiveDelivered / Math.max(1, netTarget);

    // Yield peaks near 1.0 ratio; over-watering slightly wastes without boosting yield
    let yieldPct = ratio >= 1.0 ? 100 : Math.max(35, Math.round(ratio * 100));
    if (farm.verifiedThisYear) {
      yieldPct = Math.min(100, yieldPct + 4);
    }
    farm.lastYieldPct = yieldPct;
    totalYield += yieldPct;

    // Tiered water pricing billing
    const baseVol = Math.min(grossExt, farm.quotaM3);
    const excessVol = Math.max(0, grossExt - farm.quotaM3);
    const waterBill = baseVol * state.policy.basePrice + excessVol * state.policy.excessPrice;
    totalRevenue += Math.round(waterBill);

    // Farm profitability & viability adjustment
    const cropIncome = (yieldPct / 100) * (netTarget * 0.28);
    const margin = cropIncome - waterBill;
    let deltaV = margin >= 0 ? Math.min(6, Math.round(margin / 1200)) : Math.max(-18, Math.round(margin / 600));
    if (state.policy.emergencyCapPct === 30) deltaV -= 3;
    farm.viability = Math.max(0, Math.min(100, farm.viability + deltaV));
  }

  // 3. Use surface rainwater catchment to offset groundwater pumping
  const catchmentUsedM3 = Math.min(
    state.policy.catchmentStoredM3,
    Math.round(totalFarmExtraction * 0.45),
  );
  state.policy.catchmentStoredM3 -= catchmentUsedM3;

  const netGroundwaterExtraction = Math.max(
    0,
    totalFarmExtraction + TOWN_EXTRACTION_M3 - catchmentUsedM3,
  );
  const netAquiferChangeM3 = rainfallRechargeM3 - netGroundwaterExtraction;

  // 4. Update aquifer volume and water table depth
  state.aquifer.volumeM3 = Math.max(
    AQUIFER_MIN_M3,
    Math.min(AQUIFER_MAX_M3, state.aquifer.volumeM3 + netAquiferChangeM3),
  );
  state.aquifer.waterTableDepthM = computeDepthFromVolume(state.aquifer.volumeM3);
  state.aquifer.townWellStatus = computeWellStatus(state.aquifer.waterTableDepthM);

  const townShortage = state.aquifer.townWellStatus === 'dry';
  if (townShortage) {
    state.aquifer.consecutiveDryYears += 1;
    state.communityHealth = Math.max(0, state.communityHealth - 26);
    state.lives = Math.max(0, 2 - state.aquifer.consecutiveDryYears);
  } else {
    state.aquifer.consecutiveDryYears = 0;
    state.lives = 2;
    const heal = state.aquifer.townWellStatus === 'healthy' ? 5 : 0;
    const capPenalty = state.policy.emergencyCapPct === 30 ? -4 : state.policy.emergencyCapPct === 15 ? -1 : 0;
    state.communityHealth = Math.max(0, Math.min(100, state.communityHealth + heal + capPenalty));
  }

  // 5. Valley credits (water fee revenue minus town upkeep)
  const upkeep = 2400;
  const netCredits = totalRevenue - upkeep;
  state.valleyCredits = Math.max(0, state.valleyCredits + netCredits);

  const avgYieldPct = activeFarms > 0 ? Math.round(totalYield / activeFarms) : 0;

  // 6. Score progression
  const yearScore =
    (townShortage ? 0 : 400) +
    Math.round(avgYieldPct * 3) +
    (netAquiferChangeM3 >= 0 ? 250 : 0) +
    state.farms.filter((f) => f.verifiedThisYear).length * 120;
  state.score += yearScore;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
  }

  const sign = netAquiferChangeM3 >= 0 ? '+' : '';
  const summaryText = townShortage
    ? `Recharge ${rainfallRechargeM3.toLocaleString()} m³ vs. Pumping ${netGroundwaterExtraction.toLocaleString()} m³ (${sign}${netAquiferChangeM3.toLocaleString()} m³). Water table fell to ${state.aquifer.waterTableDepthM.toFixed(1)} m — BELOW shallow town wells!`
    : `Recharge ${rainfallRechargeM3.toLocaleString()} m³ vs. Pumping ${netGroundwaterExtraction.toLocaleString()} m³ (${sign}${netAquiferChangeM3.toLocaleString()} m³). Catchment offset ${catchmentUsedM3.toLocaleString()} m³. Avg crop yield: ${avgYieldPct}%.`;

  const report: YearReport = {
    year: state.year,
    weather: wInfo.weather,
    rainfallRechargeM3,
    catchmentCapturedM3,
    catchmentUsedM3,
    farmExtractionM3: totalFarmExtraction,
    townExtractionM3: TOWN_EXTRACTION_M3,
    netAquiferChangeM3,
    revenueCredits: netCredits,
    avgYieldPct,
    townShortage,
    summaryText,
  };
  state.lastReport = report;

  // 7. Check Loss / Win Conditions
  const viableFarmsCount = state.farms.filter((f) => f.viability > 0).length;
  if (state.aquifer.consecutiveDryYears >= 2) {
    state.screen = 'gameover';
    state.endReason =
      'Willow Creek’s shallow town wells remained dry for 2 consecutive years, triggering a valley-wide water emergency.';
    state.grade = 'F';
  } else if (state.communityHealth <= 0) {
    state.screen = 'gameover';
    state.endReason = 'Community health collapsed due to sustained water shortages and hardship.';
    state.grade = 'F';
  } else if (viableFarmsCount === 0) {
    state.screen = 'gameover';
    state.endReason = 'All valley farms went bankrupt under unsustainable water pricing or cutbacks.';
    state.grade = 'F';
  } else if (state.year >= state.maxYears) {
    state.screen = 'victory';
    const healthyBonus =
      state.aquifer.townWellStatus === 'healthy' && state.communityHealth >= 80 && viableFarmsCount === 3;
    state.grade =
      healthyBonus && state.score >= 5200
        ? 'S'
        : state.aquifer.townWellStatus === 'healthy' && state.score >= 4200
          ? 'A'
          : state.aquifer.townWellStatus !== 'dry'
            ? 'B'
            : 'C';
    state.endReason = `You guided Willow Creek Valley through all ${state.maxYears} years with ${viableFarmsCount}/3 thriving farms and a ${state.aquifer.waterTableDepthM.toFixed(1)} m water table!`;
  } else {
    // Advance to next year
    state.year += 1;
    const nextW = getWeatherInfo(state.year);
    state.weather = nextW.weather;
    state.expectedRechargeM3 = nextW.rechargeM3;
    // Slight seasonal crop rotation / depth shift so calculator stays engaging!
    for (const f of state.farms) {
      f.verifiedThisYear = false;
      if (state.year % 2 === 0) {
        f.targetDepthM = Math.round((f.targetDepthM + (f.id === 'meadow_drip' ? -0.05 : 0.05)) * 100) / 100;
      } else {
        f.targetDepthM = f.id === 'north_pivot' ? 0.40 : f.id === 'meadow_drip' ? 0.50 : 0.45;
      }
    }
    state.marketOffers = generateMarketOffers(state);
  }

  return report;
}

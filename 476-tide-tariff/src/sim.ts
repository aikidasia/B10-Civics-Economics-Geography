import {
  BanquetEvent,
  BoatState,
  CapLevel,
  FactoryState,
  PermitTradeOffer,
  SeasonName,
  SimState,
  TurnForecast,
} from './types';

export const ECO_NET_COST = 140;
export const SCRUBBER_COST = 160;
export const COOP_BROKER_COST = 60;
export const CRITICAL_THRESHOLD = 25;
export const MAX_TURNS = 12;

export function getSeasonForTurn(turn: number): SeasonName {
  if (turn <= 3) return 'Spring';
  if (turn <= 6) return 'Summer';
  if (turn <= 9) return 'Autumn';
  return 'Winter';
}

function createInitialBoats(): BoatState[] {
  return [
    {
      id: 'boat_gullwing',
      name: 'S.S. Gullwing',
      captain: 'Capt. Mara',
      colorHex: '#E85D4A',
      textureKey: 'boat_coral',
      baseCatch: 5.2,
      actualCatch: 5.2,
      privateProfit: 68,
      hasEcoNets: false,
      permitQuota: 5.2,
      permitDelta: 0,
      satisfaction: 75,
      homeNormX: 0.24,
      homeNormY: 0.34,
    },
    {
      id: 'boat_tidebreaker',
      name: 'M.V. Tidebreaker',
      captain: 'Capt. Bram',
      colorHex: '#E6A82E',
      textureKey: 'boat_gold',
      baseCatch: 4.2,
      actualCatch: 4.2,
      privateProfit: 56,
      hasEcoNets: false,
      permitQuota: 4.2,
      permitDelta: 0,
      satisfaction: 78,
      homeNormX: 0.42,
      homeNormY: 0.44,
    },
    {
      id: 'boat_saltwind',
      name: 'F.V. Saltwind',
      captain: 'Capt. Lin',
      colorHex: '#1FA6A0',
      textureKey: 'boat_teal',
      baseCatch: 3.6,
      actualCatch: 3.6,
      privateProfit: 50,
      hasEcoNets: false,
      permitQuota: 3.6,
      permitDelta: 0,
      satisfaction: 84,
      homeNormX: 0.56,
      homeNormY: 0.62,
    },
    {
      id: 'boat_barnacle',
      name: 'S.S. Barnacle',
      captain: 'Capt. Otto',
      colorHex: '#3B5BA5',
      textureKey: 'boat_base',
      baseCatch: 4.6,
      actualCatch: 4.6,
      privateProfit: 60,
      hasEcoNets: false,
      permitQuota: 4.6,
      permitDelta: 0,
      satisfaction: 72,
      homeNormX: 0.22,
      homeNormY: 0.66,
    },
    {
      id: 'boat_pelagia',
      name: 'F.V. Pelagia',
      captain: 'Capt. Sora',
      colorHex: '#2E9E5B',
      textureKey: 'boat_emerald',
      baseCatch: 3.9,
      actualCatch: 3.9,
      privateProfit: 52,
      hasEcoNets: false,
      permitQuota: 3.9,
      permitDelta: 0,
      satisfaction: 80,
      homeNormX: 0.39,
      homeNormY: 0.72,
    },
  ];
}

function createInitialFactories(): FactoryState[] {
  return [
    {
      id: 'fac_cannery',
      name: 'Harbor Cannery',
      owner: 'Ms. Vance',
      baseEmission: 4.4,
      actualEmission: 4.4,
      baseProfit: 82,
      privateProfit: 82,
      marginalAbatementCost: 16,
      hasScrubbers: false,
      permitQuota: 4.4,
      permitDelta: 0,
      satisfaction: 78,
      normX: 0.625,
      normY: 0.195,
    },
    {
      id: 'fac_kelp',
      name: 'Kelp & Salt Works',
      owner: 'Mr. Halvorsen',
      baseEmission: 4.0,
      actualEmission: 4.0,
      baseProfit: 78,
      privateProfit: 78,
      marginalAbatementCost: 24,
      hasScrubbers: false,
      permitQuota: 4.0,
      permitDelta: 0,
      satisfaction: 80,
      normX: 0.765,
      normY: 0.245,
    },
    {
      id: 'fac_shipwrights',
      name: 'Bayshore Shipwrights',
      owner: 'Ms. Okafor',
      baseEmission: 5.0,
      actualEmission: 5.0,
      baseProfit: 92,
      privateProfit: 92,
      marginalAbatementCost: 32,
      hasScrubbers: false,
      permitQuota: 5.0,
      permitDelta: 0,
      satisfaction: 74,
      normX: 0.845,
      normY: 0.385,
    },
    {
      id: 'fac_foundry',
      name: 'Anchor Foundry',
      owner: 'Mr. Krag',
      baseEmission: 6.4,
      actualEmission: 6.4,
      baseProfit: 112,
      privateProfit: 112,
      marginalAbatementCost: 42,
      hasScrubbers: false,
      permitQuota: 6.4,
      permitDelta: 0,
      satisfaction: 70,
      normX: 0.855,
      normY: 0.545,
    },
  ];
}

export function createInitialSimState(screen: 'title' | 'playing' = 'title'): SimState {
  const state: SimState = {
    screen,
    turn: 1,
    maxTurns: MAX_TURNS,
    season: 'Spring',
    fishStock: 82,
    airQuality: 84,
    treasury: 450,
    cumulativeProfit: 0,
    cumulativeExternalCost: 0,
    cumulativeSocialWelfare: 0,
    cumulativeTaxRevenue: 0,
    tradesExecuted: 0,
    heatwaveTurnsLeft: 0,
    policy: {
      pigouvianTax: 0,
      capLevel: 'off',
      cooperativeQuota: false,
      cooperativeStrength: 1.0,
      sanctuaryBonus: 0,
      citizenDividendActive: false,
    },
    boats: createInitialBoats(),
    factories: createInitialFactories(),
    permitTrades: [],
    activeBanquet: null,
    history: [],
    outcome: null,
    lastTurnSummary: 'Laissez-faire harbor: open-access boats and unpriced factory smoke.',
    warnings: [],
    score: 0,
    selectedEntityId: null,
  };
  recomputeWarnings(state);
  return state;
}

export function generatePermitTrades(state: SimState): PermitTradeOffer[] {
  if (state.policy.capLevel === 'off') return [];

  const priceBase = state.policy.capLevel === 'strict' ? 32 : 24;
  const trades: PermitTradeOffer[] = [];

  // Emissions permit trade 1: Harbor Cannery (low MAC $16) -> Anchor Foundry (high MAC $42)
  const cannery = state.factories.find((f) => f.id === 'fac_cannery')!;
  const foundry = state.factories.find((f) => f.id === 'fac_foundry')!;
  const emUnits1 = state.policy.capLevel === 'strict' ? 2 : 1.5;
  const emGain1 = Math.round(
    emUnits1 * (foundry.marginalAbatementCost - cannery.marginalAbatementCost) * 1.15
  );
  trades.push({
    id: `trade_em_1_t${state.turn}`,
    kind: 'emissions',
    sellerName: cannery.name,
    buyerName: foundry.name,
    sellerId: cannery.id,
    buyerId: foundry.id,
    units: emUnits1,
    pricePerUnit: priceBase + 4,
    efficiencyGain: emGain1,
    executed: false,
  });

  // Emissions permit trade 2: Kelp Works (MAC $24) -> Bayshore Shipwrights (MAC $32)
  const kelp = state.factories.find((f) => f.id === 'fac_kelp')!;
  const ship = state.factories.find((f) => f.id === 'fac_shipwrights')!;
  const emUnits2 = state.policy.capLevel === 'strict' ? 1.5 : 1;
  const emGain2 = Math.round(
    emUnits2 * (ship.marginalAbatementCost - kelp.marginalAbatementCost) * 1.4
  );
  trades.push({
    id: `trade_em_2_t${state.turn}`,
    kind: 'emissions',
    sellerName: kelp.name,
    buyerName: ship.name,
    sellerId: kelp.id,
    buyerId: ship.id,
    units: emUnits2,
    pricePerUnit: priceBase,
    efficiencyGain: Math.max(18, emGain2),
    executed: false,
  });

  // Catch quota trade: F.V. Saltwind (low catch) -> S.S. Gullwing (high catch)
  const saltwind = state.boats.find((b) => b.id === 'boat_saltwind')!;
  const gullwing = state.boats.find((b) => b.id === 'boat_gullwing')!;
  const catchUnits = state.policy.capLevel === 'strict' ? 1.5 : 1;
  const catchGain = Math.round(catchUnits * 22);
  trades.push({
    id: `trade_catch_t${state.turn}`,
    kind: 'catch',
    sellerName: saltwind.name,
    buyerName: gullwing.name,
    sellerId: saltwind.id,
    buyerId: gullwing.id,
    units: catchUnits,
    pricePerUnit: priceBase - 2,
    efficiencyGain: catchGain,
    executed: false,
  });

  return trades;
}

function computeBoatAndFactoryRates(state: SimState): {
  totalCatch: number;
  totalEmissions: number;
  taxRevenue: number;
  privateProfit: number;
  externalCost: number;
  mpcMscRatio: number;
  boatResults: Map<string, { catchAmt: number; profit: number }>;
  facResults: Map<string, { emissionAmt: number; profit: number }>;
} {
  const { pigouvianTax, capLevel, cooperativeQuota, cooperativeStrength } = state.policy;
  const taxFraction = pigouvianTax / 45; // 0 .. 1

  const boatResults = new Map<string, { catchAmt: number; profit: number }>();
  const facResults = new Map<string, { emissionAmt: number; profit: number }>();

  // Cap multipliers
  const capCatchMult = capLevel === 'strict' ? 0.44 : capLevel === 'moderate' ? 0.62 : 1.0;
  const capEmitMult = capLevel === 'strict' ? 0.46 : capLevel === 'moderate' ? 0.65 : 1.0;

  let totalCatch = 0;
  let totalEmissions = 0;
  let privateProfit = 0;
  let taxRevenue = 0;

  // Stock availability factor: catches stay painfully high under open access until collapse
  const stockAvail = state.fishStock > 20 ? 1.0 : Math.max(0.45, state.fishStock / 20);

  for (const boat of state.boats) {
    let effort = boat.baseCatch;
    // Pigouvian tax shifts private marginal cost up -> reduces overfishing
    effort *= 1 - taxFraction * 0.34;
    // Cap-and-Trade hard cap
    effort *= capCatchMult;
    // Cooperative voluntary quota
    if (cooperativeQuota) {
      const coopCut = Math.min(0.42, 0.30 * cooperativeStrength);
      effort *= 1 - coopCut;
    }

    const catchRevenue = effort * 14.5 * stockAvail;
    // Eco-Nets dramatically cut biological depletion without cutting revenue!
    const stockDepletion = effort * (boat.hasEcoNets ? 0.56 : 1.0) * stockAvail;
    const boatTax = pigouvianTax > 0 ? stockDepletion * (pigouvianTax * 0.22) : 0;
    const netProfit = Math.max(8, catchRevenue - boatTax);

    totalCatch += stockDepletion;
    taxRevenue += boatTax;
    privateProfit += netProfit;
    boatResults.set(boat.id, { catchAmt: stockDepletion, profit: Math.round(netProfit) });
  }

  for (const fac of state.factories) {
    let emit = fac.baseEmission;
    let outputMult = 1.0;

    // Pigouvian tax vs Marginal Abatement Cost (MAC)
    if (pigouvianTax > 0) {
      if (pigouvianTax >= fac.marginalAbatementCost) {
        emit *= 0.54;
        outputMult *= 0.90;
      } else {
        const partial = pigouvianTax / fac.marginalAbatementCost;
        emit *= 1 - 0.36 * partial;
        outputMult *= 1 - 0.06 * partial;
      }
    }

    // Cap-and-trade cap
    if (capLevel !== 'off') {
      emit *= capEmitMult;
      outputMult *= capLevel === 'strict' ? 0.84 : 0.92;
    }

    // Clean-Tech Scrubbers slash emissions by 55% with zero output loss!
    if (fac.hasScrubbers) {
      emit *= 0.45;
    }

    const grossProfit = fac.baseProfit * outputMult;
    const facTax = pigouvianTax > 0 ? emit * (pigouvianTax * 0.32) : 0;
    const netProfit = Math.max(15, grossProfit - facTax);

    totalEmissions += emit;
    taxRevenue += facTax;
    privateProfit += netProfit;
    facResults.set(fac.id, { emissionAmt: emit, profit: Math.round(netProfit) });
  }

  // External damage cost (unpriced social cost of overfishing + air pollution)
  const excessCatch = Math.max(0, totalCatch - 9.5);
  const excessEmit = Math.max(0, totalEmissions - 9.5);
  const heatMult = state.heatwaveTurnsLeft > 0 ? 1.35 : 1.0;
  const externalCost = Math.round((excessCatch * 15 + excessEmit * 17) * heatMult);

  // Measure how close MPC is to MSC (0..1)
  const cleanRatio =
    (state.boats.filter((b) => b.hasEcoNets).length +
      state.factories.filter((f) => f.hasScrubbers).length) /
    9;
  const policyScore =
    taxFraction * 0.48 +
    (capLevel === 'strict' ? 0.45 : capLevel === 'moderate' ? 0.30 : 0) +
    (cooperativeQuota ? 0.22 : 0) +
    cleanRatio * 0.35;
  const mpcMscRatio = Math.min(1, policyScore);

  return {
    totalCatch,
    totalEmissions,
    taxRevenue: Math.round(taxRevenue),
    privateProfit: Math.round(privateProfit),
    externalCost,
    mpcMscRatio,
    boatResults,
    facResults,
  };
}

export function forecastTurn(state: SimState): TurnForecast {
  const rates = computeBoatAndFactoryRates(state);
  const airFactor = Math.max(0.35, Math.min(1.05, state.airQuality / 85));
  const heatFishMult = state.heatwaveTurnsLeft > 0 ? 0.5 : 1.0;
  const heatAirMult = state.heatwaveTurnsLeft > 0 ? 1.35 : 1.0;

  // Logistic fish regeneration
  const regen =
    0.34 * state.fishStock * (1 - state.fishStock / 100) * airFactor * heatFishMult +
    state.policy.sanctuaryBonus +
    (state.fishStock > 10 ? 2.2 * airFactor * heatFishMult : 0);

  const fishDelta = Math.round((regen - rates.totalCatch) * 10) / 10;
  const airDispersion = 11.2;
  const airDelta = Math.round((airDispersion - rates.totalEmissions * heatAirMult) * 10) / 10;

  return {
    fishDelta,
    airDelta,
    estTaxRevenue: rates.taxRevenue,
    estPrivateProfit: rates.privateProfit,
    estExternalCost: rates.externalCost,
    mpcMscRatio: rates.mpcMscRatio,
  };
}

export function recomputeWarnings(state: SimState): void {
  const warnings: string[] = [];
  if (state.heatwaveTurnsLeft > 0) {
    warnings.push(
      `EXTREME HEATWAVE (${state.heatwaveTurnsLeft}t): Fish regrowth -50%, Smog damage +35%`
    );
  }
  if (state.fishStock <= CRITICAL_THRESHOLD) {
    warnings.push('CRITICAL FISH STOCK: Below 25% tipping point — collapse imminent!');
  } else if (state.fishStock <= 45) {
    warnings.push('OVERFISHING WARNING: Bay fish stock declining rapidly.');
  }
  if (state.airQuality <= CRITICAL_THRESHOLD) {
    warnings.push('CRITICAL SMOG ALERT: Air quality below 25% — toxic runoff!');
  } else if (state.airQuality <= 45) {
    warnings.push('SMOG HAZE: Factory emissions hurting bay water & air.');
  }
  state.warnings = warnings;
}

function createBanquetForTurn(turn: number, state: SimState): BanquetEvent | null {
  if (turn === 3) {
    return {
      id: 'banquet_spring',
      season: 'Spring',
      turn,
      title: 'Spring Harbor Banquet Debate',
      speakerLeft: {
        name: 'Capt. Mara (S.S. Gullwing)',
        role: 'Fishing Fleet Rep',
        quote:
          '"The bay is still teeming—lift limits for the Spring Feast and we will double dockside revenue!"',
      },
      speakerRight: {
        name: 'Ms. Vance (Harbor Cannery)',
        role: 'Factory Guild Rep',
        quote:
          '"If we co-fund a spawning cove sanctuary now, our canneries stay supplied all year long."',
      },
      summary:
        'Townspeople gather on the cobblestone pier. Choose how to balance immediate harvest demand against long-term commons stewardship:',
      choices: [
        {
          id: 'spring_sanctuary',
          label: 'Fund Spawning Cove',
          effectText: '-$90 Treasury, +3% Fish/turn permanently, +6% Fish now',
          treasuryDelta: -90,
          fishDelta: 6,
          airDelta: 2,
          profitDelta: 20,
          satisfactionDelta: 5,
          special: 'marine_sanctuary',
        },
        {
          id: 'spring_feast',
          label: 'Approve Feast Harvest',
          effectText: '+$160 Profit, +$80 Treasury, -10% Fish Stock',
          treasuryDelta: 80,
          fishDelta: -10,
          airDelta: -3,
          profitDelta: 160,
          satisfactionDelta: 10,
          special: 'festival_boom',
        },
        {
          id: 'spring_coop',
          label: 'Strengthen Fleet Charter',
          effectText: '-$40 Treasury, boosts Co-op Quota power & +5% Fish',
          treasuryDelta: -40,
          fishDelta: 5,
          airDelta: 0,
          profitDelta: 30,
          satisfactionDelta: 8,
          special: 'strengthen_coop',
        },
      ],
    };
  }

  if (turn === 6) {
    return {
      id: 'banquet_summer',
      season: 'Summer',
      turn,
      title: 'Midsummer Smog & Heat Summit',
      speakerLeft: {
        name: 'Capt. Lin (F.V. Saltwind)',
        role: 'Coastal Co-op Voice',
        quote:
          '"Factory smoke is turning our cove murky during the heatwave! Make polluters pay the true social cost."',
      },
      speakerRight: {
        name: 'Mr. Krag (Anchor Foundry)',
        role: 'Heavy Industry Rep',
        quote:
          '"Rebate part of the Pigouvian tax as a town dividend and give us a clean-air grant instead of shutting us down!"',
      },
      summary:
        `With Fish Stock at ${Math.round(state.fishStock)}% and Air Quality at ${Math.round(state.airQuality)}%, the town council demands a decisive compromise:`,
      choices: [
        {
          id: 'summer_dividend',
          label: 'Eco-Tax Citizen Dividend',
          effectText: '+$110 Profit, +6% Air Quality, +10 Fleet & Town Goodwill',
          treasuryDelta: -50,
          fishDelta: 3,
          airDelta: 6,
          profitDelta: 110,
          satisfactionDelta: 10,
          special: 'tax_rebate',
        },
        {
          id: 'summer_scrub_grant',
          label: 'Emergency Air Cleanup',
          effectText: '-$100 Treasury, +14% Air Quality immediately',
          treasuryDelta: -100,
          fishDelta: 2,
          airDelta: 14,
          profitDelta: 25,
          satisfactionDelta: 4,
        },
        {
          id: 'summer_deregulate',
          label: 'Summer Industry Boom',
          effectText: '+$210 Profit, +$90 Treasury, -11% Air Quality',
          treasuryDelta: 90,
          fishDelta: -4,
          airDelta: -11,
          profitDelta: 210,
          satisfactionDelta: 6,
        },
      ],
    };
  }

  if (turn === 9) {
    return {
      id: 'banquet_autumn',
      season: 'Autumn',
      turn,
      title: 'Autumn Harvest Banquet Debate',
      speakerLeft: {
        name: 'Capt. Sora (F.V. Pelagia)',
        role: 'Small-Boat Skipper',
        quote:
          '"Winter is coming. If we lock in sustainable quotas now, our children will inherit a thriving bay."',
      },
      speakerRight: {
        name: 'Ms. Okafor (Bayshore Shipwrights)',
        role: 'Harbor Industry',
        quote:
          '"Let us invest our surplus into green harbor tech so both profit and blue skies finish strong!"',
      },
      summary:
        'Three turns remain before the annual stewardship audit. Set the town’s final seasonal priority:',
      choices: [
        {
          id: 'autumn_green_bond',
          label: 'Issue Green Harbor Bond',
          effectText: '+$140 Treasury now, +5% Fish & +5% Air',
          treasuryDelta: 140,
          fishDelta: 5,
          airDelta: 5,
          profitDelta: 60,
          satisfactionDelta: 8,
        },
        {
          id: 'autumn_export',
          label: 'Autumn Export Push',
          effectText: '+$220 Profit, -8% Fish, -7% Air',
          treasuryDelta: 60,
          fishDelta: -8,
          airDelta: -7,
          profitDelta: 220,
          satisfactionDelta: 5,
        },
        {
          id: 'autumn_restoration',
          label: 'Bay Restoration Pact',
          effectText: '-$80 Treasury, +12% Fish Stock, +10% Air Quality',
          treasuryDelta: -80,
          fishDelta: 12,
          airDelta: 10,
          profitDelta: 40,
          satisfactionDelta: 10,
        },
      ],
    };
  }

  return null;
}

export function advanceTurn(state: SimState): {
  heatwaveStarted: boolean;
  banquetTriggered: boolean;
  collapsed: boolean;
  won: boolean;
} {
  if (state.screen !== 'playing' || state.outcome !== null || state.activeBanquet !== null) {
    return { heatwaveStarted: false, banquetTriggered: false, collapsed: false, won: false };
  }

  const rates = computeBoatAndFactoryRates(state);
  const forecast = forecastTurn(state);

  // Update each boat & factory state
  for (const boat of state.boats) {
    const res = rates.boatResults.get(boat.id);
    if (res) {
      boat.actualCatch = Math.round(res.catchAmt * 10) / 10;
      boat.privateProfit = res.profit;
    }
    boat.permitDelta = 0;
  }
  for (const fac of state.factories) {
    const res = rates.facResults.get(fac.id);
    if (res) {
      fac.actualEmission = Math.round(res.emissionAmt * 10) / 10;
      fac.privateProfit = res.profit;
    }
    fac.permitDelta = 0;
  }

  // Apply fish stock & air quality changes
  state.fishStock = Math.max(0, Math.min(100, Math.round((state.fishStock + forecast.fishDelta) * 10) / 10));
  state.airQuality = Math.max(0, Math.min(100, Math.round((state.airQuality + forecast.airDelta) * 10) / 10));

  // Apply treasury, profit, external cost & social welfare
  const coopMaint = state.policy.cooperativeQuota ? 15 : 0;
  const netTreasuryGain = rates.taxRevenue - coopMaint + Math.round(rates.privateProfit * 0.14);
  state.treasury = Math.round(state.treasury + netTreasuryGain);
  state.cumulativeProfit += rates.privateProfit;
  state.cumulativeTaxRevenue += rates.taxRevenue;
  state.cumulativeExternalCost += rates.externalCost;
  const turnSocialWelfare = rates.privateProfit + rates.taxRevenue - rates.externalCost;
  state.cumulativeSocialWelfare += turnSocialWelfare;

  // Record history
  state.history.push({
    turn: state.turn,
    season: state.season,
    fishStock: state.fishStock,
    airQuality: state.airQuality,
    treasury: state.treasury,
    privateProfit: rates.privateProfit,
    externalCost: rates.externalCost,
    socialWelfare: turnSocialWelfare,
    taxRevenue: rates.taxRevenue,
    heatwave: state.heatwaveTurnsLeft > 0,
  });

  state.lastTurnSummary = `Turn ${state.turn} (${state.season}): Fish ${forecast.fishDelta >= 0 ? '+' : ''}${forecast.fishDelta}%, Air ${forecast.airDelta >= 0 ? '+' : ''}${forecast.airDelta}%, Profit +$${rates.privateProfit}${rates.taxRevenue > 0 ? `, Tax +$${rates.taxRevenue}` : ''}.`;

  // Update score
  state.score = Math.max(
    0,
    Math.round(
      state.cumulativeProfit * 0.4 +
        state.fishStock * 14 +
        state.airQuality * 14 +
        state.tradesExecuted * 80 -
        state.cumulativeExternalCost * 0.25
    )
  );

  // Check collapse conditions
  if (state.fishStock <= 0) {
    state.outcome = 'fish_collapse';
    state.screen = 'gameover';
    recomputeWarnings(state);
    return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
  }
  if (state.airQuality <= 0) {
    state.outcome = 'air_collapse';
    state.screen = 'gameover';
    recomputeWarnings(state);
    return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
  }
  if (state.treasury < -250) {
    state.outcome = 'economic_bust';
    state.screen = 'gameover';
    recomputeWarnings(state);
    return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
  }

  // Check win condition at end of Turn 12
  if (state.turn >= state.maxTurns) {
    if (state.fishStock >= CRITICAL_THRESHOLD && state.airQuality >= CRITICAL_THRESHOLD) {
      state.outcome = 'victory';
    } else if (state.fishStock < CRITICAL_THRESHOLD) {
      state.outcome = 'fish_collapse';
    } else {
      state.outcome = 'air_collapse';
    }
    state.screen = 'gameover';
    recomputeWarnings(state);
    return {
      heatwaveStarted: false,
      banquetTriggered: false,
      collapsed: state.outcome !== 'victory',
      won: state.outcome === 'victory',
    };
  }

  // Check if a Seasonal Harvest Banquet triggers at end of Turn 3, 6, or 9
  const banquet = createBanquetForTurn(state.turn, state);

  // Advance turn counter & season
  state.turn += 1;
  state.season = getSeasonForTurn(state.turn);

  // Heatwave schedule: Turn 4 (Summer heatwave, 2 turns) & Turn 8 (Late Summer/Autumn heatwave, 2 turns)
  let heatwaveStarted = false;
  if (state.heatwaveTurnsLeft > 0) {
    state.heatwaveTurnsLeft -= 1;
  }
  if (state.turn === 4 || state.turn === 8) {
    state.heatwaveTurnsLeft = 2;
    heatwaveStarted = true;
  }

  // Refresh permit trades for the new turn if Cap-and-Trade is active
  state.permitTrades = generatePermitTrades(state);

  if (banquet) {
    state.activeBanquet = banquet;
  }

  recomputeWarnings(state);
  return {
    heatwaveStarted,
    banquetTriggered: banquet !== null,
    collapsed: false,
    won: false,
  };
}

export function executePermitTrade(state: SimState, tradeId: string): PermitTradeOffer | null {
  const trade = state.permitTrades.find((t) => t.id === tradeId && !t.executed);
  if (!trade) return null;
  trade.executed = true;
  state.tradesExecuted += 1;

  // Efficiency gain from trading permits between low-MAC seller & high-MAC buyer!
  state.cumulativeProfit += trade.efficiencyGain;
  state.cumulativeSocialWelfare += trade.efficiencyGain;
  state.treasury += Math.round(trade.efficiencyGain * 0.45);
  state.score += trade.efficiencyGain * 2;

  if (trade.kind === 'emissions') {
    const seller = state.factories.find((f) => f.id === trade.sellerId);
    const buyer = state.factories.find((f) => f.id === trade.buyerId);
    if (seller) seller.permitDelta -= trade.units;
    if (buyer) buyer.permitDelta += trade.units;
  } else {
    const seller = state.boats.find((b) => b.id === trade.sellerId);
    const buyer = state.boats.find((b) => b.id === trade.buyerId);
    if (seller) seller.permitDelta -= trade.units;
    if (buyer) buyer.permitDelta += trade.units;
  }

  return trade;
}

export function applyBanquetChoice(state: SimState, choiceId: string): boolean {
  if (!state.activeBanquet) return false;
  const choice = state.activeBanquet.choices.find((c) => c.id === choiceId);
  if (!choice) return false;

  state.treasury += choice.treasuryDelta;
  state.fishStock = Math.max(0, Math.min(100, Math.round((state.fishStock + choice.fishDelta) * 10) / 10));
  state.airQuality = Math.max(0, Math.min(100, Math.round((state.airQuality + choice.airDelta) * 10) / 10));
  state.cumulativeProfit += choice.profitDelta;
  state.cumulativeSocialWelfare += choice.profitDelta;

  for (const b of state.boats) {
    b.satisfaction = Math.max(0, Math.min(100, b.satisfaction + choice.satisfactionDelta));
  }
  for (const f of state.factories) {
    f.satisfaction = Math.max(0, Math.min(100, f.satisfaction + choice.satisfactionDelta));
  }

  if (choice.special === 'marine_sanctuary') {
    state.policy.sanctuaryBonus += 3;
  } else if (choice.special === 'strengthen_coop') {
    state.policy.cooperativeStrength += 0.25;
    state.policy.cooperativeQuota = true;
  } else if (choice.special === 'tax_rebate') {
    state.policy.citizenDividendActive = true;
  }

  state.lastTurnSummary = `Banquet Decision: ${choice.label} (${choice.effectText}).`;
  state.activeBanquet = null;
  recomputeWarnings(state);
  return true;
}

export function getStewardGrade(state: SimState): { grade: string; label: string } {
  if (state.outcome !== 'victory') {
    return { grade: 'F', label: 'Commons Collapsed' };
  }
  const ecoAvg = (state.fishStock + state.airQuality) / 2;
  if (ecoAvg >= 70 && state.cumulativeProfit >= 5200) {
    return { grade: 'S', label: 'Master Commons Steward' };
  }
  if (ecoAvg >= 55 && state.cumulativeProfit >= 4200) {
    return { grade: 'A', label: 'Balanced Economist' };
  }
  if (ecoAvg >= 40) {
    return { grade: 'B', label: 'Coastal Mediator' };
  }
  return { grade: 'C', label: 'Fragile Equilibrium' };
}

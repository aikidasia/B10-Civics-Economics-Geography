import {
  AirlineCell,
  AirlineMetrics,
  AirlineState,
  CafeMetrics,
  CafeState,
  FarmMetrics,
  FarmState,
  WaterMetrics,
  WaterState,
} from './types';

// 1. WHEAT FARM — PERFECT COMPETITION
export const FARM_MARKET_PRICE = 8.0;
export const FARM_MAX_QTY = 80;

export function farmTC(q: number): number {
  return 100 + 2 * q + 0.06 * q * q;
}

export function farmMC(q: number): number {
  return 2 + 0.12 * q;
}

export function farmATC(q: number): number {
  return q <= 0 ? 100 : farmTC(q) / q;
}

export function calcFarmMetrics(state: FarmState): FarmMetrics {
  const { price, qty } = state;
  const zeroSales = price > FARM_MARKET_PRICE + 0.001;
  const salesQty = zeroSales ? 0 : qty;
  const mr = zeroSales ? 0 : price;
  const mc = farmMC(qty);
  const atc = farmATC(qty);
  const revenue = salesQty * price;
  const cost = farmTC(qty);
  const profit = revenue - cost;
  const optQty = 50; // 2 + 0.12*50 = 8
  const optProfit = optQty * FARM_MARKET_PRICE - farmTC(optQty); // 400 - 350 = 50
  const isOptimal = !zeroSales && Math.abs(price - FARM_MARKET_PRICE) < 0.05 && Math.abs(qty - optQty) <= 3;

  let insight = '';
  let trafficStatus = '';
  let tone: 'neutral' | 'optimal' | 'alert' = 'neutral';

  if (zeroSales) {
    tone = 'alert';
    insight = `Price ($${price.toFixed(2)}) exceeds the $${FARM_MARKET_PRICE.toFixed(2)} market price! In Perfect Competition, buyers immediately switch to identical rivals — your sales drop to ZERO.`;
    trafficStatus = `PRICE TOO HIGH ($${price.toFixed(2)} > $8.00) — Buyers swerving to rival stalls ($0 sales!)`;
  } else if (price < FARM_MARKET_PRICE - 0.05) {
    tone = 'neutral';
    insight = `You are underpricing below market equilibrium ($${FARM_MARKET_PRICE.toFixed(2)}). As a price-taker, you can sell every bushel at $8.00 without losing buyers.`;
    trafficStatus = `Selling ${salesQty} bu at discount $${price.toFixed(2)} — leaving profit on the table.`;
  } else if (isOptimal) {
    tone = 'optimal';
    insight = `Equilibrium locked! At P = $8.00 and Q = ${qty} bu, MR ($${mr.toFixed(2)}) ≈ MC ($${mc.toFixed(2)}), maximizing daily profit at $${profit.toFixed(0)}.`;
    trafficStatus = `OPTIMAL FLOW — ${salesQty} bushels sold at $8.00 equilibrium!`;
  } else if (mr > mc) {
    insight = `MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}): Each extra bushel adds more revenue than cost. Increase Output toward Q = ${optQty} bu.`;
    trafficStatus = `Steady buyers (${salesQty} bu/day) — room to expand output for higher profit.`;
  } else {
    insight = `MC ($${mc.toFixed(2)}) > MR ($${mr.toFixed(2)}): Overproducing! Extra bushels cost more than $8.00 to harvest. Reduce Output toward Q = ${optQty} bu.`;
    trafficStatus = `Overproducing (${salesQty} bu/day) — rising harvest costs eating into margin.`;
  }

  return {
    marketPrice: FARM_MARKET_PRICE,
    price,
    qty,
    salesQty,
    zeroSales,
    mr,
    mc,
    atc,
    revenue,
    cost,
    profit,
    optQty,
    optProfit,
    isOptimal,
    insight,
    trafficStatus,
    tone,
  };
}

// 2. NEIGHBORHOOD CAFE — MONOPOLISTIC COMPETITION
export function cafeIntercept(brandUpgrade: boolean, surgePricing: boolean): number {
  return 14 + (brandUpgrade ? 3 : 0) + (surgePricing ? 2 : 0);
}

export function cafeFC(brandUpgrade: boolean): number {
  return brandUpgrade ? 120 : 80;
}

export function cafeTC(q: number, brandUpgrade: boolean): number {
  return cafeFC(brandUpgrade) + 2 * q + 0.05 * q * q;
}

export function cafeMC(q: number): number {
  return 2 + 0.1 * q;
}

export function cafeATC(q: number, brandUpgrade: boolean): number {
  return q <= 0 ? cafeFC(brandUpgrade) : cafeTC(q, brandUpgrade) / q;
}

export function calcCafeMetrics(state: CafeState): CafeMetrics {
  const { price, brandUpgrade, surgePricing } = state;
  const a = cafeIntercept(brandUpgrade, surgePricing);
  // Demand: P = a - 0.10*Q  => Q = clamp((a - P)/0.10, 0, 100)
  const rawQty = Math.max(0, Math.round((a - price) / 0.1));
  const qty = Math.min(100, rawQty);

  // Split into loyal core patrons (stay even at higher prices) vs casual walk-ins (price-sensitive)
  const maxLoyal = brandUpgrade ? 34 : 20;
  const loyalRetention = Math.max(0, Math.min(1, (a - price) / (a - 5.5)));
  const loyalQty = Math.min(qty, Math.round(maxLoyal * Math.pow(loyalRetention, 0.55)));
  const casualQty = Math.max(0, qty - loyalQty);

  const mr = a - 0.2 * qty;
  const mc = cafeMC(qty);
  const atc = cafeATC(qty, brandUpgrade);
  const revenue = price * qty;
  const cost = cafeTC(qty, brandUpgrade);
  const profit = revenue - cost;

  // Optimal MR = MC => a - 0.20*Q = 2 + 0.10*Q => Q* = (a - 2) / 0.30
  const optQty = Math.round((a - 2) / 0.3);
  const optPrice = Number((a - 0.1 * optQty).toFixed(2));
  const optProfit = optPrice * optQty - cafeTC(optQty, brandUpgrade);

  const isOptimal = qty > 0 && Math.abs(price - optPrice) <= 0.6 && profit > 0;

  let insight = '';
  let trafficStatus = '';
  let tone: 'neutral' | 'optimal' | 'alert' = 'neutral';

  if (qty <= 2) {
    tone = 'alert';
    insight = `At $${price.toFixed(2)}/cup, even your loyal regulars stay away! Lower price to bring back differentiated demand.`;
    trafficStatus = `Empty patio — price too high for both casual and loyal patrons.`;
  } else if (isOptimal) {
    tone = 'optimal';
    insight = `Sweet spot! At $${price.toFixed(2)}/cup (${qty} cups), MR ($${mr.toFixed(2)}) ≈ MC ($${mc.toFixed(2)}). Loyal patrons anchor strong profit ($${profit.toFixed(0)}/day).`;
    trafficStatus = `OPTIMAL MIX — ${loyalQty} loyal regulars + ${casualQty} casual walk-ins.`;
  } else if (price > optPrice + 0.6) {
    insight = `Price ($${price.toFixed(2)}) is above optimal ($${optPrice.toFixed(2)}): casual foot traffic walked past, leaving MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}). Lower price to win volume.`;
    trafficStatus = `Casual traffic peeling away — ${loyalQty} loyal patrons keeping café afloat.`;
  } else {
    insight = `High volume (${qty} cups), but MR ($${mr.toFixed(2)}) < MC ($${mc.toFixed(2)}): you are discounting too aggressively. Raise price toward $${optPrice.toFixed(2)} using your brand power.`;
    trafficStatus = `Packed patio (${loyalQty} loyal, ${casualQty} casual) — raise price to boost margin!`;
  }

  return {
    price,
    qty,
    loyalQty,
    casualQty,
    mr,
    mc,
    atc,
    revenue,
    cost,
    profit,
    intercept: a,
    optQty,
    optPrice,
    optProfit,
    isOptimal,
    insight,
    trafficStatus,
    tone,
  };
}

// 3. AIRLINE DUOPOLY — OLIGOPOLY PAYOFF MATRIX
export const AIRLINE_CELLS: AirlineCell[] = [
  {
    player: 'high',
    rival: 'high',
    playerPayoff: 180,
    rivalPayoff: 180,
    label: 'Mutual High Fare',
    isNash: false,
  },
  {
    player: 'high',
    rival: 'low',
    playerPayoff: 60,
    rivalPayoff: 240,
    label: 'Rival Undercuts',
    isNash: false,
  },
  {
    player: 'low',
    rival: 'high',
    playerPayoff: 240,
    rivalPayoff: 60,
    label: 'You Undercut',
    isNash: false,
  },
  {
    player: 'low',
    rival: 'low',
    playerPayoff: 110,
    rivalPayoff: 110,
    label: 'Nash Equilibrium',
    isNash: true,
  },
];

export function calcAirlineMetrics(state: AirlineState): AirlineMetrics {
  const cell =
    AIRLINE_CELLS.find(
      (c) => c.player === state.playerStrategy && c.rival === state.rivalStrategy
    ) ?? AIRLINE_CELLS[3];

  const total = cell.playerPayoff + cell.rivalPayoff;
  const playerShare = cell.playerPayoff / total;
  const rivalShare = cell.rivalPayoff / total;

  let insight = '';
  let trafficStatus = '';
  let tone: 'neutral' | 'optimal' | 'alert' = 'neutral';

  if (cell.isNash) {
    tone = 'optimal';
    insight = `Nash Equilibrium reached (Discount $200, Discount $200): neither airline can unilaterally switch to High Fare without dropping from $110K to $60K. Dominant strategy drives a price war!`;
    trafficStatus = `NASH EQUILIBRIUM — Both airlines discount ($200): 50/50 split at $110K each.`;
  } else if (cell.player === 'high' && cell.rival === 'high') {
    tone = 'neutral';
    insight = `Cooperative High Fare yields $180K each — higher than Nash! Yet both firms have an incentive to defect to Discount for $240K, making this unstable.`;
    trafficStatus = `High-fare truce ($320) — high margins, but unstable against defection.`;
  } else if (cell.player === 'low' && cell.rival === 'high') {
    tone = 'neutral';
    insight = `Your Discount ($200) undercuts SkyVex ($320), surging profit to $240K! A rational rival will immediately retaliate by cutting fares too.`;
    trafficStatus = `You undercut SkyVex — passengers flooding AeroPulse gates!`;
  } else {
    tone = 'alert';
    insight = `SkyVex undercut your $320 fare with a $200 discount! Your passengers defected across the tarmac, cutting profit to $60K.`;
    trafficStatus = `UNDERCUT BY RIVAL — Passengers swarming SkyVex coral terminal!`;
  }

  return {
    playerStrategy: state.playerStrategy,
    rivalStrategy: state.rivalStrategy,
    playerPayoff: cell.playerPayoff,
    rivalPayoff: cell.rivalPayoff,
    playerShare,
    rivalShare,
    isNash: cell.isNash,
    cells: AIRLINE_CELLS,
    insight,
    trafficStatus,
    tone,
  };
}

// 4. SOLE-UTILITY WATER GRID — REGULATED MONOPOLY
export const WATER_CAP_PRICE = 8.0;
export const WATER_OPT_MONOPOLY_Q = 36;
export const WATER_OPT_SOCIAL_Q = 60;

export function waterDemandP(q: number): number {
  return Math.max(0, 20 - 0.2 * q);
}

export function waterMR(q: number): number {
  return 20 - 0.4 * q;
}

export function waterTC(q: number): number {
  return 180 + 2 * q + 0.05 * q * q;
}

export function waterMC(q: number): number {
  return 2 + 0.1 * q;
}

export function waterATC(q: number): number {
  return q <= 0 ? 180 : waterTC(q) / q;
}

export function calcWaterMetrics(state: WaterState): WaterMetrics {
  const { regulatorCap } = state;
  // When Regulator Cap (P <= $8.00) is active, price ceiling forces output to at least Q=60 if user sets below, or clamps price at $8
  const qty = regulatorCap ? Math.max(WATER_OPT_SOCIAL_Q, state.qty) : state.qty;
  const demandP = waterDemandP(qty);
  const price = regulatorCap ? Math.min(demandP, WATER_CAP_PRICE) : demandP;
  const mr = waterMR(qty);
  const mc = waterMC(qty);
  const atc = waterATC(qty);
  const revenue = price * qty;
  const cost = waterTC(qty);
  const profit = revenue - cost;

  // Consumer Surplus = area between Demand curve (intercept 20) and Price up to qty
  // Under linear demand P = 20 - 0.2*Q, CS = 0.5 * (20 - demandP) * qty + (demandP - price) * qty
  const consumerSurplus = Math.max(0, 0.5 * (20 - demandP) * qty + Math.max(0, demandP - price) * qty);

  // Deadweight Loss relative to socially optimal Q = 60 (where P = MC = 8)
  let deadweightLoss = 0;
  if (qty < WATER_OPT_SOCIAL_Q) {
    deadweightLoss = 0.5 * (waterDemandP(qty) - waterMC(qty)) * (WATER_OPT_SOCIAL_Q - qty);
  } else if (qty > WATER_OPT_SOCIAL_Q) {
    deadweightLoss = 0.5 * (waterMC(qty) - waterDemandP(qty)) * (qty - WATER_OPT_SOCIAL_Q);
  }
  deadweightLoss = Math.max(0, deadweightLoss);

  const coverageRatio = Math.max(0.15, Math.min(1, qty / WATER_OPT_SOCIAL_Q));
  const atMonopolyOpt = !regulatorCap && Math.abs(qty - WATER_OPT_MONOPOLY_Q) <= 3;
  const atRegulatedOpt = regulatorCap && Math.abs(qty - WATER_OPT_SOCIAL_Q) <= 3;
  const isOptimal = atMonopolyOpt || atRegulatedOpt;

  let insight = '';
  let trafficStatus = '';
  let tone: 'neutral' | 'optimal' | 'alert' = 'neutral';

  if (atRegulatedOpt) {
    tone = 'optimal';
    insight = `Socially Optimal Regulation (P = MC = $8.00, Q = ${qty} ML): Deadweight Loss drops to $0 and Consumer Surplus surges to $${consumerSurplus.toFixed(0)}!`;
    trafficStatus = `FULL MUNICIPAL FLOW — 100% of city blocks supplied, $0 Deadweight Loss!`;
  } else if (atMonopolyOpt) {
    tone = 'optimal';
    insight = `Unconstrained Monopoly Profit Max (MR = MC at Q = ${qty} ML, P = $${price.toFixed(2)}): Profit peaks at $${profit.toFixed(0)}, but creates $${deadweightLoss.toFixed(0)} Deadweight Loss. Try toggling Regulator Cap!`;
    trafficStatus = `Monopoly restriction (${Math.round(coverageRatio * 100)}% city flow) — outer blocks dry (DWL: $${deadweightLoss.toFixed(0)}).`;
  } else if (regulatorCap) {
    insight = `Regulator Price Ceiling ($8.00) active. Set output right at Q = ${WATER_OPT_SOCIAL_Q} ML where P = MC to eliminate Deadweight Loss without over-pumping.`;
    trafficStatus = `Regulated flow (${qty} ML) — adjust to 60 ML for exact P = MC balance.`;
  } else if (qty < WATER_OPT_MONOPOLY_Q) {
    insight = `MR ($${mr.toFixed(2)}) > MC ($${mc.toFixed(2)}): Expanding water output toward Q = ${WATER_OPT_MONOPOLY_Q} ML increases both monopoly profit and city coverage.`;
    trafficStatus = `Severe rationing (${Math.round(coverageRatio * 100)}% grid pressure) — high Deadweight Loss ($${deadweightLoss.toFixed(0)}).`;
  } else {
    insight = `Between Monopoly (Q = 36) and Socially Optimal (Q = 60): Consumer Surplus rises to $${consumerSurplus.toFixed(0)} while Deadweight Loss shrinks to $${deadweightLoss.toFixed(0)}.`;
    trafficStatus = `Expanding city pressure (${Math.round(coverageRatio * 100)}% coverage) — DWL falling.`;
  }

  return {
    qty,
    price,
    mr,
    mc,
    atc,
    revenue,
    cost,
    profit,
    consumerSurplus,
    deadweightLoss,
    regulatorCap,
    capPrice: WATER_CAP_PRICE,
    optMonopolyQty: WATER_OPT_MONOPOLY_Q,
    optSocialQty: WATER_OPT_SOCIAL_Q,
    coverageRatio,
    isOptimal,
    insight,
    trafficStatus,
    tone,
  };
}

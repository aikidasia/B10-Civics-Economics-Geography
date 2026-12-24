import { MarketMetrics, MarketRound, MarketType } from './types';

export const MARKET_CONFIG: Record<
  MarketType,
  {
    label: string;
    unit: string;
    minPrice: number;
    maxPrice: number;
    stepPrice: number;
    basePrice: number;
    slope: number; // units per dollar
  }
> = {
  coffee: {
    label: 'Coffee Market',
    unit: 'cups',
    minPrice: 1.0,
    maxPrice: 10.0,
    stepPrice: 0.25,
    basePrice: 5.0,
    slope: 10, // Qd = 100 - 10P + dShift, Qs = 10P + sShift
  },
  bicycle: {
    label: 'Bicycle Market',
    unit: 'bikes',
    minPrice: 50,
    maxPrice: 500,
    stepPrice: 5,
    basePrice: 250,
    slope: 0.2, // Qd = 100 - 0.2P + dShift, Qs = 0.2P + sShift
  },
};

export const CAMPAIGN_ROUNDS: MarketRound[] = [
  {
    id: 1,
    market: 'coffee',
    headline: 'Sudden Frost Hits Highland Coffee Farms!',
    tag: 'WEATHER SHOCK',
    curve: 'supply',
    direction: 'left',
    shiftAmount: -30,
    explanation: 'Frost destroys coffee crops, so roasters can supply fewer cups at every price — Supply shifts Left.',
  },
  {
    id: 2,
    market: 'bicycle',
    headline: 'Viral Bike-to-Work Craze Sweeps the City!',
    tag: 'VIRAL TREND',
    curve: 'demand',
    direction: 'right',
    shiftAmount: 30,
    explanation: 'More commuters want bicycles at every price — Demand shifts Right.',
  },
  {
    id: 3,
    market: 'bicycle',
    headline: 'New Factory Robotics Slash Bike Assembly Costs!',
    tag: 'TECH BOOST',
    curve: 'supply',
    direction: 'right',
    shiftAmount: 30,
    explanation: 'Lower production costs let factories build more bikes at every price — Supply shifts Right.',
  },
  {
    id: 4,
    market: 'coffee',
    headline: 'Health Study Praises Morning Espresso Focus!',
    tag: 'CONSUMER BOOM',
    curve: 'demand',
    direction: 'right',
    shiftAmount: 20,
    explanation: 'Positive health news boosts shopper appetite for coffee — Demand shifts Right.',
  },
  {
    id: 5,
    market: 'coffee',
    headline: 'Trade Tariff Disrupts Imported Coffee Beans!',
    tag: 'EXTREME SHOCK',
    curve: 'supply',
    direction: 'left',
    shiftAmount: -40,
    explanation: 'Import tariffs raise bean costs sharply, reducing what stalls can supply — Supply shifts Left.',
    extreme: true,
  },
  {
    id: 6,
    market: 'bicycle',
    headline: 'Regional Recession Cuts Household Spending!',
    tag: 'EXTREME RECESSION',
    curve: 'demand',
    direction: 'left',
    shiftAmount: -40,
    explanation: 'Lower incomes reduce how many bikes shoppers buy at every price — Demand shifts Left.',
    extreme: true,
  },
  {
    id: 7,
    market: 'coffee',
    headline: 'Bumper Harvest Floods Regional Roasteries!',
    tag: 'SUPPLY SURGE',
    curve: 'supply',
    direction: 'right',
    shiftAmount: 40,
    explanation: 'Abundant raw beans make coffee cheaper and faster to roast — Supply shifts Right.',
  },
  {
    id: 8,
    market: 'bicycle',
    headline: 'City Opens Free Express Subway Lines!',
    tag: 'SUBSTITUTE SHIFT',
    curve: 'demand',
    direction: 'left',
    shiftAmount: -30,
    explanation: 'Free subway rides act as a substitute for commuting by bike — Demand shifts Left.',
  },
];

const ENDLESS_POOL: Omit<MarketRound, 'id'>[] = [
  {
    market: 'coffee',
    headline: 'Artisan Oat-Milk Latte Goes Viral Downtown!',
    tag: 'VIRAL TREND',
    curve: 'demand',
    direction: 'right',
    shiftAmount: 30,
    explanation: 'Trendy drinks bring new coffee buyers into the bazaar — Demand shifts Right.',
  },
  {
    market: 'bicycle',
    headline: 'Aluminum Shortage Raises Bike Frame Costs!',
    tag: 'EXTREME SHOCK',
    curve: 'supply',
    direction: 'left',
    shiftAmount: -40,
    explanation: 'Higher metal costs reduce how many bikes workshops can produce — Supply shifts Left.',
    extreme: true,
  },
  {
    market: 'coffee',
    headline: 'Energy-Saving Roasters Cut Cafe Costs!',
    tag: 'TECH BOOST',
    curve: 'supply',
    direction: 'right',
    shiftAmount: 30,
    explanation: 'Cheaper roasting lets cafes supply more coffee at every price — Supply shifts Right.',
  },
  {
    market: 'bicycle',
    headline: 'New Protected Bike Lanes Open Across Town!',
    tag: 'CITY UPGRADE',
    curve: 'demand',
    direction: 'right',
    shiftAmount: 40,
    explanation: 'Safer cycling infrastructure attracts more riders — Demand shifts Right.',
  },
  {
    market: 'coffee',
    headline: 'Heatwave Sends Shoppers to Cold Smoothies!',
    tag: 'SUBSTITUTE SHIFT',
    curve: 'demand',
    direction: 'left',
    shiftAmount: -30,
    explanation: 'Shoppers switch from hot coffee to cold substitutes — Demand shifts Left.',
  },
  {
    market: 'bicycle',
    headline: 'Automated Paint Line Speeds Up Bike Output!',
    tag: 'SUPPLY SURGE',
    curve: 'supply',
    direction: 'right',
    shiftAmount: 40,
    explanation: 'Faster assembly expands bicycle supply at every price — Supply shifts Right.',
  },
];

export function getRoundByIndex(index: number): MarketRound {
  if (index < CAMPAIGN_ROUNDS.length) {
    return CAMPAIGN_ROUNDS[index];
  }
  const poolIdx = (index - CAMPAIGN_ROUNDS.length) % ENDLESS_POOL.length;
  return {
    id: index + 1,
    ...ENDLESS_POOL[poolIdx],
  };
}

export function formatPrice(market: MarketType, price: number): string {
  if (market === 'coffee') {
    return `$${price.toFixed(2)}`;
  }
  return `$${Math.round(price)}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeMarketMetrics(
  market: MarketType,
  price: number,
  demandShift: number,
  supplyShift: number,
  reserveActive: boolean
): MarketMetrics {
  const cfg = MARKET_CONFIG[market];
  const p = clamp(price, cfg.minPrice, cfg.maxPrice);
  const qd = clamp(100 - cfg.slope * p + demandShift, 0, 100);
  const qs = clamp(cfg.slope * p + supplyShift, 0, 100);

  // Equilibrium: 100 - slope*P* + dShift = slope*P* + sShift
  const rawEqPrice = (100 + demandShift - supplyShift) / (2 * cfg.slope);
  const eqPrice = clamp(
    Math.round(rawEqPrice / cfg.stepPrice) * cfg.stepPrice,
    cfg.minPrice,
    cfg.maxPrice
  );
  const eqQty = clamp(50 + (demandShift + supplyShift) / 2, 0, 100);

  const excess = qs - qd;
  // Base tolerance is 5 units (~$0.25 for coffee, ~$12.50 for bikes); Buffer Reserve widens to 15 units
  const tolerance = reserveActive ? 15 : 5;

  let status: 'surplus' | 'shortage' | 'equilibrium' = 'equilibrium';
  if (excess > tolerance) status = 'surplus';
  else if (excess < -tolerance) status = 'shortage';

  return {
    price: p,
    minPrice: cfg.minPrice,
    maxPrice: cfg.maxPrice,
    stepPrice: cfg.stepPrice,
    basePrice: cfg.basePrice,
    qd: Math.round(qd),
    qs: Math.round(qs),
    eqPrice,
    eqQty: Math.round(eqQty),
    excess: Math.round(excess),
    tolerance,
    status,
    transactedQty: Math.round(Math.min(qd, qs)),
  };
}

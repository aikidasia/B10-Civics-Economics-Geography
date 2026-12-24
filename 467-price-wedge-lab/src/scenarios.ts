import type { ScenarioConfig } from './types';

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'rent',
    shortName: 'Rent Cap',
    title: 'Urban Apartments',
    category: 'Inelastic Necessity',
    priceScale: 40, // P=50 => $2,000/mo
    priceDecimals: 0,
    priceUnit: '/mo',
    qtyUnit: 'k apts',
    defaultDemandSlope: 1.75,
    defaultSupplySlope: 1.85,
    defaultMode: 'ceiling',
    defaultCeilingNorm: 36, // $1,440 (binding ceiling below $2,000)
    defaultFloorNorm: 64,
    blurb: 'Steep curves mean housing supply cannot expand quickly—binding rent caps trigger sharp shortages.',
  },
  {
    id: 'insulin',
    shortName: 'Insulin',
    title: 'Life-Saving Insulin',
    category: 'Highly Inelastic Demand',
    priceScale: 2, // P=50 => $100/vial
    priceDecimals: 0,
    priceUnit: '/vial',
    qtyUnit: 'k vials',
    defaultDemandSlope: 2.25,
    defaultSupplySlope: 1.15,
    defaultMode: 'ceiling',
    defaultCeilingNorm: 34, // $68/vial
    defaultFloorNorm: 66,
    blurb: 'Nearly vertical demand means patients need medicine regardless of price; caps transfer huge surplus but risk supply shortfalls.',
  },
  {
    id: 'coffee',
    shortName: 'Coffee',
    title: 'Artisan Coffee',
    category: 'Elastic Luxury',
    priceScale: 0.12, // P=50 => $6.00/cup
    priceDecimals: 2,
    priceUnit: '/cup',
    qtyUnit: 'k cups',
    defaultDemandSlope: 0.45,
    defaultSupplySlope: 0.52,
    defaultMode: 'ceiling',
    defaultCeilingNorm: 40, // $4.80/cup
    defaultFloorNorm: 62,
    blurb: 'Flat elastic curves mean small price wedges cause massive quantity drops, huge shortages, and wide deadweight loss.',
  },
  {
    id: 'wheat',
    shortName: 'Wheat Floor',
    title: 'Agricultural Wheat',
    category: 'Price Support Floor',
    priceScale: 0.2, // P=50 => $10.00/bu
    priceDecimals: 2,
    priceUnit: '/bu',
    qtyUnit: 'k bu',
    defaultDemandSlope: 0.85,
    defaultSupplySlope: 0.65,
    defaultMode: 'floor',
    defaultCeilingNorm: 38,
    defaultFloorNorm: 66, // $13.20/bu (binding floor above $10)
    blurb: 'Price floors above equilibrium guarantee farmer revenue per unit, but leave unsold surplus grain and deadweight loss.',
  },
];

export function getScenario(id: string): ScenarioConfig {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function formatPrice(normP: number, scenario: ScenarioConfig): string {
  const val = Math.max(0, normP * scenario.priceScale);
  if (scenario.priceDecimals === 0) {
    return `$${Math.round(val).toLocaleString('en-US')}`;
  }
  return `$${val.toFixed(scenario.priceDecimals)}`;
}

export function formatMoneyArea(normArea: number, scenario: ScenarioConfig): string {
  // Normalized area is (P_norm * Q_norm). Real value is normArea * priceScale * 1,000 (since qty is in 'k')
  const dollars = Math.max(0, normArea * scenario.priceScale * 1000);
  if (dollars >= 1_000_000) {
    return `$${(dollars / 1_000_000).toFixed(2)}M`;
  }
  if (dollars >= 10_000) {
    return `$${Math.round(dollars / 1000).toLocaleString('en-US')}k`;
  }
  if (dollars >= 1000) {
    return `$${(dollars / 1000).toFixed(1)}k`;
  }
  return `$${Math.round(dollars)}`;
}

export function formatQty(normQ: number, scenario: ScenarioConfig): string {
  return `${Math.max(0, normQ).toFixed(1)}${scenario.qtyUnit}`;
}

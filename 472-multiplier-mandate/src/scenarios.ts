import type { EconomicScenario } from './types';

const CAMPAIGN_SCENARIOS: EconomicScenario[] = [
  {
    quarter: 1,
    title: 'Manufacturing Slump',
    headline: 'Factory orders dipped sharply; idle capacity leaves GDP below full employment.',
    mpc: 0.75,
    rawShock: -70,
    potentialGdp: 1000,
    tag: 'RECESSION',
  },
  {
    quarter: 2,
    title: 'Consumer Credit Boom',
    headline: 'Rapid retail spending is pushing prices upward above sustainable output.',
    mpc: 0.75,
    rawShock: 53,
    potentialGdp: 1020,
    tag: 'INFLATION',
  },
  {
    quarter: 3,
    title: 'Export Contraction',
    headline: 'Overseas trade partners slowed imports; cautious households save more.',
    mpc: 0.60,
    rawShock: -59,
    potentialGdp: 1040,
    tag: 'RECESSION',
  },
  {
    quarter: 4,
    title: 'Tech Investment Surge',
    headline: 'Venture capital inflows and high household spending threaten overheating.',
    mpc: 0.80,
    rawShock: 71,
    potentialGdp: 1060,
    tag: 'INFLATION',
  },
  {
    quarter: 5,
    title: 'Supply-Chain Shock',
    headline: 'Freight bottlenecks cut real output while consumers tighten budgets.',
    mpc: 0.50,
    rawShock: -47,
    potentialGdp: 1080,
    tag: 'STAGFLATION',
  },
  {
    quarter: 6,
    title: 'Housing Credit Freeze',
    headline: 'Mortgage lending stalled, triggering a deep aggregate demand shortfall.',
    mpc: 0.80,
    rawShock: -94,
    potentialGdp: 1100,
    tag: 'RECESSION',
  },
  {
    quarter: 7,
    title: 'Commodity Windfall',
    headline: 'Export revenues flooded domestic markets, fueling broad price pressure.',
    mpc: 0.60,
    rawShock: 59,
    potentialGdp: 1120,
    tag: 'INFLATION',
  },
  {
    quarter: 8,
    title: 'Mandate Stress Test',
    headline: 'Global bond jitters and sluggish business investment test your final budget.',
    mpc: 0.75,
    rawShock: -88,
    potentialGdp: 1140,
    tag: 'RECESSION',
  },
];

const ENDLESS_TEMPLATES: Array<{
  title: string;
  headline: string;
  mpc: number;
  rawShock: number;
  tag: 'RECESSION' | 'INFLATION' | 'STAGFLATION';
}> = [
  {
    title: 'Regional Banking Jitters',
    headline: 'Tighter commercial loans weigh on regional investment and payrolls.',
    mpc: 0.75,
    rawShock: -76,
    tag: 'RECESSION',
  },
  {
    title: 'Infrastructure Bottleneck',
    headline: 'Surging orders outstrip industrial capacity, bidding up core prices.',
    mpc: 0.80,
    rawShock: 65,
    tag: 'INFLATION',
  },
  {
    title: 'Energy Price Spike',
    headline: 'Import fuel costs sap consumer confidence and slow real production.',
    mpc: 0.50,
    rawShock: -53,
    tag: 'STAGFLATION',
  },
  {
    title: 'Tourism & Retail Wave',
    headline: 'Record travel spending stretches service-sector capacity and wages.',
    mpc: 0.60,
    rawShock: 64,
    tag: 'INFLATION',
  },
  {
    title: 'Global Trade Realignment',
    headline: 'Tariff shifts leave domestic manufacturers with unsold inventory.',
    mpc: 0.80,
    rawShock: -88,
    tag: 'RECESSION',
  },
  {
    title: 'Green Capital Boom',
    headline: 'Private grid upgrades overheat labor markets and construction supply.',
    mpc: 0.75,
    rawShock: 59,
    tag: 'INFLATION',
  },
];

export function getScenarioForQuarter(quarter: number): EconomicScenario {
  if (quarter >= 1 && quarter <= CAMPAIGN_SCENARIOS.length) {
    return { ...CAMPAIGN_SCENARIOS[quarter - 1] };
  }
  const idx = (quarter - 1) % ENDLESS_TEMPLATES.length;
  const tpl = ENDLESS_TEMPLATES[idx];
  const scale = 1 + Math.min(0.35, (quarter - 8) * 0.04);
  return {
    quarter,
    title: tpl.title,
    headline: tpl.headline,
    mpc: tpl.mpc,
    rawShock: Math.round(tpl.rawShock * scale),
    potentialGdp: 1000 + (quarter - 1) * 20,
    tag: tpl.tag,
  };
}

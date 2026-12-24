import type { NationConfig, NationId } from '../types';

export const NATION_ORDER: NationId[] = ['AUR', 'VRD', 'SOL'];

export const NATIONS: Record<NationId, NationConfig> = {
  AUR: {
    id: 'AUR',
    name: 'Aurelia',
    currencyName: 'Aurelian Crown',
    baseRate: 1.0,
    colorHex: '#f5b942',
    colorInt: 0xf5b942,
    volatility: 0.09,
    retaliationRate: 1.0,
    shipTexture: 'ship_aurelia',
    specialty: 'Electronics Hub',
  },
  VRD: {
    id: 'VRD',
    name: 'Veridia',
    currencyName: 'Veridian Mark',
    baseRate: 1.25,
    colorHex: '#2dd4a8',
    colorInt: 0x2dd4a8,
    volatility: 0.11,
    retaliationRate: 1.15,
    shipTexture: 'ship_veridia',
    specialty: 'Agri & Bio-Trade',
  },
  SOL: {
    id: 'SOL',
    name: 'Solaria',
    currencyName: 'Solarian Peso',
    baseRate: 0.85,
    colorHex: '#f4685d',
    colorInt: 0xf4685d,
    volatility: 0.16,
    retaliationRate: 1.4,
    shipTexture: 'ship_solaria',
    specialty: 'Volatile Growth Market',
  },
};

export interface ShiftConfig {
  shift: number;
  name: string;
  durationSec: number;
  targetVolume: number;
  maxCpi: number;
  minAccountBalance: number;
  minTreasury: number;
  invoiceIntervalSec: number;
  shockIntervalSec: number;
}

export function getShiftConfig(shift: number): ShiftConfig {
  const s = Math.max(1, shift);
  return {
    shift: s,
    name: s === 1 ? 'Morning Tide' : s === 2 ? 'Tariff Squall' : `Global Surge ${s}`,
    durationSec: 120,
    targetVolume: 9500 + (s - 1) * 3000,
    maxCpi: 135,
    minAccountBalance: -2400,
    minTreasury: -2000,
    invoiceIntervalSec: Math.max(3.4, 5.2 - (s - 1) * 0.45),
    shockIntervalSec: Math.max(13, 20 - (s - 1) * 2.2),
  };
}

export const TARIFF_STEPS = [0, 15, 30];

export interface EconTipContent {
  title: string;
  body: string;
  bullets: string[];
}

export const ECON_TIPS: Record<string, EconTipContent> = {
  forex: {
    title: 'Exchange Rates: Appreciation vs. Depreciation',
    body: 'Rates show how much Foreign Currency (FC) 1 Harbor Dollar (HBD) buys.',
    bullets: [
      'HBD APPRECIATION (Rate ↑): 1 HBD buys more FC → Imports cost less HBD (higher import margin), while domestic Exports become pricier for foreign buyers.',
      'HBD DEPRECIATION (Rate ↓): 1 HBD buys less FC → Domestic Exports are cheaper abroad (higher export payout), while Imports cost more HBD.',
      'Watch the live sparklines and route Exports when HBD is weak, Imports when HBD is strong!',
    ],
  },
  invoices: {
    title: 'Invoice Currency Conversion & Routing',
    body: 'Each shipment is invoiced in the partner nation’s currency and converts at the live market rate when routed.',
    bullets: [
      'EXPORT: Ships domestic Electronics/Agri abroad. Earns more HBD when HBD depreciates, but suffers if the partner imposes retaliatory tariffs.',
      'IMPORT: Brings foreign goods into port. Costs less HBD when HBD appreciates, and helps cool Domestic CPI when tariffs are low.',
      'Use PASS to decline unprofitable shipments during bad swings (small demurrage fee).',
    ],
  },
  cpi: {
    title: 'Domestic Consumer Price Index (CPI)',
    body: 'Tracks domestic consumer price pressure. Keep CPI below 135.0 to avoid an inflation crisis.',
    bullets: [
      'Raising protective import tariffs (15% or 30%) pushes CPI upward because consumers pay more for imported goods and components.',
      'Routing low-tariff imports cools CPI back toward 100.0.',
    ],
  },
  balance: {
    title: 'Current-Account Trade Balance',
    body: 'Measures Net Exports (Exports minus Imports) across all three partner nations.',
    bullets: [
      'Exports push the scale right (Surplus); Imports push it left (Deficit).',
      'Keep the Current Account above -2,400 HBD by balancing export and import flows.',
    ],
  },
  volume: {
    title: 'Shift Trade Volume & Tariffs',
    body: 'Hit the Shift Trade Volume target before time runs out while keeping CPI and Current Account healthy.',
    bullets: [
      'Raising tariffs invites Retaliatory Export Tariffs from that partner nation.',
      'When a partner retaliates (>0%), click MATCH to launch a reciprocal restriction and force a Concession (resetting their tariff to 0%!).',
    ],
  },
};

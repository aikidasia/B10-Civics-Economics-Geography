import { CrisisBill, PartyDef, PartyId } from './types';

export const PARTIES: PartyDef[] = [
  {
    id: 'LU',
    name: 'Labor Union',
    shortName: 'Labor',
    ideology: -2,
    color: '#ef4444',
    tagline: 'Public stimulus & wage floors',
  },
  {
    id: 'GH',
    name: 'Green Horizon',
    shortName: 'Green',
    ideology: -1,
    color: '#10b981',
    tagline: 'Clean grid & targeted relief',
  },
  {
    id: 'CR',
    name: 'Civic Renewal',
    shortName: 'Civic',
    ideology: 0,
    color: '#3b82f6',
    tagline: 'Centrist institutional balance',
  },
  {
    id: 'FM',
    name: 'Free Market',
    shortName: 'Market',
    ideology: 1,
    color: '#f59e0b',
    tagline: 'Tax cuts & credit liquidity',
  },
  {
    id: 'NF',
    name: 'National Front',
    shortName: 'Nation',
    ideology: 2,
    color: '#a855f7',
    tagline: 'Domestic tariffs & protection',
  },
];

export const PARTY_ORDER: PartyId[] = ['LU', 'GH', 'CR', 'FM', 'NF'];

export function getParty(id: PartyId): PartyDef {
  return PARTIES.find((p) => p.id === id)!;
}

export const INITIAL_SEATS: Record<PartyId, number> = {
  LU: 22,
  GH: 16,
  CR: 26,
  FM: 21,
  NF: 15,
};

export const INITIAL_COALITION: Record<PartyId, boolean> = {
  LU: false,
  GH: true,
  CR: true,
  FM: false,
  NF: false,
}; // Starts at 42 seats so player actively assembles a 51+ majority on Q1!

export const CRISIS_BILLS: CrisisBill[] = [
  {
    quarter: 1,
    title: 'Emergency Grid Stabilization Act',
    summary: 'Public energy subsidies & utility rate caps to halt industrial blackouts.',
    ideology: -1,
    econBoost: 14,
    deadlockPenalty: 7,
    supportByParty: { LU: 0.95, GH: 1.0, CR: 0.72, FM: 0.25, NF: 0.35 },
    presSupports: false, // Free Market President threatens veto unless amended!
  },
  {
    quarter: 2,
    title: 'Sovereign Bank Liquidity Package',
    summary: 'Emergency central-bank credit lines & temporary deregulation for regional lenders.',
    ideology: 1,
    econBoost: 15,
    deadlockPenalty: 8,
    supportByParty: { LU: 0.15, GH: 0.3, CR: 0.78, FM: 1.0, NF: 0.55 },
    presSupports: true,
    shock: {
      id: 'energy-spike',
      title: 'SHOCK: Energy Price Spike',
      detail: 'Wholesale power jumps 40% (-5% Econ, -8 Parl Confidence).',
      econPenalty: 5,
      confPenalty: 8,
      polarizationDelta: 6,
    },
  },
  {
    quarter: 3,
    title: 'Inflation Shield & Wage Accord',
    summary: 'Targeted household rebates paired with temporary corporate windfall levies.',
    ideology: -1,
    econBoost: 14,
    deadlockPenalty: 7,
    supportByParty: { LU: 1.0, GH: 0.9, CR: 0.68, FM: 0.15, NF: 0.45 },
    presSupports: false,
  },
  {
    quarter: 4,
    title: 'Supply Corridor Modernization Bill',
    summary: 'Port automation, customs fast-tracking, and bipartisan freight infrastructure bonds.',
    ideology: 0,
    econBoost: 15,
    deadlockPenalty: 8,
    supportByParty: { LU: 0.55, GH: 0.72, CR: 0.96, FM: 0.85, NF: 0.4 },
    presSupports: true,
    shock: {
      id: 'banking-crunch',
      title: 'SHOCK: Regional Banking Crunch',
      detail: 'Credit tightens sharply (-6% Econ, -10 Parl Confidence).',
      econPenalty: 6,
      confPenalty: 10,
      polarizationDelta: 8,
    },
  },
  {
    quarter: 5,
    title: 'Domestic Manufacturing & Tariff Relief',
    summary: 'Strategic reshoring tax credits paired with targeted import duties on key inputs.',
    ideology: 1,
    econBoost: 14,
    deadlockPenalty: 7,
    supportByParty: { LU: 0.48, GH: 0.25, CR: 0.55, FM: 0.88, NF: 0.96 },
    presSupports: true,
    shock: {
      id: 'midterm-shift',
      title: 'MIDTERM SHIFT (Presidential Chamber)',
      detail: 'Opposition gains seats in Presidential Legislature; President remains fixed in office.',
      econPenalty: 0,
      confPenalty: 0,
      polarizationDelta: 10,
    },
  },
  {
    quarter: 6,
    title: 'Consumer Credit & Housing Backstop',
    summary: 'Federal mortgage forbearance and strict caps on emergency consumer interest rates.',
    ideology: -1,
    econBoost: 15,
    deadlockPenalty: 8,
    supportByParty: { LU: 0.95, GH: 0.88, CR: 0.74, FM: 0.2, NF: 0.58 },
    presSupports: false,
    shock: {
      id: 'supply-freeze',
      title: 'SHOCK: Supply Chain Freeze',
      detail: 'Shipping bottleneck stalls exports (-5% Econ, -9 Parl Confidence).',
      econPenalty: 5,
      confPenalty: 9,
      polarizationDelta: 6,
    },
  },
  {
    quarter: 7,
    title: 'Sovereign Debt & Fiscal Compact',
    summary: 'Spending stabilizers and tax base modernization to calm bond markets.',
    ideology: 0,
    econBoost: 14,
    deadlockPenalty: 7,
    supportByParty: { LU: 0.35, GH: 0.62, CR: 0.94, FM: 0.86, NF: 0.28 },
    presSupports: true,
    shock: {
      id: 'polarized-rally',
      title: 'SHOCK: Polarized Street Rallies',
      detail: 'Voter polarization surges (-4% Econ, -12 Parl Confidence).',
      econPenalty: 4,
      confPenalty: 12,
      polarizationDelta: 12,
    },
  },
  {
    quarter: 8,
    title: 'National Recovery & Stability Charter',
    summary: 'Comprehensive recovery package locking in multi-year investment and fiscal guardrails.',
    ideology: 0,
    econBoost: 16,
    deadlockPenalty: 8,
    supportByParty: { LU: 0.72, GH: 0.82, CR: 0.95, FM: 0.55, NF: 0.38 },
    presSupports: false,
  },
];

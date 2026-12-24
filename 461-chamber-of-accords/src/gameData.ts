import { AccordId, AccordState, ComplianceTier, PermanentMember, RegionalBloc } from './types';

export const MAX_TURNS = 14;
export const BASE_DC_PER_TURN = 4;
export const GA_CONSENSUS_TARGET = 65;
export const P5_VETO_THRESHOLD = 45;
export const MAX_AIRLIFTS_PER_TURN = 2;

export interface TierConfig {
  id: ComplianceTier;
  name: string;
  p5Delta: number;
  gaBonus: number;
  trustBonus: number;
  optOutRisk: boolean;
  summary: string;
}

export const TIER_CONFIGS: Record<ComplianceTier, TierConfig> = {
  voluntary: {
    id: 'voluntary',
    name: 'Voluntary Pledge',
    p5Delta: 10,
    gaBonus: 6,
    trustBonus: 3,
    optOutRisk: false,
    summary: '+10 P5 | +6 GA | Low Opt-Out',
  },
  subsidized: {
    id: 'subsidized',
    name: 'Subsidized Audit',
    p5Delta: 4,
    gaBonus: 14,
    trustBonus: 7,
    optOutRisk: false,
    summary: '+4 P5 | +14 GA | Balanced',
  },
  binding: {
    id: 'binding',
    name: 'Binding Sanctions',
    p5Delta: -12,
    gaBonus: 22,
    trustBonus: 12,
    optOutRisk: true,
    summary: '-12 P5 | +22 GA | Opt-Out Risk',
  },
};

export function createInitialAccords(): Record<AccordId, AccordState> {
  return {
    health: {
      id: 'health',
      name: 'Public Health Accord',
      shortName: 'Health',
      tier: 'subsidized',
      sovereignSafeguard: true,
      ratified: false,
      vetoCount: 0,
      clauseDraftedThisTurn: false,
    },
    maritime: {
      id: 'maritime',
      name: 'Maritime Law Accord',
      shortName: 'Maritime',
      tier: 'voluntary',
      sovereignSafeguard: true,
      ratified: false,
      vetoCount: 0,
      clauseDraftedThisTurn: false,
    },
    climate: {
      id: 'climate',
      name: 'Climate Accord',
      shortName: 'Climate',
      tier: 'binding',
      sovereignSafeguard: false,
      ratified: false,
      vetoCount: 0,
      clauseDraftedThisTurn: false,
    },
  };
}

export function createInitialP5(): PermanentMember[] {
  return [
    {
      id: 'p5_atlantic',
      name: 'Atlantic Union',
      shortCode: 'ATL',
      seatIndex: 0,
      approval: 58,
      sovereigntySensitivity: 'medium',
      optedOut: false,
      alliedBlocId: 'bloc_americas',
      favoredAccord: 'health',
    },
    {
      id: 'p5_europe',
      name: 'Continental Europe',
      shortCode: 'EUR',
      seatIndex: 1,
      approval: 64,
      sovereigntySensitivity: 'low',
      optedOut: false,
      alliedBlocId: 'bloc_alpine',
      favoredAccord: 'climate',
    },
    {
      id: 'p5_eurasia',
      name: 'Eurasian Federation',
      shortCode: 'EAF',
      seatIndex: 2,
      approval: 40, // Starts in Veto Risk!
      sovereigntySensitivity: 'high',
      optedOut: false,
      alliedBlocId: 'bloc_south',
      favoredAccord: 'maritime',
    },
    {
      id: 'p5_pacific',
      name: 'Pacific Republic',
      shortCode: 'PAC',
      seatIndex: 3,
      approval: 43, // Starts in Veto Risk!
      sovereigntySensitivity: 'high',
      optedOut: false,
      alliedBlocId: 'bloc_maritime',
      favoredAccord: 'maritime',
    },
    {
      id: 'p5_commonwealth',
      name: 'Commonwealth Seat',
      shortCode: 'CWL',
      seatIndex: 4,
      approval: 60,
      sovereigntySensitivity: 'medium',
      optedOut: false,
      alliedBlocId: 'bloc_south',
      favoredAccord: 'health',
    },
  ];
}

export function createInitialBlocs(): RegionalBloc[] {
  return [
    {
      id: 'bloc_americas',
      name: 'Americas & Pacific',
      shortName: 'Americas',
      support: 54,
      optedOut: false,
      crisisSeverity: 0,
      seatSide: 'left',
      seatSlot: 0,
      mapOffsetX: -0.45,
      mapOffsetY: 0.08,
    },
    {
      id: 'bloc_alpine',
      name: 'Alpine & Nordic',
      shortName: 'Alpine',
      support: 62,
      optedOut: false,
      crisisSeverity: 0,
      seatSide: 'left',
      seatSlot: 1,
      mapOffsetX: 0.03,
      mapOffsetY: -0.34,
    },
    {
      id: 'bloc_south',
      name: 'Global South',
      shortName: 'G. South',
      support: 48,
      optedOut: false,
      crisisSeverity: 1,
      seatSide: 'right',
      seatSlot: 0,
      mapOffsetX: 0.09,
      mapOffsetY: 0.22,
    },
    {
      id: 'bloc_maritime',
      name: 'Maritime Coalition',
      shortName: 'Maritime',
      support: 52,
      optedOut: false,
      crisisSeverity: 0,
      seatSide: 'right',
      seatSlot: 1,
      mapOffsetX: 0.50,
      mapOffsetY: 0.14,
    },
  ];
}

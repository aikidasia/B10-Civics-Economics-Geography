import type {
  FreightTruckSpec,
  HearingQuestion,
  StrutData,
  TrussMember,
  TrussNode,
} from './types';

export const TRUSS_NODES: TrussNode[] = [
  // Bottom chord (road deck level, ny = 0)
  { id: 'B0', nx: 0.0, ny: 0, isSupport: true },
  { id: 'B1', nx: 0.2, ny: 0 },
  { id: 'B2', nx: 0.4, ny: 0 },
  { id: 'B3', nx: 0.6, ny: 0 },
  { id: 'B4', nx: 0.8, ny: 0 },
  { id: 'B5', nx: 1.0, ny: 0, isSupport: true },
  // Top chord (ny = -1)
  { id: 'T1', nx: 0.2, ny: -1 },
  { id: 'T2', nx: 0.4, ny: -1 },
  { id: 'T3', nx: 0.6, ny: -1 },
  { id: 'T4', nx: 0.8, ny: -1 },
];

export const TRUSS_MEMBERS: TrussMember[] = [
  // Bottom chord
  { id: 'BC0', from: 'B0', to: 'B1', kind: 'bottom-chord' },
  { id: 'BC1', from: 'B1', to: 'B2', kind: 'bottom-chord' },
  { id: 'BC2', from: 'B2', to: 'B3', kind: 'bottom-chord' },
  { id: 'BC3', from: 'B3', to: 'B4', kind: 'bottom-chord' },
  { id: 'BC4', from: 'B4', to: 'B5', kind: 'bottom-chord' },
  // Top chord
  { id: 'TC1', from: 'T1', to: 'T2', kind: 'top-chord' },
  { id: 'TC2', from: 'T2', to: 'T3', kind: 'top-chord' },
  { id: 'TC3', from: 'T3', to: 'T4', kind: 'top-chord' },
  // Verticals
  { id: 'V1', from: 'B1', to: 'T1', kind: 'vertical' },
  { id: 'V2', from: 'B2', to: 'T2', kind: 'vertical' },
  { id: 'V3', from: 'B3', to: 'T3', kind: 'vertical' },
  { id: 'V4', from: 'B4', to: 'T4', kind: 'vertical' },
  // End portals & diagonals (4 investigated critical diagonals + 2 center bracing)
  { id: 'D1', from: 'B0', to: 'T1', kind: 'diagonal', strutId: 'S1' },
  { id: 'D2', from: 'T1', to: 'B2', kind: 'diagonal', strutId: 'S2' },
  { id: 'D3', from: 'B2', to: 'T3', kind: 'diagonal' },
  { id: 'D4', from: 'T2', to: 'B3', kind: 'diagonal' },
  { id: 'D5', from: 'B3', to: 'T4', kind: 'diagonal', strutId: 'S3' },
  { id: 'D6', from: 'T4', to: 'B5', kind: 'diagonal', strutId: 'S4' },
];

export function createInitialStruts(): StrutData[] {
  return [
    {
      id: 'S1',
      code: 'S1',
      name: 'West Portal Strut',
      jointLabel: 'Joint B0–T1',
      fromNode: 'B0',
      toNode: 'T1',
      angleDeg: 30,
      loadKN: 160,
      targetFx: Math.round(160 * Math.cos((30 * Math.PI) / 180)), // 139 kN
      targetFy: Math.round(160 * Math.sin((30 * Math.PI) / 180)), // 80 kN
      axialType: 'compression',
      nominalYieldKN: 260,
      actualYieldKN: 155,
      peakFreightLoadKN: 185,
      trueSafetyFactor: 0.84,
      isCritical: true,
      yearsDeferred: 14,
      corrosionNote: 'Severe de-icing salt corrosion at west abutment gusset; 40% section loss.',
      lastInspectionYear: 2012,
      vectorSolved: false,
      playerFx: 80,
      playerFy: 80,
      scanned: false,
      verified: false,
      playerFlaggedCritical: null,
      retrofitted: false,
    },
    {
      id: 'S2',
      code: 'S2',
      name: 'West Interior Diagonal',
      jointLabel: 'Joint T1–B2',
      fromNode: 'T1',
      toNode: 'B2',
      angleDeg: 60,
      loadKN: 120,
      targetFx: Math.round(120 * Math.cos((60 * Math.PI) / 180)), // 60 kN
      targetFy: Math.round(120 * Math.sin((60 * Math.PI) / 180)), // 104 kN
      axialType: 'tension',
      nominalYieldKN: 260,
      actualYieldKN: 240,
      peakFreightLoadKN: 132,
      trueSafetyFactor: 1.82,
      isCritical: false,
      yearsDeferred: 4,
      corrosionNote: 'Repainted in 2022 emergency patch; rivets intact with minimal surface scale.',
      lastInspectionYear: 2022,
      vectorSolved: false,
      playerFx: 60,
      playerFy: 60,
      scanned: false,
      verified: false,
      playerFlaggedCritical: null,
      retrofitted: false,
    },
    {
      id: 'S3',
      code: 'S3',
      name: 'East Interior Diagonal',
      jointLabel: 'Joint B3–T4',
      fromNode: 'B3',
      toNode: 'T4',
      angleDeg: 45,
      loadKN: 180,
      targetFx: Math.round(180 * Math.cos((45 * Math.PI) / 180)), // 127 kN
      targetFy: Math.round(180 * Math.sin((45 * Math.PI) / 180)), // 127 kN
      axialType: 'tension',
      nominalYieldKN: 310,
      actualYieldKN: 290,
      peakFreightLoadKN: 180,
      trueSafetyFactor: 1.61,
      isCritical: false,
      yearsDeferred: 6,
      corrosionNote: 'Minor coating peel along lower chord weld; structural thickness within spec.',
      lastInspectionYear: 2020,
      vectorSolved: false,
      playerFx: 90,
      playerFy: 90,
      scanned: false,
      verified: false,
      playerFlaggedCritical: null,
      retrofitted: false,
    },
    {
      id: 'S4',
      code: 'S4',
      name: 'East Pier Strut',
      jointLabel: 'Joint T4–B5',
      fromNode: 'T4',
      toNode: 'B5',
      angleDeg: 37,
      loadKN: 200,
      targetFx: Math.round(200 * Math.cos((37 * Math.PI) / 180)), // 160 kN
      targetFy: Math.round(200 * Math.sin((37 * Math.PI) / 180)), // 120 kN
      axialType: 'compression',
      nominalYieldKN: 300,
      actualYieldKN: 190,
      peakFreightLoadKN: 215,
      trueSafetyFactor: 0.88,
      isCritical: true,
      yearsDeferred: 11,
      corrosionNote: 'Active 14 mm fatigue crack propagating across east pier gusset plate.',
      lastInspectionYear: 2015,
      vectorSolved: false,
      playerFx: 100,
      playerFy: 100,
      scanned: false,
      verified: false,
      playerFlaggedCritical: null,
      retrofitted: false,
    },
  ];
}

export const FREIGHT_TRUCKS: FreightTruckSpec[] = [
  {
    id: 'timber32',
    name: '32-Ton Timber Hauler',
    tonnage: 32,
    loadMultiplier: 0.72,
    cost: 0,
    description: 'Baseline regional freight load (no traffic closure fee).',
  },
  {
    id: 'steel48',
    name: '48-Ton Steel Coil Semi',
    tonnage: 48,
    loadMultiplier: 1.0,
    cost: 5000,
    description: 'Design-limit heavy freight test — exposes overstressed compression struts.',
  },
  {
    id: 'crane64',
    name: '64-Ton Crane Convoy',
    tonnage: 64,
    loadMultiplier: 1.24,
    cost: 8000,
    description: 'Extreme overload stress test — highlights peak deflection and critical gussets.',
  },
];

export const HEARING_QUESTIONS: HearingQuestion[] = [
  {
    id: 'q1',
    speaker: 'Chairwoman Vance',
    role: 'Civic Safety Board Chair',
    prompt:
      'Engineer, your trigonometry dossier shows uneven loading across the span. Which structural members are failing under heavy freight compression, and why?',
    evidenceHint: 'Check your Audit Ledger: both end-portal struts (S1 & S4) carry heavy compression with Safety Factors below 1.0.',
    choices: [
      {
        id: 'q1_a',
        label: 'S1 & S4 — End-Portal Compression Buckling',
        detail: 'Both end diagonals carry high horizontal/vertical compression with SF 0.84 and 0.88 due to corroded gussets.',
        isCorrect: true,
        feedback: 'Accurate. Your force vectors and ultrasonic logs confirm S1 and S4 are below yield capacity.',
      },
      {
        id: 'q1_b',
        label: 'S2 & S3 — Interior Tension Snap',
        detail: 'The interior tension diagonals are overstressed above 250 kN under normal traffic.',
        isCorrect: false,
        feedback: 'The ledger contradicts that — S2 (SF 1.82) and S3 (SF 1.61) remain safely above the 1.50 threshold.',
      },
      {
        id: 'q1_c',
        label: 'Deck Asphalt Wear Only',
        detail: 'Truss steel members are intact; only roadway resurfacing is needed.',
        isCorrect: false,
        feedback: 'Unacceptable — ignoring sub-1.0 safety factors on primary compression struts risks catastrophic collapse.',
      },
    ],
  },
  {
    id: 'q2',
    speaker: 'Chairwoman Vance',
    role: 'Civic Safety Board Chair',
    prompt:
      'The Comptroller already slashed your inspection budget mid-audit. Why should Council authorize $3.8M now instead of deferring repairs another five years?',
    evidenceHint: 'Compare Safety Factor < 1.0 collapse risk against 11–14 years of deferred maintenance.',
    choices: [
      {
        id: 'q2_a',
        label: 'Cosmetic Preservation for Riverfront Tourism',
        detail: 'Repainting the bridge will improve civic appearance before next summer.',
        isCorrect: false,
        feedback: 'Council will not release emergency infrastructure bonds for cosmetic work.',
      },
      {
        id: 'q2_b',
        label: 'SF < 1.0 Imminent Collapse & Lifecycle Liability',
        detail: '11–14 yrs of deferred upkeep dropped S1 & S4 below SF 1.0; failure costs $65M+ and endangers lives.',
        isCorrect: true,
        feedback: 'Compelling fiscal and engineering testimony. The Board records the liability disparity in the minutes.',
      },
      {
        id: 'q2_c',
        label: 'Ban All Vehicles Permanently Without Repair',
        detail: 'Close the river crossing indefinitely and leave the cracked span standing.',
        isCorrect: false,
        feedback: 'Closing the sole freight corridor without retrofit paralyzes regional supply lines and fails our mandate.',
      },
    ],
  },
  {
    id: 'q3',
    speaker: 'Chairwoman Vance',
    role: 'Civic Safety Board Chair',
    prompt:
      'We have a $4.2M civic bond ceiling. Select the retrofit specification to certify the Millbrook River Truss for 50-year freight service.',
    evidenceHint: 'Target SF >= 2.2 on all struts while staying within the $4.2M bond cap and preventing future deferral.',
    choices: [
      {
        id: 'q3_a',
        label: 'Patch Welds & Paint ($1.1M — SF 1.15)',
        detail: 'Surface weld over the S4 crack and spot-paint S1 without replacing corroded steel.',
        isCorrect: false,
        feedback: 'Rejected by code — SF 1.15 fails the 1.50 civic bridge safety standard.',
      },
      {
        id: 'q3_b',
        label: 'Grade-50 Steel Retrofit + Gusset Plates + Annual Audit ($3.8M — SF 2.45)',
        detail: 'Replace S1 & S4 with Grade-50 weathering steel, reinforce gussets, and mandate ring-fenced annual inspections.',
        isCorrect: true,
        feedback: 'Motion carried! Emergency Retrofit Bond of $3.8M approved unanimously. Commencing steel retrofit.',
      },
      {
        id: 'q3_c',
        label: 'Full Suspension Bridge Rebuild ($18.5M — Over Cap)',
        detail: 'Demolish piers and construct a cable-stayed span.',
        isCorrect: false,
        feedback: 'Exceeds the $4.2M municipal bond ceiling by over fourfold — Council cannot legally authorize it.',
      },
    ],
  },
];

export const TRIG_REFERENCE: Array<{ deg: number; cos: string; sin: string }> = [
  { deg: 30, cos: '0.866', sin: '0.500' },
  { deg: 37, cos: '0.799', sin: '0.602' },
  { deg: 45, cos: '0.707', sin: '0.707' },
  { deg: 60, cos: '0.500', sin: '0.866' },
];

export const INITIAL_AUDIT_POINTS = 100;
export const INITIAL_BUDGET = 90000;
export const ULTRASONIC_SCAN_COST = 25000;
export const VECTOR_TOLERANCE_KN = 4;

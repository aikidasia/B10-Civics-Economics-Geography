import { CrisisEvent } from '../types';

export const VARIANT_EMERGENCE_EVENT: CrisisEvent = {
  id: 'variant_b4',
  title: 'VARIANT B.4 "AETHER" DETECTED',
  category: 'variant',
  severity: 'critical',
  headline: 'Genomic sequencing confirms a high-transmission respiratory sub-variant.',
  description:
    'Base transmission (R0) surges from 2.55 to 3.75 across all districts. Supply chains and public compliance will face heightened stress over the coming weeks.',
  districtId: 'midtown',
  options: [
    {
      label: 'Emergency Lab Surge',
      tradeoff: '-8 Supply | +4 Trust | Rt ×0.92 for 12d',
      supplyDelta: -8,
      trustDelta: 4,
      addModifier: {
        label: 'Variant Surge Labs',
        category: 'mitigation',
        daysRemaining: 12,
        rtMult: 0.92,
      },
    },
    {
      label: 'Transparent Public Briefing',
      tradeoff: '+9 Trust | +2 Supply | Steady baseline',
      trustDelta: 9,
      supplyDelta: 2,
    },
  ],
};

export interface CrisisEventTemplate {
  id: string;
  minDay: number;
  requiresVariant?: boolean;
  condition?: (ctx: {
    gatheringLevel: number;
    testingLevel: number;
    vaxLevel: number;
    trust: number;
    supply: number;
    hospRatio: number;
  }) => boolean;
  event: CrisisEvent;
}

export const CRISIS_POOL: CrisisEventTemplate[] = [
  {
    id: 'panic_buying',
    minDay: 33,
    requiresVariant: true,
    event: {
      id: 'panic_buying',
      title: 'PANIC BUYING & EMPTY SHELVES',
      category: 'supply',
      severity: 'warning',
      headline: 'Retail shelves cleared in Eastside Commons after variant news.',
      description:
        'Erratic household stockpiling is disrupting grocery and pharmacy logistics, eroding public calm and citywide supply.',
      districtId: 'eastside',
      options: [
        {
          label: 'Open Emergency Supply Corridor',
          tradeoff: '-9 Supply | +6 Trust | Clears panic quickly',
          supplyDelta: -9,
          trustDelta: 6,
          addModifier: {
            label: 'Supply Corridor Active',
            category: 'mitigation',
            daysRemaining: 8,
            supplyPerDay: 0.6,
            districtId: 'eastside',
            districtTag: 'SUPPLY CORRIDOR',
          },
        },
        {
          label: 'Enforce Purchase Limits',
          tradeoff: '+4 Supply | -7 Trust | Mild unrest (8d)',
          supplyDelta: 4,
          trustDelta: -7,
          addModifier: {
            label: 'Empty Shelves / Rationing',
            category: 'supply',
            daysRemaining: 8,
            trustPerDay: -0.35,
            districtId: 'eastside',
            districtTag: 'EMPTY SHELVES',
          },
        },
      ],
    },
  },
  {
    id: 'testing_shortage',
    minDay: 37,
    requiresVariant: true,
    event: {
      id: 'testing_shortage',
      title: 'TESTING KIT SHORTAGE',
      category: 'supply',
      severity: 'critical',
      headline: 'Reagent backlog hits municipal testing hubs.',
      description:
        'Rapid antigen and PCR testing kits are running critically low. Without intervention, Testing & Tracing efficiency drops by 45% for 10 days.',
      districtId: 'civic',
      options: [
        {
          label: 'Priority Lab Reallocation',
          tradeoff: '-11 Supply | Keeps full Testing efficiency',
          supplyDelta: -11,
          trustDelta: 3,
        },
        {
          label: 'Symptom & Wastewater Triage',
          tradeoff: 'Free | Testing ×0.65 efficiency for 10d',
          addModifier: {
            label: 'Testing Kit Shortage',
            category: 'supply',
            daysRemaining: 10,
            testingMult: 0.65,
            districtId: 'civic',
            districtTag: 'KIT SHORTAGE',
          },
        },
      ],
    },
  },
  {
    id: 'vaccine_delay',
    minDay: 42,
    requiresVariant: true,
    event: {
      id: 'vaccine_delay',
      title: 'VACCINE DELIVERY DELAY',
      category: 'supply',
      severity: 'warning',
      headline: 'Cold-chain shipment stalled at Harbor Ward.',
      description:
        'Port congestion has delayed the next cold-chain vaccine batch. Immunization speed will stall unless expedited or re-scheduled.',
      districtId: 'harbor',
      options: [
        {
          label: 'Charter Air-Freight Resupply',
          tradeoff: '-10 Supply | +3 Trust | Full Vax speed',
          supplyDelta: -10,
          trustDelta: 3,
        },
        {
          label: 'Extend Dose Intervals',
          tradeoff: '-4 Trust | Vax speed ×0.60 for 10d',
          trustDelta: -4,
          addModifier: {
            label: 'Vaccine Delivery Delay',
            category: 'supply',
            daysRemaining: 10,
            vaxMult: 0.60,
            districtId: 'harbor',
            districtTag: 'VAX DELAY',
          },
        },
      ],
    },
  },
  {
    id: 'ppe_rationing',
    minDay: 48,
    requiresVariant: true,
    event: {
      id: 'ppe_rationing',
      title: 'PROTECTIVE GEAR RATIONING',
      category: 'supply',
      severity: 'critical',
      headline: 'Hospital respirators and gowns below 7-day reserve.',
      description:
        'Protective gear rationing increases hospital staff fatigue and raises effective ICU burden unless industrial stockpiles are redirected.',
      districtId: 'civic',
      options: [
        {
          label: 'Requisition Industrial PPE',
          tradeoff: '-12 Supply | +5 Trust | Protects ICU ratio',
          supplyDelta: -12,
          trustDelta: 5,
        },
        {
          label: 'Strict Hospital Rationing',
          tradeoff: '-6 Trust | ICU load +18% for 10d',
          trustDelta: -6,
          addModifier: {
            label: 'PPE Rationing',
            category: 'supply',
            daysRemaining: 10,
            hospRateMult: 1.18,
            districtId: 'civic',
            districtTag: 'PPE RATIONING',
          },
        },
      ],
    },
  },
  {
    id: 'curfew_protests',
    minDay: 18,
    condition: (ctx) => ctx.gatheringLevel >= 2 || ctx.trust < 64,
    event: {
      id: 'curfew_protests',
      title: 'CURFEW PROTESTS IN MIDTOWN',
      category: 'civic',
      severity: 'critical',
      headline: 'Crowds gather downtown protesting prolonged gathering limits.',
      description:
        'Public fatigue has sparked organized curfew demonstrations in Midtown Core, lowering compliance and pressuring city leadership.',
      districtId: 'midtown',
      options: [
        {
          label: 'Town Hall & Ease Restrictions',
          tradeoff: '+10 Trust | Gathering Limits -1 | Rt ×1.06 (6d)',
          trustDelta: 10,
          policyAdjust: { gathering: -1 },
          addModifier: {
            label: 'Post-Rally Transition',
            category: 'civic',
            daysRemaining: 6,
            rtMult: 1.06,
            districtId: 'midtown',
            districtTag: 'PROTEST',
          },
        },
        {
          label: 'Maintain Strict Enforcement',
          tradeoff: '-11 Trust | Keeps limits | Compliance dip (8d)',
          trustDelta: -11,
          addModifier: {
            label: 'Curfew Protests',
            category: 'civic',
            daysRemaining: 8,
            rtMult: 1.12,
            trustPerDay: -0.45,
            districtId: 'midtown',
            districtTag: 'CURFEW PROTEST',
          },
        },
      ],
    },
  },
  {
    id: 'student_walkouts',
    minDay: 24,
    condition: (ctx) => ctx.gatheringLevel >= 1 || ctx.trust < 72,
    event: {
      id: 'student_walkouts',
      title: 'UNIVERSITY STUDENT WALKOUTS',
      category: 'civic',
      severity: 'warning',
      headline: 'Campus coalition stages walkout over inconsistent health rules.',
      description:
        'Students in University Heights demand better ventilation and rapid testing instead of blanket closures.',
      districtId: 'university',
      options: [
        {
          label: 'Fund Campus HEPA & Rapid Kits',
          tradeoff: '-8 Supply | +9 Trust | Cuts campus spread',
          supplyDelta: -8,
          trustDelta: 9,
          addModifier: {
            label: 'Campus Safe-Air Pact',
            category: 'mitigation',
            daysRemaining: 10,
            rtMult: 0.94,
            districtId: 'university',
            districtTag: 'SAFE-AIR PACT',
          },
        },
        {
          label: 'Issue Remote-Only Mandate',
          tradeoff: '-9 Trust | Rt ×0.96 for 8d',
          trustDelta: -9,
          addModifier: {
            label: 'Student Walkout',
            category: 'civic',
            daysRemaining: 8,
            rtMult: 0.96,
            trustPerDay: -0.35,
            districtId: 'university',
            districtTag: 'WALKOUT',
          },
        },
      ],
    },
  },
  {
    id: 'business_boycotts',
    minDay: 36,
    requiresVariant: true,
    condition: (ctx) => ctx.supply < 70 || ctx.gatheringLevel >= 2,
    event: {
      id: 'business_boycotts',
      title: 'SMALL BUSINESS BOYCOTTS',
      category: 'civic',
      severity: 'warning',
      headline: 'Westbrook & Harbor merchants defy capacity caps.',
      description:
        'Local trade guilds threaten a tax & compliance boycott unless relief stipends or ventilation grants are approved.',
      districtId: 'westbrook',
      options: [
        {
          label: 'Ventilation & Relief Grants',
          tradeoff: '-7 Supply now | +8 Trust | +1.1 Supply/d (10d)',
          supplyDelta: -7,
          trustDelta: 8,
          addModifier: {
            label: 'Merchant Recovery Pact',
            category: 'mitigation',
            daysRemaining: 10,
            supplyPerDay: 1.1,
            districtId: 'westbrook',
            districtTag: 'RELIEF GRANT',
          },
        },
        {
          label: 'Hold Firm on Compliance',
          tradeoff: '-8 Trust | -0.8 Supply/d & Rt ×1.10 (9d)',
          trustDelta: -8,
          addModifier: {
            label: 'Business Boycott',
            category: 'civic',
            daysRemaining: 9,
            supplyPerDay: -0.8,
            rtMult: 1.10,
            districtId: 'westbrook',
            districtTag: 'BOYCOTT',
          },
        },
      ],
    },
  },
];

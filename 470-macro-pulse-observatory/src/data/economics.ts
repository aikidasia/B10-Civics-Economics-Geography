import type {
  AnomalyCheck,
  CyclePhase,
  GdpCategory,
  LedgerAssists,
  QuarterData,
  QuarterHistoryPoint,
  ReceiptItem,
  UnemploymentScenario,
} from '../types';

interface ReceiptTemplate {
  description: string;
  baseAmount: number; // positive or negative (imports) in $B
  category: GdpCategory;
  reason: string;
  suspiciousKeyword?: string;
}

const C_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'Households buy fresh groceries and produce at retail supermarkets',
    baseAmount: 180,
    category: 'C',
    reason: 'Final consumer goods bought by households count in Consumption (C).',
  },
  {
    description: 'Families pay for routine dental checkups and outpatient medical care',
    baseAmount: 140,
    category: 'C',
    reason: 'Household spending on personal services counts in Consumption (C).',
  },
  {
    description: 'Consumers purchase newly manufactured electric bicycles',
    baseAmount: 110,
    category: 'C',
    reason: 'New durable goods purchased by households count in Consumption (C).',
  },
  {
    description: 'Residents pay monthly streaming, internet, and home utility bills',
    baseAmount: 125,
    category: 'C',
    reason: 'Household purchases of ongoing services count in Consumption (C).',
  },
  {
    description: 'Diners spend on freshly prepared meals at neighborhood restaurants',
    baseAmount: 135,
    category: 'C',
    reason: 'Final consumer food services count in Consumption (C).',
  },
  {
    description: 'Consumers buy brand-new winter coats from domestic retail stores',
    baseAmount: 95,
    category: 'C',
    reason: 'New retail apparel bought by households counts in Consumption (C).',
  },
];

const I_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'Tech firm buys new high-density server racks for its data center',
    baseAmount: 150,
    category: 'I',
    reason: 'New business capital equipment counts in Investment (I).',
  },
  {
    description: 'Developer constructs a brand-new residential apartment complex',
    baseAmount: 165,
    category: 'I',
    reason: 'New residential construction is classified under Investment (I).',
  },
  {
    description: 'Farm machinery plant adds newly built unsold tractors to warehouse inventory',
    baseAmount: 85,
    category: 'I',
    reason: 'Additions to business inventories count as Investment (I).',
  },
  {
    description: 'Logistics company purchases a fleet of new electric delivery vans',
    baseAmount: 120,
    category: 'I',
    reason: 'New commercial vehicles bought by firms count in Investment (I).',
  },
  {
    description: 'Semiconductor manufacturer installs new robotic lithography machines',
    baseAmount: 140,
    category: 'I',
    reason: 'Business spending on new factory machinery counts in Investment (I).',
  },
];

const G_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'City government builds a new public suspension bridge over the river',
    baseAmount: 170,
    category: 'G',
    reason: 'Public infrastructure built by government counts in Government Spending (G).',
  },
  {
    description: 'State agency purchases new fire engines and emergency rescue gear',
    baseAmount: 115,
    category: 'G',
    reason: 'Government purchases of new equipment count in Government Spending (G).',
  },
  {
    description: 'Municipal school district pays salaries to public high school teachers',
    baseAmount: 130,
    category: 'G',
    reason: 'Government payroll for public services counts in Government Spending (G).',
  },
  {
    description: 'National weather bureau upgrades Doppler radar stations nationwide',
    baseAmount: 105,
    category: 'G',
    reason: 'Federal purchases of goods and systems count in Government Spending (G).',
  },
  {
    description: 'County transit authority commissions new electric commuter buses',
    baseAmount: 120,
    category: 'G',
    reason: 'Public transit capital purchases count in Government Spending (G).',
  },
];

const NX_EXPORT_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'Domestic vineyards export bottled wine to overseas distributors',
    baseAmount: 120,
    category: 'NX',
    reason: 'Domestically produced exports (+X) add to Net Exports (NX).',
  },
  {
    description: 'Local aerospace factory sells commercial jet turbines to foreign airlines',
    baseAmount: 135,
    category: 'NX',
    reason: 'Exports of domestically made goods (+X) add to Net Exports (NX).',
  },
  {
    description: 'Foreign tourists buy domestic rail passes and hotel stays',
    baseAmount: 80,
    category: 'NX',
    reason: 'Foreign spending on domestic services counts as an export (+X) in NX.',
  },
];

const NX_IMPORT_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'Imported smartphones manufactured abroad are sold to local buyers',
    baseAmount: -90,
    category: 'NX',
    reason: 'Imports (-M) are subtracted in Net Exports (X - M) because they were made abroad.',
  },
  {
    description: 'Domestic retailers import foreign-built espresso machines for local sale',
    baseAmount: -65,
    category: 'NX',
    reason: 'Foreign-made imports (-M) subtract from Net Exports (NX).',
  },
  {
    description: 'National energy grid imports refined natural gas from overseas suppliers',
    baseAmount: -75,
    category: 'NX',
    reason: 'Imported goods (-M) reduce Net Exports (X - M).',
  },
];

const EXCLUDED_RECEIPTS: ReceiptTemplate[] = [
  {
    description: 'Commercial bakery buys bulk flour to bake into loaves of bread',
    baseAmount: 40,
    category: 'EXCLUDED',
    reason: 'Intermediate good — flour is already counted in the final retail price of bread.',
    suspiciousKeyword: 'flour to bake',
  },
  {
    description: 'Used car is sold privately between two neighbors',
    baseAmount: 80,
    category: 'EXCLUDED',
    reason: 'Secondhand sale — used goods were already counted in GDP when first produced.',
    suspiciousKeyword: 'Used car',
  },
  {
    description: 'Government mails monthly Social Security checks to retired citizens',
    baseAmount: 110,
    category: 'EXCLUDED',
    reason: 'Transfer payment — no current good or service is produced in exchange.',
    suspiciousKeyword: 'Social Security checks',
  },
  {
    description: 'Investor buys 100 shares of existing corporate stock on an exchange',
    baseAmount: 95,
    category: 'EXCLUDED',
    reason: 'Pure financial transaction — transfers ownership without producing new output.',
    suspiciousKeyword: 'existing corporate stock',
  },
  {
    description: 'Auto assembly plant purchases steel sheets to stamp into new car doors',
    baseAmount: 55,
    category: 'EXCLUDED',
    reason: 'Intermediate good — counting steel plus the finished car would double-count.',
    suspiciousKeyword: 'steel sheets to stamp',
  },
  {
    description: 'Parent cooks a homemade dinner at home for the family (unpaid)',
    baseAmount: 30,
    category: 'EXCLUDED',
    reason: 'Non-market household production is excluded from official GDP figures.',
    suspiciousKeyword: 'homemade dinner',
  },
  {
    description: 'Collector buys a vintage 1998 comic book from an antique dealer',
    baseAmount: 25,
    category: 'EXCLUDED',
    reason: 'Used/vintage resale — not produced in the current accounting period.',
    suspiciousKeyword: 'vintage 1998',
  },
  {
    description: 'Federal bureau distributes unemployment insurance benefits to job seekers',
    baseAmount: 70,
    category: 'EXCLUDED',
    reason: 'Transfer payment — redistributes income rather than purchasing new output.',
    suspiciousKeyword: 'unemployment insurance',
  },
];

const UNEMPLOYMENT_SCENARIOS: UnemploymentScenario[] = [
  // Frictional
  {
    id: 'u_fric_1',
    dispatch: 'Recent university graduate is actively interviewing for her first data-analyst position (3 weeks searching).',
    type: 'frictional',
    explanation: 'Frictional unemployment occurs when workers are temporarily between jobs or newly entering the workforce.',
  },
  {
    id: 'u_fric_2',
    dispatch: 'Experienced nurse voluntarily relocated to a new city and is comparing two hospital job offers.',
    type: 'frictional',
    explanation: 'Frictional unemployment reflects short-term job transitions and geographic moves.',
  },
  {
    id: 'u_fric_3',
    dispatch: 'Software engineer quit a role to search for a better-matching startup opportunity in a growing market.',
    type: 'frictional',
    explanation: 'Voluntary job search for a better skill match is classic Frictional unemployment.',
  },
  // Structural
  {
    id: 'u_struc_1',
    dispatch: 'Automated highway toll scanners permanently eliminate 38,000 manual toll-booth collector jobs.',
    type: 'structural',
    explanation: 'Structural unemployment happens when technology or industry shifts permanently obsolete specific job skills.',
  },
  {
    id: 'u_struc_2',
    dispatch: 'Coal-plant technicians struggle to find openings as the region shifts permanently to solar and wind turbines.',
    type: 'structural',
    explanation: 'A long-term mismatch between workers’ skills and evolving industry demand is Structural unemployment.',
  },
  {
    id: 'u_struc_3',
    dispatch: 'Print-typesetting specialists remain unemployed after publishers permanently transition to digital workflows.',
    type: 'structural',
    explanation: 'Permanent technological displacement of an occupation causes Structural unemployment.',
  },
  // Cyclical
  {
    id: 'u_cyc_1',
    dispatch: 'Appliance factories lay off 14,000 assembly workers as consumer demand drops sharply during an economic downturn.',
    type: 'cyclical',
    explanation: 'Cyclical unemployment rises directly from falling aggregate demand during a recession/contraction.',
  },
  {
    id: 'u_cyc_2',
    dispatch: 'Commercial builders furlough construction crews nationwide as business investment contracts in a slump.',
    type: 'cyclical',
    explanation: 'Job losses tied to the downward phase of the business cycle are Cyclical unemployment.',
  },
  {
    id: 'u_cyc_3',
    dispatch: 'Airlines and hotels cut 22,000 staff as travel spending falls during a broad macroeconomic recession.',
    type: 'cyclical',
    explanation: 'Downturn-driven layoffs across industries represent Cyclical unemployment.',
  },
];

export const INITIAL_HISTORY: QuarterHistoryPoint[] = [
  { label: 'Q2 2025', realGdp: 445, nominalGdp: 467, cpi: 105, phase: 'trough' },
  { label: 'Q3 2025', realGdp: 470, nominalGdp: 498, cpi: 106, phase: 'expansion' },
  { label: 'Q4 2025', realGdp: 495, nominalGdp: 535, cpi: 108, phase: 'expansion' },
];

interface QuarterBlueprint {
  realGdp: number;
  cpi: number;
  potentialGdp: number;
  phase: CyclePhase;
  macroWire: string;
  phaseExplanation: string;
  unemploymentPool: 'frictional' | 'structural' | 'cyclical';
}

// Repeating realistic 8-quarter macro cycle (Expansion -> Peak -> Contraction -> Trough -> Expansion...)
const CYCLE_BLUEPRINTS: QuarterBlueprint[] = [
  {
    realGdp: 525,
    cpi: 112,
    potentialGdp: 515,
    phase: 'expansion',
    macroWire: 'Real GDP accelerates +6.1% above last quarter; factory orders and hiring climb steadily.',
    phaseExplanation: 'Sustained positive Real GDP growth above the prior quarter signals an Expansion.',
    unemploymentPool: 'frictional',
  },
  {
    realGdp: 540,
    cpi: 120,
    potentialGdp: 520,
    phase: 'peak',
    macroWire: 'Output hits a cycle crest above trend (+2.8%), capacity hits 98%, and inflation heats up as momentum stalls.',
    phaseExplanation: 'Real GDP reaching its cycle high above potential with overheating CPI and slowing momentum marks a Peak.',
    unemploymentPool: 'structural',
  },
  {
    realGdp: 500,
    cpi: 115,
    potentialGdp: 525,
    phase: 'contraction',
    macroWire: 'Real GDP falls -7.4% from the peak as business investment and consumer durable orders drop sharply.',
    phaseExplanation: 'Declining Real GDP falling away from the peak signals a Contraction (Recession).',
    unemploymentPool: 'cyclical',
  },
  {
    realGdp: 475,
    cpi: 108,
    potentialGdp: 530,
    phase: 'trough',
    macroWire: 'Output bottoms out far below potential trend, but rate of decline stabilizes with early signs of floor support.',
    phaseExplanation: 'The lowest turning point below trend where contraction bottoms out is the Trough.',
    unemploymentPool: 'cyclical',
  },
  {
    realGdp: 510,
    cpi: 110,
    potentialGdp: 535,
    phase: 'expansion',
    macroWire: 'Real GDP rebounds +7.4% off the trough as households resume spending and firms rebuild inventories.',
    phaseExplanation: 'Rising Real GDP recovering upward from the trough marks a new Expansion.',
    unemploymentPool: 'frictional',
  },
  {
    realGdp: 550,
    cpi: 122,
    potentialGdp: 540,
    phase: 'peak',
    macroWire: 'Output surges past potential GDP to a new cycle maximum; labor shortages push CPI to 122.',
    phaseExplanation: 'Maximum Real GDP above potential accompanied by high inflation pressure indicates a Peak.',
    unemploymentPool: 'structural',
  },
  {
    realGdp: 515,
    cpi: 116,
    potentialGdp: 545,
    phase: 'contraction',
    macroWire: 'Tighter credit cools demand; Real GDP contracts -6.4% as industrial output declines.',
    phaseExplanation: 'A broad downturn with falling Real GDP following a peak is a Contraction (Recession).',
    unemploymentPool: 'cyclical',
  },
  {
    realGdp: 490,
    cpi: 106,
    potentialGdp: 550,
    phase: 'trough',
    macroWire: 'Real GDP touches its cycle floor well below trend while inflation cools and inventory drawdowns end.',
    phaseExplanation: 'The bottom-most point of the downturn before recovery begins is the Trough.',
    unemploymentPool: 'structural',
  },
];

function pick<T>(arr: T[], seedIndex: number): T {
  return arr[((seedIndex % arr.length) + arr.length) % arr.length];
}

export function formatQuarterLabel(quarterIndex: number): string {
  // quarterIndex 1 => Q1 2026
  const zeroBased = quarterIndex - 1;
  const q = (zeroBased % 4) + 1;
  const year = 2026 + Math.floor(zeroBased / 4);
  return `Q${q} ${year}`;
}

export function formatBillions(val: number, showPlus = false): string {
  const abs = Math.abs(val);
  const formatted = `$${abs.toLocaleString('en-US')}B`;
  if (val < 0) return `-${formatted}`;
  if (showPlus && val > 0) return `+${formatted}`;
  return formatted;
}

export function generateQuarter(quarterIndex: number, assists: LedgerAssists): QuarterData {
  const bp = CYCLE_BLUEPRINTS[(quarterIndex - 1) % CYCLE_BLUEPRINTS.length];
  const label = formatQuarterLabel(quarterIndex);

  // Exact integer Nominal GDP from Real GDP * CPI / 100
  // All blueprint pairs yield exact integer nominalGdp (or rounded cleanly)
  const targetNominal = Math.round((bp.realGdp * bp.cpi) / 100);
  // Recompute exact realGdp to guarantee (targetNominal / cpi) * 100 === realGdp within integer precision
  const exactReal = Math.round((targetNominal / bp.cpi) * 100);

  // Pick 6 receipts: 1 C, 1 I, 1 G, 1 NX (alternating export/import or pair), and 2 EXCLUDED
  const cTpl = pick(C_RECEIPTS, quarterIndex - 1);
  const iTpl = pick(I_RECEIPTS, quarterIndex + 1);
  const gTpl = pick(G_RECEIPTS, quarterIndex + 2);
  const useImport = quarterIndex % 2 === 1;
  const nxTpl = useImport
    ? pick(NX_IMPORT_RECEIPTS, quarterIndex)
    : pick(NX_EXPORT_RECEIPTS, quarterIndex);
  const ex1Tpl = pick(EXCLUDED_RECEIPTS, (quarterIndex - 1) * 2);
  const ex2Tpl = pick(EXCLUDED_RECEIPTS, (quarterIndex - 1) * 2 + 1);

  // Adjust C receipt cleanly so C + I + G + NX === targetNominal
  const othersSum = iTpl.baseAmount + gTpl.baseAmount + nxTpl.baseAmount;
  const adjustedCAmount = Math.max(80, targetNominal - othersSum);

  const rawList: Array<{ tpl: ReceiptTemplate; amount: number }> = [
    { tpl: cTpl, amount: adjustedCAmount },
    { tpl: ex1Tpl, amount: ex1Tpl.baseAmount },
    { tpl: iTpl, amount: iTpl.baseAmount },
    { tpl: gTpl, amount: gTpl.baseAmount },
    { tpl: ex2Tpl, amount: ex2Tpl.baseAmount },
    { tpl: nxTpl, amount: nxTpl.baseAmount },
  ];

  // Deterministic shuffle per quarter so order varies naturally
  const orderMaps = [
    [0, 1, 2, 3, 4, 5],
    [2, 4, 0, 5, 1, 3],
    [3, 0, 1, 5, 2, 4],
    [5, 2, 4, 0, 3, 1],
  ];
  const order = orderMaps[(quarterIndex - 1) % orderMaps.length];

  const receipts: ReceiptItem[] = order.map((origIdx, pos) => {
    const entry = rawList[origIdx];
    return {
      id: `q${quarterIndex}_r${pos}`,
      code: `TX-${2600 + quarterIndex * 10 + pos + 1}`,
      description: entry.tpl.description,
      amount: entry.amount,
      category: entry.tpl.category,
      reason: entry.tpl.reason,
      suspiciousKeyword: entry.tpl.suspiciousKeyword,
    };
  });

  // Double-Count Shield assist (Streak >= 2): pre-flag the first Excluded receipt
  if (assists.doubleCountShield) {
    const firstExcluded = receipts.find((r) => r.category === 'EXCLUDED');
    if (firstExcluded) {
      firstExcluded.autoFlaggedExcluded = true;
    }
  }

  // Economic Anomaly Spot-Check: attach to receipt #3 (index 2) so players experience it every quarter
  const targetAnomalyReceipt = receipts.find((r, idx) => idx >= 2 && r.category !== 'EXCLUDED' && r.amount > 0);
  if (targetAnomalyReceipt) {
    const isDecimalCorrupt = quarterIndex % 2 === 1;
    let anomaly: AnomalyCheck;
    if (isDecimalCorrupt) {
      const corrupted = targetAnomalyReceipt.amount * 10;
      anomaly = {
        type: 'decimal_corrupt',
        title: 'CORRUPTED DECIMAL POINT',
        description: `Telemetry feed reports ${formatBillions(corrupted)} — 10× above normal sector range! Fix decimal before sorting.`,
        displayedAmount: corrupted,
        correctedAmount: targetAnomalyReceipt.amount,
        fixLabel: `FIX DECIMAL (÷10 → ${formatBillions(targetAnomalyReceipt.amount)})`,
        keepLabel: 'ACCEPT AS-IS',
        resolved: false,
      };
    } else {
      const shocked = targetAnomalyReceipt.amount + 50;
      anomaly = {
        type: 'supply_shock',
        title: 'SUPPLY CHAIN SHOCK ALERT',
        description: `Port disruption added a duplicate +$50B surcharge (${formatBillions(shocked)}). Strip duplicate surge before auditing!`,
        displayedAmount: shocked,
        correctedAmount: targetAnomalyReceipt.amount,
        fixLabel: `STRIP SURCHARGE (→ ${formatBillions(targetAnomalyReceipt.amount)})`,
        keepLabel: 'KEEP SURCHARGE',
        resolved: false,
      };
    }
    targetAnomalyReceipt.anomaly = anomaly;
  }

  // Unemployment scenario matched to pool
  const pool = UNEMPLOYMENT_SCENARIOS.filter((s) => s.type === bp.unemploymentPool);
  const unemployment = pick(pool, quarterIndex - 1);

  // Build 4 quick-select Real GDP choices (exact + 3 realistic distractors)
  const d1 = targetNominal; // forgot to deflate (used Nominal GDP)
  const d2 = Math.round((targetNominal * bp.cpi) / 100); // multiplied instead of divided
  const d3 = Math.max(100, exactReal + (quarterIndex % 2 === 0 ? -35 : 35)); // off-by-drift distractor
  const choiceSet = new Set<number>([exactReal, d1, d2, d3]);
  let fallbackOffset = 20;
  while (choiceSet.size < 4) {
    choiceSet.add(exactReal + fallbackOffset);
    fallbackOffset += 25;
  }
  const deflatorChoices = Array.from(choiceSet).sort((a, b) => a - b);

  return {
    index: quarterIndex,
    label,
    receipts,
    nominalGdp: targetNominal,
    cpi: bp.cpi,
    realGdp: exactReal,
    potentialGdp: bp.potentialGdp,
    phase: bp.phase,
    phaseExplanation: bp.phaseExplanation,
    macroWire: bp.macroWire,
    unemployment,
    deflatorChoices,
  };
}

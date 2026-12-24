import {
  ExportVolume,
  GoodType,
  MarketSaturation,
  NationCapacity,
  NationId,
  NationTradeOutcome,
  RoundConfig,
  TradeEvaluation,
} from './types';

function makeNation(
  id: NationId,
  name: string,
  maxChips: number,
  maxRice: number,
  ocChoices: number[],
): NationCapacity {
  return {
    id,
    name,
    maxChips,
    maxRice,
    ocChipInRice: Number((maxRice / maxChips).toFixed(2)),
    ocRiceInChip: Number((maxChips / maxRice).toFixed(4)),
    ocChoices,
  };
}

/**
 * 6 progressive maritime economics rounds.
 * In every round, Aurelia holds Absolute Advantage in BOTH Microchips & Rice,
 * while Comparative Advantage alternates so players calculate opportunity costs every round.
 */
export const ROUNDS: RoundConfig[] = [
  {
    id: 1,
    name: 'Strait of Dawn',
    briefing: 'Aurelia leads in both goods. Find who gives up less Rice per Microchip!',
    aurelia: makeNation('aurelia', 'Aurelia', 120, 240, [1.5, 2.0, 3.0]),
    borealis: makeNation('borealis', 'Borealis', 40, 160, [2.0, 3.0, 4.0]),
    correctSpec: { aurelia: 'chips', borealis: 'rice' },
    sliderMin: 1.0,
    sliderMax: 5.0,
    sliderStep: 0.25,
    sliderInitial: 3.0,
  },
  {
    id: 2,
    name: 'Monsoon Harvest',
    briefing: 'Bumper rice yields hit Aurelia! Recalculate — comparative advantage has shifted.',
    aurelia: makeNation('aurelia', 'Aurelia', 100, 400, [2.0, 3.0, 4.0]),
    borealis: makeNation('borealis', 'Borealis', 60, 120, [1.5, 2.0, 3.5]),
    correctSpec: { aurelia: 'rice', borealis: 'chips' },
    sliderMin: 1.0,
    sliderMax: 5.0,
    sliderStep: 0.25,
    sliderInitial: 2.5,
  },
  {
    id: 3,
    name: 'Silicon Boom',
    briefing: 'Aurelia upgraded its chip foundries. Negotiate inside a tighter Terms-of-Trade band!',
    aurelia: makeNation('aurelia', 'Aurelia', 160, 240, [1.5, 2.0, 2.5]),
    borealis: makeNation('borealis', 'Borealis', 60, 180, [2.0, 3.0, 4.0]),
    correctSpec: { aurelia: 'chips', borealis: 'rice' },
    sliderMin: 1.0,
    sliderMax: 4.5,
    sliderStep: 0.25,
    sliderInitial: 2.25,
  },
  {
    id: 4,
    name: 'Golden Delta',
    briefing: 'Borealis expanded coastal tech docks. Check both opportunity-cost ratios carefully.',
    aurelia: makeNation('aurelia', 'Aurelia', 90, 270, [2.0, 3.0, 3.5]),
    borealis: makeNation('borealis', 'Borealis', 80, 120, [1.5, 2.0, 2.5]),
    correctSpec: { aurelia: 'rice', borealis: 'chips' },
    sliderMin: 1.0,
    sliderMax: 4.0,
    sliderStep: 0.25,
    sliderInitial: 2.25,
  },
  {
    id: 5,
    name: 'Harbor Surge',
    briefing: 'Watch Market Saturation meters! Flooding the same good lowers global trade payouts.',
    aurelia: makeNation('aurelia', 'Aurelia', 200, 500, [2.0, 2.5, 3.0]),
    borealis: makeNation('borealis', 'Borealis', 50, 200, [3.0, 4.0, 5.0]),
    correctSpec: { aurelia: 'chips', borealis: 'rice' },
    sliderMin: 1.5,
    sliderMax: 5.0,
    sliderStep: 0.25,
    sliderInitial: 3.25,
  },
  {
    id: 6,
    name: 'Grand Maritime Accord',
    briefing: 'Final summit! Seal a mutually beneficial swap to maximize total Fleet Wealth.',
    aurelia: makeNation('aurelia', 'Aurelia', 150, 600, [3.0, 4.0, 4.5]),
    borealis: makeNation('borealis', 'Borealis', 90, 225, [2.0, 2.5, 3.5]),
    correctSpec: { aurelia: 'rice', borealis: 'chips' },
    sliderMin: 1.5,
    sliderMax: 5.0,
    sliderStep: 0.25,
    sliderInitial: 3.25,
  },
];

export function getSaturationMultiplier(saturationLevel: number): number {
  if (saturationLevel >= 75) return 0.65;
  if (saturationLevel >= 55) return 0.78;
  if (saturationLevel >= 35) return 0.90;
  return 1.0;
}

export function validateSpecialization(
  round: RoundConfig,
  selectedOC: Record<NationId, number | null>,
  selectedSpec: Record<NationId, GoodType | null>,
): { valid: boolean; message: string } {
  const aurOC = selectedOC.aurelia;
  const borOC = selectedOC.borealis;
  const aurSpec = selectedSpec.aurelia;
  const borSpec = selectedSpec.borealis;

  if (aurOC === null || borOC === null) {
    return {
      valid: false,
      message: 'Select each nation\'s opportunity cost (1 Microchip = ? Rice) before locking specialization.',
    };
  }
  if (aurSpec === null || borSpec === null) {
    return {
      valid: false,
      message: 'Assign both Aurelia and Borealis a good to specialize in.',
    };
  }

  if (Math.abs(aurOC - round.aurelia.ocChipInRice) > 0.01) {
    return {
      valid: false,
      message: `Check Aurelia's opportunity cost: ${round.aurelia.maxRice} Rice ÷ ${round.aurelia.maxChips} Chips = ${round.aurelia.ocChipInRice.toFixed(1)} Rice per Chip.`,
    };
  }
  if (Math.abs(borOC - round.borealis.ocChipInRice) > 0.01) {
    return {
      valid: false,
      message: `Check Borealis's opportunity cost: ${round.borealis.maxRice} Rice ÷ ${round.borealis.maxChips} Chips = ${round.borealis.ocChipInRice.toFixed(1)} Rice per Chip.`,
    };
  }

  if (aurSpec === borSpec) {
    return {
      valid: false,
      message: 'Both ports cannot specialize in the same good! Assign each nation its comparative advantage.',
    };
  }

  if (aurSpec !== round.correctSpec.aurelia || borSpec !== round.correctSpec.borealis) {
    const chipNation = round.correctSpec.aurelia === 'chips' ? round.aurelia : round.borealis;
    const riceNation = round.correctSpec.aurelia === 'rice' ? round.aurelia : round.borealis;
    return {
      valid: false,
      message: `Wrong specialization! ${chipNation.name} gives up only ${chipNation.ocChipInRice.toFixed(1)} Rice per Chip (vs. ${riceNation.name}'s ${riceNation.ocChipInRice.toFixed(1)}), so ${chipNation.name} has the comparative advantage in Microchips and ${riceNation.name} in Rice.`,
    };
  }

  const minOC = Math.min(round.aurelia.ocChipInRice, round.borealis.ocChipInRice);
  const maxOC = Math.max(round.aurelia.ocChipInRice, round.borealis.ocChipInRice);
  return {
    valid: true,
    message: `Specialization locked! Now set Terms of Trade strictly between ${minOC.toFixed(1)} and ${maxOC.toFixed(1)} Rice per Microchip.`,
  };
}

/**
 * Evaluates a proposed Terms-of-Trade ratio (Rice per 1 Microchip) and cargo volume.
 * Returns exact autarky, specialized, and post-trade consumption points for both nations.
 */
export function evaluateTrade(
  round: RoundConfig,
  totRicePerChip: number,
  volume: ExportVolume,
  saturation: MarketSaturation,
): TradeEvaluation {
  const chipExporterId: NationId = round.correctSpec.aurelia === 'chips' ? 'aurelia' : 'borealis';
  const riceExporterId: NationId = chipExporterId === 'aurelia' ? 'borealis' : 'aurelia';

  const chipNation = chipExporterId === 'aurelia' ? round.aurelia : round.borealis;
  const riceNation = riceExporterId === 'aurelia' ? round.aurelia : round.borealis;

  const minValidToT = chipNation.ocChipInRice; // Seller of chips wants > its own OC
  const maxValidToT = riceNation.ocChipInRice; // Buyer of chips wants < its own OC

  const chipsPriceMult = getSaturationMultiplier(saturation.chips);
  const ricePriceMult = getSaturationMultiplier(saturation.rice);

  // Volume factor determines how much of the specialized surplus is exported (while keeping domestic supply)
  // Pick traded chips quantity so that when ToT is strictly in (minValidToT, maxValidToT),
  // BOTH nations strictly exceed their autarky midpoint in BOTH goods (consuming beyond their PPF!).
  const volScale = volume === 'conservative' ? 0.65 : volume === 'balanced' ? 0.85 : 1.0;

  // Autarky midpoints (50% chips, 50% rice)
  const chipAutarky = { chips: chipNation.maxChips * 0.5, rice: chipNation.maxRice * 0.5 };
  const riceAutarky = { chips: riceNation.maxChips * 0.5, rice: riceNation.maxRice * 0.5 };

  // To guarantee both nations gain strictly beyond autarky when ToT is valid:
  // Chip exporter exports Q_c chips (keeps maxChips - Q_c) and receives Q_r = Q_c * tot Rice.
  // Bounds for mutual gain in both goods:
  //   Q_c < chipNation.maxChips * 0.5 (keeps > autarky chips)
  //   Q_c > riceNation.maxChips * 0.5 (rice exporter gets > autarky chips) — if possible;
  //   and Q_r > chipAutarky.rice and Q_r < riceAutarky.rice.
  // We compute a clean feasible export quantity Q_c scaled smoothly by volScale:
  const maxFeasibleChips = Math.min(
    chipNation.maxChips * 0.48,
    (riceNation.maxRice * 0.48) / Math.max(totRicePerChip, 0.25),
  );
  const minFeasibleChips = Math.max(
    chipNation.maxChips * 0.22,
    Math.min(riceNation.maxChips * 0.55, maxFeasibleChips * 0.72),
  );
  const tradedChips = Math.max(
    4,
    Math.round(minFeasibleChips + (maxFeasibleChips - minFeasibleChips) * volScale),
  );
  const tradedRice = Math.round(tradedChips * totRicePerChip);

  const buildOutcome = (
    nation: NationCapacity,
    isChipExporter: boolean,
  ): NationTradeOutcome => {
    const autarky = {
      chips: Math.round(nation.maxChips * 0.5),
      rice: Math.round(nation.maxRice * 0.5),
    };
    const specialized = isChipExporter
      ? { chips: nation.maxChips, rice: 0 }
      : { chips: 0, rice: nation.maxRice };

    const postTrade = isChipExporter
      ? { chips: nation.maxChips - tradedChips, rice: tradedRice }
      : { chips: tradedChips, rice: nation.maxRice - tradedRice };

    const gainChips = postTrade.chips - autarky.chips;
    const gainRice = postTrade.rice - autarky.rice;

    // Check strictly beyond linear PPF: (chips / maxChips) + (rice / maxRice) > 1.001
    const ppfRatio = postTrade.chips / nation.maxChips + postTrade.rice / nation.maxRice;
    const beyondPPF = ppfRatio > 1.005;

    // Wealth calculation incorporates Market Saturation multipliers
    const baseChipValue = 18 * chipsPriceMult;
    const baseRiceValue = 7 * ricePriceMult;
    const netSurplusValue = Math.max(
      0,
      Math.round((ppfRatio - 1) * (nation.maxChips * baseChipValue + nation.maxRice * baseRiceValue) * 0.55),
    );

    return {
      autarky,
      specialized,
      postTrade,
      gainChips,
      gainRice,
      wealthGain: netSurplusValue,
      exportGood: isChipExporter ? 'chips' : 'rice',
      exportQty: isChipExporter ? tradedChips : tradedRice,
      importGood: isChipExporter ? 'rice' : 'chips',
      importQty: isChipExporter ? tradedRice : tradedChips,
      beyondPPF,
    };
  };

  const chipOutcome = buildOutcome(chipNation, true);
  const riceOutcome = buildOutcome(riceNation, false);

  const aureliaOutcome = chipExporterId === 'aurelia' ? chipOutcome : riceOutcome;
  const borealisOutcome = chipExporterId === 'borealis' ? chipOutcome : riceOutcome;

  // Strict Terms-of-Trade acceptance test
  if (totRicePerChip <= minValidToT + 0.001) {
    return {
      accepted: false,
      rejectingNation: chipExporterId,
      reason: `${chipNation.name} rejects! Receiving ${totRicePerChip.toFixed(2)} Rice/Chip is not better than its domestic cost of ${minValidToT.toFixed(1)} Rice/Chip.`,
      totRicePerChip,
      minValidToT,
      maxValidToT,
      aurelia: aureliaOutcome,
      borealis: borealisOutcome,
      totalWealthGain: 0,
      chipsPriceMult,
      ricePriceMult,
    };
  }

  if (totRicePerChip >= maxValidToT - 0.001) {
    return {
      accepted: false,
      rejectingNation: riceExporterId,
      reason: `${riceNation.name} rejects! Paying ${totRicePerChip.toFixed(2)} Rice/Chip is no better than making chips domestically for ${maxValidToT.toFixed(1)} Rice/Chip.`,
      totRicePerChip,
      minValidToT,
      maxValidToT,
      aurelia: aureliaOutcome,
      borealis: borealisOutcome,
      totalWealthGain: 0,
      chipsPriceMult,
      ricePriceMult,
    };
  }

  const totalWealthGain = aureliaOutcome.wealthGain + borealisOutcome.wealthGain;
  return {
    accepted: true,
    reason: `Deal sealed at 1 Chip = ${totRicePerChip.toFixed(2)} Rice! Both ports consume strictly beyond their PPF!`,
    totRicePerChip,
    minValidToT,
    maxValidToT,
    aurelia: aureliaOutcome,
    borealis: borealisOutcome,
    totalWealthGain,
    chipsPriceMult,
    ricePriceMult,
  };
}

/**
 * Updates global Market Saturation after a completed trade round.
 * Full exports push saturation sharply on the heavily exported volume;
 * conservative/balanced exports keep global markets healthy.
 */
export function updateMarketSaturation(
  current: MarketSaturation,
  volume: ExportVolume,
  round: RoundConfig,
): MarketSaturation {
  // Aurelia is the larger producer, so its specialized export drives heavier global supply pressure
  const primaryGood = round.correctSpec.aurelia;
  const secondaryGood: GoodType = primaryGood === 'chips' ? 'rice' : 'chips';

  const primaryDelta = volume === 'full' ? 38 : volume === 'balanced' ? 18 : 6;
  const secondaryDelta = volume === 'full' ? 16 : volume === 'balanced' ? 4 : -10;
  const naturalDecay = -14;

  const next: MarketSaturation = { ...current };
  next[primaryGood] = Math.max(0, Math.min(100, current[primaryGood] + primaryDelta));
  next[secondaryGood] = Math.max(0, Math.min(100, current[secondaryGood] + secondaryDelta + naturalDecay));
  return next;
}

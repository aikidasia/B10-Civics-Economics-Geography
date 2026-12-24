import type { ArtifactCase, DynastyInfo, MathStepChoice } from '../types';

export const C14_HALF_LIFE = 5730;
export const BP_REFERENCE_YEAR = 1950; // Standard radiocarbon Present (1950 CE)

export const SILK_ROAD_DYNASTIES: DynastyInfo[] = [
  {
    id: 'han',
    name: 'Han Dynasty',
    startYear: -202,
    endYear: 220,
    color: '#d89b48',
    region: 'Chang’an & Hexi Corridor',
  },
  {
    id: 'kushan',
    name: 'Kushan Empire',
    startYear: 30,
    endYear: 375,
    color: '#c96f53',
    region: 'Bactria & Gandhara',
  },
  {
    id: 'sogdian',
    name: 'Sogdian Era',
    startYear: 400,
    endYear: 750,
    color: '#6b9ac4',
    region: 'Samarkand & Transoxiana',
  },
  {
    id: 'tang',
    name: 'Tang Dynasty',
    startYear: 618,
    endYear: 907,
    color: '#4eb89b',
    region: 'Dunhuang & Tarim Basin',
  },
  {
    id: 'song',
    name: 'Song Dynasty',
    startYear: 960,
    endYear: 1279,
    color: '#9b7ec8',
    region: 'Kaifeng & Maritime Silk Road',
  },
];

export function getDynastyById(id: string): DynastyInfo {
  return (
    SILK_ROAD_DYNASTIES.find((d) => d.id === id) ?? SILK_ROAD_DYNASTIES[0]
  );
}

export function formatCalendarYear(year: number): string {
  const rounded = Math.round(year);
  if (rounded < 0) {
    return `${Math.abs(rounded)} BCE`;
  }
  if (rounded === 0) {
    return '1 BCE';
  }
  return `${rounded} CE`;
}

export function formatDynastySpan(d: DynastyInfo): string {
  return `${formatCalendarYear(d.startYear)} – ${formatCalendarYear(d.endYear)}`;
}

export function computeRadiocarbonAgeBP(c14Percent: number): number {
  const ratio = c14Percent / 100;
  return Math.round((-C14_HALF_LIFE * Math.log(ratio)) / Math.LN2);
}

export function computeCalendarYear(c14Percent: number): number {
  const ageBP = computeRadiocarbonAgeBP(c14Percent);
  return BP_REFERENCE_YEAR - ageBP;
}

export function isYearInDynasty(year: number, dynastyId: string): boolean {
  const d = getDynastyById(dynastyId);
  // Allow +/- 45 years radiocarbon calibration uncertainty
  return year >= d.startYear - 45 && year <= d.endYear + 45;
}

export function getPrestigeRank(prestige: number): string {
  if (prestige >= 90) return 'Royal Fellow';
  if (prestige >= 75) return 'Chief Conservator';
  if (prestige >= 55) return 'Senior Curator';
  if (prestige >= 35) return 'Lab Analyst';
  return 'On Probation';
}

export const ARTIFACT_CATALOG: ArtifactCase[] = [
  {
    id: 'han_scroll_authentic',
    catalogNo: 'SR-014',
    title: 'Hexi Caravan Ledger Scroll',
    spriteKey: 'artifact_han_scroll',
    spritePath: 'assets/sprites/artifact_han_scroll.png',
    material: 'Hemp-fiber paper & vermilion seal',
    claimedDynastyId: 'han',
    claimedOrigin: 'Dunhuang Garrison, Han Dynasty',
    provenanceNote: 'Excavated from dry sand strata; organic hemp fibers intact.',
    c14Percent: 79.5, // ln(0.795) = -0.2294 -> t = 1896 yr BP -> 54 CE (Han!)
    targetSliderValue: 34,
    waveFreq: 2.3,
    wavePhase: 0.4,
    pigment: {
      name: 'Natural Cinnabar',
      formula: 'HgS (Mercury Sulfide)',
      eraNote: 'Mined in China & Central Asia since 2000 BCE.',
      isSynthetic: false,
      firstUsedYear: -2000,
      swatchHex: '#c44536',
      spectralPeaksNm: [598, 632],
      microDescription: 'Crystalline angular vermilion grains embedded in aged hemp fibers.',
    },
    verdict: 'authentic',
    forgeryReason: null,
    curatorNote: 'Radiocarbon date (54 CE) falls squarely within the Han Dynasty and natural cinnabar matches period seal paste.',
  },
  {
    id: 'sogdian_codex_pigment_fake',
    catalogNo: 'SR-029',
    title: 'Samarkand Astral Folio',
    spriteKey: 'artifact_sogdian_codex',
    spritePath: 'assets/sprites/artifact_sogdian_codex.png',
    material: 'Calfskin vellum & blue marginalia',
    claimedDynastyId: 'sogdian',
    claimedOrigin: 'Samarkand Monastery, Sogdian Era',
    provenanceNote: 'Acquired at private auction; vellum shows authentic age creases.',
    c14Percent: 84.8, // ln(0.848) = -0.1649 -> t = 1363 yr BP -> 587 CE (Matches Sogdian!)
    targetSliderValue: 61,
    waveFreq: 3.1,
    wavePhase: 1.2,
    pigment: {
      name: 'Prussian Blue',
      formula: 'Fe₄[Fe(CN)₆]₃ (Synthetic)',
      eraNote: 'First synthesized in Berlin in 1706 CE — impossible in ancient Sogdiana!',
      isSynthetic: true,
      firstUsedYear: 1706,
      swatchHex: '#1f4e8c',
      spectralPeaksNm: [462, 690],
      microDescription: 'Ultra-fine uniform synthetic ferrocyanide particles over genuine antique parchment.',
    },
    verdict: 'forgery',
    forgeryReason: 'synthetic_pigment',
    curatorNote: 'Clever palimpsest forgery! The blank vellum genuinely dates to 587 CE, but the blue illumination uses modern Prussian Blue (1706 CE).',
  },
  {
    id: 'tang_silk_date_fake',
    catalogNo: 'SR-042',
    title: 'Celestial Cloud Silk Banner',
    spriteKey: 'artifact_tang_silk',
    spritePath: 'assets/sprites/artifact_tang_silk.png',
    material: 'Woven mulberry silk & mineral blue',
    claimedDynastyId: 'tang',
    claimedOrigin: 'Turpan Oasis, Tang Dynasty',
    provenanceNote: 'Seller claims Tang imperial workshop origin; dye looks rich.',
    c14Percent: 95.8, // ln(0.958) = -0.0429 -> t = 355 yr BP -> 1595 CE (Too young for Tang 618-907!)
    targetSliderValue: 78,
    waveFreq: 1.9,
    wavePhase: 2.1,
    pigment: {
      name: 'Lapis Lazuli',
      formula: 'Na₈Al₆Si₆O₂₄Sₙ (Natural)',
      eraNote: 'Mined in Badakhshan (Afghanistan) since 4000 BCE.',
      isSynthetic: false,
      firstUsedYear: -4000,
      swatchHex: '#2c5da9',
      spectralPeaksNm: [445, 595],
      microDescription: 'Ground natural lazurite with tiny golden pyrite flecks.',
    },
    verdict: 'forgery',
    forgeryReason: 'date_mismatch',
    curatorNote: 'Although the forger used authentic ground Lapis Lazuli, C-14 dates the silk to ~1595 CE — nearly 700 years after the Tang Dynasty fell.',
  },
  {
    id: 'kushan_mirror_authentic',
    catalogNo: 'SR-058',
    title: 'Bactrian Beast Bronze Mirror',
    spriteKey: 'artifact_bronze_mirror',
    spritePath: 'assets/sprites/artifact_bronze_mirror.png',
    material: 'Cast bronze with organic lacquer inlay',
    claimedDynastyId: 'kushan',
    claimedOrigin: 'Taxila Workshop, Kushan Empire',
    provenanceNote: 'Organic tree-sap lacquer trapped inside rim relief allows C-14 testing.',
    c14Percent: 81.0, // ln(0.810) = -0.2107 -> t = 1742 yr BP -> 208 CE (Kushan 30-375 CE!)
    targetSliderValue: 44,
    waveFreq: 2.7,
    wavePhase: 0.9,
    pigment: {
      name: 'Natural Malachite Patina',
      formula: 'Cu₂CO₃(OH)₂ (Mineral)',
      eraNote: 'Slow natural copper carbonate oxidation formed over centuries.',
      isSynthetic: false,
      firstUsedYear: -3000,
      swatchHex: '#3c9d78',
      spectralPeaksNm: [518, 542],
      microDescription: 'Layered crystalline green verdigris fused deeply into bronze grain.',
    },
    verdict: 'authentic',
    forgeryReason: null,
    curatorNote: 'Lacquer core dates to 208 CE right in the Kushan golden age, and natural malachite oxidation confirms genuine antiquity.',
  },
  {
    id: 'song_tablet_pigment_fake',
    catalogNo: 'SR-073',
    title: 'Khotan Customs Tally Tablet',
    spriteKey: 'artifact_wood_tablet',
    spritePath: 'assets/sprites/artifact_wood_tablet.png',
    material: 'Painted cedar plank & ochre trim',
    claimedDynastyId: 'song',
    claimedOrigin: 'Khotan Outpost, Song Dynasty',
    provenanceNote: 'Weathered timber from oasis ruin; bright yellow-ochre border repainted.',
    c14Percent: 89.8, // ln(0.898) = -0.1076 -> t = 889 yr BP -> 1061 CE (Matches Song 960-1279!)
    targetSliderValue: 53,
    waveFreq: 3.4,
    wavePhase: 1.7,
    pigment: {
      name: 'Cadmium Yellow',
      formula: 'CdS (Synthetic Pigment)',
      eraNote: 'First synthesized in 1817 CE — modern industrial colorant!',
      isSynthetic: true,
      firstUsedYear: 1817,
      swatchHex: '#e6b830',
      spectralPeaksNm: [572, 608],
      microDescription: 'Intense synthetic cadmium sulfide fluorescence under UV microscopy.',
    },
    verdict: 'forgery',
    forgeryReason: 'synthetic_pigment',
    curatorNote: 'The wooden plank itself dates to 1061 CE (Song Dynasty), but the painted script uses modern Cadmium Yellow (1817 CE).',
  },
  {
    id: 'han_censer_authentic',
    catalogNo: 'SR-086',
    title: 'Lotus Filigree Bronze Censer',
    spriteKey: 'artifact_bronze_censer',
    spritePath: 'assets/sprites/artifact_bronze_censer.png',
    material: 'Gilded bronze with resin soot core',
    claimedDynastyId: 'han',
    claimedOrigin: 'Chang’an Temple, Western Han',
    provenanceNote: 'Carbonized frankincense resin inside lid provides clean C-14 sample.',
    c14Percent: 77.5, // ln(0.775) = -0.2549 -> t = 2107 yr BP -> 157 BCE (Han 202 BCE-220 CE!)
    targetSliderValue: 26,
    waveFreq: 2.1,
    wavePhase: 2.6,
    pigment: {
      name: 'Mineral Azurite & Gold Leaf',
      formula: 'Cu₃(CO₃)₂(OH)₂ / Au',
      eraNote: 'Traditional ancient mineral pigment & hammered gold.',
      isSynthetic: false,
      firstUsedYear: -2500,
      swatchHex: '#3b7ea1',
      spectralPeaksNm: [470, 535],
      microDescription: 'Coarse natural azurite crystals alongside aged mercury-gilded bronze.',
    },
    verdict: 'authentic',
    forgeryReason: null,
    curatorNote: 'Resin soot dates to 157 BCE (early Western Han) and all trace mineral pigments are historically authentic.',
  },
];

/**
 * Generates deterministic 3-choice math cards for each of the 4 logarithmic steps.
 * Step 0: Ratio N/N0 (decimal)
 * Step 1: ln(N/N0)
 * Step 2: Age t in years BP = -5730 * ln(N/N0) / ln(2)
 * Step 3: Calendar Year = 1950 - t
 */
export function buildMathStepChoices(
  artifact: ArtifactCase,
  step: number,
): { prompt: string; equationSlot: string; choices: MathStepChoice[] } {
  const pct = artifact.c14Percent;
  const ratio = Number((pct / 100).toFixed(3));
  const lnVal = Number(Math.log(ratio).toFixed(3));
  const ageBP = computeRadiocarbonAgeBP(pct);
  const calYear = BP_REFERENCE_YEAR - ageBP;

  // Deterministic rotation seed from catalogNo so correct answer position varies cleanly
  const seed = artifact.catalogNo.charCodeAt(artifact.catalogNo.length - 1) + step * 7;

  const rotateChoices = (items: MathStepChoice[]): MathStepChoice[] => {
    const offset = seed % items.length;
    return [...items.slice(offset), ...items.slice(0, offset)];
  };

  if (step === 0) {
    const complement = Number((1 - ratio).toFixed(3));
    return {
      prompt: 'Convert remaining C-14 percentage into decimal ratio N / N₀:',
      equationSlot: `N / N₀ = ${pct.toFixed(1)}% ÷ 100`,
      choices: rotateChoices([
        {
          label: `${ratio.toFixed(3)}`,
          value: ratio,
          isCorrect: true,
          hint: 'Correct! Divide percentage by 100.',
        },
        {
          label: `${complement.toFixed(3)}`,
          value: complement,
          isCorrect: false,
          hint: 'That is the decayed fraction (1 − N/N₀). Use the remaining C-14!',
        },
        {
          label: `${pct.toFixed(1)}`,
          value: pct,
          isCorrect: false,
          hint: 'Remember to divide the percentage by 100 before taking ln().',
        },
      ]),
    };
  }

  if (step === 1) {
    const wrongPos = Math.abs(lnVal);
    const wrongHalf = Number((lnVal * 1.45).toFixed(3));
    return {
      prompt: 'Apply the natural logarithm ln(N / N₀):',
      equationSlot: `ln(${ratio.toFixed(3)}) = ?`,
      choices: rotateChoices([
        {
          label: `${lnVal.toFixed(3)}`,
          value: lnVal,
          isCorrect: true,
          hint: 'Exact! Since N/N₀ < 1, its natural log is negative.',
        },
        {
          label: `+${wrongPos.toFixed(3)}`,
          value: wrongPos,
          isCorrect: false,
          hint: 'Watch the sign: ln(x) is always negative when 0 < x < 1.',
        },
        {
          label: `${wrongHalf.toFixed(3)}`,
          value: wrongHalf,
          isCorrect: false,
          hint: `Use ln(1 − d) ≈ −d for values near 1: ln(${ratio.toFixed(3)}) is close to ${lnVal.toFixed(2)}.`,
        },
      ]),
    };
  }

  if (step === 2) {
    // Common mistake: forgetting to divide by ln(2) (~0.693)
    const forgotLn2 = Math.round(-C14_HALF_LIFE * lnVal);
    const wrongMult = Math.round(ageBP * 1.38);
    return {
      prompt: 'Solve decay age t = −5,730 × ln(N / N₀) ÷ ln(2):',
      equationSlot: `t = −5730 × (${lnVal.toFixed(3)}) ÷ 0.693`,
      choices: rotateChoices([
        {
          label: `${ageBP.toLocaleString()} yr BP`,
          value: ageBP,
          isCorrect: true,
          hint: 'Solved! Dividing by ln(2) ≈ 0.693 converts to exact radiocarbon years.',
        },
        {
          label: `${forgotLn2.toLocaleString()} yr BP`,
          value: forgotLn2,
          isCorrect: false,
          hint: 'Don’t forget to divide by ln(2) ≈ 0.693!',
        },
        {
          label: `${wrongMult.toLocaleString()} yr BP`,
          value: wrongMult,
          isCorrect: false,
          hint: `Check the scale: −5730 ÷ 0.693 ≈ −8,267, times ${lnVal.toFixed(3)}.`,
        },
      ]),
    };
  }

  // Step 3: Calendar Year = 1950 - t
  const flippedEra = -calYear;
  const addedInstead = BP_REFERENCE_YEAR + ageBP;
  return {
    prompt: 'Convert Radiocarbon Age (BP) to Calendar Year (1950 − t):',
    equationSlot: `Year = 1950 − ${ageBP.toLocaleString()}`,
    choices: rotateChoices([
      {
        label: formatCalendarYear(calYear),
        value: calYear,
        isCorrect: true,
        hint: 'Calendar date locked! Cross-check it on the Dynasty Timeline.',
      },
      {
        label: formatCalendarYear(flippedEra),
        value: flippedEra,
        isCorrect: false,
        hint: 'Check BCE vs CE: if t > 1950 the year is BCE; if t < 1950 it is CE.',
      },
      {
        label: formatCalendarYear(addedInstead),
        value: addedInstead,
        isCorrect: false,
        hint: 'Subtract t from 1950 CE rather than adding it!',
      },
    ]),
  };
}

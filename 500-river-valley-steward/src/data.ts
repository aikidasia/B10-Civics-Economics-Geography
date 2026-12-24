import { BuildingDef, BuildingId, EraDef, EraId, TerrainType } from './types';

export const GRID_COLS = 16;
export const GRID_ROWS = 10;

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  paddy: {
    id: 'paddy',
    name: 'Terraced Paddy',
    shortName: 'Paddy',
    era: 1,
    cost: 25,
    allowedTerrain: ['bank', 'meadow', 'highland'],
    spriteKey: 'paddy',
    description: 'Stepped emerald rice terraces. Yields Rice & Coins; protect bank plots with Dykes!',
    riceRate: 3.4,
    coinRate: 1.5,
    popBonus: 2,
    smogRate: -0.2,
    healthBonus: 2,
    cleanWaterBonus: 1,
    energyMw: -1,
  },
  dyke: {
    id: 'dyke',
    name: 'Floodgate Dyke',
    shortName: 'Dyke',
    era: 1,
    cost: 30,
    allowedTerrain: ['bank'],
    spriteKey: 'dyke',
    description: 'Sandstone & teak sluice embankment. Lowers flood surges and shields nearby tiles.',
    riceRate: 0,
    coinRate: 0.4,
    popBonus: 0,
    smogRate: 0,
    healthBonus: 2,
    cleanWaterBonus: 4,
    energyMw: 0,
  },
  village: {
    id: 'village',
    name: 'Stilt Village',
    shortName: 'Village',
    era: 1,
    cost: 35,
    allowedTerrain: ['bank', 'meadow'],
    spriteKey: 'village',
    description: 'Teak stilt homes that grow your valley population and steady tax coins.',
    riceRate: -0.8,
    coinRate: 2.2,
    popBonus: 14,
    smogRate: 0.1,
    healthBonus: 0,
    cleanWaterBonus: -2,
    energyMw: -4,
  },
  dock: {
    id: 'dock',
    name: 'River Trade Dock',
    shortName: 'Dock',
    era: 2,
    cost: 45,
    allowedTerrain: ['bank'],
    spriteKey: 'dock',
    description: 'Launches bamboo trade rafts downstream along the current for rich Coin deliveries.',
    riceRate: 0,
    coinRate: 2.6,
    popBonus: 4,
    smogRate: 0.2,
    healthBonus: 0,
    cleanWaterBonus: 0,
    energyMw: -2,
  },
  mill: {
    id: 'mill',
    name: 'Steam Foundry Mill',
    shortName: 'Steam Mill',
    era: 3,
    cost: 65,
    allowedTerrain: ['bank', 'meadow'],
    spriteKey: 'mill',
    description: 'High industrial Coin output, but emits heavy Smog clouds that cut valley efficiency.',
    riceRate: 0,
    coinRate: 8.5,
    popBonus: 6,
    smogRate: 4.8,
    healthBonus: -8,
    cleanWaterBonus: -6,
    energyMw: -8,
  },
  greenroof: {
    id: 'greenroof',
    name: 'Green Rooftop Zone',
    shortName: 'Green Roof',
    era: 3,
    cost: 50,
    allowedTerrain: ['meadow', 'bank', 'highland'],
    spriteKey: 'greenroof',
    description: 'Lush botanical rooftop gardens that absorb industrial carbon emissions and clear Smog!',
    riceRate: 0.8,
    coinRate: 1.2,
    popBonus: 4,
    smogRate: -5.4,
    healthBonus: 7,
    cleanWaterBonus: 4,
    energyMw: -1,
  },
  clinic: {
    id: 'clinic',
    name: 'Community Clinic',
    shortName: 'Clinic',
    era: 4,
    cost: 75,
    allowedTerrain: ['meadow', 'bank', 'highland'],
    spriteKey: 'clinic',
    description: 'Modern care pavilion that boosts Community Health Index and supports growing citizens.',
    riceRate: 0,
    coinRate: 1.5,
    popBonus: 10,
    smogRate: -0.6,
    healthBonus: 18,
    cleanWaterBonus: 3,
    energyMw: -5,
  },
  waterworks: {
    id: 'waterworks',
    name: 'Clean Waterworks',
    shortName: 'Waterworks',
    era: 4,
    cost: 70,
    allowedTerrain: ['bank'],
    spriteKey: 'waterworks',
    description: 'Aqueduct sand-filtration basins providing pure drinking water and flood resilience.',
    riceRate: 0.5,
    coinRate: 1.8,
    popBonus: 4,
    smogRate: -0.5,
    healthBonus: 14,
    cleanWaterBonus: 28,
    energyMw: -4,
  },
  solar: {
    id: 'solar',
    name: 'Solar Canopy',
    shortName: 'Solar Lotus',
    era: 5,
    cost: 85,
    allowedTerrain: ['highland', 'meadow', 'bank'],
    spriteKey: 'solar',
    description: 'Photovoltaic lotus canopy generating +24 MW clean solar energy and reducing smog.',
    riceRate: 0,
    coinRate: 3.5,
    popBonus: 2,
    smogRate: -3.2,
    healthBonus: 5,
    cleanWaterBonus: 2,
    energyMw: 24,
  },
  civic_hub: {
    id: 'civic_hub',
    name: 'Civic Assembly Hub',
    shortName: 'Civic Hub',
    era: 5,
    cost: 110,
    allowedTerrain: ['meadow', 'highland'],
    spriteKey: 'civic_hub',
    description: 'Solar-powered democratic stewardship dome uniting clean energy, gardens, and citizens.',
    riceRate: 2.0,
    coinRate: 7.0,
    popBonus: 24,
    smogRate: -3.5,
    healthBonus: 14,
    cleanWaterBonus: 10,
    energyMw: 12,
  },
};

export const BUILDING_ORDER: BuildingId[] = [
  'paddy',
  'dyke',
  'village',
  'dock',
  'mill',
  'greenroof',
  'clinic',
  'waterworks',
  'solar',
  'civic_hub',
];

export const ERAS: Record<EraId, EraDef> = {
  1: {
    id: 1,
    name: 'Watershed Agriculture',
    subtitle: 'Hydraulic Terraces & Monsoon Dykes',
    goalSummary: 'Build 3 Terraced Paddies & 2 Flood Dykes along the banks',
    atmosphereTint: 0xffdca8,
    atmosphereAlpha: 0.06,
    challenge: {
      domain: 'Era 1 • Earth Science & Watershed Math',
      badgeTitle: 'Watershed Engineer',
      badgeSkill: 'Hydrology & Flood Ratios',
      question:
        'A monsoon surge raises the Surya-Mekha River by 180 cm. Each carved sandstone Floodgate Dyke safely diverts 45 cm of surge height, and terraced paddies absorb another 45 cm. How many dykes are needed at minimum to hold the remaining surge?',
      choices: [
        '2 dykes (2 × 45 cm = 90 cm; plus 45 cm absorbed = 135 cm — still short)',
        '3 dykes (3 × 45 cm = 135 cm; plus 45 cm absorbed = 180 cm total control)',
        '5 dykes (5 × 45 cm = 225 cm, required before terraces work)',
      ],
      correctIndex: 1,
      hint: 'Subtract the 45 cm absorbed by the terraced paddies from 180 cm first (135 cm left), then divide by 45 cm per dyke.',
      successNote: 'Mastery Verified! Your watershed calculus unlocked Era 2: Maritime Trade & Ratios.',
    },
  },
  2: {
    id: 2,
    name: 'Maritime Trade & Ratios',
    subtitle: 'Bamboo Rafts & River Currents',
    goalSummary: 'Build 2 River Docks & deliver 3 Bamboo Trade Rafts',
    atmosphereTint: 0xffe9b5,
    atmosphereAlpha: 0.04,
    challenge: {
      domain: 'Era 2 • Proportional Ratios & River Economics',
      badgeTitle: 'River Navigator',
      badgeSkill: 'Cargo Ratios & Current Speed',
      question:
        'Your bamboo trade raft packs rice and spice jars in a 3 : 2 ratio for balanced buoyancy. If a merchant loads 15 baskets of rice onto the raft, how many spice jars keep the exact 3 : 2 ratio?',
      choices: [
        '8 spice jars',
        '10 spice jars',
        '12 spice jars',
      ],
      correctIndex: 1,
      hint: 'Since 15 is 5 times 3, multiply the spice part (2) by the same factor of 5.',
      successNote: 'Mastery Verified! Balanced trade ratios unlocked Era 3: Industrial Physics & Algebra.',
    },
  },
  3: {
    id: 3,
    name: 'Industrial Physics & Algebra',
    subtitle: 'Steam Power vs. Carbon-Absorbing Green Roofs',
    goalSummary: 'Build 2 Steam Mills & 2 Green Rooftops (keep Smog ≤ 25%)',
    atmosphereTint: 0xd9a87c,
    atmosphereAlpha: 0.07,
    challenge: {
      domain: 'Era 3 • Environmental Algebra & Atmospheric Physics',
      badgeTitle: 'Clean-Air Alchemist',
      badgeSkill: 'Linear Equations & Carbon Offset',
      question:
        'Each Steam Foundry Mill emits 6 units of carbon smog per cycle, while each Green Rooftop Zone absorbs 5 units. If the valley runs 5 Steam Mills (30 units emitted), what is the fewest Green Rooftop Zones needed so net smog is 0 or less?',
      choices: [
        '5 Green Rooftop Zones (absorbs 25 units)',
        '6 Green Rooftop Zones (absorbs 30 units)',
        '7 Green Rooftop Zones (absorbs 35 units)',
      ],
      correctIndex: 1,
      hint: 'Solve 5g ≥ 30 by dividing 30 by 5.',
      successNote: 'Mastery Verified! Carbon-offset algebra unlocked Era 4: Modern Public Health & Statistics.',
    },
  },
  4: {
    id: 4,
    name: 'Modern Public Health & Statistics',
    subtitle: 'Clean Water Filtration & Community Wellness',
    goalSummary: 'Build 1 Clinic & 1 Waterworks and reach ≥ 85% Health',
    atmosphereTint: 0xd9f7f2,
    atmosphereAlpha: 0.04,
    challenge: {
      domain: 'Era 4 • Epidemiology & Statistical Reasoning',
      badgeTitle: 'Public Health Guardian',
      badgeSkill: 'Data Rates & Water Quality',
      question:
        'After installing Clean Waterworks, waterborne illness across 400 river-valley residents dropped from 48 cases to 12 cases. What is the percentage reduction in illness?',
      choices: [
        '50% reduction (half as many cases)',
        '75% reduction (36 fewer cases out of 48)',
        '88% reduction (12% remaining)',
      ],
      correctIndex: 1,
      hint: 'Find the drop (48 − 12 = 36), then divide by the original 48: 36 / 48 = 3/4.',
      successNote: 'Mastery Verified! Public health statistics unlocked Era 5: Sustainable Clean-Grid Governance.',
    },
  },
  5: {
    id: 5,
    name: 'Sustainable Clean-Grid Governance',
    subtitle: 'Solar Metropolis & Civic Stewardship',
    goalSummary: 'Build 2 Solar Canopies & 1 Civic Hub (Grid ≥ 100%, Smog ≤ 10%)',
    atmosphereTint: 0x9cf7d9,
    atmosphereAlpha: 0.05,
    challenge: {
      domain: 'Era 5 • Clean-Energy Physics & Democratic Economics',
      badgeTitle: 'Grand Valley Steward',
      badgeSkill: 'Solar Grid & Civic Synthesis',
      question:
        'The Surya-Mekha Civic Assembly votes on allocating a 60 MW solar clean grid: 45% powers homes & clinics, 35% powers clean waterworks & workshops, and the rest charges monsoon backup batteries. How many megawatts go to backup batteries?',
      choices: [
        '12 MW (20% of 60 MW)',
        '15 MW (25% of 60 MW)',
        '18 MW (30% of 60 MW)',
      ],
      correctIndex: 0,
      hint: '45% + 35% = 80%, leaving 20% for backup batteries. Compute 0.20 × 60 MW.',
      successNote: 'Grand Capstone Complete! You have earned all 5 Cross-Disciplinary Mastery Badges!',
    },
  },
};

/**
 * Winding river centerline row per column (0..15).
 * Two tiles tall in some bends for a graceful shallow river feel.
 */
export const RIVER_CENTER_ROWS: number[] = [
  4, 4, 4, 5, 5, 5, 4, 4, 3, 3, 4, 4, 5, 5, 5, 4,
];

export function generateValleyTerrain(): TerrainType[][] {
  const grid: TerrainType[][] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row: TerrainType[] = [];
    for (let c = 0; c < GRID_COLS; c++) {
      const riverR = RIVER_CENTER_ROWS[c];
      const prevR = c > 0 ? RIVER_CENTER_ROWS[c - 1] : riverR;
      const isBendConnector = prevR !== riverR && r === prevR;
      const isRiver =
        r === riverR ||
        isBendConnector ||
        (c >= 1 && c <= 14 && r === riverR + 1 && (c === 3 || c === 4 || c === 9 || c === 10 || c === 13 || c === 14));
      if (isRiver) {
        row.push('river');
      } else {
        row.push('meadow');
      }
    }
    grid.push(row);
  }

  // Mark fertile banks adjacent (4-way) to river, and highlands near top/bottom ridges
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c] === 'river') continue;
      const nearRiver =
        (r > 0 && grid[r - 1][c] === 'river') ||
        (r < GRID_ROWS - 1 && grid[r + 1][c] === 'river') ||
        (c > 0 && grid[r][c - 1] === 'river') ||
        (c < GRID_COLS - 1 && grid[r][c + 1] === 'river');
      if (nearRiver) {
        grid[r][c] = 'bank';
      } else if (
        r === 0 ||
        r === GRID_ROWS - 1 ||
        (r === 1 && (c <= 4 || c >= 11)) ||
        (r === GRID_ROWS - 2 && (c <= 2 || c >= 12))
      ) {
        grid[r][c] = 'highland';
      }
    }
  }

  return grid;
}

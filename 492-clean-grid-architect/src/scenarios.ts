import type { ScenarioDef } from './types';

// Realistic 24-hour regional solar capacity factor (peaks 12:00, drops sharply at 17:00-18:00 dusk)
const SOLAR_STANDARD = [
  0.00, 0.00, 0.00, 0.00, 0.00, 0.02,
  0.12, 0.32, 0.55, 0.75, 0.89, 0.98,
  1.00, 0.96, 0.87, 0.71, 0.46, 0.18,
  0.02, 0.00, 0.00, 0.00, 0.00, 0.00,
];

// Coastal + ridge wind capacity factor (stronger overnight and late evening, dips midday)
const WIND_STANDARD = [
  0.64, 0.66, 0.62, 0.58, 0.53, 0.48,
  0.42, 0.36, 0.32, 0.30, 0.34, 0.38,
  0.42, 0.46, 0.50, 0.56, 0.62, 0.67,
  0.71, 0.75, 0.76, 0.73, 0.69, 0.65,
];

// Afternoon sea-breeze wind profile (slightly weaker late evening)
const WIND_COASTAL = [
  0.58, 0.60, 0.57, 0.53, 0.49, 0.44,
  0.39, 0.34, 0.31, 0.33, 0.38, 0.45,
  0.52, 0.58, 0.63, 0.68, 0.66, 0.60,
  0.54, 0.52, 0.56, 0.62, 0.64, 0.61,
];

// Standard duck-curve regional demand (normalized to 1.0 peak at 19:00)
const DEMAND_STANDARD = [
  0.54, 0.51, 0.49, 0.48, 0.50, 0.55,
  0.64, 0.73, 0.78, 0.80, 0.81, 0.82,
  0.82, 0.81, 0.82, 0.84, 0.88, 0.94,
  0.99, 1.00, 0.96, 0.88, 0.75, 0.63,
];

// Sharp heatwave evening air-conditioning peak
const DEMAND_HEATWAVE = [
  0.52, 0.49, 0.48, 0.47, 0.49, 0.54,
  0.62, 0.70, 0.76, 0.79, 0.82, 0.85,
  0.87, 0.88, 0.90, 0.93, 0.96, 0.99,
  1.00, 0.99, 0.94, 0.85, 0.73, 0.61,
];

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'dusk-crunch',
    index: 0,
    badge: 'S1',
    name: 'Dusk Crunch',
    subtitle: 'Cut coal in half and bridge the 18:00 solar drop with grid-scale batteries.',
    peakDemandMW: 11400,
    demandProfile: DEMAND_STANDARD,
    solarProfile: SOLAR_STANDARD,
    windProfile: WIND_STANDARD,
    budgetCapLcoe: 0.115,
    carbonTargetPct: 50,
    hydroReserves: 2,
    initialConfig: {
      solar: 4200,
      wind: 2400,
      hydro: 1600,
      nuclear: 2200,
      coal: 3600,
      batteryMWh: 4000,
    },
    bounds: {
      solar: { min: 0, max: 14000, step: 200 },
      wind: { min: 0, max: 10000, step: 200 },
      hydro: { min: 0, max: 2800, step: 200 },
      nuclear: { min: 0, max: 4000, step: 200 },
      coal: { min: 0, max: 7000, step: 200 },
      batteryMWh: { min: 0, max: 32000, step: 1000 },
    },
    events: [
      {
        id: 'dusk-wind-lull',
        startHour: 18,
        durationHours: 2,
        title: 'Dusk Wind Lull',
        description: 'Coastal breeze drops 40% at 18:00–19:00. Fire Hydro Release or Battery Surge!',
        windMultiplier: 0.6,
      },
    ],
  },
  {
    id: 'heatwave-surge',
    index: 1,
    badge: 'S2',
    name: 'Heatwave Surge',
    subtitle: 'Survive an evening AC surge using Load Shifting and clean dispatchable reserves.',
    peakDemandMW: 12400,
    demandProfile: DEMAND_HEATWAVE,
    solarProfile: SOLAR_STANDARD,
    windProfile: WIND_COASTAL,
    budgetCapLcoe: 0.113,
    carbonTargetPct: 68,
    hydroReserves: 2,
    initialConfig: {
      solar: 5600,
      wind: 3200,
      hydro: 1800,
      nuclear: 2600,
      coal: 2800,
      batteryMWh: 7000,
    },
    bounds: {
      solar: { min: 0, max: 16000, step: 200 },
      wind: { min: 0, max: 11000, step: 200 },
      hydro: { min: 0, max: 3000, step: 200 },
      nuclear: { min: 0, max: 4600, step: 200 },
      coal: { min: 0, max: 6000, step: 200 },
      batteryMWh: { min: 0, max: 36000, step: 1000 },
    },
    events: [
      {
        id: 'midday-cloud',
        startHour: 14,
        durationHours: 2,
        title: 'Midday Cloud Front',
        description: 'Marine layer cuts solar output 35% at 14:00–15:00, slowing battery charging.',
        solarMultiplier: 0.65,
      },
      {
        id: 'evening-ac-spike',
        startHour: 19,
        durationHours: 2,
        title: 'Heatwave AC Spike',
        description: 'Evening cooling demand surges +900 MW! Use Hydro Release or Battery Surge.',
        demandBonusMW: 900,
      },
    ],
  },
  {
    id: 'renewable-surge',
    index: 2,
    badge: 'S3',
    name: 'Renewable Surge',
    subtitle: 'Push carbon reduction past 82% under a tight household electricity bill cap.',
    peakDemandMW: 13000,
    demandProfile: DEMAND_STANDARD,
    solarProfile: SOLAR_STANDARD,
    windProfile: WIND_STANDARD,
    budgetCapLcoe: 0.110,
    carbonTargetPct: 82,
    hydroReserves: 2,
    initialConfig: {
      solar: 7200,
      wind: 4600,
      hydro: 2200,
      nuclear: 3000,
      coal: 1800,
      batteryMWh: 10000,
    },
    bounds: {
      solar: { min: 0, max: 18000, step: 200 },
      wind: { min: 0, max: 13000, step: 200 },
      hydro: { min: 0, max: 3200, step: 200 },
      nuclear: { min: 0, max: 5000, step: 200 },
      coal: { min: 0, max: 4000, step: 200 },
      batteryMWh: { min: 0, max: 42000, step: 1000 },
    },
    events: [
      {
        id: 'afternoon-squall',
        startHour: 15,
        durationHours: 2,
        title: 'Squall Line Passing',
        description: 'Storm clouds drop Solar 45% at 15:00–16:00 just before dusk ramp.',
        solarMultiplier: 0.55,
      },
      {
        id: 'dusk-calm',
        startHour: 19,
        durationHours: 2,
        title: 'Evening Wind Calm',
        description: 'Wind generation drops 45% across the 19:00–20:00 peak.',
        windMultiplier: 0.55,
      },
    ],
  },
  {
    id: 'zero-coal-capstone',
    index: 3,
    badge: 'S4',
    name: 'Zero-Coal Capstone',
    subtitle: 'Retire all coal plants permanently and power 10M residents on a clean grid.',
    peakDemandMW: 13600,
    demandProfile: DEMAND_HEATWAVE,
    solarProfile: SOLAR_STANDARD,
    windProfile: WIND_STANDARD,
    budgetCapLcoe: 0.112,
    carbonTargetPct: 95,
    hydroReserves: 3,
    initialConfig: {
      solar: 8600,
      wind: 5800,
      hydro: 2600,
      nuclear: 3800,
      coal: 0,
      batteryMWh: 14000,
    },
    bounds: {
      solar: { min: 0, max: 20000, step: 200 },
      wind: { min: 0, max: 15000, step: 200 },
      hydro: { min: 0, max: 3400, step: 200 },
      nuclear: { min: 0, max: 5600, step: 200 },
      coal: { min: 0, max: 0, step: 200 }, // Coal fully retired!
      batteryMWh: { min: 0, max: 48000, step: 1000 },
    },
    events: [
      {
        id: 'storm-front',
        startHour: 14,
        durationHours: 2,
        title: 'Regional Cloud Deck',
        description: 'Dense cloud deck cuts Solar 45% at 14:00–15:00.',
        solarMultiplier: 0.55,
      },
      {
        id: 'capstone-dusk-crisis',
        startHour: 18,
        durationHours: 2,
        title: 'Dusk Intermittency Crisis',
        description: 'Wind drops 40% while demand surges +750 MW! Stabilize the grid!',
        windMultiplier: 0.6,
        demandBonusMW: 750,
      },
    ],
  },
];

export function getScenarioById(id: string): ScenarioDef {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

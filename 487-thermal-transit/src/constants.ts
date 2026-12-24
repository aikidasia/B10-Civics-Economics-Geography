import { TileType, ToolConfig, ToolId } from './types';

export const GRID_SIZE = 14;
export const TILE_W = 84;
export const TILE_H = 42;

export const STARTING_BUDGET = 2400;

export const GOAL_WALKABILITY = 80;
export const GOAL_TEMP = 31.5;
export const GOAL_EMISSIONS = 35;

export const BASE_AMBIENT_TEMP = 31.0;
export const HEAT_SPIKE_BONUS = 6.5;
export const HEAT_SPIKE_INTERVAL = 36; // seconds of sim time
export const HEAT_SPIKE_DURATION = 11; // seconds
export const BROWNOUT_THRESHOLD = 41.5;
export const SCORCH_THRESHOLD = 40.5;

export const TAX_INTERVAL = 5.0; // seconds per budget tick
export const SUBSIDY_COOLDOWN = 28.0; // seconds
export const SUBSIDY_GRANT = 250;

/** Intrinsic local heat delta (°C) per tile type */
export const TILE_HEAT_OFFSET: Record<TileType, number> = {
  vacant: 1.0,
  road: 5.5,
  parking: 9.2,
  commercial: 4.8,
  residential: 2.6,
  mixed_use: 1.2,
  park: -6.8,
  rail: 0.4,
  station: 0.0,
};

export const TILE_LABELS: Record<TileType, string> = {
  vacant: 'Vacant Urban Lot',
  road: 'Arterial Road',
  parking: 'Paved Parking Lot',
  commercial: 'Commercial Office Block',
  residential: 'Car-Dependent Housing',
  mixed_use: 'Mixed-Use Eco Housing',
  park: 'Permeable Tree Park',
  rail: 'Light-Rail Corridor',
  station: 'Light-Rail Transit Hub',
};

export const TOOLS: ToolConfig[] = [
  {
    id: 'rail',
    name: 'Light Rail',
    shortName: 'Rail',
    cost: 60,
    hotkey: '1',
    description: 'Lay sleek light-rail tracks (works on vacant lots & over roads)',
    accent: '#38bdf8',
  },
  {
    id: 'station',
    name: 'Transit Hub',
    shortName: 'Station',
    cost: 180,
    hotkey: '2',
    description: 'Connect 2+ hubs with rail to launch trams & slash emissions',
    accent: '#2dd4bf',
  },
  {
    id: 'mixed_use',
    name: 'Mixed-Use',
    shortName: 'Housing',
    cost: 140,
    hotkey: '3',
    description: 'Walkable housing + retail; thrives near stations & parks',
    accent: '#fbbf24',
  },
  {
    id: 'park',
    name: 'Tree Park',
    shortName: 'Park',
    cost: 90,
    hotkey: '4',
    description: 'Permeable canopy park; radiates strong cooling to nearby blocks',
    accent: '#4ade80',
  },
  {
    id: 'cool_roof',
    name: 'Cool Roof',
    shortName: 'Cool Roof',
    cost: 75,
    hotkey: '5',
    description: 'Reflective solar roof retrofit (-5.5°C & prevents brownouts)',
    accent: '#e2e8f0',
  },
  {
    id: 'demolish',
    name: 'Clear Asphalt',
    shortName: 'Clear',
    cost: 40,
    hotkey: '6',
    description: 'Remove heat-trapping parking lots or clear unwanted tiles',
    accent: '#fb7185',
  },
  {
    id: 'repair',
    name: 'Grid Repair',
    shortName: 'Repair',
    cost: 70,
    hotkey: '7',
    description: 'Restore browned-out buildings or fix scorched rail tracks',
    accent: '#f97316',
  },
];

export const TOOL_MAP: Record<ToolId, ToolConfig> = Object.fromEntries(
  TOOLS.map((t) => [t.id, t])
) as Record<ToolId, ToolConfig>;

/** Maps temperature (°C) to an RGB tuple for the Thermal Infrared Overlay */
export function tempToThermalRGB(temp: number): [number, number, number] {
  // Clamp 22°C -> 48°C
  const t = Math.max(0, Math.min(1, (temp - 22) / 26));
  // 5-stop scientific FLIR palette:
  // 0.00 deep blue (#1d4ed8) -> 0.28 teal/green (#10b981) -> 0.52 warm yellow (#facc15)
  // -> 0.76 hot orange-red (#f97316) -> 1.00 intense magenta-red (#f43f5e / #ff2a85)
  const stops: [number, number, number, number][] = [
    [0.0, 29, 78, 216],
    [0.26, 16, 185, 129],
    [0.50, 250, 204, 21],
    [0.74, 249, 115, 22],
    [0.92, 239, 68, 68],
    [1.0, 255, 45, 145],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const f = (t - a[0]) / (b[0] - a[0]);
      return [
        Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f),
        Math.round(a[3] + (b[3] - a[3]) * f),
      ];
    }
  }
  return [255, 45, 145];
}

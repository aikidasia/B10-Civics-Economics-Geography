import type { LonLat, ProjectionId } from '../types';

export interface MatchMission {
  id: string;
  title: string;
  brief: string;
  answer: ProjectionId;
  explanation: string;
  points: number;
}

export interface DeliveryRoute {
  id: string;
  name: string;
  fromName: string;
  toName: string;
  from: LonLat;
  to: LonLat;
  hint: string;
  points: number;
}

export interface SafariTarget {
  id: string;
  projection: ProjectionId;
  prompt: string;
  target: LonLat;
  radiusDeg: number;
  revealNote: string;
  points: number;
}

export const MATCH_MISSIONS: MatchMission[] = [
  {
    id: 'nav-clipper',
    title: 'Ocean Navigation Chart',
    brief: 'A maritime fleet needs a chart where any constant compass bearing plots as a straight line across the ocean.',
    answer: 'mercator',
    explanation: 'Mercator is conformal and turns every constant compass bearing (rhumb line) into a straight ruler line!',
    points: 150,
  },
  {
    id: 'climate-area',
    title: 'Global Area & Demographics',
    brief: 'Museum demographers want to compare forest cover and population density across Africa, Europe, and Greenland with zero area inflation.',
    answer: 'gall-peters',
    explanation: 'Gall-Peters is strictly equal-area: every square centimeter on the map represents the exact same km² on Earth.',
    points: 150,
  },
  {
    id: 'atlas-wall',
    title: 'Balanced World Atlas Wall',
    brief: 'Curators need a visually pleasing wall map for students that avoids extreme polar inflation and avoids stretched equatorial continents.',
    answer: 'robinson',
    explanation: 'Robinson compromises gently between shape and area distortion, making it the classic world atlas projection.',
    points: 150,
  },
];

export const DELIVERY_ROUTES: DeliveryRoute[] = [
  {
    id: 'lisbon-ny',
    name: 'Transatlantic Clipper',
    fromName: 'Lisbon',
    toName: 'New York',
    from: { lon: -9, lat: 39 },
    to: { lon: -74, lat: 41 },
    hint: 'Switch to Mercator so your constant compass bearing sails straight into New York!',
    points: 200,
  },
  {
    id: 'capetown-rio',
    name: 'South Atlantic Crossing',
    fromName: 'Cape Town',
    toName: 'Rio de Janeiro',
    from: { lon: 18, lat: -34 },
    to: { lon: -43, lat: -23 },
    hint: 'On Mercator, a straight course holds a steady compass heading across the South Atlantic.',
    points: 200,
  },
  {
    id: 'tokyo-sf',
    name: 'Pacific Trade Run',
    fromName: 'Tokyo',
    toName: 'San Francisco',
    from: { lon: 140, lat: 36 },
    to: { lon: -122, lat: 38 },
    hint: 'Notice how Gall-Peters & Robinson warp straight lines—select Mercator and lock the heading!',
    points: 200,
  },
];

export const SAFARI_TARGETS: SafariTarget[] = [
  {
    id: 'safari-greenland',
    projection: 'mercator',
    prompt: 'Mercator Trap: Scan & click the high-latitude island inflated to ~14× its true size relative to the Equator!',
    target: { lon: -42, lat: 72 },
    radiusDeg: 22,
    revealNote: 'Greenland at 72°N is inflated ~10–14× on Mercator! Its Tissot circle balloons dramatically.',
    points: 175,
  },
  {
    id: 'safari-equator-gp',
    projection: 'gall-peters',
    prompt: 'Gall-Peters Stretch: Scan & click the equatorial continent stretched vertically like taffy (while keeping true area)!',
    target: { lon: 18, lat: 2 },
    radiusDeg: 26,
    revealNote: 'At the Equator, Gall-Peters stretches landmasses 2× vertically and squeezes them horizontally to preserve exact area.',
    points: 175,
  },
  {
    id: 'safari-alaska',
    projection: 'mercator',
    prompt: 'Sub-Polar Illusion: Scan & click the North American peninsula inflated ~5× so it looks larger than Mexico!',
    target: { lon: -152, lat: 64 },
    radiusDeg: 22,
    revealNote: 'Alaska (64°N) is inflated ~5× on Mercator—yet Mexico is actually larger in real square kilometers!',
    points: 175,
  },
];

import * as THREE from 'three';
import type { DispatchOutcome, LatLon, Mission, RescueHub } from './types.js';

export const GLOBE_RADIUS = 5.0;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Converts (lat, lon) in degrees to a 3D point on a sphere of given radius.
 * Matches Three.js SphereGeometry equirectangular UV mapping exactly:
 *   u = (lon + 180) / 360, v = (lat + 90) / 180
 *   x =  R * cos(lat) * cos(lon)
 *   y =  R * sin(lat)
 *   z = -R * cos(lat) * sin(lon)
 */
export function latLonToVec3(lat: number, lon: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const latR = lat * DEG2RAD;
  const lonR = lon * DEG2RAD;
  const cosLat = Math.cos(latR);
  return new THREE.Vector3(
    radius * cosLat * Math.cos(lonR),
    radius * Math.sin(latR),
    -radius * cosLat * Math.sin(lonR)
  );
}

/**
 * Inverse of latLonToVec3: converts any 3D point on/near the globe to (lat, lon) in degrees.
 */
export function vec3ToLatLon(v: THREE.Vector3): LatLon {
  const len = v.length();
  if (len < 1e-6) return { lat: 0, lon: 0 };
  const lat = Math.asin(THREE.MathUtils.clamp(v.y / len, -1, 1)) * RAD2DEG;
  const lon = Math.atan2(-v.z, v.x) * RAD2DEG;
  return { lat, lon };
}

/**
 * Great-circle angular distance in degrees between two lat/lon points.
 */
export function greatCircleDistanceDeg(a: LatLon, b: LatLon): number {
  const va = latLonToVec3(a.lat, a.lon, 1);
  const vb = latLonToVec3(b.lat, b.lon, 1);
  const dot = THREE.MathUtils.clamp(va.dot(vb), -1, 1);
  return Math.acos(dot) * RAD2DEG;
}

/**
 * Generates elevated great-circle arc points between two coordinates.
 */
export function greatCircleArcPoints(
  from: LatLon,
  to: LatLon,
  segments = 48,
  baseRadius = GLOBE_RADIUS + 0.06,
  maxLift = 1.15
): THREE.Vector3[] {
  const va = latLonToVec3(from.lat, from.lon, 1).normalize();
  const vb = latLonToVec3(to.lat, to.lon, 1).normalize();
  const omega = Math.acos(THREE.MathUtils.clamp(va.dot(vb), -1, 1));
  const sinOmega = Math.sin(omega);
  const lift = Math.min(maxLift, 0.25 + (omega / Math.PI) * maxLift);

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let dir: THREE.Vector3;
    if (sinOmega < 1e-4) {
      dir = va.clone().lerp(vb, t).normalize();
    } else {
      const s0 = Math.sin((1 - t) * omega) / sinOmega;
      const s1 = Math.sin(t * omega) / sinOmega;
      dir = va.clone().multiplyScalar(s0).addScaledVector(vb, s1).normalize();
    }
    const altitude = baseRadius + Math.sin(Math.PI * t) * lift;
    pts.push(dir.multiplyScalar(altitude));
  }
  return pts;
}

export function formatLat(lat: number): string {
  const rounded = Math.round(Math.abs(lat));
  if (rounded === 0) return '0° EQ';
  return `${rounded}° ${lat >= 0 ? 'N' : 'S'}`;
}

export function formatLon(lon: number): string {
  const rounded = Math.round(Math.abs(lon));
  if (rounded === 0) return '0° PM';
  if (rounded === 180) return '180°';
  return `${rounded}° ${lon >= 0 ? 'E' : 'W'}`;
}

export function formatCoords(lat: number, lon: number): string {
  const la = Math.round(Math.abs(lat));
  const lo = Math.round(Math.abs(lon));
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${la}° ${ns}, ${lo}° ${ew}`;
}

export function findNearestHub(target: LatLon): RescueHub {
  let best = RESCUE_HUBS[0];
  let bestDist = Infinity;
  for (const hub of RESCUE_HUBS) {
    const d = greatCircleDistanceDeg(hub, target);
    if (d < bestDist) {
      bestDist = d;
      best = hub;
    }
  }
  return best;
}

/**
 * Evaluates a player's pinned coordinate against the mission target and
 * detects N/S or E/W hemisphere swaps for clear educational feedback.
 */
export function evaluateDispatch(
  pin: LatLon,
  mission: Mission,
  streak: number
): DispatchOutcome {
  const dist = greatCircleDistanceDeg(pin, { lat: mission.lat, lon: mission.lon });
  const targetN = mission.lat >= 0;
  const targetE = mission.lon >= 0;
  const pinN = pin.lat >= 0;
  const pinE = pin.lon >= 0;

  const latMeaningful = Math.abs(mission.lat) >= 6;
  const lonMeaningful = Math.abs(mission.lon) >= 6 && Math.abs(mission.lon) <= 174;

  const swappedNS = latMeaningful && targetN !== pinN;
  const swappedEW = lonMeaningful && targetE !== pinE;

  if (dist <= mission.toleranceDeg && !swappedNS && !swappedEW) {
    const precisionBonus = Math.round(Math.max(0, 1 - dist / mission.toleranceDeg) * 50);
    const streakBonus = Math.min(streak, 6) * 25;
    const points = 100 + precisionBonus + streakBonus;
    const fuelDelta = streak >= 2 ? 5 : 0;
    const tag = dist <= 3.5 ? 'PINPOINT RESCUE!' : 'TARGET RESCUED!';
    return {
      success: true,
      distanceDeg: dist,
      swappedNS: false,
      swappedEW: false,
      pointsAwarded: points,
      fuelDelta,
      message: `${tag} +${points} pts${fuelDelta > 0 ? ' (+5% Fuel)' : ''}`,
    };
  }

  const fuelPenalty = mission.id === 1 ? -20 : -25;
  let message = '';
  if (swappedNS && swappedEW) {
    message = `WRONG HEMISPHERES! Sent to ${pinN ? 'North' : 'South'}/${pinE ? 'East' : 'West'} instead of ${targetN ? 'North' : 'South'}/${targetE ? 'East' : 'West'} (${fuelPenalty}% Fuel)`;
  } else if (swappedNS) {
    message = `WRONG HEMISPHERE! Sent ${pinN ? 'NORTH' : 'SOUTH'} of Equator instead of ${targetN ? 'NORTH' : 'SOUTH'} (${fuelPenalty}% Fuel)`;
  } else if (swappedEW) {
    message = `WRONG HEMISPHERE! Sent ${pinE ? 'EAST' : 'WEST'} of Prime Meridian instead of ${targetE ? 'EAST' : 'WEST'} (${fuelPenalty}% Fuel)`;
  } else {
    message = `OFF TARGET by ${Math.round(dist)}° — Check the grid lines and re-pin (${fuelPenalty}% Fuel)`;
  }

  return {
    success: false,
    distanceDeg: dist,
    swappedNS,
    swappedEW,
    pointsAwarded: 0,
    fuelDelta: fuelPenalty,
    message,
  };
}

export const RESCUE_HUBS: RescueHub[] = [
  { id: 'azores', name: 'Azores Base', lat: 38, lon: -27 },
  { id: 'singapore', name: 'Singapore Hub', lat: 2, lon: 104 },
  { id: 'honolulu', name: 'Pacific Base', lat: 21, lon: -158 },
  { id: 'capetown', name: 'Cape Station', lat: -34, lon: 18 },
  { id: 'auckland', name: 'Tasman Base', lat: -37, lon: 175 },
  { id: 'reykjavik', name: 'Arctic Base', lat: 64, lon: -22 },
];

interface MissionTemplate {
  vessel: string;
  region: string;
  lat: number;
  lon: number;
  maritime: boolean;
  tutorialHint?: string;
}

const CURATED_MISSIONS: MissionTemplate[] = [
  // Call 1: Gentle intro near Equator & Prime Meridian
  {
    vessel: 'Weather Balloon',
    region: 'West African Coast',
    lat: 15,
    lon: 15,
    maritime: false,
    tutorialHint: 'Trace 15° North of the gold Equator, then 15° East of the rose Prime Meridian.',
  },
  // Call 2: North-West hemisphere
  {
    vessel: 'Research Plane',
    region: 'North Atlantic',
    lat: 30,
    lon: -45,
    maritime: false,
    tutorialHint: 'North of the Equator, West (left) of the Prime Meridian.',
  },
  // Call 3: South-East hemisphere
  {
    vessel: 'Cargo Vessel',
    region: 'Indian Ocean',
    lat: -30,
    lon: 90,
    maritime: true,
  },
  // Call 4: South-West hemisphere
  {
    vessel: 'Sailing Yacht',
    region: 'South Atlantic',
    lat: -23,
    lon: -43,
    maritime: true,
  },
  // Call 5: Classic prompt coordinates (Tokyo Bay)
  {
    vessel: 'Cargo Vessel',
    region: 'Tokyo Bay Approach',
    lat: 35,
    lon: 139,
    maritime: true,
  },
  // Call 6: Andaman Sea (from prompt)
  {
    vessel: 'Fishing Trawler',
    region: 'Andaman Sea',
    lat: 16,
    lon: 96,
    maritime: true,
  },
  // Call 7: Pacific Coast NW
  {
    vessel: 'Survey Seaplane',
    region: 'Eastern Pacific',
    lat: 38,
    lon: -122,
    maritime: false,
  },
  // Call 8: Sydney / Tasman Sea SE
  {
    vessel: 'Catamaran',
    region: 'Tasman Sea',
    lat: -34,
    lon: 151,
    maritime: true,
  },
  // Call 9: Peru Trench SW
  {
    vessel: 'Ocean Buoy Tender',
    region: 'Southeast Pacific',
    lat: -12,
    lon: -77,
    maritime: true,
  },
  // Call 10: Cape of Good Hope SE
  {
    vessel: 'Container Ship',
    region: 'Cape Agulhas',
    lat: -35,
    lon: 20,
    maritime: true,
  },
  // Call 11: Mid-Pacific NW
  {
    vessel: 'Charter Seaplane',
    region: 'Central Pacific',
    lat: 21,
    lon: -158,
    maritime: false,
  },
  // Call 12: North Atlantic High Lat
  {
    vessel: 'Icebreaker Support',
    region: 'Denmark Strait',
    lat: 60,
    lon: -30,
    maritime: true,
  },
  // Call 13: Arabian Sea NE
  {
    vessel: 'Supply Tanker',
    region: 'Arabian Sea',
    lat: 18,
    lon: 65,
    maritime: true,
  },
  // Call 14: Southern Ocean SW
  {
    vessel: 'Expedition Craft',
    region: 'Drake Passage',
    lat: -54,
    lon: -66,
    maritime: true,
  },
];

export function createMission(callNumber: number): Mission {
  let tpl: MissionTemplate;
  if (callNumber <= CURATED_MISSIONS.length) {
    tpl = CURATED_MISSIONS[callNumber - 1];
  } else {
    // Endless procedural shifts across all 4 hemispheres
    const idx = (callNumber - 1) % CURATED_MISSIONS.length;
    const base = CURATED_MISSIONS[idx];
    const jitterLat = ((callNumber * 17) % 15) - 7;
    const jitterLon = ((callNumber * 29) % 21) - 10;
    tpl = {
      ...base,
      lat: THREE.MathUtils.clamp(base.lat + jitterLat, -65, 65),
      lon: THREE.MathUtils.clamp(base.lon + jitterLon, -165, 165),
      tutorialHint: undefined,
    };
  }

  // Gentle tolerance on Call 1-2, tightening gradually
  const toleranceDeg = callNumber === 1 ? 12 : callNumber <= 3 ? 10 : callNumber <= 6 ? 8.5 : 7.5;
  const hasFog = callNumber >= 4 && callNumber % 2 === 0;
  const hasCurrent = callNumber >= 5 && tpl.maritime && callNumber % 2 === 1;

  // Gentle ocean current drift (about 0.35 deg/sec after initial grace window)
  const driftSignLat = callNumber % 4 < 2 ? 1 : -1;
  const driftSignLon = callNumber % 3 === 0 ? -1 : 1;

  return {
    id: callNumber,
    callsign: `SAR-${String(callNumber).padStart(2, '0')}`,
    vessel: `${tpl.vessel} — ${tpl.region}`,
    region: tpl.region,
    lat: tpl.lat,
    lon: tpl.lon,
    baseLat: tpl.lat,
    baseLon: tpl.lon,
    toleranceDeg,
    hasFog,
    hasCurrent,
    driftLatPerSec: hasCurrent ? driftSignLat * 0.28 : 0,
    driftLonPerSec: hasCurrent ? driftSignLon * 0.36 : 0,
    tutorialHint: tpl.tutorialHint,
  };
}

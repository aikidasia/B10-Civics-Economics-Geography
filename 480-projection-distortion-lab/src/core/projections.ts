import type { LonLat, Point2D, ProjectionId, ProjectionMeta, TissotData } from '../types';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const MAX_MERCATOR_LAT = 80; // Clean visual bounds for Mercator poles

// Arthur H. Robinson (1974) standard lookup table (0° to 90° in 5° steps)
const ROBINSON_PLEN = [
  1.0000, 0.9986, 0.9954, 0.9900, 0.9822, 0.9730, 0.9600,
  0.9427, 0.9216, 0.8962, 0.8679, 0.8350, 0.7986, 0.7597,
  0.7186, 0.6732, 0.6213, 0.5722, 0.5322,
];

const ROBINSON_PDFE = [
  0.0000, 0.0620, 0.1240, 0.1860, 0.2480, 0.3100, 0.3720,
  0.4340, 0.4958, 0.5571, 0.6176, 0.6769, 0.7346, 0.7903,
  0.8435, 0.8936, 0.9394, 0.9761, 1.0000,
];

function sampleRobinson(absLatDeg: number): { plen: number; pdfe: number } {
  const clamped = Math.max(0, Math.min(90, absLatDeg));
  const idx = clamped / 5;
  const i0 = Math.min(17, Math.floor(idx));
  const t = idx - i0;
  const plen = ROBINSON_PLEN[i0] + (ROBINSON_PLEN[i0 + 1] - ROBINSON_PLEN[i0]) * t;
  const pdfe = ROBINSON_PDFE[i0] + (ROBINSON_PDFE[i0 + 1] - ROBINSON_PDFE[i0]) * t;
  return { plen, pdfe };
}

export const PROJECTION_META: Record<ProjectionId, ProjectionMeta> = {
  mercator: {
    id: 'mercator',
    name: 'Mercator',
    year: '1569',
    badges: [
      { label: 'Compass ✓', kind: 'ok' },
      { label: 'Shape ✓', kind: 'ok' },
      { label: 'Area ✕', kind: 'warn' },
    ],
    note: 'Preserves local shapes and turns constant compass bearings into straight lines—ideal for ocean navigation—but inflates polar landmass area by sec²(lat).',
    bestFor: 'Ocean navigation & constant compass bearings',
  },
  robinson: {
    id: 'robinson',
    name: 'Robinson',
    year: '1963',
    badges: [
      { label: 'Balanced ✓', kind: 'mid' },
      { label: 'Area ~', kind: 'mid' },
      { label: 'Shape ~', kind: 'mid' },
    ],
    note: 'A pseudocylindrical compromise: it preserves neither exact area nor exact angles, but keeps distortion moderate across the whole globe for readable world atlases.',
    bestFor: 'General-purpose world atlases & thematic maps',
  },
  'gall-peters': {
    id: 'gall-peters',
    name: 'Gall-Peters',
    year: '1855 / 1973',
    badges: [
      { label: 'Area ✓', kind: 'ok' },
      { label: 'Shape ✕', kind: 'warn' },
      { label: 'Compass ✕', kind: 'warn' },
    ],
    note: 'Strictly equal-area everywhere: every country appears in true proportion! The trade-off is vertical stretching near the Equator and horizontal squashing near the poles.',
    bestFor: 'Global demographic, climate & area comparisons',
  },
};

/**
 * Projects (lon, lat) in degrees to normalized drafting-table coordinates:
 * x in [-1, 1], y in approximately [-0.65, 0.65] (positive y = North).
 */
export function projectLonLat(lonDeg: number, latDeg: number, proj: ProjectionId): Point2D {
  const lon = Math.max(-180, Math.min(180, lonDeg));
  const lat = Math.max(-89.5, Math.min(89.5, latDeg));
  const lam = lon * DEG2RAD;

  if (proj === 'mercator') {
    const clampedLat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
    const phi = clampedLat * DEG2RAD;
    const x = lam / Math.PI; // [-1, 1]
    // True Mercator y = ln(tan(pi/4 + phi/2)) / pi
    // Scale slightly so 80° fits nicely within [-0.72, 0.72]
    const rawY = Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI;
    const maxRaw = Math.log(Math.tan(Math.PI / 4 + (MAX_MERCATOR_LAT * DEG2RAD) / 2)) / Math.PI;
    const y = (rawY / maxRaw) * 0.66;
    return { x, y };
  }

  if (proj === 'robinson') {
    const { plen, pdfe } = sampleRobinson(Math.abs(lat));
    const sign = lat < 0 ? -1 : 1;
    // Standard Robinson aspect ratio: width = 2 * 0.8487 * pi, height = 2 * 1.3523 -> H/W ≈ 0.5072
    const x = (lon / 180) * plen;
    const y = sign * pdfe * 0.5072;
    return { x, y };
  }

  // Gall-Peters (Cylindrical Equal-Area with standard parallels at 45°N/S)
  // Standard aspect ratio: W / H = pi / 2 ≈ 1.5708 -> H / W = 2 / pi ≈ 0.6366
  const phi = lat * DEG2RAD;
  const x = lon / 180; // [-1, 1]
  const y = Math.sin(phi) * (2 / Math.PI); // [-0.6366, 0.6366]
  return { x, y };
}

/**
 * Inverse projection from normalized map coords (x, y) back to (lon, lat) in degrees.
 * Returns null if outside the projected Earth boundary (e.g. Robinson corners).
 */
export function unprojectXY(x: number, y: number, proj: ProjectionId): LonLat | null {
  if (proj === 'mercator') {
    if (Math.abs(x) > 1.02 || Math.abs(y) > 0.68) return null;
    const maxRaw = Math.log(Math.tan(Math.PI / 4 + (MAX_MERCATOR_LAT * DEG2RAD) / 2)) / Math.PI;
    const rawY = (Math.max(-0.66, Math.min(0.66, y)) / 0.66) * maxRaw;
    const phi = 2 * Math.atan(Math.exp(rawY * Math.PI)) - Math.PI / 2;
    return {
      lon: Math.max(-180, Math.min(180, x * 180)),
      lat: Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, phi * RAD2DEG)),
    };
  }

  if (proj === 'gall-peters') {
    if (Math.abs(x) > 1.02 || Math.abs(y) > 0.65) return null;
    const sinPhi = Math.max(-1, Math.min(1, y / (2 / Math.PI)));
    return {
      lon: Math.max(-180, Math.min(180, x * 180)),
      lat: Math.asin(sinPhi) * RAD2DEG,
    };
  }

  // Robinson inverse via binary search on latitude
  const absY = Math.abs(y);
  if (absY > 0.515) return null;
  const targetPdfe = Math.min(1, absY / 0.5072);
  let lo = 0;
  let hi = 90;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    if (sampleRobinson(mid).pdfe < targetPdfe) lo = mid;
    else hi = mid;
  }
  const absLat = (lo + hi) * 0.5;
  const { plen } = sampleRobinson(absLat);
  if (Math.abs(x) > plen + 0.02) return null;
  const lon = Math.max(-180, Math.min(180, (x / plen) * 180));
  const lat = y < 0 ? -absLat : absLat;
  return { lon, lat };
}

/**
 * Exact theoretical area distortion multiplier at a given latitude
 * relative to an equal-area baseline at the Equator (1.0 = true area).
 */
export function getAreaDistortionAtLat(latDeg: number, proj: ProjectionId): number {
  const absLat = Math.min(80, Math.abs(latDeg));
  const phi = absLat * DEG2RAD;
  if (proj === 'mercator') {
    const c = Math.cos(phi);
    return 1 / Math.max(0.02, c * c);
  }
  if (proj === 'gall-peters') {
    return 1.0; // Equal-area everywhere!
  }
  // Robinson: compute numerically from Jacobian relative to Equator
  const t0 = computeTissot(0, 0, 'robinson');
  const t1 = computeTissot(0, absLat, 'robinson');
  return t1.areaScale / Math.max(1e-5, t0.areaScale);
}

/**
 * Computes exact Tissot's Indicatrix ellipse parameters at (lonDeg, latDeg)
 * via numerical Jacobian of the projection wrt true spherical arc-length (cos(phi) dLam, dPhi).
 */
export function computeTissot(lonDeg: number, latDeg: number, proj: ProjectionId): TissotData {
  const eps = 0.25; // degrees
  const phi = latDeg * DEG2RAD;
  const cosPhi = Math.max(0.08, Math.cos(phi));

  const pC = projectLonLat(lonDeg, latDeg, proj);
  const pE = projectLonLat(lonDeg + eps, latDeg, proj);
  const pW = projectLonLat(lonDeg - eps, latDeg, proj);
  const pN = projectLonLat(lonDeg, Math.min(82, latDeg + eps), proj);
  const pS = projectLonLat(lonDeg, Math.max(-82, latDeg - eps), proj);

  const dLamRad = 2 * eps * DEG2RAD;
  const dPhiRad = (Math.min(82, latDeg + eps) - Math.max(-82, latDeg - eps)) * DEG2RAD;

  // Jacobian columns wrt unit spherical tangent vectors (east = cos(phi) dLam, north = dPhi)
  const j11 = (pE.x - pW.x) / (dLamRad * cosPhi);
  const j21 = (pE.y - pW.y) / (dLamRad * cosPhi);
  const j12 = (pN.x - pS.x) / Math.max(1e-5, dPhiRad);
  const j22 = (pN.y - pS.y) / Math.max(1e-5, dPhiRad);

  // SVD of 2x2 matrix J -> J * J^T = [[A, B], [B, C]]
  const A = j11 * j11 + j12 * j12;
  const B = j11 * j21 + j12 * j22;
  const C = j21 * j21 + j22 * j22;

  const trace = A + C;
  const diff = A - C;
  const disc = Math.sqrt(Math.max(0, diff * diff + 4 * B * B));

  const eig1 = Math.max(1e-6, 0.5 * (trace + disc));
  const eig2 = Math.max(1e-6, 0.5 * (trace - disc));

  const a = Math.sqrt(eig1);
  const b = Math.sqrt(eig2);
  const angleRad = 0.5 * Math.atan2(2 * B, diff);

  // Normalize scale relative to Equator Mercator scale (1 / pi)
  const baseScale = 1 / Math.PI;
  const normA = a / baseScale;
  const normB = b / baseScale;

  // Exact area scale relative to unit sphere (normalized to 1.0 at standard parallels / equator)
  let areaScale = normA * normB;
  if (proj === 'gall-peters') {
    areaScale = 1.0;
  } else if (proj === 'mercator') {
    const c = Math.cos(phi);
    areaScale = 1 / Math.max(0.02, c * c);
  } else {
    // Normalize Robinson area scale so 0° lat ≈ 1.0
    areaScale = (normA * normB) / 0.855;
  }

  return {
    lon: lonDeg,
    lat: latDeg,
    x: pC.x,
    y: pC.y,
    semiMajor: normA,
    semiMinor: normB,
    angleRad,
    areaScale,
    shapeRatio: normA / Math.max(1e-5, normB),
  };
}

/**
 * Converts (lon, lat) degrees to a unit 3D sphere vector (x, y, z)
 * where y is North Pole, +z is prime meridian (lon=0), +x is 90°E.
 */
export function lonLatToSphere3D(lonDeg: number, latDeg: number, radius = 1): [number, number, number] {
  const phi = latDeg * DEG2RAD;
  const lam = lonDeg * DEG2RAD;
  const cosPhi = Math.cos(phi);
  return [
    radius * cosPhi * Math.sin(lam),
    radius * Math.sin(phi),
    radius * cosPhi * Math.cos(lam),
  ];
}

/**
 * Rotates a country polygon on the true 3D sphere from its home centroid (fromLon, fromLat)
 * to a target (toLon, toLat) while preserving true spherical area & shape!
 */
export function relocateRingOnSphere(
  ring: LonLat[],
  fromLon: number,
  fromLat: number,
  toLon: number,
  toLat: number
): LonLat[] {
  const lat0 = fromLat * DEG2RAD;
  const lat1 = toLat * DEG2RAD;
  const dLat = lat1 - lat0;
  const cosD = Math.cos(dLat);
  const sinD = Math.sin(dLat);

  return ring.map((pt) => {
    // 1. Shift longitude so home centroid lies on the prime meridian (lon = 0)
    const relLon = (pt.lon - fromLon) * DEG2RAD;
    const phi = pt.lat * DEG2RAD;
    const cosPhi = Math.cos(phi);

    // 3D point on unit sphere (z = prime meridian, y = north, x = east)
    const x = cosPhi * Math.sin(relLon);
    const y = Math.sin(phi);
    const z = cosPhi * Math.cos(relLon);

    // 2. Rotate around X-axis by dLat (shifts prime meridian point from lat0 -> lat1)
    const y2 = y * cosD + z * sinD;
    const z2 = -y * sinD + z * cosD;

    // 3. Convert back to (lon, lat) and shift to toLon
    const newLat = Math.asin(Math.max(-1, Math.min(1, y2))) * RAD2DEG;
    let newLon = Math.atan2(x, z2) * RAD2DEG + toLon;
    // Wrap softly into [-180, 180]
    while (newLon > 180) newLon -= 360;
    while (newLon < -180) newLon += 360;

    return {
      lon: newLon,
      lat: Math.max(-79, Math.min(79, newLat)),
    };
  });
}

/**
 * Computes exact constant-compass bearing (rhumb line / loxodrome) in degrees (0°=N, 90°=E)
 * from point A to point B on the Earth.
 */
export function computeRhumbBearing(a: LonLat, b: LonLat): number {
  const phi1 = a.lat * DEG2RAD;
  const phi2 = b.lat * DEG2RAD;
  let dLam = (b.lon - a.lon) * DEG2RAD;
  if (Math.abs(dLam) > Math.PI) {
    dLam = dLam > 0 ? -(2 * Math.PI - dLam) : 2 * Math.PI + dLam;
  }
  const dPsi = Math.log(Math.tan(Math.PI / 4 + phi2 / 2) / Math.tan(Math.PI / 4 + phi1 / 2));
  const brng = Math.atan2(dLam, dPsi) * RAD2DEG;
  return (brng + 360) % 360;
}

/**
 * Generates points along a constant-compass rhumb line from A to B (straight on Mercator!).
 */
export function sampleRhumbLine(a: LonLat, b: LonLat, steps = 40): LonLat[] {
  const pts: LonLat[] = [];
  const pA = projectLonLat(a.lon, a.lat, 'mercator');
  const pB = projectLonLat(b.lon, b.lat, 'mercator');
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pA.x + (pB.x - pA.x) * t;
    const y = pA.y + (pB.y - pA.y) * t;
    const ll = unprojectXY(x, y, 'mercator');
    if (ll) pts.push(ll);
  }
  return pts;
}

/**
 * Generates points along a visually straight line on a given projection (which curves in true bearing on non-Mercator maps!).
 */
export function sampleVisualStraightLine(a: LonLat, b: LonLat, proj: ProjectionId, steps = 40): LonLat[] {
  const pts: LonLat[] = [];
  const pA = projectLonLat(a.lon, a.lat, proj);
  const pB = projectLonLat(b.lon, b.lat, proj);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pA.x + (pB.x - pA.x) * t;
    const y = pA.y + (pB.y - pA.y) * t;
    const ll = unprojectXY(x, y, proj);
    if (ll) pts.push(ll);
  }
  return pts;
}

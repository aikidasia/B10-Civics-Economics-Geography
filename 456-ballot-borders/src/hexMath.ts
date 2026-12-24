import type { HexCell } from './types';

/** Pointy-top axial neighbor directions (q, r) */
export const HEX_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

/** Pointy-top hex center in pixel coordinates relative to origin */
export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * ((3 / 2) * r);
  return { x, y };
}

/** Pixel to fractional axial coordinates, then cube-rounded */
export function pixelToAxial(x: number, y: number, size: number): { q: number; r: number } {
  const fq = ((Math.sqrt(3) / 3) * x - (1 / 3) * y) / size;
  const fr = ((2 / 3) * y) / size;
  return cubeRound(fq, fr);
}

function cubeRound(fq: number, fr: number): { q: number; r: number } {
  const fs = -fq - fr;
  let rq = Math.round(fq);
  let rr = Math.round(fr);
  const rs = Math.round(fs);

  const qDiff = Math.abs(rq - fq);
  const rDiff = Math.abs(rr - fr);
  const sDiff = Math.abs(rs - fs);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }
  return { q: rq, r: rr };
}

/**
 * Returns the 6 corner vertices of a pointy-top hex centered at (cx, cy).
 * Vertex i is at angle (60 * i - 30) degrees.
 * Edge between vertex i and vertex (i+1)%6 faces neighbor direction:
 *   dir 0 (+1, 0)  -> right edge       -> vertices 5..0  (angle 0 deg)
 *   dir 1 (+1, -1) -> top-right edge   -> vertices 4..5  (angle -60 deg)
 *   dir 2 (0, -1)  -> top-left edge    -> vertices 3..4  (angle -120 deg)
 *   dir 3 (-1, 0)  -> left edge        -> vertices 2..3  (angle 180 deg)
 *   dir 4 (-1, +1) -> bottom-left edge -> vertices 1..2  (angle 120 deg)
 *   dir 5 (0, +1)  -> bottom-right     -> vertices 0..1  (angle 60 deg)
 */
export function hexCorners(cx: number, cy: number, size: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i + 30);
    pts.push({
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle),
    });
  }
  return pts;
}

/** Maps HEX_DIRS index (0..5) to the pair of corner indices [vA, vB] from hexCorners() */
export const DIR_TO_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [5, 0], // dir 0: (+1, 0) -> angle 0 deg (between +30 and -30/330)
  [4, 5], // dir 1: (+1, -1) -> angle -60 deg (between 270 and 330)
  [3, 4], // dir 2: (0, -1) -> angle -120 deg (between 210 and 270)
  [2, 3], // dir 3: (-1, 0) -> angle 180 deg (between 150 and 210)
  [1, 2], // dir 4: (-1, +1) -> angle 120 deg (between 90 and 150)
  [0, 1], // dir 5: (0, +1) -> angle 60 deg (between 30 and 90)
];

export function buildHexLookup(hexes: HexCell[]): Map<string, HexCell> {
  const map = new Map<string, HexCell>();
  for (const h of hexes) {
    map.set(hexKey(h.q, h.r), h);
  }
  return map;
}

export function getNeighbors(cell: HexCell, lookup: Map<string, HexCell>): HexCell[] {
  const result: HexCell[] = [];
  for (const [dq, dr] of HEX_DIRS) {
    const n = lookup.get(hexKey(cell.q + dq, cell.r + dr));
    if (n) result.push(n);
  }
  return result;
}

/** Count connected components among a subset of hexes using BFS */
export function countConnectedComponents(
  cells: HexCell[],
  lookup: Map<string, HexCell>
): number {
  if (cells.length === 0) return 0;
  const inSet = new Set<string>(cells.map((c) => c.id));
  const visited = new Set<string>();
  let components = 0;

  for (const start of cells) {
    if (visited.has(start.id)) continue;
    components++;
    const queue: HexCell[] = [start];
    visited.add(start.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const [dq, dr] of HEX_DIRS) {
        const nid = hexKey(cur.q + dq, cur.r + dr);
        if (!visited.has(nid) && inSet.has(nid)) {
          visited.add(nid);
          const next = lookup.get(nid);
          if (next) queue.push(next);
        }
      }
    }
  }
  return components;
}

/** Count exposed outer boundary edges of a district cluster */
export function countPerimeterEdges(
  cells: HexCell[],
  districtId: number,
  lookup: Map<string, HexCell>
): number {
  let edges = 0;
  for (const c of cells) {
    for (const [dq, dr] of HEX_DIRS) {
      const neighbor = lookup.get(hexKey(c.q + dq, c.r + dr));
      if (!neighbor || neighbor.district !== districtId) {
        edges++;
      }
    }
  }
  return edges;
}

/**
 * Hex compactness score (0..100).
 * Compares ideal compact perimeter (~6 * sqrt(N) for a hex cluster) against actual exposed edges.
 * A 7-hex rosette has N=7, E=18 -> 6*sqrt(7)/18 = 88.2% -> scaled cleanly to ~96%.
 * A 9-hex straight snake has N=9, E=38 -> 6*sqrt(9)/38 = 47.4% -> warns as too thin!
 */
export function computeHexCompactness(hexCount: number, perimeterEdges: number, contiguous: boolean): number {
  if (hexCount === 0 || perimeterEdges === 0) return 0;
  if (hexCount === 1) return 100;
  // Minimum possible edges for N hexes on a hex grid is approximately 2 * ceil(sqrt(12*N - 3))
  const idealEdges = Math.max(6, 2 * Math.sqrt(12 * hexCount - 3) * 0.92);
  let score = (idealEdges / perimeterEdges) * 100;
  if (!contiguous) {
    score *= 0.65;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

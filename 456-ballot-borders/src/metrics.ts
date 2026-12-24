import {
  buildHexLookup,
  computeHexCompactness,
  countConnectedComponents,
  countPerimeterEdges,
  getNeighbors,
  HEX_DIRS,
  hexKey,
} from './hexMath';
import type {
  DistrictStats,
  GeometryGrade,
  HexCell,
  MapMetrics,
  Party,
  StraightenResult,
} from './types';

export const THIN_COMPACTNESS_THRESHOLD = 62;

export function gradeCompactness(score: number): GeometryGrade {
  if (score >= 86) return 'A';
  if (score >= 74) return 'B';
  if (score >= 62) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

export function evaluateMap(
  hexes: HexCell[],
  numDistricts: number,
  popTolerance: number,
  minCompactness: number,
  maxEfficiencyGap: number
): MapMetrics {
  const lookup = buildHexLookup(hexes);
  let totalPop = 0;
  let stateBlueVotes = 0;
  let stateCoralVotes = 0;
  let assignedHexes = 0;

  const byDistrict: HexCell[][] = Array.from({ length: numDistricts + 1 }, () => []);

  for (const h of hexes) {
    totalPop += h.pop;
    const bVotes = h.pop * h.blueShare;
    const cVotes = h.pop * (1 - h.blueShare);
    stateBlueVotes += bVotes;
    stateCoralVotes += cVotes;
    if (h.district >= 1 && h.district <= numDistricts) {
      assignedHexes++;
      byDistrict[h.district].push(h);
    }
  }

  const idealPop = totalPop / numDistricts;
  const districts: DistrictStats[] = [];
  let blueSeats = 0;
  let coralSeats = 0;
  let tieSeats = 0;

  const thinDistricts: number[] = [];
  const splitDistricts: number[] = [];
  const outOfPopDistricts: number[] = [];

  let wastedBlue = 0;
  let wastedCoral = 0;
  let packingDistricts: string[] = [];

  for (let d = 1; d <= numDistricts; d++) {
    const cells = byDistrict[d];
    let pop = 0;
    let blueVotes = 0;
    let coralVotes = 0;
    let sumQ = 0;
    let sumR = 0;

    for (const c of cells) {
      pop += c.pop;
      blueVotes += c.pop * c.blueShare;
      coralVotes += c.pop * (1 - c.blueShare);
      sumQ += c.q;
      sumR += c.r;
    }

    const popDiffPct = idealPop > 0 ? (pop - idealPop) / idealPop : 0;
    const popValid = cells.length > 0 && Math.abs(popDiffPct) <= popTolerance + 0.0005;
    const blueShare = pop > 0 ? blueVotes / pop : 0.5;

    let winner: Party = 'tie';
    if (pop > 0) {
      if (blueVotes > coralVotes + 0.05) {
        winner = 'blue';
        blueSeats++;
      } else if (coralVotes > blueVotes + 0.05) {
        winner = 'coral';
        coralSeats++;
      } else {
        winner = 'tie';
        tieSeats++;
      }
    }

    // Wasted votes for Efficiency Gap
    if (pop > 0) {
      const half = pop * 0.5;
      if (winner === 'blue') {
        wastedBlue += Math.max(0, blueVotes - half);
        wastedCoral += coralVotes;
        if (blueShare >= 0.72) packingDistricts.push(`D${d} (Blue packed)`);
      } else if (winner === 'coral') {
        wastedCoral += Math.max(0, coralVotes - half);
        wastedBlue += blueVotes;
        if (1 - blueShare >= 0.72) packingDistricts.push(`D${d} (Coral packed)`);
      }
    }

    const componentCount = countConnectedComponents(cells, lookup);
    const contiguous = cells.length > 0 && componentCount === 1;
    const perimeterEdges = countPerimeterEdges(cells, d, lookup);
    const compactness = computeHexCompactness(cells.length, perimeterEdges, contiguous);
    const tooThin = cells.length >= 3 && compactness < THIN_COMPACTNESS_THRESHOLD;

    if (cells.length > 0 && !contiguous) splitDistricts.push(d);
    if (tooThin) thinDistricts.push(d);
    if (!popValid) outOfPopDistricts.push(d);

    districts.push({
      district: d,
      hexCount: cells.length,
      pop,
      idealPop,
      popDiffPct,
      popValid,
      blueVotes,
      coralVotes,
      blueShare,
      winner,
      contiguous,
      componentCount,
      perimeterEdges,
      compactness,
      tooThin,
      centroidQ: cells.length > 0 ? sumQ / cells.length : 0,
      centroidR: cells.length > 0 ? sumR / cells.length : 0,
    });
  }

  const activeDistricts = districts.filter((d) => d.hexCount > 0);
  const avgCompactness =
    activeDistricts.length > 0
      ? Math.round(
          activeDistricts.reduce((acc, d) => acc + d.compactness, 0) / activeDistricts.length
        )
      : 0;
  const minComp =
    activeDistricts.length > 0
      ? Math.min(...activeDistricts.map((d) => d.compactness))
      : 0;

  const assignedPop = districts.reduce((acc, d) => acc + d.pop, 0);
  const rawGap = assignedPop > 0 ? (wastedCoral - wastedBlue) / assignedPop : 0;
  // Positive rawGap means Coral wasted more votes -> favors Blue
  const efficiencyGap = Math.abs(rawGap);
  let efficiencyAdvantage: 'blue' | 'coral' | 'balanced' = 'balanced';
  if (efficiencyGap > 0.06) {
    efficiencyAdvantage = rawGap > 0 ? 'blue' : 'coral';
  }

  let distortionNote = 'Balanced Representation';
  if (assignedHexes < hexes.length) {
    distortionNote = `${hexes.length - assignedHexes} precincts unassigned`;
  } else if (efficiencyGap > maxEfficiencyGap) {
    const favored = efficiencyAdvantage === 'blue' ? 'Blue' : 'Coral';
    if (packingDistricts.length > 0) {
      distortionNote = `Packing & Cracking: ${packingDistricts[0]} favors ${favored}`;
    } else {
      distortionNote = `Cracking Distortion: ${(efficiencyGap * 100).toFixed(1)}% gap favors ${favored}`;
    }
  } else if (packingDistricts.length > 0) {
    distortionNote = `Watch: ${packingDistricts[0]}`;
  }

  const allAssigned = assignedHexes === hexes.length;
  const failReasons: string[] = [];
  if (!allAssigned) {
    failReasons.push(`Assign all ${hexes.length - assignedHexes} remaining precincts.`);
  }
  if (splitDistricts.length > 0) {
    failReasons.push(`District ${splitDistricts.map((d) => `D${d}`).join(', ')} is split into disconnected islands.`);
  }
  if (outOfPopDistricts.length > 0) {
    failReasons.push(
      `Equal population (±${Math.round(popTolerance * 100)}%) failed in ${outOfPopDistricts.map((d) => `D${d}`).join(', ')}.`
    );
  }
  if (avgCompactness < minCompactness || thinDistricts.length > 0) {
    failReasons.push(
      thinDistricts.length > 0
        ? `Geometry too thin in ${thinDistricts.map((d) => `D${d}`).join(', ')} (compactness < ${THIN_COMPACTNESS_THRESHOLD}%).`
        : `Average compactness ${avgCompactness}% is below ${minCompactness}%.`
    );
  }
  if (allAssigned && efficiencyGap > maxEfficiencyGap) {
    failReasons.push(
      `Efficiency gap ${(efficiencyGap * 100).toFixed(1)}% exceeds ${Math.round(maxEfficiencyGap * 100)}% fairness limit.`
    );
  }

  return {
    totalPop,
    idealPop,
    assignedHexes,
    totalHexes: hexes.length,
    stateBlueVotes,
    stateCoralVotes,
    stateBlueShare: totalPop > 0 ? stateBlueVotes / totalPop : 0.5,
    blueSeats,
    coralSeats,
    tieSeats,
    avgCompactness,
    minCompactness: minComp,
    geometryGrade: gradeCompactness(avgCompactness),
    thinDistricts,
    splitDistricts,
    outOfPopDistricts,
    efficiencyGap,
    efficiencyAdvantage,
    distortionNote,
    districts,
    allAssigned,
    canCertify: failReasons.length === 0,
    failReasons,
  };
}

/**
 * Nonpartisan Commission Auto-Straighten:
 * Scans border hexes to find one messy protrusion / jagged arm / split island
 * and reassigns that single hex to an adjacent district if it strictly improves
 * geometric compactness (or heals a split) while maintaining or improving fairness.
 */
export function autoStraightenOneBorder(
  hexes: HexCell[],
  numDistricts: number,
  popTolerance: number,
  minCompactness: number,
  maxEfficiencyGap: number
): StraightenResult {
  const before = evaluateMap(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap);
  const lookup = buildHexLookup(hexes);

  let bestScore = -Infinity;
  let bestMove: { hex: HexCell; from: number; to: number; compDelta: number } | null = null;

  for (const h of hexes) {
    if (h.district === 0) continue;
    const neighbors = getNeighbors(h, lookup);
    let sameNeighbors = 0;
    const adjDistrictCounts = new Map<number, number>();

    for (const n of neighbors) {
      if (n.district === h.district) {
        sameNeighbors++;
      } else if (n.district > 0) {
        adjDistrictCounts.set(n.district, (adjDistrictCounts.get(n.district) ?? 0) + 1);
      }
    }

    // Only consider border hexes with at least one neighboring district
    if (adjDistrictCounts.size === 0) continue;

    // Protrusions (0, 1, or 2 same-district neighbors) are prime candidates
    const fromDistrict = h.district;
    const fromStats = before.districts[fromDistrict - 1];
    if (fromStats.hexCount <= 2) continue;

    for (const [toDistrict, sharedCount] of adjDistrictCounts.entries()) {
      // Must gain adjacency or heal a protrusion/split
      if (sharedCount < sameNeighbors && before.splitDistricts.length === 0 && before.efficiencyGap <= maxEfficiencyGap) {
        continue;
      }

      // Tentatively apply move
      h.district = toDistrict;
      const after = evaluateMap(hexes, numDistricts, popTolerance, minCompactness, maxEfficiencyGap);
      h.district = fromDistrict;

      // Never create a new disconnected split
      if (after.splitDistricts.length > before.splitDistricts.length) continue;

      const splitBonus = (before.splitDistricts.length - after.splitDistricts.length) * 40;
      const compDelta = after.avgCompactness - before.avgCompactness;
      const minCompDelta = after.minCompactness - before.minCompactness;
      const gapDelta = (before.efficiencyGap - after.efficiencyGap) * 60;
      const popErrBefore = before.districts.reduce((a, d) => a + Math.abs(d.popDiffPct), 0);
      const popErrAfter = after.districts.reduce((a, d) => a + Math.abs(d.popDiffPct), 0);
      const popBonus = (popErrBefore - popErrAfter) * 35;
      const protrusionBonus = sameNeighbors <= 1 ? 14 : sameNeighbors === 2 ? 6 : 0;

      const totalScore = splitBonus + compDelta * 2.4 + minCompDelta * 1.4 + gapDelta + popBonus + protrusionBonus;

      if (totalScore > 1.5 && totalScore > bestScore) {
        bestScore = totalScore;
        bestMove = { hex: h, from: fromDistrict, to: toDistrict, compDelta };
      }
    }
  }

  if (!bestMove) {
    // Fallback: check if any unassigned hex borders a single district and can be snapped cleanly
    for (const h of hexes) {
      if (h.district !== 0) continue;
      const neighbors = getNeighbors(h, lookup).filter((n) => n.district > 0);
      if (neighbors.length > 0) {
        const target = neighbors[0].district;
        h.district = target;
        h.straightenFlash = 1.6;
        return {
          applied: true,
          hexId: h.id,
          q: h.q,
          r: h.r,
          fromDistrict: 0,
          toDistrict: target,
          compactnessDelta: 0,
          message: `Commission filled gap hex (${h.q},${h.r}) into D${target}.`,
        };
      }
    }
    return {
      applied: false,
      hexId: '',
      q: 0,
      r: 0,
      fromDistrict: 0,
      toDistrict: 0,
      compactnessDelta: 0,
      message: 'Borders are already locally compact — try balancing population or efficiency gap.',
    };
  }

  bestMove.hex.district = bestMove.to;
  bestMove.hex.straightenFlash = 1.8;

  const deltaLabel =
    bestMove.compDelta > 0
      ? ` (+${bestMove.compDelta}% compactness)`
      : bestMove.compDelta === 0
      ? ' (smoothed border)'
      : ' (improved balance)';

  return {
    applied: true,
    hexId: bestMove.hex.id,
    q: bestMove.hex.q,
    r: bestMove.hex.r,
    fromDistrict: bestMove.from,
    toDistrict: bestMove.to,
    compactnessDelta: bestMove.compDelta,
    message: `Commission straightened hex (${bestMove.hex.q},${bestMove.hex.r}): D${bestMove.from} → D${bestMove.to}${deltaLabel}.`,
  };
}

/** Counts how many edges of a single hex touch a different district (for subtle protrusion cues) */
export function countExposedEdgesForHex(cell: HexCell, lookup: Map<string, HexCell>): number {
  if (cell.district === 0) return 0;
  let exposed = 0;
  for (const [dq, dr] of HEX_DIRS) {
    const n = lookup.get(hexKey(cell.q + dq, cell.r + dr));
    if (!n || n.district !== cell.district) exposed++;
  }
  return exposed;
}

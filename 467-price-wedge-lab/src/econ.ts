import type {
  BindingStatus,
  LabState,
  MarginNote,
  MarketMetrics,
  Point2D,
  ScenarioConfig,
} from './types';
import { formatPrice } from './scenarios';

export const BASE_Q = 50;
export const BASE_P = 50;
export const SHOCK_SHIFT_P = 20; // vertical shift of demand curve during panic buying
const BINDING_EPS = 0.6;

export function demandPriceAtQ(q: number, dInt: number, bD: number): number {
  return dInt - bD * q;
}

export function supplyPriceAtQ(q: number, sInt: number, bS: number): number {
  return sInt + bS * q;
}

export function demandQAtPrice(p: number, dInt: number, bD: number): number {
  return Math.max(0, (dInt - p) / bD);
}

export function supplyQAtPrice(p: number, sInt: number, bS: number): number {
  return Math.max(0, (p - sInt) / bS);
}

/**
 * Computes exact area of a 2D polygon using the shoelace formula.
 */
function polygonArea(pts: Point2D[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.q * b.p - b.q * a.p;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Builds Consumer Surplus polygon from Q=0 to Q=qMax between P_d(Q) and P=price.
 * Clamps P_d(Q) to >= price and >= 0.
 */
function buildCSPoly(qMax: number, price: number, dInt: number, bD: number): Point2D[] {
  if (qMax <= 0.01) return [];
  const pAt0 = Math.max(price, dInt);
  const pAtQ = Math.max(price, demandPriceAtQ(qMax, dInt, bD));
  if (pAt0 <= price + 0.01) return [];
  const pts: Point2D[] = [
    { q: 0, p: price },
    { q: 0, p: pAt0 },
    { q: qMax, p: pAtQ },
    { q: qMax, p: price },
  ];
  return pts;
}

/**
 * Builds Producer Surplus polygon from Q=0 to Q=qMax between P=price and max(0, P_s(Q)).
 */
function buildPSPoly(qMax: number, price: number, sInt: number, bS: number): Point2D[] {
  if (qMax <= 0.01) return [];
  const pS0 = supplyPriceAtQ(0, sInt, bS);
  const pSQ = supplyPriceAtQ(qMax, sInt, bS);
  if (pS0 >= price - 0.01) return [];

  const pts: Point2D[] = [{ q: 0, p: price }];
  if (pS0 >= 0) {
    pts.push({ q: 0, p: pS0 });
  } else {
    // Supply curve crosses P=0 at qZero = -sInt / bS
    const qZero = Math.min(qMax, Math.max(0, -sInt / bS));
    pts.push({ q: 0, p: 0 });
    if (qZero > 0.01) {
      pts.push({ q: qZero, p: 0 });
    }
  }
  pts.push({ q: qMax, p: Math.max(0, Math.min(price, pSQ)) });
  pts.push({ q: qMax, p: price });
  return pts;
}

/**
 * Builds Deadweight Loss triangle between Q=qTrans and Q=qStar.
 */
function buildDWLPoly(
  qTrans: number,
  qStar: number,
  pStar: number,
  dInt: number,
  bD: number,
  sInt: number,
  bS: number,
): Point2D[] {
  if (qStar - qTrans <= 0.05) return [];
  const pD = Math.max(0, demandPriceAtQ(qTrans, dInt, bD));
  const pS = Math.max(0, supplyPriceAtQ(qTrans, sInt, bS));
  return [
    { q: qTrans, p: pD },
    { q: qStar, p: pStar },
    { q: qTrans, p: pS },
  ];
}

export function classifyElasticity(e: number): 'Inelastic' | 'Unit' | 'Elastic' {
  if (e < 0.85) return 'Inelastic';
  if (e > 1.15) return 'Elastic';
  return 'Unit';
}

function buildMarginNote(
  status: BindingStatus,
  scenario: ScenarioConfig,
  state: LabState,
  pStar: number,
  demandElasticity: number,
  supplyElasticity: number,
  shortage: number,
  surplus: number,
): MarginNote {
  const shocked = state.shockLevel > 0.25;
  const avgElast = (demandElasticity + supplyElasticity) * 0.5;
  const elastWord = avgElast < 0.85 ? 'inelastic' : avgElast > 1.15 ? 'elastic' : 'unit-elastic';

  if (status === 'deadlock') {
    return {
      tag: 'POLICY CONFLICT',
      tone: 'deadlock',
      headline: 'Legal Deadlock: Floor Above Ceiling',
      body: 'No transaction can legally satisfy both mandates simultaneously. Market quantity collapses to zero, wiping out all Consumer and Producer Surplus into total Deadweight Loss.',
      formula: 'P_floor > P_ceil  ⇒  Q_transacted = 0',
    };
  }

  if (status === 'binding-ceiling') {
    if (shocked) {
      return {
        tag: 'PANIC SHOCK + CEILING',
        tone: 'shock',
        headline: 'Demand Spike Supercharges Shortage',
        body: `Panic buying shifted Demand rightward (D₀ → D₁), lifting equilibrium to ${formatPrice(pStar, scenario)}. Because the ceiling caps price below P*, the shortage widened to ${shortage.toFixed(1)}${scenario.qtyUnit} with severe Deadweight Loss.`,
        formula: 'Shortage = Q_d(P_ceil) − Q_s(P_ceil)',
      };
    }
    const elastNote =
      avgElast > 1.15
        ? 'Because curves are elastic (flat), even a modest price cap triggers a wide shortage and large DWL wedge.'
        : 'Because curves are inelastic (steep), buyers retain high willingness to pay, creating intense competition for scarce units.';
    return {
      tag: 'BINDING PRICE CEILING',
      tone: 'ceiling',
      headline: `Cap Below Equilibrium Creates Shortage`,
      body: `At ${formatPrice(state.ceilingPrice, scenario)} (below P* = ${formatPrice(pStar, scenario)}), quantity supplied drops to Q_s while buyers want Q_d. ${elastNote}`,
      formula: 'P_ceil < P*  ⇒  Q_t = Q_s,  Shortage = Q_d − Q_s',
    };
  }

  if (status === 'binding-floor') {
    const elastNote =
      avgElast > 1.15
        ? 'With elastic curves, sellers flood the market while buyers walk away, inflating the unsold surplus.'
        : 'With inelastic curves, quantity falls less sharply, transferring a larger block of surplus from buyers to sellers.';
    return {
      tag: 'BINDING PRICE FLOOR',
      tone: 'floor',
      headline: `Support Above Equilibrium Creates Surplus`,
      body: `At ${formatPrice(state.floorPrice, scenario)} (above P* = ${formatPrice(pStar, scenario)}), quantity demanded falls to Q_d while sellers produce Q_s, leaving ${surplus.toFixed(1)}${scenario.qtyUnit} unsold. ${elastNote}`,
      formula: 'P_floor > P*  ⇒  Q_t = Q_d,  Surplus = Q_s − Q_d',
    };
  }

  if (status === 'non-binding-ceiling') {
    if (shocked) {
      return {
        tag: 'NON-BINDING CEILING',
        tone: 'neutral',
        headline: 'Even After Shock, Ceiling Stays Above P*',
        body: `Equilibrium rose to ${formatPrice(pStar, scenario)}, yet the ceiling remains above it. Drag the ceiling bar below P* to watch a shortage appear.`,
        formula: 'P_ceil ≥ P*  ⇒  DWL = $0 (No Effect)',
      };
    }
    return {
      tag: 'NON-BINDING CEILING',
      tone: 'neutral',
      headline: 'Zero Market Effect Above Equilibrium',
      body: `A price ceiling set at or above P* (${formatPrice(pStar, scenario)}) does not constrain trades. The market clears naturally at equilibrium with zero Deadweight Loss. Try dragging it below P*—or trigger a Panic Shock!`,
      formula: 'P_ceil ≥ P*  ⇒  Market clears at (P*, Q*)',
    };
  }

  if (status === 'non-binding-floor') {
    return {
      tag: 'NON-BINDING FLOOR',
      tone: 'neutral',
      headline: 'Zero Market Effect Below Equilibrium',
      body: `A price floor set at or below P* (${formatPrice(pStar, scenario)}) allows the market to trade freely at equilibrium with zero Deadweight Loss. Drag the purple bar above P* to test a binding price support.`,
      formula: 'P_floor ≤ P*  ⇒  Market clears at (P*, Q*)',
    };
  }

  if (status === 'non-binding-both') {
    return {
      tag: 'NON-BINDING CORRIDOR',
      tone: 'neutral',
      headline: 'Equilibrium Sits Safely Inside Price Band',
      body: `Both controls are non-binding (P_floor ≤ P* ≤ P_ceil) in this ${elastWord} market. Total welfare is maximized with zero Deadweight Loss.`,
      formula: 'P_floor ≤ P* ≤ P_ceil  ⇒  DWL = $0',
    };
  }

  return {
    tag: 'MARKET EQUILIBRIUM',
    tone: 'neutral',
    headline: `Clearing Price at ${formatPrice(pStar, scenario)}`,
    body: `${scenario.blurb} Drag the glowing policy bar to test binding vs. non-binding controls.`,
    formula: 'Q_d(P*) = Q_s(P*)  ⇒  Total Surplus Maximized',
  };
}

export function computeMarketMetrics(state: LabState, scenario: ScenarioConfig): MarketMetrics {
  const bD = state.demandSlope;
  const bS = state.supplySlope;

  const baseDemandIntercept = BASE_P + bD * BASE_Q;
  const supplyIntercept = BASE_P - bS * BASE_Q;
  const demandIntercept = baseDemandIntercept + state.shockLevel * SHOCK_SHIFT_P;

  // Equilibrium
  const qStar = Math.max(2, Math.min(96, (demandIntercept - supplyIntercept) / (bD + bS)));
  const pStar = Math.max(2, Math.min(98, supplyPriceAtQ(qStar, supplyIntercept, bS)));

  // Point elasticities at current equilibrium: |Ed| = (P*/Q*) / bD, Es = (P*/Q*) / bS
  const ratio = pStar / Math.max(1, qStar);
  const demandElasticity = ratio / bD;
  const supplyElasticity = ratio / bS;

  const hasCeiling = state.mode === 'ceiling' || state.mode === 'both';
  const hasFloor = state.mode === 'floor' || state.mode === 'both';

  const ceilingBinding = hasCeiling && state.ceilingPrice < pStar - BINDING_EPS;
  const floorBinding = hasFloor && state.floorPrice > pStar + BINDING_EPS;
  const isDeadlock = hasCeiling && hasFloor && state.floorPrice > state.ceilingPrice + 0.5;

  let status: BindingStatus = 'equilibrium';
  let marketPrice = pStar;
  let qtyTransacted = qStar;
  let qtyDemandedAtControl = qStar;
  let qtySuppliedAtControl = qStar;
  let shortage = 0;
  let surplus = 0;

  if (isDeadlock) {
    status = 'deadlock';
    marketPrice = pStar;
    qtyTransacted = 0;
    qtyDemandedAtControl = demandQAtPrice(state.ceilingPrice, demandIntercept, bD);
    qtySuppliedAtControl = supplyQAtPrice(state.floorPrice, supplyIntercept, bS);
  } else if (ceilingBinding) {
    status = 'binding-ceiling';
    marketPrice = state.ceilingPrice;
    qtySuppliedAtControl = supplyQAtPrice(marketPrice, supplyIntercept, bS);
    qtyDemandedAtControl = demandQAtPrice(marketPrice, demandIntercept, bD);
    qtyTransacted = Math.min(qStar, qtySuppliedAtControl);
    shortage = Math.max(0, qtyDemandedAtControl - qtySuppliedAtControl);
  } else if (floorBinding) {
    status = 'binding-floor';
    marketPrice = state.floorPrice;
    qtyDemandedAtControl = demandQAtPrice(marketPrice, demandIntercept, bD);
    qtySuppliedAtControl = supplyQAtPrice(marketPrice, supplyIntercept, bS);
    qtyTransacted = Math.min(qStar, qtyDemandedAtControl);
    surplus = Math.max(0, qtySuppliedAtControl - qtyDemandedAtControl);
  } else {
    if (state.mode === 'ceiling') status = 'non-binding-ceiling';
    else if (state.mode === 'floor') status = 'non-binding-floor';
    else status = 'non-binding-both';
  }

  const eqCsPoly = buildCSPoly(qStar, pStar, demandIntercept, bD);
  const eqPsPoly = buildPSPoly(qStar, pStar, supplyIntercept, bS);
  const eqConsumerSurplus = polygonArea(eqCsPoly);
  const eqProducerSurplus = polygonArea(eqPsPoly);

  const csPoly = isDeadlock ? [] : buildCSPoly(qtyTransacted, marketPrice, demandIntercept, bD);
  const psPoly = isDeadlock ? [] : buildPSPoly(qtyTransacted, marketPrice, supplyIntercept, bS);
  const dwlPoly = isDeadlock
    ? [
        { q: 0, p: Math.max(0, demandIntercept) },
        { q: qStar, p: pStar },
        { q: 0, p: Math.max(0, supplyIntercept) },
      ]
    : buildDWLPoly(qtyTransacted, qStar, pStar, demandIntercept, bD, supplyIntercept, bS);

  const consumerSurplus = polygonArea(csPoly);
  const producerSurplus = polygonArea(psPoly);
  const deadweightLoss = polygonArea(dwlPoly);

  const note = buildMarginNote(
    status,
    scenario,
    state,
    pStar,
    demandElasticity,
    supplyElasticity,
    shortage,
    surplus,
  );

  return {
    baseQStar: BASE_Q,
    basePStar: BASE_P,
    qStar,
    pStar,
    demandIntercept,
    baseDemandIntercept,
    supplyIntercept,
    demandSlope: bD,
    supplySlope: bS,
    demandElasticity,
    supplyElasticity,
    status,
    ceilingBinding,
    floorBinding,
    marketPrice,
    qtyTransacted,
    qtyDemandedAtControl,
    qtySuppliedAtControl,
    shortage,
    surplus,
    consumerSurplus,
    producerSurplus,
    deadweightLoss,
    eqConsumerSurplus,
    eqProducerSurplus,
    csPoly,
    psPoly,
    dwlPoly,
    note,
  };
}

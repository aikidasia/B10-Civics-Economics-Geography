import { CRISIS_BILLS, INITIAL_COALITION, INITIAL_SEATS, PARTIES, PARTY_ORDER, getParty } from './data';
import { CrisisBill, GameState, PartyId } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialState(): GameState {
  const state: GameState = {
    screen: 'title',
    quarter: 1,
    maxQuarters: CRISIS_BILLS.length,
    score: 0,
    lives: 3,
    parl: {
      seats: { ...INITIAL_SEATS },
      coalition: { ...INITIAL_COALITION },
      confidence: 76,
      economy: 42,
      billsPassed: 0,
      deadlockTurns: 0,
      collapses: 0,
      resolvedThisQuarter: false,
      lastOutcome: null,
    },
    pres: {
      seats: { ...INITIAL_SEATS },
      presidentParty: 'FM', // Free Market (+1) Executive facing a fragmented legislature
      termRemaining: 16,
      polarization: 20,
      economy: 42,
      billsPassed: 0,
      deadlockTurns: 0,
      vetoes: 0,
      vetoesOverridden: 0,
      execOrders: 0,
      resolvedThisQuarter: false,
      lastOutcome: null,
    },
    history: [{ quarter: 0, parlEcon: 42, presEcon: 42 }],
    player: {
      parlEconomy: 42,
      presEconomy: 42,
      parlCoalitionSeats: 42,
      presAyeSeats: 0,
    },
  };
  syncDerivedPlayerState(state);
  return state;
}

export function getCurrentBill(state: GameState): CrisisBill {
  const idx = clamp(state.quarter - 1, 0, CRISIS_BILLS.length - 1);
  return CRISIS_BILLS[idx];
}

export function getParlCoalitionSeats(state: GameState): number {
  let total = 0;
  for (const id of PARTY_ORDER) {
    if (state.parl.coalition[id]) total += state.parl.seats[id];
  }
  return total;
}

export function getParlIdeologicalSpread(state: GameState): number {
  const active = PARTY_ORDER.filter((id) => state.parl.coalition[id]).map((id) => getParty(id).ideology);
  if (active.length <= 1) return 0;
  return Math.max(...active) - Math.min(...active);
}

export function getParlWhipCost(state: GameState): number {
  const bill = getCurrentBill(state);
  const spread = getParlIdeologicalSpread(state);
  const active = PARTY_ORDER.filter((id) => state.parl.coalition[id]);
  if (active.length === 0) return 0;

  let avgDisagreement = 0;
  for (const id of active) {
    const dist = Math.abs(getParty(id).ideology - bill.ideology);
    avgDisagreement += dist;
  }
  avgDisagreement /= active.length;

  // Base friction + ideological span + bill disagreement
  return Math.round(5 + spread * 4.5 + avgDisagreement * 5);
}

export function getPresPartyAyeSeats(state: GameState, amended = false): Record<PartyId, number> {
  const bill = getCurrentBill(state);
  const res = {} as Record<PartyId, number>;
  const polarDrag = (state.pres.polarization - 20) * 0.003; // higher polarization shrinks cross-aisle Aye

  for (const id of PARTY_ORDER) {
    const seats = state.pres.seats[id];
    let ratio = bill.supportByParty[id];
    if (amended) {
      // Bipartisan amendment pulls moderates & president's wing toward Aye
      const partyIdeo = getParty(id).ideology;
      if (id === state.pres.presidentParty) {
        ratio = Math.min(1, ratio + 0.45);
      } else if (Math.abs(partyIdeo) <= 1) {
        ratio = Math.min(1, ratio + 0.2);
      }
    } else {
      // Polarization erodes support among parties further from the bill
      const dist = Math.abs(getParty(id).ideology - bill.ideology);
      if (dist >= 1) {
        ratio = Math.max(0.05, ratio - polarDrag * dist);
      }
    }
    res[id] = Math.round(seats * clamp(ratio, 0, 1));
  }
  return res;
}

export function getPresTotalAyes(state: GameState, amended = false): number {
  const byParty = getPresPartyAyeSeats(state, amended);
  return PARTY_ORDER.reduce((acc, id) => acc + byParty[id], 0);
}

export function willPresSign(state: GameState, amended = false): boolean {
  const bill = getCurrentBill(state);
  if (bill.presSupports) return true;
  if (amended) return true; // Amending satisfies the President's veto objection
  return false;
}

export function toggleCoalitionParty(state: GameState, id: PartyId): boolean {
  if (state.parl.resolvedThisQuarter || state.screen !== 'playing') return false;
  state.parl.coalition[id] = !state.parl.coalition[id];
  syncDerivedPlayerState(state);
  return true;
}

/**
 * Realigns parliamentary seats with polarized voter shifts during a Snap Election.
 * Deterministic given current economy & collapse count so playtests stay reproducible.
 */
function runSnapElectionRealignment(state: GameState): void {
  const crisisStress = clamp(Math.round((65 - state.parl.economy) / 6), 2, 9);
  const swing = state.parl.collapses % 2 === 0 ? 1 : -1;

  // Centrist Civic Renewal loses voters to outer wings during crisis polarization
  const next: Record<PartyId, number> = {
    LU: clamp(state.parl.seats.LU + (swing > 0 ? crisisStress : Math.round(crisisStress * 0.4)), 10, 38),
    GH: clamp(state.parl.seats.GH + (swing > 0 ? 1 : -2), 8, 28),
    CR: clamp(state.parl.seats.CR - Math.round(crisisStress * 1.1), 10, 32),
    FM: clamp(state.parl.seats.FM + (swing < 0 ? 2 : -1), 10, 32),
    NF: clamp(state.parl.seats.NF + (swing < 0 ? crisisStress : Math.round(crisisStress * 0.5)), 10, 36),
  };

  // Normalize strictly to 100 seats
  let sum = PARTY_ORDER.reduce((a, id) => a + next[id], 0);
  while (sum !== 100) {
    const diff = 100 - sum;
    const target: PartyId = diff > 0 ? (swing > 0 ? 'LU' : 'NF') : 'CR';
    next[target] += diff > 0 ? 1 : -1;
    sum += diff > 0 ? 1 : -1;
  }

  state.parl.seats = next;
  state.parl.confidence = 75;

  // Auto-select largest 2 adjacent parties as starting caretaker proposal (may still need a 3rd)
  const sorted = [...PARTY_ORDER].sort((a, b) => next[b] - next[a]);
  const top = sorted[0];
  for (const id of PARTY_ORDER) {
    state.parl.coalition[id] = id === top || id === 'CR';
  }
}

export function resolveParlAction(
  state: GameState,
  action: 'whip' | 'compromise' | 'snap'
): 'gavel' | 'election' | 'warning' {
  if (state.parl.resolvedThisQuarter || state.screen !== 'playing') return 'warning';
  const bill = getCurrentBill(state);
  const seats = getParlCoalitionSeats(state);

  if (action === 'snap' || seats < 51) {
    // Voluntary or forced No-Confidence Collapse -> Snap Election
    state.parl.collapses += 1;
    state.parl.deadlockTurns += 1;
    const delta = -bill.deadlockPenalty;
    state.parl.economy = clamp(state.parl.economy + delta, 0, 100);
    runSnapElectionRealignment(state);
    state.parl.resolvedThisQuarter = true;
    state.parl.lastOutcome = {
      stamp: 'SNAP ELECTION',
      stampClass: 'stamp-snap',
      econDelta: delta,
      note:
        seats < 51
          ? `Minority cabinet (${seats} seats) lost a No-Confidence Vote! Parliament dissolved & seats polarized (${delta}% Econ).`
          : `Parliament dissolved for a Snap Election. Polarized voters realigned seats; bill delayed (${delta}% Econ).`,
    };
    syncDerivedPlayerState(state);
    return 'election';
  }

  if (action === 'whip') {
    const cost = getParlWhipCost(state);
    state.parl.confidence = clamp(state.parl.confidence - cost, 0, 100);
    const delta = bill.econBoost;
    state.parl.economy = clamp(state.parl.economy + delta, 0, 100);
    state.parl.billsPassed += 1;
    state.parl.resolvedThisQuarter = true;

    if (state.parl.confidence <= 0) {
      // Bill passed, then coalition shattered immediately!
      state.parl.collapses += 1;
      runSnapElectionRealignment(state);
      state.parl.lastOutcome = {
        stamp: 'PASSED · COLLAPSE!',
        stampClass: 'stamp-snap',
        econDelta: delta,
        note: `Bill passed (+${delta}% Econ), but whip friction hit 0% Confidence — triggering a Snap Election!`,
      };
      syncDerivedPlayerState(state);
      return 'election';
    }

    state.parl.lastOutcome = {
      stamp: 'PASSED FAST',
      stampClass: 'stamp-pass',
      econDelta: delta,
      note: `${seats}-seat coalition whipped the bill into law immediately (+${delta}% Econ, -${cost} Confidence).`,
    };
    syncDerivedPlayerState(state);
    return state.parl.confidence <= 25 ? 'warning' : 'gavel';
  }

  // action === 'compromise'
  const delta = Math.round(bill.econBoost * 0.65);
  state.parl.economy = clamp(state.parl.economy + delta, 0, 100);
  state.parl.confidence = clamp(state.parl.confidence + 10, 0, 100);
  state.parl.billsPassed += 1;
  state.parl.resolvedThisQuarter = true;
  state.parl.lastOutcome = {
    stamp: 'COMPROMISE',
    stampClass: 'stamp-comp',
    econDelta: delta,
    note: `Coalition softened bill to protect cabinet unity (+${delta}% Econ, +10 Confidence).`,
  };
  syncDerivedPlayerState(state);
  return 'gavel';
}

export function resolvePresAction(
  state: GameState,
  action: 'vote' | 'amend' | 'eo'
): 'gavel' | 'veto' | 'override' | 'warning' {
  if (state.pres.resolvedThisQuarter || state.screen !== 'playing') return 'warning';
  const bill = getCurrentBill(state);

  if (action === 'vote') {
    const ayes = getPresTotalAyes(state, false);
    const signs = willPresSign(state, false);

    if (ayes < 51) {
      const delta = -bill.deadlockPenalty;
      state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
      state.pres.deadlockTurns += 1;
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: 'GRIDLOCK',
        stampClass: 'stamp-veto',
        econDelta: delta,
        note: `Bill stalled in legislature (${ayes}/51 Aye). Fixed-term President remains in office (${delta}% Econ).`,
      };
      syncDerivedPlayerState(state);
      return 'veto';
    }

    if (signs) {
      const delta = bill.econBoost;
      state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
      state.pres.billsPassed += 1;
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: 'SIGNED INTO LAW',
        stampClass: 'stamp-pass',
        econDelta: delta,
        note: `Legislature passed (${ayes} Aye) and President signed the full bill (+${delta}% Econ).`,
      };
      syncDerivedPlayerState(state);
      return 'gavel';
    }

    // President VETOES! Check 2/3 Supermajority Override (67+ seats)
    state.pres.vetoes += 1;
    if (ayes >= 67) {
      const delta = bill.econBoost;
      state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
      state.pres.billsPassed += 1;
      state.pres.vetoesOverridden += 1;
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: 'VETO OVERRIDDEN!',
        stampClass: 'stamp-pass',
        econDelta: delta,
        note: `President vetoed, but a 2/3 supermajority (${ayes}/67 Aye) overrode the veto (+${delta}% Econ)!`,
      };
      syncDerivedPlayerState(state);
      return 'override';
    }

    const delta = -bill.deadlockPenalty;
    state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
    state.pres.deadlockTurns += 1;
    state.pres.resolvedThisQuarter = true;
    state.pres.lastOutcome = {
      stamp: 'VETOED',
      stampClass: 'stamp-veto',
      econDelta: delta,
      note: `President vetoed the bill (${ayes}/67 short of 2/3 override). Divided-government gridlock (${delta}% Econ).`,
    };
    syncDerivedPlayerState(state);
    return 'veto';
  }

  if (action === 'amend') {
    const ayes = getPresTotalAyes(state, true);
    if (ayes < 51) {
      const delta = -Math.round(bill.deadlockPenalty * 0.6);
      state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
      state.pres.deadlockTurns += 1;
      state.pres.resolvedThisQuarter = true;
      state.pres.lastOutcome = {
        stamp: 'STALLED',
        stampClass: 'stamp-veto',
        econDelta: delta,
        note: `Even after bipartisan amendments, high polarization held support to ${ayes}/51 Aye (${delta}% Econ).`,
      };
      syncDerivedPlayerState(state);
      return 'veto';
    }

    const delta = Math.round(bill.econBoost * 0.6);
    state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
    state.pres.billsPassed += 1;
    state.pres.polarization = clamp(state.pres.polarization - 5, 0, 100);
    state.pres.resolvedThisQuarter = true;
    state.pres.lastOutcome = {
      stamp: 'AMENDED & SIGNED',
      stampClass: 'stamp-comp',
      econDelta: delta,
      note: `Bipartisan rewrite won ${ayes} Aye & Presidential signature (+${delta}% Econ, -5 Polarization).`,
    };
    syncDerivedPlayerState(state);
    return 'gavel';
  }

  // action === 'eo' (Executive Order)
  const delta = Math.round(bill.econBoost * 0.35);
  state.pres.economy = clamp(state.pres.economy + delta, 0, 100);
  state.pres.execOrders += 1;
  state.pres.polarization = clamp(state.pres.polarization + 14, 0, 100);
  state.pres.resolvedThisQuarter = true;
  state.pres.lastOutcome = {
    stamp: 'EXEC ORDER',
    stampClass: 'stamp-warn',
    econDelta: delta,
    note: `President bypassed legislature unilaterally (+${delta}% Econ), but polarization jumped +14.`,
  };
  syncDerivedPlayerState(state);
  return 'warning';
}

export function advanceQuarter(state: GameState): { finished: boolean; hadShock: boolean } {
  if (!state.parl.resolvedThisQuarter || !state.pres.resolvedThisQuarter) {
    return { finished: false, hadShock: false };
  }

  state.history.push({
    quarter: state.quarter,
    parlEcon: state.parl.economy,
    presEcon: state.pres.economy,
  });

  state.pres.termRemaining = Math.max(1, state.pres.termRemaining - 1);

  if (state.quarter >= state.maxQuarters) {
    state.screen = 'gameover';
    syncDerivedPlayerState(state);
    return { finished: true, hadShock: false };
  }

  state.quarter += 1;
  state.parl.resolvedThisQuarter = false;
  state.pres.resolvedThisQuarter = false;
  state.parl.lastOutcome = null;
  state.pres.lastOutcome = null;

  const bill = getCurrentBill(state);
  let hadShock = false;
  if (bill.shock) {
    hadShock = true;
    state.parl.economy = clamp(state.parl.economy - bill.shock.econPenalty, 0, 100);
    state.pres.economy = clamp(state.pres.economy - bill.shock.econPenalty, 0, 100);
    state.parl.confidence = clamp(state.parl.confidence - bill.shock.confPenalty, 5, 100);
    state.pres.polarization = clamp(state.pres.polarization + bill.shock.polarizationDelta, 0, 100);

    // Q5 Midterm Shift in Presidential Legislature (fixed-term President stays!)
    if (bill.shock.id === 'midterm-shift') {
      state.pres.seats = {
        LU: 26,
        GH: 19,
        CR: 22,
        FM: 17,
        NF: 16,
      };
    }
  }

  syncDerivedPlayerState(state);
  return { finished: false, hadShock };
}

export function syncDerivedPlayerState(state: GameState): void {
  const avgEcon = Math.round((state.parl.economy + state.pres.economy) / 2);
  state.score = avgEcon * 10 + (state.parl.billsPassed + state.pres.billsPassed) * 25;
  state.lives = Math.max(1, 3 - state.parl.collapses);
  state.player = {
    parlEconomy: state.parl.economy,
    presEconomy: state.pres.economy,
    parlCoalitionSeats: getParlCoalitionSeats(state),
    presAyeSeats: getPresTotalAyes(state, false),
  };
}

export function buildComparativeSummary(state: GameState): {
  headline: string;
  verdict: string;
  takeaway: string;
} {
  const diff = state.parl.economy - state.pres.economy;
  let headline = 'Balanced Constitutional Trade-Off';
  let verdict = `Both engines ended closely matched (Parliamentary ${state.parl.economy}% vs. Presidential ${state.pres.economy}% Economy).`;

  if (diff >= 8) {
    headline = 'Parliamentary Agility Outpaced Checks & Balances';
    verdict = `The Parliamentary Engine achieved ${state.parl.economy}% Economy (${state.parl.billsPassed} bills passed) vs. ${state.pres.economy}% in the Presidential Engine.`;
  } else if (diff <= -8) {
    headline = 'Presidential Stability Weathered Coalition Volatility';
    verdict = `The Presidential Engine finished stronger at ${state.pres.economy}% Economy vs. ${state.parl.economy}% in the Parliamentary Engine (${state.parl.collapses} collapse${state.parl.collapses === 1 ? '' : 's'}).`;
  }

  const takeaway =
    `Civics Takeaway: Fused Parliamentary systems pass crisis laws rapidly when a 51+ seat coalition holds, ` +
    `but ideological friction drains Cabinet Confidence and risks Snap Elections (${state.parl.collapses} collapse${state.parl.collapses === 1 ? '' : 's'}). ` +
    `Separated Presidential systems guarantee executive continuity (${state.pres.termRemaining} quarters left on a fixed term), ` +
    `yet divided government and vetoes (${state.pres.vetoes} veto${state.pres.vetoes === 1 ? '' : 'es'}, ${state.pres.deadlockTurns} deadlock quarter${state.pres.deadlockTurns === 1 ? '' : 's'}) slow urgent legislation.`;

  return { headline, verdict, takeaway };
}

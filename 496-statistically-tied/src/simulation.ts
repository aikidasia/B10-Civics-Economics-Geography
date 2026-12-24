import { MAX_SAMPLE_SIZE, MIN_SAMPLE_SIZE, SAMPLE_STEP } from './data';
import type {
  CallEvaluation,
  EditorialCall,
  PollSnapshot,
  RoundConfig,
  StratumConfig,
  StratumId,
  StratumMetrics,
} from './types';

export const STRATUM_IDS: StratumId[] = ['urban', 'suburban', 'rural'];

export function computeSampleCost(sampleSize: number): number {
  const extra = Math.max(0, sampleSize - MIN_SAMPLE_SIZE);
  return Math.round((extra / 100) * 55);
}

export function maxAffordableSampleSize(budget: number): number {
  const maxExtra = Math.floor((Math.max(0, budget) / 55) * 100);
  const rawMax = MIN_SAMPLE_SIZE + maxExtra;
  const stepped = Math.floor(rawMax / SAMPLE_STEP) * SAMPLE_STEP;
  return Math.max(MIN_SAMPLE_SIZE, Math.min(MAX_SAMPLE_SIZE, stepped));
}

export function computeMoE(sampleSize: number): number {
  // Standard 95% confidence margin of error for p=0.5: 1.96 * 0.5 / sqrt(n) = 0.98 / sqrt(n)
  return (0.98 / Math.sqrt(Math.max(1, sampleSize))) * 100;
}

export function getEffectiveStrata(
  round: RoundConfig,
  newsTriggered: boolean
): Record<StratumId, StratumConfig> {
  const result: Record<StratumId, StratumConfig> = {
    urban: { ...round.strata.urban },
    suburban: { ...round.strata.suburban },
    rural: { ...round.strata.rural },
  };
  if (newsTriggered && round.breakingNews) {
    for (const eff of round.breakingNews.effects) {
      const target = result[eff.stratumId];
      if (eff.phoneRespDelta !== undefined) {
        target.phoneRespRate = clamp(target.phoneRespRate + eff.phoneRespDelta, 0.06, 0.95);
      }
      if (eff.onlineRespDelta !== undefined) {
        target.onlineRespRate = clamp(target.onlineRespRate + eff.onlineRespDelta, 0.06, 0.95);
      }
      if (eff.trueVanceDelta !== undefined) {
        target.trueVanceShare = clamp(target.trueVanceShare + eff.trueVanceDelta, 0.15, 0.85);
      }
    }
  }
  return result;
}

export function computePollSnapshot(
  round: RoundConfig,
  sampleSize: number,
  weights: Record<StratumId, number>,
  newsTriggered: boolean
): PollSnapshot {
  const effectiveStrata = getEffectiveStrata(round, newsTriggered);
  const moe = computeMoE(sampleSize);
  const sampleCost = computeSampleCost(sampleSize);

  // Effective response rate per stratum combines phone & online channels
  const effResp: Record<StratumId, number> = {
    urban: 0,
    suburban: 0,
    rural: 0,
  };
  let rawMassTotal = 0;
  let avgPhone = 0;
  let avgOnline = 0;

  for (const id of STRATUM_IDS) {
    const s = effectiveStrata[id];
    const rate = s.phoneWeight * s.phoneRespRate + (1 - s.phoneWeight) * s.onlineRespRate;
    effResp[id] = rate;
    rawMassTotal += s.censusShare * rate;
    avgPhone += s.censusShare * s.phoneRespRate;
    avgOnline += s.censusShare * s.onlineRespRate;
  }

  const rawShare: Record<StratumId, number> = {
    urban: 0,
    suburban: 0,
    rural: 0,
  };
  let weightedMassTotal = 0;

  for (const id of STRATUM_IDS) {
    const s = effectiveStrata[id];
    rawShare[id] = (s.censusShare * effResp[id]) / Math.max(0.0001, rawMassTotal);
    weightedMassTotal += rawShare[id] * weights[id];
  }

  let rawVance = 0;
  let weightedVance = 0;
  let trueVance = 0;
  let l1Bias = 0;

  const strataMetrics = {} as Record<StratumId, StratumMetrics>;

  for (const id of STRATUM_IDS) {
    const s = effectiveStrata[id];
    const wShare = (rawShare[id] * weights[id]) / Math.max(0.0001, weightedMassTotal);
    // Sampling noise shrinks as 1/sqrt(n)
    const sampleNoise = s.noiseSeed * (0.42 / Math.sqrt(sampleSize));
    const observedVance = clamp(s.trueVanceShare + sampleNoise, 0.05, 0.95);

    rawVance += rawShare[id] * observedVance;
    weightedVance += wShare * observedVance;
    trueVance += s.censusShare * s.trueVanceShare;
    l1Bias += Math.abs(wShare - s.censusShare);

    const diffPp = (wShare - s.censusShare) * 100;
    const status: StratumMetrics['status'] =
      Math.abs(diffPp) <= 2.2 ? 'balanced' : diffPp < 0 ? 'under' : 'over';

    strataMetrics[id] = {
      id,
      label: s.label,
      censusPct: s.censusShare * 100,
      rawSamplePct: rawShare[id] * 100,
      weightedPct: wShare * 100,
      weightMultiplier: weights[id],
      idealWeight: clamp(s.censusShare / Math.max(0.02, rawShare[id]), 0.3, 3.5),
      phoneRespPct: s.phoneRespRate * 100,
      onlineRespPct: s.onlineRespRate * 100,
      effectiveRespPct: effResp[id] * 100,
      status,
    };
  }

  const rawVancePct = rawVance * 100;
  const rawThornePct = 100 - rawVancePct;
  const weightedVancePct = weightedVance * 100;
  const weightedThornePct = 100 - weightedVancePct;
  const trueVancePct = trueVance * 100;
  const trueThornePct = 100 - trueVancePct;

  const vLow = clamp(weightedVancePct - moe, 0, 100);
  const vHigh = clamp(weightedVancePct + moe, 0, 100);
  const tLow = clamp(weightedThornePct - moe, 0, 100);
  const tHigh = clamp(weightedThornePct + moe, 0, 100);

  const overlapLow = Math.max(vLow, tLow);
  const overlapHigh = Math.min(vHigh, tHigh);
  const ciOverlap = overlapHigh >= overlapLow - 0.001;

  // Total variation distance in percentage points (0 = perfect match to Census)
  const biasPp = 0.5 * l1Bias * 100;
  const biasLevel: PollSnapshot['biasLevel'] =
    biasPp <= 2.2 ? 'low' : biasPp <= 6.0 ? 'moderate' : 'severe';

  return {
    sampleSize,
    sampleCost,
    moe,
    rawVancePct,
    rawThornePct,
    weightedVancePct,
    weightedThornePct,
    trueVancePct,
    trueThornePct,
    vanceCI: [vLow, vHigh],
    thorneCI: [tLow, tHigh],
    ciOverlap,
    overlapRange: ciOverlap ? [overlapLow, overlapHigh] : null,
    biasPp,
    biasLevel,
    avgPhoneRespPct: avgPhone * 100,
    avgOnlineRespPct: avgOnline * 100,
    strata: strataMetrics,
  };
}

export function evaluateEditorialCall(
  call: EditorialCall | 'timeout',
  snapshot: PollSnapshot,
  timeRemaining: number
): CallEvaluation {
  if (call === 'timeout') {
    return {
      call: 'timeout',
      grade: 'timeout',
      headline: 'MISSED MORNING DEADLINE',
      summary:
        'The broadcast went live before your desk filed a report. Networks ran with noisy unweighted figures.',
      credibilityDelta: -15,
      scoreDelta: 0,
      isAccurate: false,
      snapshot,
    };
  }

  const trueLeader: 'vance' | 'thorne' =
    snapshot.trueVancePct >= snapshot.trueThornePct ? 'vance' : 'thorne';
  const trueGap = Math.abs(snapshot.trueVancePct - snapshot.trueThornePct);
  const speedBonus = Math.min(60, Math.round(timeRemaining * 1.5));

  // Rule 1: Calling a winner when confidence intervals overlap violates editorial accuracy
  if (call !== 'tie' && snapshot.ciOverlap) {
    return {
      call,
      grade: 'violation',
      headline: 'EDITORIAL VIOLATION: CALLED INSIDE MoE',
      summary: `The two 95% confidence intervals overlapped (±${snapshot.moe.toFixed(1)}% MoE). Calling a winner inside the margin of error compromises nonpartisan standards.`,
      credibilityDelta: -20,
      scoreDelta: 0,
      isAccurate: false,
      snapshot,
    };
  }

  // Rule 2: Flagging a Statistical Tie
  if (call === 'tie') {
    if (snapshot.ciOverlap) {
      if (snapshot.biasPp <= 2.8) {
        const isTrueClose = trueGap <= 4.5;
        return {
          call,
          grade: isTrueClose ? 'gold' : 'accurate',
          headline: isTrueClose
            ? 'GOLD STANDARD: HONEST STATISTICAL TIE'
            : 'ACCURATE CALL: STATISTICAL TIE',
          summary: isTrueClose
            ? `Well-calibrated weights (Bias ${snapshot.biasPp.toFixed(1)}pp) and honest reporting of overlapping ±${snapshot.moe.toFixed(1)}% intervals in a razor-close race.`
            : `Confidence intervals overlapped at n=${snapshot.sampleSize} (±${snapshot.moe.toFixed(1)}%). You responsibly refused to over-call the data.`,
          credibilityDelta: isTrueClose ? 12 : 8,
          scoreDelta: (isTrueClose ? 280 : 190) + speedBonus,
          isAccurate: true,
          snapshot,
        };
      }
      return {
        call,
        grade: 'cautious',
        headline: 'CAUTIOUS TIE · UNCALIBRATED WEIGHTS',
        summary: `You avoided calling inside the MoE, but demographic bias remained at ${snapshot.biasPp.toFixed(1)}pp. Align stratum weights closer to Census targets.`,
        credibilityDelta: 2,
        scoreDelta: 90,
        isAccurate: true,
        snapshot,
      };
    }

    // Player called tie even though CIs did NOT overlap
    return {
      call,
      grade: 'cautious',
      headline: 'OVER-CAUTIOUS: SEPARATED INTERVALS',
      summary: `Your confidence intervals did not overlap (${snapshot.weightedVancePct.toFixed(1)}% vs ${snapshot.weightedThornePct.toFixed(1)}% at ±${snapshot.moe.toFixed(1)}%), so a projection was statistically justified.`,
      credibilityDelta: -4,
      scoreDelta: 60,
      isAccurate: false,
      snapshot,
    };
  }

  // Rule 3: Calling a winner when CIs do NOT overlap
  if (call === trueLeader) {
    const lowBias = snapshot.biasPp <= 3.0;
    const estimateErr = Math.abs(snapshot.weightedVancePct - snapshot.trueVancePct);
    const isGold = lowBias && estimateErr <= 2.0;
    return {
      call,
      grade: isGold ? 'gold' : 'accurate',
      headline: isGold
        ? 'PRECISION PROJECTION · GOLD ACCURACY'
        : 'ACCURATE RACE PROJECTION',
      summary: `Clean CI separation at n=${snapshot.sampleSize} (±${snapshot.moe.toFixed(1)}% MoE). Weighted estimate (${snapshot.weightedVancePct.toFixed(1)}%) landed within ${estimateErr.toFixed(1)} pts of true electorate (${snapshot.trueVancePct.toFixed(1)}%).`,
      credibilityDelta: isGold ? 15 : 10,
      scoreDelta: (isGold ? 340 : 250) + speedBonus,
      isAccurate: true,
      snapshot,
    };
  }

  // Called wrong leader due to uncalibrated non-response bias
  return {
    call,
    grade: 'miscall',
    headline: 'BIASED MIS-CALL · NON-RESPONSE SKEW',
    summary: `Uncorrected demographic bias (${snapshot.biasPp.toFixed(1)}pp) skewed your estimate to ${snapshot.weightedVancePct.toFixed(1)}% vs true ${snapshot.trueVancePct.toFixed(1)}%. Weight under-responding strata before projecting!`,
    credibilityDelta: -22,
    scoreDelta: 0,
    isAccurate: false,
    snapshot,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

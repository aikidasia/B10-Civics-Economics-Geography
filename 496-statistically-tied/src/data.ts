import type { CandidateInfo, RoundConfig } from './types';

export const CANDIDATES: Record<'vance' | 'thorne', CandidateInfo> = {
  vance: {
    id: 'vance',
    name: 'Elena Vance',
    shortName: 'VANCE',
    party: 'Civic Unity',
    color: '#22d3ee',
    accentBg: 'rgba(34, 211, 238, 0.14)',
  },
  thorne: {
    id: 'thorne',
    name: 'Marcus Thorne',
    shortName: 'THORNE',
    party: 'Reform Coalition',
    color: '#f59e0b',
    accentBg: 'rgba(245, 158, 11, 0.14)',
  },
};

export const INITIAL_BUDGET = 2200;
export const INITIAL_CREDIBILITY = 80;
export const MIN_SAMPLE_SIZE = 100;
export const MAX_SAMPLE_SIZE = 2500;
export const SAMPLE_STEP = 25;

export const ROUNDS: RoundConfig[] = [
  {
    id: 1,
    dayLabel: 'DAY 1 · 5 DAYS OUT',
    regionName: 'Northridge',
    regionCode: 'NR',
    electoralWeight: 14,
    briefing:
      'Baseline poll in Northridge. Rural phone response is slightly lagging. Increase sample size n to shrink the Margin of Error and align stratum weights with Census targets.',
    stipend: 0,
    deadlineSec: 55,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.34,
        trueVanceShare: 0.63,
        phoneWeight: 0.35,
        phoneRespRate: 0.44,
        onlineRespRate: 0.62,
        noiseSeed: 0.35,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.42,
        trueVanceShare: 0.55,
        phoneWeight: 0.5,
        phoneRespRate: 0.48,
        onlineRespRate: 0.54,
        noiseSeed: 0.18,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.24,
        trueVanceShare: 0.41,
        phoneWeight: 0.75,
        phoneRespRate: 0.28,
        onlineRespRate: 0.34,
        noiseSeed: -0.25,
      },
    },
  },
  {
    id: 2,
    dayLabel: 'DAY 2 · 4 DAYS OUT',
    regionName: 'Metro Basin',
    regionCode: 'MB',
    electoralWeight: 18,
    briefing:
      'Metro Basin looks tilted in raw online responses, but watch the weighted confidence intervals carefully before calling a winner.',
    stipend: 650,
    deadlineSec: 46,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.42,
        trueVanceShare: 0.59,
        phoneWeight: 0.3,
        phoneRespRate: 0.42,
        onlineRespRate: 0.72,
        noiseSeed: 0.42,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.36,
        trueVanceShare: 0.48,
        phoneWeight: 0.5,
        phoneRespRate: 0.44,
        onlineRespRate: 0.48,
        noiseSeed: -0.15,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.22,
        trueVanceShare: 0.35,
        phoneWeight: 0.75,
        phoneRespRate: 0.26,
        onlineRespRate: 0.28,
        noiseSeed: -0.3,
      },
    },
    breakingNews: {
      triggerAfterSec: 11,
      tag: 'COHORT SURGE',
      headline: 'Online Panel Spike in Metro Basin',
      detail: 'Urban digital response jumps +24%. Raw poll exaggerates Vance lead—re-weight immediately.',
      effects: [
        { stratumId: 'urban', onlineRespDelta: 0.24 },
        { stratumId: 'rural', phoneRespDelta: -0.06 },
      ],
    },
  },
  {
    id: 3,
    dayLabel: 'DAY 3 · 3 DAYS OUT',
    regionName: 'Heartland',
    regionCode: 'HL',
    electoralWeight: 20,
    briefing:
      'Heartland is a rural-heavy battleground. Watch for silent rural counties dropping off incoming phone polls.',
    stipend: 700,
    deadlineSec: 45,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.24,
        trueVanceShare: 0.61,
        phoneWeight: 0.3,
        phoneRespRate: 0.48,
        onlineRespRate: 0.7,
        noiseSeed: 0.28,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.34,
        trueVanceShare: 0.46,
        phoneWeight: 0.5,
        phoneRespRate: 0.45,
        onlineRespRate: 0.5,
        noiseSeed: -0.22,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.42,
        trueVanceShare: 0.32,
        phoneWeight: 0.8,
        phoneRespRate: 0.34,
        onlineRespRate: 0.32,
        noiseSeed: -0.35,
      },
    },
    breakingNews: {
      triggerAfterSec: 10,
      tag: 'SILENT VOTERS',
      headline: 'Rural County Phone Outage Across Heartland',
      detail: 'Rural landline response collapses to 10%. Unweighted numbers flip completely—boost rural weights!',
      effects: [
        { stratumId: 'rural', phoneRespDelta: -0.24, onlineRespDelta: -0.14 },
      ],
    },
    dispute: {
      challenger: 'vance',
      challengerTitle: 'Vance Campaign Strategist · Live Desk',
      quote:
        '"Your unweighted raw tally shows us competitive in Heartland! Why are you artificially inflating rural counties?"',
      timeLimitSec: 14,
      options: [
        {
          id: 'weighting',
          title: 'Stratum Weighting Audit',
          metricLabel: 'RURAL WEIGHT',
          metricValue: (s) =>
            `${s.strata.rural.weightMultiplier.toFixed(2)}× (Raw ${s.strata.rural.rawSamplePct.toFixed(0)}% → ${s.strata.rural.weightedPct.toFixed(0)}%)`,
          explanation:
            'Rural counties dropped to a tiny fraction of raw calls due to the outage. Weighting restores their 42% Census share.',
          isCorrect: true,
        },
        {
          id: 'sample',
          title: 'Sample Size Cap',
          metricLabel: 'SAMPLE n',
          metricValue: (s) => `n = ${s.sampleSize} (±${s.moe.toFixed(1)}%)`,
          explanation:
            'Increasing sample size shrinks random variance, but does not fix systematic rural non-response bias.',
          isCorrect: false,
        },
        {
          id: 'online',
          title: 'Online Turnout Bonus',
          metricLabel: 'ONLINE RESP',
          metricValue: (s) => `${s.avgOnlineRespPct.toFixed(0)}% avg`,
          explanation:
            'Online response rates alone do not justify overweighting urban digital panels over Census demographics.',
          isCorrect: false,
        },
      ],
    },
  },
  {
    id: 4,
    dayLabel: 'DAY 4 · 2 DAYS OUT',
    regionName: 'Coastline',
    regionCode: 'CL',
    electoralWeight: 22,
    briefing:
      'Coastline is moving fast. Tiny samples show massive ±9.8% noise—invest budget in n to see if a true lead emerges.',
    stipend: 750,
    deadlineSec: 44,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.44,
        trueVanceShare: 0.62,
        phoneWeight: 0.3,
        phoneRespRate: 0.4,
        onlineRespRate: 0.64,
        noiseSeed: -0.55,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.38,
        trueVanceShare: 0.51,
        phoneWeight: 0.5,
        phoneRespRate: 0.46,
        onlineRespRate: 0.52,
        noiseSeed: -0.35,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.18,
        trueVanceShare: 0.38,
        phoneWeight: 0.7,
        phoneRespRate: 0.32,
        onlineRespRate: 0.36,
        noiseSeed: 0.25,
      },
    },
    breakingNews: {
      triggerAfterSec: 12,
      tag: 'LATE SHIFT',
      headline: 'Youth Turnout Surge Along Coastline',
      detail: 'Urban and Suburban voters shift +3.5% toward Vance. Expand n to confirm if the CIs separate!',
      effects: [
        { stratumId: 'urban', trueVanceDelta: 0.035, onlineRespDelta: 0.12 },
        { stratumId: 'suburban', trueVanceDelta: 0.03 },
      ],
    },
  },
  {
    id: 5,
    dayLabel: 'DAY 5 · EVE OF ELECTION',
    regionName: 'Timberlands',
    regionCode: 'TL',
    electoralWeight: 16,
    briefing:
      'Last night’s televised debate shook up Timberlands. Re-check weights and confidence intervals as live waves arrive.',
    stipend: 750,
    deadlineSec: 42,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.28,
        trueVanceShare: 0.57,
        phoneWeight: 0.35,
        phoneRespRate: 0.45,
        onlineRespRate: 0.68,
        noiseSeed: 0.38,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.4,
        trueVanceShare: 0.49,
        phoneWeight: 0.5,
        phoneRespRate: 0.42,
        onlineRespRate: 0.54,
        noiseSeed: 0.2,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.32,
        trueVanceShare: 0.37,
        phoneWeight: 0.75,
        phoneRespRate: 0.22,
        onlineRespRate: 0.26,
        noiseSeed: -0.2,
      },
    },
    breakingNews: {
      triggerAfterSec: 10,
      tag: 'DEBATE BOUNCE',
      headline: 'Suburban Voters Swing After Final Debate',
      detail: 'Suburban preference shifts -4.5% toward Thorne while Rural phone response dips further.',
      effects: [
        { stratumId: 'suburban', trueVanceDelta: -0.045 },
        { stratumId: 'rural', phoneRespDelta: -0.08 },
      ],
    },
    dispute: {
      challenger: 'thorne',
      challengerTitle: 'Thorne Campaign Chair · Live Desk',
      quote:
        '"Every pundit says we have momentum! Why does your studio still show uncertainty bars instead of a landslide?"',
      timeLimitSec: 14,
      options: [
        {
          id: 'moe',
          title: 'Margin of Error Breakdown',
          metricLabel: '95% MoE',
          metricValue: (s) => `±${s.moe.toFixed(1)}% (n = ${s.sampleSize})`,
          explanation:
            'At 95% confidence, MoE ≈ 0.98 / √n defines the honest sampling uncertainty—we never hide error bars for headlines.',
          isCorrect: true,
        },
        {
          id: 'rural_cut',
          title: 'Drop Rural Respondents',
          metricLabel: 'RURAL RESP',
          metricValue: (s) => `${s.strata.rural.effectiveRespPct.toFixed(0)}% rate`,
          explanation:
            'Dropping low-response strata worsens selection bias instead of fixing sampling uncertainty.',
          isCorrect: false,
        },
        {
          id: 'raw_only',
          title: 'Publish Raw Unweighted Tally',
          metricLabel: 'RAW VANCE',
          metricValue: (s) => `${s.rawVancePct.toFixed(1)}% raw`,
          explanation:
            'Raw tallies ignore demographic non-response and distort the true electorate.',
          isCorrect: false,
        },
      ],
    },
  },
  {
    id: 6,
    dayLabel: 'ELECTION NIGHT · FINAL POLL',
    regionName: 'National Bellwether',
    regionCode: 'US',
    electoralWeight: 30,
    briefing:
      'Election Night finale. The entire country is watching Meridian Civic Polling. Balance silent rural counties, deploy remaining budget for precision, and protect editorial integrity.',
    stipend: 850,
    deadlineSec: 45,
    strata: {
      urban: {
        id: 'urban',
        label: 'Urban',
        censusShare: 0.36,
        trueVanceShare: 0.61,
        phoneWeight: 0.3,
        phoneRespRate: 0.44,
        onlineRespRate: 0.74,
        noiseSeed: 0.3,
      },
      suburban: {
        id: 'suburban',
        label: 'Suburban',
        censusShare: 0.38,
        trueVanceShare: 0.495,
        phoneWeight: 0.5,
        phoneRespRate: 0.44,
        onlineRespRate: 0.56,
        noiseSeed: -0.18,
      },
      rural: {
        id: 'rural',
        label: 'Rural',
        censusShare: 0.26,
        trueVanceShare: 0.365,
        phoneWeight: 0.78,
        phoneRespRate: 0.24,
        onlineRespRate: 0.28,
        noiseSeed: -0.25,
      },
    },
    breakingNews: {
      triggerAfterSec: 11,
      tag: 'ELECTION ALERT',
      headline: 'Silent Rural Counties Stop Answering Phones',
      detail: 'Rural response plunges to 9% as urban digital surveys flood in. Re-calibrate weights before calling!',
      effects: [
        { stratumId: 'rural', phoneRespDelta: -0.16, onlineRespDelta: -0.1 },
        { stratumId: 'urban', onlineRespDelta: 0.14 },
      ],
    },
    dispute: {
      challenger: 'vance',
      challengerTitle: 'Election Night Broadcast Anchor · Live',
      quote:
        '"Elena Vance leads in the raw unweighted tally by over 4 points! Why didn’t your desk immediately project her the winner?"',
      timeLimitSec: 14,
      options: [
        {
          id: 'overlap_bias',
          title: 'Non-Response Bias & CI Overlap',
          metricLabel: 'WEIGHTED GAP',
          metricValue: (s) =>
            `${Math.abs(s.weightedVancePct - s.weightedThornePct).toFixed(1)} pts vs ±${s.moe.toFixed(1)}% MoE`,
          explanation:
            'Correcting rural non-response closes the raw urban skew, leaving overlapping confidence intervals—a true Statistical Tie.',
          isCorrect: true,
        },
        {
          id: 'small_n',
          title: 'Ignore Confidence Intervals',
          metricLabel: 'RAW LEAD',
          metricValue: (s) => `${(s.rawVancePct - s.rawThornePct).toFixed(1)} pts raw`,
          explanation:
            'Calling a race on raw unweighted leads inside the Margin of Error violates nonpartisan statistical standards.',
          isCorrect: false,
        },
        {
          id: 'budget',
          title: 'Cutoff Before Rural Count',
          metricLabel: 'RURAL RESP',
          metricValue: (s) => `${s.strata.rural.effectiveRespPct.toFixed(0)}% resp`,
          explanation:
            'Publishing without weighting silent rural counties guarantees a systematic polling miss.',
          isCorrect: false,
        },
      ],
    },
  },
];

export const TUTORIAL_TIPS = [
  '1. Drag SAMPLE SIZE (n) to shrink the Margin of Error (MoE ≈ 98 / √n).',
  '2. Adjust STRATUM WEIGHTS so Weighted % matches the Census Target markers.',
  '3. If the cyan & amber Confidence Intervals overlap, flag STATISTICAL TIE!',
];

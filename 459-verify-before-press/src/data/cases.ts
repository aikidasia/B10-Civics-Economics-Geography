import type { FactCheckCase } from '../types';

export const FACT_CHECK_CASES: FactCheckCase[] = [
  {
    id: 'case-transit-axis',
    caseCode: 'WIRE-01',
    categoryLabel: 'VIRAL DATA CLAIM',
    headline: 'METRO RAIL DELAYS SKYROCKET 400% AFTER TRANSIT FARE HIKE',
    outlet: 'Civic Pulse Daily',
    outletBadge: 'VIRAL SOCIAL POST',
    outletTone: 'caution',
    excerpt:
      '"Commuters are paying more for a collapsed rail network—our chart proves monthly delays quadrupled the moment fares increased in January."',
    deadlineSeconds: 85,
    exhibit: {
      kind: 'bar-chart',
      title: 'Monthly Rail Delay Rate (%)',
      unit: '%',
      shownMin: 12.0,
      shownMax: 13.4,
      trueMin: 0,
      trueMax: 15,
      isMisleading: true,
      data: [
        { label: 'Jan', value: 12.2 },
        { label: 'Feb', value: 12.5 },
        { label: 'Mar', value: 12.8 },
        { label: 'Apr', value: 13.1 },
      ],
      redlineCallout: 'TRUNCATED Y-AXIS (12.0%–13.4%)',
      redlineDetail:
        'Cropping the axis at 12.0% visually exaggerates a +0.9 percentage-point shift into a fake "400% spike."',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: 'Metro Transit Q1 Operations Ledger',
        badgeText: 'OFFICIAL DATA',
        badgeTone: 'verified',
        summary:
          'Systemwide delay rates moved from 12.2% in January to 13.1% in April (+0.9 percentage points), driven by scheduled winter signal-box upgrades.',
        keyQuote:
          '"Table 2B: Systemwide delay share rose 0.9 pts QoQ (12.2% to 13.1%) during planned Corridor C signal modernization."',
        trustRating: 'Primary Municipal Record',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'Media Transparency Registry',
        badgeText: 'CONFLICT OF INTEREST',
        badgeTone: 'danger',
        summary:
          'Civic Pulse Daily is 88% funded by AutoLane Coalition, a highway lobbying group currently campaigning against the upcoming rail bond measure.',
        keyQuote:
          '"Annual Filing 990-E: Civic Pulse Media LLC received $420,000 in operating grants from AutoLane Highway PAC."',
        trustRating: 'Advocacy-Funded Outlet',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'Harbor Chronicle & Civic Audit',
        badgeText: 'CHART DISPUTED',
        badgeTone: 'caution',
        summary:
          'Two independent regional outlets reviewed the transit ledger and confirmed the raw numbers are real, but the viral graphic distorts the scale.',
        keyQuote:
          '"Delays ticked up slightly by less than one point—not 400%. The viral bar chart omits 0–12% on the vertical axis."',
        trustRating: '2 Independent Newsrooms',
      },
    ],
    correctVerdict: 'Misleading Context',
    feedbackTitle: 'Truncated Y-Axis Exaggerated Real Numbers',
    feedbackExplanation:
      'The underlying delay numbers (12.2% to 13.1%) came from real transit records, but Civic Pulse Daily cropped the vertical axis to start at 12% and framed a +0.9-point shift as a "400% surge."',
    mediaLiteracyTakeaway:
      'Always check whether a bar chart starts at zero—and trace who funds the publisher.',
  },
  {
    id: 'case-reservoir-rumor',
    caseCode: 'WIRE-02',
    categoryLabel: 'BREAKING RUMOR',
    headline: 'BREAKING: CRESTVIEW RESERVOIR TO SHUT OFF CITY WATER FOR 10 DAYS FRIDAY',
    outlet: 'AlertWire24',
    outletBadge: 'UNVERIFIED THREAD',
    outletTone: 'danger',
    excerpt:
      '"Insider sources confirm Crestview Water Authority will drain the main reservoir this Friday morning. Stock up immediately—city officials are hiding the notice!"',
    deadlineSeconds: 80,
    exhibit: {
      kind: 'timeline',
      title: 'Viral Claim Propagation Timeline',
      isMisleading: true,
      nodes: [
        {
          date: 'Tue 14:10',
          title: 'Anonymous Forum Post',
          sourceTag: 'User @HydroTip99',
          status: 'unverified',
          redlineNote: 'No credentials or attached document',
        },
        {
          date: 'Tue 15:40',
          title: 'AlertWire24 Repost',
          sourceTag: 'Aggregator Bot',
          status: 'altered',
          redlineNote: 'Added "10 DAYS" & "CONFIRMED"',
        },
        {
          date: 'Tue 17:05',
          title: '18,000 Viral Shares',
          sourceTag: 'No Agency Bulletin',
          status: 'unverified',
          redlineNote: 'Zero official municipal notice issued',
        },
      ],
      redlineCallout: 'NO OFFICIAL ORIGIN RECORD',
      redlineDetail:
        'Claim traces back to an anonymous forum rumor that AlertWire24 embellished without contacting Crestview Utilities.',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: 'Crestview Public Utilities Docket',
        badgeText: 'DENIED BY AGENCY',
        badgeTone: 'danger',
        summary:
          'Official municipal maintenance logs list only a routine 2-hour valve inspection on Oak Street. No reservoir shutdown order exists.',
        keyQuote:
          '"Public Notice #441: Crestview Reservoir remains at 94% capacity with normal service. Reports of a 10-day shutoff are completely false."',
        trustRating: 'Official Utility Docket',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'Domain & Masthead Audit',
        badgeText: 'ANONYMOUS SITE',
        badgeTone: 'danger',
        summary:
          'AlertWire24 lists no editors, no physical newsroom address, and no corrections policy. It monetizes panic traffic via pop-up ad networks.',
        keyQuote:
          '"WHOIS & Masthead Check: Registered 3 months ago via privacy proxy; 14 prior viral alerts retracted or debunked."',
        trustRating: 'Unaccountable Aggregator',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'Crestview Dispatch & Emergency Ops',
        badgeText: 'ZERO CORROBORATION',
        badgeTone: 'danger',
        summary:
          'Neither local emergency management nor any accredited newsroom has found a single primary document or named source supporting the shutdown claim.',
        keyQuote:
          '"Emergency Operations Center confirmed zero disruption to municipal drinking water supply for the upcoming week."',
        trustRating: 'Multi-Agency Confirmation',
      },
    ],
    correctVerdict: 'Uncorroborated',
    feedbackTitle: 'Anonymous Rumor With Zero Primary Backing',
    feedbackExplanation:
      'AlertWire24 amplified an anonymous forum post with no named sources, no municipal bulletin, and direct denial from Crestview Public Utilities. Publishing it would trigger public panic.',
    mediaLiteracyTakeaway:
      'Urgent "BREAKING" posts from anonymous aggregators require official primary corroboration before press.',
  },
  {
    id: 'case-1928-charter',
    caseCode: 'ARCH-03',
    categoryLabel: 'HISTORICAL DOCUMENT',
    headline: '1928 HARBOR CANAL CHARTER GUARANTEED TOLL-FREE PUBLIC FERRY CROSSINGS',
    outlet: 'Archival Dispatch',
    outletBadge: 'HISTORICAL FEATURE',
    outletTone: 'neutral',
    excerpt:
      '"Newly digitized municipal vaults confirm the original 1928 Harbor Charter included a binding clause keeping foot-passenger ferry crossings free of tolls."',
    deadlineSeconds: 85,
    exhibit: {
      kind: 'timeline',
      title: 'Harbor Canal Archival Record Trail',
      isMisleading: false,
      nodes: [
        {
          date: '1924',
          title: 'Channel Survey Filed',
          sourceTag: 'City Engineer Box 12',
          status: 'verified',
          redlineNote: 'Matches Vault Ledger #1924-08',
        },
        {
          date: '1928',
          title: 'Charter Art. IV Sec. 4B',
          sourceTag: 'Ratified Oct 14, 1928',
          status: 'verified',
          redlineNote: 'Verbatim toll-free ferry clause',
        },
        {
          date: '1931',
          title: 'North Channel Ferry Opens',
          sourceTag: 'Port Logbook Vol. 3',
          status: 'verified',
          redlineNote: 'Logged $0.00 foot-passenger fare',
        },
      ],
      redlineCallout: 'ALL ARCHIVAL DATES VERIFIED',
      redlineDetail:
        'Every date, section number, and charter quotation matches the digitized Municipal Archives ledger without alteration.',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: '1928 Municipal Charter (Vault Scan)',
        badgeText: 'PRIMARY MATCH',
        badgeTone: 'verified',
        summary:
          'Original signed parchment scan of Article IV, Section 4B contains the exact toll-free foot-passenger provision cited in the headline.',
        keyQuote:
          '"Art. IV, Sec. 4B: Foot-passenger ferry transit across the North Channel shall remain toll-free for all residents in perpetuity."',
        trustRating: 'Authenticated 1928 Primary Document',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'State Historical Society Registry',
        badgeText: 'TRANSPARENT NON-PROFIT',
        badgeTone: 'verified',
        summary:
          'Archival Dispatch is published by the non-profit State Historical Society, funded by public library endowments with peer-reviewed citations.',
        keyQuote:
          '"Disclosure: Open-access civic history journal with mandatory primary-source footnote verification."',
        trustRating: 'Public Academic Publisher',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'Bayview Univ. History Dept. & Council Minutes',
        badgeText: 'CORROBORATED',
        badgeTone: 'verified',
        summary:
          'Two maritime historians and the 1928 City Council ratification minutes independently confirm both the charter language and its 1931 implementation.',
        keyQuote:
          '"Council Minutes (Oct 14, 1928) record a 9–1 vote approving Section 4B specifically to protect dockworkers from crossing fees."',
        trustRating: 'Independent Academic & Archival Match',
      },
    ],
    correctVerdict: 'Verified',
    feedbackTitle: 'Primary Document & Independent Records Align',
    feedbackExplanation:
      'The claim accurately quotes Article IV, Section 4B of the digitized 1928 Charter, comes from a transparent non-profit archive, and is corroborated by contemporaneous council minutes.',
    mediaLiteracyTakeaway:
      'Tracing a historical claim back to the original primary record and corroborating minutes establishes high confidence.',
  },
  {
    id: 'case-solar-opinion',
    caseCode: 'EDIT-04',
    categoryLabel: 'SOCIAL SCREENSHOT',
    headline: "SUNSET PARK'S NEW SOLAR CANOPY IS AN EYESORE THAT RUINS DOWNTOWN'S SOUL",
    outlet: 'MetroView Commentary',
    outletBadge: 'CROPPED SCREENSHOT',
    outletTone: 'caution',
    excerpt:
      '"Installed in May with 140 panels, this clunky metal canopy is a soulless eyesore and a misguided vanity project that ruins our historic skyline."',
    deadlineSeconds: 80,
    exhibit: {
      kind: 'tone-analysis',
      title: 'Viral Excerpt & Attribution Scan',
      croppedHeader: 'GUEST EDITORIAL • OPINION COLUMN',
      segments: [
        { text: 'Installed in May with ', kind: 'normal' },
        { text: '140 solar panels', kind: 'fact' },
        { text: ', this ', kind: 'normal' },
        { text: 'clunky eyesore', kind: 'loaded' },
        { text: ' is a ', kind: 'normal' },
        { text: 'misguided vanity project', kind: 'loaded' },
        { text: ' that ', kind: 'normal' },
        { text: "ruins downtown's soul", kind: 'loaded' },
        { text: '.', kind: 'normal' },
      ],
      redlineCallout: 'CROPPED "OPINION" BANNER + VALUE JUDGMENTS',
      redlineDetail:
        'Viral share cropped out the "Guest Editorial" label. Words like "eyesore," "vanity project," and "ruins soul" are subjective judgments, not testable facts.',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: 'MetroView Original Web Page',
        badgeText: 'OPINION SECTION',
        badgeTone: 'caution',
        summary:
          'The live article sits inside MetroView’s "Guest Editorial" section with an explicit Opinion tag that was cropped out of the viral screenshot.',
        keyQuote:
          '"Section Banner: OPINION / GUEST COLUMN — Views expressed are those of the columnist and not a news report."',
        trustRating: 'Original Published Source',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'Author Bio & Ethics Disclosure',
        badgeText: 'EDITORIAL VOICE',
        badgeTone: 'neutral',
        summary:
          'Written by an independent architectural critic expressing personal aesthetic taste; no undisclosed corporate funding, but explicitly persuasive commentary.',
        keyQuote:
          '"Author Note: J. Mercer writes weekly architectural criticism and urban design commentary for MetroView."',
        trustRating: 'Disclosed Columnist',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'Civic Parks Resident Survey',
        badgeText: 'SUBJECTIVE TASTE',
        badgeTone: 'neutral',
        summary:
          'While 140 panels were indeed installed in May, whether the canopy "ruins downtown" cannot be proven true or false; residents polled 58% favorable, 31% unfavorable.',
        keyQuote:
          '"Parks Poll (n=1,200): 58% like the shade and clean power; 31% prefer the previous open-sky plaza design."',
        trustRating: 'Independent Public Poll',
      },
    ],
    correctVerdict: 'Opinion',
    feedbackTitle: 'Editorial Commentary Disguised as Hard News',
    feedbackExplanation:
      'Although the piece mentions one real detail (140 panels), its core claim ("eyesore that ruins downtown\'s soul") is a subjective aesthetic value judgment originally published as a Guest Editorial.',
    mediaLiteracyTakeaway:
      'Check if a viral screenshot cropped off an "Opinion" or "Editorial" header, and separate testable facts from loaded value words.',
  },
  {
    id: 'case-school-cherrypick',
    caseCode: 'WIRE-05',
    categoryLabel: 'POLICY CHART CLAIM',
    headline: 'LATER HIGH SCHOOL START TIME CAUSED ATTENDANCE TO COLLAPSE THIS SEMESTER',
    outlet: 'ParentWatch Blog',
    outletBadge: 'ADVOCACY BLOG',
    outletTone: 'caution',
    excerpt:
      '"Just look at the district numbers: as soon as the later bell schedule launched, student attendance plunged week after week in a total policy failure."',
    deadlineSeconds: 85,
    exhibit: {
      kind: 'line-chart',
      title: 'District High School Attendance (%)',
      unit: '%',
      shownMin: 86,
      shownMax: 96,
      fullMin: 84,
      fullMax: 98,
      isMisleading: true,
      baselineValue: 93.1,
      baselineLabel: 'Prior Year Avg (93.1%)',
      points: [
        { label: 'W1', value: 94.8, inCherryPickedWindow: true },
        { label: 'W2', value: 92.6, inCherryPickedWindow: true },
        { label: 'W3', value: 88.4, inCherryPickedWindow: true },
        { label: 'W6', value: 94.9 },
        { label: 'W10', value: 95.6 },
        { label: 'W14', value: 95.8 },
        { label: 'W16', value: 95.4 },
      ],
      redlineCallout: 'CHERRY-PICKED 3-WEEK WINDOW',
      redlineDetail:
        'Blog isolated Weeks 1–3 during a regional flu outbreak and hid Weeks 6–16, when full-semester attendance climbed to 95.4% (+2.3% above last year).',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: 'District Full-Semester Attendance Registry',
        badgeText: 'FULL DATASET',
        badgeTone: 'verified',
        summary:
          'Full 16-week records show average attendance reached 95.4%—up from 93.1% the prior year. Week 3 dipped solely during a county-wide flu spike.',
        keyQuote:
          '"Semester Summary: Overall attendance rose +2.3 pts YoY. Week 3 dip (88.4%) matched county health flu absenteeism across all grades."',
        trustRating: 'Official District Dataset',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'Campaign Committee Filing',
        badgeText: 'SINGLE-ISSUE LOBBY',
        badgeTone: 'danger',
        summary:
          'ParentWatch Blog is operated by the Early Bell Coalition, a political committee organized specifically to overturn the new schedule before fall.',
        keyQuote:
          '"Committee Charter: Formed to campaign for reinstatement of the 7:15 AM high school start schedule."',
        trustRating: 'Advocacy Campaign Site',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'State Education Bureau Audit',
        badgeText: 'CONTEXT OMITTED',
        badgeTone: 'caution',
        summary:
          'State auditors confirmed the blog’s 3-week excerpt used real weekly numbers but omitted the flu advisory and the remaining 13 weeks of recovery.',
        keyQuote:
          '"Independent Review: Evaluating only Weeks 1–3 produces a false downward trend contradicted by full-term outcomes."',
        trustRating: 'Independent State Audit',
      },
    ],
    correctVerdict: 'Misleading Context',
    feedbackTitle: 'Cherry-Picked Date Range Hid Full-Term Recovery',
    feedbackExplanation:
      'ParentWatch Blog used three real early-semester data points during a flu outbreak while omitting the next 13 weeks, where attendance rebounded to 95.4%—higher than the previous year.',
    mediaLiteracyTakeaway:
      'Beware of narrow time windows on trend charts; inspect the full dataset and external confounding events.',
  },
  {
    id: 'case-wetland-verified',
    caseCode: 'SCI-06',
    categoryLabel: 'SCIENCE & CIVIC REPORT',
    headline: 'COASTAL WETLAND RESTORATION CUT STORM SURGE FLOODING BY 38% OVER 5 YEARS',
    outlet: 'Bayland Science Desk',
    outletBadge: 'PEER-REVIEWED REPORT',
    outletTone: 'verified',
    excerpt:
      '"Five years of tide-gauge monitoring across 12 restored marsh basins confirm a 38% median drop in peak storm-surge flood extent compared to pre-project baselines."',
    deadlineSeconds: 85,
    exhibit: {
      kind: 'bar-chart',
      title: 'Mean Storm-Surge Flood Area (% of Basin)',
      unit: '%',
      shownMin: 0,
      shownMax: 50,
      trueMin: 0,
      trueMax: 50,
      isMisleading: false,
      data: [
        { label: 'Pre-2021', value: 42.0 },
        { label: 'Yr 1', value: 36.5 },
        { label: 'Yr 3', value: 30.1 },
        { label: 'Yr 5', value: 26.0 },
      ],
      redlineCallout: 'ZERO-ANCHORED AXIS • FULL 5-YEAR SAMPLE',
      redlineDetail:
        'Vertical axis begins honestly at 0%. Flood area declined from 42.0% to 26.0%—an exact 38.1% relative reduction matching Table 3.',
    },
    sources: [
      {
        id: 'primary',
        tabLabel: 'Primary Source',
        sourceName: 'Coastal Hydrological Survey (5-Yr Study)',
        badgeText: 'PEER-REVIEWED',
        badgeTone: 'verified',
        summary:
          'Open-access peer-reviewed paper documents tide-gauge and aerial data across all 12 basins, reporting a 38.1% median reduction (42.0% down to 26.0%).',
        keyQuote:
          '"Table 3: Restored marsh buffers reduced inundated basin acreage by 38.1% (CI 34%–42%) across 19 recorded coastal storm events."',
        trustRating: 'Peer-Reviewed Primary Study',
      },
      {
        id: 'funding',
        tabLabel: 'Funding & Bias',
        sourceName: 'University Grant Disclosure',
        badgeText: 'PUBLIC RESEARCH GRANT',
        badgeTone: 'verified',
        summary:
          'Funded via competitive public university environmental grants with published raw sensor CSVs and zero commercial developer conflicts.',
        keyQuote:
          '"Conflict Statement: Authors report no financial ties to contractors; full tide-sensor datasets archived publicly."',
        trustRating: 'Transparent Public Funding',
      },
      {
        id: 'corroboration',
        tabLabel: 'Corroboration',
        sourceName: 'National Weather Obs. & Flood District',
        badgeText: 'REPLICATED',
        badgeTone: 'verified',
        summary:
          'Independent satellite radar analysis by the National Weather Observatory and Regional Flood Control District replicated the ~38% flood reduction.',
        keyQuote:
          '"Satellite flood-mask comparison independently confirms a 37–39% reduction in peak surge intrusion across the restored coastline."',
        trustRating: '2 Independent Scientific Agencies',
      },
    ],
    correctVerdict: 'Verified',
    feedbackTitle: 'Honest Chart, Peer-Reviewed Data & Independent Replication',
    feedbackExplanation:
      'The headline matches the primary 5-year hydrological study, the bar chart uses an honest zero-anchored y-axis, funding is transparent, and two independent agencies replicated the finding.',
    mediaLiteracyTakeaway:
      'When primary data, honest visual scaling, funding transparency, and independent corroboration all align, a claim is cleared for press.',
  },
];

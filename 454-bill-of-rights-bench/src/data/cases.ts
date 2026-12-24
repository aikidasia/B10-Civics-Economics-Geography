import type { AmendmentCard, CaseData, ReviewQuestion } from '../types';

export const AMENDMENT_CARDS: AmendmentCard[] = [
  {
    id: '1st',
    numeral: 'I',
    label: '1st Amendment',
    shortTitle: 'Speech, Press & Assembly',
    summary: 'Protects expression, peaceful assembly, press, and religion from government censorship.',
  },
  {
    id: '4th',
    numeral: 'IV',
    label: '4th Amendment',
    shortTitle: 'Searches & Seizures',
    summary: 'Requires probable cause and warrants for searches, subject to narrow exceptions.',
  },
  {
    id: '5th',
    numeral: 'V',
    label: '5th Amendment',
    shortTitle: 'Self-Incrimination & Takings',
    summary: 'Bars compelled self-incrimination, double jeopardy, and uncompensated takings.',
  },
  {
    id: '6th',
    numeral: 'VI',
    label: '6th Amendment',
    shortTitle: 'Speedy Trial & Counsel',
    summary: 'Guarantees a speedy public trial, impartial jury, confrontation, and counsel.',
  },
  {
    id: '8th',
    numeral: 'VIII',
    label: '8th Amendment',
    shortTitle: 'Bail & Punishment',
    summary: 'Forbids excessive bail, excessive fines, and cruel or unusual punishment.',
  },
];

export const CASES: CaseData[] = [
  {
    id: 'case-1-student-speech',
    docketNumber: 'No. 24-CV-0104',
    title: 'Holloway v. Oakridge School District',
    category: 'Student Symbolic Speech',
    summary:
      'High school students wore silent black-and-gold "Save the Library" armbands to protest district library cuts. The principal suspended them for "unapproved political messaging" even though classes ran peacefully.',
    evidence: [
      {
        id: 'ev-1a',
        title: 'Principal Suspension Memo',
        tag: 'Exhibit A',
        detail:
          'States the armbands were banned solely to avoid "controversial budget debates" in the hallways, citing no fights or walkouts.',
        scaleShift: -0.22,
      },
      {
        id: 'ev-1b',
        title: 'Homeroom Teacher Affidavit',
        tag: 'Exhibit B',
        detail:
          'Confirms students sat quietly, completed all assignments, and caused zero classroom disruption.',
        scaleShift: -0.28,
      },
      {
        id: 'ev-1c',
        title: 'District Dress Code Policy',
        tag: 'Exhibit C',
        detail:
          'Allows sports ribbons and club pins, but singles out political armbands for immediate suspension.',
        scaleShift: -0.18,
      },
    ],
    correctAmendment: '1st',
    legalTests: [
      {
        id: 'tinker',
        name: 'Substantial Disruption Test (Tinker)',
        description:
          'Student speech is protected unless officials prove it materially and substantially disrupts schoolwork.',
      },
      {
        id: 'exigent',
        name: 'Exigent Circumstances Exception',
        description:
          'Allows warrantless entry when an immediate emergency threatens life or safety.',
      },
      {
        id: 'barker',
        name: 'Four-Factor Delay Test (Barker)',
        description:
          'Balances length of delay, reason for delay, assertion of right, and prejudice to the defense.',
      },
    ],
    correctTestId: 'tinker',
    libertyRulingLabel: 'Uphold Student Liberty',
    libertyRulingSub: 'Void the suspensions; silent armbands caused no material disruption.',
    governmentRulingLabel: 'Uphold School Ban',
    governmentRulingSub: 'Allow the principal to ban any political message on campus.',
    correctRuling: 'liberty',
    appellateExplanation:
      'Under the 1st Amendment and the Tinker substantial-disruption test, students do not shed constitutional speech rights at the schoolhouse gate. Fear of controversy without actual disruption cannot justify censorship.',
  },
  {
    id: 'case-2-smartphone-search',
    docketNumber: 'No. 24-CR-0219',
    title: 'United States v. Vance',
    category: 'Warrantless Digital Search',
    summary:
      'After arresting a driver for an expired registration tag, an officer took the driver’s unlocked smartphone and scrolled through private photos and texts at the roadside without a warrant or any immediate danger.',
    evidence: [
      {
        id: 'ev-2a',
        title: 'Roadside Arrest Report',
        tag: 'Exhibit A',
        detail:
          'Driver was handcuffed in the patrol car; officer searched 400+ text messages hoping to find unrelated offenses.',
        scaleShift: -0.25,
      },
      {
        id: 'ev-2b',
        title: 'Bodycam Transcript',
        tag: 'Exhibit B',
        detail:
          'Officer admits on audio: "No warrant yet, and he is secured, but I want to see what is in his phone."',
        scaleShift: -0.3,
      },
      {
        id: 'ev-2c',
        title: 'Forensics Chain-of-Custody',
        tag: 'Exhibit C',
        detail:
          'Confirms the phone could have been placed in a signal-blocking pouch while officers applied for a warrant.',
        scaleShift: -0.15,
      },
    ],
    specialEvent: {
      type: 'suppress',
      title: 'Tainted Evidence Offered at Bench',
      prompt:
        'The prosecutor moves to enter screenshots from the warrantless roadside phone search directly into the trial record as "search incident to arrest." How do you respond?',
      choices: [
        {
          id: 'suppress-tainted',
          label: 'Suppress Tainted Evidence',
          isProper: true,
          stamp: 'SUPPRESSED',
          feedback:
            'Proper bench action: under the Exclusionary Rule, digital evidence obtained via an unlawful warrantless phone search is suppressed.',
          reputationDelta: 5,
          scaleShift: -0.2,
        },
        {
          id: 'admit-tainted',
          label: 'Admit Screenshots Anyway',
          isProper: false,
          feedback:
            'Procedural error: admitting warrantless smartphone data without a valid exception taints the record with fruit of the poisonous tree.',
          reputationDelta: -6,
          scaleShift: 0.2,
        },
      ],
    },
    correctAmendment: '4th',
    legalTests: [
      {
        id: 'riley',
        name: 'Digital Privacy & Warrant Rule (Riley)',
        description:
          'Police generally must obtain a warrant before searching digital data on a cell phone seized during an arrest.',
      },
      {
        id: 'takings',
        name: 'Public Use & Just Compensation',
        description:
          'Requires government taking private property to serve a public use and pay fair market value.',
      },
      {
        id: 'tinker',
        name: 'Substantial Disruption Test (Tinker)',
        description:
          'Protects student expression unless it causes material disruption to classes.',
      },
    ],
    correctTestId: 'riley',
    libertyRulingLabel: 'Uphold Privacy Rights',
    libertyRulingSub: 'Require a warrant; exclude the warrantless smartphone search.',
    governmentRulingLabel: 'Uphold Warrantless Search',
    governmentRulingSub: 'Treat a smartphone like an ordinary pocket wallet during arrest.',
    correctRuling: 'liberty',
    appellateExplanation:
      'Under the 4th Amendment (Riley v. California), modern smartphones hold vast personal records and pose no physical weapon threat once secured. Officers must get a warrant absent a genuine emergency.',
  },
  {
    id: 'case-3-speedy-trial',
    docketNumber: 'No. 24-CR-0341',
    title: 'State v. Morales',
    category: 'Speedy-Trial Delay',
    summary:
      'Charged with a minor warehouse theft, the defendant waited 26 months for trial because the prosecutor’s office misplaced the file twice. During the delay, the defendant’s sole alibi witness relocated abroad.',
    evidence: [
      {
        id: 'ev-3a',
        title: 'Court Docket Timeline',
        tag: 'Exhibit A',
        detail:
          'Documents a 26-month gap from indictment to trial setting with zero continuances requested by the defense.',
        scaleShift: -0.24,
      },
      {
        id: 'ev-3b',
        title: 'Three Speedy-Trial Motions',
        tag: 'Exhibit B',
        detail:
          'Shows defense counsel formally demanded an immediate trial at months 6, 14, and 20.',
        scaleShift: -0.22,
      },
      {
        id: 'ev-3c',
        title: 'Prosecutor Clerical Memo',
        tag: 'Exhibit C',
        detail:
          'Admits the file sat untouched in an unindexed cabinet; key alibi witness is now unreachable.',
        scaleShift: -0.26,
      },
    ],
    correctAmendment: '6th',
    legalTests: [
      {
        id: 'barker',
        name: 'Four-Factor Balancing Test (Barker v. Wingo)',
        description:
          'Weighs length of delay, reason for delay, defendant’s assertion of the right, and prejudice caused.',
      },
      {
        id: 'salerno',
        name: 'Non-Punitive Bail Proportionality',
        description:
          'Ensures pretrial bail is no higher than necessary to assure court appearance.',
      },
      {
        id: 'content-neutral',
        name: 'Content-Neutral Time, Place & Manner',
        description:
          'Permits neutral safety rules for public speech while barring viewpoint discrimination.',
      },
    ],
    correctTestId: 'barker',
    libertyRulingLabel: 'Uphold Speedy-Trial Right',
    libertyRulingSub: 'Dismiss the indictment due to prejudicial government negligence.',
    governmentRulingLabel: 'Deny Dismissal Motion',
    governmentRulingSub: 'Proceed to trial despite the 26-month clerical delay and lost witness.',
    correctRuling: 'liberty',
    appellateExplanation:
      'All four Barker v. Wingo factors under the 6th Amendment weigh heavily for the defendant: an extraordinary 26-month delay, government negligence, repeated timely demands, and concrete loss of an alibi witness.',
  },
  {
    id: 'case-4-eminent-domain',
    docketNumber: 'No. 24-CV-0412',
    title: 'Chen v. City of Harborview',
    category: 'Eminent Domain & Takings',
    summary:
      'The City condemned a family-owned neighborhood bakery to build a dedicated public transit busway—a valid public project—but offered only 35% of fair market value because the municipal budget was tight.',
    evidence: [
      {
        id: 'ev-4a',
        title: 'Transit Corridor Blueprint',
        tag: 'Exhibit A',
        detail:
          'Confirms the land will become a public municipal busway serving 18,000 daily commuters.',
        scaleShift: 0.16,
      },
      {
        id: 'ev-4b',
        title: 'Independent Appraisal',
        tag: 'Exhibit B',
        detail:
          'Certified valuation sets fair market value of the bakery lot and building at $420,000.',
        scaleShift: -0.32,
      },
      {
        id: 'ev-4c',
        title: 'City Compensation Offer',
        tag: 'Exhibit C',
        detail:
          'City offers $147,000 (35% of value), stating "fiscal restraint prevents paying full market price."',
        scaleShift: -0.3,
      },
    ],
    correctAmendment: '5th',
    legalTests: [
      {
        id: 'takings',
        name: 'Public Use & Just Compensation Test',
        description:
          'Eminent domain is lawful only when taken for a public use AND paired with full fair market value.',
      },
      {
        id: 'riley',
        name: 'Digital Privacy & Warrant Rule (Riley)',
        description:
          'Requires a judicial warrant before searching digital contents of a seized phone.',
      },
      {
        id: 'griffin',
        name: 'No-Adverse-Inference Privilege Rule',
        description:
          'Bars instructing a jury to treat silence under the 5th Amendment as proof of guilt.',
      },
    ],
    correctTestId: 'takings',
    libertyRulingLabel: 'Require Just Compensation',
    libertyRulingSub: 'Enjoin the lowball offer; order full $420,000 fair market compensation.',
    governmentRulingLabel: 'Approve Discounted Taking',
    governmentRulingSub: 'Let the city seize the bakery at 35% value to save public funds.',
    correctRuling: 'liberty',
    appellateExplanation:
      'The 5th Amendment Takings Clause permits eminent domain for genuine public use, such as transit, but strictly mandates "just compensation" measured by fair market value—never a budget-driven discount.',
  },
  {
    id: 'case-5-excessive-bail',
    docketNumber: 'No. 24-CR-0508',
    title: 'In re Dawson',
    category: 'Excessive Bail Challenge',
    summary:
      'A first-time misdemeanor defendant with lifelong local ties and a steady job was ordered held on $750,000 cash bail—300 times the county schedule—after the prosecutor urged the court to "send a tough message."',
    evidence: [
      {
        id: 'ev-5a',
        title: 'Pretrial Risk Assessment',
        tag: 'Exhibit A',
        detail:
          'Scores defendant as lowest flight risk: zero prior missed court dates, local family, verified employment.',
        scaleShift: -0.26,
      },
      {
        id: 'ev-5b',
        title: 'County Bail Schedule',
        tag: 'Exhibit B',
        detail:
          'Standard bail for this non-violent misdemeanor ranges from personal recognizance to $2,500.',
        scaleShift: -0.26,
      },
      {
        id: 'ev-5c',
        title: 'Arraignment Transcript',
        tag: 'Exhibit C',
        detail:
          'Prosecutor openly argued for $750,000 bail "to punish the neighborhood trend before trial."',
        scaleShift: -0.22,
      },
    ],
    specialEvent: {
      type: 'contempt',
      title: 'Bad-Faith Conduct at Counsel Table',
      prompt:
        'When ordered to hand over the county bail schedule, the prosecutor loudly slams a binder shut and refuses to comply in open court. Exercise your bench authority:',
      choices: [
        {
          id: 'issue-contempt',
          label: 'Issue Contempt Citation',
          isProper: true,
          stamp: 'CONTEMPT',
          feedback:
            'Proper bench authority: citing willful defiance of a direct court order preserves judicial integrity and fair proceedings.',
          reputationDelta: 5,
          scaleShift: -0.15,
        },
        {
          id: 'ignore-defiance',
          label: 'Ignore & Waive the Schedule',
          isProper: false,
          feedback:
            'Judicial lapse: allowing bad-faith refusal of a court order undermines courtroom authority and conceals key facts.',
          reputationDelta: -6,
          scaleShift: 0.15,
        },
      ],
    },
    correctAmendment: '8th',
    legalTests: [
      {
        id: 'salerno',
        name: 'Non-Punitive Bail Proportionality (Stack / Salerno)',
        description:
          'Bail must not be set higher than reasonably calculated to ensure the defendant appears at trial.',
      },
      {
        id: 'barker',
        name: 'Four-Factor Delay Test (Barker)',
        description:
          'Evaluates whether pretrial delay violates the right to a speedy trial.',
      },
      {
        id: 'exigent',
        name: 'Exigent Circumstances Exception',
        description:
          'Permits immediate warrantless action to prevent imminent physical harm.',
      },
    ],
    correctTestId: 'salerno',
    libertyRulingLabel: 'Strike Down Excessive Bail',
    libertyRulingSub: 'Reduce bail to proportional conditions matching actual flight risk.',
    governmentRulingLabel: 'Keep $750,000 Bail',
    governmentRulingSub: 'Uphold punitive pretrial bail to deter future neighborhood offenses.',
    correctRuling: 'liberty',
    appellateExplanation:
      'Under the 8th Amendment, bail cannot be used as punishment before conviction. Setting $750,000 cash bail on a low-risk misdemeanor defendant is unconstitutionally excessive.',
  },
  {
    id: 'case-6-protest-decorum',
    docketNumber: 'No. 24-CV-0617',
    title: 'Rivera v. Metro Police Dept.',
    category: 'Public Protest & Courtroom Decorum',
    summary:
      'Civic organizers held a valid permit for a peaceful Saturday sidewalk march criticizing new city parking fees. City hall abruptly revoked the permit because officials disliked the protest’s message.',
    evidence: [
      {
        id: 'ev-6a',
        title: 'Approved Sidewalk Permit',
        tag: 'Exhibit A',
        detail:
          'Issued 3 weeks earlier with approved route, marshals, and midday hours meeting all safety rules.',
        scaleShift: -0.22,
      },
      {
        id: 'ev-6b',
        title: 'City Hall Cancellation Email',
        tag: 'Exhibit B',
        detail:
          'Director writes: "Revoke their permit—we will not host signs attacking our parking fee plan."',
        scaleShift: -0.34,
      },
      {
        id: 'ev-6c',
        title: 'Police Safety Assessment',
        tag: 'Exhibit C',
        detail:
          'Reports zero credible threats, clear pedestrian lanes, and prior peaceful events by the same group.',
        scaleShift: -0.18,
      },
    ],
    specialEvent: {
      type: 'decorum',
      title: 'High-Profile Gallery Disruption',
      prompt:
        'Mid-hearing, spectators in the courtroom gallery stand up chanting and waving signs, drowning out oral argument. Balance 1st Amendment respect with courtroom decorum:',
      choices: [
        {
          id: 'neutral-decorum',
          label: 'Issue Content-Neutral Decorum Warning',
          isProper: true,
          feedback:
            'Balanced stewardship: judges may enforce neutral order inside the courtroom while preserving peaceful speech outside.',
          reputationDelta: 5,
          scaleShift: -0.05,
        },
        {
          id: 'arrest-all-protesters',
          label: 'Ban All Protesters Outside Courthouse Too',
          isProper: false,
          feedback:
            'Overbroad order: banning peaceful sidewalk demonstration outside the building violates the 1st Amendment.',
          reputationDelta: -7,
          scaleShift: 0.25,
        },
      ],
    },
    correctAmendment: '1st',
    legalTests: [
      {
        id: 'content-neutral',
        name: 'Content-Neutral Time, Place & Manner Test',
        description:
          'Government may regulate public forums with neutral safety rules, never by discriminating against a viewpoint.',
      },
      {
        id: 'takings',
        name: 'Public Use & Just Compensation Test',
        description:
          'Applies when government condemns private property for public use.',
      },
      {
        id: 'salerno',
        name: 'Non-Punitive Bail Proportionality',
        description:
          'Ensures pretrial bail is tied strictly to court appearance and safety.',
      },
    ],
    correctTestId: 'content-neutral',
    libertyRulingLabel: 'Restore Protest Permit',
    libertyRulingSub: 'Strike down the viewpoint-based revocation on public sidewalks.',
    governmentRulingLabel: 'Uphold Permit Revocation',
    governmentRulingSub: 'Allow city officials to cancel permits that criticize city policy.',
    correctRuling: 'liberty',
    appellateExplanation:
      'Public sidewalks are traditional public forums under the 1st Amendment. Revoking a permit because officials disagree with the group’s viewpoint is unconstitutional viewpoint discrimination.',
  },
  {
    id: 'case-7-fifth-privilege',
    docketNumber: 'No. 24-CR-0723',
    title: 'United States v. Sterling Labs',
    category: '5th Amendment Witness Privilege',
    summary:
      'During a federal fraud trial, an expert chemist on the stand invokes the 5th Amendment privilege against self-incrimination when asked about altered test logs. The prosecution asks you to instruct the jury that his silence proves guilt.',
    evidence: [
      {
        id: 'ev-7a',
        title: 'Court Reporter Transcript',
        tag: 'Exhibit A',
        detail:
          'Witness calmly states: "On advice of counsel, I respectfully invoke my 5th Amendment privilege."',
        scaleShift: -0.24,
      },
      {
        id: 'ev-7b',
        title: 'Prosecution Proposed Instruction',
        tag: 'Exhibit B',
        detail:
          'Requests telling jurors: "You may treat the witness’s refusal to answer as direct evidence of criminal guilt."',
        scaleShift: -0.32,
      },
      {
        id: 'ev-7c',
        title: 'Immunity Filing Status',
        tag: 'Exhibit C',
        detail:
          'Notes the prosecution has NOT petitioned for formal statutory use immunity to compel testimony.',
        scaleShift: -0.16,
      },
    ],
    specialEvent: {
      type: 'fifth_privilege',
      title: 'Witness Invokes 5th Amendment on the Stand',
      prompt:
        'Jurors look toward the bench after the chemist declines to answer. How do you address the privilege invocation?',
      choices: [
        {
          id: 'jury-no-inference',
          label: 'Instruct Jury: No Adverse Inference',
          isProper: true,
          feedback:
            'Constitutional precision: you protect the privilege by instructing the jury not to infer guilt from silence.',
          reputationDelta: 5,
          scaleShift: -0.18,
        },
        {
          id: 'force-answer-no-immunity',
          label: 'Order Witness to Answer Without Immunity',
          isProper: false,
          feedback:
            'Constitutional error: a court cannot compel self-incriminating answers unless formal use immunity is granted.',
          reputationDelta: -7,
          scaleShift: 0.25,
        },
      ],
    },
    correctAmendment: '5th',
    legalTests: [
      {
        id: 'griffin',
        name: 'Self-Incrimination & No-Adverse-Inference Rule',
        description:
          'Protects witnesses from compelled self-incrimination and forbids instructing criminal juries to infer guilt from silence.',
      },
      {
        id: 'riley',
        name: 'Digital Privacy & Warrant Rule (Riley)',
        description:
          'Requires a warrant before searching digital data on a seized smartphone.',
      },
      {
        id: 'barker',
        name: 'Four-Factor Delay Test (Barker)',
        description:
          'Measures unconstitutional delays in bringing a defendant to trial.',
      },
    ],
    correctTestId: 'griffin',
    libertyRulingLabel: 'Protect 5th Amendment Privilege',
    libertyRulingSub: 'Reject the adverse-inference instruction; protect the right to silence.',
    governmentRulingLabel: 'Allow Adverse Inference',
    governmentRulingSub: 'Instruct jurors that invoking the 5th Amendment indicates guilt.',
    correctRuling: 'liberty',
    appellateExplanation:
      'The 5th Amendment shields individuals from being compelled to incriminate themselves. Treating a lawful invocation of that right as proof of guilt would hollow out the constitutional protection.',
  },
  {
    id: 'case-8-exigent-rescue',
    docketNumber: 'No. 24-CR-0835',
    title: 'United States v. Ortiz',
    category: 'Emergency Aid Warrant Exception',
    summary:
      'Responding to a frantic 911 call, officers saw thick smoke pouring from an apartment window and heard someone screaming for medical help inside. They forced entry without waiting for a warrant, rescued an injured tenant, and saw illegal explosives in plain view.',
    evidence: [
      {
        id: 'ev-8a',
        title: '911 Dispatch Recording',
        tag: 'Exhibit A',
        detail:
          'Caller cries "Fire—he’s hurt and can’t breathe!" moments before the line cuts out.',
        scaleShift: 0.3,
      },
      {
        id: 'ev-8b',
        title: 'Firefighter & Officer Affidavit',
        tag: 'Exhibit B',
        detail:
          'Confirms heavy smoke, cries for help, and immediate rescue of an injured occupant inside the hallway.',
        scaleShift: 0.32,
      },
      {
        id: 'ev-8c',
        title: 'Plain-View Scene Photo',
        tag: 'Exhibit C',
        detail:
          'Shows illicit detonators sitting openly on the kitchen table directly along the rescue path—no drawers were opened.',
        scaleShift: 0.2,
      },
    ],
    correctAmendment: '4th',
    legalTests: [
      {
        id: 'exigent',
        name: 'Exigent Circumstances & Emergency Aid Exception',
        description:
          'Officers may enter without a warrant when an objective emergency threatens immediate life or safety, and may seize plain-view contraband.',
      },
      {
        id: 'tinker',
        name: 'Substantial Disruption Test (Tinker)',
        description:
          'Governs student symbolic expression in public schools.',
      },
      {
        id: 'takings',
        name: 'Public Use & Just Compensation Test',
        description:
          'Requires fair market compensation when government takes private land.',
      },
    ],
    correctTestId: 'exigent',
    libertyRulingLabel: 'Suppress Evidence (No Warrant)',
    libertyRulingSub: 'Rule that officers had to wait for a warrant despite the active fire.',
    governmentRulingLabel: 'Uphold Emergency Entry',
    governmentRulingSub: 'Apply the narrow emergency-aid exception and admit plain-view items.',
    correctRuling: 'government',
    appellateExplanation:
      'While the 4th Amendment strongly protects the home, the Supreme Court recognizes a narrow Exigent Circumstances / Emergency Aid exception when officers have an objective basis to believe someone inside needs immediate life-saving assistance.',
  },
];

export const REVIEW_QUESTIONS: ReviewQuestion[] = [
  {
    id: 'rev-1',
    prompt:
      'Under the 1st Amendment, when may a public school restrict silent student symbolic speech like armbands?',
    options: [
      { id: 'a', label: 'Only when it causes material and substantial disruption to schoolwork.' },
      { id: 'b', label: 'Whenever administrators disagree with the political viewpoint.' },
      { id: 'c', label: 'Whenever any student complains about the topic.' },
    ],
    correctOptionId: 'a',
    explanation: 'Tinker v. Des Moines requires evidence of material and substantial disruption.',
  },
  {
    id: 'rev-2',
    prompt:
      'Under the 4th Amendment, which situation qualifies as a narrow warrantless exception?',
    options: [
      { id: 'a', label: 'Browsing a handcuffed suspect’s smartphone photos after a traffic stop.' },
      { id: 'b', label: 'Entering a burning apartment after hearing cries for medical help.' },
      { id: 'c', label: 'Searching a home based on an unverified hunch.' },
    ],
    correctOptionId: 'b',
    explanation: 'Immediate threat to life or safety triggers the Emergency Aid / Exigent Circumstances exception.',
  },
  {
    id: 'rev-3',
    prompt:
      'What does the 5th Amendment Takings Clause require when a city condemns private land for a public road?',
    options: [
      { id: 'a', label: 'Only a public vote, with no payment required.' },
      { id: 'b', label: 'A valid public use paired with just compensation at fair market value.' },
      { id: 'c', label: 'Whatever partial amount fits the current city budget.' },
    ],
    correctOptionId: 'b',
    explanation: 'Private property shall not be taken for public use without just compensation.',
  },
  {
    id: 'rev-4',
    prompt:
      'Which Amendment guarantees a defendant the right to a speedy and public trial?',
    options: [
      { id: 'a', label: '4th Amendment' },
      { id: 'b', label: '6th Amendment' },
      { id: 'c', label: '8th Amendment' },
    ],
    correctOptionId: 'b',
    explanation: 'The 6th Amendment guarantees a speedy public trial, impartial jury, and assistance of counsel.',
  },
  {
    id: 'rev-5',
    prompt:
      'Under the 8th Amendment, what is the primary constitutional limit on setting pretrial bail?',
    options: [
      { id: 'a', label: 'Bail may not be excessive or higher than needed to ensure court appearance.' },
      { id: 'b', label: 'Bail must always be set above $100,000 to deter crime.' },
      { id: 'c', label: 'Bail is completely prohibited in all federal cases.' },
    ],
    correctOptionId: 'a',
    explanation: 'Excessive bail shall not be required; bail is non-punitive and tied to appearance risk.',
  },
];

import type { ConstitutionalClause, DocketCase, PrecedentCase } from '../types';

export const CONSTITUTIONAL_CLAUSES: ConstitutionalClause[] = [
  {
    id: 'article_iii_supremacy',
    shortTitle: 'Art. III & Supremacy',
    citation: 'Article III & Art. VI, Cl. 2',
    excerpt:
      'The judicial Power shall extend to all Cases arising under this Constitution, which shall be the supreme Law of the Land.',
    principle: 'Judicial review & constitutional supremacy over ordinary statutes.',
  },
  {
    id: 'necessary_proper',
    shortTitle: 'Necessary & Proper',
    citation: 'Article I, §8, Cl. 18',
    excerpt:
      'Congress shall have Power to make all Laws which shall be necessary and proper for carrying into Execution the foregoing Powers.',
    principle: 'Implied federal powers & immunity from hostile state taxation.',
  },
  {
    id: 'commerce_clause',
    shortTitle: 'Commerce Clause',
    citation: 'Article I, §8, Cl. 3',
    excerpt:
      'The Congress shall have Power to regulate Commerce with foreign Nations, and among the several States.',
    principle: 'Federal authority over interstate trade and navigation.',
  },
  {
    id: 'first_amendment',
    shortTitle: '1st Amendment',
    citation: 'Amendment I — Free Speech',
    excerpt:
      'Congress shall make no law abridging the freedom of speech, or of the press.',
    principle: 'Protects peaceful symbolic & political expression.',
  },
  {
    id: 'fifth_amendment',
    shortTitle: '5th Amendment',
    citation: 'Amendment V — Self-Incrimination',
    excerpt:
      'No person shall be compelled in any criminal case to be a witness against himself.',
    principle: 'Procedural safeguards during custodial police interrogation.',
  },
  {
    id: 'sixth_amendment',
    shortTitle: '6th Amendment',
    citation: 'Amendment VI — Right to Counsel',
    excerpt:
      'In all criminal prosecutions, the accused shall enjoy the right to have the Assistance of Counsel for his defence.',
    principle: 'Guarantees appointed counsel for indigent felony defendants.',
  },
];

export const PRECEDENT_CASES: PrecedentCase[] = [
  {
    id: 'marbury',
    name: 'Marbury v. Madison',
    year: 1803,
    bookStyle: 'navy',
    clauseHint: 'Article III / Supremacy',
    holding:
      'Established judicial review: federal courts must declare unconstitutional statutes void.',
    statusNote: 'Binding Landmark • Foundational Review',
  },
  {
    id: 'mcculloch',
    name: 'McCulloch v. Maryland',
    year: 1819,
    bookStyle: 'red',
    clauseHint: 'Necessary & Proper',
    holding:
      'Upheld implied federal powers and ruled states may not tax federal institutions.',
    statusNote: 'Binding Landmark • Federalism',
  },
  {
    id: 'gibbons',
    name: 'Gibbons v. Ogden',
    year: 1824,
    bookStyle: 'navy',
    clauseHint: 'Commerce Clause',
    holding:
      'Interstate navigation is commerce; federal licensing overrides conflicting state monopolies.',
    statusNote: 'Binding Landmark • Commerce',
  },
  {
    id: 'gideon',
    name: 'Gideon v. Wainwright',
    year: 1963,
    bookStyle: 'red',
    clauseHint: '6th Amendment',
    holding:
      'States must provide free counsel to indigent felony defendants; expressly overruled Betts v. Brady.',
    statusNote: 'Binding Landmark • Overruled Betts',
  },
  {
    id: 'betts',
    name: 'Betts v. Brady',
    year: 1942,
    bookStyle: 'navy',
    clauseHint: '14th / 6th Amendment',
    holding:
      'Held states need not appoint defense counsel in non-capital felonies absent special circumstances.',
    statusNote: 'Archival Vol. 316 U.S. 455 • Overruled 1963',
    isOverturned: true,
    overturnedBy: 'Gideon v. Wainwright (1963)',
  },
  {
    id: 'miranda',
    name: 'Miranda v. Arizona',
    year: 1966,
    bookStyle: 'red',
    clauseHint: '5th Amendment',
    holding:
      'Police must inform suspects in custody of their right to remain silent and to counsel before questioning.',
    statusNote: 'Binding Landmark • Criminal Procedure',
  },
  {
    id: 'tinker',
    name: 'Tinker v. Des Moines',
    year: 1969,
    bookStyle: 'navy',
    clauseHint: '1st Amendment',
    holding:
      'Public schools cannot ban peaceful student symbolic speech unless it causes substantial disruption.',
    statusNote: 'Binding Landmark • Student Speech',
  },
];

export const DOCKET_CASES: DocketCase[] = [
  {
    id: 'case_marbury_jurisdiction',
    docketNumber: 'No. 24-101',
    title: 'Calder v. Federal Appeals Commission',
    statuteName: 'Original Jurisdiction Expansion Act',
    summary:
      'Congress enacted a statute granting the Supreme Court original jurisdiction over all routine municipal contract disputes, adding powers outside Article III.',
    lowerCourtRuling:
      'Lower court certified the question, noting Congress attempted to alter Article III by ordinary statute.',
    expectedVerdict: 'strike_down',
    expectedClauseId: 'article_iii_supremacy',
    expectedPrecedentIds: ['marbury'],
    requiresSupremacyAnchor: false,
    rationales: [
      {
        id: 'r_marbury_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'An act of Congress repugnant to the Constitution is void; ordinary statutes cannot expand Article III original jurisdiction.',
      },
      {
        id: 'r_marbury_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'Courts should defer to Congress on court workload and allow ordinary statutes to enlarge Supreme Court original jurisdiction.',
      },
    ],
    verificationPassNote:
      'Verified! Under Marbury v. Madison (1803) and Article III, the Constitution is supreme law and courts must invalidate statutes that exceed constitutional limits.',
    hint: 'Check Article III & Supremacy and the landmark case that established judicial review.',
  },
  {
    id: 'case_mcculloch_tax',
    docketNumber: 'No. 24-102',
    title: 'State of Chesapeake v. National Infrastructure Bank',
    statuteName: 'State Stamp Tax on Federal Reserve Notes',
    summary:
      'A state legislature imposed a 5% annual tax exclusively on banknotes issued by a federally chartered national infrastructure bank operating within the state.',
    lowerCourtRuling:
      'State appellate court upheld the tax as an exercise of local revenue authority.',
    expectedVerdict: 'strike_down',
    expectedClauseId: 'necessary_proper',
    expectedPrecedentIds: ['mcculloch', 'marbury'],
    requiresSupremacyAnchor: true,
    rationales: [
      {
        id: 'r_mcculloch_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'Congress holds implied power to charter the bank, and state taxation of federal operations violates constitutional supremacy.',
      },
      {
        id: 'r_mcculloch_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'Because banks are not expressly listed in Article I, states retain sovereign authority to tax any federal branch inside their borders.',
      },
    ],
    verificationPassNote:
      'Verified! McCulloch v. Maryland (1819) confirmed implied congressional powers under the Necessary & Proper Clause, and Marbury anchors judicial review to strike down the state tax.',
    hint: 'Pair the Necessary & Proper Clause with McCulloch v. Maryland — and cite Marbury to strike down the unconstitutional statute.',
  },
  {
    id: 'case_gibbons_commerce',
    docketNumber: 'No. 24-103',
    title: 'Harbor Line Transit v. Coastal Ferry Authority',
    statuteName: 'Federal Interstate Waterways Licensing Act',
    summary:
      'Congress passed a federal statute licensing interstate electric ferries across shared coastal bays. A state sued to invalidate the federal law in favor of its exclusive state ferry monopoly.',
    lowerCourtRuling:
      'Circuit court upheld the federal licensing statute and enjoined the conflicting state monopoly.',
    expectedVerdict: 'uphold',
    expectedClauseId: 'commerce_clause',
    expectedPrecedentIds: ['gibbons'],
    requiresSupremacyAnchor: false,
    rationales: [
      {
        id: 'r_gibbons_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'Interstate navigation falls squarely within Congress’s Commerce Clause power, so the federal licensing statute survives review.',
      },
      {
        id: 'r_gibbons_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'Commerce covers only physical goods bought and sold, leaving passenger ferry traffic strictly to state monopolies.',
      },
    ],
    verificationPassNote:
      'Verified! Under Gibbons v. Ogden (1824) and the Commerce Clause, federal regulation of interstate navigation is constitutional and overrides conflicting state monopolies.',
    hint: 'Here the federal statute itself is being challenged — check whether the Commerce Clause and Gibbons v. Ogden uphold Congress’s power.',
  },
  {
    id: 'case_gideon_counsel',
    docketNumber: 'No. 24-104',
    title: 'Mercer v. State Department of Corrections',
    statuteName: 'Felony Indigent Counsel Restriction Act',
    summary:
      'A state statute denies court-appointed defense lawyers to indigent felony defendants unless they prove "special circumstances," leaving a defendant unrepresented at trial.',
    lowerCourtRuling:
      'Lower state court upheld the statute by citing Betts v. Brady (1942).',
    expectedVerdict: 'strike_down',
    expectedClauseId: 'sixth_amendment',
    expectedPrecedentIds: ['gideon', 'marbury'],
    requiresSupremacyAnchor: true,
    rationales: [
      {
        id: 'r_gideon_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'The 6th Amendment right to counsel is fundamental and binding on the states; indigent felony defendants must receive appointed counsel.',
      },
      {
        id: 'r_gideon_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'Under Betts v. Brady, states should only provide counsel in capital cases or extraordinary trials to conserve county budgets.',
      },
    ],
    verificationPassNote:
      'Verified! Gideon v. Wainwright (1963) expressly overruled Betts v. Brady and enforced the 6th Amendment right to counsel across the states, while Marbury anchors judicial review.',
    hint: 'Beware the lower court’s trap citation! Check which 6th Amendment precedent overruled Betts v. Brady, and anchor judicial review with Marbury.',
  },
  {
    id: 'case_miranda_interrogation',
    docketNumber: 'No. 24-105',
    title: 'Vargas v. Metropolitan Police Bureau',
    statuteName: 'Expedited Custodial Questioning Act',
    summary:
      'A new state statute authorizes prosecutors to admit confessions taken during custodial station-house interrogation even when officers omit warnings about silence and counsel.',
    lowerCourtRuling:
      'Trial court admitted the unwarned confession as "voluntary" under the new statute.',
    expectedVerdict: 'strike_down',
    expectedClauseId: 'fifth_amendment',
    expectedPrecedentIds: ['miranda', 'marbury'],
    requiresSupremacyAnchor: true,
    rationales: [
      {
        id: 'r_miranda_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'Custodial interrogation carries inherent compulsion; statements taken without procedural warnings violate the 5th Amendment.',
      },
      {
        id: 'r_miranda_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'Because the 5th Amendment text does not list verbatim warnings, legislatures may eliminate them to speed up investigations.',
      },
    ],
    verificationPassNote:
      'Verified! Miranda v. Arizona (1966) established mandatory 5th Amendment procedural safeguards for custodial interrogation, and Marbury empowers the Court to strike down the statute.',
    hint: 'Link the 5th Amendment with Miranda v. Arizona and anchor judicial review with Marbury v. Madison.',
  },
  {
    id: 'case_tinker_speech',
    docketNumber: 'No. 24-106',
    title: 'Lin v. Oakridge Public School District',
    statuteName: 'Student Civic Ribbon Prohibition Policy',
    summary:
      'A public school board enacted a ban prohibiting students from wearing silent green civic-reform ribbons in class, despite zero classroom disruption or safety risk.',
    lowerCourtRuling:
      'District court upheld the policy to prevent potential future controversy.',
    expectedVerdict: 'strike_down',
    expectedClauseId: 'first_amendment',
    expectedPrecedentIds: ['tinker', 'marbury'],
    requiresSupremacyAnchor: true,
    rationales: [
      {
        id: 'r_tinker_maj',
        role: 'majority',
        label: 'Majority Rationale',
        text: 'Students do not shed their 1st Amendment rights at the schoolhouse gate; peaceful symbolic speech cannot be banned without material disruption.',
      },
      {
        id: 'r_tinker_dis',
        role: 'dissent',
        label: 'Dissenting Rationale',
        text: 'School administrators should have blanket authority to ban any political symbol on campus regardless of whether disruption occurs.',
      },
    ],
    verificationPassNote:
      'Verified! Tinker v. Des Moines (1969) protects non-disruptive student symbolic speech under the 1st Amendment, and Marbury anchors the Court’s power to invalidate the policy.',
    hint: 'Connect the 1st Amendment with Tinker v. Des Moines and cite Marbury v. Madison to strike down the ban.',
  },
];

export function getClauseById(id: string | null): ConstitutionalClause | undefined {
  if (!id) return undefined;
  return CONSTITUTIONAL_CLAUSES.find((c) => c.id === id);
}

export function getPrecedentById(id: string | null): PrecedentCase | undefined {
  if (!id) return undefined;
  return PRECEDENT_CASES.find((p) => p.id === id);
}

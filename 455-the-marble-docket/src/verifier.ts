import { getClauseById, getPrecedentById } from './data/cases';
import type { DocketCase, DraftState, VerificationResult } from './types';

export function verifyOpinionDraft(
  docketCase: DocketCase,
  draft: DraftState,
  attemptNumber: number,
  streak: number
): VerificationResult {
  const citedPrecedents = draft.precedentIds
    .map((id) => getPrecedentById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // 1. Check for overturned precedent trap (e.g., Betts v. Brady)
  const overturned = citedPrecedents.find((p) => p.isOverturned);
  if (overturned) {
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'OVERTURNED PRECEDENT',
      headline: `Stare Decisis Violation: ${overturned.name} (${overturned.year})`,
      explanation: `${overturned.name} (${overturned.year}) is no longer binding law—it was expressly overruled by ${overturned.overturnedBy}. Remove it and cite the controlling landmark precedent instead.`,
      errorType: 'overturned',
      pointsAwarded: 0,
    };
  }

  // 2. Check Constitutional Supremacy / Judicial Review requirement (Marbury v. Madison)
  if (
    docketCase.requiresSupremacyAnchor &&
    !draft.precedentIds.includes('marbury')
  ) {
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'MISSING SUPREMACY ANCHOR',
      headline: 'Constitutional Supremacy Omitted',
      explanation:
        'To strike down an unconstitutional statute, your opinion must anchor judicial review in Marbury v. Madison (1803) alongside the controlling substantive precedent.',
      errorType: 'supremacy',
      pointsAwarded: 0,
    };
  }

  // 3. Check Constitutional Clause match
  if (draft.clauseId !== docketCase.expectedClauseId) {
    const chosen = getClauseById(draft.clauseId);
    const chosenLabel = chosen ? chosen.shortTitle : 'No clause';
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'CLAUSE MISMATCH',
      headline: `Constitutional Text Mismatch (${chosenLabel})`,
      explanation: `The challenged statute does not turn on ${chosenLabel}. Re-read the statute summary and link the specific Constitutional Clause directly governing this issue.`,
      errorType: 'clause',
      pointsAwarded: 0,
    };
  }

  // 4. Check Binding Precedent chain match
  const expectedSet = new Set(docketCase.expectedPrecedentIds);
  const chosenSet = new Set(draft.precedentIds);
  const exactPrecedents =
    expectedSet.size === chosenSet.size &&
    [...expectedSet].every((id) => chosenSet.has(id));

  if (!exactPrecedents) {
    const missingCount = docketCase.expectedPrecedentIds.filter(
      (id) => !chosenSet.has(id)
    ).length;
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'PRECEDENT CHAIN ERROR',
      headline:
        missingCount > 0
          ? 'Incomplete or Incorrect Precedent Chain'
          : 'Unrelated Precedent Cited',
      explanation:
        'Review the holdings in your leather-bound reporters on the right. Every linked volume must directly control this constitutional question.',
      errorType: 'precedent',
      pointsAwarded: 0,
    };
  }

  // 5. Check Verdict (Strike Down vs. Uphold)
  if (draft.verdict !== docketCase.expectedVerdict) {
    const expectedLabel =
      docketCase.expectedVerdict === 'strike_down'
        ? 'Strike Down Statute'
        : 'Uphold Statute';
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'HOLDING REVERSED',
      headline: `Verdict Conflicts with Binding Precedent`,
      explanation: `Your constitutional clause and precedent chain point to "${expectedLabel}." Re-examine whether the challenged statute survives appellate review.`,
      errorType: 'verdict',
      pointsAwarded: 0,
    };
  }

  // 6. Check Majority vs. Dissenting Rationale
  const chosenRationale = docketCase.rationales.find(
    (r) => r.id === draft.rationaleId
  );
  if (!chosenRationale || chosenRationale.role !== 'majority') {
    return {
      passed: false,
      stampText: 'REMANDED',
      stampSubtext: 'DISSENTING RATIONALE',
      headline: 'Dissenting View Selected for Majority Opinion',
      explanation:
        'You drafted a dissenting rationale that contradicts controlling Supreme Court precedent. Select the Majority Rationale that faithfully applies stare decisis.',
      errorType: 'rationale',
      pointsAwarded: 0,
    };
  }

  // Passed all checks!
  const basePoints = attemptNumber === 1 ? 250 : Math.max(100, 250 - (attemptNumber - 1) * 60);
  const streakBonus = attemptNumber === 1 ? streak * 35 : 0;
  const totalPoints = basePoints + streakBonus;

  const verdictSeal =
    docketCase.expectedVerdict === 'strike_down' ? 'STRUCK DOWN' : 'UPHELD';

  return {
    passed: true,
    stampText: 'VERIFIED',
    stampSubtext: verdictSeal,
    headline: `Opinion Verified • Statute ${
      docketCase.expectedVerdict === 'strike_down' ? 'Struck Down' : 'Upheld'
    }`,
    explanation: docketCase.verificationPassNote,
    pointsAwarded: totalPoints,
  };
}

import type {
  MitigationSpec,
  MitigationType,
  ResilienceGrade,
  ScenarioConfig,
  SectorData,
  SectorImpact,
  SimulationOutcome,
} from '../types';

export const MITIGATION_SPECS: Record<MitigationType, MitigationSpec> = {
  retrofit: {
    id: 'retrofit',
    name: 'Seismic Retrofit',
    shortName: 'Retrofit',
    cost: 20,
    description: 'Reinforces structures & enforces seismic codes. Cuts quake casualties -65% & damage -70%.',
    eligibleNote: 'Land sectors with population or fault exposure',
    color: '#38bdf8',
    spriteKey: 'mitigation_retrofit',
  },
  mangrove: {
    id: 'mangrove',
    name: 'Mangrove Buffer',
    shortName: 'Mangroves',
    cost: 15,
    description: 'Restores coastal wetlands. Cuts surge casualties -60%, flood damage -75% (+20% inland buffer).',
    eligibleNote: 'Coastal sectors only',
    color: '#10b981',
    spriteKey: 'mitigation_mangrove',
  },
  siren: {
    id: 'siren',
    name: 'Warning Sirens',
    shortName: 'Sirens',
    cost: 10,
    description: 'Acoustic & mobile alert network. Cuts casualties -45% across both quakes and cyclones.',
    eligibleNote: 'Any populated land sector',
    color: '#f59e0b',
    spriteKey: 'mitigation_siren',
  },
};

export function canFundMitigation(sector: SectorData, type: MitigationType): {
  allowed: boolean;
  reason?: string;
} {
  if (sector.terrain === 'ocean') {
    return { allowed: false, reason: 'OCEAN' };
  }
  if (type === 'mangrove') {
    if (sector.terrain !== 'coast') {
      return { allowed: false, reason: 'COAST ONLY' };
    }
    return { allowed: true };
  }
  if (type === 'siren') {
    if (sector.population <= 0) {
      return { allowed: false, reason: 'NO POP' };
    }
    return { allowed: true };
  }
  // retrofit
  if (sector.population <= 0 && sector.seismicRisk < 0.25) {
    return { allowed: false, reason: 'NO INFRA' };
  }
  return { allowed: true };
}

export function isHighRiskSector(sector: SectorData): boolean {
  if (sector.terrain === 'ocean' || sector.population < 8000) return false;
  const peakHazard = Math.max(sector.seismicRisk, sector.surgeRisk);
  const combined = sector.seismicRisk * 0.6 + sector.surgeRisk * 0.6;
  return peakHazard >= 0.55 || combined >= 0.65;
}

export function isSectorProtected(sector: SectorData): boolean {
  const m = sector.mitigations;
  return m.retrofit || m.mangrove || m.siren;
}

export function isSectorWellMitigated(sector: SectorData, allSectors: SectorData[]): boolean {
  if (!isHighRiskSector(sector)) return true;
  const m = sector.mitigations;
  const needsQuake = sector.seismicRisk >= 0.55;
  const needsSurge = sector.surgeRisk >= 0.5;
  const hasNeighborMangrove = hasAdjacentMangrove(sector, allSectors);
  const quakeCovered = !needsQuake || m.retrofit || m.siren;
  const surgeCovered = !needsSurge || m.mangrove || m.siren || (sector.terrain !== 'coast' && hasNeighborMangrove);
  return quakeCovered && surgeCovered;
}

export function hasAdjacentMangrove(sector: SectorData, allSectors: SectorData[]): boolean {
  return allSectors.some(
    (other) =>
      other.mitigations.mangrove &&
      Math.abs(other.col - sector.col) + Math.abs(other.row - sector.row) === 1
  );
}

export function computeBudgetSpent(sectors: SectorData[]): number {
  let spent = 0;
  for (const s of sectors) {
    if (s.mitigations.retrofit) spent += MITIGATION_SPECS.retrofit.cost;
    if (s.mitigations.mangrove) spent += MITIGATION_SPECS.mangrove.cost;
    if (s.mitigations.siren) spent += MITIGATION_SPECS.siren.cost;
  }
  return spent;
}

export function evaluateDisaster(
  scenario: ScenarioConfig,
  sectors: SectorData[]
): SimulationOutcome {
  let baselineCasualties = 0;
  let mitigatedCasualties = 0;
  let baselineCost = 0;
  let mitigatedCost = 0;
  let protectedCount = 0;

  const sectorImpacts: SectorImpact[] = [];

  for (const s of sectors) {
    if (s.terrain === 'ocean') continue;
    const hasMit = isSectorProtected(s);
    if (hasMit) protectedCount++;

    const popK = s.population / 1000;
    const neighborMangrove = s.terrain !== 'coast' && hasAdjacentMangrove(s, sectors);

    // Baseline casualties (per 1k population, nonlinear with extreme hazard)
    const quakeCasBase = popK * Math.pow(s.seismicRisk, 1.45) * 14.5;
    const surgeCasBase = popK * Math.pow(s.surgeRisk, 1.4) * 13.5;
    const sBaseCas = quakeCasBase + surgeCasBase;

    // Baseline infrastructure recovery cost ($M)
    const infraValue = 4 + popK * 0.95 + (s.terrain === 'coast' ? 4 : 0);
    const quakeCostBase = infraValue * Math.pow(s.seismicRisk, 1.3) * 0.95;
    const surgeCostBase = infraValue * Math.pow(s.surgeRisk, 1.25) * 0.9;
    const sBaseCost = quakeCostBase + surgeCostBase;

    // Mitigation multipliers
    const quakeCasMult = (s.mitigations.retrofit ? 0.35 : 1.0) * (s.mitigations.siren ? 0.55 : 1.0);
    const surgeCasMult =
      (s.mitigations.mangrove ? 0.4 : neighborMangrove ? 0.8 : 1.0) *
      (s.mitigations.siren ? 0.55 : 1.0);

    const quakeCostMult = s.mitigations.retrofit ? 0.3 : 1.0;
    const surgeCostMult = s.mitigations.mangrove ? 0.25 : neighborMangrove ? 0.8 : 1.0;

    const sMitCas = quakeCasBase * quakeCasMult + surgeCasBase * surgeCasMult;
    const sMitCost = quakeCostBase * quakeCostMult + surgeCostBase * surgeCostMult;

    baselineCasualties += sBaseCas;
    mitigatedCasualties += sMitCas;
    baselineCost += sBaseCost;
    mitigatedCost += sMitCost;

    const quakeDamage = Math.min(1, s.seismicRisk * quakeCostMult);
    const surgeDamage = Math.min(1, s.surgeRisk * surgeCostMult);

    sectorImpacts.push({
      sectorId: s.id,
      sectorName: s.name,
      col: s.col,
      row: s.row,
      baselineCasualties: Math.round(sBaseCas),
      mitigatedCasualties: Math.round(sMitCas),
      baselineCost: Math.round(sBaseCost),
      mitigatedCost: Math.round(sMitCost),
      quakeDamage,
      surgeDamage,
      hadMitigation: hasMit,
      mangroveNeighborProtected: neighborMangrove,
    });
  }

  const baseCasRound = Math.max(1, Math.round(baselineCasualties));
  const mitCasRound = Math.round(mitigatedCasualties);
  const casPrevented = Math.max(0, baseCasRound - mitCasRound);
  const casPct = Math.round((casPrevented / baseCasRound) * 100);

  const baseCostRound = Math.max(1, Math.round(baselineCost));
  const mitCostRound = Math.round(mitigatedCost);
  const costSaved = Math.max(0, baseCostRound - mitCostRound);
  const costPct = Math.round((costSaved / baseCostRound) * 100);

  const budgetSpent = computeBudgetSpent(sectors);

  // Combined weighted resilience index (casualties weighted 65%, recovery cost 35%)
  const combinedPct = casPct * 0.65 + costPct * 0.35;
  let grade: ResilienceGrade = 'D';
  if (combinedPct >= 50) grade = 'S';
  else if (combinedPct >= 38) grade = 'A';
  else if (combinedPct >= 26) grade = 'B';
  else if (combinedPct >= 14) grade = 'C';

  const score = Math.round(Math.min(1000, combinedPct * 16 + (budgetSpent > 0 ? 40 : 0)));

  // Build crisp tactical highlights & vulnerabilities
  const sortedSaved = [...sectorImpacts]
    .filter((i) => i.baselineCasualties - i.mitigatedCasualties >= 15 || i.baselineCost - i.mitigatedCost >= 8)
    .sort(
      (a, b) =>
        b.baselineCasualties - b.mitigatedCasualties - (a.baselineCasualties - a.mitigatedCasualties)
    );

  const sortedExposed = [...sectorImpacts]
    .filter((i) => !i.hadMitigation && (i.mitigatedCasualties >= 25 || i.mitigatedCost >= 12))
    .sort((a, b) => b.mitigatedCasualties - a.mitigatedCasualties);

  const highlights: string[] = [];
  for (const item of sortedSaved.slice(0, 3)) {
    const savedLives = item.baselineCasualties - item.mitigatedCasualties;
    const savedMoney = item.baselineCost - item.mitigatedCost;
    highlights.push(
      `${item.sectorName} (${item.sectorId}): prevented ~${savedLives.toLocaleString()} casualties & $${savedMoney}M damage.`
    );
  }
  if (highlights.length === 0) {
    highlights.push('No major mitigations were funded before landfall. Allocate budget to high-risk hubs!');
  }

  const vulnerabilities: string[] = [];
  for (const item of sortedExposed.slice(0, 2)) {
    vulnerabilities.push(
      `${item.sectorName} (${item.sectorId}) remained exposed: ~${item.mitigatedCasualties.toLocaleString()} casualties, $${item.mitigatedCost}M loss.`
    );
  }
  if (vulnerabilities.length === 0 && protectedCount > 0) {
    vulnerabilities.push('All primary high-density risk corridors received active mitigation coverage.');
  }

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    grade,
    score,
    baselineCasualties: baseCasRound,
    mitigatedCasualties: mitCasRound,
    casualtiesPrevented: casPrevented,
    casualtyReductionPct: casPct,
    baselineCost: baseCostRound,
    mitigatedCost: mitCostRound,
    costSaved,
    costReductionPct: costPct,
    budgetTotal: scenario.budget,
    budgetSpent,
    protectedCount,
    highlights,
    vulnerabilities,
    sectorImpacts,
  };
}

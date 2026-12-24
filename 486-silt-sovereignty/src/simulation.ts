import EventEmitter from 'eventemitter3';
import type {
  CrisisEvent,
  DiplomacyActionType,
  NationId,
  SimulationState,
} from './types';

export interface SimEvents {
  stateChanged: (state: SimulationState) => void;
  banner: (text: string) => void;
  seasonChanged: (year: number, season: 'wet' | 'dry') => void;
  crisisTriggered: (crisis: CrisisEvent) => void;
  diplomacyUsed: (action: DiplomacyActionType, nation: NationId) => void;
  gameOver: (victory: boolean, state: SimulationState) => void;
}

const SEASON_DURATION_SEC = 18;
const TOTAL_SEASONS = 10; // 5 years * 2 seasons

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class BasinSimulation extends EventEmitter<SimEvents> {
  public state: SimulationState;
  private emitAccum = 0;

  constructor(initialHighScore = 0) {
    super();
    this.state = this.createInitialState(initialHighScore);
  }

  public createInitialState(highScore = 0): SimulationState {
    return {
      screen: 'title',
      paused: false,
      speedMultiplier: 1,
      year: 1,
      season: 'wet',
      seasonIndex: 0,
      seasonProgress: 0,
      seasonDurationSec: SEASON_DURATION_SEC,

      droughtFactor: 1.0,
      naturalInflow: 92,
      reservoirLevel: 68,
      hydroOutput: 74,
      midstreamFlow: 66,
      deltaFlow: 64,
      siltDelivery: 56,
      salinity: 5.8,
      riceYield: 78,
      fishHealth: 76,

      nations: {
        vardania: { id: 'vardania', name: 'Vardania', trust: 75, incentiveBuffTimer: 0, sanctionTimer: 0 },
        kaelor: { id: 'kaelor', name: 'Kaelor', trust: 78, incentiveBuffTimer: 0, sanctionTimer: 0 },
        samarra: { id: 'samarra', name: 'Samarra', trust: 74, incentiveBuffTimer: 0, sanctionTimer: 0 },
      },
      treatyStability: 76,
      commissionCp: 45,
      selectedTarget: 'vardania',
      activeCrisis: null,
      crisesResolved: 0,
      crisisCooldownSec: 12,
      criticalDeltaTimer: 0,
      criticalTrustTimer: 0,

      controls: {
        vardaniaRelease: 0.55,
        vardaniaSiltGate: false,
        vardaniaFishLadder: true,
        kaelorRelease: 0.60,
        kaelorSiltGate: false,
        kaelorFishLadder: true,
      },

      victory: false,
      endReason: '',
      score: 0,
      highScore,
      lastBanner: 'Year 1 Wet Monsoon begins. Open silt gates to nourish the Samarra Delta.',
    };
  }

  public startNewGame(): void {
    const best = this.state.highScore;
    this.state = this.createInitialState(best);
    this.state.screen = 'playing';
    this.emit('stateChanged', this.state);
    this.emitBanner(this.state.lastBanner);
  }

  public setHighScore(score: number): void {
    if (Number.isFinite(score) && score > this.state.highScore) {
      this.state.highScore = Math.round(score);
    }
  }

  public setPaused(paused: boolean): void {
    this.state.paused = paused;
    this.emit('stateChanged', this.state);
  }

  public togglePause(): void {
    if (this.state.screen !== 'playing' || this.state.activeCrisis) return;
    this.state.paused = !this.state.paused;
    this.emit('stateChanged', this.state);
  }

  public toggleSpeed(): void {
    this.state.speedMultiplier = this.state.speedMultiplier === 1 ? 2 : 1;
    this.emit('stateChanged', this.state);
  }

  public selectTarget(nation: NationId): void {
    this.state.selectedTarget = nation;
    this.emit('stateChanged', this.state);
  }

  public setVardaniaRelease(val: number): void {
    this.state.controls.vardaniaRelease = clamp(val, 0.15, 1.0);
    this.emit('stateChanged', this.state);
  }

  public setKaelorRelease(val: number): void {
    this.state.controls.kaelorRelease = clamp(val, 0.2, 1.0);
    this.emit('stateChanged', this.state);
  }

  public toggleVardaniaSiltGate(): void {
    this.state.controls.vardaniaSiltGate = !this.state.controls.vardaniaSiltGate;
    this.emitBanner(
      this.state.controls.vardaniaSiltGate
        ? 'Vardania sediment-flushing gates opened: golden silt surges downstream.'
        : 'Vardania sediment gates closed: prioritizing turbine efficiency.'
    );
    this.emit('stateChanged', this.state);
  }

  public toggleVardaniaFishLadder(): void {
    this.state.controls.vardaniaFishLadder = !this.state.controls.vardaniaFishLadder;
    this.emitBanner(
      this.state.controls.vardaniaFishLadder
        ? 'Vardania highland fish-passage ladder activated.'
        : 'Vardania fish ladder bypassed: migratory stocks will decline.'
    );
    this.emit('stateChanged', this.state);
  }

  public toggleKaelorSiltGate(): void {
    this.state.controls.kaelorSiltGate = !this.state.controls.kaelorSiltGate;
    this.emitBanner(
      this.state.controls.kaelorSiltGate
        ? 'Kaelor barrage silt-flushing sluices opened toward the Samarra Delta.'
        : 'Kaelor barrage silt sluices closed.'
    );
    this.emit('stateChanged', this.state);
  }

  public toggleKaelorFishLadder(): void {
    this.state.controls.kaelorFishLadder = !this.state.controls.kaelorFishLadder;
    this.emitBanner(
      this.state.controls.kaelorFishLadder
        ? 'Kaelor valley fish-passage ladder open for spawning migration.'
        : 'Kaelor fish-passage ladder closed.'
    );
    this.emit('stateChanged', this.state);
  }

  public deployDiplomacy(action: DiplomacyActionType, target?: NationId): boolean {
    if (this.state.screen !== 'playing' || this.state.activeCrisis) return false;
    const nationId = target ?? this.state.selectedTarget;
    const nation = this.state.nations[nationId];
    const costs: Record<DiplomacyActionType, number> = {
      incentive: 20,
      sanction: 15,
      mediate: 25,
    };
    const cost = costs[action];
    if (this.state.commissionCp < cost) {
      this.emitBanner(`Need ${cost} Commission CP for this diplomatic measure.`);
      return false;
    }

    this.state.commissionCp -= cost;

    if (action === 'incentive') {
      nation.trust = clamp(nation.trust + 16, 0, 100);
      nation.incentiveBuffTimer = 18;
      this.emitBanner(`Economic Incentives granted to ${nation.name}: +16 Trust and revenue relief.`);
    } else if (action === 'sanction') {
      nation.trust = clamp(nation.trust - 8, 0, 100);
      nation.sanctionTimer = 20;
      // Sanctions pressure upstream/midstream into compliance, reassuring downstream neighbors
      if (nationId === 'vardania') {
        this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.65);
        this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 7, 0, 100);
        this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
        this.emitBanner('Sanctions enforced on Vardania: emergency flow release mandated.');
      } else if (nationId === 'kaelor') {
        this.state.controls.kaelorRelease = Math.max(this.state.controls.kaelorRelease, 0.7);
        this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
        this.emitBanner('Sanctions enforced on Kaelor: barrage throughput boosted for Samarra.');
      } else {
        this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust + 8, 0, 100);
        this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 6, 0, 100);
        this.emitBanner('Trade tariffs pressured Samarra into accepting dry-season quotas.');
      }
    } else {
      // Expert Mediation Team
      for (const n of Object.values(this.state.nations)) {
        n.trust = clamp(n.trust + 8, 0, 100);
      }
      this.state.treatyStability = clamp(this.state.treatyStability + 10, 0, 100);
      this.state.crisisCooldownSec = Math.max(this.state.crisisCooldownSec, 16);
      this.emitBanner('Expert Mediation Team deployed: basin-wide trust and treaty stability restored.');
    }

    this.recomputeTreatyStability();
    this.emit('diplomacyUsed', action, nationId);
    this.emit('stateChanged', this.state);
    return true;
  }

  public resolveCrisis(choiceId: string): boolean {
    const crisis = this.state.activeCrisis;
    if (!crisis) return false;
    const choice = crisis.choices.find((c) => c.id === choiceId);
    if (!choice) return false;
    if (this.state.commissionCp < choice.costCp) {
      this.emitBanner(`Insufficient CP (${choice.costCp} CP required).`);
      return false;
    }

    this.state.commissionCp -= choice.costCp;
    const target = this.state.nations[crisis.nation];

    if (choice.actionType === 'incentive') {
      target.trust = clamp(target.trust + 18, 0, 100);
      target.incentiveBuffTimer = 22;
      if (crisis.id === 'saltwater_crisis') {
        this.state.salinity = clamp(this.state.salinity - 4.5, 0, 40);
        this.state.riceYield = clamp(this.state.riceYield + 10, 0, 100);
      } else if (crisis.id === 'hydro_protest') {
        this.state.hydroOutput = clamp(this.state.hydroOutput + 12, 0, 100);
      } else if (crisis.id === 'fishery_collapse') {
        this.state.fishHealth = clamp(this.state.fishHealth + 14, 0, 100);
      }
      this.emitBanner(`Crisis resolved via Economic Incentives for ${target.name}.`);
    } else if (choice.actionType === 'sanction') {
      target.trust = clamp(target.trust - 6, 0, 100);
      if (crisis.nation === 'vardania') {
        this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.7);
        this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
      } else {
        this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.65);
        this.state.controls.kaelorRelease = Math.max(this.state.controls.kaelorRelease, 0.7);
        this.state.salinity = clamp(this.state.salinity - 5, 0, 40);
      }
      this.emitBanner(`Crisis contained through International Sanctions and forced compliance.`);
    } else if (choice.actionType === 'mediate') {
      for (const n of Object.values(this.state.nations)) {
        n.trust = clamp(n.trust + 9, 0, 100);
      }
      this.state.salinity = clamp(this.state.salinity - 3.5, 0, 40);
      this.state.fishHealth = clamp(this.state.fishHealth + 8, 0, 100);
      this.state.riceYield = clamp(this.state.riceYield + 7, 0, 100);
      this.emitBanner(`Expert Mediation Team brokered an emergency accord across all three capitals.`);
    } else {
      // Free emergency compromise (always available so player is never soft-locked)
      if (crisis.id === 'saltwater_crisis') {
        this.state.controls.vardaniaRelease = 0.8;
        this.state.controls.kaelorRelease = 0.85;
        this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust - 10, 0, 100);
        this.state.salinity = clamp(this.state.salinity - 4.0, 0, 40);
      } else if (crisis.id === 'hydro_protest') {
        this.state.controls.vardaniaRelease = 0.3;
        this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust - 10, 0, 100);
        this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust + 8, 0, 100);
      } else {
        this.state.controls.vardaniaFishLadder = true;
        this.state.controls.kaelorFishLadder = true;
        this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust - 6, 0, 100);
        this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 6, 0, 100);
      }
      this.emitBanner(`Emergency Gate Override enacted to avert immediate collapse.`);
    }

    this.state.activeCrisis = null;
    this.state.crisesResolved += 1;
    this.state.crisisCooldownSec = 18;
    this.recomputeTreatyStability();
    this.emit('diplomacyUsed', choice.actionType === 'override' ? 'sanction' : choice.actionType, crisis.nation);
    this.emit('stateChanged', this.state);
    return true;
  }

  public stepToNextSeason(): void {
    if (this.state.screen !== 'playing' || this.state.activeCrisis) return;
    const remaining = (1 - this.state.seasonProgress) * this.state.seasonDurationSec;
    const steps = Math.max(1, Math.ceil(remaining / 0.25));
    const dt = remaining / steps;
    for (let i = 0; i < steps; i++) {
      if (this.state.screen !== 'playing' || this.state.activeCrisis) break;
      this.tick(dt, true);
    }
    this.emit('stateChanged', this.state);
  }

  public triggerTestCrisis(): void {
    if (this.state.screen !== 'playing' || this.state.activeCrisis) return;
    this.spawnCrisis('saltwater_crisis');
  }

  public tick(rawDt: number, ignoreSpeed = false): void {
    const s = this.state;
    if (s.screen !== 'playing' || s.paused || s.activeCrisis) return;

    const dt = Math.min(rawDt, 0.25) * (ignoreSpeed ? 1 : s.speedMultiplier);
    if (dt <= 0) return;

    // 1. Advance seasonal clock
    s.seasonProgress += dt / s.seasonDurationSec;
    if (s.seasonProgress >= 1) {
      s.seasonProgress -= 1;
      this.advanceSeason();
      if (s.screen !== 'playing') return;
    }

    // 2. Hydrology & Turbine Physics
    const baseInflow = s.season === 'wet' ? 95 : 40;
    s.naturalInflow = baseInflow * s.droughtFactor;

    const vRel = s.controls.vardaniaRelease;
    const kRel = s.controls.kaelorRelease;

    // Reservoir fills when inflow exceeds release, drains when release exceeds inflow
    const vOutflowVolume = s.naturalInflow * (0.28 + 0.92 * vRel);
    const reservoirDelta = (s.naturalInflow - vOutflowVolume) * 0.18;
    s.reservoirLevel = clamp(s.reservoirLevel + reservoirDelta * dt, 10, 100);

    // Hydro power: benefits from high reservoir head + moderate/hoarded turbine flow, slight dip if silt gate or fish ladder open
    const headFactor = 0.55 + 0.55 * (s.reservoirLevel / 100);
    const hoardBonus = (1.12 - vRel * 0.55) * 78;
    const siltPenalty = s.controls.vardaniaSiltGate ? 7 : 0;
    const fishPenalty = s.controls.vardaniaFishLadder ? 3 : 0;
    const targetHydro = clamp(hoardBonus * headFactor - siltPenalty - fishPenalty, 15, 100);
    s.hydroOutput += (targetHydro - s.hydroOutput) * Math.min(1, dt * 1.4);

    // Midstream Valley Flow (Kaelor)
    const targetMidFlow = clamp(vOutflowVolume * (s.reservoirLevel < 20 ? 0.65 : 1.0), 8, 110);
    s.midstreamFlow += (targetMidFlow - s.midstreamFlow) * Math.min(1, dt * 1.4);

    // Downstream Delta Flow (Samarra)
    const targetDeltaFlow = clamp(s.midstreamFlow * (0.25 + 0.82 * kRel), 6, 110);
    s.deltaFlow += (targetDeltaFlow - s.deltaFlow) * Math.min(1, dt * 1.3);

    // 3. Silt Delivery (most abundant during wet monsoon when flushing gates are open)
    const wetSiltMultiplier = s.season === 'wet' ? 1.25 : 0.65;
    const gateBonus =
      (s.controls.vardaniaSiltGate ? 34 : 8) +
      (s.controls.kaelorSiltGate ? 36 : 10);
    const targetSilt = clamp((gateBonus * wetSiltMultiplier) * (0.45 + 0.65 * (s.deltaFlow / 70)), 5, 100);
    s.siltDelivery += (targetSilt - s.siltDelivery) * Math.min(1, dt * 0.9);

    // 4. Saltwater Intrusion (ppt): Dry season + low delta flow pulls ocean salinity inland!
    const tidalPressure = s.season === 'dry' ? 28 : 11;
    const freshPush = s.deltaFlow * 0.44;
    const targetSalinity = clamp(tidalPressure - freshPush + 6.5, 1.5, 38);
    s.salinity += (targetSalinity - s.salinity) * Math.min(1, dt * 0.7);

    // 5. Rice Yield (0..100%): Needs low salinity (<12 ppt), good silt, and steady water
    const salinityPenalty = s.salinity > 12 ? (s.salinity - 12) * 3.1 : 0;
    const floodPenalty = s.deltaFlow > 95 ? (s.deltaFlow - 95) * 1.6 : 0;
    const waterScore = clamp(s.deltaFlow * 1.15, 0, 58);
    const siltScore = s.siltDelivery * 0.48;
    const targetRice = clamp(waterScore + siltScore - salinityPenalty - floodPenalty, 0, 100);
    s.riceYield += (targetRice - s.riceYield) * Math.min(1, dt * 0.45);

    // 6. Migratory Fish Health (0..100%)
    const ladderScore =
      (s.controls.vardaniaFishLadder ? 38 : 6) +
      (s.controls.kaelorFishLadder ? 42 : 8);
    const flowFishScore = s.midstreamFlow < 26 ? -18 : s.midstreamFlow > 92 ? -8 : 14;
    const saltFishPenalty = s.salinity > 18 ? (s.salinity - 18) * 1.4 : 0;
    const targetFish = clamp(ladderScore + flowFishScore - saltFishPenalty, 5, 100);
    s.fishHealth += (targetFish - s.fishHealth) * Math.min(1, dt * 0.45);

    // 7. Nation Trust Dynamics
    for (const n of Object.values(s.nations)) {
      n.incentiveBuffTimer = Math.max(0, n.incentiveBuffTimer - dt);
      n.sanctionTimer = Math.max(0, n.sanctionTimer - dt);
    }

    // Vardania cares about Hydro Output (>= 62 MW) & Reservoir >= 30%
    const vBuff = s.nations.vardania.incentiveBuffTimer > 0 ? 1.4 : 0;
    const vHydroDelta = (s.hydroOutput - 60) * 0.055 + (s.reservoirLevel < 28 ? -1.4 : 0.15) + vBuff;
    s.nations.vardania.trust = clamp(s.nations.vardania.trust + vHydroDelta * dt, 0, 100);

    // Kaelor cares about balanced midstream flow (35..85) & fish health (>= 55)
    const kBuff = s.nations.kaelor.incentiveBuffTimer > 0 ? 1.4 : 0;
    const kFlowOk = s.midstreamFlow >= 34 && s.midstreamFlow <= 88 ? 0.6 : -1.5;
    const kFishDelta = (s.fishHealth - 55) * 0.045;
    s.nations.kaelor.trust = clamp(s.nations.kaelor.trust + (kFlowOk + kFishDelta + kBuff) * dt, 0, 100);

    // Samarra cares about Rice Yield (>= 58%) & low Salinity (< 13 ppt)
    const sBuff = s.nations.samarra.incentiveBuffTimer > 0 ? 1.4 : 0;
    const sRiceDelta = (s.riceYield - 56) * 0.055;
    const sSaltPenalty = s.salinity > 13 ? -(s.salinity - 13) * 0.22 : 0.45;
    s.nations.samarra.trust = clamp(s.nations.samarra.trust + (sRiceDelta + sSaltPenalty + sBuff) * dt, 0, 100);

    this.recomputeTreatyStability();

    // Update live score
    s.score = this.computeCurrentScore();

    // 8. Crisis Trigger Checks
    s.crisisCooldownSec = Math.max(0, s.crisisCooldownSec - dt);
    if (s.crisisCooldownSec <= 0) {
      if (s.salinity >= 17.5) {
        this.spawnCrisis('saltwater_crisis');
      } else if (s.hydroOutput <= 44 && s.nations.vardania.trust < 62) {
        this.spawnCrisis('hydro_protest');
      } else if (s.fishHealth <= 38) {
        this.spawnCrisis('fishery_collapse');
      }
    }

    // 9. Failure Condition Checks (sustained collapse)
    if (s.salinity > 28 && s.riceYield < 18) {
      s.criticalDeltaTimer += dt;
    } else {
      s.criticalDeltaTimer = Math.max(0, s.criticalDeltaTimer - dt * 1.5);
    }

    const lowestTrust = Math.min(
      s.nations.vardania.trust,
      s.nations.kaelor.trust,
      s.nations.samarra.trust
    );
    if (s.treatyStability <= 14 || lowestTrust <= 5) {
      s.criticalTrustTimer += dt;
    } else {
      s.criticalTrustTimer = Math.max(0, s.criticalTrustTimer - dt * 1.5);
    }

    if (s.criticalDeltaTimer >= 6.5) {
      this.finishGame(false, 'Saltwater intrusion ruined the Samarra rice paddies, collapsing the coastal delta economy.');
      return;
    }
    if (s.criticalTrustTimer >= 6.5) {
      this.finishGame(false, 'Diplomatic breakdown! Unilateral dam hoarding fractured the Transboundary River Commission.');
      return;
    }

    this.emitAccum += dt;
    if (this.emitAccum >= 0.12) {
      this.emitAccum = 0;
      this.emit('stateChanged', s);
    }
  }

  private advanceSeason(): void {
    const s = this.state;
    s.seasonIndex += 1;

    if (s.seasonIndex >= TOTAL_SEASONS) {
      const survived = s.treatyStability >= 38 && s.riceYield >= 35;
      if (survived) {
        this.finishGame(
          true,
          'All three riparian nations signed the permanent 5-Year Basin Water-Sharing Pact! The Samarra Delta flourishes.'
        );
      } else {
        this.finishGame(
          false,
          'The 5-year term ended, but weakened trust and depleted rice harvests prevented treaty ratification.'
        );
      }
      return;
    }

    s.year = Math.floor(s.seasonIndex / 2) + 1;
    s.season = s.seasonIndex % 2 === 0 ? 'wet' : 'dry';

    // Award Commission Capital each season
    const cpGain = Math.round(18 + (s.treatyStability / 100) * 14);
    s.commissionCp = clamp(s.commissionCp + cpGain, 0, 120);

    // Introduce dramatic seasonal weather variations in Years 2-5
    s.droughtFactor = 1.0;
    if (s.year === 2 && s.season === 'dry') {
      s.droughtFactor = 0.78;
      this.emitBanner(`Year 2 Dry Season: Highland snowmelt is thin! Increase dam release to hold back saltwater. (+${cpGain} CP)`);
    } else if (s.year === 3 && s.season === 'wet') {
      s.droughtFactor = 1.2;
      this.emitBanner(`Year 3 Heavy Monsoon: Ideal time to open Silt-Flushing Gates and recharge reservoirs! (+${cpGain} CP)`);
    } else if (s.year === 4 && s.season === 'dry') {
      s.droughtFactor = 0.72;
      this.emitBanner(`Year 4 Severe Drought: Extreme low inflow! Use diplomacy and careful releases to protect the delta. (+${cpGain} CP)`);
    } else if (s.season === 'dry') {
      this.emitBanner(`Year ${s.year} Dry Season begins: Watch Delta Salinity closely! (+${cpGain} CP)`);
    } else {
      this.emitBanner(`Year ${s.year} Wet Monsoon arrives: Replenish reservoirs and flush nutrient silt downstream. (+${cpGain} CP)`);
    }

    this.emit('seasonChanged', s.year, s.season);
    this.emit('stateChanged', s);
  }

  private spawnCrisis(kind: 'saltwater_crisis' | 'hydro_protest' | 'fishery_collapse'): void {
    let crisis: CrisisEvent;
    if (kind === 'saltwater_crisis') {
      crisis = {
        id: 'saltwater_crisis',
        nation: 'samarra',
        title: 'Saltwater Intrusion Emergency',
        description:
          'Dry-season flow dropped too low! Brackish seawater is surging into the Samarra rice paddies, threatening the harvest and sparking envoy walkouts.',
        choices: [
          {
            id: 'mediate_salt',
            label: 'Deploy Expert Mediation Team',
            effectText: 'Broker emergency water sharing: +9 Trust all nations, -3.5 ppt Salinity, +7% Rice',
            costCp: 25,
            actionType: 'mediate',
          },
          {
            id: 'incentive_salt',
            label: 'Emergency Delta Relief Fund',
            effectText: 'Compensate Samarra farmers & build tidal barriers: +18 Samarra Trust, -4.5 ppt Salinity',
            costCp: 20,
            actionType: 'incentive',
          },
          {
            id: 'sanction_salt',
            label: 'Sanction Upstream Hoarding',
            effectText: 'Force immediate upstream release: -5 ppt Salinity, +10 Samarra Trust, -6 Vardania Trust',
            costCp: 15,
            actionType: 'sanction',
          },
          {
            id: 'override_salt',
            label: 'Emergency Spillway Override (Free)',
            effectText: 'Force 80% dam release immediately: -4 ppt Salinity, -10 Vardania Trust',
            costCp: 0,
            actionType: 'override',
          },
        ],
      };
    } else if (kind === 'hydro_protest') {
      crisis = {
        id: 'hydro_protest',
        nation: 'vardania',
        title: 'Highland Hydro Grid Protests',
        description:
          'Vardania cities face rolling brownouts due to low turbine output. Highland governors threaten to close the spillway gates unilaterally.',
        choices: [
          {
            id: 'incentive_hydro',
            label: 'Green Grid Economic Incentives',
            effectText: 'Subsidize Vardania power grid: +18 Vardania Trust, +12 MW Hydro cushion',
            costCp: 20,
            actionType: 'incentive',
          },
          {
            id: 'mediate_hydro',
            label: 'Expert Mediation Summit',
            effectText: 'Negotiate shared power credits: +9 Trust across all three nations',
            costCp: 25,
            actionType: 'mediate',
          },
          {
            id: 'override_hydro',
            label: 'Permit Temporary Hoarding (Free)',
            effectText: 'Throttle Vardania release to 30%: +8 Vardania Trust, -10 Samarra Trust',
            costCp: 0,
            actionType: 'override',
          },
        ],
      };
    } else {
      crisis = {
        id: 'fishery_collapse',
        nation: 'kaelor',
        title: 'Midstream Fishery Migration Crisis',
        description:
          'Blocked fish ladders and erratic currents have stalled migratory spawning runs in Kaelor Valley. River guilds are blockading the barrage.',
        choices: [
          {
            id: 'incentive_fish',
            label: 'Fund Valley Hatchery Grants',
            effectText: 'Support Kaelor river guilds: +18 Kaelor Trust, +14% Fish Health',
            costCp: 20,
            actionType: 'incentive',
          },
          {
            id: 'mediate_fish',
            label: 'Expert Ecology Mediation',
            effectText: 'Joint basin fisheries accord: +9 Trust all nations, +8% Fish Health',
            costCp: 25,
            actionType: 'mediate',
          },
          {
            id: 'override_fish',
            label: 'Mandate Open Fish Ladders (Free)',
            effectText: 'Re-open both fish ladders: +6 Kaelor Trust, -6 Vardania Trust',
            costCp: 0,
            actionType: 'override',
          },
        ],
      };
    }

    this.state.activeCrisis = crisis;
    this.emit('crisisTriggered', crisis);
    this.emit('stateChanged', this.state);
  }

  private recomputeTreatyStability(): void {
    const s = this.state;
    const v = s.nations.vardania.trust;
    const k = s.nations.kaelor.trust;
    const sm = s.nations.samarra.trust;
    const avg = (v + k + sm) / 3;
    const minTrust = Math.min(v, k, sm);
    const penalty = minTrust < 30 ? (30 - minTrust) * 0.7 : 0;
    s.treatyStability = clamp(avg - penalty, 0, 100);
  }

  private computeCurrentScore(): number {
    const s = this.state;
    const progressPoints = s.seasonIndex * 120 + Math.floor(s.seasonProgress * 120);
    const ecologicalScore =
      s.treatyStability * 4.5 +
      s.riceYield * 3.5 +
      s.fishHealth * 2.5 +
      s.hydroOutput * 2.0 +
      s.crisesResolved * 150;
    return Math.round(progressPoints + ecologicalScore);
  }

  private finishGame(victory: boolean, reason: string): void {
    const s = this.state;
    s.screen = 'gameover';
    s.victory = victory;
    s.endReason = reason;
    s.activeCrisis = null;
    s.score = this.computeCurrentScore() + (victory ? 1000 : 0);
    if (s.score > s.highScore) {
      s.highScore = s.score;
    }
    this.emit('gameOver', victory, s);
    this.emit('stateChanged', s);
  }

  private emitBanner(text: string): void {
    this.state.lastBanner = text;
    this.emit('banner', text);
  }
}

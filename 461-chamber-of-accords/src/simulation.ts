import EventEmitter from 'eventemitter3';
import {
  BASE_DC_PER_TURN,
  GA_CONSENSUS_TARGET,
  MAX_AIRLIFTS_PER_TURN,
  MAX_TURNS,
  P5_VETO_THRESHOLD,
  TIER_CONFIGS,
  createInitialAccords,
  createInitialBlocs,
  createInitialP5,
} from './gameData';
import {
  AccordId,
  AccordState,
  ActiveCrisis,
  AirliftEventPayload,
  ComplianceTier,
  GameScreen,
  GameStateSnapshot,
  PermanentMember,
  RegionalBloc,
  TargetMode,
  VoteResultPayload,
} from './types';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

export interface SimEvents {
  stateChanged: (snapshot: GameStateSnapshot) => void;
  toast: (message: string) => void;
  airlift: (payload: AirliftEventPayload) => void;
  voteResult: (payload: VoteResultPayload) => void;
  crisisTriggered: (crisis: ActiveCrisis) => void;
  blocPulse: (blocId: string) => void;
  optOutTriggered: (names: string[]) => void;
}

export class DiplomacySimulation extends EventEmitter<SimEvents> {
  private screen: GameScreen = 'title';
  private turn = 1;
  private diplomaticCapital = BASE_DC_PER_TURN;
  private globalTrust = 70;
  private activeAccordId: AccordId = 'health';
  private targetMode: TargetMode = 'none';
  private selectedBlocId: string | null = null;
  private airliftsThisTurn = 0;
  private accords: Record<AccordId, AccordState> = createInitialAccords();
  private p5Members: PermanentMember[] = createInitialP5();
  private blocs: RegionalBloc[] = createInitialBlocs();
  private activeCrisis: ActiveCrisis | null = null;
  private won = false;
  private endReason = '';
  private score = 0;
  private pandemicTriggeredCount = 0;
  private leakTriggeredCount = 0;
  private elapsedSeconds = 0;

  constructor() {
    super();
    this.recomputeScore();
  }

  public getSnapshot(): GameStateSnapshot {
    const gaConsensus = this.computeGaConsensus();
    const vetoRiskCount = this.p5Members.filter((m) => m.approval < P5_VETO_THRESHOLD).length;
    const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;

    return {
      screen: this.screen,
      score: this.score,
      lives: this.globalTrust,
      turn: this.turn,
      maxTurns: MAX_TURNS,
      diplomaticCapital: this.diplomaticCapital,
      maxCapital: BASE_DC_PER_TURN + 2,
      globalTrust: this.globalTrust,
      gaConsensus,
      activeAccordId: this.activeAccordId,
      targetMode: this.targetMode,
      selectedBlocId: this.selectedBlocId,
      airliftsThisTurn: this.airliftsThisTurn,
      accords: {
        health: { ...this.accords.health },
        maritime: { ...this.accords.maritime },
        climate: { ...this.accords.climate },
      },
      p5Members: this.p5Members.map((m) => ({ ...m })),
      blocs: this.blocs.map((b) => ({ ...b })),
      activeCrisis: this.activeCrisis ? { ...this.activeCrisis } : null,
      vetoRiskCount,
      ratifiedCount,
      won: this.won,
      endReason: this.endReason,
      player: {
        x: 0.5,
        y: 0.82,
        role: 'Diplomatic Envoy',
      },
    };
  }

  public startSession(): void {
    this.resetInternal('playing');
    this.emit('toast', 'Session 1 convened. Draft clauses, build blocs, and avoid P5 vetoes.');
    this.emitState();
  }

  public restartSession(): void {
    this.resetInternal('playing');
    this.emit('toast', 'New UN Security & Humanitarian Council session convened.');
    this.emitState();
  }

  private resetInternal(targetScreen: GameScreen): void {
    this.screen = targetScreen;
    this.turn = 1;
    this.diplomaticCapital = BASE_DC_PER_TURN;
    this.globalTrust = 70;
    this.activeAccordId = 'health';
    this.targetMode = 'none';
    this.selectedBlocId = null;
    this.airliftsThisTurn = 0;
    this.accords = createInitialAccords();
    this.p5Members = createInitialP5();
    this.blocs = createInitialBlocs();
    this.activeCrisis = null;
    this.won = false;
    this.endReason = '';
    this.pandemicTriggeredCount = 0;
    this.leakTriggeredCount = 0;
    this.elapsedSeconds = 0;
    this.recomputeScore();
  }

  public sim(seconds: number): void {
    this.elapsedSeconds += Math.max(0, seconds);
  }

  public selectAccord(id: AccordId): void {
    if (this.screen !== 'playing') return;
    this.activeAccordId = id;
    this.targetMode = 'none';
    this.emitState();
  }

  public setTargetMode(mode: TargetMode): void {
    if (this.screen !== 'playing') return;
    this.targetMode = this.targetMode === mode ? 'none' : mode;
    if (this.targetMode === 'lobby') {
      this.emit('toast', 'Select a Regional Voting Bloc on the chamber wings or world map to lobby (1 DC).');
    } else if (this.targetMode === 'airlift') {
      this.emit('toast', 'Select a region on the UN-blue world map to dispatch a WHO/UNICEF airlift (1 DC).');
    }
    this.emitState();
  }

  public draftTier(tier: ComplianceTier): boolean {
    if (this.screen !== 'playing') return false;
    const accord = this.accords[this.activeAccordId];
    if (accord.ratified) {
      this.emit('toast', `${accord.name} is already ratified!`);
      return false;
    }
    if (accord.tier === tier) {
      return false;
    }
    if (this.diplomaticCapital < 1) {
      this.emit('toast', 'Not enough Diplomatic Capital (DC). Advance to Next Session to refresh.');
      return false;
    }

    this.diplomaticCapital -= 1;
    const oldCfg = TIER_CONFIGS[accord.tier];
    const newCfg = TIER_CONFIGS[tier];
    accord.tier = tier;
    accord.clauseDraftedThisTurn = true;

    const p5Shift = Math.round((newCfg.p5Delta - oldCfg.p5Delta) * 0.55);
    const optedOutNames: string[] = [];

    for (const p5 of this.p5Members) {
      let delta = p5Shift;
      if (tier === 'binding' && p5.sovereigntySensitivity === 'high' && !accord.sovereignSafeguard) {
        delta -= 8;
        p5.optedOut = true;
        optedOutNames.push(p5.name);
      } else if (tier !== 'binding' && accord.sovereignSafeguard) {
        p5.optedOut = false;
      }
      p5.approval = clamp(p5.approval + delta, 5, 100);
    }

    if (optedOutNames.length > 0) {
      this.emit('optOutTriggered', optedOutNames);
      this.emit(
        'toast',
        `Drafted ${newCfg.name}. Warning: ${optedOutNames.join(', ')} opted out over sovereignty!`
      );
    } else {
      this.emit('toast', `Drafted ${newCfg.name} for ${accord.name}.`);
    }

    this.recomputeScore();
    this.emitState();
    return true;
  }

  public toggleSovereignSafeguard(): boolean {
    if (this.screen !== 'playing') return false;
    const accord = this.accords[this.activeAccordId];
    if (accord.ratified) {
      this.emit('toast', `${accord.name} is already ratified.`);
      return false;
    }
    if (this.diplomaticCapital < 1) {
      this.emit('toast', 'Need 1 DC to amend Sovereign Verification Safeguards.');
      return false;
    }

    this.diplomaticCapital -= 1;
    accord.sovereignSafeguard = !accord.sovereignSafeguard;

    if (accord.sovereignSafeguard) {
      for (const p5 of this.p5Members) {
        p5.optedOut = false;
        const boost = p5.sovereigntySensitivity === 'high' ? 11 : 6;
        p5.approval = clamp(p5.approval + boost, 5, 100);
      }
      for (const b of this.blocs) {
        b.optedOut = false;
      }
      this.emit('toast', 'Sovereign Verification Safeguard ENABLED — opt-outs cleared & P5 reassured.');
    } else {
      const optedOutNames: string[] = [];
      for (const p5 of this.p5Members) {
        if (p5.sovereigntySensitivity === 'high') {
          p5.approval = clamp(p5.approval - 9, 5, 100);
          p5.optedOut = true;
          optedOutNames.push(p5.name);
        }
      }
      if (optedOutNames.length > 0) {
        this.emit('optOutTriggered', optedOutNames);
      }
      this.emit('toast', 'Sovereign Safeguard REMOVED — +6% GA enthusiasm, but sovereign powers opted out!');
    }

    this.recomputeScore();
    this.emitState();
    return true;
  }

  public lobbyBloc(blocId: string): boolean {
    if (this.screen !== 'playing') return false;
    if (this.diplomaticCapital < 1) {
      this.emit('toast', 'Not enough DC to lobby. End session to refresh 4 DC.');
      return false;
    }
    const bloc = this.blocs.find((b) => b.id === blocId);
    if (!bloc) return false;

    this.diplomaticCapital -= 1;
    this.selectedBlocId = blocId;
    this.targetMode = 'none';

    bloc.support = clamp(bloc.support + 16, 10, 100);
    bloc.optedOut = false;

    // Lobbying a regional bloc also pressures allied P5 members
    for (const p5 of this.p5Members) {
      if (p5.alliedBlocId === blocId) {
        p5.approval = clamp(p5.approval + 7, 5, 100);
        if (p5.approval >= P5_VETO_THRESHOLD) {
          p5.optedOut = false;
        }
      }
    }

    this.globalTrust = clamp(this.globalTrust + 2, 0, 100);
    this.emit('blocPulse', blocId);
    this.emit('toast', `Lobbied ${bloc.name} (+16% support) and pressured allied Permanent Members.`);
    this.recomputeScore();
    this.emitState();
    return true;
  }

  public dispatchAirlift(blocId?: string): boolean {
    if (this.screen !== 'playing') return false;
    if (this.diplomaticCapital < 1) {
      this.emit('toast', 'Not enough DC to dispatch a WHO/UNICEF airlift.');
      return false;
    }
    if (this.airliftsThisTurn >= MAX_AIRLIFTS_PER_TURN) {
      this.emit('toast', 'Maximum 2 humanitarian airlifts per session reached.');
      return false;
    }

    // Pick target bloc: explicit, or highest crisisSeverity / lowest support
    let target = blocId ? this.blocs.find((b) => b.id === blocId) : undefined;
    if (!target) {
      target = [...this.blocs].sort((a, b) => {
        if (b.crisisSeverity !== a.crisisSeverity) return b.crisisSeverity - a.crisisSeverity;
        return a.support - b.support;
      })[0];
    }
    if (!target) return false;

    this.diplomaticCapital -= 1;
    this.airliftsThisTurn += 1;
    this.targetMode = 'none';
    this.selectedBlocId = target.id;

    target.support = clamp(target.support + 14, 10, 100);
    target.optedOut = false;
    const hadCrisis = target.crisisSeverity > 0;
    if (target.crisisSeverity > 0) {
      target.crisisSeverity = Math.max(0, target.crisisSeverity - 1);
    }

    this.globalTrust = clamp(this.globalTrust + (hadCrisis ? 10 : 8), 0, 100);
    for (const p5 of this.p5Members) {
      p5.approval = clamp(p5.approval + 4, 5, 100);
    }

    const agency: 'WHO' | 'UNICEF' = this.activeCrisis?.type === 'pandemic' ? 'WHO' : 'UNICEF';
    this.emit('airlift', {
      blocId: target.id,
      fromX: 0,
      fromY: 0.72,
      toOffsetX: target.mapOffsetX,
      toOffsetY: target.mapOffsetY,
      agency,
    });

    // Check if pandemic crisis was resolved by airlift to crisis region
    if (
      this.activeCrisis &&
      !this.activeCrisis.resolved &&
      this.activeCrisis.type === 'pandemic' &&
      this.activeCrisis.targetBlocId === target.id &&
      target.crisisSeverity === 0
    ) {
      this.activeCrisis.resolved = true;
      this.activeCrisis = null;
      this.diplomaticCapital = Math.min(BASE_DC_PER_TURN + 2, this.diplomaticCapital + 1);
      this.emit('toast', `${agency} Airlift contained the pandemic in ${target.name}! (+1 Bonus DC)`);
    } else {
      this.emit(
        'toast',
        `${agency} Relief Airlift reached ${target.name} (+14% bloc, +${hadCrisis ? 10 : 8}% Trust).`
      );
    }

    this.recomputeScore();
    this.emitState();
    return true;
  }

  public callCouncilVote(): VoteResultPayload | null {
    if (this.screen !== 'playing') return null;
    const accord = this.accords[this.activeAccordId];
    if (accord.ratified) {
      this.emit('toast', `${accord.name} is already ratified!`);
      return null;
    }
    if (this.diplomaticCapital < 1) {
      this.emit('toast', 'Need 1 DC to call a Security Council & General Assembly vote.');
      return null;
    }

    this.diplomaticCapital -= 1;
    this.targetMode = 'none';

    const gaConsensus = this.computeGaConsensus();

    // Check for P5 veto: < 45% vetoes unless supermajority GA consensus >= 80% pressures a borderline 38-44% member to abstain
    const vetoingMembers = this.p5Members
      .filter((m) => {
        if (m.approval >= P5_VETO_THRESHOLD) return false;
        if (gaConsensus >= 80 && m.approval >= 38) return false;
        return true;
      })
      .sort((a, b) => a.approval - b.approval);

    if (vetoingMembers.length > 0) {
      const vetoMember = vetoingMembers[0];
      accord.vetoCount += 1;
      this.globalTrust = clamp(this.globalTrust - 8, 0, 100);
      const result: VoteResultPayload = {
        accordId: accord.id,
        outcome: 'vetoed',
        vetoMember: { ...vetoMember },
        gaConsensus,
      };
      this.emit('voteResult', result);
      this.emit(
        'toast',
        `VETOED by ${vetoMember.name} (${vetoMember.approval}% approval)! Raise P5 approval to 45%+ or enable Sovereign Safeguards.`
      );
      this.checkEndConditions();
      this.recomputeScore();
      this.emitState();
      return result;
    }

    if (gaConsensus < GA_CONSENSUS_TARGET) {
      const result: VoteResultPayload = {
        accordId: accord.id,
        outcome: 'tabled',
        gaConsensus,
      };
      this.emit('voteResult', result);
      this.emit(
        'toast',
        `Motion tabled: GA Consensus is ${gaConsensus}% (need ${GA_CONSENSUS_TARGET}%). Lobby blocs or upgrade compliance tier.`
      );
      this.emitState();
      return result;
    }

    // RATIFIED!
    accord.ratified = true;
    const tierCfg = TIER_CONFIGS[accord.tier];
    this.globalTrust = clamp(this.globalTrust + 10 + tierCfg.trustBonus, 0, 100);
    for (const p5 of this.p5Members) {
      p5.approval = clamp(p5.approval + 6, 5, 100);
      p5.optedOut = false;
    }

    // If pandemic crisis was active and Health Accord ratified, resolve pandemic!
    if (accord.id === 'health' && this.activeCrisis?.type === 'pandemic') {
      this.activeCrisis.resolved = true;
      this.activeCrisis = null;
    }

    const result: VoteResultPayload = {
      accordId: accord.id,
      outcome: 'ratified',
      gaConsensus,
    };
    this.emit('voteResult', result);
    this.emit('toast', `${accord.name} RATIFIED with ${gaConsensus}% General Assembly consensus!`);

    // Auto-select next unratified accord for smooth flow
    const nextAccord = (['health', 'maritime', 'climate'] as AccordId[]).find(
      (id) => !this.accords[id].ratified
    );
    if (nextAccord) {
      this.activeAccordId = nextAccord;
    }

    this.checkEndConditions();
    this.recomputeScore();
    this.emitState();
    return result;
  }

  public resolveCrisisAction(actionId: 'audit' | 'backchannel' | 'emergency_protocol'): boolean {
    if (this.screen !== 'playing' || !this.activeCrisis) return false;
    const cost = actionId === 'emergency_protocol' ? 2 : 1;
    if (this.diplomaticCapital < cost) {
      this.emit('toast', `Need ${cost} DC for this crisis response.`);
      return false;
    }

    this.diplomaticCapital -= cost;

    if (this.activeCrisis.type === 'pandemic' && actionId === 'emergency_protocol') {
      this.globalTrust = clamp(this.globalTrust + 10, 0, 100);
      for (const b of this.blocs) {
        b.crisisSeverity = 0;
        b.support = clamp(b.support + 6, 10, 100);
      }
      this.activeCrisis = null;
      this.emit('toast', 'Emergency WHO Health Protocol enacted! Pandemic contained (+10% Trust).');
    } else if (this.activeCrisis.type === 'leak' && actionId === 'audit') {
      this.globalTrust = clamp(this.globalTrust + 12, 0, 100);
      for (const b of this.blocs) {
        b.support = clamp(b.support + 6, 10, 100);
      }
      const p5 = this.p5Members.find((m) => m.id === this.activeCrisis?.implicatedP5Id);
      if (p5) p5.approval = clamp(p5.approval - 8, 5, 100);
      this.activeCrisis = null;
      this.emit('toast', 'Independent Verification Audit launched: Global Trust restored (+12%).');
    } else if (this.activeCrisis.type === 'leak' && actionId === 'backchannel') {
      this.globalTrust = clamp(this.globalTrust + 5, 0, 100);
      const p5 = this.p5Members.find((m) => m.id === this.activeCrisis?.implicatedP5Id);
      if (p5) p5.approval = clamp(p5.approval + 8, 5, 100);
      for (const b of this.blocs) {
        b.support = clamp(b.support - 4, 10, 100);
      }
      this.activeCrisis = null;
      this.emit('toast', 'Quiet Backchannel settled the leak: P5 stabilized (+8%), modest Trust recovery.');
    }

    this.recomputeScore();
    this.emitState();
    return true;
  }

  public endTurn(): void {
    if (this.screen !== 'playing') return;

    this.turn += 1;
    this.diplomaticCapital = BASE_DC_PER_TURN;
    this.airliftsThisTurn = 0;
    this.targetMode = 'none';

    for (const acc of Object.values(this.accords)) {
      acc.clauseDraftedThisTurn = false;
    }

    // 1. Sovereign Verification Safeguard check on active accord
    const activeAccord = this.accords[this.activeAccordId];
    if (!activeAccord.ratified && !activeAccord.sovereignSafeguard) {
      const optedOut: string[] = [];
      for (const p5 of this.p5Members) {
        if (p5.sovereigntySensitivity === 'high') {
          p5.approval = clamp(p5.approval - 5, 5, 100);
          p5.optedOut = true;
          optedOut.push(p5.name);
        }
      }
      if (optedOut.length > 0) {
        this.emit('optOutTriggered', optedOut);
      }
    }

    // 2. Tick active crisis deadline
    if (this.activeCrisis && !this.activeCrisis.resolved) {
      this.activeCrisis.turnsRemaining -= 1;
      if (this.activeCrisis.turnsRemaining <= 0) {
        const penalty = this.activeCrisis.type === 'pandemic' ? 20 : 12;
        this.globalTrust = clamp(this.globalTrust - penalty, 0, 100);
        this.emit(
          'toast',
          `${this.activeCrisis.title} deadline missed! Global Trust fell by -${penalty}%.`
        );
        this.activeCrisis = null;
      }
    }

    // 3. Subtle diplomatic drift
    for (const b of this.blocs) {
      if (b.crisisSeverity > 0) {
        b.support = clamp(b.support - 4, 10, 100);
        this.globalTrust = clamp(this.globalTrust - 2, 0, 100);
      }
    }

    // 4. Trigger dynamic crisis events on key turns
    if (!this.activeCrisis && this.turn <= MAX_TURNS) {
      if ((this.turn === 3 || this.turn === 8) && !this.accords.health.ratified && this.pandemicTriggeredCount < 2) {
        this.triggerPandemicCrisis();
      } else if ((this.turn === 5 || this.turn === 10) && this.leakTriggeredCount < 2) {
        this.triggerWhistleblowerLeak();
      }
    }

    this.checkEndConditions();
    this.recomputeScore();
    this.emitState();
  }

  private triggerPandemicCrisis(): void {
    this.pandemicTriggeredCount += 1;
    const targetBloc = this.blocs[this.pandemicTriggeredCount === 1 ? 2 : 3]; // Global South or Maritime
    targetBloc.crisisSeverity = 1;
    targetBloc.support = clamp(targetBloc.support - 8, 10, 100);
    this.globalTrust = clamp(this.globalTrust - 6, 0, 100);

    const crisis: ActiveCrisis = {
      id: `pandemic_${this.turn}`,
      type: 'pandemic',
      title: 'SUDDEN GLOBAL PANDEMIC ALERT',
      description: `Outbreak in ${targetBloc.name}! Dispatch a WHO Airlift to ${targetBloc.shortName}, enact Emergency Protocol (2 DC), or ratify Public Health within 2 sessions.`,
      turnsRemaining: 2,
      targetBlocId: targetBloc.id,
      resolved: false,
    };
    this.activeCrisis = crisis;
    this.emit('crisisTriggered', crisis);
  }

  private triggerWhistleblowerLeak(): void {
    this.leakTriggeredCount += 1;
    const implicated = this.p5Members[this.leakTriggeredCount === 1 ? 2 : 3]; // Eurasian or Pacific
    this.globalTrust = clamp(this.globalTrust - 12, 0, 100);

    const crisis: ActiveCrisis = {
      id: `leak_${this.turn}`,
      type: 'leak',
      title: 'WHISTLEBLOWER VERIFICATION LEAK',
      description: `Leaked cables reveal ${implicated.name} bypassed voluntary verification pacts (-12% Trust). Choose an Independent Audit or Quiet Backchannel within 2 sessions.`,
      turnsRemaining: 2,
      implicatedP5Id: implicated.id,
      resolved: false,
    };
    this.activeCrisis = crisis;
    this.emit('crisisTriggered', crisis);
  }

  private computeGaConsensus(): number {
    const accord = this.accords[this.activeAccordId];
    const avgBloc =
      this.blocs.reduce((sum, b) => sum + b.support, 0) / Math.max(1, this.blocs.length);
    const tierBonus = TIER_CONFIGS[accord.tier].gaBonus;
    const safeguardMod = accord.sovereignSafeguard ? -3 : 5;
    const optOutPenalty =
      this.p5Members.filter((m) => m.optedOut).length * 9 +
      this.blocs.filter((b) => b.optedOut).length * 10;

    return clamp(avgBloc + tierBonus * 0.65 + safeguardMod - optOutPenalty, 0, 100);
  }

  private checkEndConditions(): void {
    const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;
    if (ratifiedCount === 3) {
      this.screen = 'gameover';
      this.won = true;
      this.endReason = `All three global accords ratified in ${this.turn} sessions with ${this.globalTrust}% Global Trust.`;
      return;
    }

    if (this.globalTrust <= 0) {
      this.screen = 'gameover';
      this.won = false;
      this.endReason = 'Global Trust collapsed to 0%. Multilateral negotiations have broken down.';
      return;
    }

    if (this.turn > MAX_TURNS) {
      this.screen = 'gameover';
      this.won = false;
      this.endReason = `Session ${MAX_TURNS} concluded with ${ratifiedCount} of 3 accords ratified.`;
    }
  }

  private recomputeScore(): void {
    const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;
    const avgP5 = this.p5Members.reduce((s, m) => s + m.approval, 0) / this.p5Members.length;
    const turnsBonus = this.won ? (MAX_TURNS - this.turn + 1) * 50 : 0;
    this.score = Math.round(ratifiedCount * 350 + this.globalTrust * 4 + avgP5 * 2 + turnsBonus);
  }

  private emitState(): void {
    this.emit('stateChanged', this.getSnapshot());
  }
}

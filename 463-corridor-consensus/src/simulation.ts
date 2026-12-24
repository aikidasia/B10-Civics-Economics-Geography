import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  buildStakeholderQuote,
  CORRIDOR_SEGMENTS,
  HEARING_ACTIONS_ROUND_1,
  HEARING_ACTIONS_ROUND_2,
  PETITION_SPAWN_SLOTS,
  STAKEHOLDERS,
  VISION_COSTS,
  VISION_LABELS,
} from './data';
import {
  CorridorSegmentState,
  CouncilSeatVote,
  EndOutcome,
  GamePhase,
  GameScreen,
  HearingActionOption,
  PetitionMarker,
  SaveRecord,
  StakeholderId,
  StakeholderRuntime,
  VisionType,
} from './types';

const DEFAULT_SAVE: SaveRecord = { bestScore: 0, wins: 0 };

export class CorridorSim extends EventEmitter {
  screen: GameScreen = 'title';
  phase: GamePhase = 'planning_1';
  budget = 10.0;
  petitionsVerified = 0;
  publicTrust = 68;
  recallRisk = 0;
  developerDecision: 'pending' | 'compromise' | 'rejected' | 'accepted' = 'pending';

  selectedSegmentId: number | null = 0;
  selectedStakeholderId: StakeholderId | null = null;

  segments: CorridorSegmentState[] = [];
  stakeholders: Record<StakeholderId, StakeholderRuntime> = {} as Record<
    StakeholderId,
    StakeholderRuntime
  >;
  petitions: PetitionMarker[] = [];
  outcome: EndOutcome | null = null;
  saveRecord: SaveRecord = { ...DEFAULT_SAVE };

  private simTime = 0;
  private nextPetitionSpawnAt = 4.5;
  private petitionSerial = 0;
  private paused = false;

  constructor() {
    super();
    this.resetRunState();
  }

  async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveRecord>('corridor_consensus_record', DEFAULT_SAVE);
    this.saveRecord = {
      bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
      wins: Number.isFinite(raw?.wins) ? raw.wins : 0,
    };
    this.emit('state-changed');
  }

  resetRunState(): void {
    this.phase = 'planning_1';
    this.budget = 10.0;
    this.petitionsVerified = 0;
    this.publicTrust = 68;
    this.recallRisk = 0;
    this.developerDecision = 'pending';
    this.selectedSegmentId = 0;
    this.selectedStakeholderId = null;
    this.outcome = null;
    this.simTime = 0;
    this.nextPetitionSpawnAt = 3.5;
    this.petitionSerial = 0;

    this.segments = CORRIDOR_SEGMENTS.map((seg) => ({
      id: seg.id,
      vision: 'empty',
      locked: false,
    }));

    this.stakeholders = {
      commuters: {
        id: 'commuters',
        approval: 40,
        bonusApproval: 0,
        organizedOpposition: false,
        quote: '',
      },
      shops: {
        id: 'shops',
        approval: 40,
        bonusApproval: 0,
        organizedOpposition: false,
        quote: '',
      },
      homeowners: {
        id: 'homeowners',
        approval: 40,
        bonusApproval: 0,
        organizedOpposition: false,
        quote: '',
      },
      youth: {
        id: 'youth',
        approval: 40,
        bonusApproval: 0,
        organizedOpposition: false,
        quote: '',
      },
    };

    // Spawn 3 initial verified-ready resident petition markers across the neighborhood
    this.petitions = [];
    this.spawnPetitionAtSlot(0);
    this.spawnPetitionAtSlot(4);
    this.spawnPetitionAtSlot(6);

    this.recomputeApprovals();
  }

  startGame(): void {
    this.resetRunState();
    this.screen = 'playing';
    this.emit('state-changed');
    this.emit('toast', 'Tap rail corridor segments to plan, and collect glowing resident petitions!');
  }

  restartGame(): void {
    this.resetRunState();
    this.screen = 'playing';
    this.emit('state-changed');
    this.emit('toast', 'New facilitation started. Build consensus across all 4 neighborhoods!');
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  selectSegment(id: number | null): void {
    this.selectedSegmentId = id;
    this.emit('state-changed');
  }

  selectStakeholder(id: StakeholderId | null): void {
    this.selectedStakeholderId = id;
    this.emit('state-changed');
  }

  getConsensus(): number {
    const vals = STAKEHOLDERS.map((s) => this.stakeholders[s.id].approval);
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }

  getAssignedCount(): number {
    return this.segments.filter((s) => s.vision !== 'empty').length;
  }

  getVisionCounts(): Record<VisionType, number> {
    const counts: Record<VisionType, number> = {
      empty: 0,
      bikeway: 0,
      housing: 0,
      park: 0,
      compromise: 0,
      corporate: 0,
    };
    for (const seg of this.segments) {
      counts[seg.vision] += 1;
    }
    return counts;
  }

  assignSegmentVision(segmentId: number, vision: VisionType): { ok: boolean; message?: string } {
    if (this.screen !== 'playing') return { ok: false };
    if (
      this.phase !== 'planning_1' &&
      this.phase !== 'planning_2' &&
      this.phase !== 'planning_3'
    ) {
      return { ok: false, message: 'Finish the current civic session first.' };
    }

    const seg = this.segments[segmentId];
    if (!seg) return { ok: false };
    if (seg.locked) {
      return { ok: false, message: 'This segment is locked by a signed agreement.' };
    }
    if (seg.vision === vision) {
      return { ok: true };
    }

    const refund = VISION_COSTS[seg.vision] || 0;
    const cost = VISION_COSTS[vision] || 0;
    const projectedBudget = Math.round((this.budget + refund - cost) * 10) / 10;

    if (projectedBudget < 0) {
      this.emit('sfx', 'warning_cue');
      this.emit(
        'toast',
        `Need $${cost.toFixed(1)}M for ${VISION_LABELS[vision]}. Verify more resident petitions for civic grants!`,
      );
      return { ok: false, message: 'Insufficient budget.' };
    }

    const prevConsensus = this.getConsensus();
    this.budget = projectedBudget;
    seg.vision = vision;
    this.selectedSegmentId = segmentId;
    this.recomputeApprovals();

    const newConsensus = this.getConsensus();
    this.emit('sfx', newConsensus > prevConsensus ? 'approval_up' : 'pin_click');
    this.emit('segment-updated', segmentId, vision);
    this.emit('state-changed');
    return { ok: true };
  }

  collectPetition(petitionId: string): boolean {
    if (this.screen !== 'playing') return false;
    const marker = this.petitions.find((p) => p.id === petitionId && !p.collected);
    if (!marker) return false;

    marker.collected = true;
    this.petitionsVerified += 1;
    this.budget = Math.round((this.budget + marker.grantValue) * 10) / 10;
    this.adjustTrust(marker.trustBonus);

    this.emit('sfx', 'petition_chime');
    this.emit('petition-collected', marker);
    this.emit(
      'toast',
      `Verified ${marker.neighborhood} petition! +$${marker.grantValue.toFixed(1)}M Civic Grant & +${marker.trustBonus} Trust.`,
    );
    this.emit('state-changed');
    return true;
  }

  private spawnPetitionAtSlot(slotIndex: number): void {
    const slot = PETITION_SPAWN_SLOTS[slotIndex % PETITION_SPAWN_SLOTS.length];
    this.petitionSerial += 1;
    this.petitions.push({
      id: `pet_${this.petitionSerial}`,
      nx: slot.nx,
      ny: slot.ny,
      neighborhood: slot.neighborhood,
      grantValue: 1.5,
      trustBonus: 4,
      collected: false,
    });
  }

  private maybeSpawnNextPetition(): void {
    const active = this.petitions.filter((p) => !p.collected);
    if (active.length >= 3 || this.petitions.length >= PETITION_SPAWN_SLOTS.length + 4) return;
    const usedCoords = new Set(active.map((p) => `${p.nx},${p.ny}`));
    const candidates = PETITION_SPAWN_SLOTS.map((s, idx) => ({ s, idx })).filter(
      ({ s }) => !usedCoords.has(`${s.nx},${s.ny}`),
    );
    if (candidates.length === 0) return;
    const pick = candidates[this.petitionSerial % candidates.length];
    this.spawnPetitionAtSlot(pick.idx);
    this.emit('state-changed');
  }

  recomputeApprovals(): void {
    const counts = this.getVisionCounts();
    const hasHybrid =
      counts.bikeway >= 1 && (counts.housing >= 1 || counts.compromise >= 1) && counts.park >= 1;

    for (const cfg of STAKEHOLDERS) {
      const rt = this.stakeholders[cfg.id];
      let score = 24 + rt.bonusApproval;

      for (const seg of this.segments) {
        if (seg.vision === 'empty') continue;
        const segCfg = CORRIDOR_SEGMENTS[seg.id];
        score += segCfg.affinities[cfg.id][seg.vision] ?? 0;
      }

      // Continuity bonus for commuters if 2+ bikeway segments exist
      if (cfg.id === 'commuters' && counts.bikeway >= 2) {
        score += 10;
      }
      // Hybrid vision synergy bonus for all stakeholders
      if (hasHybrid) {
        score += 8;
      }
      // Verified resident petitions gently boost civic confidence
      score += Math.min(8, this.petitionsVerified * 1.5);

      rt.approval = Math.max(5, Math.min(100, Math.round(score)));
      rt.quote = buildStakeholderQuote(cfg.id, rt.approval, rt.organizedOpposition, counts);
    }
  }

  private adjustTrust(delta: number): void {
    this.publicTrust = Math.max(0, Math.min(100, Math.round(this.publicTrust + delta)));
    if (this.publicTrust < 40) {
      this.recallRisk = Math.min(100, Math.round(this.recallRisk + (40 - this.publicTrust) * 0.65));
    } else if (delta > 0 && this.recallRisk > 0) {
      this.recallRisk = Math.max(0, Math.round(this.recallRisk - delta * 1.4));
    }

    if (this.publicTrust <= 0 || this.recallRisk >= 100) {
      this.triggerRecallDefeat();
    }
  }

  triggerPhaseAction(): void {
    if (this.screen !== 'playing') return;

    if (this.phase === 'planning_1') {
      if (this.getAssignedCount() < 2) {
        this.emit('sfx', 'warning_cue');
        this.emit('toast', 'Assign at least 2 corridor segments before convening Public Hearing #1.');
        return;
      }
      this.evaluateOppositionCheckpoint();
      this.phase = 'hearing_1';
      this.emit('sfx', 'hearing_bell');
      this.emit('state-changed');
      return;
    }

    if (this.phase === 'planning_2') {
      if (this.getAssignedCount() < 4) {
        this.emit('sfx', 'warning_cue');
        this.emit('toast', 'Assign at least 4 corridor segments before convening Public Hearing #2.');
        return;
      }
      this.evaluateOppositionCheckpoint();
      this.phase = 'hearing_2';
      this.emit('sfx', 'hearing_bell');
      this.emit('state-changed');
      return;
    }

    if (this.phase === 'planning_3') {
      if (this.getAssignedCount() < 5) {
        this.emit('sfx', 'warning_cue');
        this.emit('toast', 'Assign at least 5 corridor segments before presenting to City Council.');
        return;
      }
      this.evaluateOppositionCheckpoint();
      this.runCityCouncilVote();
    }
  }

  private evaluateOppositionCheckpoint(): void {
    let anyRed = false;
    for (const cfg of STAKEHOLDERS) {
      const rt = this.stakeholders[cfg.id];
      if (rt.approval < 45) {
        rt.organizedOpposition = true;
        anyRed = true;
      } else if (rt.approval >= 58) {
        rt.organizedOpposition = false;
      }
    }
    this.recomputeApprovals();
    if (anyRed) {
      this.adjustTrust(-10);
      this.emit('sfx', 'warning_cue');
    }
  }

  getActiveHearingActions(): HearingActionOption[] {
    if (this.phase === 'hearing_1') return HEARING_ACTIONS_ROUND_1;
    if (this.phase === 'hearing_2') return HEARING_ACTIONS_ROUND_2;
    return [];
  }

  resolveHearingAction(actionId: string): void {
    const actions = this.getActiveHearingActions();
    const action = actions.find((a) => a.id === actionId);
    if (!action) return;
    if (action.minPetitions && this.petitionsVerified < action.minPetitions) {
      this.emit('sfx', 'warning_cue');
      return;
    }

    if (action.budgetDelta) {
      this.budget = Math.round((this.budget + action.budgetDelta) * 10) / 10;
    }
    for (const [id, delta] of Object.entries(action.approvalDeltas)) {
      const rt = this.stakeholders[id as StakeholderId];
      if (rt && typeof delta === 'number') {
        rt.bonusApproval += delta;
      }
    }

    this.recomputeApprovals();
    // Clear opposition if approval recovered strongly
    for (const cfg of STAKEHOLDERS) {
      const rt = this.stakeholders[cfg.id];
      if (rt.approval >= 58) rt.organizedOpposition = false;
    }
    this.recomputeApprovals();
    this.adjustTrust(action.trustDelta);
    if (this.screen === 'gameover') return;

    this.emit('sfx', action.trustDelta >= 0 ? 'approval_up' : 'warning_cue');

    if (this.phase === 'hearing_1') {
      // Mid-session Corporate Developer Bid arrives right after Hearing #1!
      this.phase = 'developer_bid';
      this.maybeSpawnNextPetition();
      this.emit('sfx', 'hearing_bell');
    } else if (this.phase === 'hearing_2') {
      this.phase = 'planning_3';
      this.maybeSpawnNextPetition();
      this.emit('toast', 'Final revisions open! Balance any amber/red rings before the City Council vote.');
    }

    this.emit('state-changed');
  }

  resolveDeveloperBid(choice: 'compromise' | 'rejected' | 'accepted'): void {
    if (this.phase !== 'developer_bid') return;

    if (choice === 'compromise') {
      if (this.petitionsVerified < 3) {
        this.emit('sfx', 'warning_cue');
        this.emit('toast', 'Collect at least 3 verified resident petitions to enforce the Compromise Clause!');
        return;
      }
      this.developerDecision = 'compromise';
      this.budget = Math.round((this.budget + 3.0) * 10) / 10;
      // Place a locked Compromise Pocket Park & Local Shops on Main Plaza (seg 2), refunding prior vision
      const targetSeg = this.segments[2];
      this.budget = Math.round((this.budget + (VISION_COSTS[targetSeg.vision] || 0)) * 10) / 10;
      targetSeg.vision = 'compromise';
      targetSeg.locked = true;
      this.stakeholders.shops.bonusApproval += 10;
      this.stakeholders.youth.bonusApproval += 8;
      this.stakeholders.homeowners.bonusApproval += 8;
      this.adjustTrust(12);
      this.emit('sfx', 'approval_up');
      this.emit('toast', 'Compromise Clause signed! Smaller footprint + mandatory pocket parks & +$3.0M funding.');
    } else if (choice === 'rejected') {
      this.developerDecision = 'rejected';
      this.stakeholders.homeowners.bonusApproval += 6;
      this.stakeholders.shops.bonusApproval += 6;
      this.adjustTrust(10);
      this.emit('sfx', 'approval_up');
      this.emit('toast', 'Corporate bid rejected! Residents applaud keeping the entire corridor public.');
    } else {
      this.developerDecision = 'accepted';
      this.budget = Math.round((this.budget + 6.0) * 10) / 10;
      const targetSeg = this.segments[2];
      this.budget = Math.round((this.budget + (VISION_COSTS[targetSeg.vision] || 0)) * 10) / 10;
      targetSeg.vision = 'corporate';
      targetSeg.locked = true;
      this.stakeholders.shops.bonusApproval -= 12;
      this.stakeholders.homeowners.bonusApproval -= 14;
      this.stakeholders.youth.bonusApproval -= 10;
      this.stakeholders.homeowners.organizedOpposition = true;
      this.adjustTrust(-28);
      if (this.screen === 'gameover') return;
      this.emit('sfx', 'warning_cue');
      this.emit('toast', 'Quick cash accepted (+$6.0M), but Public Trust plunged and Recall Risk is rising!');
    }

    this.recomputeApprovals();
    this.phase = 'planning_2';
    this.maybeSpawnNextPetition();
    this.emit('state-changed');
  }

  private triggerRecallDefeat(): void {
    this.phase = 'ended';
    this.screen = 'gameover';
    this.outcome = {
      won: false,
      reason: 'recall_petition',
      yesVotes: 0,
      noVotes: 7,
      councilSeats: [],
      finalScore: Math.max(0, this.getConsensus() * 5),
      summary:
        'Public Trust collapsed and neighborhood residents filed a successful Recall Petition, halting the corridor facilitation before the City Council vote.',
    };
    this.emit('sfx', 'gavel_strike');
    this.emit('state-changed');
  }

  runCityCouncilVote(): void {
    this.phase = 'council_vote';
    this.recomputeApprovals();

    const s = this.stakeholders;
    const consensus = this.getConsensus();
    const opposedGroups = STAKEHOLDERS.filter((c) => s[c.id].organizedOpposition);
    const counts = this.getVisionCounts();
    const isHybrid =
      counts.bikeway >= 1 && (counts.housing >= 1 || counts.compromise >= 1) && counts.park >= 1;

    const seats: CouncilSeatVote[] = [
      {
        name: 'Councilor Lin',
        role: 'Transit & Mobility Chair',
        voteYes: s.commuters.approval >= 55 && !s.commuters.organizedOpposition,
        reason:
          s.commuters.approval >= 55 && !s.commuters.organizedOpposition
            ? 'Strong commuter bikeway connectivity.'
            : 'Commuters lack protected corridor access.',
      },
      {
        name: 'Councilor Ortiz',
        role: 'Small Business District Rep',
        voteYes: s.shops.approval >= 55 && !s.shops.organizedOpposition,
        reason:
          s.shops.approval >= 55 && !s.shops.organizedOpposition
            ? 'Main Street merchants endorse the foot traffic.'
            : 'Small shops voiced strong opposition.',
      },
      {
        name: 'Councilor Grant',
        role: 'Floodplain & Watershed Lead',
        voteYes: s.homeowners.approval >= 55 && !s.homeowners.organizedOpposition,
        reason:
          s.homeowners.approval >= 55 && !s.homeowners.organizedOpposition
            ? 'Creek retention safeguards flood-zone homes.'
            : 'Flood-zone homeowners are protesting runoff risk.',
      },
      {
        name: 'Councilor Patel',
        role: 'Youth & Education Liaison',
        voteYes: s.youth.approval >= 55 && !s.youth.organizedOpposition,
        reason:
          s.youth.approval >= 55 && !s.youth.organizedOpposition
            ? 'Safe routes and park space support local youth.'
            : 'Schoolyard and youth needs were overlooked.',
      },
      {
        name: 'Councilor Vance',
        role: 'Housing & Equity Chair',
        voteYes: (counts.housing >= 1 || counts.compromise >= 1) && consensus >= 56,
        reason:
          (counts.housing >= 1 || counts.compromise >= 1) && consensus >= 56
            ? 'Balanced hybrid housing serves working families.'
            : 'Needs affordable housing and broader consensus.',
      },
      {
        name: 'Councilor Cho',
        role: 'Fiscal & Grants Watchdog',
        voteYes: this.budget >= 0 && this.petitionsVerified >= 3 && isHybrid,
        reason:
          this.budget >= 0 && this.petitionsVerified >= 3 && isHybrid
            ? 'Well-funded hybrid plan backed by verified petitions.'
            : 'Needs stronger hybrid balance and verified resident support.',
      },
      {
        name: 'Mayor Alvarez',
        role: 'At-Large Civic Presiding Vote',
        voteYes: this.publicTrust >= 50 && opposedGroups.length === 0 && consensus >= 60,
        reason:
          this.publicTrust >= 50 && opposedGroups.length === 0 && consensus >= 60
            ? 'Transparent public hearings united every neighborhood!'
            : opposedGroups.length > 0
              ? `Organized opposition from ${opposedGroups.map((g) => g.groupName).join(', ')} stalled unity.`
              : 'Public trust or overall consensus fell short.',
      },
    ];

    // If 2+ neighborhoods have organized opposition, they lobby swing seats
    if (opposedGroups.length >= 2) {
      seats[4].voteYes = false;
      seats[4].reason = 'Organized neighborhood opposition blocked council consensus.';
    }

    const yesVotes = seats.filter((x) => x.voteYes).length;
    const noVotes = seats.length - yesVotes;
    const won = yesVotes >= 4 && opposedGroups.length <= 1;

    const finalScore = Math.round(
      consensus * 6 +
        this.publicTrust * 3 +
        this.petitionsVerified * 35 +
        yesVotes * 45 +
        (this.developerDecision === 'compromise' ? 120 : 0) +
        Math.round(this.budget * 10),
    );

    this.screen = 'gameover';
    this.phase = 'ended';
    this.outcome = {
      won,
      reason: won ? 'council_approved' : 'council_rejected',
      yesVotes,
      noVotes,
      councilSeats: seats,
      finalScore,
      summary: won
        ? `City Council approved your funded hybrid corridor proposal (${yesVotes}–${noVotes})! Residents across the neighborhood celebrate a transparent, shared future.`
        : opposedGroups.length > 0
          ? `City Council voted the proposal down (${yesVotes}–${noVotes}). Organized opposition from ${opposedGroups.map((g) => g.groupName).join(' & ')} swayed key seats.`
          : `City Council voted the proposal down (${yesVotes}–${noVotes}). Build higher stakeholder consensus and verify more resident petitions before the final vote.`,
    };

    if (won) {
      this.saveRecord.wins += 1;
      this.saveRecord.bestScore = Math.max(this.saveRecord.bestScore, finalScore);
      void saveState('corridor_consensus_record', this.saveRecord);
      this.emit('sfx', 'victory_fanfare');
    } else {
      this.emit('sfx', 'gavel_strike');
    }

    this.emit('state-changed');
  }

  /** Deterministic simulation tick (used by game loop and window.game.sim) */
  step(dtSeconds: number): void {
    if (this.paused || this.screen !== 'playing') return;
    const dt = Math.max(0, Math.min(dtSeconds, 0.25));
    this.simTime += dt;

    // Periodically spawn a new resident petition marker while planning
    if (
      (this.phase === 'planning_1' ||
        this.phase === 'planning_2' ||
        this.phase === 'planning_3') &&
      this.simTime >= this.nextPetitionSpawnAt
    ) {
      this.nextPetitionSpawnAt = this.simTime + 8.0;
      this.maybeSpawnNextPetition();
    }

    // If public trust is critically low (< 35), recall petition risk slowly climbs
    if (this.publicTrust < 35 && this.phase !== 'ended') {
      const rate = (35 - this.publicTrust) * 0.12;
      this.recallRisk = Math.min(100, this.recallRisk + rate * dt);
      if (this.recallRisk >= 100) {
        this.triggerRecallDefeat();
      }
    }
  }
}

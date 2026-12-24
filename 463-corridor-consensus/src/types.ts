export type StakeholderId = 'commuters' | 'shops' | 'homeowners' | 'youth';

export type VisionType = 'empty' | 'bikeway' | 'housing' | 'park' | 'compromise' | 'corporate';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type GamePhase =
  | 'planning_1'
  | 'hearing_1'
  | 'developer_bid'
  | 'planning_2'
  | 'hearing_2'
  | 'planning_3'
  | 'council_vote'
  | 'ended';

export interface CorridorSegmentConfig {
  id: number;
  name: string;
  zoneNote: string;
  nx: number;
  ny: number;
  /** Which stakeholders feel the strongest local impact from this segment */
  affinities: Record<StakeholderId, Partial<Record<VisionType, number>>>;
}

export interface CorridorSegmentState {
  id: number;
  vision: VisionType;
  locked?: boolean;
}

export interface StakeholderConfig {
  id: StakeholderId;
  groupName: string;
  repName: string;
  role: string;
  portraitKey: string;
  portraitUrl: string;
  nx: number;
  ny: number;
  priorities: string[];
}

export interface StakeholderRuntime {
  id: StakeholderId;
  approval: number; // 0..100
  bonusApproval: number; // from hearing actions & compromise clauses
  organizedOpposition: boolean;
  quote: string;
}

export interface PetitionMarker {
  id: string;
  nx: number;
  ny: number;
  neighborhood: string;
  grantValue: number;
  trustBonus: number;
  collected: boolean;
}

export interface HearingActionOption {
  id: string;
  title: string;
  description: string;
  tag: string;
  minPetitions?: number;
  budgetDelta?: number;
  trustDelta: number;
  approvalDeltas: Partial<Record<StakeholderId, number>>;
}

export interface CouncilSeatVote {
  name: string;
  role: string;
  voteYes: boolean;
  reason: string;
}

export interface EndOutcome {
  won: boolean;
  reason: 'council_approved' | 'council_rejected' | 'recall_petition';
  yesVotes: number;
  noVotes: number;
  councilSeats: CouncilSeatVote[];
  finalScore: number;
  summary: string;
}

export interface SaveRecord {
  bestScore: number;
  wins: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: GamePhase;
    score: number;
    lives: number;
    budget: number;
    petitionsVerified: number;
    publicTrust: number;
    recallRisk: number;
    consensus: number;
    developerDecision: 'pending' | 'compromise' | 'rejected' | 'accepted';
    player: { selectedSegmentId: number | null; selectedStakeholderId: StakeholderId | null };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

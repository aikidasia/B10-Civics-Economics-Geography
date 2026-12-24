export type GameScreen = 'title' | 'playing' | 'gameover';
export type Phase = 'congress' | 'ratification';
export type BlocTag = 'rural' | 'urban' | 'large' | 'small';
export type Region = 'Northeast' | 'Midwest' | 'South' | 'West';
export type StateStatus = 'opposed' | 'uncommitted' | 'leaning' | 'ratified';
export type Outcome = 'none' | 'ratified' | 'archived';

export interface StateSeed {
  code: string;
  name: string;
  col: number;
  row: number;
  houseSeats: number;
  region: Region;
  urbanRural: 'rural' | 'urban';
  sizeBloc: 'large' | 'small';
  baseSupport: number;
}

export interface StateEntity extends StateSeed {
  support: number;
  targetSupport: number;
  directBonus: number;
  status: StateStatus;
  ratifyProgress: number; // 0..1 while crossing ratification threshold in Phase 2
  flipAnim: number;       // 0..1 flip animation progress after ratifying
  glowTimer: number;      // seconds of extra celebratory glow
  pulseTimer: number;     // feedback pulse when lobbied
}

export interface ClauseOption {
  id: string;
  label: string;
  summary: string;
  deltas: Record<BlocTag, number>;
}

export interface ClauseGroup {
  id: string;
  title: string;
  options: [ClauseOption, ClauseOption];
  selectedIndex: 0 | 1;
}

export interface LobbyEventTemplate {
  id: string;
  title: string;
  targetClauseId: string;
  targetOptionIndex: 0 | 1;
  affectedBloc: BlocTag;
  description: string;
  penalty: number;
  durationSec: number;
}

export interface ActiveLobbyEvent extends LobbyEventTemplate {
  remainingSec: number;
}

export interface SealStampBanner {
  kind: 'congress' | 'victory' | 'archive';
  title: string;
  subtitle: string;
  elapsed: number;
  duration: number;
}

export interface SimEvent {
  type:
    | 'state-ratified'
    | 'congress-passed'
    | 'lobby-spawned'
    | 'lobby-resolved'
    | 'victory'
    | 'archived'
    | 'action-feedback';
  stateCode?: string;
  message?: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: Phase;
    score: number;
    lives: number;
    houseVotes: number;
    senateVotes: number;
    ratifiedCount: number;
    monthsRemaining: number;
    capital: number;
    outcome: Outcome;
    player: {
      selectedState: string | null;
      activeLobby: string | null;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectClause(clauseId: string, optionIndex: 0 | 1): void;
  lobbyBloc(bloc: BlocTag): boolean;
  lobbyState(code: string): boolean;
  counterCampaign(): boolean;
  compromise(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

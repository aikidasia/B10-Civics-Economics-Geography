export type BranchId = 'legislative' | 'executive' | 'judicial';

export type CheckId =
  | 'override'
  | 'judicial_review'
  | 'senate_confirm'
  | 'impeach';

export type HazardType = 'power_surge' | 'gridlock' | 'dual_branch';

export type UpgradeId =
  | 'override_relay'
  | 'judicial_amp'
  | 'senate_fasttrack'
  | 'surge_dampener'
  | 'stabilizer_repair';

export type ScreenMode = 'title' | 'playing' | 'upgrade' | 'gameover';

export interface CheckDefinition {
  id: CheckId;
  hotkey: string;
  label: string;
  shortLabel: string;
  branch: BranchId;
  countersText: string;
  color: number;
  hex: string;
}

export interface ActionScenario {
  id: string;
  label: string;
  clue: string;
  sourceBranch: BranchId;
  expectedCheck: CheckId;
  minWave: number;
  speedMult: number;
  civicsNote: string;
}

export interface WaveConfig {
  wave: number;
  title: string;
  packetCount: number;
  spawnIntervalSec: number;
  travelDurationSec: number;
  maxConcurrent: number;
  hazards: HazardType[];
}

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  branchLabel: string;
  description: string;
  baseCost: number;
  costStep: number;
  maxRank: number;
  isConsumable?: boolean;
}

export interface ActivePacket {
  uid: number;
  scenario: ActionScenario;
  sourceBranch: BranchId;
  progress: number; // 0 (at source dome) -> 1 (overload at core)
  durationSec: number;
  elapsedSec: number;
  isSurgeAffected: boolean;
}

export interface RunStats {
  score: number;
  bestScore: number;
  stability: number;
  maxStability: number;
  streak: number;
  maxStreak: number;
  multiplier: number;
  credits: number;
  wave: number;
  totalWaves: number;
  remainingInWave: number;
  correctCount: number;
  wrongCount: number;
  overloadCount: number;
  victory: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  stability: number;
  wave: number;
  streak: number;
  credits: number;
  activePackets: number;
  selectedPacketLabel: string | null;
  activeHazard: HazardType | null;
  player: {
    x: number;
    y: number;
    selectedPacketUid: number | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  fireCheck(checkId: CheckId): boolean;
  buyUpgrade(upgradeId: UpgradeId): boolean;
  nextWave(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

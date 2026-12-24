import EventEmitter from 'eventemitter3';
import type { EmergencyTacticId, GameStateSnapshot } from './types';

export interface GameEvents {
  'state:changed': (state: GameStateSnapshot) => void;
  'toast': (payload: { text: string; tone?: 'info' | 'good' | 'warn' }) => void;
  'fx:amendment': (payload: { yeasDelta: number; clearedTape: boolean }) => void;
  'fx:argument': () => void;
  'fx:compromise': (payload: { bonusYeas: number }) => void;
  'fx:chamber-cleared': (payload: { fromStage: number; toStage: number }) => void;
  'fx:tactic': (payload: { tactic: EmergencyTacticId }) => void;
  'fx:victory': () => void;
  'fx:stall': (payload: { reason: string }) => void;
}

export const gameEvents = new EventEmitter<GameEvents>();

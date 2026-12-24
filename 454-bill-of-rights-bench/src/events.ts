import EventEmitter from 'eventemitter3';
import type { GameStateSnapshot, StampType } from './types';

export interface CourtroomEvents {
  'state:changed': (state: GameStateSnapshot) => void;
  'bench:scale-tilt': (targetBalance: number) => void;
  'bench:gavel-strike': (intensity?: number) => void;
  'bench:stamp': (stamp: StampType) => void;
  'bench:murmur': () => void;
}

export const bus = new EventEmitter<CourtroomEvents>();

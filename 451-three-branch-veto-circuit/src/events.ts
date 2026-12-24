import EventEmitter from 'eventemitter3';
import {
  CheckId,
  HazardType,
  RunStats,
  ScreenMode,
  UpgradeId,
} from './types';

export interface ToastPayload {
  kind: 'alert' | 'gold' | 'hazard';
  text: string;
  durationMs?: number;
}

export interface CircuitEventMap {
  'hud:update': (stats: RunStats) => void;
  'screen:change': (screen: ScreenMode, stats: RunStats) => void;
  'toast:show': (payload: ToastPayload) => void;
  'check:feedback': (payload: { checkId: CheckId; ok: boolean }) => void;
  'upgrades:sync': (payload: {
    credits: number;
    ranks: Record<UpgradeId, number>;
    waveCleared: number;
    nextWaveTitle: string;
  }) => void;
  'hazard:change': (hazard: HazardType | null) => void;
  'ui:start': () => void;
  'ui:fire_check': (checkId: CheckId) => void;
  'ui:buy_upgrade': (upgradeId: UpgradeId) => void;
  'ui:next_wave': () => void;
  'ui:replay': () => void;
  'ui:pause_toggle': (paused: boolean) => void;
}

export const gameEvents = new EventEmitter<CircuitEventMap>();

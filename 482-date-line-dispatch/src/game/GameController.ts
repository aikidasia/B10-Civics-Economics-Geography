import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type {
  ActiveFlight,
  FlightRequest,
  GameStats,
  RebookAlert,
  RebookOption,
  SaveData,
  ScreenState,
  ShiftConfig,
} from '../types';
import {
  createFlightRequest,
  formatDayIndex,
  formatHour,
  getShiftConfig,
} from '../data/worldData';
import type { SoundManager } from '../audio/soundManager';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestShift: 1,
  totalIdlCrossed: 0,
};

export interface ToastEvent {
  text: string;
  tone: 'info' | 'success' | 'danger' | 'vip';
}

export class GameController extends EventEmitter {
  screen: ScreenState = 'title';
  shiftNumber = 1;
  shiftConfig: ShiftConfig = getShiftConfig(1);
  score = 0;
  highScore = 0;
  bestShift = 1;
  totalIdlCrossed = 0;
  reputation = 100;
  streak = 0;
  paused = false;

  // Simulated UTC clock in hours (0..24) driving the day-night terminator & 24 world clocks
  utcHours = 8.5;

  // Shift tracking
  spawnedInShift = 0;
  completedInShift = 0;
  spawnCooldown = 1.5;

  queue: FlightRequest[] = [];
  activeFlights: ActiveFlight[] = [];
  rebookAlerts: RebookAlert[] = [];

  selectedFlightId: string | null = null;
  inputHour = 12;
  inputDayDelta: -1 | 0 | 1 = 0;
  highlightedZoneOffset: number | null = null;

  stats: GameStats = {
    dispatched: 0,
    perfect: 0,
    missed: 0,
    rebooksSaved: 0,
    idlCrossed: 0,
    bestStreak: 0,
  };

  private sound: SoundManager;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor(sound: SoundManager) {
    super();
    this.sound = sound;
  }

  async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveData>('save_slot_1', DEFAULT_SAVE);
    const high = await loadState<number>('high_score', 0);
    if (raw && typeof raw === 'object') {
      this.highScore = Math.max(
        Number.isFinite(raw.highScore) ? raw.highScore : 0,
        Number.isFinite(high) ? high : 0,
      );
      this.bestShift = Number.isFinite(raw.bestShift) && raw.bestShift >= 1 ? raw.bestShift : 1;
      this.totalIdlCrossed = Number.isFinite(raw.totalIdlCrossed) ? raw.totalIdlCrossed : 0;
    }
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        high_score: Math.max(this.highScore, this.score),
        save_slot_1: {
          schemaVersion: 1,
          highScore: Math.max(this.highScore, this.score),
          bestShift: Math.max(this.bestShift, this.shiftNumber),
          totalIdlCrossed: this.totalIdlCrossed,
        },
      }),
      { intervalMs: 12000 },
    );
    this.emit('stateChanged');
  }

  private persistMilestone(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.bestShift = Math.max(this.bestShift, this.shiftNumber);
    void saveState('high_score', this.highScore);
    void saveState('save_slot_1', {
      schemaVersion: 1,
      highScore: this.highScore,
      bestShift: this.bestShift,
      totalIdlCrossed: this.totalIdlCrossed,
    });
  }

  startNewGame(): void {
    this.sound.unlockAndStartBgm();
    this.score = 0;
    this.reputation = 100;
    this.streak = 0;
    this.stats = {
      dispatched: 0,
      perfect: 0,
      missed: 0,
      rebooksSaved: 0,
      idlCrossed: 0,
      bestStreak: 0,
    };
    this.startShift(1);
  }

  startShift(shiftNum: number): void {
    this.sound.unlockAndStartBgm();
    this.screen = 'playing';
    this.paused = false;
    this.shiftNumber = shiftNum;
    this.shiftConfig = getShiftConfig(shiftNum);
    this.spawnedInShift = 0;
    this.completedInShift = 0;
    this.queue = [];
    this.rebookAlerts = [];
    this.selectedFlightId = null;
    this.spawnCooldown = 0.6;

    // Spawn first flight immediately so the player can play right away
    this.spawnNextFlight();
    this.sound.play('select', 0.65);
    this.emitToast(`SHIFT ${shiftNum}: ${this.shiftConfig.name.toUpperCase()} — TOWER ONLINE`, 'info');
    this.emit('stateChanged');
  }

  getSelectedFlight(): FlightRequest | null {
    if (!this.selectedFlightId) return null;
    return this.queue.find((f) => f.id === this.selectedFlightId) ?? null;
  }

  selectFlight(flightId: string): void {
    const found = this.queue.find((f) => f.id === flightId);
    if (!found) return;
    this.selectedFlightId = found.id;
    // Reset arrival input to departure hour / same day as a neutral starting point
    this.inputHour = found.depHour;
    this.inputDayDelta = 0;
    this.sound.play('select', 0.55);
    this.emit('flightSelected', found);
    this.emit('stateChanged');
  }

  cycleSelectedFlight(): void {
    if (this.queue.length <= 1) return;
    const idx = this.queue.findIndex((f) => f.id === this.selectedFlightId);
    const next = this.queue[(idx + 1) % this.queue.length];
    if (next) this.selectFlight(next.id);
  }

  adjustInputHour(delta: number): void {
    if (this.screen !== 'playing' || !this.selectedFlightId) return;
    this.inputHour = ((this.inputHour + delta) % 24 + 24) % 24;
    this.sound.play('tick', 0.5);
    this.emit('stateChanged');
  }

  setInputDayDelta(delta: -1 | 0 | 1): void {
    if (this.screen !== 'playing' || !this.selectedFlightId) return;
    this.inputDayDelta = delta;
    this.sound.play('tick', 0.55);
    this.emit('stateChanged');
  }

  setHighlightedZone(offset: number | null): void {
    this.highlightedZoneOffset = offset;
    this.emit('zoneHighlight', offset);
  }

  submitDispatch(): boolean {
    if (this.screen !== 'playing') return false;
    const flight = this.getSelectedFlight();
    if (!flight) return false;

    const hourCorrect = this.inputHour === flight.expectedArrHour;
    const dayCorrect = this.inputDayDelta === flight.expectedDayDelta;

    if (hourCorrect && dayCorrect) {
      this.handlePerfectDispatch(flight);
      return true;
    }

    // Build clear educational diagnostic message
    let reason = '';
    if (!dayCorrect && !hourCorrect) {
      reason = flight.idlCrossing !== 'none'
        ? `Wrong time & Date Line (${flight.idlCrossing === 'east' ? 'East = -1d' : 'West = +1d'})`
        : 'Wrong arrival hour & calendar date';
    } else if (!dayCorrect) {
      if (flight.idlCrossing === 'east') {
        reason = 'Date Line Error: East across 180° = -1 Day!';
      } else if (flight.idlCrossing === 'west') {
        reason = 'Date Line Error: West across 180° = +1 Day!';
      } else {
        reason = `Calendar date off! Check 24h midnight wrap.`;
      }
    } else {
      let diff = this.inputHour - flight.expectedArrHour;
      if (diff > 12) diff -= 24;
      if (diff < -12) diff += 24;
      reason = `Off by ${diff > 0 ? '+' : ''}${diff}h — check 15°/hr UTC offset!`;
    }

    this.handleMissedConnection(flight, reason);
    return false;
  }

  // Helper for deterministic playtests / debugging
  solveSelected(): boolean {
    const flight = this.getSelectedFlight();
    if (!flight) return false;
    this.inputHour = flight.expectedArrHour;
    this.inputDayDelta = flight.expectedDayDelta;
    return this.submitDispatch();
  }

  private handlePerfectDispatch(flight: FlightRequest): void {
    this.queue = this.queue.filter((f) => f.id !== flight.id);
    this.completedInShift += 1;
    this.stats.dispatched += 1;
    this.stats.perfect += 1;
    this.streak += 1;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak);

    const streakMult = this.streak >= 5 ? 2.0 : this.streak >= 3 ? 1.5 : 1.0;
    const basePts = flight.isVip ? 500 : 250;
    const idlBonus = flight.idlCrossing !== 'none' ? 100 : 0;
    const speedBonus = Math.round((flight.timeLeft / flight.maxTime) * 75);
    const totalPts = Math.round((basePts + idlBonus + speedBonus) * streakMult);

    this.score += totalPts;
    this.reputation = Math.min(100, this.reputation + (flight.isVip ? 6 : 3));

    if (flight.idlCrossing !== 'none') {
      this.stats.idlCrossed += 1;
      this.totalIdlCrossed += 1;
    }

    const active: ActiveFlight = {
      id: flight.id,
      callsign: flight.callsign,
      origin: flight.origin,
      dest: flight.dest,
      isVip: flight.isVip,
      idlCrossing: flight.idlCrossing,
      progress: 0,
      durationSec: 5.5,
      idlFlashed: false,
    };
    this.activeFlights.push(active);

    this.sound.play(flight.idlCrossing !== 'none' ? 'idl' : 'dispatch', 0.78);
    const idlTag = flight.idlCrossing !== 'none' ? ' · 180° IDL SYNCED' : '';
    const vipTag = flight.isVip ? 'VIP ' : '';
    this.emitToast(
      `+${totalPts} ${vipTag}${flight.callsign} CLEARED (${formatHour(flight.expectedArrHour)} ${formatDayIndex(flight.depDayIndex + flight.expectedDayDelta)})${idlTag}`,
      flight.isVip ? 'vip' : 'success',
    );
    this.emit('flightDispatched', active);

    this.selectNextAvailable();
    this.checkShiftComplete();
    this.emit('stateChanged');
  }

  private handleMissedConnection(flight: FlightRequest, reason: string): void {
    this.queue = this.queue.filter((f) => f.id !== flight.id);
    this.completedInShift += 1;
    this.stats.missed += 1;
    this.streak = 0;

    // Immediate small reputation hit + spawn frantic Rebooking Scramble!
    this.reputation = Math.max(0, this.reputation - (flight.isVip ? 14 : 8));
    this.sound.play('error', 0.8);

    const options = this.buildRebookOptions(flight);
    const alert: RebookAlert = {
      id: `rb_${flight.id}`,
      callsign: flight.callsign,
      origin: flight.origin,
      dest: flight.dest,
      reason,
      maxTime: 14,
      timeLeft: 14,
      options,
      isVip: flight.isVip,
    };
    this.rebookAlerts.push(alert);

    this.emitToast(`MISSED GATE (${flight.callsign}): ${reason} — REBOOK NOW!`, 'danger');
    this.emit('connectionMissed', { flight, reason });

    this.selectNextAvailable();
    this.checkGameOverOrShiftComplete();
    this.emit('stateChanged');
  }

  private buildRebookOptions(flight: FlightRequest): RebookOption[] {
    const correctH = flight.expectedArrHour;
    const correctD = flight.expectedDayDelta;
    const dayStr = (d: -1 | 0 | 1) => formatDayIndex(flight.depDayIndex + d);

    const wrongD: -1 | 0 | 1 = correctD === 0 ? (flight.idlCrossing === 'east' ? -1 : 1) : 0;
    const wrongH = (correctH + (flight.isVip ? 2 : 3)) % 24;

    const list: RebookOption[] = [
      {
        hour: correctH,
        dayDelta: correctD,
        label: `${formatHour(correctH)} ${dayStr(correctD)}`,
        isCorrect: true,
      },
      {
        hour: correctH,
        dayDelta: wrongD,
        label: `${formatHour(correctH)} ${dayStr(wrongD)}`,
        isCorrect: false,
      },
      {
        hour: wrongH,
        dayDelta: correctD,
        label: `${formatHour(wrongH)} ${dayStr(correctD)}`,
        isCorrect: false,
      },
    ];

    // Deterministic-ish shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  resolveRebook(alertId: string, optionIndex: number): void {
    const alert = this.rebookAlerts.find((a) => a.id === alertId);
    if (!alert) return;
    const opt = alert.options[optionIndex];
    if (!opt) return;

    this.rebookAlerts = this.rebookAlerts.filter((a) => a.id !== alertId);

    if (opt.isCorrect) {
      this.stats.rebooksSaved += 1;
      this.score += 90;
      this.reputation = Math.min(100, this.reputation + 5);
      this.sound.play('rebook', 0.78);
      this.emitToast(`REBOOKED ${alert.callsign}! Stranded passengers rescued before curfew.`, 'success');

      // Launch delayed recovery jet
      const active: ActiveFlight = {
        id: alert.id,
        callsign: alert.callsign,
        origin: alert.origin,
        dest: alert.dest,
        isVip: alert.isVip,
        idlCrossing: 'none',
        progress: 0,
        durationSec: 4.5,
        idlFlashed: true,
      };
      this.activeFlights.push(active);
      this.emit('flightDispatched', active);
    } else {
      this.reputation = Math.max(0, this.reputation - (alert.isVip ? 18 : 12));
      this.sound.play('error', 0.85);
      this.emitToast(`RIVAL AIRLINE POACHED ${alert.callsign} PASSENGERS! -Reputation`, 'danger');
    }

    this.checkGameOverOrShiftComplete();
    this.emit('stateChanged');
  }

  private selectNextAvailable(): void {
    if (this.queue.length > 0) {
      const next = this.queue[0];
      this.selectedFlightId = next.id;
      this.inputHour = next.depHour;
      this.inputDayDelta = 0;
      this.emit('flightSelected', next);
    } else {
      this.selectedFlightId = null;
    }
  }

  private spawnNextFlight(): void {
    if (this.spawnedInShift >= this.shiftConfig.targetFlights) return;
    if (this.queue.length >= this.shiftConfig.maxConcurrent) return;

    const req = createFlightRequest(this.shiftConfig, this.spawnedInShift);
    this.spawnedInShift += 1;
    this.queue.push(req);

    if (req.isVip) {
      this.sound.play('vip', 0.75);
      this.emitToast(`VIP RUSH: ${req.callsign} (${req.origin.code} → ${req.dest.code}) PRIORITY GATE!`, 'vip');
    }

    if (!this.selectedFlightId) {
      this.selectedFlightId = req.id;
      this.inputHour = req.depHour;
      this.inputDayDelta = 0;
    }

    this.emit('flightSpawned', req);
    this.emit('stateChanged');
  }

  private checkGameOverOrShiftComplete(): void {
    if (this.reputation <= 0) {
      this.reputation = 0;
      this.screen = 'gameover';
      this.persistMilestone();
      this.sound.play('error', 0.9);
      this.emit('stateChanged');
      return;
    }
    this.checkShiftComplete();
  }

  private checkShiftComplete(): void {
    if (
      this.screen === 'playing' &&
      this.completedInShift >= this.shiftConfig.targetFlights &&
      this.queue.length === 0 &&
      this.rebookAlerts.length === 0
    ) {
      this.screen = 'shift_complete';
      this.persistMilestone();
      this.sound.play('shift_clear', 0.85);
      this.emit('stateChanged');
    }
  }

  step(dtSeconds: number): void {
    if (this.paused) return;
    const dt = Math.min(0.25, Math.max(0, dtSeconds));

    // Smoothly advance simulated UTC clock (1 full 24h Earth day every ~180s)
    // so the day-night terminator wave visibly sweeps across the world map!
    this.utcHours = (this.utcHours + dt * 0.14) % 24;

    // Advance active flying aircraft
    for (let i = this.activeFlights.length - 1; i >= 0; i--) {
      const f = this.activeFlights[i];
      f.progress += dt / f.durationSec;
      if (!f.idlFlashed && f.idlCrossing !== 'none' && f.progress >= 0.48) {
        f.idlFlashed = true;
        this.emit('idlPulse', f);
      }
      if (f.progress >= 1) {
        this.emit('flightLanded', f);
        this.activeFlights.splice(i, 1);
      }
    }

    if (this.screen !== 'playing') {
      this.emit('clockTick');
      return;
    }

    // Spawn incoming flights during active shift
    if (
      this.spawnedInShift < this.shiftConfig.targetFlights &&
      this.queue.length < this.shiftConfig.maxConcurrent
    ) {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0 || this.queue.length === 0) {
        this.spawnNextFlight();
        this.spawnCooldown = this.shiftConfig.spawnIntervalSec;
      }
    }

    // Tick departure curfew timers on queued flights
    let changed = false;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      q.timeLeft -= dt;
      if (q.timeLeft <= 0) {
        this.handleMissedConnection(q, 'Departure curfew expired!');
        changed = true;
      }
    }

    // Tick emergency rebooking timers (curfew before rival poaching)
    for (let i = this.rebookAlerts.length - 1; i >= 0; i--) {
      const rb = this.rebookAlerts[i];
      rb.timeLeft -= dt;
      if (rb.timeLeft <= 0) {
        this.rebookAlerts.splice(i, 1);
        this.reputation = Math.max(0, this.reputation - (rb.isVip ? 20 : 14));
        this.sound.play('error', 0.85);
        this.emitToast(`CURFEW MISSED! Rival airlines poached ${rb.callsign} travelers!`, 'danger');
        this.checkGameOverOrShiftComplete();
        changed = true;
      }
    }

    this.emit('clockTick');
    if (changed) {
      this.emit('stateChanged');
    }
  }

  private emitToast(text: string, tone: ToastEvent['tone']): void {
    this.emit('toast', { text, tone } satisfies ToastEvent);
  }

  dispose(): void {
    if (this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave();
      this.unsubscribeAutoSave = null;
    }
    this.removeAllListeners();
  }
}

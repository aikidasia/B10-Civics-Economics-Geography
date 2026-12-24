import EventEmitter from 'eventemitter3';
import { getShiftConfig, NATION_ORDER, NATIONS, TARIFF_STEPS, type ShiftConfig } from './config';
import type {
  CargoType,
  GameScreen,
  GameStateSnapshot,
  Invoice,
  InvoiceDirection,
  InvoiceValuation,
  MarketEvent,
  NationId,
  NationState,
  ShiftSummary,
} from '../types';

export interface RoutedEventPayload {
  invoice: Invoice;
  valuation: InvoiceValuation;
}

export interface CrashEventPayload {
  nationId: NationId;
  deltaPct: number;
  message: string;
}

export interface SimulationEvents {
  update: [GameStateSnapshot];
  routed: [RoutedEventPayload];
  passed: [Invoice];
  crash: [CrashEventPayload];
  tariff: [NationId, number, number];
  concession: [NationId, number];
  shiftEnd: [ShiftSummary];
  screenChange: [GameScreen];
}

export class TradeSimulation extends EventEmitter<SimulationEvents> {
  private screen: GameScreen = 'title';
  private shiftCfg: ShiftConfig = getShiftConfig(1);
  private timeLeft = 120;
  private score = 0;
  private volume = 0;
  private currentAccount = 0;
  private cpi = 100.0;
  private peakCpi = 100.0;
  private concessionsWon = 0;
  private routedCount = 0;
  private activeNation: NationId = 'AUR';

  private nations: Record<NationId, NationState>;
  private invoices: Invoice[] = [];
  private banner: MarketEvent | null = null;
  private summary: ShiftSummary | null = null;

  private nextInvoiceId = 1;
  private nextEventId = 1;
  private invoiceSpawnTimer = 1.0;
  private fxTickTimer = 0;
  private shockTimer = 14.0;
  private simTime = 0;
  private seed = 1337;

  constructor() {
    super();
    this.nations = this.createInitialNations();
  }

  private rand(): number {
    // Deterministic Mulberry32-like LCG for reproducible sim(seconds)
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0xffffffff;
  }

  private createInitialNations(): Record<NationId, NationState> {
    const out = {} as Record<NationId, NationState>;
    for (const id of NATION_ORDER) {
      const cfg = NATIONS[id];
      const history: number[] = [];
      for (let i = 0; i < 20; i++) {
        history.push(cfg.baseRate);
      }
      out[id] = {
        id,
        name: cfg.name,
        rate: cfg.baseRate,
        baseRate: cfg.baseRate,
        prevRate: cfg.baseRate,
        history,
        ourTariff: 0,
        retaliatoryTariff: 0,
        retaliationMeter: 0,
        restrictionTimer: 0,
        restrictionCooldown: 0,
        concessionsWon: 0,
        crashFlashTimer: 0,
      };
    }
    return out;
  }

  public getScreen(): GameScreen {
    return this.screen;
  }

  public startShift(shiftNum = 1): void {
    this.shiftCfg = getShiftConfig(shiftNum);
    this.screen = 'playing';
    this.timeLeft = this.shiftCfg.durationSec;
    this.score = 0;
    this.volume = 0;
    this.currentAccount = 0;
    this.cpi = 100.0;
    this.peakCpi = 100.0;
    this.concessionsWon = 0;
    this.routedCount = 0;
    this.summary = null;
    this.banner = null;
    this.invoices = [];
    this.nations = this.createInitialNations();
    this.simTime = 0;
    this.fxTickTimer = 0;
    this.invoiceSpawnTimer = 0.6;
    this.shockTimer = this.shiftCfg.shockIntervalSec * 0.75;
    this.seed = 2026 + shiftNum * 7919;

    // Seed 2 starter invoices immediately so the desk is lively from frame 1
    this.spawnInvoice('AUR', 'EXPORT', 'ELECTRONICS');
    this.spawnInvoice('VRD', 'IMPORT', 'AGRICULTURAL');

    // Shift 2+ starts with a partner already testing a 15% tariff
    if (shiftNum >= 2) {
      this.nations.SOL.retaliatoryTariff = 15;
      this.nations.SOL.retaliationMeter = 55;
      this.setBanner('SOLARIA OPENED SHIFT WITH 15% EXPORT TARIFF — USE MATCH QUOTA TO FORCE CONCESSION!', 'info', 'SOL', 6.5);
    } else {
      this.setBanner('SHIFT 1 LIVE — CONVERT INVOICES AT FAVORABLE HBD EXCHANGE RATES!', 'info', undefined, 5.5);
    }

    this.emit('screenChange', this.screen);
    this.emit('update', this.getSnapshot());
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.emit('screenChange', this.screen);
      this.emit('update', this.getSnapshot());
    }
  }

  public resume(): void {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.emit('screenChange', this.screen);
      this.emit('update', this.getSnapshot());
    }
  }

  public step(dtSeconds: number): void {
    const dt = Math.max(0, Math.min(dtSeconds, 0.25));
    this.simTime += dt;

    // Gentle background forex motion even on title screen for living port backdrop
    if (this.screen === 'title') {
      this.fxTickTimer += dt;
      if (this.fxTickTimer >= 0.9) {
        this.fxTickTimer = 0;
        this.updateExchangeRates(0.9);
      }
      return;
    }

    if (this.screen !== 'playing') return;

    this.timeLeft = Math.max(0, this.timeLeft - dt);

    // Update banner countdown
    if (this.banner) {
      this.banner.timeLeft -= dt;
      if (this.banner.timeLeft <= 0) {
        this.banner = null;
      }
    }

    // Update nations: timers, CPI drift, retaliation build-up, restriction concession completion
    let totalTariffLoad = 0;
    for (const id of NATION_ORDER) {
      const n = this.nations[id];
      const cfg = NATIONS[id];

      if (n.crashFlashTimer > 0) n.crashFlashTimer = Math.max(0, n.crashFlashTimer - dt);
      if (n.restrictionCooldown > 0) n.restrictionCooldown = Math.max(0, n.restrictionCooldown - dt);

      // Active matching restriction countdown
      if (n.restrictionTimer > 0) {
        n.restrictionTimer = Math.max(0, n.restrictionTimer - dt);
        this.cpi += 0.35 * dt; // Short-term quota friction on consumer prices
        if (n.restrictionTimer === 0) {
          // Force concession!
          if (n.retaliatoryTariff > 0) {
            n.retaliatoryTariff = 0;
            n.retaliationMeter = 0;
            n.concessionsWon += 1;
            this.concessionsWon += 1;
            const bonus = 260;
            this.score += bonus;
            this.setBanner(
              `${cfg.name.toUpperCase()} CONCESSION! RETALIATORY TARIFF DROPPED TO 0% (+${bonus} HBD)`,
              'good',
              id,
              5.5
            );
            this.emit('concession', id, bonus);
          }
        }
      }

      // Protective tariff retaliation build-up
      totalTariffLoad += n.ourTariff;
      if (n.ourTariff > 0) {
        const pressure = (n.ourTariff / 15) * 4.4 * cfg.retaliationRate;
        n.retaliationMeter = Math.min(100, n.retaliationMeter + pressure * dt);
        if (n.retaliationMeter >= 48 && n.retaliatoryTariff < 15) {
          n.retaliatoryTariff = 15;
          this.setBanner(
            `${cfg.name.toUpperCase()} RETALIATES! 15% TARIFF IMPOSED ON OUR EXPORTS`,
            'crash',
            id,
            5.0
          );
          this.emit('tariff', id, n.ourTariff, n.retaliatoryTariff);
        } else if (n.retaliationMeter >= 88 && n.retaliatoryTariff < 30) {
          n.retaliatoryTariff = 30;
          this.setBanner(
            `TRADE WAR ESCALATION! ${cfg.name.toUpperCase()} HIKES EXPORT TARIFF TO 30%`,
            'crash',
            id,
            5.5
          );
          this.emit('tariff', id, n.ourTariff, n.retaliatoryTariff);
        }
      } else {
        // Cool down retaliation slowly when our tariffs are 0%
        n.retaliationMeter = Math.max(0, n.retaliationMeter - 2.4 * dt);
        if (n.retaliationMeter < 20 && n.retaliatoryTariff > 0 && n.restrictionTimer === 0) {
          n.retaliatoryTariff = 0;
        }
      }
    }

    // Domestic CPI dynamics: protective tariffs push consumer prices up; free trade cools CPI toward 100
    const targetCpi = 100 + totalTariffLoad * 0.58;
    const cpiDriftRate = totalTariffLoad > 0 ? 0.16 : 0.12;
    this.cpi += (targetCpi - this.cpi) * cpiDriftRate * dt;
    this.cpi = Math.max(94, Math.min(145, this.cpi));
    if (this.cpi > this.peakCpi) this.peakCpi = this.cpi;

    // Periodic FX rate ticks
    this.fxTickTimer += dt;
    if (this.fxTickTimer >= 0.75) {
      this.fxTickTimer -= 0.75;
      this.updateExchangeRates(0.75);
    }

    // Periodic Currency Shock / Crash events
    this.shockTimer -= dt;
    if (this.shockTimer <= 0) {
      this.shockTimer = this.shiftCfg.shockIntervalSec * (0.85 + this.rand() * 0.35);
      this.triggerCurrencyShock();
    }

    // Invoice timers & spawning
    for (let i = this.invoices.length - 1; i >= 0; i--) {
      const inv = this.invoices[i];
      inv.timeLeft -= dt;
      if (inv.timeLeft <= 0) {
        this.invoices.splice(i, 1);
        this.score -= 35; // Expired cargo demurrage penalty
      }
    }

    this.invoiceSpawnTimer -= dt;
    if (this.invoiceSpawnTimer <= 0 && this.invoices.length < 3) {
      this.spawnInvoice();
      this.invoiceSpawnTimer = this.shiftCfg.invoiceIntervalSec * (0.8 + this.rand() * 0.35);
    }

    // Check early failure or shift completion
    if (this.cpi >= this.shiftCfg.maxCpi) {
      this.finishShift(false, 'Domestic Consumer Prices (CPI) spiked past 135.0 — Inflation Crisis!');
      return;
    }
    if (this.score <= this.shiftCfg.minTreasury) {
      this.finishShift(false, 'Port Treasury fell into severe deficit. Watch FX swings and tariffs!');
      return;
    }
    if (this.timeLeft <= 0) {
      const volumeMet = this.volume >= this.shiftCfg.targetVolume;
      const accountHealthy = this.currentAccount >= this.shiftCfg.minAccountBalance;
      const won = volumeMet && accountHealthy;
      const reason = won
        ? 'Target trade volume cleared with a sustainable current account and controlled CPI.'
        : !volumeMet
          ? `Trade volume (${Math.round(this.volume).toLocaleString()} HBD) fell short of the ${this.shiftCfg.targetVolume.toLocaleString()} HBD shift goal.`
          : `Current-Account deficit (${Math.round(this.currentAccount).toLocaleString()} HBD) exceeded safe port limits.`;
      this.finishShift(won, reason);
      return;
    }

    this.emit('update', this.getSnapshot());
  }

  private updateExchangeRates(stepSec: number): void {
    for (const id of NATION_ORDER) {
      const n = this.nations[id];
      const cfg = NATIONS[id];
      n.prevRate = n.rate;

      // Mean-reverting smooth wave + random walk
      const wave = Math.sin(this.simTime * (0.18 + cfg.volatility) + (id === 'AUR' ? 0 : id === 'VRD' ? 2.1 : 4.2));
      const meanPull = (cfg.baseRate - n.rate) * 0.22;
      const noise = (this.rand() - 0.5) * 2 * cfg.volatility * 0.28;
      const delta = (meanPull + wave * cfg.volatility * 0.12 + noise) * stepSec;

      n.rate = Math.max(cfg.baseRate * 0.68, Math.min(cfg.baseRate * 1.38, n.rate + delta));
      n.history.push(n.rate);
      if (n.history.length > 24) n.history.shift();
    }
  }

  private triggerCurrencyShock(): void {
    const idx = Math.floor(this.rand() * NATION_ORDER.length);
    const id = NATION_ORDER[idx];
    const n = this.nations[id];
    const cfg = NATIONS[id];

    // Alternate between sharp foreign crash (HBD spikes UP -> imports super cheap, exports pricey)
    // and foreign surge (HBD drops DOWN -> exports boom, imports pricey)
    const hbdSurges = this.rand() > 0.45;
    const magnitude = 0.16 + this.rand() * 0.08;
    const oldRate = n.rate;
    n.rate = hbdSurges
      ? Math.min(cfg.baseRate * 1.42, n.rate * (1 + magnitude))
      : Math.max(cfg.baseRate * 0.66, n.rate * (1 - magnitude));
    n.history.push(n.rate);
    if (n.history.length > 24) n.history.shift();
    n.crashFlashTimer = 2.6;

    const deltaPct = Math.round(((n.rate - oldRate) / oldRate) * 100);
    const msg = hbdSurges
      ? `${cfg.name.toUpperCase()} CURRENCY CRASH! HBD SURGES +${Math.abs(deltaPct)}% — ${id} IMPORTS CHEAPER, EXPORTS PRICIER!`
      : `${cfg.name.toUpperCase()} RATE HIKE! HBD DIPS -${Math.abs(deltaPct)}% — ${id} EXPORTS BOOM, IMPORTS PRICIER!`;

    this.setBanner(msg, 'crash', id, 5.5);
    this.emit('crash', { nationId: id, deltaPct, message: msg });
  }

  private spawnInvoice(
    forcedNation?: NationId,
    forcedDir?: InvoiceDirection,
    forcedCargo?: CargoType
  ): void {
    const nationId = forcedNation ?? NATION_ORDER[Math.floor(this.rand() * NATION_ORDER.length)];
    const cfg = NATIONS[nationId];
    const direction: InvoiceDirection =
      forcedDir ?? (this.currentAccount < -700 && this.rand() < 0.68 ? 'EXPORT' : this.rand() < 0.52 ? 'EXPORT' : 'IMPORT');
    const cargo: CargoType =
      forcedCargo ?? (nationId === 'VRD' && this.rand() < 0.65 ? 'AGRICULTURAL' : this.rand() < 0.55 ? 'ELECTRONICS' : 'AGRICULTURAL');

    const baseHbdValue = Math.round((850 + this.rand() * 850) / 50) * 50;
    const foreignAmount = Math.round((baseHbdValue * cfg.baseRate) / 10) * 10;
    const maxTime = Math.max(15, 22 - (this.shiftCfg.shift - 1) * 1.5);

    this.invoices.push({
      id: this.nextInvoiceId++,
      nationId,
      direction,
      cargo,
      foreignAmount,
      baseHbdValue,
      timeLeft: maxTime,
      maxTime,
    });
  }

  public evaluateInvoice(inv: Invoice): InvoiceValuation {
    const n = this.nations[inv.nationId];
    const convertedHbd = inv.foreignAmount / n.rate;
    const fxRatio = n.rate / n.baseRate; // > 1 means HBD appreciated; < 1 means HBD depreciated

    if (inv.direction === 'EXPORT') {
      // Stronger HBD (rate UP) -> converted HBD is LOWER (foreign buyers pay more, reducing HBD payout)
      // Weaker HBD (rate DOWN) -> converted HBD is HIGHER (exports cheaper abroad -> boom!)
      const tariffMult = 1 - n.retaliatoryTariff / 100;
      const grossHbd = convertedHbd * tariffMult;
      const productionCost = inv.baseHbdValue * 0.62;
      const netHbd = Math.round(grossHbd - productionCost);
      const fxDeltaPct = Math.round((1 / fxRatio - 1) * 100);
      return {
        netHbd,
        volumeHbd: Math.round(grossHbd),
        accountDelta: Math.round(grossHbd),
        fxDeltaPct,
        tariffDeltaPct: -n.retaliatoryTariff,
        cpiDelta: 0.3,
      };
    } else {
      // IMPORT: Stronger HBD (rate UP) -> converted HBD cost is LOWER (imports cheaper!)
      // Our protective tariff collects partial customs duty, but hurts domestic CPI
      const domesticSaleValue = inv.baseHbdValue * 1.36;
      const tariffRate = n.ourTariff / 100;
      const tariffDutyCollected = convertedHbd * tariffRate * 0.45;
      const quotaFriction = n.restrictionTimer > 0 ? inv.baseHbdValue * 0.25 : 0;
      const netHbd = Math.round(domesticSaleValue - convertedHbd + tariffDutyCollected - quotaFriction);
      const fxDeltaPct = Math.round((fxRatio - 1) * 100);
      const cpiDelta = n.ourTariff === 0 ? -1.4 : n.ourTariff === 15 ? 1.8 : 4.2;
      return {
        netHbd,
        volumeHbd: Math.round(convertedHbd),
        accountDelta: -Math.round(convertedHbd),
        fxDeltaPct,
        tariffDeltaPct: n.ourTariff,
        cpiDelta,
      };
    }
  }

  public routeInvoice(invoiceId: number): boolean {
    if (this.screen !== 'playing') return false;
    const idx = this.invoices.findIndex((i) => i.id === invoiceId);
    if (idx === -1) return false;

    const inv = this.invoices[idx];
    const val = this.evaluateInvoice(inv);
    this.invoices.splice(idx, 1);

    this.activeNation = inv.nationId;
    this.score += val.netHbd;
    this.volume += val.volumeHbd;
    this.currentAccount += val.accountDelta;
    this.cpi = Math.max(94, Math.min(145, this.cpi + val.cpiDelta));
    if (this.cpi > this.peakCpi) this.peakCpi = this.cpi;
    this.routedCount += 1;

    // Ensure steady queue flow
    if (this.invoices.length < 2) {
      this.invoiceSpawnTimer = Math.min(this.invoiceSpawnTimer, 0.9);
    }

    this.emit('routed', { invoice: inv, valuation: val });
    this.emit('update', this.getSnapshot());
    return true;
  }

  public routeFirstForNation(nationId: NationId): boolean {
    const inv = this.invoices.find((i) => i.nationId === nationId);
    if (!inv) return false;
    return this.routeInvoice(inv.id);
  }

  public passInvoice(invoiceId: number): boolean {
    if (this.screen !== 'playing') return false;
    const idx = this.invoices.findIndex((i) => i.id === invoiceId);
    if (idx === -1) return false;
    const inv = this.invoices[idx];
    this.invoices.splice(idx, 1);
    this.score -= 15; // Small demurrage fee for declining
    this.emit('passed', inv);
    this.emit('update', this.getSnapshot());
    return true;
  }

  public adjustTariff(nationId: NationId, deltaStep: number): void {
    if (this.screen !== 'playing') return;
    const n = this.nations[nationId];
    const curIdx = TARIFF_STEPS.indexOf(n.ourTariff);
    const nextIdx = Math.max(0, Math.min(TARIFF_STEPS.length - 1, curIdx + deltaStep));
    const nextTariff = TARIFF_STEPS[nextIdx];
    if (nextTariff === n.ourTariff) return;

    const increased = nextTariff > n.ourTariff;
    n.ourTariff = nextTariff;
    this.activeNation = nationId;
    if (increased) {
      this.cpi = Math.min(145, this.cpi + 1.8);
      n.retaliationMeter = Math.min(100, n.retaliationMeter + 14);
    }
    this.emit('tariff', nationId, n.ourTariff, n.retaliatoryTariff);
    this.emit('update', this.getSnapshot());
  }

  public launchRestriction(nationId: NationId): boolean {
    if (this.screen !== 'playing') return false;
    const n = this.nations[nationId];
    const cfg = NATIONS[nationId];
    if (n.restrictionTimer > 0 || n.restrictionCooldown > 0) return false;

    this.activeNation = nationId;
    if (n.retaliatoryTariff > 0) {
      // Strategic matching restriction -> forces concession after 7 seconds!
      n.restrictionTimer = 7.0;
      n.restrictionCooldown = 16.0;
      this.setBanner(
        `MATCHING QUOTA ACTIVE ON ${cfg.name.toUpperCase()} — FORCING TARIFF CONCESSION IN 7s!`,
        'info',
        nationId,
        4.5
      );
      this.emit('tariff', nationId, n.ourTariff, n.retaliatoryTariff);
      this.emit('update', this.getSnapshot());
      return true;
    } else {
      // Unprovoked restriction provokes retaliation!
      n.restrictionCooldown = 10.0;
      n.retaliatoryTariff = 15;
      n.retaliationMeter = 60;
      this.cpi = Math.min(145, this.cpi + 2.5);
      this.setBanner(
        `UNPROVOKED QUOTA ON ${cfg.name.toUpperCase()}! PARTNER RETALIATED WITH 15% TARIFF`,
        'crash',
        nationId,
        5.0
      );
      this.emit('tariff', nationId, n.ourTariff, n.retaliatoryTariff);
      this.emit('update', this.getSnapshot());
      return true;
    }
  }

  private setBanner(text: string, kind: 'info' | 'crash' | 'good', nationId?: NationId, duration = 4.5): void {
    this.banner = {
      id: this.nextEventId++,
      text,
      kind,
      nationId,
      timeLeft: duration,
    };
  }

  private finishShift(won: boolean, reason: string): void {
    this.screen = 'gameover';

    let rank: ShiftSummary['rank'] = 'F';
    if (won) {
      if (this.score >= 3800 && this.peakCpi < 118 && this.currentAccount >= 0) rank = 'S';
      else if (this.score >= 2400 && this.peakCpi < 126) rank = 'A';
      else if (this.score >= 1200) rank = 'B';
      else rank = 'C';
    }

    const takeaway = !won
      ? this.cpi >= this.shiftCfg.maxCpi
        ? 'Econ Takeaway: High protective tariffs raise domestic consumer prices (CPI). Lower tariffs and route affordable imports when HBD appreciates to cool inflation.'
        : 'Econ Takeaway: Route Exports when HBD depreciates (weaker HBD = stronger foreign demand) and Imports when HBD appreciates to keep trade volume and balance healthy.'
      : this.concessionsWon > 0
        ? `Econ Takeaway: Great trade diplomacy! You used ${this.concessionsWon} matching restriction(s) to force partner tariff concessions while navigating live currency swings.`
        : 'Econ Takeaway: Solid currency desk coordination! You leveraged HBD appreciation for cheaper imports and HBD depreciation for higher export margins.';

    this.summary = {
      shiftNumber: this.shiftCfg.shift,
      won,
      reason,
      rank,
      score: Math.round(this.score),
      volume: Math.round(this.volume),
      targetVolume: this.shiftCfg.targetVolume,
      currentAccount: Math.round(this.currentAccount),
      cpi: Number(this.cpi.toFixed(1)),
      peakCpi: Number(this.peakCpi.toFixed(1)),
      concessionsWon: this.concessionsWon,
      routedCount: this.routedCount,
      takeaway,
    };

    this.emit('shiftEnd', this.summary);
    this.emit('screenChange', this.screen);
    this.emit('update', this.getSnapshot());
  }

  public getSnapshot(): GameStateSnapshot {
    const nationsCopy = {} as Record<NationId, NationState>;
    for (const id of NATION_ORDER) {
      const n = this.nations[id];
      nationsCopy[id] = { ...n, history: [...n.history] };
    }
    return {
      screen: this.screen,
      shift: this.shiftCfg.shift,
      timeLeft: this.timeLeft,
      score: Math.round(this.score),
      lives: Math.max(0, Math.round((this.shiftCfg.maxCpi - this.cpi) / 10)),
      volume: Math.round(this.volume),
      targetVolume: this.shiftCfg.targetVolume,
      currentAccount: Math.round(this.currentAccount),
      cpi: Number(this.cpi.toFixed(1)),
      peakCpi: Number(this.peakCpi.toFixed(1)),
      concessionsWon: this.concessionsWon,
      routedCount: this.routedCount,
      player: {
        activeNation: this.activeNation,
        treasury: Math.round(this.score),
        cpi: Number(this.cpi.toFixed(1)),
      },
      nations: nationsCopy,
      invoices: this.invoices.map((i) => ({ ...i })),
      banner: this.banner ? { ...this.banner } : null,
      summary: this.summary ? { ...this.summary } : null,
    };
  }
}

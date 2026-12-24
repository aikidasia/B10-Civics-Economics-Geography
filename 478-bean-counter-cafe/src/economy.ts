import EventEmitter from 'eventemitter3';
import {
  BASE_DAILY_FIXED_COST,
  BOOK_WHOLESALE_COST,
  CafeState,
  DAY_DURATION_SECONDS,
  DAYS_PER_MONTH,
  DaySummary,
  EconomyMetrics,
  MONTHLY_PROFIT_GOAL,
  OVERDRAFT_LIMIT,
  PlayerSettings,
  STAFF_LEVELS,
  STARTING_CASH,
  SUPPLIERS,
  SaleEvent,
  StaffLevel,
  SupplierTier,
} from './types';

export interface EconomyEvents {
  stateChanged: () => void;
  sale: (sale: SaleEvent) => void;
  customerTurnedAway: (reason: 'broken' | 'capacity') => void;
  dayEnded: (summary: DaySummary) => void;
  breakdownStarted: () => void;
  breakdownRepaired: (cost: number) => void;
  monthEnded: (won: boolean) => void;
  bankrupt: () => void;
}

export function computeMetrics(settings: PlayerSettings): EconomyMetrics {
  const sup = SUPPLIERS[settings.supplier];
  const stf = STAFF_LEVELS[settings.staff];

  const dailyFixedCost = BASE_DAILY_FIXED_COST + sup.dailyFixedCost + stf.dailyFixedCost;
  const coffeeVarCost = sup.varCostPerCup;

  // Book-and-brew bundle attach rate responds smoothly to bundle add-on price
  let bundleAttachRate = 0;
  if (settings.bundleEnabled) {
    // At $7.50 add-on, ~34% of patrons grab a book-and-brew bundle
    bundleAttachRate = Math.max(0.08, Math.min(0.62, 0.72 - settings.bundlePrice * 0.05));
  }

  const effectiveRevPerOrder = settings.coffeePrice + bundleAttachRate * settings.bundlePrice;
  const effectiveVarPerOrder = coffeeVarCost + bundleAttachRate * BOOK_WHOLESALE_COST;
  const contributionMargin = effectiveRevPerOrder - effectiveVarPerOrder;
  const coffeeUnitMargin = settings.coffeePrice - coffeeVarCost;

  // Underpricing trap occurs when overall contribution margin <= 0 OR core coffee is priced below its variable cost
  const isUnderpricingTrap = contributionMargin <= 0.001 || coffeeUnitMargin < -0.001;

  const breakEvenUnits = contributionMargin > 0.001 ? dailyFixedCost / contributionMargin : null;

  // Price-elastic neighborhood demand curve:
  // Cheap coffee ($1.50) draws huge crowds (~112/day), mid ($4.50) draws ~64/day, pricey ($8.00) draws ~16/day.
  const baseDemand = Math.max(8, Math.round(136 - settings.coffeePrice * 16));
  const bundleBoost = settings.bundleEnabled ? Math.round(6 * bundleAttachRate) : 0;
  const expectedDailyDemand = Math.min(125, baseDemand + bundleBoost);

  const dailyCapacity = stf.dailyCapacity;
  const projectedDailySales = Math.min(expectedDailyDemand, dailyCapacity);
  const projectedDailyProfit = projectedDailySales * contributionMargin - dailyFixedCost;

  return {
    dailyFixedCost,
    coffeeVarCost,
    bundleAttachRate,
    effectiveRevPerOrder,
    effectiveVarPerOrder,
    contributionMargin,
    coffeeUnitMargin,
    isUnderpricingTrap,
    breakEvenUnits,
    expectedDailyDemand,
    dailyCapacity,
    projectedDailySales,
    projectedDailyProfit,
  };
}

export class EconomyEngine extends EventEmitter<EconomyEvents> {
  public state: CafeState;
  private saleAccumulator = 0;
  private turnedAwayAccumulator = 0;

  constructor() {
    super();
    this.state = this.createFreshState();
  }

  public createFreshState(): CafeState {
    return {
      screen: 'title',
      month: 1,
      day: 1,
      dayElapsed: 0,
      speed: 1,
      cash: STARTING_CASH,
      monthProfit: 0,
      todayCups: 0,
      todayBundles: 0,
      todayRevenue: 0,
      todayVarCost: 0,
      todayFixedApplied: false,
      totalCupsMonth: 0,
      totalBundlesMonth: 0,
      breakEvenDaysMonth: 0,
      queueOverflowing: false,
      bankrupt: false,
      settings: {
        coffeePrice: 4.50,
        bundleEnabled: false,
        bundlePrice: 7.50,
        supplier: 'retail',
        staff: 'solo',
      },
      breakdown: {
        active: false,
        nextBreakdownDay: 4, // Guaranteed encounter early in Month 1
        totalRepairsPaid: 0,
        repairCount: 0,
      },
      lastDaySummary: null,
    };
  }

  public getMetrics(): EconomyMetrics {
    return computeMetrics(this.state.settings);
  }

  public startNewGame(): void {
    this.state = this.createFreshState();
    this.state.screen = 'playing';
    this.saleAccumulator = 0;
    this.turnedAwayAccumulator = 0;
    this.emit('stateChanged');
  }

  public continueNextMonth(): void {
    const s = this.state;
    s.screen = 'playing';
    s.month += 1;
    s.day = 1;
    s.dayElapsed = 0;
    s.monthProfit = 0;
    s.todayCups = 0;
    s.todayBundles = 0;
    s.todayRevenue = 0;
    s.todayVarCost = 0;
    s.todayFixedApplied = false;
    s.totalCupsMonth = 0;
    s.totalBundlesMonth = 0;
    s.breakEvenDaysMonth = 0;
    s.bankrupt = false;
    s.breakdown.active = false;
    s.breakdown.nextBreakdownDay = 5;
    this.saleAccumulator = 0;
    this.emit('stateChanged');
  }

  public setSpeed(speed: 0 | 1 | 2 | 4): void {
    this.state.speed = speed;
    this.emit('stateChanged');
  }

  public setCoffeePrice(price: number): void {
    this.state.settings.coffeePrice = Math.max(1.0, Math.min(9.0, Math.round(price * 4) / 4));
    this.emit('stateChanged');
  }

  public setBundleEnabled(enabled: boolean): void {
    this.state.settings.bundleEnabled = enabled;
    this.emit('stateChanged');
  }

  public setBundlePrice(price: number): void {
    this.state.settings.bundlePrice = Math.max(2.5, Math.min(12.0, Math.round(price * 2) / 2));
    this.emit('stateChanged');
  }

  public setSupplier(tier: SupplierTier): void {
    this.state.settings.supplier = tier;
    this.emit('stateChanged');
  }

  public setStaff(staff: StaffLevel): void {
    this.state.settings.staff = staff;
    this.emit('stateChanged');
  }

  public triggerBreakdown(): void {
    if (this.state.breakdown.active) return;
    this.state.breakdown.active = true;
    this.emit('breakdownStarted');
    this.emit('stateChanged');
  }

  public repairMachine(fullOverhaul: boolean): void {
    if (!this.state.breakdown.active) return;
    const cost = fullOverhaul ? 280 : 180;
    this.state.cash -= cost;
    this.state.monthProfit -= cost;
    this.state.breakdown.active = false;
    this.state.breakdown.totalRepairsPaid += cost;
    this.state.breakdown.repairCount += 1;
    // Full overhaul delays next breakdown longer than quick patch
    const daysUntilNext = fullOverhaul ? 10 + Math.floor(Math.random() * 4) : 5 + Math.floor(Math.random() * 3);
    this.state.breakdown.nextBreakdownDay = this.state.day + daysUntilNext;
    this.emit('breakdownRepaired', cost);
    this.checkBankruptcy();
    this.emit('stateChanged');
  }

  public step(dtSeconds: number): void {
    const s = this.state;
    if (s.screen !== 'playing' || s.speed === 0) return;

    const scaledDt = dtSeconds * s.speed;
    const metrics = this.getMetrics();

    // Deduct daily fixed cost smoothly over the day? Better: show today's live net = todayRevenue - todayVarCost - dailyFixedCost
    // and settle cash continuously on each sale + daily fixed cost at day start/end so cash feels responsive.
    const prevElapsed = s.dayElapsed;
    s.dayElapsed += scaledDt;

    // Trigger scheduled equipment breakdown mid-day
    if (!s.breakdown.active && s.day >= s.breakdown.nextBreakdownDay && prevElapsed < DAY_DURATION_SECONDS * 0.35 && s.dayElapsed >= DAY_DURATION_SECONDS * 0.35) {
      this.triggerBreakdown();
    }

    // Queue overflow indicator
    s.queueOverflowing = metrics.expectedDailyDemand > metrics.dailyCapacity + 4 && !s.breakdown.active;

    // Generate customer sales during the day
    const demandPerSec = metrics.expectedDailyDemand / DAY_DURATION_SECONDS;
    const capPerSec = metrics.dailyCapacity / DAY_DURATION_SECONDS;

    if (s.breakdown.active) {
      // Revenue temporarily halts while broken; patrons arrive and leave disappointed
      this.turnedAwayAccumulator += demandPerSec * scaledDt * 0.45;
      while (this.turnedAwayAccumulator >= 1) {
        this.turnedAwayAccumulator -= 1;
        this.emit('customerTurnedAway', 'broken');
      }
    } else {
      const effectiveRate = Math.min(demandPerSec, capPerSec);
      this.saleAccumulator += effectiveRate * scaledDt;

      while (this.saleAccumulator >= 1 && s.todayCups < metrics.dailyCapacity) {
        this.saleAccumulator -= 1;
        const isBundle = s.settings.bundleEnabled && Math.random() < metrics.bundleAttachRate;
        const revenue = s.settings.coffeePrice + (isBundle ? s.settings.bundlePrice : 0);
        const varCost = metrics.coffeeVarCost + (isBundle ? BOOK_WHOLESALE_COST : 0);
        const unitMargin = revenue - varCost;

        s.todayCups += 1;
        if (isBundle) s.todayBundles += 1;
        s.todayRevenue += revenue;
        s.todayVarCost += varCost;
        s.cash += unitMargin;

        this.emit('sale', { isBundle, revenue, varCost, unitMargin });
      }
    }

    // Check end of day
    if (s.dayElapsed >= DAY_DURATION_SECONDS) {
      this.finishDay(metrics);
    }

    this.emit('stateChanged');
  }

  private finishDay(metrics: EconomyMetrics): void {
    const s = this.state;
    const fixedCost = metrics.dailyFixedCost;
    // Deduct daily fixed cost at day close
    s.cash -= fixedCost;

    const totalCost = fixedCost + s.todayVarCost;
    const dayProfit = s.todayRevenue - totalCost;
    const hitBreakEven = dayProfit >= 0 && s.todayCups > 0;

    s.monthProfit += dayProfit;
    s.totalCupsMonth += s.todayCups;
    s.totalBundlesMonth += s.todayBundles;
    if (hitBreakEven) s.breakEvenDaysMonth += 1;

    const summary: DaySummary = {
      day: s.day,
      cupsSold: s.todayCups,
      bundlesSold: s.todayBundles,
      revenue: s.todayRevenue,
      totalCost,
      profit: dayProfit,
      hitBreakEven,
    };
    s.lastDaySummary = summary;
    this.emit('dayEnded', summary);

    // Reset daily counters
    s.dayElapsed = 0;
    s.todayCups = 0;
    s.todayBundles = 0;
    s.todayRevenue = 0;
    s.todayVarCost = 0;
    this.saleAccumulator = 0;

    if (this.checkBankruptcy()) return;

    if (s.day >= DAYS_PER_MONTH) {
      s.screen = 'gameover';
      const won = s.monthProfit >= MONTHLY_PROFIT_GOAL;
      this.emit('monthEnded', won);
    } else {
      s.day += 1;
    }
  }

  private checkBankruptcy(): boolean {
    if (this.state.cash <= OVERDRAFT_LIMIT) {
      this.state.bankrupt = true;
      this.state.screen = 'gameover';
      this.emit('bankrupt');
      return true;
    }
    return false;
  }

  public getTodayLiveProfit(): number {
    const metrics = this.getMetrics();
    return this.state.todayRevenue - this.state.todayVarCost - metrics.dailyFixedCost;
  }
}

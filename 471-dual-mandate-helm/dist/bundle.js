(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-HU58yX/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-HU58yX/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }

  // src/sim/economy.ts
  var SHOCK_DECK = [
    {
      id: "energy_spike",
      title: "Global Energy Supply Spike",
      headline: "Crude oil and natural gas prices jump 28% amid shipping disruptions. Cost-push inflation rises.",
      inflationDelta: 1.35,
      unemploymentDelta: 0.25,
      gdpDelta: -0.55,
      severity: "crimson"
    },
    {
      id: "supply_crunch",
      title: "Semiconductor & Freight Bottleneck",
      headline: "Port congestion and component shortages push goods prices higher while slowing factory output.",
      inflationDelta: 1.1,
      unemploymentDelta: 0.2,
      gdpDelta: -0.45,
      severity: "amber"
    },
    {
      id: "tech_boom",
      title: "Automation & Productivity Surge",
      headline: "Rapid industrial adoption lifts real output while easing unit labor cost pressures.",
      inflationDelta: -0.55,
      unemploymentDelta: -0.3,
      gdpDelta: 0.95,
      severity: "emerald"
    },
    {
      id: "credit_freeze",
      title: "Regional Banking Credit Crunch",
      headline: "Commercial lenders tighten underwriting abruptly, dampening investment and hiring.",
      inflationDelta: -0.5,
      unemploymentDelta: 0.95,
      gdpDelta: -1.1,
      severity: "crimson"
    },
    {
      id: "fiscal_wave",
      title: "Parliamentary Fiscal Stimulus Package",
      headline: "Large infrastructure and household transfers boost aggregate demand and tighten labor markets.",
      inflationDelta: 0.95,
      unemploymentDelta: -0.5,
      gdpDelta: 0.85,
      severity: "amber"
    },
    {
      id: "commodity_glut",
      title: "Global Commodity Deflation",
      headline: "Bumper harvests and weaker overseas demand pull raw material prices sharply downward.",
      inflationDelta: -0.9,
      unemploymentDelta: 0.35,
      gdpDelta: -0.35,
      severity: "amber"
    }
  ];
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var TARGET_INFLATION = 2;
  var NATURAL_UNEMPLOYMENT = 4.5;
  var POTENTIAL_GDP = 2.2;
  var NEUTRAL_REAL_RATE = 1.5;
  var EconomyEngine = class {
    rng = mulberry32(4712026);
    screen = "title";
    quarter = 1;
    maxTermQuarters = 20;
    endlessMode = false;
    autoPlay = false;
    // Player policy levers
    policyRate = 3.75;
    // 0.00 to 10.00 in 0.25 steps
    prevPolicyRate = 3.75;
    bondOps = "NEUTRAL";
    prevBondOps = "NEUTRAL";
    reserveRatio = 10;
    // 2 to 20 in 2% steps
    // Core macro indicators (start slightly warm so player has immediate decisions)
    inflation = 3.5;
    unemployment = 4.1;
    gdpGrowth = 2.7;
    credibility = 78;
    inflationExpectations = 2.8;
    volatility = 0;
    // Scoring & streak
    score = 0;
    bestScore = 0;
    softLandingQuarters = 0;
    softLandingStreak = 0;
    // Multi-quarter policy transmission queue (index 0 = oldest/closest to full pass-through, index 3 = newest)
    lagQueue = [];
    history = [];
    // Events & political pressure
    activeShock = null;
    usedShockIds = /* @__PURE__ */ new Set();
    nextShockQuarter = 3;
    activeHearing = null;
    hearingFeedback = null;
    lastHearingQuarter = -3;
    driftQuarters = 0;
    vote = null;
    survivedVotes = 0;
    voteCooldownUntil = 0;
    endReason = "";
    grade = "B";
    constructor(bestScore = 0) {
      this.bestScore = bestScore;
      this.reset("title");
    }
    setBestScore(best) {
      if (best > this.bestScore) this.bestScore = best;
    }
    reset(initialScreen = "playing") {
      this.rng = mulberry32(4712026 + Math.floor(Math.random() * 997));
      this.screen = initialScreen;
      this.quarter = 1;
      this.endlessMode = false;
      this.autoPlay = false;
      this.policyRate = 3.75;
      this.prevPolicyRate = 3.75;
      this.bondOps = "NEUTRAL";
      this.prevBondOps = "NEUTRAL";
      this.reserveRatio = 10;
      this.inflation = 3.5;
      this.unemployment = 4.1;
      this.gdpGrowth = 2.7;
      this.credibility = 78;
      this.inflationExpectations = 2.8;
      this.volatility = 0;
      this.score = 0;
      this.softLandingQuarters = 0;
      this.softLandingStreak = 0;
      this.lagQueue = [
        { stance: -0.35, quartersLeft: 1, label: "Prior Easing" },
        { stance: -0.2, quartersLeft: 2, label: "Prior Easing" },
        { stance: 0, quartersLeft: 3, label: "Neutral" }
      ];
      this.history = [
        {
          quarter: 0,
          inflation: 3.1,
          unemployment: 4.3,
          gdpGrowth: 2.5,
          policyRate: 3.5,
          credibility: 80,
          bondOps: "NEUTRAL",
          reserveRatio: 10
        },
        {
          quarter: 1,
          inflation: this.inflation,
          unemployment: this.unemployment,
          gdpGrowth: this.gdpGrowth,
          policyRate: this.policyRate,
          credibility: this.credibility,
          bondOps: this.bondOps,
          reserveRatio: this.reserveRatio
        }
      ];
      this.activeShock = null;
      this.usedShockIds.clear();
      this.nextShockQuarter = 3;
      this.activeHearing = null;
      this.hearingFeedback = null;
      this.lastHearingQuarter = -3;
      this.driftQuarters = 0;
      this.vote = null;
      this.survivedVotes = 0;
      this.voteCooldownUntil = 0;
      this.endReason = "";
      this.grade = "B";
    }
    startFromTitle() {
      if (this.screen === "title") {
        this.screen = "playing";
      }
    }
    setPolicyRate(rate) {
      const clamped = Math.max(0, Math.min(10, Math.round(rate * 4) / 4));
      this.policyRate = clamped;
    }
    adjustPolicyRate(delta) {
      this.setPolicyRate(this.policyRate + delta);
    }
    setBondOps(op) {
      this.bondOps = op;
    }
    setReserveRatio(ratio) {
      const clamped = Math.max(2, Math.min(20, Math.round(ratio / 2) * 2));
      this.reserveRatio = clamped;
    }
    adjustReserveRatio(delta) {
      this.setReserveRatio(this.reserveRatio + delta);
    }
    setAutoPlay(enabled) {
      this.autoPlay = enabled;
    }
    toggleAutoPlay() {
      this.autoPlay = !this.autoPlay;
      return this.autoPlay;
    }
    continueEndless() {
      if (this.screen === "victory") {
        this.endlessMode = true;
        this.screen = "playing";
      }
    }
    dismissShock() {
      this.activeShock = null;
    }
    /**
     * Computes current monetary policy stance:
     * Positive = Contractionary (tightening, cools inflation, raises unemployment)
     * Negative = Expansionary (easing, stimulates growth, raises inflation)
     */
    computeCurrentStance(rate = this.policyRate, bondOps = this.bondOps, reserveRatio = this.reserveRatio, expectations = this.inflationExpectations) {
      const realRate = rate - expectations;
      const rateStance = (realRate - NEUTRAL_REAL_RATE) * 0.72;
      const bondStance = bondOps === "QT" ? 0.85 : bondOps === "QE" ? -0.85 : 0;
      const reserveStance = (reserveRatio - 10) * 0.11;
      return Number((rateStance + bondStance + reserveStance).toFixed(2));
    }
    getStanceLabel(stance) {
      if (stance >= 1.35) return "Strongly Contractionary";
      if (stance >= 0.4) return "Contractionary";
      if (stance <= -1.35) return "Strongly Expansionary";
      if (stance <= -0.4) return "Expansionary";
      return "Neutral Calibration";
    }
    /**
     * Advance simulation by one fiscal quarter.
     * Returns event tags for SFX/visual cues.
     */
    advanceQuarter() {
      const result = {
        shockTriggered: false,
        hearingTriggered: false,
        voteTriggered: false,
        victory: false,
        gameover: false,
        softLandingHit: false
      };
      if (this.screen !== "playing") return result;
      this.quarter += 1;
      this.hearingFeedback = null;
      const rateJump = Math.abs(this.policyRate - this.prevPolicyRate);
      const bondFlip = this.prevBondOps === "QE" && this.bondOps === "QT" || this.prevBondOps === "QT" && this.bondOps === "QE";
      if (rateJump >= 1.25 || bondFlip) {
        const penalty = (rateJump >= 1.25 ? (rateJump - 0.75) * 0.7 : 0) + (bondFlip ? 0.7 : 0);
        this.volatility = Math.min(3, this.volatility + penalty);
        this.credibility = Math.max(0, this.credibility - Math.round(penalty * 3.5));
      } else {
        this.volatility = Math.max(0, this.volatility * 0.65 - 0.08);
      }
      const currentStance = this.computeCurrentStance();
      const impulseLabel = currentStance > 0.35 ? "Tightening" : currentStance < -0.35 ? "Easing" : "Neutral";
      for (const item of this.lagQueue) {
        item.quartersLeft -= 1;
      }
      const arrivingNow = this.lagQueue.filter((i) => i.quartersLeft <= 0);
      this.lagQueue = this.lagQueue.filter((i) => i.quartersLeft > 0);
      this.lagQueue.push({
        stance: currentStance,
        quartersLeft: 4,
        label: impulseLabel
      });
      const getStanceAtLag = (quartersLeft) => {
        const found = this.lagQueue.find((i) => i.quartersLeft === quartersLeft);
        return found ? found.stance : 0;
      };
      const tailStance = arrivingNow.length > 0 ? arrivingNow[0].stance : getStanceAtLag(1);
      const lag1 = getStanceAtLag(3);
      const lag2 = getStanceAtLag(2);
      const lag3 = getStanceAtLag(1);
      const lag4 = tailStance;
      const gdpImpulse = 0.25 * currentStance + 0.45 * lag1 + 0.2 * lag2 + 0.1 * lag3;
      const unempImpulse = 0.1 * lag1 + 0.4 * lag2 + 0.35 * lag3 + 0.15 * lag4;
      const inflImpulse = 0.05 * lag1 + 0.25 * lag2 + 0.45 * lag3 + 0.25 * lag4;
      let shockInfl = 0;
      let shockUnemp = 0;
      let shockGdp = 0;
      if (this.quarter >= this.nextShockQuarter && this.quarter < this.maxTermQuarters) {
        const available = SHOCK_DECK.filter((s) => !this.usedShockIds.has(s.id));
        const pool = available.length > 0 ? available : SHOCK_DECK;
        const chosen = pool[Math.floor(this.rng() * pool.length)];
        this.usedShockIds.add(chosen.id);
        this.activeShock = chosen;
        shockInfl = chosen.inflationDelta;
        shockUnemp = chosen.unemploymentDelta;
        shockGdp = chosen.gdpDelta;
        this.nextShockQuarter = this.quarter + 3 + Math.floor(this.rng() * 3);
        result.shockTriggered = true;
      } else if (this.activeShock && this.quarter > this.nextShockQuarter - 2) {
        this.activeShock = null;
      }
      const noise = (this.rng() - 0.5) * 0.22;
      const whipsawWave = this.volatility > 0.4 ? Math.sin(this.quarter * 1.9) * this.volatility * 0.48 : 0;
      const targetGdp = POTENTIAL_GDP - gdpImpulse * 0.95 + shockGdp + whipsawWave;
      this.gdpGrowth = this.gdpGrowth * 0.45 + targetGdp * 0.55 + noise * 0.6;
      this.gdpGrowth = clamp(this.gdpGrowth, -8.5, 9.5);
      const okunDelta = (POTENTIAL_GDP - this.gdpGrowth) * 0.28 + unempImpulse * 0.32 + shockUnemp;
      const naturalPull = (NATURAL_UNEMPLOYMENT - this.unemployment) * 0.12;
      this.unemployment = clamp(this.unemployment + okunDelta + naturalPull + noise * 0.3, 1.8, 16);
      const anchorWeight = clamp(this.credibility / 100, 0.2, 0.92);
      const targetExpectations = TARGET_INFLATION * anchorWeight + this.inflation * (1 - anchorWeight);
      this.inflationExpectations = this.inflationExpectations * 0.6 + targetExpectations * 0.4;
      const laborGap = NATURAL_UNEMPLOYMENT - this.unemployment;
      const phillipsPressure = laborGap * 0.38;
      const directPolicyCooling = -inflImpulse * 0.55;
      const nextInflation = this.inflation * 0.52 + this.inflationExpectations * 0.48 + phillipsPressure + directPolicyCooling + shockInfl + whipsawWave * 0.65 + noise * 0.5;
      this.inflation = clamp(nextInflation, -4.5, 14);
      const inflError = Math.abs(this.inflation - TARGET_INFLATION);
      const unempError = Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT);
      const inSoftLanding = inflError <= 0.65 && unempError <= 0.9;
      if (inSoftLanding) {
        this.softLandingQuarters += 1;
        this.softLandingStreak += 1;
        this.credibility = Math.min(100, this.credibility + 3.5);
        this.driftQuarters = Math.max(0, this.driftQuarters - 1);
        result.softLandingHit = true;
      } else {
        this.softLandingStreak = 0;
        const severeDrift = this.inflation > 4.2 || this.inflation < 0.4 || this.unemployment > 6.6;
        if (severeDrift) {
          this.driftQuarters += 1;
          const credLoss = Math.min(12, inflError * 1.7 + unempError * 1.5);
          this.credibility = Math.max(0, this.credibility - credLoss);
        } else if (inflError <= 1.1 && unempError <= 1.3) {
          this.credibility = Math.min(100, this.credibility + 1);
          this.driftQuarters = Math.max(0, this.driftQuarters - 1);
        } else {
          this.credibility = Math.max(0, this.credibility - 2);
        }
      }
      const quarterScore = Math.max(
        0,
        Math.round(120 - inflError * 26 - unempError * 22 + (inSoftLanding ? 45 : 0))
      );
      this.score += quarterScore;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.prevPolicyRate = this.policyRate;
      this.prevBondOps = this.bondOps;
      this.history.push({
        quarter: this.quarter,
        inflation: round2(this.inflation),
        unemployment: round2(this.unemployment),
        gdpGrowth: round2(this.gdpGrowth),
        policyRate: round2(this.policyRate),
        credibility: Math.round(this.credibility),
        bondOps: this.bondOps,
        reserveRatio: this.reserveRatio
      });
      if (this.history.length > 28) {
        this.history.shift();
      }
      if (this.inflation >= 11.5) {
        this.screen = "gameover";
        this.autoPlay = false;
        this.endReason = `Hyperinflation Spiral (${this.inflation.toFixed(1)}%): Price stability collapsed and the currency lost public trust.`;
        this.grade = "F";
        result.gameover = true;
        return result;
      }
      if (this.inflation <= -3.2) {
        this.screen = "gameover";
        this.autoPlay = false;
        this.endReason = `Deflationary Depression (${this.inflation.toFixed(1)}%): Falling prices froze credit and paralyzed household spending.`;
        this.grade = "F";
        result.gameover = true;
        return result;
      }
      if (this.unemployment >= 13.5) {
        this.screen = "gameover";
        this.autoPlay = false;
        this.endReason = `Severe Economic Depression (${this.unemployment.toFixed(1)}% unemployment): Prolonged overtightening triggered mass job losses.`;
        this.grade = "F";
        result.gameover = true;
        return result;
      }
      const extremePoliticalCrisis = this.credibility <= 26 || this.driftQuarters >= 4 && this.credibility <= 42;
      if (extremePoliticalCrisis && this.quarter >= this.voteCooldownUntil) {
        this.triggerEmergencyVote();
        result.voteTriggered = true;
        return result;
      }
      if (!this.endlessMode && this.quarter >= this.maxTermQuarters) {
        this.screen = "victory";
        this.autoPlay = false;
        this.grade = this.computeGrade();
        this.endReason = this.grade === "S" || this.grade === "A" ? `Masterful Soft Landing! You guided inflation to ${this.inflation.toFixed(1)}% and unemployment to ${this.unemployment.toFixed(1)}% while defending central bank independence.` : `Five-Year Term Complete. The economy endured turbulence, ending at ${this.inflation.toFixed(1)}% inflation and ${this.unemployment.toFixed(1)}% unemployment.`;
        result.victory = true;
        return result;
      }
      const hearingDue = this.quarter - this.lastHearingQuarter >= 4 && (this.credibility <= 58 || this.driftQuarters >= 2 || this.volatility >= 1.35 || this.quarter === 8 || this.quarter === 14);
      if (hearingDue) {
        this.triggerHearing();
        result.hearingTriggered = true;
        return result;
      }
      return result;
    }
    computeGrade() {
      const finalPenalty = Math.abs(this.inflation - TARGET_INFLATION) * 10 + Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) * 10;
      const composite = this.score / 22 + this.credibility * 0.45 + this.softLandingQuarters * 4 - finalPenalty;
      if (composite >= 115) return "S";
      if (composite >= 88) return "A";
      if (composite >= 62) return "B";
      return "C";
    }
    triggerHearing() {
      this.autoPlay = false;
      this.lastHearingQuarter = this.quarter;
      this.screen = "hearing";
      this.activeHearing = this.buildContextualHearing();
    }
    buildContextualHearing() {
      const stance = this.computeCurrentStance();
      if (this.inflation >= 4) {
        return {
          id: "hearing_inflation",
          title: "Parliamentary Banking Committee \u2014 Inflation Inquiry",
          contextTag: `CPI AT ${this.inflation.toFixed(1)}% (TARGET 2.0%)`,
          chairQuote: `Governor, household purchasing power is eroding at ${this.inflation.toFixed(1)}% inflation. Why hasn't the committee crushed this price surge already?`,
          options: [
            {
              id: "hawkish",
              label: "Pledge Resolute Tightening",
              sublabel: "Anchor expectations firmly to 2.0% (Best if stance is contractionary)",
              credibilityDelta: stance >= 0.35 ? 11 : -7,
              expectationShift: -0.45,
              outcomeText: stance >= 0.35 ? "Markets applaud your resolve. Your tight policy backs up your words (+11 Credibility)." : "Legislators accuse you of empty hawkish rhetoric while keeping rates too loose (-7 Credibility)."
            },
            {
              id: "lag_patience",
              label: "Cite Multi-Quarter Policy Lags",
              sublabel: "Explain that queued tightening is already moving through the pipeline",
              credibilityDelta: this.lagQueue.some((l) => l.stance > 0.3) ? 8 : -4,
              expectationShift: -0.15,
              outcomeText: this.lagQueue.some((l) => l.stance > 0.3) ? "Committee economists verify your pipeline tightening and grant breathing room (+8 Credibility)." : "Skeptics point out there is little tightening queued in the pipeline (-4 Credibility)."
            },
            {
              id: "protect_jobs",
              label: "Prioritize Employment Stability",
              sublabel: "Argue against crashing the labor market to chase immediate disinflation",
              credibilityDelta: this.unemployment > 5.2 ? 6 : -6,
              expectationShift: 0.25,
              outcomeText: this.unemployment > 5.2 ? "Labor-district representatives nod in relief (+6 Credibility), though inflation expectations edge up." : "With unemployment still low, bond markets fear you are soft on inflation (-6 Credibility)."
            }
          ]
        };
      }
      if (this.unemployment >= 6) {
        return {
          id: "hearing_jobs",
          title: "Parliamentary Oversight \u2014 Labor Market Hearing",
          contextTag: `UNEMPLOYMENT AT ${this.unemployment.toFixed(1)}%`,
          chairQuote: `Factories are idling and unemployment has climbed to ${this.unemployment.toFixed(1)}%. Are you engineering a recession from your ivory console?`,
          options: [
            {
              id: "dovish_pivot",
              label: "Signal Accommodative Support",
              sublabel: "Commit to easing credit conditions to restore full employment",
              credibilityDelta: stance <= -0.25 ? 10 : -5,
              expectationShift: 0.25,
              outcomeText: stance <= -0.25 ? "Your easing posture aligns with your testimony, calming lawmakers (+10 Credibility)." : "Lawmakers demand action, not speeches, while policy remains tight (-5 Credibility)."
            },
            {
              id: "dual_mandate",
              label: "Defend Dual-Mandate Balance",
              sublabel: "Stress calibrated cuts without reigniting inflation expectations",
              credibilityDelta: 7,
              expectationShift: -0.1,
              outcomeText: "A measured, institutional defense earns bipartisan respect (+7 Credibility)."
            },
            {
              id: "blame_shocks",
              label: "Attribute Downturn to External Shocks",
              sublabel: "Insist monetary tools cannot offset real-sector disruptions overnight",
              credibilityDelta: this.activeShock ? 5 : -8,
              expectationShift: 0,
              outcomeText: this.activeShock ? "The committee accepts that recent external shocks compounded the slowdown (+5 Credibility)." : "Without a clear external shock, the defense sounds evasive (-8 Credibility)."
            }
          ]
        };
      }
      if (this.volatility >= 1.2) {
        return {
          id: "hearing_whipsaw",
          title: "Emergency Monetary Stability Review",
          contextTag: "MARKET VOLATILITY ALERT",
          chairQuote: "Bond desks are reeling from abrupt rate reversals at your helm. Businesses cannot plan capital investment when policy whipsaws every quarter.",
          options: [
            {
              id: "gradualism",
              label: "Commit to Gradual 25bp Adjustments",
              sublabel: "Restore predictability and smooth forward guidance",
              credibilityDelta: 9,
              expectationShift: -0.15,
              outcomeText: "Bond yields stabilize immediately on your pledge of steady calibration (+9 Credibility)."
            },
            {
              id: "agility",
              label: "Defend Nimble Data-Dependent Pivots",
              sublabel: "Argue fast conditions require bold steering",
              credibilityDelta: -4,
              expectationShift: 0.1,
              outcomeText: "Analysts remain wary of further sudden rate swings (-4 Credibility)."
            },
            {
              id: "transparency",
              label: "Publish Full Lag-Pipeline Forecasts",
              sublabel: "Open the committee\u2019s internal quarterly projections to the public",
              credibilityDelta: 7,
              expectationShift: -0.1,
              outcomeText: "Greater transparency rebuilds institutional trust across markets (+7 Credibility)."
            }
          ]
        };
      }
      return {
        id: "hearing_midterm",
        title: "Semi-Annual Monetary Policy Report",
        contextTag: `Q${(this.quarter - 1) % 4 + 1} \xB7 YEAR ${Math.floor((this.quarter - 1) / 4) + 1}`,
        chairQuote: `Inflation stands at ${this.inflation.toFixed(1)}% and unemployment at ${this.unemployment.toFixed(1)}%. How do you justify the committee's current policy stance to Parliament?`,
        options: [
          {
            id: "independence",
            label: "Reaffirm Independent Mandate",
            sublabel: "Keep monetary levers insulated from short-term political cycles",
            credibilityDelta: 8,
            expectationShift: -0.1,
            outcomeText: "Investors reward your firm defense of central bank independence (+8 Credibility)."
          },
          {
            id: "soft_landing",
            label: "Highlight Soft-Landing Trajectory",
            sublabel: "Point to balanced inflation and employment calibration",
            credibilityDelta: Math.abs(this.inflation - TARGET_INFLATION) <= 1 && Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) <= 1.1 ? 11 : -3,
            expectationShift: -0.1,
            outcomeText: Math.abs(this.inflation - TARGET_INFLATION) <= 1 && Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) <= 1.1 ? "The numbers speak for themselves\u2014the chamber applauds your steady helm (+11 Credibility)." : "Lawmakers note the economy is still noticeably off-target (-3 Credibility)."
          },
          {
            id: "cautious_watch",
            label: "Signal Vigilance Against Shocks",
            sublabel: "Keep all three tools\u2014rates, bonds, and reserves\u2014at the ready",
            credibilityDelta: 5,
            expectationShift: 0,
            outcomeText: "A prudent, disciplined briefing keeps markets calm (+5 Credibility)."
          }
        ]
      };
    }
    resolveHearingOption(optionId) {
      if (this.screen !== "hearing" || !this.activeHearing) return "";
      const opt = this.activeHearing.options.find((o) => o.id === optionId);
      if (!opt) return "";
      this.credibility = clamp(this.credibility + opt.credibilityDelta, 0, 100);
      this.inflationExpectations = clamp(
        this.inflationExpectations + opt.expectationShift,
        -1,
        10
      );
      this.hearingFeedback = opt.outcomeText;
      this.activeHearing = null;
      this.screen = "playing";
      if (this.credibility <= 22 && this.quarter >= this.voteCooldownUntil) {
        this.triggerEmergencyVote();
      }
      return opt.outcomeText;
    }
    triggerEmergencyVote() {
      this.autoPlay = false;
      this.screen = "vote";
      const pain = Math.abs(this.inflation - TARGET_INFLATION) * 4.5 + Math.abs(this.unemployment - NATURAL_UNEMPLOYMENT) * 4.2;
      const baseAye = Math.round(clamp(62 - this.credibility * 0.55 + pain * 0.65 + this.survivedVotes * 4, 38, 76));
      this.vote = {
        active: true,
        phase: "testimony",
        ayeVotes: 0,
        nayVotes: 0,
        targetAye: baseAye,
        targetNay: 100 - baseAye,
        totalSeats: 100,
        reason: `Credibility fell to ${Math.round(this.credibility)}% amid prolonged economic drift. Parliament has called an emergency floor vote to strip Central Bank Independence.`,
        testimonyOptions: [
          {
            id: "constitutional_defense",
            label: "Invoke Monetary Independence Charter",
            sublabel: "Warn that politicized interest rates ignite runaway inflation",
            nayBonus: this.inflation >= 3.2 ? 12 : 6,
            outcomeText: "Moderate fiscal conservatives rally behind institutional independence."
          },
          {
            id: "bind_target",
            label: "Pledge Strict Policy Rule Accountability",
            sublabel: "Agree to transparent quarterly target reviews while keeping rate authority",
            nayBonus: 9,
            outcomeText: "Swing-seat legislators appreciate your transparent accountability pledge."
          },
          {
            id: "market_warning",
            label: "Warn of Immediate Bond-Market Selloff",
            sublabel: "Present Treasury yield-spike projections if independence is revoked",
            nayBonus: this.credibility >= 18 ? 11 : 4,
            outcomeText: "Finance committee members hesitate as bond-yield charts circulate the chamber."
          }
        ],
        selectedOutcome: "",
        passed: false
      };
    }
    startVoteRollCall(testimonyId) {
      if (!this.vote || this.vote.phase !== "testimony") return;
      const opt = this.vote.testimonyOptions.find((o) => o.id === testimonyId);
      const bonus = opt ? opt.nayBonus : 5;
      const finalAye = clamp(this.vote.targetAye - bonus, 26, 78);
      this.vote.targetAye = finalAye;
      this.vote.targetNay = 100 - finalAye;
      this.vote.selectedOutcome = opt ? opt.outcomeText : "";
      this.vote.phase = "counting";
      this.vote.ayeVotes = 0;
      this.vote.nayVotes = 0;
    }
    /** Step the animated vote roll-call tally. Returns true when a tick occurred. */
    stepVoteTally(stepCount = 2) {
      if (!this.vote || this.vote.phase !== "counting") {
        return { ticked: false, finished: false, passed: false };
      }
      let ticked = false;
      for (let i = 0; i < stepCount; i++) {
        const remAye = this.vote.targetAye - this.vote.ayeVotes;
        const remNay = this.vote.targetNay - this.vote.nayVotes;
        if (remAye <= 0 && remNay <= 0) break;
        ticked = true;
        const pickAye = this.rng() < remAye / (remAye + remNay);
        if (pickAye && remAye > 0) this.vote.ayeVotes += 1;
        else if (remNay > 0) this.vote.nayVotes += 1;
        else if (remAye > 0) this.vote.ayeVotes += 1;
      }
      if (this.vote.ayeVotes >= this.vote.targetAye && this.vote.nayVotes >= this.vote.targetNay) {
        this.vote.phase = "resolved";
        this.vote.passed = this.vote.ayeVotes >= 51;
        return { ticked, finished: true, passed: this.vote.passed };
      }
      return { ticked, finished: false, passed: false };
    }
    finalizeVote() {
      if (!this.vote || this.vote.phase !== "resolved") return;
      if (this.vote.passed) {
        this.screen = "gameover";
        this.endReason = `Loss of Independence (${this.vote.ayeVotes} AYE \u2013 ${this.vote.nayVotes} NAY): Parliament passed the Emergency Oversight Act, stripping the Central Bank of independent rate-setting authority.`;
        this.grade = "F";
        this.vote = null;
      } else {
        this.survivedVotes += 1;
        this.credibility = Math.max(this.credibility, 38);
        this.voteCooldownUntil = this.quarter + 4;
        this.hearingFeedback = `Independence Retained (${this.vote.nayVotes} NAY \u2013 ${this.vote.ayeVotes} AYE). Stabilize the economy immediately!`;
        this.vote = null;
        this.screen = "playing";
      }
    }
    /** Forward 4-quarter deterministic projection assuming current levers hold */
    computeProjections() {
      const pts = [];
      let infl = this.inflation;
      let unemp = this.unemployment;
      let gdp = this.gdpGrowth;
      let exp = this.inflationExpectations;
      const queue = this.lagQueue.map((q) => ({ ...q }));
      const curStance = this.computeCurrentStance();
      for (let step = 1; step <= 4; step++) {
        for (const item of queue) item.quartersLeft -= 1;
        const arriving = queue.filter((i) => i.quartersLeft <= 0);
        const active = queue.filter((i) => i.quartersLeft > 0);
        active.push({ stance: curStance, quartersLeft: 4, label: "" });
        queue.length = 0;
        queue.push(...active);
        const at = (ql) => queue.find((i) => i.quartersLeft === ql)?.stance ?? curStance;
        const lag1 = at(3);
        const lag2 = at(2);
        const lag3 = at(1);
        const lag4 = arriving[0]?.stance ?? lag3;
        const gdpImp = 0.25 * curStance + 0.45 * lag1 + 0.2 * lag2 + 0.1 * lag3;
        const unempImp = 0.1 * lag1 + 0.4 * lag2 + 0.35 * lag3 + 0.15 * lag4;
        const inflImp = 0.05 * lag1 + 0.25 * lag2 + 0.45 * lag3 + 0.25 * lag4;
        gdp = clamp(gdp * 0.45 + (POTENTIAL_GDP - gdpImp * 0.95) * 0.55, -8, 9);
        unemp = clamp(
          unemp + (POTENTIAL_GDP - gdp) * 0.28 + unempImp * 0.32 + (NATURAL_UNEMPLOYMENT - unemp) * 0.12,
          1.8,
          15
        );
        const anchor = clamp(this.credibility / 100, 0.2, 0.92);
        exp = exp * 0.6 + (TARGET_INFLATION * anchor + infl * (1 - anchor)) * 0.4;
        infl = clamp(
          infl * 0.52 + exp * 0.48 + (NATURAL_UNEMPLOYMENT - unemp) * 0.38 - inflImp * 0.55,
          -4,
          13.5
        );
        pts.push({
          quarter: this.quarter + step,
          inflation: round2(infl),
          unemployment: round2(unemp),
          policyRate: this.policyRate
        });
      }
      return pts;
    }
    getSnapshot() {
      const netStance = this.computeCurrentStance();
      return {
        screen: this.screen,
        quarter: this.quarter,
        maxTermQuarters: this.maxTermQuarters,
        endlessMode: this.endlessMode,
        autoPlay: this.autoPlay,
        policyRate: this.policyRate,
        bondOps: this.bondOps,
        reserveRatio: this.reserveRatio,
        inflation: round2(this.inflation),
        unemployment: round2(this.unemployment),
        gdpGrowth: round2(this.gdpGrowth),
        credibility: Math.round(this.credibility),
        inflationExpectations: round2(this.inflationExpectations),
        volatility: round2(this.volatility),
        score: this.score,
        bestScore: this.bestScore,
        softLandingQuarters: this.softLandingQuarters,
        softLandingStreak: this.softLandingStreak,
        lagQueue: this.lagQueue.map((i) => ({ ...i })),
        history: this.history.map((h) => ({ ...h })),
        projections: this.computeProjections(),
        activeShock: this.activeShock ? { ...this.activeShock } : null,
        activeHearing: this.activeHearing ? { ...this.activeHearing } : null,
        hearingFeedback: this.hearingFeedback,
        vote: this.vote ? { ...this.vote } : null,
        endReason: this.endReason,
        grade: this.grade,
        stanceLabel: this.getStanceLabel(netStance),
        netStance
      };
    }
  };
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio/sound.ts
  var AUDIO_MANIFEST = {
    bgm: "assets/audio/bgm_chamber.mp3",
    lever: "assets/audio/sfx_lever_click.wav",
    tick: "assets/audio/sfx_gauge_tick.wav",
    bond: "assets/audio/sfx_bond_shift.wav",
    quarter: "assets/audio/sfx_quarter.wav",
    shock: "assets/audio/sfx_shock.wav",
    gavel: "assets/audio/sfx_gavel.wav",
    voteTick: "assets/audio/sfx_vote_tick.wav",
    victory: "assets/audio/sfx_victory.wav",
    gameover: "assets/audio/sfx_gameover.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "dual_mandate_helm_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(AUDIO_MANIFEST);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          if (!this.audio.isMuted()) {
            this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.03
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmStarted) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/ConsoleScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ConsoleScene = class extends import_phaser.default.Scene {
    bgSprite;
    emblemSprite;
    gfx;
    spotlightGfx;
    // Dynamic text labels managed in canvas for crisp gauge & chart telemetry
    labelPool = /* @__PURE__ */ new Map();
    snapshot = null;
    onTickCallback = null;
    // Smooth spring-damped visual state
    dispInflation = 3.5;
    dispUnemployment = 4.1;
    dispForecastInfl = 3.5;
    dispForecastUnemp = 4.1;
    dispReserve = 10;
    spotlightAlpha = 0;
    elapsed = 0;
    particles = [];
    bayRect = { x: 24, y: 64, w: 1232, h: 480 };
    constructor() {
      super({ key: "ConsoleScene" });
    }
    bindCallbacks(getSnapshot, onTick) {
      this.snapshot = getSnapshot();
      this.onTickCallback = onTick;
    }
    syncSnapshot(snap) {
      this.snapshot = snap;
    }
    preload() {
      if (!this.textures.exists("console_bg")) {
        this.load.image("console_bg", "assets/backgrounds/console_bg.png");
      }
      if (!this.textures.exists("bank_emblem")) {
        this.load.image("bank_emblem", "assets/sprites/bank_emblem.png");
      }
    }
    create() {
      this.labelPool.clear();
      this.particles = [];
      for (let i = 0; i < 26; i++) {
        this.particles.push({
          t: i / 26,
          speed: 0.22 + i % 5 * 0.035,
          size: 2.5 + i % 3 * 1.1,
          offsetY: (i % 5 - 2) * 2.4
        });
      }
      this.bgSprite = this.add.image(0, 0, "console_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gfx = this.add.graphics().setDepth(10);
      this.emblemSprite = this.add.image(0, 0, "bank_emblem").setOrigin(0.5, 0.5).setDepth(15);
      this.spotlightGfx = this.add.graphics().setDepth(40);
      const mono = (size, color = "#f3efe4", bold = true) => ({
        fontFamily: '"SpaceMono", monospace',
        fontSize: `${size}px`,
        fontStyle: bold ? "bold" : "normal",
        color
      });
      const serif = (size, color = "#e6d6b0", bold = true) => ({
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: `${size}px`,
        fontStyle: bold ? "bold" : "normal",
        color
      });
      const defs = [
        ["infl_title", "INFLATION (CPI)", serif(13, "#d9c391")],
        ["infl_val", "3.5%", mono(24, "#f3efe4")],
        ["infl_sub", "TARGET 2.0%", mono(10, "#78c99d")],
        ["unemp_title", "UNEMPLOYMENT", serif(13, "#d9c391")],
        ["unemp_val", "4.1%", mono(24, "#f3efe4")],
        ["unemp_sub", "NATURAL 4.5%", mono(10, "#78c99d")],
        ["flow_title", "OPEN-MARKET BOND FLOW & POLICY LAG PIPELINE", serif(12, "#d9c391")],
        ["node_cb", "CENTRAL BANK", mono(10, "#e6d6b0")],
        ["node_bank", "BANKS", mono(10, "#e6d6b0")],
        ["node_mkt", "MARKETS", mono(10, "#e6d6b0")],
        ["bank_rr", "RR 10%", mono(10, "#c8a45c")],
        ["flow_mode", "NEUTRAL", mono(10, "#c7d0dc")],
        ["lag_lbl", "LAG QUEUE:", mono(10, "#9aa7b8")],
        ["lag_0", "Q+1", mono(10, "#f3efe4")],
        ["lag_1", "Q+2", mono(10, "#f3efe4")],
        ["lag_2", "Q+3", mono(10, "#f3efe4")],
        ["lag_3", "Q+4", mono(10, "#f3efe4")],
        ["chart_title", "QUARTERLY HISTORY & 4Q PROJECTION", serif(12, "#d9c391")],
        ["chart_leg_i", "\u2014 CPI", mono(10, "#f07167")],
        ["chart_leg_u", "\u2014 UNEMP", mono(10, "#7ec4cf")],
        ["chart_leg_r", "\u2014 RATE", mono(10, "#e0b865")],
        ["chart_y_hi", "10%", mono(9, "#8c99ab", false)],
        ["chart_y_mid", "5%", mono(9, "#8c99ab", false)],
        ["chart_y_tgt", "2%", mono(9, "#6cc796", true)],
        ["chart_y_lo", "0%", mono(9, "#8c99ab", false)]
      ];
      for (const [key, text, style] of defs) {
        const obj = this.add.text(0, 0, text, style).setOrigin(0.5, 0.5).setDepth(20);
        this.labelPool.set(key, obj);
      }
      this.handleResize(this.scale.gameSize);
      this.scale.on("resize", this.handleResize, this);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.scale.off("resize", this.handleResize, this);
      });
    }
    handleResize = (gameSize) => {
      const w = Math.max(320, gameSize.width);
      const h = Math.max(240, gameSize.height);
      if (this.bgSprite) {
        this.bgSprite.setPosition(w / 2, h / 2);
        const scale = Math.max(w / 2048, h / 1024);
        this.bgSprite.setScale(scale);
      }
      const bayEl = document.getElementById("canvas-window");
      if (bayEl) {
        const r = bayEl.getBoundingClientRect();
        if (r.width > 120 && r.height > 80) {
          this.bayRect = {
            x: r.left,
            y: r.top,
            w: r.width,
            h: r.height
          };
          return;
        }
      }
      const topPad = h < 450 ? 44 : 58;
      const botPad = h < 450 ? 116 : 162;
      this.bayRect = {
        x: 16,
        y: topPad,
        w: w - 32,
        h: Math.max(120, h - topPad - botPad)
      };
    };
    stepSimulationVisuals(dtSeconds) {
      this.elapsed += dtSeconds;
      if (this.onTickCallback) {
        this.onTickCallback(dtSeconds);
      }
      const snap = this.snapshot;
      if (!snap) return;
      const lerpRate = Math.min(1, dtSeconds * 6.5);
      const titleBreath = snap.screen === "title" ? Math.sin(this.elapsed * 1.1) * 0.35 : 0;
      const targetInfl = snap.inflation + titleBreath;
      const targetUnemp = snap.unemployment - titleBreath * 0.45;
      const forecastPt = snap.projections[2] ?? snap.projections[0];
      const targetFInfl = forecastPt ? forecastPt.inflation : targetInfl;
      const targetFUnemp = forecastPt ? forecastPt.unemployment : targetUnemp;
      this.dispInflation += (targetInfl - this.dispInflation) * lerpRate;
      this.dispUnemployment += (targetUnemp - this.dispUnemployment) * lerpRate;
      this.dispForecastInfl += (targetFInfl - this.dispForecastInfl) * lerpRate;
      this.dispForecastUnemp += (targetFUnemp - this.dispForecastUnemp) * lerpRate;
      this.dispReserve += (snap.reserveRatio - this.dispReserve) * lerpRate;
      const wantSpot = snap.screen === "hearing" || snap.screen === "vote" ? 1 : 0;
      this.spotlightAlpha += (wantSpot - this.spotlightAlpha) * Math.min(1, dtSeconds * 5);
      const dir = snap.bondOps === "QE" ? 1 : snap.bondOps === "QT" ? -1 : 0.32;
      const speedMult = snap.bondOps === "NEUTRAL" ? 0.5 : 1.35;
      for (const p of this.particles) {
        p.t += dir * p.speed * speedMult * dtSeconds;
        if (p.t > 1) p.t -= 1;
        if (p.t < 0) p.t += 1;
      }
      this.renderConsole(snap);
    }
    update(_time, delta) {
      const dtSeconds = Math.min(0.1, delta / 1e3);
      const bayEl = document.getElementById("canvas-window");
      if (bayEl) {
        const r = bayEl.getBoundingClientRect();
        if (r.width > 120 && r.height > 80) {
          this.bayRect.x = r.left;
          this.bayRect.y = r.top;
          this.bayRect.w = r.width;
          this.bayRect.h = r.height;
        }
      }
      this.stepSimulationVisuals(dtSeconds);
    }
    renderConsole(snap) {
      const g = this.gfx;
      const sg = this.spotlightGfx;
      if (!g || !sg) return;
      g.clear();
      sg.clear();
      const { x, y, w, h } = this.bayRect;
      const compact = h < 235 || w < 760;
      const padX = compact ? 10 : 20;
      const padY = compact ? 6 : 12;
      const innerX = x + padX;
      const innerY = y + padY;
      const innerW = Math.max(260, w - padX * 2);
      const innerH = Math.max(130, h - padY * 2);
      const gaugeColW = Math.min(innerW * 0.27, innerH * 0.96, 310);
      const centerW = Math.max(200, innerW - gaugeColW * 2 - (compact ? 14 : 28));
      const leftCenterX = innerX + gaugeColW * 0.5;
      const rightCenterX = innerX + innerW - gaugeColW * 0.5;
      const gaugeCenterY = innerY + innerH * 0.5;
      const gaugeR = Math.max(46, Math.min(gaugeColW * 0.45, innerH * 0.44, 128));
      this.drawDualMandateGauge(
        g,
        leftCenterX,
        gaugeCenterY,
        gaugeR,
        this.dispInflation,
        this.dispForecastInfl,
        -2,
        10,
        [
          { from: -2, to: 1, color: 5155038 },
          // Deflation risk
          { from: 1, to: 1.5, color: 15316044 },
          // Low amber
          { from: 1.5, to: 2.5, color: 4176252 },
          // 2% Target green
          { from: 2.5, to: 4, color: 15316044 },
          // Warm amber
          { from: 4, to: 10, color: 14242639 }
          // Overheating red
        ],
        2,
        "infl",
        compact
      );
      this.drawDualMandateGauge(
        g,
        rightCenterX,
        gaugeCenterY,
        gaugeR,
        this.dispUnemployment,
        this.dispForecastUnemp,
        2,
        12,
        [
          { from: 2, to: 3.5, color: 15316044 },
          // Overheated tight labor
          { from: 3.5, to: 5.5, color: 4176252 },
          // Natural rate green
          { from: 5.5, to: 7.2, color: 15316044 },
          // Rising slack
          { from: 7.2, to: 12, color: 14242639 }
          // Recession red
        ],
        4.5,
        "unemp",
        compact
      );
      const centerX = innerX + gaugeColW + (compact ? 7 : 14);
      const gapY = compact ? 6 : 12;
      const flowH = Math.max(66, Math.floor((innerH - gapY) * 0.46));
      const chartH = Math.max(70, innerH - flowH - gapY);
      this.drawBondFlowPanel(g, centerX, innerY, centerW, flowH, snap, compact);
      this.drawHistoryChart(g, centerX, innerY + flowH + gapY, centerW, chartH, snap, compact);
      if (this.spotlightAlpha > 0.01) {
        const sw = this.scale.width;
        const sh = this.scale.height;
        sg.fillStyle(395276, 0.72 * this.spotlightAlpha);
        sg.fillRect(0, 0, sw, sh);
        const sway = Math.sin(this.elapsed * 0.8) * 18;
        sg.fillStyle(16179112, 0.075 * this.spotlightAlpha);
        sg.beginPath();
        sg.moveTo(sw * 0.5 - 65, 0);
        sg.lineTo(sw * 0.5 + 65, 0);
        sg.lineTo(sw * 0.5 + 340 + sway, sh);
        sg.lineTo(sw * 0.5 - 340 + sway, sh);
        sg.closePath();
        sg.fillPath();
        sg.fillStyle(16770995, 0.055 * this.spotlightAlpha);
        sg.beginPath();
        sg.moveTo(sw * 0.5 - 30, 0);
        sg.lineTo(sw * 0.5 + 30, 0);
        sg.lineTo(sw * 0.5 + 210 + sway, sh);
        sg.lineTo(sw * 0.5 - 210 + sway, sh);
        sg.closePath();
        sg.fillPath();
      }
    }
    drawDualMandateGauge(g, cx, cy, r, value, forecastValue, minVal, maxVal, zones, targetVal, prefix, compact) {
      const startAngle = import_phaser.default.Math.DegToRad(140);
      const endAngle = import_phaser.default.Math.DegToRad(400);
      const span = endAngle - startAngle;
      const valToAngle = (v) => startAngle + import_phaser.default.Math.Clamp((v - minVal) / (maxVal - minVal), 0, 1) * span;
      g.fillStyle(658706, 0.82);
      g.fillCircle(cx, cy + 3, r + 9);
      g.lineStyle(compact ? 5 : 7, 10189372, 1);
      g.strokeCircle(cx, cy, r + 4);
      g.lineStyle(2, 14992766, 0.85);
      g.strokeCircle(cx, cy, r + 6.5);
      g.fillStyle(1251618, 0.96);
      g.fillCircle(cx, cy, r);
      g.lineStyle(1.5, 2897477, 0.9);
      g.strokeCircle(cx, cy, r - 3);
      const arcR = r * 0.82;
      const arcW = compact ? 6 : 9;
      for (const z of zones) {
        g.lineStyle(arcW, z.color, 0.85);
        g.beginPath();
        g.arc(cx, cy, arcR, valToAngle(z.from), valToAngle(z.to), false);
        g.strokePath();
      }
      const tgtAng = valToAngle(targetVal);
      g.lineStyle(2.5, 7921832, 1);
      g.beginPath();
      g.moveTo(cx + Math.cos(tgtAng) * (arcR - arcW), cy + Math.sin(tgtAng) * (arcR - arcW));
      g.lineTo(cx + Math.cos(tgtAng) * (arcR + arcW * 0.9), cy + Math.sin(tgtAng) * (arcR + arcW * 0.9));
      g.strokePath();
      const tickCount = 12;
      for (let i = 0; i <= tickCount; i++) {
        const ang = startAngle + i / tickCount * span;
        const major = i % 2 === 0;
        const rIn = arcR - (major ? 12 : 7);
        const rOut = arcR - 2;
        g.lineStyle(major ? 1.8 : 1, major ? 14271377 : 7042952, 0.9);
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
        g.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        g.strokePath();
      }
      const fAng = valToAngle(forecastValue);
      g.lineStyle(2, 10146260, 0.48);
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(fAng) * (r * 0.72), cy + Math.sin(fAng) * (r * 0.72));
      g.strokePath();
      g.fillStyle(10146260, 0.7);
      g.fillCircle(cx + Math.cos(fAng) * (r * 0.72), cy + Math.sin(fAng) * (r * 0.72), 3);
      const nAng = valToAngle(value);
      const tipX = cx + Math.cos(nAng) * (r * 0.76);
      const tipY = cy + Math.sin(nAng) * (r * 0.76);
      const tailX = cx - Math.cos(nAng) * (r * 0.22);
      const tailY = cy - Math.sin(nAng) * (r * 0.22);
      g.lineStyle(compact ? 3 : 4, 15986660, 0.96);
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tipX, tipY);
      g.strokePath();
      const midTipX = cx + Math.cos(nAng) * (r * 0.56);
      const midTipY = cy + Math.sin(nAng) * (r * 0.56);
      g.lineStyle(compact ? 2.5 : 3.2, 14703955, 1);
      g.beginPath();
      g.moveTo(midTipX, midTipY);
      g.lineTo(tipX, tipY);
      g.strokePath();
      g.fillStyle(13149276, 1);
      g.fillCircle(cx, cy, compact ? 6 : 8);
      g.fillStyle(1778220, 1);
      g.fillCircle(cx, cy, compact ? 2.5 : 3.5);
      g.lineStyle(2, 16777215, 0.11);
      g.beginPath();
      g.arc(cx, cy, r * 0.9, import_phaser.default.Math.DegToRad(210), import_phaser.default.Math.DegToRad(320), false);
      g.strokePath();
      const plateW = Math.min(r * 1.15, 108);
      const plateH = compact ? 26 : 34;
      const plateY = cy + r * 0.44;
      g.fillStyle(790550, 0.95);
      g.fillRoundedRect(cx - plateW / 2, plateY - plateH / 2, plateW, plateH, 5);
      g.lineStyle(1.2, 9400892, 0.85);
      g.strokeRoundedRect(cx - plateW / 2, plateY - plateH / 2, plateW, plateH, 5);
      const titleLbl = this.labelPool.get(`${prefix}_title`);
      const valLbl = this.labelPool.get(`${prefix}_val`);
      const subLbl = this.labelPool.get(`${prefix}_sub`);
      const inGreen = prefix === "infl" ? Math.abs(value - 2) <= 0.65 : Math.abs(value - 4.5) <= 0.95;
      const inDanger = prefix === "infl" ? value >= 4.2 || value <= 0.4 : value >= 6.8;
      const valColor = inDanger ? "#f07167" : inGreen ? "#5cd697" : "#f3d179";
      if (titleLbl) {
        titleLbl.setFontSize(compact ? 10 : 13).setPosition(cx, cy - r * 0.36).setVisible(true);
      }
      if (valLbl) {
        valLbl.setFontSize(compact ? 16 : 22).setColor(valColor).setText(`${value.toFixed(1)}%`).setPosition(cx, plateY).setVisible(true);
      }
      if (subLbl) {
        subLbl.setFontSize(compact ? 9 : 10).setPosition(cx, cy + r * 0.78).setVisible(!compact);
      }
    }
    drawBondFlowPanel(g, x, y, w, h, snap, compact) {
      g.fillStyle(1119775, 0.9);
      g.fillRoundedRect(x, y, w, h, 8);
      g.lineStyle(1.5, 10189372, 0.8);
      g.strokeRoundedRect(x, y, w, h, 8);
      const titleLbl = this.labelPool.get("flow_title");
      if (titleLbl) {
        titleLbl.setFontSize(compact ? 9 : 11).setPosition(x + w * 0.5, y + (compact ? 10 : 14));
      }
      const conduitY = y + h * (compact ? 0.48 : 0.47);
      const n1X = x + w * 0.16;
      const n2X = x + w * 0.5;
      const n3X = x + w * 0.84;
      const nodeR = compact ? 14 : Math.min(22, h * 0.17);
      const pipeH = compact ? 8 : 11;
      g.fillStyle(592913, 0.95);
      g.fillRect(n1X, conduitY - pipeH / 2, n3X - n1X, pipeH);
      g.lineStyle(1.2, 7297586, 0.9);
      g.strokeRect(n1X, conduitY - pipeH / 2, n3X - n1X, pipeH);
      const pColor = snap.bondOps === "QE" ? 6084247 : snap.bondOps === "QT" ? 15757671 : 13149276;
      for (const p of this.particles) {
        const px = n1X + p.t * (n3X - n1X);
        const py = conduitY + p.offsetY * (compact ? 0.45 : 0.7);
        g.fillStyle(pColor, snap.bondOps === "NEUTRAL" ? 0.45 : 0.9);
        g.fillCircle(px, py, compact ? p.size * 0.75 : p.size);
      }
      g.fillStyle(1581100, 1);
      g.fillCircle(n1X, conduitY, nodeR + 3);
      g.lineStyle(2, 13149276, 1);
      g.strokeCircle(n1X, conduitY, nodeR + 3);
      if (this.emblemSprite) {
        this.emblemSprite.setPosition(n1X, conduitY);
        this.emblemSprite.setDisplaySize(nodeR * 1.9, nodeR * 1.9);
        this.emblemSprite.setVisible(true);
      }
      g.fillStyle(1581100, 1);
      g.fillCircle(n2X, conduitY, nodeR + 3);
      const rrRatio = import_phaser.default.Math.Clamp(this.dispReserve / 20, 0.1, 1);
      g.lineStyle(compact ? 3 : 4.5, 2897477, 1);
      g.strokeCircle(n2X, conduitY, nodeR + 1);
      g.lineStyle(compact ? 3 : 4.5, 14727269, 1);
      g.beginPath();
      g.arc(
        n2X,
        conduitY,
        nodeR + 1,
        -Math.PI / 2,
        -Math.PI / 2 + rrRatio * Math.PI * 2,
        false
      );
      g.strokePath();
      const mktGlow = snap.inflation > 4.2 ? 15757671 : snap.unemployment > 6.5 ? 5155038 : 6084247;
      g.fillStyle(1581100, 1);
      g.fillCircle(n3X, conduitY, nodeR + 3);
      g.lineStyle(2, mktGlow, 0.95);
      g.strokeCircle(n3X, conduitY, nodeR + 3);
      g.fillStyle(mktGlow, 0.85);
      g.fillRect(n3X - 7, conduitY - 2, 3, 8);
      g.fillRect(n3X - 1.5, conduitY - 7, 3, 13);
      g.fillRect(n3X + 4, conduitY - 4, 3, 10);
      const showNodeLabels = h >= 92;
      const lblY = conduitY + nodeR + (compact ? 8 : 13);
      this.labelPool.get("node_cb")?.setFontSize(compact ? 8 : 9).setPosition(n1X, lblY).setVisible(showNodeLabels);
      this.labelPool.get("node_bank")?.setFontSize(compact ? 8 : 9).setPosition(n2X, lblY).setVisible(showNodeLabels);
      this.labelPool.get("node_mkt")?.setFontSize(compact ? 8 : 9).setPosition(n3X, lblY).setVisible(showNodeLabels);
      this.labelPool.get("bank_rr")?.setFontSize(compact ? 8 : 10).setText(`${snap.reserveRatio}%`).setPosition(n2X, conduitY);
      const modeText = snap.bondOps === "QE" ? "QE \u2192 LIQUIDITY INFLOW" : snap.bondOps === "QT" ? "\u2190 QT LIQUIDITY DRAIN" : "OPEN-MARKET NEUTRAL";
      const modeColor = snap.bondOps === "QE" ? "#5cd697" : snap.bondOps === "QT" ? "#f07167" : "#aeb8c6";
      this.labelPool.get("flow_mode")?.setFontSize(compact ? 8 : 9).setColor(modeColor).setText(modeText).setPosition(x + w * 0.5, conduitY - nodeR - (compact ? 6 : 9));
      const pipeRowY = y + h - (compact ? 11 : 17);
      const lblX = x + (compact ? 42 : 52);
      this.labelPool.get("lag_lbl")?.setFontSize(compact ? 8 : 9).setPosition(lblX, pipeRowY);
      const slotsStart = x + (compact ? 82 : 102);
      const slotsW = Math.max(90, w - (compact ? 94 : 118));
      const slotGap = 6;
      const slotW = (slotsW - slotGap * 3) / 4;
      const slotH = compact ? 15 : 19;
      for (let idx = 0; idx < 4; idx++) {
        const ql = idx + 1;
        const imp = snap.lagQueue.find((item) => item.quartersLeft === ql);
        const st = imp ? imp.stance : 0;
        const sx = slotsStart + idx * (slotW + slotGap);
        const fill = st > 0.35 ? 7023660 : st < -0.35 ? 2052666 : 2239030;
        const stroke = st > 0.35 ? 15757671 : st < -0.35 ? 6084247 : 6056056;
        g.fillStyle(fill, 0.92);
        g.fillRoundedRect(sx, pipeRowY - slotH / 2, slotW, slotH, 4);
        g.lineStyle(1.2, stroke, 0.95);
        g.strokeRoundedRect(sx, pipeRowY - slotH / 2, slotW, slotH, 4);
        const tag = st > 0.35 ? "TIGHT" : st < -0.35 ? "EASE" : "NEUT";
        this.labelPool.get(`lag_${idx}`)?.setFontSize(compact ? 8 : 9).setText(compact ? `Q+${ql}` : `Q+${ql} ${tag}`).setPosition(sx + slotW / 2, pipeRowY);
      }
    }
    drawHistoryChart(g, x, y, w, h, snap, compact) {
      g.fillStyle(1119775, 0.92);
      g.fillRoundedRect(x, y, w, h, 8);
      g.lineStyle(1.5, 10189372, 0.8);
      g.strokeRoundedRect(x, y, w, h, 8);
      const headerY = y + (compact ? 11 : 14);
      this.labelPool.get("chart_title")?.setFontSize(compact ? 9 : 11).setOrigin(0, 0.5).setPosition(x + 12, headerY);
      this.labelPool.get("chart_leg_r")?.setFontSize(compact ? 8 : 9).setOrigin(1, 0.5).setPosition(x + w - 10, headerY);
      this.labelPool.get("chart_leg_u")?.setFontSize(compact ? 8 : 9).setOrigin(1, 0.5).setPosition(x + w - (compact ? 56 : 68), headerY);
      this.labelPool.get("chart_leg_i")?.setFontSize(compact ? 8 : 9).setOrigin(1, 0.5).setPosition(x + w - (compact ? 108 : 132), headerY);
      const plotX = x + 32;
      const plotY = y + (compact ? 22 : 28);
      const plotW = Math.max(80, w - 44);
      const plotH = Math.max(36, h - (compact ? 30 : 38));
      g.fillStyle(724757, 0.9);
      g.fillRect(plotX, plotY, plotW, plotH);
      const minY = 0;
      const maxY = 10;
      const valToY = (v) => plotY + plotH - import_phaser.default.Math.Clamp((v - minY) / (maxY - minY), 0, 1) * plotH;
      const bandTop = valToY(2.5);
      const bandBot = valToY(1.5);
      g.fillStyle(4176252, 0.14);
      g.fillRect(plotX, bandTop, plotW, bandBot - bandTop);
      g.lineStyle(1, 4176252, 0.45);
      g.beginPath();
      g.moveTo(plotX, valToY(2));
      g.lineTo(plotX + plotW, valToY(2));
      g.strokePath();
      g.lineStyle(1, 2502978, 0.7);
      for (const gv of [0, 5, 10]) {
        const gy = valToY(gv);
        g.beginPath();
        g.moveTo(plotX, gy);
        g.lineTo(plotX + plotW, gy);
        g.strokePath();
      }
      this.labelPool.get("chart_y_hi")?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(10));
      this.labelPool.get("chart_y_mid")?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(5));
      this.labelPool.get("chart_y_tgt")?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(2));
      this.labelPool.get("chart_y_lo")?.setOrigin(1, 0.5).setPosition(plotX - 5, valToY(0));
      const hist = snap.history.slice(-14);
      const proj = snap.projections;
      const totalCols = Math.max(8, hist.length + proj.length - 1);
      const colX = (i) => plotX + i / totalCols * plotW;
      const nowIdx = hist.length - 1;
      const nowX = colX(nowIdx);
      g.lineStyle(1, 13149276, 0.4);
      g.beginPath();
      g.moveTo(nowX, plotY);
      g.lineTo(nowX, plotY + plotH);
      g.strokePath();
      const drawSeries = (histVals, projVals, color, width) => {
        if (histVals.length >= 2) {
          g.lineStyle(width, color, 0.95);
          g.beginPath();
          for (let i = 0; i < histVals.length; i++) {
            const px = colX(i);
            const py = valToY(histVals[i]);
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.strokePath();
        }
        if (histVals.length >= 1 && projVals.length > 0) {
          g.lineStyle(width * 0.85, color, 0.52);
          let prevX = colX(histVals.length - 1);
          let prevY = valToY(histVals[histVals.length - 1]);
          for (let j = 0; j < projVals.length; j++) {
            const nx = colX(histVals.length + j);
            const ny = valToY(projVals[j]);
            const mx = (prevX + nx) * 0.5;
            const my = (prevY + ny) * 0.5;
            g.beginPath();
            g.moveTo(prevX, prevY);
            g.lineTo(prevX + (mx - prevX) * 0.72, prevY + (my - prevY) * 0.72);
            g.moveTo(mx, my);
            g.lineTo(mx + (nx - mx) * 0.72, my + (ny - my) * 0.72);
            g.strokePath();
            prevX = nx;
            prevY = ny;
          }
        }
      };
      drawSeries(
        hist.map((h2) => h2.policyRate),
        proj.map((p) => p.policyRate),
        14727269,
        1.8
      );
      drawSeries(
        hist.map((h2) => h2.unemployment),
        proj.map((p) => p.unemployment),
        8307919,
        2.2
      );
      drawSeries(
        hist.map((h2) => h2.inflation),
        proj.map((p) => p.inflation),
        15757671,
        2.4
      );
      if (hist.length > 0) {
        const last = hist[hist.length - 1];
        g.fillStyle(14727269, 1);
        g.fillCircle(nowX, valToY(last.policyRate), 3);
        g.fillStyle(8307919, 1);
        g.fillCircle(nowX, valToY(last.unemployment), 3.2);
        g.fillStyle(15757671, 1);
        g.fillCircle(nowX, valToY(last.inflation), 3.4);
      }
    }
  };

  // src/ui/hud.ts
  var HudController = class {
    engine;
    sound;
    callbacks;
    autoPlayAccum = 0;
    voteAccum = 0;
    paused = false;
    // Cached DOM references
    elTitleOverlay;
    elTopQuarter;
    elTopGdp;
    elTopCredVal;
    elTopCredBar;
    elTopScore;
    elMuteBtn;
    elHelpBtn;
    elShockBanner;
    elShockTitle;
    elShockBody;
    elShockTag;
    elFeedbackToast;
    // Lever controls
    elRateVal;
    elRateReal;
    elRateSlider;
    elRateDown;
    elRateUp;
    elBondQe;
    elBondNeut;
    elBondQt;
    elReserveVal;
    elReserveMult;
    elReserveDown;
    elReserveUp;
    elStanceBadge;
    elNextQuarterBtn;
    elAutoBtn;
    // Modals
    elHearingOverlay;
    elHearingTag;
    elHearingTitle;
    elHearingQuote;
    elHearingOptions;
    elVoteOverlay;
    elVoteReason;
    elVoteAyeCount;
    elVoteNayCount;
    elVoteAyeBar;
    elVoteNayBar;
    elVoteTestimonyBox;
    elVoteOutcomeBox;
    elVoteContinueBtn;
    elEndOverlay;
    elEndBadge;
    elEndTitle;
    elEndReason;
    elEndStats;
    elEndEndlessBtn;
    elEndRestartBtn;
    elHelpOverlay;
    elHelpCloseBtn;
    lastHearingId = null;
    lastVotePhase = null;
    constructor(engine, sound, callbacks) {
      this.engine = engine;
      this.sound = sound;
      this.callbacks = callbacks;
      this.bindDom();
      this.bindEvents();
      this.render(this.engine.getSnapshot());
    }
    q(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing HUD element #${id}`);
      return el;
    }
    bindDom() {
      this.elTitleOverlay = this.q("title-overlay");
      this.elTopQuarter = this.q("hud-quarter");
      this.elTopGdp = this.q("hud-gdp");
      this.elTopCredVal = this.q("hud-cred-val");
      this.elTopCredBar = this.q("hud-cred-bar");
      this.elTopScore = this.q("hud-score");
      this.elMuteBtn = this.q("btn-mute");
      this.elHelpBtn = this.q("btn-help");
      this.elShockBanner = this.q("shock-banner");
      this.elShockTitle = this.q("shock-title");
      this.elShockBody = this.q("shock-body");
      this.elShockTag = this.q("shock-tag");
      this.elFeedbackToast = this.q("feedback-toast");
      this.elRateVal = this.q("rate-val");
      this.elRateReal = this.q("rate-real");
      this.elRateSlider = this.q("rate-slider");
      this.elRateDown = this.q("rate-down");
      this.elRateUp = this.q("rate-up");
      this.elBondQe = this.q("bond-qe");
      this.elBondNeut = this.q("bond-neutral");
      this.elBondQt = this.q("bond-qt");
      this.elReserveVal = this.q("reserve-val");
      this.elReserveMult = this.q("reserve-mult");
      this.elReserveDown = this.q("reserve-down");
      this.elReserveUp = this.q("reserve-up");
      this.elStanceBadge = this.q("stance-badge");
      this.elNextQuarterBtn = this.q("btn-next-quarter");
      this.elAutoBtn = this.q("btn-auto-play");
      this.elHearingOverlay = this.q("hearing-overlay");
      this.elHearingTag = this.q("hearing-tag");
      this.elHearingTitle = this.q("hearing-title");
      this.elHearingQuote = this.q("hearing-quote");
      this.elHearingOptions = this.q("hearing-options");
      this.elVoteOverlay = this.q("vote-overlay");
      this.elVoteReason = this.q("vote-reason");
      this.elVoteAyeCount = this.q("vote-aye-count");
      this.elVoteNayCount = this.q("vote-nay-count");
      this.elVoteAyeBar = this.q("vote-aye-bar");
      this.elVoteNayBar = this.q("vote-nay-bar");
      this.elVoteTestimonyBox = this.q("vote-testimony-box");
      this.elVoteOutcomeBox = this.q("vote-outcome-box");
      this.elVoteContinueBtn = this.q("btn-vote-continue");
      this.elEndOverlay = this.q("end-overlay");
      this.elEndBadge = this.q("end-badge");
      this.elEndTitle = this.q("end-title");
      this.elEndReason = this.q("end-reason");
      this.elEndStats = this.q("end-stats");
      this.elEndEndlessBtn = this.q("btn-end-endless");
      this.elEndRestartBtn = this.q("btn-end-restart");
      this.elHelpOverlay = this.q("help-overlay");
      this.elHelpCloseBtn = this.q("btn-help-close");
    }
    bindEvents() {
      const startBtn = this.q("btn-start-game");
      startBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("quarter");
        this.engine.startFromTitle();
        this.emitAndRender();
      });
      this.elRateSlider.addEventListener("input", () => {
        this.sound.unlockAndStartBgm();
        this.engine.setPolicyRate(parseFloat(this.elRateSlider.value));
        this.sound.play("tick", { volume: 0.45 });
        this.emitAndRender();
      });
      this.elRateDown.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.engine.adjustPolicyRate(-0.25);
        this.sound.play("lever");
        this.emitAndRender();
      });
      this.elRateUp.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.engine.adjustPolicyRate(0.25);
        this.sound.play("lever");
        this.emitAndRender();
      });
      const bindBond = (btn, op) => {
        btn.addEventListener("click", () => {
          this.sound.unlockAndStartBgm();
          this.engine.setBondOps(op);
          this.sound.play("bond");
          this.emitAndRender();
        });
      };
      bindBond(this.elBondQe, "QE");
      bindBond(this.elBondNeut, "NEUTRAL");
      bindBond(this.elBondQt, "QT");
      this.elReserveDown.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.engine.adjustReserveRatio(-2);
        this.sound.play("lever");
        this.emitAndRender();
      });
      this.elReserveUp.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.engine.adjustReserveRatio(2);
        this.sound.play("lever");
        this.emitAndRender();
      });
      this.elNextQuarterBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.handleAdvanceQuarter();
      });
      this.elAutoBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.engine.toggleAutoPlay();
        this.autoPlayAccum = 0;
        this.sound.play("tick");
        this.emitAndRender();
      });
      this.elMuteBtn.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.elMuteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
        this.elMuteBtn.classList.toggle("muted", muted);
      });
      this.elHelpBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("tick");
        this.elHelpOverlay.classList.remove("hidden");
      });
      this.elHelpCloseBtn.addEventListener("click", () => {
        this.sound.play("tick");
        this.elHelpOverlay.classList.add("hidden");
      });
      this.q("btn-dismiss-shock").addEventListener("click", () => {
        this.engine.dismissShock();
        this.emitAndRender();
      });
      this.elVoteContinueBtn.addEventListener("click", () => {
        this.sound.play("gavel");
        this.engine.finalizeVote();
        const snap = this.engine.getSnapshot();
        if (snap.screen === "gameover") {
          this.sound.play("gameover");
        }
        this.emitAndRender();
      });
      this.elEndEndlessBtn.addEventListener("click", () => {
        this.sound.play("quarter");
        this.engine.continueEndless();
        this.emitAndRender();
      });
      this.elEndRestartBtn.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("quarter");
        this.restartGame();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const snap = this.engine.getSnapshot();
        if (snap.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.sound.unlockAndStartBgm();
          this.sound.play("quarter");
          this.engine.startFromTitle();
          this.emitAndRender();
          return;
        }
        if (e.code === "Escape") {
          this.elHelpOverlay.classList.add("hidden");
          return;
        }
        if (snap.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          this.sound.unlockAndStartBgm();
          this.handleAdvanceQuarter();
        } else if (e.code === "KeyP") {
          this.engine.toggleAutoPlay();
          this.sound.play("tick");
          this.emitAndRender();
        } else if (e.code === "ArrowUp") {
          e.preventDefault();
          this.engine.adjustPolicyRate(0.25);
          this.sound.play("lever");
          this.emitAndRender();
        } else if (e.code === "ArrowDown") {
          e.preventDefault();
          this.engine.adjustPolicyRate(-0.25);
          this.sound.play("lever");
          this.emitAndRender();
        } else if (e.code === "KeyQ") {
          this.engine.setBondOps("QE");
          this.sound.play("bond");
          this.emitAndRender();
        } else if (e.code === "KeyW") {
          this.engine.setBondOps("NEUTRAL");
          this.sound.play("bond");
          this.emitAndRender();
        } else if (e.code === "KeyE") {
          this.engine.setBondOps("QT");
          this.sound.play("bond");
          this.emitAndRender();
        } else if (e.code === "KeyM") {
          const muted = this.sound.toggleMute();
          this.elMuteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
          this.elMuteBtn.classList.toggle("muted", muted);
        }
      });
    }
    restartGame() {
      this.lastHearingId = null;
      this.lastVotePhase = null;
      this.autoPlayAccum = 0;
      this.voteAccum = 0;
      this.engine.reset("playing");
      this.emitAndRender();
    }
    setPaused(p) {
      this.paused = p;
    }
    handleAdvanceQuarter() {
      const ev = this.engine.advanceQuarter();
      if (ev.gameover) {
        this.sound.play("gameover");
      } else if (ev.victory) {
        this.sound.play("victory");
      } else if (ev.voteTriggered || ev.hearingTriggered) {
        this.sound.play("gavel");
      } else if (ev.shockTriggered) {
        this.sound.play("shock");
      } else {
        this.sound.play("quarter");
      }
      const snap = this.engine.getSnapshot();
      this.callbacks.onSaveBest(snap.bestScore);
      this.emitAndRender();
    }
    /** Called every frame by ConsoleScene (or window.game.sim) */
    tick(dtSeconds) {
      if (this.paused) return;
      const snap = this.engine.getSnapshot();
      if (snap.screen === "playing" && snap.autoPlay) {
        this.autoPlayAccum += dtSeconds;
        if (this.autoPlayAccum >= 2.2) {
          this.autoPlayAccum = 0;
          this.handleAdvanceQuarter();
        }
      } else {
        this.autoPlayAccum = 0;
      }
      if (snap.screen === "vote" && snap.vote?.phase === "counting") {
        this.voteAccum += dtSeconds;
        if (this.voteAccum >= 0.055) {
          this.voteAccum = 0;
          const step = this.engine.stepVoteTally(2);
          if (step.ticked) {
            this.sound.play("voteTick", { volume: 0.55 });
          }
          if (step.finished) {
            this.sound.play(step.passed ? "gameover" : "victory");
          }
          this.emitAndRender();
        }
      }
    }
    emitAndRender() {
      const snap = this.engine.getSnapshot();
      this.render(snap);
      this.callbacks.onStateChanged(snap);
    }
    render(snap) {
      const isTitle = snap.screen === "title";
      this.elTitleOverlay.classList.toggle("hidden", !isTitle);
      document.querySelector(".top-bar")?.classList.toggle("hidden", isTitle);
      document.querySelector(".lever-deck")?.classList.toggle("hidden", isTitle);
      const qInYear = (snap.quarter - 1) % 4 + 1;
      const yr = Math.floor((snap.quarter - 1) / 4) + 1;
      const termSuffix = snap.endlessMode ? " \xB7 ENDLESS" : ` / 5`;
      this.elTopQuarter.textContent = `Q${qInYear} \xB7 YR ${yr}${termSuffix}`;
      const gdpSign = snap.gdpGrowth >= 0 ? "+" : "";
      this.elTopGdp.textContent = `${gdpSign}${snap.gdpGrowth.toFixed(1)}%`;
      this.elTopGdp.className = "metric-val " + (snap.gdpGrowth < 0 ? "danger" : snap.gdpGrowth >= 1.5 ? "good" : "warn");
      this.elTopCredVal.textContent = `${snap.credibility}%`;
      this.elTopCredBar.style.width = `${snap.credibility}%`;
      this.elTopCredBar.className = "cred-fill " + (snap.credibility <= 35 ? "danger" : snap.credibility <= 58 ? "warn" : "good");
      this.elTopScore.textContent = `${snap.score}`;
      if (snap.activeShock && snap.screen === "playing") {
        this.elShockBanner.classList.remove("hidden");
        this.elShockBanner.dataset.severity = snap.activeShock.severity;
        this.elShockTitle.textContent = snap.activeShock.title;
        this.elShockBody.textContent = snap.activeShock.headline;
        const parts = [];
        if (snap.activeShock.inflationDelta !== 0) {
          parts.push(
            `CPI ${snap.activeShock.inflationDelta > 0 ? "+" : ""}${snap.activeShock.inflationDelta.toFixed(1)}%`
          );
        }
        if (snap.activeShock.unemploymentDelta !== 0) {
          parts.push(
            `UNEMP ${snap.activeShock.unemploymentDelta > 0 ? "+" : ""}${snap.activeShock.unemploymentDelta.toFixed(1)}%`
          );
        }
        if (snap.activeShock.gdpDelta !== 0) {
          parts.push(
            `GDP ${snap.activeShock.gdpDelta > 0 ? "+" : ""}${snap.activeShock.gdpDelta.toFixed(1)}%`
          );
        }
        this.elShockTag.textContent = parts.join(" \xB7 ");
      } else {
        this.elShockBanner.classList.add("hidden");
      }
      if (snap.hearingFeedback && snap.screen === "playing") {
        this.elFeedbackToast.textContent = snap.hearingFeedback;
        this.elFeedbackToast.classList.remove("hidden");
      } else {
        this.elFeedbackToast.classList.add("hidden");
      }
      this.elRateVal.textContent = `${snap.policyRate.toFixed(2)}%`;
      const realRate = snap.policyRate - snap.inflationExpectations;
      this.elRateReal.textContent = `Real ${realRate >= 0 ? "+" : ""}${realRate.toFixed(1)}%`;
      this.elRateSlider.value = snap.policyRate.toFixed(2);
      this.elBondQe.classList.toggle("active", snap.bondOps === "QE");
      this.elBondNeut.classList.toggle("active", snap.bondOps === "NEUTRAL");
      this.elBondQt.classList.toggle("active", snap.bondOps === "QT");
      this.elReserveVal.textContent = `${snap.reserveRatio}%`;
      this.elReserveMult.textContent = `Mult ${(100 / snap.reserveRatio).toFixed(1)}\xD7`;
      this.elStanceBadge.textContent = snap.stanceLabel;
      this.elStanceBadge.className = "stance-pill " + (snap.netStance > 0.35 ? "tight" : snap.netStance < -0.35 ? "ease" : "neutral");
      this.elAutoBtn.textContent = snap.autoPlay ? "PAUSE AUTO" : "AUTO-RUN";
      this.elAutoBtn.classList.toggle("active", snap.autoPlay);
      if (snap.screen === "hearing" && snap.activeHearing) {
        this.elHearingOverlay.classList.remove("hidden");
        if (this.lastHearingId !== snap.activeHearing.id + "_" + snap.quarter) {
          this.lastHearingId = snap.activeHearing.id + "_" + snap.quarter;
          this.elHearingTag.textContent = snap.activeHearing.contextTag;
          this.elHearingTitle.textContent = snap.activeHearing.title;
          this.elHearingQuote.textContent = `\u201C${snap.activeHearing.chairQuote}\u201D`;
          this.elHearingOptions.innerHTML = "";
          for (const opt of snap.activeHearing.options) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "hearing-choice-btn";
            btn.innerHTML = `<span class="choice-main">${opt.label}</span><span class="choice-sub">${opt.sublabel}</span>`;
            btn.addEventListener("click", () => {
              this.sound.play("lever");
              this.engine.resolveHearingOption(opt.id);
              const after = this.engine.getSnapshot();
              if (after.screen === "vote") {
                this.sound.play("gavel");
              }
              this.emitAndRender();
            });
            this.elHearingOptions.appendChild(btn);
          }
        }
      } else {
        this.elHearingOverlay.classList.add("hidden");
      }
      if (snap.screen === "vote" && snap.vote) {
        this.elVoteOverlay.classList.remove("hidden");
        this.elVoteReason.textContent = snap.vote.reason;
        this.elVoteAyeCount.textContent = `${snap.vote.ayeVotes}`;
        this.elVoteNayCount.textContent = `${snap.vote.nayVotes}`;
        this.elVoteAyeBar.style.width = `${snap.vote.ayeVotes}%`;
        this.elVoteNayBar.style.width = `${snap.vote.nayVotes}%`;
        if (this.lastVotePhase !== snap.vote.phase) {
          this.lastVotePhase = snap.vote.phase;
          if (snap.vote.phase === "testimony") {
            this.elVoteTestimonyBox.classList.remove("hidden");
            this.elVoteOutcomeBox.classList.add("hidden");
            this.elVoteTestimonyBox.innerHTML = '<div class="vote-subhead">FINAL EMERGENCY TESTIMONY \u2014 SWAY UNDECIDED LEGISLATORS</div>';
            for (const opt of snap.vote.testimonyOptions) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "hearing-choice-btn";
              btn.innerHTML = `<span class="choice-main">${opt.label}</span><span class="choice-sub">${opt.sublabel}</span>`;
              btn.addEventListener("click", () => {
                this.sound.play("gavel");
                this.engine.startVoteRollCall(opt.id);
                this.emitAndRender();
              });
              this.elVoteTestimonyBox.appendChild(btn);
            }
          } else if (snap.vote.phase === "counting") {
            this.elVoteTestimonyBox.classList.add("hidden");
            this.elVoteOutcomeBox.classList.remove("hidden");
            this.elVoteOutcomeBox.textContent = snap.vote.selectedOutcome + " Roll call in progress\u2026 (51 AYE strips independence)";
            this.elVoteContinueBtn.classList.add("hidden");
          } else {
            this.elVoteTestimonyBox.classList.add("hidden");
            this.elVoteOutcomeBox.classList.remove("hidden");
            this.elVoteOutcomeBox.textContent = snap.vote.passed ? `BILL PASSED (${snap.vote.ayeVotes}\u2013${snap.vote.nayVotes}): Central Bank Independence Revoked.` : `BILL DEFEATED (${snap.vote.nayVotes}\u2013${snap.vote.ayeVotes}): Independence Retained!`;
            this.elVoteContinueBtn.classList.remove("hidden");
            this.elVoteContinueBtn.textContent = snap.vote.passed ? "ACCEPT VERDICT" : "RETURN TO HELM";
          }
        }
      } else {
        this.elVoteOverlay.classList.add("hidden");
        this.lastVotePhase = null;
      }
      if (snap.screen === "victory" || snap.screen === "gameover") {
        this.elEndOverlay.classList.remove("hidden");
        const isWin = snap.screen === "victory";
        this.elEndBadge.textContent = isWin ? `GRADE ${snap.grade}` : "TERM ENDED";
        this.elEndBadge.className = "end-badge " + (isWin ? "win" : "loss");
        this.elEndTitle.textContent = isWin ? "SOFT LANDING \u2014 TERM COMPLETE" : "HELM RELINQUISHED";
        this.elEndReason.textContent = snap.endReason;
        this.elEndStats.innerHTML = `
        <div class="stat-box"><span>FINAL CPI</span><strong>${snap.inflation.toFixed(1)}%</strong></div>
        <div class="stat-box"><span>UNEMP</span><strong>${snap.unemployment.toFixed(1)}%</strong></div>
        <div class="stat-box"><span>CREDIBILITY</span><strong>${snap.credibility}%</strong></div>
        <div class="stat-box"><span>SCORE</span><strong>${snap.score}</strong></div>
      `;
        this.elEndEndlessBtn.classList.toggle("hidden", !isWin);
      } else {
        this.elEndOverlay.classList.add("hidden");
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "dual_mandate_helm_v1";
  function buildGameStateHandle(snap) {
    return {
      screen: snap.screen,
      score: snap.score,
      lives: Math.max(0, Math.ceil(snap.credibility / 25)),
      quarter: snap.quarter,
      inflation: snap.inflation,
      unemployment: snap.unemployment,
      policyRate: snap.policyRate,
      credibility: snap.credibility,
      player: {
        policyRate: snap.policyRate,
        bondOps: snap.bondOps,
        reserveRatio: snap.reserveRatio
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const saved = await loadState(SAVE_KEY, { bestScore: 0 });
    const engine = new EconomyEngine(saved?.bestScore ?? 0);
    const sound = new SoundController();
    void sound.preload();
    const consoleScene = new ConsoleScene();
    let hud = null;
    const syncWindowGame = (snap) => {
      if (window.game) {
        window.game.state = buildGameStateHandle(snap);
      }
      consoleScene.syncSnapshot(snap);
    };
    hud = new HudController(engine, sound, {
      onStateChanged: (snap) => syncWindowGame(snap),
      onSaveBest: (bestScore) => {
        void saveState(SAVE_KEY, { bestScore });
      }
    });
    consoleScene.bindCallbacks(
      () => engine.getSnapshot(),
      (dtSeconds) => hud?.tick(dtSeconds)
    );
    const hostEl = document.getElementById("phaser-host");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: hostEl ?? void 0,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#10141b",
      antialias: true,
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: [consoleScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.style.touchAction = "none";
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          hud?.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          hud?.setPaused(false);
        });
      }
    });
    window.game = {
      state: buildGameStateHandle(engine.getSnapshot()),
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          consoleScene.stepSimulationVisuals(dt);
        }
        syncWindowGame(engine.getSnapshot());
      },
      pause() {
        hud?.setPaused(true);
        game.scene.pause("ConsoleScene");
      },
      resume() {
        hud?.setPaused(false);
        game.scene.resume("ConsoleScene");
      },
      advanceQuarter() {
        hud?.handleAdvanceQuarter();
      },
      startNewGame() {
        hud?.restartGame();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUhVNTh5WC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3NpbS9lY29ub215LnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NvdW5kLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29uc29sZVNjZW5lLnRzIiwgIi4uL3NyYy91aS9odWQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEVjb25vbXlFbmdpbmUgfSBmcm9tICcuL3NpbS9lY29ub215JztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8vc291bmQnO1xuaW1wb3J0IHsgQ29uc29sZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ29uc29sZVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL2h1ZCc7XG5pbXBvcnQgeyBFY29ub215U25hcHNob3QsIEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnZHVhbF9tYW5kYXRlX2hlbG1fdjEnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xufVxuXG5mdW5jdGlvbiBidWlsZEdhbWVTdGF0ZUhhbmRsZShzbmFwOiBFY29ub215U25hcHNob3QpOiBHYW1lSGFuZGxlWydzdGF0ZSddIHtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgIHNjb3JlOiBzbmFwLnNjb3JlLFxuICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc25hcC5jcmVkaWJpbGl0eSAvIDI1KSksXG4gICAgcXVhcnRlcjogc25hcC5xdWFydGVyLFxuICAgIGluZmxhdGlvbjogc25hcC5pbmZsYXRpb24sXG4gICAgdW5lbXBsb3ltZW50OiBzbmFwLnVuZW1wbG95bWVudCxcbiAgICBwb2xpY3lSYXRlOiBzbmFwLnBvbGljeVJhdGUsXG4gICAgY3JlZGliaWxpdHk6IHNuYXAuY3JlZGliaWxpdHksXG4gICAgcGxheWVyOiB7XG4gICAgICBwb2xpY3lSYXRlOiBzbmFwLnBvbGljeVJhdGUsXG4gICAgICBib25kT3BzOiBzbmFwLmJvbmRPcHMsXG4gICAgICByZXNlcnZlUmF0aW86IHNuYXAucmVzZXJ2ZVJhdGlvLFxuICAgIH0sXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7IGJlc3RTY29yZTogMCB9KTtcbiAgY29uc3QgZW5naW5lID0gbmV3IEVjb25vbXlFbmdpbmUoc2F2ZWQ/LmJlc3RTY29yZSA/PyAwKTtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGNvbnNvbGVTY2VuZSA9IG5ldyBDb25zb2xlU2NlbmUoKTtcblxuICBsZXQgaHVkOiBIdWRDb250cm9sbGVyIHwgbnVsbCA9IG51bGw7XG4gIGNvbnN0IHN5bmNXaW5kb3dHYW1lID0gKHNuYXA6IEVjb25vbXlTbmFwc2hvdCk6IHZvaWQgPT4ge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBidWlsZEdhbWVTdGF0ZUhhbmRsZShzbmFwKTtcbiAgICB9XG4gICAgY29uc29sZVNjZW5lLnN5bmNTbmFwc2hvdChzbmFwKTtcbiAgfTtcblxuICBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihlbmdpbmUsIHNvdW5kLCB7XG4gICAgb25TdGF0ZUNoYW5nZWQ6IChzbmFwKSA9PiBzeW5jV2luZG93R2FtZShzbmFwKSxcbiAgICBvblNhdmVCZXN0OiAoYmVzdFNjb3JlKSA9PiB7XG4gICAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgeyBiZXN0U2NvcmUgfSk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY29uc29sZVNjZW5lLmJpbmRDYWxsYmFja3MoXG4gICAgKCkgPT4gZW5naW5lLmdldFNuYXBzaG90KCksXG4gICAgKGR0U2Vjb25kcykgPT4gaHVkPy50aWNrKGR0U2Vjb25kcylcbiAgKTtcblxuICBjb25zdCBob3N0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2VyLWhvc3QnKTtcbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiBob3N0RWwgPz8gdW5kZWZpbmVkLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTAxNDFiJyxcbiAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgcmVuZGVyOiB7XG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICBzY2VuZTogW2NvbnNvbGVTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBjbGVhbmx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoUGhhc2VyLkNvcmUuRXZlbnRzLlJFQURZLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLnN0eWxlLnRvdWNoQWN0aW9uID0gJ25vbmUnO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaHVkPy5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgICAgaHVkPy5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZTogYnVpbGRHYW1lU3RhdGVIYW5kbGUoZW5naW5lLmdldFNuYXBzaG90KCkpLFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNvbnNvbGVTY2VuZS5zdGVwU2ltdWxhdGlvblZpc3VhbHMoZHQpO1xuICAgICAgfVxuICAgICAgc3luY1dpbmRvd0dhbWUoZW5naW5lLmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBodWQ/LnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0NvbnNvbGVTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgaHVkPy5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0NvbnNvbGVTY2VuZScpO1xuICAgIH0sXG4gICAgYWR2YW5jZVF1YXJ0ZXIoKTogdm9pZCB7XG4gICAgICBodWQ/LmhhbmRsZUFkdmFuY2VRdWFydGVyKCk7XG4gICAgfSxcbiAgICBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgICBodWQ/LnJlc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQm9uZE9wZXJhdGlvbixcbiAgRWNvbm9taWNTaG9jayxcbiAgRWNvbm9teVNuYXBzaG90LFxuICBHYW1lU2NyZWVuLFxuICBIZWFyaW5nRXZlbnQsXG4gIExhZ0ltcHVsc2UsXG4gIFByb2plY3Rpb25Qb2ludCxcbiAgUXVhcnRlclJlY29yZCxcbiAgVm90ZVN0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNIT0NLX0RFQ0s6IEVjb25vbWljU2hvY2tbXSA9IFtcbiAge1xuICAgIGlkOiAnZW5lcmd5X3NwaWtlJyxcbiAgICB0aXRsZTogJ0dsb2JhbCBFbmVyZ3kgU3VwcGx5IFNwaWtlJyxcbiAgICBoZWFkbGluZTogJ0NydWRlIG9pbCBhbmQgbmF0dXJhbCBnYXMgcHJpY2VzIGp1bXAgMjglIGFtaWQgc2hpcHBpbmcgZGlzcnVwdGlvbnMuIENvc3QtcHVzaCBpbmZsYXRpb24gcmlzZXMuJyxcbiAgICBpbmZsYXRpb25EZWx0YTogMS4zNSxcbiAgICB1bmVtcGxveW1lbnREZWx0YTogMC4yNSxcbiAgICBnZHBEZWx0YTogLTAuNTUsXG4gICAgc2V2ZXJpdHk6ICdjcmltc29uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VwcGx5X2NydW5jaCcsXG4gICAgdGl0bGU6ICdTZW1pY29uZHVjdG9yICYgRnJlaWdodCBCb3R0bGVuZWNrJyxcbiAgICBoZWFkbGluZTogJ1BvcnQgY29uZ2VzdGlvbiBhbmQgY29tcG9uZW50IHNob3J0YWdlcyBwdXNoIGdvb2RzIHByaWNlcyBoaWdoZXIgd2hpbGUgc2xvd2luZyBmYWN0b3J5IG91dHB1dC4nLFxuICAgIGluZmxhdGlvbkRlbHRhOiAxLjEsXG4gICAgdW5lbXBsb3ltZW50RGVsdGE6IDAuMixcbiAgICBnZHBEZWx0YTogLTAuNDUsXG4gICAgc2V2ZXJpdHk6ICdhbWJlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlY2hfYm9vbScsXG4gICAgdGl0bGU6ICdBdXRvbWF0aW9uICYgUHJvZHVjdGl2aXR5IFN1cmdlJyxcbiAgICBoZWFkbGluZTogJ1JhcGlkIGluZHVzdHJpYWwgYWRvcHRpb24gbGlmdHMgcmVhbCBvdXRwdXQgd2hpbGUgZWFzaW5nIHVuaXQgbGFib3IgY29zdCBwcmVzc3VyZXMuJyxcbiAgICBpbmZsYXRpb25EZWx0YTogLTAuNTUsXG4gICAgdW5lbXBsb3ltZW50RGVsdGE6IC0wLjMsXG4gICAgZ2RwRGVsdGE6IDAuOTUsXG4gICAgc2V2ZXJpdHk6ICdlbWVyYWxkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY3JlZGl0X2ZyZWV6ZScsXG4gICAgdGl0bGU6ICdSZWdpb25hbCBCYW5raW5nIENyZWRpdCBDcnVuY2gnLFxuICAgIGhlYWRsaW5lOiAnQ29tbWVyY2lhbCBsZW5kZXJzIHRpZ2h0ZW4gdW5kZXJ3cml0aW5nIGFicnVwdGx5LCBkYW1wZW5pbmcgaW52ZXN0bWVudCBhbmQgaGlyaW5nLicsXG4gICAgaW5mbGF0aW9uRGVsdGE6IC0wLjUsXG4gICAgdW5lbXBsb3ltZW50RGVsdGE6IDAuOTUsXG4gICAgZ2RwRGVsdGE6IC0xLjEsXG4gICAgc2V2ZXJpdHk6ICdjcmltc29uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmlzY2FsX3dhdmUnLFxuICAgIHRpdGxlOiAnUGFybGlhbWVudGFyeSBGaXNjYWwgU3RpbXVsdXMgUGFja2FnZScsXG4gICAgaGVhZGxpbmU6ICdMYXJnZSBpbmZyYXN0cnVjdHVyZSBhbmQgaG91c2Vob2xkIHRyYW5zZmVycyBib29zdCBhZ2dyZWdhdGUgZGVtYW5kIGFuZCB0aWdodGVuIGxhYm9yIG1hcmtldHMuJyxcbiAgICBpbmZsYXRpb25EZWx0YTogMC45NSxcbiAgICB1bmVtcGxveW1lbnREZWx0YTogLTAuNSxcbiAgICBnZHBEZWx0YTogMC44NSxcbiAgICBzZXZlcml0eTogJ2FtYmVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29tbW9kaXR5X2dsdXQnLFxuICAgIHRpdGxlOiAnR2xvYmFsIENvbW1vZGl0eSBEZWZsYXRpb24nLFxuICAgIGhlYWRsaW5lOiAnQnVtcGVyIGhhcnZlc3RzIGFuZCB3ZWFrZXIgb3ZlcnNlYXMgZGVtYW5kIHB1bGwgcmF3IG1hdGVyaWFsIHByaWNlcyBzaGFycGx5IGRvd253YXJkLicsXG4gICAgaW5mbGF0aW9uRGVsdGE6IC0wLjksXG4gICAgdW5lbXBsb3ltZW50RGVsdGE6IDAuMzUsXG4gICAgZ2RwRGVsdGE6IC0wLjM1LFxuICAgIHNldmVyaXR5OiAnYW1iZXInLFxuICB9LFxuXTtcblxuLy8gRGV0ZXJtaW5pc3RpYyBQUk5HIChNdWxiZXJyeTMyKSBzbyBzaW0oKSBhbmQgcGxheXRlc3RzIGFyZSByZXBlYXRhYmxlIHdoaWxlIHN0aWxsIGxpdmVseVxuZnVuY3Rpb24gbXVsYmVycnkzMihzZWVkOiBudW1iZXIpOiAoKSA9PiBudW1iZXIge1xuICBsZXQgYSA9IHNlZWQgPj4+IDA7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgYSB8PSAwO1xuICAgIGEgPSAoYSArIDB4NmQyYjc5ZjUpIHwgMDtcbiAgICBsZXQgdCA9IE1hdGguaW11bChhIF4gKGEgPj4+IDE1KSwgMSB8IGEpO1xuICAgIHQgPSAodCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCA2MSB8IHQpKSBeIHQ7XG4gICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gIH07XG59XG5cbmV4cG9ydCBjb25zdCBUQVJHRVRfSU5GTEFUSU9OID0gMi4wO1xuZXhwb3J0IGNvbnN0IE5BVFVSQUxfVU5FTVBMT1lNRU5UID0gNC41O1xuZXhwb3J0IGNvbnN0IFBPVEVOVElBTF9HRFAgPSAyLjI7XG5leHBvcnQgY29uc3QgTkVVVFJBTF9SRUFMX1JBVEUgPSAxLjU7XG5cbmV4cG9ydCBjbGFzcyBFY29ub215RW5naW5lIHtcbiAgcHJpdmF0ZSBybmcgPSBtdWxiZXJyeTMyKDQ3MTIwMjYpO1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcXVhcnRlciA9IDE7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4VGVybVF1YXJ0ZXJzID0gMjA7XG4gIHByaXZhdGUgZW5kbGVzc01vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdXRvUGxheSA9IGZhbHNlO1xuXG4gIC8vIFBsYXllciBwb2xpY3kgbGV2ZXJzXG4gIHByaXZhdGUgcG9saWN5UmF0ZSA9IDMuNzU7IC8vIDAuMDAgdG8gMTAuMDAgaW4gMC4yNSBzdGVwc1xuICBwcml2YXRlIHByZXZQb2xpY3lSYXRlID0gMy43NTtcbiAgcHJpdmF0ZSBib25kT3BzOiBCb25kT3BlcmF0aW9uID0gJ05FVVRSQUwnO1xuICBwcml2YXRlIHByZXZCb25kT3BzOiBCb25kT3BlcmF0aW9uID0gJ05FVVRSQUwnO1xuICBwcml2YXRlIHJlc2VydmVSYXRpbyA9IDEwOyAvLyAyIHRvIDIwIGluIDIlIHN0ZXBzXG5cbiAgLy8gQ29yZSBtYWNybyBpbmRpY2F0b3JzIChzdGFydCBzbGlnaHRseSB3YXJtIHNvIHBsYXllciBoYXMgaW1tZWRpYXRlIGRlY2lzaW9ucylcbiAgcHJpdmF0ZSBpbmZsYXRpb24gPSAzLjU7XG4gIHByaXZhdGUgdW5lbXBsb3ltZW50ID0gNC4xO1xuICBwcml2YXRlIGdkcEdyb3d0aCA9IDIuNztcbiAgcHJpdmF0ZSBjcmVkaWJpbGl0eSA9IDc4O1xuICBwcml2YXRlIGluZmxhdGlvbkV4cGVjdGF0aW9ucyA9IDIuODtcbiAgcHJpdmF0ZSB2b2xhdGlsaXR5ID0gMDtcblxuICAvLyBTY29yaW5nICYgc3RyZWFrXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgc29mdExhbmRpbmdRdWFydGVycyA9IDA7XG4gIHByaXZhdGUgc29mdExhbmRpbmdTdHJlYWsgPSAwO1xuXG4gIC8vIE11bHRpLXF1YXJ0ZXIgcG9saWN5IHRyYW5zbWlzc2lvbiBxdWV1ZSAoaW5kZXggMCA9IG9sZGVzdC9jbG9zZXN0IHRvIGZ1bGwgcGFzcy10aHJvdWdoLCBpbmRleCAzID0gbmV3ZXN0KVxuICBwcml2YXRlIGxhZ1F1ZXVlOiBMYWdJbXB1bHNlW10gPSBbXTtcbiAgcHJpdmF0ZSBoaXN0b3J5OiBRdWFydGVyUmVjb3JkW10gPSBbXTtcblxuICAvLyBFdmVudHMgJiBwb2xpdGljYWwgcHJlc3N1cmVcbiAgcHJpdmF0ZSBhY3RpdmVTaG9jazogRWNvbm9taWNTaG9jayB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVzZWRTaG9ja0lkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIG5leHRTaG9ja1F1YXJ0ZXIgPSAzO1xuXG4gIHByaXZhdGUgYWN0aXZlSGVhcmluZzogSGVhcmluZ0V2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGVhcmluZ0ZlZWRiYWNrOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0SGVhcmluZ1F1YXJ0ZXIgPSAtMztcbiAgcHJpdmF0ZSBkcmlmdFF1YXJ0ZXJzID0gMDtcblxuICBwcml2YXRlIHZvdGU6IFZvdGVTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN1cnZpdmVkVm90ZXMgPSAwO1xuICBwcml2YXRlIHZvdGVDb29sZG93blVudGlsID0gMDtcblxuICBwcml2YXRlIGVuZFJlYXNvbiA9ICcnO1xuICBwcml2YXRlIGdyYWRlOiAnUycgfCAnQScgfCAnQicgfCAnQycgfCAnRicgPSAnQic7XG5cbiAgY29uc3RydWN0b3IoYmVzdFNjb3JlID0gMCkge1xuICAgIHRoaXMuYmVzdFNjb3JlID0gYmVzdFNjb3JlO1xuICAgIHRoaXMucmVzZXQoJ3RpdGxlJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0QmVzdFNjb3JlKGJlc3Q6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChiZXN0ID4gdGhpcy5iZXN0U2NvcmUpIHRoaXMuYmVzdFNjb3JlID0gYmVzdDtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChpbml0aWFsU2NyZWVuOiBHYW1lU2NyZWVuID0gJ3BsYXlpbmcnKTogdm9pZCB7XG4gICAgdGhpcy5ybmcgPSBtdWxiZXJyeTMyKDQ3MTIwMjYgKyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA5OTcpKTtcbiAgICB0aGlzLnNjcmVlbiA9IGluaXRpYWxTY3JlZW47XG4gICAgdGhpcy5xdWFydGVyID0gMTtcbiAgICB0aGlzLmVuZGxlc3NNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5hdXRvUGxheSA9IGZhbHNlO1xuXG4gICAgdGhpcy5wb2xpY3lSYXRlID0gMy43NTtcbiAgICB0aGlzLnByZXZQb2xpY3lSYXRlID0gMy43NTtcbiAgICB0aGlzLmJvbmRPcHMgPSAnTkVVVFJBTCc7XG4gICAgdGhpcy5wcmV2Qm9uZE9wcyA9ICdORVVUUkFMJztcbiAgICB0aGlzLnJlc2VydmVSYXRpbyA9IDEwO1xuXG4gICAgdGhpcy5pbmZsYXRpb24gPSAzLjU7XG4gICAgdGhpcy51bmVtcGxveW1lbnQgPSA0LjE7XG4gICAgdGhpcy5nZHBHcm93dGggPSAyLjc7XG4gICAgdGhpcy5jcmVkaWJpbGl0eSA9IDc4O1xuICAgIHRoaXMuaW5mbGF0aW9uRXhwZWN0YXRpb25zID0gMi44O1xuICAgIHRoaXMudm9sYXRpbGl0eSA9IDA7XG5cbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnNvZnRMYW5kaW5nUXVhcnRlcnMgPSAwO1xuICAgIHRoaXMuc29mdExhbmRpbmdTdHJlYWsgPSAwO1xuXG4gICAgLy8gU2VlZCAzIG5ldXRyYWwtc2xpZ2h0bHktYWNjb21tb2RhdGl2ZSBwaXBlbGluZSBpbXB1bHNlcyBmcm9tIHByaW9yIGNvbW1pdHRlZVxuICAgIHRoaXMubGFnUXVldWUgPSBbXG4gICAgICB7IHN0YW5jZTogLTAuMzUsIHF1YXJ0ZXJzTGVmdDogMSwgbGFiZWw6ICdQcmlvciBFYXNpbmcnIH0sXG4gICAgICB7IHN0YW5jZTogLTAuMiwgcXVhcnRlcnNMZWZ0OiAyLCBsYWJlbDogJ1ByaW9yIEVhc2luZycgfSxcbiAgICAgIHsgc3RhbmNlOiAwLjAsIHF1YXJ0ZXJzTGVmdDogMywgbGFiZWw6ICdOZXV0cmFsJyB9LFxuICAgIF07XG5cbiAgICB0aGlzLmhpc3RvcnkgPSBbXG4gICAgICB7XG4gICAgICAgIHF1YXJ0ZXI6IDAsXG4gICAgICAgIGluZmxhdGlvbjogMy4xLFxuICAgICAgICB1bmVtcGxveW1lbnQ6IDQuMyxcbiAgICAgICAgZ2RwR3Jvd3RoOiAyLjUsXG4gICAgICAgIHBvbGljeVJhdGU6IDMuNSxcbiAgICAgICAgY3JlZGliaWxpdHk6IDgwLFxuICAgICAgICBib25kT3BzOiAnTkVVVFJBTCcsXG4gICAgICAgIHJlc2VydmVSYXRpbzogMTAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBxdWFydGVyOiAxLFxuICAgICAgICBpbmZsYXRpb246IHRoaXMuaW5mbGF0aW9uLFxuICAgICAgICB1bmVtcGxveW1lbnQ6IHRoaXMudW5lbXBsb3ltZW50LFxuICAgICAgICBnZHBHcm93dGg6IHRoaXMuZ2RwR3Jvd3RoLFxuICAgICAgICBwb2xpY3lSYXRlOiB0aGlzLnBvbGljeVJhdGUsXG4gICAgICAgIGNyZWRpYmlsaXR5OiB0aGlzLmNyZWRpYmlsaXR5LFxuICAgICAgICBib25kT3BzOiB0aGlzLmJvbmRPcHMsXG4gICAgICAgIHJlc2VydmVSYXRpbzogdGhpcy5yZXNlcnZlUmF0aW8sXG4gICAgICB9LFxuICAgIF07XG5cbiAgICB0aGlzLmFjdGl2ZVNob2NrID0gbnVsbDtcbiAgICB0aGlzLnVzZWRTaG9ja0lkcy5jbGVhcigpO1xuICAgIHRoaXMubmV4dFNob2NrUXVhcnRlciA9IDM7XG4gICAgdGhpcy5hY3RpdmVIZWFyaW5nID0gbnVsbDtcbiAgICB0aGlzLmhlYXJpbmdGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5sYXN0SGVhcmluZ1F1YXJ0ZXIgPSAtMztcbiAgICB0aGlzLmRyaWZ0UXVhcnRlcnMgPSAwO1xuICAgIHRoaXMudm90ZSA9IG51bGw7XG4gICAgdGhpcy5zdXJ2aXZlZFZvdGVzID0gMDtcbiAgICB0aGlzLnZvdGVDb29sZG93blVudGlsID0gMDtcbiAgICB0aGlzLmVuZFJlYXNvbiA9ICcnO1xuICAgIHRoaXMuZ3JhZGUgPSAnQic7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRGcm9tVGl0bGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UG9saWN5UmF0ZShyYXRlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAsIE1hdGgucm91bmQocmF0ZSAqIDQpIC8gNCkpO1xuICAgIHRoaXMucG9saWN5UmF0ZSA9IGNsYW1wZWQ7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UG9saWN5UmF0ZShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zZXRQb2xpY3lSYXRlKHRoaXMucG9saWN5UmF0ZSArIGRlbHRhKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRCb25kT3BzKG9wOiBCb25kT3BlcmF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5ib25kT3BzID0gb3A7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVzZXJ2ZVJhdGlvKHJhdGlvOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMiwgTWF0aC5taW4oMjAsIE1hdGgucm91bmQocmF0aW8gLyAyKSAqIDIpKTtcbiAgICB0aGlzLnJlc2VydmVSYXRpbyA9IGNsYW1wZWQ7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UmVzZXJ2ZVJhdGlvKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNldFJlc2VydmVSYXRpbyh0aGlzLnJlc2VydmVSYXRpbyArIGRlbHRhKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBdXRvUGxheShlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdXRvUGxheSA9IGVuYWJsZWQ7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQXV0b1BsYXkoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdXRvUGxheSA9ICF0aGlzLmF1dG9QbGF5O1xuICAgIHJldHVybiB0aGlzLmF1dG9QbGF5O1xuICB9XG5cbiAgcHVibGljIGNvbnRpbnVlRW5kbGVzcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgdGhpcy5lbmRsZXNzTW9kZSA9IHRydWU7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc1Nob2NrKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlU2hvY2sgPSBudWxsO1xuICB9XG5cbiAgLyoqXG4gICAqIENvbXB1dGVzIGN1cnJlbnQgbW9uZXRhcnkgcG9saWN5IHN0YW5jZTpcbiAgICogUG9zaXRpdmUgPSBDb250cmFjdGlvbmFyeSAodGlnaHRlbmluZywgY29vbHMgaW5mbGF0aW9uLCByYWlzZXMgdW5lbXBsb3ltZW50KVxuICAgKiBOZWdhdGl2ZSA9IEV4cGFuc2lvbmFyeSAoZWFzaW5nLCBzdGltdWxhdGVzIGdyb3d0aCwgcmFpc2VzIGluZmxhdGlvbilcbiAgICovXG4gIHB1YmxpYyBjb21wdXRlQ3VycmVudFN0YW5jZShcbiAgICByYXRlID0gdGhpcy5wb2xpY3lSYXRlLFxuICAgIGJvbmRPcHMgPSB0aGlzLmJvbmRPcHMsXG4gICAgcmVzZXJ2ZVJhdGlvID0gdGhpcy5yZXNlcnZlUmF0aW8sXG4gICAgZXhwZWN0YXRpb25zID0gdGhpcy5pbmZsYXRpb25FeHBlY3RhdGlvbnNcbiAgKTogbnVtYmVyIHtcbiAgICBjb25zdCByZWFsUmF0ZSA9IHJhdGUgLSBleHBlY3RhdGlvbnM7XG4gICAgY29uc3QgcmF0ZVN0YW5jZSA9IChyZWFsUmF0ZSAtIE5FVVRSQUxfUkVBTF9SQVRFKSAqIDAuNzI7XG4gICAgY29uc3QgYm9uZFN0YW5jZSA9IGJvbmRPcHMgPT09ICdRVCcgPyAwLjg1IDogYm9uZE9wcyA9PT0gJ1FFJyA/IC0wLjg1IDogMDtcbiAgICAvLyBMb3dlciByZXNlcnZlIHJhdGlvIGV4cGFuZHMgbW9uZXkgbXVsdGlwbGllciAoMTAwL1JSKSwgaGlnaGVyIHJlc3RyaWN0cyBjcmVkaXRcbiAgICBjb25zdCByZXNlcnZlU3RhbmNlID0gKHJlc2VydmVSYXRpbyAtIDEwKSAqIDAuMTE7XG4gICAgcmV0dXJuIE51bWJlcigocmF0ZVN0YW5jZSArIGJvbmRTdGFuY2UgKyByZXNlcnZlU3RhbmNlKS50b0ZpeGVkKDIpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RhbmNlTGFiZWwoc3RhbmNlOiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGlmIChzdGFuY2UgPj0gMS4zNSkgcmV0dXJuICdTdHJvbmdseSBDb250cmFjdGlvbmFyeSc7XG4gICAgaWYgKHN0YW5jZSA+PSAwLjQpIHJldHVybiAnQ29udHJhY3Rpb25hcnknO1xuICAgIGlmIChzdGFuY2UgPD0gLTEuMzUpIHJldHVybiAnU3Ryb25nbHkgRXhwYW5zaW9uYXJ5JztcbiAgICBpZiAoc3RhbmNlIDw9IC0wLjQpIHJldHVybiAnRXhwYW5zaW9uYXJ5JztcbiAgICByZXR1cm4gJ05ldXRyYWwgQ2FsaWJyYXRpb24nO1xuICB9XG5cbiAgLyoqXG4gICAqIEFkdmFuY2Ugc2ltdWxhdGlvbiBieSBvbmUgZmlzY2FsIHF1YXJ0ZXIuXG4gICAqIFJldHVybnMgZXZlbnQgdGFncyBmb3IgU0ZYL3Zpc3VhbCBjdWVzLlxuICAgKi9cbiAgcHVibGljIGFkdmFuY2VRdWFydGVyKCk6IHtcbiAgICBzaG9ja1RyaWdnZXJlZDogYm9vbGVhbjtcbiAgICBoZWFyaW5nVHJpZ2dlcmVkOiBib29sZWFuO1xuICAgIHZvdGVUcmlnZ2VyZWQ6IGJvb2xlYW47XG4gICAgdmljdG9yeTogYm9vbGVhbjtcbiAgICBnYW1lb3ZlcjogYm9vbGVhbjtcbiAgICBzb2Z0TGFuZGluZ0hpdDogYm9vbGVhbjtcbiAgfSB7XG4gICAgY29uc3QgcmVzdWx0ID0ge1xuICAgICAgc2hvY2tUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgaGVhcmluZ1RyaWdnZXJlZDogZmFsc2UsXG4gICAgICB2b3RlVHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgZ2FtZW92ZXI6IGZhbHNlLFxuICAgICAgc29mdExhbmRpbmdIaXQ6IGZhbHNlLFxuICAgIH07XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIHJlc3VsdDtcblxuICAgIHRoaXMucXVhcnRlciArPSAxO1xuICAgIHRoaXMuaGVhcmluZ0ZlZWRiYWNrID0gbnVsbDtcblxuICAgIC8vIDEuIENoZWNrIGZvciB3aGlwc2F3IG92ZXJyZWFjdGlvblxuICAgIGNvbnN0IHJhdGVKdW1wID0gTWF0aC5hYnModGhpcy5wb2xpY3lSYXRlIC0gdGhpcy5wcmV2UG9saWN5UmF0ZSk7XG4gICAgY29uc3QgYm9uZEZsaXAgPVxuICAgICAgKHRoaXMucHJldkJvbmRPcHMgPT09ICdRRScgJiYgdGhpcy5ib25kT3BzID09PSAnUVQnKSB8fFxuICAgICAgKHRoaXMucHJldkJvbmRPcHMgPT09ICdRVCcgJiYgdGhpcy5ib25kT3BzID09PSAnUUUnKTtcblxuICAgIGlmIChyYXRlSnVtcCA+PSAxLjI1IHx8IGJvbmRGbGlwKSB7XG4gICAgICBjb25zdCBwZW5hbHR5ID0gKHJhdGVKdW1wID49IDEuMjUgPyAocmF0ZUp1bXAgLSAwLjc1KSAqIDAuNyA6IDApICsgKGJvbmRGbGlwID8gMC43IDogMCk7XG4gICAgICB0aGlzLnZvbGF0aWxpdHkgPSBNYXRoLm1pbigzLjAsIHRoaXMudm9sYXRpbGl0eSArIHBlbmFsdHkpO1xuICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSBNYXRoLnJvdW5kKHBlbmFsdHkgKiAzLjUpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy52b2xhdGlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy52b2xhdGlsaXR5ICogMC42NSAtIDAuMDgpO1xuICAgIH1cblxuICAgIC8vIDIuIFB1c2ggY3VycmVudCBwb2xpY3kgc3RhbmNlIGludG8gdGhlIDQtcXVhcnRlciBsYWcgcGlwZWxpbmVcbiAgICBjb25zdCBjdXJyZW50U3RhbmNlID0gdGhpcy5jb21wdXRlQ3VycmVudFN0YW5jZSgpO1xuICAgIGNvbnN0IGltcHVsc2VMYWJlbCA9XG4gICAgICBjdXJyZW50U3RhbmNlID4gMC4zNSA/ICdUaWdodGVuaW5nJyA6IGN1cnJlbnRTdGFuY2UgPCAtMC4zNSA/ICdFYXNpbmcnIDogJ05ldXRyYWwnO1xuXG4gICAgLy8gQWdlIGV4aXN0aW5nIGltcHVsc2VzIGFuZCBkcm9wIGNvbXBsZXRlZCBvbmVzXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMubGFnUXVldWUpIHtcbiAgICAgIGl0ZW0ucXVhcnRlcnNMZWZ0IC09IDE7XG4gICAgfVxuICAgIGNvbnN0IGFycml2aW5nTm93ID0gdGhpcy5sYWdRdWV1ZS5maWx0ZXIoKGkpID0+IGkucXVhcnRlcnNMZWZ0IDw9IDApO1xuICAgIHRoaXMubGFnUXVldWUgPSB0aGlzLmxhZ1F1ZXVlLmZpbHRlcigoaSkgPT4gaS5xdWFydGVyc0xlZnQgPiAwKTtcbiAgICB0aGlzLmxhZ1F1ZXVlLnB1c2goe1xuICAgICAgc3RhbmNlOiBjdXJyZW50U3RhbmNlLFxuICAgICAgcXVhcnRlcnNMZWZ0OiA0LFxuICAgICAgbGFiZWw6IGltcHVsc2VMYWJlbCxcbiAgICB9KTtcblxuICAgIC8vIFdlaWdodGVkIG11bHRpLXF1YXJ0ZXIgdHJhbnNtaXNzaW9uOlxuICAgIC8vIEdEUCByZWFjdHMgZmFzdGVzdCAoUSsxLCBRKzIpLCBVbmVtcGxveW1lbnQgcmVhY3RzIG1pZCAoUSsyLCBRKzMpLCBJbmZsYXRpb24gcmVhY3RzIHNsb3dlc3QgKFErMywgUSs0KVxuICAgIGNvbnN0IGdldFN0YW5jZUF0TGFnID0gKHF1YXJ0ZXJzTGVmdDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIGNvbnN0IGZvdW5kID0gdGhpcy5sYWdRdWV1ZS5maW5kKChpKSA9PiBpLnF1YXJ0ZXJzTGVmdCA9PT0gcXVhcnRlcnNMZWZ0KTtcbiAgICAgIHJldHVybiBmb3VuZCA/IGZvdW5kLnN0YW5jZSA6IDA7XG4gICAgfTtcbiAgICBjb25zdCB0YWlsU3RhbmNlID0gYXJyaXZpbmdOb3cubGVuZ3RoID4gMCA/IGFycml2aW5nTm93WzBdLnN0YW5jZSA6IGdldFN0YW5jZUF0TGFnKDEpO1xuICAgIGNvbnN0IGxhZzEgPSBnZXRTdGFuY2VBdExhZygzKTsgLy8gMSBxdWFydGVyIGFnb1xuICAgIGNvbnN0IGxhZzIgPSBnZXRTdGFuY2VBdExhZygyKTsgLy8gMiBxdWFydGVycyBhZ29cbiAgICBjb25zdCBsYWczID0gZ2V0U3RhbmNlQXRMYWcoMSk7IC8vIDMgcXVhcnRlcnMgYWdvXG4gICAgY29uc3QgbGFnNCA9IHRhaWxTdGFuY2U7ICAgICAgICAvLyA0IHF1YXJ0ZXJzIGFnb1xuXG4gICAgY29uc3QgZ2RwSW1wdWxzZSA9IDAuMjUgKiBjdXJyZW50U3RhbmNlICsgMC40NSAqIGxhZzEgKyAwLjIgKiBsYWcyICsgMC4xICogbGFnMztcbiAgICBjb25zdCB1bmVtcEltcHVsc2UgPSAwLjEgKiBsYWcxICsgMC40ICogbGFnMiArIDAuMzUgKiBsYWczICsgMC4xNSAqIGxhZzQ7XG4gICAgY29uc3QgaW5mbEltcHVsc2UgPSAwLjA1ICogbGFnMSArIDAuMjUgKiBsYWcyICsgMC40NSAqIGxhZzMgKyAwLjI1ICogbGFnNDtcblxuICAgIC8vIDMuIE9jY2FzaW9uYWwgZWNvbm9taWMgc2hvY2tcbiAgICBsZXQgc2hvY2tJbmZsID0gMDtcbiAgICBsZXQgc2hvY2tVbmVtcCA9IDA7XG4gICAgbGV0IHNob2NrR2RwID0gMDtcbiAgICBpZiAodGhpcy5xdWFydGVyID49IHRoaXMubmV4dFNob2NrUXVhcnRlciAmJiB0aGlzLnF1YXJ0ZXIgPCB0aGlzLm1heFRlcm1RdWFydGVycykge1xuICAgICAgY29uc3QgYXZhaWxhYmxlID0gU0hPQ0tfREVDSy5maWx0ZXIoKHMpID0+ICF0aGlzLnVzZWRTaG9ja0lkcy5oYXMocy5pZCkpO1xuICAgICAgY29uc3QgcG9vbCA9IGF2YWlsYWJsZS5sZW5ndGggPiAwID8gYXZhaWxhYmxlIDogU0hPQ0tfREVDSztcbiAgICAgIGNvbnN0IGNob3NlbiA9IHBvb2xbTWF0aC5mbG9vcih0aGlzLnJuZygpICogcG9vbC5sZW5ndGgpXTtcbiAgICAgIHRoaXMudXNlZFNob2NrSWRzLmFkZChjaG9zZW4uaWQpO1xuICAgICAgdGhpcy5hY3RpdmVTaG9jayA9IGNob3NlbjtcbiAgICAgIHNob2NrSW5mbCA9IGNob3Nlbi5pbmZsYXRpb25EZWx0YTtcbiAgICAgIHNob2NrVW5lbXAgPSBjaG9zZW4udW5lbXBsb3ltZW50RGVsdGE7XG4gICAgICBzaG9ja0dkcCA9IGNob3Nlbi5nZHBEZWx0YTtcbiAgICAgIHRoaXMubmV4dFNob2NrUXVhcnRlciA9IHRoaXMucXVhcnRlciArIDMgKyBNYXRoLmZsb29yKHRoaXMucm5nKCkgKiAzKTtcbiAgICAgIHJlc3VsdC5zaG9ja1RyaWdnZXJlZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZVNob2NrICYmIHRoaXMucXVhcnRlciA+IHRoaXMubmV4dFNob2NrUXVhcnRlciAtIDIpIHtcbiAgICAgIHRoaXMuYWN0aXZlU2hvY2sgPSBudWxsO1xuICAgIH1cblxuICAgIC8vIDQuIE1hY3JvZWNvbm9taWMgRHluYW1pY3MgKFBoaWxsaXBzIEN1cnZlICsgT2t1bidzIExhdyArIEV4cGVjdGF0aW9ucyBBbmNob3JpbmcpXG4gICAgY29uc3Qgbm9pc2UgPSAodGhpcy5ybmcoKSAtIDAuNSkgKiAwLjIyO1xuICAgIGNvbnN0IHdoaXBzYXdXYXZlID1cbiAgICAgIHRoaXMudm9sYXRpbGl0eSA+IDAuNCA/IE1hdGguc2luKHRoaXMucXVhcnRlciAqIDEuOSkgKiB0aGlzLnZvbGF0aWxpdHkgKiAwLjQ4IDogMDtcblxuICAgIC8vIEdEUCBHcm93dGggcmVzcG9uZHMgdG8gcG9saWN5IGltcHVsc2UgYW5kIG1lYW4tcmV2ZXJ0cyB0b3dhcmQgcG90ZW50aWFsIEdEUFxuICAgIGNvbnN0IHRhcmdldEdkcCA9IFBPVEVOVElBTF9HRFAgLSBnZHBJbXB1bHNlICogMC45NSArIHNob2NrR2RwICsgd2hpcHNhd1dhdmU7XG4gICAgdGhpcy5nZHBHcm93dGggPSB0aGlzLmdkcEdyb3d0aCAqIDAuNDUgKyB0YXJnZXRHZHAgKiAwLjU1ICsgbm9pc2UgKiAwLjY7XG4gICAgdGhpcy5nZHBHcm93dGggPSBjbGFtcCh0aGlzLmdkcEdyb3d0aCwgLTguNSwgOS41KTtcblxuICAgIC8vIE9rdW4ncyBMYXc6IFVuZW1wbG95bWVudCByaXNlcyB3aGVuIEdEUCA8IFBvdGVudGlhbCwgcGx1cyBsYWdnZWQgcG9saWN5IHRyYW5zbWlzc2lvblxuICAgIGNvbnN0IG9rdW5EZWx0YSA9IChQT1RFTlRJQUxfR0RQIC0gdGhpcy5nZHBHcm93dGgpICogMC4yOCArIHVuZW1wSW1wdWxzZSAqIDAuMzIgKyBzaG9ja1VuZW1wO1xuICAgIGNvbnN0IG5hdHVyYWxQdWxsID0gKE5BVFVSQUxfVU5FTVBMT1lNRU5UIC0gdGhpcy51bmVtcGxveW1lbnQpICogMC4xMjtcbiAgICB0aGlzLnVuZW1wbG95bWVudCA9IGNsYW1wKHRoaXMudW5lbXBsb3ltZW50ICsgb2t1bkRlbHRhICsgbmF0dXJhbFB1bGwgKyBub2lzZSAqIDAuMywgMS44LCAxNi4wKTtcblxuICAgIC8vIEluZmxhdGlvbiBFeHBlY3RhdGlvbnM6IGFuY2hvcmVkIG5lYXIgMiUgd2hlbiBjcmVkaWJpbGl0eSBpcyBoaWdoLCBkcmlmdHMgdG93YXJkIGFjdHVhbCBpbmZsYXRpb24gd2hlbiBjcmVkaWJpbGl0eSBpcyBsb3dcbiAgICBjb25zdCBhbmNob3JXZWlnaHQgPSBjbGFtcCh0aGlzLmNyZWRpYmlsaXR5IC8gMTAwLCAwLjIsIDAuOTIpO1xuICAgIGNvbnN0IHRhcmdldEV4cGVjdGF0aW9ucyA9XG4gICAgICBUQVJHRVRfSU5GTEFUSU9OICogYW5jaG9yV2VpZ2h0ICsgdGhpcy5pbmZsYXRpb24gKiAoMSAtIGFuY2hvcldlaWdodCk7XG4gICAgdGhpcy5pbmZsYXRpb25FeHBlY3RhdGlvbnMgPSB0aGlzLmluZmxhdGlvbkV4cGVjdGF0aW9ucyAqIDAuNiArIHRhcmdldEV4cGVjdGF0aW9ucyAqIDAuNDtcblxuICAgIC8vIFBoaWxsaXBzIEN1cnZlOiBUaWdodCBsYWJvciBtYXJrZXQgKHVuZW1wbG95bWVudCA8IG5hdHVyYWwpIHB1c2hlcyBpbmZsYXRpb24gdXA7IHNsYWNrIHB1bGxzIGl0IGRvd25cbiAgICBjb25zdCBsYWJvckdhcCA9IE5BVFVSQUxfVU5FTVBMT1lNRU5UIC0gdGhpcy51bmVtcGxveW1lbnQ7XG4gICAgY29uc3QgcGhpbGxpcHNQcmVzc3VyZSA9IGxhYm9yR2FwICogMC4zODtcbiAgICBjb25zdCBkaXJlY3RQb2xpY3lDb29saW5nID0gLWluZmxJbXB1bHNlICogMC41NTtcbiAgICBjb25zdCBuZXh0SW5mbGF0aW9uID1cbiAgICAgIHRoaXMuaW5mbGF0aW9uICogMC41MiArXG4gICAgICB0aGlzLmluZmxhdGlvbkV4cGVjdGF0aW9ucyAqIDAuNDggK1xuICAgICAgcGhpbGxpcHNQcmVzc3VyZSArXG4gICAgICBkaXJlY3RQb2xpY3lDb29saW5nICtcbiAgICAgIHNob2NrSW5mbCArXG4gICAgICB3aGlwc2F3V2F2ZSAqIDAuNjUgK1xuICAgICAgbm9pc2UgKiAwLjU7XG4gICAgdGhpcy5pbmZsYXRpb24gPSBjbGFtcChuZXh0SW5mbGF0aW9uLCAtNC41LCAxNC4wKTtcblxuICAgIC8vIDUuIE1hbmRhdGUgRXZhbHVhdGlvbiwgQ3JlZGliaWxpdHksICYgU2NvcmVcbiAgICBjb25zdCBpbmZsRXJyb3IgPSBNYXRoLmFicyh0aGlzLmluZmxhdGlvbiAtIFRBUkdFVF9JTkZMQVRJT04pO1xuICAgIGNvbnN0IHVuZW1wRXJyb3IgPSBNYXRoLmFicyh0aGlzLnVuZW1wbG95bWVudCAtIE5BVFVSQUxfVU5FTVBMT1lNRU5UKTtcblxuICAgIGNvbnN0IGluU29mdExhbmRpbmcgPSBpbmZsRXJyb3IgPD0gMC42NSAmJiB1bmVtcEVycm9yIDw9IDAuOTtcbiAgICBpZiAoaW5Tb2Z0TGFuZGluZykge1xuICAgICAgdGhpcy5zb2Z0TGFuZGluZ1F1YXJ0ZXJzICs9IDE7XG4gICAgICB0aGlzLnNvZnRMYW5kaW5nU3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmNyZWRpYmlsaXR5ICsgMy41KTtcbiAgICAgIHRoaXMuZHJpZnRRdWFydGVycyA9IE1hdGgubWF4KDAsIHRoaXMuZHJpZnRRdWFydGVycyAtIDEpO1xuICAgICAgcmVzdWx0LnNvZnRMYW5kaW5nSGl0ID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb2Z0TGFuZGluZ1N0cmVhayA9IDA7XG4gICAgICBjb25zdCBzZXZlcmVEcmlmdCA9XG4gICAgICAgIHRoaXMuaW5mbGF0aW9uID4gNC4yIHx8IHRoaXMuaW5mbGF0aW9uIDwgMC40IHx8IHRoaXMudW5lbXBsb3ltZW50ID4gNi42O1xuICAgICAgaWYgKHNldmVyZURyaWZ0KSB7XG4gICAgICAgIHRoaXMuZHJpZnRRdWFydGVycyArPSAxO1xuICAgICAgICBjb25zdCBjcmVkTG9zcyA9IE1hdGgubWluKDEyLCBpbmZsRXJyb3IgKiAxLjcgKyB1bmVtcEVycm9yICogMS41KTtcbiAgICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSBjcmVkTG9zcyk7XG4gICAgICB9IGVsc2UgaWYgKGluZmxFcnJvciA8PSAxLjEgJiYgdW5lbXBFcnJvciA8PSAxLjMpIHtcbiAgICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5jcmVkaWJpbGl0eSArIDEuMCk7XG4gICAgICAgIHRoaXMuZHJpZnRRdWFydGVycyA9IE1hdGgubWF4KDAsIHRoaXMuZHJpZnRRdWFydGVycyAtIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSAyLjApO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHF1YXJ0ZXJTY29yZSA9IE1hdGgubWF4KFxuICAgICAgMCxcbiAgICAgIE1hdGgucm91bmQoMTIwIC0gaW5mbEVycm9yICogMjYgLSB1bmVtcEVycm9yICogMjIgKyAoaW5Tb2Z0TGFuZGluZyA/IDQ1IDogMCkpXG4gICAgKTtcbiAgICB0aGlzLnNjb3JlICs9IHF1YXJ0ZXJTY29yZTtcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG5cbiAgICB0aGlzLnByZXZQb2xpY3lSYXRlID0gdGhpcy5wb2xpY3lSYXRlO1xuICAgIHRoaXMucHJldkJvbmRPcHMgPSB0aGlzLmJvbmRPcHM7XG5cbiAgICAvLyBSZWNvcmQgaGlzdG9yeVxuICAgIHRoaXMuaGlzdG9yeS5wdXNoKHtcbiAgICAgIHF1YXJ0ZXI6IHRoaXMucXVhcnRlcixcbiAgICAgIGluZmxhdGlvbjogcm91bmQyKHRoaXMuaW5mbGF0aW9uKSxcbiAgICAgIHVuZW1wbG95bWVudDogcm91bmQyKHRoaXMudW5lbXBsb3ltZW50KSxcbiAgICAgIGdkcEdyb3d0aDogcm91bmQyKHRoaXMuZ2RwR3Jvd3RoKSxcbiAgICAgIHBvbGljeVJhdGU6IHJvdW5kMih0aGlzLnBvbGljeVJhdGUpLFxuICAgICAgY3JlZGliaWxpdHk6IE1hdGgucm91bmQodGhpcy5jcmVkaWJpbGl0eSksXG4gICAgICBib25kT3BzOiB0aGlzLmJvbmRPcHMsXG4gICAgICByZXNlcnZlUmF0aW86IHRoaXMucmVzZXJ2ZVJhdGlvLFxuICAgIH0pO1xuICAgIGlmICh0aGlzLmhpc3RvcnkubGVuZ3RoID4gMjgpIHtcbiAgICAgIHRoaXMuaGlzdG9yeS5zaGlmdCgpO1xuICAgIH1cblxuICAgIC8vIDYuIENoZWNrIENvbGxhcHNlIEdhbWUgT3ZlclxuICAgIGlmICh0aGlzLmluZmxhdGlvbiA+PSAxMS41KSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmF1dG9QbGF5ID0gZmFsc2U7XG4gICAgICB0aGlzLmVuZFJlYXNvbiA9IGBIeXBlcmluZmxhdGlvbiBTcGlyYWwgKCR7dGhpcy5pbmZsYXRpb24udG9GaXhlZCgxKX0lKTogUHJpY2Ugc3RhYmlsaXR5IGNvbGxhcHNlZCBhbmQgdGhlIGN1cnJlbmN5IGxvc3QgcHVibGljIHRydXN0LmA7XG4gICAgICB0aGlzLmdyYWRlID0gJ0YnO1xuICAgICAgcmVzdWx0LmdhbWVvdmVyID0gdHJ1ZTtcbiAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuICAgIGlmICh0aGlzLmluZmxhdGlvbiA8PSAtMy4yKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmF1dG9QbGF5ID0gZmFsc2U7XG4gICAgICB0aGlzLmVuZFJlYXNvbiA9IGBEZWZsYXRpb25hcnkgRGVwcmVzc2lvbiAoJHt0aGlzLmluZmxhdGlvbi50b0ZpeGVkKDEpfSUpOiBGYWxsaW5nIHByaWNlcyBmcm96ZSBjcmVkaXQgYW5kIHBhcmFseXplZCBob3VzZWhvbGQgc3BlbmRpbmcuYDtcbiAgICAgIHRoaXMuZ3JhZGUgPSAnRic7XG4gICAgICByZXN1bHQuZ2FtZW92ZXIgPSB0cnVlO1xuICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG4gICAgaWYgKHRoaXMudW5lbXBsb3ltZW50ID49IDEzLjUpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuYXV0b1BsYXkgPSBmYWxzZTtcbiAgICAgIHRoaXMuZW5kUmVhc29uID0gYFNldmVyZSBFY29ub21pYyBEZXByZXNzaW9uICgke3RoaXMudW5lbXBsb3ltZW50LnRvRml4ZWQoMSl9JSB1bmVtcGxveW1lbnQpOiBQcm9sb25nZWQgb3ZlcnRpZ2h0ZW5pbmcgdHJpZ2dlcmVkIG1hc3Mgam9iIGxvc3Nlcy5gO1xuICAgICAgdGhpcy5ncmFkZSA9ICdGJztcbiAgICAgIHJlc3VsdC5nYW1lb3ZlciA9IHRydWU7XG4gICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIC8vIDcuIENoZWNrIEVtZXJnZW5jeSBJbmRlcGVuZGVuY2UtU3RyaXBwaW5nIFZvdGVcbiAgICBjb25zdCBleHRyZW1lUG9saXRpY2FsQ3Jpc2lzID1cbiAgICAgIHRoaXMuY3JlZGliaWxpdHkgPD0gMjYgfHxcbiAgICAgICh0aGlzLmRyaWZ0UXVhcnRlcnMgPj0gNCAmJiB0aGlzLmNyZWRpYmlsaXR5IDw9IDQyKTtcbiAgICBpZiAoZXh0cmVtZVBvbGl0aWNhbENyaXNpcyAmJiB0aGlzLnF1YXJ0ZXIgPj0gdGhpcy52b3RlQ29vbGRvd25VbnRpbCkge1xuICAgICAgdGhpcy50cmlnZ2VyRW1lcmdlbmN5Vm90ZSgpO1xuICAgICAgcmVzdWx0LnZvdGVUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICAvLyA4LiBDaGVjayBUZXJtIENvbXBsZXRlIFZpY3RvcnkgKEVuZCBvZiBZZWFyIDUgPSBRMjApXG4gICAgaWYgKCF0aGlzLmVuZGxlc3NNb2RlICYmIHRoaXMucXVhcnRlciA+PSB0aGlzLm1heFRlcm1RdWFydGVycykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB0aGlzLmF1dG9QbGF5ID0gZmFsc2U7XG4gICAgICB0aGlzLmdyYWRlID0gdGhpcy5jb21wdXRlR3JhZGUoKTtcbiAgICAgIHRoaXMuZW5kUmVhc29uID1cbiAgICAgICAgdGhpcy5ncmFkZSA9PT0gJ1MnIHx8IHRoaXMuZ3JhZGUgPT09ICdBJ1xuICAgICAgICAgID8gYE1hc3RlcmZ1bCBTb2Z0IExhbmRpbmchIFlvdSBndWlkZWQgaW5mbGF0aW9uIHRvICR7dGhpcy5pbmZsYXRpb24udG9GaXhlZCgxKX0lIGFuZCB1bmVtcGxveW1lbnQgdG8gJHt0aGlzLnVuZW1wbG95bWVudC50b0ZpeGVkKDEpfSUgd2hpbGUgZGVmZW5kaW5nIGNlbnRyYWwgYmFuayBpbmRlcGVuZGVuY2UuYFxuICAgICAgICAgIDogYEZpdmUtWWVhciBUZXJtIENvbXBsZXRlLiBUaGUgZWNvbm9teSBlbmR1cmVkIHR1cmJ1bGVuY2UsIGVuZGluZyBhdCAke3RoaXMuaW5mbGF0aW9uLnRvRml4ZWQoMSl9JSBpbmZsYXRpb24gYW5kICR7dGhpcy51bmVtcGxveW1lbnQudG9GaXhlZCgxKX0lIHVuZW1wbG95bWVudC5gO1xuICAgICAgcmVzdWx0LnZpY3RvcnkgPSB0cnVlO1xuICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICAvLyA5LiBDaGVjayBDb21taXR0ZWUgSGVhcmluZyBUcmlnZ2VyXG4gICAgY29uc3QgaGVhcmluZ0R1ZSA9XG4gICAgICB0aGlzLnF1YXJ0ZXIgLSB0aGlzLmxhc3RIZWFyaW5nUXVhcnRlciA+PSA0ICYmXG4gICAgICAodGhpcy5jcmVkaWJpbGl0eSA8PSA1OCB8fFxuICAgICAgICB0aGlzLmRyaWZ0UXVhcnRlcnMgPj0gMiB8fFxuICAgICAgICB0aGlzLnZvbGF0aWxpdHkgPj0gMS4zNSB8fFxuICAgICAgICB0aGlzLnF1YXJ0ZXIgPT09IDggfHxcbiAgICAgICAgdGhpcy5xdWFydGVyID09PSAxNCk7XG4gICAgaWYgKGhlYXJpbmdEdWUpIHtcbiAgICAgIHRoaXMudHJpZ2dlckhlYXJpbmcoKTtcbiAgICAgIHJlc3VsdC5oZWFyaW5nVHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgcmV0dXJuIHJlc3VsdDtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUdyYWRlKCk6ICdTJyB8ICdBJyB8ICdCJyB8ICdDJyB8ICdGJyB7XG4gICAgY29uc3QgZmluYWxQZW5hbHR5ID1cbiAgICAgIE1hdGguYWJzKHRoaXMuaW5mbGF0aW9uIC0gVEFSR0VUX0lORkxBVElPTikgKiAxMCArXG4gICAgICBNYXRoLmFicyh0aGlzLnVuZW1wbG95bWVudCAtIE5BVFVSQUxfVU5FTVBMT1lNRU5UKSAqIDEwO1xuICAgIGNvbnN0IGNvbXBvc2l0ZSA9IHRoaXMuc2NvcmUgLyAyMiArIHRoaXMuY3JlZGliaWxpdHkgKiAwLjQ1ICsgdGhpcy5zb2Z0TGFuZGluZ1F1YXJ0ZXJzICogNCAtIGZpbmFsUGVuYWx0eTtcbiAgICBpZiAoY29tcG9zaXRlID49IDExNSkgcmV0dXJuICdTJztcbiAgICBpZiAoY29tcG9zaXRlID49IDg4KSByZXR1cm4gJ0EnO1xuICAgIGlmIChjb21wb3NpdGUgPj0gNjIpIHJldHVybiAnQic7XG4gICAgcmV0dXJuICdDJztcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VySGVhcmluZygpOiB2b2lkIHtcbiAgICB0aGlzLmF1dG9QbGF5ID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0SGVhcmluZ1F1YXJ0ZXIgPSB0aGlzLnF1YXJ0ZXI7XG4gICAgdGhpcy5zY3JlZW4gPSAnaGVhcmluZyc7XG4gICAgdGhpcy5hY3RpdmVIZWFyaW5nID0gdGhpcy5idWlsZENvbnRleHR1YWxIZWFyaW5nKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ29udGV4dHVhbEhlYXJpbmcoKTogSGVhcmluZ0V2ZW50IHtcbiAgICBjb25zdCBzdGFuY2UgPSB0aGlzLmNvbXB1dGVDdXJyZW50U3RhbmNlKCk7XG4gICAgaWYgKHRoaXMuaW5mbGF0aW9uID49IDQuMCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQ6ICdoZWFyaW5nX2luZmxhdGlvbicsXG4gICAgICAgIHRpdGxlOiAnUGFybGlhbWVudGFyeSBCYW5raW5nIENvbW1pdHRlZSBcdTIwMTQgSW5mbGF0aW9uIElucXVpcnknLFxuICAgICAgICBjb250ZXh0VGFnOiBgQ1BJIEFUICR7dGhpcy5pbmZsYXRpb24udG9GaXhlZCgxKX0lIChUQVJHRVQgMi4wJSlgLFxuICAgICAgICBjaGFpclF1b3RlOiBgR292ZXJub3IsIGhvdXNlaG9sZCBwdXJjaGFzaW5nIHBvd2VyIGlzIGVyb2RpbmcgYXQgJHt0aGlzLmluZmxhdGlvbi50b0ZpeGVkKDEpfSUgaW5mbGF0aW9uLiBXaHkgaGFzbid0IHRoZSBjb21taXR0ZWUgY3J1c2hlZCB0aGlzIHByaWNlIHN1cmdlIGFscmVhZHk/YCxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaGF3a2lzaCcsXG4gICAgICAgICAgICBsYWJlbDogJ1BsZWRnZSBSZXNvbHV0ZSBUaWdodGVuaW5nJyxcbiAgICAgICAgICAgIHN1YmxhYmVsOiAnQW5jaG9yIGV4cGVjdGF0aW9ucyBmaXJtbHkgdG8gMi4wJSAoQmVzdCBpZiBzdGFuY2UgaXMgY29udHJhY3Rpb25hcnkpJyxcbiAgICAgICAgICAgIGNyZWRpYmlsaXR5RGVsdGE6IHN0YW5jZSA+PSAwLjM1ID8gMTEgOiAtNyxcbiAgICAgICAgICAgIGV4cGVjdGF0aW9uU2hpZnQ6IC0wLjQ1LFxuICAgICAgICAgICAgb3V0Y29tZVRleHQ6XG4gICAgICAgICAgICAgIHN0YW5jZSA+PSAwLjM1XG4gICAgICAgICAgICAgICAgPyAnTWFya2V0cyBhcHBsYXVkIHlvdXIgcmVzb2x2ZS4gWW91ciB0aWdodCBwb2xpY3kgYmFja3MgdXAgeW91ciB3b3JkcyAoKzExIENyZWRpYmlsaXR5KS4nXG4gICAgICAgICAgICAgICAgOiAnTGVnaXNsYXRvcnMgYWNjdXNlIHlvdSBvZiBlbXB0eSBoYXdraXNoIHJoZXRvcmljIHdoaWxlIGtlZXBpbmcgcmF0ZXMgdG9vIGxvb3NlICgtNyBDcmVkaWJpbGl0eSkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnbGFnX3BhdGllbmNlJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2l0ZSBNdWx0aS1RdWFydGVyIFBvbGljeSBMYWdzJyxcbiAgICAgICAgICAgIHN1YmxhYmVsOiAnRXhwbGFpbiB0aGF0IHF1ZXVlZCB0aWdodGVuaW5nIGlzIGFscmVhZHkgbW92aW5nIHRocm91Z2ggdGhlIHBpcGVsaW5lJyxcbiAgICAgICAgICAgIGNyZWRpYmlsaXR5RGVsdGE6IHRoaXMubGFnUXVldWUuc29tZSgobCkgPT4gbC5zdGFuY2UgPiAwLjMpID8gOCA6IC00LFxuICAgICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogLTAuMTUsXG4gICAgICAgICAgICBvdXRjb21lVGV4dDpcbiAgICAgICAgICAgICAgdGhpcy5sYWdRdWV1ZS5zb21lKChsKSA9PiBsLnN0YW5jZSA+IDAuMylcbiAgICAgICAgICAgICAgICA/ICdDb21taXR0ZWUgZWNvbm9taXN0cyB2ZXJpZnkgeW91ciBwaXBlbGluZSB0aWdodGVuaW5nIGFuZCBncmFudCBicmVhdGhpbmcgcm9vbSAoKzggQ3JlZGliaWxpdHkpLidcbiAgICAgICAgICAgICAgICA6ICdTa2VwdGljcyBwb2ludCBvdXQgdGhlcmUgaXMgbGl0dGxlIHRpZ2h0ZW5pbmcgcXVldWVkIGluIHRoZSBwaXBlbGluZSAoLTQgQ3JlZGliaWxpdHkpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Byb3RlY3Rfam9icycsXG4gICAgICAgICAgICBsYWJlbDogJ1ByaW9yaXRpemUgRW1wbG95bWVudCBTdGFiaWxpdHknLFxuICAgICAgICAgICAgc3VibGFiZWw6ICdBcmd1ZSBhZ2FpbnN0IGNyYXNoaW5nIHRoZSBsYWJvciBtYXJrZXQgdG8gY2hhc2UgaW1tZWRpYXRlIGRpc2luZmxhdGlvbicsXG4gICAgICAgICAgICBjcmVkaWJpbGl0eURlbHRhOiB0aGlzLnVuZW1wbG95bWVudCA+IDUuMiA/IDYgOiAtNixcbiAgICAgICAgICAgIGV4cGVjdGF0aW9uU2hpZnQ6IDAuMjUsXG4gICAgICAgICAgICBvdXRjb21lVGV4dDpcbiAgICAgICAgICAgICAgdGhpcy51bmVtcGxveW1lbnQgPiA1LjJcbiAgICAgICAgICAgICAgICA/ICdMYWJvci1kaXN0cmljdCByZXByZXNlbnRhdGl2ZXMgbm9kIGluIHJlbGllZiAoKzYgQ3JlZGliaWxpdHkpLCB0aG91Z2ggaW5mbGF0aW9uIGV4cGVjdGF0aW9ucyBlZGdlIHVwLidcbiAgICAgICAgICAgICAgICA6ICdXaXRoIHVuZW1wbG95bWVudCBzdGlsbCBsb3csIGJvbmQgbWFya2V0cyBmZWFyIHlvdSBhcmUgc29mdCBvbiBpbmZsYXRpb24gKC02IENyZWRpYmlsaXR5KS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9O1xuICAgIH1cblxuICAgIGlmICh0aGlzLnVuZW1wbG95bWVudCA+PSA2LjApIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlkOiAnaGVhcmluZ19qb2JzJyxcbiAgICAgICAgdGl0bGU6ICdQYXJsaWFtZW50YXJ5IE92ZXJzaWdodCBcdTIwMTQgTGFib3IgTWFya2V0IEhlYXJpbmcnLFxuICAgICAgICBjb250ZXh0VGFnOiBgVU5FTVBMT1lNRU5UIEFUICR7dGhpcy51bmVtcGxveW1lbnQudG9GaXhlZCgxKX0lYCxcbiAgICAgICAgY2hhaXJRdW90ZTogYEZhY3RvcmllcyBhcmUgaWRsaW5nIGFuZCB1bmVtcGxveW1lbnQgaGFzIGNsaW1iZWQgdG8gJHt0aGlzLnVuZW1wbG95bWVudC50b0ZpeGVkKDEpfSUuIEFyZSB5b3UgZW5naW5lZXJpbmcgYSByZWNlc3Npb24gZnJvbSB5b3VyIGl2b3J5IGNvbnNvbGU/YCxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZG92aXNoX3Bpdm90JyxcbiAgICAgICAgICAgIGxhYmVsOiAnU2lnbmFsIEFjY29tbW9kYXRpdmUgU3VwcG9ydCcsXG4gICAgICAgICAgICBzdWJsYWJlbDogJ0NvbW1pdCB0byBlYXNpbmcgY3JlZGl0IGNvbmRpdGlvbnMgdG8gcmVzdG9yZSBmdWxsIGVtcGxveW1lbnQnLFxuICAgICAgICAgICAgY3JlZGliaWxpdHlEZWx0YTogc3RhbmNlIDw9IC0wLjI1ID8gMTAgOiAtNSxcbiAgICAgICAgICAgIGV4cGVjdGF0aW9uU2hpZnQ6IDAuMjUsXG4gICAgICAgICAgICBvdXRjb21lVGV4dDpcbiAgICAgICAgICAgICAgc3RhbmNlIDw9IC0wLjI1XG4gICAgICAgICAgICAgICAgPyAnWW91ciBlYXNpbmcgcG9zdHVyZSBhbGlnbnMgd2l0aCB5b3VyIHRlc3RpbW9ueSwgY2FsbWluZyBsYXdtYWtlcnMgKCsxMCBDcmVkaWJpbGl0eSkuJ1xuICAgICAgICAgICAgICAgIDogJ0xhd21ha2VycyBkZW1hbmQgYWN0aW9uLCBub3Qgc3BlZWNoZXMsIHdoaWxlIHBvbGljeSByZW1haW5zIHRpZ2h0ICgtNSBDcmVkaWJpbGl0eSkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZHVhbF9tYW5kYXRlJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIER1YWwtTWFuZGF0ZSBCYWxhbmNlJyxcbiAgICAgICAgICAgIHN1YmxhYmVsOiAnU3RyZXNzIGNhbGlicmF0ZWQgY3V0cyB3aXRob3V0IHJlaWduaXRpbmcgaW5mbGF0aW9uIGV4cGVjdGF0aW9ucycsXG4gICAgICAgICAgICBjcmVkaWJpbGl0eURlbHRhOiA3LFxuICAgICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogLTAuMSxcbiAgICAgICAgICAgIG91dGNvbWVUZXh0OlxuICAgICAgICAgICAgICAnQSBtZWFzdXJlZCwgaW5zdGl0dXRpb25hbCBkZWZlbnNlIGVhcm5zIGJpcGFydGlzYW4gcmVzcGVjdCAoKzcgQ3JlZGliaWxpdHkpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2JsYW1lX3Nob2NrcycsXG4gICAgICAgICAgICBsYWJlbDogJ0F0dHJpYnV0ZSBEb3dudHVybiB0byBFeHRlcm5hbCBTaG9ja3MnLFxuICAgICAgICAgICAgc3VibGFiZWw6ICdJbnNpc3QgbW9uZXRhcnkgdG9vbHMgY2Fubm90IG9mZnNldCByZWFsLXNlY3RvciBkaXNydXB0aW9ucyBvdmVybmlnaHQnLFxuICAgICAgICAgICAgY3JlZGliaWxpdHlEZWx0YTogdGhpcy5hY3RpdmVTaG9jayA/IDUgOiAtOCxcbiAgICAgICAgICAgIGV4cGVjdGF0aW9uU2hpZnQ6IDAsXG4gICAgICAgICAgICBvdXRjb21lVGV4dDogdGhpcy5hY3RpdmVTaG9ja1xuICAgICAgICAgICAgICA/ICdUaGUgY29tbWl0dGVlIGFjY2VwdHMgdGhhdCByZWNlbnQgZXh0ZXJuYWwgc2hvY2tzIGNvbXBvdW5kZWQgdGhlIHNsb3dkb3duICgrNSBDcmVkaWJpbGl0eSkuJ1xuICAgICAgICAgICAgICA6ICdXaXRob3V0IGEgY2xlYXIgZXh0ZXJuYWwgc2hvY2ssIHRoZSBkZWZlbnNlIHNvdW5kcyBldmFzaXZlICgtOCBDcmVkaWJpbGl0eSkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy52b2xhdGlsaXR5ID49IDEuMikge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQ6ICdoZWFyaW5nX3doaXBzYXcnLFxuICAgICAgICB0aXRsZTogJ0VtZXJnZW5jeSBNb25ldGFyeSBTdGFiaWxpdHkgUmV2aWV3JyxcbiAgICAgICAgY29udGV4dFRhZzogJ01BUktFVCBWT0xBVElMSVRZIEFMRVJUJyxcbiAgICAgICAgY2hhaXJRdW90ZTpcbiAgICAgICAgICAnQm9uZCBkZXNrcyBhcmUgcmVlbGluZyBmcm9tIGFicnVwdCByYXRlIHJldmVyc2FscyBhdCB5b3VyIGhlbG0uIEJ1c2luZXNzZXMgY2Fubm90IHBsYW4gY2FwaXRhbCBpbnZlc3RtZW50IHdoZW4gcG9saWN5IHdoaXBzYXdzIGV2ZXJ5IHF1YXJ0ZXIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnZ3JhZHVhbGlzbScsXG4gICAgICAgICAgICBsYWJlbDogJ0NvbW1pdCB0byBHcmFkdWFsIDI1YnAgQWRqdXN0bWVudHMnLFxuICAgICAgICAgICAgc3VibGFiZWw6ICdSZXN0b3JlIHByZWRpY3RhYmlsaXR5IGFuZCBzbW9vdGggZm9yd2FyZCBndWlkYW5jZScsXG4gICAgICAgICAgICBjcmVkaWJpbGl0eURlbHRhOiA5LFxuICAgICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogLTAuMTUsXG4gICAgICAgICAgICBvdXRjb21lVGV4dDpcbiAgICAgICAgICAgICAgJ0JvbmQgeWllbGRzIHN0YWJpbGl6ZSBpbW1lZGlhdGVseSBvbiB5b3VyIHBsZWRnZSBvZiBzdGVhZHkgY2FsaWJyYXRpb24gKCs5IENyZWRpYmlsaXR5KS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhZ2lsaXR5JyxcbiAgICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIE5pbWJsZSBEYXRhLURlcGVuZGVudCBQaXZvdHMnLFxuICAgICAgICAgICAgc3VibGFiZWw6ICdBcmd1ZSBmYXN0IGNvbmRpdGlvbnMgcmVxdWlyZSBib2xkIHN0ZWVyaW5nJyxcbiAgICAgICAgICAgIGNyZWRpYmlsaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogMC4xLFxuICAgICAgICAgICAgb3V0Y29tZVRleHQ6XG4gICAgICAgICAgICAgICdBbmFseXN0cyByZW1haW4gd2FyeSBvZiBmdXJ0aGVyIHN1ZGRlbiByYXRlIHN3aW5ncyAoLTQgQ3JlZGliaWxpdHkpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3RyYW5zcGFyZW5jeScsXG4gICAgICAgICAgICBsYWJlbDogJ1B1Ymxpc2ggRnVsbCBMYWctUGlwZWxpbmUgRm9yZWNhc3RzJyxcbiAgICAgICAgICAgIHN1YmxhYmVsOiAnT3BlbiB0aGUgY29tbWl0dGVlXHUyMDE5cyBpbnRlcm5hbCBxdWFydGVybHkgcHJvamVjdGlvbnMgdG8gdGhlIHB1YmxpYycsXG4gICAgICAgICAgICBjcmVkaWJpbGl0eURlbHRhOiA3LFxuICAgICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogLTAuMSxcbiAgICAgICAgICAgIG91dGNvbWVUZXh0OlxuICAgICAgICAgICAgICAnR3JlYXRlciB0cmFuc3BhcmVuY3kgcmVidWlsZHMgaW5zdGl0dXRpb25hbCB0cnVzdCBhY3Jvc3MgbWFya2V0cyAoKzcgQ3JlZGliaWxpdHkpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnaGVhcmluZ19taWR0ZXJtJyxcbiAgICAgIHRpdGxlOiAnU2VtaS1Bbm51YWwgTW9uZXRhcnkgUG9saWN5IFJlcG9ydCcsXG4gICAgICBjb250ZXh0VGFnOiBgUSR7KCh0aGlzLnF1YXJ0ZXIgLSAxKSAlIDQpICsgMX0gXHUwMEI3IFlFQVIgJHtNYXRoLmZsb29yKCh0aGlzLnF1YXJ0ZXIgLSAxKSAvIDQpICsgMX1gLFxuICAgICAgY2hhaXJRdW90ZTogYEluZmxhdGlvbiBzdGFuZHMgYXQgJHt0aGlzLmluZmxhdGlvbi50b0ZpeGVkKDEpfSUgYW5kIHVuZW1wbG95bWVudCBhdCAke3RoaXMudW5lbXBsb3ltZW50LnRvRml4ZWQoMSl9JS4gSG93IGRvIHlvdSBqdXN0aWZ5IHRoZSBjb21taXR0ZWUncyBjdXJyZW50IHBvbGljeSBzdGFuY2UgdG8gUGFybGlhbWVudD9gLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdpbmRlcGVuZGVuY2UnLFxuICAgICAgICAgIGxhYmVsOiAnUmVhZmZpcm0gSW5kZXBlbmRlbnQgTWFuZGF0ZScsXG4gICAgICAgICAgc3VibGFiZWw6ICdLZWVwIG1vbmV0YXJ5IGxldmVycyBpbnN1bGF0ZWQgZnJvbSBzaG9ydC10ZXJtIHBvbGl0aWNhbCBjeWNsZXMnLFxuICAgICAgICAgIGNyZWRpYmlsaXR5RGVsdGE6IDgsXG4gICAgICAgICAgZXhwZWN0YXRpb25TaGlmdDogLTAuMSxcbiAgICAgICAgICBvdXRjb21lVGV4dDpcbiAgICAgICAgICAgICdJbnZlc3RvcnMgcmV3YXJkIHlvdXIgZmlybSBkZWZlbnNlIG9mIGNlbnRyYWwgYmFuayBpbmRlcGVuZGVuY2UgKCs4IENyZWRpYmlsaXR5KS4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdzb2Z0X2xhbmRpbmcnLFxuICAgICAgICAgIGxhYmVsOiAnSGlnaGxpZ2h0IFNvZnQtTGFuZGluZyBUcmFqZWN0b3J5JyxcbiAgICAgICAgICBzdWJsYWJlbDogJ1BvaW50IHRvIGJhbGFuY2VkIGluZmxhdGlvbiBhbmQgZW1wbG95bWVudCBjYWxpYnJhdGlvbicsXG4gICAgICAgICAgY3JlZGliaWxpdHlEZWx0YTpcbiAgICAgICAgICAgIE1hdGguYWJzKHRoaXMuaW5mbGF0aW9uIC0gVEFSR0VUX0lORkxBVElPTikgPD0gMS4wICYmXG4gICAgICAgICAgICBNYXRoLmFicyh0aGlzLnVuZW1wbG95bWVudCAtIE5BVFVSQUxfVU5FTVBMT1lNRU5UKSA8PSAxLjFcbiAgICAgICAgICAgICAgPyAxMVxuICAgICAgICAgICAgICA6IC0zLFxuICAgICAgICAgIGV4cGVjdGF0aW9uU2hpZnQ6IC0wLjEsXG4gICAgICAgICAgb3V0Y29tZVRleHQ6XG4gICAgICAgICAgICBNYXRoLmFicyh0aGlzLmluZmxhdGlvbiAtIFRBUkdFVF9JTkZMQVRJT04pIDw9IDEuMCAmJlxuICAgICAgICAgICAgTWF0aC5hYnModGhpcy51bmVtcGxveW1lbnQgLSBOQVRVUkFMX1VORU1QTE9ZTUVOVCkgPD0gMS4xXG4gICAgICAgICAgICAgID8gJ1RoZSBudW1iZXJzIHNwZWFrIGZvciB0aGVtc2VsdmVzXHUyMDE0dGhlIGNoYW1iZXIgYXBwbGF1ZHMgeW91ciBzdGVhZHkgaGVsbSAoKzExIENyZWRpYmlsaXR5KS4nXG4gICAgICAgICAgICAgIDogJ0xhd21ha2VycyBub3RlIHRoZSBlY29ub215IGlzIHN0aWxsIG5vdGljZWFibHkgb2ZmLXRhcmdldCAoLTMgQ3JlZGliaWxpdHkpLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NhdXRpb3VzX3dhdGNoJyxcbiAgICAgICAgICBsYWJlbDogJ1NpZ25hbCBWaWdpbGFuY2UgQWdhaW5zdCBTaG9ja3MnLFxuICAgICAgICAgIHN1YmxhYmVsOiAnS2VlcCBhbGwgdGhyZWUgdG9vbHNcdTIwMTRyYXRlcywgYm9uZHMsIGFuZCByZXNlcnZlc1x1MjAxNGF0IHRoZSByZWFkeScsXG4gICAgICAgICAgY3JlZGliaWxpdHlEZWx0YTogNSxcbiAgICAgICAgICBleHBlY3RhdGlvblNoaWZ0OiAwLFxuICAgICAgICAgIG91dGNvbWVUZXh0OlxuICAgICAgICAgICAgJ0EgcHJ1ZGVudCwgZGlzY2lwbGluZWQgYnJpZWZpbmcga2VlcHMgbWFya2V0cyBjYWxtICgrNSBDcmVkaWJpbGl0eSkuJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNvbHZlSGVhcmluZ09wdGlvbihvcHRpb25JZDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdoZWFyaW5nJyB8fCAhdGhpcy5hY3RpdmVIZWFyaW5nKSByZXR1cm4gJyc7XG4gICAgY29uc3Qgb3B0ID0gdGhpcy5hY3RpdmVIZWFyaW5nLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gb3B0aW9uSWQpO1xuICAgIGlmICghb3B0KSByZXR1cm4gJyc7XG5cbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gY2xhbXAodGhpcy5jcmVkaWJpbGl0eSArIG9wdC5jcmVkaWJpbGl0eURlbHRhLCAwLCAxMDApO1xuICAgIHRoaXMuaW5mbGF0aW9uRXhwZWN0YXRpb25zID0gY2xhbXAoXG4gICAgICB0aGlzLmluZmxhdGlvbkV4cGVjdGF0aW9ucyArIG9wdC5leHBlY3RhdGlvblNoaWZ0LFxuICAgICAgLTEuMCxcbiAgICAgIDEwLjBcbiAgICApO1xuICAgIHRoaXMuaGVhcmluZ0ZlZWRiYWNrID0gb3B0Lm91dGNvbWVUZXh0O1xuICAgIHRoaXMuYWN0aXZlSGVhcmluZyA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBpZiAodGhpcy5jcmVkaWJpbGl0eSA8PSAyMiAmJiB0aGlzLnF1YXJ0ZXIgPj0gdGhpcy52b3RlQ29vbGRvd25VbnRpbCkge1xuICAgICAgdGhpcy50cmlnZ2VyRW1lcmdlbmN5Vm90ZSgpO1xuICAgIH1cbiAgICByZXR1cm4gb3B0Lm91dGNvbWVUZXh0O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJFbWVyZ2VuY3lWb3RlKCk6IHZvaWQge1xuICAgIHRoaXMuYXV0b1BsYXkgPSBmYWxzZTtcbiAgICB0aGlzLnNjcmVlbiA9ICd2b3RlJztcbiAgICAvLyBCYXNlIEFZRSB2b3RlcyAoZm9yIHN0cmlwcGluZyBpbmRlcGVuZGVuY2UpIGRlcGVuZCBvbiBob3cgbG93IGNyZWRpYmlsaXR5IGlzIGFuZCBlY29ub21pYyBwYWluXG4gICAgY29uc3QgcGFpbiA9XG4gICAgICBNYXRoLmFicyh0aGlzLmluZmxhdGlvbiAtIFRBUkdFVF9JTkZMQVRJT04pICogNC41ICtcbiAgICAgIE1hdGguYWJzKHRoaXMudW5lbXBsb3ltZW50IC0gTkFUVVJBTF9VTkVNUExPWU1FTlQpICogNC4yO1xuICAgIGNvbnN0IGJhc2VBeWUgPSBNYXRoLnJvdW5kKGNsYW1wKDYyIC0gdGhpcy5jcmVkaWJpbGl0eSAqIDAuNTUgKyBwYWluICogMC42NSArIHRoaXMuc3Vydml2ZWRWb3RlcyAqIDQsIDM4LCA3NikpO1xuXG4gICAgdGhpcy52b3RlID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgcGhhc2U6ICd0ZXN0aW1vbnknLFxuICAgICAgYXllVm90ZXM6IDAsXG4gICAgICBuYXlWb3RlczogMCxcbiAgICAgIHRhcmdldEF5ZTogYmFzZUF5ZSxcbiAgICAgIHRhcmdldE5heTogMTAwIC0gYmFzZUF5ZSxcbiAgICAgIHRvdGFsU2VhdHM6IDEwMCxcbiAgICAgIHJlYXNvbjogYENyZWRpYmlsaXR5IGZlbGwgdG8gJHtNYXRoLnJvdW5kKHRoaXMuY3JlZGliaWxpdHkpfSUgYW1pZCBwcm9sb25nZWQgZWNvbm9taWMgZHJpZnQuIFBhcmxpYW1lbnQgaGFzIGNhbGxlZCBhbiBlbWVyZ2VuY3kgZmxvb3Igdm90ZSB0byBzdHJpcCBDZW50cmFsIEJhbmsgSW5kZXBlbmRlbmNlLmAsXG4gICAgICB0ZXN0aW1vbnlPcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NvbnN0aXR1dGlvbmFsX2RlZmVuc2UnLFxuICAgICAgICAgIGxhYmVsOiAnSW52b2tlIE1vbmV0YXJ5IEluZGVwZW5kZW5jZSBDaGFydGVyJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ1dhcm4gdGhhdCBwb2xpdGljaXplZCBpbnRlcmVzdCByYXRlcyBpZ25pdGUgcnVuYXdheSBpbmZsYXRpb24nLFxuICAgICAgICAgIG5heUJvbnVzOiB0aGlzLmluZmxhdGlvbiA+PSAzLjIgPyAxMiA6IDYsXG4gICAgICAgICAgb3V0Y29tZVRleHQ6ICdNb2RlcmF0ZSBmaXNjYWwgY29uc2VydmF0aXZlcyByYWxseSBiZWhpbmQgaW5zdGl0dXRpb25hbCBpbmRlcGVuZGVuY2UuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYmluZF90YXJnZXQnLFxuICAgICAgICAgIGxhYmVsOiAnUGxlZGdlIFN0cmljdCBQb2xpY3kgUnVsZSBBY2NvdW50YWJpbGl0eScsXG4gICAgICAgICAgc3VibGFiZWw6ICdBZ3JlZSB0byB0cmFuc3BhcmVudCBxdWFydGVybHkgdGFyZ2V0IHJldmlld3Mgd2hpbGUga2VlcGluZyByYXRlIGF1dGhvcml0eScsXG4gICAgICAgICAgbmF5Qm9udXM6IDksXG4gICAgICAgICAgb3V0Y29tZVRleHQ6ICdTd2luZy1zZWF0IGxlZ2lzbGF0b3JzIGFwcHJlY2lhdGUgeW91ciB0cmFuc3BhcmVudCBhY2NvdW50YWJpbGl0eSBwbGVkZ2UuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbWFya2V0X3dhcm5pbmcnLFxuICAgICAgICAgIGxhYmVsOiAnV2FybiBvZiBJbW1lZGlhdGUgQm9uZC1NYXJrZXQgU2VsbG9mZicsXG4gICAgICAgICAgc3VibGFiZWw6ICdQcmVzZW50IFRyZWFzdXJ5IHlpZWxkLXNwaWtlIHByb2plY3Rpb25zIGlmIGluZGVwZW5kZW5jZSBpcyByZXZva2VkJyxcbiAgICAgICAgICBuYXlCb251czogdGhpcy5jcmVkaWJpbGl0eSA+PSAxOCA/IDExIDogNCxcbiAgICAgICAgICBvdXRjb21lVGV4dDogJ0ZpbmFuY2UgY29tbWl0dGVlIG1lbWJlcnMgaGVzaXRhdGUgYXMgYm9uZC15aWVsZCBjaGFydHMgY2lyY3VsYXRlIHRoZSBjaGFtYmVyLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgc2VsZWN0ZWRPdXRjb21lOiAnJyxcbiAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFZvdGVSb2xsQ2FsbCh0ZXN0aW1vbnlJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnZvdGUgfHwgdGhpcy52b3RlLnBoYXNlICE9PSAndGVzdGltb255JykgcmV0dXJuO1xuICAgIGNvbnN0IG9wdCA9IHRoaXMudm90ZS50ZXN0aW1vbnlPcHRpb25zLmZpbmQoKG8pID0+IG8uaWQgPT09IHRlc3RpbW9ueUlkKTtcbiAgICBjb25zdCBib251cyA9IG9wdCA/IG9wdC5uYXlCb251cyA6IDU7XG4gICAgY29uc3QgZmluYWxBeWUgPSBjbGFtcCh0aGlzLnZvdGUudGFyZ2V0QXllIC0gYm9udXMsIDI2LCA3OCk7XG4gICAgdGhpcy52b3RlLnRhcmdldEF5ZSA9IGZpbmFsQXllO1xuICAgIHRoaXMudm90ZS50YXJnZXROYXkgPSAxMDAgLSBmaW5hbEF5ZTtcbiAgICB0aGlzLnZvdGUuc2VsZWN0ZWRPdXRjb21lID0gb3B0ID8gb3B0Lm91dGNvbWVUZXh0IDogJyc7XG4gICAgdGhpcy52b3RlLnBoYXNlID0gJ2NvdW50aW5nJztcbiAgICB0aGlzLnZvdGUuYXllVm90ZXMgPSAwO1xuICAgIHRoaXMudm90ZS5uYXlWb3RlcyA9IDA7XG4gIH1cblxuICAvKiogU3RlcCB0aGUgYW5pbWF0ZWQgdm90ZSByb2xsLWNhbGwgdGFsbHkuIFJldHVybnMgdHJ1ZSB3aGVuIGEgdGljayBvY2N1cnJlZC4gKi9cbiAgcHVibGljIHN0ZXBWb3RlVGFsbHkoc3RlcENvdW50ID0gMik6IHsgdGlja2VkOiBib29sZWFuOyBmaW5pc2hlZDogYm9vbGVhbjsgcGFzc2VkOiBib29sZWFuIH0ge1xuICAgIGlmICghdGhpcy52b3RlIHx8IHRoaXMudm90ZS5waGFzZSAhPT0gJ2NvdW50aW5nJykge1xuICAgICAgcmV0dXJuIHsgdGlja2VkOiBmYWxzZSwgZmluaXNoZWQ6IGZhbHNlLCBwYXNzZWQ6IGZhbHNlIH07XG4gICAgfVxuICAgIGxldCB0aWNrZWQgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCByZW1BeWUgPSB0aGlzLnZvdGUudGFyZ2V0QXllIC0gdGhpcy52b3RlLmF5ZVZvdGVzO1xuICAgICAgY29uc3QgcmVtTmF5ID0gdGhpcy52b3RlLnRhcmdldE5heSAtIHRoaXMudm90ZS5uYXlWb3RlcztcbiAgICAgIGlmIChyZW1BeWUgPD0gMCAmJiByZW1OYXkgPD0gMCkgYnJlYWs7XG4gICAgICB0aWNrZWQgPSB0cnVlO1xuICAgICAgY29uc3QgcGlja0F5ZSA9IHRoaXMucm5nKCkgPCByZW1BeWUgLyAocmVtQXllICsgcmVtTmF5KTtcbiAgICAgIGlmIChwaWNrQXllICYmIHJlbUF5ZSA+IDApIHRoaXMudm90ZS5heWVWb3RlcyArPSAxO1xuICAgICAgZWxzZSBpZiAocmVtTmF5ID4gMCkgdGhpcy52b3RlLm5heVZvdGVzICs9IDE7XG4gICAgICBlbHNlIGlmIChyZW1BeWUgPiAwKSB0aGlzLnZvdGUuYXllVm90ZXMgKz0gMTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy52b3RlLmF5ZVZvdGVzID49IHRoaXMudm90ZS50YXJnZXRBeWUgJiYgdGhpcy52b3RlLm5heVZvdGVzID49IHRoaXMudm90ZS50YXJnZXROYXkpIHtcbiAgICAgIHRoaXMudm90ZS5waGFzZSA9ICdyZXNvbHZlZCc7XG4gICAgICB0aGlzLnZvdGUucGFzc2VkID0gdGhpcy52b3RlLmF5ZVZvdGVzID49IDUxO1xuICAgICAgcmV0dXJuIHsgdGlja2VkLCBmaW5pc2hlZDogdHJ1ZSwgcGFzc2VkOiB0aGlzLnZvdGUucGFzc2VkIH07XG4gICAgfVxuICAgIHJldHVybiB7IHRpY2tlZCwgZmluaXNoZWQ6IGZhbHNlLCBwYXNzZWQ6IGZhbHNlIH07XG4gIH1cblxuICBwdWJsaWMgZmluYWxpemVWb3RlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy52b3RlIHx8IHRoaXMudm90ZS5waGFzZSAhPT0gJ3Jlc29sdmVkJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnZvdGUucGFzc2VkKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmVuZFJlYXNvbiA9IGBMb3NzIG9mIEluZGVwZW5kZW5jZSAoJHt0aGlzLnZvdGUuYXllVm90ZXN9IEFZRSBcdTIwMTMgJHt0aGlzLnZvdGUubmF5Vm90ZXN9IE5BWSk6IFBhcmxpYW1lbnQgcGFzc2VkIHRoZSBFbWVyZ2VuY3kgT3ZlcnNpZ2h0IEFjdCwgc3RyaXBwaW5nIHRoZSBDZW50cmFsIEJhbmsgb2YgaW5kZXBlbmRlbnQgcmF0ZS1zZXR0aW5nIGF1dGhvcml0eS5gO1xuICAgICAgdGhpcy5ncmFkZSA9ICdGJztcbiAgICAgIHRoaXMudm90ZSA9IG51bGw7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3Vydml2ZWRWb3RlcyArPSAxO1xuICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KHRoaXMuY3JlZGliaWxpdHksIDM4KTtcbiAgICAgIHRoaXMudm90ZUNvb2xkb3duVW50aWwgPSB0aGlzLnF1YXJ0ZXIgKyA0O1xuICAgICAgdGhpcy5oZWFyaW5nRmVlZGJhY2sgPSBgSW5kZXBlbmRlbmNlIFJldGFpbmVkICgke3RoaXMudm90ZS5uYXlWb3Rlc30gTkFZIFx1MjAxMyAke3RoaXMudm90ZS5heWVWb3Rlc30gQVlFKS4gU3RhYmlsaXplIHRoZSBlY29ub215IGltbWVkaWF0ZWx5IWA7XG4gICAgICB0aGlzLnZvdGUgPSBudWxsO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICB9XG5cbiAgLyoqIEZvcndhcmQgNC1xdWFydGVyIGRldGVybWluaXN0aWMgcHJvamVjdGlvbiBhc3N1bWluZyBjdXJyZW50IGxldmVycyBob2xkICovXG4gIHB1YmxpYyBjb21wdXRlUHJvamVjdGlvbnMoKTogUHJvamVjdGlvblBvaW50W10ge1xuICAgIGNvbnN0IHB0czogUHJvamVjdGlvblBvaW50W10gPSBbXTtcbiAgICBsZXQgaW5mbCA9IHRoaXMuaW5mbGF0aW9uO1xuICAgIGxldCB1bmVtcCA9IHRoaXMudW5lbXBsb3ltZW50O1xuICAgIGxldCBnZHAgPSB0aGlzLmdkcEdyb3d0aDtcbiAgICBsZXQgZXhwID0gdGhpcy5pbmZsYXRpb25FeHBlY3RhdGlvbnM7XG4gICAgY29uc3QgcXVldWUgPSB0aGlzLmxhZ1F1ZXVlLm1hcCgocSkgPT4gKHsgLi4ucSB9KSk7XG4gICAgY29uc3QgY3VyU3RhbmNlID0gdGhpcy5jb21wdXRlQ3VycmVudFN0YW5jZSgpO1xuXG4gICAgZm9yIChsZXQgc3RlcCA9IDE7IHN0ZXAgPD0gNDsgc3RlcCsrKSB7XG4gICAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgcXVldWUpIGl0ZW0ucXVhcnRlcnNMZWZ0IC09IDE7XG4gICAgICBjb25zdCBhcnJpdmluZyA9IHF1ZXVlLmZpbHRlcigoaSkgPT4gaS5xdWFydGVyc0xlZnQgPD0gMCk7XG4gICAgICBjb25zdCBhY3RpdmUgPSBxdWV1ZS5maWx0ZXIoKGkpID0+IGkucXVhcnRlcnNMZWZ0ID4gMCk7XG4gICAgICBhY3RpdmUucHVzaCh7IHN0YW5jZTogY3VyU3RhbmNlLCBxdWFydGVyc0xlZnQ6IDQsIGxhYmVsOiAnJyB9KTtcbiAgICAgIHF1ZXVlLmxlbmd0aCA9IDA7XG4gICAgICBxdWV1ZS5wdXNoKC4uLmFjdGl2ZSk7XG5cbiAgICAgIGNvbnN0IGF0ID0gKHFsOiBudW1iZXIpID0+IHF1ZXVlLmZpbmQoKGkpID0+IGkucXVhcnRlcnNMZWZ0ID09PSBxbCk/LnN0YW5jZSA/PyBjdXJTdGFuY2U7XG4gICAgICBjb25zdCBsYWcxID0gYXQoMyk7XG4gICAgICBjb25zdCBsYWcyID0gYXQoMik7XG4gICAgICBjb25zdCBsYWczID0gYXQoMSk7XG4gICAgICBjb25zdCBsYWc0ID0gYXJyaXZpbmdbMF0/LnN0YW5jZSA/PyBsYWczO1xuXG4gICAgICBjb25zdCBnZHBJbXAgPSAwLjI1ICogY3VyU3RhbmNlICsgMC40NSAqIGxhZzEgKyAwLjIgKiBsYWcyICsgMC4xICogbGFnMztcbiAgICAgIGNvbnN0IHVuZW1wSW1wID0gMC4xICogbGFnMSArIDAuNCAqIGxhZzIgKyAwLjM1ICogbGFnMyArIDAuMTUgKiBsYWc0O1xuICAgICAgY29uc3QgaW5mbEltcCA9IDAuMDUgKiBsYWcxICsgMC4yNSAqIGxhZzIgKyAwLjQ1ICogbGFnMyArIDAuMjUgKiBsYWc0O1xuXG4gICAgICBnZHAgPSBjbGFtcChnZHAgKiAwLjQ1ICsgKFBPVEVOVElBTF9HRFAgLSBnZHBJbXAgKiAwLjk1KSAqIDAuNTUsIC04LCA5KTtcbiAgICAgIHVuZW1wID0gY2xhbXAoXG4gICAgICAgIHVuZW1wICsgKFBPVEVOVElBTF9HRFAgLSBnZHApICogMC4yOCArIHVuZW1wSW1wICogMC4zMiArIChOQVRVUkFMX1VORU1QTE9ZTUVOVCAtIHVuZW1wKSAqIDAuMTIsXG4gICAgICAgIDEuOCxcbiAgICAgICAgMTVcbiAgICAgICk7XG4gICAgICBjb25zdCBhbmNob3IgPSBjbGFtcCh0aGlzLmNyZWRpYmlsaXR5IC8gMTAwLCAwLjIsIDAuOTIpO1xuICAgICAgZXhwID0gZXhwICogMC42ICsgKFRBUkdFVF9JTkZMQVRJT04gKiBhbmNob3IgKyBpbmZsICogKDEgLSBhbmNob3IpKSAqIDAuNDtcbiAgICAgIGluZmwgPSBjbGFtcChcbiAgICAgICAgaW5mbCAqIDAuNTIgKyBleHAgKiAwLjQ4ICsgKE5BVFVSQUxfVU5FTVBMT1lNRU5UIC0gdW5lbXApICogMC4zOCAtIGluZmxJbXAgKiAwLjU1LFxuICAgICAgICAtNCxcbiAgICAgICAgMTMuNVxuICAgICAgKTtcblxuICAgICAgcHRzLnB1c2goe1xuICAgICAgICBxdWFydGVyOiB0aGlzLnF1YXJ0ZXIgKyBzdGVwLFxuICAgICAgICBpbmZsYXRpb246IHJvdW5kMihpbmZsKSxcbiAgICAgICAgdW5lbXBsb3ltZW50OiByb3VuZDIodW5lbXApLFxuICAgICAgICBwb2xpY3lSYXRlOiB0aGlzLnBvbGljeVJhdGUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHB0cztcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBFY29ub215U25hcHNob3Qge1xuICAgIGNvbnN0IG5ldFN0YW5jZSA9IHRoaXMuY29tcHV0ZUN1cnJlbnRTdGFuY2UoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHF1YXJ0ZXI6IHRoaXMucXVhcnRlcixcbiAgICAgIG1heFRlcm1RdWFydGVyczogdGhpcy5tYXhUZXJtUXVhcnRlcnMsXG4gICAgICBlbmRsZXNzTW9kZTogdGhpcy5lbmRsZXNzTW9kZSxcbiAgICAgIGF1dG9QbGF5OiB0aGlzLmF1dG9QbGF5LFxuICAgICAgcG9saWN5UmF0ZTogdGhpcy5wb2xpY3lSYXRlLFxuICAgICAgYm9uZE9wczogdGhpcy5ib25kT3BzLFxuICAgICAgcmVzZXJ2ZVJhdGlvOiB0aGlzLnJlc2VydmVSYXRpbyxcbiAgICAgIGluZmxhdGlvbjogcm91bmQyKHRoaXMuaW5mbGF0aW9uKSxcbiAgICAgIHVuZW1wbG95bWVudDogcm91bmQyKHRoaXMudW5lbXBsb3ltZW50KSxcbiAgICAgIGdkcEdyb3d0aDogcm91bmQyKHRoaXMuZ2RwR3Jvd3RoKSxcbiAgICAgIGNyZWRpYmlsaXR5OiBNYXRoLnJvdW5kKHRoaXMuY3JlZGliaWxpdHkpLFxuICAgICAgaW5mbGF0aW9uRXhwZWN0YXRpb25zOiByb3VuZDIodGhpcy5pbmZsYXRpb25FeHBlY3RhdGlvbnMpLFxuICAgICAgdm9sYXRpbGl0eTogcm91bmQyKHRoaXMudm9sYXRpbGl0eSksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBzb2Z0TGFuZGluZ1F1YXJ0ZXJzOiB0aGlzLnNvZnRMYW5kaW5nUXVhcnRlcnMsXG4gICAgICBzb2Z0TGFuZGluZ1N0cmVhazogdGhpcy5zb2Z0TGFuZGluZ1N0cmVhayxcbiAgICAgIGxhZ1F1ZXVlOiB0aGlzLmxhZ1F1ZXVlLm1hcCgoaSkgPT4gKHsgLi4uaSB9KSksXG4gICAgICBoaXN0b3J5OiB0aGlzLmhpc3RvcnkubWFwKChoKSA9PiAoeyAuLi5oIH0pKSxcbiAgICAgIHByb2plY3Rpb25zOiB0aGlzLmNvbXB1dGVQcm9qZWN0aW9ucygpLFxuICAgICAgYWN0aXZlU2hvY2s6IHRoaXMuYWN0aXZlU2hvY2sgPyB7IC4uLnRoaXMuYWN0aXZlU2hvY2sgfSA6IG51bGwsXG4gICAgICBhY3RpdmVIZWFyaW5nOiB0aGlzLmFjdGl2ZUhlYXJpbmcgPyB7IC4uLnRoaXMuYWN0aXZlSGVhcmluZyB9IDogbnVsbCxcbiAgICAgIGhlYXJpbmdGZWVkYmFjazogdGhpcy5oZWFyaW5nRmVlZGJhY2ssXG4gICAgICB2b3RlOiB0aGlzLnZvdGUgPyB7IC4uLnRoaXMudm90ZSB9IDogbnVsbCxcbiAgICAgIGVuZFJlYXNvbjogdGhpcy5lbmRSZWFzb24sXG4gICAgICBncmFkZTogdGhpcy5ncmFkZSxcbiAgICAgIHN0YW5jZUxhYmVsOiB0aGlzLmdldFN0YW5jZUxhYmVsKG5ldFN0YW5jZSksXG4gICAgICBuZXRTdGFuY2UsXG4gICAgfTtcbiAgfVxufVxuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIGxvOiBudW1iZXIsIGhpOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCB2KSk7XG59XG5cbmZ1bmN0aW9uIHJvdW5kMih2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5yb3VuZCh2ICogMTAwKSAvIDEwMDtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdsZXZlcidcbiAgfCAndGljaydcbiAgfCAnYm9uZCdcbiAgfCAncXVhcnRlcidcbiAgfCAnc2hvY2snXG4gIHwgJ2dhdmVsJ1xuICB8ICd2b3RlVGljaydcbiAgfCAndmljdG9yeSdcbiAgfCAnZ2FtZW92ZXInO1xuXG5jb25zdCBBVURJT19NQU5JRkVTVDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jaGFtYmVyLm1wMycsXG4gIGxldmVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9sZXZlcl9jbGljay53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXVnZV90aWNrLndhdicsXG4gIGJvbmQ6ICdhc3NldHMvYXVkaW8vc2Z4X2JvbmRfc2hpZnQud2F2JyxcbiAgcXVhcnRlcjogJ2Fzc2V0cy9hdWRpby9zZnhfcXVhcnRlci53YXYnLFxuICBzaG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfc2hvY2sud2F2JyxcbiAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vc2Z4X2dhdmVsLndhdicsXG4gIHZvdGVUaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF92b3RlX3RpY2sud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxuICBnYW1lb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZ2FtZW92ZXIud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2R1YWxfbWFuZGF0ZV9oZWxtX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZChBVURJT19NQU5JRkVTVCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3Mgb3IgcmVzdHJpY3RlZCBjb250ZXh0c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC43MixcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDMsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgRWNvbm9teVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvd1BhcnRpY2xlIHtcbiAgdDogbnVtYmVyOyAvLyAwLi4xIGFsb25nIGNvbmR1aXRcbiAgc3BlZWQ6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBvZmZzZXRZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCYXlSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ29uc29sZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ1Nwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbWJsZW1TcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNwb3RsaWdodEdmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBEeW5hbWljIHRleHQgbGFiZWxzIG1hbmFnZWQgaW4gY2FudmFzIGZvciBjcmlzcCBnYXVnZSAmIGNoYXJ0IHRlbGVtZXRyeVxuICBwcml2YXRlIGxhYmVsUG9vbDogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0gbmV3IE1hcCgpO1xuXG4gIHByaXZhdGUgc25hcHNob3Q6IEVjb25vbXlTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG9uVGlja0NhbGxiYWNrOiAoKGR0U2Vjb25kczogbnVtYmVyKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFNtb290aCBzcHJpbmctZGFtcGVkIHZpc3VhbCBzdGF0ZVxuICBwcml2YXRlIGRpc3BJbmZsYXRpb24gPSAzLjU7XG4gIHByaXZhdGUgZGlzcFVuZW1wbG95bWVudCA9IDQuMTtcbiAgcHJpdmF0ZSBkaXNwRm9yZWNhc3RJbmZsID0gMy41O1xuICBwcml2YXRlIGRpc3BGb3JlY2FzdFVuZW1wID0gNC4xO1xuICBwcml2YXRlIGRpc3BSZXNlcnZlID0gMTA7XG4gIHByaXZhdGUgc3BvdGxpZ2h0QWxwaGEgPSAwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIHByaXZhdGUgcGFydGljbGVzOiBGbG93UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGJheVJlY3Q6IEJheVJlY3QgPSB7IHg6IDI0LCB5OiA2NCwgdzogMTIzMiwgaDogNDgwIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDb25zb2xlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRDYWxsYmFja3MoXG4gICAgZ2V0U25hcHNob3Q6ICgpID0+IEVjb25vbXlTbmFwc2hvdCxcbiAgICBvblRpY2s6IChkdFNlY29uZHM6IG51bWJlcikgPT4gdm9pZFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNuYXBzaG90ID0gZ2V0U25hcHNob3QoKTtcbiAgICB0aGlzLm9uVGlja0NhbGxiYWNrID0gb25UaWNrO1xuICB9XG5cbiAgcHVibGljIHN5bmNTbmFwc2hvdChzbmFwOiBFY29ub215U25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnNuYXBzaG90ID0gc25hcDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2NvbnNvbGVfYmcnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdjb25zb2xlX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb25zb2xlX2JnLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiYW5rX2VtYmxlbScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhbmtfZW1ibGVtJywgJ2Fzc2V0cy9zcHJpdGVzL2JhbmtfZW1ibGVtLnBuZycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBjb2xsZWN0aW9ucyBvbiBzY2VuZSBjcmVhdGUvcmVzdGFydFxuICAgIHRoaXMubGFiZWxQb29sLmNsZWFyKCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI2OyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB0OiBpIC8gMjYsXG4gICAgICAgIHNwZWVkOiAwLjIyICsgKGkgJSA1KSAqIDAuMDM1LFxuICAgICAgICBzaXplOiAyLjUgKyAoaSAlIDMpICogMS4xLFxuICAgICAgICBvZmZzZXRZOiAoKGkgJSA1KSAtIDIpICogMi40LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5iZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb25zb2xlX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMuZW1ibGVtU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JhbmtfZW1ibGVtJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxNSk7XG4gICAgdGhpcy5zcG90bGlnaHRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQwKTtcblxuICAgIC8vIFByZS1jcmVhdGUgcmV1c2FibGUgY2FudmFzIGxhYmVsc1xuICAgIGNvbnN0IG1vbm8gPSAoc2l6ZTogbnVtYmVyLCBjb2xvciA9ICcjZjNlZmU0JywgYm9sZCA9IHRydWUpOiBQaGFzZXIuVHlwZXMuR2FtZU9iamVjdHMuVGV4dC5UZXh0U3R5bGUgPT4gKHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6IGAke3NpemV9cHhgLFxuICAgICAgZm9udFN0eWxlOiBib2xkID8gJ2JvbGQnIDogJ25vcm1hbCcsXG4gICAgICBjb2xvcixcbiAgICB9KTtcbiAgICBjb25zdCBzZXJpZiA9IChzaXplOiBudW1iZXIsIGNvbG9yID0gJyNlNmQ2YjAnLCBib2xkID0gdHJ1ZSk6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9PiAoe1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgZm9udFNpemU6IGAke3NpemV9cHhgLFxuICAgICAgZm9udFN0eWxlOiBib2xkID8gJ2JvbGQnIDogJ25vcm1hbCcsXG4gICAgICBjb2xvcixcbiAgICB9KTtcblxuICAgIGNvbnN0IGRlZnM6IFtzdHJpbmcsIHN0cmluZywgUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlXVtdID0gW1xuICAgICAgWydpbmZsX3RpdGxlJywgJ0lORkxBVElPTiAoQ1BJKScsIHNlcmlmKDEzLCAnI2Q5YzM5MScpXSxcbiAgICAgIFsnaW5mbF92YWwnLCAnMy41JScsIG1vbm8oMjQsICcjZjNlZmU0JyldLFxuICAgICAgWydpbmZsX3N1YicsICdUQVJHRVQgMi4wJScsIG1vbm8oMTAsICcjNzhjOTlkJyldLFxuICAgICAgWyd1bmVtcF90aXRsZScsICdVTkVNUExPWU1FTlQnLCBzZXJpZigxMywgJyNkOWMzOTEnKV0sXG4gICAgICBbJ3VuZW1wX3ZhbCcsICc0LjElJywgbW9ubygyNCwgJyNmM2VmZTQnKV0sXG4gICAgICBbJ3VuZW1wX3N1YicsICdOQVRVUkFMIDQuNSUnLCBtb25vKDEwLCAnIzc4Yzk5ZCcpXSxcbiAgICAgIFsnZmxvd190aXRsZScsICdPUEVOLU1BUktFVCBCT05EIEZMT1cgJiBQT0xJQ1kgTEFHIFBJUEVMSU5FJywgc2VyaWYoMTIsICcjZDljMzkxJyldLFxuICAgICAgWydub2RlX2NiJywgJ0NFTlRSQUwgQkFOSycsIG1vbm8oMTAsICcjZTZkNmIwJyldLFxuICAgICAgWydub2RlX2JhbmsnLCAnQkFOS1MnLCBtb25vKDEwLCAnI2U2ZDZiMCcpXSxcbiAgICAgIFsnbm9kZV9ta3QnLCAnTUFSS0VUUycsIG1vbm8oMTAsICcjZTZkNmIwJyldLFxuICAgICAgWydiYW5rX3JyJywgJ1JSIDEwJScsIG1vbm8oMTAsICcjYzhhNDVjJyldLFxuICAgICAgWydmbG93X21vZGUnLCAnTkVVVFJBTCcsIG1vbm8oMTAsICcjYzdkMGRjJyldLFxuICAgICAgWydsYWdfbGJsJywgJ0xBRyBRVUVVRTonLCBtb25vKDEwLCAnIzlhYTdiOCcpXSxcbiAgICAgIFsnbGFnXzAnLCAnUSsxJywgbW9ubygxMCwgJyNmM2VmZTQnKV0sXG4gICAgICBbJ2xhZ18xJywgJ1ErMicsIG1vbm8oMTAsICcjZjNlZmU0JyldLFxuICAgICAgWydsYWdfMicsICdRKzMnLCBtb25vKDEwLCAnI2YzZWZlNCcpXSxcbiAgICAgIFsnbGFnXzMnLCAnUSs0JywgbW9ubygxMCwgJyNmM2VmZTQnKV0sXG4gICAgICBbJ2NoYXJ0X3RpdGxlJywgJ1FVQVJURVJMWSBISVNUT1JZICYgNFEgUFJPSkVDVElPTicsIHNlcmlmKDEyLCAnI2Q5YzM5MScpXSxcbiAgICAgIFsnY2hhcnRfbGVnX2knLCAnXHUyMDE0IENQSScsIG1vbm8oMTAsICcjZjA3MTY3JyldLFxuICAgICAgWydjaGFydF9sZWdfdScsICdcdTIwMTQgVU5FTVAnLCBtb25vKDEwLCAnIzdlYzRjZicpXSxcbiAgICAgIFsnY2hhcnRfbGVnX3InLCAnXHUyMDE0IFJBVEUnLCBtb25vKDEwLCAnI2UwYjg2NScpXSxcbiAgICAgIFsnY2hhcnRfeV9oaScsICcxMCUnLCBtb25vKDksICcjOGM5OWFiJywgZmFsc2UpXSxcbiAgICAgIFsnY2hhcnRfeV9taWQnLCAnNSUnLCBtb25vKDksICcjOGM5OWFiJywgZmFsc2UpXSxcbiAgICAgIFsnY2hhcnRfeV90Z3QnLCAnMiUnLCBtb25vKDksICcjNmNjNzk2JywgdHJ1ZSldLFxuICAgICAgWydjaGFydF95X2xvJywgJzAlJywgbW9ubyg5LCAnIzhjOTlhYicsIGZhbHNlKV0sXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgW2tleSwgdGV4dCwgc3R5bGVdIG9mIGRlZnMpIHtcbiAgICAgIGNvbnN0IG9iaiA9IHRoaXMuYWRkLnRleHQoMCwgMCwgdGV4dCwgc3R5bGUpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMjApO1xuICAgICAgdGhpcy5sYWJlbFBvb2wuc2V0KGtleSwgb2JqKTtcbiAgICB9XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSh0aGlzLnNjYWxlLmdhbWVTaXplKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgdGhpcy5ldmVudHMub25jZShQaGFzZXIuU2NlbmVzLkV2ZW50cy5TSFVURE9XTiwgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCA9PiB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgZ2FtZVNpemUud2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIGdhbWVTaXplLmhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ1Nwcml0ZSkge1xuICAgICAgdGhpcy5iZ1Nwcml0ZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgICAgdGhpcy5iZ1Nwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gTWVhc3VyZSB0aGUgRE9NIHRyYW5zcGFyZW50IGluc3RydW1lbnQgYmF5IHNvIGNhbnZhcyBpbnN0cnVtZW50cyBuZXZlciBvdmVybGFwIEhVRCBiYXJzXG4gICAgY29uc3QgYmF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FudmFzLXdpbmRvdycpO1xuICAgIGlmIChiYXlFbCkge1xuICAgICAgY29uc3QgciA9IGJheUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHIud2lkdGggPiAxMjAgJiYgci5oZWlnaHQgPiA4MCkge1xuICAgICAgICB0aGlzLmJheVJlY3QgPSB7XG4gICAgICAgICAgeDogci5sZWZ0LFxuICAgICAgICAgIHk6IHIudG9wLFxuICAgICAgICAgIHc6IHIud2lkdGgsXG4gICAgICAgICAgaDogci5oZWlnaHQsXG4gICAgICAgIH07XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGYWxsYmFjayBzYWZlIHJlY3RcbiAgICBjb25zdCB0b3BQYWQgPSBoIDwgNDUwID8gNDQgOiA1ODtcbiAgICBjb25zdCBib3RQYWQgPSBoIDwgNDUwID8gMTE2IDogMTYyO1xuICAgIHRoaXMuYmF5UmVjdCA9IHtcbiAgICAgIHg6IDE2LFxuICAgICAgeTogdG9wUGFkLFxuICAgICAgdzogdyAtIDMyLFxuICAgICAgaDogTWF0aC5tYXgoMTIwLCBoIC0gdG9wUGFkIC0gYm90UGFkKSxcbiAgICB9O1xuICB9O1xuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvblZpc3VhbHMoZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHRTZWNvbmRzO1xuXG4gICAgaWYgKHRoaXMub25UaWNrQ2FsbGJhY2spIHtcbiAgICAgIHRoaXMub25UaWNrQ2FsbGJhY2soZHRTZWNvbmRzKTtcbiAgICB9XG5cbiAgICBjb25zdCBzbmFwID0gdGhpcy5zbmFwc2hvdDtcbiAgICBpZiAoIXNuYXApIHJldHVybjtcblxuICAgIC8vIFNtb290aCBuZWVkbGUgZGFtcGluZ1xuICAgIGNvbnN0IGxlcnBSYXRlID0gTWF0aC5taW4oMSwgZHRTZWNvbmRzICogNi41KTtcbiAgICBjb25zdCB0aXRsZUJyZWF0aCA9IHNuYXAuc2NyZWVuID09PSAndGl0bGUnID8gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS4xKSAqIDAuMzUgOiAwO1xuICAgIGNvbnN0IHRhcmdldEluZmwgPSBzbmFwLmluZmxhdGlvbiArIHRpdGxlQnJlYXRoO1xuICAgIGNvbnN0IHRhcmdldFVuZW1wID0gc25hcC51bmVtcGxveW1lbnQgLSB0aXRsZUJyZWF0aCAqIDAuNDU7XG4gICAgY29uc3QgZm9yZWNhc3RQdCA9IHNuYXAucHJvamVjdGlvbnNbMl0gPz8gc25hcC5wcm9qZWN0aW9uc1swXTtcbiAgICBjb25zdCB0YXJnZXRGSW5mbCA9IGZvcmVjYXN0UHQgPyBmb3JlY2FzdFB0LmluZmxhdGlvbiA6IHRhcmdldEluZmw7XG4gICAgY29uc3QgdGFyZ2V0RlVuZW1wID0gZm9yZWNhc3RQdCA/IGZvcmVjYXN0UHQudW5lbXBsb3ltZW50IDogdGFyZ2V0VW5lbXA7XG5cbiAgICB0aGlzLmRpc3BJbmZsYXRpb24gKz0gKHRhcmdldEluZmwgLSB0aGlzLmRpc3BJbmZsYXRpb24pICogbGVycFJhdGU7XG4gICAgdGhpcy5kaXNwVW5lbXBsb3ltZW50ICs9ICh0YXJnZXRVbmVtcCAtIHRoaXMuZGlzcFVuZW1wbG95bWVudCkgKiBsZXJwUmF0ZTtcbiAgICB0aGlzLmRpc3BGb3JlY2FzdEluZmwgKz0gKHRhcmdldEZJbmZsIC0gdGhpcy5kaXNwRm9yZWNhc3RJbmZsKSAqIGxlcnBSYXRlO1xuICAgIHRoaXMuZGlzcEZvcmVjYXN0VW5lbXAgKz0gKHRhcmdldEZVbmVtcCAtIHRoaXMuZGlzcEZvcmVjYXN0VW5lbXApICogbGVycFJhdGU7XG4gICAgdGhpcy5kaXNwUmVzZXJ2ZSArPSAoc25hcC5yZXNlcnZlUmF0aW8gLSB0aGlzLmRpc3BSZXNlcnZlKSAqIGxlcnBSYXRlO1xuXG4gICAgLy8gU3BvdGxpZ2h0IGFscGhhIGZvciBoZWFyaW5ncyAmIGVtZXJnZW5jeSB2b3Rlc1xuICAgIGNvbnN0IHdhbnRTcG90ID0gc25hcC5zY3JlZW4gPT09ICdoZWFyaW5nJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ3ZvdGUnID8gMSA6IDA7XG4gICAgdGhpcy5zcG90bGlnaHRBbHBoYSArPSAod2FudFNwb3QgLSB0aGlzLnNwb3RsaWdodEFscGhhKSAqIE1hdGgubWluKDEsIGR0U2Vjb25kcyAqIDUpO1xuXG4gICAgLy8gQWR2YW5jZSBib25kLWZsb3cgcGFydGljbGVzXG4gICAgY29uc3QgZGlyID0gc25hcC5ib25kT3BzID09PSAnUUUnID8gMSA6IHNuYXAuYm9uZE9wcyA9PT0gJ1FUJyA/IC0xIDogMC4zMjtcbiAgICBjb25zdCBzcGVlZE11bHQgPSBzbmFwLmJvbmRPcHMgPT09ICdORVVUUkFMJyA/IDAuNSA6IDEuMzU7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBwLnQgKz0gZGlyICogcC5zcGVlZCAqIHNwZWVkTXVsdCAqIGR0U2Vjb25kcztcbiAgICAgIGlmIChwLnQgPiAxKSBwLnQgLT0gMTtcbiAgICAgIGlmIChwLnQgPCAwKSBwLnQgKz0gMTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNvbnNvbGUoc25hcCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlY29uZHMgPSBNYXRoLm1pbigwLjEsIGRlbHRhIC8gMTAwMCk7XG4gICAgLy8gS2VlcCBiYXlSZWN0IHN5bmNlZCBpZiBDU1MgbGF5b3V0IHNoaWZ0ZWRcbiAgICBjb25zdCBiYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYW52YXMtd2luZG93Jyk7XG4gICAgaWYgKGJheUVsKSB7XG4gICAgICBjb25zdCByID0gYmF5RWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci53aWR0aCA+IDEyMCAmJiByLmhlaWdodCA+IDgwKSB7XG4gICAgICAgIHRoaXMuYmF5UmVjdC54ID0gci5sZWZ0O1xuICAgICAgICB0aGlzLmJheVJlY3QueSA9IHIudG9wO1xuICAgICAgICB0aGlzLmJheVJlY3QudyA9IHIud2lkdGg7XG4gICAgICAgIHRoaXMuYmF5UmVjdC5oID0gci5oZWlnaHQ7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc3RlcFNpbXVsYXRpb25WaXN1YWxzKGR0U2Vjb25kcyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbnNvbGUoc25hcDogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2Z4O1xuICAgIGNvbnN0IHNnID0gdGhpcy5zcG90bGlnaHRHZng7XG4gICAgaWYgKCFnIHx8ICFzZykgcmV0dXJuO1xuXG4gICAgZy5jbGVhcigpO1xuICAgIHNnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB7IHgsIHksIHcsIGggfSA9IHRoaXMuYmF5UmVjdDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDIzNSB8fCB3IDwgNzYwO1xuICAgIGNvbnN0IHBhZFggPSBjb21wYWN0ID8gMTAgOiAyMDtcbiAgICBjb25zdCBwYWRZID0gY29tcGFjdCA/IDYgOiAxMjtcblxuICAgIGNvbnN0IGlubmVyWCA9IHggKyBwYWRYO1xuICAgIGNvbnN0IGlubmVyWSA9IHkgKyBwYWRZO1xuICAgIGNvbnN0IGlubmVyVyA9IE1hdGgubWF4KDI2MCwgdyAtIHBhZFggKiAyKTtcbiAgICBjb25zdCBpbm5lckggPSBNYXRoLm1heCgxMzAsIGggLSBwYWRZICogMik7XG5cbiAgICAvLyBMYXlvdXQ6IExlZnQgR2F1Z2UgKDI2JSksIENlbnRlciBTdGFjayAoNDglKSwgUmlnaHQgR2F1Z2UgKDI2JSlcbiAgICBjb25zdCBnYXVnZUNvbFcgPSBNYXRoLm1pbihpbm5lclcgKiAwLjI3LCBpbm5lckggKiAwLjk2LCAzMTApO1xuICAgIGNvbnN0IGNlbnRlclcgPSBNYXRoLm1heCgyMDAsIGlubmVyVyAtIGdhdWdlQ29sVyAqIDIgLSAoY29tcGFjdCA/IDE0IDogMjgpKTtcbiAgICBjb25zdCBsZWZ0Q2VudGVyWCA9IGlubmVyWCArIGdhdWdlQ29sVyAqIDAuNTtcbiAgICBjb25zdCByaWdodENlbnRlclggPSBpbm5lclggKyBpbm5lclcgLSBnYXVnZUNvbFcgKiAwLjU7XG4gICAgY29uc3QgZ2F1Z2VDZW50ZXJZID0gaW5uZXJZICsgaW5uZXJIICogMC41O1xuICAgIGNvbnN0IGdhdWdlUiA9IE1hdGgubWF4KDQ2LCBNYXRoLm1pbihnYXVnZUNvbFcgKiAwLjQ1LCBpbm5lckggKiAwLjQ0LCAxMjgpKTtcblxuICAgIC8vIERyYXcgTGVmdCBHYXVnZTogSW5mbGF0aW9uICgtMiUgdG8gMTAlKVxuICAgIHRoaXMuZHJhd0R1YWxNYW5kYXRlR2F1Z2UoXG4gICAgICBnLFxuICAgICAgbGVmdENlbnRlclgsXG4gICAgICBnYXVnZUNlbnRlclksXG4gICAgICBnYXVnZVIsXG4gICAgICB0aGlzLmRpc3BJbmZsYXRpb24sXG4gICAgICB0aGlzLmRpc3BGb3JlY2FzdEluZmwsXG4gICAgICAtMixcbiAgICAgIDEwLFxuICAgICAgW1xuICAgICAgICB7IGZyb206IC0yLCB0bzogMS4wLCBjb2xvcjogMHg0ZWE4ZGUgfSwgICAvLyBEZWZsYXRpb24gcmlza1xuICAgICAgICB7IGZyb206IDEuMCwgdG86IDEuNSwgY29sb3I6IDB4ZTliNDRjIH0sICAvLyBMb3cgYW1iZXJcbiAgICAgICAgeyBmcm9tOiAxLjUsIHRvOiAyLjUsIGNvbG9yOiAweDNmYjk3YyB9LCAgLy8gMiUgVGFyZ2V0IGdyZWVuXG4gICAgICAgIHsgZnJvbTogMi41LCB0bzogNC4wLCBjb2xvcjogMHhlOWI0NGMgfSwgIC8vIFdhcm0gYW1iZXJcbiAgICAgICAgeyBmcm9tOiA0LjAsIHRvOiAxMC4wLCBjb2xvcjogMHhkOTUzNGYgfSwgLy8gT3ZlcmhlYXRpbmcgcmVkXG4gICAgICBdLFxuICAgICAgMi4wLFxuICAgICAgJ2luZmwnLFxuICAgICAgY29tcGFjdFxuICAgICk7XG5cbiAgICAvLyBEcmF3IFJpZ2h0IEdhdWdlOiBVbmVtcGxveW1lbnQgKDIlIHRvIDEyJSlcbiAgICB0aGlzLmRyYXdEdWFsTWFuZGF0ZUdhdWdlKFxuICAgICAgZyxcbiAgICAgIHJpZ2h0Q2VudGVyWCxcbiAgICAgIGdhdWdlQ2VudGVyWSxcbiAgICAgIGdhdWdlUixcbiAgICAgIHRoaXMuZGlzcFVuZW1wbG95bWVudCxcbiAgICAgIHRoaXMuZGlzcEZvcmVjYXN0VW5lbXAsXG4gICAgICAyLFxuICAgICAgMTIsXG4gICAgICBbXG4gICAgICAgIHsgZnJvbTogMi4wLCB0bzogMy41LCBjb2xvcjogMHhlOWI0NGMgfSwgIC8vIE92ZXJoZWF0ZWQgdGlnaHQgbGFib3JcbiAgICAgICAgeyBmcm9tOiAzLjUsIHRvOiA1LjUsIGNvbG9yOiAweDNmYjk3YyB9LCAgLy8gTmF0dXJhbCByYXRlIGdyZWVuXG4gICAgICAgIHsgZnJvbTogNS41LCB0bzogNy4yLCBjb2xvcjogMHhlOWI0NGMgfSwgIC8vIFJpc2luZyBzbGFja1xuICAgICAgICB7IGZyb206IDcuMiwgdG86IDEyLjAsIGNvbG9yOiAweGQ5NTM0ZiB9LCAvLyBSZWNlc3Npb24gcmVkXG4gICAgICBdLFxuICAgICAgNC41LFxuICAgICAgJ3VuZW1wJyxcbiAgICAgIGNvbXBhY3RcbiAgICApO1xuXG4gICAgLy8gQ2VudGVyIFN0YWNrOiBUb3AgPSBCb25kIEZsb3cgKyBMYWcgUXVldWUgKDQ2JSksIEJvdHRvbSA9IEhpc3RvcnkgJiBQcm9qZWN0aW9uIENoYXJ0ICg1NCUpXG4gICAgY29uc3QgY2VudGVyWCA9IGlubmVyWCArIGdhdWdlQ29sVyArIChjb21wYWN0ID8gNyA6IDE0KTtcbiAgICBjb25zdCBnYXBZID0gY29tcGFjdCA/IDYgOiAxMjtcbiAgICBjb25zdCBmbG93SCA9IE1hdGgubWF4KDY2LCBNYXRoLmZsb29yKChpbm5lckggLSBnYXBZKSAqIDAuNDYpKTtcbiAgICBjb25zdCBjaGFydEggPSBNYXRoLm1heCg3MCwgaW5uZXJIIC0gZmxvd0ggLSBnYXBZKTtcblxuICAgIHRoaXMuZHJhd0JvbmRGbG93UGFuZWwoZywgY2VudGVyWCwgaW5uZXJZLCBjZW50ZXJXLCBmbG93SCwgc25hcCwgY29tcGFjdCk7XG4gICAgdGhpcy5kcmF3SGlzdG9yeUNoYXJ0KGcsIGNlbnRlclgsIGlubmVyWSArIGZsb3dIICsgZ2FwWSwgY2VudGVyVywgY2hhcnRILCBzbmFwLCBjb21wYWN0KTtcblxuICAgIC8vIERyYW1hdGljIFNwb3RsaWdodCBPdmVybGF5IGR1cmluZyBIZWFyaW5ncyAmIEVtZXJnZW5jeSBWb3RlXG4gICAgaWYgKHRoaXMuc3BvdGxpZ2h0QWxwaGEgPiAwLjAxKSB7XG4gICAgICBjb25zdCBzdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgICBjb25zdCBzaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgICAgc2cuZmlsbFN0eWxlKDB4MDYwODBjLCAwLjcyICogdGhpcy5zcG90bGlnaHRBbHBoYSk7XG4gICAgICBzZy5maWxsUmVjdCgwLCAwLCBzdywgc2gpO1xuXG4gICAgICAvLyBUaGVhdHJpY2FsIG92ZXJoZWFkIHNwb3RsaWdodCBjb25lXG4gICAgICBjb25zdCBzd2F5ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC44KSAqIDE4O1xuICAgICAgc2cuZmlsbFN0eWxlKDB4ZjZkZmE4LCAwLjA3NSAqIHRoaXMuc3BvdGxpZ2h0QWxwaGEpO1xuICAgICAgc2cuYmVnaW5QYXRoKCk7XG4gICAgICBzZy5tb3ZlVG8oc3cgKiAwLjUgLSA2NSwgMCk7XG4gICAgICBzZy5saW5lVG8oc3cgKiAwLjUgKyA2NSwgMCk7XG4gICAgICBzZy5saW5lVG8oc3cgKiAwLjUgKyAzNDAgKyBzd2F5LCBzaCk7XG4gICAgICBzZy5saW5lVG8oc3cgKiAwLjUgLSAzNDAgKyBzd2F5LCBzaCk7XG4gICAgICBzZy5jbG9zZVBhdGgoKTtcbiAgICAgIHNnLmZpbGxQYXRoKCk7XG5cbiAgICAgIHNnLmZpbGxTdHlsZSgweGZmZTdiMywgMC4wNTUgKiB0aGlzLnNwb3RsaWdodEFscGhhKTtcbiAgICAgIHNnLmJlZ2luUGF0aCgpO1xuICAgICAgc2cubW92ZVRvKHN3ICogMC41IC0gMzAsIDApO1xuICAgICAgc2cubGluZVRvKHN3ICogMC41ICsgMzAsIDApO1xuICAgICAgc2cubGluZVRvKHN3ICogMC41ICsgMjEwICsgc3dheSwgc2gpO1xuICAgICAgc2cubGluZVRvKHN3ICogMC41IC0gMjEwICsgc3dheSwgc2gpO1xuICAgICAgc2cuY2xvc2VQYXRoKCk7XG4gICAgICBzZy5maWxsUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R1YWxNYW5kYXRlR2F1Z2UoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICAgdmFsdWU6IG51bWJlcixcbiAgICBmb3JlY2FzdFZhbHVlOiBudW1iZXIsXG4gICAgbWluVmFsOiBudW1iZXIsXG4gICAgbWF4VmFsOiBudW1iZXIsXG4gICAgem9uZXM6IHsgZnJvbTogbnVtYmVyOyB0bzogbnVtYmVyOyBjb2xvcjogbnVtYmVyIH1bXSxcbiAgICB0YXJnZXRWYWw6IG51bWJlcixcbiAgICBwcmVmaXg6ICdpbmZsJyB8ICd1bmVtcCcsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEFuZ2xlID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoMTQwKTtcbiAgICBjb25zdCBlbmRBbmdsZSA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKDQwMCk7XG4gICAgY29uc3Qgc3BhbiA9IGVuZEFuZ2xlIC0gc3RhcnRBbmdsZTtcbiAgICBjb25zdCB2YWxUb0FuZ2xlID0gKHY6IG51bWJlcikgPT5cbiAgICAgIHN0YXJ0QW5nbGUgKyBQaGFzZXIuTWF0aC5DbGFtcCgodiAtIG1pblZhbCkgLyAobWF4VmFsIC0gbWluVmFsKSwgMCwgMSkgKiBzcGFuO1xuXG4gICAgLy8gT3V0ZXIgcmVjZXNzZWQgc2hhZG93ICYgYnJ1c2hlZCBicmFzcyBiZXplbFxuICAgIGcuZmlsbFN0eWxlKDB4MGEwZDEyLCAwLjgyKTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5ICsgMywgciArIDkpO1xuXG4gICAgZy5saW5lU3R5bGUoY29tcGFjdCA/IDUgOiA3LCAweDliN2EzYywgMSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCByICsgNCk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhlNGM1N2UsIDAuODUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgciArIDYuNSk7XG5cbiAgICAvLyBEaWFsIGZhY2UgKGRlZXAgU3dpc3MgY2hhcmNvYWwtc2xhdGUpXG4gICAgZy5maWxsU3R5bGUoMHgxMzE5MjIsIDAuOTYpO1xuICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIHIpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHgyYzM2NDUsIDAuOSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCByIC0gMyk7XG5cbiAgICAvLyBDb2xvcmVkIG1hbmRhdGUgem9uZSBhcmNzXG4gICAgY29uc3QgYXJjUiA9IHIgKiAwLjgyO1xuICAgIGNvbnN0IGFyY1cgPSBjb21wYWN0ID8gNiA6IDk7XG4gICAgZm9yIChjb25zdCB6IG9mIHpvbmVzKSB7XG4gICAgICBnLmxpbmVTdHlsZShhcmNXLCB6LmNvbG9yLCAwLjg1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhjeCwgY3ksIGFyY1IsIHZhbFRvQW5nbGUoei5mcm9tKSwgdmFsVG9BbmdsZSh6LnRvKSwgZmFsc2UpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IG5vdGNoIG1hcmtlclxuICAgIGNvbnN0IHRndEFuZyA9IHZhbFRvQW5nbGUodGFyZ2V0VmFsKTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4NzhlMGE4LCAxKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGN4ICsgTWF0aC5jb3ModGd0QW5nKSAqIChhcmNSIC0gYXJjVyksIGN5ICsgTWF0aC5zaW4odGd0QW5nKSAqIChhcmNSIC0gYXJjVykpO1xuICAgIGcubGluZVRvKGN4ICsgTWF0aC5jb3ModGd0QW5nKSAqIChhcmNSICsgYXJjVyAqIDAuOSksIGN5ICsgTWF0aC5zaW4odGd0QW5nKSAqIChhcmNSICsgYXJjVyAqIDAuOSkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUHJlY2lzaW9uIHRpY2sgbWFya3NcbiAgICBjb25zdCB0aWNrQ291bnQgPSAxMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB0aWNrQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gc3RhcnRBbmdsZSArIChpIC8gdGlja0NvdW50KSAqIHNwYW47XG4gICAgICBjb25zdCBtYWpvciA9IGkgJSAyID09PSAwO1xuICAgICAgY29uc3QgckluID0gYXJjUiAtIChtYWpvciA/IDEyIDogNyk7XG4gICAgICBjb25zdCByT3V0ID0gYXJjUiAtIDI7XG4gICAgICBnLmxpbmVTdHlsZShtYWpvciA/IDEuOCA6IDEsIG1ham9yID8gMHhkOWMzOTEgOiAweDZiNzc4OCwgMC45KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjeCArIE1hdGguY29zKGFuZykgKiBySW4sIGN5ICsgTWF0aC5zaW4oYW5nKSAqIHJJbik7XG4gICAgICBnLmxpbmVUbyhjeCArIE1hdGguY29zKGFuZykgKiByT3V0LCBjeSArIE1hdGguc2luKGFuZykgKiByT3V0KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIExhZy1mb3JlY2FzdCBnaG9zdCBuZWVkbGUgKHN1YnRsZSB0cmFuc2x1Y2VudCBicmFzcy1jeWFuIGluZGljYXRvciBzaG93aW5nIHdoZXJlIHBvbGljeSBpcyBwdXNoaW5nKVxuICAgIGNvbnN0IGZBbmcgPSB2YWxUb0FuZ2xlKGZvcmVjYXN0VmFsdWUpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4OWFkMWQ0LCAwLjQ4KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGN4LCBjeSk7XG4gICAgZy5saW5lVG8oY3ggKyBNYXRoLmNvcyhmQW5nKSAqIChyICogMC43MiksIGN5ICsgTWF0aC5zaW4oZkFuZykgKiAociAqIDAuNzIpKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICBnLmZpbGxTdHlsZSgweDlhZDFkNCwgMC43KTtcbiAgICBnLmZpbGxDaXJjbGUoY3ggKyBNYXRoLmNvcyhmQW5nKSAqIChyICogMC43MiksIGN5ICsgTWF0aC5zaW4oZkFuZykgKiAociAqIDAuNzIpLCAzKTtcblxuICAgIC8vIFByaW1hcnkgdGFjdGlsZSBuZWVkbGVcbiAgICBjb25zdCBuQW5nID0gdmFsVG9BbmdsZSh2YWx1ZSk7XG4gICAgY29uc3QgdGlwWCA9IGN4ICsgTWF0aC5jb3MobkFuZykgKiAociAqIDAuNzYpO1xuICAgIGNvbnN0IHRpcFkgPSBjeSArIE1hdGguc2luKG5BbmcpICogKHIgKiAwLjc2KTtcbiAgICBjb25zdCB0YWlsWCA9IGN4IC0gTWF0aC5jb3MobkFuZykgKiAociAqIDAuMjIpO1xuICAgIGNvbnN0IHRhaWxZID0gY3kgLSBNYXRoLnNpbihuQW5nKSAqIChyICogMC4yMik7XG5cbiAgICBnLmxpbmVTdHlsZShjb21wYWN0ID8gMyA6IDQsIDB4ZjNlZmU0LCAwLjk2KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHRhaWxYLCB0YWlsWSk7XG4gICAgZy5saW5lVG8odGlwWCwgdGlwWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBDcmltc29uL2JyYXNzIG5lZWRsZSB0aXAgYWNjZW50XG4gICAgY29uc3QgbWlkVGlwWCA9IGN4ICsgTWF0aC5jb3MobkFuZykgKiAociAqIDAuNTYpO1xuICAgIGNvbnN0IG1pZFRpcFkgPSBjeSArIE1hdGguc2luKG5BbmcpICogKHIgKiAwLjU2KTtcbiAgICBnLmxpbmVTdHlsZShjb21wYWN0ID8gMi41IDogMy4yLCAweGUwNWQ1MywgMSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhtaWRUaXBYLCBtaWRUaXBZKTtcbiAgICBnLmxpbmVUbyh0aXBYLCB0aXBZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENlbnRlciBicmFzcyBjYXBcbiAgICBnLmZpbGxTdHlsZSgweGM4YTQ1YywgMSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgY29tcGFjdCA/IDYgOiA4KTtcbiAgICBnLmZpbGxTdHlsZSgweDFiMjIyYywgMSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgY29tcGFjdCA/IDIuNSA6IDMuNSk7XG5cbiAgICAvLyBTdWJ0bGUgY3VydmVkIGdsYXNzIHNwZWN1bGFyIGhpZ2hsaWdodFxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAwLjExKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcuYXJjKGN4LCBjeSwgciAqIDAuOSwgUGhhc2VyLk1hdGguRGVnVG9SYWQoMjEwKSwgUGhhc2VyLk1hdGguRGVnVG9SYWQoMzIwKSwgZmFsc2UpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRGlnaXRhbCByZWFkb3V0IGluc2V0IHBsYXRlIGF0IGJvdHRvbSBvZiBkaWFsXG4gICAgY29uc3QgcGxhdGVXID0gTWF0aC5taW4ociAqIDEuMTUsIDEwOCk7XG4gICAgY29uc3QgcGxhdGVIID0gY29tcGFjdCA/IDI2IDogMzQ7XG4gICAgY29uc3QgcGxhdGVZID0gY3kgKyByICogMC40NDtcbiAgICBnLmZpbGxTdHlsZSgweDBjMTAxNiwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSBwbGF0ZVcgLyAyLCBwbGF0ZVkgLSBwbGF0ZUggLyAyLCBwbGF0ZVcsIHBsYXRlSCwgNSk7XG4gICAgZy5saW5lU3R5bGUoMS4yLCAweDhmNzIzYywgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIHBsYXRlVyAvIDIsIHBsYXRlWSAtIHBsYXRlSCAvIDIsIHBsYXRlVywgcGxhdGVILCA1KTtcblxuICAgIC8vIFVwZGF0ZSBsYWJlbHNcbiAgICBjb25zdCB0aXRsZUxibCA9IHRoaXMubGFiZWxQb29sLmdldChgJHtwcmVmaXh9X3RpdGxlYCk7XG4gICAgY29uc3QgdmFsTGJsID0gdGhpcy5sYWJlbFBvb2wuZ2V0KGAke3ByZWZpeH1fdmFsYCk7XG4gICAgY29uc3Qgc3ViTGJsID0gdGhpcy5sYWJlbFBvb2wuZ2V0KGAke3ByZWZpeH1fc3ViYCk7XG5cbiAgICBjb25zdCBpbkdyZWVuID1cbiAgICAgIHByZWZpeCA9PT0gJ2luZmwnXG4gICAgICAgID8gTWF0aC5hYnModmFsdWUgLSAyLjApIDw9IDAuNjVcbiAgICAgICAgOiBNYXRoLmFicyh2YWx1ZSAtIDQuNSkgPD0gMC45NTtcbiAgICBjb25zdCBpbkRhbmdlciA9XG4gICAgICBwcmVmaXggPT09ICdpbmZsJyA/IHZhbHVlID49IDQuMiB8fCB2YWx1ZSA8PSAwLjQgOiB2YWx1ZSA+PSA2Ljg7XG5cbiAgICBjb25zdCB2YWxDb2xvciA9IGluRGFuZ2VyID8gJyNmMDcxNjcnIDogaW5HcmVlbiA/ICcjNWNkNjk3JyA6ICcjZjNkMTc5JztcblxuICAgIGlmICh0aXRsZUxibCkge1xuICAgICAgdGl0bGVMYmxcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMCA6IDEzKVxuICAgICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gciAqIDAuMzYpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cbiAgICBpZiAodmFsTGJsKSB7XG4gICAgICB2YWxMYmxcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxNiA6IDIyKVxuICAgICAgICAuc2V0Q29sb3IodmFsQ29sb3IpXG4gICAgICAgIC5zZXRUZXh0KGAke3ZhbHVlLnRvRml4ZWQoMSl9JWApXG4gICAgICAgIC5zZXRQb3NpdGlvbihjeCwgcGxhdGVZKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9XG4gICAgaWYgKHN1YkxibCkge1xuICAgICAgc3ViTGJsXG4gICAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gOSA6IDEwKVxuICAgICAgICAuc2V0UG9zaXRpb24oY3gsIGN5ICsgciAqIDAuNzgpXG4gICAgICAgIC5zZXRWaXNpYmxlKCFjb21wYWN0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCb25kRmxvd1BhbmVsKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgc25hcDogRWNvbm9teVNuYXBzaG90LFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gUGFuZWwgcmVjZXNzZWQgZGFyayBzbGF0ZSArIGJydXNoZWQgYnJhc3MgdHJpbVxuICAgIGcuZmlsbFN0eWxlKDB4MTExNjFmLCAwLjkpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHg5YjdhM2MsIDAuOCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCA4KTtcblxuICAgIGNvbnN0IHRpdGxlTGJsID0gdGhpcy5sYWJlbFBvb2wuZ2V0KCdmbG93X3RpdGxlJyk7XG4gICAgaWYgKHRpdGxlTGJsKSB7XG4gICAgICB0aXRsZUxibFxuICAgICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDkgOiAxMSlcbiAgICAgICAgLnNldFBvc2l0aW9uKHggKyB3ICogMC41LCB5ICsgKGNvbXBhY3QgPyAxMCA6IDE0KSk7XG4gICAgfVxuXG4gICAgLy8gQ29uZHVpdCByb3c6IDMgbm9kZXMgYXQgMTYlLCA1MCUsIDg0JSBvZiB3aWR0aFxuICAgIGNvbnN0IGNvbmR1aXRZID0geSArIGggKiAoY29tcGFjdCA/IDAuNDggOiAwLjQ3KTtcbiAgICBjb25zdCBuMVggPSB4ICsgdyAqIDAuMTY7XG4gICAgY29uc3QgbjJYID0geCArIHcgKiAwLjU7XG4gICAgY29uc3QgbjNYID0geCArIHcgKiAwLjg0O1xuICAgIGNvbnN0IG5vZGVSID0gY29tcGFjdCA/IDE0IDogTWF0aC5taW4oMjIsIGggKiAwLjE3KTtcblxuICAgIC8vIEJyYXNzLWFuZC1nbGFzcyBjb25kdWl0IHBpcGVcbiAgICBjb25zdCBwaXBlSCA9IGNvbXBhY3QgPyA4IDogMTE7XG4gICAgZy5maWxsU3R5bGUoMHgwOTBjMTEsIDAuOTUpO1xuICAgIGcuZmlsbFJlY3QobjFYLCBjb25kdWl0WSAtIHBpcGVIIC8gMiwgbjNYIC0gbjFYLCBwaXBlSCk7XG4gICAgZy5saW5lU3R5bGUoMS4yLCAweDZmNWEzMiwgMC45KTtcbiAgICBnLnN0cm9rZVJlY3QobjFYLCBjb25kdWl0WSAtIHBpcGVIIC8gMiwgbjNYIC0gbjFYLCBwaXBlSCk7XG5cbiAgICAvLyBCb25kLWZsb3cgcGFydGljbGVzXG4gICAgY29uc3QgcENvbG9yID1cbiAgICAgIHNuYXAuYm9uZE9wcyA9PT0gJ1FFJyA/IDB4NWNkNjk3IDogc25hcC5ib25kT3BzID09PSAnUVQnID8gMHhmMDcxNjcgOiAweGM4YTQ1YztcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHB4ID0gbjFYICsgcC50ICogKG4zWCAtIG4xWCk7XG4gICAgICBjb25zdCBweSA9IGNvbmR1aXRZICsgcC5vZmZzZXRZICogKGNvbXBhY3QgPyAwLjQ1IDogMC43KTtcbiAgICAgIGcuZmlsbFN0eWxlKHBDb2xvciwgc25hcC5ib25kT3BzID09PSAnTkVVVFJBTCcgPyAwLjQ1IDogMC45KTtcbiAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIGNvbXBhY3QgPyBwLnNpemUgKiAwLjc1IDogcC5zaXplKTtcbiAgICB9XG5cbiAgICAvLyBOb2RlIDE6IENlbnRyYWwgQmFuayAod2l0aCBlbWJsZW0gc3ByaXRlISlcbiAgICBnLmZpbGxTdHlsZSgweDE4MjAyYywgMSk7XG4gICAgZy5maWxsQ2lyY2xlKG4xWCwgY29uZHVpdFksIG5vZGVSICsgMyk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhjOGE0NWMsIDEpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKG4xWCwgY29uZHVpdFksIG5vZGVSICsgMyk7XG4gICAgaWYgKHRoaXMuZW1ibGVtU3ByaXRlKSB7XG4gICAgICB0aGlzLmVtYmxlbVNwcml0ZS5zZXRQb3NpdGlvbihuMVgsIGNvbmR1aXRZKTtcbiAgICAgIHRoaXMuZW1ibGVtU3ByaXRlLnNldERpc3BsYXlTaXplKG5vZGVSICogMS45LCBub2RlUiAqIDEuOSk7XG4gICAgICB0aGlzLmVtYmxlbVNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cblxuICAgIC8vIE5vZGUgMjogQ29tbWVyY2lhbCBCYW5rcyAoUmVzZXJ2ZSBSYXRpbyB2YXVsdCByaW5nKVxuICAgIGcuZmlsbFN0eWxlKDB4MTgyMDJjLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUobjJYLCBjb25kdWl0WSwgbm9kZVIgKyAzKTtcbiAgICBjb25zdCByclJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5kaXNwUmVzZXJ2ZSAvIDIwLCAwLjEsIDEpO1xuICAgIGcubGluZVN0eWxlKGNvbXBhY3QgPyAzIDogNC41LCAweDJjMzY0NSwgMSk7XG4gICAgZy5zdHJva2VDaXJjbGUobjJYLCBjb25kdWl0WSwgbm9kZVIgKyAxKTtcbiAgICBnLmxpbmVTdHlsZShjb21wYWN0ID8gMyA6IDQuNSwgMHhlMGI4NjUsIDEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMoXG4gICAgICBuMlgsXG4gICAgICBjb25kdWl0WSxcbiAgICAgIG5vZGVSICsgMSxcbiAgICAgIC1NYXRoLlBJIC8gMixcbiAgICAgIC1NYXRoLlBJIC8gMiArIHJyUmF0aW8gKiBNYXRoLlBJICogMixcbiAgICAgIGZhbHNlXG4gICAgKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIE5vZGUgMzogTWFya2V0cyAvIFJlYWwgRWNvbm9teVxuICAgIGNvbnN0IG1rdEdsb3cgPVxuICAgICAgc25hcC5pbmZsYXRpb24gPiA0LjIgPyAweGYwNzE2NyA6IHNuYXAudW5lbXBsb3ltZW50ID4gNi41ID8gMHg0ZWE4ZGUgOiAweDVjZDY5NztcbiAgICBnLmZpbGxTdHlsZSgweDE4MjAyYywgMSk7XG4gICAgZy5maWxsQ2lyY2xlKG4zWCwgY29uZHVpdFksIG5vZGVSICsgMyk7XG4gICAgZy5saW5lU3R5bGUoMiwgbWt0R2xvdywgMC45NSk7XG4gICAgZy5zdHJva2VDaXJjbGUobjNYLCBjb25kdWl0WSwgbm9kZVIgKyAzKTtcbiAgICAvLyBNaW5pIGNhbmRsZXN0aWNrIGljb24gaW5zaWRlIE1hcmtldHMgbm9kZVxuICAgIGcuZmlsbFN0eWxlKG1rdEdsb3csIDAuODUpO1xuICAgIGcuZmlsbFJlY3QobjNYIC0gNywgY29uZHVpdFkgLSAyLCAzLCA4KTtcbiAgICBnLmZpbGxSZWN0KG4zWCAtIDEuNSwgY29uZHVpdFkgLSA3LCAzLCAxMyk7XG4gICAgZy5maWxsUmVjdChuM1ggKyA0LCBjb25kdWl0WSAtIDQsIDMsIDEwKTtcblxuICAgIC8vIE5vZGUgbGFiZWxzXG4gICAgY29uc3Qgc2hvd05vZGVMYWJlbHMgPSBoID49IDkyO1xuICAgIGNvbnN0IGxibFkgPSBjb25kdWl0WSArIG5vZGVSICsgKGNvbXBhY3QgPyA4IDogMTMpO1xuICAgIHRoaXMubGFiZWxQb29sLmdldCgnbm9kZV9jYicpPy5zZXRGb250U2l6ZShjb21wYWN0ID8gOCA6IDkpLnNldFBvc2l0aW9uKG4xWCwgbGJsWSkuc2V0VmlzaWJsZShzaG93Tm9kZUxhYmVscyk7XG4gICAgdGhpcy5sYWJlbFBvb2wuZ2V0KCdub2RlX2JhbmsnKT8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiA5KS5zZXRQb3NpdGlvbihuMlgsIGxibFkpLnNldFZpc2libGUoc2hvd05vZGVMYWJlbHMpO1xuICAgIHRoaXMubGFiZWxQb29sLmdldCgnbm9kZV9ta3QnKT8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiA5KS5zZXRQb3NpdGlvbihuM1gsIGxibFkpLnNldFZpc2libGUoc2hvd05vZGVMYWJlbHMpO1xuICAgIHRoaXMubGFiZWxQb29sXG4gICAgICAuZ2V0KCdiYW5rX3JyJylcbiAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiAxMClcbiAgICAgIC5zZXRUZXh0KGAke3NuYXAucmVzZXJ2ZVJhdGlvfSVgKVxuICAgICAgLnNldFBvc2l0aW9uKG4yWCwgY29uZHVpdFkpO1xuXG4gICAgY29uc3QgbW9kZVRleHQgPVxuICAgICAgc25hcC5ib25kT3BzID09PSAnUUUnXG4gICAgICAgID8gJ1FFIFx1MjE5MiBMSVFVSURJVFkgSU5GTE9XJ1xuICAgICAgICA6IHNuYXAuYm9uZE9wcyA9PT0gJ1FUJ1xuICAgICAgICAgID8gJ1x1MjE5MCBRVCBMSVFVSURJVFkgRFJBSU4nXG4gICAgICAgICAgOiAnT1BFTi1NQVJLRVQgTkVVVFJBTCc7XG4gICAgY29uc3QgbW9kZUNvbG9yID1cbiAgICAgIHNuYXAuYm9uZE9wcyA9PT0gJ1FFJyA/ICcjNWNkNjk3JyA6IHNuYXAuYm9uZE9wcyA9PT0gJ1FUJyA/ICcjZjA3MTY3JyA6ICcjYWViOGM2JztcbiAgICB0aGlzLmxhYmVsUG9vbFxuICAgICAgLmdldCgnZmxvd19tb2RlJylcbiAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiA5KVxuICAgICAgLnNldENvbG9yKG1vZGVDb2xvcilcbiAgICAgIC5zZXRUZXh0KG1vZGVUZXh0KVxuICAgICAgLnNldFBvc2l0aW9uKHggKyB3ICogMC41LCBjb25kdWl0WSAtIG5vZGVSIC0gKGNvbXBhY3QgPyA2IDogOSkpO1xuXG4gICAgLy8gQm90dG9tIHJvdyBpbnNpZGUgcGFuZWw6IDQtUXVhcnRlciBQb2xpY3kgTGFnIFBpcGVsaW5lXG4gICAgY29uc3QgcGlwZVJvd1kgPSB5ICsgaCAtIChjb21wYWN0ID8gMTEgOiAxNyk7XG4gICAgY29uc3QgbGJsWCA9IHggKyAoY29tcGFjdCA/IDQyIDogNTIpO1xuICAgIHRoaXMubGFiZWxQb29sLmdldCgnbGFnX2xibCcpPy5zZXRGb250U2l6ZShjb21wYWN0ID8gOCA6IDkpLnNldFBvc2l0aW9uKGxibFgsIHBpcGVSb3dZKTtcblxuICAgIGNvbnN0IHNsb3RzU3RhcnQgPSB4ICsgKGNvbXBhY3QgPyA4MiA6IDEwMik7XG4gICAgY29uc3Qgc2xvdHNXID0gTWF0aC5tYXgoOTAsIHcgLSAoY29tcGFjdCA/IDk0IDogMTE4KSk7XG4gICAgY29uc3Qgc2xvdEdhcCA9IDY7XG4gICAgY29uc3Qgc2xvdFcgPSAoc2xvdHNXIC0gc2xvdEdhcCAqIDMpIC8gNDtcbiAgICBjb25zdCBzbG90SCA9IGNvbXBhY3QgPyAxNSA6IDE5O1xuXG4gICAgLy8gT3JkZXIgbGVmdC10by1yaWdodDogUSsxIChhcnJpdmluZyBuZXh0KSwgUSsyLCBRKzMsIFErNCAobmV3ZXN0KVxuICAgIGZvciAobGV0IGlkeCA9IDA7IGlkeCA8IDQ7IGlkeCsrKSB7XG4gICAgICBjb25zdCBxbCA9IGlkeCArIDE7XG4gICAgICBjb25zdCBpbXAgPSBzbmFwLmxhZ1F1ZXVlLmZpbmQoKGl0ZW0pID0+IGl0ZW0ucXVhcnRlcnNMZWZ0ID09PSBxbCk7XG4gICAgICBjb25zdCBzdCA9IGltcCA/IGltcC5zdGFuY2UgOiAwO1xuICAgICAgY29uc3Qgc3ggPSBzbG90c1N0YXJ0ICsgaWR4ICogKHNsb3RXICsgc2xvdEdhcCk7XG4gICAgICBjb25zdCBmaWxsID1cbiAgICAgICAgc3QgPiAwLjM1ID8gMHg2YjJjMmMgOiBzdCA8IC0wLjM1ID8gMHgxZjUyM2EgOiAweDIyMmEzNjtcbiAgICAgIGNvbnN0IHN0cm9rZSA9XG4gICAgICAgIHN0ID4gMC4zNSA/IDB4ZjA3MTY3IDogc3QgPCAtMC4zNSA/IDB4NWNkNjk3IDogMHg1YzY4Nzg7XG5cbiAgICAgIGcuZmlsbFN0eWxlKGZpbGwsIDAuOTIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc3gsIHBpcGVSb3dZIC0gc2xvdEggLyAyLCBzbG90Vywgc2xvdEgsIDQpO1xuICAgICAgZy5saW5lU3R5bGUoMS4yLCBzdHJva2UsIDAuOTUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChzeCwgcGlwZVJvd1kgLSBzbG90SCAvIDIsIHNsb3RXLCBzbG90SCwgNCk7XG5cbiAgICAgIGNvbnN0IHRhZyA9IHN0ID4gMC4zNSA/ICdUSUdIVCcgOiBzdCA8IC0wLjM1ID8gJ0VBU0UnIDogJ05FVVQnO1xuICAgICAgdGhpcy5sYWJlbFBvb2xcbiAgICAgICAgLmdldChgbGFnXyR7aWR4fWApXG4gICAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiA5KVxuICAgICAgICAuc2V0VGV4dChjb21wYWN0ID8gYFErJHtxbH1gIDogYFErJHtxbH0gJHt0YWd9YClcbiAgICAgICAgLnNldFBvc2l0aW9uKHN4ICsgc2xvdFcgLyAyLCBwaXBlUm93WSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SGlzdG9yeUNoYXJ0KFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgc25hcDogRWNvbm9teVNuYXBzaG90LFxuICAgIGNvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgZy5maWxsU3R5bGUoMHgxMTE2MWYsIDAuOTIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHg5YjdhM2MsIDAuOCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCA4KTtcblxuICAgIGNvbnN0IGhlYWRlclkgPSB5ICsgKGNvbXBhY3QgPyAxMSA6IDE0KTtcbiAgICB0aGlzLmxhYmVsUG9vbFxuICAgICAgLmdldCgnY2hhcnRfdGl0bGUnKVxuICAgICAgPy5zZXRGb250U2l6ZShjb21wYWN0ID8gOSA6IDExKVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0UG9zaXRpb24oeCArIDEyLCBoZWFkZXJZKTtcblxuICAgIC8vIExlZ2VuZCBvbiByaWdodCBzaWRlIG9mIGhlYWRlclxuICAgIHRoaXMubGFiZWxQb29sXG4gICAgICAuZ2V0KCdjaGFydF9sZWdfcicpXG4gICAgICA/LnNldEZvbnRTaXplKGNvbXBhY3QgPyA4IDogOSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldFBvc2l0aW9uKHggKyB3IC0gMTAsIGhlYWRlclkpO1xuICAgIHRoaXMubGFiZWxQb29sXG4gICAgICAuZ2V0KCdjaGFydF9sZWdfdScpXG4gICAgICA/LnNldEZvbnRTaXplKGNvbXBhY3QgPyA4IDogOSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldFBvc2l0aW9uKHggKyB3IC0gKGNvbXBhY3QgPyA1NiA6IDY4KSwgaGVhZGVyWSk7XG4gICAgdGhpcy5sYWJlbFBvb2xcbiAgICAgIC5nZXQoJ2NoYXJ0X2xlZ19pJylcbiAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDggOiA5KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAuc2V0UG9zaXRpb24oeCArIHcgLSAoY29tcGFjdCA/IDEwOCA6IDEzMiksIGhlYWRlclkpO1xuXG4gICAgY29uc3QgcGxvdFggPSB4ICsgMzI7XG4gICAgY29uc3QgcGxvdFkgPSB5ICsgKGNvbXBhY3QgPyAyMiA6IDI4KTtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDgwLCB3IC0gNDQpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoMzYsIGggLSAoY29tcGFjdCA/IDMwIDogMzgpKTtcblxuICAgIC8vIFBsb3QgYXJlYSBiYWNrZHJvcFxuICAgIGcuZmlsbFN0eWxlKDB4MGIwZjE1LCAwLjkpO1xuICAgIGcuZmlsbFJlY3QocGxvdFgsIHBsb3RZLCBwbG90VywgcGxvdEgpO1xuXG4gICAgY29uc3QgbWluWSA9IDA7XG4gICAgY29uc3QgbWF4WSA9IDEwO1xuICAgIGNvbnN0IHZhbFRvWSA9ICh2OiBudW1iZXIpID0+XG4gICAgICBwbG90WSArIHBsb3RIIC0gUGhhc2VyLk1hdGguQ2xhbXAoKHYgLSBtaW5ZKSAvIChtYXhZIC0gbWluWSksIDAsIDEpICogcGxvdEg7XG5cbiAgICAvLyAyLjAlIGluZmxhdGlvbiB0YXJnZXQgY29ycmlkb3IgYmFuZCAoMS41JSB0byAyLjUlKVxuICAgIGNvbnN0IGJhbmRUb3AgPSB2YWxUb1koMi41KTtcbiAgICBjb25zdCBiYW5kQm90ID0gdmFsVG9ZKDEuNSk7XG4gICAgZy5maWxsU3R5bGUoMHgzZmI5N2MsIDAuMTQpO1xuICAgIGcuZmlsbFJlY3QocGxvdFgsIGJhbmRUb3AsIHBsb3RXLCBiYW5kQm90IC0gYmFuZFRvcCk7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzZmI5N2MsIDAuNDUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8ocGxvdFgsIHZhbFRvWSgyLjApKTtcbiAgICBnLmxpbmVUbyhwbG90WCArIHBsb3RXLCB2YWxUb1koMi4wKSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBIb3Jpem9udGFsIGdyaWRsaW5lcyAoMCUsIDUlLCAxMCUpXG4gICAgZy5saW5lU3R5bGUoMSwgMHgyNjMxNDIsIDAuNyk7XG4gICAgZm9yIChjb25zdCBndiBvZiBbMCwgNSwgMTBdKSB7XG4gICAgICBjb25zdCBneSA9IHZhbFRvWShndik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocGxvdFgsIGd5KTtcbiAgICAgIGcubGluZVRvKHBsb3RYICsgcGxvdFcsIGd5KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIFktYXhpcyBsYWJlbHNcbiAgICB0aGlzLmxhYmVsUG9vbC5nZXQoJ2NoYXJ0X3lfaGknKT8uc2V0T3JpZ2luKDEsIDAuNSkuc2V0UG9zaXRpb24ocGxvdFggLSA1LCB2YWxUb1koMTApKTtcbiAgICB0aGlzLmxhYmVsUG9vbC5nZXQoJ2NoYXJ0X3lfbWlkJyk/LnNldE9yaWdpbigxLCAwLjUpLnNldFBvc2l0aW9uKHBsb3RYIC0gNSwgdmFsVG9ZKDUpKTtcbiAgICB0aGlzLmxhYmVsUG9vbC5nZXQoJ2NoYXJ0X3lfdGd0Jyk/LnNldE9yaWdpbigxLCAwLjUpLnNldFBvc2l0aW9uKHBsb3RYIC0gNSwgdmFsVG9ZKDIpKTtcbiAgICB0aGlzLmxhYmVsUG9vbC5nZXQoJ2NoYXJ0X3lfbG8nKT8uc2V0T3JpZ2luKDEsIDAuNSkuc2V0UG9zaXRpb24ocGxvdFggLSA1LCB2YWxUb1koMCkpO1xuXG4gICAgLy8gQ29tYmluZSByZWNlbnQgaGlzdG9yeSAodXAgdG8gMTQgcXVhcnRlcnMpICsgNCBwcm9qZWN0ZWQgcXVhcnRlcnNcbiAgICBjb25zdCBoaXN0ID0gc25hcC5oaXN0b3J5LnNsaWNlKC0xNCk7XG4gICAgY29uc3QgcHJvaiA9IHNuYXAucHJvamVjdGlvbnM7XG4gICAgY29uc3QgdG90YWxDb2xzID0gTWF0aC5tYXgoOCwgaGlzdC5sZW5ndGggKyBwcm9qLmxlbmd0aCAtIDEpO1xuICAgIGNvbnN0IGNvbFggPSAoaTogbnVtYmVyKSA9PiBwbG90WCArIChpIC8gdG90YWxDb2xzKSAqIHBsb3RXO1xuXG4gICAgLy8gRGl2aWRlciBsaW5lIGF0IGN1cnJlbnQgcXVhcnRlciAoXCJOT1dcIilcbiAgICBjb25zdCBub3dJZHggPSBoaXN0Lmxlbmd0aCAtIDE7XG4gICAgY29uc3Qgbm93WCA9IGNvbFgobm93SWR4KTtcbiAgICBnLmxpbmVTdHlsZSgxLCAweGM4YTQ1YywgMC40KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKG5vd1gsIHBsb3RZKTtcbiAgICBnLmxpbmVUbyhub3dYLCBwbG90WSArIHBsb3RIKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEhlbHBlciB0byBkcmF3IHNvbGlkIGhpc3RvcnkgKyBkYXNoZWQgcHJvamVjdGlvblxuICAgIGNvbnN0IGRyYXdTZXJpZXMgPSAoXG4gICAgICBoaXN0VmFsczogbnVtYmVyW10sXG4gICAgICBwcm9qVmFsczogbnVtYmVyW10sXG4gICAgICBjb2xvcjogbnVtYmVyLFxuICAgICAgd2lkdGg6IG51bWJlclxuICAgICkgPT4ge1xuICAgICAgaWYgKGhpc3RWYWxzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIGcubGluZVN0eWxlKHdpZHRoLCBjb2xvciwgMC45NSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaGlzdFZhbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBjb25zdCBweCA9IGNvbFgoaSk7XG4gICAgICAgICAgY29uc3QgcHkgPSB2YWxUb1koaGlzdFZhbHNbaV0pO1xuICAgICAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgICAgfVxuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICAgIC8vIERhc2hlZCBwcm9qZWN0aW9uIHNlZ21lbnRcbiAgICAgIGlmIChoaXN0VmFscy5sZW5ndGggPj0gMSAmJiBwcm9qVmFscy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGcubGluZVN0eWxlKHdpZHRoICogMC44NSwgY29sb3IsIDAuNTIpO1xuICAgICAgICBsZXQgcHJldlggPSBjb2xYKGhpc3RWYWxzLmxlbmd0aCAtIDEpO1xuICAgICAgICBsZXQgcHJldlkgPSB2YWxUb1koaGlzdFZhbHNbaGlzdFZhbHMubGVuZ3RoIC0gMV0pO1xuICAgICAgICBmb3IgKGxldCBqID0gMDsgaiA8IHByb2pWYWxzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgY29uc3QgbnggPSBjb2xYKGhpc3RWYWxzLmxlbmd0aCArIGopO1xuICAgICAgICAgIGNvbnN0IG55ID0gdmFsVG9ZKHByb2pWYWxzW2pdKTtcbiAgICAgICAgICAvLyBEcmF3IDIgc2hvcnQgZGFzaGVzIHBlciBzZWdtZW50XG4gICAgICAgICAgY29uc3QgbXggPSAocHJldlggKyBueCkgKiAwLjU7XG4gICAgICAgICAgY29uc3QgbXkgPSAocHJldlkgKyBueSkgKiAwLjU7XG4gICAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnLm1vdmVUbyhwcmV2WCwgcHJldlkpO1xuICAgICAgICAgIGcubGluZVRvKHByZXZYICsgKG14IC0gcHJldlgpICogMC43MiwgcHJldlkgKyAobXkgLSBwcmV2WSkgKiAwLjcyKTtcbiAgICAgICAgICBnLm1vdmVUbyhteCwgbXkpO1xuICAgICAgICAgIGcubGluZVRvKG14ICsgKG54IC0gbXgpICogMC43MiwgbXkgKyAobnkgLSBteSkgKiAwLjcyKTtcbiAgICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgICBwcmV2WCA9IG54O1xuICAgICAgICAgIHByZXZZID0gbnk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgZHJhd1NlcmllcyhcbiAgICAgIGhpc3QubWFwKChoKSA9PiBoLnBvbGljeVJhdGUpLFxuICAgICAgcHJvai5tYXAoKHApID0+IHAucG9saWN5UmF0ZSksXG4gICAgICAweGUwYjg2NSxcbiAgICAgIDEuOFxuICAgICk7XG4gICAgZHJhd1NlcmllcyhcbiAgICAgIGhpc3QubWFwKChoKSA9PiBoLnVuZW1wbG95bWVudCksXG4gICAgICBwcm9qLm1hcCgocCkgPT4gcC51bmVtcGxveW1lbnQpLFxuICAgICAgMHg3ZWM0Y2YsXG4gICAgICAyLjJcbiAgICApO1xuICAgIGRyYXdTZXJpZXMoXG4gICAgICBoaXN0Lm1hcCgoaCkgPT4gaC5pbmZsYXRpb24pLFxuICAgICAgcHJvai5tYXAoKHApID0+IHAuaW5mbGF0aW9uKSxcbiAgICAgIDB4ZjA3MTY3LFxuICAgICAgMi40XG4gICAgKTtcblxuICAgIC8vIEN1cnJlbnQtcXVhcnRlciBkb3RzXG4gICAgaWYgKGhpc3QubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgbGFzdCA9IGhpc3RbaGlzdC5sZW5ndGggLSAxXTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZTBiODY1LCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShub3dYLCB2YWxUb1kobGFzdC5wb2xpY3lSYXRlKSwgMyk7XG4gICAgICBnLmZpbGxTdHlsZSgweDdlYzRjZiwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUobm93WCwgdmFsVG9ZKGxhc3QudW5lbXBsb3ltZW50KSwgMy4yKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZjA3MTY3LCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShub3dYLCB2YWxUb1kobGFzdC5pbmZsYXRpb24pLCAzLjQpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEVjb25vbXlFbmdpbmUgfSBmcm9tICcuLi9zaW0vZWNvbm9teSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZCc7XG5pbXBvcnQgeyBCb25kT3BlcmF0aW9uLCBFY29ub215U25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGF0ZUNoYW5nZWQ6IChzbmFwOiBFY29ub215U25hcHNob3QpID0+IHZvaWQ7XG4gIG9uU2F2ZUJlc3Q6IChiZXN0U2NvcmU6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGVuZ2luZTogRWNvbm9teUVuZ2luZTtcbiAgcHJpdmF0ZSBzb3VuZDogU291bmRDb250cm9sbGVyO1xuICBwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgYXV0b1BsYXlBY2N1bSA9IDA7XG4gIHByaXZhdGUgdm90ZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9wUXVhcnRlciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9wR2RwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb3BDcmVkVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb3BDcmVkQmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb3BTY29yZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSGVscEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxTaG9ja0Jhbm5lciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2hvY2tUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2hvY2tCb2R5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTaG9ja1RhZyE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxGZWVkYmFja1RvYXN0ITogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gTGV2ZXIgY29udHJvbHNcbiAgcHJpdmF0ZSBlbFJhdGVWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJhdGVSZWFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSYXRlU2xpZGVyITogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJhdGVEb3duITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSYXRlVXAhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsQm9uZFFlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCb25kTmV1dCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQm9uZFF0ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFJlc2VydmVWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJlc2VydmVNdWx0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSZXNlcnZlRG93biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsUmVzZXJ2ZVVwITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFN0YW5jZUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxOZXh0UXVhcnRlckJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQXV0b0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIE1vZGFsc1xuICBwcml2YXRlIGVsSGVhcmluZ092ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEhlYXJpbmdUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEhlYXJpbmdUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSGVhcmluZ1F1b3RlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIZWFyaW5nT3B0aW9ucyE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxWb3RlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVm90ZVJlYXNvbiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVm90ZUF5ZUNvdW50ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWb3RlTmF5Q291bnQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZvdGVBeWVCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZvdGVOYXlCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZvdGVUZXN0aW1vbnlCb3ghOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZvdGVPdXRjb21lQm94ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxWb3RlQ29udGludWVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsRW5kT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRW5kQmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZFRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRSZWFzb24hOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZFN0YXRzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRFbmRsZXNzQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRSZXN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbEhlbHBPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIZWxwQ2xvc2VCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhc3RIZWFyaW5nSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RWb3RlUGhhc2U6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGVuZ2luZTogRWNvbm9teUVuZ2luZSwgc291bmQ6IFNvdW5kQ29udHJvbGxlciwgY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmVuZ2luZSA9IGVuZ2luZTtcbiAgICB0aGlzLnNvdW5kID0gc291bmQ7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXIodGhpcy5lbmdpbmUuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIHE8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIEhVRCBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbCBhcyBUO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRG9tKCk6IHZvaWQge1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkgPSB0aGlzLnEoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmVsVG9wUXVhcnRlciA9IHRoaXMucSgnaHVkLXF1YXJ0ZXInKTtcbiAgICB0aGlzLmVsVG9wR2RwID0gdGhpcy5xKCdodWQtZ2RwJyk7XG4gICAgdGhpcy5lbFRvcENyZWRWYWwgPSB0aGlzLnEoJ2h1ZC1jcmVkLXZhbCcpO1xuICAgIHRoaXMuZWxUb3BDcmVkQmFyID0gdGhpcy5xKCdodWQtY3JlZC1iYXInKTtcbiAgICB0aGlzLmVsVG9wU2NvcmUgPSB0aGlzLnEoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuZWxNdXRlQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgICB0aGlzLmVsSGVscEJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1oZWxwJyk7XG5cbiAgICB0aGlzLmVsU2hvY2tCYW5uZXIgPSB0aGlzLnEoJ3Nob2NrLWJhbm5lcicpO1xuICAgIHRoaXMuZWxTaG9ja1RpdGxlID0gdGhpcy5xKCdzaG9jay10aXRsZScpO1xuICAgIHRoaXMuZWxTaG9ja0JvZHkgPSB0aGlzLnEoJ3Nob2NrLWJvZHknKTtcbiAgICB0aGlzLmVsU2hvY2tUYWcgPSB0aGlzLnEoJ3Nob2NrLXRhZycpO1xuICAgIHRoaXMuZWxGZWVkYmFja1RvYXN0ID0gdGhpcy5xKCdmZWVkYmFjay10b2FzdCcpO1xuXG4gICAgdGhpcy5lbFJhdGVWYWwgPSB0aGlzLnEoJ3JhdGUtdmFsJyk7XG4gICAgdGhpcy5lbFJhdGVSZWFsID0gdGhpcy5xKCdyYXRlLXJlYWwnKTtcbiAgICB0aGlzLmVsUmF0ZVNsaWRlciA9IHRoaXMucTxIVE1MSW5wdXRFbGVtZW50PigncmF0ZS1zbGlkZXInKTtcbiAgICB0aGlzLmVsUmF0ZURvd24gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdyYXRlLWRvd24nKTtcbiAgICB0aGlzLmVsUmF0ZVVwID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PigncmF0ZS11cCcpO1xuXG4gICAgdGhpcy5lbEJvbmRRZSA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2JvbmQtcWUnKTtcbiAgICB0aGlzLmVsQm9uZE5ldXQgPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdib25kLW5ldXRyYWwnKTtcbiAgICB0aGlzLmVsQm9uZFF0ID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYm9uZC1xdCcpO1xuXG4gICAgdGhpcy5lbFJlc2VydmVWYWwgPSB0aGlzLnEoJ3Jlc2VydmUtdmFsJyk7XG4gICAgdGhpcy5lbFJlc2VydmVNdWx0ID0gdGhpcy5xKCdyZXNlcnZlLW11bHQnKTtcbiAgICB0aGlzLmVsUmVzZXJ2ZURvd24gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdyZXNlcnZlLWRvd24nKTtcbiAgICB0aGlzLmVsUmVzZXJ2ZVVwID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PigncmVzZXJ2ZS11cCcpO1xuXG4gICAgdGhpcy5lbFN0YW5jZUJhZGdlID0gdGhpcy5xKCdzdGFuY2UtYmFkZ2UnKTtcbiAgICB0aGlzLmVsTmV4dFF1YXJ0ZXJCdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbmV4dC1xdWFydGVyJyk7XG4gICAgdGhpcy5lbEF1dG9CdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYXV0by1wbGF5Jyk7XG5cbiAgICB0aGlzLmVsSGVhcmluZ092ZXJsYXkgPSB0aGlzLnEoJ2hlYXJpbmctb3ZlcmxheScpO1xuICAgIHRoaXMuZWxIZWFyaW5nVGFnID0gdGhpcy5xKCdoZWFyaW5nLXRhZycpO1xuICAgIHRoaXMuZWxIZWFyaW5nVGl0bGUgPSB0aGlzLnEoJ2hlYXJpbmctdGl0bGUnKTtcbiAgICB0aGlzLmVsSGVhcmluZ1F1b3RlID0gdGhpcy5xKCdoZWFyaW5nLXF1b3RlJyk7XG4gICAgdGhpcy5lbEhlYXJpbmdPcHRpb25zID0gdGhpcy5xKCdoZWFyaW5nLW9wdGlvbnMnKTtcblxuICAgIHRoaXMuZWxWb3RlT3ZlcmxheSA9IHRoaXMucSgndm90ZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbFZvdGVSZWFzb24gPSB0aGlzLnEoJ3ZvdGUtcmVhc29uJyk7XG4gICAgdGhpcy5lbFZvdGVBeWVDb3VudCA9IHRoaXMucSgndm90ZS1heWUtY291bnQnKTtcbiAgICB0aGlzLmVsVm90ZU5heUNvdW50ID0gdGhpcy5xKCd2b3RlLW5heS1jb3VudCcpO1xuICAgIHRoaXMuZWxWb3RlQXllQmFyID0gdGhpcy5xKCd2b3RlLWF5ZS1iYXInKTtcbiAgICB0aGlzLmVsVm90ZU5heUJhciA9IHRoaXMucSgndm90ZS1uYXktYmFyJyk7XG4gICAgdGhpcy5lbFZvdGVUZXN0aW1vbnlCb3ggPSB0aGlzLnEoJ3ZvdGUtdGVzdGltb255LWJveCcpO1xuICAgIHRoaXMuZWxWb3RlT3V0Y29tZUJveCA9IHRoaXMucSgndm90ZS1vdXRjb21lLWJveCcpO1xuICAgIHRoaXMuZWxWb3RlQ29udGludWVCdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tdm90ZS1jb250aW51ZScpO1xuXG4gICAgdGhpcy5lbEVuZE92ZXJsYXkgPSB0aGlzLnEoJ2VuZC1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbEVuZEJhZGdlID0gdGhpcy5xKCdlbmQtYmFkZ2UnKTtcbiAgICB0aGlzLmVsRW5kVGl0bGUgPSB0aGlzLnEoJ2VuZC10aXRsZScpO1xuICAgIHRoaXMuZWxFbmRSZWFzb24gPSB0aGlzLnEoJ2VuZC1yZWFzb24nKTtcbiAgICB0aGlzLmVsRW5kU3RhdHMgPSB0aGlzLnEoJ2VuZC1zdGF0cycpO1xuICAgIHRoaXMuZWxFbmRFbmRsZXNzQnRuID0gdGhpcy5xPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWVuZC1lbmRsZXNzJyk7XG4gICAgdGhpcy5lbEVuZFJlc3RhcnRCdG4gPSB0aGlzLnE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZW5kLXJlc3RhcnQnKTtcblxuICAgIHRoaXMuZWxIZWxwT3ZlcmxheSA9IHRoaXMucSgnaGVscC1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbEhlbHBDbG9zZUJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1oZWxwLWNsb3NlJyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gVGl0bGUgQ1RBIFx1MjAxNCBzdGFydCBpbW1lZGlhdGVseSBvbiBjbGljay90YXBcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMucTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydC1nYW1lJyk7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3F1YXJ0ZXInKTtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0RnJvbVRpdGxlKCk7XG4gICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIFBvbGljeSBSYXRlIGNvbnRyb2xzXG4gICAgdGhpcy5lbFJhdGVTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRQb2xpY3lSYXRlKHBhcnNlRmxvYXQodGhpcy5lbFJhdGVTbGlkZXIudmFsdWUpKTtcbiAgICAgIHRoaXMuc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsUmF0ZURvd24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5hZGp1c3RQb2xpY3lSYXRlKC0wLjI1KTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnbGV2ZXInKTtcbiAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbFJhdGVVcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZW5naW5lLmFkanVzdFBvbGljeVJhdGUoMC4yNSk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2xldmVyJyk7XG4gICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIE9wZW4tTWFya2V0IEJvbmQgT3BlcmF0aW9uc1xuICAgIGNvbnN0IGJpbmRCb25kID0gKGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQsIG9wOiBCb25kT3BlcmF0aW9uKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5lbmdpbmUuc2V0Qm9uZE9wcyhvcCk7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnYm9uZCcpO1xuICAgICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH07XG4gICAgYmluZEJvbmQodGhpcy5lbEJvbmRRZSwgJ1FFJyk7XG4gICAgYmluZEJvbmQodGhpcy5lbEJvbmROZXV0LCAnTkVVVFJBTCcpO1xuICAgIGJpbmRCb25kKHRoaXMuZWxCb25kUXQsICdRVCcpO1xuXG4gICAgLy8gUmVzZXJ2ZSBSZXF1aXJlbWVudHNcbiAgICB0aGlzLmVsUmVzZXJ2ZURvd24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5hZGp1c3RSZXNlcnZlUmF0aW8oLTIpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdsZXZlcicpO1xuICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsUmVzZXJ2ZVVwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5lbmdpbmUuYWRqdXN0UmVzZXJ2ZVJhdGlvKDIpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdsZXZlcicpO1xuICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBZHZhbmNlIFF1YXJ0ZXIgJiBBdXRvLVBsYXlcbiAgICB0aGlzLmVsTmV4dFF1YXJ0ZXJCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmhhbmRsZUFkdmFuY2VRdWFydGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQXV0b0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZW5naW5lLnRvZ2dsZUF1dG9QbGF5KCk7XG4gICAgICB0aGlzLmF1dG9QbGF5QWNjdW0gPSAwO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0aWNrJyk7XG4gICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIE11dGUgJiBIZWxwXG4gICAgdGhpcy5lbE11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTyBPRkYnIDogJ0FVRElPIE9OJztcbiAgICAgIHRoaXMuZWxNdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEhlbHBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RpY2snKTtcbiAgICAgIHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxIZWxwQ2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RpY2snKTtcbiAgICAgIHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMucSgnYnRuLWRpc21pc3Mtc2hvY2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLmRpc21pc3NTaG9jaygpO1xuICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBWb3RlIGNvbnRpbnVlXG4gICAgdGhpcy5lbFZvdGVDb250aW51ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnZ2F2ZWwnKTtcbiAgICAgIHRoaXMuZW5naW5lLmZpbmFsaXplVm90ZSgpO1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdnYW1lb3ZlcicpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBFbmQgc2NyZWVuIGFjdGlvbnNcbiAgICB0aGlzLmVsRW5kRW5kbGVzc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgncXVhcnRlcicpO1xuICAgICAgdGhpcy5lbmdpbmUuY29udGludWVFbmRsZXNzKCk7XG4gICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxFbmRSZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdxdWFydGVyJyk7XG4gICAgICB0aGlzLnJlc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdxdWFydGVyJyk7XG4gICAgICAgIHRoaXMuZW5naW5lLnN0YXJ0RnJvbVRpdGxlKCk7XG4gICAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5jb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmVsSGVscE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlQWR2YW5jZVF1YXJ0ZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UCcpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUudG9nZ2xlQXV0b1BsYXkoKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0aWNrJyk7XG4gICAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1VwJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZW5naW5lLmFkanVzdFBvbGljeVJhdGUoMC4yNSk7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnbGV2ZXInKTtcbiAgICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmVuZ2luZS5hZGp1c3RQb2xpY3lSYXRlKC0wLjI1KTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdsZXZlcicpO1xuICAgICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UScpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUuc2V0Qm9uZE9wcygnUUUnKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdib25kJyk7XG4gICAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlXJykge1xuICAgICAgICB0aGlzLmVuZ2luZS5zZXRCb25kT3BzKCdORVVUUkFMJyk7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnYm9uZCcpO1xuICAgICAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5RScpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUuc2V0Qm9uZE9wcygnUVQnKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdib25kJyk7XG4gICAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmVsTXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPIE9GRicgOiAnQVVESU8gT04nO1xuICAgICAgICB0aGlzLmVsTXV0ZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RIZWFyaW5nSWQgPSBudWxsO1xuICAgIHRoaXMubGFzdFZvdGVQaGFzZSA9IG51bGw7XG4gICAgdGhpcy5hdXRvUGxheUFjY3VtID0gMDtcbiAgICB0aGlzLnZvdGVBY2N1bSA9IDA7XG4gICAgdGhpcy5lbmdpbmUucmVzZXQoJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmVtaXRBbmRSZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVBZHZhbmNlUXVhcnRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBldiA9IHRoaXMuZW5naW5lLmFkdmFuY2VRdWFydGVyKCk7XG4gICAgaWYgKGV2LmdhbWVvdmVyKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2dhbWVvdmVyJyk7XG4gICAgfSBlbHNlIGlmIChldi52aWN0b3J5KSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3ZpY3RvcnknKTtcbiAgICB9IGVsc2UgaWYgKGV2LnZvdGVUcmlnZ2VyZWQgfHwgZXYuaGVhcmluZ1RyaWdnZXJlZCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdnYXZlbCcpO1xuICAgIH0gZWxzZSBpZiAoZXYuc2hvY2tUcmlnZ2VyZWQpIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnc2hvY2snKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdxdWFydGVyJyk7XG4gICAgfVxuXG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlQmVzdChzbmFwLmJlc3RTY29yZSk7XG4gICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gIH1cblxuICAvKiogQ2FsbGVkIGV2ZXJ5IGZyYW1lIGJ5IENvbnNvbGVTY2VuZSAob3Igd2luZG93LmdhbWUuc2ltKSAqL1xuICBwdWJsaWMgdGljayhkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAncGxheWluZycgJiYgc25hcC5hdXRvUGxheSkge1xuICAgICAgdGhpcy5hdXRvUGxheUFjY3VtICs9IGR0U2Vjb25kcztcbiAgICAgIGlmICh0aGlzLmF1dG9QbGF5QWNjdW0gPj0gMi4yKSB7XG4gICAgICAgIHRoaXMuYXV0b1BsYXlBY2N1bSA9IDA7XG4gICAgICAgIHRoaXMuaGFuZGxlQWR2YW5jZVF1YXJ0ZXIoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdXRvUGxheUFjY3VtID0gMDtcbiAgICB9XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd2b3RlJyAmJiBzbmFwLnZvdGU/LnBoYXNlID09PSAnY291bnRpbmcnKSB7XG4gICAgICB0aGlzLnZvdGVBY2N1bSArPSBkdFNlY29uZHM7XG4gICAgICBpZiAodGhpcy52b3RlQWNjdW0gPj0gMC4wNTUpIHtcbiAgICAgICAgdGhpcy52b3RlQWNjdW0gPSAwO1xuICAgICAgICBjb25zdCBzdGVwID0gdGhpcy5lbmdpbmUuc3RlcFZvdGVUYWxseSgyKTtcbiAgICAgICAgaWYgKHN0ZXAudGlja2VkKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd2b3RlVGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgICB9XG4gICAgICAgIGlmIChzdGVwLmZpbmlzaGVkKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KHN0ZXAucGFzc2VkID8gJ2dhbWVvdmVyJyA6ICd2aWN0b3J5Jyk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGVtaXRBbmRSZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5yZW5kZXIoc25hcCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoc25hcCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNuYXA6IEVjb25vbXlTbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIG92ZXJsYXkgXHUyMDE0IGhpZGUgZ2FtZXBsYXkgSFVEIGNocm9tZSB3aGlsZSBvbiB0aXRsZSBzbyBvbmx5IGxpdmUgUGhhc2VyIGNhbnZhcyBzaG93cyBiZWhpbmRcbiAgICBjb25zdCBpc1RpdGxlID0gc25hcC5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLnRvcC1iYXInKT8uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLmxldmVyLWRlY2snKT8uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG5cbiAgICAvLyBUb3AgdGVsZW1ldHJ5IHJpYmJvblxuICAgIGNvbnN0IHFJblllYXIgPSAoKHNuYXAucXVhcnRlciAtIDEpICUgNCkgKyAxO1xuICAgIGNvbnN0IHlyID0gTWF0aC5mbG9vcigoc25hcC5xdWFydGVyIC0gMSkgLyA0KSArIDE7XG4gICAgY29uc3QgdGVybVN1ZmZpeCA9IHNuYXAuZW5kbGVzc01vZGUgPyAnIFx1MDBCNyBFTkRMRVNTJyA6IGAgLyA1YDtcbiAgICB0aGlzLmVsVG9wUXVhcnRlci50ZXh0Q29udGVudCA9IGBRJHtxSW5ZZWFyfSBcdTAwQjcgWVIgJHt5cn0ke3Rlcm1TdWZmaXh9YDtcblxuICAgIGNvbnN0IGdkcFNpZ24gPSBzbmFwLmdkcEdyb3d0aCA+PSAwID8gJysnIDogJyc7XG4gICAgdGhpcy5lbFRvcEdkcC50ZXh0Q29udGVudCA9IGAke2dkcFNpZ259JHtzbmFwLmdkcEdyb3d0aC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuZWxUb3BHZHAuY2xhc3NOYW1lID1cbiAgICAgICdtZXRyaWMtdmFsICcgKyAoc25hcC5nZHBHcm93dGggPCAwID8gJ2RhbmdlcicgOiBzbmFwLmdkcEdyb3d0aCA+PSAxLjUgPyAnZ29vZCcgOiAnd2FybicpO1xuXG4gICAgdGhpcy5lbFRvcENyZWRWYWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLmNyZWRpYmlsaXR5fSVgO1xuICAgIHRoaXMuZWxUb3BDcmVkQmFyLnN0eWxlLndpZHRoID0gYCR7c25hcC5jcmVkaWJpbGl0eX0lYDtcbiAgICB0aGlzLmVsVG9wQ3JlZEJhci5jbGFzc05hbWUgPVxuICAgICAgJ2NyZWQtZmlsbCAnICsgKHNuYXAuY3JlZGliaWxpdHkgPD0gMzUgPyAnZGFuZ2VyJyA6IHNuYXAuY3JlZGliaWxpdHkgPD0gNTggPyAnd2FybicgOiAnZ29vZCcpO1xuXG4gICAgdGhpcy5lbFRvcFNjb3JlLnRleHRDb250ZW50ID0gYCR7c25hcC5zY29yZX1gO1xuXG4gICAgLy8gU2hvY2sgYmFubmVyXG4gICAgaWYgKHNuYXAuYWN0aXZlU2hvY2sgJiYgc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5lbFNob2NrQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbFNob2NrQmFubmVyLmRhdGFzZXQuc2V2ZXJpdHkgPSBzbmFwLmFjdGl2ZVNob2NrLnNldmVyaXR5O1xuICAgICAgdGhpcy5lbFNob2NrVGl0bGUudGV4dENvbnRlbnQgPSBzbmFwLmFjdGl2ZVNob2NrLnRpdGxlO1xuICAgICAgdGhpcy5lbFNob2NrQm9keS50ZXh0Q29udGVudCA9IHNuYXAuYWN0aXZlU2hvY2suaGVhZGxpbmU7XG4gICAgICBjb25zdCBwYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICAgIGlmIChzbmFwLmFjdGl2ZVNob2NrLmluZmxhdGlvbkRlbHRhICE9PSAwKSB7XG4gICAgICAgIHBhcnRzLnB1c2goXG4gICAgICAgICAgYENQSSAke3NuYXAuYWN0aXZlU2hvY2suaW5mbGF0aW9uRGVsdGEgPiAwID8gJysnIDogJyd9JHtzbmFwLmFjdGl2ZVNob2NrLmluZmxhdGlvbkRlbHRhLnRvRml4ZWQoMSl9JWBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIGlmIChzbmFwLmFjdGl2ZVNob2NrLnVuZW1wbG95bWVudERlbHRhICE9PSAwKSB7XG4gICAgICAgIHBhcnRzLnB1c2goXG4gICAgICAgICAgYFVORU1QICR7c25hcC5hY3RpdmVTaG9jay51bmVtcGxveW1lbnREZWx0YSA+IDAgPyAnKycgOiAnJ30ke3NuYXAuYWN0aXZlU2hvY2sudW5lbXBsb3ltZW50RGVsdGEudG9GaXhlZCgxKX0lYFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgaWYgKHNuYXAuYWN0aXZlU2hvY2suZ2RwRGVsdGEgIT09IDApIHtcbiAgICAgICAgcGFydHMucHVzaChcbiAgICAgICAgICBgR0RQICR7c25hcC5hY3RpdmVTaG9jay5nZHBEZWx0YSA+IDAgPyAnKycgOiAnJ30ke3NuYXAuYWN0aXZlU2hvY2suZ2RwRGVsdGEudG9GaXhlZCgxKX0lYFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5lbFNob2NrVGFnLnRleHRDb250ZW50ID0gcGFydHMuam9pbignIFx1MDBCNyAnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFNob2NrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIEhlYXJpbmcgZmVlZGJhY2sgdG9hc3RcbiAgICBpZiAoc25hcC5oZWFyaW5nRmVlZGJhY2sgJiYgc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5lbEZlZWRiYWNrVG9hc3QudGV4dENvbnRlbnQgPSBzbmFwLmhlYXJpbmdGZWVkYmFjaztcbiAgICAgIHRoaXMuZWxGZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gTGV2ZXIgQ29udHJvbHNcbiAgICB0aGlzLmVsUmF0ZVZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAucG9saWN5UmF0ZS50b0ZpeGVkKDIpfSVgO1xuICAgIGNvbnN0IHJlYWxSYXRlID0gc25hcC5wb2xpY3lSYXRlIC0gc25hcC5pbmZsYXRpb25FeHBlY3RhdGlvbnM7XG4gICAgdGhpcy5lbFJhdGVSZWFsLnRleHRDb250ZW50ID0gYFJlYWwgJHtyZWFsUmF0ZSA+PSAwID8gJysnIDogJyd9JHtyZWFsUmF0ZS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuZWxSYXRlU2xpZGVyLnZhbHVlID0gc25hcC5wb2xpY3lSYXRlLnRvRml4ZWQoMik7XG5cbiAgICB0aGlzLmVsQm9uZFFlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuYm9uZE9wcyA9PT0gJ1FFJyk7XG4gICAgdGhpcy5lbEJvbmROZXV0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuYm9uZE9wcyA9PT0gJ05FVVRSQUwnKTtcbiAgICB0aGlzLmVsQm9uZFF0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuYm9uZE9wcyA9PT0gJ1FUJyk7XG5cbiAgICB0aGlzLmVsUmVzZXJ2ZVZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAucmVzZXJ2ZVJhdGlvfSVgO1xuICAgIHRoaXMuZWxSZXNlcnZlTXVsdC50ZXh0Q29udGVudCA9IGBNdWx0ICR7KDEwMCAvIHNuYXAucmVzZXJ2ZVJhdGlvKS50b0ZpeGVkKDEpfVx1MDBEN2A7XG5cbiAgICB0aGlzLmVsU3RhbmNlQmFkZ2UudGV4dENvbnRlbnQgPSBzbmFwLnN0YW5jZUxhYmVsO1xuICAgIHRoaXMuZWxTdGFuY2VCYWRnZS5jbGFzc05hbWUgPVxuICAgICAgJ3N0YW5jZS1waWxsICcgK1xuICAgICAgKHNuYXAubmV0U3RhbmNlID4gMC4zNSA/ICd0aWdodCcgOiBzbmFwLm5ldFN0YW5jZSA8IC0wLjM1ID8gJ2Vhc2UnIDogJ25ldXRyYWwnKTtcblxuICAgIHRoaXMuZWxBdXRvQnRuLnRleHRDb250ZW50ID0gc25hcC5hdXRvUGxheSA/ICdQQVVTRSBBVVRPJyA6ICdBVVRPLVJVTic7XG4gICAgdGhpcy5lbEF1dG9CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5hdXRvUGxheSk7XG5cbiAgICAvLyBDb21taXR0ZWUgSGVhcmluZyBPdmVybGF5XG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAnaGVhcmluZycgJiYgc25hcC5hY3RpdmVIZWFyaW5nKSB7XG4gICAgICB0aGlzLmVsSGVhcmluZ092ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5sYXN0SGVhcmluZ0lkICE9PSBzbmFwLmFjdGl2ZUhlYXJpbmcuaWQgKyAnXycgKyBzbmFwLnF1YXJ0ZXIpIHtcbiAgICAgICAgdGhpcy5sYXN0SGVhcmluZ0lkID0gc25hcC5hY3RpdmVIZWFyaW5nLmlkICsgJ18nICsgc25hcC5xdWFydGVyO1xuICAgICAgICB0aGlzLmVsSGVhcmluZ1RhZy50ZXh0Q29udGVudCA9IHNuYXAuYWN0aXZlSGVhcmluZy5jb250ZXh0VGFnO1xuICAgICAgICB0aGlzLmVsSGVhcmluZ1RpdGxlLnRleHRDb250ZW50ID0gc25hcC5hY3RpdmVIZWFyaW5nLnRpdGxlO1xuICAgICAgICB0aGlzLmVsSGVhcmluZ1F1b3RlLnRleHRDb250ZW50ID0gYFx1MjAxQyR7c25hcC5hY3RpdmVIZWFyaW5nLmNoYWlyUXVvdGV9XHUyMDFEYDtcbiAgICAgICAgdGhpcy5lbEhlYXJpbmdPcHRpb25zLmlubmVySFRNTCA9ICcnO1xuICAgICAgICBmb3IgKGNvbnN0IG9wdCBvZiBzbmFwLmFjdGl2ZUhlYXJpbmcub3B0aW9ucykge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdoZWFyaW5nLWNob2ljZS1idG4nO1xuICAgICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaG9pY2UtbWFpblwiPiR7b3B0LmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImNob2ljZS1zdWJcIj4ke29wdC5zdWJsYWJlbH08L3NwYW4+YDtcbiAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2xldmVyJyk7XG4gICAgICAgICAgICB0aGlzLmVuZ2luZS5yZXNvbHZlSGVhcmluZ09wdGlvbihvcHQuaWQpO1xuICAgICAgICAgICAgY29uc3QgYWZ0ZXIgPSB0aGlzLmVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgICAgICAgaWYgKGFmdGVyLnNjcmVlbiA9PT0gJ3ZvdGUnKSB7XG4gICAgICAgICAgICAgIHRoaXMuc291bmQucGxheSgnZ2F2ZWwnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuZW1pdEFuZFJlbmRlcigpO1xuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMuZWxIZWFyaW5nT3B0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxIZWFyaW5nT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBFbWVyZ2VuY3kgSW5kZXBlbmRlbmNlIFZvdGUgT3ZlcmxheVxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3ZvdGUnICYmIHNuYXAudm90ZSkge1xuICAgICAgdGhpcy5lbFZvdGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbFZvdGVSZWFzb24udGV4dENvbnRlbnQgPSBzbmFwLnZvdGUucmVhc29uO1xuICAgICAgdGhpcy5lbFZvdGVBeWVDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAudm90ZS5heWVWb3Rlc31gO1xuICAgICAgdGhpcy5lbFZvdGVOYXlDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAudm90ZS5uYXlWb3Rlc31gO1xuICAgICAgdGhpcy5lbFZvdGVBeWVCYXIuc3R5bGUud2lkdGggPSBgJHtzbmFwLnZvdGUuYXllVm90ZXN9JWA7XG4gICAgICB0aGlzLmVsVm90ZU5heUJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAudm90ZS5uYXlWb3Rlc30lYDtcblxuICAgICAgaWYgKHRoaXMubGFzdFZvdGVQaGFzZSAhPT0gc25hcC52b3RlLnBoYXNlKSB7XG4gICAgICAgIHRoaXMubGFzdFZvdGVQaGFzZSA9IHNuYXAudm90ZS5waGFzZTtcbiAgICAgICAgaWYgKHNuYXAudm90ZS5waGFzZSA9PT0gJ3Rlc3RpbW9ueScpIHtcbiAgICAgICAgICB0aGlzLmVsVm90ZVRlc3RpbW9ueUJveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLmVsVm90ZU91dGNvbWVCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5lbFZvdGVUZXN0aW1vbnlCb3guaW5uZXJIVE1MID1cbiAgICAgICAgICAgICc8ZGl2IGNsYXNzPVwidm90ZS1zdWJoZWFkXCI+RklOQUwgRU1FUkdFTkNZIFRFU1RJTU9OWSBcdTIwMTQgU1dBWSBVTkRFQ0lERUQgTEVHSVNMQVRPUlM8L2Rpdj4nO1xuICAgICAgICAgIGZvciAoY29uc3Qgb3B0IG9mIHNuYXAudm90ZS50ZXN0aW1vbnlPcHRpb25zKSB7XG4gICAgICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2hlYXJpbmctY2hvaWNlLWJ0bic7XG4gICAgICAgICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hvaWNlLW1haW5cIj4ke29wdC5sYWJlbH08L3NwYW4+PHNwYW4gY2xhc3M9XCJjaG9pY2Utc3ViXCI+JHtvcHQuc3VibGFiZWx9PC9zcGFuPmA7XG4gICAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICAgIHRoaXMuc291bmQucGxheSgnZ2F2ZWwnKTtcbiAgICAgICAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRWb3RlUm9sbENhbGwob3B0LmlkKTtcbiAgICAgICAgICAgICAgdGhpcy5lbWl0QW5kUmVuZGVyKCk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHRoaXMuZWxWb3RlVGVzdGltb255Qm94LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKHNuYXAudm90ZS5waGFzZSA9PT0gJ2NvdW50aW5nJykge1xuICAgICAgICAgIHRoaXMuZWxWb3RlVGVzdGltb255Qm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuZWxWb3RlT3V0Y29tZUJveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLmVsVm90ZU91dGNvbWVCb3gudGV4dENvbnRlbnQgPVxuICAgICAgICAgICAgc25hcC52b3RlLnNlbGVjdGVkT3V0Y29tZSArICcgUm9sbCBjYWxsIGluIHByb2dyZXNzXHUyMDI2ICg1MSBBWUUgc3RyaXBzIGluZGVwZW5kZW5jZSknO1xuICAgICAgICAgIHRoaXMuZWxWb3RlQ29udGludWVCdG4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5lbFZvdGVUZXN0aW1vbnlCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5lbFZvdGVPdXRjb21lQm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuZWxWb3RlT3V0Y29tZUJveC50ZXh0Q29udGVudCA9IHNuYXAudm90ZS5wYXNzZWRcbiAgICAgICAgICAgID8gYEJJTEwgUEFTU0VEICgke3NuYXAudm90ZS5heWVWb3Rlc31cdTIwMTMke3NuYXAudm90ZS5uYXlWb3Rlc30pOiBDZW50cmFsIEJhbmsgSW5kZXBlbmRlbmNlIFJldm9rZWQuYFxuICAgICAgICAgICAgOiBgQklMTCBERUZFQVRFRCAoJHtzbmFwLnZvdGUubmF5Vm90ZXN9XHUyMDEzJHtzbmFwLnZvdGUuYXllVm90ZXN9KTogSW5kZXBlbmRlbmNlIFJldGFpbmVkIWA7XG4gICAgICAgICAgdGhpcy5lbFZvdGVDb250aW51ZUJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLmVsVm90ZUNvbnRpbnVlQnRuLnRleHRDb250ZW50ID0gc25hcC52b3RlLnBhc3NlZFxuICAgICAgICAgICAgPyAnQUNDRVBUIFZFUkRJQ1QnXG4gICAgICAgICAgICA6ICdSRVRVUk4gVE8gSEVMTSc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFZvdGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5sYXN0Vm90ZVBoYXNlID0gbnVsbDtcbiAgICB9XG5cbiAgICAvLyBFbmQtb2YtVGVybSAvIEdhbWUgT3ZlciBPdmVybGF5XG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAndmljdG9yeScgfHwgc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZWxFbmRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgaXNXaW4gPSBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5lbEVuZEJhZGdlLnRleHRDb250ZW50ID0gaXNXaW4gPyBgR1JBREUgJHtzbmFwLmdyYWRlfWAgOiAnVEVSTSBFTkRFRCc7XG4gICAgICB0aGlzLmVsRW5kQmFkZ2UuY2xhc3NOYW1lID0gJ2VuZC1iYWRnZSAnICsgKGlzV2luID8gJ3dpbicgOiAnbG9zcycpO1xuICAgICAgdGhpcy5lbEVuZFRpdGxlLnRleHRDb250ZW50ID0gaXNXaW5cbiAgICAgICAgPyAnU09GVCBMQU5ESU5HIFx1MjAxNCBURVJNIENPTVBMRVRFJ1xuICAgICAgICA6ICdIRUxNIFJFTElOUVVJU0hFRCc7XG4gICAgICB0aGlzLmVsRW5kUmVhc29uLnRleHRDb250ZW50ID0gc25hcC5lbmRSZWFzb247XG4gICAgICB0aGlzLmVsRW5kU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5GSU5BTCBDUEk8L3NwYW4+PHN0cm9uZz4ke3NuYXAuaW5mbGF0aW9uLnRvRml4ZWQoMSl9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5VTkVNUDwvc3Bhbj48c3Ryb25nPiR7c25hcC51bmVtcGxveW1lbnQudG9GaXhlZCgxKX0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuPkNSRURJQklMSVRZPC9zcGFuPjxzdHJvbmc+JHtzbmFwLmNyZWRpYmlsaXR5fSU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4+U0NPUkU8L3NwYW4+PHN0cm9uZz4ke3NuYXAuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5lbEVuZEVuZGxlc3NCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzV2luKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG59XG4iXSwKICAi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

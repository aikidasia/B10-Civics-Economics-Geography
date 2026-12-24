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

  // ../tmp/pf-build-phaser-shim-IBT4b7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-IBT4b7/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var CREDIT_SCALE = ["AAA", "AA", "A", "BBB", "BB", "B", "Junk"];
  var STORM_SPECS = {
    "10yr": { prob: 0.1, baseSurgeM: 1.85, label: "10-Year Surge" },
    "50yr": { prob: 0.02, baseSurgeM: 3.45, label: "50-Year Surge" },
    "100yr": { prob: 0.01, baseSurgeM: 4.85, label: "100-Year Surge" }
  };
  var SEAWALL_CRESTS_M = [0, 2.25, 3.25, 4.25];
  var WETLAND_COSTS_M = [0.9, 1.25, 1.6];
  var SEAWALL_COSTS_M = [1.2, 1.65, 2.1];
  var ELEV_BASE_COSTS_M = {
    shore: [0.9, 1.15, 1.4],
    terrace: [1, 1.25, 1.5],
    ridge: [0.8, 1, 1.2]
  };
  var BUILDINGS = [
    // Zone A: Low-Lying Shore (0-2m)
    { id: "sh-1", zone: "shore", u: 0.39, v: 0.12, spriteKey: "house_shore", baseElevationM: 1.1, propertyValueM: 1.4 },
    { id: "sh-2", zone: "shore", u: 0.44, v: 0.25, spriteKey: "house_shore", baseElevationM: 1.25, propertyValueM: 1.4 },
    { id: "sh-3", zone: "shore", u: 0.48, v: 0.4, spriteKey: "house_shore", baseElevationM: 1.15, propertyValueM: 1.5 },
    { id: "sh-4", zone: "shore", u: 0.49, v: 0.55, spriteKey: "house_shore", baseElevationM: 1.2, propertyValueM: 1.5 },
    { id: "sh-5", zone: "shore", u: 0.45, v: 0.72, spriteKey: "house_shore", baseElevationM: 1.3, propertyValueM: 1.3 },
    { id: "sh-6", zone: "shore", u: 0.42, v: 0.87, spriteKey: "house_shore", baseElevationM: 1.15, propertyValueM: 1.3 },
    // Zone B: Mid-Terrace (2-5m)
    { id: "tr-1", zone: "terrace", u: 0.57, v: 0.14, spriteKey: "house_terrace", baseElevationM: 3.2, propertyValueM: 1.8 },
    { id: "tr-2", zone: "terrace", u: 0.62, v: 0.32, spriteKey: "house_terrace", baseElevationM: 3.35, propertyValueM: 1.8 },
    { id: "tr-3", zone: "terrace", u: 0.67, v: 0.5, spriteKey: "house_terrace", baseElevationM: 3.15, propertyValueM: 1.9 },
    { id: "tr-4", zone: "terrace", u: 0.63, v: 0.69, spriteKey: "house_terrace", baseElevationM: 3.4, propertyValueM: 1.8 },
    { id: "tr-5", zone: "terrace", u: 0.58, v: 0.86, spriteKey: "house_terrace", baseElevationM: 3.25, propertyValueM: 1.7 },
    // Zone C: High Ridge (5m+)
    { id: "rg-1", zone: "ridge", u: 0.81, v: 0.17, spriteKey: "house_ridge", baseElevationM: 5.5, propertyValueM: 2.2 },
    { id: "rg-2", zone: "ridge", u: 0.86, v: 0.4, spriteKey: "house_ridge", baseElevationM: 5.7, propertyValueM: 2.2 },
    { id: "rg-3", zone: "ridge", u: 0.84, v: 0.64, spriteKey: "house_ridge", baseElevationM: 5.55, propertyValueM: 2.2 },
    { id: "rg-4", zone: "ridge", u: 0.79, v: 0.85, spriteKey: "house_ridge", baseElevationM: 5.65, propertyValueM: 2.2 }
  ];
  var ActuarialSimulation = class {
    snap;
    rngState = 133742;
    constructor() {
      this.snap = this.createInitialState();
      this.recomputeActuarialMetrics();
    }
    createInitialState() {
      const makeZone = (id, name, bandLabel, baseElevationM) => {
        const bldgs = BUILDINGS.filter((b) => b.zone === id);
        const totalValueM = bldgs.reduce((acc, b) => acc + b.propertyValueM, 0);
        return {
          id,
          name,
          bandLabel,
          baseElevationM,
          elevationLevel: 0,
          buildingCount: bldgs.length,
          extraExposureM: 0,
          totalValueM,
          ealM: 0,
          annualPremiumM: 0,
          damageByTier: { "10yr": 0, "50yr": 0, "100yr": 0 }
        };
      };
      return {
        screen: "title",
        year: 1,
        maxYears: 20,
        seaLevelRiseM: 0,
        reservesM: 4.5,
        creditRating: "AA",
        creditIndex: 1,
        policy: "balanced",
        pressure: 20,
        wetlandLevel: 0,
        seawallLevel: 0,
        seawallCrestM: 0,
        bailoutCount: 0,
        annualDebtServiceM: 0,
        totalEalM: 0,
        totalPremiumM: 0,
        totalAvoidedDamageM: 0,
        totalPaidClaimsM: 0,
        selectedZone: null,
        previewSurge: "none",
        isSimulatingStorm: false,
        victory: null,
        score: 0,
        zones: {
          shore: makeZone("shore", "Low Shore", "0\u20132m", 1.2),
          terrace: makeZone("terrace", "Mid Terrace", "2\u20135m", 3.25),
          ridge: makeZone("ridge", "High Ridge", "5m+", 5.6)
        },
        lastReport: null,
        pendingEvent: null
      };
    }
    reset(screen = "playing") {
      this.rngState = 133742 + Math.floor(Math.random() * 9e3);
      this.snap = this.createInitialState();
      this.snap.screen = screen;
      this.recomputeActuarialMetrics();
      return this.getSnapshot();
    }
    getSnapshot() {
      return this.snap;
    }
    setScreen(screen) {
      this.snap.screen = screen;
    }
    setSelectedZone(zone) {
      this.snap.selectedZone = zone;
    }
    setPreviewSurge(tier) {
      this.snap.previewSurge = tier;
    }
    setPolicy(policy) {
      this.snap.policy = policy;
      this.recomputeActuarialMetrics();
    }
    setSimulatingStorm(active) {
      this.snap.isSimulatingStorm = active;
    }
    /** Effective surge height in meters for a given storm return tier. */
    getEffectiveSurgeM(tier) {
      const base = STORM_SPECS[tier].baseSurgeM;
      const rawSurgeM = base + this.snap.seaLevelRiseM;
      const wetlandAttenuationM = this.snap.wetlandLevel * 0.35;
      const effectiveSurgeM = Math.max(0.4, rawSurgeM - wetlandAttenuationM);
      const crest = SEAWALL_CRESTS_M[this.snap.seawallLevel];
      const seawallBlocked = crest > 0 && effectiveSurgeM <= crest;
      const seawallOvertopped = crest > 0 && effectiveSurgeM > crest;
      return { rawSurgeM, effectiveSurgeM, seawallBlocked, seawallOvertopped };
    }
    /** Computes zone damage in $M for a given storm tier. */
    computeZoneDamageM(zoneId, tier, ignoreMitigation = false) {
      const z = this.snap.zones[zoneId];
      const baseSurge = STORM_SPECS[tier].baseSurgeM + this.snap.seaLevelRiseM;
      const wetlandAtten = ignoreMitigation ? 0 : this.snap.wetlandLevel * 0.35;
      const effectiveSurge = Math.max(0.4, baseSurge - wetlandAtten);
      const elevBoost = ignoreMitigation ? 0 : z.elevationLevel * 0.8;
      const effElev = z.baseElevationM + elevBoost;
      const depth = effectiveSurge - effElev;
      if (depth <= 0) return 0;
      let damageRatio = Math.min(0.62, 0.12 + depth * 0.18);
      if (!ignoreMitigation && this.snap.wetlandLevel > 0) {
        damageRatio *= 1 - this.snap.wetlandLevel * 0.12;
      }
      if (!ignoreMitigation && this.snap.seawallLevel > 0) {
        const crest = SEAWALL_CRESTS_M[this.snap.seawallLevel];
        if (effectiveSurge <= crest) {
          damageRatio *= 0.1;
        } else {
          damageRatio *= 0.96;
        }
      }
      const exposure = z.totalValueM + z.extraExposureM;
      return Number((exposure * damageRatio).toFixed(3));
    }
    /** Checks if an individual building is flooded under a given surge tier. */
    isBuildingAtRisk(b, tier) {
      if (tier === "none") return false;
      const z = this.snap.zones[b.zone];
      const { effectiveSurgeM, seawallBlocked } = this.getEffectiveSurgeM(tier);
      if (seawallBlocked) return false;
      const effElev = b.baseElevationM + z.elevationLevel * 0.8;
      return effectiveSurgeM > effElev;
    }
    recomputeActuarialMetrics() {
      this.snap.seawallCrestM = SEAWALL_CRESTS_M[this.snap.seawallLevel];
      let totalEal = 0;
      ["shore", "terrace", "ridge"].forEach((zid) => {
        const z = this.snap.zones[zid];
        const d10 = this.computeZoneDamageM(zid, "10yr");
        const d50 = this.computeZoneDamageM(zid, "50yr");
        const d100 = this.computeZoneDamageM(zid, "100yr");
        z.damageByTier = { "10yr": d10, "50yr": d50, "100yr": d100 };
        const eal = STORM_SPECS["10yr"].prob * d10 + STORM_SPECS["50yr"].prob * d50 + STORM_SPECS["100yr"].prob * d100;
        z.ealM = Number(eal.toFixed(3));
        totalEal += z.ealM;
      });
      this.snap.totalEalM = Number(totalEal.toFixed(3));
      const totalBldgs = this.snap.zones.shore.buildingCount + this.snap.zones.terrace.buildingCount + this.snap.zones.ridge.buildingCount;
      let totalPrem = 0;
      ["shore", "terrace", "ridge"].forEach((zid) => {
        const z = this.snap.zones[zid];
        let prem = 0;
        if (this.snap.policy === "subsidized") {
          prem = this.snap.totalEalM * 0.65 * (z.buildingCount / totalBldgs);
        } else if (this.snap.policy === "balanced") {
          const flatShare = this.snap.totalEalM * (z.buildingCount / totalBldgs);
          prem = z.ealM * 0.65 + flatShare * 0.35;
        } else {
          prem = z.ealM * 1.22 + (z.ealM < 0.01 ? 0.02 : 0);
        }
        z.annualPremiumM = Number(prem.toFixed(3));
        totalPrem += z.annualPremiumM;
      });
      this.snap.totalPremiumM = Number(totalPrem.toFixed(3));
      this.updateCreditRating();
      this.updateScore();
    }
    updateCreditRating() {
      const eal = Math.max(0.25, this.snap.totalEalM);
      const ratio = this.snap.reservesM / eal;
      let idx;
      if (this.snap.reservesM < -5.5 || this.snap.bailoutCount >= 3) idx = 6;
      else if (this.snap.reservesM < 0) idx = 5;
      else if (ratio >= 8 && this.snap.bailoutCount === 0) idx = 0;
      else if (ratio >= 5 && this.snap.bailoutCount === 0) idx = 1;
      else if (ratio >= 3.2) idx = 2;
      else if (ratio >= 1.8) idx = 3;
      else if (ratio >= 0.8) idx = 4;
      else idx = 5;
      idx = Math.min(6, Math.max(idx, this.snap.bailoutCount * 2));
      this.snap.creditIndex = idx;
      this.snap.creditRating = CREDIT_SCALE[idx];
    }
    updateScore() {
      const creditBonus = (6 - this.snap.creditIndex) * 400;
      const reservePts = Math.max(0, Math.round(this.snap.reservesM * 250));
      const avoidedPts = Math.round(this.snap.totalAvoidedDamageM * 180);
      const yearPts = (this.snap.year - 1) * 120;
      this.snap.score = Math.max(0, creditBonus + reservePts + avoidedPts + yearPts);
    }
    getElevateCostM(zoneId) {
      const lvl = this.snap.zones[zoneId].elevationLevel;
      if (lvl >= 3) return null;
      return ELEV_BASE_COSTS_M[zoneId][lvl];
    }
    getWetlandCostM() {
      if (this.snap.wetlandLevel >= 3) return null;
      return WETLAND_COSTS_M[this.snap.wetlandLevel];
    }
    getSeawallCostM() {
      if (this.snap.seawallLevel >= 3) return null;
      return SEAWALL_COSTS_M[this.snap.seawallLevel];
    }
    upgradeElevation(zoneId) {
      const cost = this.getElevateCostM(zoneId);
      if (cost === null || this.snap.reservesM < cost) return false;
      this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
      this.snap.zones[zoneId].elevationLevel += 1;
      this.snap.pressure = Math.max(0, this.snap.pressure - 4);
      this.recomputeActuarialMetrics();
      return true;
    }
    upgradeWetlands() {
      const cost = this.getWetlandCostM();
      if (cost === null || this.snap.reservesM < cost) return false;
      this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
      this.snap.wetlandLevel += 1;
      this.snap.pressure = Math.max(0, this.snap.pressure - 3);
      this.recomputeActuarialMetrics();
      return true;
    }
    upgradeSeawall() {
      const cost = this.getSeawallCostM();
      if (cost === null || this.snap.reservesM < cost) return false;
      this.snap.reservesM = Number((this.snap.reservesM - cost).toFixed(3));
      this.snap.seawallLevel += 1;
      this.snap.pressure = Math.max(0, this.snap.pressure - 5);
      this.recomputeActuarialMetrics();
      return true;
    }
    nextRand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    /** Rolls and settles one full simulation year. */
    simulateYear(forcedOutcome) {
      if (this.snap.screen !== "playing" || this.snap.pendingEvent) return null;
      let outcome;
      if (forcedOutcome) {
        outcome = forcedOutcome;
      } else {
        const r = this.nextRand();
        const climateBump = this.snap.year >= 11 ? 1.25 : 1;
        const p100 = STORM_SPECS["100yr"].prob * climateBump;
        const p50 = STORM_SPECS["50yr"].prob * climateBump;
        const p10 = STORM_SPECS["10yr"].prob * climateBump;
        if (r < p100) outcome = "100yr";
        else if (r < p100 + p50) outcome = "50yr";
        else if (r < p100 + p50 + p10) outcome = "10yr";
        else outcome = "calm";
      }
      const damageByZone = { shore: 0, terrace: 0, ridge: 0 };
      let rawSurgeM = 0;
      let effectiveSurgeM = 0;
      let seawallBlocked = false;
      let seawallOvertopped = false;
      let stormPayoutM = 0;
      if (outcome !== "calm") {
        const surgeInfo = this.getEffectiveSurgeM(outcome);
        rawSurgeM = Number(surgeInfo.rawSurgeM.toFixed(2));
        effectiveSurgeM = Number(surgeInfo.effectiveSurgeM.toFixed(2));
        seawallBlocked = surgeInfo.seawallBlocked;
        seawallOvertopped = surgeInfo.seawallOvertopped;
        ["shore", "terrace", "ridge"].forEach((zid) => {
          const dmg = this.computeZoneDamageM(zid, outcome, false);
          const unmitigated = this.computeZoneDamageM(zid, outcome, true);
          damageByZone[zid] = dmg;
          stormPayoutM += dmg;
          this.snap.totalAvoidedDamageM = Number(
            (this.snap.totalAvoidedDamageM + Math.max(0, unmitigated - dmg)).toFixed(3)
          );
        });
      }
      stormPayoutM = Number(stormPayoutM.toFixed(3));
      this.snap.totalPaidClaimsM = Number((this.snap.totalPaidClaimsM + stormPayoutM).toFixed(3));
      const premiumCollectedM = this.snap.totalPremiumM;
      const yieldRate = this.snap.creditIndex <= 1 ? 0.045 : this.snap.creditIndex <= 3 ? 0.03 : 0.015;
      const interestEarnedM = this.snap.reservesM > 0 ? Number((this.snap.reservesM * yieldRate).toFixed(3)) : 0;
      const debtPaidM = this.snap.annualDebtServiceM;
      const netChangeM = Number((premiumCollectedM + interestEarnedM - debtPaidM - stormPayoutM).toFixed(3));
      this.snap.reservesM = Number((this.snap.reservesM + netChangeM).toFixed(3));
      const pressureDelta = this.snap.policy === "subsidized" ? -9 : this.snap.policy === "balanced" ? 2 : 9;
      this.snap.pressure = Math.max(0, Math.min(100, this.snap.pressure + pressureDelta));
      const settledYear = this.snap.year;
      if (this.snap.year < this.snap.maxYears) {
        this.snap.year += 1;
        const slrStep = 0.04 + this.snap.year / this.snap.maxYears * 0.03;
        this.snap.seaLevelRiseM = Number((this.snap.seaLevelRiseM + slrStep).toFixed(2));
      } else {
        this.snap.year += 1;
      }
      this.recomputeActuarialMetrics();
      const report = {
        year: settledYear,
        outcome,
        rawSurgeM,
        effectiveSurgeM,
        seawallBlocked,
        seawallOvertopped,
        premiumCollectedM,
        interestEarnedM,
        debtPaidM,
        stormPayoutM,
        netChangeM,
        damageByZone,
        reservesAfterM: this.snap.reservesM,
        creditAfter: this.snap.creditRating
      };
      this.snap.lastReport = report;
      this.evaluatePostYearTriggers(settledYear);
      return report;
    }
    evaluatePostYearTriggers(settledYear) {
      if (this.snap.reservesM < 0) {
        if (this.snap.bailoutCount >= 2 || this.snap.creditRating === "Junk") {
          this.snap.victory = false;
          this.snap.screen = "gameover";
          return;
        }
        this.snap.pendingEvent = {
          kind: "bailout",
          tag: "Solvency Emergency",
          title: "Insurance Pool Deficit \u2014 State Bailout Needed",
          body: `Storm payouts pushed municipal reserves to -$${Math.abs(this.snap.reservesM).toFixed(2)}M. Accept an emergency State Liquidity Loan to keep the town insured, or declare default.`,
          choices: [
            {
              id: "accept_bailout",
              title: "Accept State Bailout Loan (+$3.50M)",
              effectText: "+$3.50M reserves \xB7 +$0.45M/yr debt service \xB7 Credit downgrade",
              apply: () => {
                this.snap.reservesM = Number((this.snap.reservesM + 3.5).toFixed(3));
                this.snap.bailoutCount += 1;
                this.snap.annualDebtServiceM = Number((this.snap.annualDebtServiceM + 0.45).toFixed(2));
                this.snap.pendingEvent = null;
                this.recomputeActuarialMetrics();
                this.checkYear20Completion();
              }
            },
            {
              id: "declare_default",
              title: "Declare Pool Default",
              effectText: "End actuarial term immediately",
              apply: () => {
                this.snap.pendingEvent = null;
                this.snap.victory = false;
                this.snap.screen = "gameover";
              }
            }
          ]
        };
        return;
      }
      if (this.checkYear20Completion()) return;
      if (this.snap.pressure >= 70 || settledYear === 5 || settledYear === 10 || settledYear === 15) {
        this.triggerDeveloperEvent(settledYear);
      }
    }
    checkYear20Completion() {
      if (this.snap.year > this.snap.maxYears) {
        this.snap.year = this.snap.maxYears;
        const solvent = this.snap.reservesM >= 0 && this.snap.creditIndex <= 3;
        this.snap.victory = solvent;
        this.snap.screen = "gameover";
        return true;
      }
      return false;
    }
    triggerDeveloperEvent(year) {
      const highPressure = this.snap.pressure >= 70;
      this.snap.pendingEvent = {
        kind: "lobbying",
        tag: highPressure ? "Political Pressure Peak" : `Year ${year} Coastal Council`,
        title: highPressure ? "Developers Demand Premium Freeze" : "Waterfront Condo Proposal (Low Shore)",
        body: highPressure ? "Real-estate lobbyists are pressuring City Council over risk-reflective insurance rates. They threaten to block resilience budgets unless you offer concessions." : "A coastal consortium proposes new luxury villas along the 0\u20132m Low-Lying Shore. Approving brings an immediate fee windfall, but expands flood exposure.",
        choices: highPressure ? [
          {
            id: "concede_subsidy",
            title: "Switch to Subsidized Rates Temporarily",
            effectText: "Policy -> Subsidized \xB7 -30% Pressure",
            apply: () => {
              this.snap.policy = "subsidized";
              this.snap.pressure = Math.max(0, this.snap.pressure - 30);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          },
          {
            id: "fund_rebate",
            title: "Offer Elevation Grant Rebate (-$0.65M)",
            effectText: "-$0.65M reserves \xB7 -25% Pressure \xB7 Keep policy",
            apply: () => {
              this.snap.reservesM = Number((this.snap.reservesM - 0.65).toFixed(3));
              this.snap.pressure = Math.max(0, this.snap.pressure - 25);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          },
          {
            id: "hold_firm",
            title: "Hold Firm on Actuarial Science",
            effectText: "Keep policy & reserves \xB7 Pressure stays high",
            apply: () => {
              this.snap.pressure = Math.max(50, this.snap.pressure - 10);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          }
        ] : [
          {
            id: "approve_raw",
            title: "Approve Standard Beachfront Condos",
            effectText: "+$0.85M fee windfall \xB7 +$2.4M Shore flood exposure \xB7 -18% Pressure",
            apply: () => {
              this.snap.reservesM = Number((this.snap.reservesM + 0.85).toFixed(3));
              this.snap.zones.shore.extraExposureM = Number(
                (this.snap.zones.shore.extraExposureM + 2.4).toFixed(2)
              );
              this.snap.pressure = Math.max(0, this.snap.pressure - 18);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          },
          {
            id: "require_stilts",
            title: "Mandate Elevated Pilings (Compromise)",
            effectText: "+$0.35M fee \xB7 +$0.8M Terrace exposure \xB7 -8% Pressure",
            apply: () => {
              this.snap.reservesM = Number((this.snap.reservesM + 0.35).toFixed(3));
              this.snap.zones.terrace.extraExposureM = Number(
                (this.snap.zones.terrace.extraExposureM + 0.8).toFixed(2)
              );
              this.snap.pressure = Math.max(0, this.snap.pressure - 8);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          },
          {
            id: "reject_zoning",
            title: "Reject \u2014 Preserve Coastal Buffer",
            effectText: "No new flood exposure \xB7 +14% Pressure",
            apply: () => {
              this.snap.pressure = Math.min(100, this.snap.pressure + 14);
              this.snap.pendingEvent = null;
              this.recomputeActuarialMetrics();
            }
          }
        ]
      };
    }
  };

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

  // src/sfx.ts
  var AudioController = class {
    audio;
    bgmLoaded = false;
    started = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.55,
        muteStorageKey: "surge_solvency_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        try {
          await this.audio.load({ coast_bgm: "assets/audio/ambient_coast.mp3" });
        } catch {
        }
      }
      if (!this.started) {
        this.started = true;
        try {
          this.audio.playBgm("coast_bgm", { loop: true, volume: 0.36, fadeMs: 600 });
        } catch {
        }
      }
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getCtx() {
      if (this.audio.isMuted()) return null;
      this.audio.unlock();
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return null;
      return { ctx, dest };
    }
    playClick() {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.065);
    }
    playToggle(high = true) {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(high ? 340 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(high ? 580 : 300, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    }
    playBuild() {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const freqs = [220, 440, 660];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? "triangle" : "sine";
        const t0 = now + i * 0.055;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.2, t0);
        gain.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.16);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.17);
      });
    }
    playLedgerChime(positive = true) {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const notes = positive ? [523.25, 659.25, 783.99] : [392, 349.23, 293.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + i * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.22);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }
    playSurgeWave(intensity) {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const dur = 0.65 + intensity * 0.28;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(420 + intensity * 180, now + dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22 + intensity * 0.08, now + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
      noise.stop(now + dur + 0.05);
    }
    playEndFanfare(victory) {
      const env = this.getCtx();
      if (!env) return;
      const { ctx, dest } = env;
      const now = ctx.currentTime;
      const notes = victory ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 293.66, 261.63, 196];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = victory ? "triangle" : "sawtooth";
        const t = now + idx * 0.12;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(victory ? 0.2 : 0.12, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
  };

  // src/scenes/CoastalScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var SHORELINE_U = [
    { v: 0, u: 0.3 },
    { v: 0.16, u: 0.37 },
    { v: 0.32, u: 0.4 },
    { v: 0.48, u: 0.43 },
    { v: 0.64, u: 0.42 },
    { v: 0.82, u: 0.38 },
    { v: 1, u: 0.36 }
  ];
  var CONTOUR_2M_U = [
    { v: 0, u: 0.45 },
    { v: 0.18, u: 0.5 },
    { v: 0.35, u: 0.56 },
    { v: 0.52, u: 0.58 },
    { v: 0.68, u: 0.54 },
    { v: 0.85, u: 0.5 },
    { v: 1, u: 0.47 }
  ];
  var CONTOUR_5M_U = [
    { v: 0, u: 0.69 },
    { v: 0.2, u: 0.73 },
    { v: 0.42, u: 0.77 },
    { v: 0.64, u: 0.76 },
    { v: 0.84, u: 0.71 },
    { v: 1, u: 0.68 }
  ];
  var WETLAND_SLOTS = [
    { u: 0.37, v: 0.22, minLvl: 1, scale: 0.32 },
    { u: 0.41, v: 0.56, minLvl: 1, scale: 0.34 },
    { u: 0.39, v: 0.38, minLvl: 2, scale: 0.33 },
    { u: 0.38, v: 0.76, minLvl: 2, scale: 0.32 },
    { u: 0.34, v: 0.1, minLvl: 3, scale: 0.3 },
    { u: 0.36, v: 0.9, minLvl: 3, scale: 0.31 }
  ];
  var SEAWALL_SLOTS = [
    { u: 0.33, v: 0.1, angle: 0.25 },
    { u: 0.38, v: 0.25, angle: 0.16 },
    { u: 0.41, v: 0.4, angle: 0.12 },
    { u: 0.43, v: 0.55, angle: -0.05 },
    { u: 0.4, v: 0.71, angle: -0.18 },
    { u: 0.37, v: 0.87, angle: -0.14 }
  ];
  var CoastalScene = class extends import_phaser.default.Scene {
    sim;
    bus;
    mapBg;
    contourGfx;
    waveGfx;
    surgeGfx;
    zoneLabels = {};
    buildingNodes = [];
    wetlandSprites = [];
    seawallSprites = [];
    mapTx = { x: 0, y: 0, w: 1280, h: 720, scale: 1 };
    animTime = 0;
    stormAnimActive = false;
    stormAnimTimer = 0;
    stormAnimDuration = 1.35;
    stormAnimSurgeM = 0;
    stormAnimBlocked = false;
    stormAnimOvertopped = false;
    stormAnimTier = "none";
    stormCompleteCb = null;
    boundResizeHandler = null;
    constructor() {
      super({ key: "CoastalScene" });
    }
    bindContext(sim, bus) {
      this.sim = sim;
      this.bus = bus;
    }
    preload() {
      this.load.image("coastal_map", "assets/backgrounds/coastal_map.png");
      this.load.image("house_shore", "assets/sprites/house_shore.png");
      this.load.image("house_terrace", "assets/sprites/house_terrace.png");
      this.load.image("house_ridge", "assets/sprites/house_ridge.png");
      this.load.image("wetland_patch", "assets/sprites/wetland_patch.png");
      this.load.image("seawall_segment", "assets/sprites/seawall_segment.png");
    }
    create() {
      this.cameras.main.setBackgroundColor("#163b4b");
      this.animTime = 0;
      this.stormAnimActive = false;
      this.buildingNodes = [];
      this.wetlandSprites = [];
      this.seawallSprites = [];
      this.mapBg = this.add.image(0, 0, "coastal_map").setOrigin(0, 0).setDepth(0);
      this.contourGfx = this.add.graphics().setDepth(2);
      this.waveGfx = this.add.graphics().setDepth(3);
      WETLAND_SLOTS.forEach((slot) => {
        const img = this.add.image(0, 0, "wetland_patch").setDepth(4).setVisible(false);
        img.setData("slot", slot);
        this.wetlandSprites.push(img);
      });
      SEAWALL_SLOTS.forEach((slot) => {
        const img = this.add.image(0, 0, "seawall_segment").setDepth(5).setVisible(false);
        img.setData("slot", slot);
        this.seawallSprites.push(img);
      });
      BUILDINGS.forEach((bp) => {
        const shadow = this.add.rectangle(0, 0, 28, 24, 529951, 0.42).setDepth(6);
        const stilts = this.add.graphics().setDepth(7);
        const sprite = this.add.image(0, 0, bp.spriteKey).setDepth(8);
        const riskRing = this.add.circle(0, 0, 26, 15754328, 0.25).setStrokeStyle(2.5, 15754328, 0.95).setDepth(9).setVisible(false);
        const badgeBg = this.add.rectangle(0, 0, 44, 15, 728360, 0.88).setStrokeStyle(1, 8242390, 0.6).setDepth(14);
        const badgeText = this.add.text(0, 0, `${bp.baseElevationM.toFixed(1)}m`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "10px",
          color: "#eef6f9",
          fontStyle: "bold"
        }).setOrigin(0.5).setDepth(15);
        this.buildingNodes.push({ bp, shadow, stilts, sprite, riskRing, badgeBg, badgeText });
      });
      this.surgeGfx = this.add.graphics().setDepth(11);
      const labelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "rgba(10, 24, 34, 0.72)",
        padding: { x: 6, y: 3 }
      };
      this.zoneLabels = {
        shore: this.add.text(0, 0, "ZONE A \xB7 SHORE 0\u20132m", labelStyle).setOrigin(0.5).setDepth(16),
        terrace: this.add.text(0, 0, "ZONE B \xB7 TERRACE 2\u20135m", labelStyle).setOrigin(0.5).setDepth(16),
        ridge: this.add.text(0, 0, "ZONE C \xB7 RIDGE 5m+", labelStyle).setOrigin(0.5).setDepth(16)
      };
      this.input.on("pointerdown", (ptr) => {
        if (!this.sim || this.sim.getSnapshot().screen !== "playing") return;
        const u = (ptr.x - this.mapTx.x) / this.mapTx.w;
        const v = (ptr.y - this.mapTx.y) / this.mapTx.h;
        if (u < 0.25 || u > 1 || v < 0 || v > 1) return;
        const c2 = this.sampleCurveU(CONTOUR_2M_U, v);
        const c5 = this.sampleCurveU(CONTOUR_5M_U, v);
        const zone = u < c2 ? "shore" : u < c5 ? "terrace" : "ridge";
        this.bus.emit("zone:select", zone);
      });
      this.boundResizeHandler = () => this.layoutMap();
      this.scale.on("resize", this.boundResizeHandler);
      this.events.once("shutdown", () => {
        if (this.boundResizeHandler) {
          this.scale.off("resize", this.boundResizeHandler);
          this.boundResizeHandler = null;
        }
      });
      this.layoutMap();
      this.syncFromState();
      this.bus.emit("scene:ready");
    }
    layoutMap() {
      if (!this.mapBg) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const isPlaying = this.sim ? this.sim.getSnapshot().screen !== "title" : false;
      const compact = vh <= 480 || vw <= 720;
      const topBarH = isPlaying ? compact ? 44 : vw <= 920 ? 46 : 54 : 0;
      const sidebarW = isPlaying && !compact ? vw <= 920 ? 300 : 356 : 0;
      const availW = Math.max(320, vw - sidebarW);
      const availH = Math.max(240, vh - topBarH);
      const texW = 2048;
      const texH = 1024;
      const scaleY = availH / texH;
      const scaleX = availW / (texW * 0.84);
      const scale = Math.max(scaleY, scaleX * 0.92);
      const drawW = texW * scale;
      const drawH = texH * scale;
      const x = availW - drawW + (drawW - availW) * 0.06;
      const y = topBarH + (availH - drawH) * 0.5;
      this.mapTx = { x, y, w: drawW, h: drawH, scale };
      this.mapBg.setPosition(x, y).setDisplaySize(drawW, drawH);
      this.repositionEntities();
      this.drawContours();
    }
    uvToWorld(u, v) {
      return {
        x: this.mapTx.x + u * this.mapTx.w,
        y: this.mapTx.y + v * this.mapTx.h
      };
    }
    sampleCurveU(pts, v) {
      const clamped = Math.max(0, Math.min(1, v));
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (clamped >= a.v && clamped <= b.v) {
          const t = (clamped - a.v) / Math.max(1e-4, b.v - a.v);
          return a.u + (b.u - a.u) * t;
        }
      }
      return pts[pts.length - 1].u;
    }
    repositionEntities() {
      const s = this.mapTx.scale;
      this.wetlandSprites.forEach((img) => {
        const slot = img.getData("slot");
        const pos = this.uvToWorld(slot.u, slot.v);
        img.setPosition(pos.x, pos.y).setScale(slot.scale * s * 1.15);
      });
      this.seawallSprites.forEach((img) => {
        const slot = img.getData("slot");
        const pos = this.uvToWorld(slot.u, slot.v);
        img.setPosition(pos.x, pos.y).setRotation(slot.angle).setScale(0.55 * s);
      });
      this.buildingNodes.forEach((node) => {
        const pos = this.uvToWorld(node.bp.u, node.bp.v);
        const baseScale = node.bp.zone === "ridge" ? 0.36 : node.bp.zone === "terrace" ? 0.33 : 0.3;
        const elevLvl = this.sim ? this.sim.getSnapshot().zones[node.bp.zone].elevationLevel : 0;
        const liftPx = elevLvl * 4.5 * s;
        node.shadow.setPosition(pos.x + 3 * s, pos.y + 4 * s).setScale(s * 1.6);
        node.sprite.setPosition(pos.x, pos.y - liftPx).setScale(baseScale * s * 1.05);
        node.riskRing.setPosition(pos.x, pos.y - liftPx).setScale(s * 1.15);
        node.badgeBg.setPosition(pos.x, pos.y + 24 * s);
        node.badgeText.setPosition(pos.x, pos.y + 24 * s);
        node.stilts.clear();
        if (elevLvl > 0) {
          const w = 18 * s;
          const h = liftPx + 8 * s;
          node.stilts.lineStyle(Math.max(1.5, 2.2 * s), 14215406, 0.95);
          node.stilts.beginPath();
          node.stilts.moveTo(pos.x - w * 0.5, pos.y - liftPx + 6 * s);
          node.stilts.lineTo(pos.x - w * 0.5, pos.y + 6 * s);
          node.stilts.moveTo(pos.x + w * 0.5, pos.y - liftPx + 6 * s);
          node.stilts.lineTo(pos.x + w * 0.5, pos.y + 6 * s);
          node.stilts.moveTo(pos.x, pos.y - liftPx + 8 * s);
          node.stilts.lineTo(pos.x, pos.y + 8 * s);
          node.stilts.strokePath();
          node.stilts.lineStyle(Math.max(1, 1.3 * s), 7328650, 0.85);
          node.stilts.strokeRect(pos.x - w * 0.55, pos.y - liftPx + 2 * s, w * 1.1, Math.max(4, h * 0.4));
        }
      });
      const shorePos = this.uvToWorld(0.34, 0.48);
      const terracePos = this.uvToWorld(0.62, 0.06);
      const ridgePos = this.uvToWorld(0.84, 0.06);
      this.zoneLabels.shore.setPosition(shorePos.x, shorePos.y);
      this.zoneLabels.terrace.setPosition(terracePos.x, terracePos.y);
      this.zoneLabels.ridge.setPosition(ridgePos.x, ridgePos.y);
    }
    syncFromState() {
      if (!this.sim || !this.mapBg) return;
      const snap = this.sim.getSnapshot();
      this.wetlandSprites.forEach((img) => {
        const slot = img.getData("slot");
        img.setVisible(snap.wetlandLevel >= slot.minLvl);
      });
      this.seawallSprites.forEach((img) => {
        img.setVisible(snap.seawallLevel > 0);
        if (snap.seawallLevel === 1) img.setTint(14147555);
        else if (snap.seawallLevel === 2) img.setTint(12113120);
        else if (snap.seawallLevel >= 3) img.setTint(10412248);
        else img.clearTint();
      });
      const activeTier = this.stormAnimActive ? this.stormAnimTier : snap.previewSurge;
      this.buildingNodes.forEach((node) => {
        const z = snap.zones[node.bp.zone];
        const effElev = node.bp.baseElevationM + z.elevationLevel * 0.8;
        const atRisk = this.sim.isBuildingAtRisk(node.bp, activeTier);
        node.badgeText.setText(z.elevationLevel > 0 ? `${effElev.toFixed(1)}m\u2191` : `${effElev.toFixed(1)}m`);
        if (atRisk) {
          node.badgeBg.setFillStyle(5379352, 0.94).setStrokeStyle(1.4, 15754328, 1);
          node.badgeText.setColor("#ffd4d0");
          node.riskRing.setVisible(true);
        } else if (z.elevationLevel > 0) {
          node.badgeBg.setFillStyle(994853, 0.92).setStrokeStyle(1.2, 7328650, 0.9);
          node.badgeText.setColor("#b9f7cb");
          node.riskRing.setVisible(false);
        } else {
          node.badgeBg.setFillStyle(728360, 0.88).setStrokeStyle(1, 8242390, 0.55);
          node.badgeText.setColor("#eef6f9");
          node.riskRing.setVisible(false);
        }
      });
      this.repositionEntities();
      this.drawContours();
    }
    drawContours() {
      if (!this.contourGfx) return;
      this.contourGfx.clear();
      const snap = this.sim ? this.sim.getSnapshot() : null;
      const selected = snap?.selectedZone ?? null;
      if (selected) {
        const leftCurve = selected === "shore" ? SHORELINE_U : selected === "terrace" ? CONTOUR_2M_U : CONTOUR_5M_U;
        const rightCurve = selected === "shore" ? CONTOUR_2M_U : selected === "terrace" ? CONTOUR_5M_U : [
          { v: 0, u: 1 },
          { v: 1, u: 1 }
        ];
        const color = selected === "shore" ? 16038210 : selected === "terrace" ? 3721656 : 7328650;
        this.contourGfx.fillStyle(color, 0.14);
        this.contourGfx.beginPath();
        leftCurve.forEach((pt, i) => {
          const p = this.uvToWorld(pt.u, pt.v);
          if (i === 0) this.contourGfx.moveTo(p.x, p.y);
          else this.contourGfx.lineTo(p.x, p.y);
        });
        for (let i = rightCurve.length - 1; i >= 0; i--) {
          const p = this.uvToWorld(rightCurve[i].u, rightCurve[i].v);
          this.contourGfx.lineTo(p.x, p.y);
        }
        this.contourGfx.closePath();
        this.contourGfx.fillPath();
      }
      const drawCurve = (pts, color, alpha) => {
        this.contourGfx.lineStyle(2, color, alpha);
        this.contourGfx.beginPath();
        pts.forEach((pt, idx) => {
          const p = this.uvToWorld(pt.u, pt.v);
          if (idx === 0) this.contourGfx.moveTo(p.x, p.y);
          else this.contourGfx.lineTo(p.x, p.y);
        });
        this.contourGfx.strokePath();
      };
      drawCurve(CONTOUR_2M_U, 16769182, 0.58);
      drawCurve(CONTOUR_5M_U, 12839093, 0.58);
    }
    playStormAnimation(report, onComplete) {
      this.stormAnimActive = true;
      this.stormAnimTimer = 0;
      this.stormAnimDuration = report.outcome === "calm" ? 0.55 : 1.35;
      this.stormAnimSurgeM = report.effectiveSurgeM;
      this.stormAnimBlocked = report.seawallBlocked;
      this.stormAnimOvertopped = report.seawallOvertopped;
      this.stormAnimTier = report.outcome === "calm" ? "none" : report.outcome;
      this.stormCompleteCb = onComplete;
      this.syncFromState();
      const centerShore = this.uvToWorld(0.49, 0.45);
      if (report.outcome === "calm") {
        this.spawnFloatText(centerShore.x, centerShore.y, `YEAR ${report.year} \xB7 CALM SEAS`, "#6fd38a");
      } else if (report.seawallBlocked) {
        this.spawnFloatText(centerShore.x, centerShore.y, `SEAWALL HELD! (${report.effectiveSurgeM.toFixed(1)}m)`, "#38c9b8");
      } else {
        const msg = report.seawallOvertopped ? `SEAWALL OVERTOPPED! -$${report.stormPayoutM.toFixed(2)}M` : `${report.outcome.toUpperCase()} SURGE! -$${report.stormPayoutM.toFixed(2)}M`;
        this.spawnFloatText(centerShore.x, centerShore.y, msg, "#ff857a");
        ["shore", "terrace", "ridge"].forEach((zid) => {
          const dmg = report.damageByZone[zid];
          if (dmg > 0.01) {
            const u = zid === "shore" ? 0.46 : zid === "terrace" ? 0.62 : 0.82;
            const p = this.uvToWorld(u, 0.55);
            this.spawnFloatText(p.x, p.y + 18, `-$${dmg.toFixed(2)}M`, "#ffd166");
          }
        });
      }
    }
    spawnFloatText(x, y, text, color) {
      const lbl = this.add.text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "16px",
        fontStyle: "bold",
        color,
        backgroundColor: "rgba(9, 22, 31, 0.88)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(24);
      this.tweens.add({
        targets: lbl,
        y: y - 44,
        alpha: 0,
        duration: 1500,
        ease: "Cubic.easeOut",
        onComplete: () => lbl.destroy()
      });
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.animTime += dt;
      if (this.stormAnimActive) {
        this.stormAnimTimer += dt;
        if (this.stormAnimTimer >= this.stormAnimDuration) {
          this.stormAnimActive = false;
          const cb = this.stormCompleteCb;
          this.stormCompleteCb = null;
          this.syncFromState();
          if (cb) cb();
        }
      }
      this.drawAmbientWaves();
      this.drawSurgeLayer();
      const pulse = 0.55 + Math.sin(this.animTime * 6.5) * 0.35;
      for (const node of this.buildingNodes) {
        if (node.riskRing.visible) {
          node.riskRing.setAlpha(pulse);
        }
      }
    }
    drawAmbientWaves() {
      if (!this.waveGfx) return;
      this.waveGfx.clear();
      const slr = this.sim ? this.sim.getSnapshot().seaLevelRiseM : 0;
      for (let w = 0; w < 3; w++) {
        const phase = (this.animTime * 0.22 + w * 0.33) % 1;
        const alpha = Math.sin(phase * Math.PI) * 0.32;
        const offsetU = -0.14 + phase * 0.14 + slr * 0.015;
        this.waveGfx.lineStyle(2, 14218751, alpha);
        this.waveGfx.beginPath();
        for (let i = 0; i <= 18; i++) {
          const v = i / 18;
          const baseU = this.sampleCurveU(SHORELINE_U, v) + offsetU + Math.sin(v * 14 + this.animTime * 2 + w) * 5e-3;
          const p = this.uvToWorld(baseU, v);
          if (i === 0) this.waveGfx.moveTo(p.x, p.y);
          else this.waveGfx.lineTo(p.x, p.y);
        }
        this.waveGfx.strokePath();
      }
    }
    drawSurgeLayer() {
      if (!this.surgeGfx || !this.sim) return;
      this.surgeGfx.clear();
      const snap = this.sim.getSnapshot();
      let surgeM = 0;
      let blocked = false;
      let overtopped = false;
      let sweepProgress = 1;
      let tint = 3057894;
      let fillAlpha = 0.38;
      if (this.stormAnimActive && this.stormAnimTier !== "none") {
        surgeM = this.stormAnimSurgeM;
        blocked = this.stormAnimBlocked;
        overtopped = this.stormAnimOvertopped;
        const norm = this.stormAnimTimer / this.stormAnimDuration;
        sweepProgress = norm < 0.55 ? import_phaser.default.Math.Easing.Cubic.Out(norm / 0.55) : 1 - import_phaser.default.Math.Easing.Sine.In((norm - 0.55) / 0.45);
        tint = this.stormAnimTier === "100yr" ? 15227472 : this.stormAnimTier === "50yr" ? 15771194 : 3057894;
        fillAlpha = 0.48;
      } else if (snap.previewSurge !== "none") {
        const info = this.sim.getEffectiveSurgeM(snap.previewSurge);
        surgeM = info.effectiveSurgeM;
        blocked = info.seawallBlocked;
        overtopped = info.seawallOvertopped;
        tint = snap.previewSurge === "100yr" ? 15227472 : snap.previewSurge === "50yr" ? 15771194 : 3057894;
        fillAlpha = 0.34;
      } else {
        return;
      }
      const samples = 24;
      const frontPoints = [];
      for (let i = 0; i <= samples; i++) {
        const v = i / samples;
        const shoreU = this.sampleCurveU(SHORELINE_U, v);
        const u2m = this.sampleCurveU(CONTOUR_2M_U, v);
        const u5m = this.sampleCurveU(CONTOUR_5M_U, v);
        let targetU = shoreU;
        if (blocked) {
          targetU = shoreU + 0.015;
        } else if (surgeM <= 2) {
          const t = Math.max(0, surgeM / 2);
          targetU = shoreU + (u2m - shoreU) * t;
        } else if (surgeM <= 5) {
          const t = (surgeM - 2) / 3;
          targetU = u2m + (u5m - u2m) * t;
        } else {
          const t = Math.min(1, (surgeM - 5) / 2.2);
          targetU = u5m + (0.94 - u5m) * t;
        }
        const waveJitter = Math.sin(v * 16 + this.animTime * 4.5) * 6e-3;
        const currentU = shoreU - 0.12 + (targetU - (shoreU - 0.12)) * sweepProgress + waveJitter;
        frontPoints.push(this.uvToWorld(currentU, v));
      }
      const topLeft = this.uvToWorld(0, 0);
      const botLeft = this.uvToWorld(0, 1);
      this.surgeGfx.fillStyle(tint, fillAlpha);
      this.surgeGfx.beginPath();
      this.surgeGfx.moveTo(topLeft.x, topLeft.y);
      frontPoints.forEach((p) => this.surgeGfx.lineTo(p.x, p.y));
      this.surgeGfx.lineTo(botLeft.x, botLeft.y);
      this.surgeGfx.closePath();
      this.surgeGfx.fillPath();
      this.surgeGfx.lineStyle(3, overtopped ? 16765385 : 14743807, 0.9);
      this.surgeGfx.beginPath();
      frontPoints.forEach((p, idx) => {
        if (idx === 0) this.surgeGfx.moveTo(p.x, p.y);
        else this.surgeGfx.lineTo(p.x, p.y);
      });
      this.surgeGfx.strokePath();
    }
  };

  // src/ui.ts
  function $(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  var GameUI = class {
    sim;
    bus;
    audio;
    activeTab = "ledger";
    drawerOpen = true;
    constructor(sim, bus, audio) {
      this.sim = sim;
      this.bus = bus;
      this.audio = audio;
      this.bindEvents();
      this.render();
    }
    bindEvents() {
      $("btn-start-game").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.bus.emit("game:start");
      });
      $("btn-help").addEventListener("click", () => {
        this.audio.playClick();
        $("help-modal").classList.remove("hidden");
      });
      $("btn-close-help").addEventListener("click", () => {
        this.audio.playClick();
        $("help-modal").classList.add("hidden");
      });
      $("btn-mute").addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        $("btn-mute").textContent = muted ? "Audio: OFF" : "Audio: ON";
      });
      $("btn-drawer-toggle").addEventListener("click", () => {
        this.audio.playClick();
        this.drawerOpen = !this.drawerOpen;
        $("actuarial-panel").classList.toggle("collapsed", !this.drawerOpen);
      });
      $("tab-ledger").addEventListener("click", () => this.switchTab("ledger"));
      $("tab-invest").addEventListener("click", () => this.switchTab("invest"));
      document.querySelectorAll(".legend-item").forEach((el) => {
        el.addEventListener("click", () => {
          this.audio.playClick();
          const zid = el.dataset.zone;
          this.bus.emit("zone:select", zid);
        });
      });
      document.querySelectorAll(".surge-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tier = btn.dataset.surge;
          this.audio.playToggle(tier !== "none");
          this.bus.emit("surge:preview", tier);
        });
      });
      document.querySelectorAll(".policy-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const policy = btn.dataset.policy;
          this.audio.playClick();
          this.bus.emit("policy:change", policy);
        });
      });
      $("btn-elev-shore").addEventListener("click", () => this.handleUpgrade("elev", "shore"));
      $("btn-elev-terrace").addEventListener("click", () => this.handleUpgrade("elev", "terrace"));
      $("btn-elev-ridge").addEventListener("click", () => this.handleUpgrade("elev", "ridge"));
      $("btn-build-wetlands").addEventListener("click", () => this.handleUpgrade("wetlands"));
      $("btn-build-seawall").addEventListener("click", () => this.handleUpgrade("seawall"));
      $("btn-simulate-year").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.bus.emit("year:simulate");
      });
      $("btn-restart").addEventListener("click", () => {
        this.audio.playClick();
        this.bus.emit("game:restart");
      });
    }
    switchTab(tab) {
      this.audio.playClick();
      this.activeTab = tab;
      $("tab-ledger").classList.toggle("active", tab === "ledger");
      $("tab-invest").classList.toggle("active", tab === "invest");
      $("pane-ledger").classList.toggle("hidden", tab !== "ledger");
      $("pane-invest").classList.toggle("hidden", tab !== "invest");
    }
    handleUpgrade(kind, zone) {
      let ok = false;
      if (kind === "elev" && zone) ok = this.sim.upgradeElevation(zone);
      else if (kind === "wetlands") ok = this.sim.upgradeWetlands();
      else if (kind === "seawall") ok = this.sim.upgradeSeawall();
      if (ok) {
        this.audio.playBuild();
        this.bus.emit("state:changed");
      }
    }
    showYearBanner(report) {
      const banner = $("storm-banner");
      banner.classList.remove("hidden", "surge-high", "surge-med");
      if (report.outcome === "100yr") banner.classList.add("surge-high");
      else if (report.outcome === "50yr") banner.classList.add("surge-med");
      const title = $("banner-title");
      const body = $("banner-body");
      if (report.outcome === "calm") {
        title.textContent = `Year ${report.year} Settled \xB7 Calm Seas`;
        body.textContent = `Collected $${report.premiumCollectedM.toFixed(2)}M premiums (+$${report.interestEarnedM.toFixed(2)}M interest). Net: +$${report.netChangeM.toFixed(2)}M.`;
      } else {
        const label = STORM_SPECS[report.outcome].label;
        const wallNote = report.seawallBlocked ? "Seawall held!" : report.seawallOvertopped ? "Seawall OVERTOPPED!" : "";
        title.textContent = `Year ${report.year} \xB7 ${label} (${report.effectiveSurgeM.toFixed(2)}m)`;
        const sign = report.netChangeM >= 0 ? "+" : "-";
        body.textContent = `${wallNote} Claims: $${report.stormPayoutM.toFixed(2)}M \xB7 Premiums: $${report.premiumCollectedM.toFixed(2)}M \xB7 Net: ${sign}$${Math.abs(report.netChangeM).toFixed(2)}M.`;
      }
    }
    render() {
      const snap = this.sim.getSnapshot();
      $("title-overlay").classList.toggle("hidden", snap.screen !== "title");
      $("hud-root").classList.toggle("hidden", snap.screen === "title");
      $("btn-mute").textContent = this.audio.isMuted() ? "Audio: OFF" : "Audio: ON";
      $("kpi-year").textContent = `${Math.min(snap.year, snap.maxYears)} / ${snap.maxYears}`;
      $("kpi-slr").textContent = `+${snap.seaLevelRiseM.toFixed(2)}m`;
      const resEl = $("kpi-reserves");
      resEl.textContent = `${snap.reservesM < 0 ? "-" : ""}$${Math.abs(snap.reservesM).toFixed(2)}M`;
      resEl.className = `kpi-val ${snap.reservesM >= 3 ? "good" : snap.reservesM >= 0.8 ? "warn" : "danger"}`;
      const credEl = $("kpi-credit");
      credEl.textContent = snap.creditRating;
      credEl.className = `kpi-val ${snap.creditIndex <= 2 ? "good" : snap.creditIndex === 3 ? "warn" : "danger"}`;
      const presEl = $("kpi-pressure");
      presEl.textContent = `${Math.round(snap.pressure)}%`;
      presEl.className = `kpi-val ${snap.pressure >= 70 ? "danger" : snap.pressure >= 45 ? "warn" : ""}`;
      document.querySelectorAll(".legend-item").forEach((el) => {
        el.classList.toggle("selected", el.dataset.zone === snap.selectedZone);
      });
      document.querySelectorAll(".surge-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.surge === snap.previewSurge);
      });
      const readout = $("preview-readout");
      if (snap.previewSurge === "none") {
        readout.textContent = "Select a return period to inspect flood depth";
      } else {
        const info = this.sim.getEffectiveSurgeM(snap.previewSurge);
        const dmg = snap.zones.shore.damageByTier[snap.previewSurge] + snap.zones.terrace.damageByTier[snap.previewSurge] + snap.zones.ridge.damageByTier[snap.previewSurge];
        const status = info.seawallBlocked ? "Seawall Blocks" : info.seawallOvertopped ? "Overtops Wall!" : "Unwalled";
        readout.textContent = `Surge ${info.effectiveSurgeM.toFixed(2)}m \xB7 Est. Loss $${dmg.toFixed(2)}M (${status})`;
      }
      const tbody = $("eal-tbody");
      tbody.innerHTML = "";
      ["shore", "terrace", "ridge"].forEach((zid) => {
        const z = snap.zones[zid];
        const tr = document.createElement("tr");
        tr.className = `zone-row${snap.selectedZone === zid ? " selected" : ""}`;
        const effElev = z.baseElevationM + z.elevationLevel * 0.8;
        tr.innerHTML = `
        <td>${z.name}</td>
        <td class="num">${effElev.toFixed(1)}m</td>
        <td class="num">$${z.ealM.toFixed(2)}M</td>
        <td class="num">$${z.annualPremiumM.toFixed(2)}M</td>
      `;
        tr.addEventListener("click", () => {
          this.audio.playClick();
          this.bus.emit("zone:select", zid);
        });
        tbody.appendChild(tr);
      });
      const totalTr = document.createElement("tr");
      totalTr.className = "total-row";
      totalTr.innerHTML = `
      <td>Total Pool</td>
      <td class="num">\u2014</td>
      <td class="num">$${snap.totalEalM.toFixed(2)}M</td>
      <td class="num">$${snap.totalPremiumM.toFixed(2)}M</td>
    `;
      tbody.appendChild(totalTr);
      document.querySelectorAll(".policy-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.policy === snap.policy);
      });
      const ratioPct = snap.totalEalM > 0.01 ? Math.round(snap.totalPremiumM / snap.totalEalM * 100) : 100;
      $("policy-margin-label").textContent = `${ratioPct}% of EAL`;
      const netExpected = snap.totalPremiumM - snap.totalEalM - snap.annualDebtServiceM;
      const netEl = $("stat-net-flow");
      netEl.textContent = `${netExpected >= 0 ? "+" : "-"}$${Math.abs(netExpected).toFixed(2)}M/yr`;
      netEl.style.color = netExpected >= 0 ? "var(--accent-sage)" : "var(--accent-coral)";
      $("stat-debt").textContent = `$${snap.annualDebtServiceM.toFixed(2)}M/yr`;
      const coverage = snap.reservesM / Math.max(0.25, snap.totalEalM);
      $("solvency-ratio-label").textContent = `Coverage: ${coverage.toFixed(1)}\xD7`;
      const solvPct = Math.max(4, Math.min(100, coverage / 6 * 100));
      const solvBar = $("solvency-bar");
      solvBar.style.width = `${solvPct}%`;
      const solvColor = coverage >= 3 ? "var(--accent-sage)" : coverage >= 1.5 ? "var(--accent-amber)" : "var(--accent-coral)";
      solvBar.style.background = solvColor;
      const solvTxt = $("solvency-status-text");
      solvTxt.textContent = coverage >= 3 ? "Strong" : coverage >= 1.5 ? "Adequate" : "Fragile";
      solvTxt.style.color = solvColor;
      const presBar = $("pressure-bar");
      presBar.style.width = `${snap.pressure}%`;
      presBar.style.background = snap.pressure >= 70 ? "var(--accent-coral)" : snap.pressure >= 45 ? "var(--accent-amber)" : "var(--accent-sky)";
      $("pressure-status-text").textContent = `${Math.round(snap.pressure)}%`;
      const totalElev = snap.zones.shore.elevationLevel + snap.zones.terrace.elevationLevel + snap.zones.ridge.elevationLevel;
      $("defense-summary").textContent = `Wetlands Lv ${snap.wetlandLevel} \xB7 Seawall Lv ${snap.seawallLevel} (${snap.seawallCrestM > 0 ? snap.seawallCrestM.toFixed(2) + "m" : "None"}) \xB7 Stilts: ${totalElev}/9`;
      $("lvl-elev-total").textContent = `${totalElev} / 9`;
      ["shore", "terrace", "ridge"].forEach((zid) => {
        const btn = $(`btn-elev-${zid}`);
        const cost = this.sim.getElevateCostM(zid);
        const label = zid === "shore" ? "Shore" : zid === "terrace" ? "Terrace" : "Ridge";
        if (cost === null) {
          btn.innerHTML = `${label}<br>MAX`;
          btn.disabled = true;
        } else {
          btn.innerHTML = `${label} +0.8m<br>$${cost.toFixed(2)}M`;
          btn.disabled = snap.reservesM < cost || snap.isSimulatingStorm;
        }
      });
      $("lvl-wetlands").textContent = `Lv ${snap.wetlandLevel} / 3`;
      const wCost = this.sim.getWetlandCostM();
      const wBtn = $("btn-build-wetlands");
      if (wCost === null) {
        $("cost-wetlands").textContent = "MAX";
        wBtn.disabled = true;
      } else {
        $("cost-wetlands").textContent = `$${wCost.toFixed(2)}M`;
        wBtn.disabled = snap.reservesM < wCost || snap.isSimulatingStorm;
      }
      $("lvl-seawall").textContent = `Lv ${snap.seawallLevel} / 3`;
      const sCost = this.sim.getSeawallCostM();
      const sBtn = $("btn-build-seawall");
      if (sCost === null) {
        $("cost-seawall").textContent = "MAX";
        sBtn.disabled = true;
      } else {
        $("cost-seawall").textContent = `$${sCost.toFixed(2)}M`;
        sBtn.disabled = snap.reservesM < sCost || snap.isSimulatingStorm;
      }
      const simBtn = $("btn-simulate-year");
      simBtn.disabled = snap.isSimulatingStorm || snap.pendingEvent !== null || snap.screen !== "playing";
      simBtn.textContent = snap.isSimulatingStorm ? "Simulating Storm Surge..." : `Simulate Year ${Math.min(snap.year, snap.maxYears)} \u2192`;
      const eventModal = $("event-modal");
      if (snap.pendingEvent && snap.screen === "playing" && !snap.isSimulatingStorm) {
        eventModal.classList.remove("hidden");
        $("event-tag").textContent = snap.pendingEvent.tag;
        $("event-title").textContent = snap.pendingEvent.title;
        $("event-body").textContent = snap.pendingEvent.body;
        const choicesEl = $("event-choices");
        choicesEl.innerHTML = "";
        snap.pendingEvent.choices.forEach((choice) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-effect">${choice.effectText}</span>`;
          btn.addEventListener("click", () => {
            this.audio.playClick();
            choice.apply();
            this.bus.emit("state:changed");
          });
          choicesEl.appendChild(btn);
        });
      } else {
        eventModal.classList.add("hidden");
      }
      const endModal = $("end-modal");
      if (snap.screen === "gameover" && !snap.isSimulatingStorm) {
        endModal.classList.remove("hidden");
        const won = snap.victory === true;
        const fmtRes = `${snap.reservesM < 0 ? "-" : ""}$${Math.abs(snap.reservesM).toFixed(2)}M`;
        $("end-tag").textContent = won ? "20-Year Actuarial Certification" : "Municipal Pool Default";
        $("end-title").textContent = won ? "Coastal Town Solvent!" : "Insurance Fund Insolvent";
        $("end-body").textContent = won ? `You guided the town safely to Year 20 with ${fmtRes} in reserves and a ${snap.creditRating} municipal credit rating despite +${snap.seaLevelRiseM.toFixed(2)}m of sea-level rise.` : `Rising surges and underpriced risk exhausted the town's reserves (${fmtRes}, Credit: ${snap.creditRating}). Adjust risk-reflective pricing and invest earlier in foundations and wetlands.`;
        $("end-stats").innerHTML = `
        <div class="mini-stat"><div class="mini-stat-label">Final Reserves</div><div class="mini-stat-val">${fmtRes}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Credit Rating</div><div class="mini-stat-val">${snap.creditRating}</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Damage Prevented</div><div class="mini-stat-val">$${snap.totalAvoidedDamageM.toFixed(2)}M</div></div>
        <div class="mini-stat"><div class="mini-stat-label">Actuarial Score</div><div class="mini-stat-val">${snap.score}</div></div>
      `;
      } else {
        endModal.classList.add("hidden");
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new ActuarialSimulation();
    const bus = new eventemitter3_default();
    const audio = new AudioController();
    const coastalScene = new CoastalScene();
    coastalScene.bindContext(sim, bus);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#163b4b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [coastalScene]
    });
    game.canvas.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    const ui = new GameUI(sim, bus, audio);
    const syncAll = () => {
      coastalScene.layoutMap();
      coastalScene.syncFromState();
      ui.render();
      syncWindowHandle();
    };
    const runSimulateYear = (forcedOutcome) => {
      const snap = sim.getSnapshot();
      if (snap.screen !== "playing" || snap.isSimulatingStorm || snap.pendingEvent) return null;
      const report = sim.simulateYear(forcedOutcome);
      if (!report) return null;
      sim.setSimulatingStorm(true);
      ui.render();
      if (report.outcome === "100yr") audio.playSurgeWave(3);
      else if (report.outcome === "50yr") audio.playSurgeWave(2);
      else if (report.outcome === "10yr") audio.playSurgeWave(1);
      else audio.playLedgerChime(true);
      coastalScene.playStormAnimation(report, () => {
        sim.setSimulatingStorm(false);
        ui.showYearBanner(report);
        if (report.outcome !== "calm") {
          audio.playLedgerChime(report.netChangeM >= 0);
        }
        if (sim.getSnapshot().screen === "gameover") {
          audio.playEndFanfare(sim.getSnapshot().victory === true);
        }
        syncAll();
      });
      syncWindowHandle();
      return report;
    };
    bus.on("scene:ready", () => {
      syncAll();
    });
    bus.on("game:start", () => {
      sim.setScreen("playing");
      syncAll();
    });
    bus.on("game:restart", () => {
      sim.reset("playing");
      document.getElementById("storm-banner")?.classList.add("hidden");
      syncAll();
    });
    bus.on("zone:select", (zone) => {
      const cur = sim.getSnapshot().selectedZone;
      sim.setSelectedZone(cur === zone ? null : zone);
      syncAll();
    });
    bus.on("surge:preview", (tier) => {
      sim.setPreviewSurge(tier);
      syncAll();
    });
    bus.on("policy:change", (policy) => {
      sim.setPolicy(policy);
      syncAll();
    });
    bus.on("year:simulate", () => {
      runSimulateYear();
    });
    bus.on("state:changed", () => {
      if (sim.getSnapshot().screen === "gameover") {
        audio.playEndFanfare(sim.getSnapshot().victory === true);
      }
      syncAll();
    });
    const stateObj = {
      screen: sim.getSnapshot().screen,
      score: sim.getSnapshot().score,
      lives: 3,
      year: sim.getSnapshot().year,
      reservesM: sim.getSnapshot().reservesM,
      creditRating: sim.getSnapshot().creditRating,
      totalEalM: sim.getSnapshot().totalEalM,
      player: { x: 0, y: 0 }
    };
    function syncWindowHandle() {
      const s = sim.getSnapshot();
      stateObj.screen = s.screen;
      stateObj.score = s.score;
      stateObj.lives = Math.max(0, 3 - s.bailoutCount);
      stateObj.year = s.year;
      stateObj.reservesM = s.reservesM;
      stateObj.creditRating = s.creditRating;
      stateObj.totalEalM = s.totalEalM;
    }
    window.game = {
      state: stateObj,
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          coastalScene.update(performance.now(), 16.666);
        }
        syncWindowHandle();
      },
      pause() {
        game.scene.pause("CoastalScene");
      },
      resume() {
        game.scene.resume("CoastalScene");
      },
      startNewGame() {
        sim.reset("playing");
        syncAll();
      },
      setSurgePreview(tier) {
        sim.setPreviewSurge(tier);
        syncAll();
      },
      setPolicy(policy) {
        sim.setPolicy(policy);
        syncAll();
      },
      simulateYear(forcedOutcome) {
        return runSimulateYear(forcedOutcome);
      }
    };
    syncWindowHandle();
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUlCVDRiNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc2Z4LnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29hc3RhbFNjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IEFjdHVhcmlhbFNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9zZngnO1xuaW1wb3J0IHsgQ29hc3RhbFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ29hc3RhbFNjZW5lJztcbmltcG9ydCB7IEdhbWVVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgUHJlbWl1bVBvbGljeSwgU3Rvcm1PdXRjb21lLCBTdXJnZVRpZXIsIFllYXJSZXBvcnQsIFpvbmVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBBY3R1YXJpYWxTaW11bGF0aW9uKCk7XG4gIGNvbnN0IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgQXVkaW9Db250cm9sbGVyKCk7XG4gIGNvbnN0IGNvYXN0YWxTY2VuZSA9IG5ldyBDb2FzdGFsU2NlbmUoKTtcbiAgY29hc3RhbFNjZW5lLmJpbmRDb250ZXh0KHNpbSwgYnVzKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxNjNiNGInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtjb2FzdGFsU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIGNvbnN0IHVpID0gbmV3IEdhbWVVSShzaW0sIGJ1cywgYXVkaW8pO1xuXG4gIGNvbnN0IHN5bmNBbGwgPSAoKSA9PiB7XG4gICAgY29hc3RhbFNjZW5lLmxheW91dE1hcCgpO1xuICAgIGNvYXN0YWxTY2VuZS5zeW5jRnJvbVN0YXRlKCk7XG4gICAgdWkucmVuZGVyKCk7XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9O1xuXG4gIGNvbnN0IHJ1blNpbXVsYXRlWWVhciA9IChmb3JjZWRPdXRjb21lPzogU3Rvcm1PdXRjb21lKTogWWVhclJlcG9ydCB8IG51bGwgPT4ge1xuICAgIGNvbnN0IHNuYXAgPSBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICBpZiAoc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzbmFwLmlzU2ltdWxhdGluZ1N0b3JtIHx8IHNuYXAucGVuZGluZ0V2ZW50KSByZXR1cm4gbnVsbDtcblxuICAgIGNvbnN0IHJlcG9ydCA9IHNpbS5zaW11bGF0ZVllYXIoZm9yY2VkT3V0Y29tZSk7XG4gICAgaWYgKCFyZXBvcnQpIHJldHVybiBudWxsO1xuXG4gICAgc2ltLnNldFNpbXVsYXRpbmdTdG9ybSh0cnVlKTtcbiAgICB1aS5yZW5kZXIoKTtcblxuICAgIGlmIChyZXBvcnQub3V0Y29tZSA9PT0gJzEwMHlyJykgYXVkaW8ucGxheVN1cmdlV2F2ZSgzKTtcbiAgICBlbHNlIGlmIChyZXBvcnQub3V0Y29tZSA9PT0gJzUweXInKSBhdWRpby5wbGF5U3VyZ2VXYXZlKDIpO1xuICAgIGVsc2UgaWYgKHJlcG9ydC5vdXRjb21lID09PSAnMTB5cicpIGF1ZGlvLnBsYXlTdXJnZVdhdmUoMSk7XG4gICAgZWxzZSBhdWRpby5wbGF5TGVkZ2VyQ2hpbWUodHJ1ZSk7XG5cbiAgICBjb2FzdGFsU2NlbmUucGxheVN0b3JtQW5pbWF0aW9uKHJlcG9ydCwgKCkgPT4ge1xuICAgICAgc2ltLnNldFNpbXVsYXRpbmdTdG9ybShmYWxzZSk7XG4gICAgICB1aS5zaG93WWVhckJhbm5lcihyZXBvcnQpO1xuICAgICAgaWYgKHJlcG9ydC5vdXRjb21lICE9PSAnY2FsbScpIHtcbiAgICAgICAgYXVkaW8ucGxheUxlZGdlckNoaW1lKHJlcG9ydC5uZXRDaGFuZ2VNID49IDApO1xuICAgICAgfVxuICAgICAgaWYgKHNpbS5nZXRTbmFwc2hvdCgpLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBhdWRpby5wbGF5RW5kRmFuZmFyZShzaW0uZ2V0U25hcHNob3QoKS52aWN0b3J5ID09PSB0cnVlKTtcbiAgICAgIH1cbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9KTtcblxuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICByZXR1cm4gcmVwb3J0O1xuICB9O1xuXG4gIC8vIFdpcmUgZXZlbnQgYnVzXG4gIGJ1cy5vbignc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgc3luY0FsbCgpO1xuICB9KTtcblxuICBidXMub24oJ2dhbWU6c3RhcnQnLCAoKSA9PiB7XG4gICAgc2ltLnNldFNjcmVlbigncGxheWluZycpO1xuICAgIHN5bmNBbGwoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCdnYW1lOnJlc3RhcnQnLCAoKSA9PiB7XG4gICAgc2ltLnJlc2V0KCdwbGF5aW5nJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0b3JtLWJhbm5lcicpPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBzeW5jQWxsKCk7XG4gIH0pO1xuXG4gIGJ1cy5vbignem9uZTpzZWxlY3QnLCAoem9uZTogWm9uZUlkKSA9PiB7XG4gICAgY29uc3QgY3VyID0gc2ltLmdldFNuYXBzaG90KCkuc2VsZWN0ZWRab25lO1xuICAgIHNpbS5zZXRTZWxlY3RlZFpvbmUoY3VyID09PSB6b25lID8gbnVsbCA6IHpvbmUpO1xuICAgIHN5bmNBbGwoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCdzdXJnZTpwcmV2aWV3JywgKHRpZXI6IFN1cmdlVGllcikgPT4ge1xuICAgIHNpbS5zZXRQcmV2aWV3U3VyZ2UodGllcik7XG4gICAgc3luY0FsbCgpO1xuICB9KTtcblxuICBidXMub24oJ3BvbGljeTpjaGFuZ2UnLCAocG9saWN5OiBQcmVtaXVtUG9saWN5KSA9PiB7XG4gICAgc2ltLnNldFBvbGljeShwb2xpY3kpO1xuICAgIHN5bmNBbGwoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd5ZWFyOnNpbXVsYXRlJywgKCkgPT4ge1xuICAgIHJ1blNpbXVsYXRlWWVhcigpO1xuICB9KTtcblxuICBidXMub24oJ3N0YXRlOmNoYW5nZWQnLCAoKSA9PiB7XG4gICAgaWYgKHNpbS5nZXRTbmFwc2hvdCgpLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgYXVkaW8ucGxheUVuZEZhbmZhcmUoc2ltLmdldFNuYXBzaG90KCkudmljdG9yeSA9PT0gdHJ1ZSk7XG4gICAgfVxuICAgIHN5bmNBbGwoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyBhbmQgaW5zcGVjdGlvblxuICBjb25zdCBzdGF0ZU9iaiA9IHtcbiAgICBzY3JlZW46IHNpbS5nZXRTbmFwc2hvdCgpLnNjcmVlbixcbiAgICBzY29yZTogc2ltLmdldFNuYXBzaG90KCkuc2NvcmUsXG4gICAgbGl2ZXM6IDMsXG4gICAgeWVhcjogc2ltLmdldFNuYXBzaG90KCkueWVhcixcbiAgICByZXNlcnZlc006IHNpbS5nZXRTbmFwc2hvdCgpLnJlc2VydmVzTSxcbiAgICBjcmVkaXRSYXRpbmc6IHNpbS5nZXRTbmFwc2hvdCgpLmNyZWRpdFJhdGluZyxcbiAgICB0b3RhbEVhbE06IHNpbS5nZXRTbmFwc2hvdCgpLnRvdGFsRWFsTSxcbiAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICB9O1xuXG4gIGZ1bmN0aW9uIHN5bmNXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIHN0YXRlT2JqLnNjcmVlbiA9IHMuc2NyZWVuO1xuICAgIHN0YXRlT2JqLnNjb3JlID0gcy5zY29yZTtcbiAgICBzdGF0ZU9iai5saXZlcyA9IE1hdGgubWF4KDAsIDMgLSBzLmJhaWxvdXRDb3VudCk7XG4gICAgc3RhdGVPYmoueWVhciA9IHMueWVhcjtcbiAgICBzdGF0ZU9iai5yZXNlcnZlc00gPSBzLnJlc2VydmVzTTtcbiAgICBzdGF0ZU9iai5jcmVkaXRSYXRpbmcgPSBzLmNyZWRpdFJhdGluZztcbiAgICBzdGF0ZU9iai50b3RhbEVhbE0gPSBzLnRvdGFsRWFsTTtcbiAgfVxuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiBzdGF0ZU9iaixcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29hc3RhbFNjZW5lLnVwZGF0ZShwZXJmb3JtYW5jZS5ub3coKSwgMTYuNjY2KTtcbiAgICAgIH1cbiAgICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQ29hc3RhbFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnQ29hc3RhbFNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydE5ld0dhbWUoKSB7XG4gICAgICBzaW0ucmVzZXQoJ3BsYXlpbmcnKTtcbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9LFxuICAgIHNldFN1cmdlUHJldmlldyh0aWVyOiBTdXJnZVRpZXIpIHtcbiAgICAgIHNpbS5zZXRQcmV2aWV3U3VyZ2UodGllcik7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBzZXRQb2xpY3kocG9saWN5OiBQcmVtaXVtUG9saWN5KSB7XG4gICAgICBzaW0uc2V0UG9saWN5KHBvbGljeSk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBzaW11bGF0ZVllYXIoZm9yY2VkT3V0Y29tZT86IFN0b3JtT3V0Y29tZSkge1xuICAgICAgcmV0dXJuIHJ1blNpbXVsYXRlWWVhcihmb3JjZWRPdXRjb21lKTtcbiAgICB9LFxuICB9O1xuXG4gIHN5bmNXaW5kb3dIYW5kbGUoKTtcbn1cblxuYm9vdCgpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7XG4gIEJ1aWxkaW5nQmx1ZXByaW50LFxuICBDcmVkaXRSYXRpbmcsXG4gIFBlbmRpbmdFdmVudCxcbiAgUHJlbWl1bVBvbGljeSxcbiAgU2ltU25hcHNob3QsXG4gIFN0b3JtT3V0Y29tZSxcbiAgU3VyZ2VUaWVyLFxuICBZZWFyUmVwb3J0LFxuICBab25lSWQsXG4gIFpvbmVTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDUkVESVRfU0NBTEU6IENyZWRpdFJhdGluZ1tdID0gWydBQUEnLCAnQUEnLCAnQScsICdCQkInLCAnQkInLCAnQicsICdKdW5rJ107XG5cbmV4cG9ydCBjb25zdCBTVE9STV9TUEVDUzogUmVjb3JkPCcxMHlyJyB8ICc1MHlyJyB8ICcxMDB5cicsIHsgcHJvYjogbnVtYmVyOyBiYXNlU3VyZ2VNOiBudW1iZXI7IGxhYmVsOiBzdHJpbmcgfT4gPSB7XG4gICcxMHlyJzogeyBwcm9iOiAwLjEwLCBiYXNlU3VyZ2VNOiAxLjg1LCBsYWJlbDogJzEwLVllYXIgU3VyZ2UnIH0sXG4gICc1MHlyJzogeyBwcm9iOiAwLjAyLCBiYXNlU3VyZ2VNOiAzLjQ1LCBsYWJlbDogJzUwLVllYXIgU3VyZ2UnIH0sXG4gICcxMDB5cic6IHsgcHJvYjogMC4wMSwgYmFzZVN1cmdlTTogNC44NSwgbGFiZWw6ICcxMDAtWWVhciBTdXJnZScgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTRUFXQUxMX0NSRVNUU19NID0gWzAsIDIuMjUsIDMuMjUsIDQuMjVdO1xuZXhwb3J0IGNvbnN0IFdFVExBTkRfQ09TVFNfTSA9IFswLjksIDEuMjUsIDEuNl07XG5leHBvcnQgY29uc3QgU0VBV0FMTF9DT1NUU19NID0gWzEuMiwgMS42NSwgMi4xXTtcbmV4cG9ydCBjb25zdCBFTEVWX0JBU0VfQ09TVFNfTTogUmVjb3JkPFpvbmVJZCwgbnVtYmVyW10+ID0ge1xuICBzaG9yZTogWzAuOSwgMS4xNSwgMS40XSxcbiAgdGVycmFjZTogWzEuMCwgMS4yNSwgMS41XSxcbiAgcmlkZ2U6IFswLjgsIDEuMCwgMS4yXSxcbn07XG5cbmV4cG9ydCBjb25zdCBCVUlMRElOR1M6IEJ1aWxkaW5nQmx1ZXByaW50W10gPSBbXG4gIC8vIFpvbmUgQTogTG93LUx5aW5nIFNob3JlICgwLTJtKVxuICB7IGlkOiAnc2gtMScsIHpvbmU6ICdzaG9yZScsIHU6IDAuMzksIHY6IDAuMTIsIHNwcml0ZUtleTogJ2hvdXNlX3Nob3JlJywgYmFzZUVsZXZhdGlvbk06IDEuMSwgcHJvcGVydHlWYWx1ZU06IDEuNCB9LFxuICB7IGlkOiAnc2gtMicsIHpvbmU6ICdzaG9yZScsIHU6IDAuNDQsIHY6IDAuMjUsIHNwcml0ZUtleTogJ2hvdXNlX3Nob3JlJywgYmFzZUVsZXZhdGlvbk06IDEuMjUsIHByb3BlcnR5VmFsdWVNOiAxLjQgfSxcbiAgeyBpZDogJ3NoLTMnLCB6b25lOiAnc2hvcmUnLCB1OiAwLjQ4LCB2OiAwLjQwLCBzcHJpdGVLZXk6ICdob3VzZV9zaG9yZScsIGJhc2VFbGV2YXRpb25NOiAxLjE1LCBwcm9wZXJ0eVZhbHVlTTogMS41IH0sXG4gIHsgaWQ6ICdzaC00Jywgem9uZTogJ3Nob3JlJywgdTogMC40OSwgdjogMC41NSwgc3ByaXRlS2V5OiAnaG91c2Vfc2hvcmUnLCBiYXNlRWxldmF0aW9uTTogMS4yLCBwcm9wZXJ0eVZhbHVlTTogMS41IH0sXG4gIHsgaWQ6ICdzaC01Jywgem9uZTogJ3Nob3JlJywgdTogMC40NSwgdjogMC43Miwgc3ByaXRlS2V5OiAnaG91c2Vfc2hvcmUnLCBiYXNlRWxldmF0aW9uTTogMS4zLCBwcm9wZXJ0eVZhbHVlTTogMS4zIH0sXG4gIHsgaWQ6ICdzaC02Jywgem9uZTogJ3Nob3JlJywgdTogMC40MiwgdjogMC44Nywgc3ByaXRlS2V5OiAnaG91c2Vfc2hvcmUnLCBiYXNlRWxldmF0aW9uTTogMS4xNSwgcHJvcGVydHlWYWx1ZU06IDEuMyB9LFxuXG4gIC8vIFpvbmUgQjogTWlkLVRlcnJhY2UgKDItNW0pXG4gIHsgaWQ6ICd0ci0xJywgem9uZTogJ3RlcnJhY2UnLCB1OiAwLjU3LCB2OiAwLjE0LCBzcHJpdGVLZXk6ICdob3VzZV90ZXJyYWNlJywgYmFzZUVsZXZhdGlvbk06IDMuMiwgcHJvcGVydHlWYWx1ZU06IDEuOCB9LFxuICB7IGlkOiAndHItMicsIHpvbmU6ICd0ZXJyYWNlJywgdTogMC42MiwgdjogMC4zMiwgc3ByaXRlS2V5OiAnaG91c2VfdGVycmFjZScsIGJhc2VFbGV2YXRpb25NOiAzLjM1LCBwcm9wZXJ0eVZhbHVlTTogMS44IH0sXG4gIHsgaWQ6ICd0ci0zJywgem9uZTogJ3RlcnJhY2UnLCB1OiAwLjY3LCB2OiAwLjUwLCBzcHJpdGVLZXk6ICdob3VzZV90ZXJyYWNlJywgYmFzZUVsZXZhdGlvbk06IDMuMTUsIHByb3BlcnR5VmFsdWVNOiAxLjkgfSxcbiAgeyBpZDogJ3RyLTQnLCB6b25lOiAndGVycmFjZScsIHU6IDAuNjMsIHY6IDAuNjksIHNwcml0ZUtleTogJ2hvdXNlX3RlcnJhY2UnLCBiYXNlRWxldmF0aW9uTTogMy40LCBwcm9wZXJ0eVZhbHVlTTogMS44IH0sXG4gIHsgaWQ6ICd0ci01Jywgem9uZTogJ3RlcnJhY2UnLCB1OiAwLjU4LCB2OiAwLjg2LCBzcHJpdGVLZXk6ICdob3VzZV90ZXJyYWNlJywgYmFzZUVsZXZhdGlvbk06IDMuMjUsIHByb3BlcnR5VmFsdWVNOiAxLjcgfSxcblxuICAvLyBab25lIEM6IEhpZ2ggUmlkZ2UgKDVtKylcbiAgeyBpZDogJ3JnLTEnLCB6b25lOiAncmlkZ2UnLCB1OiAwLjgxLCB2OiAwLjE3LCBzcHJpdGVLZXk6ICdob3VzZV9yaWRnZScsIGJhc2VFbGV2YXRpb25NOiA1LjUsIHByb3BlcnR5VmFsdWVNOiAyLjIgfSxcbiAgeyBpZDogJ3JnLTInLCB6b25lOiAncmlkZ2UnLCB1OiAwLjg2LCB2OiAwLjQwLCBzcHJpdGVLZXk6ICdob3VzZV9yaWRnZScsIGJhc2VFbGV2YXRpb25NOiA1LjcsIHByb3BlcnR5VmFsdWVNOiAyLjIgfSxcbiAgeyBpZDogJ3JnLTMnLCB6b25lOiAncmlkZ2UnLCB1OiAwLjg0LCB2OiAwLjY0LCBzcHJpdGVLZXk6ICdob3VzZV9yaWRnZScsIGJhc2VFbGV2YXRpb25NOiA1LjU1LCBwcm9wZXJ0eVZhbHVlTTogMi4yIH0sXG4gIHsgaWQ6ICdyZy00Jywgem9uZTogJ3JpZGdlJywgdTogMC43OSwgdjogMC44NSwgc3ByaXRlS2V5OiAnaG91c2VfcmlkZ2UnLCBiYXNlRWxldmF0aW9uTTogNS42NSwgcHJvcGVydHlWYWx1ZU06IDIuMiB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIEFjdHVhcmlhbFNpbXVsYXRpb24ge1xuICBwcml2YXRlIHNuYXA6IFNpbVNuYXBzaG90O1xuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNzQyO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc25hcCA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxTdGF0ZSgpOiBTaW1TbmFwc2hvdCB7XG4gICAgY29uc3QgbWFrZVpvbmUgPSAoaWQ6IFpvbmVJZCwgbmFtZTogc3RyaW5nLCBiYW5kTGFiZWw6IHN0cmluZywgYmFzZUVsZXZhdGlvbk06IG51bWJlcik6IFpvbmVTdGF0ZSA9PiB7XG4gICAgICBjb25zdCBibGRncyA9IEJVSUxESU5HUy5maWx0ZXIoKGIpID0+IGIuem9uZSA9PT0gaWQpO1xuICAgICAgY29uc3QgdG90YWxWYWx1ZU0gPSBibGRncy5yZWR1Y2UoKGFjYywgYikgPT4gYWNjICsgYi5wcm9wZXJ0eVZhbHVlTSwgMCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpZCxcbiAgICAgICAgbmFtZSxcbiAgICAgICAgYmFuZExhYmVsLFxuICAgICAgICBiYXNlRWxldmF0aW9uTSxcbiAgICAgICAgZWxldmF0aW9uTGV2ZWw6IDAsXG4gICAgICAgIGJ1aWxkaW5nQ291bnQ6IGJsZGdzLmxlbmd0aCxcbiAgICAgICAgZXh0cmFFeHBvc3VyZU06IDAsXG4gICAgICAgIHRvdGFsVmFsdWVNLFxuICAgICAgICBlYWxNOiAwLFxuICAgICAgICBhbm51YWxQcmVtaXVtTTogMCxcbiAgICAgICAgZGFtYWdlQnlUaWVyOiB7ICcxMHlyJzogMCwgJzUweXInOiAwLCAnMTAweXInOiAwIH0sXG4gICAgICB9O1xuICAgIH07XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgeWVhcjogMSxcbiAgICAgIG1heFllYXJzOiAyMCxcbiAgICAgIHNlYUxldmVsUmlzZU06IDAsXG4gICAgICByZXNlcnZlc006IDQuNSxcbiAgICAgIGNyZWRpdFJhdGluZzogJ0FBJyxcbiAgICAgIGNyZWRpdEluZGV4OiAxLFxuICAgICAgcG9saWN5OiAnYmFsYW5jZWQnLFxuICAgICAgcHJlc3N1cmU6IDIwLFxuICAgICAgd2V0bGFuZExldmVsOiAwLFxuICAgICAgc2Vhd2FsbExldmVsOiAwLFxuICAgICAgc2Vhd2FsbENyZXN0TTogMCxcbiAgICAgIGJhaWxvdXRDb3VudDogMCxcbiAgICAgIGFubnVhbERlYnRTZXJ2aWNlTTogMCxcbiAgICAgIHRvdGFsRWFsTTogMCxcbiAgICAgIHRvdGFsUHJlbWl1bU06IDAsXG4gICAgICB0b3RhbEF2b2lkZWREYW1hZ2VNOiAwLFxuICAgICAgdG90YWxQYWlkQ2xhaW1zTTogMCxcbiAgICAgIHNlbGVjdGVkWm9uZTogbnVsbCxcbiAgICAgIHByZXZpZXdTdXJnZTogJ25vbmUnLFxuICAgICAgaXNTaW11bGF0aW5nU3Rvcm06IGZhbHNlLFxuICAgICAgdmljdG9yeTogbnVsbCxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgem9uZXM6IHtcbiAgICAgICAgc2hvcmU6IG1ha2Vab25lKCdzaG9yZScsICdMb3cgU2hvcmUnLCAnMFx1MjAxMzJtJywgMS4yKSxcbiAgICAgICAgdGVycmFjZTogbWFrZVpvbmUoJ3RlcnJhY2UnLCAnTWlkIFRlcnJhY2UnLCAnMlx1MjAxMzVtJywgMy4yNSksXG4gICAgICAgIHJpZGdlOiBtYWtlWm9uZSgncmlkZ2UnLCAnSGlnaCBSaWRnZScsICc1bSsnLCA1LjYpLFxuICAgICAgfSxcbiAgICAgIGxhc3RSZXBvcnQ6IG51bGwsXG4gICAgICBwZW5kaW5nRXZlbnQ6IG51bGwsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgPSAncGxheWluZycpOiBTaW1TbmFwc2hvdCB7XG4gICAgdGhpcy5ybmdTdGF0ZSA9IDEzMzc0MiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDkwMDApO1xuICAgIHRoaXMuc25hcCA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCk7XG4gICAgdGhpcy5zbmFwLnNjcmVlbiA9IHNjcmVlbjtcbiAgICB0aGlzLnJlY29tcHV0ZUFjdHVhcmlhbE1ldHJpY3MoKTtcbiAgICByZXR1cm4gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IFNpbVNuYXBzaG90IHtcbiAgICByZXR1cm4gdGhpcy5zbmFwO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInKTogdm9pZCB7XG4gICAgdGhpcy5zbmFwLnNjcmVlbiA9IHNjcmVlbjtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTZWxlY3RlZFpvbmUoem9uZTogWm9uZUlkIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc25hcC5zZWxlY3RlZFpvbmUgPSB6b25lO1xuICB9XG5cbiAgcHVibGljIHNldFByZXZpZXdTdXJnZSh0aWVyOiBTdXJnZVRpZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNuYXAucHJldmlld1N1cmdlID0gdGllcjtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQb2xpY3kocG9saWN5OiBQcmVtaXVtUG9saWN5KTogdm9pZCB7XG4gICAgdGhpcy5zbmFwLnBvbGljeSA9IHBvbGljeTtcbiAgICB0aGlzLnJlY29tcHV0ZUFjdHVhcmlhbE1ldHJpY3MoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTaW11bGF0aW5nU3Rvcm0oYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zbmFwLmlzU2ltdWxhdGluZ1N0b3JtID0gYWN0aXZlO1xuICB9XG5cbiAgLyoqIEVmZmVjdGl2ZSBzdXJnZSBoZWlnaHQgaW4gbWV0ZXJzIGZvciBhIGdpdmVuIHN0b3JtIHJldHVybiB0aWVyLiAqL1xuICBwdWJsaWMgZ2V0RWZmZWN0aXZlU3VyZ2VNKHRpZXI6ICcxMHlyJyB8ICc1MHlyJyB8ICcxMDB5cicpOiB7XG4gICAgcmF3U3VyZ2VNOiBudW1iZXI7XG4gICAgZWZmZWN0aXZlU3VyZ2VNOiBudW1iZXI7XG4gICAgc2Vhd2FsbEJsb2NrZWQ6IGJvb2xlYW47XG4gICAgc2Vhd2FsbE92ZXJ0b3BwZWQ6IGJvb2xlYW47XG4gIH0ge1xuICAgIGNvbnN0IGJhc2UgPSBTVE9STV9TUEVDU1t0aWVyXS5iYXNlU3VyZ2VNO1xuICAgIGNvbnN0IHJhd1N1cmdlTSA9IGJhc2UgKyB0aGlzLnNuYXAuc2VhTGV2ZWxSaXNlTTtcbiAgICBjb25zdCB3ZXRsYW5kQXR0ZW51YXRpb25NID0gdGhpcy5zbmFwLndldGxhbmRMZXZlbCAqIDAuMzU7XG4gICAgY29uc3QgZWZmZWN0aXZlU3VyZ2VNID0gTWF0aC5tYXgoMC40LCByYXdTdXJnZU0gLSB3ZXRsYW5kQXR0ZW51YXRpb25NKTtcbiAgICBjb25zdCBjcmVzdCA9IFNFQVdBTExfQ1JFU1RTX01bdGhpcy5zbmFwLnNlYXdhbGxMZXZlbF07XG4gICAgY29uc3Qgc2Vhd2FsbEJsb2NrZWQgPSBjcmVzdCA+IDAgJiYgZWZmZWN0aXZlU3VyZ2VNIDw9IGNyZXN0O1xuICAgIGNvbnN0IHNlYXdhbGxPdmVydG9wcGVkID0gY3Jlc3QgPiAwICYmIGVmZmVjdGl2ZVN1cmdlTSA+IGNyZXN0O1xuICAgIHJldHVybiB7IHJhd1N1cmdlTSwgZWZmZWN0aXZlU3VyZ2VNLCBzZWF3YWxsQmxvY2tlZCwgc2Vhd2FsbE92ZXJ0b3BwZWQgfTtcbiAgfVxuXG4gIC8qKiBDb21wdXRlcyB6b25lIGRhbWFnZSBpbiAkTSBmb3IgYSBnaXZlbiBzdG9ybSB0aWVyLiAqL1xuICBwdWJsaWMgY29tcHV0ZVpvbmVEYW1hZ2VNKFxuICAgIHpvbmVJZDogWm9uZUlkLFxuICAgIHRpZXI6ICcxMHlyJyB8ICc1MHlyJyB8ICcxMDB5cicsXG4gICAgaWdub3JlTWl0aWdhdGlvbiA9IGZhbHNlXG4gICk6IG51bWJlciB7XG4gICAgY29uc3QgeiA9IHRoaXMuc25hcC56b25lc1t6b25lSWRdO1xuICAgIGNvbnN0IGJhc2VTdXJnZSA9IFNUT1JNX1NQRUNTW3RpZXJdLmJhc2VTdXJnZU0gKyB0aGlzLnNuYXAuc2VhTGV2ZWxSaXNlTTtcbiAgICBjb25zdCB3ZXRsYW5kQXR0ZW4gPSBpZ25vcmVNaXRpZ2F0aW9uID8gMCA6IHRoaXMuc25hcC53ZXRsYW5kTGV2ZWwgKiAwLjM1O1xuICAgIGNvbnN0IGVmZmVjdGl2ZVN1cmdlID0gTWF0aC5tYXgoMC40LCBiYXNlU3VyZ2UgLSB3ZXRsYW5kQXR0ZW4pO1xuICAgIGNvbnN0IGVsZXZCb29zdCA9IGlnbm9yZU1pdGlnYXRpb24gPyAwIDogei5lbGV2YXRpb25MZXZlbCAqIDAuODtcbiAgICBjb25zdCBlZmZFbGV2ID0gei5iYXNlRWxldmF0aW9uTSArIGVsZXZCb29zdDtcblxuICAgIGNvbnN0IGRlcHRoID0gZWZmZWN0aXZlU3VyZ2UgLSBlZmZFbGV2O1xuICAgIGlmIChkZXB0aCA8PSAwKSByZXR1cm4gMDtcblxuICAgIC8vIERhbWFnZSByYXRpbyBzY2FsZXMgc21vb3RobHkgd2l0aCBmbG9vZCBkZXB0aCAoMC4uMi44bSA9PiB1cCB0byA2MiUgb2Ygc3RydWN0dXJlIHZhbHVlKVxuICAgIGxldCBkYW1hZ2VSYXRpbyA9IE1hdGgubWluKDAuNjIsIDAuMTIgKyBkZXB0aCAqIDAuMTgpO1xuXG4gICAgLy8gV2V0bGFuZHMgYWxzbyBzaHJpbmsgZmxvb2Qtem9uZSBhcmVhICgtMTIlIHBlciBsZXZlbClcbiAgICBpZiAoIWlnbm9yZU1pdGlnYXRpb24gJiYgdGhpcy5zbmFwLndldGxhbmRMZXZlbCA+IDApIHtcbiAgICAgIGRhbWFnZVJhdGlvICo9IDEgLSB0aGlzLnNuYXAud2V0bGFuZExldmVsICogMC4xMjtcbiAgICB9XG5cbiAgICAvLyBTZWF3YWxsIGJsb2NrcyB1cCB0byBpdHMgY3Jlc3Q7IGlmIG92ZXJ0b3BwZWQsIHdhdmUgc3BpbGxzIG92ZXIgd2l0aCBtaW5pbWFsIHByb3RlY3Rpb25cbiAgICBpZiAoIWlnbm9yZU1pdGlnYXRpb24gJiYgdGhpcy5zbmFwLnNlYXdhbGxMZXZlbCA+IDApIHtcbiAgICAgIGNvbnN0IGNyZXN0ID0gU0VBV0FMTF9DUkVTVFNfTVt0aGlzLnNuYXAuc2Vhd2FsbExldmVsXTtcbiAgICAgIGlmIChlZmZlY3RpdmVTdXJnZSA8PSBjcmVzdCkge1xuICAgICAgICBkYW1hZ2VSYXRpbyAqPSAwLjEwOyAvLyA5MCUgYmxvY2tlZCAobWlub3Igc2VlcGFnZSBvbmx5KVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZGFtYWdlUmF0aW8gKj0gMC45NjsgLy8gT3ZlcnRvcHBlZCFcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBleHBvc3VyZSA9IHoudG90YWxWYWx1ZU0gKyB6LmV4dHJhRXhwb3N1cmVNO1xuICAgIHJldHVybiBOdW1iZXIoKGV4cG9zdXJlICogZGFtYWdlUmF0aW8pLnRvRml4ZWQoMykpO1xuICB9XG5cbiAgLyoqIENoZWNrcyBpZiBhbiBpbmRpdmlkdWFsIGJ1aWxkaW5nIGlzIGZsb29kZWQgdW5kZXIgYSBnaXZlbiBzdXJnZSB0aWVyLiAqL1xuICBwdWJsaWMgaXNCdWlsZGluZ0F0UmlzayhiOiBCdWlsZGluZ0JsdWVwcmludCwgdGllcjogU3VyZ2VUaWVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRpZXIgPT09ICdub25lJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHogPSB0aGlzLnNuYXAuem9uZXNbYi56b25lXTtcbiAgICBjb25zdCB7IGVmZmVjdGl2ZVN1cmdlTSwgc2Vhd2FsbEJsb2NrZWQgfSA9IHRoaXMuZ2V0RWZmZWN0aXZlU3VyZ2VNKHRpZXIpO1xuICAgIGlmIChzZWF3YWxsQmxvY2tlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGVmZkVsZXYgPSBiLmJhc2VFbGV2YXRpb25NICsgei5lbGV2YXRpb25MZXZlbCAqIDAuODtcbiAgICByZXR1cm4gZWZmZWN0aXZlU3VyZ2VNID4gZWZmRWxldjtcbiAgfVxuXG4gIHB1YmxpYyByZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk6IHZvaWQge1xuICAgIHRoaXMuc25hcC5zZWF3YWxsQ3Jlc3RNID0gU0VBV0FMTF9DUkVTVFNfTVt0aGlzLnNuYXAuc2Vhd2FsbExldmVsXTtcbiAgICBsZXQgdG90YWxFYWwgPSAwO1xuXG4gICAgKFsnc2hvcmUnLCAndGVycmFjZScsICdyaWRnZSddIGFzIFpvbmVJZFtdKS5mb3JFYWNoKCh6aWQpID0+IHtcbiAgICAgIGNvbnN0IHogPSB0aGlzLnNuYXAuem9uZXNbemlkXTtcbiAgICAgIGNvbnN0IGQxMCA9IHRoaXMuY29tcHV0ZVpvbmVEYW1hZ2VNKHppZCwgJzEweXInKTtcbiAgICAgIGNvbnN0IGQ1MCA9IHRoaXMuY29tcHV0ZVpvbmVEYW1hZ2VNKHppZCwgJzUweXInKTtcbiAgICAgIGNvbnN0IGQxMDAgPSB0aGlzLmNvbXB1dGVab25lRGFtYWdlTSh6aWQsICcxMDB5cicpO1xuICAgICAgei5kYW1hZ2VCeVRpZXIgPSB7ICcxMHlyJzogZDEwLCAnNTB5cic6IGQ1MCwgJzEwMHlyJzogZDEwMCB9O1xuXG4gICAgICAvLyBHZW9tZXRyaWMgcHJvYmFiaWxpdHkgRUFMID0gc3VtKFBfaSAqIERhbWFnZV9pKVxuICAgICAgY29uc3QgZWFsID1cbiAgICAgICAgU1RPUk1fU1BFQ1NbJzEweXInXS5wcm9iICogZDEwICtcbiAgICAgICAgU1RPUk1fU1BFQ1NbJzUweXInXS5wcm9iICogZDUwICtcbiAgICAgICAgU1RPUk1fU1BFQ1NbJzEwMHlyJ10ucHJvYiAqIGQxMDA7XG4gICAgICB6LmVhbE0gPSBOdW1iZXIoZWFsLnRvRml4ZWQoMykpO1xuICAgICAgdG90YWxFYWwgKz0gei5lYWxNO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbmFwLnRvdGFsRWFsTSA9IE51bWJlcih0b3RhbEVhbC50b0ZpeGVkKDMpKTtcblxuICAgIC8vIENvbXB1dGUgcHJlbWl1bXMgYmFzZWQgb24gc2VsZWN0ZWQgcHJpY2luZyBwb2xpY3lcbiAgICBjb25zdCB0b3RhbEJsZGdzID1cbiAgICAgIHRoaXMuc25hcC56b25lcy5zaG9yZS5idWlsZGluZ0NvdW50ICtcbiAgICAgIHRoaXMuc25hcC56b25lcy50ZXJyYWNlLmJ1aWxkaW5nQ291bnQgK1xuICAgICAgdGhpcy5zbmFwLnpvbmVzLnJpZGdlLmJ1aWxkaW5nQ291bnQ7XG5cbiAgICBsZXQgdG90YWxQcmVtID0gMDtcbiAgICAoWydzaG9yZScsICd0ZXJyYWNlJywgJ3JpZGdlJ10gYXMgWm9uZUlkW10pLmZvckVhY2goKHppZCkgPT4ge1xuICAgICAgY29uc3QgeiA9IHRoaXMuc25hcC56b25lc1t6aWRdO1xuICAgICAgbGV0IHByZW0gPSAwO1xuICAgICAgaWYgKHRoaXMuc25hcC5wb2xpY3kgPT09ICdzdWJzaWRpemVkJykge1xuICAgICAgICAvLyBVbmRlcnByaWNlcyB0b3RhbCByaXNrIGF0IDY1JSBhbmQgZmxhdHRlbnMgYWNyb3NzIGFsbCBwcm9wZXJ0aWVzXG4gICAgICAgIHByZW0gPSB0aGlzLnNuYXAudG90YWxFYWxNICogMC42NSAqICh6LmJ1aWxkaW5nQ291bnQgLyB0b3RhbEJsZGdzKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zbmFwLnBvbGljeSA9PT0gJ2JhbGFuY2VkJykge1xuICAgICAgICAvLyAxMDAlIEVBTCB3aXRoIHBhcnRpYWwgY3Jvc3Mtc3Vic2lkeVxuICAgICAgICBjb25zdCBmbGF0U2hhcmUgPSB0aGlzLnNuYXAudG90YWxFYWxNICogKHouYnVpbGRpbmdDb3VudCAvIHRvdGFsQmxkZ3MpO1xuICAgICAgICBwcmVtID0gei5lYWxNICogMC42NSArIGZsYXRTaGFyZSAqIDAuMzU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSaXNrLVJlZmxlY3RpdmUgQWN0dWFyaWFsOiBwcmljZXMgZWFjaCB6b25lIGF0IDEyMiUgb2YgaXRzIHRydWUgRUFMICsgc21hbGwgcmlkZ2UgYmFzZSBmZWVcbiAgICAgICAgcHJlbSA9IHouZWFsTSAqIDEuMjIgKyAoei5lYWxNIDwgMC4wMSA/IDAuMDIgOiAwKTtcbiAgICAgIH1cbiAgICAgIHouYW5udWFsUHJlbWl1bU0gPSBOdW1iZXIocHJlbS50b0ZpeGVkKDMpKTtcbiAgICAgIHRvdGFsUHJlbSArPSB6LmFubnVhbFByZW1pdW1NO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbmFwLnRvdGFsUHJlbWl1bU0gPSBOdW1iZXIodG90YWxQcmVtLnRvRml4ZWQoMykpO1xuICAgIHRoaXMudXBkYXRlQ3JlZGl0UmF0aW5nKCk7XG4gICAgdGhpcy51cGRhdGVTY29yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDcmVkaXRSYXRpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgZWFsID0gTWF0aC5tYXgoMC4yNSwgdGhpcy5zbmFwLnRvdGFsRWFsTSk7XG4gICAgY29uc3QgcmF0aW8gPSB0aGlzLnNuYXAucmVzZXJ2ZXNNIC8gZWFsO1xuXG4gICAgbGV0IGlkeDogbnVtYmVyO1xuICAgIGlmICh0aGlzLnNuYXAucmVzZXJ2ZXNNIDwgLTUuNSB8fCB0aGlzLnNuYXAuYmFpbG91dENvdW50ID49IDMpIGlkeCA9IDY7IC8vIEp1bmtcbiAgICBlbHNlIGlmICh0aGlzLnNuYXAucmVzZXJ2ZXNNIDwgMCkgaWR4ID0gNTsgLy8gQlxuICAgIGVsc2UgaWYgKHJhdGlvID49IDguMCAmJiB0aGlzLnNuYXAuYmFpbG91dENvdW50ID09PSAwKSBpZHggPSAwOyAvLyBBQUFcbiAgICBlbHNlIGlmIChyYXRpbyA+PSA1LjAgJiYgdGhpcy5zbmFwLmJhaWxvdXRDb3VudCA9PT0gMCkgaWR4ID0gMTsgLy8gQUFcbiAgICBlbHNlIGlmIChyYXRpbyA+PSAzLjIpIGlkeCA9IDI7IC8vIEFcbiAgICBlbHNlIGlmIChyYXRpbyA+PSAxLjgpIGlkeCA9IDM7IC8vIEJCQlxuICAgIGVsc2UgaWYgKHJhdGlvID49IDAuOCkgaWR4ID0gNDsgLy8gQkJcbiAgICBlbHNlIGlkeCA9IDU7IC8vIEJcblxuICAgIC8vIEJhaWxvdXRzIHBlbmFsaXplIG1heCBhY2hpZXZhYmxlIGNyZWRpdCByYXRpbmdcbiAgICBpZHggPSBNYXRoLm1pbig2LCBNYXRoLm1heChpZHgsIHRoaXMuc25hcC5iYWlsb3V0Q291bnQgKiAyKSk7XG5cbiAgICB0aGlzLnNuYXAuY3JlZGl0SW5kZXggPSBpZHg7XG4gICAgdGhpcy5zbmFwLmNyZWRpdFJhdGluZyA9IENSRURJVF9TQ0FMRVtpZHhdO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjcmVkaXRCb251cyA9ICg2IC0gdGhpcy5zbmFwLmNyZWRpdEluZGV4KSAqIDQwMDtcbiAgICBjb25zdCByZXNlcnZlUHRzID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLnNuYXAucmVzZXJ2ZXNNICogMjUwKSk7XG4gICAgY29uc3QgYXZvaWRlZFB0cyA9IE1hdGgucm91bmQodGhpcy5zbmFwLnRvdGFsQXZvaWRlZERhbWFnZU0gKiAxODApO1xuICAgIGNvbnN0IHllYXJQdHMgPSAodGhpcy5zbmFwLnllYXIgLSAxKSAqIDEyMDtcbiAgICB0aGlzLnNuYXAuc2NvcmUgPSBNYXRoLm1heCgwLCBjcmVkaXRCb251cyArIHJlc2VydmVQdHMgKyBhdm9pZGVkUHRzICsgeWVhclB0cyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0RWxldmF0ZUNvc3RNKHpvbmVJZDogWm9uZUlkKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5zbmFwLnpvbmVzW3pvbmVJZF0uZWxldmF0aW9uTGV2ZWw7XG4gICAgaWYgKGx2bCA+PSAzKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gRUxFVl9CQVNFX0NPU1RTX01bem9uZUlkXVtsdmxdO1xuICB9XG5cbiAgcHVibGljIGdldFdldGxhbmRDb3N0TSgpOiBudW1iZXIgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zbmFwLndldGxhbmRMZXZlbCA+PSAzKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gV0VUTEFORF9DT1NUU19NW3RoaXMuc25hcC53ZXRsYW5kTGV2ZWxdO1xuICB9XG5cbiAgcHVibGljIGdldFNlYXdhbGxDb3N0TSgpOiBudW1iZXIgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zbmFwLnNlYXdhbGxMZXZlbCA+PSAzKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gU0VBV0FMTF9DT1NUU19NW3RoaXMuc25hcC5zZWF3YWxsTGV2ZWxdO1xuICB9XG5cbiAgcHVibGljIHVwZ3JhZGVFbGV2YXRpb24oem9uZUlkOiBab25lSWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBjb3N0ID0gdGhpcy5nZXRFbGV2YXRlQ29zdE0oem9uZUlkKTtcbiAgICBpZiAoY29zdCA9PT0gbnVsbCB8fCB0aGlzLnNuYXAucmVzZXJ2ZXNNIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc25hcC5yZXNlcnZlc00gPSBOdW1iZXIoKHRoaXMuc25hcC5yZXNlcnZlc00gLSBjb3N0KS50b0ZpeGVkKDMpKTtcbiAgICB0aGlzLnNuYXAuem9uZXNbem9uZUlkXS5lbGV2YXRpb25MZXZlbCArPSAxO1xuICAgIHRoaXMuc25hcC5wcmVzc3VyZSA9IE1hdGgubWF4KDAsIHRoaXMuc25hcC5wcmVzc3VyZSAtIDQpO1xuICAgIHRoaXMucmVjb21wdXRlQWN0dWFyaWFsTWV0cmljcygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHVwZ3JhZGVXZXRsYW5kcygpOiBib29sZWFuIHtcbiAgICBjb25zdCBjb3N0ID0gdGhpcy5nZXRXZXRsYW5kQ29zdE0oKTtcbiAgICBpZiAoY29zdCA9PT0gbnVsbCB8fCB0aGlzLnNuYXAucmVzZXJ2ZXNNIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc25hcC5yZXNlcnZlc00gPSBOdW1iZXIoKHRoaXMuc25hcC5yZXNlcnZlc00gLSBjb3N0KS50b0ZpeGVkKDMpKTtcbiAgICB0aGlzLnNuYXAud2V0bGFuZExldmVsICs9IDE7XG4gICAgdGhpcy5zbmFwLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5zbmFwLnByZXNzdXJlIC0gMyk7XG4gICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdXBncmFkZVNlYXdhbGwoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgY29zdCA9IHRoaXMuZ2V0U2Vhd2FsbENvc3RNKCk7XG4gICAgaWYgKGNvc3QgPT09IG51bGwgfHwgdGhpcy5zbmFwLnJlc2VydmVzTSA8IGNvc3QpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnNuYXAucmVzZXJ2ZXNNID0gTnVtYmVyKCh0aGlzLnNuYXAucmVzZXJ2ZXNNIC0gY29zdCkudG9GaXhlZCgzKSk7XG4gICAgdGhpcy5zbmFwLnNlYXdhbGxMZXZlbCArPSAxO1xuICAgIHRoaXMuc25hcC5wcmVzc3VyZSA9IE1hdGgubWF4KDAsIHRoaXMuc25hcC5wcmVzc3VyZSAtIDUpO1xuICAgIHRoaXMucmVjb21wdXRlQWN0dWFyaWFsTWV0cmljcygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBuZXh0UmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICAvKiogUm9sbHMgYW5kIHNldHRsZXMgb25lIGZ1bGwgc2ltdWxhdGlvbiB5ZWFyLiAqL1xuICBwdWJsaWMgc2ltdWxhdGVZZWFyKGZvcmNlZE91dGNvbWU/OiBTdG9ybU91dGNvbWUpOiBZZWFyUmVwb3J0IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNuYXAucGVuZGluZ0V2ZW50KSByZXR1cm4gbnVsbDtcblxuICAgIC8vIFJvbGwgc3Rvcm0gb3V0Y29tZSB1c2luZyBnZW9tZXRyaWMgcmV0dXJuIHByb2JhYmlsaXRpZXNcbiAgICBsZXQgb3V0Y29tZTogU3Rvcm1PdXRjb21lO1xuICAgIGlmIChmb3JjZWRPdXRjb21lKSB7XG4gICAgICBvdXRjb21lID0gZm9yY2VkT3V0Y29tZTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgciA9IHRoaXMubmV4dFJhbmQoKTtcbiAgICAgIC8vIFNsaWdodCBjbGltYXRlIGFtcGxpZmljYXRpb24gb24gc3Rvcm0gZnJlcXVlbmN5IGluIGxhdGVyIGRlY2FkZVxuICAgICAgY29uc3QgY2xpbWF0ZUJ1bXAgPSB0aGlzLnNuYXAueWVhciA+PSAxMSA/IDEuMjUgOiAxLjA7XG4gICAgICBjb25zdCBwMTAwID0gU1RPUk1fU1BFQ1NbJzEwMHlyJ10ucHJvYiAqIGNsaW1hdGVCdW1wO1xuICAgICAgY29uc3QgcDUwID0gU1RPUk1fU1BFQ1NbJzUweXInXS5wcm9iICogY2xpbWF0ZUJ1bXA7XG4gICAgICBjb25zdCBwMTAgPSBTVE9STV9TUEVDU1snMTB5ciddLnByb2IgKiBjbGltYXRlQnVtcDtcbiAgICAgIGlmIChyIDwgcDEwMCkgb3V0Y29tZSA9ICcxMDB5cic7XG4gICAgICBlbHNlIGlmIChyIDwgcDEwMCArIHA1MCkgb3V0Y29tZSA9ICc1MHlyJztcbiAgICAgIGVsc2UgaWYgKHIgPCBwMTAwICsgcDUwICsgcDEwKSBvdXRjb21lID0gJzEweXInO1xuICAgICAgZWxzZSBvdXRjb21lID0gJ2NhbG0nO1xuICAgIH1cblxuICAgIGNvbnN0IGRhbWFnZUJ5Wm9uZTogUmVjb3JkPFpvbmVJZCwgbnVtYmVyPiA9IHsgc2hvcmU6IDAsIHRlcnJhY2U6IDAsIHJpZGdlOiAwIH07XG4gICAgbGV0IHJhd1N1cmdlTSA9IDA7XG4gICAgbGV0IGVmZmVjdGl2ZVN1cmdlTSA9IDA7XG4gICAgbGV0IHNlYXdhbGxCbG9ja2VkID0gZmFsc2U7XG4gICAgbGV0IHNlYXdhbGxPdmVydG9wcGVkID0gZmFsc2U7XG4gICAgbGV0IHN0b3JtUGF5b3V0TSA9IDA7XG5cbiAgICBpZiAob3V0Y29tZSAhPT0gJ2NhbG0nKSB7XG4gICAgICBjb25zdCBzdXJnZUluZm8gPSB0aGlzLmdldEVmZmVjdGl2ZVN1cmdlTShvdXRjb21lKTtcbiAgICAgIHJhd1N1cmdlTSA9IE51bWJlcihzdXJnZUluZm8ucmF3U3VyZ2VNLnRvRml4ZWQoMikpO1xuICAgICAgZWZmZWN0aXZlU3VyZ2VNID0gTnVtYmVyKHN1cmdlSW5mby5lZmZlY3RpdmVTdXJnZU0udG9GaXhlZCgyKSk7XG4gICAgICBzZWF3YWxsQmxvY2tlZCA9IHN1cmdlSW5mby5zZWF3YWxsQmxvY2tlZDtcbiAgICAgIHNlYXdhbGxPdmVydG9wcGVkID0gc3VyZ2VJbmZvLnNlYXdhbGxPdmVydG9wcGVkO1xuXG4gICAgICAoWydzaG9yZScsICd0ZXJyYWNlJywgJ3JpZGdlJ10gYXMgWm9uZUlkW10pLmZvckVhY2goKHppZCkgPT4ge1xuICAgICAgICBjb25zdCBkbWcgPSB0aGlzLmNvbXB1dGVab25lRGFtYWdlTSh6aWQsIG91dGNvbWUsIGZhbHNlKTtcbiAgICAgICAgY29uc3QgdW5taXRpZ2F0ZWQgPSB0aGlzLmNvbXB1dGVab25lRGFtYWdlTSh6aWQsIG91dGNvbWUsIHRydWUpO1xuICAgICAgICBkYW1hZ2VCeVpvbmVbemlkXSA9IGRtZztcbiAgICAgICAgc3Rvcm1QYXlvdXRNICs9IGRtZztcbiAgICAgICAgdGhpcy5zbmFwLnRvdGFsQXZvaWRlZERhbWFnZU0gPSBOdW1iZXIoXG4gICAgICAgICAgKHRoaXMuc25hcC50b3RhbEF2b2lkZWREYW1hZ2VNICsgTWF0aC5tYXgoMCwgdW5taXRpZ2F0ZWQgLSBkbWcpKS50b0ZpeGVkKDMpXG4gICAgICAgICk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBzdG9ybVBheW91dE0gPSBOdW1iZXIoc3Rvcm1QYXlvdXRNLnRvRml4ZWQoMykpO1xuICAgIHRoaXMuc25hcC50b3RhbFBhaWRDbGFpbXNNID0gTnVtYmVyKCh0aGlzLnNuYXAudG90YWxQYWlkQ2xhaW1zTSArIHN0b3JtUGF5b3V0TSkudG9GaXhlZCgzKSk7XG5cbiAgICBjb25zdCBwcmVtaXVtQ29sbGVjdGVkTSA9IHRoaXMuc25hcC50b3RhbFByZW1pdW1NO1xuICAgIC8vIEludmVzdG1lbnQgeWllbGQgb24gcG9zaXRpdmUgcmVzZXJ2ZXMgc2NhbGVzIHdpdGggbXVuaWNpcGFsIGNyZWRpdCByYXRpbmdcbiAgICBjb25zdCB5aWVsZFJhdGUgPSB0aGlzLnNuYXAuY3JlZGl0SW5kZXggPD0gMSA/IDAuMDQ1IDogdGhpcy5zbmFwLmNyZWRpdEluZGV4IDw9IDMgPyAwLjAzIDogMC4wMTU7XG4gICAgY29uc3QgaW50ZXJlc3RFYXJuZWRNID1cbiAgICAgIHRoaXMuc25hcC5yZXNlcnZlc00gPiAwID8gTnVtYmVyKCh0aGlzLnNuYXAucmVzZXJ2ZXNNICogeWllbGRSYXRlKS50b0ZpeGVkKDMpKSA6IDA7XG4gICAgY29uc3QgZGVidFBhaWRNID0gdGhpcy5zbmFwLmFubnVhbERlYnRTZXJ2aWNlTTtcblxuICAgIGNvbnN0IG5ldENoYW5nZU0gPSBOdW1iZXIoKHByZW1pdW1Db2xsZWN0ZWRNICsgaW50ZXJlc3RFYXJuZWRNIC0gZGVidFBhaWRNIC0gc3Rvcm1QYXlvdXRNKS50b0ZpeGVkKDMpKTtcbiAgICB0aGlzLnNuYXAucmVzZXJ2ZXNNID0gTnVtYmVyKCh0aGlzLnNuYXAucmVzZXJ2ZXNNICsgbmV0Q2hhbmdlTSkudG9GaXhlZCgzKSk7XG5cbiAgICAvLyBVcGRhdGUgZGV2ZWxvcGVyICYgcG9saXRpY2FsIGxvYmJ5aW5nIHByZXNzdXJlXG4gICAgY29uc3QgcHJlc3N1cmVEZWx0YSA9XG4gICAgICB0aGlzLnNuYXAucG9saWN5ID09PSAnc3Vic2lkaXplZCcgPyAtOSA6IHRoaXMuc25hcC5wb2xpY3kgPT09ICdiYWxhbmNlZCcgPyAyIDogOTtcbiAgICB0aGlzLnNuYXAucHJlc3N1cmUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuc25hcC5wcmVzc3VyZSArIHByZXNzdXJlRGVsdGEpKTtcblxuICAgIC8vIEFkdmFuY2UgeWVhciAmIHNlYS1sZXZlbCByaXNlXG4gICAgY29uc3Qgc2V0dGxlZFllYXIgPSB0aGlzLnNuYXAueWVhcjtcbiAgICBpZiAodGhpcy5zbmFwLnllYXIgPCB0aGlzLnNuYXAubWF4WWVhcnMpIHtcbiAgICAgIHRoaXMuc25hcC55ZWFyICs9IDE7XG4gICAgICAvLyBBY2NlbGVyYXRpbmcgc2VhLWxldmVsIHJpc2UgKH4wLjA0bSBlYXJseSAtPiB+MC4wN20gbGF0ZSwgcmVhY2hpbmcgfjEuMDVtIGJ5IFllYXIgMjApXG4gICAgICBjb25zdCBzbHJTdGVwID0gMC4wNCArICh0aGlzLnNuYXAueWVhciAvIHRoaXMuc25hcC5tYXhZZWFycykgKiAwLjAzO1xuICAgICAgdGhpcy5zbmFwLnNlYUxldmVsUmlzZU0gPSBOdW1iZXIoKHRoaXMuc25hcC5zZWFMZXZlbFJpc2VNICsgc2xyU3RlcCkudG9GaXhlZCgyKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc25hcC55ZWFyICs9IDE7IC8vIFRyaWdnZXJzIFllYXIgMjAgY29tcGxldGlvbiBjaGVja1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlQWN0dWFyaWFsTWV0cmljcygpO1xuXG4gICAgY29uc3QgcmVwb3J0OiBZZWFyUmVwb3J0ID0ge1xuICAgICAgeWVhcjogc2V0dGxlZFllYXIsXG4gICAgICBvdXRjb21lLFxuICAgICAgcmF3U3VyZ2VNLFxuICAgICAgZWZmZWN0aXZlU3VyZ2VNLFxuICAgICAgc2Vhd2FsbEJsb2NrZWQsXG4gICAgICBzZWF3YWxsT3ZlcnRvcHBlZCxcbiAgICAgIHByZW1pdW1Db2xsZWN0ZWRNLFxuICAgICAgaW50ZXJlc3RFYXJuZWRNLFxuICAgICAgZGVidFBhaWRNLFxuICAgICAgc3Rvcm1QYXlvdXRNLFxuICAgICAgbmV0Q2hhbmdlTSxcbiAgICAgIGRhbWFnZUJ5Wm9uZSxcbiAgICAgIHJlc2VydmVzQWZ0ZXJNOiB0aGlzLnNuYXAucmVzZXJ2ZXNNLFxuICAgICAgY3JlZGl0QWZ0ZXI6IHRoaXMuc25hcC5jcmVkaXRSYXRpbmcsXG4gICAgfTtcbiAgICB0aGlzLnNuYXAubGFzdFJlcG9ydCA9IHJlcG9ydDtcblxuICAgIC8vIENoZWNrIGluc29sdmVuY3kgLyBiYWlsb3V0IC8gZW5kLW9mLXRlcm0gLyBsb2JieWluZyBldmVudHNcbiAgICB0aGlzLmV2YWx1YXRlUG9zdFllYXJUcmlnZ2VycyhzZXR0bGVkWWVhcik7XG5cbiAgICByZXR1cm4gcmVwb3J0O1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZVBvc3RZZWFyVHJpZ2dlcnMoc2V0dGxlZFllYXI6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDEuIEluc29sdmVudCByZXNlcnZlcyAoPCAwKSAtPiBCYWlsb3V0IExvYW4gb3IgTXVuaWNpcGFsIERlZmF1bHRcbiAgICBpZiAodGhpcy5zbmFwLnJlc2VydmVzTSA8IDApIHtcbiAgICAgIGlmICh0aGlzLnNuYXAuYmFpbG91dENvdW50ID49IDIgfHwgdGhpcy5zbmFwLmNyZWRpdFJhdGluZyA9PT0gJ0p1bmsnKSB7XG4gICAgICAgIHRoaXMuc25hcC52aWN0b3J5ID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc25hcC5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLnNuYXAucGVuZGluZ0V2ZW50ID0ge1xuICAgICAgICBraW5kOiAnYmFpbG91dCcsXG4gICAgICAgIHRhZzogJ1NvbHZlbmN5IEVtZXJnZW5jeScsXG4gICAgICAgIHRpdGxlOiAnSW5zdXJhbmNlIFBvb2wgRGVmaWNpdCBcdTIwMTQgU3RhdGUgQmFpbG91dCBOZWVkZWQnLFxuICAgICAgICBib2R5OiBgU3Rvcm0gcGF5b3V0cyBwdXNoZWQgbXVuaWNpcGFsIHJlc2VydmVzIHRvIC0kJHtNYXRoLmFicyh0aGlzLnNuYXAucmVzZXJ2ZXNNKS50b0ZpeGVkKDIpfU0uIEFjY2VwdCBhbiBlbWVyZ2VuY3kgU3RhdGUgTGlxdWlkaXR5IExvYW4gdG8ga2VlcCB0aGUgdG93biBpbnN1cmVkLCBvciBkZWNsYXJlIGRlZmF1bHQuYCxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYWNjZXB0X2JhaWxvdXQnLFxuICAgICAgICAgICAgdGl0bGU6ICdBY2NlcHQgU3RhdGUgQmFpbG91dCBMb2FuICgrJDMuNTBNKScsXG4gICAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQzLjUwTSByZXNlcnZlcyBcdTAwQjcgKyQwLjQ1TS95ciBkZWJ0IHNlcnZpY2UgXHUwMEI3IENyZWRpdCBkb3duZ3JhZGUnLFxuICAgICAgICAgICAgYXBwbHk6ICgpID0+IHtcbiAgICAgICAgICAgICAgdGhpcy5zbmFwLnJlc2VydmVzTSA9IE51bWJlcigodGhpcy5zbmFwLnJlc2VydmVzTSArIDMuNSkudG9GaXhlZCgzKSk7XG4gICAgICAgICAgICAgIHRoaXMuc25hcC5iYWlsb3V0Q291bnQgKz0gMTtcbiAgICAgICAgICAgICAgdGhpcy5zbmFwLmFubnVhbERlYnRTZXJ2aWNlTSA9IE51bWJlcigodGhpcy5zbmFwLmFubnVhbERlYnRTZXJ2aWNlTSArIDAuNDUpLnRvRml4ZWQoMikpO1xuICAgICAgICAgICAgICB0aGlzLnNuYXAucGVuZGluZ0V2ZW50ID0gbnVsbDtcbiAgICAgICAgICAgICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gICAgICAgICAgICAgIHRoaXMuY2hlY2tZZWFyMjBDb21wbGV0aW9uKCk7XG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdkZWNsYXJlX2RlZmF1bHQnLFxuICAgICAgICAgICAgdGl0bGU6ICdEZWNsYXJlIFBvb2wgRGVmYXVsdCcsXG4gICAgICAgICAgICBlZmZlY3RUZXh0OiAnRW5kIGFjdHVhcmlhbCB0ZXJtIGltbWVkaWF0ZWx5JyxcbiAgICAgICAgICAgIGFwcGx5OiAoKSA9PiB7XG4gICAgICAgICAgICAgIHRoaXMuc25hcC5wZW5kaW5nRXZlbnQgPSBudWxsO1xuICAgICAgICAgICAgICB0aGlzLnNuYXAudmljdG9yeSA9IGZhbHNlO1xuICAgICAgICAgICAgICB0aGlzLnNuYXAuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH07XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gUmVhY2hlZCBlbmQgb2YgWWVhciAyMD9cbiAgICBpZiAodGhpcy5jaGVja1llYXIyMENvbXBsZXRpb24oKSkgcmV0dXJuO1xuXG4gICAgLy8gMy4gRGV2ZWxvcGVyIExvYmJ5aW5nIEV2ZW50IChoaWdoIHByZXNzdXJlIG9yIG1pbGVzdG9uZSB5ZWFycyA1LCAxMCwgMTUpXG4gICAgaWYgKFxuICAgICAgdGhpcy5zbmFwLnByZXNzdXJlID49IDcwIHx8XG4gICAgICBzZXR0bGVkWWVhciA9PT0gNSB8fFxuICAgICAgc2V0dGxlZFllYXIgPT09IDEwIHx8XG4gICAgICBzZXR0bGVkWWVhciA9PT0gMTVcbiAgICApIHtcbiAgICAgIHRoaXMudHJpZ2dlckRldmVsb3BlckV2ZW50KHNldHRsZWRZZWFyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrWWVhcjIwQ29tcGxldGlvbigpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zbmFwLnllYXIgPiB0aGlzLnNuYXAubWF4WWVhcnMpIHtcbiAgICAgIHRoaXMuc25hcC55ZWFyID0gdGhpcy5zbmFwLm1heFllYXJzO1xuICAgICAgY29uc3Qgc29sdmVudCA9IHRoaXMuc25hcC5yZXNlcnZlc00gPj0gMCAmJiB0aGlzLnNuYXAuY3JlZGl0SW5kZXggPD0gMzsgLy8gQkJCIG9yIGJldHRlclxuICAgICAgdGhpcy5zbmFwLnZpY3RvcnkgPSBzb2x2ZW50O1xuICAgICAgdGhpcy5zbmFwLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRGV2ZWxvcGVyRXZlbnQoeWVhcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaGlnaFByZXNzdXJlID0gdGhpcy5zbmFwLnByZXNzdXJlID49IDcwO1xuICAgIHRoaXMuc25hcC5wZW5kaW5nRXZlbnQgPSB7XG4gICAgICBraW5kOiAnbG9iYnlpbmcnLFxuICAgICAgdGFnOiBoaWdoUHJlc3N1cmUgPyAnUG9saXRpY2FsIFByZXNzdXJlIFBlYWsnIDogYFllYXIgJHt5ZWFyfSBDb2FzdGFsIENvdW5jaWxgLFxuICAgICAgdGl0bGU6IGhpZ2hQcmVzc3VyZVxuICAgICAgICA/ICdEZXZlbG9wZXJzIERlbWFuZCBQcmVtaXVtIEZyZWV6ZSdcbiAgICAgICAgOiAnV2F0ZXJmcm9udCBDb25kbyBQcm9wb3NhbCAoTG93IFNob3JlKScsXG4gICAgICBib2R5OiBoaWdoUHJlc3N1cmVcbiAgICAgICAgPyAnUmVhbC1lc3RhdGUgbG9iYnlpc3RzIGFyZSBwcmVzc3VyaW5nIENpdHkgQ291bmNpbCBvdmVyIHJpc2stcmVmbGVjdGl2ZSBpbnN1cmFuY2UgcmF0ZXMuIFRoZXkgdGhyZWF0ZW4gdG8gYmxvY2sgcmVzaWxpZW5jZSBidWRnZXRzIHVubGVzcyB5b3Ugb2ZmZXIgY29uY2Vzc2lvbnMuJ1xuICAgICAgICA6ICdBIGNvYXN0YWwgY29uc29ydGl1bSBwcm9wb3NlcyBuZXcgbHV4dXJ5IHZpbGxhcyBhbG9uZyB0aGUgMFx1MjAxMzJtIExvdy1MeWluZyBTaG9yZS4gQXBwcm92aW5nIGJyaW5ncyBhbiBpbW1lZGlhdGUgZmVlIHdpbmRmYWxsLCBidXQgZXhwYW5kcyBmbG9vZCBleHBvc3VyZS4nLFxuICAgICAgY2hvaWNlczogaGlnaFByZXNzdXJlXG4gICAgICAgID8gW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2NvbmNlZGVfc3Vic2lkeScsXG4gICAgICAgICAgICAgIHRpdGxlOiAnU3dpdGNoIHRvIFN1YnNpZGl6ZWQgUmF0ZXMgVGVtcG9yYXJpbHknLFxuICAgICAgICAgICAgICBlZmZlY3RUZXh0OiAnUG9saWN5IC0+IFN1YnNpZGl6ZWQgXHUwMEI3IC0zMCUgUHJlc3N1cmUnLFxuICAgICAgICAgICAgICBhcHBseTogKCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5wb2xpY3kgPSAnc3Vic2lkaXplZCc7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5zbmFwLnByZXNzdXJlIC0gMzApO1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5wZW5kaW5nRXZlbnQgPSBudWxsO1xuICAgICAgICAgICAgICAgIHRoaXMucmVjb21wdXRlQWN0dWFyaWFsTWV0cmljcygpO1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdmdW5kX3JlYmF0ZScsXG4gICAgICAgICAgICAgIHRpdGxlOiAnT2ZmZXIgRWxldmF0aW9uIEdyYW50IFJlYmF0ZSAoLSQwLjY1TSknLFxuICAgICAgICAgICAgICBlZmZlY3RUZXh0OiAnLSQwLjY1TSByZXNlcnZlcyBcdTAwQjcgLTI1JSBQcmVzc3VyZSBcdTAwQjcgS2VlcCBwb2xpY3knLFxuICAgICAgICAgICAgICBhcHBseTogKCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5yZXNlcnZlc00gPSBOdW1iZXIoKHRoaXMuc25hcC5yZXNlcnZlc00gLSAwLjY1KS50b0ZpeGVkKDMpKTtcbiAgICAgICAgICAgICAgICB0aGlzLnNuYXAucHJlc3N1cmUgPSBNYXRoLm1heCgwLCB0aGlzLnNuYXAucHJlc3N1cmUgLSAyNSk7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnBlbmRpbmdFdmVudCA9IG51bGw7XG4gICAgICAgICAgICAgICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2hvbGRfZmlybScsXG4gICAgICAgICAgICAgIHRpdGxlOiAnSG9sZCBGaXJtIG9uIEFjdHVhcmlhbCBTY2llbmNlJyxcbiAgICAgICAgICAgICAgZWZmZWN0VGV4dDogJ0tlZXAgcG9saWN5ICYgcmVzZXJ2ZXMgXHUwMEI3IFByZXNzdXJlIHN0YXlzIGhpZ2gnLFxuICAgICAgICAgICAgICBhcHBseTogKCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5wcmVzc3VyZSA9IE1hdGgubWF4KDUwLCB0aGlzLnNuYXAucHJlc3N1cmUgLSAxMCk7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnBlbmRpbmdFdmVudCA9IG51bGw7XG4gICAgICAgICAgICAgICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF1cbiAgICAgICAgOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYXBwcm92ZV9yYXcnLFxuICAgICAgICAgICAgICB0aXRsZTogJ0FwcHJvdmUgU3RhbmRhcmQgQmVhY2hmcm9udCBDb25kb3MnLFxuICAgICAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQwLjg1TSBmZWUgd2luZGZhbGwgXHUwMEI3ICskMi40TSBTaG9yZSBmbG9vZCBleHBvc3VyZSBcdTAwQjcgLTE4JSBQcmVzc3VyZScsXG4gICAgICAgICAgICAgIGFwcGx5OiAoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnJlc2VydmVzTSA9IE51bWJlcigodGhpcy5zbmFwLnJlc2VydmVzTSArIDAuODUpLnRvRml4ZWQoMykpO1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC56b25lcy5zaG9yZS5leHRyYUV4cG9zdXJlTSA9IE51bWJlcihcbiAgICAgICAgICAgICAgICAgICh0aGlzLnNuYXAuem9uZXMuc2hvcmUuZXh0cmFFeHBvc3VyZU0gKyAyLjQpLnRvRml4ZWQoMilcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5wcmVzc3VyZSA9IE1hdGgubWF4KDAsIHRoaXMuc25hcC5wcmVzc3VyZSAtIDE4KTtcbiAgICAgICAgICAgICAgICB0aGlzLnNuYXAucGVuZGluZ0V2ZW50ID0gbnVsbDtcbiAgICAgICAgICAgICAgICB0aGlzLnJlY29tcHV0ZUFjdHVhcmlhbE1ldHJpY3MoKTtcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncmVxdWlyZV9zdGlsdHMnLFxuICAgICAgICAgICAgICB0aXRsZTogJ01hbmRhdGUgRWxldmF0ZWQgUGlsaW5ncyAoQ29tcHJvbWlzZSknLFxuICAgICAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQwLjM1TSBmZWUgXHUwMEI3ICskMC44TSBUZXJyYWNlIGV4cG9zdXJlIFx1MDBCNyAtOCUgUHJlc3N1cmUnLFxuICAgICAgICAgICAgICBhcHBseTogKCkgPT4ge1xuICAgICAgICAgICAgICAgIHRoaXMuc25hcC5yZXNlcnZlc00gPSBOdW1iZXIoKHRoaXMuc25hcC5yZXNlcnZlc00gKyAwLjM1KS50b0ZpeGVkKDMpKTtcbiAgICAgICAgICAgICAgICB0aGlzLnNuYXAuem9uZXMudGVycmFjZS5leHRyYUV4cG9zdXJlTSA9IE51bWJlcihcbiAgICAgICAgICAgICAgICAgICh0aGlzLnNuYXAuem9uZXMudGVycmFjZS5leHRyYUV4cG9zdXJlTSArIDAuOCkudG9GaXhlZCgyKVxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5zbmFwLnByZXNzdXJlIC0gOCk7XG4gICAgICAgICAgICAgICAgdGhpcy5zbmFwLnBlbmRpbmdFdmVudCA9IG51bGw7XG4gICAgICAgICAgICAgICAgdGhpcy5yZWNvbXB1dGVBY3R1YXJpYWxNZXRyaWNzKCk7XG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3JlamVjdF96b25pbmcnLFxuICAgICAgICAgICAgICB0aXRsZTogJ1JlamVjdCBcdTIwMTQgUHJlc2VydmUgQ29hc3RhbCBCdWZmZXInLFxuICAgICAgICAgICAgICBlZmZlY3RUZXh0OiAnTm8gbmV3IGZsb29kIGV4cG9zdXJlIFx1MDBCNyArMTQlIFByZXNzdXJlJyxcbiAgICAgICAgICAgICAgYXBwbHk6ICgpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLnNuYXAucHJlc3N1cmUgPSBNYXRoLm1pbigxMDAsIHRoaXMuc25hcC5wcmVzc3VyZSArIDE0KTtcbiAgICAgICAgICAgICAgICB0aGlzLnNuYXAucGVuZGluZ0V2ZW50ID0gbnVsbDtcbiAgICAgICAgICAgICAgICB0aGlzLnJlY29tcHV0ZUFjdHVhcmlhbE1ldHJpY3MoKTtcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQXVkaW9Db250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzdXJnZV9zb2x2ZW5jeV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSB0cnVlO1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHsgY29hc3RfYmdtOiAnYXNzZXRzL2F1ZGlvL2FtYmllbnRfY29hc3QubXAzJyB9KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBGYWxsYmFjayBzaWxlbnRseSBpZiBhdWRpbyBkZWNvZGluZyBmYWlscyBpbiBoZWFkbGVzcyBtb2RlXG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy5zdGFydGVkKSB7XG4gICAgICB0aGlzLnN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdjb2FzdF9iZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gU2FmZSBuby1vcFxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHgoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgZGVzdDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBkZXN0IH07XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGVudiA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFlbnYpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZGVzdCB9ID0gZW52O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjYwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuMDU1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xOCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNik7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDY1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VG9nZ2xlKGhpZ2ggPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgZW52ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWVudikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBkZXN0IH0gPSBlbnY7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGhpZ2ggPyAzNDAgOiA0ODAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGhpZ2ggPyA1ODAgOiAzMDAsIG5vdyArIDAuMDkpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjEpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjExKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QnVpbGQoKTogdm9pZCB7XG4gICAgY29uc3QgZW52ID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWVudikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBkZXN0IH0gPSBlbnY7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gVHdvLXRvbmUgY29uc3RydWN0aW9uIHRodWQgKyBjcmlzcCBjaGltZVxuICAgIGNvbnN0IGZyZXFzID0gWzIyMCwgNDQwLCA2NjBdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gaSA9PT0gMCA/ICd0cmlhbmdsZScgOiAnc2luZSc7XG4gICAgICBjb25zdCB0MCA9IG5vdyArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdDApO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMiwgdDApO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQwICsgMC4xNik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuMTcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMZWRnZXJDaGltZShwb3NpdGl2ZSA9IHRydWUpOiB2b2lkIHtcbiAgICBjb25zdCBlbnYgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZW52KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IGVudjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IHBvc2l0aXZlID8gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTldIDogWzM5Mi4wLCAzNDkuMjMsIDI5My42Nl07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjIyKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuMjQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdXJnZVdhdmUoaW50ZW5zaXR5OiAxIHwgMiB8IDMpOiB2b2lkIHtcbiAgICBjb25zdCBlbnYgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZW52KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IGVudjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgZHVyID0gMC42NSArIGludGVuc2l0eSAqIDAuMjg7XG5cbiAgICAvLyBGaWx0ZXJlZCB3aGl0ZSBub2lzZSBvY2VhbiBzdXJnZSBzd2VsbFxuICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogZHVyKTtcbiAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZmZlclNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnVmZmVyU2l6ZTsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjg7XG4gICAgfVxuXG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmZmVyO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE4MCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIwICsgaW50ZW5zaXR5ICogMTgwLCBub3cgKyBkdXIgKiAwLjQ1KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTQwLCBub3cgKyBkdXIpO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMS40O1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIgKyBpbnRlbnNpdHkgKiAwLjA4LCBub3cgKyBkdXIgKiAwLjM1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgZHVyKTtcblxuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcbiAgICBub2lzZS5zdG9wKG5vdyArIGR1ciArIDAuMDUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlFbmRGYW5mYXJlKHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBlbnYgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZW52KSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IGVudjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IHZpY3RvcnkgPyBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XSA6IFszMTEuMTMsIDI5My42NiwgMjYxLjYzLCAxOTYuMF07XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IHZpY3RvcnkgPyAndHJpYW5nbGUnIDogJ3Nhd3Rvb3RoJztcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjEyO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2aWN0b3J5ID8gMC4yIDogMC4xMiwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNDIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC40NSk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgQWN0dWFyaWFsU2ltdWxhdGlvbiwgQlVJTERJTkdTIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBCdWlsZGluZ0JsdWVwcmludCwgU3VyZ2VUaWVyLCBZZWFyUmVwb3J0LCBab25lSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCdWlsZGluZ05vZGUge1xuICBicDogQnVpbGRpbmdCbHVlcHJpbnQ7XG4gIHNoYWRvdzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgc3RpbHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICByaXNrUmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuaW50ZXJmYWNlIE1hcFRyYW5zZm9ybSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbn1cblxuY29uc3QgU0hPUkVMSU5FX1UgPSBbXG4gIHsgdjogMC4wLCB1OiAwLjMwIH0sXG4gIHsgdjogMC4xNiwgdTogMC4zNyB9LFxuICB7IHY6IDAuMzIsIHU6IDAuNDAgfSxcbiAgeyB2OiAwLjQ4LCB1OiAwLjQzIH0sXG4gIHsgdjogMC42NCwgdTogMC40MiB9LFxuICB7IHY6IDAuODIsIHU6IDAuMzggfSxcbiAgeyB2OiAxLjAsIHU6IDAuMzYgfSxcbl07XG5cbmNvbnN0IENPTlRPVVJfMk1fVSA9IFtcbiAgeyB2OiAwLjAsIHU6IDAuNDUgfSxcbiAgeyB2OiAwLjE4LCB1OiAwLjUwIH0sXG4gIHsgdjogMC4zNSwgdTogMC41NiB9LFxuICB7IHY6IDAuNTIsIHU6IDAuNTggfSxcbiAgeyB2OiAwLjY4LCB1OiAwLjU0IH0sXG4gIHsgdjogMC44NSwgdTogMC41MCB9LFxuICB7IHY6IDEuMCwgdTogMC40NyB9LFxuXTtcblxuY29uc3QgQ09OVE9VUl81TV9VID0gW1xuICB7IHY6IDAuMCwgdTogMC42OSB9LFxuICB7IHY6IDAuMjAsIHU6IDAuNzMgfSxcbiAgeyB2OiAwLjQyLCB1OiAwLjc3IH0sXG4gIHsgdjogMC42NCwgdTogMC43NiB9LFxuICB7IHY6IDAuODQsIHU6IDAuNzEgfSxcbiAgeyB2OiAxLjAsIHU6IDAuNjggfSxcbl07XG5cbmNvbnN0IFdFVExBTkRfU0xPVFM6IEFycmF5PHsgdTogbnVtYmVyOyB2OiBudW1iZXI7IG1pbkx2bDogbnVtYmVyOyBzY2FsZTogbnVtYmVyIH0+ID0gW1xuICB7IHU6IDAuMzcsIHY6IDAuMjIsIG1pbkx2bDogMSwgc2NhbGU6IDAuMzIgfSxcbiAgeyB1OiAwLjQxLCB2OiAwLjU2LCBtaW5Mdmw6IDEsIHNjYWxlOiAwLjM0IH0sXG4gIHsgdTogMC4zOSwgdjogMC4zOCwgbWluTHZsOiAyLCBzY2FsZTogMC4zMyB9LFxuICB7IHU6IDAuMzgsIHY6IDAuNzYsIG1pbkx2bDogMiwgc2NhbGU6IDAuMzIgfSxcbiAgeyB1OiAwLjM0LCB2OiAwLjEwLCBtaW5Mdmw6IDMsIHNjYWxlOiAwLjMwIH0sXG4gIHsgdTogMC4zNiwgdjogMC45MCwgbWluTHZsOiAzLCBzY2FsZTogMC4zMSB9LFxuXTtcblxuY29uc3QgU0VBV0FMTF9TTE9UUzogQXJyYXk8eyB1OiBudW1iZXI7IHY6IG51bWJlcjsgYW5nbGU6IG51bWJlciB9PiA9IFtcbiAgeyB1OiAwLjMzLCB2OiAwLjEwLCBhbmdsZTogMC4yNSB9LFxuICB7IHU6IDAuMzgsIHY6IDAuMjUsIGFuZ2xlOiAwLjE2IH0sXG4gIHsgdTogMC40MSwgdjogMC40MCwgYW5nbGU6IDAuMTIgfSxcbiAgeyB1OiAwLjQzLCB2OiAwLjU1LCBhbmdsZTogLTAuMDUgfSxcbiAgeyB1OiAwLjQwLCB2OiAwLjcxLCBhbmdsZTogLTAuMTggfSxcbiAgeyB1OiAwLjM3LCB2OiAwLjg3LCBhbmdsZTogLTAuMTQgfSxcbl07XG5cbmV4cG9ydCBjbGFzcyBDb2FzdGFsU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IEFjdHVhcmlhbFNpbXVsYXRpb247XG4gIHByaXZhdGUgYnVzITogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIG1hcEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbnRvdXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2F2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdXJnZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB6b25lTGFiZWxzOiBSZWNvcmQ8Wm9uZUlkLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4gPSB7fSBhcyBSZWNvcmQ8Wm9uZUlkLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD47XG4gIHByaXZhdGUgYnVpbGRpbmdOb2RlczogQnVpbGRpbmdOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSB3ZXRsYW5kU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWF3YWxsU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBtYXBUeDogTWFwVHJhbnNmb3JtID0geyB4OiAwLCB5OiAwLCB3OiAxMjgwLCBoOiA3MjAsIHNjYWxlOiAxIH07XG5cbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgc3Rvcm1BbmltQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgc3Rvcm1BbmltVGltZXIgPSAwO1xuICBwcml2YXRlIHN0b3JtQW5pbUR1cmF0aW9uID0gMS4zNTtcbiAgcHJpdmF0ZSBzdG9ybUFuaW1TdXJnZU0gPSAwO1xuICBwcml2YXRlIHN0b3JtQW5pbUJsb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdG9ybUFuaW1PdmVydG9wcGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc3Rvcm1BbmltVGllcjogU3VyZ2VUaWVyID0gJ25vbmUnO1xuICBwcml2YXRlIHN0b3JtQ29tcGxldGVDYjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYm91bmRSZXNpemVIYW5kbGVyOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NvYXN0YWxTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZENvbnRleHQoc2ltOiBBY3R1YXJpYWxTaW11bGF0aW9uLCBidXM6IEV2ZW50RW1pdHRlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb2FzdGFsX21hcCcsICdhc3NldHMvYmFja2dyb3VuZHMvY29hc3RhbF9tYXAucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdob3VzZV9zaG9yZScsICdhc3NldHMvc3ByaXRlcy9ob3VzZV9zaG9yZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hvdXNlX3RlcnJhY2UnLCAnYXNzZXRzL3Nwcml0ZXMvaG91c2VfdGVycmFjZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hvdXNlX3JpZGdlJywgJ2Fzc2V0cy9zcHJpdGVzL2hvdXNlX3JpZGdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2V0bGFuZF9wYXRjaCcsICdhc3NldHMvc3ByaXRlcy93ZXRsYW5kX3BhdGNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2Vhd2FsbF9zZWdtZW50JywgJ2Fzc2V0cy9zcHJpdGVzL3NlYXdhbGxfc2VnbWVudC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0QmFja2dyb3VuZENvbG9yKCcjMTYzYjRiJyk7XG4gICAgdGhpcy5hbmltVGltZSA9IDA7XG4gICAgdGhpcy5zdG9ybUFuaW1BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmJ1aWxkaW5nTm9kZXMgPSBbXTtcbiAgICB0aGlzLndldGxhbmRTcHJpdGVzID0gW107XG4gICAgdGhpcy5zZWF3YWxsU3ByaXRlcyA9IFtdO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBjb2FzdGFsIGVsZXZhdGlvbiBtYXBcbiAgICB0aGlzLm1hcEJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvYXN0YWxfbWFwJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gVG9wb2dyYXBoaWMgY29udG91ciBvdmVybGF5ICsgYW5pbWF0ZWQgb2NlYW4gd2F2ZXNcbiAgICB0aGlzLmNvbnRvdXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMud2F2ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyAzLiBXZXRsYW5kIHBhdGNoZXMgKGhpZGRlbiB1bnRpbCB1bmxvY2tlZClcbiAgICBXRVRMQU5EX1NMT1RTLmZvckVhY2goKHNsb3QpID0+IHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd3ZXRsYW5kX3BhdGNoJykuc2V0RGVwdGgoNCkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBpbWcuc2V0RGF0YSgnc2xvdCcsIHNsb3QpO1xuICAgICAgdGhpcy53ZXRsYW5kU3ByaXRlcy5wdXNoKGltZyk7XG4gICAgfSk7XG5cbiAgICAvLyA0LiBTZWF3YWxsIHNlZ21lbnRzIChoaWRkZW4gdW50aWwgdW5sb2NrZWQpXG4gICAgU0VBV0FMTF9TTE9UUy5mb3JFYWNoKChzbG90KSA9PiB7XG4gICAgICBjb25zdCBpbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2Vhd2FsbF9zZWdtZW50Jykuc2V0RGVwdGgoNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBpbWcuc2V0RGF0YSgnc2xvdCcsIHNsb3QpO1xuICAgICAgdGhpcy5zZWF3YWxsU3ByaXRlcy5wdXNoKGltZyk7XG4gICAgfSk7XG5cbiAgICAvLyA1LiBCdWlsZGluZ3Mgd2l0aCBzdGlsdCByaXNlcnMsIHJpc2sgcmluZ3MsIGFuZCBlbGV2YXRpb24gYmFkZ2VzXG4gICAgQlVJTERJTkdTLmZvckVhY2goKGJwKSA9PiB7XG4gICAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMjgsIDI0LCAweDA4MTYxZiwgMC40Mikuc2V0RGVwdGgoNik7XG4gICAgICBjb25zdCBzdGlsdHMgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgYnAuc3ByaXRlS2V5KS5zZXREZXB0aCg4KTtcbiAgICAgIGNvbnN0IHJpc2tSaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDI2LCAweGYwNjQ1OCwgMC4yNSkuc2V0U3Ryb2tlU3R5bGUoMi41LCAweGYwNjQ1OCwgMC45NSkuc2V0RGVwdGgoOSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBjb25zdCBiYWRnZUJnID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDAsIDQ0LCAxNSwgMHgwYjFkMjgsIDAuODgpLnNldFN0cm9rZVN0eWxlKDEsIDB4N2RjNGQ2LCAwLjYpLnNldERlcHRoKDE0KTtcbiAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGAke2JwLmJhc2VFbGV2YXRpb25NLnRvRml4ZWQoMSl9bWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNlZWY2ZjknLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE1KTtcblxuICAgICAgdGhpcy5idWlsZGluZ05vZGVzLnB1c2goeyBicCwgc2hhZG93LCBzdGlsdHMsIHNwcml0ZSwgcmlza1JpbmcsIGJhZGdlQmcsIGJhZGdlVGV4dCB9KTtcbiAgICB9KTtcblxuICAgIC8vIDYuIFRyYW5zbHVjZW50IGFuaW1hdGVkIHN0b3JtLXN1cmdlIHdhdGVyIGxheWVyIChhYm92ZSBzaG9yZSAmIGJ1aWxkaW5ncyBmb3IgZmxvb2QgcmVhZGFiaWxpdHkpXG4gICAgdGhpcy5zdXJnZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTEpO1xuXG4gICAgLy8gNy4gWm9uZSBjb250b3VyIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDEwLCAyNCwgMzQsIDAuNzIpJyxcbiAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMyB9LFxuICAgIH07XG4gICAgdGhpcy56b25lTGFiZWxzID0ge1xuICAgICAgc2hvcmU6IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1pPTkUgQSBcdTAwQjcgU0hPUkUgMFx1MjAxMzJtJywgbGFiZWxTdHlsZSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMTYpLFxuICAgICAgdGVycmFjZTogdGhpcy5hZGQudGV4dCgwLCAwLCAnWk9ORSBCIFx1MDBCNyBURVJSQUNFIDJcdTIwMTM1bScsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDE2KSxcbiAgICAgIHJpZGdlOiB0aGlzLmFkZC50ZXh0KDAsIDAsICdaT05FIEMgXHUwMEI3IFJJREdFIDVtKycsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDE2KSxcbiAgICB9O1xuXG4gICAgLy8gRGlyZWN0IHRhcC9jbGljayBvbiBtYXAgc2VsZWN0cyBlbGV2YXRpb24gem9uZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5zaW0gfHwgdGhpcy5zaW0uZ2V0U25hcHNob3QoKS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgdSA9IChwdHIueCAtIHRoaXMubWFwVHgueCkgLyB0aGlzLm1hcFR4Lnc7XG4gICAgICBjb25zdCB2ID0gKHB0ci55IC0gdGhpcy5tYXBUeC55KSAvIHRoaXMubWFwVHguaDtcbiAgICAgIGlmICh1IDwgMC4yNSB8fCB1ID4gMS4wIHx8IHYgPCAwIHx8IHYgPiAxKSByZXR1cm47XG4gICAgICBjb25zdCBjMiA9IHRoaXMuc2FtcGxlQ3VydmVVKENPTlRPVVJfMk1fVSwgdik7XG4gICAgICBjb25zdCBjNSA9IHRoaXMuc2FtcGxlQ3VydmVVKENPTlRPVVJfNU1fVSwgdik7XG4gICAgICBjb25zdCB6b25lOiBab25lSWQgPSB1IDwgYzIgPyAnc2hvcmUnIDogdSA8IGM1ID8gJ3RlcnJhY2UnIDogJ3JpZGdlJztcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3pvbmU6c2VsZWN0Jywgem9uZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJvdW5kUmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMubGF5b3V0TWFwKCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0TWFwKCk7XG4gICAgdGhpcy5zeW5jRnJvbVN0YXRlKCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXRNYXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1hcEJnKSByZXR1cm47XG4gICAgY29uc3QgdncgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHZoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gdGhpcy5zaW0gPyB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpLnNjcmVlbiAhPT0gJ3RpdGxlJyA6IGZhbHNlO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB2aCA8PSA0ODAgfHwgdncgPD0gNzIwO1xuICAgIGNvbnN0IHRvcEJhckggPSBpc1BsYXlpbmcgPyAoY29tcGFjdCA/IDQ0IDogdncgPD0gOTIwID8gNDYgOiA1NCkgOiAwO1xuICAgIGNvbnN0IHNpZGViYXJXID0gaXNQbGF5aW5nICYmICFjb21wYWN0ID8gKHZ3IDw9IDkyMCA/IDMwMCA6IDM1NikgOiAwO1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMzIwLCB2dyAtIHNpZGViYXJXKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyNDAsIHZoIC0gdG9wQmFySCk7XG5cbiAgICAvLyBjb2FzdGFsX21hcCBpcyAyMDQ4eDEwMjQgKDI6MSkuIEZpdCBzbyB1PVswLjE4Li4wLjk4XSBmaWxscyBhdmFpbFcgYW5kIGZ1bGwgaGVpZ2h0IGZpbGxzIGF2YWlsSFxuICAgIGNvbnN0IHRleFcgPSAyMDQ4O1xuICAgIGNvbnN0IHRleEggPSAxMDI0O1xuICAgIGNvbnN0IHNjYWxlWSA9IGF2YWlsSCAvIHRleEg7XG4gICAgY29uc3Qgc2NhbGVYID0gYXZhaWxXIC8gKHRleFcgKiAwLjg0KTtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHNjYWxlWSwgc2NhbGVYICogMC45Mik7XG5cbiAgICBjb25zdCBkcmF3VyA9IHRleFcgKiBzY2FsZTtcbiAgICBjb25zdCBkcmF3SCA9IHRleEggKiBzY2FsZTtcbiAgICAvLyBBbGlnbiByaWdodCBzaWRlIG9mIG1hcCB3aXRoIHJpZ2h0IGVkZ2Ugb2YgYXZhaWxhYmxlIG1hcCBhcmVhIHNvIFJpZGdlICh1PTAuODAuLjAuOTApIGlzIGFsd2F5cyB2aXNpYmxlXG4gICAgY29uc3QgeCA9IGF2YWlsVyAtIGRyYXdXICsgKGRyYXdXIC0gYXZhaWxXKSAqIDAuMDY7XG4gICAgY29uc3QgeSA9IHRvcEJhckggKyAoYXZhaWxIIC0gZHJhd0gpICogMC41O1xuXG4gICAgdGhpcy5tYXBUeCA9IHsgeCwgeSwgdzogZHJhd1csIGg6IGRyYXdILCBzY2FsZSB9O1xuICAgIHRoaXMubWFwQmcuc2V0UG9zaXRpb24oeCwgeSkuc2V0RGlzcGxheVNpemUoZHJhd1csIGRyYXdIKTtcblxuICAgIHRoaXMucmVwb3NpdGlvbkVudGl0aWVzKCk7XG4gICAgdGhpcy5kcmF3Q29udG91cnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXZUb1dvcmxkKHU6IG51bWJlciwgdjogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5tYXBUeC54ICsgdSAqIHRoaXMubWFwVHgudyxcbiAgICAgIHk6IHRoaXMubWFwVHgueSArIHYgKiB0aGlzLm1hcFR4LmgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlQ3VydmVVKHB0czogQXJyYXk8eyB2OiBudW1iZXI7IHU6IG51bWJlciB9PiwgdjogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdikpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IGIgPSBwdHNbaSArIDFdO1xuICAgICAgaWYgKGNsYW1wZWQgPj0gYS52ICYmIGNsYW1wZWQgPD0gYi52KSB7XG4gICAgICAgIGNvbnN0IHQgPSAoY2xhbXBlZCAtIGEudikgLyBNYXRoLm1heCgwLjAwMDEsIGIudiAtIGEudik7XG4gICAgICAgIHJldHVybiBhLnUgKyAoYi51IC0gYS51KSAqIHQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBwdHNbcHRzLmxlbmd0aCAtIDFdLnU7XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25FbnRpdGllcygpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5tYXBUeC5zY2FsZTtcblxuICAgIHRoaXMud2V0bGFuZFNwcml0ZXMuZm9yRWFjaCgoaW1nKSA9PiB7XG4gICAgICBjb25zdCBzbG90ID0gaW1nLmdldERhdGEoJ3Nsb3QnKSBhcyB7IHU6IG51bWJlcjsgdjogbnVtYmVyOyBtaW5Mdmw6IG51bWJlcjsgc2NhbGU6IG51bWJlciB9O1xuICAgICAgY29uc3QgcG9zID0gdGhpcy51dlRvV29ybGQoc2xvdC51LCBzbG90LnYpO1xuICAgICAgaW1nLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSkuc2V0U2NhbGUoc2xvdC5zY2FsZSAqIHMgKiAxLjE1KTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2Vhd2FsbFNwcml0ZXMuZm9yRWFjaCgoaW1nKSA9PiB7XG4gICAgICBjb25zdCBzbG90ID0gaW1nLmdldERhdGEoJ3Nsb3QnKSBhcyB7IHU6IG51bWJlcjsgdjogbnVtYmVyOyBhbmdsZTogbnVtYmVyIH07XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnV2VG9Xb3JsZChzbG90LnUsIHNsb3Qudik7XG4gICAgICBpbWcuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KS5zZXRSb3RhdGlvbihzbG90LmFuZ2xlKS5zZXRTY2FsZSgwLjU1ICogcyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1aWxkaW5nTm9kZXMuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy51dlRvV29ybGQobm9kZS5icC51LCBub2RlLmJwLnYpO1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gbm9kZS5icC56b25lID09PSAncmlkZ2UnID8gMC4zNiA6IG5vZGUuYnAuem9uZSA9PT0gJ3RlcnJhY2UnID8gMC4zMyA6IDAuMzA7XG4gICAgICBjb25zdCBlbGV2THZsID0gdGhpcy5zaW0gPyB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpLnpvbmVzW25vZGUuYnAuem9uZV0uZWxldmF0aW9uTGV2ZWwgOiAwO1xuICAgICAgY29uc3QgbGlmdFB4ID0gZWxldkx2bCAqIDQuNSAqIHM7XG5cbiAgICAgIG5vZGUuc2hhZG93LnNldFBvc2l0aW9uKHBvcy54ICsgMyAqIHMsIHBvcy55ICsgNCAqIHMpLnNldFNjYWxlKHMgKiAxLjYpO1xuICAgICAgbm9kZS5zcHJpdGUuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55IC0gbGlmdFB4KS5zZXRTY2FsZShiYXNlU2NhbGUgKiBzICogMS4wNSk7XG4gICAgICBub2RlLnJpc2tSaW5nLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSAtIGxpZnRQeCkuc2V0U2NhbGUocyAqIDEuMTUpO1xuICAgICAgbm9kZS5iYWRnZUJnLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSArIDI0ICogcyk7XG4gICAgICBub2RlLmJhZGdlVGV4dC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyAyNCAqIHMpO1xuXG4gICAgICAvLyBEcmF3IGNyaXNwIGVsZXZhdGVkIHBpZXIgc3RpbHRzIHdoZW4gdXBncmFkZWRcbiAgICAgIG5vZGUuc3RpbHRzLmNsZWFyKCk7XG4gICAgICBpZiAoZWxldkx2bCA+IDApIHtcbiAgICAgICAgY29uc3QgdyA9IDE4ICogcztcbiAgICAgICAgY29uc3QgaCA9IGxpZnRQeCArIDggKiBzO1xuICAgICAgICBub2RlLnN0aWx0cy5saW5lU3R5bGUoTWF0aC5tYXgoMS41LCAyLjIgKiBzKSwgMHhkOGU4ZWUsIDAuOTUpO1xuICAgICAgICBub2RlLnN0aWx0cy5iZWdpblBhdGgoKTtcbiAgICAgICAgbm9kZS5zdGlsdHMubW92ZVRvKHBvcy54IC0gdyAqIDAuNSwgcG9zLnkgLSBsaWZ0UHggKyA2ICogcyk7XG4gICAgICAgIG5vZGUuc3RpbHRzLmxpbmVUbyhwb3MueCAtIHcgKiAwLjUsIHBvcy55ICsgNiAqIHMpO1xuICAgICAgICBub2RlLnN0aWx0cy5tb3ZlVG8ocG9zLnggKyB3ICogMC41LCBwb3MueSAtIGxpZnRQeCArIDYgKiBzKTtcbiAgICAgICAgbm9kZS5zdGlsdHMubGluZVRvKHBvcy54ICsgdyAqIDAuNSwgcG9zLnkgKyA2ICogcyk7XG4gICAgICAgIG5vZGUuc3RpbHRzLm1vdmVUbyhwb3MueCwgcG9zLnkgLSBsaWZ0UHggKyA4ICogcyk7XG4gICAgICAgIG5vZGUuc3RpbHRzLmxpbmVUbyhwb3MueCwgcG9zLnkgKyA4ICogcyk7XG4gICAgICAgIG5vZGUuc3RpbHRzLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgLy8gQ3Jvc3MtYnJhY2VcbiAgICAgICAgbm9kZS5zdGlsdHMubGluZVN0eWxlKE1hdGgubWF4KDEsIDEuMyAqIHMpLCAweDZmZDM4YSwgMC44NSk7XG4gICAgICAgIG5vZGUuc3RpbHRzLnN0cm9rZVJlY3QocG9zLnggLSB3ICogMC41NSwgcG9zLnkgLSBsaWZ0UHggKyAyICogcywgdyAqIDEuMSwgTWF0aC5tYXgoNCwgaCAqIDAuNCkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gWm9uZSBsYWJlbHMgcGxhY2VkIG5lYXRseSBpbiB1bm9ic3RydWN0ZWQgbWFwIGFyZWFzXG4gICAgY29uc3Qgc2hvcmVQb3MgPSB0aGlzLnV2VG9Xb3JsZCgwLjM0LCAwLjQ4KTtcbiAgICBjb25zdCB0ZXJyYWNlUG9zID0gdGhpcy51dlRvV29ybGQoMC42MiwgMC4wNik7XG4gICAgY29uc3QgcmlkZ2VQb3MgPSB0aGlzLnV2VG9Xb3JsZCgwLjg0LCAwLjA2KTtcbiAgICB0aGlzLnpvbmVMYWJlbHMuc2hvcmUuc2V0UG9zaXRpb24oc2hvcmVQb3MueCwgc2hvcmVQb3MueSk7XG4gICAgdGhpcy56b25lTGFiZWxzLnRlcnJhY2Uuc2V0UG9zaXRpb24odGVycmFjZVBvcy54LCB0ZXJyYWNlUG9zLnkpO1xuICAgIHRoaXMuem9uZUxhYmVscy5yaWRnZS5zZXRQb3NpdGlvbihyaWRnZVBvcy54LCByaWRnZVBvcy55KTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jRnJvbVN0YXRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaW0gfHwgIXRoaXMubWFwQmcpIHJldHVybjtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0uZ2V0U25hcHNob3QoKTtcblxuICAgIC8vIFdldGxhbmRzIHZpc2liaWxpdHlcbiAgICB0aGlzLndldGxhbmRTcHJpdGVzLmZvckVhY2goKGltZykgPT4ge1xuICAgICAgY29uc3Qgc2xvdCA9IGltZy5nZXREYXRhKCdzbG90JykgYXMgeyBtaW5Mdmw6IG51bWJlciB9O1xuICAgICAgaW1nLnNldFZpc2libGUoc25hcC53ZXRsYW5kTGV2ZWwgPj0gc2xvdC5taW5MdmwpO1xuICAgIH0pO1xuXG4gICAgLy8gU2Vhd2FsbCB2aXNpYmlsaXR5ICYgdGllciB0aW50XG4gICAgdGhpcy5zZWF3YWxsU3ByaXRlcy5mb3JFYWNoKChpbWcpID0+IHtcbiAgICAgIGltZy5zZXRWaXNpYmxlKHNuYXAuc2Vhd2FsbExldmVsID4gMCk7XG4gICAgICBpZiAoc25hcC5zZWF3YWxsTGV2ZWwgPT09IDEpIGltZy5zZXRUaW50KDB4ZDdkZmUzKTtcbiAgICAgIGVsc2UgaWYgKHNuYXAuc2Vhd2FsbExldmVsID09PSAyKSBpbWcuc2V0VGludCgweGI4ZDRlMCk7XG4gICAgICBlbHNlIGlmIChzbmFwLnNlYXdhbGxMZXZlbCA+PSAzKSBpbWcuc2V0VGludCgweDllZTBkOCk7XG4gICAgICBlbHNlIGltZy5jbGVhclRpbnQoKTtcbiAgICB9KTtcblxuICAgIC8vIEFjdGl2ZSBwcmV2aWV3IG9yIHN0b3JtIHRpZXIgZm9yIGJ1aWxkaW5nIHJpc2sgaW5kaWNhdG9yc1xuICAgIGNvbnN0IGFjdGl2ZVRpZXI6IFN1cmdlVGllciA9IHRoaXMuc3Rvcm1BbmltQWN0aXZlID8gdGhpcy5zdG9ybUFuaW1UaWVyIDogc25hcC5wcmV2aWV3U3VyZ2U7XG5cbiAgICB0aGlzLmJ1aWxkaW5nTm9kZXMuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgY29uc3QgeiA9IHNuYXAuem9uZXNbbm9kZS5icC56b25lXTtcbiAgICAgIGNvbnN0IGVmZkVsZXYgPSBub2RlLmJwLmJhc2VFbGV2YXRpb25NICsgei5lbGV2YXRpb25MZXZlbCAqIDAuODtcbiAgICAgIGNvbnN0IGF0UmlzayA9IHRoaXMuc2ltLmlzQnVpbGRpbmdBdFJpc2sobm9kZS5icCwgYWN0aXZlVGllcik7XG5cbiAgICAgIG5vZGUuYmFkZ2VUZXh0LnNldFRleHQoei5lbGV2YXRpb25MZXZlbCA+IDAgPyBgJHtlZmZFbGV2LnRvRml4ZWQoMSl9bVx1MjE5MWAgOiBgJHtlZmZFbGV2LnRvRml4ZWQoMSl9bWApO1xuICAgICAgaWYgKGF0Umlzaykge1xuICAgICAgICBub2RlLmJhZGdlQmcuc2V0RmlsbFN0eWxlKDB4NTIxNTE4LCAwLjk0KS5zZXRTdHJva2VTdHlsZSgxLjQsIDB4ZjA2NDU4LCAxKTtcbiAgICAgICAgbm9kZS5iYWRnZVRleHQuc2V0Q29sb3IoJyNmZmQ0ZDAnKTtcbiAgICAgICAgbm9kZS5yaXNrUmluZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfSBlbHNlIGlmICh6LmVsZXZhdGlvbkxldmVsID4gMCkge1xuICAgICAgICBub2RlLmJhZGdlQmcuc2V0RmlsbFN0eWxlKDB4MGYyZTI1LCAwLjkyKS5zZXRTdHJva2VTdHlsZSgxLjIsIDB4NmZkMzhhLCAwLjkpO1xuICAgICAgICBub2RlLmJhZGdlVGV4dC5zZXRDb2xvcignI2I5ZjdjYicpO1xuICAgICAgICBub2RlLnJpc2tSaW5nLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbm9kZS5iYWRnZUJnLnNldEZpbGxTdHlsZSgweDBiMWQyOCwgMC44OCkuc2V0U3Ryb2tlU3R5bGUoMSwgMHg3ZGM0ZDYsIDAuNTUpO1xuICAgICAgICBub2RlLmJhZGdlVGV4dC5zZXRDb2xvcignI2VlZjZmOScpO1xuICAgICAgICBub2RlLnJpc2tSaW5nLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yZXBvc2l0aW9uRW50aXRpZXMoKTtcbiAgICB0aGlzLmRyYXdDb250b3VycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29udG91cnMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvbnRvdXJHZngpIHJldHVybjtcbiAgICB0aGlzLmNvbnRvdXJHZnguY2xlYXIoKTtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0gPyB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpIDogbnVsbDtcbiAgICBjb25zdCBzZWxlY3RlZCA9IHNuYXA/LnNlbGVjdGVkWm9uZSA/PyBudWxsO1xuXG4gICAgLy8gSGlnaGxpZ2h0IHNlbGVjdGVkIGVsZXZhdGlvbiBiYW5kIHdpdGggc3VidGxlIHRyYW5zbHVjZW50IHRpbnRcbiAgICBpZiAoc2VsZWN0ZWQpIHtcbiAgICAgIGNvbnN0IGxlZnRDdXJ2ZSA9XG4gICAgICAgIHNlbGVjdGVkID09PSAnc2hvcmUnID8gU0hPUkVMSU5FX1UgOiBzZWxlY3RlZCA9PT0gJ3RlcnJhY2UnID8gQ09OVE9VUl8yTV9VIDogQ09OVE9VUl81TV9VO1xuICAgICAgY29uc3QgcmlnaHRDdXJ2ZSA9XG4gICAgICAgIHNlbGVjdGVkID09PSAnc2hvcmUnXG4gICAgICAgICAgPyBDT05UT1VSXzJNX1VcbiAgICAgICAgICA6IHNlbGVjdGVkID09PSAndGVycmFjZSdcbiAgICAgICAgICAgID8gQ09OVE9VUl81TV9VXG4gICAgICAgICAgICA6IFtcbiAgICAgICAgICAgICAgICB7IHY6IDAsIHU6IDEgfSxcbiAgICAgICAgICAgICAgICB7IHY6IDEsIHU6IDEgfSxcbiAgICAgICAgICAgICAgXTtcbiAgICAgIGNvbnN0IGNvbG9yID0gc2VsZWN0ZWQgPT09ICdzaG9yZScgPyAweGY0Yjk0MiA6IHNlbGVjdGVkID09PSAndGVycmFjZScgPyAweDM4YzliOCA6IDB4NmZkMzhhO1xuICAgICAgdGhpcy5jb250b3VyR2Z4LmZpbGxTdHlsZShjb2xvciwgMC4xNCk7XG4gICAgICB0aGlzLmNvbnRvdXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICBsZWZ0Q3VydmUuZm9yRWFjaCgocHQsIGkpID0+IHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMudXZUb1dvcmxkKHB0LnUsIHB0LnYpO1xuICAgICAgICBpZiAoaSA9PT0gMCkgdGhpcy5jb250b3VyR2Z4Lm1vdmVUbyhwLngsIHAueSk7XG4gICAgICAgIGVsc2UgdGhpcy5jb250b3VyR2Z4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgICB9KTtcbiAgICAgIGZvciAobGV0IGkgPSByaWdodEN1cnZlLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLnV2VG9Xb3JsZChyaWdodEN1cnZlW2ldLnUsIHJpZ2h0Q3VydmVbaV0udik7XG4gICAgICAgIHRoaXMuY29udG91ckdmeC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgdGhpcy5jb250b3VyR2Z4LmNsb3NlUGF0aCgpO1xuICAgICAgdGhpcy5jb250b3VyR2Z4LmZpbGxQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgZGFzaGVkLWZlZWwgdG9wb2dyYXBoaWMgY29udG91ciBsaW5lcyBmb3IgMm0gYW5kIDVtIGJvdW5kYXJpZXNcbiAgICBjb25zdCBkcmF3Q3VydmUgPSAocHRzOiBBcnJheTx7IHY6IG51bWJlcjsgdTogbnVtYmVyIH0+LCBjb2xvcjogbnVtYmVyLCBhbHBoYTogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLmNvbnRvdXJHZngubGluZVN0eWxlKDIsIGNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLmNvbnRvdXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICBwdHMuZm9yRWFjaCgocHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBwID0gdGhpcy51dlRvV29ybGQocHQudSwgcHQudik7XG4gICAgICAgIGlmIChpZHggPT09IDApIHRoaXMuY29udG91ckdmeC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgICBlbHNlIHRoaXMuY29udG91ckdmeC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmNvbnRvdXJHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH07XG5cbiAgICBkcmF3Q3VydmUoQ09OVE9VUl8yTV9VLCAweGZmZTA5ZSwgMC41OCk7XG4gICAgZHJhd0N1cnZlKENPTlRPVVJfNU1fVSwgMHhjM2U4YjUsIDAuNTgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdG9ybUFuaW1hdGlvbihyZXBvcnQ6IFllYXJSZXBvcnQsIG9uQ29tcGxldGU6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3JtQW5pbUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zdG9ybUFuaW1UaW1lciA9IDA7XG4gICAgdGhpcy5zdG9ybUFuaW1EdXJhdGlvbiA9IHJlcG9ydC5vdXRjb21lID09PSAnY2FsbScgPyAwLjU1IDogMS4zNTtcbiAgICB0aGlzLnN0b3JtQW5pbVN1cmdlTSA9IHJlcG9ydC5lZmZlY3RpdmVTdXJnZU07XG4gICAgdGhpcy5zdG9ybUFuaW1CbG9ja2VkID0gcmVwb3J0LnNlYXdhbGxCbG9ja2VkO1xuICAgIHRoaXMuc3Rvcm1BbmltT3ZlcnRvcHBlZCA9IHJlcG9ydC5zZWF3YWxsT3ZlcnRvcHBlZDtcbiAgICB0aGlzLnN0b3JtQW5pbVRpZXIgPSByZXBvcnQub3V0Y29tZSA9PT0gJ2NhbG0nID8gJ25vbmUnIDogcmVwb3J0Lm91dGNvbWU7XG4gICAgdGhpcy5zdG9ybUNvbXBsZXRlQ2IgPSBvbkNvbXBsZXRlO1xuXG4gICAgdGhpcy5zeW5jRnJvbVN0YXRlKCk7XG5cbiAgICAvLyBGbG9hdGluZyBtYXAgZmVlZGJhY2sgZm9yIHN0b3JtIG91dGNvbWVcbiAgICBjb25zdCBjZW50ZXJTaG9yZSA9IHRoaXMudXZUb1dvcmxkKDAuNDksIDAuNDUpO1xuICAgIGlmIChyZXBvcnQub3V0Y29tZSA9PT0gJ2NhbG0nKSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRUZXh0KGNlbnRlclNob3JlLngsIGNlbnRlclNob3JlLnksIGBZRUFSICR7cmVwb3J0LnllYXJ9IFx1MDBCNyBDQUxNIFNFQVNgLCAnIzZmZDM4YScpO1xuICAgIH0gZWxzZSBpZiAocmVwb3J0LnNlYXdhbGxCbG9ja2VkKSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRUZXh0KGNlbnRlclNob3JlLngsIGNlbnRlclNob3JlLnksIGBTRUFXQUxMIEhFTEQhICgke3JlcG9ydC5lZmZlY3RpdmVTdXJnZU0udG9GaXhlZCgxKX1tKWAsICcjMzhjOWI4Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG1zZyA9IHJlcG9ydC5zZWF3YWxsT3ZlcnRvcHBlZFxuICAgICAgICA/IGBTRUFXQUxMIE9WRVJUT1BQRUQhIC0kJHtyZXBvcnQuc3Rvcm1QYXlvdXRNLnRvRml4ZWQoMil9TWBcbiAgICAgICAgOiBgJHtyZXBvcnQub3V0Y29tZS50b1VwcGVyQ2FzZSgpfSBTVVJHRSEgLSQke3JlcG9ydC5zdG9ybVBheW91dE0udG9GaXhlZCgyKX1NYDtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdFRleHQoY2VudGVyU2hvcmUueCwgY2VudGVyU2hvcmUueSwgbXNnLCAnI2ZmODU3YScpO1xuXG4gICAgICAvLyBQZXItem9uZSBkYW1hZ2UgY2FsbG91dHNcbiAgICAgIChbJ3Nob3JlJywgJ3RlcnJhY2UnLCAncmlkZ2UnXSBhcyBab25lSWRbXSkuZm9yRWFjaCgoemlkKSA9PiB7XG4gICAgICAgIGNvbnN0IGRtZyA9IHJlcG9ydC5kYW1hZ2VCeVpvbmVbemlkXTtcbiAgICAgICAgaWYgKGRtZyA+IDAuMDEpIHtcbiAgICAgICAgICBjb25zdCB1ID0gemlkID09PSAnc2hvcmUnID8gMC40NiA6IHppZCA9PT0gJ3RlcnJhY2UnID8gMC42MiA6IDAuODI7XG4gICAgICAgICAgY29uc3QgcCA9IHRoaXMudXZUb1dvcmxkKHUsIDAuNTUpO1xuICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdFRleHQocC54LCBwLnkgKyAxOCwgYC0kJHtkbWcudG9GaXhlZCgyKX1NYCwgJyNmZmQxNjYnKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0VGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOSwgMjIsIDMxLCAwLjg4KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDI0KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBsYmwsXG4gICAgICB5OiB5IC0gNDQsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxNTAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGJsLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcblxuICAgIGlmICh0aGlzLnN0b3JtQW5pbUFjdGl2ZSkge1xuICAgICAgdGhpcy5zdG9ybUFuaW1UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0b3JtQW5pbVRpbWVyID49IHRoaXMuc3Rvcm1BbmltRHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5zdG9ybUFuaW1BY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgY29uc3QgY2IgPSB0aGlzLnN0b3JtQ29tcGxldGVDYjtcbiAgICAgICAgdGhpcy5zdG9ybUNvbXBsZXRlQ2IgPSBudWxsO1xuICAgICAgICB0aGlzLnN5bmNGcm9tU3RhdGUoKTtcbiAgICAgICAgaWYgKGNiKSBjYigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZHJhd0FtYmllbnRXYXZlcygpO1xuICAgIHRoaXMuZHJhd1N1cmdlTGF5ZXIoKTtcblxuICAgIC8vIFB1bHNlIHJpc2sgcmluZ3NcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNi41KSAqIDAuMzU7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuYnVpbGRpbmdOb2Rlcykge1xuICAgICAgaWYgKG5vZGUucmlza1JpbmcudmlzaWJsZSkge1xuICAgICAgICBub2RlLnJpc2tSaW5nLnNldEFscGhhKHB1bHNlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBbWJpZW50V2F2ZXMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLndhdmVHZngpIHJldHVybjtcbiAgICB0aGlzLndhdmVHZnguY2xlYXIoKTtcbiAgICBjb25zdCBzbHIgPSB0aGlzLnNpbSA/IHRoaXMuc2ltLmdldFNuYXBzaG90KCkuc2VhTGV2ZWxSaXNlTSA6IDA7XG5cbiAgICBmb3IgKGxldCB3ID0gMDsgdyA8IDM7IHcrKykge1xuICAgICAgY29uc3QgcGhhc2UgPSAoKHRoaXMuYW5pbVRpbWUgKiAwLjIyICsgdyAqIDAuMzMpICUgMSk7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGguc2luKHBoYXNlICogTWF0aC5QSSkgKiAwLjMyO1xuICAgICAgY29uc3Qgb2Zmc2V0VSA9IC0wLjE0ICsgcGhhc2UgKiAwLjE0ICsgc2xyICogMC4wMTU7XG4gICAgICB0aGlzLndhdmVHZngubGluZVN0eWxlKDIsIDB4ZDhmNWZmLCBhbHBoYSk7XG4gICAgICB0aGlzLndhdmVHZnguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAxODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHYgPSBpIC8gMTg7XG4gICAgICAgIGNvbnN0IGJhc2VVID0gdGhpcy5zYW1wbGVDdXJ2ZVUoU0hPUkVMSU5FX1UsIHYpICsgb2Zmc2V0VSArIE1hdGguc2luKHYgKiAxNCArIHRoaXMuYW5pbVRpbWUgKiAyICsgdykgKiAwLjAwNTtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMudXZUb1dvcmxkKGJhc2VVLCB2KTtcbiAgICAgICAgaWYgKGkgPT09IDApIHRoaXMud2F2ZUdmeC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgICBlbHNlIHRoaXMud2F2ZUdmeC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgdGhpcy53YXZlR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdXJnZUxheWVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdXJnZUdmeCB8fCAhdGhpcy5zaW0pIHJldHVybjtcbiAgICB0aGlzLnN1cmdlR2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0uZ2V0U25hcHNob3QoKTtcbiAgICBsZXQgc3VyZ2VNID0gMDtcbiAgICBsZXQgYmxvY2tlZCA9IGZhbHNlO1xuICAgIGxldCBvdmVydG9wcGVkID0gZmFsc2U7XG4gICAgbGV0IHN3ZWVwUHJvZ3Jlc3MgPSAxO1xuICAgIGxldCB0aW50ID0gMHgyZWE4ZTY7XG4gICAgbGV0IGZpbGxBbHBoYSA9IDAuMzg7XG5cbiAgICBpZiAodGhpcy5zdG9ybUFuaW1BY3RpdmUgJiYgdGhpcy5zdG9ybUFuaW1UaWVyICE9PSAnbm9uZScpIHtcbiAgICAgIHN1cmdlTSA9IHRoaXMuc3Rvcm1BbmltU3VyZ2VNO1xuICAgICAgYmxvY2tlZCA9IHRoaXMuc3Rvcm1BbmltQmxvY2tlZDtcbiAgICAgIG92ZXJ0b3BwZWQgPSB0aGlzLnN0b3JtQW5pbU92ZXJ0b3BwZWQ7XG4gICAgICAvLyBTd2VlcCBpbmxhbmQgdGhlbiByZWNlZGUgc21vb3RobHlcbiAgICAgIGNvbnN0IG5vcm0gPSB0aGlzLnN0b3JtQW5pbVRpbWVyIC8gdGhpcy5zdG9ybUFuaW1EdXJhdGlvbjtcbiAgICAgIHN3ZWVwUHJvZ3Jlc3MgPSBub3JtIDwgMC41NSA/IFBoYXNlci5NYXRoLkVhc2luZy5DdWJpYy5PdXQobm9ybSAvIDAuNTUpIDogMSAtIFBoYXNlci5NYXRoLkVhc2luZy5TaW5lLkluKChub3JtIC0gMC41NSkgLyAwLjQ1KTtcbiAgICAgIHRpbnQgPSB0aGlzLnN0b3JtQW5pbVRpZXIgPT09ICcxMDB5cicgPyAweGU4NWE1MCA6IHRoaXMuc3Rvcm1BbmltVGllciA9PT0gJzUweXInID8gMHhmMGE2M2EgOiAweDJlYThlNjtcbiAgICAgIGZpbGxBbHBoYSA9IDAuNDg7XG4gICAgfSBlbHNlIGlmIChzbmFwLnByZXZpZXdTdXJnZSAhPT0gJ25vbmUnKSB7XG4gICAgICBjb25zdCBpbmZvID0gdGhpcy5zaW0uZ2V0RWZmZWN0aXZlU3VyZ2VNKHNuYXAucHJldmlld1N1cmdlKTtcbiAgICAgIHN1cmdlTSA9IGluZm8uZWZmZWN0aXZlU3VyZ2VNO1xuICAgICAgYmxvY2tlZCA9IGluZm8uc2Vhd2FsbEJsb2NrZWQ7XG4gICAgICBvdmVydG9wcGVkID0gaW5mby5zZWF3YWxsT3ZlcnRvcHBlZDtcbiAgICAgIHRpbnQgPSBzbmFwLnByZXZpZXdTdXJnZSA9PT0gJzEwMHlyJyA/IDB4ZTg1YTUwIDogc25hcC5wcmV2aWV3U3VyZ2UgPT09ICc1MHlyJyA/IDB4ZjBhNjNhIDogMHgyZWE4ZTY7XG4gICAgICBmaWxsQWxwaGEgPSAwLjM0O1xuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSBob3cgZmFyIGlubGFuZCB0aGUgc3VyZ2UgZnJvbnQgcmVhY2hlcyBpbiBub3JtYWxpemVkIG1hcCBVXG4gICAgY29uc3Qgc2FtcGxlcyA9IDI0O1xuICAgIGNvbnN0IGZyb250UG9pbnRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHYgPSBpIC8gc2FtcGxlcztcbiAgICAgIGNvbnN0IHNob3JlVSA9IHRoaXMuc2FtcGxlQ3VydmVVKFNIT1JFTElORV9VLCB2KTtcbiAgICAgIGNvbnN0IHUybSA9IHRoaXMuc2FtcGxlQ3VydmVVKENPTlRPVVJfMk1fVSwgdik7XG4gICAgICBjb25zdCB1NW0gPSB0aGlzLnNhbXBsZUN1cnZlVShDT05UT1VSXzVNX1UsIHYpO1xuXG4gICAgICBsZXQgdGFyZ2V0VSA9IHNob3JlVTtcbiAgICAgIGlmIChibG9ja2VkKSB7XG4gICAgICAgIC8vIFdhdGVyIHBpbGVzIHVwIHJpZ2h0IGFnYWluc3QgdGhlIHNlYXdhbGwhXG4gICAgICAgIHRhcmdldFUgPSBzaG9yZVUgKyAwLjAxNTtcbiAgICAgIH0gZWxzZSBpZiAoc3VyZ2VNIDw9IDIuMCkge1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgc3VyZ2VNIC8gMi4wKTtcbiAgICAgICAgdGFyZ2V0VSA9IHNob3JlVSArICh1Mm0gLSBzaG9yZVUpICogdDtcbiAgICAgIH0gZWxzZSBpZiAoc3VyZ2VNIDw9IDUuMCkge1xuICAgICAgICBjb25zdCB0ID0gKHN1cmdlTSAtIDIuMCkgLyAzLjA7XG4gICAgICAgIHRhcmdldFUgPSB1Mm0gKyAodTVtIC0gdTJtKSAqIHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgKHN1cmdlTSAtIDUuMCkgLyAyLjIpO1xuICAgICAgICB0YXJnZXRVID0gdTVtICsgKDAuOTQgLSB1NW0pICogdDtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgd2F2ZUppdHRlciA9IE1hdGguc2luKHYgKiAxNiArIHRoaXMuYW5pbVRpbWUgKiA0LjUpICogMC4wMDY7XG4gICAgICBjb25zdCBjdXJyZW50VSA9IHNob3JlVSAtIDAuMTIgKyAodGFyZ2V0VSAtIChzaG9yZVUgLSAwLjEyKSkgKiBzd2VlcFByb2dyZXNzICsgd2F2ZUppdHRlcjtcbiAgICAgIGZyb250UG9pbnRzLnB1c2godGhpcy51dlRvV29ybGQoY3VycmVudFUsIHYpKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b3BMZWZ0ID0gdGhpcy51dlRvV29ybGQoMCwgMCk7XG4gICAgY29uc3QgYm90TGVmdCA9IHRoaXMudXZUb1dvcmxkKDAsIDEpO1xuXG4gICAgdGhpcy5zdXJnZUdmeC5maWxsU3R5bGUodGludCwgZmlsbEFscGhhKTtcbiAgICB0aGlzLnN1cmdlR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuc3VyZ2VHZngubW92ZVRvKHRvcExlZnQueCwgdG9wTGVmdC55KTtcbiAgICBmcm9udFBvaW50cy5mb3JFYWNoKChwKSA9PiB0aGlzLnN1cmdlR2Z4LmxpbmVUbyhwLngsIHAueSkpO1xuICAgIHRoaXMuc3VyZ2VHZngubGluZVRvKGJvdExlZnQueCwgYm90TGVmdC55KTtcbiAgICB0aGlzLnN1cmdlR2Z4LmNsb3NlUGF0aCgpO1xuICAgIHRoaXMuc3VyZ2VHZnguZmlsbFBhdGgoKTtcblxuICAgIC8vIEZvYW1pbmcgd2F2ZSBjcmVzdCBhbG9uZyB0aGUgaW5sYW5kIHN1cmdlIGZyb250XG4gICAgdGhpcy5zdXJnZUdmeC5saW5lU3R5bGUoMywgb3ZlcnRvcHBlZCA/IDB4ZmZkMWM5IDogMHhlMGY4ZmYsIDAuOSk7XG4gICAgdGhpcy5zdXJnZUdmeC5iZWdpblBhdGgoKTtcbiAgICBmcm9udFBvaW50cy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGlmIChpZHggPT09IDApIHRoaXMuc3VyZ2VHZngubW92ZVRvKHAueCwgcC55KTtcbiAgICAgIGVsc2UgdGhpcy5zdXJnZUdmeC5saW5lVG8ocC54LCBwLnkpO1xuICAgIH0pO1xuICAgIHRoaXMuc3VyZ2VHZnguc3Ryb2tlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IEFjdHVhcmlhbFNpbXVsYXRpb24sIFNUT1JNX1NQRUNTIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4vc2Z4JztcbmltcG9ydCB7IFByZW1pdW1Qb2xpY3ksIFN1cmdlVGllciwgWWVhclJlcG9ydCwgWm9uZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uICQoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBzaW06IEFjdHVhcmlhbFNpbXVsYXRpb247XG4gIHByaXZhdGUgYnVzOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6ICdsZWRnZXInIHwgJ2ludmVzdCcgPSAnbGVkZ2VyJztcbiAgcHJpdmF0ZSBkcmF3ZXJPcGVuID0gdHJ1ZTtcblxuICBjb25zdHJ1Y3RvcihzaW06IEFjdHVhcmlhbFNpbXVsYXRpb24sIGJ1czogRXZlbnRFbWl0dGVyLCBhdWRpbzogQXVkaW9Db250cm9sbGVyKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5idXMgPSBidXM7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gVGl0bGUgc2NyZWVuIENUQVxuICAgICQoJ2J0bi1zdGFydC1nYW1lJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5idXMuZW1pdCgnZ2FtZTpzdGFydCcpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGJhciBhY3Rpb25zXG4gICAgJCgnYnRuLWhlbHAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAkKCdoZWxwLW1vZGFsJykuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAkKCdidG4tY2xvc2UtaGVscCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICQoJ2hlbHAtbW9kYWwnKS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgICQoJ2J0bi1tdXRlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgJCgnYnRuLW11dGUnKS50ZXh0Q29udGVudCA9IG11dGVkID8gJ0F1ZGlvOiBPRkYnIDogJ0F1ZGlvOiBPTic7XG4gICAgfSk7XG5cbiAgICAkKCdidG4tZHJhd2VyLXRvZ2dsZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZHJhd2VyT3BlbiA9ICF0aGlzLmRyYXdlck9wZW47XG4gICAgICAkKCdhY3R1YXJpYWwtcGFuZWwnKS5jbGFzc0xpc3QudG9nZ2xlKCdjb2xsYXBzZWQnLCAhdGhpcy5kcmF3ZXJPcGVuKTtcbiAgICB9KTtcblxuICAgIC8vIFBhbmVsIFRhYnNcbiAgICAkKCd0YWItbGVkZ2VyJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN3aXRjaFRhYignbGVkZ2VyJykpO1xuICAgICQoJ3RhYi1pbnZlc3QnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3dpdGNoVGFiKCdpbnZlc3QnKSk7XG5cbiAgICAvLyBFbGV2YXRpb24gbGVnZW5kIHpvbmUgY2hpcHNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmxlZ2VuZC1pdGVtJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCB6aWQgPSBlbC5kYXRhc2V0LnpvbmUgYXMgWm9uZUlkO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCd6b25lOnNlbGVjdCcsIHppZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFN1cmdlIHByZXZpZXcgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc3VyZ2UtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHRpZXIgPSBidG4uZGF0YXNldC5zdXJnZSBhcyBTdXJnZVRpZXI7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVRvZ2dsZSh0aWVyICE9PSAnbm9uZScpO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzdXJnZTpwcmV2aWV3JywgdGllcik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFByZW1pdW0gcG9saWN5IGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnBvbGljeS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgcG9saWN5ID0gYnRuLmRhdGFzZXQucG9saWN5IGFzIFByZW1pdW1Qb2xpY3k7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3BvbGljeTpjaGFuZ2UnLCBwb2xpY3kpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNpbGllbmNlIGludmVzdG1lbnRzXG4gICAgJCgnYnRuLWVsZXYtc2hvcmUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlVXBncmFkZSgnZWxldicsICdzaG9yZScpKTtcbiAgICAkKCdidG4tZWxldi10ZXJyYWNlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVVwZ3JhZGUoJ2VsZXYnLCAndGVycmFjZScpKTtcbiAgICAkKCdidG4tZWxldi1yaWRnZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVVcGdyYWRlKCdlbGV2JywgJ3JpZGdlJykpO1xuICAgICQoJ2J0bi1idWlsZC13ZXRsYW5kcycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVVcGdyYWRlKCd3ZXRsYW5kcycpKTtcbiAgICAkKCdidG4tYnVpbGQtc2Vhd2FsbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVVcGdyYWRlKCdzZWF3YWxsJykpO1xuXG4gICAgLy8gU2ltdWxhdGUgWWVhciBidXR0b25cbiAgICAkKCdidG4tc2ltdWxhdGUteWVhcicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3llYXI6c2ltdWxhdGUnKTtcbiAgICB9KTtcblxuICAgIC8vIFJlc3RhcnQgYnV0dG9uXG4gICAgJCgnYnRuLXJlc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdnYW1lOnJlc3RhcnQnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3dpdGNoVGFiKHRhYjogJ2xlZGdlcicgfCAnaW52ZXN0Jyk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSB0YWI7XG4gICAgJCgndGFiLWxlZGdlcicpLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRhYiA9PT0gJ2xlZGdlcicpO1xuICAgICQoJ3RhYi1pbnZlc3QnKS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdpbnZlc3QnKTtcbiAgICAkKCdwYW5lLWxlZGdlcicpLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHRhYiAhPT0gJ2xlZGdlcicpO1xuICAgICQoJ3BhbmUtaW52ZXN0JykuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGFiICE9PSAnaW52ZXN0Jyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVVwZ3JhZGUoa2luZDogJ2VsZXYnIHwgJ3dldGxhbmRzJyB8ICdzZWF3YWxsJywgem9uZT86IFpvbmVJZCk6IHZvaWQge1xuICAgIGxldCBvayA9IGZhbHNlO1xuICAgIGlmIChraW5kID09PSAnZWxldicgJiYgem9uZSkgb2sgPSB0aGlzLnNpbS51cGdyYWRlRWxldmF0aW9uKHpvbmUpO1xuICAgIGVsc2UgaWYgKGtpbmQgPT09ICd3ZXRsYW5kcycpIG9rID0gdGhpcy5zaW0udXBncmFkZVdldGxhbmRzKCk7XG4gICAgZWxzZSBpZiAoa2luZCA9PT0gJ3NlYXdhbGwnKSBvayA9IHRoaXMuc2ltLnVwZ3JhZGVTZWF3YWxsKCk7XG5cbiAgICBpZiAob2spIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJ1aWxkKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dZZWFyQmFubmVyKHJlcG9ydDogWWVhclJlcG9ydCk6IHZvaWQge1xuICAgIGNvbnN0IGJhbm5lciA9ICQoJ3N0b3JtLWJhbm5lcicpO1xuICAgIGJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnc3VyZ2UtaGlnaCcsICdzdXJnZS1tZWQnKTtcblxuICAgIGlmIChyZXBvcnQub3V0Y29tZSA9PT0gJzEwMHlyJykgYmFubmVyLmNsYXNzTGlzdC5hZGQoJ3N1cmdlLWhpZ2gnKTtcbiAgICBlbHNlIGlmIChyZXBvcnQub3V0Y29tZSA9PT0gJzUweXInKSBiYW5uZXIuY2xhc3NMaXN0LmFkZCgnc3VyZ2UtbWVkJyk7XG5cbiAgICBjb25zdCB0aXRsZSA9ICQoJ2Jhbm5lci10aXRsZScpO1xuICAgIGNvbnN0IGJvZHkgPSAkKCdiYW5uZXItYm9keScpO1xuXG4gICAgaWYgKHJlcG9ydC5vdXRjb21lID09PSAnY2FsbScpIHtcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gYFllYXIgJHtyZXBvcnQueWVhcn0gU2V0dGxlZCBcdTAwQjcgQ2FsbSBTZWFzYDtcbiAgICAgIGJvZHkudGV4dENvbnRlbnQgPSBgQ29sbGVjdGVkICQke3JlcG9ydC5wcmVtaXVtQ29sbGVjdGVkTS50b0ZpeGVkKDIpfU0gcHJlbWl1bXMgKCskJHtyZXBvcnQuaW50ZXJlc3RFYXJuZWRNLnRvRml4ZWQoMil9TSBpbnRlcmVzdCkuIE5ldDogKyQke3JlcG9ydC5uZXRDaGFuZ2VNLnRvRml4ZWQoMil9TS5gO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBsYWJlbCA9IFNUT1JNX1NQRUNTW3JlcG9ydC5vdXRjb21lXS5sYWJlbDtcbiAgICAgIGNvbnN0IHdhbGxOb3RlID0gcmVwb3J0LnNlYXdhbGxCbG9ja2VkXG4gICAgICAgID8gJ1NlYXdhbGwgaGVsZCEnXG4gICAgICAgIDogcmVwb3J0LnNlYXdhbGxPdmVydG9wcGVkXG4gICAgICAgICAgPyAnU2Vhd2FsbCBPVkVSVE9QUEVEISdcbiAgICAgICAgICA6ICcnO1xuICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSBgWWVhciAke3JlcG9ydC55ZWFyfSBcdTAwQjcgJHtsYWJlbH0gKCR7cmVwb3J0LmVmZmVjdGl2ZVN1cmdlTS50b0ZpeGVkKDIpfW0pYDtcbiAgICAgIGNvbnN0IHNpZ24gPSByZXBvcnQubmV0Q2hhbmdlTSA+PSAwID8gJysnIDogJy0nO1xuICAgICAgYm9keS50ZXh0Q29udGVudCA9IGAke3dhbGxOb3RlfSBDbGFpbXM6ICQke3JlcG9ydC5zdG9ybVBheW91dE0udG9GaXhlZCgyKX1NIFx1MDBCNyBQcmVtaXVtczogJCR7cmVwb3J0LnByZW1pdW1Db2xsZWN0ZWRNLnRvRml4ZWQoMil9TSBcdTAwQjcgTmV0OiAke3NpZ259JCR7TWF0aC5hYnMocmVwb3J0Lm5ldENoYW5nZU0pLnRvRml4ZWQoMil9TS5gO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltLmdldFNuYXBzaG90KCk7XG5cbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgICQoJ3RpdGxlLW92ZXJsYXknKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgJCgnaHVkLXJvb3QnKS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgJCgnYnRuLW11dGUnKS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ0F1ZGlvOiBPRkYnIDogJ0F1ZGlvOiBPTic7XG5cbiAgICAvLyBUb3AgS1BJIHN0cmlwXG4gICAgJCgna3BpLXllYXInKS50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHNuYXAueWVhciwgc25hcC5tYXhZZWFycyl9IC8gJHtzbmFwLm1heFllYXJzfWA7XG4gICAgJCgna3BpLXNscicpLnRleHRDb250ZW50ID0gYCske3NuYXAuc2VhTGV2ZWxSaXNlTS50b0ZpeGVkKDIpfW1gO1xuXG4gICAgY29uc3QgcmVzRWwgPSAkKCdrcGktcmVzZXJ2ZXMnKTtcbiAgICByZXNFbC50ZXh0Q29udGVudCA9IGAke3NuYXAucmVzZXJ2ZXNNIDwgMCA/ICctJyA6ICcnfSQke01hdGguYWJzKHNuYXAucmVzZXJ2ZXNNKS50b0ZpeGVkKDIpfU1gO1xuICAgIHJlc0VsLmNsYXNzTmFtZSA9IGBrcGktdmFsICR7c25hcC5yZXNlcnZlc00gPj0gMyA/ICdnb29kJyA6IHNuYXAucmVzZXJ2ZXNNID49IDAuOCA/ICd3YXJuJyA6ICdkYW5nZXInfWA7XG5cbiAgICBjb25zdCBjcmVkRWwgPSAkKCdrcGktY3JlZGl0Jyk7XG4gICAgY3JlZEVsLnRleHRDb250ZW50ID0gc25hcC5jcmVkaXRSYXRpbmc7XG4gICAgY3JlZEVsLmNsYXNzTmFtZSA9IGBrcGktdmFsICR7c25hcC5jcmVkaXRJbmRleCA8PSAyID8gJ2dvb2QnIDogc25hcC5jcmVkaXRJbmRleCA9PT0gMyA/ICd3YXJuJyA6ICdkYW5nZXInfWA7XG5cbiAgICBjb25zdCBwcmVzRWwgPSAkKCdrcGktcHJlc3N1cmUnKTtcbiAgICBwcmVzRWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHNuYXAucHJlc3N1cmUpfSVgO1xuICAgIHByZXNFbC5jbGFzc05hbWUgPSBga3BpLXZhbCAke3NuYXAucHJlc3N1cmUgPj0gNzAgPyAnZGFuZ2VyJyA6IHNuYXAucHJlc3N1cmUgPj0gNDUgPyAnd2FybicgOiAnJ31gO1xuXG4gICAgLy8gTGVnZW5kIHNlbGVjdGlvblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcubGVnZW5kLWl0ZW0nKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBlbC5kYXRhc2V0LnpvbmUgPT09IHNuYXAuc2VsZWN0ZWRab25lKTtcbiAgICB9KTtcblxuICAgIC8vIFN1cmdlIHByZXZpZXcgYmFyXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zdXJnZS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5zdXJnZSA9PT0gc25hcC5wcmV2aWV3U3VyZ2UpO1xuICAgIH0pO1xuICAgIGNvbnN0IHJlYWRvdXQgPSAkKCdwcmV2aWV3LXJlYWRvdXQnKTtcbiAgICBpZiAoc25hcC5wcmV2aWV3U3VyZ2UgPT09ICdub25lJykge1xuICAgICAgcmVhZG91dC50ZXh0Q29udGVudCA9ICdTZWxlY3QgYSByZXR1cm4gcGVyaW9kIHRvIGluc3BlY3QgZmxvb2QgZGVwdGgnO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBpbmZvID0gdGhpcy5zaW0uZ2V0RWZmZWN0aXZlU3VyZ2VNKHNuYXAucHJldmlld1N1cmdlKTtcbiAgICAgIGNvbnN0IGRtZyA9XG4gICAgICAgIHNuYXAuem9uZXMuc2hvcmUuZGFtYWdlQnlUaWVyW3NuYXAucHJldmlld1N1cmdlXSArXG4gICAgICAgIHNuYXAuem9uZXMudGVycmFjZS5kYW1hZ2VCeVRpZXJbc25hcC5wcmV2aWV3U3VyZ2VdICtcbiAgICAgICAgc25hcC56b25lcy5yaWRnZS5kYW1hZ2VCeVRpZXJbc25hcC5wcmV2aWV3U3VyZ2VdO1xuICAgICAgY29uc3Qgc3RhdHVzID0gaW5mby5zZWF3YWxsQmxvY2tlZFxuICAgICAgICA/ICdTZWF3YWxsIEJsb2NrcydcbiAgICAgICAgOiBpbmZvLnNlYXdhbGxPdmVydG9wcGVkXG4gICAgICAgICAgPyAnT3ZlcnRvcHMgV2FsbCEnXG4gICAgICAgICAgOiAnVW53YWxsZWQnO1xuICAgICAgcmVhZG91dC50ZXh0Q29udGVudCA9IGBTdXJnZSAke2luZm8uZWZmZWN0aXZlU3VyZ2VNLnRvRml4ZWQoMil9bSBcdTAwQjcgRXN0LiBMb3NzICQke2RtZy50b0ZpeGVkKDIpfU0gKCR7c3RhdHVzfSlgO1xuICAgIH1cblxuICAgIC8vIEVBTCBUYWJsZVxuICAgIGNvbnN0IHRib2R5ID0gJCgnZWFsLXRib2R5Jyk7XG4gICAgdGJvZHkuaW5uZXJIVE1MID0gJyc7XG4gICAgKFsnc2hvcmUnLCAndGVycmFjZScsICdyaWRnZSddIGFzIFpvbmVJZFtdKS5mb3JFYWNoKCh6aWQpID0+IHtcbiAgICAgIGNvbnN0IHogPSBzbmFwLnpvbmVzW3ppZF07XG4gICAgICBjb25zdCB0ciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RyJyk7XG4gICAgICB0ci5jbGFzc05hbWUgPSBgem9uZS1yb3cke3NuYXAuc2VsZWN0ZWRab25lID09PSB6aWQgPyAnIHNlbGVjdGVkJyA6ICcnfWA7XG4gICAgICBjb25zdCBlZmZFbGV2ID0gei5iYXNlRWxldmF0aW9uTSArIHouZWxldmF0aW9uTGV2ZWwgKiAwLjg7XG4gICAgICB0ci5pbm5lckhUTUwgPSBgXG4gICAgICAgIDx0ZD4ke3oubmFtZX08L3RkPlxuICAgICAgICA8dGQgY2xhc3M9XCJudW1cIj4ke2VmZkVsZXYudG9GaXhlZCgxKX1tPC90ZD5cbiAgICAgICAgPHRkIGNsYXNzPVwibnVtXCI+JCR7ei5lYWxNLnRvRml4ZWQoMil9TTwvdGQ+XG4gICAgICAgIDx0ZCBjbGFzcz1cIm51bVwiPiQke3ouYW5udWFsUHJlbWl1bU0udG9GaXhlZCgyKX1NPC90ZD5cbiAgICAgIGA7XG4gICAgICB0ci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnem9uZTpzZWxlY3QnLCB6aWQpO1xuICAgICAgfSk7XG4gICAgICB0Ym9keS5hcHBlbmRDaGlsZCh0cik7XG4gICAgfSk7XG5cbiAgICBjb25zdCB0b3RhbFRyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndHInKTtcbiAgICB0b3RhbFRyLmNsYXNzTmFtZSA9ICd0b3RhbC1yb3cnO1xuICAgIHRvdGFsVHIuaW5uZXJIVE1MID0gYFxuICAgICAgPHRkPlRvdGFsIFBvb2w8L3RkPlxuICAgICAgPHRkIGNsYXNzPVwibnVtXCI+XHUyMDE0PC90ZD5cbiAgICAgIDx0ZCBjbGFzcz1cIm51bVwiPiQke3NuYXAudG90YWxFYWxNLnRvRml4ZWQoMil9TTwvdGQ+XG4gICAgICA8dGQgY2xhc3M9XCJudW1cIj4kJHtzbmFwLnRvdGFsUHJlbWl1bU0udG9GaXhlZCgyKX1NPC90ZD5cbiAgICBgO1xuICAgIHRib2R5LmFwcGVuZENoaWxkKHRvdGFsVHIpO1xuXG4gICAgLy8gUG9saWN5IGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnBvbGljeS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5wb2xpY3kgPT09IHNuYXAucG9saWN5KTtcbiAgICB9KTtcbiAgICBjb25zdCByYXRpb1BjdCA9IHNuYXAudG90YWxFYWxNID4gMC4wMSA/IE1hdGgucm91bmQoKHNuYXAudG90YWxQcmVtaXVtTSAvIHNuYXAudG90YWxFYWxNKSAqIDEwMCkgOiAxMDA7XG4gICAgJCgncG9saWN5LW1hcmdpbi1sYWJlbCcpLnRleHRDb250ZW50ID0gYCR7cmF0aW9QY3R9JSBvZiBFQUxgO1xuXG4gICAgY29uc3QgbmV0RXhwZWN0ZWQgPSBzbmFwLnRvdGFsUHJlbWl1bU0gLSBzbmFwLnRvdGFsRWFsTSAtIHNuYXAuYW5udWFsRGVidFNlcnZpY2VNO1xuICAgIGNvbnN0IG5ldEVsID0gJCgnc3RhdC1uZXQtZmxvdycpO1xuICAgIG5ldEVsLnRleHRDb250ZW50ID0gYCR7bmV0RXhwZWN0ZWQgPj0gMCA/ICcrJyA6ICctJ30kJHtNYXRoLmFicyhuZXRFeHBlY3RlZCkudG9GaXhlZCgyKX1NL3lyYDtcbiAgICBuZXRFbC5zdHlsZS5jb2xvciA9IG5ldEV4cGVjdGVkID49IDAgPyAndmFyKC0tYWNjZW50LXNhZ2UpJyA6ICd2YXIoLS1hY2NlbnQtY29yYWwpJztcbiAgICAkKCdzdGF0LWRlYnQnKS50ZXh0Q29udGVudCA9IGAkJHtzbmFwLmFubnVhbERlYnRTZXJ2aWNlTS50b0ZpeGVkKDIpfU0veXJgO1xuXG4gICAgLy8gU29sdmVuY3kgJiBQcmVzc3VyZSBtZXRlcnNcbiAgICBjb25zdCBjb3ZlcmFnZSA9IHNuYXAucmVzZXJ2ZXNNIC8gTWF0aC5tYXgoMC4yNSwgc25hcC50b3RhbEVhbE0pO1xuICAgICQoJ3NvbHZlbmN5LXJhdGlvLWxhYmVsJykudGV4dENvbnRlbnQgPSBgQ292ZXJhZ2U6ICR7Y292ZXJhZ2UudG9GaXhlZCgxKX1cdTAwRDdgO1xuICAgIGNvbnN0IHNvbHZQY3QgPSBNYXRoLm1heCg0LCBNYXRoLm1pbigxMDAsIChjb3ZlcmFnZSAvIDYuMCkgKiAxMDApKTtcbiAgICBjb25zdCBzb2x2QmFyID0gJCgnc29sdmVuY3ktYmFyJyk7XG4gICAgc29sdkJhci5zdHlsZS53aWR0aCA9IGAke3NvbHZQY3R9JWA7XG4gICAgY29uc3Qgc29sdkNvbG9yID0gY292ZXJhZ2UgPj0gMy4wID8gJ3ZhcigtLWFjY2VudC1zYWdlKScgOiBjb3ZlcmFnZSA+PSAxLjUgPyAndmFyKC0tYWNjZW50LWFtYmVyKScgOiAndmFyKC0tYWNjZW50LWNvcmFsKSc7XG4gICAgc29sdkJhci5zdHlsZS5iYWNrZ3JvdW5kID0gc29sdkNvbG9yO1xuICAgIGNvbnN0IHNvbHZUeHQgPSAkKCdzb2x2ZW5jeS1zdGF0dXMtdGV4dCcpO1xuICAgIHNvbHZUeHQudGV4dENvbnRlbnQgPSBjb3ZlcmFnZSA+PSAzLjAgPyAnU3Ryb25nJyA6IGNvdmVyYWdlID49IDEuNSA/ICdBZGVxdWF0ZScgOiAnRnJhZ2lsZSc7XG4gICAgc29sdlR4dC5zdHlsZS5jb2xvciA9IHNvbHZDb2xvcjtcblxuICAgIGNvbnN0IHByZXNCYXIgPSAkKCdwcmVzc3VyZS1iYXInKTtcbiAgICBwcmVzQmFyLnN0eWxlLndpZHRoID0gYCR7c25hcC5wcmVzc3VyZX0lYDtcbiAgICBwcmVzQmFyLnN0eWxlLmJhY2tncm91bmQgPSBzbmFwLnByZXNzdXJlID49IDcwID8gJ3ZhcigtLWFjY2VudC1jb3JhbCknIDogc25hcC5wcmVzc3VyZSA+PSA0NSA/ICd2YXIoLS1hY2NlbnQtYW1iZXIpJyA6ICd2YXIoLS1hY2NlbnQtc2t5KSc7XG4gICAgJCgncHJlc3N1cmUtc3RhdHVzLXRleHQnKS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC5wcmVzc3VyZSl9JWA7XG5cbiAgICBjb25zdCB0b3RhbEVsZXYgPSBzbmFwLnpvbmVzLnNob3JlLmVsZXZhdGlvbkxldmVsICsgc25hcC56b25lcy50ZXJyYWNlLmVsZXZhdGlvbkxldmVsICsgc25hcC56b25lcy5yaWRnZS5lbGV2YXRpb25MZXZlbDtcbiAgICAkKCdkZWZlbnNlLXN1bW1hcnknKS50ZXh0Q29udGVudCA9IGBXZXRsYW5kcyBMdiAke3NuYXAud2V0bGFuZExldmVsfSBcdTAwQjcgU2Vhd2FsbCBMdiAke3NuYXAuc2Vhd2FsbExldmVsfSAoJHtzbmFwLnNlYXdhbGxDcmVzdE0gPiAwID8gc25hcC5zZWF3YWxsQ3Jlc3RNLnRvRml4ZWQoMikgKyAnbScgOiAnTm9uZSd9KSBcdTAwQjcgU3RpbHRzOiAke3RvdGFsRWxldn0vOWA7XG5cbiAgICAvLyBSZXNpbGllbmNlIEludmVzdG1lbnQgYnV0dG9uc1xuICAgICQoJ2x2bC1lbGV2LXRvdGFsJykudGV4dENvbnRlbnQgPSBgJHt0b3RhbEVsZXZ9IC8gOWA7XG4gICAgKFsnc2hvcmUnLCAndGVycmFjZScsICdyaWRnZSddIGFzIFpvbmVJZFtdKS5mb3JFYWNoKCh6aWQpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9ICQoYGJ0bi1lbGV2LSR7emlkfWApIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgICAgY29uc3QgY29zdCA9IHRoaXMuc2ltLmdldEVsZXZhdGVDb3N0TSh6aWQpO1xuICAgICAgY29uc3QgbGFiZWwgPSB6aWQgPT09ICdzaG9yZScgPyAnU2hvcmUnIDogemlkID09PSAndGVycmFjZScgPyAnVGVycmFjZScgOiAnUmlkZ2UnO1xuICAgICAgaWYgKGNvc3QgPT09IG51bGwpIHtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGAke2xhYmVsfTxicj5NQVhgO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGAke2xhYmVsfSArMC44bTxicj4kJHtjb3N0LnRvRml4ZWQoMil9TWA7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IHNuYXAucmVzZXJ2ZXNNIDwgY29zdCB8fCBzbmFwLmlzU2ltdWxhdGluZ1N0b3JtO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgJCgnbHZsLXdldGxhbmRzJykudGV4dENvbnRlbnQgPSBgTHYgJHtzbmFwLndldGxhbmRMZXZlbH0gLyAzYDtcbiAgICBjb25zdCB3Q29zdCA9IHRoaXMuc2ltLmdldFdldGxhbmRDb3N0TSgpO1xuICAgIGNvbnN0IHdCdG4gPSAkKCdidG4tYnVpbGQtd2V0bGFuZHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBpZiAod0Nvc3QgPT09IG51bGwpIHtcbiAgICAgICQoJ2Nvc3Qtd2V0bGFuZHMnKS50ZXh0Q29udGVudCA9ICdNQVgnO1xuICAgICAgd0J0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgICQoJ2Nvc3Qtd2V0bGFuZHMnKS50ZXh0Q29udGVudCA9IGAkJHt3Q29zdC50b0ZpeGVkKDIpfU1gO1xuICAgICAgd0J0bi5kaXNhYmxlZCA9IHNuYXAucmVzZXJ2ZXNNIDwgd0Nvc3QgfHwgc25hcC5pc1NpbXVsYXRpbmdTdG9ybTtcbiAgICB9XG5cbiAgICAkKCdsdmwtc2Vhd2FsbCcpLnRleHRDb250ZW50ID0gYEx2ICR7c25hcC5zZWF3YWxsTGV2ZWx9IC8gM2A7XG4gICAgY29uc3Qgc0Nvc3QgPSB0aGlzLnNpbS5nZXRTZWF3YWxsQ29zdE0oKTtcbiAgICBjb25zdCBzQnRuID0gJCgnYnRuLWJ1aWxkLXNlYXdhbGwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBpZiAoc0Nvc3QgPT09IG51bGwpIHtcbiAgICAgICQoJ2Nvc3Qtc2Vhd2FsbCcpLnRleHRDb250ZW50ID0gJ01BWCc7XG4gICAgICBzQnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgJCgnY29zdC1zZWF3YWxsJykudGV4dENvbnRlbnQgPSBgJCR7c0Nvc3QudG9GaXhlZCgyKX1NYDtcbiAgICAgIHNCdG4uZGlzYWJsZWQgPSBzbmFwLnJlc2VydmVzTSA8IHNDb3N0IHx8IHNuYXAuaXNTaW11bGF0aW5nU3Rvcm07XG4gICAgfVxuXG4gICAgLy8gU2ltdWxhdGUgWWVhciBidXR0b25cbiAgICBjb25zdCBzaW1CdG4gPSAkKCdidG4tc2ltdWxhdGUteWVhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHNpbUJ0bi5kaXNhYmxlZCA9IHNuYXAuaXNTaW11bGF0aW5nU3Rvcm0gfHwgc25hcC5wZW5kaW5nRXZlbnQgIT09IG51bGwgfHwgc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJztcbiAgICBzaW1CdG4udGV4dENvbnRlbnQgPSBzbmFwLmlzU2ltdWxhdGluZ1N0b3JtXG4gICAgICA/ICdTaW11bGF0aW5nIFN0b3JtIFN1cmdlLi4uJ1xuICAgICAgOiBgU2ltdWxhdGUgWWVhciAke01hdGgubWluKHNuYXAueWVhciwgc25hcC5tYXhZZWFycyl9IFx1MjE5MmA7XG5cbiAgICAvLyBQZW5kaW5nIEV2ZW50IE1vZGFsIChMb2JieWluZyAvIEJhaWxvdXQpIFx1MjAxNCB3YWl0IHVudGlsIHN0b3JtIHdhdmUgYW5pbWF0aW9uIGNvbXBsZXRlc1xuICAgIGNvbnN0IGV2ZW50TW9kYWwgPSAkKCdldmVudC1tb2RhbCcpO1xuICAgIGlmIChzbmFwLnBlbmRpbmdFdmVudCAmJiBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzbmFwLmlzU2ltdWxhdGluZ1N0b3JtKSB7XG4gICAgICBldmVudE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgJCgnZXZlbnQtdGFnJykudGV4dENvbnRlbnQgPSBzbmFwLnBlbmRpbmdFdmVudC50YWc7XG4gICAgICAkKCdldmVudC10aXRsZScpLnRleHRDb250ZW50ID0gc25hcC5wZW5kaW5nRXZlbnQudGl0bGU7XG4gICAgICAkKCdldmVudC1ib2R5JykudGV4dENvbnRlbnQgPSBzbmFwLnBlbmRpbmdFdmVudC5ib2R5O1xuICAgICAgY29uc3QgY2hvaWNlc0VsID0gJCgnZXZlbnQtY2hvaWNlcycpO1xuICAgICAgY2hvaWNlc0VsLmlubmVySFRNTCA9ICcnO1xuICAgICAgc25hcC5wZW5kaW5nRXZlbnQuY2hvaWNlcy5mb3JFYWNoKChjaG9pY2UpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj4ke2Nob2ljZS50aXRsZX08L3NwYW4+PHNwYW4gY2xhc3M9XCJjaG9pY2UtZWZmZWN0XCI+JHtjaG9pY2UuZWZmZWN0VGV4dH08L3NwYW4+YDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgICAgY2hvaWNlLmFwcGx5KCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICAgICAgICB9KTtcbiAgICAgICAgY2hvaWNlc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZXZlbnRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBWaWN0b3J5IC8gRGVmYXVsdCBFbmQgTW9kYWwgXHUyMDE0IHdhaXQgdW50aWwgc3Rvcm0gd2F2ZSBhbmltYXRpb24gY29tcGxldGVzXG4gICAgY29uc3QgZW5kTW9kYWwgPSAkKCdlbmQtbW9kYWwnKTtcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgIXNuYXAuaXNTaW11bGF0aW5nU3Rvcm0pIHtcbiAgICAgIGVuZE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgY29uc3Qgd29uID0gc25hcC52aWN0b3J5ID09PSB0cnVlO1xuICAgICAgY29uc3QgZm10UmVzID0gYCR7c25hcC5yZXNlcnZlc00gPCAwID8gJy0nIDogJyd9JCR7TWF0aC5hYnMoc25hcC5yZXNlcnZlc00pLnRvRml4ZWQoMil9TWA7XG4gICAgICAkKCdlbmQtdGFnJykudGV4dENvbnRlbnQgPSB3b24gPyAnMjAtWWVhciBBY3R1YXJpYWwgQ2VydGlmaWNhdGlvbicgOiAnTXVuaWNpcGFsIFBvb2wgRGVmYXVsdCc7XG4gICAgICAkKCdlbmQtdGl0bGUnKS50ZXh0Q29udGVudCA9IHdvbiA/ICdDb2FzdGFsIFRvd24gU29sdmVudCEnIDogJ0luc3VyYW5jZSBGdW5kIEluc29sdmVudCc7XG4gICAgICAkKCdlbmQtYm9keScpLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gYFlvdSBndWlkZWQgdGhlIHRvd24gc2FmZWx5IHRvIFllYXIgMjAgd2l0aCAke2ZtdFJlc30gaW4gcmVzZXJ2ZXMgYW5kIGEgJHtzbmFwLmNyZWRpdFJhdGluZ30gbXVuaWNpcGFsIGNyZWRpdCByYXRpbmcgZGVzcGl0ZSArJHtzbmFwLnNlYUxldmVsUmlzZU0udG9GaXhlZCgyKX1tIG9mIHNlYS1sZXZlbCByaXNlLmBcbiAgICAgICAgOiBgUmlzaW5nIHN1cmdlcyBhbmQgdW5kZXJwcmljZWQgcmlzayBleGhhdXN0ZWQgdGhlIHRvd24ncyByZXNlcnZlcyAoJHtmbXRSZXN9LCBDcmVkaXQ6ICR7c25hcC5jcmVkaXRSYXRpbmd9KS4gQWRqdXN0IHJpc2stcmVmbGVjdGl2ZSBwcmljaW5nIGFuZCBpbnZlc3QgZWFybGllciBpbiBmb3VuZGF0aW9ucyBhbmQgd2V0bGFuZHMuYDtcbiAgICAgICQoJ2VuZC1zdGF0cycpLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxkaXYgY2xhc3M9XCJtaW5pLXN0YXQtbGFiZWxcIj5GaW5hbCBSZXNlcnZlczwvZGl2PjxkaXYgY2xhc3M9XCJtaW5pLXN0YXQtdmFsXCI+JHtmbXRSZXN9PC9kaXY+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXN0YXRcIj48ZGl2IGNsYXNzPVwibWluaS1zdGF0LWxhYmVsXCI+Q3JlZGl0IFJhdGluZzwvZGl2PjxkaXYgY2xhc3M9XCJtaW5pLXN0YXQtdmFsXCI+JHtzbmFwLmNyZWRpdFJhdGluZ308L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxkaXYgY2xhc3M9XCJtaW5pLXN0YXQtbGFiZWxcIj5EYW1hZ2UgUHJldmVudGVkPC9kaXY+PGRpdiBjbGFzcz1cIm1pbmktc3RhdC12YWxcIj4kJHtzbmFwLnRvdGFsQXZvaWRlZERhbWFnZU0udG9GaXhlZCgyKX1NPC9kaXY+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXN0YXRcIj48ZGl2IGNsYXNzPVwibWluaS1zdGF0LWxhYmVsXCI+QWN0dWFyaWFsIFNjb3JlPC9kaXY+PGRpdiBjbGFzcz1cIm1pbmktc3RhdC12YWxcIj4ke3NuYXAuc2NvcmV9PC9kaXY+PC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSB7XG4gICAgICBlbmRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxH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QUFTLFNBQVMsRUFBRTtBQUNwQixlQUFTLFFBQVEsRUFBRTtBQUNuQixlQUFTLFFBQVEsS0FBSyxJQUFJLEdBQUcsSUFBSSxFQUFFLFlBQVk7QUFDL0MsZUFBUyxPQUFPLEVBQUU7QUFDbEIsZUFBUyxZQUFZLEVBQUU7QUFDdkIsZUFBUyxlQUFlLEVBQUU7QUFDMUIsZUFBUyxZQUFZLEVBQUU7QUFBQSxJQUN6QjtBQUVBLFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLE1BQ1AsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5Qix1QkFBYSxPQUFPLFlBQVksSUFBSSxHQUFHLE1BQU07QUFBQSxRQUMvQztBQUNBLHlCQUFpQjtBQUFBLE1BQ25CO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sY0FBYztBQUFBLE1BQ2pDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sY0FBYztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxlQUFlO0FBQ2IsWUFBSSxNQUFNLFNBQVM7QUFDbkIsZ0JBQVE7QUFBQSxNQUNWO0FBQUEsTUFDQSxnQkFBZ0IsTUFBaUI7QUFDL0IsWUFBSSxnQkFBZ0IsSUFBSTtBQUN4QixnQkFBUTtBQUFBLE1BQ1Y7QUFBQSxNQUNBLFVBQVUsUUFBdUI7QUFDL0IsWUFBSSxVQUFVLE1BQU07QUFDcEIsZ0JBQVE7QUFBQSxNQUNWO0FBQUEsTUFDQSxhQUFhLGVBQThCO0FBQ3pDLGVBQU8sZ0JBQWdCLGFBQWE7QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFFQSxxQkFBaUI7QUFBQSxFQUNuQjtBQUVBLE9BQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=

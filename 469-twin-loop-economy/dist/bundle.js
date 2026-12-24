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

  // ../tmp/pf-build-phaser-shim-L0MeLA/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-L0MeLA/phaser-global-shim.cjs"(exports, module) {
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

  // src/sim/economy.ts
  var LINK_DEFS = [
    {
      id: "households-businesses",
      from: "households",
      to: "businesses",
      label: "Core Twin Loop",
      moneyLabel: "Wages & Spending",
      resourceLabel: "Labor & Goods"
    },
    {
      id: "households-government",
      from: "households",
      to: "government",
      label: "Taxes & Transfers",
      moneyLabel: "Taxes / Transfers"
    },
    {
      id: "businesses-government",
      from: "businesses",
      to: "government",
      label: "Civic Contracts",
      moneyLabel: "Corp Tax / Gov Spend"
    },
    {
      id: "households-banks",
      from: "households",
      to: "banks",
      label: "Household Savings",
      moneyLabel: "Savings Deposits"
    },
    {
      id: "banks-businesses",
      from: "banks",
      to: "businesses",
      label: "Investment Loans",
      moneyLabel: "Capital Investment"
    }
  ];
  function findLinkId(a, b) {
    if (a === b) return null;
    for (const def of LINK_DEFS) {
      if (def.from === a && def.to === b || def.from === b && def.to === a) {
        return def.id;
      }
    }
    return null;
  }
  var EconomySim = class extends eventemitter3_default {
    links = {
      "households-businesses": true,
      "households-government": true,
      "businesses-government": true,
      "households-banks": true,
      "banks-businesses": false
      // Unwired at start to invite immediate click-and-drag wiring!
    };
    shocks = {
      taxCut: false,
      highSavings: false,
      investment: false,
      govSpending: false
    };
    gdp = 902;
    targetGdp = 902;
    gdpTrend = "steady";
    gdpHistory = [];
    historyTimer = 0;
    householdIncome = 795;
    businessRevenue = 745;
    bankReserves = 260;
    govBudget = 14;
    moneyVelocity = 0.96;
    callout = "Drag from Banks to Businesses to wire Investment Loans into the circular flow!";
    calloutTone = "steady";
    constructor() {
      super();
      this.resetHistory(902);
    }
    resetHistory(val) {
      this.gdpHistory = [];
      for (let i = 0; i < 42; i++) {
        this.gdpHistory.push(val);
      }
    }
    getSnapshot() {
      const wiredCount = Object.values(this.links).filter(Boolean).length;
      return {
        gdp: Math.round(this.gdp),
        targetGdp: Math.round(this.targetGdp),
        gdpTrend: this.gdpTrend,
        gdpHistory: this.gdpHistory.slice(),
        householdIncome: Math.round(this.householdIncome),
        businessRevenue: Math.round(this.businessRevenue),
        bankReserves: Math.round(this.bankReserves),
        govBudget: Math.round(this.govBudget),
        moneyVelocity: this.moneyVelocity,
        taxRate: this.shocks.taxCut ? 0.08 : 0.2,
        savingsRate: this.shocks.highSavings ? 0.38 : 0.15,
        links: { ...this.links },
        shocks: { ...this.shocks },
        callout: this.callout,
        calloutTone: this.calloutTone,
        wiredCount,
        totalLinks: LINK_DEFS.length
      };
    }
    isLinked(id) {
      return this.links[id];
    }
    toggleLinkByNodes(a, b) {
      const linkId = findLinkId(a, b);
      if (!linkId) return { changed: false, linkId: null, connected: false };
      const next = !this.links[linkId];
      this.links[linkId] = next;
      const def = LINK_DEFS.find((d) => d.id === linkId);
      if (next) {
        if (linkId === "banks-businesses") {
          this.callout = "Investment Loans wired! Banks now channel savings into Businesses \u2014 Town Income expands!";
          this.calloutTone = "expanding";
        } else if (linkId === "households-businesses") {
          this.callout = "Core Twin Loop restored! Labor, goods, wages, and spending flow again.";
          this.calloutTone = "expanding";
        } else {
          this.callout = `${def.label} connected! ${def.moneyLabel} now active in the town loop.`;
          this.calloutTone = "expanding";
        }
      } else {
        if (linkId === "households-businesses") {
          this.callout = "Core Twin Loop severed! Reconnect Households and Businesses to revive town income.";
          this.calloutTone = "contracting";
        } else if (linkId === "banks-businesses") {
          this.callout = "Investment Loans disconnected! Savings pool in Banks without reaching Businesses.";
          this.calloutTone = "contracting";
        } else {
          this.callout = `${def.label} disconnected. Drag between the buildings to rewire it.`;
          this.calloutTone = "contracting";
        }
      }
      this.emit("linkChanged", { linkId, connected: next });
      this.emit("update", this.getSnapshot());
      return { changed: true, linkId, connected: next };
    }
    toggleShock(shock) {
      const next = !this.shocks[shock];
      this.shocks[shock] = next;
      if (next) {
        switch (shock) {
          case "taxCut":
            this.callout = "Tax Cut! Disposable income jumps \u2014 consumer spending spikes and pipelines glow bright green!";
            this.calloutTone = "expanding";
            break;
          case "highSavings":
            this.callout = "Higher Savings Rate! Cash pools in Bank Reserves while Business Revenue drops in stagnation.";
            this.calloutTone = "contracting";
            break;
          case "investment":
            if (!this.links["banks-businesses"]) {
              this.links["banks-businesses"] = true;
              this.emit("linkChanged", { linkId: "banks-businesses", connected: true });
              this.callout = "New Business Investment! Banks wired capital directly into Firms \u2014 Town Income surges!";
            } else {
              this.callout = "New Business Investment! Banks inject capital loans into Firms \u2014 production & GDP expand!";
            }
            this.calloutTone = "expanding";
            break;
          case "govSpending":
            if (!this.links["households-government"]) {
              this.links["households-government"] = true;
              this.emit("linkChanged", { linkId: "households-government", connected: true });
            }
            if (!this.links["businesses-government"]) {
              this.links["businesses-government"] = true;
              this.emit("linkChanged", { linkId: "businesses-government", connected: true });
            }
            this.callout = "Public Transfers & Civic Spending! Government injects demand into Households & Businesses.";
            this.calloutTone = "expanding";
            break;
        }
      } else {
        this.callout = "Economic shock eased \u2014 circular flow adjusting toward equilibrium.";
        this.calloutTone = "steady";
      }
      this.emit("shockChanged", { shock, active: next });
      this.emit("update", this.getSnapshot());
      return next;
    }
    resetShocks() {
      this.shocks = {
        taxCut: false,
        highSavings: false,
        investment: false,
        govSpending: false
      };
      this.callout = "Baseline Restored! Tax rate (20%) and savings rate (15%) returned to balanced equilibrium.";
      this.calloutTone = "steady";
      this.emit("reset");
      this.emit("update", this.getSnapshot());
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      const coreWired = this.links["households-businesses"];
      const hhGovWired = this.links["households-government"];
      const bizGovWired = this.links["businesses-government"];
      const hhBankWired = this.links["households-banks"];
      const bankBizWired = this.links["banks-businesses"];
      const taxRate = this.shocks.taxCut ? 0.08 : 0.2;
      const savingsRate = this.shocks.highSavings ? 0.38 : 0.15;
      const effectiveTaxLeak = (hhGovWired ? taxRate * 0.65 : 0) + (bizGovWired ? taxRate * 0.35 : 0);
      const effectiveSavingsLeak = hhBankWired ? savingsRate : 0.04;
      const baseConsumptionDemand = coreWired ? 560 : 120;
      const baseInvestment = bankBizWired ? 155 : 0;
      const shockInvestment = bankBizWired && this.shocks.investment ? 130 : 0;
      const baseGovTransfers = hhGovWired ? 95 : 0;
      const baseGovPurchases = bizGovWired ? 105 : 0;
      const shockGov = (hhGovWired ? 65 : 0) + (bizGovWired ? 85 : 0);
      const govInjection = baseGovTransfers + baseGovPurchases + (this.shocks.govSpending ? shockGov : 0);
      const leakageDenom = Math.max(0.32, effectiveTaxLeak + effectiveSavingsLeak + 0.26);
      const multiplier = Math.min(2.45, 0.72 / leakageDenom);
      const autonomousDemand = baseConsumptionDemand + baseInvestment + shockInvestment + govInjection;
      let rawTargetGdp = autonomousDemand * multiplier;
      if (!coreWired) {
        rawTargetGdp *= 0.35;
      }
      this.targetGdp = Math.max(180, Math.min(1950, rawTargetGdp));
      const prevGdp = this.gdp;
      const rate = 2.4;
      this.gdp += (this.targetGdp - this.gdp) * (1 - Math.exp(-rate * clampedDt));
      const deltaPerSec = clampedDt > 1e-4 ? (this.gdp - prevGdp) / clampedDt : 0;
      if (deltaPerSec > 8 || this.gdp > 1160 && !this.shocks.highSavings) {
        this.gdpTrend = "expanding";
      } else if (deltaPerSec < -8 || this.gdp < 840 || this.shocks.highSavings) {
        this.gdpTrend = "contracting";
      } else {
        this.gdpTrend = "steady";
      }
      const disposableIncome = this.gdp * (1 - effectiveTaxLeak);
      const targetHouseholdIncome = disposableIncome + (hhGovWired ? this.shocks.govSpending ? 140 : 65 : 0);
      const consumerSpending = coreWired ? disposableIncome * (1 - effectiveSavingsLeak) : 80;
      const targetBusinessRevenue = consumerSpending + baseInvestment + shockInvestment + (bizGovWired ? baseGovPurchases + (this.shocks.govSpending ? 85 : 0) : 0);
      const savingsInflow = hhBankWired ? disposableIncome * savingsRate : 20;
      const loanOutflow = bankBizWired ? baseInvestment + shockInvestment : 0;
      const targetBankReserves = Math.max(
        40,
        Math.min(720, 120 + (savingsInflow - loanOutflow * 0.55) * 1.45)
      );
      const taxRevenue = this.gdp * effectiveTaxLeak;
      const targetGovBudget = taxRevenue - govInjection * 0.85;
      const smooth = 1 - Math.exp(-3 * clampedDt);
      this.householdIncome += (targetHouseholdIncome - this.householdIncome) * smooth;
      this.businessRevenue += (targetBusinessRevenue - this.businessRevenue) * smooth;
      this.bankReserves += (targetBankReserves - this.bankReserves) * smooth;
      this.govBudget += (targetGovBudget - this.govBudget) * smooth;
      const targetVelocity = coreWired ? Math.max(0.42, Math.min(2.15, this.gdp / 980 * (this.shocks.highSavings ? 0.72 : 1))) : 0.25;
      this.moneyVelocity += (targetVelocity - this.moneyVelocity) * smooth;
      this.historyTimer += clampedDt;
      if (this.historyTimer >= 0.35) {
        this.historyTimer -= 0.35;
        this.gdpHistory.push(Math.round(this.gdp));
        if (this.gdpHistory.length > 42) {
          this.gdpHistory.shift();
        }
        this.emit("update", this.getSnapshot());
      }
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

  // src/audio/sound.ts
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "twin-loop-economy-muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_town.mp3",
        wireStart: "assets/audio/sfx_wire_start.wav",
        wireConnect: "assets/audio/sfx_wire_connect.wav",
        wireDisconnect: "assets/audio/sfx_wire_disconnect.wav",
        coin: "assets/audio/sfx_coin.wav",
        van: "assets/audio/sfx_van.wav",
        shockBoost: "assets/audio/sfx_shock_boost.wav",
        shockLeak: "assets/audio/sfx_shock_leak.wav",
        reset: "assets/audio/sfx_reset.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/TownScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WORLD_W = 1280;
  var WORLD_H = 720;
  var NODE_CONFIGS = [
    {
      id: "households",
      label: "HOUSEHOLDS",
      texture: "node_households",
      x: 240,
      y: 365,
      scale: 0.43,
      accentColor: 14703175
    },
    {
      id: "businesses",
      label: "BUSINESSES",
      texture: "node_businesses",
      x: 1040,
      y: 365,
      scale: 0.43,
      accentColor: 959977
    },
    {
      id: "government",
      label: "LOCAL GOV",
      texture: "node_government",
      x: 525,
      y: 315,
      scale: 0.37,
      accentColor: 6514417
    },
    {
      id: "banks",
      label: "BANKS",
      texture: "node_banks",
      x: 755,
      y: 412,
      scale: 0.37,
      accentColor: 16096779
    }
  ];
  function evalQuad(p0, p1, p2, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
    };
  }
  function evalQuadTangent(p0, p1, p2, t) {
    const mt = 1 - t;
    return {
      x: 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
      y: 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y)
    };
  }
  var TownScene = class extends import_phaser.default.Scene {
    economy;
    soundMgr;
    bgImage;
    pipeGfx;
    fxGfx;
    dragGfx;
    nodeSprites = {};
    nodeBaseScales = {};
    nodeValueTexts = {};
    bankCoinStack = [];
    vans = [];
    mainCoins = [];
    branchCoins = [];
    wirePromptBadge;
    hoverTooltip;
    // Wiring interaction state
    dragSource = null;
    selectedNode = null;
    hoverNode = null;
    dragWorldPos = { x: 640, y: 360 };
    isDraggingWire = false;
    dragStartPos = { x: 0, y: 0 };
    simTime = 0;
    paused = false;
    playing = false;
    snapshot;
    // Curved path definitions for outer (physical) and inner (money) loops
    outerPath;
    innerPath;
    boundOnResize;
    boundOnEconUpdate;
    boundOnLinkChanged;
    boundOnShockChanged;
    constructor() {
      super({ key: "TownScene" });
    }
    bindSystems(economy, soundMgr) {
      this.economy = economy;
      this.soundMgr = soundMgr;
    }
    setPlaying(active) {
      this.playing = active;
    }
    setPaused(p) {
      this.paused = p;
    }
    preload() {
      this.load.image("town_meadow", "assets/backgrounds/town_meadow.png");
      this.load.image("node_households", "assets/sprites/node_households.png");
      this.load.image("node_businesses", "assets/sprites/node_businesses.png");
      this.load.image("node_banks", "assets/sprites/node_banks.png");
      this.load.image("node_government", "assets/sprites/node_government.png");
      this.load.image("market_product", "assets/sprites/market_product.png");
      this.load.image("market_factor", "assets/sprites/market_factor.png");
      this.load.image("van_delivery", "assets/sprites/van_delivery.png");
      this.load.image("coin_gold", "assets/sprites/coin_gold.png");
    }
    create() {
      this.simTime = 0;
      this.dragSource = null;
      this.selectedNode = null;
      this.hoverNode = null;
      this.isDraggingWire = false;
      this.bankCoinStack = [];
      this.vans = [];
      this.mainCoins = [];
      this.branchCoins = [];
      this.snapshot = this.economy.getSnapshot();
      this.bgImage = this.add.image(WORLD_W / 2, WORLD_H / 2, "town_meadow").setDepth(0);
      const bgScale = Math.max(WORLD_W * 1.45 / this.bgImage.width, WORLD_H * 1.45 / this.bgImage.height);
      this.bgImage.setScale(bgScale);
      this.buildLoopPaths();
      this.pipeGfx = this.add.graphics().setDepth(10);
      this.fxGfx = this.add.graphics().setDepth(14);
      this.dragGfx = this.add.graphics().setDepth(45);
      this.createMarketKiosk(640, 162, "market_factor", "FACTOR MARKET", "Labor \u21BB  \u2022  Wages \u21BA", 165063);
      this.createMarketKiosk(640, 566, "market_product", "PRODUCT MARKET", "Goods \u21BB  \u2022  Spending \u21BA", 14251782);
      for (const cfg of NODE_CONFIGS) {
        this.createTownNode(cfg);
      }
      this.createBankReserveVisual();
      const vanCount = 5;
      for (let i = 0; i < vanCount; i++) {
        const sprite = this.add.image(640, 360, "van_delivery").setScale(0.21).setDepth(24);
        this.vans.push({
          sprite,
          t: i / vanCount,
          baseScale: 0.21,
          phase: i * 1.3
        });
      }
      const coinCount = 8;
      for (let i = 0; i < coinCount; i++) {
        const sprite = this.add.image(640, 360, "coin_gold").setScale(0.115).setDepth(23);
        this.mainCoins.push({
          sprite,
          t: i / coinCount,
          baseScale: 0.115,
          phase: i * 0.9
        });
      }
      const branchIds = [
        "households-government",
        "businesses-government",
        "households-banks",
        "banks-businesses"
      ];
      for (const linkId of branchIds) {
        for (let k = 0; k < 2; k++) {
          const sprite = this.add.image(640, 360, "coin_gold").setScale(0.095).setDepth(22);
          this.branchCoins.push({
            sprite,
            linkId,
            t: k * 0.5,
            dir: k === 0 ? 1 : -1,
            baseScale: 0.095
          });
        }
      }
      this.createWirePromptBadge();
      this.hoverTooltip = this.add.text(640, 360, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "14px",
        color: "#fff9eb",
        backgroundColor: "rgba(59, 38, 24, 0.92)",
        padding: { x: 10, y: 5 }
      }).setOrigin(0.5, 1.3).setDepth(60).setVisible(false);
      this.input.on("pointermove", (pointer) => {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.dragWorldPos = { x: worldPt.x, y: worldPt.y };
        if (this.dragSource && !this.isDraggingWire) {
          const dist = import_phaser.default.Math.Distance.Between(
            this.dragStartPos.x,
            this.dragStartPos.y,
            worldPt.x,
            worldPt.y
          );
          if (dist > 14) {
            this.isDraggingWire = true;
          }
        }
        this.hoverNode = this.findNodeAt(worldPt.x, worldPt.y);
        this.updateHoverTooltip();
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.dragSource) return;
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const target = this.findNodeAt(worldPt.x, worldPt.y);
        if (this.isDraggingWire) {
          if (target && target !== this.dragSource) {
            this.completeWireAction(this.dragSource, target);
          }
          this.selectedNode = null;
        } else {
          if (this.selectedNode && target && target !== this.selectedNode) {
            this.completeWireAction(this.selectedNode, target);
            this.selectedNode = null;
          } else if (target) {
            this.selectedNode = this.selectedNode === target ? null : target;
            if (this.selectedNode) {
              this.soundMgr.playSfx("wireStart", { volume: 0.45 });
            }
          } else {
            this.selectedNode = null;
          }
        }
        this.dragSource = null;
        this.isDraggingWire = false;
        this.updateHoverTooltip();
      });
      this.boundOnEconUpdate = (snap) => {
        this.snapshot = snap;
        this.refreshNodeReadouts();
      };
      this.boundOnLinkChanged = ({ linkId, connected }) => {
        this.spawnLinkBurst(linkId, connected);
      };
      this.boundOnShockChanged = ({ shock, active }) => {
        this.spawnShockPulse(shock, active);
      };
      this.economy.on("update", this.boundOnEconUpdate);
      this.economy.on("linkChanged", this.boundOnLinkChanged);
      this.economy.on("shockChanged", this.boundOnShockChanged);
      this.boundOnResize = (gameSize) => {
        this.updateCameraLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundOnResize);
      this.updateCameraLayout(this.scale.width, this.scale.height);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        if (this.boundOnResize) this.scale.off("resize", this.boundOnResize);
        if (this.boundOnEconUpdate) this.economy.off("update", this.boundOnEconUpdate);
        if (this.boundOnLinkChanged) this.economy.off("linkChanged", this.boundOnLinkChanged);
        if (this.boundOnShockChanged) this.economy.off("shockChanged", this.boundOnShockChanged);
      });
      this.refreshNodeReadouts();
    }
    buildLoopPaths() {
      this.outerPath = new import_phaser.default.Curves.Path(215, 365);
      this.outerPath.cubicBezierTo(640, 142, 215, 190, 420, 142);
      this.outerPath.cubicBezierTo(1065, 365, 860, 142, 1065, 190);
      this.outerPath.cubicBezierTo(640, 588, 1065, 540, 860, 588);
      this.outerPath.cubicBezierTo(215, 365, 420, 588, 215, 540);
      this.innerPath = new import_phaser.default.Curves.Path(265, 365);
      this.innerPath.cubicBezierTo(640, 542, 265, 505, 445, 542);
      this.innerPath.cubicBezierTo(1015, 365, 835, 542, 1015, 505);
      this.innerPath.cubicBezierTo(640, 188, 1015, 225, 835, 188);
      this.innerPath.cubicBezierTo(265, 365, 445, 188, 265, 225);
    }
    createMarketKiosk(x, y, texture, title, subtitle, badgeColor) {
      const sprite = this.add.image(x, y, texture).setScale(0.37).setDepth(26);
      const shadow = this.add.ellipse(x, y + 36, 86, 30, 2890510, 0.22).setDepth(18);
      void shadow;
      void sprite;
      const pillY = y < 360 ? y - 46 : y + 48;
      const container = this.add.container(x, pillY).setDepth(32);
      const bg = this.add.graphics();
      bg.fillStyle(16775659, 0.94);
      bg.lineStyle(2.2, 3876376, 1);
      bg.fillRoundedRect(-96, -20, 192, 40, 11);
      bg.strokeRoundedRect(-96, -20, 192, 40, 11);
      bg.fillStyle(badgeColor, 1);
      bg.fillCircle(-82, -7, 4.5);
      const t1 = this.add.text(4, -8, title, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "13.5px",
        color: "#3b2618"
      }).setOrigin(0.5, 0.5);
      const t2 = this.add.text(0, 9, subtitle, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "11px",
        color: "#6e4e37"
      }).setOrigin(0.5, 0.5);
      container.add([bg, t1, t2]);
    }
    createTownNode(cfg) {
      this.add.ellipse(cfg.x, cfg.y + 46, 150, 56, 2759181, 0.22).setDepth(18);
      const sprite = this.add.image(cfg.x, cfg.y, cfg.texture).setScale(cfg.scale).setDepth(28).setInteractive({ useHandCursor: true });
      this.nodeSprites[cfg.id] = sprite;
      this.nodeBaseScales[cfg.id] = cfg.scale;
      sprite.on("pointerdown", (pointer) => {
        if (!this.playing) return;
        this.soundMgr.unlockAndStartBgm();
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.dragSource = cfg.id;
        this.dragStartPos = { x: worldPt.x, y: worldPt.y };
        this.dragWorldPos = { x: worldPt.x, y: worldPt.y };
        this.isDraggingWire = false;
        this.soundMgr.playSfx("wireStart", { volume: 0.45 });
        this.tweens.add({
          targets: sprite,
          scale: cfg.scale * 1.09,
          duration: 90,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      });
      const labelY = cfg.y + 74;
      const plate = this.add.container(cfg.x, labelY).setDepth(35);
      const bg = this.add.graphics();
      bg.fillStyle(16775659, 0.96);
      bg.lineStyle(2.4, 3876376, 1);
      bg.fillRoundedRect(-74, -20, 148, 40, 12);
      bg.strokeRoundedRect(-74, -20, 148, 40, 12);
      bg.fillStyle(cfg.accentColor, 1);
      bg.fillRoundedRect(-74, -20, 8, 40, { tl: 10, bl: 10, tr: 0, br: 0 });
      const nameTxt = this.add.text(4, -8, cfg.label, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "13.5px",
        color: "#3b2618"
      }).setOrigin(0.5, 0.5);
      const valTxt = this.add.text(4, 9, "$0", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "12.5px",
        color: "#5a3d27",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      this.nodeValueTexts[cfg.id] = valTxt;
      plate.add([bg, nameTxt, valTxt]);
    }
    createBankReserveVisual() {
      const bankCfg = this.getNodeConfig("banks");
      const offsets = [
        { x: 54, y: 24 },
        { x: 54, y: 14 },
        { x: 54, y: 4 },
        { x: 54, y: -6 },
        { x: 70, y: 28 },
        { x: 70, y: 18 },
        { x: 70, y: 8 },
        { x: 70, y: -2 },
        { x: 62, y: 34 },
        { x: 62, y: 24 }
      ];
      for (let i = 0; i < offsets.length; i++) {
        const coin = this.add.image(bankCfg.x + offsets[i].x, bankCfg.y + offsets[i].y, "coin_gold").setScale(0.085).setDepth(30 + i * 0.1).setVisible(false);
        this.bankCoinStack.push(coin);
      }
    }
    createWirePromptBadge() {
      const banks = this.getNodeConfig("banks");
      const biz = this.getNodeConfig("businesses");
      const mx = (banks.x + biz.x) * 0.5;
      const my = (banks.y + biz.y) * 0.5 + 34;
      const container = this.add.container(mx, my).setDepth(36);
      const bg = this.add.graphics();
      bg.fillStyle(3876376, 0.92);
      bg.lineStyle(2, 16498468, 1);
      bg.fillRoundedRect(-78, -15, 156, 30, 15);
      bg.strokeRoundedRect(-78, -15, 156, 30, 15);
      const txt = this.add.text(0, 0, "\u26A1 Drag to Wire Loans", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "12px",
        color: "#fef3c7"
      }).setOrigin(0.5, 0.5);
      container.add([bg, txt]);
      this.wirePromptBadge = container;
    }
    getNodeConfig(id) {
      return NODE_CONFIGS.find((c) => c.id === id);
    }
    findNodeAt(x, y) {
      for (const cfg of NODE_CONFIGS) {
        const dist = import_phaser.default.Math.Distance.Between(x, y, cfg.x, cfg.y);
        if (dist <= 92) return cfg.id;
      }
      return null;
    }
    completeWireAction(from, to) {
      const res = this.economy.toggleLinkByNodes(from, to);
      if (!res.changed) return;
      if (res.connected) {
        this.soundMgr.playSfx("wireConnect", { volume: 0.72 });
      } else {
        this.soundMgr.playSfx("wireDisconnect", { volume: 0.6 });
      }
      for (const id of [from, to]) {
        const sp = this.nodeSprites[id];
        const base = this.nodeBaseScales[id];
        this.tweens.add({
          targets: sp,
          scale: base * 1.12,
          duration: 130,
          yoyo: true,
          ease: "Back.easeOut"
        });
      }
    }
    spawnLinkBurst(linkId, connected) {
      const pts = this.getBranchControlPoints(linkId);
      const mid = pts ? evalQuad(pts.p0, pts.cp, pts.p2, 0.5) : { x: 640, y: 360 };
      const color = connected ? "#34d399" : "#f59e0b";
      const label = connected ? "\u26A1 WIRED!" : "\u2716 UNWIRED";
      const txt = this.add.text(mid.x, mid.y - 10, label, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "18px",
        color,
        stroke: "#3b2618",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(55);
      this.tweens.add({
        targets: txt,
        y: mid.y - 54,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    spawnShockPulse(shock, active) {
      if (!active) return;
      let targetNode = "households";
      let label = "+SPENDING!";
      let color = "#34d399";
      if (shock === "taxCut") {
        targetNode = "households";
        label = "TAX CUT! +SPENDING";
        color = "#34d399";
      } else if (shock === "highSavings") {
        targetNode = "banks";
        label = "SAVINGS POOLING!";
        color = "#fbbf24";
      } else if (shock === "investment") {
        targetNode = "businesses";
        label = "+CAPITAL INVESTED!";
        color = "#34d399";
      } else if (shock === "govSpending") {
        targetNode = "government";
        label = "+PUBLIC TRANSFERS!";
        color = "#60a5fa";
      }
      const cfg = this.getNodeConfig(targetNode);
      const txt = this.add.text(cfg.x, cfg.y - 68, label, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "19px",
        color,
        stroke: "#3b2618",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(58);
      this.tweens.add({
        targets: txt,
        y: cfg.y - 122,
        alpha: 0,
        duration: 1350,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    updateHoverTooltip() {
      const activeSource = this.isDraggingWire ? this.dragSource : this.selectedNode;
      if (activeSource && this.hoverNode && this.hoverNode !== activeSource) {
        const linkId = findLinkId(activeSource, this.hoverNode);
        if (linkId) {
          const connected = this.economy.isLinked(linkId);
          const targetCfg = this.getNodeConfig(this.hoverNode);
          this.hoverTooltip.setPosition(targetCfg.x, targetCfg.y - 60).setText(connected ? "Release to Disconnect Pipe" : "Release to Wire Pipe!").setVisible(true);
          return;
        }
      }
      this.hoverTooltip.setVisible(false);
    }
    refreshNodeReadouts() {
      if (!this.nodeValueTexts.households) return;
      this.nodeValueTexts.households.setText(`$${this.snapshot.householdIncome.toLocaleString()}/yr`);
      this.nodeValueTexts.businesses.setText(`$${this.snapshot.businessRevenue.toLocaleString()}/yr`);
      this.nodeValueTexts.banks.setText(`$${this.snapshot.bankReserves.toLocaleString()} vault`);
      const gb = this.snapshot.govBudget;
      this.nodeValueTexts.government.setText(`${gb >= 0 ? "+" : "-"}$${Math.abs(gb)}`);
    }
    getBranchControlPoints(linkId) {
      const hh = this.getNodeConfig("households");
      const biz = this.getNodeConfig("businesses");
      const gov = this.getNodeConfig("government");
      const bank = this.getNodeConfig("banks");
      switch (linkId) {
        case "households-government":
          return {
            p0: { x: hh.x + 48, y: hh.y - 24 },
            cp: { x: 375, y: 292 },
            p2: { x: gov.x - 44, y: gov.y + 4 }
          };
        case "businesses-government":
          return {
            p0: { x: gov.x + 48, y: gov.y - 6 },
            cp: { x: 785, y: 276 },
            p2: { x: biz.x - 48, y: biz.y - 24 }
          };
        case "households-banks":
          return {
            p0: { x: hh.x + 48, y: hh.y + 24 },
            cp: { x: 495, y: 452 },
            p2: { x: bank.x - 48, y: bank.y + 8 }
          };
        case "banks-businesses":
          return {
            p0: { x: bank.x + 48, y: bank.y - 4 },
            cp: { x: 910, y: 432 },
            p2: { x: biz.x - 48, y: biz.y + 24 }
          };
        default:
          return null;
      }
    }
    updateCameraLayout(width, height) {
      const cam = this.cameras.main;
      if (!cam) return;
      const scaleX = width / WORLD_W;
      const scaleY = height / WORLD_H;
      const isShortMobile = height < 460;
      const zoom = Math.min(scaleX, scaleY) * (isShortMobile ? 0.76 : 0.81);
      cam.setZoom(Math.max(0.32, zoom));
      cam.centerOn(WORLD_W / 2, WORLD_H / 2 + (isShortMobile ? -14 : 4));
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.economy.step(dt);
      this.snapshot = this.economy.getSnapshot();
      this.simTime += dt;
      this.animateTown(dt);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    animateTown(dt) {
      const snap = this.snapshot;
      const vel = snap.moneyVelocity;
      const coreWired = snap.links["households-businesses"];
      const isExpanding = snap.gdpTrend === "expanding" || snap.shocks.taxCut || snap.shocks.investment;
      const isStagnating = snap.shocks.highSavings && !isExpanding;
      this.drawPipelines(snap, isExpanding, isStagnating);
      const vanSpeed = coreWired ? 0.085 * vel : 0.012;
      const pt = new import_phaser.default.Math.Vector2();
      const tan = new import_phaser.default.Math.Vector2();
      for (const v of this.vans) {
        v.t = (v.t + vanSpeed * dt) % 1;
        this.outerPath.getPoint(v.t, pt);
        this.outerPath.getTangent(v.t, tan);
        const bob = Math.sin(this.simTime * 11 + v.phase) * 1.8;
        v.sprite.setPosition(pt.x, pt.y + bob);
        v.sprite.setFlipX(tan.x < 0);
        v.sprite.setAlpha(coreWired ? 1 : 0.35);
        v.sprite.setVisible(true);
      }
      const coinSpeed = coreWired ? 0.115 * vel : 0.014;
      for (const c of this.mainCoins) {
        c.t = (c.t + coinSpeed * dt) % 1;
        this.innerPath.getPoint(c.t, pt);
        const pulse = 1 + Math.sin(this.simTime * 7 + c.phase) * 0.12;
        c.sprite.setPosition(pt.x, pt.y);
        c.sprite.setScale(c.baseScale * pulse * (isExpanding ? 1.15 : 1));
        c.sprite.setAlpha(coreWired ? isStagnating ? 0.65 : 1 : 0.25);
      }
      for (const bc of this.branchCoins) {
        const active = snap.links[bc.linkId];
        bc.sprite.setVisible(active);
        if (!active) continue;
        const pts = this.getBranchControlPoints(bc.linkId);
        if (!pts) continue;
        let speed = 0.26 * vel;
        if (bc.linkId === "households-banks" && snap.shocks.highSavings) {
          speed = 0.48;
        } else if (bc.linkId === "banks-businesses" && snap.shocks.investment) {
          speed = 0.52;
        }
        bc.t = (bc.t + speed * dt) % 1;
        const u = bc.dir === 1 ? bc.t : 1 - bc.t;
        const pos = evalQuad(pts.p0, pts.cp, pts.p2, u);
        bc.sprite.setPosition(pos.x, pos.y);
        const scaleBoost = bc.linkId === "households-banks" && snap.shocks.highSavings || bc.linkId === "banks-businesses" && snap.shocks.investment ? 1.25 : 1;
        bc.sprite.setScale(bc.baseScale * scaleBoost);
      }
      const visibleCoins = Math.min(
        this.bankCoinStack.length,
        Math.max(1, Math.floor((snap.bankReserves - 70) / 36))
      );
      for (let i = 0; i < this.bankCoinStack.length; i++) {
        const coin = this.bankCoinStack[i];
        coin.setVisible(i < visibleCoins);
        if (i < visibleCoins && snap.shocks.highSavings) {
          const shimmer = 1 + Math.sin(this.simTime * 6 + i) * 0.08;
          coin.setScale(0.09 * shimmer);
        } else {
          coin.setScale(0.085);
        }
      }
      const showPrompt = !snap.links["banks-businesses"] && this.playing;
      this.wirePromptBadge.setVisible(showPrompt);
      if (showPrompt) {
        this.wirePromptBadge.y = 422 + Math.sin(this.simTime * 4) * 5;
      }
      for (const cfg of NODE_CONFIGS) {
        const sp = this.nodeSprites[cfg.id];
        const isFocused = this.hoverNode === cfg.id || this.selectedNode === cfg.id || this.dragSource === cfg.id;
        const targetScale = cfg.scale * (isFocused ? 1.06 : 1);
        sp.setScale(import_phaser.default.Math.Linear(sp.scale, targetScale, 0.18));
      }
      this.drawWiringOverlay();
    }
    drawPipelines(snap, isExpanding, isStagnating) {
      const g = this.pipeGfx;
      const fx = this.fxGfx;
      g.clear();
      fx.clear();
      const coreWired = snap.links["households-businesses"];
      const pulseAlpha = 0.24 + 0.16 * Math.sin(this.simTime * (isExpanding ? 7.5 : 3.5));
      const resourceCore = !coreWired ? 8157296 : isExpanding ? 3462041 : isStagnating ? 6591912 : 3718648;
      const moneyCore = !coreWired ? 8157296 : isExpanding ? 2278750 : isStagnating ? 12093760 : 16498468;
      const outerPts = this.outerPath.getPoints(72);
      this.strokePolyline(g, outerPts, 3876376, 17, coreWired ? 0.55 : 0.28);
      if (coreWired) {
        this.strokePolyline(g, outerPts, resourceCore, isExpanding ? 26 : 21, pulseAlpha);
      }
      this.strokePolyline(g, outerPts, resourceCore, 11, coreWired ? 0.92 : 0.35);
      if (coreWired) {
        this.strokePolyline(g, outerPts, 16777215, 3.2, 0.45);
        this.drawLoopChevrons(fx, this.outerPath, 16, 1, 14742270, this.simTime * 0.08 * snap.moneyVelocity);
      }
      const innerPts = this.innerPath.getPoints(68);
      this.strokePolyline(g, innerPts, 3876376, 15, coreWired ? 0.55 : 0.28);
      if (coreWired) {
        this.strokePolyline(g, innerPts, moneyCore, isExpanding ? 25 : 20, pulseAlpha + 0.06);
      }
      this.strokePolyline(g, innerPts, moneyCore, 9.5, coreWired ? 0.94 : 0.35);
      if (coreWired) {
        this.strokePolyline(g, innerPts, 16776171, 2.8, 0.55);
        this.drawLoopChevrons(fx, this.innerPath, 14, 1, 16776171, this.simTime * 0.1 * snap.moneyVelocity);
      }
      const branchIds = [
        "households-government",
        "businesses-government",
        "households-banks",
        "banks-businesses"
      ];
      for (const id of branchIds) {
        const pts = this.getBranchControlPoints(id);
        if (!pts) continue;
        const connected = snap.links[id];
        if (connected) {
          let color = isExpanding ? 3462041 : 16498468;
          if (id === "households-banks" && snap.shocks.highSavings) {
            color = 16096779;
          } else if (id === "banks-businesses" && snap.shocks.investment) {
            color = 1096065;
          } else if ((id === "households-government" || id === "businesses-government") && snap.shocks.govSpending) {
            color = 6333946;
          }
          const sampled = this.sampleQuad(pts.p0, pts.cp, pts.p2, 24);
          this.strokePolyline(g, sampled, 3876376, 12, 0.52);
          this.strokePolyline(g, sampled, color, 17, pulseAlpha + 0.05);
          this.strokePolyline(g, sampled, color, 7, 0.94);
          this.strokePolyline(g, sampled, 16776171, 2.2, 0.45);
        } else {
          this.drawDashedQuad(g, pts.p0, pts.cp, pts.p2, 16498468, 0.72);
        }
      }
      if (snap.bankReserves > 200 || snap.shocks.highSavings) {
        const bank = this.getNodeConfig("banks");
        const intensity = import_phaser.default.Math.Clamp((snap.bankReserves - 160) / 260, 0.18, 0.65);
        const r = 74 + Math.sin(this.simTime * 4.5) * 6;
        fx.fillStyle(16498468, intensity * 0.42);
        fx.fillEllipse(bank.x, bank.y + 34, r * 2.2, r * 0.95);
        fx.lineStyle(3, 16096779, intensity);
        fx.strokeEllipse(bank.x, bank.y + 34, r * 2.2, r * 0.95);
      }
    }
    drawWiringOverlay() {
      const g = this.dragGfx;
      g.clear();
      const activeSource = this.isDraggingWire ? this.dragSource : this.selectedNode;
      if (!activeSource) return;
      const srcCfg = this.getNodeConfig(activeSource);
      g.lineStyle(4, 3462041, 0.95);
      g.strokeEllipse(srcCfg.x, srcCfg.y + 40, 146, 56);
      const pulse = 0.65 + 0.35 * Math.sin(this.simTime * 8);
      for (const cfg of NODE_CONFIGS) {
        if (cfg.id === activeSource) continue;
        const linkId = findLinkId(activeSource, cfg.id);
        if (!linkId) continue;
        const isHovered = this.hoverNode === cfg.id;
        const connected = this.economy.isLinked(linkId);
        const ringColor = isHovered ? connected ? 16096779 : 3462041 : 16707722;
        g.lineStyle(isHovered ? 5 : 3.2, ringColor, isHovered ? 1 : pulse);
        g.strokeEllipse(cfg.x, cfg.y + 40, isHovered ? 162 : 148, isHovered ? 64 : 56);
      }
      if (this.isDraggingWire) {
        const target = this.hoverNode && this.hoverNode !== activeSource ? this.getNodeConfig(this.hoverNode) : this.dragWorldPos;
        const midX = (srcCfg.x + target.x) * 0.5;
        const midY = (srcCfg.y + target.y) * 0.5 - 32;
        const pts = this.sampleQuad(
          { x: srcCfg.x, y: srcCfg.y },
          { x: midX, y: midY },
          { x: target.x, y: target.y },
          22
        );
        this.strokePolyline(g, pts, 3876376, 12, 0.6);
        this.strokePolyline(g, pts, 3462041, 7, 0.95);
        this.strokePolyline(g, pts, 16777215, 2.5, 0.7);
        g.fillStyle(3462041, 1);
        g.fillCircle(target.x, target.y, 9);
        g.lineStyle(2.5, 3876376, 1);
        g.strokeCircle(target.x, target.y, 9);
      }
    }
    strokePolyline(g, pts, color, width, alpha) {
      if (pts.length < 2) return;
      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.strokePath();
    }
    sampleQuad(p0, cp, p2, steps) {
      const out = [];
      for (let i = 0; i <= steps; i++) {
        out.push(evalQuad(p0, cp, p2, i / steps));
      }
      return out;
    }
    drawDashedQuad(g, p0, cp, p2, color, alpha) {
      const dashes = 10;
      const offset = this.simTime * 0.35 % (1 / dashes);
      g.lineStyle(5, color, alpha);
      for (let i = 0; i < dashes; i++) {
        const t0 = Math.min(1, i / dashes + offset);
        const t1 = Math.min(1, t0 + 0.048);
        if (t1 <= t0) continue;
        const a = evalQuad(p0, cp, p2, t0);
        const b = evalQuad(p0, cp, p2, t1);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }
      void evalQuadTangent;
    }
    drawLoopChevrons(g, path, count, dir, color, phaseOffset) {
      const pt = new import_phaser.default.Math.Vector2();
      const tan = new import_phaser.default.Math.Vector2();
      g.lineStyle(2.4, color, 0.85);
      for (let i = 0; i < count; i++) {
        const u = ((i / count + phaseOffset * dir) % 1 + 1) % 1;
        path.getPoint(u, pt);
        path.getTangent(u, tan);
        const angle = Math.atan2(tan.y * dir, tan.x * dir);
        const size = 5.5;
        const x1 = pt.x - Math.cos(angle - 0.65) * size;
        const y1 = pt.y - Math.sin(angle - 0.65) * size;
        const x2 = pt.x - Math.cos(angle + 0.65) * size;
        const y2 = pt.y - Math.sin(angle + 0.65) * size;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(pt.x, pt.y);
        g.lineTo(x2, y2);
        g.strokePath();
      }
    }
  };

  // src/ui/hud.ts
  var HudController = class {
    economy;
    soundMgr;
    onStartGame;
    titleOverlay;
    hudLayer;
    btnStart;
    btnMute;
    elGdp;
    elTrend;
    elSparkLine;
    elSparkFill;
    elHouseholds;
    elBusinesses;
    elBanks;
    elGovernment;
    pillBanks;
    pillBusinesses;
    elCallout;
    shockButtons;
    btnReset;
    constructor(economy, soundMgr, onStartGame) {
      this.economy = economy;
      this.soundMgr = soundMgr;
      this.onStartGame = onStartGame;
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudLayer = document.getElementById("hud-layer");
      this.btnStart = document.getElementById("btn-start");
      this.btnMute = document.getElementById("btn-mute");
      this.elGdp = document.getElementById("hud-gdp");
      this.elTrend = document.getElementById("hud-trend");
      this.elSparkLine = document.getElementById("sparkline-line");
      this.elSparkFill = document.getElementById("sparkline-fill");
      this.elHouseholds = document.getElementById("hud-households");
      this.elBusinesses = document.getElementById("hud-businesses");
      this.elBanks = document.getElementById("hud-banks");
      this.elGovernment = document.getElementById("hud-government");
      this.pillBanks = document.getElementById("pill-banks");
      this.pillBusinesses = document.getElementById("pill-businesses");
      this.elCallout = document.getElementById("hud-callout");
      this.btnReset = document.getElementById("btn-shock-reset");
      this.shockButtons = {
        taxCut: document.getElementById("btn-shock-taxCut"),
        highSavings: document.getElementById("btn-shock-highSavings"),
        investment: document.getElementById("btn-shock-investment"),
        govSpending: document.getElementById("btn-shock-govSpending")
      };
      this.applyDeviceCopy();
      this.bindEvents();
      this.render(this.economy.getSnapshot());
    }
    applyDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hint = document.getElementById("legend-wire-hint");
      if (hint && isCoarse) {
        hint.textContent = "\u26A1 Drag or tap two buildings to wire";
      }
    }
    bindEvents() {
      const startHandler = () => {
        this.soundMgr.unlockAndStartBgm();
        this.soundMgr.playSfx("wireConnect", { volume: 0.65 });
        this.showPlayingHud();
        this.onStartGame();
      };
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        startHandler();
      });
      this.titleOverlay.addEventListener("click", startHandler);
      this.btnMute.addEventListener("click", () => {
        const muted = this.soundMgr.toggleMute();
        this.updateMuteIcon(muted);
      });
      this.updateMuteIcon(this.soundMgr.isMuted());
      Object.keys(this.shockButtons).forEach((shock) => {
        this.shockButtons[shock].addEventListener("click", () => {
          this.soundMgr.unlockAndStartBgm();
          const active = this.economy.toggleShock(shock);
          if (active) {
            this.soundMgr.playSfx(shock === "highSavings" ? "shockLeak" : "shockBoost", {
              volume: 0.72
            });
          } else {
            this.soundMgr.playSfx("reset", { volume: 0.55 });
          }
        });
      });
      this.btnReset.addEventListener("click", () => {
        this.soundMgr.unlockAndStartBgm();
        this.economy.resetShocks();
        this.soundMgr.playSfx("reset", { volume: 0.65 });
      });
      this.economy.on("update", (snap) => {
        this.render(snap);
      });
    }
    showPlayingHud() {
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.classList.remove("hidden");
    }
    updateMuteIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.btnMute.classList.toggle("muted", muted);
    }
    render(snap) {
      this.elGdp.textContent = `$${snap.gdp.toLocaleString()}`;
      this.elTrend.className = `trend-badge ${snap.gdpTrend}`;
      if (snap.gdpTrend === "expanding") {
        this.elTrend.textContent = "\u25B2 Expanding";
      } else if (snap.gdpTrend === "contracting") {
        this.elTrend.textContent = "\u25BC Contracting";
      } else {
        this.elTrend.textContent = "\u25CF Steady";
      }
      this.elHouseholds.textContent = `$${snap.householdIncome.toLocaleString()}`;
      this.elBusinesses.textContent = `$${snap.businessRevenue.toLocaleString()}`;
      this.elBanks.textContent = `$${snap.bankReserves.toLocaleString()}`;
      const gb = snap.govBudget;
      this.elGovernment.textContent = `${gb >= 0 ? "+" : "-"}$${Math.abs(gb)}`;
      this.pillBanks.classList.toggle("highlight-gold", snap.shocks.highSavings || snap.bankReserves > 260);
      this.pillBusinesses.classList.toggle(
        "highlight-green",
        snap.shocks.taxCut || snap.shocks.investment
      );
      this.elCallout.textContent = snap.callout;
      this.elCallout.className = `status-callout ${snap.calloutTone}`;
      this.shockButtons.taxCut.classList.toggle("active-boost", snap.shocks.taxCut);
      this.shockButtons.investment.classList.toggle("active-boost", snap.shocks.investment);
      this.shockButtons.govSpending.classList.toggle("active-boost", snap.shocks.govSpending);
      this.shockButtons.highSavings.classList.toggle("active-leak", snap.shocks.highSavings);
      this.renderSparkline(snap);
    }
    renderSparkline(snap) {
      const hist = snap.gdpHistory;
      if (hist.length < 2) return;
      const w = 92;
      const h = 36;
      const minV = Math.min(500, ...hist) - 40;
      const maxV = Math.max(1350, ...hist) + 40;
      const span = Math.max(1, maxV - minV);
      let lineD = "";
      for (let i = 0; i < hist.length; i++) {
        const x = i / (hist.length - 1) * w;
        const y = h - 3 - (hist[i] - minV) / span * (h - 6);
        lineD += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
      }
      const fillD = `${lineD} L${w},${h} L0,${h} Z`;
      this.elSparkLine.setAttribute("d", lineD.trim());
      this.elSparkFill.setAttribute("d", fillD.trim());
      const stroke = snap.gdpTrend === "expanding" ? "#10b981" : snap.gdpTrend === "contracting" ? "#e05a47" : "#d97706";
      const fill = snap.gdpTrend === "expanding" ? "rgba(16, 185, 129, 0.24)" : snap.gdpTrend === "contracting" ? "rgba(224, 90, 71, 0.22)" : "rgba(217, 119, 6, 0.2)";
      this.elSparkLine.setAttribute("stroke", stroke);
      this.elSparkFill.setAttribute("fill", fill);
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 600))
        ]);
      } catch {
      }
    }
    const economy = new EconomySim();
    const soundMgr = new SoundManager();
    void soundMgr.preload();
    const townScene = new TownScene();
    townScene.bindSystems(economy, soundMgr);
    let screen = "title";
    const startGameplay = () => {
      if (screen === "playing") return;
      screen = "playing";
      townScene.setPlaying(true);
      hud.showPlayingHud();
    };
    const hud = new HudController(economy, soundMgr, startGameplay);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#8ea96d",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [townScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          townScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          townScene.setPaused(false);
        });
      }
    });
    window.game = {
      get state() {
        const snap = economy.getSnapshot();
        const activeShocks = Object.keys(snap.shocks).filter(
          (k) => snap.shocks[k]
        );
        return {
          screen,
          score: snap.gdp,
          lives: snap.wiredCount,
          player: {
            wiredCount: snap.wiredCount,
            activeShocks
          },
          economy: snap
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          townScene.stepSimulation(dt);
        }
        hud.render(economy.getSnapshot());
      },
      pause() {
        townScene.setPaused(true);
      },
      resume() {
        townScene.setPaused(false);
      },
      start() {
        startGameplay();
      },
      triggerShock(shock) {
        economy.toggleShock(shock);
        hud.render(economy.getSnapshot());
      },
      resetShocks() {
        economy.resetShocks();
        hud.render(economy.getSnapshot());
      },
      toggleLink(a, b) {
        const res = economy.toggleLinkByNodes(a, b);
        hud.render(economy.getSnapshot());
        return res.connected;
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUwwTWVMQS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW0vZWNvbm9teS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NvdW5kLnRzIiwgIi4uL3NyYy9zY2VuZXMvVG93blNjZW5lLnRzIiwgIi4uL3NyYy91aS9odWQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEVjb25vbXlTaW0gfSBmcm9tICcuL3NpbS9lY29ub215JztcbmltcG9ydCB7IFNvdW5kTWFuYWdlciB9IGZyb20gJy4vYXVkaW8vc291bmQnO1xuaW1wb3J0IHsgVG93blNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVG93blNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL2h1ZCc7XG5pbXBvcnQgeyBOb2RlSWQsIFNob2NrSWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBzbyBjYW52YXMgdGV4dCB1c2VzIExpbGl0YU9uZSAmIFZhcmVsYVJvdW5kXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgNjAwKSksXG4gICAgICBdKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250IGxvYWRpbmcgaXMgdW5hdmFpbGFibGVcbiAgICB9XG4gIH1cblxuICBjb25zdCBlY29ub215ID0gbmV3IEVjb25vbXlTaW0oKTtcbiAgY29uc3Qgc291bmRNZ3IgPSBuZXcgU291bmRNYW5hZ2VyKCk7XG4gIHZvaWQgc291bmRNZ3IucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHRvd25TY2VuZSA9IG5ldyBUb3duU2NlbmUoKTtcbiAgdG93blNjZW5lLmJpbmRTeXN0ZW1zKGVjb25vbXksIHNvdW5kTWdyKTtcblxuICBsZXQgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG5cbiAgY29uc3Qgc3RhcnRHYW1lcGxheSA9ICgpOiB2b2lkID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICBzY3JlZW4gPSAncGxheWluZyc7XG4gICAgdG93blNjZW5lLnNldFBsYXlpbmcodHJ1ZSk7XG4gICAgaHVkLnNob3dQbGF5aW5nSHVkKCk7XG4gIH07XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoZWNvbm9teSwgc291bmRNZ3IsIHN0YXJ0R2FtZXBsYXkpO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyM4ZWE5NmQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFt0b3duU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBHdWFyZCBXZWJHTCBjb250ZXh0IGxvc3MgY2xlYW5seVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0b3duU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHRvd25TY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzbmFwID0gZWNvbm9teS5nZXRTbmFwc2hvdCgpO1xuICAgICAgY29uc3QgYWN0aXZlU2hvY2tzID0gKE9iamVjdC5rZXlzKHNuYXAuc2hvY2tzKSBhcyBTaG9ja0lkW10pLmZpbHRlcihcbiAgICAgICAgKGspID0+IHNuYXAuc2hvY2tzW2tdXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuLFxuICAgICAgICBzY29yZTogc25hcC5nZHAsXG4gICAgICAgIGxpdmVzOiBzbmFwLndpcmVkQ291bnQsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHdpcmVkQ291bnQ6IHNuYXAud2lyZWRDb3VudCxcbiAgICAgICAgICBhY3RpdmVTaG9ja3MsXG4gICAgICAgIH0sXG4gICAgICAgIGVjb25vbXk6IHNuYXAsXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgdG93blNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5yZW5kZXIoZWNvbm9teS5nZXRTbmFwc2hvdCgpKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgdG93blNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHRvd25TY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzdGFydEdhbWVwbGF5KCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU2hvY2soc2hvY2s6IFNob2NrSWQpIHtcbiAgICAgIGVjb25vbXkudG9nZ2xlU2hvY2soc2hvY2spO1xuICAgICAgaHVkLnJlbmRlcihlY29ub215LmdldFNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgcmVzZXRTaG9ja3MoKSB7XG4gICAgICBlY29ub215LnJlc2V0U2hvY2tzKCk7XG4gICAgICBodWQucmVuZGVyKGVjb25vbXkuZ2V0U25hcHNob3QoKSk7XG4gICAgfSxcbiAgICB0b2dnbGVMaW5rKGE6IE5vZGVJZCwgYjogTm9kZUlkKSB7XG4gICAgICBjb25zdCByZXMgPSBlY29ub215LnRvZ2dsZUxpbmtCeU5vZGVzKGEsIGIpO1xuICAgICAgaHVkLnJlbmRlcihlY29ub215LmdldFNuYXBzaG90KCkpO1xuICAgICAgcmV0dXJuIHJlcy5jb25uZWN0ZWQ7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgRWNvbm9teVNuYXBzaG90LFxuICBMaW5rRGVmLFxuICBMaW5rSWQsXG4gIE5vZGVJZCxcbiAgU2hvY2tJZCxcbiAgVHJlbmRTdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTElOS19ERUZTOiBMaW5rRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2hvdXNlaG9sZHMtYnVzaW5lc3NlcycsXG4gICAgZnJvbTogJ2hvdXNlaG9sZHMnLFxuICAgIHRvOiAnYnVzaW5lc3NlcycsXG4gICAgbGFiZWw6ICdDb3JlIFR3aW4gTG9vcCcsXG4gICAgbW9uZXlMYWJlbDogJ1dhZ2VzICYgU3BlbmRpbmcnLFxuICAgIHJlc291cmNlTGFiZWw6ICdMYWJvciAmIEdvb2RzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaG91c2Vob2xkcy1nb3Zlcm5tZW50JyxcbiAgICBmcm9tOiAnaG91c2Vob2xkcycsXG4gICAgdG86ICdnb3Zlcm5tZW50JyxcbiAgICBsYWJlbDogJ1RheGVzICYgVHJhbnNmZXJzJyxcbiAgICBtb25leUxhYmVsOiAnVGF4ZXMgLyBUcmFuc2ZlcnMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidXNpbmVzc2VzLWdvdmVybm1lbnQnLFxuICAgIGZyb206ICdidXNpbmVzc2VzJyxcbiAgICB0bzogJ2dvdmVybm1lbnQnLFxuICAgIGxhYmVsOiAnQ2l2aWMgQ29udHJhY3RzJyxcbiAgICBtb25leUxhYmVsOiAnQ29ycCBUYXggLyBHb3YgU3BlbmQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdob3VzZWhvbGRzLWJhbmtzJyxcbiAgICBmcm9tOiAnaG91c2Vob2xkcycsXG4gICAgdG86ICdiYW5rcycsXG4gICAgbGFiZWw6ICdIb3VzZWhvbGQgU2F2aW5ncycsXG4gICAgbW9uZXlMYWJlbDogJ1NhdmluZ3MgRGVwb3NpdHMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiYW5rcy1idXNpbmVzc2VzJyxcbiAgICBmcm9tOiAnYmFua3MnLFxuICAgIHRvOiAnYnVzaW5lc3NlcycsXG4gICAgbGFiZWw6ICdJbnZlc3RtZW50IExvYW5zJyxcbiAgICBtb25leUxhYmVsOiAnQ2FwaXRhbCBJbnZlc3RtZW50JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBmaW5kTGlua0lkKGE6IE5vZGVJZCwgYjogTm9kZUlkKTogTGlua0lkIHwgbnVsbCB7XG4gIGlmIChhID09PSBiKSByZXR1cm4gbnVsbDtcbiAgZm9yIChjb25zdCBkZWYgb2YgTElOS19ERUZTKSB7XG4gICAgaWYgKChkZWYuZnJvbSA9PT0gYSAmJiBkZWYudG8gPT09IGIpIHx8IChkZWYuZnJvbSA9PT0gYiAmJiBkZWYudG8gPT09IGEpKSB7XG4gICAgICByZXR1cm4gZGVmLmlkO1xuICAgIH1cbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGNsYXNzIEVjb25vbXlTaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBwcml2YXRlIGxpbmtzOiBSZWNvcmQ8TGlua0lkLCBib29sZWFuPiA9IHtcbiAgICAnaG91c2Vob2xkcy1idXNpbmVzc2VzJzogdHJ1ZSxcbiAgICAnaG91c2Vob2xkcy1nb3Zlcm5tZW50JzogdHJ1ZSxcbiAgICAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JzogdHJ1ZSxcbiAgICAnaG91c2Vob2xkcy1iYW5rcyc6IHRydWUsXG4gICAgJ2JhbmtzLWJ1c2luZXNzZXMnOiBmYWxzZSwgLy8gVW53aXJlZCBhdCBzdGFydCB0byBpbnZpdGUgaW1tZWRpYXRlIGNsaWNrLWFuZC1kcmFnIHdpcmluZyFcbiAgfTtcblxuICBwcml2YXRlIHNob2NrczogUmVjb3JkPFNob2NrSWQsIGJvb2xlYW4+ID0ge1xuICAgIHRheEN1dDogZmFsc2UsXG4gICAgaGlnaFNhdmluZ3M6IGZhbHNlLFxuICAgIGludmVzdG1lbnQ6IGZhbHNlLFxuICAgIGdvdlNwZW5kaW5nOiBmYWxzZSxcbiAgfTtcblxuICBwcml2YXRlIGdkcCA9IDkwMjtcbiAgcHJpdmF0ZSB0YXJnZXRHZHAgPSA5MDI7XG4gIHByaXZhdGUgZ2RwVHJlbmQ6IFRyZW5kU3RhdGUgPSAnc3RlYWR5JztcbiAgcHJpdmF0ZSBnZHBIaXN0b3J5OiBudW1iZXJbXSA9IFtdO1xuICBwcml2YXRlIGhpc3RvcnlUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSBob3VzZWhvbGRJbmNvbWUgPSA3OTU7XG4gIHByaXZhdGUgYnVzaW5lc3NSZXZlbnVlID0gNzQ1O1xuICBwcml2YXRlIGJhbmtSZXNlcnZlcyA9IDI2MDtcbiAgcHJpdmF0ZSBnb3ZCdWRnZXQgPSAxNDtcbiAgcHJpdmF0ZSBtb25leVZlbG9jaXR5ID0gMC45NjtcblxuICBwcml2YXRlIGNhbGxvdXQgPVxuICAgICdEcmFnIGZyb20gQmFua3MgdG8gQnVzaW5lc3NlcyB0byB3aXJlIEludmVzdG1lbnQgTG9hbnMgaW50byB0aGUgY2lyY3VsYXIgZmxvdyEnO1xuICBwcml2YXRlIGNhbGxvdXRUb25lOiBUcmVuZFN0YXRlID0gJ3N0ZWFkeSc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnJlc2V0SGlzdG9yeSg5MDIpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldEhpc3RvcnkodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmdkcEhpc3RvcnkgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIHRoaXMuZ2RwSGlzdG9yeS5wdXNoKHZhbCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEVjb25vbXlTbmFwc2hvdCB7XG4gICAgY29uc3Qgd2lyZWRDb3VudCA9IE9iamVjdC52YWx1ZXModGhpcy5saW5rcykuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgZ2RwOiBNYXRoLnJvdW5kKHRoaXMuZ2RwKSxcbiAgICAgIHRhcmdldEdkcDogTWF0aC5yb3VuZCh0aGlzLnRhcmdldEdkcCksXG4gICAgICBnZHBUcmVuZDogdGhpcy5nZHBUcmVuZCxcbiAgICAgIGdkcEhpc3Rvcnk6IHRoaXMuZ2RwSGlzdG9yeS5zbGljZSgpLFxuICAgICAgaG91c2Vob2xkSW5jb21lOiBNYXRoLnJvdW5kKHRoaXMuaG91c2Vob2xkSW5jb21lKSxcbiAgICAgIGJ1c2luZXNzUmV2ZW51ZTogTWF0aC5yb3VuZCh0aGlzLmJ1c2luZXNzUmV2ZW51ZSksXG4gICAgICBiYW5rUmVzZXJ2ZXM6IE1hdGgucm91bmQodGhpcy5iYW5rUmVzZXJ2ZXMpLFxuICAgICAgZ292QnVkZ2V0OiBNYXRoLnJvdW5kKHRoaXMuZ292QnVkZ2V0KSxcbiAgICAgIG1vbmV5VmVsb2NpdHk6IHRoaXMubW9uZXlWZWxvY2l0eSxcbiAgICAgIHRheFJhdGU6IHRoaXMuc2hvY2tzLnRheEN1dCA/IDAuMDggOiAwLjIsXG4gICAgICBzYXZpbmdzUmF0ZTogdGhpcy5zaG9ja3MuaGlnaFNhdmluZ3MgPyAwLjM4IDogMC4xNSxcbiAgICAgIGxpbmtzOiB7IC4uLnRoaXMubGlua3MgfSxcbiAgICAgIHNob2NrczogeyAuLi50aGlzLnNob2NrcyB9LFxuICAgICAgY2FsbG91dDogdGhpcy5jYWxsb3V0LFxuICAgICAgY2FsbG91dFRvbmU6IHRoaXMuY2FsbG91dFRvbmUsXG4gICAgICB3aXJlZENvdW50LFxuICAgICAgdG90YWxMaW5rczogTElOS19ERUZTLmxlbmd0aCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGlzTGlua2VkKGlkOiBMaW5rSWQpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5saW5rc1tpZF07XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTGlua0J5Tm9kZXMoYTogTm9kZUlkLCBiOiBOb2RlSWQpOiB7IGNoYW5nZWQ6IGJvb2xlYW47IGxpbmtJZDogTGlua0lkIHwgbnVsbDsgY29ubmVjdGVkOiBib29sZWFuIH0ge1xuICAgIGNvbnN0IGxpbmtJZCA9IGZpbmRMaW5rSWQoYSwgYik7XG4gICAgaWYgKCFsaW5rSWQpIHJldHVybiB7IGNoYW5nZWQ6IGZhbHNlLCBsaW5rSWQ6IG51bGwsIGNvbm5lY3RlZDogZmFsc2UgfTtcblxuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5saW5rc1tsaW5rSWRdO1xuICAgIHRoaXMubGlua3NbbGlua0lkXSA9IG5leHQ7XG5cbiAgICBjb25zdCBkZWYgPSBMSU5LX0RFRlMuZmluZCgoZCkgPT4gZC5pZCA9PT0gbGlua0lkKSE7XG4gICAgaWYgKG5leHQpIHtcbiAgICAgIGlmIChsaW5rSWQgPT09ICdiYW5rcy1idXNpbmVzc2VzJykge1xuICAgICAgICB0aGlzLmNhbGxvdXQgPVxuICAgICAgICAgICdJbnZlc3RtZW50IExvYW5zIHdpcmVkISBCYW5rcyBub3cgY2hhbm5lbCBzYXZpbmdzIGludG8gQnVzaW5lc3NlcyBcdTIwMTQgVG93biBJbmNvbWUgZXhwYW5kcyEnO1xuICAgICAgICB0aGlzLmNhbGxvdXRUb25lID0gJ2V4cGFuZGluZyc7XG4gICAgICB9IGVsc2UgaWYgKGxpbmtJZCA9PT0gJ2hvdXNlaG9sZHMtYnVzaW5lc3NlcycpIHtcbiAgICAgICAgdGhpcy5jYWxsb3V0ID1cbiAgICAgICAgICAnQ29yZSBUd2luIExvb3AgcmVzdG9yZWQhIExhYm9yLCBnb29kcywgd2FnZXMsIGFuZCBzcGVuZGluZyBmbG93IGFnYWluLic7XG4gICAgICAgIHRoaXMuY2FsbG91dFRvbmUgPSAnZXhwYW5kaW5nJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2FsbG91dCA9IGAke2RlZi5sYWJlbH0gY29ubmVjdGVkISAke2RlZi5tb25leUxhYmVsfSBub3cgYWN0aXZlIGluIHRoZSB0b3duIGxvb3AuYDtcbiAgICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdleHBhbmRpbmcnO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAobGlua0lkID09PSAnaG91c2Vob2xkcy1idXNpbmVzc2VzJykge1xuICAgICAgICB0aGlzLmNhbGxvdXQgPVxuICAgICAgICAgICdDb3JlIFR3aW4gTG9vcCBzZXZlcmVkISBSZWNvbm5lY3QgSG91c2Vob2xkcyBhbmQgQnVzaW5lc3NlcyB0byByZXZpdmUgdG93biBpbmNvbWUuJztcbiAgICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdjb250cmFjdGluZyc7XG4gICAgICB9IGVsc2UgaWYgKGxpbmtJZCA9PT0gJ2JhbmtzLWJ1c2luZXNzZXMnKSB7XG4gICAgICAgIHRoaXMuY2FsbG91dCA9XG4gICAgICAgICAgJ0ludmVzdG1lbnQgTG9hbnMgZGlzY29ubmVjdGVkISBTYXZpbmdzIHBvb2wgaW4gQmFua3Mgd2l0aG91dCByZWFjaGluZyBCdXNpbmVzc2VzLic7XG4gICAgICAgIHRoaXMuY2FsbG91dFRvbmUgPSAnY29udHJhY3RpbmcnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYWxsb3V0ID0gYCR7ZGVmLmxhYmVsfSBkaXNjb25uZWN0ZWQuIERyYWcgYmV0d2VlbiB0aGUgYnVpbGRpbmdzIHRvIHJld2lyZSBpdC5gO1xuICAgICAgICB0aGlzLmNhbGxvdXRUb25lID0gJ2NvbnRyYWN0aW5nJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2xpbmtDaGFuZ2VkJywgeyBsaW5rSWQsIGNvbm5lY3RlZDogbmV4dCB9KTtcbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgcmV0dXJuIHsgY2hhbmdlZDogdHJ1ZSwgbGlua0lkLCBjb25uZWN0ZWQ6IG5leHQgfTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTaG9jayhzaG9jazogU2hvY2tJZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5zaG9ja3Nbc2hvY2tdO1xuICAgIHRoaXMuc2hvY2tzW3Nob2NrXSA9IG5leHQ7XG5cbiAgICBpZiAobmV4dCkge1xuICAgICAgc3dpdGNoIChzaG9jaykge1xuICAgICAgICBjYXNlICd0YXhDdXQnOlxuICAgICAgICAgIHRoaXMuY2FsbG91dCA9XG4gICAgICAgICAgICAnVGF4IEN1dCEgRGlzcG9zYWJsZSBpbmNvbWUganVtcHMgXHUyMDE0IGNvbnN1bWVyIHNwZW5kaW5nIHNwaWtlcyBhbmQgcGlwZWxpbmVzIGdsb3cgYnJpZ2h0IGdyZWVuISc7XG4gICAgICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdleHBhbmRpbmcnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdoaWdoU2F2aW5ncyc6XG4gICAgICAgICAgdGhpcy5jYWxsb3V0ID1cbiAgICAgICAgICAgICdIaWdoZXIgU2F2aW5ncyBSYXRlISBDYXNoIHBvb2xzIGluIEJhbmsgUmVzZXJ2ZXMgd2hpbGUgQnVzaW5lc3MgUmV2ZW51ZSBkcm9wcyBpbiBzdGFnbmF0aW9uLic7XG4gICAgICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdjb250cmFjdGluZyc7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2ludmVzdG1lbnQnOlxuICAgICAgICAgIGlmICghdGhpcy5saW5rc1snYmFua3MtYnVzaW5lc3NlcyddKSB7XG4gICAgICAgICAgICAvLyBBdXRvLWNvbm5lY3QgaW52ZXN0bWVudCBsaW5rIG9yIGV4cGxhaW4gY2xlYXJseT8gTGV0J3MgYXV0by13aXJlIGl0IHNvIHRoZSBidXR0b24gYWx3YXlzIGZlZWxzIHJld2FyZGluZyFcbiAgICAgICAgICAgIHRoaXMubGlua3NbJ2JhbmtzLWJ1c2luZXNzZXMnXSA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ2xpbmtDaGFuZ2VkJywgeyBsaW5rSWQ6ICdiYW5rcy1idXNpbmVzc2VzJywgY29ubmVjdGVkOiB0cnVlIH0pO1xuICAgICAgICAgICAgdGhpcy5jYWxsb3V0ID1cbiAgICAgICAgICAgICAgJ05ldyBCdXNpbmVzcyBJbnZlc3RtZW50ISBCYW5rcyB3aXJlZCBjYXBpdGFsIGRpcmVjdGx5IGludG8gRmlybXMgXHUyMDE0IFRvd24gSW5jb21lIHN1cmdlcyEnO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmNhbGxvdXQgPVxuICAgICAgICAgICAgICAnTmV3IEJ1c2luZXNzIEludmVzdG1lbnQhIEJhbmtzIGluamVjdCBjYXBpdGFsIGxvYW5zIGludG8gRmlybXMgXHUyMDE0IHByb2R1Y3Rpb24gJiBHRFAgZXhwYW5kISc7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuY2FsbG91dFRvbmUgPSAnZXhwYW5kaW5nJztcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnZ292U3BlbmRpbmcnOlxuICAgICAgICAgIGlmICghdGhpcy5saW5rc1snaG91c2Vob2xkcy1nb3Zlcm5tZW50J10pIHtcbiAgICAgICAgICAgIHRoaXMubGlua3NbJ2hvdXNlaG9sZHMtZ292ZXJubWVudCddID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnbGlua0NoYW5nZWQnLCB7IGxpbmtJZDogJ2hvdXNlaG9sZHMtZ292ZXJubWVudCcsIGNvbm5lY3RlZDogdHJ1ZSB9KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKCF0aGlzLmxpbmtzWydidXNpbmVzc2VzLWdvdmVybm1lbnQnXSkge1xuICAgICAgICAgICAgdGhpcy5saW5rc1snYnVzaW5lc3Nlcy1nb3Zlcm5tZW50J10gPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5lbWl0KCdsaW5rQ2hhbmdlZCcsIHsgbGlua0lkOiAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JywgY29ubmVjdGVkOiB0cnVlIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmNhbGxvdXQgPVxuICAgICAgICAgICAgJ1B1YmxpYyBUcmFuc2ZlcnMgJiBDaXZpYyBTcGVuZGluZyEgR292ZXJubWVudCBpbmplY3RzIGRlbWFuZCBpbnRvIEhvdXNlaG9sZHMgJiBCdXNpbmVzc2VzLic7XG4gICAgICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdleHBhbmRpbmcnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbGxvdXQgPSAnRWNvbm9taWMgc2hvY2sgZWFzZWQgXHUyMDE0IGNpcmN1bGFyIGZsb3cgYWRqdXN0aW5nIHRvd2FyZCBlcXVpbGlicml1bS4nO1xuICAgICAgdGhpcy5jYWxsb3V0VG9uZSA9ICdzdGVhZHknO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc2hvY2tDaGFuZ2VkJywgeyBzaG9jaywgYWN0aXZlOiBuZXh0IH0pO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyByZXNldFNob2NrcygpOiB2b2lkIHtcbiAgICB0aGlzLnNob2NrcyA9IHtcbiAgICAgIHRheEN1dDogZmFsc2UsXG4gICAgICBoaWdoU2F2aW5nczogZmFsc2UsXG4gICAgICBpbnZlc3RtZW50OiBmYWxzZSxcbiAgICAgIGdvdlNwZW5kaW5nOiBmYWxzZSxcbiAgICB9O1xuICAgIHRoaXMuY2FsbG91dCA9XG4gICAgICAnQmFzZWxpbmUgUmVzdG9yZWQhIFRheCByYXRlICgyMCUpIGFuZCBzYXZpbmdzIHJhdGUgKDE1JSkgcmV0dXJuZWQgdG8gYmFsYW5jZWQgZXF1aWxpYnJpdW0uJztcbiAgICB0aGlzLmNhbGxvdXRUb25lID0gJ3N0ZWFkeSc7XG4gICAgdGhpcy5lbWl0KCdyZXNldCcpO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgY29uc3QgY29yZVdpcmVkID0gdGhpcy5saW5rc1snaG91c2Vob2xkcy1idXNpbmVzc2VzJ107XG4gICAgY29uc3QgaGhHb3ZXaXJlZCA9IHRoaXMubGlua3NbJ2hvdXNlaG9sZHMtZ292ZXJubWVudCddO1xuICAgIGNvbnN0IGJpekdvdldpcmVkID0gdGhpcy5saW5rc1snYnVzaW5lc3Nlcy1nb3Zlcm5tZW50J107XG4gICAgY29uc3QgaGhCYW5rV2lyZWQgPSB0aGlzLmxpbmtzWydob3VzZWhvbGRzLWJhbmtzJ107XG4gICAgY29uc3QgYmFua0JpeldpcmVkID0gdGhpcy5saW5rc1snYmFua3MtYnVzaW5lc3NlcyddO1xuXG4gICAgY29uc3QgdGF4UmF0ZSA9IHRoaXMuc2hvY2tzLnRheEN1dCA/IDAuMDggOiAwLjI7XG4gICAgY29uc3Qgc2F2aW5nc1JhdGUgPSB0aGlzLnNob2Nrcy5oaWdoU2F2aW5ncyA/IDAuMzggOiAwLjE1O1xuXG4gICAgLy8gRWZmZWN0aXZlIGxlYWthZ2VzXG4gICAgY29uc3QgZWZmZWN0aXZlVGF4TGVhayA9IChoaEdvdldpcmVkID8gdGF4UmF0ZSAqIDAuNjUgOiAwKSArIChiaXpHb3ZXaXJlZCA/IHRheFJhdGUgKiAwLjM1IDogMCk7XG4gICAgY29uc3QgZWZmZWN0aXZlU2F2aW5nc0xlYWsgPSBoaEJhbmtXaXJlZCA/IHNhdmluZ3NSYXRlIDogMC4wNDtcblxuICAgIC8vIEluamVjdGlvbnNcbiAgICBjb25zdCBiYXNlQ29uc3VtcHRpb25EZW1hbmQgPSBjb3JlV2lyZWQgPyA1NjAgOiAxMjA7XG4gICAgY29uc3QgYmFzZUludmVzdG1lbnQgPSBiYW5rQml6V2lyZWQgPyAxNTUgOiAwO1xuICAgIGNvbnN0IHNob2NrSW52ZXN0bWVudCA9IGJhbmtCaXpXaXJlZCAmJiB0aGlzLnNob2Nrcy5pbnZlc3RtZW50ID8gMTMwIDogMDtcbiAgICBjb25zdCBiYXNlR292VHJhbnNmZXJzID0gaGhHb3ZXaXJlZCA/IDk1IDogMDtcbiAgICBjb25zdCBiYXNlR292UHVyY2hhc2VzID0gYml6R292V2lyZWQgPyAxMDUgOiAwO1xuICAgIGNvbnN0IHNob2NrR292ID1cbiAgICAgIChoaEdvdldpcmVkID8gNjUgOiAwKSArIChiaXpHb3ZXaXJlZCA/IDg1IDogMCk7XG4gICAgY29uc3QgZ292SW5qZWN0aW9uID0gYmFzZUdvdlRyYW5zZmVycyArIGJhc2VHb3ZQdXJjaGFzZXMgKyAodGhpcy5zaG9ja3MuZ292U3BlbmRpbmcgPyBzaG9ja0dvdiA6IDApO1xuXG4gICAgLy8gS2V5bmVzaWFuLXN0eWxlIG11bHRpcGxpZXI6IDEgLyAobGVha2FnZSBmYWN0b3IpXG4gICAgY29uc3QgbGVha2FnZURlbm9tID0gTWF0aC5tYXgoMC4zMiwgZWZmZWN0aXZlVGF4TGVhayArIGVmZmVjdGl2ZVNhdmluZ3NMZWFrICsgMC4yNik7XG4gICAgY29uc3QgbXVsdGlwbGllciA9IE1hdGgubWluKDIuNDUsIDAuNzIgLyBsZWFrYWdlRGVub20pO1xuXG4gICAgY29uc3QgYXV0b25vbW91c0RlbWFuZCA9XG4gICAgICBiYXNlQ29uc3VtcHRpb25EZW1hbmQgKyBiYXNlSW52ZXN0bWVudCArIHNob2NrSW52ZXN0bWVudCArIGdvdkluamVjdGlvbjtcblxuICAgIC8vIFRhcmdldCBHRFBcbiAgICBsZXQgcmF3VGFyZ2V0R2RwID0gYXV0b25vbW91c0RlbWFuZCAqIG11bHRpcGxpZXI7XG4gICAgaWYgKCFjb3JlV2lyZWQpIHtcbiAgICAgIHJhd1RhcmdldEdkcCAqPSAwLjM1O1xuICAgIH1cbiAgICB0aGlzLnRhcmdldEdkcCA9IE1hdGgubWF4KDE4MCwgTWF0aC5taW4oMTk1MCwgcmF3VGFyZ2V0R2RwKSk7XG5cbiAgICAvLyBTbW9vdGhseSBhcHByb2FjaCB0YXJnZXQgR0RQXG4gICAgY29uc3QgcHJldkdkcCA9IHRoaXMuZ2RwO1xuICAgIGNvbnN0IHJhdGUgPSAyLjQ7XG4gICAgdGhpcy5nZHAgKz0gKHRoaXMudGFyZ2V0R2RwIC0gdGhpcy5nZHApICogKDEgLSBNYXRoLmV4cCgtcmF0ZSAqIGNsYW1wZWREdCkpO1xuXG4gICAgY29uc3QgZGVsdGFQZXJTZWMgPSBjbGFtcGVkRHQgPiAwLjAwMDEgPyAodGhpcy5nZHAgLSBwcmV2R2RwKSAvIGNsYW1wZWREdCA6IDA7XG4gICAgaWYgKGRlbHRhUGVyU2VjID4gOCB8fCAodGhpcy5nZHAgPiAxMTYwICYmICF0aGlzLnNob2Nrcy5oaWdoU2F2aW5ncykpIHtcbiAgICAgIHRoaXMuZ2RwVHJlbmQgPSAnZXhwYW5kaW5nJztcbiAgICB9IGVsc2UgaWYgKGRlbHRhUGVyU2VjIDwgLTggfHwgdGhpcy5nZHAgPCA4NDAgfHwgdGhpcy5zaG9ja3MuaGlnaFNhdmluZ3MpIHtcbiAgICAgIHRoaXMuZ2RwVHJlbmQgPSAnY29udHJhY3RpbmcnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmdkcFRyZW5kID0gJ3N0ZWFkeSc7XG4gICAgfVxuXG4gICAgLy8gRGVyaXZlZCBzZWN0b3IgbWV0cmljc1xuICAgIGNvbnN0IGRpc3Bvc2FibGVJbmNvbWUgPSB0aGlzLmdkcCAqICgxIC0gZWZmZWN0aXZlVGF4TGVhayk7XG4gICAgY29uc3QgdGFyZ2V0SG91c2Vob2xkSW5jb21lID1cbiAgICAgIGRpc3Bvc2FibGVJbmNvbWUgKyAoaGhHb3ZXaXJlZCA/ICh0aGlzLnNob2Nrcy5nb3ZTcGVuZGluZyA/IDE0MCA6IDY1KSA6IDApO1xuICAgIGNvbnN0IGNvbnN1bWVyU3BlbmRpbmcgPSBjb3JlV2lyZWQgPyBkaXNwb3NhYmxlSW5jb21lICogKDEgLSBlZmZlY3RpdmVTYXZpbmdzTGVhaykgOiA4MDtcbiAgICBjb25zdCB0YXJnZXRCdXNpbmVzc1JldmVudWUgPVxuICAgICAgY29uc3VtZXJTcGVuZGluZyArXG4gICAgICBiYXNlSW52ZXN0bWVudCArXG4gICAgICBzaG9ja0ludmVzdG1lbnQgK1xuICAgICAgKGJpekdvdldpcmVkID8gYmFzZUdvdlB1cmNoYXNlcyArICh0aGlzLnNob2Nrcy5nb3ZTcGVuZGluZyA/IDg1IDogMCkgOiAwKTtcblxuICAgIGNvbnN0IHNhdmluZ3NJbmZsb3cgPSBoaEJhbmtXaXJlZCA/IGRpc3Bvc2FibGVJbmNvbWUgKiBzYXZpbmdzUmF0ZSA6IDIwO1xuICAgIGNvbnN0IGxvYW5PdXRmbG93ID0gYmFua0JpeldpcmVkID8gYmFzZUludmVzdG1lbnQgKyBzaG9ja0ludmVzdG1lbnQgOiAwO1xuICAgIGNvbnN0IHRhcmdldEJhbmtSZXNlcnZlcyA9IE1hdGgubWF4KFxuICAgICAgNDAsXG4gICAgICBNYXRoLm1pbig3MjAsIDEyMCArIChzYXZpbmdzSW5mbG93IC0gbG9hbk91dGZsb3cgKiAwLjU1KSAqIDEuNDUpXG4gICAgKTtcblxuICAgIGNvbnN0IHRheFJldmVudWUgPSB0aGlzLmdkcCAqIGVmZmVjdGl2ZVRheExlYWs7XG4gICAgY29uc3QgdGFyZ2V0R292QnVkZ2V0ID0gdGF4UmV2ZW51ZSAtIGdvdkluamVjdGlvbiAqIDAuODU7XG5cbiAgICBjb25zdCBzbW9vdGggPSAxIC0gTWF0aC5leHAoLTMuMCAqIGNsYW1wZWREdCk7XG4gICAgdGhpcy5ob3VzZWhvbGRJbmNvbWUgKz0gKHRhcmdldEhvdXNlaG9sZEluY29tZSAtIHRoaXMuaG91c2Vob2xkSW5jb21lKSAqIHNtb290aDtcbiAgICB0aGlzLmJ1c2luZXNzUmV2ZW51ZSArPSAodGFyZ2V0QnVzaW5lc3NSZXZlbnVlIC0gdGhpcy5idXNpbmVzc1JldmVudWUpICogc21vb3RoO1xuICAgIHRoaXMuYmFua1Jlc2VydmVzICs9ICh0YXJnZXRCYW5rUmVzZXJ2ZXMgLSB0aGlzLmJhbmtSZXNlcnZlcykgKiBzbW9vdGg7XG4gICAgdGhpcy5nb3ZCdWRnZXQgKz0gKHRhcmdldEdvdkJ1ZGdldCAtIHRoaXMuZ292QnVkZ2V0KSAqIHNtb290aDtcblxuICAgIC8vIE1vbmV5IHZlbG9jaXR5IGRyaXZlcyBwaXBlbGluZSBwdWxzZSBzcGVlZCAmIHZpc3VhbCBpbnRlbnNpdHlcbiAgICBjb25zdCB0YXJnZXRWZWxvY2l0eSA9IGNvcmVXaXJlZFxuICAgICAgPyBNYXRoLm1heCgwLjQyLCBNYXRoLm1pbigyLjE1LCAodGhpcy5nZHAgLyA5ODApICogKHRoaXMuc2hvY2tzLmhpZ2hTYXZpbmdzID8gMC43MiA6IDEuMCkpKVxuICAgICAgOiAwLjI1O1xuICAgIHRoaXMubW9uZXlWZWxvY2l0eSArPSAodGFyZ2V0VmVsb2NpdHkgLSB0aGlzLm1vbmV5VmVsb2NpdHkpICogc21vb3RoO1xuXG4gICAgLy8gU3BhcmtsaW5lIHNhbXBsaW5nIGV2ZXJ5IDAuMzVzXG4gICAgdGhpcy5oaXN0b3J5VGltZXIgKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmhpc3RvcnlUaW1lciA+PSAwLjM1KSB7XG4gICAgICB0aGlzLmhpc3RvcnlUaW1lciAtPSAwLjM1O1xuICAgICAgdGhpcy5nZHBIaXN0b3J5LnB1c2goTWF0aC5yb3VuZCh0aGlzLmdkcCkpO1xuICAgICAgaWYgKHRoaXMuZ2RwSGlzdG9yeS5sZW5ndGggPiA0Mikge1xuICAgICAgICB0aGlzLmdkcEhpc3Rvcnkuc2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZE1hbmFnZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3R3aW4tbG9vcC1lY29ub215LW11dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNzAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdG93bi5tcDMnLFxuICAgICAgd2lyZVN0YXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF93aXJlX3N0YXJ0LndhdicsXG4gICAgICB3aXJlQ29ubmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfd2lyZV9jb25uZWN0LndhdicsXG4gICAgICB3aXJlRGlzY29ubmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfd2lyZV9kaXNjb25uZWN0LndhdicsXG4gICAgICBjb2luOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb2luLndhdicsXG4gICAgICB2YW46ICdhc3NldHMvYXVkaW8vc2Z4X3Zhbi53YXYnLFxuICAgICAgc2hvY2tCb29zdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2hvY2tfYm9vc3Qud2F2JyxcbiAgICAgIHNob2NrTGVhazogJ2Fzc2V0cy9hdWRpby9zZnhfc2hvY2tfbGVhay53YXYnLFxuICAgICAgcmVzZXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3Jlc2V0LndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChcbiAgICBrZXk6XG4gICAgICB8ICd3aXJlU3RhcnQnXG4gICAgICB8ICd3aXJlQ29ubmVjdCdcbiAgICAgIHwgJ3dpcmVEaXNjb25uZWN0J1xuICAgICAgfCAnY29pbidcbiAgICAgIHwgJ3ZhbidcbiAgICAgIHwgJ3Nob2NrQm9vc3QnXG4gICAgICB8ICdzaG9ja0xlYWsnXG4gICAgICB8ICdyZXNldCcsXG4gICAgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH1cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEVjb25vbXlTaW0sIGZpbmRMaW5rSWQgfSBmcm9tICcuLi9zaW0vZWNvbm9teSc7XG5pbXBvcnQgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZCc7XG5pbXBvcnQgeyBFY29ub215U25hcHNob3QsIExpbmtJZCwgTm9kZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgVmVjMiB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTm9kZUNvbmZpZyB7XG4gIGlkOiBOb2RlSWQ7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIHRleHR1cmU6IHN0cmluZztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG4gIGFjY2VudENvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG93VG9rZW4ge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdDogbnVtYmVyOyAvLyAwLi4xIHByb2dyZXNzIGFsb25nIHBhdGhcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCcmFuY2hDb2luIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxpbmtJZDogTGlua0lkO1xuICB0OiBudW1iZXI7XG4gIGRpcjogMSB8IC0xO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbn1cblxuY29uc3QgV09STERfVyA9IDEyODA7XG5jb25zdCBXT1JMRF9IID0gNzIwO1xuXG5jb25zdCBOT0RFX0NPTkZJR1M6IE5vZGVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnaG91c2Vob2xkcycsXG4gICAgbGFiZWw6ICdIT1VTRUhPTERTJyxcbiAgICB0ZXh0dXJlOiAnbm9kZV9ob3VzZWhvbGRzJyxcbiAgICB4OiAyNDAsXG4gICAgeTogMzY1LFxuICAgIHNjYWxlOiAwLjQzLFxuICAgIGFjY2VudENvbG9yOiAweGUwNWE0NyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnVzaW5lc3NlcycsXG4gICAgbGFiZWw6ICdCVVNJTkVTU0VTJyxcbiAgICB0ZXh0dXJlOiAnbm9kZV9idXNpbmVzc2VzJyxcbiAgICB4OiAxMDQwLFxuICAgIHk6IDM2NSxcbiAgICBzY2FsZTogMC40MyxcbiAgICBhY2NlbnRDb2xvcjogMHgwZWE1ZTksXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dvdmVybm1lbnQnLFxuICAgIGxhYmVsOiAnTE9DQUwgR09WJyxcbiAgICB0ZXh0dXJlOiAnbm9kZV9nb3Zlcm5tZW50JyxcbiAgICB4OiA1MjUsXG4gICAgeTogMzE1LFxuICAgIHNjYWxlOiAwLjM3LFxuICAgIGFjY2VudENvbG9yOiAweDYzNjZmMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFua3MnLFxuICAgIGxhYmVsOiAnQkFOS1MnLFxuICAgIHRleHR1cmU6ICdub2RlX2JhbmtzJyxcbiAgICB4OiA3NTUsXG4gICAgeTogNDEyLFxuICAgIHNjYWxlOiAwLjM3LFxuICAgIGFjY2VudENvbG9yOiAweGY1OWUwYixcbiAgfSxcbl07XG5cbmZ1bmN0aW9uIGV2YWxRdWFkKHAwOiBWZWMyLCBwMTogVmVjMiwgcDI6IFZlYzIsIHQ6IG51bWJlcik6IFZlYzIge1xuICBjb25zdCBtdCA9IDEgLSB0O1xuICByZXR1cm4ge1xuICAgIHg6IG10ICogbXQgKiBwMC54ICsgMiAqIG10ICogdCAqIHAxLnggKyB0ICogdCAqIHAyLngsXG4gICAgeTogbXQgKiBtdCAqIHAwLnkgKyAyICogbXQgKiB0ICogcDEueSArIHQgKiB0ICogcDIueSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gZXZhbFF1YWRUYW5nZW50KHAwOiBWZWMyLCBwMTogVmVjMiwgcDI6IFZlYzIsIHQ6IG51bWJlcik6IFZlYzIge1xuICBjb25zdCBtdCA9IDEgLSB0O1xuICByZXR1cm4ge1xuICAgIHg6IDIgKiBtdCAqIChwMS54IC0gcDAueCkgKyAyICogdCAqIChwMi54IC0gcDEueCksXG4gICAgeTogMiAqIG10ICogKHAxLnkgLSBwMC55KSArIDIgKiB0ICogKHAyLnkgLSBwMS55KSxcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIFRvd25TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgZWNvbm9teSE6IEVjb25vbXlTaW07XG4gIHByaXZhdGUgc291bmRNZ3IhOiBTb3VuZE1hbmFnZXI7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBpcGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHJhZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIG5vZGVTcHJpdGVzOiBSZWNvcmQ8Tm9kZUlkLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0ge30gYXMgUmVjb3JkPFxuICAgIE5vZGVJZCxcbiAgICBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VcbiAgPjtcbiAgcHJpdmF0ZSBub2RlQmFzZVNjYWxlczogUmVjb3JkPE5vZGVJZCwgbnVtYmVyPiA9IHt9IGFzIFJlY29yZDxOb2RlSWQsIG51bWJlcj47XG4gIHByaXZhdGUgbm9kZVZhbHVlVGV4dHM6IFJlY29yZDxOb2RlSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IHt9IGFzIFJlY29yZDxcbiAgICBOb2RlSWQsXG4gICAgUGhhc2VyLkdhbWVPYmplY3RzLlRleHRcbiAgPjtcblxuICBwcml2YXRlIGJhbmtDb2luU3RhY2s6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgdmFuczogRmxvd1Rva2VuW10gPSBbXTtcbiAgcHJpdmF0ZSBtYWluQ29pbnM6IEZsb3dUb2tlbltdID0gW107XG4gIHByaXZhdGUgYnJhbmNoQ29pbnM6IEJyYW5jaENvaW5bXSA9IFtdO1xuXG4gIHByaXZhdGUgd2lyZVByb21wdEJhZGdlITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBob3ZlclRvb2x0aXAhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBXaXJpbmcgaW50ZXJhY3Rpb24gc3RhdGVcbiAgcHJpdmF0ZSBkcmFnU291cmNlOiBOb2RlSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZE5vZGU6IE5vZGVJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvdmVyTm9kZTogTm9kZUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1dvcmxkUG9zOiBWZWMyID0geyB4OiA2NDAsIHk6IDM2MCB9O1xuICBwcml2YXRlIGlzRHJhZ2dpbmdXaXJlID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0UG9zOiBWZWMyID0geyB4OiAwLCB5OiAwIH07XG5cbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwbGF5aW5nID0gZmFsc2U7XG4gIHByaXZhdGUgc25hcHNob3QhOiBFY29ub215U25hcHNob3Q7XG5cbiAgLy8gQ3VydmVkIHBhdGggZGVmaW5pdGlvbnMgZm9yIG91dGVyIChwaHlzaWNhbCkgYW5kIGlubmVyIChtb25leSkgbG9vcHNcbiAgcHJpdmF0ZSBvdXRlclBhdGghOiBQaGFzZXIuQ3VydmVzLlBhdGg7XG4gIHByaXZhdGUgaW5uZXJQYXRoITogUGhhc2VyLkN1cnZlcy5QYXRoO1xuXG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE9uRWNvblVwZGF0ZT86IChzbmFwOiBFY29ub215U25hcHNob3QpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPbkxpbmtDaGFuZ2VkPzogKGV2OiB7IGxpbmtJZDogTGlua0lkOyBjb25uZWN0ZWQ6IGJvb2xlYW4gfSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE9uU2hvY2tDaGFuZ2VkPzogKGV2OiB7IHNob2NrOiBzdHJpbmc7IGFjdGl2ZTogYm9vbGVhbiB9KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnVG93blNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kU3lzdGVtcyhlY29ub215OiBFY29ub215U2ltLCBzb3VuZE1ncjogU291bmRNYW5hZ2VyKTogdm9pZCB7XG4gICAgdGhpcy5lY29ub215ID0gZWNvbm9teTtcbiAgICB0aGlzLnNvdW5kTWdyID0gc291bmRNZ3I7XG4gIH1cblxuICBwdWJsaWMgc2V0UGxheWluZyhhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlpbmcgPSBhY3RpdmU7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Rvd25fbWVhZG93JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy90b3duX21lYWRvdy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vZGVfaG91c2Vob2xkcycsICdhc3NldHMvc3ByaXRlcy9ub2RlX2hvdXNlaG9sZHMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdub2RlX2J1c2luZXNzZXMnLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9idXNpbmVzc2VzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9iYW5rcycsICdhc3NldHMvc3ByaXRlcy9ub2RlX2JhbmtzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbm9kZV9nb3Zlcm5tZW50JywgJ2Fzc2V0cy9zcHJpdGVzL25vZGVfZ292ZXJubWVudC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hcmtldF9wcm9kdWN0JywgJ2Fzc2V0cy9zcHJpdGVzL21hcmtldF9wcm9kdWN0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWFya2V0X2ZhY3RvcicsICdhc3NldHMvc3ByaXRlcy9tYXJrZXRfZmFjdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmFuX2RlbGl2ZXJ5JywgJ2Fzc2V0cy9zcHJpdGVzL3Zhbl9kZWxpdmVyeS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvaW5fZ29sZCcsICdhc3NldHMvc3ByaXRlcy9jb2luX2dvbGQucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gc3RhdGUgc2FmZWx5XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmRyYWdTb3VyY2UgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyTm9kZSA9IG51bGw7XG4gICAgdGhpcy5pc0RyYWdnaW5nV2lyZSA9IGZhbHNlO1xuICAgIHRoaXMuYmFua0NvaW5TdGFjayA9IFtdO1xuICAgIHRoaXMudmFucyA9IFtdO1xuICAgIHRoaXMubWFpbkNvaW5zID0gW107XG4gICAgdGhpcy5icmFuY2hDb2lucyA9IFtdO1xuICAgIHRoaXMuc25hcHNob3QgPSB0aGlzLmVjb25vbXkuZ2V0U25hcHNob3QoKTtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgbWVhZG93XG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoV09STERfVyAvIDIsIFdPUkxEX0ggLyAyLCAndG93bl9tZWFkb3cnKS5zZXREZXB0aCgwKTtcbiAgICAvLyBDb3ZlciB2aXJ0dWFsIHdvcmxkIGdlbmVyb3VzbHkgc28gYW55IGFzcGVjdCByYXRpbyBzZWVzIG1lYWRvd1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCgoV09STERfVyAqIDEuNDUpIC8gdGhpcy5iZ0ltYWdlLndpZHRoLCAoV09STERfSCAqIDEuNDUpIC8gdGhpcy5iZ0ltYWdlLmhlaWdodCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gMi4gQnVpbGQgdHdpbiBjaXJjdWxhciBmbG93IHBhdGhzXG4gICAgdGhpcy5idWlsZExvb3BQYXRocygpO1xuXG4gICAgLy8gMy4gR3JhcGhpY3MgbGF5ZXJzXG4gICAgdGhpcy5waXBlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTQpO1xuICAgIHRoaXMuZHJhZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNDUpO1xuXG4gICAgLy8gNC4gTWFya2V0IEp1bmN0aW9uIEtpb3NrcyAoVG9wID0gRmFjdG9yIE1hcmtldCwgQm90dG9tID0gUHJvZHVjdCBNYXJrZXQpXG4gICAgdGhpcy5jcmVhdGVNYXJrZXRLaW9zayg2NDAsIDE2MiwgJ21hcmtldF9mYWN0b3InLCAnRkFDVE9SIE1BUktFVCcsICdMYWJvciBcdTIxQkIgIFx1MjAyMiAgV2FnZXMgXHUyMUJBJywgMHgwMjg0YzcpO1xuICAgIHRoaXMuY3JlYXRlTWFya2V0S2lvc2soNjQwLCA1NjYsICdtYXJrZXRfcHJvZHVjdCcsICdQUk9EVUNUIE1BUktFVCcsICdHb29kcyBcdTIxQkIgIFx1MjAyMiAgU3BlbmRpbmcgXHUyMUJBJywgMHhkOTc3MDYpO1xuXG4gICAgLy8gNS4gRm91ciBXaXJlYWJsZSBUb3duIE5vZGVzXG4gICAgZm9yIChjb25zdCBjZmcgb2YgTk9ERV9DT05GSUdTKSB7XG4gICAgICB0aGlzLmNyZWF0ZVRvd25Ob2RlKGNmZyk7XG4gICAgfVxuXG4gICAgLy8gNi4gQmFuayBSZXNlcnZlIFBvb2xpbmcgR29sZCBDb2luIFN0YWNrICh2aXN1YWxpemVzIHNhdmluZ3MgbGVha2FnZSEpXG4gICAgdGhpcy5jcmVhdGVCYW5rUmVzZXJ2ZVZpc3VhbCgpO1xuXG4gICAgLy8gNy4gQW5pbWF0ZWQgRGVsaXZlcnkgVmFucyAoQ0xPQ0tXSVNFIG9uIG91dGVyIGxvb3ApXG4gICAgY29uc3QgdmFuQ291bnQgPSA1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmFuQ291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDY0MCwgMzYwLCAndmFuX2RlbGl2ZXJ5JylcbiAgICAgICAgLnNldFNjYWxlKDAuMjEpXG4gICAgICAgIC5zZXREZXB0aCgyNCk7XG4gICAgICB0aGlzLnZhbnMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgdDogaSAvIHZhbkNvdW50LFxuICAgICAgICBiYXNlU2NhbGU6IDAuMjEsXG4gICAgICAgIHBoYXNlOiBpICogMS4zLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gOC4gQW5pbWF0ZWQgR29sZCBDb2luIFB1bHNlcyAoQ09VTlRFUi1DTE9DS1dJU0Ugb24gaW5uZXIgbG9vcClcbiAgICBjb25zdCBjb2luQ291bnQgPSA4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29pbkNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSg2NDAsIDM2MCwgJ2NvaW5fZ29sZCcpXG4gICAgICAgIC5zZXRTY2FsZSgwLjExNSlcbiAgICAgICAgLnNldERlcHRoKDIzKTtcbiAgICAgIHRoaXMubWFpbkNvaW5zLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHQ6IGkgLyBjb2luQ291bnQsXG4gICAgICAgIGJhc2VTY2FsZTogMC4xMTUsXG4gICAgICAgIHBoYXNlOiBpICogMC45LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gOS4gQnJhbmNoIENvbmR1aXQgR29sZCBDb2lucyAoVGF4ZXMsIFRyYW5zZmVycywgU2F2aW5ncywgSW52ZXN0bWVudCBMb2FucylcbiAgICBjb25zdCBicmFuY2hJZHM6IExpbmtJZFtdID0gW1xuICAgICAgJ2hvdXNlaG9sZHMtZ292ZXJubWVudCcsXG4gICAgICAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JyxcbiAgICAgICdob3VzZWhvbGRzLWJhbmtzJyxcbiAgICAgICdiYW5rcy1idXNpbmVzc2VzJyxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgbGlua0lkIG9mIGJyYW5jaElkcykge1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAyOyBrKyspIHtcbiAgICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoNjQwLCAzNjAsICdjb2luX2dvbGQnKVxuICAgICAgICAgIC5zZXRTY2FsZSgwLjA5NSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjIpO1xuICAgICAgICB0aGlzLmJyYW5jaENvaW5zLnB1c2goe1xuICAgICAgICAgIHNwcml0ZSxcbiAgICAgICAgICBsaW5rSWQsXG4gICAgICAgICAgdDogayAqIDAuNSxcbiAgICAgICAgICBkaXI6IGsgPT09IDAgPyAxIDogLTEsXG4gICAgICAgICAgYmFzZVNjYWxlOiAwLjA5NSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMTAuIEZsb2F0aW5nIFwiRHJhZyB0byBXaXJlIVwiIHByb21wdCBvdmVyIHRoZSBpbml0aWFsbHkgdW53aXJlZCBCYW5rcyAtPiBCdXNpbmVzc2VzIGxpbmtcbiAgICB0aGlzLmNyZWF0ZVdpcmVQcm9tcHRCYWRnZSgpO1xuXG4gICAgLy8gMTEuIEhvdmVyIC8gRHJhZyBBY3Rpb24gVG9vbHRpcFxuICAgIHRoaXMuaG92ZXJUb29sdGlwID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDY0MCwgMzYwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY5ZWInLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDU5LCAzOCwgMjQsIDAuOTIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiAxMCwgeTogNSB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxLjMpXG4gICAgICAuc2V0RGVwdGgoNjApXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyAxMi4gUG9pbnRlciBsaXN0ZW5lcnMgZm9yIGNsaWNrLWFuZC1kcmFnIHdpcmluZ1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBjb25zdCB3b3JsZFB0ID0gdGhpcy5jYW1lcmFzLm1haW4uZ2V0V29ybGRQb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmRyYWdXb3JsZFBvcyA9IHsgeDogd29ybGRQdC54LCB5OiB3b3JsZFB0LnkgfTtcblxuICAgICAgaWYgKHRoaXMuZHJhZ1NvdXJjZSAmJiAhdGhpcy5pc0RyYWdnaW5nV2lyZSkge1xuICAgICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihcbiAgICAgICAgICB0aGlzLmRyYWdTdGFydFBvcy54LFxuICAgICAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9zLnksXG4gICAgICAgICAgd29ybGRQdC54LFxuICAgICAgICAgIHdvcmxkUHQueVxuICAgICAgICApO1xuICAgICAgICBpZiAoZGlzdCA+IDE0KSB7XG4gICAgICAgICAgdGhpcy5pc0RyYWdnaW5nV2lyZSA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5ob3Zlck5vZGUgPSB0aGlzLmZpbmROb2RlQXQod29ybGRQdC54LCB3b3JsZFB0LnkpO1xuICAgICAgdGhpcy51cGRhdGVIb3ZlclRvb2x0aXAoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdTb3VyY2UpIHJldHVybjtcbiAgICAgIGNvbnN0IHdvcmxkUHQgPSB0aGlzLmNhbWVyYXMubWFpbi5nZXRXb3JsZFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZmluZE5vZGVBdCh3b3JsZFB0LngsIHdvcmxkUHQueSk7XG5cbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdXaXJlKSB7XG4gICAgICAgIGlmICh0YXJnZXQgJiYgdGFyZ2V0ICE9PSB0aGlzLmRyYWdTb3VyY2UpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlV2lyZUFjdGlvbih0aGlzLmRyYWdTb3VyY2UsIHRhcmdldCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gVGFwLXRvLXNlbGVjdCBmYWxsYmFjayAoZ3JlYXQgZm9yIHRvdWNoIC8gbW9iaWxlKVxuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZE5vZGUgJiYgdGFyZ2V0ICYmIHRhcmdldCAhPT0gdGhpcy5zZWxlY3RlZE5vZGUpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlV2lyZUFjdGlvbih0aGlzLnNlbGVjdGVkTm9kZSwgdGFyZ2V0KTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgICAgIH0gZWxzZSBpZiAodGFyZ2V0KSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPSB0aGlzLnNlbGVjdGVkTm9kZSA9PT0gdGFyZ2V0ID8gbnVsbCA6IHRhcmdldDtcbiAgICAgICAgICBpZiAodGhpcy5zZWxlY3RlZE5vZGUpIHtcbiAgICAgICAgICAgIHRoaXMuc291bmRNZ3IucGxheVNmeCgnd2lyZVN0YXJ0JywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmRyYWdTb3VyY2UgPSBudWxsO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nV2lyZSA9IGZhbHNlO1xuICAgICAgdGhpcy51cGRhdGVIb3ZlclRvb2x0aXAoKTtcbiAgICB9KTtcblxuICAgIC8vIDEzLiBTdWJzY3JpYmUgdG8gRWNvbm9teVNpbSBldmVudHNcbiAgICB0aGlzLmJvdW5kT25FY29uVXBkYXRlID0gKHNuYXA6IEVjb25vbXlTbmFwc2hvdCkgPT4ge1xuICAgICAgdGhpcy5zbmFwc2hvdCA9IHNuYXA7XG4gICAgICB0aGlzLnJlZnJlc2hOb2RlUmVhZG91dHMoKTtcbiAgICB9O1xuICAgIHRoaXMuYm91bmRPbkxpbmtDaGFuZ2VkID0gKHsgbGlua0lkLCBjb25uZWN0ZWQgfSkgPT4ge1xuICAgICAgdGhpcy5zcGF3bkxpbmtCdXJzdChsaW5rSWQsIGNvbm5lY3RlZCk7XG4gICAgfTtcbiAgICB0aGlzLmJvdW5kT25TaG9ja0NoYW5nZWQgPSAoeyBzaG9jaywgYWN0aXZlIH0pID0+IHtcbiAgICAgIHRoaXMuc3Bhd25TaG9ja1B1bHNlKHNob2NrLCBhY3RpdmUpO1xuICAgIH07XG5cbiAgICB0aGlzLmVjb25vbXkub24oJ3VwZGF0ZScsIHRoaXMuYm91bmRPbkVjb25VcGRhdGUpO1xuICAgIHRoaXMuZWNvbm9teS5vbignbGlua0NoYW5nZWQnLCB0aGlzLmJvdW5kT25MaW5rQ2hhbmdlZCk7XG4gICAgdGhpcy5lY29ub215Lm9uKCdzaG9ja0NoYW5nZWQnLCB0aGlzLmJvdW5kT25TaG9ja0NoYW5nZWQpO1xuXG4gICAgLy8gMTQuIFJlc3BvbnNpdmUgdmlld3BvcnQgbGF5b3V0IChjYWxsIGltbWVkaWF0ZWx5ICsgb24gcmVzaXplKVxuICAgIHRoaXMuYm91bmRPblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVDYW1lcmFMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kT25SZXNpemUpO1xuICAgIHRoaXMudXBkYXRlQ2FtZXJhTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIENsZWFudXAgb24gc2NlbmUgc2h1dGRvd25cbiAgICB0aGlzLmV2ZW50cy5vbmNlKFBoYXNlci5TY2VuZXMuRXZlbnRzLlNIVVRET1dOLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ib3VuZE9uUmVzaXplKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kT25FY29uVXBkYXRlKSB0aGlzLmVjb25vbXkub2ZmKCd1cGRhdGUnLCB0aGlzLmJvdW5kT25FY29uVXBkYXRlKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kT25MaW5rQ2hhbmdlZCkgdGhpcy5lY29ub215Lm9mZignbGlua0NoYW5nZWQnLCB0aGlzLmJvdW5kT25MaW5rQ2hhbmdlZCk7XG4gICAgICBpZiAodGhpcy5ib3VuZE9uU2hvY2tDaGFuZ2VkKSB0aGlzLmVjb25vbXkub2ZmKCdzaG9ja0NoYW5nZWQnLCB0aGlzLmJvdW5kT25TaG9ja0NoYW5nZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWZyZXNoTm9kZVJlYWRvdXRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkTG9vcFBhdGhzKCk6IHZvaWQge1xuICAgIC8vIE91dGVyIGxvb3A6IFBoeXNpY2FsIFJlc291cmNlcyAoQ0xPQ0tXSVNFOiBMZWZ0IC0+IFRvcCAtPiBSaWdodCAtPiBCb3R0b20gLT4gTGVmdClcbiAgICB0aGlzLm91dGVyUGF0aCA9IG5ldyBQaGFzZXIuQ3VydmVzLlBhdGgoMjE1LCAzNjUpO1xuICAgIHRoaXMub3V0ZXJQYXRoLmN1YmljQmV6aWVyVG8oNjQwLCAxNDIsIDIxNSwgMTkwLCA0MjAsIDE0Mik7XG4gICAgdGhpcy5vdXRlclBhdGguY3ViaWNCZXppZXJUbygxMDY1LCAzNjUsIDg2MCwgMTQyLCAxMDY1LCAxOTApO1xuICAgIHRoaXMub3V0ZXJQYXRoLmN1YmljQmV6aWVyVG8oNjQwLCA1ODgsIDEwNjUsIDU0MCwgODYwLCA1ODgpO1xuICAgIHRoaXMub3V0ZXJQYXRoLmN1YmljQmV6aWVyVG8oMjE1LCAzNjUsIDQyMCwgNTg4LCAyMTUsIDU0MCk7XG5cbiAgICAvLyBJbm5lciBsb29wOiBNb25leSBQaXBlbGluZSAoQ09VTlRFUi1DTE9DS1dJU0Ugd2hlbiB0cmF2ZXJzZWQgMSAtPiAwLCBvciBkZWZpbmVkIENDVyBkaXJlY3RseSlcbiAgICAvLyBEZWZpbmUgZGlyZWN0bHkgQ09VTlRFUi1DTE9DS1dJU0U6IExlZnQgLT4gQm90dG9tIC0+IFJpZ2h0IC0+IFRvcCAtPiBMZWZ0XG4gICAgdGhpcy5pbm5lclBhdGggPSBuZXcgUGhhc2VyLkN1cnZlcy5QYXRoKDI2NSwgMzY1KTtcbiAgICB0aGlzLmlubmVyUGF0aC5jdWJpY0JlemllclRvKDY0MCwgNTQyLCAyNjUsIDUwNSwgNDQ1LCA1NDIpO1xuICAgIHRoaXMuaW5uZXJQYXRoLmN1YmljQmV6aWVyVG8oMTAxNSwgMzY1LCA4MzUsIDU0MiwgMTAxNSwgNTA1KTtcbiAgICB0aGlzLmlubmVyUGF0aC5jdWJpY0JlemllclRvKDY0MCwgMTg4LCAxMDE1LCAyMjUsIDgzNSwgMTg4KTtcbiAgICB0aGlzLmlubmVyUGF0aC5jdWJpY0JlemllclRvKDI2NSwgMzY1LCA0NDUsIDE4OCwgMjY1LCAyMjUpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVNYXJrZXRLaW9zayhcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHRleHR1cmU6IHN0cmluZyxcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIHN1YnRpdGxlOiBzdHJpbmcsXG4gICAgYmFkZ2VDb2xvcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksIHRleHR1cmUpLnNldFNjYWxlKDAuMzcpLnNldERlcHRoKDI2KTtcbiAgICAvLyBTdWJ0bGUgaWRsZSBmbG9hdCBzaGFkb3dcbiAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZFxuICAgICAgLmVsbGlwc2UoeCwgeSArIDM2LCA4NiwgMzAsIDB4MmMxYjBlLCAwLjIyKVxuICAgICAgLnNldERlcHRoKDE4KTtcbiAgICB2b2lkIHNoYWRvdztcbiAgICB2b2lkIHNwcml0ZTtcblxuICAgIGNvbnN0IHBpbGxZID0geSA8IDM2MCA/IHkgLSA0NiA6IHkgKyA0ODtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgcGlsbFkpLnNldERlcHRoKDMyKTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmOWViLCAwLjk0KTtcbiAgICBiZy5saW5lU3R5bGUoMi4yLCAweDNiMjYxOCwgMSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC05NiwgLTIwLCAxOTIsIDQwLCAxMSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTk2LCAtMjAsIDE5MiwgNDAsIDExKTtcbiAgICBiZy5maWxsU3R5bGUoYmFkZ2VDb2xvciwgMSk7XG4gICAgYmcuZmlsbENpcmNsZSgtODIsIC03LCA0LjUpO1xuXG4gICAgY29uc3QgdDEgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoNCwgLTgsIHRpdGxlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzLjVweCcsXG4gICAgICAgIGNvbG9yOiAnIzNiMjYxOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCB0MiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA5LCBzdWJ0aXRsZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyM2ZTRlMzcnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbYmcsIHQxLCB0Ml0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVUb3duTm9kZShjZmc6IE5vZGVDb25maWcpOiB2b2lkIHtcbiAgICAvLyBHcm91bmQgY29udGFjdCBzaGFkb3dcbiAgICB0aGlzLmFkZC5lbGxpcHNlKGNmZy54LCBjZmcueSArIDQ2LCAxNTAsIDU2LCAweDJhMWEwZCwgMC4yMikuc2V0RGVwdGgoMTgpO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShjZmcueCwgY2ZnLnksIGNmZy50ZXh0dXJlKVxuICAgICAgLnNldFNjYWxlKGNmZy5zY2FsZSlcbiAgICAgIC5zZXREZXB0aCgyOClcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLm5vZGVTcHJpdGVzW2NmZy5pZF0gPSBzcHJpdGU7XG4gICAgdGhpcy5ub2RlQmFzZVNjYWxlc1tjZmcuaWRdID0gY2ZnLnNjYWxlO1xuXG4gICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBsYXlpbmcpIHJldHVybjtcbiAgICAgIHRoaXMuc291bmRNZ3IudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IHdvcmxkUHQgPSB0aGlzLmNhbWVyYXMubWFpbi5nZXRXb3JsZFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuZHJhZ1NvdXJjZSA9IGNmZy5pZDtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9zID0geyB4OiB3b3JsZFB0LngsIHk6IHdvcmxkUHQueSB9O1xuICAgICAgdGhpcy5kcmFnV29ybGRQb3MgPSB7IHg6IHdvcmxkUHQueCwgeTogd29ybGRQdC55IH07XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdXaXJlID0gZmFsc2U7XG4gICAgICB0aGlzLnNvdW5kTWdyLnBsYXlTZngoJ3dpcmVTdGFydCcsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuXG4gICAgICAvLyBUYWN0aWxlIGJvdW5jZVxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3ByaXRlLFxuICAgICAgICBzY2FsZTogY2ZnLnNjYWxlICogMS4wOSxcbiAgICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gRGllZ2V0aWMgd29vZGVuLWZyYW1lZCBuYW1lcGxhdGUgYmVsb3cgYnVpbGRpbmdcbiAgICBjb25zdCBsYWJlbFkgPSBjZmcueSArIDc0O1xuICAgIGNvbnN0IHBsYXRlID0gdGhpcy5hZGQuY29udGFpbmVyKGNmZy54LCBsYWJlbFkpLnNldERlcHRoKDM1KTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmOWViLCAwLjk2KTtcbiAgICBiZy5saW5lU3R5bGUoMi40LCAweDNiMjYxOCwgMSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC03NCwgLTIwLCAxNDgsIDQwLCAxMik7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTc0LCAtMjAsIDE0OCwgNDAsIDEyKTtcbiAgICBiZy5maWxsU3R5bGUoY2ZnLmFjY2VudENvbG9yLCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLTc0LCAtMjAsIDgsIDQwLCB7IHRsOiAxMCwgYmw6IDEwLCB0cjogMCwgYnI6IDAgfSk7XG5cbiAgICBjb25zdCBuYW1lVHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDQsIC04LCBjZmcubGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTMuNXB4JyxcbiAgICAgICAgY29sb3I6ICcjM2IyNjE4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IHZhbFR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCg0LCA5LCAnJDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTIuNXB4JyxcbiAgICAgICAgY29sb3I6ICcjNWEzZDI3JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLm5vZGVWYWx1ZVRleHRzW2NmZy5pZF0gPSB2YWxUeHQ7XG4gICAgcGxhdGUuYWRkKFtiZywgbmFtZVR4dCwgdmFsVHh0XSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUJhbmtSZXNlcnZlVmlzdWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhbmtDZmcgPSB0aGlzLmdldE5vZGVDb25maWcoJ2JhbmtzJyk7XG4gICAgLy8gVXAgdG8gMTAgZ2xlYW1pbmcgc3RhY2tlZCBjb2lucyBiZXNpZGUgdGhlIEJhbmsgdGhhdCBzY2FsZSBpbiBhcyBzYXZpbmdzIHBvb2whXG4gICAgY29uc3Qgb2Zmc2V0czogVmVjMltdID0gW1xuICAgICAgeyB4OiA1NCwgeTogMjQgfSxcbiAgICAgIHsgeDogNTQsIHk6IDE0IH0sXG4gICAgICB7IHg6IDU0LCB5OiA0IH0sXG4gICAgICB7IHg6IDU0LCB5OiAtNiB9LFxuICAgICAgeyB4OiA3MCwgeTogMjggfSxcbiAgICAgIHsgeDogNzAsIHk6IDE4IH0sXG4gICAgICB7IHg6IDcwLCB5OiA4IH0sXG4gICAgICB7IHg6IDcwLCB5OiAtMiB9LFxuICAgICAgeyB4OiA2MiwgeTogMzQgfSxcbiAgICAgIHsgeDogNjIsIHk6IDI0IH0sXG4gICAgXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG9mZnNldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNvaW4gPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoYmFua0NmZy54ICsgb2Zmc2V0c1tpXS54LCBiYW5rQ2ZnLnkgKyBvZmZzZXRzW2ldLnksICdjb2luX2dvbGQnKVxuICAgICAgICAuc2V0U2NhbGUoMC4wODUpXG4gICAgICAgIC5zZXREZXB0aCgzMCArIGkgKiAwLjEpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuYmFua0NvaW5TdGFjay5wdXNoKGNvaW4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlV2lyZVByb21wdEJhZGdlKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhbmtzID0gdGhpcy5nZXROb2RlQ29uZmlnKCdiYW5rcycpO1xuICAgIGNvbnN0IGJpeiA9IHRoaXMuZ2V0Tm9kZUNvbmZpZygnYnVzaW5lc3NlcycpO1xuICAgIGNvbnN0IG14ID0gKGJhbmtzLnggKyBiaXoueCkgKiAwLjU7XG4gICAgY29uc3QgbXkgPSAoYmFua3MueSArIGJpei55KSAqIDAuNSArIDM0O1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKG14LCBteSkuc2V0RGVwdGgoMzYpO1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBiZy5maWxsU3R5bGUoMHgzYjI2MTgsIDAuOTIpO1xuICAgIGJnLmxpbmVTdHlsZSgyLCAweGZiYmYyNCwgMSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC03OCwgLTE1LCAxNTYsIDMwLCAxNSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTc4LCAtMTUsIDE1NiwgMzAsIDE1KTtcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnXHUyNkExIERyYWcgdG8gV2lyZSBMb2FucycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmVmM2M3JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2JnLCB0eHRdKTtcbiAgICB0aGlzLndpcmVQcm9tcHRCYWRnZSA9IGNvbnRhaW5lcjtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Tm9kZUNvbmZpZyhpZDogTm9kZUlkKTogTm9kZUNvbmZpZyB7XG4gICAgcmV0dXJuIE5PREVfQ09ORklHUy5maW5kKChjKSA9PiBjLmlkID09PSBpZCkhO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTm9kZUF0KHg6IG51bWJlciwgeTogbnVtYmVyKTogTm9kZUlkIHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBjZmcgb2YgTk9ERV9DT05GSUdTKSB7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4LCB5LCBjZmcueCwgY2ZnLnkpO1xuICAgICAgaWYgKGRpc3QgPD0gOTIpIHJldHVybiBjZmcuaWQ7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVdpcmVBY3Rpb24oZnJvbTogTm9kZUlkLCB0bzogTm9kZUlkKTogdm9pZCB7XG4gICAgY29uc3QgcmVzID0gdGhpcy5lY29ub215LnRvZ2dsZUxpbmtCeU5vZGVzKGZyb20sIHRvKTtcbiAgICBpZiAoIXJlcy5jaGFuZ2VkKSByZXR1cm47XG5cbiAgICBpZiAocmVzLmNvbm5lY3RlZCkge1xuICAgICAgdGhpcy5zb3VuZE1nci5wbGF5U2Z4KCd3aXJlQ29ubmVjdCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kTWdyLnBsYXlTZngoJ3dpcmVEaXNjb25uZWN0JywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICB9XG5cbiAgICAvLyBCb3VuY2UgYm90aCBjb25uZWN0ZWQgYnVpbGRpbmdzXG4gICAgZm9yIChjb25zdCBpZCBvZiBbZnJvbSwgdG9dKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMubm9kZVNwcml0ZXNbaWRdO1xuICAgICAgY29uc3QgYmFzZSA9IHRoaXMubm9kZUJhc2VTY2FsZXNbaWRdO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3AsXG4gICAgICAgIHNjYWxlOiBiYXNlICogMS4xMixcbiAgICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduTGlua0J1cnN0KGxpbmtJZDogTGlua0lkLCBjb25uZWN0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBwdHMgPSB0aGlzLmdldEJyYW5jaENvbnRyb2xQb2ludHMobGlua0lkKTtcbiAgICBjb25zdCBtaWQgPSBwdHMgPyBldmFsUXVhZChwdHMucDAsIHB0cy5jcCwgcHRzLnAyLCAwLjUpIDogeyB4OiA2NDAsIHk6IDM2MCB9O1xuICAgIGNvbnN0IGNvbG9yID0gY29ubmVjdGVkID8gJyMzNGQzOTknIDogJyNmNTllMGInO1xuICAgIGNvbnN0IGxhYmVsID0gY29ubmVjdGVkID8gJ1x1MjZBMSBXSVJFRCEnIDogJ1x1MjcxNiBVTldJUkVEJztcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChtaWQueCwgbWlkLnkgLSAxMCwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjM2IyNjE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDU1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiBtaWQueSAtIDU0LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TaG9ja1B1bHNlKHNob2NrOiBzdHJpbmcsIGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghYWN0aXZlKSByZXR1cm47XG4gICAgbGV0IHRhcmdldE5vZGU6IE5vZGVJZCA9ICdob3VzZWhvbGRzJztcbiAgICBsZXQgbGFiZWwgPSAnK1NQRU5ESU5HISc7XG4gICAgbGV0IGNvbG9yID0gJyMzNGQzOTknO1xuXG4gICAgaWYgKHNob2NrID09PSAndGF4Q3V0Jykge1xuICAgICAgdGFyZ2V0Tm9kZSA9ICdob3VzZWhvbGRzJztcbiAgICAgIGxhYmVsID0gJ1RBWCBDVVQhICtTUEVORElORyc7XG4gICAgICBjb2xvciA9ICcjMzRkMzk5JztcbiAgICB9IGVsc2UgaWYgKHNob2NrID09PSAnaGlnaFNhdmluZ3MnKSB7XG4gICAgICB0YXJnZXROb2RlID0gJ2JhbmtzJztcbiAgICAgIGxhYmVsID0gJ1NBVklOR1MgUE9PTElORyEnO1xuICAgICAgY29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgfSBlbHNlIGlmIChzaG9jayA9PT0gJ2ludmVzdG1lbnQnKSB7XG4gICAgICB0YXJnZXROb2RlID0gJ2J1c2luZXNzZXMnO1xuICAgICAgbGFiZWwgPSAnK0NBUElUQUwgSU5WRVNURUQhJztcbiAgICAgIGNvbG9yID0gJyMzNGQzOTknO1xuICAgIH0gZWxzZSBpZiAoc2hvY2sgPT09ICdnb3ZTcGVuZGluZycpIHtcbiAgICAgIHRhcmdldE5vZGUgPSAnZ292ZXJubWVudCc7XG4gICAgICBsYWJlbCA9ICcrUFVCTElDIFRSQU5TRkVSUyEnO1xuICAgICAgY29sb3IgPSAnIzYwYTVmYSc7XG4gICAgfVxuXG4gICAgY29uc3QgY2ZnID0gdGhpcy5nZXROb2RlQ29uZmlnKHRhcmdldE5vZGUpO1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChjZmcueCwgY2ZnLnkgLSA2OCwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTlweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjM2IyNjE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDU4KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiBjZmcueSAtIDEyMixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEzNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlclRvb2x0aXAoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlU291cmNlID0gdGhpcy5pc0RyYWdnaW5nV2lyZSA/IHRoaXMuZHJhZ1NvdXJjZSA6IHRoaXMuc2VsZWN0ZWROb2RlO1xuICAgIGlmIChhY3RpdmVTb3VyY2UgJiYgdGhpcy5ob3Zlck5vZGUgJiYgdGhpcy5ob3Zlck5vZGUgIT09IGFjdGl2ZVNvdXJjZSkge1xuICAgICAgY29uc3QgbGlua0lkID0gZmluZExpbmtJZChhY3RpdmVTb3VyY2UsIHRoaXMuaG92ZXJOb2RlKTtcbiAgICAgIGlmIChsaW5rSWQpIHtcbiAgICAgICAgY29uc3QgY29ubmVjdGVkID0gdGhpcy5lY29ub215LmlzTGlua2VkKGxpbmtJZCk7XG4gICAgICAgIGNvbnN0IHRhcmdldENmZyA9IHRoaXMuZ2V0Tm9kZUNvbmZpZyh0aGlzLmhvdmVyTm9kZSk7XG4gICAgICAgIHRoaXMuaG92ZXJUb29sdGlwXG4gICAgICAgICAgLnNldFBvc2l0aW9uKHRhcmdldENmZy54LCB0YXJnZXRDZmcueSAtIDYwKVxuICAgICAgICAgIC5zZXRUZXh0KGNvbm5lY3RlZCA/ICdSZWxlYXNlIHRvIERpc2Nvbm5lY3QgUGlwZScgOiAnUmVsZWFzZSB0byBXaXJlIFBpcGUhJylcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmhvdmVyVG9vbHRpcC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaE5vZGVSZWFkb3V0cygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubm9kZVZhbHVlVGV4dHMuaG91c2Vob2xkcykgcmV0dXJuO1xuICAgIHRoaXMubm9kZVZhbHVlVGV4dHMuaG91c2Vob2xkcy5zZXRUZXh0KGAkJHt0aGlzLnNuYXBzaG90LmhvdXNlaG9sZEluY29tZS50b0xvY2FsZVN0cmluZygpfS95cmApO1xuICAgIHRoaXMubm9kZVZhbHVlVGV4dHMuYnVzaW5lc3Nlcy5zZXRUZXh0KGAkJHt0aGlzLnNuYXBzaG90LmJ1c2luZXNzUmV2ZW51ZS50b0xvY2FsZVN0cmluZygpfS95cmApO1xuICAgIHRoaXMubm9kZVZhbHVlVGV4dHMuYmFua3Muc2V0VGV4dChgJCR7dGhpcy5zbmFwc2hvdC5iYW5rUmVzZXJ2ZXMudG9Mb2NhbGVTdHJpbmcoKX0gdmF1bHRgKTtcbiAgICBjb25zdCBnYiA9IHRoaXMuc25hcHNob3QuZ292QnVkZ2V0O1xuICAgIHRoaXMubm9kZVZhbHVlVGV4dHMuZ292ZXJubWVudC5zZXRUZXh0KGAke2diID49IDAgPyAnKycgOiAnLSd9JCR7TWF0aC5hYnMoZ2IpfWApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCcmFuY2hDb250cm9sUG9pbnRzKFxuICAgIGxpbmtJZDogTGlua0lkXG4gICk6IHsgcDA6IFZlYzI7IGNwOiBWZWMyOyBwMjogVmVjMiB9IHwgbnVsbCB7XG4gICAgY29uc3QgaGggPSB0aGlzLmdldE5vZGVDb25maWcoJ2hvdXNlaG9sZHMnKTtcbiAgICBjb25zdCBiaXogPSB0aGlzLmdldE5vZGVDb25maWcoJ2J1c2luZXNzZXMnKTtcbiAgICBjb25zdCBnb3YgPSB0aGlzLmdldE5vZGVDb25maWcoJ2dvdmVybm1lbnQnKTtcbiAgICBjb25zdCBiYW5rID0gdGhpcy5nZXROb2RlQ29uZmlnKCdiYW5rcycpO1xuXG4gICAgc3dpdGNoIChsaW5rSWQpIHtcbiAgICAgIGNhc2UgJ2hvdXNlaG9sZHMtZ292ZXJubWVudCc6XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgcDA6IHsgeDogaGgueCArIDQ4LCB5OiBoaC55IC0gMjQgfSxcbiAgICAgICAgICBjcDogeyB4OiAzNzUsIHk6IDI5MiB9LFxuICAgICAgICAgIHAyOiB7IHg6IGdvdi54IC0gNDQsIHk6IGdvdi55ICsgNCB9LFxuICAgICAgICB9O1xuICAgICAgY2FzZSAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JzpcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBwMDogeyB4OiBnb3YueCArIDQ4LCB5OiBnb3YueSAtIDYgfSxcbiAgICAgICAgICBjcDogeyB4OiA3ODUsIHk6IDI3NiB9LFxuICAgICAgICAgIHAyOiB7IHg6IGJpei54IC0gNDgsIHk6IGJpei55IC0gMjQgfSxcbiAgICAgICAgfTtcbiAgICAgIGNhc2UgJ2hvdXNlaG9sZHMtYmFua3MnOlxuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHAwOiB7IHg6IGhoLnggKyA0OCwgeTogaGgueSArIDI0IH0sXG4gICAgICAgICAgY3A6IHsgeDogNDk1LCB5OiA0NTIgfSxcbiAgICAgICAgICBwMjogeyB4OiBiYW5rLnggLSA0OCwgeTogYmFuay55ICsgOCB9LFxuICAgICAgICB9O1xuICAgICAgY2FzZSAnYmFua3MtYnVzaW5lc3Nlcyc6XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgcDA6IHsgeDogYmFuay54ICsgNDgsIHk6IGJhbmsueSAtIDQgfSxcbiAgICAgICAgICBjcDogeyB4OiA5MTAsIHk6IDQzMiB9LFxuICAgICAgICAgIHAyOiB7IHg6IGJpei54IC0gNDgsIHk6IGJpei55ICsgMjQgfSxcbiAgICAgICAgfTtcbiAgICAgIGRlZmF1bHQ6XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2FtZXJhTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcblxuICAgIC8vIEZpdCB0aGUgMTI4MHg3MjAgdmlydHVhbCB0b3duIG5pY2VseSBpbnNpZGUgYW55IHZpZXdwb3J0IChkZXNrdG9wLCBlZGl0b3IgcGFuZSwgbGFuZHNjYXBlIHBob25lKVxuICAgIC8vIFJlc2VydmUgbW9kZXN0IHZlcnRpY2FsIGJyZWF0aGluZyByb29tIGZvciB0b3AvYm90dG9tIEhUTUwgSFVEIGJhcnNcbiAgICBjb25zdCBzY2FsZVggPSB3aWR0aCAvIFdPUkxEX1c7XG4gICAgY29uc3Qgc2NhbGVZID0gaGVpZ2h0IC8gV09STERfSDtcbiAgICBjb25zdCBpc1Nob3J0TW9iaWxlID0gaGVpZ2h0IDwgNDYwO1xuICAgIGNvbnN0IHpvb20gPSBNYXRoLm1pbihzY2FsZVgsIHNjYWxlWSkgKiAoaXNTaG9ydE1vYmlsZSA/IDAuNzYgOiAwLjgxKTtcblxuICAgIGNhbS5zZXRab29tKE1hdGgubWF4KDAuMzIsIHpvb20pKTtcbiAgICBjYW0uY2VudGVyT24oV09STERfVyAvIDIsIFdPUkxEX0ggLyAyICsgKGlzU2hvcnRNb2JpbGUgPyAtMTQgOiA0KSk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIHRoaXMuZWNvbm9teS5zdGVwKGR0KTtcbiAgICB0aGlzLnNuYXBzaG90ID0gdGhpcy5lY29ub215LmdldFNuYXBzaG90KCk7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuICAgIHRoaXMuYW5pbWF0ZVRvd24oZHQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlVG93bihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc25hcHNob3Q7XG4gICAgY29uc3QgdmVsID0gc25hcC5tb25leVZlbG9jaXR5O1xuICAgIGNvbnN0IGNvcmVXaXJlZCA9IHNuYXAubGlua3NbJ2hvdXNlaG9sZHMtYnVzaW5lc3NlcyddO1xuICAgIGNvbnN0IGlzRXhwYW5kaW5nID1cbiAgICAgIHNuYXAuZ2RwVHJlbmQgPT09ICdleHBhbmRpbmcnIHx8XG4gICAgICBzbmFwLnNob2Nrcy50YXhDdXQgfHxcbiAgICAgIHNuYXAuc2hvY2tzLmludmVzdG1lbnQ7XG4gICAgY29uc3QgaXNTdGFnbmF0aW5nID0gc25hcC5zaG9ja3MuaGlnaFNhdmluZ3MgJiYgIWlzRXhwYW5kaW5nO1xuXG4gICAgLy8gMS4gRHJhdyBwaXBlbGluZXMgJiBnbG93aW5nIHB1bHNlc1xuICAgIHRoaXMuZHJhd1BpcGVsaW5lcyhzbmFwLCBpc0V4cGFuZGluZywgaXNTdGFnbmF0aW5nKTtcblxuICAgIC8vIDIuIEFuaW1hdGUgRGVsaXZlcnkgVmFucyAoQ0xPQ0tXSVNFIGFsb25nIG91dGVyUGF0aClcbiAgICBjb25zdCB2YW5TcGVlZCA9IGNvcmVXaXJlZCA/IDAuMDg1ICogdmVsIDogMC4wMTI7XG4gICAgY29uc3QgcHQgPSBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMigpO1xuICAgIGNvbnN0IHRhbiA9IG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKCk7XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMudmFucykge1xuICAgICAgdi50ID0gKHYudCArIHZhblNwZWVkICogZHQpICUgMTtcbiAgICAgIHRoaXMub3V0ZXJQYXRoLmdldFBvaW50KHYudCwgcHQpO1xuICAgICAgdGhpcy5vdXRlclBhdGguZ2V0VGFuZ2VudCh2LnQsIHRhbik7XG5cbiAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDExICsgdi5waGFzZSkgKiAxLjg7XG4gICAgICB2LnNwcml0ZS5zZXRQb3NpdGlvbihwdC54LCBwdC55ICsgYm9iKTtcbiAgICAgIHYuc3ByaXRlLnNldEZsaXBYKHRhbi54IDwgMCk7XG4gICAgICB2LnNwcml0ZS5zZXRBbHBoYShjb3JlV2lyZWQgPyAxIDogMC4zNSk7XG4gICAgICB2LnNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cblxuICAgIC8vIDMuIEFuaW1hdGUgR29sZCBDb2luIFB1bHNlcyAoQ09VTlRFUi1DTE9DS1dJU0UgYWxvbmcgaW5uZXJQYXRoKVxuICAgIGNvbnN0IGNvaW5TcGVlZCA9IGNvcmVXaXJlZCA/IDAuMTE1ICogdmVsIDogMC4wMTQ7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMubWFpbkNvaW5zKSB7XG4gICAgICBjLnQgPSAoYy50ICsgY29pblNwZWVkICogZHQpICUgMTtcbiAgICAgIHRoaXMuaW5uZXJQYXRoLmdldFBvaW50KGMudCwgcHQpO1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNyArIGMucGhhc2UpICogMC4xMjtcbiAgICAgIGMuc3ByaXRlLnNldFBvc2l0aW9uKHB0LngsIHB0LnkpO1xuICAgICAgYy5zcHJpdGUuc2V0U2NhbGUoYy5iYXNlU2NhbGUgKiBwdWxzZSAqIChpc0V4cGFuZGluZyA/IDEuMTUgOiAxKSk7XG4gICAgICBjLnNwcml0ZS5zZXRBbHBoYShjb3JlV2lyZWQgPyAoaXNTdGFnbmF0aW5nID8gMC42NSA6IDEpIDogMC4yNSk7XG4gICAgfVxuXG4gICAgLy8gNC4gQW5pbWF0ZSBCcmFuY2ggQ29uZHVpdCBDb2luc1xuICAgIGZvciAoY29uc3QgYmMgb2YgdGhpcy5icmFuY2hDb2lucykge1xuICAgICAgY29uc3QgYWN0aXZlID0gc25hcC5saW5rc1tiYy5saW5rSWRdO1xuICAgICAgYmMuc3ByaXRlLnNldFZpc2libGUoYWN0aXZlKTtcbiAgICAgIGlmICghYWN0aXZlKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgcHRzID0gdGhpcy5nZXRCcmFuY2hDb250cm9sUG9pbnRzKGJjLmxpbmtJZCk7XG4gICAgICBpZiAoIXB0cykgY29udGludWU7XG5cbiAgICAgIGxldCBzcGVlZCA9IDAuMjYgKiB2ZWw7XG4gICAgICBpZiAoYmMubGlua0lkID09PSAnaG91c2Vob2xkcy1iYW5rcycgJiYgc25hcC5zaG9ja3MuaGlnaFNhdmluZ3MpIHtcbiAgICAgICAgc3BlZWQgPSAwLjQ4OyAvLyBIZWF2eSBzYXZpbmdzIHJ1c2hpbmcgaW50byBCYW5rIVxuICAgICAgfSBlbHNlIGlmIChiYy5saW5rSWQgPT09ICdiYW5rcy1idXNpbmVzc2VzJyAmJiBzbmFwLnNob2Nrcy5pbnZlc3RtZW50KSB7XG4gICAgICAgIHNwZWVkID0gMC41MjsgLy8gQ2FwaXRhbCBzdXJnaW5nIGludG8gQnVzaW5lc3NlcyFcbiAgICAgIH1cblxuICAgICAgYmMudCA9IChiYy50ICsgc3BlZWQgKiBkdCkgJSAxO1xuICAgICAgY29uc3QgdSA9IGJjLmRpciA9PT0gMSA/IGJjLnQgOiAxIC0gYmMudDtcbiAgICAgIGNvbnN0IHBvcyA9IGV2YWxRdWFkKHB0cy5wMCwgcHRzLmNwLCBwdHMucDIsIHUpO1xuICAgICAgYmMuc3ByaXRlLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICBjb25zdCBzY2FsZUJvb3N0ID1cbiAgICAgICAgKGJjLmxpbmtJZCA9PT0gJ2hvdXNlaG9sZHMtYmFua3MnICYmIHNuYXAuc2hvY2tzLmhpZ2hTYXZpbmdzKSB8fFxuICAgICAgICAoYmMubGlua0lkID09PSAnYmFua3MtYnVzaW5lc3NlcycgJiYgc25hcC5zaG9ja3MuaW52ZXN0bWVudClcbiAgICAgICAgICA/IDEuMjVcbiAgICAgICAgICA6IDEuMDtcbiAgICAgIGJjLnNwcml0ZS5zZXRTY2FsZShiYy5iYXNlU2NhbGUgKiBzY2FsZUJvb3N0KTtcbiAgICB9XG5cbiAgICAvLyA1LiBVcGRhdGUgQmFuayBSZXNlcnZlIEdvbGQgQ29pbiBQb29saW5nIFZpc3VhbFxuICAgIGNvbnN0IHZpc2libGVDb2lucyA9IE1hdGgubWluKFxuICAgICAgdGhpcy5iYW5rQ29pblN0YWNrLmxlbmd0aCxcbiAgICAgIE1hdGgubWF4KDEsIE1hdGguZmxvb3IoKHNuYXAuYmFua1Jlc2VydmVzIC0gNzApIC8gMzYpKVxuICAgICk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmJhbmtDb2luU3RhY2subGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNvaW4gPSB0aGlzLmJhbmtDb2luU3RhY2tbaV07XG4gICAgICBjb2luLnNldFZpc2libGUoaSA8IHZpc2libGVDb2lucyk7XG4gICAgICBpZiAoaSA8IHZpc2libGVDb2lucyAmJiBzbmFwLnNob2Nrcy5oaWdoU2F2aW5ncykge1xuICAgICAgICBjb25zdCBzaGltbWVyID0gMSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDYgKyBpKSAqIDAuMDg7XG4gICAgICAgIGNvaW4uc2V0U2NhbGUoMC4wOSAqIHNoaW1tZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29pbi5zZXRTY2FsZSgwLjA4NSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNi4gRmxvYXRpbmcgXCJEcmFnIHRvIFdpcmUgTG9hbnNcIiBwcm9tcHQgdmlzaWJpbGl0eSAmIGdlbnRsZSBib2JcbiAgICBjb25zdCBzaG93UHJvbXB0ID0gIXNuYXAubGlua3NbJ2JhbmtzLWJ1c2luZXNzZXMnXSAmJiB0aGlzLnBsYXlpbmc7XG4gICAgdGhpcy53aXJlUHJvbXB0QmFkZ2Uuc2V0VmlzaWJsZShzaG93UHJvbXB0KTtcbiAgICBpZiAoc2hvd1Byb21wdCkge1xuICAgICAgdGhpcy53aXJlUHJvbXB0QmFkZ2UueSA9IDQyMiArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQpICogNTtcbiAgICB9XG5cbiAgICAvLyA3LiBHZW50bGUgaG92ZXIgaGlnaGxpZ2h0IG9uIG5vZGVzXG4gICAgZm9yIChjb25zdCBjZmcgb2YgTk9ERV9DT05GSUdTKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMubm9kZVNwcml0ZXNbY2ZnLmlkXTtcbiAgICAgIGNvbnN0IGlzRm9jdXNlZCA9XG4gICAgICAgIHRoaXMuaG92ZXJOb2RlID09PSBjZmcuaWQgfHxcbiAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPT09IGNmZy5pZCB8fFxuICAgICAgICB0aGlzLmRyYWdTb3VyY2UgPT09IGNmZy5pZDtcbiAgICAgIGNvbnN0IHRhcmdldFNjYWxlID0gY2ZnLnNjYWxlICogKGlzRm9jdXNlZCA/IDEuMDYgOiAxLjApO1xuICAgICAgc3Auc2V0U2NhbGUoUGhhc2VyLk1hdGguTGluZWFyKHNwLnNjYWxlLCB0YXJnZXRTY2FsZSwgMC4xOCkpO1xuICAgIH1cblxuICAgIC8vIDguIERyYXcgbGl2ZSBkcmFnLXdpcmUgcHJldmlldyAmIHNvY2tldCByaW5nc1xuICAgIHRoaXMuZHJhd1dpcmluZ092ZXJsYXkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BpcGVsaW5lcyhcbiAgICBzbmFwOiBFY29ub215U25hcHNob3QsXG4gICAgaXNFeHBhbmRpbmc6IGJvb2xlYW4sXG4gICAgaXNTdGFnbmF0aW5nOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnBpcGVHZng7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBmeC5jbGVhcigpO1xuXG4gICAgY29uc3QgY29yZVdpcmVkID0gc25hcC5saW5rc1snaG91c2Vob2xkcy1idXNpbmVzc2VzJ107XG4gICAgY29uc3QgcHVsc2VBbHBoYSA9IDAuMjQgKyAwLjE2ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogKGlzRXhwYW5kaW5nID8gNy41IDogMy41KSk7XG5cbiAgICAvLyBQaXBlbGluZSBjb2xvcnMgcmVhY3QgdmlzaWJseSB0byBlY29ub21pYyBzdGF0ZSFcbiAgICBjb25zdCByZXNvdXJjZUNvcmUgPSAhY29yZVdpcmVkXG4gICAgICA/IDB4N2M3ODcwXG4gICAgICA6IGlzRXhwYW5kaW5nXG4gICAgICAgID8gMHgzNGQzOTlcbiAgICAgICAgOiBpc1N0YWduYXRpbmdcbiAgICAgICAgICA/IDB4NjQ5NWE4XG4gICAgICAgICAgOiAweDM4YmRmODtcbiAgICBjb25zdCBtb25leUNvcmUgPSAhY29yZVdpcmVkXG4gICAgICA/IDB4N2M3ODcwXG4gICAgICA6IGlzRXhwYW5kaW5nXG4gICAgICAgID8gMHgyMmM1NWVcbiAgICAgICAgOiBpc1N0YWduYXRpbmdcbiAgICAgICAgICA/IDB4Yjg4OTQwXG4gICAgICAgICAgOiAweGZiYmYyNDtcblxuICAgIC8vIC0tLSBPVVRFUiBQSFlTSUNBTCBSRVNPVVJDRVMgTE9PUCAoQ0xPQ0tXSVNFKSAtLS1cbiAgICBjb25zdCBvdXRlclB0cyA9IHRoaXMub3V0ZXJQYXRoLmdldFBvaW50cyg3Mik7XG4gICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBvdXRlclB0cywgMHgzYjI2MTgsIDE3LCBjb3JlV2lyZWQgPyAwLjU1IDogMC4yOCk7XG4gICAgaWYgKGNvcmVXaXJlZCkge1xuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBvdXRlclB0cywgcmVzb3VyY2VDb3JlLCBpc0V4cGFuZGluZyA/IDI2IDogMjEsIHB1bHNlQWxwaGEpO1xuICAgIH1cbiAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKGcsIG91dGVyUHRzLCByZXNvdXJjZUNvcmUsIDExLCBjb3JlV2lyZWQgPyAwLjkyIDogMC4zNSk7XG4gICAgaWYgKGNvcmVXaXJlZCkge1xuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBvdXRlclB0cywgMHhmZmZmZmYsIDMuMiwgMC40NSk7XG4gICAgICB0aGlzLmRyYXdMb29wQ2hldnJvbnMoZngsIHRoaXMub3V0ZXJQYXRoLCAxNiwgMSwgMHhlMGYyZmUsIHRoaXMuc2ltVGltZSAqIDAuMDggKiBzbmFwLm1vbmV5VmVsb2NpdHkpO1xuICAgIH1cblxuICAgIC8vIC0tLSBJTk5FUiBNT05FWSBMT09QIChDT1VOVEVSLUNMT0NLV0lTRSkgLS0tXG4gICAgY29uc3QgaW5uZXJQdHMgPSB0aGlzLmlubmVyUGF0aC5nZXRQb2ludHMoNjgpO1xuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgaW5uZXJQdHMsIDB4M2IyNjE4LCAxNSwgY29yZVdpcmVkID8gMC41NSA6IDAuMjgpO1xuICAgIGlmIChjb3JlV2lyZWQpIHtcbiAgICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgaW5uZXJQdHMsIG1vbmV5Q29yZSwgaXNFeHBhbmRpbmcgPyAyNSA6IDIwLCBwdWxzZUFscGhhICsgMC4wNik7XG4gICAgfVxuICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgaW5uZXJQdHMsIG1vbmV5Q29yZSwgOS41LCBjb3JlV2lyZWQgPyAwLjk0IDogMC4zNSk7XG4gICAgaWYgKGNvcmVXaXJlZCkge1xuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBpbm5lclB0cywgMHhmZmZiZWIsIDIuOCwgMC41NSk7XG4gICAgICB0aGlzLmRyYXdMb29wQ2hldnJvbnMoZngsIHRoaXMuaW5uZXJQYXRoLCAxNCwgMSwgMHhmZmZiZWIsIHRoaXMuc2ltVGltZSAqIDAuMSAqIHNuYXAubW9uZXlWZWxvY2l0eSk7XG4gICAgfVxuXG4gICAgLy8gLS0tIEJSQU5DSCBDT05EVUlUUyAtLS1cbiAgICBjb25zdCBicmFuY2hJZHM6IExpbmtJZFtdID0gW1xuICAgICAgJ2hvdXNlaG9sZHMtZ292ZXJubWVudCcsXG4gICAgICAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JyxcbiAgICAgICdob3VzZWhvbGRzLWJhbmtzJyxcbiAgICAgICdiYW5rcy1idXNpbmVzc2VzJyxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgaWQgb2YgYnJhbmNoSWRzKSB7XG4gICAgICBjb25zdCBwdHMgPSB0aGlzLmdldEJyYW5jaENvbnRyb2xQb2ludHMoaWQpO1xuICAgICAgaWYgKCFwdHMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY29ubmVjdGVkID0gc25hcC5saW5rc1tpZF07XG5cbiAgICAgIGlmIChjb25uZWN0ZWQpIHtcbiAgICAgICAgbGV0IGNvbG9yID0gaXNFeHBhbmRpbmcgPyAweDM0ZDM5OSA6IDB4ZmJiZjI0O1xuICAgICAgICBpZiAoaWQgPT09ICdob3VzZWhvbGRzLWJhbmtzJyAmJiBzbmFwLnNob2Nrcy5oaWdoU2F2aW5ncykge1xuICAgICAgICAgIGNvbG9yID0gMHhmNTllMGI7IC8vIEludGVuc2UgZ29sZCBsZWFrYWdlIGludG8gQmFua3NcbiAgICAgICAgfSBlbHNlIGlmIChpZCA9PT0gJ2JhbmtzLWJ1c2luZXNzZXMnICYmIHNuYXAuc2hvY2tzLmludmVzdG1lbnQpIHtcbiAgICAgICAgICBjb2xvciA9IDB4MTBiOTgxOyAvLyBCcmlnaHQgZ3JlZW4gaW52ZXN0bWVudCBpbmplY3Rpb25cbiAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICAoaWQgPT09ICdob3VzZWhvbGRzLWdvdmVybm1lbnQnIHx8IGlkID09PSAnYnVzaW5lc3Nlcy1nb3Zlcm5tZW50JykgJiZcbiAgICAgICAgICBzbmFwLnNob2Nrcy5nb3ZTcGVuZGluZ1xuICAgICAgICApIHtcbiAgICAgICAgICBjb2xvciA9IDB4NjBhNWZhOyAvLyBCcmlnaHQgY2l2aWMgYmx1ZSBzcGVuZGluZyBwdWxzZVxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgc2FtcGxlZCA9IHRoaXMuc2FtcGxlUXVhZChwdHMucDAsIHB0cy5jcCwgcHRzLnAyLCAyNCk7XG4gICAgICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgc2FtcGxlZCwgMHgzYjI2MTgsIDEyLCAwLjUyKTtcbiAgICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBzYW1wbGVkLCBjb2xvciwgMTcsIHB1bHNlQWxwaGEgKyAwLjA1KTtcbiAgICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBzYW1wbGVkLCBjb2xvciwgNywgMC45NCk7XG4gICAgICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgc2FtcGxlZCwgMHhmZmZiZWIsIDIuMiwgMC40NSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBVbndpcmVkIGRhc2hlZCBnbG93aW5nIGd1aWRlIHNvIHBsYXllcnMgaW1tZWRpYXRlbHkgc2VlIHdoYXQgY2FuIGJlIHdpcmVkXG4gICAgICAgIHRoaXMuZHJhd0Rhc2hlZFF1YWQoZywgcHRzLnAwLCBwdHMuY3AsIHB0cy5wMiwgMHhmYmJmMjQsIDAuNzIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIC0tLSBCQU5LIFJFU0VSVkUgR09MREVOIEFVUkEgd2hlbiBzYXZpbmdzIHBvb2wgLS0tXG4gICAgaWYgKHNuYXAuYmFua1Jlc2VydmVzID4gMjAwIHx8IHNuYXAuc2hvY2tzLmhpZ2hTYXZpbmdzKSB7XG4gICAgICBjb25zdCBiYW5rID0gdGhpcy5nZXROb2RlQ29uZmlnKCdiYW5rcycpO1xuICAgICAgY29uc3QgaW50ZW5zaXR5ID0gUGhhc2VyLk1hdGguQ2xhbXAoKHNuYXAuYmFua1Jlc2VydmVzIC0gMTYwKSAvIDI2MCwgMC4xOCwgMC42NSk7XG4gICAgICBjb25zdCByID0gNzQgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0LjUpICogNjtcbiAgICAgIGZ4LmZpbGxTdHlsZSgweGZiYmYyNCwgaW50ZW5zaXR5ICogMC40Mik7XG4gICAgICBmeC5maWxsRWxsaXBzZShiYW5rLngsIGJhbmsueSArIDM0LCByICogMi4yLCByICogMC45NSk7XG4gICAgICBmeC5saW5lU3R5bGUoMywgMHhmNTllMGIsIGludGVuc2l0eSk7XG4gICAgICBmeC5zdHJva2VFbGxpcHNlKGJhbmsueCwgYmFuay55ICsgMzQsIHIgKiAyLjIsIHIgKiAwLjk1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdXaXJpbmdPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmRyYWdHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgYWN0aXZlU291cmNlID0gdGhpcy5pc0RyYWdnaW5nV2lyZSA/IHRoaXMuZHJhZ1NvdXJjZSA6IHRoaXMuc2VsZWN0ZWROb2RlO1xuICAgIGlmICghYWN0aXZlU291cmNlKSByZXR1cm47XG5cbiAgICBjb25zdCBzcmNDZmcgPSB0aGlzLmdldE5vZGVDb25maWcoYWN0aXZlU291cmNlKTtcblxuICAgIC8vIEhpZ2hsaWdodCBzb3VyY2Ugbm9kZSBzb2NrZXRcbiAgICBnLmxpbmVTdHlsZSg0LCAweDM0ZDM5OSwgMC45NSk7XG4gICAgZy5zdHJva2VFbGxpcHNlKHNyY0NmZy54LCBzcmNDZmcueSArIDQwLCAxNDYsIDU2KTtcblxuICAgIC8vIEhpZ2hsaWdodCB2YWxpZCBwYXJ0bmVyIG5vZGVzIHdpdGggcHVsc2luZyBicmFzcyByaW5nc1xuICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA4KTtcbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBOT0RFX0NPTkZJR1MpIHtcbiAgICAgIGlmIChjZmcuaWQgPT09IGFjdGl2ZVNvdXJjZSkgY29udGludWU7XG4gICAgICBjb25zdCBsaW5rSWQgPSBmaW5kTGlua0lkKGFjdGl2ZVNvdXJjZSwgY2ZnLmlkKTtcbiAgICAgIGlmICghbGlua0lkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuaG92ZXJOb2RlID09PSBjZmcuaWQ7XG4gICAgICBjb25zdCBjb25uZWN0ZWQgPSB0aGlzLmVjb25vbXkuaXNMaW5rZWQobGlua0lkKTtcbiAgICAgIGNvbnN0IHJpbmdDb2xvciA9IGlzSG92ZXJlZCA/IChjb25uZWN0ZWQgPyAweGY1OWUwYiA6IDB4MzRkMzk5KSA6IDB4ZmVmMDhhO1xuICAgICAgZy5saW5lU3R5bGUoaXNIb3ZlcmVkID8gNSA6IDMuMiwgcmluZ0NvbG9yLCBpc0hvdmVyZWQgPyAxIDogcHVsc2UpO1xuICAgICAgZy5zdHJva2VFbGxpcHNlKGNmZy54LCBjZmcueSArIDQwLCBpc0hvdmVyZWQgPyAxNjIgOiAxNDgsIGlzSG92ZXJlZCA/IDY0IDogNTYpO1xuICAgIH1cblxuICAgIC8vIERyYXcgbGl2ZSBkcmFnZ2VkIGNvbmR1aXQgYmVhbVxuICAgIGlmICh0aGlzLmlzRHJhZ2dpbmdXaXJlKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmhvdmVyTm9kZSAmJiB0aGlzLmhvdmVyTm9kZSAhPT0gYWN0aXZlU291cmNlXG4gICAgICAgID8gdGhpcy5nZXROb2RlQ29uZmlnKHRoaXMuaG92ZXJOb2RlKVxuICAgICAgICA6IHRoaXMuZHJhZ1dvcmxkUG9zO1xuXG4gICAgICBjb25zdCBtaWRYID0gKHNyY0NmZy54ICsgdGFyZ2V0LngpICogMC41O1xuICAgICAgY29uc3QgbWlkWSA9IChzcmNDZmcueSArIHRhcmdldC55KSAqIDAuNSAtIDMyO1xuICAgICAgY29uc3QgcHRzID0gdGhpcy5zYW1wbGVRdWFkKFxuICAgICAgICB7IHg6IHNyY0NmZy54LCB5OiBzcmNDZmcueSB9LFxuICAgICAgICB7IHg6IG1pZFgsIHk6IG1pZFkgfSxcbiAgICAgICAgeyB4OiB0YXJnZXQueCwgeTogdGFyZ2V0LnkgfSxcbiAgICAgICAgMjJcbiAgICAgICk7XG4gICAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKGcsIHB0cywgMHgzYjI2MTgsIDEyLCAwLjYpO1xuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCBwdHMsIDB4MzRkMzk5LCA3LCAwLjk1KTtcbiAgICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgcHRzLCAweGZmZmZmZiwgMi41LCAwLjcpO1xuXG4gICAgICBnLmZpbGxTdHlsZSgweDM0ZDM5OSwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUodGFyZ2V0LngsIHRhcmdldC55LCA5KTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHgzYjI2MTgsIDEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUodGFyZ2V0LngsIHRhcmdldC55LCA5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0cm9rZVBvbHlsaW5lKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBwdHM6IFZlYzJbXSxcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBpZiAocHRzLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICBnLmxpbmVTdHlsZSh3aWR0aCwgY29sb3IsIGFscGhhKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGcubGluZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVRdWFkKHAwOiBWZWMyLCBjcDogVmVjMiwgcDI6IFZlYzIsIHN0ZXBzOiBudW1iZXIpOiBWZWMyW10ge1xuICAgIGNvbnN0IG91dDogVmVjMltdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgb3V0LnB1c2goZXZhbFF1YWQocDAsIGNwLCBwMiwgaSAvIHN0ZXBzKSk7XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXNoZWRRdWFkKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBwMDogVmVjMixcbiAgICBjcDogVmVjMixcbiAgICBwMjogVmVjMixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIGFscGhhOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZGFzaGVzID0gMTA7XG4gICAgY29uc3Qgb2Zmc2V0ID0gKHRoaXMuc2ltVGltZSAqIDAuMzUpICUgKDEgLyBkYXNoZXMpO1xuICAgIGcubGluZVN0eWxlKDUsIGNvbG9yLCBhbHBoYSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkYXNoZXM7IGkrKykge1xuICAgICAgY29uc3QgdDAgPSBNYXRoLm1pbigxLCBpIC8gZGFzaGVzICsgb2Zmc2V0KTtcbiAgICAgIGNvbnN0IHQxID0gTWF0aC5taW4oMSwgdDAgKyAwLjA0OCk7XG4gICAgICBpZiAodDEgPD0gdDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYSA9IGV2YWxRdWFkKHAwLCBjcCwgcDIsIHQwKTtcbiAgICAgIGNvbnN0IGIgPSBldmFsUXVhZChwMCwgY3AsIHAyLCB0MSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgZy5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICAgIC8vIFN1YnRsZSB0YW5nZW50IGNoZWNrIHVudXNlZCBzdXBwcmVzc29yXG4gICAgdm9pZCBldmFsUXVhZFRhbmdlbnQ7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMb29wQ2hldnJvbnMoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHBhdGg6IFBoYXNlci5DdXJ2ZXMuUGF0aCxcbiAgICBjb3VudDogbnVtYmVyLFxuICAgIGRpcjogMSB8IC0xLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgcGhhc2VPZmZzZXQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwdCA9IG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKCk7XG4gICAgY29uc3QgdGFuID0gbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoKTtcbiAgICBnLmxpbmVTdHlsZSgyLjQsIGNvbG9yLCAwLjg1KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHUgPSAoKGkgLyBjb3VudCArIHBoYXNlT2Zmc2V0ICogZGlyKSAlIDEgKyAxKSAlIDE7XG4gICAgICBwYXRoLmdldFBvaW50KHUsIHB0KTtcbiAgICAgIHBhdGguZ2V0VGFuZ2VudCh1LCB0YW4pO1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHRhbi55ICogZGlyLCB0YW4ueCAqIGRpcik7XG4gICAgICBjb25zdCBzaXplID0gNS41O1xuICAgICAgY29uc3QgeDEgPSBwdC54IC0gTWF0aC5jb3MoYW5nbGUgLSAwLjY1KSAqIHNpemU7XG4gICAgICBjb25zdCB5MSA9IHB0LnkgLSBNYXRoLnNpbihhbmdsZSAtIDAuNjUpICogc2l6ZTtcbiAgICAgIGNvbnN0IHgyID0gcHQueCAtIE1hdGguY29zKGFuZ2xlICsgMC42NSkgKiBzaXplO1xuICAgICAgY29uc3QgeTIgPSBwdC55IC0gTWF0aC5zaW4oYW5nbGUgKyAwLjY1KSAqIHNpemU7XG5cbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4MSwgeTEpO1xuICAgICAgZy5saW5lVG8ocHQueCwgcHQueSk7XG4gICAgICBnLmxpbmVUbyh4MiwgeTIpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgRWNvbm9teVNpbSB9IGZyb20gJy4uL3NpbS9lY29ub215JztcbmltcG9ydCB7IFNvdW5kTWFuYWdlciB9IGZyb20gJy4uL2F1ZGlvL3NvdW5kJztcbmltcG9ydCB7IEVjb25vbXlTbmFwc2hvdCwgU2hvY2tJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGVjb25vbXk6IEVjb25vbXlTaW07XG4gIHByaXZhdGUgc291bmRNZ3I6IFNvdW5kTWFuYWdlcjtcbiAgcHJpdmF0ZSBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsR2RwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRyZW5kOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNwYXJrTGluZTogU1ZHUGF0aEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTcGFya0ZpbGw6IFNWR1BhdGhFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxIb3VzZWhvbGRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ1c2luZXNzZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQmFua3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR292ZXJubWVudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGlsbEJhbmtzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaWxsQnVzaW5lc3NlczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbENhbGxvdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNob2NrQnV0dG9uczogUmVjb3JkPFNob2NrSWQsIEhUTUxCdXR0b25FbGVtZW50PjtcbiAgcHJpdmF0ZSBidG5SZXNldDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgZWNvbm9teTogRWNvbm9teVNpbSxcbiAgICBzb3VuZE1ncjogU291bmRNYW5hZ2VyLFxuICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkXG4gICkge1xuICAgIHRoaXMuZWNvbm9teSA9IGVjb25vbXk7XG4gICAgdGhpcy5zb3VuZE1nciA9IHNvdW5kTWdyO1xuICAgIHRoaXMub25TdGFydEdhbWUgPSBvblN0YXJ0R2FtZTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5odWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gICAgdGhpcy5idG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZWxHZHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdkcCcpITtcbiAgICB0aGlzLmVsVHJlbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRyZW5kJykhO1xuICAgIHRoaXMuZWxTcGFya0xpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BhcmtsaW5lLWxpbmUnKSBhcyB1bmtub3duIGFzIFNWR1BhdGhFbGVtZW50O1xuICAgIHRoaXMuZWxTcGFya0ZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BhcmtsaW5lLWZpbGwnKSBhcyB1bmtub3duIGFzIFNWR1BhdGhFbGVtZW50O1xuXG4gICAgdGhpcy5lbEhvdXNlaG9sZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhvdXNlaG9sZHMnKSE7XG4gICAgdGhpcy5lbEJ1c2luZXNzZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJ1c2luZXNzZXMnKSE7XG4gICAgdGhpcy5lbEJhbmtzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYW5rcycpITtcbiAgICB0aGlzLmVsR292ZXJubWVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ292ZXJubWVudCcpITtcbiAgICB0aGlzLnBpbGxCYW5rcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWJhbmtzJykhO1xuICAgIHRoaXMucGlsbEJ1c2luZXNzZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1idXNpbmVzc2VzJykhO1xuXG4gICAgdGhpcy5lbENhbGxvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhbGxvdXQnKSE7XG4gICAgdGhpcy5idG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2hvY2stcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc2hvY2tCdXR0b25zID0ge1xuICAgICAgdGF4Q3V0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNob2NrLXRheEN1dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgaGlnaFNhdmluZ3M6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2hvY2staGlnaFNhdmluZ3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIGludmVzdG1lbnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2hvY2staW52ZXN0bWVudCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgZ292U3BlbmRpbmc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2hvY2stZ292U3BlbmRpbmcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB9O1xuXG4gICAgdGhpcy5hcHBseURldmljZUNvcHkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlcih0aGlzLmVjb25vbXkuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5RGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBjb25zdCBoaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlZ2VuZC13aXJlLWhpbnQnKTtcbiAgICBpZiAoaGludCAmJiBpc0NvYXJzZSkge1xuICAgICAgaGludC50ZXh0Q29udGVudCA9ICdcdTI2QTEgRHJhZyBvciB0YXAgdHdvIGJ1aWxkaW5ncyB0byB3aXJlJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gU3RhcnQgYnV0dG9uIChhbmQgdGFwcGluZyBhbnl3aGVyZSBvbiBvdmVybGF5IGRpc21pc3NlcyBzbW9vdGhseSlcbiAgICBjb25zdCBzdGFydEhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kTWdyLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kTWdyLnBsYXlTZngoJ3dpcmVDb25uZWN0JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB0aGlzLnNob3dQbGF5aW5nSHVkKCk7XG4gICAgICB0aGlzLm9uU3RhcnRHYW1lKCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHN0YXJ0SGFuZGxlcigpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRIYW5kbGVyKTtcblxuICAgIC8vIE11dGUgdG9nZ2xlXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kTWdyLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24obXV0ZWQpO1xuICAgIH0pO1xuICAgIHRoaXMudXBkYXRlTXV0ZUljb24odGhpcy5zb3VuZE1nci5pc011dGVkKCkpO1xuXG4gICAgLy8gRWNvbm9taWMgc2hvY2sgYnV0dG9uc1xuICAgIChPYmplY3Qua2V5cyh0aGlzLnNob2NrQnV0dG9ucykgYXMgU2hvY2tJZFtdKS5mb3JFYWNoKChzaG9jaykgPT4ge1xuICAgICAgdGhpcy5zaG9ja0J1dHRvbnNbc2hvY2tdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kTWdyLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZWNvbm9teS50b2dnbGVTaG9jayhzaG9jayk7XG4gICAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgICB0aGlzLnNvdW5kTWdyLnBsYXlTZngoc2hvY2sgPT09ICdoaWdoU2F2aW5ncycgPyAnc2hvY2tMZWFrJyA6ICdzaG9ja0Jvb3N0Jywge1xuICAgICAgICAgICAgdm9sdW1lOiAwLjcyLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc291bmRNZ3IucGxheVNmeCgncmVzZXQnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNldCAvIE5vcm1hbGlzZSBidXR0b25cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZE1nci51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5lY29ub215LnJlc2V0U2hvY2tzKCk7XG4gICAgICB0aGlzLnNvdW5kTWdyLnBsYXlTZngoJ3Jlc2V0JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gbGl2ZSBzaW11bGF0aW9uIHVwZGF0ZXNcbiAgICB0aGlzLmVjb25vbXkub24oJ3VwZGF0ZScsIChzbmFwOiBFY29ub215U25hcHNob3QpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyKHNuYXApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nSHVkKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc25hcDogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5lbEdkcC50ZXh0Q29udGVudCA9IGAkJHtzbmFwLmdkcC50b0xvY2FsZVN0cmluZygpfWA7XG5cbiAgICB0aGlzLmVsVHJlbmQuY2xhc3NOYW1lID0gYHRyZW5kLWJhZGdlICR7c25hcC5nZHBUcmVuZH1gO1xuICAgIGlmIChzbmFwLmdkcFRyZW5kID09PSAnZXhwYW5kaW5nJykge1xuICAgICAgdGhpcy5lbFRyZW5kLnRleHRDb250ZW50ID0gJ1x1MjVCMiBFeHBhbmRpbmcnO1xuICAgIH0gZWxzZSBpZiAoc25hcC5nZHBUcmVuZCA9PT0gJ2NvbnRyYWN0aW5nJykge1xuICAgICAgdGhpcy5lbFRyZW5kLnRleHRDb250ZW50ID0gJ1x1MjVCQyBDb250cmFjdGluZyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUcmVuZC50ZXh0Q29udGVudCA9ICdcdTI1Q0YgU3RlYWR5JztcbiAgICB9XG5cbiAgICB0aGlzLmVsSG91c2Vob2xkcy50ZXh0Q29udGVudCA9IGAkJHtzbmFwLmhvdXNlaG9sZEluY29tZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgdGhpcy5lbEJ1c2luZXNzZXMudGV4dENvbnRlbnQgPSBgJCR7c25hcC5idXNpbmVzc1JldmVudWUudG9Mb2NhbGVTdHJpbmcoKX1gO1xuICAgIHRoaXMuZWxCYW5rcy50ZXh0Q29udGVudCA9IGAkJHtzbmFwLmJhbmtSZXNlcnZlcy50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgY29uc3QgZ2IgPSBzbmFwLmdvdkJ1ZGdldDtcbiAgICB0aGlzLmVsR292ZXJubWVudC50ZXh0Q29udGVudCA9IGAke2diID49IDAgPyAnKycgOiAnLSd9JCR7TWF0aC5hYnMoZ2IpfWA7XG5cbiAgICB0aGlzLnBpbGxCYW5rcy5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQtZ29sZCcsIHNuYXAuc2hvY2tzLmhpZ2hTYXZpbmdzIHx8IHNuYXAuYmFua1Jlc2VydmVzID4gMjYwKTtcbiAgICB0aGlzLnBpbGxCdXNpbmVzc2VzLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnaGlnaGxpZ2h0LWdyZWVuJyxcbiAgICAgIHNuYXAuc2hvY2tzLnRheEN1dCB8fCBzbmFwLnNob2Nrcy5pbnZlc3RtZW50XG4gICAgKTtcblxuICAgIHRoaXMuZWxDYWxsb3V0LnRleHRDb250ZW50ID0gc25hcC5jYWxsb3V0O1xuICAgIHRoaXMuZWxDYWxsb3V0LmNsYXNzTmFtZSA9IGBzdGF0dXMtY2FsbG91dCAke3NuYXAuY2FsbG91dFRvbmV9YDtcblxuICAgIC8vIFN5bmMgc2hvY2sgYnV0dG9uIGFjdGl2ZSBzdGF0ZXNcbiAgICB0aGlzLnNob2NrQnV0dG9ucy50YXhDdXQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLWJvb3N0Jywgc25hcC5zaG9ja3MudGF4Q3V0KTtcbiAgICB0aGlzLnNob2NrQnV0dG9ucy5pbnZlc3RtZW50LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1ib29zdCcsIHNuYXAuc2hvY2tzLmludmVzdG1lbnQpO1xuICAgIHRoaXMuc2hvY2tCdXR0b25zLmdvdlNwZW5kaW5nLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1ib29zdCcsIHNuYXAuc2hvY2tzLmdvdlNwZW5kaW5nKTtcbiAgICB0aGlzLnNob2NrQnV0dG9ucy5oaWdoU2F2aW5ncy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtbGVhaycsIHNuYXAuc2hvY2tzLmhpZ2hTYXZpbmdzKTtcblxuICAgIHRoaXMucmVuZGVyU3BhcmtsaW5lKHNuYXApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTcGFya2xpbmUoc25hcDogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaGlzdCA9IHNuYXAuZ2RwSGlzdG9yeTtcbiAgICBpZiAoaGlzdC5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICBjb25zdCB3ID0gOTI7XG4gICAgY29uc3QgaCA9IDM2O1xuICAgIGNvbnN0IG1pblYgPSBNYXRoLm1pbig1MDAsIC4uLmhpc3QpIC0gNDA7XG4gICAgY29uc3QgbWF4ViA9IE1hdGgubWF4KDEzNTAsIC4uLmhpc3QpICsgNDA7XG4gICAgY29uc3Qgc3BhbiA9IE1hdGgubWF4KDEsIG1heFYgLSBtaW5WKTtcblxuICAgIGxldCBsaW5lRCA9ICcnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaGlzdC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChpIC8gKGhpc3QubGVuZ3RoIC0gMSkpICogdztcbiAgICAgIGNvbnN0IHkgPSBoIC0gMyAtICgoaGlzdFtpXSAtIG1pblYpIC8gc3BhbikgKiAoaCAtIDYpO1xuICAgICAgbGluZUQgKz0gYCR7aSA9PT0gMCA/ICdNJyA6ICdMJ30ke3gudG9GaXhlZCgxKX0sJHt5LnRvRml4ZWQoMSl9IGA7XG4gICAgfVxuXG4gICAgY29uc3QgZmlsbEQgPSBgJHtsaW5lRH0gTCR7d30sJHtofSBMMCwke2h9IFpgO1xuICAgIHRoaXMuZWxTcGFya0xpbmUuc2V0QXR0cmlidXRlKCdkJywgbGluZUQudHJpbSgpKTtcbiAgICB0aGlzLmVsU3BhcmtGaWxsLnNldEF0dHJpYnV0ZSgnZCcsIGZpbGxELnRyaW0oKSk7XG5cbiAgICBjb25zdCBzdHJva2UgPVxuICAgICAgc25hcC5nZHBUcmVuZCA9PT0gJ2V4cGFuZGluZydcbiAgICAgICAgPyAnIzEwYjk4MSdcbiAgICAgICAgOiBzbmFwLmdkcFRyZW5kID09PSAnY29udHJhY3RpbmcnXG4gICAgICAgICAgPyAnI2UwNWE0NydcbiAgICAgICAgICA6ICcjZDk3NzA2JztcbiAgICBjb25zdCBmaWxsID1cbiAgICAgIHNuYXAuZ2RwVHJlbmQgPT09ICdleHBhbmRpbmcnXG4gICAgICAgID8gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjI0KSdcbiAgICAgICAgOiBzbmFwLmdkcFRyZW5kID09PSAnY29udHJhY3RpbmcnXG4gICAgICAgICAgPyAncmdiYSgyMjQsIDkwLCA3MSwgMC4yMiknXG4gICAgICAgICAgOiAncmdiYSgyMTcsIDExOSwgNiwgMC4yKSc7XG5cbiAgICB0aGlzLmVsU3BhcmtMaW5lLnNldEF0dHJpYnV0ZSgnc3Ryb2tlJywgc3Ryb2tlKTtcbiAgICB0aGlzLmVsU3BhcmtGaWxsLnNldEF0dHJpYnV0ZSgnZmlsbCcsIGZpbGwpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtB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

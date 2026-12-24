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

  // ../tmp/pf-build-phaser-shim-NpD1fu/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-NpD1fu/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/CircuitScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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

  // src/data/civics.ts
  var BRANCH_META = {
    legislative: {
      name: "LEGISLATIVE DOME",
      short: "LEG",
      color: 15779678,
      hex: "#f0c75e"
    },
    executive: {
      name: "EXECUTIVE DOME",
      short: "EXEC",
      color: 16751186,
      hex: "#ff9a52"
    },
    judicial: {
      name: "JUDICIAL DOME",
      short: "JUD",
      color: 2876626,
      hex: "#2be4d2"
    }
  };
  var CHECK_DEFS = {
    override: {
      id: "override",
      hotkey: "1",
      label: "2/3 Congressional Override",
      shortLabel: "2/3 Override",
      branch: "legislative",
      countersText: "Counters Presidential Veto",
      color: 15779678,
      hex: "#f0c75e"
    },
    judicial_review: {
      id: "judicial_review",
      hotkey: "2",
      label: "Judicial Review",
      shortLabel: "Judicial Review",
      branch: "judicial",
      countersText: "Strikes Unconstitutional Laws & Orders",
      color: 2876626,
      hex: "#2be4d2"
    },
    senate_confirm: {
      id: "senate_confirm",
      hotkey: "3",
      label: "Senate Confirmation",
      shortLabel: "Senate Confirm",
      branch: "legislative",
      countersText: "Vets Nominees & Treaties",
      color: 15779678,
      hex: "#f0c75e"
    },
    impeach: {
      id: "impeach",
      hotkey: "4",
      label: "Impeachment / Congressional Check",
      shortLabel: "Impeach / Check",
      branch: "legislative",
      countersText: "Halts Executive Overreach",
      color: 15779678,
      hex: "#f0c75e"
    }
  };
  var ACTION_SCENARIOS = [
    // Wave 1: Core Grade 5 / Grade 8 foundational checks
    {
      id: "presidential_veto",
      label: "Presidential Veto",
      clue: "President rejects bill passed by Congress",
      sourceBranch: "executive",
      expectedCheck: "override",
      minWave: 1,
      speedMult: 1,
      civicsNote: "Congress checks a Presidential Veto with a 2/3 Override vote."
    },
    {
      id: "unconstitutional_statute",
      label: "Unconstitutional Statute",
      clue: "Law violates First Amendment rights",
      sourceBranch: "legislative",
      expectedCheck: "judicial_review",
      minWave: 1,
      speedMult: 1,
      civicsNote: "Courts strike down an Unconstitutional Statute via Judicial Review."
    },
    {
      id: "judicial_nominee",
      label: "Judicial Nominee",
      clue: "President nominates a federal judge",
      sourceBranch: "executive",
      expectedCheck: "senate_confirm",
      minWave: 1,
      speedMult: 0.95,
      civicsNote: "Judicial Nominees require Senate Confirmation (Advice & Consent)."
    },
    {
      id: "executive_overreach",
      label: "Executive Overreach",
      clue: "Official seizes power outside the law",
      sourceBranch: "executive",
      expectedCheck: "impeach",
      minWave: 1,
      speedMult: 1,
      civicsNote: "Congress halts Executive Overreach via Impeachment / Congressional Check."
    },
    // Wave 2: Expanding checks across branches
    {
      id: "unlawful_exec_order",
      label: "Unlawful Executive Order",
      clue: "Directive contradicts the Constitution",
      sourceBranch: "executive",
      expectedCheck: "judicial_review",
      minWave: 2,
      speedMult: 1.05,
      civicsNote: "Judicial Review invalidates unconstitutional Executive Orders."
    },
    {
      id: "cabinet_appointment",
      label: "Cabinet Appointment",
      clue: "President selects a Department Secretary",
      sourceBranch: "executive",
      expectedCheck: "senate_confirm",
      minWave: 2,
      speedMult: 1,
      civicsNote: "Cabinet Appointments require Senate Confirmation."
    },
    // Wave 3: Grade 8 / HS Civics depth
    {
      id: "vetoed_budget_bill",
      label: "Vetoed Budget Bill",
      clue: "President blocks bipartisan funding act",
      sourceBranch: "executive",
      expectedCheck: "override",
      minWave: 3,
      speedMult: 1.08,
      civicsNote: "Congress can enact a Vetoed Budget Bill via 2/3 Override."
    },
    {
      id: "bill_of_attainder",
      label: "Bill of Attainder",
      clue: "Statute punishes citizens without trial",
      sourceBranch: "legislative",
      expectedCheck: "judicial_review",
      minWave: 3,
      speedMult: 1.1,
      civicsNote: "Article I forbids Bills of Attainder\u2014courts strike them via Judicial Review."
    },
    {
      id: "abuse_of_office",
      label: "Abuse of Office",
      clue: "Official defies subpoenas & ethics law",
      sourceBranch: "executive",
      expectedCheck: "impeach",
      minWave: 3,
      speedMult: 1.08,
      civicsNote: "Abuse of Office is checked by Congressional Impeachment power."
    },
    // Wave 4+: HS Civics advanced institutional scenarios
    {
      id: "foreign_treaty",
      label: "Foreign Treaty",
      clue: "Executive signs international accord",
      sourceBranch: "executive",
      expectedCheck: "senate_confirm",
      minWave: 4,
      speedMult: 1.1,
      civicsNote: "Treaties negotiated by the President require 2/3 Senate Confirmation."
    },
    {
      id: "censorship_statute",
      label: "Censorship Statute",
      clue: "Congress bans peaceful press reporting",
      sourceBranch: "legislative",
      expectedCheck: "judicial_review",
      minWave: 4,
      speedMult: 1.12,
      civicsNote: "Judicial Review protects free speech by striking down Censorship Statutes."
    },
    {
      id: "line_item_veto",
      label: "Unconstitutional Veto",
      clue: "Executive alters signed statute text",
      sourceBranch: "executive",
      expectedCheck: "judicial_review",
      minWave: 5,
      speedMult: 1.14,
      civicsNote: "Courts ruled line-item vetoes unconstitutional via Judicial Review."
    },
    {
      id: "contempt_of_congress",
      label: "Refusal to Enforce Law",
      clue: "Official willfully violates oath of office",
      sourceBranch: "executive",
      expectedCheck: "impeach",
      minWave: 5,
      speedMult: 1.14,
      civicsNote: "Willful violation of the oath of office triggers Impeachment / Check."
    }
  ];
  var WAVE_CONFIGS = [
    {
      wave: 1,
      title: "Foundations of Balance",
      packetCount: 6,
      spawnIntervalSec: 4.8,
      travelDurationSec: 12.5,
      maxConcurrent: 1,
      hazards: []
    },
    {
      wave: 2,
      title: "Executive Orders & Appointments",
      packetCount: 8,
      spawnIntervalSec: 4.2,
      travelDurationSec: 11.2,
      maxConcurrent: 2,
      hazards: ["power_surge"]
    },
    {
      wave: 3,
      title: "Constitutional Friction",
      packetCount: 10,
      spawnIntervalSec: 3.7,
      travelDurationSec: 10.2,
      maxConcurrent: 2,
      hazards: ["power_surge", "dual_branch"]
    },
    {
      wave: 4,
      title: "Treaties & Press Freedoms",
      packetCount: 11,
      spawnIntervalSec: 3.3,
      travelDurationSec: 9.4,
      maxConcurrent: 2,
      hazards: ["gridlock", "dual_branch"]
    },
    {
      wave: 5,
      title: "High-Voltage Checks",
      packetCount: 12,
      spawnIntervalSec: 2.95,
      travelDurationSec: 8.8,
      maxConcurrent: 3,
      hazards: ["power_surge", "dual_branch", "gridlock"]
    },
    {
      wave: 6,
      title: "Supreme Constitutional Stress Test",
      packetCount: 14,
      spawnIntervalSec: 2.65,
      travelDurationSec: 8.2,
      maxConcurrent: 3,
      hazards: ["power_surge", "dual_branch"]
    }
  ];
  var UPGRADE_DEFS = [
    {
      id: "override_relay",
      name: "Override Relay Booster",
      branchLabel: "Legislative Dome",
      description: "Slows incoming Executive pulses by 12% per rank and adds +35 bonus score on overrides.",
      baseCost: 80,
      costStep: 55,
      maxRank: 3
    },
    {
      id: "judicial_amp",
      name: "Judicial Review Amplifier",
      branchLabel: "Judicial Dome",
      description: "Judicial Review checks restore +5% Grid Stability per rank and emit wider gold surges.",
      baseCost: 90,
      costStep: 60,
      maxRank: 3
    },
    {
      id: "senate_fasttrack",
      name: "Senate Fast-Track",
      branchLabel: "Legislative Dome",
      description: "Grants +15 extra Civic Credits per rank on every correct constitutional check.",
      baseCost: 85,
      costStep: 55,
      maxRank: 3
    },
    {
      id: "surge_dampener",
      name: "Surge Dampener",
      branchLabel: "Circuit Core",
      description: "Reduces Grid Stability loss from alerts/overloads by 22% per rank and weakens Power Surges.",
      baseCost: 95,
      costStep: 65,
      maxRank: 3
    },
    {
      id: "stabilizer_repair",
      name: "Emergency Marble Capacitor",
      branchLabel: "Core Repair",
      description: "Immediately restores +22% Grid Stability (repeatable between waves).",
      baseCost: 70,
      costStep: 20,
      maxRank: 99,
      isConsumable: true
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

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

  // src/audio/soundEngine.ts
  var SoundEngine = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "veto_circuit_muted",
        defaultSfxMinGapMs: 45
      });
    }
    preload() {
      if (this.loaded) return Promise.resolve();
      if (this.loadingPromise) return this.loadingPromise;
      this.loadingPromise = this.audio.load({
        bgm: "assets/audio/bgm_circuit.mp3",
        chime_gold: "assets/audio/chime_gold.wav",
        alert_buzz: "assets/audio/alert_buzz.wav",
        upgrade_click: "assets/audio/upgrade_click.wav",
        wave_fanfare: "assets/audio/wave_fanfare.wav",
        packet_spawn: "assets/audio/packet_spawn.wav",
        hazard_surge: "assets/audio/hazard_surge.wav",
        select_ping: "assets/audio/select_ping.wav"
      }).then(() => {
        this.loaded = true;
      }).catch(() => {
      });
      return this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      void this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var soundEngine = new SoundEngine();

  // src/scenes/CircuitScene.ts
  var CircuitScene = class extends import_phaser.default.Scene {
    screenMode = "title";
    paused = false;
    bestScore = 0;
    stats = this.createInitialStats();
    upgradeRanks = {
      override_relay: 0,
      judicial_amp: 0,
      senate_fasttrack: 0,
      surge_dampener: 0,
      stabilizer_repair: 0
    };
    // Layout & display objects
    bgSprite;
    conduitGfx;
    effectGfx;
    alertOverlay;
    coreSprite;
    domeSprites = {};
    domeLabels = {};
    domePos = {
      legislative: { x: 320, y: 200 },
      executive: { x: 960, y: 200 },
      judicial: { x: 640, y: 540 }
    };
    corePos = { x: 640, y: 340 };
    domeScale = 0.34;
    coreScale = 0.42;
    // Simulation state
    packets = [];
    packetVisuals = /* @__PURE__ */ new Map();
    nextPacketUid = 1;
    selectedPacketUid = null;
    waveSpawnedCount = 0;
    waveResolvedCount = 0;
    spawnTimerSec = 0;
    ambientTime = 0;
    hazardTimerSec = 0;
    activeHazard = null;
    hazardRemainingSec = 0;
    alertFlashAlpha = 0;
    goldFlashAlpha = 0;
    ripples = [];
    sparks = [];
    lastGamepadButtons = [false, false, false, false];
    scenarioQueue = [];
    resizeHandler;
    boundStart = () => this.startNewRun();
    boundFireCheck = (id) => this.handleCheckTrigger(id);
    boundBuyUpgrade = (id) => this.buyUpgrade(id);
    boundNextWave = () => this.startNextWave();
    boundReplay = () => this.startNewRun();
    boundPauseToggle = (p) => {
      this.paused = p;
    };
    constructor() {
      super({ key: "CircuitScene" });
    }
    preload() {
      this.load.image("marble_bg", "assets/backgrounds/marble_circuit_bg.png");
      this.load.image("dome_legislative", "assets/sprites/dome_legislative.png");
      this.load.image("dome_executive", "assets/sprites/dome_executive.png");
      this.load.image("dome_judicial", "assets/sprites/dome_judicial.png");
      this.load.image("core_nexus", "assets/sprites/core_nexus.png");
    }
    create() {
      this.resetRuntimeState();
      void loadState("high_score", 0).then((saved) => {
        if (Number.isFinite(saved) && saved > this.bestScore) {
          this.bestScore = saved;
          this.stats.bestScore = saved;
          this.emitHud();
        }
      });
      this.bgSprite = this.add.image(0, 0, "marble_bg").setOrigin(0.5).setDepth(0);
      this.conduitGfx = this.add.graphics().setDepth(2);
      this.coreSprite = this.add.image(0, 0, "core_nexus").setOrigin(0.5).setDepth(4);
      const branches = ["legislative", "executive", "judicial"];
      for (const b of branches) {
        const sprite = this.add.image(0, 0, `dome_${b}`).setOrigin(0.5).setDepth(5).setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => this.onDomeClicked(b));
        this.domeSprites[b] = sprite;
        const label = this.add.text(0, 0, BRANCH_META[b].name, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: "15px",
          color: BRANCH_META[b].hex,
          stroke: "#070c11",
          strokeThickness: 4,
          align: "center"
        }).setOrigin(0.5, 0).setDepth(6);
        this.domeLabels[b] = label;
      }
      this.effectGfx = this.add.graphics().setDepth(7);
      this.alertOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 16722756, 0).setOrigin(0, 0).setDepth(25);
      this.layoutCircuit(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutCircuit(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.keyboard?.on("keydown-ONE", () => this.handleCheckTrigger("override"));
      this.input.keyboard?.on("keydown-TWO", () => this.handleCheckTrigger("judicial_review"));
      this.input.keyboard?.on("keydown-THREE", () => this.handleCheckTrigger("senate_confirm"));
      this.input.keyboard?.on("keydown-FOUR", () => this.handleCheckTrigger("impeach"));
      this.input.keyboard?.on("keydown-TAB", (ev) => {
        ev.preventDefault();
        this.cycleSelectedPacket();
      });
      gameEvents.on("ui:start", this.boundStart);
      gameEvents.on("ui:fire_check", this.boundFireCheck);
      gameEvents.on("ui:buy_upgrade", this.boundBuyUpgrade);
      gameEvents.on("ui:next_wave", this.boundNextWave);
      gameEvents.on("ui:replay", this.boundReplay);
      gameEvents.on("ui:pause_toggle", this.boundPauseToggle);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        gameEvents.off("ui:start", this.boundStart);
        gameEvents.off("ui:fire_check", this.boundFireCheck);
        gameEvents.off("ui:buy_upgrade", this.boundBuyUpgrade);
        gameEvents.off("ui:next_wave", this.boundNextWave);
        gameEvents.off("ui:replay", this.boundReplay);
        gameEvents.off("ui:pause_toggle", this.boundPauseToggle);
      });
      this.screenMode = "title";
      gameEvents.emit("screen:change", "title", this.getStatsCopy());
      this.emitHud();
    }
    createInitialStats() {
      return {
        score: 0,
        bestScore: this.bestScore,
        stability: 100,
        maxStability: 100,
        streak: 0,
        maxStreak: 0,
        multiplier: 1,
        credits: 0,
        wave: 1,
        totalWaves: WAVE_CONFIGS.length,
        remainingInWave: WAVE_CONFIGS[0].packetCount,
        correctCount: 0,
        wrongCount: 0,
        overloadCount: 0,
        victory: false
      };
    }
    resetRuntimeState() {
      this.clearAllPackets();
      this.ripples = [];
      this.sparks = [];
      this.activeHazard = null;
      this.hazardRemainingSec = 0;
      this.alertFlashAlpha = 0;
      this.goldFlashAlpha = 0;
      this.paused = false;
      this.nextPacketUid = 1;
      this.selectedPacketUid = null;
      this.stats = this.createInitialStats();
      this.upgradeRanks = {
        override_relay: 0,
        judicial_amp: 0,
        senate_fasttrack: 0,
        surge_dampener: 0,
        stabilizer_repair: 0
      };
    }
    layoutCircuit(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(240, h);
      if (this.bgSprite) {
        this.bgSprite.setPosition(safeW * 0.5, safeH * 0.5);
        const scaleX = safeW / this.bgSprite.width;
        const scaleY = safeH / this.bgSprite.height;
        this.bgSprite.setScale(Math.max(scaleX, scaleY));
      }
      if (this.alertOverlay) {
        this.alertOverlay.setSize(safeW, safeH);
      }
      const isShort = safeH < 460;
      const topMargin = isShort ? 56 : 78;
      const bottomMargin = isShort ? 74 : 112;
      const usableH = Math.max(140, safeH - topMargin - bottomMargin);
      const usableW = Math.max(280, safeW - 40);
      const cx = safeW * 0.5;
      const cy = topMargin + usableH * 0.5;
      this.corePos = { x: cx, y: cy + usableH * 0.03 };
      const radiusX = Math.min(usableW * 0.34, usableH * 0.58, 340);
      const radiusY = Math.min(usableH * 0.38, 200);
      this.domePos.legislative = {
        x: cx - radiusX,
        y: cy - radiusY * 0.62
      };
      this.domePos.executive = {
        x: cx + radiusX,
        y: cy - radiusY * 0.62
      };
      this.domePos.judicial = {
        x: cx,
        y: cy + radiusY * 0.88
      };
      const minDim = Math.min(usableW, usableH);
      this.domeScale = import_phaser.default.Math.Clamp(minDim / 1550, 0.19, 0.34);
      this.coreScale = import_phaser.default.Math.Clamp(minDim / 1150, 0.24, 0.44);
      if (this.coreSprite) {
        this.coreSprite.setPosition(this.corePos.x, this.corePos.y).setScale(this.coreScale);
      }
      const labelFontPx = isShort ? 11 : 14;
      const branches = ["legislative", "executive", "judicial"];
      for (const b of branches) {
        const sprite = this.domeSprites[b];
        const label = this.domeLabels[b];
        if (!sprite || !label) continue;
        const p = this.domePos[b];
        sprite.setPosition(p.x, p.y).setScale(this.domeScale);
        const halfH = sprite.height * this.domeScale * 0.38;
        const labelOffsetY = b === "judicial" ? -halfH - 20 : halfH + 4;
        label.setPosition(p.x, p.y + labelOffsetY).setFontSize(`${labelFontPx}px`);
      }
      this.syncPacketVisualPositions();
    }
    startNewRun() {
      soundEngine.unlockAndStartBgm();
      soundEngine.playSfx("upgrade_click", { volume: 0.7 });
      this.resetRuntimeState();
      this.screenMode = "playing";
      this.beginWave(1);
      gameEvents.emit("screen:change", "playing", this.getStatsCopy());
    }
    beginWave(waveNum) {
      const cfg = WAVE_CONFIGS[Math.min(waveNum - 1, WAVE_CONFIGS.length - 1)];
      this.stats.wave = waveNum;
      this.stats.remainingInWave = cfg.packetCount;
      this.waveSpawnedCount = 0;
      this.waveResolvedCount = 0;
      this.spawnTimerSec = 0.8;
      this.activeHazard = null;
      this.hazardRemainingSec = 0;
      this.hazardTimerSec = cfg.hazards.length > 0 ? 6.5 : 999;
      this.buildScenarioQueue(waveNum, cfg.packetCount);
      gameEvents.emit("hazard:change", null);
      gameEvents.emit("toast:show", {
        kind: "gold",
        text: `WAVE ${waveNum}: ${cfg.title.toUpperCase()}`,
        durationMs: 2400
      });
      this.emitHud();
    }
    buildScenarioQueue(waveNum, count) {
      const eligible = ACTION_SCENARIOS.map((s, idx) => ({ s, idx })).filter(
        (item) => item.s.minWave <= waveNum
      );
      this.scenarioQueue = [];
      if (waveNum === 1) {
        this.scenarioQueue.push(0, 1, 2, 3);
      }
      while (this.scenarioQueue.length < count) {
        const pick = eligible[Math.floor(Math.random() * eligible.length)].idx;
        if (this.scenarioQueue.length > 0 && this.scenarioQueue[this.scenarioQueue.length - 1] === pick && eligible.length > 1) {
          continue;
        }
        this.scenarioQueue.push(pick);
      }
    }
    startNextWave() {
      if (this.screenMode !== "upgrade") return;
      soundEngine.playSfx("upgrade_click", { volume: 0.7 });
      this.screenMode = "playing";
      this.beginWave(this.stats.wave + 1);
      gameEvents.emit("screen:change", "playing", this.getStatsCopy());
    }
    buyUpgrade(upgradeId) {
      if (this.screenMode !== "upgrade") return false;
      const def = UPGRADE_DEFS.find((u) => u.id === upgradeId);
      if (!def) return false;
      const rank = this.upgradeRanks[upgradeId];
      if (rank >= def.maxRank) return false;
      const cost = def.baseCost + rank * def.costStep;
      if (this.stats.credits < cost) return false;
      if (def.isConsumable && this.stats.stability >= this.stats.maxStability) {
        return false;
      }
      this.stats.credits -= cost;
      this.upgradeRanks[upgradeId] += 1;
      if (upgradeId === "stabilizer_repair") {
        this.stats.stability = Math.min(this.stats.maxStability, this.stats.stability + 22);
      }
      soundEngine.playSfx("upgrade_click", { volume: 0.8 });
      this.emitHud();
      this.emitUpgradeSync();
      return true;
    }
    emitUpgradeSync() {
      const nextCfg = WAVE_CONFIGS[Math.min(this.stats.wave, WAVE_CONFIGS.length - 1)];
      gameEvents.emit("upgrades:sync", {
        credits: this.stats.credits,
        ranks: { ...this.upgradeRanks },
        waveCleared: this.stats.wave,
        nextWaveTitle: nextCfg ? nextCfg.title : "Final Wave"
      });
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.1);
      this.pollGamepad();
      this.stepSimulation(dtSec);
    }
    stepSimulation(dtSec) {
      const clampedDt = Math.max(0, Math.min(dtSec, 0.25));
      this.ambientTime += clampedDt;
      if (this.coreSprite) {
        const spinSpeed = this.activeHazard === "power_surge" ? 0.9 : 0.28;
        this.coreSprite.rotation += spinSpeed * clampedDt;
      }
      if (this.alertFlashAlpha > 0) {
        this.alertFlashAlpha = Math.max(0, this.alertFlashAlpha - clampedDt * 2.1);
        this.alertOverlay?.setFillStyle(16722756, this.alertFlashAlpha * 0.34);
      } else if (this.goldFlashAlpha > 0) {
        this.goldFlashAlpha = Math.max(0, this.goldFlashAlpha - clampedDt * 2.5);
        this.alertOverlay?.setFillStyle(16175988, this.goldFlashAlpha * 0.18);
      }
      this.updateRipplesAndSparks(clampedDt);
      if (this.screenMode === "playing" && !this.paused) {
        this.updateGameplay(clampedDt);
      }
      this.drawConduitsAndEffects();
    }
    updateGameplay(dtSec) {
      const cfg = WAVE_CONFIGS[Math.min(this.stats.wave - 1, WAVE_CONFIGS.length - 1)];
      if (this.activeHazard) {
        this.hazardRemainingSec -= dtSec;
        if (this.hazardRemainingSec <= 0) {
          this.activeHazard = null;
          gameEvents.emit("hazard:change", null);
        }
      } else if (cfg.hazards.length > 0 && this.waveSpawnedCount >= 2 && this.waveSpawnedCount < cfg.packetCount) {
        this.hazardTimerSec -= dtSec;
        if (this.hazardTimerSec <= 0) {
          this.triggerWaveHazard(cfg.hazards);
          this.hazardTimerSec = 10.5;
        }
      }
      if (this.waveSpawnedCount < cfg.packetCount && this.packets.length < cfg.maxConcurrent) {
        this.spawnTimerSec -= dtSec;
        if (this.spawnTimerSec <= 0) {
          this.spawnNextPacket(cfg);
          this.spawnTimerSec = cfg.spawnIntervalSec;
        }
      }
      const dampenerRank = this.upgradeRanks.surge_dampener;
      const surgeSpeedBoost = this.activeHazard === "power_surge" ? Math.max(1.08, 1.32 - dampenerRank * 0.08) : 1;
      const gridlockFactor = this.activeHazard === "gridlock" ? 0.72 : 1;
      for (let i = this.packets.length - 1; i >= 0; i--) {
        const pkt = this.packets[i];
        const step = dtSec * surgeSpeedBoost * gridlockFactor;
        pkt.elapsedSec += step;
        pkt.progress = Math.min(1, pkt.elapsedSec / pkt.durationSec);
        pkt.isSurgeAffected = this.activeHazard === "power_surge";
        if (pkt.progress >= 1) {
          this.handlePacketOverload(pkt);
        }
      }
      if (this.selectedPacketUid === null || !this.packets.some((p) => p.uid === this.selectedPacketUid)) {
        this.selectMostUrgentPacket();
      }
      this.syncPacketVisualPositions();
      if (this.waveResolvedCount >= cfg.packetCount && this.packets.length === 0 && this.stats.stability > 0) {
        this.completeCurrentWave();
      }
    }
    triggerWaveHazard(pool) {
      const hazard = pool[Math.floor(Math.random() * pool.length)];
      soundEngine.playSfx("hazard_surge", { volume: 0.72 });
      if (hazard === "dual_branch") {
        const cfg = WAVE_CONFIGS[Math.min(this.stats.wave - 1, WAVE_CONFIGS.length - 1)];
        if (this.waveSpawnedCount < cfg.packetCount) {
          this.spawnNextPacket(cfg);
        }
        gameEvents.emit("toast:show", {
          kind: "hazard",
          text: "DUAL-BRANCH CRISIS: Two constitutional actions active!",
          durationMs: 2800
        });
        this.activeHazard = "dual_branch";
        this.hazardRemainingSec = 4.5;
      } else if (hazard === "power_surge") {
        this.activeHazard = "power_surge";
        this.hazardRemainingSec = 6;
        gameEvents.emit("toast:show", {
          kind: "hazard",
          text: "POWER SURGE: Conduit velocity boosted for 6s!",
          durationMs: 2600
        });
      } else {
        this.activeHazard = "gridlock";
        this.hazardRemainingSec = 5.5;
        gameEvents.emit("toast:show", {
          kind: "hazard",
          text: "LEGISLATIVE GRIDLOCK: Conduit flow slowed \u2014 stabilize carefully!",
          durationMs: 2600
        });
      }
      gameEvents.emit("hazard:change", this.activeHazard);
    }
    spawnNextPacket(cfg) {
      const idx = this.scenarioQueue[this.waveSpawnedCount] ?? 0;
      const scenario = ACTION_SCENARIOS[idx];
      this.waveSpawnedCount += 1;
      let duration = cfg.travelDurationSec / scenario.speedMult;
      if (scenario.sourceBranch === "executive" && this.upgradeRanks.override_relay > 0) {
        duration *= 1 + this.upgradeRanks.override_relay * 0.12;
      }
      const packet = {
        uid: this.nextPacketUid++,
        scenario,
        sourceBranch: scenario.sourceBranch,
        progress: 0.04,
        durationSec: duration,
        elapsedSec: duration * 0.04,
        isSurgeAffected: this.activeHazard === "power_surge"
      };
      this.packets.push(packet);
      this.createPacketVisual(packet);
      if (this.selectedPacketUid === null) {
        this.selectedPacketUid = packet.uid;
      }
      const start = this.domePos[packet.sourceBranch];
      this.ripples.push({
        from: { ...start },
        to: { ...this.corePos },
        progress: 0,
        duration: 0.65,
        color: BRANCH_META[packet.sourceBranch].color,
        width: 4
      });
      soundEngine.playSfx("packet_spawn", { volume: 0.55 });
    }
    createPacketVisual(packet) {
      const isShort = this.scale.height < 460;
      const cardW = isShort ? 208 : 248;
      const cardH = isShort ? 62 : 76;
      const container = this.add.container(0, 0).setDepth(14);
      const bg = this.add.graphics();
      const barFill = this.add.graphics();
      const reticle = this.add.graphics();
      const branchMeta = BRANCH_META[packet.sourceBranch];
      const branchTag = this.add.text(-cardW * 0.5 + 10, -cardH * 0.5 + 6, `FROM ${branchMeta.short}`, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? "9px" : "10px",
        color: branchMeta.hex
      }).setOrigin(0, 0);
      const titleText = this.add.text(-cardW * 0.5 + 10, -cardH * 0.5 + (isShort ? 18 : 20), packet.scenario.label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? "12px" : "14px",
        color: "#f5f7f3"
      }).setOrigin(0, 0);
      const clueText = this.add.text(-cardW * 0.5 + 10, -cardH * 0.5 + (isShort ? 34 : 38), packet.scenario.clue, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: isShort ? "9px" : "10px",
        color: "#9eb1be",
        wordWrap: { width: cardW - 20 }
      }).setOrigin(0, 0);
      container.add([reticle, bg, barFill, branchTag, titleText, clueText]);
      container.setSize(cardW, cardH);
      container.setInteractive({ useHandCursor: true });
      container.on("pointerdown", () => {
        if (this.screenMode !== "playing" || this.paused) return;
        this.selectedPacketUid = packet.uid;
        soundEngine.playSfx("select_ping", { volume: 0.5 });
        this.syncPacketVisualPositions();
      });
      this.packetVisuals.set(packet.uid, {
        container,
        bg,
        barFill,
        reticle,
        branchTag,
        titleText,
        clueText,
        cardW,
        cardH
      });
    }
    syncPacketVisualPositions() {
      const activeCount = this.packets.length;
      for (let i = 0; i < activeCount; i++) {
        const pkt = this.packets[i];
        const vis = this.packetVisuals.get(pkt.uid);
        if (!vis) continue;
        const start = this.domePos[pkt.sourceBranch];
        const end = this.corePos;
        const t = import_phaser.default.Math.Clamp(pkt.progress, 0, 1);
        let offsetY = 0;
        if (activeCount > 1) {
          const sameBranchIndex = this.packets.filter((p) => p.sourceBranch === pkt.sourceBranch).findIndex((p) => p.uid === pkt.uid);
          if (sameBranchIndex > 0) {
            offsetY = sameBranchIndex * 34;
          }
        }
        const x = import_phaser.default.Math.Linear(start.x, end.x, t);
        const y = import_phaser.default.Math.Linear(start.y, end.y, t) + offsetY;
        vis.container.setPosition(x, y);
        const isSelected = pkt.uid === this.selectedPacketUid;
        const urgentColor = pkt.progress > 0.72 ? 16730972 : pkt.progress > 0.45 ? 16757575 : 2876626;
        vis.bg.clear();
        vis.bg.fillStyle(791581, 0.94);
        vis.bg.fillRoundedRect(-vis.cardW * 0.5, -vis.cardH * 0.5, vis.cardW, vis.cardH, 8);
        vis.bg.lineStyle(isSelected ? 2.5 : 1.5, isSelected ? 16769940 : urgentColor, 1);
        vis.bg.strokeRoundedRect(-vis.cardW * 0.5, -vis.cardH * 0.5, vis.cardW, vis.cardH, 8);
        const barPad = 8;
        const barW = vis.cardW - barPad * 2;
        const barH = 5;
        const barY = vis.cardH * 0.5 - 9;
        vis.barFill.clear();
        vis.barFill.fillStyle(2043194, 1);
        vis.barFill.fillRoundedRect(-barW * 0.5, barY, barW, barH, 2);
        vis.barFill.fillStyle(urgentColor, 1);
        vis.barFill.fillRoundedRect(-barW * 0.5, barY, barW * (1 - t), barH, 2);
        vis.reticle.clear();
        if (isSelected) {
          const pulse = 3 + Math.sin(this.ambientTime * 7) * 2;
          const rx = vis.cardW * 0.5 + pulse;
          const ry = vis.cardH * 0.5 + pulse;
          vis.reticle.lineStyle(2, 15779678, 0.85);
          vis.reticle.strokeRoundedRect(-rx, -ry, rx * 2, ry * 2, 10);
        }
      }
    }
    onDomeClicked(branch) {
      if (this.screenMode !== "playing" || this.paused) return;
      if (branch === "judicial") {
        this.handleCheckTrigger("judicial_review");
        return;
      }
      soundEngine.playSfx("select_ping", { volume: 0.45 });
      const target = this.getSelectedPacket();
      if (target && CHECK_DEFS[target.scenario.expectedCheck].branch === branch) {
        gameEvents.emit("toast:show", {
          kind: "gold",
          text: `Select exact ${BRANCH_META[branch].short} check button [1\u20134] below!`,
          durationMs: 1800
        });
      }
    }
    handleCheckTrigger(checkId) {
      if (this.screenMode !== "playing" || this.paused) return false;
      const packet = this.getSelectedPacket();
      if (!packet) return false;
      const checkDef = CHECK_DEFS[checkId];
      const isCorrect = packet.scenario.expectedCheck === checkId;
      const pktPos = this.getPacketPosition(packet);
      const checkDomePos = this.domePos[checkDef.branch];
      if (isCorrect) {
        this.stats.correctCount += 1;
        this.stats.streak += 1;
        this.stats.maxStreak = Math.max(this.stats.maxStreak, this.stats.streak);
        this.stats.multiplier = Math.min(5, 1 + Math.floor(this.stats.streak / 3));
        const speedBonus = Math.round((1 - packet.progress) * 60);
        const overrideBonus = checkId === "override" ? this.upgradeRanks.override_relay * 35 : 0;
        const gainedScore = (100 + speedBonus + overrideBonus) * this.stats.multiplier;
        const gainedCredits = 22 + this.upgradeRanks.senate_fasttrack * 15 + this.stats.multiplier * 4;
        this.stats.score += gainedScore;
        this.stats.credits += gainedCredits;
        if (this.stats.score > this.bestScore) {
          this.bestScore = this.stats.score;
          this.stats.bestScore = this.bestScore;
        }
        if (checkId === "judicial_review" && this.upgradeRanks.judicial_amp > 0) {
          this.stats.stability = Math.min(
            this.stats.maxStability,
            this.stats.stability + this.upgradeRanks.judicial_amp * 5
          );
        }
        this.triggerGoldCircuitRipple(checkDomePos, pktPos);
        this.spawnSparks(pktPos.x, pktPos.y, 16769940, 20);
        this.spawnFloatingText(pktPos.x, pktPos.y - 18, `+${gainedScore}`, "#ffe394");
        this.pulseDome(checkDef.branch, 16769940);
        this.goldFlashAlpha = 0.75;
        soundEngine.playSfx("chime_gold", { volume: 0.82, jitter: 0.04 });
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(15);
        }
        gameEvents.emit("check:feedback", { checkId, ok: true });
        gameEvents.emit("toast:show", {
          kind: "gold",
          text: `CIRCUIT STABILIZED \xB7 ${checkDef.shortLabel} (${this.stats.multiplier}x)`,
          durationMs: 1700
        });
        this.removePacket(packet.uid);
        this.waveResolvedCount += 1;
        this.stats.remainingInWave = Math.max(0, this.stats.remainingInWave - 1);
        this.selectMostUrgentPacket();
        this.emitHud();
        return true;
      } else {
        this.stats.wrongCount += 1;
        this.stats.streak = 0;
        this.stats.multiplier = 1;
        const dampMult = Math.max(0.35, 1 - this.upgradeRanks.surge_dampener * 0.22);
        const damage = Math.round(16 * dampMult);
        this.applyStabilityDamage(damage, pktPos);
        const expected = CHECK_DEFS[packet.scenario.expectedCheck];
        gameEvents.emit("check:feedback", { checkId, ok: false });
        gameEvents.emit("toast:show", {
          kind: "alert",
          text: `SEPARATION OF POWERS ALERT! ${packet.scenario.label} requires ${expected.label}.`,
          durationMs: 3200
        });
        this.emitHud();
        return false;
      }
    }
    handlePacketOverload(packet) {
      this.stats.overloadCount += 1;
      this.stats.streak = 0;
      this.stats.multiplier = 1;
      const dampMult = Math.max(0.35, 1 - this.upgradeRanks.surge_dampener * 0.22);
      const damage = Math.round(20 * dampMult);
      this.applyStabilityDamage(damage, this.corePos);
      const expected = CHECK_DEFS[packet.scenario.expectedCheck];
      gameEvents.emit("toast:show", {
        kind: "alert",
        text: `CONDUIT OVERLOAD! ${packet.scenario.label} was unchecked (use ${expected.shortLabel}).`,
        durationMs: 3e3
      });
      this.removePacket(packet.uid);
      this.waveResolvedCount += 1;
      this.stats.remainingInWave = Math.max(0, this.stats.remainingInWave - 1);
      this.selectMostUrgentPacket();
      this.emitHud();
    }
    applyStabilityDamage(amount, impactPos) {
      this.stats.stability = Math.max(0, this.stats.stability - amount);
      this.alertFlashAlpha = 1;
      this.cameras.main.shake(180, 6e-3);
      this.spawnSparks(impactPos.x, impactPos.y, 16730972, 18);
      this.spawnFloatingText(impactPos.x, impactPos.y - 20, `-${amount}% STABILITY`, "#ff6b7b");
      this.ripples.push({
        from: { ...impactPos },
        to: { ...this.corePos },
        progress: 0,
        duration: 0.45,
        color: 16726866,
        width: 8
      });
      soundEngine.playSfx("alert_buzz", { volume: 0.85 });
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([35, 25, 35]);
      }
      if (this.stats.stability <= 0) {
        this.endRun(false);
      }
    }
    completeCurrentWave() {
      soundEngine.playSfx("wave_fanfare", { volume: 0.85 });
      this.goldFlashAlpha = 1;
      this.ripples.push(
        { from: { ...this.domePos.legislative }, to: { ...this.domePos.executive }, progress: 0, duration: 0.75, color: 16769940, width: 9 },
        { from: { ...this.domePos.executive }, to: { ...this.domePos.judicial }, progress: 0, duration: 0.75, color: 16769940, width: 9 },
        { from: { ...this.domePos.judicial }, to: { ...this.domePos.legislative }, progress: 0, duration: 0.75, color: 16769940, width: 9 }
      );
      this.stats.credits += 45 + this.stats.wave * 10;
      this.stats.score += 200 * this.stats.wave;
      if (this.stats.score > this.bestScore) {
        this.bestScore = this.stats.score;
        this.stats.bestScore = this.bestScore;
        void saveState("high_score", this.bestScore);
      }
      if (this.stats.wave >= WAVE_CONFIGS.length) {
        this.endRun(true);
        return;
      }
      this.screenMode = "upgrade";
      this.emitHud();
      this.emitUpgradeSync();
      gameEvents.emit("screen:change", "upgrade", this.getStatsCopy());
    }
    endRun(victory) {
      this.clearAllPackets();
      this.stats.victory = victory;
      this.screenMode = "gameover";
      if (this.stats.score > this.bestScore) {
        this.bestScore = this.stats.score;
        this.stats.bestScore = this.bestScore;
      }
      void saveState("high_score", this.bestScore);
      this.emitHud();
      gameEvents.emit("screen:change", "gameover", this.getStatsCopy());
    }
    triggerGoldCircuitRipple(fromDome, hitPoint) {
      this.ripples.push(
        { from: { ...fromDome }, to: { ...hitPoint }, progress: 0, duration: 0.42, color: 16769940, width: 10 },
        { from: { ...hitPoint }, to: { ...this.corePos }, progress: 0, duration: 0.48, color: 15779678, width: 8 },
        { from: { ...this.corePos }, to: { ...this.domePos.legislative }, progress: 0, duration: 0.58, color: 2876626, width: 5 },
        { from: { ...this.corePos }, to: { ...this.domePos.executive }, progress: 0, duration: 0.58, color: 2876626, width: 5 },
        { from: { ...this.corePos }, to: { ...this.domePos.judicial }, progress: 0, duration: 0.58, color: 2876626, width: 5 }
      );
    }
    pulseDome(branch, tintColor) {
      const sprite = this.domeSprites[branch];
      if (!sprite) return;
      sprite.setTint(tintColor);
      this.tweens.add({
        targets: sprite,
        scaleX: this.domeScale * 1.12,
        scaleY: this.domeScale * 1.12,
        duration: 110,
        yoyo: true,
        ease: "Sine.easeOut",
        onComplete: () => {
          sprite.clearTint();
          sprite.setScale(this.domeScale);
        }
      });
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 75 + Math.random() * 140;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.28,
          size: 2.5 + Math.random() * 3,
          color
        });
      }
    }
    spawnFloatingText(x, y, msg, color) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        color,
        stroke: "#080e14",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(20);
      this.tweens.add({
        targets: txt,
        y: y - 42,
        alpha: 0,
        duration: 850,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    updateRipplesAndSparks(dtSec) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.progress += dtSec / r.duration;
        if (r.progress >= 1) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dtSec;
        s.x += s.vx * dtSec;
        s.y += s.vy * dtSec;
        s.vx *= 0.94;
        s.vy *= 0.94;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
    }
    drawConduitsAndEffects() {
      this.conduitGfx.clear();
      this.effectGfx.clear();
      const leg = this.domePos.legislative;
      const exec = this.domePos.executive;
      const jud = this.domePos.judicial;
      const core = this.corePos;
      this.drawDualConduit(leg, exec, 15779678, 2876626, 0.45);
      this.drawDualConduit(exec, jud, 15779678, 2876626, 0.45);
      this.drawDualConduit(jud, leg, 15779678, 2876626, 0.45);
      this.drawDualConduit(leg, core, 15779678, 2876626, 0.78);
      this.drawDualConduit(exec, core, 16751186, 15779678, 0.78);
      this.drawDualConduit(jud, core, 2876626, 15779678, 0.78);
      const pulseT1 = this.ambientTime * 0.35 % 1;
      const pulseT2 = (this.ambientTime * 0.35 + 0.5) % 1;
      this.drawPulseOrb(leg, exec, pulseT1, 2876626, 4);
      this.drawPulseOrb(exec, jud, pulseT2, 15779678, 4);
      this.drawPulseOrb(jud, leg, pulseT1, 2876626, 4);
      const coreGlowColor = this.stats.stability <= 35 ? 16730972 : 15779678;
      const ringRadius = 56 * (this.coreScale / 0.42);
      const pulseAlpha = 0.25 + 0.15 * Math.sin(this.ambientTime * 4);
      this.conduitGfx.lineStyle(3, coreGlowColor, pulseAlpha);
      this.conduitGfx.strokeCircle(core.x, core.y, ringRadius);
      for (const r of this.ripples) {
        const alpha = Math.max(0, 1 - r.progress);
        const px = import_phaser.default.Math.Linear(r.from.x, r.to.x, r.progress);
        const py = import_phaser.default.Math.Linear(r.from.y, r.to.y, r.progress);
        const tailT = Math.max(0, r.progress - 0.28);
        const tx = import_phaser.default.Math.Linear(r.from.x, r.to.x, tailT);
        const ty = import_phaser.default.Math.Linear(r.from.y, r.to.y, tailT);
        this.effectGfx.lineStyle(r.width * 1.8, r.color, alpha * 0.35);
        this.effectGfx.lineBetween(tx, ty, px, py);
        this.effectGfx.lineStyle(r.width * 0.75, 16777215, alpha * 0.85);
        this.effectGfx.lineBetween(tx, ty, px, py);
        this.effectGfx.fillStyle(r.color, alpha);
        this.effectGfx.fillCircle(px, py, r.width * 1.1);
      }
      for (const s of this.sparks) {
        const a = Math.max(0, 1 - s.life / s.maxLife);
        this.effectGfx.fillStyle(s.color, a);
        this.effectGfx.fillCircle(s.x, s.y, s.size * a);
      }
    }
    drawDualConduit(a, b, outerColor, innerColor, alpha) {
      const surgeAlpha = this.activeHazard === "power_surge" ? 0.25 : 0;
      this.conduitGfx.lineStyle(10, outerColor, 0.14 + surgeAlpha * 0.4);
      this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);
      this.conduitGfx.lineStyle(4, outerColor, alpha * 0.65);
      this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);
      this.conduitGfx.lineStyle(1.6, innerColor, Math.min(1, alpha + 0.15));
      this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);
    }
    drawPulseOrb(a, b, t, color, radius) {
      const x = import_phaser.default.Math.Linear(a.x, b.x, t);
      const y = import_phaser.default.Math.Linear(a.y, b.y, t);
      this.conduitGfx.fillStyle(color, 0.25);
      this.conduitGfx.fillCircle(x, y, radius * 2.1);
      this.conduitGfx.fillStyle(color, 0.9);
      this.conduitGfx.fillCircle(x, y, radius);
    }
    getPacketPosition(packet) {
      const start = this.domePos[packet.sourceBranch];
      return {
        x: import_phaser.default.Math.Linear(start.x, this.corePos.x, packet.progress),
        y: import_phaser.default.Math.Linear(start.y, this.corePos.y, packet.progress)
      };
    }
    getSelectedPacket() {
      if (this.packets.length === 0) return null;
      if (this.selectedPacketUid !== null) {
        const found = this.packets.find((p) => p.uid === this.selectedPacketUid);
        if (found) return found;
      }
      this.selectMostUrgentPacket();
      return this.packets.find((p) => p.uid === this.selectedPacketUid) ?? this.packets[0] ?? null;
    }
    selectMostUrgentPacket() {
      if (this.packets.length === 0) {
        this.selectedPacketUid = null;
        return;
      }
      let best = this.packets[0];
      for (const p of this.packets) {
        if (p.progress > best.progress) best = p;
      }
      this.selectedPacketUid = best.uid;
    }
    cycleSelectedPacket() {
      if (this.packets.length <= 1) return;
      const idx = this.packets.findIndex((p) => p.uid === this.selectedPacketUid);
      const nextIdx = (idx + 1) % this.packets.length;
      this.selectedPacketUid = this.packets[nextIdx].uid;
      soundEngine.playSfx("select_ping", { volume: 0.45 });
      this.syncPacketVisualPositions();
    }
    removePacket(uid) {
      const idx = this.packets.findIndex((p) => p.uid === uid);
      if (idx !== -1) this.packets.splice(idx, 1);
      const vis = this.packetVisuals.get(uid);
      if (vis) {
        vis.container.destroy(true);
        this.packetVisuals.delete(uid);
      }
    }
    clearAllPackets() {
      for (const vis of this.packetVisuals.values()) {
        vis.container.destroy(true);
      }
      this.packetVisuals.clear();
      this.packets = [];
      this.selectedPacketUid = null;
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad || this.screenMode !== "playing" || this.paused) return;
      const map = ["override", "judicial_review", "senate_confirm", "impeach"];
      for (let i = 0; i < 4; i++) {
        const pressed = Boolean(pad.buttons[i]?.pressed);
        if (pressed && !this.lastGamepadButtons[i]) {
          this.handleCheckTrigger(map[i]);
        }
        this.lastGamepadButtons[i] = pressed;
      }
    }
    getStatsCopy() {
      return { ...this.stats };
    }
    emitHud() {
      gameEvents.emit("hud:update", this.getStatsCopy());
    }
    setPaused(p) {
      this.paused = p;
    }
    getSnapshot() {
      const sel = this.getSelectedPacket();
      return {
        screen: this.screenMode,
        score: this.stats.score,
        lives: Math.ceil(this.stats.stability / 20),
        stability: this.stats.stability,
        wave: this.stats.wave,
        streak: this.stats.streak,
        credits: this.stats.credits,
        activePackets: this.packets.length,
        selectedPacketLabel: sel ? sel.scenario.label : null,
        activeHazard: this.activeHazard,
        player: {
          x: Math.round(this.corePos.x),
          y: Math.round(this.corePos.y),
          selectedPacketUid: this.selectedPacketUid
        }
      };
    }
  };

  // src/ui/overlay.ts
  var OverlayUI = class {
    hudTop = document.getElementById("hud-top");
    consoleBottom = document.getElementById("console-bottom");
    consoleHint = document.getElementById("console-hint");
    toastBanner = document.getElementById("toast-banner");
    stabilityText = document.getElementById("hud-stability-text");
    stabilityFill = document.getElementById("hud-stability-fill");
    waveText = document.getElementById("hud-wave");
    remainingText = document.getElementById("hud-remaining");
    scoreText = document.getElementById("hud-score");
    streakText = document.getElementById("hud-streak");
    creditsText = document.getElementById("hud-credits");
    modalTitle = document.getElementById("modal-title");
    modalUpgrade = document.getElementById("modal-upgrade");
    modalRef = document.getElementById("modal-ref");
    modalGameOver = document.getElementById("modal-gameover");
    btnStart = document.getElementById("btn-start");
    btnNextWave = document.getElementById("btn-next-wave");
    btnReplay = document.getElementById("btn-replay");
    btnRef = document.getElementById("btn-ref");
    btnCloseRef = document.getElementById("btn-close-ref");
    btnMute = document.getElementById("btn-mute");
    upgradeEyebrow = document.getElementById("upgrade-eyebrow");
    upgradeCredits = document.getElementById("upgrade-credits");
    upgradeGrid = document.getElementById("upgrade-grid");
    gameoverEyebrow = document.getElementById("gameover-eyebrow");
    gameoverTitle = document.getElementById("gameover-title");
    gameoverDesc = document.getElementById("gameover-desc");
    statScore = document.getElementById("stat-score");
    statBest = document.getElementById("stat-best");
    statAccuracy = document.getElementById("stat-accuracy");
    statStreak = document.getElementById("stat-streak");
    toastTimer = null;
    refOpen = false;
    constructor() {
      this.setupControls();
      this.subscribeEvents();
      this.updatePointerHint();
      this.syncMuteLabel();
    }
    setupControls() {
      this.btnStart.addEventListener("click", () => {
        gameEvents.emit("ui:start");
      });
      this.btnNextWave.addEventListener("click", () => {
        gameEvents.emit("ui:next_wave");
      });
      this.btnReplay.addEventListener("click", () => {
        gameEvents.emit("ui:replay");
      });
      this.btnRef.addEventListener("click", () => this.toggleReferenceModal());
      this.btnCloseRef.addEventListener("click", () => this.toggleReferenceModal(false));
      this.btnMute.addEventListener("click", () => {
        soundEngine.toggleMute();
        this.syncMuteLabel();
      });
      const checkButtons = document.querySelectorAll(".check-btn");
      checkButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const checkId = btn.dataset.check;
          if (checkId) {
            gameEvents.emit("ui:fire_check", checkId);
          }
        });
      });
      window.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && this.modalTitle.classList.contains("active")) {
          e.preventDefault();
          gameEvents.emit("ui:start");
          return;
        }
        if (e.key === "m" || e.key === "M") {
          soundEngine.toggleMute();
          this.syncMuteLabel();
        } else if (e.key === "h" || e.key === "H" || e.key === "?") {
          if (this.hudTop.classList.contains("visible")) {
            this.toggleReferenceModal();
          }
        } else if (e.key === "Escape" && this.refOpen) {
          this.toggleReferenceModal(false);
        }
      });
    }
    subscribeEvents() {
      gameEvents.on("hud:update", (stats) => this.renderHud(stats));
      gameEvents.on("screen:change", (screen, stats) => this.renderScreen(screen, stats));
      gameEvents.on("toast:show", (payload) => this.showToast(payload));
      gameEvents.on("check:feedback", ({ checkId, ok }) => this.flashCheckButton(checkId, ok));
      gameEvents.on("upgrades:sync", (payload) => this.renderUpgrades(payload));
    }
    updatePointerHint() {
      const isTouch = window.matchMedia?.("(pointer: coarse)")?.matches;
      this.consoleHint.textContent = isTouch ? "Tap an action packet or tap its matching institutional check below" : "Click a packet (or Tab to switch) \xB7 Press 1\u20134 or click an institutional check";
    }
    syncMuteLabel() {
      const muted = soundEngine.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    toggleReferenceModal(forceState) {
      this.refOpen = forceState !== void 0 ? forceState : !this.refOpen;
      this.modalRef.classList.toggle("active", this.refOpen);
      gameEvents.emit("ui:pause_toggle", this.refOpen);
    }
    renderHud(stats) {
      this.stabilityText.textContent = `${Math.round(stats.stability)}%`;
      this.stabilityFill.style.width = `${Math.max(0, Math.min(100, stats.stability))}%`;
      this.stabilityFill.classList.toggle("low", stats.stability <= 35);
      this.waveText.textContent = `${stats.wave} / ${stats.totalWaves}`;
      this.remainingText.textContent = String(stats.remainingInWave);
      this.scoreText.textContent = stats.score.toLocaleString();
      this.streakText.textContent = `x${stats.multiplier}${stats.streak > 0 ? ` (${stats.streak})` : ""}`;
      this.creditsText.textContent = String(stats.credits);
    }
    renderScreen(screen, stats) {
      this.refOpen = false;
      this.modalRef.classList.remove("active");
      this.modalTitle.classList.toggle("active", screen === "title");
      this.modalUpgrade.classList.toggle("active", screen === "upgrade");
      this.modalGameOver.classList.toggle("active", screen === "gameover");
      const showHud = screen === "playing" || screen === "upgrade";
      this.hudTop.classList.toggle("visible", showHud);
      this.consoleBottom.classList.toggle("visible", screen === "playing");
      if (screen === "gameover") {
        this.renderGameOver(stats);
      }
    }
    renderUpgrades(payload) {
      this.upgradeEyebrow.textContent = `Wave ${payload.waveCleared} Stabilized \xB7 Next: ${payload.nextWaveTitle}`;
      this.upgradeCredits.textContent = `${payload.credits} Credits`;
      this.upgradeGrid.innerHTML = "";
      for (const def of UPGRADE_DEFS) {
        const rank = payload.ranks[def.id] ?? 0;
        const maxed = !def.isConsumable && rank >= def.maxRank;
        const cost = def.baseCost + rank * def.costStep;
        const canAfford = payload.credits >= cost && !maxed;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div>
          <div class="upgrade-head">
            <span class="upgrade-name">${def.name}</span>
            <span class="upgrade-rank">${def.isConsumable ? "REPAIR" : `RANK ${rank}/${def.maxRank}`}</span>
          </div>
          <div class="upgrade-desc">${def.description}</div>
        </div>
        <button class="buy-btn" type="button" ${canAfford ? "" : "disabled"}>
          ${maxed ? "MAXED OUT" : `INSTALL \xB7 ${cost} CREDITS`}
        </button>
      `;
        const btn = card.querySelector("button");
        btn.addEventListener("click", () => {
          gameEvents.emit("ui:buy_upgrade", def.id);
        });
        this.upgradeGrid.appendChild(card);
      }
    }
    renderGameOver(stats) {
      const totalAttempts = stats.correctCount + stats.wrongCount + stats.overloadCount;
      const accuracy = totalAttempts > 0 ? Math.round(stats.correctCount / totalAttempts * 100) : 0;
      if (stats.victory) {
        this.gameoverEyebrow.textContent = "All 6 Constitutional Waves Stabilized";
        this.gameoverTitle.textContent = "Republic Circuit Balanced!";
        this.gameoverDesc.textContent = "Outstanding constitutional engineering! Every branch overreach was checked cleanly and the Separation of Powers holds strong.";
      } else {
        this.gameoverEyebrow.textContent = `Grid Collapse on Wave ${stats.wave}`;
        this.gameoverTitle.textContent = "Separation of Powers Fault";
        this.gameoverDesc.textContent = "Unchecked institutional actions overloaded the Constitutional Core. Review the checks matrix and reactivate the circuit!";
      }
      this.statScore.textContent = stats.score.toLocaleString();
      this.statBest.textContent = stats.bestScore.toLocaleString();
      this.statAccuracy.textContent = `${accuracy}%`;
      this.statStreak.textContent = String(stats.maxStreak);
    }
    showToast(payload) {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastBanner.className = `banner-toast show ${payload.kind}`;
      this.toastBanner.textContent = payload.text;
      const ms = payload.durationMs ?? 2200;
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("show");
      }, ms);
    }
    flashCheckButton(checkId, ok) {
      const btn = document.querySelector(`.check-btn[data-check="${checkId}"]`);
      if (!btn) return;
      const cls = ok ? "flash-good" : "flash-bad";
      btn.classList.remove("flash-good", "flash-bad");
      void btn.offsetWidth;
      btn.classList.add(cls);
      window.setTimeout(() => btn.classList.remove(cls), 260);
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void soundEngine.preload();
    const circuitScene = new CircuitScene();
    new OverlayUI();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
      backgroundColor: "#0b1117",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [circuitScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          circuitScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          circuitScene.setPaused(false);
        });
      }
    });
    window.game = {
      get state() {
        return circuitScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          circuitScene.stepSimulation(stepDt);
        }
      },
      pause() {
        circuitScene.setPaused(true);
      },
      resume() {
        circuitScene.setPaused(false);
      },
      startGame() {
        circuitScene.startNewRun();
      },
      fireCheck(checkId) {
        return circuitScene.handleCheckTrigger(checkId);
      },
      buyUpgrade(upgradeId) {
        return circuitScene.buyUpgrade(upgradeId);
      },
      nextWave() {
        circuitScene.startNextWave();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU5wRDFmdS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0NpcmN1aXRTY2VuZS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9kYXRhL2Npdmljcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9ldmVudHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmRFbmdpbmUudHMiLCAiLi4vc3JjL3VpL292ZXJsYXkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENpcmN1aXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NpcmN1aXRTY2VuZSc7XG5pbXBvcnQgeyBPdmVybGF5VUkgfSBmcm9tICcuL3VpL292ZXJsYXknO1xuaW1wb3J0IHsgc291bmRFbmdpbmUgfSBmcm9tICcuL2F1ZGlvL3NvdW5kRW5naW5lJztcbmltcG9ydCB7IENoZWNrSWQsIFVwZ3JhZGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEF3YWl0IG9mZmxpbmUgQGZvbnQtZmFjZSB0eXBvZ3JhcGh5IGJlZm9yZSBjcmVhdGluZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgZmFsbGJhY2tcbiAgICB9XG4gIH1cblxuICAvLyBQcmVsb2FkIGF1ZGlvIGJ1ZmZlcnMgaW4gYmFja2dyb3VuZCAocGxheWJhY2sgd2FpdHMgZm9yIGZpcnN0IHVzZXIgZ2VzdHVyZSlcbiAgdm9pZCBzb3VuZEVuZ2luZS5wcmVsb2FkKCk7XG5cbiAgY29uc3QgY2lyY3VpdFNjZW5lID0gbmV3IENpcmN1aXRTY2VuZSgpO1xuICBuZXcgT3ZlcmxheVVJKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAncGhhc2VyLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBiMTExNycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtjaXJjdWl0U2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldmVudCkgPT4ge1xuICAgICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjaXJjdWl0U2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIGNpcmN1aXRTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nIGFuZCBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBjaXJjdWl0U2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY2lyY3VpdFNjZW5lLnN0ZXBTaW11bGF0aW9uKHN0ZXBEdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGNpcmN1aXRTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBjaXJjdWl0U2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGNpcmN1aXRTY2VuZS5zdGFydE5ld1J1bigpO1xuICAgIH0sXG4gICAgZmlyZUNoZWNrKGNoZWNrSWQ6IENoZWNrSWQpIHtcbiAgICAgIHJldHVybiBjaXJjdWl0U2NlbmUuaGFuZGxlQ2hlY2tUcmlnZ2VyKGNoZWNrSWQpO1xuICAgIH0sXG4gICAgYnV5VXBncmFkZSh1cGdyYWRlSWQ6IFVwZ3JhZGVJZCkge1xuICAgICAgcmV0dXJuIGNpcmN1aXRTY2VuZS5idXlVcGdyYWRlKHVwZ3JhZGVJZCk7XG4gICAgfSxcbiAgICBuZXh0V2F2ZSgpIHtcbiAgICAgIGNpcmN1aXRTY2VuZS5zdGFydE5leHRXYXZlKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgQUNUSU9OX1NDRU5BUklPUyxcbiAgQlJBTkNIX01FVEEsXG4gIENIRUNLX0RFRlMsXG4gIFVQR1JBREVfREVGUyxcbiAgV0FWRV9DT05GSUdTLFxufSBmcm9tICcuLi9kYXRhL2Npdmljcyc7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB7IHNvdW5kRW5naW5lIH0gZnJvbSAnLi4vYXVkaW8vc291bmRFbmdpbmUnO1xuaW1wb3J0IHtcbiAgQWN0aXZlUGFja2V0LFxuICBCcmFuY2hJZCxcbiAgQ2hlY2tJZCxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEhhemFyZFR5cGUsXG4gIFJ1blN0YXRzLFxuICBTY3JlZW5Nb2RlLFxuICBVcGdyYWRlSWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFBvaW50MkQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFJpcHBsZVdhdmUge1xuICBmcm9tOiBQb2ludDJEO1xuICB0bzogUG9pbnQyRDtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBhY2tldFZpc3VhbCB7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYmFyRmlsbDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICByZXRpY2xlOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGJyYW5jaFRhZzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHRpdGxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGNsdWVUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgY2FyZFc6IG51bWJlcjtcbiAgY2FyZEg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENpcmN1aXRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2NyZWVuTW9kZTogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcblxuICBwcml2YXRlIHN0YXRzOiBSdW5TdGF0cyA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRzKCk7XG4gIHByaXZhdGUgdXBncmFkZVJhbmtzOiBSZWNvcmQ8VXBncmFkZUlkLCBudW1iZXI+ID0ge1xuICAgIG92ZXJyaWRlX3JlbGF5OiAwLFxuICAgIGp1ZGljaWFsX2FtcDogMCxcbiAgICBzZW5hdGVfZmFzdHRyYWNrOiAwLFxuICAgIHN1cmdlX2RhbXBlbmVyOiAwLFxuICAgIHN0YWJpbGl6ZXJfcmVwYWlyOiAwLFxuICB9O1xuXG4gIC8vIExheW91dCAmIGRpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbmR1aXRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZWZmZWN0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGFsZXJ0T3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgY29yZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkb21lU3ByaXRlczogUmVjb3JkPEJyYW5jaElkLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0ge30gYXMgUmVjb3JkPFxuICAgIEJyYW5jaElkLFxuICAgIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVxuICA+O1xuICBwcml2YXRlIGRvbWVMYWJlbHM6IFJlY29yZDxCcmFuY2hJZCwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0ge30gYXMgUmVjb3JkPFxuICAgIEJyYW5jaElkLFxuICAgIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0XG4gID47XG4gIHByaXZhdGUgZG9tZVBvczogUmVjb3JkPEJyYW5jaElkLCBQb2ludDJEPiA9IHtcbiAgICBsZWdpc2xhdGl2ZTogeyB4OiAzMjAsIHk6IDIwMCB9LFxuICAgIGV4ZWN1dGl2ZTogeyB4OiA5NjAsIHk6IDIwMCB9LFxuICAgIGp1ZGljaWFsOiB7IHg6IDY0MCwgeTogNTQwIH0sXG4gIH07XG4gIHByaXZhdGUgY29yZVBvczogUG9pbnQyRCA9IHsgeDogNjQwLCB5OiAzNDAgfTtcbiAgcHJpdmF0ZSBkb21lU2NhbGUgPSAwLjM0O1xuICBwcml2YXRlIGNvcmVTY2FsZSA9IDAuNDI7XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHBhY2tldHM6IEFjdGl2ZVBhY2tldFtdID0gW107XG4gIHByaXZhdGUgcGFja2V0VmlzdWFscyA9IG5ldyBNYXA8bnVtYmVyLCBQYWNrZXRWaXN1YWw+KCk7XG4gIHByaXZhdGUgbmV4dFBhY2tldFVpZCA9IDE7XG4gIHByaXZhdGUgc2VsZWN0ZWRQYWNrZXRVaWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgd2F2ZVNwYXduZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgd2F2ZVJlc29sdmVkQ291bnQgPSAwO1xuICBwcml2YXRlIHNwYXduVGltZXJTZWMgPSAwO1xuICBwcml2YXRlIGFtYmllbnRUaW1lID0gMDtcbiAgcHJpdmF0ZSBoYXphcmRUaW1lclNlYyA9IDA7XG4gIHByaXZhdGUgYWN0aXZlSGF6YXJkOiBIYXphcmRUeXBlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGF6YXJkUmVtYWluaW5nU2VjID0gMDtcbiAgcHJpdmF0ZSBhbGVydEZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGdvbGRGbGFzaEFscGhhID0gMDtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2UsIGZhbHNlXTtcbiAgcHJpdmF0ZSBzY2VuYXJpb1F1ZXVlOiBudW1iZXJbXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFN0YXJ0ID0gKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpO1xuICBwcml2YXRlIGJvdW5kRmlyZUNoZWNrID0gKGlkOiBDaGVja0lkKSA9PiB0aGlzLmhhbmRsZUNoZWNrVHJpZ2dlcihpZCk7XG4gIHByaXZhdGUgYm91bmRCdXlVcGdyYWRlID0gKGlkOiBVcGdyYWRlSWQpID0+IHRoaXMuYnV5VXBncmFkZShpZCk7XG4gIHByaXZhdGUgYm91bmROZXh0V2F2ZSA9ICgpID0+IHRoaXMuc3RhcnROZXh0V2F2ZSgpO1xuICBwcml2YXRlIGJvdW5kUmVwbGF5ID0gKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpO1xuICBwcml2YXRlIGJvdW5kUGF1c2VUb2dnbGUgPSAocDogYm9vbGVhbikgPT4ge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NpcmN1aXRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hcmJsZV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvbWFyYmxlX2NpcmN1aXRfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkb21lX2xlZ2lzbGF0aXZlJywgJ2Fzc2V0cy9zcHJpdGVzL2RvbWVfbGVnaXNsYXRpdmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkb21lX2V4ZWN1dGl2ZScsICdhc3NldHMvc3ByaXRlcy9kb21lX2V4ZWN1dGl2ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RvbWVfanVkaWNpYWwnLCAnYXNzZXRzL3Nwcml0ZXMvZG9tZV9qdWRpY2lhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvcmVfbmV4dXMnLCAnYXNzZXRzL3Nwcml0ZXMvY29yZV9uZXh1cy5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldFJ1bnRpbWVTdGF0ZSgpO1xuXG4gICAgLy8gTG9hZCBwZXJzaXN0ZWQgYmVzdCBzY29yZSBzYWZlbHlcbiAgICB2b2lkIGxvYWRTdGF0ZTxudW1iZXI+KCdoaWdoX3Njb3JlJywgMCkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoc2F2ZWQpICYmIHNhdmVkID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgICAgdGhpcy5iZXN0U2NvcmUgPSBzYXZlZDtcbiAgICAgICAgdGhpcy5zdGF0cy5iZXN0U2NvcmUgPSBzYXZlZDtcbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdtYXJibGVfYmcnKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIENvbmR1aXRzICYgYW5pbWF0ZWQgcHVsc2VzXG4gICAgdGhpcy5jb25kdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIENlbnRyYWwgQ29uc3RpdHV0aW9uYWwgQ29yZSBOZXh1c1xuICAgIHRoaXMuY29yZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb3JlX25leHVzJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBUaHJlZSBNYXJibGUgRG9tZXNcbiAgICBjb25zdCBicmFuY2hlczogQnJhbmNoSWRbXSA9IFsnbGVnaXNsYXRpdmUnLCAnZXhlY3V0aXZlJywgJ2p1ZGljaWFsJ107XG4gICAgZm9yIChjb25zdCBiIG9mIGJyYW5jaGVzKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgYGRvbWVfJHtifWApXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoNSlcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMub25Eb21lQ2xpY2tlZChiKSk7XG4gICAgICB0aGlzLmRvbWVTcHJpdGVzW2JdID0gc3ByaXRlO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIEJSQU5DSF9NRVRBW2JdLm5hbWUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgICBjb2xvcjogQlJBTkNIX01FVEFbYl0uaGV4LFxuICAgICAgICAgIHN0cm9rZTogJyMwNzBjMTEnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICB0aGlzLmRvbWVMYWJlbHNbYl0gPSBsYWJlbDtcbiAgICB9XG5cbiAgICAvLyBWRlggZ3JhcGhpY3MgbGF5ZXIgKHJpcHBsZXMgJiBzcGFya3MgYWJvdmUgZG9tZXMsIGJlbG93IHBhY2tldHMpXG4gICAgdGhpcy5lZmZlY3RHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gQWxlcnQgcmVkIHNjcmVlbiBmbGFzaCBvdmVybGF5XG4gICAgdGhpcy5hbGVydE92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCwgMHhmZjJiNDQsIDApXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoMjUpO1xuXG4gICAgLy8gTGF5b3V0IGZvciBjdXJyZW50IHZpZXdwb3J0XG4gICAgdGhpcy5sYXlvdXRDaXJjdWl0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIFJlc2l6ZSBoYW5kbGluZ1xuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRDaXJjdWl0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tT05FJywgKCkgPT4gdGhpcy5oYW5kbGVDaGVja1RyaWdnZXIoJ292ZXJyaWRlJykpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVRXTycsICgpID0+IHRoaXMuaGFuZGxlQ2hlY2tUcmlnZ2VyKCdqdWRpY2lhbF9yZXZpZXcnKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVEhSRUUnLCAoKSA9PiB0aGlzLmhhbmRsZUNoZWNrVHJpZ2dlcignc2VuYXRlX2NvbmZpcm0nKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tRk9VUicsICgpID0+IHRoaXMuaGFuZGxlQ2hlY2tUcmlnZ2VyKCdpbXBlYWNoJykpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVRBQicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY3ljbGVTZWxlY3RlZFBhY2tldCgpO1xuICAgIH0pO1xuXG4gICAgLy8gRXZlbnQgYnVzIGJpbmRpbmdzXG4gICAgZ2FtZUV2ZW50cy5vbigndWk6c3RhcnQnLCB0aGlzLmJvdW5kU3RhcnQpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOmZpcmVfY2hlY2snLCB0aGlzLmJvdW5kRmlyZUNoZWNrKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpidXlfdXBncmFkZScsIHRoaXMuYm91bmRCdXlVcGdyYWRlKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpuZXh0X3dhdmUnLCB0aGlzLmJvdW5kTmV4dFdhdmUpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnJlcGxheScsIHRoaXMuYm91bmRSZXBsYXkpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnBhdXNlX3RvZ2dsZScsIHRoaXMuYm91bmRQYXVzZVRvZ2dsZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICBnYW1lRXZlbnRzLm9mZigndWk6c3RhcnQnLCB0aGlzLmJvdW5kU3RhcnQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOmZpcmVfY2hlY2snLCB0aGlzLmJvdW5kRmlyZUNoZWNrKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpidXlfdXBncmFkZScsIHRoaXMuYm91bmRCdXlVcGdyYWRlKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpuZXh0X3dhdmUnLCB0aGlzLmJvdW5kTmV4dFdhdmUpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnJlcGxheScsIHRoaXMuYm91bmRSZXBsYXkpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnBhdXNlX3RvZ2dsZScsIHRoaXMuYm91bmRQYXVzZVRvZ2dsZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnc2NyZWVuOmNoYW5nZScsICd0aXRsZScsIHRoaXMuZ2V0U3RhdHNDb3B5KCkpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsU3RhdHMoKTogUnVuU3RhdHMge1xuICAgIHJldHVybiB7XG4gICAgICBzY29yZTogMCxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBzdGFiaWxpdHk6IDEwMCxcbiAgICAgIG1heFN0YWJpbGl0eTogMTAwLFxuICAgICAgc3RyZWFrOiAwLFxuICAgICAgbWF4U3RyZWFrOiAwLFxuICAgICAgbXVsdGlwbGllcjogMSxcbiAgICAgIGNyZWRpdHM6IDAsXG4gICAgICB3YXZlOiAxLFxuICAgICAgdG90YWxXYXZlczogV0FWRV9DT05GSUdTLmxlbmd0aCxcbiAgICAgIHJlbWFpbmluZ0luV2F2ZTogV0FWRV9DT05GSUdTWzBdLnBhY2tldENvdW50LFxuICAgICAgY29ycmVjdENvdW50OiAwLFxuICAgICAgd3JvbmdDb3VudDogMCxcbiAgICAgIG92ZXJsb2FkQ291bnQ6IDAsXG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFJ1bnRpbWVTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyQWxsUGFja2V0cygpO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5hY3RpdmVIYXphcmQgPSBudWxsO1xuICAgIHRoaXMuaGF6YXJkUmVtYWluaW5nU2VjID0gMDtcbiAgICB0aGlzLmFsZXJ0Rmxhc2hBbHBoYSA9IDA7XG4gICAgdGhpcy5nb2xkRmxhc2hBbHBoYSA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLm5leHRQYWNrZXRVaWQgPSAxO1xuICAgIHRoaXMuc2VsZWN0ZWRQYWNrZXRVaWQgPSBudWxsO1xuICAgIHRoaXMuc3RhdHMgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0cygpO1xuICAgIHRoaXMudXBncmFkZVJhbmtzID0ge1xuICAgICAgb3ZlcnJpZGVfcmVsYXk6IDAsXG4gICAgICBqdWRpY2lhbF9hbXA6IDAsXG4gICAgICBzZW5hdGVfZmFzdHRyYWNrOiAwLFxuICAgICAgc3VyZ2VfZGFtcGVuZXI6IDAsXG4gICAgICBzdGFiaWxpemVyX3JlcGFpcjogMCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRDaXJjdWl0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZVcgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMjQwLCBoKTtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ1Nwcml0ZSkge1xuICAgICAgdGhpcy5iZ1Nwcml0ZS5zZXRQb3NpdGlvbihzYWZlVyAqIDAuNSwgc2FmZUggKiAwLjUpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gc2FmZVcgLyB0aGlzLmJnU3ByaXRlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gc2FmZUggLyB0aGlzLmJnU3ByaXRlLmhlaWdodDtcbiAgICAgIHRoaXMuYmdTcHJpdGUuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hbGVydE92ZXJsYXkpIHtcbiAgICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldFNpemUoc2FmZVcsIHNhZmVIKTtcbiAgICB9XG5cbiAgICAvLyBSZXNlcnZlIHNhZmUgdmVydGljYWwgbWFyZ2lucyBmb3IgVG9wIEhVRCBhbmQgQm90dG9tIENvbnNvbGVcbiAgICBjb25zdCBpc1Nob3J0ID0gc2FmZUggPCA0NjA7XG4gICAgY29uc3QgdG9wTWFyZ2luID0gaXNTaG9ydCA/IDU2IDogNzg7XG4gICAgY29uc3QgYm90dG9tTWFyZ2luID0gaXNTaG9ydCA/IDc0IDogMTEyO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxNDAsIHNhZmVIIC0gdG9wTWFyZ2luIC0gYm90dG9tTWFyZ2luKTtcbiAgICBjb25zdCB1c2FibGVXID0gTWF0aC5tYXgoMjgwLCBzYWZlVyAtIDQwKTtcblxuICAgIGNvbnN0IGN4ID0gc2FmZVcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0b3BNYXJnaW4gKyB1c2FibGVIICogMC41O1xuICAgIHRoaXMuY29yZVBvcyA9IHsgeDogY3gsIHk6IGN5ICsgdXNhYmxlSCAqIDAuMDMgfTtcblxuICAgIGNvbnN0IHJhZGl1c1ggPSBNYXRoLm1pbih1c2FibGVXICogMC4zNCwgdXNhYmxlSCAqIDAuNTgsIDM0MCk7XG4gICAgY29uc3QgcmFkaXVzWSA9IE1hdGgubWluKHVzYWJsZUggKiAwLjM4LCAyMDApO1xuXG4gICAgLy8gVHJpYW5nbGUgYXJyYW5nZW1lbnQ6IExlZ2lzbGF0aXZlIHRvcC1sZWZ0LCBFeGVjdXRpdmUgdG9wLXJpZ2h0LCBKdWRpY2lhbCBib3R0b20tY2VudGVyXG4gICAgdGhpcy5kb21lUG9zLmxlZ2lzbGF0aXZlID0ge1xuICAgICAgeDogY3ggLSByYWRpdXNYLFxuICAgICAgeTogY3kgLSByYWRpdXNZICogMC42MixcbiAgICB9O1xuICAgIHRoaXMuZG9tZVBvcy5leGVjdXRpdmUgPSB7XG4gICAgICB4OiBjeCArIHJhZGl1c1gsXG4gICAgICB5OiBjeSAtIHJhZGl1c1kgKiAwLjYyLFxuICAgIH07XG4gICAgdGhpcy5kb21lUG9zLmp1ZGljaWFsID0ge1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSArIHJhZGl1c1kgKiAwLjg4LFxuICAgIH07XG5cbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih1c2FibGVXLCB1c2FibGVIKTtcbiAgICB0aGlzLmRvbWVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKG1pbkRpbSAvIDE1NTAsIDAuMTksIDAuMzQpO1xuICAgIHRoaXMuY29yZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAobWluRGltIC8gMTE1MCwgMC4yNCwgMC40NCk7XG5cbiAgICBpZiAodGhpcy5jb3JlU3ByaXRlKSB7XG4gICAgICB0aGlzLmNvcmVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5jb3JlUG9zLngsIHRoaXMuY29yZVBvcy55KS5zZXRTY2FsZSh0aGlzLmNvcmVTY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgbGFiZWxGb250UHggPSBpc1Nob3J0ID8gMTEgOiAxNDtcbiAgICBjb25zdCBicmFuY2hlczogQnJhbmNoSWRbXSA9IFsnbGVnaXNsYXRpdmUnLCAnZXhlY3V0aXZlJywgJ2p1ZGljaWFsJ107XG4gICAgZm9yIChjb25zdCBiIG9mIGJyYW5jaGVzKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmRvbWVTcHJpdGVzW2JdO1xuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmRvbWVMYWJlbHNbYl07XG4gICAgICBpZiAoIXNwcml0ZSB8fCAhbGFiZWwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcCA9IHRoaXMuZG9tZVBvc1tiXTtcbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihwLngsIHAueSkuc2V0U2NhbGUodGhpcy5kb21lU2NhbGUpO1xuICAgICAgY29uc3QgaGFsZkggPSAoc3ByaXRlLmhlaWdodCAqIHRoaXMuZG9tZVNjYWxlKSAqIDAuMzg7XG4gICAgICAvLyBQbGFjZSBKdWRpY2lhbCBsYWJlbCBjbGVhbmx5IGFib3ZlIGl0cyBkb21lIHNvIGl0IG5ldmVyIGNvbGxpZGVzIHdpdGggdGhlIGJvdHRvbSBjb25zb2xlXG4gICAgICBjb25zdCBsYWJlbE9mZnNldFkgPSBiID09PSAnanVkaWNpYWwnID8gLWhhbGZIIC0gMjAgOiBoYWxmSCArIDQ7XG4gICAgICBsYWJlbFxuICAgICAgICAuc2V0UG9zaXRpb24ocC54LCBwLnkgKyBsYWJlbE9mZnNldFkpXG4gICAgICAgIC5zZXRGb250U2l6ZShgJHtsYWJlbEZvbnRQeH1weGApO1xuICAgIH1cblxuICAgIC8vIFJlcG9zaXRpb24gYWN0aXZlIHBhY2tldHMgaW1tZWRpYXRlbHlcbiAgICB0aGlzLnN5bmNQYWNrZXRWaXN1YWxQb3NpdGlvbnMoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICBzb3VuZEVuZ2luZS51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHNvdW5kRW5naW5lLnBsYXlTZngoJ3VwZ3JhZGVfY2xpY2snLCB7IHZvbHVtZTogMC43IH0pO1xuXG4gICAgdGhpcy5yZXNldFJ1bnRpbWVTdGF0ZSgpO1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmJlZ2luV2F2ZSgxKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NjcmVlbjpjaGFuZ2UnLCAncGxheWluZycsIHRoaXMuZ2V0U3RhdHNDb3B5KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbldhdmUod2F2ZU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2ZnID0gV0FWRV9DT05GSUdTW01hdGgubWluKHdhdmVOdW0gLSAxLCBXQVZFX0NPTkZJR1MubGVuZ3RoIC0gMSldO1xuICAgIHRoaXMuc3RhdHMud2F2ZSA9IHdhdmVOdW07XG4gICAgdGhpcy5zdGF0cy5yZW1haW5pbmdJbldhdmUgPSBjZmcucGFja2V0Q291bnQ7XG4gICAgdGhpcy53YXZlU3Bhd25lZENvdW50ID0gMDtcbiAgICB0aGlzLndhdmVSZXNvbHZlZENvdW50ID0gMDtcbiAgICB0aGlzLnNwYXduVGltZXJTZWMgPSAwLjg7IC8vIFNwYXduIGZpcnN0IHBhY2tldCBxdWlja2x5IHNvIGdhbWVwbGF5IHN0YXJ0cyBpbW1lZGlhdGVseVxuICAgIHRoaXMuYWN0aXZlSGF6YXJkID0gbnVsbDtcbiAgICB0aGlzLmhhemFyZFJlbWFpbmluZ1NlYyA9IDA7XG4gICAgdGhpcy5oYXphcmRUaW1lclNlYyA9IGNmZy5oYXphcmRzLmxlbmd0aCA+IDAgPyA2LjUgOiA5OTk7XG4gICAgdGhpcy5idWlsZFNjZW5hcmlvUXVldWUod2F2ZU51bSwgY2ZnLnBhY2tldENvdW50KTtcblxuICAgIGdhbWVFdmVudHMuZW1pdCgnaGF6YXJkOmNoYW5nZScsIG51bGwpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgIGtpbmQ6ICdnb2xkJyxcbiAgICAgIHRleHQ6IGBXQVZFICR7d2F2ZU51bX06ICR7Y2ZnLnRpdGxlLnRvVXBwZXJDYXNlKCl9YCxcbiAgICAgIGR1cmF0aW9uTXM6IDI0MDAsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2NlbmFyaW9RdWV1ZSh3YXZlTnVtOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBlbGlnaWJsZSA9IEFDVElPTl9TQ0VOQVJJT1MubWFwKChzLCBpZHgpID0+ICh7IHMsIGlkeCB9KSkuZmlsdGVyKFxuICAgICAgKGl0ZW0pID0+IGl0ZW0ucy5taW5XYXZlIDw9IHdhdmVOdW1cbiAgICApO1xuICAgIHRoaXMuc2NlbmFyaW9RdWV1ZSA9IFtdO1xuXG4gICAgLy8gRW5zdXJlIHdhdmUgMSB0ZWFjaGVzIGFsbCA0IGNvcmUgY2hlY2tzIGNsZWFubHkgZmlyc3RcbiAgICBpZiAod2F2ZU51bSA9PT0gMSkge1xuICAgICAgdGhpcy5zY2VuYXJpb1F1ZXVlLnB1c2goMCwgMSwgMiwgMyk7XG4gICAgfVxuXG4gICAgd2hpbGUgKHRoaXMuc2NlbmFyaW9RdWV1ZS5sZW5ndGggPCBjb3VudCkge1xuICAgICAgY29uc3QgcGljayA9IGVsaWdpYmxlW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGVsaWdpYmxlLmxlbmd0aCldLmlkeDtcbiAgICAgIC8vIEF2b2lkIHJlcGVhdGluZyB0aGUgZXhhY3Qgc2FtZSBzY2VuYXJpbyBiYWNrLXRvLWJhY2tcbiAgICAgIGlmIChcbiAgICAgICAgdGhpcy5zY2VuYXJpb1F1ZXVlLmxlbmd0aCA+IDAgJiZcbiAgICAgICAgdGhpcy5zY2VuYXJpb1F1ZXVlW3RoaXMuc2NlbmFyaW9RdWV1ZS5sZW5ndGggLSAxXSA9PT0gcGljayAmJlxuICAgICAgICBlbGlnaWJsZS5sZW5ndGggPiAxXG4gICAgICApIHtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLnNjZW5hcmlvUXVldWUucHVzaChwaWNrKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXh0V2F2ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAndXBncmFkZScpIHJldHVybjtcbiAgICBzb3VuZEVuZ2luZS5wbGF5U2Z4KCd1cGdyYWRlX2NsaWNrJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5iZWdpbldhdmUodGhpcy5zdGF0cy53YXZlICsgMSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzY3JlZW46Y2hhbmdlJywgJ3BsYXlpbmcnLCB0aGlzLmdldFN0YXRzQ29weSgpKTtcbiAgfVxuXG4gIHB1YmxpYyBidXlVcGdyYWRlKHVwZ3JhZGVJZDogVXBncmFkZUlkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3VwZ3JhZGUnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZGVmID0gVVBHUkFERV9ERUZTLmZpbmQoKHUpID0+IHUuaWQgPT09IHVwZ3JhZGVJZCk7XG4gICAgaWYgKCFkZWYpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCByYW5rID0gdGhpcy51cGdyYWRlUmFua3NbdXBncmFkZUlkXTtcbiAgICBpZiAocmFuayA+PSBkZWYubWF4UmFuaykgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY29zdCA9IGRlZi5iYXNlQ29zdCArIHJhbmsgKiBkZWYuY29zdFN0ZXA7XG4gICAgaWYgKHRoaXMuc3RhdHMuY3JlZGl0cyA8IGNvc3QpIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChkZWYuaXNDb25zdW1hYmxlICYmIHRoaXMuc3RhdHMuc3RhYmlsaXR5ID49IHRoaXMuc3RhdHMubWF4U3RhYmlsaXR5KSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0cy5jcmVkaXRzIC09IGNvc3Q7XG4gICAgdGhpcy51cGdyYWRlUmFua3NbdXBncmFkZUlkXSArPSAxO1xuXG4gICAgaWYgKHVwZ3JhZGVJZCA9PT0gJ3N0YWJpbGl6ZXJfcmVwYWlyJykge1xuICAgICAgdGhpcy5zdGF0cy5zdGFiaWxpdHkgPSBNYXRoLm1pbih0aGlzLnN0YXRzLm1heFN0YWJpbGl0eSwgdGhpcy5zdGF0cy5zdGFiaWxpdHkgKyAyMik7XG4gICAgfVxuXG4gICAgc291bmRFbmdpbmUucGxheVNmeCgndXBncmFkZV9jbGljaycsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgdGhpcy5lbWl0VXBncmFkZVN5bmMoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFVwZ3JhZGVTeW5jKCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHRDZmcgPSBXQVZFX0NPTkZJR1NbTWF0aC5taW4odGhpcy5zdGF0cy53YXZlLCBXQVZFX0NPTkZJR1MubGVuZ3RoIC0gMSldO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndXBncmFkZXM6c3luYycsIHtcbiAgICAgIGNyZWRpdHM6IHRoaXMuc3RhdHMuY3JlZGl0cyxcbiAgICAgIHJhbmtzOiB7IC4uLnRoaXMudXBncmFkZVJhbmtzIH0sXG4gICAgICB3YXZlQ2xlYXJlZDogdGhpcy5zdGF0cy53YXZlLFxuICAgICAgbmV4dFdhdmVUaXRsZTogbmV4dENmZyA/IG5leHRDZmcudGl0bGUgOiAnRmluYWwgV2F2ZScsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdFNlYyk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGR0U2VjLCAwLjI1KSk7XG4gICAgdGhpcy5hbWJpZW50VGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBHZW50bGUgY29yZSBuZXh1cyByb3RhdGlvblxuICAgIGlmICh0aGlzLmNvcmVTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHNwaW5TcGVlZCA9IHRoaXMuYWN0aXZlSGF6YXJkID09PSAncG93ZXJfc3VyZ2UnID8gMC45IDogMC4yODtcbiAgICAgIHRoaXMuY29yZVNwcml0ZS5yb3RhdGlvbiArPSBzcGluU3BlZWQgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgLy8gRGVjYXkgc2NyZWVuIGZsYXNoZXNcbiAgICBpZiAodGhpcy5hbGVydEZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmFsZXJ0Rmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuYWxlcnRGbGFzaEFscGhhIC0gY2xhbXBlZER0ICogMi4xKTtcbiAgICAgIHRoaXMuYWxlcnRPdmVybGF5Py5zZXRGaWxsU3R5bGUoMHhmZjJiNDQsIHRoaXMuYWxlcnRGbGFzaEFscGhhICogMC4zNCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmdvbGRGbGFzaEFscGhhID4gMCkge1xuICAgICAgdGhpcy5nb2xkRmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuZ29sZEZsYXNoQWxwaGEgLSBjbGFtcGVkRHQgKiAyLjUpO1xuICAgICAgdGhpcy5hbGVydE92ZXJsYXk/LnNldEZpbGxTdHlsZSgweGY2ZDM3NCwgdGhpcy5nb2xkRmxhc2hBbHBoYSAqIDAuMTgpO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgcmlwcGxlcyAmIHNwYXJrc1xuICAgIHRoaXMudXBkYXRlUmlwcGxlc0FuZFNwYXJrcyhjbGFtcGVkRHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy51cGRhdGVHYW1lcGxheShjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0NvbmR1aXRzQW5kRWZmZWN0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVHYW1lcGxheShkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2ZnID0gV0FWRV9DT05GSUdTW01hdGgubWluKHRoaXMuc3RhdHMud2F2ZSAtIDEsIFdBVkVfQ09ORklHUy5sZW5ndGggLSAxKV07XG5cbiAgICAvLyBIYXphcmQgbGlmZWN5Y2xlXG4gICAgaWYgKHRoaXMuYWN0aXZlSGF6YXJkKSB7XG4gICAgICB0aGlzLmhhemFyZFJlbWFpbmluZ1NlYyAtPSBkdFNlYztcbiAgICAgIGlmICh0aGlzLmhhemFyZFJlbWFpbmluZ1NlYyA8PSAwKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlSGF6YXJkID0gbnVsbDtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdoYXphcmQ6Y2hhbmdlJywgbnVsbCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChjZmcuaGF6YXJkcy5sZW5ndGggPiAwICYmIHRoaXMud2F2ZVNwYXduZWRDb3VudCA+PSAyICYmIHRoaXMud2F2ZVNwYXduZWRDb3VudCA8IGNmZy5wYWNrZXRDb3VudCkge1xuICAgICAgdGhpcy5oYXphcmRUaW1lclNlYyAtPSBkdFNlYztcbiAgICAgIGlmICh0aGlzLmhhemFyZFRpbWVyU2VjIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyV2F2ZUhhemFyZChjZmcuaGF6YXJkcyk7XG4gICAgICAgIHRoaXMuaGF6YXJkVGltZXJTZWMgPSAxMC41O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIHBhY2tldHNcbiAgICBpZiAodGhpcy53YXZlU3Bhd25lZENvdW50IDwgY2ZnLnBhY2tldENvdW50ICYmIHRoaXMucGFja2V0cy5sZW5ndGggPCBjZmcubWF4Q29uY3VycmVudCkge1xuICAgICAgdGhpcy5zcGF3blRpbWVyU2VjIC09IGR0U2VjO1xuICAgICAgaWYgKHRoaXMuc3Bhd25UaW1lclNlYyA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25OZXh0UGFja2V0KGNmZyk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lclNlYyA9IGNmZy5zcGF3bkludGVydmFsU2VjO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgYWN0aXZlIHBhY2tldHMgYWxvbmcgY29uZHVpdHNcbiAgICBjb25zdCBkYW1wZW5lclJhbmsgPSB0aGlzLnVwZ3JhZGVSYW5rcy5zdXJnZV9kYW1wZW5lcjtcbiAgICBjb25zdCBzdXJnZVNwZWVkQm9vc3QgPSB0aGlzLmFjdGl2ZUhhemFyZCA9PT0gJ3Bvd2VyX3N1cmdlJyA/IE1hdGgubWF4KDEuMDgsIDEuMzIgLSBkYW1wZW5lclJhbmsgKiAwLjA4KSA6IDEuMDtcbiAgICBjb25zdCBncmlkbG9ja0ZhY3RvciA9IHRoaXMuYWN0aXZlSGF6YXJkID09PSAnZ3JpZGxvY2snID8gMC43MiA6IDEuMDtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhY2tldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHBrdCA9IHRoaXMucGFja2V0c1tpXTtcbiAgICAgIGNvbnN0IHN0ZXAgPSBkdFNlYyAqIHN1cmdlU3BlZWRCb29zdCAqIGdyaWRsb2NrRmFjdG9yO1xuICAgICAgcGt0LmVsYXBzZWRTZWMgKz0gc3RlcDtcbiAgICAgIHBrdC5wcm9ncmVzcyA9IE1hdGgubWluKDEsIHBrdC5lbGFwc2VkU2VjIC8gcGt0LmR1cmF0aW9uU2VjKTtcbiAgICAgIHBrdC5pc1N1cmdlQWZmZWN0ZWQgPSB0aGlzLmFjdGl2ZUhhemFyZCA9PT0gJ3Bvd2VyX3N1cmdlJztcblxuICAgICAgaWYgKHBrdC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlUGFja2V0T3ZlcmxvYWQocGt0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBtb3N0IHVyZ2VudCBwYWNrZXQgaWYgbm9uZSBzZWxlY3RlZFxuICAgIGlmICh0aGlzLnNlbGVjdGVkUGFja2V0VWlkID09PSBudWxsIHx8ICF0aGlzLnBhY2tldHMuc29tZSgocCkgPT4gcC51aWQgPT09IHRoaXMuc2VsZWN0ZWRQYWNrZXRVaWQpKSB7XG4gICAgICB0aGlzLnNlbGVjdE1vc3RVcmdlbnRQYWNrZXQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNQYWNrZXRWaXN1YWxQb3NpdGlvbnMoKTtcblxuICAgIC8vIENoZWNrIHdhdmUgY29tcGxldGlvblxuICAgIGlmICh0aGlzLndhdmVSZXNvbHZlZENvdW50ID49IGNmZy5wYWNrZXRDb3VudCAmJiB0aGlzLnBhY2tldHMubGVuZ3RoID09PSAwICYmIHRoaXMuc3RhdHMuc3RhYmlsaXR5ID4gMCkge1xuICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRXYXZlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyV2F2ZUhhemFyZChwb29sOiBIYXphcmRUeXBlW10pOiB2b2lkIHtcbiAgICBjb25zdCBoYXphcmQgPSBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG4gICAgc291bmRFbmdpbmUucGxheVNmeCgnaGF6YXJkX3N1cmdlJywgeyB2b2x1bWU6IDAuNzIgfSk7XG5cbiAgICBpZiAoaGF6YXJkID09PSAnZHVhbF9icmFuY2gnKSB7XG4gICAgICBjb25zdCBjZmcgPSBXQVZFX0NPTkZJR1NbTWF0aC5taW4odGhpcy5zdGF0cy53YXZlIC0gMSwgV0FWRV9DT05GSUdTLmxlbmd0aCAtIDEpXTtcbiAgICAgIGlmICh0aGlzLndhdmVTcGF3bmVkQ291bnQgPCBjZmcucGFja2V0Q291bnQpIHtcbiAgICAgICAgdGhpcy5zcGF3bk5leHRQYWNrZXQoY2ZnKTtcbiAgICAgIH1cbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAga2luZDogJ2hhemFyZCcsXG4gICAgICAgIHRleHQ6ICdEVUFMLUJSQU5DSCBDUklTSVM6IFR3byBjb25zdGl0dXRpb25hbCBhY3Rpb25zIGFjdGl2ZSEnLFxuICAgICAgICBkdXJhdGlvbk1zOiAyODAwLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdkdWFsX2JyYW5jaCc7XG4gICAgICB0aGlzLmhhemFyZFJlbWFpbmluZ1NlYyA9IDQuNTtcbiAgICB9IGVsc2UgaWYgKGhhemFyZCA9PT0gJ3Bvd2VyX3N1cmdlJykge1xuICAgICAgdGhpcy5hY3RpdmVIYXphcmQgPSAncG93ZXJfc3VyZ2UnO1xuICAgICAgdGhpcy5oYXphcmRSZW1haW5pbmdTZWMgPSA2LjA7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0OnNob3cnLCB7XG4gICAgICAgIGtpbmQ6ICdoYXphcmQnLFxuICAgICAgICB0ZXh0OiAnUE9XRVIgU1VSR0U6IENvbmR1aXQgdmVsb2NpdHkgYm9vc3RlZCBmb3IgNnMhJyxcbiAgICAgICAgZHVyYXRpb25NczogMjYwMCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZUhhemFyZCA9ICdncmlkbG9jayc7XG4gICAgICB0aGlzLmhhemFyZFJlbWFpbmluZ1NlYyA9IDUuNTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAga2luZDogJ2hhemFyZCcsXG4gICAgICAgIHRleHQ6ICdMRUdJU0xBVElWRSBHUklETE9DSzogQ29uZHVpdCBmbG93IHNsb3dlZCBcdTIwMTQgc3RhYmlsaXplIGNhcmVmdWxseSEnLFxuICAgICAgICBkdXJhdGlvbk1zOiAyNjAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdoYXphcmQ6Y2hhbmdlJywgdGhpcy5hY3RpdmVIYXphcmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRQYWNrZXQoY2ZnOiAodHlwZW9mIFdBVkVfQ09ORklHUylbbnVtYmVyXSk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuc2NlbmFyaW9RdWV1ZVt0aGlzLndhdmVTcGF3bmVkQ291bnRdID8/IDA7XG4gICAgY29uc3Qgc2NlbmFyaW8gPSBBQ1RJT05fU0NFTkFSSU9TW2lkeF07XG4gICAgdGhpcy53YXZlU3Bhd25lZENvdW50ICs9IDE7XG5cbiAgICAvLyBBcHBseSBPdmVycmlkZSBSZWxheSBCb29zdGVyIHNsb3dkb3duIG9uIEV4ZWN1dGl2ZSBwYWNrZXRzXG4gICAgbGV0IGR1cmF0aW9uID0gY2ZnLnRyYXZlbER1cmF0aW9uU2VjIC8gc2NlbmFyaW8uc3BlZWRNdWx0O1xuICAgIGlmIChzY2VuYXJpby5zb3VyY2VCcmFuY2ggPT09ICdleGVjdXRpdmUnICYmIHRoaXMudXBncmFkZVJhbmtzLm92ZXJyaWRlX3JlbGF5ID4gMCkge1xuICAgICAgZHVyYXRpb24gKj0gMSArIHRoaXMudXBncmFkZVJhbmtzLm92ZXJyaWRlX3JlbGF5ICogMC4xMjtcbiAgICB9XG5cbiAgICBjb25zdCBwYWNrZXQ6IEFjdGl2ZVBhY2tldCA9IHtcbiAgICAgIHVpZDogdGhpcy5uZXh0UGFja2V0VWlkKyssXG4gICAgICBzY2VuYXJpbyxcbiAgICAgIHNvdXJjZUJyYW5jaDogc2NlbmFyaW8uc291cmNlQnJhbmNoLFxuICAgICAgcHJvZ3Jlc3M6IDAuMDQsXG4gICAgICBkdXJhdGlvblNlYzogZHVyYXRpb24sXG4gICAgICBlbGFwc2VkU2VjOiBkdXJhdGlvbiAqIDAuMDQsXG4gICAgICBpc1N1cmdlQWZmZWN0ZWQ6IHRoaXMuYWN0aXZlSGF6YXJkID09PSAncG93ZXJfc3VyZ2UnLFxuICAgIH07XG5cbiAgICB0aGlzLnBhY2tldHMucHVzaChwYWNrZXQpO1xuICAgIHRoaXMuY3JlYXRlUGFja2V0VmlzdWFsKHBhY2tldCk7XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFBhY2tldFVpZCA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5zZWxlY3RlZFBhY2tldFVpZCA9IHBhY2tldC51aWQ7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHNwYXduIHJpcHBsZVxuICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5kb21lUG9zW3BhY2tldC5zb3VyY2VCcmFuY2hdO1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIGZyb206IHsgLi4uc3RhcnQgfSxcbiAgICAgIHRvOiB7IC4uLnRoaXMuY29yZVBvcyB9LFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBkdXJhdGlvbjogMC42NSxcbiAgICAgIGNvbG9yOiBCUkFOQ0hfTUVUQVtwYWNrZXQuc291cmNlQnJhbmNoXS5jb2xvcixcbiAgICAgIHdpZHRoOiA0LFxuICAgIH0pO1xuXG4gICAgc291bmRFbmdpbmUucGxheVNmeCgncGFja2V0X3NwYXduJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVBhY2tldFZpc3VhbChwYWNrZXQ6IEFjdGl2ZVBhY2tldCk6IHZvaWQge1xuICAgIGNvbnN0IGlzU2hvcnQgPSB0aGlzLnNjYWxlLmhlaWdodCA8IDQ2MDtcbiAgICBjb25zdCBjYXJkVyA9IGlzU2hvcnQgPyAyMDggOiAyNDg7XG4gICAgY29uc3QgY2FyZEggPSBpc1Nob3J0ID8gNjIgOiA3NjtcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxNCk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGJhckZpbGwgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHJldGljbGUgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgY29uc3QgYnJhbmNoTWV0YSA9IEJSQU5DSF9NRVRBW3BhY2tldC5zb3VyY2VCcmFuY2hdO1xuICAgIGNvbnN0IGJyYW5jaFRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtY2FyZFcgKiAwLjUgKyAxMCwgLWNhcmRIICogMC41ICsgNiwgYEZST00gJHticmFuY2hNZXRhLnNob3J0fWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaXNTaG9ydCA/ICc5cHgnIDogJzEwcHgnLFxuICAgICAgICBjb2xvcjogYnJhbmNoTWV0YS5oZXgsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnN0IHRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtY2FyZFcgKiAwLjUgKyAxMCwgLWNhcmRIICogMC41ICsgKGlzU2hvcnQgPyAxOCA6IDIwKSwgcGFja2V0LnNjZW5hcmlvLmxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGlzU2hvcnQgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y1ZjdmMycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnN0IGNsdWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KC1jYXJkVyAqIDAuNSArIDEwLCAtY2FyZEggKiAwLjUgKyAoaXNTaG9ydCA/IDM0IDogMzgpLCBwYWNrZXQuc2NlbmFyaW8uY2x1ZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBpc1Nob3J0ID8gJzlweCcgOiAnMTBweCcsXG4gICAgICAgIGNvbG9yOiAnIzllYjFiZScsXG4gICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBjYXJkVyAtIDIwIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnRhaW5lci5hZGQoW3JldGljbGUsIGJnLCBiYXJGaWxsLCBicmFuY2hUYWcsIHRpdGxlVGV4dCwgY2x1ZVRleHRdKTtcbiAgICBjb250YWluZXIuc2V0U2l6ZShjYXJkVywgY2FyZEgpO1xuICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICB0aGlzLnNlbGVjdGVkUGFja2V0VWlkID0gcGFja2V0LnVpZDtcbiAgICAgIHNvdW5kRW5naW5lLnBsYXlTZngoJ3NlbGVjdF9waW5nJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICAgIHRoaXMuc3luY1BhY2tldFZpc3VhbFBvc2l0aW9ucygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYWNrZXRWaXN1YWxzLnNldChwYWNrZXQudWlkLCB7XG4gICAgICBjb250YWluZXIsXG4gICAgICBiZyxcbiAgICAgIGJhckZpbGwsXG4gICAgICByZXRpY2xlLFxuICAgICAgYnJhbmNoVGFnLFxuICAgICAgdGl0bGVUZXh0LFxuICAgICAgY2x1ZVRleHQsXG4gICAgICBjYXJkVyxcbiAgICAgIGNhcmRILFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUGFja2V0VmlzdWFsUG9zaXRpb25zKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gdGhpcy5wYWNrZXRzLmxlbmd0aDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFjdGl2ZUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHBrdCA9IHRoaXMucGFja2V0c1tpXTtcbiAgICAgIGNvbnN0IHZpcyA9IHRoaXMucGFja2V0VmlzdWFscy5nZXQocGt0LnVpZCk7XG4gICAgICBpZiAoIXZpcykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5kb21lUG9zW3BrdC5zb3VyY2VCcmFuY2hdO1xuICAgICAgY29uc3QgZW5kID0gdGhpcy5jb3JlUG9zO1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKHBrdC5wcm9ncmVzcywgMCwgMSk7XG5cbiAgICAgIC8vIFNsaWdodCBsYXRlcmFsIG9mZnNldCB3aGVuIG11bHRpcGxlIHBhY2tldHMgc2hhcmUgYSBjb25kdWl0IHNvIGNhcmRzIG5ldmVyIG92ZXJsYXBcbiAgICAgIGxldCBvZmZzZXRZID0gMDtcbiAgICAgIGlmIChhY3RpdmVDb3VudCA+IDEpIHtcbiAgICAgICAgY29uc3Qgc2FtZUJyYW5jaEluZGV4ID0gdGhpcy5wYWNrZXRzXG4gICAgICAgICAgLmZpbHRlcigocCkgPT4gcC5zb3VyY2VCcmFuY2ggPT09IHBrdC5zb3VyY2VCcmFuY2gpXG4gICAgICAgICAgLmZpbmRJbmRleCgocCkgPT4gcC51aWQgPT09IHBrdC51aWQpO1xuICAgICAgICBpZiAoc2FtZUJyYW5jaEluZGV4ID4gMCkge1xuICAgICAgICAgIG9mZnNldFkgPSBzYW1lQnJhbmNoSW5kZXggKiAzNDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHN0YXJ0LngsIGVuZC54LCB0KTtcbiAgICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnQueSwgZW5kLnksIHQpICsgb2Zmc2V0WTtcbiAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24oeCwgeSk7XG5cbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBwa3QudWlkID09PSB0aGlzLnNlbGVjdGVkUGFja2V0VWlkO1xuICAgICAgY29uc3QgdXJnZW50Q29sb3IgPVxuICAgICAgICBwa3QucHJvZ3Jlc3MgPiAwLjcyID8gMHhmZjRiNWMgOiBwa3QucHJvZ3Jlc3MgPiAwLjQ1ID8gMHhmZmIzNDcgOiAweDJiZTRkMjtcblxuICAgICAgdmlzLmJnLmNsZWFyKCk7XG4gICAgICB2aXMuYmcuZmlsbFN0eWxlKDB4MGMxNDFkLCAwLjk0KTtcbiAgICAgIHZpcy5iZy5maWxsUm91bmRlZFJlY3QoLXZpcy5jYXJkVyAqIDAuNSwgLXZpcy5jYXJkSCAqIDAuNSwgdmlzLmNhcmRXLCB2aXMuY2FyZEgsIDgpO1xuICAgICAgdmlzLmJnLmxpbmVTdHlsZShpc1NlbGVjdGVkID8gMi41IDogMS41LCBpc1NlbGVjdGVkID8gMHhmZmUzOTQgOiB1cmdlbnRDb2xvciwgMSk7XG4gICAgICB2aXMuYmcuc3Ryb2tlUm91bmRlZFJlY3QoLXZpcy5jYXJkVyAqIDAuNSwgLXZpcy5jYXJkSCAqIDAuNSwgdmlzLmNhcmRXLCB2aXMuY2FyZEgsIDgpO1xuXG4gICAgICAvLyBQcm9ncmVzcyBiYXIgYWxvbmcgYm90dG9tIG9mIGNhcmRcbiAgICAgIGNvbnN0IGJhclBhZCA9IDg7XG4gICAgICBjb25zdCBiYXJXID0gdmlzLmNhcmRXIC0gYmFyUGFkICogMjtcbiAgICAgIGNvbnN0IGJhckggPSA1O1xuICAgICAgY29uc3QgYmFyWSA9IHZpcy5jYXJkSCAqIDAuNSAtIDk7XG4gICAgICB2aXMuYmFyRmlsbC5jbGVhcigpO1xuICAgICAgdmlzLmJhckZpbGwuZmlsbFN0eWxlKDB4MWYyZDNhLCAxKTtcbiAgICAgIHZpcy5iYXJGaWxsLmZpbGxSb3VuZGVkUmVjdCgtYmFyVyAqIDAuNSwgYmFyWSwgYmFyVywgYmFySCwgMik7XG4gICAgICB2aXMuYmFyRmlsbC5maWxsU3R5bGUodXJnZW50Q29sb3IsIDEpO1xuICAgICAgdmlzLmJhckZpbGwuZmlsbFJvdW5kZWRSZWN0KC1iYXJXICogMC41LCBiYXJZLCBiYXJXICogKDEgLSB0KSwgYmFySCwgMik7XG5cbiAgICAgIC8vIFNlbGVjdGVkIHRhcmdldGluZyBicmFja2V0c1xuICAgICAgdmlzLnJldGljbGUuY2xlYXIoKTtcbiAgICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMyArIE1hdGguc2luKHRoaXMuYW1iaWVudFRpbWUgKiA3KSAqIDI7XG4gICAgICAgIGNvbnN0IHJ4ID0gdmlzLmNhcmRXICogMC41ICsgcHVsc2U7XG4gICAgICAgIGNvbnN0IHJ5ID0gdmlzLmNhcmRIICogMC41ICsgcHVsc2U7XG4gICAgICAgIHZpcy5yZXRpY2xlLmxpbmVTdHlsZSgyLCAweGYwYzc1ZSwgMC44NSk7XG4gICAgICAgIHZpcy5yZXRpY2xlLnN0cm9rZVJvdW5kZWRSZWN0KC1yeCwgLXJ5LCByeCAqIDIsIHJ5ICogMiwgMTApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Eb21lQ2xpY2tlZChicmFuY2g6IEJyYW5jaElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgLy8gQ2xpY2tpbmcgdGhlIEp1ZGljaWFsIGRvbWUgZmlyZXMgSnVkaWNpYWwgUmV2aWV3IGRpcmVjdGx5IVxuICAgIGlmIChicmFuY2ggPT09ICdqdWRpY2lhbCcpIHtcbiAgICAgIHRoaXMuaGFuZGxlQ2hlY2tUcmlnZ2VyKCdqdWRpY2lhbF9yZXZpZXcnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgLy8gQ2xpY2tpbmcgTGVnaXNsYXRpdmUgZG9tZSBzZWxlY3RzIHRoZSBtb3N0IHVyZ2VudCBwYWNrZXQgb3IgZmxhc2hlcyBoaW50XG4gICAgc291bmRFbmdpbmUucGxheVNmeCgnc2VsZWN0X3BpbmcnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdldFNlbGVjdGVkUGFja2V0KCk7XG4gICAgaWYgKHRhcmdldCAmJiBDSEVDS19ERUZTW3RhcmdldC5zY2VuYXJpby5leHBlY3RlZENoZWNrXS5icmFuY2ggPT09IGJyYW5jaCkge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICBraW5kOiAnZ29sZCcsXG4gICAgICAgIHRleHQ6IGBTZWxlY3QgZXhhY3QgJHtCUkFOQ0hfTUVUQVticmFuY2hdLnNob3J0fSBjaGVjayBidXR0b24gWzFcdTIwMTM0XSBiZWxvdyFgLFxuICAgICAgICBkdXJhdGlvbk1zOiAxODAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZUNoZWNrVHJpZ2dlcihjaGVja0lkOiBDaGVja0lkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgcGFja2V0ID0gdGhpcy5nZXRTZWxlY3RlZFBhY2tldCgpO1xuICAgIGlmICghcGFja2V0KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjaGVja0RlZiA9IENIRUNLX0RFRlNbY2hlY2tJZF07XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gcGFja2V0LnNjZW5hcmlvLmV4cGVjdGVkQ2hlY2sgPT09IGNoZWNrSWQ7XG4gICAgY29uc3QgcGt0UG9zID0gdGhpcy5nZXRQYWNrZXRQb3NpdGlvbihwYWNrZXQpO1xuICAgIGNvbnN0IGNoZWNrRG9tZVBvcyA9IHRoaXMuZG9tZVBvc1tjaGVja0RlZi5icmFuY2hdO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5zdGF0cy5jb3JyZWN0Q291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RhdHMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLnN0YXRzLm1heFN0cmVhayA9IE1hdGgubWF4KHRoaXMuc3RhdHMubWF4U3RyZWFrLCB0aGlzLnN0YXRzLnN0cmVhayk7XG4gICAgICB0aGlzLnN0YXRzLm11bHRpcGxpZXIgPSBNYXRoLm1pbig1LCAxICsgTWF0aC5mbG9vcih0aGlzLnN0YXRzLnN0cmVhayAvIDMpKTtcblxuICAgICAgY29uc3Qgc3BlZWRCb251cyA9IE1hdGgucm91bmQoKDEgLSBwYWNrZXQucHJvZ3Jlc3MpICogNjApO1xuICAgICAgY29uc3Qgb3ZlcnJpZGVCb251cyA9XG4gICAgICAgIGNoZWNrSWQgPT09ICdvdmVycmlkZScgPyB0aGlzLnVwZ3JhZGVSYW5rcy5vdmVycmlkZV9yZWxheSAqIDM1IDogMDtcbiAgICAgIGNvbnN0IGdhaW5lZFNjb3JlID0gKDEwMCArIHNwZWVkQm9udXMgKyBvdmVycmlkZUJvbnVzKSAqIHRoaXMuc3RhdHMubXVsdGlwbGllcjtcbiAgICAgIGNvbnN0IGdhaW5lZENyZWRpdHMgPSAyMiArIHRoaXMudXBncmFkZVJhbmtzLnNlbmF0ZV9mYXN0dHJhY2sgKiAxNSArIHRoaXMuc3RhdHMubXVsdGlwbGllciAqIDQ7XG5cbiAgICAgIHRoaXMuc3RhdHMuc2NvcmUgKz0gZ2FpbmVkU2NvcmU7XG4gICAgICB0aGlzLnN0YXRzLmNyZWRpdHMgKz0gZ2FpbmVkQ3JlZGl0cztcbiAgICAgIGlmICh0aGlzLnN0YXRzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnN0YXRzLnNjb3JlO1xuICAgICAgICB0aGlzLnN0YXRzLmJlc3RTY29yZSA9IHRoaXMuYmVzdFNjb3JlO1xuICAgICAgfVxuXG4gICAgICBpZiAoY2hlY2tJZCA9PT0gJ2p1ZGljaWFsX3JldmlldycgJiYgdGhpcy51cGdyYWRlUmFua3MuanVkaWNpYWxfYW1wID4gMCkge1xuICAgICAgICB0aGlzLnN0YXRzLnN0YWJpbGl0eSA9IE1hdGgubWluKFxuICAgICAgICAgIHRoaXMuc3RhdHMubWF4U3RhYmlsaXR5LFxuICAgICAgICAgIHRoaXMuc3RhdHMuc3RhYmlsaXR5ICsgdGhpcy51cGdyYWRlUmFua3MuanVkaWNpYWxfYW1wICogNVxuICAgICAgICApO1xuICAgICAgfVxuXG4gICAgICAvLyBCcmlnaHQgZ29sZCByaXBwbGUgYWxvbmcgY29uZHVpdHMhXG4gICAgICB0aGlzLnRyaWdnZXJHb2xkQ2lyY3VpdFJpcHBsZShjaGVja0RvbWVQb3MsIHBrdFBvcyk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtzKHBrdFBvcy54LCBwa3RQb3MueSwgMHhmZmUzOTQsIDIwKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQocGt0UG9zLngsIHBrdFBvcy55IC0gMTgsIGArJHtnYWluZWRTY29yZX1gLCAnI2ZmZTM5NCcpO1xuICAgICAgdGhpcy5wdWxzZURvbWUoY2hlY2tEZWYuYnJhbmNoLCAweGZmZTM5NCk7XG4gICAgICB0aGlzLmdvbGRGbGFzaEFscGhhID0gMC43NTtcblxuICAgICAgc291bmRFbmdpbmUucGxheVNmeCgnY2hpbWVfZ29sZCcsIHsgdm9sdW1lOiAwLjgyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTUpO1xuICAgICAgfVxuXG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ2NoZWNrOmZlZWRiYWNrJywgeyBjaGVja0lkLCBvazogdHJ1ZSB9KTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAga2luZDogJ2dvbGQnLFxuICAgICAgICB0ZXh0OiBgQ0lSQ1VJVCBTVEFCSUxJWkVEIFx1MDBCNyAke2NoZWNrRGVmLnNob3J0TGFiZWx9ICgke3RoaXMuc3RhdHMubXVsdGlwbGllcn14KWAsXG4gICAgICAgIGR1cmF0aW9uTXM6IDE3MDAsXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5yZW1vdmVQYWNrZXQocGFja2V0LnVpZCk7XG4gICAgICB0aGlzLndhdmVSZXNvbHZlZENvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0YXRzLnJlbWFpbmluZ0luV2F2ZSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdHMucmVtYWluaW5nSW5XYXZlIC0gMSk7XG4gICAgICB0aGlzLnNlbGVjdE1vc3RVcmdlbnRQYWNrZXQoKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFdyb25nIC8gbm9uLWNvbnN0aXR1dGlvbmFsIGNoZWNrIGZpcmVkIVxuICAgICAgdGhpcy5zdGF0cy53cm9uZ0NvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0YXRzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0YXRzLm11bHRpcGxpZXIgPSAxO1xuXG4gICAgICBjb25zdCBkYW1wTXVsdCA9IE1hdGgubWF4KDAuMzUsIDEgLSB0aGlzLnVwZ3JhZGVSYW5rcy5zdXJnZV9kYW1wZW5lciAqIDAuMjIpO1xuICAgICAgY29uc3QgZGFtYWdlID0gTWF0aC5yb3VuZCgxNiAqIGRhbXBNdWx0KTtcbiAgICAgIHRoaXMuYXBwbHlTdGFiaWxpdHlEYW1hZ2UoZGFtYWdlLCBwa3RQb3MpO1xuXG4gICAgICBjb25zdCBleHBlY3RlZCA9IENIRUNLX0RFRlNbcGFja2V0LnNjZW5hcmlvLmV4cGVjdGVkQ2hlY2tdO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdjaGVjazpmZWVkYmFjaycsIHsgY2hlY2tJZCwgb2s6IGZhbHNlIH0pO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICBraW5kOiAnYWxlcnQnLFxuICAgICAgICB0ZXh0OiBgU0VQQVJBVElPTiBPRiBQT1dFUlMgQUxFUlQhICR7cGFja2V0LnNjZW5hcmlvLmxhYmVsfSByZXF1aXJlcyAke2V4cGVjdGVkLmxhYmVsfS5gLFxuICAgICAgICBkdXJhdGlvbk1zOiAzMjAwLFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUGFja2V0T3ZlcmxvYWQocGFja2V0OiBBY3RpdmVQYWNrZXQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRzLm92ZXJsb2FkQ291bnQgKz0gMTtcbiAgICB0aGlzLnN0YXRzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zdGF0cy5tdWx0aXBsaWVyID0gMTtcblxuICAgIGNvbnN0IGRhbXBNdWx0ID0gTWF0aC5tYXgoMC4zNSwgMSAtIHRoaXMudXBncmFkZVJhbmtzLnN1cmdlX2RhbXBlbmVyICogMC4yMik7XG4gICAgY29uc3QgZGFtYWdlID0gTWF0aC5yb3VuZCgyMCAqIGRhbXBNdWx0KTtcbiAgICB0aGlzLmFwcGx5U3RhYmlsaXR5RGFtYWdlKGRhbWFnZSwgdGhpcy5jb3JlUG9zKTtcblxuICAgIGNvbnN0IGV4cGVjdGVkID0gQ0hFQ0tfREVGU1twYWNrZXQuc2NlbmFyaW8uZXhwZWN0ZWRDaGVja107XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAga2luZDogJ2FsZXJ0JyxcbiAgICAgIHRleHQ6IGBDT05EVUlUIE9WRVJMT0FEISAke3BhY2tldC5zY2VuYXJpby5sYWJlbH0gd2FzIHVuY2hlY2tlZCAodXNlICR7ZXhwZWN0ZWQuc2hvcnRMYWJlbH0pLmAsXG4gICAgICBkdXJhdGlvbk1zOiAzMDAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yZW1vdmVQYWNrZXQocGFja2V0LnVpZCk7XG4gICAgdGhpcy53YXZlUmVzb2x2ZWRDb3VudCArPSAxO1xuICAgIHRoaXMuc3RhdHMucmVtYWluaW5nSW5XYXZlID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0cy5yZW1haW5pbmdJbldhdmUgLSAxKTtcbiAgICB0aGlzLnNlbGVjdE1vc3RVcmdlbnRQYWNrZXQoKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlTdGFiaWxpdHlEYW1hZ2UoYW1vdW50OiBudW1iZXIsIGltcGFjdFBvczogUG9pbnQyRCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdHMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0cy5zdGFiaWxpdHkgLSBhbW91bnQpO1xuICAgIHRoaXMuYWxlcnRGbGFzaEFscGhhID0gMS4wO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDYpO1xuICAgIHRoaXMuc3Bhd25TcGFya3MoaW1wYWN0UG9zLngsIGltcGFjdFBvcy55LCAweGZmNGI1YywgMTgpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoaW1wYWN0UG9zLngsIGltcGFjdFBvcy55IC0gMjAsIGAtJHthbW91bnR9JSBTVEFCSUxJVFlgLCAnI2ZmNmI3YicpO1xuXG4gICAgLy8gUmVkIGFsZXJ0IHJpcHBsZVxuICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgIGZyb206IHsgLi4uaW1wYWN0UG9zIH0sXG4gICAgICB0bzogeyAuLi50aGlzLmNvcmVQb3MgfSxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgZHVyYXRpb246IDAuNDUsXG4gICAgICBjb2xvcjogMHhmZjNiNTIsXG4gICAgICB3aWR0aDogOCxcbiAgICB9KTtcblxuICAgIHNvdW5kRW5naW5lLnBsYXlTZngoJ2FsZXJ0X2J1enonLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKFszNSwgMjUsIDM1XSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdHMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuZW5kUnVuKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlQ3VycmVudFdhdmUoKTogdm9pZCB7XG4gICAgc291bmRFbmdpbmUucGxheVNmeCgnd2F2ZV9mYW5mYXJlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgdGhpcy5nb2xkRmxhc2hBbHBoYSA9IDEuMDtcblxuICAgIC8vIEdvbGQgY2VsZWJyYXRpb24gcmlwcGxlcyBhbG9uZyBlbnRpcmUgdHJpYW5nbGVcbiAgICB0aGlzLnJpcHBsZXMucHVzaChcbiAgICAgIHsgZnJvbTogeyAuLi50aGlzLmRvbWVQb3MubGVnaXNsYXRpdmUgfSwgdG86IHsgLi4udGhpcy5kb21lUG9zLmV4ZWN1dGl2ZSB9LCBwcm9ncmVzczogMCwgZHVyYXRpb246IDAuNzUsIGNvbG9yOiAweGZmZTM5NCwgd2lkdGg6IDkgfSxcbiAgICAgIHsgZnJvbTogeyAuLi50aGlzLmRvbWVQb3MuZXhlY3V0aXZlIH0sIHRvOiB7IC4uLnRoaXMuZG9tZVBvcy5qdWRpY2lhbCB9LCBwcm9ncmVzczogMCwgZHVyYXRpb246IDAuNzUsIGNvbG9yOiAweGZmZTM5NCwgd2lkdGg6IDkgfSxcbiAgICAgIHsgZnJvbTogeyAuLi50aGlzLmRvbWVQb3MuanVkaWNpYWwgfSwgdG86IHsgLi4udGhpcy5kb21lUG9zLmxlZ2lzbGF0aXZlIH0sIHByb2dyZXNzOiAwLCBkdXJhdGlvbjogMC43NSwgY29sb3I6IDB4ZmZlMzk0LCB3aWR0aDogOSB9XG4gICAgKTtcblxuICAgIC8vIFdhdmUgY2xlYXIgYm9udXMgY3JlZGl0c1xuICAgIHRoaXMuc3RhdHMuY3JlZGl0cyArPSA0NSArIHRoaXMuc3RhdHMud2F2ZSAqIDEwO1xuICAgIHRoaXMuc3RhdHMuc2NvcmUgKz0gMjAwICogdGhpcy5zdGF0cy53YXZlO1xuICAgIGlmICh0aGlzLnN0YXRzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zdGF0cy5zY29yZTtcbiAgICAgIHRoaXMuc3RhdHMuYmVzdFNjb3JlID0gdGhpcy5iZXN0U2NvcmU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIHRoaXMuYmVzdFNjb3JlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0cy53YXZlID49IFdBVkVfQ09ORklHUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZW5kUnVuKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICd1cGdyYWRlJztcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB0aGlzLmVtaXRVcGdyYWRlU3luYygpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnc2NyZWVuOmNoYW5nZScsICd1cGdyYWRlJywgdGhpcy5nZXRTdGF0c0NvcHkoKSk7XG4gIH1cblxuICBwcml2YXRlIGVuZFJ1bih2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFsbFBhY2tldHMoKTtcbiAgICB0aGlzLnN0YXRzLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdnYW1lb3Zlcic7XG5cbiAgICBpZiAodGhpcy5zdGF0cy5zY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc3RhdHMuc2NvcmU7XG4gICAgICB0aGlzLnN0YXRzLmJlc3RTY29yZSA9IHRoaXMuYmVzdFNjb3JlO1xuICAgIH1cbiAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIHRoaXMuYmVzdFNjb3JlKTtcblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnc2NyZWVuOmNoYW5nZScsICdnYW1lb3ZlcicsIHRoaXMuZ2V0U3RhdHNDb3B5KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR29sZENpcmN1aXRSaXBwbGUoZnJvbURvbWU6IFBvaW50MkQsIGhpdFBvaW50OiBQb2ludDJEKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goXG4gICAgICB7IGZyb206IHsgLi4uZnJvbURvbWUgfSwgdG86IHsgLi4uaGl0UG9pbnQgfSwgcHJvZ3Jlc3M6IDAsIGR1cmF0aW9uOiAwLjQyLCBjb2xvcjogMHhmZmUzOTQsIHdpZHRoOiAxMCB9LFxuICAgICAgeyBmcm9tOiB7IC4uLmhpdFBvaW50IH0sIHRvOiB7IC4uLnRoaXMuY29yZVBvcyB9LCBwcm9ncmVzczogMCwgZHVyYXRpb246IDAuNDgsIGNvbG9yOiAweGYwYzc1ZSwgd2lkdGg6IDggfSxcbiAgICAgIHsgZnJvbTogeyAuLi50aGlzLmNvcmVQb3MgfSwgdG86IHsgLi4udGhpcy5kb21lUG9zLmxlZ2lzbGF0aXZlIH0sIHByb2dyZXNzOiAwLCBkdXJhdGlvbjogMC41OCwgY29sb3I6IDB4MmJlNGQyLCB3aWR0aDogNSB9LFxuICAgICAgeyBmcm9tOiB7IC4uLnRoaXMuY29yZVBvcyB9LCB0bzogeyAuLi50aGlzLmRvbWVQb3MuZXhlY3V0aXZlIH0sIHByb2dyZXNzOiAwLCBkdXJhdGlvbjogMC41OCwgY29sb3I6IDB4MmJlNGQyLCB3aWR0aDogNSB9LFxuICAgICAgeyBmcm9tOiB7IC4uLnRoaXMuY29yZVBvcyB9LCB0bzogeyAuLi50aGlzLmRvbWVQb3MuanVkaWNpYWwgfSwgcHJvZ3Jlc3M6IDAsIGR1cmF0aW9uOiAwLjU4LCBjb2xvcjogMHgyYmU0ZDIsIHdpZHRoOiA1IH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwdWxzZURvbWUoYnJhbmNoOiBCcmFuY2hJZCwgdGludENvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmRvbWVTcHJpdGVzW2JyYW5jaF07XG4gICAgaWYgKCFzcHJpdGUpIHJldHVybjtcbiAgICBzcHJpdGUuc2V0VGludCh0aW50Q29sb3IpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICBzY2FsZVg6IHRoaXMuZG9tZVNjYWxlICogMS4xMixcbiAgICAgIHNjYWxlWTogdGhpcy5kb21lU2NhbGUgKiAxLjEyLFxuICAgICAgZHVyYXRpb246IDExMCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnU2luZS5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgICBzcHJpdGUuc2V0U2NhbGUodGhpcy5kb21lU2NhbGUpO1xuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzUgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjgsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1zZzogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIG1zZywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDgwZTE0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDIwKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiB5IC0gNDIsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA4NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSaXBwbGVzQW5kU3BhcmtzKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgci5wcm9ncmVzcyArPSBkdFNlYyAvIHIuZHVyYXRpb247XG4gICAgICBpZiAoci5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gZHRTZWM7XG4gICAgICBzLnggKz0gcy52eCAqIGR0U2VjO1xuICAgICAgcy55ICs9IHMudnkgKiBkdFNlYztcbiAgICAgIHMudnggKj0gMC45NDtcbiAgICAgIHMudnkgKj0gMC45NDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb25kdWl0c0FuZEVmZmVjdHMoKTogdm9pZCB7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5lZmZlY3RHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IGxlZyA9IHRoaXMuZG9tZVBvcy5sZWdpc2xhdGl2ZTtcbiAgICBjb25zdCBleGVjID0gdGhpcy5kb21lUG9zLmV4ZWN1dGl2ZTtcbiAgICBjb25zdCBqdWQgPSB0aGlzLmRvbWVQb3MuanVkaWNpYWw7XG4gICAgY29uc3QgY29yZSA9IHRoaXMuY29yZVBvcztcblxuICAgIC8vIE91dGVyIGNvbnN0aXR1dGlvbmFsIHRyaWFuZ2xlIGNvbmR1aXRzIChnb2xkICYgdGVhbCBkdWFsIHJhaWwpXG4gICAgdGhpcy5kcmF3RHVhbENvbmR1aXQobGVnLCBleGVjLCAweGYwYzc1ZSwgMHgyYmU0ZDIsIDAuNDUpO1xuICAgIHRoaXMuZHJhd0R1YWxDb25kdWl0KGV4ZWMsIGp1ZCwgMHhmMGM3NWUsIDB4MmJlNGQyLCAwLjQ1KTtcbiAgICB0aGlzLmRyYXdEdWFsQ29uZHVpdChqdWQsIGxlZywgMHhmMGM3NWUsIDB4MmJlNGQyLCAwLjQ1KTtcblxuICAgIC8vIElubmVyIHNwb2tlcyBmcm9tIGVhY2ggZG9tZSBpbnRvIHRoZSBDb25zdGl0dXRpb25hbCBDb3JlIE5leHVzXG4gICAgdGhpcy5kcmF3RHVhbENvbmR1aXQobGVnLCBjb3JlLCAweGYwYzc1ZSwgMHgyYmU0ZDIsIDAuNzgpO1xuICAgIHRoaXMuZHJhd0R1YWxDb25kdWl0KGV4ZWMsIGNvcmUsIDB4ZmY5YTUyLCAweGYwYzc1ZSwgMC43OCk7XG4gICAgdGhpcy5kcmF3RHVhbENvbmR1aXQoanVkLCBjb3JlLCAweDJiZTRkMiwgMHhmMGM3NWUsIDAuNzgpO1xuXG4gICAgLy8gQW1iaWVudCB0cmF2ZWxpbmcgdGVhbC9nb2xkIGVuZXJneSBwdWxzZXMgYWxvbmcgY29uZHVpdHNcbiAgICBjb25zdCBwdWxzZVQxID0gKHRoaXMuYW1iaWVudFRpbWUgKiAwLjM1KSAlIDE7XG4gICAgY29uc3QgcHVsc2VUMiA9ICh0aGlzLmFtYmllbnRUaW1lICogMC4zNSArIDAuNSkgJSAxO1xuICAgIHRoaXMuZHJhd1B1bHNlT3JiKGxlZywgZXhlYywgcHVsc2VUMSwgMHgyYmU0ZDIsIDQpO1xuICAgIHRoaXMuZHJhd1B1bHNlT3JiKGV4ZWMsIGp1ZCwgcHVsc2VUMiwgMHhmMGM3NWUsIDQpO1xuICAgIHRoaXMuZHJhd1B1bHNlT3JiKGp1ZCwgbGVnLCBwdWxzZVQxLCAweDJiZTRkMiwgNCk7XG5cbiAgICAvLyBTdWJ0bGUgZ2xvd2luZyByaW5nIGFyb3VuZCBjb3JlIG5leHVzXG4gICAgY29uc3QgY29yZUdsb3dDb2xvciA9IHRoaXMuc3RhdHMuc3RhYmlsaXR5IDw9IDM1ID8gMHhmZjRiNWMgOiAweGYwYzc1ZTtcbiAgICBjb25zdCByaW5nUmFkaXVzID0gNTYgKiAodGhpcy5jb3JlU2NhbGUgLyAwLjQyKTtcbiAgICBjb25zdCBwdWxzZUFscGhhID0gMC4yNSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLmFtYmllbnRUaW1lICogNCk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgzLCBjb3JlR2xvd0NvbG9yLCBwdWxzZUFscGhhKTtcbiAgICB0aGlzLmNvbmR1aXRHZnguc3Ryb2tlQ2lyY2xlKGNvcmUueCwgY29yZS55LCByaW5nUmFkaXVzKTtcblxuICAgIC8vIEFjdGl2ZSBnb2xkL3JlZCByaXBwbGUgd2F2ZXNcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaXBwbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSByLnByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHIuZnJvbS54LCByLnRvLngsIHIucHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoci5mcm9tLnksIHIudG8ueSwgci5wcm9ncmVzcyk7XG5cbiAgICAgIC8vIEdsb3dpbmcgdHJhaWwgc2VnbWVudFxuICAgICAgY29uc3QgdGFpbFQgPSBNYXRoLm1heCgwLCByLnByb2dyZXNzIC0gMC4yOCk7XG4gICAgICBjb25zdCB0eCA9IFBoYXNlci5NYXRoLkxpbmVhcihyLmZyb20ueCwgci50by54LCB0YWlsVCk7XG4gICAgICBjb25zdCB0eSA9IFBoYXNlci5NYXRoLkxpbmVhcihyLmZyb20ueSwgci50by55LCB0YWlsVCk7XG5cbiAgICAgIHRoaXMuZWZmZWN0R2Z4LmxpbmVTdHlsZShyLndpZHRoICogMS44LCByLmNvbG9yLCBhbHBoYSAqIDAuMzUpO1xuICAgICAgdGhpcy5lZmZlY3RHZngubGluZUJldHdlZW4odHgsIHR5LCBweCwgcHkpO1xuICAgICAgdGhpcy5lZmZlY3RHZngubGluZVN0eWxlKHIud2lkdGggKiAwLjc1LCAweGZmZmZmZiwgYWxwaGEgKiAwLjg1KTtcbiAgICAgIHRoaXMuZWZmZWN0R2Z4LmxpbmVCZXR3ZWVuKHR4LCB0eSwgcHgsIHB5KTtcblxuICAgICAgdGhpcy5lZmZlY3RHZnguZmlsbFN0eWxlKHIuY29sb3IsIGFscGhhKTtcbiAgICAgIHRoaXMuZWZmZWN0R2Z4LmZpbGxDaXJjbGUocHgsIHB5LCByLndpZHRoICogMS4xKTtcbiAgICB9XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1heCgwLCAxIC0gcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgIHRoaXMuZWZmZWN0R2Z4LmZpbGxTdHlsZShzLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMuZWZmZWN0R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqIGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R1YWxDb25kdWl0KFxuICAgIGE6IFBvaW50MkQsXG4gICAgYjogUG9pbnQyRCxcbiAgICBvdXRlckNvbG9yOiBudW1iZXIsXG4gICAgaW5uZXJDb2xvcjogbnVtYmVyLFxuICAgIGFscGhhOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3VyZ2VBbHBoYSA9IHRoaXMuYWN0aXZlSGF6YXJkID09PSAncG93ZXJfc3VyZ2UnID8gMC4yNSA6IDA7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgxMCwgb3V0ZXJDb2xvciwgMC4xNCArIHN1cmdlQWxwaGEgKiAwLjQpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuXG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSg0LCBvdXRlckNvbG9yLCBhbHBoYSAqIDAuNjUpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuXG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgxLjYsIGlubmVyQ29sb3IsIE1hdGgubWluKDEsIGFscGhhICsgMC4xNSkpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UHVsc2VPcmIoYTogUG9pbnQyRCwgYjogUG9pbnQyRCwgdDogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCByYWRpdXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoYS54LCBiLngsIHQpO1xuICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoYS55LCBiLnksIHQpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5maWxsU3R5bGUoY29sb3IsIDAuMjUpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5maWxsQ2lyY2xlKHgsIHksIHJhZGl1cyAqIDIuMSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmZpbGxTdHlsZShjb2xvciwgMC45KTtcbiAgICB0aGlzLmNvbmR1aXRHZnguZmlsbENpcmNsZSh4LCB5LCByYWRpdXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRQYWNrZXRQb3NpdGlvbihwYWNrZXQ6IEFjdGl2ZVBhY2tldCk6IFBvaW50MkQge1xuICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5kb21lUG9zW3BhY2tldC5zb3VyY2VCcmFuY2hdO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnQueCwgdGhpcy5jb3JlUG9zLngsIHBhY2tldC5wcm9ncmVzcyksXG4gICAgICB5OiBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnQueSwgdGhpcy5jb3JlUG9zLnksIHBhY2tldC5wcm9ncmVzcyksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VsZWN0ZWRQYWNrZXQoKTogQWN0aXZlUGFja2V0IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMucGFja2V0cy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkUGFja2V0VWlkICE9PSBudWxsKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IHRoaXMucGFja2V0cy5maW5kKChwKSA9PiBwLnVpZCA9PT0gdGhpcy5zZWxlY3RlZFBhY2tldFVpZCk7XG4gICAgICBpZiAoZm91bmQpIHJldHVybiBmb3VuZDtcbiAgICB9XG4gICAgdGhpcy5zZWxlY3RNb3N0VXJnZW50UGFja2V0KCk7XG4gICAgcmV0dXJuIHRoaXMucGFja2V0cy5maW5kKChwKSA9PiBwLnVpZCA9PT0gdGhpcy5zZWxlY3RlZFBhY2tldFVpZCkgPz8gdGhpcy5wYWNrZXRzWzBdID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdE1vc3RVcmdlbnRQYWNrZXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGFja2V0cy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQYWNrZXRVaWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBsZXQgYmVzdCA9IHRoaXMucGFja2V0c1swXTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYWNrZXRzKSB7XG4gICAgICBpZiAocC5wcm9ncmVzcyA+IGJlc3QucHJvZ3Jlc3MpIGJlc3QgPSBwO1xuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkUGFja2V0VWlkID0gYmVzdC51aWQ7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlU2VsZWN0ZWRQYWNrZXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGFja2V0cy5sZW5ndGggPD0gMSkgcmV0dXJuO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMucGFja2V0cy5maW5kSW5kZXgoKHApID0+IHAudWlkID09PSB0aGlzLnNlbGVjdGVkUGFja2V0VWlkKTtcbiAgICBjb25zdCBuZXh0SWR4ID0gKGlkeCArIDEpICUgdGhpcy5wYWNrZXRzLmxlbmd0aDtcbiAgICB0aGlzLnNlbGVjdGVkUGFja2V0VWlkID0gdGhpcy5wYWNrZXRzW25leHRJZHhdLnVpZDtcbiAgICBzb3VuZEVuZ2luZS5wbGF5U2Z4KCdzZWxlY3RfcGluZycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgIHRoaXMuc3luY1BhY2tldFZpc3VhbFBvc2l0aW9ucygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVQYWNrZXQodWlkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLnBhY2tldHMuZmluZEluZGV4KChwKSA9PiBwLnVpZCA9PT0gdWlkKTtcbiAgICBpZiAoaWR4ICE9PSAtMSkgdGhpcy5wYWNrZXRzLnNwbGljZShpZHgsIDEpO1xuICAgIGNvbnN0IHZpcyA9IHRoaXMucGFja2V0VmlzdWFscy5nZXQodWlkKTtcbiAgICBpZiAodmlzKSB7XG4gICAgICB2aXMuY29udGFpbmVyLmRlc3Ryb3kodHJ1ZSk7XG4gICAgICB0aGlzLnBhY2tldFZpc3VhbHMuZGVsZXRlKHVpZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbFBhY2tldHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5wYWNrZXRWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICB2aXMuY29udGFpbmVyLmRlc3Ryb3kodHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMucGFja2V0VmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMucGFja2V0cyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRQYWNrZXRVaWQgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciA9PT0gJ3VuZGVmaW5lZCcgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQgfHwgdGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGNvbnN0IG1hcDogQ2hlY2tJZFtdID0gWydvdmVycmlkZScsICdqdWRpY2lhbF9yZXZpZXcnLCAnc2VuYXRlX2NvbmZpcm0nLCAnaW1wZWFjaCddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBwcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpXT8ucHJlc3NlZCk7XG4gICAgICBpZiAocHJlc3NlZCAmJiAhdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaV0pIHtcbiAgICAgICAgdGhpcy5oYW5kbGVDaGVja1RyaWdnZXIobWFwW2ldKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubGFzdEdhbWVwYWRCdXR0b25zW2ldID0gcHJlc3NlZDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFN0YXRzQ29weSgpOiBSdW5TdGF0cyB7XG4gICAgcmV0dXJuIHsgLi4udGhpcy5zdGF0cyB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0SHVkKCk6IHZvaWQge1xuICAgIGdhbWVFdmVudHMuZW1pdCgnaHVkOnVwZGF0ZScsIHRoaXMuZ2V0U3RhdHNDb3B5KCkpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzZWwgPSB0aGlzLmdldFNlbGVjdGVkUGFja2V0KCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW5Nb2RlLFxuICAgICAgc2NvcmU6IHRoaXMuc3RhdHMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuc3RhdHMuc3RhYmlsaXR5IC8gMjApLFxuICAgICAgc3RhYmlsaXR5OiB0aGlzLnN0YXRzLnN0YWJpbGl0eSxcbiAgICAgIHdhdmU6IHRoaXMuc3RhdHMud2F2ZSxcbiAgICAgIHN0cmVhazogdGhpcy5zdGF0cy5zdHJlYWssXG4gICAgICBjcmVkaXRzOiB0aGlzLnN0YXRzLmNyZWRpdHMsXG4gICAgICBhY3RpdmVQYWNrZXRzOiB0aGlzLnBhY2tldHMubGVuZ3RoLFxuICAgICAgc2VsZWN0ZWRQYWNrZXRMYWJlbDogc2VsID8gc2VsLnNjZW5hcmlvLmxhYmVsIDogbnVsbCxcbiAgICAgIGFjdGl2ZUhhemFyZDogdGhpcy5hY3RpdmVIYXphcmQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmNvcmVQb3MueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5jb3JlUG9zLnkpLFxuICAgICAgICBzZWxlY3RlZFBhY2tldFVpZDogdGhpcy5zZWxlY3RlZFBhY2tldFVpZCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEFjdGlvblNjZW5hcmlvLFxuICBCcmFuY2hJZCxcbiAgQ2hlY2tEZWZpbml0aW9uLFxuICBDaGVja0lkLFxuICBVcGdyYWRlRGVmaW5pdGlvbixcbiAgV2F2ZUNvbmZpZyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQlJBTkNIX01FVEE6IFJlY29yZDxcbiAgQnJhbmNoSWQsXG4gIHsgbmFtZTogc3RyaW5nOyBzaG9ydDogc3RyaW5nOyBjb2xvcjogbnVtYmVyOyBoZXg6IHN0cmluZyB9XG4+ID0ge1xuICBsZWdpc2xhdGl2ZToge1xuICAgIG5hbWU6ICdMRUdJU0xBVElWRSBET01FJyxcbiAgICBzaG9ydDogJ0xFRycsXG4gICAgY29sb3I6IDB4ZjBjNzVlLFxuICAgIGhleDogJyNmMGM3NWUnLFxuICB9LFxuICBleGVjdXRpdmU6IHtcbiAgICBuYW1lOiAnRVhFQ1VUSVZFIERPTUUnLFxuICAgIHNob3J0OiAnRVhFQycsXG4gICAgY29sb3I6IDB4ZmY5YTUyLFxuICAgIGhleDogJyNmZjlhNTInLFxuICB9LFxuICBqdWRpY2lhbDoge1xuICAgIG5hbWU6ICdKVURJQ0lBTCBET01FJyxcbiAgICBzaG9ydDogJ0pVRCcsXG4gICAgY29sb3I6IDB4MmJlNGQyLFxuICAgIGhleDogJyMyYmU0ZDInLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENIRUNLX0RFRlM6IFJlY29yZDxDaGVja0lkLCBDaGVja0RlZmluaXRpb24+ID0ge1xuICBvdmVycmlkZToge1xuICAgIGlkOiAnb3ZlcnJpZGUnLFxuICAgIGhvdGtleTogJzEnLFxuICAgIGxhYmVsOiAnMi8zIENvbmdyZXNzaW9uYWwgT3ZlcnJpZGUnLFxuICAgIHNob3J0TGFiZWw6ICcyLzMgT3ZlcnJpZGUnLFxuICAgIGJyYW5jaDogJ2xlZ2lzbGF0aXZlJyxcbiAgICBjb3VudGVyc1RleHQ6ICdDb3VudGVycyBQcmVzaWRlbnRpYWwgVmV0bycsXG4gICAgY29sb3I6IDB4ZjBjNzVlLFxuICAgIGhleDogJyNmMGM3NWUnLFxuICB9LFxuICBqdWRpY2lhbF9yZXZpZXc6IHtcbiAgICBpZDogJ2p1ZGljaWFsX3JldmlldycsXG4gICAgaG90a2V5OiAnMicsXG4gICAgbGFiZWw6ICdKdWRpY2lhbCBSZXZpZXcnLFxuICAgIHNob3J0TGFiZWw6ICdKdWRpY2lhbCBSZXZpZXcnLFxuICAgIGJyYW5jaDogJ2p1ZGljaWFsJyxcbiAgICBjb3VudGVyc1RleHQ6ICdTdHJpa2VzIFVuY29uc3RpdHV0aW9uYWwgTGF3cyAmIE9yZGVycycsXG4gICAgY29sb3I6IDB4MmJlNGQyLFxuICAgIGhleDogJyMyYmU0ZDInLFxuICB9LFxuICBzZW5hdGVfY29uZmlybToge1xuICAgIGlkOiAnc2VuYXRlX2NvbmZpcm0nLFxuICAgIGhvdGtleTogJzMnLFxuICAgIGxhYmVsOiAnU2VuYXRlIENvbmZpcm1hdGlvbicsXG4gICAgc2hvcnRMYWJlbDogJ1NlbmF0ZSBDb25maXJtJyxcbiAgICBicmFuY2g6ICdsZWdpc2xhdGl2ZScsXG4gICAgY291bnRlcnNUZXh0OiAnVmV0cyBOb21pbmVlcyAmIFRyZWF0aWVzJyxcbiAgICBjb2xvcjogMHhmMGM3NWUsXG4gICAgaGV4OiAnI2YwYzc1ZScsXG4gIH0sXG4gIGltcGVhY2g6IHtcbiAgICBpZDogJ2ltcGVhY2gnLFxuICAgIGhvdGtleTogJzQnLFxuICAgIGxhYmVsOiAnSW1wZWFjaG1lbnQgLyBDb25ncmVzc2lvbmFsIENoZWNrJyxcbiAgICBzaG9ydExhYmVsOiAnSW1wZWFjaCAvIENoZWNrJyxcbiAgICBicmFuY2g6ICdsZWdpc2xhdGl2ZScsXG4gICAgY291bnRlcnNUZXh0OiAnSGFsdHMgRXhlY3V0aXZlIE92ZXJyZWFjaCcsXG4gICAgY29sb3I6IDB4ZjBjNzVlLFxuICAgIGhleDogJyNmMGM3NWUnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEFDVElPTl9TQ0VOQVJJT1M6IEFjdGlvblNjZW5hcmlvW10gPSBbXG4gIC8vIFdhdmUgMTogQ29yZSBHcmFkZSA1IC8gR3JhZGUgOCBmb3VuZGF0aW9uYWwgY2hlY2tzXG4gIHtcbiAgICBpZDogJ3ByZXNpZGVudGlhbF92ZXRvJyxcbiAgICBsYWJlbDogJ1ByZXNpZGVudGlhbCBWZXRvJyxcbiAgICBjbHVlOiAnUHJlc2lkZW50IHJlamVjdHMgYmlsbCBwYXNzZWQgYnkgQ29uZ3Jlc3MnLFxuICAgIHNvdXJjZUJyYW5jaDogJ2V4ZWN1dGl2ZScsXG4gICAgZXhwZWN0ZWRDaGVjazogJ292ZXJyaWRlJyxcbiAgICBtaW5XYXZlOiAxLFxuICAgIHNwZWVkTXVsdDogMS4wLFxuICAgIGNpdmljc05vdGU6ICdDb25ncmVzcyBjaGVja3MgYSBQcmVzaWRlbnRpYWwgVmV0byB3aXRoIGEgMi8zIE92ZXJyaWRlIHZvdGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndW5jb25zdGl0dXRpb25hbF9zdGF0dXRlJyxcbiAgICBsYWJlbDogJ1VuY29uc3RpdHV0aW9uYWwgU3RhdHV0ZScsXG4gICAgY2x1ZTogJ0xhdyB2aW9sYXRlcyBGaXJzdCBBbWVuZG1lbnQgcmlnaHRzJyxcbiAgICBzb3VyY2VCcmFuY2g6ICdsZWdpc2xhdGl2ZScsXG4gICAgZXhwZWN0ZWRDaGVjazogJ2p1ZGljaWFsX3JldmlldycsXG4gICAgbWluV2F2ZTogMSxcbiAgICBzcGVlZE11bHQ6IDEuMCxcbiAgICBjaXZpY3NOb3RlOiAnQ291cnRzIHN0cmlrZSBkb3duIGFuIFVuY29uc3RpdHV0aW9uYWwgU3RhdHV0ZSB2aWEgSnVkaWNpYWwgUmV2aWV3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2p1ZGljaWFsX25vbWluZWUnLFxuICAgIGxhYmVsOiAnSnVkaWNpYWwgTm9taW5lZScsXG4gICAgY2x1ZTogJ1ByZXNpZGVudCBub21pbmF0ZXMgYSBmZWRlcmFsIGp1ZGdlJyxcbiAgICBzb3VyY2VCcmFuY2g6ICdleGVjdXRpdmUnLFxuICAgIGV4cGVjdGVkQ2hlY2s6ICdzZW5hdGVfY29uZmlybScsXG4gICAgbWluV2F2ZTogMSxcbiAgICBzcGVlZE11bHQ6IDAuOTUsXG4gICAgY2l2aWNzTm90ZTogJ0p1ZGljaWFsIE5vbWluZWVzIHJlcXVpcmUgU2VuYXRlIENvbmZpcm1hdGlvbiAoQWR2aWNlICYgQ29uc2VudCkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhlY3V0aXZlX292ZXJyZWFjaCcsXG4gICAgbGFiZWw6ICdFeGVjdXRpdmUgT3ZlcnJlYWNoJyxcbiAgICBjbHVlOiAnT2ZmaWNpYWwgc2VpemVzIHBvd2VyIG91dHNpZGUgdGhlIGxhdycsXG4gICAgc291cmNlQnJhbmNoOiAnZXhlY3V0aXZlJyxcbiAgICBleHBlY3RlZENoZWNrOiAnaW1wZWFjaCcsXG4gICAgbWluV2F2ZTogMSxcbiAgICBzcGVlZE11bHQ6IDEuMCxcbiAgICBjaXZpY3NOb3RlOiAnQ29uZ3Jlc3MgaGFsdHMgRXhlY3V0aXZlIE92ZXJyZWFjaCB2aWEgSW1wZWFjaG1lbnQgLyBDb25ncmVzc2lvbmFsIENoZWNrLicsXG4gIH0sXG5cbiAgLy8gV2F2ZSAyOiBFeHBhbmRpbmcgY2hlY2tzIGFjcm9zcyBicmFuY2hlc1xuICB7XG4gICAgaWQ6ICd1bmxhd2Z1bF9leGVjX29yZGVyJyxcbiAgICBsYWJlbDogJ1VubGF3ZnVsIEV4ZWN1dGl2ZSBPcmRlcicsXG4gICAgY2x1ZTogJ0RpcmVjdGl2ZSBjb250cmFkaWN0cyB0aGUgQ29uc3RpdHV0aW9uJyxcbiAgICBzb3VyY2VCcmFuY2g6ICdleGVjdXRpdmUnLFxuICAgIGV4cGVjdGVkQ2hlY2s6ICdqdWRpY2lhbF9yZXZpZXcnLFxuICAgIG1pbldhdmU6IDIsXG4gICAgc3BlZWRNdWx0OiAxLjA1LFxuICAgIGNpdmljc05vdGU6ICdKdWRpY2lhbCBSZXZpZXcgaW52YWxpZGF0ZXMgdW5jb25zdGl0dXRpb25hbCBFeGVjdXRpdmUgT3JkZXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhYmluZXRfYXBwb2ludG1lbnQnLFxuICAgIGxhYmVsOiAnQ2FiaW5ldCBBcHBvaW50bWVudCcsXG4gICAgY2x1ZTogJ1ByZXNpZGVudCBzZWxlY3RzIGEgRGVwYXJ0bWVudCBTZWNyZXRhcnknLFxuICAgIHNvdXJjZUJyYW5jaDogJ2V4ZWN1dGl2ZScsXG4gICAgZXhwZWN0ZWRDaGVjazogJ3NlbmF0ZV9jb25maXJtJyxcbiAgICBtaW5XYXZlOiAyLFxuICAgIHNwZWVkTXVsdDogMS4wLFxuICAgIGNpdmljc05vdGU6ICdDYWJpbmV0IEFwcG9pbnRtZW50cyByZXF1aXJlIFNlbmF0ZSBDb25maXJtYXRpb24uJyxcbiAgfSxcblxuICAvLyBXYXZlIDM6IEdyYWRlIDggLyBIUyBDaXZpY3MgZGVwdGhcbiAge1xuICAgIGlkOiAndmV0b2VkX2J1ZGdldF9iaWxsJyxcbiAgICBsYWJlbDogJ1ZldG9lZCBCdWRnZXQgQmlsbCcsXG4gICAgY2x1ZTogJ1ByZXNpZGVudCBibG9ja3MgYmlwYXJ0aXNhbiBmdW5kaW5nIGFjdCcsXG4gICAgc291cmNlQnJhbmNoOiAnZXhlY3V0aXZlJyxcbiAgICBleHBlY3RlZENoZWNrOiAnb3ZlcnJpZGUnLFxuICAgIG1pbldhdmU6IDMsXG4gICAgc3BlZWRNdWx0OiAxLjA4LFxuICAgIGNpdmljc05vdGU6ICdDb25ncmVzcyBjYW4gZW5hY3QgYSBWZXRvZWQgQnVkZ2V0IEJpbGwgdmlhIDIvMyBPdmVycmlkZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiaWxsX29mX2F0dGFpbmRlcicsXG4gICAgbGFiZWw6ICdCaWxsIG9mIEF0dGFpbmRlcicsXG4gICAgY2x1ZTogJ1N0YXR1dGUgcHVuaXNoZXMgY2l0aXplbnMgd2l0aG91dCB0cmlhbCcsXG4gICAgc291cmNlQnJhbmNoOiAnbGVnaXNsYXRpdmUnLFxuICAgIGV4cGVjdGVkQ2hlY2s6ICdqdWRpY2lhbF9yZXZpZXcnLFxuICAgIG1pbldhdmU6IDMsXG4gICAgc3BlZWRNdWx0OiAxLjEsXG4gICAgY2l2aWNzTm90ZTogJ0FydGljbGUgSSBmb3JiaWRzIEJpbGxzIG9mIEF0dGFpbmRlclx1MjAxNGNvdXJ0cyBzdHJpa2UgdGhlbSB2aWEgSnVkaWNpYWwgUmV2aWV3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FidXNlX29mX29mZmljZScsXG4gICAgbGFiZWw6ICdBYnVzZSBvZiBPZmZpY2UnLFxuICAgIGNsdWU6ICdPZmZpY2lhbCBkZWZpZXMgc3VicG9lbmFzICYgZXRoaWNzIGxhdycsXG4gICAgc291cmNlQnJhbmNoOiAnZXhlY3V0aXZlJyxcbiAgICBleHBlY3RlZENoZWNrOiAnaW1wZWFjaCcsXG4gICAgbWluV2F2ZTogMyxcbiAgICBzcGVlZE11bHQ6IDEuMDgsXG4gICAgY2l2aWNzTm90ZTogJ0FidXNlIG9mIE9mZmljZSBpcyBjaGVja2VkIGJ5IENvbmdyZXNzaW9uYWwgSW1wZWFjaG1lbnQgcG93ZXIuJyxcbiAgfSxcblxuICAvLyBXYXZlIDQrOiBIUyBDaXZpY3MgYWR2YW5jZWQgaW5zdGl0dXRpb25hbCBzY2VuYXJpb3NcbiAge1xuICAgIGlkOiAnZm9yZWlnbl90cmVhdHknLFxuICAgIGxhYmVsOiAnRm9yZWlnbiBUcmVhdHknLFxuICAgIGNsdWU6ICdFeGVjdXRpdmUgc2lnbnMgaW50ZXJuYXRpb25hbCBhY2NvcmQnLFxuICAgIHNvdXJjZUJyYW5jaDogJ2V4ZWN1dGl2ZScsXG4gICAgZXhwZWN0ZWRDaGVjazogJ3NlbmF0ZV9jb25maXJtJyxcbiAgICBtaW5XYXZlOiA0LFxuICAgIHNwZWVkTXVsdDogMS4xLFxuICAgIGNpdmljc05vdGU6ICdUcmVhdGllcyBuZWdvdGlhdGVkIGJ5IHRoZSBQcmVzaWRlbnQgcmVxdWlyZSAyLzMgU2VuYXRlIENvbmZpcm1hdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjZW5zb3JzaGlwX3N0YXR1dGUnLFxuICAgIGxhYmVsOiAnQ2Vuc29yc2hpcCBTdGF0dXRlJyxcbiAgICBjbHVlOiAnQ29uZ3Jlc3MgYmFucyBwZWFjZWZ1bCBwcmVzcyByZXBvcnRpbmcnLFxuICAgIHNvdXJjZUJyYW5jaDogJ2xlZ2lzbGF0aXZlJyxcbiAgICBleHBlY3RlZENoZWNrOiAnanVkaWNpYWxfcmV2aWV3JyxcbiAgICBtaW5XYXZlOiA0LFxuICAgIHNwZWVkTXVsdDogMS4xMixcbiAgICBjaXZpY3NOb3RlOiAnSnVkaWNpYWwgUmV2aWV3IHByb3RlY3RzIGZyZWUgc3BlZWNoIGJ5IHN0cmlraW5nIGRvd24gQ2Vuc29yc2hpcCBTdGF0dXRlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsaW5lX2l0ZW1fdmV0bycsXG4gICAgbGFiZWw6ICdVbmNvbnN0aXR1dGlvbmFsIFZldG8nLFxuICAgIGNsdWU6ICdFeGVjdXRpdmUgYWx0ZXJzIHNpZ25lZCBzdGF0dXRlIHRleHQnLFxuICAgIHNvdXJjZUJyYW5jaDogJ2V4ZWN1dGl2ZScsXG4gICAgZXhwZWN0ZWRDaGVjazogJ2p1ZGljaWFsX3JldmlldycsXG4gICAgbWluV2F2ZTogNSxcbiAgICBzcGVlZE11bHQ6IDEuMTQsXG4gICAgY2l2aWNzTm90ZTogJ0NvdXJ0cyBydWxlZCBsaW5lLWl0ZW0gdmV0b2VzIHVuY29uc3RpdHV0aW9uYWwgdmlhIEp1ZGljaWFsIFJldmlldy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb250ZW1wdF9vZl9jb25ncmVzcycsXG4gICAgbGFiZWw6ICdSZWZ1c2FsIHRvIEVuZm9yY2UgTGF3JyxcbiAgICBjbHVlOiAnT2ZmaWNpYWwgd2lsbGZ1bGx5IHZpb2xhdGVzIG9hdGggb2Ygb2ZmaWNlJyxcbiAgICBzb3VyY2VCcmFuY2g6ICdleGVjdXRpdmUnLFxuICAgIGV4cGVjdGVkQ2hlY2s6ICdpbXBlYWNoJyxcbiAgICBtaW5XYXZlOiA1LFxuICAgIHNwZWVkTXVsdDogMS4xNCxcbiAgICBjaXZpY3NOb3RlOiAnV2lsbGZ1bCB2aW9sYXRpb24gb2YgdGhlIG9hdGggb2Ygb2ZmaWNlIHRyaWdnZXJzIEltcGVhY2htZW50IC8gQ2hlY2suJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBXQVZFX0NPTkZJR1M6IFdhdmVDb25maWdbXSA9IFtcbiAge1xuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdGb3VuZGF0aW9ucyBvZiBCYWxhbmNlJyxcbiAgICBwYWNrZXRDb3VudDogNixcbiAgICBzcGF3bkludGVydmFsU2VjOiA0LjgsXG4gICAgdHJhdmVsRHVyYXRpb25TZWM6IDEyLjUsXG4gICAgbWF4Q29uY3VycmVudDogMSxcbiAgICBoYXphcmRzOiBbXSxcbiAgfSxcbiAge1xuICAgIHdhdmU6IDIsXG4gICAgdGl0bGU6ICdFeGVjdXRpdmUgT3JkZXJzICYgQXBwb2ludG1lbnRzJyxcbiAgICBwYWNrZXRDb3VudDogOCxcbiAgICBzcGF3bkludGVydmFsU2VjOiA0LjIsXG4gICAgdHJhdmVsRHVyYXRpb25TZWM6IDExLjIsXG4gICAgbWF4Q29uY3VycmVudDogMixcbiAgICBoYXphcmRzOiBbJ3Bvd2VyX3N1cmdlJ10sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnQ29uc3RpdHV0aW9uYWwgRnJpY3Rpb24nLFxuICAgIHBhY2tldENvdW50OiAxMCxcbiAgICBzcGF3bkludGVydmFsU2VjOiAzLjcsXG4gICAgdHJhdmVsRHVyYXRpb25TZWM6IDEwLjIsXG4gICAgbWF4Q29uY3VycmVudDogMixcbiAgICBoYXphcmRzOiBbJ3Bvd2VyX3N1cmdlJywgJ2R1YWxfYnJhbmNoJ10sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA0LFxuICAgIHRpdGxlOiAnVHJlYXRpZXMgJiBQcmVzcyBGcmVlZG9tcycsXG4gICAgcGFja2V0Q291bnQ6IDExLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuMyxcbiAgICB0cmF2ZWxEdXJhdGlvblNlYzogOS40LFxuICAgIG1heENvbmN1cnJlbnQ6IDIsXG4gICAgaGF6YXJkczogWydncmlkbG9jaycsICdkdWFsX2JyYW5jaCddLFxuICB9LFxuICB7XG4gICAgd2F2ZTogNSxcbiAgICB0aXRsZTogJ0hpZ2gtVm9sdGFnZSBDaGVja3MnLFxuICAgIHBhY2tldENvdW50OiAxMixcbiAgICBzcGF3bkludGVydmFsU2VjOiAyLjk1LFxuICAgIHRyYXZlbER1cmF0aW9uU2VjOiA4LjgsXG4gICAgbWF4Q29uY3VycmVudDogMyxcbiAgICBoYXphcmRzOiBbJ3Bvd2VyX3N1cmdlJywgJ2R1YWxfYnJhbmNoJywgJ2dyaWRsb2NrJ10sXG4gIH0sXG4gIHtcbiAgICB3YXZlOiA2LFxuICAgIHRpdGxlOiAnU3VwcmVtZSBDb25zdGl0dXRpb25hbCBTdHJlc3MgVGVzdCcsXG4gICAgcGFja2V0Q291bnQ6IDE0LFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDIuNjUsXG4gICAgdHJhdmVsRHVyYXRpb25TZWM6IDguMixcbiAgICBtYXhDb25jdXJyZW50OiAzLFxuICAgIGhhemFyZHM6IFsncG93ZXJfc3VyZ2UnLCAnZHVhbF9icmFuY2gnXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFX0RFRlM6IFVwZ3JhZGVEZWZpbml0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ292ZXJyaWRlX3JlbGF5JyxcbiAgICBuYW1lOiAnT3ZlcnJpZGUgUmVsYXkgQm9vc3RlcicsXG4gICAgYnJhbmNoTGFiZWw6ICdMZWdpc2xhdGl2ZSBEb21lJyxcbiAgICBkZXNjcmlwdGlvbjogJ1Nsb3dzIGluY29taW5nIEV4ZWN1dGl2ZSBwdWxzZXMgYnkgMTIlIHBlciByYW5rIGFuZCBhZGRzICszNSBib251cyBzY29yZSBvbiBvdmVycmlkZXMuJyxcbiAgICBiYXNlQ29zdDogODAsXG4gICAgY29zdFN0ZXA6IDU1LFxuICAgIG1heFJhbms6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2p1ZGljaWFsX2FtcCcsXG4gICAgbmFtZTogJ0p1ZGljaWFsIFJldmlldyBBbXBsaWZpZXInLFxuICAgIGJyYW5jaExhYmVsOiAnSnVkaWNpYWwgRG9tZScsXG4gICAgZGVzY3JpcHRpb246ICdKdWRpY2lhbCBSZXZpZXcgY2hlY2tzIHJlc3RvcmUgKzUlIEdyaWQgU3RhYmlsaXR5IHBlciByYW5rIGFuZCBlbWl0IHdpZGVyIGdvbGQgc3VyZ2VzLicsXG4gICAgYmFzZUNvc3Q6IDkwLFxuICAgIGNvc3RTdGVwOiA2MCxcbiAgICBtYXhSYW5rOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzZW5hdGVfZmFzdHRyYWNrJyxcbiAgICBuYW1lOiAnU2VuYXRlIEZhc3QtVHJhY2snLFxuICAgIGJyYW5jaExhYmVsOiAnTGVnaXNsYXRpdmUgRG9tZScsXG4gICAgZGVzY3JpcHRpb246ICdHcmFudHMgKzE1IGV4dHJhIENpdmljIENyZWRpdHMgcGVyIHJhbmsgb24gZXZlcnkgY29ycmVjdCBjb25zdGl0dXRpb25hbCBjaGVjay4nLFxuICAgIGJhc2VDb3N0OiA4NSxcbiAgICBjb3N0U3RlcDogNTUsXG4gICAgbWF4UmFuazogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3VyZ2VfZGFtcGVuZXInLFxuICAgIG5hbWU6ICdTdXJnZSBEYW1wZW5lcicsXG4gICAgYnJhbmNoTGFiZWw6ICdDaXJjdWl0IENvcmUnLFxuICAgIGRlc2NyaXB0aW9uOiAnUmVkdWNlcyBHcmlkIFN0YWJpbGl0eSBsb3NzIGZyb20gYWxlcnRzL292ZXJsb2FkcyBieSAyMiUgcGVyIHJhbmsgYW5kIHdlYWtlbnMgUG93ZXIgU3VyZ2VzLicsXG4gICAgYmFzZUNvc3Q6IDk1LFxuICAgIGNvc3RTdGVwOiA2NSxcbiAgICBtYXhSYW5rOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGFiaWxpemVyX3JlcGFpcicsXG4gICAgbmFtZTogJ0VtZXJnZW5jeSBNYXJibGUgQ2FwYWNpdG9yJyxcbiAgICBicmFuY2hMYWJlbDogJ0NvcmUgUmVwYWlyJyxcbiAgICBkZXNjcmlwdGlvbjogJ0ltbWVkaWF0ZWx5IHJlc3RvcmVzICsyMiUgR3JpZCBTdGFiaWxpdHkgKHJlcGVhdGFibGUgYmV0d2VlbiB3YXZlcykuJyxcbiAgICBiYXNlQ29zdDogNzAsXG4gICAgY29zdFN0ZXA6IDIwLFxuICAgIG1heFJhbms6IDk5LFxuICAgIGlzQ29uc3VtYWJsZTogdHJ1ZSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIENoZWNrSWQsXG4gIEhhemFyZFR5cGUsXG4gIFJ1blN0YXRzLFxuICBTY3JlZW5Nb2RlLFxuICBVcGdyYWRlSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFRvYXN0UGF5bG9hZCB7XG4gIGtpbmQ6ICdhbGVydCcgfCAnZ29sZCcgfCAnaGF6YXJkJztcbiAgdGV4dDogc3RyaW5nO1xuICBkdXJhdGlvbk1zPzogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENpcmN1aXRFdmVudE1hcCB7XG4gICdodWQ6dXBkYXRlJzogKHN0YXRzOiBSdW5TdGF0cykgPT4gdm9pZDtcbiAgJ3NjcmVlbjpjaGFuZ2UnOiAoc2NyZWVuOiBTY3JlZW5Nb2RlLCBzdGF0czogUnVuU3RhdHMpID0+IHZvaWQ7XG4gICd0b2FzdDpzaG93JzogKHBheWxvYWQ6IFRvYXN0UGF5bG9hZCkgPT4gdm9pZDtcbiAgJ2NoZWNrOmZlZWRiYWNrJzogKHBheWxvYWQ6IHsgY2hlY2tJZDogQ2hlY2tJZDsgb2s6IGJvb2xlYW4gfSkgPT4gdm9pZDtcbiAgJ3VwZ3JhZGVzOnN5bmMnOiAocGF5bG9hZDoge1xuICAgIGNyZWRpdHM6IG51bWJlcjtcbiAgICByYW5rczogUmVjb3JkPFVwZ3JhZGVJZCwgbnVtYmVyPjtcbiAgICB3YXZlQ2xlYXJlZDogbnVtYmVyO1xuICAgIG5leHRXYXZlVGl0bGU6IHN0cmluZztcbiAgfSkgPT4gdm9pZDtcbiAgJ2hhemFyZDpjaGFuZ2UnOiAoaGF6YXJkOiBIYXphcmRUeXBlIHwgbnVsbCkgPT4gdm9pZDtcbiAgJ3VpOnN0YXJ0JzogKCkgPT4gdm9pZDtcbiAgJ3VpOmZpcmVfY2hlY2snOiAoY2hlY2tJZDogQ2hlY2tJZCkgPT4gdm9pZDtcbiAgJ3VpOmJ1eV91cGdyYWRlJzogKHVwZ3JhZGVJZDogVXBncmFkZUlkKSA9PiB2b2lkO1xuICAndWk6bmV4dF93YXZlJzogKCkgPT4gdm9pZDtcbiAgJ3VpOnJlcGxheSc6ICgpID0+IHZvaWQ7XG4gICd1aTpwYXVzZV90b2dnbGUnOiAocGF1c2VkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8Q2lyY3VpdEV2ZW50TWFwPigpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2hpbWVfZ29sZCdcbiAgfCAnYWxlcnRfYnV6eidcbiAgfCAndXBncmFkZV9jbGljaydcbiAgfCAnd2F2ZV9mYW5mYXJlJ1xuICB8ICdwYWNrZXRfc3Bhd24nXG4gIHwgJ2hhemFyZF9zdXJnZSdcbiAgfCAnc2VsZWN0X3BpbmcnO1xuXG5jbGFzcyBTb3VuZEVuZ2luZSB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd2ZXRvX2NpcmN1aXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgIGlmICh0aGlzLmxvYWRpbmdQcm9taXNlKSByZXR1cm4gdGhpcy5sb2FkaW5nUHJvbWlzZTtcblxuICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLmF1ZGlvXG4gICAgICAubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2lyY3VpdC5tcDMnLFxuICAgICAgICBjaGltZV9nb2xkOiAnYXNzZXRzL2F1ZGlvL2NoaW1lX2dvbGQud2F2JyxcbiAgICAgICAgYWxlcnRfYnV6ejogJ2Fzc2V0cy9hdWRpby9hbGVydF9idXp6LndhdicsXG4gICAgICAgIHVwZ3JhZGVfY2xpY2s6ICdhc3NldHMvYXVkaW8vdXBncmFkZV9jbGljay53YXYnLFxuICAgICAgICB3YXZlX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vd2F2ZV9mYW5mYXJlLndhdicsXG4gICAgICAgIHBhY2tldF9zcGF3bjogJ2Fzc2V0cy9hdWRpby9wYWNrZXRfc3Bhd24ud2F2JyxcbiAgICAgICAgaGF6YXJkX3N1cmdlOiAnYXNzZXRzL2F1ZGlvL2hhemFyZF9zdXJnZS53YXYnLFxuICAgICAgICBzZWxlY3RfcGluZzogJ2Fzc2V0cy9hdWRpby9zZWxlY3RfcGluZy53YXYnLFxuICAgICAgfSlcbiAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgfSlcbiAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgIC8vIEF1ZGlvIGlzIG5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICAgIH0pO1xuXG4gICAgcmV0dXJuIHRoaXMubG9hZGluZ1Byb21pc2U7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3Qgc291bmRFbmdpbmUgPSBuZXcgU291bmRFbmdpbmUoKTtcbiIsICJpbXBvcnQgeyBVUEdSQURFX0RFRlMgfSBmcm9tICcuLi9kYXRhL2Npdmljcyc7XG5pbXBvcnQgeyBnYW1lRXZlbnRzLCBUb2FzdFBheWxvYWQgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHsgc291bmRFbmdpbmUgfSBmcm9tICcuLi9hdWRpby9zb3VuZEVuZ2luZSc7XG5pbXBvcnQgeyBDaGVja0lkLCBSdW5TdGF0cywgU2NyZWVuTW9kZSwgVXBncmFkZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgT3ZlcmxheVVJIHtcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBjb25zb2xlQm90dG9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnNvbGUtYm90dG9tJykhO1xuICBwcml2YXRlIGNvbnNvbGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnNvbGUtaGludCcpITtcbiAgcHJpdmF0ZSB0b2FzdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBzdGFiaWxpdHlUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFiaWxpdHktdGV4dCcpITtcbiAgcHJpdmF0ZSBzdGFiaWxpdHlGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFiaWxpdHktZmlsbCcpITtcbiAgcHJpdmF0ZSB3YXZlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZScpITtcbiAgcHJpdmF0ZSByZW1haW5pbmdUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZW1haW5pbmcnKSE7XG4gIHByaXZhdGUgc2NvcmVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBzdHJlYWtUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgY3JlZGl0c1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNyZWRpdHMnKSE7XG5cbiAgcHJpdmF0ZSBtb2RhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhO1xuICBwcml2YXRlIG1vZGFsVXBncmFkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC11cGdyYWRlJykhO1xuICBwcml2YXRlIG1vZGFsUmVmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXJlZicpITtcbiAgcHJpdmF0ZSBtb2RhbEdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWdhbWVvdmVyJykhO1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dFdhdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtd2F2ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZWYnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbG9zZVJlZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtcmVmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdXBncmFkZUV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZS1leWVicm93JykhO1xuICBwcml2YXRlIHVwZ3JhZGVDcmVkaXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtY3JlZGl0cycpITtcbiAgcHJpdmF0ZSB1cGdyYWRlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlLWdyaWQnKSE7XG5cbiAgcHJpdmF0ZSBnYW1lb3ZlckV5ZWJyb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItZXllYnJvdycpITtcbiAgcHJpdmF0ZSBnYW1lb3ZlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXRpdGxlJykhO1xuICBwcml2YXRlIGdhbWVvdmVyRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1kZXNjJykhO1xuICBwcml2YXRlIHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuICBwcml2YXRlIHN0YXRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYmVzdCcpITtcbiAgcHJpdmF0ZSBzdGF0QWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1hY2N1cmFjeScpITtcbiAgcHJpdmF0ZSBzdGF0U3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc3RyZWFrJykhO1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVmT3BlbiA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc2V0dXBDb250cm9scygpO1xuICAgIHRoaXMuc3Vic2NyaWJlRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVQb2ludGVySGludCgpO1xuICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cENvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRXYXZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpuZXh0X3dhdmUnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpyZXBsYXknKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50b2dnbGVSZWZlcmVuY2VNb2RhbCgpKTtcbiAgICB0aGlzLmJ0bkNsb3NlUmVmLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50b2dnbGVSZWZlcmVuY2VNb2RhbChmYWxzZSkpO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmRFbmdpbmUudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBjaGVja0J1dHRvbnMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNoZWNrLWJ0bicpO1xuICAgIGNoZWNrQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2hlY2tJZCA9IGJ0bi5kYXRhc2V0LmNoZWNrIGFzIENoZWNrSWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChjaGVja0lkKSB7XG4gICAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpmaXJlX2NoZWNrJywgY2hlY2tJZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LmNvbnRhaW5zKCdhY3RpdmUnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6c3RhcnQnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBzb3VuZEVuZ2luZS50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2gnIHx8IGUua2V5ID09PSAnSCcgfHwgZS5rZXkgPT09ICc/Jykge1xuICAgICAgICBpZiAodGhpcy5odWRUb3AuY2xhc3NMaXN0LmNvbnRhaW5zKCd2aXNpYmxlJykpIHtcbiAgICAgICAgICB0aGlzLnRvZ2dsZVJlZmVyZW5jZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMucmVmT3Blbikge1xuICAgICAgICB0aGlzLnRvZ2dsZVJlZmVyZW5jZU1vZGFsKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Vic2NyaWJlRXZlbnRzKCk6IHZvaWQge1xuICAgIGdhbWVFdmVudHMub24oJ2h1ZDp1cGRhdGUnLCAoc3RhdHMpID0+IHRoaXMucmVuZGVySHVkKHN0YXRzKSk7XG4gICAgZ2FtZUV2ZW50cy5vbignc2NyZWVuOmNoYW5nZScsIChzY3JlZW4sIHN0YXRzKSA9PiB0aGlzLnJlbmRlclNjcmVlbihzY3JlZW4sIHN0YXRzKSk7XG4gICAgZ2FtZUV2ZW50cy5vbigndG9hc3Q6c2hvdycsIChwYXlsb2FkKSA9PiB0aGlzLnNob3dUb2FzdChwYXlsb2FkKSk7XG4gICAgZ2FtZUV2ZW50cy5vbignY2hlY2s6ZmVlZGJhY2snLCAoeyBjaGVja0lkLCBvayB9KSA9PiB0aGlzLmZsYXNoQ2hlY2tCdXR0b24oY2hlY2tJZCwgb2spKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1cGdyYWRlczpzeW5jJywgKHBheWxvYWQpID0+IHRoaXMucmVuZGVyVXBncmFkZXMocGF5bG9hZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb2ludGVySGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcztcbiAgICB0aGlzLmNvbnNvbGVIaW50LnRleHRDb250ZW50ID0gaXNUb3VjaFxuICAgICAgPyAnVGFwIGFuIGFjdGlvbiBwYWNrZXQgb3IgdGFwIGl0cyBtYXRjaGluZyBpbnN0aXR1dGlvbmFsIGNoZWNrIGJlbG93J1xuICAgICAgOiAnQ2xpY2sgYSBwYWNrZXQgKG9yIFRhYiB0byBzd2l0Y2gpIFx1MDBCNyBQcmVzcyAxXHUyMDEzNCBvciBjbGljayBhbiBpbnN0aXR1dGlvbmFsIGNoZWNrJztcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVMYWJlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHNvdW5kRW5naW5lLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlUmVmZXJlbmNlTW9kYWwoZm9yY2VTdGF0ZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnJlZk9wZW4gPSBmb3JjZVN0YXRlICE9PSB1bmRlZmluZWQgPyBmb3JjZVN0YXRlIDogIXRoaXMucmVmT3BlbjtcbiAgICB0aGlzLm1vZGFsUmVmLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMucmVmT3Blbik7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpwYXVzZV90b2dnbGUnLCB0aGlzLnJlZk9wZW4pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoc3RhdHM6IFJ1blN0YXRzKTogdm9pZCB7XG4gICAgdGhpcy5zdGFiaWxpdHlUZXh0LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0cy5zdGFiaWxpdHkpfSVgO1xuICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdHMuc3RhYmlsaXR5KSl9JWA7XG4gICAgdGhpcy5zdGFiaWxpdHlGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIHN0YXRzLnN0YWJpbGl0eSA8PSAzNSk7XG5cbiAgICB0aGlzLndhdmVUZXh0LnRleHRDb250ZW50ID0gYCR7c3RhdHMud2F2ZX0gLyAke3N0YXRzLnRvdGFsV2F2ZXN9YDtcbiAgICB0aGlzLnJlbWFpbmluZ1RleHQudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdHMucmVtYWluaW5nSW5XYXZlKTtcbiAgICB0aGlzLnNjb3JlVGV4dC50ZXh0Q29udGVudCA9IHN0YXRzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5zdHJlYWtUZXh0LnRleHRDb250ZW50ID0gYHgke3N0YXRzLm11bHRpcGxpZXJ9JHtzdGF0cy5zdHJlYWsgPiAwID8gYCAoJHtzdGF0cy5zdHJlYWt9KWAgOiAnJ31gO1xuICAgIHRoaXMuY3JlZGl0c1RleHQudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdHMuY3JlZGl0cyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjcmVlbihzY3JlZW46IFNjcmVlbk1vZGUsIHN0YXRzOiBSdW5TdGF0cyk6IHZvaWQge1xuICAgIHRoaXMucmVmT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMubW9kYWxSZWYuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG5cbiAgICB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLm1vZGFsVXBncmFkZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzY3JlZW4gPT09ICd1cGdyYWRlJyk7XG4gICAgdGhpcy5tb2RhbEdhbWVPdmVyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNjcmVlbiA9PT0gJ2dhbWVvdmVyJyk7XG5cbiAgICBjb25zdCBzaG93SHVkID0gc2NyZWVuID09PSAncGxheWluZycgfHwgc2NyZWVuID09PSAndXBncmFkZSc7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHNob3dIdWQpO1xuICAgIHRoaXMuY29uc29sZUJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc2NyZWVuID09PSAncGxheWluZycpO1xuXG4gICAgaWYgKHNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5yZW5kZXJHYW1lT3ZlcihzdGF0cyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVcGdyYWRlcyhwYXlsb2FkOiB7XG4gICAgY3JlZGl0czogbnVtYmVyO1xuICAgIHJhbmtzOiBSZWNvcmQ8VXBncmFkZUlkLCBudW1iZXI+O1xuICAgIHdhdmVDbGVhcmVkOiBudW1iZXI7XG4gICAgbmV4dFdhdmVUaXRsZTogc3RyaW5nO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy51cGdyYWRlRXllYnJvdy50ZXh0Q29udGVudCA9IGBXYXZlICR7cGF5bG9hZC53YXZlQ2xlYXJlZH0gU3RhYmlsaXplZCBcdTAwQjcgTmV4dDogJHtwYXlsb2FkLm5leHRXYXZlVGl0bGV9YDtcbiAgICB0aGlzLnVwZ3JhZGVDcmVkaXRzLnRleHRDb250ZW50ID0gYCR7cGF5bG9hZC5jcmVkaXRzfSBDcmVkaXRzYDtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBkZWYgb2YgVVBHUkFERV9ERUZTKSB7XG4gICAgICBjb25zdCByYW5rID0gcGF5bG9hZC5yYW5rc1tkZWYuaWRdID8/IDA7XG4gICAgICBjb25zdCBtYXhlZCA9ICFkZWYuaXNDb25zdW1hYmxlICYmIHJhbmsgPj0gZGVmLm1heFJhbms7XG4gICAgICBjb25zdCBjb3N0ID0gZGVmLmJhc2VDb3N0ICsgcmFuayAqIGRlZi5jb3N0U3RlcDtcbiAgICAgIGNvbnN0IGNhbkFmZm9yZCA9IHBheWxvYWQuY3JlZGl0cyA+PSBjb3N0ICYmICFtYXhlZDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAndXBncmFkZS1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidXBncmFkZS1uYW1lXCI+JHtkZWYubmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInVwZ3JhZGUtcmFua1wiPiR7ZGVmLmlzQ29uc3VtYWJsZSA/ICdSRVBBSVInIDogYFJBTksgJHtyYW5rfS8ke2RlZi5tYXhSYW5rfWB9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWRlc2NcIj4ke2RlZi5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidXktYnRuXCIgdHlwZT1cImJ1dHRvblwiICR7Y2FuQWZmb3JkID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICAke21heGVkID8gJ01BWEVEIE9VVCcgOiBgSU5TVEFMTCBcdTAwQjcgJHtjb3N0fSBDUkVESVRTYH1cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCBidG4gPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbicpITtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpidXlfdXBncmFkZScsIGRlZi5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudXBncmFkZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlcihzdGF0czogUnVuU3RhdHMpOiB2b2lkIHtcbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gc3RhdHMuY29ycmVjdENvdW50ICsgc3RhdHMud3JvbmdDb3VudCArIHN0YXRzLm92ZXJsb2FkQ291bnQ7XG4gICAgY29uc3QgYWNjdXJhY3kgPVxuICAgICAgdG90YWxBdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKChzdGF0cy5jb3JyZWN0Q291bnQgLyB0b3RhbEF0dGVtcHRzKSAqIDEwMCkgOiAwO1xuXG4gICAgaWYgKHN0YXRzLnZpY3RvcnkpIHtcbiAgICAgIHRoaXMuZ2FtZW92ZXJFeWVicm93LnRleHRDb250ZW50ID0gJ0FsbCA2IENvbnN0aXR1dGlvbmFsIFdhdmVzIFN0YWJpbGl6ZWQnO1xuICAgICAgdGhpcy5nYW1lb3ZlclRpdGxlLnRleHRDb250ZW50ID0gJ1JlcHVibGljIENpcmN1aXQgQmFsYW5jZWQhJztcbiAgICAgIHRoaXMuZ2FtZW92ZXJEZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgJ091dHN0YW5kaW5nIGNvbnN0aXR1dGlvbmFsIGVuZ2luZWVyaW5nISBFdmVyeSBicmFuY2ggb3ZlcnJlYWNoIHdhcyBjaGVja2VkIGNsZWFubHkgYW5kIHRoZSBTZXBhcmF0aW9uIG9mIFBvd2VycyBob2xkcyBzdHJvbmcuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nYW1lb3ZlckV5ZWJyb3cudGV4dENvbnRlbnQgPSBgR3JpZCBDb2xsYXBzZSBvbiBXYXZlICR7c3RhdHMud2F2ZX1gO1xuICAgICAgdGhpcy5nYW1lb3ZlclRpdGxlLnRleHRDb250ZW50ID0gJ1NlcGFyYXRpb24gb2YgUG93ZXJzIEZhdWx0JztcbiAgICAgIHRoaXMuZ2FtZW92ZXJEZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1VuY2hlY2tlZCBpbnN0aXR1dGlvbmFsIGFjdGlvbnMgb3ZlcmxvYWRlZCB0aGUgQ29uc3RpdHV0aW9uYWwgQ29yZS4gUmV2aWV3IHRoZSBjaGVja3MgbWF0cml4IGFuZCByZWFjdGl2YXRlIHRoZSBjaXJjdWl0ISc7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0U2NvcmUudGV4dENvbnRlbnQgPSBzdGF0cy5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuc3RhdEJlc3QudGV4dENvbnRlbnQgPSBzdGF0cy5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnN0YXRBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSVgO1xuICAgIHRoaXMuc3RhdFN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0cy5tYXhTdHJlYWspO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QocGF5bG9hZDogVG9hc3RQYXlsb2FkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IGBiYW5uZXItdG9hc3Qgc2hvdyAke3BheWxvYWQua2luZH1gO1xuICAgIHRoaXMudG9hc3RCYW5uZXIudGV4dENvbnRlbnQgPSBwYXlsb2FkLnRleHQ7XG5cbiAgICBjb25zdCBtcyA9IHBheWxvYWQuZHVyYXRpb25NcyA/PyAyMjAwO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIH0sIG1zKTtcbiAgfVxuXG4gIHByaXZhdGUgZmxhc2hDaGVja0J1dHRvbihjaGVja0lkOiBDaGVja0lkLCBvazogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KGAuY2hlY2stYnRuW2RhdGEtY2hlY2s9XCIke2NoZWNrSWR9XCJdYCk7XG4gICAgaWYgKCFidG4pIHJldHVybjtcbiAgICBjb25zdCBjbHMgPSBvayA/ICdmbGFzaC1nb29kJyA6ICdmbGFzaC1iYWQnO1xuICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdmbGFzaC1nb29kJywgJ2ZsYXNoLWJhZCcpO1xuICAgIC8vIEZvcmNlIHJlZmxvdyBmb3IgcmFwaWQgdHJpZ2dlcnNcbiAgICB2b2lkIGJ0bi5vZmZzZXRXaWR0aDtcbiAgICBidG4uY2xhc3NMaXN0LmFkZChjbHMpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGJ0bi5jbGFzc0xpc3QucmVtb3ZlKGNscyksIDI2MCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcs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dUJBQWEsVUFBVSxLQUFLO0FBQUEsUUFDOUIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sYUFBYSxZQUFZO0FBQUEsTUFDbEM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLFNBQVMsVUFBVTtBQUN6QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsdUJBQWEsZUFBZSxNQUFNO0FBQUEsUUFDcEM7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04scUJBQWEsVUFBVSxJQUFJO0FBQUEsTUFDN0I7QUFBQSxNQUNBLFNBQVM7QUFDUCxxQkFBYSxVQUFVLEtBQUs7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsWUFBWTtBQUNWLHFCQUFhLFlBQVk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsVUFBVSxTQUFrQjtBQUMxQixlQUFPLGFBQWEsbUJBQW1CLE9BQU87QUFBQSxNQUNoRDtBQUFBLE1BQ0EsV0FBVyxXQUFzQjtBQUMvQixlQUFPLGFBQWEsV0FBVyxTQUFTO0FBQUEsTUFDMUM7QUFBQSxNQUNBLFdBQVc7QUFDVCxxQkFBYSxjQUFjO0FBQUEsTUFDN0I7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

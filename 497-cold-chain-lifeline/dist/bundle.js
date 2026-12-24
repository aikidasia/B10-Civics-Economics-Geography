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

  // ../tmp/pf-build-phaser-shim-wXdjV0/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wXdjV0/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "cold_chain_lifeline_mute",
        defaultSfxMinGapMs: 60
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_cold_grid.mp3",
        dispatch: "assets/audio/sfx_dispatch.wav",
        warning: "assets/audio/sfx_warning.wav",
        customs_clear: "assets/audio/sfx_customs_clear.wav",
        storm_alert: "assets/audio/sfx_storm_alert.wav",
        delivery: "assets/audio/sfx_delivery.wav",
        supercool: "assets/audio/sfx_supercool.wav",
        spoil: "assets/audio/sfx_spoil.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.75) {
      this.mgr.unlock();
      this.mgr.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/MapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/scenarios.ts
  var WORLD_WIDTH = 1600;
  var WORLD_HEIGHT = 800;
  var SUPERCOOL_COST = 160;
  var SUPERCOOL_BONUS_HOURS = 14;
  var INTERCEPT_COST = 75;
  var BACKROAD_REROUTE_COST = 60;
  var CUSTOMS_EXPEDITE_COST = 130;
  var RESUPPLY_BATCH_COST = 220;
  var REGION_PROTECTED_BONUS = 200;
  var SCENARIOS = [
    {
      id: "archipelago",
      name: "Archipelago Relief",
      difficulty: "Standard",
      description: "Link coastal plants to highland towns and island clinics across calm seas.",
      startingFunds: 1150,
      batchThermalHours: 24,
      batchDoses: 100,
      globalImmunityTarget: 76,
      equitableFloor: 55,
      stormIntervalHours: 14,
      customsChance: 0.45,
      nodes: [
        {
          id: "plant_alpha",
          name: "Cryo-Plant Alpha",
          type: "plant",
          biome: "industrial",
          nx: 0.21,
          ny: 0.46,
          initialBatches: 5,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_metro",
          name: "North Air Hub",
          type: "hub",
          biome: "urban",
          nx: 0.44,
          ny: 0.25,
          initialBatches: 1,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_port",
          name: "Bay Port Hub",
          type: "hub",
          biome: "urban",
          nx: 0.57,
          ny: 0.48,
          initialBatches: 0,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "clinic_urban",
          name: "Delta Metro Clinic",
          type: "clinic",
          biome: "urban",
          nx: 0.65,
          ny: 0.23,
          initialBatches: 0,
          population: 140,
          targetImmunity: 75,
          initialImmunity: 12
        },
        {
          id: "clinic_highland",
          name: "Ridge Highland Clinic",
          type: "clinic",
          biome: "highland",
          nx: 0.43,
          ny: 0.54,
          initialBatches: 0,
          population: 90,
          targetImmunity: 75,
          initialImmunity: 8
        },
        {
          id: "clinic_atoll",
          name: "Atoll Island Clinic",
          type: "clinic",
          biome: "island",
          nx: 0.77,
          ny: 0.63,
          initialBatches: 0,
          population: 100,
          targetImmunity: 75,
          initialImmunity: 5
        },
        {
          id: "clinic_cay",
          name: "North Cay Clinic",
          type: "clinic",
          biome: "island",
          nx: 0.89,
          ny: 0.44,
          initialBatches: 0,
          population: 75,
          targetImmunity: 75,
          initialImmunity: 5
        }
      ],
      routes: [
        { id: "r1", from: "plant_alpha", to: "hub_metro", mode: "air", transitHours: 7, cost: 130, backroadHours: 14, curveOffset: -35 },
        { id: "r2", from: "plant_alpha", to: "clinic_highland", mode: "road", transitHours: 11, cost: 70, curveOffset: 22 },
        { id: "r3", from: "plant_alpha", to: "hub_port", mode: "road", transitHours: 15, cost: 90, hasCustoms: true, curveOffset: 30 },
        { id: "r4", from: "hub_metro", to: "clinic_urban", mode: "road", transitHours: 9, cost: 65, hasCustoms: true, curveOffset: -18 },
        { id: "r5", from: "hub_metro", to: "hub_port", mode: "air", transitHours: 6, cost: 115, backroadHours: 13, curveOffset: 24 },
        { id: "r6", from: "hub_metro", to: "clinic_cay", mode: "air", transitHours: 10, cost: 175, backroadHours: 18, curveOffset: -42 },
        { id: "r7", from: "hub_port", to: "clinic_highland", mode: "road", transitHours: 9, cost: 65, curveOffset: 20 },
        { id: "r8", from: "hub_port", to: "clinic_atoll", mode: "sea", transitHours: 12, cost: 85, curveOffset: 24 },
        { id: "r9", from: "hub_port", to: "clinic_cay", mode: "sea", transitHours: 14, cost: 95, curveOffset: -22 },
        { id: "r10", from: "clinic_atoll", to: "clinic_cay", mode: "sea", transitHours: 9, cost: 65, curveOffset: 18 }
      ]
    },
    {
      id: "highland_corridor",
      name: "Highland Corridor",
      difficulty: "Elevated",
      description: "Tighter 20h dry-ice limits, mountain weather fronts, and strict border customs.",
      startingFunds: 1300,
      batchThermalHours: 20,
      batchDoses: 100,
      globalImmunityTarget: 78,
      equitableFloor: 60,
      stormIntervalHours: 10,
      customsChance: 0.65,
      nodes: [
        {
          id: "plant_alpha",
          name: "Cryo-Plant Alpha",
          type: "plant",
          biome: "industrial",
          nx: 0.22,
          ny: 0.42,
          initialBatches: 4,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "plant_south",
          name: "Bio-Dock South",
          type: "plant",
          biome: "industrial",
          nx: 0.21,
          ny: 0.65,
          initialBatches: 3,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_central",
          name: "Central Air Hub",
          type: "hub",
          biome: "urban",
          nx: 0.47,
          ny: 0.24,
          initialBatches: 1,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_east",
          name: "East Harbor Hub",
          type: "hub",
          biome: "urban",
          nx: 0.6,
          ny: 0.46,
          initialBatches: 0,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "clinic_ridge",
          name: "Summit Ridge Clinic",
          type: "clinic",
          biome: "highland",
          nx: 0.43,
          ny: 0.47,
          initialBatches: 0,
          population: 100,
          targetImmunity: 78,
          initialImmunity: 10
        },
        {
          id: "clinic_alpine",
          name: "Alpine Pass Clinic",
          type: "clinic",
          biome: "highland",
          nx: 0.36,
          ny: 0.71,
          initialBatches: 0,
          population: 85,
          targetImmunity: 78,
          initialImmunity: 6
        },
        {
          id: "clinic_metro",
          name: "North Metro Clinic",
          type: "clinic",
          biome: "urban",
          nx: 0.69,
          ny: 0.21,
          initialBatches: 0,
          population: 135,
          targetImmunity: 78,
          initialImmunity: 14
        },
        {
          id: "clinic_atoll",
          name: "Atoll Island Clinic",
          type: "clinic",
          biome: "island",
          nx: 0.77,
          ny: 0.64,
          initialBatches: 0,
          population: 95,
          targetImmunity: 75,
          initialImmunity: 5
        },
        {
          id: "clinic_reef",
          name: "East Haven Clinic",
          type: "clinic",
          biome: "island",
          nx: 0.89,
          ny: 0.67,
          initialBatches: 0,
          population: 75,
          targetImmunity: 75,
          initialImmunity: 5
        }
      ],
      routes: [
        { id: "h1", from: "plant_alpha", to: "hub_central", mode: "air", transitHours: 7, cost: 135, backroadHours: 14, curveOffset: -30 },
        { id: "h2", from: "plant_alpha", to: "clinic_ridge", mode: "road", transitHours: 10, cost: 75, hasCustoms: true, curveOffset: 16 },
        { id: "h3", from: "plant_south", to: "clinic_alpine", mode: "road", transitHours: 9, cost: 65, curveOffset: 22 },
        { id: "h4", from: "plant_south", to: "clinic_ridge", mode: "road", transitHours: 11, cost: 75, hasCustoms: true, curveOffset: -18 },
        { id: "h5", from: "clinic_alpine", to: "hub_east", mode: "road", transitHours: 12, cost: 85, hasCustoms: true, curveOffset: 28 },
        { id: "h6", from: "hub_central", to: "clinic_metro", mode: "air", transitHours: 6, cost: 125, backroadHours: 13, curveOffset: -26 },
        { id: "h7", from: "hub_central", to: "hub_east", mode: "air", transitHours: 6, cost: 120, backroadHours: 13, curveOffset: 22 },
        { id: "h8", from: "hub_central", to: "clinic_ridge", mode: "road", transitHours: 9, cost: 70, curveOffset: -18 },
        { id: "h9", from: "hub_east", to: "clinic_atoll", mode: "sea", transitHours: 11, cost: 85, curveOffset: 20 },
        { id: "h10", from: "hub_east", to: "clinic_reef", mode: "air", transitHours: 9, cost: 165, backroadHours: 17, curveOffset: -35 },
        { id: "h11", from: "clinic_atoll", to: "clinic_reef", mode: "sea", transitHours: 8, cost: 60, curveOffset: 18 }
      ]
    },
    {
      id: "global_cold_grid",
      name: "Global Cold Grid",
      difficulty: "Capstone",
      description: "Full multi-region pandemic response with 6 clinics, frequent storms, and ultra-cold limits.",
      startingFunds: 1550,
      batchThermalHours: 19,
      batchDoses: 100,
      globalImmunityTarget: 80,
      equitableFloor: 65,
      stormIntervalHours: 8.5,
      customsChance: 0.72,
      nodes: [
        {
          id: "plant_alpha",
          name: "Cryo-Plant Alpha",
          type: "plant",
          biome: "industrial",
          nx: 0.21,
          ny: 0.42,
          initialBatches: 5,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "plant_south",
          name: "Bio-Dock South",
          type: "plant",
          biome: "industrial",
          nx: 0.2,
          ny: 0.65,
          initialBatches: 4,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_north",
          name: "Northern Air Hub",
          type: "hub",
          biome: "urban",
          nx: 0.46,
          ny: 0.22,
          initialBatches: 1,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "hub_harbor",
          name: "Harbor Transfer Hub",
          type: "hub",
          biome: "urban",
          nx: 0.58,
          ny: 0.47,
          initialBatches: 1,
          population: 0,
          targetImmunity: 0
        },
        {
          id: "clinic_metro_n",
          name: "North Metro Clinic",
          type: "clinic",
          biome: "urban",
          nx: 0.69,
          ny: 0.21,
          initialBatches: 0,
          population: 145,
          targetImmunity: 80,
          initialImmunity: 12
        },
        {
          id: "clinic_ridge",
          name: "Highland Ridge",
          type: "clinic",
          biome: "highland",
          nx: 0.42,
          ny: 0.48,
          initialBatches: 0,
          population: 95,
          targetImmunity: 80,
          initialImmunity: 8
        },
        {
          id: "clinic_alpine",
          name: "Alpine Pass",
          type: "clinic",
          biome: "highland",
          nx: 0.35,
          ny: 0.72,
          initialBatches: 0,
          population: 90,
          targetImmunity: 80,
          initialImmunity: 5
        },
        {
          id: "clinic_south_reef",
          name: "South Reef Clinic",
          type: "clinic",
          biome: "island",
          nx: 0.67,
          ny: 0.75,
          initialBatches: 0,
          population: 80,
          targetImmunity: 78,
          initialImmunity: 5
        },
        {
          id: "clinic_atoll",
          name: "Central Atoll",
          type: "clinic",
          biome: "island",
          nx: 0.78,
          ny: 0.62,
          initialBatches: 0,
          population: 105,
          targetImmunity: 78,
          initialImmunity: 6
        },
        {
          id: "clinic_cay",
          name: "North Cay Station",
          type: "clinic",
          biome: "island",
          nx: 0.89,
          ny: 0.43,
          initialBatches: 0,
          population: 85,
          targetImmunity: 78,
          initialImmunity: 4
        }
      ],
      routes: [
        { id: "g1", from: "plant_alpha", to: "hub_north", mode: "air", transitHours: 7, cost: 135, backroadHours: 14, curveOffset: -30 },
        { id: "g2", from: "plant_alpha", to: "clinic_ridge", mode: "road", transitHours: 10, cost: 75, hasCustoms: true, curveOffset: 16 },
        { id: "g3", from: "plant_south", to: "clinic_alpine", mode: "road", transitHours: 8.5, cost: 65, curveOffset: 18 },
        { id: "g4", from: "plant_south", to: "clinic_ridge", mode: "road", transitHours: 11, cost: 75, hasCustoms: true, curveOffset: -18 },
        { id: "g5", from: "hub_north", to: "clinic_metro_n", mode: "air", transitHours: 6, cost: 120, backroadHours: 12, curveOffset: -25 },
        { id: "g6", from: "hub_north", to: "hub_harbor", mode: "air", transitHours: 6.5, cost: 120, backroadHours: 13, curveOffset: 24 },
        { id: "g7", from: "hub_north", to: "clinic_cay", mode: "air", transitHours: 10, cost: 180, backroadHours: 18, curveOffset: -48 },
        { id: "g8", from: "clinic_ridge", to: "hub_harbor", mode: "road", transitHours: 8, cost: 65, hasCustoms: true, curveOffset: 16 },
        { id: "g9", from: "clinic_alpine", to: "clinic_south_reef", mode: "sea", transitHours: 13, cost: 95, curveOffset: 30 },
        { id: "g10", from: "hub_harbor", to: "clinic_south_reef", mode: "sea", transitHours: 10, cost: 80, curveOffset: -18 },
        { id: "g11", from: "hub_harbor", to: "clinic_atoll", mode: "sea", transitHours: 10.5, cost: 85, curveOffset: 18 },
        { id: "g12", from: "hub_harbor", to: "clinic_cay", mode: "air", transitHours: 8.5, cost: 160, backroadHours: 16, curveOffset: -24 },
        { id: "g13", from: "clinic_atoll", to: "clinic_cay", mode: "sea", transitHours: 8.5, cost: 65, curveOffset: 18 }
      ]
    }
  ];

  // src/scenes/MapScene.ts
  var ROUTE_COLORS = {
    air: 3732223,
    road: 16103746,
    sea: 3073702
  };
  var MapScene = class extends import_phaser.default.Scene {
    sim;
    onSceneReady;
    mapBg;
    routesGfx;
    routePulseGfx;
    stormGfx;
    fxGfx;
    nodeVisuals = /* @__PURE__ */ new Map();
    shipmentVisuals = /* @__PURE__ */ new Map();
    demoCrafts = [];
    pulsePhase = 0;
    lastScenarioId = "";
    resizeBound = false;
    ripples = [];
    constructor() {
      super("MapScene");
    }
    bindSimulation(sim, onReady) {
      this.sim = sim;
      this.onSceneReady = onReady;
    }
    preload() {
      this.load.image("world_map", "assets/backgrounds/world_map.png");
      this.load.image("cargo_plane", "assets/sprites/cargo_plane.png");
      this.load.image("solar_truck", "assets/sprites/solar_truck.png");
      this.load.image("cargo_ship", "assets/sprites/cargo_ship.png");
      this.load.image("plant_icon", "assets/sprites/plant_icon.png");
      this.load.image("hub_icon", "assets/sprites/hub_icon.png");
      this.load.image("clinic_icon", "assets/sprites/clinic_icon.png");
    }
    create() {
      this.nodeVisuals.clear();
      this.shipmentVisuals.clear();
      this.demoCrafts = [];
      this.ripples = [];
      this.lastScenarioId = "";
      this.mapBg = this.add.image(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, "world_map");
      this.mapBg.setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT);
      this.mapBg.setDepth(0);
      this.routesGfx = this.add.graphics().setDepth(2);
      this.routePulseGfx = this.add.graphics().setDepth(3);
      this.stormGfx = this.add.graphics().setDepth(8);
      this.fxGfx = this.add.graphics().setDepth(14);
      this.input.on("pointerdown", (_pointer, currentlyOver) => {
        if (currentlyOver.length === 0 && this.sim.screen === "playing") {
          this.sim.selectNode(null);
        }
      });
      const handleSimEvent = (ev) => this.onSimEvent(ev);
      this.sim.on("event", handleSimEvent);
      const handleResize = () => this.updateCameraFraming();
      if (!this.resizeBound) {
        this.scale.on("resize", handleResize);
        this.resizeBound = true;
      }
      this.events.once("shutdown", () => {
        this.sim.off("event", handleSimEvent);
        this.scale.off("resize", handleResize);
        this.resizeBound = false;
      });
      this.rebuildScenarioVisuals();
      this.createTitleDemoCrafts();
      this.updateCameraFraming();
      if (this.onSceneReady) {
        this.onSceneReady();
      }
    }
    updateCameraFraming() {
      if (!this.cameras?.main) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      if (vw <= 0 || vh <= 0) return;
      const scaleX = vw / WORLD_WIDTH;
      const scaleY = vh / WORLD_HEIGHT;
      const zoom = Math.max(scaleX, scaleY) * 0.96;
      const fitZoom = Math.min(scaleX, scaleY);
      const finalZoom = vw / vh < 1.55 ? fitZoom : Math.min(zoom, fitZoom * 1.12);
      this.cameras.main.setZoom(finalZoom);
      this.cameras.main.centerOn(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
    }
    rebuildScenarioVisuals() {
      for (const nv of this.nodeVisuals.values()) {
        nv.container.destroy();
      }
      this.nodeVisuals.clear();
      for (const sv of this.shipmentVisuals.values()) {
        sv.container.destroy();
      }
      this.shipmentVisuals.clear();
      this.lastScenarioId = this.sim.scenario.id;
      for (const node of this.sim.nodes.values()) {
        const pos = this.sim.getNodeWorldPos(node.id);
        const container = this.add.container(pos.x, pos.y).setDepth(5);
        const ringGfx = this.add.graphics();
        const texKey = node.type === "plant" ? "plant_icon" : node.type === "hub" ? "hub_icon" : "clinic_icon";
        const sprite = this.add.image(0, 0, texKey);
        const targetSize = node.type === "plant" ? 62 : node.type === "hub" ? 54 : 52;
        sprite.setDisplaySize(targetSize, targetSize);
        const badgeBg = this.add.graphics();
        const badgeText = this.add.text(22, -22, "", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#041322"
        }).setOrigin(0.5);
        const labelText = this.add.text(0, 38, node.name, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "14px",
          fontStyle: "bold",
          color: "#edf7ff",
          backgroundColor: "rgba(7, 17, 31, 0.82)",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5, 0);
        container.add([ringGfx, sprite, badgeBg, badgeText, labelText]);
        const hitZone = this.add.zone(0, 0, 84, 84).setOrigin(0.5).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => this.onNodeClicked(node.id));
        container.add(hitZone);
        this.nodeVisuals.set(node.id, {
          container,
          ringGfx,
          sprite,
          badgeBg,
          badgeText,
          labelText
        });
      }
    }
    createTitleDemoCrafts() {
      for (const d of this.demoCrafts) {
        d.sprite.destroy();
      }
      this.demoCrafts = [];
      const routes = Array.from(this.sim.routes.values());
      const sampleCount = Math.min(4, routes.length);
      for (let i = 0; i < sampleCount; i++) {
        const r = routes[i * 2 % routes.length];
        const tex = r.mode === "air" ? "cargo_plane" : r.mode === "sea" ? "cargo_ship" : "solar_truck";
        const spr = this.add.image(0, 0, tex).setDepth(6);
        spr.setDisplaySize(r.mode === "air" ? 38 : 34, r.mode === "air" ? 38 : 19);
        this.demoCrafts.push({
          sprite: spr,
          routeIdx: i * 2 % routes.length,
          t: i * 0.25,
          speed: r.mode === "air" ? 0.14 : 0.08
        });
      }
    }
    onNodeClicked(nodeId) {
      if (this.sim.screen !== "playing") return;
      if (this.sim.selectedNodeId && this.sim.selectedNodeId !== nodeId) {
        const origin = this.sim.nodes.get(this.sim.selectedNodeId);
        if (origin && origin.batches > 0) {
          const outbound = this.sim.getOutboundRoutes(origin.id).find((o) => o.dest.id === nodeId);
          if (outbound) {
            const ok = this.sim.dispatch(origin.id, outbound.route.id);
            if (ok) return;
          }
        }
      }
      this.sim.selectNode(nodeId);
    }
    onSimEvent(ev) {
      if (ev.x !== void 0 && ev.y !== void 0) {
        const color = ev.type === "spoil" || ev.type === "thermal_warning" ? 16733296 : ev.type === "storm_spawn" || ev.type === "storm_ground" ? 16103746 : ev.type === "region_protected" || ev.type === "arrive_clinic" ? 3073702 : 3732223;
        this.ripples.push({
          x: ev.x,
          y: ev.y,
          radius: 10,
          maxRadius: ev.type === "region_protected" ? 95 : 58,
          color,
          alpha: 0.9
        });
        this.spawnFloatingCallout(ev.x, ev.y - 38, ev.message, color);
      }
    }
    spawnFloatingCallout(x, y, message, colorHex) {
      const cssColor = "#" + colorHex.toString(16).padStart(6, "0");
      const txt = this.add.text(x, y, message, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: cssColor,
        backgroundColor: "rgba(6, 15, 28, 0.88)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(20);
      this.tweens.add({
        targets: txt,
        y: y - 42,
        alpha: 0,
        duration: 1850,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    update(_time, delta) {
      const dtSec = Math.min(0.1, delta / 1e3);
      this.pulsePhase = (this.pulsePhase + dtSec * 0.9) % 1;
      if (this.sim.scenario.id !== this.lastScenarioId) {
        this.rebuildScenarioVisuals();
        this.createTitleDemoCrafts();
      }
      if (this.sim.screen === "playing") {
        this.sim.step(dtSec);
      }
      this.drawRoutes();
      this.updateNodes();
      this.updateShipments();
      this.updateDemoCrafts(dtSec);
      this.drawStorms(dtSec);
      this.drawRipples(dtSec);
    }
    updateDemoCrafts(dtSec) {
      const showDemo = this.sim.screen === "title";
      const routes = Array.from(this.sim.routes.values());
      for (const d of this.demoCrafts) {
        d.sprite.setVisible(showDemo);
        if (!showDemo || routes.length === 0) continue;
        d.t = (d.t + dtSec * d.speed) % 1;
        const r = routes[d.routeIdx % routes.length];
        const pt = this.sim.sampleRoute(r, d.t, false);
        d.sprite.setPosition(pt.x, pt.y);
        d.sprite.setRotation(pt.angle);
      }
    }
    drawRoutes() {
      this.routesGfx.clear();
      this.routePulseGfx.clear();
      const selectedNode = this.sim.selectedNodeId ? this.sim.nodes.get(this.sim.selectedNodeId) : null;
      const canDispatchFromSelected = Boolean(selectedNode && selectedNode.batches > 0);
      for (const r of this.sim.routes.values()) {
        const isHighlighted = canDispatchFromSelected && (r.from === this.sim.selectedNodeId || r.to === this.sim.selectedNodeId);
        const isStormed = this.sim.isRouteStormed(r.id);
        const baseColor = isStormed ? 16103746 : ROUTE_COLORS[r.mode];
        const alpha = isHighlighted ? 0.95 : 0.36;
        const lineWidth = isHighlighted ? 4.2 : 2.4;
        const steps = 28;
        this.routesGfx.lineStyle(lineWidth, baseColor, alpha);
        for (let i = 0; i < steps; i++) {
          if (r.mode === "air" && i % 2 === 1) continue;
          if (r.mode === "sea" && i % 3 === 2) continue;
          const p0 = this.sim.sampleRoute(r, i / steps, false);
          const p1 = this.sim.sampleRoute(r, (i + 1) / steps, false);
          this.routesGfx.beginPath();
          this.routesGfx.moveTo(p0.x, p0.y);
          this.routesGfx.lineTo(p1.x, p1.y);
          this.routesGfx.strokePath();
        }
        if (r.hasCustoms) {
          const mid = this.sim.sampleRoute(r, 0.5, false);
          this.routesGfx.fillStyle(595496, 0.95);
          this.routesGfx.lineStyle(2, 3732223, 0.9);
          this.routesGfx.beginPath();
          this.routesGfx.moveTo(mid.x, mid.y - 9);
          this.routesGfx.lineTo(mid.x + 9, mid.y);
          this.routesGfx.lineTo(mid.x, mid.y + 9);
          this.routesGfx.lineTo(mid.x - 9, mid.y);
          this.routesGfx.closePath();
          this.routesGfx.fillPath();
          this.routesGfx.strokePath();
        }
        if (isHighlighted) {
          const reverse = r.to === this.sim.selectedNodeId;
          for (let k = 0; k < 3; k++) {
            const t = (this.pulsePhase + k / 3) % 1;
            const pt = this.sim.sampleRoute(r, t, reverse);
            this.routePulseGfx.fillStyle(baseColor, 0.95);
            this.routePulseGfx.fillCircle(pt.x, pt.y, 4.5);
          }
        }
      }
    }
    updateNodes() {
      for (const node of this.sim.nodes.values()) {
        const nv = this.nodeVisuals.get(node.id);
        if (!nv) continue;
        const isSelected = this.sim.selectedNodeId === node.id;
        nv.ringGfx.clear();
        nv.badgeBg.clear();
        if (isSelected) {
          const pulse = 36 + Math.sin(this.pulsePhase * Math.PI * 2) * 3.5;
          nv.ringGfx.lineStyle(3.5, 3732223, 0.92);
          nv.ringGfx.strokeCircle(0, 0, pulse);
          nv.ringGfx.fillStyle(3732223, 0.14);
          nv.ringGfx.fillCircle(0, 0, pulse);
        }
        if (node.type === "clinic") {
          const radius = 33;
          nv.ringGfx.lineStyle(5, 728112, 0.9);
          nv.ringGfx.strokeCircle(0, 0, radius);
          const pct = Math.max(0, Math.min(1, node.immunity / 100));
          const meterColor = node.immunity >= node.targetImmunity ? 3073702 : 3732223;
          if (pct > 0) {
            nv.ringGfx.lineStyle(5, meterColor, 1);
            nv.ringGfx.beginPath();
            nv.ringGfx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
            nv.ringGfx.strokePath();
          }
          const targetAngle = -Math.PI / 2 + Math.PI * 2 * (node.targetImmunity / 100);
          nv.ringGfx.lineStyle(2.5, 16777215, 0.95);
          nv.ringGfx.beginPath();
          nv.ringGfx.moveTo(Math.cos(targetAngle) * (radius - 4), Math.sin(targetAngle) * (radius - 4));
          nv.ringGfx.lineTo(Math.cos(targetAngle) * (radius + 5), Math.sin(targetAngle) * (radius + 5));
          nv.ringGfx.strokePath();
          nv.badgeBg.fillStyle(node.immunity >= node.targetImmunity ? 3073702 : 3732223, 1);
          nv.badgeBg.fillRoundedRect(4, -33, 40, 20, 6);
          nv.badgeText.setPosition(24, -23).setText(`${node.immunity}%`);
        } else {
          const hasBatches = node.batches > 0;
          nv.badgeBg.fillStyle(hasBatches ? 3732223 : 2768984, 1);
          nv.badgeBg.fillRoundedRect(10, -33, 28, 22, 7);
          nv.badgeText.setPosition(24, -22).setColor(hasBatches ? "#041322" : "#93b3cc").setText(`${node.batches}`);
        }
      }
    }
    updateShipments() {
      const activeIds = new Set(this.sim.shipments.map((s) => s.id));
      for (const [id, vis] of this.shipmentVisuals.entries()) {
        if (!activeIds.has(id)) {
          vis.container.destroy();
          this.shipmentVisuals.delete(id);
        }
      }
      for (const s of this.sim.shipments) {
        let vis = this.shipmentVisuals.get(s.id);
        if (!vis) {
          vis = this.createShipmentVisual(s);
          this.shipmentVisuals.set(s.id, vis);
        }
        const pt = this.sim.getShipmentPosition(s);
        vis.container.setPosition(pt.x, pt.y);
        const desiredTex = s.mode === "air" ? "cargo_plane" : s.mode === "sea" ? "cargo_ship" : "solar_truck";
        if (vis.sprite.texture.key !== desiredTex) {
          vis.sprite.setTexture(desiredTex);
        }
        vis.sprite.setDisplaySize(s.mode === "air" ? 40 : 36, s.mode === "air" ? 40 : 19);
        vis.sprite.setRotation(pt.angle);
        const ratio = Math.max(0, Math.min(1, s.thermalHoursLeft / s.thermalMaxHours));
        const thermalColor = ratio > 0.45 ? 3732223 : ratio > 0.24 ? 16103746 : 16733296;
        const isSelected = this.sim.selectedShipmentId === s.id;
        vis.timerGfx.clear();
        if (isSelected) {
          vis.timerGfx.lineStyle(2.5, 3732223, 0.95);
          vis.timerGfx.strokeCircle(0, 0, 26);
        }
        vis.timerGfx.fillStyle(397600, 0.92);
        vis.timerGfx.fillRoundedRect(-26, -34, 52, 16, 4);
        vis.timerGfx.lineStyle(1.4, thermalColor, 0.9);
        vis.timerGfx.strokeRoundedRect(-26, -34, 52, 16, 4);
        vis.timerGfx.fillStyle(thermalColor, 0.95);
        vis.timerGfx.fillRoundedRect(-23, -23, Math.max(2, 46 * ratio), 3, 1.5);
        const cssColor = "#" + thermalColor.toString(16).padStart(6, "0");
        vis.timerText.setColor(cssColor).setText(`${s.thermalHoursLeft.toFixed(1)}h`);
        if (s.status === "grounded_storm") {
          vis.alertText.setVisible(true).setText("STORM!").setBackgroundColor("#9e6409");
        } else if (s.status === "held_customs") {
          vis.alertText.setVisible(true).setText("CUSTOMS").setBackgroundColor("#0c5c75");
        } else {
          vis.alertText.setVisible(false);
        }
      }
    }
    createShipmentVisual(s) {
      const container = this.add.container(0, 0).setDepth(10);
      const tex = s.mode === "air" ? "cargo_plane" : s.mode === "sea" ? "cargo_ship" : "solar_truck";
      const sprite = this.add.image(0, 0, tex);
      const timerGfx = this.add.graphics();
      const timerText = this.add.text(0, -30, "", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#38f2ff"
      }).setOrigin(0.5);
      const alertText = this.add.text(0, 22, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#9e6409",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5).setVisible(false);
      const hitZone = this.add.zone(0, 0, 64, 64).setOrigin(0.5).setInteractive({ useHandCursor: true });
      hitZone.on("pointerdown", () => {
        this.sim.selectShipment(s.id);
      });
      container.add([sprite, timerGfx, timerText, alertText, hitZone]);
      return { container, sprite, timerGfx, timerText, alertText };
    }
    drawStorms(dtSec) {
      this.stormGfx.clear();
      const rot = this.pulsePhase * Math.PI * 2;
      for (const st of this.sim.storms) {
        const alpha = Math.min(0.85, st.remainingHours / 2);
        this.stormGfx.fillStyle(16103746, 0.14 * alpha);
        this.stormGfx.fillCircle(st.x, st.y, 44);
        this.stormGfx.lineStyle(2.5, 16103746, 0.72 * alpha);
        for (let arm = 0; arm < 3; arm++) {
          const startA = rot + arm * Math.PI * 2 / 3;
          this.stormGfx.beginPath();
          this.stormGfx.arc(st.x, st.y, 28, startA, startA + 1.15, false);
          this.stormGfx.strokePath();
        }
        this.stormGfx.lineStyle(2, 3732223, 0.65 * alpha);
        this.stormGfx.strokeCircle(st.x, st.y, 16 + Math.sin(rot * 2) * 3);
      }
      void dtSec;
    }
    drawRipples(dtSec) {
      this.fxGfx.clear();
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.radius += dtSec * 85;
        rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);
        if (rp.alpha <= 0.02) {
          this.ripples.splice(i, 1);
          continue;
        }
        this.fxGfx.lineStyle(3, rp.color, rp.alpha);
        this.fxGfx.strokeCircle(rp.x, rp.y, rp.radius);
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var CUSTOMS_CODE_POOL = [
    { code: "CRYO-70C", stamp: "ULTRA-COLD SEAL" },
    { code: "WHO-B42", stamp: "HUMANITARIAN EXEMPT" },
    { code: "DRY-ICE-9", stamp: "THERMAL LOG OK" },
    { code: "VAC-88X", stamp: "BIO-SAFE MANIFEST" },
    { code: "COLD-12K", stamp: "PRIORITY TRANSIT" },
    { code: "MED-309", stamp: "CLINIC CONSIGNMENT" }
  ];
  var REAL_SEC_PER_SIM_HOUR = 1.15;
  var ColdChainSimulation = class extends eventemitter3_default {
    screen = "title";
    scenario = SCENARIOS[0];
    nodes = /* @__PURE__ */ new Map();
    routes = /* @__PURE__ */ new Map();
    shipments = [];
    storms = [];
    customsHolds = /* @__PURE__ */ new Map();
    funds = 0;
    elapsedHours = 0;
    paused = false;
    speed = 1;
    selectedNodeId = null;
    selectedShipmentId = null;
    deliveredDoses = 0;
    spoiledDoses = 0;
    dispatchedBatches = 0;
    customsClearedFree = 0;
    victory = null;
    gameOverReason = "";
    nextShipmentSeq = 1;
    nextStormSeq = 1;
    stormCooldown = 7;
    rngState = 1337;
    constructor() {
      super();
      this.loadScenario(SCENARIOS[0].id, "title");
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    loadScenario(scenarioId, targetScreen = "playing") {
      const found = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
      this.scenario = found;
      this.screen = targetScreen;
      this.nodes.clear();
      this.routes.clear();
      this.shipments = [];
      this.storms = [];
      this.customsHolds.clear();
      for (const n of found.nodes) {
        this.nodes.set(n.id, {
          ...n,
          batches: n.initialBatches,
          immunity: n.initialImmunity ?? 0,
          protectedAwarded: false,
          dosesReceived: 0
        });
      }
      for (const r of found.routes) {
        this.routes.set(r.id, { ...r });
      }
      this.funds = found.startingFunds;
      this.elapsedHours = 0;
      this.paused = false;
      this.speed = 1;
      this.selectedNodeId = targetScreen === "playing" ? found.nodes[0].id : null;
      this.selectedShipmentId = null;
      this.deliveredDoses = 0;
      this.spoiledDoses = 0;
      this.dispatchedBatches = 0;
      this.customsClearedFree = 0;
      this.victory = null;
      this.gameOverReason = "";
      this.nextShipmentSeq = 1;
      this.nextStormSeq = 1;
      this.stormCooldown = Math.max(5.5, found.stormIntervalHours * 0.65);
      this.rngState = 49701 + scenarioId.length * 911;
      this.emit("changed");
    }
    getNodeWorldPos(nodeId) {
      const n = this.nodes.get(nodeId);
      if (!n) return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5 };
      return { x: n.nx * WORLD_WIDTH, y: n.ny * WORLD_HEIGHT };
    }
    getRouteGeometry(route, reverse = false) {
      const a = this.getNodeWorldPos(reverse ? route.to : route.from);
      const b = this.getNodeWorldPos(reverse ? route.from : route.to);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (route.curveOffset ?? 0) * (reverse ? -1 : 1);
      return {
        x0: a.x,
        y0: a.y,
        cx: mx + nx * offset,
        cy: my + ny * offset,
        x1: b.x,
        y1: b.y
      };
    }
    sampleRoute(route, t, reverse = false) {
      const g = this.getRouteGeometry(route, reverse);
      const u = Math.max(0, Math.min(1, t));
      const inv = 1 - u;
      const x = inv * inv * g.x0 + 2 * inv * u * g.cx + u * u * g.x1;
      const y = inv * inv * g.y0 + 2 * inv * u * g.cy + u * u * g.y1;
      const tx = 2 * inv * (g.cx - g.x0) + 2 * u * (g.x1 - g.cx);
      const ty = 2 * inv * (g.cy - g.y0) + 2 * u * (g.y1 - g.cy);
      return { x, y, angle: Math.atan2(ty, tx) };
    }
    getShipmentPosition(s) {
      const r = this.routes.get(s.routeId);
      if (!r) return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5, angle: 0 };
      const reverse = r.from !== s.fromId;
      return this.sampleRoute(r, s.progress, reverse);
    }
    getOutboundRoutes(nodeId) {
      const result = [];
      for (const r of this.routes.values()) {
        if (r.from === nodeId) {
          const dest = this.nodes.get(r.to);
          if (dest) result.push({ route: r, dest });
        } else if (r.to === nodeId) {
          const dest = this.nodes.get(r.from);
          if (dest) result.push({ route: r, dest });
        }
      }
      return result;
    }
    isRouteStormed(routeId) {
      return this.storms.some((st) => st.routeId === routeId);
    }
    selectNode(nodeId) {
      this.selectedNodeId = nodeId;
      if (nodeId) {
        this.selectedShipmentId = null;
      }
      this.emit("changed");
    }
    selectShipment(shipmentId) {
      this.selectedShipmentId = shipmentId;
      if (shipmentId) {
        this.selectedNodeId = null;
      }
      this.emit("changed");
    }
    dispatch(fromId, routeId) {
      if (this.screen !== "playing") return false;
      const origin = this.nodes.get(fromId);
      const route = this.routes.get(routeId);
      if (!origin || !route) return false;
      if (origin.batches <= 0) return false;
      if (this.funds < route.cost) return false;
      const toId = route.from === fromId ? route.to : route.to === fromId ? route.from : null;
      if (!toId) return false;
      origin.batches -= 1;
      this.funds -= route.cost;
      this.dispatchedBatches += 1;
      const shipment = {
        id: `SHP-${this.nextShipmentSeq++}`,
        routeId: route.id,
        fromId,
        toId,
        mode: route.mode,
        progress: 0,
        transitHours: route.transitHours,
        thermalHoursLeft: this.scenario.batchThermalHours,
        thermalMaxHours: this.scenario.batchThermalHours,
        doses: this.scenario.batchDoses,
        status: "moving",
        reroutedByRoad: false,
        customsChecked: false,
        warningPlayed: false,
        waitingStorm: false
      };
      this.shipments.push(shipment);
      const pos = this.getNodeWorldPos(fromId);
      const dest = this.nodes.get(toId);
      this.emit("event", {
        type: "dispatch",
        message: `Dispatched ${route.mode.toUpperCase()} batch to ${dest?.name ?? toId}`,
        x: pos.x,
        y: pos.y,
        shipmentId: shipment.id
      });
      this.emit("changed");
      return true;
    }
    buyResupplyBatch(plantId) {
      if (this.screen !== "playing") return false;
      const node = this.nodes.get(plantId);
      if (!node || node.type !== "plant") return false;
      if (this.funds < RESUPPLY_BATCH_COST) return false;
      this.funds -= RESUPPLY_BATCH_COST;
      node.batches += 1;
      const pos = this.getNodeWorldPos(plantId);
      this.emit("event", {
        type: "resupply",
        message: `+1 Fresh Batch at ${node.name}`,
        x: pos.x,
        y: pos.y,
        nodeId: plantId,
        positive: true
      });
      this.emit("changed");
      return true;
    }
    supercoolShipment(shipmentId) {
      if (this.screen !== "playing") return false;
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      if (!s || this.funds < SUPERCOOL_COST) return false;
      this.funds -= SUPERCOOL_COST;
      s.thermalHoursLeft = Math.min(s.thermalMaxHours, s.thermalHoursLeft + SUPERCOOL_BONUS_HOURS);
      s.warningPlayed = false;
      const pos = this.getShipmentPosition(s);
      this.emit("event", {
        type: "supercool",
        message: `Supercooled! +${SUPERCOOL_BONUS_HOURS}h Dry-Ice`,
        x: pos.x,
        y: pos.y,
        shipmentId: s.id,
        positive: true
      });
      this.emit("changed");
      return true;
    }
    interceptShipment(shipmentId) {
      if (this.screen !== "playing") return false;
      const idx = this.shipments.findIndex((sh) => sh.id === shipmentId);
      if (idx === -1 || this.funds < INTERCEPT_COST) return false;
      const s = this.shipments[idx];
      this.funds -= INTERCEPT_COST;
      const pos = this.getShipmentPosition(s);
      let nearest = null;
      let bestDist = Infinity;
      for (const n of this.nodes.values()) {
        if (n.type === "hub" || n.type === "plant") {
          const np = this.getNodeWorldPos(n.id);
          const d = Math.hypot(np.x - pos.x, np.y - pos.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = n;
          }
        }
      }
      const salvagedDoses = Math.round(s.doses * 0.5);
      const lostDoses = s.doses - salvagedDoses;
      this.spoiledDoses += lostDoses;
      if (nearest) {
        nearest.batches += 1;
      }
      this.customsHolds.delete(s.id);
      this.shipments.splice(idx, 1);
      if (this.selectedShipmentId === s.id) {
        this.selectedShipmentId = null;
      }
      this.emit("event", {
        type: "intercept",
        message: `Intercepted! Salvaged 50% at ${nearest?.name ?? "Hub"}`,
        x: pos.x,
        y: pos.y,
        positive: true
      });
      this.checkEndState();
      this.emit("changed");
      return true;
    }
    resolveStormWait(shipmentId) {
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      if (!s || s.status !== "grounded_storm") return false;
      s.waitingStorm = true;
      this.emit("changed");
      return true;
    }
    resolveStormReroute(shipmentId) {
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      if (!s || s.status !== "grounded_storm") return false;
      if (this.funds < BACKROAD_REROUTE_COST) return false;
      const route = this.routes.get(s.routeId);
      if (!route) return false;
      this.funds -= BACKROAD_REROUTE_COST;
      s.mode = "road";
      s.reroutedByRoad = true;
      s.status = "moving";
      s.waitingStorm = false;
      s.transitHours = route.backroadHours ?? Math.round(route.transitHours * 1.9);
      const pos = this.getShipmentPosition(s);
      this.emit("event", {
        type: "storm_reroute",
        message: "Rerouted to Solar-Fridge Truck!",
        x: pos.x,
        y: pos.y,
        shipmentId: s.id,
        positive: true
      });
      this.emit("changed");
      return true;
    }
    resolveCustomsExpedite(shipmentId) {
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      const hold = this.customsHolds.get(shipmentId);
      if (!s || !hold || s.status !== "held_customs") return false;
      if (this.funds < hold.expediteCost) return false;
      this.funds -= hold.expediteCost;
      s.status = "moving";
      this.customsHolds.delete(shipmentId);
      const pos = this.getShipmentPosition(s);
      this.emit("event", {
        type: "customs_clear",
        message: "Customs Expedited!",
        x: pos.x,
        y: pos.y,
        shipmentId: s.id,
        positive: true
      });
      this.emit("changed");
      return true;
    }
    resolveCustomsPuzzle(shipmentId) {
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      if (!s || s.status !== "held_customs") return false;
      s.status = "moving";
      this.customsHolds.delete(shipmentId);
      this.customsClearedFree += 1;
      this.funds += 45;
      const pos = this.getShipmentPosition(s);
      this.emit("event", {
        type: "customs_clear",
        message: "Manifest Verified! +$45 Bonus",
        x: pos.x,
        y: pos.y,
        shipmentId: s.id,
        positive: true
      });
      this.emit("changed");
      return true;
    }
    resolveCustomsSneak(shipmentId) {
      const s = this.shipments.find((sh) => sh.id === shipmentId);
      if (!s || s.status !== "held_customs") return false;
      s.status = "moving";
      this.customsHolds.delete(shipmentId);
      const lost = Math.round(s.doses * 0.2);
      s.doses = Math.max(20, s.doses - lost);
      this.spoiledDoses += lost;
      s.thermalHoursLeft = Math.max(0.5, s.thermalHoursLeft - 2);
      const pos = this.getShipmentPosition(s);
      this.emit("event", {
        type: "customs_clear",
        message: `Bypassed via Trail (-${lost} doses)`,
        x: pos.x,
        y: pos.y,
        shipmentId: s.id,
        positive: false
      });
      this.emit("changed");
      return true;
    }
    step(realDeltaSeconds) {
      if (this.screen !== "playing" || this.paused) return;
      const simDeltaHours = realDeltaSeconds / REAL_SEC_PER_SIM_HOUR * this.speed;
      if (simDeltaHours <= 0) return;
      this.elapsedHours += simDeltaHours;
      this.updateStorms(simDeltaHours);
      this.updateShipments(simDeltaHours);
      this.checkEndState();
    }
    updateStorms(dtHours) {
      for (let i = this.storms.length - 1; i >= 0; i--) {
        const st = this.storms[i];
        st.remainingHours -= dtHours;
        if (st.remainingHours <= 0) {
          this.storms.splice(i, 1);
          for (const s of this.shipments) {
            if (s.routeId === st.routeId && s.status === "grounded_storm") {
              s.status = "moving";
              s.waitingStorm = false;
            }
          }
          this.emit("changed");
        }
      }
      this.stormCooldown -= dtHours;
      if (this.stormCooldown <= 0 && this.storms.length < 2) {
        this.stormCooldown = this.scenario.stormIntervalHours * (0.85 + this.rand() * 0.35);
        const airRoutes = Array.from(this.routes.values()).filter(
          (r) => r.mode === "air" && !this.isRouteStormed(r.id)
        );
        if (airRoutes.length > 0) {
          const chosen = airRoutes[Math.floor(this.rand() * airRoutes.length)];
          const mid = this.sampleRoute(chosen, 0.5, false);
          const duration = 5.5 + this.rand() * 3.5;
          this.storms.push({
            id: `STM-${this.nextStormSeq++}`,
            routeId: chosen.id,
            x: mid.x,
            y: mid.y,
            remainingHours: duration,
            maxHours: duration
          });
          this.emit("event", {
            type: "storm_spawn",
            message: "Storm Front Detected on Air Corridor!",
            x: mid.x,
            y: mid.y
          });
          this.emit("changed");
        }
      }
    }
    updateShipments(dtHours) {
      for (let i = this.shipments.length - 1; i >= 0; i--) {
        const s = this.shipments[i];
        const route = this.routes.get(s.routeId);
        if (!route) continue;
        const decayMultiplier = s.status === "grounded_storm" ? 1.25 : 1;
        s.thermalHoursLeft -= dtHours * decayMultiplier;
        if (!s.warningPlayed && s.thermalHoursLeft <= 5 && s.thermalHoursLeft > 0) {
          s.warningPlayed = true;
          const pos = this.getShipmentPosition(s);
          this.emit("event", {
            type: "thermal_warning",
            message: `CRITICAL TEMP: ${s.id} (${s.thermalHoursLeft.toFixed(1)}h left)`,
            x: pos.x,
            y: pos.y,
            shipmentId: s.id
          });
        }
        if (s.thermalHoursLeft <= 0) {
          const pos = this.getShipmentPosition(s);
          this.spoiledDoses += s.doses;
          this.customsHolds.delete(s.id);
          this.shipments.splice(i, 1);
          if (this.selectedShipmentId === s.id) {
            this.selectedShipmentId = null;
          }
          this.emit("event", {
            type: "spoil",
            message: `SPOILED! -${s.doses} Doses Lost`,
            x: pos.x,
            y: pos.y,
            positive: false
          });
          this.emit("changed");
          continue;
        }
        if (s.status === "moving" && s.mode === "air" && !s.reroutedByRoad && this.isRouteStormed(s.routeId)) {
          if (s.progress >= 0.2 && s.progress <= 0.82) {
            s.status = "grounded_storm";
            s.waitingStorm = false;
            const pos = this.getShipmentPosition(s);
            this.emit("event", {
              type: "storm_ground",
              message: `Flight ${s.id} Grounded by Storm!`,
              x: pos.x,
              y: pos.y,
              shipmentId: s.id
            });
            this.emit("changed");
            continue;
          }
        }
        if (s.status !== "moving") {
          continue;
        }
        s.progress += dtHours / s.transitHours;
        if (route.hasCustoms && !s.customsChecked && s.progress >= 0.5) {
          s.customsChecked = true;
          if (this.rand() <= this.scenario.customsChance) {
            s.status = "held_customs";
            const dest = this.nodes.get(s.toId);
            const hold = this.createCustomsHold(s.id, `${dest?.name ?? "Border"} Checkpoint`);
            this.customsHolds.set(s.id, hold);
            const pos = this.getShipmentPosition(s);
            this.emit("event", {
              type: "customs_hold",
              message: `Customs Hold: ${s.id} needs clearance`,
              x: pos.x,
              y: pos.y,
              shipmentId: s.id
            });
            this.emit("changed");
            continue;
          }
        }
        if (s.progress >= 1) {
          this.handleArrival(s);
          this.shipments.splice(i, 1);
          if (this.selectedShipmentId === s.id) {
            this.selectedShipmentId = null;
          }
          this.emit("changed");
        }
      }
    }
    createCustomsHold(shipmentId, checkpointName) {
      const pool = [...CUSTOMS_CODE_POOL];
      const pairs = [];
      for (let i = 0; i < 3 && pool.length > 0; i++) {
        const pick = Math.floor(this.rand() * pool.length);
        const item = pool.splice(pick, 1)[0];
        pairs.push({
          id: `p${i}`,
          code: item.code,
          stamp: item.stamp
        });
      }
      return {
        shipmentId,
        checkpointName,
        expediteCost: CUSTOMS_EXPEDITE_COST,
        pairs
      };
    }
    handleArrival(s) {
      const dest = this.nodes.get(s.toId);
      if (!dest) return;
      const pos = this.getNodeWorldPos(dest.id);
      if (dest.type === "clinic") {
        const gain = Math.min(100 - dest.immunity, Math.round(s.doses / Math.max(40, dest.population) * 46));
        dest.immunity = Math.min(100, dest.immunity + Math.max(8, gain));
        dest.dosesReceived += s.doses;
        this.deliveredDoses += s.doses;
        this.funds += 70;
        this.emit("event", {
          type: "arrive_clinic",
          message: `+${Math.max(8, gain)}% Immunity at ${dest.name}`,
          x: pos.x,
          y: pos.y,
          nodeId: dest.id,
          positive: true
        });
        if (!dest.protectedAwarded && dest.immunity >= dest.targetImmunity) {
          dest.protectedAwarded = true;
          this.funds += REGION_PROTECTED_BONUS;
          this.emit("event", {
            type: "region_protected",
            message: `${dest.name} HERD IMMUNITY! +$${REGION_PROTECTED_BONUS}`,
            x: pos.x,
            y: pos.y - 24,
            nodeId: dest.id,
            positive: true
          });
        }
      } else {
        dest.batches += 1;
        this.emit("event", {
          type: "arrive_hub",
          message: `Re-chilled at ${dest.name} (Ready)`,
          x: pos.x,
          y: pos.y,
          nodeId: dest.id,
          positive: true
        });
      }
    }
    getGlobalImmunity() {
      let totalPop = 0;
      let weighted = 0;
      for (const n of this.nodes.values()) {
        if (n.type === "clinic") {
          totalPop += n.population;
          weighted += n.population * n.immunity;
        }
      }
      return totalPop > 0 ? Math.round(weighted / totalPop) : 0;
    }
    getMinClinicImmunity() {
      let minVal = 100;
      for (const n of this.nodes.values()) {
        if (n.type === "clinic") {
          minVal = Math.min(minVal, n.immunity);
        }
      }
      return minVal;
    }
    getProtectedClinicCount() {
      let protectedCount = 0;
      let totalClinics = 0;
      for (const n of this.nodes.values()) {
        if (n.type === "clinic") {
          totalClinics += 1;
          if (n.immunity >= n.targetImmunity) protectedCount += 1;
        }
      }
      return { protectedCount, totalClinics };
    }
    getTotalReadyBatches() {
      let total = 0;
      for (const n of this.nodes.values()) {
        total += n.batches;
      }
      return total;
    }
    computeScore() {
      const imm = this.getGlobalImmunity();
      const minImm = this.getMinClinicImmunity();
      const equityBonus = Math.round(minImm * 6);
      const fundsBonus = Math.round(this.funds * 0.5);
      const spoilPenalty = this.spoiledDoses * 2;
      const customsBonus = this.customsClearedFree * 120;
      return Math.max(0, imm * 15 + equityBonus + fundsBonus + customsBonus - spoilPenalty);
    }
    checkEndState() {
      if (this.screen !== "playing") return;
      const globalImm = this.getGlobalImmunity();
      const minImm = this.getMinClinicImmunity();
      const { protectedCount, totalClinics } = this.getProtectedClinicCount();
      if (protectedCount === totalClinics || globalImm >= this.scenario.globalImmunityTarget && minImm >= this.scenario.equitableFloor) {
        this.screen = "gameover";
        this.victory = true;
        this.gameOverReason = protectedCount === totalClinics ? "Every highland, urban, and island clinic reached target herd immunity!" : `Global herd immunity reached ${globalImm}% with equitable coverage across all regions!`;
        this.emit("event", {
          type: "gameover",
          message: "Mission Accomplished!",
          positive: true
        });
        this.emit("changed");
        return;
      }
      if (this.shipments.length === 0) {
        const canDispatchAny = Array.from(this.nodes.values()).some((n) => {
          if (n.batches <= 0) return false;
          return this.getOutboundRoutes(n.id).some((o) => o.route.cost <= this.funds);
        });
        const canBuyResupply = this.funds >= RESUPPLY_BATCH_COST + 60;
        if (!canDispatchAny && !canBuyResupply) {
          this.screen = "gameover";
          this.victory = false;
          this.gameOverReason = this.spoiledDoses > 0 ? `Cold-chain supplies exhausted (${this.spoiledDoses} doses spoiled) before reaching ${this.scenario.globalImmunityTarget}% herd immunity.` : `Logistics budget and vaccine batches exhausted at ${globalImm}% global immunity.`;
          this.emit("event", {
            type: "gameover",
            message: "Cold-Chain Depleted",
            positive: false
          });
          this.emit("changed");
        }
      }
    }
  };

  // src/ui/HudController.ts
  var STORAGE_KEY = "cold_chain_lifeline_save_v1";
  var DEFAULT_SAVE = {
    bestScores: {},
    completedMissions: []
  };
  var HudController = class {
    sim;
    audio;
    save = { bestScores: {}, completedMissions: [] };
    selectedMissionId = SCENARIOS[0].id;
    activeModal = null;
    // Puzzle state
    puzzleSelectedCodeId = null;
    puzzleMatchedIds = /* @__PURE__ */ new Set();
    puzzleShuffledStamps = [];
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    titleOverlay = document.getElementById("title-overlay");
    missionGrid = document.getElementById("mission-grid");
    btnStartMission = document.getElementById("btn-start-mission");
    contextPanel = document.getElementById("context-panel");
    alertStrip = document.getElementById("alert-strip");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalBox = document.getElementById("modal-box");
    elFunds = document.getElementById("hud-funds");
    elBatches = document.getElementById("hud-batches");
    elImmunity = document.getElementById("hud-immunity");
    elImmunityFill = document.getElementById("hud-immunity-fill");
    elImmunityTarget = document.getElementById("hud-immunity-target");
    elClock = document.getElementById("hud-clock");
    btnPause = document.getElementById("btn-pause");
    btnSpeed = document.getElementById("btn-speed");
    btnMute = document.getElementById("btn-mute");
    btnMenu = document.getElementById("btn-menu");
    lastContextKey = "";
    lastAlertKey = "";
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.bindStaticListeners();
      this.sim.on("changed", () => this.renderAll());
      this.sim.on("event", (ev) => this.handleSimEvent(ev));
      void this.hydrateSave();
      this.renderMissionCards();
      this.renderAll();
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(STORAGE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.save = {
            bestScores: { ...loaded.bestScores ?? {} },
            completedMissions: Array.isArray(loaded.completedMissions) ? [...loaded.completedMissions] : []
          };
          this.renderMissionCards();
        }
      } catch {
      }
    }
    bindStaticListeners() {
      this.btnStartMission.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("dispatch");
        this.startMission(this.selectedMissionId);
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.paused = !this.sim.paused;
        this.renderTopHud();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.speed = this.sim.speed === 1 ? 2 : 1;
        this.renderTopHud();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "SFX On";
      });
      this.btnMenu.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.activeModal = null;
        this.sim.loadScenario(this.selectedMissionId, "title");
        this.renderMissionCards();
        this.renderAll();
      });
      window.addEventListener("keydown", (e) => {
        if (this.sim.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          this.sim.paused = !this.sim.paused;
          this.renderTopHud();
        } else if (e.key === "1") {
          this.sim.speed = 1;
          this.renderTopHud();
        } else if (e.key === "2") {
          this.sim.speed = 2;
          this.renderTopHud();
        }
      });
    }
    startMission(missionId) {
      const id = missionId ?? this.selectedMissionId;
      this.selectedMissionId = id;
      this.activeModal = null;
      this.lastContextKey = "";
      this.lastAlertKey = "";
      this.sim.loadScenario(id, "playing");
      this.renderAll();
    }
    handleSimEvent(ev) {
      switch (ev.type) {
        case "dispatch":
          this.audio.playSfx("dispatch");
          break;
        case "arrive_clinic":
        case "region_protected":
          this.audio.playSfx("delivery");
          break;
        case "arrive_hub":
        case "resupply":
          this.audio.playSfx("click");
          break;
        case "supercool":
          this.audio.playSfx("supercool");
          break;
        case "spoil":
          this.audio.playSfx("spoil");
          break;
        case "thermal_warning":
          this.audio.playSfx("warning");
          break;
        case "storm_spawn":
        case "storm_ground":
          this.audio.playSfx("storm_alert");
          break;
        case "customs_hold":
          this.audio.playSfx("warning");
          break;
        case "customs_clear":
          this.audio.playSfx("customs_clear");
          break;
        case "gameover":
          if (this.sim.victory) {
            this.audio.playSfx("delivery");
            this.persistWinScore();
          } else {
            this.audio.playSfx("spoil");
          }
          this.activeModal = { kind: "gameover" };
          this.renderModal();
          break;
      }
    }
    persistWinScore() {
      const score = this.sim.computeScore();
      const id = this.sim.scenario.id;
      const prev = this.save.bestScores[id] ?? 0;
      if (score > prev) {
        this.save.bestScores[id] = score;
      }
      if (!this.save.completedMissions.includes(id)) {
        this.save.completedMissions.push(id);
      }
      void saveState(STORAGE_KEY, this.save);
    }
    tickHud() {
      if (this.sim.screen !== "playing") return;
      this.renderTopHud();
      this.renderAlerts();
      if (this.sim.selectedShipmentId) {
        this.renderContextPanel(true);
      }
    }
    renderAll() {
      const isTitle = this.sim.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle);
      if (isTitle) {
        this.alertStrip.innerHTML = "";
        this.modalBackdrop.classList.add("hidden");
        this.renderMissionCards();
        return;
      }
      this.renderTopHud();
      this.renderAlerts();
      this.renderContextPanel(false);
      this.renderModal();
    }
    renderMissionCards() {
      this.missionGrid.innerHTML = "";
      for (const sc of SCENARIOS) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `mission-card${sc.id === this.selectedMissionId ? " selected" : ""}`;
        const best = this.save.bestScores[sc.id];
        const bestHtml = best ? `<div class="mission-best">Best: ${best.toLocaleString()}</div>` : "";
        card.innerHTML = `
        <div class="mission-name">${sc.name}</div>
        <div class="mission-desc">${sc.difficulty} &bull; ${sc.batchThermalHours}h Dry-Ice</div>
        ${bestHtml}
      `;
        card.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx("click");
          this.selectedMissionId = sc.id;
          this.sim.loadScenario(sc.id, "title");
          this.renderMissionCards();
        });
        this.missionGrid.appendChild(card);
      }
    }
    renderTopHud() {
      const imm = this.sim.getGlobalImmunity();
      const target = this.sim.scenario.globalImmunityTarget;
      this.elFunds.textContent = `$${this.sim.funds.toLocaleString()}`;
      this.elBatches.textContent = `${this.sim.getTotalReadyBatches()} / ${this.sim.shipments.length}`;
      this.elImmunity.textContent = `${imm}%`;
      this.elImmunityFill.style.width = `${Math.min(100, imm)}%`;
      this.elImmunityTarget.style.left = `${Math.min(100, target)}%`;
      const hrs = Math.floor(this.sim.elapsedHours);
      const mins = Math.floor((this.sim.elapsedHours - hrs) * 60);
      this.elClock.textContent = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}h`;
      this.btnPause.textContent = this.sim.paused ? "Resume" : "Pause";
      this.btnPause.classList.toggle("active", this.sim.paused);
      this.btnSpeed.textContent = `${this.sim.speed}x`;
      this.btnSpeed.classList.toggle("active", this.sim.speed === 2);
      this.btnMute.textContent = this.audio.isMuted() ? "Muted" : "SFX On";
    }
    renderAlerts() {
      const chips = [];
      for (const s of this.sim.shipments) {
        if (s.status === "grounded_storm" && !s.waitingStorm) {
          chips.push({
            id: `storm-${s.id}`,
            text: `Storm Grounded ${s.id} \u2014 Resolve`,
            cls: "",
            onClick: () => {
              this.audio.playSfx("click");
              this.activeModal = { kind: "storm", shipmentId: s.id };
              this.renderModal();
            }
          });
        } else if (s.status === "held_customs") {
          chips.push({
            id: `customs-${s.id}`,
            text: `Customs Hold ${s.id} \u2014 Clear`,
            cls: "cyan",
            onClick: () => {
              this.audio.playSfx("click");
              this.activeModal = { kind: "customs", shipmentId: s.id, puzzleActive: false };
              this.renderModal();
            }
          });
        } else if (s.thermalHoursLeft <= 5.5) {
          chips.push({
            id: `temp-${s.id}`,
            text: `Thermal Alert ${s.id}: ${s.thermalHoursLeft.toFixed(1)}h`,
            cls: "danger",
            onClick: () => {
              this.audio.playSfx("click");
              this.sim.selectShipment(s.id);
            }
          });
        }
      }
      const key = chips.map((c) => `${c.id}:${c.text}`).join("|");
      if (key === this.lastAlertKey) return;
      this.lastAlertKey = key;
      this.alertStrip.innerHTML = "";
      for (const c of chips) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `alert-chip ${c.cls}`;
        btn.textContent = c.text;
        btn.addEventListener("click", c.onClick);
        this.alertStrip.appendChild(btn);
      }
    }
    renderContextPanel(forceThermalOnly) {
      if (this.sim.selectedShipmentId) {
        const s = this.sim.shipments.find((sh) => sh.id === this.sim.selectedShipmentId);
        if (!s) {
          this.contextPanel.classList.add("hidden");
          this.lastContextKey = "";
          return;
        }
        const dest = this.sim.nodes.get(s.toId);
        const key = `shp:${s.id}:${s.status}:${Math.round(s.thermalHoursLeft * 10)}:${this.sim.funds}`;
        if (forceThermalOnly && key === this.lastContextKey) return;
        this.lastContextKey = key;
        const ratio = s.thermalHoursLeft / s.thermalMaxHours;
        const tempCls = ratio > 0.45 ? "cyan" : ratio > 0.24 ? "amber" : "danger";
        const statusLabel = s.status === "grounded_storm" ? "Grounded (Storm)" : s.status === "held_customs" ? "Customs Checkpoint" : `${s.mode.toUpperCase()} Transit`;
        this.contextPanel.classList.remove("hidden");
        this.contextPanel.innerHTML = `
        <div class="panel-header">
          <h3 class="panel-title">${s.id} &rarr; ${dest?.name ?? s.toId}</h3>
          <span class="panel-badge ${s.status === "moving" ? "" : "amber"}">${statusLabel}</span>
        </div>
        <div class="panel-meta">
          Dry-Ice Timer: <strong class="hud-val ${tempCls}" style="font-size:14px;">${s.thermalHoursLeft.toFixed(1)}h / ${s.thermalMaxHours}h</strong>
          &nbsp;&bull;&nbsp; Payload: <strong>${s.doses} doses</strong>
        </div>
        <div class="action-row" id="shp-actions"></div>
      `;
        const row = this.contextPanel.querySelector("#shp-actions");
        if (s.status === "grounded_storm") {
          const btnResolve = document.createElement("button");
          btnResolve.type = "button";
          btnResolve.className = "btn-warn";
          btnResolve.textContent = "Storm Options";
          btnResolve.addEventListener("click", () => {
            this.activeModal = { kind: "storm", shipmentId: s.id };
            this.renderModal();
          });
          row.appendChild(btnResolve);
        } else if (s.status === "held_customs") {
          const btnCustoms = document.createElement("button");
          btnCustoms.type = "button";
          btnCustoms.className = "btn-primary";
          btnCustoms.textContent = "Clear Customs";
          btnCustoms.addEventListener("click", () => {
            this.activeModal = { kind: "customs", shipmentId: s.id, puzzleActive: false };
            this.renderModal();
          });
          row.appendChild(btnCustoms);
        }
        const btnSuper = document.createElement("button");
        btnSuper.type = "button";
        btnSuper.className = "btn-primary";
        btnSuper.disabled = this.sim.funds < SUPERCOOL_COST;
        btnSuper.textContent = `Supercool +${SUPERCOOL_BONUS_HOURS}h ($${SUPERCOOL_COST})`;
        btnSuper.addEventListener("click", () => this.sim.supercoolShipment(s.id));
        row.appendChild(btnSuper);
        const btnIntercept = document.createElement("button");
        btnIntercept.type = "button";
        btnIntercept.className = "btn-secondary";
        btnIntercept.disabled = this.sim.funds < INTERCEPT_COST;
        btnIntercept.textContent = `Intercept 50% ($${INTERCEPT_COST})`;
        btnIntercept.addEventListener("click", () => this.sim.interceptShipment(s.id));
        row.appendChild(btnIntercept);
        return;
      }
      if (this.sim.selectedNodeId) {
        const node = this.sim.nodes.get(this.sim.selectedNodeId);
        if (!node) {
          this.contextPanel.classList.add("hidden");
          this.lastContextKey = "";
          return;
        }
        const key = `node:${node.id}:${node.batches}:${node.immunity}:${this.sim.funds}:${this.sim.storms.length}`;
        if (key === this.lastContextKey) return;
        this.lastContextKey = key;
        this.contextPanel.classList.remove("hidden");
        if (node.type === "clinic") {
          const met = node.immunity >= node.targetImmunity;
          this.contextPanel.innerHTML = `
          <div class="panel-header">
            <h3 class="panel-title">${node.name}</h3>
            <span class="panel-badge ${met ? "emerald" : ""}">${node.biome} Clinic</span>
          </div>
          <div class="panel-meta">
            Herd Immunity: <strong style="color:${met ? "var(--emerald)" : "var(--cyan)"}">${node.immunity}% / ${node.targetImmunity}% Target</strong>
            &nbsp;&bull;&nbsp; Pop: <strong>${node.population}k</strong>
            <br>Select a Manufacturing Plant or Transit Hub with batches to route vaccines here.
          </div>
        `;
          return;
        }
        const outbound = this.sim.getOutboundRoutes(node.id);
        this.contextPanel.innerHTML = `
        <div class="panel-header">
          <h3 class="panel-title">${node.name}</h3>
          <span class="panel-badge">${node.batches} Batch${node.batches === 1 ? "" : "es"} Ready</span>
        </div>
        <div class="panel-meta">
          Dry-Ice Limit: <strong>${this.sim.scenario.batchThermalHours}h</strong> &bull;
          Tap a destination on the map or choose a route below:
        </div>
        <div class="route-list" id="route-list"></div>
        <div class="action-row" id="node-actions"></div>
      `;
        const list = this.contextPanel.querySelector("#route-list");
        for (const { route, dest } of outbound) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "route-btn";
          const stormed = this.sim.isRouteStormed(route.id);
          const thermalMargin = this.sim.scenario.batchThermalHours - route.transitHours;
          const riskText = stormed ? "STORM RISK" : route.hasCustoms ? "Customs Check" : thermalMargin <= 6 ? "Tight Temp" : "Safe Temp";
          const disabled = node.batches <= 0 || this.sim.funds < route.cost;
          btn.disabled = disabled;
          const destInfo = dest.type === "clinic" ? `${dest.immunity}%/${dest.targetImmunity}%` : "Re-chill Hub";
          btn.innerHTML = `
          <div class="route-btn-left">
            <div class="route-dest">
              <span class="mode-tag ${route.mode}">${route.mode}</span>
              ${dest.name}
            </div>
            <div class="route-sub">${destInfo} &bull; ${riskText}</div>
          </div>
          <div class="route-stats">
            <div style="color:var(--cyan)">${route.transitHours}h</div>
            <div style="color:var(--text-muted)">$${route.cost}</div>
          </div>
        `;
          btn.addEventListener("click", () => {
            this.sim.dispatch(node.id, route.id);
          });
          list.appendChild(btn);
        }
        if (node.type === "plant") {
          const actRow = this.contextPanel.querySelector("#node-actions");
          const buyBtn = document.createElement("button");
          buyBtn.type = "button";
          buyBtn.className = "btn-secondary";
          buyBtn.disabled = this.sim.funds < RESUPPLY_BATCH_COST;
          buyBtn.textContent = `Produce +1 Batch ($${RESUPPLY_BATCH_COST})`;
          buyBtn.addEventListener("click", () => this.sim.buyResupplyBatch(node.id));
          actRow.appendChild(buyBtn);
        }
        return;
      }
      const defaultKey = "hint";
      if (this.lastContextKey === defaultKey) return;
      this.lastContextKey = defaultKey;
      this.contextPanel.classList.remove("hidden");
      this.contextPanel.innerHTML = `
      <div class="panel-header" style="margin-bottom:4px;">
        <h3 class="panel-title">Dispatch Command</h3>
        <span class="panel-badge">${this.sim.scenario.name}</span>
      </div>
      <div class="panel-meta" style="margin-bottom:0;">
        Tap any <strong>Plant</strong> or <strong>Hub</strong> to dispatch batches, or tap an active vehicle to Supercool or Intercept.
      </div>
    `;
    }
    renderModal() {
      if (!this.activeModal) {
        this.modalBackdrop.classList.add("hidden");
        return;
      }
      if (this.activeModal.kind === "storm") {
        const s = this.sim.shipments.find((sh) => sh.id === this.activeModal.kind && false);
        void s;
        const shp = this.sim.shipments.find((sh) => sh.id === this.activeModal.shipmentId);
        if (!shp || shp.status !== "grounded_storm") {
          this.activeModal = null;
          this.modalBackdrop.classList.add("hidden");
          return;
        }
        this.modalBackdrop.classList.remove("hidden");
        this.modalBox.className = "modal-box storm";
        const route = this.sim.routes.get(shp.routeId);
        const backroadHrs = route?.backroadHours ?? Math.round(shp.transitHours * 1.9);
        this.modalBox.innerHTML = `
        <h2 class="modal-title">
          <span>Storm Grounded ${shp.id}</span>
          <span class="panel-badge amber">${shp.thermalHoursLeft.toFixed(1)}h Left</span>
        </h2>
        <p class="modal-body">
          Severe turbulence grounded this cargo aircraft. Waiting out the storm risks rapid dry-ice decay,
          or you can transfer the cold-box to a solar-fridge truck on bumpy backroads.
        </p>
        <div class="choice-stack" id="storm-choices"></div>
      `;
        const stack = this.modalBox.querySelector("#storm-choices");
        const btnWait = document.createElement("button");
        btnWait.type = "button";
        btnWait.className = "choice-btn";
        btnWait.innerHTML = `
        <div>
          <div class="choice-title">Wait Out Weather</div>
          <div class="choice-desc">Resume fast air transit once storm clears (thermal timer ticks faster)</div>
        </div>
        <div class="choice-cost">FREE</div>
      `;
        btnWait.addEventListener("click", () => {
          this.sim.resolveStormWait(shp.id);
          this.activeModal = null;
          this.renderModal();
        });
        stack.appendChild(btnWait);
        const btnRoad = document.createElement("button");
        btnRoad.type = "button";
        btnRoad.className = "choice-btn";
        btnRoad.disabled = this.sim.funds < BACKROAD_REROUTE_COST;
        btnRoad.innerHTML = `
        <div>
          <div class="choice-title">Switch to Solar-Fridge Truck</div>
          <div class="choice-desc">Bypass storm immediately via backroads (${backroadHrs}h total transit)</div>
        </div>
        <div class="choice-cost">$${BACKROAD_REROUTE_COST}</div>
      `;
        btnRoad.addEventListener("click", () => {
          this.sim.resolveStormReroute(shp.id);
          this.activeModal = null;
          this.renderModal();
        });
        stack.appendChild(btnRoad);
        return;
      }
      if (this.activeModal.kind === "customs") {
        const shipmentId = this.activeModal.shipmentId;
        const shp = this.sim.shipments.find((sh) => sh.id === shipmentId);
        const hold = this.sim.customsHolds.get(shipmentId);
        if (!shp || !hold || shp.status !== "held_customs") {
          this.activeModal = null;
          this.modalBackdrop.classList.add("hidden");
          return;
        }
        this.modalBackdrop.classList.remove("hidden");
        this.modalBox.className = "modal-box customs";
        if (!this.activeModal.puzzleActive) {
          this.modalBox.innerHTML = `
          <h2 class="modal-title">
            <span>Customs Checkpoint</span>
            <span class="panel-badge">${shp.thermalHoursLeft.toFixed(1)}h Left</span>
          </h2>
          <p class="modal-body">
            Agents at <strong>${hold.checkpointName}</strong> are holding shipment <strong>${shp.id}</strong>.
            Choose how to clear the cold-chain manifest:
          </p>
          <div class="choice-stack" id="customs-choices"></div>
        `;
          const stack = this.modalBox.querySelector("#customs-choices");
          const btnPuzzle = document.createElement("button");
          btnPuzzle.type = "button";
          btnPuzzle.className = "choice-btn";
          btnPuzzle.innerHTML = `
          <div>
            <div class="choice-title">Verify Manifest (Mini-Puzzle)</div>
            <div class="choice-desc">Match 3 cryo-codes to customs stamps for free clearance + $45 bonus</div>
          </div>
          <div class="choice-cost" style="color:var(--emerald)">FREE +$45</div>
        `;
          btnPuzzle.addEventListener("click", () => {
            this.audio.playSfx("click");
            this.puzzleSelectedCodeId = null;
            this.puzzleMatchedIds.clear();
            this.puzzleShuffledStamps = [...hold.pairs].map((p) => ({ id: p.id, stamp: p.stamp })).reverse();
            this.activeModal = { kind: "customs", shipmentId, puzzleActive: true };
            this.renderModal();
          });
          stack.appendChild(btnPuzzle);
          const btnPay = document.createElement("button");
          btnPay.type = "button";
          btnPay.className = "choice-btn";
          btnPay.disabled = this.sim.funds < hold.expediteCost;
          btnPay.innerHTML = `
          <div>
            <div class="choice-title">Expedite Priority Clearance</div>
            <div class="choice-desc">Instant border release with zero delay or dose loss</div>
          </div>
          <div class="choice-cost">$${hold.expediteCost}</div>
        `;
          btnPay.addEventListener("click", () => {
            this.sim.resolveCustomsExpedite(shipmentId);
            this.activeModal = null;
            this.renderModal();
          });
          stack.appendChild(btnPay);
          const btnSneak = document.createElement("button");
          btnSneak.type = "button";
          btnSneak.className = "choice-btn";
          btnSneak.innerHTML = `
          <div>
            <div class="choice-title">Use Unmonitored Back-Trail</div>
            <div class="choice-desc">Bypass checkpoint free (-2h thermal delay, 20% dose attrition)</div>
          </div>
          <div class="choice-cost" style="color:var(--amber)">RISK</div>
        `;
          btnSneak.addEventListener("click", () => {
            this.sim.resolveCustomsSneak(shipmentId);
            this.activeModal = null;
            this.renderModal();
          });
          stack.appendChild(btnSneak);
        } else {
          this.modalBox.innerHTML = `
          <h2 class="modal-title">
            <span>Verify Cryo-Manifest</span>
            <span class="panel-badge emerald">${this.puzzleMatchedIds.size}/3 Matched</span>
          </h2>
          <p class="modal-body" style="margin-bottom:8px;">
            Tap a <strong>Manifest Code</strong> on the left, then its matching <strong>Customs Stamp</strong> on the right.
          </p>
          <div class="puzzle-grid">
            <div class="puzzle-col" id="puzzle-codes"><div class="puzzle-col-title">Manifest Codes</div></div>
            <div class="puzzle-col" id="puzzle-stamps"><div class="puzzle-col-title">Customs Stamps</div></div>
          </div>
          <div class="action-row">
            <button id="btn-puzzle-back" class="btn-secondary" type="button">Back to Options</button>
          </div>
        `;
          const codesCol = this.modalBox.querySelector("#puzzle-codes");
          const stampsCol = this.modalBox.querySelector("#puzzle-stamps");
          for (const p of hold.pairs) {
            const btn = document.createElement("button");
            btn.type = "button";
            const matched = this.puzzleMatchedIds.has(p.id);
            const selected = this.puzzleSelectedCodeId === p.id;
            btn.className = `puzzle-item${matched ? " matched" : selected ? " selected" : ""}`;
            btn.textContent = `${p.code} (${p.id.toUpperCase()})`;
            btn.disabled = matched;
            btn.addEventListener("click", () => {
              this.audio.playSfx("click");
              this.puzzleSelectedCodeId = p.id;
              this.renderModal();
            });
            codesCol.appendChild(btn);
          }
          for (const st of this.puzzleShuffledStamps) {
            const btn = document.createElement("button");
            btn.type = "button";
            const matched = this.puzzleMatchedIds.has(st.id);
            btn.className = `puzzle-item${matched ? " matched" : ""}`;
            btn.textContent = `${st.stamp} [${st.id.toUpperCase()}]`;
            btn.disabled = matched;
            btn.addEventListener("click", () => {
              if (!this.puzzleSelectedCodeId) return;
              if (this.puzzleSelectedCodeId === st.id) {
                this.audio.playSfx("customs_clear");
                this.puzzleMatchedIds.add(st.id);
                this.puzzleSelectedCodeId = null;
                if (this.puzzleMatchedIds.size >= hold.pairs.length) {
                  this.sim.resolveCustomsPuzzle(shipmentId);
                  this.activeModal = null;
                }
                this.renderModal();
              } else {
                this.audio.playSfx("warning");
                btn.classList.add("wrong");
                setTimeout(() => btn.classList.remove("wrong"), 320);
              }
            });
            stampsCol.appendChild(btn);
          }
          this.modalBox.querySelector("#btn-puzzle-back").addEventListener("click", () => {
            this.activeModal = { kind: "customs", shipmentId, puzzleActive: false };
            this.renderModal();
          });
        }
        return;
      }
      if (this.activeModal.kind === "gameover") {
        const won = Boolean(this.sim.victory);
        const score = this.sim.computeScore();
        const imm = this.sim.getGlobalImmunity();
        const { protectedCount, totalClinics } = this.sim.getProtectedClinicCount();
        const currentIdx = SCENARIOS.findIndex((s) => s.id === this.sim.scenario.id);
        const nextScenario = SCENARIOS[currentIdx + 1];
        this.modalBackdrop.classList.remove("hidden");
        this.modalBox.className = `modal-box ${won ? "victory" : "defeat"}`;
        this.modalBox.innerHTML = `
        <h2 class="modal-title">
          <span>${won ? "Herd Immunity Achieved" : "Cold-Chain Depleted"}</span>
          <span class="panel-badge ${won ? "emerald" : "amber"}">${won ? "SUCCESS" : "MISSION FAILED"}</span>
        </h2>
        <p class="modal-body">${this.sim.gameOverReason}</p>
        <div class="summary-stats">
          <div class="stat-box">
            <span class="hud-label">Global Immunity</span>
            <span class="hud-val emerald">${imm}%</span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Regions Protected</span>
            <span class="hud-val cyan">${protectedCount} / ${totalClinics}</span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Doses Delivered / Spoiled</span>
            <span class="hud-val">${this.sim.deliveredDoses} / <span style="color:var(--danger)">${this.sim.spoiledDoses}</span></span>
          </div>
          <div class="stat-box">
            <span class="hud-label">Logistics Score</span>
            <span class="hud-val cyan">${score.toLocaleString()}</span>
          </div>
        </div>
        <div class="action-row" id="gameover-actions"></div>
      `;
        const row = this.modalBox.querySelector("#gameover-actions");
        const btnReplay = document.createElement("button");
        btnReplay.type = "button";
        btnReplay.className = "btn-primary";
        btnReplay.textContent = "Replay Mission";
        btnReplay.addEventListener("click", () => {
          this.audio.playSfx("dispatch");
          this.startMission(this.sim.scenario.id);
        });
        row.appendChild(btnReplay);
        if (won && nextScenario) {
          const btnNext = document.createElement("button");
          btnNext.type = "button";
          btnNext.className = "btn-primary";
          btnNext.textContent = `Next: ${nextScenario.name}`;
          btnNext.addEventListener("click", () => {
            this.audio.playSfx("dispatch");
            this.startMission(nextScenario.id);
          });
          row.appendChild(btnNext);
        }
        const btnMenu = document.createElement("button");
        btnMenu.type = "button";
        btnMenu.className = "btn-secondary";
        btnMenu.textContent = "Mission Select";
        btnMenu.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.activeModal = null;
          this.sim.loadScenario(this.sim.scenario.id, "title");
          this.renderAll();
        });
        row.appendChild(btnMenu);
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new GameAudio();
    void audio.preload();
    const sim = new ColdChainSimulation();
    const hud = new HudController(sim, audio);
    const mapScene = new MapScene();
    mapScene.bindSimulation(sim, () => {
      hud.renderAll();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#07111f",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [mapScene]
    });
    window.setInterval(() => {
      hud.tickHud();
    }, 120);
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    const handle = {
      get state() {
        return {
          screen: sim.screen,
          missionId: sim.scenario.id,
          score: sim.computeScore(),
          funds: sim.funds,
          globalImmunity: sim.getGlobalImmunity(),
          targetImmunity: sim.scenario.globalImmunityTarget,
          elapsedHours: Math.round(sim.elapsedHours * 100) / 100,
          paused: sim.paused,
          speed: sim.speed,
          activeShipments: sim.shipments.length,
          readyBatches: sim.getTotalReadyBatches(),
          deliveredDoses: sim.deliveredDoses,
          spoiledDoses: sim.spoiledDoses,
          victory: sim.victory,
          lives: Math.max(0, sim.getTotalReadyBatches() + sim.shipments.length),
          player: {
            selectedNodeId: sim.selectedNodeId,
            selectedShipmentId: sim.selectedShipmentId
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.renderAll();
      },
      pause() {
        sim.paused = true;
        hud.renderAll();
      },
      resume() {
        sim.paused = false;
        hud.renderAll();
      },
      startMission(missionId) {
        hud.startMission(missionId);
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXdYZGpWMC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvTWFwU2NlbmUudHMiLCAiLi4vc3JjL3NjZW5hcmlvcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE1hcFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTWFwU2NlbmUnO1xuaW1wb3J0IHsgQ29sZENoYWluU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gcHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2ltID0gbmV3IENvbGRDaGFpblNpbXVsYXRpb24oKTtcbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoc2ltLCBhdWRpbyk7XG4gIGNvbnN0IG1hcFNjZW5lID0gbmV3IE1hcFNjZW5lKCk7XG4gIG1hcFNjZW5lLmJpbmRTaW11bGF0aW9uKHNpbSwgKCkgPT4ge1xuICAgIGh1ZC5yZW5kZXJBbGwoKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcxMTFmJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW21hcFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gUGVyaW9kaWMgSFVEIHJlZnJlc2ggZm9yIHNtb290aCBsaXZlIHRoZXJtYWwgcmVhZG91dHMgJiBjbG9ja1xuICB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgIGh1ZC50aWNrSHVkKCk7XG4gIH0sIDEyMCk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGRlYnVnZ2luZ1xuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzaW0uc2NyZWVuLFxuICAgICAgICBtaXNzaW9uSWQ6IHNpbS5zY2VuYXJpby5pZCxcbiAgICAgICAgc2NvcmU6IHNpbS5jb21wdXRlU2NvcmUoKSxcbiAgICAgICAgZnVuZHM6IHNpbS5mdW5kcyxcbiAgICAgICAgZ2xvYmFsSW1tdW5pdHk6IHNpbS5nZXRHbG9iYWxJbW11bml0eSgpLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogc2ltLnNjZW5hcmlvLmdsb2JhbEltbXVuaXR5VGFyZ2V0LFxuICAgICAgICBlbGFwc2VkSG91cnM6IE1hdGgucm91bmQoc2ltLmVsYXBzZWRIb3VycyAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHBhdXNlZDogc2ltLnBhdXNlZCxcbiAgICAgICAgc3BlZWQ6IHNpbS5zcGVlZCxcbiAgICAgICAgYWN0aXZlU2hpcG1lbnRzOiBzaW0uc2hpcG1lbnRzLmxlbmd0aCxcbiAgICAgICAgcmVhZHlCYXRjaGVzOiBzaW0uZ2V0VG90YWxSZWFkeUJhdGNoZXMoKSxcbiAgICAgICAgZGVsaXZlcmVkRG9zZXM6IHNpbS5kZWxpdmVyZWREb3NlcyxcbiAgICAgICAgc3BvaWxlZERvc2VzOiBzaW0uc3BvaWxlZERvc2VzLFxuICAgICAgICB2aWN0b3J5OiBzaW0udmljdG9yeSxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIHNpbS5nZXRUb3RhbFJlYWR5QmF0Y2hlcygpICsgc2ltLnNoaXBtZW50cy5sZW5ndGgpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBzZWxlY3RlZE5vZGVJZDogc2ltLnNlbGVjdGVkTm9kZUlkLFxuICAgICAgICAgIHNlbGVjdGVkU2hpcG1lbnRJZDogc2ltLnNlbGVjdGVkU2hpcG1lbnRJZCxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgaHVkLnJlbmRlckFsbCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIGh1ZC5yZW5kZXJBbGwoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIGh1ZC5yZW5kZXJBbGwoKTtcbiAgICB9LFxuICAgIHN0YXJ0TWlzc2lvbihtaXNzaW9uSWQ/OiBzdHJpbmcpIHtcbiAgICAgIGh1ZC5zdGFydE1pc3Npb24obWlzc2lvbklkKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29sZF9jaGFpbl9saWZlbGluZV9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNjAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY29sZF9ncmlkLm1wMycsXG4gICAgICBkaXNwYXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzcGF0Y2gud2F2JyxcbiAgICAgIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgICAgIGN1c3RvbXNfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X2N1c3RvbXNfY2xlYXIud2F2JyxcbiAgICAgIHN0b3JtX2FsZXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zdG9ybV9hbGVydC53YXYnLFxuICAgICAgZGVsaXZlcnk6ICdhc3NldHMvYXVkaW8vc2Z4X2RlbGl2ZXJ5LndhdicsXG4gICAgICBzdXBlcmNvb2w6ICdhc3NldHMvYXVkaW8vc2Z4X3N1cGVyY29vbC53YXYnLFxuICAgICAgc3BvaWw6ICdhc3NldHMvYXVkaW8vc2Z4X3Nwb2lsLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoXG4gICAga2V5OlxuICAgICAgfCAnZGlzcGF0Y2gnXG4gICAgICB8ICd3YXJuaW5nJ1xuICAgICAgfCAnY3VzdG9tc19jbGVhcidcbiAgICAgIHwgJ3N0b3JtX2FsZXJ0J1xuICAgICAgfCAnZGVsaXZlcnknXG4gICAgICB8ICdzdXBlcmNvb2wnXG4gICAgICB8ICdzcG9pbCdcbiAgICAgIHwgJ2NsaWNrJyxcbiAgICB2b2x1bWUgPSAwLjc1XG4gICk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgV09STERfSEVJR0hULCBXT1JMRF9XSURUSCB9IGZyb20gJy4uL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7IENvbGRDaGFpblNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgTm9kZVN0YXRlLCBSb3V0ZU1vZGUsIFNoaXBtZW50U3RhdGUsIFNpbUV2ZW50IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgTm9kZVZpc3VhbCB7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcmluZ0dmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBiYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgU2hpcG1lbnRWaXN1YWwge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB0aW1lckdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB0aW1lclRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBhbGVydFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgRGVtb0NyYWZ0IHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJvdXRlSWR4OiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbn1cblxuY29uc3QgUk9VVEVfQ09MT1JTOiBSZWNvcmQ8Um91dGVNb2RlLCBudW1iZXI+ID0ge1xuICBhaXI6IDB4MzhmMmZmLFxuICByb2FkOiAweGY1Yjk0MixcbiAgc2VhOiAweDJlZTZhNixcbn07XG5cbmV4cG9ydCBjbGFzcyBNYXBTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogQ29sZENoYWluU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBvblNjZW5lUmVhZHk/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgbWFwQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcm91dGVzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJvdXRlUHVsc2VHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3Rvcm1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBub2RlVmlzdWFsczogTWFwPHN0cmluZywgTm9kZVZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgc2hpcG1lbnRWaXN1YWxzOiBNYXA8c3RyaW5nLCBTaGlwbWVudFZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgZGVtb0NyYWZ0czogRGVtb0NyYWZ0W10gPSBbXTtcblxuICBwcml2YXRlIHB1bHNlUGhhc2UgPSAwO1xuICBwcml2YXRlIGxhc3RTY2VuYXJpb0lkID0gJyc7XG4gIHByaXZhdGUgcmVzaXplQm91bmQgPSBmYWxzZTtcblxuICBwcml2YXRlIHJpcHBsZXM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHJhZGl1czogbnVtYmVyOyBtYXhSYWRpdXM6IG51bWJlcjsgY29sb3I6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdNYXBTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIGJpbmRTaW11bGF0aW9uKHNpbTogQ29sZENoYWluU2ltdWxhdGlvbiwgb25SZWFkeT86ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLm9uU2NlbmVSZWFkeSA9IG9uUmVhZHk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd29ybGRfbWFwJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy93b3JsZF9tYXAucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYXJnb19wbGFuZScsICdhc3NldHMvc3ByaXRlcy9jYXJnb19wbGFuZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NvbGFyX3RydWNrJywgJ2Fzc2V0cy9zcHJpdGVzL3NvbGFyX3RydWNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyZ29fc2hpcCcsICdhc3NldHMvc3ByaXRlcy9jYXJnb19zaGlwLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGxhbnRfaWNvbicsICdhc3NldHMvc3ByaXRlcy9wbGFudF9pY29uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaHViX2ljb24nLCAnYXNzZXRzL3Nwcml0ZXMvaHViX2ljb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjbGluaWNfaWNvbicsICdhc3NldHMvc3ByaXRlcy9jbGluaWNfaWNvbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm5vZGVWaXN1YWxzLmNsZWFyKCk7XG4gICAgdGhpcy5zaGlwbWVudFZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLmRlbW9DcmFmdHMgPSBbXTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLmxhc3RTY2VuYXJpb0lkID0gJyc7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIHdvcmxkIG1hcCBjZW50ZXJlZCBvbiAxNjAweDgwMCB3b3JsZCBzcGFjZVxuICAgIHRoaXMubWFwQmcgPSB0aGlzLmFkZC5pbWFnZShXT1JMRF9XSURUSCAqIDAuNSwgV09STERfSEVJR0hUICogMC41LCAnd29ybGRfbWFwJyk7XG4gICAgdGhpcy5tYXBCZy5zZXREaXNwbGF5U2l6ZShXT1JMRF9XSURUSCwgV09STERfSEVJR0hUKTtcbiAgICB0aGlzLm1hcEJnLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgdmlnbmV0dGUgZnJhbWUgc28gY3lhbiBVSSByb3V0ZXMgcG9wIGNsZWFubHlcbiAgICB0aGlzLnJvdXRlc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5yb3V0ZVB1bHNlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLnN0b3JtR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG5cbiAgICAvLyBDbGlja2luZyBlbXB0eSBtYXAgZGVzZWxlY3RzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBjdXJyZW50bHlPdmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdKSA9PiB7XG4gICAgICBpZiAoY3VycmVudGx5T3Zlci5sZW5ndGggPT09IDAgJiYgdGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0Tm9kZShudWxsKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGhhbmRsZVNpbUV2ZW50ID0gKGV2OiBTaW1FdmVudCkgPT4gdGhpcy5vblNpbUV2ZW50KGV2KTtcbiAgICB0aGlzLnNpbS5vbignZXZlbnQnLCBoYW5kbGVTaW1FdmVudCk7XG5cbiAgICBjb25zdCBoYW5kbGVSZXNpemUgPSAoKSA9PiB0aGlzLnVwZGF0ZUNhbWVyYUZyYW1pbmcoKTtcbiAgICBpZiAoIXRoaXMucmVzaXplQm91bmQpIHtcbiAgICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG4gICAgICB0aGlzLnJlc2l6ZUJvdW5kID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2ltLm9mZignZXZlbnQnLCBoYW5kbGVTaW1FdmVudCk7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcbiAgICAgIHRoaXMucmVzaXplQm91bmQgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVidWlsZFNjZW5hcmlvVmlzdWFscygpO1xuICAgIHRoaXMuY3JlYXRlVGl0bGVEZW1vQ3JhZnRzKCk7XG4gICAgdGhpcy51cGRhdGVDYW1lcmFGcmFtaW5nKCk7XG5cbiAgICBpZiAodGhpcy5vblNjZW5lUmVhZHkpIHtcbiAgICAgIHRoaXMub25TY2VuZVJlYWR5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFGcmFtaW5nKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYW1lcmFzPy5tYWluKSByZXR1cm47XG4gICAgY29uc3QgdncgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHZoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKHZ3IDw9IDAgfHwgdmggPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gRml0IHRoZSAxNjAweDgwMCB3b3JsZCBjbGVhbmx5IGluc2lkZSB0aGUgdmlld3BvcnQgd2l0aCBzbGlnaHQgem9vbSBzbyBtYXAgZmlsbHMgbmljZWx5XG4gICAgY29uc3Qgc2NhbGVYID0gdncgLyBXT1JMRF9XSURUSDtcbiAgICBjb25zdCBzY2FsZVkgPSB2aCAvIFdPUkxEX0hFSUdIVDtcbiAgICBjb25zdCB6b29tID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpICogMC45NjtcbiAgICBjb25zdCBmaXRab29tID0gTWF0aC5taW4oc2NhbGVYLCBzY2FsZVkpO1xuICAgIC8vIFVzZSBmaXRab29tIG9uIG5hcnJvdy90YWxsIHNjcmVlbnMgc28gbm8gaXNsYW5kIGNsaW5pY3MgY2xpcCBvZmYtc2NyZWVuXG4gICAgY29uc3QgZmluYWxab29tID0gdncgLyB2aCA8IDEuNTUgPyBmaXRab29tIDogTWF0aC5taW4oem9vbSwgZml0Wm9vbSAqIDEuMTIpO1xuXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Wm9vbShmaW5hbFpvb20pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLmNlbnRlck9uKFdPUkxEX1dJRFRIICogMC41LCBXT1JMRF9IRUlHSFQgKiAwLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkU2NlbmFyaW9WaXN1YWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgbnYuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5ub2RlVmlzdWFscy5jbGVhcigpO1xuXG4gICAgZm9yIChjb25zdCBzdiBvZiB0aGlzLnNoaXBtZW50VmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgc3YuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5zaGlwbWVudFZpc3VhbHMuY2xlYXIoKTtcblxuICAgIHRoaXMubGFzdFNjZW5hcmlvSWQgPSB0aGlzLnNpbS5zY2VuYXJpby5pZDtcblxuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5zaW0uZ2V0Tm9kZVdvcmxkUG9zKG5vZGUuaWQpO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHBvcy54LCBwb3MueSkuc2V0RGVwdGgoNSk7XG4gICAgICBjb25zdCByaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgICAgY29uc3QgdGV4S2V5ID1cbiAgICAgICAgbm9kZS50eXBlID09PSAncGxhbnQnID8gJ3BsYW50X2ljb24nIDogbm9kZS50eXBlID09PSAnaHViJyA/ICdodWJfaWNvbicgOiAnY2xpbmljX2ljb24nO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4S2V5KTtcbiAgICAgIGNvbnN0IHRhcmdldFNpemUgPSBub2RlLnR5cGUgPT09ICdwbGFudCcgPyA2MiA6IG5vZGUudHlwZSA9PT0gJ2h1YicgPyA1NCA6IDUyO1xuICAgICAgc3ByaXRlLnNldERpc3BsYXlTaXplKHRhcmdldFNpemUsIHRhcmdldFNpemUpO1xuXG4gICAgICBjb25zdCBiYWRnZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDIyLCAtMjIsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjMDQxMzIyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBsYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAzOCwgbm9kZS5uYW1lLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZWRmN2ZmJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsIDE3LCAzMSwgMC44MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3JpbmdHZngsIHNwcml0ZSwgYmFkZ2VCZywgYmFkZ2VUZXh0LCBsYWJlbFRleHRdKTtcblxuICAgICAgLy8gR2VuZXJvdXMgaW50ZXJhY3RpdmUgaGl0IGFyZWEgZm9yIGRlc2t0b3AgJiBtb2JpbGUgdG91Y2hcbiAgICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCA4NCwgODQpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLm9uTm9kZUNsaWNrZWQobm9kZS5pZCkpO1xuICAgICAgY29udGFpbmVyLmFkZChoaXRab25lKTtcblxuICAgICAgdGhpcy5ub2RlVmlzdWFscy5zZXQobm9kZS5pZCwge1xuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHJpbmdHZngsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYmFkZ2VCZyxcbiAgICAgICAgYmFkZ2VUZXh0LFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVRpdGxlRGVtb0NyYWZ0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kZW1vQ3JhZnRzKSB7XG4gICAgICBkLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuZGVtb0NyYWZ0cyA9IFtdO1xuXG4gICAgY29uc3Qgcm91dGVzID0gQXJyYXkuZnJvbSh0aGlzLnNpbS5yb3V0ZXMudmFsdWVzKCkpO1xuICAgIGNvbnN0IHNhbXBsZUNvdW50ID0gTWF0aC5taW4oNCwgcm91dGVzLmxlbmd0aCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzYW1wbGVDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCByID0gcm91dGVzWyhpICogMikgJSByb3V0ZXMubGVuZ3RoXTtcbiAgICAgIGNvbnN0IHRleCA9IHIubW9kZSA9PT0gJ2FpcicgPyAnY2FyZ29fcGxhbmUnIDogci5tb2RlID09PSAnc2VhJyA/ICdjYXJnb19zaGlwJyA6ICdzb2xhcl90cnVjayc7XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCB0ZXgpLnNldERlcHRoKDYpO1xuICAgICAgc3ByLnNldERpc3BsYXlTaXplKHIubW9kZSA9PT0gJ2FpcicgPyAzOCA6IDM0LCByLm1vZGUgPT09ICdhaXInID8gMzggOiAxOSk7XG4gICAgICB0aGlzLmRlbW9DcmFmdHMucHVzaCh7XG4gICAgICAgIHNwcml0ZTogc3ByLFxuICAgICAgICByb3V0ZUlkeDogKGkgKiAyKSAlIHJvdXRlcy5sZW5ndGgsXG4gICAgICAgIHQ6IGkgKiAwLjI1LFxuICAgICAgICBzcGVlZDogci5tb2RlID09PSAnYWlyJyA/IDAuMTQgOiAwLjA4LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbk5vZGVDbGlja2VkKG5vZGVJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBEaXJlY3QgMi1jbGljayBkaXNwYXRjaDogaWYgYSBzb3VyY2Ugbm9kZSB3aXRoIGJhdGNoZXMgaXMgYWxyZWFkeSBzZWxlY3RlZCBhbmQgdGhpcyBub2RlIGlzIGRpcmVjdGx5IGNvbm5lY3RlZCwgZGlzcGF0Y2ghXG4gICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkTm9kZUlkICYmIHRoaXMuc2ltLnNlbGVjdGVkTm9kZUlkICE9PSBub2RlSWQpIHtcbiAgICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuc2ltLm5vZGVzLmdldCh0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICBpZiAob3JpZ2luICYmIG9yaWdpbi5iYXRjaGVzID4gMCkge1xuICAgICAgICBjb25zdCBvdXRib3VuZCA9IHRoaXMuc2ltLmdldE91dGJvdW5kUm91dGVzKG9yaWdpbi5pZCkuZmluZCgobykgPT4gby5kZXN0LmlkID09PSBub2RlSWQpO1xuICAgICAgICBpZiAob3V0Ym91bmQpIHtcbiAgICAgICAgICBjb25zdCBvayA9IHRoaXMuc2ltLmRpc3BhdGNoKG9yaWdpbi5pZCwgb3V0Ym91bmQucm91dGUuaWQpO1xuICAgICAgICAgIGlmIChvaykgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zaW0uc2VsZWN0Tm9kZShub2RlSWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblNpbUV2ZW50KGV2OiBTaW1FdmVudCk6IHZvaWQge1xuICAgIGlmIChldi54ICE9PSB1bmRlZmluZWQgJiYgZXYueSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIGV2LnR5cGUgPT09ICdzcG9pbCcgfHwgZXYudHlwZSA9PT0gJ3RoZXJtYWxfd2FybmluZydcbiAgICAgICAgICA/IDB4ZmY1NDcwXG4gICAgICAgICAgOiBldi50eXBlID09PSAnc3Rvcm1fc3Bhd24nIHx8IGV2LnR5cGUgPT09ICdzdG9ybV9ncm91bmQnXG4gICAgICAgICAgICA/IDB4ZjViOTQyXG4gICAgICAgICAgICA6IGV2LnR5cGUgPT09ICdyZWdpb25fcHJvdGVjdGVkJyB8fCBldi50eXBlID09PSAnYXJyaXZlX2NsaW5pYydcbiAgICAgICAgICAgICAgPyAweDJlZTZhNlxuICAgICAgICAgICAgICA6IDB4MzhmMmZmO1xuXG4gICAgICB0aGlzLnJpcHBsZXMucHVzaCh7XG4gICAgICAgIHg6IGV2LngsXG4gICAgICAgIHk6IGV2LnksXG4gICAgICAgIHJhZGl1czogMTAsXG4gICAgICAgIG1heFJhZGl1czogZXYudHlwZSA9PT0gJ3JlZ2lvbl9wcm90ZWN0ZWQnID8gOTUgOiA1OCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGFscGhhOiAwLjksXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nQ2FsbG91dChldi54LCBldi55IC0gMzgsIGV2Lm1lc3NhZ2UsIGNvbG9yKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdDYWxsb3V0KHg6IG51bWJlciwgeTogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcsIGNvbG9ySGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjc3NDb2xvciA9ICcjJyArIGNvbG9ySGV4LnRvU3RyaW5nKDE2KS5wYWRTdGFydCg2LCAnMCcpO1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBtZXNzYWdlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBjc3NDb2xvcixcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg2LCAxNSwgMjgsIDAuODgpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiA0IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSA0MixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDE4NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnB1bHNlUGhhc2UgPSAodGhpcy5wdWxzZVBoYXNlICsgZHRTZWMgKiAwLjkpICUgMTtcblxuICAgIGlmICh0aGlzLnNpbS5zY2VuYXJpby5pZCAhPT0gdGhpcy5sYXN0U2NlbmFyaW9JZCkge1xuICAgICAgdGhpcy5yZWJ1aWxkU2NlbmFyaW9WaXN1YWxzKCk7XG4gICAgICB0aGlzLmNyZWF0ZVRpdGxlRGVtb0NyYWZ0cygpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zaW0uc3RlcChkdFNlYyk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Um91dGVzKCk7XG4gICAgdGhpcy51cGRhdGVOb2RlcygpO1xuICAgIHRoaXMudXBkYXRlU2hpcG1lbnRzKCk7XG4gICAgdGhpcy51cGRhdGVEZW1vQ3JhZnRzKGR0U2VjKTtcbiAgICB0aGlzLmRyYXdTdG9ybXMoZHRTZWMpO1xuICAgIHRoaXMuZHJhd1JpcHBsZXMoZHRTZWMpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZW1vQ3JhZnRzKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaG93RGVtbyA9IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCByb3V0ZXMgPSBBcnJheS5mcm9tKHRoaXMuc2ltLnJvdXRlcy52YWx1ZXMoKSk7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGVtb0NyYWZ0cykge1xuICAgICAgZC5zcHJpdGUuc2V0VmlzaWJsZShzaG93RGVtbyk7XG4gICAgICBpZiAoIXNob3dEZW1vIHx8IHJvdXRlcy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuICAgICAgZC50ID0gKGQudCArIGR0U2VjICogZC5zcGVlZCkgJSAxO1xuICAgICAgY29uc3QgciA9IHJvdXRlc1tkLnJvdXRlSWR4ICUgcm91dGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBwdCA9IHRoaXMuc2ltLnNhbXBsZVJvdXRlKHIsIGQudCwgZmFsc2UpO1xuICAgICAgZC5zcHJpdGUuc2V0UG9zaXRpb24ocHQueCwgcHQueSk7XG4gICAgICBkLnNwcml0ZS5zZXRSb3RhdGlvbihwdC5hbmdsZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Um91dGVzKCk6IHZvaWQge1xuICAgIHRoaXMucm91dGVzR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5yb3V0ZVB1bHNlR2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBzZWxlY3RlZE5vZGUgPSB0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCA/IHRoaXMuc2ltLm5vZGVzLmdldCh0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCkgOiBudWxsO1xuICAgIGNvbnN0IGNhbkRpc3BhdGNoRnJvbVNlbGVjdGVkID0gQm9vbGVhbihzZWxlY3RlZE5vZGUgJiYgc2VsZWN0ZWROb2RlLmJhdGNoZXMgPiAwKTtcblxuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnNpbS5yb3V0ZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGlzSGlnaGxpZ2h0ZWQgPVxuICAgICAgICBjYW5EaXNwYXRjaEZyb21TZWxlY3RlZCAmJiAoci5mcm9tID09PSB0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCB8fCByLnRvID09PSB0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICBjb25zdCBpc1N0b3JtZWQgPSB0aGlzLnNpbS5pc1JvdXRlU3Rvcm1lZChyLmlkKTtcbiAgICAgIGNvbnN0IGJhc2VDb2xvciA9IGlzU3Rvcm1lZCA/IDB4ZjViOTQyIDogUk9VVEVfQ09MT1JTW3IubW9kZV07XG4gICAgICBjb25zdCBhbHBoYSA9IGlzSGlnaGxpZ2h0ZWQgPyAwLjk1IDogMC4zNjtcbiAgICAgIGNvbnN0IGxpbmVXaWR0aCA9IGlzSGlnaGxpZ2h0ZWQgPyA0LjIgOiAyLjQ7XG5cbiAgICAgIGNvbnN0IHN0ZXBzID0gMjg7XG4gICAgICB0aGlzLnJvdXRlc0dmeC5saW5lU3R5bGUobGluZVdpZHRoLCBiYXNlQ29sb3IsIGFscGhhKTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIC8vIERhc2hlZCBzdHlsZSBmb3IgQWlyLCBkb3R0ZWQgZm9yIFNlYSwgc29saWQgZm9yIFJvYWRcbiAgICAgICAgaWYgKHIubW9kZSA9PT0gJ2FpcicgJiYgaSAlIDIgPT09IDEpIGNvbnRpbnVlO1xuICAgICAgICBpZiAoci5tb2RlID09PSAnc2VhJyAmJiBpICUgMyA9PT0gMikgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgcDAgPSB0aGlzLnNpbS5zYW1wbGVSb3V0ZShyLCBpIC8gc3RlcHMsIGZhbHNlKTtcbiAgICAgICAgY29uc3QgcDEgPSB0aGlzLnNpbS5zYW1wbGVSb3V0ZShyLCAoaSArIDEpIC8gc3RlcHMsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMucm91dGVzR2Z4Lm1vdmVUbyhwMC54LCBwMC55KTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZngubGluZVRvKHAxLngsIHAxLnkpO1xuICAgICAgICB0aGlzLnJvdXRlc0dmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEN1c3RvbXMgY2hlY2twb2ludCBkaWFtb25kIG1hcmtlciBhdCByb3V0ZSBtaWRwb2ludFxuICAgICAgaWYgKHIuaGFzQ3VzdG9tcykge1xuICAgICAgICBjb25zdCBtaWQgPSB0aGlzLnNpbS5zYW1wbGVSb3V0ZShyLCAwLjUsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZnguZmlsbFN0eWxlKDB4MDkxNjI4LCAwLjk1KTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZngubGluZVN0eWxlKDIsIDB4MzhmMmZmLCAwLjkpO1xuICAgICAgICB0aGlzLnJvdXRlc0dmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZngubW92ZVRvKG1pZC54LCBtaWQueSAtIDkpO1xuICAgICAgICB0aGlzLnJvdXRlc0dmeC5saW5lVG8obWlkLnggKyA5LCBtaWQueSk7XG4gICAgICAgIHRoaXMucm91dGVzR2Z4LmxpbmVUbyhtaWQueCwgbWlkLnkgKyA5KTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZngubGluZVRvKG1pZC54IC0gOSwgbWlkLnkpO1xuICAgICAgICB0aGlzLnJvdXRlc0dmeC5jbG9zZVBhdGgoKTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZnguZmlsbFBhdGgoKTtcbiAgICAgICAgdGhpcy5yb3V0ZXNHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBBbmltYXRlZCBkaXJlY3Rpb25hbCBwdWxzZSBkb3RzIGFsb25nIGhpZ2hsaWdodGVkIGRpc3BhdGNoIHJvdXRlc1xuICAgICAgaWYgKGlzSGlnaGxpZ2h0ZWQpIHtcbiAgICAgICAgY29uc3QgcmV2ZXJzZSA9IHIudG8gPT09IHRoaXMuc2ltLnNlbGVjdGVkTm9kZUlkO1xuICAgICAgICBmb3IgKGxldCBrID0gMDsgayA8IDM7IGsrKykge1xuICAgICAgICAgIGNvbnN0IHQgPSAodGhpcy5wdWxzZVBoYXNlICsgayAvIDMpICUgMTtcbiAgICAgICAgICBjb25zdCBwdCA9IHRoaXMuc2ltLnNhbXBsZVJvdXRlKHIsIHQsIHJldmVyc2UpO1xuICAgICAgICAgIHRoaXMucm91dGVQdWxzZUdmeC5maWxsU3R5bGUoYmFzZUNvbG9yLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLnJvdXRlUHVsc2VHZnguZmlsbENpcmNsZShwdC54LCBwdC55LCA0LjUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVOb2RlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5zaW0ubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IG52ID0gdGhpcy5ub2RlVmlzdWFscy5nZXQobm9kZS5pZCk7XG4gICAgICBpZiAoIW52KSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2ltLnNlbGVjdGVkTm9kZUlkID09PSBub2RlLmlkO1xuICAgICAgbnYucmluZ0dmeC5jbGVhcigpO1xuICAgICAgbnYuYmFkZ2VCZy5jbGVhcigpO1xuXG4gICAgICAvLyBTZWxlY3Rpb24gZ2xvdyBoYWxvXG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDM2ICsgTWF0aC5zaW4odGhpcy5wdWxzZVBoYXNlICogTWF0aC5QSSAqIDIpICogMy41O1xuICAgICAgICBudi5yaW5nR2Z4LmxpbmVTdHlsZSgzLjUsIDB4MzhmMmZmLCAwLjkyKTtcbiAgICAgICAgbnYucmluZ0dmeC5zdHJva2VDaXJjbGUoMCwgMCwgcHVsc2UpO1xuICAgICAgICBudi5yaW5nR2Z4LmZpbGxTdHlsZSgweDM4ZjJmZiwgMC4xNCk7XG4gICAgICAgIG52LnJpbmdHZnguZmlsbENpcmNsZSgwLCAwLCBwdWxzZSk7XG4gICAgICB9XG5cbiAgICAgIC8vIENsaW5pYyBpbW11bml0eSBjaXJjdWxhciBtZXRlclxuICAgICAgaWYgKG5vZGUudHlwZSA9PT0gJ2NsaW5pYycpIHtcbiAgICAgICAgY29uc3QgcmFkaXVzID0gMzM7XG4gICAgICAgIG52LnJpbmdHZngubGluZVN0eWxlKDUsIDB4MGIxYzMwLCAwLjkpO1xuICAgICAgICBudi5yaW5nR2Z4LnN0cm9rZUNpcmNsZSgwLCAwLCByYWRpdXMpO1xuXG4gICAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIG5vZGUuaW1tdW5pdHkgLyAxMDApKTtcbiAgICAgICAgY29uc3QgbWV0ZXJDb2xvciA9IG5vZGUuaW1tdW5pdHkgPj0gbm9kZS50YXJnZXRJbW11bml0eSA/IDB4MmVlNmE2IDogMHgzOGYyZmY7XG4gICAgICAgIGlmIChwY3QgPiAwKSB7XG4gICAgICAgICAgbnYucmluZ0dmeC5saW5lU3R5bGUoNSwgbWV0ZXJDb2xvciwgMSk7XG4gICAgICAgICAgbnYucmluZ0dmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBudi5yaW5nR2Z4LmFyYygwLCAwLCByYWRpdXMsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBwY3QsIGZhbHNlKTtcbiAgICAgICAgICBudi5yaW5nR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFRhcmdldCB0aWNrIG1hcmtcbiAgICAgICAgY29uc3QgdGFyZ2V0QW5nbGUgPSAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIChub2RlLnRhcmdldEltbXVuaXR5IC8gMTAwKTtcbiAgICAgICAgbnYucmluZ0dmeC5saW5lU3R5bGUoMi41LCAweGZmZmZmZiwgMC45NSk7XG4gICAgICAgIG52LnJpbmdHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIG52LnJpbmdHZngubW92ZVRvKE1hdGguY29zKHRhcmdldEFuZ2xlKSAqIChyYWRpdXMgLSA0KSwgTWF0aC5zaW4odGFyZ2V0QW5nbGUpICogKHJhZGl1cyAtIDQpKTtcbiAgICAgICAgbnYucmluZ0dmeC5saW5lVG8oTWF0aC5jb3ModGFyZ2V0QW5nbGUpICogKHJhZGl1cyArIDUpLCBNYXRoLnNpbih0YXJnZXRBbmdsZSkgKiAocmFkaXVzICsgNSkpO1xuICAgICAgICBudi5yaW5nR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAvLyBQZXJjZW50YWdlIHBpbGxcbiAgICAgICAgbnYuYmFkZ2VCZy5maWxsU3R5bGUobm9kZS5pbW11bml0eSA+PSBub2RlLnRhcmdldEltbXVuaXR5ID8gMHgyZWU2YTYgOiAweDM4ZjJmZiwgMSk7XG4gICAgICAgIG52LmJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KDQsIC0zMywgNDAsIDIwLCA2KTtcbiAgICAgICAgbnYuYmFkZ2VUZXh0LnNldFBvc2l0aW9uKDI0LCAtMjMpLnNldFRleHQoYCR7bm9kZS5pbW11bml0eX0lYCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQbGFudCAvIEh1YiByZWFkeSBiYXRjaCBjb3VudCBiYWRnZVxuICAgICAgICBjb25zdCBoYXNCYXRjaGVzID0gbm9kZS5iYXRjaGVzID4gMDtcbiAgICAgICAgbnYuYmFkZ2VCZy5maWxsU3R5bGUoaGFzQmF0Y2hlcyA/IDB4MzhmMmZmIDogMHgyYTQwNTgsIDEpO1xuICAgICAgICBudi5iYWRnZUJnLmZpbGxSb3VuZGVkUmVjdCgxMCwgLTMzLCAyOCwgMjIsIDcpO1xuICAgICAgICBudi5iYWRnZVRleHRcbiAgICAgICAgICAuc2V0UG9zaXRpb24oMjQsIC0yMilcbiAgICAgICAgICAuc2V0Q29sb3IoaGFzQmF0Y2hlcyA/ICcjMDQxMzIyJyA6ICcjOTNiM2NjJylcbiAgICAgICAgICAuc2V0VGV4dChgJHtub2RlLmJhdGNoZXN9YCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTaGlwbWVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldCh0aGlzLnNpbS5zaGlwbWVudHMubWFwKChzKSA9PiBzLmlkKSk7XG4gICAgZm9yIChjb25zdCBbaWQsIHZpc10gb2YgdGhpcy5zaGlwbWVudFZpc3VhbHMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHZpcy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNoaXBtZW50VmlzdWFscy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNpbS5zaGlwbWVudHMpIHtcbiAgICAgIGxldCB2aXMgPSB0aGlzLnNoaXBtZW50VmlzdWFscy5nZXQocy5pZCk7XG4gICAgICBpZiAoIXZpcykge1xuICAgICAgICB2aXMgPSB0aGlzLmNyZWF0ZVNoaXBtZW50VmlzdWFsKHMpO1xuICAgICAgICB0aGlzLnNoaXBtZW50VmlzdWFscy5zZXQocy5pZCwgdmlzKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcHQgPSB0aGlzLnNpbS5nZXRTaGlwbWVudFBvc2l0aW9uKHMpO1xuICAgICAgdmlzLmNvbnRhaW5lci5zZXRQb3NpdGlvbihwdC54LCBwdC55KTtcblxuICAgICAgY29uc3QgZGVzaXJlZFRleCA9XG4gICAgICAgIHMubW9kZSA9PT0gJ2FpcicgPyAnY2FyZ29fcGxhbmUnIDogcy5tb2RlID09PSAnc2VhJyA/ICdjYXJnb19zaGlwJyA6ICdzb2xhcl90cnVjayc7XG4gICAgICBpZiAodmlzLnNwcml0ZS50ZXh0dXJlLmtleSAhPT0gZGVzaXJlZFRleCkge1xuICAgICAgICB2aXMuc3ByaXRlLnNldFRleHR1cmUoZGVzaXJlZFRleCk7XG4gICAgICB9XG4gICAgICB2aXMuc3ByaXRlLnNldERpc3BsYXlTaXplKHMubW9kZSA9PT0gJ2FpcicgPyA0MCA6IDM2LCBzLm1vZGUgPT09ICdhaXInID8gNDAgOiAxOSk7XG4gICAgICB2aXMuc3ByaXRlLnNldFJvdGF0aW9uKHB0LmFuZ2xlKTtcblxuICAgICAgLy8gR2xvd2luZyBzdWItemVybyB0aGVybWFsIHRpbWVyIGJhciAmIGNvdW50ZG93blxuICAgICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBzLnRoZXJtYWxIb3Vyc0xlZnQgLyBzLnRoZXJtYWxNYXhIb3VycykpO1xuICAgICAgY29uc3QgdGhlcm1hbENvbG9yID0gcmF0aW8gPiAwLjQ1ID8gMHgzOGYyZmYgOiByYXRpbyA+IDAuMjQgPyAweGY1Yjk0MiA6IDB4ZmY1NDcwO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2ltLnNlbGVjdGVkU2hpcG1lbnRJZCA9PT0gcy5pZDtcblxuICAgICAgdmlzLnRpbWVyR2Z4LmNsZWFyKCk7XG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICB2aXMudGltZXJHZngubGluZVN0eWxlKDIuNSwgMHgzOGYyZmYsIDAuOTUpO1xuICAgICAgICB2aXMudGltZXJHZnguc3Ryb2tlQ2lyY2xlKDAsIDAsIDI2KTtcbiAgICAgIH1cblxuICAgICAgLy8gVGltZXIgYmFja2luZyBiYXJcbiAgICAgIHZpcy50aW1lckdmeC5maWxsU3R5bGUoMHgwNjExMjAsIDAuOTIpO1xuICAgICAgdmlzLnRpbWVyR2Z4LmZpbGxSb3VuZGVkUmVjdCgtMjYsIC0zNCwgNTIsIDE2LCA0KTtcbiAgICAgIHZpcy50aW1lckdmeC5saW5lU3R5bGUoMS40LCB0aGVybWFsQ29sb3IsIDAuOSk7XG4gICAgICB2aXMudGltZXJHZnguc3Ryb2tlUm91bmRlZFJlY3QoLTI2LCAtMzQsIDUyLCAxNiwgNCk7XG5cbiAgICAgIC8vIElubmVyIHRoZXJtYWwgYmFyXG4gICAgICB2aXMudGltZXJHZnguZmlsbFN0eWxlKHRoZXJtYWxDb2xvciwgMC45NSk7XG4gICAgICB2aXMudGltZXJHZnguZmlsbFJvdW5kZWRSZWN0KC0yMywgLTIzLCBNYXRoLm1heCgyLCA0NiAqIHJhdGlvKSwgMywgMS41KTtcblxuICAgICAgY29uc3QgY3NzQ29sb3IgPSAnIycgKyB0aGVybWFsQ29sb3IudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDYsICcwJyk7XG4gICAgICB2aXMudGltZXJUZXh0LnNldENvbG9yKGNzc0NvbG9yKS5zZXRUZXh0KGAke3MudGhlcm1hbEhvdXJzTGVmdC50b0ZpeGVkKDEpfWhgKTtcblxuICAgICAgLy8gU3RhdHVzIGFsZXJ0IGJhZGdlIChTdG9ybSAvIEN1c3RvbXMpXG4gICAgICBpZiAocy5zdGF0dXMgPT09ICdncm91bmRlZF9zdG9ybScpIHtcbiAgICAgICAgdmlzLmFsZXJ0VGV4dC5zZXRWaXNpYmxlKHRydWUpLnNldFRleHQoJ1NUT1JNIScpLnNldEJhY2tncm91bmRDb2xvcignIzllNjQwOScpO1xuICAgICAgfSBlbHNlIGlmIChzLnN0YXR1cyA9PT0gJ2hlbGRfY3VzdG9tcycpIHtcbiAgICAgICAgdmlzLmFsZXJ0VGV4dC5zZXRWaXNpYmxlKHRydWUpLnNldFRleHQoJ0NVU1RPTVMnKS5zZXRCYWNrZ3JvdW5kQ29sb3IoJyMwYzVjNzUnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZpcy5hbGVydFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTaGlwbWVudFZpc3VhbChzOiBTaGlwbWVudFN0YXRlKTogU2hpcG1lbnRWaXN1YWwge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMCk7XG4gICAgY29uc3QgdGV4ID0gcy5tb2RlID09PSAnYWlyJyA/ICdjYXJnb19wbGFuZScgOiBzLm1vZGUgPT09ICdzZWEnID8gJ2NhcmdvX3NoaXAnIDogJ3NvbGFyX3RydWNrJztcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCB0ZXgpO1xuICAgIGNvbnN0IHRpbWVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCB0aW1lclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTMwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMzOGYyZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGFsZXJ0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAyMiwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzllNjQwOScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCA2NCwgNjQpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNpbS5zZWxlY3RTaGlwbWVudChzLmlkKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW3Nwcml0ZSwgdGltZXJHZngsIHRpbWVyVGV4dCwgYWxlcnRUZXh0LCBoaXRab25lXSk7XG4gICAgcmV0dXJuIHsgY29udGFpbmVyLCBzcHJpdGUsIHRpbWVyR2Z4LCB0aW1lclRleHQsIGFsZXJ0VGV4dCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3Rvcm1zKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3JtR2Z4LmNsZWFyKCk7XG4gICAgY29uc3Qgcm90ID0gdGhpcy5wdWxzZVBoYXNlICogTWF0aC5QSSAqIDI7XG4gICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLnNpbS5zdG9ybXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMC44NSwgc3QucmVtYWluaW5nSG91cnMgLyAyKTtcbiAgICAgIHRoaXMuc3Rvcm1HZnguZmlsbFN0eWxlKDB4ZjViOTQyLCAwLjE0ICogYWxwaGEpO1xuICAgICAgdGhpcy5zdG9ybUdmeC5maWxsQ2lyY2xlKHN0LngsIHN0LnksIDQ0KTtcbiAgICAgIHRoaXMuc3Rvcm1HZngubGluZVN0eWxlKDIuNSwgMHhmNWI5NDIsIDAuNzIgKiBhbHBoYSk7XG4gICAgICBmb3IgKGxldCBhcm0gPSAwOyBhcm0gPCAzOyBhcm0rKykge1xuICAgICAgICBjb25zdCBzdGFydEEgPSByb3QgKyAoYXJtICogTWF0aC5QSSAqIDIpIC8gMztcbiAgICAgICAgdGhpcy5zdG9ybUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5zdG9ybUdmeC5hcmMoc3QueCwgc3QueSwgMjgsIHN0YXJ0QSwgc3RhcnRBICsgMS4xNSwgZmFsc2UpO1xuICAgICAgICB0aGlzLnN0b3JtR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Rvcm1HZngubGluZVN0eWxlKDIsIDB4MzhmMmZmLCAwLjY1ICogYWxwaGEpO1xuICAgICAgdGhpcy5zdG9ybUdmeC5zdHJva2VDaXJjbGUoc3QueCwgc3QueSwgMTYgKyBNYXRoLnNpbihyb3QgKiAyKSAqIDMpO1xuICAgIH1cbiAgICB2b2lkIGR0U2VjO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmlwcGxlcyhkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJwID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgcnAucmFkaXVzICs9IGR0U2VjICogODU7XG4gICAgICBycC5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBycC5yYWRpdXMgLyBycC5tYXhSYWRpdXMpO1xuICAgICAgaWYgKHJwLmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCBycC5jb2xvciwgcnAuYWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocnAueCwgcnAueSwgcnAucmFkaXVzKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFNjZW5hcmlvQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXT1JMRF9XSURUSCA9IDE2MDA7XG5leHBvcnQgY29uc3QgV09STERfSEVJR0hUID0gODAwO1xuXG5leHBvcnQgY29uc3QgU1VQRVJDT09MX0NPU1QgPSAxNjA7XG5leHBvcnQgY29uc3QgU1VQRVJDT09MX0JPTlVTX0hPVVJTID0gMTQ7XG5leHBvcnQgY29uc3QgSU5URVJDRVBUX0NPU1QgPSA3NTtcbmV4cG9ydCBjb25zdCBCQUNLUk9BRF9SRVJPVVRFX0NPU1QgPSA2MDtcbmV4cG9ydCBjb25zdCBDVVNUT01TX0VYUEVESVRFX0NPU1QgPSAxMzA7XG5leHBvcnQgY29uc3QgUkVTVVBQTFlfQkFUQ0hfQ09TVCA9IDIyMDtcbmV4cG9ydCBjb25zdCBSRUdJT05fUFJPVEVDVEVEX0JPTlVTID0gMjAwO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0NvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdhcmNoaXBlbGFnbycsXG4gICAgbmFtZTogJ0FyY2hpcGVsYWdvIFJlbGllZicsXG4gICAgZGlmZmljdWx0eTogJ1N0YW5kYXJkJyxcbiAgICBkZXNjcmlwdGlvbjogJ0xpbmsgY29hc3RhbCBwbGFudHMgdG8gaGlnaGxhbmQgdG93bnMgYW5kIGlzbGFuZCBjbGluaWNzIGFjcm9zcyBjYWxtIHNlYXMuJyxcbiAgICBzdGFydGluZ0Z1bmRzOiAxMTUwLFxuICAgIGJhdGNoVGhlcm1hbEhvdXJzOiAyNCxcbiAgICBiYXRjaERvc2VzOiAxMDAsXG4gICAgZ2xvYmFsSW1tdW5pdHlUYXJnZXQ6IDc2LFxuICAgIGVxdWl0YWJsZUZsb29yOiA1NSxcbiAgICBzdG9ybUludGVydmFsSG91cnM6IDE0LFxuICAgIGN1c3RvbXNDaGFuY2U6IDAuNDUsXG4gICAgbm9kZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwbGFudF9hbHBoYScsXG4gICAgICAgIG5hbWU6ICdDcnlvLVBsYW50IEFscGhhJyxcbiAgICAgICAgdHlwZTogJ3BsYW50JyxcbiAgICAgICAgYmlvbWU6ICdpbmR1c3RyaWFsJyxcbiAgICAgICAgbng6IDAuMjEsXG4gICAgICAgIG55OiAwLjQ2LFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogNSxcbiAgICAgICAgcG9wdWxhdGlvbjogMCxcbiAgICAgICAgdGFyZ2V0SW1tdW5pdHk6IDAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2h1Yl9tZXRybycsXG4gICAgICAgIG5hbWU6ICdOb3J0aCBBaXIgSHViJyxcbiAgICAgICAgdHlwZTogJ2h1YicsXG4gICAgICAgIGJpb21lOiAndXJiYW4nLFxuICAgICAgICBueDogMC40NCxcbiAgICAgICAgbnk6IDAuMjUsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAxLFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHViX3BvcnQnLFxuICAgICAgICBuYW1lOiAnQmF5IFBvcnQgSHViJyxcbiAgICAgICAgdHlwZTogJ2h1YicsXG4gICAgICAgIGJpb21lOiAndXJiYW4nLFxuICAgICAgICBueDogMC41NyxcbiAgICAgICAgbnk6IDAuNDgsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX3VyYmFuJyxcbiAgICAgICAgbmFtZTogJ0RlbHRhIE1ldHJvIENsaW5pYycsXG4gICAgICAgIHR5cGU6ICdjbGluaWMnLFxuICAgICAgICBiaW9tZTogJ3VyYmFuJyxcbiAgICAgICAgbng6IDAuNjUsXG4gICAgICAgIG55OiAwLjIzLFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogMCxcbiAgICAgICAgcG9wdWxhdGlvbjogMTQwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogNzUsXG4gICAgICAgIGluaXRpYWxJbW11bml0eTogMTIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NsaW5pY19oaWdobGFuZCcsXG4gICAgICAgIG5hbWU6ICdSaWRnZSBIaWdobGFuZCBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdoaWdobGFuZCcsXG4gICAgICAgIG54OiAwLjQzLFxuICAgICAgICBueTogMC41NCxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDAsXG4gICAgICAgIHBvcHVsYXRpb246IDkwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogNzUsXG4gICAgICAgIGluaXRpYWxJbW11bml0eTogOCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX2F0b2xsJyxcbiAgICAgICAgbmFtZTogJ0F0b2xsIElzbGFuZCBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdpc2xhbmQnLFxuICAgICAgICBueDogMC43NyxcbiAgICAgICAgbnk6IDAuNjMsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiAxMDAsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3NSxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfY2F5JyxcbiAgICAgICAgbmFtZTogJ05vcnRoIENheSBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdpc2xhbmQnLFxuICAgICAgICBueDogMC44OSxcbiAgICAgICAgbnk6IDAuNDQsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiA3NSxcbiAgICAgICAgdGFyZ2V0SW1tdW5pdHk6IDc1LFxuICAgICAgICBpbml0aWFsSW1tdW5pdHk6IDUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcm91dGVzOiBbXG4gICAgICB7IGlkOiAncjEnLCBmcm9tOiAncGxhbnRfYWxwaGEnLCB0bzogJ2h1Yl9tZXRybycsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDcsIGNvc3Q6IDEzMCwgYmFja3JvYWRIb3VyczogMTQsIGN1cnZlT2Zmc2V0OiAtMzUgfSxcbiAgICAgIHsgaWQ6ICdyMicsIGZyb206ICdwbGFudF9hbHBoYScsIHRvOiAnY2xpbmljX2hpZ2hsYW5kJywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDExLCBjb3N0OiA3MCwgY3VydmVPZmZzZXQ6IDIyIH0sXG4gICAgICB7IGlkOiAncjMnLCBmcm9tOiAncGxhbnRfYWxwaGEnLCB0bzogJ2h1Yl9wb3J0JywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDE1LCBjb3N0OiA5MCwgaGFzQ3VzdG9tczogdHJ1ZSwgY3VydmVPZmZzZXQ6IDMwIH0sXG4gICAgICB7IGlkOiAncjQnLCBmcm9tOiAnaHViX21ldHJvJywgdG86ICdjbGluaWNfdXJiYW4nLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogOSwgY29zdDogNjUsIGhhc0N1c3RvbXM6IHRydWUsIGN1cnZlT2Zmc2V0OiAtMTggfSxcbiAgICAgIHsgaWQ6ICdyNScsIGZyb206ICdodWJfbWV0cm8nLCB0bzogJ2h1Yl9wb3J0JywgbW9kZTogJ2FpcicsIHRyYW5zaXRIb3VyczogNiwgY29zdDogMTE1LCBiYWNrcm9hZEhvdXJzOiAxMywgY3VydmVPZmZzZXQ6IDI0IH0sXG4gICAgICB7IGlkOiAncjYnLCBmcm9tOiAnaHViX21ldHJvJywgdG86ICdjbGluaWNfY2F5JywgbW9kZTogJ2FpcicsIHRyYW5zaXRIb3VyczogMTAsIGNvc3Q6IDE3NSwgYmFja3JvYWRIb3VyczogMTgsIGN1cnZlT2Zmc2V0OiAtNDIgfSxcbiAgICAgIHsgaWQ6ICdyNycsIGZyb206ICdodWJfcG9ydCcsIHRvOiAnY2xpbmljX2hpZ2hsYW5kJywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDksIGNvc3Q6IDY1LCBjdXJ2ZU9mZnNldDogMjAgfSxcbiAgICAgIHsgaWQ6ICdyOCcsIGZyb206ICdodWJfcG9ydCcsIHRvOiAnY2xpbmljX2F0b2xsJywgbW9kZTogJ3NlYScsIHRyYW5zaXRIb3VyczogMTIsIGNvc3Q6IDg1LCBjdXJ2ZU9mZnNldDogMjQgfSxcbiAgICAgIHsgaWQ6ICdyOScsIGZyb206ICdodWJfcG9ydCcsIHRvOiAnY2xpbmljX2NheScsIG1vZGU6ICdzZWEnLCB0cmFuc2l0SG91cnM6IDE0LCBjb3N0OiA5NSwgY3VydmVPZmZzZXQ6IC0yMiB9LFxuICAgICAgeyBpZDogJ3IxMCcsIGZyb206ICdjbGluaWNfYXRvbGwnLCB0bzogJ2NsaW5pY19jYXknLCBtb2RlOiAnc2VhJywgdHJhbnNpdEhvdXJzOiA5LCBjb3N0OiA2NSwgY3VydmVPZmZzZXQ6IDE4IH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGlnaGxhbmRfY29ycmlkb3InLFxuICAgIG5hbWU6ICdIaWdobGFuZCBDb3JyaWRvcicsXG4gICAgZGlmZmljdWx0eTogJ0VsZXZhdGVkJyxcbiAgICBkZXNjcmlwdGlvbjogJ1RpZ2h0ZXIgMjBoIGRyeS1pY2UgbGltaXRzLCBtb3VudGFpbiB3ZWF0aGVyIGZyb250cywgYW5kIHN0cmljdCBib3JkZXIgY3VzdG9tcy4nLFxuICAgIHN0YXJ0aW5nRnVuZHM6IDEzMDAsXG4gICAgYmF0Y2hUaGVybWFsSG91cnM6IDIwLFxuICAgIGJhdGNoRG9zZXM6IDEwMCxcbiAgICBnbG9iYWxJbW11bml0eVRhcmdldDogNzgsXG4gICAgZXF1aXRhYmxlRmxvb3I6IDYwLFxuICAgIHN0b3JtSW50ZXJ2YWxIb3VyczogMTAsXG4gICAgY3VzdG9tc0NoYW5jZTogMC42NSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3BsYW50X2FscGhhJyxcbiAgICAgICAgbmFtZTogJ0NyeW8tUGxhbnQgQWxwaGEnLFxuICAgICAgICB0eXBlOiAncGxhbnQnLFxuICAgICAgICBiaW9tZTogJ2luZHVzdHJpYWwnLFxuICAgICAgICBueDogMC4yMixcbiAgICAgICAgbnk6IDAuNDIsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiA0LFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGxhbnRfc291dGgnLFxuICAgICAgICBuYW1lOiAnQmlvLURvY2sgU291dGgnLFxuICAgICAgICB0eXBlOiAncGxhbnQnLFxuICAgICAgICBiaW9tZTogJ2luZHVzdHJpYWwnLFxuICAgICAgICBueDogMC4yMSxcbiAgICAgICAgbnk6IDAuNjUsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAzLFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHViX2NlbnRyYWwnLFxuICAgICAgICBuYW1lOiAnQ2VudHJhbCBBaXIgSHViJyxcbiAgICAgICAgdHlwZTogJ2h1YicsXG4gICAgICAgIGJpb21lOiAndXJiYW4nLFxuICAgICAgICBueDogMC40NyxcbiAgICAgICAgbnk6IDAuMjQsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAxLFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHViX2Vhc3QnLFxuICAgICAgICBuYW1lOiAnRWFzdCBIYXJib3IgSHViJyxcbiAgICAgICAgdHlwZTogJ2h1YicsXG4gICAgICAgIGJpb21lOiAndXJiYW4nLFxuICAgICAgICBueDogMC42MCxcbiAgICAgICAgbnk6IDAuNDYsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX3JpZGdlJyxcbiAgICAgICAgbmFtZTogJ1N1bW1pdCBSaWRnZSBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdoaWdobGFuZCcsXG4gICAgICAgIG54OiAwLjQzLFxuICAgICAgICBueTogMC40NyxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDAsXG4gICAgICAgIHBvcHVsYXRpb246IDEwMCxcbiAgICAgICAgdGFyZ2V0SW1tdW5pdHk6IDc4LFxuICAgICAgICBpbml0aWFsSW1tdW5pdHk6IDEwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfYWxwaW5lJyxcbiAgICAgICAgbmFtZTogJ0FscGluZSBQYXNzIENsaW5pYycsXG4gICAgICAgIHR5cGU6ICdjbGluaWMnLFxuICAgICAgICBiaW9tZTogJ2hpZ2hsYW5kJyxcbiAgICAgICAgbng6IDAuMzYsXG4gICAgICAgIG55OiAwLjcxLFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogMCxcbiAgICAgICAgcG9wdWxhdGlvbjogODUsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3OCxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfbWV0cm8nLFxuICAgICAgICBuYW1lOiAnTm9ydGggTWV0cm8gQ2xpbmljJyxcbiAgICAgICAgdHlwZTogJ2NsaW5pYycsXG4gICAgICAgIGJpb21lOiAndXJiYW4nLFxuICAgICAgICBueDogMC42OSxcbiAgICAgICAgbnk6IDAuMjEsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiAxMzUsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3OCxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiAxNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX2F0b2xsJyxcbiAgICAgICAgbmFtZTogJ0F0b2xsIElzbGFuZCBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdpc2xhbmQnLFxuICAgICAgICBueDogMC43NyxcbiAgICAgICAgbnk6IDAuNjQsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiA5NSxcbiAgICAgICAgdGFyZ2V0SW1tdW5pdHk6IDc1LFxuICAgICAgICBpbml0aWFsSW1tdW5pdHk6IDUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NsaW5pY19yZWVmJyxcbiAgICAgICAgbmFtZTogJ0Vhc3QgSGF2ZW4gQ2xpbmljJyxcbiAgICAgICAgdHlwZTogJ2NsaW5pYycsXG4gICAgICAgIGJpb21lOiAnaXNsYW5kJyxcbiAgICAgICAgbng6IDAuODksXG4gICAgICAgIG55OiAwLjY3LFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogMCxcbiAgICAgICAgcG9wdWxhdGlvbjogNzUsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3NSxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA1LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJvdXRlczogW1xuICAgICAgeyBpZDogJ2gxJywgZnJvbTogJ3BsYW50X2FscGhhJywgdG86ICdodWJfY2VudHJhbCcsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDcsIGNvc3Q6IDEzNSwgYmFja3JvYWRIb3VyczogMTQsIGN1cnZlT2Zmc2V0OiAtMzAgfSxcbiAgICAgIHsgaWQ6ICdoMicsIGZyb206ICdwbGFudF9hbHBoYScsIHRvOiAnY2xpbmljX3JpZGdlJywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDEwLCBjb3N0OiA3NSwgaGFzQ3VzdG9tczogdHJ1ZSwgY3VydmVPZmZzZXQ6IDE2IH0sXG4gICAgICB7IGlkOiAnaDMnLCBmcm9tOiAncGxhbnRfc291dGgnLCB0bzogJ2NsaW5pY19hbHBpbmUnLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogOSwgY29zdDogNjUsIGN1cnZlT2Zmc2V0OiAyMiB9LFxuICAgICAgeyBpZDogJ2g0JywgZnJvbTogJ3BsYW50X3NvdXRoJywgdG86ICdjbGluaWNfcmlkZ2UnLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogMTEsIGNvc3Q6IDc1LCBoYXNDdXN0b21zOiB0cnVlLCBjdXJ2ZU9mZnNldDogLTE4IH0sXG4gICAgICB7IGlkOiAnaDUnLCBmcm9tOiAnY2xpbmljX2FscGluZScsIHRvOiAnaHViX2Vhc3QnLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogMTIsIGNvc3Q6IDg1LCBoYXNDdXN0b21zOiB0cnVlLCBjdXJ2ZU9mZnNldDogMjggfSxcbiAgICAgIHsgaWQ6ICdoNicsIGZyb206ICdodWJfY2VudHJhbCcsIHRvOiAnY2xpbmljX21ldHJvJywgbW9kZTogJ2FpcicsIHRyYW5zaXRIb3VyczogNiwgY29zdDogMTI1LCBiYWNrcm9hZEhvdXJzOiAxMywgY3VydmVPZmZzZXQ6IC0yNiB9LFxuICAgICAgeyBpZDogJ2g3JywgZnJvbTogJ2h1Yl9jZW50cmFsJywgdG86ICdodWJfZWFzdCcsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDYsIGNvc3Q6IDEyMCwgYmFja3JvYWRIb3VyczogMTMsIGN1cnZlT2Zmc2V0OiAyMiB9LFxuICAgICAgeyBpZDogJ2g4JywgZnJvbTogJ2h1Yl9jZW50cmFsJywgdG86ICdjbGluaWNfcmlkZ2UnLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogOSwgY29zdDogNzAsIGN1cnZlT2Zmc2V0OiAtMTggfSxcbiAgICAgIHsgaWQ6ICdoOScsIGZyb206ICdodWJfZWFzdCcsIHRvOiAnY2xpbmljX2F0b2xsJywgbW9kZTogJ3NlYScsIHRyYW5zaXRIb3VyczogMTEsIGNvc3Q6IDg1LCBjdXJ2ZU9mZnNldDogMjAgfSxcbiAgICAgIHsgaWQ6ICdoMTAnLCBmcm9tOiAnaHViX2Vhc3QnLCB0bzogJ2NsaW5pY19yZWVmJywgbW9kZTogJ2FpcicsIHRyYW5zaXRIb3VyczogOSwgY29zdDogMTY1LCBiYWNrcm9hZEhvdXJzOiAxNywgY3VydmVPZmZzZXQ6IC0zNSB9LFxuICAgICAgeyBpZDogJ2gxMScsIGZyb206ICdjbGluaWNfYXRvbGwnLCB0bzogJ2NsaW5pY19yZWVmJywgbW9kZTogJ3NlYScsIHRyYW5zaXRIb3VyczogOCwgY29zdDogNjAsIGN1cnZlT2Zmc2V0OiAxOCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dsb2JhbF9jb2xkX2dyaWQnLFxuICAgIG5hbWU6ICdHbG9iYWwgQ29sZCBHcmlkJyxcbiAgICBkaWZmaWN1bHR5OiAnQ2Fwc3RvbmUnLFxuICAgIGRlc2NyaXB0aW9uOiAnRnVsbCBtdWx0aS1yZWdpb24gcGFuZGVtaWMgcmVzcG9uc2Ugd2l0aCA2IGNsaW5pY3MsIGZyZXF1ZW50IHN0b3JtcywgYW5kIHVsdHJhLWNvbGQgbGltaXRzLicsXG4gICAgc3RhcnRpbmdGdW5kczogMTU1MCxcbiAgICBiYXRjaFRoZXJtYWxIb3VyczogMTksXG4gICAgYmF0Y2hEb3NlczogMTAwLFxuICAgIGdsb2JhbEltbXVuaXR5VGFyZ2V0OiA4MCxcbiAgICBlcXVpdGFibGVGbG9vcjogNjUsXG4gICAgc3Rvcm1JbnRlcnZhbEhvdXJzOiA4LjUsXG4gICAgY3VzdG9tc0NoYW5jZTogMC43MixcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3BsYW50X2FscGhhJyxcbiAgICAgICAgbmFtZTogJ0NyeW8tUGxhbnQgQWxwaGEnLFxuICAgICAgICB0eXBlOiAncGxhbnQnLFxuICAgICAgICBiaW9tZTogJ2luZHVzdHJpYWwnLFxuICAgICAgICBueDogMC4yMSxcbiAgICAgICAgbnk6IDAuNDIsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiA1LFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGxhbnRfc291dGgnLFxuICAgICAgICBuYW1lOiAnQmlvLURvY2sgU291dGgnLFxuICAgICAgICB0eXBlOiAncGxhbnQnLFxuICAgICAgICBiaW9tZTogJ2luZHVzdHJpYWwnLFxuICAgICAgICBueDogMC4yMCxcbiAgICAgICAgbnk6IDAuNjUsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiA0LFxuICAgICAgICBwb3B1bGF0aW9uOiAwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHViX25vcnRoJyxcbiAgICAgICAgbmFtZTogJ05vcnRoZXJuIEFpciBIdWInLFxuICAgICAgICB0eXBlOiAnaHViJyxcbiAgICAgICAgYmlvbWU6ICd1cmJhbicsXG4gICAgICAgIG54OiAwLjQ2LFxuICAgICAgICBueTogMC4yMixcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDEsXG4gICAgICAgIHBvcHVsYXRpb246IDAsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdodWJfaGFyYm9yJyxcbiAgICAgICAgbmFtZTogJ0hhcmJvciBUcmFuc2ZlciBIdWInLFxuICAgICAgICB0eXBlOiAnaHViJyxcbiAgICAgICAgYmlvbWU6ICd1cmJhbicsXG4gICAgICAgIG54OiAwLjU4LFxuICAgICAgICBueTogMC40NyxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDEsXG4gICAgICAgIHBvcHVsYXRpb246IDAsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfbWV0cm9fbicsXG4gICAgICAgIG5hbWU6ICdOb3J0aCBNZXRybyBDbGluaWMnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICd1cmJhbicsXG4gICAgICAgIG54OiAwLjY5LFxuICAgICAgICBueTogMC4yMSxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDAsXG4gICAgICAgIHBvcHVsYXRpb246IDE0NSxcbiAgICAgICAgdGFyZ2V0SW1tdW5pdHk6IDgwLFxuICAgICAgICBpbml0aWFsSW1tdW5pdHk6IDEyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfcmlkZ2UnLFxuICAgICAgICBuYW1lOiAnSGlnaGxhbmQgUmlkZ2UnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdoaWdobGFuZCcsXG4gICAgICAgIG54OiAwLjQyLFxuICAgICAgICBueTogMC40OCxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDAsXG4gICAgICAgIHBvcHVsYXRpb246IDk1LFxuICAgICAgICB0YXJnZXRJbW11bml0eTogODAsXG4gICAgICAgIGluaXRpYWxJbW11bml0eTogOCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX2FscGluZScsXG4gICAgICAgIG5hbWU6ICdBbHBpbmUgUGFzcycsXG4gICAgICAgIHR5cGU6ICdjbGluaWMnLFxuICAgICAgICBiaW9tZTogJ2hpZ2hsYW5kJyxcbiAgICAgICAgbng6IDAuMzUsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogMCxcbiAgICAgICAgcG9wdWxhdGlvbjogOTAsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA4MCxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfc291dGhfcmVlZicsXG4gICAgICAgIG5hbWU6ICdTb3V0aCBSZWVmIENsaW5pYycsXG4gICAgICAgIHR5cGU6ICdjbGluaWMnLFxuICAgICAgICBiaW9tZTogJ2lzbGFuZCcsXG4gICAgICAgIG54OiAwLjY3LFxuICAgICAgICBueTogMC43NSxcbiAgICAgICAgaW5pdGlhbEJhdGNoZXM6IDAsXG4gICAgICAgIHBvcHVsYXRpb246IDgwLFxuICAgICAgICB0YXJnZXRJbW11bml0eTogNzgsXG4gICAgICAgIGluaXRpYWxJbW11bml0eTogNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpbmljX2F0b2xsJyxcbiAgICAgICAgbmFtZTogJ0NlbnRyYWwgQXRvbGwnLFxuICAgICAgICB0eXBlOiAnY2xpbmljJyxcbiAgICAgICAgYmlvbWU6ICdpc2xhbmQnLFxuICAgICAgICBueDogMC43OCxcbiAgICAgICAgbnk6IDAuNjIsXG4gICAgICAgIGluaXRpYWxCYXRjaGVzOiAwLFxuICAgICAgICBwb3B1bGF0aW9uOiAxMDUsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3OCxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGluaWNfY2F5JyxcbiAgICAgICAgbmFtZTogJ05vcnRoIENheSBTdGF0aW9uJyxcbiAgICAgICAgdHlwZTogJ2NsaW5pYycsXG4gICAgICAgIGJpb21lOiAnaXNsYW5kJyxcbiAgICAgICAgbng6IDAuODksXG4gICAgICAgIG55OiAwLjQzLFxuICAgICAgICBpbml0aWFsQmF0Y2hlczogMCxcbiAgICAgICAgcG9wdWxhdGlvbjogODUsXG4gICAgICAgIHRhcmdldEltbXVuaXR5OiA3OCxcbiAgICAgICAgaW5pdGlhbEltbXVuaXR5OiA0LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJvdXRlczogW1xuICAgICAgeyBpZDogJ2cxJywgZnJvbTogJ3BsYW50X2FscGhhJywgdG86ICdodWJfbm9ydGgnLCBtb2RlOiAnYWlyJywgdHJhbnNpdEhvdXJzOiA3LCBjb3N0OiAxMzUsIGJhY2tyb2FkSG91cnM6IDE0LCBjdXJ2ZU9mZnNldDogLTMwIH0sXG4gICAgICB7IGlkOiAnZzInLCBmcm9tOiAncGxhbnRfYWxwaGEnLCB0bzogJ2NsaW5pY19yaWRnZScsIG1vZGU6ICdyb2FkJywgdHJhbnNpdEhvdXJzOiAxMCwgY29zdDogNzUsIGhhc0N1c3RvbXM6IHRydWUsIGN1cnZlT2Zmc2V0OiAxNiB9LFxuICAgICAgeyBpZDogJ2czJywgZnJvbTogJ3BsYW50X3NvdXRoJywgdG86ICdjbGluaWNfYWxwaW5lJywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDguNSwgY29zdDogNjUsIGN1cnZlT2Zmc2V0OiAxOCB9LFxuICAgICAgeyBpZDogJ2c0JywgZnJvbTogJ3BsYW50X3NvdXRoJywgdG86ICdjbGluaWNfcmlkZ2UnLCBtb2RlOiAncm9hZCcsIHRyYW5zaXRIb3VyczogMTEsIGNvc3Q6IDc1LCBoYXNDdXN0b21zOiB0cnVlLCBjdXJ2ZU9mZnNldDogLTE4IH0sXG4gICAgICB7IGlkOiAnZzUnLCBmcm9tOiAnaHViX25vcnRoJywgdG86ICdjbGluaWNfbWV0cm9fbicsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDYsIGNvc3Q6IDEyMCwgYmFja3JvYWRIb3VyczogMTIsIGN1cnZlT2Zmc2V0OiAtMjUgfSxcbiAgICAgIHsgaWQ6ICdnNicsIGZyb206ICdodWJfbm9ydGgnLCB0bzogJ2h1Yl9oYXJib3InLCBtb2RlOiAnYWlyJywgdHJhbnNpdEhvdXJzOiA2LjUsIGNvc3Q6IDEyMCwgYmFja3JvYWRIb3VyczogMTMsIGN1cnZlT2Zmc2V0OiAyNCB9LFxuICAgICAgeyBpZDogJ2c3JywgZnJvbTogJ2h1Yl9ub3J0aCcsIHRvOiAnY2xpbmljX2NheScsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDEwLCBjb3N0OiAxODAsIGJhY2tyb2FkSG91cnM6IDE4LCBjdXJ2ZU9mZnNldDogLTQ4IH0sXG4gICAgICB7IGlkOiAnZzgnLCBmcm9tOiAnY2xpbmljX3JpZGdlJywgdG86ICdodWJfaGFyYm9yJywgbW9kZTogJ3JvYWQnLCB0cmFuc2l0SG91cnM6IDgsIGNvc3Q6IDY1LCBoYXNDdXN0b21zOiB0cnVlLCBjdXJ2ZU9mZnNldDogMTYgfSxcbiAgICAgIHsgaWQ6ICdnOScsIGZyb206ICdjbGluaWNfYWxwaW5lJywgdG86ICdjbGluaWNfc291dGhfcmVlZicsIG1vZGU6ICdzZWEnLCB0cmFuc2l0SG91cnM6IDEzLCBjb3N0OiA5NSwgY3VydmVPZmZzZXQ6IDMwIH0sXG4gICAgICB7IGlkOiAnZzEwJywgZnJvbTogJ2h1Yl9oYXJib3InLCB0bzogJ2NsaW5pY19zb3V0aF9yZWVmJywgbW9kZTogJ3NlYScsIHRyYW5zaXRIb3VyczogMTAsIGNvc3Q6IDgwLCBjdXJ2ZU9mZnNldDogLTE4IH0sXG4gICAgICB7IGlkOiAnZzExJywgZnJvbTogJ2h1Yl9oYXJib3InLCB0bzogJ2NsaW5pY19hdG9sbCcsIG1vZGU6ICdzZWEnLCB0cmFuc2l0SG91cnM6IDEwLjUsIGNvc3Q6IDg1LCBjdXJ2ZU9mZnNldDogMTggfSxcbiAgICAgIHsgaWQ6ICdnMTInLCBmcm9tOiAnaHViX2hhcmJvcicsIHRvOiAnY2xpbmljX2NheScsIG1vZGU6ICdhaXInLCB0cmFuc2l0SG91cnM6IDguNSwgY29zdDogMTYwLCBiYWNrcm9hZEhvdXJzOiAxNiwgY3VydmVPZmZzZXQ6IC0yNCB9LFxuICAgICAgeyBpZDogJ2cxMycsIGZyb206ICdjbGluaWNfYXRvbGwnLCB0bzogJ2NsaW5pY19jYXknLCBtb2RlOiAnc2VhJywgdHJhbnNpdEhvdXJzOiA4LjUsIGNvc3Q6IDY1LCBjdXJ2ZU9mZnNldDogMTggfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgQkFDS1JPQURfUkVST1VURV9DT1NULFxuICBDVVNUT01TX0VYUEVESVRFX0NPU1QsXG4gIElOVEVSQ0VQVF9DT1NULFxuICBSRUdJT05fUFJPVEVDVEVEX0JPTlVTLFxuICBSRVNVUFBMWV9CQVRDSF9DT1NULFxuICBTQ0VOQVJJT1MsXG4gIFNVUEVSQ09PTF9CT05VU19IT1VSUyxcbiAgU1VQRVJDT09MX0NPU1QsXG4gIFdPUkxEX0hFSUdIVCxcbiAgV09STERfV0lEVEgsXG59IGZyb20gJy4vc2NlbmFyaW9zJztcbmltcG9ydCB0eXBlIHtcbiAgQ3VzdG9tc0hvbGRTdGF0ZSxcbiAgQ3VzdG9tc1B1enpsZVBhaXIsXG4gIEdhbWVTY3JlZW4sXG4gIE1hcFJvdXRlQ29uZmlnLFxuICBOb2RlU3RhdGUsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTaGlwbWVudFN0YXRlLFxuICBTaW1FdmVudCxcbiAgU3Rvcm1TdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUm91dGVQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xufVxuXG5jb25zdCBDVVNUT01TX0NPREVfUE9PTDogQXJyYXk8eyBjb2RlOiBzdHJpbmc7IHN0YW1wOiBzdHJpbmcgfT4gPSBbXG4gIHsgY29kZTogJ0NSWU8tNzBDJywgc3RhbXA6ICdVTFRSQS1DT0xEIFNFQUwnIH0sXG4gIHsgY29kZTogJ1dITy1CNDInLCBzdGFtcDogJ0hVTUFOSVRBUklBTiBFWEVNUFQnIH0sXG4gIHsgY29kZTogJ0RSWS1JQ0UtOScsIHN0YW1wOiAnVEhFUk1BTCBMT0cgT0snIH0sXG4gIHsgY29kZTogJ1ZBQy04OFgnLCBzdGFtcDogJ0JJTy1TQUZFIE1BTklGRVNUJyB9LFxuICB7IGNvZGU6ICdDT0xELTEySycsIHN0YW1wOiAnUFJJT1JJVFkgVFJBTlNJVCcgfSxcbiAgeyBjb2RlOiAnTUVELTMwOScsIHN0YW1wOiAnQ0xJTklDIENPTlNJR05NRU5UJyB9LFxuXTtcblxuLyoqIFJlYWwgc2Vjb25kcyBwZXIgc2ltdWxhdGVkIGhvdXIgYXQgMXggc3BlZWQgKDEuMTVzID0gMWggLT4gYnJpc2ssIHJlYWRhYmxlKSAqL1xuZXhwb3J0IGNvbnN0IFJFQUxfU0VDX1BFUl9TSU1fSE9VUiA9IDEuMTU7XG5cbmV4cG9ydCBjbGFzcyBDb2xkQ2hhaW5TaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPHtcbiAgZXZlbnQ6IChldjogU2ltRXZlbnQpID0+IHZvaWQ7XG4gIGNoYW5nZWQ6ICgpID0+IHZvaWQ7XG59PiB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnID0gU0NFTkFSSU9TWzBdO1xuICBwdWJsaWMgbm9kZXM6IE1hcDxzdHJpbmcsIE5vZGVTdGF0ZT4gPSBuZXcgTWFwKCk7XG4gIHB1YmxpYyByb3V0ZXM6IE1hcDxzdHJpbmcsIE1hcFJvdXRlQ29uZmlnPiA9IG5ldyBNYXAoKTtcbiAgcHVibGljIHNoaXBtZW50czogU2hpcG1lbnRTdGF0ZVtdID0gW107XG4gIHB1YmxpYyBzdG9ybXM6IFN0b3JtU3RhdGVbXSA9IFtdO1xuICBwdWJsaWMgY3VzdG9tc0hvbGRzOiBNYXA8c3RyaW5nLCBDdXN0b21zSG9sZFN0YXRlPiA9IG5ldyBNYXAoKTtcblxuICBwdWJsaWMgZnVuZHMgPSAwO1xuICBwdWJsaWMgZWxhcHNlZEhvdXJzID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuICBwdWJsaWMgc3BlZWQ6IDEgfCAyID0gMTtcblxuICBwdWJsaWMgc2VsZWN0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgc2VsZWN0ZWRTaGlwbWVudElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgZGVsaXZlcmVkRG9zZXMgPSAwO1xuICBwdWJsaWMgc3BvaWxlZERvc2VzID0gMDtcbiAgcHVibGljIGRpc3BhdGNoZWRCYXRjaGVzID0gMDtcbiAgcHVibGljIGN1c3RvbXNDbGVhcmVkRnJlZSA9IDA7XG4gIHB1YmxpYyB2aWN0b3J5OiBib29sZWFuIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBnYW1lT3ZlclJlYXNvbiA9ICcnO1xuXG4gIHByaXZhdGUgbmV4dFNoaXBtZW50U2VxID0gMTtcbiAgcHJpdmF0ZSBuZXh0U3Rvcm1TZXEgPSAxO1xuICBwcml2YXRlIHN0b3JtQ29vbGRvd24gPSA3O1xuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMubG9hZFNjZW5hcmlvKFNDRU5BUklPU1swXS5pZCwgJ3RpdGxlJyk7XG4gIH1cblxuICBwcml2YXRlIHJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBEZXRlcm1pbmlzdGljIExDRyBmb3IgcmVwcm9kdWNpYmxlIHBsYXl0ZXN0aW5nXG4gICAgdGhpcy5ybmdTdGF0ZSA9ICh0aGlzLnJuZ1N0YXRlICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIHJldHVybiB0aGlzLnJuZ1N0YXRlIC8gNDI5NDk2NzI5NjtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkU2NlbmFyaW8oc2NlbmFyaW9JZDogc3RyaW5nLCB0YXJnZXRTY3JlZW46IEdhbWVTY3JlZW4gPSAncGxheWluZycpOiB2b2lkIHtcbiAgICBjb25zdCBmb3VuZCA9IFNDRU5BUklPUy5maW5kKChzKSA9PiBzLmlkID09PSBzY2VuYXJpb0lkKSA/PyBTQ0VOQVJJT1NbMF07XG4gICAgdGhpcy5zY2VuYXJpbyA9IGZvdW5kO1xuICAgIHRoaXMuc2NyZWVuID0gdGFyZ2V0U2NyZWVuO1xuICAgIHRoaXMubm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLnJvdXRlcy5jbGVhcigpO1xuICAgIHRoaXMuc2hpcG1lbnRzID0gW107XG4gICAgdGhpcy5zdG9ybXMgPSBbXTtcbiAgICB0aGlzLmN1c3RvbXNIb2xkcy5jbGVhcigpO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIGZvdW5kLm5vZGVzKSB7XG4gICAgICB0aGlzLm5vZGVzLnNldChuLmlkLCB7XG4gICAgICAgIC4uLm4sXG4gICAgICAgIGJhdGNoZXM6IG4uaW5pdGlhbEJhdGNoZXMsXG4gICAgICAgIGltbXVuaXR5OiBuLmluaXRpYWxJbW11bml0eSA/PyAwLFxuICAgICAgICBwcm90ZWN0ZWRBd2FyZGVkOiBmYWxzZSxcbiAgICAgICAgZG9zZXNSZWNlaXZlZDogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHIgb2YgZm91bmQucm91dGVzKSB7XG4gICAgICB0aGlzLnJvdXRlcy5zZXQoci5pZCwgeyAuLi5yIH0pO1xuICAgIH1cblxuICAgIHRoaXMuZnVuZHMgPSBmb3VuZC5zdGFydGluZ0Z1bmRzO1xuICAgIHRoaXMuZWxhcHNlZEhvdXJzID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3BlZWQgPSAxO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSB0YXJnZXRTY3JlZW4gPT09ICdwbGF5aW5nJyA/IGZvdW5kLm5vZGVzWzBdLmlkIDogbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkU2hpcG1lbnRJZCA9IG51bGw7XG5cbiAgICB0aGlzLmRlbGl2ZXJlZERvc2VzID0gMDtcbiAgICB0aGlzLnNwb2lsZWREb3NlcyA9IDA7XG4gICAgdGhpcy5kaXNwYXRjaGVkQmF0Y2hlcyA9IDA7XG4gICAgdGhpcy5jdXN0b21zQ2xlYXJlZEZyZWUgPSAwO1xuICAgIHRoaXMudmljdG9yeSA9IG51bGw7XG4gICAgdGhpcy5nYW1lT3ZlclJlYXNvbiA9ICcnO1xuICAgIHRoaXMubmV4dFNoaXBtZW50U2VxID0gMTtcbiAgICB0aGlzLm5leHRTdG9ybVNlcSA9IDE7XG4gICAgdGhpcy5zdG9ybUNvb2xkb3duID0gTWF0aC5tYXgoNS41LCBmb3VuZC5zdG9ybUludGVydmFsSG91cnMgKiAwLjY1KTtcbiAgICB0aGlzLnJuZ1N0YXRlID0gNDk3MDEgKyBzY2VuYXJpb0lkLmxlbmd0aCAqIDkxMTtcblxuICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGdldE5vZGVXb3JsZFBvcyhub2RlSWQ6IHN0cmluZyk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgbiA9IHRoaXMubm9kZXMuZ2V0KG5vZGVJZCk7XG4gICAgaWYgKCFuKSByZXR1cm4geyB4OiBXT1JMRF9XSURUSCAqIDAuNSwgeTogV09STERfSEVJR0hUICogMC41IH07XG4gICAgcmV0dXJuIHsgeDogbi5ueCAqIFdPUkxEX1dJRFRILCB5OiBuLm55ICogV09STERfSEVJR0hUIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0Um91dGVHZW9tZXRyeShcbiAgICByb3V0ZTogTWFwUm91dGVDb25maWcsXG4gICAgcmV2ZXJzZSA9IGZhbHNlXG4gICk6IHsgeDA6IG51bWJlcjsgeTA6IG51bWJlcjsgY3g6IG51bWJlcjsgY3k6IG51bWJlcjsgeDE6IG51bWJlcjsgeTE6IG51bWJlciB9IHtcbiAgICBjb25zdCBhID0gdGhpcy5nZXROb2RlV29ybGRQb3MocmV2ZXJzZSA/IHJvdXRlLnRvIDogcm91dGUuZnJvbSk7XG4gICAgY29uc3QgYiA9IHRoaXMuZ2V0Tm9kZVdvcmxkUG9zKHJldmVyc2UgPyByb3V0ZS5mcm9tIDogcm91dGUudG8pO1xuICAgIGNvbnN0IG14ID0gKGEueCArIGIueCkgKiAwLjU7XG4gICAgY29uc3QgbXkgPSAoYS55ICsgYi55KSAqIDAuNTtcbiAgICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgICBjb25zdCBkeSA9IGIueSAtIGEueTtcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICBjb25zdCBueCA9IC1keSAvIGxlbjtcbiAgICBjb25zdCBueSA9IGR4IC8gbGVuO1xuICAgIGNvbnN0IG9mZnNldCA9IChyb3V0ZS5jdXJ2ZU9mZnNldCA/PyAwKSAqIChyZXZlcnNlID8gLTEgOiAxKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDA6IGEueCxcbiAgICAgIHkwOiBhLnksXG4gICAgICBjeDogbXggKyBueCAqIG9mZnNldCxcbiAgICAgIGN5OiBteSArIG55ICogb2Zmc2V0LFxuICAgICAgeDE6IGIueCxcbiAgICAgIHkxOiBiLnksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzYW1wbGVSb3V0ZShyb3V0ZTogTWFwUm91dGVDb25maWcsIHQ6IG51bWJlciwgcmV2ZXJzZSA9IGZhbHNlKTogUm91dGVQb2ludCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Um91dGVHZW9tZXRyeShyb3V0ZSwgcmV2ZXJzZSk7XG4gICAgY29uc3QgdSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgICBjb25zdCBpbnYgPSAxIC0gdTtcbiAgICBjb25zdCB4ID0gaW52ICogaW52ICogZy54MCArIDIgKiBpbnYgKiB1ICogZy5jeCArIHUgKiB1ICogZy54MTtcbiAgICBjb25zdCB5ID0gaW52ICogaW52ICogZy55MCArIDIgKiBpbnYgKiB1ICogZy5jeSArIHUgKiB1ICogZy55MTtcbiAgICBjb25zdCB0eCA9IDIgKiBpbnYgKiAoZy5jeCAtIGcueDApICsgMiAqIHUgKiAoZy54MSAtIGcuY3gpO1xuICAgIGNvbnN0IHR5ID0gMiAqIGludiAqIChnLmN5IC0gZy55MCkgKyAyICogdSAqIChnLnkxIC0gZy5jeSk7XG4gICAgcmV0dXJuIHsgeCwgeSwgYW5nbGU6IE1hdGguYXRhbjIodHksIHR4KSB9O1xuICB9XG5cbiAgcHVibGljIGdldFNoaXBtZW50UG9zaXRpb24oczogU2hpcG1lbnRTdGF0ZSk6IFJvdXRlUG9pbnQge1xuICAgIGNvbnN0IHIgPSB0aGlzLnJvdXRlcy5nZXQocy5yb3V0ZUlkKTtcbiAgICBpZiAoIXIpIHJldHVybiB7IHg6IFdPUkxEX1dJRFRIICogMC41LCB5OiBXT1JMRF9IRUlHSFQgKiAwLjUsIGFuZ2xlOiAwIH07XG4gICAgY29uc3QgcmV2ZXJzZSA9IHIuZnJvbSAhPT0gcy5mcm9tSWQ7XG4gICAgcmV0dXJuIHRoaXMuc2FtcGxlUm91dGUociwgcy5wcm9ncmVzcywgcmV2ZXJzZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0T3V0Ym91bmRSb3V0ZXMobm9kZUlkOiBzdHJpbmcpOiBBcnJheTx7IHJvdXRlOiBNYXBSb3V0ZUNvbmZpZzsgZGVzdDogTm9kZVN0YXRlIH0+IHtcbiAgICBjb25zdCByZXN1bHQ6IEFycmF5PHsgcm91dGU6IE1hcFJvdXRlQ29uZmlnOyBkZXN0OiBOb2RlU3RhdGUgfT4gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yb3V0ZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChyLmZyb20gPT09IG5vZGVJZCkge1xuICAgICAgICBjb25zdCBkZXN0ID0gdGhpcy5ub2Rlcy5nZXQoci50byk7XG4gICAgICAgIGlmIChkZXN0KSByZXN1bHQucHVzaCh7IHJvdXRlOiByLCBkZXN0IH0pO1xuICAgICAgfSBlbHNlIGlmIChyLnRvID09PSBub2RlSWQpIHtcbiAgICAgICAgY29uc3QgZGVzdCA9IHRoaXMubm9kZXMuZ2V0KHIuZnJvbSk7XG4gICAgICAgIGlmIChkZXN0KSByZXN1bHQucHVzaCh7IHJvdXRlOiByLCBkZXN0IH0pO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gcmVzdWx0O1xuICB9XG5cbiAgcHVibGljIGlzUm91dGVTdG9ybWVkKHJvdXRlSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnN0b3Jtcy5zb21lKChzdCkgPT4gc3Qucm91dGVJZCA9PT0gcm91dGVJZCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Tm9kZShub2RlSWQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbm9kZUlkO1xuICAgIGlmIChub2RlSWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTaGlwbWVudElkID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U2hpcG1lbnQoc2hpcG1lbnRJZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRTaGlwbWVudElkID0gc2hpcG1lbnRJZDtcbiAgICBpZiAoc2hpcG1lbnRJZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGRpc3BhdGNoKGZyb21JZDogc3RyaW5nLCByb3V0ZUlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMubm9kZXMuZ2V0KGZyb21JZCk7XG4gICAgY29uc3Qgcm91dGUgPSB0aGlzLnJvdXRlcy5nZXQocm91dGVJZCk7XG4gICAgaWYgKCFvcmlnaW4gfHwgIXJvdXRlKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKG9yaWdpbi5iYXRjaGVzIDw9IDApIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5mdW5kcyA8IHJvdXRlLmNvc3QpIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHRvSWQgPSByb3V0ZS5mcm9tID09PSBmcm9tSWQgPyByb3V0ZS50byA6IHJvdXRlLnRvID09PSBmcm9tSWQgPyByb3V0ZS5mcm9tIDogbnVsbDtcbiAgICBpZiAoIXRvSWQpIHJldHVybiBmYWxzZTtcblxuICAgIG9yaWdpbi5iYXRjaGVzIC09IDE7XG4gICAgdGhpcy5mdW5kcyAtPSByb3V0ZS5jb3N0O1xuICAgIHRoaXMuZGlzcGF0Y2hlZEJhdGNoZXMgKz0gMTtcblxuICAgIGNvbnN0IHNoaXBtZW50OiBTaGlwbWVudFN0YXRlID0ge1xuICAgICAgaWQ6IGBTSFAtJHt0aGlzLm5leHRTaGlwbWVudFNlcSsrfWAsXG4gICAgICByb3V0ZUlkOiByb3V0ZS5pZCxcbiAgICAgIGZyb21JZCxcbiAgICAgIHRvSWQsXG4gICAgICBtb2RlOiByb3V0ZS5tb2RlLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICB0cmFuc2l0SG91cnM6IHJvdXRlLnRyYW5zaXRIb3VycyxcbiAgICAgIHRoZXJtYWxIb3Vyc0xlZnQ6IHRoaXMuc2NlbmFyaW8uYmF0Y2hUaGVybWFsSG91cnMsXG4gICAgICB0aGVybWFsTWF4SG91cnM6IHRoaXMuc2NlbmFyaW8uYmF0Y2hUaGVybWFsSG91cnMsXG4gICAgICBkb3NlczogdGhpcy5zY2VuYXJpby5iYXRjaERvc2VzLFxuICAgICAgc3RhdHVzOiAnbW92aW5nJyxcbiAgICAgIHJlcm91dGVkQnlSb2FkOiBmYWxzZSxcbiAgICAgIGN1c3RvbXNDaGVja2VkOiBmYWxzZSxcbiAgICAgIHdhcm5pbmdQbGF5ZWQ6IGZhbHNlLFxuICAgICAgd2FpdGluZ1N0b3JtOiBmYWxzZSxcbiAgICB9O1xuXG4gICAgdGhpcy5zaGlwbWVudHMucHVzaChzaGlwbWVudCk7XG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXROb2RlV29ybGRQb3MoZnJvbUlkKTtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5ub2Rlcy5nZXQodG9JZCk7XG4gICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgIHR5cGU6ICdkaXNwYXRjaCcsXG4gICAgICBtZXNzYWdlOiBgRGlzcGF0Y2hlZCAke3JvdXRlLm1vZGUudG9VcHBlckNhc2UoKX0gYmF0Y2ggdG8gJHtkZXN0Py5uYW1lID8/IHRvSWR9YCxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBzaGlwbWVudElkOiBzaGlwbWVudC5pZCxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBidXlSZXN1cHBseUJhdGNoKHBsYW50SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMubm9kZXMuZ2V0KHBsYW50SWQpO1xuICAgIGlmICghbm9kZSB8fCBub2RlLnR5cGUgIT09ICdwbGFudCcpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5mdW5kcyA8IFJFU1VQUExZX0JBVENIX0NPU1QpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmZ1bmRzIC09IFJFU1VQUExZX0JBVENIX0NPU1Q7XG4gICAgbm9kZS5iYXRjaGVzICs9IDE7XG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXROb2RlV29ybGRQb3MocGxhbnRJZCk7XG4gICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgIHR5cGU6ICdyZXN1cHBseScsXG4gICAgICBtZXNzYWdlOiBgKzEgRnJlc2ggQmF0Y2ggYXQgJHtub2RlLm5hbWV9YCxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBub2RlSWQ6IHBsYW50SWQsXG4gICAgICBwb3NpdGl2ZTogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzdXBlcmNvb2xTaGlwbWVudChzaGlwbWVudElkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50cy5maW5kKChzaCkgPT4gc2guaWQgPT09IHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCB0aGlzLmZ1bmRzIDwgU1VQRVJDT09MX0NPU1QpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmZ1bmRzIC09IFNVUEVSQ09PTF9DT1NUO1xuICAgIHMudGhlcm1hbEhvdXJzTGVmdCA9IE1hdGgubWluKHMudGhlcm1hbE1heEhvdXJzLCBzLnRoZXJtYWxIb3Vyc0xlZnQgKyBTVVBFUkNPT0xfQk9OVVNfSE9VUlMpO1xuICAgIHMud2FybmluZ1BsYXllZCA9IGZhbHNlO1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0U2hpcG1lbnRQb3NpdGlvbihzKTtcbiAgICB0aGlzLmVtaXQoJ2V2ZW50Jywge1xuICAgICAgdHlwZTogJ3N1cGVyY29vbCcsXG4gICAgICBtZXNzYWdlOiBgU3VwZXJjb29sZWQhICske1NVUEVSQ09PTF9CT05VU19IT1VSU31oIERyeS1JY2VgLFxuICAgICAgeDogcG9zLngsXG4gICAgICB5OiBwb3MueSxcbiAgICAgIHNoaXBtZW50SWQ6IHMuaWQsXG4gICAgICBwb3NpdGl2ZTogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBpbnRlcmNlcHRTaGlwbWVudChzaGlwbWVudElkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuc2hpcG1lbnRzLmZpbmRJbmRleCgoc2gpID0+IHNoLmlkID09PSBzaGlwbWVudElkKTtcbiAgICBpZiAoaWR4ID09PSAtMSB8fCB0aGlzLmZ1bmRzIDwgSU5URVJDRVBUX0NPU1QpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBzID0gdGhpcy5zaGlwbWVudHNbaWR4XTtcbiAgICB0aGlzLmZ1bmRzIC09IElOVEVSQ0VQVF9DT1NUO1xuXG4gICAgLy8gRmluZCBuZWFyZXN0IGh1YiBvciBwbGFudCB0byBzYWx2YWdlIGhhbGYgZG9zZXMgKGFzIDEgaGFsZi1jcmVkaXQgb3IgMSByZS1jaGlsbGVkIGJhdGNoIGlmID49IDUwIGRvc2VzKVxuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0U2hpcG1lbnRQb3NpdGlvbihzKTtcbiAgICBsZXQgbmVhcmVzdDogTm9kZVN0YXRlIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChuLnR5cGUgPT09ICdodWInIHx8IG4udHlwZSA9PT0gJ3BsYW50Jykge1xuICAgICAgICBjb25zdCBucCA9IHRoaXMuZ2V0Tm9kZVdvcmxkUG9zKG4uaWQpO1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChucC54IC0gcG9zLngsIG5wLnkgLSBwb3MueSk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgbmVhcmVzdCA9IG47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzYWx2YWdlZERvc2VzID0gTWF0aC5yb3VuZChzLmRvc2VzICogMC41KTtcbiAgICBjb25zdCBsb3N0RG9zZXMgPSBzLmRvc2VzIC0gc2FsdmFnZWREb3NlcztcbiAgICB0aGlzLnNwb2lsZWREb3NlcyArPSBsb3N0RG9zZXM7XG5cbiAgICAvLyBDcmVkaXQgc2FsdmFnZWQgZG9zZXMgZGlyZWN0bHkgdG8gbmVhcmVzdCBodWIgYXMgYSBzYWx2YWdlZCBiYXRjaCAoaWYgbmVhcmVzdCBleGlzdHMpXG4gICAgaWYgKG5lYXJlc3QpIHtcbiAgICAgIG5lYXJlc3QuYmF0Y2hlcyArPSAxO1xuICAgIH1cblxuICAgIHRoaXMuY3VzdG9tc0hvbGRzLmRlbGV0ZShzLmlkKTtcbiAgICB0aGlzLnNoaXBtZW50cy5zcGxpY2UoaWR4LCAxKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZFNoaXBtZW50SWQgPT09IHMuaWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTaGlwbWVudElkID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2V2ZW50Jywge1xuICAgICAgdHlwZTogJ2ludGVyY2VwdCcsXG4gICAgICBtZXNzYWdlOiBgSW50ZXJjZXB0ZWQhIFNhbHZhZ2VkIDUwJSBhdCAke25lYXJlc3Q/Lm5hbWUgPz8gJ0h1Yid9YCxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBwb3NpdGl2ZTogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmNoZWNrRW5kU3RhdGUoKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXNvbHZlU3Rvcm1XYWl0KHNoaXBtZW50SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50cy5maW5kKChzaCkgPT4gc2guaWQgPT09IHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCBzLnN0YXR1cyAhPT0gJ2dyb3VuZGVkX3N0b3JtJykgcmV0dXJuIGZhbHNlO1xuICAgIHMud2FpdGluZ1N0b3JtID0gdHJ1ZTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXNvbHZlU3Rvcm1SZXJvdXRlKHNoaXBtZW50SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50cy5maW5kKChzaCkgPT4gc2guaWQgPT09IHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCBzLnN0YXR1cyAhPT0gJ2dyb3VuZGVkX3N0b3JtJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmZ1bmRzIDwgQkFDS1JPQURfUkVST1VURV9DT1NUKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgcm91dGUgPSB0aGlzLnJvdXRlcy5nZXQocy5yb3V0ZUlkKTtcbiAgICBpZiAoIXJvdXRlKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmZ1bmRzIC09IEJBQ0tST0FEX1JFUk9VVEVfQ09TVDtcbiAgICBzLm1vZGUgPSAncm9hZCc7XG4gICAgcy5yZXJvdXRlZEJ5Um9hZCA9IHRydWU7XG4gICAgcy5zdGF0dXMgPSAnbW92aW5nJztcbiAgICBzLndhaXRpbmdTdG9ybSA9IGZhbHNlO1xuICAgIHMudHJhbnNpdEhvdXJzID0gcm91dGUuYmFja3JvYWRIb3VycyA/PyBNYXRoLnJvdW5kKHJvdXRlLnRyYW5zaXRIb3VycyAqIDEuOSk7XG5cbiAgICBjb25zdCBwb3MgPSB0aGlzLmdldFNoaXBtZW50UG9zaXRpb24ocyk7XG4gICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgIHR5cGU6ICdzdG9ybV9yZXJvdXRlJyxcbiAgICAgIG1lc3NhZ2U6ICdSZXJvdXRlZCB0byBTb2xhci1GcmlkZ2UgVHJ1Y2shJyxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBzaGlwbWVudElkOiBzLmlkLFxuICAgICAgcG9zaXRpdmU6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2VkJyk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVzb2x2ZUN1c3RvbXNFeHBlZGl0ZShzaGlwbWVudElkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBzID0gdGhpcy5zaGlwbWVudHMuZmluZCgoc2gpID0+IHNoLmlkID09PSBzaGlwbWVudElkKTtcbiAgICBjb25zdCBob2xkID0gdGhpcy5jdXN0b21zSG9sZHMuZ2V0KHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCAhaG9sZCB8fCBzLnN0YXR1cyAhPT0gJ2hlbGRfY3VzdG9tcycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5mdW5kcyA8IGhvbGQuZXhwZWRpdGVDb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmZ1bmRzIC09IGhvbGQuZXhwZWRpdGVDb3N0O1xuICAgIHMuc3RhdHVzID0gJ21vdmluZyc7XG4gICAgdGhpcy5jdXN0b21zSG9sZHMuZGVsZXRlKHNoaXBtZW50SWQpO1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0U2hpcG1lbnRQb3NpdGlvbihzKTtcbiAgICB0aGlzLmVtaXQoJ2V2ZW50Jywge1xuICAgICAgdHlwZTogJ2N1c3RvbXNfY2xlYXInLFxuICAgICAgbWVzc2FnZTogJ0N1c3RvbXMgRXhwZWRpdGVkIScsXG4gICAgICB4OiBwb3MueCxcbiAgICAgIHk6IHBvcy55LFxuICAgICAgc2hpcG1lbnRJZDogcy5pZCxcbiAgICAgIHBvc2l0aXZlOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVDdXN0b21zUHV6emxlKHNoaXBtZW50SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50cy5maW5kKChzaCkgPT4gc2guaWQgPT09IHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCBzLnN0YXR1cyAhPT0gJ2hlbGRfY3VzdG9tcycpIHJldHVybiBmYWxzZTtcblxuICAgIHMuc3RhdHVzID0gJ21vdmluZyc7XG4gICAgdGhpcy5jdXN0b21zSG9sZHMuZGVsZXRlKHNoaXBtZW50SWQpO1xuICAgIHRoaXMuY3VzdG9tc0NsZWFyZWRGcmVlICs9IDE7XG4gICAgdGhpcy5mdW5kcyArPSA0NTsgLy8gQ29tcGxpYW5jZSBlZmZpY2llbmN5IGdyYW50XG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXRTaGlwbWVudFBvc2l0aW9uKHMpO1xuICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICB0eXBlOiAnY3VzdG9tc19jbGVhcicsXG4gICAgICBtZXNzYWdlOiAnTWFuaWZlc3QgVmVyaWZpZWQhICskNDUgQm9udXMnLFxuICAgICAgeDogcG9zLngsXG4gICAgICB5OiBwb3MueSxcbiAgICAgIHNoaXBtZW50SWQ6IHMuaWQsXG4gICAgICBwb3NpdGl2ZTogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXNvbHZlQ3VzdG9tc1NuZWFrKHNoaXBtZW50SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50cy5maW5kKChzaCkgPT4gc2guaWQgPT09IHNoaXBtZW50SWQpO1xuICAgIGlmICghcyB8fCBzLnN0YXR1cyAhPT0gJ2hlbGRfY3VzdG9tcycpIHJldHVybiBmYWxzZTtcblxuICAgIHMuc3RhdHVzID0gJ21vdmluZyc7XG4gICAgdGhpcy5jdXN0b21zSG9sZHMuZGVsZXRlKHNoaXBtZW50SWQpO1xuICAgIC8vIFVubW9uaXRvcmVkIHRyYWlsOiBzbG93ZXIgKyAyMCUgZG9zZSBhdHRyaXRpb25cbiAgICBjb25zdCBsb3N0ID0gTWF0aC5yb3VuZChzLmRvc2VzICogMC4yKTtcbiAgICBzLmRvc2VzID0gTWF0aC5tYXgoMjAsIHMuZG9zZXMgLSBsb3N0KTtcbiAgICB0aGlzLnNwb2lsZWREb3NlcyArPSBsb3N0O1xuICAgIHMudGhlcm1hbEhvdXJzTGVmdCA9IE1hdGgubWF4KDAuNSwgcy50aGVybWFsSG91cnNMZWZ0IC0gMi4wKTtcblxuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0U2hpcG1lbnRQb3NpdGlvbihzKTtcbiAgICB0aGlzLmVtaXQoJ2V2ZW50Jywge1xuICAgICAgdHlwZTogJ2N1c3RvbXNfY2xlYXInLFxuICAgICAgbWVzc2FnZTogYEJ5cGFzc2VkIHZpYSBUcmFpbCAoLSR7bG9zdH0gZG9zZXMpYCxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBzaGlwbWVudElkOiBzLmlkLFxuICAgICAgcG9zaXRpdmU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHN0ZXAocmVhbERlbHRhU2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBzaW1EZWx0YUhvdXJzID0gKHJlYWxEZWx0YVNlY29uZHMgLyBSRUFMX1NFQ19QRVJfU0lNX0hPVVIpICogdGhpcy5zcGVlZDtcbiAgICBpZiAoc2ltRGVsdGFIb3VycyA8PSAwKSByZXR1cm47XG5cbiAgICB0aGlzLmVsYXBzZWRIb3VycyArPSBzaW1EZWx0YUhvdXJzO1xuICAgIHRoaXMudXBkYXRlU3Rvcm1zKHNpbURlbHRhSG91cnMpO1xuICAgIHRoaXMudXBkYXRlU2hpcG1lbnRzKHNpbURlbHRhSG91cnMpO1xuICAgIHRoaXMuY2hlY2tFbmRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdG9ybXMoZHRIb3VyczogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gRGVjYXkgZXhpc3Rpbmcgc3Rvcm1zXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3Rvcm1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3Rvcm1zW2ldO1xuICAgICAgc3QucmVtYWluaW5nSG91cnMgLT0gZHRIb3VycztcbiAgICAgIGlmIChzdC5yZW1haW5pbmdIb3VycyA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Rvcm1zLnNwbGljZShpLCAxKTtcbiAgICAgICAgLy8gUmVsZWFzZSBhbnkgc2hpcG1lbnRzIGdyb3VuZGVkIG9uIHRoaXMgcm91dGVcbiAgICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2hpcG1lbnRzKSB7XG4gICAgICAgICAgaWYgKHMucm91dGVJZCA9PT0gc3Qucm91dGVJZCAmJiBzLnN0YXR1cyA9PT0gJ2dyb3VuZGVkX3N0b3JtJykge1xuICAgICAgICAgICAgcy5zdGF0dXMgPSAnbW92aW5nJztcbiAgICAgICAgICAgIHMud2FpdGluZ1N0b3JtID0gZmFsc2U7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIG5ldyBzdG9ybSBvbiBhbiBhaXIgcm91dGUgcGVyaW9kaWNhbGx5XG4gICAgdGhpcy5zdG9ybUNvb2xkb3duIC09IGR0SG91cnM7XG4gICAgaWYgKHRoaXMuc3Rvcm1Db29sZG93biA8PSAwICYmIHRoaXMuc3Rvcm1zLmxlbmd0aCA8IDIpIHtcbiAgICAgIHRoaXMuc3Rvcm1Db29sZG93biA9IHRoaXMuc2NlbmFyaW8uc3Rvcm1JbnRlcnZhbEhvdXJzICogKDAuODUgKyB0aGlzLnJhbmQoKSAqIDAuMzUpO1xuICAgICAgY29uc3QgYWlyUm91dGVzID0gQXJyYXkuZnJvbSh0aGlzLnJvdXRlcy52YWx1ZXMoKSkuZmlsdGVyKFxuICAgICAgICAocikgPT4gci5tb2RlID09PSAnYWlyJyAmJiAhdGhpcy5pc1JvdXRlU3Rvcm1lZChyLmlkKVxuICAgICAgKTtcbiAgICAgIGlmIChhaXJSb3V0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBhaXJSb3V0ZXNbTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIGFpclJvdXRlcy5sZW5ndGgpXTtcbiAgICAgICAgY29uc3QgbWlkID0gdGhpcy5zYW1wbGVSb3V0ZShjaG9zZW4sIDAuNSwgZmFsc2UpO1xuICAgICAgICBjb25zdCBkdXJhdGlvbiA9IDUuNSArIHRoaXMucmFuZCgpICogMy41O1xuICAgICAgICB0aGlzLnN0b3Jtcy5wdXNoKHtcbiAgICAgICAgICBpZDogYFNUTS0ke3RoaXMubmV4dFN0b3JtU2VxKyt9YCxcbiAgICAgICAgICByb3V0ZUlkOiBjaG9zZW4uaWQsXG4gICAgICAgICAgeDogbWlkLngsXG4gICAgICAgICAgeTogbWlkLnksXG4gICAgICAgICAgcmVtYWluaW5nSG91cnM6IGR1cmF0aW9uLFxuICAgICAgICAgIG1heEhvdXJzOiBkdXJhdGlvbixcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgdHlwZTogJ3N0b3JtX3NwYXduJyxcbiAgICAgICAgICBtZXNzYWdlOiAnU3Rvcm0gRnJvbnQgRGV0ZWN0ZWQgb24gQWlyIENvcnJpZG9yIScsXG4gICAgICAgICAgeDogbWlkLngsXG4gICAgICAgICAgeTogbWlkLnksXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNoaXBtZW50cyhkdEhvdXJzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zaGlwbWVudHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNoaXBtZW50c1tpXTtcbiAgICAgIGNvbnN0IHJvdXRlID0gdGhpcy5yb3V0ZXMuZ2V0KHMucm91dGVJZCk7XG4gICAgICBpZiAoIXJvdXRlKSBjb250aW51ZTtcblxuICAgICAgLy8gVGhlcm1hbCB0aW1lciBhbHdheXMgdGlja3MgKHNsaWdodGx5IGZhc3RlciB3aGVuIGdyb3VuZGVkIGluIHN0b3JtKVxuICAgICAgY29uc3QgZGVjYXlNdWx0aXBsaWVyID0gcy5zdGF0dXMgPT09ICdncm91bmRlZF9zdG9ybScgPyAxLjI1IDogMS4wO1xuICAgICAgcy50aGVybWFsSG91cnNMZWZ0IC09IGR0SG91cnMgKiBkZWNheU11bHRpcGxpZXI7XG5cbiAgICAgIC8vIExvdyB0aGVybWFsIHdhcm5pbmcgYXQgPD0gNWhcbiAgICAgIGlmICghcy53YXJuaW5nUGxheWVkICYmIHMudGhlcm1hbEhvdXJzTGVmdCA8PSA1LjAgJiYgcy50aGVybWFsSG91cnNMZWZ0ID4gMCkge1xuICAgICAgICBzLndhcm5pbmdQbGF5ZWQgPSB0cnVlO1xuICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmdldFNoaXBtZW50UG9zaXRpb24ocyk7XG4gICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgdHlwZTogJ3RoZXJtYWxfd2FybmluZycsXG4gICAgICAgICAgbWVzc2FnZTogYENSSVRJQ0FMIFRFTVA6ICR7cy5pZH0gKCR7cy50aGVybWFsSG91cnNMZWZ0LnRvRml4ZWQoMSl9aCBsZWZ0KWAsXG4gICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgeTogcG9zLnksXG4gICAgICAgICAgc2hpcG1lbnRJZDogcy5pZCxcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNwb2lsZWQhXG4gICAgICBpZiAocy50aGVybWFsSG91cnNMZWZ0IDw9IDApIHtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRTaGlwbWVudFBvc2l0aW9uKHMpO1xuICAgICAgICB0aGlzLnNwb2lsZWREb3NlcyArPSBzLmRvc2VzO1xuICAgICAgICB0aGlzLmN1c3RvbXNIb2xkcy5kZWxldGUocy5pZCk7XG4gICAgICAgIHRoaXMuc2hpcG1lbnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRTaGlwbWVudElkID09PSBzLmlkKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFNoaXBtZW50SWQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgdHlwZTogJ3Nwb2lsJyxcbiAgICAgICAgICBtZXNzYWdlOiBgU1BPSUxFRCEgLSR7cy5kb3Nlc30gRG9zZXMgTG9zdGAsXG4gICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgeTogcG9zLnksXG4gICAgICAgICAgcG9zaXRpdmU6IGZhbHNlLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5lbWl0KCdjaGFuZ2VkJyk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBzdG9ybSBncm91bmRpbmcgb24gYWlyIHJvdXRlc1xuICAgICAgaWYgKHMuc3RhdHVzID09PSAnbW92aW5nJyAmJiBzLm1vZGUgPT09ICdhaXInICYmICFzLnJlcm91dGVkQnlSb2FkICYmIHRoaXMuaXNSb3V0ZVN0b3JtZWQocy5yb3V0ZUlkKSkge1xuICAgICAgICBpZiAocy5wcm9ncmVzcyA+PSAwLjIgJiYgcy5wcm9ncmVzcyA8PSAwLjgyKSB7XG4gICAgICAgICAgcy5zdGF0dXMgPSAnZ3JvdW5kZWRfc3Rvcm0nO1xuICAgICAgICAgIHMud2FpdGluZ1N0b3JtID0gZmFsc2U7XG4gICAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRTaGlwbWVudFBvc2l0aW9uKHMpO1xuICAgICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgICB0eXBlOiAnc3Rvcm1fZ3JvdW5kJyxcbiAgICAgICAgICAgIG1lc3NhZ2U6IGBGbGlnaHQgJHtzLmlkfSBHcm91bmRlZCBieSBTdG9ybSFgLFxuICAgICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgICAgIHNoaXBtZW50SWQ6IHMuaWQsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0KCdjaGFuZ2VkJyk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHMuc3RhdHVzICE9PSAnbW92aW5nJykge1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQWR2YW5jZSBhbG9uZyByb3V0ZVxuICAgICAgcy5wcm9ncmVzcyArPSBkdEhvdXJzIC8gcy50cmFuc2l0SG91cnM7XG5cbiAgICAgIC8vIENoZWNrIGN1c3RvbXMgY2hlY2twb2ludCBhdCBtaWRwb2ludFxuICAgICAgaWYgKHJvdXRlLmhhc0N1c3RvbXMgJiYgIXMuY3VzdG9tc0NoZWNrZWQgJiYgcy5wcm9ncmVzcyA+PSAwLjUpIHtcbiAgICAgICAgcy5jdXN0b21zQ2hlY2tlZCA9IHRydWU7XG4gICAgICAgIGlmICh0aGlzLnJhbmQoKSA8PSB0aGlzLnNjZW5hcmlvLmN1c3RvbXNDaGFuY2UpIHtcbiAgICAgICAgICBzLnN0YXR1cyA9ICdoZWxkX2N1c3RvbXMnO1xuICAgICAgICAgIGNvbnN0IGRlc3QgPSB0aGlzLm5vZGVzLmdldChzLnRvSWQpO1xuICAgICAgICAgIGNvbnN0IGhvbGQgPSB0aGlzLmNyZWF0ZUN1c3RvbXNIb2xkKHMuaWQsIGAke2Rlc3Q/Lm5hbWUgPz8gJ0JvcmRlcid9IENoZWNrcG9pbnRgKTtcbiAgICAgICAgICB0aGlzLmN1c3RvbXNIb2xkcy5zZXQocy5pZCwgaG9sZCk7XG4gICAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRTaGlwbWVudFBvc2l0aW9uKHMpO1xuICAgICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgICB0eXBlOiAnY3VzdG9tc19ob2xkJyxcbiAgICAgICAgICAgIG1lc3NhZ2U6IGBDdXN0b21zIEhvbGQ6ICR7cy5pZH0gbmVlZHMgY2xlYXJhbmNlYCxcbiAgICAgICAgICAgIHg6IHBvcy54LFxuICAgICAgICAgICAgeTogcG9zLnksXG4gICAgICAgICAgICBzaGlwbWVudElkOiBzLmlkLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMuZW1pdCgnY2hhbmdlZCcpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEFycml2YWwhXG4gICAgICBpZiAocy5wcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgdGhpcy5oYW5kbGVBcnJpdmFsKHMpO1xuICAgICAgICB0aGlzLnNoaXBtZW50cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkU2hpcG1lbnRJZCA9PT0gcy5pZCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRTaGlwbWVudElkID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUN1c3RvbXNIb2xkKHNoaXBtZW50SWQ6IHN0cmluZywgY2hlY2twb2ludE5hbWU6IHN0cmluZyk6IEN1c3RvbXNIb2xkU3RhdGUge1xuICAgIGNvbnN0IHBvb2wgPSBbLi4uQ1VTVE9NU19DT0RFX1BPT0xdO1xuICAgIGNvbnN0IHBhaXJzOiBDdXN0b21zUHV6emxlUGFpcltdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzICYmIHBvb2wubGVuZ3RoID4gMDsgaSsrKSB7XG4gICAgICBjb25zdCBwaWNrID0gTWF0aC5mbG9vcih0aGlzLnJhbmQoKSAqIHBvb2wubGVuZ3RoKTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBwb29sLnNwbGljZShwaWNrLCAxKVswXTtcbiAgICAgIHBhaXJzLnB1c2goe1xuICAgICAgICBpZDogYHAke2l9YCxcbiAgICAgICAgY29kZTogaXRlbS5jb2RlLFxuICAgICAgICBzdGFtcDogaXRlbS5zdGFtcCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc2hpcG1lbnRJZCxcbiAgICAgIGNoZWNrcG9pbnROYW1lLFxuICAgICAgZXhwZWRpdGVDb3N0OiBDVVNUT01TX0VYUEVESVRFX0NPU1QsXG4gICAgICBwYWlycyxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVBcnJpdmFsKHM6IFNoaXBtZW50U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5ub2Rlcy5nZXQocy50b0lkKTtcbiAgICBpZiAoIWRlc3QpIHJldHVybjtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmdldE5vZGVXb3JsZFBvcyhkZXN0LmlkKTtcblxuICAgIGlmIChkZXN0LnR5cGUgPT09ICdjbGluaWMnKSB7XG4gICAgICAvLyBDb252ZXJ0IGRvc2VzIGludG8gaW1tdW5pdHkgcGVyY2VudGFnZSBnYWluIGJhc2VkIG9uIHBvcHVsYXRpb25cbiAgICAgIGNvbnN0IGdhaW4gPSBNYXRoLm1pbigxMDAgLSBkZXN0LmltbXVuaXR5LCBNYXRoLnJvdW5kKChzLmRvc2VzIC8gTWF0aC5tYXgoNDAsIGRlc3QucG9wdWxhdGlvbikpICogNDYpKTtcbiAgICAgIGRlc3QuaW1tdW5pdHkgPSBNYXRoLm1pbigxMDAsIGRlc3QuaW1tdW5pdHkgKyBNYXRoLm1heCg4LCBnYWluKSk7XG4gICAgICBkZXN0LmRvc2VzUmVjZWl2ZWQgKz0gcy5kb3NlcztcbiAgICAgIHRoaXMuZGVsaXZlcmVkRG9zZXMgKz0gcy5kb3NlcztcbiAgICAgIHRoaXMuZnVuZHMgKz0gNzA7IC8vIERlbGl2ZXJ5IG9wZXJhdGlvbmFsIHJlaW1idXJzZW1lbnRcblxuICAgICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgICAgdHlwZTogJ2Fycml2ZV9jbGluaWMnLFxuICAgICAgICBtZXNzYWdlOiBgKyR7TWF0aC5tYXgoOCwgZ2Fpbil9JSBJbW11bml0eSBhdCAke2Rlc3QubmFtZX1gLFxuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIG5vZGVJZDogZGVzdC5pZCxcbiAgICAgICAgcG9zaXRpdmU6IHRydWUsXG4gICAgICB9KTtcblxuICAgICAgaWYgKCFkZXN0LnByb3RlY3RlZEF3YXJkZWQgJiYgZGVzdC5pbW11bml0eSA+PSBkZXN0LnRhcmdldEltbXVuaXR5KSB7XG4gICAgICAgIGRlc3QucHJvdGVjdGVkQXdhcmRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZnVuZHMgKz0gUkVHSU9OX1BST1RFQ1RFRF9CT05VUztcbiAgICAgICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgICAgICB0eXBlOiAncmVnaW9uX3Byb3RlY3RlZCcsXG4gICAgICAgICAgbWVzc2FnZTogYCR7ZGVzdC5uYW1lfSBIRVJEIElNTVVOSVRZISArJCR7UkVHSU9OX1BST1RFQ1RFRF9CT05VU31gLFxuICAgICAgICAgIHg6IHBvcy54LFxuICAgICAgICAgIHk6IHBvcy55IC0gMjQsXG4gICAgICAgICAgbm9kZUlkOiBkZXN0LmlkLFxuICAgICAgICAgIHBvc2l0aXZlOiB0cnVlLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQXJyaXZlZCBhdCBodWIgb3IgcGxhbnQ6IHJlLWNoaWxsZWQgJiByZWFkeSBmb3IgbmV4dCBsZWchXG4gICAgICBkZXN0LmJhdGNoZXMgKz0gMTtcbiAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgIHR5cGU6ICdhcnJpdmVfaHViJyxcbiAgICAgICAgbWVzc2FnZTogYFJlLWNoaWxsZWQgYXQgJHtkZXN0Lm5hbWV9IChSZWFkeSlgLFxuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIG5vZGVJZDogZGVzdC5pZCxcbiAgICAgICAgcG9zaXRpdmU6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0R2xvYmFsSW1tdW5pdHkoKTogbnVtYmVyIHtcbiAgICBsZXQgdG90YWxQb3AgPSAwO1xuICAgIGxldCB3ZWlnaHRlZCA9IDA7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChuLnR5cGUgPT09ICdjbGluaWMnKSB7XG4gICAgICAgIHRvdGFsUG9wICs9IG4ucG9wdWxhdGlvbjtcbiAgICAgICAgd2VpZ2h0ZWQgKz0gbi5wb3B1bGF0aW9uICogbi5pbW11bml0eTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHRvdGFsUG9wID4gMCA/IE1hdGgucm91bmQod2VpZ2h0ZWQgLyB0b3RhbFBvcCkgOiAwO1xuICB9XG5cbiAgcHVibGljIGdldE1pbkNsaW5pY0ltbXVuaXR5KCk6IG51bWJlciB7XG4gICAgbGV0IG1pblZhbCA9IDEwMDtcbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2Rlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKG4udHlwZSA9PT0gJ2NsaW5pYycpIHtcbiAgICAgICAgbWluVmFsID0gTWF0aC5taW4obWluVmFsLCBuLmltbXVuaXR5KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG1pblZhbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQcm90ZWN0ZWRDbGluaWNDb3VudCgpOiB7IHByb3RlY3RlZENvdW50OiBudW1iZXI7IHRvdGFsQ2xpbmljczogbnVtYmVyIH0ge1xuICAgIGxldCBwcm90ZWN0ZWRDb3VudCA9IDA7XG4gICAgbGV0IHRvdGFsQ2xpbmljcyA9IDA7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChuLnR5cGUgPT09ICdjbGluaWMnKSB7XG4gICAgICAgIHRvdGFsQ2xpbmljcyArPSAxO1xuICAgICAgICBpZiAobi5pbW11bml0eSA+PSBuLnRhcmdldEltbXVuaXR5KSBwcm90ZWN0ZWRDb3VudCArPSAxO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4geyBwcm90ZWN0ZWRDb3VudCwgdG90YWxDbGluaWNzIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0VG90YWxSZWFkeUJhdGNoZXMoKTogbnVtYmVyIHtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAoY29uc3QgbiBvZiB0aGlzLm5vZGVzLnZhbHVlcygpKSB7XG4gICAgICB0b3RhbCArPSBuLmJhdGNoZXM7XG4gICAgfVxuICAgIHJldHVybiB0b3RhbDtcbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlU2NvcmUoKTogbnVtYmVyIHtcbiAgICBjb25zdCBpbW0gPSB0aGlzLmdldEdsb2JhbEltbXVuaXR5KCk7XG4gICAgY29uc3QgbWluSW1tID0gdGhpcy5nZXRNaW5DbGluaWNJbW11bml0eSgpO1xuICAgIGNvbnN0IGVxdWl0eUJvbnVzID0gTWF0aC5yb3VuZChtaW5JbW0gKiA2KTtcbiAgICBjb25zdCBmdW5kc0JvbnVzID0gTWF0aC5yb3VuZCh0aGlzLmZ1bmRzICogMC41KTtcbiAgICBjb25zdCBzcG9pbFBlbmFsdHkgPSB0aGlzLnNwb2lsZWREb3NlcyAqIDI7XG4gICAgY29uc3QgY3VzdG9tc0JvbnVzID0gdGhpcy5jdXN0b21zQ2xlYXJlZEZyZWUgKiAxMjA7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIGltbSAqIDE1ICsgZXF1aXR5Qm9udXMgKyBmdW5kc0JvbnVzICsgY3VzdG9tc0JvbnVzIC0gc3BvaWxQZW5hbHR5KTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tFbmRTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgZ2xvYmFsSW1tID0gdGhpcy5nZXRHbG9iYWxJbW11bml0eSgpO1xuICAgIGNvbnN0IG1pbkltbSA9IHRoaXMuZ2V0TWluQ2xpbmljSW1tdW5pdHkoKTtcbiAgICBjb25zdCB7IHByb3RlY3RlZENvdW50LCB0b3RhbENsaW5pY3MgfSA9IHRoaXMuZ2V0UHJvdGVjdGVkQ2xpbmljQ291bnQoKTtcblxuICAgIC8vIFZpY3Rvcnk6IGVpdGhlciBhbGwgY2xpbmljcyBoaXQgdGFyZ2V0IE9SIGdsb2JhbCA+PSB0YXJnZXQgYW5kIGV2ZXJ5IGNsaW5pYyA+PSBlcXVpdGFibGVGbG9vclxuICAgIGlmIChcbiAgICAgIHByb3RlY3RlZENvdW50ID09PSB0b3RhbENsaW5pY3MgfHxcbiAgICAgIChnbG9iYWxJbW0gPj0gdGhpcy5zY2VuYXJpby5nbG9iYWxJbW11bml0eVRhcmdldCAmJiBtaW5JbW0gPj0gdGhpcy5zY2VuYXJpby5lcXVpdGFibGVGbG9vcilcbiAgICApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMudmljdG9yeSA9IHRydWU7XG4gICAgICB0aGlzLmdhbWVPdmVyUmVhc29uID1cbiAgICAgICAgcHJvdGVjdGVkQ291bnQgPT09IHRvdGFsQ2xpbmljc1xuICAgICAgICAgID8gJ0V2ZXJ5IGhpZ2hsYW5kLCB1cmJhbiwgYW5kIGlzbGFuZCBjbGluaWMgcmVhY2hlZCB0YXJnZXQgaGVyZCBpbW11bml0eSEnXG4gICAgICAgICAgOiBgR2xvYmFsIGhlcmQgaW1tdW5pdHkgcmVhY2hlZCAke2dsb2JhbEltbX0lIHdpdGggZXF1aXRhYmxlIGNvdmVyYWdlIGFjcm9zcyBhbGwgcmVnaW9ucyFgO1xuICAgICAgdGhpcy5lbWl0KCdldmVudCcsIHtcbiAgICAgICAgdHlwZTogJ2dhbWVvdmVyJyxcbiAgICAgICAgbWVzc2FnZTogJ01pc3Npb24gQWNjb21wbGlzaGVkIScsXG4gICAgICAgIHBvc2l0aXZlOiB0cnVlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVtaXQoJ2NoYW5nZWQnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEZWZlYXQ6IG5vIHNoaXBtZW50cyBpbiB0cmFuc2l0IEFORCBubyBhZmZvcmRhYmxlIGRpc3BhdGNoZXMgb3IgcmVzdXBwbGllcyBwb3NzaWJsZVxuICAgIGlmICh0aGlzLnNoaXBtZW50cy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnN0IGNhbkRpc3BhdGNoQW55ID0gQXJyYXkuZnJvbSh0aGlzLm5vZGVzLnZhbHVlcygpKS5zb21lKChuKSA9PiB7XG4gICAgICAgIGlmIChuLmJhdGNoZXMgPD0gMCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICByZXR1cm4gdGhpcy5nZXRPdXRib3VuZFJvdXRlcyhuLmlkKS5zb21lKChvKSA9PiBvLnJvdXRlLmNvc3QgPD0gdGhpcy5mdW5kcyk7XG4gICAgICB9KTtcbiAgICAgIGNvbnN0IGNhbkJ1eVJlc3VwcGx5ID0gdGhpcy5mdW5kcyA+PSBSRVNVUFBMWV9CQVRDSF9DT1NUICsgNjA7XG4gICAgICBpZiAoIWNhbkRpc3BhdGNoQW55ICYmICFjYW5CdXlSZXN1cHBseSkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmdhbWVPdmVyUmVhc29uID1cbiAgICAgICAgICB0aGlzLnNwb2lsZWREb3NlcyA+IDBcbiAgICAgICAgICAgID8gYENvbGQtY2hhaW4gc3VwcGxpZXMgZXhoYXVzdGVkICgke3RoaXMuc3BvaWxlZERvc2VzfSBkb3NlcyBzcG9pbGVkKSBiZWZvcmUgcmVhY2hpbmcgJHt0aGlzLnNjZW5hcmlvLmdsb2JhbEltbXVuaXR5VGFyZ2V0fSUgaGVyZCBpbW11bml0eS5gXG4gICAgICAgICAgICA6IGBMb2dpc3RpY3MgYnVkZ2V0IGFuZCB2YWNjaW5lIGJhdGNoZXMgZXhoYXVzdGVkIGF0ICR7Z2xvYmFsSW1tfSUgZ2xvYmFsIGltbXVuaXR5LmA7XG4gICAgICAgIHRoaXMuZW1pdCgnZXZlbnQnLCB7XG4gICAgICAgICAgdHlwZTogJ2dhbWVvdmVyJyxcbiAgICAgICAgICBtZXNzYWdlOiAnQ29sZC1DaGFpbiBEZXBsZXRlZCcsXG4gICAgICAgICAgcG9zaXRpdmU6IGZhbHNlLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5lbWl0KCdjaGFuZ2VkJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQkFDS1JPQURfUkVST1VURV9DT1NULFxuICBJTlRFUkNFUFRfQ09TVCxcbiAgUkVTVVBQTFlfQkFUQ0hfQ09TVCxcbiAgU0NFTkFSSU9TLFxuICBTVVBFUkNPT0xfQk9OVVNfSE9VUlMsXG4gIFNVUEVSQ09PTF9DT1NULFxufSBmcm9tICcuLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUgeyBDb2xkQ2hhaW5TaW11bGF0aW9uIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IFBlcnNpc3RlbnRTYXZlLCBTaW1FdmVudCB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnY29sZF9jaGFpbl9saWZlbGluZV9zYXZlX3YxJztcbmNvbnN0IERFRkFVTFRfU0FWRTogUGVyc2lzdGVudFNhdmUgPSB7XG4gIGJlc3RTY29yZXM6IHt9LFxuICBjb21wbGV0ZWRNaXNzaW9uczogW10sXG59O1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBDb2xkQ2hhaW5TaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgc2F2ZTogUGVyc2lzdGVudFNhdmUgPSB7IGJlc3RTY29yZXM6IHt9LCBjb21wbGV0ZWRNaXNzaW9uczogW10gfTtcblxuICBwcml2YXRlIHNlbGVjdGVkTWlzc2lvbklkOiBzdHJpbmcgPSBTQ0VOQVJJT1NbMF0uaWQ7XG4gIHByaXZhdGUgYWN0aXZlTW9kYWw6XG4gICAgfCB7IGtpbmQ6ICdzdG9ybSc7IHNoaXBtZW50SWQ6IHN0cmluZyB9XG4gICAgfCB7IGtpbmQ6ICdjdXN0b21zJzsgc2hpcG1lbnRJZDogc3RyaW5nOyBwdXp6bGVBY3RpdmU6IGJvb2xlYW4gfVxuICAgIHwgeyBraW5kOiAnZ2FtZW92ZXInIH1cbiAgICB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFB1enpsZSBzdGF0ZVxuICBwcml2YXRlIHB1enpsZVNlbGVjdGVkQ29kZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwdXp6bGVNYXRjaGVkSWRzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSBwdXp6bGVTaHVmZmxlZFN0YW1wczogQXJyYXk8eyBpZDogc3RyaW5nOyBzdGFtcDogc3RyaW5nIH0+ID0gW107XG5cbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBtaXNzaW9uR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWdyaWQnKSE7XG4gIHByaXZhdGUgYnRuU3RhcnRNaXNzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1taXNzaW9uJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY29udGV4dFBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRleHQtcGFuZWwnKSE7XG4gIHByaXZhdGUgYWxlcnRTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGVydC1zdHJpcCcpITtcbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIG1vZGFsQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJveCcpITtcblxuICBwcml2YXRlIGVsRnVuZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZ1bmRzJykhO1xuICBwcml2YXRlIGVsQmF0Y2hlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmF0Y2hlcycpITtcbiAgcHJpdmF0ZSBlbEltbXVuaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbW11bml0eScpITtcbiAgcHJpdmF0ZSBlbEltbXVuaXR5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW1tdW5pdHktZmlsbCcpITtcbiAgcHJpdmF0ZSBlbEltbXVuaXR5VGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbW11bml0eS10YXJnZXQnKSE7XG4gIHByaXZhdGUgZWxDbG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2xvY2snKSE7XG5cbiAgcHJpdmF0ZSBidG5QYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TcGVlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3BlZWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTWVudSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbWVudScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbGFzdENvbnRleHRLZXkgPSAnJztcbiAgcHJpdmF0ZSBsYXN0QWxlcnRLZXkgPSAnJztcblxuICBjb25zdHJ1Y3RvcihzaW06IENvbGRDaGFpblNpbXVsYXRpb24sIGF1ZGlvOiBHYW1lQXVkaW8pIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLmJpbmRTdGF0aWNMaXN0ZW5lcnMoKTtcbiAgICB0aGlzLnNpbS5vbignY2hhbmdlZCcsICgpID0+IHRoaXMucmVuZGVyQWxsKCkpO1xuICAgIHRoaXMuc2ltLm9uKCdldmVudCcsIChldikgPT4gdGhpcy5oYW5kbGVTaW1FdmVudChldikpO1xuXG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5yZW5kZXJNaXNzaW9uQ2FyZHMoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFBlcnNpc3RlbnRTYXZlPihTVE9SQUdFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIGJlc3RTY29yZXM6IHsgLi4uKGxvYWRlZC5iZXN0U2NvcmVzID8/IHt9KSB9LFxuICAgICAgICAgIGNvbXBsZXRlZE1pc3Npb25zOiBBcnJheS5pc0FycmF5KGxvYWRlZC5jb21wbGV0ZWRNaXNzaW9ucykgPyBbLi4ubG9hZGVkLmNvbXBsZXRlZE1pc3Npb25zXSA6IFtdLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnJlbmRlck1pc3Npb25DYXJkcygpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlIHN0b3JhZ2UgZmFsbGJhY2sgZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU3RhdGljTGlzdGVuZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnRNaXNzaW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNwYXRjaCcpO1xuICAgICAgdGhpcy5zdGFydE1pc3Npb24odGhpcy5zZWxlY3RlZE1pc3Npb25JZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zaW0ucGF1c2VkID0gIXRoaXMuc2ltLnBhdXNlZDtcbiAgICAgIHRoaXMucmVuZGVyVG9wSHVkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zaW0uc3BlZWQgPSB0aGlzLnNpbS5zcGVlZCA9PT0gMSA/IDIgOiAxO1xuICAgICAgdGhpcy5yZW5kZXJUb3BIdWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTWVudS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgICAgdGhpcy5zaW0ubG9hZFNjZW5hcmlvKHRoaXMuc2VsZWN0ZWRNaXNzaW9uSWQsICd0aXRsZScpO1xuICAgICAgdGhpcy5yZW5kZXJNaXNzaW9uQ2FyZHMoKTtcbiAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNpbS5wYXVzZWQgPSAhdGhpcy5zaW0ucGF1c2VkO1xuICAgICAgICB0aGlzLnJlbmRlclRvcEh1ZCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNwZWVkID0gMTtcbiAgICAgICAgdGhpcy5yZW5kZXJUb3BIdWQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnNpbS5zcGVlZCA9IDI7XG4gICAgICAgIHRoaXMucmVuZGVyVG9wSHVkKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRNaXNzaW9uKG1pc3Npb25JZD86IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGlkID0gbWlzc2lvbklkID8/IHRoaXMuc2VsZWN0ZWRNaXNzaW9uSWQ7XG4gICAgdGhpcy5zZWxlY3RlZE1pc3Npb25JZCA9IGlkO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgIHRoaXMubGFzdENvbnRleHRLZXkgPSAnJztcbiAgICB0aGlzLmxhc3RBbGVydEtleSA9ICcnO1xuICAgIHRoaXMuc2ltLmxvYWRTY2VuYXJpbyhpZCwgJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTaW1FdmVudChldjogU2ltRXZlbnQpOiB2b2lkIHtcbiAgICBzd2l0Y2ggKGV2LnR5cGUpIHtcbiAgICAgIGNhc2UgJ2Rpc3BhdGNoJzpcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNwYXRjaCcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Fycml2ZV9jbGluaWMnOlxuICAgICAgY2FzZSAncmVnaW9uX3Byb3RlY3RlZCc6XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGVsaXZlcnknKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdhcnJpdmVfaHViJzpcbiAgICAgIGNhc2UgJ3Jlc3VwcGx5JzpcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3N1cGVyY29vbCc6XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3VwZXJjb29sJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3BvaWwnOlxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Nwb2lsJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndGhlcm1hbF93YXJuaW5nJzpcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3YXJuaW5nJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3Rvcm1fc3Bhd24nOlxuICAgICAgY2FzZSAnc3Rvcm1fZ3JvdW5kJzpcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdG9ybV9hbGVydCcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2N1c3RvbXNfaG9sZCc6XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2FybmluZycpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2N1c3RvbXNfY2xlYXInOlxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2N1c3RvbXNfY2xlYXInKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdnYW1lb3Zlcic6XG4gICAgICAgIGlmICh0aGlzLnNpbS52aWN0b3J5KSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkZWxpdmVyeScpO1xuICAgICAgICAgIHRoaXMucGVyc2lzdFdpblNjb3JlKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzcG9pbCcpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSB7IGtpbmQ6ICdnYW1lb3ZlcicgfTtcbiAgICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RXaW5TY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzY29yZSA9IHRoaXMuc2ltLmNvbXB1dGVTY29yZSgpO1xuICAgIGNvbnN0IGlkID0gdGhpcy5zaW0uc2NlbmFyaW8uaWQ7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuc2F2ZS5iZXN0U2NvcmVzW2lkXSA/PyAwO1xuICAgIGlmIChzY29yZSA+IHByZXYpIHtcbiAgICAgIHRoaXMuc2F2ZS5iZXN0U2NvcmVzW2lkXSA9IHNjb3JlO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhpZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5wdXNoKGlkKTtcbiAgICB9XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMuc2F2ZSk7XG4gIH1cblxuICBwdWJsaWMgdGlja0h1ZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlclRvcEh1ZCgpO1xuICAgIHRoaXMucmVuZGVyQWxlcnRzKCk7XG4gICAgLy8gUmVmcmVzaCBsaXZlIHRoZXJtYWwgcmVhZG91dCBpZiBhIHNoaXBtZW50IGlzIHNlbGVjdGVkXG4gICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkU2hpcG1lbnRJZCkge1xuICAgICAgdGhpcy5yZW5kZXJDb250ZXh0UGFuZWwodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlckFsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gdGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLmFsZXJ0U3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlck1pc3Npb25DYXJkcygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyVG9wSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJBbGVydHMoKTtcbiAgICB0aGlzLnJlbmRlckNvbnRleHRQYW5lbChmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNaXNzaW9uQ2FyZHMoKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHNjIG9mIFNDRU5BUklPUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBtaXNzaW9uLWNhcmQke3NjLmlkID09PSB0aGlzLnNlbGVjdGVkTWlzc2lvbklkID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgY29uc3QgYmVzdCA9IHRoaXMuc2F2ZS5iZXN0U2NvcmVzW3NjLmlkXTtcbiAgICAgIGNvbnN0IGJlc3RIdG1sID0gYmVzdCA/IGA8ZGl2IGNsYXNzPVwibWlzc2lvbi1iZXN0XCI+QmVzdDogJHtiZXN0LnRvTG9jYWxlU3RyaW5nKCl9PC9kaXY+YCA6ICcnO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLW5hbWVcIj4ke3NjLm5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLWRlc2NcIj4ke3NjLmRpZmZpY3VsdHl9ICZidWxsOyAke3NjLmJhdGNoVGhlcm1hbEhvdXJzfWggRHJ5LUljZTwvZGl2PlxuICAgICAgICAke2Jlc3RIdG1sfVxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTWlzc2lvbklkID0gc2MuaWQ7XG4gICAgICAgIHRoaXMuc2ltLmxvYWRTY2VuYXJpbyhzYy5pZCwgJ3RpdGxlJyk7XG4gICAgICAgIHRoaXMucmVuZGVyTWlzc2lvbkNhcmRzKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubWlzc2lvbkdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3BIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgaW1tID0gdGhpcy5zaW0uZ2V0R2xvYmFsSW1tdW5pdHkoKTtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnNpbS5zY2VuYXJpby5nbG9iYWxJbW11bml0eVRhcmdldDtcbiAgICB0aGlzLmVsRnVuZHMudGV4dENvbnRlbnQgPSBgJCR7dGhpcy5zaW0uZnVuZHMudG9Mb2NhbGVTdHJpbmcoKX1gO1xuICAgIHRoaXMuZWxCYXRjaGVzLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uZ2V0VG90YWxSZWFkeUJhdGNoZXMoKX0gLyAke3RoaXMuc2ltLnNoaXBtZW50cy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsSW1tdW5pdHkudGV4dENvbnRlbnQgPSBgJHtpbW19JWA7XG4gICAgdGhpcy5lbEltbXVuaXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgaW1tKX0lYDtcbiAgICB0aGlzLmVsSW1tdW5pdHlUYXJnZXQuc3R5bGUubGVmdCA9IGAke01hdGgubWluKDEwMCwgdGFyZ2V0KX0lYDtcblxuICAgIGNvbnN0IGhycyA9IE1hdGguZmxvb3IodGhpcy5zaW0uZWxhcHNlZEhvdXJzKTtcbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcigodGhpcy5zaW0uZWxhcHNlZEhvdXJzIC0gaHJzKSAqIDYwKTtcbiAgICB0aGlzLmVsQ2xvY2sudGV4dENvbnRlbnQgPSBgJHtTdHJpbmcoaHJzKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfWhgO1xuXG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHRoaXMuc2ltLnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcbiAgICB0aGlzLmJ0blBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2ltLnBhdXNlZCk7XG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnNwZWVkfXhgO1xuICAgIHRoaXMuYnRuU3BlZWQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zaW0uc3BlZWQgPT09IDIpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ011dGVkJyA6ICdTRlggT24nO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBbGVydHMoKTogdm9pZCB7XG4gICAgY29uc3QgY2hpcHM6IEFycmF5PHsgaWQ6IHN0cmluZzsgdGV4dDogc3RyaW5nOyBjbHM6IHN0cmluZzsgb25DbGljazogKCkgPT4gdm9pZCB9PiA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2ltLnNoaXBtZW50cykge1xuICAgICAgaWYgKHMuc3RhdHVzID09PSAnZ3JvdW5kZWRfc3Rvcm0nICYmICFzLndhaXRpbmdTdG9ybSkge1xuICAgICAgICBjaGlwcy5wdXNoKHtcbiAgICAgICAgICBpZDogYHN0b3JtLSR7cy5pZH1gLFxuICAgICAgICAgIHRleHQ6IGBTdG9ybSBHcm91bmRlZCAke3MuaWR9IFx1MjAxNCBSZXNvbHZlYCxcbiAgICAgICAgICBjbHM6ICcnLFxuICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSB7IGtpbmQ6ICdzdG9ybScsIHNoaXBtZW50SWQ6IHMuaWQgfTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSBpZiAocy5zdGF0dXMgPT09ICdoZWxkX2N1c3RvbXMnKSB7XG4gICAgICAgIGNoaXBzLnB1c2goe1xuICAgICAgICAgIGlkOiBgY3VzdG9tcy0ke3MuaWR9YCxcbiAgICAgICAgICB0ZXh0OiBgQ3VzdG9tcyBIb2xkICR7cy5pZH0gXHUyMDE0IENsZWFyYCxcbiAgICAgICAgICBjbHM6ICdjeWFuJyxcbiAgICAgICAgICBvbkNsaWNrOiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0geyBraW5kOiAnY3VzdG9tcycsIHNoaXBtZW50SWQ6IHMuaWQsIHB1enpsZUFjdGl2ZTogZmFsc2UgfTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSBpZiAocy50aGVybWFsSG91cnNMZWZ0IDw9IDUuNSkge1xuICAgICAgICBjaGlwcy5wdXNoKHtcbiAgICAgICAgICBpZDogYHRlbXAtJHtzLmlkfWAsXG4gICAgICAgICAgdGV4dDogYFRoZXJtYWwgQWxlcnQgJHtzLmlkfTogJHtzLnRoZXJtYWxIb3Vyc0xlZnQudG9GaXhlZCgxKX1oYCxcbiAgICAgICAgICBjbHM6ICdkYW5nZXInLFxuICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgICAgIHRoaXMuc2ltLnNlbGVjdFNoaXBtZW50KHMuaWQpO1xuICAgICAgICAgIH0sXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGtleSA9IGNoaXBzLm1hcCgoYykgPT4gYCR7Yy5pZH06JHtjLnRleHR9YCkuam9pbignfCcpO1xuICAgIGlmIChrZXkgPT09IHRoaXMubGFzdEFsZXJ0S2V5KSByZXR1cm47XG4gICAgdGhpcy5sYXN0QWxlcnRLZXkgPSBrZXk7XG5cbiAgICB0aGlzLmFsZXJ0U3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjIG9mIGNoaXBzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGFsZXJ0LWNoaXAgJHtjLmNsc31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYy50ZXh0O1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYy5vbkNsaWNrKTtcbiAgICAgIHRoaXMuYWxlcnRTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29udGV4dFBhbmVsKGZvcmNlVGhlcm1hbE9ubHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICAvLyAxLiBTZWxlY3RlZCBTaGlwbWVudCBJbnRlcnZlbnRpb24gUGFuZWxcbiAgICBpZiAodGhpcy5zaW0uc2VsZWN0ZWRTaGlwbWVudElkKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zaW0uc2hpcG1lbnRzLmZpbmQoKHNoKSA9PiBzaC5pZCA9PT0gdGhpcy5zaW0uc2VsZWN0ZWRTaGlwbWVudElkKTtcbiAgICAgIGlmICghcykge1xuICAgICAgICB0aGlzLmNvbnRleHRQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5sYXN0Q29udGV4dEtleSA9ICcnO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGRlc3QgPSB0aGlzLnNpbS5ub2Rlcy5nZXQocy50b0lkKTtcbiAgICAgIGNvbnN0IGtleSA9IGBzaHA6JHtzLmlkfToke3Muc3RhdHVzfToke01hdGgucm91bmQocy50aGVybWFsSG91cnNMZWZ0ICogMTApfToke3RoaXMuc2ltLmZ1bmRzfWA7XG4gICAgICBpZiAoZm9yY2VUaGVybWFsT25seSAmJiBrZXkgPT09IHRoaXMubGFzdENvbnRleHRLZXkpIHJldHVybjtcbiAgICAgIHRoaXMubGFzdENvbnRleHRLZXkgPSBrZXk7XG5cbiAgICAgIGNvbnN0IHJhdGlvID0gcy50aGVybWFsSG91cnNMZWZ0IC8gcy50aGVybWFsTWF4SG91cnM7XG4gICAgICBjb25zdCB0ZW1wQ2xzID0gcmF0aW8gPiAwLjQ1ID8gJ2N5YW4nIDogcmF0aW8gPiAwLjI0ID8gJ2FtYmVyJyA6ICdkYW5nZXInO1xuICAgICAgY29uc3Qgc3RhdHVzTGFiZWwgPVxuICAgICAgICBzLnN0YXR1cyA9PT0gJ2dyb3VuZGVkX3N0b3JtJ1xuICAgICAgICAgID8gJ0dyb3VuZGVkIChTdG9ybSknXG4gICAgICAgICAgOiBzLnN0YXR1cyA9PT0gJ2hlbGRfY3VzdG9tcydcbiAgICAgICAgICAgID8gJ0N1c3RvbXMgQ2hlY2twb2ludCdcbiAgICAgICAgICAgIDogYCR7cy5tb2RlLnRvVXBwZXJDYXNlKCl9IFRyYW5zaXRgO1xuXG4gICAgICB0aGlzLmNvbnRleHRQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29udGV4dFBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWhlYWRlclwiPlxuICAgICAgICAgIDxoMyBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHtzLmlkfSAmcmFycjsgJHtkZXN0Py5uYW1lID8/IHMudG9JZH08L2gzPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtYmFkZ2UgJHtzLnN0YXR1cyA9PT0gJ21vdmluZycgPyAnJyA6ICdhbWJlcid9XCI+JHtzdGF0dXNMYWJlbH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtbWV0YVwiPlxuICAgICAgICAgIERyeS1JY2UgVGltZXI6IDxzdHJvbmcgY2xhc3M9XCJodWQtdmFsICR7dGVtcENsc31cIiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O1wiPiR7cy50aGVybWFsSG91cnNMZWZ0LnRvRml4ZWQoMSl9aCAvICR7cy50aGVybWFsTWF4SG91cnN9aDwvc3Ryb25nPlxuICAgICAgICAgICZuYnNwOyZidWxsOyZuYnNwOyBQYXlsb2FkOiA8c3Ryb25nPiR7cy5kb3Nlc30gZG9zZXM8L3N0cm9uZz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhY3Rpb24tcm93XCIgaWQ9XCJzaHAtYWN0aW9uc1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3Qgcm93ID0gdGhpcy5jb250ZXh0UGFuZWwucXVlcnlTZWxlY3RvcignI3NocC1hY3Rpb25zJykhO1xuXG4gICAgICBpZiAocy5zdGF0dXMgPT09ICdncm91bmRlZF9zdG9ybScpIHtcbiAgICAgICAgY29uc3QgYnRuUmVzb2x2ZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG5SZXNvbHZlLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuUmVzb2x2ZS5jbGFzc05hbWUgPSAnYnRuLXdhcm4nO1xuICAgICAgICBidG5SZXNvbHZlLnRleHRDb250ZW50ID0gJ1N0b3JtIE9wdGlvbnMnO1xuICAgICAgICBidG5SZXNvbHZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSB7IGtpbmQ6ICdzdG9ybScsIHNoaXBtZW50SWQ6IHMuaWQgfTtcbiAgICAgICAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgICByb3cuYXBwZW5kQ2hpbGQoYnRuUmVzb2x2ZSk7XG4gICAgICB9IGVsc2UgaWYgKHMuc3RhdHVzID09PSAnaGVsZF9jdXN0b21zJykge1xuICAgICAgICBjb25zdCBidG5DdXN0b21zID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bkN1c3RvbXMudHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG5DdXN0b21zLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgICAgIGJ0bkN1c3RvbXMudGV4dENvbnRlbnQgPSAnQ2xlYXIgQ3VzdG9tcyc7XG4gICAgICAgIGJ0bkN1c3RvbXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IHsga2luZDogJ2N1c3RvbXMnLCBzaGlwbWVudElkOiBzLmlkLCBwdXp6bGVBY3RpdmU6IGZhbHNlIH07XG4gICAgICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgICAgICB9KTtcbiAgICAgICAgcm93LmFwcGVuZENoaWxkKGJ0bkN1c3RvbXMpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBidG5TdXBlciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuU3VwZXIudHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuU3VwZXIuY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICAgIGJ0blN1cGVyLmRpc2FibGVkID0gdGhpcy5zaW0uZnVuZHMgPCBTVVBFUkNPT0xfQ09TVDtcbiAgICAgIGJ0blN1cGVyLnRleHRDb250ZW50ID0gYFN1cGVyY29vbCArJHtTVVBFUkNPT0xfQk9OVVNfSE9VUlN9aCAoJCR7U1VQRVJDT09MX0NPU1R9KWA7XG4gICAgICBidG5TdXBlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2ltLnN1cGVyY29vbFNoaXBtZW50KHMuaWQpKTtcbiAgICAgIHJvdy5hcHBlbmRDaGlsZChidG5TdXBlcik7XG5cbiAgICAgIGNvbnN0IGJ0bkludGVyY2VwdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuSW50ZXJjZXB0LnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bkludGVyY2VwdC5jbGFzc05hbWUgPSAnYnRuLXNlY29uZGFyeSc7XG4gICAgICBidG5JbnRlcmNlcHQuZGlzYWJsZWQgPSB0aGlzLnNpbS5mdW5kcyA8IElOVEVSQ0VQVF9DT1NUO1xuICAgICAgYnRuSW50ZXJjZXB0LnRleHRDb250ZW50ID0gYEludGVyY2VwdCA1MCUgKCQke0lOVEVSQ0VQVF9DT1NUfSlgO1xuICAgICAgYnRuSW50ZXJjZXB0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zaW0uaW50ZXJjZXB0U2hpcG1lbnQocy5pZCkpO1xuICAgICAgcm93LmFwcGVuZENoaWxkKGJ0bkludGVyY2VwdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gU2VsZWN0ZWQgTm9kZSBEaXNwYXRjaCBQYW5lbFxuICAgIGlmICh0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCkge1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuc2ltLm5vZGVzLmdldCh0aGlzLnNpbS5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICBpZiAoIW5vZGUpIHtcbiAgICAgICAgdGhpcy5jb250ZXh0UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMubGFzdENvbnRleHRLZXkgPSAnJztcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBrZXkgPSBgbm9kZToke25vZGUuaWR9OiR7bm9kZS5iYXRjaGVzfToke25vZGUuaW1tdW5pdHl9OiR7dGhpcy5zaW0uZnVuZHN9OiR7dGhpcy5zaW0uc3Rvcm1zLmxlbmd0aH1gO1xuICAgICAgaWYgKGtleSA9PT0gdGhpcy5sYXN0Q29udGV4dEtleSkgcmV0dXJuO1xuICAgICAgdGhpcy5sYXN0Q29udGV4dEtleSA9IGtleTtcblxuICAgICAgdGhpcy5jb250ZXh0UGFuZWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAgIGlmIChub2RlLnR5cGUgPT09ICdjbGluaWMnKSB7XG4gICAgICAgIGNvbnN0IG1ldCA9IG5vZGUuaW1tdW5pdHkgPj0gbm9kZS50YXJnZXRJbW11bml0eTtcbiAgICAgICAgdGhpcy5jb250ZXh0UGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHtub2RlLm5hbWV9PC9oMz5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtYmFkZ2UgJHttZXQgPyAnZW1lcmFsZCcgOiAnJ31cIj4ke25vZGUuYmlvbWV9IENsaW5pYzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtbWV0YVwiPlxuICAgICAgICAgICAgSGVyZCBJbW11bml0eTogPHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7bWV0ID8gJ3ZhcigtLWVtZXJhbGQpJyA6ICd2YXIoLS1jeWFuKSd9XCI+JHtub2RlLmltbXVuaXR5fSUgLyAke25vZGUudGFyZ2V0SW1tdW5pdHl9JSBUYXJnZXQ8L3N0cm9uZz5cbiAgICAgICAgICAgICZuYnNwOyZidWxsOyZuYnNwOyBQb3A6IDxzdHJvbmc+JHtub2RlLnBvcHVsYXRpb259azwvc3Ryb25nPlxuICAgICAgICAgICAgPGJyPlNlbGVjdCBhIE1hbnVmYWN0dXJpbmcgUGxhbnQgb3IgVHJhbnNpdCBIdWIgd2l0aCBiYXRjaGVzIHRvIHJvdXRlIHZhY2NpbmVzIGhlcmUuXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgb3V0Ym91bmQgPSB0aGlzLnNpbS5nZXRPdXRib3VuZFJvdXRlcyhub2RlLmlkKTtcbiAgICAgIHRoaXMuY29udGV4dFBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWhlYWRlclwiPlxuICAgICAgICAgIDxoMyBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHtub2RlLm5hbWV9PC9oMz5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLWJhZGdlXCI+JHtub2RlLmJhdGNoZXN9IEJhdGNoJHtub2RlLmJhdGNoZXMgPT09IDEgPyAnJyA6ICdlcyd9IFJlYWR5PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLW1ldGFcIj5cbiAgICAgICAgICBEcnktSWNlIExpbWl0OiA8c3Ryb25nPiR7dGhpcy5zaW0uc2NlbmFyaW8uYmF0Y2hUaGVybWFsSG91cnN9aDwvc3Ryb25nPiAmYnVsbDtcbiAgICAgICAgICBUYXAgYSBkZXN0aW5hdGlvbiBvbiB0aGUgbWFwIG9yIGNob29zZSBhIHJvdXRlIGJlbG93OlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdXRlLWxpc3RcIiBpZD1cInJvdXRlLWxpc3RcIj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImFjdGlvbi1yb3dcIiBpZD1cIm5vZGUtYWN0aW9uc1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3QgbGlzdCA9IHRoaXMuY29udGV4dFBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyNyb3V0ZS1saXN0JykhO1xuICAgICAgZm9yIChjb25zdCB7IHJvdXRlLCBkZXN0IH0gb2Ygb3V0Ym91bmQpIHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAncm91dGUtYnRuJztcbiAgICAgICAgY29uc3Qgc3Rvcm1lZCA9IHRoaXMuc2ltLmlzUm91dGVTdG9ybWVkKHJvdXRlLmlkKTtcbiAgICAgICAgY29uc3QgdGhlcm1hbE1hcmdpbiA9IHRoaXMuc2ltLnNjZW5hcmlvLmJhdGNoVGhlcm1hbEhvdXJzIC0gcm91dGUudHJhbnNpdEhvdXJzO1xuICAgICAgICBjb25zdCByaXNrVGV4dCA9IHN0b3JtZWRcbiAgICAgICAgICA/ICdTVE9STSBSSVNLJ1xuICAgICAgICAgIDogcm91dGUuaGFzQ3VzdG9tc1xuICAgICAgICAgICAgPyAnQ3VzdG9tcyBDaGVjaydcbiAgICAgICAgICAgIDogdGhlcm1hbE1hcmdpbiA8PSA2XG4gICAgICAgICAgICAgID8gJ1RpZ2h0IFRlbXAnXG4gICAgICAgICAgICAgIDogJ1NhZmUgVGVtcCc7XG4gICAgICAgIGNvbnN0IGRpc2FibGVkID0gbm9kZS5iYXRjaGVzIDw9IDAgfHwgdGhpcy5zaW0uZnVuZHMgPCByb3V0ZS5jb3N0O1xuICAgICAgICBidG4uZGlzYWJsZWQgPSBkaXNhYmxlZDtcblxuICAgICAgICBjb25zdCBkZXN0SW5mbyA9XG4gICAgICAgICAgZGVzdC50eXBlID09PSAnY2xpbmljJyA/IGAke2Rlc3QuaW1tdW5pdHl9JS8ke2Rlc3QudGFyZ2V0SW1tdW5pdHl9JWAgOiAnUmUtY2hpbGwgSHViJztcblxuICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3V0ZS1idG4tbGVmdFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvdXRlLWRlc3RcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RlLXRhZyAke3JvdXRlLm1vZGV9XCI+JHtyb3V0ZS5tb2RlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgJHtkZXN0Lm5hbWV9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3V0ZS1zdWJcIj4ke2Rlc3RJbmZvfSAmYnVsbDsgJHtyaXNrVGV4dH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicm91dGUtc3RhdHNcIj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJjb2xvcjp2YXIoLS1jeWFuKVwiPiR7cm91dGUudHJhbnNpdEhvdXJzfWg8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJjb2xvcjp2YXIoLS10ZXh0LW11dGVkKVwiPiQke3JvdXRlLmNvc3R9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNpbS5kaXNwYXRjaChub2RlLmlkLCByb3V0ZS5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgICBsaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9XG5cbiAgICAgIGlmIChub2RlLnR5cGUgPT09ICdwbGFudCcpIHtcbiAgICAgICAgY29uc3QgYWN0Um93ID0gdGhpcy5jb250ZXh0UGFuZWwucXVlcnlTZWxlY3RvcignI25vZGUtYWN0aW9ucycpITtcbiAgICAgICAgY29uc3QgYnV5QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ1eUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ1eUJ0bi5jbGFzc05hbWUgPSAnYnRuLXNlY29uZGFyeSc7XG4gICAgICAgIGJ1eUJ0bi5kaXNhYmxlZCA9IHRoaXMuc2ltLmZ1bmRzIDwgUkVTVVBQTFlfQkFUQ0hfQ09TVDtcbiAgICAgICAgYnV5QnRuLnRleHRDb250ZW50ID0gYFByb2R1Y2UgKzEgQmF0Y2ggKCQke1JFU1VQUExZX0JBVENIX0NPU1R9KWA7XG4gICAgICAgIGJ1eUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2ltLmJ1eVJlc3VwcGx5QmF0Y2gobm9kZS5pZCkpO1xuICAgICAgICBhY3RSb3cuYXBwZW5kQ2hpbGQoYnV5QnRuKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAzLiBEZWZhdWx0IGJyaWVmIGhpbnQgd2hlbiBub3RoaW5nIGlzIHNlbGVjdGVkXG4gICAgY29uc3QgZGVmYXVsdEtleSA9ICdoaW50JztcbiAgICBpZiAodGhpcy5sYXN0Q29udGV4dEtleSA9PT0gZGVmYXVsdEtleSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdENvbnRleHRLZXkgPSBkZWZhdWx0S2V5O1xuICAgIHRoaXMuY29udGV4dFBhbmVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29udGV4dFBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NHB4O1wiPlxuICAgICAgICA8aDMgY2xhc3M9XCJwYW5lbC10aXRsZVwiPkRpc3BhdGNoIENvbW1hbmQ8L2gzPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLWJhZGdlXCI+JHt0aGlzLnNpbS5zY2VuYXJpby5uYW1lfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLW1ldGFcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MDtcIj5cbiAgICAgICAgVGFwIGFueSA8c3Ryb25nPlBsYW50PC9zdHJvbmc+IG9yIDxzdHJvbmc+SHViPC9zdHJvbmc+IHRvIGRpc3BhdGNoIGJhdGNoZXMsIG9yIHRhcCBhbiBhY3RpdmUgdmVoaWNsZSB0byBTdXBlcmNvb2wgb3IgSW50ZXJjZXB0LlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZU1vZGFsKSB7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVmFsaWRhdGUgdGFyZ2V0IHNoaXBtZW50IHN0aWxsIGV4aXN0cyBmb3Igc3Rvcm0vY3VzdG9tcyBtb2RhbHNcbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbC5raW5kID09PSAnc3Rvcm0nKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zaW0uc2hpcG1lbnRzLmZpbmQoKHNoKSA9PiBzaC5pZCA9PT0gdGhpcy5hY3RpdmVNb2RhbCEua2luZCAmJiBmYWxzZSk7XG4gICAgICB2b2lkIHM7XG4gICAgICBjb25zdCBzaHAgPSB0aGlzLnNpbS5zaGlwbWVudHMuZmluZCgoc2gpID0+IHNoLmlkID09PSAodGhpcy5hY3RpdmVNb2RhbCBhcyB7IHNoaXBtZW50SWQ6IHN0cmluZyB9KS5zaGlwbWVudElkKTtcbiAgICAgIGlmICghc2hwIHx8IHNocC5zdGF0dXMgIT09ICdncm91bmRlZF9zdG9ybScpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsQm94LmNsYXNzTmFtZSA9ICdtb2RhbC1ib3ggc3Rvcm0nO1xuICAgICAgY29uc3Qgcm91dGUgPSB0aGlzLnNpbS5yb3V0ZXMuZ2V0KHNocC5yb3V0ZUlkKTtcbiAgICAgIGNvbnN0IGJhY2tyb2FkSHJzID0gcm91dGU/LmJhY2tyb2FkSG91cnMgPz8gTWF0aC5yb3VuZChzaHAudHJhbnNpdEhvdXJzICogMS45KTtcblxuICAgICAgdGhpcy5tb2RhbEJveC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XG4gICAgICAgICAgPHNwYW4+U3Rvcm0gR3JvdW5kZWQgJHtzaHAuaWR9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtYmFkZ2UgYW1iZXJcIj4ke3NocC50aGVybWFsSG91cnNMZWZ0LnRvRml4ZWQoMSl9aCBMZWZ0PC9zcGFuPlxuICAgICAgICA8L2gyPlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICBTZXZlcmUgdHVyYnVsZW5jZSBncm91bmRlZCB0aGlzIGNhcmdvIGFpcmNyYWZ0LiBXYWl0aW5nIG91dCB0aGUgc3Rvcm0gcmlza3MgcmFwaWQgZHJ5LWljZSBkZWNheSxcbiAgICAgICAgICBvciB5b3UgY2FuIHRyYW5zZmVyIHRoZSBjb2xkLWJveCB0byBhIHNvbGFyLWZyaWRnZSB0cnVjayBvbiBidW1weSBiYWNrcm9hZHMuXG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1zdGFja1wiIGlkPVwic3Rvcm0tY2hvaWNlc1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3Qgc3RhY2sgPSB0aGlzLm1vZGFsQm94LnF1ZXJ5U2VsZWN0b3IoJyNzdG9ybS1jaG9pY2VzJykhO1xuXG4gICAgICBjb25zdCBidG5XYWl0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG5XYWl0LnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bldhaXQuY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgYnRuV2FpdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS10aXRsZVwiPldhaXQgT3V0IFdlYXRoZXI8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWRlc2NcIj5SZXN1bWUgZmFzdCBhaXIgdHJhbnNpdCBvbmNlIHN0b3JtIGNsZWFycyAodGhlcm1hbCB0aW1lciB0aWNrcyBmYXN0ZXIpPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWNvc3RcIj5GUkVFPC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuV2FpdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zaW0ucmVzb2x2ZVN0b3JtV2FpdChzaHAuaWQpO1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgICBzdGFjay5hcHBlbmRDaGlsZChidG5XYWl0KTtcblxuICAgICAgY29uc3QgYnRuUm9hZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuUm9hZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG5Sb2FkLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0blJvYWQuZGlzYWJsZWQgPSB0aGlzLnNpbS5mdW5kcyA8IEJBQ0tST0FEX1JFUk9VVEVfQ09TVDtcbiAgICAgIGJ0blJvYWQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj5Td2l0Y2ggdG8gU29sYXItRnJpZGdlIFRydWNrPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1kZXNjXCI+QnlwYXNzIHN0b3JtIGltbWVkaWF0ZWx5IHZpYSBiYWNrcm9hZHMgKCR7YmFja3JvYWRIcnN9aCB0b3RhbCB0cmFuc2l0KTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1jb3N0XCI+JCR7QkFDS1JPQURfUkVST1VURV9DT1NUfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0blJvYWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnJlc29sdmVTdG9ybVJlcm91dGUoc2hwLmlkKTtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgIH0pO1xuICAgICAgc3RhY2suYXBwZW5kQ2hpbGQoYnRuUm9hZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwua2luZCA9PT0gJ2N1c3RvbXMnKSB7XG4gICAgICBjb25zdCBzaGlwbWVudElkID0gdGhpcy5hY3RpdmVNb2RhbC5zaGlwbWVudElkO1xuICAgICAgY29uc3Qgc2hwID0gdGhpcy5zaW0uc2hpcG1lbnRzLmZpbmQoKHNoKSA9PiBzaC5pZCA9PT0gc2hpcG1lbnRJZCk7XG4gICAgICBjb25zdCBob2xkID0gdGhpcy5zaW0uY3VzdG9tc0hvbGRzLmdldChzaGlwbWVudElkKTtcbiAgICAgIGlmICghc2hwIHx8ICFob2xkIHx8IHNocC5zdGF0dXMgIT09ICdoZWxkX2N1c3RvbXMnKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5tb2RhbEJveC5jbGFzc05hbWUgPSAnbW9kYWwtYm94IGN1c3RvbXMnO1xuXG4gICAgICBpZiAoIXRoaXMuYWN0aXZlTW9kYWwucHV6emxlQWN0aXZlKSB7XG4gICAgICAgIHRoaXMubW9kYWxCb3guaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XG4gICAgICAgICAgICA8c3Bhbj5DdXN0b21zIENoZWNrcG9pbnQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLWJhZGdlXCI+JHtzaHAudGhlcm1hbEhvdXJzTGVmdC50b0ZpeGVkKDEpfWggTGVmdDwvc3Bhbj5cbiAgICAgICAgICA8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgQWdlbnRzIGF0IDxzdHJvbmc+JHtob2xkLmNoZWNrcG9pbnROYW1lfTwvc3Ryb25nPiBhcmUgaG9sZGluZyBzaGlwbWVudCA8c3Ryb25nPiR7c2hwLmlkfTwvc3Ryb25nPi5cbiAgICAgICAgICAgIENob29zZSBob3cgdG8gY2xlYXIgdGhlIGNvbGQtY2hhaW4gbWFuaWZlc3Q6XG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2Utc3RhY2tcIiBpZD1cImN1c3RvbXMtY2hvaWNlc1wiPjwvZGl2PlxuICAgICAgICBgO1xuXG4gICAgICAgIGNvbnN0IHN0YWNrID0gdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcjY3VzdG9tcy1jaG9pY2VzJykhO1xuXG4gICAgICAgIGNvbnN0IGJ0blB1enpsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG5QdXp6bGUudHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG5QdXp6bGUuY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgICBidG5QdXp6bGUuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLXRpdGxlXCI+VmVyaWZ5IE1hbmlmZXN0IChNaW5pLVB1enpsZSk8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZGVzY1wiPk1hdGNoIDMgY3J5by1jb2RlcyB0byBjdXN0b21zIHN0YW1wcyBmb3IgZnJlZSBjbGVhcmFuY2UgKyAkNDUgYm9udXM8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWNvc3RcIiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpXCI+RlJFRSArJDQ1PC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGJ0blB1enpsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5wdXp6bGVTZWxlY3RlZENvZGVJZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5wdXp6bGVNYXRjaGVkSWRzLmNsZWFyKCk7XG4gICAgICAgICAgdGhpcy5wdXp6bGVTaHVmZmxlZFN0YW1wcyA9IFsuLi5ob2xkLnBhaXJzXVxuICAgICAgICAgICAgLm1hcCgocCkgPT4gKHsgaWQ6IHAuaWQsIHN0YW1wOiBwLnN0YW1wIH0pKVxuICAgICAgICAgICAgLnJldmVyc2UoKTtcbiAgICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0geyBraW5kOiAnY3VzdG9tcycsIHNoaXBtZW50SWQsIHB1enpsZUFjdGl2ZTogdHJ1ZSB9O1xuICAgICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHN0YWNrLmFwcGVuZENoaWxkKGJ0blB1enpsZSk7XG5cbiAgICAgICAgY29uc3QgYnRuUGF5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0blBheS50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0blBheS5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICAgIGJ0blBheS5kaXNhYmxlZCA9IHRoaXMuc2ltLmZ1bmRzIDwgaG9sZC5leHBlZGl0ZUNvc3Q7XG4gICAgICAgIGJ0blBheS5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj5FeHBlZGl0ZSBQcmlvcml0eSBDbGVhcmFuY2U8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZGVzY1wiPkluc3RhbnQgYm9yZGVyIHJlbGVhc2Ugd2l0aCB6ZXJvIGRlbGF5IG9yIGRvc2UgbG9zczwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtY29zdFwiPiQke2hvbGQuZXhwZWRpdGVDb3N0fTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBidG5QYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zaW0ucmVzb2x2ZUN1c3RvbXNFeHBlZGl0ZShzaGlwbWVudElkKTtcbiAgICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgICBzdGFjay5hcHBlbmRDaGlsZChidG5QYXkpO1xuXG4gICAgICAgIGNvbnN0IGJ0blNuZWFrID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0blNuZWFrLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuU25lYWsuY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgICBidG5TbmVhay5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj5Vc2UgVW5tb25pdG9yZWQgQmFjay1UcmFpbDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1kZXNjXCI+QnlwYXNzIGNoZWNrcG9pbnQgZnJlZSAoLTJoIHRoZXJtYWwgZGVsYXksIDIwJSBkb3NlIGF0dHJpdGlvbik8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWNvc3RcIiBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKVwiPlJJU0s8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgYnRuU25lYWsuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zaW0ucmVzb2x2ZUN1c3RvbXNTbmVhayhzaGlwbWVudElkKTtcbiAgICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgICBzdGFjay5hcHBlbmRDaGlsZChidG5TbmVhayk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBEb2N1bWVudC1NYXRjaGluZyBNaW5pLVB1enpsZSBVSVxuICAgICAgICB0aGlzLm1vZGFsQm94LmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlxuICAgICAgICAgICAgPHNwYW4+VmVyaWZ5IENyeW8tTWFuaWZlc3Q8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLWJhZGdlIGVtZXJhbGRcIj4ke3RoaXMucHV6emxlTWF0Y2hlZElkcy5zaXplfS8zIE1hdGNoZWQ8L3NwYW4+XG4gICAgICAgICAgPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206OHB4O1wiPlxuICAgICAgICAgICAgVGFwIGEgPHN0cm9uZz5NYW5pZmVzdCBDb2RlPC9zdHJvbmc+IG9uIHRoZSBsZWZ0LCB0aGVuIGl0cyBtYXRjaGluZyA8c3Ryb25nPkN1c3RvbXMgU3RhbXA8L3N0cm9uZz4gb24gdGhlIHJpZ2h0LlxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicHV6emxlLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwdXp6bGUtY29sXCIgaWQ9XCJwdXp6bGUtY29kZXNcIj48ZGl2IGNsYXNzPVwicHV6emxlLWNvbC10aXRsZVwiPk1hbmlmZXN0IENvZGVzPC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHV6emxlLWNvbFwiIGlkPVwicHV6emxlLXN0YW1wc1wiPjxkaXYgY2xhc3M9XCJwdXp6bGUtY29sLXRpdGxlXCI+Q3VzdG9tcyBTdGFtcHM8L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWN0aW9uLXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1wdXp6bGUtYmFja1wiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIHR5cGU9XCJidXR0b25cIj5CYWNrIHRvIE9wdGlvbnM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcblxuICAgICAgICBjb25zdCBjb2Rlc0NvbCA9IHRoaXMubW9kYWxCb3gucXVlcnlTZWxlY3RvcignI3B1enpsZS1jb2RlcycpITtcbiAgICAgICAgY29uc3Qgc3RhbXBzQ29sID0gdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcjcHV6emxlLXN0YW1wcycpITtcblxuICAgICAgICBmb3IgKGNvbnN0IHAgb2YgaG9sZC5wYWlycykge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgICAgY29uc3QgbWF0Y2hlZCA9IHRoaXMucHV6emxlTWF0Y2hlZElkcy5oYXMocC5pZCk7XG4gICAgICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLnB1enpsZVNlbGVjdGVkQ29kZUlkID09PSBwLmlkO1xuICAgICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgcHV6emxlLWl0ZW0ke21hdGNoZWQgPyAnIG1hdGNoZWQnIDogc2VsZWN0ZWQgPyAnIHNlbGVjdGVkJyA6ICcnfWA7XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7cC5jb2RlfSAoJHtwLmlkLnRvVXBwZXJDYXNlKCl9KWA7XG4gICAgICAgICAgYnRuLmRpc2FibGVkID0gbWF0Y2hlZDtcbiAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgICB0aGlzLnB1enpsZVNlbGVjdGVkQ29kZUlkID0gcC5pZDtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBjb2Rlc0NvbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLnB1enpsZVNodWZmbGVkU3RhbXBzKSB7XG4gICAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgICBjb25zdCBtYXRjaGVkID0gdGhpcy5wdXp6bGVNYXRjaGVkSWRzLmhhcyhzdC5pZCk7XG4gICAgICAgICAgYnRuLmNsYXNzTmFtZSA9IGBwdXp6bGUtaXRlbSR7bWF0Y2hlZCA/ICcgbWF0Y2hlZCcgOiAnJ31gO1xuICAgICAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGAke3N0LnN0YW1wfSBbJHtzdC5pZC50b1VwcGVyQ2FzZSgpfV1gO1xuICAgICAgICAgIGJ0bi5kaXNhYmxlZCA9IG1hdGNoZWQ7XG4gICAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKCF0aGlzLnB1enpsZVNlbGVjdGVkQ29kZUlkKSByZXR1cm47XG4gICAgICAgICAgICBpZiAodGhpcy5wdXp6bGVTZWxlY3RlZENvZGVJZCA9PT0gc3QuaWQpIHtcbiAgICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjdXN0b21zX2NsZWFyJyk7XG4gICAgICAgICAgICAgIHRoaXMucHV6emxlTWF0Y2hlZElkcy5hZGQoc3QuaWQpO1xuICAgICAgICAgICAgICB0aGlzLnB1enpsZVNlbGVjdGVkQ29kZUlkID0gbnVsbDtcbiAgICAgICAgICAgICAgaWYgKHRoaXMucHV6emxlTWF0Y2hlZElkcy5zaXplID49IGhvbGQucGFpcnMubGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5zaW0ucmVzb2x2ZUN1c3RvbXNQdXp6bGUoc2hpcG1lbnRJZCk7XG4gICAgICAgICAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3YXJuaW5nJyk7XG4gICAgICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCd3cm9uZycpLCAzMjApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHN0YW1wc0NvbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcjYnRuLXB1enpsZS1iYWNrJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSB7IGtpbmQ6ICdjdXN0b21zJywgc2hpcG1lbnRJZCwgcHV6emxlQWN0aXZlOiBmYWxzZSB9O1xuICAgICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwua2luZCA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgY29uc3Qgd29uID0gQm9vbGVhbih0aGlzLnNpbS52aWN0b3J5KTtcbiAgICAgIGNvbnN0IHNjb3JlID0gdGhpcy5zaW0uY29tcHV0ZVNjb3JlKCk7XG4gICAgICBjb25zdCBpbW0gPSB0aGlzLnNpbS5nZXRHbG9iYWxJbW11bml0eSgpO1xuICAgICAgY29uc3QgeyBwcm90ZWN0ZWRDb3VudCwgdG90YWxDbGluaWNzIH0gPSB0aGlzLnNpbS5nZXRQcm90ZWN0ZWRDbGluaWNDb3VudCgpO1xuICAgICAgY29uc3QgY3VycmVudElkeCA9IFNDRU5BUklPUy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IHRoaXMuc2ltLnNjZW5hcmlvLmlkKTtcbiAgICAgIGNvbnN0IG5leHRTY2VuYXJpbyA9IFNDRU5BUklPU1tjdXJyZW50SWR4ICsgMV07XG5cbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxCb3guY2xhc3NOYW1lID0gYG1vZGFsLWJveCAke3dvbiA/ICd2aWN0b3J5JyA6ICdkZWZlYXQnfWA7XG4gICAgICB0aGlzLm1vZGFsQm94LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5cbiAgICAgICAgICA8c3Bhbj4ke3dvbiA/ICdIZXJkIEltbXVuaXR5IEFjaGlldmVkJyA6ICdDb2xkLUNoYWluIERlcGxldGVkJ308L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1iYWRnZSAke3dvbiA/ICdlbWVyYWxkJyA6ICdhbWJlcid9XCI+JHt3b24gPyAnU1VDQ0VTUycgOiAnTUlTU0lPTiBGQUlMRUQnfTwvc3Bhbj5cbiAgICAgICAgPC9oMj5cbiAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHt0aGlzLnNpbS5nYW1lT3ZlclJlYXNvbn08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkdsb2JhbCBJbW11bml0eTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbCBlbWVyYWxkXCI+JHtpbW19JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+UmVnaW9ucyBQcm90ZWN0ZWQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWwgY3lhblwiPiR7cHJvdGVjdGVkQ291bnR9IC8gJHt0b3RhbENsaW5pY3N9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5Eb3NlcyBEZWxpdmVyZWQgLyBTcG9pbGVkPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsXCI+JHt0aGlzLnNpbS5kZWxpdmVyZWREb3Nlc30gLyA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWRhbmdlcilcIj4ke3RoaXMuc2ltLnNwb2lsZWREb3Nlc308L3NwYW4+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5Mb2dpc3RpY3MgU2NvcmU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWwgY3lhblwiPiR7c2NvcmUudG9Mb2NhbGVTdHJpbmcoKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYWN0aW9uLXJvd1wiIGlkPVwiZ2FtZW92ZXItYWN0aW9uc1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3Qgcm93ID0gdGhpcy5tb2RhbEJveC5xdWVyeVNlbGVjdG9yKCcjZ2FtZW92ZXItYWN0aW9ucycpITtcblxuICAgICAgY29uc3QgYnRuUmVwbGF5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG5SZXBsYXkudHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuUmVwbGF5LmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgICBidG5SZXBsYXkudGV4dENvbnRlbnQgPSAnUmVwbGF5IE1pc3Npb24nO1xuICAgICAgYnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Rpc3BhdGNoJyk7XG4gICAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKHRoaXMuc2ltLnNjZW5hcmlvLmlkKTtcbiAgICAgIH0pO1xuICAgICAgcm93LmFwcGVuZENoaWxkKGJ0blJlcGxheSk7XG5cbiAgICAgIGlmICh3b24gJiYgbmV4dFNjZW5hcmlvKSB7XG4gICAgICAgIGNvbnN0IGJ0bk5leHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuTmV4dC50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bk5leHQuY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICAgICAgYnRuTmV4dC50ZXh0Q29udGVudCA9IGBOZXh0OiAke25leHRTY2VuYXJpby5uYW1lfWA7XG4gICAgICAgIGJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNwYXRjaCcpO1xuICAgICAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKG5leHRTY2VuYXJpby5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgICByb3cuYXBwZW5kQ2hpbGQoYnRuTmV4dCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGJ0bk1lbnUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bk1lbnUudHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuTWVudS5jbGFzc05hbWUgPSAnYnRuLXNlY29uZGFyeSc7XG4gICAgICBidG5NZW51LnRleHRDb250ZW50ID0gJ01pc3Npb24gU2VsZWN0JztcbiAgICAgIGJ0bk1lbnUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltLmxvYWRTY2VuYXJpbyh0aGlzLnNpbS5zY2VuYXJpby5pZCwgJ3RpdGxlJyk7XG4gICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICB9KTtcbiAgICAgIHJvdy5hcHBlbmRDaGlsZChidG5NZW51KTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUMvVUEsTUFBQUMsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN4RkEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sWUFBTixNQUFnQjtBQUFBLElBQ2I7QUFBQSxJQUNBLFNBQVM7QUFBQSxJQUNULGFBQWE7QUFBQSxJQUVyQixjQUFjO0FBQ1osV0FBSyxNQUFNLFlBQVk7QUFBQSxRQUNyQixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsTUFBTSxVQUF5QjtBQUM3QixVQUFJLEtBQUssT0FBUTtBQUNqQixXQUFLLFNBQVM7QUFDZCxZQUFNLEtBQUssSUFBSSxLQUFLO0FBQUEsUUFDbEIsS0FBSztBQUFBLFFBQ0wsVUFBVTtBQUFBLFFBQ1YsU0FBUztBQUFBLFFBQ1QsZUFBZTtBQUFBLFFBQ2YsYUFBYTtBQUFBLFFBQ2IsVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLG9CQUEwQjtBQUN4QixXQUFLLElBQUksT0FBTztBQUNoQixVQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGFBQUssYUFBYTtBQUNsQixhQUFLLElBQUksUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ25FO0FBQUEsSUFDRjtBQUFBLElBRUEsUUFDRSxLQVNBLFNBQVMsTUFDSDtBQUNOLFdBQUssSUFBSSxPQUFPO0FBQ2hCLFdBQUssSUFBSSxRQUFRLEtBQUssRUFBRSxRQUFRLFFBQVEsS0FBSyxDQUFDO0FBQUEsSUFDaEQ7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLGFBQU8sS0FBSyxJQUFJLFdBQVc7QUFBQSxJQUM3QjtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLElBQUksUUFBUTtBQUFBLElBQzFCO0FBQUEsRUFDRjs7O0FDL0RBLHNCQUFtQjs7O0FDRVosTUFBTSxjQUFjO0FBQ3BCLE1BQU0sZUFBZTtBQUVyQixNQUFNLGlCQUFpQjtBQUN2QixNQUFNLHdCQUF3QjtBQUM5QixNQUFNLGlCQUFpQjtBQUN2QixNQUFNLHdCQUF3QjtBQUM5QixNQUFNLHdCQUF3QjtBQUM5QixNQUFNLHNCQUFzQjtBQUM1QixNQUFNLHlCQUF5QjtBQUUvQixNQUFNLFlBQThCO0FBQUEsSUFDekM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLG1CQUFtQjtBQUFBLE1BQ25CLFlBQVk7QUFBQSxNQUNaLHNCQUFzQjtBQUFBLE1BQ3RCLGdCQUFnQjtBQUFBLE1BQ2hCLG9CQUFvQjtBQUFBLE1BQ3BCLGVBQWU7QUFBQSxNQUNmLE9BQU87QUFBQSxRQUNMO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFVBQ2hCLGlCQUFpQjtBQUFBLFFBQ25CO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsVUFDaEIsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGFBQWEsTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsSUFBSTtBQUFBLFFBQy9ILEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLG1CQUFtQixNQUFNLFFBQVEsY0FBYyxJQUFJLE1BQU0sSUFBSSxhQUFhLEdBQUc7QUFBQSxRQUNsSCxFQUFFLElBQUksTUFBTSxNQUFNLGVBQWUsSUFBSSxZQUFZLE1BQU0sUUFBUSxjQUFjLElBQUksTUFBTSxJQUFJLFlBQVksTUFBTSxhQUFhLEdBQUc7QUFBQSxRQUM3SCxFQUFFLElBQUksTUFBTSxNQUFNLGFBQWEsSUFBSSxnQkFBZ0IsTUFBTSxRQUFRLGNBQWMsR0FBRyxNQUFNLElBQUksWUFBWSxNQUFNLGFBQWEsSUFBSTtBQUFBLFFBQy9ILEVBQUUsSUFBSSxNQUFNLE1BQU0sYUFBYSxJQUFJLFlBQVksTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsR0FBRztBQUFBLFFBQzNILEVBQUUsSUFBSSxNQUFNLE1BQU0sYUFBYSxJQUFJLGNBQWMsTUFBTSxPQUFPLGNBQWMsSUFBSSxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsSUFBSTtBQUFBLFFBQy9ILEVBQUUsSUFBSSxNQUFNLE1BQU0sWUFBWSxJQUFJLG1CQUFtQixNQUFNLFFBQVEsY0FBYyxHQUFHLE1BQU0sSUFBSSxhQUFhLEdBQUc7QUFBQSxRQUM5RyxFQUFFLElBQUksTUFBTSxNQUFNLFlBQVksSUFBSSxnQkFBZ0IsTUFBTSxPQUFPLGNBQWMsSUFBSSxNQUFNLElBQUksYUFBYSxHQUFHO0FBQUEsUUFDM0csRUFBRSxJQUFJLE1BQU0sTUFBTSxZQUFZLElBQUksY0FBYyxNQUFNLE9BQU8sY0FBYyxJQUFJLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFBQSxRQUMxRyxFQUFFLElBQUksT0FBTyxNQUFNLGdCQUFnQixJQUFJLGNBQWMsTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLElBQUksYUFBYSxHQUFHO0FBQUEsTUFDL0c7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsZUFBZTtBQUFBLE1BQ2YsbUJBQW1CO0FBQUEsTUFDbkIsWUFBWTtBQUFBLE1BQ1osc0JBQXNCO0FBQUEsTUFDdEIsZ0JBQWdCO0FBQUEsTUFDaEIsb0JBQW9CO0FBQUEsTUFDcEIsZUFBZTtBQUFBLE1BQ2YsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsVUFDaEIsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFVBQ2hCLGlCQUFpQjtBQUFBLFFBQ25CO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsVUFDaEIsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGVBQWUsTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsSUFBSTtBQUFBLFFBQ2pJLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGdCQUFnQixNQUFNLFFBQVEsY0FBYyxJQUFJLE1BQU0sSUFBSSxZQUFZLE1BQU0sYUFBYSxHQUFHO0FBQUEsUUFDakksRUFBRSxJQUFJLE1BQU0sTUFBTSxlQUFlLElBQUksaUJBQWlCLE1BQU0sUUFBUSxjQUFjLEdBQUcsTUFBTSxJQUFJLGFBQWEsR0FBRztBQUFBLFFBQy9HLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGdCQUFnQixNQUFNLFFBQVEsY0FBYyxJQUFJLE1BQU0sSUFBSSxZQUFZLE1BQU0sYUFBYSxJQUFJO0FBQUEsUUFDbEksRUFBRSxJQUFJLE1BQU0sTUFBTSxpQkFBaUIsSUFBSSxZQUFZLE1BQU0sUUFBUSxjQUFjLElBQUksTUFBTSxJQUFJLFlBQVksTUFBTSxhQUFhLEdBQUc7QUFBQSxRQUMvSCxFQUFFLElBQUksTUFBTSxNQUFNLGVBQWUsSUFBSSxnQkFBZ0IsTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsSUFBSTtBQUFBLFFBQ2xJLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLFlBQVksTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsR0FBRztBQUFBLFFBQzdILEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGdCQUFnQixNQUFNLFFBQVEsY0FBYyxHQUFHLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFBQSxRQUMvRyxFQUFFLElBQUksTUFBTSxNQUFNLFlBQVksSUFBSSxnQkFBZ0IsTUFBTSxPQUFPLGNBQWMsSUFBSSxNQUFNLElBQUksYUFBYSxHQUFHO0FBQUEsUUFDM0csRUFBRSxJQUFJLE9BQU8sTUFBTSxZQUFZLElBQUksZUFBZSxNQUFNLE9BQU8sY0FBYyxHQUFHLE1BQU0sS0FBSyxlQUFlLElBQUksYUFBYSxJQUFJO0FBQUEsUUFDL0gsRUFBRSxJQUFJLE9BQU8sTUFBTSxnQkFBZ0IsSUFBSSxlQUFlLE1BQU0sT0FBTyxjQUFjLEdBQUcsTUFBTSxJQUFJLGFBQWEsR0FBRztBQUFBLE1BQ2hIO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLG1CQUFtQjtBQUFBLE1BQ25CLFlBQVk7QUFBQSxNQUNaLHNCQUFzQjtBQUFBLE1BQ3RCLGdCQUFnQjtBQUFBLE1BQ2hCLG9CQUFvQjtBQUFBLE1BQ3BCLGVBQWU7QUFBQSxNQUNmLE9BQU87QUFBQSxRQUNMO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFVBQ2hCLGlCQUFpQjtBQUFBLFFBQ25CO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsVUFDaEIsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxVQUNQLElBQUk7QUFBQSxVQUNKLElBQUk7QUFBQSxVQUNKLGdCQUFnQjtBQUFBLFVBQ2hCLFlBQVk7QUFBQSxVQUNaLGdCQUFnQjtBQUFBLFVBQ2hCLGlCQUFpQjtBQUFBLFFBQ25CO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sT0FBTztBQUFBLFVBQ1AsSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZ0JBQWdCO0FBQUEsVUFDaEIsWUFBWTtBQUFBLFVBQ1osZ0JBQWdCO0FBQUEsVUFDaEIsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixNQUFNO0FBQUEsVUFDTixPQUFPO0FBQUEsVUFDUCxJQUFJO0FBQUEsVUFDSixJQUFJO0FBQUEsVUFDSixnQkFBZ0I7QUFBQSxVQUNoQixZQUFZO0FBQUEsVUFDWixnQkFBZ0I7QUFBQSxVQUNoQixpQkFBaUI7QUFBQSxRQUNuQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGFBQWEsTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEtBQUssZUFBZSxJQUFJLGFBQWEsSUFBSTtBQUFBLFFBQy9ILEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGdCQUFnQixNQUFNLFFBQVEsY0FBYyxJQUFJLE1BQU0sSUFBSSxZQUFZLE1BQU0sYUFBYSxHQUFHO0FBQUEsUUFDakksRUFBRSxJQUFJLE1BQU0sTUFBTSxlQUFlLElBQUksaUJBQWlCLE1BQU0sUUFBUSxjQUFjLEtBQUssTUFBTSxJQUFJLGFBQWEsR0FBRztBQUFBLFFBQ2pILEVBQUUsSUFBSSxNQUFNLE1BQU0sZUFBZSxJQUFJLGdCQUFnQixNQUFNLFFBQVEsY0FBYyxJQUFJLE1BQU0sSUFBSSxZQUFZLE1BQU0sYUFBYSxJQUFJO0FBQUEsUUFDbEksRUFBRSxJQUFJLE1BQU0sTUFBTSxhQUFhLElBQUksa0JBQWtCLE1BQU0sT0FBTyxjQUFjLEdBQUcsTUFBTSxLQUFLLGVBQWUsSUFBSSxhQUFhLElBQUk7QUFBQSxRQUNsSSxFQUFFLElBQUksTUFBTSxNQUFNLGFBQWEsSUFBSSxjQUFjLE1BQU0sT0FBTyxjQUFjLEtBQUssTUFBTSxLQUFLLGVBQWUsSUFBSSxhQUFhLEdBQUc7QUFBQSxRQUMvSCxFQUFFLElBQUksTUFBTSxNQUFNLGFBQWEsSUFBSSxjQUFjLE1BQU0sT0FBTyxjQUFjLElBQUksTUFBTSxLQUFLLGVBQWUsSUFBSSxhQUFhLElBQUk7QUFBQSxRQUMvSCxFQUFFLElBQUksTUFBTSxNQUFNLGdCQUFnQixJQUFJLGNBQWMsTUFBTSxRQUFRLGNBQWMsR0FBRyxNQUFNLElBQUksWUFBWSxNQUFNLGFBQWEsR0FBRztBQUFBLFFBQy9ILEVBQUUsSUFBSSxNQUFNLE1BQU0saUJBQWlCLElBQUkscUJBQXFCLE1BQU0sT0FBTyxjQUFjLElBQUksTUFBTSxJQUFJLGFBQWEsR0FBRztBQUFBLFFBQ3JILEVBQUUsSUFBSSxPQUFPLE1BQU0sY0FBYyxJQUFJLHFCQUFxQixNQUFNLE9BQU8sY0FBYyxJQUFJLE1BQU0sSUFBSSxhQUFhLElBQUk7QUFBQSxRQUNwSCxFQUFFLElBQUksT0FBTyxNQUFNLGNBQWMsSUFBSSxnQkFBZ0IsTUFBTSxPQUFPLGNBQWMsTUFBTSxNQUFNLElBQUksYUFBYSxHQUFHO0FBQUEsUUFDaEgsRUFBRSxJQUFJLE9BQU8sTUFBTSxjQUFjLElBQUksY0FBYyxNQUFNLE9BQU8sY0FBYyxLQUFLLE1BQU0sS0FBSyxlQUFlLElBQUksYUFBYSxJQUFJO0FBQUEsUUFDbEksRUFBRSxJQUFJLE9BQU8sTUFBTSxnQkFBZ0IsSUFBSSxjQUFjLE1BQU0sT0FBTyxjQUFjLEtBQUssTUFBTSxJQUFJLGFBQWEsR0FBRztBQUFBLE1BQ2pIO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBRG5YQSxNQUFNLGVBQTBDO0FBQUEsSUFDOUMsS0FBSztBQUFBLElBQ0wsTUFBTTtBQUFBLElBQ04sS0FBSztBQUFBLEVBQ1A7QUFFTyxNQUFNLFdBQU4sY0FBdUIsY0FBQUMsUUFBTyxNQUFNO0FBQUEsSUFDakM7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGNBQXVDLG9CQUFJLElBQUk7QUFBQSxJQUMvQyxrQkFBK0Msb0JBQUksSUFBSTtBQUFBLElBQ3ZELGFBQTBCLENBQUM7QUFBQSxJQUUzQixhQUFhO0FBQUEsSUFDYixpQkFBaUI7QUFBQSxJQUNqQixjQUFjO0FBQUEsSUFFZCxVQUE0RyxDQUFDO0FBQUEsSUFFckgsY0FBYztBQUNaLFlBQU0sVUFBVTtBQUFBLElBQ2xCO0FBQUEsSUFFTyxlQUFlLEtBQTBCLFNBQTRCO0FBQzFFLFdBQUssTUFBTTtBQUNYLFdBQUssZUFBZTtBQUFBLElBQ3RCO0FBQUEsSUFFQSxVQUFnQjtBQUNkLFdBQUssS0FBSyxNQUFNLGFBQWEsa0NBQWtDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGNBQWMsK0JBQStCO0FBQzdELFdBQUssS0FBSyxNQUFNLGNBQWMsK0JBQStCO0FBQzdELFdBQUssS0FBSyxNQUFNLFlBQVksNkJBQTZCO0FBQ3pELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQUEsSUFDakU7QUFBQSxJQUVBLFNBQWU7QUFDYixXQUFLLFlBQVksTUFBTTtBQUN2QixXQUFLLGdCQUFnQixNQUFNO0FBQzNCLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssVUFBVSxDQUFDO0FBQ2hCLFdBQUssaUJBQWlCO0FBR3RCLFdBQUssUUFBUSxLQUFLLElBQUksTUFBTSxjQUFjLEtBQUssZUFBZSxLQUFLLFdBQVc7QUFDOUUsV0FBSyxNQUFNLGVBQWUsYUFBYSxZQUFZO0FBQ25ELFdBQUssTUFBTSxTQUFTLENBQUM7QUFHckIsV0FBSyxZQUFZLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQy9DLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQ25ELFdBQUssV0FBVyxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUM5QyxXQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFHNUMsV0FBSyxNQUFNLEdBQUcsZUFBZSxDQUFDLFVBQWdDLGtCQUFtRDtBQUMvRyxZQUFJLGNBQWMsV0FBVyxLQUFLLEtBQUssSUFBSSxXQUFXLFdBQVc7QUFDL0QsZUFBSyxJQUFJLFdBQVcsSUFBSTtBQUFBLFFBQzFCO0FBQUEsTUFDRixDQUFDO0FBRUQsWUFBTSxpQkFBaUIsQ0FBQyxPQUFpQixLQUFLLFdBQVcsRUFBRTtBQUMzRCxXQUFLLElBQUksR0FBRyxTQUFTLGNBQWM7QUFFbkMsWUFBTSxlQUFlLE1BQU0sS0FBSyxvQkFBb0I7QUFDcEQsVUFBSSxDQUFDLEtBQUssYUFBYTtBQUNyQixhQUFLLE1BQU0sR0FBRyxVQUFVLFlBQVk7QUFDcEMsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFFQSxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsYUFBSyxJQUFJLElBQUksU0FBUyxjQUFjO0FBQ3BDLGFBQUssTUFBTSxJQUFJLFVBQVUsWUFBWTtBQUNyQyxhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBRUQsV0FBSyx1QkFBdUI7QUFDNUIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxvQkFBb0I7QUFFekIsVUFBSSxLQUFLLGNBQWM7QUFDckIsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQUEsSUFFUSxzQkFBNEI7QUFDbEMsVUFBSSxDQUFDLEtBQUssU0FBUyxLQUFNO0FBQ3pCLFlBQU0sS0FBSyxLQUFLLE1BQU07QUFDdEIsWUFBTSxLQUFLLEtBQUssTUFBTTtBQUN0QixVQUFJLE1BQU0sS0FBSyxNQUFNLEVBQUc7QUFHeEIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxPQUFPLEtBQUssSUFBSSxRQUFRLE1BQU0sSUFBSTtBQUN4QyxZQUFNLFVBQVUsS0FBSyxJQUFJLFFBQVEsTUFBTTtBQUV2QyxZQUFNLFlBQVksS0FBSyxLQUFLLE9BQU8sVUFBVSxLQUFLLElBQUksTUFBTSxVQUFVLElBQUk7QUFFMUUsV0FBSyxRQUFRLEtBQUssUUFBUSxTQUFTO0FBQ25DLFdBQUssUUFBUSxLQUFLLFNBQVMsY0FBYyxLQUFLLGVBQWUsR0FBRztBQUFBLElBQ2xFO0FBQUEsSUFFUSx5QkFBK0I7QUFDckMsaUJBQVcsTUFBTSxLQUFLLFlBQVksT0FBTyxHQUFHO0FBQzFDLFdBQUcsVUFBVSxRQUFRO0FBQUEsTUFDdkI7QUFDQSxXQUFLLFlBQVksTUFBTTtBQUV2QixpQkFBVyxNQUFNLEtBQUssZ0JBQWdCLE9BQU8sR0FBRztBQUM5QyxXQUFHLFVBQVUsUUFBUTtBQUFBLE1BQ3ZCO0FBQ0EsV0FBSyxnQkFBZ0IsTUFBTTtBQUUzQixXQUFLLGlCQUFpQixLQUFLLElBQUksU0FBUztBQUV4QyxpQkFBVyxRQUFRLEtBQUssSUFBSSxNQUFNLE9BQU8sR0FBRztBQUMxQyxjQUFNLE1BQU0sS0FBSyxJQUFJLGdCQUFnQixLQUFLLEVBQUU7QUFDNUMsY0FBTSxZQUFZLEtBQUssSUFBSSxVQUFVLElBQUksR0FBRyxJQUFJLENBQUMsRUFBRSxTQUFTLENBQUM7QUFDN0QsY0FBTSxVQUFVLEtBQUssSUFBSSxTQUFTO0FBRWxDLGNBQU0sU0FDSixLQUFLLFNBQVMsVUFBVSxlQUFlLEtBQUssU0FBUyxRQUFRLGFBQWE7QUFDNUUsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxNQUFNO0FBQzFDLGNBQU0sYUFBYSxLQUFLLFNBQVMsVUFBVSxLQUFLLEtBQUssU0FBUyxRQUFRLEtBQUs7QUFDM0UsZUFBTyxlQUFlLFlBQVksVUFBVTtBQUU1QyxjQUFNLFVBQVUsS0FBSyxJQUFJLFNBQVM7QUFDbEMsY0FBTSxZQUFZLEtBQUssSUFDcEIsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFVBQ2pCLFlBQVk7QUFBQSxVQUNaLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLE9BQU87QUFBQSxRQUNULENBQUMsRUFDQSxVQUFVLEdBQUc7QUFFaEIsY0FBTSxZQUFZLEtBQUssSUFDcEIsS0FBSyxHQUFHLElBQUksS0FBSyxNQUFNO0FBQUEsVUFDdEIsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsT0FBTztBQUFBLFVBQ1AsaUJBQWlCO0FBQUEsVUFDakIsU0FBUyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUN4QixDQUFDLEVBQ0EsVUFBVSxLQUFLLENBQUM7QUFFbkIsa0JBQVUsSUFBSSxDQUFDLFNBQVMsUUFBUSxTQUFTLFdBQVcsU0FBUyxDQUFDO0FBRzlELGNBQU0sVUFBVSxLQUFLLElBQ2xCLEtBQUssR0FBRyxHQUFHLElBQUksRUFBRSxFQUNqQixVQUFVLEdBQUcsRUFDYixlQUFlLEVBQUUsZUFBZSxLQUFLLENBQUM7QUFDekMsZ0JBQVEsR0FBRyxlQUFlLE1BQU0sS0FBSyxjQUFjLEtBQUssRUFBRSxDQUFDO0FBQzNELGtCQUFVLElBQUksT0FBTztBQUVyQixhQUFLLFlBQVksSUFBSSxLQUFLLElBQUk7QUFBQSxVQUM1QjtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVRLHdCQUE4QjtBQUNwQyxpQkFBVyxLQUFLLEtBQUssWUFBWTtBQUMvQixVQUFFLE9BQU8sUUFBUTtBQUFBLE1BQ25CO0FBQ0EsV0FBSyxhQUFhLENBQUM7QUFFbkIsWUFBTSxTQUFTLE1BQU0sS0FBSyxLQUFLLElBQUksT0FBTyxPQUFPLENBQUM7QUFDbEQsWUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHLE9BQU8sTUFBTTtBQUM3QyxlQUFTLElBQUksR0FBRyxJQUFJLGFBQWEsS0FBSztBQUNwQyxjQUFNLElBQUksT0FBUSxJQUFJLElBQUssT0FBTyxNQUFNO0FBQ3hDLGNBQU0sTUFBTSxFQUFFLFNBQVMsUUFBUSxnQkFBZ0IsRUFBRSxTQUFTLFFBQVEsZUFBZTtBQUNqRixjQUFNLE1BQU0sS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDaEQsWUFBSSxlQUFlLEVBQUUsU0FBUyxRQUFRLEtBQUssSUFBSSxFQUFFLFNBQVMsUUFBUSxLQUFLLEVBQUU7QUFDekUsYUFBSyxXQUFXLEtBQUs7QUFBQSxVQUNuQixRQUFRO0FBQUEsVUFDUixVQUFXLElBQUksSUFBSyxPQUFPO0FBQUEsVUFDM0IsR0FBRyxJQUFJO0FBQUEsVUFDUCxPQUFPLEVBQUUsU0FBUyxRQUFRLE9BQU87QUFBQSxRQUNuQyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQWMsUUFBc0I7QUFDMUMsVUFBSSxLQUFLLElBQUksV0FBVyxVQUFXO0FBR25DLFVBQUksS0FBSyxJQUFJLGtCQUFrQixLQUFLLElBQUksbUJBQW1CLFFBQVE7QUFDakUsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLGNBQWM7QUFDekQsWUFBSSxVQUFVLE9BQU8sVUFBVSxHQUFHO0FBQ2hDLGdCQUFNLFdBQVcsS0FBSyxJQUFJLGtCQUFrQixPQUFPLEVBQUUsRUFBRSxLQUFLLENBQUMsTUFBTSxFQUFFLEtBQUssT0FBTyxNQUFNO0FBQ3ZGLGNBQUksVUFBVTtBQUNaLGtCQUFNLEtBQUssS0FBSyxJQUFJLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTSxFQUFFO0FBQ3pELGdCQUFJLEdBQUk7QUFBQSxVQUNWO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLElBQUksV0FBVyxNQUFNO0FBQUEsSUFDNUI7QUFBQSxJQUVRLFdBQVcsSUFBb0I7QUFDckMsVUFBSSxHQUFHLE1BQU0sVUFBYSxHQUFHLE1BQU0sUUFBVztBQUM1QyxjQUFNLFFBQ0osR0FBRyxTQUFTLFdBQVcsR0FBRyxTQUFTLG9CQUMvQixXQUNBLEdBQUcsU0FBUyxpQkFBaUIsR0FBRyxTQUFTLGlCQUN2QyxXQUNBLEdBQUcsU0FBUyxzQkFBc0IsR0FBRyxTQUFTLGtCQUM1QyxVQUNBO0FBRVYsYUFBSyxRQUFRLEtBQUs7QUFBQSxVQUNoQixHQUFHLEdBQUc7QUFBQSxVQUNOLEdBQUcsR0FBRztBQUFBLFVBQ04sUUFBUTtBQUFBLFVBQ1IsV0FBVyxHQUFHLFNBQVMscUJBQXFCLEtBQUs7QUFBQSxVQUNqRDtBQUFBLFVBQ0EsT0FBTztBQUFBLFFBQ1QsQ0FBQztBQUVELGFBQUsscUJBQXFCLEdBQUcsR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHLFNBQVMsS0FBSztBQUFBLE1BQzlEO0FBQUEsSUFDRjtBQUFBLElBRVEscUJBQXFCLEdBQVcsR0FBVyxTQUFpQixVQUF3QjtBQUMxRixZQUFNLFdBQVcsTUFBTSxTQUFTLFNBQVMsRUFBRSxFQUFFLFNBQVMsR0FBRyxHQUFHO0FBQzVELFlBQU0sTUFBTSxLQUFLLElBQ2QsS0FBSyxHQUFHLEdBQUcsU0FBUztBQUFBLFFBQ25CLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxRQUNQLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDeEIsQ0FBQyxFQUNBLFVBQVUsR0FBRyxFQUNiLFNBQVMsRUFBRTtBQUVkLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTO0FBQUEsUUFDVCxHQUFHLElBQUk7QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLE1BQU07QUFBQSxRQUNOLFlBQVksTUFBTSxJQUFJLFFBQVE7QUFBQSxNQUNoQyxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsT0FBTyxPQUFlLE9BQXFCO0FBQ3pDLFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxRQUFRLEdBQUk7QUFDeEMsV0FBSyxjQUFjLEtBQUssYUFBYSxRQUFRLE9BQU87QUFFcEQsVUFBSSxLQUFLLElBQUksU0FBUyxPQUFPLEtBQUssZ0JBQWdCO0FBQ2hELGFBQUssdUJBQXVCO0FBQzVCLGFBQUssc0JBQXNCO0FBQUEsTUFDN0I7QUFFQSxVQUFJLEtBQUssSUFBSSxXQUFXLFdBQVc7QUFDakMsYUFBSyxJQUFJLEtBQUssS0FBSztBQUFBLE1BQ3JCO0FBRUEsV0FBSyxXQUFXO0FBQ2hCLFdBQUssWUFBWTtBQUNqQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGlCQUFpQixLQUFLO0FBQzNCLFdBQUssV0FBVyxLQUFLO0FBQ3JCLFdBQUssWUFBWSxLQUFLO0FBQUEsSUFDeEI7QUFBQSxJQUVRLGlCQUFpQixPQUFxQjtBQUM1QyxZQUFNLFdBQVcsS0FBSyxJQUFJLFdBQVc7QUFDckMsWUFBTSxTQUFTLE1BQU0sS0FBSyxLQUFLLElBQUksT0FBTyxPQUFPLENBQUM7QUFDbEQsaUJBQVcsS0FBSyxLQUFLLFlBQVk7QUFDL0IsVUFBRSxPQUFPLFdBQVcsUUFBUTtBQUM1QixZQUFJLENBQUMsWUFBWSxPQUFPLFdBQVcsRUFBRztBQUN0QyxVQUFFLEtBQUssRUFBRSxJQUFJLFFBQVEsRUFBRSxTQUFTO0FBQ2hDLGNBQU0sSUFBSSxPQUFPLEVBQUUsV0FBVyxPQUFPLE1BQU07QUFDM0MsY0FBTSxLQUFLLEtBQUssSUFBSSxZQUFZLEdBQUcsRUFBRSxHQUFHLEtBQUs7QUFDN0MsVUFBRSxPQUFPLFlBQVksR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUMvQixVQUFFLE9BQU8sWUFBWSxHQUFHLEtBQUs7QUFBQSxNQUMvQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssVUFBVSxNQUFNO0FBQ3JCLFdBQUssY0FBYyxNQUFNO0FBRXpCLFlBQU0sZUFBZSxLQUFLLElBQUksaUJBQWlCLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLGNBQWMsSUFBSTtBQUM3RixZQUFNLDBCQUEwQixRQUFRLGdCQUFnQixhQUFhLFVBQVUsQ0FBQztBQUVoRixpQkFBVyxLQUFLLEtBQUssSUFBSSxPQUFPLE9BQU8sR0FBRztBQUN4QyxjQUFNLGdCQUNKLDRCQUE0QixFQUFFLFNBQVMsS0FBSyxJQUFJLGtCQUFrQixFQUFFLE9BQU8sS0FBSyxJQUFJO0FBQ3RGLGNBQU0sWUFBWSxLQUFLLElBQUksZUFBZSxFQUFFLEVBQUU7QUFDOUMsY0FBTSxZQUFZLFlBQVksV0FBVyxhQUFhLEVBQUUsSUFBSTtBQUM1RCxjQUFNLFFBQVEsZ0JBQWdCLE9BQU87QUFDckMsY0FBTSxZQUFZLGdCQUFnQixNQUFNO0FBRXhDLGNBQU0sUUFBUTtBQUNkLGFBQUssVUFBVSxVQUFVLFdBQVcsV0FBVyxLQUFLO0FBRXBELGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUU5QixjQUFJLEVBQUUsU0FBUyxTQUFTLElBQUksTUFBTSxFQUFHO0FBQ3JDLGNBQUksRUFBRSxTQUFTLFNBQVMsSUFBSSxNQUFNLEVBQUc7QUFFckMsZ0JBQU0sS0FBSyxLQUFLLElBQUksWUFBWSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQ25ELGdCQUFNLEtBQUssS0FBSyxJQUFJLFlBQVksSUFBSSxJQUFJLEtBQUssT0FBTyxLQUFLO0FBQ3pELGVBQUssVUFBVSxVQUFVO0FBQ3pCLGVBQUssVUFBVSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDaEMsZUFBSyxVQUFVLE9BQU8sR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUNoQyxlQUFLLFVBQVUsV0FBVztBQUFBLFFBQzVCO0FBR0EsWUFBSSxFQUFFLFlBQVk7QUFDaEIsZ0JBQU0sTUFBTSxLQUFLLElBQUksWUFBWSxHQUFHLEtBQUssS0FBSztBQUM5QyxlQUFLLFVBQVUsVUFBVSxRQUFVLElBQUk7QUFDdkMsZUFBSyxVQUFVLFVBQVUsR0FBRyxTQUFVLEdBQUc7QUFDekMsZUFBSyxVQUFVLFVBQVU7QUFDekIsZUFBSyxVQUFVLE9BQU8sSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDO0FBQ3RDLGVBQUssVUFBVSxPQUFPLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQztBQUN0QyxlQUFLLFVBQVUsT0FBTyxJQUFJLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFDdEMsZUFBSyxVQUFVLE9BQU8sSUFBSSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ3RDLGVBQUssVUFBVSxVQUFVO0FBQ3pCLGVBQUssVUFBVSxTQUFTO0FBQ3hCLGVBQUssVUFBVSxXQUFXO0FBQUEsUUFDNUI7QUFHQSxZQUFJLGVBQWU7QUFDakIsZ0JBQU0sVUFBVSxFQUFFLE9BQU8sS0FBSyxJQUFJO0FBQ2xDLG1CQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixrQkFBTSxLQUFLLEtBQUssYUFBYSxJQUFJLEtBQUs7QUFDdEMsa0JBQU0sS0FBSyxLQUFLLElBQUksWUFBWSxHQUFHLEdBQUcsT0FBTztBQUM3QyxpQkFBSyxjQUFjLFVBQVUsV0FBVyxJQUFJO0FBQzVDLGlCQUFLLGNBQWMsV0FBVyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUc7QUFBQSxVQUMvQztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBb0I7QUFDMUIsaUJBQVcsUUFBUSxLQUFLLElBQUksTUFBTSxPQUFPLEdBQUc7QUFDMUMsY0FBTSxLQUFLLEtBQUssWUFBWSxJQUFJLEtBQUssRUFBRTtBQUN2QyxZQUFJLENBQUMsR0FBSTtBQUVULGNBQU0sYUFBYSxLQUFLLElBQUksbUJBQW1CLEtBQUs7QUFDcEQsV0FBRyxRQUFRLE1BQU07QUFDakIsV0FBRyxRQUFRLE1BQU07QUFHakIsWUFBSSxZQUFZO0FBQ2QsZ0JBQU0sUUFBUSxLQUFLLEtBQUssSUFBSSxLQUFLLGFBQWEsS0FBSyxLQUFLLENBQUMsSUFBSTtBQUM3RCxhQUFHLFFBQVEsVUFBVSxLQUFLLFNBQVUsSUFBSTtBQUN4QyxhQUFHLFFBQVEsYUFBYSxHQUFHLEdBQUcsS0FBSztBQUNuQyxhQUFHLFFBQVEsVUFBVSxTQUFVLElBQUk7QUFDbkMsYUFBRyxRQUFRLFdBQVcsR0FBRyxHQUFHLEtBQUs7QUFBQSxRQUNuQztBQUdBLFlBQUksS0FBSyxTQUFTLFVBQVU7QUFDMUIsZ0JBQU0sU0FBUztBQUNmLGFBQUcsUUFBUSxVQUFVLEdBQUcsUUFBVSxHQUFHO0FBQ3JDLGFBQUcsUUFBUSxhQUFhLEdBQUcsR0FBRyxNQUFNO0FBRXBDLGdCQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxXQUFXLEdBQUcsQ0FBQztBQUN4RCxnQkFBTSxhQUFhLEtBQUssWUFBWSxLQUFLLGlCQUFpQixVQUFXO0FBQ3JFLGNBQUksTUFBTSxHQUFHO0FBQ1gsZUFBRyxRQUFRLFVBQVUsR0FBRyxZQUFZLENBQUM7QUFDckMsZUFBRyxRQUFRLFVBQVU7QUFDckIsZUFBRyxRQUFRLElBQUksR0FBRyxHQUFHLFFBQVEsQ0FBQyxLQUFLLEtBQUssR0FBRyxDQUFDLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSztBQUNsRixlQUFHLFFBQVEsV0FBVztBQUFBLFVBQ3hCO0FBR0EsZ0JBQU0sY0FBYyxDQUFDLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxLQUFLLEtBQUssaUJBQWlCO0FBQ3hFLGFBQUcsUUFBUSxVQUFVLEtBQUssVUFBVSxJQUFJO0FBQ3hDLGFBQUcsUUFBUSxVQUFVO0FBQ3JCLGFBQUcsUUFBUSxPQUFPLEtBQUssSUFBSSxXQUFXLEtBQUssU0FBUyxJQUFJLEtBQUssSUFBSSxXQUFXLEtBQUssU0FBUyxFQUFFO0FBQzVGLGFBQUcsUUFBUSxPQUFPLEtBQUssSUFBSSxXQUFXLEtBQUssU0FBUyxJQUFJLEtBQUssSUFBSSxXQUFXLEtBQUssU0FBUyxFQUFFO0FBQzVGLGFBQUcsUUFBUSxXQUFXO0FBR3RCLGFBQUcsUUFBUSxVQUFVLEtBQUssWUFBWSxLQUFLLGlCQUFpQixVQUFXLFNBQVUsQ0FBQztBQUNsRixhQUFHLFFBQVEsZ0JBQWdCLEdBQUcsS0FBSyxJQUFJLElBQUksQ0FBQztBQUM1QyxhQUFHLFVBQVUsWUFBWSxJQUFJLEdBQUcsRUFBRSxRQUFRLEdBQUcsS0FBSyxRQUFRLEdBQUc7QUFBQSxRQUMvRCxPQUFPO0FBRUwsZ0JBQU0sYUFBYSxLQUFLLFVBQVU7QUFDbEMsYUFBRyxRQUFRLFVBQVUsYUFBYSxVQUFXLFNBQVUsQ0FBQztBQUN4RCxhQUFHLFFBQVEsZ0JBQWdCLElBQUksS0FBSyxJQUFJLElBQUksQ0FBQztBQUM3QyxhQUFHLFVBQ0EsWUFBWSxJQUFJLEdBQUcsRUFDbkIsU0FBUyxhQUFhLFlBQVksU0FBUyxFQUMzQyxRQUFRLEdBQUcsS0FBSyxPQUFPLEVBQUU7QUFBQSxRQUM5QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsWUFBTSxZQUFZLElBQUksSUFBSSxLQUFLLElBQUksVUFBVSxJQUFJLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQztBQUM3RCxpQkFBVyxDQUFDLElBQUksR0FBRyxLQUFLLEtBQUssZ0JBQWdCLFFBQVEsR0FBRztBQUN0RCxZQUFJLENBQUMsVUFBVSxJQUFJLEVBQUUsR0FBRztBQUN0QixjQUFJLFVBQVUsUUFBUTtBQUN0QixlQUFLLGdCQUFnQixPQUFPLEVBQUU7QUFBQSxRQUNoQztBQUFBLE1BQ0Y7QUFFQSxpQkFBVyxLQUFLLEtBQUssSUFBSSxXQUFXO0FBQ2xDLFlBQUksTUFBTSxLQUFLLGdCQUFnQixJQUFJLEVBQUUsRUFBRTtBQUN2QyxZQUFJLENBQUMsS0FBSztBQUNSLGdCQUFNLEtBQUsscUJBQXFCLENBQUM7QUFDakMsZUFBSyxnQkFBZ0IsSUFBSSxFQUFFLElBQUksR0FBRztBQUFBLFFBQ3BDO0FBRUEsY0FBTSxLQUFLLEtBQUssSUFBSSxvQkFBb0IsQ0FBQztBQUN6QyxZQUFJLFVBQVUsWUFBWSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBRXBDLGNBQU0sYUFDSixFQUFFLFNBQVMsUUFBUSxnQkFBZ0IsRUFBRSxTQUFTLFFBQVEsZUFBZTtBQUN2RSxZQUFJLElBQUksT0FBTyxRQUFRLFFBQVEsWUFBWTtBQUN6QyxjQUFJLE9BQU8sV0FBVyxVQUFVO0FBQUEsUUFDbEM7QUFDQSxZQUFJLE9BQU8sZUFBZSxFQUFFLFNBQVMsUUFBUSxLQUFLLElBQUksRUFBRSxTQUFTLFFBQVEsS0FBSyxFQUFFO0FBQ2hGLFlBQUksT0FBTyxZQUFZLEdBQUcsS0FBSztBQUcvQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsRUFBRSxtQkFBbUIsRUFBRSxlQUFlLENBQUM7QUFDN0UsY0FBTSxlQUFlLFFBQVEsT0FBTyxVQUFXLFFBQVEsT0FBTyxXQUFXO0FBQ3pFLGNBQU0sYUFBYSxLQUFLLElBQUksdUJBQXVCLEVBQUU7QUFFckQsWUFBSSxTQUFTLE1BQU07QUFDbkIsWUFBSSxZQUFZO0FBQ2QsY0FBSSxTQUFTLFVBQVUsS0FBSyxTQUFVLElBQUk7QUFDMUMsY0FBSSxTQUFTLGFBQWEsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUNwQztBQUdBLFlBQUksU0FBUyxVQUFVLFFBQVUsSUFBSTtBQUNyQyxZQUFJLFNBQVMsZ0JBQWdCLEtBQUssS0FBSyxJQUFJLElBQUksQ0FBQztBQUNoRCxZQUFJLFNBQVMsVUFBVSxLQUFLLGNBQWMsR0FBRztBQUM3QyxZQUFJLFNBQVMsa0JBQWtCLEtBQUssS0FBSyxJQUFJLElBQUksQ0FBQztBQUdsRCxZQUFJLFNBQVMsVUFBVSxjQUFjLElBQUk7QUFDekMsWUFBSSxTQUFTLGdCQUFnQixLQUFLLEtBQUssS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLEdBQUcsR0FBRyxHQUFHO0FBRXRFLGNBQU0sV0FBVyxNQUFNLGFBQWEsU0FBUyxFQUFFLEVBQUUsU0FBUyxHQUFHLEdBQUc7QUFDaEUsWUFBSSxVQUFVLFNBQVMsUUFBUSxFQUFFLFFBQVEsR0FBRyxFQUFFLGlCQUFpQixRQUFRLENBQUMsQ0FBQyxHQUFHO0FBRzVFLFlBQUksRUFBRSxXQUFXLGtCQUFrQjtBQUNqQyxjQUFJLFVBQVUsV0FBVyxJQUFJLEVBQUUsUUFBUSxRQUFRLEVBQUUsbUJBQW1CLFNBQVM7QUFBQSxRQUMvRSxXQUFXLEVBQUUsV0FBVyxnQkFBZ0I7QUFDdEMsY0FBSSxVQUFVLFdBQVcsSUFBSSxFQUFFLFFBQVEsU0FBUyxFQUFFLG1CQUFtQixTQUFTO0FBQUEsUUFDaEYsT0FBTztBQUNMLGNBQUksVUFBVSxXQUFXLEtBQUs7QUFBQSxRQUNoQztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBcUIsR0FBa0M7QUFDN0QsWUFBTSxZQUFZLEtBQUssSUFBSSxVQUFVLEdBQUcsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUN0RCxZQUFNLE1BQU0sRUFBRSxTQUFTLFFBQVEsZ0JBQWdCLEVBQUUsU0FBUyxRQUFRLGVBQWU7QUFDakYsWUFBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxHQUFHO0FBQ3ZDLFlBQU0sV0FBVyxLQUFLLElBQUksU0FBUztBQUNuQyxZQUFNLFlBQVksS0FBSyxJQUNwQixLQUFLLEdBQUcsS0FBSyxJQUFJO0FBQUEsUUFDaEIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRztBQUVoQixZQUFNLFlBQVksS0FBSyxJQUNwQixLQUFLLEdBQUcsSUFBSSxJQUFJO0FBQUEsUUFDZixZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsUUFDWCxPQUFPO0FBQUEsUUFDUCxpQkFBaUI7QUFBQSxRQUNqQixTQUFTLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCLENBQUMsRUFDQSxVQUFVLEdBQUcsRUFDYixXQUFXLEtBQUs7QUFFbkIsWUFBTSxVQUFVLEtBQUssSUFDbEIsS0FBSyxHQUFHLEdBQUcsSUFBSSxFQUFFLEVBQ2pCLFVBQVUsR0FBRyxFQUNiLGVBQWUsRUFBRSxlQUFlLEtBQUssQ0FBQztBQUN6QyxjQUFRLEdBQUcsZUFBZSxNQUFNO0FBQzlCLGFBQUssSUFBSSxlQUFlLEVBQUUsRUFBRTtBQUFBLE1BQzlCLENBQUM7QUFFRCxnQkFBVSxJQUFJLENBQUMsUUFBUSxVQUFVLFdBQVcsV0FBVyxPQUFPLENBQUM7QUFDL0QsYUFBTyxFQUFFLFdBQVcsUUFBUSxVQUFVLFdBQVcsVUFBVTtBQUFBLElBQzdEO0FBQUEsSUFFUSxXQUFXLE9BQXFCO0FBQ3RDLFdBQUssU0FBUyxNQUFNO0FBQ3BCLFlBQU0sTUFBTSxLQUFLLGFBQWEsS0FBSyxLQUFLO0FBQ3hDLGlCQUFXLE1BQU0sS0FBSyxJQUFJLFFBQVE7QUFDaEMsY0FBTSxRQUFRLEtBQUssSUFBSSxNQUFNLEdBQUcsaUJBQWlCLENBQUM7QUFDbEQsYUFBSyxTQUFTLFVBQVUsVUFBVSxPQUFPLEtBQUs7QUFDOUMsYUFBSyxTQUFTLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQ3ZDLGFBQUssU0FBUyxVQUFVLEtBQUssVUFBVSxPQUFPLEtBQUs7QUFDbkQsaUJBQVMsTUFBTSxHQUFHLE1BQU0sR0FBRyxPQUFPO0FBQ2hDLGdCQUFNLFNBQVMsTUFBTyxNQUFNLEtBQUssS0FBSyxJQUFLO0FBQzNDLGVBQUssU0FBUyxVQUFVO0FBQ3hCLGVBQUssU0FBUyxJQUFJLEdBQUcsR0FBRyxHQUFHLEdBQUcsSUFBSSxRQUFRLFNBQVMsTUFBTSxLQUFLO0FBQzlELGVBQUssU0FBUyxXQUFXO0FBQUEsUUFDM0I7QUFDQSxhQUFLLFNBQVMsVUFBVSxHQUFHLFNBQVUsT0FBTyxLQUFLO0FBQ2pELGFBQUssU0FBUyxhQUFhLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLElBQUksTUFBTSxDQUFDLElBQUksQ0FBQztBQUFBLE1BQ25FO0FBQ0EsV0FBSztBQUFBLElBQ1A7QUFBQSxJQUVRLFlBQVksT0FBcUI7QUFDdkMsV0FBSyxNQUFNLE1BQU07QUFDakIsZUFBUyxJQUFJLEtBQUssUUFBUSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDakQsY0FBTSxLQUFLLEtBQUssUUFBUSxDQUFDO0FBQ3pCLFdBQUcsVUFBVSxRQUFRO0FBQ3JCLFdBQUcsUUFBUSxLQUFLLElBQUksR0FBRyxJQUFJLEdBQUcsU0FBUyxHQUFHLFNBQVM7QUFDbkQsWUFBSSxHQUFHLFNBQVMsTUFBTTtBQUNwQixlQUFLLFFBQVEsT0FBTyxHQUFHLENBQUM7QUFDeEI7QUFBQSxRQUNGO0FBQ0EsYUFBSyxNQUFNLFVBQVUsR0FBRyxHQUFHLE9BQU8sR0FBRyxLQUFLO0FBQzFDLGFBQUssTUFBTSxhQUFhLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxNQUFNO0FBQUEsTUFDL0M7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FFcmtCQSxxQkFBeUI7QUFHekIsTUFBTyx3QkFBUSxhQUFBQzs7O0FDNEJmLE1BQU0sb0JBQTREO0FBQUEsSUFDaEUsRUFBRSxNQUFNLFlBQVksT0FBTyxrQkFBa0I7QUFBQSxJQUM3QyxFQUFFLE1BQU0sV0FBVyxPQUFPLHNCQUFzQjtBQUFBLElBQ2hELEVBQUUsTUFBTSxhQUFhLE9BQU8saUJBQWlCO0FBQUEsSUFDN0MsRUFBRSxNQUFNLFdBQVcsT0FBTyxvQkFBb0I7QUFBQSxJQUM5QyxFQUFFLE1BQU0sWUFBWSxPQUFPLG1CQUFtQjtBQUFBLElBQzlDLEVBQUUsTUFBTSxXQUFXLE9BQU8scUJBQXFCO0FBQUEsRUFDakQ7QUFHTyxNQUFNLHdCQUF3QjtBQUU5QixNQUFNLHNCQUFOLGNBQWtDLHNCQUd0QztBQUFBLElBQ00sU0FBcUI7QUFBQSxJQUNyQixXQUEyQixVQUFVLENBQUM7QUFBQSxJQUN0QyxRQUFnQyxvQkFBSSxJQUFJO0FBQUEsSUFDeEMsU0FBc0Msb0JBQUksSUFBSTtBQUFBLElBQzlDLFlBQTZCLENBQUM7QUFBQSxJQUM5QixTQUF1QixDQUFDO0FBQUEsSUFDeEIsZUFBOEMsb0JBQUksSUFBSTtBQUFBLElBRXRELFFBQVE7QUFBQSxJQUNSLGVBQWU7QUFBQSxJQUNmLFNBQVM7QUFBQSxJQUNULFFBQWU7QUFBQSxJQUVmLGlCQUFnQztBQUFBLElBQ2hDLHFCQUFvQztBQUFBLElBRXBDLGlCQUFpQjtBQUFBLElBQ2pCLGVBQWU7QUFBQSxJQUNmLG9CQUFvQjtBQUFBLElBQ3BCLHFCQUFxQjtBQUFBLElBQ3JCLFVBQTBCO0FBQUEsSUFDMUIsaUJBQWlCO0FBQUEsSUFFaEIsa0JBQWtCO0FBQUEsSUFDbEIsZUFBZTtBQUFBLElBQ2YsZ0JBQWdCO0FBQUEsSUFDaEIsV0FBVztBQUFBLElBRW5CLGNBQWM7QUFDWixZQUFNO0FBQ04sV0FBSyxhQUFhLFVBQVUsQ0FBQyxFQUFFLElBQUksT0FBTztBQUFBLElBQzVDO0FBQUEsSUFFUSxPQUFlO0FBRXJCLFdBQUssV0FBWSxLQUFLLFdBQVcsVUFBVSxlQUFnQjtBQUMzRCxhQUFPLEtBQUssV0FBVztBQUFBLElBQ3pCO0FBQUEsSUFFTyxhQUFhLFlBQW9CLGVBQTJCLFdBQWlCO0FBQ2xGLFlBQU0sUUFBUSxVQUFVLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxVQUFVLEtBQUssVUFBVSxDQUFDO0FBQ3ZFLFdBQUssV0FBVztBQUNoQixXQUFLLFNBQVM7QUFDZCxXQUFLLE1BQU0sTUFBTTtBQUNqQixXQUFLLE9BQU8sTUFBTTtBQUNsQixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssYUFBYSxNQUFNO0FBRXhCLGlCQUFXLEtBQUssTUFBTSxPQUFPO0FBQzNCLGFBQUssTUFBTSxJQUFJLEVBQUUsSUFBSTtBQUFBLFVBQ25CLEdBQUc7QUFBQSxVQUNILFNBQVMsRUFBRTtBQUFBLFVBQ1gsVUFBVSxFQUFFLG1CQUFtQjtBQUFBLFVBQy9CLGtCQUFrQjtBQUFBLFVBQ2xCLGVBQWU7QUFBQSxRQUNqQixDQUFDO0FBQUEsTUFDSDtBQUNBLGlCQUFXLEtBQUssTUFBTSxRQUFRO0FBQzVCLGFBQUssT0FBTyxJQUFJLEVBQUUsSUFBSSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsTUFDaEM7QUFFQSxXQUFLLFFBQVEsTUFBTTtBQUNuQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRO0FBQ2IsV0FBSyxpQkFBaUIsaUJBQWlCLFlBQVksTUFBTSxNQUFNLENBQUMsRUFBRSxLQUFLO0FBQ3ZFLFdBQUsscUJBQXFCO0FBRTFCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssZUFBZTtBQUNwQixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLHFCQUFxQjtBQUMxQixXQUFLLFVBQVU7QUFDZixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssTUFBTSxxQkFBcUIsSUFBSTtBQUNsRSxXQUFLLFdBQVcsUUFBUSxXQUFXLFNBQVM7QUFFNUMsV0FBSyxLQUFLLFNBQVM7QUFBQSxJQUNyQjtBQUFBLElBRU8sZ0JBQWdCLFFBQTBDO0FBQy9ELFlBQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxNQUFNO0FBQy9CLFVBQUksQ0FBQyxFQUFHLFFBQU8sRUFBRSxHQUFHLGNBQWMsS0FBSyxHQUFHLGVBQWUsSUFBSTtBQUM3RCxhQUFPLEVBQUUsR0FBRyxFQUFFLEtBQUssYUFBYSxHQUFHLEVBQUUsS0FBSyxhQUFhO0FBQUEsSUFDekQ7QUFBQSxJQUVPLGlCQUNMLE9BQ0EsVUFBVSxPQUNrRTtBQUM1RSxZQUFNLElBQUksS0FBSyxnQkFBZ0IsVUFBVSxNQUFNLEtBQUssTUFBTSxJQUFJO0FBQzlELFlBQU0sSUFBSSxLQUFLLGdCQUFnQixVQUFVLE1BQU0sT0FBTyxNQUFNLEVBQUU7QUFDOUQsWUFBTSxNQUFNLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDekIsWUFBTSxNQUFNLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDekIsWUFBTSxLQUFLLEVBQUUsSUFBSSxFQUFFO0FBQ25CLFlBQU0sS0FBSyxFQUFFLElBQUksRUFBRTtBQUNuQixZQUFNLE1BQU0sS0FBSyxNQUFNLElBQUksRUFBRSxLQUFLO0FBQ2xDLFlBQU0sS0FBSyxDQUFDLEtBQUs7QUFDakIsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxVQUFVLE1BQU0sZUFBZSxNQUFNLFVBQVUsS0FBSztBQUMxRCxhQUFPO0FBQUEsUUFDTCxJQUFJLEVBQUU7QUFBQSxRQUNOLElBQUksRUFBRTtBQUFBLFFBQ04sSUFBSSxLQUFLLEtBQUs7QUFBQSxRQUNkLElBQUksS0FBSyxLQUFLO0FBQUEsUUFDZCxJQUFJLEVBQUU7QUFBQSxRQUNOLElBQUksRUFBRTtBQUFBLE1BQ1I7QUFBQSxJQUNGO0FBQUEsSUFFTyxZQUFZLE9BQXVCLEdBQVcsVUFBVSxPQUFtQjtBQUNoRixZQUFNLElBQUksS0FBSyxpQkFBaUIsT0FBTyxPQUFPO0FBQzlDLFlBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUM7QUFDcEMsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxJQUFJLE1BQU0sTUFBTSxFQUFFLEtBQUssSUFBSSxNQUFNLElBQUksRUFBRSxLQUFLLElBQUksSUFBSSxFQUFFO0FBQzVELFlBQU0sSUFBSSxNQUFNLE1BQU0sRUFBRSxLQUFLLElBQUksTUFBTSxJQUFJLEVBQUUsS0FBSyxJQUFJLElBQUksRUFBRTtBQUM1RCxZQUFNLEtBQUssSUFBSSxPQUFPLEVBQUUsS0FBSyxFQUFFLE1BQU0sSUFBSSxLQUFLLEVBQUUsS0FBSyxFQUFFO0FBQ3ZELFlBQU0sS0FBSyxJQUFJLE9BQU8sRUFBRSxLQUFLLEVBQUUsTUFBTSxJQUFJLEtBQUssRUFBRSxLQUFLLEVBQUU7QUFDdkQsYUFBTyxFQUFFLEdBQUcsR0FBRyxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUUsRUFBRTtBQUFBLElBQzNDO0FBQUEsSUFFTyxvQkFBb0IsR0FBOEI7QUFDdkQsWUFBTSxJQUFJLEtBQUssT0FBTyxJQUFJLEVBQUUsT0FBTztBQUNuQyxVQUFJLENBQUMsRUFBRyxRQUFPLEVBQUUsR0FBRyxjQUFjLEtBQUssR0FBRyxlQUFlLEtBQUssT0FBTyxFQUFFO0FBQ3ZFLFlBQU0sVUFBVSxFQUFFLFNBQVMsRUFBRTtBQUM3QixhQUFPLEtBQUssWUFBWSxHQUFHLEVBQUUsVUFBVSxPQUFPO0FBQUEsSUFDaEQ7QUFBQSxJQUVPLGtCQUFrQixRQUFtRTtBQUMxRixZQUFNLFNBQTRELENBQUM7QUFDbkUsaUJBQVcsS0FBSyxLQUFLLE9BQU8sT0FBTyxHQUFHO0FBQ3BDLFlBQUksRUFBRSxTQUFTLFFBQVE7QUFDckIsZ0JBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxFQUFFLEVBQUU7QUFDaEMsY0FBSSxLQUFNLFFBQU8sS0FBSyxFQUFFLE9BQU8sR0FBRyxLQUFLLENBQUM7QUFBQSxRQUMxQyxXQUFXLEVBQUUsT0FBTyxRQUFRO0FBQzFCLGdCQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksRUFBRSxJQUFJO0FBQ2xDLGNBQUksS0FBTSxRQUFPLEtBQUssRUFBRSxPQUFPLEdBQUcsS0FBSyxDQUFDO0FBQUEsUUFDMUM7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGVBQWUsU0FBMEI7QUFDOUMsYUFBTyxLQUFLLE9BQU8sS0FBSyxDQUFDLE9BQU8sR0FBRyxZQUFZLE9BQU87QUFBQSxJQUN4RDtBQUFBLElBRU8sV0FBVyxRQUE2QjtBQUM3QyxXQUFLLGlCQUFpQjtBQUN0QixVQUFJLFFBQVE7QUFDVixhQUFLLHFCQUFxQjtBQUFBLE1BQzVCO0FBQ0EsV0FBSyxLQUFLLFNBQVM7QUFBQSxJQUNyQjtBQUFBLElBRU8sZUFBZSxZQUFpQztBQUNyRCxXQUFLLHFCQUFxQjtBQUMxQixVQUFJLFlBQVk7QUFDZCxhQUFLLGlCQUFpQjtBQUFBLE1BQ3hCO0FBQ0EsV0FBSyxLQUFLLFNBQVM7QUFBQSxJQUNyQjtBQUFBLElBRU8sU0FBUyxRQUFnQixTQUEwQjtBQUN4RCxVQUFJLEtBQUssV0FBVyxVQUFXLFFBQU87QUFDdEMsWUFBTSxTQUFTLEtBQUssTUFBTSxJQUFJLE1BQU07QUFDcEMsWUFBTSxRQUFRLEtBQUssT0FBTyxJQUFJLE9BQU87QUFDckMsVUFBSSxDQUFDLFVBQVUsQ0FBQyxNQUFPLFFBQU87QUFDOUIsVUFBSSxPQUFPLFdBQVcsRUFBRyxRQUFPO0FBQ2hDLFVBQUksS0FBSyxRQUFRLE1BQU0sS0FBTSxRQUFPO0FBRXBDLFlBQU0sT0FBTyxNQUFNLFNBQVMsU0FBUyxNQUFNLEtBQUssTUFBTSxPQUFPLFNBQVMsTUFBTSxPQUFPO0FBQ25GLFVBQUksQ0FBQyxLQUFNLFFBQU87QUFFbEIsYUFBTyxXQUFXO0FBQ2xCLFdBQUssU0FBUyxNQUFNO0FBQ3BCLFdBQUsscUJBQXFCO0FBRTFCLFlBQU0sV0FBMEI7QUFBQSxRQUM5QixJQUFJLE9BQU8sS0FBSyxpQkFBaUI7QUFBQSxRQUNqQyxTQUFTLE1BQU07QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFFBQ0EsTUFBTSxNQUFNO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixjQUFjLE1BQU07QUFBQSxRQUNwQixrQkFBa0IsS0FBSyxTQUFTO0FBQUEsUUFDaEMsaUJBQWlCLEtBQUssU0FBUztBQUFBLFFBQy9CLE9BQU8sS0FBSyxTQUFTO0FBQUEsUUFDckIsUUFBUTtBQUFBLFFBQ1IsZ0JBQWdCO0FBQUEsUUFDaEIsZ0JBQWdCO0FBQUEsUUFDaEIsZUFBZTtBQUFBLFFBQ2YsY0FBYztBQUFBLE1BQ2hCO0FBRUEsV0FBSyxVQUFVLEtBQUssUUFBUTtBQUM1QixZQUFNLE1BQU0sS0FBSyxnQkFBZ0IsTUFBTTtBQUN2QyxZQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksSUFBSTtBQUNoQyxXQUFLLEtBQUssU0FBUztBQUFBLFFBQ2pCLE1BQU07QUFBQSxRQUNOLFNBQVMsY0FBYyxNQUFNLEtBQUssWUFBWSxDQUFDLGFBQWEsTUFBTSxRQUFRLElBQUk7QUFBQSxRQUM5RSxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsWUFBWSxTQUFTO0FBQUEsTUFDdkIsQ0FBQztBQUNELFdBQUssS0FBSyxTQUFTO0FBQ25CLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxpQkFBaUIsU0FBMEI7QUFDaEQsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFlBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxPQUFPO0FBQ25DLFVBQUksQ0FBQyxRQUFRLEtBQUssU0FBUyxRQUFTLFFBQU87QUFDM0MsVUFBSSxLQUFLLFFBQVEsb0JBQXFCLFFBQU87QUFDN0MsV0FBSyxTQUFTO0FBQ2QsV0FBSyxXQUFXO0FBQ2hCLFlBQU0sTUFBTSxLQUFLLGdCQUFnQixPQUFPO0FBQ3hDLFdBQUssS0FBSyxTQUFTO0FBQUEsUUFDakIsTUFBTTtBQUFBLFFBQ04sU0FBUyxxQkFBcUIsS0FBSyxJQUFJO0FBQUEsUUFDdkMsR0FBRyxJQUFJO0FBQUEsUUFDUCxHQUFHLElBQUk7QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLFVBQVU7QUFBQSxNQUNaLENBQUM7QUFDRCxXQUFLLEtBQUssU0FBUztBQUNuQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sa0JBQWtCLFlBQTZCO0FBQ3BELFVBQUksS0FBSyxXQUFXLFVBQVcsUUFBTztBQUN0QyxZQUFNLElBQUksS0FBSyxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxVQUFVO0FBQzFELFVBQUksQ0FBQyxLQUFLLEtBQUssUUFBUSxlQUFnQixRQUFPO0FBQzlDLFdBQUssU0FBUztBQUNkLFFBQUUsbUJBQW1CLEtBQUssSUFBSSxFQUFFLGlCQUFpQixFQUFFLG1CQUFtQixxQkFBcUI7QUFDM0YsUUFBRSxnQkFBZ0I7QUFDbEIsWUFBTSxNQUFNLEtBQUssb0JBQW9CLENBQUM7QUFDdEMsV0FBSyxLQUFLLFNBQVM7QUFBQSxRQUNqQixNQUFNO0FBQUEsUUFDTixTQUFTLGlCQUFpQixxQkFBcUI7QUFBQSxRQUMvQyxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsWUFBWSxFQUFFO0FBQUEsUUFDZCxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxLQUFLLFNBQVM7QUFDbkIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLGtCQUFrQixZQUE2QjtBQUNwRCxVQUFJLEtBQUssV0FBVyxVQUFXLFFBQU87QUFDdEMsWUFBTSxNQUFNLEtBQUssVUFBVSxVQUFVLENBQUMsT0FBTyxHQUFHLE9BQU8sVUFBVTtBQUNqRSxVQUFJLFFBQVEsTUFBTSxLQUFLLFFBQVEsZUFBZ0IsUUFBTztBQUN0RCxZQUFNLElBQUksS0FBSyxVQUFVLEdBQUc7QUFDNUIsV0FBSyxTQUFTO0FBR2QsWUFBTSxNQUFNLEtBQUssb0JBQW9CLENBQUM7QUFDdEMsVUFBSSxVQUE0QjtBQUNoQyxVQUFJLFdBQVc7QUFDZixpQkFBVyxLQUFLLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDbkMsWUFBSSxFQUFFLFNBQVMsU0FBUyxFQUFFLFNBQVMsU0FBUztBQUMxQyxnQkFBTSxLQUFLLEtBQUssZ0JBQWdCLEVBQUUsRUFBRTtBQUNwQyxnQkFBTSxJQUFJLEtBQUssTUFBTSxHQUFHLElBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFDL0MsY0FBSSxJQUFJLFVBQVU7QUFDaEIsdUJBQVc7QUFDWCxzQkFBVTtBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFlBQU0sZ0JBQWdCLEtBQUssTUFBTSxFQUFFLFFBQVEsR0FBRztBQUM5QyxZQUFNLFlBQVksRUFBRSxRQUFRO0FBQzVCLFdBQUssZ0JBQWdCO0FBR3JCLFVBQUksU0FBUztBQUNYLGdCQUFRLFdBQVc7QUFBQSxNQUNyQjtBQUVBLFdBQUssYUFBYSxPQUFPLEVBQUUsRUFBRTtBQUM3QixXQUFLLFVBQVUsT0FBTyxLQUFLLENBQUM7QUFDNUIsVUFBSSxLQUFLLHVCQUF1QixFQUFFLElBQUk7QUFDcEMsYUFBSyxxQkFBcUI7QUFBQSxNQUM1QjtBQUVBLFdBQUssS0FBSyxTQUFTO0FBQUEsUUFDakIsTUFBTTtBQUFBLFFBQ04sU0FBUyxnQ0FBZ0MsU0FBUyxRQUFRLEtBQUs7QUFBQSxRQUMvRCxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsVUFBVTtBQUFBLE1BQ1osQ0FBQztBQUNELFdBQUssY0FBYztBQUNuQixXQUFLLEtBQUssU0FBUztBQUNuQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8saUJBQWlCLFlBQTZCO0FBQ25ELFlBQU0sSUFBSSxLQUFLLFVBQVUsS0FBSyxDQUFDLE9BQU8sR0FBRyxPQUFPLFVBQVU7QUFDMUQsVUFBSSxDQUFDLEtBQUssRUFBRSxXQUFXLGlCQUFrQixRQUFPO0FBQ2hELFFBQUUsZUFBZTtBQUNqQixXQUFLLEtBQUssU0FBUztBQUNuQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sb0JBQW9CLFlBQTZCO0FBQ3RELFlBQU0sSUFBSSxLQUFLLFVBQVUsS0FBSyxDQUFDLE9BQU8sR0FBRyxPQUFPLFVBQVU7QUFDMUQsVUFBSSxDQUFDLEtBQUssRUFBRSxXQUFXLGlCQUFrQixRQUFPO0FBQ2hELFVBQUksS0FBSyxRQUFRLHNCQUF1QixRQUFPO0FBQy9DLFlBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxFQUFFLE9BQU87QUFDdkMsVUFBSSxDQUFDLE1BQU8sUUFBTztBQUVuQixXQUFLLFNBQVM7QUFDZCxRQUFFLE9BQU87QUFDVCxRQUFFLGlCQUFpQjtBQUNuQixRQUFFLFNBQVM7QUFDWCxRQUFFLGVBQWU7QUFDakIsUUFBRSxlQUFlLE1BQU0saUJBQWlCLEtBQUssTUFBTSxNQUFNLGVBQWUsR0FBRztBQUUzRSxZQUFNLE1BQU0sS0FBSyxvQkFBb0IsQ0FBQztBQUN0QyxXQUFLLEtBQUssU0FBUztBQUFBLFFBQ2pCLE1BQU07QUFBQSxRQUNOLFNBQVM7QUFBQSxRQUNULEdBQUcsSUFBSTtBQUFBLFFBQ1AsR0FBRyxJQUFJO0FBQUEsUUFDUCxZQUFZLEVBQUU7QUFBQSxRQUNkLFVBQVU7QUFBQSxNQUNaLENBQUM7QUFDRCxXQUFLLEtBQUssU0FBUztBQUNuQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sdUJBQXVCLFlBQTZCO0FBQ3pELFlBQU0sSUFBSSxLQUFLLFVBQVUsS0FBSyxDQUFDLE9BQU8sR0FBRyxPQUFPLFVBQVU7QUFDMUQsWUFBTSxPQUFPLEtBQUssYUFBYSxJQUFJLFVBQVU7QUFDN0MsVUFBSSxDQUFDLEtBQUssQ0FBQyxRQUFRLEVBQUUsV0FBVyxlQUFnQixRQUFPO0FBQ3ZELFVBQUksS0FBSyxRQUFRLEtBQUssYUFBYyxRQUFPO0FBRTNDLFdBQUssU0FBUyxLQUFLO0FBQ25CLFFBQUUsU0FBUztBQUNYLFdBQUssYUFBYSxPQUFPLFVBQVU7QUFDbkMsWUFBTSxNQUFNLEtBQUssb0JBQW9CLENBQUM7QUFDdEMsV0FBSyxLQUFLLFNBQVM7QUFBQSxRQUNqQixNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsWUFBWSxFQUFFO0FBQUEsUUFDZCxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxLQUFLLFNBQVM7QUFDbkIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHFCQUFxQixZQUE2QjtBQUN2RCxZQUFNLElBQUksS0FBSyxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxVQUFVO0FBQzFELFVBQUksQ0FBQyxLQUFLLEVBQUUsV0FBVyxlQUFnQixRQUFPO0FBRTlDLFFBQUUsU0FBUztBQUNYLFdBQUssYUFBYSxPQUFPLFVBQVU7QUFDbkMsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxTQUFTO0FBQ2QsWUFBTSxNQUFNLEtBQUssb0JBQW9CLENBQUM7QUFDdEMsV0FBSyxLQUFLLFNBQVM7QUFBQSxRQUNqQixNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsWUFBWSxFQUFFO0FBQUEsUUFDZCxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxLQUFLLFNBQVM7QUFDbkIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLG9CQUFvQixZQUE2QjtBQUN0RCxZQUFNLElBQUksS0FBSyxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxVQUFVO0FBQzFELFVBQUksQ0FBQyxLQUFLLEVBQUUsV0FBVyxlQUFnQixRQUFPO0FBRTlDLFFBQUUsU0FBUztBQUNYLFdBQUssYUFBYSxPQUFPLFVBQVU7QUFFbkMsWUFBTSxPQUFPLEtBQUssTUFBTSxFQUFFLFFBQVEsR0FBRztBQUNyQyxRQUFFLFFBQVEsS0FBSyxJQUFJLElBQUksRUFBRSxRQUFRLElBQUk7QUFDckMsV0FBSyxnQkFBZ0I7QUFDckIsUUFBRSxtQkFBbUIsS0FBSyxJQUFJLEtBQUssRUFBRSxtQkFBbUIsQ0FBRztBQUUzRCxZQUFNLE1BQU0sS0FBSyxvQkFBb0IsQ0FBQztBQUN0QyxXQUFLLEtBQUssU0FBUztBQUFBLFFBQ2pCLE1BQU07QUFBQSxRQUNOLFNBQVMsd0JBQXdCLElBQUk7QUFBQSxRQUNyQyxHQUFHLElBQUk7QUFBQSxRQUNQLEdBQUcsSUFBSTtBQUFBLFFBQ1AsWUFBWSxFQUFFO0FBQUEsUUFDZCxVQUFVO0FBQUEsTUFDWixDQUFDO0FBQ0QsV0FBSyxLQUFLLFNBQVM7QUFDbkIsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLEtBQUssa0JBQWdDO0FBQzFDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRO0FBQzlDLFlBQU0sZ0JBQWlCLG1CQUFtQix3QkFBeUIsS0FBSztBQUN4RSxVQUFJLGlCQUFpQixFQUFHO0FBRXhCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssYUFBYSxhQUFhO0FBQy9CLFdBQUssZ0JBQWdCLGFBQWE7QUFDbEMsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVRLGFBQWEsU0FBdUI7QUFFMUMsZUFBUyxJQUFJLEtBQUssT0FBTyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEQsY0FBTSxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQ3hCLFdBQUcsa0JBQWtCO0FBQ3JCLFlBQUksR0FBRyxrQkFBa0IsR0FBRztBQUMxQixlQUFLLE9BQU8sT0FBTyxHQUFHLENBQUM7QUFFdkIscUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsZ0JBQUksRUFBRSxZQUFZLEdBQUcsV0FBVyxFQUFFLFdBQVcsa0JBQWtCO0FBQzdELGdCQUFFLFNBQVM7QUFDWCxnQkFBRSxlQUFlO0FBQUEsWUFDbkI7QUFBQSxVQUNGO0FBQ0EsZUFBSyxLQUFLLFNBQVM7QUFBQSxRQUNyQjtBQUFBLE1BQ0Y7QUFHQSxXQUFLLGlCQUFpQjtBQUN0QixVQUFJLEtBQUssaUJBQWlCLEtBQUssS0FBSyxPQUFPLFNBQVMsR0FBRztBQUNyRCxhQUFLLGdCQUFnQixLQUFLLFNBQVMsc0JBQXNCLE9BQU8sS0FBSyxLQUFLLElBQUk7QUFDOUUsY0FBTSxZQUFZLE1BQU0sS0FBSyxLQUFLLE9BQU8sT0FBTyxDQUFDLEVBQUU7QUFBQSxVQUNqRCxDQUFDLE1BQU0sRUFBRSxTQUFTLFNBQVMsQ0FBQyxLQUFLLGVBQWUsRUFBRSxFQUFFO0FBQUEsUUFDdEQ7QUFDQSxZQUFJLFVBQVUsU0FBUyxHQUFHO0FBQ3hCLGdCQUFNLFNBQVMsVUFBVSxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksVUFBVSxNQUFNLENBQUM7QUFDbkUsZ0JBQU0sTUFBTSxLQUFLLFlBQVksUUFBUSxLQUFLLEtBQUs7QUFDL0MsZ0JBQU0sV0FBVyxNQUFNLEtBQUssS0FBSyxJQUFJO0FBQ3JDLGVBQUssT0FBTyxLQUFLO0FBQUEsWUFDZixJQUFJLE9BQU8sS0FBSyxjQUFjO0FBQUEsWUFDOUIsU0FBUyxPQUFPO0FBQUEsWUFDaEIsR0FBRyxJQUFJO0FBQUEsWUFDUCxHQUFHLElBQUk7QUFBQSxZQUNQLGdCQUFnQjtBQUFBLFlBQ2hCLFVBQVU7QUFBQSxVQUNaLENBQUM7QUFDRCxlQUFLLEtBQUssU0FBUztBQUFBLFlBQ2pCLE1BQU07QUFBQSxZQUNOLFNBQVM7QUFBQSxZQUNULEdBQUcsSUFBSTtBQUFBLFlBQ1AsR0FBRyxJQUFJO0FBQUEsVUFDVCxDQUFDO0FBQ0QsZUFBSyxLQUFLLFNBQVM7QUFBQSxRQUNyQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsU0FBdUI7QUFDN0MsZUFBUyxJQUFJLEtBQUssVUFBVSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDbkQsY0FBTSxJQUFJLEtBQUssVUFBVSxDQUFDO0FBQzFCLGNBQU0sUUFBUSxLQUFLLE9BQU8sSUFBSSxFQUFFLE9BQU87QUFDdkMsWUFBSSxDQUFDLE1BQU87QUFHWixjQUFNLGtCQUFrQixFQUFFLFdBQVcsbUJBQW1CLE9BQU87QUFDL0QsVUFBRSxvQkFBb0IsVUFBVTtBQUdoQyxZQUFJLENBQUMsRUFBRSxpQkFBaUIsRUFBRSxvQkFBb0IsS0FBTyxFQUFFLG1CQUFtQixHQUFHO0FBQzNFLFlBQUUsZ0JBQWdCO0FBQ2xCLGdCQUFNLE1BQU0sS0FBSyxvQkFBb0IsQ0FBQztBQUN0QyxlQUFLLEtBQUssU0FBUztBQUFBLFlBQ2pCLE1BQU07QUFBQSxZQUNOLFNBQVMsa0JBQWtCLEVBQUUsRUFBRSxLQUFLLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDakUsR0FBRyxJQUFJO0FBQUEsWUFDUCxHQUFHLElBQUk7QUFBQSxZQUNQLFlBQVksRUFBRTtBQUFBLFVBQ2hCLENBQUM7QUFBQSxRQUNIO0FBR0EsWUFBSSxFQUFFLG9CQUFvQixHQUFHO0FBQzNCLGdCQUFNLE1BQU0sS0FBSyxvQkFBb0IsQ0FBQztBQUN0QyxlQUFLLGdCQUFnQixFQUFFO0FBQ3ZCLGVBQUssYUFBYSxPQUFPLEVBQUUsRUFBRTtBQUM3QixlQUFLLFVBQVUsT0FBTyxHQUFHLENBQUM7QUFDMUIsY0FBSSxLQUFLLHVCQUF1QixFQUFFLElBQUk7QUFDcEMsaUJBQUsscUJBQXFCO0FBQUEsVUFDNUI7QUFDQSxlQUFLLEtBQUssU0FBUztBQUFBLFlBQ2pCLE1BQU07QUFBQSxZQUNOLFNBQVMsYUFBYSxFQUFFLEtBQUs7QUFBQSxZQUM3QixHQUFHLElBQUk7QUFBQSxZQUNQLEdBQUcsSUFBSTtBQUFBLFlBQ1AsVUFBVTtBQUFBLFVBQ1osQ0FBQztBQUNELGVBQUssS0FBSyxTQUFTO0FBQ25CO0FBQUEsUUFDRjtBQUdBLFlBQUksRUFBRSxXQUFXLFlBQVksRUFBRSxTQUFTLFNBQVMsQ0FBQyxFQUFFLGtCQUFrQixLQUFLLGVBQWUsRUFBRSxPQUFPLEdBQUc7QUFDcEcsY0FBSSxFQUFFLFlBQVksT0FBTyxFQUFFLFlBQVksTUFBTTtBQUMzQyxjQUFFLFNBQVM7QUFDWCxjQUFFLGVBQWU7QUFDakIsa0JBQU0sTUFBTSxLQUFLLG9CQUFvQixDQUFDO0FBQ3RDLGlCQUFLLEtBQUssU0FBUztBQUFBLGNBQ2pCLE1BQU07QUFBQSxjQUNOLFNBQVMsVUFBVSxFQUFFLEVBQUU7QUFBQSxjQUN2QixHQUFHLElBQUk7QUFBQSxjQUNQLEdBQUcsSUFBSTtBQUFBLGNBQ1AsWUFBWSxFQUFFO0FBQUEsWUFDaEIsQ0FBQztBQUNELGlCQUFLLEtBQUssU0FBUztBQUNuQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsWUFBSSxFQUFFLFdBQVcsVUFBVTtBQUN6QjtBQUFBLFFBQ0Y7QUFHQSxVQUFFLFlBQVksVUFBVSxFQUFFO0FBRzFCLFlBQUksTUFBTSxjQUFjLENBQUMsRUFBRSxrQkFBa0IsRUFBRSxZQUFZLEtBQUs7QUFDOUQsWUFBRSxpQkFBaUI7QUFDbkIsY0FBSSxLQUFLLEtBQUssS0FBSyxLQUFLLFNBQVMsZUFBZTtBQUM5QyxjQUFFLFNBQVM7QUFDWCxrQkFBTSxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUUsSUFBSTtBQUNsQyxrQkFBTSxPQUFPLEtBQUssa0JBQWtCLEVBQUUsSUFBSSxHQUFHLE1BQU0sUUFBUSxRQUFRLGFBQWE7QUFDaEYsaUJBQUssYUFBYSxJQUFJLEVBQUUsSUFBSSxJQUFJO0FBQ2hDLGtCQUFNLE1BQU0sS0FBSyxvQkFBb0IsQ0FBQztBQUN0QyxpQkFBSyxLQUFLLFNBQVM7QUFBQSxjQUNqQixNQUFNO0FBQUEsY0FDTixTQUFTLGlCQUFpQixFQUFFLEVBQUU7QUFBQSxjQUM5QixHQUFHLElBQUk7QUFBQSxjQUNQLEdBQUcsSUFBSTtBQUFBLGNBQ1AsWUFBWSxFQUFFO0FBQUEsWUFDaEIsQ0FBQztBQUNELGlCQUFLLEtBQUssU0FBUztBQUNuQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBR0EsWUFBSSxFQUFFLFlBQVksR0FBSztBQUNyQixlQUFLLGNBQWMsQ0FBQztBQUNwQixlQUFLLFVBQVUsT0FBTyxHQUFHLENBQUM7QUFDMUIsY0FBSSxLQUFLLHVCQUF1QixFQUFFLElBQUk7QUFDcEMsaUJBQUsscUJBQXFCO0FBQUEsVUFDNUI7QUFDQSxlQUFLLEtBQUssU0FBUztBQUFBLFFBQ3JCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGtCQUFrQixZQUFvQixnQkFBMEM7QUFDdEYsWUFBTSxPQUFPLENBQUMsR0FBRyxpQkFBaUI7QUFDbEMsWUFBTSxRQUE2QixDQUFDO0FBQ3BDLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxLQUFLLFNBQVMsR0FBRyxLQUFLO0FBQzdDLGNBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksS0FBSyxNQUFNO0FBQ2pELGNBQU0sT0FBTyxLQUFLLE9BQU8sTUFBTSxDQUFDLEVBQUUsQ0FBQztBQUNuQyxjQUFNLEtBQUs7QUFBQSxVQUNULElBQUksSUFBSSxDQUFDO0FBQUEsVUFDVCxNQUFNLEtBQUs7QUFBQSxVQUNYLE9BQU8sS0FBSztBQUFBLFFBQ2QsQ0FBQztBQUFBLE1BQ0g7QUFDQSxhQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0E7QUFBQSxRQUNBLGNBQWM7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQWMsR0FBd0I7QUFDNUMsWUFBTSxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUUsSUFBSTtBQUNsQyxVQUFJLENBQUMsS0FBTTtBQUNYLFlBQU0sTUFBTSxLQUFLLGdCQUFnQixLQUFLLEVBQUU7QUFFeEMsVUFBSSxLQUFLLFNBQVMsVUFBVTtBQUUxQixjQUFNLE9BQU8sS0FBSyxJQUFJLE1BQU0sS0FBSyxVQUFVLEtBQUssTUFBTyxFQUFFLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxVQUFVLElBQUssRUFBRSxDQUFDO0FBQ3JHLGFBQUssV0FBVyxLQUFLLElBQUksS0FBSyxLQUFLLFdBQVcsS0FBSyxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQy9ELGFBQUssaUJBQWlCLEVBQUU7QUFDeEIsYUFBSyxrQkFBa0IsRUFBRTtBQUN6QixhQUFLLFNBQVM7QUFFZCxhQUFLLEtBQUssU0FBUztBQUFBLFVBQ2pCLE1BQU07QUFBQSxVQUNOLFNBQVMsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLENBQUMsaUJBQWlCLEtBQUssSUFBSTtBQUFBLFVBQ3hELEdBQUcsSUFBSTtBQUFBLFVBQ1AsR0FBRyxJQUFJO0FBQUEsVUFDUCxRQUFRLEtBQUs7QUFBQSxVQUNiLFVBQVU7QUFBQSxRQUNaLENBQUM7QUFFRCxZQUFJLENBQUMsS0FBSyxvQkFBb0IsS0FBSyxZQUFZLEtBQUssZ0JBQWdCO0FBQ2xFLGVBQUssbUJBQW1CO0FBQ3hCLGVBQUssU0FBUztBQUNkLGVBQUssS0FBSyxTQUFTO0FBQUEsWUFDakIsTUFBTTtBQUFBLFlBQ04sU0FBUyxHQUFHLEtBQUssSUFBSSxxQkFBcUIsc0JBQXNCO0FBQUEsWUFDaEUsR0FBRyxJQUFJO0FBQUEsWUFDUCxHQUFHLElBQUksSUFBSTtBQUFBLFlBQ1gsUUFBUSxLQUFLO0FBQUEsWUFDYixVQUFVO0FBQUEsVUFDWixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0YsT0FBTztBQUVMLGFBQUssV0FBVztBQUNoQixhQUFLLEtBQUssU0FBUztBQUFBLFVBQ2pCLE1BQU07QUFBQSxVQUNOLFNBQVMsaUJBQWlCLEtBQUssSUFBSTtBQUFBLFVBQ25DLEdBQUcsSUFBSTtBQUFBLFVBQ1AsR0FBRyxJQUFJO0FBQUEsVUFDUCxRQUFRLEtBQUs7QUFBQSxVQUNiLFVBQVU7QUFBQSxRQUNaLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRU8sb0JBQTRCO0FBQ2pDLFVBQUksV0FBVztBQUNmLFVBQUksV0FBVztBQUNmLGlCQUFXLEtBQUssS0FBSyxNQUFNLE9BQU8sR0FBRztBQUNuQyxZQUFJLEVBQUUsU0FBUyxVQUFVO0FBQ3ZCLHNCQUFZLEVBQUU7QUFDZCxzQkFBWSxFQUFFLGFBQWEsRUFBRTtBQUFBLFFBQy9CO0FBQUEsTUFDRjtBQUNBLGFBQU8sV0FBVyxJQUFJLEtBQUssTUFBTSxXQUFXLFFBQVEsSUFBSTtBQUFBLElBQzFEO0FBQUEsSUFFTyx1QkFBK0I7QUFDcEMsVUFBSSxTQUFTO0FBQ2IsaUJBQVcsS0FBSyxLQUFLLE1BQU0sT0FBTyxHQUFHO0FBQ25DLFlBQUksRUFBRSxTQUFTLFVBQVU7QUFDdkIsbUJBQVMsS0FBSyxJQUFJLFFBQVEsRUFBRSxRQUFRO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLDBCQUE0RTtBQUNqRixVQUFJLGlCQUFpQjtBQUNyQixVQUFJLGVBQWU7QUFDbkIsaUJBQVcsS0FBSyxLQUFLLE1BQU0sT0FBTyxHQUFHO0FBQ25DLFlBQUksRUFBRSxTQUFTLFVBQVU7QUFDdkIsMEJBQWdCO0FBQ2hCLGNBQUksRUFBRSxZQUFZLEVBQUUsZUFBZ0IsbUJBQWtCO0FBQUEsUUFDeEQ7QUFBQSxNQUNGO0FBQ0EsYUFBTyxFQUFFLGdCQUFnQixhQUFhO0FBQUEsSUFDeEM7QUFBQSxJQUVPLHVCQUErQjtBQUNwQyxVQUFJLFFBQVE7QUFDWixpQkFBVyxLQUFLLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDbkMsaUJBQVMsRUFBRTtBQUFBLE1BQ2I7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sZUFBdUI7QUFDNUIsWUFBTSxNQUFNLEtBQUssa0JBQWtCO0FBQ25DLFlBQU0sU0FBUyxLQUFLLHFCQUFxQjtBQUN6QyxZQUFNLGNBQWMsS0FBSyxNQUFNLFNBQVMsQ0FBQztBQUN6QyxZQUFNLGFBQWEsS0FBSyxNQUFNLEtBQUssUUFBUSxHQUFHO0FBQzlDLFlBQU0sZUFBZSxLQUFLLGVBQWU7QUFDekMsWUFBTSxlQUFlLEtBQUsscUJBQXFCO0FBQy9DLGFBQU8sS0FBSyxJQUFJLEdBQUcsTUFBTSxLQUFLLGNBQWMsYUFBYSxlQUFlLFlBQVk7QUFBQSxJQUN0RjtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFFL0IsWUFBTSxZQUFZLEtBQUssa0JBQWtCO0FBQ3pDLFlBQU0sU0FBUyxLQUFLLHFCQUFxQjtBQUN6QyxZQUFNLEVBQUUsZ0JBQWdCLGFBQWEsSUFBSSxLQUFLLHdCQUF3QjtBQUd0RSxVQUNFLG1CQUFtQixnQkFDbEIsYUFBYSxLQUFLLFNBQVMsd0JBQXdCLFVBQVUsS0FBSyxTQUFTLGdCQUM1RTtBQUNBLGFBQUssU0FBUztBQUNkLGFBQUssVUFBVTtBQUNmLGFBQUssaUJBQ0gsbUJBQW1CLGVBQ2YsMkVBQ0EsZ0NBQWdDLFNBQVM7QUFDL0MsYUFBSyxLQUFLLFNBQVM7QUFBQSxVQUNqQixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxVQUFVO0FBQUEsUUFDWixDQUFDO0FBQ0QsYUFBSyxLQUFLLFNBQVM7QUFDbkI7QUFBQSxNQUNGO0FBR0EsVUFBSSxLQUFLLFVBQVUsV0FBVyxHQUFHO0FBQy9CLGNBQU0saUJBQWlCLE1BQU0sS0FBSyxLQUFLLE1BQU0sT0FBTyxDQUFDLEVBQUUsS0FBSyxDQUFDLE1BQU07QUFDakUsY0FBSSxFQUFFLFdBQVcsRUFBRyxRQUFPO0FBQzNCLGlCQUFPLEtBQUssa0JBQWtCLEVBQUUsRUFBRSxFQUFFLEtBQUssQ0FBQyxNQUFNLEVBQUUsTUFBTSxRQUFRLEtBQUssS0FBSztBQUFBLFFBQzVFLENBQUM7QUFDRCxjQUFNLGlCQUFpQixLQUFLLFNBQVMsc0JBQXNCO0FBQzNELFlBQUksQ0FBQyxrQkFBa0IsQ0FBQyxnQkFBZ0I7QUFDdEMsZUFBSyxTQUFTO0FBQ2QsZUFBSyxVQUFVO0FBQ2YsZUFBSyxpQkFDSCxLQUFLLGVBQWUsSUFDaEIsa0NBQWtDLEtBQUssWUFBWSxtQ0FBbUMsS0FBSyxTQUFTLG9CQUFvQixxQkFDeEgscURBQXFELFNBQVM7QUFDcEUsZUFBSyxLQUFLLFNBQVM7QUFBQSxZQUNqQixNQUFNO0FBQUEsWUFDTixTQUFTO0FBQUEsWUFDVCxVQUFVO0FBQUEsVUFDWixDQUFDO0FBQ0QsZUFBSyxLQUFLLFNBQVM7QUFBQSxRQUNyQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDaHdCQSxNQUFNLGNBQWM7QUFDcEIsTUFBTSxlQUErQjtBQUFBLElBQ25DLFlBQVksQ0FBQztBQUFBLElBQ2IsbUJBQW1CLENBQUM7QUFBQSxFQUN0QjtBQUVPLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxJQUNBLE9BQXVCLEVBQUUsWUFBWSxDQUFDLEdBQUcsbUJBQW1CLENBQUMsRUFBRTtBQUFBLElBRS9ELG9CQUE0QixVQUFVLENBQUMsRUFBRTtBQUFBLElBQ3pDLGNBSUc7QUFBQTtBQUFBLElBR0gsdUJBQXNDO0FBQUEsSUFDdEMsbUJBQWdDLG9CQUFJLElBQUk7QUFBQSxJQUN4Qyx1QkFBNkQsQ0FBQztBQUFBLElBRTlELFNBQVMsU0FBUyxlQUFlLFNBQVM7QUFBQSxJQUMxQyxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxrQkFBa0IsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBQzdELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFFOUMsVUFBVSxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzdDLFlBQVksU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNqRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDbkQsaUJBQWlCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUM1RCxtQkFBbUIsU0FBUyxlQUFlLHFCQUFxQjtBQUFBLElBQ2hFLFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUU3QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFFNUMsaUJBQWlCO0FBQUEsSUFDakIsZUFBZTtBQUFBLElBRXZCLFlBQVksS0FBMEIsT0FBa0I7QUFDdEQsV0FBSyxNQUFNO0FBQ1gsV0FBSyxRQUFRO0FBRWIsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxJQUFJLEdBQUcsV0FBVyxNQUFNLEtBQUssVUFBVSxDQUFDO0FBQzdDLFdBQUssSUFBSSxHQUFHLFNBQVMsQ0FBQyxPQUFPLEtBQUssZUFBZSxFQUFFLENBQUM7QUFFcEQsV0FBSyxLQUFLLFlBQVk7QUFDdEIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVBLE1BQWMsY0FBNkI7QUFDekMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNLFVBQTBCLGFBQWEsWUFBWTtBQUN4RSxZQUFJLFVBQVUsT0FBTyxXQUFXLFVBQVU7QUFDeEMsZUFBSyxPQUFPO0FBQUEsWUFDVixZQUFZLEVBQUUsR0FBSSxPQUFPLGNBQWMsQ0FBQyxFQUFHO0FBQUEsWUFDM0MsbUJBQW1CLE1BQU0sUUFBUSxPQUFPLGlCQUFpQixJQUFJLENBQUMsR0FBRyxPQUFPLGlCQUFpQixJQUFJLENBQUM7QUFBQSxVQUNoRztBQUNBLGVBQUssbUJBQW1CO0FBQUEsUUFDMUI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQTRCO0FBQ2xDLFdBQUssZ0JBQWdCLGlCQUFpQixTQUFTLE1BQU07QUFDbkQsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sUUFBUSxVQUFVO0FBQzdCLGFBQUssYUFBYSxLQUFLLGlCQUFpQjtBQUFBLE1BQzFDLENBQUM7QUFFRCxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssSUFBSSxTQUFTLENBQUMsS0FBSyxJQUFJO0FBQzVCLGFBQUssYUFBYTtBQUFBLE1BQ3BCLENBQUM7QUFFRCxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssSUFBSSxRQUFRLEtBQUssSUFBSSxVQUFVLElBQUksSUFBSTtBQUM1QyxhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBRUQsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsY0FBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLGFBQUssUUFBUSxjQUFjLFFBQVEsVUFBVTtBQUFBLE1BQy9DLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssY0FBYztBQUNuQixhQUFLLElBQUksYUFBYSxLQUFLLG1CQUFtQixPQUFPO0FBQ3JELGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssVUFBVTtBQUFBLE1BQ2pCLENBQUM7QUFFRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEtBQUssSUFBSSxXQUFXLFVBQVc7QUFDbkMsWUFBSSxFQUFFLFNBQVMsU0FBUztBQUN0QixZQUFFLGVBQWU7QUFDakIsZUFBSyxJQUFJLFNBQVMsQ0FBQyxLQUFLLElBQUk7QUFDNUIsZUFBSyxhQUFhO0FBQUEsUUFDcEIsV0FBVyxFQUFFLFFBQVEsS0FBSztBQUN4QixlQUFLLElBQUksUUFBUTtBQUNqQixlQUFLLGFBQWE7QUFBQSxRQUNwQixXQUFXLEVBQUUsUUFBUSxLQUFLO0FBQ3hCLGVBQUssSUFBSSxRQUFRO0FBQ2pCLGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sYUFBYSxXQUEwQjtBQUM1QyxZQUFNLEtBQUssYUFBYSxLQUFLO0FBQzdCLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssY0FBYztBQUNuQixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxJQUFJLGFBQWEsSUFBSSxTQUFTO0FBQ25DLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFUSxlQUFlLElBQW9CO0FBQ3pDLGNBQVEsR0FBRyxNQUFNO0FBQUEsUUFDZixLQUFLO0FBQ0gsZUFBSyxNQUFNLFFBQVEsVUFBVTtBQUM3QjtBQUFBLFFBQ0YsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUNILGVBQUssTUFBTSxRQUFRLFVBQVU7QUFDN0I7QUFBQSxRQUNGLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFDSCxlQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxNQUFNLFFBQVEsV0FBVztBQUM5QjtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssTUFBTSxRQUFRLE9BQU87QUFDMUI7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLE1BQU0sUUFBUSxTQUFTO0FBQzVCO0FBQUEsUUFDRixLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQ0gsZUFBSyxNQUFNLFFBQVEsYUFBYTtBQUNoQztBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssTUFBTSxRQUFRLFNBQVM7QUFDNUI7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLE1BQU0sUUFBUSxlQUFlO0FBQ2xDO0FBQUEsUUFDRixLQUFLO0FBQ0gsY0FBSSxLQUFLLElBQUksU0FBUztBQUNwQixpQkFBSyxNQUFNLFFBQVEsVUFBVTtBQUM3QixpQkFBSyxnQkFBZ0I7QUFBQSxVQUN2QixPQUFPO0FBQ0wsaUJBQUssTUFBTSxRQUFRLE9BQU87QUFBQSxVQUM1QjtBQUNBLGVBQUssY0FBYyxFQUFFLE1BQU0sV0FBVztBQUN0QyxlQUFLLFlBQVk7QUFDakI7QUFBQSxNQUNKO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sUUFBUSxLQUFLLElBQUksYUFBYTtBQUNwQyxZQUFNLEtBQUssS0FBSyxJQUFJLFNBQVM7QUFDN0IsWUFBTSxPQUFPLEtBQUssS0FBSyxXQUFXLEVBQUUsS0FBSztBQUN6QyxVQUFJLFFBQVEsTUFBTTtBQUNoQixhQUFLLEtBQUssV0FBVyxFQUFFLElBQUk7QUFBQSxNQUM3QjtBQUNBLFVBQUksQ0FBQyxLQUFLLEtBQUssa0JBQWtCLFNBQVMsRUFBRSxHQUFHO0FBQzdDLGFBQUssS0FBSyxrQkFBa0IsS0FBSyxFQUFFO0FBQUEsTUFDckM7QUFDQSxXQUFLLFVBQVUsYUFBYSxLQUFLLElBQUk7QUFBQSxJQUN2QztBQUFBLElBRU8sVUFBZ0I7QUFDckIsVUFBSSxLQUFLLElBQUksV0FBVyxVQUFXO0FBQ25DLFdBQUssYUFBYTtBQUNsQixXQUFLLGFBQWE7QUFFbEIsVUFBSSxLQUFLLElBQUksb0JBQW9CO0FBQy9CLGFBQUssbUJBQW1CLElBQUk7QUFBQSxNQUM5QjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFlBQU0sVUFBVSxLQUFLLElBQUksV0FBVztBQUNwQyxXQUFLLGFBQWEsVUFBVSxPQUFPLFVBQVUsQ0FBQyxPQUFPO0FBQ3JELFdBQUssT0FBTyxVQUFVLE9BQU8sVUFBVSxPQUFPO0FBQzlDLFdBQUssVUFBVSxVQUFVLE9BQU8sVUFBVSxPQUFPO0FBRWpELFVBQUksU0FBUztBQUNYLGFBQUssV0FBVyxZQUFZO0FBQzVCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxhQUFLLG1CQUFtQjtBQUN4QjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLGFBQWE7QUFDbEIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssbUJBQW1CLEtBQUs7QUFDN0IsV0FBSyxZQUFZO0FBQUEsSUFDbkI7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxXQUFLLFlBQVksWUFBWTtBQUM3QixpQkFBVyxNQUFNLFdBQVc7QUFDMUIsY0FBTSxPQUFPLFNBQVMsY0FBYyxRQUFRO0FBQzVDLGFBQUssT0FBTztBQUNaLGFBQUssWUFBWSxlQUFlLEdBQUcsT0FBTyxLQUFLLG9CQUFvQixjQUFjLEVBQUU7QUFDbkYsY0FBTSxPQUFPLEtBQUssS0FBSyxXQUFXLEdBQUcsRUFBRTtBQUN2QyxjQUFNLFdBQVcsT0FBTyxtQ0FBbUMsS0FBSyxlQUFlLENBQUMsV0FBVztBQUMzRixhQUFLLFlBQVk7QUFBQSxvQ0FDYSxHQUFHLElBQUk7QUFBQSxvQ0FDUCxHQUFHLFVBQVUsV0FBVyxHQUFHLGlCQUFpQjtBQUFBLFVBQ3RFLFFBQVE7QUFBQTtBQUVaLGFBQUssaUJBQWlCLFNBQVMsTUFBTTtBQUNuQyxlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsZUFBSyxvQkFBb0IsR0FBRztBQUM1QixlQUFLLElBQUksYUFBYSxHQUFHLElBQUksT0FBTztBQUNwQyxlQUFLLG1CQUFtQjtBQUFBLFFBQzFCLENBQUM7QUFDRCxhQUFLLFlBQVksWUFBWSxJQUFJO0FBQUEsTUFDbkM7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixZQUFNLE1BQU0sS0FBSyxJQUFJLGtCQUFrQjtBQUN2QyxZQUFNLFNBQVMsS0FBSyxJQUFJLFNBQVM7QUFDakMsV0FBSyxRQUFRLGNBQWMsSUFBSSxLQUFLLElBQUksTUFBTSxlQUFlLENBQUM7QUFDOUQsV0FBSyxVQUFVLGNBQWMsR0FBRyxLQUFLLElBQUkscUJBQXFCLENBQUMsTUFBTSxLQUFLLElBQUksVUFBVSxNQUFNO0FBQzlGLFdBQUssV0FBVyxjQUFjLEdBQUcsR0FBRztBQUNwQyxXQUFLLGVBQWUsTUFBTSxRQUFRLEdBQUcsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDO0FBQ3ZELFdBQUssaUJBQWlCLE1BQU0sT0FBTyxHQUFHLEtBQUssSUFBSSxLQUFLLE1BQU0sQ0FBQztBQUUzRCxZQUFNLE1BQU0sS0FBSyxNQUFNLEtBQUssSUFBSSxZQUFZO0FBQzVDLFlBQU0sT0FBTyxLQUFLLE9BQU8sS0FBSyxJQUFJLGVBQWUsT0FBTyxFQUFFO0FBQzFELFdBQUssUUFBUSxjQUFjLEdBQUcsT0FBTyxHQUFHLEVBQUUsU0FBUyxHQUFHLEdBQUcsQ0FBQyxJQUFJLE9BQU8sSUFBSSxFQUFFLFNBQVMsR0FBRyxHQUFHLENBQUM7QUFFM0YsV0FBSyxTQUFTLGNBQWMsS0FBSyxJQUFJLFNBQVMsV0FBVztBQUN6RCxXQUFLLFNBQVMsVUFBVSxPQUFPLFVBQVUsS0FBSyxJQUFJLE1BQU07QUFDeEQsV0FBSyxTQUFTLGNBQWMsR0FBRyxLQUFLLElBQUksS0FBSztBQUM3QyxXQUFLLFNBQVMsVUFBVSxPQUFPLFVBQVUsS0FBSyxJQUFJLFVBQVUsQ0FBQztBQUM3RCxXQUFLLFFBQVEsY0FBYyxLQUFLLE1BQU0sUUFBUSxJQUFJLFVBQVU7QUFBQSxJQUM5RDtBQUFBLElBRVEsZUFBcUI7QUFDM0IsWUFBTSxRQUErRSxDQUFDO0FBRXRGLGlCQUFXLEtBQUssS0FBSyxJQUFJLFdBQVc7QUFDbEMsWUFBSSxFQUFFLFdBQVcsb0JBQW9CLENBQUMsRUFBRSxjQUFjO0FBQ3BELGdCQUFNLEtBQUs7QUFBQSxZQUNULElBQUksU0FBUyxFQUFFLEVBQUU7QUFBQSxZQUNqQixNQUFNLGtCQUFrQixFQUFFLEVBQUU7QUFBQSxZQUM1QixLQUFLO0FBQUEsWUFDTCxTQUFTLE1BQU07QUFDYixtQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixtQkFBSyxjQUFjLEVBQUUsTUFBTSxTQUFTLFlBQVksRUFBRSxHQUFHO0FBQ3JELG1CQUFLLFlBQVk7QUFBQSxZQUNuQjtBQUFBLFVBQ0YsQ0FBQztBQUFBLFFBQ0gsV0FBVyxFQUFFLFdBQVcsZ0JBQWdCO0FBQ3RDLGdCQUFNLEtBQUs7QUFBQSxZQUNULElBQUksV0FBVyxFQUFFLEVBQUU7QUFBQSxZQUNuQixNQUFNLGdCQUFnQixFQUFFLEVBQUU7QUFBQSxZQUMxQixLQUFLO0FBQUEsWUFDTCxTQUFTLE1BQU07QUFDYixtQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixtQkFBSyxjQUFjLEVBQUUsTUFBTSxXQUFXLFlBQVksRUFBRSxJQUFJLGNBQWMsTUFBTTtBQUM1RSxtQkFBSyxZQUFZO0FBQUEsWUFDbkI7QUFBQSxVQUNGLENBQUM7QUFBQSxRQUNILFdBQVcsRUFBRSxvQkFBb0IsS0FBSztBQUNwQyxnQkFBTSxLQUFLO0FBQUEsWUFDVCxJQUFJLFFBQVEsRUFBRSxFQUFFO0FBQUEsWUFDaEIsTUFBTSxpQkFBaUIsRUFBRSxFQUFFLEtBQUssRUFBRSxpQkFBaUIsUUFBUSxDQUFDLENBQUM7QUFBQSxZQUM3RCxLQUFLO0FBQUEsWUFDTCxTQUFTLE1BQU07QUFDYixtQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixtQkFBSyxJQUFJLGVBQWUsRUFBRSxFQUFFO0FBQUEsWUFDOUI7QUFBQSxVQUNGLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUVBLFlBQU0sTUFBTSxNQUFNLElBQUksQ0FBQyxNQUFNLEdBQUcsRUFBRSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsRUFBRSxLQUFLLEdBQUc7QUFDMUQsVUFBSSxRQUFRLEtBQUssYUFBYztBQUMvQixXQUFLLGVBQWU7QUFFcEIsV0FBSyxXQUFXLFlBQVk7QUFDNUIsaUJBQVcsS0FBSyxPQUFPO0FBQ3JCLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVksY0FBYyxFQUFFLEdBQUc7QUFDbkMsWUFBSSxjQUFjLEVBQUU7QUFDcEIsWUFBSSxpQkFBaUIsU0FBUyxFQUFFLE9BQU87QUFDdkMsYUFBSyxXQUFXLFlBQVksR0FBRztBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQW1CLGtCQUFpQztBQUUxRCxVQUFJLEtBQUssSUFBSSxvQkFBb0I7QUFDL0IsY0FBTSxJQUFJLEtBQUssSUFBSSxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxLQUFLLElBQUksa0JBQWtCO0FBQy9FLFlBQUksQ0FBQyxHQUFHO0FBQ04sZUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLGVBQUssaUJBQWlCO0FBQ3RCO0FBQUEsUUFDRjtBQUVBLGNBQU0sT0FBTyxLQUFLLElBQUksTUFBTSxJQUFJLEVBQUUsSUFBSTtBQUN0QyxjQUFNLE1BQU0sT0FBTyxFQUFFLEVBQUUsSUFBSSxFQUFFLE1BQU0sSUFBSSxLQUFLLE1BQU0sRUFBRSxtQkFBbUIsRUFBRSxDQUFDLElBQUksS0FBSyxJQUFJLEtBQUs7QUFDNUYsWUFBSSxvQkFBb0IsUUFBUSxLQUFLLGVBQWdCO0FBQ3JELGFBQUssaUJBQWlCO0FBRXRCLGNBQU0sUUFBUSxFQUFFLG1CQUFtQixFQUFFO0FBQ3JDLGNBQU0sVUFBVSxRQUFRLE9BQU8sU0FBUyxRQUFRLE9BQU8sVUFBVTtBQUNqRSxjQUFNLGNBQ0osRUFBRSxXQUFXLG1CQUNULHFCQUNBLEVBQUUsV0FBVyxpQkFDWCx1QkFDQSxHQUFHLEVBQUUsS0FBSyxZQUFZLENBQUM7QUFFL0IsYUFBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLGFBQUssYUFBYSxZQUFZO0FBQUE7QUFBQSxvQ0FFQSxFQUFFLEVBQUUsV0FBVyxNQUFNLFFBQVEsRUFBRSxJQUFJO0FBQUEscUNBQ2xDLEVBQUUsV0FBVyxXQUFXLEtBQUssT0FBTyxLQUFLLFdBQVc7QUFBQTtBQUFBO0FBQUEsa0RBR3ZDLE9BQU8sNkJBQTZCLEVBQUUsaUJBQWlCLFFBQVEsQ0FBQyxDQUFDLE9BQU8sRUFBRSxlQUFlO0FBQUEsZ0RBQzNGLEVBQUUsS0FBSztBQUFBO0FBQUE7QUFBQTtBQUtqRCxjQUFNLE1BQU0sS0FBSyxhQUFhLGNBQWMsY0FBYztBQUUxRCxZQUFJLEVBQUUsV0FBVyxrQkFBa0I7QUFDakMsZ0JBQU0sYUFBYSxTQUFTLGNBQWMsUUFBUTtBQUNsRCxxQkFBVyxPQUFPO0FBQ2xCLHFCQUFXLFlBQVk7QUFDdkIscUJBQVcsY0FBYztBQUN6QixxQkFBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3pDLGlCQUFLLGNBQWMsRUFBRSxNQUFNLFNBQVMsWUFBWSxFQUFFLEdBQUc7QUFDckQsaUJBQUssWUFBWTtBQUFBLFVBQ25CLENBQUM7QUFDRCxjQUFJLFlBQVksVUFBVTtBQUFBLFFBQzVCLFdBQVcsRUFBRSxXQUFXLGdCQUFnQjtBQUN0QyxnQkFBTSxhQUFhLFNBQVMsY0FBYyxRQUFRO0FBQ2xELHFCQUFXLE9BQU87QUFDbEIscUJBQVcsWUFBWTtBQUN2QixxQkFBVyxjQUFjO0FBQ3pCLHFCQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDekMsaUJBQUssY0FBYyxFQUFFLE1BQU0sV0FBVyxZQUFZLEVBQUUsSUFBSSxjQUFjLE1BQU07QUFDNUUsaUJBQUssWUFBWTtBQUFBLFVBQ25CLENBQUM7QUFDRCxjQUFJLFlBQVksVUFBVTtBQUFBLFFBQzVCO0FBRUEsY0FBTSxXQUFXLFNBQVMsY0FBYyxRQUFRO0FBQ2hELGlCQUFTLE9BQU87QUFDaEIsaUJBQVMsWUFBWTtBQUNyQixpQkFBUyxXQUFXLEtBQUssSUFBSSxRQUFRO0FBQ3JDLGlCQUFTLGNBQWMsY0FBYyxxQkFBcUIsT0FBTyxjQUFjO0FBQy9FLGlCQUFTLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxJQUFJLGtCQUFrQixFQUFFLEVBQUUsQ0FBQztBQUN6RSxZQUFJLFlBQVksUUFBUTtBQUV4QixjQUFNLGVBQWUsU0FBUyxjQUFjLFFBQVE7QUFDcEQscUJBQWEsT0FBTztBQUNwQixxQkFBYSxZQUFZO0FBQ3pCLHFCQUFhLFdBQVcsS0FBSyxJQUFJLFFBQVE7QUFDekMscUJBQWEsY0FBYyxtQkFBbUIsY0FBYztBQUM1RCxxQkFBYSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssSUFBSSxrQkFBa0IsRUFBRSxFQUFFLENBQUM7QUFDN0UsWUFBSSxZQUFZLFlBQVk7QUFDNUI7QUFBQSxNQUNGO0FBR0EsVUFBSSxLQUFLLElBQUksZ0JBQWdCO0FBQzNCLGNBQU0sT0FBTyxLQUFLLElBQUksTUFBTSxJQUFJLEtBQUssSUFBSSxjQUFjO0FBQ3ZELFlBQUksQ0FBQyxNQUFNO0FBQ1QsZUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLGVBQUssaUJBQWlCO0FBQ3RCO0FBQUEsUUFDRjtBQUVBLGNBQU0sTUFBTSxRQUFRLEtBQUssRUFBRSxJQUFJLEtBQUssT0FBTyxJQUFJLEtBQUssUUFBUSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTTtBQUN4RyxZQUFJLFFBQVEsS0FBSyxlQUFnQjtBQUNqQyxhQUFLLGlCQUFpQjtBQUV0QixhQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFFM0MsWUFBSSxLQUFLLFNBQVMsVUFBVTtBQUMxQixnQkFBTSxNQUFNLEtBQUssWUFBWSxLQUFLO0FBQ2xDLGVBQUssYUFBYSxZQUFZO0FBQUE7QUFBQSxzQ0FFQSxLQUFLLElBQUk7QUFBQSx1Q0FDUixNQUFNLFlBQVksRUFBRSxLQUFLLEtBQUssS0FBSztBQUFBO0FBQUE7QUFBQSxrREFHeEIsTUFBTSxtQkFBbUIsYUFBYSxLQUFLLEtBQUssUUFBUSxPQUFPLEtBQUssY0FBYztBQUFBLDhDQUN0RixLQUFLLFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFJckQ7QUFBQSxRQUNGO0FBRUEsY0FBTSxXQUFXLEtBQUssSUFBSSxrQkFBa0IsS0FBSyxFQUFFO0FBQ25ELGFBQUssYUFBYSxZQUFZO0FBQUE7QUFBQSxvQ0FFQSxLQUFLLElBQUk7QUFBQSxzQ0FDUCxLQUFLLE9BQU8sU0FBUyxLQUFLLFlBQVksSUFBSSxLQUFLLElBQUk7QUFBQTtBQUFBO0FBQUEsbUNBR3RELEtBQUssSUFBSSxTQUFTLGlCQUFpQjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPaEUsY0FBTSxPQUFPLEtBQUssYUFBYSxjQUFjLGFBQWE7QUFDMUQsbUJBQVcsRUFBRSxPQUFPLEtBQUssS0FBSyxVQUFVO0FBQ3RDLGdCQUFNLE1BQU0sU0FBUyxjQUFjLFFBQVE7QUFDM0MsY0FBSSxPQUFPO0FBQ1gsY0FBSSxZQUFZO0FBQ2hCLGdCQUFNLFVBQVUsS0FBSyxJQUFJLGVBQWUsTUFBTSxFQUFFO0FBQ2hELGdCQUFNLGdCQUFnQixLQUFLLElBQUksU0FBUyxvQkFBb0IsTUFBTTtBQUNsRSxnQkFBTSxXQUFXLFVBQ2IsZUFDQSxNQUFNLGFBQ0osa0JBQ0EsaUJBQWlCLElBQ2YsZUFDQTtBQUNSLGdCQUFNLFdBQVcsS0FBSyxXQUFXLEtBQUssS0FBSyxJQUFJLFFBQVEsTUFBTTtBQUM3RCxjQUFJLFdBQVc7QUFFZixnQkFBTSxXQUNKLEtBQUssU0FBUyxXQUFXLEdBQUcsS0FBSyxRQUFRLEtBQUssS0FBSyxjQUFjLE1BQU07QUFFekUsY0FBSSxZQUFZO0FBQUE7QUFBQTtBQUFBLHNDQUdjLE1BQU0sSUFBSSxLQUFLLE1BQU0sSUFBSTtBQUFBLGdCQUMvQyxLQUFLLElBQUk7QUFBQTtBQUFBLHFDQUVZLFFBQVEsV0FBVyxRQUFRO0FBQUE7QUFBQTtBQUFBLDZDQUduQixNQUFNLFlBQVk7QUFBQSxvREFDWCxNQUFNLElBQUk7QUFBQTtBQUFBO0FBR3RELGNBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxpQkFBSyxJQUFJLFNBQVMsS0FBSyxJQUFJLE1BQU0sRUFBRTtBQUFBLFVBQ3JDLENBQUM7QUFDRCxlQUFLLFlBQVksR0FBRztBQUFBLFFBQ3RCO0FBRUEsWUFBSSxLQUFLLFNBQVMsU0FBUztBQUN6QixnQkFBTSxTQUFTLEtBQUssYUFBYSxjQUFjLGVBQWU7QUFDOUQsZ0JBQU0sU0FBUyxTQUFTLGNBQWMsUUFBUTtBQUM5QyxpQkFBTyxPQUFPO0FBQ2QsaUJBQU8sWUFBWTtBQUNuQixpQkFBTyxXQUFXLEtBQUssSUFBSSxRQUFRO0FBQ25DLGlCQUFPLGNBQWMsc0JBQXNCLG1CQUFtQjtBQUM5RCxpQkFBTyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssSUFBSSxpQkFBaUIsS0FBSyxFQUFFLENBQUM7QUFDekUsaUJBQU8sWUFBWSxNQUFNO0FBQUEsUUFDM0I7QUFDQTtBQUFBLE1BQ0Y7QUFHQSxZQUFNLGFBQWE7QUFDbkIsVUFBSSxLQUFLLG1CQUFtQixXQUFZO0FBQ3hDLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssYUFBYSxVQUFVLE9BQU8sUUFBUTtBQUMzQyxXQUFLLGFBQWEsWUFBWTtBQUFBO0FBQUE7QUFBQSxvQ0FHRSxLQUFLLElBQUksU0FBUyxJQUFJO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBTXhEO0FBQUEsSUFFUSxjQUFvQjtBQUMxQixVQUFJLENBQUMsS0FBSyxhQUFhO0FBQ3JCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QztBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssWUFBWSxTQUFTLFNBQVM7QUFDckMsY0FBTSxJQUFJLEtBQUssSUFBSSxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxLQUFLLFlBQWEsUUFBUSxLQUFLO0FBQ25GLGFBQUs7QUFDTCxjQUFNLE1BQU0sS0FBSyxJQUFJLFVBQVUsS0FBSyxDQUFDLE9BQU8sR0FBRyxPQUFRLEtBQUssWUFBdUMsVUFBVTtBQUM3RyxZQUFJLENBQUMsT0FBTyxJQUFJLFdBQVcsa0JBQWtCO0FBQzNDLGVBQUssY0FBYztBQUNuQixlQUFLLGNBQWMsVUFBVSxJQUFJLFFBQVE7QUFDekM7QUFBQSxRQUNGO0FBRUEsYUFBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLGFBQUssU0FBUyxZQUFZO0FBQzFCLGNBQU0sUUFBUSxLQUFLLElBQUksT0FBTyxJQUFJLElBQUksT0FBTztBQUM3QyxjQUFNLGNBQWMsT0FBTyxpQkFBaUIsS0FBSyxNQUFNLElBQUksZUFBZSxHQUFHO0FBRTdFLGFBQUssU0FBUyxZQUFZO0FBQUE7QUFBQSxpQ0FFQyxJQUFJLEVBQUU7QUFBQSw0Q0FDSyxJQUFJLGlCQUFpQixRQUFRLENBQUMsQ0FBQztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBU3JFLGNBQU0sUUFBUSxLQUFLLFNBQVMsY0FBYyxnQkFBZ0I7QUFFMUQsY0FBTSxVQUFVLFNBQVMsY0FBYyxRQUFRO0FBQy9DLGdCQUFRLE9BQU87QUFDZixnQkFBUSxZQUFZO0FBQ3BCLGdCQUFRLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPcEIsZ0JBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUN0QyxlQUFLLElBQUksaUJBQWlCLElBQUksRUFBRTtBQUNoQyxlQUFLLGNBQWM7QUFDbkIsZUFBSyxZQUFZO0FBQUEsUUFDbkIsQ0FBQztBQUNELGNBQU0sWUFBWSxPQUFPO0FBRXpCLGNBQU0sVUFBVSxTQUFTLGNBQWMsUUFBUTtBQUMvQyxnQkFBUSxPQUFPO0FBQ2YsZ0JBQVEsWUFBWTtBQUNwQixnQkFBUSxXQUFXLEtBQUssSUFBSSxRQUFRO0FBQ3BDLGdCQUFRLFlBQVk7QUFBQTtBQUFBO0FBQUEsNkVBR21ELFdBQVc7QUFBQTtBQUFBLG9DQUVwRCxxQkFBcUI7QUFBQTtBQUVuRCxnQkFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3RDLGVBQUssSUFBSSxvQkFBb0IsSUFBSSxFQUFFO0FBQ25DLGVBQUssY0FBYztBQUNuQixlQUFLLFlBQVk7QUFBQSxRQUNuQixDQUFDO0FBQ0QsY0FBTSxZQUFZLE9BQU87QUFDekI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFlBQVksU0FBUyxXQUFXO0FBQ3ZDLGNBQU0sYUFBYSxLQUFLLFlBQVk7QUFDcEMsY0FBTSxNQUFNLEtBQUssSUFBSSxVQUFVLEtBQUssQ0FBQyxPQUFPLEdBQUcsT0FBTyxVQUFVO0FBQ2hFLGNBQU0sT0FBTyxLQUFLLElBQUksYUFBYSxJQUFJLFVBQVU7QUFDakQsWUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLElBQUksV0FBVyxnQkFBZ0I7QUFDbEQsZUFBSyxjQUFjO0FBQ25CLGVBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QztBQUFBLFFBQ0Y7QUFFQSxhQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFDNUMsYUFBSyxTQUFTLFlBQVk7QUFFMUIsWUFBSSxDQUFDLEtBQUssWUFBWSxjQUFjO0FBQ2xDLGVBQUssU0FBUyxZQUFZO0FBQUE7QUFBQTtBQUFBLHdDQUdNLElBQUksaUJBQWlCLFFBQVEsQ0FBQyxDQUFDO0FBQUE7QUFBQTtBQUFBLGdDQUd2QyxLQUFLLGNBQWMsMENBQTBDLElBQUksRUFBRTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBTTNGLGdCQUFNLFFBQVEsS0FBSyxTQUFTLGNBQWMsa0JBQWtCO0FBRTVELGdCQUFNLFlBQVksU0FBUyxjQUFjLFFBQVE7QUFDakQsb0JBQVUsT0FBTztBQUNqQixvQkFBVSxZQUFZO0FBQ3RCLG9CQUFVLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPdEIsb0JBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUN4QyxpQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixpQkFBSyx1QkFBdUI7QUFDNUIsaUJBQUssaUJBQWlCLE1BQU07QUFDNUIsaUJBQUssdUJBQXVCLENBQUMsR0FBRyxLQUFLLEtBQUssRUFDdkMsSUFBSSxDQUFDLE9BQU8sRUFBRSxJQUFJLEVBQUUsSUFBSSxPQUFPLEVBQUUsTUFBTSxFQUFFLEVBQ3pDLFFBQVE7QUFDWCxpQkFBSyxjQUFjLEVBQUUsTUFBTSxXQUFXLFlBQVksY0FBYyxLQUFLO0FBQ3JFLGlCQUFLLFlBQVk7QUFBQSxVQUNuQixDQUFDO0FBQ0QsZ0JBQU0sWUFBWSxTQUFTO0FBRTNCLGdCQUFNLFNBQVMsU0FBUyxjQUFjLFFBQVE7QUFDOUMsaUJBQU8sT0FBTztBQUNkLGlCQUFPLFlBQVk7QUFDbkIsaUJBQU8sV0FBVyxLQUFLLElBQUksUUFBUSxLQUFLO0FBQ3hDLGlCQUFPLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHNDQUtXLEtBQUssWUFBWTtBQUFBO0FBRS9DLGlCQUFPLGlCQUFpQixTQUFTLE1BQU07QUFDckMsaUJBQUssSUFBSSx1QkFBdUIsVUFBVTtBQUMxQyxpQkFBSyxjQUFjO0FBQ25CLGlCQUFLLFlBQVk7QUFBQSxVQUNuQixDQUFDO0FBQ0QsZ0JBQU0sWUFBWSxNQUFNO0FBRXhCLGdCQUFNLFdBQVcsU0FBUyxjQUFjLFFBQVE7QUFDaEQsbUJBQVMsT0FBTztBQUNoQixtQkFBUyxZQUFZO0FBQ3JCLG1CQUFTLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFPckIsbUJBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUN2QyxpQkFBSyxJQUFJLG9CQUFvQixVQUFVO0FBQ3ZDLGlCQUFLLGNBQWM7QUFDbkIsaUJBQUssWUFBWTtBQUFBLFVBQ25CLENBQUM7QUFDRCxnQkFBTSxZQUFZLFFBQVE7QUFBQSxRQUM1QixPQUFPO0FBRUwsZUFBSyxTQUFTLFlBQVk7QUFBQTtBQUFBO0FBQUEsZ0RBR2MsS0FBSyxpQkFBaUIsSUFBSTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQWNsRSxnQkFBTSxXQUFXLEtBQUssU0FBUyxjQUFjLGVBQWU7QUFDNUQsZ0JBQU0sWUFBWSxLQUFLLFNBQVMsY0FBYyxnQkFBZ0I7QUFFOUQscUJBQVcsS0FBSyxLQUFLLE9BQU87QUFDMUIsa0JBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxnQkFBSSxPQUFPO0FBQ1gsa0JBQU0sVUFBVSxLQUFLLGlCQUFpQixJQUFJLEVBQUUsRUFBRTtBQUM5QyxrQkFBTSxXQUFXLEtBQUsseUJBQXlCLEVBQUU7QUFDakQsZ0JBQUksWUFBWSxjQUFjLFVBQVUsYUFBYSxXQUFXLGNBQWMsRUFBRTtBQUNoRixnQkFBSSxjQUFjLEdBQUcsRUFBRSxJQUFJLEtBQUssRUFBRSxHQUFHLFlBQVksQ0FBQztBQUNsRCxnQkFBSSxXQUFXO0FBQ2YsZ0JBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxtQkFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixtQkFBSyx1QkFBdUIsRUFBRTtBQUM5QixtQkFBSyxZQUFZO0FBQUEsWUFDbkIsQ0FBQztBQUNELHFCQUFTLFlBQVksR0FBRztBQUFBLFVBQzFCO0FBRUEscUJBQVcsTUFBTSxLQUFLLHNCQUFzQjtBQUMxQyxrQkFBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLGdCQUFJLE9BQU87QUFDWCxrQkFBTSxVQUFVLEtBQUssaUJBQWlCLElBQUksR0FBRyxFQUFFO0FBQy9DLGdCQUFJLFlBQVksY0FBYyxVQUFVLGFBQWEsRUFBRTtBQUN2RCxnQkFBSSxjQUFjLEdBQUcsR0FBRyxLQUFLLEtBQUssR0FBRyxHQUFHLFlBQVksQ0FBQztBQUNyRCxnQkFBSSxXQUFXO0FBQ2YsZ0JBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxrQkFBSSxDQUFDLEtBQUsscUJBQXNCO0FBQ2hDLGtCQUFJLEtBQUsseUJBQXlCLEdBQUcsSUFBSTtBQUN2QyxxQkFBSyxNQUFNLFFBQVEsZUFBZTtBQUNsQyxxQkFBSyxpQkFBaUIsSUFBSSxHQUFHLEVBQUU7QUFDL0IscUJBQUssdUJBQXVCO0FBQzVCLG9CQUFJLEtBQUssaUJBQWlCLFFBQVEsS0FBSyxNQUFNLFFBQVE7QUFDbkQsdUJBQUssSUFBSSxxQkFBcUIsVUFBVTtBQUN4Qyx1QkFBSyxjQUFjO0FBQUEsZ0JBQ3JCO0FBQ0EscUJBQUssWUFBWTtBQUFBLGNBQ25CLE9BQU87QUFDTCxxQkFBSyxNQUFNLFFBQVEsU0FBUztBQUM1QixvQkFBSSxVQUFVLElBQUksT0FBTztBQUN6QiwyQkFBVyxNQUFNLElBQUksVUFBVSxPQUFPLE9BQU8sR0FBRyxHQUFHO0FBQUEsY0FDckQ7QUFBQSxZQUNGLENBQUM7QUFDRCxzQkFBVSxZQUFZLEdBQUc7QUFBQSxVQUMzQjtBQUVBLGVBQUssU0FBUyxjQUFjLGtCQUFrQixFQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDL0UsaUJBQUssY0FBYyxFQUFFLE1BQU0sV0FBVyxZQUFZLGNBQWMsTUFBTTtBQUN0RSxpQkFBSyxZQUFZO0FBQUEsVUFDbkIsQ0FBQztBQUFBLFFBQ0g7QUFDQTtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEtBQUssWUFBWSxTQUFTLFlBQVk7QUFDeEMsY0FBTSxNQUFNLFFBQVEsS0FBSyxJQUFJLE9BQU87QUFDcEMsY0FBTSxRQUFRLEtBQUssSUFBSSxhQUFhO0FBQ3BDLGNBQU0sTUFBTSxLQUFLLElBQUksa0JBQWtCO0FBQ3ZDLGNBQU0sRUFBRSxnQkFBZ0IsYUFBYSxJQUFJLEtBQUssSUFBSSx3QkFBd0I7QUFDMUUsY0FBTSxhQUFhLFVBQVUsVUFBVSxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssSUFBSSxTQUFTLEVBQUU7QUFDM0UsY0FBTSxlQUFlLFVBQVUsYUFBYSxDQUFDO0FBRTdDLGFBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxhQUFLLFNBQVMsWUFBWSxhQUFhLE1BQU0sWUFBWSxRQUFRO0FBQ2pFLGFBQUssU0FBUyxZQUFZO0FBQUE7QUFBQSxrQkFFZCxNQUFNLDJCQUEyQixxQkFBcUI7QUFBQSxxQ0FDbkMsTUFBTSxZQUFZLE9BQU8sS0FBSyxNQUFNLFlBQVksZ0JBQWdCO0FBQUE7QUFBQSxnQ0FFckUsS0FBSyxJQUFJLGNBQWM7QUFBQTtBQUFBO0FBQUE7QUFBQSw0Q0FJWCxHQUFHO0FBQUE7QUFBQTtBQUFBO0FBQUEseUNBSU4sY0FBYyxNQUFNLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQSxvQ0FJckMsS0FBSyxJQUFJLGNBQWMsd0NBQXdDLEtBQUssSUFBSSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUEseUNBSS9FLE1BQU0sZUFBZSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFNekQsY0FBTSxNQUFNLEtBQUssU0FBUyxjQUFjLG1CQUFtQjtBQUUzRCxjQUFNLFlBQVksU0FBUyxjQUFjLFFBQVE7QUFDakQsa0JBQVUsT0FBTztBQUNqQixrQkFBVSxZQUFZO0FBQ3RCLGtCQUFVLGNBQWM7QUFDeEIsa0JBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUN4QyxlQUFLLE1BQU0sUUFBUSxVQUFVO0FBQzdCLGVBQUssYUFBYSxLQUFLLElBQUksU0FBUyxFQUFFO0FBQUEsUUFDeEMsQ0FBQztBQUNELFlBQUksWUFBWSxTQUFTO0FBRXpCLFlBQUksT0FBTyxjQUFjO0FBQ3ZCLGdCQUFNLFVBQVUsU0FBUyxjQUFjLFFBQVE7QUFDL0Msa0JBQVEsT0FBTztBQUNmLGtCQUFRLFlBQVk7QUFDcEIsa0JBQVEsY0FBYyxTQUFTLGFBQWEsSUFBSTtBQUNoRCxrQkFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3RDLGlCQUFLLE1BQU0sUUFBUSxVQUFVO0FBQzdCLGlCQUFLLGFBQWEsYUFBYSxFQUFFO0FBQUEsVUFDbkMsQ0FBQztBQUNELGNBQUksWUFBWSxPQUFPO0FBQUEsUUFDekI7QUFFQSxjQUFNLFVBQVUsU0FBUyxjQUFjLFFBQVE7QUFDL0MsZ0JBQVEsT0FBTztBQUNmLGdCQUFRLFlBQVk7QUFDcEIsZ0JBQVEsY0FBYztBQUN0QixnQkFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3RDLGVBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsZUFBSyxjQUFjO0FBQ25CLGVBQUssSUFBSSxhQUFhLEtBQUssSUFBSSxTQUFTLElBQUksT0FBTztBQUNuRCxlQUFLLFVBQVU7QUFBQSxRQUNqQixDQUFDO0FBQ0QsWUFBSSxZQUFZLE9BQU87QUFBQSxNQUN6QjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QVJyekJBLGlCQUFlLE9BQXNCO0FBQ25DLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksVUFBVTtBQUM1QixTQUFLLE1BQU0sUUFBUTtBQUVuQixVQUFNLE1BQU0sSUFBSSxvQkFBb0I7QUFDcEMsVUFBTSxNQUFNLElBQUksY0FBYyxLQUFLLEtBQUs7QUFDeEMsVUFBTSxXQUFXLElBQUksU0FBUztBQUM5QixhQUFTLGVBQWUsS0FBSyxNQUFNO0FBQ2pDLFVBQUksVUFBVTtBQUFBLElBQ2hCLENBQUM7QUFFRCxVQUFNLE9BQU8sSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUMzQixNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsT0FBTyxPQUFPO0FBQUEsUUFDZCxRQUFRLE9BQU87QUFBQSxNQUNqQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsUUFBUTtBQUFBLElBQ2xCLENBQUM7QUFHRCxXQUFPLFlBQVksTUFBTTtBQUN2QixVQUFJLFFBQVE7QUFBQSxJQUNkLEdBQUcsR0FBRztBQUdOLFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUN4RCxTQUFHLGVBQWU7QUFBQSxJQUNwQixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVEsSUFBSTtBQUFBLFVBQ1osV0FBVyxJQUFJLFNBQVM7QUFBQSxVQUN4QixPQUFPLElBQUksYUFBYTtBQUFBLFVBQ3hCLE9BQU8sSUFBSTtBQUFBLFVBQ1gsZ0JBQWdCLElBQUksa0JBQWtCO0FBQUEsVUFDdEMsZ0JBQWdCLElBQUksU0FBUztBQUFBLFVBQzdCLGNBQWMsS0FBSyxNQUFNLElBQUksZUFBZSxHQUFHLElBQUk7QUFBQSxVQUNuRCxRQUFRLElBQUk7QUFBQSxVQUNaLE9BQU8sSUFBSTtBQUFBLFVBQ1gsaUJBQWlCLElBQUksVUFBVTtBQUFBLFVBQy9CLGNBQWMsSUFBSSxxQkFBcUI7QUFBQSxVQUN2QyxnQkFBZ0IsSUFBSTtBQUFBLFVBQ3BCLGNBQWMsSUFBSTtBQUFBLFVBQ2xCLFNBQVMsSUFBSTtBQUFBLFVBQ2IsT0FBTyxLQUFLLElBQUksR0FBRyxJQUFJLHFCQUFxQixJQUFJLElBQUksVUFBVSxNQUFNO0FBQUEsVUFDcEUsUUFBUTtBQUFBLFlBQ04sZ0JBQWdCLElBQUk7QUFBQSxZQUNwQixvQkFBb0IsSUFBSTtBQUFBLFVBQzFCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0EsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFNBQVM7QUFDYixZQUFJLFVBQVU7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksU0FBUztBQUNiLFlBQUksVUFBVTtBQUFBLE1BQ2hCO0FBQUEsTUFDQSxhQUFhLFdBQW9CO0FBQy9CLFlBQUksYUFBYSxTQUFTO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=

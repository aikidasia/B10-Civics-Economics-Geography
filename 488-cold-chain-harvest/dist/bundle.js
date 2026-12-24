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

  // ../tmp/pf-build-phaser-shim-kdPFaq/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-kdPFaq/phaser-global-shim.cjs"(exports, module) {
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
  var AudioController = class {
    audio;
    loaded = false;
    startedBgm = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.58,
        muteStorageKey: "cold-chain-harvest-muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_atlas.mp3",
          place: "assets/audio/sfx_place.wav",
          harvest: "assets/audio/sfx_harvest.wav",
          dispatch: "assets/audio/sfx_dispatch.wav",
          spoil: "assets/audio/sfx_spoil.wav",
          shock: "assets/audio/sfx_shock.wav",
          levelup: "assets/audio/sfx_levelup.wav",
          click: "assets/audio/sfx_click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.audio.unlock();
        if (!this.startedBgm) {
          this.startedBgm = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    play(key, opts) {
      try {
        this.audio.playSfx(key, {
          volume: opts?.volume ?? 0.55,
          jitter: opts?.jitter ?? 0.05,
          minGapMs: key === "dispatch" ? 220 : 80
        });
      } catch {
      }
    }
    toggleMute() {
      try {
        return this.audio.toggleMute();
      } catch {
        return false;
      }
    }
    isMuted() {
      try {
        return this.audio.isMuted();
      } catch {
        return false;
      }
    }
    dispose() {
      try {
        this.audio.dispose();
      } catch {
      }
    }
  };

  // src/types.ts
  var GRID_SIZE = 9;
  var CENTER_X = 4;
  var CENTER_Y = 4;
  var CYCLE_SECONDS = 10;
  var RING_CONFIG = {
    0: { name: "Metropolis Hub", rent: 0, shortLabel: "CITY" },
    1: { name: "Inner Ring", rent: 16, shortLabel: "INNER \xB7 $16" },
    2: { name: "Middle Ring", rent: 9, shortLabel: "MIDDLE \xB7 $9" },
    3: { name: "Outer Ring", rent: 4, shortLabel: "OUTER \xB7 $4" }
  };
  var BUILDING_CONFIG = {
    dairy: {
      type: "dairy",
      label: "Dairy & Fresh Veg",
      cost: 60,
      energyUpkeep: 0,
      baseCalories: 36,
      baseValue: 48,
      harvestSeconds: 5,
      spoilPerSec: 17.5,
      // High perishability: spoils >50% from Outer Ring without cold chain
      description: "High value & nutrition, rapid spoilage over distance. Ideal in Inner Ring or linked to Cold Chains."
    },
    grain: {
      type: "grain",
      label: "Grain & Livestock",
      cost: 45,
      energyUpkeep: 0,
      baseCalories: 42,
      baseValue: 32,
      harvestSeconds: 5.5,
      spoilPerSec: 2.2,
      // Very durable
      description: "Durable staple crop with low spoilage. Thrives in low-rent Outer Ring; vulnerable to Drought."
    },
    cold_hub: {
      type: "cold_hub",
      label: "Cold-Storage Hub",
      cost: 90,
      energyUpkeep: 6,
      baseCalories: 0,
      baseValue: 0,
      harvestSeconds: 0,
      spoilPerSec: 0,
      description: "Chills all farms within 1 tile (incl. diagonals), cutting transit spoilage by 65% and buffering shocks."
    },
    rail: {
      type: "rail",
      label: "Refrigerated Express Rail",
      cost: 50,
      energyUpkeep: 4,
      baseCalories: 0,
      baseValue: 0,
      harvestSeconds: 0,
      spoilPerSec: 0,
      description: "Connect from the Metropolis outward. Linked farms dispatch fast refrigerated railcars (-80% spoilage, immune to Fuel Spikes)."
    }
  };
  var SHOCK_INFO = {
    drought: {
      title: "Regional Drought",
      warning: "Dry winds approaching! Outer-ring grain harvests will drop sharply. Prepare Crop Subsidy or inner backups.",
      active: "Outer-ring grain output reduced by 65%! Activate Crop Subsidy or rely on Middle/Inner farms."
    },
    fuel_spike: {
      title: "Fuel Price Spike",
      warning: "Diesel prices surging! Truck costs will double soon. Express Rail and Fuel Relief protect margins.",
      active: "Truck transport costs 2x & slower speeds! Refrigerated Express Rail is unaffected."
    },
    market_boom: {
      title: "Metropolis Market Boom",
      warning: "Urban dietary demand expanding! City will require balanced Fresh Produce + Grain with +35% freshness bonus.",
      active: "City demands 50/50 Fresh & Grain variety! Fresh deliveries earn +35% bonus revenue."
    }
  };

  // src/hud.ts
  var TOOL_DEFAULT_INFO = {
    dairy: `<strong>Dairy &amp; Fresh Veg ($60):</strong> ${BUILDING_CONFIG.dairy.description}`,
    grain: `<strong>Grain &amp; Livestock ($45):</strong> ${BUILDING_CONFIG.grain.description}`,
    cold_hub: `<strong>Cold-Storage Hub ($90):</strong> ${BUILDING_CONFIG.cold_hub.description}`,
    rail: `<strong>Refrigerated Express Rail ($50):</strong> ${BUILDING_CONFIG.rail.description}`,
    clear: "<strong>Clear Tile:</strong> Demolish any farm, Cold Hub, or Rail for a 50% budget refund."
  };
  var AtlasHud = class {
    constructor(cb) {
      this.cb = cb;
      this.toolButtons = Array.from(document.querySelectorAll(".tool-btn[data-tool]"));
      this.btnStart.addEventListener("click", () => this.cb.onStart());
      this.btnRestart.addEventListener("click", () => this.cb.onRestart());
      this.btnContinue.addEventListener("click", () => this.cb.onContinue());
      this.btnSpeed.addEventListener("click", () => this.cb.onToggleSpeed());
      this.btnPause.addEventListener("click", () => this.cb.onTogglePause());
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteLabel(muted);
      });
      this.btnHelp.addEventListener("click", () => {
        this.titleModal.classList.remove("hud-hidden");
        this.btnStart.textContent = "Resume Planning";
      });
      this.btnSubsidy.addEventListener("click", () => this.cb.onToggleSubsidy());
      this.btnLocalBoost.addEventListener("click", () => this.cb.onToggleLocalBoost());
      for (const btn of this.toolButtons) {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool;
          this.setSelectedTool(tool);
          this.cb.onSelectTool(tool);
        });
      }
    }
    cb;
    hudRoot = document.getElementById("hud-root");
    titleModal = document.getElementById("title-modal");
    endModal = document.getElementById("end-modal");
    budgetEl = document.getElementById("hud-budget");
    netEl = document.getElementById("hud-net");
    securityEl = document.getElementById("hud-security");
    securityBarEl = document.getElementById("hud-security-bar");
    cityLvEl = document.getElementById("hud-city-lv");
    demandEl = document.getElementById("hud-demand");
    freshChipEl = document.getElementById("hud-fresh-chip");
    grainChipEl = document.getElementById("hud-grain-chip");
    upkeepEl = document.getElementById("hud-upkeep");
    avgFreshEl = document.getElementById("hud-freshness-avg");
    scoreEl = document.getElementById("hud-score");
    cycleEl = document.getElementById("hud-cycle");
    shockBanner = document.getElementById("shock-banner");
    shockTitle = document.getElementById("shock-title");
    shockDesc = document.getElementById("shock-desc");
    shockTimer = document.getElementById("shock-timer");
    infoStrip = document.getElementById("info-strip");
    btnSpeed = document.getElementById("btn-speed");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    btnHelp = document.getElementById("btn-help");
    btnSubsidy = document.getElementById("btn-subsidy");
    btnLocalBoost = document.getElementById("btn-local-boost");
    subsidyState = document.getElementById("subsidy-state");
    boostState = document.getElementById("boost-state");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    btnContinue = document.getElementById("btn-continue");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endSubtitle = document.getElementById("end-subtitle");
    endScore = document.getElementById("end-score");
    endLevel = document.getElementById("end-level");
    endCycles = document.getElementById("end-cycles");
    endFresh = document.getElementById("end-fresh");
    toolButtons;
    selectedTool = "dairy";
    hoverOverride = null;
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "Audio On";
      this.btnMute.classList.toggle("active", muted);
    }
    setSelectedTool(tool) {
      this.selectedTool = tool;
      for (const btn of this.toolButtons) {
        btn.classList.toggle("selected", btn.dataset.tool === tool);
      }
      this.renderInfoStrip();
    }
    setHoverInfo(html) {
      this.hoverOverride = html;
      this.renderInfoStrip();
    }
    renderInfoStrip() {
      this.infoStrip.innerHTML = this.hoverOverride ?? TOOL_DEFAULT_INFO[this.selectedTool];
    }
    update(snap) {
      if (snap.screen === "title") {
        this.titleModal.classList.remove("hud-hidden");
        this.btnStart.textContent = "Start Planning";
        this.hudRoot.classList.add("hud-hidden");
        this.endModal.classList.add("hud-hidden");
        return;
      }
      this.titleModal.classList.add("hud-hidden");
      this.hudRoot.classList.remove("hud-hidden");
      if (snap.screen === "gameover" || snap.screen === "victory") {
        this.endModal.classList.remove("hud-hidden");
        const isWin = snap.screen === "victory";
        this.endKicker.textContent = isWin ? "Regional Mastery Achieved" : "Regional Supply Report";
        this.endTitle.textContent = isWin ? "Resilient Metropolis!" : "Food Security Crisis";
        this.endSubtitle.textContent = isWin ? "Your Von Th\xFCnen rings and cold-chain corridors fed a Level 5 Metropolis through regional shocks!" : "Deliveries fell short of urban demand. Balance Inner Ring produce, Outer Ring grain, and Cold Chains.";
        this.endScore.textContent = String(snap.score);
        this.endLevel.textContent = `Lv ${snap.metropolisLevel}`;
        this.endCycles.textContent = String(snap.cycle - 1);
        this.endFresh.textContent = `${snap.avgFreshness}%`;
        this.btnContinue.classList.toggle("hud-hidden", !isWin);
      } else {
        this.endModal.classList.add("hud-hidden");
      }
      const totalUpkeep = snap.projectedRent + snap.projectedEnergy + snap.projectedPolicyCost;
      const netCycle = snap.projectedIncome - totalUpkeep;
      this.budgetEl.textContent = `$${snap.budget}`;
      this.netEl.textContent = `(${netCycle >= 0 ? "+" : ""}$${netCycle}/c)`;
      this.netEl.style.color = netCycle >= 0 ? "#3b6b37" : "#b5302a";
      this.securityEl.textContent = `${snap.foodSecurity}%`;
      this.securityBarEl.style.width = `${snap.foodSecurity}%`;
      this.securityBarEl.style.backgroundColor = snap.foodSecurity >= 65 ? "#4a7846" : snap.foodSecurity >= 35 ? "#c77d1c" : "#b5302a";
      this.cityLvEl.textContent = `Lv ${snap.metropolisLevel}`;
      this.demandEl.textContent = `${snap.caloriesDelivered}/${snap.caloriesDemand} Cal`;
      this.freshChipEl.textContent = `Fresh ${snap.freshDelivered}`;
      this.grainChipEl.textContent = `Grain ${snap.grainDelivered}`;
      this.upkeepEl.textContent = `$${totalUpkeep}/c`;
      this.avgFreshEl.textContent = `Avg Fresh: ${snap.avgFreshness}%`;
      this.scoreEl.textContent = String(snap.score);
      this.cycleEl.textContent = `Cycle ${snap.cycle}`;
      this.btnSpeed.textContent = `${snap.speedMultiplier}x`;
      this.btnSpeed.classList.toggle("active", snap.speedMultiplier === 2);
      this.btnPause.textContent = snap.paused ? "Resume" : "Pause";
      this.btnPause.classList.toggle("active", snap.paused);
      this.btnSubsidy.classList.toggle("policy-on", snap.cropSubsidy);
      this.subsidyState.textContent = snap.cropSubsidy ? "ACTIVE \xB7 -$20/c" : "Off \xB7 $20/c";
      this.btnLocalBoost.classList.toggle("policy-on", snap.localBoost);
      this.boostState.textContent = snap.localBoost ? "ACTIVE \xB7 -$15/c" : "Off \xB7 $15/c";
      if (snap.shock.phase === "calm" || snap.shock.type === "none") {
        this.shockBanner.classList.add("hud-hidden");
      } else {
        const info = SHOCK_INFO[snap.shock.type];
        this.shockBanner.classList.remove("hud-hidden");
        this.shockBanner.classList.toggle("warning", snap.shock.phase === "warning");
        this.shockBanner.classList.toggle("boom", snap.shock.type === "market_boom" && snap.shock.phase === "active");
        this.shockTitle.textContent = snap.shock.phase === "warning" ? `Alert: ${info.title}` : info.title;
        this.shockDesc.textContent = snap.shock.phase === "warning" ? info.warning : info.active;
        this.shockTimer.textContent = `${Math.ceil(snap.shock.timer)}s`;
      }
    }
  };

  // src/scenes/AtlasScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var AtlasScene = class extends import_phaser.default.Scene {
    sim;
    selectedTool = "dairy";
    onHoverInfo;
    onFirstGesture;
    bgImage;
    gridGraphics;
    overlayGraphics;
    railGraphics;
    vehicleBarGraphics;
    hoverGraphics;
    tileSprites = /* @__PURE__ */ new Map();
    vehicleVisuals = /* @__PURE__ */ new Map();
    popupVisuals = /* @__PURE__ */ new Map();
    ringLabels = [];
    boardX = 0;
    boardY = 0;
    tileSize = 60;
    hoverTile = null;
    resizeHandler;
    tileUpdatedHandler;
    popupHandler;
    lastDroughtVisual = false;
    constructor() {
      super("AtlasScene");
    }
    preload() {
      this.load.image("atlas_map", "assets/backgrounds/atlas_map.png");
      this.load.image("metropolis", "assets/sprites/metropolis.png");
      this.load.image("dairy_farm", "assets/sprites/dairy_farm.png");
      this.load.image("grain_farm", "assets/sprites/grain_farm.png");
      this.load.image("cold_hub", "assets/sprites/cold_hub.png");
      this.load.image("farm_truck", "assets/sprites/farm_truck.png");
      this.load.image("railcar", "assets/sprites/railcar.png");
    }
    create() {
      this.tileSprites.clear();
      this.vehicleVisuals.clear();
      this.popupVisuals.clear();
      this.ringLabels = [];
      this.hoverTile = null;
      this.bgImage = this.add.image(0, 0, "atlas_map").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(2);
      this.railGraphics = this.add.graphics().setDepth(4);
      this.overlayGraphics = this.add.graphics().setDepth(12);
      this.vehicleBarGraphics = this.add.graphics().setDepth(22);
      this.hoverGraphics = this.add.graphics().setDepth(24);
      const labelStyle = {
        fontFamily: "AtlasSerif, serif",
        fontSize: "12px",
        color: "#3a291a",
        backgroundColor: "#f6eedce6",
        padding: { x: 6, y: 2 }
      };
      const texts = [
        "INNER RING \xB7 HIGH RENT ($16)",
        "MIDDLE RING \xB7 MIXED ($9)",
        "OUTER RING \xB7 LOW RENT ($4)"
      ];
      for (const txt of texts) {
        const t = this.add.text(0, 0, txt, labelStyle).setOrigin(0.5, 0.5).setDepth(14);
        this.ringLabels.push(t);
      }
      this.layoutBoard(this.scale.width, this.scale.height);
      this.syncAllTileSprites();
      this.input.on("pointermove", (pointer) => {
        const cell = this.screenToGrid(pointer.x, pointer.y);
        this.hoverTile = cell;
        this.emitHoverTooltip();
      });
      this.input.on("pointerdown", (pointer) => {
        this.onFirstGesture?.();
        const cell = this.screenToGrid(pointer.x, pointer.y);
        if (!cell) return;
        this.hoverTile = cell;
        if (this.sim.screen === "playing") {
          const placed = this.sim.placeTool(cell.gx, cell.gy, this.selectedTool);
          if (placed) {
            this.syncAllTileSprites();
            this.emitHoverTooltip();
          }
        }
      });
      this.tileUpdatedHandler = () => {
        this.syncAllTileSprites();
      };
      this.popupHandler = (popup) => {
        this.spawnPopupVisual(popup);
      };
      this.sim.on("tileUpdated", this.tileUpdatedHandler);
      this.sim.on("popup", this.popupHandler);
      this.resizeHandler = (gameSize) => {
        this.layoutBoard(gameSize.width, gameSize.height);
        this.syncAllTileSprites();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
        if (this.tileUpdatedHandler) this.sim.off("tileUpdated", this.tileUpdatedHandler);
        if (this.popupHandler) this.sim.off("popup", this.popupHandler);
      });
    }
    setSelectedTool(tool) {
      this.selectedTool = tool;
      this.emitHoverTooltip();
    }
    refreshBoardAfterReset() {
      for (const v of this.vehicleVisuals.values()) v.sprite.destroy();
      this.vehicleVisuals.clear();
      for (const p of this.popupVisuals.values()) p.container.destroy();
      this.popupVisuals.clear();
      this.syncAllTileSprites();
    }
    layoutBoard(width, height) {
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(bgScale);
      const compact = height <= 460;
      const topSafe = compact ? 52 : 122;
      const bottomSafe = compact ? 62 : 124;
      const sideSafe = 24;
      const availW = Math.max(240, width - sideSafe * 2);
      const availH = Math.max(220, height - topSafe - bottomSafe);
      this.tileSize = Math.floor(Math.min(availW, availH) / GRID_SIZE);
      const boardPx = this.tileSize * GRID_SIZE;
      this.boardX = Math.floor((width - boardPx) * 0.5);
      this.boardY = Math.floor(topSafe + (availH - boardPx) * 0.5);
      const centerPx = this.gridToScreen(CENTER_X, CENTER_Y);
      const ringOffsets = [1.52, 2.52, 3.52];
      const fontSize = Math.max(9, Math.min(12, Math.floor(this.tileSize * 0.19)));
      for (let i = 0; i < this.ringLabels.length; i++) {
        this.ringLabels[i].setFontSize(fontSize).setPosition(centerPx.x, centerPx.y - ringOffsets[i] * this.tileSize).setVisible(this.tileSize >= 32);
      }
      this.drawStaticGrid();
    }
    gridToScreen(gx, gy) {
      return {
        x: this.boardX + (gx + 0.5) * this.tileSize,
        y: this.boardY + (gy + 0.5) * this.tileSize
      };
    }
    screenToGrid(sx, sy) {
      const gx = Math.floor((sx - this.boardX) / this.tileSize);
      const gy = Math.floor((sy - this.boardY) / this.tileSize);
      if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
      return { gx, gy };
    }
    drawStaticGrid() {
      const g = this.gridGraphics;
      g.clear();
      const boardPx = this.tileSize * GRID_SIZE;
      g.fillStyle(16116954, 0.72);
      g.fillRoundedRect(this.boardX - 8, this.boardY - 8, boardPx + 16, boardPx + 16, 12);
      g.lineStyle(2.5, 6112816, 0.9);
      g.strokeRoundedRect(this.boardX - 8, this.boardY - 8, boardPx + 16, boardPx + 16, 12);
      const droughtActive = this.sim.shock.phase === "active" && this.sim.shock.type === "drought";
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.tiles[gy][gx];
          const px = this.boardX + gx * this.tileSize;
          const py = this.boardY + gy * this.tileSize;
          let fillColor = 15326136;
          let fillAlpha = 0.52;
          if (tile.ring === 0) {
            fillColor = 14862237;
            fillAlpha = 0.75;
          } else if (tile.ring === 1) {
            fillColor = 13163446;
            fillAlpha = 0.56;
          } else if (tile.ring === 2) {
            fillColor = 14540986;
            fillAlpha = 0.48;
          } else {
            fillColor = droughtActive ? 14395755 : 15391413;
            fillAlpha = droughtActive ? 0.62 : 0.46;
          }
          g.fillStyle(fillColor, fillAlpha);
          g.fillRect(px + 1, py + 1, this.tileSize - 2, this.tileSize - 2);
          if (tile.chilled && tile.ring !== 0) {
            g.fillStyle(6535132, 0.24);
            g.fillRect(px + 2, py + 2, this.tileSize - 4, this.tileSize - 4);
          }
          g.lineStyle(1, 7231037, 0.32);
          g.strokeRect(px, py, this.tileSize, this.tileSize);
        }
      }
      const center = this.gridToScreen(CENTER_X, CENTER_Y);
      const ringRadii = [1.5 * this.tileSize, 2.5 * this.tileSize, 3.65 * this.tileSize];
      const ringColors = [4880454, 10055723, 8217157];
      for (let i = 0; i < ringRadii.length; i++) {
        this.drawDashedCircle(g, center.x, center.y, ringRadii[i], ringColors[i], 0.72, 2);
      }
    }
    drawDashedCircle(g, cx, cy, radius, color, alpha, lineWidth) {
      g.lineStyle(lineWidth, color, alpha);
      const segments = 48;
      const step = Math.PI * 2 / segments;
      for (let i = 0; i < segments; i += 2) {
        g.beginPath();
        g.arc(cx, cy, radius, i * step, (i + 1.15) * step, false);
        g.strokePath();
      }
    }
    syncAllTileSprites() {
      const activeKeys = /* @__PURE__ */ new Set();
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.tiles[gy][gx];
          const key = `${gx},${gy}`;
          let tex = null;
          if (tile.building === "metropolis") tex = "metropolis";
          else if (tile.building === "dairy") tex = "dairy_farm";
          else if (tile.building === "grain") tex = "grain_farm";
          else if (tile.building === "cold_hub") tex = "cold_hub";
          if (!tex) {
            const existing = this.tileSprites.get(key);
            if (existing) {
              existing.destroy();
              this.tileSprites.delete(key);
            }
            continue;
          }
          activeKeys.add(key);
          const pos = this.gridToScreen(gx, gy);
          const scale = this.tileSize * (tile.building === "metropolis" ? 0.98 : 0.88) / 256;
          let sprite = this.tileSprites.get(key);
          if (!sprite || sprite.texture.key !== tex) {
            if (sprite) sprite.destroy();
            sprite = this.add.image(pos.x, pos.y, tex).setDepth(tile.building === "metropolis" ? 10 : 6);
            this.tileSprites.set(key, sprite);
          }
          sprite.setPosition(pos.x, pos.y).setScale(scale);
        }
      }
      for (const [key, sp] of this.tileSprites.entries()) {
        if (!activeKeys.has(key)) {
          sp.destroy();
          this.tileSprites.delete(key);
        }
      }
      this.drawStaticGrid();
      this.drawRailNetwork();
    }
    drawRailNetwork() {
      const g = this.railGraphics;
      g.clear();
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.tiles[gy][gx];
          if (tile.building !== "rail") continue;
          const c = this.gridToScreen(gx, gy);
          const trackColor = tile.activeRail ? 2386831 : 8153688;
          const sleeperColor = tile.activeRail ? 10475760 : 12891549;
          g.fillStyle(tile.activeRail ? 14282486 : 14997955, 0.9);
          g.fillRoundedRect(
            c.x - this.tileSize * 0.24,
            c.y - this.tileSize * 0.24,
            this.tileSize * 0.48,
            this.tileSize * 0.48,
            5
          );
          let connectedAny = false;
          for (const [dx, dy] of dirs) {
            const nb = this.sim.getTile(gx + dx, gy + dy);
            if (nb && (nb.building === "rail" || nb.building === "metropolis")) {
              connectedAny = true;
              const nc = this.gridToScreen(gx + dx, gy + dy);
              const mx = (c.x + nc.x) * 0.5;
              const my = (c.y + nc.y) * 0.5;
              g.lineStyle(Math.max(6, this.tileSize * 0.17), sleeperColor, 0.95);
              g.lineBetween(c.x, c.y, mx, my);
              const perpX = -dy * Math.max(2, this.tileSize * 0.055);
              const perpY = dx * Math.max(2, this.tileSize * 0.055);
              g.lineStyle(2, trackColor, 1);
              g.lineBetween(c.x + perpX, c.y + perpY, mx + perpX, my + perpY);
              g.lineBetween(c.x - perpX, c.y - perpY, mx - perpX, my - perpY);
            }
          }
          g.fillStyle(trackColor, 1);
          g.fillCircle(c.x, c.y, Math.max(4, this.tileSize * (connectedAny ? 0.09 : 0.13)));
          if (tile.activeRail) {
            g.fillStyle(15268351, 1);
            g.fillCircle(c.x, c.y, Math.max(2, this.tileSize * 0.04));
          }
        }
      }
    }
    spawnPopupVisual(popup) {
      const pos = this.gridToScreen(popup.gx, popup.gy);
      const container = this.add.container(pos.x, pos.y - this.tileSize * 0.2).setDepth(30);
      const bg = this.add.graphics();
      const title = this.add.text(0, popup.subtext ? -6 : 0, popup.text, {
        fontFamily: "AtlasSerif, serif",
        fontSize: "12px",
        color: "#fff9ef"
      }).setOrigin(0.5, 0.5);
      let maxW = title.width;
      let totalH = title.height;
      const children = [bg, title];
      if (popup.subtext) {
        const sub = this.add.text(0, 7, popup.subtext, {
          fontFamily: "AtlasSans, sans-serif",
          fontSize: "10px",
          color: "#f5e8cf"
        }).setOrigin(0.5, 0.5);
        maxW = Math.max(maxW, sub.width);
        totalH += sub.height;
        children.push(sub);
      }
      const padX = 7;
      const padY = 4;
      const colorNum = import_phaser.default.Display.Color.HexStringToColor(popup.color).color;
      bg.fillStyle(colorNum, 0.92);
      bg.fillRoundedRect(-(maxW * 0.5 + padX), -(totalH * 0.5 + padY), maxW + padX * 2, totalH + padY * 2, 6);
      bg.lineStyle(1, 16774108, 0.7);
      bg.strokeRoundedRect(-(maxW * 0.5 + padX), -(totalH * 0.5 + padY), maxW + padX * 2, totalH + padY * 2, 6);
      container.add(children);
      this.popupVisuals.set(popup.id, { container, id: popup.id });
    }
    emitHoverTooltip() {
      if (!this.onHoverInfo) return;
      if (!this.hoverTile) {
        this.onHoverInfo(null);
        return;
      }
      const tile = this.sim.getTile(this.hoverTile.gx, this.hoverTile.gy);
      if (!tile) {
        this.onHoverInfo(null);
        return;
      }
      const ringInfo = RING_CONFIG[tile.ring];
      if (tile.building === "metropolis") {
        this.onHoverInfo(
          `<strong>Metropolis Hub (Lv ${this.sim.metropolisLevel}):</strong> Needs ${this.sim.getCaloriesDemand()} Cal/cycle with Fresh + Grain variety. Connect Express Rail directly to this hub!`
        );
        return;
      }
      if (this.selectedTool === "dairy" || this.selectedTool === "grain") {
        const est = this.sim.estimateFreshness(tile.gx, tile.gy, this.selectedTool);
        const cfg = BUILDING_CONFIG[this.selectedTool];
        const freshTag = est.freshness < 55 ? `<span style="color:#ff9e96">~${est.freshness}% Fresh (SPOILS!)</span>` : `<span style="color:#a9eb9b">~${est.freshness}% Fresh</span>`;
        const modeTag = est.mode === "rail" ? "Refrig. Rail" : est.chilled ? "Chilled Truck" : "Standard Truck";
        this.onHoverInfo(
          `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) \xB7 Build <strong>${cfg.label}</strong> ($${cfg.cost}) \u2192 ${modeTag}, Est. Arrival: ${freshTag}`
        );
        return;
      }
      if (this.selectedTool === "cold_hub") {
        this.onHoverInfo(
          `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) \xB7 <strong>Cold-Storage Hub</strong> ($90, -$6/c Energy): Chills all 8 adjacent tiles (-65% spoilage).`
        );
        return;
      }
      if (this.selectedTool === "rail") {
        this.onHoverInfo(
          `<strong>${ringInfo.name}</strong> (Rent $${ringInfo.rent}/c) \xB7 <strong>Express Rail</strong> ($50, -$4/c Energy): Link outward from the Metropolis to dispatch fast refrigerated railcars.`
        );
        return;
      }
      this.onHoverInfo(
        `<strong>${ringInfo.name}</strong> \xB7 ${tile.building === "none" ? "Empty tile" : `Clear ${BUILDING_CONFIG[tile.building].label} for 50% refund`}.`
      );
    }
    update(_time, delta) {
      this.sim.step(delta / 1e3);
      const droughtNow = this.sim.shock.phase === "active" && this.sim.shock.type === "drought";
      if (droughtNow !== this.lastDroughtVisual) {
        this.lastDroughtVisual = droughtNow;
        this.drawStaticGrid();
      }
      this.drawTileOverlays();
      this.syncVehicles();
      this.syncPopups(delta / 1e3);
      this.drawHoverPreview();
    }
    drawTileOverlays() {
      const g = this.overlayGraphics;
      g.clear();
      const droughtActive = this.sim.shock.phase === "active" && this.sim.shock.type === "drought";
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.tiles[gy][gx];
          if (tile.building !== "dairy" && tile.building !== "grain") continue;
          const c = this.gridToScreen(gx, gy);
          const r = Math.max(6, this.tileSize * 0.14);
          const bx = c.x + this.tileSize * 0.28;
          const by = c.y - this.tileSize * 0.28;
          g.fillStyle(2892055, 0.72);
          g.fillCircle(bx, by, r + 1.5);
          g.lineStyle(2.5, tile.building === "dairy" ? 9426556 : 15909198, 1);
          g.beginPath();
          g.arc(bx, by, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tile.harvestProgress, false);
          g.strokePath();
          if (tile.railLinked || tile.chilled) {
            const fx = c.x - this.tileSize * 0.29;
            const fy = c.y - this.tileSize * 0.29;
            g.fillStyle(tile.railLinked ? 1994393 : 5943510, 0.95);
            g.fillCircle(fx, fy, Math.max(4, this.tileSize * 0.1));
            g.lineStyle(1.5, 15924223, 1);
            g.strokeCircle(fx, fy, Math.max(4, this.tileSize * 0.1));
          }
          if (droughtActive && tile.building === "grain" && tile.ring === 3 && !this.sim.cropSubsidy) {
            g.lineStyle(2, 13189674, 0.85);
            g.strokeRect(
              c.x - this.tileSize * 0.44,
              c.y - this.tileSize * 0.44,
              this.tileSize * 0.88,
              this.tileSize * 0.88
            );
          }
        }
      }
    }
    syncVehicles() {
      const activeIds = /* @__PURE__ */ new Set();
      const barG = this.vehicleBarGraphics;
      barG.clear();
      for (const s of this.sim.shipments) {
        activeIds.add(s.id);
        const pos = this.gridToScreen(s.gx, s.gy);
        const tex = s.mode === "rail" ? "railcar" : "farm_truck";
        let vis = this.vehicleVisuals.get(s.id);
        if (!vis) {
          const sprite = this.add.image(pos.x, pos.y, tex).setDepth(20);
          vis = { sprite, lastMode: s.mode };
          this.vehicleVisuals.set(s.id, vis);
        }
        const targetW = this.tileSize * (s.mode === "rail" ? 0.56 : 0.46);
        const scale = targetW / 256;
        vis.sprite.setPosition(pos.x, pos.y).setScale(scale).setRotation(s.angle);
        const barW = Math.max(20, this.tileSize * 0.46);
        const barH = 5;
        const bx = pos.x - barW * 0.5;
        const by = pos.y - this.tileSize * 0.28;
        const pct = Math.max(0, Math.min(1, s.freshness / 100));
        barG.fillStyle(2300434, 0.85);
        barG.fillRoundedRect(bx - 1, by - 1, barW + 2, barH + 2, 2);
        let col = 6076508;
        if (s.freshness < 55) col = 14238518;
        else if (s.freshness < 78) col = 15247416;
        else if (s.chilled) col = 5227511;
        barG.fillStyle(col, 1);
        barG.fillRect(bx, by, barW * pct, barH);
      }
      for (const [id, vis] of this.vehicleVisuals.entries()) {
        if (!activeIds.has(id)) {
          vis.sprite.destroy();
          this.vehicleVisuals.delete(id);
        }
      }
    }
    syncPopups(dt) {
      const aliveIds = new Set(this.sim.popups.map((p) => p.id));
      for (const [id, pv] of this.popupVisuals.entries()) {
        if (!aliveIds.has(id)) {
          pv.container.destroy();
          this.popupVisuals.delete(id);
          continue;
        }
        const model = this.sim.popups.find((p) => p.id === id);
        if (model) {
          pv.container.y -= 18 * dt;
          const lifeRatio = Math.max(0, model.ttl / model.maxTtl);
          pv.container.setAlpha(Math.min(1, lifeRatio * 1.8));
        }
      }
    }
    drawHoverPreview() {
      const g = this.hoverGraphics;
      g.clear();
      if (!this.hoverTile || this.sim.screen !== "playing") return;
      const { gx, gy } = this.hoverTile;
      const check = this.sim.canPlace(gx, gy, this.selectedTool);
      const px = this.boardX + gx * this.tileSize;
      const py = this.boardY + gy * this.tileSize;
      if (this.selectedTool === "cold_hub" && check.ok) {
        g.fillStyle(5027296, 0.2);
        g.lineStyle(2, 2783388, 0.75);
        const rx = Math.max(0, gx - 1);
        const ry = Math.max(0, gy - 1);
        const rx2 = Math.min(GRID_SIZE - 1, gx + 1);
        const ry2 = Math.min(GRID_SIZE - 1, gy + 1);
        g.fillRect(
          this.boardX + rx * this.tileSize,
          this.boardY + ry * this.tileSize,
          (rx2 - rx + 1) * this.tileSize,
          (ry2 - ry + 1) * this.tileSize
        );
        g.strokeRect(
          this.boardX + rx * this.tileSize,
          this.boardY + ry * this.tileSize,
          (rx2 - rx + 1) * this.tileSize,
          (ry2 - ry + 1) * this.tileSize
        );
      }
      const borderCol = check.ok ? 2911791 : 11874346;
      g.lineStyle(3, borderCol, 0.95);
      g.strokeRect(px + 2, py + 2, this.tileSize - 4, this.tileSize - 4);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var SHOCK_ORDER = ["drought", "fuel_spike", "market_boom"];
  var GameSimulation = class extends eventemitter3_default {
    tiles = [];
    shipments = [];
    popups = [];
    screen = "title";
    budget = 260;
    foodSecurity = 78;
    score = 0;
    cycle = 1;
    cycleTimer = 0;
    metropolisLevel = 1;
    growthProgress = 0;
    caloriesDelivered = 0;
    freshDelivered = 0;
    grainDelivered = 0;
    totalFreshnessSum = 90;
    deliveriesCount = 1;
    spoilageCount = 0;
    cropSubsidy = false;
    localBoost = false;
    speedMultiplier = 1;
    paused = false;
    endlessMode = false;
    shock = {
      phase: "calm",
      type: "none",
      timer: 26,
      duration: 26
    };
    nextShockIndex = 0;
    nextShipmentId = 1;
    nextPopupId = 1;
    emitAccum = 0;
    constructor() {
      super();
      this.reset("title");
    }
    reset(initialScreen = "playing") {
      this.screen = initialScreen;
      this.budget = 260;
      this.foodSecurity = 78;
      this.score = 0;
      this.cycle = 1;
      this.cycleTimer = 0;
      this.metropolisLevel = 1;
      this.growthProgress = 0;
      this.caloriesDelivered = 0;
      this.freshDelivered = 0;
      this.grainDelivered = 0;
      this.totalFreshnessSum = 92;
      this.deliveriesCount = 1;
      this.spoilageCount = 0;
      this.cropSubsidy = false;
      this.localBoost = false;
      this.speedMultiplier = 1;
      this.paused = false;
      this.endlessMode = false;
      this.shipments = [];
      this.popups = [];
      this.nextShockIndex = 0;
      this.shock = {
        phase: "calm",
        type: "none",
        timer: 24,
        duration: 24
      };
      this.tiles = [];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        const row = [];
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const dx = gx - CENTER_X;
          const dy = gy - CENTER_Y;
          const dist = Math.hypot(dx, dy);
          const cheb = Math.max(Math.abs(dx), Math.abs(dy));
          let ring = 3;
          if (cheb === 0) ring = 0;
          else if (cheb === 1) ring = 1;
          else if (cheb === 2) ring = 2;
          else ring = 3;
          row.push({
            gx,
            gy,
            ring,
            distance: dist,
            building: cheb === 0 ? "metropolis" : "none",
            harvestProgress: 0,
            chilled: false,
            railLinked: false,
            activeRail: false
          });
        }
        this.tiles.push(row);
      }
      this.tiles[CENTER_Y][CENTER_X - 1].building = "dairy";
      this.tiles[CENTER_Y][CENTER_X - 1].harvestProgress = 0.65;
      this.tiles[CENTER_Y][CENTER_X + 3].building = "grain";
      this.tiles[CENTER_Y][CENTER_X + 3].harvestProgress = 0.55;
      this.recomputeNetworks();
      this.emit("stateChanged", this.getSnapshot());
    }
    startGame() {
      if (this.screen === "title") {
        this.screen = "playing";
        this.paused = false;
        this.emit("stateChanged", this.getSnapshot());
      }
    }
    continueEndless() {
      this.endlessMode = true;
      this.screen = "playing";
      this.paused = false;
      this.emit("stateChanged", this.getSnapshot());
    }
    getTile(gx, gy) {
      if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
      return this.tiles[gy][gx];
    }
    getCaloriesDemand() {
      const base = 115 + (this.metropolisLevel - 1) * 52;
      return this.shock.phase === "active" && this.shock.type === "market_boom" ? Math.round(base * 1.15) : base;
    }
    getVarietyTargetFreshRatio() {
      return this.shock.phase === "active" && this.shock.type === "market_boom" ? 0.48 : 0.32;
    }
    canPlace(gx, gy, tool) {
      const tile = this.getTile(gx, gy);
      if (!tile) return { ok: false, reason: "Out of bounds" };
      if (tile.building === "metropolis") return { ok: false, reason: "Metropolis Hub cannot be altered" };
      if (tool === "clear") {
        if (tile.building === "none") return { ok: false, reason: "Tile is already empty" };
        return { ok: true, reason: "Demolish for 50% refund" };
      }
      const cfg = BUILDING_CONFIG[tool];
      if (tile.building !== "none") {
        return { ok: false, reason: "Clear existing structure first" };
      }
      if (this.budget < cfg.cost) {
        return { ok: false, reason: `Need $${cfg.cost} (have $${Math.floor(this.budget)})` };
      }
      return { ok: true, reason: `Build ${cfg.label} ($${cfg.cost})` };
    }
    placeTool(gx, gy, tool) {
      if (this.screen !== "playing") return false;
      const check = this.canPlace(gx, gy, tool);
      if (!check.ok) return false;
      const tile = this.tiles[gy][gx];
      if (tool === "clear") {
        if (tile.building !== "none" && tile.building !== "metropolis") {
          const refund = Math.round(BUILDING_CONFIG[tile.building].cost * 0.5);
          this.budget += refund;
          tile.building = "none";
          tile.harvestProgress = 0;
          this.recomputeNetworks();
          this.emit("tileUpdated", tile);
          this.emit("sfx", "click");
          this.addPopup(gx, gy, `+$${refund}`, "Cleared", "#5d4a36");
          this.emit("stateChanged", this.getSnapshot());
          return true;
        }
        return false;
      }
      const cfg = BUILDING_CONFIG[tool];
      this.budget -= cfg.cost;
      tile.building = tool;
      tile.harvestProgress = 0.25;
      this.recomputeNetworks();
      this.emit("tileUpdated", tile);
      this.emit("sfx", "place");
      if (tool === "dairy" && tile.ring === 3 && !tile.chilled && !tile.railLinked) {
        this.addPopup(gx, gy, "High Spoilage Risk!", "Add Cold Hub or Rail", "#b5302a");
      } else if (tool === "rail" && !tile.activeRail) {
        this.addPopup(gx, gy, "Unlinked Rail", "Connect to City", "#c77d1c");
      } else if (tool === "cold_hub") {
        this.addPopup(gx, gy, "Cold Zone Active", "-65% Spoilage", "#2a789c");
      } else {
        this.addPopup(gx, gy, `-$${cfg.cost}`, cfg.label, "#4a7846");
      }
      this.emit("stateChanged", this.getSnapshot());
      return true;
    }
    toggleSubsidy() {
      if (this.screen !== "playing") return;
      this.cropSubsidy = !this.cropSubsidy;
      this.emit("sfx", "click");
      this.emit("stateChanged", this.getSnapshot());
    }
    toggleLocalBoost() {
      if (this.screen !== "playing") return;
      this.localBoost = !this.localBoost;
      this.emit("sfx", "click");
      this.emit("stateChanged", this.getSnapshot());
    }
    toggleSpeed() {
      this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
      this.emit("sfx", "click");
      this.emit("stateChanged", this.getSnapshot());
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.emit("sfx", "click");
      this.emit("stateChanged", this.getSnapshot());
    }
    triggerShockNow(type) {
      this.shock = {
        phase: "active",
        type,
        timer: 20,
        duration: 20
      };
      this.emit("sfx", "shock");
      this.emit("stateChanged", this.getSnapshot());
    }
    recomputeNetworks() {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.tiles[gy][gx];
          t.chilled = false;
          t.activeRail = false;
          t.railLinked = false;
        }
      }
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          if (this.tiles[gy][gx].building === "cold_hub") {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nb = this.getTile(gx + dx, gy + dy);
                if (nb) nb.chilled = true;
              }
            }
          }
        }
      }
      const queue = [{ gx: CENTER_X, gy: CENTER_Y }];
      const visited = /* @__PURE__ */ new Set([`${CENTER_X},${CENTER_Y}`]);
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      while (queue.length > 0) {
        const curr = queue.shift();
        for (const [dx, dy] of dirs) {
          const nx = curr.gx + dx;
          const ny = curr.gy + dy;
          const key = `${nx},${ny}`;
          if (visited.has(key)) continue;
          const nb = this.getTile(nx, ny);
          if (nb && nb.building === "rail") {
            visited.add(key);
            nb.activeRail = true;
            queue.push({ gx: nx, gy: ny });
          }
        }
      }
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.tiles[gy][gx];
          if (t.building === "dairy" || t.building === "grain") {
            for (const [dx, dy] of dirs) {
              const nb = this.getTile(gx + dx, gy + dy);
              if (nb && nb.activeRail) {
                t.railLinked = true;
                break;
              }
            }
          }
        }
      }
    }
    estimateFreshness(gx, gy, cargo) {
      const tile = this.getTile(gx, gy);
      if (!tile) return { freshness: 100, mode: "truck", chilled: false };
      let chilled = tile.chilled;
      let railLinked = tile.railLinked;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nb = this.getTile(gx + dx, gy + dy);
          if (nb?.building === "cold_hub") chilled = true;
        }
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = this.getTile(gx + dx, gy + dy);
        if (nb?.activeRail) railLinked = true;
      }
      const mode = railLinked ? "rail" : "truck";
      const path = this.buildPathToCity(gx, gy, mode === "rail");
      const pathLen = this.measurePathLength(path);
      const speed = this.getVehicleSpeed(mode, tile.ring);
      const transitSec = pathLen / Math.max(0.2, speed);
      const spoilRate = this.getSpoilRate(cargo, mode, chilled);
      const freshness = Math.max(5, Math.min(100, Math.round(100 - transitSec * spoilRate)));
      return { freshness, mode, chilled };
    }
    getVehicleSpeed(mode, originRing) {
      if (mode === "rail") return 2.45;
      let speed = 0.92;
      if (this.shock.phase === "active" && this.shock.type === "fuel_spike") {
        speed *= this.localBoost ? 0.9 : 0.74;
      } else if (this.localBoost && originRing <= 2) {
        speed *= 1.18;
      }
      return speed;
    }
    getSpoilRate(cargo, mode, chilled) {
      let rate = BUILDING_CONFIG[cargo].spoilPerSec;
      if (mode === "rail") {
        rate *= 0.2;
      } else if (chilled) {
        rate *= 0.35;
      }
      return rate;
    }
    buildPathToCity(startGx, startGy, useRail) {
      if (useRail) {
        const startKey = `${startGx},${startGy}`;
        const queue = [{ gx: startGx, gy: startGy }];
        const parent = /* @__PURE__ */ new Map([[startKey, null]]);
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let found = false;
        while (queue.length > 0) {
          const curr = queue.shift();
          if (curr.gx === CENTER_X && curr.gy === CENTER_Y) {
            found = true;
            break;
          }
          for (const [dx, dy] of dirs) {
            const nx = curr.gx + dx;
            const ny = curr.gy + dy;
            const key = `${nx},${ny}`;
            if (parent.has(key)) continue;
            const nb = this.getTile(nx, ny);
            if (nb && (nb.activeRail || nb.building === "metropolis")) {
              parent.set(key, curr);
              queue.push({ gx: nx, gy: ny });
            }
          }
        }
        if (found) {
          const path = [];
          let cur = { gx: CENTER_X, gy: CENTER_Y };
          while (cur) {
            path.push(cur);
            cur = parent.get(`${cur.gx},${cur.gy}`) ?? null;
          }
          path.reverse();
          return path;
        }
      }
      if (startGx === CENTER_X || startGy === CENTER_Y) {
        return [
          { gx: startGx, gy: startGy },
          { gx: CENTER_X, gy: CENTER_Y }
        ];
      }
      return [
        { gx: startGx, gy: startGy },
        { gx: CENTER_X, gy: startGy },
        { gx: CENTER_X, gy: CENTER_Y }
      ];
    }
    measurePathLength(path) {
      let total = 0;
      for (let i = 1; i < path.length; i++) {
        total += Math.hypot(path[i].gx - path[i - 1].gx, path[i].gy - path[i - 1].gy);
      }
      return Math.max(0.5, total);
    }
    step(rawDtSeconds) {
      const clampedDt = Math.min(Math.max(rawDtSeconds, 0), 0.1);
      if (this.screen === "gameover" || this.screen === "victory") return;
      if (this.paused && this.screen === "playing") return;
      const dt = clampedDt * (this.screen === "title" ? 0.75 : this.speedMultiplier);
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.tiles[gy][gx];
          if (tile.building !== "dairy" && tile.building !== "grain") continue;
          const cfg = BUILDING_CONFIG[tile.building];
          let rateMult = 1;
          if (this.screen === "playing" && this.shock.phase === "active" && this.shock.type === "drought" && tile.building === "grain" && tile.ring === 3) {
            rateMult *= this.cropSubsidy ? 0.8 : 0.35;
          } else if (this.cropSubsidy && this.screen === "playing") {
            rateMult *= 1.25;
          }
          tile.harvestProgress += dt / cfg.harvestSeconds * rateMult;
          if (tile.harvestProgress >= 1) {
            tile.harvestProgress -= 1;
            this.dispatchShipment(tile);
          }
        }
      }
      for (let i = this.shipments.length - 1; i >= 0; i--) {
        const s = this.shipments[i];
        s.freshness = Math.max(5, s.freshness - s.spoilRatePerSec * dt);
        let remainingDist = s.speedTilesPerSec * dt;
        while (remainingDist > 0 && s.segmentIndex < s.path.length - 1) {
          const a = s.path[s.segmentIndex];
          const b = s.path[s.segmentIndex + 1];
          const segLen = Math.max(1e-3, Math.hypot(b.gx - a.gx, b.gy - a.gy));
          const distLeftInSeg = (1 - s.segmentT) * segLen;
          if (remainingDist >= distLeftInSeg) {
            remainingDist -= distLeftInSeg;
            s.segmentIndex++;
            s.segmentT = 0;
          } else {
            s.segmentT += remainingDist / segLen;
            remainingDist = 0;
          }
        }
        if (s.segmentIndex >= s.path.length - 1) {
          this.arriveShipment(s);
          this.shipments.splice(i, 1);
        } else {
          const a = s.path[s.segmentIndex];
          const b = s.path[s.segmentIndex + 1];
          s.gx = a.gx + (b.gx - a.gx) * s.segmentT;
          s.gy = a.gy + (b.gy - a.gy) * s.segmentT;
          s.angle = Math.atan2(b.gy - a.gy, b.gx - a.gx);
        }
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        this.popups[i].ttl -= clampedDt;
        if (this.popups[i].ttl <= 0) {
          this.popups.splice(i, 1);
        }
      }
      if (this.screen !== "playing") return;
      this.shock.timer -= dt;
      if (this.shock.timer <= 0) {
        if (this.shock.phase === "calm") {
          const nextType = SHOCK_ORDER[this.nextShockIndex % SHOCK_ORDER.length];
          this.nextShockIndex++;
          this.shock = { phase: "warning", type: nextType, timer: 5, duration: 5 };
          this.emit("sfx", "shock");
        } else if (this.shock.phase === "warning") {
          this.shock = { phase: "active", type: this.shock.type, timer: 20, duration: 20 };
          this.emit("sfx", "shock");
        } else {
          this.shock = { phase: "calm", type: "none", timer: 22, duration: 22 };
        }
        this.emit("stateChanged", this.getSnapshot());
      }
      this.cycleTimer += dt;
      if (this.cycleTimer >= CYCLE_SECONDS) {
        this.cycleTimer -= CYCLE_SECONDS;
        this.settleCycle();
      }
      this.emitAccum += clampedDt;
      if (this.emitAccum >= 0.2) {
        this.emitAccum = 0;
        this.emit("stateChanged", this.getSnapshot());
      }
    }
    dispatchShipment(tile) {
      const cargo = tile.building;
      const cfg = BUILDING_CONFIG[cargo];
      const mode = tile.railLinked ? "rail" : "truck";
      const path = this.buildPathToCity(tile.gx, tile.gy, mode === "rail");
      const speed = this.getVehicleSpeed(mode, tile.ring);
      const spoilRate = this.getSpoilRate(cargo, mode, tile.chilled);
      let transportCost = mode === "rail" ? 2 : Math.round(tile.distance * 2.5);
      if (mode === "truck" && this.shock.phase === "active" && this.shock.type === "fuel_spike") {
        transportCost = Math.round(transportCost * (this.localBoost ? 1.15 : 2.1));
      }
      const shipment = {
        id: this.nextShipmentId++,
        cargo,
        mode,
        chilled: tile.chilled || mode === "rail",
        path,
        segmentIndex: 0,
        segmentT: 0,
        gx: tile.gx,
        gy: tile.gy,
        angle: Math.atan2(path[1].gy - path[0].gy, path[1].gx - path[0].gx),
        freshness: 100,
        spoilRatePerSec: spoilRate,
        speedTilesPerSec: speed,
        baseCalories: cfg.baseCalories,
        baseValue: cfg.baseValue,
        transportCost
      };
      this.shipments.push(shipment);
      if (this.screen === "playing") {
        this.emit("sfx", "dispatch");
      }
    }
    arriveShipment(s) {
      if (this.screen !== "playing") return;
      const freshRatio = s.freshness / 100;
      const deliveredCal = Math.max(4, Math.round(s.baseCalories * freshRatio));
      let grossValue = Math.round(s.baseValue * freshRatio);
      if (this.shock.phase === "active" && this.shock.type === "market_boom" && s.freshness >= 75) {
        grossValue = Math.round(grossValue * 1.35);
      }
      const netProfit = grossValue - s.transportCost;
      this.budget += netProfit;
      this.caloriesDelivered += deliveredCal;
      if (s.cargo === "dairy") this.freshDelivered += deliveredCal;
      else this.grainDelivered += deliveredCal;
      this.totalFreshnessSum += s.freshness;
      this.deliveriesCount++;
      this.score += Math.round(deliveredCal * (0.5 + freshRatio * 0.8) * this.metropolisLevel);
      if (s.freshness < 55) {
        this.spoilageCount++;
        const spoiledPct = Math.round(100 - s.freshness);
        this.addPopup(CENTER_X, CENTER_Y - 0.35, `${spoiledPct}% Spoiled!`, `+${deliveredCal} Cal`, "#b5302a");
        this.emit("sfx", "spoil");
      } else {
        const sign = netProfit >= 0 ? "+" : "";
        this.addPopup(
          CENTER_X,
          CENTER_Y - 0.35,
          `${sign}$${netProfit} \xB7 +${deliveredCal} Cal`,
          `${Math.round(s.freshness)}% Fresh`,
          s.chilled ? "#2a789c" : "#4a7846"
        );
        this.emit("sfx", "harvest");
      }
    }
    settleCycle() {
      const { rent, energy, policyCost } = this.computeCycleCosts();
      const totalUpkeep = rent + energy + policyCost;
      this.budget = Math.max(0, this.budget - totalUpkeep);
      const demand = this.getCaloriesDemand();
      const calRatio = Math.min(1.25, this.caloriesDelivered / Math.max(1, demand));
      const totalCal = Math.max(1, this.freshDelivered + this.grainDelivered);
      const freshShare = this.freshDelivered / totalCal;
      const grainShare = this.grainDelivered / totalCal;
      const targetFresh = this.getVarietyTargetFreshRatio();
      const hasVariety = freshShare >= targetFresh * 0.75 && grainShare >= 0.22;
      const varietyMod = hasVariety ? 1 : 0.78;
      const fulfillment = calRatio * varietyMod;
      let coldHubCount = 0;
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          if (this.tiles[gy][gx].building === "cold_hub") coldHubCount++;
        }
      }
      const bufferBonus = Math.min(4, coldHubCount * 1.5);
      if (fulfillment >= 0.92) {
        const secGain = Math.round(6 + (fulfillment - 0.92) * 18 + bufferBonus);
        this.foodSecurity = Math.min(100, this.foodSecurity + secGain);
        this.growthProgress += Math.round(36 + (fulfillment - 0.92) * 45);
        this.score += 120 * this.metropolisLevel;
        this.addPopup(CENTER_X, CENTER_Y + 0.45, `Cycle ${this.cycle} Met!`, `Security +${secGain}%`, "#4a7846");
      } else if (fulfillment >= 0.65) {
        const secDelta = Math.round((fulfillment - 0.85) * 28 + bufferBonus * 0.5);
        this.foodSecurity = Math.max(0, Math.min(100, this.foodSecurity + secDelta));
        this.growthProgress = Math.max(0, this.growthProgress + 10);
        this.addPopup(CENTER_X, CENTER_Y + 0.45, hasVariety ? "Tight Supply" : "Low Dietary Variety", `Rent/E -$${totalUpkeep}`, "#c77d1c");
      } else {
        const secDrop = Math.max(7, Math.round((0.88 - fulfillment) * 26 - bufferBonus));
        this.foodSecurity = Math.max(0, this.foodSecurity - secDrop);
        this.addPopup(CENTER_X, CENTER_Y + 0.45, `Food Shortage!`, `Security -${secDrop}%`, "#b5302a");
        this.emit("sfx", "spoil");
      }
      if (this.growthProgress >= 100) {
        this.growthProgress -= 100;
        this.metropolisLevel++;
        const grant = 75 + this.metropolisLevel * 20;
        this.budget += grant;
        this.score += 400 * this.metropolisLevel;
        this.addPopup(CENTER_X, CENTER_Y - 0.6, `Metropolis Lv ${this.metropolisLevel}!`, `Grant +$${grant}`, "#b84b2c");
        this.emit("sfx", "levelup");
        if (this.metropolisLevel >= 5 && !this.endlessMode) {
          this.screen = "victory";
        }
      }
      if (this.foodSecurity <= 0) {
        this.foodSecurity = 0;
        this.screen = "gameover";
      }
      this.cycle++;
      this.caloriesDelivered = 0;
      this.freshDelivered = 0;
      this.grainDelivered = 0;
      this.emit("stateChanged", this.getSnapshot());
    }
    computeCycleCosts() {
      let rent = 0;
      let energy = 0;
      let estIncome = 0;
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.tiles[gy][gx];
          if (t.building === "none" || t.building === "metropolis") continue;
          const cfg = BUILDING_CONFIG[t.building];
          rent += RING_CONFIG[t.ring].rent;
          energy += cfg.energyUpkeep;
          if (t.building === "dairy" || t.building === "grain") {
            const est = this.estimateFreshness(gx, gy, t.building);
            const cyclesPerSeason = CYCLE_SECONDS / cfg.harvestSeconds;
            const gross = cfg.baseValue * (est.freshness / 100);
            const transport = est.mode === "rail" ? 2 : Math.round(t.distance * 2.5);
            estIncome += Math.max(0, (gross - transport) * cyclesPerSeason);
          }
        }
      }
      const policyCost = (this.cropSubsidy ? 20 : 0) + (this.localBoost ? 15 : 0);
      return { rent, energy, policyCost, estIncome: Math.round(estIncome) };
    }
    addPopup(gx, gy, text, subtext, color) {
      const popup = {
        id: this.nextPopupId++,
        gx,
        gy,
        text,
        subtext,
        color,
        ttl: 1.9,
        maxTtl: 1.9
      };
      this.popups.push(popup);
      if (this.popups.length > 14) {
        this.popups.shift();
      }
      this.emit("popup", popup);
    }
    getSnapshot() {
      const costs = this.computeCycleCosts();
      return {
        screen: this.screen,
        budget: Math.round(this.budget),
        foodSecurity: Math.round(this.foodSecurity),
        score: Math.round(this.score),
        cycle: this.cycle,
        cycleProgress: this.cycleTimer / CYCLE_SECONDS,
        metropolisLevel: this.metropolisLevel,
        growthProgress: Math.min(100, Math.round(this.growthProgress)),
        caloriesDelivered: this.caloriesDelivered,
        caloriesDemand: this.getCaloriesDemand(),
        freshDelivered: this.freshDelivered,
        grainDelivered: this.grainDelivered,
        varietyTargetFreshRatio: this.getVarietyTargetFreshRatio(),
        projectedRent: costs.rent,
        projectedEnergy: costs.energy,
        projectedPolicyCost: costs.policyCost,
        projectedIncome: costs.estIncome,
        avgFreshness: Math.round(this.totalFreshnessSum / Math.max(1, this.deliveriesCount)),
        spoilageCount: this.spoilageCount,
        deliveriesCount: this.deliveriesCount,
        cropSubsidy: this.cropSubsidy,
        localBoost: this.localBoost,
        speedMultiplier: this.speedMultiplier,
        paused: this.paused,
        shock: { ...this.shock },
        endlessMode: this.endlessMode
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 400))
      ]);
    } catch {
    }
    const sim = new GameSimulation();
    const audio = new AudioController();
    void audio.preload();
    const atlasScene = new AtlasScene();
    atlasScene.sim = sim;
    const hud = new AtlasHud({
      onStart: () => {
        audio.unlockAndStartBgm();
        audio.play("click");
        if (sim.screen === "title") {
          sim.startGame();
        } else {
          document.getElementById("title-modal")?.classList.add("hud-hidden");
        }
      },
      onRestart: () => {
        audio.unlockAndStartBgm();
        audio.play("click");
        sim.reset("playing");
        atlasScene.refreshBoardAfterReset();
      },
      onContinue: () => {
        audio.play("click");
        sim.continueEndless();
      },
      onSelectTool: (tool) => {
        audio.unlockAndStartBgm();
        audio.play("click");
        atlasScene.setSelectedTool(tool);
      },
      onToggleSubsidy: () => {
        audio.unlockAndStartBgm();
        sim.toggleSubsidy();
      },
      onToggleLocalBoost: () => {
        audio.unlockAndStartBgm();
        sim.toggleLocalBoost();
      },
      onToggleSpeed: () => {
        audio.unlockAndStartBgm();
        sim.toggleSpeed();
      },
      onTogglePause: () => {
        audio.unlockAndStartBgm();
        sim.togglePause();
      },
      onToggleMute: () => {
        audio.unlockAndStartBgm();
        return audio.toggleMute();
      }
    });
    hud.setMuteLabel(audio.isMuted());
    atlasScene.onHoverInfo = (html) => hud.setHoverInfo(html);
    atlasScene.onFirstGesture = () => audio.unlockAndStartBgm();
    sim.on("stateChanged", (snap) => {
      hud.update(snap);
      syncWindowHandle();
    });
    sim.on("sfx", (key) => {
      audio.play(key);
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (sim.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        audio.unlockAndStartBgm();
        sim.startGame();
        return;
      }
      if (sim.screen !== "playing") return;
      const map = {
        "1": "dairy",
        "2": "grain",
        "3": "cold_hub",
        "4": "rail",
        "5": "clear"
      };
      if (map[e.key]) {
        const tool = map[e.key];
        atlasScene.setSelectedTool(tool);
        hud.setSelectedTool(tool);
        audio.play("click");
      } else if (e.key === " ") {
        e.preventDefault();
        sim.togglePause();
      } else if (e.key.toLowerCase() === "q") {
        sim.toggleSubsidy();
      } else if (e.key.toLowerCase() === "e") {
        sim.toggleLocalBoost();
      } else if (e.key.toLowerCase() === "m") {
        hud.setMuteLabel(audio.toggleMute());
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#e9dcc0",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [atlasScene]
    });
    game.events.once("ready", () => {
      game.canvas?.addEventListener("webglcontextlost", (evt) => {
        evt.preventDefault();
        sim.paused = true;
      });
      game.canvas?.addEventListener("webglcontextrestored", () => {
        sim.paused = false;
      });
    });
    const syncWindowHandle = () => {
      const snap = sim.getSnapshot();
      if (!window.game) return;
      window.game.state = {
        screen: snap.screen,
        score: snap.score,
        lives: snap.foodSecurity,
        budget: snap.budget,
        foodSecurity: snap.foodSecurity,
        metropolisLevel: snap.metropolisLevel,
        cycle: snap.cycle,
        shock: snap.shock.type,
        player: { x: 4, y: 4 },
        avgFreshness: snap.avgFreshness,
        shipments: sim.shipments.length
      };
    };
    window.game = {
      state: {
        screen: sim.screen,
        score: sim.score,
        lives: sim.foodSecurity,
        budget: sim.budget,
        foodSecurity: sim.foodSecurity,
        metropolisLevel: sim.metropolisLevel,
        cycle: sim.cycle,
        shock: sim.shock.type,
        player: { x: 4, y: 4 }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      },
      pause() {
        sim.paused = true;
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      },
      resume() {
        sim.paused = false;
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      },
      start() {
        sim.startGame();
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      },
      restart() {
        sim.reset("playing");
        atlasScene.refreshBoardAfterReset();
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      },
      selectTool(tool) {
        atlasScene.setSelectedTool(tool);
        hud.setSelectedTool(tool);
      },
      place(gx, gy, tool) {
        const ok = sim.placeTool(gx, gy, tool ?? atlasScene.selectedTool);
        if (ok) {
          atlasScene.refreshBoardAfterReset();
          hud.update(sim.getSnapshot());
          syncWindowHandle();
        }
        return ok;
      },
      triggerShock(type) {
        sim.triggerShockNow(type);
        hud.update(sim.getSnapshot());
        syncWindowHandle();
      }
    };
    hud.update(sim.getSnapshot());
    syncWindowHandle();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWtkUEZhcS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy90eXBlcy50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zY2VuZXMvQXRsYXNTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEF0bGFzSHVkIH0gZnJvbSAnLi9odWQnO1xuaW1wb3J0IHsgQXRsYXNTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0F0bGFzU2NlbmUnO1xuaW1wb3J0IHsgR2FtZVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBTaG9ja1R5cGUsIFRvb2xUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIEBmb250LWZhY2UgZm9udHMgc28gY2FudmFzIHRleHQgcmVuZGVycyB3aXRoIEF0bGFzU2VyaWZcbiAgdHJ5IHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA0MDApKSxcbiAgICBdKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgaWYgZG9jdW1lbnQuZm9udHMgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBHYW1lU2ltdWxhdGlvbigpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgYXRsYXNTY2VuZSA9IG5ldyBBdGxhc1NjZW5lKCk7XG4gIGF0bGFzU2NlbmUuc2ltID0gc2ltO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBBdGxhc0h1ZCh7XG4gICAgb25TdGFydDogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBzaW0uc3RhcnRHYW1lKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKT8uY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25SZXN0YXJ0OiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHNpbS5yZXNldCgncGxheWluZycpO1xuICAgICAgYXRsYXNTY2VuZS5yZWZyZXNoQm9hcmRBZnRlclJlc2V0KCk7XG4gICAgfSxcbiAgICBvbkNvbnRpbnVlOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2ltLmNvbnRpbnVlRW5kbGVzcygpO1xuICAgIH0sXG4gICAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgYXRsYXNTY2VuZS5zZXRTZWxlY3RlZFRvb2wodG9vbCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVN1YnNpZHk6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udG9nZ2xlU3Vic2lkeSgpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVMb2NhbEJvb3N0OiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLnRvZ2dsZUxvY2FsQm9vc3QoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlU3BlZWQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udG9nZ2xlU3BlZWQoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udG9nZ2xlUGF1c2UoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHJldHVybiBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgaHVkLnNldE11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuXG4gIGF0bGFzU2NlbmUub25Ib3ZlckluZm8gPSAoaHRtbCkgPT4gaHVkLnNldEhvdmVySW5mbyhodG1sKTtcbiAgYXRsYXNTY2VuZS5vbkZpcnN0R2VzdHVyZSA9ICgpID0+IGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgc2ltLm9uKCdzdGF0ZUNoYW5nZWQnLCAoc25hcCkgPT4ge1xuICAgIGh1ZC51cGRhdGUoc25hcCk7XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9KTtcblxuICBzaW0ub24oJ3NmeCcsIChrZXkpID0+IHtcbiAgICBhdWRpby5wbGF5KGtleSk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZmFzdCBkZXNrdG9wIHBsYW5uaW5nXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhcnRHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IG1hcDogUmVjb3JkPHN0cmluZywgVG9vbFR5cGU+ID0ge1xuICAgICAgJzEnOiAnZGFpcnknLFxuICAgICAgJzInOiAnZ3JhaW4nLFxuICAgICAgJzMnOiAnY29sZF9odWInLFxuICAgICAgJzQnOiAncmFpbCcsXG4gICAgICAnNSc6ICdjbGVhcicsXG4gICAgfTtcbiAgICBpZiAobWFwW2Uua2V5XSkge1xuICAgICAgY29uc3QgdG9vbCA9IG1hcFtlLmtleV07XG4gICAgICBhdGxhc1NjZW5lLnNldFNlbGVjdGVkVG9vbCh0b29sKTtcbiAgICAgIGh1ZC5zZXRTZWxlY3RlZFRvb2wodG9vbCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc2ltLnRvZ2dsZVBhdXNlKCk7XG4gICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAncScpIHtcbiAgICAgIHNpbS50b2dnbGVTdWJzaWR5KCk7XG4gICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZScpIHtcbiAgICAgIHNpbS50b2dnbGVMb2NhbEJvb3N0KCk7XG4gICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHtcbiAgICAgIGh1ZC5zZXRNdXRlTGFiZWwoYXVkaW8udG9nZ2xlTXV0ZSgpKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZTlkY2MwJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2F0bGFzU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXZ0KSA9PiB7XG4gICAgICBldnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9KTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3Qgc3luY1dpbmRvd0hhbmRsZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCBzbmFwID0gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiBzbmFwLnNjcmVlbixcbiAgICAgIHNjb3JlOiBzbmFwLnNjb3JlLFxuICAgICAgbGl2ZXM6IHNuYXAuZm9vZFNlY3VyaXR5LFxuICAgICAgYnVkZ2V0OiBzbmFwLmJ1ZGdldCxcbiAgICAgIGZvb2RTZWN1cml0eTogc25hcC5mb29kU2VjdXJpdHksXG4gICAgICBtZXRyb3BvbGlzTGV2ZWw6IHNuYXAubWV0cm9wb2xpc0xldmVsLFxuICAgICAgY3ljbGU6IHNuYXAuY3ljbGUsXG4gICAgICBzaG9jazogc25hcC5zaG9jay50eXBlLFxuICAgICAgcGxheWVyOiB7IHg6IDQsIHk6IDQgfSxcbiAgICAgIGF2Z0ZyZXNobmVzczogc25hcC5hdmdGcmVzaG5lc3MsXG4gICAgICBzaGlwbWVudHM6IHNpbS5zaGlwbWVudHMubGVuZ3RoLFxuICAgIH07XG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogc2ltLnNjcmVlbixcbiAgICAgIHNjb3JlOiBzaW0uc2NvcmUsXG4gICAgICBsaXZlczogc2ltLmZvb2RTZWN1cml0eSxcbiAgICAgIGJ1ZGdldDogc2ltLmJ1ZGdldCxcbiAgICAgIGZvb2RTZWN1cml0eTogc2ltLmZvb2RTZWN1cml0eSxcbiAgICAgIG1ldHJvcG9saXNMZXZlbDogc2ltLm1ldHJvcG9saXNMZXZlbCxcbiAgICAgIGN5Y2xlOiBzaW0uY3ljbGUsXG4gICAgICBzaG9jazogc2ltLnNob2NrLnR5cGUsXG4gICAgICBwbGF5ZXI6IHsgeDogNCwgeTogNCB9LFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC51cGRhdGUoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgaHVkLnVwZGF0ZShzaW0uZ2V0U25hcHNob3QoKSk7XG4gICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHNpbS5zdGFydEdhbWUoKTtcbiAgICAgIGh1ZC51cGRhdGUoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIHNpbS5yZXNldCgncGxheWluZycpO1xuICAgICAgYXRsYXNTY2VuZS5yZWZyZXNoQm9hcmRBZnRlclJlc2V0KCk7XG4gICAgICBodWQudXBkYXRlKHNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB9LFxuICAgIHNlbGVjdFRvb2wodG9vbDogVG9vbFR5cGUpIHtcbiAgICAgIGF0bGFzU2NlbmUuc2V0U2VsZWN0ZWRUb29sKHRvb2wpO1xuICAgICAgaHVkLnNldFNlbGVjdGVkVG9vbCh0b29sKTtcbiAgICB9LFxuICAgIHBsYWNlKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHRvb2w/OiBUb29sVHlwZSkge1xuICAgICAgY29uc3Qgb2sgPSBzaW0ucGxhY2VUb29sKGd4LCBneSwgdG9vbCA/PyBhdGxhc1NjZW5lLnNlbGVjdGVkVG9vbCk7XG4gICAgICBpZiAob2spIHtcbiAgICAgICAgYXRsYXNTY2VuZS5yZWZyZXNoQm9hcmRBZnRlclJlc2V0KCk7XG4gICAgICAgIGh1ZC51cGRhdGUoc2ltLmdldFNuYXBzaG90KCkpO1xuICAgICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgICB9XG4gICAgICByZXR1cm4gb2s7XG4gICAgfSxcbiAgICB0cmlnZ2VyU2hvY2sodHlwZTogRXhjbHVkZTxTaG9ja1R5cGUsICdub25lJz4pIHtcbiAgICAgIHNpbS50cmlnZ2VyU2hvY2tOb3codHlwZSk7XG4gICAgICBodWQudXBkYXRlKHNpbS5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIEluaXRpYWwgSFVEIHN5bmNcbiAgaHVkLnVwZGF0ZShzaW0uZ2V0U25hcHNob3QoKSk7XG4gIHN5bmNXaW5kb3dIYW5kbGUoKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9ICdwbGFjZScgfCAnaGFydmVzdCcgfCAnZGlzcGF0Y2gnIHwgJ3Nwb2lsJyB8ICdzaG9jaycgfCAnbGV2ZWx1cCcgfCAnY2xpY2snO1xuXG5leHBvcnQgY2xhc3MgQXVkaW9Db250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0YXJ0ZWRCZ20gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb2xkLWNoYWluLWhhcnZlc3QtbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2F0bGFzLm1wMycsXG4gICAgICAgIHBsYWNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZS53YXYnLFxuICAgICAgICBoYXJ2ZXN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9oYXJ2ZXN0LndhdicsXG4gICAgICAgIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICAgICAgICBzcG9pbDogJ2Fzc2V0cy9hdWRpby9zZnhfc3BvaWwud2F2JyxcbiAgICAgICAgc2hvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3Nob2NrLndhdicsXG4gICAgICAgIGxldmVsdXA6ICdhc3NldHMvYXVkaW8vc2Z4X2xldmVsdXAud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdWRpbyBsb2FkIGVycm9ycyBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5zdGFydGVkQmdtKSB7XG4gICAgICAgIHRoaXMuc3RhcnRlZEJnbSA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwge1xuICAgICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjU1LFxuICAgICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA1LFxuICAgICAgICBtaW5HYXBNczoga2V5ID09PSAnZGlzcGF0Y2gnID8gMjIwIDogODAsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhZmUgZmFsbGJhY2tcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlXG4gICAgfVxuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgVG9vbFR5cGUgPSAnZGFpcnknIHwgJ2dyYWluJyB8ICdjb2xkX2h1YicgfCAncmFpbCcgfCAnY2xlYXInO1xuZXhwb3J0IHR5cGUgQnVpbGRpbmdUeXBlID0gJ25vbmUnIHwgJ21ldHJvcG9saXMnIHwgJ2RhaXJ5JyB8ICdncmFpbicgfCAnY29sZF9odWInIHwgJ3JhaWwnO1xuZXhwb3J0IHR5cGUgUmluZ1RpZXIgPSAwIHwgMSB8IDIgfCAzOyAvLyAwID0gTWV0cm9wb2xpcywgMSA9IElubmVyLCAyID0gTWlkZGxlLCAzID0gT3V0ZXJcbmV4cG9ydCB0eXBlIFNob2NrVHlwZSA9ICdub25lJyB8ICdkcm91Z2h0JyB8ICdmdWVsX3NwaWtlJyB8ICdtYXJrZXRfYm9vbSc7XG5leHBvcnQgdHlwZSBTY3JlZW5TdGF0ZSA9ICd0aXRsZScgfCAncGxheWluZycgfCAndmljdG9yeScgfCAnZ2FtZW92ZXInO1xuXG5leHBvcnQgaW50ZXJmYWNlIFRpbGVEYXRhIHtcbiAgZ3g6IG51bWJlcjtcbiAgZ3k6IG51bWJlcjtcbiAgcmluZzogUmluZ1RpZXI7XG4gIGRpc3RhbmNlOiBudW1iZXI7IC8vIEV1Y2xpZGVhbiBkaXN0YW5jZSBmcm9tIGNlbnRlciAoNCw0KVxuICBidWlsZGluZzogQnVpbGRpbmdUeXBlO1xuICBoYXJ2ZXN0UHJvZ3Jlc3M6IG51bWJlcjsgLy8gMC4uMVxuICBjaGlsbGVkOiBib29sZWFuOyAvLyBXaXRoaW4gQ29sZC1TdG9yYWdlIEh1YiByYWRpdXNcbiAgcmFpbExpbmtlZDogYm9vbGVhbjsgLy8gQ29ubmVjdGVkIHRvIGFjdGl2ZSBFeHByZXNzIFJhaWwgbmV0d29ya1xuICBhY3RpdmVSYWlsOiBib29sZWFuOyAvLyBGb3IgcmFpbCB0aWxlczogY29ubmVjdGVkIHRvIE1ldHJvcG9saXNcbn1cblxuZXhwb3J0IGludGVyZmFjZSBQb2ludDJEIHtcbiAgZ3g6IG51bWJlcjtcbiAgZ3k6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTaGlwbWVudCB7XG4gIGlkOiBudW1iZXI7XG4gIGNhcmdvOiAnZGFpcnknIHwgJ2dyYWluJztcbiAgbW9kZTogJ3RydWNrJyB8ICdyYWlsJztcbiAgY2hpbGxlZDogYm9vbGVhbjtcbiAgcGF0aDogUG9pbnQyRFtdO1xuICBzZWdtZW50SW5kZXg6IG51bWJlcjtcbiAgc2VnbWVudFQ6IG51bWJlcjsgLy8gMC4uMSBhbG9uZyBjdXJyZW50IHNlZ21lbnRcbiAgZ3g6IG51bWJlcjtcbiAgZ3k6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgZnJlc2huZXNzOiBudW1iZXI7IC8vIDAuLjEwMFxuICBzcG9pbFJhdGVQZXJTZWM6IG51bWJlcjtcbiAgc3BlZWRUaWxlc1BlclNlYzogbnVtYmVyO1xuICBiYXNlQ2Fsb3JpZXM6IG51bWJlcjtcbiAgYmFzZVZhbHVlOiBudW1iZXI7XG4gIHRyYW5zcG9ydENvc3Q6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBEZWxpdmVyeVBvcHVwIHtcbiAgaWQ6IG51bWJlcjtcbiAgZ3g6IG51bWJlcjtcbiAgZ3k6IG51bWJlcjtcbiAgdGV4dDogc3RyaW5nO1xuICBzdWJ0ZXh0Pzogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xuICB0dGw6IG51bWJlcjtcbiAgbWF4VHRsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2hvY2tTdGF0ZSB7XG4gIHBoYXNlOiAnY2FsbScgfCAnd2FybmluZycgfCAnYWN0aXZlJztcbiAgdHlwZTogU2hvY2tUeXBlO1xuICB0aW1lcjogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNpbVNuYXBzaG90IHtcbiAgc2NyZWVuOiBTY3JlZW5TdGF0ZTtcbiAgYnVkZ2V0OiBudW1iZXI7XG4gIGZvb2RTZWN1cml0eTogbnVtYmVyO1xuICBzY29yZTogbnVtYmVyO1xuICBjeWNsZTogbnVtYmVyO1xuICBjeWNsZVByb2dyZXNzOiBudW1iZXI7XG4gIG1ldHJvcG9saXNMZXZlbDogbnVtYmVyO1xuICBncm93dGhQcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xMDAgdG8gbmV4dCBsZXZlbFxuICBjYWxvcmllc0RlbGl2ZXJlZDogbnVtYmVyO1xuICBjYWxvcmllc0RlbWFuZDogbnVtYmVyO1xuICBmcmVzaERlbGl2ZXJlZDogbnVtYmVyO1xuICBncmFpbkRlbGl2ZXJlZDogbnVtYmVyO1xuICB2YXJpZXR5VGFyZ2V0RnJlc2hSYXRpbzogbnVtYmVyOyAvLyAwLjM1IG5vcm1hbCwgMC41MCBkdXJpbmcgbWFya2V0IGJvb21cbiAgcHJvamVjdGVkUmVudDogbnVtYmVyO1xuICBwcm9qZWN0ZWRFbmVyZ3k6IG51bWJlcjtcbiAgcHJvamVjdGVkUG9saWN5Q29zdDogbnVtYmVyO1xuICBwcm9qZWN0ZWRJbmNvbWU6IG51bWJlcjtcbiAgYXZnRnJlc2huZXNzOiBudW1iZXI7XG4gIHNwb2lsYWdlQ291bnQ6IG51bWJlcjtcbiAgZGVsaXZlcmllc0NvdW50OiBudW1iZXI7XG4gIGNyb3BTdWJzaWR5OiBib29sZWFuO1xuICBsb2NhbEJvb3N0OiBib29sZWFuO1xuICBzcGVlZE11bHRpcGxpZXI6IDEgfCAyO1xuICBwYXVzZWQ6IGJvb2xlYW47XG4gIHNob2NrOiBTaG9ja1N0YXRlO1xuICBlbmRsZXNzTW9kZTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBCdWlsZGluZ0NvbmZpZyB7XG4gIHR5cGU6IEV4Y2x1ZGU8QnVpbGRpbmdUeXBlLCAnbm9uZScgfCAnbWV0cm9wb2xpcyc+O1xuICBsYWJlbDogc3RyaW5nO1xuICBjb3N0OiBudW1iZXI7XG4gIGVuZXJneVVwa2VlcDogbnVtYmVyO1xuICBiYXNlQ2Fsb3JpZXM6IG51bWJlcjtcbiAgYmFzZVZhbHVlOiBudW1iZXI7XG4gIGhhcnZlc3RTZWNvbmRzOiBudW1iZXI7XG4gIHNwb2lsUGVyU2VjOiBudW1iZXI7XG4gIGRlc2NyaXB0aW9uOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBHUklEX1NJWkUgPSA5O1xuZXhwb3J0IGNvbnN0IENFTlRFUl9YID0gNDtcbmV4cG9ydCBjb25zdCBDRU5URVJfWSA9IDQ7XG5leHBvcnQgY29uc3QgQ1lDTEVfU0VDT05EUyA9IDEwO1xuXG5leHBvcnQgY29uc3QgUklOR19DT05GSUc6IFJlY29yZDxSaW5nVGllciwgeyBuYW1lOiBzdHJpbmc7IHJlbnQ6IG51bWJlcjsgc2hvcnRMYWJlbDogc3RyaW5nIH0+ID0ge1xuICAwOiB7IG5hbWU6ICdNZXRyb3BvbGlzIEh1YicsIHJlbnQ6IDAsIHNob3J0TGFiZWw6ICdDSVRZJyB9LFxuICAxOiB7IG5hbWU6ICdJbm5lciBSaW5nJywgcmVudDogMTYsIHNob3J0TGFiZWw6ICdJTk5FUiBcdTAwQjcgJDE2JyB9LFxuICAyOiB7IG5hbWU6ICdNaWRkbGUgUmluZycsIHJlbnQ6IDksIHNob3J0TGFiZWw6ICdNSURETEUgXHUwMEI3ICQ5JyB9LFxuICAzOiB7IG5hbWU6ICdPdXRlciBSaW5nJywgcmVudDogNCwgc2hvcnRMYWJlbDogJ09VVEVSIFx1MDBCNyAkNCcgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBCVUlMRElOR19DT05GSUc6IFJlY29yZDxFeGNsdWRlPEJ1aWxkaW5nVHlwZSwgJ25vbmUnIHwgJ21ldHJvcG9saXMnPiwgQnVpbGRpbmdDb25maWc+ID0ge1xuICBkYWlyeToge1xuICAgIHR5cGU6ICdkYWlyeScsXG4gICAgbGFiZWw6ICdEYWlyeSAmIEZyZXNoIFZlZycsXG4gICAgY29zdDogNjAsXG4gICAgZW5lcmd5VXBrZWVwOiAwLFxuICAgIGJhc2VDYWxvcmllczogMzYsXG4gICAgYmFzZVZhbHVlOiA0OCxcbiAgICBoYXJ2ZXN0U2Vjb25kczogNS4wLFxuICAgIHNwb2lsUGVyU2VjOiAxNy41LCAvLyBIaWdoIHBlcmlzaGFiaWxpdHk6IHNwb2lscyA+NTAlIGZyb20gT3V0ZXIgUmluZyB3aXRob3V0IGNvbGQgY2hhaW5cbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2ggdmFsdWUgJiBudXRyaXRpb24sIHJhcGlkIHNwb2lsYWdlIG92ZXIgZGlzdGFuY2UuIElkZWFsIGluIElubmVyIFJpbmcgb3IgbGlua2VkIHRvIENvbGQgQ2hhaW5zLicsXG4gIH0sXG4gIGdyYWluOiB7XG4gICAgdHlwZTogJ2dyYWluJyxcbiAgICBsYWJlbDogJ0dyYWluICYgTGl2ZXN0b2NrJyxcbiAgICBjb3N0OiA0NSxcbiAgICBlbmVyZ3lVcGtlZXA6IDAsXG4gICAgYmFzZUNhbG9yaWVzOiA0MixcbiAgICBiYXNlVmFsdWU6IDMyLFxuICAgIGhhcnZlc3RTZWNvbmRzOiA1LjUsXG4gICAgc3BvaWxQZXJTZWM6IDIuMiwgLy8gVmVyeSBkdXJhYmxlXG4gICAgZGVzY3JpcHRpb246ICdEdXJhYmxlIHN0YXBsZSBjcm9wIHdpdGggbG93IHNwb2lsYWdlLiBUaHJpdmVzIGluIGxvdy1yZW50IE91dGVyIFJpbmc7IHZ1bG5lcmFibGUgdG8gRHJvdWdodC4nLFxuICB9LFxuICBjb2xkX2h1Yjoge1xuICAgIHR5cGU6ICdjb2xkX2h1YicsXG4gICAgbGFiZWw6ICdDb2xkLVN0b3JhZ2UgSHViJyxcbiAgICBjb3N0OiA5MCxcbiAgICBlbmVyZ3lVcGtlZXA6IDYsXG4gICAgYmFzZUNhbG9yaWVzOiAwLFxuICAgIGJhc2VWYWx1ZTogMCxcbiAgICBoYXJ2ZXN0U2Vjb25kczogMCxcbiAgICBzcG9pbFBlclNlYzogMCxcbiAgICBkZXNjcmlwdGlvbjogJ0NoaWxscyBhbGwgZmFybXMgd2l0aGluIDEgdGlsZSAoaW5jbC4gZGlhZ29uYWxzKSwgY3V0dGluZyB0cmFuc2l0IHNwb2lsYWdlIGJ5IDY1JSBhbmQgYnVmZmVyaW5nIHNob2Nrcy4nLFxuICB9LFxuICByYWlsOiB7XG4gICAgdHlwZTogJ3JhaWwnLFxuICAgIGxhYmVsOiAnUmVmcmlnZXJhdGVkIEV4cHJlc3MgUmFpbCcsXG4gICAgY29zdDogNTAsXG4gICAgZW5lcmd5VXBrZWVwOiA0LFxuICAgIGJhc2VDYWxvcmllczogMCxcbiAgICBiYXNlVmFsdWU6IDAsXG4gICAgaGFydmVzdFNlY29uZHM6IDAsXG4gICAgc3BvaWxQZXJTZWM6IDAsXG4gICAgZGVzY3JpcHRpb246ICdDb25uZWN0IGZyb20gdGhlIE1ldHJvcG9saXMgb3V0d2FyZC4gTGlua2VkIGZhcm1zIGRpc3BhdGNoIGZhc3QgcmVmcmlnZXJhdGVkIHJhaWxjYXJzICgtODAlIHNwb2lsYWdlLCBpbW11bmUgdG8gRnVlbCBTcGlrZXMpLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgU0hPQ0tfSU5GTzogUmVjb3JkPEV4Y2x1ZGU8U2hvY2tUeXBlLCAnbm9uZSc+LCB7IHRpdGxlOiBzdHJpbmc7IHdhcm5pbmc6IHN0cmluZzsgYWN0aXZlOiBzdHJpbmcgfT4gPSB7XG4gIGRyb3VnaHQ6IHtcbiAgICB0aXRsZTogJ1JlZ2lvbmFsIERyb3VnaHQnLFxuICAgIHdhcm5pbmc6ICdEcnkgd2luZHMgYXBwcm9hY2hpbmchIE91dGVyLXJpbmcgZ3JhaW4gaGFydmVzdHMgd2lsbCBkcm9wIHNoYXJwbHkuIFByZXBhcmUgQ3JvcCBTdWJzaWR5IG9yIGlubmVyIGJhY2t1cHMuJyxcbiAgICBhY3RpdmU6ICdPdXRlci1yaW5nIGdyYWluIG91dHB1dCByZWR1Y2VkIGJ5IDY1JSEgQWN0aXZhdGUgQ3JvcCBTdWJzaWR5IG9yIHJlbHkgb24gTWlkZGxlL0lubmVyIGZhcm1zLicsXG4gIH0sXG4gIGZ1ZWxfc3Bpa2U6IHtcbiAgICB0aXRsZTogJ0Z1ZWwgUHJpY2UgU3Bpa2UnLFxuICAgIHdhcm5pbmc6ICdEaWVzZWwgcHJpY2VzIHN1cmdpbmchIFRydWNrIGNvc3RzIHdpbGwgZG91YmxlIHNvb24uIEV4cHJlc3MgUmFpbCBhbmQgRnVlbCBSZWxpZWYgcHJvdGVjdCBtYXJnaW5zLicsXG4gICAgYWN0aXZlOiAnVHJ1Y2sgdHJhbnNwb3J0IGNvc3RzIDJ4ICYgc2xvd2VyIHNwZWVkcyEgUmVmcmlnZXJhdGVkIEV4cHJlc3MgUmFpbCBpcyB1bmFmZmVjdGVkLicsXG4gIH0sXG4gIG1hcmtldF9ib29tOiB7XG4gICAgdGl0bGU6ICdNZXRyb3BvbGlzIE1hcmtldCBCb29tJyxcbiAgICB3YXJuaW5nOiAnVXJiYW4gZGlldGFyeSBkZW1hbmQgZXhwYW5kaW5nISBDaXR5IHdpbGwgcmVxdWlyZSBiYWxhbmNlZCBGcmVzaCBQcm9kdWNlICsgR3JhaW4gd2l0aCArMzUlIGZyZXNobmVzcyBib251cy4nLFxuICAgIGFjdGl2ZTogJ0NpdHkgZGVtYW5kcyA1MC81MCBGcmVzaCAmIEdyYWluIHZhcmlldHkhIEZyZXNoIGRlbGl2ZXJpZXMgZWFybiArMzUlIGJvbnVzIHJldmVudWUuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUhhbmRsZSB7XG4gIHN0YXRlOiB7XG4gICAgc2NyZWVuOiBTY3JlZW5TdGF0ZTtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGxpdmVzOiBudW1iZXI7XG4gICAgYnVkZ2V0OiBudW1iZXI7XG4gICAgZm9vZFNlY3VyaXR5OiBudW1iZXI7XG4gICAgbWV0cm9wb2xpc0xldmVsOiBudW1iZXI7XG4gICAgY3ljbGU6IG51bWJlcjtcbiAgICBzaG9jazogU2hvY2tUeXBlO1xuICAgIHBsYXllcjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9O1xuICAgIFtrZXk6IHN0cmluZ106IHVua25vd247XG4gIH07XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnQoKTogdm9pZDtcbiAgcmVzdGFydCgpOiB2b2lkO1xuICBzZWxlY3RUb29sKHRvb2w6IFRvb2xUeXBlKTogdm9pZDtcbiAgcGxhY2UoZ3g6IG51bWJlciwgZ3k6IG51bWJlciwgdG9vbD86IFRvb2xUeXBlKTogYm9vbGVhbjtcbiAgdHJpZ2dlclNob2NrKHR5cGU6IEV4Y2x1ZGU8U2hvY2tUeXBlLCAnbm9uZSc+KTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJVSUxESU5HX0NPTkZJRywgU0hPQ0tfSU5GTywgdHlwZSBTaW1TbmFwc2hvdCwgdHlwZSBUb29sVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbFR5cGUpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlU3Vic2lkeTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVMb2NhbEJvb3N0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVNwZWVkOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmNvbnN0IFRPT0xfREVGQVVMVF9JTkZPOiBSZWNvcmQ8VG9vbFR5cGUsIHN0cmluZz4gPSB7XG4gIGRhaXJ5OiBgPHN0cm9uZz5EYWlyeSAmYW1wOyBGcmVzaCBWZWcgKCQ2MCk6PC9zdHJvbmc+ICR7QlVJTERJTkdfQ09ORklHLmRhaXJ5LmRlc2NyaXB0aW9ufWAsXG4gIGdyYWluOiBgPHN0cm9uZz5HcmFpbiAmYW1wOyBMaXZlc3RvY2sgKCQ0NSk6PC9zdHJvbmc+ICR7QlVJTERJTkdfQ09ORklHLmdyYWluLmRlc2NyaXB0aW9ufWAsXG4gIGNvbGRfaHViOiBgPHN0cm9uZz5Db2xkLVN0b3JhZ2UgSHViICgkOTApOjwvc3Ryb25nPiAke0JVSUxESU5HX0NPTkZJRy5jb2xkX2h1Yi5kZXNjcmlwdGlvbn1gLFxuICByYWlsOiBgPHN0cm9uZz5SZWZyaWdlcmF0ZWQgRXhwcmVzcyBSYWlsICgkNTApOjwvc3Ryb25nPiAke0JVSUxESU5HX0NPTkZJRy5yYWlsLmRlc2NyaXB0aW9ufWAsXG4gIGNsZWFyOiAnPHN0cm9uZz5DbGVhciBUaWxlOjwvc3Ryb25nPiBEZW1vbGlzaCBhbnkgZmFybSwgQ29sZCBIdWIsIG9yIFJhaWwgZm9yIGEgNTAlIGJ1ZGdldCByZWZ1bmQuJyxcbn07XG5cbmV4cG9ydCBjbGFzcyBBdGxhc0h1ZCB7XG4gIHByaXZhdGUgaHVkUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm9vdCcpITtcbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBwcml2YXRlIGVuZE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1tb2RhbCcpITtcblxuICBwcml2YXRlIGJ1ZGdldEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1idWRnZXQnKSE7XG4gIHByaXZhdGUgbmV0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW5ldCcpITtcbiAgcHJpdmF0ZSBzZWN1cml0eUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWN1cml0eScpITtcbiAgcHJpdmF0ZSBzZWN1cml0eUJhckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWN1cml0eS1iYXInKSE7XG4gIHByaXZhdGUgY2l0eUx2RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNpdHktbHYnKSE7XG4gIHByaXZhdGUgZGVtYW5kRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRlbWFuZCcpITtcbiAgcHJpdmF0ZSBmcmVzaENoaXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZnJlc2gtY2hpcCcpITtcbiAgcHJpdmF0ZSBncmFpbkNoaXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ3JhaW4tY2hpcCcpITtcbiAgcHJpdmF0ZSB1cGtlZXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdXBrZWVwJykhO1xuICBwcml2YXRlIGF2Z0ZyZXNoRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZyZXNobmVzcy1hdmcnKSE7XG4gIHByaXZhdGUgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgY3ljbGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3ljbGUnKSE7XG5cbiAgcHJpdmF0ZSBzaG9ja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9jay1iYW5uZXInKSE7XG4gIHByaXZhdGUgc2hvY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9jay10aXRsZScpITtcbiAgcHJpdmF0ZSBzaG9ja0Rlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvY2stZGVzYycpITtcbiAgcHJpdmF0ZSBzaG9ja1RpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob2NrLXRpbWVyJykhO1xuXG4gIHByaXZhdGUgaW5mb1N0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luZm8tc3RyaXAnKSE7XG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykhO1xuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIGJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSE7XG4gIHByaXZhdGUgYnRuU3Vic2lkeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3Vic2lkeScpITtcbiAgcHJpdmF0ZSBidG5Mb2NhbEJvb3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2NhbC1ib29zdCcpITtcbiAgcHJpdmF0ZSBzdWJzaWR5U3RhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Vic2lkeS1zdGF0ZScpITtcbiAgcHJpdmF0ZSBib29zdFN0YXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb3N0LXN0YXRlJykhO1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSE7XG4gIHByaXZhdGUgYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykhO1xuXG4gIHByaXZhdGUgZW5kS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1raWNrZXInKSE7XG4gIHByaXZhdGUgZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICBwcml2YXRlIGVuZFN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kTGV2ZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWxldmVsJykhO1xuICBwcml2YXRlIGVuZEN5Y2xlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtY3ljbGVzJykhO1xuICBwcml2YXRlIGVuZEZyZXNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1mcmVzaCcpITtcblxuICBwcml2YXRlIHRvb2xCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdO1xuICBwcml2YXRlIHNlbGVjdGVkVG9vbDogVG9vbFR5cGUgPSAnZGFpcnknO1xuICBwcml2YXRlIGhvdmVyT3ZlcnJpZGU6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMudG9vbEJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudG9vbC1idG5bZGF0YS10b29sXScpKTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnQoKSk7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlc3RhcnQoKSk7XG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Db250aW51ZSgpKTtcblxuICAgIHRoaXMuYnRuU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlU3BlZWQoKSk7XG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnUmVzdW1lIFBsYW5uaW5nJztcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3Vic2lkeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVTdWJzaWR5KCkpO1xuICAgIHRoaXMuYnRuTG9jYWxCb29zdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVMb2NhbEJvb3N0KCkpO1xuXG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0b29sID0gYnRuLmRhdGFzZXQudG9vbCBhcyBUb29sVHlwZTtcbiAgICAgICAgdGhpcy5zZXRTZWxlY3RlZFRvb2wodG9vbCk7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RUb29sKHRvb2wpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdBdWRpbyBPbic7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTZWxlY3RlZFRvb2wodG9vbDogVG9vbFR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQudG9vbCA9PT0gdG9vbCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVySW5mb1N0cmlwKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0SG92ZXJJbmZvKGh0bWw6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmhvdmVyT3ZlcnJpZGUgPSBodG1sO1xuICAgIHRoaXMucmVuZGVySW5mb1N0cmlwKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckluZm9TdHJpcCgpOiB2b2lkIHtcbiAgICB0aGlzLmluZm9TdHJpcC5pbm5lckhUTUwgPSB0aGlzLmhvdmVyT3ZlcnJpZGUgPz8gVE9PTF9ERUZBVUxUX0lORk9bdGhpcy5zZWxlY3RlZFRvb2xdO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShzbmFwOiBTaW1TbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIE1vZGFsIHZpc2liaWxpdHlcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blN0YXJ0LnRleHRDb250ZW50ID0gJ1N0YXJ0IFBsYW5uaW5nJztcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnRpdGxlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgc25hcC5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgICBjb25zdCBpc1dpbiA9IHNuYXAuc2NyZWVuID09PSAndmljdG9yeSc7XG4gICAgICB0aGlzLmVuZEtpY2tlci50ZXh0Q29udGVudCA9IGlzV2luID8gJ1JlZ2lvbmFsIE1hc3RlcnkgQWNoaWV2ZWQnIDogJ1JlZ2lvbmFsIFN1cHBseSBSZXBvcnQnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IGlzV2luID8gJ1Jlc2lsaWVudCBNZXRyb3BvbGlzIScgOiAnRm9vZCBTZWN1cml0eSBDcmlzaXMnO1xuICAgICAgdGhpcy5lbmRTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGlzV2luXG4gICAgICAgID8gJ1lvdXIgVm9uIFRoXHUwMEZDbmVuIHJpbmdzIGFuZCBjb2xkLWNoYWluIGNvcnJpZG9ycyBmZWQgYSBMZXZlbCA1IE1ldHJvcG9saXMgdGhyb3VnaCByZWdpb25hbCBzaG9ja3MhJ1xuICAgICAgICA6ICdEZWxpdmVyaWVzIGZlbGwgc2hvcnQgb2YgdXJiYW4gZGVtYW5kLiBCYWxhbmNlIElubmVyIFJpbmcgcHJvZHVjZSwgT3V0ZXIgUmluZyBncmFpbiwgYW5kIENvbGQgQ2hhaW5zLic7XG4gICAgICB0aGlzLmVuZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgICAgdGhpcy5lbmRMZXZlbC50ZXh0Q29udGVudCA9IGBMdiAke3NuYXAubWV0cm9wb2xpc0xldmVsfWA7XG4gICAgICB0aGlzLmVuZEN5Y2xlcy50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmN5Y2xlIC0gMSk7XG4gICAgICB0aGlzLmVuZEZyZXNoLnRleHRDb250ZW50ID0gYCR7c25hcC5hdmdGcmVzaG5lc3N9JWA7XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCAhaXNXaW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBDb3JlIFN0YXRzXG4gICAgY29uc3QgdG90YWxVcGtlZXAgPSBzbmFwLnByb2plY3RlZFJlbnQgKyBzbmFwLnByb2plY3RlZEVuZXJneSArIHNuYXAucHJvamVjdGVkUG9saWN5Q29zdDtcbiAgICBjb25zdCBuZXRDeWNsZSA9IHNuYXAucHJvamVjdGVkSW5jb21lIC0gdG90YWxVcGtlZXA7XG4gICAgdGhpcy5idWRnZXRFbC50ZXh0Q29udGVudCA9IGAkJHtzbmFwLmJ1ZGdldH1gO1xuICAgIHRoaXMubmV0RWwudGV4dENvbnRlbnQgPSBgKCR7bmV0Q3ljbGUgPj0gMCA/ICcrJyA6ICcnfSQke25ldEN5Y2xlfS9jKWA7XG4gICAgdGhpcy5uZXRFbC5zdHlsZS5jb2xvciA9IG5ldEN5Y2xlID49IDAgPyAnIzNiNmIzNycgOiAnI2I1MzAyYSc7XG5cbiAgICB0aGlzLnNlY3VyaXR5RWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLmZvb2RTZWN1cml0eX0lYDtcbiAgICB0aGlzLnNlY3VyaXR5QmFyRWwuc3R5bGUud2lkdGggPSBgJHtzbmFwLmZvb2RTZWN1cml0eX0lYDtcbiAgICB0aGlzLnNlY3VyaXR5QmFyRWwuc3R5bGUuYmFja2dyb3VuZENvbG9yID1cbiAgICAgIHNuYXAuZm9vZFNlY3VyaXR5ID49IDY1ID8gJyM0YTc4NDYnIDogc25hcC5mb29kU2VjdXJpdHkgPj0gMzUgPyAnI2M3N2QxYycgOiAnI2I1MzAyYSc7XG5cbiAgICB0aGlzLmNpdHlMdkVsLnRleHRDb250ZW50ID0gYEx2ICR7c25hcC5tZXRyb3BvbGlzTGV2ZWx9YDtcbiAgICB0aGlzLmRlbWFuZEVsLnRleHRDb250ZW50ID0gYCR7c25hcC5jYWxvcmllc0RlbGl2ZXJlZH0vJHtzbmFwLmNhbG9yaWVzRGVtYW5kfSBDYWxgO1xuICAgIHRoaXMuZnJlc2hDaGlwRWwudGV4dENvbnRlbnQgPSBgRnJlc2ggJHtzbmFwLmZyZXNoRGVsaXZlcmVkfWA7XG4gICAgdGhpcy5ncmFpbkNoaXBFbC50ZXh0Q29udGVudCA9IGBHcmFpbiAke3NuYXAuZ3JhaW5EZWxpdmVyZWR9YDtcblxuICAgIHRoaXMudXBrZWVwRWwudGV4dENvbnRlbnQgPSBgJCR7dG90YWxVcGtlZXB9L2NgO1xuICAgIHRoaXMuYXZnRnJlc2hFbC50ZXh0Q29udGVudCA9IGBBdmcgRnJlc2g6ICR7c25hcC5hdmdGcmVzaG5lc3N9JWA7XG5cbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgdGhpcy5jeWNsZUVsLnRleHRDb250ZW50ID0gYEN5Y2xlICR7c25hcC5jeWNsZX1gO1xuXG4gICAgLy8gQ29udHJvbHMgc3RhdGVcbiAgICB0aGlzLmJ0blNwZWVkLnRleHRDb250ZW50ID0gYCR7c25hcC5zcGVlZE11bHRpcGxpZXJ9eGA7XG4gICAgdGhpcy5idG5TcGVlZC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNwZWVkTXVsdGlwbGllciA9PT0gMik7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHNuYXAucGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIHRoaXMuYnRuUGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5wYXVzZWQpO1xuXG4gICAgLy8gUG9saWNpZXNcbiAgICB0aGlzLmJ0blN1YnNpZHkuY2xhc3NMaXN0LnRvZ2dsZSgncG9saWN5LW9uJywgc25hcC5jcm9wU3Vic2lkeSk7XG4gICAgdGhpcy5zdWJzaWR5U3RhdGUudGV4dENvbnRlbnQgPSBzbmFwLmNyb3BTdWJzaWR5ID8gJ0FDVElWRSBcdTAwQjcgLSQyMC9jJyA6ICdPZmYgXHUwMEI3ICQyMC9jJztcbiAgICB0aGlzLmJ0bkxvY2FsQm9vc3QuY2xhc3NMaXN0LnRvZ2dsZSgncG9saWN5LW9uJywgc25hcC5sb2NhbEJvb3N0KTtcbiAgICB0aGlzLmJvb3N0U3RhdGUudGV4dENvbnRlbnQgPSBzbmFwLmxvY2FsQm9vc3QgPyAnQUNUSVZFIFx1MDBCNyAtJDE1L2MnIDogJ09mZiBcdTAwQjcgJDE1L2MnO1xuXG4gICAgLy8gU2hvY2sgYmFubmVyXG4gICAgaWYgKHNuYXAuc2hvY2sucGhhc2UgPT09ICdjYWxtJyB8fCBzbmFwLnNob2NrLnR5cGUgPT09ICdub25lJykge1xuICAgICAgdGhpcy5zaG9ja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGluZm8gPSBTSE9DS19JTkZPW3NuYXAuc2hvY2sudHlwZV07XG4gICAgICB0aGlzLnNob2NrQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuc2hvY2tCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybmluZycsIHNuYXAuc2hvY2sucGhhc2UgPT09ICd3YXJuaW5nJyk7XG4gICAgICB0aGlzLnNob2NrQmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2Jvb20nLCBzbmFwLnNob2NrLnR5cGUgPT09ICdtYXJrZXRfYm9vbScgJiYgc25hcC5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5zaG9ja1RpdGxlLnRleHRDb250ZW50ID1cbiAgICAgICAgc25hcC5zaG9jay5waGFzZSA9PT0gJ3dhcm5pbmcnID8gYEFsZXJ0OiAke2luZm8udGl0bGV9YCA6IGluZm8udGl0bGU7XG4gICAgICB0aGlzLnNob2NrRGVzYy50ZXh0Q29udGVudCA9IHNuYXAuc2hvY2sucGhhc2UgPT09ICd3YXJuaW5nJyA/IGluZm8ud2FybmluZyA6IGluZm8uYWN0aXZlO1xuICAgICAgdGhpcy5zaG9ja1RpbWVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKHNuYXAuc2hvY2sudGltZXIpfXNgO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIEJVSUxESU5HX0NPTkZJRyxcbiAgQ0VOVEVSX1gsXG4gIENFTlRFUl9ZLFxuICBHUklEX1NJWkUsXG4gIFJJTkdfQ09ORklHLFxuICB0eXBlIERlbGl2ZXJ5UG9wdXAsXG4gIHR5cGUgVGlsZURhdGEsXG4gIHR5cGUgVG9vbFR5cGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZVNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcblxuaW50ZXJmYWNlIFZlaGljbGVWaXN1YWwge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFzdE1vZGU6ICd0cnVjaycgfCAncmFpbCc7XG59XG5cbmludGVyZmFjZSBQb3B1cFZpc3VhbCB7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgaWQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEF0bGFzU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2ltITogR2FtZVNpbXVsYXRpb247XG4gIHB1YmxpYyBzZWxlY3RlZFRvb2w6IFRvb2xUeXBlID0gJ2RhaXJ5JztcbiAgcHVibGljIG9uSG92ZXJJbmZvPzogKGh0bWw6IHN0cmluZyB8IG51bGwpID0+IHZvaWQ7XG4gIHB1YmxpYyBvbkZpcnN0R2VzdHVyZT86ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmFpbEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHZlaGljbGVCYXJHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBob3ZlckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgdGlsZVNwcml0ZXM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgdmVoaWNsZVZpc3VhbHM6IE1hcDxudW1iZXIsIFZlaGljbGVWaXN1YWw+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHBvcHVwVmlzdWFsczogTWFwPG51bWJlciwgUG9wdXBWaXN1YWw+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHJpbmdMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICBwcml2YXRlIGJvYXJkWCA9IDA7XG4gIHByaXZhdGUgYm9hcmRZID0gMDtcbiAgcHJpdmF0ZSB0aWxlU2l6ZSA9IDYwO1xuICBwcml2YXRlIGhvdmVyVGlsZTogeyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIHRpbGVVcGRhdGVkSGFuZGxlcj86ICh0aWxlOiBUaWxlRGF0YSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBwb3B1cEhhbmRsZXI/OiAocG9wdXA6IERlbGl2ZXJ5UG9wdXApID0+IHZvaWQ7XG4gIHByaXZhdGUgbGFzdERyb3VnaHRWaXN1YWwgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignQXRsYXNTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhdGxhc19tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL2F0bGFzX21hcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21ldHJvcG9saXMnLCAnYXNzZXRzL3Nwcml0ZXMvbWV0cm9wb2xpcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RhaXJ5X2Zhcm0nLCAnYXNzZXRzL3Nwcml0ZXMvZGFpcnlfZmFybS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dyYWluX2Zhcm0nLCAnYXNzZXRzL3Nwcml0ZXMvZ3JhaW5fZmFybS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbGRfaHViJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbGRfaHViLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZmFybV90cnVjaycsICdhc3NldHMvc3ByaXRlcy9mYXJtX3RydWNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmFpbGNhcicsICdhc3NldHMvc3ByaXRlcy9yYWlsY2FyLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpbGVTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy52ZWhpY2xlVmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMucG9wdXBWaXN1YWxzLmNsZWFyKCk7XG4gICAgdGhpcy5yaW5nTGFiZWxzID0gW107XG4gICAgdGhpcy5ob3ZlclRpbGUgPSBudWxsO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBpbGx1c3RyYXRlZC1hdGxhcyBtYXBcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYXRsYXNfbWFwJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIExheWVyZWQgZ3JhcGhpY3MgZm9yIGdyaWQsIHJpbmdzLCBjaGlsbCBhdXJhcywgcmFpbHMsIHZlaGljbGVzLCBhbmQgaG92ZXJcbiAgICB0aGlzLmdyaWRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5yYWlsR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy52ZWhpY2xlQmFyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIyKTtcbiAgICB0aGlzLmhvdmVyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI0KTtcblxuICAgIC8vIDMuIENvbmNlbnRyaWMgVm9uIFRoXHUwMEZDbmVuIHJpbmcgbGFiZWxzXG4gICAgY29uc3QgbGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ0F0bGFzU2VyaWYsIHNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBjb2xvcjogJyMzYTI5MWEnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2Y2ZWVkY2U2JyxcbiAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgIH07XG4gICAgY29uc3QgdGV4dHMgPSBbXG4gICAgICAnSU5ORVIgUklORyBcdTAwQjcgSElHSCBSRU5UICgkMTYpJyxcbiAgICAgICdNSURETEUgUklORyBcdTAwQjcgTUlYRUQgKCQ5KScsXG4gICAgICAnT1VURVIgUklORyBcdTAwQjcgTE9XIFJFTlQgKCQ0KScsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IHR4dCBvZiB0ZXh0cykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgdHh0LCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDE0KTtcbiAgICAgIHRoaXMucmluZ0xhYmVscy5wdXNoKHQpO1xuICAgIH1cblxuICAgIC8vIDQuIExheW91dCAmIHN5bmMgZXhpc3RpbmcgdGlsZXNcbiAgICB0aGlzLmxheW91dEJvYXJkKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnN5bmNBbGxUaWxlU3ByaXRlcygpO1xuXG4gICAgLy8gNS4gUG9pbnRlciBpbnB1dCAoaG92ZXIgKyBjbGljay90YXAgdG8gYnVpbGQpXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNjcmVlblRvR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLmhvdmVyVGlsZSA9IGNlbGw7XG4gICAgICB0aGlzLmVtaXRIb3ZlclRvb2x0aXAoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLm9uRmlyc3RHZXN0dXJlPy4oKTtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNjcmVlblRvR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICBpZiAoIWNlbGwpIHJldHVybjtcbiAgICAgIHRoaXMuaG92ZXJUaWxlID0gY2VsbDtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBjb25zdCBwbGFjZWQgPSB0aGlzLnNpbS5wbGFjZVRvb2woY2VsbC5neCwgY2VsbC5neSwgdGhpcy5zZWxlY3RlZFRvb2wpO1xuICAgICAgICBpZiAocGxhY2VkKSB7XG4gICAgICAgICAgdGhpcy5zeW5jQWxsVGlsZVNwcml0ZXMoKTtcbiAgICAgICAgICB0aGlzLmVtaXRIb3ZlclRvb2x0aXAoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gNi4gTGlzdGVuIHRvIHNpbXVsYXRpb24gZXZlbnRzXG4gICAgdGhpcy50aWxlVXBkYXRlZEhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLnN5bmNBbGxUaWxlU3ByaXRlcygpO1xuICAgIH07XG4gICAgdGhpcy5wb3B1cEhhbmRsZXIgPSAocG9wdXA6IERlbGl2ZXJ5UG9wdXApID0+IHtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cFZpc3VhbChwb3B1cCk7XG4gICAgfTtcbiAgICB0aGlzLnNpbS5vbigndGlsZVVwZGF0ZWQnLCB0aGlzLnRpbGVVcGRhdGVkSGFuZGxlcik7XG4gICAgdGhpcy5zaW0ub24oJ3BvcHVwJywgdGhpcy5wb3B1cEhhbmRsZXIpO1xuXG4gICAgLy8gNy4gUmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEJvYXJkKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgICAgdGhpcy5zeW5jQWxsVGlsZVNwcml0ZXMoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICAvLyA4LiBDbGVhbnVwIG9uIHNodXRkb3duXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLnRpbGVVcGRhdGVkSGFuZGxlcikgdGhpcy5zaW0ub2ZmKCd0aWxlVXBkYXRlZCcsIHRoaXMudGlsZVVwZGF0ZWRIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLnBvcHVwSGFuZGxlcikgdGhpcy5zaW0ub2ZmKCdwb3B1cCcsIHRoaXMucG9wdXBIYW5kbGVyKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTZWxlY3RlZFRvb2wodG9vbDogVG9vbFR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5lbWl0SG92ZXJUb29sdGlwKCk7XG4gIH1cblxuICBwdWJsaWMgcmVmcmVzaEJvYXJkQWZ0ZXJSZXNldCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy52ZWhpY2xlVmlzdWFscy52YWx1ZXMoKSkgdi5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMudmVoaWNsZVZpc3VhbHMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wb3B1cFZpc3VhbHMudmFsdWVzKCkpIHAuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB0aGlzLnBvcHVwVmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMuc3luY0FsbFRpbGVTcHJpdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEJvYXJkKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQ292ZXIgdmlld3BvcnQgd2l0aCBhdGxhc19tYXAucG5nXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gMjA0OCwgaGVpZ2h0IC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHdpZHRoICogMC41LCBoZWlnaHQgKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIG1hcmdpbnMgZm9yIHRvcCBIVUQgKCsgc2hvY2sgYmFubmVyKSBhbmQgYm90dG9tIGRvY2sgKCsgaW5mbyBzdHJpcClcbiAgICBjb25zdCBjb21wYWN0ID0gaGVpZ2h0IDw9IDQ2MDtcbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdCA/IDUyIDogMTIyO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0ID8gNjIgOiAxMjQ7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSAyNDtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI0MCwgd2lkdGggLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIyMCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuICAgIHRoaXMudGlsZVNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVywgYXZhaWxIKSAvIEdSSURfU0laRSk7XG4gICAgY29uc3QgYm9hcmRQeCA9IHRoaXMudGlsZVNpemUgKiBHUklEX1NJWkU7XG4gICAgdGhpcy5ib2FyZFggPSBNYXRoLmZsb29yKCh3aWR0aCAtIGJvYXJkUHgpICogMC41KTtcbiAgICB0aGlzLmJvYXJkWSA9IE1hdGguZmxvb3IodG9wU2FmZSArIChhdmFpbEggLSBib2FyZFB4KSAqIDAuNSk7XG5cbiAgICAvLyBQb3NpdGlvbiBjb25jZW50cmljIHJpbmcgbGFiZWxzIGFsb25nIHRvcCBvZiBlYWNoIHJpbmdcbiAgICBjb25zdCBjZW50ZXJQeCA9IHRoaXMuZ3JpZFRvU2NyZWVuKENFTlRFUl9YLCBDRU5URVJfWSk7XG4gICAgY29uc3QgcmluZ09mZnNldHMgPSBbMS41MiwgMi41MiwgMy41Ml07XG4gICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCg5LCBNYXRoLm1pbigxMiwgTWF0aC5mbG9vcih0aGlzLnRpbGVTaXplICogMC4xOSkpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucmluZ0xhYmVscy5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5yaW5nTGFiZWxzW2ldXG4gICAgICAgIC5zZXRGb250U2l6ZShmb250U2l6ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGNlbnRlclB4LngsIGNlbnRlclB4LnkgLSByaW5nT2Zmc2V0c1tpXSAqIHRoaXMudGlsZVNpemUpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRoaXMudGlsZVNpemUgPj0gMzIpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1N0YXRpY0dyaWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ3JpZFRvU2NyZWVuKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmJvYXJkWCArIChneCArIDAuNSkgKiB0aGlzLnRpbGVTaXplLFxuICAgICAgeTogdGhpcy5ib2FyZFkgKyAoZ3kgKyAwLjUpICogdGhpcy50aWxlU2l6ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0dyaWQoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IHsgZ3g6IG51bWJlcjsgZ3k6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgY29uc3QgZ3ggPSBNYXRoLmZsb29yKChzeCAtIHRoaXMuYm9hcmRYKSAvIHRoaXMudGlsZVNpemUpO1xuICAgIGNvbnN0IGd5ID0gTWF0aC5mbG9vcigoc3kgLSB0aGlzLmJvYXJkWSkgLyB0aGlzLnRpbGVTaXplKTtcbiAgICBpZiAoZ3ggPCAwIHx8IGd5IDwgMCB8fCBneCA+PSBHUklEX1NJWkUgfHwgZ3kgPj0gR1JJRF9TSVpFKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBneCwgZ3kgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXRpY0dyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ3JpZEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGJvYXJkUHggPSB0aGlzLnRpbGVTaXplICogR1JJRF9TSVpFO1xuXG4gICAgLy8gV2FybSBwYXJjaG1lbnQgbWFwIGJhY2tpbmcgcGxhdGUgd2l0aCBpbmtlZCBkb3VibGUgYm9yZGVyXG4gICAgZy5maWxsU3R5bGUoMHhmNWVjZGEsIDAuNzIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMuYm9hcmRYIC0gOCwgdGhpcy5ib2FyZFkgLSA4LCBib2FyZFB4ICsgMTYsIGJvYXJkUHggKyAxNiwgMTIpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHg1ZDQ2MzAsIDAuOSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmJvYXJkWCAtIDgsIHRoaXMuYm9hcmRZIC0gOCwgYm9hcmRQeCArIDE2LCBib2FyZFB4ICsgMTYsIDEyKTtcblxuICAgIGNvbnN0IGRyb3VnaHRBY3RpdmUgPSB0aGlzLnNpbS5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScgJiYgdGhpcy5zaW0uc2hvY2sudHlwZSA9PT0gJ2Ryb3VnaHQnO1xuXG4gICAgLy8gRHJhdyBlYWNoIHRpbGUgd2l0aCBzdWJ0bGUgVm9uIFRoXHUwMEZDbmVuIHJpbmcgdGludFxuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLnRpbGVzW2d5XVtneF07XG4gICAgICAgIGNvbnN0IHB4ID0gdGhpcy5ib2FyZFggKyBneCAqIHRoaXMudGlsZVNpemU7XG4gICAgICAgIGNvbnN0IHB5ID0gdGhpcy5ib2FyZFkgKyBneSAqIHRoaXMudGlsZVNpemU7XG5cbiAgICAgICAgbGV0IGZpbGxDb2xvciA9IDB4ZTlkYmI4O1xuICAgICAgICBsZXQgZmlsbEFscGhhID0gMC41MjtcbiAgICAgICAgaWYgKHRpbGUucmluZyA9PT0gMCkge1xuICAgICAgICAgIGZpbGxDb2xvciA9IDB4ZTJjNzlkO1xuICAgICAgICAgIGZpbGxBbHBoYSA9IDAuNzU7XG4gICAgICAgIH0gZWxzZSBpZiAodGlsZS5yaW5nID09PSAxKSB7XG4gICAgICAgICAgZmlsbENvbG9yID0gMHhjOGRiYjY7IC8vIEx1c2ggc2FnZSBpbm5lciByaW5nXG4gICAgICAgICAgZmlsbEFscGhhID0gMC41NjtcbiAgICAgICAgfSBlbHNlIGlmICh0aWxlLnJpbmcgPT09IDIpIHtcbiAgICAgICAgICBmaWxsQ29sb3IgPSAweGRkZTBiYTsgLy8gT2xpdmUgbWlkZGxlIHJpbmdcbiAgICAgICAgICBmaWxsQWxwaGEgPSAwLjQ4O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGZpbGxDb2xvciA9IGRyb3VnaHRBY3RpdmUgPyAweGRiYTk2YiA6IDB4ZWFkYWI1OyAvLyBQYXJjaGVkIGFtYmVyIGluIGRyb3VnaHRcbiAgICAgICAgICBmaWxsQWxwaGEgPSBkcm91Z2h0QWN0aXZlID8gMC42MiA6IDAuNDY7XG4gICAgICAgIH1cblxuICAgICAgICBnLmZpbGxTdHlsZShmaWxsQ29sb3IsIGZpbGxBbHBoYSk7XG4gICAgICAgIGcuZmlsbFJlY3QocHggKyAxLCBweSArIDEsIHRoaXMudGlsZVNpemUgLSAyLCB0aGlzLnRpbGVTaXplIC0gMik7XG5cbiAgICAgICAgLy8gQ2hpbGxlZCBmcm9zdCB3YXNoXG4gICAgICAgIGlmICh0aWxlLmNoaWxsZWQgJiYgdGlsZS5yaW5nICE9PSAwKSB7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHg2M2I3ZGMsIDAuMjQpO1xuICAgICAgICAgIGcuZmlsbFJlY3QocHggKyAyLCBweSArIDIsIHRoaXMudGlsZVNpemUgLSA0LCB0aGlzLnRpbGVTaXplIC0gNCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDcmlzcCBpbmtlZCBjYXJ0b2dyYXBoaWMgZ3JpZCBsaW5lc1xuICAgICAgICBnLmxpbmVTdHlsZSgxLCAweDZlNTYzZCwgMC4zMik7XG4gICAgICAgIGcuc3Ryb2tlUmVjdChweCwgcHksIHRoaXMudGlsZVNpemUsIHRoaXMudGlsZVNpemUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbmNlbnRyaWMgZGFzaGVkIGlua2VkIFZvbiBUaFx1MDBGQ25lbiByaW5nIGJvdW5kYXJpZXMgYXJvdW5kIE1ldHJvcG9saXNcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmdyaWRUb1NjcmVlbihDRU5URVJfWCwgQ0VOVEVSX1kpO1xuICAgIGNvbnN0IHJpbmdSYWRpaSA9IFsxLjUgKiB0aGlzLnRpbGVTaXplLCAyLjUgKiB0aGlzLnRpbGVTaXplLCAzLjY1ICogdGhpcy50aWxlU2l6ZV07XG4gICAgY29uc3QgcmluZ0NvbG9ycyA9IFsweDRhNzg0NiwgMHg5OTcwMmIsIDB4N2Q2MjQ1XTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJpbmdSYWRpaS5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5kcmF3RGFzaGVkQ2lyY2xlKGcsIGNlbnRlci54LCBjZW50ZXIueSwgcmluZ1JhZGlpW2ldLCByaW5nQ29sb3JzW2ldLCAwLjcyLCAyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXNoZWRDaXJjbGUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIGFscGhhOiBudW1iZXIsXG4gICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGcubGluZVN0eWxlKGxpbmVXaWR0aCwgY29sb3IsIGFscGhhKTtcbiAgICBjb25zdCBzZWdtZW50cyA9IDQ4O1xuICAgIGNvbnN0IHN0ZXAgPSAoTWF0aC5QSSAqIDIpIC8gc2VnbWVudHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdtZW50czsgaSArPSAyKSB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoY3gsIGN5LCByYWRpdXMsIGkgKiBzdGVwLCAoaSArIDEuMTUpICogc3RlcCwgZmFsc2UpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQWxsVGlsZVNwcml0ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gICAgZm9yIChsZXQgZ3kgPSAwOyBneSA8IEdSSURfU0laRTsgZ3krKykge1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfU0laRTsgZ3grKykge1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5zaW0udGlsZXNbZ3ldW2d4XTtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7Z3h9LCR7Z3l9YDtcbiAgICAgICAgbGV0IHRleDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgICAgIGlmICh0aWxlLmJ1aWxkaW5nID09PSAnbWV0cm9wb2xpcycpIHRleCA9ICdtZXRyb3BvbGlzJztcbiAgICAgICAgZWxzZSBpZiAodGlsZS5idWlsZGluZyA9PT0gJ2RhaXJ5JykgdGV4ID0gJ2RhaXJ5X2Zhcm0nO1xuICAgICAgICBlbHNlIGlmICh0aWxlLmJ1aWxkaW5nID09PSAnZ3JhaW4nKSB0ZXggPSAnZ3JhaW5fZmFybSc7XG4gICAgICAgIGVsc2UgaWYgKHRpbGUuYnVpbGRpbmcgPT09ICdjb2xkX2h1YicpIHRleCA9ICdjb2xkX2h1Yic7XG5cbiAgICAgICAgaWYgKCF0ZXgpIHtcbiAgICAgICAgICBjb25zdCBleGlzdGluZyA9IHRoaXMudGlsZVNwcml0ZXMuZ2V0KGtleSk7XG4gICAgICAgICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICAgICAgICBleGlzdGluZy5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLnRpbGVTcHJpdGVzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGFjdGl2ZUtleXMuYWRkKGtleSk7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4LCBneSk7XG4gICAgICAgIGNvbnN0IHNjYWxlID0gKHRoaXMudGlsZVNpemUgKiAodGlsZS5idWlsZGluZyA9PT0gJ21ldHJvcG9saXMnID8gMC45OCA6IDAuODgpKSAvIDI1NjtcblxuICAgICAgICBsZXQgc3ByaXRlID0gdGhpcy50aWxlU3ByaXRlcy5nZXQoa2V5KTtcbiAgICAgICAgaWYgKCFzcHJpdGUgfHwgc3ByaXRlLnRleHR1cmUua2V5ICE9PSB0ZXgpIHtcbiAgICAgICAgICBpZiAoc3ByaXRlKSBzcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgIHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgdGV4KS5zZXREZXB0aCh0aWxlLmJ1aWxkaW5nID09PSAnbWV0cm9wb2xpcycgPyAxMCA6IDYpO1xuICAgICAgICAgIHRoaXMudGlsZVNwcml0ZXMuc2V0KGtleSwgc3ByaXRlKTtcbiAgICAgICAgfVxuICAgICAgICBzcHJpdGUuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBba2V5LCBzcF0gb2YgdGhpcy50aWxlU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlS2V5cy5oYXMoa2V5KSkge1xuICAgICAgICBzcC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMudGlsZVNwcml0ZXMuZGVsZXRlKGtleSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3U3RhdGljR3JpZCgpO1xuICAgIHRoaXMuZHJhd1JhaWxOZXR3b3JrKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdSYWlsTmV0d29yaygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5yYWlsR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgZGlycyA9IFtcbiAgICAgIFsxLCAwXSxcbiAgICAgIFstMSwgMF0sXG4gICAgICBbMCwgMV0sXG4gICAgICBbMCwgLTFdLFxuICAgIF07XG5cbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnNpbS50aWxlc1tneV1bZ3hdO1xuICAgICAgICBpZiAodGlsZS5idWlsZGluZyAhPT0gJ3JhaWwnKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBjID0gdGhpcy5ncmlkVG9TY3JlZW4oZ3gsIGd5KTtcbiAgICAgICAgY29uc3QgdHJhY2tDb2xvciA9IHRpbGUuYWN0aXZlUmFpbCA/IDB4MjQ2YjhmIDogMHg3YzZhNTg7XG4gICAgICAgIGNvbnN0IHNsZWVwZXJDb2xvciA9IHRpbGUuYWN0aXZlUmFpbCA/IDB4OWZkOGYwIDogMHhjNGI1OWQ7XG5cbiAgICAgICAgLy8gVHJhY2sgYmFsbGFzdCBwYWRcbiAgICAgICAgZy5maWxsU3R5bGUodGlsZS5hY3RpdmVSYWlsID8gMHhkOWVlZjYgOiAweGU0ZDljMywgMC45KTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoXG4gICAgICAgICAgYy54IC0gdGhpcy50aWxlU2l6ZSAqIDAuMjQsXG4gICAgICAgICAgYy55IC0gdGhpcy50aWxlU2l6ZSAqIDAuMjQsXG4gICAgICAgICAgdGhpcy50aWxlU2l6ZSAqIDAuNDgsXG4gICAgICAgICAgdGhpcy50aWxlU2l6ZSAqIDAuNDgsXG4gICAgICAgICAgNSxcbiAgICAgICAgKTtcblxuICAgICAgICBsZXQgY29ubmVjdGVkQW55ID0gZmFsc2U7XG4gICAgICAgIGZvciAoY29uc3QgW2R4LCBkeV0gb2YgZGlycykge1xuICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5zaW0uZ2V0VGlsZShneCArIGR4LCBneSArIGR5KTtcbiAgICAgICAgICBpZiAobmIgJiYgKG5iLmJ1aWxkaW5nID09PSAncmFpbCcgfHwgbmIuYnVpbGRpbmcgPT09ICdtZXRyb3BvbGlzJykpIHtcbiAgICAgICAgICAgIGNvbm5lY3RlZEFueSA9IHRydWU7XG4gICAgICAgICAgICBjb25zdCBuYyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4ICsgZHgsIGd5ICsgZHkpO1xuICAgICAgICAgICAgY29uc3QgbXggPSAoYy54ICsgbmMueCkgKiAwLjU7XG4gICAgICAgICAgICBjb25zdCBteSA9IChjLnkgKyBuYy55KSAqIDAuNTtcblxuICAgICAgICAgICAgLy8gRnJvc3QtaW5zdWxhdGVkIHJhaWwgYmVkXG4gICAgICAgICAgICBnLmxpbmVTdHlsZShNYXRoLm1heCg2LCB0aGlzLnRpbGVTaXplICogMC4xNyksIHNsZWVwZXJDb2xvciwgMC45NSk7XG4gICAgICAgICAgICBnLmxpbmVCZXR3ZWVuKGMueCwgYy55LCBteCwgbXkpO1xuXG4gICAgICAgICAgICAvLyBUd2luIHN0ZWVsIHJhaWxzXG4gICAgICAgICAgICBjb25zdCBwZXJwWCA9IC1keSAqIE1hdGgubWF4KDIsIHRoaXMudGlsZVNpemUgKiAwLjA1NSk7XG4gICAgICAgICAgICBjb25zdCBwZXJwWSA9IGR4ICogTWF0aC5tYXgoMiwgdGhpcy50aWxlU2l6ZSAqIDAuMDU1KTtcbiAgICAgICAgICAgIGcubGluZVN0eWxlKDIsIHRyYWNrQ29sb3IsIDEpO1xuICAgICAgICAgICAgZy5saW5lQmV0d2VlbihjLnggKyBwZXJwWCwgYy55ICsgcGVycFksIG14ICsgcGVycFgsIG15ICsgcGVycFkpO1xuICAgICAgICAgICAgZy5saW5lQmV0d2VlbihjLnggLSBwZXJwWCwgYy55IC0gcGVycFksIG14IC0gcGVycFgsIG15IC0gcGVycFkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFN0YXRpb24gaHViIG5vZGVcbiAgICAgICAgZy5maWxsU3R5bGUodHJhY2tDb2xvciwgMSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShjLngsIGMueSwgTWF0aC5tYXgoNCwgdGhpcy50aWxlU2l6ZSAqIChjb25uZWN0ZWRBbnkgPyAwLjA5IDogMC4xMykpKTtcbiAgICAgICAgaWYgKHRpbGUuYWN0aXZlUmFpbCkge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZThmOWZmLCAxKTtcbiAgICAgICAgICBnLmZpbGxDaXJjbGUoYy54LCBjLnksIE1hdGgubWF4KDIsIHRoaXMudGlsZVNpemUgKiAwLjA0KSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduUG9wdXBWaXN1YWwocG9wdXA6IERlbGl2ZXJ5UG9wdXApOiB2b2lkIHtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmdyaWRUb1NjcmVlbihwb3B1cC5neCwgcG9wdXAuZ3kpO1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihwb3MueCwgcG9zLnkgLSB0aGlzLnRpbGVTaXplICogMC4yKS5zZXREZXB0aCgzMCk7XG5cbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgdGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgcG9wdXAuc3VidGV4dCA/IC02IDogMCwgcG9wdXAudGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQXRsYXNTZXJpZiwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY5ZWYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgbGV0IG1heFcgPSB0aXRsZS53aWR0aDtcbiAgICBsZXQgdG90YWxIID0gdGl0bGUuaGVpZ2h0O1xuICAgIGNvbnN0IGNoaWxkcmVuOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdID0gW2JnLCB0aXRsZV07XG5cbiAgICBpZiAocG9wdXAuc3VidGV4dCkge1xuICAgICAgY29uc3Qgc3ViID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNywgcG9wdXAuc3VidGV4dCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdBdGxhc1NhbnMsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgY29sb3I6ICcjZjVlOGNmJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICBtYXhXID0gTWF0aC5tYXgobWF4Vywgc3ViLndpZHRoKTtcbiAgICAgIHRvdGFsSCArPSBzdWIuaGVpZ2h0O1xuICAgICAgY2hpbGRyZW4ucHVzaChzdWIpO1xuICAgIH1cblxuICAgIGNvbnN0IHBhZFggPSA3O1xuICAgIGNvbnN0IHBhZFkgPSA0O1xuICAgIGNvbnN0IGNvbG9yTnVtID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuSGV4U3RyaW5nVG9Db2xvcihwb3B1cC5jb2xvcikuY29sb3I7XG4gICAgYmcuZmlsbFN0eWxlKGNvbG9yTnVtLCAwLjkyKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLShtYXhXICogMC41ICsgcGFkWCksIC0odG90YWxIICogMC41ICsgcGFkWSksIG1heFcgKyBwYWRYICogMiwgdG90YWxIICsgcGFkWSAqIDIsIDYpO1xuICAgIGJnLmxpbmVTdHlsZSgxLCAweGZmZjNkYywgMC43KTtcbiAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtKG1heFcgKiAwLjUgKyBwYWRYKSwgLSh0b3RhbEggKiAwLjUgKyBwYWRZKSwgbWF4VyArIHBhZFggKiAyLCB0b3RhbEggKyBwYWRZICogMiwgNik7XG5cbiAgICBjb250YWluZXIuYWRkKGNoaWxkcmVuKTtcbiAgICB0aGlzLnBvcHVwVmlzdWFscy5zZXQocG9wdXAuaWQsIHsgY29udGFpbmVyLCBpZDogcG9wdXAuaWQgfSk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRIb3ZlclRvb2x0aXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm9uSG92ZXJJbmZvKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmhvdmVyVGlsZSkge1xuICAgICAgdGhpcy5vbkhvdmVySW5mbyhudWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0aWxlID0gdGhpcy5zaW0uZ2V0VGlsZSh0aGlzLmhvdmVyVGlsZS5neCwgdGhpcy5ob3ZlclRpbGUuZ3kpO1xuICAgIGlmICghdGlsZSkge1xuICAgICAgdGhpcy5vbkhvdmVySW5mbyhudWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCByaW5nSW5mbyA9IFJJTkdfQ09ORklHW3RpbGUucmluZ107XG4gICAgaWYgKHRpbGUuYnVpbGRpbmcgPT09ICdtZXRyb3BvbGlzJykge1xuICAgICAgdGhpcy5vbkhvdmVySW5mbyhcbiAgICAgICAgYDxzdHJvbmc+TWV0cm9wb2xpcyBIdWIgKEx2ICR7dGhpcy5zaW0ubWV0cm9wb2xpc0xldmVsfSk6PC9zdHJvbmc+IE5lZWRzICR7dGhpcy5zaW0uZ2V0Q2Fsb3JpZXNEZW1hbmQoKX0gQ2FsL2N5Y2xlIHdpdGggRnJlc2ggKyBHcmFpbiB2YXJpZXR5LiBDb25uZWN0IEV4cHJlc3MgUmFpbCBkaXJlY3RseSB0byB0aGlzIGh1YiFgLFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFRvb2wgPT09ICdkYWlyeScgfHwgdGhpcy5zZWxlY3RlZFRvb2wgPT09ICdncmFpbicpIHtcbiAgICAgIGNvbnN0IGVzdCA9IHRoaXMuc2ltLmVzdGltYXRlRnJlc2huZXNzKHRpbGUuZ3gsIHRpbGUuZ3ksIHRoaXMuc2VsZWN0ZWRUb29sKTtcbiAgICAgIGNvbnN0IGNmZyA9IEJVSUxESU5HX0NPTkZJR1t0aGlzLnNlbGVjdGVkVG9vbF07XG4gICAgICBjb25zdCBmcmVzaFRhZyA9XG4gICAgICAgIGVzdC5mcmVzaG5lc3MgPCA1NVxuICAgICAgICAgID8gYDxzcGFuIHN0eWxlPVwiY29sb3I6I2ZmOWU5NlwiPn4ke2VzdC5mcmVzaG5lc3N9JSBGcmVzaCAoU1BPSUxTISk8L3NwYW4+YFxuICAgICAgICAgIDogYDxzcGFuIHN0eWxlPVwiY29sb3I6I2E5ZWI5YlwiPn4ke2VzdC5mcmVzaG5lc3N9JSBGcmVzaDwvc3Bhbj5gO1xuICAgICAgY29uc3QgbW9kZVRhZyA9IGVzdC5tb2RlID09PSAncmFpbCcgPyAnUmVmcmlnLiBSYWlsJyA6IGVzdC5jaGlsbGVkID8gJ0NoaWxsZWQgVHJ1Y2snIDogJ1N0YW5kYXJkIFRydWNrJztcbiAgICAgIHRoaXMub25Ib3ZlckluZm8oXG4gICAgICAgIGA8c3Ryb25nPiR7cmluZ0luZm8ubmFtZX08L3N0cm9uZz4gKFJlbnQgJCR7cmluZ0luZm8ucmVudH0vYykgXHUwMEI3IEJ1aWxkIDxzdHJvbmc+JHtjZmcubGFiZWx9PC9zdHJvbmc+ICgkJHtjZmcuY29zdH0pIFx1MjE5MiAke21vZGVUYWd9LCBFc3QuIEFycml2YWw6ICR7ZnJlc2hUYWd9YCxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sID09PSAnY29sZF9odWInKSB7XG4gICAgICB0aGlzLm9uSG92ZXJJbmZvKFxuICAgICAgICBgPHN0cm9uZz4ke3JpbmdJbmZvLm5hbWV9PC9zdHJvbmc+IChSZW50ICQke3JpbmdJbmZvLnJlbnR9L2MpIFx1MDBCNyA8c3Ryb25nPkNvbGQtU3RvcmFnZSBIdWI8L3N0cm9uZz4gKCQ5MCwgLSQ2L2MgRW5lcmd5KTogQ2hpbGxzIGFsbCA4IGFkamFjZW50IHRpbGVzICgtNjUlIHNwb2lsYWdlKS5gLFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFRvb2wgPT09ICdyYWlsJykge1xuICAgICAgdGhpcy5vbkhvdmVySW5mbyhcbiAgICAgICAgYDxzdHJvbmc+JHtyaW5nSW5mby5uYW1lfTwvc3Ryb25nPiAoUmVudCAkJHtyaW5nSW5mby5yZW50fS9jKSBcdTAwQjcgPHN0cm9uZz5FeHByZXNzIFJhaWw8L3N0cm9uZz4gKCQ1MCwgLSQ0L2MgRW5lcmd5KTogTGluayBvdXR3YXJkIGZyb20gdGhlIE1ldHJvcG9saXMgdG8gZGlzcGF0Y2ggZmFzdCByZWZyaWdlcmF0ZWQgcmFpbGNhcnMuYCxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5vbkhvdmVySW5mbyhcbiAgICAgIGA8c3Ryb25nPiR7cmluZ0luZm8ubmFtZX08L3N0cm9uZz4gXHUwMEI3ICR7dGlsZS5idWlsZGluZyA9PT0gJ25vbmUnID8gJ0VtcHR5IHRpbGUnIDogYENsZWFyICR7QlVJTERJTkdfQ09ORklHW3RpbGUuYnVpbGRpbmddLmxhYmVsfSBmb3IgNTAlIHJlZnVuZGB9LmAsXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIEFkdmFuY2Ugc2ltdWxhdGlvbiBzbW9vdGhseVxuICAgIHRoaXMuc2ltLnN0ZXAoZGVsdGEgLyAxMDAwKTtcblxuICAgIC8vIFJlZnJlc2ggb3V0ZXItcmluZyBkcm91Z2h0IHRpbnQgaWYgc2hvY2sgc3RhdGUgY2hhbmdlZFxuICAgIGNvbnN0IGRyb3VnaHROb3cgPSB0aGlzLnNpbS5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScgJiYgdGhpcy5zaW0uc2hvY2sudHlwZSA9PT0gJ2Ryb3VnaHQnO1xuICAgIGlmIChkcm91Z2h0Tm93ICE9PSB0aGlzLmxhc3REcm91Z2h0VmlzdWFsKSB7XG4gICAgICB0aGlzLmxhc3REcm91Z2h0VmlzdWFsID0gZHJvdWdodE5vdztcbiAgICAgIHRoaXMuZHJhd1N0YXRpY0dyaWQoKTtcbiAgICB9XG5cbiAgICAvLyAxLiBEcmF3IGZhcm0gaGFydmVzdCBwcm9ncmVzcyBhcmNzICYgY2hpbGwvcmFpbCBiYWRnZXNcbiAgICB0aGlzLmRyYXdUaWxlT3ZlcmxheXMoKTtcblxuICAgIC8vIDIuIFN5bmMgYW5pbWF0ZWQgdHJ1Y2tzICYgcmVmcmlnZXJhdGVkIHJhaWxjYXJzICsgY3Jpc3AgZnJlc2huZXNzIGJhcnNcbiAgICB0aGlzLnN5bmNWZWhpY2xlcygpO1xuXG4gICAgLy8gMy4gQW5pbWF0ZSBmbG9hdGluZyBkZWxpdmVyeSBwb3B1cHNcbiAgICB0aGlzLnN5bmNQb3B1cHMoZGVsdGEgLyAxMDAwKTtcblxuICAgIC8vIDQuIERyYXcgaG92ZXIgY3Vyc29yICYgcGxhY2VtZW50IHByZXZpZXdcbiAgICB0aGlzLmRyYXdIb3ZlclByZXZpZXcoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpbGVPdmVybGF5cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5vdmVybGF5R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgZHJvdWdodEFjdGl2ZSA9IHRoaXMuc2ltLnNob2NrLnBoYXNlID09PSAnYWN0aXZlJyAmJiB0aGlzLnNpbS5zaG9jay50eXBlID09PSAnZHJvdWdodCc7XG5cbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnNpbS50aWxlc1tneV1bZ3hdO1xuICAgICAgICBpZiAodGlsZS5idWlsZGluZyAhPT0gJ2RhaXJ5JyAmJiB0aWxlLmJ1aWxkaW5nICE9PSAnZ3JhaW4nKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCBjID0gdGhpcy5ncmlkVG9TY3JlZW4oZ3gsIGd5KTtcbiAgICAgICAgY29uc3QgciA9IE1hdGgubWF4KDYsIHRoaXMudGlsZVNpemUgKiAwLjE0KTtcbiAgICAgICAgY29uc3QgYnggPSBjLnggKyB0aGlzLnRpbGVTaXplICogMC4yODtcbiAgICAgICAgY29uc3QgYnkgPSBjLnkgLSB0aGlzLnRpbGVTaXplICogMC4yODtcblxuICAgICAgICAvLyBIYXJ2ZXN0IHByb2dyZXNzIHJpbmdcbiAgICAgICAgZy5maWxsU3R5bGUoMHgyYzIxMTcsIDAuNzIpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoYngsIGJ5LCByICsgMS41KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCB0aWxlLmJ1aWxkaW5nID09PSAnZGFpcnknID8gMHg4ZmQ2N2MgOiAweGYyYzE0ZSwgMSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcuYXJjKGJ4LCBieSwgciAtIDEsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiB0aWxlLmhhcnZlc3RQcm9ncmVzcywgZmFsc2UpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgICAvLyBGcm9zdCBiYWRnZSBpZiBjaGlsbGVkIG9yIHJhaWwtbGlua2VkXG4gICAgICAgIGlmICh0aWxlLnJhaWxMaW5rZWQgfHwgdGlsZS5jaGlsbGVkKSB7XG4gICAgICAgICAgY29uc3QgZnggPSBjLnggLSB0aGlzLnRpbGVTaXplICogMC4yOTtcbiAgICAgICAgICBjb25zdCBmeSA9IGMueSAtIHRoaXMudGlsZVNpemUgKiAwLjI5O1xuICAgICAgICAgIGcuZmlsbFN0eWxlKHRpbGUucmFpbExpbmtlZCA/IDB4MWU2ZTk5IDogMHg1YWIwZDYsIDAuOTUpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShmeCwgZnksIE1hdGgubWF4KDQsIHRoaXMudGlsZVNpemUgKiAwLjEpKTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZjJmYmZmLCAxKTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShmeCwgZnksIE1hdGgubWF4KDQsIHRoaXMudGlsZVNpemUgKiAwLjEpKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIERyb3VnaHQgc3RyZXNzIHJpbmcgb24gb3V0ZXIgZ3JhaW5cbiAgICAgICAgaWYgKGRyb3VnaHRBY3RpdmUgJiYgdGlsZS5idWlsZGluZyA9PT0gJ2dyYWluJyAmJiB0aWxlLnJpbmcgPT09IDMgJiYgIXRoaXMuc2ltLmNyb3BTdWJzaWR5KSB7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMiwgMHhjOTQyMmEsIDAuODUpO1xuICAgICAgICAgIGcuc3Ryb2tlUmVjdChcbiAgICAgICAgICAgIGMueCAtIHRoaXMudGlsZVNpemUgKiAwLjQ0LFxuICAgICAgICAgICAgYy55IC0gdGhpcy50aWxlU2l6ZSAqIDAuNDQsXG4gICAgICAgICAgICB0aGlzLnRpbGVTaXplICogMC44OCxcbiAgICAgICAgICAgIHRoaXMudGlsZVNpemUgKiAwLjg4LFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNWZWhpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVJZHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBjb25zdCBiYXJHID0gdGhpcy52ZWhpY2xlQmFyR3JhcGhpY3M7XG4gICAgYmFyRy5jbGVhcigpO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2ltLnNoaXBtZW50cykge1xuICAgICAgYWN0aXZlSWRzLmFkZChzLmlkKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKHMuZ3gsIHMuZ3kpO1xuICAgICAgY29uc3QgdGV4ID0gcy5tb2RlID09PSAncmFpbCcgPyAncmFpbGNhcicgOiAnZmFybV90cnVjayc7XG5cbiAgICAgIGxldCB2aXMgPSB0aGlzLnZlaGljbGVWaXN1YWxzLmdldChzLmlkKTtcbiAgICAgIGlmICghdmlzKSB7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgdGV4KS5zZXREZXB0aCgyMCk7XG4gICAgICAgIHZpcyA9IHsgc3ByaXRlLCBsYXN0TW9kZTogcy5tb2RlIH07XG4gICAgICAgIHRoaXMudmVoaWNsZVZpc3VhbHMuc2V0KHMuaWQsIHZpcyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHRhcmdldFcgPSB0aGlzLnRpbGVTaXplICogKHMubW9kZSA9PT0gJ3JhaWwnID8gMC41NiA6IDAuNDYpO1xuICAgICAgY29uc3Qgc2NhbGUgPSB0YXJnZXRXIC8gMjU2O1xuICAgICAgdmlzLnNwcml0ZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFNjYWxlKHNjYWxlKS5zZXRSb3RhdGlvbihzLmFuZ2xlKTtcblxuICAgICAgLy8gQ3Jpc3AgRnJlc2huZXNzIEJhciBhYm92ZSBldmVyeSBtb3ZpbmcgdmVoaWNsZVxuICAgICAgY29uc3QgYmFyVyA9IE1hdGgubWF4KDIwLCB0aGlzLnRpbGVTaXplICogMC40Nik7XG4gICAgICBjb25zdCBiYXJIID0gNTtcbiAgICAgIGNvbnN0IGJ4ID0gcG9zLnggLSBiYXJXICogMC41O1xuICAgICAgY29uc3QgYnkgPSBwb3MueSAtIHRoaXMudGlsZVNpemUgKiAwLjI4O1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcy5mcmVzaG5lc3MgLyAxMDApKTtcblxuICAgICAgYmFyRy5maWxsU3R5bGUoMHgyMzFhMTIsIDAuODUpO1xuICAgICAgYmFyRy5maWxsUm91bmRlZFJlY3QoYnggLSAxLCBieSAtIDEsIGJhclcgKyAyLCBiYXJIICsgMiwgMik7XG5cbiAgICAgIGxldCBjb2wgPSAweDVjYjg1YzsgLy8gRnJlc2ggZ3JlZW5cbiAgICAgIGlmIChzLmZyZXNobmVzcyA8IDU1KSBjb2wgPSAweGQ5NDMzNjsgLy8gU3BvaWxpbmcgcmVkXG4gICAgICBlbHNlIGlmIChzLmZyZXNobmVzcyA8IDc4KSBjb2wgPSAweGU4YTgzODsgLy8gV2FybmluZyBhbWJlclxuICAgICAgZWxzZSBpZiAocy5jaGlsbGVkKSBjb2wgPSAweDRmYzNmNzsgLy8gQ3Jpc3AgZnJvc3QtY2hpbGxlZFxuXG4gICAgICBiYXJHLmZpbGxTdHlsZShjb2wsIDEpO1xuICAgICAgYmFyRy5maWxsUmVjdChieCwgYnksIGJhclcgKiBwY3QsIGJhckgpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2lkLCB2aXNdIG9mIHRoaXMudmVoaWNsZVZpc3VhbHMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHZpcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnZlaGljbGVWaXN1YWxzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUG9wdXBzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhbGl2ZUlkcyA9IG5ldyBTZXQodGhpcy5zaW0ucG9wdXBzLm1hcCgocCkgPT4gcC5pZCkpO1xuICAgIGZvciAoY29uc3QgW2lkLCBwdl0gb2YgdGhpcy5wb3B1cFZpc3VhbHMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFsaXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgcHYuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wb3B1cFZpc3VhbHMuZGVsZXRlKGlkKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBtb2RlbCA9IHRoaXMuc2ltLnBvcHVwcy5maW5kKChwKSA9PiBwLmlkID09PSBpZCk7XG4gICAgICBpZiAobW9kZWwpIHtcbiAgICAgICAgcHYuY29udGFpbmVyLnkgLT0gMTggKiBkdDtcbiAgICAgICAgY29uc3QgbGlmZVJhdGlvID0gTWF0aC5tYXgoMCwgbW9kZWwudHRsIC8gbW9kZWwubWF4VHRsKTtcbiAgICAgICAgcHYuY29udGFpbmVyLnNldEFscGhhKE1hdGgubWluKDEsIGxpZmVSYXRpbyAqIDEuOCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hvdmVyUHJldmlldygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ob3ZlckdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAoIXRoaXMuaG92ZXJUaWxlIHx8IHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCB7IGd4LCBneSB9ID0gdGhpcy5ob3ZlclRpbGU7XG4gICAgY29uc3QgY2hlY2sgPSB0aGlzLnNpbS5jYW5QbGFjZShneCwgZ3ksIHRoaXMuc2VsZWN0ZWRUb29sKTtcbiAgICBjb25zdCBweCA9IHRoaXMuYm9hcmRYICsgZ3ggKiB0aGlzLnRpbGVTaXplO1xuICAgIGNvbnN0IHB5ID0gdGhpcy5ib2FyZFkgKyBneSAqIHRoaXMudGlsZVNpemU7XG5cbiAgICAvLyBQcmV2aWV3IENvbGQtU3RvcmFnZSBIdWIgY2hpbGwgcmFkaXVzICgzeDMgdGlsZXMpXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sID09PSAnY29sZF9odWInICYmIGNoZWNrLm9rKSB7XG4gICAgICBnLmZpbGxTdHlsZSgweDRjYjVlMCwgMC4yKTtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4MmE3ODljLCAwLjc1KTtcbiAgICAgIGNvbnN0IHJ4ID0gTWF0aC5tYXgoMCwgZ3ggLSAxKTtcbiAgICAgIGNvbnN0IHJ5ID0gTWF0aC5tYXgoMCwgZ3kgLSAxKTtcbiAgICAgIGNvbnN0IHJ4MiA9IE1hdGgubWluKEdSSURfU0laRSAtIDEsIGd4ICsgMSk7XG4gICAgICBjb25zdCByeTIgPSBNYXRoLm1pbihHUklEX1NJWkUgLSAxLCBneSArIDEpO1xuICAgICAgZy5maWxsUmVjdChcbiAgICAgICAgdGhpcy5ib2FyZFggKyByeCAqIHRoaXMudGlsZVNpemUsXG4gICAgICAgIHRoaXMuYm9hcmRZICsgcnkgKiB0aGlzLnRpbGVTaXplLFxuICAgICAgICAocngyIC0gcnggKyAxKSAqIHRoaXMudGlsZVNpemUsXG4gICAgICAgIChyeTIgLSByeSArIDEpICogdGhpcy50aWxlU2l6ZSxcbiAgICAgICk7XG4gICAgICBnLnN0cm9rZVJlY3QoXG4gICAgICAgIHRoaXMuYm9hcmRYICsgcnggKiB0aGlzLnRpbGVTaXplLFxuICAgICAgICB0aGlzLmJvYXJkWSArIHJ5ICogdGhpcy50aWxlU2l6ZSxcbiAgICAgICAgKHJ4MiAtIHJ4ICsgMSkgKiB0aGlzLnRpbGVTaXplLFxuICAgICAgICAocnkyIC0gcnkgKyAxKSAqIHRoaXMudGlsZVNpemUsXG4gICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IGJvcmRlckNvbCA9IGNoZWNrLm9rID8gMHgyYzZlMmYgOiAweGI1MzAyYTtcbiAgICBnLmxpbmVTdHlsZSgzLCBib3JkZXJDb2wsIDAuOTUpO1xuICAgIGcuc3Ryb2tlUmVjdChweCArIDIsIHB5ICsgMiwgdGhpcy50aWxlU2l6ZSAtIDQsIHRoaXMudGlsZVNpemUgLSA0KTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBCVUlMRElOR19DT05GSUcsXG4gIENFTlRFUl9YLFxuICBDRU5URVJfWSxcbiAgQ1lDTEVfU0VDT05EUyxcbiAgR1JJRF9TSVpFLFxuICBSSU5HX0NPTkZJRyxcbiAgdHlwZSBCdWlsZGluZ1R5cGUsXG4gIHR5cGUgRGVsaXZlcnlQb3B1cCxcbiAgdHlwZSBQb2ludDJELFxuICB0eXBlIFJpbmdUaWVyLFxuICB0eXBlIFNjcmVlblN0YXRlLFxuICB0eXBlIFNoaXBtZW50LFxuICB0eXBlIFNob2NrU3RhdGUsXG4gIHR5cGUgU2hvY2tUeXBlLFxuICB0eXBlIFNpbVNuYXBzaG90LFxuICB0eXBlIFRpbGVEYXRhLFxuICB0eXBlIFRvb2xUeXBlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6IChzbmFwOiBTaW1TbmFwc2hvdCkgPT4gdm9pZDtcbiAgdGlsZVVwZGF0ZWQ6ICh0aWxlOiBUaWxlRGF0YSkgPT4gdm9pZDtcbiAgc2Z4OiAoa2V5OiAncGxhY2UnIHwgJ2hhcnZlc3QnIHwgJ2Rpc3BhdGNoJyB8ICdzcG9pbCcgfCAnc2hvY2snIHwgJ2xldmVsdXAnIHwgJ2NsaWNrJykgPT4gdm9pZDtcbiAgcG9wdXA6IChwb3B1cDogRGVsaXZlcnlQb3B1cCkgPT4gdm9pZDtcbn1cblxuY29uc3QgU0hPQ0tfT1JERVI6IEV4Y2x1ZGU8U2hvY2tUeXBlLCAnbm9uZSc+W10gPSBbJ2Ryb3VnaHQnLCAnZnVlbF9zcGlrZScsICdtYXJrZXRfYm9vbSddO1xuXG5leHBvcnQgY2xhc3MgR2FtZVNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHB1YmxpYyB0aWxlczogVGlsZURhdGFbXVtdID0gW107XG4gIHB1YmxpYyBzaGlwbWVudHM6IFNoaXBtZW50W10gPSBbXTtcbiAgcHVibGljIHBvcHVwczogRGVsaXZlcnlQb3B1cFtdID0gW107XG5cbiAgcHVibGljIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwdWJsaWMgYnVkZ2V0ID0gMjYwO1xuICBwdWJsaWMgZm9vZFNlY3VyaXR5ID0gNzg7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBjeWNsZSA9IDE7XG4gIHB1YmxpYyBjeWNsZVRpbWVyID0gMDtcbiAgcHVibGljIG1ldHJvcG9saXNMZXZlbCA9IDE7XG4gIHB1YmxpYyBncm93dGhQcm9ncmVzcyA9IDA7XG5cbiAgcHVibGljIGNhbG9yaWVzRGVsaXZlcmVkID0gMDtcbiAgcHVibGljIGZyZXNoRGVsaXZlcmVkID0gMDtcbiAgcHVibGljIGdyYWluRGVsaXZlcmVkID0gMDtcblxuICBwdWJsaWMgdG90YWxGcmVzaG5lc3NTdW0gPSA5MDtcbiAgcHVibGljIGRlbGl2ZXJpZXNDb3VudCA9IDE7XG4gIHB1YmxpYyBzcG9pbGFnZUNvdW50ID0gMDtcblxuICBwdWJsaWMgY3JvcFN1YnNpZHkgPSBmYWxzZTtcbiAgcHVibGljIGxvY2FsQm9vc3QgPSBmYWxzZTtcbiAgcHVibGljIHNwZWVkTXVsdGlwbGllcjogMSB8IDIgPSAxO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyBlbmRsZXNzTW9kZSA9IGZhbHNlO1xuXG4gIHB1YmxpYyBzaG9jazogU2hvY2tTdGF0ZSA9IHtcbiAgICBwaGFzZTogJ2NhbG0nLFxuICAgIHR5cGU6ICdub25lJyxcbiAgICB0aW1lcjogMjYsXG4gICAgZHVyYXRpb246IDI2LFxuICB9O1xuXG4gIHByaXZhdGUgbmV4dFNob2NrSW5kZXggPSAwO1xuICBwcml2YXRlIG5leHRTaGlwbWVudElkID0gMTtcbiAgcHJpdmF0ZSBuZXh0UG9wdXBJZCA9IDE7XG4gIHByaXZhdGUgZW1pdEFjY3VtID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMucmVzZXQoJ3RpdGxlJyk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoaW5pdGlhbFNjcmVlbjogU2NyZWVuU3RhdGUgPSAncGxheWluZycpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IGluaXRpYWxTY3JlZW47XG4gICAgdGhpcy5idWRnZXQgPSAyNjA7XG4gICAgdGhpcy5mb29kU2VjdXJpdHkgPSA3ODtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmN5Y2xlID0gMTtcbiAgICB0aGlzLmN5Y2xlVGltZXIgPSAwO1xuICAgIHRoaXMubWV0cm9wb2xpc0xldmVsID0gMTtcbiAgICB0aGlzLmdyb3d0aFByb2dyZXNzID0gMDtcbiAgICB0aGlzLmNhbG9yaWVzRGVsaXZlcmVkID0gMDtcbiAgICB0aGlzLmZyZXNoRGVsaXZlcmVkID0gMDtcbiAgICB0aGlzLmdyYWluRGVsaXZlcmVkID0gMDtcbiAgICB0aGlzLnRvdGFsRnJlc2huZXNzU3VtID0gOTI7XG4gICAgdGhpcy5kZWxpdmVyaWVzQ291bnQgPSAxO1xuICAgIHRoaXMuc3BvaWxhZ2VDb3VudCA9IDA7XG4gICAgdGhpcy5jcm9wU3Vic2lkeSA9IGZhbHNlO1xuICAgIHRoaXMubG9jYWxCb29zdCA9IGZhbHNlO1xuICAgIHRoaXMuc3BlZWRNdWx0aXBsaWVyID0gMTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuZW5kbGVzc01vZGUgPSBmYWxzZTtcbiAgICB0aGlzLnNoaXBtZW50cyA9IFtdO1xuICAgIHRoaXMucG9wdXBzID0gW107XG4gICAgdGhpcy5uZXh0U2hvY2tJbmRleCA9IDA7XG4gICAgdGhpcy5zaG9jayA9IHtcbiAgICAgIHBoYXNlOiAnY2FsbScsXG4gICAgICB0eXBlOiAnbm9uZScsXG4gICAgICB0aW1lcjogMjQsXG4gICAgICBkdXJhdGlvbjogMjQsXG4gICAgfTtcblxuICAgIHRoaXMudGlsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBjb25zdCByb3c6IFRpbGVEYXRhW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgZHggPSBneCAtIENFTlRFUl9YO1xuICAgICAgICBjb25zdCBkeSA9IGd5IC0gQ0VOVEVSX1k7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICAgIGNvbnN0IGNoZWIgPSBNYXRoLm1heChNYXRoLmFicyhkeCksIE1hdGguYWJzKGR5KSk7XG4gICAgICAgIGxldCByaW5nOiBSaW5nVGllciA9IDM7XG4gICAgICAgIGlmIChjaGViID09PSAwKSByaW5nID0gMDtcbiAgICAgICAgZWxzZSBpZiAoY2hlYiA9PT0gMSkgcmluZyA9IDE7XG4gICAgICAgIGVsc2UgaWYgKGNoZWIgPT09IDIpIHJpbmcgPSAyO1xuICAgICAgICBlbHNlIHJpbmcgPSAzO1xuXG4gICAgICAgIHJvdy5wdXNoKHtcbiAgICAgICAgICBneCxcbiAgICAgICAgICBneSxcbiAgICAgICAgICByaW5nLFxuICAgICAgICAgIGRpc3RhbmNlOiBkaXN0LFxuICAgICAgICAgIGJ1aWxkaW5nOiBjaGViID09PSAwID8gJ21ldHJvcG9saXMnIDogJ25vbmUnLFxuICAgICAgICAgIGhhcnZlc3RQcm9ncmVzczogMCxcbiAgICAgICAgICBjaGlsbGVkOiBmYWxzZSxcbiAgICAgICAgICByYWlsTGlua2VkOiBmYWxzZSxcbiAgICAgICAgICBhY3RpdmVSYWlsOiBmYWxzZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLnRpbGVzLnB1c2gocm93KTtcbiAgICB9XG5cbiAgICAvLyBTdGFydGVyIFZvbiBUaHVuZW4gZmFybXMgc28gZGVsaXZlcmllcyBhcmUgaW1tZWRpYXRlbHkgYWxpdmVcbiAgICB0aGlzLnRpbGVzW0NFTlRFUl9ZXVtDRU5URVJfWCAtIDFdLmJ1aWxkaW5nID0gJ2RhaXJ5JztcbiAgICB0aGlzLnRpbGVzW0NFTlRFUl9ZXVtDRU5URVJfWCAtIDFdLmhhcnZlc3RQcm9ncmVzcyA9IDAuNjU7XG4gICAgdGhpcy50aWxlc1tDRU5URVJfWV1bQ0VOVEVSX1ggKyAzXS5idWlsZGluZyA9ICdncmFpbic7XG4gICAgdGhpcy50aWxlc1tDRU5URVJfWV1bQ0VOVEVSX1ggKyAzXS5oYXJ2ZXN0UHJvZ3Jlc3MgPSAwLjU1O1xuXG4gICAgdGhpcy5yZWNvbXB1dGVOZXR3b3JrcygpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNvbnRpbnVlRW5kbGVzcygpOiB2b2lkIHtcbiAgICB0aGlzLmVuZGxlc3NNb2RlID0gdHJ1ZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRUaWxlKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBUaWxlRGF0YSB8IG51bGwge1xuICAgIGlmIChneCA8IDAgfHwgZ3kgPCAwIHx8IGd4ID49IEdSSURfU0laRSB8fCBneSA+PSBHUklEX1NJWkUpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB0aGlzLnRpbGVzW2d5XVtneF07XG4gIH1cblxuICBwdWJsaWMgZ2V0Q2Fsb3JpZXNEZW1hbmQoKTogbnVtYmVyIHtcbiAgICAvLyBTY2FsZXMgc21vb3RobHkgZnJvbSAxMTUgYXQgTHYgMSB0byAzMjAgYXQgTHYgNStcbiAgICBjb25zdCBiYXNlID0gMTE1ICsgKHRoaXMubWV0cm9wb2xpc0xldmVsIC0gMSkgKiA1MjtcbiAgICByZXR1cm4gdGhpcy5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScgJiYgdGhpcy5zaG9jay50eXBlID09PSAnbWFya2V0X2Jvb20nXG4gICAgICA/IE1hdGgucm91bmQoYmFzZSAqIDEuMTUpXG4gICAgICA6IGJhc2U7XG4gIH1cblxuICBwdWJsaWMgZ2V0VmFyaWV0eVRhcmdldEZyZXNoUmF0aW8oKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScgJiYgdGhpcy5zaG9jay50eXBlID09PSAnbWFya2V0X2Jvb20nID8gMC40OCA6IDAuMzI7XG4gIH1cblxuICBwdWJsaWMgY2FuUGxhY2UoZ3g6IG51bWJlciwgZ3k6IG51bWJlciwgdG9vbDogVG9vbFR5cGUpOiB7IG9rOiBib29sZWFuOyByZWFzb246IHN0cmluZyB9IHtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5nZXRUaWxlKGd4LCBneSk7XG4gICAgaWYgKCF0aWxlKSByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogJ091dCBvZiBib3VuZHMnIH07XG4gICAgaWYgKHRpbGUuYnVpbGRpbmcgPT09ICdtZXRyb3BvbGlzJykgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdNZXRyb3BvbGlzIEh1YiBjYW5ub3QgYmUgYWx0ZXJlZCcgfTtcblxuICAgIGlmICh0b29sID09PSAnY2xlYXInKSB7XG4gICAgICBpZiAodGlsZS5idWlsZGluZyA9PT0gJ25vbmUnKSByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogJ1RpbGUgaXMgYWxyZWFkeSBlbXB0eScgfTtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCByZWFzb246ICdEZW1vbGlzaCBmb3IgNTAlIHJlZnVuZCcgfTtcbiAgICB9XG5cbiAgICBjb25zdCBjZmcgPSBCVUlMRElOR19DT05GSUdbdG9vbF07XG4gICAgaWYgKHRpbGUuYnVpbGRpbmcgIT09ICdub25lJykge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdDbGVhciBleGlzdGluZyBzdHJ1Y3R1cmUgZmlyc3QnIH07XG4gICAgfVxuICAgIGlmICh0aGlzLmJ1ZGdldCA8IGNmZy5jb3N0KSB7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogYE5lZWQgJCR7Y2ZnLmNvc3R9IChoYXZlICQke01hdGguZmxvb3IodGhpcy5idWRnZXQpfSlgIH07XG4gICAgfVxuICAgIHJldHVybiB7IG9rOiB0cnVlLCByZWFzb246IGBCdWlsZCAke2NmZy5sYWJlbH0gKCQke2NmZy5jb3N0fSlgIH07XG4gIH1cblxuICBwdWJsaWMgcGxhY2VUb29sKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHRvb2w6IFRvb2xUeXBlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjaGVjayA9IHRoaXMuY2FuUGxhY2UoZ3gsIGd5LCB0b29sKTtcbiAgICBpZiAoIWNoZWNrLm9rKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCB0aWxlID0gdGhpcy50aWxlc1tneV1bZ3hdO1xuICAgIGlmICh0b29sID09PSAnY2xlYXInKSB7XG4gICAgICBpZiAodGlsZS5idWlsZGluZyAhPT0gJ25vbmUnICYmIHRpbGUuYnVpbGRpbmcgIT09ICdtZXRyb3BvbGlzJykge1xuICAgICAgICBjb25zdCByZWZ1bmQgPSBNYXRoLnJvdW5kKEJVSUxESU5HX0NPTkZJR1t0aWxlLmJ1aWxkaW5nXS5jb3N0ICogMC41KTtcbiAgICAgICAgdGhpcy5idWRnZXQgKz0gcmVmdW5kO1xuICAgICAgICB0aWxlLmJ1aWxkaW5nID0gJ25vbmUnO1xuICAgICAgICB0aWxlLmhhcnZlc3RQcm9ncmVzcyA9IDA7XG4gICAgICAgIHRoaXMucmVjb21wdXRlTmV0d29ya3MoKTtcbiAgICAgICAgdGhpcy5lbWl0KCd0aWxlVXBkYXRlZCcsIHRpbGUpO1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICB0aGlzLmFkZFBvcHVwKGd4LCBneSwgYCskJHtyZWZ1bmR9YCwgJ0NsZWFyZWQnLCAnIzVkNGEzNicpO1xuICAgICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGNmZyA9IEJVSUxESU5HX0NPTkZJR1t0b29sXTtcbiAgICB0aGlzLmJ1ZGdldCAtPSBjZmcuY29zdDtcbiAgICB0aWxlLmJ1aWxkaW5nID0gdG9vbDtcbiAgICB0aWxlLmhhcnZlc3RQcm9ncmVzcyA9IDAuMjU7XG4gICAgdGhpcy5yZWNvbXB1dGVOZXR3b3JrcygpO1xuICAgIHRoaXMuZW1pdCgndGlsZVVwZGF0ZWQnLCB0aWxlKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdwbGFjZScpO1xuXG4gICAgLy8gV2FybiBwbGF5ZXIgaW1tZWRpYXRlbHkgaWYgcGxhY2luZyBwZXJpc2hhYmxlIGRhaXJ5IGluIG91dGVyIHJpbmcgd2l0aG91dCBjb2xkIGNoYWluXG4gICAgaWYgKHRvb2wgPT09ICdkYWlyeScgJiYgdGlsZS5yaW5nID09PSAzICYmICF0aWxlLmNoaWxsZWQgJiYgIXRpbGUucmFpbExpbmtlZCkge1xuICAgICAgdGhpcy5hZGRQb3B1cChneCwgZ3ksICdIaWdoIFNwb2lsYWdlIFJpc2shJywgJ0FkZCBDb2xkIEh1YiBvciBSYWlsJywgJyNiNTMwMmEnKTtcbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdyYWlsJyAmJiAhdGlsZS5hY3RpdmVSYWlsKSB7XG4gICAgICB0aGlzLmFkZFBvcHVwKGd4LCBneSwgJ1VubGlua2VkIFJhaWwnLCAnQ29ubmVjdCB0byBDaXR5JywgJyNjNzdkMWMnKTtcbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdjb2xkX2h1YicpIHtcbiAgICAgIHRoaXMuYWRkUG9wdXAoZ3gsIGd5LCAnQ29sZCBab25lIEFjdGl2ZScsICctNjUlIFNwb2lsYWdlJywgJyMyYTc4OWMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hZGRQb3B1cChneCwgZ3ksIGAtJCR7Y2ZnLmNvc3R9YCwgY2ZnLmxhYmVsLCAnIzRhNzg0NicpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTdWJzaWR5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5jcm9wU3Vic2lkeSA9ICF0aGlzLmNyb3BTdWJzaWR5O1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUxvY2FsQm9vc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmxvY2FsQm9vc3QgPSAhdGhpcy5sb2NhbEJvb3N0O1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVNwZWVkKCk6IHZvaWQge1xuICAgIHRoaXMuc3BlZWRNdWx0aXBsaWVyID0gdGhpcy5zcGVlZE11bHRpcGxpZXIgPT09IDEgPyAyIDogMTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTaG9ja05vdyh0eXBlOiBFeGNsdWRlPFNob2NrVHlwZSwgJ25vbmUnPik6IHZvaWQge1xuICAgIHRoaXMuc2hvY2sgPSB7XG4gICAgICBwaGFzZTogJ2FjdGl2ZScsXG4gICAgICB0eXBlLFxuICAgICAgdGltZXI6IDIwLFxuICAgICAgZHVyYXRpb246IDIwLFxuICAgIH07XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnc2hvY2snKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgcmVjb21wdXRlTmV0d29ya3MoKTogdm9pZCB7XG4gICAgLy8gMS4gUmVzZXQgZmxhZ3NcbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLnRpbGVzW2d5XVtneF07XG4gICAgICAgIHQuY2hpbGxlZCA9IGZhbHNlO1xuICAgICAgICB0LmFjdGl2ZVJhaWwgPSBmYWxzZTtcbiAgICAgICAgdC5yYWlsTGlua2VkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ29sZC1TdG9yYWdlIEh1YiBjaGlsbCBhdXJhIChDaGVieXNoZXYgcmFkaXVzIDEgLT4gOCBzdXJyb3VuZGluZyB0aWxlcylcbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGlmICh0aGlzLnRpbGVzW2d5XVtneF0uYnVpbGRpbmcgPT09ICdjb2xkX2h1YicpIHtcbiAgICAgICAgICBmb3IgKGxldCBkeSA9IC0xOyBkeSA8PSAxOyBkeSsrKSB7XG4gICAgICAgICAgICBmb3IgKGxldCBkeCA9IC0xOyBkeCA8PSAxOyBkeCsrKSB7XG4gICAgICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5nZXRUaWxlKGd4ICsgZHgsIGd5ICsgZHkpO1xuICAgICAgICAgICAgICBpZiAobmIpIG5iLmNoaWxsZWQgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEJGUyBmcm9tIE1ldHJvcG9saXMgKDQsNCkgdGhyb3VnaCBvcnRob2dvbmFsIHJhaWwgdGlsZXMgdG8gbWFyayBhY3RpdmVSYWlsXG4gICAgY29uc3QgcXVldWU6IFBvaW50MkRbXSA9IFt7IGd4OiBDRU5URVJfWCwgZ3k6IENFTlRFUl9ZIH1dO1xuICAgIGNvbnN0IHZpc2l0ZWQgPSBuZXcgU2V0PHN0cmluZz4oW2Ake0NFTlRFUl9YfSwke0NFTlRFUl9ZfWBdKTtcbiAgICBjb25zdCBkaXJzID0gW1xuICAgICAgWzEsIDBdLFxuICAgICAgWy0xLCAwXSxcbiAgICAgIFswLCAxXSxcbiAgICAgIFswLCAtMV0sXG4gICAgXTtcblxuICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjdXJyID0gcXVldWUuc2hpZnQoKSE7XG4gICAgICBmb3IgKGNvbnN0IFtkeCwgZHldIG9mIGRpcnMpIHtcbiAgICAgICAgY29uc3QgbnggPSBjdXJyLmd4ICsgZHg7XG4gICAgICAgIGNvbnN0IG55ID0gY3Vyci5neSArIGR5O1xuICAgICAgICBjb25zdCBrZXkgPSBgJHtueH0sJHtueX1gO1xuICAgICAgICBpZiAodmlzaXRlZC5oYXMoa2V5KSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IG5iID0gdGhpcy5nZXRUaWxlKG54LCBueSk7XG4gICAgICAgIGlmIChuYiAmJiBuYi5idWlsZGluZyA9PT0gJ3JhaWwnKSB7XG4gICAgICAgICAgdmlzaXRlZC5hZGQoa2V5KTtcbiAgICAgICAgICBuYi5hY3RpdmVSYWlsID0gdHJ1ZTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKHsgZ3g6IG54LCBneTogbnkgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBGYXJtcyBvcnRob2dvbmFsbHkgYWRqYWNlbnQgdG8gYW4gYWN0aXZlUmFpbCB0aWxlIGJlY29tZSByYWlsTGlua2VkXG4gICAgZm9yIChsZXQgZ3kgPSAwOyBneSA8IEdSSURfU0laRTsgZ3krKykge1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfU0laRTsgZ3grKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy50aWxlc1tneV1bZ3hdO1xuICAgICAgICBpZiAodC5idWlsZGluZyA9PT0gJ2RhaXJ5JyB8fCB0LmJ1aWxkaW5nID09PSAnZ3JhaW4nKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBkaXJzKSB7XG4gICAgICAgICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0VGlsZShneCArIGR4LCBneSArIGR5KTtcbiAgICAgICAgICAgIGlmIChuYiAmJiBuYi5hY3RpdmVSYWlsKSB7XG4gICAgICAgICAgICAgIHQucmFpbExpbmtlZCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBlc3RpbWF0ZUZyZXNobmVzcyhneDogbnVtYmVyLCBneTogbnVtYmVyLCBjYXJnbzogJ2RhaXJ5JyB8ICdncmFpbicpOiB7IGZyZXNobmVzczogbnVtYmVyOyBtb2RlOiAndHJ1Y2snIHwgJ3JhaWwnOyBjaGlsbGVkOiBib29sZWFuIH0ge1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdldFRpbGUoZ3gsIGd5KTtcbiAgICBpZiAoIXRpbGUpIHJldHVybiB7IGZyZXNobmVzczogMTAwLCBtb2RlOiAndHJ1Y2snLCBjaGlsbGVkOiBmYWxzZSB9O1xuXG4gICAgLy8gQ2hlY2sgaWYgdGlsZSB3b3VsZCBiZSBjaGlsbGVkIG9yIHJhaWwtbGlua2VkXG4gICAgbGV0IGNoaWxsZWQgPSB0aWxlLmNoaWxsZWQ7XG4gICAgbGV0IHJhaWxMaW5rZWQgPSB0aWxlLnJhaWxMaW5rZWQ7XG4gICAgZm9yIChsZXQgZHkgPSAtMTsgZHkgPD0gMTsgZHkrKykge1xuICAgICAgZm9yIChsZXQgZHggPSAtMTsgZHggPD0gMTsgZHgrKykge1xuICAgICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0VGlsZShneCArIGR4LCBneSArIGR5KTtcbiAgICAgICAgaWYgKG5iPy5idWlsZGluZyA9PT0gJ2NvbGRfaHViJykgY2hpbGxlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgW2R4LCBkeV0gb2YgW1sxLCAwXSwgWy0xLCAwXSwgWzAsIDFdLCBbMCwgLTFdXSkge1xuICAgICAgY29uc3QgbmIgPSB0aGlzLmdldFRpbGUoZ3ggKyBkeCwgZ3kgKyBkeSk7XG4gICAgICBpZiAobmI/LmFjdGl2ZVJhaWwpIHJhaWxMaW5rZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IG1vZGU6ICd0cnVjaycgfCAncmFpbCcgPSByYWlsTGlua2VkID8gJ3JhaWwnIDogJ3RydWNrJztcbiAgICBjb25zdCBwYXRoID0gdGhpcy5idWlsZFBhdGhUb0NpdHkoZ3gsIGd5LCBtb2RlID09PSAncmFpbCcpO1xuICAgIGNvbnN0IHBhdGhMZW4gPSB0aGlzLm1lYXN1cmVQYXRoTGVuZ3RoKHBhdGgpO1xuICAgIGNvbnN0IHNwZWVkID0gdGhpcy5nZXRWZWhpY2xlU3BlZWQobW9kZSwgdGlsZS5yaW5nKTtcbiAgICBjb25zdCB0cmFuc2l0U2VjID0gcGF0aExlbiAvIE1hdGgubWF4KDAuMiwgc3BlZWQpO1xuICAgIGNvbnN0IHNwb2lsUmF0ZSA9IHRoaXMuZ2V0U3BvaWxSYXRlKGNhcmdvLCBtb2RlLCBjaGlsbGVkKTtcbiAgICBjb25zdCBmcmVzaG5lc3MgPSBNYXRoLm1heCg1LCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoMTAwIC0gdHJhbnNpdFNlYyAqIHNwb2lsUmF0ZSkpKTtcbiAgICByZXR1cm4geyBmcmVzaG5lc3MsIG1vZGUsIGNoaWxsZWQgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0VmVoaWNsZVNwZWVkKG1vZGU6ICd0cnVjaycgfCAncmFpbCcsIG9yaWdpblJpbmc6IFJpbmdUaWVyKTogbnVtYmVyIHtcbiAgICBpZiAobW9kZSA9PT0gJ3JhaWwnKSByZXR1cm4gMi40NTtcbiAgICBsZXQgc3BlZWQgPSAwLjkyO1xuICAgIGlmICh0aGlzLnNob2NrLnBoYXNlID09PSAnYWN0aXZlJyAmJiB0aGlzLnNob2NrLnR5cGUgPT09ICdmdWVsX3NwaWtlJykge1xuICAgICAgc3BlZWQgKj0gdGhpcy5sb2NhbEJvb3N0ID8gMC45IDogMC43NDtcbiAgICB9IGVsc2UgaWYgKHRoaXMubG9jYWxCb29zdCAmJiBvcmlnaW5SaW5nIDw9IDIpIHtcbiAgICAgIHNwZWVkICo9IDEuMTg7XG4gICAgfVxuICAgIHJldHVybiBzcGVlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3BvaWxSYXRlKGNhcmdvOiAnZGFpcnknIHwgJ2dyYWluJywgbW9kZTogJ3RydWNrJyB8ICdyYWlsJywgY2hpbGxlZDogYm9vbGVhbik6IG51bWJlciB7XG4gICAgbGV0IHJhdGUgPSBCVUlMRElOR19DT05GSUdbY2FyZ29dLnNwb2lsUGVyU2VjO1xuICAgIGlmIChtb2RlID09PSAncmFpbCcpIHtcbiAgICAgIHJhdGUgKj0gMC4yOyAvLyBSZWZyaWdlcmF0ZWQgcmFpbGNhciBzbGFzaGVzIHNwb2lsYWdlIGJ5IDgwJVxuICAgIH0gZWxzZSBpZiAoY2hpbGxlZCkge1xuICAgICAgcmF0ZSAqPSAwLjM1OyAvLyBDb2xkLVN0b3JhZ2UgSHViIHNsYXNoZXMgc3BvaWxhZ2UgYnkgNjUlXG4gICAgfVxuICAgIHJldHVybiByYXRlO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFBhdGhUb0NpdHkoc3RhcnRHeDogbnVtYmVyLCBzdGFydEd5OiBudW1iZXIsIHVzZVJhaWw6IGJvb2xlYW4pOiBQb2ludDJEW10ge1xuICAgIGlmICh1c2VSYWlsKSB7XG4gICAgICAvLyBGaW5kIHNob3J0ZXN0IHBhdGggdGhyb3VnaCBhY3RpdmVSYWlsIHRpbGVzIHRvIE1ldHJvcG9saXMgKDQsNClcbiAgICAgIGNvbnN0IHN0YXJ0S2V5ID0gYCR7c3RhcnRHeH0sJHtzdGFydEd5fWA7XG4gICAgICBjb25zdCBxdWV1ZTogUG9pbnQyRFtdID0gW3sgZ3g6IHN0YXJ0R3gsIGd5OiBzdGFydEd5IH1dO1xuICAgICAgY29uc3QgcGFyZW50ID0gbmV3IE1hcDxzdHJpbmcsIFBvaW50MkQgfCBudWxsPihbW3N0YXJ0S2V5LCBudWxsXV0pO1xuICAgICAgY29uc3QgZGlycyA9IFtbMSwgMF0sIFstMSwgMF0sIFswLCAxXSwgWzAsIC0xXV07XG4gICAgICBsZXQgZm91bmQgPSBmYWxzZTtcblxuICAgICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgY3VyciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgICBpZiAoY3Vyci5neCA9PT0gQ0VOVEVSX1ggJiYgY3Vyci5neSA9PT0gQ0VOVEVSX1kpIHtcbiAgICAgICAgICBmb3VuZCA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBkaXJzKSB7XG4gICAgICAgICAgY29uc3QgbnggPSBjdXJyLmd4ICsgZHg7XG4gICAgICAgICAgY29uc3QgbnkgPSBjdXJyLmd5ICsgZHk7XG4gICAgICAgICAgY29uc3Qga2V5ID0gYCR7bnh9LCR7bnl9YDtcbiAgICAgICAgICBpZiAocGFyZW50LmhhcyhrZXkpKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBuYiA9IHRoaXMuZ2V0VGlsZShueCwgbnkpO1xuICAgICAgICAgIGlmIChuYiAmJiAobmIuYWN0aXZlUmFpbCB8fCBuYi5idWlsZGluZyA9PT0gJ21ldHJvcG9saXMnKSkge1xuICAgICAgICAgICAgcGFyZW50LnNldChrZXksIGN1cnIpO1xuICAgICAgICAgICAgcXVldWUucHVzaCh7IGd4OiBueCwgZ3k6IG55IH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoZm91bmQpIHtcbiAgICAgICAgY29uc3QgcGF0aDogUG9pbnQyRFtdID0gW107XG4gICAgICAgIGxldCBjdXI6IFBvaW50MkQgfCBudWxsID0geyBneDogQ0VOVEVSX1gsIGd5OiBDRU5URVJfWSB9O1xuICAgICAgICB3aGlsZSAoY3VyKSB7XG4gICAgICAgICAgcGF0aC5wdXNoKGN1cik7XG4gICAgICAgICAgY3VyID0gcGFyZW50LmdldChgJHtjdXIuZ3h9LCR7Y3VyLmd5fWApID8/IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgcGF0aC5yZXZlcnNlKCk7XG4gICAgICAgIHJldHVybiBwYXRoO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRydWNrIHJvdXRlOiBkaXJlY3QgbGluZSB0byBNZXRyb3BvbGlzIHdpdGggYSBnZW50bGUgZWxib3cgaWYgb2ZmLWF4aXNcbiAgICBpZiAoc3RhcnRHeCA9PT0gQ0VOVEVSX1ggfHwgc3RhcnRHeSA9PT0gQ0VOVEVSX1kpIHtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHsgZ3g6IHN0YXJ0R3gsIGd5OiBzdGFydEd5IH0sXG4gICAgICAgIHsgZ3g6IENFTlRFUl9YLCBneTogQ0VOVEVSX1kgfSxcbiAgICAgIF07XG4gICAgfVxuICAgIHJldHVybiBbXG4gICAgICB7IGd4OiBzdGFydEd4LCBneTogc3RhcnRHeSB9LFxuICAgICAgeyBneDogQ0VOVEVSX1gsIGd5OiBzdGFydEd5IH0sXG4gICAgICB7IGd4OiBDRU5URVJfWCwgZ3k6IENFTlRFUl9ZIH0sXG4gICAgXTtcbiAgfVxuXG4gIHByaXZhdGUgbWVhc3VyZVBhdGhMZW5ndGgocGF0aDogUG9pbnQyRFtdKTogbnVtYmVyIHtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcGF0aC5sZW5ndGg7IGkrKykge1xuICAgICAgdG90YWwgKz0gTWF0aC5oeXBvdChwYXRoW2ldLmd4IC0gcGF0aFtpIC0gMV0uZ3gsIHBhdGhbaV0uZ3kgLSBwYXRoW2kgLSAxXS5neSk7XG4gICAgfVxuICAgIHJldHVybiBNYXRoLm1heCgwLjUsIHRvdGFsKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJhd0R0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgocmF3RHRTZWNvbmRzLCAwKSwgMC4xKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5JykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBhdXNlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBPbiB0aXRsZSBzY3JlZW4sIHJ1biBnZW50bGUgbGl2ZSBkZW1vIG9mIHRydWNrcyB3aXRob3V0IGRyYWluaW5nIGZvb2Qgc2VjdXJpdHlcbiAgICBjb25zdCBkdCA9IGNsYW1wZWREdCAqICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDAuNzUgOiB0aGlzLnNwZWVkTXVsdGlwbGllcik7XG5cbiAgICAvLyAxLiBBZHZhbmNlIGZhcm0gaGFydmVzdHNcbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW2d5XVtneF07XG4gICAgICAgIGlmICh0aWxlLmJ1aWxkaW5nICE9PSAnZGFpcnknICYmIHRpbGUuYnVpbGRpbmcgIT09ICdncmFpbicpIGNvbnRpbnVlO1xuXG4gICAgICAgIGNvbnN0IGNmZyA9IEJVSUxESU5HX0NPTkZJR1t0aWxlLmJ1aWxkaW5nXTtcbiAgICAgICAgbGV0IHJhdGVNdWx0ID0gMS4wO1xuXG4gICAgICAgIC8vIFJlZ2lvbmFsIERyb3VnaHQgaGl0cyBPdXRlciBSaW5nIGdyYWluIGZhcm1zIGhhcmQgdW5sZXNzIHN1YnNpZGl6ZWRcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICAgICB0aGlzLnNob2NrLnBoYXNlID09PSAnYWN0aXZlJyAmJlxuICAgICAgICAgIHRoaXMuc2hvY2sudHlwZSA9PT0gJ2Ryb3VnaHQnICYmXG4gICAgICAgICAgdGlsZS5idWlsZGluZyA9PT0gJ2dyYWluJyAmJlxuICAgICAgICAgIHRpbGUucmluZyA9PT0gM1xuICAgICAgICApIHtcbiAgICAgICAgICByYXRlTXVsdCAqPSB0aGlzLmNyb3BTdWJzaWR5ID8gMC44IDogMC4zNTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmNyb3BTdWJzaWR5ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICByYXRlTXVsdCAqPSAxLjI1O1xuICAgICAgICB9XG5cbiAgICAgICAgdGlsZS5oYXJ2ZXN0UHJvZ3Jlc3MgKz0gKGR0IC8gY2ZnLmhhcnZlc3RTZWNvbmRzKSAqIHJhdGVNdWx0O1xuICAgICAgICBpZiAodGlsZS5oYXJ2ZXN0UHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICAgIHRpbGUuaGFydmVzdFByb2dyZXNzIC09IDE7XG4gICAgICAgICAgdGhpcy5kaXNwYXRjaFNoaXBtZW50KHRpbGUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQWR2YW5jZSBhY3RpdmUgc2hpcG1lbnRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hpcG1lbnRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zaGlwbWVudHNbaV07XG4gICAgICBzLmZyZXNobmVzcyA9IE1hdGgubWF4KDUsIHMuZnJlc2huZXNzIC0gcy5zcG9pbFJhdGVQZXJTZWMgKiBkdCk7XG5cbiAgICAgIGxldCByZW1haW5pbmdEaXN0ID0gcy5zcGVlZFRpbGVzUGVyU2VjICogZHQ7XG4gICAgICB3aGlsZSAocmVtYWluaW5nRGlzdCA+IDAgJiYgcy5zZWdtZW50SW5kZXggPCBzLnBhdGgubGVuZ3RoIC0gMSkge1xuICAgICAgICBjb25zdCBhID0gcy5wYXRoW3Muc2VnbWVudEluZGV4XTtcbiAgICAgICAgY29uc3QgYiA9IHMucGF0aFtzLnNlZ21lbnRJbmRleCArIDFdO1xuICAgICAgICBjb25zdCBzZWdMZW4gPSBNYXRoLm1heCgwLjAwMSwgTWF0aC5oeXBvdChiLmd4IC0gYS5neCwgYi5neSAtIGEuZ3kpKTtcbiAgICAgICAgY29uc3QgZGlzdExlZnRJblNlZyA9ICgxIC0gcy5zZWdtZW50VCkgKiBzZWdMZW47XG5cbiAgICAgICAgaWYgKHJlbWFpbmluZ0Rpc3QgPj0gZGlzdExlZnRJblNlZykge1xuICAgICAgICAgIHJlbWFpbmluZ0Rpc3QgLT0gZGlzdExlZnRJblNlZztcbiAgICAgICAgICBzLnNlZ21lbnRJbmRleCsrO1xuICAgICAgICAgIHMuc2VnbWVudFQgPSAwO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHMuc2VnbWVudFQgKz0gcmVtYWluaW5nRGlzdCAvIHNlZ0xlbjtcbiAgICAgICAgICByZW1haW5pbmdEaXN0ID0gMDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocy5zZWdtZW50SW5kZXggPj0gcy5wYXRoLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5hcnJpdmVTaGlwbWVudChzKTtcbiAgICAgICAgdGhpcy5zaGlwbWVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgYSA9IHMucGF0aFtzLnNlZ21lbnRJbmRleF07XG4gICAgICAgIGNvbnN0IGIgPSBzLnBhdGhbcy5zZWdtZW50SW5kZXggKyAxXTtcbiAgICAgICAgcy5neCA9IGEuZ3ggKyAoYi5neCAtIGEuZ3gpICogcy5zZWdtZW50VDtcbiAgICAgICAgcy5neSA9IGEuZ3kgKyAoYi5neSAtIGEuZ3kpICogcy5zZWdtZW50VDtcbiAgICAgICAgcy5hbmdsZSA9IE1hdGguYXRhbjIoYi5neSAtIGEuZ3ksIGIuZ3ggLSBhLmd4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBBZHZhbmNlIHBvcHVwc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBvcHVwcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5wb3B1cHNbaV0udHRsIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnBvcHVwc1tpXS50dGwgPD0gMCkge1xuICAgICAgICB0aGlzLnBvcHVwcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIDQuIEFkdmFuY2UgU2hvY2sgc2NoZWR1bGVyXG4gICAgdGhpcy5zaG9jay50aW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zaG9jay50aW1lciA8PSAwKSB7XG4gICAgICBpZiAodGhpcy5zaG9jay5waGFzZSA9PT0gJ2NhbG0nKSB7XG4gICAgICAgIGNvbnN0IG5leHRUeXBlID0gU0hPQ0tfT1JERVJbdGhpcy5uZXh0U2hvY2tJbmRleCAlIFNIT0NLX09SREVSLmxlbmd0aF07XG4gICAgICAgIHRoaXMubmV4dFNob2NrSW5kZXgrKztcbiAgICAgICAgdGhpcy5zaG9jayA9IHsgcGhhc2U6ICd3YXJuaW5nJywgdHlwZTogbmV4dFR5cGUsIHRpbWVyOiA1LCBkdXJhdGlvbjogNSB9O1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdzaG9jaycpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNob2NrLnBoYXNlID09PSAnd2FybmluZycpIHtcbiAgICAgICAgdGhpcy5zaG9jayA9IHsgcGhhc2U6ICdhY3RpdmUnLCB0eXBlOiB0aGlzLnNob2NrLnR5cGUsIHRpbWVyOiAyMCwgZHVyYXRpb246IDIwIH07XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Nob2NrJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNob2NrID0geyBwaGFzZTogJ2NhbG0nLCB0eXBlOiAnbm9uZScsIHRpbWVyOiAyMiwgZHVyYXRpb246IDIyIH07XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuXG4gICAgLy8gNS4gQWR2YW5jZSBFY29ub21pYyAmIEZvb2QgU2VjdXJpdHkgQ3ljbGVcbiAgICB0aGlzLmN5Y2xlVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMuY3ljbGVUaW1lciA+PSBDWUNMRV9TRUNPTkRTKSB7XG4gICAgICB0aGlzLmN5Y2xlVGltZXIgLT0gQ1lDTEVfU0VDT05EUztcbiAgICAgIHRoaXMuc2V0dGxlQ3ljbGUoKTtcbiAgICB9XG5cbiAgICAvLyA2LiBUaHJvdHRsZWQgVUkgc3RhdGUgc3luYyAofjUgSHopXG4gICAgdGhpcy5lbWl0QWNjdW0gKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmVtaXRBY2N1bSA+PSAwLjIpIHtcbiAgICAgIHRoaXMuZW1pdEFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRpc3BhdGNoU2hpcG1lbnQodGlsZTogVGlsZURhdGEpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJnbyA9IHRpbGUuYnVpbGRpbmcgYXMgJ2RhaXJ5JyB8ICdncmFpbic7XG4gICAgY29uc3QgY2ZnID0gQlVJTERJTkdfQ09ORklHW2NhcmdvXTtcbiAgICBjb25zdCBtb2RlOiAndHJ1Y2snIHwgJ3JhaWwnID0gdGlsZS5yYWlsTGlua2VkID8gJ3JhaWwnIDogJ3RydWNrJztcbiAgICBjb25zdCBwYXRoID0gdGhpcy5idWlsZFBhdGhUb0NpdHkodGlsZS5neCwgdGlsZS5neSwgbW9kZSA9PT0gJ3JhaWwnKTtcbiAgICBjb25zdCBzcGVlZCA9IHRoaXMuZ2V0VmVoaWNsZVNwZWVkKG1vZGUsIHRpbGUucmluZyk7XG4gICAgY29uc3Qgc3BvaWxSYXRlID0gdGhpcy5nZXRTcG9pbFJhdGUoY2FyZ28sIG1vZGUsIHRpbGUuY2hpbGxlZCk7XG5cbiAgICBsZXQgdHJhbnNwb3J0Q29zdCA9IG1vZGUgPT09ICdyYWlsJyA/IDIgOiBNYXRoLnJvdW5kKHRpbGUuZGlzdGFuY2UgKiAyLjUpO1xuICAgIGlmIChtb2RlID09PSAndHJ1Y2snICYmIHRoaXMuc2hvY2sucGhhc2UgPT09ICdhY3RpdmUnICYmIHRoaXMuc2hvY2sudHlwZSA9PT0gJ2Z1ZWxfc3Bpa2UnKSB7XG4gICAgICB0cmFuc3BvcnRDb3N0ID0gTWF0aC5yb3VuZCh0cmFuc3BvcnRDb3N0ICogKHRoaXMubG9jYWxCb29zdCA/IDEuMTUgOiAyLjEpKTtcbiAgICB9XG5cbiAgICBjb25zdCBzaGlwbWVudDogU2hpcG1lbnQgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0U2hpcG1lbnRJZCsrLFxuICAgICAgY2FyZ28sXG4gICAgICBtb2RlLFxuICAgICAgY2hpbGxlZDogdGlsZS5jaGlsbGVkIHx8IG1vZGUgPT09ICdyYWlsJyxcbiAgICAgIHBhdGgsXG4gICAgICBzZWdtZW50SW5kZXg6IDAsXG4gICAgICBzZWdtZW50VDogMCxcbiAgICAgIGd4OiB0aWxlLmd4LFxuICAgICAgZ3k6IHRpbGUuZ3ksXG4gICAgICBhbmdsZTogTWF0aC5hdGFuMihwYXRoWzFdLmd5IC0gcGF0aFswXS5neSwgcGF0aFsxXS5neCAtIHBhdGhbMF0uZ3gpLFxuICAgICAgZnJlc2huZXNzOiAxMDAsXG4gICAgICBzcG9pbFJhdGVQZXJTZWM6IHNwb2lsUmF0ZSxcbiAgICAgIHNwZWVkVGlsZXNQZXJTZWM6IHNwZWVkLFxuICAgICAgYmFzZUNhbG9yaWVzOiBjZmcuYmFzZUNhbG9yaWVzLFxuICAgICAgYmFzZVZhbHVlOiBjZmcuYmFzZVZhbHVlLFxuICAgICAgdHJhbnNwb3J0Q29zdCxcbiAgICB9O1xuXG4gICAgdGhpcy5zaGlwbWVudHMucHVzaChzaGlwbWVudCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2Rpc3BhdGNoJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcnJpdmVTaGlwbWVudChzOiBTaGlwbWVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBmcmVzaFJhdGlvID0gcy5mcmVzaG5lc3MgLyAxMDA7XG4gICAgY29uc3QgZGVsaXZlcmVkQ2FsID0gTWF0aC5tYXgoNCwgTWF0aC5yb3VuZChzLmJhc2VDYWxvcmllcyAqIGZyZXNoUmF0aW8pKTtcbiAgICBsZXQgZ3Jvc3NWYWx1ZSA9IE1hdGgucm91bmQocy5iYXNlVmFsdWUgKiBmcmVzaFJhdGlvKTtcbiAgICBpZiAodGhpcy5zaG9jay5waGFzZSA9PT0gJ2FjdGl2ZScgJiYgdGhpcy5zaG9jay50eXBlID09PSAnbWFya2V0X2Jvb20nICYmIHMuZnJlc2huZXNzID49IDc1KSB7XG4gICAgICBncm9zc1ZhbHVlID0gTWF0aC5yb3VuZChncm9zc1ZhbHVlICogMS4zNSk7XG4gICAgfVxuICAgIGNvbnN0IG5ldFByb2ZpdCA9IGdyb3NzVmFsdWUgLSBzLnRyYW5zcG9ydENvc3Q7XG5cbiAgICB0aGlzLmJ1ZGdldCArPSBuZXRQcm9maXQ7XG4gICAgdGhpcy5jYWxvcmllc0RlbGl2ZXJlZCArPSBkZWxpdmVyZWRDYWw7XG4gICAgaWYgKHMuY2FyZ28gPT09ICdkYWlyeScpIHRoaXMuZnJlc2hEZWxpdmVyZWQgKz0gZGVsaXZlcmVkQ2FsO1xuICAgIGVsc2UgdGhpcy5ncmFpbkRlbGl2ZXJlZCArPSBkZWxpdmVyZWRDYWw7XG5cbiAgICB0aGlzLnRvdGFsRnJlc2huZXNzU3VtICs9IHMuZnJlc2huZXNzO1xuICAgIHRoaXMuZGVsaXZlcmllc0NvdW50Kys7XG4gICAgdGhpcy5zY29yZSArPSBNYXRoLnJvdW5kKGRlbGl2ZXJlZENhbCAqICgwLjUgKyBmcmVzaFJhdGlvICogMC44KSAqIHRoaXMubWV0cm9wb2xpc0xldmVsKTtcblxuICAgIGlmIChzLmZyZXNobmVzcyA8IDU1KSB7XG4gICAgICB0aGlzLnNwb2lsYWdlQ291bnQrKztcbiAgICAgIGNvbnN0IHNwb2lsZWRQY3QgPSBNYXRoLnJvdW5kKDEwMCAtIHMuZnJlc2huZXNzKTtcbiAgICAgIHRoaXMuYWRkUG9wdXAoQ0VOVEVSX1gsIENFTlRFUl9ZIC0gMC4zNSwgYCR7c3BvaWxlZFBjdH0lIFNwb2lsZWQhYCwgYCske2RlbGl2ZXJlZENhbH0gQ2FsYCwgJyNiNTMwMmEnKTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3Nwb2lsJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHNpZ24gPSBuZXRQcm9maXQgPj0gMCA/ICcrJyA6ICcnO1xuICAgICAgdGhpcy5hZGRQb3B1cChcbiAgICAgICAgQ0VOVEVSX1gsXG4gICAgICAgIENFTlRFUl9ZIC0gMC4zNSxcbiAgICAgICAgYCR7c2lnbn0kJHtuZXRQcm9maXR9IFx1MDBCNyArJHtkZWxpdmVyZWRDYWx9IENhbGAsXG4gICAgICAgIGAke01hdGgucm91bmQocy5mcmVzaG5lc3MpfSUgRnJlc2hgLFxuICAgICAgICBzLmNoaWxsZWQgPyAnIzJhNzg5YycgOiAnIzRhNzg0NicsXG4gICAgICApO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnaGFydmVzdCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0dGxlQ3ljbGUoKTogdm9pZCB7XG4gICAgY29uc3QgeyByZW50LCBlbmVyZ3ksIHBvbGljeUNvc3QgfSA9IHRoaXMuY29tcHV0ZUN5Y2xlQ29zdHMoKTtcbiAgICBjb25zdCB0b3RhbFVwa2VlcCA9IHJlbnQgKyBlbmVyZ3kgKyBwb2xpY3lDb3N0O1xuICAgIHRoaXMuYnVkZ2V0ID0gTWF0aC5tYXgoMCwgdGhpcy5idWRnZXQgLSB0b3RhbFVwa2VlcCk7XG5cbiAgICBjb25zdCBkZW1hbmQgPSB0aGlzLmdldENhbG9yaWVzRGVtYW5kKCk7XG4gICAgY29uc3QgY2FsUmF0aW8gPSBNYXRoLm1pbigxLjI1LCB0aGlzLmNhbG9yaWVzRGVsaXZlcmVkIC8gTWF0aC5tYXgoMSwgZGVtYW5kKSk7XG4gICAgY29uc3QgdG90YWxDYWwgPSBNYXRoLm1heCgxLCB0aGlzLmZyZXNoRGVsaXZlcmVkICsgdGhpcy5ncmFpbkRlbGl2ZXJlZCk7XG4gICAgY29uc3QgZnJlc2hTaGFyZSA9IHRoaXMuZnJlc2hEZWxpdmVyZWQgLyB0b3RhbENhbDtcbiAgICBjb25zdCBncmFpblNoYXJlID0gdGhpcy5ncmFpbkRlbGl2ZXJlZCAvIHRvdGFsQ2FsO1xuICAgIGNvbnN0IHRhcmdldEZyZXNoID0gdGhpcy5nZXRWYXJpZXR5VGFyZ2V0RnJlc2hSYXRpbygpO1xuXG4gICAgLy8gVmFyaWV0eSBib251cyB3aGVuIGNpdHkgcmVjZWl2ZXMgYm90aCBGcmVzaCBQcm9kdWNlIGFuZCBEdXJhYmxlIEdyYWluXG4gICAgY29uc3QgaGFzVmFyaWV0eSA9IGZyZXNoU2hhcmUgPj0gdGFyZ2V0RnJlc2ggKiAwLjc1ICYmIGdyYWluU2hhcmUgPj0gMC4yMjtcbiAgICBjb25zdCB2YXJpZXR5TW9kID0gaGFzVmFyaWV0eSA/IDEuMCA6IDAuNzg7XG4gICAgY29uc3QgZnVsZmlsbG1lbnQgPSBjYWxSYXRpbyAqIHZhcmlldHlNb2Q7XG5cbiAgICAvLyBDb2xkIGh1YnMgYWRkIHNsaWdodCBmb29kIHNlY3VyaXR5IGJ1ZmZlclxuICAgIGxldCBjb2xkSHViQ291bnQgPSAwO1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgaWYgKHRoaXMudGlsZXNbZ3ldW2d4XS5idWlsZGluZyA9PT0gJ2NvbGRfaHViJykgY29sZEh1YkNvdW50Kys7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGJ1ZmZlckJvbnVzID0gTWF0aC5taW4oNCwgY29sZEh1YkNvdW50ICogMS41KTtcblxuICAgIGlmIChmdWxmaWxsbWVudCA+PSAwLjkyKSB7XG4gICAgICBjb25zdCBzZWNHYWluID0gTWF0aC5yb3VuZCg2ICsgKGZ1bGZpbGxtZW50IC0gMC45MikgKiAxOCArIGJ1ZmZlckJvbnVzKTtcbiAgICAgIHRoaXMuZm9vZFNlY3VyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmZvb2RTZWN1cml0eSArIHNlY0dhaW4pO1xuICAgICAgdGhpcy5ncm93dGhQcm9ncmVzcyArPSBNYXRoLnJvdW5kKDM2ICsgKGZ1bGZpbGxtZW50IC0gMC45MikgKiA0NSk7XG4gICAgICB0aGlzLnNjb3JlICs9IDEyMCAqIHRoaXMubWV0cm9wb2xpc0xldmVsO1xuICAgICAgdGhpcy5hZGRQb3B1cChDRU5URVJfWCwgQ0VOVEVSX1kgKyAwLjQ1LCBgQ3ljbGUgJHt0aGlzLmN5Y2xlfSBNZXQhYCwgYFNlY3VyaXR5ICske3NlY0dhaW59JWAsICcjNGE3ODQ2Jyk7XG4gICAgfSBlbHNlIGlmIChmdWxmaWxsbWVudCA+PSAwLjY1KSB7XG4gICAgICBjb25zdCBzZWNEZWx0YSA9IE1hdGgucm91bmQoKGZ1bGZpbGxtZW50IC0gMC44NSkgKiAyOCArIGJ1ZmZlckJvbnVzICogMC41KTtcbiAgICAgIHRoaXMuZm9vZFNlY3VyaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmZvb2RTZWN1cml0eSArIHNlY0RlbHRhKSk7XG4gICAgICB0aGlzLmdyb3d0aFByb2dyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5ncm93dGhQcm9ncmVzcyArIDEwKTtcbiAgICAgIHRoaXMuYWRkUG9wdXAoQ0VOVEVSX1gsIENFTlRFUl9ZICsgMC40NSwgaGFzVmFyaWV0eSA/ICdUaWdodCBTdXBwbHknIDogJ0xvdyBEaWV0YXJ5IFZhcmlldHknLCBgUmVudC9FIC0kJHt0b3RhbFVwa2VlcH1gLCAnI2M3N2QxYycpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzZWNEcm9wID0gTWF0aC5tYXgoNywgTWF0aC5yb3VuZCgoMC44OCAtIGZ1bGZpbGxtZW50KSAqIDI2IC0gYnVmZmVyQm9udXMpKTtcbiAgICAgIHRoaXMuZm9vZFNlY3VyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5mb29kU2VjdXJpdHkgLSBzZWNEcm9wKTtcbiAgICAgIHRoaXMuYWRkUG9wdXAoQ0VOVEVSX1gsIENFTlRFUl9ZICsgMC40NSwgYEZvb2QgU2hvcnRhZ2UhYCwgYFNlY3VyaXR5IC0ke3NlY0Ryb3B9JWAsICcjYjUzMDJhJyk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdzcG9pbCcpO1xuICAgIH1cblxuICAgIC8vIExldmVsIHVwIE1ldHJvcG9saXMgaWYgZ3Jvd3RoIHJlYWNoZXMgMTAwXG4gICAgaWYgKHRoaXMuZ3Jvd3RoUHJvZ3Jlc3MgPj0gMTAwKSB7XG4gICAgICB0aGlzLmdyb3d0aFByb2dyZXNzIC09IDEwMDtcbiAgICAgIHRoaXMubWV0cm9wb2xpc0xldmVsKys7XG4gICAgICBjb25zdCBncmFudCA9IDc1ICsgdGhpcy5tZXRyb3BvbGlzTGV2ZWwgKiAyMDtcbiAgICAgIHRoaXMuYnVkZ2V0ICs9IGdyYW50O1xuICAgICAgdGhpcy5zY29yZSArPSA0MDAgKiB0aGlzLm1ldHJvcG9saXNMZXZlbDtcbiAgICAgIHRoaXMuYWRkUG9wdXAoQ0VOVEVSX1gsIENFTlRFUl9ZIC0gMC42LCBgTWV0cm9wb2xpcyBMdiAke3RoaXMubWV0cm9wb2xpc0xldmVsfSFgLCBgR3JhbnQgKyQke2dyYW50fWAsICcjYjg0YjJjJyk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdsZXZlbHVwJyk7XG5cbiAgICAgIGlmICh0aGlzLm1ldHJvcG9saXNMZXZlbCA+PSA1ICYmICF0aGlzLmVuZGxlc3NNb2RlKSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIEdhbWUgT3ZlclxuICAgIGlmICh0aGlzLmZvb2RTZWN1cml0eSA8PSAwKSB7XG4gICAgICB0aGlzLmZvb2RTZWN1cml0eSA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgfVxuXG4gICAgLy8gUmVzZXQgY3ljbGUgYWNjdW11bGF0b3JzXG4gICAgdGhpcy5jeWNsZSsrO1xuICAgIHRoaXMuY2Fsb3JpZXNEZWxpdmVyZWQgPSAwO1xuICAgIHRoaXMuZnJlc2hEZWxpdmVyZWQgPSAwO1xuICAgIHRoaXMuZ3JhaW5EZWxpdmVyZWQgPSAwO1xuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIGNvbXB1dGVDeWNsZUNvc3RzKCk6IHsgcmVudDogbnVtYmVyOyBlbmVyZ3k6IG51bWJlcjsgcG9saWN5Q29zdDogbnVtYmVyOyBlc3RJbmNvbWU6IG51bWJlciB9IHtcbiAgICBsZXQgcmVudCA9IDA7XG4gICAgbGV0IGVuZXJneSA9IDA7XG4gICAgbGV0IGVzdEluY29tZSA9IDA7XG5cbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9TSVpFOyBneSsrKSB7XG4gICAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9TSVpFOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLnRpbGVzW2d5XVtneF07XG4gICAgICAgIGlmICh0LmJ1aWxkaW5nID09PSAnbm9uZScgfHwgdC5idWlsZGluZyA9PT0gJ21ldHJvcG9saXMnKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgY2ZnID0gQlVJTERJTkdfQ09ORklHW3QuYnVpbGRpbmddO1xuICAgICAgICByZW50ICs9IFJJTkdfQ09ORklHW3QucmluZ10ucmVudDtcbiAgICAgICAgZW5lcmd5ICs9IGNmZy5lbmVyZ3lVcGtlZXA7XG5cbiAgICAgICAgaWYgKHQuYnVpbGRpbmcgPT09ICdkYWlyeScgfHwgdC5idWlsZGluZyA9PT0gJ2dyYWluJykge1xuICAgICAgICAgIGNvbnN0IGVzdCA9IHRoaXMuZXN0aW1hdGVGcmVzaG5lc3MoZ3gsIGd5LCB0LmJ1aWxkaW5nKTtcbiAgICAgICAgICBjb25zdCBjeWNsZXNQZXJTZWFzb24gPSBDWUNMRV9TRUNPTkRTIC8gY2ZnLmhhcnZlc3RTZWNvbmRzO1xuICAgICAgICAgIGNvbnN0IGdyb3NzID0gY2ZnLmJhc2VWYWx1ZSAqIChlc3QuZnJlc2huZXNzIC8gMTAwKTtcbiAgICAgICAgICBjb25zdCB0cmFuc3BvcnQgPSBlc3QubW9kZSA9PT0gJ3JhaWwnID8gMiA6IE1hdGgucm91bmQodC5kaXN0YW5jZSAqIDIuNSk7XG4gICAgICAgICAgZXN0SW5jb21lICs9IE1hdGgubWF4KDAsIChncm9zcyAtIHRyYW5zcG9ydCkgKiBjeWNsZXNQZXJTZWFzb24pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcG9saWN5Q29zdCA9ICh0aGlzLmNyb3BTdWJzaWR5ID8gMjAgOiAwKSArICh0aGlzLmxvY2FsQm9vc3QgPyAxNSA6IDApO1xuICAgIHJldHVybiB7IHJlbnQsIGVuZXJneSwgcG9saWN5Q29zdCwgZXN0SW5jb21lOiBNYXRoLnJvdW5kKGVzdEluY29tZSkgfTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkUG9wdXAoZ3g6IG51bWJlciwgZ3k6IG51bWJlciwgdGV4dDogc3RyaW5nLCBzdWJ0ZXh0OiBzdHJpbmcgfCB1bmRlZmluZWQsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBwb3B1cDogRGVsaXZlcnlQb3B1cCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRQb3B1cElkKyssXG4gICAgICBneCxcbiAgICAgIGd5LFxuICAgICAgdGV4dCxcbiAgICAgIHN1YnRleHQsXG4gICAgICBjb2xvcixcbiAgICAgIHR0bDogMS45LFxuICAgICAgbWF4VHRsOiAxLjksXG4gICAgfTtcbiAgICB0aGlzLnBvcHVwcy5wdXNoKHBvcHVwKTtcbiAgICBpZiAodGhpcy5wb3B1cHMubGVuZ3RoID4gMTQpIHtcbiAgICAgIHRoaXMucG9wdXBzLnNoaWZ0KCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgncG9wdXAnLCBwb3B1cCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogU2ltU25hcHNob3Qge1xuICAgIGNvbnN0IGNvc3RzID0gdGhpcy5jb21wdXRlQ3ljbGVDb3N0cygpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgYnVkZ2V0OiBNYXRoLnJvdW5kKHRoaXMuYnVkZ2V0KSxcbiAgICAgIGZvb2RTZWN1cml0eTogTWF0aC5yb3VuZCh0aGlzLmZvb2RTZWN1cml0eSksXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSxcbiAgICAgIGN5Y2xlOiB0aGlzLmN5Y2xlLFxuICAgICAgY3ljbGVQcm9ncmVzczogdGhpcy5jeWNsZVRpbWVyIC8gQ1lDTEVfU0VDT05EUyxcbiAgICAgIG1ldHJvcG9saXNMZXZlbDogdGhpcy5tZXRyb3BvbGlzTGV2ZWwsXG4gICAgICBncm93dGhQcm9ncmVzczogTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHRoaXMuZ3Jvd3RoUHJvZ3Jlc3MpKSxcbiAgICAgIGNhbG9yaWVzRGVsaXZlcmVkOiB0aGlzLmNhbG9yaWVzRGVsaXZlcmVkLFxuICAgICAgY2Fsb3JpZXNEZW1hbmQ6IHRoaXMuZ2V0Q2Fsb3JpZXNEZW1hbmQoKSxcbiAgICAgIGZyZXNoRGVsaXZlcmVkOiB0aGlzLmZyZXNoRGVsaXZlcmVkLFxuICAgICAgZ3JhaW5EZWxpdmVyZWQ6IHRoaXMuZ3JhaW5EZWxpdmVyZWQsXG4gICAgICB2YXJpZXR5VGFyZ2V0RnJlc2hSYXRpbzogdGhpcy5nZXRWYXJpZXR5VGFyZ2V0RnJlc2hSYXRpbygpLFxuICAgICAgcHJvamVjdGVkUmVudDogY29zdHMucmVudCxcbiAgICAgIHByb2plY3RlZEVuZXJneTogY29zdHMuZW5lcmd5LFxuICAgICAgcHJvamVjdGVkUG9saWN5Q29zdDogY29zdHMucG9saWN5Q29zdCxcbiAgICAgIHByb2plY3RlZEluY29tZTogY29zdHMuZXN0SW5jb21lLFxuICAgICAgYXZnRnJlc2huZXNzOiBNYXRoLnJvdW5kKHRoaXMudG90YWxGcmVzaG5lc3NTdW0gLyBNYXRoLm1heCgxLCB0aGlzLmRlbGl2ZXJpZXNDb3VudCkpLFxuICAgICAgc3BvaWxhZ2VDb3VudDogdGhpcy5zcG9pbGFnZUNvdW50LFxuICAgICAgZGVsaXZlcmllc0NvdW50OiB0aGlzLmRlbGl2ZXJpZXNDb3VudCxcbiAgICAgIGNyb3BTdWJzaWR5OiB0aGlzLmNyb3BTdWJzaWR5LFxuICAgICAgbG9jYWxCb29zdDogdGhpcy5sb2NhbEJvb3N0LFxuICAgICAgc3BlZWRNdWx0aXBsaWVyOiB0aGlzLnNwZWVkTXVsdGlwbGllcixcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBzaG9jazogeyAuLi50aGlzLnNob2NrIH0sXG4gICAgICBlbmRsZXNzTW9kZTogdGhpcy5lbmRsZXNzTW9kZSxcbiAgICB9O1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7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QixpQkFBaUIsSUFBSTtBQUFBLFFBQ3JCLE9BQU8sSUFBSTtBQUFBLFFBQ1gsT0FBTyxJQUFJLE1BQU07QUFBQSxRQUNqQixRQUFRLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxJQUFJLENBQUM7QUFDbkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQUksS0FBSyxFQUFFO0FBQUEsUUFDYjtBQUNBLFlBQUksT0FBTyxJQUFJLFlBQVksQ0FBQztBQUM1Qix5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUNiLFlBQUksT0FBTyxJQUFJLFlBQVksQ0FBQztBQUM1Qix5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksU0FBUztBQUNiLFlBQUksT0FBTyxJQUFJLFlBQVksQ0FBQztBQUM1Qix5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxJQUFJLFlBQVksQ0FBQztBQUM1Qix5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsVUFBVTtBQUNSLFlBQUksTUFBTSxTQUFTO0FBQ25CLG1CQUFXLHVCQUF1QjtBQUNsQyxZQUFJLE9BQU8sSUFBSSxZQUFZLENBQUM7QUFDNUIseUJBQWlCO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFdBQVcsTUFBZ0I7QUFDekIsbUJBQVcsZ0JBQWdCLElBQUk7QUFDL0IsWUFBSSxnQkFBZ0IsSUFBSTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxNQUFNLElBQVksSUFBWSxNQUFpQjtBQUM3QyxjQUFNLEtBQUssSUFBSSxVQUFVLElBQUksSUFBSSxRQUFRLFdBQVcsWUFBWTtBQUNoRSxZQUFJLElBQUk7QUFDTixxQkFBVyx1QkFBdUI7QUFDbEMsY0FBSSxPQUFPLElBQUksWUFBWSxDQUFDO0FBQzVCLDJCQUFpQjtBQUFBLFFBQ25CO0FBQ0EsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLGFBQWEsTUFBa0M7QUFDN0MsWUFBSSxnQkFBZ0IsSUFBSTtBQUN4QixZQUFJLE9BQU8sSUFBSSxZQUFZLENBQUM7QUFDNUIseUJBQWlCO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBR0EsUUFBSSxPQUFPLElBQUksWUFBWSxDQUFDO0FBQzVCLHFCQUFpQjtBQUFBLEVBQ25CO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K

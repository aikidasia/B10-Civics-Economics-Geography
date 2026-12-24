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

  // ../tmp/pf-build-phaser-shim-M9IwBO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-M9IwBO/phaser-global-shim.cjs"(exports, module) {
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

  // src/game/audio.ts
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "chokepoint_freight_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm_radar: "assets/audio/bgm_radar.mp3",
          ping: "assets/audio/ping.wav",
          lock_in: "assets/audio/lock_in.wav",
          alert: "assets/audio/alert.wav",
          crisis: "assets/audio/crisis.wav",
          arrival: "assets/audio/arrival.wav",
          penalty: "assets/audio/penalty.wav",
          click: "assets/audio/click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.audio.unlock();
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm_radar", { loop: true, volume: 0.32, fadeMs: 600 });
        }
      } catch {
      }
    }
    playSfx(key, opts) {
      try {
        this.audio.playSfx(key, {
          volume: opts?.volume ?? 0.65,
          rate: opts?.rate ?? 1,
          jitter: 0.04
        });
      } catch {
      }
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      if (!next && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/game/RadarScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/game/worldData.ts
  var MAP_LON_MIN = -180;
  var MAP_LON_MAX = 180;
  var MAP_LAT_MIN = -60;
  var MAP_LAT_MAX = 74;
  function lonLatToNorm(lon, lat) {
    const nx = (lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN);
    const ny = (MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN);
    return { nx, ny };
  }
  var PORTS = {
    los_angeles: { id: "los_angeles", name: "Los Angeles", code: "USLAX", region: "N. America (W)", lon: -118.2, lat: 33.7 },
    new_york: { id: "new_york", name: "New York", code: "USNYC", region: "N. America (E)", lon: -74, lat: 40.7 },
    santos: { id: "santos", name: "Santos", code: "BRSSZ", region: "S. America", lon: -46.3, lat: -23.9 },
    rotterdam: { id: "rotterdam", name: "Rotterdam", code: "NLRTM", region: "Europe", lon: 4.5, lat: 51.9 },
    jebel_ali: { id: "jebel_ali", name: "Jebel Ali", code: "AEJEA", region: "Middle East", lon: 55.1, lat: 25 },
    singapore: { id: "singapore", name: "Singapore", code: "SGSIN", region: "SE Asia", lon: 103.8, lat: 1.3 },
    shanghai: { id: "shanghai", name: "Shanghai", code: "CNSHA", region: "East Asia", lon: 121.5, lat: 31.2 }
  };
  function createInitialChokepoints() {
    return {
      panama: {
        id: "panama",
        name: "Panama Canal",
        lon: -79.7,
        lat: 9.1,
        baseFeeK: 45,
        normalDraftM: 15.5,
        lowWaterDraftM: 12,
        status: "NORMAL",
        statusDaysLeft: 0,
        delayDays: 0,
        spotFeeK: 0,
        statusDetail: "Gatun Lake nominal. Max draft 15.5m."
      },
      suez: {
        id: "suez",
        name: "Suez Canal",
        lon: 32.3,
        lat: 30.5,
        baseFeeK: 65,
        normalDraftM: 20,
        lowWaterDraftM: 18,
        status: "NORMAL",
        statusDaysLeft: 0,
        delayDays: 0,
        spotFeeK: 0,
        statusDetail: "Convoy transit clear. Normal fees."
      },
      malacca: {
        id: "malacca",
        name: "Strait of Malacca",
        lon: 101.2,
        lat: 2.5,
        baseFeeK: 15,
        normalDraftM: 22,
        lowWaterDraftM: 20,
        status: "NORMAL",
        statusDaysLeft: 0,
        delayDays: 0,
        spotFeeK: 0,
        statusDetail: "Traffic separation scheme clear."
      },
      hormuz: {
        id: "hormuz",
        name: "Strait of Hormuz",
        lon: 56.3,
        lat: 26.6,
        baseFeeK: 25,
        normalDraftM: 22,
        lowWaterDraftM: 20,
        status: "NORMAL",
        statusDaysLeft: 0,
        delayDays: 0,
        spotFeeK: 0,
        statusDetail: "Persian Gulf lane operating normally."
      }
    };
  }
  function createInitialStorms() {
    return {
      south_china_sea: {
        id: "south_china_sea",
        name: "South China Typhoon",
        lon: 115.5,
        lat: 16.5,
        radiusDeg: 10,
        active: false,
        daysLeft: 0,
        extraFuelK: 22,
        delayDays: 3
      },
      north_atlantic: {
        id: "north_atlantic",
        name: "N. Atlantic Cyclone",
        lon: -38,
        lat: 43,
        radiusDeg: 12,
        active: false,
        daysLeft: 0,
        extraFuelK: 20,
        delayDays: 2.5
      },
      cape_horn_seas: {
        id: "cape_horn_seas",
        name: "Drake Passage Gale",
        lon: -67,
        lat: -56.5,
        radiusDeg: 10,
        active: false,
        daysLeft: 0,
        extraFuelK: 26,
        delayDays: 3.5
      },
      indian_monsoon: {
        id: "indian_monsoon",
        name: "Indian Ocean Storm",
        lon: 74,
        lat: 7,
        radiusDeg: 11,
        active: false,
        daysLeft: 0,
        extraFuelK: 19,
        delayDays: 2.5
      }
    };
  }
  var BASE_ROUTES = [
    // 1. Shanghai <-> Rotterdam
    {
      id: "sha_rtm_suez",
      from: "shanghai",
      to: "rotterdam",
      name: "Malacca\u2013Suez Express",
      baseDays: 14,
      baseFuelK: 52,
      chokepoints: ["malacca", "suez"],
      stormZones: ["south_china_sea", "indian_monsoon"],
      waypoints: [
        [121.5, 31.2],
        [122, 22],
        [114.5, 11],
        [103.8, 1.3],
        [98, 5.5],
        [80, 5.5],
        [60, 12],
        [43.5, 12.6],
        [38, 22],
        [32.3, 30.5],
        [15, 35.5],
        [-5.5, 36],
        [-10, 44],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    {
      id: "sha_rtm_cape",
      from: "shanghai",
      to: "rotterdam",
      name: "Cape of Good Hope Detour",
      baseDays: 22,
      baseFuelK: 86,
      chokepoints: ["malacca"],
      stormZones: ["south_china_sea", "indian_monsoon"],
      waypoints: [
        [121.5, 31.2],
        [122, 22],
        [114.5, 11],
        [103.8, 1.3],
        [94, 2],
        [72, -10],
        [45, -28],
        [20, -36],
        [8, -24],
        [-14, 0],
        [-18.5, 22],
        [-11.5, 42],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    {
      id: "sha_rtm_lombok",
      from: "shanghai",
      to: "rotterdam",
      name: "Lombok\u2013Cape Bypass",
      baseDays: 25,
      baseFuelK: 96,
      chokepoints: [],
      stormZones: ["south_china_sea"],
      waypoints: [
        [121.5, 31.2],
        [123.5, 19],
        [119, 2],
        [115.8, -8.8],
        [100, -16],
        [65, -26],
        [20, -36.5],
        [8, -24],
        [-14, 0],
        [-18.5, 22],
        [-11.5, 42],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    // 2. Shanghai <-> New York
    {
      id: "sha_nyc_panama",
      from: "shanghai",
      to: "new_york",
      name: "Trans-Pacific\u2013Panama",
      baseDays: 16,
      baseFuelK: 64,
      chokepoints: ["panama"],
      stormZones: [],
      waypoints: [
        [121.5, 31.2],
        [142, 34],
        [179, 32],
        [-179, 32],
        [-135, 24],
        [-102, 14],
        [-79.7, 9.1],
        [-77, 18],
        [-72, 28],
        [-74, 40.7]
      ]
    },
    {
      id: "sha_nyc_suez",
      from: "shanghai",
      to: "new_york",
      name: "Malacca\u2013Suez\u2013Atlantic",
      baseDays: 19,
      baseFuelK: 72,
      chokepoints: ["malacca", "suez"],
      stormZones: ["south_china_sea", "north_atlantic"],
      waypoints: [
        [121.5, 31.2],
        [114.5, 11],
        [103.8, 1.3],
        [80, 5.5],
        [43.5, 12.6],
        [32.3, 30.5],
        [15, 35.5],
        [-5.5, 36],
        [-35, 38],
        [-60, 39],
        [-74, 40.7]
      ]
    },
    {
      id: "sha_nyc_horn",
      from: "shanghai",
      to: "new_york",
      name: "Cape Horn Southern Detour",
      baseDays: 26,
      baseFuelK: 102,
      chokepoints: [],
      stormZones: ["cape_horn_seas"],
      waypoints: [
        [121.5, 31.2],
        [150, 12],
        [179, -18],
        [-179, -18],
        [-125, -40],
        [-82, -54],
        [-67, -57.5],
        [-50, -40],
        [-33, -10],
        [-48, 15],
        [-66, 31],
        [-74, 40.7]
      ]
    },
    // 3. Los Angeles <-> Rotterdam
    {
      id: "lax_rtm_panama",
      from: "los_angeles",
      to: "rotterdam",
      name: "Panama\u2013Atlantic Corridor",
      baseDays: 13,
      baseFuelK: 50,
      chokepoints: ["panama"],
      stormZones: ["north_atlantic"],
      waypoints: [
        [-118.2, 33.7],
        [-110, 20],
        [-92, 11],
        [-79.7, 9.1],
        [-74, 18],
        [-56, 29],
        [-28, 42],
        [-7, 48.5],
        [4.5, 51.9]
      ]
    },
    {
      id: "lax_rtm_horn",
      from: "los_angeles",
      to: "rotterdam",
      name: "Cape Horn Detour",
      baseDays: 23,
      baseFuelK: 88,
      chokepoints: [],
      stormZones: ["cape_horn_seas"],
      waypoints: [
        [-118.2, 33.7],
        [-112, 10],
        [-95, -22],
        [-80, -52],
        [-67, -57.5],
        [-50, -40],
        [-32, -8],
        [-22, 20],
        [-12, 42],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    // 4. Los Angeles <-> New York
    {
      id: "lax_nyc_panama",
      from: "los_angeles",
      to: "new_york",
      name: "Panama Canal Direct",
      baseDays: 9,
      baseFuelK: 34,
      chokepoints: ["panama"],
      stormZones: [],
      waypoints: [
        [-118.2, 33.7],
        [-110, 20],
        [-92, 11],
        [-79.7, 9.1],
        [-77, 18.5],
        [-72.5, 29],
        [-74, 40.7]
      ]
    },
    {
      id: "lax_nyc_horn",
      from: "los_angeles",
      to: "new_york",
      name: "Cape Horn Bypass",
      baseDays: 21,
      baseFuelK: 78,
      chokepoints: [],
      stormZones: ["cape_horn_seas"],
      waypoints: [
        [-118.2, 33.7],
        [-112, 10],
        [-95, -22],
        [-80, -52],
        [-67, -57.5],
        [-50, -40],
        [-33, -10],
        [-48, 15],
        [-66, 31],
        [-74, 40.7]
      ]
    },
    // 5. Santos <-> Shanghai
    {
      id: "ssz_sha_cape_malacca",
      from: "santos",
      to: "shanghai",
      name: "Cape\u2013Malacca Corridor",
      baseDays: 19,
      baseFuelK: 72,
      chokepoints: ["malacca"],
      stormZones: ["south_china_sea"],
      waypoints: [
        [-46.3, -23.9],
        [-20, -31],
        [18.5, -36],
        [52, -25],
        [84, -8],
        [99, 4],
        [103.8, 1.3],
        [114.5, 11],
        [122, 22],
        [121.5, 31.2]
      ]
    },
    {
      id: "ssz_sha_lombok",
      from: "santos",
      to: "shanghai",
      name: "Cape\u2013Lombok Bypass",
      baseDays: 22,
      baseFuelK: 82,
      chokepoints: [],
      stormZones: ["south_china_sea"],
      waypoints: [
        [-46.3, -23.9],
        [-20, -31],
        [18.5, -36],
        [60, -26],
        [98, -17],
        [115.8, -8.8],
        [119, 2],
        [123.5, 19],
        [121.5, 31.2]
      ]
    },
    {
      id: "ssz_sha_panama",
      from: "santos",
      to: "shanghai",
      name: "Panama Trans-Pacific",
      baseDays: 18,
      baseFuelK: 68,
      chokepoints: ["panama"],
      stormZones: [],
      waypoints: [
        [-46.3, -23.9],
        [-32, -6],
        [-48, 8],
        [-70, 14],
        [-79.7, 9.1],
        [-105, 15],
        [-142, 25],
        [-179, 31],
        [179, 31],
        [142, 33],
        [121.5, 31.2]
      ]
    },
    // 6. Jebel Ali <-> Rotterdam
    {
      id: "jea_rtm_suez",
      from: "jebel_ali",
      to: "rotterdam",
      name: "Hormuz\u2013Suez Express",
      baseDays: 10,
      baseFuelK: 38,
      chokepoints: ["hormuz", "suez"],
      stormZones: [],
      waypoints: [
        [55.1, 25],
        [56.3, 26.6],
        [60, 22],
        [54, 14],
        [43.5, 12.6],
        [38, 22],
        [32.3, 30.5],
        [15, 35.5],
        [-5.5, 36],
        [-10, 44],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    {
      id: "jea_rtm_cape",
      from: "jebel_ali",
      to: "rotterdam",
      name: "Hormuz\u2013Cape of Good Hope",
      baseDays: 19,
      baseFuelK: 74,
      chokepoints: ["hormuz"],
      stormZones: ["indian_monsoon"],
      waypoints: [
        [55.1, 25],
        [56.3, 26.6],
        [61, 18],
        [52, -5],
        [42, -26],
        [20, -36],
        [8, -24],
        [-14, 0],
        [-18.5, 22],
        [-11.5, 42],
        [-4, 49.5],
        [4.5, 51.9]
      ]
    },
    // 7. Jebel Ali <-> Shanghai
    {
      id: "jea_sha_malacca",
      from: "jebel_ali",
      to: "shanghai",
      name: "Hormuz\u2013Malacca Direct",
      baseDays: 11,
      baseFuelK: 42,
      chokepoints: ["hormuz", "malacca"],
      stormZones: ["indian_monsoon", "south_china_sea"],
      waypoints: [
        [55.1, 25],
        [56.3, 26.6],
        [64, 19],
        [76, 6],
        [96, 5.5],
        [103.8, 1.3],
        [114.5, 11],
        [122, 22],
        [121.5, 31.2]
      ]
    },
    {
      id: "jea_sha_lombok",
      from: "jebel_ali",
      to: "shanghai",
      name: "Hormuz\u2013Lombok Bypass",
      baseDays: 15,
      baseFuelK: 58,
      chokepoints: ["hormuz"],
      stormZones: ["indian_monsoon"],
      waypoints: [
        [55.1, 25],
        [56.3, 26.6],
        [66, 15],
        [82, -5],
        [104, -12],
        [115.8, -8.8],
        [119, 2],
        [123.5, 19],
        [121.5, 31.2]
      ]
    },
    // 8. Singapore <-> New York
    {
      id: "sin_nyc_suez",
      from: "singapore",
      to: "new_york",
      name: "Suez\u2013Atlantic Direct",
      baseDays: 16,
      baseFuelK: 60,
      chokepoints: ["malacca", "suez"],
      stormZones: ["indian_monsoon", "north_atlantic"],
      waypoints: [
        [103.8, 1.3],
        [98, 5.5],
        [80, 5.5],
        [60, 12],
        [43.5, 12.6],
        [38, 22],
        [32.3, 30.5],
        [15, 35.5],
        [-5.5, 36],
        [-35, 38],
        [-60, 39],
        [-74, 40.7]
      ]
    },
    {
      id: "sin_nyc_cape",
      from: "singapore",
      to: "new_york",
      name: "Cape of Good Hope Detour",
      baseDays: 23,
      baseFuelK: 88,
      chokepoints: [],
      stormZones: [],
      waypoints: [
        [103.8, 1.3],
        [96, -5],
        [66, -24],
        [20, -36],
        [2, -18],
        [-25, 5],
        [-52, 25],
        [-74, 40.7]
      ]
    },
    // 9. Rotterdam <-> New York
    {
      id: "rtm_nyc_north",
      from: "rotterdam",
      to: "new_york",
      name: "North Atlantic Great Circle",
      baseDays: 8,
      baseFuelK: 30,
      chokepoints: [],
      stormZones: ["north_atlantic"],
      waypoints: [
        [4.5, 51.9],
        [-5, 49.5],
        [-26, 47],
        [-50, 44],
        [-74, 40.7]
      ]
    },
    {
      id: "rtm_nyc_south",
      from: "rotterdam",
      to: "new_york",
      name: "Azores Fair-Weather Lane",
      baseDays: 10.5,
      baseFuelK: 39,
      chokepoints: [],
      stormZones: [],
      waypoints: [
        [4.5, 51.9],
        [-7, 48],
        [-16, 38],
        [-36, 32],
        [-58, 34],
        [-74, 40.7]
      ]
    }
  ];
  var ROUTE_PAIRS = [
    ["shanghai", "rotterdam"],
    ["rotterdam", "shanghai"],
    ["shanghai", "new_york"],
    ["new_york", "shanghai"],
    ["los_angeles", "rotterdam"],
    ["rotterdam", "los_angeles"],
    ["los_angeles", "new_york"],
    ["new_york", "los_angeles"],
    ["santos", "shanghai"],
    ["shanghai", "santos"],
    ["jebel_ali", "rotterdam"],
    ["rotterdam", "jebel_ali"],
    ["jebel_ali", "shanghai"],
    ["shanghai", "jebel_ali"],
    ["singapore", "new_york"],
    ["new_york", "singapore"],
    ["rotterdam", "new_york"],
    ["new_york", "rotterdam"]
  ];
  function getRoutesBetween(from, to) {
    const results = [];
    for (const r of BASE_ROUTES) {
      if (r.from === from && r.to === to) {
        results.push(r);
      } else if (r.from === to && r.to === from) {
        results.push({
          ...r,
          id: `${r.id}_rev`,
          from,
          to,
          waypoints: [...r.waypoints].reverse()
        });
      }
    }
    return results;
  }
  var CONTINENT_POLYGONS = [
    // North & Central America
    [
      [-166, 65],
      [-162, 70],
      [-140, 70],
      [-124, 69],
      [-108, 68],
      [-94, 63],
      [-82, 62],
      [-78, 52],
      [-64, 58],
      [-55, 52],
      [-60, 46],
      [-67, 45],
      [-70, 42],
      [-74, 40],
      [-76, 35],
      [-81, 30],
      [-80, 25],
      [-83, 29],
      [-90, 29],
      [-97, 26],
      [-97, 20],
      [-90, 21],
      [-87, 21],
      [-88, 16],
      [-83, 15],
      [-83, 10],
      [-79, 9],
      [-78, 8],
      [-82, 8],
      [-86, 11],
      [-92, 15],
      [-105, 19],
      [-110, 24],
      [-114, 31],
      [-118, 34],
      [-123, 38],
      [-125, 48],
      [-131, 54],
      [-140, 60],
      [-152, 60],
      [-162, 55],
      [-166, 60]
    ],
    // Greenland
    [
      [-52, 60],
      [-42, 60],
      [-36, 66],
      [-22, 70],
      [-18, 74],
      [-42, 74],
      [-58, 72],
      [-54, 65]
    ],
    // Cuba
    [[-85, 22], [-79, 23], [-74, 20], [-77, 20], [-82, 22]],
    // South America
    [
      [-78, 9],
      [-72, 12],
      [-62, 10],
      [-52, 5],
      [-49, 0],
      [-35, -6],
      [-38, -14],
      [-40, -22],
      [-48, -26],
      [-53, -34],
      [-60, -39],
      [-65, -44],
      [-68, -54],
      [-72, -55],
      [-75, -48],
      [-72, -36],
      [-71, -20],
      [-81, -5],
      [-79, 2],
      [-78, 8]
    ],
    // Europe (mainland)
    [
      [-9, 37],
      [-9, 43],
      [-2, 43],
      [-4, 48],
      [2, 51],
      [6, 53],
      [9, 54],
      [10, 57],
      [12, 55],
      [19, 54],
      [24, 57],
      [28, 60],
      [21, 61],
      [24, 65],
      [18, 69],
      [28, 71],
      [40, 67],
      [58, 69],
      [60, 56],
      [48, 46],
      [40, 44],
      [30, 46],
      [28, 41],
      [23, 40],
      [23, 37],
      [19, 40],
      [16, 40],
      [18, 41],
      [13, 45],
      [9, 44],
      [5, 43],
      [3, 42],
      [-5, 36]
    ],
    // Great Britain
    [[-6, 50], [-5, 55], [-3, 58], [-1, 58], [2, 52], [1, 51], [-4, 50]],
    // Ireland
    [[-10, 52], [-9, 55], [-6, 55], [-6, 52]],
    // Iceland
    [[-24, 64], [-22, 66], [-14, 66], [-14, 64]],
    // Africa
    [
      [-6, 36],
      [10, 37],
      [11, 33],
      [20, 32],
      [32, 31],
      [33, 28],
      [40, 18],
      [43, 12],
      [51, 12],
      [49, 4],
      [40, -5],
      [40, -15],
      [35, -24],
      [28, -33],
      [19, -35],
      [15, -26],
      [12, -16],
      [13, -6],
      [9, 4],
      [2, 6],
      [-8, 5],
      [-16, 12],
      [-17, 15],
      [-16, 22],
      [-10, 31]
    ],
    // Madagascar
    [[44, -25], [47, -25], [50, -15], [49, -12], [44, -18]],
    // Arabia & Middle East + Eurasia
    [
      [27, 41],
      [36, 41],
      [41, 41],
      [48, 46],
      [60, 56],
      [66, 68],
      [88, 72],
      [115, 72],
      [140, 71],
      [172, 66],
      [162, 58],
      [156, 51],
      [142, 54],
      [135, 44],
      [129, 35],
      [126, 38],
      [121, 39],
      [119, 34],
      [122, 31],
      [120, 24],
      [114, 22],
      [108, 21],
      [109, 12],
      [104, 10],
      [101, 13],
      [100, 6],
      [104, 1.5],
      [101, 3],
      [98, 8],
      [97, 16],
      [91, 22],
      [85, 20],
      [80, 13],
      [77, 8],
      [72, 21],
      [67, 25],
      [60, 25],
      [56, 26.8],
      [50, 30],
      [48, 29],
      [52, 24],
      [55.5, 25],
      [59, 22],
      [53, 16],
      [44, 13],
      [35, 29],
      [36, 36],
      [27, 37]
    ],
    // Sri Lanka
    [[80, 9], [82, 7], [81, 6], [79.5, 7.5]],
    // Japan
    [[130, 31], [133, 34], [138, 35], [141, 41], [145, 44], [141, 44], [139, 39], [135, 36], [130, 33]],
    // Taiwan
    [[120.5, 22], [122, 25], [121.5, 25], [120, 23]],
    // Philippines
    [[120, 18], [123, 18], [126, 8], [124, 6], [122, 10], [120, 14]],
    // Sumatra
    [[95, 5], [100, 3], [106, -6], [104, -6], [98, 1]],
    // Java
    [[106, -6.2], [114.5, -8.2], [114, -8.8], [106, -7.2]],
    // Borneo
    [[109, 1], [115, 5], [119, 5], [117, -3], [111, -3]],
    // Sulawesi
    [[119, 1], [125, 1.5], [122, -4], [119, -5]],
    // New Guinea
    [[132, -1], [141, -3], [150, -10], [146, -9], [137, -5]],
    // Australia
    [
      [114, -22],
      [122, -17],
      [131, -12],
      [136, -12],
      [142, -11],
      [146, -18],
      [153, -27],
      [150, -37],
      [141, -38],
      [131, -32],
      [122, -34],
      [115, -34],
      [113, -26]
    ],
    // New Zealand
    [[173, -35], [178, -38], [174, -42], [167, -46], [168, -44], [174, -39]]
  ];
  function sampleRoutePosition(waypoints, t) {
    const clamped = Math.max(0, Math.min(1, t));
    if (waypoints.length < 2) {
      return { lon: waypoints[0]?.[0] ?? 0, lat: waypoints[0]?.[1] ?? 0, headingRad: 0 };
    }
    const segLengths = [];
    let totalLen = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const [lon1, lat1] = waypoints[i];
      const [lon2, lat2] = waypoints[i + 1];
      if (Math.abs(lon2 - lon1) > 180) {
        segLengths.push(0);
        continue;
      }
      const a = lonLatToNorm(lon1, lat1);
      const b = lonLatToNorm(lon2, lat2);
      const len = Math.hypot(b.nx - a.nx, b.ny - a.ny);
      segLengths.push(len);
      totalLen += len;
    }
    let target = clamped * totalLen;
    for (let i = 0; i < segLengths.length; i++) {
      const len = segLengths[i];
      if (len === 0) continue;
      if (target <= len || i === segLengths.length - 1) {
        const frac = len > 0 ? Math.max(0, Math.min(1, target / len)) : 0;
        const [lon1, lat1] = waypoints[i];
        const [lon2, lat2] = waypoints[i + 1];
        const lon = lon1 + (lon2 - lon1) * frac;
        const lat = lat1 + (lat2 - lat1) * frac;
        const a = lonLatToNorm(lon1, lat1);
        const b = lonLatToNorm(lon2, lat2);
        const headingRad = Math.atan2(b.ny - a.ny, b.nx - a.nx);
        return { lon, lat, headingRad };
      }
      target -= len;
    }
    const last = waypoints[waypoints.length - 1];
    return { lon: last[0], lat: last[1], headingRad: 0 };
  }

  // src/game/RadarScene.ts
  var COLOR_MAP = {
    cyan: 2282478,
    amber: 16096779,
    red: 16007006,
    green: 3462041,
    magenta: 15235577
  };
  var RadarScene = class extends import_phaser.default.Scene {
    sim;
    onSelectChokepoint;
    onClearSelection;
    bgImage;
    mapGraphics;
    laneGraphics;
    dynamicGraphics;
    portLabels = /* @__PURE__ */ new Map();
    chokepointSprites = /* @__PURE__ */ new Map();
    chokepointLabels = /* @__PURE__ */ new Map();
    vesselSprites = /* @__PURE__ */ new Map();
    demoSprites = [];
    demoShips = [];
    previewRoutes = [];
    highlightedRouteId = null;
    selectedPortOrigin = null;
    selectedPortDest = null;
    pings = [];
    radarAngle = 0;
    elapsedSec = 0;
    // Map viewport rect in canvas pixels
    mapRect = { x: 0, y: 0, w: 1280, h: 720 };
    resizeHandler;
    pingHandler;
    constructor() {
      super({ key: "RadarScene" });
    }
    init(data) {
      this.sim = data.sim;
      this.onSelectChokepoint = data.onSelectChokepoint;
      this.onClearSelection = data.onClearSelection;
      this.pings = [];
      this.previewRoutes = [];
      this.highlightedRouteId = null;
      this.selectedPortOrigin = null;
      this.selectedPortDest = null;
    }
    preload() {
      this.load.image("ocean_radar", "assets/backgrounds/ocean_radar.png");
      this.load.image("container_ship", "assets/sprites/container_ship.png");
      this.load.image("grain_tanker", "assets/sprites/grain_tanker.png");
      this.load.image("electronics_express", "assets/sprites/electronics_express.png");
      this.load.image("canal_lock", "assets/sprites/canal_lock.png");
    }
    create() {
      this.cameras.main.setBackgroundColor("#040b14");
      this.bgImage = this.add.image(0, 0, "ocean_radar").setOrigin(0.5, 0.5).setAlpha(0.52).setDepth(0);
      this.mapGraphics = this.add.graphics().setDepth(1);
      this.laneGraphics = this.add.graphics().setDepth(2);
      this.dynamicGraphics = this.add.graphics().setDepth(3);
      this.portLabels.clear();
      for (const port of Object.values(PORTS)) {
        const txt = this.add.text(0, 0, port.name.toUpperCase(), {
          fontFamily: "'Chakra Petch', sans-serif",
          fontSize: "12px",
          color: "#e2f1f8",
          stroke: "#040b14",
          strokeThickness: 4
        }).setOrigin(0.5, 0).setDepth(6);
        this.portLabels.set(port.id, txt);
      }
      this.chokepointSprites.clear();
      this.chokepointLabels.clear();
      for (const cp of Object.values(this.sim.chokepoints)) {
        const icon = this.add.image(0, 0, "canal_lock").setOrigin(0.5, 0.5).setDepth(7).setInteractive({ useHandCursor: true });
        icon.on("pointerdown", (_ptr, _x, _y, ev) => {
          ev.stopPropagation();
          this.onSelectChokepoint?.(cp.id);
        });
        const lbl = this.add.text(0, 0, cp.name.replace("Strait of ", "").replace(" Canal", "").toUpperCase(), {
          fontFamily: "'Space Mono', monospace",
          fontSize: "10px",
          color: "#67e8f9",
          stroke: "#040b14",
          strokeThickness: 3
        }).setOrigin(0.5, 1).setDepth(7);
        this.chokepointSprites.set(cp.id, icon);
        this.chokepointLabels.set(cp.id, lbl);
      }
      this.input.on("pointerdown", () => {
        this.onClearSelection?.();
      });
      this.demoSprites.forEach((s) => s.destroy());
      this.demoSprites = [];
      const demoSpecs = [
        ["shanghai", "rotterdam", "container_ship", 0.15],
        ["los_angeles", "rotterdam", "grain_tanker", 0.45],
        ["shanghai", "new_york", "electronics_express", 0.72],
        ["santos", "shanghai", "grain_tanker", 0.3]
      ];
      this.demoShips = demoSpecs.map(([from, to, texture, progress]) => {
        const route = getRoutesBetween(from, to)[0];
        if (!route) return null;
        const spr = this.add.image(0, 0, texture).setOrigin(0.5, 0.5).setDepth(5).setAlpha(0.85);
        this.demoSprites.push(spr);
        return { route, progress, speed: 0.018, texture };
      }).filter((x) => x !== null);
      this.pingHandler = (ev) => {
        this.pings.push({
          lon: ev.lon,
          lat: ev.lat,
          color: COLOR_MAP[ev.color] ?? 2282478,
          age: 0,
          maxAge: ev.color === "red" ? 2.4 : 1.7,
          label: ev.label
        });
      };
      this.sim.on("radarPing", this.pingHandler);
      this.resizeHandler = () => this.layoutAndRedrawStatic();
      this.scale.on("resize", this.resizeHandler);
      this.layoutAndRedrawStatic();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
        if (this.pingHandler) this.sim.off("radarPing", this.pingHandler);
        this.vesselSprites.forEach((s) => s.destroy());
        this.vesselSprites.clear();
      });
    }
    setRoutePreview(routes, highlightedRouteId, origin, dest) {
      this.previewRoutes = routes;
      this.highlightedRouteId = highlightedRouteId;
      this.selectedPortOrigin = origin;
      this.selectedPortDest = dest;
    }
    project(lon, lat) {
      const { nx, ny } = lonLatToNorm(lon, lat);
      return {
        x: this.mapRect.x + nx * this.mapRect.w,
        y: this.mapRect.y + ny * this.mapRect.h
      };
    }
    layoutAndRedrawStatic() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        this.bgImage.setScale(scale);
      }
      const padTop = Math.max(58, h * 0.09);
      const padBottom = Math.max(40, h * 0.065);
      const padX = Math.max(16, w * 0.02);
      const availW = Math.max(300, w - padX * 2);
      const availH = Math.max(200, h - padTop - padBottom);
      const targetAspect = 2.15;
      let mapW = availW;
      let mapH = mapW / targetAspect;
      if (mapH > availH) {
        mapH = availH;
        mapW = mapH * targetAspect;
      }
      this.mapRect = {
        x: (w - mapW) * 0.5,
        y: padTop + (availH - mapH) * 0.5,
        w: mapW,
        h: mapH
      };
      this.drawStaticWorldMap();
      this.positionLabelsAndLocks();
    }
    drawStaticWorldMap() {
      const g = this.mapGraphics;
      g.clear();
      g.lineStyle(1, 1192524, 0.36);
      for (let lon = -150; lon <= 150; lon += 30) {
        const top = this.project(lon, 74);
        const bot = this.project(lon, -60);
        g.lineBetween(top.x, top.y, bot.x, bot.y);
      }
      for (let lat = -40; lat <= 60; lat += 20) {
        const left = this.project(-180, lat);
        const right = this.project(180, lat);
        g.lineBetween(left.x, left.y, right.x, right.y);
      }
      const eqL = this.project(-180, 0);
      const eqR = this.project(180, 0);
      g.lineStyle(1, 1924986, 0.45);
      g.lineBetween(eqL.x, eqL.y, eqR.x, eqR.y);
      for (const poly of CONTINENT_POLYGONS) {
        const pts = poly.map(([lon, lat]) => this.project(lon, lat));
        g.fillStyle(1058107, 0.94);
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.closePath();
        g.fillPath();
        g.lineStyle(1.6, 3065062, 0.85);
        g.strokePath();
      }
      const lg = this.laneGraphics;
      lg.clear();
      const trunkPairs = [
        ["shanghai", "rotterdam"],
        ["shanghai", "new_york"],
        ["los_angeles", "rotterdam"],
        ["santos", "shanghai"],
        ["jebel_ali", "rotterdam"]
      ];
      for (const [a, b] of trunkPairs) {
        for (const route of getRoutesBetween(a, b)) {
          this.strokePolyline(lg, route.waypoints, 1.2, 1731461, 0.42);
        }
      }
    }
    positionLabelsAndLocks() {
      const iconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9500));
      for (const port of Object.values(PORTS)) {
        const p = this.project(port.lon, port.lat);
        const lbl = this.portLabels.get(port.id);
        if (lbl) {
          const yOff = port.id === "singapore" ? 12 : 9;
          lbl.setPosition(p.x, p.y + yOff);
        }
      }
      for (const cp of Object.values(this.sim.chokepoints)) {
        const p = this.project(cp.lon, cp.lat);
        const spr = this.chokepointSprites.get(cp.id);
        const lbl = this.chokepointLabels.get(cp.id);
        if (spr) {
          spr.setPosition(p.x, p.y).setScale(iconScale);
        }
        if (lbl) {
          lbl.setPosition(p.x, p.y - 16);
        }
      }
    }
    strokePolyline(g, waypoints, width, color, alpha) {
      g.lineStyle(width, color, alpha);
      for (let i = 0; i < waypoints.length - 1; i++) {
        const [lon1, lat1] = waypoints[i];
        const [lon2, lat2] = waypoints[i + 1];
        if (Math.abs(lon2 - lon1) > 180) continue;
        const a = this.project(lon1, lat1);
        const b = this.project(lon2, lat2);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.1);
      this.elapsedSec += dt;
      this.radarAngle = (this.radarAngle + dt * 0.42) % (Math.PI * 2);
      if (this.sim.screen === "playing") {
        this.sim.step(dt);
      }
      this.drawDynamicRadarLayer(dt);
      this.syncVesselSprites(dt);
    }
    drawDynamicRadarLayer(dt) {
      const g = this.dynamicGraphics;
      g.clear();
      const cx = this.mapRect.x + this.mapRect.w * 0.5;
      const cy = this.mapRect.y + this.mapRect.h * 0.5;
      const sweepR = Math.hypot(this.mapRect.w, this.mapRect.h) * 0.52;
      g.fillStyle(2282478, 0.032);
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, sweepR, this.radarAngle - 0.35, this.radarAngle, false);
      g.closePath();
      g.fillPath();
      g.lineStyle(1.2, 2282478, 0.14);
      g.lineBetween(cx, cy, cx + Math.cos(this.radarAngle) * sweepR, cy + Math.sin(this.radarAngle) * sweepR);
      for (const st of Object.values(this.sim.storms)) {
        if (!st.active) continue;
        const center = this.project(st.lon, st.lat);
        const edge = this.project(st.lon + st.radiusDeg, st.lat);
        const rPx = Math.abs(edge.x - center.x);
        const pulse = 0.88 + Math.sin(this.elapsedSec * 4.5) * 0.12;
        g.fillStyle(16096779, 0.14);
        g.fillCircle(center.x, center.y, rPx * pulse);
        g.lineStyle(1.8, 16096779, 0.65);
        g.strokeCircle(center.x, center.y, rPx * pulse);
        g.lineStyle(1.2, 16007006, 0.45);
        g.strokeCircle(center.x, center.y, rPx * 0.58);
      }
      for (const v of this.sim.vessels) {
        const col = v.contract.cargoType === "electronics" ? 15235577 : v.contract.cargoType === "grain" ? 16096779 : 2282478;
        this.strokePolyline(g, v.route.waypoints, 1.8, col, 0.34);
      }
      for (const r of this.previewRoutes) {
        const isSelected = r.id === this.highlightedRouteId;
        if (isSelected) {
          this.strokePolyline(g, r.waypoints, 5.5, 2282478, 0.22);
          this.strokePolyline(g, r.waypoints, 2.4, 6809849, 0.95);
        } else {
          this.strokePolyline(g, r.waypoints, 1.5, 3718648, 0.42);
        }
      }
      for (const port of Object.values(PORTS)) {
        const p = this.project(port.lon, port.lat);
        const isOrigin = port.id === this.selectedPortOrigin;
        const isDest = port.id === this.selectedPortDest;
        if (isOrigin || isDest) {
          const ringR = 10 + Math.sin(this.elapsedSec * 6) * 3;
          g.lineStyle(2, isOrigin ? 2282478 : 3462041, 0.9);
          g.strokeCircle(p.x, p.y, ringR);
        }
        g.fillStyle(2282478, 0.25);
        g.fillCircle(p.x, p.y, 7);
        g.fillStyle(14873080, 0.98);
        g.fillCircle(p.x, p.y, 3.2);
      }
      for (const cp of Object.values(this.sim.chokepoints)) {
        const p = this.project(cp.lon, cp.lat);
        const spr = this.chokepointSprites.get(cp.id);
        const lbl = this.chokepointLabels.get(cp.id);
        if (cp.status === "CLOSED") {
          const pulse = this.elapsedSec * 1.4 % 1;
          g.lineStyle(2.4, 16007006, 1 - pulse);
          g.strokeCircle(p.x, p.y, 12 + pulse * 26);
          g.lineStyle(2, 16007006, 0.9);
          g.strokeCircle(p.x, p.y, 15);
          spr?.setTint(16739201);
          lbl?.setColor("#fda4af");
        } else if (cp.status !== "NORMAL") {
          const pulse = this.elapsedSec * 1 % 1;
          g.lineStyle(2, 16096779, 0.9 - pulse * 0.85);
          g.strokeCircle(p.x, p.y, 12 + pulse * 20);
          g.lineStyle(1.6, 16096779, 0.85);
          g.strokeCircle(p.x, p.y, 14);
          spr?.setTint(16498468);
          lbl?.setColor("#fde68a");
        } else {
          g.lineStyle(1.2, 2282478, 0.45);
          g.strokeCircle(p.x, p.y, 13);
          spr?.clearTint();
          lbl?.setColor("#67e8f9");
        }
      }
      for (let i = this.pings.length - 1; i >= 0; i--) {
        const ping = this.pings[i];
        ping.age += dt;
        if (ping.age >= ping.maxAge) {
          this.pings.splice(i, 1);
          continue;
        }
        const t = ping.age / ping.maxAge;
        const pos = this.project(ping.lon, ping.lat);
        g.lineStyle(2.2, ping.color, (1 - t) * 0.95);
        g.strokeCircle(pos.x, pos.y, 8 + t * 44);
      }
    }
    syncVesselSprites(dt) {
      const shipScale = Math.max(0.11, Math.min(0.175, this.mapRect.w / 7200));
      const showDemo = this.sim.screen === "title";
      for (let i = 0; i < this.demoShips.length; i++) {
        const d = this.demoShips[i];
        const spr = this.demoSprites[i];
        spr.setVisible(showDemo);
        if (showDemo) {
          d.progress = (d.progress + dt * d.speed) % 1;
          const pos = sampleRoutePosition(d.route.waypoints, d.progress);
          const pt = this.project(pos.lon, pos.lat);
          spr.setPosition(pt.x, pt.y).setRotation(pos.headingRad).setScale(shipScale);
        }
      }
      const activeIds = /* @__PURE__ */ new Set();
      for (const v of this.sim.vessels) {
        activeIds.add(v.id);
        let spr = this.vesselSprites.get(v.id);
        if (!spr) {
          const tex = v.contract.cargoType === "electronics" ? "electronics_express" : v.contract.cargoType === "grain" ? "grain_tanker" : "container_ship";
          spr = this.add.image(0, 0, tex).setOrigin(0.5, 0.5).setDepth(8);
          this.vesselSprites.set(v.id, spr);
        }
        const pt = this.project(v.lon, v.lat);
        spr.setPosition(pt.x, pt.y).setRotation(v.headingRad).setScale(shipScale);
      }
      for (const [id, spr] of this.vesselSprites.entries()) {
        if (!activeIds.has(id)) {
          spr.destroy();
          this.vesselSprites.delete(id);
        }
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/game/simulation.ts
  var VESSEL_PREFIXES = {
    container: ["MV HORIZON", "MV MERIDIAN", "MV PACIFICA", "MV BOREALIS", "MV VANGUARD", "MV NORDIC"],
    grain: ["BULK TITAN", "BULK HARVEST", "BULK ATLAS", "BULK CERES", "BULK GOLIATH", "BULK GRANARY"],
    electronics: ["EXP HYPERION", "EXP QUANTUM", "EXP VELOCITY", "EXP NEBULA", "EXP COMET", "EXP VECTOR"]
  };
  var MAX_DAYS = 60;
  var SECONDS_PER_DAY_1X = 2.6;
  var FreightSimulation = class extends eventemitter3_default {
    screen = "title";
    day = 1;
    maxDays = MAX_DAYS;
    speed = 1;
    budgetK = 500;
    reputation = 100;
    score = 0;
    deliveredTotal = 0;
    deliveredOnTime = 0;
    endReason = "";
    grade = "B";
    contracts = [];
    vessels = [];
    chokepoints = createInitialChokepoints();
    storms = createInitialStorms();
    idSeq = 1;
    nextContractDay = 4;
    nextEventDay = 7;
    lastWholeDay = 1;
    rngState = 4852026;
    crisisScriptTriggered = /* @__PURE__ */ new Set();
    constructor() {
      super();
      this.resetWorld();
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967296;
    }
    pick(arr) {
      return arr[Math.floor(this.rand() * arr.length)];
    }
    resetWorld() {
      this.day = 1;
      this.lastWholeDay = 1;
      this.speed = 1;
      this.budgetK = 500;
      this.reputation = 100;
      this.score = 0;
      this.deliveredTotal = 0;
      this.deliveredOnTime = 0;
      this.endReason = "";
      this.grade = "B";
      this.contracts = [];
      this.vessels = [];
      this.chokepoints = createInitialChokepoints();
      this.storms = createInitialStorms();
      this.idSeq = 1;
      this.nextContractDay = 4.5;
      this.nextEventDay = 7;
      this.crisisScriptTriggered.clear();
      this.rngState = 4852026;
      this.spawnContract("shanghai", "rotterdam", "container");
      this.spawnContract("los_angeles", "new_york", "grain");
    }
    startNewShift() {
      this.screen = "playing";
      this.resetWorld();
      this.speed = 1;
      this.emit("ticker", {
        text: "Shift initiated. Select a contract in the Dispatch Queue to evaluate corridors and deploy vessels.",
        severity: "info"
      });
      this.emit("sfx", "ping");
      this.emit("stateChanged");
    }
    setSpeed(speed) {
      if (this.screen !== "playing") return;
      this.speed = speed;
      this.emit("stateChanged");
    }
    getPhase() {
      if (this.day >= 41) return "HOLIDAY SURGE";
      if (this.day >= 21) return "CHOKEPOINT CRISIS";
      return "NORMAL OPS";
    }
    getOnTimeRate() {
      if (this.deliveredTotal === 0) return 100;
      return Math.round(this.deliveredOnTime / this.deliveredTotal * 100);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        day: this.day,
        maxDays: this.maxDays,
        phase: this.getPhase(),
        speed: this.speed,
        budgetK: Math.round(this.budgetK),
        reputation: Math.round(this.reputation),
        score: Math.round(this.score),
        deliveredTotal: this.deliveredTotal,
        deliveredOnTime: this.deliveredOnTime,
        onTimeRate: this.getOnTimeRate(),
        contracts: this.contracts,
        vessels: this.vessels,
        chokepoints: this.chokepoints,
        storms: this.storms,
        endReason: this.endReason,
        grade: this.grade
      };
    }
    /** Advance simulation by `dtSeconds` of real time (scales with speed). */
    step(dtSeconds, ignoreSpeed = false) {
      if (this.screen !== "playing") return;
      const mult = ignoreSpeed ? 1 : this.speed;
      if (mult === 0 || dtSeconds <= 0) return;
      const deltaDays = dtSeconds * mult / SECONDS_PER_DAY_1X;
      this.day = Math.min(this.maxDays, this.day + deltaDays);
      for (const cp of Object.values(this.chokepoints)) {
        if (cp.status !== "NORMAL") {
          cp.statusDaysLeft -= deltaDays;
          if (cp.statusDaysLeft <= 0) {
            cp.status = "NORMAL";
            cp.statusDaysLeft = 0;
            cp.delayDays = 0;
            cp.spotFeeK = 0;
            cp.statusDetail = "Normal transit restored.";
            this.emit("ticker", {
              text: `${cp.name} cleared \u2014 normal maritime transit resumed.`,
              severity: "info"
            });
            this.emit("radarPing", { lon: cp.lon, lat: cp.lat, color: "cyan", label: `${cp.name} CLEAR` });
          }
        }
      }
      for (const st of Object.values(this.storms)) {
        if (st.active) {
          st.daysLeft -= deltaDays;
          if (st.daysLeft <= 0) {
            st.active = false;
            st.daysLeft = 0;
            this.emit("ticker", {
              text: `${st.name} has dissipated. Sea lanes returning to calm conditions.`,
              severity: "info"
            });
          }
        }
      }
      this.checkMilestonesAndEvents();
      for (let i = this.contracts.length - 1; i >= 0; i--) {
        const c = this.contracts[i];
        if (this.day >= c.expiresDay) {
          this.contracts.splice(i, 1);
          this.reputation = Math.max(0, this.reputation - 8);
          this.emit("ticker", {
            text: `Contract expired unassigned: ${c.vesselName} (${PORTS[c.from].code} \u2192 ${PORTS[c.to].code}). -8 Rep.`,
            severity: "alert"
          });
          this.emit("sfx", "penalty");
        }
      }
      if (this.day >= this.nextContractDay && this.contracts.length < 4 && this.day < this.maxDays - 4) {
        this.spawnRandomContract();
        const phase = this.getPhase();
        const cadence = phase === "HOLIDAY SURGE" ? 2.6 : phase === "CHOKEPOINT CRISIS" ? 3.8 : 4.4;
        this.nextContractDay = this.day + cadence;
      }
      for (let i = this.vessels.length - 1; i >= 0; i--) {
        const v = this.vessels[i];
        if (!v.stormHit && v.progress > 0.25 && v.progress < 0.8) {
          for (const szId of v.route.stormZones) {
            const st = this.storms[szId];
            if (st.active) {
              const dist = Math.hypot(v.lon - st.lon, v.lat - st.lat);
              if (dist < st.radiusDeg * 1.15) {
                v.stormHit = true;
                v.totalDays += st.delayDays * 0.6;
                this.budgetK -= st.extraFuelK;
                this.emit("ticker", {
                  text: `${v.contract.vesselName} rerouting around ${st.name}: +$${st.extraFuelK}k fuel burn & +${(st.delayDays * 0.6).toFixed(1)}d delay!`,
                  severity: "alert"
                });
                this.emit("radarPing", { lon: v.lon, lat: v.lat, color: "amber" });
                this.emit("sfx", "alert");
                break;
              }
            }
          }
        }
        v.elapsedDays += deltaDays;
        v.progress = Math.min(1, v.elapsedDays / Math.max(0.1, v.totalDays));
        const pos = sampleRoutePosition(v.route.waypoints, v.progress);
        v.lon = pos.lon;
        v.lat = pos.lat;
        v.headingRad = pos.headingRad;
        if (v.progress >= 1) {
          this.completeVesselDelivery(v);
          this.vessels.splice(i, 1);
        }
      }
      if (this.budgetK <= -150) {
        this.finishShift("OPERATIONAL INSOLVENCY \u2014 Operating budget fell below -$150k credit limit.");
        return;
      }
      if (this.reputation <= 0) {
        this.finishShift("CONTRACT TERMINATED \u2014 Fleet reputation collapsed due to missed deliveries.");
        return;
      }
      if (this.day >= this.maxDays) {
        this.finishShift("60-Day Global Freight Operations Shift Complete!");
        return;
      }
      const wholeDay = Math.floor(this.day);
      if (wholeDay !== this.lastWholeDay) {
        this.lastWholeDay = wholeDay;
        this.emit("stateChanged");
      }
    }
    checkMilestonesAndEvents() {
      if (this.day >= 6 && !this.crisisScriptTriggered.has(6)) {
        this.crisisScriptTriggered.add(6);
        this.applyChokepointDisruption(
          "panama",
          "LOW_WATER",
          11,
          3,
          48,
          "Gatun Lake drought! Draft limit cut to 12.0m \u2014 heavy Grain Tankers blocked."
        );
      }
      if (this.day >= 14 && !this.crisisScriptTriggered.has(14)) {
        this.crisisScriptTriggered.add(14);
        this.applyChokepointDisruption(
          "malacca",
          "PIRACY_ALERT",
          9,
          2.5,
          28,
          "Maritime security alert in Strait of Malacca. Escort / priority convoy active."
        );
      }
      if (this.day >= 21 && !this.crisisScriptTriggered.has(21)) {
        this.crisisScriptTriggered.add(21);
        this.applyChokepointDisruption(
          "suez",
          "CLOSED",
          10,
          0,
          0,
          "GROUNDED VESSEL: Suez Canal CLOSED! Reroute around Cape of Good Hope."
        );
        this.activateStorm("indian_monsoon", 8);
      }
      if (this.day >= 32 && !this.crisisScriptTriggered.has(32)) {
        this.crisisScriptTriggered.add(32);
        this.applyChokepointDisruption(
          "suez",
          "CONGESTION",
          10,
          5.5,
          85,
          "Suez backlog: 5.5d queue! Surging spot-market priority slots ($85k)."
        );
        this.applyChokepointDisruption(
          "hormuz",
          "PIRACY_ALERT",
          9,
          3,
          42,
          "Strait of Hormuz security alert \u2014 war-risk escort & delays."
        );
      }
      if (this.day >= 41 && !this.crisisScriptTriggered.has(41)) {
        this.crisisScriptTriggered.add(41);
        this.emit("ticker", {
          text: "HOLIDAY ELECTRONICS SURGE: High-payout express contracts arriving with tight delivery windows!",
          severity: "crisis"
        });
        this.emit("sfx", "crisis");
        this.applyChokepointDisruption(
          "panama",
          "CONGESTION",
          12,
          4.5,
          75,
          "Holiday rush queue at Panama Canal! Spot-market priority slot surged to $75k."
        );
        this.activateStorm("south_china_sea", 9);
        this.spawnContract("shanghai", "new_york", "electronics");
        this.spawnContract("shanghai", "rotterdam", "electronics");
      }
      if (this.day >= this.nextEventDay) {
        this.nextEventDay = this.day + 9 + this.rand() * 5;
        const stormIds = ["south_china_sea", "north_atlantic", "cape_horn_seas", "indian_monsoon"];
        const chosenStorm = this.pick(stormIds);
        if (!this.storms[chosenStorm].active) {
          this.activateStorm(chosenStorm, 7 + Math.floor(this.rand() * 4));
        }
      }
    }
    applyChokepointDisruption(id, status, durationDays, delayDays, spotFeeK, detail) {
      const cp = this.chokepoints[id];
      cp.status = status;
      cp.statusDaysLeft = durationDays;
      cp.delayDays = delayDays;
      cp.spotFeeK = spotFeeK;
      cp.statusDetail = detail;
      const isRed = status === "CLOSED" || status === "LOW_WATER";
      this.emit("radarPing", {
        lon: cp.lon,
        lat: cp.lat,
        color: isRed ? "red" : "amber",
        label: `${cp.name.toUpperCase()} ${status.replace("_", " ")}`
      });
      this.emit("ticker", {
        text: `${cp.name}: ${detail}`,
        severity: status === "CLOSED" ? "crisis" : "alert"
      });
      this.emit("sfx", status === "CLOSED" ? "crisis" : "alert");
      this.emit("stateChanged");
    }
    activateStorm(id, durationDays) {
      const st = this.storms[id];
      st.active = true;
      st.daysLeft = durationDays;
      this.emit("radarPing", { lon: st.lon, lat: st.lat, color: "amber", label: st.name.toUpperCase() });
      this.emit("ticker", {
        text: `WEATHER ALERT: ${st.name} active (${durationDays}d) \u2014 ships crossing face +$${st.extraFuelK}k fuel burn.`,
        severity: "alert"
      });
      this.emit("sfx", "alert");
      this.emit("stateChanged");
    }
    spawnRandomContract() {
      const [from, to] = this.pick(ROUTE_PAIRS);
      const phase = this.getPhase();
      let cargoType = "container";
      const r = this.rand();
      if (phase === "HOLIDAY SURGE") {
        cargoType = r < 0.52 ? "electronics" : r < 0.78 ? "container" : "grain";
      } else if (phase === "CHOKEPOINT CRISIS") {
        cargoType = r < 0.48 ? "container" : r < 0.85 ? "grain" : "electronics";
      } else {
        cargoType = r < 0.58 ? "container" : "grain";
      }
      this.spawnContract(from, to, cargoType);
    }
    spawnContract(from, to, cargoType) {
      const routes = getRoutesBetween(from, to);
      if (routes.length === 0) return;
      const fastest = routes.reduce((a, b) => a.baseDays < b.baseDays ? a : b, routes[0]);
      const isElectronics = cargoType === "electronics";
      const isGrain = cargoType === "grain";
      const slack = isElectronics ? 3.5 : isGrain ? 9.5 : 7;
      const windowDays = Math.round(fastest.baseDays + slack);
      const draftM = isGrain ? 14.5 : isElectronics ? 10.5 : 11.2;
      const basePayout = Math.round(fastest.baseFuelK * 2.25 + (isElectronics ? 135 : isGrain ? 82 : 70));
      const latePenaltyK = Math.round(basePayout * (isElectronics ? 0.45 : 0.3));
      const prefix = this.pick(VESSEL_PREFIXES[cargoType]);
      const id = `C-${this.idSeq++}`;
      const contract = {
        id,
        cargoType,
        cargoLabel: cargoType === "electronics" ? "Holiday Electronics" : cargoType === "grain" ? "Bulk Grain Tanker" : "Container Freight",
        vesselName: `${prefix} ${100 + this.idSeq}`,
        from,
        to,
        draftM,
        createdDay: this.day,
        windowDays,
        deadlineDay: Math.round((this.day + windowDays) * 10) / 10,
        payoutK: basePayout,
        latePenaltyK,
        expiresDay: this.day + 9
      };
      this.contracts.push(contract);
      const p = PORTS[from];
      this.emit("radarPing", {
        lon: p.lon,
        lat: p.lat,
        color: isElectronics ? "magenta" : "cyan"
      });
      this.emit("stateChanged");
    }
    /** Calculate full landed freight economics, delays, draft compliance, and risk for a route. */
    evaluateRoute(contract, route, useSpotPriority) {
      let blocked = false;
      let blockedReason = null;
      let transitFeeK = 0;
      let spotFeeK = 0;
      let spotAvailable = false;
      let spotDaysSaved = 0;
      let delayDays = 0;
      let fuelCostK = route.baseFuelK;
      let riskScore = 0;
      const warnings = [];
      if (contract.cargoType === "grain") {
        fuelCostK = Math.round(fuelCostK * 1.12);
      }
      for (const cpId of route.chokepoints) {
        const cp = this.chokepoints[cpId];
        transitFeeK += cp.baseFeeK;
        if (cp.status === "CLOSED") {
          blocked = true;
          blockedReason = `${cp.name} is CLOSED \u2014 select a detour corridor.`;
          riskScore += 3;
        } else if (cp.status === "LOW_WATER") {
          if (contract.draftM > cp.lowWaterDraftM) {
            blocked = true;
            blockedReason = `DRAFT EXCEEDED at ${cp.name} (${contract.draftM}m > ${cp.lowWaterDraftM}m limit).`;
            riskScore += 3;
          } else {
            warnings.push(`${cp.name}: Low Water (+${cp.delayDays}d queue)`);
            spotAvailable = true;
            spotDaysSaved += cp.delayDays;
            if (useSpotPriority) {
              spotFeeK += cp.spotFeeK;
            } else {
              delayDays += cp.delayDays;
            }
            riskScore += 1;
          }
        } else if (cp.status === "CONGESTION") {
          warnings.push(`${cp.name}: Congested (+${cp.delayDays}d)`);
          spotAvailable = true;
          spotDaysSaved += cp.delayDays;
          if (useSpotPriority) {
            spotFeeK += cp.spotFeeK;
          } else {
            delayDays += cp.delayDays;
          }
          riskScore += 1;
        } else if (cp.status === "PIRACY_ALERT") {
          warnings.push(`${cp.name}: Security Alert`);
          spotAvailable = true;
          spotDaysSaved += cp.delayDays;
          if (useSpotPriority) {
            spotFeeK += cp.spotFeeK;
          } else {
            delayDays += cp.delayDays;
            riskScore += 2;
          }
        }
      }
      for (const szId of route.stormZones) {
        const st = this.storms[szId];
        if (st.active) {
          fuelCostK += st.extraFuelK;
          delayDays += st.delayDays;
          riskScore += 2;
          warnings.push(`${st.name} (+$${st.extraFuelK}k fuel, +${st.delayDays}d)`);
        }
      }
      const speedFactor = contract.cargoType === "electronics" ? 0.88 : 1;
      const estimatedDays = Math.round((route.baseDays * speedFactor + delayDays) * 10) / 10;
      const projectedArrivalDay = Math.round((this.day + estimatedDays) * 10) / 10;
      const willBeLate = projectedArrivalDay > contract.deadlineDay;
      const totalCostK = Math.round(fuelCostK + transitFeeK + spotFeeK);
      const expectedRevenue = willBeLate ? contract.payoutK - contract.latePenaltyK : contract.payoutK;
      const projectedNetK = Math.round(expectedRevenue - totalCostK);
      const riskLevel = blocked || riskScore >= 3 || willBeLate ? "HIGH" : riskScore >= 1 ? "MODERATE" : "LOW";
      return {
        route,
        blocked,
        blockedReason,
        fuelCostK,
        transitFeeK,
        spotFeeK,
        spotAvailable,
        spotDaysSaved,
        totalCostK,
        estimatedDays,
        projectedArrivalDay,
        willBeLate,
        projectedNetK,
        riskLevel,
        warnings
      };
    }
    dispatchContract(contractId, routeId, useSpotPriority) {
      if (this.screen !== "playing") return false;
      const idx = this.contracts.findIndex((c) => c.id === contractId);
      if (idx === -1) return false;
      const contract = this.contracts[idx];
      const routes = getRoutesBetween(contract.from, contract.to);
      const route = routes.find((r) => r.id === routeId);
      if (!route) return false;
      const evalRes = this.evaluateRoute(contract, route, useSpotPriority);
      if (evalRes.blocked) return false;
      this.budgetK -= evalRes.totalCostK;
      this.contracts.splice(idx, 1);
      const startPos = sampleRoutePosition(route.waypoints, 0);
      const vessel = {
        id: `V-${this.idSeq++}`,
        contract,
        route,
        useSpotPriority,
        startDay: this.day,
        totalDays: evalRes.estimatedDays,
        elapsedDays: 0,
        progress: 0,
        costPaidK: evalRes.totalCostK,
        stormHit: false,
        extraDelayApplied: 0,
        lon: startPos.lon,
        lat: startPos.lat,
        headingRad: startPos.headingRad
      };
      this.vessels.push(vessel);
      this.emit("radarPing", {
        lon: startPos.lon,
        lat: startPos.lat,
        color: contract.cargoType === "electronics" ? "magenta" : "cyan"
      });
      this.emit("ticker", {
        text: `Dispatched ${contract.vesselName} via ${route.name} ($${evalRes.totalCostK}k landed cost, ETA ${evalRes.estimatedDays}d).`,
        severity: "info"
      });
      this.emit("sfx", "lock_in");
      this.emit("stateChanged");
      return true;
    }
    completeVesselDelivery(v) {
      const onTime = this.day <= v.contract.deadlineDay + 0.15;
      this.deliveredTotal += 1;
      const dest = PORTS[v.contract.to];
      if (onTime) {
        this.deliveredOnTime += 1;
        const bonus = v.contract.cargoType === "electronics" ? 35 : 0;
        const payout = v.contract.payoutK + bonus;
        this.budgetK += payout;
        this.reputation = Math.min(100, this.reputation + (v.contract.cargoType === "electronics" ? 6 : 3));
        const profit = payout - v.costPaidK;
        this.score += Math.max(50, Math.round(120 + profit * 1.5 + bonus * 2));
        this.emit("radarPing", { lon: dest.lon, lat: dest.lat, color: "green", label: `+$${payout}k` });
        this.emit("ticker", {
          text: `ON-TIME ARRIVAL: ${v.contract.vesselName} reached ${dest.name}! Payout +$${payout}k.`,
          severity: "info"
        });
        this.emit("sfx", "arrival");
      } else {
        const reduced = Math.max(0, v.contract.payoutK - v.contract.latePenaltyK);
        this.budgetK += reduced;
        this.reputation = Math.max(0, this.reputation - (v.contract.cargoType === "electronics" ? 14 : 9));
        this.score += Math.max(0, Math.round(reduced * 0.25));
        this.emit("radarPing", { lon: dest.lon, lat: dest.lat, color: "red", label: "LATE" });
        this.emit("ticker", {
          text: `LATE DELIVERY: ${v.contract.vesselName} missed ${dest.name} window (-$${v.contract.latePenaltyK}k penalty).`,
          severity: "alert"
        });
        this.emit("sfx", "penalty");
      }
      this.emit("stateChanged");
    }
    finishShift(reason) {
      this.screen = "gameover";
      this.speed = 0;
      this.endReason = reason;
      const onTime = this.getOnTimeRate();
      if (this.budgetK >= 950 && onTime >= 85 && this.reputation >= 80) {
        this.grade = "S";
      } else if (this.budgetK >= 650 && onTime >= 75) {
        this.grade = "A";
      } else if (this.budgetK >= 350 && onTime >= 60) {
        this.grade = "B";
      } else if (this.budgetK > 0) {
        this.grade = "C";
      } else {
        this.grade = "D";
      }
      this.emit("shiftEnded");
      this.emit("stateChanged");
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    audio;
    getScene;
    selectedContractId = null;
    selectedRouteId = null;
    useSpotPriority = false;
    inspectedChokepointId = null;
    // Cached DOM references
    hudLayer = document.getElementById("hud-layer");
    titleOverlay = document.getElementById("title-overlay");
    endOverlay = document.getElementById("end-overlay");
    hudDay = document.getElementById("hud-day");
    hudPhase = document.getElementById("hud-phase");
    hudBudget = document.getElementById("hud-budget");
    hudOnTime = document.getElementById("hud-ontime");
    hudRep = document.getElementById("hud-rep");
    hudScore = document.getElementById("hud-score");
    hudActiveShips = document.getElementById("hud-active-ships");
    queueCount = document.getElementById("queue-count");
    contractList = document.getElementById("contract-list");
    rightDrawer = document.getElementById("right-drawer");
    radarTicker = document.getElementById("radar-ticker");
    tickerText = document.getElementById("ticker-text");
    btnPause = document.getElementById("btn-pause");
    btn1x = document.getElementById("btn-1x");
    btn2x = document.getElementById("btn-2x");
    btnMute = document.getElementById("btn-mute");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    constructor(sim, audio, getScene) {
      this.sim = sim;
      this.audio = audio;
      this.getScene = getScene;
      this.bindControls();
      this.bindSimEvents();
      this.renderAll();
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("lock_in");
        this.startShift();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("lock_in");
        this.startShift();
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.setSpeed(0);
      });
      this.btn1x.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.setSpeed(1);
      });
      this.btn2x.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.setSpeed(2);
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      window.addEventListener("keydown", (e) => {
        if (this.sim.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          this.sim.setSpeed(this.sim.speed === 0 ? 1 : 0);
        } else if (e.key === "1") {
          this.sim.setSpeed(1);
        } else if (e.key === "2") {
          this.sim.setSpeed(2);
        } else if (e.key === "Escape") {
          this.clearSelection();
        }
      });
    }
    bindSimEvents() {
      this.sim.on("stateChanged", () => this.renderAll());
      this.sim.on("ticker", (msg) => this.showTicker(msg));
      this.sim.on("sfx", (key) => this.audio.playSfx(key));
      this.sim.on("shiftEnded", () => this.showEndOverlay());
    }
    startShift() {
      this.selectedContractId = null;
      this.selectedRouteId = null;
      this.inspectedChokepointId = null;
      this.useSpotPriority = false;
      this.titleOverlay.classList.add("hidden");
      this.endOverlay.classList.add("hidden");
      this.hudLayer.style.display = "flex";
      this.sim.startNewShift();
      if (this.sim.contracts.length > 0) {
        this.selectContract(this.sim.contracts[0].id);
      }
      this.updateMuteLabel();
    }
    selectChokepoint(id) {
      if (this.sim.screen !== "playing") return;
      this.audio.playSfx("click");
      this.selectedContractId = null;
      this.selectedRouteId = null;
      this.inspectedChokepointId = id;
      this.getScene()?.setRoutePreview([], null, null, null);
      this.renderRightDrawer();
    }
    clearSelection() {
      if (!this.selectedContractId && !this.inspectedChokepointId) return;
      this.selectedContractId = null;
      this.selectedRouteId = null;
      this.inspectedChokepointId = null;
      this.getScene()?.setRoutePreview([], null, null, null);
      this.renderContracts();
      this.renderRightDrawer();
    }
    selectContract(contractId) {
      const contract = this.sim.contracts.find((c) => c.id === contractId);
      if (!contract) return;
      this.inspectedChokepointId = null;
      this.selectedContractId = contractId;
      this.useSpotPriority = false;
      const routes = getRoutesBetween(contract.from, contract.to);
      const firstValid = routes.find((r) => !this.sim.evaluateRoute(contract, r, false).blocked) ?? routes[0];
      this.selectedRouteId = firstValid?.id ?? null;
      this.getScene()?.setRoutePreview(routes, this.selectedRouteId, contract.from, contract.to);
      this.renderContracts();
      this.renderRightDrawer();
    }
    dispatchFirstContract() {
      if (this.sim.contracts.length === 0) return false;
      const c = this.sim.contracts[0];
      const routes = getRoutesBetween(c.from, c.to);
      const valid = routes.find((r) => !this.sim.evaluateRoute(c, r, false).blocked);
      if (!valid) return false;
      return this.sim.dispatchContract(c.id, valid.id, false);
    }
    showTicker(msg) {
      this.tickerText.textContent = msg.text;
      this.radarTicker.classList.remove("alert", "crisis");
      if (msg.severity === "alert") this.radarTicker.classList.add("alert");
      if (msg.severity === "crisis") this.radarTicker.classList.add("crisis");
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "MUTED" : "AUDIO ON";
      this.btnMute.classList.toggle("active", !this.audio.isMuted());
    }
    renderAll() {
      const snap = this.sim.getSnapshot();
      if (snap.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.endOverlay.classList.add("hidden");
        this.hudLayer.style.display = "none";
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.style.display = "flex";
      if (snap.screen === "playing") {
        this.endOverlay.classList.add("hidden");
      }
      const dayStr = String(Math.floor(snap.day)).padStart(2, "0");
      this.hudDay.textContent = `DAY ${dayStr} / ${snap.maxDays}`;
      this.hudPhase.textContent = snap.phase;
      this.hudPhase.classList.remove("crisis", "holiday");
      if (snap.phase === "CHOKEPOINT CRISIS") this.hudPhase.classList.add("crisis");
      if (snap.phase === "HOLIDAY SURGE") this.hudPhase.classList.add("holiday");
      this.btnPause.classList.toggle("active", snap.speed === 0);
      this.btn1x.classList.toggle("active", snap.speed === 1);
      this.btn2x.classList.toggle("active", snap.speed === 2);
      this.hudBudget.textContent = snap.budgetK < 0 ? `-$${Math.abs(snap.budgetK)}k` : `$${snap.budgetK}k`;
      this.hudBudget.className = `stat-value ${snap.budgetK >= 250 ? "good" : snap.budgetK >= 0 ? "warn" : "bad"}`;
      this.hudOnTime.textContent = `${snap.onTimeRate}%`;
      this.hudOnTime.className = `stat-value ${snap.onTimeRate >= 80 ? "good" : snap.onTimeRate >= 60 ? "warn" : "bad"}`;
      this.hudRep.textContent = String(snap.reputation);
      this.hudRep.className = `stat-value ${snap.reputation >= 70 ? "" : snap.reputation >= 40 ? "warn" : "bad"}`;
      this.hudScore.textContent = String(snap.score);
      this.hudActiveShips.textContent = String(snap.vessels.length);
      if (this.selectedContractId && !snap.contracts.some((c) => c.id === this.selectedContractId)) {
        this.selectedContractId = null;
        this.selectedRouteId = null;
        this.getScene()?.setRoutePreview([], null, null, null);
      }
      this.renderContracts();
      this.renderRightDrawer();
    }
    renderContracts() {
      const contracts = this.sim.contracts;
      this.queueCount.textContent = String(contracts.length);
      this.contractList.innerHTML = "";
      if (contracts.length === 0) {
        const empty = document.createElement("div");
        empty.className = "contract-card";
        empty.style.cursor = "default";
        empty.innerHTML = `<div class="cc-meta"><span>Scanning ports for new cargo manifests...</span></div>`;
        this.contractList.appendChild(empty);
        return;
      }
      for (const c of contracts) {
        const card = document.createElement("div");
        card.className = `contract-card type-${c.cargoType}${c.id === this.selectedContractId ? " selected" : ""}`;
        const daysLeft = Math.max(0, Math.round((c.deadlineDay - this.sim.day) * 10) / 10);
        const urgent = daysLeft <= 14;
        card.innerHTML = `
        <div class="cc-top">
          <span class="cargo-tag">${c.cargoLabel}</span>
          <span class="cc-payout">$${c.payoutK}k</span>
        </div>
        <div class="cc-route">${PORTS[c.from].code} &rarr; ${PORTS[c.to].code}</div>
        <div class="cc-meta">
          <span>Draft ${c.draftM}m</span>
          <span class="${urgent ? "urgent" : ""}">Due Day ${Math.ceil(c.deadlineDay)} (${daysLeft}d)</span>
        </div>
      `;
        card.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.selectContract(c.id);
        });
        this.contractList.appendChild(card);
      }
    }
    renderRightDrawer() {
      if (this.inspectedChokepointId) {
        this.renderChokepointInspector(this.inspectedChokepointId);
        return;
      }
      const contract = this.sim.contracts.find((c) => c.id === this.selectedContractId);
      if (!contract) {
        this.rightDrawer.classList.add("hidden");
        this.rightDrawer.innerHTML = "";
        return;
      }
      this.rightDrawer.classList.remove("hidden");
      const routes = getRoutesBetween(contract.from, contract.to);
      const evals = routes.map(
        (r) => this.sim.evaluateRoute(contract, r, r.id === this.selectedRouteId && this.useSpotPriority)
      );
      const activeEval = evals.find((e) => e.route.id === this.selectedRouteId) ?? evals[0];
      if (activeEval) {
        this.selectedRouteId = activeEval.route.id;
        this.getScene()?.setRoutePreview(routes, this.selectedRouteId, contract.from, contract.to);
      }
      const fromPort = PORTS[contract.from];
      const toPort = PORTS[contract.to];
      this.rightDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="drawer-title">${fromPort.name} &rarr; ${toPort.name}</div>
          <div class="drawer-sub">${contract.vesselName} &bull; ${contract.cargoLabel} &bull; Draft ${contract.draftM}m &bull; Due Day ${Math.ceil(contract.deadlineDay)}</div>
        </div>
        <button id="drawer-close" class="close-btn" type="button">&times;</button>
      </div>
      <div id="route-options-box" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div id="spot-slot-box"></div>
      <button id="btn-dispatch" class="dispatch-btn" type="button"></button>
    `;
      this.rightDrawer.querySelector("#drawer-close")?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.clearSelection();
      });
      const listEl = this.rightDrawer.querySelector("#route-options-box");
      for (const ev of evals) {
        const opt = document.createElement("div");
        const isSelected = ev.route.id === activeEval?.route.id;
        opt.className = `route-option${isSelected ? " selected" : ""}${ev.blocked ? " blocked" : ""}`;
        const riskCls = ev.riskLevel === "LOW" ? "risk-low" : ev.riskLevel === "MODERATE" ? "risk-mod" : "risk-high";
        const chips = ev.route.chokepoints.length ? ev.route.chokepoints.map((cpId) => {
          const cp = this.sim.chokepoints[cpId];
          const cls = cp.status === "CLOSED" || cp.status === "LOW_WATER" && contract.draftM > cp.lowWaterDraftM ? "danger" : cp.status !== "NORMAL" ? "warn" : "";
          const statusTag = cp.status === "NORMAL" ? "" : ` (${cp.status.replace("_", " ")})`;
          return `<span class="cp-chip ${cls}">${cp.name.replace("Strait of ", "").replace(" Canal", "")}${statusTag}</span>`;
        }).join("") : '<span class="cp-chip">Open Ocean Detour</span>';
        const lateNote = ev.willBeLate ? ' <span style="color:#f43f5e;">(LATE)</span>' : "";
        const netColor = ev.projectedNetK >= 0 ? "#34d399" : "#f43f5e";
        opt.innerHTML = `
        <div class="ro-header">
          <span class="ro-name">${ev.route.name}</span>
          <span class="risk-badge ${riskCls}">${ev.blocked ? "BLOCKED" : ev.riskLevel}</span>
        </div>
        <div class="ro-grid">
          <div>ETA: <strong>${ev.estimatedDays}d</strong>${lateNote}</div>
          <div>Fuel: <strong>$${ev.fuelCostK}k</strong></div>
          <div>Fees: <strong>$${ev.transitFeeK + ev.spotFeeK}k</strong></div>
          <div>Est. Net: <strong style="color:${netColor};">${ev.projectedNetK >= 0 ? "+" : "-"}$${Math.abs(ev.projectedNetK)}k</strong></div>
        </div>
        <div class="ro-chokepoints">${chips}</div>
        ${ev.blockedReason ? `<div class="blocked-reason">${ev.blockedReason}</div>` : ""}
      `;
        opt.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.selectedRouteId = ev.route.id;
          this.useSpotPriority = false;
          this.renderRightDrawer();
        });
        listEl.appendChild(opt);
      }
      const spotBox = this.rightDrawer.querySelector("#spot-slot-box");
      if (activeEval && !activeEval.blocked && activeEval.spotAvailable) {
        const spotFeePreview = this.sim.evaluateRoute(contract, activeEval.route, true).spotFeeK;
        spotBox.innerHTML = `
        <label class="spot-toggle">
          <span><strong>Spot-Market Priority Slot</strong> (+$${spotFeePreview}k, saves ${activeEval.spotDaysSaved}d)</span>
          <input id="chk-spot" type="checkbox" ${this.useSpotPriority ? "checked" : ""} />
        </label>
      `;
        spotBox.querySelector("#chk-spot")?.addEventListener("change", (e) => {
          this.useSpotPriority = e.target.checked;
          this.audio.playSfx("click");
          this.renderRightDrawer();
        });
      }
      const btnDispatch = this.rightDrawer.querySelector("#btn-dispatch");
      if (!activeEval || activeEval.blocked) {
        btnDispatch.disabled = true;
        btnDispatch.textContent = "CORRIDOR BLOCKED";
      } else {
        btnDispatch.disabled = false;
        btnDispatch.textContent = `DISPATCH VESSEL ($${activeEval.totalCostK}k)`;
        btnDispatch.addEventListener("click", () => {
          const ok = this.sim.dispatchContract(contract.id, activeEval.route.id, this.useSpotPriority);
          if (ok) {
            if (this.sim.contracts.length > 0) {
              this.selectContract(this.sim.contracts[0].id);
            } else {
              this.clearSelection();
            }
          }
        });
      }
    }
    renderChokepointInspector(id) {
      const cp = this.sim.chokepoints[id];
      this.rightDrawer.classList.remove("hidden");
      const draftNow = cp.status === "LOW_WATER" ? cp.lowWaterDraftM : cp.normalDraftM;
      const statusColor = cp.status === "CLOSED" ? "#f43f5e" : cp.status === "NORMAL" ? "#34d399" : "#f59e0b";
      this.rightDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="drawer-title">${cp.name}</div>
          <div class="drawer-sub">Strategic Maritime Chokepoint Telemetry</div>
        </div>
        <button id="drawer-close" class="close-btn" type="button">&times;</button>
      </div>
      <div class="route-option" style="cursor:default;">
        <div class="ro-header">
          <span class="ro-name">STATUS</span>
          <span style="font-family:var(--font-display);font-size:13px;color:${statusColor};">${cp.status.replace("_", " ")}</span>
        </div>
        <div class="ro-grid" style="margin-top:6px;">
          <div>Base Toll: <strong>$${cp.baseFeeK}k</strong></div>
          <div>Max Draft: <strong>${draftNow}m</strong></div>
          <div>Queue Delay: <strong>+${cp.delayDays}d</strong></div>
          <div>Spot Slot: <strong>${cp.spotFeeK > 0 ? `$${cp.spotFeeK}k` : "N/A"}</strong></div>
        </div>
        <p style="font-size:11px;color:var(--text-dim);margin-top:8px;line-height:1.45;">${cp.statusDetail}</p>
      </div>
    `;
      this.rightDrawer.querySelector("#drawer-close")?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.clearSelection();
      });
    }
    showEndOverlay() {
      const snap = this.sim.getSnapshot();
      const kicker = document.getElementById("end-kicker");
      const title = document.getElementById("end-title");
      const desc = document.getElementById("end-desc");
      const sumBudget = document.getElementById("sum-budget");
      const sumOnTime = document.getElementById("sum-ontime");
      const sumDeliveries = document.getElementById("sum-deliveries");
      const sumScore = document.getElementById("sum-score");
      const won = snap.day >= snap.maxDays && snap.budgetK > -150 && snap.reputation > 0;
      kicker.textContent = won ? `DIRECTOR RATING: GRADE ${snap.grade}` : "SHIFT TERMINATED";
      title.textContent = won ? "SHIFT COMPLETE" : "OPERATIONS HALTED";
      desc.textContent = snap.endReason;
      sumBudget.textContent = snap.budgetK < 0 ? `-$${Math.abs(snap.budgetK)}k` : `$${snap.budgetK}k`;
      sumOnTime.textContent = `${snap.onTimeRate}%`;
      sumDeliveries.textContent = `${snap.deliveredOnTime} / ${snap.deliveredTotal}`;
      sumScore.textContent = String(snap.score);
      this.endOverlay.classList.remove("hidden");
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
    const sim = new FreightSimulation();
    const audio = new AudioController();
    void audio.preload();
    let hud;
    let phaserGame = null;
    const getScene = () => {
      if (!phaserGame) return null;
      return phaserGame.scene.getScene("RadarScene") ?? null;
    };
    hud = new HudController(sim, audio, getScene);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#040b14",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [RadarScene]
    };
    phaserGame = new import_phaser2.default.Game(config);
    phaserGame.scene.start("RadarScene", {
      sim,
      onSelectChokepoint: (id) => hud.selectChokepoint(id),
      onClearSelection: () => hud.clearSelection()
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        const snap = sim.getSnapshot();
        return {
          screen: snap.screen,
          score: snap.score,
          lives: snap.reputation,
          day: Math.round(snap.day * 10) / 10,
          budgetK: snap.budgetK,
          onTimeRate: snap.onTimeRate,
          activeVessels: snap.vessels.length,
          pendingContracts: snap.contracts.length,
          player: {
            reputation: snap.reputation,
            phase: snap.phase
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt, true);
        }
      },
      pause() {
        sim.setSpeed(0);
      },
      resume() {
        sim.setSpeed(1);
      },
      start() {
        hud.startShift();
      },
      dispatchFirst() {
        return hud.dispatchFirstContract();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU05SXdCTy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2dhbWUvYXVkaW8udHMiLCAiLi4vc3JjL2dhbWUvUmFkYXJTY2VuZS50cyIsICIuLi9zcmMvZ2FtZS93b3JsZERhdGEudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZ2FtZS9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2dhbWUvYXVkaW8nO1xuaW1wb3J0IHsgUmFkYXJTY2VuZSB9IGZyb20gJy4vZ2FtZS9SYWRhclNjZW5lJztcbmltcG9ydCB7IEZyZWlnaHRTaW11bGF0aW9uIH0gZnJvbSAnLi9nYW1lL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgT0ZMIGZvbnRzIGFyZSByZWFkeSBiZWZvcmUgUGhhc2VyIHJlbmRlcnMgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2ltID0gbmV3IEZyZWlnaHRTaW11bGF0aW9uKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcigpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBsZXQgaHVkITogSHVkQ29udHJvbGxlcjtcbiAgbGV0IHBoYXNlckdhbWU6IFBoYXNlci5HYW1lIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3QgZ2V0U2NlbmUgPSAoKTogUmFkYXJTY2VuZSB8IG51bGwgPT4ge1xuICAgIGlmICghcGhhc2VyR2FtZSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIChwaGFzZXJHYW1lLnNjZW5lLmdldFNjZW5lKCdSYWRhclNjZW5lJykgYXMgUmFkYXJTY2VuZSkgPz8gbnVsbDtcbiAgfTtcblxuICBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzaW0sIGF1ZGlvLCBnZXRTY2VuZSk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNDBiMTQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6ICcxMDAlJyxcbiAgICAgIGhlaWdodDogJzEwMCUnLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW1JhZGFyU2NlbmVdLFxuICB9O1xuXG4gIHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcbiAgcGhhc2VyR2FtZS5zY2VuZS5zdGFydCgnUmFkYXJTY2VuZScsIHtcbiAgICBzaW0sXG4gICAgb25TZWxlY3RDaG9rZXBvaW50OiAoaWQ6IGFueSkgPT4gaHVkLnNlbGVjdENob2tlcG9pbnQoaWQpLFxuICAgIG9uQ2xlYXJTZWxlY3Rpb246ICgpID0+IGh1ZC5jbGVhclNlbGVjdGlvbigpLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHNuYXAgPSBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogc25hcC5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzbmFwLnNjb3JlLFxuICAgICAgICBsaXZlczogc25hcC5yZXB1dGF0aW9uLFxuICAgICAgICBkYXk6IE1hdGgucm91bmQoc25hcC5kYXkgKiAxMCkgLyAxMCxcbiAgICAgICAgYnVkZ2V0Szogc25hcC5idWRnZXRLLFxuICAgICAgICBvblRpbWVSYXRlOiBzbmFwLm9uVGltZVJhdGUsXG4gICAgICAgIGFjdGl2ZVZlc3NlbHM6IHNuYXAudmVzc2Vscy5sZW5ndGgsXG4gICAgICAgIHBlbmRpbmdDb250cmFjdHM6IHNuYXAuY29udHJhY3RzLmxlbmd0aCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgcmVwdXRhdGlvbjogc25hcC5yZXB1dGF0aW9uLFxuICAgICAgICAgIHBoYXNlOiBzbmFwLnBoYXNlLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0LCB0cnVlKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnNldFNwZWVkKDApO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnNldFNwZWVkKDEpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBodWQuc3RhcnRTaGlmdCgpO1xuICAgIH0sXG4gICAgZGlzcGF0Y2hGaXJzdCgpIHtcbiAgICAgIHJldHVybiBodWQuZGlzcGF0Y2hGaXJzdENvbnRyYWN0KCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9ICdwaW5nJyB8ICdsb2NrX2luJyB8ICdhbGVydCcgfCAnY3Jpc2lzJyB8ICdhcnJpdmFsJyB8ICdwZW5hbHR5JyB8ICdjbGljayc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Nob2tlcG9pbnRfZnJlaWdodF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbV9yYWRhcjogJ2Fzc2V0cy9hdWRpby9iZ21fcmFkYXIubXAzJyxcbiAgICAgICAgcGluZzogJ2Fzc2V0cy9hdWRpby9waW5nLndhdicsXG4gICAgICAgIGxvY2tfaW46ICdhc3NldHMvYXVkaW8vbG9ja19pbi53YXYnLFxuICAgICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9hbGVydC53YXYnLFxuICAgICAgICBjcmlzaXM6ICdhc3NldHMvYXVkaW8vY3Jpc2lzLndhdicsXG4gICAgICAgIGFycml2YWw6ICdhc3NldHMvYXVkaW8vYXJyaXZhbC53YXYnLFxuICAgICAgICBwZW5hbHR5OiAnYXNzZXRzL2F1ZGlvL3BlbmFsdHkud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIGVudmlyb25tZW50cyB3aXRob3V0IGF1ZGlvIGRldmljZVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ21fcmFkYXInLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gdW5sb2NrIGVycm9ycyBpbiBoZWFkbGVzcyBicm93c2Vyc1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC42NSxcbiAgICAgICAgcmF0ZTogb3B0cz8ucmF0ZSA/PyAxLjAsXG4gICAgICAgIGppdHRlcjogMC4wNCxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFuZXh0ICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENob2tlcG9pbnRJZCwgUG9ydElkLCBSYWRhclBpbmdFdmVudCwgUm91dGVEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBGcmVpZ2h0U2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDT05USU5FTlRfUE9MWUdPTlMsIGdldFJvdXRlc0JldHdlZW4sIGxvbkxhdFRvTm9ybSwgUE9SVFMsIHNhbXBsZVJvdXRlUG9zaXRpb24gfSBmcm9tICcuL3dvcmxkRGF0YSc7XG5cbmludGVyZmFjZSBMaXZlUGluZyB7XG4gIGxvbjogbnVtYmVyO1xuICBsYXQ6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIG1heEFnZTogbnVtYmVyO1xuICBsYWJlbD86IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEFtYmllbnREZW1vU2hpcCB7XG4gIHJvdXRlOiBSb3V0ZURlZjtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgdGV4dHVyZTogc3RyaW5nO1xufVxuXG5jb25zdCBDT0xPUl9NQVA6IFJlY29yZDxSYWRhclBpbmdFdmVudFsnY29sb3InXSwgbnVtYmVyPiA9IHtcbiAgY3lhbjogMHgyMmQzZWUsXG4gIGFtYmVyOiAweGY1OWUwYixcbiAgcmVkOiAweGY0M2Y1ZSxcbiAgZ3JlZW46IDB4MzRkMzk5LFxuICBtYWdlbnRhOiAweGU4NzlmOSxcbn07XG5cbmV4cG9ydCBjbGFzcyBSYWRhclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBGcmVpZ2h0U2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBvblNlbGVjdENob2tlcG9pbnQ/OiAoaWQ6IENob2tlcG9pbnRJZCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbkNsZWFyU2VsZWN0aW9uPzogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIGJnSW1hZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWFwR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGFuZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGR5bmFtaWNHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHBvcnRMYWJlbHM6IE1hcDxQb3J0SWQsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBjaG9rZXBvaW50U3ByaXRlczogTWFwPENob2tlcG9pbnRJZCwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBjaG9rZXBvaW50TGFiZWxzOiBNYXA8Q2hva2Vwb2ludElkLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgdmVzc2VsU3ByaXRlczogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBkZW1vU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBkZW1vU2hpcHM6IEFtYmllbnREZW1vU2hpcFtdID0gW107XG5cbiAgcHJpdmF0ZSBwcmV2aWV3Um91dGVzOiBSb3V0ZURlZltdID0gW107XG4gIHByaXZhdGUgaGlnaGxpZ2h0ZWRSb3V0ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFBvcnRPcmlnaW46IFBvcnRJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkUG9ydERlc3Q6IFBvcnRJZCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcGluZ3M6IExpdmVQaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSByYWRhckFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcblxuICAvLyBNYXAgdmlld3BvcnQgcmVjdCBpbiBjYW52YXMgcGl4ZWxzXG4gIHByaXZhdGUgbWFwUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMTI4MCwgaDogNzIwIH07XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBwaW5nSGFuZGxlcj86IChldjogUmFkYXJQaW5nRXZlbnQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdSYWRhclNjZW5lJyB9KTtcbiAgfVxuXG4gIGluaXQoZGF0YToge1xuICAgIHNpbTogRnJlaWdodFNpbXVsYXRpb247XG4gICAgb25TZWxlY3RDaG9rZXBvaW50PzogKGlkOiBDaG9rZXBvaW50SWQpID0+IHZvaWQ7XG4gICAgb25DbGVhclNlbGVjdGlvbj86ICgpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IGRhdGEuc2ltO1xuICAgIHRoaXMub25TZWxlY3RDaG9rZXBvaW50ID0gZGF0YS5vblNlbGVjdENob2tlcG9pbnQ7XG4gICAgdGhpcy5vbkNsZWFyU2VsZWN0aW9uID0gZGF0YS5vbkNsZWFyU2VsZWN0aW9uO1xuICAgIHRoaXMucGluZ3MgPSBbXTtcbiAgICB0aGlzLnByZXZpZXdSb3V0ZXMgPSBbXTtcbiAgICB0aGlzLmhpZ2hsaWdodGVkUm91dGVJZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFBvcnRPcmlnaW4gPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWRQb3J0RGVzdCA9IG51bGw7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb2NlYW5fcmFkYXInLCAnYXNzZXRzL2JhY2tncm91bmRzL29jZWFuX3JhZGFyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udGFpbmVyX3NoaXAnLCAnYXNzZXRzL3Nwcml0ZXMvY29udGFpbmVyX3NoaXAucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdncmFpbl90YW5rZXInLCAnYXNzZXRzL3Nwcml0ZXMvZ3JhaW5fdGFua2VyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZWxlY3Ryb25pY3NfZXhwcmVzcycsICdhc3NldHMvc3ByaXRlcy9lbGVjdHJvbmljc19leHByZXNzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FuYWxfbG9jaycsICdhc3NldHMvc3ByaXRlcy9jYW5hbF9sb2NrLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJhY2tncm91bmRDb2xvcignIzA0MGIxNCcpO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ29jZWFuX3JhZGFyJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXRBbHBoYSgwLjUyKS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLm1hcEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICB0aGlzLmxhbmVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5keW5hbWljR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuXG4gICAgLy8gUG9ydCBsYWJlbHNcbiAgICB0aGlzLnBvcnRMYWJlbHMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHBvcnQgb2YgT2JqZWN0LnZhbHVlcyhQT1JUUykpIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIHBvcnQubmFtZS50b1VwcGVyQ2FzZSgpLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogXCInQ2hha3JhIFBldGNoJywgc2Fucy1zZXJpZlwiLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjZTJmMWY4JyxcbiAgICAgICAgICBzdHJva2U6ICcjMDQwYjE0JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICB0aGlzLnBvcnRMYWJlbHMuc2V0KHBvcnQuaWQsIHR4dCk7XG4gICAgfVxuXG4gICAgLy8gQ2hva2Vwb2ludCBsb2NrIHNwcml0ZXMgJiBsYWJlbHNcbiAgICB0aGlzLmNob2tlcG9pbnRTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5jaG9rZXBvaW50TGFiZWxzLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBjcCBvZiBPYmplY3QudmFsdWVzKHRoaXMuc2ltLmNob2tlcG9pbnRzKSkge1xuICAgICAgY29uc3QgaWNvbiA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAnY2FuYWxfbG9jaycpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg3KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgICBpY29uLm9uKCdwb2ludGVyZG93bicsIChfcHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgX3g6IG51bWJlciwgX3k6IG51bWJlciwgZXY6IFBoYXNlci5UeXBlcy5JbnB1dC5FdmVudERhdGEpID0+IHtcbiAgICAgICAgZXYuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMub25TZWxlY3RDaG9rZXBvaW50Py4oY3AuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGNwLm5hbWUucmVwbGFjZSgnU3RyYWl0IG9mICcsICcnKS5yZXBsYWNlKCcgQ2FuYWwnLCAnJykudG9VcHBlckNhc2UoKSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6IFwiJ1NwYWNlIE1vbm8nLCBtb25vc3BhY2VcIixcbiAgICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzY3ZThmOScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA0MGIxNCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgICB0aGlzLmNob2tlcG9pbnRTcHJpdGVzLnNldChjcC5pZCwgaWNvbik7XG4gICAgICB0aGlzLmNob2tlcG9pbnRMYWJlbHMuc2V0KGNwLmlkLCBsYmwpO1xuICAgIH1cblxuICAgIC8vIENsaWNraW5nIGVtcHR5IG9jZWFuIGNsZWFycyBhY3RpdmUgcm91dGUvY2hva2Vwb2ludCBkcmF3ZXJcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMub25DbGVhclNlbGVjdGlvbj8uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBbWJpZW50IGRlbW8gc2hpcHMgZm9yIHRoZSBhbmltYXRlZCBUaXRsZSBzY3JlZW5cbiAgICB0aGlzLmRlbW9TcHJpdGVzLmZvckVhY2goKHMpID0+IHMuZGVzdHJveSgpKTtcbiAgICB0aGlzLmRlbW9TcHJpdGVzID0gW107XG4gICAgY29uc3QgZGVtb1NwZWNzOiBbUG9ydElkLCBQb3J0SWQsIHN0cmluZywgbnVtYmVyXVtdID0gW1xuICAgICAgWydzaGFuZ2hhaScsICdyb3R0ZXJkYW0nLCAnY29udGFpbmVyX3NoaXAnLCAwLjE1XSxcbiAgICAgIFsnbG9zX2FuZ2VsZXMnLCAncm90dGVyZGFtJywgJ2dyYWluX3RhbmtlcicsIDAuNDVdLFxuICAgICAgWydzaGFuZ2hhaScsICduZXdfeW9yaycsICdlbGVjdHJvbmljc19leHByZXNzJywgMC43Ml0sXG4gICAgICBbJ3NhbnRvcycsICdzaGFuZ2hhaScsICdncmFpbl90YW5rZXInLCAwLjNdLFxuICAgIF07XG4gICAgdGhpcy5kZW1vU2hpcHMgPSBkZW1vU3BlY3NcbiAgICAgIC5tYXAoKFtmcm9tLCB0bywgdGV4dHVyZSwgcHJvZ3Jlc3NdKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvdXRlID0gZ2V0Um91dGVzQmV0d2Vlbihmcm9tLCB0bylbMF07XG4gICAgICAgIGlmICghcm91dGUpIHJldHVybiBudWxsO1xuICAgICAgICBjb25zdCBzcHIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCB0ZXh0dXJlKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDUpLnNldEFscGhhKDAuODUpO1xuICAgICAgICB0aGlzLmRlbW9TcHJpdGVzLnB1c2goc3ByKTtcbiAgICAgICAgcmV0dXJuIHsgcm91dGUsIHByb2dyZXNzLCBzcGVlZDogMC4wMTgsIHRleHR1cmUgfTtcbiAgICAgIH0pXG4gICAgICAuZmlsdGVyKCh4KTogeCBpcyBBbWJpZW50RGVtb1NoaXAgPT4geCAhPT0gbnVsbCk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gc2ltdWxhdGlvbiByYWRhciBwaW5nc1xuICAgIHRoaXMucGluZ0hhbmRsZXIgPSAoZXY6IFJhZGFyUGluZ0V2ZW50KSA9PiB7XG4gICAgICB0aGlzLnBpbmdzLnB1c2goe1xuICAgICAgICBsb246IGV2LmxvbixcbiAgICAgICAgbGF0OiBldi5sYXQsXG4gICAgICAgIGNvbG9yOiBDT0xPUl9NQVBbZXYuY29sb3JdID8/IDB4MjJkM2VlLFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogZXYuY29sb3IgPT09ICdyZWQnID8gMi40IDogMS43LFxuICAgICAgICBsYWJlbDogZXYubGFiZWwsXG4gICAgICB9KTtcbiAgICB9O1xuICAgIHRoaXMuc2ltLm9uKCdyYWRhclBpbmcnLCB0aGlzLnBpbmdIYW5kbGVyKTtcblxuICAgIC8vIExheW91dCBvbmNlIGFuZCBsaXN0ZW4gZm9yIHJlc3BvbnNpdmUgdmlld3BvcnQgcmVzaXplc1xuICAgIHRoaXMucmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMubGF5b3V0QW5kUmVkcmF3U3RhdGljKCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmxheW91dEFuZFJlZHJhd1N0YXRpYygpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLnBpbmdIYW5kbGVyKSB0aGlzLnNpbS5vZmYoJ3JhZGFyUGluZycsIHRoaXMucGluZ0hhbmRsZXIpO1xuICAgICAgdGhpcy52ZXNzZWxTcHJpdGVzLmZvckVhY2goKHMpID0+IHMuZGVzdHJveSgpKTtcbiAgICAgIHRoaXMudmVzc2VsU3ByaXRlcy5jbGVhcigpO1xuICAgIH0pO1xuICB9XG5cbiAgc2V0Um91dGVQcmV2aWV3KFxuICAgIHJvdXRlczogUm91dGVEZWZbXSxcbiAgICBoaWdobGlnaHRlZFJvdXRlSWQ6IHN0cmluZyB8IG51bGwsXG4gICAgb3JpZ2luOiBQb3J0SWQgfCBudWxsLFxuICAgIGRlc3Q6IFBvcnRJZCB8IG51bGxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5wcmV2aWV3Um91dGVzID0gcm91dGVzO1xuICAgIHRoaXMuaGlnaGxpZ2h0ZWRSb3V0ZUlkID0gaGlnaGxpZ2h0ZWRSb3V0ZUlkO1xuICAgIHRoaXMuc2VsZWN0ZWRQb3J0T3JpZ2luID0gb3JpZ2luO1xuICAgIHRoaXMuc2VsZWN0ZWRQb3J0RGVzdCA9IGRlc3Q7XG4gIH1cblxuICBwcml2YXRlIHByb2plY3QobG9uOiBudW1iZXIsIGxhdDogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IG54LCBueSB9ID0gbG9uTGF0VG9Ob3JtKGxvbiwgbGF0KTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5tYXBSZWN0LnggKyBueCAqIHRoaXMubWFwUmVjdC53LFxuICAgICAgeTogdGhpcy5tYXBSZWN0LnkgKyBueSAqIHRoaXMubWFwUmVjdC5oLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGxheW91dEFuZFJlZHJhd1N0YXRpYygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyB0aGlzLmJnSW1hZ2Uud2lkdGgsIGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gUmVzZXJ2ZSBjbGVhbiBzYWZlIG1hcmdpbnMgZm9yIHRvcCBiYXIgYW5kIGJvdHRvbSB0aWNrZXIgd2hpbGUga2VlcGluZyBtYXAgc3BhY2lvdXNcbiAgICBjb25zdCBwYWRUb3AgPSBNYXRoLm1heCg1OCwgaCAqIDAuMDkpO1xuICAgIGNvbnN0IHBhZEJvdHRvbSA9IE1hdGgubWF4KDQwLCBoICogMC4wNjUpO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgxNiwgdyAqIDAuMDIpO1xuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDMwMCwgdyAtIHBhZFggKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMDAsIGggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuXG4gICAgLy8gTWFpbnRhaW4gbmF0dXJhbCAyLjE1OjEgZ2xvYmFsIG1hcCBhc3BlY3QgcmF0aW8gaW5zaWRlIGF2YWlsYWJsZSBzcGFjZVxuICAgIGNvbnN0IHRhcmdldEFzcGVjdCA9IDIuMTU7XG4gICAgbGV0IG1hcFcgPSBhdmFpbFc7XG4gICAgbGV0IG1hcEggPSBtYXBXIC8gdGFyZ2V0QXNwZWN0O1xuICAgIGlmIChtYXBIID4gYXZhaWxIKSB7XG4gICAgICBtYXBIID0gYXZhaWxIO1xuICAgICAgbWFwVyA9IG1hcEggKiB0YXJnZXRBc3BlY3Q7XG4gICAgfVxuXG4gICAgdGhpcy5tYXBSZWN0ID0ge1xuICAgICAgeDogKHcgLSBtYXBXKSAqIDAuNSxcbiAgICAgIHk6IHBhZFRvcCArIChhdmFpbEggLSBtYXBIKSAqIDAuNSxcbiAgICAgIHc6IG1hcFcsXG4gICAgICBoOiBtYXBILFxuICAgIH07XG5cbiAgICB0aGlzLmRyYXdTdGF0aWNXb3JsZE1hcCgpO1xuICAgIHRoaXMucG9zaXRpb25MYWJlbHNBbmRMb2NrcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGljV29ybGRNYXAoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMubWFwR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gU3VidGxlIHJhZGFyIGxhdGl0dWRlL2xvbmdpdHVkZSBncmF0aWN1bGVcbiAgICBnLmxpbmVTdHlsZSgxLCAweDEyMzI0YywgMC4zNik7XG4gICAgZm9yIChsZXQgbG9uID0gLTE1MDsgbG9uIDw9IDE1MDsgbG9uICs9IDMwKSB7XG4gICAgICBjb25zdCB0b3AgPSB0aGlzLnByb2plY3QobG9uLCA3NCk7XG4gICAgICBjb25zdCBib3QgPSB0aGlzLnByb2plY3QobG9uLCAtNjApO1xuICAgICAgZy5saW5lQmV0d2Vlbih0b3AueCwgdG9wLnksIGJvdC54LCBib3QueSk7XG4gICAgfVxuICAgIGZvciAobGV0IGxhdCA9IC00MDsgbGF0IDw9IDYwOyBsYXQgKz0gMjApIHtcbiAgICAgIGNvbnN0IGxlZnQgPSB0aGlzLnByb2plY3QoLTE4MCwgbGF0KTtcbiAgICAgIGNvbnN0IHJpZ2h0ID0gdGhpcy5wcm9qZWN0KDE4MCwgbGF0KTtcbiAgICAgIGcubGluZUJldHdlZW4obGVmdC54LCBsZWZ0LnksIHJpZ2h0LngsIHJpZ2h0LnkpO1xuICAgIH1cblxuICAgIC8vIEVxdWF0b3Igc2xpZ2h0bHkgYnJpZ2h0ZXJcbiAgICBjb25zdCBlcUwgPSB0aGlzLnByb2plY3QoLTE4MCwgMCk7XG4gICAgY29uc3QgZXFSID0gdGhpcy5wcm9qZWN0KDE4MCwgMCk7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgxZDVmN2EsIDAuNDUpO1xuICAgIGcubGluZUJldHdlZW4oZXFMLngsIGVxTC55LCBlcVIueCwgZXFSLnkpO1xuXG4gICAgLy8gQ29udGluZW50czogY3Jpc3AgZGFyayBzbGF0ZSBmaWxsICsgbHVtaW5vdXMgdGVhbC9jeWFuIGNvYXN0bGluZXNcbiAgICBmb3IgKGNvbnN0IHBvbHkgb2YgQ09OVElORU5UX1BPTFlHT05TKSB7XG4gICAgICBjb25zdCBwdHMgPSBwb2x5Lm1hcCgoW2xvbiwgbGF0XSkgPT4gdGhpcy5wcm9qZWN0KGxvbiwgbGF0KSk7XG4gICAgICBnLmZpbGxTdHlsZSgweDEwMjUzYiwgMC45NCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSBnLmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcblxuICAgICAgZy5saW5lU3R5bGUoMS42LCAweDJlYzRlNiwgMC44NSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBGYWludCBhbWJpZW50IG1hcml0aW1lIHRydW5rIG5ldHdvcmtcbiAgICBjb25zdCBsZyA9IHRoaXMubGFuZUdyYXBoaWNzO1xuICAgIGxnLmNsZWFyKCk7XG4gICAgY29uc3QgdHJ1bmtQYWlyczogW1BvcnRJZCwgUG9ydElkXVtdID0gW1xuICAgICAgWydzaGFuZ2hhaScsICdyb3R0ZXJkYW0nXSxcbiAgICAgIFsnc2hhbmdoYWknLCAnbmV3X3lvcmsnXSxcbiAgICAgIFsnbG9zX2FuZ2VsZXMnLCAncm90dGVyZGFtJ10sXG4gICAgICBbJ3NhbnRvcycsICdzaGFuZ2hhaSddLFxuICAgICAgWydqZWJlbF9hbGknLCAncm90dGVyZGFtJ10sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFthLCBiXSBvZiB0cnVua1BhaXJzKSB7XG4gICAgICBmb3IgKGNvbnN0IHJvdXRlIG9mIGdldFJvdXRlc0JldHdlZW4oYSwgYikpIHtcbiAgICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShsZywgcm91dGUud2F5cG9pbnRzLCAxLjIsIDB4MWE2Yjg1LCAwLjQyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uTGFiZWxzQW5kTG9ja3MoKTogdm9pZCB7XG4gICAgY29uc3QgaWNvblNjYWxlID0gTWF0aC5tYXgoMC4wODUsIE1hdGgubWluKDAuMTM1LCB0aGlzLm1hcFJlY3QudyAvIDk1MDApKTtcblxuICAgIGZvciAoY29uc3QgcG9ydCBvZiBPYmplY3QudmFsdWVzKFBPUlRTKSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucHJvamVjdChwb3J0LmxvbiwgcG9ydC5sYXQpO1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5wb3J0TGFiZWxzLmdldChwb3J0LmlkKTtcbiAgICAgIGlmIChsYmwpIHtcbiAgICAgICAgY29uc3QgeU9mZiA9IHBvcnQuaWQgPT09ICdzaW5nYXBvcmUnID8gMTIgOiA5O1xuICAgICAgICBsYmwuc2V0UG9zaXRpb24ocC54LCBwLnkgKyB5T2ZmKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNwIG9mIE9iamVjdC52YWx1ZXModGhpcy5zaW0uY2hva2Vwb2ludHMpKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wcm9qZWN0KGNwLmxvbiwgY3AubGF0KTtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuY2hva2Vwb2ludFNwcml0ZXMuZ2V0KGNwLmlkKTtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuY2hva2Vwb2ludExhYmVscy5nZXQoY3AuaWQpO1xuICAgICAgaWYgKHNwcikge1xuICAgICAgICBzcHIuc2V0UG9zaXRpb24ocC54LCBwLnkpLnNldFNjYWxlKGljb25TY2FsZSk7XG4gICAgICB9XG4gICAgICBpZiAobGJsKSB7XG4gICAgICAgIGxibC5zZXRQb3NpdGlvbihwLngsIHAueSAtIDE2KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0cm9rZVBvbHlsaW5lKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB3YXlwb2ludHM6IFtudW1iZXIsIG51bWJlcl1bXSxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBnLmxpbmVTdHlsZSh3aWR0aCwgY29sb3IsIGFscGhhKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHdheXBvaW50cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IFtsb24xLCBsYXQxXSA9IHdheXBvaW50c1tpXTtcbiAgICAgIGNvbnN0IFtsb24yLCBsYXQyXSA9IHdheXBvaW50c1tpICsgMV07XG4gICAgICBpZiAoTWF0aC5hYnMobG9uMiAtIGxvbjEpID4gMTgwKSBjb250aW51ZTsgLy8gYW50aW1lcmlkaWFuIGp1bXBcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnByb2plY3QobG9uMSwgbGF0MSk7XG4gICAgICBjb25zdCBiID0gdGhpcy5wcm9qZWN0KGxvbjIsIGxhdDIpO1xuICAgICAgZy5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZFNlYyArPSBkdDtcbiAgICB0aGlzLnJhZGFyQW5nbGUgPSAodGhpcy5yYWRhckFuZ2xlICsgZHQgKiAwLjQyKSAlIChNYXRoLlBJICogMik7XG5cbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0R5bmFtaWNSYWRhckxheWVyKGR0KTtcbiAgICB0aGlzLnN5bmNWZXNzZWxTcHJpdGVzKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R5bmFtaWNSYWRhckxheWVyKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5keW5hbWljR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gMS4gU3VidGxlIHJvdGF0aW5nIHJhZGFyIHN3ZWVwIGNvbmUgY2VudGVyZWQgb24gdGhlIG1hcFxuICAgIGNvbnN0IGN4ID0gdGhpcy5tYXBSZWN0LnggKyB0aGlzLm1hcFJlY3QudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMubWFwUmVjdC55ICsgdGhpcy5tYXBSZWN0LmggKiAwLjU7XG4gICAgY29uc3Qgc3dlZXBSID0gTWF0aC5oeXBvdCh0aGlzLm1hcFJlY3QudywgdGhpcy5tYXBSZWN0LmgpICogMC41MjtcbiAgICBnLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4wMzIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3gsIGN5KTtcbiAgICBnLmFyYyhjeCwgY3ksIHN3ZWVwUiwgdGhpcy5yYWRhckFuZ2xlIC0gMC4zNSwgdGhpcy5yYWRhckFuZ2xlLCBmYWxzZSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5saW5lU3R5bGUoMS4yLCAweDIyZDNlZSwgMC4xNCk7XG4gICAgZy5saW5lQmV0d2VlbihjeCwgY3ksIGN4ICsgTWF0aC5jb3ModGhpcy5yYWRhckFuZ2xlKSAqIHN3ZWVwUiwgY3kgKyBNYXRoLnNpbih0aGlzLnJhZGFyQW5nbGUpICogc3dlZXBSKTtcblxuICAgIC8vIDIuIEFjdGl2ZSBTdG9ybSAvIFR5cGhvb24gUmFkYXIgQ2VsbHNcbiAgICBmb3IgKGNvbnN0IHN0IG9mIE9iamVjdC52YWx1ZXModGhpcy5zaW0uc3Rvcm1zKSkge1xuICAgICAgaWYgKCFzdC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY2VudGVyID0gdGhpcy5wcm9qZWN0KHN0Lmxvbiwgc3QubGF0KTtcbiAgICAgIGNvbnN0IGVkZ2UgPSB0aGlzLnByb2plY3Qoc3QubG9uICsgc3QucmFkaXVzRGVnLCBzdC5sYXQpO1xuICAgICAgY29uc3QgclB4ID0gTWF0aC5hYnMoZWRnZS54IC0gY2VudGVyLngpO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjg4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogNC41KSAqIDAuMTI7XG5cbiAgICAgIGcuZmlsbFN0eWxlKDB4ZjU5ZTBiLCAwLjE0KTtcbiAgICAgIGcuZmlsbENpcmNsZShjZW50ZXIueCwgY2VudGVyLnksIHJQeCAqIHB1bHNlKTtcbiAgICAgIGcubGluZVN0eWxlKDEuOCwgMHhmNTllMGIsIDAuNjUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoY2VudGVyLngsIGNlbnRlci55LCByUHggKiBwdWxzZSk7XG4gICAgICBnLmxpbmVTdHlsZSgxLjIsIDB4ZjQzZjVlLCAwLjQ1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGNlbnRlci54LCBjZW50ZXIueSwgclB4ICogMC41OCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQWN0aXZlIHZlc3NlbHMnIGdsb3dpbmcgY29ycmlkb3IgdHJhaWxzXG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMuc2ltLnZlc3NlbHMpIHtcbiAgICAgIGNvbnN0IGNvbCA9XG4gICAgICAgIHYuY29udHJhY3QuY2FyZ29UeXBlID09PSAnZWxlY3Ryb25pY3MnXG4gICAgICAgICAgPyAweGU4NzlmOVxuICAgICAgICAgIDogdi5jb250cmFjdC5jYXJnb1R5cGUgPT09ICdncmFpbidcbiAgICAgICAgICAgID8gMHhmNTllMGJcbiAgICAgICAgICAgIDogMHgyMmQzZWU7XG4gICAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKGcsIHYucm91dGUud2F5cG9pbnRzLCAxLjgsIGNvbCwgMC4zNCk7XG4gICAgfVxuXG4gICAgLy8gNC4gUm91dGUgcHJldmlldyBjb3JyaWRvcnMgd2hlbiBhIGNvbnRyYWN0IGlzIHNlbGVjdGVkXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucHJldmlld1JvdXRlcykge1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHIuaWQgPT09IHRoaXMuaGlnaGxpZ2h0ZWRSb3V0ZUlkO1xuICAgICAgaWYgKGlzU2VsZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCByLndheXBvaW50cywgNS41LCAweDIyZDNlZSwgMC4yMik7XG4gICAgICAgIHRoaXMuc3Ryb2tlUG9seWxpbmUoZywgci53YXlwb2ludHMsIDIuNCwgMHg2N2U4ZjksIDAuOTUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShnLCByLndheXBvaW50cywgMS41LCAweDM4YmRmOCwgMC40Mik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gUG9ydCBiZWFjb25zXG4gICAgZm9yIChjb25zdCBwb3J0IG9mIE9iamVjdC52YWx1ZXMoUE9SVFMpKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wcm9qZWN0KHBvcnQubG9uLCBwb3J0LmxhdCk7XG4gICAgICBjb25zdCBpc09yaWdpbiA9IHBvcnQuaWQgPT09IHRoaXMuc2VsZWN0ZWRQb3J0T3JpZ2luO1xuICAgICAgY29uc3QgaXNEZXN0ID0gcG9ydC5pZCA9PT0gdGhpcy5zZWxlY3RlZFBvcnREZXN0O1xuICAgICAgaWYgKGlzT3JpZ2luIHx8IGlzRGVzdCkge1xuICAgICAgICBjb25zdCByaW5nUiA9IDEwICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogNikgKiAzO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCBpc09yaWdpbiA/IDB4MjJkM2VlIDogMHgzNGQzOTksIDAuOSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCByaW5nUik7XG4gICAgICB9XG4gICAgICBnLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4yNSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIDcpO1xuICAgICAgZy5maWxsU3R5bGUoMHhlMmYxZjgsIDAuOTgpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCAzLjIpO1xuICAgIH1cblxuICAgIC8vIDYuIENob2tlcG9pbnQgcHVsc2luZyBzdGF0dXMgcmluZ3NcbiAgICBmb3IgKGNvbnN0IGNwIG9mIE9iamVjdC52YWx1ZXModGhpcy5zaW0uY2hva2Vwb2ludHMpKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wcm9qZWN0KGNwLmxvbiwgY3AubGF0KTtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuY2hva2Vwb2ludFNwcml0ZXMuZ2V0KGNwLmlkKTtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuY2hva2Vwb2ludExhYmVscy5nZXQoY3AuaWQpO1xuXG4gICAgICBpZiAoY3Auc3RhdHVzID09PSAnQ0xPU0VEJykge1xuICAgICAgICBjb25zdCBwdWxzZSA9ICh0aGlzLmVsYXBzZWRTZWMgKiAxLjQpICUgMTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi40LCAweGY0M2Y1ZSwgMSAtIHB1bHNlKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUocC54LCBwLnksIDEyICsgcHVsc2UgKiAyNik7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4ZjQzZjVlLCAwLjkpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTUpO1xuICAgICAgICBzcHI/LnNldFRpbnQoMHhmZjZiODEpO1xuICAgICAgICBsYmw/LnNldENvbG9yKCcjZmRhNGFmJyk7XG4gICAgICB9IGVsc2UgaWYgKGNwLnN0YXR1cyAhPT0gJ05PUk1BTCcpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAodGhpcy5lbGFwc2VkU2VjICogMS4wKSAlIDE7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4ZjU5ZTBiLCAwLjkgLSBwdWxzZSAqIDAuODUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTIgKyBwdWxzZSAqIDIwKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMS42LCAweGY1OWUwYiwgMC44NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCAxNCk7XG4gICAgICAgIHNwcj8uc2V0VGludCgweGZiYmYyNCk7XG4gICAgICAgIGxibD8uc2V0Q29sb3IoJyNmZGU2OGEnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcubGluZVN0eWxlKDEuMiwgMHgyMmQzZWUsIDAuNDUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTMpO1xuICAgICAgICBzcHI/LmNsZWFyVGludCgpO1xuICAgICAgICBsYmw/LnNldENvbG9yKCcjNjdlOGY5Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNy4gRXhwYW5kaW5nIFJhZGFyIFBpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHBpbmcgPSB0aGlzLnBpbmdzW2ldO1xuICAgICAgcGluZy5hZ2UgKz0gZHQ7XG4gICAgICBpZiAocGluZy5hZ2UgPj0gcGluZy5tYXhBZ2UpIHtcbiAgICAgICAgdGhpcy5waW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgdCA9IHBpbmcuYWdlIC8gcGluZy5tYXhBZ2U7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnByb2plY3QocGluZy5sb24sIHBpbmcubGF0KTtcbiAgICAgIGcubGluZVN0eWxlKDIuMiwgcGluZy5jb2xvciwgKDEgLSB0KSAqIDAuOTUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUocG9zLngsIHBvcy55LCA4ICsgdCAqIDQ0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNWZXNzZWxTcHJpdGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaGlwU2NhbGUgPSBNYXRoLm1heCgwLjExLCBNYXRoLm1pbigwLjE3NSwgdGhpcy5tYXBSZWN0LncgLyA3MjAwKSk7XG5cbiAgICAvLyBUaXRsZS1zY3JlZW4gYW1iaWVudCBkZW1vIHNoaXBzXG4gICAgY29uc3Qgc2hvd0RlbW8gPSB0aGlzLnNpbS5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmRlbW9TaGlwcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZGVtb1NoaXBzW2ldO1xuICAgICAgY29uc3Qgc3ByID0gdGhpcy5kZW1vU3ByaXRlc1tpXTtcbiAgICAgIHNwci5zZXRWaXNpYmxlKHNob3dEZW1vKTtcbiAgICAgIGlmIChzaG93RGVtbykge1xuICAgICAgICBkLnByb2dyZXNzID0gKGQucHJvZ3Jlc3MgKyBkdCAqIGQuc3BlZWQpICUgMTtcbiAgICAgICAgY29uc3QgcG9zID0gc2FtcGxlUm91dGVQb3NpdGlvbihkLnJvdXRlLndheXBvaW50cywgZC5wcm9ncmVzcyk7XG4gICAgICAgIGNvbnN0IHB0ID0gdGhpcy5wcm9qZWN0KHBvcy5sb24sIHBvcy5sYXQpO1xuICAgICAgICBzcHIuc2V0UG9zaXRpb24ocHQueCwgcHQueSkuc2V0Um90YXRpb24ocG9zLmhlYWRpbmdSYWQpLnNldFNjYWxlKHNoaXBTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIHNpbXVsYXRpb24gdmVzc2Vsc1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLnNpbS52ZXNzZWxzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKHYuaWQpO1xuICAgICAgbGV0IHNwciA9IHRoaXMudmVzc2VsU3ByaXRlcy5nZXQodi5pZCk7XG4gICAgICBpZiAoIXNwcikge1xuICAgICAgICBjb25zdCB0ZXggPVxuICAgICAgICAgIHYuY29udHJhY3QuY2FyZ29UeXBlID09PSAnZWxlY3Ryb25pY3MnXG4gICAgICAgICAgICA/ICdlbGVjdHJvbmljc19leHByZXNzJ1xuICAgICAgICAgICAgOiB2LmNvbnRyYWN0LmNhcmdvVHlwZSA9PT0gJ2dyYWluJ1xuICAgICAgICAgICAgICA/ICdncmFpbl90YW5rZXInXG4gICAgICAgICAgICAgIDogJ2NvbnRhaW5lcl9zaGlwJztcbiAgICAgICAgc3ByID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDgpO1xuICAgICAgICB0aGlzLnZlc3NlbFNwcml0ZXMuc2V0KHYuaWQsIHNwcik7XG4gICAgICB9XG4gICAgICBjb25zdCBwdCA9IHRoaXMucHJvamVjdCh2Lmxvbiwgdi5sYXQpO1xuICAgICAgc3ByLnNldFBvc2l0aW9uKHB0LngsIHB0LnkpLnNldFJvdGF0aW9uKHYuaGVhZGluZ1JhZCkuc2V0U2NhbGUoc2hpcFNjYWxlKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgc3ByXSBvZiB0aGlzLnZlc3NlbFNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMudmVzc2VsU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IENob2tlcG9pbnRJZCwgQ2hva2Vwb2ludFN0YXRlLCBQb3J0RGVmLCBQb3J0SWQsIFJvdXRlRGVmLCBTdG9ybVpvbmVJZCwgU3Rvcm1ab25lU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNQVBfTE9OX01JTiA9IC0xODA7XG5leHBvcnQgY29uc3QgTUFQX0xPTl9NQVggPSAxODA7XG5leHBvcnQgY29uc3QgTUFQX0xBVF9NSU4gPSAtNjA7XG5leHBvcnQgY29uc3QgTUFQX0xBVF9NQVggPSA3NDtcblxuLyoqIENvbnZlcnQgZ2VvZ3JhcGhpYyBbbG9uLCBsYXRdIGludG8gbm9ybWFsaXplZCBbMC4uMSwgMC4uMV0gbWFwIGNvb3JkaW5hdGVzLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGxvbkxhdFRvTm9ybShsb246IG51bWJlciwgbGF0OiBudW1iZXIpOiB7IG54OiBudW1iZXI7IG55OiBudW1iZXIgfSB7XG4gIGNvbnN0IG54ID0gKGxvbiAtIE1BUF9MT05fTUlOKSAvIChNQVBfTE9OX01BWCAtIE1BUF9MT05fTUlOKTtcbiAgY29uc3QgbnkgPSAoTUFQX0xBVF9NQVggLSBsYXQpIC8gKE1BUF9MQVRfTUFYIC0gTUFQX0xBVF9NSU4pO1xuICByZXR1cm4geyBueCwgbnkgfTtcbn1cblxuZXhwb3J0IGNvbnN0IFBPUlRTOiBSZWNvcmQ8UG9ydElkLCBQb3J0RGVmPiA9IHtcbiAgbG9zX2FuZ2VsZXM6IHsgaWQ6ICdsb3NfYW5nZWxlcycsIG5hbWU6ICdMb3MgQW5nZWxlcycsIGNvZGU6ICdVU0xBWCcsIHJlZ2lvbjogJ04uIEFtZXJpY2EgKFcpJywgbG9uOiAtMTE4LjIsIGxhdDogMzMuNyB9LFxuICBuZXdfeW9yazogeyBpZDogJ25ld195b3JrJywgbmFtZTogJ05ldyBZb3JrJywgY29kZTogJ1VTTllDJywgcmVnaW9uOiAnTi4gQW1lcmljYSAoRSknLCBsb246IC03NC4wLCBsYXQ6IDQwLjcgfSxcbiAgc2FudG9zOiB7IGlkOiAnc2FudG9zJywgbmFtZTogJ1NhbnRvcycsIGNvZGU6ICdCUlNTWicsIHJlZ2lvbjogJ1MuIEFtZXJpY2EnLCBsb246IC00Ni4zLCBsYXQ6IC0yMy45IH0sXG4gIHJvdHRlcmRhbTogeyBpZDogJ3JvdHRlcmRhbScsIG5hbWU6ICdSb3R0ZXJkYW0nLCBjb2RlOiAnTkxSVE0nLCByZWdpb246ICdFdXJvcGUnLCBsb246IDQuNSwgbGF0OiA1MS45IH0sXG4gIGplYmVsX2FsaTogeyBpZDogJ2plYmVsX2FsaScsIG5hbWU6ICdKZWJlbCBBbGknLCBjb2RlOiAnQUVKRUEnLCByZWdpb246ICdNaWRkbGUgRWFzdCcsIGxvbjogNTUuMSwgbGF0OiAyNS4wIH0sXG4gIHNpbmdhcG9yZTogeyBpZDogJ3NpbmdhcG9yZScsIG5hbWU6ICdTaW5nYXBvcmUnLCBjb2RlOiAnU0dTSU4nLCByZWdpb246ICdTRSBBc2lhJywgbG9uOiAxMDMuOCwgbGF0OiAxLjMgfSxcbiAgc2hhbmdoYWk6IHsgaWQ6ICdzaGFuZ2hhaScsIG5hbWU6ICdTaGFuZ2hhaScsIGNvZGU6ICdDTlNIQScsIHJlZ2lvbjogJ0Vhc3QgQXNpYScsIGxvbjogMTIxLjUsIGxhdDogMzEuMiB9LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxDaG9rZXBvaW50cygpOiBSZWNvcmQ8Q2hva2Vwb2ludElkLCBDaG9rZXBvaW50U3RhdGU+IHtcbiAgcmV0dXJuIHtcbiAgICBwYW5hbWE6IHtcbiAgICAgIGlkOiAncGFuYW1hJyxcbiAgICAgIG5hbWU6ICdQYW5hbWEgQ2FuYWwnLFxuICAgICAgbG9uOiAtNzkuNyxcbiAgICAgIGxhdDogOS4xLFxuICAgICAgYmFzZUZlZUs6IDQ1LFxuICAgICAgbm9ybWFsRHJhZnRNOiAxNS41LFxuICAgICAgbG93V2F0ZXJEcmFmdE06IDEyLjAsXG4gICAgICBzdGF0dXM6ICdOT1JNQUwnLFxuICAgICAgc3RhdHVzRGF5c0xlZnQ6IDAsXG4gICAgICBkZWxheURheXM6IDAsXG4gICAgICBzcG90RmVlSzogMCxcbiAgICAgIHN0YXR1c0RldGFpbDogJ0dhdHVuIExha2Ugbm9taW5hbC4gTWF4IGRyYWZ0IDE1LjVtLicsXG4gICAgfSxcbiAgICBzdWV6OiB7XG4gICAgICBpZDogJ3N1ZXonLFxuICAgICAgbmFtZTogJ1N1ZXogQ2FuYWwnLFxuICAgICAgbG9uOiAzMi4zLFxuICAgICAgbGF0OiAzMC41LFxuICAgICAgYmFzZUZlZUs6IDY1LFxuICAgICAgbm9ybWFsRHJhZnRNOiAyMC4wLFxuICAgICAgbG93V2F0ZXJEcmFmdE06IDE4LjAsXG4gICAgICBzdGF0dXM6ICdOT1JNQUwnLFxuICAgICAgc3RhdHVzRGF5c0xlZnQ6IDAsXG4gICAgICBkZWxheURheXM6IDAsXG4gICAgICBzcG90RmVlSzogMCxcbiAgICAgIHN0YXR1c0RldGFpbDogJ0NvbnZveSB0cmFuc2l0IGNsZWFyLiBOb3JtYWwgZmVlcy4nLFxuICAgIH0sXG4gICAgbWFsYWNjYToge1xuICAgICAgaWQ6ICdtYWxhY2NhJyxcbiAgICAgIG5hbWU6ICdTdHJhaXQgb2YgTWFsYWNjYScsXG4gICAgICBsb246IDEwMS4yLFxuICAgICAgbGF0OiAyLjUsXG4gICAgICBiYXNlRmVlSzogMTUsXG4gICAgICBub3JtYWxEcmFmdE06IDIyLjAsXG4gICAgICBsb3dXYXRlckRyYWZ0TTogMjAuMCxcbiAgICAgIHN0YXR1czogJ05PUk1BTCcsXG4gICAgICBzdGF0dXNEYXlzTGVmdDogMCxcbiAgICAgIGRlbGF5RGF5czogMCxcbiAgICAgIHNwb3RGZWVLOiAwLFxuICAgICAgc3RhdHVzRGV0YWlsOiAnVHJhZmZpYyBzZXBhcmF0aW9uIHNjaGVtZSBjbGVhci4nLFxuICAgIH0sXG4gICAgaG9ybXV6OiB7XG4gICAgICBpZDogJ2hvcm11eicsXG4gICAgICBuYW1lOiAnU3RyYWl0IG9mIEhvcm11eicsXG4gICAgICBsb246IDU2LjMsXG4gICAgICBsYXQ6IDI2LjYsXG4gICAgICBiYXNlRmVlSzogMjUsXG4gICAgICBub3JtYWxEcmFmdE06IDIyLjAsXG4gICAgICBsb3dXYXRlckRyYWZ0TTogMjAuMCxcbiAgICAgIHN0YXR1czogJ05PUk1BTCcsXG4gICAgICBzdGF0dXNEYXlzTGVmdDogMCxcbiAgICAgIGRlbGF5RGF5czogMCxcbiAgICAgIHNwb3RGZWVLOiAwLFxuICAgICAgc3RhdHVzRGV0YWlsOiAnUGVyc2lhbiBHdWxmIGxhbmUgb3BlcmF0aW5nIG5vcm1hbGx5LicsXG4gICAgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdG9ybXMoKTogUmVjb3JkPFN0b3JtWm9uZUlkLCBTdG9ybVpvbmVTdGF0ZT4ge1xuICByZXR1cm4ge1xuICAgIHNvdXRoX2NoaW5hX3NlYToge1xuICAgICAgaWQ6ICdzb3V0aF9jaGluYV9zZWEnLFxuICAgICAgbmFtZTogJ1NvdXRoIENoaW5hIFR5cGhvb24nLFxuICAgICAgbG9uOiAxMTUuNSxcbiAgICAgIGxhdDogMTYuNSxcbiAgICAgIHJhZGl1c0RlZzogMTAsXG4gICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgZGF5c0xlZnQ6IDAsXG4gICAgICBleHRyYUZ1ZWxLOiAyMixcbiAgICAgIGRlbGF5RGF5czogMyxcbiAgICB9LFxuICAgIG5vcnRoX2F0bGFudGljOiB7XG4gICAgICBpZDogJ25vcnRoX2F0bGFudGljJyxcbiAgICAgIG5hbWU6ICdOLiBBdGxhbnRpYyBDeWNsb25lJyxcbiAgICAgIGxvbjogLTM4LjAsXG4gICAgICBsYXQ6IDQzLjAsXG4gICAgICByYWRpdXNEZWc6IDEyLFxuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIGRheXNMZWZ0OiAwLFxuICAgICAgZXh0cmFGdWVsSzogMjAsXG4gICAgICBkZWxheURheXM6IDIuNSxcbiAgICB9LFxuICAgIGNhcGVfaG9ybl9zZWFzOiB7XG4gICAgICBpZDogJ2NhcGVfaG9ybl9zZWFzJyxcbiAgICAgIG5hbWU6ICdEcmFrZSBQYXNzYWdlIEdhbGUnLFxuICAgICAgbG9uOiAtNjcuMCxcbiAgICAgIGxhdDogLTU2LjUsXG4gICAgICByYWRpdXNEZWc6IDEwLFxuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIGRheXNMZWZ0OiAwLFxuICAgICAgZXh0cmFGdWVsSzogMjYsXG4gICAgICBkZWxheURheXM6IDMuNSxcbiAgICB9LFxuICAgIGluZGlhbl9tb25zb29uOiB7XG4gICAgICBpZDogJ2luZGlhbl9tb25zb29uJyxcbiAgICAgIG5hbWU6ICdJbmRpYW4gT2NlYW4gU3Rvcm0nLFxuICAgICAgbG9uOiA3NC4wLFxuICAgICAgbGF0OiA3LjAsXG4gICAgICByYWRpdXNEZWc6IDExLFxuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIGRheXNMZWZ0OiAwLFxuICAgICAgZXh0cmFGdWVsSzogMTksXG4gICAgICBkZWxheURheXM6IDIuNSxcbiAgICB9LFxuICB9O1xufVxuXG4vKipcbiAqIEJhc2Ugc2VhLWxhbmUgY29ycmlkb3IgY2F0YWxvZy4gRWFjaCByb3V0ZSBjYW4gYmUgdHJhdmVyc2VkIGZvcndhcmQgb3IgcmV2ZXJzZWRcbiAqIChnZXRSb3V0ZXNCZXR3ZWVuIGdlbmVyYXRlcyB0aGUgcmV2ZXJzZWQgcG9seWxpbmUgYXV0b21hdGljYWxseSkuXG4gKi9cbmNvbnN0IEJBU0VfUk9VVEVTOiBSb3V0ZURlZltdID0gW1xuICAvLyAxLiBTaGFuZ2hhaSA8LT4gUm90dGVyZGFtXG4gIHtcbiAgICBpZDogJ3NoYV9ydG1fc3VleicsXG4gICAgZnJvbTogJ3NoYW5naGFpJyxcbiAgICB0bzogJ3JvdHRlcmRhbScsXG4gICAgbmFtZTogJ01hbGFjY2FcdTIwMTNTdWV6IEV4cHJlc3MnLFxuICAgIGJhc2VEYXlzOiAxNCxcbiAgICBiYXNlRnVlbEs6IDUyLFxuICAgIGNob2tlcG9pbnRzOiBbJ21hbGFjY2EnLCAnc3VleiddLFxuICAgIHN0b3JtWm9uZXM6IFsnc291dGhfY2hpbmFfc2VhJywgJ2luZGlhbl9tb25zb29uJ10sXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICBbMTIxLjUsIDMxLjJdLCBbMTIyLjAsIDIyLjBdLCBbMTE0LjUsIDExLjBdLCBbMTAzLjgsIDEuM10sXG4gICAgICBbOTguMCwgNS41XSwgWzgwLjAsIDUuNV0sIFs2MC4wLCAxMi4wXSwgWzQzLjUsIDEyLjZdLFxuICAgICAgWzM4LjAsIDIyLjBdLCBbMzIuMywgMzAuNV0sIFsxNS4wLCAzNS41XSwgWy01LjUsIDM2LjBdLFxuICAgICAgWy0xMC4wLCA0NC4wXSwgWy00LjAsIDQ5LjVdLCBbNC41LCA1MS45XSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGFfcnRtX2NhcGUnLFxuICAgIGZyb206ICdzaGFuZ2hhaScsXG4gICAgdG86ICdyb3R0ZXJkYW0nLFxuICAgIG5hbWU6ICdDYXBlIG9mIEdvb2QgSG9wZSBEZXRvdXInLFxuICAgIGJhc2VEYXlzOiAyMixcbiAgICBiYXNlRnVlbEs6IDg2LFxuICAgIGNob2tlcG9pbnRzOiBbJ21hbGFjY2EnXSxcbiAgICBzdG9ybVpvbmVzOiBbJ3NvdXRoX2NoaW5hX3NlYScsICdpbmRpYW5fbW9uc29vbiddLFxuICAgIHdheXBvaW50czogW1xuICAgICAgWzEyMS41LCAzMS4yXSwgWzEyMi4wLCAyMi4wXSwgWzExNC41LCAxMS4wXSwgWzEwMy44LCAxLjNdLFxuICAgICAgWzk0LjAsIDIuMF0sIFs3Mi4wLCAtMTAuMF0sIFs0NS4wLCAtMjguMF0sIFsyMC4wLCAtMzYuMF0sXG4gICAgICBbOC4wLCAtMjQuMF0sIFstMTQuMCwgMC4wXSwgWy0xOC41LCAyMi4wXSwgWy0xMS41LCA0Mi4wXSxcbiAgICAgIFstNC4wLCA0OS41XSwgWzQuNSwgNTEuOV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2hhX3J0bV9sb21ib2snLFxuICAgIGZyb206ICdzaGFuZ2hhaScsXG4gICAgdG86ICdyb3R0ZXJkYW0nLFxuICAgIG5hbWU6ICdMb21ib2tcdTIwMTNDYXBlIEJ5cGFzcycsXG4gICAgYmFzZURheXM6IDI1LFxuICAgIGJhc2VGdWVsSzogOTYsXG4gICAgY2hva2Vwb2ludHM6IFtdLFxuICAgIHN0b3JtWm9uZXM6IFsnc291dGhfY2hpbmFfc2VhJ10sXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICBbMTIxLjUsIDMxLjJdLCBbMTIzLjUsIDE5LjBdLCBbMTE5LjAsIDIuMF0sIFsxMTUuOCwgLTguOF0sXG4gICAgICBbMTAwLjAsIC0xNi4wXSwgWzY1LjAsIC0yNi4wXSwgWzIwLjAsIC0zNi41XSwgWzguMCwgLTI0LjBdLFxuICAgICAgWy0xNC4wLCAwLjBdLCBbLTE4LjUsIDIyLjBdLCBbLTExLjUsIDQyLjBdLCBbLTQuMCwgNDkuNV0sIFs0LjUsIDUxLjldLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gMi4gU2hhbmdoYWkgPC0+IE5ldyBZb3JrXG4gIHtcbiAgICBpZDogJ3NoYV9ueWNfcGFuYW1hJyxcbiAgICBmcm9tOiAnc2hhbmdoYWknLFxuICAgIHRvOiAnbmV3X3lvcmsnLFxuICAgIG5hbWU6ICdUcmFucy1QYWNpZmljXHUyMDEzUGFuYW1hJyxcbiAgICBiYXNlRGF5czogMTYsXG4gICAgYmFzZUZ1ZWxLOiA2NCxcbiAgICBjaG9rZXBvaW50czogWydwYW5hbWEnXSxcbiAgICBzdG9ybVpvbmVzOiBbXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFsxMjEuNSwgMzEuMl0sIFsxNDIuMCwgMzQuMF0sIFsxNzkuMCwgMzIuMF0sIFstMTc5LjAsIDMyLjBdLFxuICAgICAgWy0xMzUuMCwgMjQuMF0sIFstMTAyLjAsIDE0LjBdLCBbLTc5LjcsIDkuMV0sIFstNzcuMCwgMTguMF0sXG4gICAgICBbLTcyLjAsIDI4LjBdLCBbLTc0LjAsIDQwLjddLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NoYV9ueWNfc3VleicsXG4gICAgZnJvbTogJ3NoYW5naGFpJyxcbiAgICB0bzogJ25ld195b3JrJyxcbiAgICBuYW1lOiAnTWFsYWNjYVx1MjAxM1N1ZXpcdTIwMTNBdGxhbnRpYycsXG4gICAgYmFzZURheXM6IDE5LFxuICAgIGJhc2VGdWVsSzogNzIsXG4gICAgY2hva2Vwb2ludHM6IFsnbWFsYWNjYScsICdzdWV6J10sXG4gICAgc3Rvcm1ab25lczogWydzb3V0aF9jaGluYV9zZWEnLCAnbm9ydGhfYXRsYW50aWMnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFsxMjEuNSwgMzEuMl0sIFsxMTQuNSwgMTEuMF0sIFsxMDMuOCwgMS4zXSwgWzgwLjAsIDUuNV0sXG4gICAgICBbNDMuNSwgMTIuNl0sIFszMi4zLCAzMC41XSwgWzE1LjAsIDM1LjVdLCBbLTUuNSwgMzYuMF0sXG4gICAgICBbLTM1LjAsIDM4LjBdLCBbLTYwLjAsIDM5LjBdLCBbLTc0LjAsIDQwLjddLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NoYV9ueWNfaG9ybicsXG4gICAgZnJvbTogJ3NoYW5naGFpJyxcbiAgICB0bzogJ25ld195b3JrJyxcbiAgICBuYW1lOiAnQ2FwZSBIb3JuIFNvdXRoZXJuIERldG91cicsXG4gICAgYmFzZURheXM6IDI2LFxuICAgIGJhc2VGdWVsSzogMTAyLFxuICAgIGNob2tlcG9pbnRzOiBbXSxcbiAgICBzdG9ybVpvbmVzOiBbJ2NhcGVfaG9ybl9zZWFzJ10sXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICBbMTIxLjUsIDMxLjJdLCBbMTUwLjAsIDEyLjBdLCBbMTc5LjAsIC0xOC4wXSwgWy0xNzkuMCwgLTE4LjBdLFxuICAgICAgWy0xMjUuMCwgLTQwLjBdLCBbLTgyLjAsIC01NC4wXSwgWy02Ny4wLCAtNTcuNV0sIFstNTAuMCwgLTQwLjBdLFxuICAgICAgWy0zMy4wLCAtMTAuMF0sIFstNDguMCwgMTUuMF0sIFstNjYuMCwgMzEuMF0sIFstNzQuMCwgNDAuN10sXG4gICAgXSxcbiAgfSxcblxuICAvLyAzLiBMb3MgQW5nZWxlcyA8LT4gUm90dGVyZGFtXG4gIHtcbiAgICBpZDogJ2xheF9ydG1fcGFuYW1hJyxcbiAgICBmcm9tOiAnbG9zX2FuZ2VsZXMnLFxuICAgIHRvOiAncm90dGVyZGFtJyxcbiAgICBuYW1lOiAnUGFuYW1hXHUyMDEzQXRsYW50aWMgQ29ycmlkb3InLFxuICAgIGJhc2VEYXlzOiAxMyxcbiAgICBiYXNlRnVlbEs6IDUwLFxuICAgIGNob2tlcG9pbnRzOiBbJ3BhbmFtYSddLFxuICAgIHN0b3JtWm9uZXM6IFsnbm9ydGhfYXRsYW50aWMnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFstMTE4LjIsIDMzLjddLCBbLTExMC4wLCAyMC4wXSwgWy05Mi4wLCAxMS4wXSwgWy03OS43LCA5LjFdLFxuICAgICAgWy03NC4wLCAxOC4wXSwgWy01Ni4wLCAyOS4wXSwgWy0yOC4wLCA0Mi4wXSwgWy03LjAsIDQ4LjVdLCBbNC41LCA1MS45XSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsYXhfcnRtX2hvcm4nLFxuICAgIGZyb206ICdsb3NfYW5nZWxlcycsXG4gICAgdG86ICdyb3R0ZXJkYW0nLFxuICAgIG5hbWU6ICdDYXBlIEhvcm4gRGV0b3VyJyxcbiAgICBiYXNlRGF5czogMjMsXG4gICAgYmFzZUZ1ZWxLOiA4OCxcbiAgICBjaG9rZXBvaW50czogW10sXG4gICAgc3Rvcm1ab25lczogWydjYXBlX2hvcm5fc2VhcyddLFxuICAgIHdheXBvaW50czogW1xuICAgICAgWy0xMTguMiwgMzMuN10sIFstMTEyLjAsIDEwLjBdLCBbLTk1LjAsIC0yMi4wXSwgWy04MC4wLCAtNTIuMF0sXG4gICAgICBbLTY3LjAsIC01Ny41XSwgWy01MC4wLCAtNDAuMF0sIFstMzIuMCwgLTguMF0sIFstMjIuMCwgMjAuMF0sXG4gICAgICBbLTEyLjAsIDQyLjBdLCBbLTQuMCwgNDkuNV0sIFs0LjUsIDUxLjldLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gNC4gTG9zIEFuZ2VsZXMgPC0+IE5ldyBZb3JrXG4gIHtcbiAgICBpZDogJ2xheF9ueWNfcGFuYW1hJyxcbiAgICBmcm9tOiAnbG9zX2FuZ2VsZXMnLFxuICAgIHRvOiAnbmV3X3lvcmsnLFxuICAgIG5hbWU6ICdQYW5hbWEgQ2FuYWwgRGlyZWN0JyxcbiAgICBiYXNlRGF5czogOSxcbiAgICBiYXNlRnVlbEs6IDM0LFxuICAgIGNob2tlcG9pbnRzOiBbJ3BhbmFtYSddLFxuICAgIHN0b3JtWm9uZXM6IFtdLFxuICAgIHdheXBvaW50czogW1xuICAgICAgWy0xMTguMiwgMzMuN10sIFstMTEwLjAsIDIwLjBdLCBbLTkyLjAsIDExLjBdLCBbLTc5LjcsIDkuMV0sXG4gICAgICBbLTc3LjAsIDE4LjVdLCBbLTcyLjUsIDI5LjBdLCBbLTc0LjAsIDQwLjddLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xheF9ueWNfaG9ybicsXG4gICAgZnJvbTogJ2xvc19hbmdlbGVzJyxcbiAgICB0bzogJ25ld195b3JrJyxcbiAgICBuYW1lOiAnQ2FwZSBIb3JuIEJ5cGFzcycsXG4gICAgYmFzZURheXM6IDIxLFxuICAgIGJhc2VGdWVsSzogNzgsXG4gICAgY2hva2Vwb2ludHM6IFtdLFxuICAgIHN0b3JtWm9uZXM6IFsnY2FwZV9ob3JuX3NlYXMnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFstMTE4LjIsIDMzLjddLCBbLTExMi4wLCAxMC4wXSwgWy05NS4wLCAtMjIuMF0sIFstODAuMCwgLTUyLjBdLFxuICAgICAgWy02Ny4wLCAtNTcuNV0sIFstNTAuMCwgLTQwLjBdLCBbLTMzLjAsIC0xMC4wXSwgWy00OC4wLCAxNS4wXSxcbiAgICAgIFstNjYuMCwgMzEuMF0sIFstNzQuMCwgNDAuN10sXG4gICAgXSxcbiAgfSxcblxuICAvLyA1LiBTYW50b3MgPC0+IFNoYW5naGFpXG4gIHtcbiAgICBpZDogJ3Nzel9zaGFfY2FwZV9tYWxhY2NhJyxcbiAgICBmcm9tOiAnc2FudG9zJyxcbiAgICB0bzogJ3NoYW5naGFpJyxcbiAgICBuYW1lOiAnQ2FwZVx1MjAxM01hbGFjY2EgQ29ycmlkb3InLFxuICAgIGJhc2VEYXlzOiAxOSxcbiAgICBiYXNlRnVlbEs6IDcyLFxuICAgIGNob2tlcG9pbnRzOiBbJ21hbGFjY2EnXSxcbiAgICBzdG9ybVpvbmVzOiBbJ3NvdXRoX2NoaW5hX3NlYSddLFxuICAgIHdheXBvaW50czogW1xuICAgICAgWy00Ni4zLCAtMjMuOV0sIFstMjAuMCwgLTMxLjBdLCBbMTguNSwgLTM2LjBdLCBbNTIuMCwgLTI1LjBdLFxuICAgICAgWzg0LjAsIC04LjBdLCBbOTkuMCwgNC4wXSwgWzEwMy44LCAxLjNdLCBbMTE0LjUsIDExLjBdLFxuICAgICAgWzEyMi4wLCAyMi4wXSwgWzEyMS41LCAzMS4yXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzc3pfc2hhX2xvbWJvaycsXG4gICAgZnJvbTogJ3NhbnRvcycsXG4gICAgdG86ICdzaGFuZ2hhaScsXG4gICAgbmFtZTogJ0NhcGVcdTIwMTNMb21ib2sgQnlwYXNzJyxcbiAgICBiYXNlRGF5czogMjIsXG4gICAgYmFzZUZ1ZWxLOiA4MixcbiAgICBjaG9rZXBvaW50czogW10sXG4gICAgc3Rvcm1ab25lczogWydzb3V0aF9jaGluYV9zZWEnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFstNDYuMywgLTIzLjldLCBbLTIwLjAsIC0zMS4wXSwgWzE4LjUsIC0zNi4wXSwgWzYwLjAsIC0yNi4wXSxcbiAgICAgIFs5OC4wLCAtMTcuMF0sIFsxMTUuOCwgLTguOF0sIFsxMTkuMCwgMi4wXSwgWzEyMy41LCAxOS4wXSwgWzEyMS41LCAzMS4yXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzc3pfc2hhX3BhbmFtYScsXG4gICAgZnJvbTogJ3NhbnRvcycsXG4gICAgdG86ICdzaGFuZ2hhaScsXG4gICAgbmFtZTogJ1BhbmFtYSBUcmFucy1QYWNpZmljJyxcbiAgICBiYXNlRGF5czogMTgsXG4gICAgYmFzZUZ1ZWxLOiA2OCxcbiAgICBjaG9rZXBvaW50czogWydwYW5hbWEnXSxcbiAgICBzdG9ybVpvbmVzOiBbXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFstNDYuMywgLTIzLjldLCBbLTMyLjAsIC02LjBdLCBbLTQ4LjAsIDguMF0sIFstNzAuMCwgMTQuMF0sXG4gICAgICBbLTc5LjcsIDkuMV0sIFstMTA1LjAsIDE1LjBdLCBbLTE0Mi4wLCAyNS4wXSwgWy0xNzkuMCwgMzEuMF0sXG4gICAgICBbMTc5LjAsIDMxLjBdLCBbMTQyLjAsIDMzLjBdLCBbMTIxLjUsIDMxLjJdLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gNi4gSmViZWwgQWxpIDwtPiBSb3R0ZXJkYW1cbiAge1xuICAgIGlkOiAnamVhX3J0bV9zdWV6JyxcbiAgICBmcm9tOiAnamViZWxfYWxpJyxcbiAgICB0bzogJ3JvdHRlcmRhbScsXG4gICAgbmFtZTogJ0hvcm11elx1MjAxM1N1ZXogRXhwcmVzcycsXG4gICAgYmFzZURheXM6IDEwLFxuICAgIGJhc2VGdWVsSzogMzgsXG4gICAgY2hva2Vwb2ludHM6IFsnaG9ybXV6JywgJ3N1ZXonXSxcbiAgICBzdG9ybVpvbmVzOiBbXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFs1NS4xLCAyNS4wXSwgWzU2LjMsIDI2LjZdLCBbNjAuMCwgMjIuMF0sIFs1NC4wLCAxNC4wXSxcbiAgICAgIFs0My41LCAxMi42XSwgWzM4LjAsIDIyLjBdLCBbMzIuMywgMzAuNV0sIFsxNS4wLCAzNS41XSxcbiAgICAgIFstNS41LCAzNi4wXSwgWy0xMC4wLCA0NC4wXSwgWy00LjAsIDQ5LjVdLCBbNC41LCA1MS45XSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdqZWFfcnRtX2NhcGUnLFxuICAgIGZyb206ICdqZWJlbF9hbGknLFxuICAgIHRvOiAncm90dGVyZGFtJyxcbiAgICBuYW1lOiAnSG9ybXV6XHUyMDEzQ2FwZSBvZiBHb29kIEhvcGUnLFxuICAgIGJhc2VEYXlzOiAxOSxcbiAgICBiYXNlRnVlbEs6IDc0LFxuICAgIGNob2tlcG9pbnRzOiBbJ2hvcm11eiddLFxuICAgIHN0b3JtWm9uZXM6IFsnaW5kaWFuX21vbnNvb24nXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFs1NS4xLCAyNS4wXSwgWzU2LjMsIDI2LjZdLCBbNjEuMCwgMTguMF0sIFs1Mi4wLCAtNS4wXSxcbiAgICAgIFs0Mi4wLCAtMjYuMF0sIFsyMC4wLCAtMzYuMF0sIFs4LjAsIC0yNC4wXSwgWy0xNC4wLCAwLjBdLFxuICAgICAgWy0xOC41LCAyMi4wXSwgWy0xMS41LCA0Mi4wXSwgWy00LjAsIDQ5LjVdLCBbNC41LCA1MS45XSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIDcuIEplYmVsIEFsaSA8LT4gU2hhbmdoYWlcbiAge1xuICAgIGlkOiAnamVhX3NoYV9tYWxhY2NhJyxcbiAgICBmcm9tOiAnamViZWxfYWxpJyxcbiAgICB0bzogJ3NoYW5naGFpJyxcbiAgICBuYW1lOiAnSG9ybXV6XHUyMDEzTWFsYWNjYSBEaXJlY3QnLFxuICAgIGJhc2VEYXlzOiAxMSxcbiAgICBiYXNlRnVlbEs6IDQyLFxuICAgIGNob2tlcG9pbnRzOiBbJ2hvcm11eicsICdtYWxhY2NhJ10sXG4gICAgc3Rvcm1ab25lczogWydpbmRpYW5fbW9uc29vbicsICdzb3V0aF9jaGluYV9zZWEnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFs1NS4xLCAyNS4wXSwgWzU2LjMsIDI2LjZdLCBbNjQuMCwgMTkuMF0sIFs3Ni4wLCA2LjBdLFxuICAgICAgWzk2LjAsIDUuNV0sIFsxMDMuOCwgMS4zXSwgWzExNC41LCAxMS4wXSwgWzEyMi4wLCAyMi4wXSwgWzEyMS41LCAzMS4yXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdqZWFfc2hhX2xvbWJvaycsXG4gICAgZnJvbTogJ2plYmVsX2FsaScsXG4gICAgdG86ICdzaGFuZ2hhaScsXG4gICAgbmFtZTogJ0hvcm11elx1MjAxM0xvbWJvayBCeXBhc3MnLFxuICAgIGJhc2VEYXlzOiAxNSxcbiAgICBiYXNlRnVlbEs6IDU4LFxuICAgIGNob2tlcG9pbnRzOiBbJ2hvcm11eiddLFxuICAgIHN0b3JtWm9uZXM6IFsnaW5kaWFuX21vbnNvb24nXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFs1NS4xLCAyNS4wXSwgWzU2LjMsIDI2LjZdLCBbNjYuMCwgMTUuMF0sIFs4Mi4wLCAtNS4wXSxcbiAgICAgIFsxMDQuMCwgLTEyLjBdLCBbMTE1LjgsIC04LjhdLCBbMTE5LjAsIDIuMF0sIFsxMjMuNSwgMTkuMF0sIFsxMjEuNSwgMzEuMl0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA4LiBTaW5nYXBvcmUgPC0+IE5ldyBZb3JrXG4gIHtcbiAgICBpZDogJ3Npbl9ueWNfc3VleicsXG4gICAgZnJvbTogJ3NpbmdhcG9yZScsXG4gICAgdG86ICduZXdfeW9yaycsXG4gICAgbmFtZTogJ1N1ZXpcdTIwMTNBdGxhbnRpYyBEaXJlY3QnLFxuICAgIGJhc2VEYXlzOiAxNixcbiAgICBiYXNlRnVlbEs6IDYwLFxuICAgIGNob2tlcG9pbnRzOiBbJ21hbGFjY2EnLCAnc3VleiddLFxuICAgIHN0b3JtWm9uZXM6IFsnaW5kaWFuX21vbnNvb24nLCAnbm9ydGhfYXRsYW50aWMnXSxcbiAgICB3YXlwb2ludHM6IFtcbiAgICAgIFsxMDMuOCwgMS4zXSwgWzk4LjAsIDUuNV0sIFs4MC4wLCA1LjVdLCBbNjAuMCwgMTIuMF0sXG4gICAgICBbNDMuNSwgMTIuNl0sIFszOC4wLCAyMi4wXSwgWzMyLjMsIDMwLjVdLCBbMTUuMCwgMzUuNV0sXG4gICAgICBbLTUuNSwgMzYuMF0sIFstMzUuMCwgMzguMF0sIFstNjAuMCwgMzkuMF0sIFstNzQuMCwgNDAuN10sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2luX255Y19jYXBlJyxcbiAgICBmcm9tOiAnc2luZ2Fwb3JlJyxcbiAgICB0bzogJ25ld195b3JrJyxcbiAgICBuYW1lOiAnQ2FwZSBvZiBHb29kIEhvcGUgRGV0b3VyJyxcbiAgICBiYXNlRGF5czogMjMsXG4gICAgYmFzZUZ1ZWxLOiA4OCxcbiAgICBjaG9rZXBvaW50czogW10sXG4gICAgc3Rvcm1ab25lczogW10sXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICBbMTAzLjgsIDEuM10sIFs5Ni4wLCAtNS4wXSwgWzY2LjAsIC0yNC4wXSwgWzIwLjAsIC0zNi4wXSxcbiAgICAgIFsyLjAsIC0xOC4wXSwgWy0yNS4wLCA1LjBdLCBbLTUyLjAsIDI1LjBdLCBbLTc0LjAsIDQwLjddLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gOS4gUm90dGVyZGFtIDwtPiBOZXcgWW9ya1xuICB7XG4gICAgaWQ6ICdydG1fbnljX25vcnRoJyxcbiAgICBmcm9tOiAncm90dGVyZGFtJyxcbiAgICB0bzogJ25ld195b3JrJyxcbiAgICBuYW1lOiAnTm9ydGggQXRsYW50aWMgR3JlYXQgQ2lyY2xlJyxcbiAgICBiYXNlRGF5czogOCxcbiAgICBiYXNlRnVlbEs6IDMwLFxuICAgIGNob2tlcG9pbnRzOiBbXSxcbiAgICBzdG9ybVpvbmVzOiBbJ25vcnRoX2F0bGFudGljJ10sXG4gICAgd2F5cG9pbnRzOiBbXG4gICAgICBbNC41LCA1MS45XSwgWy01LjAsIDQ5LjVdLCBbLTI2LjAsIDQ3LjBdLCBbLTUwLjAsIDQ0LjBdLCBbLTc0LjAsIDQwLjddLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3J0bV9ueWNfc291dGgnLFxuICAgIGZyb206ICdyb3R0ZXJkYW0nLFxuICAgIHRvOiAnbmV3X3lvcmsnLFxuICAgIG5hbWU6ICdBem9yZXMgRmFpci1XZWF0aGVyIExhbmUnLFxuICAgIGJhc2VEYXlzOiAxMC41LFxuICAgIGJhc2VGdWVsSzogMzksXG4gICAgY2hva2Vwb2ludHM6IFtdLFxuICAgIHN0b3JtWm9uZXM6IFtdLFxuICAgIHdheXBvaW50czogW1xuICAgICAgWzQuNSwgNTEuOV0sIFstNy4wLCA0OC4wXSwgWy0xNi4wLCAzOC4wXSwgWy0zNi4wLCAzMi4wXSwgWy01OC4wLCAzNC4wXSwgWy03NC4wLCA0MC43XSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFJPVVRFX1BBSVJTOiBbUG9ydElkLCBQb3J0SWRdW10gPSBbXG4gIFsnc2hhbmdoYWknLCAncm90dGVyZGFtJ10sXG4gIFsncm90dGVyZGFtJywgJ3NoYW5naGFpJ10sXG4gIFsnc2hhbmdoYWknLCAnbmV3X3lvcmsnXSxcbiAgWyduZXdfeW9yaycsICdzaGFuZ2hhaSddLFxuICBbJ2xvc19hbmdlbGVzJywgJ3JvdHRlcmRhbSddLFxuICBbJ3JvdHRlcmRhbScsICdsb3NfYW5nZWxlcyddLFxuICBbJ2xvc19hbmdlbGVzJywgJ25ld195b3JrJ10sXG4gIFsnbmV3X3lvcmsnLCAnbG9zX2FuZ2VsZXMnXSxcbiAgWydzYW50b3MnLCAnc2hhbmdoYWknXSxcbiAgWydzaGFuZ2hhaScsICdzYW50b3MnXSxcbiAgWydqZWJlbF9hbGknLCAncm90dGVyZGFtJ10sXG4gIFsncm90dGVyZGFtJywgJ2plYmVsX2FsaSddLFxuICBbJ2plYmVsX2FsaScsICdzaGFuZ2hhaSddLFxuICBbJ3NoYW5naGFpJywgJ2plYmVsX2FsaSddLFxuICBbJ3NpbmdhcG9yZScsICduZXdfeW9yayddLFxuICBbJ25ld195b3JrJywgJ3NpbmdhcG9yZSddLFxuICBbJ3JvdHRlcmRhbScsICduZXdfeW9yayddLFxuICBbJ25ld195b3JrJywgJ3JvdHRlcmRhbSddLFxuXTtcblxuLyoqIFJldHVybiBhbGwgbWFyaXRpbWUgY29ycmlkb3JzIGJldHdlZW4gYGZyb21gIGFuZCBgdG9gIChyZXZlcnNpbmcgd2F5cG9pbnRzIHdoZW4gbmVlZGVkKS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRSb3V0ZXNCZXR3ZWVuKGZyb206IFBvcnRJZCwgdG86IFBvcnRJZCk6IFJvdXRlRGVmW10ge1xuICBjb25zdCByZXN1bHRzOiBSb3V0ZURlZltdID0gW107XG4gIGZvciAoY29uc3QgciBvZiBCQVNFX1JPVVRFUykge1xuICAgIGlmIChyLmZyb20gPT09IGZyb20gJiYgci50byA9PT0gdG8pIHtcbiAgICAgIHJlc3VsdHMucHVzaChyKTtcbiAgICB9IGVsc2UgaWYgKHIuZnJvbSA9PT0gdG8gJiYgci50byA9PT0gZnJvbSkge1xuICAgICAgcmVzdWx0cy5wdXNoKHtcbiAgICAgICAgLi4ucixcbiAgICAgICAgaWQ6IGAke3IuaWR9X3JldmAsXG4gICAgICAgIGZyb20sXG4gICAgICAgIHRvLFxuICAgICAgICB3YXlwb2ludHM6IFsuLi5yLndheXBvaW50c10ucmV2ZXJzZSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG4gIHJldHVybiByZXN1bHRzO1xufVxuXG4vKipcbiAqIFNpbXBsaWZpZWQgTmF0dXJhbCBFYXJ0aC1zdHlsZSB3b3JsZCBsYW5kbWFzcyBwb2x5Z29ucyAoW2xvbiwgbGF0XVtdKVxuICogZm9yIGNyaXNwIHRhY3RpY2FsIHZlY3RvciBjb250aW5lbnQgcmVuZGVyaW5nIHdpdGggZXhhY3QgY29hc3RhbCBnZW9ncmFwaHkuXG4gKi9cbmV4cG9ydCBjb25zdCBDT05USU5FTlRfUE9MWUdPTlM6IFtudW1iZXIsIG51bWJlcl1bXVtdID0gW1xuICAvLyBOb3J0aCAmIENlbnRyYWwgQW1lcmljYVxuICBbXG4gICAgWy0xNjYsIDY1XSwgWy0xNjIsIDcwXSwgWy0xNDAsIDcwXSwgWy0xMjQsIDY5XSwgWy0xMDgsIDY4XSwgWy05NCwgNjNdLFxuICAgIFstODIsIDYyXSwgWy03OCwgNTJdLCBbLTY0LCA1OF0sIFstNTUsIDUyXSwgWy02MCwgNDZdLCBbLTY3LCA0NV0sXG4gICAgWy03MCwgNDJdLCBbLTc0LCA0MF0sIFstNzYsIDM1XSwgWy04MSwgMzBdLCBbLTgwLCAyNV0sIFstODMsIDI5XSxcbiAgICBbLTkwLCAyOV0sIFstOTcsIDI2XSwgWy05NywgMjBdLCBbLTkwLCAyMV0sIFstODcsIDIxXSwgWy04OCwgMTZdLFxuICAgIFstODMsIDE1XSwgWy04MywgMTBdLCBbLTc5LCA5XSwgWy03OCwgOF0sIFstODIsIDhdLCBbLTg2LCAxMV0sXG4gICAgWy05MiwgMTVdLCBbLTEwNSwgMTldLCBbLTExMCwgMjRdLCBbLTExNCwgMzFdLCBbLTExOCwgMzRdLCBbLTEyMywgMzhdLFxuICAgIFstMTI1LCA0OF0sIFstMTMxLCA1NF0sIFstMTQwLCA2MF0sIFstMTUyLCA2MF0sIFstMTYyLCA1NV0sIFstMTY2LCA2MF0sXG4gIF0sXG4gIC8vIEdyZWVubGFuZFxuICBbXG4gICAgWy01MiwgNjBdLCBbLTQyLCA2MF0sIFstMzYsIDY2XSwgWy0yMiwgNzBdLCBbLTE4LCA3NF0sIFstNDIsIDc0XSwgWy01OCwgNzJdLCBbLTU0LCA2NV0sXG4gIF0sXG4gIC8vIEN1YmFcbiAgW1stODUsIDIyXSwgWy03OSwgMjNdLCBbLTc0LCAyMF0sIFstNzcsIDIwXSwgWy04MiwgMjJdXSxcbiAgLy8gU291dGggQW1lcmljYVxuICBbXG4gICAgWy03OCwgOV0sIFstNzIsIDEyXSwgWy02MiwgMTBdLCBbLTUyLCA1XSwgWy00OSwgMF0sIFstMzUsIC02XSxcbiAgICBbLTM4LCAtMTRdLCBbLTQwLCAtMjJdLCBbLTQ4LCAtMjZdLCBbLTUzLCAtMzRdLCBbLTYwLCAtMzldLCBbLTY1LCAtNDRdLFxuICAgIFstNjgsIC01NF0sIFstNzIsIC01NV0sIFstNzUsIC00OF0sIFstNzIsIC0zNl0sIFstNzEsIC0yMF0sIFstODEsIC01XSxcbiAgICBbLTc5LCAyXSwgWy03OCwgOF0sXG4gIF0sXG4gIC8vIEV1cm9wZSAobWFpbmxhbmQpXG4gIFtcbiAgICBbLTksIDM3XSwgWy05LCA0M10sIFstMiwgNDNdLCBbLTQsIDQ4XSwgWzIsIDUxXSwgWzYsIDUzXSwgWzksIDU0XSxcbiAgICBbMTAsIDU3XSwgWzEyLCA1NV0sIFsxOSwgNTRdLCBbMjQsIDU3XSwgWzI4LCA2MF0sIFsyMSwgNjFdLCBbMjQsIDY1XSxcbiAgICBbMTgsIDY5XSwgWzI4LCA3MV0sIFs0MCwgNjddLCBbNTgsIDY5XSwgWzYwLCA1Nl0sIFs0OCwgNDZdLCBbNDAsIDQ0XSxcbiAgICBbMzAsIDQ2XSwgWzI4LCA0MV0sIFsyMywgNDBdLCBbMjMsIDM3XSwgWzE5LCA0MF0sIFsxNiwgNDBdLCBbMTgsIDQxXSxcbiAgICBbMTMsIDQ1XSwgWzksIDQ0XSwgWzUsIDQzXSwgWzMsIDQyXSwgWy01LCAzNl0sXG4gIF0sXG4gIC8vIEdyZWF0IEJyaXRhaW5cbiAgW1stNiwgNTBdLCBbLTUsIDU1XSwgWy0zLCA1OF0sIFstMSwgNThdLCBbMiwgNTJdLCBbMSwgNTFdLCBbLTQsIDUwXV0sXG4gIC8vIElyZWxhbmRcbiAgW1stMTAsIDUyXSwgWy05LCA1NV0sIFstNiwgNTVdLCBbLTYsIDUyXV0sXG4gIC8vIEljZWxhbmRcbiAgW1stMjQsIDY0XSwgWy0yMiwgNjZdLCBbLTE0LCA2Nl0sIFstMTQsIDY0XV0sXG4gIC8vIEFmcmljYVxuICBbXG4gICAgWy02LCAzNl0sIFsxMCwgMzddLCBbMTEsIDMzXSwgWzIwLCAzMl0sIFszMiwgMzFdLCBbMzMsIDI4XSwgWzQwLCAxOF0sXG4gICAgWzQzLCAxMl0sIFs1MSwgMTJdLCBbNDksIDRdLCBbNDAsIC01XSwgWzQwLCAtMTVdLCBbMzUsIC0yNF0sIFsyOCwgLTMzXSxcbiAgICBbMTksIC0zNV0sIFsxNSwgLTI2XSwgWzEyLCAtMTZdLCBbMTMsIC02XSwgWzksIDRdLCBbMiwgNl0sIFstOCwgNV0sXG4gICAgWy0xNiwgMTJdLCBbLTE3LCAxNV0sIFstMTYsIDIyXSwgWy0xMCwgMzFdLFxuICBdLFxuICAvLyBNYWRhZ2FzY2FyXG4gIFtbNDQsIC0yNV0sIFs0NywgLTI1XSwgWzUwLCAtMTVdLCBbNDksIC0xMl0sIFs0NCwgLTE4XV0sXG4gIC8vIEFyYWJpYSAmIE1pZGRsZSBFYXN0ICsgRXVyYXNpYVxuICBbXG4gICAgWzI3LCA0MV0sIFszNiwgNDFdLCBbNDEsIDQxXSwgWzQ4LCA0Nl0sIFs2MCwgNTZdLCBbNjYsIDY4XSwgWzg4LCA3Ml0sXG4gICAgWzExNSwgNzJdLCBbMTQwLCA3MV0sIFsxNzIsIDY2XSwgWzE2MiwgNThdLCBbMTU2LCA1MV0sIFsxNDIsIDU0XSxcbiAgICBbMTM1LCA0NF0sIFsxMjksIDM1XSwgWzEyNiwgMzhdLCBbMTIxLCAzOV0sIFsxMTksIDM0XSwgWzEyMiwgMzFdLFxuICAgIFsxMjAsIDI0XSwgWzExNCwgMjJdLCBbMTA4LCAyMV0sIFsxMDksIDEyXSwgWzEwNCwgMTBdLCBbMTAxLCAxM10sXG4gICAgWzEwMCwgNl0sIFsxMDQsIDEuNV0sIFsxMDEsIDNdLCBbOTgsIDhdLCBbOTcsIDE2XSwgWzkxLCAyMl0sXG4gICAgWzg1LCAyMF0sIFs4MCwgMTNdLCBbNzcsIDhdLCBbNzIsIDIxXSwgWzY3LCAyNV0sIFs2MCwgMjVdLCBbNTYsIDI2LjhdLFxuICAgIFs1MCwgMzBdLCBbNDgsIDI5XSwgWzUyLCAyNF0sIFs1NS41LCAyNV0sIFs1OSwgMjJdLCBbNTMsIDE2XSwgWzQ0LCAxM10sXG4gICAgWzM1LCAyOV0sIFszNiwgMzZdLCBbMjcsIDM3XSxcbiAgXSxcbiAgLy8gU3JpIExhbmthXG4gIFtbODAsIDldLCBbODIsIDddLCBbODEsIDZdLCBbNzkuNSwgNy41XV0sXG4gIC8vIEphcGFuXG4gIFtbMTMwLCAzMV0sIFsxMzMsIDM0XSwgWzEzOCwgMzVdLCBbMTQxLCA0MV0sIFsxNDUsIDQ0XSwgWzE0MSwgNDRdLCBbMTM5LCAzOV0sIFsxMzUsIDM2XSwgWzEzMCwgMzNdXSxcbiAgLy8gVGFpd2FuXG4gIFtbMTIwLjUsIDIyXSwgWzEyMiwgMjVdLCBbMTIxLjUsIDI1XSwgWzEyMCwgMjNdXSxcbiAgLy8gUGhpbGlwcGluZXNcbiAgW1sxMjAsIDE4XSwgWzEyMywgMThdLCBbMTI2LCA4XSwgWzEyNCwgNl0sIFsxMjIsIDEwXSwgWzEyMCwgMTRdXSxcbiAgLy8gU3VtYXRyYVxuICBbWzk1LCA1XSwgWzEwMCwgM10sIFsxMDYsIC02XSwgWzEwNCwgLTZdLCBbOTgsIDFdXSxcbiAgLy8gSmF2YVxuICBbWzEwNiwgLTYuMl0sIFsxMTQuNSwgLTguMl0sIFsxMTQsIC04LjhdLCBbMTA2LCAtNy4yXV0sXG4gIC8vIEJvcm5lb1xuICBbWzEwOSwgMV0sIFsxMTUsIDVdLCBbMTE5LCA1XSwgWzExNywgLTNdLCBbMTExLCAtM11dLFxuICAvLyBTdWxhd2VzaVxuICBbWzExOSwgMV0sIFsxMjUsIDEuNV0sIFsxMjIsIC00XSwgWzExOSwgLTVdXSxcbiAgLy8gTmV3IEd1aW5lYVxuICBbWzEzMiwgLTFdLCBbMTQxLCAtM10sIFsxNTAsIC0xMF0sIFsxNDYsIC05XSwgWzEzNywgLTVdXSxcbiAgLy8gQXVzdHJhbGlhXG4gIFtcbiAgICBbMTE0LCAtMjJdLCBbMTIyLCAtMTddLCBbMTMxLCAtMTJdLCBbMTM2LCAtMTJdLCBbMTQyLCAtMTFdLCBbMTQ2LCAtMThdLFxuICAgIFsxNTMsIC0yN10sIFsxNTAsIC0zN10sIFsxNDEsIC0zOF0sIFsxMzEsIC0zMl0sIFsxMjIsIC0zNF0sIFsxMTUsIC0zNF0sIFsxMTMsIC0yNl0sXG4gIF0sXG4gIC8vIE5ldyBaZWFsYW5kXG4gIFtbMTczLCAtMzVdLCBbMTc4LCAtMzhdLCBbMTc0LCAtNDJdLCBbMTY3LCAtNDZdLCBbMTY4LCAtNDRdLCBbMTc0LCAtMzldXSxcbl07XG5cbi8qKlxuICogU2FtcGxlIGEgcG9zaXRpb24gYW5kIGhlYWRpbmcgYWxvbmcgYSByb3V0ZSBwb2x5bGluZSAoaGFuZGxpbmcgYW50aW1lcmlkaWFuIHdyYXBzIGNsZWFubHkpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2FtcGxlUm91dGVQb3NpdGlvbihcbiAgd2F5cG9pbnRzOiBbbnVtYmVyLCBudW1iZXJdW10sXG4gIHQ6IG51bWJlclxuKTogeyBsb246IG51bWJlcjsgbGF0OiBudW1iZXI7IGhlYWRpbmdSYWQ6IG51bWJlciB9IHtcbiAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgaWYgKHdheXBvaW50cy5sZW5ndGggPCAyKSB7XG4gICAgcmV0dXJuIHsgbG9uOiB3YXlwb2ludHNbMF0/LlswXSA/PyAwLCBsYXQ6IHdheXBvaW50c1swXT8uWzFdID8/IDAsIGhlYWRpbmdSYWQ6IDAgfTtcbiAgfVxuXG4gIC8vIENvbXB1dGUgc2VnbWVudCBsZW5ndGhzIGluIG5vcm1hbGl6ZWQgbWFwIHNwYWNlIChleGNsdWRpbmcgd3JhcCBqdW1wcylcbiAgY29uc3Qgc2VnTGVuZ3RoczogbnVtYmVyW10gPSBbXTtcbiAgbGV0IHRvdGFsTGVuID0gMDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YXlwb2ludHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgY29uc3QgW2xvbjEsIGxhdDFdID0gd2F5cG9pbnRzW2ldO1xuICAgIGNvbnN0IFtsb24yLCBsYXQyXSA9IHdheXBvaW50c1tpICsgMV07XG4gICAgaWYgKE1hdGguYWJzKGxvbjIgLSBsb24xKSA+IDE4MCkge1xuICAgICAgc2VnTGVuZ3Rocy5wdXNoKDApOyAvLyBpbnN0YW50IGFudGltZXJpZGlhbiB3cmFwXG4gICAgICBjb250aW51ZTtcbiAgICB9XG4gICAgY29uc3QgYSA9IGxvbkxhdFRvTm9ybShsb24xLCBsYXQxKTtcbiAgICBjb25zdCBiID0gbG9uTGF0VG9Ob3JtKGxvbjIsIGxhdDIpO1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoYi5ueCAtIGEubngsIGIubnkgLSBhLm55KTtcbiAgICBzZWdMZW5ndGhzLnB1c2gobGVuKTtcbiAgICB0b3RhbExlbiArPSBsZW47XG4gIH1cblxuICBsZXQgdGFyZ2V0ID0gY2xhbXBlZCAqIHRvdGFsTGVuO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ0xlbmd0aHMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBsZW4gPSBzZWdMZW5ndGhzW2ldO1xuICAgIGlmIChsZW4gPT09IDApIGNvbnRpbnVlO1xuICAgIGlmICh0YXJnZXQgPD0gbGVuIHx8IGkgPT09IHNlZ0xlbmd0aHMubGVuZ3RoIC0gMSkge1xuICAgICAgY29uc3QgZnJhYyA9IGxlbiA+IDAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0YXJnZXQgLyBsZW4pKSA6IDA7XG4gICAgICBjb25zdCBbbG9uMSwgbGF0MV0gPSB3YXlwb2ludHNbaV07XG4gICAgICBjb25zdCBbbG9uMiwgbGF0Ml0gPSB3YXlwb2ludHNbaSArIDFdO1xuICAgICAgY29uc3QgbG9uID0gbG9uMSArIChsb24yIC0gbG9uMSkgKiBmcmFjO1xuICAgICAgY29uc3QgbGF0ID0gbGF0MSArIChsYXQyIC0gbGF0MSkgKiBmcmFjO1xuICAgICAgY29uc3QgYSA9IGxvbkxhdFRvTm9ybShsb24xLCBsYXQxKTtcbiAgICAgIGNvbnN0IGIgPSBsb25MYXRUb05vcm0obG9uMiwgbGF0Mik7XG4gICAgICBjb25zdCBoZWFkaW5nUmFkID0gTWF0aC5hdGFuMihiLm55IC0gYS5ueSwgYi5ueCAtIGEubngpO1xuICAgICAgcmV0dXJuIHsgbG9uLCBsYXQsIGhlYWRpbmdSYWQgfTtcbiAgICB9XG4gICAgdGFyZ2V0IC09IGxlbjtcbiAgfVxuXG4gIGNvbnN0IGxhc3QgPSB3YXlwb2ludHNbd2F5cG9pbnRzLmxlbmd0aCAtIDFdO1xuICByZXR1cm4geyBsb246IGxhc3RbMF0sIGxhdDogbGFzdFsxXSwgaGVhZGluZ1JhZDogMCB9O1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBBY3RpdmVWZXNzZWwsXG4gIENhcmdvQ29udHJhY3QsXG4gIENhcmdvVHlwZSxcbiAgQ2hva2Vwb2ludElkLFxuICBDaG9rZXBvaW50U3RhdGUsXG4gIEdhbWVTY3JlZW4sXG4gIFBvcnRJZCxcbiAgUmFkYXJQaW5nRXZlbnQsXG4gIFJvdXRlRGVmLFxuICBSb3V0ZUV2YWx1YXRpb24sXG4gIFNoaWZ0UGhhc2UsXG4gIFNpbXVsYXRpb25TbmFwc2hvdCxcbiAgU3Rvcm1ab25lSWQsXG4gIFN0b3JtWm9uZVN0YXRlLFxuICBUaWNrZXJNZXNzYWdlLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBjcmVhdGVJbml0aWFsQ2hva2Vwb2ludHMsXG4gIGNyZWF0ZUluaXRpYWxTdG9ybXMsXG4gIGdldFJvdXRlc0JldHdlZW4sXG4gIFBPUlRTLFxuICBST1VURV9QQUlSUyxcbiAgc2FtcGxlUm91dGVQb3NpdGlvbixcbn0gZnJvbSAnLi93b3JsZERhdGEnO1xuXG5jb25zdCBWRVNTRUxfUFJFRklYRVM6IFJlY29yZDxDYXJnb1R5cGUsIHN0cmluZ1tdPiA9IHtcbiAgY29udGFpbmVyOiBbJ01WIEhPUklaT04nLCAnTVYgTUVSSURJQU4nLCAnTVYgUEFDSUZJQ0EnLCAnTVYgQk9SRUFMSVMnLCAnTVYgVkFOR1VBUkQnLCAnTVYgTk9SRElDJ10sXG4gIGdyYWluOiBbJ0JVTEsgVElUQU4nLCAnQlVMSyBIQVJWRVNUJywgJ0JVTEsgQVRMQVMnLCAnQlVMSyBDRVJFUycsICdCVUxLIEdPTElBVEgnLCAnQlVMSyBHUkFOQVJZJ10sXG4gIGVsZWN0cm9uaWNzOiBbJ0VYUCBIWVBFUklPTicsICdFWFAgUVVBTlRVTScsICdFWFAgVkVMT0NJVFknLCAnRVhQIE5FQlVMQScsICdFWFAgQ09NRVQnLCAnRVhQIFZFQ1RPUiddLFxufTtcblxuY29uc3QgTUFYX0RBWVMgPSA2MDtcbmNvbnN0IFNFQ09ORFNfUEVSX0RBWV8xWCA9IDIuNjtcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG4gIHJhZGFyUGluZzogKHBpbmc6IFJhZGFyUGluZ0V2ZW50KSA9PiB2b2lkO1xuICB0aWNrZXI6IChtc2c6IFRpY2tlck1lc3NhZ2UpID0+IHZvaWQ7XG4gIHNmeDogKGtleTogJ3BpbmcnIHwgJ2xvY2tfaW4nIHwgJ2FsZXJ0JyB8ICdjcmlzaXMnIHwgJ2Fycml2YWwnIHwgJ3BlbmFsdHknKSA9PiB2b2lkO1xuICBzaGlmdEVuZGVkOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgRnJlaWdodFNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGRheSA9IDE7XG4gIG1heERheXMgPSBNQVhfREFZUztcbiAgc3BlZWQ6IDAgfCAxIHwgMiA9IDE7XG4gIGJ1ZGdldEsgPSA1MDA7XG4gIHJlcHV0YXRpb24gPSAxMDA7XG4gIHNjb3JlID0gMDtcbiAgZGVsaXZlcmVkVG90YWwgPSAwO1xuICBkZWxpdmVyZWRPblRpbWUgPSAwO1xuICBlbmRSZWFzb24gPSAnJztcbiAgZ3JhZGUgPSAnQic7XG5cbiAgY29udHJhY3RzOiBDYXJnb0NvbnRyYWN0W10gPSBbXTtcbiAgdmVzc2VsczogQWN0aXZlVmVzc2VsW10gPSBbXTtcbiAgY2hva2Vwb2ludHM6IFJlY29yZDxDaG9rZXBvaW50SWQsIENob2tlcG9pbnRTdGF0ZT4gPSBjcmVhdGVJbml0aWFsQ2hva2Vwb2ludHMoKTtcbiAgc3Rvcm1zOiBSZWNvcmQ8U3Rvcm1ab25lSWQsIFN0b3JtWm9uZVN0YXRlPiA9IGNyZWF0ZUluaXRpYWxTdG9ybXMoKTtcblxuICBwcml2YXRlIGlkU2VxID0gMTtcbiAgcHJpdmF0ZSBuZXh0Q29udHJhY3REYXkgPSA0O1xuICBwcml2YXRlIG5leHRFdmVudERheSA9IDc7XG4gIHByaXZhdGUgbGFzdFdob2xlRGF5ID0gMTtcbiAgcHJpdmF0ZSBybmdTdGF0ZSA9IDQ4NTIwMjY7XG4gIHByaXZhdGUgY3Jpc2lzU2NyaXB0VHJpZ2dlcmVkID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnJlc2V0V29ybGQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIC8vIERldGVybWluaXN0aWMgTENHIGZvciByZXByb2R1Y2libGUgc2ltdWxhdGlvbnNcbiAgICB0aGlzLnJuZ1N0YXRlID0gKHRoaXMucm5nU3RhdGUgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHRoaXMucm5nU3RhdGUgLyA0Mjk0OTY3Mjk2O1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrPFQ+KGFycjogVFtdKTogVCB7XG4gICAgcmV0dXJuIGFycltNYXRoLmZsb29yKHRoaXMucmFuZCgpICogYXJyLmxlbmd0aCldO1xuICB9XG5cbiAgcmVzZXRXb3JsZCgpOiB2b2lkIHtcbiAgICB0aGlzLmRheSA9IDE7XG4gICAgdGhpcy5sYXN0V2hvbGVEYXkgPSAxO1xuICAgIHRoaXMuc3BlZWQgPSAxO1xuICAgIHRoaXMuYnVkZ2V0SyA9IDUwMDtcbiAgICB0aGlzLnJlcHV0YXRpb24gPSAxMDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5kZWxpdmVyZWRUb3RhbCA9IDA7XG4gICAgdGhpcy5kZWxpdmVyZWRPblRpbWUgPSAwO1xuICAgIHRoaXMuZW5kUmVhc29uID0gJyc7XG4gICAgdGhpcy5ncmFkZSA9ICdCJztcbiAgICB0aGlzLmNvbnRyYWN0cyA9IFtdO1xuICAgIHRoaXMudmVzc2VscyA9IFtdO1xuICAgIHRoaXMuY2hva2Vwb2ludHMgPSBjcmVhdGVJbml0aWFsQ2hva2Vwb2ludHMoKTtcbiAgICB0aGlzLnN0b3JtcyA9IGNyZWF0ZUluaXRpYWxTdG9ybXMoKTtcbiAgICB0aGlzLmlkU2VxID0gMTtcbiAgICB0aGlzLm5leHRDb250cmFjdERheSA9IDQuNTtcbiAgICB0aGlzLm5leHRFdmVudERheSA9IDc7XG4gICAgdGhpcy5jcmlzaXNTY3JpcHRUcmlnZ2VyZWQuY2xlYXIoKTtcbiAgICB0aGlzLnJuZ1N0YXRlID0gNDg1MjAyNjtcblxuICAgIC8vIFNlZWQgMiBzdGFydGVyIGNvbnRyYWN0cyBpbW1lZGlhdGVseSBvbiBEYXkgMSBzbyBwbGF5ZXIgaGFzIGluc3RhbnQgYWdlbmN5XG4gICAgdGhpcy5zcGF3bkNvbnRyYWN0KCdzaGFuZ2hhaScsICdyb3R0ZXJkYW0nLCAnY29udGFpbmVyJyk7XG4gICAgdGhpcy5zcGF3bkNvbnRyYWN0KCdsb3NfYW5nZWxlcycsICduZXdfeW9yaycsICdncmFpbicpO1xuICB9XG5cbiAgc3RhcnROZXdTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnJlc2V0V29ybGQoKTtcbiAgICB0aGlzLnNwZWVkID0gMTtcbiAgICB0aGlzLmVtaXQoJ3RpY2tlcicsIHtcbiAgICAgIHRleHQ6ICdTaGlmdCBpbml0aWF0ZWQuIFNlbGVjdCBhIGNvbnRyYWN0IGluIHRoZSBEaXNwYXRjaCBRdWV1ZSB0byBldmFsdWF0ZSBjb3JyaWRvcnMgYW5kIGRlcGxveSB2ZXNzZWxzLicsXG4gICAgICBzZXZlcml0eTogJ2luZm8nLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3BpbmcnKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgc2V0U3BlZWQoc3BlZWQ6IDAgfCAxIHwgMik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zcGVlZCA9IHNwZWVkO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBnZXRQaGFzZSgpOiBTaGlmdFBoYXNlIHtcbiAgICBpZiAodGhpcy5kYXkgPj0gNDEpIHJldHVybiAnSE9MSURBWSBTVVJHRSc7XG4gICAgaWYgKHRoaXMuZGF5ID49IDIxKSByZXR1cm4gJ0NIT0tFUE9JTlQgQ1JJU0lTJztcbiAgICByZXR1cm4gJ05PUk1BTCBPUFMnO1xuICB9XG5cbiAgZ2V0T25UaW1lUmF0ZSgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLmRlbGl2ZXJlZFRvdGFsID09PSAwKSByZXR1cm4gMTAwO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKCh0aGlzLmRlbGl2ZXJlZE9uVGltZSAvIHRoaXMuZGVsaXZlcmVkVG90YWwpICogMTAwKTtcbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IFNpbXVsYXRpb25TbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBkYXk6IHRoaXMuZGF5LFxuICAgICAgbWF4RGF5czogdGhpcy5tYXhEYXlzLFxuICAgICAgcGhhc2U6IHRoaXMuZ2V0UGhhc2UoKSxcbiAgICAgIHNwZWVkOiB0aGlzLnNwZWVkLFxuICAgICAgYnVkZ2V0SzogTWF0aC5yb3VuZCh0aGlzLmJ1ZGdldEspLFxuICAgICAgcmVwdXRhdGlvbjogTWF0aC5yb3VuZCh0aGlzLnJlcHV0YXRpb24pLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBkZWxpdmVyZWRUb3RhbDogdGhpcy5kZWxpdmVyZWRUb3RhbCxcbiAgICAgIGRlbGl2ZXJlZE9uVGltZTogdGhpcy5kZWxpdmVyZWRPblRpbWUsXG4gICAgICBvblRpbWVSYXRlOiB0aGlzLmdldE9uVGltZVJhdGUoKSxcbiAgICAgIGNvbnRyYWN0czogdGhpcy5jb250cmFjdHMsXG4gICAgICB2ZXNzZWxzOiB0aGlzLnZlc3NlbHMsXG4gICAgICBjaG9rZXBvaW50czogdGhpcy5jaG9rZXBvaW50cyxcbiAgICAgIHN0b3JtczogdGhpcy5zdG9ybXMsXG4gICAgICBlbmRSZWFzb246IHRoaXMuZW5kUmVhc29uLFxuICAgICAgZ3JhZGU6IHRoaXMuZ3JhZGUsXG4gICAgfTtcbiAgfVxuXG4gIC8qKiBBZHZhbmNlIHNpbXVsYXRpb24gYnkgYGR0U2Vjb25kc2Agb2YgcmVhbCB0aW1lIChzY2FsZXMgd2l0aCBzcGVlZCkuICovXG4gIHN0ZXAoZHRTZWNvbmRzOiBudW1iZXIsIGlnbm9yZVNwZWVkID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IG11bHQgPSBpZ25vcmVTcGVlZCA/IDEgOiB0aGlzLnNwZWVkO1xuICAgIGlmIChtdWx0ID09PSAwIHx8IGR0U2Vjb25kcyA8PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBkZWx0YURheXMgPSAoZHRTZWNvbmRzICogbXVsdCkgLyBTRUNPTkRTX1BFUl9EQVlfMVg7XG4gICAgdGhpcy5kYXkgPSBNYXRoLm1pbih0aGlzLm1heERheXMsIHRoaXMuZGF5ICsgZGVsdGFEYXlzKTtcblxuICAgIC8vIFVwZGF0ZSBjaG9rZXBvaW50cyBhbmQgc3Rvcm1zIHRpbWVyc1xuICAgIGZvciAoY29uc3QgY3Agb2YgT2JqZWN0LnZhbHVlcyh0aGlzLmNob2tlcG9pbnRzKSkge1xuICAgICAgaWYgKGNwLnN0YXR1cyAhPT0gJ05PUk1BTCcpIHtcbiAgICAgICAgY3Auc3RhdHVzRGF5c0xlZnQgLT0gZGVsdGFEYXlzO1xuICAgICAgICBpZiAoY3Auc3RhdHVzRGF5c0xlZnQgPD0gMCkge1xuICAgICAgICAgIGNwLnN0YXR1cyA9ICdOT1JNQUwnO1xuICAgICAgICAgIGNwLnN0YXR1c0RheXNMZWZ0ID0gMDtcbiAgICAgICAgICBjcC5kZWxheURheXMgPSAwO1xuICAgICAgICAgIGNwLnNwb3RGZWVLID0gMDtcbiAgICAgICAgICBjcC5zdGF0dXNEZXRhaWwgPSAnTm9ybWFsIHRyYW5zaXQgcmVzdG9yZWQuJztcbiAgICAgICAgICB0aGlzLmVtaXQoJ3RpY2tlcicsIHtcbiAgICAgICAgICAgIHRleHQ6IGAke2NwLm5hbWV9IGNsZWFyZWQgXHUyMDE0IG5vcm1hbCBtYXJpdGltZSB0cmFuc2l0IHJlc3VtZWQuYCxcbiAgICAgICAgICAgIHNldmVyaXR5OiAnaW5mbycsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0KCdyYWRhclBpbmcnLCB7IGxvbjogY3AubG9uLCBsYXQ6IGNwLmxhdCwgY29sb3I6ICdjeWFuJywgbGFiZWw6IGAke2NwLm5hbWV9IENMRUFSYCB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3Qgc3Qgb2YgT2JqZWN0LnZhbHVlcyh0aGlzLnN0b3JtcykpIHtcbiAgICAgIGlmIChzdC5hY3RpdmUpIHtcbiAgICAgICAgc3QuZGF5c0xlZnQgLT0gZGVsdGFEYXlzO1xuICAgICAgICBpZiAoc3QuZGF5c0xlZnQgPD0gMCkge1xuICAgICAgICAgIHN0LmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHN0LmRheXNMZWZ0ID0gMDtcbiAgICAgICAgICB0aGlzLmVtaXQoJ3RpY2tlcicsIHtcbiAgICAgICAgICAgIHRleHQ6IGAke3N0Lm5hbWV9IGhhcyBkaXNzaXBhdGVkLiBTZWEgbGFuZXMgcmV0dXJuaW5nIHRvIGNhbG0gY29uZGl0aW9ucy5gLFxuICAgICAgICAgICAgc2V2ZXJpdHk6ICdpbmZvJyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIHNjcmlwdGVkIHBoYXNlIHRyYW5zaXRpb25zICYgZHluYW1pYyBkaXNydXB0aW9uc1xuICAgIHRoaXMuY2hlY2tNaWxlc3RvbmVzQW5kRXZlbnRzKCk7XG5cbiAgICAvLyBFeHBpcmUgb3ZlcmR1ZSB1bmFzc2lnbmVkIGNvbnRyYWN0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvbnRyYWN0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY29udHJhY3RzW2ldO1xuICAgICAgaWYgKHRoaXMuZGF5ID49IGMuZXhwaXJlc0RheSkge1xuICAgICAgICB0aGlzLmNvbnRyYWN0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIHRoaXMucmVwdXRhdGlvbiA9IE1hdGgubWF4KDAsIHRoaXMucmVwdXRhdGlvbiAtIDgpO1xuICAgICAgICB0aGlzLmVtaXQoJ3RpY2tlcicsIHtcbiAgICAgICAgICB0ZXh0OiBgQ29udHJhY3QgZXhwaXJlZCB1bmFzc2lnbmVkOiAke2MudmVzc2VsTmFtZX0gKCR7UE9SVFNbYy5mcm9tXS5jb2RlfSBcdTIxOTIgJHtQT1JUU1tjLnRvXS5jb2RlfSkuIC04IFJlcC5gLFxuICAgICAgICAgIHNldmVyaXR5OiAnYWxlcnQnLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAncGVuYWx0eScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIG5ldyBjb250cmFjdHMgcmVndWxhcmx5IChmYXN0ZXIgZHVyaW5nIEhvbGlkYXkgU3VyZ2UhKVxuICAgIGlmICh0aGlzLmRheSA+PSB0aGlzLm5leHRDb250cmFjdERheSAmJiB0aGlzLmNvbnRyYWN0cy5sZW5ndGggPCA0ICYmIHRoaXMuZGF5IDwgdGhpcy5tYXhEYXlzIC0gNCkge1xuICAgICAgdGhpcy5zcGF3blJhbmRvbUNvbnRyYWN0KCk7XG4gICAgICBjb25zdCBwaGFzZSA9IHRoaXMuZ2V0UGhhc2UoKTtcbiAgICAgIGNvbnN0IGNhZGVuY2UgPSBwaGFzZSA9PT0gJ0hPTElEQVkgU1VSR0UnID8gMi42IDogcGhhc2UgPT09ICdDSE9LRVBPSU5UIENSSVNJUycgPyAzLjggOiA0LjQ7XG4gICAgICB0aGlzLm5leHRDb250cmFjdERheSA9IHRoaXMuZGF5ICsgY2FkZW5jZTtcbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIGFjdGl2ZSB2ZXNzZWxzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMudmVzc2Vscy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdiA9IHRoaXMudmVzc2Vsc1tpXTtcblxuICAgICAgLy8gQ2hlY2sgZHluYW1pYyBtaWQtdm95YWdlIHN0b3JtIGVuY291bnRlclxuICAgICAgaWYgKCF2LnN0b3JtSGl0ICYmIHYucHJvZ3Jlc3MgPiAwLjI1ICYmIHYucHJvZ3Jlc3MgPCAwLjgpIHtcbiAgICAgICAgZm9yIChjb25zdCBzeklkIG9mIHYucm91dGUuc3Rvcm1ab25lcykge1xuICAgICAgICAgIGNvbnN0IHN0ID0gdGhpcy5zdG9ybXNbc3pJZF07XG4gICAgICAgICAgaWYgKHN0LmFjdGl2ZSkge1xuICAgICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3Qodi5sb24gLSBzdC5sb24sIHYubGF0IC0gc3QubGF0KTtcbiAgICAgICAgICAgIGlmIChkaXN0IDwgc3QucmFkaXVzRGVnICogMS4xNSkge1xuICAgICAgICAgICAgICB2LnN0b3JtSGl0ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgdi50b3RhbERheXMgKz0gc3QuZGVsYXlEYXlzICogMC42O1xuICAgICAgICAgICAgICB0aGlzLmJ1ZGdldEsgLT0gc3QuZXh0cmFGdWVsSztcbiAgICAgICAgICAgICAgdGhpcy5lbWl0KCd0aWNrZXInLCB7XG4gICAgICAgICAgICAgICAgdGV4dDogYCR7di5jb250cmFjdC52ZXNzZWxOYW1lfSByZXJvdXRpbmcgYXJvdW5kICR7c3QubmFtZX06ICskJHtzdC5leHRyYUZ1ZWxLfWsgZnVlbCBidXJuICYgKyR7KHN0LmRlbGF5RGF5cyAqIDAuNikudG9GaXhlZCgxKX1kIGRlbGF5IWAsXG4gICAgICAgICAgICAgICAgc2V2ZXJpdHk6ICdhbGVydCcsXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICB0aGlzLmVtaXQoJ3JhZGFyUGluZycsIHsgbG9uOiB2LmxvbiwgbGF0OiB2LmxhdCwgY29sb3I6ICdhbWJlcicgfSk7XG4gICAgICAgICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2FsZXJ0Jyk7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB2LmVsYXBzZWREYXlzICs9IGRlbHRhRGF5cztcbiAgICAgIHYucHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB2LmVsYXBzZWREYXlzIC8gTWF0aC5tYXgoMC4xLCB2LnRvdGFsRGF5cykpO1xuICAgICAgY29uc3QgcG9zID0gc2FtcGxlUm91dGVQb3NpdGlvbih2LnJvdXRlLndheXBvaW50cywgdi5wcm9ncmVzcyk7XG4gICAgICB2LmxvbiA9IHBvcy5sb247XG4gICAgICB2LmxhdCA9IHBvcy5sYXQ7XG4gICAgICB2LmhlYWRpbmdSYWQgPSBwb3MuaGVhZGluZ1JhZDtcblxuICAgICAgaWYgKHYucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLmNvbXBsZXRlVmVzc2VsRGVsaXZlcnkodik7XG4gICAgICAgIHRoaXMudmVzc2Vscy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZmFpbHVyZSBjb25kaXRpb25zXG4gICAgaWYgKHRoaXMuYnVkZ2V0SyA8PSAtMTUwKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KCdPUEVSQVRJT05BTCBJTlNPTFZFTkNZIFx1MjAxNCBPcGVyYXRpbmcgYnVkZ2V0IGZlbGwgYmVsb3cgLSQxNTBrIGNyZWRpdCBsaW1pdC4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMucmVwdXRhdGlvbiA8PSAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KCdDT05UUkFDVCBURVJNSU5BVEVEIFx1MjAxNCBGbGVldCByZXB1dGF0aW9uIGNvbGxhcHNlZCBkdWUgdG8gbWlzc2VkIGRlbGl2ZXJpZXMuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmRheSA+PSB0aGlzLm1heERheXMpIHtcbiAgICAgIHRoaXMuZmluaXNoU2hpZnQoJzYwLURheSBHbG9iYWwgRnJlaWdodCBPcGVyYXRpb25zIFNoaWZ0IENvbXBsZXRlIScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHdob2xlRGF5ID0gTWF0aC5mbG9vcih0aGlzLmRheSk7XG4gICAgaWYgKHdob2xlRGF5ICE9PSB0aGlzLmxhc3RXaG9sZURheSkge1xuICAgICAgdGhpcy5sYXN0V2hvbGVEYXkgPSB3aG9sZURheTtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaGVja01pbGVzdG9uZXNBbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gRGF5IDY6IFBhbmFtYSBMb3cgV2F0ZXIgKHRlYWNoZXMgZHJhZnQgbGltaXQgbWVjaGFuaWMhKVxuICAgIGlmICh0aGlzLmRheSA+PSA2ICYmICF0aGlzLmNyaXNpc1NjcmlwdFRyaWdnZXJlZC5oYXMoNikpIHtcbiAgICAgIHRoaXMuY3Jpc2lzU2NyaXB0VHJpZ2dlcmVkLmFkZCg2KTtcbiAgICAgIHRoaXMuYXBwbHlDaG9rZXBvaW50RGlzcnVwdGlvbihcbiAgICAgICAgJ3BhbmFtYScsXG4gICAgICAgICdMT1dfV0FURVInLFxuICAgICAgICAxMSxcbiAgICAgICAgMyxcbiAgICAgICAgNDgsXG4gICAgICAgICdHYXR1biBMYWtlIGRyb3VnaHQhIERyYWZ0IGxpbWl0IGN1dCB0byAxMi4wbSBcdTIwMTQgaGVhdnkgR3JhaW4gVGFua2VycyBibG9ja2VkLidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gRGF5IDE0OiBNYWxhY2NhIFBpcmFjeSAvIENvbmdlc3Rpb24gQWxlcnRcbiAgICBpZiAodGhpcy5kYXkgPj0gMTQgJiYgIXRoaXMuY3Jpc2lzU2NyaXB0VHJpZ2dlcmVkLmhhcygxNCkpIHtcbiAgICAgIHRoaXMuY3Jpc2lzU2NyaXB0VHJpZ2dlcmVkLmFkZCgxNCk7XG4gICAgICB0aGlzLmFwcGx5Q2hva2Vwb2ludERpc3J1cHRpb24oXG4gICAgICAgICdtYWxhY2NhJyxcbiAgICAgICAgJ1BJUkFDWV9BTEVSVCcsXG4gICAgICAgIDksXG4gICAgICAgIDIuNSxcbiAgICAgICAgMjgsXG4gICAgICAgICdNYXJpdGltZSBzZWN1cml0eSBhbGVydCBpbiBTdHJhaXQgb2YgTWFsYWNjYS4gRXNjb3J0IC8gcHJpb3JpdHkgY29udm95IGFjdGl2ZS4nXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIERheSAyMTogUGhhc2UgMiBcdTIwMTQgQ0hPS0VQT0lOVCBDUklTSVMgKFN1ZXogQ2FuYWwgQ2xvc3VyZSEpXG4gICAgaWYgKHRoaXMuZGF5ID49IDIxICYmICF0aGlzLmNyaXNpc1NjcmlwdFRyaWdnZXJlZC5oYXMoMjEpKSB7XG4gICAgICB0aGlzLmNyaXNpc1NjcmlwdFRyaWdnZXJlZC5hZGQoMjEpO1xuICAgICAgdGhpcy5hcHBseUNob2tlcG9pbnREaXNydXB0aW9uKFxuICAgICAgICAnc3VleicsXG4gICAgICAgICdDTE9TRUQnLFxuICAgICAgICAxMCxcbiAgICAgICAgMCxcbiAgICAgICAgMCxcbiAgICAgICAgJ0dST1VOREVEIFZFU1NFTDogU3VleiBDYW5hbCBDTE9TRUQhIFJlcm91dGUgYXJvdW5kIENhcGUgb2YgR29vZCBIb3BlLidcbiAgICAgICk7XG4gICAgICB0aGlzLmFjdGl2YXRlU3Rvcm0oJ2luZGlhbl9tb25zb29uJywgOCk7XG4gICAgfVxuXG4gICAgLy8gRGF5IDMyOiBTdWV6IHJlb3BlbnMgaW50byBoZWF2eSBjb25nZXN0aW9uIHdpdGggc3VyZ2luZyBzcG90IG1hcmtldCArIEhvcm11eiBhbGVydFxuICAgIGlmICh0aGlzLmRheSA+PSAzMiAmJiAhdGhpcy5jcmlzaXNTY3JpcHRUcmlnZ2VyZWQuaGFzKDMyKSkge1xuICAgICAgdGhpcy5jcmlzaXNTY3JpcHRUcmlnZ2VyZWQuYWRkKDMyKTtcbiAgICAgIHRoaXMuYXBwbHlDaG9rZXBvaW50RGlzcnVwdGlvbihcbiAgICAgICAgJ3N1ZXonLFxuICAgICAgICAnQ09OR0VTVElPTicsXG4gICAgICAgIDEwLFxuICAgICAgICA1LjUsXG4gICAgICAgIDg1LFxuICAgICAgICAnU3VleiBiYWNrbG9nOiA1LjVkIHF1ZXVlISBTdXJnaW5nIHNwb3QtbWFya2V0IHByaW9yaXR5IHNsb3RzICgkODVrKS4nXG4gICAgICApO1xuICAgICAgdGhpcy5hcHBseUNob2tlcG9pbnREaXNydXB0aW9uKFxuICAgICAgICAnaG9ybXV6JyxcbiAgICAgICAgJ1BJUkFDWV9BTEVSVCcsXG4gICAgICAgIDksXG4gICAgICAgIDMsXG4gICAgICAgIDQyLFxuICAgICAgICAnU3RyYWl0IG9mIEhvcm11eiBzZWN1cml0eSBhbGVydCBcdTIwMTQgd2FyLXJpc2sgZXNjb3J0ICYgZGVsYXlzLidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gRGF5IDQxOiBQaGFzZSAzIFx1MjAxNCBIT0xJREFZIEVMRUNUUk9OSUNTIFNVUkdFIVxuICAgIGlmICh0aGlzLmRheSA+PSA0MSAmJiAhdGhpcy5jcmlzaXNTY3JpcHRUcmlnZ2VyZWQuaGFzKDQxKSkge1xuICAgICAgdGhpcy5jcmlzaXNTY3JpcHRUcmlnZ2VyZWQuYWRkKDQxKTtcbiAgICAgIHRoaXMuZW1pdCgndGlja2VyJywge1xuICAgICAgICB0ZXh0OiAnSE9MSURBWSBFTEVDVFJPTklDUyBTVVJHRTogSGlnaC1wYXlvdXQgZXhwcmVzcyBjb250cmFjdHMgYXJyaXZpbmcgd2l0aCB0aWdodCBkZWxpdmVyeSB3aW5kb3dzIScsXG4gICAgICAgIHNldmVyaXR5OiAnY3Jpc2lzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY3Jpc2lzJyk7XG4gICAgICB0aGlzLmFwcGx5Q2hva2Vwb2ludERpc3J1cHRpb24oXG4gICAgICAgICdwYW5hbWEnLFxuICAgICAgICAnQ09OR0VTVElPTicsXG4gICAgICAgIDEyLFxuICAgICAgICA0LjUsXG4gICAgICAgIDc1LFxuICAgICAgICAnSG9saWRheSBydXNoIHF1ZXVlIGF0IFBhbmFtYSBDYW5hbCEgU3BvdC1tYXJrZXQgcHJpb3JpdHkgc2xvdCBzdXJnZWQgdG8gJDc1ay4nXG4gICAgICApO1xuICAgICAgdGhpcy5hY3RpdmF0ZVN0b3JtKCdzb3V0aF9jaGluYV9zZWEnLCA5KTtcbiAgICAgIHRoaXMuc3Bhd25Db250cmFjdCgnc2hhbmdoYWknLCAnbmV3X3lvcmsnLCAnZWxlY3Ryb25pY3MnKTtcbiAgICAgIHRoaXMuc3Bhd25Db250cmFjdCgnc2hhbmdoYWknLCAncm90dGVyZGFtJywgJ2VsZWN0cm9uaWNzJyk7XG4gICAgfVxuXG4gICAgLy8gQWRkaXRpb25hbCBkeW5hbWljIHN0b3JtcyAvIGRpc3J1cHRpb25zIG9uIHNjaGVkdWxlXG4gICAgaWYgKHRoaXMuZGF5ID49IHRoaXMubmV4dEV2ZW50RGF5KSB7XG4gICAgICB0aGlzLm5leHRFdmVudERheSA9IHRoaXMuZGF5ICsgOSArIHRoaXMucmFuZCgpICogNTtcbiAgICAgIGNvbnN0IHN0b3JtSWRzOiBTdG9ybVpvbmVJZFtdID0gWydzb3V0aF9jaGluYV9zZWEnLCAnbm9ydGhfYXRsYW50aWMnLCAnY2FwZV9ob3JuX3NlYXMnLCAnaW5kaWFuX21vbnNvb24nXTtcbiAgICAgIGNvbnN0IGNob3NlblN0b3JtID0gdGhpcy5waWNrKHN0b3JtSWRzKTtcbiAgICAgIGlmICghdGhpcy5zdG9ybXNbY2hvc2VuU3Rvcm1dLmFjdGl2ZSkge1xuICAgICAgICB0aGlzLmFjdGl2YXRlU3Rvcm0oY2hvc2VuU3Rvcm0sIDcgKyBNYXRoLmZsb29yKHRoaXMucmFuZCgpICogNCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlDaG9rZXBvaW50RGlzcnVwdGlvbihcbiAgICBpZDogQ2hva2Vwb2ludElkLFxuICAgIHN0YXR1czogQ2hva2Vwb2ludFN0YXRlWydzdGF0dXMnXSxcbiAgICBkdXJhdGlvbkRheXM6IG51bWJlcixcbiAgICBkZWxheURheXM6IG51bWJlcixcbiAgICBzcG90RmVlSzogbnVtYmVyLFxuICAgIGRldGFpbDogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNwID0gdGhpcy5jaG9rZXBvaW50c1tpZF07XG4gICAgY3Auc3RhdHVzID0gc3RhdHVzO1xuICAgIGNwLnN0YXR1c0RheXNMZWZ0ID0gZHVyYXRpb25EYXlzO1xuICAgIGNwLmRlbGF5RGF5cyA9IGRlbGF5RGF5cztcbiAgICBjcC5zcG90RmVlSyA9IHNwb3RGZWVLO1xuICAgIGNwLnN0YXR1c0RldGFpbCA9IGRldGFpbDtcblxuICAgIGNvbnN0IGlzUmVkID0gc3RhdHVzID09PSAnQ0xPU0VEJyB8fCBzdGF0dXMgPT09ICdMT1dfV0FURVInO1xuICAgIHRoaXMuZW1pdCgncmFkYXJQaW5nJywge1xuICAgICAgbG9uOiBjcC5sb24sXG4gICAgICBsYXQ6IGNwLmxhdCxcbiAgICAgIGNvbG9yOiBpc1JlZCA/ICdyZWQnIDogJ2FtYmVyJyxcbiAgICAgIGxhYmVsOiBgJHtjcC5uYW1lLnRvVXBwZXJDYXNlKCl9ICR7c3RhdHVzLnJlcGxhY2UoJ18nLCAnICcpfWAsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0KCd0aWNrZXInLCB7XG4gICAgICB0ZXh0OiBgJHtjcC5uYW1lfTogJHtkZXRhaWx9YCxcbiAgICAgIHNldmVyaXR5OiBzdGF0dXMgPT09ICdDTE9TRUQnID8gJ2NyaXNpcycgOiAnYWxlcnQnLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc2Z4Jywgc3RhdHVzID09PSAnQ0xPU0VEJyA/ICdjcmlzaXMnIDogJ2FsZXJ0Jyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHByaXZhdGUgYWN0aXZhdGVTdG9ybShpZDogU3Rvcm1ab25lSWQsIGR1cmF0aW9uRGF5czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0b3Jtc1tpZF07XG4gICAgc3QuYWN0aXZlID0gdHJ1ZTtcbiAgICBzdC5kYXlzTGVmdCA9IGR1cmF0aW9uRGF5cztcbiAgICB0aGlzLmVtaXQoJ3JhZGFyUGluZycsIHsgbG9uOiBzdC5sb24sIGxhdDogc3QubGF0LCBjb2xvcjogJ2FtYmVyJywgbGFiZWw6IHN0Lm5hbWUudG9VcHBlckNhc2UoKSB9KTtcbiAgICB0aGlzLmVtaXQoJ3RpY2tlcicsIHtcbiAgICAgIHRleHQ6IGBXRUFUSEVSIEFMRVJUOiAke3N0Lm5hbWV9IGFjdGl2ZSAoJHtkdXJhdGlvbkRheXN9ZCkgXHUyMDE0IHNoaXBzIGNyb3NzaW5nIGZhY2UgKyQke3N0LmV4dHJhRnVlbEt9ayBmdWVsIGJ1cm4uYCxcbiAgICAgIHNldmVyaXR5OiAnYWxlcnQnLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2FsZXJ0Jyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SYW5kb21Db250cmFjdCgpOiB2b2lkIHtcbiAgICBjb25zdCBbZnJvbSwgdG9dID0gdGhpcy5waWNrKFJPVVRFX1BBSVJTKTtcbiAgICBjb25zdCBwaGFzZSA9IHRoaXMuZ2V0UGhhc2UoKTtcbiAgICBsZXQgY2FyZ29UeXBlOiBDYXJnb1R5cGUgPSAnY29udGFpbmVyJztcbiAgICBjb25zdCByID0gdGhpcy5yYW5kKCk7XG4gICAgaWYgKHBoYXNlID09PSAnSE9MSURBWSBTVVJHRScpIHtcbiAgICAgIGNhcmdvVHlwZSA9IHIgPCAwLjUyID8gJ2VsZWN0cm9uaWNzJyA6IHIgPCAwLjc4ID8gJ2NvbnRhaW5lcicgOiAnZ3JhaW4nO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdDSE9LRVBPSU5UIENSSVNJUycpIHtcbiAgICAgIGNhcmdvVHlwZSA9IHIgPCAwLjQ4ID8gJ2NvbnRhaW5lcicgOiByIDwgMC44NSA/ICdncmFpbicgOiAnZWxlY3Ryb25pY3MnO1xuICAgIH0gZWxzZSB7XG4gICAgICBjYXJnb1R5cGUgPSByIDwgMC41OCA/ICdjb250YWluZXInIDogJ2dyYWluJztcbiAgICB9XG4gICAgdGhpcy5zcGF3bkNvbnRyYWN0KGZyb20sIHRvLCBjYXJnb1R5cGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNvbnRyYWN0KGZyb206IFBvcnRJZCwgdG86IFBvcnRJZCwgY2FyZ29UeXBlOiBDYXJnb1R5cGUpOiB2b2lkIHtcbiAgICBjb25zdCByb3V0ZXMgPSBnZXRSb3V0ZXNCZXR3ZWVuKGZyb20sIHRvKTtcbiAgICBpZiAocm91dGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgZmFzdGVzdCA9IHJvdXRlcy5yZWR1Y2UoKGEsIGIpID0+IChhLmJhc2VEYXlzIDwgYi5iYXNlRGF5cyA/IGEgOiBiKSwgcm91dGVzWzBdKTtcbiAgICBjb25zdCBpc0VsZWN0cm9uaWNzID0gY2FyZ29UeXBlID09PSAnZWxlY3Ryb25pY3MnO1xuICAgIGNvbnN0IGlzR3JhaW4gPSBjYXJnb1R5cGUgPT09ICdncmFpbic7XG5cbiAgICBjb25zdCBzbGFjayA9IGlzRWxlY3Ryb25pY3MgPyAzLjUgOiBpc0dyYWluID8gOS41IDogNy4wO1xuICAgIGNvbnN0IHdpbmRvd0RheXMgPSBNYXRoLnJvdW5kKGZhc3Rlc3QuYmFzZURheXMgKyBzbGFjayk7XG4gICAgY29uc3QgZHJhZnRNID0gaXNHcmFpbiA/IDE0LjUgOiBpc0VsZWN0cm9uaWNzID8gMTAuNSA6IDExLjI7XG4gICAgY29uc3QgYmFzZVBheW91dCA9IE1hdGgucm91bmQoZmFzdGVzdC5iYXNlRnVlbEsgKiAyLjI1ICsgKGlzRWxlY3Ryb25pY3MgPyAxMzUgOiBpc0dyYWluID8gODIgOiA3MCkpO1xuICAgIGNvbnN0IGxhdGVQZW5hbHR5SyA9IE1hdGgucm91bmQoYmFzZVBheW91dCAqIChpc0VsZWN0cm9uaWNzID8gMC40NSA6IDAuMykpO1xuXG4gICAgY29uc3QgcHJlZml4ID0gdGhpcy5waWNrKFZFU1NFTF9QUkVGSVhFU1tjYXJnb1R5cGVdKTtcbiAgICBjb25zdCBpZCA9IGBDLSR7dGhpcy5pZFNlcSsrfWA7XG4gICAgY29uc3QgY29udHJhY3Q6IENhcmdvQ29udHJhY3QgPSB7XG4gICAgICBpZCxcbiAgICAgIGNhcmdvVHlwZSxcbiAgICAgIGNhcmdvTGFiZWw6XG4gICAgICAgIGNhcmdvVHlwZSA9PT0gJ2VsZWN0cm9uaWNzJ1xuICAgICAgICAgID8gJ0hvbGlkYXkgRWxlY3Ryb25pY3MnXG4gICAgICAgICAgOiBjYXJnb1R5cGUgPT09ICdncmFpbidcbiAgICAgICAgICAgID8gJ0J1bGsgR3JhaW4gVGFua2VyJ1xuICAgICAgICAgICAgOiAnQ29udGFpbmVyIEZyZWlnaHQnLFxuICAgICAgdmVzc2VsTmFtZTogYCR7cHJlZml4fSAkezEwMCArIHRoaXMuaWRTZXF9YCxcbiAgICAgIGZyb20sXG4gICAgICB0byxcbiAgICAgIGRyYWZ0TSxcbiAgICAgIGNyZWF0ZWREYXk6IHRoaXMuZGF5LFxuICAgICAgd2luZG93RGF5cyxcbiAgICAgIGRlYWRsaW5lRGF5OiBNYXRoLnJvdW5kKCh0aGlzLmRheSArIHdpbmRvd0RheXMpICogMTApIC8gMTAsXG4gICAgICBwYXlvdXRLOiBiYXNlUGF5b3V0LFxuICAgICAgbGF0ZVBlbmFsdHlLLFxuICAgICAgZXhwaXJlc0RheTogdGhpcy5kYXkgKyA5LFxuICAgIH07XG5cbiAgICB0aGlzLmNvbnRyYWN0cy5wdXNoKGNvbnRyYWN0KTtcbiAgICBjb25zdCBwID0gUE9SVFNbZnJvbV07XG4gICAgdGhpcy5lbWl0KCdyYWRhclBpbmcnLCB7XG4gICAgICBsb246IHAubG9uLFxuICAgICAgbGF0OiBwLmxhdCxcbiAgICAgIGNvbG9yOiBpc0VsZWN0cm9uaWNzID8gJ21hZ2VudGEnIDogJ2N5YW4nLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICAvKiogQ2FsY3VsYXRlIGZ1bGwgbGFuZGVkIGZyZWlnaHQgZWNvbm9taWNzLCBkZWxheXMsIGRyYWZ0IGNvbXBsaWFuY2UsIGFuZCByaXNrIGZvciBhIHJvdXRlLiAqL1xuICBldmFsdWF0ZVJvdXRlKGNvbnRyYWN0OiBDYXJnb0NvbnRyYWN0LCByb3V0ZTogUm91dGVEZWYsIHVzZVNwb3RQcmlvcml0eTogYm9vbGVhbik6IFJvdXRlRXZhbHVhdGlvbiB7XG4gICAgbGV0IGJsb2NrZWQgPSBmYWxzZTtcbiAgICBsZXQgYmxvY2tlZFJlYXNvbjogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IHRyYW5zaXRGZWVLID0gMDtcbiAgICBsZXQgc3BvdEZlZUsgPSAwO1xuICAgIGxldCBzcG90QXZhaWxhYmxlID0gZmFsc2U7XG4gICAgbGV0IHNwb3REYXlzU2F2ZWQgPSAwO1xuICAgIGxldCBkZWxheURheXMgPSAwO1xuICAgIGxldCBmdWVsQ29zdEsgPSByb3V0ZS5iYXNlRnVlbEs7XG4gICAgbGV0IHJpc2tTY29yZSA9IDA7XG4gICAgY29uc3Qgd2FybmluZ3M6IHN0cmluZ1tdID0gW107XG5cbiAgICAvLyBIZWF2eSBncmFpbiB0YW5rZXJzIGJ1cm4gfjEyJSBtb3JlIGJ1bmtlciBmdWVsXG4gICAgaWYgKGNvbnRyYWN0LmNhcmdvVHlwZSA9PT0gJ2dyYWluJykge1xuICAgICAgZnVlbENvc3RLID0gTWF0aC5yb3VuZChmdWVsQ29zdEsgKiAxLjEyKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNwSWQgb2Ygcm91dGUuY2hva2Vwb2ludHMpIHtcbiAgICAgIGNvbnN0IGNwID0gdGhpcy5jaG9rZXBvaW50c1tjcElkXTtcbiAgICAgIHRyYW5zaXRGZWVLICs9IGNwLmJhc2VGZWVLO1xuXG4gICAgICBpZiAoY3Auc3RhdHVzID09PSAnQ0xPU0VEJykge1xuICAgICAgICBibG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgYmxvY2tlZFJlYXNvbiA9IGAke2NwLm5hbWV9IGlzIENMT1NFRCBcdTIwMTQgc2VsZWN0IGEgZGV0b3VyIGNvcnJpZG9yLmA7XG4gICAgICAgIHJpc2tTY29yZSArPSAzO1xuICAgICAgfSBlbHNlIGlmIChjcC5zdGF0dXMgPT09ICdMT1dfV0FURVInKSB7XG4gICAgICAgIGlmIChjb250cmFjdC5kcmFmdE0gPiBjcC5sb3dXYXRlckRyYWZ0TSkge1xuICAgICAgICAgIGJsb2NrZWQgPSB0cnVlO1xuICAgICAgICAgIGJsb2NrZWRSZWFzb24gPSBgRFJBRlQgRVhDRUVERUQgYXQgJHtjcC5uYW1lfSAoJHtjb250cmFjdC5kcmFmdE19bSA+ICR7Y3AubG93V2F0ZXJEcmFmdE19bSBsaW1pdCkuYDtcbiAgICAgICAgICByaXNrU2NvcmUgKz0gMztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB3YXJuaW5ncy5wdXNoKGAke2NwLm5hbWV9OiBMb3cgV2F0ZXIgKCske2NwLmRlbGF5RGF5c31kIHF1ZXVlKWApO1xuICAgICAgICAgIHNwb3RBdmFpbGFibGUgPSB0cnVlO1xuICAgICAgICAgIHNwb3REYXlzU2F2ZWQgKz0gY3AuZGVsYXlEYXlzO1xuICAgICAgICAgIGlmICh1c2VTcG90UHJpb3JpdHkpIHtcbiAgICAgICAgICAgIHNwb3RGZWVLICs9IGNwLnNwb3RGZWVLO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBkZWxheURheXMgKz0gY3AuZGVsYXlEYXlzO1xuICAgICAgICAgIH1cbiAgICAgICAgICByaXNrU2NvcmUgKz0gMTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjcC5zdGF0dXMgPT09ICdDT05HRVNUSU9OJykge1xuICAgICAgICB3YXJuaW5ncy5wdXNoKGAke2NwLm5hbWV9OiBDb25nZXN0ZWQgKCske2NwLmRlbGF5RGF5c31kKWApO1xuICAgICAgICBzcG90QXZhaWxhYmxlID0gdHJ1ZTtcbiAgICAgICAgc3BvdERheXNTYXZlZCArPSBjcC5kZWxheURheXM7XG4gICAgICAgIGlmICh1c2VTcG90UHJpb3JpdHkpIHtcbiAgICAgICAgICBzcG90RmVlSyArPSBjcC5zcG90RmVlSztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBkZWxheURheXMgKz0gY3AuZGVsYXlEYXlzO1xuICAgICAgICB9XG4gICAgICAgIHJpc2tTY29yZSArPSAxO1xuICAgICAgfSBlbHNlIGlmIChjcC5zdGF0dXMgPT09ICdQSVJBQ1lfQUxFUlQnKSB7XG4gICAgICAgIHdhcm5pbmdzLnB1c2goYCR7Y3AubmFtZX06IFNlY3VyaXR5IEFsZXJ0YCk7XG4gICAgICAgIHNwb3RBdmFpbGFibGUgPSB0cnVlO1xuICAgICAgICBzcG90RGF5c1NhdmVkICs9IGNwLmRlbGF5RGF5cztcbiAgICAgICAgaWYgKHVzZVNwb3RQcmlvcml0eSkge1xuICAgICAgICAgIHNwb3RGZWVLICs9IGNwLnNwb3RGZWVLO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGRlbGF5RGF5cyArPSBjcC5kZWxheURheXM7XG4gICAgICAgICAgcmlza1Njb3JlICs9IDI7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHN6SWQgb2Ygcm91dGUuc3Rvcm1ab25lcykge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnN0b3Jtc1tzeklkXTtcbiAgICAgIGlmIChzdC5hY3RpdmUpIHtcbiAgICAgICAgZnVlbENvc3RLICs9IHN0LmV4dHJhRnVlbEs7XG4gICAgICAgIGRlbGF5RGF5cyArPSBzdC5kZWxheURheXM7XG4gICAgICAgIHJpc2tTY29yZSArPSAyO1xuICAgICAgICB3YXJuaW5ncy5wdXNoKGAke3N0Lm5hbWV9ICgrJCR7c3QuZXh0cmFGdWVsS31rIGZ1ZWwsICske3N0LmRlbGF5RGF5c31kKWApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEVsZWN0cm9uaWNzIGV4cHJlc3Mgc2hpcHMgc2FpbCAxMiUgZmFzdGVyXG4gICAgY29uc3Qgc3BlZWRGYWN0b3IgPSBjb250cmFjdC5jYXJnb1R5cGUgPT09ICdlbGVjdHJvbmljcycgPyAwLjg4IDogMS4wO1xuICAgIGNvbnN0IGVzdGltYXRlZERheXMgPSBNYXRoLnJvdW5kKChyb3V0ZS5iYXNlRGF5cyAqIHNwZWVkRmFjdG9yICsgZGVsYXlEYXlzKSAqIDEwKSAvIDEwO1xuICAgIGNvbnN0IHByb2plY3RlZEFycml2YWxEYXkgPSBNYXRoLnJvdW5kKCh0aGlzLmRheSArIGVzdGltYXRlZERheXMpICogMTApIC8gMTA7XG4gICAgY29uc3Qgd2lsbEJlTGF0ZSA9IHByb2plY3RlZEFycml2YWxEYXkgPiBjb250cmFjdC5kZWFkbGluZURheTtcbiAgICBjb25zdCB0b3RhbENvc3RLID0gTWF0aC5yb3VuZChmdWVsQ29zdEsgKyB0cmFuc2l0RmVlSyArIHNwb3RGZWVLKTtcbiAgICBjb25zdCBleHBlY3RlZFJldmVudWUgPSB3aWxsQmVMYXRlID8gY29udHJhY3QucGF5b3V0SyAtIGNvbnRyYWN0LmxhdGVQZW5hbHR5SyA6IGNvbnRyYWN0LnBheW91dEs7XG4gICAgY29uc3QgcHJvamVjdGVkTmV0SyA9IE1hdGgucm91bmQoZXhwZWN0ZWRSZXZlbnVlIC0gdG90YWxDb3N0Syk7XG5cbiAgICBjb25zdCByaXNrTGV2ZWw6IFJvdXRlRXZhbHVhdGlvblsncmlza0xldmVsJ10gPVxuICAgICAgYmxvY2tlZCB8fCByaXNrU2NvcmUgPj0gMyB8fCB3aWxsQmVMYXRlID8gJ0hJR0gnIDogcmlza1Njb3JlID49IDEgPyAnTU9ERVJBVEUnIDogJ0xPVyc7XG5cbiAgICByZXR1cm4ge1xuICAgICAgcm91dGUsXG4gICAgICBibG9ja2VkLFxuICAgICAgYmxvY2tlZFJlYXNvbixcbiAgICAgIGZ1ZWxDb3N0SyxcbiAgICAgIHRyYW5zaXRGZWVLLFxuICAgICAgc3BvdEZlZUssXG4gICAgICBzcG90QXZhaWxhYmxlLFxuICAgICAgc3BvdERheXNTYXZlZCxcbiAgICAgIHRvdGFsQ29zdEssXG4gICAgICBlc3RpbWF0ZWREYXlzLFxuICAgICAgcHJvamVjdGVkQXJyaXZhbERheSxcbiAgICAgIHdpbGxCZUxhdGUsXG4gICAgICBwcm9qZWN0ZWROZXRLLFxuICAgICAgcmlza0xldmVsLFxuICAgICAgd2FybmluZ3MsXG4gICAgfTtcbiAgfVxuXG4gIGRpc3BhdGNoQ29udHJhY3QoY29udHJhY3RJZDogc3RyaW5nLCByb3V0ZUlkOiBzdHJpbmcsIHVzZVNwb3RQcmlvcml0eTogYm9vbGVhbik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5jb250cmFjdHMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSBjb250cmFjdElkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvbnRyYWN0ID0gdGhpcy5jb250cmFjdHNbaWR4XTtcbiAgICBjb25zdCByb3V0ZXMgPSBnZXRSb3V0ZXNCZXR3ZWVuKGNvbnRyYWN0LmZyb20sIGNvbnRyYWN0LnRvKTtcbiAgICBjb25zdCByb3V0ZSA9IHJvdXRlcy5maW5kKChyKSA9PiByLmlkID09PSByb3V0ZUlkKTtcbiAgICBpZiAoIXJvdXRlKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBldmFsUmVzID0gdGhpcy5ldmFsdWF0ZVJvdXRlKGNvbnRyYWN0LCByb3V0ZSwgdXNlU3BvdFByaW9yaXR5KTtcbiAgICBpZiAoZXZhbFJlcy5ibG9ja2VkKSByZXR1cm4gZmFsc2U7XG5cbiAgICAvLyBEZWR1Y3QgbGFuZGVkIG9wZXJhdGluZyBjb3N0cyB1cGZyb250XG4gICAgdGhpcy5idWRnZXRLIC09IGV2YWxSZXMudG90YWxDb3N0SztcbiAgICB0aGlzLmNvbnRyYWN0cy5zcGxpY2UoaWR4LCAxKTtcblxuICAgIGNvbnN0IHN0YXJ0UG9zID0gc2FtcGxlUm91dGVQb3NpdGlvbihyb3V0ZS53YXlwb2ludHMsIDApO1xuICAgIGNvbnN0IHZlc3NlbDogQWN0aXZlVmVzc2VsID0ge1xuICAgICAgaWQ6IGBWLSR7dGhpcy5pZFNlcSsrfWAsXG4gICAgICBjb250cmFjdCxcbiAgICAgIHJvdXRlLFxuICAgICAgdXNlU3BvdFByaW9yaXR5LFxuICAgICAgc3RhcnREYXk6IHRoaXMuZGF5LFxuICAgICAgdG90YWxEYXlzOiBldmFsUmVzLmVzdGltYXRlZERheXMsXG4gICAgICBlbGFwc2VkRGF5czogMCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgY29zdFBhaWRLOiBldmFsUmVzLnRvdGFsQ29zdEssXG4gICAgICBzdG9ybUhpdDogZmFsc2UsXG4gICAgICBleHRyYURlbGF5QXBwbGllZDogMCxcbiAgICAgIGxvbjogc3RhcnRQb3MubG9uLFxuICAgICAgbGF0OiBzdGFydFBvcy5sYXQsXG4gICAgICBoZWFkaW5nUmFkOiBzdGFydFBvcy5oZWFkaW5nUmFkLFxuICAgIH07XG5cbiAgICB0aGlzLnZlc3NlbHMucHVzaCh2ZXNzZWwpO1xuICAgIHRoaXMuZW1pdCgncmFkYXJQaW5nJywge1xuICAgICAgbG9uOiBzdGFydFBvcy5sb24sXG4gICAgICBsYXQ6IHN0YXJ0UG9zLmxhdCxcbiAgICAgIGNvbG9yOiBjb250cmFjdC5jYXJnb1R5cGUgPT09ICdlbGVjdHJvbmljcycgPyAnbWFnZW50YScgOiAnY3lhbicsXG4gICAgfSk7XG4gICAgdGhpcy5lbWl0KCd0aWNrZXInLCB7XG4gICAgICB0ZXh0OiBgRGlzcGF0Y2hlZCAke2NvbnRyYWN0LnZlc3NlbE5hbWV9IHZpYSAke3JvdXRlLm5hbWV9ICgkJHtldmFsUmVzLnRvdGFsQ29zdEt9ayBsYW5kZWQgY29zdCwgRVRBICR7ZXZhbFJlcy5lc3RpbWF0ZWREYXlzfWQpLmAsXG4gICAgICBzZXZlcml0eTogJ2luZm8nLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2xvY2tfaW4nKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVZlc3NlbERlbGl2ZXJ5KHY6IEFjdGl2ZVZlc3NlbCk6IHZvaWQge1xuICAgIGNvbnN0IG9uVGltZSA9IHRoaXMuZGF5IDw9IHYuY29udHJhY3QuZGVhZGxpbmVEYXkgKyAwLjE1O1xuICAgIHRoaXMuZGVsaXZlcmVkVG90YWwgKz0gMTtcbiAgICBjb25zdCBkZXN0ID0gUE9SVFNbdi5jb250cmFjdC50b107XG5cbiAgICBpZiAob25UaW1lKSB7XG4gICAgICB0aGlzLmRlbGl2ZXJlZE9uVGltZSArPSAxO1xuICAgICAgY29uc3QgYm9udXMgPSB2LmNvbnRyYWN0LmNhcmdvVHlwZSA9PT0gJ2VsZWN0cm9uaWNzJyA/IDM1IDogMDtcbiAgICAgIGNvbnN0IHBheW91dCA9IHYuY29udHJhY3QucGF5b3V0SyArIGJvbnVzO1xuICAgICAgdGhpcy5idWRnZXRLICs9IHBheW91dDtcbiAgICAgIHRoaXMucmVwdXRhdGlvbiA9IE1hdGgubWluKDEwMCwgdGhpcy5yZXB1dGF0aW9uICsgKHYuY29udHJhY3QuY2FyZ29UeXBlID09PSAnZWxlY3Ryb25pY3MnID8gNiA6IDMpKTtcbiAgICAgIGNvbnN0IHByb2ZpdCA9IHBheW91dCAtIHYuY29zdFBhaWRLO1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLm1heCg1MCwgTWF0aC5yb3VuZCgxMjAgKyBwcm9maXQgKiAxLjUgKyBib251cyAqIDIpKTtcbiAgICAgIHRoaXMuZW1pdCgncmFkYXJQaW5nJywgeyBsb246IGRlc3QubG9uLCBsYXQ6IGRlc3QubGF0LCBjb2xvcjogJ2dyZWVuJywgbGFiZWw6IGArJCR7cGF5b3V0fWtgIH0pO1xuICAgICAgdGhpcy5lbWl0KCd0aWNrZXInLCB7XG4gICAgICAgIHRleHQ6IGBPTi1USU1FIEFSUklWQUw6ICR7di5jb250cmFjdC52ZXNzZWxOYW1lfSByZWFjaGVkICR7ZGVzdC5uYW1lfSEgUGF5b3V0ICskJHtwYXlvdXR9ay5gLFxuICAgICAgICBzZXZlcml0eTogJ2luZm8nLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhcnJpdmFsJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlZHVjZWQgPSBNYXRoLm1heCgwLCB2LmNvbnRyYWN0LnBheW91dEsgLSB2LmNvbnRyYWN0LmxhdGVQZW5hbHR5Syk7XG4gICAgICB0aGlzLmJ1ZGdldEsgKz0gcmVkdWNlZDtcbiAgICAgIHRoaXMucmVwdXRhdGlvbiA9IE1hdGgubWF4KDAsIHRoaXMucmVwdXRhdGlvbiAtICh2LmNvbnRyYWN0LmNhcmdvVHlwZSA9PT0gJ2VsZWN0cm9uaWNzJyA/IDE0IDogOSkpO1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHJlZHVjZWQgKiAwLjI1KSk7XG4gICAgICB0aGlzLmVtaXQoJ3JhZGFyUGluZycsIHsgbG9uOiBkZXN0LmxvbiwgbGF0OiBkZXN0LmxhdCwgY29sb3I6ICdyZWQnLCBsYWJlbDogJ0xBVEUnIH0pO1xuICAgICAgdGhpcy5lbWl0KCd0aWNrZXInLCB7XG4gICAgICAgIHRleHQ6IGBMQVRFIERFTElWRVJZOiAke3YuY29udHJhY3QudmVzc2VsTmFtZX0gbWlzc2VkICR7ZGVzdC5uYW1lfSB3aW5kb3cgKC0kJHt2LmNvbnRyYWN0LmxhdGVQZW5hbHR5S31rIHBlbmFsdHkpLmAsXG4gICAgICAgIHNldmVyaXR5OiAnYWxlcnQnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdwZW5hbHR5Jyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNoaWZ0KHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3BlZWQgPSAwO1xuICAgIHRoaXMuZW5kUmVhc29uID0gcmVhc29uO1xuICAgIGNvbnN0IG9uVGltZSA9IHRoaXMuZ2V0T25UaW1lUmF0ZSgpO1xuICAgIGlmICh0aGlzLmJ1ZGdldEsgPj0gOTUwICYmIG9uVGltZSA+PSA4NSAmJiB0aGlzLnJlcHV0YXRpb24gPj0gODApIHtcbiAgICAgIHRoaXMuZ3JhZGUgPSAnUyc7XG4gICAgfSBlbHNlIGlmICh0aGlzLmJ1ZGdldEsgPj0gNjUwICYmIG9uVGltZSA+PSA3NSkge1xuICAgICAgdGhpcy5ncmFkZSA9ICdBJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuYnVkZ2V0SyA+PSAzNTAgJiYgb25UaW1lID49IDYwKSB7XG4gICAgICB0aGlzLmdyYWRlID0gJ0InO1xuICAgIH0gZWxzZSBpZiAodGhpcy5idWRnZXRLID4gMCkge1xuICAgICAgdGhpcy5ncmFkZSA9ICdDJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ncmFkZSA9ICdEJztcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzaGlmdEVuZGVkJyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENob2tlcG9pbnRJZCwgUm91dGVFdmFsdWF0aW9uLCBUaWNrZXJNZXNzYWdlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi4vZ2FtZS9hdWRpbyc7XG5pbXBvcnQgeyBSYWRhclNjZW5lIH0gZnJvbSAnLi4vZ2FtZS9SYWRhclNjZW5lJztcbmltcG9ydCB7IEZyZWlnaHRTaW11bGF0aW9uIH0gZnJvbSAnLi4vZ2FtZS9zaW11bGF0aW9uJztcbmltcG9ydCB7IGdldFJvdXRlc0JldHdlZW4sIFBPUlRTIH0gZnJvbSAnLi4vZ2FtZS93b3JsZERhdGEnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBGcmVpZ2h0U2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIGdldFNjZW5lOiAoKSA9PiBSYWRhclNjZW5lIHwgbnVsbDtcblxuICBwcml2YXRlIHNlbGVjdGVkQ29udHJhY3RJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRSb3V0ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB1c2VTcG90UHJpb3JpdHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpbnNwZWN0ZWRDaG9rZXBvaW50SWQ6IENob2tlcG9pbnRJZCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZERheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUGhhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBoYXNlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQnVkZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1idWRnZXQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRPblRpbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9udGltZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJlcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVwJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQWN0aXZlU2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFjdGl2ZS1zaGlwcycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1ZXVlQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVldWUtY291bnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb250cmFjdExpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJhY3QtbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJpZ2h0RHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JpZ2h0LWRyYXdlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJhZGFyVGlja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhZGFyLXRpY2tlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpY2tlclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlja2VyLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bjF4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi0xeCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bjJ4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi0yeCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBGcmVpZ2h0U2ltdWxhdGlvbiwgYXVkaW86IEF1ZGlvQ29udHJvbGxlciwgZ2V0U2NlbmU6ICgpID0+IFJhZGFyU2NlbmUgfCBudWxsKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuZ2V0U2NlbmUgPSBnZXRTY2VuZTtcblxuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2xvY2tfaW4nKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsb2NrX2luJyk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNpbS5zZXRTcGVlZCgwKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bjF4LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zaW0uc2V0U3BlZWQoMSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG4yeC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLnNldFNwZWVkKDIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzOiBTcGFjZSA9IFBhdXNlL1Jlc3VtZSwgMS8yID0gU3BlZWQsIEVzYyA9IENsb3NlIGRyYXdlclxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2ltLnNldFNwZWVkKHRoaXMuc2ltLnNwZWVkID09PSAwID8gMSA6IDApO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuc2ltLnNldFNwZWVkKDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMuc2ltLnNldFNwZWVkKDIpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5jbGVhclNlbGVjdGlvbigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2ltRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZUNoYW5nZWQnLCAoKSA9PiB0aGlzLnJlbmRlckFsbCgpKTtcbiAgICB0aGlzLnNpbS5vbigndGlja2VyJywgKG1zZzogVGlja2VyTWVzc2FnZSkgPT4gdGhpcy5zaG93VGlja2VyKG1zZykpO1xuICAgIHRoaXMuc2ltLm9uKCdzZngnLCAoa2V5KSA9PiB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5KSk7XG4gICAgdGhpcy5zaW0ub24oJ3NoaWZ0RW5kZWQnLCAoKSA9PiB0aGlzLnNob3dFbmRPdmVybGF5KCkpO1xuICB9XG5cbiAgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkQ29udHJhY3RJZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFJvdXRlSWQgPSBudWxsO1xuICAgIHRoaXMuaW5zcGVjdGVkQ2hva2Vwb2ludElkID0gbnVsbDtcbiAgICB0aGlzLnVzZVNwb3RQcmlvcml0eSA9IGZhbHNlO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW5kT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZExheWVyLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gICAgdGhpcy5zaW0uc3RhcnROZXdTaGlmdCgpO1xuICAgIC8vIEF1dG8tc2VsZWN0IHRoZSBmaXJzdCBjb250cmFjdCBzbyBwbGF5ZXJzIGltbWVkaWF0ZWx5IHNlZSByb3V0ZSBhcmNzIG9uIHRoZSBtYXBcbiAgICBpZiAodGhpcy5zaW0uY29udHJhY3RzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0Q29udHJhY3QodGhpcy5zaW0uY29udHJhY3RzWzBdLmlkKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHNlbGVjdENob2tlcG9pbnQoaWQ6IENob2tlcG9pbnRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICB0aGlzLnNlbGVjdGVkQ29udHJhY3RJZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFJvdXRlSWQgPSBudWxsO1xuICAgIHRoaXMuaW5zcGVjdGVkQ2hva2Vwb2ludElkID0gaWQ7XG4gICAgdGhpcy5nZXRTY2VuZSgpPy5zZXRSb3V0ZVByZXZpZXcoW10sIG51bGwsIG51bGwsIG51bGwpO1xuICAgIHRoaXMucmVuZGVyUmlnaHREcmF3ZXIoKTtcbiAgfVxuXG4gIGNsZWFyU2VsZWN0aW9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zZWxlY3RlZENvbnRyYWN0SWQgJiYgIXRoaXMuaW5zcGVjdGVkQ2hva2Vwb2ludElkKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZENvbnRyYWN0SWQgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWRSb3V0ZUlkID0gbnVsbDtcbiAgICB0aGlzLmluc3BlY3RlZENob2tlcG9pbnRJZCA9IG51bGw7XG4gICAgdGhpcy5nZXRTY2VuZSgpPy5zZXRSb3V0ZVByZXZpZXcoW10sIG51bGwsIG51bGwsIG51bGwpO1xuICAgIHRoaXMucmVuZGVyQ29udHJhY3RzKCk7XG4gICAgdGhpcy5yZW5kZXJSaWdodERyYXdlcigpO1xuICB9XG5cbiAgc2VsZWN0Q29udHJhY3QoY29udHJhY3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgY29udHJhY3QgPSB0aGlzLnNpbS5jb250cmFjdHMuZmluZCgoYykgPT4gYy5pZCA9PT0gY29udHJhY3RJZCk7XG4gICAgaWYgKCFjb250cmFjdCkgcmV0dXJuO1xuICAgIHRoaXMuaW5zcGVjdGVkQ2hva2Vwb2ludElkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkQ29udHJhY3RJZCA9IGNvbnRyYWN0SWQ7XG4gICAgdGhpcy51c2VTcG90UHJpb3JpdHkgPSBmYWxzZTtcblxuICAgIGNvbnN0IHJvdXRlcyA9IGdldFJvdXRlc0JldHdlZW4oY29udHJhY3QuZnJvbSwgY29udHJhY3QudG8pO1xuICAgIC8vIERlZmF1bHQgdG8gZmlyc3QgdW5ibG9ja2VkIHJvdXRlXG4gICAgY29uc3QgZmlyc3RWYWxpZCA9IHJvdXRlcy5maW5kKChyKSA9PiAhdGhpcy5zaW0uZXZhbHVhdGVSb3V0ZShjb250cmFjdCwgciwgZmFsc2UpLmJsb2NrZWQpID8/IHJvdXRlc1swXTtcbiAgICB0aGlzLnNlbGVjdGVkUm91dGVJZCA9IGZpcnN0VmFsaWQ/LmlkID8/IG51bGw7XG5cbiAgICB0aGlzLmdldFNjZW5lKCk/LnNldFJvdXRlUHJldmlldyhyb3V0ZXMsIHRoaXMuc2VsZWN0ZWRSb3V0ZUlkLCBjb250cmFjdC5mcm9tLCBjb250cmFjdC50byk7XG4gICAgdGhpcy5yZW5kZXJDb250cmFjdHMoKTtcbiAgICB0aGlzLnJlbmRlclJpZ2h0RHJhd2VyKCk7XG4gIH1cblxuICBkaXNwYXRjaEZpcnN0Q29udHJhY3QoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2ltLmNvbnRyYWN0cy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjID0gdGhpcy5zaW0uY29udHJhY3RzWzBdO1xuICAgIGNvbnN0IHJvdXRlcyA9IGdldFJvdXRlc0JldHdlZW4oYy5mcm9tLCBjLnRvKTtcbiAgICBjb25zdCB2YWxpZCA9IHJvdXRlcy5maW5kKChyKSA9PiAhdGhpcy5zaW0uZXZhbHVhdGVSb3V0ZShjLCByLCBmYWxzZSkuYmxvY2tlZCk7XG4gICAgaWYgKCF2YWxpZCkgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiB0aGlzLnNpbS5kaXNwYXRjaENvbnRyYWN0KGMuaWQsIHZhbGlkLmlkLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUaWNrZXIobXNnOiBUaWNrZXJNZXNzYWdlKTogdm9pZCB7XG4gICAgdGhpcy50aWNrZXJUZXh0LnRleHRDb250ZW50ID0gbXNnLnRleHQ7XG4gICAgdGhpcy5yYWRhclRpY2tlci5jbGFzc0xpc3QucmVtb3ZlKCdhbGVydCcsICdjcmlzaXMnKTtcbiAgICBpZiAobXNnLnNldmVyaXR5ID09PSAnYWxlcnQnKSB0aGlzLnJhZGFyVGlja2VyLmNsYXNzTGlzdC5hZGQoJ2FsZXJ0Jyk7XG4gICAgaWYgKG1zZy5zZXZlcml0eSA9PT0gJ2NyaXNpcycpIHRoaXMucmFkYXJUaWNrZXIuY2xhc3NMaXN0LmFkZCgnY3Jpc2lzJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNVVRFRCcgOiAnQVVESU8gT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhdGhpcy5hdWRpby5pc011dGVkKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBbGwoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltLmdldFNuYXBzaG90KCk7XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkTGF5ZXIuc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFRvcCBiYXIgc3RhdHNcbiAgICBjb25zdCBkYXlTdHIgPSBTdHJpbmcoTWF0aC5mbG9vcihzbmFwLmRheSkpLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgdGhpcy5odWREYXkudGV4dENvbnRlbnQgPSBgREFZICR7ZGF5U3RyfSAvICR7c25hcC5tYXhEYXlzfWA7XG4gICAgdGhpcy5odWRQaGFzZS50ZXh0Q29udGVudCA9IHNuYXAucGhhc2U7XG4gICAgdGhpcy5odWRQaGFzZS5jbGFzc0xpc3QucmVtb3ZlKCdjcmlzaXMnLCAnaG9saWRheScpO1xuICAgIGlmIChzbmFwLnBoYXNlID09PSAnQ0hPS0VQT0lOVCBDUklTSVMnKSB0aGlzLmh1ZFBoYXNlLmNsYXNzTGlzdC5hZGQoJ2NyaXNpcycpO1xuICAgIGlmIChzbmFwLnBoYXNlID09PSAnSE9MSURBWSBTVVJHRScpIHRoaXMuaHVkUGhhc2UuY2xhc3NMaXN0LmFkZCgnaG9saWRheScpO1xuXG4gICAgdGhpcy5idG5QYXVzZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNwZWVkID09PSAwKTtcbiAgICB0aGlzLmJ0bjF4LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNuYXAuc3BlZWQgPT09IDEpO1xuICAgIHRoaXMuYnRuMnguY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5zcGVlZCA9PT0gMik7XG5cbiAgICB0aGlzLmh1ZEJ1ZGdldC50ZXh0Q29udGVudCA9IHNuYXAuYnVkZ2V0SyA8IDAgPyBgLSQke01hdGguYWJzKHNuYXAuYnVkZ2V0Syl9a2AgOiBgJCR7c25hcC5idWRnZXRLfWtgO1xuICAgIHRoaXMuaHVkQnVkZ2V0LmNsYXNzTmFtZSA9IGBzdGF0LXZhbHVlICR7c25hcC5idWRnZXRLID49IDI1MCA/ICdnb29kJyA6IHNuYXAuYnVkZ2V0SyA+PSAwID8gJ3dhcm4nIDogJ2JhZCd9YDtcblxuICAgIHRoaXMuaHVkT25UaW1lLnRleHRDb250ZW50ID0gYCR7c25hcC5vblRpbWVSYXRlfSVgO1xuICAgIHRoaXMuaHVkT25UaW1lLmNsYXNzTmFtZSA9IGBzdGF0LXZhbHVlICR7c25hcC5vblRpbWVSYXRlID49IDgwID8gJ2dvb2QnIDogc25hcC5vblRpbWVSYXRlID49IDYwID8gJ3dhcm4nIDogJ2JhZCd9YDtcblxuICAgIHRoaXMuaHVkUmVwLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAucmVwdXRhdGlvbik7XG4gICAgdGhpcy5odWRSZXAuY2xhc3NOYW1lID0gYHN0YXQtdmFsdWUgJHtzbmFwLnJlcHV0YXRpb24gPj0gNzAgPyAnJyA6IHNuYXAucmVwdXRhdGlvbiA+PSA0MCA/ICd3YXJuJyA6ICdiYWQnfWA7XG5cbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIHRoaXMuaHVkQWN0aXZlU2hpcHMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC52ZXNzZWxzLmxlbmd0aCk7XG5cbiAgICAvLyBFbnN1cmUgc2VsZWN0ZWQgY29udHJhY3Qgc3RpbGwgZXhpc3RzXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDb250cmFjdElkICYmICFzbmFwLmNvbnRyYWN0cy5zb21lKChjKSA9PiBjLmlkID09PSB0aGlzLnNlbGVjdGVkQ29udHJhY3RJZCkpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRDb250cmFjdElkID0gbnVsbDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRSb3V0ZUlkID0gbnVsbDtcbiAgICAgIHRoaXMuZ2V0U2NlbmUoKT8uc2V0Um91dGVQcmV2aWV3KFtdLCBudWxsLCBudWxsLCBudWxsKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNvbnRyYWN0cygpO1xuICAgIHRoaXMucmVuZGVyUmlnaHREcmF3ZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29udHJhY3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRyYWN0cyA9IHRoaXMuc2ltLmNvbnRyYWN0cztcbiAgICB0aGlzLnF1ZXVlQ291bnQudGV4dENvbnRlbnQgPSBTdHJpbmcoY29udHJhY3RzLmxlbmd0aCk7XG4gICAgdGhpcy5jb250cmFjdExpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAoY29udHJhY3RzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgZW1wdHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVtcHR5LmNsYXNzTmFtZSA9ICdjb250cmFjdC1jYXJkJztcbiAgICAgIGVtcHR5LnN0eWxlLmN1cnNvciA9ICdkZWZhdWx0JztcbiAgICAgIGVtcHR5LmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiY2MtbWV0YVwiPjxzcGFuPlNjYW5uaW5nIHBvcnRzIGZvciBuZXcgY2FyZ28gbWFuaWZlc3RzLi4uPC9zcGFuPjwvZGl2PmA7XG4gICAgICB0aGlzLmNvbnRyYWN0TGlzdC5hcHBlbmRDaGlsZChlbXB0eSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBjIG9mIGNvbnRyYWN0cykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgY29udHJhY3QtY2FyZCB0eXBlLSR7Yy5jYXJnb1R5cGV9JHtjLmlkID09PSB0aGlzLnNlbGVjdGVkQ29udHJhY3RJZCA/ICcgc2VsZWN0ZWQnIDogJyd9YDtcbiAgICAgIGNvbnN0IGRheXNMZWZ0ID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgoYy5kZWFkbGluZURheSAtIHRoaXMuc2ltLmRheSkgKiAxMCkgLyAxMCk7XG4gICAgICBjb25zdCB1cmdlbnQgPSBkYXlzTGVmdCA8PSAxNDtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYy10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmdvLXRhZ1wiPiR7Yy5jYXJnb0xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNjLXBheW91dFwiPiQke2MucGF5b3V0S31rPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNjLXJvdXRlXCI+JHtQT1JUU1tjLmZyb21dLmNvZGV9ICZyYXJyOyAke1BPUlRTW2MudG9dLmNvZGV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYy1tZXRhXCI+XG4gICAgICAgICAgPHNwYW4+RHJhZnQgJHtjLmRyYWZ0TX1tPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiJHt1cmdlbnQgPyAndXJnZW50JyA6ICcnfVwiPkR1ZSBEYXkgJHtNYXRoLmNlaWwoYy5kZWFkbGluZURheSl9ICgke2RheXNMZWZ0fWQpPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zZWxlY3RDb250cmFjdChjLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jb250cmFjdExpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSaWdodERyYXdlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pbnNwZWN0ZWRDaG9rZXBvaW50SWQpIHtcbiAgICAgIHRoaXMucmVuZGVyQ2hva2Vwb2ludEluc3BlY3Rvcih0aGlzLmluc3BlY3RlZENob2tlcG9pbnRJZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY29udHJhY3QgPSB0aGlzLnNpbS5jb250cmFjdHMuZmluZCgoYykgPT4gYy5pZCA9PT0gdGhpcy5zZWxlY3RlZENvbnRyYWN0SWQpO1xuICAgIGlmICghY29udHJhY3QpIHtcbiAgICAgIHRoaXMucmlnaHREcmF3ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJpZ2h0RHJhd2VyLmlubmVySFRNTCA9ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucmlnaHREcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3Qgcm91dGVzID0gZ2V0Um91dGVzQmV0d2Vlbihjb250cmFjdC5mcm9tLCBjb250cmFjdC50byk7XG4gICAgY29uc3QgZXZhbHM6IFJvdXRlRXZhbHVhdGlvbltdID0gcm91dGVzLm1hcCgocikgPT5cbiAgICAgIHRoaXMuc2ltLmV2YWx1YXRlUm91dGUoY29udHJhY3QsIHIsIHIuaWQgPT09IHRoaXMuc2VsZWN0ZWRSb3V0ZUlkICYmIHRoaXMudXNlU3BvdFByaW9yaXR5KVxuICAgICk7XG4gICAgY29uc3QgYWN0aXZlRXZhbCA9IGV2YWxzLmZpbmQoKGUpID0+IGUucm91dGUuaWQgPT09IHRoaXMuc2VsZWN0ZWRSb3V0ZUlkKSA/PyBldmFsc1swXTtcbiAgICBpZiAoYWN0aXZlRXZhbCkge1xuICAgICAgdGhpcy5zZWxlY3RlZFJvdXRlSWQgPSBhY3RpdmVFdmFsLnJvdXRlLmlkO1xuICAgICAgdGhpcy5nZXRTY2VuZSgpPy5zZXRSb3V0ZVByZXZpZXcocm91dGVzLCB0aGlzLnNlbGVjdGVkUm91dGVJZCwgY29udHJhY3QuZnJvbSwgY29udHJhY3QudG8pO1xuICAgIH1cblxuICAgIGNvbnN0IGZyb21Qb3J0ID0gUE9SVFNbY29udHJhY3QuZnJvbV07XG4gICAgY29uc3QgdG9Qb3J0ID0gUE9SVFNbY29udHJhY3QudG9dO1xuXG4gICAgdGhpcy5yaWdodERyYXdlci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZHJhd2VyLWhlYWRcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZHJhd2VyLXRpdGxlXCI+JHtmcm9tUG9ydC5uYW1lfSAmcmFycjsgJHt0b1BvcnQubmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZHJhd2VyLXN1YlwiPiR7Y29udHJhY3QudmVzc2VsTmFtZX0gJmJ1bGw7ICR7Y29udHJhY3QuY2FyZ29MYWJlbH0gJmJ1bGw7IERyYWZ0ICR7Y29udHJhY3QuZHJhZnRNfW0gJmJ1bGw7IER1ZSBEYXkgJHtNYXRoLmNlaWwoY29udHJhY3QuZGVhZGxpbmVEYXkpfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImRyYXdlci1jbG9zZVwiIGNsYXNzPVwiY2xvc2UtYnRuXCIgdHlwZT1cImJ1dHRvblwiPiZ0aW1lczs8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBpZD1cInJvdXRlLW9wdGlvbnMtYm94XCIgc3R5bGU9XCJkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2dhcDo4cHg7XCI+PC9kaXY+XG4gICAgICA8ZGl2IGlkPVwic3BvdC1zbG90LWJveFwiPjwvZGl2PlxuICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1kaXNwYXRjaFwiIGNsYXNzPVwiZGlzcGF0Y2gtYnRuXCIgdHlwZT1cImJ1dHRvblwiPjwvYnV0dG9uPlxuICAgIGA7XG5cbiAgICB0aGlzLnJpZ2h0RHJhd2VyLnF1ZXJ5U2VsZWN0b3IoJyNkcmF3ZXItY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsZWFyU2VsZWN0aW9uKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBsaXN0RWwgPSB0aGlzLnJpZ2h0RHJhd2VyLnF1ZXJ5U2VsZWN0b3IoJyNyb3V0ZS1vcHRpb25zLWJveCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIGZvciAoY29uc3QgZXYgb2YgZXZhbHMpIHtcbiAgICAgIGNvbnN0IG9wdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGV2LnJvdXRlLmlkID09PSBhY3RpdmVFdmFsPy5yb3V0ZS5pZDtcbiAgICAgIG9wdC5jbGFzc05hbWUgPSBgcm91dGUtb3B0aW9uJHtpc1NlbGVjdGVkID8gJyBzZWxlY3RlZCcgOiAnJ30ke2V2LmJsb2NrZWQgPyAnIGJsb2NrZWQnIDogJyd9YDtcblxuICAgICAgY29uc3Qgcmlza0NscyA9IGV2LnJpc2tMZXZlbCA9PT0gJ0xPVycgPyAncmlzay1sb3cnIDogZXYucmlza0xldmVsID09PSAnTU9ERVJBVEUnID8gJ3Jpc2stbW9kJyA6ICdyaXNrLWhpZ2gnO1xuICAgICAgY29uc3QgY2hpcHMgPSBldi5yb3V0ZS5jaG9rZXBvaW50cy5sZW5ndGhcbiAgICAgICAgPyBldi5yb3V0ZS5jaG9rZXBvaW50c1xuICAgICAgICAgICAgLm1hcCgoY3BJZCkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBjcCA9IHRoaXMuc2ltLmNob2tlcG9pbnRzW2NwSWRdO1xuICAgICAgICAgICAgICBjb25zdCBjbHMgPVxuICAgICAgICAgICAgICAgIGNwLnN0YXR1cyA9PT0gJ0NMT1NFRCcgfHwgKGNwLnN0YXR1cyA9PT0gJ0xPV19XQVRFUicgJiYgY29udHJhY3QuZHJhZnRNID4gY3AubG93V2F0ZXJEcmFmdE0pXG4gICAgICAgICAgICAgICAgICA/ICdkYW5nZXInXG4gICAgICAgICAgICAgICAgICA6IGNwLnN0YXR1cyAhPT0gJ05PUk1BTCdcbiAgICAgICAgICAgICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICAgICAgICAgICAgOiAnJztcbiAgICAgICAgICAgICAgY29uc3Qgc3RhdHVzVGFnID0gY3Auc3RhdHVzID09PSAnTk9STUFMJyA/ICcnIDogYCAoJHtjcC5zdGF0dXMucmVwbGFjZSgnXycsICcgJyl9KWA7XG4gICAgICAgICAgICAgIHJldHVybiBgPHNwYW4gY2xhc3M9XCJjcC1jaGlwICR7Y2xzfVwiPiR7Y3AubmFtZS5yZXBsYWNlKCdTdHJhaXQgb2YgJywgJycpLnJlcGxhY2UoJyBDYW5hbCcsICcnKX0ke3N0YXR1c1RhZ308L3NwYW4+YDtcbiAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAuam9pbignJylcbiAgICAgICAgOiAnPHNwYW4gY2xhc3M9XCJjcC1jaGlwXCI+T3BlbiBPY2VhbiBEZXRvdXI8L3NwYW4+JztcblxuICAgICAgY29uc3QgbGF0ZU5vdGUgPSBldi53aWxsQmVMYXRlID8gJyA8c3BhbiBzdHlsZT1cImNvbG9yOiNmNDNmNWU7XCI+KExBVEUpPC9zcGFuPicgOiAnJztcbiAgICAgIGNvbnN0IG5ldENvbG9yID0gZXYucHJvamVjdGVkTmV0SyA+PSAwID8gJyMzNGQzOTknIDogJyNmNDNmNWUnO1xuXG4gICAgICBvcHQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicm8taGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyby1uYW1lXCI+JHtldi5yb3V0ZS5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJpc2stYmFkZ2UgJHtyaXNrQ2xzfVwiPiR7ZXYuYmxvY2tlZCA/ICdCTE9DS0VEJyA6IGV2LnJpc2tMZXZlbH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicm8tZ3JpZFwiPlxuICAgICAgICAgIDxkaXY+RVRBOiA8c3Ryb25nPiR7ZXYuZXN0aW1hdGVkRGF5c31kPC9zdHJvbmc+JHtsYXRlTm90ZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2PkZ1ZWw6IDxzdHJvbmc+JCR7ZXYuZnVlbENvc3RLfWs8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2PkZlZXM6IDxzdHJvbmc+JCR7ZXYudHJhbnNpdEZlZUsgKyBldi5zcG90RmVlS31rPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj5Fc3QuIE5ldDogPHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7bmV0Q29sb3J9O1wiPiR7ZXYucHJvamVjdGVkTmV0SyA+PSAwID8gJysnIDogJy0nfSQke01hdGguYWJzKGV2LnByb2plY3RlZE5ldEspfWs8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyby1jaG9rZXBvaW50c1wiPiR7Y2hpcHN9PC9kaXY+XG4gICAgICAgICR7ZXYuYmxvY2tlZFJlYXNvbiA/IGA8ZGl2IGNsYXNzPVwiYmxvY2tlZC1yZWFzb25cIj4ke2V2LmJsb2NrZWRSZWFzb259PC9kaXY+YCA6ICcnfVxuICAgICAgYDtcblxuICAgICAgb3B0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRSb3V0ZUlkID0gZXYucm91dGUuaWQ7XG4gICAgICAgIHRoaXMudXNlU3BvdFByaW9yaXR5ID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyUmlnaHREcmF3ZXIoKTtcbiAgICAgIH0pO1xuICAgICAgbGlzdEVsLmFwcGVuZENoaWxkKG9wdCk7XG4gICAgfVxuXG4gICAgLy8gU3BvdC1tYXJrZXQgcHJpb3JpdHkgc2xvdCB0b2dnbGUgaWYgdGhlIHNlbGVjdGVkIHJvdXRlIGhhcyBjb25nZXN0ZWQvcmVzdHJpY3RlZCBjaG9rZXBvaW50c1xuICAgIGNvbnN0IHNwb3RCb3ggPSB0aGlzLnJpZ2h0RHJhd2VyLnF1ZXJ5U2VsZWN0b3IoJyNzcG90LXNsb3QtYm94JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgaWYgKGFjdGl2ZUV2YWwgJiYgIWFjdGl2ZUV2YWwuYmxvY2tlZCAmJiBhY3RpdmVFdmFsLnNwb3RBdmFpbGFibGUpIHtcbiAgICAgIGNvbnN0IHNwb3RGZWVQcmV2aWV3ID0gdGhpcy5zaW0uZXZhbHVhdGVSb3V0ZShjb250cmFjdCwgYWN0aXZlRXZhbC5yb3V0ZSwgdHJ1ZSkuc3BvdEZlZUs7XG4gICAgICBzcG90Qm94LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGxhYmVsIGNsYXNzPVwic3BvdC10b2dnbGVcIj5cbiAgICAgICAgICA8c3Bhbj48c3Ryb25nPlNwb3QtTWFya2V0IFByaW9yaXR5IFNsb3Q8L3N0cm9uZz4gKCskJHtzcG90RmVlUHJldmlld31rLCBzYXZlcyAke2FjdGl2ZUV2YWwuc3BvdERheXNTYXZlZH1kKTwvc3Bhbj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJjaGstc3BvdFwiIHR5cGU9XCJjaGVja2JveFwiICR7dGhpcy51c2VTcG90UHJpb3JpdHkgPyAnY2hlY2tlZCcgOiAnJ30gLz5cbiAgICAgICAgPC9sYWJlbD5cbiAgICAgIGA7XG4gICAgICBzcG90Qm94LnF1ZXJ5U2VsZWN0b3IoJyNjaGstc3BvdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoZSkgPT4ge1xuICAgICAgICB0aGlzLnVzZVNwb3RQcmlvcml0eSA9IChlLnRhcmdldCBhcyBIVE1MSW5wdXRFbGVtZW50KS5jaGVja2VkO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMucmVuZGVyUmlnaHREcmF3ZXIoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIERpc3BhdGNoIGJ1dHRvblxuICAgIGNvbnN0IGJ0bkRpc3BhdGNoID0gdGhpcy5yaWdodERyYXdlci5xdWVyeVNlbGVjdG9yKCcjYnRuLWRpc3BhdGNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgaWYgKCFhY3RpdmVFdmFsIHx8IGFjdGl2ZUV2YWwuYmxvY2tlZCkge1xuICAgICAgYnRuRGlzcGF0Y2guZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgYnRuRGlzcGF0Y2gudGV4dENvbnRlbnQgPSAnQ09SUklET1IgQkxPQ0tFRCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGJ0bkRpc3BhdGNoLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICBidG5EaXNwYXRjaC50ZXh0Q29udGVudCA9IGBESVNQQVRDSCBWRVNTRUwgKCQke2FjdGl2ZUV2YWwudG90YWxDb3N0S31rKWA7XG4gICAgICBidG5EaXNwYXRjaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgb2sgPSB0aGlzLnNpbS5kaXNwYXRjaENvbnRyYWN0KGNvbnRyYWN0LmlkLCBhY3RpdmVFdmFsLnJvdXRlLmlkLCB0aGlzLnVzZVNwb3RQcmlvcml0eSk7XG4gICAgICAgIGlmIChvaykge1xuICAgICAgICAgIGlmICh0aGlzLnNpbS5jb250cmFjdHMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RDb250cmFjdCh0aGlzLnNpbS5jb250cmFjdHNbMF0uaWQpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmNsZWFyU2VsZWN0aW9uKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNob2tlcG9pbnRJbnNwZWN0b3IoaWQ6IENob2tlcG9pbnRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGNwID0gdGhpcy5zaW0uY2hva2Vwb2ludHNbaWRdO1xuICAgIHRoaXMucmlnaHREcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3QgZHJhZnROb3cgPSBjcC5zdGF0dXMgPT09ICdMT1dfV0FURVInID8gY3AubG93V2F0ZXJEcmFmdE0gOiBjcC5ub3JtYWxEcmFmdE07XG4gICAgY29uc3Qgc3RhdHVzQ29sb3IgPSBjcC5zdGF0dXMgPT09ICdDTE9TRUQnID8gJyNmNDNmNWUnIDogY3Auc3RhdHVzID09PSAnTk9STUFMJyA/ICcjMzRkMzk5JyA6ICcjZjU5ZTBiJztcblxuICAgIHRoaXMucmlnaHREcmF3ZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImRyYXdlci1oZWFkXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRyYXdlci10aXRsZVwiPiR7Y3AubmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZHJhd2VyLXN1YlwiPlN0cmF0ZWdpYyBNYXJpdGltZSBDaG9rZXBvaW50IFRlbGVtZXRyeTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImRyYXdlci1jbG9zZVwiIGNsYXNzPVwiY2xvc2UtYnRuXCIgdHlwZT1cImJ1dHRvblwiPiZ0aW1lczs8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInJvdXRlLW9wdGlvblwiIHN0eWxlPVwiY3Vyc29yOmRlZmF1bHQ7XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyby1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJvLW5hbWVcIj5TVEFUVVM8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LWRpc3BsYXkpO2ZvbnQtc2l6ZToxM3B4O2NvbG9yOiR7c3RhdHVzQ29sb3J9O1wiPiR7Y3Auc3RhdHVzLnJlcGxhY2UoJ18nLCAnICcpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyby1ncmlkXCIgc3R5bGU9XCJtYXJnaW4tdG9wOjZweDtcIj5cbiAgICAgICAgICA8ZGl2PkJhc2UgVG9sbDogPHN0cm9uZz4kJHtjcC5iYXNlRmVlS31rPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj5NYXggRHJhZnQ6IDxzdHJvbmc+JHtkcmFmdE5vd31tPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj5RdWV1ZSBEZWxheTogPHN0cm9uZz4rJHtjcC5kZWxheURheXN9ZDwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXY+U3BvdCBTbG90OiA8c3Ryb25nPiR7Y3Auc3BvdEZlZUsgPiAwID8gYCQke2NwLnNwb3RGZWVLfWtgIDogJ04vQSd9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2NvbG9yOnZhcigtLXRleHQtZGltKTttYXJnaW4tdG9wOjhweDtsaW5lLWhlaWdodDoxLjQ1O1wiPiR7Y3Auc3RhdHVzRGV0YWlsfTwvcD5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJpZ2h0RHJhd2VyLnF1ZXJ5U2VsZWN0b3IoJyNkcmF3ZXItY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsZWFyU2VsZWN0aW9uKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dFbmRPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIGNvbnN0IGtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3QgZGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZGVzYycpIGFzIEhUTUxFbGVtZW50O1xuICAgIGNvbnN0IHN1bUJ1ZGdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYnVkZ2V0JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3Qgc3VtT25UaW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1vbnRpbWUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICBjb25zdCBzdW1EZWxpdmVyaWVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1kZWxpdmVyaWVzJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3Qgc3VtU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICBjb25zdCB3b24gPSBzbmFwLmRheSA+PSBzbmFwLm1heERheXMgJiYgc25hcC5idWRnZXRLID4gLTE1MCAmJiBzbmFwLnJlcHV0YXRpb24gPiAwO1xuICAgIGtpY2tlci50ZXh0Q29udGVudCA9IHdvbiA/IGBESVJFQ1RPUiBSQVRJTkc6IEdSQURFICR7c25hcC5ncmFkZX1gIDogJ1NISUZUIFRFUk1JTkFURUQnO1xuICAgIHRpdGxlLnRleHRDb250ZW50ID0gd29uID8gJ1NISUZUIENPTVBMRVRFJyA6ICdPUEVSQVRJT05TIEhBTFRFRCc7XG4gICAgZGVzYy50ZXh0Q29udGVudCA9IHNuYXAuZW5kUmVhc29uO1xuXG4gICAgc3VtQnVkZ2V0LnRleHRDb250ZW50ID0gc25hcC5idWRnZXRLIDwgMCA/IGAtJCR7TWF0aC5hYnMoc25hcC5idWRnZXRLKX1rYCA6IGAkJHtzbmFwLmJ1ZGdldEt9a2A7XG4gICAgc3VtT25UaW1lLnRleHRDb250ZW50ID0gYCR7c25hcC5vblRpbWVSYXRlfSVgO1xuICAgIHN1bURlbGl2ZXJpZXMudGV4dENvbnRlbnQgPSBgJHtzbmFwLmRlbGl2ZXJlZE9uVGltZX0gLyAke3NuYXAuZGVsaXZlcmVkVG90YWx9YDtcbiAgICBzdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcblxuICAgIHRoaXMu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USxLQUFLO0FBQUEsVUFDWCxHQUFHO0FBQUEsVUFDSCxJQUFJLEdBQUcsRUFBRSxFQUFFO0FBQUEsVUFDWDtBQUFBLFVBQ0E7QUFBQSxVQUNBLFdBQVcsQ0FBQyxHQUFHLEVBQUUsU0FBUyxFQUFFLFFBQVE7QUFBQSxRQUN0QyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQU1PLE1BQU0scUJBQTJDO0FBQUE7QUFBQSxJQUV0RDtBQUFBLE1BQ0UsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQ3BFLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUMvRCxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFDL0QsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQy9ELENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLENBQUM7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUM1RCxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFDcEUsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLElBQ3ZFO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxJQUN2RjtBQUFBO0FBQUEsSUFFQSxDQUFDLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFFdEQ7QUFBQSxNQUNFLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUM1RCxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFDckUsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQ3BFLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLElBQ25CO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxHQUFHLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFBRyxDQUFDLEdBQUcsRUFBRTtBQUFBLE1BQ2hFLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFDbkUsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUNuRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQ25FLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLEdBQUcsRUFBRTtBQUFBLE1BQUcsQ0FBQyxHQUFHLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLElBQzlDO0FBQUE7QUFBQSxJQUVBLENBQUMsQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsSUFBSSxFQUFFLEdBQUcsQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLEdBQUcsRUFBRSxHQUFHLENBQUMsR0FBRyxFQUFFLEdBQUcsQ0FBQyxJQUFJLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFFbkUsQ0FBQyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsSUFBSSxFQUFFLEdBQUcsQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUV4QyxDQUFDLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBLElBRTNDO0FBQUEsTUFDRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQ25FLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLENBQUM7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksR0FBRztBQUFBLE1BQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxNQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFDckUsQ0FBQyxJQUFJLEdBQUc7QUFBQSxNQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLElBQUksR0FBRztBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxDQUFDO0FBQUEsTUFBRyxDQUFDLEdBQUcsQ0FBQztBQUFBLE1BQUcsQ0FBQyxJQUFJLENBQUM7QUFBQSxNQUNqRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLElBQzNDO0FBQUE7QUFBQSxJQUVBLENBQUMsQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDLElBQUksR0FBRyxHQUFHLENBQUMsSUFBSSxHQUFHLEdBQUcsQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDLElBQUksR0FBRyxDQUFDO0FBQUE7QUFBQSxJQUV0RDtBQUFBLE1BQ0UsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUNuRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFDL0QsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQy9ELENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUMvRCxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLElBQUksQ0FBQztBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFDMUQsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksQ0FBQztBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLElBQUk7QUFBQSxNQUNwRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQ3JFLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxJQUM3QjtBQUFBO0FBQUEsSUFFQSxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsTUFBTSxHQUFHLENBQUM7QUFBQTtBQUFBLElBRXZDLENBQUMsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBLElBRWxHLENBQUMsQ0FBQyxPQUFPLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsT0FBTyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFFL0MsQ0FBQyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFFL0QsQ0FBQyxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxLQUFLLEVBQUUsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsSUFBSSxDQUFDLENBQUM7QUFBQTtBQUFBLElBRWpELENBQUMsQ0FBQyxLQUFLLElBQUksR0FBRyxDQUFDLE9BQU8sSUFBSSxHQUFHLENBQUMsS0FBSyxJQUFJLEdBQUcsQ0FBQyxLQUFLLElBQUksQ0FBQztBQUFBO0FBQUEsSUFFckQsQ0FBQyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLEtBQUssRUFBRSxHQUFHLENBQUMsS0FBSyxFQUFFLENBQUM7QUFBQTtBQUFBLElBRW5ELENBQUMsQ0FBQyxLQUFLLENBQUMsR0FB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LFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCO0FBRUEsaUJBQWEsSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUNuQyxlQUFXLE1BQU0sTUFBTSxjQUFjO0FBQUEsTUFDbkM7QUFBQSxNQUNBLG9CQUFvQixDQUFDLE9BQVksSUFBSSxpQkFBaUIsRUFBRTtBQUFBLE1BQ3hELGtCQUFrQixNQUFNLElBQUksZUFBZTtBQUFBLElBQzdDLENBQUM7QUFHRCxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDN0QsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsY0FBTSxPQUFPLElBQUksWUFBWTtBQUM3QixlQUFPO0FBQUEsVUFDTCxRQUFRLEtBQUs7QUFBQSxVQUNiLE9BQU8sS0FBSztBQUFBLFVBQ1osT0FBTyxLQUFLO0FBQUEsVUFDWixLQUFLLEtBQUssTUFBTSxLQUFLLE1BQU0sRUFBRSxJQUFJO0FBQUEsVUFDakMsU0FBUyxLQUFLO0FBQUEsVUFDZCxZQUFZLEtBQUs7QUFBQSxVQUNqQixlQUFlLEtBQUssUUFBUTtBQUFBLFVBQzVCLGtCQUFrQixLQUFLLFVBQVU7QUFBQSxVQUNqQyxRQUFRO0FBQUEsWUFDTixZQUFZLEtBQUs7QUFBQSxZQUNqQixPQUFPLEtBQUs7QUFBQSxVQUNkO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEdBQUcsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUyxDQUFDO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFNBQVMsQ0FBQztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxXQUFXO0FBQUEsTUFDakI7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGVBQU8sSUFBSSxzQkFBc0I7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K

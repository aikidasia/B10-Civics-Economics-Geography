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

  // ../tmp/pf-build-phaser-shim-VmO3Fy/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-VmO3Fy/phaser-global-shim.cjs"(exports, module) {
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
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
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
  var CafeAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.55,
        muteStorageKey: "bean_counter_cafe_muted",
        defaultSfxMinGapMs: 65
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/cafe_bgm.mp3",
          cash: "assets/audio/cash_register.wav",
          pour: "assets/audio/espresso_pour.wav",
          click: "assets/audio/ui_click.wav",
          breakdown: "assets/audio/breakdown_alert.wav",
          repair: "assets/audio/repair_clank.wav",
          day: "assets/audio/day_chime.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.55) {
      this.manager.playSfx(key, { volume, jitter: 0.06 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/types.ts
  var SUPPLIERS = {
    retail: {
      id: "retail",
      label: "Local Retail",
      dailyFixedCost: 0,
      varCostPerCup: 2.1
    },
    bulk: {
      id: "bulk",
      label: "Roaster Bulk",
      dailyFixedCost: 22,
      varCostPerCup: 1.45
    },
    wholesale: {
      id: "wholesale",
      label: "Wholesale Direct",
      dailyFixedCost: 50,
      varCostPerCup: 0.95
    }
  };
  var STAFF_LEVELS = {
    solo: {
      id: "solo",
      label: "Solo Founder",
      dailyFixedCost: 0,
      dailyCapacity: 38,
      baristaCount: 1,
      serviceSpeedMult: 1
    },
    one: {
      id: "one",
      label: "1 Barista",
      dailyFixedCost: 65,
      dailyCapacity: 75,
      baristaCount: 2,
      serviceSpeedMult: 1.55
    },
    two: {
      id: "two",
      label: "2 Baristas",
      dailyFixedCost: 130,
      dailyCapacity: 120,
      baristaCount: 2,
      serviceSpeedMult: 2.2
    }
  };
  var BASE_DAILY_FIXED_COST = 100;
  var BOOK_WHOLESALE_COST = 3.5;
  var STARTING_CASH = 1200;
  var OVERDRAFT_LIMIT = -500;
  var MONTHLY_PROFIT_GOAL = 1e3;
  var DAYS_PER_MONTH = 30;
  var DAY_DURATION_SECONDS = 18;

  // src/economy.ts
  function computeMetrics(settings) {
    const sup = SUPPLIERS[settings.supplier];
    const stf = STAFF_LEVELS[settings.staff];
    const dailyFixedCost = BASE_DAILY_FIXED_COST + sup.dailyFixedCost + stf.dailyFixedCost;
    const coffeeVarCost = sup.varCostPerCup;
    let bundleAttachRate = 0;
    if (settings.bundleEnabled) {
      bundleAttachRate = Math.max(0.08, Math.min(0.62, 0.72 - settings.bundlePrice * 0.05));
    }
    const effectiveRevPerOrder = settings.coffeePrice + bundleAttachRate * settings.bundlePrice;
    const effectiveVarPerOrder = coffeeVarCost + bundleAttachRate * BOOK_WHOLESALE_COST;
    const contributionMargin = effectiveRevPerOrder - effectiveVarPerOrder;
    const coffeeUnitMargin = settings.coffeePrice - coffeeVarCost;
    const isUnderpricingTrap = contributionMargin <= 1e-3 || coffeeUnitMargin < -1e-3;
    const breakEvenUnits = contributionMargin > 1e-3 ? dailyFixedCost / contributionMargin : null;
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
      projectedDailyProfit
    };
  }
  var EconomyEngine = class extends eventemitter3_default {
    state;
    saleAccumulator = 0;
    turnedAwayAccumulator = 0;
    constructor() {
      super();
      this.state = this.createFreshState();
    }
    createFreshState() {
      return {
        screen: "title",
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
          coffeePrice: 4.5,
          bundleEnabled: false,
          bundlePrice: 7.5,
          supplier: "retail",
          staff: "solo"
        },
        breakdown: {
          active: false,
          nextBreakdownDay: 4,
          // Guaranteed encounter early in Month 1
          totalRepairsPaid: 0,
          repairCount: 0
        },
        lastDaySummary: null
      };
    }
    getMetrics() {
      return computeMetrics(this.state.settings);
    }
    startNewGame() {
      this.state = this.createFreshState();
      this.state.screen = "playing";
      this.saleAccumulator = 0;
      this.turnedAwayAccumulator = 0;
      this.emit("stateChanged");
    }
    continueNextMonth() {
      const s = this.state;
      s.screen = "playing";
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
      this.emit("stateChanged");
    }
    setSpeed(speed) {
      this.state.speed = speed;
      this.emit("stateChanged");
    }
    setCoffeePrice(price) {
      this.state.settings.coffeePrice = Math.max(1, Math.min(9, Math.round(price * 4) / 4));
      this.emit("stateChanged");
    }
    setBundleEnabled(enabled) {
      this.state.settings.bundleEnabled = enabled;
      this.emit("stateChanged");
    }
    setBundlePrice(price) {
      this.state.settings.bundlePrice = Math.max(2.5, Math.min(12, Math.round(price * 2) / 2));
      this.emit("stateChanged");
    }
    setSupplier(tier) {
      this.state.settings.supplier = tier;
      this.emit("stateChanged");
    }
    setStaff(staff) {
      this.state.settings.staff = staff;
      this.emit("stateChanged");
    }
    triggerBreakdown() {
      if (this.state.breakdown.active) return;
      this.state.breakdown.active = true;
      this.emit("breakdownStarted");
      this.emit("stateChanged");
    }
    repairMachine(fullOverhaul) {
      if (!this.state.breakdown.active) return;
      const cost = fullOverhaul ? 280 : 180;
      this.state.cash -= cost;
      this.state.monthProfit -= cost;
      this.state.breakdown.active = false;
      this.state.breakdown.totalRepairsPaid += cost;
      this.state.breakdown.repairCount += 1;
      const daysUntilNext = fullOverhaul ? 10 + Math.floor(Math.random() * 4) : 5 + Math.floor(Math.random() * 3);
      this.state.breakdown.nextBreakdownDay = this.state.day + daysUntilNext;
      this.emit("breakdownRepaired", cost);
      this.checkBankruptcy();
      this.emit("stateChanged");
    }
    step(dtSeconds) {
      const s = this.state;
      if (s.screen !== "playing" || s.speed === 0) return;
      const scaledDt = dtSeconds * s.speed;
      const metrics = this.getMetrics();
      const prevElapsed = s.dayElapsed;
      s.dayElapsed += scaledDt;
      if (!s.breakdown.active && s.day >= s.breakdown.nextBreakdownDay && prevElapsed < DAY_DURATION_SECONDS * 0.35 && s.dayElapsed >= DAY_DURATION_SECONDS * 0.35) {
        this.triggerBreakdown();
      }
      s.queueOverflowing = metrics.expectedDailyDemand > metrics.dailyCapacity + 4 && !s.breakdown.active;
      const demandPerSec = metrics.expectedDailyDemand / DAY_DURATION_SECONDS;
      const capPerSec = metrics.dailyCapacity / DAY_DURATION_SECONDS;
      if (s.breakdown.active) {
        this.turnedAwayAccumulator += demandPerSec * scaledDt * 0.45;
        while (this.turnedAwayAccumulator >= 1) {
          this.turnedAwayAccumulator -= 1;
          this.emit("customerTurnedAway", "broken");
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
          this.emit("sale", { isBundle, revenue, varCost, unitMargin });
        }
      }
      if (s.dayElapsed >= DAY_DURATION_SECONDS) {
        this.finishDay(metrics);
      }
      this.emit("stateChanged");
    }
    finishDay(metrics) {
      const s = this.state;
      const fixedCost = metrics.dailyFixedCost;
      s.cash -= fixedCost;
      const totalCost = fixedCost + s.todayVarCost;
      const dayProfit = s.todayRevenue - totalCost;
      const hitBreakEven = dayProfit >= 0 && s.todayCups > 0;
      s.monthProfit += dayProfit;
      s.totalCupsMonth += s.todayCups;
      s.totalBundlesMonth += s.todayBundles;
      if (hitBreakEven) s.breakEvenDaysMonth += 1;
      const summary = {
        day: s.day,
        cupsSold: s.todayCups,
        bundlesSold: s.todayBundles,
        revenue: s.todayRevenue,
        totalCost,
        profit: dayProfit,
        hitBreakEven
      };
      s.lastDaySummary = summary;
      this.emit("dayEnded", summary);
      s.dayElapsed = 0;
      s.todayCups = 0;
      s.todayBundles = 0;
      s.todayRevenue = 0;
      s.todayVarCost = 0;
      this.saleAccumulator = 0;
      if (this.checkBankruptcy()) return;
      if (s.day >= DAYS_PER_MONTH) {
        s.screen = "gameover";
        const won = s.monthProfit >= MONTHLY_PROFIT_GOAL;
        this.emit("monthEnded", won);
      } else {
        s.day += 1;
      }
    }
    checkBankruptcy() {
      if (this.state.cash <= OVERDRAFT_LIMIT) {
        this.state.bankrupt = true;
        this.state.screen = "gameover";
        this.emit("bankrupt");
        return true;
      }
      return false;
    }
    getTodayLiveProfit() {
      const metrics = this.getMetrics();
      return this.state.todayRevenue - this.state.todayVarCost - metrics.dailyFixedCost;
    }
  };

  // src/scenes/CafeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WORLD_W = 2048;
  var WORLD_H = 1024;
  var DOOR_POS = { x: 255, y: 715 };
  var COUNTER_POS = { x: 1185, y: 555 };
  var BARISTA_1_POS = { x: 1280, y: 505 };
  var BARISTA_2_POS = { x: 1110, y: 440 };
  var BROWSE_SPOTS = [
    { x: 545, y: 525 },
    { x: 760, y: 410 },
    { x: 965, y: 345 }
  ];
  var QUEUE_SPOTS = [
    { x: 1035, y: 635 },
    { x: 960, y: 675 },
    { x: 890, y: 715 }
  ];
  var TABLE_SPOTS = [
    { x: 645, y: 615, seatX: 590, seatY: 612 },
    { x: 840, y: 745, seatX: 785, seatY: 742 },
    { x: 1125, y: 805, seatX: 1070, seatY: 802 },
    { x: 845, y: 525, seatX: 790, seatY: 522 }
  ];
  var CafeScene = class extends import_phaser.default.Scene {
    economy;
    audio;
    uiGraphTick;
    sceneReady = false;
    espressoCounter;
    barista1;
    barista2;
    brokenHint;
    patrons = [];
    seatOccupied = [false, false, false, false];
    animMeta = {};
    hasPackAnim = {};
    steamTimer = 0;
    smokeTimer = 0;
    patronSpawnTimer = 0;
    resizeHandler;
    constructor() {
      super("CafeScene");
    }
    bindSystems(economy, audio, uiGraphTick) {
      this.economy = economy;
      this.audio = audio;
      this.uiGraphTick = uiGraphTick;
    }
    preload() {
      this.load.image("cafe_room", "assets/backgrounds/cafe_room.png");
      this.load.spritesheet("espresso_counter", "assets/sprites/espresso_counter_2x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("bookshelf", "assets/sprites/bookshelf.png");
      this.load.image("cafe_table", "assets/sprites/cafe_table.png");
      this.load.image("barista_static", "assets/barista_idle.png");
      this.load.image("reader_static", "assets/reader_idle.png");
      this.load.image("commuter_static", "assets/commuter_idle.png");
      this.load.image("student_static", "assets/student_idle.png");
      const animNames = [
        "barista_idle",
        "barista_serve",
        "reader_idle",
        "reader_walk",
        "commuter_idle",
        "commuter_walk",
        "student_idle",
        "student_walk"
      ];
      for (const anim of animNames) {
        this.load.pack(`${anim}_pack`, `assets/${anim}/pack.json`);
      }
    }
    create() {
      this.sceneReady = false;
      this.patrons = [];
      this.seatOccupied = TABLE_SPOTS.map(() => false);
      this.steamTimer = 0;
      this.smokeTimer = 0;
      this.patronSpawnTimer = 0;
      this.parseAnimationMeta();
      this.createParticleTextures();
      const room = this.add.image(WORLD_W / 2, WORLD_H / 2, "cafe_room");
      room.setDepth(0);
      for (const t of TABLE_SPOTS) {
        const tbl = this.add.image(t.x, t.y, "cafe_table");
        tbl.setOrigin(0.5, 0.82);
        tbl.setScale(0.64);
        tbl.setDepth(t.y);
      }
      this.espressoCounter = this.add.sprite(COUNTER_POS.x, COUNTER_POS.y, "espresso_counter", 0);
      this.espressoCounter.setOrigin(0.5, 0.78);
      this.espressoCounter.setScale(0.76);
      this.espressoCounter.setDepth(COUNTER_POS.y + 8);
      this.espressoCounter.setInteractive({ useHandCursor: true });
      this.espressoCounter.on("pointerdown", () => {
        if (this.economy?.state.breakdown.active) {
          this.audio?.playSfx("click");
          const banner = document.getElementById("breakdown-banner");
          banner?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      this.brokenHint = this.add.text(COUNTER_POS.x, COUNTER_POS.y - 155, "\u26A0 BROKEN \u2014 REPAIR!", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "24px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#c43c35",
        padding: { x: 12, y: 6 }
      });
      this.brokenHint.setOrigin(0.5, 0.5);
      this.brokenHint.setDepth(2e3);
      this.brokenHint.setVisible(false);
      this.barista1 = this.createCharSprite(BARISTA_1_POS.x, BARISTA_1_POS.y, "barista_idle", "barista_static");
      this.barista1.setDepth(BARISTA_1_POS.y);
      this.barista2 = this.createCharSprite(BARISTA_2_POS.x, BARISTA_2_POS.y, "barista_idle", "barista_static");
      this.barista2.setDepth(BARISTA_2_POS.y);
      this.barista2.setVisible(false);
      this.spawnPatron("reader", 0);
      this.spawnPatron("student", 1);
      this.spawnPatron("commuter", -1);
      this.bindEconomyEvents();
      this.sceneReady = true;
      this.updateCameraLayout();
      this.resizeHandler = () => this.updateCameraLayout();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        this.sceneReady = false;
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
      });
    }
    parseAnimationMeta() {
      const animNames = [
        "barista_idle",
        "barista_serve",
        "reader_idle",
        "reader_walk",
        "commuter_idle",
        "commuter_walk",
        "student_idle",
        "student_walk"
      ];
      for (const name of animNames) {
        const exists = this.anims.exists(name) && this.textures.exists(`${name}__f000`);
        this.hasPackAnim[name] = exists;
        const json = this.cache.json.get(`${name}__anims`);
        const origin = Array.isArray(json?.origin) && json.origin.length === 2 ? [Number(json.origin[0]), Number(json.origin[1])] : [0.5, 0.96];
        const texSize = Array.isArray(json?.textureSize) ? json.textureSize : void 0;
        this.animMeta[name] = {
          origin,
          cycleSeconds: typeof json?.cycleSeconds === "number" ? json.cycleSeconds : void 0,
          strideHeights: typeof json?.strideHeights === "number" ? json.strideHeights : void 0,
          frameHeight: texSize && typeof texSize[1] === "number" ? Number(texSize[1]) : 116
        };
      }
    }
    createCharSprite(x, y, animName, fallbackKey) {
      const usePack = this.hasPackAnim[animName];
      const texKey = usePack ? `${animName}__f000` : fallbackKey;
      const sprite = this.add.sprite(x, y, texKey);
      const meta = this.animMeta[animName];
      sprite.setScale(1.45);
      if (usePack && meta) {
        sprite.setOrigin(meta.origin[0], meta.origin[1]);
        sprite.play(animName);
      } else {
        sprite.setOrigin(0.5, 0.96);
      }
      return sprite;
    }
    playCharAnim(sprite, animName, moveSpeed = 0) {
      if (!this.hasPackAnim[animName]) return;
      if (sprite.anims.currentAnim?.key !== animName) {
        const meta2 = this.animMeta[animName];
        if (meta2) sprite.setOrigin(meta2.origin[0], meta2.origin[1]);
        sprite.play(animName);
      }
      const meta = this.animMeta[animName];
      if (moveSpeed > 0 && meta?.cycleSeconds) {
        const stride = meta.strideHeights ?? 0.9;
        const onScreenH = 116 * sprite.scaleY;
        const rate = moveSpeed * meta.cycleSeconds / (stride * onScreenH);
        sprite.anims.timeScale = Math.max(0.6, Math.min(2, rate));
      } else {
        sprite.anims.timeScale = 1;
      }
    }
    createParticleTextures() {
      if (!this.textures.exists("soft_puff")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 0.85);
        g.fillCircle(16, 16, 14);
        g.generateTexture("soft_puff", 32, 32);
        g.destroy();
      }
    }
    bindEconomyEvents() {
      if (!this.economy) return;
      this.economy.on("sale", (sale) => {
        if (!this.sceneReady) return;
        if (this.audio) {
          this.audio.playSfx("cash", 0.42);
          if (Math.random() < 0.45) this.audio.playSfx("pour", 0.32);
        }
        this.spawnSalePopup(sale);
        if (this.hasPackAnim["barista_serve"]) {
          this.playCharAnim(this.barista1, "barista_serve");
          this.time.delayedCall(650, () => {
            if (this.barista1?.active) this.playCharAnim(this.barista1, "barista_idle");
          });
        }
      });
      this.economy.on("customerTurnedAway", (reason) => {
        if (!this.sceneReady) return;
        if (reason === "broken") {
          this.spawnFloatingText(COUNTER_POS.x - 165, COUNTER_POS.y - 35, "No coffee! :(", "#c43c35");
        }
      });
      this.economy.on("breakdownStarted", () => {
        this.audio?.playSfx("breakdown", 0.65);
        this.cameras.main.shake(220, 4e-3);
      });
      this.economy.on("breakdownRepaired", (cost) => {
        this.audio?.playSfx("repair", 0.65);
        this.spawnFloatingText(COUNTER_POS.x, COUNTER_POS.y - 120, `Repaired! -$${cost}`, "#2d7a4f");
      });
      this.economy.on("dayEnded", () => {
        this.audio?.playSfx("day", 0.5);
      });
    }
    spawnSalePopup(sale) {
      const jitterX = (Math.random() - 0.5) * 90;
      const x = COUNTER_POS.x - 20 + jitterX;
      const y = COUNTER_POS.y - 115;
      if (sale.unitMargin < 0) {
        this.spawnFloatingText(x, y, `-$${Math.abs(sale.unitMargin).toFixed(2)} LOSS!`, "#c43c35");
      } else if (sale.isBundle) {
        this.spawnFloatingText(x, y, `\u{1F4DA}\u2615 +$${sale.revenue.toFixed(2)}`, "#1e6e43");
      } else {
        this.spawnFloatingText(x, y, `\u2615 +$${sale.revenue.toFixed(2)}`, "#2d7a4f");
      }
    }
    spawnFloatingText(x, y, msg, color) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "24px",
        fontStyle: "bold",
        color,
        stroke: "#fffaf1",
        strokeThickness: 6
      });
      txt.setOrigin(0.5, 0.5);
      txt.setDepth(2100);
      this.tweens.add({
        targets: txt,
        y: y - 62,
        alpha: 0,
        duration: 1150,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    spawnPatron(forcedKind, forcedSeat = -1) {
      if (this.patrons.length >= 7) return;
      const kinds = ["reader", "commuter", "student"];
      const kind = forcedKind ?? kinds[Math.floor(Math.random() * kinds.length)];
      const startX = forcedSeat >= 0 ? TABLE_SPOTS[forcedSeat].seatX : DOOR_POS.x + (Math.random() - 0.5) * 40;
      const startY = forcedSeat >= 0 ? TABLE_SPOTS[forcedSeat].seatY : DOOR_POS.y + (Math.random() - 0.5) * 30;
      const animIdle = `${kind}_idle`;
      const sprite = this.createCharSprite(startX, startY, animIdle, `${kind}_static`);
      sprite.setDepth(startY);
      let state = "entering";
      let targetX = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)].x;
      let targetY = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)].y;
      let seatIndex = -1;
      let timer = 2;
      if (forcedSeat >= 0 && !this.seatOccupied[forcedSeat]) {
        this.seatOccupied[forcedSeat] = true;
        seatIndex = forcedSeat;
        state = "seated";
        targetX = startX;
        targetY = startY;
        timer = 4.5 + Math.random() * 4;
      }
      this.patrons.push({
        sprite,
        kind,
        state,
        targetX,
        targetY,
        timer,
        speed: 125 + Math.random() * 25,
        seatIndex,
        currentAnim: animIdle
      });
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.economy) {
        this.economy.step(dt);
        if (this.sceneReady) {
          const s = this.economy.state;
          const stf = STAFF_LEVELS[s.settings.staff];
          const broken = s.breakdown.active;
          this.espressoCounter.setFrame(broken ? 1 : 0);
          this.brokenHint.setVisible(broken);
          if (broken) {
            this.brokenHint.y = COUNTER_POS.y - 155 + Math.sin(this.time.now * 8e-3) * 6;
          }
          this.barista2.setVisible(stf.baristaCount >= 2);
          const visualMult = s.screen === "playing" ? Math.max(0.5, s.speed === 0 ? 0 : s.speed * 0.75) : 0.75;
          this.updatePatrons(dt * visualMult, broken);
          this.updateAmbience(dt, broken);
        }
      }
      if (this.uiGraphTick) {
        this.uiGraphTick(dt);
      }
    }
    updatePatrons(dt, broken) {
      if (dt <= 0) return;
      const demand = this.economy ? this.economy.getMetrics().expectedDailyDemand : 55;
      const desiredCount = Math.max(3, Math.min(7, Math.round(demand / 14)));
      this.patronSpawnTimer += dt;
      if (this.patrons.length < desiredCount && this.patronSpawnTimer > 1.4) {
        this.patronSpawnTimer = 0;
        this.spawnPatron();
      }
      for (let i = this.patrons.length - 1; i >= 0; i--) {
        const p = this.patrons[i];
        const dx = p.targetX - p.sprite.x;
        const dy = p.targetY - p.sprite.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const step = Math.min(dist, p.speed * dt);
          p.sprite.x += dx / dist * step;
          p.sprite.y += dy / dist * step;
          p.sprite.setFlipX(dx < -4);
          this.playCharAnim(p.sprite, `${p.kind}_walk`, p.speed);
        } else {
          this.playCharAnim(p.sprite, `${p.kind}_idle`, 0);
          p.timer -= dt;
          if (p.timer <= 0) {
            this.advancePatronState(p, broken);
          }
        }
        p.sprite.setDepth(p.sprite.y);
        if (p.state === "leaving" && dist <= 12) {
          p.sprite.destroy();
          this.patrons.splice(i, 1);
        }
      }
    }
    advancePatronState(p, broken) {
      if (p.state === "entering") {
        if (Math.random() < 0.55) {
          p.state = "browsing";
          const spot = BROWSE_SPOTS[Math.floor(Math.random() * BROWSE_SPOTS.length)];
          p.targetX = spot.x + (Math.random() - 0.5) * 45;
          p.targetY = spot.y + (Math.random() - 0.5) * 25;
          p.timer = 1.8 + Math.random() * 1.5;
        } else {
          this.sendToQueue(p);
        }
      } else if (p.state === "browsing") {
        this.sendToQueue(p);
      } else if (p.state === "queuing") {
        if (broken) {
          p.state = "leaving";
          p.targetX = DOOR_POS.x;
          p.targetY = DOOR_POS.y;
          p.timer = 0.2;
        } else {
          const freeSeat = this.seatOccupied.findIndex((occ) => !occ);
          if (freeSeat >= 0 && Math.random() < 0.7) {
            this.seatOccupied[freeSeat] = true;
            p.seatIndex = freeSeat;
            p.state = "seated";
            p.targetX = TABLE_SPOTS[freeSeat].seatX;
            p.targetY = TABLE_SPOTS[freeSeat].seatY;
            p.timer = 4.2 + Math.random() * 3;
          } else {
            p.state = "leaving";
            p.targetX = DOOR_POS.x;
            p.targetY = DOOR_POS.y;
            p.timer = 0.2;
          }
        }
      } else if (p.state === "seated") {
        if (p.seatIndex >= 0) {
          this.seatOccupied[p.seatIndex] = false;
          p.seatIndex = -1;
        }
        p.state = "leaving";
        p.targetX = DOOR_POS.x;
        p.targetY = DOOR_POS.y;
        p.timer = 0.2;
      }
    }
    sendToQueue(p) {
      p.state = "queuing";
      const qSpot = QUEUE_SPOTS[Math.floor(Math.random() * QUEUE_SPOTS.length)];
      p.targetX = qSpot.x + (Math.random() - 0.5) * 32;
      p.targetY = qSpot.y + (Math.random() - 0.5) * 20;
      p.timer = 1.3 + Math.random() * 1.1;
    }
    updateAmbience(dt, broken) {
      if (broken) {
        this.smokeTimer += dt;
        if (this.smokeTimer >= 0.22) {
          this.smokeTimer = 0;
          this.spawnPuff(COUNTER_POS.x - 10 + (Math.random() - 0.5) * 40, COUNTER_POS.y - 78, 4866877, 0.55, 1.1);
        }
      } else {
        this.steamTimer += dt;
        if (this.steamTimer >= 0.55) {
          this.steamTimer = 0;
          this.spawnPuff(COUNTER_POS.x - 24 + (Math.random() - 0.5) * 26, COUNTER_POS.y - 84, 16775406, 0.42, 0.65);
        }
      }
    }
    spawnPuff(x, y, tint, alpha, scale) {
      const puff = this.add.image(x, y, "soft_puff");
      puff.setTint(tint);
      puff.setAlpha(alpha);
      puff.setScale(scale * 0.45);
      puff.setDepth(1900);
      this.tweens.add({
        targets: puff,
        y: y - 55,
        x: x + (Math.random() - 0.5) * 28,
        scale: scale * 1.25,
        alpha: 0,
        duration: 1200,
        ease: "Sine.easeOut",
        onComplete: () => puff.destroy()
      });
    }
    updateCameraLayout() {
      const cam = this.cameras.main;
      if (!cam) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const isPlaying = this.economy?.state.screen === "playing";
      const panelW = isPlaying ? vw <= 960 ? 335 : 408 : 0;
      const availW = Math.max(320, vw - panelW);
      const zoomX = availW / (WORLD_W * 0.92);
      const zoomY = vh / (WORLD_H * 0.96);
      const zoom = Math.max(0.28, Math.min(zoomX, zoomY));
      cam.setZoom(zoom);
      const offsetWorldX = panelW / 2 / zoom;
      cam.centerOn(WORLD_W * 0.48 + offsetWorldX, WORLD_H * 0.52);
    }
    refreshLayout() {
      this.updateCameraLayout();
    }
  };

  // src/graph.ts
  var BreakEvenGraph = class {
    canvas;
    ctx;
    pulsePhase = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D context for Break-Even Graph");
      this.ctx = ctx;
    }
    render(metrics, todayCups, dt = 0.016) {
      this.pulsePhase += dt * 4.5;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(180, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#fffaf1";
      ctx.fillRect(0, 0, w, h);
      const padL = 44;
      const padR = 14;
      const padT = 22;
      const padB = 26;
      const cw = w - padL - padR;
      const ch = h - padT - padB;
      const maxQ = 120;
      const revAtMax = metrics.effectiveRevPerOrder * maxQ;
      const costAtMax = metrics.dailyFixedCost + metrics.effectiveVarPerOrder * maxQ;
      const rawMaxY = Math.max(revAtMax, costAtMax, metrics.dailyFixedCost * 2.2, 450);
      const maxY = Math.ceil(rawMaxY / 100) * 100;
      const xOf = (q) => padL + Math.max(0, Math.min(maxQ, q)) / maxQ * cw;
      const yOf = (val) => padT + ch - Math.max(0, Math.min(maxY, val)) / maxY * ch;
      ctx.strokeStyle = "#efe2ce";
      ctx.lineWidth = 1;
      ctx.font = "700 9.5px SpaceMono, monospace";
      ctx.fillStyle = "#7b5f4a";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const ySteps = 4;
      for (let i = 0; i <= ySteps; i++) {
        const val = maxY / ySteps * i;
        const y = yOf(val);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + cw, y);
        ctx.stroke();
        ctx.fillText(`$${Math.round(val)}`, padL - 5, y);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let q = 0; q <= maxQ; q += 30) {
        const x = xOf(q);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + ch);
        ctx.stroke();
        ctx.fillText(`${q}`, x, padT + ch + 4);
      }
      ctx.fillStyle = "#6f5340";
      ctx.font = "400 9.5px VarelaRound, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("Cups/Day \u2192", padL + cw, padT + ch + 14);
      const bep = metrics.breakEvenUnits;
      if (bep !== null && bep <= maxQ) {
        const bepX = xOf(bep);
        const bepVal = metrics.effectiveRevPerOrder * bep;
        const bepY = yOf(bepVal);
        ctx.fillStyle = "rgba(196, 60, 53, 0.10)";
        ctx.beginPath();
        ctx.moveTo(xOf(0), yOf(0));
        ctx.lineTo(xOf(0), yOf(metrics.dailyFixedCost));
        ctx.lineTo(bepX, bepY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(45, 122, 79, 0.13)";
        ctx.beginPath();
        ctx.moveTo(bepX, bepY);
        ctx.lineTo(xOf(maxQ), yOf(revAtMax));
        ctx.lineTo(xOf(maxQ), yOf(costAtMax));
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(196, 60, 53, 0.11)";
        ctx.beginPath();
        ctx.moveTo(xOf(0), yOf(0));
        ctx.lineTo(xOf(0), yOf(metrics.dailyFixedCost));
        ctx.lineTo(xOf(maxQ), yOf(costAtMax));
        ctx.lineTo(xOf(maxQ), yOf(revAtMax));
        ctx.closePath();
        ctx.fill();
      }
      const capX = xOf(metrics.dailyCapacity);
      ctx.save();
      ctx.strokeStyle = "rgba(99, 61, 38, 0.35)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(capX, padT);
      ctx.lineTo(capX, padT + ch);
      ctx.stroke();
      ctx.restore();
      const fixedY = yOf(metrics.dailyFixedCost);
      ctx.save();
      ctx.strokeStyle = "#c97a16";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(padL, fixedY);
      ctx.lineTo(padL + cw, fixedY);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "#c43c35";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(metrics.dailyFixedCost));
      ctx.lineTo(xOf(maxQ), yOf(costAtMax));
      ctx.stroke();
      ctx.strokeStyle = metrics.isUnderpricingTrap ? "#d97706" : "#2d7a4f";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(0));
      ctx.lineTo(xOf(maxQ), yOf(revAtMax));
      ctx.stroke();
      ctx.strokeStyle = "#b9976f";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + ch);
      ctx.lineTo(padL + cw, padT + ch);
      ctx.stroke();
      if (bep !== null && bep <= maxQ && !metrics.isUnderpricingTrap) {
        const bx = xOf(bep);
        const by = yOf(metrics.effectiveRevPerOrder * bep);
        ctx.save();
        ctx.strokeStyle = "rgba(45, 122, 79, 0.45)";
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, padT + ch);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#2d7a4f";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        const label = `BEP ${Math.ceil(bep)}`;
        ctx.font = "700 10px SpaceMono, monospace";
        const tw = ctx.measureText(label).width + 10;
        const pillX = Math.max(padL + 4, Math.min(padL + cw - tw - 2, bx - tw / 2));
        const pillY = Math.max(padT + 2, by - 22);
        ctx.fillStyle = "#2d7a4f";
        this.roundRect(ctx, pillX, pillY, tw, 15, 4);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, pillX + tw / 2, pillY + 7.5);
      } else if (metrics.isUnderpricingTrap) {
        const msg = "Lines Diverge \u2014 Never Breaks Even!";
        ctx.font = "700 10.5px VarelaRound, sans-serif";
        const tw = ctx.measureText(msg).width + 14;
        const px = padL + (cw - tw) / 2;
        const py = padT + 14;
        ctx.fillStyle = "rgba(196, 60, 53, 0.92)";
        this.roundRect(ctx, px, py, tw, 19, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(msg, px + tw / 2, py + 9.5);
      }
      if (todayCups > 0) {
        const tx = xOf(todayCups);
        const tRevY = yOf(metrics.effectiveRevPerOrder * todayCups);
        const pulse = 4.2 + Math.sin(this.pulsePhase) * 1.1;
        ctx.save();
        ctx.strokeStyle = "#3b2416";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(tx, padT);
        ctx.lineTo(tx, padT + ch);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#3b2416";
        ctx.beginPath();
        ctx.arc(tx, tRevY, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fffaf1";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.font = "700 9.5px VarelaRound, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const items = [
        { color: metrics.isUnderpricingTrap ? "#d97706" : "#2d7a4f", label: "Revenue" },
        { color: "#c43c35", label: "Total Cost" },
        { color: "#c97a16", label: "Fixed" },
        { color: "#3b2416", label: `Today (${todayCups})` }
      ];
      let lx = padL + 2;
      const ly = 10;
      for (const item of items) {
        ctx.fillStyle = item.color;
        ctx.fillRect(lx, ly - 3, 8, 6);
        lx += 11;
        ctx.fillStyle = "#3b2416";
        ctx.fillText(item.label, lx, ly);
        lx += ctx.measureText(item.label).width + 9;
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/ui.ts
  var CafeUI = class {
    economy;
    audio;
    graph;
    onStartGame;
    onRestartGame;
    onContinueMonth;
    hudRoot;
    titleOverlay;
    gameoverOverlay;
    ledgerPanel;
    breakdownBanner;
    queueBadge;
    trapBanner;
    dayToast;
    toastTimer = null;
    // KPI elements
    kpiDay;
    kpiCash;
    kpiToday;
    kpiMonth;
    bepPill;
    fRev;
    fVar;
    fMargin;
    fFixed;
    goalPct;
    goalBarFill;
    // Control elements
    sliderCoffee;
    valCoffee;
    lblDemand;
    lblCapacity;
    btnBundleToggle;
    bundlePriceRow;
    sliderBundle;
    valBundle;
    lblBundleMeta;
    btnPause;
    btn1x;
    btn2x;
    btn4x;
    btnMute;
    constructor(economy, audio, callbacks) {
      this.economy = economy;
      this.audio = audio;
      this.onStartGame = callbacks.onStartGame;
      this.onRestartGame = callbacks.onRestartGame;
      this.onContinueMonth = callbacks.onContinueMonth;
      const get = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing DOM element #${id}`);
        return el;
      };
      this.hudRoot = get("hud-root");
      this.titleOverlay = get("title-overlay");
      this.gameoverOverlay = get("gameover-overlay");
      this.ledgerPanel = get("ledger-panel");
      this.breakdownBanner = get("breakdown-banner");
      this.queueBadge = get("queue-badge");
      this.trapBanner = get("trap-banner");
      this.dayToast = get("day-toast");
      this.kpiDay = get("kpi-day");
      this.kpiCash = get("kpi-cash");
      this.kpiToday = get("kpi-today");
      this.kpiMonth = get("kpi-month");
      this.bepPill = get("bep-pill");
      this.fRev = get("f-rev");
      this.fVar = get("f-var");
      this.fMargin = get("f-margin");
      this.fFixed = get("f-fixed");
      this.goalPct = get("goal-pct");
      this.goalBarFill = get("goal-bar-fill");
      this.sliderCoffee = get("slider-coffee-price");
      this.valCoffee = get("val-coffee-price");
      this.lblDemand = get("lbl-demand");
      this.lblCapacity = get("lbl-capacity");
      this.btnBundleToggle = get("btn-bundle-toggle");
      this.bundlePriceRow = get("bundle-price-row");
      this.sliderBundle = get("slider-bundle-price");
      this.valBundle = get("val-bundle-price");
      this.lblBundleMeta = get("lbl-bundle-meta");
      this.btnPause = get("btn-pause");
      this.btn1x = get("btn-1x");
      this.btn2x = get("btn-2x");
      this.btn4x = get("btn-4x");
      this.btnMute = get("btn-mute");
      this.graph = new BreakEvenGraph(get("be-graph"));
      this.bindEvents();
      this.syncAll();
    }
    bindEvents() {
      const triggerStart = () => {
        if (this.economy.state.screen !== "title") return;
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.onStartGame();
      };
      const startBtn = document.getElementById("btn-start-game");
      startBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerStart();
      });
      this.titleOverlay.addEventListener("click", () => triggerStart());
      window.addEventListener("keydown", (e) => {
        if (this.economy.state.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
          e.preventDefault();
          triggerStart();
        }
      });
      document.getElementById("btn-continue-month")?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.onContinueMonth();
      });
      document.getElementById("btn-restart-game")?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.onRestartGame();
      });
      const tabGraph = document.getElementById("tab-graph");
      const tabControls = document.getElementById("tab-controls");
      tabGraph?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.ledgerPanel.setAttribute("data-tab", "graph");
        tabGraph.classList.add("active");
        tabControls?.classList.remove("active");
        this.renderGraph(0);
      });
      tabControls?.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.ledgerPanel.setAttribute("data-tab", "controls");
        tabControls.classList.add("active");
        tabGraph?.classList.remove("active");
      });
      this.sliderCoffee.addEventListener("input", () => {
        this.economy.setCoffeePrice(parseFloat(this.sliderCoffee.value));
      });
      this.btnBundleToggle.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.economy.setBundleEnabled(!this.economy.state.settings.bundleEnabled);
      });
      this.sliderBundle.addEventListener("input", () => {
        this.economy.setBundlePrice(parseFloat(this.sliderBundle.value));
      });
      document.querySelectorAll("#seg-supplier .seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tier = btn.getAttribute("data-tier");
          if (!tier) return;
          this.audio.playSfx("click");
          this.economy.setSupplier(tier);
        });
      });
      document.querySelectorAll("#seg-staff .seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const staff = btn.getAttribute("data-staff");
          if (!staff) return;
          this.audio.playSfx("click");
          this.economy.setStaff(staff);
        });
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.economy.setSpeed(this.economy.state.speed === 0 ? 1 : 0);
      });
      this.btn1x.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.economy.setSpeed(1);
      });
      this.btn2x.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.economy.setSpeed(2);
      });
      this.btn4x.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.economy.setSpeed(4);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      document.getElementById("btn-repair-quick")?.addEventListener("click", () => {
        this.economy.repairMachine(false);
      });
      document.getElementById("btn-repair-full")?.addEventListener("click", () => {
        this.economy.repairMachine(true);
      });
      this.economy.on("stateChanged", () => this.syncAll());
      this.economy.on("dayEnded", (summary) => this.showDayToast(summary));
      this.economy.on("monthEnded", (won) => this.showGameOverModal(won, false));
      this.economy.on("bankrupt", () => this.showGameOverModal(false, true));
    }
    syncAll() {
      const s = this.economy.state;
      const m = this.economy.getMetrics();
      this.titleOverlay.classList.toggle("hud-hidden", s.screen !== "title");
      this.hudRoot.classList.toggle("hud-hidden", s.screen === "title");
      this.gameoverOverlay.classList.toggle("hud-hidden", s.screen !== "gameover");
      this.kpiDay.textContent = `${s.day} / ${DAYS_PER_MONTH}`;
      this.kpiCash.textContent = this.fmtMoney(s.cash, false);
      this.kpiCash.className = `kpi-value ${s.cash < 200 ? "neg" : ""}`;
      const todayNet = this.economy.getTodayLiveProfit();
      this.kpiToday.textContent = this.fmtMoney(todayNet, true);
      this.kpiToday.className = `kpi-value ${todayNet >= 0 ? "pos" : "neg"}`;
      this.kpiMonth.textContent = this.fmtMoney(s.monthProfit, true);
      this.kpiMonth.className = `kpi-value ${s.monthProfit >= 0 ? "pos" : "neg"}`;
      this.btnPause.classList.toggle("active", s.speed === 0);
      this.btnPause.textContent = s.speed === 0 ? "\u25B6" : "\u23F8";
      this.btn1x.classList.toggle("active", s.speed === 1);
      this.btn2x.classList.toggle("active", s.speed === 2);
      this.btn4x.classList.toggle("active", s.speed === 4);
      this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
      this.breakdownBanner.classList.toggle("hud-hidden", !s.breakdown.active);
      this.queueBadge.classList.toggle("hud-hidden", !s.queueOverflowing);
      if (m.isUnderpricingTrap) {
        this.bepPill.textContent = "TRAP: NEVER BREAKS EVEN";
        this.bepPill.className = "bep-pill trap";
        this.trapBanner.classList.remove("hud-hidden");
        const lossPerCup = Math.abs(Math.min(m.coffeeUnitMargin, m.contributionMargin));
        this.trapBanner.textContent = `\u26A0 UNDERPRICING TRAP: Losing $${lossPerCup.toFixed(2)} per cup! Every sale drains cash no matter how busy the cafe gets.`;
      } else if (m.breakEvenUnits !== null) {
        const bepCeil = Math.ceil(m.breakEvenUnits);
        this.bepPill.textContent = `BEP: ${bepCeil} cups/day`;
        this.bepPill.className = `bep-pill ${bepCeil <= m.projectedDailySales ? "ok" : "warn"}`;
        this.trapBanner.classList.add("hud-hidden");
      }
      this.fRev.textContent = `$${m.effectiveRevPerOrder.toFixed(2)}`;
      this.fVar.textContent = `$${m.effectiveVarPerOrder.toFixed(2)}`;
      this.fMargin.textContent = `${m.contributionMargin >= 0 ? "+" : "-"}$${Math.abs(m.contributionMargin).toFixed(2)}`;
      this.fMargin.className = `f-val ${m.contributionMargin > 0 ? "pos" : "neg"}`;
      this.fFixed.textContent = `$${m.dailyFixedCost}`;
      this.sliderCoffee.value = s.settings.coffeePrice.toFixed(2);
      this.valCoffee.textContent = `$${s.settings.coffeePrice.toFixed(2)}`;
      this.lblDemand.textContent = `Est. Demand: ~${m.expectedDailyDemand}/day`;
      this.lblCapacity.textContent = `Capacity: ${m.dailyCapacity}/day`;
      this.btnBundleToggle.textContent = s.settings.bundleEnabled ? "ON" : "OFF";
      this.btnBundleToggle.classList.toggle("on", s.settings.bundleEnabled);
      this.bundlePriceRow.classList.toggle("hud-hidden", !s.settings.bundleEnabled);
      this.sliderBundle.value = s.settings.bundlePrice.toFixed(2);
      this.valBundle.textContent = `+$${s.settings.bundlePrice.toFixed(2)}`;
      this.lblBundleMeta.textContent = s.settings.bundleEnabled ? `~${Math.round(m.bundleAttachRate * 100)}% attach \u2022 Book cost $3.50` : "Book cost $3.50 \u2022 Boosts spend";
      document.querySelectorAll("#seg-supplier .seg-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-tier") === s.settings.supplier);
      });
      document.querySelectorAll("#seg-staff .seg-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-staff") === s.settings.staff);
      });
      const pct = Math.max(0, Math.min(100, Math.round(s.monthProfit / MONTHLY_PROFIT_GOAL * 100)));
      this.goalPct.textContent = `${pct}%`;
      this.goalBarFill.style.width = `${pct}%`;
      this.renderGraph(0);
    }
    renderGraph(dt) {
      if (this.economy.state.screen === "title") return;
      this.graph.render(this.economy.getMetrics(), this.economy.state.todayCups, dt);
    }
    showDayToast(summary) {
      const sign = summary.profit >= 0 ? "+" : "-";
      const tag = summary.hitBreakEven ? "\u2713 Beat Break-Even" : "\u2717 Below Break-Even";
      this.dayToast.textContent = `Day ${summary.day}: ${summary.cupsSold} cups \u2022 ${sign}$${Math.abs(Math.round(summary.profit))} (${tag})`;
      this.dayToast.classList.add("visible");
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.dayToast.classList.remove("visible");
      }, 2800);
    }
    showGameOverModal(won, bankrupt) {
      const s = this.economy.state;
      const badge = document.getElementById("go-badge");
      const title = document.getElementById("go-title");
      const sub = document.getElementById("go-subtitle");
      const contBtn = document.getElementById("btn-continue-month");
      if (bankrupt) {
        if (badge) badge.textContent = "Cafe Closed \u2014 Overdraft Limit";
        if (title) title.textContent = "Out of Working Capital";
        if (sub) sub.textContent = "Fixed costs or negative unit margins drained your cash reserve. Raise menu prices above variable cost and match staffing to daily volume!";
        contBtn?.classList.add("hud-hidden");
      } else if (won) {
        if (badge) badge.textContent = `Month ${s.month} Complete \u2014 Grade A`;
        if (title) title.textContent = "Sustainable Profit!";
        if (sub) sub.textContent = "Your neighborhood bookstore-cafe beat its Break-Even Point consistently and hit its monthly profit goal!";
        contBtn?.classList.remove("hud-hidden");
        if (contBtn) contBtn.textContent = `Continue Month ${s.month + 1}`;
      } else {
        if (badge) badge.textContent = `Month ${s.month} Complete`;
        if (title) title.textContent = "Month Finished";
        if (sub) sub.textContent = `You finished Month ${s.month} with ${this.fmtMoney(s.monthProfit, true)} net profit. Try optimizing Book-and-Brew bundles and bulk bean contracts to pass $1,000!`;
        contBtn?.classList.remove("hud-hidden");
        if (contBtn) contBtn.textContent = `Continue Month ${s.month + 1}`;
      }
      const goProfit = document.getElementById("go-profit");
      const goBepDays = document.getElementById("go-bep-days");
      const goCups = document.getElementById("go-cups");
      const goCash = document.getElementById("go-cash");
      if (goProfit) goProfit.textContent = this.fmtMoney(s.monthProfit, true);
      if (goBepDays) goBepDays.textContent = `${s.breakEvenDaysMonth} / ${DAYS_PER_MONTH}`;
      if (goCups) goCups.textContent = `${s.totalCupsMonth} (${s.totalBundlesMonth} bundles)`;
      if (goCash) goCash.textContent = this.fmtMoney(s.cash, false);
    }
    fmtMoney(amount, showSign) {
      const rounded = Math.round(amount);
      const abs = Math.abs(rounded).toLocaleString("en-US");
      if (rounded < 0) return `-$${abs}`;
      return showSign && rounded > 0 ? `+$${abs}` : `$${abs}`;
    }
  };

  // src/main.ts
  var DEFAULT_RECORD = {
    bestMonthProfit: 0
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const economy = new EconomyEngine();
    const audio = new CafeAudio();
    void audio.preload();
    const saved = await loadState("bean_counter_record", DEFAULT_RECORD);
    let bestMonthProfit = Number.isFinite(saved?.bestMonthProfit) ? saved.bestMonthProfit : 0;
    const cafeScene = new CafeScene();
    const ui = new CafeUI(economy, audio, {
      onStartGame: () => {
        economy.startNewGame();
        cafeScene.refreshLayout();
      },
      onRestartGame: () => {
        economy.startNewGame();
        cafeScene.refreshLayout();
      },
      onContinueMonth: () => {
        economy.continueNextMonth();
        cafeScene.refreshLayout();
      }
    });
    cafeScene.bindSystems(economy, audio, (dt) => ui.renderGraph(dt));
    economy.on("monthEnded", () => {
      if (economy.state.monthProfit > bestMonthProfit) {
        bestMonthProfit = Math.round(economy.state.monthProfit);
        void saveState("bean_counter_record", { bestMonthProfit });
      }
    });
    registerAutoSave(
      () => ({
        bean_counter_record: {
          bestMonthProfit: Math.max(bestMonthProfit, Math.round(economy.state.monthProfit))
        }
      }),
      { intervalMs: 15e3 }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#f7efe2",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [cafeScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      if (economy.state.screen !== "playing") return;
      if (e.code === "Space") {
        e.preventDefault();
        economy.setSpeed(economy.state.speed === 0 ? 1 : 0);
      } else if (e.key === "1") {
        economy.setSpeed(1);
      } else if (e.key === "2") {
        economy.setSpeed(2);
      } else if (e.key === "3") {
        economy.setSpeed(4);
      }
    });
    const handle = {
      get state() {
        const s = economy.state;
        const m = economy.getMetrics();
        return {
          screen: s.screen,
          score: Math.round(s.monthProfit),
          lives: s.bankrupt ? 0 : 1,
          day: s.day,
          month: s.month,
          cash: Math.round(s.cash),
          monthProfit: Math.round(s.monthProfit),
          todayCups: s.todayCups,
          breakEvenUnits: m.breakEvenUnits !== null ? Math.ceil(m.breakEvenUnits) : null,
          isUnderpricingTrap: m.isUnderpricingTrap,
          breakdownActive: s.breakdown.active,
          player: { x: 1280, y: 505 }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          cafeScene.stepSimulation(dt);
        }
        ui.syncAll();
      },
      pause() {
        economy.setSpeed(0);
      },
      resume() {
        economy.setSpeed(1);
      },
      setCoffeePrice(price) {
        economy.setCoffeePrice(price);
      },
      triggerBreakdown() {
        economy.triggerBreakdown();
      },
      repairMachine(fullOverhaul = false) {
        economy.repairMachine(fullOverhaul);
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVZtTzNGeS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3R5cGVzLnRzIiwgIi4uL3NyYy9lY29ub215LnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2FmZVNjZW5lLnRzIiwgIi4uL3NyYy9ncmFwaC50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDYWZlQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEVjb25vbXlFbmdpbmUgfSBmcm9tICcuL2Vjb25vbXknO1xuaW1wb3J0IHsgQ2FmZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ2FmZVNjZW5lJztcbmltcG9ydCB7IENhZmVVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRSZWNvcmQge1xuICBiZXN0TW9udGhQcm9maXQ6IG51bWJlcjtcbn1cblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IFNhdmVkUmVjb3JkID0ge1xuICBiZXN0TW9udGhQcm9maXQ6IDAsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGJ1bmRsZWQgb2ZmbGluZSBmb250cyBzbyBDYW52YXMgJiBIVUQgdHlwb2dyYXBoeSByZW5kZXIgY3Jpc3BseVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBpZiBmb250IGxvYWRpbmcgZmFpbHMgaW4gaGVhZGxlc3MgbW9kZVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGVjb25vbXkgPSBuZXcgRWNvbm9teUVuZ2luZSgpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBDYWZlQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRSZWNvcmQ+KCdiZWFuX2NvdW50ZXJfcmVjb3JkJywgREVGQVVMVF9SRUNPUkQpO1xuICBsZXQgYmVzdE1vbnRoUHJvZml0ID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5iZXN0TW9udGhQcm9maXQpID8gc2F2ZWQuYmVzdE1vbnRoUHJvZml0IDogMDtcblxuICBjb25zdCBjYWZlU2NlbmUgPSBuZXcgQ2FmZVNjZW5lKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgQ2FmZVVJKGVjb25vbXksIGF1ZGlvLCB7XG4gICAgb25TdGFydEdhbWU6ICgpID0+IHtcbiAgICAgIGVjb25vbXkuc3RhcnROZXdHYW1lKCk7XG4gICAgICBjYWZlU2NlbmUucmVmcmVzaExheW91dCgpO1xuICAgIH0sXG4gICAgb25SZXN0YXJ0R2FtZTogKCkgPT4ge1xuICAgICAgZWNvbm9teS5zdGFydE5ld0dhbWUoKTtcbiAgICAgIGNhZmVTY2VuZS5yZWZyZXNoTGF5b3V0KCk7XG4gICAgfSxcbiAgICBvbkNvbnRpbnVlTW9udGg6ICgpID0+IHtcbiAgICAgIGVjb25vbXkuY29udGludWVOZXh0TW9udGgoKTtcbiAgICAgIGNhZmVTY2VuZS5yZWZyZXNoTGF5b3V0KCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY2FmZVNjZW5lLmJpbmRTeXN0ZW1zKGVjb25vbXksIGF1ZGlvLCAoZHQpID0+IHVpLnJlbmRlckdyYXBoKGR0KSk7XG5cbiAgZWNvbm9teS5vbignbW9udGhFbmRlZCcsICgpID0+IHtcbiAgICBpZiAoZWNvbm9teS5zdGF0ZS5tb250aFByb2ZpdCA+IGJlc3RNb250aFByb2ZpdCkge1xuICAgICAgYmVzdE1vbnRoUHJvZml0ID0gTWF0aC5yb3VuZChlY29ub215LnN0YXRlLm1vbnRoUHJvZml0KTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdiZWFuX2NvdW50ZXJfcmVjb3JkJywgeyBiZXN0TW9udGhQcm9maXQgfSk7XG4gICAgfVxuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBiZWFuX2NvdW50ZXJfcmVjb3JkOiB7XG4gICAgICAgIGJlc3RNb250aFByb2ZpdDogTWF0aC5tYXgoYmVzdE1vbnRoUHJvZml0LCBNYXRoLnJvdW5kKGVjb25vbXkuc3RhdGUubW9udGhQcm9maXQpKSxcbiAgICAgIH0sXG4gICAgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxNTAwMCB9LFxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZjdlZmUyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2NhZmVTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKFBoYXNlci5Db3JlLkV2ZW50cy5SRUFEWSwgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoU3BhY2UgPSBQYXVzZS9SZXN1bWUsIDEvMi8zID0gU3BlZWQpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZWNvbm9teS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGVjb25vbXkuc2V0U3BlZWQoZWNvbm9teS5zdGF0ZS5zcGVlZCA9PT0gMCA/IDEgOiAwKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgIGVjb25vbXkuc2V0U3BlZWQoMSk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB7XG4gICAgICBlY29ub215LnNldFNwZWVkKDIpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJykge1xuICAgICAgZWNvbm9teS5zZXRTcGVlZCg0KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIERldGVybWluaXN0aWMgZGVidWcgJiBwbGF5dGVzdCBoYW5kbGVcbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGNvbnN0IHMgPSBlY29ub215LnN0YXRlO1xuICAgICAgY29uc3QgbSA9IGVjb25vbXkuZ2V0TWV0cmljcygpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IE1hdGgucm91bmQocy5tb250aFByb2ZpdCksXG4gICAgICAgIGxpdmVzOiBzLmJhbmtydXB0ID8gMCA6IDEsXG4gICAgICAgIGRheTogcy5kYXksXG4gICAgICAgIG1vbnRoOiBzLm1vbnRoLFxuICAgICAgICBjYXNoOiBNYXRoLnJvdW5kKHMuY2FzaCksXG4gICAgICAgIG1vbnRoUHJvZml0OiBNYXRoLnJvdW5kKHMubW9udGhQcm9maXQpLFxuICAgICAgICB0b2RheUN1cHM6IHMudG9kYXlDdXBzLFxuICAgICAgICBicmVha0V2ZW5Vbml0czogbS5icmVha0V2ZW5Vbml0cyAhPT0gbnVsbCA/IE1hdGguY2VpbChtLmJyZWFrRXZlblVuaXRzKSA6IG51bGwsXG4gICAgICAgIGlzVW5kZXJwcmljaW5nVHJhcDogbS5pc1VuZGVycHJpY2luZ1RyYXAsXG4gICAgICAgIGJyZWFrZG93bkFjdGl2ZTogcy5icmVha2Rvd24uYWN0aXZlLFxuICAgICAgICBwbGF5ZXI6IHsgeDogMTI4MCwgeTogNTA1IH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY2FmZVNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHVpLnN5bmNBbGwoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZWNvbm9teS5zZXRTcGVlZCgwKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGVjb25vbXkuc2V0U3BlZWQoMSk7XG4gICAgfSxcbiAgICBzZXRDb2ZmZWVQcmljZShwcmljZTogbnVtYmVyKSB7XG4gICAgICBlY29ub215LnNldENvZmZlZVByaWNlKHByaWNlKTtcbiAgICB9LFxuICAgIHRyaWdnZXJCcmVha2Rvd24oKSB7XG4gICAgICBlY29ub215LnRyaWdnZXJCcmVha2Rvd24oKTtcbiAgICB9LFxuICAgIHJlcGFpck1hY2hpbmUoZnVsbE92ZXJoYXVsID0gZmFsc2UpIHtcbiAgICAgIGVjb25vbXkucmVwYWlyTWFjaGluZShmdWxsT3ZlcmhhdWwpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIENhZmVBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2JlYW5fY291bnRlcl9jYWZlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNjUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NhZmVfYmdtLm1wMycsXG4gICAgICAgIGNhc2g6ICdhc3NldHMvYXVkaW8vY2FzaF9yZWdpc3Rlci53YXYnLFxuICAgICAgICBwb3VyOiAnYXNzZXRzL2F1ZGlvL2VzcHJlc3NvX3BvdXIud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgICAgICAgYnJlYWtkb3duOiAnYXNzZXRzL2F1ZGlvL2JyZWFrZG93bl9hbGVydC53YXYnLFxuICAgICAgICByZXBhaXI6ICdhc3NldHMvYXVkaW8vcmVwYWlyX2NsYW5rLndhdicsXG4gICAgICAgIGRheTogJ2Fzc2V0cy9hdWRpby9kYXlfY2hpbWUud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIGVudmlyb25tZW50cyB3aXRob3V0IGF1ZGlvIGRldmljZVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogJ2Nhc2gnIHwgJ3BvdXInIHwgJ2NsaWNrJyB8ICdicmVha2Rvd24nIHwgJ3JlcGFpcicgfCAnZGF5Jywgdm9sdW1lID0gMC41NSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImV4cG9ydCB0eXBlIFN1cHBsaWVyVGllciA9ICdyZXRhaWwnIHwgJ2J1bGsnIHwgJ3dob2xlc2FsZSc7XG5leHBvcnQgdHlwZSBTdGFmZkxldmVsID0gJ3NvbG8nIHwgJ29uZScgfCAndHdvJztcbmV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcblxuZXhwb3J0IGludGVyZmFjZSBTdXBwbGllckNvbmZpZyB7XG4gIGlkOiBTdXBwbGllclRpZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGRhaWx5Rml4ZWRDb3N0OiBudW1iZXI7XG4gIHZhckNvc3RQZXJDdXA6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdGFmZkNvbmZpZyB7XG4gIGlkOiBTdGFmZkxldmVsO1xuICBsYWJlbDogc3RyaW5nO1xuICBkYWlseUZpeGVkQ29zdDogbnVtYmVyO1xuICBkYWlseUNhcGFjaXR5OiBudW1iZXI7XG4gIGJhcmlzdGFDb3VudDogbnVtYmVyO1xuICBzZXJ2aWNlU3BlZWRNdWx0OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBTVVBQTElFUlM6IFJlY29yZDxTdXBwbGllclRpZXIsIFN1cHBsaWVyQ29uZmlnPiA9IHtcbiAgcmV0YWlsOiB7XG4gICAgaWQ6ICdyZXRhaWwnLFxuICAgIGxhYmVsOiAnTG9jYWwgUmV0YWlsJyxcbiAgICBkYWlseUZpeGVkQ29zdDogMCxcbiAgICB2YXJDb3N0UGVyQ3VwOiAyLjEwLFxuICB9LFxuICBidWxrOiB7XG4gICAgaWQ6ICdidWxrJyxcbiAgICBsYWJlbDogJ1JvYXN0ZXIgQnVsaycsXG4gICAgZGFpbHlGaXhlZENvc3Q6IDIyLFxuICAgIHZhckNvc3RQZXJDdXA6IDEuNDUsXG4gIH0sXG4gIHdob2xlc2FsZToge1xuICAgIGlkOiAnd2hvbGVzYWxlJyxcbiAgICBsYWJlbDogJ1dob2xlc2FsZSBEaXJlY3QnLFxuICAgIGRhaWx5Rml4ZWRDb3N0OiA1MCxcbiAgICB2YXJDb3N0UGVyQ3VwOiAwLjk1LFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFNUQUZGX0xFVkVMUzogUmVjb3JkPFN0YWZmTGV2ZWwsIFN0YWZmQ29uZmlnPiA9IHtcbiAgc29sbzoge1xuICAgIGlkOiAnc29sbycsXG4gICAgbGFiZWw6ICdTb2xvIEZvdW5kZXInLFxuICAgIGRhaWx5Rml4ZWRDb3N0OiAwLFxuICAgIGRhaWx5Q2FwYWNpdHk6IDM4LFxuICAgIGJhcmlzdGFDb3VudDogMSxcbiAgICBzZXJ2aWNlU3BlZWRNdWx0OiAxLjAsXG4gIH0sXG4gIG9uZToge1xuICAgIGlkOiAnb25lJyxcbiAgICBsYWJlbDogJzEgQmFyaXN0YScsXG4gICAgZGFpbHlGaXhlZENvc3Q6IDY1LFxuICAgIGRhaWx5Q2FwYWNpdHk6IDc1LFxuICAgIGJhcmlzdGFDb3VudDogMixcbiAgICBzZXJ2aWNlU3BlZWRNdWx0OiAxLjU1LFxuICB9LFxuICB0d286IHtcbiAgICBpZDogJ3R3bycsXG4gICAgbGFiZWw6ICcyIEJhcmlzdGFzJyxcbiAgICBkYWlseUZpeGVkQ29zdDogMTMwLFxuICAgIGRhaWx5Q2FwYWNpdHk6IDEyMCxcbiAgICBiYXJpc3RhQ291bnQ6IDIsXG4gICAgc2VydmljZVNwZWVkTXVsdDogMi4yLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEJBU0VfREFJTFlfRklYRURfQ09TVCA9IDEwMDsgLy8gUmVudCAoJDgwL2RheSkgKyBMZWFzZSAmIFV0aWxpdGllcyAoJDIwL2RheSlcbmV4cG9ydCBjb25zdCBCT09LX1dIT0xFU0FMRV9DT1NUID0gMy41MDtcbmV4cG9ydCBjb25zdCBTVEFSVElOR19DQVNIID0gMTIwMDtcbmV4cG9ydCBjb25zdCBPVkVSRFJBRlRfTElNSVQgPSAtNTAwO1xuZXhwb3J0IGNvbnN0IE1PTlRITFlfUFJPRklUX0dPQUwgPSAxMDAwO1xuZXhwb3J0IGNvbnN0IERBWVNfUEVSX01PTlRIID0gMzA7XG5leHBvcnQgY29uc3QgREFZX0RVUkFUSU9OX1NFQ09ORFMgPSAxODsgLy8gMThzIHBlciBzaW11bGF0ZWQgY2FmZSBkYXkgYXQgMXggc3BlZWRcblxuZXhwb3J0IGludGVyZmFjZSBQbGF5ZXJTZXR0aW5ncyB7XG4gIGNvZmZlZVByaWNlOiBudW1iZXI7XG4gIGJ1bmRsZUVuYWJsZWQ6IGJvb2xlYW47XG4gIGJ1bmRsZVByaWNlOiBudW1iZXI7XG4gIHN1cHBsaWVyOiBTdXBwbGllclRpZXI7XG4gIHN0YWZmOiBTdGFmZkxldmVsO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEVjb25vbXlNZXRyaWNzIHtcbiAgZGFpbHlGaXhlZENvc3Q6IG51bWJlcjtcbiAgY29mZmVlVmFyQ29zdDogbnVtYmVyO1xuICBidW5kbGVBdHRhY2hSYXRlOiBudW1iZXI7XG4gIGVmZmVjdGl2ZVJldlBlck9yZGVyOiBudW1iZXI7XG4gIGVmZmVjdGl2ZVZhclBlck9yZGVyOiBudW1iZXI7XG4gIGNvbnRyaWJ1dGlvbk1hcmdpbjogbnVtYmVyO1xuICBjb2ZmZWVVbml0TWFyZ2luOiBudW1iZXI7XG4gIGlzVW5kZXJwcmljaW5nVHJhcDogYm9vbGVhbjtcbiAgYnJlYWtFdmVuVW5pdHM6IG51bWJlciB8IG51bGw7IC8vIG51bGwgaWYgY29udHJpYnV0aW9uTWFyZ2luIDw9IDBcbiAgZXhwZWN0ZWREYWlseURlbWFuZDogbnVtYmVyO1xuICBkYWlseUNhcGFjaXR5OiBudW1iZXI7XG4gIHByb2plY3RlZERhaWx5U2FsZXM6IG51bWJlcjtcbiAgcHJvamVjdGVkRGFpbHlQcm9maXQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBEYXlTdW1tYXJ5IHtcbiAgZGF5OiBudW1iZXI7XG4gIGN1cHNTb2xkOiBudW1iZXI7XG4gIGJ1bmRsZXNTb2xkOiBudW1iZXI7XG4gIHJldmVudWU6IG51bWJlcjtcbiAgdG90YWxDb3N0OiBudW1iZXI7XG4gIHByb2ZpdDogbnVtYmVyO1xuICBoaXRCcmVha0V2ZW46IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQnJlYWtkb3duU3RhdGUge1xuICBhY3RpdmU6IGJvb2xlYW47XG4gIG5leHRCcmVha2Rvd25EYXk6IG51bWJlcjtcbiAgdG90YWxSZXBhaXJzUGFpZDogbnVtYmVyO1xuICByZXBhaXJDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENhZmVTdGF0ZSB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbjtcbiAgbW9udGg6IG51bWJlcjtcbiAgZGF5OiBudW1iZXI7XG4gIGRheUVsYXBzZWQ6IG51bWJlcjsgLy8gMC4uREFZX0RVUkFUSU9OX1NFQ09ORFNcbiAgc3BlZWQ6IDAgfCAxIHwgMiB8IDQ7XG4gIGNhc2g6IG51bWJlcjtcbiAgbW9udGhQcm9maXQ6IG51bWJlcjtcbiAgdG9kYXlDdXBzOiBudW1iZXI7XG4gIHRvZGF5QnVuZGxlczogbnVtYmVyO1xuICB0b2RheVJldmVudWU6IG51bWJlcjtcbiAgdG9kYXlWYXJDb3N0OiBudW1iZXI7XG4gIHRvZGF5Rml4ZWRBcHBsaWVkOiBib29sZWFuO1xuICB0b3RhbEN1cHNNb250aDogbnVtYmVyO1xuICB0b3RhbEJ1bmRsZXNNb250aDogbnVtYmVyO1xuICBicmVha0V2ZW5EYXlzTW9udGg6IG51bWJlcjtcbiAgcXVldWVPdmVyZmxvd2luZzogYm9vbGVhbjtcbiAgYmFua3J1cHQ6IGJvb2xlYW47XG4gIHNldHRpbmdzOiBQbGF5ZXJTZXR0aW5ncztcbiAgYnJlYWtkb3duOiBCcmVha2Rvd25TdGF0ZTtcbiAgbGFzdERheVN1bW1hcnk6IERheVN1bW1hcnkgfCBudWxsO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNhbGVFdmVudCB7XG4gIGlzQnVuZGxlOiBib29sZWFuO1xuICByZXZlbnVlOiBudW1iZXI7XG4gIHZhckNvc3Q6IG51bWJlcjtcbiAgdW5pdE1hcmdpbjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZToge1xuICAgIHNjcmVlbjogR2FtZVNjcmVlbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGxpdmVzOiBudW1iZXI7XG4gICAgZGF5OiBudW1iZXI7XG4gICAgbW9udGg6IG51bWJlcjtcbiAgICBjYXNoOiBudW1iZXI7XG4gICAgbW9udGhQcm9maXQ6IG51bWJlcjtcbiAgICB0b2RheUN1cHM6IG51bWJlcjtcbiAgICBicmVha0V2ZW5Vbml0czogbnVtYmVyIHwgbnVsbDtcbiAgICBpc1VuZGVycHJpY2luZ1RyYXA6IGJvb2xlYW47XG4gICAgYnJlYWtkb3duQWN0aXZlOiBib29sZWFuO1xuICAgIHBsYXllcjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9O1xuICB9O1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHNldENvZmZlZVByaWNlKHByaWNlOiBudW1iZXIpOiB2b2lkO1xuICB0cmlnZ2VyQnJlYWtkb3duKCk6IHZvaWQ7XG4gIHJlcGFpck1hY2hpbmUoZnVsbE92ZXJoYXVsPzogYm9vbGVhbik6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgQkFTRV9EQUlMWV9GSVhFRF9DT1NULFxuICBCT09LX1dIT0xFU0FMRV9DT1NULFxuICBDYWZlU3RhdGUsXG4gIERBWV9EVVJBVElPTl9TRUNPTkRTLFxuICBEQVlTX1BFUl9NT05USCxcbiAgRGF5U3VtbWFyeSxcbiAgRWNvbm9teU1ldHJpY3MsXG4gIE1PTlRITFlfUFJPRklUX0dPQUwsXG4gIE9WRVJEUkFGVF9MSU1JVCxcbiAgUGxheWVyU2V0dGluZ3MsXG4gIFNUQUZGX0xFVkVMUyxcbiAgU1RBUlRJTkdfQ0FTSCxcbiAgU1VQUExJRVJTLFxuICBTYWxlRXZlbnQsXG4gIFN0YWZmTGV2ZWwsXG4gIFN1cHBsaWVyVGllcixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRWNvbm9teUV2ZW50cyB7XG4gIHN0YXRlQ2hhbmdlZDogKCkgPT4gdm9pZDtcbiAgc2FsZTogKHNhbGU6IFNhbGVFdmVudCkgPT4gdm9pZDtcbiAgY3VzdG9tZXJUdXJuZWRBd2F5OiAocmVhc29uOiAnYnJva2VuJyB8ICdjYXBhY2l0eScpID0+IHZvaWQ7XG4gIGRheUVuZGVkOiAoc3VtbWFyeTogRGF5U3VtbWFyeSkgPT4gdm9pZDtcbiAgYnJlYWtkb3duU3RhcnRlZDogKCkgPT4gdm9pZDtcbiAgYnJlYWtkb3duUmVwYWlyZWQ6IChjb3N0OiBudW1iZXIpID0+IHZvaWQ7XG4gIG1vbnRoRW5kZWQ6ICh3b246IGJvb2xlYW4pID0+IHZvaWQ7XG4gIGJhbmtydXB0OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZU1ldHJpY3Moc2V0dGluZ3M6IFBsYXllclNldHRpbmdzKTogRWNvbm9teU1ldHJpY3Mge1xuICBjb25zdCBzdXAgPSBTVVBQTElFUlNbc2V0dGluZ3Muc3VwcGxpZXJdO1xuICBjb25zdCBzdGYgPSBTVEFGRl9MRVZFTFNbc2V0dGluZ3Muc3RhZmZdO1xuXG4gIGNvbnN0IGRhaWx5Rml4ZWRDb3N0ID0gQkFTRV9EQUlMWV9GSVhFRF9DT1NUICsgc3VwLmRhaWx5Rml4ZWRDb3N0ICsgc3RmLmRhaWx5Rml4ZWRDb3N0O1xuICBjb25zdCBjb2ZmZWVWYXJDb3N0ID0gc3VwLnZhckNvc3RQZXJDdXA7XG5cbiAgLy8gQm9vay1hbmQtYnJldyBidW5kbGUgYXR0YWNoIHJhdGUgcmVzcG9uZHMgc21vb3RobHkgdG8gYnVuZGxlIGFkZC1vbiBwcmljZVxuICBsZXQgYnVuZGxlQXR0YWNoUmF0ZSA9IDA7XG4gIGlmIChzZXR0aW5ncy5idW5kbGVFbmFibGVkKSB7XG4gICAgLy8gQXQgJDcuNTAgYWRkLW9uLCB+MzQlIG9mIHBhdHJvbnMgZ3JhYiBhIGJvb2stYW5kLWJyZXcgYnVuZGxlXG4gICAgYnVuZGxlQXR0YWNoUmF0ZSA9IE1hdGgubWF4KDAuMDgsIE1hdGgubWluKDAuNjIsIDAuNzIgLSBzZXR0aW5ncy5idW5kbGVQcmljZSAqIDAuMDUpKTtcbiAgfVxuXG4gIGNvbnN0IGVmZmVjdGl2ZVJldlBlck9yZGVyID0gc2V0dGluZ3MuY29mZmVlUHJpY2UgKyBidW5kbGVBdHRhY2hSYXRlICogc2V0dGluZ3MuYnVuZGxlUHJpY2U7XG4gIGNvbnN0IGVmZmVjdGl2ZVZhclBlck9yZGVyID0gY29mZmVlVmFyQ29zdCArIGJ1bmRsZUF0dGFjaFJhdGUgKiBCT09LX1dIT0xFU0FMRV9DT1NUO1xuICBjb25zdCBjb250cmlidXRpb25NYXJnaW4gPSBlZmZlY3RpdmVSZXZQZXJPcmRlciAtIGVmZmVjdGl2ZVZhclBlck9yZGVyO1xuICBjb25zdCBjb2ZmZWVVbml0TWFyZ2luID0gc2V0dGluZ3MuY29mZmVlUHJpY2UgLSBjb2ZmZWVWYXJDb3N0O1xuXG4gIC8vIFVuZGVycHJpY2luZyB0cmFwIG9jY3VycyB3aGVuIG92ZXJhbGwgY29udHJpYnV0aW9uIG1hcmdpbiA8PSAwIE9SIGNvcmUgY29mZmVlIGlzIHByaWNlZCBiZWxvdyBpdHMgdmFyaWFibGUgY29zdFxuICBjb25zdCBpc1VuZGVycHJpY2luZ1RyYXAgPSBjb250cmlidXRpb25NYXJnaW4gPD0gMC4wMDEgfHwgY29mZmVlVW5pdE1hcmdpbiA8IC0wLjAwMTtcblxuICBjb25zdCBicmVha0V2ZW5Vbml0cyA9IGNvbnRyaWJ1dGlvbk1hcmdpbiA+IDAuMDAxID8gZGFpbHlGaXhlZENvc3QgLyBjb250cmlidXRpb25NYXJnaW4gOiBudWxsO1xuXG4gIC8vIFByaWNlLWVsYXN0aWMgbmVpZ2hib3Job29kIGRlbWFuZCBjdXJ2ZTpcbiAgLy8gQ2hlYXAgY29mZmVlICgkMS41MCkgZHJhd3MgaHVnZSBjcm93ZHMgKH4xMTIvZGF5KSwgbWlkICgkNC41MCkgZHJhd3MgfjY0L2RheSwgcHJpY2V5ICgkOC4wMCkgZHJhd3MgfjE2L2RheS5cbiAgY29uc3QgYmFzZURlbWFuZCA9IE1hdGgubWF4KDgsIE1hdGgucm91bmQoMTM2IC0gc2V0dGluZ3MuY29mZmVlUHJpY2UgKiAxNikpO1xuICBjb25zdCBidW5kbGVCb29zdCA9IHNldHRpbmdzLmJ1bmRsZUVuYWJsZWQgPyBNYXRoLnJvdW5kKDYgKiBidW5kbGVBdHRhY2hSYXRlKSA6IDA7XG4gIGNvbnN0IGV4cGVjdGVkRGFpbHlEZW1hbmQgPSBNYXRoLm1pbigxMjUsIGJhc2VEZW1hbmQgKyBidW5kbGVCb29zdCk7XG5cbiAgY29uc3QgZGFpbHlDYXBhY2l0eSA9IHN0Zi5kYWlseUNhcGFjaXR5O1xuICBjb25zdCBwcm9qZWN0ZWREYWlseVNhbGVzID0gTWF0aC5taW4oZXhwZWN0ZWREYWlseURlbWFuZCwgZGFpbHlDYXBhY2l0eSk7XG4gIGNvbnN0IHByb2plY3RlZERhaWx5UHJvZml0ID0gcHJvamVjdGVkRGFpbHlTYWxlcyAqIGNvbnRyaWJ1dGlvbk1hcmdpbiAtIGRhaWx5Rml4ZWRDb3N0O1xuXG4gIHJldHVybiB7XG4gICAgZGFpbHlGaXhlZENvc3QsXG4gICAgY29mZmVlVmFyQ29zdCxcbiAgICBidW5kbGVBdHRhY2hSYXRlLFxuICAgIGVmZmVjdGl2ZVJldlBlck9yZGVyLFxuICAgIGVmZmVjdGl2ZVZhclBlck9yZGVyLFxuICAgIGNvbnRyaWJ1dGlvbk1hcmdpbixcbiAgICBjb2ZmZWVVbml0TWFyZ2luLFxuICAgIGlzVW5kZXJwcmljaW5nVHJhcCxcbiAgICBicmVha0V2ZW5Vbml0cyxcbiAgICBleHBlY3RlZERhaWx5RGVtYW5kLFxuICAgIGRhaWx5Q2FwYWNpdHksXG4gICAgcHJvamVjdGVkRGFpbHlTYWxlcyxcbiAgICBwcm9qZWN0ZWREYWlseVByb2ZpdCxcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIEVjb25vbXlFbmdpbmUgZXh0ZW5kcyBFdmVudEVtaXR0ZXI8RWNvbm9teUV2ZW50cz4ge1xuICBwdWJsaWMgc3RhdGU6IENhZmVTdGF0ZTtcbiAgcHJpdmF0ZSBzYWxlQWNjdW11bGF0b3IgPSAwO1xuICBwcml2YXRlIHR1cm5lZEF3YXlBY2N1bXVsYXRvciA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVGcmVzaFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlRnJlc2hTdGF0ZSgpOiBDYWZlU3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBtb250aDogMSxcbiAgICAgIGRheTogMSxcbiAgICAgIGRheUVsYXBzZWQ6IDAsXG4gICAgICBzcGVlZDogMSxcbiAgICAgIGNhc2g6IFNUQVJUSU5HX0NBU0gsXG4gICAgICBtb250aFByb2ZpdDogMCxcbiAgICAgIHRvZGF5Q3VwczogMCxcbiAgICAgIHRvZGF5QnVuZGxlczogMCxcbiAgICAgIHRvZGF5UmV2ZW51ZTogMCxcbiAgICAgIHRvZGF5VmFyQ29zdDogMCxcbiAgICAgIHRvZGF5Rml4ZWRBcHBsaWVkOiBmYWxzZSxcbiAgICAgIHRvdGFsQ3Vwc01vbnRoOiAwLFxuICAgICAgdG90YWxCdW5kbGVzTW9udGg6IDAsXG4gICAgICBicmVha0V2ZW5EYXlzTW9udGg6IDAsXG4gICAgICBxdWV1ZU92ZXJmbG93aW5nOiBmYWxzZSxcbiAgICAgIGJhbmtydXB0OiBmYWxzZSxcbiAgICAgIHNldHRpbmdzOiB7XG4gICAgICAgIGNvZmZlZVByaWNlOiA0LjUwLFxuICAgICAgICBidW5kbGVFbmFibGVkOiBmYWxzZSxcbiAgICAgICAgYnVuZGxlUHJpY2U6IDcuNTAsXG4gICAgICAgIHN1cHBsaWVyOiAncmV0YWlsJyxcbiAgICAgICAgc3RhZmY6ICdzb2xvJyxcbiAgICAgIH0sXG4gICAgICBicmVha2Rvd246IHtcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgbmV4dEJyZWFrZG93bkRheTogNCwgLy8gR3VhcmFudGVlZCBlbmNvdW50ZXIgZWFybHkgaW4gTW9udGggMVxuICAgICAgICB0b3RhbFJlcGFpcnNQYWlkOiAwLFxuICAgICAgICByZXBhaXJDb3VudDogMCxcbiAgICAgIH0sXG4gICAgICBsYXN0RGF5U3VtbWFyeTogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldE1ldHJpY3MoKTogRWNvbm9teU1ldHJpY3Mge1xuICAgIHJldHVybiBjb21wdXRlTWV0cmljcyh0aGlzLnN0YXRlLnNldHRpbmdzKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlRnJlc2hTdGF0ZSgpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2FsZUFjY3VtdWxhdG9yID0gMDtcbiAgICB0aGlzLnR1cm5lZEF3YXlBY2N1bXVsYXRvciA9IDA7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBjb250aW51ZU5leHRNb250aCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBzLm1vbnRoICs9IDE7XG4gICAgcy5kYXkgPSAxO1xuICAgIHMuZGF5RWxhcHNlZCA9IDA7XG4gICAgcy5tb250aFByb2ZpdCA9IDA7XG4gICAgcy50b2RheUN1cHMgPSAwO1xuICAgIHMudG9kYXlCdW5kbGVzID0gMDtcbiAgICBzLnRvZGF5UmV2ZW51ZSA9IDA7XG4gICAgcy50b2RheVZhckNvc3QgPSAwO1xuICAgIHMudG9kYXlGaXhlZEFwcGxpZWQgPSBmYWxzZTtcbiAgICBzLnRvdGFsQ3Vwc01vbnRoID0gMDtcbiAgICBzLnRvdGFsQnVuZGxlc01vbnRoID0gMDtcbiAgICBzLmJyZWFrRXZlbkRheXNNb250aCA9IDA7XG4gICAgcy5iYW5rcnVwdCA9IGZhbHNlO1xuICAgIHMuYnJlYWtkb3duLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHMuYnJlYWtkb3duLm5leHRCcmVha2Rvd25EYXkgPSA1O1xuICAgIHRoaXMuc2FsZUFjY3VtdWxhdG9yID0gMDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHNldFNwZWVkKHNwZWVkOiAwIHwgMSB8IDIgfCA0KTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zcGVlZCA9IHNwZWVkO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0Q29mZmVlUHJpY2UocHJpY2U6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2V0dGluZ3MuY29mZmVlUHJpY2UgPSBNYXRoLm1heCgxLjAsIE1hdGgubWluKDkuMCwgTWF0aC5yb3VuZChwcmljZSAqIDQpIC8gNCkpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0QnVuZGxlRW5hYmxlZChlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zZXR0aW5ncy5idW5kbGVFbmFibGVkID0gZW5hYmxlZDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHNldEJ1bmRsZVByaWNlKHByaWNlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNldHRpbmdzLmJ1bmRsZVByaWNlID0gTWF0aC5tYXgoMi41LCBNYXRoLm1pbigxMi4wLCBNYXRoLnJvdW5kKHByaWNlICogMikgLyAyKSk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTdXBwbGllcih0aWVyOiBTdXBwbGllclRpZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNldHRpbmdzLnN1cHBsaWVyID0gdGllcjtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHNldFN0YWZmKHN0YWZmOiBTdGFmZkxldmVsKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zZXR0aW5ncy5zdGFmZiA9IHN0YWZmO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckJyZWFrZG93bigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5icmVha2Rvd24uYWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5icmVha2Rvd24uYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLmVtaXQoJ2JyZWFrZG93blN0YXJ0ZWQnKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHJlcGFpck1hY2hpbmUoZnVsbE92ZXJoYXVsOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmJyZWFrZG93bi5hY3RpdmUpIHJldHVybjtcbiAgICBjb25zdCBjb3N0ID0gZnVsbE92ZXJoYXVsID8gMjgwIDogMTgwO1xuICAgIHRoaXMuc3RhdGUuY2FzaCAtPSBjb3N0O1xuICAgIHRoaXMuc3RhdGUubW9udGhQcm9maXQgLT0gY29zdDtcbiAgICB0aGlzLnN0YXRlLmJyZWFrZG93bi5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLmJyZWFrZG93bi50b3RhbFJlcGFpcnNQYWlkICs9IGNvc3Q7XG4gICAgdGhpcy5zdGF0ZS5icmVha2Rvd24ucmVwYWlyQ291bnQgKz0gMTtcbiAgICAvLyBGdWxsIG92ZXJoYXVsIGRlbGF5cyBuZXh0IGJyZWFrZG93biBsb25nZXIgdGhhbiBxdWljayBwYXRjaFxuICAgIGNvbnN0IGRheXNVbnRpbE5leHQgPSBmdWxsT3ZlcmhhdWwgPyAxMCArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDQpIDogNSArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDMpO1xuICAgIHRoaXMuc3RhdGUuYnJlYWtkb3duLm5leHRCcmVha2Rvd25EYXkgPSB0aGlzLnN0YXRlLmRheSArIGRheXNVbnRpbE5leHQ7XG4gICAgdGhpcy5lbWl0KCdicmVha2Rvd25SZXBhaXJlZCcsIGNvc3QpO1xuICAgIHRoaXMuY2hlY2tCYW5rcnVwdGN5KCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuc2NyZWVuICE9PSAncGxheWluZycgfHwgcy5zcGVlZCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2NhbGVkRHQgPSBkdFNlY29uZHMgKiBzLnNwZWVkO1xuICAgIGNvbnN0IG1ldHJpY3MgPSB0aGlzLmdldE1ldHJpY3MoKTtcblxuICAgIC8vIERlZHVjdCBkYWlseSBmaXhlZCBjb3N0IHNtb290aGx5IG92ZXIgdGhlIGRheT8gQmV0dGVyOiBzaG93IHRvZGF5J3MgbGl2ZSBuZXQgPSB0b2RheVJldmVudWUgLSB0b2RheVZhckNvc3QgLSBkYWlseUZpeGVkQ29zdFxuICAgIC8vIGFuZCBzZXR0bGUgY2FzaCBjb250aW51b3VzbHkgb24gZWFjaCBzYWxlICsgZGFpbHkgZml4ZWQgY29zdCBhdCBkYXkgc3RhcnQvZW5kIHNvIGNhc2ggZmVlbHMgcmVzcG9uc2l2ZS5cbiAgICBjb25zdCBwcmV2RWxhcHNlZCA9IHMuZGF5RWxhcHNlZDtcbiAgICBzLmRheUVsYXBzZWQgKz0gc2NhbGVkRHQ7XG5cbiAgICAvLyBUcmlnZ2VyIHNjaGVkdWxlZCBlcXVpcG1lbnQgYnJlYWtkb3duIG1pZC1kYXlcbiAgICBpZiAoIXMuYnJlYWtkb3duLmFjdGl2ZSAmJiBzLmRheSA+PSBzLmJyZWFrZG93bi5uZXh0QnJlYWtkb3duRGF5ICYmIHByZXZFbGFwc2VkIDwgREFZX0RVUkFUSU9OX1NFQ09ORFMgKiAwLjM1ICYmIHMuZGF5RWxhcHNlZCA+PSBEQVlfRFVSQVRJT05fU0VDT05EUyAqIDAuMzUpIHtcbiAgICAgIHRoaXMudHJpZ2dlckJyZWFrZG93bigpO1xuICAgIH1cblxuICAgIC8vIFF1ZXVlIG92ZXJmbG93IGluZGljYXRvclxuICAgIHMucXVldWVPdmVyZmxvd2luZyA9IG1ldHJpY3MuZXhwZWN0ZWREYWlseURlbWFuZCA+IG1ldHJpY3MuZGFpbHlDYXBhY2l0eSArIDQgJiYgIXMuYnJlYWtkb3duLmFjdGl2ZTtcblxuICAgIC8vIEdlbmVyYXRlIGN1c3RvbWVyIHNhbGVzIGR1cmluZyB0aGUgZGF5XG4gICAgY29uc3QgZGVtYW5kUGVyU2VjID0gbWV0cmljcy5leHBlY3RlZERhaWx5RGVtYW5kIC8gREFZX0RVUkFUSU9OX1NFQ09ORFM7XG4gICAgY29uc3QgY2FwUGVyU2VjID0gbWV0cmljcy5kYWlseUNhcGFjaXR5IC8gREFZX0RVUkFUSU9OX1NFQ09ORFM7XG5cbiAgICBpZiAocy5icmVha2Rvd24uYWN0aXZlKSB7XG4gICAgICAvLyBSZXZlbnVlIHRlbXBvcmFyaWx5IGhhbHRzIHdoaWxlIGJyb2tlbjsgcGF0cm9ucyBhcnJpdmUgYW5kIGxlYXZlIGRpc2FwcG9pbnRlZFxuICAgICAgdGhpcy50dXJuZWRBd2F5QWNjdW11bGF0b3IgKz0gZGVtYW5kUGVyU2VjICogc2NhbGVkRHQgKiAwLjQ1O1xuICAgICAgd2hpbGUgKHRoaXMudHVybmVkQXdheUFjY3VtdWxhdG9yID49IDEpIHtcbiAgICAgICAgdGhpcy50dXJuZWRBd2F5QWNjdW11bGF0b3IgLT0gMTtcbiAgICAgICAgdGhpcy5lbWl0KCdjdXN0b21lclR1cm5lZEF3YXknLCAnYnJva2VuJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGVmZmVjdGl2ZVJhdGUgPSBNYXRoLm1pbihkZW1hbmRQZXJTZWMsIGNhcFBlclNlYyk7XG4gICAgICB0aGlzLnNhbGVBY2N1bXVsYXRvciArPSBlZmZlY3RpdmVSYXRlICogc2NhbGVkRHQ7XG5cbiAgICAgIHdoaWxlICh0aGlzLnNhbGVBY2N1bXVsYXRvciA+PSAxICYmIHMudG9kYXlDdXBzIDwgbWV0cmljcy5kYWlseUNhcGFjaXR5KSB7XG4gICAgICAgIHRoaXMuc2FsZUFjY3VtdWxhdG9yIC09IDE7XG4gICAgICAgIGNvbnN0IGlzQnVuZGxlID0gcy5zZXR0aW5ncy5idW5kbGVFbmFibGVkICYmIE1hdGgucmFuZG9tKCkgPCBtZXRyaWNzLmJ1bmRsZUF0dGFjaFJhdGU7XG4gICAgICAgIGNvbnN0IHJldmVudWUgPSBzLnNldHRpbmdzLmNvZmZlZVByaWNlICsgKGlzQnVuZGxlID8gcy5zZXR0aW5ncy5idW5kbGVQcmljZSA6IDApO1xuICAgICAgICBjb25zdCB2YXJDb3N0ID0gbWV0cmljcy5jb2ZmZWVWYXJDb3N0ICsgKGlzQnVuZGxlID8gQk9PS19XSE9MRVNBTEVfQ09TVCA6IDApO1xuICAgICAgICBjb25zdCB1bml0TWFyZ2luID0gcmV2ZW51ZSAtIHZhckNvc3Q7XG5cbiAgICAgICAgcy50b2RheUN1cHMgKz0gMTtcbiAgICAgICAgaWYgKGlzQnVuZGxlKSBzLnRvZGF5QnVuZGxlcyArPSAxO1xuICAgICAgICBzLnRvZGF5UmV2ZW51ZSArPSByZXZlbnVlO1xuICAgICAgICBzLnRvZGF5VmFyQ29zdCArPSB2YXJDb3N0O1xuICAgICAgICBzLmNhc2ggKz0gdW5pdE1hcmdpbjtcblxuICAgICAgICB0aGlzLmVtaXQoJ3NhbGUnLCB7IGlzQnVuZGxlLCByZXZlbnVlLCB2YXJDb3N0LCB1bml0TWFyZ2luIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIGVuZCBvZiBkYXlcbiAgICBpZiAocy5kYXlFbGFwc2VkID49IERBWV9EVVJBVElPTl9TRUNPTkRTKSB7XG4gICAgICB0aGlzLmZpbmlzaERheShtZXRyaWNzKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hEYXkobWV0cmljczogRWNvbm9teU1ldHJpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBmaXhlZENvc3QgPSBtZXRyaWNzLmRhaWx5Rml4ZWRDb3N0O1xuICAgIC8vIERlZHVjdCBkYWlseSBmaXhlZCBjb3N0IGF0IGRheSBjbG9zZVxuICAgIHMuY2FzaCAtPSBmaXhlZENvc3Q7XG5cbiAgICBjb25zdCB0b3RhbENvc3QgPSBmaXhlZENvc3QgKyBzLnRvZGF5VmFyQ29zdDtcbiAgICBjb25zdCBkYXlQcm9maXQgPSBzLnRvZGF5UmV2ZW51ZSAtIHRvdGFsQ29zdDtcbiAgICBjb25zdCBoaXRCcmVha0V2ZW4gPSBkYXlQcm9maXQgPj0gMCAmJiBzLnRvZGF5Q3VwcyA+IDA7XG5cbiAgICBzLm1vbnRoUHJvZml0ICs9IGRheVByb2ZpdDtcbiAgICBzLnRvdGFsQ3Vwc01vbnRoICs9IHMudG9kYXlDdXBzO1xuICAgIHMudG90YWxCdW5kbGVzTW9udGggKz0gcy50b2RheUJ1bmRsZXM7XG4gICAgaWYgKGhpdEJyZWFrRXZlbikgcy5icmVha0V2ZW5EYXlzTW9udGggKz0gMTtcblxuICAgIGNvbnN0IHN1bW1hcnk6IERheVN1bW1hcnkgPSB7XG4gICAgICBkYXk6IHMuZGF5LFxuICAgICAgY3Vwc1NvbGQ6IHMudG9kYXlDdXBzLFxuICAgICAgYnVuZGxlc1NvbGQ6IHMudG9kYXlCdW5kbGVzLFxuICAgICAgcmV2ZW51ZTogcy50b2RheVJldmVudWUsXG4gICAgICB0b3RhbENvc3QsXG4gICAgICBwcm9maXQ6IGRheVByb2ZpdCxcbiAgICAgIGhpdEJyZWFrRXZlbixcbiAgICB9O1xuICAgIHMubGFzdERheVN1bW1hcnkgPSBzdW1tYXJ5O1xuICAgIHRoaXMuZW1pdCgnZGF5RW5kZWQnLCBzdW1tYXJ5KTtcblxuICAgIC8vIFJlc2V0IGRhaWx5IGNvdW50ZXJzXG4gICAgcy5kYXlFbGFwc2VkID0gMDtcbiAgICBzLnRvZGF5Q3VwcyA9IDA7XG4gICAgcy50b2RheUJ1bmRsZXMgPSAwO1xuICAgIHMudG9kYXlSZXZlbnVlID0gMDtcbiAgICBzLnRvZGF5VmFyQ29zdCA9IDA7XG4gICAgdGhpcy5zYWxlQWNjdW11bGF0b3IgPSAwO1xuXG4gICAgaWYgKHRoaXMuY2hlY2tCYW5rcnVwdGN5KCkpIHJldHVybjtcblxuICAgIGlmIChzLmRheSA+PSBEQVlTX1BFUl9NT05USCkge1xuICAgICAgcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgY29uc3Qgd29uID0gcy5tb250aFByb2ZpdCA+PSBNT05USExZX1BST0ZJVF9HT0FMO1xuICAgICAgdGhpcy5lbWl0KCdtb250aEVuZGVkJywgd29uKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcy5kYXkgKz0gMTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrQmFua3J1cHRjeSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5jYXNoIDw9IE9WRVJEUkFGVF9MSU1JVCkge1xuICAgICAgdGhpcy5zdGF0ZS5iYW5rcnVwdCA9IHRydWU7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmVtaXQoJ2JhbmtydXB0Jyk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHVibGljIGdldFRvZGF5TGl2ZVByb2ZpdCgpOiBudW1iZXIge1xuICAgIGNvbnN0IG1ldHJpY3MgPSB0aGlzLmdldE1ldHJpY3MoKTtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS50b2RheVJldmVudWUgLSB0aGlzLnN0YXRlLnRvZGF5VmFyQ29zdCAtIG1ldHJpY3MuZGFpbHlGaXhlZENvc3Q7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDYWZlQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBFY29ub215RW5naW5lIH0gZnJvbSAnLi4vZWNvbm9teSc7XG5pbXBvcnQgeyBTVEFGRl9MRVZFTFMsIFNhbGVFdmVudCB9IGZyb20gJy4uL3R5cGVzJztcblxudHlwZSBDdXN0b21lclR5cGUgPSAncmVhZGVyJyB8ICdjb21tdXRlcicgfCAnc3R1ZGVudCc7XG50eXBlIFBhdHJvblN0YXRlID0gJ2VudGVyaW5nJyB8ICdicm93c2luZycgfCAncXVldWluZycgfCAnc2VhdGVkJyB8ICdsZWF2aW5nJztcblxuaW50ZXJmYWNlIEFuaW1NZXRhIHtcbiAgb3JpZ2luOiBbbnVtYmVyLCBudW1iZXJdO1xuICBjeWNsZVNlY29uZHM/OiBudW1iZXI7XG4gIHN0cmlkZUhlaWdodHM/OiBudW1iZXI7XG4gIGZyYW1lSGVpZ2h0PzogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGF0cm9uIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBraW5kOiBDdXN0b21lclR5cGU7XG4gIHN0YXRlOiBQYXRyb25TdGF0ZTtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHRpbWVyOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHNlYXRJbmRleDogbnVtYmVyO1xuICBjdXJyZW50QW5pbTogc3RyaW5nO1xufVxuXG5jb25zdCBXT1JMRF9XID0gMjA0ODtcbmNvbnN0IFdPUkxEX0ggPSAxMDI0O1xuXG4vLyBLZXkgaXNvbWV0cmljIGNvb3JkaW5hdGVzIGluIDIwNDh4MTAyNCBjYWZlX3Jvb20gc3BhY2VcbmNvbnN0IERPT1JfUE9TID0geyB4OiAyNTUsIHk6IDcxNSB9O1xuY29uc3QgQ09VTlRFUl9QT1MgPSB7IHg6IDExODUsIHk6IDU1NSB9O1xuY29uc3QgQkFSSVNUQV8xX1BPUyA9IHsgeDogMTI4MCwgeTogNTA1IH07XG5jb25zdCBCQVJJU1RBXzJfUE9TID0geyB4OiAxMTEwLCB5OiA0NDAgfTtcbmNvbnN0IEJST1dTRV9TUE9UUyA9IFtcbiAgeyB4OiA1NDUsIHk6IDUyNSB9LFxuICB7IHg6IDc2MCwgeTogNDEwIH0sXG4gIHsgeDogOTY1LCB5OiAzNDUgfSxcbl07XG5jb25zdCBRVUVVRV9TUE9UUyA9IFtcbiAgeyB4OiAxMDM1LCB5OiA2MzUgfSxcbiAgeyB4OiA5NjAsIHk6IDY3NSB9LFxuICB7IHg6IDg5MCwgeTogNzE1IH0sXG5dO1xuY29uc3QgVEFCTEVfU1BPVFMgPSBbXG4gIHsgeDogNjQ1LCB5OiA2MTUsIHNlYXRYOiA1OTAsIHNlYXRZOiA2MTIgfSxcbiAgeyB4OiA4NDAsIHk6IDc0NSwgc2VhdFg6IDc4NSwgc2VhdFk6IDc0MiB9LFxuICB7IHg6IDExMjUsIHk6IDgwNSwgc2VhdFg6IDEwNzAsIHNlYXRZOiA4MDIgfSxcbiAgeyB4OiA4NDUsIHk6IDUyNSwgc2VhdFg6IDc5MCwgc2VhdFk6IDUyMiB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIENhZmVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgZWNvbm9teSE6IEVjb25vbXlFbmdpbmU7XG4gIHByaXZhdGUgYXVkaW8hOiBDYWZlQXVkaW87XG4gIHByaXZhdGUgdWlHcmFwaFRpY2shOiAoZHQ6IG51bWJlcikgPT4gdm9pZDtcblxuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlc3ByZXNzb0NvdW50ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGJhcmlzdGExITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBiYXJpc3RhMiE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgYnJva2VuSGludCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHBhdHJvbnM6IFBhdHJvbltdID0gW107XG4gIHByaXZhdGUgc2VhdE9jY3VwaWVkOiBib29sZWFuW10gPSBbZmFsc2UsIGZhbHNlLCBmYWxzZSwgZmFsc2VdO1xuICBwcml2YXRlIGFuaW1NZXRhOiBSZWNvcmQ8c3RyaW5nLCBBbmltTWV0YT4gPSB7fTtcbiAgcHJpdmF0ZSBoYXNQYWNrQW5pbTogUmVjb3JkPHN0cmluZywgYm9vbGVhbj4gPSB7fTtcblxuICBwcml2YXRlIHN0ZWFtVGltZXIgPSAwO1xuICBwcml2YXRlIHNtb2tlVGltZXIgPSAwO1xuICBwcml2YXRlIHBhdHJvblNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdDYWZlU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kU3lzdGVtcyhlY29ub215OiBFY29ub215RW5naW5lLCBhdWRpbzogQ2FmZUF1ZGlvLCB1aUdyYXBoVGljazogKGR0OiBudW1iZXIpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmVjb25vbXkgPSBlY29ub215O1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLnVpR3JhcGhUaWNrID0gdWlHcmFwaFRpY2s7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NhZmVfcm9vbScsICdhc3NldHMvYmFja2dyb3VuZHMvY2FmZV9yb29tLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnZXNwcmVzc29fY291bnRlcicsICdhc3NldHMvc3ByaXRlcy9lc3ByZXNzb19jb3VudGVyXzJ4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9va3NoZWxmJywgJ2Fzc2V0cy9zcHJpdGVzL2Jvb2tzaGVsZi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NhZmVfdGFibGUnLCAnYXNzZXRzL3Nwcml0ZXMvY2FmZV90YWJsZS5wbmcnKTtcblxuICAgIC8vIFN0YXRpYyBmYWxsYmFjayBzcHJpdGVzXG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYXJpc3RhX3N0YXRpYycsICdhc3NldHMvYmFyaXN0YV9pZGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVhZGVyX3N0YXRpYycsICdhc3NldHMvcmVhZGVyX2lkbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb21tdXRlcl9zdGF0aWMnLCAnYXNzZXRzL2NvbW11dGVyX2lkbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdHVkZW50X3N0YXRpYycsICdhc3NldHMvc3R1ZGVudF9pZGxlLnBuZycpO1xuXG4gICAgLy8gTG9hZCBhbmltYXRlZCBmcmFtZSBwYWNrcyAoZWFjaCBwYWNrLmpzb24gcmVnaXN0ZXJzIGZyYW1lcyArIGFuaW1hdGlvbi5qc29uKVxuICAgIGNvbnN0IGFuaW1OYW1lcyA9IFtcbiAgICAgICdiYXJpc3RhX2lkbGUnLFxuICAgICAgJ2JhcmlzdGFfc2VydmUnLFxuICAgICAgJ3JlYWRlcl9pZGxlJyxcbiAgICAgICdyZWFkZXJfd2FsaycsXG4gICAgICAnY29tbXV0ZXJfaWRsZScsXG4gICAgICAnY29tbXV0ZXJfd2FsaycsXG4gICAgICAnc3R1ZGVudF9pZGxlJyxcbiAgICAgICdzdHVkZW50X3dhbGsnLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBhbmltIG9mIGFuaW1OYW1lcykge1xuICAgICAgdGhpcy5sb2FkLnBhY2soYCR7YW5pbX1fcGFja2AsIGBhc3NldHMvJHthbmltfS9wYWNrLmpzb25gKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmVSZWFkeSA9IGZhbHNlO1xuICAgIHRoaXMucGF0cm9ucyA9IFtdO1xuICAgIHRoaXMuc2VhdE9jY3VwaWVkID0gVEFCTEVfU1BPVFMubWFwKCgpID0+IGZhbHNlKTtcbiAgICB0aGlzLnN0ZWFtVGltZXIgPSAwO1xuICAgIHRoaXMuc21va2VUaW1lciA9IDA7XG4gICAgdGhpcy5wYXRyb25TcGF3blRpbWVyID0gMDtcblxuICAgIHRoaXMucGFyc2VBbmltYXRpb25NZXRhKCk7XG4gICAgdGhpcy5jcmVhdGVQYXJ0aWNsZVRleHR1cmVzKCk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNhZmUgcm9vbVxuICAgIGNvbnN0IHJvb20gPSB0aGlzLmFkZC5pbWFnZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsICdjYWZlX3Jvb20nKTtcbiAgICByb29tLnNldERlcHRoKDApO1xuXG4gICAgLy8gQ296eSBiaXN0cm8gY2FmZSB0YWJsZXMgYXJyYW5nZWQgYWNyb3NzIHRoZSBzdW5saXQgaGFyZHdvb2QgZmxvb3JcbiAgICBmb3IgKGNvbnN0IHQgb2YgVEFCTEVfU1BPVFMpIHtcbiAgICAgIGNvbnN0IHRibCA9IHRoaXMuYWRkLmltYWdlKHQueCwgdC55LCAnY2FmZV90YWJsZScpO1xuICAgICAgdGJsLnNldE9yaWdpbigwLjUsIDAuODIpO1xuICAgICAgdGJsLnNldFNjYWxlKDAuNjQpO1xuICAgICAgdGJsLnNldERlcHRoKHQueSk7XG4gICAgfVxuXG4gICAgLy8gSW50ZXJhY3RpdmUgRXNwcmVzc28gQ291bnRlciAoRnJhbWUgMCA9IHdvcmtpbmcsIEZyYW1lIDEgPSBicm9rZW4pXG4gICAgdGhpcy5lc3ByZXNzb0NvdW50ZXIgPSB0aGlzLmFkZC5zcHJpdGUoQ09VTlRFUl9QT1MueCwgQ09VTlRFUl9QT1MueSwgJ2VzcHJlc3NvX2NvdW50ZXInLCAwKTtcbiAgICB0aGlzLmVzcHJlc3NvQ291bnRlci5zZXRPcmlnaW4oMC41LCAwLjc4KTtcbiAgICB0aGlzLmVzcHJlc3NvQ291bnRlci5zZXRTY2FsZSgwLjc2KTtcbiAgICB0aGlzLmVzcHJlc3NvQ291bnRlci5zZXREZXB0aChDT1VOVEVSX1BPUy55ICsgOCk7XG4gICAgdGhpcy5lc3ByZXNzb0NvdW50ZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuZXNwcmVzc29Db3VudGVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmVjb25vbXk/LnN0YXRlLmJyZWFrZG93bi5hY3RpdmUpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgYmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyZWFrZG93bi1iYW5uZXInKTtcbiAgICAgICAgYmFubmVyPy5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICduZWFyZXN0JyB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEZsb2F0aW5nIFwiT1VUIE9GIE9SREVSXCIgdGFwIHByb21wdCBhYm92ZSBtYWNoaW5lIHdoZW4gYnJva2VuXG4gICAgdGhpcy5icm9rZW5IaW50ID0gdGhpcy5hZGQudGV4dChDT1VOVEVSX1BPUy54LCBDT1VOVEVSX1BPUy55IC0gMTU1LCAnXHUyNkEwIEJST0tFTiBcdTIwMTQgUkVQQUlSIScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzI0cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2M0M2MzNScsXG4gICAgICBwYWRkaW5nOiB7IHg6IDEyLCB5OiA2IH0sXG4gICAgfSk7XG4gICAgdGhpcy5icm9rZW5IaW50LnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5icm9rZW5IaW50LnNldERlcHRoKDIwMDApO1xuICAgIHRoaXMuYnJva2VuSGludC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIEJhcmlzdGFzIGJlaGluZCB0aGUgY291bnRlclxuICAgIHRoaXMuYmFyaXN0YTEgPSB0aGlzLmNyZWF0ZUNoYXJTcHJpdGUoQkFSSVNUQV8xX1BPUy54LCBCQVJJU1RBXzFfUE9TLnksICdiYXJpc3RhX2lkbGUnLCAnYmFyaXN0YV9zdGF0aWMnKTtcbiAgICB0aGlzLmJhcmlzdGExLnNldERlcHRoKEJBUklTVEFfMV9QT1MueSk7XG5cbiAgICB0aGlzLmJhcmlzdGEyID0gdGhpcy5jcmVhdGVDaGFyU3ByaXRlKEJBUklTVEFfMl9QT1MueCwgQkFSSVNUQV8yX1BPUy55LCAnYmFyaXN0YV9pZGxlJywgJ2JhcmlzdGFfc3RhdGljJyk7XG4gICAgdGhpcy5iYXJpc3RhMi5zZXREZXB0aChCQVJJU1RBXzJfUE9TLnkpO1xuICAgIHRoaXMuYmFyaXN0YTIuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBTZWVkIDMgbGl2ZWx5IHBhdHJvbnMgc28gdGhlIHRpdGxlIHNjcmVlbiAmIG9wZW5pbmcgbW9tZW50IGZlZWwgd2FybSBhbmQgYWxpdmUgaW1tZWRpYXRlbHlcbiAgICB0aGlzLnNwYXduUGF0cm9uKCdyZWFkZXInLCAwKTtcbiAgICB0aGlzLnNwYXduUGF0cm9uKCdzdHVkZW50JywgMSk7XG4gICAgdGhpcy5zcGF3blBhdHJvbignY29tbXV0ZXInLCAtMSk7XG5cbiAgICAvLyBCaW5kIGVjb25vbXkgdmlzdWFsL2F1ZGlvIGhvb2tzXG4gICAgdGhpcy5iaW5kRWNvbm9teUV2ZW50cygpO1xuICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG5cbiAgICAvLyBSZXNwb25zaXZlIGNhbWVyYSBmcmFtaW5nXG4gICAgdGhpcy51cGRhdGVDYW1lcmFMYXlvdXQoKTtcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lUmVhZHkgPSBmYWxzZTtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwYXJzZUFuaW1hdGlvbk1ldGEoKTogdm9pZCB7XG4gICAgY29uc3QgYW5pbU5hbWVzID0gW1xuICAgICAgJ2JhcmlzdGFfaWRsZScsXG4gICAgICAnYmFyaXN0YV9zZXJ2ZScsXG4gICAgICAncmVhZGVyX2lkbGUnLFxuICAgICAgJ3JlYWRlcl93YWxrJyxcbiAgICAgICdjb21tdXRlcl9pZGxlJyxcbiAgICAgICdjb21tdXRlcl93YWxrJyxcbiAgICAgICdzdHVkZW50X2lkbGUnLFxuICAgICAgJ3N0dWRlbnRfd2FsaycsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IG5hbWUgb2YgYW5pbU5hbWVzKSB7XG4gICAgICBjb25zdCBleGlzdHMgPSB0aGlzLmFuaW1zLmV4aXN0cyhuYW1lKSAmJiB0aGlzLnRleHR1cmVzLmV4aXN0cyhgJHtuYW1lfV9fZjAwMGApO1xuICAgICAgdGhpcy5oYXNQYWNrQW5pbVtuYW1lXSA9IGV4aXN0cztcbiAgICAgIGNvbnN0IGpzb24gPSB0aGlzLmNhY2hlLmpzb24uZ2V0KGAke25hbWV9X19hbmltc2ApIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5kZWZpbmVkO1xuICAgICAgY29uc3Qgb3JpZ2luID0gQXJyYXkuaXNBcnJheShqc29uPy5vcmlnaW4pICYmIGpzb24ub3JpZ2luLmxlbmd0aCA9PT0gMlxuICAgICAgICA/IFtOdW1iZXIoanNvbi5vcmlnaW5bMF0pLCBOdW1iZXIoanNvbi5vcmlnaW5bMV0pXSBhcyBbbnVtYmVyLCBudW1iZXJdXG4gICAgICAgIDogWzAuNSwgMC45Nl0gYXMgW251bWJlciwgbnVtYmVyXTtcbiAgICAgIGNvbnN0IHRleFNpemUgPSBBcnJheS5pc0FycmF5KGpzb24/LnRleHR1cmVTaXplKSA/IGpzb24udGV4dHVyZVNpemUgOiB1bmRlZmluZWQ7XG4gICAgICB0aGlzLmFuaW1NZXRhW25hbWVdID0ge1xuICAgICAgICBvcmlnaW4sXG4gICAgICAgIGN5Y2xlU2Vjb25kczogdHlwZW9mIGpzb24/LmN5Y2xlU2Vjb25kcyA9PT0gJ251bWJlcicgPyBqc29uLmN5Y2xlU2Vjb25kcyA6IHVuZGVmaW5lZCxcbiAgICAgICAgc3RyaWRlSGVpZ2h0czogdHlwZW9mIGpzb24/LnN0cmlkZUhlaWdodHMgPT09ICdudW1iZXInID8ganNvbi5zdHJpZGVIZWlnaHRzIDogdW5kZWZpbmVkLFxuICAgICAgICBmcmFtZUhlaWdodDogdGV4U2l6ZSAmJiB0eXBlb2YgdGV4U2l6ZVsxXSA9PT0gJ251bWJlcicgPyBOdW1iZXIodGV4U2l6ZVsxXSkgOiAxMTYsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQ2hhclNwcml0ZSh4OiBudW1iZXIsIHk6IG51bWJlciwgYW5pbU5hbWU6IHN0cmluZywgZmFsbGJhY2tLZXk6IHN0cmluZyk6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGUge1xuICAgIGNvbnN0IHVzZVBhY2sgPSB0aGlzLmhhc1BhY2tBbmltW2FuaW1OYW1lXTtcbiAgICBjb25zdCB0ZXhLZXkgPSB1c2VQYWNrID8gYCR7YW5pbU5hbWV9X19mMDAwYCA6IGZhbGxiYWNrS2V5O1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLnNwcml0ZSh4LCB5LCB0ZXhLZXkpO1xuICAgIGNvbnN0IG1ldGEgPSB0aGlzLmFuaW1NZXRhW2FuaW1OYW1lXTtcbiAgICAvLyBPdXIgMjA0OHgxMDI0IGlzb21ldHJpYyBjYWZlIHJvb20gdXNlcyB+MS40NXggd29ybGQgc2NhbGUgZm9yIGNoYXJhY3RlcnMgc28gdGhleSBtYXRjaCB0YWJsZXMvYm9va3NoZWx2ZXNcbiAgICBzcHJpdGUuc2V0U2NhbGUoMS40NSk7XG4gICAgaWYgKHVzZVBhY2sgJiYgbWV0YSkge1xuICAgICAgc3ByaXRlLnNldE9yaWdpbihtZXRhLm9yaWdpblswXSwgbWV0YS5vcmlnaW5bMV0pO1xuICAgICAgc3ByaXRlLnBsYXkoYW5pbU5hbWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzcHJpdGUuc2V0T3JpZ2luKDAuNSwgMC45Nik7XG4gICAgfVxuICAgIHJldHVybiBzcHJpdGU7XG4gIH1cblxuICBwcml2YXRlIHBsYXlDaGFyQW5pbShzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGUsIGFuaW1OYW1lOiBzdHJpbmcsIG1vdmVTcGVlZCA9IDApOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaGFzUGFja0FuaW1bYW5pbU5hbWVdKSByZXR1cm47XG4gICAgaWYgKHNwcml0ZS5hbmltcy5jdXJyZW50QW5pbT8ua2V5ICE9PSBhbmltTmFtZSkge1xuICAgICAgY29uc3QgbWV0YSA9IHRoaXMuYW5pbU1ldGFbYW5pbU5hbWVdO1xuICAgICAgaWYgKG1ldGEpIHNwcml0ZS5zZXRPcmlnaW4obWV0YS5vcmlnaW5bMF0sIG1ldGEub3JpZ2luWzFdKTtcbiAgICAgIHNwcml0ZS5wbGF5KGFuaW1OYW1lKTtcbiAgICB9XG4gICAgLy8gU3luYyBnYWl0IHRpbWVTY2FsZSBpZiB3YWxraW5nXG4gICAgY29uc3QgbWV0YSA9IHRoaXMuYW5pbU1ldGFbYW5pbU5hbWVdO1xuICAgIGlmIChtb3ZlU3BlZWQgPiAwICYmIG1ldGE/LmN5Y2xlU2Vjb25kcykge1xuICAgICAgY29uc3Qgc3RyaWRlID0gbWV0YS5zdHJpZGVIZWlnaHRzID8/IDAuOTtcbiAgICAgIGNvbnN0IG9uU2NyZWVuSCA9IDExNiAqIHNwcml0ZS5zY2FsZVk7XG4gICAgICBjb25zdCByYXRlID0gKG1vdmVTcGVlZCAqIG1ldGEuY3ljbGVTZWNvbmRzKSAvIChzdHJpZGUgKiBvblNjcmVlbkgpO1xuICAgICAgc3ByaXRlLmFuaW1zLnRpbWVTY2FsZSA9IE1hdGgubWF4KDAuNiwgTWF0aC5taW4oMi4wLCByYXRlKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNwcml0ZS5hbmltcy50aW1lU2NhbGUgPSAxO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUGFydGljbGVUZXh0dXJlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzb2Z0X3B1ZmYnKSkge1xuICAgICAgY29uc3QgZyA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC44NSk7XG4gICAgICBnLmZpbGxDaXJjbGUoMTYsIDE2LCAxNCk7XG4gICAgICBnLmdlbmVyYXRlVGV4dHVyZSgnc29mdF9wdWZmJywgMzIsIDMyKTtcbiAgICAgIGcuZGVzdHJveSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEVjb25vbXlFdmVudHMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmVjb25vbXkpIHJldHVybjtcblxuICAgIHRoaXMuZWNvbm9teS5vbignc2FsZScsIChzYWxlOiBTYWxlRXZlbnQpID0+IHtcbiAgICAgIGlmICghdGhpcy5zY2VuZVJlYWR5KSByZXR1cm47XG4gICAgICBpZiAodGhpcy5hdWRpbykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Nhc2gnLCAwLjQyKTtcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjQ1KSB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvdXInLCAwLjMyKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25TYWxlUG9wdXAoc2FsZSk7XG4gICAgICAvLyBCcmllZmx5IGFuaW1hdGUgYmFyaXN0YSBzZXJ2aW5nXG4gICAgICBpZiAodGhpcy5oYXNQYWNrQW5pbVsnYmFyaXN0YV9zZXJ2ZSddKSB7XG4gICAgICAgIHRoaXMucGxheUNoYXJBbmltKHRoaXMuYmFyaXN0YTEsICdiYXJpc3RhX3NlcnZlJyk7XG4gICAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg2NTAsICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5iYXJpc3RhMT8uYWN0aXZlKSB0aGlzLnBsYXlDaGFyQW5pbSh0aGlzLmJhcmlzdGExLCAnYmFyaXN0YV9pZGxlJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lY29ub215Lm9uKCdjdXN0b21lclR1cm5lZEF3YXknLCAocmVhc29uKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc2NlbmVSZWFkeSkgcmV0dXJuO1xuICAgICAgaWYgKHJlYXNvbiA9PT0gJ2Jyb2tlbicpIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChDT1VOVEVSX1BPUy54IC0gMTY1LCBDT1VOVEVSX1BPUy55IC0gMzUsICdObyBjb2ZmZWUhIDooJywgJyNjNDNjMzUnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZWNvbm9teS5vbignYnJlYWtkb3duU3RhcnRlZCcsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ2JyZWFrZG93bicsIDAuNjUpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVjb25vbXkub24oJ2JyZWFrZG93blJlcGFpcmVkJywgKGNvc3Q6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncmVwYWlyJywgMC42NSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KENPVU5URVJfUE9TLngsIENPVU5URVJfUE9TLnkgLSAxMjAsIGBSZXBhaXJlZCEgLSQke2Nvc3R9YCwgJyMyZDdhNGYnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWNvbm9teS5vbignZGF5RW5kZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5U2Z4KCdkYXknLCAwLjUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNhbGVQb3B1cChzYWxlOiBTYWxlRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBqaXR0ZXJYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOTA7XG4gICAgY29uc3QgeCA9IENPVU5URVJfUE9TLnggLSAyMCArIGppdHRlclg7XG4gICAgY29uc3QgeSA9IENPVU5URVJfUE9TLnkgLSAxMTU7XG5cbiAgICBpZiAoc2FsZS51bml0TWFyZ2luIDwgMCkge1xuICAgICAgLy8gVmlzdWFsbHkgaGlnaGxpZ2h0IHVuZGVycHJpY2luZyB0cmFwIHJpZ2h0IGluIHRoZSBjYWZlIVxuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh4LCB5LCBgLSQke01hdGguYWJzKHNhbGUudW5pdE1hcmdpbikudG9GaXhlZCgyKX0gTE9TUyFgLCAnI2M0M2MzNScpO1xuICAgIH0gZWxzZSBpZiAoc2FsZS5pc0J1bmRsZSkge1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh4LCB5LCBgXHVEODNEXHVEQ0RBXHUyNjE1ICskJHtzYWxlLnJldmVudWUudG9GaXhlZCgyKX1gLCAnIzFlNmU0MycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHgsIHksIGBcdTI2MTUgKyQke3NhbGUucmV2ZW51ZS50b0ZpeGVkKDIpfWAsICcjMmQ3YTRmJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbXNnOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KHgsIHksIG1zZywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMjRweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yLFxuICAgICAgc3Ryb2tlOiAnI2ZmZmFmMScsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDYsXG4gICAgfSk7XG4gICAgdHh0LnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdHh0LnNldERlcHRoKDIxMDApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSA2MixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDExNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhdHJvbihmb3JjZWRLaW5kPzogQ3VzdG9tZXJUeXBlLCBmb3JjZWRTZWF0ID0gLTEpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXRyb25zLmxlbmd0aCA+PSA3KSByZXR1cm47XG4gICAgY29uc3Qga2luZHM6IEN1c3RvbWVyVHlwZVtdID0gWydyZWFkZXInLCAnY29tbXV0ZXInLCAnc3R1ZGVudCddO1xuICAgIGNvbnN0IGtpbmQgPSBmb3JjZWRLaW5kID8/IGtpbmRzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGtpbmRzLmxlbmd0aCldO1xuICAgIGNvbnN0IHN0YXJ0WCA9IGZvcmNlZFNlYXQgPj0gMCA/IFRBQkxFX1NQT1RTW2ZvcmNlZFNlYXRdLnNlYXRYIDogRE9PUl9QT1MueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQwO1xuICAgIGNvbnN0IHN0YXJ0WSA9IGZvcmNlZFNlYXQgPj0gMCA/IFRBQkxFX1NQT1RTW2ZvcmNlZFNlYXRdLnNlYXRZIDogRE9PUl9QT1MueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwO1xuXG4gICAgY29uc3QgYW5pbUlkbGUgPSBgJHtraW5kfV9pZGxlYDtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmNyZWF0ZUNoYXJTcHJpdGUoc3RhcnRYLCBzdGFydFksIGFuaW1JZGxlLCBgJHtraW5kfV9zdGF0aWNgKTtcbiAgICBzcHJpdGUuc2V0RGVwdGgoc3RhcnRZKTtcblxuICAgIGxldCBzdGF0ZTogUGF0cm9uU3RhdGUgPSAnZW50ZXJpbmcnO1xuICAgIGxldCB0YXJnZXRYID0gQlJPV1NFX1NQT1RTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIEJST1dTRV9TUE9UUy5sZW5ndGgpXS54O1xuICAgIGxldCB0YXJnZXRZID0gQlJPV1NFX1NQT1RTW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIEJST1dTRV9TUE9UUy5sZW5ndGgpXS55O1xuICAgIGxldCBzZWF0SW5kZXggPSAtMTtcbiAgICBsZXQgdGltZXIgPSAyLjA7XG5cbiAgICBpZiAoZm9yY2VkU2VhdCA+PSAwICYmICF0aGlzLnNlYXRPY2N1cGllZFtmb3JjZWRTZWF0XSkge1xuICAgICAgdGhpcy5zZWF0T2NjdXBpZWRbZm9yY2VkU2VhdF0gPSB0cnVlO1xuICAgICAgc2VhdEluZGV4ID0gZm9yY2VkU2VhdDtcbiAgICAgIHN0YXRlID0gJ3NlYXRlZCc7XG4gICAgICB0YXJnZXRYID0gc3RhcnRYO1xuICAgICAgdGFyZ2V0WSA9IHN0YXJ0WTtcbiAgICAgIHRpbWVyID0gNC41ICsgTWF0aC5yYW5kb20oKSAqIDQ7XG4gICAgfVxuXG4gICAgdGhpcy5wYXRyb25zLnB1c2goe1xuICAgICAgc3ByaXRlLFxuICAgICAga2luZCxcbiAgICAgIHN0YXRlLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICB0aW1lcixcbiAgICAgIHNwZWVkOiAxMjUgKyBNYXRoLnJhbmRvbSgpICogMjUsXG4gICAgICBzZWF0SW5kZXgsXG4gICAgICBjdXJyZW50QW5pbTogYW5pbUlkbGUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5lY29ub215KSB7XG4gICAgICB0aGlzLmVjb25vbXkuc3RlcChkdCk7XG4gICAgICBpZiAodGhpcy5zY2VuZVJlYWR5KSB7XG4gICAgICAgIGNvbnN0IHMgPSB0aGlzLmVjb25vbXkuc3RhdGU7XG4gICAgICAgIGNvbnN0IHN0ZiA9IFNUQUZGX0xFVkVMU1tzLnNldHRpbmdzLnN0YWZmXTtcblxuICAgICAgICAvLyBVcGRhdGUgRXNwcmVzc28gQ291bnRlciBmcmFtZSAod29ya2luZyB2cyBicm9rZW4pXG4gICAgICAgIGNvbnN0IGJyb2tlbiA9IHMuYnJlYWtkb3duLmFjdGl2ZTtcbiAgICAgICAgdGhpcy5lc3ByZXNzb0NvdW50ZXIuc2V0RnJhbWUoYnJva2VuID8gMSA6IDApO1xuICAgICAgICB0aGlzLmJyb2tlbkhpbnQuc2V0VmlzaWJsZShicm9rZW4pO1xuICAgICAgICBpZiAoYnJva2VuKSB7XG4gICAgICAgICAgdGhpcy5icm9rZW5IaW50LnkgPSBDT1VOVEVSX1BPUy55IC0gMTU1ICsgTWF0aC5zaW4odGhpcy50aW1lLm5vdyAqIDAuMDA4KSAqIDY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTaG93IHNlY29uZCBiYXJpc3RhIHdoZW4gc3RhZmZlZCB3aXRoIDEgb3IgMiBiYXJpc3Rhc1xuICAgICAgICB0aGlzLmJhcmlzdGEyLnNldFZpc2libGUoc3RmLmJhcmlzdGFDb3VudCA+PSAyKTtcblxuICAgICAgICAvLyBWaXN1YWwgc3BlZWQgZmFjdG9yIGZvciBwYXRyb24gbW92ZW1lbnRcbiAgICAgICAgY29uc3QgdmlzdWFsTXVsdCA9IHMuc2NyZWVuID09PSAncGxheWluZycgPyBNYXRoLm1heCgwLjUsIHMuc3BlZWQgPT09IDAgPyAwIDogcy5zcGVlZCAqIDAuNzUpIDogMC43NTtcbiAgICAgICAgdGhpcy51cGRhdGVQYXRyb25zKGR0ICogdmlzdWFsTXVsdCwgYnJva2VuKTtcbiAgICAgICAgdGhpcy51cGRhdGVBbWJpZW5jZShkdCwgYnJva2VuKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy51aUdyYXBoVGljaykge1xuICAgICAgdGhpcy51aUdyYXBoVGljayhkdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXRyb25zKGR0OiBudW1iZXIsIGJyb2tlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChkdCA8PSAwKSByZXR1cm47XG5cbiAgICAvLyBTcGF3biBwYXRyb25zIHByb3BvcnRpb25hbCB0byBleHBlY3RlZCBkZW1hbmRcbiAgICBjb25zdCBkZW1hbmQgPSB0aGlzLmVjb25vbXkgPyB0aGlzLmVjb25vbXkuZ2V0TWV0cmljcygpLmV4cGVjdGVkRGFpbHlEZW1hbmQgOiA1NTtcbiAgICBjb25zdCBkZXNpcmVkQ291bnQgPSBNYXRoLm1heCgzLCBNYXRoLm1pbig3LCBNYXRoLnJvdW5kKGRlbWFuZCAvIDE0KSkpO1xuICAgIHRoaXMucGF0cm9uU3Bhd25UaW1lciArPSBkdDtcbiAgICBpZiAodGhpcy5wYXRyb25zLmxlbmd0aCA8IGRlc2lyZWRDb3VudCAmJiB0aGlzLnBhdHJvblNwYXduVGltZXIgPiAxLjQpIHtcbiAgICAgIHRoaXMucGF0cm9uU3Bhd25UaW1lciA9IDA7XG4gICAgICB0aGlzLnNwYXduUGF0cm9uKCk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGF0cm9ucy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGF0cm9uc1tpXTtcbiAgICAgIGNvbnN0IGR4ID0gcC50YXJnZXRYIC0gcC5zcHJpdGUueDtcbiAgICAgIGNvbnN0IGR5ID0gcC50YXJnZXRZIC0gcC5zcHJpdGUueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG5cbiAgICAgIGlmIChkaXN0ID4gOCkge1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC5taW4oZGlzdCwgcC5zcGVlZCAqIGR0KTtcbiAgICAgICAgcC5zcHJpdGUueCArPSAoZHggLyBkaXN0KSAqIHN0ZXA7XG4gICAgICAgIHAuc3ByaXRlLnkgKz0gKGR5IC8gZGlzdCkgKiBzdGVwO1xuICAgICAgICBwLnNwcml0ZS5zZXRGbGlwWChkeCA8IC00KTtcbiAgICAgICAgdGhpcy5wbGF5Q2hhckFuaW0ocC5zcHJpdGUsIGAke3Aua2luZH1fd2Fsa2AsIHAuc3BlZWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wbGF5Q2hhckFuaW0ocC5zcHJpdGUsIGAke3Aua2luZH1faWRsZWAsIDApO1xuICAgICAgICBwLnRpbWVyIC09IGR0O1xuICAgICAgICBpZiAocC50aW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5hZHZhbmNlUGF0cm9uU3RhdGUocCwgYnJva2VuKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBwLnNwcml0ZS5zZXREZXB0aChwLnNwcml0ZS55KTtcblxuICAgICAgaWYgKHAuc3RhdGUgPT09ICdsZWF2aW5nJyAmJiBkaXN0IDw9IDEyKSB7XG4gICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wYXRyb25zLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VQYXRyb25TdGF0ZShwOiBQYXRyb24sIGJyb2tlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChwLnN0YXRlID09PSAnZW50ZXJpbmcnKSB7XG4gICAgICAvLyBHbyBicm93c2UgYSBib29rc2hlbGYgb3IgaGVhZCBzdHJhaWdodCB0byBjb3VudGVyIHF1ZXVlXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNTUpIHtcbiAgICAgICAgcC5zdGF0ZSA9ICdicm93c2luZyc7XG4gICAgICAgIGNvbnN0IHNwb3QgPSBCUk9XU0VfU1BPVFNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogQlJPV1NFX1NQT1RTLmxlbmd0aCldO1xuICAgICAgICBwLnRhcmdldFggPSBzcG90LnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0NTtcbiAgICAgICAgcC50YXJnZXRZID0gc3BvdC55ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjU7XG4gICAgICAgIHAudGltZXIgPSAxLjggKyBNYXRoLnJhbmRvbSgpICogMS41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZW5kVG9RdWV1ZShwKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHAuc3RhdGUgPT09ICdicm93c2luZycpIHtcbiAgICAgIHRoaXMuc2VuZFRvUXVldWUocCk7XG4gICAgfSBlbHNlIGlmIChwLnN0YXRlID09PSAncXVldWluZycpIHtcbiAgICAgIGlmIChicm9rZW4pIHtcbiAgICAgICAgLy8gTWFjaGluZSBicm9rZW46IHBhdHJvbiBsZWF2ZXMgZGlzYXBwb2ludGVkXG4gICAgICAgIHAuc3RhdGUgPSAnbGVhdmluZyc7XG4gICAgICAgIHAudGFyZ2V0WCA9IERPT1JfUE9TLng7XG4gICAgICAgIHAudGFyZ2V0WSA9IERPT1JfUE9TLnk7XG4gICAgICAgIHAudGltZXIgPSAwLjI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBGaW5kIGFuIG9wZW4gdGFibGUgc2VhdCwgb3IgbGVhdmUgd2l0aCBjb2ZmZWUgdG8tZ29cbiAgICAgICAgY29uc3QgZnJlZVNlYXQgPSB0aGlzLnNlYXRPY2N1cGllZC5maW5kSW5kZXgoKG9jYykgPT4gIW9jYyk7XG4gICAgICAgIGlmIChmcmVlU2VhdCA+PSAwICYmIE1hdGgucmFuZG9tKCkgPCAwLjcpIHtcbiAgICAgICAgICB0aGlzLnNlYXRPY2N1cGllZFtmcmVlU2VhdF0gPSB0cnVlO1xuICAgICAgICAgIHAuc2VhdEluZGV4ID0gZnJlZVNlYXQ7XG4gICAgICAgICAgcC5zdGF0ZSA9ICdzZWF0ZWQnO1xuICAgICAgICAgIHAudGFyZ2V0WCA9IFRBQkxFX1NQT1RTW2ZyZWVTZWF0XS5zZWF0WDtcbiAgICAgICAgICBwLnRhcmdldFkgPSBUQUJMRV9TUE9UU1tmcmVlU2VhdF0uc2VhdFk7XG4gICAgICAgICAgcC50aW1lciA9IDQuMiArIE1hdGgucmFuZG9tKCkgKiAzLjA7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcC5zdGF0ZSA9ICdsZWF2aW5nJztcbiAgICAgICAgICBwLnRhcmdldFggPSBET09SX1BPUy54O1xuICAgICAgICAgIHAudGFyZ2V0WSA9IERPT1JfUE9TLnk7XG4gICAgICAgICAgcC50aW1lciA9IDAuMjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocC5zdGF0ZSA9PT0gJ3NlYXRlZCcpIHtcbiAgICAgIGlmIChwLnNlYXRJbmRleCA+PSAwKSB7XG4gICAgICAgIHRoaXMuc2VhdE9jY3VwaWVkW3Auc2VhdEluZGV4XSA9IGZhbHNlO1xuICAgICAgICBwLnNlYXRJbmRleCA9IC0xO1xuICAgICAgfVxuICAgICAgcC5zdGF0ZSA9ICdsZWF2aW5nJztcbiAgICAgIHAudGFyZ2V0WCA9IERPT1JfUE9TLng7XG4gICAgICBwLnRhcmdldFkgPSBET09SX1BPUy55O1xuICAgICAgcC50aW1lciA9IDAuMjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNlbmRUb1F1ZXVlKHA6IFBhdHJvbik6IHZvaWQge1xuICAgIHAuc3RhdGUgPSAncXVldWluZyc7XG4gICAgY29uc3QgcVNwb3QgPSBRVUVVRV9TUE9UU1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBRVUVVRV9TUE9UUy5sZW5ndGgpXTtcbiAgICBwLnRhcmdldFggPSBxU3BvdC54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMzI7XG4gICAgcC50YXJnZXRZID0gcVNwb3QueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIwO1xuICAgIHAudGltZXIgPSAxLjMgKyBNYXRoLnJhbmRvbSgpICogMS4xO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBbWJpZW5jZShkdDogbnVtYmVyLCBicm9rZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoYnJva2VuKSB7XG4gICAgICB0aGlzLnNtb2tlVGltZXIgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5zbW9rZVRpbWVyID49IDAuMjIpIHtcbiAgICAgICAgdGhpcy5zbW9rZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5zcGF3blB1ZmYoQ09VTlRFUl9QT1MueCAtIDEwICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNDAsIENPVU5URVJfUE9TLnkgLSA3OCwgMHg0YTQzM2QsIDAuNTUsIDEuMSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RlYW1UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0ZWFtVGltZXIgPj0gMC41NSkge1xuICAgICAgICB0aGlzLnN0ZWFtVGltZXIgPSAwO1xuICAgICAgICB0aGlzLnNwYXduUHVmZihDT1VOVEVSX1BPUy54IC0gMjQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNiwgQ09VTlRFUl9QT1MueSAtIDg0LCAweGZmZjhlZSwgMC40MiwgMC42NSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blB1ZmYoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRpbnQ6IG51bWJlciwgYWxwaGE6IG51bWJlciwgc2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHB1ZmYgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnc29mdF9wdWZmJyk7XG4gICAgcHVmZi5zZXRUaW50KHRpbnQpO1xuICAgIHB1ZmYuc2V0QWxwaGEoYWxwaGEpO1xuICAgIHB1ZmYuc2V0U2NhbGUoc2NhbGUgKiAwLjQ1KTtcbiAgICBwdWZmLnNldERlcHRoKDE5MDApO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBwdWZmLFxuICAgICAgeTogeSAtIDU1LFxuICAgICAgeDogeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI4LFxuICAgICAgc2NhbGU6IHNjYWxlICogMS4yNSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEyMDAsXG4gICAgICBlYXNlOiAnU2luZS5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHB1ZmYuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFMYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgaWYgKCFjYW0pIHJldHVybjtcbiAgICBjb25zdCB2dyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgdmggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIFJlc2VydmUgcmlnaHQgcGFuZWwgd2lkdGggd2hlbiBwbGF5aW5nIHNvIHRoZSBpc29tZXRyaWMgY2FmZSBjZW50ZXJzIGNsZWFubHkgaW4gdGhlIGxlZnQgdmlzaWJsZSBhcmVhXG4gICAgY29uc3QgaXNQbGF5aW5nID0gdGhpcy5lY29ub215Py5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBwYW5lbFcgPSBpc1BsYXlpbmcgPyAodncgPD0gOTYwID8gMzM1IDogNDA4KSA6IDA7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMzIwLCB2dyAtIHBhbmVsVyk7XG5cbiAgICAvLyBGaXQgdGhlIGNvenkgY2FmZSByb29tIGdlbmVyb3VzbHkgaW5zaWRlIGF2YWlsYWJsZSBhcmVhXG4gICAgY29uc3Qgem9vbVggPSBhdmFpbFcgLyAoV09STERfVyAqIDAuOTIpO1xuICAgIGNvbnN0IHpvb21ZID0gdmggLyAoV09STERfSCAqIDAuOTYpO1xuICAgIGNvbnN0IHpvb20gPSBNYXRoLm1heCgwLjI4LCBNYXRoLm1pbih6b29tWCwgem9vbVkpKTtcblxuICAgIGNhbS5zZXRab29tKHpvb20pO1xuICAgIC8vIE9mZnNldCBzY3JvbGxYIHNsaWdodGx5IHJpZ2h0IHNvIHRoZSBjYWZlIHNpdHMgY2VudGVyZWQgaW4gdGhlIGxlZnQgdmlzaWJsZSB2aWV3cG9ydFxuICAgIGNvbnN0IG9mZnNldFdvcmxkWCA9IChwYW5lbFcgLyAyKSAvIHpvb207XG4gICAgY2FtLmNlbnRlck9uKFdPUkxEX1cgKiAwLjQ4ICsgb2Zmc2V0V29ybGRYLCBXT1JMRF9IICogMC41Mik7XG4gIH1cblxuICBwdWJsaWMgcmVmcmVzaExheW91dCgpOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRWNvbm9teU1ldHJpY3MgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEJyZWFrRXZlbkdyYXBoIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHB1bHNlUGhhc2UgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBCcmVhay1FdmVuIEdyYXBoJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKG1ldHJpY3M6IEVjb25vbXlNZXRyaWNzLCB0b2RheUN1cHM6IG51bWJlciwgZHQgPSAwLjAxNik6IHZvaWQge1xuICAgIHRoaXMucHVsc2VQaGFzZSArPSBkdCAqIDQuNTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDE4MCwgTWF0aC5yb3VuZChyZWN0LndpZHRoKSk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEyMCwgTWF0aC5yb3VuZChyZWN0LmhlaWdodCkpO1xuXG4gICAgaWYgKHRoaXMuY2FudmFzLndpZHRoICE9PSBNYXRoLnJvdW5kKHcgKiBkcHIpIHx8IHRoaXMuY2FudmFzLmhlaWdodCAhPT0gTWF0aC5yb3VuZChoICogZHByKSkge1xuICAgICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHcgKiBkcHIpO1xuICAgICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB9XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZShkcHIsIGRwcik7XG5cbiAgICAvLyBXYXJtIHBhcmNobWVudCBiYWNrZHJvcFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmFmMSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQ2hhcnQgbWFyZ2luc1xuICAgIGNvbnN0IHBhZEwgPSA0NDtcbiAgICBjb25zdCBwYWRSID0gMTQ7XG4gICAgY29uc3QgcGFkVCA9IDIyO1xuICAgIGNvbnN0IHBhZEIgPSAyNjtcbiAgICBjb25zdCBjdyA9IHcgLSBwYWRMIC0gcGFkUjtcbiAgICBjb25zdCBjaCA9IGggLSBwYWRUIC0gcGFkQjtcblxuICAgIGNvbnN0IG1heFEgPSAxMjA7XG4gICAgY29uc3QgcmV2QXRNYXggPSBtZXRyaWNzLmVmZmVjdGl2ZVJldlBlck9yZGVyICogbWF4UTtcbiAgICBjb25zdCBjb3N0QXRNYXggPSBtZXRyaWNzLmRhaWx5Rml4ZWRDb3N0ICsgbWV0cmljcy5lZmZlY3RpdmVWYXJQZXJPcmRlciAqIG1heFE7XG4gICAgY29uc3QgcmF3TWF4WSA9IE1hdGgubWF4KHJldkF0TWF4LCBjb3N0QXRNYXgsIG1ldHJpY3MuZGFpbHlGaXhlZENvc3QgKiAyLjIsIDQ1MCk7XG4gICAgY29uc3QgbWF4WSA9IE1hdGguY2VpbChyYXdNYXhZIC8gMTAwKSAqIDEwMDtcblxuICAgIGNvbnN0IHhPZiA9IChxOiBudW1iZXIpID0+IHBhZEwgKyAoTWF0aC5tYXgoMCwgTWF0aC5taW4obWF4USwgcSkpIC8gbWF4USkgKiBjdztcbiAgICBjb25zdCB5T2YgPSAodmFsOiBudW1iZXIpID0+IHBhZFQgKyBjaCAtIChNYXRoLm1heCgwLCBNYXRoLm1pbihtYXhZLCB2YWwpKSAvIG1heFkpICogY2g7XG5cbiAgICAvLyBTdWJ0bGUgaG9yaXpvbnRhbCBncmlkbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2VmZTJjZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDkuNXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3YjVmNGEnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGNvbnN0IHlTdGVwcyA9IDQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0geVN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHZhbCA9IChtYXhZIC8geVN0ZXBzKSAqIGk7XG4gICAgICBjb25zdCB5ID0geU9mKHZhbCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhwYWRMICsgY3csIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxUZXh0KGAkJHtNYXRoLnJvdW5kKHZhbCl9YCwgcGFkTCAtIDUsIHkpO1xuICAgIH1cblxuICAgIC8vIFgtYXhpcyB0aWNrcyAoMCwgMzAsIDYwLCA5MCwgMTIwKVxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgZm9yIChsZXQgcSA9IDA7IHEgPD0gbWF4UTsgcSArPSAzMCkge1xuICAgICAgY29uc3QgeCA9IHhPZihxKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcGFkVCk7XG4gICAgICBjdHgubGluZVRvKHgsIHBhZFQgKyBjaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFRleHQoYCR7cX1gLCB4LCBwYWRUICsgY2ggKyA0KTtcbiAgICB9XG5cbiAgICAvLyBBeGlzIHRpdGxlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNmY1MzQwJztcbiAgICBjdHguZm9udCA9ICc0MDAgOS41cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsVGV4dCgnQ3Vwcy9EYXkgXHUyMTkyJywgcGFkTCArIGN3LCBwYWRUICsgY2ggKyAxNCk7XG5cbiAgICAvLyBTaGFkZWQgTG9zcyAmIFByb2ZpdCBXZWRnZXNcbiAgICBjb25zdCBiZXAgPSBtZXRyaWNzLmJyZWFrRXZlblVuaXRzO1xuICAgIGlmIChiZXAgIT09IG51bGwgJiYgYmVwIDw9IG1heFEpIHtcbiAgICAgIGNvbnN0IGJlcFggPSB4T2YoYmVwKTtcbiAgICAgIGNvbnN0IGJlcFZhbCA9IG1ldHJpY3MuZWZmZWN0aXZlUmV2UGVyT3JkZXIgKiBiZXA7XG4gICAgICBjb25zdCBiZXBZID0geU9mKGJlcFZhbCk7XG5cbiAgICAgIC8vIExvc3Mgd2VkZ2UgKDAgdG8gQkVQKVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE5NiwgNjAsIDUzLCAwLjEwKSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHhPZigwKSwgeU9mKDApKTtcbiAgICAgIGN0eC5saW5lVG8oeE9mKDApLCB5T2YobWV0cmljcy5kYWlseUZpeGVkQ29zdCkpO1xuICAgICAgY3R4LmxpbmVUbyhiZXBYLCBiZXBZKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFByb2ZpdCB3ZWRnZSAoQkVQIHRvIG1heFEpXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNDUsIDEyMiwgNzksIDAuMTMpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYmVwWCwgYmVwWSk7XG4gICAgICBjdHgubGluZVRvKHhPZihtYXhRKSwgeU9mKHJldkF0TWF4KSk7XG4gICAgICBjdHgubGluZVRvKHhPZihtYXhRKSwgeU9mKGNvc3RBdE1heCkpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRW50aXJlIHJhbmdlIGlzIGluIGxvc3Mgem9uZSAoZWl0aGVyIEJFUCA+IDEyMCBvciB1bmRlcnByaWNpbmcgdHJhcClcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxOTYsIDYwLCA1MywgMC4xMSknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4T2YoMCksIHlPZigwKSk7XG4gICAgICBjdHgubGluZVRvKHhPZigwKSwgeU9mKG1ldHJpY3MuZGFpbHlGaXhlZENvc3QpKTtcbiAgICAgIGN0eC5saW5lVG8oeE9mKG1heFEpLCB5T2YoY29zdEF0TWF4KSk7XG4gICAgICBjdHgubGluZVRvKHhPZihtYXhRKSwgeU9mKHJldkF0TWF4KSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIFN0YWZmIENhcGFjaXR5IHZlcnRpY2FsIG1hcmtlciAoc3VidGxlIHdhcm0gc2xhdGUpXG4gICAgY29uc3QgY2FwWCA9IHhPZihtZXRyaWNzLmRhaWx5Q2FwYWNpdHkpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTksIDYxLCAzOCwgMC4zNSknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGNhcFgsIHBhZFQpO1xuICAgIGN0eC5saW5lVG8oY2FwWCwgcGFkVCArIGNoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEZpeGVkIENvc3QgaG9yaXpvbnRhbCBkYXNoZWQgYmFzZWxpbmVcbiAgICBjb25zdCBmaXhlZFkgPSB5T2YobWV0cmljcy5kYWlseUZpeGVkQ29zdCk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2M5N2ExNic7XG4gICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBmaXhlZFkpO1xuICAgIGN0eC5saW5lVG8ocGFkTCArIGN3LCBmaXhlZFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVG90YWwgQ29zdCBsaW5lIChjb3JhbC9ydXN0KVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjYzQzYzM1JztcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHhPZigwKSwgeU9mKG1ldHJpY3MuZGFpbHlGaXhlZENvc3QpKTtcbiAgICBjdHgubGluZVRvKHhPZihtYXhRKSwgeU9mKGNvc3RBdE1heCkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRvdGFsIFJldmVudWUgbGluZSAoZW1lcmFsZCBncmVlbiwgb3IgbXV0ZWQgd2FybmluZyBvcmFuZ2UgaWYgdW5kZXJwcmljaW5nIHRyYXApXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbWV0cmljcy5pc1VuZGVycHJpY2luZ1RyYXAgPyAnI2Q5NzcwNicgOiAnIzJkN2E0Zic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4T2YoMCksIHlPZigwKSk7XG4gICAgY3R4LmxpbmVUbyh4T2YobWF4USksIHlPZihyZXZBdE1heCkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEF4ZXMgYm9yZGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNiOTk3NmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGFkTCwgcGFkVCk7XG4gICAgY3R4LmxpbmVUbyhwYWRMLCBwYWRUICsgY2gpO1xuICAgIGN0eC5saW5lVG8ocGFkTCArIGN3LCBwYWRUICsgY2gpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEJyZWFrLUV2ZW4gUG9pbnQgaW50ZXJzZWN0aW9uIG1hcmtlclxuICAgIGlmIChiZXAgIT09IG51bGwgJiYgYmVwIDw9IG1heFEgJiYgIW1ldHJpY3MuaXNVbmRlcnByaWNpbmdUcmFwKSB7XG4gICAgICBjb25zdCBieCA9IHhPZihiZXApO1xuICAgICAgY29uc3QgYnkgPSB5T2YobWV0cmljcy5lZmZlY3RpdmVSZXZQZXJPcmRlciAqIGJlcCk7XG5cbiAgICAgIC8vIFZlcnRpY2FsIGRyb3AgbGluZSB0byB4LWF4aXNcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0NSwgMTIyLCA3OSwgMC40NSknO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhieCwgYnkpO1xuICAgICAgY3R4LmxpbmVUbyhieCwgcGFkVCArIGNoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIC8vIEdsb3dpbmcgaW50ZXJzZWN0aW9uIGRvdFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJkN2E0Zic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDYWxsb3V0IHBpbGxcbiAgICAgIGNvbnN0IGxhYmVsID0gYEJFUCAke01hdGguY2VpbChiZXApfWA7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGggKyAxMDtcbiAgICAgIGNvbnN0IHBpbGxYID0gTWF0aC5tYXgocGFkTCArIDQsIE1hdGgubWluKHBhZEwgKyBjdyAtIHR3IC0gMiwgYnggLSB0dyAvIDIpKTtcbiAgICAgIGNvbnN0IHBpbGxZID0gTWF0aC5tYXgocGFkVCArIDIsIGJ5IC0gMjIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMmQ3YTRmJztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGlsbFgsIHBpbGxZLCB0dywgMTUsIDQpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIHBpbGxYICsgdHcgLyAyLCBwaWxsWSArIDcuNSk7XG4gICAgfSBlbHNlIGlmIChtZXRyaWNzLmlzVW5kZXJwcmljaW5nVHJhcCkge1xuICAgICAgLy8gRGl2ZXJnaW5nIGxpbmVzIHdhcm5pbmcgYmFkZ2UgaW5zaWRlIGdyYXBoXG4gICAgICBjb25zdCBtc2cgPSAnTGluZXMgRGl2ZXJnZSBcdTIwMTQgTmV2ZXIgQnJlYWtzIEV2ZW4hJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMC41cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobXNnKS53aWR0aCArIDE0O1xuICAgICAgY29uc3QgcHggPSBwYWRMICsgKGN3IC0gdHcpIC8gMjtcbiAgICAgIGNvbnN0IHB5ID0gcGFkVCArIDE0O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE5NiwgNjAsIDUzLCAwLjkyKSc7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHB4LCBweSwgdHcsIDE5LCA1KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KG1zZywgcHggKyB0dyAvIDIsIHB5ICsgOS41KTtcbiAgICB9XG5cbiAgICAvLyBUb2RheSdzIExpdmUgU2FsZXMgTWFya2VyXG4gICAgaWYgKHRvZGF5Q3VwcyA+IDApIHtcbiAgICAgIGNvbnN0IHR4ID0geE9mKHRvZGF5Q3Vwcyk7XG4gICAgICBjb25zdCB0UmV2WSA9IHlPZihtZXRyaWNzLmVmZmVjdGl2ZVJldlBlck9yZGVyICogdG9kYXlDdXBzKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gNC4yICsgTWF0aC5zaW4odGhpcy5wdWxzZVBoYXNlKSAqIDEuMTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjM2IyNDE2JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICBjdHguc2V0TGluZURhc2goWzIsIDJdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odHgsIHBhZFQpO1xuICAgICAgY3R4LmxpbmVUbyh0eCwgcGFkVCArIGNoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzNiMjQxNic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHR4LCB0UmV2WSwgcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmFmMSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENvbXBhY3QgVG9wIExlZ2VuZFxuICAgIGN0eC5mb250ID0gJzcwMCA5LjVweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY29uc3QgaXRlbXMgPSBbXG4gICAgICB7IGNvbG9yOiBtZXRyaWNzLmlzVW5kZXJwcmljaW5nVHJhcCA/ICcjZDk3NzA2JyA6ICcjMmQ3YTRmJywgbGFiZWw6ICdSZXZlbnVlJyB9LFxuICAgICAgeyBjb2xvcjogJyNjNDNjMzUnLCBsYWJlbDogJ1RvdGFsIENvc3QnIH0sXG4gICAgICB7IGNvbG9yOiAnI2M5N2ExNicsIGxhYmVsOiAnRml4ZWQnIH0sXG4gICAgICB7IGNvbG9yOiAnIzNiMjQxNicsIGxhYmVsOiBgVG9kYXkgKCR7dG9kYXlDdXBzfSlgIH0sXG4gICAgXTtcbiAgICBsZXQgbHggPSBwYWRMICsgMjtcbiAgICBjb25zdCBseSA9IDEwO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBpdGVtcykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGl0ZW0uY29sb3I7XG4gICAgICBjdHguZmlsbFJlY3QobHgsIGx5IC0gMywgOCwgNik7XG4gICAgICBseCArPSAxMTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzNiMjQxNic7XG4gICAgICBjdHguZmlsbFRleHQoaXRlbS5sYWJlbCwgbHgsIGx5KTtcbiAgICAgIGx4ICs9IGN0eC5tZWFzdXJlVGV4dChpdGVtLmxhYmVsKS53aWR0aCArIDk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHI6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDYWZlQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEVjb25vbXlFbmdpbmUgfSBmcm9tICcuL2Vjb25vbXknO1xuaW1wb3J0IHsgQnJlYWtFdmVuR3JhcGggfSBmcm9tICcuL2dyYXBoJztcbmltcG9ydCB7XG4gIERBWVNfUEVSX01PTlRILFxuICBEYXlTdW1tYXJ5LFxuICBNT05USExZX1BST0ZJVF9HT0FMLFxuICBTdGFmZkxldmVsLFxuICBTdXBwbGllclRpZXIsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQ2FmZVVJIHtcbiAgcHJpdmF0ZSBlY29ub215OiBFY29ub215RW5naW5lO1xuICBwcml2YXRlIGF1ZGlvOiBDYWZlQXVkaW87XG4gIHByaXZhdGUgZ3JhcGg6IEJyZWFrRXZlbkdyYXBoO1xuICBwcml2YXRlIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVzdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Db250aW51ZU1vbnRoOiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgaHVkUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxlZGdlclBhbmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBicmVha2Rvd25CYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1ZXVlQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyYXBCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRheVRvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBLUEkgZWxlbWVudHNcbiAgcHJpdmF0ZSBrcGlEYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGtwaUNhc2g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGtwaVRvZGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBrcGlNb250aDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmVwUGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZlJldjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZlZhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZk1hcmdpbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZkZpeGVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2FsUGN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2FsQmFyRmlsbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQ29udHJvbCBlbGVtZW50c1xuICBwcml2YXRlIHNsaWRlckNvZmZlZTogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxDb2ZmZWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxibERlbWFuZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGJsQ2FwYWNpdHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkJ1bmRsZVRvZ2dsZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnVuZGxlUHJpY2VSb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlckJ1bmRsZTogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxCdW5kbGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxibEJ1bmRsZU1ldGE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG4xeDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuMng6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bjR4OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBlY29ub215OiBFY29ub215RW5naW5lLFxuICAgIGF1ZGlvOiBDYWZlQXVkaW8sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgICAgIG9uUmVzdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gICAgICBvbkNvbnRpbnVlTW9udGg6ICgpID0+IHZvaWQ7XG4gICAgfSxcbiAgKSB7XG4gICAgdGhpcy5lY29ub215ID0gZWNvbm9teTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5vblN0YXJ0R2FtZSA9IGNhbGxiYWNrcy5vblN0YXJ0R2FtZTtcbiAgICB0aGlzLm9uUmVzdGFydEdhbWUgPSBjYWxsYmFja3Mub25SZXN0YXJ0R2FtZTtcbiAgICB0aGlzLm9uQ29udGludWVNb250aCA9IGNhbGxiYWNrcy5vbkNvbnRpbnVlTW9udGg7XG5cbiAgICBjb25zdCBnZXQgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCA9PiB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICAgIHJldHVybiBlbCBhcyBUO1xuICAgIH07XG5cbiAgICB0aGlzLmh1ZFJvb3QgPSBnZXQoJ2h1ZC1yb290Jyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBnZXQoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheSA9IGdldCgnZ2FtZW92ZXItb3ZlcmxheScpO1xuICAgIHRoaXMubGVkZ2VyUGFuZWwgPSBnZXQoJ2xlZGdlci1wYW5lbCcpO1xuICAgIHRoaXMuYnJlYWtkb3duQmFubmVyID0gZ2V0KCdicmVha2Rvd24tYmFubmVyJyk7XG4gICAgdGhpcy5xdWV1ZUJhZGdlID0gZ2V0KCdxdWV1ZS1iYWRnZScpO1xuICAgIHRoaXMudHJhcEJhbm5lciA9IGdldCgndHJhcC1iYW5uZXInKTtcbiAgICB0aGlzLmRheVRvYXN0ID0gZ2V0KCdkYXktdG9hc3QnKTtcblxuICAgIHRoaXMua3BpRGF5ID0gZ2V0KCdrcGktZGF5Jyk7XG4gICAgdGhpcy5rcGlDYXNoID0gZ2V0KCdrcGktY2FzaCcpO1xuICAgIHRoaXMua3BpVG9kYXkgPSBnZXQoJ2twaS10b2RheScpO1xuICAgIHRoaXMua3BpTW9udGggPSBnZXQoJ2twaS1tb250aCcpO1xuICAgIHRoaXMuYmVwUGlsbCA9IGdldCgnYmVwLXBpbGwnKTtcbiAgICB0aGlzLmZSZXYgPSBnZXQoJ2YtcmV2Jyk7XG4gICAgdGhpcy5mVmFyID0gZ2V0KCdmLXZhcicpO1xuICAgIHRoaXMuZk1hcmdpbiA9IGdldCgnZi1tYXJnaW4nKTtcbiAgICB0aGlzLmZGaXhlZCA9IGdldCgnZi1maXhlZCcpO1xuICAgIHRoaXMuZ29hbFBjdCA9IGdldCgnZ29hbC1wY3QnKTtcbiAgICB0aGlzLmdvYWxCYXJGaWxsID0gZ2V0KCdnb2FsLWJhci1maWxsJyk7XG5cbiAgICB0aGlzLnNsaWRlckNvZmZlZSA9IGdldDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWNvZmZlZS1wcmljZScpO1xuICAgIHRoaXMudmFsQ29mZmVlID0gZ2V0KCd2YWwtY29mZmVlLXByaWNlJyk7XG4gICAgdGhpcy5sYmxEZW1hbmQgPSBnZXQoJ2xibC1kZW1hbmQnKTtcbiAgICB0aGlzLmxibENhcGFjaXR5ID0gZ2V0KCdsYmwtY2FwYWNpdHknKTtcbiAgICB0aGlzLmJ0bkJ1bmRsZVRvZ2dsZSA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1idW5kbGUtdG9nZ2xlJyk7XG4gICAgdGhpcy5idW5kbGVQcmljZVJvdyA9IGdldCgnYnVuZGxlLXByaWNlLXJvdycpO1xuICAgIHRoaXMuc2xpZGVyQnVuZGxlID0gZ2V0PEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItYnVuZGxlLXByaWNlJyk7XG4gICAgdGhpcy52YWxCdW5kbGUgPSBnZXQoJ3ZhbC1idW5kbGUtcHJpY2UnKTtcbiAgICB0aGlzLmxibEJ1bmRsZU1ldGEgPSBnZXQoJ2xibC1idW5kbGUtbWV0YScpO1xuICAgIHRoaXMuYnRuUGF1c2UgPSBnZXQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGF1c2UnKTtcbiAgICB0aGlzLmJ0bjF4ID0gZ2V0PEhUTUxCdXR0b25FbGVtZW50PignYnRuLTF4Jyk7XG4gICAgdGhpcy5idG4yeCA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi0yeCcpO1xuICAgIHRoaXMuYnRuNHggPSBnZXQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tNHgnKTtcbiAgICB0aGlzLmJ0bk11dGUgPSBnZXQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuXG4gICAgdGhpcy5ncmFwaCA9IG5ldyBCcmVha0V2ZW5HcmFwaChnZXQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdiZS1ncmFwaCcpKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBUaXRsZSBDVEEgKGJ1dHRvbiwgYmFja2Ryb3AgdGFwLCBvciBFbnRlci9TcGFjZSlcbiAgICBjb25zdCB0cmlnZ2VyU3RhcnQgPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5lY29ub215LnN0YXRlLnNjcmVlbiAhPT0gJ3RpdGxlJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5vblN0YXJ0R2FtZSgpO1xuICAgIH07XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRyaWdnZXJTdGFydCgpO1xuICAgIH0pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdHJpZ2dlclN0YXJ0KCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLmVjb25vbXkuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRyaWdnZXJTdGFydCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gR2FtZS1vdmVyIENUQXNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlLW1vbnRoJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5vbkNvbnRpbnVlTW9udGgoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQtZ2FtZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub25SZXN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9iaWxlIGNvbXBhY3QgdGFic1xuICAgIGNvbnN0IHRhYkdyYXBoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYi1ncmFwaCcpO1xuICAgIGNvbnN0IHRhYkNvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYi1jb250cm9scycpO1xuICAgIHRhYkdyYXBoPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMubGVkZ2VyUGFuZWwuc2V0QXR0cmlidXRlKCdkYXRhLXRhYicsICdncmFwaCcpO1xuICAgICAgdGFiR3JhcGguY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0YWJDb250cm9scz8uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB0aGlzLnJlbmRlckdyYXBoKDApO1xuICAgIH0pO1xuICAgIHRhYkNvbnRyb2xzPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMubGVkZ2VyUGFuZWwuc2V0QXR0cmlidXRlKCdkYXRhLXRhYicsICdjb250cm9scycpO1xuICAgICAgdGFiQ29udHJvbHMuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0YWJHcmFwaD8uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfSk7XG5cbiAgICAvLyBDb2ZmZWUgUHJpY2UgU2xpZGVyXG4gICAgdGhpcy5zbGlkZXJDb2ZmZWUuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmVjb25vbXkuc2V0Q29mZmVlUHJpY2UocGFyc2VGbG9hdCh0aGlzLnNsaWRlckNvZmZlZS52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgLy8gQnVuZGxlIFRvZ2dsZSAmIFNsaWRlclxuICAgIHRoaXMuYnRuQnVuZGxlVG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5lY29ub215LnNldEJ1bmRsZUVuYWJsZWQoIXRoaXMuZWNvbm9teS5zdGF0ZS5zZXR0aW5ncy5idW5kbGVFbmFibGVkKTtcbiAgICB9KTtcbiAgICB0aGlzLnNsaWRlckJ1bmRsZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuZWNvbm9teS5zZXRCdW5kbGVQcmljZShwYXJzZUZsb2F0KHRoaXMuc2xpZGVyQnVuZGxlLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdXBwbGllciBUaWVyIFNlZ21lbnRlZCBDb250cm9sXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnI3NlZy1zdXBwbGllciAuc2VnLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0aWVyID0gYnRuLmdldEF0dHJpYnV0ZSgnZGF0YS10aWVyJykgYXMgU3VwcGxpZXJUaWVyIHwgbnVsbDtcbiAgICAgICAgaWYgKCF0aWVyKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5lY29ub215LnNldFN1cHBsaWVyKHRpZXIpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdGFmZmluZyBTaGlmdCBTZWdtZW50ZWQgQ29udHJvbFxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNzZWctc3RhZmYgLnNlZy1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc3RhZmYgPSBidG4uZ2V0QXR0cmlidXRlKCdkYXRhLXN0YWZmJykgYXMgU3RhZmZMZXZlbCB8IG51bGw7XG4gICAgICAgIGlmICghc3RhZmYpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLmVjb25vbXkuc2V0U3RhZmYoc3RhZmYpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBTaW11bGF0aW9uIFNwZWVkICYgTXV0ZVxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVjb25vbXkuc2V0U3BlZWQodGhpcy5lY29ub215LnN0YXRlLnNwZWVkID09PSAwID8gMSA6IDApO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuMXguYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVjb25vbXkuc2V0U3BlZWQoMSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG4yeC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZWNvbm9teS5zZXRTcGVlZCgyKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bjR4LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5lY29ub215LnNldFNwZWVkKDQpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICAvLyBCcmVha2Rvd24gUmVwYWlyIEJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGFpci1xdWljaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWNvbm9teS5yZXBhaXJNYWNoaW5lKGZhbHNlKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGFpci1mdWxsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lY29ub215LnJlcGFpck1hY2hpbmUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBFY29ub215IGV2ZW50IGhvb2tzXG4gICAgdGhpcy5lY29ub215Lm9uKCdzdGF0ZUNoYW5nZWQnLCAoKSA9PiB0aGlzLnN5bmNBbGwoKSk7XG4gICAgdGhpcy5lY29ub215Lm9uKCdkYXlFbmRlZCcsIChzdW1tYXJ5KSA9PiB0aGlzLnNob3dEYXlUb2FzdChzdW1tYXJ5KSk7XG4gICAgdGhpcy5lY29ub215Lm9uKCdtb250aEVuZGVkJywgKHdvbikgPT4gdGhpcy5zaG93R2FtZU92ZXJNb2RhbCh3b24sIGZhbHNlKSk7XG4gICAgdGhpcy5lY29ub215Lm9uKCdiYW5rcnVwdCcsICgpID0+IHRoaXMuc2hvd0dhbWVPdmVyTW9kYWwoZmFsc2UsIHRydWUpKTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jQWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLmVjb25vbXkuc3RhdGU7XG4gICAgY29uc3QgbSA9IHRoaXMuZWNvbm9teS5nZXRNZXRyaWNzKCk7XG5cbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCBzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsIHMuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIC8vIFRvcCBLUElzXG4gICAgdGhpcy5rcGlEYXkudGV4dENvbnRlbnQgPSBgJHtzLmRheX0gLyAke0RBWVNfUEVSX01PTlRIfWA7XG4gICAgdGhpcy5rcGlDYXNoLnRleHRDb250ZW50ID0gdGhpcy5mbXRNb25leShzLmNhc2gsIGZhbHNlKTtcbiAgICB0aGlzLmtwaUNhc2guY2xhc3NOYW1lID0gYGtwaS12YWx1ZSAke3MuY2FzaCA8IDIwMCA/ICduZWcnIDogJyd9YDtcblxuICAgIGNvbnN0IHRvZGF5TmV0ID0gdGhpcy5lY29ub215LmdldFRvZGF5TGl2ZVByb2ZpdCgpO1xuICAgIHRoaXMua3BpVG9kYXkudGV4dENvbnRlbnQgPSB0aGlzLmZtdE1vbmV5KHRvZGF5TmV0LCB0cnVlKTtcbiAgICB0aGlzLmtwaVRvZGF5LmNsYXNzTmFtZSA9IGBrcGktdmFsdWUgJHt0b2RheU5ldCA+PSAwID8gJ3BvcycgOiAnbmVnJ31gO1xuXG4gICAgdGhpcy5rcGlNb250aC50ZXh0Q29udGVudCA9IHRoaXMuZm10TW9uZXkocy5tb250aFByb2ZpdCwgdHJ1ZSk7XG4gICAgdGhpcy5rcGlNb250aC5jbGFzc05hbWUgPSBga3BpLXZhbHVlICR7cy5tb250aFByb2ZpdCA+PSAwID8gJ3BvcycgOiAnbmVnJ31gO1xuXG4gICAgLy8gU3BlZWQgYnV0dG9uc1xuICAgIHRoaXMuYnRuUGF1c2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5zcGVlZCA9PT0gMCk7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHMuc3BlZWQgPT09IDAgPyAnXHUyNUI2JyA6ICdcdTIzRjgnO1xuICAgIHRoaXMuYnRuMXguY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5zcGVlZCA9PT0gMSk7XG4gICAgdGhpcy5idG4yeC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzLnNwZWVkID09PSAyKTtcbiAgICB0aGlzLmJ0bjR4LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMuc3BlZWQgPT09IDQpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcblxuICAgIC8vIEJyZWFrZG93biAmIFF1ZXVlIGFsZXJ0c1xuICAgIHRoaXMuYnJlYWtkb3duQmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2h1ZC1oaWRkZW4nLCAhcy5icmVha2Rvd24uYWN0aXZlKTtcbiAgICB0aGlzLnF1ZXVlQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsICFzLnF1ZXVlT3ZlcmZsb3dpbmcpO1xuXG4gICAgLy8gQnJlYWstRXZlbiBQaWxsICYgVW5kZXJwcmljaW5nIFRyYXAgV2FybmluZ1xuICAgIGlmIChtLmlzVW5kZXJwcmljaW5nVHJhcCkge1xuICAgICAgdGhpcy5iZXBQaWxsLnRleHRDb250ZW50ID0gJ1RSQVA6IE5FVkVSIEJSRUFLUyBFVkVOJztcbiAgICAgIHRoaXMuYmVwUGlsbC5jbGFzc05hbWUgPSAnYmVwLXBpbGwgdHJhcCc7XG4gICAgICB0aGlzLnRyYXBCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgICAgY29uc3QgbG9zc1BlckN1cCA9IE1hdGguYWJzKE1hdGgubWluKG0uY29mZmVlVW5pdE1hcmdpbiwgbS5jb250cmlidXRpb25NYXJnaW4pKTtcbiAgICAgIHRoaXMudHJhcEJhbm5lci50ZXh0Q29udGVudCA9IGBcdTI2QTAgVU5ERVJQUklDSU5HIFRSQVA6IExvc2luZyAkJHtsb3NzUGVyQ3VwLnRvRml4ZWQoMil9IHBlciBjdXAhIEV2ZXJ5IHNhbGUgZHJhaW5zIGNhc2ggbm8gbWF0dGVyIGhvdyBidXN5IHRoZSBjYWZlIGdldHMuYDtcbiAgICB9IGVsc2UgaWYgKG0uYnJlYWtFdmVuVW5pdHMgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IGJlcENlaWwgPSBNYXRoLmNlaWwobS5icmVha0V2ZW5Vbml0cyk7XG4gICAgICB0aGlzLmJlcFBpbGwudGV4dENvbnRlbnQgPSBgQkVQOiAke2JlcENlaWx9IGN1cHMvZGF5YDtcbiAgICAgIHRoaXMuYmVwUGlsbC5jbGFzc05hbWUgPSBgYmVwLXBpbGwgJHtiZXBDZWlsIDw9IG0ucHJvamVjdGVkRGFpbHlTYWxlcyA/ICdvaycgOiAnd2Fybid9YDtcbiAgICAgIHRoaXMudHJhcEJhbm5lci5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gRm9ybXVsYSBTdHJpcFxuICAgIHRoaXMuZlJldi50ZXh0Q29udGVudCA9IGAkJHttLmVmZmVjdGl2ZVJldlBlck9yZGVyLnRvRml4ZWQoMil9YDtcbiAgICB0aGlzLmZWYXIudGV4dENvbnRlbnQgPSBgJCR7bS5lZmZlY3RpdmVWYXJQZXJPcmRlci50b0ZpeGVkKDIpfWA7XG4gICAgdGhpcy5mTWFyZ2luLnRleHRDb250ZW50ID0gYCR7bS5jb250cmlidXRpb25NYXJnaW4gPj0gMCA/ICcrJyA6ICctJ30kJHtNYXRoLmFicyhtLmNvbnRyaWJ1dGlvbk1hcmdpbikudG9GaXhlZCgyKX1gO1xuICAgIHRoaXMuZk1hcmdpbi5jbGFzc05hbWUgPSBgZi12YWwgJHttLmNvbnRyaWJ1dGlvbk1hcmdpbiA+IDAgPyAncG9zJyA6ICduZWcnfWA7XG4gICAgdGhpcy5mRml4ZWQudGV4dENvbnRlbnQgPSBgJCR7bS5kYWlseUZpeGVkQ29zdH1gO1xuXG4gICAgLy8gU2xpZGVycyAmIFRvZ2dsZXNcbiAgICB0aGlzLnNsaWRlckNvZmZlZS52YWx1ZSA9IHMuc2V0dGluZ3MuY29mZmVlUHJpY2UudG9GaXhlZCgyKTtcbiAgICB0aGlzLnZhbENvZmZlZS50ZXh0Q29udGVudCA9IGAkJHtzLnNldHRpbmdzLmNvZmZlZVByaWNlLnRvRml4ZWQoMil9YDtcbiAgICB0aGlzLmxibERlbWFuZC50ZXh0Q29udGVudCA9IGBFc3QuIERlbWFuZDogfiR7bS5leHBlY3RlZERhaWx5RGVtYW5kfS9kYXlgO1xuICAgIHRoaXMubGJsQ2FwYWNpdHkudGV4dENvbnRlbnQgPSBgQ2FwYWNpdHk6ICR7bS5kYWlseUNhcGFjaXR5fS9kYXlgO1xuXG4gICAgdGhpcy5idG5CdW5kbGVUb2dnbGUudGV4dENvbnRlbnQgPSBzLnNldHRpbmdzLmJ1bmRsZUVuYWJsZWQgPyAnT04nIDogJ09GRic7XG4gICAgdGhpcy5idG5CdW5kbGVUb2dnbGUuY2xhc3NMaXN0LnRvZ2dsZSgnb24nLCBzLnNldHRpbmdzLmJ1bmRsZUVuYWJsZWQpO1xuICAgIHRoaXMuYnVuZGxlUHJpY2VSb3cuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsICFzLnNldHRpbmdzLmJ1bmRsZUVuYWJsZWQpO1xuICAgIHRoaXMuc2xpZGVyQnVuZGxlLnZhbHVlID0gcy5zZXR0aW5ncy5idW5kbGVQcmljZS50b0ZpeGVkKDIpO1xuICAgIHRoaXMudmFsQnVuZGxlLnRleHRDb250ZW50ID0gYCskJHtzLnNldHRpbmdzLmJ1bmRsZVByaWNlLnRvRml4ZWQoMil9YDtcbiAgICB0aGlzLmxibEJ1bmRsZU1ldGEudGV4dENvbnRlbnQgPSBzLnNldHRpbmdzLmJ1bmRsZUVuYWJsZWRcbiAgICAgID8gYH4ke01hdGgucm91bmQobS5idW5kbGVBdHRhY2hSYXRlICogMTAwKX0lIGF0dGFjaCBcdTIwMjIgQm9vayBjb3N0ICQzLjUwYFxuICAgICAgOiAnQm9vayBjb3N0ICQzLjUwIFx1MjAyMiBCb29zdHMgc3BlbmQnO1xuXG4gICAgLy8gU2VnbWVudGVkIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcjc2VnLXN1cHBsaWVyIC5zZWctYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmdldEF0dHJpYnV0ZSgnZGF0YS10aWVyJykgPT09IHMuc2V0dGluZ3Muc3VwcGxpZXIpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNzZWctc3RhZmYgLnNlZy1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZ2V0QXR0cmlidXRlKCdkYXRhLXN0YWZmJykgPT09IHMuc2V0dGluZ3Muc3RhZmYpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9udGhseSBHb2FsIEJhclxuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgocy5tb250aFByb2ZpdCAvIE1PTlRITFlfUFJPRklUX0dPQUwpICogMTAwKSkpO1xuICAgIHRoaXMuZ29hbFBjdC50ZXh0Q29udGVudCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmdvYWxCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuXG4gICAgdGhpcy5yZW5kZXJHcmFwaCgwKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJHcmFwaChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZWNvbm9teS5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcbiAgICB0aGlzLmdyYXBoLnJlbmRlcih0aGlzLmVjb25vbXkuZ2V0TWV0cmljcygpLCB0aGlzLmVjb25vbXkuc3RhdGUudG9kYXlDdXBzLCBkdCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dEYXlUb2FzdChzdW1tYXJ5OiBEYXlTdW1tYXJ5KTogdm9pZCB7XG4gICAgY29uc3Qgc2lnbiA9IHN1bW1hcnkucHJvZml0ID49IDAgPyAnKycgOiAnLSc7XG4gICAgY29uc3QgdGFnID0gc3VtbWFyeS5oaXRCcmVha0V2ZW4gPyAnXHUyNzEzIEJlYXQgQnJlYWstRXZlbicgOiAnXHUyNzE3IEJlbG93IEJyZWFrLUV2ZW4nO1xuICAgIHRoaXMuZGF5VG9hc3QudGV4dENvbnRlbnQgPSBgRGF5ICR7c3VtbWFyeS5kYXl9OiAke3N1bW1hcnkuY3Vwc1NvbGR9IGN1cHMgXHUyMDIyICR7c2lnbn0kJHtNYXRoLmFicyhNYXRoLnJvdW5kKHN1bW1hcnkucHJvZml0KSl9ICgke3RhZ30pYDtcbiAgICB0aGlzLmRheVRvYXN0LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5kYXlUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMjgwMCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dHYW1lT3Zlck1vZGFsKHdvbjogYm9vbGVhbiwgYmFua3J1cHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5lY29ub215LnN0YXRlO1xuICAgIGNvbnN0IGJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJhZGdlJyk7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdGl0bGUnKTtcbiAgICBjb25zdCBzdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc3VidGl0bGUnKTtcbiAgICBjb25zdCBjb250QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250aW51ZS1tb250aCcpO1xuXG4gICAgaWYgKGJhbmtydXB0KSB7XG4gICAgICBpZiAoYmFkZ2UpIGJhZGdlLnRleHRDb250ZW50ID0gJ0NhZmUgQ2xvc2VkIFx1MjAxNCBPdmVyZHJhZnQgTGltaXQnO1xuICAgICAgaWYgKHRpdGxlKSB0aXRsZS50ZXh0Q29udGVudCA9ICdPdXQgb2YgV29ya2luZyBDYXBpdGFsJztcbiAgICAgIGlmIChzdWIpIHN1Yi50ZXh0Q29udGVudCA9ICdGaXhlZCBjb3N0cyBvciBuZWdhdGl2ZSB1bml0IG1hcmdpbnMgZHJhaW5lZCB5b3VyIGNhc2ggcmVzZXJ2ZS4gUmFpc2UgbWVudSBwcmljZXMgYWJvdmUgdmFyaWFibGUgY29zdCBhbmQgbWF0Y2ggc3RhZmZpbmcgdG8gZGFpbHkgdm9sdW1lISc7XG4gICAgICBjb250QnRuPy5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmICh3b24pIHtcbiAgICAgIGlmIChiYWRnZSkgYmFkZ2UudGV4dENvbnRlbnQgPSBgTW9udGggJHtzLm1vbnRofSBDb21wbGV0ZSBcdTIwMTQgR3JhZGUgQWA7XG4gICAgICBpZiAodGl0bGUpIHRpdGxlLnRleHRDb250ZW50ID0gJ1N1c3RhaW5hYmxlIFByb2ZpdCEnO1xuICAgICAgaWYgKHN1Yikgc3ViLnRleHRDb250ZW50ID0gJ1lvdXIgbmVpZ2hib3Job29kIGJvb2tzdG9yZS1jYWZlIGJlYXQgaXRzIEJyZWFrLUV2ZW4gUG9pbnQgY29uc2lzdGVudGx5IGFuZCBoaXQgaXRzIG1vbnRobHkgcHJvZml0IGdvYWwhJztcbiAgICAgIGNvbnRCdG4/LmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIGlmIChjb250QnRuKSBjb250QnRuLnRleHRDb250ZW50ID0gYENvbnRpbnVlIE1vbnRoICR7cy5tb250aCArIDF9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKGJhZGdlKSBiYWRnZS50ZXh0Q29udGVudCA9IGBNb250aCAke3MubW9udGh9IENvbXBsZXRlYDtcbiAgICAgIGlmICh0aXRsZSkgdGl0bGUudGV4dENvbnRlbnQgPSAnTW9udGggRmluaXNoZWQnO1xuICAgICAgaWYgKHN1Yikgc3ViLnRleHRDb250ZW50ID0gYFlvdSBmaW5pc2hlZCBNb250aCAke3MubW9udGh9IHdpdGggJHt0aGlzLmZtdE1vbmV5KHMubW9udGhQcm9maXQsIHRydWUpfSBuZXQgcHJvZml0LiBUcnkgb3B0aW1pemluZyBCb29rLWFuZC1CcmV3IGJ1bmRsZXMgYW5kIGJ1bGsgYmVhbiBjb250cmFjdHMgdG8gcGFzcyAkMSwwMDAhYDtcbiAgICAgIGNvbnRCdG4/LmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIGlmIChjb250QnRuKSBjb250QnRuLnRleHRDb250ZW50ID0gYENvbnRpbnVlIE1vbnRoICR7cy5tb250aCArIDF9YDtcbiAgICB9XG5cbiAgICBjb25zdCBnb1Byb2ZpdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1wcm9maXQnKTtcbiAgICBjb25zdCBnb0JlcERheXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVwLWRheXMnKTtcbiAgICBjb25zdCBnb0N1cHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tY3VwcycpO1xuICAgIGNvbnN0IGdvQ2FzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1jYXNoJyk7XG5cbiAgICBpZiAoZ29Qcm9maXQpIGdvUHJvZml0LnRleHRDb250ZW50ID0gdGhpcy5mbXRNb25leShzLm1vbnRoUHJvZml0LCB0cnVlKTtcbiAgICBpZiAoZ29CZXBEYXlzKSBnb0JlcERheXMudGV4dENvbnRlbnQgPSBgJHtzLmJyZWFrRXZlbkRheXNNb250aH0gLyAke0RBWVNfUEVSX01PTlRIfWA7XG4gICAgaWYgKGdvQ3VwcykgZ29DdXBzLnRleHRDb250ZW50ID0gYCR7cy50b3RhbEN1cHNNb250aH0gKCR7cy50b3RhbEJ1bmRsZXNNb250aH0gYnVuZGxlcylgO1xuICAgIGlmIChnb0Nhc2gpIGdvQ2FzaC50ZXh0Q29udGVudCA9IHRoaXMuZm10TW9uZXkocy5jYXNoLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGZtdE1vbmV5KGFtb3VudDogbnVtYmVyLCBzaG93U2lnbjogYm9vbGVhbik6IHN0cmluZyB7XG4gICAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQoYW1vdW50KTtcbiAgICBjb25zdCBhYnMgPSBNYXRoLmFicyhyb3VuZGVkKS50b0xvY2FsZVN0cmluZygnZW4tVVMnKTtcbiAgICBpZiAocm91bmRlZCA8IDApIHJldHVybiBgLSQke2Fic31gO1xuICAgIHJldHVybiBzaG93U2lnbiAmJiByb3VuZGVkID4gMCA/IGArJCR7YWJzfWAgOiBgJCR7YWJzfWA7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFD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

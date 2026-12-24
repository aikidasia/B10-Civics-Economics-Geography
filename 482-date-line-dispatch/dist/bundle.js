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

  // ../tmp/pf-build-phaser-shim-hnsYWC/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hnsYWC/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/soundManager.ts
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "dateline_dispatch_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/tower_bgm.mp3",
        tick: "assets/audio/sfx_tick.wav",
        select: "assets/audio/sfx_select.wav",
        dispatch: "assets/audio/sfx_dispatch.wav",
        idl: "assets/audio/sfx_idl_cross.wav",
        error: "assets/audio/sfx_error.wav",
        rebook: "assets/audio/sfx_rebook.wav",
        vip: "assets/audio/sfx_vip.wav",
        shift_clear: "assets/audio/sfx_shift_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, volume = 0.7) {
      this.audio.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/worldData.ts
  var HUBS = [
    { id: "LHR", code: "LHR", city: "London", lat: 51.5, lon: -0.1, zoneLon: 0, utcOffset: 0 },
    { id: "CAI", code: "CAI", city: "Cairo", lat: 30, lon: 31.2, zoneLon: 30, utcOffset: 2 },
    { id: "DXB", code: "DXB", city: "Dubai", lat: 25.2, lon: 55.3, zoneLon: 60, utcOffset: 4 },
    { id: "RGN", code: "RGN", city: "Yangon", lat: 16.8, lon: 96.1, zoneLon: 90, utcOffset: 6 },
    { id: "HND", code: "HND", city: "Tokyo", lat: 35.6, lon: 139.7, zoneLon: 135, utcOffset: 9 },
    { id: "SYD", code: "SYD", city: "Sydney", lat: -33.9, lon: 151.2, zoneLon: 150, utcOffset: 10 },
    { id: "AKL", code: "AKL", city: "Auckland", lat: -36.8, lon: 174.8, zoneLon: 180, utcOffset: 12 },
    { id: "HNL", code: "HNL", city: "Honolulu", lat: 21.3, lon: -157.8, zoneLon: -150, utcOffset: -10 },
    { id: "SFO", code: "SFO", city: "San Francisco", lat: 37.7, lon: -122.4, zoneLon: -120, utcOffset: -8 },
    { id: "JFK", code: "JFK", city: "New York", lat: 40.7, lon: -74, zoneLon: -75, utcOffset: -5 },
    { id: "GIG", code: "GIG", city: "Rio de Janeiro", lat: -22.9, lon: -43.2, zoneLon: -45, utcOffset: -3 }
  ];
  var HUB_MAP = Object.fromEntries(HUBS.map((h) => [h.id, h]));
  var MAP_LEFT_LON = -30;
  function lonToNormX(lon) {
    let shifted = lon - MAP_LEFT_LON;
    while (shifted < 0) shifted += 360;
    while (shifted >= 360) shifted -= 360;
    return shifted / 360;
  }
  function latToNormY(lat) {
    const maxLat = 76;
    const minLat = -60;
    const clamped = Math.max(minLat, Math.min(maxLat, lat));
    return (maxLat - clamped) / (maxLat - minLat);
  }
  var ORDERED_ZONES = [
    -2,
    -1,
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    12,
    -11,
    -10,
    -9,
    -8,
    -7,
    -6,
    -5,
    -4,
    -3
  ];
  function formatUtcOffset(offset) {
    if (offset === 0) return "UTC\xB10";
    return offset > 0 ? `UTC+${offset}` : `UTC${offset}`;
  }
  function formatLongitude(zoneLon) {
    if (zoneLon === 0) return "0\xB0";
    if (Math.abs(zoneLon) === 180) return "180\xB0";
    return zoneLon > 0 ? `${zoneLon}\xB0E` : `${Math.abs(zoneLon)}\xB0W`;
  }
  function formatHour(hour) {
    const h = (Math.round(hour) % 24 + 24) % 24;
    return `${h < 10 ? "0" : ""}${h}:00`;
  }
  var MONTH_DAYS = [
    "May 12",
    "May 13",
    "May 14",
    "May 15",
    "May 16",
    "May 17",
    "May 18",
    "May 19",
    "May 20"
  ];
  function formatDayIndex(dayIndex) {
    const idx = Math.max(0, Math.min(MONTH_DAYS.length - 1, dayIndex + 2));
    return MONTH_DAYS[idx] ?? `May ${14 + dayIndex}`;
  }
  function detectIdlCrossing(origin, dest) {
    const directEast = (dest.lon - origin.lon + 360) % 360;
    const directWest = (origin.lon - dest.lon + 360) % 360;
    if (directEast <= directWest) {
      if (origin.lon > 0 && dest.lon < 0 && origin.lon + directEast >= 180) {
        return "east";
      }
    } else {
      if (origin.lon < 0 && dest.lon > 0 && origin.lon - directWest <= -180) {
        return "west";
      }
    }
    return "none";
  }
  function calculateArrival(origin, dest, depHour, durationHours) {
    const arrLocalTotal = depHour - origin.utcOffset + durationHours + dest.utcOffset;
    const rawDayDelta = Math.floor(arrLocalTotal / 24);
    const arrHour = (arrLocalTotal % 24 + 24) % 24;
    const dayDelta = Math.max(-1, Math.min(1, rawDayDelta));
    const idlCrossing = detectIdlCrossing(origin, dest);
    return { arrHour, dayDelta, rawDayDelta, idlCrossing };
  }
  function estimateFlightDuration(origin, dest) {
    const dLat = (dest.lat - origin.lat) * Math.PI / 180;
    let dLonDeg = Math.abs(dest.lon - origin.lon);
    if (dLonDeg > 180) dLonDeg = 360 - dLonDeg;
    const dLon = dLonDeg * Math.PI / 180;
    const lat1 = origin.lat * Math.PI / 180;
    const lat2 = dest.lat * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.max(4, Math.min(15, Math.round(km / 830)));
  }
  var SHIFTS = [
    {
      shiftNumber: 1,
      name: "Pacific Dawn",
      targetFlights: 4,
      maxConcurrent: 2,
      spawnIntervalSec: 11,
      baseTimerSec: 65,
      vipChance: 0,
      idlChance: 0.5,
      hubPool: ["LHR", "RGN", "HND", "SFO"]
    },
    {
      shiftNumber: 2,
      name: "Meridian Rush",
      targetFlights: 5,
      maxConcurrent: 3,
      spawnIntervalSec: 10,
      baseTimerSec: 56,
      vipChance: 0.28,
      idlChance: 0.55,
      hubPool: ["LHR", "RGN", "HND", "SFO", "SYD", "HNL", "JFK"]
    },
    {
      shiftNumber: 3,
      name: "Date Line Surge",
      targetFlights: 6,
      maxConcurrent: 3,
      spawnIntervalSec: 9,
      baseTimerSec: 48,
      vipChance: 0.35,
      idlChance: 0.65,
      hubPool: ["LHR", "CAI", "DXB", "RGN", "HND", "SYD", "AKL", "HNL", "SFO", "JFK", "GIG"]
    }
  ];
  function getShiftConfig(shiftNumber) {
    if (shiftNumber <= SHIFTS.length) {
      return SHIFTS[shiftNumber - 1];
    }
    const extra = shiftNumber - SHIFTS.length;
    return {
      shiftNumber,
      name: `Global Ops ${shiftNumber}`,
      targetFlights: 6 + Math.min(4, extra),
      maxConcurrent: 4,
      spawnIntervalSec: Math.max(6.5, 9 - extra * 0.5),
      baseTimerSec: Math.max(36, 48 - extra * 2.5),
      vipChance: 0.38,
      idlChance: 0.68,
      hubPool: HUBS.map((h) => h.id)
    };
  }
  var callsignCounter = 104;
  var SHIFT_1_PRESETS = [
    { o: "RGN", d: "LHR", dep: 10, dur: 11 },
    // Yangon (+6) -> London (0), -6h + 11h = 15:00 Same Day
    { o: "HND", d: "SFO", dep: 18, dur: 10 },
    // Tokyo (+9) -> SF (-8), East across IDL! 18 - 17 + 10 = 11:00 Same Day
    { o: "SFO", d: "HND", dep: 13, dur: 11 },
    // SF (-8) -> Tokyo (+9), West across IDL! 13 + 17 + 11 = 17:00 Next Day
    { o: "LHR", d: "HND", dep: 11, dur: 12 }
    // London (0) -> Tokyo (+9), +9h + 12h = 08:00 Next Day
  ];
  function createFlightRequest(shiftCfg, spawnIndex, rng = Math.random) {
    callsignCounter += 7;
    let origin;
    let dest;
    let depHour;
    let durationHours;
    let isVip = false;
    if (shiftCfg.shiftNumber === 1 && spawnIndex < SHIFT_1_PRESETS.length) {
      const p = SHIFT_1_PRESETS[spawnIndex];
      origin = HUB_MAP[p.o];
      dest = HUB_MAP[p.d];
      depHour = p.dep;
      durationHours = p.dur;
    } else {
      const pool = shiftCfg.hubPool.map((id) => HUB_MAP[id]);
      const wantIdl = rng() < shiftCfg.idlChance;
      let bestPair = [pool[0], pool[1]];
      for (let attempt = 0; attempt < 24; attempt++) {
        const a = pool[Math.floor(rng() * pool.length)];
        const b = pool[Math.floor(rng() * pool.length)];
        if (a.id === b.id) continue;
        const idl = detectIdlCrossing(a, b);
        bestPair = [a, b];
        if (wantIdl && idl !== "none" || !wantIdl && idl === "none") {
          break;
        }
      }
      origin = bestPair[0];
      dest = bestPair[1];
      durationHours = estimateFlightDuration(origin, dest);
      isVip = spawnIndex > 0 && rng() < shiftCfg.vipChance;
      const validHours = [];
      for (let h = 0; h < 24; h++) {
        const res = calculateArrival(origin, dest, h, durationHours);
        if (res.rawDayDelta >= -1 && res.rawDayDelta <= 1) {
          validHours.push(h);
        }
      }
      depHour = validHours.length > 0 ? validHours[Math.floor(rng() * validHours.length)] : 12;
    }
    const calc = calculateArrival(origin, dest, depHour, durationHours);
    const maxTime = isVip ? Math.round(shiftCfg.baseTimerSec * 0.78) : shiftCfg.baseTimerSec;
    return {
      id: `flt_${Date.now()}_${callsignCounter}`,
      callsign: isVip ? `VIP-${callsignCounter}` : `DL-${callsignCounter}`,
      origin,
      dest,
      depDayIndex: 0,
      depHour,
      durationHours,
      expectedArrHour: calc.arrHour,
      expectedDayDelta: calc.dayDelta,
      idlCrossing: calc.idlCrossing,
      isVip,
      maxTime,
      timeLeft: maxTime
    };
  }
  var CONTINENT_POLYGONS = [
    // North America
    [
      [-168, 65],
      [-162, 70],
      [-140, 70],
      [-125, 70],
      [-105, 68],
      [-82, 66],
      [-64, 60],
      [-56, 52],
      [-66, 44],
      [-71, 41],
      [-76, 35],
      [-81, 25],
      [-84, 30],
      [-90, 29],
      [-97, 26],
      [-96, 19],
      [-88, 21],
      [-83, 10],
      [-78, 8],
      [-84, 9],
      [-92, 14],
      [-105, 20],
      [-112, 28],
      [-117, 32],
      [-124, 40],
      [-125, 49],
      [-136, 58],
      [-152, 60],
      [-165, 55],
      [-166, 61]
    ],
    // Greenland (kept west of -30°W seam cleanly)
    [
      [-68, 76],
      [-42, 76],
      [-32, 68],
      [-44, 60],
      [-53, 66],
      [-62, 72]
    ],
    // South America
    [
      [-78, 9],
      [-72, 11],
      [-62, 10],
      [-50, 1],
      [-35, -6],
      [-38, -14],
      [-42, -23],
      [-52, -33],
      [-64, -41],
      [-68, -54],
      [-74, -52],
      [-73, -38],
      [-71, -18],
      [-81, -5],
      [-79, 2]
    ],
    // Europe
    [
      [-9, 37],
      [-9, 43],
      [-2, 43],
      [-4, 48],
      [2, 51],
      [8, 54],
      [10, 58],
      [5, 61],
      [15, 69],
      [28, 71],
      [42, 67],
      [58, 68],
      [58, 52],
      [44, 46],
      [36, 46],
      [28, 41],
      [23, 37],
      [16, 40],
      [12, 44],
      [5, 43],
      [0, 39],
      [-5, 36]
    ],
    // UK & Ireland
    [
      [-6, 50],
      [-5, 55],
      [-3, 58],
      [1, 52],
      [-2, 50]
    ],
    // Africa
    [
      [-17, 15],
      [-13, 28],
      [-6, 36],
      [10, 37],
      [25, 32],
      [33, 31],
      [43, 12],
      [51, 11],
      [41, -2],
      [39, -15],
      [33, -26],
      [20, -35],
      [15, -26],
      [12, -6],
      [9, 4],
      [-7, 5],
      [-16, 11]
    ],
    // Madagascar
    [
      [44, -15],
      [50, -13],
      [47, -25],
      [43, -24]
    ],
    // Asia
    [
      [35, 36],
      [42, 42],
      [52, 46],
      [58, 52],
      [58, 68],
      [75, 72],
      [105, 75],
      [138, 72],
      [170, 66],
      [176, 62],
      [162, 55],
      [142, 54],
      [135, 44],
      [128, 36],
      [121, 39],
      [122, 31],
      [116, 22],
      [108, 16],
      [104, 10],
      [101, 14],
      [97, 16],
      [90, 22],
      [80, 10],
      [72, 21],
      [62, 25],
      [56, 26],
      [48, 30],
      [58, 22],
      [44, 13],
      [35, 29]
    ],
    // Japan
    [
      [130, 32],
      [136, 35],
      [141, 38],
      [144, 44],
      [140, 42],
      [137, 36],
      [131, 33]
    ],
    // Sumatra / Java / Borneo (Indonesia)
    [
      [96, 5],
      [105, -6],
      [114, -8],
      [118, -3],
      [117, 5],
      [109, 1],
      [102, 1]
    ],
    // Philippines
    [
      [120, 18],
      [125, 13],
      [126, 7],
      [122, 8],
      [120, 14]
    ],
    // Australia
    [
      [114, -22],
      [122, -17],
      [131, -12],
      [137, -15],
      [143, -11],
      [153, -27],
      [150, -37],
      [139, -36],
      [131, -32],
      [115, -34],
      [113, -26]
    ],
    // New Zealand
    [
      [167, -45],
      [173, -41],
      [178, -36],
      [174, -35],
      [170, -43]
    ]
  ];

  // src/game/GameController.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestShift: 1,
    totalIdlCrossed: 0
  };
  var GameController = class extends eventemitter3_default {
    screen = "title";
    shiftNumber = 1;
    shiftConfig = getShiftConfig(1);
    score = 0;
    highScore = 0;
    bestShift = 1;
    totalIdlCrossed = 0;
    reputation = 100;
    streak = 0;
    paused = false;
    // Simulated UTC clock in hours (0..24) driving the day-night terminator & 24 world clocks
    utcHours = 8.5;
    // Shift tracking
    spawnedInShift = 0;
    completedInShift = 0;
    spawnCooldown = 1.5;
    queue = [];
    activeFlights = [];
    rebookAlerts = [];
    selectedFlightId = null;
    inputHour = 12;
    inputDayDelta = 0;
    highlightedZoneOffset = null;
    stats = {
      dispatched: 0,
      perfect: 0,
      missed: 0,
      rebooksSaved: 0,
      idlCrossed: 0,
      bestStreak: 0
    };
    sound;
    unsubscribeAutoSave = null;
    constructor(sound) {
      super();
      this.sound = sound;
    }
    async hydrateSave() {
      const raw = await loadState("save_slot_1", DEFAULT_SAVE);
      const high = await loadState("high_score", 0);
      if (raw && typeof raw === "object") {
        this.highScore = Math.max(
          Number.isFinite(raw.highScore) ? raw.highScore : 0,
          Number.isFinite(high) ? high : 0
        );
        this.bestShift = Number.isFinite(raw.bestShift) && raw.bestShift >= 1 ? raw.bestShift : 1;
        this.totalIdlCrossed = Number.isFinite(raw.totalIdlCrossed) ? raw.totalIdlCrossed : 0;
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          high_score: Math.max(this.highScore, this.score),
          save_slot_1: {
            schemaVersion: 1,
            highScore: Math.max(this.highScore, this.score),
            bestShift: Math.max(this.bestShift, this.shiftNumber),
            totalIdlCrossed: this.totalIdlCrossed
          }
        }),
        { intervalMs: 12e3 }
      );
      this.emit("stateChanged");
    }
    persistMilestone() {
      this.highScore = Math.max(this.highScore, this.score);
      this.bestShift = Math.max(this.bestShift, this.shiftNumber);
      void saveState("high_score", this.highScore);
      void saveState("save_slot_1", {
        schemaVersion: 1,
        highScore: this.highScore,
        bestShift: this.bestShift,
        totalIdlCrossed: this.totalIdlCrossed
      });
    }
    startNewGame() {
      this.sound.unlockAndStartBgm();
      this.score = 0;
      this.reputation = 100;
      this.streak = 0;
      this.stats = {
        dispatched: 0,
        perfect: 0,
        missed: 0,
        rebooksSaved: 0,
        idlCrossed: 0,
        bestStreak: 0
      };
      this.startShift(1);
    }
    startShift(shiftNum) {
      this.sound.unlockAndStartBgm();
      this.screen = "playing";
      this.paused = false;
      this.shiftNumber = shiftNum;
      this.shiftConfig = getShiftConfig(shiftNum);
      this.spawnedInShift = 0;
      this.completedInShift = 0;
      this.queue = [];
      this.rebookAlerts = [];
      this.selectedFlightId = null;
      this.spawnCooldown = 0.6;
      this.spawnNextFlight();
      this.sound.play("select", 0.65);
      this.emitToast(`SHIFT ${shiftNum}: ${this.shiftConfig.name.toUpperCase()} \u2014 TOWER ONLINE`, "info");
      this.emit("stateChanged");
    }
    getSelectedFlight() {
      if (!this.selectedFlightId) return null;
      return this.queue.find((f) => f.id === this.selectedFlightId) ?? null;
    }
    selectFlight(flightId) {
      const found = this.queue.find((f) => f.id === flightId);
      if (!found) return;
      this.selectedFlightId = found.id;
      this.inputHour = found.depHour;
      this.inputDayDelta = 0;
      this.sound.play("select", 0.55);
      this.emit("flightSelected", found);
      this.emit("stateChanged");
    }
    cycleSelectedFlight() {
      if (this.queue.length <= 1) return;
      const idx = this.queue.findIndex((f) => f.id === this.selectedFlightId);
      const next = this.queue[(idx + 1) % this.queue.length];
      if (next) this.selectFlight(next.id);
    }
    adjustInputHour(delta) {
      if (this.screen !== "playing" || !this.selectedFlightId) return;
      this.inputHour = ((this.inputHour + delta) % 24 + 24) % 24;
      this.sound.play("tick", 0.5);
      this.emit("stateChanged");
    }
    setInputDayDelta(delta) {
      if (this.screen !== "playing" || !this.selectedFlightId) return;
      this.inputDayDelta = delta;
      this.sound.play("tick", 0.55);
      this.emit("stateChanged");
    }
    setHighlightedZone(offset) {
      this.highlightedZoneOffset = offset;
      this.emit("zoneHighlight", offset);
    }
    submitDispatch() {
      if (this.screen !== "playing") return false;
      const flight = this.getSelectedFlight();
      if (!flight) return false;
      const hourCorrect = this.inputHour === flight.expectedArrHour;
      const dayCorrect = this.inputDayDelta === flight.expectedDayDelta;
      if (hourCorrect && dayCorrect) {
        this.handlePerfectDispatch(flight);
        return true;
      }
      let reason = "";
      if (!dayCorrect && !hourCorrect) {
        reason = flight.idlCrossing !== "none" ? `Wrong time & Date Line (${flight.idlCrossing === "east" ? "East = -1d" : "West = +1d"})` : "Wrong arrival hour & calendar date";
      } else if (!dayCorrect) {
        if (flight.idlCrossing === "east") {
          reason = "Date Line Error: East across 180\xB0 = -1 Day!";
        } else if (flight.idlCrossing === "west") {
          reason = "Date Line Error: West across 180\xB0 = +1 Day!";
        } else {
          reason = `Calendar date off! Check 24h midnight wrap.`;
        }
      } else {
        let diff = this.inputHour - flight.expectedArrHour;
        if (diff > 12) diff -= 24;
        if (diff < -12) diff += 24;
        reason = `Off by ${diff > 0 ? "+" : ""}${diff}h \u2014 check 15\xB0/hr UTC offset!`;
      }
      this.handleMissedConnection(flight, reason);
      return false;
    }
    // Helper for deterministic playtests / debugging
    solveSelected() {
      const flight = this.getSelectedFlight();
      if (!flight) return false;
      this.inputHour = flight.expectedArrHour;
      this.inputDayDelta = flight.expectedDayDelta;
      return this.submitDispatch();
    }
    handlePerfectDispatch(flight) {
      this.queue = this.queue.filter((f) => f.id !== flight.id);
      this.completedInShift += 1;
      this.stats.dispatched += 1;
      this.stats.perfect += 1;
      this.streak += 1;
      this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak);
      const streakMult = this.streak >= 5 ? 2 : this.streak >= 3 ? 1.5 : 1;
      const basePts = flight.isVip ? 500 : 250;
      const idlBonus = flight.idlCrossing !== "none" ? 100 : 0;
      const speedBonus = Math.round(flight.timeLeft / flight.maxTime * 75);
      const totalPts = Math.round((basePts + idlBonus + speedBonus) * streakMult);
      this.score += totalPts;
      this.reputation = Math.min(100, this.reputation + (flight.isVip ? 6 : 3));
      if (flight.idlCrossing !== "none") {
        this.stats.idlCrossed += 1;
        this.totalIdlCrossed += 1;
      }
      const active = {
        id: flight.id,
        callsign: flight.callsign,
        origin: flight.origin,
        dest: flight.dest,
        isVip: flight.isVip,
        idlCrossing: flight.idlCrossing,
        progress: 0,
        durationSec: 5.5,
        idlFlashed: false
      };
      this.activeFlights.push(active);
      this.sound.play(flight.idlCrossing !== "none" ? "idl" : "dispatch", 0.78);
      const idlTag = flight.idlCrossing !== "none" ? " \xB7 180\xB0 IDL SYNCED" : "";
      const vipTag = flight.isVip ? "VIP " : "";
      this.emitToast(
        `+${totalPts} ${vipTag}${flight.callsign} CLEARED (${formatHour(flight.expectedArrHour)} ${formatDayIndex(flight.depDayIndex + flight.expectedDayDelta)})${idlTag}`,
        flight.isVip ? "vip" : "success"
      );
      this.emit("flightDispatched", active);
      this.selectNextAvailable();
      this.checkShiftComplete();
      this.emit("stateChanged");
    }
    handleMissedConnection(flight, reason) {
      this.queue = this.queue.filter((f) => f.id !== flight.id);
      this.completedInShift += 1;
      this.stats.missed += 1;
      this.streak = 0;
      this.reputation = Math.max(0, this.reputation - (flight.isVip ? 14 : 8));
      this.sound.play("error", 0.8);
      const options = this.buildRebookOptions(flight);
      const alert = {
        id: `rb_${flight.id}`,
        callsign: flight.callsign,
        origin: flight.origin,
        dest: flight.dest,
        reason,
        maxTime: 14,
        timeLeft: 14,
        options,
        isVip: flight.isVip
      };
      this.rebookAlerts.push(alert);
      this.emitToast(`MISSED GATE (${flight.callsign}): ${reason} \u2014 REBOOK NOW!`, "danger");
      this.emit("connectionMissed", { flight, reason });
      this.selectNextAvailable();
      this.checkGameOverOrShiftComplete();
      this.emit("stateChanged");
    }
    buildRebookOptions(flight) {
      const correctH = flight.expectedArrHour;
      const correctD = flight.expectedDayDelta;
      const dayStr = (d) => formatDayIndex(flight.depDayIndex + d);
      const wrongD = correctD === 0 ? flight.idlCrossing === "east" ? -1 : 1 : 0;
      const wrongH = (correctH + (flight.isVip ? 2 : 3)) % 24;
      const list = [
        {
          hour: correctH,
          dayDelta: correctD,
          label: `${formatHour(correctH)} ${dayStr(correctD)}`,
          isCorrect: true
        },
        {
          hour: correctH,
          dayDelta: wrongD,
          label: `${formatHour(correctH)} ${dayStr(wrongD)}`,
          isCorrect: false
        },
        {
          hour: wrongH,
          dayDelta: correctD,
          label: `${formatHour(wrongH)} ${dayStr(correctD)}`,
          isCorrect: false
        }
      ];
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }
    resolveRebook(alertId, optionIndex) {
      const alert = this.rebookAlerts.find((a) => a.id === alertId);
      if (!alert) return;
      const opt = alert.options[optionIndex];
      if (!opt) return;
      this.rebookAlerts = this.rebookAlerts.filter((a) => a.id !== alertId);
      if (opt.isCorrect) {
        this.stats.rebooksSaved += 1;
        this.score += 90;
        this.reputation = Math.min(100, this.reputation + 5);
        this.sound.play("rebook", 0.78);
        this.emitToast(`REBOOKED ${alert.callsign}! Stranded passengers rescued before curfew.`, "success");
        const active = {
          id: alert.id,
          callsign: alert.callsign,
          origin: alert.origin,
          dest: alert.dest,
          isVip: alert.isVip,
          idlCrossing: "none",
          progress: 0,
          durationSec: 4.5,
          idlFlashed: true
        };
        this.activeFlights.push(active);
        this.emit("flightDispatched", active);
      } else {
        this.reputation = Math.max(0, this.reputation - (alert.isVip ? 18 : 12));
        this.sound.play("error", 0.85);
        this.emitToast(`RIVAL AIRLINE POACHED ${alert.callsign} PASSENGERS! -Reputation`, "danger");
      }
      this.checkGameOverOrShiftComplete();
      this.emit("stateChanged");
    }
    selectNextAvailable() {
      if (this.queue.length > 0) {
        const next = this.queue[0];
        this.selectedFlightId = next.id;
        this.inputHour = next.depHour;
        this.inputDayDelta = 0;
        this.emit("flightSelected", next);
      } else {
        this.selectedFlightId = null;
      }
    }
    spawnNextFlight() {
      if (this.spawnedInShift >= this.shiftConfig.targetFlights) return;
      if (this.queue.length >= this.shiftConfig.maxConcurrent) return;
      const req = createFlightRequest(this.shiftConfig, this.spawnedInShift);
      this.spawnedInShift += 1;
      this.queue.push(req);
      if (req.isVip) {
        this.sound.play("vip", 0.75);
        this.emitToast(`VIP RUSH: ${req.callsign} (${req.origin.code} \u2192 ${req.dest.code}) PRIORITY GATE!`, "vip");
      }
      if (!this.selectedFlightId) {
        this.selectedFlightId = req.id;
        this.inputHour = req.depHour;
        this.inputDayDelta = 0;
      }
      this.emit("flightSpawned", req);
      this.emit("stateChanged");
    }
    checkGameOverOrShiftComplete() {
      if (this.reputation <= 0) {
        this.reputation = 0;
        this.screen = "gameover";
        this.persistMilestone();
        this.sound.play("error", 0.9);
        this.emit("stateChanged");
        return;
      }
      this.checkShiftComplete();
    }
    checkShiftComplete() {
      if (this.screen === "playing" && this.completedInShift >= this.shiftConfig.targetFlights && this.queue.length === 0 && this.rebookAlerts.length === 0) {
        this.screen = "shift_complete";
        this.persistMilestone();
        this.sound.play("shift_clear", 0.85);
        this.emit("stateChanged");
      }
    }
    step(dtSeconds) {
      if (this.paused) return;
      const dt = Math.min(0.25, Math.max(0, dtSeconds));
      this.utcHours = (this.utcHours + dt * 0.14) % 24;
      for (let i = this.activeFlights.length - 1; i >= 0; i--) {
        const f = this.activeFlights[i];
        f.progress += dt / f.durationSec;
        if (!f.idlFlashed && f.idlCrossing !== "none" && f.progress >= 0.48) {
          f.idlFlashed = true;
          this.emit("idlPulse", f);
        }
        if (f.progress >= 1) {
          this.emit("flightLanded", f);
          this.activeFlights.splice(i, 1);
        }
      }
      if (this.screen !== "playing") {
        this.emit("clockTick");
        return;
      }
      if (this.spawnedInShift < this.shiftConfig.targetFlights && this.queue.length < this.shiftConfig.maxConcurrent) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0 || this.queue.length === 0) {
          this.spawnNextFlight();
          this.spawnCooldown = this.shiftConfig.spawnIntervalSec;
        }
      }
      let changed = false;
      for (let i = this.queue.length - 1; i >= 0; i--) {
        const q = this.queue[i];
        q.timeLeft -= dt;
        if (q.timeLeft <= 0) {
          this.handleMissedConnection(q, "Departure curfew expired!");
          changed = true;
        }
      }
      for (let i = this.rebookAlerts.length - 1; i >= 0; i--) {
        const rb = this.rebookAlerts[i];
        rb.timeLeft -= dt;
        if (rb.timeLeft <= 0) {
          this.rebookAlerts.splice(i, 1);
          this.reputation = Math.max(0, this.reputation - (rb.isVip ? 20 : 14));
          this.sound.play("error", 0.85);
          this.emitToast(`CURFEW MISSED! Rival airlines poached ${rb.callsign} travelers!`, "danger");
          this.checkGameOverOrShiftComplete();
          changed = true;
        }
      }
      this.emit("clockTick");
      if (changed) {
        this.emit("stateChanged");
      }
    }
    emitToast(text, tone) {
      this.emit("toast", { text, tone });
    }
    dispose() {
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
      this.removeAllListeners();
    }
  };

  // src/game/WorldMapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WorldMapScene = class extends import_phaser.default.Scene {
    controller;
    bgImage;
    mapStaticGfx;
    terminatorGfx;
    dynamicGfx;
    idlLabel;
    hubVisuals = /* @__PURE__ */ new Map();
    planeSprites = /* @__PURE__ */ new Map();
    ambientPlanes = [];
    ambientFlights = [];
    ripples = [];
    mapRect = { x: 0, y: 0, w: 1280, h: 720 };
    elapsed = 0;
    // Bound event callbacks for clean shutdown teardown
    onResizeBound;
    onFlightSpawnedBound;
    onFlightDispatchedBound;
    onFlightLandedBound;
    onIdlPulseBound;
    onConnectionMissedBound;
    onZoneHighlightBound;
    constructor() {
      super({ key: "WorldMapScene" });
    }
    setController(controller) {
      this.controller = controller;
    }
    init() {
      this.hubVisuals.clear();
      this.planeSprites.clear();
      this.ambientPlanes = [];
      this.ripples = [];
      this.elapsed = 0;
    }
    preload() {
      this.load.image("radar_ocean", "assets/backgrounds/radar_ocean.png");
      this.load.image("jet_standard", "assets/sprites/jet_standard.png");
      this.load.image("jet_vip", "assets/sprites/jet_vip.png");
      this.load.image("hub_beacon", "assets/sprites/hub_beacon.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "radar_ocean").setOrigin(0.5, 0.5).setDepth(0);
      this.mapStaticGfx = this.add.graphics().setDepth(2);
      this.terminatorGfx = this.add.graphics().setDepth(3);
      this.dynamicGfx = this.add.graphics().setDepth(5);
      this.idlLabel = this.add.text(0, 0, "180\xB0 INTL DATE LINE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#ff9ec9",
        backgroundColor: "#1b0b22",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(6);
      for (const hub of HUBS) {
        const beacon = this.add.image(0, 0, "hub_beacon").setOrigin(0.5, 0.5).setDepth(7).setInteractive({ useHandCursor: true });
        const label = this.add.text(0, 0, `${hub.code} \xB7 ${hub.city}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "11px",
          color: "#dff6ff",
          stroke: "#040b16",
          strokeThickness: 3
        }).setOrigin(0.5, 0).setDepth(8);
        beacon.on("pointerdown", () => {
          if (!this.controller || this.controller.screen !== "playing") return;
          const matching = this.controller.queue.find(
            (f) => f.origin.id === hub.id || f.dest.id === hub.id
          );
          if (matching) {
            this.controller.selectFlight(matching.id);
          }
        });
        this.hubVisuals.set(hub.id, {
          hub,
          beacon,
          label,
          dropScale: 1,
          pulsePhase: Math.random() * Math.PI * 2
        });
      }
      this.ambientFlights = [
        { origin: HUBS[4], dest: HUBS[8], progress: 0.15, speed: 0.045, isVip: false },
        // Tokyo -> SF
        { origin: HUBS[3], dest: HUBS[0], progress: 0.55, speed: 0.038, isVip: true },
        // Yangon -> London
        { origin: HUBS[8], dest: HUBS[5], progress: 0.8, speed: 0.04, isVip: false }
        // SF -> Sydney
      ];
      for (const af of this.ambientFlights) {
        const spr = this.add.image(0, 0, af.isVip ? "jet_vip" : "jet_standard").setOrigin(0.5, 0.5).setDepth(9);
        this.ambientPlanes.push(spr);
      }
      this.onResizeBound = () => this.layoutScene();
      this.scale.on("resize", this.onResizeBound);
      if (this.controller) {
        this.onFlightSpawnedBound = (req) => {
          const origVis = this.hubVisuals.get(req.origin.id);
          const destVis = this.hubVisuals.get(req.dest.id);
          if (origVis) origVis.dropScale = 2;
          if (destVis) destVis.dropScale = 1.75;
          const p = this.hubToScreen(req.origin);
          this.ripples.push({
            x: p.x,
            y: p.y,
            radius: 8,
            maxRadius: 46,
            color: req.isVip ? 16765286 : 3732223,
            alpha: 0.9
          });
        };
        this.onFlightDispatchedBound = (f) => {
          const p = this.hubToScreen(f.origin);
          this.ripples.push({
            x: p.x,
            y: p.y,
            radius: 6,
            maxRadius: 42,
            color: f.isVip ? 16765286 : 4906624,
            alpha: 0.95
          });
        };
        this.onFlightLandedBound = (f) => {
          const spr = this.planeSprites.get(f.id);
          if (spr) {
            spr.destroy();
            this.planeSprites.delete(f.id);
          }
          const p = this.hubToScreen(f.dest);
          this.ripples.push({
            x: p.x,
            y: p.y,
            radius: 6,
            maxRadius: 54,
            color: 4906624,
            alpha: 0.95
          });
        };
        this.onIdlPulseBound = (f) => {
          const idlX = this.mapRect.x + lonToNormX(180) * this.mapRect.w;
          const midY = (this.hubToScreen(f.origin).y + this.hubToScreen(f.dest).y) * 0.5;
          this.ripples.push({
            x: idlX,
            y: midY,
            radius: 8,
            maxRadius: 68,
            color: 16735400,
            alpha: 1
          });
        };
        this.onConnectionMissedBound = ({ flight }) => {
          const p = this.hubToScreen(flight.dest);
          this.ripples.push({
            x: p.x,
            y: p.y,
            radius: 10,
            maxRadius: 72,
            color: 16731501,
            alpha: 1
          });
        };
        this.onZoneHighlightBound = () => this.drawStaticMap();
        this.controller.on("flightSpawned", this.onFlightSpawnedBound);
        this.controller.on("flightDispatched", this.onFlightDispatchedBound);
        this.controller.on("flightLanded", this.onFlightLandedBound);
        this.controller.on("idlPulse", this.onIdlPulseBound);
        this.controller.on("connectionMissed", this.onConnectionMissedBound);
        this.controller.on("zoneHighlight", this.onZoneHighlightBound);
      }
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        if (this.controller) {
          this.controller.off("flightSpawned", this.onFlightSpawnedBound);
          this.controller.off("flightDispatched", this.onFlightDispatchedBound);
          this.controller.off("flightLanded", this.onFlightLandedBound);
          this.controller.off("idlPulse", this.onIdlPulseBound);
          this.controller.off("connectionMissed", this.onConnectionMissedBound);
          this.controller.off("zoneHighlight", this.onZoneHighlightBound);
        }
      });
      this.layoutScene();
      this.controller?.emit("sceneReady");
    }
    layoutScene() {
      const W = this.scale.width;
      const H = this.scale.height;
      const tex = this.textures.get("radar_ocean").getSourceImage();
      const scaleBg = Math.max(W / tex.width, H / tex.height);
      this.bgImage.setPosition(W * 0.5, H * 0.5).setScale(scaleBg);
      const isShort = H < 460;
      const isNarrow = W <= 900;
      const topPad = isShort ? 48 : isNarrow ? 56 : 94;
      const bottomPad = isShort ? 132 : isNarrow ? 168 : 186;
      const sidePad = Math.max(12, Math.round(W * 0.02));
      const availW = Math.max(240, W - sidePad * 2);
      const availH = Math.max(140, H - topPad - bottomPad);
      let mapW = availW;
      let mapH = mapW / 2.25;
      if (mapH > availH) {
        mapH = availH;
        mapW = Math.min(availW, mapH * 2.45);
      }
      this.mapRect = {
        x: Math.round((W - mapW) * 0.5),
        y: Math.round(topPad + (availH - mapH) * 0.5),
        w: Math.round(mapW),
        h: Math.round(mapH)
      };
      const idlX = this.mapRect.x + lonToNormX(180) * this.mapRect.w;
      this.idlLabel.setPosition(idlX, this.mapRect.y + 12);
      const beaconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9800));
      for (const vis of this.hubVisuals.values()) {
        const p = this.hubToScreen(vis.hub);
        vis.beacon.setPosition(p.x, p.y).setScale(beaconScale);
        const labelDx = vis.hub.id === "SYD" ? -18 : vis.hub.id === "AKL" ? 20 : 0;
        vis.label.setPosition(p.x + labelDx, p.y + 12);
        vis.label.setFontSize(W < 900 ? "10px" : "11px");
      }
      this.drawStaticMap();
    }
    hubToScreen(hub) {
      return {
        x: this.mapRect.x + lonToNormX(hub.lon) * this.mapRect.w,
        y: this.mapRect.y + latToNormY(hub.lat) * this.mapRect.h
      };
    }
    drawStaticMap() {
      const g = this.mapStaticGfx;
      g.clear();
      const { x, y, w, h } = this.mapRect;
      g.fillStyle(398117, 0.52);
      g.fillRoundedRect(x, y, w, h, 8);
      const colW = w / 24;
      const highlightOffset = this.controller?.highlightedZoneOffset ?? null;
      for (let i = 0; i < 24; i++) {
        const colX = x + i * colW;
        const zoneOffset = ORDERED_ZONES[i];
        if (highlightOffset !== null && zoneOffset === highlightOffset) {
          g.fillStyle(3732223, 0.16);
          g.fillRect(colX, y, colW, h);
        } else if (i % 2 === 0) {
          g.fillStyle(795196, 0.18);
          g.fillRect(colX, y, colW, h);
        }
        g.lineStyle(1, 3732223, 0.12);
        g.beginPath();
        g.moveTo(colX, y);
        g.lineTo(colX, y + h);
        g.strokePath();
      }
      const eqY = y + latToNormY(0) * h;
      g.lineStyle(1, 3732223, 0.18);
      g.beginPath();
      g.moveTo(x, eqY);
      g.lineTo(x + w, eqY);
      g.strokePath();
      const pmX = x + lonToNormX(0) * w;
      g.lineStyle(1.5, 3732223, 0.35);
      g.beginPath();
      g.moveTo(pmX, y);
      g.lineTo(pmX, y + h);
      g.strokePath();
      for (const poly of CONTINENT_POLYGONS) {
        g.fillStyle(1059140, 0.86);
        g.lineStyle(1.3, 3732223, 0.45);
        g.beginPath();
        for (let i = 0; i < poly.length; i++) {
          const px = x + lonToNormX(poly[i][0]) * w;
          const py = y + latToNormY(poly[i][1]) * h;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
        g.strokePath();
      }
      const idlX = x + lonToNormX(180) * w;
      g.lineStyle(6, 16735400, 0.18);
      g.beginPath();
      g.moveTo(idlX, y);
      g.lineTo(idlX, y + h);
      g.strokePath();
      g.lineStyle(2, 16735400, 0.88);
      const dashLen = 10;
      for (let dy = y + 24; dy < y + h - 8; dy += dashLen * 1.7) {
        g.beginPath();
        g.moveTo(idlX, dy);
        g.lineTo(idlX, Math.min(y + h - 4, dy + dashLen));
        g.strokePath();
      }
      g.lineStyle(1.2, 3732223, 0.34);
      g.strokeRoundedRect(x, y, w, h, 8);
    }
    drawDayNightTerminator() {
      const g = this.terminatorGfx;
      g.clear();
      const { x, y, w, h } = this.mapRect;
      const utc = this.controller ? this.controller.utcHours : 12;
      const sunLon = (12 - utc) * 15;
      const declRad = 16 * Math.PI / 180;
      const tanDecl = Math.tan(declRad);
      const steps = 72;
      const nightPoints = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        let lon = -30 + u * 360;
        if (lon > 180) lon -= 360;
        const hourAngleRad = (lon - sunLon) * Math.PI / 180;
        const termLatRad = Math.atan(-Math.cos(hourAngleRad) / tanDecl);
        const termLatDeg = termLatRad * 180 / Math.PI;
        const px = x + u * w;
        const py = y + latToNormY(termLatDeg) * h;
        nightPoints.push({ px, py });
      }
      g.fillStyle(198678, 0.44);
      g.beginPath();
      g.moveTo(x, y + h);
      for (const pt of nightPoints) {
        g.lineTo(pt.px, pt.py);
      }
      g.lineTo(x + w, y + h);
      g.closePath();
      g.fillPath();
      g.lineStyle(6, 16758605, 0.14);
      g.beginPath();
      for (let i = 0; i < nightPoints.length; i++) {
        const pt = nightPoints[i];
        if (i === 0) g.moveTo(pt.px, pt.py);
        else g.lineTo(pt.px, pt.py);
      }
      g.strokePath();
      g.lineStyle(1.6, 16769154, 0.46);
      g.beginPath();
      for (let i = 0; i < nightPoints.length; i++) {
        const pt = nightPoints[i];
        if (i === 0) g.moveTo(pt.px, pt.py);
        else g.lineTo(pt.px, pt.py);
      }
      g.strokePath();
    }
    getArcPoint(p0, p2, t) {
      const dx = p2.x - p0.x;
      const dy = p2.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const lift = Math.min(72, dist * 0.22);
      const cx = (p0.x + p2.x) * 0.5;
      const cy = (p0.y + p2.y) * 0.5 - lift;
      const inv = 1 - t;
      const x = inv * inv * p0.x + 2 * inv * t * cx + t * t * p2.x;
      const y = inv * inv * p0.y + 2 * inv * t * cy + t * t * p2.y;
      const tx = 2 * inv * (cx - p0.x) + 2 * t * (p2.x - cx);
      const ty = 2 * inv * (cy - p0.y) + 2 * t * (p2.y - cy);
      return { x, y, angle: Math.atan2(ty, tx) };
    }
    drawArc(g, origin, dest, color, alpha, lineWidth, dashed = false) {
      const p0 = this.hubToScreen(origin);
      const p2 = this.hubToScreen(dest);
      const segs = 28;
      g.lineStyle(lineWidth, color, alpha);
      for (let i = 0; i < segs; i++) {
        if (dashed && i % 2 === 1) continue;
        const a = this.getArcPoint(p0, p2, i / segs);
        const b = this.getArcPoint(p0, p2, (i + 1) / segs);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.1, deltaMs / 1e3);
      this.elapsed += dt;
      if (this.controller) {
        this.controller.step(dt);
      }
      this.drawDayNightTerminator();
      const g = this.dynamicGfx;
      g.clear();
      const selected = this.controller?.getSelectedFlight() ?? null;
      const baseBeaconScale = Math.max(0.085, Math.min(0.135, this.mapRect.w / 9800));
      const planeScale = Math.max(0.095, Math.min(0.15, this.mapRect.w / 8200));
      for (const vis of this.hubVisuals.values()) {
        vis.dropScale += (1 - vis.dropScale) * Math.min(1, dt * 8);
        const isOrig = selected?.origin.id === vis.hub.id;
        const isDest = selected?.dest.id === vis.hub.id;
        const hasRebook = this.controller?.rebookAlerts.some((r) => r.dest.id === vis.hub.id) ?? false;
        const p = this.hubToScreen(vis.hub);
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5 + vis.pulsePhase);
        if (hasRebook) {
          g.lineStyle(2.5, 16731501, 0.55 + pulse * 0.45);
          g.strokeCircle(p.x, p.y, 16 + pulse * 10);
        } else if (isOrig) {
          g.lineStyle(2.2, 3732223, 0.65 + pulse * 0.35);
          g.strokeCircle(p.x, p.y, 15 + pulse * 6);
        } else if (isDest) {
          g.lineStyle(2.2, 16765286, 0.65 + pulse * 0.35);
          g.strokeCircle(p.x, p.y, 15 + pulse * 6);
        }
        const boost = isOrig || isDest ? 1.25 : 1;
        vis.beacon.setScale(baseBeaconScale * vis.dropScale * boost);
        if (hasRebook) {
          vis.beacon.setTint(16739201);
        } else if (isDest) {
          vis.beacon.setTint(16765286);
        } else {
          vis.beacon.clearTint();
        }
      }
      if (selected && this.controller?.screen === "playing") {
        const arcColor = selected.idlCrossing !== "none" ? 16735400 : selected.isVip ? 16765286 : 3732223;
        this.drawArc(g, selected.origin, selected.dest, arcColor, 0.25, 6, false);
        this.drawArc(g, selected.origin, selected.dest, arcColor, 0.92, 2.2, true);
      }
      const activeIds = /* @__PURE__ */ new Set();
      if (this.controller) {
        for (const f of this.controller.activeFlights) {
          activeIds.add(f.id);
          const arcColor = f.isVip ? 16765286 : f.idlCrossing !== "none" ? 16752329 : 4906624;
          this.drawArc(g, f.origin, f.dest, arcColor, 0.55, 1.8, false);
          let spr = this.planeSprites.get(f.id);
          if (!spr) {
            spr = this.add.image(0, 0, f.isVip ? "jet_vip" : "jet_standard").setOrigin(0.5, 0.5).setDepth(10);
            this.planeSprites.set(f.id, spr);
          }
          const p0 = this.hubToScreen(f.origin);
          const p2 = this.hubToScreen(f.dest);
          const pt = this.getArcPoint(p0, p2, Math.min(1, f.progress));
          spr.setPosition(pt.x, pt.y).setRotation(pt.angle).setScale(planeScale);
        }
      }
      for (const [id, spr] of this.planeSprites.entries()) {
        if (!activeIds.has(id)) {
          spr.destroy();
          this.planeSprites.delete(id);
        }
      }
      const showAmbient = !this.controller || this.controller.screen === "title";
      for (let i = 0; i < this.ambientFlights.length; i++) {
        const af = this.ambientFlights[i];
        const spr = this.ambientPlanes[i];
        if (!spr) continue;
        spr.setVisible(showAmbient);
        if (!showAmbient) continue;
        af.progress = (af.progress + dt * af.speed) % 1;
        this.drawArc(g, af.origin, af.dest, af.isVip ? 16765286 : 3732223, 0.32, 1.4, true);
        const p0 = this.hubToScreen(af.origin);
        const p2 = this.hubToScreen(af.dest);
        const pt = this.getArcPoint(p0, p2, af.progress);
        spr.setPosition(pt.x, pt.y).setRotation(pt.angle).setScale(planeScale * 0.95);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += dt * 78;
        r.alpha -= dt * 1.4;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          this.ripples.splice(i, 1);
          continue;
        }
        g.lineStyle(2.2, r.color, Math.max(0, r.alpha));
        g.strokeCircle(r.x, r.y, r.radius);
      }
    }
  };

  // src/ui/HudOverlay.ts
  var HudOverlay = class {
    controller;
    sound;
    uiRoot = document.getElementById("ui-root");
    hazardVignette = document.getElementById("hazard-vignette");
    toastEl = document.getElementById("toast-banner");
    hudShift = document.getElementById("hud-shift");
    hudUtc = document.getElementById("hud-utc");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudRepVal = document.getElementById("hud-rep-val");
    hudRepFill = document.getElementById("hud-rep-fill");
    btnGuide = document.getElementById("btn-guide");
    btnMute = document.getElementById("btn-mute");
    clocksStrip = document.getElementById("world-clocks-strip");
    clockCells = [];
    queueCount = document.getElementById("queue-count");
    flightQueueEl = document.getElementById("flight-queue");
    consoleFlightId = document.getElementById("console-flight-id");
    consoleBadges = document.getElementById("console-badges");
    dispOrigName = document.getElementById("disp-orig-name");
    dispOrigMeta = document.getElementById("disp-orig-meta");
    dispDestName = document.getElementById("disp-dest-name");
    dispDestMeta = document.getElementById("disp-dest-meta");
    dispDuration = document.getElementById("disp-duration");
    dispDepTime = document.getElementById("disp-dep-time");
    dispDepDate = document.getElementById("disp-dep-date");
    mathGuideBox = document.getElementById("math-guide-box");
    dispArrTime = document.getElementById("disp-arr-time");
    btnDayM1 = document.getElementById("btn-day-m1");
    btnDay0 = document.getElementById("btn-day-0");
    btnDayP1 = document.getElementById("btn-day-p1");
    lblDayM1 = document.getElementById("lbl-day-m1");
    lblDay0 = document.getElementById("lbl-day-0");
    lblDayP1 = document.getElementById("lbl-day-p1");
    btnDispatch = document.getElementById("btn-dispatch");
    titleModal = document.getElementById("title-modal");
    btnStart = document.getElementById("btn-start");
    endModal = document.getElementById("end-modal");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endSubtitle = document.getElementById("end-subtitle");
    endScore = document.getElementById("end-score");
    endAccuracy = document.getElementById("end-accuracy");
    endIdl = document.getElementById("end-idl");
    btnEndCta = document.getElementById("btn-end-cta");
    guideOpen = false;
    toastTimeout = null;
    lastClockMinuteKey = "";
    constructor(controller, sound) {
      this.controller = controller;
      this.sound = sound;
      this.buildWorldClocks();
      this.bindControls();
      this.controller.on("stateChanged", () => this.renderAll());
      this.controller.on("clockTick", () => this.renderLiveTimersAndClocks());
      this.controller.on("toast", (evt) => this.showToast(evt));
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START SHIFT";
      this.renderAll();
    }
    buildWorldClocks() {
      this.clocksStrip.innerHTML = "";
      this.clockCells = [];
      for (const offset of ORDERED_ZONES) {
        const cell = document.createElement("div");
        cell.className = "clock-cell";
        if (offset === 12) cell.classList.add("idl-edge");
        const z = document.createElement("span");
        z.className = "clock-zone";
        z.textContent = offset === 0 ? "\xB10" : offset > 0 ? `+${offset}` : `${offset}`;
        const t = document.createElement("span");
        t.className = "clock-time";
        t.textContent = "12";
        cell.appendChild(z);
        cell.appendChild(t);
        cell.addEventListener("pointerenter", () => this.controller.setHighlightedZone(offset));
        cell.addEventListener("pointerleave", () => this.controller.setHighlightedZone(null));
        cell.addEventListener("click", () => {
          const next = this.controller.highlightedZoneOffset === offset ? null : offset;
          this.controller.setHighlightedZone(next);
          this.sound.play("tick", 0.45);
        });
        this.clocksStrip.appendChild(cell);
        this.clockCells.push({ offset, el: cell, timeEl: t });
      }
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.controller.startNewGame();
      });
      this.btnEndCta.addEventListener("click", () => {
        if (this.controller.screen === "shift_complete") {
          this.controller.startShift(this.controller.shiftNumber + 1);
        } else {
          this.controller.startNewGame();
        }
      });
      this.btnGuide.addEventListener("click", () => {
        this.guideOpen = !this.guideOpen;
        this.btnGuide.classList.toggle("active", this.guideOpen);
        this.mathGuideBox.classList.toggle("open", this.guideOpen);
        this.sound.play("tick", 0.5);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.btnMute.textContent = muted ? "MUTED" : "AUDIO ON";
      });
      document.getElementById("btn-hr-m6").addEventListener("click", () => this.controller.adjustInputHour(-6));
      document.getElementById("btn-hr-m1").addEventListener("click", () => this.controller.adjustInputHour(-1));
      document.getElementById("btn-hr-p1").addEventListener("click", () => this.controller.adjustInputHour(1));
      document.getElementById("btn-hr-p6").addEventListener("click", () => this.controller.adjustInputHour(6));
      const bindDay = (btn, delta) => {
        btn.addEventListener("click", () => this.controller.setInputDayDelta(delta));
      };
      bindDay(this.btnDayM1, -1);
      bindDay(this.btnDay0, 0);
      bindDay(this.btnDayP1, 1);
      this.btnDispatch.addEventListener("click", () => {
        this.controller.submitDispatch();
      });
      window.addEventListener("keydown", (e) => {
        if (this.controller.screen === "title") {
          if ((e.key === "Enter" || e.key === " ") && !this.btnStart.disabled) {
            e.preventDefault();
            this.controller.startNewGame();
          }
          return;
        }
        if (this.controller.screen !== "playing") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.btnEndCta.click();
          }
          return;
        }
        if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
          e.preventDefault();
          this.controller.adjustInputHour(1);
        } else if (e.key === "ArrowLeft" || e.key === "-") {
          e.preventDefault();
          this.controller.adjustInputHour(-1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          this.controller.adjustInputHour(6);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          this.controller.adjustInputHour(-6);
        } else if (e.key === "1") {
          this.controller.setInputDayDelta(-1);
        } else if (e.key === "2") {
          this.controller.setInputDayDelta(0);
        } else if (e.key === "3") {
          this.controller.setInputDayDelta(1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          this.controller.submitDispatch();
        } else if (e.key === "Tab") {
          e.preventDefault();
          this.controller.cycleSelectedFlight();
        } else if (e.key.toLowerCase() === "m") {
          const muted = this.sound.toggleMute();
          this.btnMute.textContent = muted ? "MUTED" : "AUDIO ON";
        }
      });
    }
    showToast(evt) {
      this.toastEl.textContent = evt.text;
      this.toastEl.className = `visible ${evt.tone}`;
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
      }, 3400);
    }
    renderAll() {
      const c = this.controller;
      this.uiRoot.classList.toggle("title-mode", c.screen === "title");
      this.titleModal.classList.toggle("hidden", c.screen !== "title");
      this.endModal.classList.toggle("hidden", c.screen !== "shift_complete" && c.screen !== "gameover");
      if (c.screen === "shift_complete") {
        this.endKicker.textContent = `SHIFT ${c.shiftNumber} COMPLETE \xB7 ${c.shiftConfig.name.toUpperCase()}`;
        this.endTitle.textContent = "TOWER CLEARED";
        this.endSubtitle.textContent = `High Score: ${c.highScore.toLocaleString()} \xB7 Ready for heavier global traffic?`;
        this.btnEndCta.textContent = `START SHIFT ${c.shiftNumber + 1}`;
        this.renderEndStats();
      } else if (c.screen === "gameover") {
        this.endKicker.textContent = "REPUTATION DEPLETED \xB7 RIVAL POACHING";
        this.endTitle.textContent = "OPERATIONS SUSPENDED";
        this.endSubtitle.textContent = `High Score: ${c.highScore.toLocaleString()} \xB7 Re-sync the meridians and try again.`;
        this.btnEndCta.textContent = "NEW SHIFT";
        this.renderEndStats();
      }
      this.hudShift.textContent = `SHIFT ${c.shiftNumber} \xB7 ${c.completedInShift}/${c.shiftConfig.targetFlights}`;
      this.hudScore.textContent = c.score.toLocaleString();
      this.hudStreak.textContent = `${c.streak}\xD7`;
      this.hudRepVal.textContent = `${Math.round(c.reputation)}%`;
      this.hudRepFill.style.width = `${Math.max(0, Math.min(100, c.reputation))}%`;
      this.hudRepFill.className = `rep-fill ${c.reputation <= 30 ? "crit" : c.reputation <= 60 ? "warn" : ""}`;
      const hazardActive = c.screen === "playing" && (c.rebookAlerts.length > 0 || c.reputation <= 30);
      this.hazardVignette.classList.toggle("active", hazardActive);
      this.renderQueue();
      this.renderDispatchConsole();
      this.renderLiveTimersAndClocks();
    }
    renderEndStats() {
      const c = this.controller;
      const total = c.stats.perfect + c.stats.missed;
      const acc = total > 0 ? Math.round(c.stats.perfect / total * 100) : 100;
      this.endScore.textContent = c.score.toLocaleString();
      this.endAccuracy.textContent = `${acc}%`;
      this.endIdl.textContent = String(c.stats.idlCrossed);
    }
    renderQueue() {
      const c = this.controller;
      const totalItems = c.queue.length + c.rebookAlerts.length;
      this.queueCount.textContent = `${totalItems} ACTIVE`;
      this.flightQueueEl.innerHTML = "";
      for (const alert of c.rebookAlerts) {
        const card = document.createElement("div");
        card.className = "rebook-card";
        const title = document.createElement("div");
        title.className = "rebook-title";
        title.innerHTML = `<span>\u26A0 REBOOK ${alert.callsign} (${alert.origin.code}\u2192${alert.dest.code})</span><span data-rb-timer="${alert.id}">${Math.ceil(alert.timeLeft)}s</span>`;
        const choices = document.createElement("div");
        choices.className = "rebook-choices";
        alert.options.forEach((opt, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rebook-btn";
          btn.textContent = opt.label;
          btn.addEventListener("click", () => this.controller.resolveRebook(alert.id, idx));
          choices.appendChild(btn);
        });
        card.appendChild(title);
        card.appendChild(choices);
        this.flightQueueEl.appendChild(card);
      }
      if (c.queue.length === 0 && c.rebookAlerts.length === 0) {
        const empty = document.createElement("div");
        empty.className = "queue-empty";
        empty.textContent = "Scanning radar for next departure...";
        this.flightQueueEl.appendChild(empty);
        return;
      }
      for (const flight of c.queue) {
        const card = document.createElement("div");
        card.className = `flight-card${flight.id === c.selectedFlightId ? " selected" : ""}${flight.isVip ? " vip" : ""}`;
        card.addEventListener("click", () => this.controller.selectFlight(flight.id));
        const top = document.createElement("div");
        top.className = "flight-card-top";
        const left = document.createElement("div");
        left.innerHTML = `<span class="flight-code">${flight.callsign}</span> <span class="flight-route">${flight.origin.code} \u2192 ${flight.dest.code}</span>`;
        const badges = document.createElement("div");
        badges.style.display = "flex";
        badges.style.gap = "4px";
        if (flight.isVip) {
          badges.innerHTML += `<span class="badge vip">VIP</span>`;
        }
        if (flight.idlCrossing !== "none") {
          badges.innerHTML += `<span class="badge idl">180\xB0 IDL</span>`;
        }
        top.appendChild(left);
        top.appendChild(badges);
        const bar = document.createElement("div");
        bar.className = "timer-bar";
        const fill = document.createElement("div");
        fill.className = "timer-fill";
        fill.dataset.flightTimer = flight.id;
        const pct = Math.max(0, Math.min(100, flight.timeLeft / flight.maxTime * 100));
        fill.style.width = `${pct}%`;
        if (pct < 25) fill.classList.add("crit");
        else if (pct < 50) fill.classList.add("warn");
        bar.appendChild(fill);
        card.appendChild(top);
        card.appendChild(bar);
        this.flightQueueEl.appendChild(card);
      }
    }
    renderDispatchConsole() {
      const c = this.controller;
      const f = c.getSelectedFlight();
      for (const cell of this.clockCells) {
        cell.el.classList.toggle("highlight-orig", f !== null && cell.offset === f.origin.utcOffset);
        cell.el.classList.toggle("highlight-dest", f !== null && cell.offset === f.dest.utcOffset);
      }
      if (!f) {
        this.consoleFlightId.textContent = "AWAITING FLIGHT SELECTION";
        this.consoleBadges.innerHTML = "";
        this.dispOrigName.textContent = "\u2014";
        this.dispOrigMeta.textContent = "\u2014";
        this.dispDestName.textContent = "\u2014";
        this.dispDestMeta.textContent = "\u2014";
        this.dispDuration.textContent = "0h";
        this.dispDepTime.textContent = "--:00";
        this.dispDepDate.textContent = "---";
        this.btnDispatch.disabled = true;
        return;
      }
      this.consoleFlightId.textContent = `FLIGHT ${f.callsign} \xB7 SET LOCAL ARRIVAL`;
      let badgeHtml = "";
      if (f.isVip) badgeHtml += `<span class="badge vip">VIP 2\xD7 BONUS</span> `;
      if (f.idlCrossing === "east") {
        badgeHtml += `<span class="badge idl">IDL EASTBOUND (-1 DAY)</span>`;
      } else if (f.idlCrossing === "west") {
        badgeHtml += `<span class="badge idl">IDL WESTBOUND (+1 DAY)</span>`;
      }
      this.consoleBadges.innerHTML = badgeHtml;
      this.dispOrigName.textContent = `${f.origin.city} (${f.origin.code})`;
      this.dispOrigMeta.textContent = `${formatLongitude(f.origin.zoneLon)} \xB7 ${formatUtcOffset(f.origin.utcOffset)}`;
      this.dispDestName.textContent = `${f.dest.city} (${f.dest.code})`;
      this.dispDestMeta.textContent = `${formatLongitude(f.dest.zoneLon)} \xB7 ${formatUtcOffset(f.dest.utcOffset)}`;
      this.dispDuration.textContent = `\u2708 ${f.durationHours}h`;
      this.dispDepTime.textContent = formatHour(f.depHour);
      this.dispDepDate.textContent = formatDayIndex(f.depDayIndex);
      this.dispArrTime.textContent = formatHour(c.inputHour);
      this.lblDayM1.textContent = formatDayIndex(f.depDayIndex - 1);
      this.lblDay0.textContent = formatDayIndex(f.depDayIndex);
      this.lblDayP1.textContent = formatDayIndex(f.depDayIndex + 1);
      this.btnDayM1.classList.toggle("selected", c.inputDayDelta === -1);
      this.btnDay0.classList.toggle("selected", c.inputDayDelta === 0);
      this.btnDayP1.classList.toggle("selected", c.inputDayDelta === 1);
      this.btnDispatch.disabled = false;
      const offsetDiff = f.dest.utcOffset - f.origin.utcOffset;
      const diffSign = offsetDiff >= 0 ? `+${offsetDiff}h` : `${offsetDiff}h`;
      const idlHint = f.idlCrossing === "east" ? " \xB7 Pacific IDL Eastbound: subtract 1 calendar day!" : f.idlCrossing === "west" ? " \xB7 Pacific IDL Westbound: add 1 calendar day!" : "";
      this.mathGuideBox.textContent = `15\xB0 RULE: ${formatUtcOffset(f.dest.utcOffset)} \u2212 (${formatUtcOffset(f.origin.utcOffset)}) = ${diffSign} zone shift \u2192 Start at ${formatHour(f.depHour)}, apply ${diffSign}, then add +${f.durationHours}h flight time.${idlHint}`;
    }
    renderLiveTimersAndClocks() {
      const c = this.controller;
      const h = Math.floor(c.utcHours);
      const m = Math.floor((c.utcHours - h) * 60);
      const minuteKey = `${h}:${m}`;
      if (minuteKey !== this.lastClockMinuteKey) {
        this.lastClockMinuteKey = minuteKey;
        this.hudUtc.textContent = `${h < 10 ? "0" : ""}${h}:${m < 10 ? "0" : ""}${m} UTC`;
        for (const cell of this.clockCells) {
          const localH = ((h + cell.offset) % 24 + 24) % 24;
          cell.timeEl.textContent = `${localH < 10 ? "0" : ""}${localH}`;
          const isDay = localH >= 6 && localH < 18;
          cell.el.classList.toggle("day", isDay);
          cell.el.classList.toggle("night", !isDay);
        }
      }
      for (const flight of c.queue) {
        const fill = this.flightQueueEl.querySelector(`[data-flight-timer="${flight.id}"]`);
        if (fill) {
          const pct = Math.max(0, Math.min(100, flight.timeLeft / flight.maxTime * 100));
          fill.style.width = `${pct}%`;
          fill.className = `timer-fill${pct < 25 ? " crit" : pct < 50 ? " warn" : ""}`;
        }
      }
      for (const alert of c.rebookAlerts) {
        const el = this.flightQueueEl.querySelector(`[data-rb-timer="${alert.id}"]`);
        if (el) {
          el.textContent = `${Math.max(0, Math.ceil(alert.timeLeft))}s`;
        }
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const sound = new SoundManager();
    void sound.init();
    const controller = new GameController(sound);
    void controller.hydrateSave();
    const hud = new HudOverlay(controller, sound);
    const mapScene = new WorldMapScene();
    mapScene.setController(controller);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#050c18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [mapScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    controller.once("sceneReady", () => {
      hud.markSceneReady();
    });
    window.game = {
      get state() {
        return {
          screen: controller.screen,
          score: controller.score,
          highScore: controller.highScore,
          lives: Math.max(0, Math.ceil(controller.reputation / 20)),
          reputation: controller.reputation,
          shift: controller.shiftNumber,
          streak: controller.streak,
          queueCount: controller.queue.length,
          rebookCount: controller.rebookAlerts.length,
          player: {
            selectedFlightId: controller.selectedFlightId,
            inputHour: controller.inputHour,
            inputDayDelta: controller.inputDayDelta
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds * 30));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          controller.step(dt);
        }
        hud.renderAll();
      },
      pause() {
        controller.paused = true;
      },
      resume() {
        controller.paused = false;
      },
      startShift(shiftNum) {
        if (shiftNum && shiftNum > 1) {
          controller.startShift(shiftNum);
        } else {
          controller.startNewGame();
        }
      },
      solveSelected() {
        return controller.solveSelected();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhuc1lXQy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NvdW5kTWFuYWdlci50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL3dvcmxkRGF0YS50cyIsICIuLi9zcmMvZ2FtZS9HYW1lQ29udHJvbGxlci50cyIsICIuLi9zcmMvZ2FtZS9Xb3JsZE1hcFNjZW5lLnRzIiwgIi4uL3NyYy91aS9IdWRPdmVybGF5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuL2F1ZGlvL3NvdW5kTWFuYWdlcic7XG5pbXBvcnQgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vZ2FtZS9HYW1lQ29udHJvbGxlcic7XG5pbXBvcnQgeyBXb3JsZE1hcFNjZW5lIH0gZnJvbSAnLi9nYW1lL1dvcmxkTWFwU2NlbmUnO1xuaW1wb3J0IHsgSHVkT3ZlcmxheSB9IGZyb20gJy4vdWkvSHVkT3ZlcmxheSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBQaGFzZXIgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZE1hbmFnZXIoKTtcbiAgdm9pZCBzb3VuZC5pbml0KCk7XG5cbiAgY29uc3QgY29udHJvbGxlciA9IG5ldyBHYW1lQ29udHJvbGxlcihzb3VuZCk7XG4gIHZvaWQgY29udHJvbGxlci5oeWRyYXRlU2F2ZSgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRPdmVybGF5KGNvbnRyb2xsZXIsIHNvdW5kKTtcbiAgY29uc3QgbWFwU2NlbmUgPSBuZXcgV29ybGRNYXBTY2VuZSgpO1xuICBtYXBTY2VuZS5zZXRDb250cm9sbGVyKGNvbnRyb2xsZXIpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA1MGMxOCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW21hcFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICBjb250cm9sbGVyLm9uY2UoJ3NjZW5lUmVhZHknLCAoKSA9PiB7XG4gICAgaHVkLm1hcmtTY2VuZVJlYWR5KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGYtcGxheXRlc3QgJiBhdXRvbWF0ZWQgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IGNvbnRyb2xsZXIuc2NyZWVuLFxuICAgICAgICBzY29yZTogY29udHJvbGxlci5zY29yZSxcbiAgICAgICAgaGlnaFNjb3JlOiBjb250cm9sbGVyLmhpZ2hTY29yZSxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbChjb250cm9sbGVyLnJlcHV0YXRpb24gLyAyMCkpLFxuICAgICAgICByZXB1dGF0aW9uOiBjb250cm9sbGVyLnJlcHV0YXRpb24sXG4gICAgICAgIHNoaWZ0OiBjb250cm9sbGVyLnNoaWZ0TnVtYmVyLFxuICAgICAgICBzdHJlYWs6IGNvbnRyb2xsZXIuc3RyZWFrLFxuICAgICAgICBxdWV1ZUNvdW50OiBjb250cm9sbGVyLnF1ZXVlLmxlbmd0aCxcbiAgICAgICAgcmVib29rQ291bnQ6IGNvbnRyb2xsZXIucmVib29rQWxlcnRzLmxlbmd0aCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgc2VsZWN0ZWRGbGlnaHRJZDogY29udHJvbGxlci5zZWxlY3RlZEZsaWdodElkLFxuICAgICAgICAgIGlucHV0SG91cjogY29udHJvbGxlci5pbnB1dEhvdXIsXG4gICAgICAgICAgaW5wdXREYXlEZWx0YTogY29udHJvbGxlci5pbnB1dERheURlbHRhLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiAzMCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29udHJvbGxlci5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIGh1ZC5yZW5kZXJBbGwoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgY29udHJvbGxlci5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgY29udHJvbGxlci5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0U2hpZnQoc2hpZnROdW0/OiBudW1iZXIpIHtcbiAgICAgIGlmIChzaGlmdE51bSAmJiBzaGlmdE51bSA+IDEpIHtcbiAgICAgICAgY29udHJvbGxlci5zdGFydFNoaWZ0KHNoaWZ0TnVtKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnRyb2xsZXIuc3RhcnROZXdHYW1lKCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBzb2x2ZVNlbGVjdGVkKCkge1xuICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuc29sdmVTZWxlY3RlZCgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd0aWNrJ1xuICB8ICdzZWxlY3QnXG4gIHwgJ2Rpc3BhdGNoJ1xuICB8ICdpZGwnXG4gIHwgJ2Vycm9yJ1xuICB8ICdyZWJvb2snXG4gIHwgJ3ZpcCdcbiAgfCAnc2hpZnRfY2xlYXInO1xuXG5leHBvcnQgY2xhc3MgU291bmRNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkYXRlbGluZV9kaXNwYXRjaF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby90b3dlcl9iZ20ubXAzJyxcbiAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICAgIHNlbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2VsZWN0LndhdicsXG4gICAgICBkaXNwYXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzcGF0Y2gud2F2JyxcbiAgICAgIGlkbDogJ2Fzc2V0cy9hdWRpby9zZnhfaWRsX2Nyb3NzLndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIHJlYm9vazogJ2Fzc2V0cy9hdWRpby9zZnhfcmVib29rLndhdicsXG4gICAgICB2aXA6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpcC53YXYnLFxuICAgICAgc2hpZnRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWZ0X2NsZWFyLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgdm9sdW1lID0gMC43KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBBaXJwb3J0SHViLCBGbGlnaHRSZXF1ZXN0LCBJZGxEaXJlY3Rpb24sIFNoaWZ0Q29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgSFVCUzogQWlycG9ydEh1YltdID0gW1xuICB7IGlkOiAnTEhSJywgY29kZTogJ0xIUicsIGNpdHk6ICdMb25kb24nLCBsYXQ6IDUxLjUsIGxvbjogLTAuMSwgem9uZUxvbjogMCwgdXRjT2Zmc2V0OiAwIH0sXG4gIHsgaWQ6ICdDQUknLCBjb2RlOiAnQ0FJJywgY2l0eTogJ0NhaXJvJywgbGF0OiAzMC4wLCBsb246IDMxLjIsIHpvbmVMb246IDMwLCB1dGNPZmZzZXQ6IDIgfSxcbiAgeyBpZDogJ0RYQicsIGNvZGU6ICdEWEInLCBjaXR5OiAnRHViYWknLCBsYXQ6IDI1LjIsIGxvbjogNTUuMywgem9uZUxvbjogNjAsIHV0Y09mZnNldDogNCB9LFxuICB7IGlkOiAnUkdOJywgY29kZTogJ1JHTicsIGNpdHk6ICdZYW5nb24nLCBsYXQ6IDE2LjgsIGxvbjogOTYuMSwgem9uZUxvbjogOTAsIHV0Y09mZnNldDogNiB9LFxuICB7IGlkOiAnSE5EJywgY29kZTogJ0hORCcsIGNpdHk6ICdUb2t5bycsIGxhdDogMzUuNiwgbG9uOiAxMzkuNywgem9uZUxvbjogMTM1LCB1dGNPZmZzZXQ6IDkgfSxcbiAgeyBpZDogJ1NZRCcsIGNvZGU6ICdTWUQnLCBjaXR5OiAnU3lkbmV5JywgbGF0OiAtMzMuOSwgbG9uOiAxNTEuMiwgem9uZUxvbjogMTUwLCB1dGNPZmZzZXQ6IDEwIH0sXG4gIHsgaWQ6ICdBS0wnLCBjb2RlOiAnQUtMJywgY2l0eTogJ0F1Y2tsYW5kJywgbGF0OiAtMzYuOCwgbG9uOiAxNzQuOCwgem9uZUxvbjogMTgwLCB1dGNPZmZzZXQ6IDEyIH0sXG4gIHsgaWQ6ICdITkwnLCBjb2RlOiAnSE5MJywgY2l0eTogJ0hvbm9sdWx1JywgbGF0OiAyMS4zLCBsb246IC0xNTcuOCwgem9uZUxvbjogLTE1MCwgdXRjT2Zmc2V0OiAtMTAgfSxcbiAgeyBpZDogJ1NGTycsIGNvZGU6ICdTRk8nLCBjaXR5OiAnU2FuIEZyYW5jaXNjbycsIGxhdDogMzcuNywgbG9uOiAtMTIyLjQsIHpvbmVMb246IC0xMjAsIHV0Y09mZnNldDogLTggfSxcbiAgeyBpZDogJ0pGSycsIGNvZGU6ICdKRksnLCBjaXR5OiAnTmV3IFlvcmsnLCBsYXQ6IDQwLjcsIGxvbjogLTc0LjAsIHpvbmVMb246IC03NSwgdXRjT2Zmc2V0OiAtNSB9LFxuICB7IGlkOiAnR0lHJywgY29kZTogJ0dJRycsIGNpdHk6ICdSaW8gZGUgSmFuZWlybycsIGxhdDogLTIyLjksIGxvbjogLTQzLjIsIHpvbmVMb246IC00NSwgdXRjT2Zmc2V0OiAtMyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEhVQl9NQVA6IFJlY29yZDxzdHJpbmcsIEFpcnBvcnRIdWI+ID0gT2JqZWN0LmZyb21FbnRyaWVzKEhVQlMubWFwKChoKSA9PiBbaC5pZCwgaF0pKTtcblxuLy8gTWFwIHByb2plY3Rpb246IGxlZnQgZWRnZSA9IC0zMFx1MDBCMFcgKG1pZC1BdGxhbnRpYyksIHJpZ2h0IGVkZ2UgPSAtMzBcdTAwQjBXICgrMzMwXHUwMEIwRSkuXG4vLyBUaGlzIHBsYWNlcyAwXHUwMEIwIExvbmRvbiBjbGVhbmx5IG9uIHRoZSBsZWZ0LCBBc2lhIGluIHRoZSBjZW50ZXItbGVmdCxcbi8vIHRoZSAxODBcdTAwQjAgSW50ZXJuYXRpb25hbCBEYXRlIExpbmUgcmlnaHQgZG93biB0aGUgbWlkZGxlIG9mIHRoZSBQYWNpZmljICh1ID0gMjEwLzM2MCA9IDAuNTgzMyksXG4vLyBhbmQgdGhlIEFtZXJpY2FzIGNsZWFubHkgb24gdGhlIHJpZ2h0IHdpdGhvdXQgc3BsaXR0aW5nIGFueSBjb250aW5lbnQhXG5leHBvcnQgY29uc3QgTUFQX0xFRlRfTE9OID0gLTMwO1xuXG5leHBvcnQgZnVuY3Rpb24gbG9uVG9Ob3JtWChsb246IG51bWJlcik6IG51bWJlciB7XG4gIGxldCBzaGlmdGVkID0gbG9uIC0gTUFQX0xFRlRfTE9OO1xuICB3aGlsZSAoc2hpZnRlZCA8IDApIHNoaWZ0ZWQgKz0gMzYwO1xuICB3aGlsZSAoc2hpZnRlZCA+PSAzNjApIHNoaWZ0ZWQgLT0gMzYwO1xuICByZXR1cm4gc2hpZnRlZCAvIDM2MDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGxhdFRvTm9ybVkobGF0OiBudW1iZXIpOiBudW1iZXIge1xuICAvLyBDbGFtcCBsYXRpdHVkZSB0byBbLTYyLCA3Nl0gZm9yIHNsZWVrIHdvcmxkIG1hcCBmcmFtaW5nXG4gIGNvbnN0IG1heExhdCA9IDc2O1xuICBjb25zdCBtaW5MYXQgPSAtNjA7XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChtaW5MYXQsIE1hdGgubWluKG1heExhdCwgbGF0KSk7XG4gIHJldHVybiAobWF4TGF0IC0gY2xhbXBlZCkgLyAobWF4TGF0IC0gbWluTGF0KTtcbn1cblxuLy8gMjQgVGltZSBab25lcyBvcmRlcmVkIGxlZnQtdG8tcmlnaHQgbWF0Y2hpbmcgTUFQX0xFRlRfTE9OID0gLTMwXHUwMEIwICgtMmgpOlxuLy8gVVRDLTIsIFVUQy0xLCBVVEMrMCwgVVRDKzEgLi4uIFVUQysxMiB8IFtJREwgMTgwXHUwMEIwXSB8IFVUQy0xMSwgVVRDLTEwIC4uLiBVVEMtM1xuZXhwb3J0IGNvbnN0IE9SREVSRURfWk9ORVM6IG51bWJlcltdID0gW1xuICAtMiwgLTEsIDAsIDEsIDIsIDMsIDQsIDUsIDYsIDcsIDgsIDksIDEwLCAxMSwgMTIsXG4gIC0xMSwgLTEwLCAtOSwgLTgsIC03LCAtNiwgLTUsIC00LCAtMyxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRVdGNPZmZzZXQob2Zmc2V0OiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAob2Zmc2V0ID09PSAwKSByZXR1cm4gJ1VUQ1x1MDBCMTAnO1xuICByZXR1cm4gb2Zmc2V0ID4gMCA/IGBVVEMrJHtvZmZzZXR9YCA6IGBVVEMke29mZnNldH1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0TG9uZ2l0dWRlKHpvbmVMb246IG51bWJlcik6IHN0cmluZyB7XG4gIGlmICh6b25lTG9uID09PSAwKSByZXR1cm4gJzBcdTAwQjAnO1xuICBpZiAoTWF0aC5hYnMoem9uZUxvbikgPT09IDE4MCkgcmV0dXJuICcxODBcdTAwQjAnO1xuICByZXR1cm4gem9uZUxvbiA+IDAgPyBgJHt6b25lTG9ufVx1MDBCMEVgIDogYCR7TWF0aC5hYnMoem9uZUxvbil9XHUwMEIwV2A7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIb3VyKGhvdXI6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGggPSAoKE1hdGgucm91bmQoaG91cikgJSAyNCkgKyAyNCkgJSAyNDtcbiAgcmV0dXJuIGAke2ggPCAxMCA/ICcwJyA6ICcnfSR7aH06MDBgO1xufVxuXG5jb25zdCBNT05USF9EQVlTID0gW1xuICAnTWF5IDEyJywgJ01heSAxMycsICdNYXkgMTQnLCAnTWF5IDE1JywgJ01heSAxNicsICdNYXkgMTcnLCAnTWF5IDE4JywgJ01heSAxOScsICdNYXkgMjAnLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdERheUluZGV4KGRheUluZGV4OiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNT05USF9EQVlTLmxlbmd0aCAtIDEsIGRheUluZGV4ICsgMikpO1xuICByZXR1cm4gTU9OVEhfREFZU1tpZHhdID8/IGBNYXkgJHsxNCArIGRheUluZGV4fWA7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQXJyaXZhbFJlc3VsdCB7XG4gIGFyckhvdXI6IG51bWJlcjtcbiAgZGF5RGVsdGE6IC0xIHwgMCB8IDE7XG4gIHJhd0RheURlbHRhOiBudW1iZXI7XG4gIGlkbENyb3NzaW5nOiBJZGxEaXJlY3Rpb247XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkZXRlY3RJZGxDcm9zc2luZyhvcmlnaW46IEFpcnBvcnRIdWIsIGRlc3Q6IEFpcnBvcnRIdWIpOiBJZGxEaXJlY3Rpb24ge1xuICAvLyBDaGVjayBzaG9ydGVzdCBncmVhdC1jaXJjbGUgbG9uZ2l0dWRlIGRlbHRhXG4gIGNvbnN0IGRpcmVjdEVhc3QgPSAoKGRlc3QubG9uIC0gb3JpZ2luLmxvbikgKyAzNjApICUgMzYwO1xuICBjb25zdCBkaXJlY3RXZXN0ID0gKChvcmlnaW4ubG9uIC0gZGVzdC5sb24pICsgMzYwKSAlIDM2MDtcblxuICBpZiAoZGlyZWN0RWFzdCA8PSBkaXJlY3RXZXN0KSB7XG4gICAgLy8gVHJhdmVsaW5nIEVhc3Rib3VuZDogY3Jvc3NlcyAxODBcdTAwQjAgaWYgb3JpZ2luLmxvbiA+IDAgYW5kIGRlc3QubG9uIDwgMCAob3Igc3VtIGNyb3NzZXMgMTgwKVxuICAgIGlmIChvcmlnaW4ubG9uID4gMCAmJiBkZXN0LmxvbiA8IDAgJiYgb3JpZ2luLmxvbiArIGRpcmVjdEVhc3QgPj0gMTgwKSB7XG4gICAgICByZXR1cm4gJ2Vhc3QnO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICAvLyBUcmF2ZWxpbmcgV2VzdGJvdW5kOiBjcm9zc2VzIDE4MFx1MDBCMCBpZiBvcmlnaW4ubG9uIDwgMCBhbmQgZGVzdC5sb24gPiAwXG4gICAgaWYgKG9yaWdpbi5sb24gPCAwICYmIGRlc3QubG9uID4gMCAmJiBvcmlnaW4ubG9uIC0gZGlyZWN0V2VzdCA8PSAtMTgwKSB7XG4gICAgICByZXR1cm4gJ3dlc3QnO1xuICAgIH1cbiAgfVxuICByZXR1cm4gJ25vbmUnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2FsY3VsYXRlQXJyaXZhbChcbiAgb3JpZ2luOiBBaXJwb3J0SHViLFxuICBkZXN0OiBBaXJwb3J0SHViLFxuICBkZXBIb3VyOiBudW1iZXIsXG4gIGR1cmF0aW9uSG91cnM6IG51bWJlcixcbik6IEFycml2YWxSZXN1bHQge1xuICAvLyBFeGFjdCBVVEMgbWF0aDpcbiAgLy8gZGVwVXRjID0gZGVwSG91ciAtIG9yaWdpbi51dGNPZmZzZXRcbiAgLy8gYXJyVXRjID0gZGVwVXRjICsgZHVyYXRpb25Ib3Vyc1xuICAvLyBhcnJMb2NhbCA9IGFyclV0YyArIGRlc3QudXRjT2Zmc2V0XG4gIGNvbnN0IGFyckxvY2FsVG90YWwgPSBkZXBIb3VyIC0gb3JpZ2luLnV0Y09mZnNldCArIGR1cmF0aW9uSG91cnMgKyBkZXN0LnV0Y09mZnNldDtcbiAgY29uc3QgcmF3RGF5RGVsdGEgPSBNYXRoLmZsb29yKGFyckxvY2FsVG90YWwgLyAyNCk7XG4gIGNvbnN0IGFyckhvdXIgPSAoKGFyckxvY2FsVG90YWwgJSAyNCkgKyAyNCkgJSAyNDtcbiAgY29uc3QgZGF5RGVsdGEgPSBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgcmF3RGF5RGVsdGEpKSBhcyAtMSB8IDAgfCAxO1xuICBjb25zdCBpZGxDcm9zc2luZyA9IGRldGVjdElkbENyb3NzaW5nKG9yaWdpbiwgZGVzdCk7XG4gIHJldHVybiB7IGFyckhvdXIsIGRheURlbHRhLCByYXdEYXlEZWx0YSwgaWRsQ3Jvc3NpbmcgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGVzdGltYXRlRmxpZ2h0RHVyYXRpb24ob3JpZ2luOiBBaXJwb3J0SHViLCBkZXN0OiBBaXJwb3J0SHViKTogbnVtYmVyIHtcbiAgY29uc3QgZExhdCA9IChkZXN0LmxhdCAtIG9yaWdpbi5sYXQpICogTWF0aC5QSSAvIDE4MDtcbiAgbGV0IGRMb25EZWcgPSBNYXRoLmFicyhkZXN0LmxvbiAtIG9yaWdpbi5sb24pO1xuICBpZiAoZExvbkRlZyA+IDE4MCkgZExvbkRlZyA9IDM2MCAtIGRMb25EZWc7XG4gIGNvbnN0IGRMb24gPSBkTG9uRGVnICogTWF0aC5QSSAvIDE4MDtcbiAgY29uc3QgbGF0MSA9IG9yaWdpbi5sYXQgKiBNYXRoLlBJIC8gMTgwO1xuICBjb25zdCBsYXQyID0gZGVzdC5sYXQgKiBNYXRoLlBJIC8gMTgwO1xuICBjb25zdCBhID0gTWF0aC5zaW4oZExhdCAvIDIpICoqIDIgKyBNYXRoLmNvcyhsYXQxKSAqIE1hdGguY29zKGxhdDIpICogTWF0aC5zaW4oZExvbiAvIDIpICoqIDI7XG4gIGNvbnN0IGttID0gNjM3MSAqIDIgKiBNYXRoLmF0YW4yKE1hdGguc3FydChhKSwgTWF0aC5zcXJ0KDEgLSBhKSk7XG4gIHJldHVybiBNYXRoLm1heCg0LCBNYXRoLm1pbigxNSwgTWF0aC5yb3VuZChrbSAvIDgzMCkpKTtcbn1cblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRDb25maWdbXSA9IFtcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAxLFxuICAgIG5hbWU6ICdQYWNpZmljIERhd24nLFxuICAgIHRhcmdldEZsaWdodHM6IDQsXG4gICAgbWF4Q29uY3VycmVudDogMixcbiAgICBzcGF3bkludGVydmFsU2VjOiAxMSxcbiAgICBiYXNlVGltZXJTZWM6IDY1LFxuICAgIHZpcENoYW5jZTogMC4wLFxuICAgIGlkbENoYW5jZTogMC41LFxuICAgIGh1YlBvb2w6IFsnTEhSJywgJ1JHTicsICdITkQnLCAnU0ZPJ10sXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogMixcbiAgICBuYW1lOiAnTWVyaWRpYW4gUnVzaCcsXG4gICAgdGFyZ2V0RmxpZ2h0czogNSxcbiAgICBtYXhDb25jdXJyZW50OiAzLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDEwLFxuICAgIGJhc2VUaW1lclNlYzogNTYsXG4gICAgdmlwQ2hhbmNlOiAwLjI4LFxuICAgIGlkbENoYW5jZTogMC41NSxcbiAgICBodWJQb29sOiBbJ0xIUicsICdSR04nLCAnSE5EJywgJ1NGTycsICdTWUQnLCAnSE5MJywgJ0pGSyddLFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDMsXG4gICAgbmFtZTogJ0RhdGUgTGluZSBTdXJnZScsXG4gICAgdGFyZ2V0RmxpZ2h0czogNixcbiAgICBtYXhDb25jdXJyZW50OiAzLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDksXG4gICAgYmFzZVRpbWVyU2VjOiA0OCxcbiAgICB2aXBDaGFuY2U6IDAuMzUsXG4gICAgaWRsQ2hhbmNlOiAwLjY1LFxuICAgIGh1YlBvb2w6IFsnTEhSJywgJ0NBSScsICdEWEInLCAnUkdOJywgJ0hORCcsICdTWUQnLCAnQUtMJywgJ0hOTCcsICdTRk8nLCAnSkZLJywgJ0dJRyddLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNoaWZ0Q29uZmlnKHNoaWZ0TnVtYmVyOiBudW1iZXIpOiBTaGlmdENvbmZpZyB7XG4gIGlmIChzaGlmdE51bWJlciA8PSBTSElGVFMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIFNISUZUU1tzaGlmdE51bWJlciAtIDFdO1xuICB9XG4gIGNvbnN0IGV4dHJhID0gc2hpZnROdW1iZXIgLSBTSElGVFMubGVuZ3RoO1xuICByZXR1cm4ge1xuICAgIHNoaWZ0TnVtYmVyLFxuICAgIG5hbWU6IGBHbG9iYWwgT3BzICR7c2hpZnROdW1iZXJ9YCxcbiAgICB0YXJnZXRGbGlnaHRzOiA2ICsgTWF0aC5taW4oNCwgZXh0cmEpLFxuICAgIG1heENvbmN1cnJlbnQ6IDQsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogTWF0aC5tYXgoNi41LCA5IC0gZXh0cmEgKiAwLjUpLFxuICAgIGJhc2VUaW1lclNlYzogTWF0aC5tYXgoMzYsIDQ4IC0gZXh0cmEgKiAyLjUpLFxuICAgIHZpcENoYW5jZTogMC4zOCxcbiAgICBpZGxDaGFuY2U6IDAuNjgsXG4gICAgaHViUG9vbDogSFVCUy5tYXAoKGgpID0+IGguaWQpLFxuICB9O1xufVxuXG5sZXQgY2FsbHNpZ25Db3VudGVyID0gMTA0O1xuXG4vLyBDdXJhdGVkIG9wZW5pbmcgcm91dGVzIGZvciBTaGlmdCAxIHNvIHRoZSBwbGF5ZXIgaW1tZWRpYXRlbHkgZXhwZXJpZW5jZXNcbi8vIFlhbmdvbiwgVG9reW8sIExvbmRvbiwgYW5kIFNhbiBGcmFuY2lzY28gKyBhbiBpY29uaWMgRGF0ZSBMaW5lIGNyb3NzaW5nIVxuY29uc3QgU0hJRlRfMV9QUkVTRVRTOiBBcnJheTx7IG86IHN0cmluZzsgZDogc3RyaW5nOyBkZXA6IG51bWJlcjsgZHVyOiBudW1iZXIgfT4gPSBbXG4gIHsgbzogJ1JHTicsIGQ6ICdMSFInLCBkZXA6IDEwLCBkdXI6IDExIH0sIC8vIFlhbmdvbiAoKzYpIC0+IExvbmRvbiAoMCksIC02aCArIDExaCA9IDE1OjAwIFNhbWUgRGF5XG4gIHsgbzogJ0hORCcsIGQ6ICdTRk8nLCBkZXA6IDE4LCBkdXI6IDEwIH0sIC8vIFRva3lvICgrOSkgLT4gU0YgKC04KSwgRWFzdCBhY3Jvc3MgSURMISAxOCAtIDE3ICsgMTAgPSAxMTowMCBTYW1lIERheVxuICB7IG86ICdTRk8nLCBkOiAnSE5EJywgZGVwOiAxMywgZHVyOiAxMSB9LCAvLyBTRiAoLTgpIC0+IFRva3lvICgrOSksIFdlc3QgYWNyb3NzIElETCEgMTMgKyAxNyArIDExID0gMTc6MDAgTmV4dCBEYXlcbiAgeyBvOiAnTEhSJywgZDogJ0hORCcsIGRlcDogMTEsIGR1cjogMTIgfSwgLy8gTG9uZG9uICgwKSAtPiBUb2t5byAoKzkpLCArOWggKyAxMmggPSAwODowMCBOZXh0IERheVxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUZsaWdodFJlcXVlc3QoXG4gIHNoaWZ0Q2ZnOiBTaGlmdENvbmZpZyxcbiAgc3Bhd25JbmRleDogbnVtYmVyLFxuICBybmc6ICgpID0+IG51bWJlciA9IE1hdGgucmFuZG9tLFxuKTogRmxpZ2h0UmVxdWVzdCB7XG4gIGNhbGxzaWduQ291bnRlciArPSA3O1xuICBsZXQgb3JpZ2luOiBBaXJwb3J0SHViO1xuICBsZXQgZGVzdDogQWlycG9ydEh1YjtcbiAgbGV0IGRlcEhvdXI6IG51bWJlcjtcbiAgbGV0IGR1cmF0aW9uSG91cnM6IG51bWJlcjtcbiAgbGV0IGlzVmlwID0gZmFsc2U7XG5cbiAgaWYgKHNoaWZ0Q2ZnLnNoaWZ0TnVtYmVyID09PSAxICYmIHNwYXduSW5kZXggPCBTSElGVF8xX1BSRVNFVFMubGVuZ3RoKSB7XG4gICAgY29uc3QgcCA9IFNISUZUXzFfUFJFU0VUU1tzcGF3bkluZGV4XTtcbiAgICBvcmlnaW4gPSBIVUJfTUFQW3Aub107XG4gICAgZGVzdCA9IEhVQl9NQVBbcC5kXTtcbiAgICBkZXBIb3VyID0gcC5kZXA7XG4gICAgZHVyYXRpb25Ib3VycyA9IHAuZHVyO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IHBvb2wgPSBzaGlmdENmZy5odWJQb29sLm1hcCgoaWQpID0+IEhVQl9NQVBbaWRdKTtcbiAgICBjb25zdCB3YW50SWRsID0gcm5nKCkgPCBzaGlmdENmZy5pZGxDaGFuY2U7XG4gICAgbGV0IGJlc3RQYWlyOiBbQWlycG9ydEh1YiwgQWlycG9ydEh1Yl0gPSBbcG9vbFswXSwgcG9vbFsxXV07XG5cbiAgICBmb3IgKGxldCBhdHRlbXB0ID0gMDsgYXR0ZW1wdCA8IDI0OyBhdHRlbXB0KyspIHtcbiAgICAgIGNvbnN0IGEgPSBwb29sW01hdGguZmxvb3Iocm5nKCkgKiBwb29sLmxlbmd0aCldO1xuICAgICAgY29uc3QgYiA9IHBvb2xbTWF0aC5mbG9vcihybmcoKSAqIHBvb2wubGVuZ3RoKV07XG4gICAgICBpZiAoYS5pZCA9PT0gYi5pZCkgY29udGludWU7XG4gICAgICBjb25zdCBpZGwgPSBkZXRlY3RJZGxDcm9zc2luZyhhLCBiKTtcbiAgICAgIGJlc3RQYWlyID0gW2EsIGJdO1xuICAgICAgaWYgKCh3YW50SWRsICYmIGlkbCAhPT0gJ25vbmUnKSB8fCAoIXdhbnRJZGwgJiYgaWRsID09PSAnbm9uZScpKSB7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIG9yaWdpbiA9IGJlc3RQYWlyWzBdO1xuICAgIGRlc3QgPSBiZXN0UGFpclsxXTtcbiAgICBkdXJhdGlvbkhvdXJzID0gZXN0aW1hdGVGbGlnaHREdXJhdGlvbihvcmlnaW4sIGRlc3QpO1xuICAgIGlzVmlwID0gc3Bhd25JbmRleCA+IDAgJiYgcm5nKCkgPCBzaGlmdENmZy52aXBDaGFuY2U7XG5cbiAgICAvLyBQaWNrIGEgZGVwYXJ0dXJlIGhvdXIgdGhhdCBndWFyYW50ZWVzIHJhd0RheURlbHRhIGlzIGNsZWFubHkgaW4gey0xLCAwLCArMX1cbiAgICBjb25zdCB2YWxpZEhvdXJzOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IGggPSAwOyBoIDwgMjQ7IGgrKykge1xuICAgICAgY29uc3QgcmVzID0gY2FsY3VsYXRlQXJyaXZhbChvcmlnaW4sIGRlc3QsIGgsIGR1cmF0aW9uSG91cnMpO1xuICAgICAgaWYgKHJlcy5yYXdEYXlEZWx0YSA+PSAtMSAmJiByZXMucmF3RGF5RGVsdGEgPD0gMSkge1xuICAgICAgICB2YWxpZEhvdXJzLnB1c2goaCk7XG4gICAgICB9XG4gICAgfVxuICAgIGRlcEhvdXIgPSB2YWxpZEhvdXJzLmxlbmd0aCA+IDBcbiAgICAgID8gdmFsaWRIb3Vyc1tNYXRoLmZsb29yKHJuZygpICogdmFsaWRIb3Vycy5sZW5ndGgpXVxuICAgICAgOiAxMjtcbiAgfVxuXG4gIGNvbnN0IGNhbGMgPSBjYWxjdWxhdGVBcnJpdmFsKG9yaWdpbiwgZGVzdCwgZGVwSG91ciwgZHVyYXRpb25Ib3Vycyk7XG4gIGNvbnN0IG1heFRpbWUgPSBpc1ZpcCA/IE1hdGgucm91bmQoc2hpZnRDZmcuYmFzZVRpbWVyU2VjICogMC43OCkgOiBzaGlmdENmZy5iYXNlVGltZXJTZWM7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogYGZsdF8ke0RhdGUubm93KCl9XyR7Y2FsbHNpZ25Db3VudGVyfWAsXG4gICAgY2FsbHNpZ246IGlzVmlwID8gYFZJUC0ke2NhbGxzaWduQ291bnRlcn1gIDogYERMLSR7Y2FsbHNpZ25Db3VudGVyfWAsXG4gICAgb3JpZ2luLFxuICAgIGRlc3QsXG4gICAgZGVwRGF5SW5kZXg6IDAsXG4gICAgZGVwSG91cixcbiAgICBkdXJhdGlvbkhvdXJzLFxuICAgIGV4cGVjdGVkQXJySG91cjogY2FsYy5hcnJIb3VyLFxuICAgIGV4cGVjdGVkRGF5RGVsdGE6IGNhbGMuZGF5RGVsdGEsXG4gICAgaWRsQ3Jvc3Npbmc6IGNhbGMuaWRsQ3Jvc3NpbmcsXG4gICAgaXNWaXAsXG4gICAgbWF4VGltZSxcbiAgICB0aW1lTGVmdDogbWF4VGltZSxcbiAgfTtcbn1cblxuLy8gQWNjdXJhdGUgc2ltcGxpZmllZCBsYW5kbWFzcyBwb2x5Z29ucyBpbiBbbG9uLCBsYXRdIGRlZ3JlZXMgKG5vIHBvbHlnb24gY3Jvc3NlcyAtMzBcdTAwQjBXKVxuZXhwb3J0IGNvbnN0IENPTlRJTkVOVF9QT0xZR09OUzogQXJyYXk8QXJyYXk8W251bWJlciwgbnVtYmVyXT4+ID0gW1xuICAvLyBOb3J0aCBBbWVyaWNhXG4gIFtcbiAgICBbLTE2OCwgNjVdLCBbLTE2MiwgNzBdLCBbLTE0MCwgNzBdLCBbLTEyNSwgNzBdLCBbLTEwNSwgNjhdLCBbLTgyLCA2Nl0sXG4gICAgWy02NCwgNjBdLCBbLTU2LCA1Ml0sIFstNjYsIDQ0XSwgWy03MSwgNDFdLCBbLTc2LCAzNV0sIFstODEsIDI1XSxcbiAgICBbLTg0LCAzMF0sIFstOTAsIDI5XSwgWy05NywgMjZdLCBbLTk2LCAxOV0sIFstODgsIDIxXSwgWy04MywgMTBdLFxuICAgIFstNzgsIDhdLCBbLTg0LCA5XSwgWy05MiwgMTRdLCBbLTEwNSwgMjBdLCBbLTExMiwgMjhdLCBbLTExNywgMzJdLFxuICAgIFstMTI0LCA0MF0sIFstMTI1LCA0OV0sIFstMTM2LCA1OF0sIFstMTUyLCA2MF0sIFstMTY1LCA1NV0sIFstMTY2LCA2MV0sXG4gIF0sXG4gIC8vIEdyZWVubGFuZCAoa2VwdCB3ZXN0IG9mIC0zMFx1MDBCMFcgc2VhbSBjbGVhbmx5KVxuICBbXG4gICAgWy02OCwgNzZdLCBbLTQyLCA3Nl0sIFstMzIsIDY4XSwgWy00NCwgNjBdLCBbLTUzLCA2Nl0sIFstNjIsIDcyXSxcbiAgXSxcbiAgLy8gU291dGggQW1lcmljYVxuICBbXG4gICAgWy03OCwgOV0sIFstNzIsIDExXSwgWy02MiwgMTBdLCBbLTUwLCAxXSwgWy0zNSwgLTZdLCBbLTM4LCAtMTRdLFxuICAgIFstNDIsIC0yM10sIFstNTIsIC0zM10sIFstNjQsIC00MV0sIFstNjgsIC01NF0sIFstNzQsIC01Ml0sIFstNzMsIC0zOF0sXG4gICAgWy03MSwgLTE4XSwgWy04MSwgLTVdLCBbLTc5LCAyXSxcbiAgXSxcbiAgLy8gRXVyb3BlXG4gIFtcbiAgICBbLTksIDM3XSwgWy05LCA0M10sIFstMiwgNDNdLCBbLTQsIDQ4XSwgWzIsIDUxXSwgWzgsIDU0XSwgWzEwLCA1OF0sXG4gICAgWzUsIDYxXSwgWzE1LCA2OV0sIFsyOCwgNzFdLCBbNDIsIDY3XSwgWzU4LCA2OF0sIFs1OCwgNTJdLCBbNDQsIDQ2XSxcbiAgICBbMzYsIDQ2XSwgWzI4LCA0MV0sIFsyMywgMzddLCBbMTYsIDQwXSwgWzEyLCA0NF0sIFs1LCA0M10sIFswLCAzOV0sIFstNSwgMzZdLFxuICBdLFxuICAvLyBVSyAmIElyZWxhbmRcbiAgW1xuICAgIFstNiwgNTBdLCBbLTUsIDU1XSwgWy0zLCA1OF0sIFsxLCA1Ml0sIFstMiwgNTBdLFxuICBdLFxuICAvLyBBZnJpY2FcbiAgW1xuICAgIFstMTcsIDE1XSwgWy0xMywgMjhdLCBbLTYsIDM2XSwgWzEwLCAzN10sIFsyNSwgMzJdLCBbMzMsIDMxXSxcbiAgICBbNDMsIDEyXSwgWzUxLCAxMV0sIFs0MSwgLTJdLCBbMzksIC0xNV0sIFszMywgLTI2XSwgWzIwLCAtMzVdLFxuICAgIFsxNSwgLTI2XSwgWzEyLCAtNl0sIFs5LCA0XSwgWy03LCA1XSwgWy0xNiwgMTFdLFxuICBdLFxuICAvLyBNYWRhZ2FzY2FyXG4gIFtcbiAgICBbNDQsIC0xNV0sIFs1MCwgLTEzXSwgWzQ3LCAtMjVdLCBbNDMsIC0yNF0sXG4gIF0sXG4gIC8vIEFzaWFcbiAgW1xuICAgIFszNSwgMzZdLCBbNDIsIDQyXSwgWzUyLCA0Nl0sIFs1OCwgNTJdLCBbNTgsIDY4XSwgWzc1LCA3Ml0sIFsxMDUsIDc1XSxcbiAgICBbMTM4LCA3Ml0sIFsxNzAsIDY2XSwgWzE3NiwgNjJdLCBbMTYyLCA1NV0sIFsxNDIsIDU0XSwgWzEzNSwgNDRdLFxuICAgIFsxMjgsIDM2XSwgWzEyMSwgMzldLCBbMTIyLCAzMV0sIFsxMTYsIDIyXSwgWzEwOCwgMTZdLCBbMTA0LCAxMF0sXG4gICAgWzEwMSwgMTRdLCBbOTcsIDE2XSwgWzkwLCAyMl0sIFs4MCwgMTBdLCBbNzIsIDIxXSwgWzYyLCAyNV0sXG4gICAgWzU2LCAyNl0sIFs0OCwgMzBdLCBbNTgsIDIyXSwgWzQ0LCAxM10sIFszNSwgMjldLFxuICBdLFxuICAvLyBKYXBhblxuICBbXG4gICAgWzEzMCwgMzJdLCBbMTM2LCAzNV0sIFsxNDEsIDM4XSwgWzE0NCwgNDRdLCBbMTQwLCA0Ml0sIFsxMzcsIDM2XSwgWzEzMSwgMzNdLFxuICBdLFxuICAvLyBTdW1hdHJhIC8gSmF2YSAvIEJvcm5lbyAoSW5kb25lc2lhKVxuICBbXG4gICAgWzk2LCA1XSwgWzEwNSwgLTZdLCBbMTE0LCAtOF0sIFsxMTgsIC0zXSwgWzExNywgNV0sIFsxMDksIDFdLCBbMTAyLCAxXSxcbiAgXSxcbiAgLy8gUGhpbGlwcGluZXNcbiAgW1xuICAgIFsxMjAsIDE4XSwgWzEyNSwgMTNdLCBbMTI2LCA3XSwgWzEyMiwgOF0sIFsxMjAsIDE0XSxcbiAgXSxcbiAgLy8gQXVzdHJhbGlhXG4gIFtcbiAgICBbMTE0LCAtMjJdLCBbMTIyLCAtMTddLCBbMTMxLCAtMTJdLCBbMTM3LCAtMTVdLCBbMTQzLCAtMTFdLCBbMTUzLCAtMjddLFxuICAgIFsxNTAsIC0zN10sIFsxMzksIC0zNl0sIFsxMzEsIC0zMl0sIFsxMTUsIC0zNF0sIFsxMTMsIC0yNl0sXG4gIF0sXG4gIC8vIE5ldyBaZWFsYW5kXG4gIFtcbiAgICBbMTY3LCAtNDVdLCBbMTczLCAtNDFdLCBbMTc4LCAtMzZdLCBbMTc0LCAtMzVdLCBbMTcwLCAtNDNdLFxuICBdLFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlRmxpZ2h0LFxuICBGbGlnaHRSZXF1ZXN0LFxuICBHYW1lU3RhdHMsXG4gIFJlYm9va0FsZXJ0LFxuICBSZWJvb2tPcHRpb24sXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2hpZnRDb25maWcsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIGNyZWF0ZUZsaWdodFJlcXVlc3QsXG4gIGZvcm1hdERheUluZGV4LFxuICBmb3JtYXRIb3VyLFxuICBnZXRTaGlmdENvbmZpZyxcbn0gZnJvbSAnLi4vZGF0YS93b3JsZERhdGEnO1xuaW1wb3J0IHR5cGUgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZE1hbmFnZXInO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTaGlmdDogMSxcbiAgdG90YWxJZGxDcm9zc2VkOiAwLFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBUb2FzdEV2ZW50IHtcbiAgdGV4dDogc3RyaW5nO1xuICB0b25lOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnZGFuZ2VyJyB8ICd2aXAnO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZUNvbnRyb2xsZXIgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgc2hpZnROdW1iZXIgPSAxO1xuICBzaGlmdENvbmZpZzogU2hpZnRDb25maWcgPSBnZXRTaGlmdENvbmZpZygxKTtcbiAgc2NvcmUgPSAwO1xuICBoaWdoU2NvcmUgPSAwO1xuICBiZXN0U2hpZnQgPSAxO1xuICB0b3RhbElkbENyb3NzZWQgPSAwO1xuICByZXB1dGF0aW9uID0gMTAwO1xuICBzdHJlYWsgPSAwO1xuICBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBTaW11bGF0ZWQgVVRDIGNsb2NrIGluIGhvdXJzICgwLi4yNCkgZHJpdmluZyB0aGUgZGF5LW5pZ2h0IHRlcm1pbmF0b3IgJiAyNCB3b3JsZCBjbG9ja3NcbiAgdXRjSG91cnMgPSA4LjU7XG5cbiAgLy8gU2hpZnQgdHJhY2tpbmdcbiAgc3Bhd25lZEluU2hpZnQgPSAwO1xuICBjb21wbGV0ZWRJblNoaWZ0ID0gMDtcbiAgc3Bhd25Db29sZG93biA9IDEuNTtcblxuICBxdWV1ZTogRmxpZ2h0UmVxdWVzdFtdID0gW107XG4gIGFjdGl2ZUZsaWdodHM6IEFjdGl2ZUZsaWdodFtdID0gW107XG4gIHJlYm9va0FsZXJ0czogUmVib29rQWxlcnRbXSA9IFtdO1xuXG4gIHNlbGVjdGVkRmxpZ2h0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBpbnB1dEhvdXIgPSAxMjtcbiAgaW5wdXREYXlEZWx0YTogLTEgfCAwIHwgMSA9IDA7XG4gIGhpZ2hsaWdodGVkWm9uZU9mZnNldDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgc3RhdHM6IEdhbWVTdGF0cyA9IHtcbiAgICBkaXNwYXRjaGVkOiAwLFxuICAgIHBlcmZlY3Q6IDAsXG4gICAgbWlzc2VkOiAwLFxuICAgIHJlYm9va3NTYXZlZDogMCxcbiAgICBpZGxDcm9zc2VkOiAwLFxuICAgIGJlc3RTdHJlYWs6IDAsXG4gIH07XG5cbiAgcHJpdmF0ZSBzb3VuZDogU291bmRNYW5hZ2VyO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHNvdW5kOiBTb3VuZE1hbmFnZXIpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcbiAgfVxuXG4gIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3NhdmVfc2xvdF8xJywgREVGQVVMVF9TQVZFKTtcbiAgICBjb25zdCBoaWdoID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oJ2hpZ2hfc2NvcmUnLCAwKTtcbiAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KFxuICAgICAgICBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyByYXcuaGlnaFNjb3JlIDogMCxcbiAgICAgICAgTnVtYmVyLmlzRmluaXRlKGhpZ2gpID8gaGlnaCA6IDAsXG4gICAgICApO1xuICAgICAgdGhpcy5iZXN0U2hpZnQgPSBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTaGlmdCkgJiYgcmF3LmJlc3RTaGlmdCA+PSAxID8gcmF3LmJlc3RTaGlmdCA6IDE7XG4gICAgICB0aGlzLnRvdGFsSWRsQ3Jvc3NlZCA9IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxJZGxDcm9zc2VkKSA/IHJhdy50b3RhbElkbENyb3NzZWQgOiAwO1xuICAgIH1cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgaGlnaF9zY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICBzYXZlX3Nsb3RfMToge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICAgICAgYmVzdFNoaWZ0OiBNYXRoLm1heCh0aGlzLmJlc3RTaGlmdCwgdGhpcy5zaGlmdE51bWJlciksXG4gICAgICAgICAgdG90YWxJZGxDcm9zc2VkOiB0aGlzLnRvdGFsSWRsQ3Jvc3NlZCxcbiAgICAgICAgfSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdE1pbGVzdG9uZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmJlc3RTaGlmdCA9IE1hdGgubWF4KHRoaXMuYmVzdFNoaWZ0LCB0aGlzLnNoaWZ0TnVtYmVyKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIHRoaXMuaGlnaFNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnc2F2ZV9zbG90XzEnLCB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGJlc3RTaGlmdDogdGhpcy5iZXN0U2hpZnQsXG4gICAgICB0b3RhbElkbENyb3NzZWQ6IHRoaXMudG90YWxJZGxDcm9zc2VkLFxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnJlcHV0YXRpb24gPSAxMDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdHMgPSB7XG4gICAgICBkaXNwYXRjaGVkOiAwLFxuICAgICAgcGVyZmVjdDogMCxcbiAgICAgIG1pc3NlZDogMCxcbiAgICAgIHJlYm9va3NTYXZlZDogMCxcbiAgICAgIGlkbENyb3NzZWQ6IDAsXG4gICAgICBiZXN0U3RyZWFrOiAwLFxuICAgIH07XG4gICAgdGhpcy5zdGFydFNoaWZ0KDEpO1xuICB9XG5cbiAgc3RhcnRTaGlmdChzaGlmdE51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zaGlmdE51bWJlciA9IHNoaWZ0TnVtO1xuICAgIHRoaXMuc2hpZnRDb25maWcgPSBnZXRTaGlmdENvbmZpZyhzaGlmdE51bSk7XG4gICAgdGhpcy5zcGF3bmVkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5jb21wbGV0ZWRJblNoaWZ0ID0gMDtcbiAgICB0aGlzLnF1ZXVlID0gW107XG4gICAgdGhpcy5yZWJvb2tBbGVydHMgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkRmxpZ2h0SWQgPSBudWxsO1xuICAgIHRoaXMuc3Bhd25Db29sZG93biA9IDAuNjtcblxuICAgIC8vIFNwYXduIGZpcnN0IGZsaWdodCBpbW1lZGlhdGVseSBzbyB0aGUgcGxheWVyIGNhbiBwbGF5IHJpZ2h0IGF3YXlcbiAgICB0aGlzLnNwYXduTmV4dEZsaWdodCgpO1xuICAgIHRoaXMuc291bmQucGxheSgnc2VsZWN0JywgMC42NSk7XG4gICAgdGhpcy5lbWl0VG9hc3QoYFNISUZUICR7c2hpZnROdW19OiAke3RoaXMuc2hpZnRDb25maWcubmFtZS50b1VwcGVyQ2FzZSgpfSBcdTIwMTQgVE9XRVIgT05MSU5FYCwgJ2luZm8nKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgZ2V0U2VsZWN0ZWRGbGlnaHQoKTogRmxpZ2h0UmVxdWVzdCB8IG51bGwge1xuICAgIGlmICghdGhpcy5zZWxlY3RlZEZsaWdodElkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5xdWV1ZS5maW5kKChmKSA9PiBmLmlkID09PSB0aGlzLnNlbGVjdGVkRmxpZ2h0SWQpID8/IG51bGw7XG4gIH1cblxuICBzZWxlY3RGbGlnaHQoZmxpZ2h0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5xdWV1ZS5maW5kKChmKSA9PiBmLmlkID09PSBmbGlnaHRJZCk7XG4gICAgaWYgKCFmb3VuZCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRGbGlnaHRJZCA9IGZvdW5kLmlkO1xuICAgIC8vIFJlc2V0IGFycml2YWwgaW5wdXQgdG8gZGVwYXJ0dXJlIGhvdXIgLyBzYW1lIGRheSBhcyBhIG5ldXRyYWwgc3RhcnRpbmcgcG9pbnRcbiAgICB0aGlzLmlucHV0SG91ciA9IGZvdW5kLmRlcEhvdXI7XG4gICAgdGhpcy5pbnB1dERheURlbHRhID0gMDtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3NlbGVjdCcsIDAuNTUpO1xuICAgIHRoaXMuZW1pdCgnZmxpZ2h0U2VsZWN0ZWQnLCBmb3VuZCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIGN5Y2xlU2VsZWN0ZWRGbGlnaHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucXVldWUubGVuZ3RoIDw9IDEpIHJldHVybjtcbiAgICBjb25zdCBpZHggPSB0aGlzLnF1ZXVlLmZpbmRJbmRleCgoZikgPT4gZi5pZCA9PT0gdGhpcy5zZWxlY3RlZEZsaWdodElkKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5xdWV1ZVsoaWR4ICsgMSkgJSB0aGlzLnF1ZXVlLmxlbmd0aF07XG4gICAgaWYgKG5leHQpIHRoaXMuc2VsZWN0RmxpZ2h0KG5leHQuaWQpO1xuICB9XG5cbiAgYWRqdXN0SW5wdXRIb3VyKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5zZWxlY3RlZEZsaWdodElkKSByZXR1cm47XG4gICAgdGhpcy5pbnB1dEhvdXIgPSAoKHRoaXMuaW5wdXRIb3VyICsgZGVsdGEpICUgMjQgKyAyNCkgJSAyNDtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3RpY2snLCAwLjUpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBzZXRJbnB1dERheURlbHRhKGRlbHRhOiAtMSB8IDAgfCAxKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuc2VsZWN0ZWRGbGlnaHRJZCkgcmV0dXJuO1xuICAgIHRoaXMuaW5wdXREYXlEZWx0YSA9IGRlbHRhO1xuICAgIHRoaXMuc291bmQucGxheSgndGljaycsIDAuNTUpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBzZXRIaWdobGlnaHRlZFpvbmUob2Zmc2V0OiBudW1iZXIgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5oaWdobGlnaHRlZFpvbmVPZmZzZXQgPSBvZmZzZXQ7XG4gICAgdGhpcy5lbWl0KCd6b25lSGlnaGxpZ2h0Jywgb2Zmc2V0KTtcbiAgfVxuXG4gIHN1Ym1pdERpc3BhdGNoKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZmxpZ2h0ID0gdGhpcy5nZXRTZWxlY3RlZEZsaWdodCgpO1xuICAgIGlmICghZmxpZ2h0KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBob3VyQ29ycmVjdCA9IHRoaXMuaW5wdXRIb3VyID09PSBmbGlnaHQuZXhwZWN0ZWRBcnJIb3VyO1xuICAgIGNvbnN0IGRheUNvcnJlY3QgPSB0aGlzLmlucHV0RGF5RGVsdGEgPT09IGZsaWdodC5leHBlY3RlZERheURlbHRhO1xuXG4gICAgaWYgKGhvdXJDb3JyZWN0ICYmIGRheUNvcnJlY3QpIHtcbiAgICAgIHRoaXMuaGFuZGxlUGVyZmVjdERpc3BhdGNoKGZsaWdodCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBjbGVhciBlZHVjYXRpb25hbCBkaWFnbm9zdGljIG1lc3NhZ2VcbiAgICBsZXQgcmVhc29uID0gJyc7XG4gICAgaWYgKCFkYXlDb3JyZWN0ICYmICFob3VyQ29ycmVjdCkge1xuICAgICAgcmVhc29uID0gZmxpZ2h0LmlkbENyb3NzaW5nICE9PSAnbm9uZSdcbiAgICAgICAgPyBgV3JvbmcgdGltZSAmIERhdGUgTGluZSAoJHtmbGlnaHQuaWRsQ3Jvc3NpbmcgPT09ICdlYXN0JyA/ICdFYXN0ID0gLTFkJyA6ICdXZXN0ID0gKzFkJ30pYFxuICAgICAgICA6ICdXcm9uZyBhcnJpdmFsIGhvdXIgJiBjYWxlbmRhciBkYXRlJztcbiAgICB9IGVsc2UgaWYgKCFkYXlDb3JyZWN0KSB7XG4gICAgICBpZiAoZmxpZ2h0LmlkbENyb3NzaW5nID09PSAnZWFzdCcpIHtcbiAgICAgICAgcmVhc29uID0gJ0RhdGUgTGluZSBFcnJvcjogRWFzdCBhY3Jvc3MgMTgwXHUwMEIwID0gLTEgRGF5ISc7XG4gICAgICB9IGVsc2UgaWYgKGZsaWdodC5pZGxDcm9zc2luZyA9PT0gJ3dlc3QnKSB7XG4gICAgICAgIHJlYXNvbiA9ICdEYXRlIExpbmUgRXJyb3I6IFdlc3QgYWNyb3NzIDE4MFx1MDBCMCA9ICsxIERheSEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmVhc29uID0gYENhbGVuZGFyIGRhdGUgb2ZmISBDaGVjayAyNGggbWlkbmlnaHQgd3JhcC5gO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBsZXQgZGlmZiA9IHRoaXMuaW5wdXRIb3VyIC0gZmxpZ2h0LmV4cGVjdGVkQXJySG91cjtcbiAgICAgIGlmIChkaWZmID4gMTIpIGRpZmYgLT0gMjQ7XG4gICAgICBpZiAoZGlmZiA8IC0xMikgZGlmZiArPSAyNDtcbiAgICAgIHJlYXNvbiA9IGBPZmYgYnkgJHtkaWZmID4gMCA/ICcrJyA6ICcnfSR7ZGlmZn1oIFx1MjAxNCBjaGVjayAxNVx1MDBCMC9ociBVVEMgb2Zmc2V0IWA7XG4gICAgfVxuXG4gICAgdGhpcy5oYW5kbGVNaXNzZWRDb25uZWN0aW9uKGZsaWdodCwgcmVhc29uKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICAvLyBIZWxwZXIgZm9yIGRldGVybWluaXN0aWMgcGxheXRlc3RzIC8gZGVidWdnaW5nXG4gIHNvbHZlU2VsZWN0ZWQoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZmxpZ2h0ID0gdGhpcy5nZXRTZWxlY3RlZEZsaWdodCgpO1xuICAgIGlmICghZmxpZ2h0KSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5pbnB1dEhvdXIgPSBmbGlnaHQuZXhwZWN0ZWRBcnJIb3VyO1xuICAgIHRoaXMuaW5wdXREYXlEZWx0YSA9IGZsaWdodC5leHBlY3RlZERheURlbHRhO1xuICAgIHJldHVybiB0aGlzLnN1Ym1pdERpc3BhdGNoKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBlcmZlY3REaXNwYXRjaChmbGlnaHQ6IEZsaWdodFJlcXVlc3QpOiB2b2lkIHtcbiAgICB0aGlzLnF1ZXVlID0gdGhpcy5xdWV1ZS5maWx0ZXIoKGYpID0+IGYuaWQgIT09IGZsaWdodC5pZCk7XG4gICAgdGhpcy5jb21wbGV0ZWRJblNoaWZ0ICs9IDE7XG4gICAgdGhpcy5zdGF0cy5kaXNwYXRjaGVkICs9IDE7XG4gICAgdGhpcy5zdGF0cy5wZXJmZWN0ICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICB0aGlzLnN0YXRzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnN0YXRzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgIGNvbnN0IHN0cmVha011bHQgPSB0aGlzLnN0cmVhayA+PSA1ID8gMi4wIDogdGhpcy5zdHJlYWsgPj0gMyA/IDEuNSA6IDEuMDtcbiAgICBjb25zdCBiYXNlUHRzID0gZmxpZ2h0LmlzVmlwID8gNTAwIDogMjUwO1xuICAgIGNvbnN0IGlkbEJvbnVzID0gZmxpZ2h0LmlkbENyb3NzaW5nICE9PSAnbm9uZScgPyAxMDAgOiAwO1xuICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLnJvdW5kKChmbGlnaHQudGltZUxlZnQgLyBmbGlnaHQubWF4VGltZSkgKiA3NSk7XG4gICAgY29uc3QgdG90YWxQdHMgPSBNYXRoLnJvdW5kKChiYXNlUHRzICsgaWRsQm9udXMgKyBzcGVlZEJvbnVzKSAqIHN0cmVha011bHQpO1xuXG4gICAgdGhpcy5zY29yZSArPSB0b3RhbFB0cztcbiAgICB0aGlzLnJlcHV0YXRpb24gPSBNYXRoLm1pbigxMDAsIHRoaXMucmVwdXRhdGlvbiArIChmbGlnaHQuaXNWaXAgPyA2IDogMykpO1xuXG4gICAgaWYgKGZsaWdodC5pZGxDcm9zc2luZyAhPT0gJ25vbmUnKSB7XG4gICAgICB0aGlzLnN0YXRzLmlkbENyb3NzZWQgKz0gMTtcbiAgICAgIHRoaXMudG90YWxJZGxDcm9zc2VkICs9IDE7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlOiBBY3RpdmVGbGlnaHQgPSB7XG4gICAgICBpZDogZmxpZ2h0LmlkLFxuICAgICAgY2FsbHNpZ246IGZsaWdodC5jYWxsc2lnbixcbiAgICAgIG9yaWdpbjogZmxpZ2h0Lm9yaWdpbixcbiAgICAgIGRlc3Q6IGZsaWdodC5kZXN0LFxuICAgICAgaXNWaXA6IGZsaWdodC5pc1ZpcCxcbiAgICAgIGlkbENyb3NzaW5nOiBmbGlnaHQuaWRsQ3Jvc3NpbmcsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIGR1cmF0aW9uU2VjOiA1LjUsXG4gICAgICBpZGxGbGFzaGVkOiBmYWxzZSxcbiAgICB9O1xuICAgIHRoaXMuYWN0aXZlRmxpZ2h0cy5wdXNoKGFjdGl2ZSk7XG5cbiAgICB0aGlzLnNvdW5kLnBsYXkoZmxpZ2h0LmlkbENyb3NzaW5nICE9PSAnbm9uZScgPyAnaWRsJyA6ICdkaXNwYXRjaCcsIDAuNzgpO1xuICAgIGNvbnN0IGlkbFRhZyA9IGZsaWdodC5pZGxDcm9zc2luZyAhPT0gJ25vbmUnID8gJyBcdTAwQjcgMTgwXHUwMEIwIElETCBTWU5DRUQnIDogJyc7XG4gICAgY29uc3QgdmlwVGFnID0gZmxpZ2h0LmlzVmlwID8gJ1ZJUCAnIDogJyc7XG4gICAgdGhpcy5lbWl0VG9hc3QoXG4gICAgICBgKyR7dG90YWxQdHN9ICR7dmlwVGFnfSR7ZmxpZ2h0LmNhbGxzaWdufSBDTEVBUkVEICgke2Zvcm1hdEhvdXIoZmxpZ2h0LmV4cGVjdGVkQXJySG91cil9ICR7Zm9ybWF0RGF5SW5kZXgoZmxpZ2h0LmRlcERheUluZGV4ICsgZmxpZ2h0LmV4cGVjdGVkRGF5RGVsdGEpfSkke2lkbFRhZ31gLFxuICAgICAgZmxpZ2h0LmlzVmlwID8gJ3ZpcCcgOiAnc3VjY2VzcycsXG4gICAgKTtcbiAgICB0aGlzLmVtaXQoJ2ZsaWdodERpc3BhdGNoZWQnLCBhY3RpdmUpO1xuXG4gICAgdGhpcy5zZWxlY3ROZXh0QXZhaWxhYmxlKCk7XG4gICAgdGhpcy5jaGVja1NoaWZ0Q29tcGxldGUoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNaXNzZWRDb25uZWN0aW9uKGZsaWdodDogRmxpZ2h0UmVxdWVzdCwgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnF1ZXVlID0gdGhpcy5xdWV1ZS5maWx0ZXIoKGYpID0+IGYuaWQgIT09IGZsaWdodC5pZCk7XG4gICAgdGhpcy5jb21wbGV0ZWRJblNoaWZ0ICs9IDE7XG4gICAgdGhpcy5zdGF0cy5taXNzZWQgKz0gMTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG5cbiAgICAvLyBJbW1lZGlhdGUgc21hbGwgcmVwdXRhdGlvbiBoaXQgKyBzcGF3biBmcmFudGljIFJlYm9va2luZyBTY3JhbWJsZSFcbiAgICB0aGlzLnJlcHV0YXRpb24gPSBNYXRoLm1heCgwLCB0aGlzLnJlcHV0YXRpb24gLSAoZmxpZ2h0LmlzVmlwID8gMTQgOiA4KSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdlcnJvcicsIDAuOCk7XG5cbiAgICBjb25zdCBvcHRpb25zID0gdGhpcy5idWlsZFJlYm9va09wdGlvbnMoZmxpZ2h0KTtcbiAgICBjb25zdCBhbGVydDogUmVib29rQWxlcnQgPSB7XG4gICAgICBpZDogYHJiXyR7ZmxpZ2h0LmlkfWAsXG4gICAgICBjYWxsc2lnbjogZmxpZ2h0LmNhbGxzaWduLFxuICAgICAgb3JpZ2luOiBmbGlnaHQub3JpZ2luLFxuICAgICAgZGVzdDogZmxpZ2h0LmRlc3QsXG4gICAgICByZWFzb24sXG4gICAgICBtYXhUaW1lOiAxNCxcbiAgICAgIHRpbWVMZWZ0OiAxNCxcbiAgICAgIG9wdGlvbnMsXG4gICAgICBpc1ZpcDogZmxpZ2h0LmlzVmlwLFxuICAgIH07XG4gICAgdGhpcy5yZWJvb2tBbGVydHMucHVzaChhbGVydCk7XG5cbiAgICB0aGlzLmVtaXRUb2FzdChgTUlTU0VEIEdBVEUgKCR7ZmxpZ2h0LmNhbGxzaWdufSk6ICR7cmVhc29ufSBcdTIwMTQgUkVCT09LIE5PVyFgLCAnZGFuZ2VyJyk7XG4gICAgdGhpcy5lbWl0KCdjb25uZWN0aW9uTWlzc2VkJywgeyBmbGlnaHQsIHJlYXNvbiB9KTtcblxuICAgIHRoaXMuc2VsZWN0TmV4dEF2YWlsYWJsZSgpO1xuICAgIHRoaXMuY2hlY2tHYW1lT3Zlck9yU2hpZnRDb21wbGV0ZSgpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUmVib29rT3B0aW9ucyhmbGlnaHQ6IEZsaWdodFJlcXVlc3QpOiBSZWJvb2tPcHRpb25bXSB7XG4gICAgY29uc3QgY29ycmVjdEggPSBmbGlnaHQuZXhwZWN0ZWRBcnJIb3VyO1xuICAgIGNvbnN0IGNvcnJlY3REID0gZmxpZ2h0LmV4cGVjdGVkRGF5RGVsdGE7XG4gICAgY29uc3QgZGF5U3RyID0gKGQ6IC0xIHwgMCB8IDEpID0+IGZvcm1hdERheUluZGV4KGZsaWdodC5kZXBEYXlJbmRleCArIGQpO1xuXG4gICAgY29uc3Qgd3JvbmdEOiAtMSB8IDAgfCAxID0gY29ycmVjdEQgPT09IDAgPyAoZmxpZ2h0LmlkbENyb3NzaW5nID09PSAnZWFzdCcgPyAtMSA6IDEpIDogMDtcbiAgICBjb25zdCB3cm9uZ0ggPSAoY29ycmVjdEggKyAoZmxpZ2h0LmlzVmlwID8gMiA6IDMpKSAlIDI0O1xuXG4gICAgY29uc3QgbGlzdDogUmVib29rT3B0aW9uW10gPSBbXG4gICAgICB7XG4gICAgICAgIGhvdXI6IGNvcnJlY3RILFxuICAgICAgICBkYXlEZWx0YTogY29ycmVjdEQsXG4gICAgICAgIGxhYmVsOiBgJHtmb3JtYXRIb3VyKGNvcnJlY3RIKX0gJHtkYXlTdHIoY29ycmVjdEQpfWAsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhvdXI6IGNvcnJlY3RILFxuICAgICAgICBkYXlEZWx0YTogd3JvbmdELFxuICAgICAgICBsYWJlbDogYCR7Zm9ybWF0SG91cihjb3JyZWN0SCl9ICR7ZGF5U3RyKHdyb25nRCl9YCxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhvdXI6IHdyb25nSCxcbiAgICAgICAgZGF5RGVsdGE6IGNvcnJlY3RELFxuICAgICAgICBsYWJlbDogYCR7Zm9ybWF0SG91cih3cm9uZ0gpfSAke2RheVN0cihjb3JyZWN0RCl9YCxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIC8vIERldGVybWluaXN0aWMtaXNoIHNodWZmbGVcbiAgICBmb3IgKGxldCBpID0gbGlzdC5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgICBjb25zdCBqID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKGkgKyAxKSk7XG4gICAgICBbbGlzdFtpXSwgbGlzdFtqXV0gPSBbbGlzdFtqXSwgbGlzdFtpXV07XG4gICAgfVxuICAgIHJldHVybiBsaXN0O1xuICB9XG5cbiAgcmVzb2x2ZVJlYm9vayhhbGVydElkOiBzdHJpbmcsIG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhbGVydCA9IHRoaXMucmVib29rQWxlcnRzLmZpbmQoKGEpID0+IGEuaWQgPT09IGFsZXJ0SWQpO1xuICAgIGlmICghYWxlcnQpIHJldHVybjtcbiAgICBjb25zdCBvcHQgPSBhbGVydC5vcHRpb25zW29wdGlvbkluZGV4XTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuXG4gICAgdGhpcy5yZWJvb2tBbGVydHMgPSB0aGlzLnJlYm9va0FsZXJ0cy5maWx0ZXIoKGEpID0+IGEuaWQgIT09IGFsZXJ0SWQpO1xuXG4gICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RhdHMucmVib29rc1NhdmVkICs9IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDkwO1xuICAgICAgdGhpcy5yZXB1dGF0aW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLnJlcHV0YXRpb24gKyA1KTtcbiAgICAgIHRoaXMuc291bmQucGxheSgncmVib29rJywgMC43OCk7XG4gICAgICB0aGlzLmVtaXRUb2FzdChgUkVCT09LRUQgJHthbGVydC5jYWxsc2lnbn0hIFN0cmFuZGVkIHBhc3NlbmdlcnMgcmVzY3VlZCBiZWZvcmUgY3VyZmV3LmAsICdzdWNjZXNzJyk7XG5cbiAgICAgIC8vIExhdW5jaCBkZWxheWVkIHJlY292ZXJ5IGpldFxuICAgICAgY29uc3QgYWN0aXZlOiBBY3RpdmVGbGlnaHQgPSB7XG4gICAgICAgIGlkOiBhbGVydC5pZCxcbiAgICAgICAgY2FsbHNpZ246IGFsZXJ0LmNhbGxzaWduLFxuICAgICAgICBvcmlnaW46IGFsZXJ0Lm9yaWdpbixcbiAgICAgICAgZGVzdDogYWxlcnQuZGVzdCxcbiAgICAgICAgaXNWaXA6IGFsZXJ0LmlzVmlwLFxuICAgICAgICBpZGxDcm9zc2luZzogJ25vbmUnLFxuICAgICAgICBwcm9ncmVzczogMCxcbiAgICAgICAgZHVyYXRpb25TZWM6IDQuNSxcbiAgICAgICAgaWRsRmxhc2hlZDogdHJ1ZSxcbiAgICAgIH07XG4gICAgICB0aGlzLmFjdGl2ZUZsaWdodHMucHVzaChhY3RpdmUpO1xuICAgICAgdGhpcy5lbWl0KCdmbGlnaHREaXNwYXRjaGVkJywgYWN0aXZlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZXB1dGF0aW9uID0gTWF0aC5tYXgoMCwgdGhpcy5yZXB1dGF0aW9uIC0gKGFsZXJ0LmlzVmlwID8gMTggOiAxMikpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdlcnJvcicsIDAuODUpO1xuICAgICAgdGhpcy5lbWl0VG9hc3QoYFJJVkFMIEFJUkxJTkUgUE9BQ0hFRCAke2FsZXJ0LmNhbGxzaWdufSBQQVNTRU5HRVJTISAtUmVwdXRhdGlvbmAsICdkYW5nZXInKTtcbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrR2FtZU92ZXJPclNoaWZ0Q29tcGxldGUoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3ROZXh0QXZhaWxhYmxlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnF1ZXVlWzBdO1xuICAgICAgdGhpcy5zZWxlY3RlZEZsaWdodElkID0gbmV4dC5pZDtcbiAgICAgIHRoaXMuaW5wdXRIb3VyID0gbmV4dC5kZXBIb3VyO1xuICAgICAgdGhpcy5pbnB1dERheURlbHRhID0gMDtcbiAgICAgIHRoaXMuZW1pdCgnZmxpZ2h0U2VsZWN0ZWQnLCBuZXh0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZWxlY3RlZEZsaWdodElkID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduTmV4dEZsaWdodCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zcGF3bmVkSW5TaGlmdCA+PSB0aGlzLnNoaWZ0Q29uZmlnLnRhcmdldEZsaWdodHMpIHJldHVybjtcbiAgICBpZiAodGhpcy5xdWV1ZS5sZW5ndGggPj0gdGhpcy5zaGlmdENvbmZpZy5tYXhDb25jdXJyZW50KSByZXR1cm47XG5cbiAgICBjb25zdCByZXEgPSBjcmVhdGVGbGlnaHRSZXF1ZXN0KHRoaXMuc2hpZnRDb25maWcsIHRoaXMuc3Bhd25lZEluU2hpZnQpO1xuICAgIHRoaXMuc3Bhd25lZEluU2hpZnQgKz0gMTtcbiAgICB0aGlzLnF1ZXVlLnB1c2gocmVxKTtcblxuICAgIGlmIChyZXEuaXNWaXApIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndmlwJywgMC43NSk7XG4gICAgICB0aGlzLmVtaXRUb2FzdChgVklQIFJVU0g6ICR7cmVxLmNhbGxzaWdufSAoJHtyZXEub3JpZ2luLmNvZGV9IFx1MjE5MiAke3JlcS5kZXN0LmNvZGV9KSBQUklPUklUWSBHQVRFIWAsICd2aXAnKTtcbiAgICB9XG5cbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRGbGlnaHRJZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZEZsaWdodElkID0gcmVxLmlkO1xuICAgICAgdGhpcy5pbnB1dEhvdXIgPSByZXEuZGVwSG91cjtcbiAgICAgIHRoaXMuaW5wdXREYXlEZWx0YSA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdmbGlnaHRTcGF3bmVkJywgcmVxKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0dhbWVPdmVyT3JTaGlmdENvbXBsZXRlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJlcHV0YXRpb24gPD0gMCkge1xuICAgICAgdGhpcy5yZXB1dGF0aW9uID0gMDtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMucGVyc2lzdE1pbGVzdG9uZSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdlcnJvcicsIDAuOSk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNoZWNrU2hpZnRDb21wbGV0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1NoaWZ0Q29tcGxldGUoKTogdm9pZCB7XG4gICAgaWYgKFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgdGhpcy5jb21wbGV0ZWRJblNoaWZ0ID49IHRoaXMuc2hpZnRDb25maWcudGFyZ2V0RmxpZ2h0cyAmJlxuICAgICAgdGhpcy5xdWV1ZS5sZW5ndGggPT09IDAgJiZcbiAgICAgIHRoaXMucmVib29rQWxlcnRzLmxlbmd0aCA9PT0gMFxuICAgICkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnc2hpZnRfY29tcGxldGUnO1xuICAgICAgdGhpcy5wZXJzaXN0TWlsZXN0b25lKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3NoaWZ0X2NsZWFyJywgMC44NSk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHN0ZXAoZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMjUsIE1hdGgubWF4KDAsIGR0U2Vjb25kcykpO1xuXG4gICAgLy8gU21vb3RobHkgYWR2YW5jZSBzaW11bGF0ZWQgVVRDIGNsb2NrICgxIGZ1bGwgMjRoIEVhcnRoIGRheSBldmVyeSB+MTgwcylcbiAgICAvLyBzbyB0aGUgZGF5LW5pZ2h0IHRlcm1pbmF0b3Igd2F2ZSB2aXNpYmx5IHN3ZWVwcyBhY3Jvc3MgdGhlIHdvcmxkIG1hcCFcbiAgICB0aGlzLnV0Y0hvdXJzID0gKHRoaXMudXRjSG91cnMgKyBkdCAqIDAuMTQpICUgMjQ7XG5cbiAgICAvLyBBZHZhbmNlIGFjdGl2ZSBmbHlpbmcgYWlyY3JhZnRcbiAgICBmb3IgKGxldCBpID0gdGhpcy5hY3RpdmVGbGlnaHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5hY3RpdmVGbGlnaHRzW2ldO1xuICAgICAgZi5wcm9ncmVzcyArPSBkdCAvIGYuZHVyYXRpb25TZWM7XG4gICAgICBpZiAoIWYuaWRsRmxhc2hlZCAmJiBmLmlkbENyb3NzaW5nICE9PSAnbm9uZScgJiYgZi5wcm9ncmVzcyA+PSAwLjQ4KSB7XG4gICAgICAgIGYuaWRsRmxhc2hlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZW1pdCgnaWRsUHVsc2UnLCBmKTtcbiAgICAgIH1cbiAgICAgIGlmIChmLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5lbWl0KCdmbGlnaHRMYW5kZWQnLCBmKTtcbiAgICAgICAgdGhpcy5hY3RpdmVGbGlnaHRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5lbWl0KCdjbG9ja1RpY2snKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBpbmNvbWluZyBmbGlnaHRzIGR1cmluZyBhY3RpdmUgc2hpZnRcbiAgICBpZiAoXG4gICAgICB0aGlzLnNwYXduZWRJblNoaWZ0IDwgdGhpcy5zaGlmdENvbmZpZy50YXJnZXRGbGlnaHRzICYmXG4gICAgICB0aGlzLnF1ZXVlLmxlbmd0aCA8IHRoaXMuc2hpZnRDb25maWcubWF4Q29uY3VycmVudFxuICAgICkge1xuICAgICAgdGhpcy5zcGF3bkNvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bhd25Db29sZG93biA8PSAwIHx8IHRoaXMucXVldWUubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25OZXh0RmxpZ2h0KCk7XG4gICAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IHRoaXMuc2hpZnRDb25maWcuc3Bhd25JbnRlcnZhbFNlYztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUaWNrIGRlcGFydHVyZSBjdXJmZXcgdGltZXJzIG9uIHF1ZXVlZCBmbGlnaHRzXG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5xdWV1ZS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcSA9IHRoaXMucXVldWVbaV07XG4gICAgICBxLnRpbWVMZWZ0IC09IGR0O1xuICAgICAgaWYgKHEudGltZUxlZnQgPD0gMCkge1xuICAgICAgICB0aGlzLmhhbmRsZU1pc3NlZENvbm5lY3Rpb24ocSwgJ0RlcGFydHVyZSBjdXJmZXcgZXhwaXJlZCEnKTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVGljayBlbWVyZ2VuY3kgcmVib29raW5nIHRpbWVycyAoY3VyZmV3IGJlZm9yZSByaXZhbCBwb2FjaGluZylcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yZWJvb2tBbGVydHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJiID0gdGhpcy5yZWJvb2tBbGVydHNbaV07XG4gICAgICByYi50aW1lTGVmdCAtPSBkdDtcbiAgICAgIGlmIChyYi50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMucmVib29rQWxlcnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgdGhpcy5yZXB1dGF0aW9uID0gTWF0aC5tYXgoMCwgdGhpcy5yZXB1dGF0aW9uIC0gKHJiLmlzVmlwID8gMjAgOiAxNCkpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2Vycm9yJywgMC44NSk7XG4gICAgICAgIHRoaXMuZW1pdFRvYXN0KGBDVVJGRVcgTUlTU0VEISBSaXZhbCBhaXJsaW5lcyBwb2FjaGVkICR7cmIuY2FsbHNpZ259IHRyYXZlbGVycyFgLCAnZGFuZ2VyJyk7XG4gICAgICAgIHRoaXMuY2hlY2tHYW1lT3Zlck9yU2hpZnRDb21wbGV0ZSgpO1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2Nsb2NrVGljaycpO1xuICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdFRvYXN0KHRleHQ6IHN0cmluZywgdG9uZTogVG9hc3RFdmVudFsndG9uZSddKTogdm9pZCB7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsIHsgdGV4dCwgdG9uZSB9IHNhdGlzZmllcyBUb2FzdEV2ZW50KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSkge1xuICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKCk7XG4gICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLnJlbW92ZUFsbExpc3RlbmVycygpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vR2FtZUNvbnRyb2xsZXInO1xuaW1wb3J0IHR5cGUgeyBBY3RpdmVGbGlnaHQsIEFpcnBvcnRIdWIsIEZsaWdodFJlcXVlc3QgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBDT05USU5FTlRfUE9MWUdPTlMsXG4gIEhVQlMsXG4gIE9SREVSRURfWk9ORVMsXG4gIGxhdFRvTm9ybVksXG4gIGxvblRvTm9ybVgsXG59IGZyb20gJy4uL2RhdGEvd29ybGREYXRhJztcblxuaW50ZXJmYWNlIE1hcFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBIdWJWaXN1YWwge1xuICBodWI6IEFpcnBvcnRIdWI7XG4gIGJlYWNvbjogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGRyb3BTY2FsZTogbnVtYmVyO1xuICBwdWxzZVBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBSaXBwbGVFZmZlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudEZsaWdodCB7XG4gIG9yaWdpbjogQWlycG9ydEh1YjtcbiAgZGVzdDogQWlycG9ydEh1YjtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgaXNWaXA6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBXb3JsZE1hcFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBjb250cm9sbGVyITogR2FtZUNvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1hcFN0YXRpY0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0ZXJtaW5hdG9yR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGR5bmFtaWNHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaWRsTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIGh1YlZpc3VhbHM6IE1hcDxzdHJpbmcsIEh1YlZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgcGxhbmVTcHJpdGVzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGFtYmllbnRQbGFuZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgYW1iaWVudEZsaWdodHM6IEFtYmllbnRGbGlnaHRbXSA9IFtdO1xuICBwcml2YXRlIHJpcHBsZXM6IFJpcHBsZUVmZmVjdFtdID0gW107XG5cbiAgcHJpdmF0ZSBtYXBSZWN0OiBNYXBSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAxMjgwLCBoOiA3MjAgfTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBCb3VuZCBldmVudCBjYWxsYmFja3MgZm9yIGNsZWFuIHNodXRkb3duIHRlYXJkb3duXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZCE6IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbkZsaWdodFNwYXduZWRCb3VuZCE6IChyZXE6IEZsaWdodFJlcXVlc3QpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25GbGlnaHREaXNwYXRjaGVkQm91bmQhOiAoZjogQWN0aXZlRmxpZ2h0KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uRmxpZ2h0TGFuZGVkQm91bmQhOiAoZjogQWN0aXZlRmxpZ2h0KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uSWRsUHVsc2VCb3VuZCE6IChmOiBBY3RpdmVGbGlnaHQpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Db25uZWN0aW9uTWlzc2VkQm91bmQhOiAocGF5bG9hZDogeyBmbGlnaHQ6IEZsaWdodFJlcXVlc3QgfSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblpvbmVIaWdobGlnaHRCb3VuZCE6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdXb3JsZE1hcFNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldENvbnRyb2xsZXIoY29udHJvbGxlcjogR2FtZUNvbnRyb2xsZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnRyb2xsZXIgPSBjb250cm9sbGVyO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1YlZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLnBsYW5lU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMuYW1iaWVudFBsYW5lcyA9IFtdO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmFkYXJfb2NlYW4nLCAnYXNzZXRzL2JhY2tncm91bmRzL3JhZGFyX29jZWFuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnamV0X3N0YW5kYXJkJywgJ2Fzc2V0cy9zcHJpdGVzL2pldF9zdGFuZGFyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2pldF92aXAnLCAnYXNzZXRzL3Nwcml0ZXMvamV0X3ZpcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2h1Yl9iZWFjb24nLCAnYXNzZXRzL3Nwcml0ZXMvaHViX2JlYWNvbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncmFkYXJfb2NlYW4nKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMubWFwU3RhdGljR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnRlcm1pbmF0b3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuZHluYW1pY0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLmlkbExhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnMTgwXHUwMEIwIElOVEwgREFURSBMSU5FJywge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICBjb2xvcjogJyNmZjllYzknLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzFiMGIyMicsXG4gICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gQ3JlYXRlIGFpcnBvcnQgaHViIGJlYWNvbnMgJiBsYWJlbHNcbiAgICBmb3IgKGNvbnN0IGh1YiBvZiBIVUJTKSB7XG4gICAgICBjb25zdCBiZWFjb24gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaHViX2JlYWNvbicpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg3KVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgYCR7aHViLmNvZGV9IFx1MDBCNyAke2h1Yi5jaXR5fWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZGZmNmZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzA0MGIxNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pLnNldE9yaWdpbigwLjUsIDApLnNldERlcHRoKDgpO1xuXG4gICAgICBiZWFjb24ub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuY29udHJvbGxlciB8fCB0aGlzLmNvbnRyb2xsZXIuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgY29uc3QgbWF0Y2hpbmcgPSB0aGlzLmNvbnRyb2xsZXIucXVldWUuZmluZChcbiAgICAgICAgICAoZikgPT4gZi5vcmlnaW4uaWQgPT09IGh1Yi5pZCB8fCBmLmRlc3QuaWQgPT09IGh1Yi5pZCxcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKG1hdGNoaW5nKSB7XG4gICAgICAgICAgdGhpcy5jb250cm9sbGVyLnNlbGVjdEZsaWdodChtYXRjaGluZy5pZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmh1YlZpc3VhbHMuc2V0KGh1Yi5pZCwge1xuICAgICAgICBodWIsXG4gICAgICAgIGJlYWNvbixcbiAgICAgICAgbGFiZWwsXG4gICAgICAgIGRyb3BTY2FsZTogMSxcbiAgICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU2VlZCBhbWJpZW50IGZsaWdodHMgZm9yIGxpdmVseSB0aXRsZSBzY3JlZW4gYmFja2dyb3VuZFxuICAgIHRoaXMuYW1iaWVudEZsaWdodHMgPSBbXG4gICAgICB7IG9yaWdpbjogSFVCU1s0XSwgZGVzdDogSFVCU1s4XSwgcHJvZ3Jlc3M6IDAuMTUsIHNwZWVkOiAwLjA0NSwgaXNWaXA6IGZhbHNlIH0sIC8vIFRva3lvIC0+IFNGXG4gICAgICB7IG9yaWdpbjogSFVCU1szXSwgZGVzdDogSFVCU1swXSwgcHJvZ3Jlc3M6IDAuNTUsIHNwZWVkOiAwLjAzOCwgaXNWaXA6IHRydWUgfSwgIC8vIFlhbmdvbiAtPiBMb25kb25cbiAgICAgIHsgb3JpZ2luOiBIVUJTWzhdLCBkZXN0OiBIVUJTWzVdLCBwcm9ncmVzczogMC44LCBzcGVlZDogMC4wNCwgaXNWaXA6IGZhbHNlIH0sICAgLy8gU0YgLT4gU3lkbmV5XG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGFmIG9mIHRoaXMuYW1iaWVudEZsaWdodHMpIHtcbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIGFmLmlzVmlwID8gJ2pldF92aXAnIDogJ2pldF9zdGFuZGFyZCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg5KTtcbiAgICAgIHRoaXMuYW1iaWVudFBsYW5lcy5wdXNoKHNwcik7XG4gICAgfVxuXG4gICAgLy8gQmluZCByZXNpemUgJiBjb250cm9sbGVyIGV2ZW50c1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgaWYgKHRoaXMuY29udHJvbGxlcikge1xuICAgICAgdGhpcy5vbkZsaWdodFNwYXduZWRCb3VuZCA9IChyZXE6IEZsaWdodFJlcXVlc3QpID0+IHtcbiAgICAgICAgY29uc3Qgb3JpZ1ZpcyA9IHRoaXMuaHViVmlzdWFscy5nZXQocmVxLm9yaWdpbi5pZCk7XG4gICAgICAgIGNvbnN0IGRlc3RWaXMgPSB0aGlzLmh1YlZpc3VhbHMuZ2V0KHJlcS5kZXN0LmlkKTtcbiAgICAgICAgaWYgKG9yaWdWaXMpIG9yaWdWaXMuZHJvcFNjYWxlID0gMi4wO1xuICAgICAgICBpZiAoZGVzdFZpcykgZGVzdFZpcy5kcm9wU2NhbGUgPSAxLjc1O1xuICAgICAgICBjb25zdCBwID0gdGhpcy5odWJUb1NjcmVlbihyZXEub3JpZ2luKTtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgIHg6IHAueCxcbiAgICAgICAgICB5OiBwLnksXG4gICAgICAgICAgcmFkaXVzOiA4LFxuICAgICAgICAgIG1heFJhZGl1czogNDYsXG4gICAgICAgICAgY29sb3I6IHJlcS5pc1ZpcCA/IDB4ZmZkMTY2IDogMHgzOGYyZmYsXG4gICAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgfSk7XG4gICAgICB9O1xuXG4gICAgICB0aGlzLm9uRmxpZ2h0RGlzcGF0Y2hlZEJvdW5kID0gKGY6IEFjdGl2ZUZsaWdodCkgPT4ge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5odWJUb1NjcmVlbihmLm9yaWdpbik7XG4gICAgICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgICAgICB4OiBwLngsXG4gICAgICAgICAgeTogcC55LFxuICAgICAgICAgIHJhZGl1czogNixcbiAgICAgICAgICBtYXhSYWRpdXM6IDQyLFxuICAgICAgICAgIGNvbG9yOiBmLmlzVmlwID8gMHhmZmQxNjYgOiAweDRhZGU4MCxcbiAgICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgfSk7XG4gICAgICB9O1xuXG4gICAgICB0aGlzLm9uRmxpZ2h0TGFuZGVkQm91bmQgPSAoZjogQWN0aXZlRmxpZ2h0KSA9PiB7XG4gICAgICAgIGNvbnN0IHNwciA9IHRoaXMucGxhbmVTcHJpdGVzLmdldChmLmlkKTtcbiAgICAgICAgaWYgKHNwcikge1xuICAgICAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5wbGFuZVNwcml0ZXMuZGVsZXRlKGYuaWQpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmh1YlRvU2NyZWVuKGYuZGVzdCk7XG4gICAgICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgICAgICB4OiBwLngsXG4gICAgICAgICAgeTogcC55LFxuICAgICAgICAgIHJhZGl1czogNixcbiAgICAgICAgICBtYXhSYWRpdXM6IDU0LFxuICAgICAgICAgIGNvbG9yOiAweDRhZGU4MCxcbiAgICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgfSk7XG4gICAgICB9O1xuXG4gICAgICB0aGlzLm9uSWRsUHVsc2VCb3VuZCA9IChmOiBBY3RpdmVGbGlnaHQpID0+IHtcbiAgICAgICAgY29uc3QgaWRsWCA9IHRoaXMubWFwUmVjdC54ICsgbG9uVG9Ob3JtWCgxODApICogdGhpcy5tYXBSZWN0Lnc7XG4gICAgICAgIGNvbnN0IG1pZFkgPSAodGhpcy5odWJUb1NjcmVlbihmLm9yaWdpbikueSArIHRoaXMuaHViVG9TY3JlZW4oZi5kZXN0KS55KSAqIDAuNTtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgIHg6IGlkbFgsXG4gICAgICAgICAgeTogbWlkWSxcbiAgICAgICAgICByYWRpdXM6IDgsXG4gICAgICAgICAgbWF4UmFkaXVzOiA2OCxcbiAgICAgICAgICBjb2xvcjogMHhmZjVjYTgsXG4gICAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIH0pO1xuICAgICAgfTtcblxuICAgICAgdGhpcy5vbkNvbm5lY3Rpb25NaXNzZWRCb3VuZCA9ICh7IGZsaWdodCB9KSA9PiB7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmh1YlRvU2NyZWVuKGZsaWdodC5kZXN0KTtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgIHg6IHAueCxcbiAgICAgICAgICB5OiBwLnksXG4gICAgICAgICAgcmFkaXVzOiAxMCxcbiAgICAgICAgICBtYXhSYWRpdXM6IDcyLFxuICAgICAgICAgIGNvbG9yOiAweGZmNGQ2ZCxcbiAgICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgfSk7XG4gICAgICB9O1xuXG4gICAgICB0aGlzLm9uWm9uZUhpZ2hsaWdodEJvdW5kID0gKCkgPT4gdGhpcy5kcmF3U3RhdGljTWFwKCk7XG5cbiAgICAgIHRoaXMuY29udHJvbGxlci5vbignZmxpZ2h0U3Bhd25lZCcsIHRoaXMub25GbGlnaHRTcGF3bmVkQm91bmQpO1xuICAgICAgdGhpcy5jb250cm9sbGVyLm9uKCdmbGlnaHREaXNwYXRjaGVkJywgdGhpcy5vbkZsaWdodERpc3BhdGNoZWRCb3VuZCk7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIub24oJ2ZsaWdodExhbmRlZCcsIHRoaXMub25GbGlnaHRMYW5kZWRCb3VuZCk7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIub24oJ2lkbFB1bHNlJywgdGhpcy5vbklkbFB1bHNlQm91bmQpO1xuICAgICAgdGhpcy5jb250cm9sbGVyLm9uKCdjb25uZWN0aW9uTWlzc2VkJywgdGhpcy5vbkNvbm5lY3Rpb25NaXNzZWRCb3VuZCk7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIub24oJ3pvbmVIaWdobGlnaHQnLCB0aGlzLm9uWm9uZUhpZ2hsaWdodEJvdW5kKTtcbiAgICB9XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgaWYgKHRoaXMuY29udHJvbGxlcikge1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIub2ZmKCdmbGlnaHRTcGF3bmVkJywgdGhpcy5vbkZsaWdodFNwYXduZWRCb3VuZCk7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5vZmYoJ2ZsaWdodERpc3BhdGNoZWQnLCB0aGlzLm9uRmxpZ2h0RGlzcGF0Y2hlZEJvdW5kKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLm9mZignZmxpZ2h0TGFuZGVkJywgdGhpcy5vbkZsaWdodExhbmRlZEJvdW5kKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLm9mZignaWRsUHVsc2UnLCB0aGlzLm9uSWRsUHVsc2VCb3VuZCk7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5vZmYoJ2Nvbm5lY3Rpb25NaXNzZWQnLCB0aGlzLm9uQ29ubmVjdGlvbk1pc3NlZEJvdW5kKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLm9mZignem9uZUhpZ2hsaWdodCcsIHRoaXMub25ab25lSGlnaGxpZ2h0Qm91bmQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMuY29udHJvbGxlcj8uZW1pdCgnc2NlbmVSZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSgpOiB2b2lkIHtcbiAgICBjb25zdCBXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldCgncmFkYXJfb2NlYW4nKS5nZXRTb3VyY2VJbWFnZSgpO1xuICAgIGNvbnN0IHNjYWxlQmcgPSBNYXRoLm1heChXIC8gdGV4LndpZHRoLCBIIC8gdGV4LmhlaWdodCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKFcgKiAwLjUsIEggKiAwLjUpLnNldFNjYWxlKHNjYWxlQmcpO1xuXG4gICAgLy8gUmVzZXJ2ZSBjbGVhbiB2aXN1YWwgbWFyZ2lucyBmb3IgdG9wIGJhciAoKyBjbG9ja3MpIGFuZCBib3R0b20gZGVjayBzbyB0aGUgbWFwIHNpdHMgdW5vYnN0cnVjdGVkXG4gICAgY29uc3QgaXNTaG9ydCA9IEggPCA0NjA7XG4gICAgY29uc3QgaXNOYXJyb3cgPSBXIDw9IDkwMDtcbiAgICBjb25zdCB0b3BQYWQgPSBpc1Nob3J0ID8gNDggOiBpc05hcnJvdyA/IDU2IDogOTQ7XG4gICAgY29uc3QgYm90dG9tUGFkID0gaXNTaG9ydCA/IDEzMiA6IGlzTmFycm93ID8gMTY4IDogMTg2O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBNYXRoLm1heCgxMiwgTWF0aC5yb3VuZChXICogMC4wMikpO1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCBXIC0gc2lkZVBhZCAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE0MCwgSCAtIHRvcFBhZCAtIGJvdHRvbVBhZCk7XG5cbiAgICAvLyBLZWVwIHBsZWFzaW5nIHdvcmxkIG1hcCBhc3BlY3QgKH4yLjE1IDogMSkgd2hpbGUgZmlsbGluZyBhdmFpbGFibGUgc3RhZ2UgY2xlYW5seVxuICAgIGxldCBtYXBXID0gYXZhaWxXO1xuICAgIGxldCBtYXBIID0gbWFwVyAvIDIuMjU7XG4gICAgaWYgKG1hcEggPiBhdmFpbEgpIHtcbiAgICAgIG1hcEggPSBhdmFpbEg7XG4gICAgICBtYXBXID0gTWF0aC5taW4oYXZhaWxXLCBtYXBIICogMi40NSk7XG4gICAgfVxuXG4gICAgdGhpcy5tYXBSZWN0ID0ge1xuICAgICAgeDogTWF0aC5yb3VuZCgoVyAtIG1hcFcpICogMC41KSxcbiAgICAgIHk6IE1hdGgucm91bmQodG9wUGFkICsgKGF2YWlsSCAtIG1hcEgpICogMC41KSxcbiAgICAgIHc6IE1hdGgucm91bmQobWFwVyksXG4gICAgICBoOiBNYXRoLnJvdW5kKG1hcEgpLFxuICAgIH07XG5cbiAgICBjb25zdCBpZGxYID0gdGhpcy5tYXBSZWN0LnggKyBsb25Ub05vcm1YKDE4MCkgKiB0aGlzLm1hcFJlY3QudztcbiAgICB0aGlzLmlkbExhYmVsLnNldFBvc2l0aW9uKGlkbFgsIHRoaXMubWFwUmVjdC55ICsgMTIpO1xuXG4gICAgLy8gUmVwb3NpdGlvbiBodWJzXG4gICAgY29uc3QgYmVhY29uU2NhbGUgPSBNYXRoLm1heCgwLjA4NSwgTWF0aC5taW4oMC4xMzUsIHRoaXMubWFwUmVjdC53IC8gOTgwMCkpO1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuaHViVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuaHViVG9TY3JlZW4odmlzLmh1Yik7XG4gICAgICB2aXMuYmVhY29uLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXRTY2FsZShiZWFjb25TY2FsZSk7XG4gICAgICBjb25zdCBsYWJlbER4ID0gdmlzLmh1Yi5pZCA9PT0gJ1NZRCcgPyAtMTggOiB2aXMuaHViLmlkID09PSAnQUtMJyA/IDIwIDogMDtcbiAgICAgIHZpcy5sYWJlbC5zZXRQb3NpdGlvbihwLnggKyBsYWJlbER4LCBwLnkgKyAxMik7XG4gICAgICB2aXMubGFiZWwuc2V0Rm9udFNpemUoVyA8IDkwMCA/ICcxMHB4JyA6ICcxMXB4Jyk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3U3RhdGljTWFwKCk7XG4gIH1cblxuICBwcml2YXRlIGh1YlRvU2NyZWVuKGh1YjogQWlycG9ydEh1Yik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMubWFwUmVjdC54ICsgbG9uVG9Ob3JtWChodWIubG9uKSAqIHRoaXMubWFwUmVjdC53LFxuICAgICAgeTogdGhpcy5tYXBSZWN0LnkgKyBsYXRUb05vcm1ZKGh1Yi5sYXQpICogdGhpcy5tYXBSZWN0LmgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXRpY01hcCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5tYXBTdGF0aWNHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gdGhpcy5tYXBSZWN0O1xuXG4gICAgLy8gTWFwIHN1YnRsZSBiYWNraW5nIHBsYXRlXG4gICAgZy5maWxsU3R5bGUoMHgwNjEzMjUsIDAuNTIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuXG4gICAgLy8gMjQgdmVydGljYWwgMTVcdTAwQjAgbG9uZ2l0dWRlIHRpbWUtem9uZSBiYW5kc1xuICAgIGNvbnN0IGNvbFcgPSB3IC8gMjQ7XG4gICAgY29uc3QgaGlnaGxpZ2h0T2Zmc2V0ID0gdGhpcy5jb250cm9sbGVyPy5oaWdobGlnaHRlZFpvbmVPZmZzZXQgPz8gbnVsbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGNvbFggPSB4ICsgaSAqIGNvbFc7XG4gICAgICBjb25zdCB6b25lT2Zmc2V0ID0gT1JERVJFRF9aT05FU1tpXTtcblxuICAgICAgaWYgKGhpZ2hsaWdodE9mZnNldCAhPT0gbnVsbCAmJiB6b25lT2Zmc2V0ID09PSBoaWdobGlnaHRPZmZzZXQpIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgzOGYyZmYsIDAuMTYpO1xuICAgICAgICBnLmZpbGxSZWN0KGNvbFgsIHksIGNvbFcsIGgpO1xuICAgICAgfSBlbHNlIGlmIChpICUgMiA9PT0gMCkge1xuICAgICAgICBnLmZpbGxTdHlsZSgweDBjMjIzYywgMC4xOCk7XG4gICAgICAgIGcuZmlsbFJlY3QoY29sWCwgeSwgY29sVywgaCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE1lcmlkaWFuIGxpbmVcbiAgICAgIGcubGluZVN0eWxlKDEsIDB4MzhmMmZmLCAwLjEyKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjb2xYLCB5KTtcbiAgICAgIGcubGluZVRvKGNvbFgsIHkgKyBoKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIEVxdWF0b3IgJiBUcm9waWNzIHN1YnRsZSBsYXRpdHVkZSBsaW5lc1xuICAgIGNvbnN0IGVxWSA9IHkgKyBsYXRUb05vcm1ZKDApICogaDtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDM4ZjJmZiwgMC4xOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh4LCBlcVkpO1xuICAgIGcubGluZVRvKHggKyB3LCBlcVkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUHJpbWUgTWVyaWRpYW4gKDBcdTAwQjAgTG9uZG9uKSBzdWJ0bGUgY3lhbiBoaWdobGlnaHRcbiAgICBjb25zdCBwbVggPSB4ICsgbG9uVG9Ob3JtWCgwKSAqIHc7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDM4ZjJmZiwgMC4zNSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhwbVgsIHkpO1xuICAgIGcubGluZVRvKHBtWCwgeSArIGgpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRHJhdyB2ZWN0b3IgY29udGluZW50c1xuICAgIGZvciAoY29uc3QgcG9seSBvZiBDT05USU5FTlRfUE9MWUdPTlMpIHtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTAyOTQ0LCAwLjg2KTtcbiAgICAgIGcubGluZVN0eWxlKDEuMywgMHgzOGYyZmYsIDAuNDUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9seS5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBweCA9IHggKyBsb25Ub05vcm1YKHBvbHlbaV1bMF0pICogdztcbiAgICAgICAgY29uc3QgcHkgPSB5ICsgbGF0VG9Ob3JtWShwb2x5W2ldWzFdKSAqIGg7XG4gICAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0ZWQgMTgwXHUwMEIwIEludGVybmF0aW9uYWwgRGF0ZSBMaW5lIGFjcm9zcyB0aGUgUGFjaWZpYyFcbiAgICBjb25zdCBpZGxYID0geCArIGxvblRvTm9ybVgoMTgwKSAqIHc7XG4gICAgZy5saW5lU3R5bGUoNiwgMHhmZjVjYTgsIDAuMTgpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oaWRsWCwgeSk7XG4gICAgZy5saW5lVG8oaWRsWCwgeSArIGgpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgZy5saW5lU3R5bGUoMiwgMHhmZjVjYTgsIDAuODgpO1xuICAgIGNvbnN0IGRhc2hMZW4gPSAxMDtcbiAgICBmb3IgKGxldCBkeSA9IHkgKyAyNDsgZHkgPCB5ICsgaCAtIDg7IGR5ICs9IGRhc2hMZW4gKiAxLjcpIHtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhpZGxYLCBkeSk7XG4gICAgICBnLmxpbmVUbyhpZGxYLCBNYXRoLm1pbih5ICsgaCAtIDQsIGR5ICsgZGFzaExlbikpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgZnJhbWVcbiAgICBnLmxpbmVTdHlsZSgxLjIsIDB4MzhmMmZmLCAwLjM0KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGF5TmlnaHRUZXJtaW5hdG9yKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnRlcm1pbmF0b3JHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gdGhpcy5tYXBSZWN0O1xuICAgIGNvbnN0IHV0YyA9IHRoaXMuY29udHJvbGxlciA/IHRoaXMuY29udHJvbGxlci51dGNIb3VycyA6IDEyO1xuXG4gICAgLy8gU3Vic29sYXIgbG9uZ2l0dWRlOiBzdW4gaXMgYXQgMFx1MDBCMCBhdCAxMjowMCBVVEMsIG1vdmVzIDE1XHUwMEIwIFdlc3QgcGVyIGhvdXJcbiAgICBjb25zdCBzdW5Mb24gPSAoMTIgLSB1dGMpICogMTU7XG4gICAgLy8gU2xpZ2h0IG5vcnRoZXJuLXNwcmluZyBheGlhbCB0aWx0ICh+MTZcdTAwQjBOIGluIE1heSkgZ2l2ZXMgdGhlIGNsYXNzaWMgY3VydmVkIHRlcm1pbmF0b3Igd2F2ZSFcbiAgICBjb25zdCBkZWNsUmFkID0gKDE2ICogTWF0aC5QSSkgLyAxODA7XG4gICAgY29uc3QgdGFuRGVjbCA9IE1hdGgudGFuKGRlY2xSYWQpO1xuXG4gICAgY29uc3Qgc3RlcHMgPSA3MjtcbiAgICBjb25zdCBuaWdodFBvaW50czogQXJyYXk8eyBweDogbnVtYmVyOyBweTogbnVtYmVyIH0+ID0gW107XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHN0ZXBzO1xuICAgICAgbGV0IGxvbiA9IC0zMCArIHUgKiAzNjA7XG4gICAgICBpZiAobG9uID4gMTgwKSBsb24gLT0gMzYwO1xuICAgICAgY29uc3QgaG91ckFuZ2xlUmFkID0gKChsb24gLSBzdW5Mb24pICogTWF0aC5QSSkgLyAxODA7XG4gICAgICAvLyBUZXJtaW5hdG9yIGxhdGl0dWRlOiB0YW4obGF0KSA9IC1jb3MoSCkgLyB0YW4oZGVjbClcbiAgICAgIGNvbnN0IHRlcm1MYXRSYWQgPSBNYXRoLmF0YW4oLU1hdGguY29zKGhvdXJBbmdsZVJhZCkgLyB0YW5EZWNsKTtcbiAgICAgIGNvbnN0IHRlcm1MYXREZWcgPSAodGVybUxhdFJhZCAqIDE4MCkgLyBNYXRoLlBJO1xuICAgICAgY29uc3QgcHggPSB4ICsgdSAqIHc7XG4gICAgICBjb25zdCBweSA9IHkgKyBsYXRUb05vcm1ZKHRlcm1MYXREZWcpICogaDtcbiAgICAgIG5pZ2h0UG9pbnRzLnB1c2goeyBweCwgcHkgfSk7XG4gICAgfVxuXG4gICAgLy8gU2luY2Ugc3VuIGlzIGluIE5vcnRoZXJuIEhlbWlzcGhlcmUgKCsxNlx1MDBCME4pLCBzb3V0aGVybiBzaWRlIG9mIHRlcm1pbmF0b3IgY3VydmUgaXMgbmlnaHRcbiAgICBnLmZpbGxTdHlsZSgweDAzMDgxNiwgMC40NCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh4LCB5ICsgaCk7XG4gICAgZm9yIChjb25zdCBwdCBvZiBuaWdodFBvaW50cykge1xuICAgICAgZy5saW5lVG8ocHQucHgsIHB0LnB5KTtcbiAgICB9XG4gICAgZy5saW5lVG8oeCArIHcsIHkgKyBoKTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcblxuICAgIC8vIFNvZnQgdHdpbGlnaHQgZ29sZGVuLWN5YW4gZ2xvdyByaWdodCBhbG9uZyB0aGUgdGVybWluYXRvciB3YXZlXG4gICAgZy5saW5lU3R5bGUoNiwgMHhmZmI3NGQsIDAuMTQpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuaWdodFBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcHQgPSBuaWdodFBvaW50c1tpXTtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhwdC5weCwgcHQucHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhwdC5weCwgcHQucHkpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDEuNiwgMHhmZmUwODIsIDAuNDYpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuaWdodFBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcHQgPSBuaWdodFBvaW50c1tpXTtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyhwdC5weCwgcHQucHkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyhwdC5weCwgcHQucHkpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QXJjUG9pbnQoXG4gICAgcDA6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSxcbiAgICBwMjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICAgIHQ6IG51bWJlcixcbiAgKTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgYW5nbGU6IG51bWJlciB9IHtcbiAgICBjb25zdCBkeCA9IHAyLnggLSBwMC54O1xuICAgIGNvbnN0IGR5ID0gcDIueSAtIHAwLnk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBjb25zdCBsaWZ0ID0gTWF0aC5taW4oNzIsIGRpc3QgKiAwLjIyKTtcbiAgICBjb25zdCBjeCA9IChwMC54ICsgcDIueCkgKiAwLjU7XG4gICAgY29uc3QgY3kgPSAocDAueSArIHAyLnkpICogMC41IC0gbGlmdDtcblxuICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgIGNvbnN0IHggPSBpbnYgKiBpbnYgKiBwMC54ICsgMiAqIGludiAqIHQgKiBjeCArIHQgKiB0ICogcDIueDtcbiAgICBjb25zdCB5ID0gaW52ICogaW52ICogcDAueSArIDIgKiBpbnYgKiB0ICogY3kgKyB0ICogdCAqIHAyLnk7XG5cbiAgICBjb25zdCB0eCA9IDIgKiBpbnYgKiAoY3ggLSBwMC54KSArIDIgKiB0ICogKHAyLnggLSBjeCk7XG4gICAgY29uc3QgdHkgPSAyICogaW52ICogKGN5IC0gcDAueSkgKyAyICogdCAqIChwMi55IC0gY3kpO1xuICAgIHJldHVybiB7IHgsIHksIGFuZ2xlOiBNYXRoLmF0YW4yKHR5LCB0eCkgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FyYyhcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgb3JpZ2luOiBBaXJwb3J0SHViLFxuICAgIGRlc3Q6IEFpcnBvcnRIdWIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICAgIGRhc2hlZCA9IGZhbHNlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwMCA9IHRoaXMuaHViVG9TY3JlZW4ob3JpZ2luKTtcbiAgICBjb25zdCBwMiA9IHRoaXMuaHViVG9TY3JlZW4oZGVzdCk7XG4gICAgY29uc3Qgc2VncyA9IDI4O1xuICAgIGcubGluZVN0eWxlKGxpbmVXaWR0aCwgY29sb3IsIGFscGhhKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnczsgaSsrKSB7XG4gICAgICBpZiAoZGFzaGVkICYmIGkgJSAyID09PSAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmdldEFyY1BvaW50KHAwLCBwMiwgaSAvIHNlZ3MpO1xuICAgICAgY29uc3QgYiA9IHRoaXMuZ2V0QXJjUG9pbnQocDAsIHAyLCAoaSArIDEpIC8gc2Vncyk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgZy5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuY29udHJvbGxlcikge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnN0ZXAoZHQpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0RheU5pZ2h0VGVybWluYXRvcigpO1xuXG4gICAgY29uc3QgZyA9IHRoaXMuZHluYW1pY0dmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBzZWxlY3RlZCA9IHRoaXMuY29udHJvbGxlcj8uZ2V0U2VsZWN0ZWRGbGlnaHQoKSA/PyBudWxsO1xuICAgIGNvbnN0IGJhc2VCZWFjb25TY2FsZSA9IE1hdGgubWF4KDAuMDg1LCBNYXRoLm1pbigwLjEzNSwgdGhpcy5tYXBSZWN0LncgLyA5ODAwKSk7XG4gICAgY29uc3QgcGxhbmVTY2FsZSA9IE1hdGgubWF4KDAuMDk1LCBNYXRoLm1pbigwLjE1LCB0aGlzLm1hcFJlY3QudyAvIDgyMDApKTtcblxuICAgIC8vIFVwZGF0ZSBodWIgYmVhY29ucyAmIGhpZ2hsaWdodCByaW5nc1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuaHViVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgdmlzLmRyb3BTY2FsZSArPSAoMSAtIHZpcy5kcm9wU2NhbGUpICogTWF0aC5taW4oMSwgZHQgKiA4KTtcbiAgICAgIGNvbnN0IGlzT3JpZyA9IHNlbGVjdGVkPy5vcmlnaW4uaWQgPT09IHZpcy5odWIuaWQ7XG4gICAgICBjb25zdCBpc0Rlc3QgPSBzZWxlY3RlZD8uZGVzdC5pZCA9PT0gdmlzLmh1Yi5pZDtcbiAgICAgIGNvbnN0IGhhc1JlYm9vayA9IHRoaXMuY29udHJvbGxlcj8ucmVib29rQWxlcnRzLnNvbWUoKHIpID0+IHIuZGVzdC5pZCA9PT0gdmlzLmh1Yi5pZCkgPz8gZmFsc2U7XG5cbiAgICAgIGNvbnN0IHAgPSB0aGlzLmh1YlRvU2NyZWVuKHZpcy5odWIpO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1ICsgdmlzLnB1bHNlUGhhc2UpO1xuXG4gICAgICBpZiAoaGFzUmVib29rKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZjRkNmQsIDAuNTUgKyBwdWxzZSAqIDAuNDUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTYgKyBwdWxzZSAqIDEwKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNPcmlnKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDIuMiwgMHgzOGYyZmYsIDAuNjUgKyBwdWxzZSAqIDAuMzUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTUgKyBwdWxzZSAqIDYpO1xuICAgICAgfSBlbHNlIGlmIChpc0Rlc3QpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMi4yLCAweGZmZDE2NiwgMC42NSArIHB1bHNlICogMC4zNSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCAxNSArIHB1bHNlICogNik7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGJvb3N0ID0gaXNPcmlnIHx8IGlzRGVzdCA/IDEuMjUgOiAxLjA7XG4gICAgICB2aXMuYmVhY29uLnNldFNjYWxlKGJhc2VCZWFjb25TY2FsZSAqIHZpcy5kcm9wU2NhbGUgKiBib29zdCk7XG4gICAgICBpZiAoaGFzUmVib29rKSB7XG4gICAgICAgIHZpcy5iZWFjb24uc2V0VGludCgweGZmNmI4MSk7XG4gICAgICB9IGVsc2UgaWYgKGlzRGVzdCkge1xuICAgICAgICB2aXMuYmVhY29uLnNldFRpbnQoMHhmZmQxNjYpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLmJlYWNvbi5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IHNlbGVjdGVkIGZsaWdodCBwcmV2aWV3IGFyY1xuICAgIGlmIChzZWxlY3RlZCAmJiB0aGlzLmNvbnRyb2xsZXI/LnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBhcmNDb2xvciA9IHNlbGVjdGVkLmlkbENyb3NzaW5nICE9PSAnbm9uZSdcbiAgICAgICAgPyAweGZmNWNhOFxuICAgICAgICA6IHNlbGVjdGVkLmlzVmlwXG4gICAgICAgICAgPyAweGZmZDE2NlxuICAgICAgICAgIDogMHgzOGYyZmY7XG4gICAgICB0aGlzLmRyYXdBcmMoZywgc2VsZWN0ZWQub3JpZ2luLCBzZWxlY3RlZC5kZXN0LCBhcmNDb2xvciwgMC4yNSwgNiwgZmFsc2UpO1xuICAgICAgdGhpcy5kcmF3QXJjKGcsIHNlbGVjdGVkLm9yaWdpbiwgc2VsZWN0ZWQuZGVzdCwgYXJjQ29sb3IsIDAuOTIsIDIuMiwgdHJ1ZSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBhY3RpdmUgZGlzcGF0Y2hlZCBmbGlnaHRzICYgbW92ZSBqZXQgc3ByaXRlc1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGlmICh0aGlzLmNvbnRyb2xsZXIpIHtcbiAgICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmNvbnRyb2xsZXIuYWN0aXZlRmxpZ2h0cykge1xuICAgICAgICBhY3RpdmVJZHMuYWRkKGYuaWQpO1xuICAgICAgICBjb25zdCBhcmNDb2xvciA9IGYuaXNWaXAgPyAweGZmZDE2NiA6IGYuaWRsQ3Jvc3NpbmcgIT09ICdub25lJyA/IDB4ZmY5ZWM5IDogMHg0YWRlODA7XG4gICAgICAgIHRoaXMuZHJhd0FyYyhnLCBmLm9yaWdpbiwgZi5kZXN0LCBhcmNDb2xvciwgMC41NSwgMS44LCBmYWxzZSk7XG5cbiAgICAgICAgbGV0IHNwciA9IHRoaXMucGxhbmVTcHJpdGVzLmdldChmLmlkKTtcbiAgICAgICAgaWYgKCFzcHIpIHtcbiAgICAgICAgICBzcHIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBmLmlzVmlwID8gJ2pldF92aXAnIDogJ2pldF9zdGFuZGFyZCcpXG4gICAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgICAgLnNldERlcHRoKDEwKTtcbiAgICAgICAgICB0aGlzLnBsYW5lU3ByaXRlcy5zZXQoZi5pZCwgc3ByKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHAwID0gdGhpcy5odWJUb1NjcmVlbihmLm9yaWdpbik7XG4gICAgICAgIGNvbnN0IHAyID0gdGhpcy5odWJUb1NjcmVlbihmLmRlc3QpO1xuICAgICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0QXJjUG9pbnQocDAsIHAyLCBNYXRoLm1pbigxLCBmLnByb2dyZXNzKSk7XG4gICAgICAgIHNwci5zZXRQb3NpdGlvbihwdC54LCBwdC55KS5zZXRSb3RhdGlvbihwdC5hbmdsZSkuc2V0U2NhbGUocGxhbmVTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuICAgIC8vIENsZWFudXAgYW55IHN0YWxlIHBsYW5lIHNwcml0ZXNcbiAgICBmb3IgKGNvbnN0IFtpZCwgc3ByXSBvZiB0aGlzLnBsYW5lU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgc3ByLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wbGFuZVNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIGFtYmllbnQgYmFja2dyb3VuZCBqZXRzIG9uIHRpdGxlIHNjcmVlbiAoc3VidGxlIG9uIGdhbWVwbGF5KVxuICAgIGNvbnN0IHNob3dBbWJpZW50ID0gIXRoaXMuY29udHJvbGxlciB8fCB0aGlzLmNvbnRyb2xsZXIuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hbWJpZW50RmxpZ2h0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYWYgPSB0aGlzLmFtYmllbnRGbGlnaHRzW2ldO1xuICAgICAgY29uc3Qgc3ByID0gdGhpcy5hbWJpZW50UGxhbmVzW2ldO1xuICAgICAgaWYgKCFzcHIpIGNvbnRpbnVlO1xuICAgICAgc3ByLnNldFZpc2libGUoc2hvd0FtYmllbnQpO1xuICAgICAgaWYgKCFzaG93QW1iaWVudCkgY29udGludWU7XG5cbiAgICAgIGFmLnByb2dyZXNzID0gKGFmLnByb2dyZXNzICsgZHQgKiBhZi5zcGVlZCkgJSAxO1xuICAgICAgdGhpcy5kcmF3QXJjKGcsIGFmLm9yaWdpbiwgYWYuZGVzdCwgYWYuaXNWaXAgPyAweGZmZDE2NiA6IDB4MzhmMmZmLCAwLjMyLCAxLjQsIHRydWUpO1xuICAgICAgY29uc3QgcDAgPSB0aGlzLmh1YlRvU2NyZWVuKGFmLm9yaWdpbik7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuaHViVG9TY3JlZW4oYWYuZGVzdCk7XG4gICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0QXJjUG9pbnQocDAsIHAyLCBhZi5wcm9ncmVzcyk7XG4gICAgICBzcHIuc2V0UG9zaXRpb24ocHQueCwgcHQueSkuc2V0Um90YXRpb24ocHQuYW5nbGUpLnNldFNjYWxlKHBsYW5lU2NhbGUgKiAwLjk1KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZXhwYW5kaW5nIHJhZGFyIHJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gZHQgKiA3ODtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAxLjQ7XG4gICAgICBpZiAoci5hbHBoYSA8PSAwIHx8IHIucmFkaXVzID49IHIubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZy5saW5lU3R5bGUoMi4yLCByLmNvbG9yLCBNYXRoLm1heCgwLCByLmFscGhhKSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2FtZUNvbnRyb2xsZXIsIFRvYXN0RXZlbnQgfSBmcm9tICcuLi9nYW1lL0dhbWVDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgU291bmRNYW5hZ2VyIH0gZnJvbSAnLi4vYXVkaW8vc291bmRNYW5hZ2VyJztcbmltcG9ydCB7XG4gIE9SREVSRURfWk9ORVMsXG4gIGZvcm1hdERheUluZGV4LFxuICBmb3JtYXRIb3VyLFxuICBmb3JtYXRMb25naXR1ZGUsXG4gIGZvcm1hdFV0Y09mZnNldCxcbn0gZnJvbSAnLi4vZGF0YS93b3JsZERhdGEnO1xuXG5leHBvcnQgY2xhc3MgSHVkT3ZlcmxheSB7XG4gIHByaXZhdGUgY29udHJvbGxlcjogR2FtZUNvbnRyb2xsZXI7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kTWFuYWdlcjtcblxuICBwcml2YXRlIHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuICBwcml2YXRlIGhhemFyZFZpZ25ldHRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hhemFyZC12aWduZXR0ZScpITtcbiAgcHJpdmF0ZSB0b2FzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICBwcml2YXRlIGh1ZFNoaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGlmdCcpITtcbiAgcHJpdmF0ZSBodWRVdGMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXV0YycpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgaHVkUmVwVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXAtdmFsJykhO1xuICBwcml2YXRlIGh1ZFJlcEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlcC1maWxsJykhO1xuXG4gIHByaXZhdGUgYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY2xvY2tzU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ybGQtY2xvY2tzLXN0cmlwJykhO1xuICBwcml2YXRlIGNsb2NrQ2VsbHM6IEFycmF5PHsgb2Zmc2V0OiBudW1iZXI7IGVsOiBIVE1MRGl2RWxlbWVudDsgdGltZUVsOiBIVE1MU3BhbkVsZW1lbnQgfT4gPSBbXTtcblxuICBwcml2YXRlIHF1ZXVlQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVldWUtY291bnQnKSE7XG4gIHByaXZhdGUgZmxpZ2h0UXVldWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmbGlnaHQtcXVldWUnKSE7XG5cbiAgcHJpdmF0ZSBjb25zb2xlRmxpZ2h0SWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uc29sZS1mbGlnaHQtaWQnKSE7XG4gIHByaXZhdGUgY29uc29sZUJhZGdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25zb2xlLWJhZGdlcycpITtcbiAgcHJpdmF0ZSBkaXNwT3JpZ05hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzcC1vcmlnLW5hbWUnKSE7XG4gIHByaXZhdGUgZGlzcE9yaWdNZXRhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc3Atb3JpZy1tZXRhJykhO1xuICBwcml2YXRlIGRpc3BEZXN0TmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNwLWRlc3QtbmFtZScpITtcbiAgcHJpdmF0ZSBkaXNwRGVzdE1ldGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzcC1kZXN0LW1ldGEnKSE7XG4gIHByaXZhdGUgZGlzcER1cmF0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc3AtZHVyYXRpb24nKSE7XG4gIHByaXZhdGUgZGlzcERlcFRpbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzcC1kZXAtdGltZScpITtcbiAgcHJpdmF0ZSBkaXNwRGVwRGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNwLWRlcC1kYXRlJykhO1xuICBwcml2YXRlIG1hdGhHdWlkZUJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXRoLWd1aWRlLWJveCcpITtcbiAgcHJpdmF0ZSBkaXNwQXJyVGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXNwLWFyci10aW1lJykhO1xuXG4gIHByaXZhdGUgYnRuRGF5TTEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRheS1tMScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRheTAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRheS0wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRGF5UDEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRheS1wMScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGxibERheU0xID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xibC1kYXktbTEnKSE7XG4gIHByaXZhdGUgbGJsRGF5MCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYmwtZGF5LTAnKSE7XG4gIHByaXZhdGUgbGJsRGF5UDEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGJsLWRheS1wMScpITtcbiAgcHJpdmF0ZSBidG5EaXNwYXRjaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGlzcGF0Y2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRpdGxlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbmRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtbW9kYWwnKSE7XG4gIHByaXZhdGUgZW5kS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1raWNrZXInKSE7XG4gIHByaXZhdGUgZW5kVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXRpdGxlJykhO1xuICBwcml2YXRlIGVuZFN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIGVuZElkbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtaWRsJykhO1xuICBwcml2YXRlIGJ0bkVuZEN0YSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZW5kLWN0YScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ3VpZGVPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0Q2xvY2tNaW51dGVLZXkgPSAnJztcblxuICBjb25zdHJ1Y3Rvcihjb250cm9sbGVyOiBHYW1lQ29udHJvbGxlciwgc291bmQ6IFNvdW5kTWFuYWdlcikge1xuICAgIHRoaXMuY29udHJvbGxlciA9IGNvbnRyb2xsZXI7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuXG4gICAgdGhpcy5idWlsZFdvcmxkQ2xvY2tzKCk7XG4gICAgdGhpcy5iaW5kQ29udHJvbHMoKTtcblxuICAgIHRoaXMuY29udHJvbGxlci5vbignc3RhdGVDaGFuZ2VkJywgKCkgPT4gdGhpcy5yZW5kZXJBbGwoKSk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCdjbG9ja1RpY2snLCAoKSA9PiB0aGlzLnJlbmRlckxpdmVUaW1lcnNBbmRDbG9ja3MoKSk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCd0b2FzdCcsIChldnQ6IFRvYXN0RXZlbnQpID0+IHRoaXMuc2hvd1RvYXN0KGV2dCkpO1xuICB9XG5cbiAgbWFya1NjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU1RBUlQgU0hJRlQnO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkV29ybGRDbG9ja3MoKTogdm9pZCB7XG4gICAgdGhpcy5jbG9ja3NTdHJpcC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNsb2NrQ2VsbHMgPSBbXTtcblxuICAgIGZvciAoY29uc3Qgb2Zmc2V0IG9mIE9SREVSRURfWk9ORVMpIHtcbiAgICAgIGNvbnN0IGNlbGwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNlbGwuY2xhc3NOYW1lID0gJ2Nsb2NrLWNlbGwnO1xuICAgICAgaWYgKG9mZnNldCA9PT0gMTIpIGNlbGwuY2xhc3NMaXN0LmFkZCgnaWRsLWVkZ2UnKTtcblxuICAgICAgY29uc3QgeiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHouY2xhc3NOYW1lID0gJ2Nsb2NrLXpvbmUnO1xuICAgICAgei50ZXh0Q29udGVudCA9IG9mZnNldCA9PT0gMCA/ICdcdTAwQjEwJyA6IG9mZnNldCA+IDAgPyBgKyR7b2Zmc2V0fWAgOiBgJHtvZmZzZXR9YDtcblxuICAgICAgY29uc3QgdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHQuY2xhc3NOYW1lID0gJ2Nsb2NrLXRpbWUnO1xuICAgICAgdC50ZXh0Q29udGVudCA9ICcxMic7XG5cbiAgICAgIGNlbGwuYXBwZW5kQ2hpbGQoeik7XG4gICAgICBjZWxsLmFwcGVuZENoaWxkKHQpO1xuXG4gICAgICBjZWxsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsICgpID0+IHRoaXMuY29udHJvbGxlci5zZXRIaWdobGlnaHRlZFpvbmUob2Zmc2V0KSk7XG4gICAgICBjZWxsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHRoaXMuY29udHJvbGxlci5zZXRIaWdobGlnaHRlZFpvbmUobnVsbCkpO1xuICAgICAgY2VsbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuY29udHJvbGxlci5oaWdobGlnaHRlZFpvbmVPZmZzZXQgPT09IG9mZnNldCA/IG51bGwgOiBvZmZzZXQ7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5zZXRIaWdobGlnaHRlZFpvbmUobmV4dCk7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgndGljaycsIDAuNDUpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2xvY2tzU3RyaXAuYXBwZW5kQ2hpbGQoY2VsbCk7XG4gICAgICB0aGlzLmNsb2NrQ2VsbHMucHVzaCh7IG9mZnNldCwgZWw6IGNlbGwsIHRpbWVFbDogdCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250cm9scygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zdGFydE5ld0dhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRW5kQ3RhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuY29udHJvbGxlci5zY3JlZW4gPT09ICdzaGlmdF9jb21wbGV0ZScpIHtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnN0YXJ0U2hpZnQodGhpcy5jb250cm9sbGVyLnNoaWZ0TnVtYmVyICsgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc3RhcnROZXdHYW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5ndWlkZU9wZW4gPSAhdGhpcy5ndWlkZU9wZW47XG4gICAgICB0aGlzLmJ0bkd1aWRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuZ3VpZGVPcGVuKTtcbiAgICAgIHRoaXMubWF0aEd1aWRlQm94LmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nLCB0aGlzLmd1aWRlT3Blbik7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RpY2snLCAwLjUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdBVURJTyBPTic7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhyLW02JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLmFkanVzdElucHV0SG91cigtNikpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taHItbTEnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuYWRqdXN0SW5wdXRIb3VyKC0xKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oci1wMScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5hZGp1c3RJbnB1dEhvdXIoMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taHItcDYnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuYWRqdXN0SW5wdXRIb3VyKDYpKTtcblxuICAgIGNvbnN0IGJpbmREYXkgPSAoYnRuOiBIVE1MQnV0dG9uRWxlbWVudCwgZGVsdGE6IC0xIHwgMCB8IDEpID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5zZXRJbnB1dERheURlbHRhKGRlbHRhKSk7XG4gICAgfTtcbiAgICBiaW5kRGF5KHRoaXMuYnRuRGF5TTEsIC0xKTtcbiAgICBiaW5kRGF5KHRoaXMuYnRuRGF5MCwgMCk7XG4gICAgYmluZERheSh0aGlzLmJ0bkRheVAxLCAxKTtcblxuICAgIHRoaXMuYnRuRGlzcGF0Y2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc3VibWl0RGlzcGF0Y2goKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3Igc25hcHB5IGRlc2t0b3AgcGxheVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLmNvbnRyb2xsZXIuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmICgoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykgJiYgIXRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jb250cm9sbGVyLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmNvbnRyb2xsZXIuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5idG5FbmRDdGEuY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnKycgfHwgZS5rZXkgPT09ICc9Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5hZGp1c3RJbnB1dEhvdXIoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJy0nKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLmFkanVzdElucHV0SG91cigtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuYWRqdXN0SW5wdXRIb3VyKDYpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuYWRqdXN0SW5wdXRIb3VyKC02KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJykge1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0SW5wdXREYXlEZWx0YSgtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnNldElucHV0RGF5RGVsdGEoMCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnNldElucHV0RGF5RGVsdGEoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnN1Ym1pdERpc3BhdGNoKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnVGFiJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5jeWNsZVNlbGVjdGVkRmxpZ2h0KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnQVVESU8gT04nO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QoZXZ0OiBUb2FzdEV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEVsLnRleHRDb250ZW50ID0gZXZ0LnRleHQ7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7ZXZ0LnRvbmV9YDtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICByZW5kZXJBbGwoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY29udHJvbGxlcjtcblxuICAgIC8vIFNjcmVlbiBtb2RlIHZpc2liaWxpdHlcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QudG9nZ2xlKCd0aXRsZS1tb2RlJywgYy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBjLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5lbmRNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBjLnNjcmVlbiAhPT0gJ3NoaWZ0X2NvbXBsZXRlJyAmJiBjLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICBpZiAoYy5zY3JlZW4gPT09ICdzaGlmdF9jb21wbGV0ZScpIHtcbiAgICAgIHRoaXMuZW5kS2lja2VyLnRleHRDb250ZW50ID0gYFNISUZUICR7Yy5zaGlmdE51bWJlcn0gQ09NUExFVEUgXHUwMEI3ICR7Yy5zaGlmdENvbmZpZy5uYW1lLnRvVXBwZXJDYXNlKCl9YDtcbiAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSAnVE9XRVIgQ0xFQVJFRCc7XG4gICAgICB0aGlzLmVuZFN1YnRpdGxlLnRleHRDb250ZW50ID0gYEhpZ2ggU2NvcmU6ICR7Yy5oaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gXHUwMEI3IFJlYWR5IGZvciBoZWF2aWVyIGdsb2JhbCB0cmFmZmljP2A7XG4gICAgICB0aGlzLmJ0bkVuZEN0YS50ZXh0Q29udGVudCA9IGBTVEFSVCBTSElGVCAke2Muc2hpZnROdW1iZXIgKyAxfWA7XG4gICAgICB0aGlzLnJlbmRlckVuZFN0YXRzKCk7XG4gICAgfSBlbHNlIGlmIChjLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSAnUkVQVVRBVElPTiBERVBMRVRFRCBcdTAwQjcgUklWQUwgUE9BQ0hJTkcnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdPUEVSQVRJT05TIFNVU1BFTkRFRCc7XG4gICAgICB0aGlzLmVuZFN1YnRpdGxlLnRleHRDb250ZW50ID0gYEhpZ2ggU2NvcmU6ICR7Yy5oaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gXHUwMEI3IFJlLXN5bmMgdGhlIG1lcmlkaWFucyBhbmQgdHJ5IGFnYWluLmA7XG4gICAgICB0aGlzLmJ0bkVuZEN0YS50ZXh0Q29udGVudCA9ICdORVcgU0hJRlQnO1xuICAgICAgdGhpcy5yZW5kZXJFbmRTdGF0cygpO1xuICAgIH1cblxuICAgIC8vIFRvcCBzdGF0c1xuICAgIHRoaXMuaHVkU2hpZnQudGV4dENvbnRlbnQgPSBgU0hJRlQgJHtjLnNoaWZ0TnVtYmVyfSBcdTAwQjcgJHtjLmNvbXBsZXRlZEluU2hpZnR9LyR7Yy5zaGlmdENvbmZpZy50YXJnZXRGbGlnaHRzfWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLmh1ZFN0cmVhay50ZXh0Q29udGVudCA9IGAke2Muc3RyZWFrfVx1MDBEN2A7XG4gICAgdGhpcy5odWRSZXBWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKGMucmVwdXRhdGlvbil9JWA7XG4gICAgdGhpcy5odWRSZXBGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjLnJlcHV0YXRpb24pKX0lYDtcbiAgICB0aGlzLmh1ZFJlcEZpbGwuY2xhc3NOYW1lID0gYHJlcC1maWxsICR7Yy5yZXB1dGF0aW9uIDw9IDMwID8gJ2NyaXQnIDogYy5yZXB1dGF0aW9uIDw9IDYwID8gJ3dhcm4nIDogJyd9YDtcblxuICAgIC8vIFNvZnQgcmVkIHB1bHNpbmcgaGF6YXJkIHZpZ25ldHRlIHdoZW4gcmVib29raW5nIGFsZXJ0cyBhY3RpdmUgb3IgcmVwdXRhdGlvbiBjcml0aWNhbFxuICAgIGNvbnN0IGhhemFyZEFjdGl2ZSA9IGMuc2NyZWVuID09PSAncGxheWluZycgJiYgKGMucmVib29rQWxlcnRzLmxlbmd0aCA+IDAgfHwgYy5yZXB1dGF0aW9uIDw9IDMwKTtcbiAgICB0aGlzLmhhemFyZFZpZ25ldHRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGhhemFyZEFjdGl2ZSk7XG5cbiAgICB0aGlzLnJlbmRlclF1ZXVlKCk7XG4gICAgdGhpcy5yZW5kZXJEaXNwYXRjaENvbnNvbGUoKTtcbiAgICB0aGlzLnJlbmRlckxpdmVUaW1lcnNBbmRDbG9ja3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRW5kU3RhdHMoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY29udHJvbGxlcjtcbiAgICBjb25zdCB0b3RhbCA9IGMuc3RhdHMucGVyZmVjdCArIGMuc3RhdHMubWlzc2VkO1xuICAgIGNvbnN0IGFjYyA9IHRvdGFsID4gMCA/IE1hdGgucm91bmQoKGMuc3RhdHMucGVyZmVjdCAvIHRvdGFsKSAqIDEwMCkgOiAxMDA7XG4gICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IGMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLmVuZEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuZW5kSWRsLnRleHRDb250ZW50ID0gU3RyaW5nKGMuc3RhdHMuaWRsQ3Jvc3NlZCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclF1ZXVlKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmNvbnRyb2xsZXI7XG4gICAgY29uc3QgdG90YWxJdGVtcyA9IGMucXVldWUubGVuZ3RoICsgYy5yZWJvb2tBbGVydHMubGVuZ3RoO1xuICAgIHRoaXMucXVldWVDb3VudC50ZXh0Q29udGVudCA9IGAke3RvdGFsSXRlbXN9IEFDVElWRWA7XG4gICAgdGhpcy5mbGlnaHRRdWV1ZUVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgLy8gVXJnZW50IFJlYm9va2luZyBBbGVydHMgYWx3YXlzIHBpbiB0byB0aGUgdG9wIG9mIHRoZSBxdWV1ZSFcbiAgICBmb3IgKGNvbnN0IGFsZXJ0IG9mIGMucmVib29rQWxlcnRzKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdyZWJvb2stY2FyZCc7XG5cbiAgICAgIGNvbnN0IHRpdGxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0aXRsZS5jbGFzc05hbWUgPSAncmVib29rLXRpdGxlJztcbiAgICAgIHRpdGxlLmlubmVySFRNTCA9IGA8c3Bhbj5cdTI2QTAgUkVCT09LICR7YWxlcnQuY2FsbHNpZ259ICgke2FsZXJ0Lm9yaWdpbi5jb2RlfVx1MjE5MiR7YWxlcnQuZGVzdC5jb2RlfSk8L3NwYW4+PHNwYW4gZGF0YS1yYi10aW1lcj1cIiR7YWxlcnQuaWR9XCI+JHtNYXRoLmNlaWwoYWxlcnQudGltZUxlZnQpfXM8L3NwYW4+YDtcblxuICAgICAgY29uc3QgY2hvaWNlcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2hvaWNlcy5jbGFzc05hbWUgPSAncmVib29rLWNob2ljZXMnO1xuICAgICAgYWxlcnQub3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdyZWJvb2stYnRuJztcbiAgICAgICAgYnRuLnRleHRDb250ZW50ID0gb3B0LmxhYmVsO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIucmVzb2x2ZVJlYm9vayhhbGVydC5pZCwgaWR4KSk7XG4gICAgICAgIGNob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKHRpdGxlKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoY2hvaWNlcyk7XG4gICAgICB0aGlzLmZsaWdodFF1ZXVlRWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgaWYgKGMucXVldWUubGVuZ3RoID09PSAwICYmIGMucmVib29rQWxlcnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgZW1wdHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVtcHR5LmNsYXNzTmFtZSA9ICdxdWV1ZS1lbXB0eSc7XG4gICAgICBlbXB0eS50ZXh0Q29udGVudCA9ICdTY2FubmluZyByYWRhciBmb3IgbmV4dCBkZXBhcnR1cmUuLi4nO1xuICAgICAgdGhpcy5mbGlnaHRRdWV1ZUVsLmFwcGVuZENoaWxkKGVtcHR5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGZsaWdodCBvZiBjLnF1ZXVlKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBmbGlnaHQtY2FyZCR7ZmxpZ2h0LmlkID09PSBjLnNlbGVjdGVkRmxpZ2h0SWQgPyAnIHNlbGVjdGVkJyA6ICcnfSR7ZmxpZ2h0LmlzVmlwID8gJyB2aXAnIDogJyd9YDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuc2VsZWN0RmxpZ2h0KGZsaWdodC5pZCkpO1xuXG4gICAgICBjb25zdCB0b3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHRvcC5jbGFzc05hbWUgPSAnZmxpZ2h0LWNhcmQtdG9wJztcblxuICAgICAgY29uc3QgbGVmdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbGVmdC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJmbGlnaHQtY29kZVwiPiR7ZmxpZ2h0LmNhbGxzaWdufTwvc3Bhbj4gPHNwYW4gY2xhc3M9XCJmbGlnaHQtcm91dGVcIj4ke2ZsaWdodC5vcmlnaW4uY29kZX0gXHUyMTkyICR7ZmxpZ2h0LmRlc3QuY29kZX08L3NwYW4+YDtcblxuICAgICAgY29uc3QgYmFkZ2VzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBiYWRnZXMuc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgICAgIGJhZGdlcy5zdHlsZS5nYXAgPSAnNHB4JztcbiAgICAgIGlmIChmbGlnaHQuaXNWaXApIHtcbiAgICAgICAgYmFkZ2VzLmlubmVySFRNTCArPSBgPHNwYW4gY2xhc3M9XCJiYWRnZSB2aXBcIj5WSVA8L3NwYW4+YDtcbiAgICAgIH1cbiAgICAgIGlmIChmbGlnaHQuaWRsQ3Jvc3NpbmcgIT09ICdub25lJykge1xuICAgICAgICBiYWRnZXMuaW5uZXJIVE1MICs9IGA8c3BhbiBjbGFzcz1cImJhZGdlIGlkbFwiPjE4MFx1MDBCMCBJREw8L3NwYW4+YDtcbiAgICAgIH1cblxuICAgICAgdG9wLmFwcGVuZENoaWxkKGxlZnQpO1xuICAgICAgdG9wLmFwcGVuZENoaWxkKGJhZGdlcyk7XG5cbiAgICAgIGNvbnN0IGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYmFyLmNsYXNzTmFtZSA9ICd0aW1lci1iYXInO1xuICAgICAgY29uc3QgZmlsbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZmlsbC5jbGFzc05hbWUgPSAndGltZXItZmlsbCc7XG4gICAgICBmaWxsLmRhdGFzZXQuZmxpZ2h0VGltZXIgPSBmbGlnaHQuaWQ7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChmbGlnaHQudGltZUxlZnQgLyBmbGlnaHQubWF4VGltZSkgKiAxMDApKTtcbiAgICAgIGZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgICBpZiAocGN0IDwgMjUpIGZpbGwuY2xhc3NMaXN0LmFkZCgnY3JpdCcpO1xuICAgICAgZWxzZSBpZiAocGN0IDwgNTApIGZpbGwuY2xhc3NMaXN0LmFkZCgnd2FybicpO1xuICAgICAgYmFyLmFwcGVuZENoaWxkKGZpbGwpO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKHRvcCk7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGJhcik7XG4gICAgICB0aGlzLmZsaWdodFF1ZXVlRWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEaXNwYXRjaENvbnNvbGUoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY29udHJvbGxlcjtcbiAgICBjb25zdCBmID0gYy5nZXRTZWxlY3RlZEZsaWdodCgpO1xuXG4gICAgLy8gVXBkYXRlIGNsb2NrIHN0cmlwIG9yaWdpbi9kZXN0IGhpZ2hsaWdodHNcbiAgICBmb3IgKGNvbnN0IGNlbGwgb2YgdGhpcy5jbG9ja0NlbGxzKSB7XG4gICAgICBjZWxsLmVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZ2hsaWdodC1vcmlnJywgZiAhPT0gbnVsbCAmJiBjZWxsLm9mZnNldCA9PT0gZi5vcmlnaW4udXRjT2Zmc2V0KTtcbiAgICAgIGNlbGwuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0LWRlc3QnLCBmICE9PSBudWxsICYmIGNlbGwub2Zmc2V0ID09PSBmLmRlc3QudXRjT2Zmc2V0KTtcbiAgICB9XG5cbiAgICBpZiAoIWYpIHtcbiAgICAgIHRoaXMuY29uc29sZUZsaWdodElkLnRleHRDb250ZW50ID0gJ0FXQUlUSU5HIEZMSUdIVCBTRUxFQ1RJT04nO1xuICAgICAgdGhpcy5jb25zb2xlQmFkZ2VzLmlubmVySFRNTCA9ICcnO1xuICAgICAgdGhpcy5kaXNwT3JpZ05hbWUudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuZGlzcE9yaWdNZXRhLnRleHRDb250ZW50ID0gJ1x1MjAxNCc7XG4gICAgICB0aGlzLmRpc3BEZXN0TmFtZS50ZXh0Q29udGVudCA9ICdcdTIwMTQnO1xuICAgICAgdGhpcy5kaXNwRGVzdE1ldGEudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuZGlzcER1cmF0aW9uLnRleHRDb250ZW50ID0gJzBoJztcbiAgICAgIHRoaXMuZGlzcERlcFRpbWUudGV4dENvbnRlbnQgPSAnLS06MDAnO1xuICAgICAgdGhpcy5kaXNwRGVwRGF0ZS50ZXh0Q29udGVudCA9ICctLS0nO1xuICAgICAgdGhpcy5idG5EaXNwYXRjaC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5jb25zb2xlRmxpZ2h0SWQudGV4dENvbnRlbnQgPSBgRkxJR0hUICR7Zi5jYWxsc2lnbn0gXHUwMEI3IFNFVCBMT0NBTCBBUlJJVkFMYDtcbiAgICBsZXQgYmFkZ2VIdG1sID0gJyc7XG4gICAgaWYgKGYuaXNWaXApIGJhZGdlSHRtbCArPSBgPHNwYW4gY2xhc3M9XCJiYWRnZSB2aXBcIj5WSVAgMlx1MDBENyBCT05VUzwvc3Bhbj4gYDtcbiAgICBpZiAoZi5pZGxDcm9zc2luZyA9PT0gJ2Vhc3QnKSB7XG4gICAgICBiYWRnZUh0bWwgKz0gYDxzcGFuIGNsYXNzPVwiYmFkZ2UgaWRsXCI+SURMIEVBU1RCT1VORCAoLTEgREFZKTwvc3Bhbj5gO1xuICAgIH0gZWxzZSBpZiAoZi5pZGxDcm9zc2luZyA9PT0gJ3dlc3QnKSB7XG4gICAgICBiYWRnZUh0bWwgKz0gYDxzcGFuIGNsYXNzPVwiYmFkZ2UgaWRsXCI+SURMIFdFU1RCT1VORCAoKzEgREFZKTwvc3Bhbj5gO1xuICAgIH1cbiAgICB0aGlzLmNvbnNvbGVCYWRnZXMuaW5uZXJIVE1MID0gYmFkZ2VIdG1sO1xuXG4gICAgdGhpcy5kaXNwT3JpZ05hbWUudGV4dENvbnRlbnQgPSBgJHtmLm9yaWdpbi5jaXR5fSAoJHtmLm9yaWdpbi5jb2RlfSlgO1xuICAgIHRoaXMuZGlzcE9yaWdNZXRhLnRleHRDb250ZW50ID0gYCR7Zm9ybWF0TG9uZ2l0dWRlKGYub3JpZ2luLnpvbmVMb24pfSBcdTAwQjcgJHtmb3JtYXRVdGNPZmZzZXQoZi5vcmlnaW4udXRjT2Zmc2V0KX1gO1xuICAgIHRoaXMuZGlzcERlc3ROYW1lLnRleHRDb250ZW50ID0gYCR7Zi5kZXN0LmNpdHl9ICgke2YuZGVzdC5jb2RlfSlgO1xuICAgIHRoaXMuZGlzcERlc3RNZXRhLnRleHRDb250ZW50ID0gYCR7Zm9ybWF0TG9uZ2l0dWRlKGYuZGVzdC56b25lTG9uKX0gXHUwMEI3ICR7Zm9ybWF0VXRjT2Zmc2V0KGYuZGVzdC51dGNPZmZzZXQpfWA7XG4gICAgdGhpcy5kaXNwRHVyYXRpb24udGV4dENvbnRlbnQgPSBgXHUyNzA4ICR7Zi5kdXJhdGlvbkhvdXJzfWhgO1xuICAgIHRoaXMuZGlzcERlcFRpbWUudGV4dENvbnRlbnQgPSBmb3JtYXRIb3VyKGYuZGVwSG91cik7XG4gICAgdGhpcy5kaXNwRGVwRGF0ZS50ZXh0Q29udGVudCA9IGZvcm1hdERheUluZGV4KGYuZGVwRGF5SW5kZXgpO1xuXG4gICAgdGhpcy5kaXNwQXJyVGltZS50ZXh0Q29udGVudCA9IGZvcm1hdEhvdXIoYy5pbnB1dEhvdXIpO1xuICAgIHRoaXMubGJsRGF5TTEudGV4dENvbnRlbnQgPSBmb3JtYXREYXlJbmRleChmLmRlcERheUluZGV4IC0gMSk7XG4gICAgdGhpcy5sYmxEYXkwLnRleHRDb250ZW50ID0gZm9ybWF0RGF5SW5kZXgoZi5kZXBEYXlJbmRleCk7XG4gICAgdGhpcy5sYmxEYXlQMS50ZXh0Q29udGVudCA9IGZvcm1hdERheUluZGV4KGYuZGVwRGF5SW5kZXggKyAxKTtcblxuICAgIHRoaXMuYnRuRGF5TTEuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBjLmlucHV0RGF5RGVsdGEgPT09IC0xKTtcbiAgICB0aGlzLmJ0bkRheTAuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBjLmlucHV0RGF5RGVsdGEgPT09IDApO1xuICAgIHRoaXMuYnRuRGF5UDEuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBjLmlucHV0RGF5RGVsdGEgPT09IDEpO1xuXG4gICAgdGhpcy5idG5EaXNwYXRjaC5kaXNhYmxlZCA9IGZhbHNlO1xuXG4gICAgLy8gMTVcdTAwQjAgTWF0aCBHdWlkZSAodGVhY2hlcyB0aGUgZm9ybXVsYSBzdGVwLWJ5LXN0ZXAgd2l0aG91dCBzcG9pbGluZyB0aGUgZmluYWwgYW5zd2VyKVxuICAgIGNvbnN0IG9mZnNldERpZmYgPSBmLmRlc3QudXRjT2Zmc2V0IC0gZi5vcmlnaW4udXRjT2Zmc2V0O1xuICAgIGNvbnN0IGRpZmZTaWduID0gb2Zmc2V0RGlmZiA+PSAwID8gYCske29mZnNldERpZmZ9aGAgOiBgJHtvZmZzZXREaWZmfWhgO1xuICAgIGNvbnN0IGlkbEhpbnQgPSBmLmlkbENyb3NzaW5nID09PSAnZWFzdCdcbiAgICAgID8gJyBcdTAwQjcgUGFjaWZpYyBJREwgRWFzdGJvdW5kOiBzdWJ0cmFjdCAxIGNhbGVuZGFyIGRheSEnXG4gICAgICA6IGYuaWRsQ3Jvc3NpbmcgPT09ICd3ZXN0J1xuICAgICAgICA/ICcgXHUwMEI3IFBhY2lmaWMgSURMIFdlc3Rib3VuZDogYWRkIDEgY2FsZW5kYXIgZGF5ISdcbiAgICAgICAgOiAnJztcbiAgICB0aGlzLm1hdGhHdWlkZUJveC50ZXh0Q29udGVudCA9XG4gICAgICBgMTVcdTAwQjAgUlVMRTogJHtmb3JtYXRVdGNPZmZzZXQoZi5kZXN0LnV0Y09mZnNldCl9IFx1MjIxMiAoJHtmb3JtYXRVdGNPZmZzZXQoZi5vcmlnaW4udXRjT2Zmc2V0KX0pID0gJHtkaWZmU2lnbn0gem9uZSBzaGlmdCBcdTIxOTIgU3RhcnQgYXQgJHtmb3JtYXRIb3VyKGYuZGVwSG91cil9LCBhcHBseSAke2RpZmZTaWdufSwgdGhlbiBhZGQgKyR7Zi5kdXJhdGlvbkhvdXJzfWggZmxpZ2h0IHRpbWUuJHtpZGxIaW50fWA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxpdmVUaW1lcnNBbmRDbG9ja3MoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY29udHJvbGxlcjtcblxuICAgIC8vIFVwZGF0ZSBVVEMgTWFzdGVyIGNsb2NrICYgMjQgZ2xvd2luZyB3b3JsZCBjbG9ja3MgKHRocm90dGxlZCB0byBtaW51dGUgY2hhbmdlcylcbiAgICBjb25zdCBoID0gTWF0aC5mbG9vcihjLnV0Y0hvdXJzKTtcbiAgICBjb25zdCBtID0gTWF0aC5mbG9vcigoYy51dGNIb3VycyAtIGgpICogNjApO1xuICAgIGNvbnN0IG1pbnV0ZUtleSA9IGAke2h9OiR7bX1gO1xuICAgIGlmIChtaW51dGVLZXkgIT09IHRoaXMubGFzdENsb2NrTWludXRlS2V5KSB7XG4gICAgICB0aGlzLmxhc3RDbG9ja01pbnV0ZUtleSA9IG1pbnV0ZUtleTtcbiAgICAgIHRoaXMuaHVkVXRjLnRleHRDb250ZW50ID0gYCR7aCA8IDEwID8gJzAnIDogJyd9JHtofToke20gPCAxMCA/ICcwJyA6ICcnfSR7bX0gVVRDYDtcblxuICAgICAgZm9yIChjb25zdCBjZWxsIG9mIHRoaXMuY2xvY2tDZWxscykge1xuICAgICAgICBjb25zdCBsb2NhbEggPSAoKGggKyBjZWxsLm9mZnNldCkgJSAyNCArIDI0KSAlIDI0O1xuICAgICAgICBjZWxsLnRpbWVFbC50ZXh0Q29udGVudCA9IGAke2xvY2FsSCA8IDEwID8gJzAnIDogJyd9JHtsb2NhbEh9YDtcbiAgICAgICAgY29uc3QgaXNEYXkgPSBsb2NhbEggPj0gNiAmJiBsb2NhbEggPCAxODtcbiAgICAgICAgY2VsbC5lbC5jbGFzc0xpc3QudG9nZ2xlKCdkYXknLCBpc0RheSk7XG4gICAgICAgIGNlbGwuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnbmlnaHQnLCAhaXNEYXkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbGlnaHQgcXVldWUgcHJvZ3Jlc3MgYmFycyBzbW9vdGhseSB3aXRob3V0IHJlYnVpbGRpbmcgRE9NXG4gICAgZm9yIChjb25zdCBmbGlnaHQgb2YgYy5xdWV1ZSkge1xuICAgICAgY29uc3QgZmlsbCA9IHRoaXMuZmxpZ2h0UXVldWVFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtZmxpZ2h0LXRpbWVyPVwiJHtmbGlnaHQuaWR9XCJdYCk7XG4gICAgICBpZiAoZmlsbCkge1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChmbGlnaHQudGltZUxlZnQgLyBmbGlnaHQubWF4VGltZSkgKiAxMDApKTtcbiAgICAgICAgZmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICAgICAgZmlsbC5jbGFzc05hbWUgPSBgdGltZXItZmlsbCR7cGN0IDwgMjUgPyAnIGNyaXQnIDogcGN0IDwgNTAgPyAnIHdhcm4nIDogJyd9YDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcmVib29raW5nIGNvdW50ZG93biB0ZXh0XG4gICAgZm9yIChjb25zdCBhbGVydCBvZiBjLnJlYm9va0FsZXJ0cykge1xuICAgICAgY29uc3QgZWwgPSB0aGlzLmZsaWdodFF1ZXVlRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLXJiLXRpbWVyPVwiJHthbGVydC5pZH1cIl1gKTtcbiAgICAgIGlmIChlbCkge1xuICAgICAgICBlbC50ZXh0Q29udGVudCA9IGAke01hdGgubWF4KDAsIE1hdGguY2VpbChhbGVydC50aW1lTGVmdCkpfXNgO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFBRyxTQUFRLFVBQVUsSUFBSSxPQUFPO0FBQUEsWUFDMUQsUUFBTyxRQUFRLFFBQVEsR0FBRztBQUFBLE1BQ2pDO0FBU0EsZUFBU0EsZ0JBQWU7QUFDdEIsYUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixhQUFLLGVBQWU7QUFBQSxNQUN0QjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxhQUFhLFNBQVMsYUFBYTtBQUN4RCxZQUFJLFFBQVEsQ0FBQyxHQUNULFFBQ0E7QUFFSixZQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUVwQyxhQUFLLFFBQVMsU0FBUyxLQUFLLFNBQVU7QUFDcEMsY0FBSSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUcsT0FBTSxLQUFLLFNBQVMsS0FBSyxNQUFNLENBQUMsSUFBSSxJQUFJO0FBQUEsUUFDdEU7QUFFQSxZQUFJLE9BQU8sdUJBQXVCO0FBQ2hDLGlCQUFPLE1BQU0sT0FBTyxPQUFPLHNCQUFzQixNQUFNLENBQUM7QUFBQSxRQUMxRDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLFlBQVksU0FBUyxVQUFVLE9BQU87QUFDM0QsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRLE9BQ2hDLFdBQVcsS0FBSyxRQUFRLEdBQUc7QUFFL0IsWUFBSSxDQUFDLFNBQVUsUUFBTyxDQUFDO0FBQ3ZCLFlBQUksU0FBUyxHQUFJLFFBQU8sQ0FBQyxTQUFTLEVBQUU7QUFFcEMsaUJBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRLEtBQUssSUFBSSxNQUFNLENBQUMsR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNsRSxhQUFHLENBQUMsSUFBSSxTQUFTLENBQUMsRUFBRTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUsZ0JBQWdCLFNBQVMsY0FBYyxPQUFPO0FBQ25FLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxZQUFZLEtBQUssUUFBUSxHQUFHO0FBRWhDLFlBQUksQ0FBQyxVQUFXLFFBQU87QUFDdkIsWUFBSSxVQUFVLEdBQUksUUFBTztBQUN6QixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksSUFBSSxJQUFJLElBQUksSUFBSTtBQUNyRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUUvQixZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUcsR0FDNUIsTUFBTSxVQUFVLFFBQ2hCLE1BQ0E7QUFFSixZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUFJLFVBQVUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLElBQUksUUFBVyxJQUFJO0FBRTVFLGtCQUFRLEtBQUs7QUFBQSxZQUNYLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUFBLFlBQ3JELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsRUFBRSxHQUFHO0FBQUEsWUFDekQsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQzdELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ2pFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDckUsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFVBQzNFO0FBRUEsZUFBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLE1BQU0sTUFBSyxDQUFDLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDbEQsaUJBQUssSUFBSSxDQUFDLElBQUksVUFBVSxDQUFDO0FBQUEsVUFDM0I7QUFFQSxvQkFBVSxHQUFHLE1BQU0sVUFBVSxTQUFTLElBQUk7QUFBQSxRQUM1QyxPQUFPO0FBQ0wsY0FBSSxTQUFTLFVBQVUsUUFDbkI7QUFFSixlQUFLLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSztBQUMzQixnQkFBSSxVQUFVLENBQUMsRUFBRSxLQUFNLE1BQUssZUFBZSxPQUFPLFVBQVUsQ0FBQyxFQUFFLElBQUksUUFBVyxJQUFJO0FBRWxGLG9CQUFRLEtBQUs7QUFBQSxjQUNYLEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLE9BQU87QUFBRztBQUFBLGNBQ3BELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUFHO0FBQUEsY0FDeEQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQzVELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQ2hFO0FBQ0Usb0JBQUksQ0FBQyxLQUFNLE1BQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzdELHVCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLGdCQUMzQjtBQUVBLDBCQUFVLENBQUMsRUFBRSxHQUFHLE1BQU0sVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQUEsWUFDcEQ7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBV0EsTUFBQUEsY0FBYSxVQUFVLEtBQUssU0FBUyxHQUFHLE9BQU8sSUFBSSxTQUFTO0FBQzFELGVBQU8sWUFBWSxNQUFNLE9BQU8sSUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwRDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksU0FBUztBQUM5RCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxJQUFJO0FBQUEsTUFDbkQ7QUFZQSxNQUFBQSxjQUFhLFVBQVUsaUJBQWlCLFNBQVMsZUFBZSxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3hGLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsS0FBSyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBQy9CLFlBQUksQ0FBQyxJQUFJO0FBQ1AscUJBQVcsTUFBTSxHQUFHO0FBQ3BCLGlCQUFPO0FBQUEsUUFDVDtBQUVBLFlBQUksWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUNFLFVBQVUsT0FBTyxPQUNoQixDQUFDLFFBQVEsVUFBVSxVQUNuQixDQUFDLFdBQVcsVUFBVSxZQUFZLFVBQ25DO0FBQ0EsdUJBQVcsTUFBTSxHQUFHO0FBQUEsVUFDdEI7QUFBQSxRQUNGLE9BQU87QUFDTCxtQkFBUyxJQUFJLEdBQUcsU0FBUyxDQUFDLEdBQUcsU0FBUyxVQUFVLFFBQVEsSUFBSSxRQUFRLEtBQUs7QUFDdkUsZ0JBQ0UsVUFBVSxDQUFDLEVBQUUsT0FBTyxNQUNuQixRQUFRLENBQUMsVUFBVSxDQUFDLEVBQUUsUUFDdEIsV0FBVyxVQUFVLENBQUMsRUFBRSxZQUFZLFNBQ3JDO0FBQ0EscUJBQU8sS0FBSyxVQUFVLENBQUMsQ0FBQztBQUFBLFlBQzFCO0FBQUEsVUFDRjtBQUtBLGNBQUksT0FBTyxPQUFRLE1BQUssUUFBUSxHQUFHLElBQUksT0FBTyxXQUFXLElBQUksT0FBTyxDQUFDLElBQUk7QUFBQSxjQUNwRSxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzNCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUscUJBQXFCLFNBQVMsbUJBQW1CLE9BQU87QUFDN0UsWUFBSTtBQUVKLFlBQUksT0FBTztBQUNULGdCQUFNLFNBQVMsU0FBUyxRQUFRO0FBQ2hDLGNBQUksS0FBSyxRQUFRLEdBQUcsRUFBRyxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzdDLE9BQU87QUFDTCxlQUFLLFVBQVUsSUFBSSxPQUFPO0FBQzFCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFLQSxNQUFBQSxjQUFhLFVBQVUsTUFBTUEsY0FBYSxVQUFVO0FBQ3BELE1BQUFBLGNBQWEsVUFBVSxjQUFjQSxjQUFhLFVBQVU7QUFLNUQsTUFBQUEsY0FBYSxXQUFXO0FBS3hCLE1BQUFBLGNBQWEsZUFBZUE7QUFLNUIsVUFBSSxnQkFBZ0IsT0FBTyxRQUFRO0FBQ2pDLGVBQU8sVUFBVUE7QUFBQSxNQUNuQjtBQUFBO0FBQUE7OztBQy9VQSxNQUFBQyxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7QUFvQkEsV0FBUyw2QkFDUCxNQUNBLFNBQ007QUFDTixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZix3QkFBa0IsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNyQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxpQkFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxJQUErQixHQUFHO0FBQ3BFLFlBQUksTUFBTSxPQUFXLG1CQUFrQixHQUFHLENBQUM7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsc0JBQ2IsTUFDQSxTQUNlO0FBQ2YsUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2YsWUFBTSxVQUFVLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDbkMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsSUFBK0IsRUFDM0MsT0FBTyxDQUFDLENBQUMsRUFBRSxDQUFDLE1BQU0sTUFBTSxNQUFTLEVBQ2pDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBT08sV0FBUyxpQkFDZCxVQUNBLFVBQTJCLENBQUMsR0FDaEI7QUFDWixVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxjQUFjLENBQUMsaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ3pELGFBQU8sUUFBUSxXQUFXLE9BQU8sV0FBVztBQUMxQyxjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsZ0JBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUN6QyxpQkFBTztBQUFBLFFBQ1Q7QUFJQSxxQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGVBQU87QUFBQSxNQUNULEdBQUcsT0FBTztBQUFBLElBQ1o7QUFFQSxRQUFJLFdBQVc7QUFDZixVQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxVQUFJLFNBQVU7QUFDZCxVQUFJO0FBQ0YsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLGNBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLE1BQzNDLFNBQVMsT0FBTztBQUNkLGdCQUFRLE1BQU0sd0JBQXdCLEtBQUs7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxlQUFlLEVBQUMsUUFBUSxNQUFNLE9BQU07QUFDMUMsVUFBTSxNQUFPLFdBQXFDO0FBQ2xELFVBQU0sTUFBTyxXQUFpQztBQUM5QyxTQUFLO0FBQUEsTUFDSDtBQUFBLE1BQ0EsTUFBTTtBQUNKLFlBQUksS0FBSyxvQkFBb0IsU0FBVSxNQUFLLElBQUksa0JBQWtCO0FBQUEsTUFDcEU7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUNBLFNBQUssaUJBQWlCLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFlBQVk7QUFFMUUsVUFBTSxjQUFjLFFBQVEsY0FBYztBQUMxQyxRQUFJLFFBQStDO0FBQ25ELFFBQUksT0FBTyxTQUFTLFdBQVcsS0FBSyxjQUFjLEdBQUc7QUFDbkQsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFNLFdBQVc7QUFDNUMsY0FBUSxZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxTQUFTO0FBQUEsSUFDM0Q7QUFFQSxXQUFPLE1BQU07QUFDWCxpQkFBVztBQUNYLFlBQU0sTUFBTTtBQUNaLFVBQUksVUFBVSxLQUFNLGVBQWMsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjs7O0FDdk1BLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ2hiTyxNQUFNLGVBQU4sTUFBbUI7QUFBQSxJQUNoQjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLE9BQXNCO0FBQzFCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxNQUFNLEtBQUs7QUFBQSxRQUNwQixLQUFLO0FBQUEsUUFDTCxNQUFNO0FBQUEsUUFDTixRQUFRO0FBQUEsUUFDUixVQUFVO0FBQUEsUUFDVixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixLQUFLO0FBQUEsUUFDTCxhQUFhO0FBQUEsTUFDZixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsb0JBQTBCO0FBQ3hCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFVBQUksQ0FBQyxLQUFLLFlBQVk7QUFDcEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDckU7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLEtBQWEsU0FBUyxLQUFXO0FBQ3BDLFdBQUssTUFBTSxRQUFRLEtBQUssRUFBRSxRQUFRLFFBQVEsS0FBSyxDQUFDO0FBQUEsSUFDbEQ7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLGFBQU8sS0FBSyxNQUFNLFdBQVc7QUFBQSxJQUMvQjtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFQSxVQUFnQjtBQUNkLFdBQUssTUFBTSxRQUFRO0FBQUEsSUFDckI7QUFBQSxFQUNGOzs7QUNqRUEscUJBQXlCO0FBR3pCLE1BQU8sd0JBQVEsYUFBQUM7OztBQ0RSLE1BQU0sT0FBcUI7QUFBQSxJQUNoQyxFQUFFLElBQUksT0FBTyxNQUFNLE9BQU8sTUFBTSxVQUFVLEtBQUssTUFBTSxLQUFLLE1BQU0sU0FBUyxHQUFHLFdBQVcsRUFBRTtBQUFBLElBQ3pGLEVBQUUsSUFBSSxPQUFPLE1BQU0sT0FBTyxNQUFNLFNBQVMsS0FBSyxJQUFNLEtBQUssTUFBTSxTQUFTLElBQUksV0FBVyxFQUFFO0FBQUEsSUFDekYsRUFBRSxJQUFJLE9BQU8sTUFBTSxPQUFPLE1BQU0sU0FBUyxLQUFLLE1BQU0sS0FBSyxNQUFNLFNBQVMsSUFBSSxXQUFXLEVBQUU7QUFBQSxJQUN6RixFQUFFLElBQUksT0FBTyxNQUFNLE9BQU8sTUFBTSxVQUFVLEtBQUssTUFBTSxLQUFLLE1BQU0sU0FBUyxJQUFJLFdBQVcsRUFBRTtBQUFBLElBQzFGLEVBQUUsSUFBSSxPQUFPLE1BQU0sT0FBTyxNQUFNLFNBQVMsS0FBSyxNQUFNLEtBQUssT0FBTyxTQUFTLEtBQUssV0FBVyxFQUFFO0FBQUEsSUFDM0YsRUFBRSxJQUFJLE9BQU8sTUFBTSxPQUFPLE1BQU0sVUFBVSxLQUFLLE9BQU8sS0FBSyxPQUFPLFNBQVMsS0FBSyxXQUFXLEdBQUc7QUFBQSxJQUM5RixFQUFFLElBQUksT0FBTyxNQUFNLE9BQU8sTUFBTSxZQUFZLEtBQUssT0FBTyxLQUFLLE9BQU8sU0FBUyxLQUFLLFdBQVcsR0FBRztBQUFBLElBQ2hHLEVBQUUsSUFBSSxPQUFPLE1BQU0sT0FBTyxNQUFNLFlBQVksS0FBSyxNQUFNLEtBQUssUUFBUSxTQUFTLE1BQU0sV0FBVyxJQUFJO0FBQUEsSUFDbEcsRUFBRSxJQUFJLE9BQU8sTUFBTSxPQUFPLE1BQU0saUJBQWlCLEtBQUssTUFBTSxLQUFLLFFBQVEsU0FBUyxNQUFNLFdBQVcsR0FBRztBQUFBLElBQ3RHLEVBQUUsSUFBSSxPQUFPLE1BQU0sT0FBTyxNQUFNLFlBQVksS0FBSyxNQUFNLEtBQUssS0FBTyxTQUFTLEtBQUssV0FBVyxHQUFHO0FBQUEsSUFDL0YsRUFBRSxJQUFJLE9BQU8sTUFBTSxPQUFPLE1BQU0sa0JBQWtCLEtBQUssT0FBTyxLQUFLLE9BQU8sU0FBUyxLQUFLLFdBQVcsR0FBRztBQUFBLEVBQ3hHO0FBRU8sTUFBTSxVQUFzQyxPQUFPLFlBQVksS0FBSyxJQUFJLENBQUMsTUFBTSxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUMsQ0FBQztBQU16RixNQUFNLGVBQWU7QUFFckIsV0FBUyxXQUFXLEtBQXFCO0FBQzlDLFFBQUksVUFBVSxNQUFNO0FBQ3BCLFdBQU8sVUFBVSxFQUFHLFlBQVc7QUFDL0IsV0FBTyxXQUFXLElBQUssWUFBVztBQUNsQyxXQUFPLFVBQVU7QUFBQSxFQUNuQjtBQUVPLFdBQVMsV0FBVyxLQUFxQjtBQUU5QyxVQUFNLFNBQVM7QUFDZixVQUFNLFNBQVM7QUFDZixVQUFNLFVBQVUsS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLFFBQVEsR0FBRyxDQUFDO0FBQ3RELFlBQVEsU0FBUyxZQUFZLFNBQVM7QUFBQSxFQUN4QztBQUlPLE1BQU0sZ0JBQTBCO0FBQUEsSUFDckM7QUFBQSxJQUFJO0FBQUEsSUFBSTtBQUFBLElBQUc7QUFBQSxJQUFHO0FBQUEsSUFBRztBQUFBLElBQUc7QUFBQSxJQUFHO0FBQUEsSUFBRztBQUFBLElBQUc7QUFBQSxJQUFHO0FBQUEsSUFBRztBQUFBLElBQUc7QUFBQSxJQUFJO0FBQUEsSUFBSTtBQUFBLElBQzlDO0FBQUEsSUFBSztBQUFBLElBQUs7QUFBQSxJQUFJO0FBQUEsSUFBSTtBQUFBLElBQUk7QUFBQSxJQUFJO0FBQUEsSUFBSTtBQUFBLElBQUk7QUFBQSxFQUNwQztBQUVPLFdBQVMsZ0JBQWdCLFFBQXdCO0FBQ3RELFFBQUksV0FBVyxFQUFHLFFBQU87QUFDekIsV0FBTyxTQUFTLElBQUksT0FBTyxNQUFNLEtBQUssTUFBTSxNQUFNO0FBQUEsRUFDcEQ7QUFFTyxXQUFTLGdCQUFnQixTQUF5QjtBQUN2RCxRQUFJLFlBQVksRUFBRyxRQUFPO0FBQzFCLFFBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFLLFFBQU87QUFDdEMsV0FBTyxVQUFVLElBQUksR0FBRyxPQUFPLFVBQU8sR0FBRyxLQUFLLElBQUksT0FBTyxDQUFDO0FBQUEsRUFDNUQ7QUFFTyxXQUFTLFdBQVcsTUFBc0I7QUFDL0MsVUFBTSxLQUFNLEtBQUssTUFBTSxJQUFJLElBQUksS0FBTSxNQUFNO0FBQzNDLFdBQU8sR0FBRyxJQUFJLEtBQUssTUFBTSxFQUFFLEdBQUcsQ0FBQztBQUFBLEVBQ2pDO0FBRUEsTUFBTSxhQUFhO0FBQUEsSUFDakI7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLElBQVU7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLElBQVU7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLEVBQ2xGO0FBRU8sV0FBUyxlQUFlLFVBQTBCO0FBQ3ZELFVBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksV0FBVyxTQUFTLEdBQUcsV0FBVyxDQUFDLENBQUM7QUFDckUsV0FBTyxXQUFXLEdBQUcsS0FBSyxPQUFPLEtBQUssUUFBUTtBQUFBLEVBQ2hEO0FBU08sV0FBUyxrQkFBa0IsUUFBb0IsTUFBZ0M7QUFFcEYsVUFBTSxjQUFlLEtBQUssTUFBTSxPQUFPLE1BQU8sT0FBTztBQUNyRCxVQUFNLGNBQWUsT0FBTyxNQUFNLEtBQUssTUFBTyxPQUFPO0FBRXJELFFBQUksY0FBYyxZQUFZO0FBRTVCLFVBQUksT0FBTyxNQUFNLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxNQUFNLGNBQWMsS0FBSztBQUNwRSxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0YsT0FBTztBQUVMLFVBQUksT0FBTyxNQUFNLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxNQUFNLGNBQWMsTUFBTTtBQUNyRSxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUVPLFdBQVMsaUJBQ2QsUUFDQSxNQUNBLFNBQ0EsZUFDZTtBQUtmLFVBQU0sZ0JBQWdCLFVBQVUsT0FBTyxZQUFZLGdCQUFnQixLQUFLO0FBQ3hFLFVBQU0sY0FBYyxLQUFLLE1BQU0sZ0JBQWdCLEVBQUU7QUFDakQsVUFBTSxXQUFZLGdCQUFnQixLQUFNLE1BQU07QUFDOUMsVUFBTSxXQUFXLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxHQUFHLFdBQVcsQ0FBQztBQUN0RCxVQUFNLGNBQWMsa0JBQWtCLFFBQVEsSUFBSTtBQUNsRCxXQUFPLEVBQUUsU0FBUyxVQUFVLGFBQWEsWUFBWTtBQUFBLEVBQ3ZEO0FBRU8sV0FBUyx1QkFBdUIsUUFBb0IsTUFBMEI7QUFDbkYsVUFBTSxRQUFRLEtBQUssTUFBTSxPQUFPLE9BQU8sS0FBSyxLQUFLO0FBQ2pELFFBQUksVUFBVSxLQUFLLElBQUksS0FBSyxNQUFNLE9BQU8sR0FBRztBQUM1QyxRQUFJLFVBQVUsSUFBSyxXQUFVLE1BQU07QUFDbkMsVUFBTSxPQUFPLFVBQVUsS0FBSyxLQUFLO0FBQ2pDLFVBQU0sT0FBTyxPQUFPLE1BQU0sS0FBSyxLQUFLO0FBQ3BDLFVBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxLQUFLO0FBQ2xDLFVBQU0sSUFBSSxLQUFLLElBQUksT0FBTyxDQUFDLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLE9BQU8sQ0FBQyxLQUFLO0FBQzVGLFVBQU0sS0FBSyxPQUFPLElBQUksS0FBSyxNQUFNLEtBQUssS0FBSyxDQUFDLEdBQUcsS0FBSyxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQy9ELFdBQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLElBQUksS0FBSyxNQUFNLEtBQUssR0FBRyxDQUFDLENBQUM7QUFBQSxFQUN2RDtBQUVPLE1BQU0sU0FBd0I7QUFBQSxJQUNuQztBQUFBLE1BQ0UsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLE1BQ04sZUFBZTtBQUFBLE1BQ2YsZUFBZTtBQUFBLE1BQ2Ysa0JBQWtCO0FBQUEsTUFDbEIsY0FBYztBQUFBLE1BQ2QsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsU0FBUyxDQUFDLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBQ0E7QUFBQSxNQUNFLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxNQUNOLGVBQWU7QUFBQSxNQUNmLGVBQWU7QUFBQSxNQUNmLGtCQUFrQjtBQUFBLE1BQ2xCLGNBQWM7QUFBQSxNQUNkLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFNBQVMsQ0FBQyxPQUFPLE9BQU8sT0FBTyxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQUEsSUFDM0Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixrQkFBa0I7QUFBQSxNQUNsQixjQUFjO0FBQUEsTUFDZCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxTQUFTLENBQUMsT0FBTyxPQUFPLE9BQU8sT0FBTyxPQUFPLE9BQU8sT0FBTyxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQUEsSUFDdkY7QUFBQSxFQUNGO0FBRU8sV0FBUyxlQUFlLGFBQWtDO0FBQy9ELFFBQUksZUFBZSxPQUFPLFFBQVE7QUFDaEMsYUFBTyxPQUFPLGNBQWMsQ0FBQztBQUFBLElBQy9CO0FBQ0EsVUFBTSxRQUFRLGNBQWMsT0FBTztBQUNuQyxXQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0EsTUFBTSxjQUFjLFdBQVc7QUFBQSxNQUMvQixlQUFlLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSztBQUFBLE1BQ3BDLGVBQWU7QUFBQSxNQUNmLGtCQUFrQixLQUFLLElBQUksS0FBSyxJQUFJLFFBQVEsR0FBRztBQUFBLE1BQy9DLGNBQWMsS0FBSyxJQUFJLElBQUksS0FBSyxRQUFRLEdBQUc7QUFBQSxNQUMzQyxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxTQUFTLEtBQUssSUFBSSxDQUFDLE1BQU0sRUFBRSxFQUFFO0FBQUEsSUFDL0I7QUFBQSxFQUNGO0FBRUEsTUFBSSxrQkFBa0I7QUFJdEIsTUFBTSxrQkFBNkU7QUFBQSxJQUNqRixFQUFFLEdBQUcsT0FBTyxHQUFHLE9BQU8sS0FBSyxJQUFJLEtBQUssR0FBRztBQUFBO0FBQUEsSUFDdkMsRUFBRSxHQUFHLE9BQU8sR0FBRyxPQUFPLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFBQTtBQUFBLElBQ3ZDLEVBQUUsR0FBRyxPQUFPLEdBQUcsT0FBTyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQUE7QUFBQSxJQUN2QyxFQUFFLEdBQUcsT0FBTyxHQUFHLE9BQU8sS0FBSyxJQUFJLEtBQUssR0FBRztBQUFBO0FBQUEsRUFDekM7QUFFTyxXQUFTLG9CQUNkLFVBQ0EsWUFDQSxNQUFvQixLQUFLLFFBQ1Y7QUFDZix1QkFBbUI7QUFDbkIsUUFBSTtBQUNKLFFBQUk7QUFDSixRQUFJO0FBQ0osUUFBSTtBQUNKLFFBQUksUUFBUTtBQUVaLFFBQUksU0FBUyxnQkFBZ0IsS0FBSyxhQUFhLGdCQUFnQixRQUFRO0FBQ3JFLFlBQU0sSUFBSSxnQkFBZ0IsVUFBVTtBQUNwQyxlQUFTLFFBQVEsRUFBRSxDQUFDO0FBQ3BCLGFBQU8sUUFBUSxFQUFFLENBQUM7QUFDbEIsZ0JBQVUsRUFBRTtBQUNaLHNCQUFnQixFQUFFO0FBQUEsSUFDcEIsT0FBTztBQUNMLFlBQU0sT0FBTyxTQUFTLFFBQVEsSUFBSSxDQUFDLE9BQU8sUUFBUSxFQUFFLENBQUM7QUFDckQsWUFBTSxVQUFVLElBQUksSUFBSSxTQUFTO0FBQ2pDLFVBQUksV0FBcUMsQ0FBQyxLQUFLLENBQUMsR0FBRyxLQUFLLENBQUMsQ0FBQztBQUUxRCxlQUFTLFVBQVUsR0FBRyxVQUFVLElBQUksV0FBVztBQUM3QyxjQUFNLElBQUksS0FBSyxLQUFLLE1BQU0sSUFBSSxJQUFJLEtBQUssTUFBTSxDQUFDO0FBQzlDLGNBQU0sSUFBSSxLQUFLLEtBQUssTUFBTSxJQUFJLElBQUksS0FBSyxNQUFNLENBQUM7QUFDOUMsWUFBSSxFQUFFLE9BQU8sRUFBRSxHQUFJO0FBQ25CLGNBQU0sTUFBTSxrQkFBa0IsR0FBRyxDQUFDO0FBQ2xDLG1CQUFXLENBQUMsR0FBRyxDQUFDO0FBQ2hCLFlBQUssV0FBVyxRQUFRLFVBQVksQ0FBQyxXQUFXLFFBQVEsUUFBUztBQUMvRDtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsZUFBUyxTQUFTLENBQUM7QUFDbkIsYUFBTyxTQUFTLENBQUM7QUFDakIsc0JBQWdCLHVCQUF1QixRQUFRLElBQUk7QUFDbkQsY0FBUSxhQUFhLEtBQUssSUFBSSxJQUFJLFNBQVM7QUFHM0MsWUFBTSxhQUF1QixDQUFDO0FBQzlCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sTUFBTSxpQkFBaUIsUUFBUSxNQUFNLEdBQUcsYUFBYTtBQUMzRCxZQUFJLElBQUksZUFBZSxNQUFNLElBQUksZUFBZSxHQUFHO0FBQ2pELHFCQUFXLEtBQUssQ0FBQztBQUFBLFFBQ25CO0FBQUEsTUFDRjtBQUNBLGdCQUFVLFdBQVcsU0FBUyxJQUMxQixXQUFXLEtBQUssTUFBTSxJQUFJLElBQUksV0FBVyxNQUFNLENBQUMsSUFDaEQ7QUFBQSxJQUNOO0FBRUEsVUFBTSxPQUFPLGlCQUFpQixRQUFRLE1BQU0sU0FBUyxhQUFhO0FBQ2xFLFVBQU0sVUFBVSxRQUFRLEtBQUssTUFBTSxTQUFTLGVBQWUsSUFBSSxJQUFJLFNBQVM7QUFFNUUsV0FBTztBQUFBLE1BQ0wsSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDLElBQUksZUFBZTtBQUFBLE1BQ3hDLFVBQVUsUUFBUSxPQUFPLGVBQWUsS0FBSyxNQUFNLGVBQWU7QUFBQSxNQUNsRTtBQUFBLE1BQ0E7QUFBQSxNQUNBLGFBQWE7QUFBQSxNQUNiO0FBQUEsTUFDQTtBQUFBLE1BQ0EsaUJBQWlCLEtBQUs7QUFBQSxNQUN0QixrQkFBa0IsS0FBSztBQUFBLE1BQ3ZCLGFBQWEsS0FBSztBQUFBLE1BQ2xCO0FBQUEsTUFDQTtBQUFBLE1BQ0EsVUFBVTtBQUFBLElBQ1o7QUFBQSxFQUNGO0FBR08sTUFBTSxxQkFBcUQ7QUFBQTtBQUFBLElBRWhFO0FBQUEsTUFDRSxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFDcEUsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQy9ELENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUMvRCxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLENBQUM7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFDaEUsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLE1BQUcsQ0FBQyxNQUFNLEVBQUU7QUFBQSxNQUFHLENBQUMsTUFBTSxFQUFFO0FBQUEsTUFBRyxDQUFDLE1BQU0sRUFBRTtBQUFBLElBQ3ZFO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsSUFDakU7QUFBQTtBQUFBLElBRUE7QUFBQSxNQUNFLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUM5RCxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFDckUsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLElBQ2hDO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxHQUFHLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQ2pFLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFDbEUsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLEdBQUcsRUFBRTtBQUFBLE1BQUcsQ0FBQyxHQUFHLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsSUFDN0U7QUFBQTtBQUFBLElBRUE7QUFBQSxNQUNFLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLElBQ2hEO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFDM0QsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxNQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLElBQUksR0FBRztBQUFBLE1BQzVELENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxHQUFHLENBQUM7QUFBQSxNQUFHLENBQUMsSUFBSSxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLElBQ2hEO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksR0FBRztBQUFBLE1BQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxNQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLElBQUksR0FBRztBQUFBLElBQzNDO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQ3BFLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUMvRCxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFDL0QsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQzFELENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLElBQ2pEO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLElBQzVFO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLENBQUM7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLElBQ3ZFO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsS0FBSyxDQUFDO0FBQUEsTUFBRyxDQUFDLEtBQUssQ0FBQztBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxJQUNwRDtBQUFBO0FBQUEsSUFFQTtBQUFBLE1BQ0UsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQ3JFLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLElBQzNEO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxJQUMzRDtBQUFBLEVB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UUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFFRCxlQUFXLEtBQUssY0FBYyxNQUFNO0FBQ2xDLFVBQUksZUFBZTtBQUFBLElBQ3JCLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVEsV0FBVztBQUFBLFVBQ25CLE9BQU8sV0FBVztBQUFBLFVBQ2xCLFdBQVcsV0FBVztBQUFBLFVBQ3RCLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFdBQVcsYUFBYSxFQUFFLENBQUM7QUFBQSxVQUN4RCxZQUFZLFdBQVc7QUFBQSxVQUN2QixPQUFPLFdBQVc7QUFBQSxVQUNsQixRQUFRLFdBQVc7QUFBQSxVQUNuQixZQUFZLFdBQVcsTUFBTTtBQUFBLFVBQzdCLGFBQWEsV0FBVyxhQUFhO0FBQUEsVUFDckMsUUFBUTtBQUFBLFlBQ04sa0JBQWtCLFdBQVc7QUFBQSxZQUM3QixXQUFXLFdBQVc7QUFBQSxZQUN0QixlQUFlLFdBQVc7QUFBQSxVQUM1QjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxFQUFFLENBQUM7QUFDakQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHFCQUFXLEtBQUssRUFBRTtBQUFBLFFBQ3BCO0FBQ0EsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFFBQVE7QUFDTixtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFdBQVcsVUFBbUI7QUFDNUIsWUFBSSxZQUFZLFdBQVcsR0FBRztBQUM1QixxQkFBVyxXQUFXLFFBQVE7QUFBQSxRQUNoQyxPQUFPO0FBQ0wscUJBQVcsYUFBYTtBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsZUFBTyxXQUFXLGNBQWM7QUFBQSxNQUNsQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K

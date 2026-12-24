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

  // ../tmp/pf-build-phaser-shim-9Dyoon/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-9Dyoon/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bgm_watershed.mp3",
    click: "assets/audio/sfx_click.wav",
    gate: "assets/audio/sfx_gate.wav",
    flush: "assets/audio/sfx_flush.wav",
    diplomacy: "assets/audio/sfx_diplomacy.wav",
    crisis: "assets/audio/sfx_crisis.wav",
    season: "assets/audio/sfx_season.wav",
    victory: "assets/audio/sfx_victory.wav",
    defeat: "assets/audio/sfx_defeat.wav"
  };
  var BasinAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.62,
        muteStorageKey: "silt_sovereignty_muted",
        defaultSfxMinGapMs: 65
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.45, jitter: 0.05 });
    }
    playGate() {
      this.manager.playSfx("gate", { volume: 0.55, jitter: 0.06, minGapMs: 140 });
    }
    playFlush() {
      this.manager.playSfx("flush", { volume: 0.62, jitter: 0.04, minGapMs: 180 });
    }
    playDiplomacy() {
      this.manager.playSfx("diplomacy", { volume: 0.65 });
    }
    playCrisis() {
      this.manager.playSfx("crisis", { volume: 0.72 });
    }
    playSeason() {
      this.manager.playSfx("season", { volume: 0.55 });
    }
    playVictory() {
      this.manager.playSfx("victory", { volume: 0.75 });
    }
    playDefeat() {
      this.manager.playSfx("defeat", { volume: 0.7 });
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var SEASON_DURATION_SEC = 18;
  var TOTAL_SEASONS = 10;
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  var BasinSimulation = class extends eventemitter3_default {
    state;
    emitAccum = 0;
    constructor(initialHighScore = 0) {
      super();
      this.state = this.createInitialState(initialHighScore);
    }
    createInitialState(highScore = 0) {
      return {
        screen: "title",
        paused: false,
        speedMultiplier: 1,
        year: 1,
        season: "wet",
        seasonIndex: 0,
        seasonProgress: 0,
        seasonDurationSec: SEASON_DURATION_SEC,
        droughtFactor: 1,
        naturalInflow: 92,
        reservoirLevel: 68,
        hydroOutput: 74,
        midstreamFlow: 66,
        deltaFlow: 64,
        siltDelivery: 56,
        salinity: 5.8,
        riceYield: 78,
        fishHealth: 76,
        nations: {
          vardania: { id: "vardania", name: "Vardania", trust: 75, incentiveBuffTimer: 0, sanctionTimer: 0 },
          kaelor: { id: "kaelor", name: "Kaelor", trust: 78, incentiveBuffTimer: 0, sanctionTimer: 0 },
          samarra: { id: "samarra", name: "Samarra", trust: 74, incentiveBuffTimer: 0, sanctionTimer: 0 }
        },
        treatyStability: 76,
        commissionCp: 45,
        selectedTarget: "vardania",
        activeCrisis: null,
        crisesResolved: 0,
        crisisCooldownSec: 12,
        criticalDeltaTimer: 0,
        criticalTrustTimer: 0,
        controls: {
          vardaniaRelease: 0.55,
          vardaniaSiltGate: false,
          vardaniaFishLadder: true,
          kaelorRelease: 0.6,
          kaelorSiltGate: false,
          kaelorFishLadder: true
        },
        victory: false,
        endReason: "",
        score: 0,
        highScore,
        lastBanner: "Year 1 Wet Monsoon begins. Open silt gates to nourish the Samarra Delta."
      };
    }
    startNewGame() {
      const best = this.state.highScore;
      this.state = this.createInitialState(best);
      this.state.screen = "playing";
      this.emit("stateChanged", this.state);
      this.emitBanner(this.state.lastBanner);
    }
    setHighScore(score) {
      if (Number.isFinite(score) && score > this.state.highScore) {
        this.state.highScore = Math.round(score);
      }
    }
    setPaused(paused) {
      this.state.paused = paused;
      this.emit("stateChanged", this.state);
    }
    togglePause() {
      if (this.state.screen !== "playing" || this.state.activeCrisis) return;
      this.state.paused = !this.state.paused;
      this.emit("stateChanged", this.state);
    }
    toggleSpeed() {
      this.state.speedMultiplier = this.state.speedMultiplier === 1 ? 2 : 1;
      this.emit("stateChanged", this.state);
    }
    selectTarget(nation) {
      this.state.selectedTarget = nation;
      this.emit("stateChanged", this.state);
    }
    setVardaniaRelease(val) {
      this.state.controls.vardaniaRelease = clamp(val, 0.15, 1);
      this.emit("stateChanged", this.state);
    }
    setKaelorRelease(val) {
      this.state.controls.kaelorRelease = clamp(val, 0.2, 1);
      this.emit("stateChanged", this.state);
    }
    toggleVardaniaSiltGate() {
      this.state.controls.vardaniaSiltGate = !this.state.controls.vardaniaSiltGate;
      this.emitBanner(
        this.state.controls.vardaniaSiltGate ? "Vardania sediment-flushing gates opened: golden silt surges downstream." : "Vardania sediment gates closed: prioritizing turbine efficiency."
      );
      this.emit("stateChanged", this.state);
    }
    toggleVardaniaFishLadder() {
      this.state.controls.vardaniaFishLadder = !this.state.controls.vardaniaFishLadder;
      this.emitBanner(
        this.state.controls.vardaniaFishLadder ? "Vardania highland fish-passage ladder activated." : "Vardania fish ladder bypassed: migratory stocks will decline."
      );
      this.emit("stateChanged", this.state);
    }
    toggleKaelorSiltGate() {
      this.state.controls.kaelorSiltGate = !this.state.controls.kaelorSiltGate;
      this.emitBanner(
        this.state.controls.kaelorSiltGate ? "Kaelor barrage silt-flushing sluices opened toward the Samarra Delta." : "Kaelor barrage silt sluices closed."
      );
      this.emit("stateChanged", this.state);
    }
    toggleKaelorFishLadder() {
      this.state.controls.kaelorFishLadder = !this.state.controls.kaelorFishLadder;
      this.emitBanner(
        this.state.controls.kaelorFishLadder ? "Kaelor valley fish-passage ladder open for spawning migration." : "Kaelor fish-passage ladder closed."
      );
      this.emit("stateChanged", this.state);
    }
    deployDiplomacy(action, target) {
      if (this.state.screen !== "playing" || this.state.activeCrisis) return false;
      const nationId = target ?? this.state.selectedTarget;
      const nation = this.state.nations[nationId];
      const costs = {
        incentive: 20,
        sanction: 15,
        mediate: 25
      };
      const cost = costs[action];
      if (this.state.commissionCp < cost) {
        this.emitBanner(`Need ${cost} Commission CP for this diplomatic measure.`);
        return false;
      }
      this.state.commissionCp -= cost;
      if (action === "incentive") {
        nation.trust = clamp(nation.trust + 16, 0, 100);
        nation.incentiveBuffTimer = 18;
        this.emitBanner(`Economic Incentives granted to ${nation.name}: +16 Trust and revenue relief.`);
      } else if (action === "sanction") {
        nation.trust = clamp(nation.trust - 8, 0, 100);
        nation.sanctionTimer = 20;
        if (nationId === "vardania") {
          this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.65);
          this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 7, 0, 100);
          this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
          this.emitBanner("Sanctions enforced on Vardania: emergency flow release mandated.");
        } else if (nationId === "kaelor") {
          this.state.controls.kaelorRelease = Math.max(this.state.controls.kaelorRelease, 0.7);
          this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
          this.emitBanner("Sanctions enforced on Kaelor: barrage throughput boosted for Samarra.");
        } else {
          this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust + 8, 0, 100);
          this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 6, 0, 100);
          this.emitBanner("Trade tariffs pressured Samarra into accepting dry-season quotas.");
        }
      } else {
        for (const n of Object.values(this.state.nations)) {
          n.trust = clamp(n.trust + 8, 0, 100);
        }
        this.state.treatyStability = clamp(this.state.treatyStability + 10, 0, 100);
        this.state.crisisCooldownSec = Math.max(this.state.crisisCooldownSec, 16);
        this.emitBanner("Expert Mediation Team deployed: basin-wide trust and treaty stability restored.");
      }
      this.recomputeTreatyStability();
      this.emit("diplomacyUsed", action, nationId);
      this.emit("stateChanged", this.state);
      return true;
    }
    resolveCrisis(choiceId) {
      const crisis = this.state.activeCrisis;
      if (!crisis) return false;
      const choice = crisis.choices.find((c) => c.id === choiceId);
      if (!choice) return false;
      if (this.state.commissionCp < choice.costCp) {
        this.emitBanner(`Insufficient CP (${choice.costCp} CP required).`);
        return false;
      }
      this.state.commissionCp -= choice.costCp;
      const target = this.state.nations[crisis.nation];
      if (choice.actionType === "incentive") {
        target.trust = clamp(target.trust + 18, 0, 100);
        target.incentiveBuffTimer = 22;
        if (crisis.id === "saltwater_crisis") {
          this.state.salinity = clamp(this.state.salinity - 4.5, 0, 40);
          this.state.riceYield = clamp(this.state.riceYield + 10, 0, 100);
        } else if (crisis.id === "hydro_protest") {
          this.state.hydroOutput = clamp(this.state.hydroOutput + 12, 0, 100);
        } else if (crisis.id === "fishery_collapse") {
          this.state.fishHealth = clamp(this.state.fishHealth + 14, 0, 100);
        }
        this.emitBanner(`Crisis resolved via Economic Incentives for ${target.name}.`);
      } else if (choice.actionType === "sanction") {
        target.trust = clamp(target.trust - 6, 0, 100);
        if (crisis.nation === "vardania") {
          this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.7);
          this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust + 10, 0, 100);
        } else {
          this.state.controls.vardaniaRelease = Math.max(this.state.controls.vardaniaRelease, 0.65);
          this.state.controls.kaelorRelease = Math.max(this.state.controls.kaelorRelease, 0.7);
          this.state.salinity = clamp(this.state.salinity - 5, 0, 40);
        }
        this.emitBanner(`Crisis contained through International Sanctions and forced compliance.`);
      } else if (choice.actionType === "mediate") {
        for (const n of Object.values(this.state.nations)) {
          n.trust = clamp(n.trust + 9, 0, 100);
        }
        this.state.salinity = clamp(this.state.salinity - 3.5, 0, 40);
        this.state.fishHealth = clamp(this.state.fishHealth + 8, 0, 100);
        this.state.riceYield = clamp(this.state.riceYield + 7, 0, 100);
        this.emitBanner(`Expert Mediation Team brokered an emergency accord across all three capitals.`);
      } else {
        if (crisis.id === "saltwater_crisis") {
          this.state.controls.vardaniaRelease = 0.8;
          this.state.controls.kaelorRelease = 0.85;
          this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust - 10, 0, 100);
          this.state.salinity = clamp(this.state.salinity - 4, 0, 40);
        } else if (crisis.id === "hydro_protest") {
          this.state.controls.vardaniaRelease = 0.3;
          this.state.nations.samarra.trust = clamp(this.state.nations.samarra.trust - 10, 0, 100);
          this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust + 8, 0, 100);
        } else {
          this.state.controls.vardaniaFishLadder = true;
          this.state.controls.kaelorFishLadder = true;
          this.state.nations.vardania.trust = clamp(this.state.nations.vardania.trust - 6, 0, 100);
          this.state.nations.kaelor.trust = clamp(this.state.nations.kaelor.trust + 6, 0, 100);
        }
        this.emitBanner(`Emergency Gate Override enacted to avert immediate collapse.`);
      }
      this.state.activeCrisis = null;
      this.state.crisesResolved += 1;
      this.state.crisisCooldownSec = 18;
      this.recomputeTreatyStability();
      this.emit("diplomacyUsed", choice.actionType === "override" ? "sanction" : choice.actionType, crisis.nation);
      this.emit("stateChanged", this.state);
      return true;
    }
    stepToNextSeason() {
      if (this.state.screen !== "playing" || this.state.activeCrisis) return;
      const remaining = (1 - this.state.seasonProgress) * this.state.seasonDurationSec;
      const steps = Math.max(1, Math.ceil(remaining / 0.25));
      const dt = remaining / steps;
      for (let i = 0; i < steps; i++) {
        if (this.state.screen !== "playing" || this.state.activeCrisis) break;
        this.tick(dt, true);
      }
      this.emit("stateChanged", this.state);
    }
    triggerTestCrisis() {
      if (this.state.screen !== "playing" || this.state.activeCrisis) return;
      this.spawnCrisis("saltwater_crisis");
    }
    tick(rawDt, ignoreSpeed = false) {
      const s = this.state;
      if (s.screen !== "playing" || s.paused || s.activeCrisis) return;
      const dt = Math.min(rawDt, 0.25) * (ignoreSpeed ? 1 : s.speedMultiplier);
      if (dt <= 0) return;
      s.seasonProgress += dt / s.seasonDurationSec;
      if (s.seasonProgress >= 1) {
        s.seasonProgress -= 1;
        this.advanceSeason();
        if (s.screen !== "playing") return;
      }
      const baseInflow = s.season === "wet" ? 95 : 40;
      s.naturalInflow = baseInflow * s.droughtFactor;
      const vRel = s.controls.vardaniaRelease;
      const kRel = s.controls.kaelorRelease;
      const vOutflowVolume = s.naturalInflow * (0.28 + 0.92 * vRel);
      const reservoirDelta = (s.naturalInflow - vOutflowVolume) * 0.18;
      s.reservoirLevel = clamp(s.reservoirLevel + reservoirDelta * dt, 10, 100);
      const headFactor = 0.55 + 0.55 * (s.reservoirLevel / 100);
      const hoardBonus = (1.12 - vRel * 0.55) * 78;
      const siltPenalty = s.controls.vardaniaSiltGate ? 7 : 0;
      const fishPenalty = s.controls.vardaniaFishLadder ? 3 : 0;
      const targetHydro = clamp(hoardBonus * headFactor - siltPenalty - fishPenalty, 15, 100);
      s.hydroOutput += (targetHydro - s.hydroOutput) * Math.min(1, dt * 1.4);
      const targetMidFlow = clamp(vOutflowVolume * (s.reservoirLevel < 20 ? 0.65 : 1), 8, 110);
      s.midstreamFlow += (targetMidFlow - s.midstreamFlow) * Math.min(1, dt * 1.4);
      const targetDeltaFlow = clamp(s.midstreamFlow * (0.25 + 0.82 * kRel), 6, 110);
      s.deltaFlow += (targetDeltaFlow - s.deltaFlow) * Math.min(1, dt * 1.3);
      const wetSiltMultiplier = s.season === "wet" ? 1.25 : 0.65;
      const gateBonus = (s.controls.vardaniaSiltGate ? 34 : 8) + (s.controls.kaelorSiltGate ? 36 : 10);
      const targetSilt = clamp(gateBonus * wetSiltMultiplier * (0.45 + 0.65 * (s.deltaFlow / 70)), 5, 100);
      s.siltDelivery += (targetSilt - s.siltDelivery) * Math.min(1, dt * 0.9);
      const tidalPressure = s.season === "dry" ? 28 : 11;
      const freshPush = s.deltaFlow * 0.44;
      const targetSalinity = clamp(tidalPressure - freshPush + 6.5, 1.5, 38);
      s.salinity += (targetSalinity - s.salinity) * Math.min(1, dt * 0.7);
      const salinityPenalty = s.salinity > 12 ? (s.salinity - 12) * 3.1 : 0;
      const floodPenalty = s.deltaFlow > 95 ? (s.deltaFlow - 95) * 1.6 : 0;
      const waterScore = clamp(s.deltaFlow * 1.15, 0, 58);
      const siltScore = s.siltDelivery * 0.48;
      const targetRice = clamp(waterScore + siltScore - salinityPenalty - floodPenalty, 0, 100);
      s.riceYield += (targetRice - s.riceYield) * Math.min(1, dt * 0.45);
      const ladderScore = (s.controls.vardaniaFishLadder ? 38 : 6) + (s.controls.kaelorFishLadder ? 42 : 8);
      const flowFishScore = s.midstreamFlow < 26 ? -18 : s.midstreamFlow > 92 ? -8 : 14;
      const saltFishPenalty = s.salinity > 18 ? (s.salinity - 18) * 1.4 : 0;
      const targetFish = clamp(ladderScore + flowFishScore - saltFishPenalty, 5, 100);
      s.fishHealth += (targetFish - s.fishHealth) * Math.min(1, dt * 0.45);
      for (const n of Object.values(s.nations)) {
        n.incentiveBuffTimer = Math.max(0, n.incentiveBuffTimer - dt);
        n.sanctionTimer = Math.max(0, n.sanctionTimer - dt);
      }
      const vBuff = s.nations.vardania.incentiveBuffTimer > 0 ? 1.4 : 0;
      const vHydroDelta = (s.hydroOutput - 60) * 0.055 + (s.reservoirLevel < 28 ? -1.4 : 0.15) + vBuff;
      s.nations.vardania.trust = clamp(s.nations.vardania.trust + vHydroDelta * dt, 0, 100);
      const kBuff = s.nations.kaelor.incentiveBuffTimer > 0 ? 1.4 : 0;
      const kFlowOk = s.midstreamFlow >= 34 && s.midstreamFlow <= 88 ? 0.6 : -1.5;
      const kFishDelta = (s.fishHealth - 55) * 0.045;
      s.nations.kaelor.trust = clamp(s.nations.kaelor.trust + (kFlowOk + kFishDelta + kBuff) * dt, 0, 100);
      const sBuff = s.nations.samarra.incentiveBuffTimer > 0 ? 1.4 : 0;
      const sRiceDelta = (s.riceYield - 56) * 0.055;
      const sSaltPenalty = s.salinity > 13 ? -(s.salinity - 13) * 0.22 : 0.45;
      s.nations.samarra.trust = clamp(s.nations.samarra.trust + (sRiceDelta + sSaltPenalty + sBuff) * dt, 0, 100);
      this.recomputeTreatyStability();
      s.score = this.computeCurrentScore();
      s.crisisCooldownSec = Math.max(0, s.crisisCooldownSec - dt);
      if (s.crisisCooldownSec <= 0) {
        if (s.salinity >= 17.5) {
          this.spawnCrisis("saltwater_crisis");
        } else if (s.hydroOutput <= 44 && s.nations.vardania.trust < 62) {
          this.spawnCrisis("hydro_protest");
        } else if (s.fishHealth <= 38) {
          this.spawnCrisis("fishery_collapse");
        }
      }
      if (s.salinity > 28 && s.riceYield < 18) {
        s.criticalDeltaTimer += dt;
      } else {
        s.criticalDeltaTimer = Math.max(0, s.criticalDeltaTimer - dt * 1.5);
      }
      const lowestTrust = Math.min(
        s.nations.vardania.trust,
        s.nations.kaelor.trust,
        s.nations.samarra.trust
      );
      if (s.treatyStability <= 14 || lowestTrust <= 5) {
        s.criticalTrustTimer += dt;
      } else {
        s.criticalTrustTimer = Math.max(0, s.criticalTrustTimer - dt * 1.5);
      }
      if (s.criticalDeltaTimer >= 6.5) {
        this.finishGame(false, "Saltwater intrusion ruined the Samarra rice paddies, collapsing the coastal delta economy.");
        return;
      }
      if (s.criticalTrustTimer >= 6.5) {
        this.finishGame(false, "Diplomatic breakdown! Unilateral dam hoarding fractured the Transboundary River Commission.");
        return;
      }
      this.emitAccum += dt;
      if (this.emitAccum >= 0.12) {
        this.emitAccum = 0;
        this.emit("stateChanged", s);
      }
    }
    advanceSeason() {
      const s = this.state;
      s.seasonIndex += 1;
      if (s.seasonIndex >= TOTAL_SEASONS) {
        const survived = s.treatyStability >= 38 && s.riceYield >= 35;
        if (survived) {
          this.finishGame(
            true,
            "All three riparian nations signed the permanent 5-Year Basin Water-Sharing Pact! The Samarra Delta flourishes."
          );
        } else {
          this.finishGame(
            false,
            "The 5-year term ended, but weakened trust and depleted rice harvests prevented treaty ratification."
          );
        }
        return;
      }
      s.year = Math.floor(s.seasonIndex / 2) + 1;
      s.season = s.seasonIndex % 2 === 0 ? "wet" : "dry";
      const cpGain = Math.round(18 + s.treatyStability / 100 * 14);
      s.commissionCp = clamp(s.commissionCp + cpGain, 0, 120);
      s.droughtFactor = 1;
      if (s.year === 2 && s.season === "dry") {
        s.droughtFactor = 0.78;
        this.emitBanner(`Year 2 Dry Season: Highland snowmelt is thin! Increase dam release to hold back saltwater. (+${cpGain} CP)`);
      } else if (s.year === 3 && s.season === "wet") {
        s.droughtFactor = 1.2;
        this.emitBanner(`Year 3 Heavy Monsoon: Ideal time to open Silt-Flushing Gates and recharge reservoirs! (+${cpGain} CP)`);
      } else if (s.year === 4 && s.season === "dry") {
        s.droughtFactor = 0.72;
        this.emitBanner(`Year 4 Severe Drought: Extreme low inflow! Use diplomacy and careful releases to protect the delta. (+${cpGain} CP)`);
      } else if (s.season === "dry") {
        this.emitBanner(`Year ${s.year} Dry Season begins: Watch Delta Salinity closely! (+${cpGain} CP)`);
      } else {
        this.emitBanner(`Year ${s.year} Wet Monsoon arrives: Replenish reservoirs and flush nutrient silt downstream. (+${cpGain} CP)`);
      }
      this.emit("seasonChanged", s.year, s.season);
      this.emit("stateChanged", s);
    }
    spawnCrisis(kind) {
      let crisis;
      if (kind === "saltwater_crisis") {
        crisis = {
          id: "saltwater_crisis",
          nation: "samarra",
          title: "Saltwater Intrusion Emergency",
          description: "Dry-season flow dropped too low! Brackish seawater is surging into the Samarra rice paddies, threatening the harvest and sparking envoy walkouts.",
          choices: [
            {
              id: "mediate_salt",
              label: "Deploy Expert Mediation Team",
              effectText: "Broker emergency water sharing: +9 Trust all nations, -3.5 ppt Salinity, +7% Rice",
              costCp: 25,
              actionType: "mediate"
            },
            {
              id: "incentive_salt",
              label: "Emergency Delta Relief Fund",
              effectText: "Compensate Samarra farmers & build tidal barriers: +18 Samarra Trust, -4.5 ppt Salinity",
              costCp: 20,
              actionType: "incentive"
            },
            {
              id: "sanction_salt",
              label: "Sanction Upstream Hoarding",
              effectText: "Force immediate upstream release: -5 ppt Salinity, +10 Samarra Trust, -6 Vardania Trust",
              costCp: 15,
              actionType: "sanction"
            },
            {
              id: "override_salt",
              label: "Emergency Spillway Override (Free)",
              effectText: "Force 80% dam release immediately: -4 ppt Salinity, -10 Vardania Trust",
              costCp: 0,
              actionType: "override"
            }
          ]
        };
      } else if (kind === "hydro_protest") {
        crisis = {
          id: "hydro_protest",
          nation: "vardania",
          title: "Highland Hydro Grid Protests",
          description: "Vardania cities face rolling brownouts due to low turbine output. Highland governors threaten to close the spillway gates unilaterally.",
          choices: [
            {
              id: "incentive_hydro",
              label: "Green Grid Economic Incentives",
              effectText: "Subsidize Vardania power grid: +18 Vardania Trust, +12 MW Hydro cushion",
              costCp: 20,
              actionType: "incentive"
            },
            {
              id: "mediate_hydro",
              label: "Expert Mediation Summit",
              effectText: "Negotiate shared power credits: +9 Trust across all three nations",
              costCp: 25,
              actionType: "mediate"
            },
            {
              id: "override_hydro",
              label: "Permit Temporary Hoarding (Free)",
              effectText: "Throttle Vardania release to 30%: +8 Vardania Trust, -10 Samarra Trust",
              costCp: 0,
              actionType: "override"
            }
          ]
        };
      } else {
        crisis = {
          id: "fishery_collapse",
          nation: "kaelor",
          title: "Midstream Fishery Migration Crisis",
          description: "Blocked fish ladders and erratic currents have stalled migratory spawning runs in Kaelor Valley. River guilds are blockading the barrage.",
          choices: [
            {
              id: "incentive_fish",
              label: "Fund Valley Hatchery Grants",
              effectText: "Support Kaelor river guilds: +18 Kaelor Trust, +14% Fish Health",
              costCp: 20,
              actionType: "incentive"
            },
            {
              id: "mediate_fish",
              label: "Expert Ecology Mediation",
              effectText: "Joint basin fisheries accord: +9 Trust all nations, +8% Fish Health",
              costCp: 25,
              actionType: "mediate"
            },
            {
              id: "override_fish",
              label: "Mandate Open Fish Ladders (Free)",
              effectText: "Re-open both fish ladders: +6 Kaelor Trust, -6 Vardania Trust",
              costCp: 0,
              actionType: "override"
            }
          ]
        };
      }
      this.state.activeCrisis = crisis;
      this.emit("crisisTriggered", crisis);
      this.emit("stateChanged", this.state);
    }
    recomputeTreatyStability() {
      const s = this.state;
      const v = s.nations.vardania.trust;
      const k = s.nations.kaelor.trust;
      const sm = s.nations.samarra.trust;
      const avg = (v + k + sm) / 3;
      const minTrust = Math.min(v, k, sm);
      const penalty = minTrust < 30 ? (30 - minTrust) * 0.7 : 0;
      s.treatyStability = clamp(avg - penalty, 0, 100);
    }
    computeCurrentScore() {
      const s = this.state;
      const progressPoints = s.seasonIndex * 120 + Math.floor(s.seasonProgress * 120);
      const ecologicalScore = s.treatyStability * 4.5 + s.riceYield * 3.5 + s.fishHealth * 2.5 + s.hydroOutput * 2 + s.crisesResolved * 150;
      return Math.round(progressPoints + ecologicalScore);
    }
    finishGame(victory, reason) {
      const s = this.state;
      s.screen = "gameover";
      s.victory = victory;
      s.endReason = reason;
      s.activeCrisis = null;
      s.score = this.computeCurrentScore() + (victory ? 1e3 : 0);
      if (s.score > s.highScore) {
        s.highScore = s.score;
      }
      this.emit("gameOver", victory, s);
      this.emit("stateChanged", s);
    }
    emitBanner(text) {
      this.state.lastBanner = text;
      this.emit("banner", text);
    }
  };

  // src/scenes/WatershedScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var MAIN_RIVER_NORM = [
    { x: 0.01, y: 0.21 },
    { x: 0.08, y: 0.24 },
    { x: 0.13, y: 0.27 },
    { x: 0.16, y: 0.37 },
    { x: 0.22, y: 0.37 },
    { x: 0.26, y: 0.36 },
    // Vardania Dam
    { x: 0.31, y: 0.43 },
    { x: 0.35, y: 0.54 },
    { x: 0.4, y: 0.59 },
    { x: 0.44, y: 0.52 },
    { x: 0.47, y: 0.42 },
    // Kaelor Barrage
    { x: 0.51, y: 0.43 },
    { x: 0.54, y: 0.51 },
    { x: 0.58, y: 0.53 },
    { x: 0.63, y: 0.47 },
    { x: 0.67, y: 0.48 },
    { x: 0.7, y: 0.51 }
    // Delta apex
  ];
  var DELTA_BRANCHES_NORM = [
    [
      { x: 0.7, y: 0.51 },
      { x: 0.75, y: 0.41 },
      { x: 0.8, y: 0.32 },
      { x: 0.86, y: 0.28 }
    ],
    [
      { x: 0.7, y: 0.51 },
      { x: 0.77, y: 0.46 },
      { x: 0.83, y: 0.42 },
      { x: 0.89, y: 0.43 }
    ],
    [
      { x: 0.7, y: 0.51 },
      { x: 0.78, y: 0.55 },
      { x: 0.84, y: 0.57 },
      { x: 0.89, y: 0.6 }
    ],
    [
      { x: 0.7, y: 0.51 },
      { x: 0.74, y: 0.61 },
      { x: 0.79, y: 0.68 },
      { x: 0.83, y: 0.74 }
    ]
  ];
  function samplePolyline(pts, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const segCount = pts.length - 1;
    const scaled = clamped * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }
  var WatershedScene = class extends import_phaser.default.Scene {
    sim;
    onSelectNation;
    onReady;
    mapSprite;
    damVardania;
    damKaelor;
    riceVillage;
    compassRose;
    borderGraphics;
    fxGraphics;
    weatherGraphics;
    labelVardania;
    labelKaelor;
    labelSamarra;
    currentParticles = [];
    siltParticles = [];
    fishParticles = [];
    rainDrops = [];
    mapRect = { x: 0, y: 0, w: 1280, h: 720 };
    elapsed = 0;
    constructor() {
      super({ key: "WatershedScene" });
    }
    bindContext(sim, onSelectNation, onReady) {
      this.sim = sim;
      this.onSelectNation = onSelectNation;
      this.onReady = onReady;
    }
    preload() {
      this.load.image("watershed_map", "assets/backgrounds/watershed_map.png");
      this.load.image("dam_vardania", "assets/sprites/dam_vardania.png");
      this.load.image("dam_kaelor", "assets/sprites/dam_kaelor.png");
      this.load.image("compass_rose", "assets/sprites/compass_rose.png");
      this.load.image("rice_village", "assets/sprites/rice_village.png");
    }
    create() {
      this.elapsed = 0;
      this.mapSprite = this.add.image(0, 0, "watershed_map").setOrigin(0.5, 0.5).setDepth(0);
      this.borderGraphics = this.add.graphics().setDepth(2);
      this.fxGraphics = this.add.graphics().setDepth(4);
      this.damVardania = this.add.image(0, 0, "dam_vardania").setDepth(6).setInteractive({ useHandCursor: true });
      this.damVardania.on("pointerdown", () => this.onSelectNation?.("vardania"));
      this.damKaelor = this.add.image(0, 0, "dam_kaelor").setDepth(6).setInteractive({ useHandCursor: true });
      this.damKaelor.on("pointerdown", () => this.onSelectNation?.("kaelor"));
      this.riceVillage = this.add.image(0, 0, "rice_village").setDepth(5).setAlpha(0.92).setInteractive({ useHandCursor: true });
      this.riceVillage.on("pointerdown", () => this.onSelectNation?.("samarra"));
      this.compassRose = this.add.image(0, 0, "compass_rose").setDepth(7).setAlpha(0.88);
      const labelStyle = {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#f4ead2",
        stroke: "#10201d",
        strokeThickness: 4,
        align: "center"
      };
      this.labelVardania = this.add.text(0, 0, "VARDANIA\nHIGHLANDS", labelStyle).setOrigin(0.5).setDepth(8);
      this.labelKaelor = this.add.text(0, 0, "KAELOR\nVALLEY", labelStyle).setOrigin(0.5).setDepth(8);
      this.labelSamarra = this.add.text(0, 0, "SAMARRA\nDELTA", labelStyle).setOrigin(0.5).setDepth(8);
      this.weatherGraphics = this.add.graphics().setDepth(9);
      this.initParticles();
      this.layoutMap(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutMap(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.onReady?.();
    }
    initParticles() {
      this.currentParticles = [];
      for (let i = 0; i < 88; i++) {
        this.currentParticles.push({
          t: i / 88 % 1,
          branch: i % 4,
          speed: 0.055 + i % 7 * 8e-3,
          offset: (i % 5 - 2) * 2.2,
          size: 2.2 + i % 3 * 0.8
        });
      }
      this.siltParticles = [];
      for (let i = 0; i < 72; i++) {
        this.siltParticles.push({
          t: (0.28 + i / 72 * 0.72) % 1,
          branch: i % 4,
          speed: 0.042 + i % 5 * 7e-3,
          offset: (i % 7 - 3) * 2.8,
          size: 2.5 + i % 3 * 1.1
        });
      }
      this.fishParticles = [];
      for (let i = 0; i < 18; i++) {
        this.fishParticles.push({
          t: i / 18 % 1,
          branch: i % 4,
          speed: 0.032 + i % 4 * 6e-3,
          wobblePhase: i * 1.3
        });
      }
      this.rainDrops = [];
      for (let i = 0; i < 55; i++) {
        this.rainDrops.push({
          x: Math.random(),
          y: Math.random(),
          len: 10 + Math.random() * 14,
          speed: 0.45 + Math.random() * 0.35
        });
      }
    }
    mapToScreen(nx, ny) {
      return {
        x: this.mapRect.x + nx * this.mapRect.w,
        y: this.mapRect.y + ny * this.mapRect.h
      };
    }
    layoutMap(viewW, viewH) {
      if (!this.mapSprite) return;
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(viewW / texW, viewH / texH);
      const drawW = texW * scale;
      const drawH = texH * scale;
      this.mapSprite.setPosition(viewW * 0.5, viewH * 0.5);
      this.mapSprite.setDisplaySize(drawW, drawH);
      this.mapRect = {
        x: viewW * 0.5 - drawW * 0.5,
        y: viewH * 0.5 - drawH * 0.5,
        w: drawW,
        h: drawH
      };
      const unitScale = Math.min(viewW, viewH) / 720;
      const vPos = this.mapToScreen(0.265, 0.365);
      this.damVardania.setPosition(vPos.x, vPos.y);
      this.damVardania.setScale(0.27 * Math.max(0.7, unitScale));
      this.damVardania.setRotation(0.32);
      const kPos = this.mapToScreen(0.485, 0.415);
      this.damKaelor.setPosition(kPos.x, kPos.y);
      this.damKaelor.setScale(0.26 * Math.max(0.7, unitScale));
      this.damKaelor.setRotation(0.18);
      const rPos = this.mapToScreen(0.785, 0.5);
      this.riceVillage.setPosition(rPos.x, rPos.y);
      this.riceVillage.setScale(0.24 * Math.max(0.7, unitScale));
      this.compassRose.setPosition(viewW - Math.max(48, 58 * unitScale), Math.max(96, 118 * unitScale));
      this.compassRose.setScale(0.24 * Math.max(0.62, unitScale));
      const fontSize = Math.max(12, Math.round(15 * Math.max(0.8, unitScale)));
      const lv = this.mapToScreen(0.19, 0.24);
      const lk = this.mapToScreen(0.51, 0.26);
      const ls = this.mapToScreen(0.78, 0.24);
      this.labelVardania.setPosition(lv.x, lv.y).setFontSize(fontSize);
      this.labelKaelor.setPosition(lk.x, lk.y).setFontSize(fontSize);
      this.labelSamarra.setPosition(ls.x, ls.y).setFontSize(fontSize);
      this.drawCartographicBorders();
    }
    drawCartographicBorders() {
      const g = this.borderGraphics;
      g.clear();
      const drawDashedBorder = (pts) => {
        g.lineStyle(2, 15255419, 0.48);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = this.mapToScreen(pts[i].x, pts[i].y);
          const b = this.mapToScreen(pts[i + 1].x, pts[i + 1].y);
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          const step = 14;
          for (let d = 0; d < dist; d += step) {
            const t0 = d / dist;
            const t1 = Math.min(1, (d + 7) / dist);
            g.beginPath();
            g.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
            g.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
            g.strokePath();
          }
        }
      };
      drawDashedBorder([
        { x: 0.36, y: 0.04 },
        { x: 0.35, y: 0.32 },
        { x: 0.37, y: 0.55 },
        { x: 0.34, y: 0.94 }
      ]);
      drawDashedBorder([
        { x: 0.64, y: 0.04 },
        { x: 0.66, y: 0.34 },
        { x: 0.65, y: 0.56 },
        { x: 0.63, y: 0.94 }
      ]);
    }
    sampleBasinPoint(t, branchIdx) {
      if (t <= 0.72) {
        const local2 = t / 0.72;
        const p2 = samplePolyline(MAIN_RIVER_NORM, local2);
        const s2 = this.mapToScreen(p2.x, p2.y);
        return { x: s2.x, y: s2.y, angle: p2.angle };
      }
      const local = (t - 0.72) / 0.28;
      const branch = DELTA_BRANCHES_NORM[branchIdx % DELTA_BRANCHES_NORM.length];
      const p = samplePolyline(branch, local);
      const s = this.mapToScreen(p.x, p.y);
      return { x: s.x, y: s.y, angle: p.angle };
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.1);
      this.elapsed += dt;
      if (!this.sim) return;
      this.sim.tick(dt);
      const st = this.sim.state;
      this.compassRose.setRotation(Math.sin(this.elapsed * 0.4) * 0.04);
      const g = this.fxGraphics;
      g.clear();
      const flowFactor = 0.35 + st.deltaFlow / 100 * 1.45;
      const animScale = st.paused ? 0.15 : st.speedMultiplier;
      const saltRatio = import_phaser.default.Math.Clamp((st.salinity - 4) / 26, 0, 1);
      if (saltRatio > 0.04) {
        const pulse = 0.75 + 0.25 * Math.sin(this.elapsed * 3.5);
        const isDanger = st.salinity >= 15;
        const plumeColor = isDanger ? 10283250 : 11923189;
        for (const branch of DELTA_BRANCHES_NORM) {
          const steps = 10;
          for (let i = 0; i < steps; i++) {
            const fracFromSea = i / steps;
            if (fracFromSea > saltRatio) break;
            const branchT = 1 - fracFromSea;
            const p = samplePolyline(branch, branchT);
            const sp = this.mapToScreen(p.x, p.y);
            const radius = (12 + (1 - fracFromSea) * 18) * (0.7 + saltRatio * 0.5);
            const alpha = (1 - fracFromSea / Math.max(saltRatio, 0.05)) * (0.28 + saltRatio * 0.32) * pulse;
            g.fillStyle(plumeColor, alpha);
            g.fillCircle(sp.x, sp.y, radius);
          }
        }
        if (isDanger) {
          const apex = this.mapToScreen(0.79, 0.5);
          g.lineStyle(2.5, 16742003, 0.35 + 0.35 * pulse);
          g.strokeCircle(apex.x, apex.y, 48 + pulse * 10);
        }
      }
      for (const p of this.currentParticles) {
        p.t = (p.t + p.speed * flowFactor * animScale * dt) % 1;
        const pt = this.sampleBasinPoint(p.t, p.branch);
        const nx = -Math.sin(pt.angle) * p.offset;
        const ny = Math.cos(pt.angle) * p.offset;
        const len = 7 + flowFactor * 6;
        g.lineStyle(p.size * 0.7, 10285301, 0.42 + Math.min(0.35, flowFactor * 0.2));
        g.beginPath();
        g.moveTo(pt.x + nx - Math.cos(pt.angle) * len * 0.5, pt.y + ny - Math.sin(pt.angle) * len * 0.5);
        g.lineTo(pt.x + nx + Math.cos(pt.angle) * len * 0.5, pt.y + ny + Math.sin(pt.angle) * len * 0.5);
        g.strokePath();
      }
      const siltIntensity = import_phaser.default.Math.Clamp(st.siltDelivery / 100, 0.08, 1);
      const activeSiltCount = Math.floor(this.siltParticles.length * siltIntensity);
      const startT = st.controls.vardaniaSiltGate ? 0.27 : 0.49;
      for (let i = 0; i < activeSiltCount; i++) {
        const p = this.siltParticles[i];
        p.t += p.speed * (0.55 + flowFactor * 0.65) * animScale * dt;
        if (p.t >= 1 || p.t < startT) {
          p.t = startT + Math.random() * 0.04;
        }
        const pt = this.sampleBasinPoint(p.t, p.branch);
        const nx = -Math.sin(pt.angle) * p.offset * 1.4;
        const ny = Math.cos(pt.angle) * p.offset * 1.4;
        const alpha = st.controls.vardaniaSiltGate || st.controls.kaelorSiltGate ? 0.72 : 0.3;
        g.fillStyle(15119440, alpha);
        g.fillCircle(pt.x + nx, pt.y + ny, p.size);
      }
      const fishCount = Math.floor(this.fishParticles.length * (st.fishHealth / 100));
      const maxUpstreamT = st.controls.kaelorFishLadder ? st.controls.vardaniaFishLadder ? 0.14 : 0.3 : 0.52;
      for (let i = 0; i < fishCount; i++) {
        const f = this.fishParticles[i];
        f.t -= f.speed * animScale * dt;
        if (f.t < maxUpstreamT) {
          f.t = 0.96;
        }
        const pt = this.sampleBasinPoint(f.t, f.branch);
        const wobble = Math.sin(this.elapsed * 5 + f.wobblePhase) * 4.5;
        const nx = -Math.sin(pt.angle) * wobble;
        const ny = Math.cos(pt.angle) * wobble;
        g.fillStyle(14482175, 0.85);
        g.fillEllipse(pt.x + nx, pt.y + ny, 6, 3);
      }
      const selPos = st.selectedTarget === "vardania" ? this.damVardania : st.selectedTarget === "kaelor" ? this.damKaelor : this.riceVillage;
      const ringPulse = 0.55 + 0.35 * Math.sin(this.elapsed * 4);
      g.lineStyle(2.5, 13936723, ringPulse);
      g.strokeCircle(selPos.x, selPos.y, 34 + ringPulse * 5);
      const wg = this.weatherGraphics;
      wg.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      if (st.season === "wet") {
        wg.fillStyle(1460820, 0.08);
        wg.fillRect(0, 0, w, h);
        wg.lineStyle(1.2, 13234943, 0.24);
        for (const drop of this.rainDrops) {
          drop.x = (drop.x + drop.speed * 0.25 * dt * animScale) % 1;
          drop.y = (drop.y + drop.speed * dt * animScale) % 1;
          const rx = drop.x * w;
          const ry = drop.y * h;
          wg.beginPath();
          wg.moveTo(rx, ry);
          wg.lineTo(rx + drop.len * 0.35, ry + drop.len);
          wg.strokePath();
        }
      } else {
        const droughtBoost = st.droughtFactor < 0.9 ? 0.14 : 0.08;
        wg.fillStyle(14261048, droughtBoost);
        wg.fillRect(0, 0, w, h);
      }
    }
  };

  // src/ui.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  function trustColor(val) {
    if (val >= 65) return "#38a878";
    if (val >= 40) return "#e29b38";
    return "#d9534f";
  }
  function releaseDescriptor(val) {
    const pct = Math.round(val * 100);
    if (pct <= 35) return `Hoard (${pct}%)`;
    if (pct >= 75) return `Flood (${pct}%)`;
    return `Balanced (${pct}%)`;
  }
  var BasinUI = class {
    sim;
    audio;
    bannerTimeout = null;
    activeMobileTab = "vardania";
    topBar = byId("top-bar");
    bottomDockWrap = byId("bottom-dock-wrap");
    titleOverlay = byId("title-overlay");
    crisisOverlay = byId("crisis-overlay");
    endOverlay = byId("end-overlay");
    eventBanner = byId("event-banner");
    seasonBadge = byId("season-badge");
    seasonLabel = byId("season-label");
    seasonProgressFill = byId("season-progress-fill");
    stabilityPill = byId("stability-pill");
    stabilityFill = byId("stability-fill");
    stabilityVal = byId("stability-val");
    cpVal = byId("cp-val");
    btnStart = byId("btn-start");
    btnRestart = byId("btn-restart");
    btnPause = byId("btn-pause");
    btnSpeed = byId("btn-speed");
    btnStep = byId("btn-step");
    btnMute = byId("btn-mute");
    titleBestScore = byId("title-best-score");
    sliderVardania = byId("slider-vardania");
    sliderKaelor = byId("slider-kaelor");
    vardaniaReleaseLabel = byId("vardania-release-label");
    kaelorReleaseLabel = byId("kaelor-release-label");
    btnVardaniaSilt = byId("btn-vardania-silt");
    btnVardaniaFish = byId("btn-vardania-fish");
    btnKaelorSilt = byId("btn-kaelor-silt");
    btnKaelorFish = byId("btn-kaelor-fish");
    btnIncentive = byId("btn-diplo-incentive");
    btnSanction = byId("btn-diplo-sanction");
    btnMediate = byId("btn-diplo-mediate");
    crisisTitle = byId("crisis-title");
    crisisDesc = byId("crisis-desc");
    crisisChoices = byId("crisis-choices");
    endEyebrow = byId("end-eyebrow");
    endTitle = byId("end-title");
    endDesc = byId("end-desc");
    endStability = byId("end-stability");
    endRice = byId("end-rice");
    endFish = byId("end-fish");
    endScore = byId("end-score");
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.btnStart.disabled = true;
      this.bindControls();
      this.bindSimEvents();
    }
    setReady() {
      this.btnStart.disabled = false;
      this.render(this.sim.state);
    }
    focusNation(nation) {
      this.audio.playClick();
      this.sim.selectTarget(nation);
      this.setMobileTab(nation);
    }
    setMobileTab(nation) {
      this.activeMobileTab = nation;
      const tabs = document.querySelectorAll("#mobile-tab-bar [data-tab]");
      tabs.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tab === nation);
      });
      ["vardania", "kaelor", "samarra"].forEach((id) => {
        const card = document.getElementById(`card-${id}`);
        card?.classList.toggle("mobile-active", id === nation);
      });
    }
    bindControls() {
      const startAction = () => {
        if (this.btnStart.disabled) return;
        this.audio.unlockAndStartBgm();
        this.audio.playDiplomacy();
        this.sim.startNewGame();
      };
      this.btnStart.addEventListener("click", startAction);
      window.addEventListener("keydown", (e) => {
        if (this.sim.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startAction();
        } else if (this.sim.state.screen === "playing" && e.key === " ") {
          e.preventDefault();
          this.audio.playClick();
          this.sim.togglePause();
        }
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playDiplomacy();
        this.sim.startNewGame();
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.togglePause();
      });
      this.btnSpeed.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.toggleSpeed();
      });
      this.btnStep.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSeason();
        this.sim.stepToNextSeason();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "Sound On";
      });
      this.sliderVardania.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playGate();
        this.sim.setVardaniaRelease(Number(this.sliderVardania.value) / 100);
      });
      this.sliderKaelor.addEventListener("input", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playGate();
        this.sim.setKaelorRelease(Number(this.sliderKaelor.value) / 100);
      });
      this.btnVardaniaSilt.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlush();
        this.sim.toggleVardaniaSiltGate();
      });
      this.btnVardaniaFish.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playGate();
        this.sim.toggleVardaniaFishLadder();
      });
      this.btnKaelorSilt.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlush();
        this.sim.toggleKaelorSiltGate();
      });
      this.btnKaelorFish.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playGate();
        this.sim.toggleKaelorFishLadder();
      });
      document.querySelectorAll(".target-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.target;
          if (!target) return;
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.sim.selectTarget(target);
        });
      });
      document.querySelectorAll("#mobile-tab-bar [data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.tab;
          if (!tab) return;
          this.audio.playClick();
          this.setMobileTab(tab);
        });
      });
      this.btnIncentive.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.deployDiplomacy("incentive")) this.audio.playDiplomacy();
      });
      this.btnSanction.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.deployDiplomacy("sanction")) this.audio.playDiplomacy();
      });
      this.btnMediate.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.deployDiplomacy("mediate")) this.audio.playDiplomacy();
      });
    }
    bindSimEvents() {
      this.sim.on("stateChanged", (state) => this.render(state));
      this.sim.on("banner", (text) => this.showBanner(text));
      this.sim.on("seasonChanged", () => {
        this.audio.playSeason();
      });
      this.sim.on("crisisTriggered", (crisis) => {
        this.audio.playCrisis();
        this.renderCrisisModal(crisis, this.sim.state.commissionCp);
      });
      this.sim.on("gameOver", (victory, state) => {
        if (victory) this.audio.playVictory();
        else this.audio.playDefeat();
        this.renderEndModal(state);
      });
    }
    showBanner(text) {
      this.eventBanner.textContent = text;
      this.eventBanner.classList.add("visible");
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
      }
      this.bannerTimeout = window.setTimeout(() => {
        this.eventBanner.classList.remove("visible");
      }, 4800);
    }
    renderCrisisModal(crisis, currentCp) {
      this.crisisTitle.textContent = crisis.title;
      this.crisisDesc.textContent = crisis.description;
      this.crisisChoices.innerHTML = "";
      for (const choice of crisis.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn crisis-choice-btn";
        btn.disabled = currentCp < choice.costCp;
        const left = document.createElement("div");
        left.className = "crisis-choice-main";
        const title = document.createElement("span");
        title.className = "crisis-choice-title";
        title.textContent = choice.label;
        const effect = document.createElement("span");
        effect.className = "crisis-choice-effect";
        effect.textContent = choice.effectText;
        left.append(title, effect);
        const cost = document.createElement("span");
        cost.className = "crisis-choice-cost";
        cost.textContent = choice.costCp > 0 ? `${choice.costCp} CP` : "Free";
        btn.append(left, cost);
        btn.addEventListener("click", () => {
          if (this.sim.resolveCrisis(choice.id)) {
            this.audio.playDiplomacy();
          }
        });
        this.crisisChoices.appendChild(btn);
      }
    }
    renderEndModal(state) {
      this.endEyebrow.textContent = state.victory ? "5-Year Transboundary Treaty Complete" : "River Commission Emergency Dissolution";
      this.endTitle.textContent = state.victory ? "Basin Pact Ratified" : "Treaty Collapsed";
      this.endDesc.textContent = state.endReason;
      this.endStability.textContent = `${Math.round(state.treatyStability)}%`;
      this.endRice.textContent = `${Math.round(state.riceYield)}%`;
      this.endFish.textContent = `${Math.round(state.fishHealth)}%`;
      this.endScore.textContent = `${state.score} (Best ${state.highScore})`;
    }
    render(s) {
      const isTitle = s.screen === "title";
      const isPlaying = s.screen === "playing";
      const isOver = s.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.topBar.classList.toggle("hidden", isTitle);
      this.bottomDockWrap.classList.toggle("hidden", isTitle);
      this.crisisOverlay.classList.toggle("hidden", !isPlaying || !s.activeCrisis);
      this.endOverlay.classList.toggle("hidden", !isOver);
      if (s.highScore > 0) {
        this.titleBestScore.textContent = `Best Treaty Score: ${s.highScore}`;
        this.titleBestScore.classList.remove("hidden");
      }
      if (isTitle) return;
      const seasonName = s.season === "wet" ? "Wet Monsoon" : "Dry Season";
      this.seasonLabel.textContent = `Year ${s.year}/5 \xB7 ${seasonName}`;
      this.seasonBadge.classList.toggle("dry", s.season === "dry");
      this.seasonProgressFill.style.width = `${Math.round(s.seasonProgress * 100)}%`;
      const stab = Math.round(s.treatyStability);
      this.stabilityVal.textContent = `${stab}%`;
      this.stabilityFill.style.width = `${stab}%`;
      this.stabilityFill.style.backgroundColor = trustColor(stab);
      this.stabilityPill.className = `stat-pill ${stab >= 65 ? "good" : stab >= 40 ? "warn" : "danger"}`;
      this.cpVal.textContent = `${Math.floor(s.commissionCp)} CP`;
      this.btnPause.textContent = s.paused ? "Resume" : "Pause";
      this.btnSpeed.textContent = `${s.speedMultiplier}x`;
      this.btnMute.textContent = this.audio.isMuted() ? "Muted" : "Sound On";
      ["vardania", "kaelor", "samarra"].forEach((id) => {
        const val = Math.round(s.nations[id].trust);
        const fill = byId(`trust-${id}-fill`);
        const label = byId(`trust-${id}-val`);
        fill.style.width = `${val}%`;
        fill.style.backgroundColor = trustColor(val);
        label.textContent = `${val}%`;
        const card = byId(`card-${id}`);
        card.classList.toggle("highlighted", s.selectedTarget === id);
        card.classList.toggle("mobile-active", this.activeMobileTab === id);
      });
      byId("hydro-val").textContent = `${Math.round(s.hydroOutput)} MW`;
      byId("reservoir-val").textContent = `${Math.round(s.reservoirLevel)}%`;
      byId("midflow-val").textContent = `${Math.round(s.midstreamFlow)}%`;
      byId("fish-val").textContent = `${Math.round(s.fishHealth)}%`;
      const salEl = byId("salinity-val");
      salEl.textContent = `${s.salinity.toFixed(1)} ppt`;
      salEl.style.color = s.salinity >= 15 ? "#ff7673" : s.salinity >= 11 ? "#f5b95b" : "#67e0a3";
      const riceEl = byId("rice-val");
      riceEl.textContent = `${Math.round(s.riceYield)}%`;
      riceEl.style.color = s.riceYield < 45 ? "#ff7673" : s.riceYield < 65 ? "#f5b95b" : "#67e0a3";
      this.sliderVardania.value = String(Math.round(s.controls.vardaniaRelease * 100));
      this.vardaniaReleaseLabel.textContent = releaseDescriptor(s.controls.vardaniaRelease);
      this.sliderKaelor.value = String(Math.round(s.controls.kaelorRelease * 100));
      this.kaelorReleaseLabel.textContent = releaseDescriptor(s.controls.kaelorRelease);
      this.btnVardaniaSilt.textContent = `Silt Gate: ${s.controls.vardaniaSiltGate ? "Open" : "Closed"}`;
      this.btnVardaniaSilt.classList.toggle("active", s.controls.vardaniaSiltGate);
      this.btnVardaniaFish.textContent = `Fish Ladder: ${s.controls.vardaniaFishLadder ? "On" : "Off"}`;
      this.btnVardaniaFish.classList.toggle("active", s.controls.vardaniaFishLadder);
      this.btnKaelorSilt.textContent = `Silt Flush: ${s.controls.kaelorSiltGate ? "Open" : "Closed"}`;
      this.btnKaelorSilt.classList.toggle("active", s.controls.kaelorSiltGate);
      this.btnKaelorFish.textContent = `Fish Ladder: ${s.controls.kaelorFishLadder ? "On" : "Off"}`;
      this.btnKaelorFish.classList.toggle("active", s.controls.kaelorFishLadder);
      document.querySelectorAll(".target-pill").forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.target === s.selectedTarget);
      });
      const locked = Boolean(s.activeCrisis) || !isPlaying;
      this.btnIncentive.disabled = locked || s.commissionCp < 20;
      this.btnSanction.disabled = locked || s.commissionCp < 15;
      this.btnMediate.disabled = locked || s.commissionCp < 25;
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    treatiesRatified: 0
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const saved = await loadState("silt_sovereignty_records", DEFAULT_SAVE);
    const initialBest = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
    let treatiesRatified = Number.isFinite(saved?.treatiesRatified) ? saved.treatiesRatified : 0;
    const sim = new BasinSimulation(initialBest);
    const audio = new BasinAudio();
    void audio.init();
    const ui = new BasinUI(sim, audio);
    const watershedScene = new WatershedScene();
    watershedScene.bindContext(
      sim,
      (nation) => ui.focusNation(nation),
      () => ui.setReady()
    );
    sim.on("gameOver", (victory, st) => {
      if (victory) treatiesRatified += 1;
      void saveState("silt_sovereignty_records", {
        schemaVersion: 1,
        highScore: st.highScore,
        treatiesRatified
      });
    });
    registerAutoSave(
      () => ({
        silt_sovereignty_records: {
          schemaVersion: 1,
          highScore: sim.state.highScore,
          treatiesRatified
        }
      }),
      { intervalMs: 15e3 }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0f2426",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scene: [watershedScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const handle = {
      get state() {
        const s = sim.state;
        return {
          screen: s.screen,
          score: s.score,
          lives: Math.max(0, Math.round(s.treatyStability)),
          player: {
            year: s.year,
            season: s.season,
            treatyStability: Math.round(s.treatyStability),
            salinity: Number(s.salinity.toFixed(1)),
            riceYield: Math.round(s.riceYield),
            hydroOutput: Math.round(s.hydroOutput),
            fishHealth: Math.round(s.fishHealth),
            commissionCp: Math.round(s.commissionCp),
            activeCrisis: s.activeCrisis ? s.activeCrisis.id : null
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.tick(dt, true);
        }
        ui.render(sim.state);
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      startGame() {
        sim.startNewGame();
      },
      restart() {
        sim.startNewGame();
      },
      stepSeason() {
        sim.stepToNextSeason();
      },
      setVardaniaRelease(value) {
        sim.setVardaniaRelease(value);
      },
      setKaelorRelease(value) {
        sim.setKaelorRelease(value);
      },
      triggerTestCrisis() {
        sim.triggerTestCrisis();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTlEeW9vbi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9XYXRlcnNoZWRTY2VuZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBCYXNpbkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCYXNpblNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgV2F0ZXJzaGVkU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9XYXRlcnNoZWRTY2VuZSc7XG5pbXBvcnQgeyBCYXNpblVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgdHJlYXRpZXNSYXRpZmllZDogMCxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBvZmZsaW5lIGZvbnRzIGJlZm9yZSBkcmF3aW5nIFBoYXNlciBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB3aW5kb3cuc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgICBdKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHByb21pc2UgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPignc2lsdF9zb3ZlcmVpZ250eV9yZWNvcmRzJywgREVGQVVMVF9TQVZFKTtcbiAgY29uc3QgaW5pdGlhbEJlc3QgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LmhpZ2hTY29yZSkgPyBzYXZlZC5oaWdoU2NvcmUgOiAwO1xuICBsZXQgdHJlYXRpZXNSYXRpZmllZCA9IE51bWJlci5pc0Zpbml0ZShzYXZlZD8udHJlYXRpZXNSYXRpZmllZCkgPyBzYXZlZC50cmVhdGllc1JhdGlmaWVkIDogMDtcblxuICBjb25zdCBzaW0gPSBuZXcgQmFzaW5TaW11bGF0aW9uKGluaXRpYWxCZXN0KTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgQmFzaW5BdWRpbygpO1xuICB2b2lkIGF1ZGlvLmluaXQoKTtcblxuICBjb25zdCB1aSA9IG5ldyBCYXNpblVJKHNpbSwgYXVkaW8pO1xuICBjb25zdCB3YXRlcnNoZWRTY2VuZSA9IG5ldyBXYXRlcnNoZWRTY2VuZSgpO1xuXG4gIHdhdGVyc2hlZFNjZW5lLmJpbmRDb250ZXh0KFxuICAgIHNpbSxcbiAgICAobmF0aW9uKSA9PiB1aS5mb2N1c05hdGlvbihuYXRpb24pLFxuICAgICgpID0+IHVpLnNldFJlYWR5KClcbiAgKTtcblxuICAvLyBQZXJzaXN0IGxpZmV0aW1lIHJlY29yZHMgb24gdHJlYXR5IGNvbXBsZXRpb24gYW5kIGF1dG8tc2F2ZVxuICBzaW0ub24oJ2dhbWVPdmVyJywgKHZpY3RvcnksIHN0KSA9PiB7XG4gICAgaWYgKHZpY3RvcnkpIHRyZWF0aWVzUmF0aWZpZWQgKz0gMTtcbiAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlRGF0YT4oJ3NpbHRfc292ZXJlaWdudHlfcmVjb3JkcycsIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IHN0LmhpZ2hTY29yZSxcbiAgICAgIHRyZWF0aWVzUmF0aWZpZWQsXG4gICAgfSk7XG4gIH0pO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIHNpbHRfc292ZXJlaWdudHlfcmVjb3Jkczoge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBoaWdoU2NvcmU6IHNpbS5zdGF0ZS5oaWdoU2NvcmUsXG4gICAgICAgIHRyZWF0aWVzUmF0aWZpZWQsXG4gICAgICB9LFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfVxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBmMjQyNicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgfSxcbiAgICBzY2VuZTogW3dhdGVyc2hlZFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGYtcGxheXRlc3QgYW5kIGRlYnVnZ2luZ1xuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgY29uc3QgcyA9IHNpbS5zdGF0ZTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzLnNjb3JlLFxuICAgICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChzLnRyZWF0eVN0YWJpbGl0eSkpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB5ZWFyOiBzLnllYXIsXG4gICAgICAgICAgc2Vhc29uOiBzLnNlYXNvbixcbiAgICAgICAgICB0cmVhdHlTdGFiaWxpdHk6IE1hdGgucm91bmQocy50cmVhdHlTdGFiaWxpdHkpLFxuICAgICAgICAgIHNhbGluaXR5OiBOdW1iZXIocy5zYWxpbml0eS50b0ZpeGVkKDEpKSxcbiAgICAgICAgICByaWNlWWllbGQ6IE1hdGgucm91bmQocy5yaWNlWWllbGQpLFxuICAgICAgICAgIGh5ZHJvT3V0cHV0OiBNYXRoLnJvdW5kKHMuaHlkcm9PdXRwdXQpLFxuICAgICAgICAgIGZpc2hIZWFsdGg6IE1hdGgucm91bmQocy5maXNoSGVhbHRoKSxcbiAgICAgICAgICBjb21taXNzaW9uQ3A6IE1hdGgucm91bmQocy5jb21taXNzaW9uQ3ApLFxuICAgICAgICAgIGFjdGl2ZUNyaXNpczogcy5hY3RpdmVDcmlzaXMgPyBzLmFjdGl2ZUNyaXNpcy5pZCA6IG51bGwsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnRpY2soZHQsIHRydWUpO1xuICAgICAgfVxuICAgICAgdWkucmVuZGVyKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBzaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnQoKTogdm9pZCB7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKCk7XG4gICAgfSxcbiAgICBzdGVwU2Vhc29uKCk6IHZvaWQge1xuICAgICAgc2ltLnN0ZXBUb05leHRTZWFzb24oKTtcbiAgICB9LFxuICAgIHNldFZhcmRhbmlhUmVsZWFzZSh2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgICBzaW0uc2V0VmFyZGFuaWFSZWxlYXNlKHZhbHVlKTtcbiAgICB9LFxuICAgIHNldEthZWxvclJlbGVhc2UodmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgICAgc2ltLnNldEthZWxvclJlbGVhc2UodmFsdWUpO1xuICAgIH0sXG4gICAgdHJpZ2dlclRlc3RDcmlzaXMoKTogdm9pZCB7XG4gICAgICBzaW0udHJpZ2dlclRlc3RDcmlzaXMoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3dhdGVyc2hlZC5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgZ2F0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfZ2F0ZS53YXYnLFxuICBmbHVzaDogJ2Fzc2V0cy9hdWRpby9zZnhfZmx1c2gud2F2JyxcbiAgZGlwbG9tYWN5OiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXBsb21hY3kud2F2JyxcbiAgY3Jpc2lzOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmlzaXMud2F2JyxcbiAgc2Vhc29uOiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWFzb24ud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxuICBkZWZlYXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2RlZmVhdC53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEJhc2luQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjYyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzaWx0X3NvdmVyZWlnbnR5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNjUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGRlY29kZSBmYWlsdXJlcyBzaG91bGQgbmV2ZXIgYmxvY2sgZ2FtZXBsYXkuXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHBsYXlHYXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdnYXRlJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNiwgbWluR2FwTXM6IDE0MCB9KTtcbiAgfVxuXG4gIHBsYXlGbHVzaCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZmx1c2gnLCB7IHZvbHVtZTogMC42Miwgaml0dGVyOiAwLjA0LCBtaW5HYXBNczogMTgwIH0pO1xuICB9XG5cbiAgcGxheURpcGxvbWFjeSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZGlwbG9tYWN5JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gIH1cblxuICBwbGF5Q3Jpc2lzKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjcmlzaXMnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHBsYXlTZWFzb24oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NlYXNvbicsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICB9XG5cbiAgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHBsYXlEZWZlYXQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2RlZmVhdCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHR5cGUge1xuICBDcmlzaXNFdmVudCxcbiAgRGlwbG9tYWN5QWN0aW9uVHlwZSxcbiAgTmF0aW9uSWQsXG4gIFNpbXVsYXRpb25TdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgc3RhdGVDaGFuZ2VkOiAoc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSkgPT4gdm9pZDtcbiAgYmFubmVyOiAodGV4dDogc3RyaW5nKSA9PiB2b2lkO1xuICBzZWFzb25DaGFuZ2VkOiAoeWVhcjogbnVtYmVyLCBzZWFzb246ICd3ZXQnIHwgJ2RyeScpID0+IHZvaWQ7XG4gIGNyaXNpc1RyaWdnZXJlZDogKGNyaXNpczogQ3Jpc2lzRXZlbnQpID0+IHZvaWQ7XG4gIGRpcGxvbWFjeVVzZWQ6IChhY3Rpb246IERpcGxvbWFjeUFjdGlvblR5cGUsIG5hdGlvbjogTmF0aW9uSWQpID0+IHZvaWQ7XG4gIGdhbWVPdmVyOiAodmljdG9yeTogYm9vbGVhbiwgc3RhdGU6IFNpbXVsYXRpb25TdGF0ZSkgPT4gdm9pZDtcbn1cblxuY29uc3QgU0VBU09OX0RVUkFUSU9OX1NFQyA9IDE4O1xuY29uc3QgVE9UQUxfU0VBU09OUyA9IDEwOyAvLyA1IHllYXJzICogMiBzZWFzb25zXG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbG86IG51bWJlciwgaGk6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIHYpKTtcbn1cblxuZXhwb3J0IGNsYXNzIEJhc2luU2ltdWxhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlcjxTaW1FdmVudHM+IHtcbiAgcHVibGljIHN0YXRlOiBTaW11bGF0aW9uU3RhdGU7XG4gIHByaXZhdGUgZW1pdEFjY3VtID0gMDtcblxuICBjb25zdHJ1Y3Rvcihpbml0aWFsSGlnaFNjb3JlID0gMCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKGluaXRpYWxIaWdoU2NvcmUpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZUluaXRpYWxTdGF0ZShoaWdoU2NvcmUgPSAwKTogU2ltdWxhdGlvblN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgcGF1c2VkOiBmYWxzZSxcbiAgICAgIHNwZWVkTXVsdGlwbGllcjogMSxcbiAgICAgIHllYXI6IDEsXG4gICAgICBzZWFzb246ICd3ZXQnLFxuICAgICAgc2Vhc29uSW5kZXg6IDAsXG4gICAgICBzZWFzb25Qcm9ncmVzczogMCxcbiAgICAgIHNlYXNvbkR1cmF0aW9uU2VjOiBTRUFTT05fRFVSQVRJT05fU0VDLFxuXG4gICAgICBkcm91Z2h0RmFjdG9yOiAxLjAsXG4gICAgICBuYXR1cmFsSW5mbG93OiA5MixcbiAgICAgIHJlc2Vydm9pckxldmVsOiA2OCxcbiAgICAgIGh5ZHJvT3V0cHV0OiA3NCxcbiAgICAgIG1pZHN0cmVhbUZsb3c6IDY2LFxuICAgICAgZGVsdGFGbG93OiA2NCxcbiAgICAgIHNpbHREZWxpdmVyeTogNTYsXG4gICAgICBzYWxpbml0eTogNS44LFxuICAgICAgcmljZVlpZWxkOiA3OCxcbiAgICAgIGZpc2hIZWFsdGg6IDc2LFxuXG4gICAgICBuYXRpb25zOiB7XG4gICAgICAgIHZhcmRhbmlhOiB7IGlkOiAndmFyZGFuaWEnLCBuYW1lOiAnVmFyZGFuaWEnLCB0cnVzdDogNzUsIGluY2VudGl2ZUJ1ZmZUaW1lcjogMCwgc2FuY3Rpb25UaW1lcjogMCB9LFxuICAgICAgICBrYWVsb3I6IHsgaWQ6ICdrYWVsb3InLCBuYW1lOiAnS2FlbG9yJywgdHJ1c3Q6IDc4LCBpbmNlbnRpdmVCdWZmVGltZXI6IDAsIHNhbmN0aW9uVGltZXI6IDAgfSxcbiAgICAgICAgc2FtYXJyYTogeyBpZDogJ3NhbWFycmEnLCBuYW1lOiAnU2FtYXJyYScsIHRydXN0OiA3NCwgaW5jZW50aXZlQnVmZlRpbWVyOiAwLCBzYW5jdGlvblRpbWVyOiAwIH0sXG4gICAgICB9LFxuICAgICAgdHJlYXR5U3RhYmlsaXR5OiA3NixcbiAgICAgIGNvbW1pc3Npb25DcDogNDUsXG4gICAgICBzZWxlY3RlZFRhcmdldDogJ3ZhcmRhbmlhJyxcbiAgICAgIGFjdGl2ZUNyaXNpczogbnVsbCxcbiAgICAgIGNyaXNlc1Jlc29sdmVkOiAwLFxuICAgICAgY3Jpc2lzQ29vbGRvd25TZWM6IDEyLFxuICAgICAgY3JpdGljYWxEZWx0YVRpbWVyOiAwLFxuICAgICAgY3JpdGljYWxUcnVzdFRpbWVyOiAwLFxuXG4gICAgICBjb250cm9sczoge1xuICAgICAgICB2YXJkYW5pYVJlbGVhc2U6IDAuNTUsXG4gICAgICAgIHZhcmRhbmlhU2lsdEdhdGU6IGZhbHNlLFxuICAgICAgICB2YXJkYW5pYUZpc2hMYWRkZXI6IHRydWUsXG4gICAgICAgIGthZWxvclJlbGVhc2U6IDAuNjAsXG4gICAgICAgIGthZWxvclNpbHRHYXRlOiBmYWxzZSxcbiAgICAgICAga2FlbG9yRmlzaExhZGRlcjogdHJ1ZSxcbiAgICAgIH0sXG5cbiAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgZW5kUmVhc29uOiAnJyxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgaGlnaFNjb3JlLFxuICAgICAgbGFzdEJhbm5lcjogJ1llYXIgMSBXZXQgTW9uc29vbiBiZWdpbnMuIE9wZW4gc2lsdCBnYXRlcyB0byBub3VyaXNoIHRoZSBTYW1hcnJhIERlbHRhLicsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgYmVzdCA9IHRoaXMuc3RhdGUuaGlnaFNjb3JlO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZShiZXN0KTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgIHRoaXMuZW1pdEJhbm5lcih0aGlzLnN0YXRlLmxhc3RCYW5uZXIpO1xuICB9XG5cbiAgcHVibGljIHNldEhpZ2hTY29yZShzY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzY29yZSkgJiYgc2NvcmUgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSBNYXRoLnJvdW5kKHNjb3JlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUucGF1c2VkID0gcGF1c2VkO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlUGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5hY3RpdmVDcmlzaXMpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9ICF0aGlzLnN0YXRlLnBhdXNlZDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVNwZWVkKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc3BlZWRNdWx0aXBsaWVyID0gdGhpcy5zdGF0ZS5zcGVlZE11bHRpcGxpZXIgPT09IDEgPyAyIDogMTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRhcmdldChuYXRpb246IE5hdGlvbklkKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFRhcmdldCA9IG5hdGlvbjtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFZhcmRhbmlhUmVsZWFzZSh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFSZWxlYXNlID0gY2xhbXAodmFsLCAwLjE1LCAxLjApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0S2FlbG9yUmVsZWFzZSh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY29udHJvbHMua2FlbG9yUmVsZWFzZSA9IGNsYW1wKHZhbCwgMC4yLCAxLjApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlVmFyZGFuaWFTaWx0R2F0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLnZhcmRhbmlhU2lsdEdhdGUgPSAhdGhpcy5zdGF0ZS5jb250cm9scy52YXJkYW5pYVNpbHRHYXRlO1xuICAgIHRoaXMuZW1pdEJhbm5lcihcbiAgICAgIHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFTaWx0R2F0ZVxuICAgICAgICA/ICdWYXJkYW5pYSBzZWRpbWVudC1mbHVzaGluZyBnYXRlcyBvcGVuZWQ6IGdvbGRlbiBzaWx0IHN1cmdlcyBkb3duc3RyZWFtLidcbiAgICAgICAgOiAnVmFyZGFuaWEgc2VkaW1lbnQgZ2F0ZXMgY2xvc2VkOiBwcmlvcml0aXppbmcgdHVyYmluZSBlZmZpY2llbmN5LidcbiAgICApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlVmFyZGFuaWFGaXNoTGFkZGVyKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFGaXNoTGFkZGVyID0gIXRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFGaXNoTGFkZGVyO1xuICAgIHRoaXMuZW1pdEJhbm5lcihcbiAgICAgIHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFGaXNoTGFkZGVyXG4gICAgICAgID8gJ1ZhcmRhbmlhIGhpZ2hsYW5kIGZpc2gtcGFzc2FnZSBsYWRkZXIgYWN0aXZhdGVkLidcbiAgICAgICAgOiAnVmFyZGFuaWEgZmlzaCBsYWRkZXIgYnlwYXNzZWQ6IG1pZ3JhdG9yeSBzdG9ja3Mgd2lsbCBkZWNsaW5lLidcbiAgICApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlS2FlbG9yU2lsdEdhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JTaWx0R2F0ZSA9ICF0aGlzLnN0YXRlLmNvbnRyb2xzLmthZWxvclNpbHRHYXRlO1xuICAgIHRoaXMuZW1pdEJhbm5lcihcbiAgICAgIHRoaXMuc3RhdGUuY29udHJvbHMua2FlbG9yU2lsdEdhdGVcbiAgICAgICAgPyAnS2FlbG9yIGJhcnJhZ2Ugc2lsdC1mbHVzaGluZyBzbHVpY2VzIG9wZW5lZCB0b3dhcmQgdGhlIFNhbWFycmEgRGVsdGEuJ1xuICAgICAgICA6ICdLYWVsb3IgYmFycmFnZSBzaWx0IHNsdWljZXMgY2xvc2VkLidcbiAgICApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlS2FlbG9yRmlzaExhZGRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLmthZWxvckZpc2hMYWRkZXIgPSAhdGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JGaXNoTGFkZGVyO1xuICAgIHRoaXMuZW1pdEJhbm5lcihcbiAgICAgIHRoaXMuc3RhdGUuY29udHJvbHMua2FlbG9yRmlzaExhZGRlclxuICAgICAgICA/ICdLYWVsb3IgdmFsbGV5IGZpc2gtcGFzc2FnZSBsYWRkZXIgb3BlbiBmb3Igc3Bhd25pbmcgbWlncmF0aW9uLidcbiAgICAgICAgOiAnS2FlbG9yIGZpc2gtcGFzc2FnZSBsYWRkZXIgY2xvc2VkLidcbiAgICApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgZGVwbG95RGlwbG9tYWN5KGFjdGlvbjogRGlwbG9tYWN5QWN0aW9uVHlwZSwgdGFyZ2V0PzogTmF0aW9uSWQpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLmFjdGl2ZUNyaXNpcykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG5hdGlvbklkID0gdGFyZ2V0ID8/IHRoaXMuc3RhdGUuc2VsZWN0ZWRUYXJnZXQ7XG4gICAgY29uc3QgbmF0aW9uID0gdGhpcy5zdGF0ZS5uYXRpb25zW25hdGlvbklkXTtcbiAgICBjb25zdCBjb3N0czogUmVjb3JkPERpcGxvbWFjeUFjdGlvblR5cGUsIG51bWJlcj4gPSB7XG4gICAgICBpbmNlbnRpdmU6IDIwLFxuICAgICAgc2FuY3Rpb246IDE1LFxuICAgICAgbWVkaWF0ZTogMjUsXG4gICAgfTtcbiAgICBjb25zdCBjb3N0ID0gY29zdHNbYWN0aW9uXTtcbiAgICBpZiAodGhpcy5zdGF0ZS5jb21taXNzaW9uQ3AgPCBjb3N0KSB7XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoYE5lZWQgJHtjb3N0fSBDb21taXNzaW9uIENQIGZvciB0aGlzIGRpcGxvbWF0aWMgbWVhc3VyZS5gKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLmNvbW1pc3Npb25DcCAtPSBjb3N0O1xuXG4gICAgaWYgKGFjdGlvbiA9PT0gJ2luY2VudGl2ZScpIHtcbiAgICAgIG5hdGlvbi50cnVzdCA9IGNsYW1wKG5hdGlvbi50cnVzdCArIDE2LCAwLCAxMDApO1xuICAgICAgbmF0aW9uLmluY2VudGl2ZUJ1ZmZUaW1lciA9IDE4O1xuICAgICAgdGhpcy5lbWl0QmFubmVyKGBFY29ub21pYyBJbmNlbnRpdmVzIGdyYW50ZWQgdG8gJHtuYXRpb24ubmFtZX06ICsxNiBUcnVzdCBhbmQgcmV2ZW51ZSByZWxpZWYuYCk7XG4gICAgfSBlbHNlIGlmIChhY3Rpb24gPT09ICdzYW5jdGlvbicpIHtcbiAgICAgIG5hdGlvbi50cnVzdCA9IGNsYW1wKG5hdGlvbi50cnVzdCAtIDgsIDAsIDEwMCk7XG4gICAgICBuYXRpb24uc2FuY3Rpb25UaW1lciA9IDIwO1xuICAgICAgLy8gU2FuY3Rpb25zIHByZXNzdXJlIHVwc3RyZWFtL21pZHN0cmVhbSBpbnRvIGNvbXBsaWFuY2UsIHJlYXNzdXJpbmcgZG93bnN0cmVhbSBuZWlnaGJvcnNcbiAgICAgIGlmIChuYXRpb25JZCA9PT0gJ3ZhcmRhbmlhJykge1xuICAgICAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSA9IE1hdGgubWF4KHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFSZWxlYXNlLCAwLjY1KTtcbiAgICAgICAgdGhpcy5zdGF0ZS5uYXRpb25zLmthZWxvci50cnVzdCA9IGNsYW1wKHRoaXMuc3RhdGUubmF0aW9ucy5rYWVsb3IudHJ1c3QgKyA3LCAwLCAxMDApO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMuc2FtYXJyYS50cnVzdCA9IGNsYW1wKHRoaXMuc3RhdGUubmF0aW9ucy5zYW1hcnJhLnRydXN0ICsgMTAsIDAsIDEwMCk7XG4gICAgICAgIHRoaXMuZW1pdEJhbm5lcignU2FuY3Rpb25zIGVuZm9yY2VkIG9uIFZhcmRhbmlhOiBlbWVyZ2VuY3kgZmxvdyByZWxlYXNlIG1hbmRhdGVkLicpO1xuICAgICAgfSBlbHNlIGlmIChuYXRpb25JZCA9PT0gJ2thZWxvcicpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JSZWxlYXNlID0gTWF0aC5tYXgodGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JSZWxlYXNlLCAwLjcpO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMuc2FtYXJyYS50cnVzdCA9IGNsYW1wKHRoaXMuc3RhdGUubmF0aW9ucy5zYW1hcnJhLnRydXN0ICsgMTAsIDAsIDEwMCk7XG4gICAgICAgIHRoaXMuZW1pdEJhbm5lcignU2FuY3Rpb25zIGVuZm9yY2VkIG9uIEthZWxvcjogYmFycmFnZSB0aHJvdWdocHV0IGJvb3N0ZWQgZm9yIFNhbWFycmEuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgPSBjbGFtcCh0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgKyA4LCAwLCAxMDApO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMua2FlbG9yLnRydXN0ID0gY2xhbXAodGhpcy5zdGF0ZS5uYXRpb25zLmthZWxvci50cnVzdCArIDYsIDAsIDEwMCk7XG4gICAgICAgIHRoaXMuZW1pdEJhbm5lcignVHJhZGUgdGFyaWZmcyBwcmVzc3VyZWQgU2FtYXJyYSBpbnRvIGFjY2VwdGluZyBkcnktc2Vhc29uIHF1b3Rhcy4nKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRXhwZXJ0IE1lZGlhdGlvbiBUZWFtXG4gICAgICBmb3IgKGNvbnN0IG4gb2YgT2JqZWN0LnZhbHVlcyh0aGlzLnN0YXRlLm5hdGlvbnMpKSB7XG4gICAgICAgIG4udHJ1c3QgPSBjbGFtcChuLnRydXN0ICsgOCwgMCwgMTAwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhdGUudHJlYXR5U3RhYmlsaXR5ID0gY2xhbXAodGhpcy5zdGF0ZS50cmVhdHlTdGFiaWxpdHkgKyAxMCwgMCwgMTAwKTtcbiAgICAgIHRoaXMuc3RhdGUuY3Jpc2lzQ29vbGRvd25TZWMgPSBNYXRoLm1heCh0aGlzLnN0YXRlLmNyaXNpc0Nvb2xkb3duU2VjLCAxNik7XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoJ0V4cGVydCBNZWRpYXRpb24gVGVhbSBkZXBsb3llZDogYmFzaW4td2lkZSB0cnVzdCBhbmQgdHJlYXR5IHN0YWJpbGl0eSByZXN0b3JlZC4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZVRyZWF0eVN0YWJpbGl0eSgpO1xuICAgIHRoaXMuZW1pdCgnZGlwbG9tYWN5VXNlZCcsIGFjdGlvbiwgbmF0aW9uSWQpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVzb2x2ZUNyaXNpcyhjaG9pY2VJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgY3Jpc2lzID0gdGhpcy5zdGF0ZS5hY3RpdmVDcmlzaXM7XG4gICAgaWYgKCFjcmlzaXMpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjaG9pY2UgPSBjcmlzaXMuY2hvaWNlcy5maW5kKChjKSA9PiBjLmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFjaG9pY2UpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGF0ZS5jb21taXNzaW9uQ3AgPCBjaG9pY2UuY29zdENwKSB7XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoYEluc3VmZmljaWVudCBDUCAoJHtjaG9pY2UuY29zdENwfSBDUCByZXF1aXJlZCkuYCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5jb21taXNzaW9uQ3AgLT0gY2hvaWNlLmNvc3RDcDtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnN0YXRlLm5hdGlvbnNbY3Jpc2lzLm5hdGlvbl07XG5cbiAgICBpZiAoY2hvaWNlLmFjdGlvblR5cGUgPT09ICdpbmNlbnRpdmUnKSB7XG4gICAgICB0YXJnZXQudHJ1c3QgPSBjbGFtcCh0YXJnZXQudHJ1c3QgKyAxOCwgMCwgMTAwKTtcbiAgICAgIHRhcmdldC5pbmNlbnRpdmVCdWZmVGltZXIgPSAyMjtcbiAgICAgIGlmIChjcmlzaXMuaWQgPT09ICdzYWx0d2F0ZXJfY3Jpc2lzJykge1xuICAgICAgICB0aGlzLnN0YXRlLnNhbGluaXR5ID0gY2xhbXAodGhpcy5zdGF0ZS5zYWxpbml0eSAtIDQuNSwgMCwgNDApO1xuICAgICAgICB0aGlzLnN0YXRlLnJpY2VZaWVsZCA9IGNsYW1wKHRoaXMuc3RhdGUucmljZVlpZWxkICsgMTAsIDAsIDEwMCk7XG4gICAgICB9IGVsc2UgaWYgKGNyaXNpcy5pZCA9PT0gJ2h5ZHJvX3Byb3Rlc3QnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuaHlkcm9PdXRwdXQgPSBjbGFtcCh0aGlzLnN0YXRlLmh5ZHJvT3V0cHV0ICsgMTIsIDAsIDEwMCk7XG4gICAgICB9IGVsc2UgaWYgKGNyaXNpcy5pZCA9PT0gJ2Zpc2hlcnlfY29sbGFwc2UnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuZmlzaEhlYWx0aCA9IGNsYW1wKHRoaXMuc3RhdGUuZmlzaEhlYWx0aCArIDE0LCAwLCAxMDApO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0QmFubmVyKGBDcmlzaXMgcmVzb2x2ZWQgdmlhIEVjb25vbWljIEluY2VudGl2ZXMgZm9yICR7dGFyZ2V0Lm5hbWV9LmApO1xuICAgIH0gZWxzZSBpZiAoY2hvaWNlLmFjdGlvblR5cGUgPT09ICdzYW5jdGlvbicpIHtcbiAgICAgIHRhcmdldC50cnVzdCA9IGNsYW1wKHRhcmdldC50cnVzdCAtIDYsIDAsIDEwMCk7XG4gICAgICBpZiAoY3Jpc2lzLm5hdGlvbiA9PT0gJ3ZhcmRhbmlhJykge1xuICAgICAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSA9IE1hdGgubWF4KHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFSZWxlYXNlLCAwLjcpO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMuc2FtYXJyYS50cnVzdCA9IGNsYW1wKHRoaXMuc3RhdGUubmF0aW9ucy5zYW1hcnJhLnRydXN0ICsgMTAsIDAsIDEwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSA9IE1hdGgubWF4KHRoaXMuc3RhdGUuY29udHJvbHMudmFyZGFuaWFSZWxlYXNlLCAwLjY1KTtcbiAgICAgICAgdGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JSZWxlYXNlID0gTWF0aC5tYXgodGhpcy5zdGF0ZS5jb250cm9scy5rYWVsb3JSZWxlYXNlLCAwLjcpO1xuICAgICAgICB0aGlzLnN0YXRlLnNhbGluaXR5ID0gY2xhbXAodGhpcy5zdGF0ZS5zYWxpbml0eSAtIDUsIDAsIDQwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdEJhbm5lcihgQ3Jpc2lzIGNvbnRhaW5lZCB0aHJvdWdoIEludGVybmF0aW9uYWwgU2FuY3Rpb25zIGFuZCBmb3JjZWQgY29tcGxpYW5jZS5gKTtcbiAgICB9IGVsc2UgaWYgKGNob2ljZS5hY3Rpb25UeXBlID09PSAnbWVkaWF0ZScpIHtcbiAgICAgIGZvciAoY29uc3QgbiBvZiBPYmplY3QudmFsdWVzKHRoaXMuc3RhdGUubmF0aW9ucykpIHtcbiAgICAgICAgbi50cnVzdCA9IGNsYW1wKG4udHJ1c3QgKyA5LCAwLCAxMDApO1xuICAgICAgfVxuICAgICAgdGhpcy5zdGF0ZS5zYWxpbml0eSA9IGNsYW1wKHRoaXMuc3RhdGUuc2FsaW5pdHkgLSAzLjUsIDAsIDQwKTtcbiAgICAgIHRoaXMuc3RhdGUuZmlzaEhlYWx0aCA9IGNsYW1wKHRoaXMuc3RhdGUuZmlzaEhlYWx0aCArIDgsIDAsIDEwMCk7XG4gICAgICB0aGlzLnN0YXRlLnJpY2VZaWVsZCA9IGNsYW1wKHRoaXMuc3RhdGUucmljZVlpZWxkICsgNywgMCwgMTAwKTtcbiAgICAgIHRoaXMuZW1pdEJhbm5lcihgRXhwZXJ0IE1lZGlhdGlvbiBUZWFtIGJyb2tlcmVkIGFuIGVtZXJnZW5jeSBhY2NvcmQgYWNyb3NzIGFsbCB0aHJlZSBjYXBpdGFscy5gKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRnJlZSBlbWVyZ2VuY3kgY29tcHJvbWlzZSAoYWx3YXlzIGF2YWlsYWJsZSBzbyBwbGF5ZXIgaXMgbmV2ZXIgc29mdC1sb2NrZWQpXG4gICAgICBpZiAoY3Jpc2lzLmlkID09PSAnc2FsdHdhdGVyX2NyaXNpcycpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5jb250cm9scy52YXJkYW5pYVJlbGVhc2UgPSAwLjg7XG4gICAgICAgIHRoaXMuc3RhdGUuY29udHJvbHMua2FlbG9yUmVsZWFzZSA9IDAuODU7XG4gICAgICAgIHRoaXMuc3RhdGUubmF0aW9ucy52YXJkYW5pYS50cnVzdCA9IGNsYW1wKHRoaXMuc3RhdGUubmF0aW9ucy52YXJkYW5pYS50cnVzdCAtIDEwLCAwLCAxMDApO1xuICAgICAgICB0aGlzLnN0YXRlLnNhbGluaXR5ID0gY2xhbXAodGhpcy5zdGF0ZS5zYWxpbml0eSAtIDQuMCwgMCwgNDApO1xuICAgICAgfSBlbHNlIGlmIChjcmlzaXMuaWQgPT09ICdoeWRyb19wcm90ZXN0Jykge1xuICAgICAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSA9IDAuMztcbiAgICAgICAgdGhpcy5zdGF0ZS5uYXRpb25zLnNhbWFycmEudHJ1c3QgPSBjbGFtcCh0aGlzLnN0YXRlLm5hdGlvbnMuc2FtYXJyYS50cnVzdCAtIDEwLCAwLCAxMDApO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgPSBjbGFtcCh0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgKyA4LCAwLCAxMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5jb250cm9scy52YXJkYW5pYUZpc2hMYWRkZXIgPSB0cnVlO1xuICAgICAgICB0aGlzLnN0YXRlLmNvbnRyb2xzLmthZWxvckZpc2hMYWRkZXIgPSB0cnVlO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgPSBjbGFtcCh0aGlzLnN0YXRlLm5hdGlvbnMudmFyZGFuaWEudHJ1c3QgLSA2LCAwLCAxMDApO1xuICAgICAgICB0aGlzLnN0YXRlLm5hdGlvbnMua2FlbG9yLnRydXN0ID0gY2xhbXAodGhpcy5zdGF0ZS5uYXRpb25zLmthZWxvci50cnVzdCArIDYsIDAsIDEwMCk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoYEVtZXJnZW5jeSBHYXRlIE92ZXJyaWRlIGVuYWN0ZWQgdG8gYXZlcnQgaW1tZWRpYXRlIGNvbGxhcHNlLmApO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUuYWN0aXZlQ3Jpc2lzID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLmNyaXNlc1Jlc29sdmVkICs9IDE7XG4gICAgdGhpcy5zdGF0ZS5jcmlzaXNDb29sZG93blNlYyA9IDE4O1xuICAgIHRoaXMucmVjb21wdXRlVHJlYXR5U3RhYmlsaXR5KCk7XG4gICAgdGhpcy5lbWl0KCdkaXBsb21hY3lVc2VkJywgY2hvaWNlLmFjdGlvblR5cGUgPT09ICdvdmVycmlkZScgPyAnc2FuY3Rpb24nIDogY2hvaWNlLmFjdGlvblR5cGUsIGNyaXNpcy5uYXRpb24pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc3RlcFRvTmV4dFNlYXNvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLmFjdGl2ZUNyaXNpcykgcmV0dXJuO1xuICAgIGNvbnN0IHJlbWFpbmluZyA9ICgxIC0gdGhpcy5zdGF0ZS5zZWFzb25Qcm9ncmVzcykgKiB0aGlzLnN0YXRlLnNlYXNvbkR1cmF0aW9uU2VjO1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHJlbWFpbmluZyAvIDAuMjUpKTtcbiAgICBjb25zdCBkdCA9IHJlbWFpbmluZyAvIHN0ZXBzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5hY3RpdmVDcmlzaXMpIGJyZWFrO1xuICAgICAgdGhpcy50aWNrKGR0LCB0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyVGVzdENyaXNpcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLmFjdGl2ZUNyaXNpcykgcmV0dXJuO1xuICAgIHRoaXMuc3Bhd25DcmlzaXMoJ3NhbHR3YXRlcl9jcmlzaXMnKTtcbiAgfVxuXG4gIHB1YmxpYyB0aWNrKHJhd0R0OiBudW1iZXIsIGlnbm9yZVNwZWVkID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAocy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzLnBhdXNlZCB8fCBzLmFjdGl2ZUNyaXNpcykgcmV0dXJuO1xuXG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihyYXdEdCwgMC4yNSkgKiAoaWdub3JlU3BlZWQgPyAxIDogcy5zcGVlZE11bHRpcGxpZXIpO1xuICAgIGlmIChkdCA8PSAwKSByZXR1cm47XG5cbiAgICAvLyAxLiBBZHZhbmNlIHNlYXNvbmFsIGNsb2NrXG4gICAgcy5zZWFzb25Qcm9ncmVzcyArPSBkdCAvIHMuc2Vhc29uRHVyYXRpb25TZWM7XG4gICAgaWYgKHMuc2Vhc29uUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgcy5zZWFzb25Qcm9ncmVzcyAtPSAxO1xuICAgICAgdGhpcy5hZHZhbmNlU2Vhc29uKCk7XG4gICAgICBpZiAocy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIEh5ZHJvbG9neSAmIFR1cmJpbmUgUGh5c2ljc1xuICAgIGNvbnN0IGJhc2VJbmZsb3cgPSBzLnNlYXNvbiA9PT0gJ3dldCcgPyA5NSA6IDQwO1xuICAgIHMubmF0dXJhbEluZmxvdyA9IGJhc2VJbmZsb3cgKiBzLmRyb3VnaHRGYWN0b3I7XG5cbiAgICBjb25zdCB2UmVsID0gcy5jb250cm9scy52YXJkYW5pYVJlbGVhc2U7XG4gICAgY29uc3Qga1JlbCA9IHMuY29udHJvbHMua2FlbG9yUmVsZWFzZTtcblxuICAgIC8vIFJlc2Vydm9pciBmaWxscyB3aGVuIGluZmxvdyBleGNlZWRzIHJlbGVhc2UsIGRyYWlucyB3aGVuIHJlbGVhc2UgZXhjZWVkcyBpbmZsb3dcbiAgICBjb25zdCB2T3V0Zmxvd1ZvbHVtZSA9IHMubmF0dXJhbEluZmxvdyAqICgwLjI4ICsgMC45MiAqIHZSZWwpO1xuICAgIGNvbnN0IHJlc2Vydm9pckRlbHRhID0gKHMubmF0dXJhbEluZmxvdyAtIHZPdXRmbG93Vm9sdW1lKSAqIDAuMTg7XG4gICAgcy5yZXNlcnZvaXJMZXZlbCA9IGNsYW1wKHMucmVzZXJ2b2lyTGV2ZWwgKyByZXNlcnZvaXJEZWx0YSAqIGR0LCAxMCwgMTAwKTtcblxuICAgIC8vIEh5ZHJvIHBvd2VyOiBiZW5lZml0cyBmcm9tIGhpZ2ggcmVzZXJ2b2lyIGhlYWQgKyBtb2RlcmF0ZS9ob2FyZGVkIHR1cmJpbmUgZmxvdywgc2xpZ2h0IGRpcCBpZiBzaWx0IGdhdGUgb3IgZmlzaCBsYWRkZXIgb3BlblxuICAgIGNvbnN0IGhlYWRGYWN0b3IgPSAwLjU1ICsgMC41NSAqIChzLnJlc2Vydm9pckxldmVsIC8gMTAwKTtcbiAgICBjb25zdCBob2FyZEJvbnVzID0gKDEuMTIgLSB2UmVsICogMC41NSkgKiA3ODtcbiAgICBjb25zdCBzaWx0UGVuYWx0eSA9IHMuY29udHJvbHMudmFyZGFuaWFTaWx0R2F0ZSA/IDcgOiAwO1xuICAgIGNvbnN0IGZpc2hQZW5hbHR5ID0gcy5jb250cm9scy52YXJkYW5pYUZpc2hMYWRkZXIgPyAzIDogMDtcbiAgICBjb25zdCB0YXJnZXRIeWRybyA9IGNsYW1wKGhvYXJkQm9udXMgKiBoZWFkRmFjdG9yIC0gc2lsdFBlbmFsdHkgLSBmaXNoUGVuYWx0eSwgMTUsIDEwMCk7XG4gICAgcy5oeWRyb091dHB1dCArPSAodGFyZ2V0SHlkcm8gLSBzLmh5ZHJvT3V0cHV0KSAqIE1hdGgubWluKDEsIGR0ICogMS40KTtcblxuICAgIC8vIE1pZHN0cmVhbSBWYWxsZXkgRmxvdyAoS2FlbG9yKVxuICAgIGNvbnN0IHRhcmdldE1pZEZsb3cgPSBjbGFtcCh2T3V0Zmxvd1ZvbHVtZSAqIChzLnJlc2Vydm9pckxldmVsIDwgMjAgPyAwLjY1IDogMS4wKSwgOCwgMTEwKTtcbiAgICBzLm1pZHN0cmVhbUZsb3cgKz0gKHRhcmdldE1pZEZsb3cgLSBzLm1pZHN0cmVhbUZsb3cpICogTWF0aC5taW4oMSwgZHQgKiAxLjQpO1xuXG4gICAgLy8gRG93bnN0cmVhbSBEZWx0YSBGbG93IChTYW1hcnJhKVxuICAgIGNvbnN0IHRhcmdldERlbHRhRmxvdyA9IGNsYW1wKHMubWlkc3RyZWFtRmxvdyAqICgwLjI1ICsgMC44MiAqIGtSZWwpLCA2LCAxMTApO1xuICAgIHMuZGVsdGFGbG93ICs9ICh0YXJnZXREZWx0YUZsb3cgLSBzLmRlbHRhRmxvdykgKiBNYXRoLm1pbigxLCBkdCAqIDEuMyk7XG5cbiAgICAvLyAzLiBTaWx0IERlbGl2ZXJ5IChtb3N0IGFidW5kYW50IGR1cmluZyB3ZXQgbW9uc29vbiB3aGVuIGZsdXNoaW5nIGdhdGVzIGFyZSBvcGVuKVxuICAgIGNvbnN0IHdldFNpbHRNdWx0aXBsaWVyID0gcy5zZWFzb24gPT09ICd3ZXQnID8gMS4yNSA6IDAuNjU7XG4gICAgY29uc3QgZ2F0ZUJvbnVzID1cbiAgICAgIChzLmNvbnRyb2xzLnZhcmRhbmlhU2lsdEdhdGUgPyAzNCA6IDgpICtcbiAgICAgIChzLmNvbnRyb2xzLmthZWxvclNpbHRHYXRlID8gMzYgOiAxMCk7XG4gICAgY29uc3QgdGFyZ2V0U2lsdCA9IGNsYW1wKChnYXRlQm9udXMgKiB3ZXRTaWx0TXVsdGlwbGllcikgKiAoMC40NSArIDAuNjUgKiAocy5kZWx0YUZsb3cgLyA3MCkpLCA1LCAxMDApO1xuICAgIHMuc2lsdERlbGl2ZXJ5ICs9ICh0YXJnZXRTaWx0IC0gcy5zaWx0RGVsaXZlcnkpICogTWF0aC5taW4oMSwgZHQgKiAwLjkpO1xuXG4gICAgLy8gNC4gU2FsdHdhdGVyIEludHJ1c2lvbiAocHB0KTogRHJ5IHNlYXNvbiArIGxvdyBkZWx0YSBmbG93IHB1bGxzIG9jZWFuIHNhbGluaXR5IGlubGFuZCFcbiAgICBjb25zdCB0aWRhbFByZXNzdXJlID0gcy5zZWFzb24gPT09ICdkcnknID8gMjggOiAxMTtcbiAgICBjb25zdCBmcmVzaFB1c2ggPSBzLmRlbHRhRmxvdyAqIDAuNDQ7XG4gICAgY29uc3QgdGFyZ2V0U2FsaW5pdHkgPSBjbGFtcCh0aWRhbFByZXNzdXJlIC0gZnJlc2hQdXNoICsgNi41LCAxLjUsIDM4KTtcbiAgICBzLnNhbGluaXR5ICs9ICh0YXJnZXRTYWxpbml0eSAtIHMuc2FsaW5pdHkpICogTWF0aC5taW4oMSwgZHQgKiAwLjcpO1xuXG4gICAgLy8gNS4gUmljZSBZaWVsZCAoMC4uMTAwJSk6IE5lZWRzIGxvdyBzYWxpbml0eSAoPDEyIHBwdCksIGdvb2Qgc2lsdCwgYW5kIHN0ZWFkeSB3YXRlclxuICAgIGNvbnN0IHNhbGluaXR5UGVuYWx0eSA9IHMuc2FsaW5pdHkgPiAxMiA/IChzLnNhbGluaXR5IC0gMTIpICogMy4xIDogMDtcbiAgICBjb25zdCBmbG9vZFBlbmFsdHkgPSBzLmRlbHRhRmxvdyA+IDk1ID8gKHMuZGVsdGFGbG93IC0gOTUpICogMS42IDogMDtcbiAgICBjb25zdCB3YXRlclNjb3JlID0gY2xhbXAocy5kZWx0YUZsb3cgKiAxLjE1LCAwLCA1OCk7XG4gICAgY29uc3Qgc2lsdFNjb3JlID0gcy5zaWx0RGVsaXZlcnkgKiAwLjQ4O1xuICAgIGNvbnN0IHRhcmdldFJpY2UgPSBjbGFtcCh3YXRlclNjb3JlICsgc2lsdFNjb3JlIC0gc2FsaW5pdHlQZW5hbHR5IC0gZmxvb2RQZW5hbHR5LCAwLCAxMDApO1xuICAgIHMucmljZVlpZWxkICs9ICh0YXJnZXRSaWNlIC0gcy5yaWNlWWllbGQpICogTWF0aC5taW4oMSwgZHQgKiAwLjQ1KTtcblxuICAgIC8vIDYuIE1pZ3JhdG9yeSBGaXNoIEhlYWx0aCAoMC4uMTAwJSlcbiAgICBjb25zdCBsYWRkZXJTY29yZSA9XG4gICAgICAocy5jb250cm9scy52YXJkYW5pYUZpc2hMYWRkZXIgPyAzOCA6IDYpICtcbiAgICAgIChzLmNvbnRyb2xzLmthZWxvckZpc2hMYWRkZXIgPyA0MiA6IDgpO1xuICAgIGNvbnN0IGZsb3dGaXNoU2NvcmUgPSBzLm1pZHN0cmVhbUZsb3cgPCAyNiA/IC0xOCA6IHMubWlkc3RyZWFtRmxvdyA+IDkyID8gLTggOiAxNDtcbiAgICBjb25zdCBzYWx0RmlzaFBlbmFsdHkgPSBzLnNhbGluaXR5ID4gMTggPyAocy5zYWxpbml0eSAtIDE4KSAqIDEuNCA6IDA7XG4gICAgY29uc3QgdGFyZ2V0RmlzaCA9IGNsYW1wKGxhZGRlclNjb3JlICsgZmxvd0Zpc2hTY29yZSAtIHNhbHRGaXNoUGVuYWx0eSwgNSwgMTAwKTtcbiAgICBzLmZpc2hIZWFsdGggKz0gKHRhcmdldEZpc2ggLSBzLmZpc2hIZWFsdGgpICogTWF0aC5taW4oMSwgZHQgKiAwLjQ1KTtcblxuICAgIC8vIDcuIE5hdGlvbiBUcnVzdCBEeW5hbWljc1xuICAgIGZvciAoY29uc3QgbiBvZiBPYmplY3QudmFsdWVzKHMubmF0aW9ucykpIHtcbiAgICAgIG4uaW5jZW50aXZlQnVmZlRpbWVyID0gTWF0aC5tYXgoMCwgbi5pbmNlbnRpdmVCdWZmVGltZXIgLSBkdCk7XG4gICAgICBuLnNhbmN0aW9uVGltZXIgPSBNYXRoLm1heCgwLCBuLnNhbmN0aW9uVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gVmFyZGFuaWEgY2FyZXMgYWJvdXQgSHlkcm8gT3V0cHV0ICg+PSA2MiBNVykgJiBSZXNlcnZvaXIgPj0gMzAlXG4gICAgY29uc3QgdkJ1ZmYgPSBzLm5hdGlvbnMudmFyZGFuaWEuaW5jZW50aXZlQnVmZlRpbWVyID4gMCA/IDEuNCA6IDA7XG4gICAgY29uc3Qgdkh5ZHJvRGVsdGEgPSAocy5oeWRyb091dHB1dCAtIDYwKSAqIDAuMDU1ICsgKHMucmVzZXJ2b2lyTGV2ZWwgPCAyOCA/IC0xLjQgOiAwLjE1KSArIHZCdWZmO1xuICAgIHMubmF0aW9ucy52YXJkYW5pYS50cnVzdCA9IGNsYW1wKHMubmF0aW9ucy52YXJkYW5pYS50cnVzdCArIHZIeWRyb0RlbHRhICogZHQsIDAsIDEwMCk7XG5cbiAgICAvLyBLYWVsb3IgY2FyZXMgYWJvdXQgYmFsYW5jZWQgbWlkc3RyZWFtIGZsb3cgKDM1Li44NSkgJiBmaXNoIGhlYWx0aCAoPj0gNTUpXG4gICAgY29uc3Qga0J1ZmYgPSBzLm5hdGlvbnMua2FlbG9yLmluY2VudGl2ZUJ1ZmZUaW1lciA+IDAgPyAxLjQgOiAwO1xuICAgIGNvbnN0IGtGbG93T2sgPSBzLm1pZHN0cmVhbUZsb3cgPj0gMzQgJiYgcy5taWRzdHJlYW1GbG93IDw9IDg4ID8gMC42IDogLTEuNTtcbiAgICBjb25zdCBrRmlzaERlbHRhID0gKHMuZmlzaEhlYWx0aCAtIDU1KSAqIDAuMDQ1O1xuICAgIHMubmF0aW9ucy5rYWVsb3IudHJ1c3QgPSBjbGFtcChzLm5hdGlvbnMua2FlbG9yLnRydXN0ICsgKGtGbG93T2sgKyBrRmlzaERlbHRhICsga0J1ZmYpICogZHQsIDAsIDEwMCk7XG5cbiAgICAvLyBTYW1hcnJhIGNhcmVzIGFib3V0IFJpY2UgWWllbGQgKD49IDU4JSkgJiBsb3cgU2FsaW5pdHkgKDwgMTMgcHB0KVxuICAgIGNvbnN0IHNCdWZmID0gcy5uYXRpb25zLnNhbWFycmEuaW5jZW50aXZlQnVmZlRpbWVyID4gMCA/IDEuNCA6IDA7XG4gICAgY29uc3Qgc1JpY2VEZWx0YSA9IChzLnJpY2VZaWVsZCAtIDU2KSAqIDAuMDU1O1xuICAgIGNvbnN0IHNTYWx0UGVuYWx0eSA9IHMuc2FsaW5pdHkgPiAxMyA/IC0ocy5zYWxpbml0eSAtIDEzKSAqIDAuMjIgOiAwLjQ1O1xuICAgIHMubmF0aW9ucy5zYW1hcnJhLnRydXN0ID0gY2xhbXAocy5uYXRpb25zLnNhbWFycmEudHJ1c3QgKyAoc1JpY2VEZWx0YSArIHNTYWx0UGVuYWx0eSArIHNCdWZmKSAqIGR0LCAwLCAxMDApO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVUcmVhdHlTdGFiaWxpdHkoKTtcblxuICAgIC8vIFVwZGF0ZSBsaXZlIHNjb3JlXG4gICAgcy5zY29yZSA9IHRoaXMuY29tcHV0ZUN1cnJlbnRTY29yZSgpO1xuXG4gICAgLy8gOC4gQ3Jpc2lzIFRyaWdnZXIgQ2hlY2tzXG4gICAgcy5jcmlzaXNDb29sZG93blNlYyA9IE1hdGgubWF4KDAsIHMuY3Jpc2lzQ29vbGRvd25TZWMgLSBkdCk7XG4gICAgaWYgKHMuY3Jpc2lzQ29vbGRvd25TZWMgPD0gMCkge1xuICAgICAgaWYgKHMuc2FsaW5pdHkgPj0gMTcuNSkge1xuICAgICAgICB0aGlzLnNwYXduQ3Jpc2lzKCdzYWx0d2F0ZXJfY3Jpc2lzJyk7XG4gICAgICB9IGVsc2UgaWYgKHMuaHlkcm9PdXRwdXQgPD0gNDQgJiYgcy5uYXRpb25zLnZhcmRhbmlhLnRydXN0IDwgNjIpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNyaXNpcygnaHlkcm9fcHJvdGVzdCcpO1xuICAgICAgfSBlbHNlIGlmIChzLmZpc2hIZWFsdGggPD0gMzgpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNyaXNpcygnZmlzaGVyeV9jb2xsYXBzZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDkuIEZhaWx1cmUgQ29uZGl0aW9uIENoZWNrcyAoc3VzdGFpbmVkIGNvbGxhcHNlKVxuICAgIGlmIChzLnNhbGluaXR5ID4gMjggJiYgcy5yaWNlWWllbGQgPCAxOCkge1xuICAgICAgcy5jcml0aWNhbERlbHRhVGltZXIgKz0gZHQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuY3JpdGljYWxEZWx0YVRpbWVyID0gTWF0aC5tYXgoMCwgcy5jcml0aWNhbERlbHRhVGltZXIgLSBkdCAqIDEuNSk7XG4gICAgfVxuXG4gICAgY29uc3QgbG93ZXN0VHJ1c3QgPSBNYXRoLm1pbihcbiAgICAgIHMubmF0aW9ucy52YXJkYW5pYS50cnVzdCxcbiAgICAgIHMubmF0aW9ucy5rYWVsb3IudHJ1c3QsXG4gICAgICBzLm5hdGlvbnMuc2FtYXJyYS50cnVzdFxuICAgICk7XG4gICAgaWYgKHMudHJlYXR5U3RhYmlsaXR5IDw9IDE0IHx8IGxvd2VzdFRydXN0IDw9IDUpIHtcbiAgICAgIHMuY3JpdGljYWxUcnVzdFRpbWVyICs9IGR0O1xuICAgIH0gZWxzZSB7XG4gICAgICBzLmNyaXRpY2FsVHJ1c3RUaW1lciA9IE1hdGgubWF4KDAsIHMuY3JpdGljYWxUcnVzdFRpbWVyIC0gZHQgKiAxLjUpO1xuICAgIH1cblxuICAgIGlmIChzLmNyaXRpY2FsRGVsdGFUaW1lciA+PSA2LjUpIHtcbiAgICAgIHRoaXMuZmluaXNoR2FtZShmYWxzZSwgJ1NhbHR3YXRlciBpbnRydXNpb24gcnVpbmVkIHRoZSBTYW1hcnJhIHJpY2UgcGFkZGllcywgY29sbGFwc2luZyB0aGUgY29hc3RhbCBkZWx0YSBlY29ub215LicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAocy5jcml0aWNhbFRydXN0VGltZXIgPj0gNi41KSB7XG4gICAgICB0aGlzLmZpbmlzaEdhbWUoZmFsc2UsICdEaXBsb21hdGljIGJyZWFrZG93biEgVW5pbGF0ZXJhbCBkYW0gaG9hcmRpbmcgZnJhY3R1cmVkIHRoZSBUcmFuc2JvdW5kYXJ5IFJpdmVyIENvbW1pc3Npb24uJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0QWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuZW1pdEFjY3VtID49IDAuMTIpIHtcbiAgICAgIHRoaXMuZW1pdEFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgcyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlU2Vhc29uKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHMuc2Vhc29uSW5kZXggKz0gMTtcblxuICAgIGlmIChzLnNlYXNvbkluZGV4ID49IFRPVEFMX1NFQVNPTlMpIHtcbiAgICAgIGNvbnN0IHN1cnZpdmVkID0gcy50cmVhdHlTdGFiaWxpdHkgPj0gMzggJiYgcy5yaWNlWWllbGQgPj0gMzU7XG4gICAgICBpZiAoc3Vydml2ZWQpIHtcbiAgICAgICAgdGhpcy5maW5pc2hHYW1lKFxuICAgICAgICAgIHRydWUsXG4gICAgICAgICAgJ0FsbCB0aHJlZSByaXBhcmlhbiBuYXRpb25zIHNpZ25lZCB0aGUgcGVybWFuZW50IDUtWWVhciBCYXNpbiBXYXRlci1TaGFyaW5nIFBhY3QhIFRoZSBTYW1hcnJhIERlbHRhIGZsb3VyaXNoZXMuJ1xuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5maW5pc2hHYW1lKFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgICdUaGUgNS15ZWFyIHRlcm0gZW5kZWQsIGJ1dCB3ZWFrZW5lZCB0cnVzdCBhbmQgZGVwbGV0ZWQgcmljZSBoYXJ2ZXN0cyBwcmV2ZW50ZWQgdHJlYXR5IHJhdGlmaWNhdGlvbi4nXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgcy55ZWFyID0gTWF0aC5mbG9vcihzLnNlYXNvbkluZGV4IC8gMikgKyAxO1xuICAgIHMuc2Vhc29uID0gcy5zZWFzb25JbmRleCAlIDIgPT09IDAgPyAnd2V0JyA6ICdkcnknO1xuXG4gICAgLy8gQXdhcmQgQ29tbWlzc2lvbiBDYXBpdGFsIGVhY2ggc2Vhc29uXG4gICAgY29uc3QgY3BHYWluID0gTWF0aC5yb3VuZCgxOCArIChzLnRyZWF0eVN0YWJpbGl0eSAvIDEwMCkgKiAxNCk7XG4gICAgcy5jb21taXNzaW9uQ3AgPSBjbGFtcChzLmNvbW1pc3Npb25DcCArIGNwR2FpbiwgMCwgMTIwKTtcblxuICAgIC8vIEludHJvZHVjZSBkcmFtYXRpYyBzZWFzb25hbCB3ZWF0aGVyIHZhcmlhdGlvbnMgaW4gWWVhcnMgMi01XG4gICAgcy5kcm91Z2h0RmFjdG9yID0gMS4wO1xuICAgIGlmIChzLnllYXIgPT09IDIgJiYgcy5zZWFzb24gPT09ICdkcnknKSB7XG4gICAgICBzLmRyb3VnaHRGYWN0b3IgPSAwLjc4O1xuICAgICAgdGhpcy5lbWl0QmFubmVyKGBZZWFyIDIgRHJ5IFNlYXNvbjogSGlnaGxhbmQgc25vd21lbHQgaXMgdGhpbiEgSW5jcmVhc2UgZGFtIHJlbGVhc2UgdG8gaG9sZCBiYWNrIHNhbHR3YXRlci4gKCske2NwR2Fpbn0gQ1ApYCk7XG4gICAgfSBlbHNlIGlmIChzLnllYXIgPT09IDMgJiYgcy5zZWFzb24gPT09ICd3ZXQnKSB7XG4gICAgICBzLmRyb3VnaHRGYWN0b3IgPSAxLjI7XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoYFllYXIgMyBIZWF2eSBNb25zb29uOiBJZGVhbCB0aW1lIHRvIG9wZW4gU2lsdC1GbHVzaGluZyBHYXRlcyBhbmQgcmVjaGFyZ2UgcmVzZXJ2b2lycyEgKCske2NwR2Fpbn0gQ1ApYCk7XG4gICAgfSBlbHNlIGlmIChzLnllYXIgPT09IDQgJiYgcy5zZWFzb24gPT09ICdkcnknKSB7XG4gICAgICBzLmRyb3VnaHRGYWN0b3IgPSAwLjcyO1xuICAgICAgdGhpcy5lbWl0QmFubmVyKGBZZWFyIDQgU2V2ZXJlIERyb3VnaHQ6IEV4dHJlbWUgbG93IGluZmxvdyEgVXNlIGRpcGxvbWFjeSBhbmQgY2FyZWZ1bCByZWxlYXNlcyB0byBwcm90ZWN0IHRoZSBkZWx0YS4gKCske2NwR2Fpbn0gQ1ApYCk7XG4gICAgfSBlbHNlIGlmIChzLnNlYXNvbiA9PT0gJ2RyeScpIHtcbiAgICAgIHRoaXMuZW1pdEJhbm5lcihgWWVhciAke3MueWVhcn0gRHJ5IFNlYXNvbiBiZWdpbnM6IFdhdGNoIERlbHRhIFNhbGluaXR5IGNsb3NlbHkhICgrJHtjcEdhaW59IENQKWApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVtaXRCYW5uZXIoYFllYXIgJHtzLnllYXJ9IFdldCBNb25zb29uIGFycml2ZXM6IFJlcGxlbmlzaCByZXNlcnZvaXJzIGFuZCBmbHVzaCBudXRyaWVudCBzaWx0IGRvd25zdHJlYW0uICgrJHtjcEdhaW59IENQKWApO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc2Vhc29uQ2hhbmdlZCcsIHMueWVhciwgcy5zZWFzb24pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgcyk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ3Jpc2lzKGtpbmQ6ICdzYWx0d2F0ZXJfY3Jpc2lzJyB8ICdoeWRyb19wcm90ZXN0JyB8ICdmaXNoZXJ5X2NvbGxhcHNlJyk6IHZvaWQge1xuICAgIGxldCBjcmlzaXM6IENyaXNpc0V2ZW50O1xuICAgIGlmIChraW5kID09PSAnc2FsdHdhdGVyX2NyaXNpcycpIHtcbiAgICAgIGNyaXNpcyA9IHtcbiAgICAgICAgaWQ6ICdzYWx0d2F0ZXJfY3Jpc2lzJyxcbiAgICAgICAgbmF0aW9uOiAnc2FtYXJyYScsXG4gICAgICAgIHRpdGxlOiAnU2FsdHdhdGVyIEludHJ1c2lvbiBFbWVyZ2VuY3knLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnRHJ5LXNlYXNvbiBmbG93IGRyb3BwZWQgdG9vIGxvdyEgQnJhY2tpc2ggc2Vhd2F0ZXIgaXMgc3VyZ2luZyBpbnRvIHRoZSBTYW1hcnJhIHJpY2UgcGFkZGllcywgdGhyZWF0ZW5pbmcgdGhlIGhhcnZlc3QgYW5kIHNwYXJraW5nIGVudm95IHdhbGtvdXRzLicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ21lZGlhdGVfc2FsdCcsXG4gICAgICAgICAgICBsYWJlbDogJ0RlcGxveSBFeHBlcnQgTWVkaWF0aW9uIFRlYW0nLFxuICAgICAgICAgICAgZWZmZWN0VGV4dDogJ0Jyb2tlciBlbWVyZ2VuY3kgd2F0ZXIgc2hhcmluZzogKzkgVHJ1c3QgYWxsIG5hdGlvbnMsIC0zLjUgcHB0IFNhbGluaXR5LCArNyUgUmljZScsXG4gICAgICAgICAgICBjb3N0Q3A6IDI1LFxuICAgICAgICAgICAgYWN0aW9uVHlwZTogJ21lZGlhdGUnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpbmNlbnRpdmVfc2FsdCcsXG4gICAgICAgICAgICBsYWJlbDogJ0VtZXJnZW5jeSBEZWx0YSBSZWxpZWYgRnVuZCcsXG4gICAgICAgICAgICBlZmZlY3RUZXh0OiAnQ29tcGVuc2F0ZSBTYW1hcnJhIGZhcm1lcnMgJiBidWlsZCB0aWRhbCBiYXJyaWVyczogKzE4IFNhbWFycmEgVHJ1c3QsIC00LjUgcHB0IFNhbGluaXR5JyxcbiAgICAgICAgICAgIGNvc3RDcDogMjAsXG4gICAgICAgICAgICBhY3Rpb25UeXBlOiAnaW5jZW50aXZlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2FuY3Rpb25fc2FsdCcsXG4gICAgICAgICAgICBsYWJlbDogJ1NhbmN0aW9uIFVwc3RyZWFtIEhvYXJkaW5nJyxcbiAgICAgICAgICAgIGVmZmVjdFRleHQ6ICdGb3JjZSBpbW1lZGlhdGUgdXBzdHJlYW0gcmVsZWFzZTogLTUgcHB0IFNhbGluaXR5LCArMTAgU2FtYXJyYSBUcnVzdCwgLTYgVmFyZGFuaWEgVHJ1c3QnLFxuICAgICAgICAgICAgY29zdENwOiAxNSxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdzYW5jdGlvbicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ292ZXJyaWRlX3NhbHQnLFxuICAgICAgICAgICAgbGFiZWw6ICdFbWVyZ2VuY3kgU3BpbGx3YXkgT3ZlcnJpZGUgKEZyZWUpJyxcbiAgICAgICAgICAgIGVmZmVjdFRleHQ6ICdGb3JjZSA4MCUgZGFtIHJlbGVhc2UgaW1tZWRpYXRlbHk6IC00IHBwdCBTYWxpbml0eSwgLTEwIFZhcmRhbmlhIFRydXN0JyxcbiAgICAgICAgICAgIGNvc3RDcDogMCxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdvdmVycmlkZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH07XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnaHlkcm9fcHJvdGVzdCcpIHtcbiAgICAgIGNyaXNpcyA9IHtcbiAgICAgICAgaWQ6ICdoeWRyb19wcm90ZXN0JyxcbiAgICAgICAgbmF0aW9uOiAndmFyZGFuaWEnLFxuICAgICAgICB0aXRsZTogJ0hpZ2hsYW5kIEh5ZHJvIEdyaWQgUHJvdGVzdHMnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnVmFyZGFuaWEgY2l0aWVzIGZhY2Ugcm9sbGluZyBicm93bm91dHMgZHVlIHRvIGxvdyB0dXJiaW5lIG91dHB1dC4gSGlnaGxhbmQgZ292ZXJub3JzIHRocmVhdGVuIHRvIGNsb3NlIHRoZSBzcGlsbHdheSBnYXRlcyB1bmlsYXRlcmFsbHkuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaW5jZW50aXZlX2h5ZHJvJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR3JlZW4gR3JpZCBFY29ub21pYyBJbmNlbnRpdmVzJyxcbiAgICAgICAgICAgIGVmZmVjdFRleHQ6ICdTdWJzaWRpemUgVmFyZGFuaWEgcG93ZXIgZ3JpZDogKzE4IFZhcmRhbmlhIFRydXN0LCArMTIgTVcgSHlkcm8gY3VzaGlvbicsXG4gICAgICAgICAgICBjb3N0Q3A6IDIwLFxuICAgICAgICAgICAgYWN0aW9uVHlwZTogJ2luY2VudGl2ZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ21lZGlhdGVfaHlkcm8nLFxuICAgICAgICAgICAgbGFiZWw6ICdFeHBlcnQgTWVkaWF0aW9uIFN1bW1pdCcsXG4gICAgICAgICAgICBlZmZlY3RUZXh0OiAnTmVnb3RpYXRlIHNoYXJlZCBwb3dlciBjcmVkaXRzOiArOSBUcnVzdCBhY3Jvc3MgYWxsIHRocmVlIG5hdGlvbnMnLFxuICAgICAgICAgICAgY29zdENwOiAyNSxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdtZWRpYXRlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3ZlcnJpZGVfaHlkcm8nLFxuICAgICAgICAgICAgbGFiZWw6ICdQZXJtaXQgVGVtcG9yYXJ5IEhvYXJkaW5nIChGcmVlKScsXG4gICAgICAgICAgICBlZmZlY3RUZXh0OiAnVGhyb3R0bGUgVmFyZGFuaWEgcmVsZWFzZSB0byAzMCU6ICs4IFZhcmRhbmlhIFRydXN0LCAtMTAgU2FtYXJyYSBUcnVzdCcsXG4gICAgICAgICAgICBjb3N0Q3A6IDAsXG4gICAgICAgICAgICBhY3Rpb25UeXBlOiAnb3ZlcnJpZGUnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjcmlzaXMgPSB7XG4gICAgICAgIGlkOiAnZmlzaGVyeV9jb2xsYXBzZScsXG4gICAgICAgIG5hdGlvbjogJ2thZWxvcicsXG4gICAgICAgIHRpdGxlOiAnTWlkc3RyZWFtIEZpc2hlcnkgTWlncmF0aW9uIENyaXNpcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdCbG9ja2VkIGZpc2ggbGFkZGVycyBhbmQgZXJyYXRpYyBjdXJyZW50cyBoYXZlIHN0YWxsZWQgbWlncmF0b3J5IHNwYXduaW5nIHJ1bnMgaW4gS2FlbG9yIFZhbGxleS4gUml2ZXIgZ3VpbGRzIGFyZSBibG9ja2FkaW5nIHRoZSBiYXJyYWdlLicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2luY2VudGl2ZV9maXNoJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRnVuZCBWYWxsZXkgSGF0Y2hlcnkgR3JhbnRzJyxcbiAgICAgICAgICAgIGVmZmVjdFRleHQ6ICdTdXBwb3J0IEthZWxvciByaXZlciBndWlsZHM6ICsxOCBLYWVsb3IgVHJ1c3QsICsxNCUgRmlzaCBIZWFsdGgnLFxuICAgICAgICAgICAgY29zdENwOiAyMCxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdpbmNlbnRpdmUnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdtZWRpYXRlX2Zpc2gnLFxuICAgICAgICAgICAgbGFiZWw6ICdFeHBlcnQgRWNvbG9neSBNZWRpYXRpb24nLFxuICAgICAgICAgICAgZWZmZWN0VGV4dDogJ0pvaW50IGJhc2luIGZpc2hlcmllcyBhY2NvcmQ6ICs5IFRydXN0IGFsbCBuYXRpb25zLCArOCUgRmlzaCBIZWFsdGgnLFxuICAgICAgICAgICAgY29zdENwOiAyNSxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdtZWRpYXRlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3ZlcnJpZGVfZmlzaCcsXG4gICAgICAgICAgICBsYWJlbDogJ01hbmRhdGUgT3BlbiBGaXNoIExhZGRlcnMgKEZyZWUpJyxcbiAgICAgICAgICAgIGVmZmVjdFRleHQ6ICdSZS1vcGVuIGJvdGggZmlzaCBsYWRkZXJzOiArNiBLYWVsb3IgVHJ1c3QsIC02IFZhcmRhbmlhIFRydXN0JyxcbiAgICAgICAgICAgIGNvc3RDcDogMCxcbiAgICAgICAgICAgIGFjdGlvblR5cGU6ICdvdmVycmlkZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVDcmlzaXMgPSBjcmlzaXM7XG4gICAgdGhpcy5lbWl0KCdjcmlzaXNUcmlnZ2VyZWQnLCBjcmlzaXMpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVRyZWF0eVN0YWJpbGl0eSgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCB2ID0gcy5uYXRpb25zLnZhcmRhbmlhLnRydXN0O1xuICAgIGNvbnN0IGsgPSBzLm5hdGlvbnMua2FlbG9yLnRydXN0O1xuICAgIGNvbnN0IHNtID0gcy5uYXRpb25zLnNhbWFycmEudHJ1c3Q7XG4gICAgY29uc3QgYXZnID0gKHYgKyBrICsgc20pIC8gMztcbiAgICBjb25zdCBtaW5UcnVzdCA9IE1hdGgubWluKHYsIGssIHNtKTtcbiAgICBjb25zdCBwZW5hbHR5ID0gbWluVHJ1c3QgPCAzMCA/ICgzMCAtIG1pblRydXN0KSAqIDAuNyA6IDA7XG4gICAgcy50cmVhdHlTdGFiaWxpdHkgPSBjbGFtcChhdmcgLSBwZW5hbHR5LCAwLCAxMDApO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQ3VycmVudFNjb3JlKCk6IG51bWJlciB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgY29uc3QgcHJvZ3Jlc3NQb2ludHMgPSBzLnNlYXNvbkluZGV4ICogMTIwICsgTWF0aC5mbG9vcihzLnNlYXNvblByb2dyZXNzICogMTIwKTtcbiAgICBjb25zdCBlY29sb2dpY2FsU2NvcmUgPVxuICAgICAgcy50cmVhdHlTdGFiaWxpdHkgKiA0LjUgK1xuICAgICAgcy5yaWNlWWllbGQgKiAzLjUgK1xuICAgICAgcy5maXNoSGVhbHRoICogMi41ICtcbiAgICAgIHMuaHlkcm9PdXRwdXQgKiAyLjAgK1xuICAgICAgcy5jcmlzZXNSZXNvbHZlZCAqIDE1MDtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChwcm9ncmVzc1BvaW50cyArIGVjb2xvZ2ljYWxTY29yZSk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaEdhbWUodmljdG9yeTogYm9vbGVhbiwgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgcy52aWN0b3J5ID0gdmljdG9yeTtcbiAgICBzLmVuZFJlYXNvbiA9IHJlYXNvbjtcbiAgICBzLmFjdGl2ZUNyaXNpcyA9IG51bGw7XG4gICAgcy5zY29yZSA9IHRoaXMuY29tcHV0ZUN1cnJlbnRTY29yZSgpICsgKHZpY3RvcnkgPyAxMDAwIDogMCk7XG4gICAgaWYgKHMuc2NvcmUgPiBzLmhpZ2hTY29yZSkge1xuICAgICAgcy5oaWdoU2NvcmUgPSBzLnNjb3JlO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2dhbWVPdmVyJywgdmljdG9yeSwgcyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCBzKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEJhbm5lcih0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmxhc3RCYW5uZXIgPSB0ZXh0O1xuICAgIHRoaXMuZW1pdCgnYmFubmVyJywgdGV4dCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IEJhc2luU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBOYXRpb25JZCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFZlYzIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb3dQYXJ0aWNsZSB7XG4gIHQ6IG51bWJlcjsgLy8gMC4uMSBhbG9uZyBwYXRoXG4gIGJyYW5jaDogbnVtYmVyOyAvLyAwLi4zIGRlbHRhIGJyYW5jaCBpbmRleFxuICBzcGVlZDogbnVtYmVyO1xuICBvZmZzZXQ6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmlzaFBhcnRpY2xlIHtcbiAgdDogbnVtYmVyOyAvLyAxLi4wIHVwc3RyZWFtXG4gIGJyYW5jaDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICB3b2JibGVQaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUmFpbkRyb3Age1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgbGVuOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbi8vIE5vcm1hbGl6ZWQgKDAuLjEpIHJpdmVyIGNlbnRlcmxpbmUgbWF0Y2hpbmcgYXNzZXRzL2JhY2tncm91bmRzL3dhdGVyc2hlZF9tYXAucG5nXG5jb25zdCBNQUlOX1JJVkVSX05PUk06IFZlYzJbXSA9IFtcbiAgeyB4OiAwLjAxLCB5OiAwLjIxIH0sXG4gIHsgeDogMC4wOCwgeTogMC4yNCB9LFxuICB7IHg6IDAuMTMsIHk6IDAuMjcgfSxcbiAgeyB4OiAwLjE2LCB5OiAwLjM3IH0sXG4gIHsgeDogMC4yMiwgeTogMC4zNyB9LFxuICB7IHg6IDAuMjYsIHk6IDAuMzYgfSwgLy8gVmFyZGFuaWEgRGFtXG4gIHsgeDogMC4zMSwgeTogMC40MyB9LFxuICB7IHg6IDAuMzUsIHk6IDAuNTQgfSxcbiAgeyB4OiAwLjQwLCB5OiAwLjU5IH0sXG4gIHsgeDogMC40NCwgeTogMC41MiB9LFxuICB7IHg6IDAuNDcsIHk6IDAuNDIgfSwgLy8gS2FlbG9yIEJhcnJhZ2VcbiAgeyB4OiAwLjUxLCB5OiAwLjQzIH0sXG4gIHsgeDogMC41NCwgeTogMC41MSB9LFxuICB7IHg6IDAuNTgsIHk6IDAuNTMgfSxcbiAgeyB4OiAwLjYzLCB5OiAwLjQ3IH0sXG4gIHsgeDogMC42NywgeTogMC40OCB9LFxuICB7IHg6IDAuNzAsIHk6IDAuNTEgfSwgLy8gRGVsdGEgYXBleFxuXTtcblxuY29uc3QgREVMVEFfQlJBTkNIRVNfTk9STTogVmVjMltdW10gPSBbXG4gIFtcbiAgICB7IHg6IDAuNzAsIHk6IDAuNTEgfSxcbiAgICB7IHg6IDAuNzUsIHk6IDAuNDEgfSxcbiAgICB7IHg6IDAuODAsIHk6IDAuMzIgfSxcbiAgICB7IHg6IDAuODYsIHk6IDAuMjggfSxcbiAgXSxcbiAgW1xuICAgIHsgeDogMC43MCwgeTogMC41MSB9LFxuICAgIHsgeDogMC43NywgeTogMC40NiB9LFxuICAgIHsgeDogMC44MywgeTogMC40MiB9LFxuICAgIHsgeDogMC44OSwgeTogMC40MyB9LFxuICBdLFxuICBbXG4gICAgeyB4OiAwLjcwLCB5OiAwLjUxIH0sXG4gICAgeyB4OiAwLjc4LCB5OiAwLjU1IH0sXG4gICAgeyB4OiAwLjg0LCB5OiAwLjU3IH0sXG4gICAgeyB4OiAwLjg5LCB5OiAwLjYwIH0sXG4gIF0sXG4gIFtcbiAgICB7IHg6IDAuNzAsIHk6IDAuNTEgfSxcbiAgICB7IHg6IDAuNzQsIHk6IDAuNjEgfSxcbiAgICB7IHg6IDAuNzksIHk6IDAuNjggfSxcbiAgICB7IHg6IDAuODMsIHk6IDAuNzQgfSxcbiAgXSxcbl07XG5cbmZ1bmN0aW9uIHNhbXBsZVBvbHlsaW5lKHB0czogVmVjMltdLCB0OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhbmdsZTogbnVtYmVyIH0ge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpO1xuICBjb25zdCBzZWdDb3VudCA9IHB0cy5sZW5ndGggLSAxO1xuICBjb25zdCBzY2FsZWQgPSBjbGFtcGVkICogc2VnQ291bnQ7XG4gIGNvbnN0IGlkeCA9IE1hdGgubWluKHNlZ0NvdW50IC0gMSwgTWF0aC5mbG9vcihzY2FsZWQpKTtcbiAgY29uc3QgbG9jYWxUID0gc2NhbGVkIC0gaWR4O1xuICBjb25zdCBhID0gcHRzW2lkeF07XG4gIGNvbnN0IGIgPSBwdHNbaWR4ICsgMV07XG4gIHJldHVybiB7XG4gICAgeDogYS54ICsgKGIueCAtIGEueCkgKiBsb2NhbFQsXG4gICAgeTogYS55ICsgKGIueSAtIGEueSkgKiBsb2NhbFQsXG4gICAgYW5nbGU6IE1hdGguYXRhbjIoYi55IC0gYS55LCBiLnggLSBhLngpLFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgV2F0ZXJzaGVkU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IEJhc2luU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBvblNlbGVjdE5hdGlvbj86IChuYXRpb246IE5hdGlvbklkKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgbWFwU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRhbVZhcmRhbmlhITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRhbUthZWxvciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByaWNlVmlsbGFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb21wYXNzUm9zZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIGJvcmRlckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2VhdGhlckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgbGFiZWxWYXJkYW5pYSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsS2FlbG9yITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxTYW1hcnJhITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBjdXJyZW50UGFydGljbGVzOiBGbG93UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHNpbHRQYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZmlzaFBhcnRpY2xlczogRmlzaFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSByYWluRHJvcHM6IFJhaW5Ecm9wW10gPSBbXTtcblxuICBwcml2YXRlIG1hcFJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDEyODAsIGg6IDcyMCB9O1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnV2F0ZXJzaGVkU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRDb250ZXh0KFxuICAgIHNpbTogQmFzaW5TaW11bGF0aW9uLFxuICAgIG9uU2VsZWN0TmF0aW9uOiAobmF0aW9uOiBOYXRpb25JZCkgPT4gdm9pZCxcbiAgICBvblJlYWR5OiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMub25TZWxlY3ROYXRpb24gPSBvblNlbGVjdE5hdGlvbjtcbiAgICB0aGlzLm9uUmVhZHkgPSBvblJlYWR5O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dhdGVyc2hlZF9tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL3dhdGVyc2hlZF9tYXAucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkYW1fdmFyZGFuaWEnLCAnYXNzZXRzL3Nwcml0ZXMvZGFtX3ZhcmRhbmlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGFtX2thZWxvcicsICdhc3NldHMvc3ByaXRlcy9kYW1fa2FlbG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29tcGFzc19yb3NlJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbXBhc3Nfcm9zZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JpY2VfdmlsbGFnZScsICdhc3NldHMvc3ByaXRlcy9yaWNlX3ZpbGxhZ2UucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcblxuICAgIHRoaXMubWFwU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3dhdGVyc2hlZF9tYXAnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYm9yZGVyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBtYXAgc3RydWN0dXJlc1xuICAgIHRoaXMuZGFtVmFyZGFuaWEgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdkYW1fdmFyZGFuaWEnKVxuICAgICAgLnNldERlcHRoKDYpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuZGFtVmFyZGFuaWEub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5vblNlbGVjdE5hdGlvbj8uKCd2YXJkYW5pYScpKTtcblxuICAgIHRoaXMuZGFtS2FlbG9yID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnZGFtX2thZWxvcicpXG4gICAgICAuc2V0RGVwdGgoNilcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5kYW1LYWVsb3Iub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5vblNlbGVjdE5hdGlvbj8uKCdrYWVsb3InKSk7XG5cbiAgICB0aGlzLnJpY2VWaWxsYWdlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAncmljZV92aWxsYWdlJylcbiAgICAgIC5zZXREZXB0aCg1KVxuICAgICAgLnNldEFscGhhKDAuOTIpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMucmljZVZpbGxhZ2Uub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5vblNlbGVjdE5hdGlvbj8uKCdzYW1hcnJhJykpO1xuXG4gICAgdGhpcy5jb21wYXNzUm9zZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb21wYXNzX3Jvc2UnKS5zZXREZXB0aCg3KS5zZXRBbHBoYSgwLjg4KTtcblxuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZjRlYWQyJyxcbiAgICAgIHN0cm9rZTogJyMxMDIwMWQnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgIH07XG5cbiAgICB0aGlzLmxhYmVsVmFyZGFuaWEgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdWQVJEQU5JQVxcbkhJR0hMQU5EUycsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDgpO1xuICAgIHRoaXMubGFiZWxLYWVsb3IgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdLQUVMT1JcXG5WQUxMRVknLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmxhYmVsU2FtYXJyYSA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1NBTUFSUkFcXG5ERUxUQScsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy53ZWF0aGVyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5pbml0UGFydGljbGVzKCk7XG4gICAgdGhpcy5sYXlvdXRNYXAodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0TWFwKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeT8uKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50UGFydGljbGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4ODsgaSsrKSB7XG4gICAgICB0aGlzLmN1cnJlbnRQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHQ6IChpIC8gODgpICUgMSxcbiAgICAgICAgYnJhbmNoOiBpICUgNCxcbiAgICAgICAgc3BlZWQ6IDAuMDU1ICsgKGkgJSA3KSAqIDAuMDA4LFxuICAgICAgICBvZmZzZXQ6ICgoaSAlIDUpIC0gMikgKiAyLjIsXG4gICAgICAgIHNpemU6IDIuMiArIChpICUgMykgKiAwLjgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNpbHRQYXJ0aWNsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDcyOyBpKyspIHtcbiAgICAgIHRoaXMuc2lsdFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgdDogKDAuMjggKyAoaSAvIDcyKSAqIDAuNzIpICUgMSxcbiAgICAgICAgYnJhbmNoOiBpICUgNCxcbiAgICAgICAgc3BlZWQ6IDAuMDQyICsgKGkgJSA1KSAqIDAuMDA3LFxuICAgICAgICBvZmZzZXQ6ICgoaSAlIDcpIC0gMykgKiAyLjgsXG4gICAgICAgIHNpemU6IDIuNSArIChpICUgMykgKiAxLjEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmZpc2hQYXJ0aWNsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIHRoaXMuZmlzaFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgdDogKGkgLyAxOCkgJSAxLFxuICAgICAgICBicmFuY2g6IGkgJSA0LFxuICAgICAgICBzcGVlZDogMC4wMzIgKyAoaSAlIDQpICogMC4wMDYsXG4gICAgICAgIHdvYmJsZVBoYXNlOiBpICogMS4zLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yYWluRHJvcHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU1OyBpKyspIHtcbiAgICAgIHRoaXMucmFpbkRyb3BzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICBsZW46IDEwICsgTWF0aC5yYW5kb20oKSAqIDE0LFxuICAgICAgICBzcGVlZDogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtYXBUb1NjcmVlbihueDogbnVtYmVyLCBueTogbnVtYmVyKTogVmVjMiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMubWFwUmVjdC54ICsgbnggKiB0aGlzLm1hcFJlY3QudyxcbiAgICAgIHk6IHRoaXMubWFwUmVjdC55ICsgbnkgKiB0aGlzLm1hcFJlY3QuaCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRNYXAodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5tYXBTcHJpdGUpIHJldHVybjtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdoaWxlIGtlZXBpbmcgdGhlIHJpdmVyIGJhbmQgY2VudGVyZWQgY2xlYW5seVxuICAgIGNvbnN0IHRleFcgPSAyMDQ4O1xuICAgIGNvbnN0IHRleEggPSAxMDI0O1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodmlld1cgLyB0ZXhXLCB2aWV3SCAvIHRleEgpO1xuICAgIGNvbnN0IGRyYXdXID0gdGV4VyAqIHNjYWxlO1xuICAgIGNvbnN0IGRyYXdIID0gdGV4SCAqIHNjYWxlO1xuXG4gICAgdGhpcy5tYXBTcHJpdGUuc2V0UG9zaXRpb24odmlld1cgKiAwLjUsIHZpZXdIICogMC41KTtcbiAgICB0aGlzLm1hcFNwcml0ZS5zZXREaXNwbGF5U2l6ZShkcmF3VywgZHJhd0gpO1xuXG4gICAgdGhpcy5tYXBSZWN0ID0ge1xuICAgICAgeDogdmlld1cgKiAwLjUgLSBkcmF3VyAqIDAuNSxcbiAgICAgIHk6IHZpZXdIICogMC41IC0gZHJhd0ggKiAwLjUsXG4gICAgICB3OiBkcmF3VyxcbiAgICAgIGg6IGRyYXdILFxuICAgIH07XG5cbiAgICBjb25zdCB1bml0U2NhbGUgPSBNYXRoLm1pbih2aWV3Vywgdmlld0gpIC8gNzIwO1xuXG4gICAgLy8gUG9zaXRpb24gVmFyZGFuaWEgRGFtIGFsb25nIHVwcGVyIGdvcmdlIHJpdmVyIGF0ICgwLjI2LCAwLjM2KVxuICAgIGNvbnN0IHZQb3MgPSB0aGlzLm1hcFRvU2NyZWVuKDAuMjY1LCAwLjM2NSk7XG4gICAgdGhpcy5kYW1WYXJkYW5pYS5zZXRQb3NpdGlvbih2UG9zLngsIHZQb3MueSk7XG4gICAgdGhpcy5kYW1WYXJkYW5pYS5zZXRTY2FsZSgwLjI3ICogTWF0aC5tYXgoMC43LCB1bml0U2NhbGUpKTtcbiAgICB0aGlzLmRhbVZhcmRhbmlhLnNldFJvdGF0aW9uKDAuMzIpO1xuXG4gICAgLy8gUG9zaXRpb24gS2FlbG9yIEJhcnJhZ2UgYWxvbmcgbWlkc3RyZWFtIFMtYmVuZCBjcmVzdCBhdCAoMC40OCwgMC40MTUpXG4gICAgY29uc3Qga1BvcyA9IHRoaXMubWFwVG9TY3JlZW4oMC40ODUsIDAuNDE1KTtcbiAgICB0aGlzLmRhbUthZWxvci5zZXRQb3NpdGlvbihrUG9zLngsIGtQb3MueSk7XG4gICAgdGhpcy5kYW1LYWVsb3Iuc2V0U2NhbGUoMC4yNiAqIE1hdGgubWF4KDAuNywgdW5pdFNjYWxlKSk7XG4gICAgdGhpcy5kYW1LYWVsb3Iuc2V0Um90YXRpb24oMC4xOCk7XG5cbiAgICAvLyBQb3NpdGlvbiBTYW1hcnJhIGRlbHRhIHJpY2Ugc2V0dGxlbWVudFxuICAgIGNvbnN0IHJQb3MgPSB0aGlzLm1hcFRvU2NyZWVuKDAuNzg1LCAwLjUwKTtcbiAgICB0aGlzLnJpY2VWaWxsYWdlLnNldFBvc2l0aW9uKHJQb3MueCwgclBvcy55KTtcbiAgICB0aGlzLnJpY2VWaWxsYWdlLnNldFNjYWxlKDAuMjQgKiBNYXRoLm1heCgwLjcsIHVuaXRTY2FsZSkpO1xuXG4gICAgLy8gQ29tcGFzcyByb3NlIGluIGRlZXAgY29hc3RhbCBzZWEgKGFuY2hvcmVkIGluc2lkZSB2aXNpYmxlIHZpZXdwb3J0IHRvcC1yaWdodClcbiAgICB0aGlzLmNvbXBhc3NSb3NlLnNldFBvc2l0aW9uKHZpZXdXIC0gTWF0aC5tYXgoNDgsIDU4ICogdW5pdFNjYWxlKSwgTWF0aC5tYXgoOTYsIDExOCAqIHVuaXRTY2FsZSkpO1xuICAgIHRoaXMuY29tcGFzc1Jvc2Uuc2V0U2NhbGUoMC4yNCAqIE1hdGgubWF4KDAuNjIsIHVuaXRTY2FsZSkpO1xuXG4gICAgLy8gUmVnaW9uIGNhcnRvZ3JhcGhpYyBsYWJlbHMgKHBvc2l0aW9uZWQgaW4gdXBwZXItbWlkIG9wZW4gbWFwIHNwYWNlIGNsZWFyIG9mIHRvcC9ib3R0b20gSFVEKVxuICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5tYXgoMTIsIE1hdGgucm91bmQoMTUgKiBNYXRoLm1heCgwLjgsIHVuaXRTY2FsZSkpKTtcbiAgICBjb25zdCBsdiA9IHRoaXMubWFwVG9TY3JlZW4oMC4xOSwgMC4yNCk7XG4gICAgY29uc3QgbGsgPSB0aGlzLm1hcFRvU2NyZWVuKDAuNTEsIDAuMjYpO1xuICAgIGNvbnN0IGxzID0gdGhpcy5tYXBUb1NjcmVlbigwLjc4LCAwLjI0KTtcblxuICAgIHRoaXMubGFiZWxWYXJkYW5pYS5zZXRQb3NpdGlvbihsdi54LCBsdi55KS5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5sYWJlbEthZWxvci5zZXRQb3NpdGlvbihsay54LCBsay55KS5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5sYWJlbFNhbWFycmEuc2V0UG9zaXRpb24obHMueCwgbHMueSkuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuXG4gICAgdGhpcy5kcmF3Q2FydG9ncmFwaGljQm9yZGVycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FydG9ncmFwaGljQm9yZGVycygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ib3JkZXJHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgZGFzaGVkIGFudGlxdWUtZ29sZCBuYXRpb25hbCBib3JkZXJzIHNlcGFyYXRpbmcgVmFyZGFuaWEgfCBLYWVsb3IgfCBTYW1hcnJhXG4gICAgY29uc3QgZHJhd0Rhc2hlZEJvcmRlciA9IChwdHM6IFZlYzJbXSkgPT4ge1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHhlOGM3N2IsIDAuNDgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSB0aGlzLm1hcFRvU2NyZWVuKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLm1hcFRvU2NyZWVuKHB0c1tpICsgMV0ueCwgcHRzW2kgKyAxXS55KTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYi54IC0gYS54LCBiLnkgLSBhLnkpO1xuICAgICAgICBjb25zdCBzdGVwID0gMTQ7XG4gICAgICAgIGZvciAobGV0IGQgPSAwOyBkIDwgZGlzdDsgZCArPSBzdGVwKSB7XG4gICAgICAgICAgY29uc3QgdDAgPSBkIC8gZGlzdDtcbiAgICAgICAgICBjb25zdCB0MSA9IE1hdGgubWluKDEsIChkICsgNykgLyBkaXN0KTtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKGEueCArIChiLnggLSBhLngpICogdDAsIGEueSArIChiLnkgLSBhLnkpICogdDApO1xuICAgICAgICAgIGcubGluZVRvKGEueCArIChiLnggLSBhLngpICogdDEsIGEueSArIChiLnkgLSBhLnkpICogdDEpO1xuICAgICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcblxuICAgIGRyYXdEYXNoZWRCb3JkZXIoW1xuICAgICAgeyB4OiAwLjM2LCB5OiAwLjA0IH0sXG4gICAgICB7IHg6IDAuMzUsIHk6IDAuMzIgfSxcbiAgICAgIHsgeDogMC4zNywgeTogMC41NSB9LFxuICAgICAgeyB4OiAwLjM0LCB5OiAwLjk0IH0sXG4gICAgXSk7XG5cbiAgICBkcmF3RGFzaGVkQm9yZGVyKFtcbiAgICAgIHsgeDogMC42NCwgeTogMC4wNCB9LFxuICAgICAgeyB4OiAwLjY2LCB5OiAwLjM0IH0sXG4gICAgICB7IHg6IDAuNjUsIHk6IDAuNTYgfSxcbiAgICAgIHsgeDogMC42MywgeTogMC45NCB9LFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVCYXNpblBvaW50KHQ6IG51bWJlciwgYnJhbmNoSWR4OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhbmdsZTogbnVtYmVyIH0ge1xuICAgIGlmICh0IDw9IDAuNzIpIHtcbiAgICAgIGNvbnN0IGxvY2FsID0gdCAvIDAuNzI7XG4gICAgICBjb25zdCBwID0gc2FtcGxlUG9seWxpbmUoTUFJTl9SSVZFUl9OT1JNLCBsb2NhbCk7XG4gICAgICBjb25zdCBzID0gdGhpcy5tYXBUb1NjcmVlbihwLngsIHAueSk7XG4gICAgICByZXR1cm4geyB4OiBzLngsIHk6IHMueSwgYW5nbGU6IHAuYW5nbGUgfTtcbiAgICB9XG4gICAgY29uc3QgbG9jYWwgPSAodCAtIDAuNzIpIC8gMC4yODtcbiAgICBjb25zdCBicmFuY2ggPSBERUxUQV9CUkFOQ0hFU19OT1JNW2JyYW5jaElkeCAlIERFTFRBX0JSQU5DSEVTX05PUk0ubGVuZ3RoXTtcbiAgICBjb25zdCBwID0gc2FtcGxlUG9seWxpbmUoYnJhbmNoLCBsb2NhbCk7XG4gICAgY29uc3QgcyA9IHRoaXMubWFwVG9TY3JlZW4ocC54LCBwLnkpO1xuICAgIHJldHVybiB7IHg6IHMueCwgeTogcy55LCBhbmdsZTogcC5hbmdsZSB9O1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIHRoaXMuc2ltLnRpY2soZHQpO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5zaW0uc3RhdGU7XG5cbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgY29tcGFzcyByb3NlIGRyaWZ0XG4gICAgdGhpcy5jb21wYXNzUm9zZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjQpICogMC4wNCk7XG5cbiAgICAvLyBEcmF3IGR5bmFtaWMgcml2ZXIgY3VycmVudHMsIHNpbHQsIGZpc2gsIHNhbHR3YXRlciBpbnRydXNpb24sIGFuZCBzZWxlY3Rpb24gcmluZ3NcbiAgICBjb25zdCBnID0gdGhpcy5meEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGZsb3dGYWN0b3IgPSAwLjM1ICsgKHN0LmRlbHRhRmxvdyAvIDEwMCkgKiAxLjQ1O1xuICAgIGNvbnN0IGFuaW1TY2FsZSA9IHN0LnBhdXNlZCA/IDAuMTUgOiBzdC5zcGVlZE11bHRpcGxpZXI7XG5cbiAgICAvLyAxLiBEeW5hbWljIFNhbHR3YXRlciBJbnRydXNpb24gUGx1bWUgY3JlZXBpbmcgaW5sYW5kIHVwIHRoZSA0IGRlbHRhIGJyYW5jaGVzXG4gICAgY29uc3Qgc2FsdFJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoKHN0LnNhbGluaXR5IC0gNCkgLyAyNiwgMCwgMSk7XG4gICAgaWYgKHNhbHRSYXRpbyA+IDAuMDQpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC43NSArIDAuMjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjUpO1xuICAgICAgY29uc3QgaXNEYW5nZXIgPSBzdC5zYWxpbml0eSA+PSAxNTtcbiAgICAgIGNvbnN0IHBsdW1lQ29sb3IgPSBpc0RhbmdlciA/IDB4OWNlOGYyIDogMHhiNWVlZjU7XG4gICAgICBmb3IgKGNvbnN0IGJyYW5jaCBvZiBERUxUQV9CUkFOQ0hFU19OT1JNKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gMTA7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGZyYWNGcm9tU2VhID0gaSAvIHN0ZXBzO1xuICAgICAgICAgIGlmIChmcmFjRnJvbVNlYSA+IHNhbHRSYXRpbykgYnJlYWs7XG4gICAgICAgICAgY29uc3QgYnJhbmNoVCA9IDEgLSBmcmFjRnJvbVNlYTtcbiAgICAgICAgICBjb25zdCBwID0gc2FtcGxlUG9seWxpbmUoYnJhbmNoLCBicmFuY2hUKTtcbiAgICAgICAgICBjb25zdCBzcCA9IHRoaXMubWFwVG9TY3JlZW4ocC54LCBwLnkpO1xuICAgICAgICAgIGNvbnN0IHJhZGl1cyA9ICgxMiArICgxIC0gZnJhY0Zyb21TZWEpICogMTgpICogKDAuNyArIHNhbHRSYXRpbyAqIDAuNSk7XG4gICAgICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIGZyYWNGcm9tU2VhIC8gTWF0aC5tYXgoc2FsdFJhdGlvLCAwLjA1KSkgKiAoMC4yOCArIHNhbHRSYXRpbyAqIDAuMzIpICogcHVsc2U7XG4gICAgICAgICAgZy5maWxsU3R5bGUocGx1bWVDb2xvciwgYWxwaGEpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShzcC54LCBzcC55LCByYWRpdXMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoaXNEYW5nZXIpIHtcbiAgICAgICAgLy8gU3VidGxlIGJyYWNraXNoIHdhcm5pbmcgaGFsbyBhcm91bmQgZGVsdGEgYXBleFxuICAgICAgICBjb25zdCBhcGV4ID0gdGhpcy5tYXBUb1NjcmVlbigwLjc5LCAwLjUwKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweGZmNzY3MywgMC4zNSArIDAuMzUgKiBwdWxzZSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGFwZXgueCwgYXBleC55LCA0OCArIHB1bHNlICogMTApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIEFuaW1hdGVkIFJpdmVyIEN1cnJlbnRzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuY3VycmVudFBhcnRpY2xlcykge1xuICAgICAgcC50ID0gKHAudCArIHAuc3BlZWQgKiBmbG93RmFjdG9yICogYW5pbVNjYWxlICogZHQpICUgMTtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5zYW1wbGVCYXNpblBvaW50KHAudCwgcC5icmFuY2gpO1xuICAgICAgY29uc3QgbnggPSAtTWF0aC5zaW4ocHQuYW5nbGUpICogcC5vZmZzZXQ7XG4gICAgICBjb25zdCBueSA9IE1hdGguY29zKHB0LmFuZ2xlKSAqIHAub2Zmc2V0O1xuICAgICAgY29uc3QgbGVuID0gNyArIGZsb3dGYWN0b3IgKiA2O1xuICAgICAgZy5saW5lU3R5bGUocC5zaXplICogMC43LCAweDljZjBmNSwgMC40MiArIE1hdGgubWluKDAuMzUsIGZsb3dGYWN0b3IgKiAwLjIpKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwdC54ICsgbnggLSBNYXRoLmNvcyhwdC5hbmdsZSkgKiBsZW4gKiAwLjUsIHB0LnkgKyBueSAtIE1hdGguc2luKHB0LmFuZ2xlKSAqIGxlbiAqIDAuNSk7XG4gICAgICBnLmxpbmVUbyhwdC54ICsgbnggKyBNYXRoLmNvcyhwdC5hbmdsZSkgKiBsZW4gKiAwLjUsIHB0LnkgKyBueSArIE1hdGguc2luKHB0LmFuZ2xlKSAqIGxlbiAqIDAuNSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyAzLiBWaXNpYmxlIEdvbGRlbiBTaWx0IC8gU2VkaW1lbnQgUGFydGljbGVzXG4gICAgY29uc3Qgc2lsdEludGVuc2l0eSA9IFBoYXNlci5NYXRoLkNsYW1wKHN0LnNpbHREZWxpdmVyeSAvIDEwMCwgMC4wOCwgMSk7XG4gICAgY29uc3QgYWN0aXZlU2lsdENvdW50ID0gTWF0aC5mbG9vcih0aGlzLnNpbHRQYXJ0aWNsZXMubGVuZ3RoICogc2lsdEludGVuc2l0eSk7XG4gICAgY29uc3Qgc3RhcnRUID0gc3QuY29udHJvbHMudmFyZGFuaWFTaWx0R2F0ZSA/IDAuMjcgOiAwLjQ5O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYWN0aXZlU2lsdENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNpbHRQYXJ0aWNsZXNbaV07XG4gICAgICBwLnQgKz0gcC5zcGVlZCAqICgwLjU1ICsgZmxvd0ZhY3RvciAqIDAuNjUpICogYW5pbVNjYWxlICogZHQ7XG4gICAgICBpZiAocC50ID49IDEgfHwgcC50IDwgc3RhcnRUKSB7XG4gICAgICAgIHAudCA9IHN0YXJ0VCArIE1hdGgucmFuZG9tKCkgKiAwLjA0O1xuICAgICAgfVxuICAgICAgY29uc3QgcHQgPSB0aGlzLnNhbXBsZUJhc2luUG9pbnQocC50LCBwLmJyYW5jaCk7XG4gICAgICBjb25zdCBueCA9IC1NYXRoLnNpbihwdC5hbmdsZSkgKiBwLm9mZnNldCAqIDEuNDtcbiAgICAgIGNvbnN0IG55ID0gTWF0aC5jb3MocHQuYW5nbGUpICogcC5vZmZzZXQgKiAxLjQ7XG4gICAgICBjb25zdCBhbHBoYSA9IChzdC5jb250cm9scy52YXJkYW5pYVNpbHRHYXRlIHx8IHN0LmNvbnRyb2xzLmthZWxvclNpbHRHYXRlID8gMC43MiA6IDAuMyk7XG4gICAgICBnLmZpbGxTdHlsZSgweGU2YjQ1MCwgYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHB0LnggKyBueCwgcHQueSArIG55LCBwLnNpemUpO1xuICAgIH1cblxuICAgIC8vIDQuIE1pZ3JhdG9yeSBGaXNoIFNjaG9vbHMgc3dpbW1pbmcgdXBzdHJlYW1cbiAgICBjb25zdCBmaXNoQ291bnQgPSBNYXRoLmZsb29yKHRoaXMuZmlzaFBhcnRpY2xlcy5sZW5ndGggKiAoc3QuZmlzaEhlYWx0aCAvIDEwMCkpO1xuICAgIGNvbnN0IG1heFVwc3RyZWFtVCA9IHN0LmNvbnRyb2xzLmthZWxvckZpc2hMYWRkZXJcbiAgICAgID8gc3QuY29udHJvbHMudmFyZGFuaWFGaXNoTGFkZGVyXG4gICAgICAgID8gMC4xNFxuICAgICAgICA6IDAuMzBcbiAgICAgIDogMC41MjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZpc2hDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5maXNoUGFydGljbGVzW2ldO1xuICAgICAgZi50IC09IGYuc3BlZWQgKiBhbmltU2NhbGUgKiBkdDtcbiAgICAgIGlmIChmLnQgPCBtYXhVcHN0cmVhbVQpIHtcbiAgICAgICAgZi50ID0gMC45NjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5zYW1wbGVCYXNpblBvaW50KGYudCwgZi5icmFuY2gpO1xuICAgICAgY29uc3Qgd29iYmxlID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSArIGYud29iYmxlUGhhc2UpICogNC41O1xuICAgICAgY29uc3QgbnggPSAtTWF0aC5zaW4ocHQuYW5nbGUpICogd29iYmxlO1xuICAgICAgY29uc3QgbnkgPSBNYXRoLmNvcyhwdC5hbmdsZSkgKiB3b2JibGU7XG4gICAgICBnLmZpbGxTdHlsZSgweGRjZmFmZiwgMC44NSk7XG4gICAgICBnLmZpbGxFbGxpcHNlKHB0LnggKyBueCwgcHQueSArIG55LCA2LCAzKTtcbiAgICB9XG5cbiAgICAvLyA1LiBIaWdobGlnaHQgcmluZyBhcm91bmQgc2VsZWN0ZWQgbmF0aW9uJ3MgbWFwIGxhbmRtYXJrXG4gICAgY29uc3Qgc2VsUG9zID1cbiAgICAgIHN0LnNlbGVjdGVkVGFyZ2V0ID09PSAndmFyZGFuaWEnXG4gICAgICAgID8gdGhpcy5kYW1WYXJkYW5pYVxuICAgICAgICA6IHN0LnNlbGVjdGVkVGFyZ2V0ID09PSAna2FlbG9yJ1xuICAgICAgICAgID8gdGhpcy5kYW1LYWVsb3JcbiAgICAgICAgICA6IHRoaXMucmljZVZpbGxhZ2U7XG4gICAgY29uc3QgcmluZ1B1bHNlID0gMC41NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0KTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZDRhODUzLCByaW5nUHVsc2UpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHNlbFBvcy54LCBzZWxQb3MueSwgMzQgKyByaW5nUHVsc2UgKiA1KTtcblxuICAgIC8vIDYuIFNlYXNvbmFsIFdlYXRoZXIgQXRtb3NwaGVyZSAoV2V0IE1vbnNvb24gcmFpbiB2cyBEcnkgZ29sZGVuIHN1biBoYXplKVxuICAgIGNvbnN0IHdnID0gdGhpcy53ZWF0aGVyR3JhcGhpY3M7XG4gICAgd2cuY2xlYXIoKTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKHN0LnNlYXNvbiA9PT0gJ3dldCcpIHtcbiAgICAgIHdnLmZpbGxTdHlsZSgweDE2NGE1NCwgMC4wOCk7XG4gICAgICB3Zy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICAgIHdnLmxpbmVTdHlsZSgxLjIsIDB4YzlmMmZmLCAwLjI0KTtcbiAgICAgIGZvciAoY29uc3QgZHJvcCBvZiB0aGlzLnJhaW5Ecm9wcykge1xuICAgICAgICBkcm9wLnggPSAoZHJvcC54ICsgZHJvcC5zcGVlZCAqIDAuMjUgKiBkdCAqIGFuaW1TY2FsZSkgJSAxO1xuICAgICAgICBkcm9wLnkgPSAoZHJvcC55ICsgZHJvcC5zcGVlZCAqIGR0ICogYW5pbVNjYWxlKSAlIDE7XG4gICAgICAgIGNvbnN0IHJ4ID0gZHJvcC54ICogdztcbiAgICAgICAgY29uc3QgcnkgPSBkcm9wLnkgKiBoO1xuICAgICAgICB3Zy5iZWdpblBhdGgoKTtcbiAgICAgICAgd2cubW92ZVRvKHJ4LCByeSk7XG4gICAgICAgIHdnLmxpbmVUbyhyeCArIGRyb3AubGVuICogMC4zNSwgcnkgKyBkcm9wLmxlbik7XG4gICAgICAgIHdnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZHJvdWdodEJvb3N0ID0gc3QuZHJvdWdodEZhY3RvciA8IDAuOSA/IDAuMTQgOiAwLjA4O1xuICAgICAgd2cuZmlsbFN0eWxlKDB4ZDk5YjM4LCBkcm91Z2h0Qm9vc3QpO1xuICAgICAgd2cuZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCYXNpbkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEJhc2luU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IENyaXNpc0V2ZW50LCBOYXRpb25JZCwgU2ltdWxhdGlvblN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGJ5SWQ8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gIHJldHVybiBlbCBhcyBUO1xufVxuXG5mdW5jdGlvbiB0cnVzdENvbG9yKHZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKHZhbCA+PSA2NSkgcmV0dXJuICcjMzhhODc4JztcbiAgaWYgKHZhbCA+PSA0MCkgcmV0dXJuICcjZTI5YjM4JztcbiAgcmV0dXJuICcjZDk1MzRmJztcbn1cblxuZnVuY3Rpb24gcmVsZWFzZURlc2NyaXB0b3IodmFsOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHZhbCAqIDEwMCk7XG4gIGlmIChwY3QgPD0gMzUpIHJldHVybiBgSG9hcmQgKCR7cGN0fSUpYDtcbiAgaWYgKHBjdCA+PSA3NSkgcmV0dXJuIGBGbG9vZCAoJHtwY3R9JSlgO1xuICByZXR1cm4gYEJhbGFuY2VkICgke3BjdH0lKWA7XG59XG5cbmV4cG9ydCBjbGFzcyBCYXNpblVJIHtcbiAgcHJpdmF0ZSByZWFkb25seSBzaW06IEJhc2luU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogQmFzaW5BdWRpbztcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVNb2JpbGVUYWI6IE5hdGlvbklkID0gJ3ZhcmRhbmlhJztcblxuICBwcml2YXRlIHJlYWRvbmx5IHRvcEJhciA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd0b3AtYmFyJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYm90dG9tRG9ja1dyYXAgPSBieUlkPEhUTUxFbGVtZW50PignYm90dG9tLWRvY2std3JhcCcpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCd0aXRsZS1vdmVybGF5Jyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3Jpc2lzT3ZlcmxheSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjcmlzaXMtb3ZlcmxheScpO1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZE92ZXJsYXkgPSBieUlkPEhUTUxFbGVtZW50PignZW5kLW92ZXJsYXknKTtcbiAgcHJpdmF0ZSByZWFkb25seSBldmVudEJhbm5lciA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdldmVudC1iYW5uZXInKTtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNlYXNvbkJhZGdlID0gYnlJZDxIVE1MRWxlbWVudD4oJ3NlYXNvbi1iYWRnZScpO1xuICBwcml2YXRlIHJlYWRvbmx5IHNlYXNvbkxhYmVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3NlYXNvbi1sYWJlbCcpO1xuICBwcml2YXRlIHJlYWRvbmx5IHNlYXNvblByb2dyZXNzRmlsbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdzZWFzb24tcHJvZ3Jlc3MtZmlsbCcpO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YWJpbGl0eVBpbGwgPSBieUlkPEhUTUxFbGVtZW50Pignc3RhYmlsaXR5LXBpbGwnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGFiaWxpdHlGaWxsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3N0YWJpbGl0eS1maWxsJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhYmlsaXR5VmFsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3N0YWJpbGl0eS12YWwnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBjcFZhbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdjcC12YWwnKTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3RhcnQgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlc3RhcnQnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5QYXVzZSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGF1c2UnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5TcGVlZCA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3BlZWQnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5TdGVwID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGVwJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlQmVzdFNjb3JlID0gYnlJZDxIVE1MRWxlbWVudD4oJ3RpdGxlLWJlc3Qtc2NvcmUnKTtcblxuICBwcml2YXRlIHJlYWRvbmx5IHNsaWRlclZhcmRhbmlhID0gYnlJZDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLXZhcmRhbmlhJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2xpZGVyS2FlbG9yID0gYnlJZDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWthZWxvcicpO1xuICBwcml2YXRlIHJlYWRvbmx5IHZhcmRhbmlhUmVsZWFzZUxhYmVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3ZhcmRhbmlhLXJlbGVhc2UtbGFiZWwnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBrYWVsb3JSZWxlYXNlTGFiZWwgPSBieUlkPEhUTUxFbGVtZW50Pigna2FlbG9yLXJlbGVhc2UtbGFiZWwnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5WYXJkYW5pYVNpbHQgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXZhcmRhbmlhLXNpbHQnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5WYXJkYW5pYUZpc2ggPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXZhcmRhbmlhLWZpc2gnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5LYWVsb3JTaWx0ID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1rYWVsb3Itc2lsdCcpO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkthZWxvckZpc2ggPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWthZWxvci1maXNoJyk7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBidG5JbmNlbnRpdmUgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWRpcGxvLWluY2VudGl2ZScpO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blNhbmN0aW9uID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1kaXBsby1zYW5jdGlvbicpO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk1lZGlhdGUgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWRpcGxvLW1lZGlhdGUnKTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGNyaXNpc1RpdGxlID0gYnlJZDxIVE1MRWxlbWVudD4oJ2NyaXNpcy10aXRsZScpO1xuICBwcml2YXRlIHJlYWRvbmx5IGNyaXNpc0Rlc2MgPSBieUlkPEhUTUxFbGVtZW50PignY3Jpc2lzLWRlc2MnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBjcmlzaXNDaG9pY2VzID0gYnlJZDxIVE1MRWxlbWVudD4oJ2NyaXNpcy1jaG9pY2VzJyk7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBlbmRFeWVicm93ID0gYnlJZDxIVE1MRWxlbWVudD4oJ2VuZC1leWVicm93Jyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kVGl0bGUgPSBieUlkPEhUTUxFbGVtZW50PignZW5kLXRpdGxlJyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kRGVzYyA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlbmQtZGVzYycpO1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZFN0YWJpbGl0eSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlbmQtc3RhYmlsaXR5Jyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kUmljZSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlbmQtcmljZScpO1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZEZpc2ggPSBieUlkPEhUTUxFbGVtZW50PignZW5kLWZpc2gnKTtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmRTY29yZSA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdlbmQtc2NvcmUnKTtcblxuICBjb25zdHJ1Y3RvcihzaW06IEJhc2luU2ltdWxhdGlvbiwgYXVkaW86IEJhc2luQXVkaW8pIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICAvLyBHYXRlIHN0YXJ0IGJ1dHRvbiB1bnRpbCBQaGFzZXIgc2NlbmUgZmluaXNoZXMgY3JlYXRlKClcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gdHJ1ZTtcblxuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuc2ltLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBmb2N1c05hdGlvbihuYXRpb246IE5hdGlvbklkKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNpbS5zZWxlY3RUYXJnZXQobmF0aW9uKTtcbiAgICB0aGlzLnNldE1vYmlsZVRhYihuYXRpb24pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNb2JpbGVUYWIobmF0aW9uOiBOYXRpb25JZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9iaWxlVGFiID0gbmF0aW9uO1xuICAgIGNvbnN0IHRhYnMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI21vYmlsZS10YWItYmFyIFtkYXRhLXRhYl0nKTtcbiAgICB0YWJzLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0LnRhYiA9PT0gbmF0aW9uKTtcbiAgICB9KTtcbiAgICAoWyd2YXJkYW5pYScsICdrYWVsb3InLCAnc2FtYXJyYSddIGFzIE5hdGlvbklkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGNhcmQtJHtpZH1gKTtcbiAgICAgIGNhcmQ/LmNsYXNzTGlzdC50b2dnbGUoJ21vYmlsZS1hY3RpdmUnLCBpZCA9PT0gbmF0aW9uKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheURpcGxvbWFjeSgpO1xuICAgICAgdGhpcy5zaW0uc3RhcnROZXdHYW1lKCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG5cbiAgICAvLyBBbGxvdyBFbnRlci9TcGFjZSBvbiB0aXRsZSBzY3JlZW4gdG8gc3RhcnQgaW1tZWRpYXRlbHlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHN0YXJ0QWN0aW9uKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnNpbS50b2dnbGVQYXVzZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5RGlwbG9tYWN5KCk7XG4gICAgICB0aGlzLnNpbS5zdGFydE5ld0dhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0udG9nZ2xlUGF1c2UoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaW0udG9nZ2xlU3BlZWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RlcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlYXNvbigpO1xuICAgICAgdGhpcy5zaW0uc3RlcFRvTmV4dFNlYXNvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gICAgfSk7XG5cbiAgICAvLyBEYW0gc2xpZGVyc1xuICAgIHRoaXMuc2xpZGVyVmFyZGFuaWEuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHYXRlKCk7XG4gICAgICB0aGlzLnNpbS5zZXRWYXJkYW5pYVJlbGVhc2UoTnVtYmVyKHRoaXMuc2xpZGVyVmFyZGFuaWEudmFsdWUpIC8gMTAwKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyS2FlbG9yLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5R2F0ZSgpO1xuICAgICAgdGhpcy5zaW0uc2V0S2FlbG9yUmVsZWFzZShOdW1iZXIodGhpcy5zbGlkZXJLYWVsb3IudmFsdWUpIC8gMTAwKTtcbiAgICB9KTtcblxuICAgIC8vIEdhdGUgJiBGaXNoIExhZGRlciB0b2dnbGVzXG4gICAgdGhpcy5idG5WYXJkYW5pYVNpbHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGbHVzaCgpO1xuICAgICAgdGhpcy5zaW0udG9nZ2xlVmFyZGFuaWFTaWx0R2F0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5WYXJkYW5pYUZpc2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHYXRlKCk7XG4gICAgICB0aGlzLnNpbS50b2dnbGVWYXJkYW5pYUZpc2hMYWRkZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuS2FlbG9yU2lsdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsdXNoKCk7XG4gICAgICB0aGlzLnNpbS50b2dnbGVLYWVsb3JTaWx0R2F0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5LYWVsb3JGaXNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5R2F0ZSgpO1xuICAgICAgdGhpcy5zaW0udG9nZ2xlS2FlbG9yRmlzaExhZGRlcigpO1xuICAgIH0pO1xuXG4gICAgLy8gRW52b3kgdGFyZ2V0IHNlbGVjdG9yXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50YXJnZXQtcGlsbCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0YXJnZXQgPSBidG4uZGF0YXNldC50YXJnZXQgYXMgTmF0aW9uSWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0VGFyZ2V0KHRhcmdldCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIE1vYmlsZSB0YWJzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJyNtb2JpbGUtdGFiLWJhciBbZGF0YS10YWJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHRhYiA9IGJ0bi5kYXRhc2V0LnRhYiBhcyBOYXRpb25JZCB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCF0YWIpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zZXRNb2JpbGVUYWIodGFiKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gRGlwbG9tYWN5IEFjdGlvbnNcbiAgICB0aGlzLmJ0bkluY2VudGl2ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNpbS5kZXBsb3lEaXBsb21hY3koJ2luY2VudGl2ZScpKSB0aGlzLmF1ZGlvLnBsYXlEaXBsb21hY3koKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU2FuY3Rpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5zaW0uZGVwbG95RGlwbG9tYWN5KCdzYW5jdGlvbicpKSB0aGlzLmF1ZGlvLnBsYXlEaXBsb21hY3koKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTWVkaWF0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNpbS5kZXBsb3lEaXBsb21hY3koJ21lZGlhdGUnKSkgdGhpcy5hdWRpby5wbGF5RGlwbG9tYWN5KCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zaW0ub24oJ3N0YXRlQ2hhbmdlZCcsIChzdGF0ZSkgPT4gdGhpcy5yZW5kZXIoc3RhdGUpKTtcblxuICAgIHRoaXMuc2ltLm9uKCdiYW5uZXInLCAodGV4dCkgPT4gdGhpcy5zaG93QmFubmVyKHRleHQpKTtcblxuICAgIHRoaXMuc2ltLm9uKCdzZWFzb25DaGFuZ2VkJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Vhc29uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNpbS5vbignY3Jpc2lzVHJpZ2dlcmVkJywgKGNyaXNpcykgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q3Jpc2lzKCk7XG4gICAgICB0aGlzLnJlbmRlckNyaXNpc01vZGFsKGNyaXNpcywgdGhpcy5zaW0uc3RhdGUuY29tbWlzc2lvbkNwKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdnYW1lT3ZlcicsICh2aWN0b3J5LCBzdGF0ZSkgPT4ge1xuICAgICAgaWYgKHZpY3RvcnkpIHRoaXMuYXVkaW8ucGxheVZpY3RvcnkoKTtcbiAgICAgIGVsc2UgdGhpcy5hdWRpby5wbGF5RGVmZWF0KCk7XG4gICAgICB0aGlzLnJlbmRlckVuZE1vZGFsKHN0YXRlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0Jhbm5lcih0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmV2ZW50QmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYmFubmVyVGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMuYmFubmVyVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDQ4MDApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDcmlzaXNNb2RhbChjcmlzaXM6IENyaXNpc0V2ZW50LCBjdXJyZW50Q3A6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY3Jpc2lzVGl0bGUudGV4dENvbnRlbnQgPSBjcmlzaXMudGl0bGU7XG4gICAgdGhpcy5jcmlzaXNEZXNjLnRleHRDb250ZW50ID0gY3Jpc2lzLmRlc2NyaXB0aW9uO1xuICAgIHRoaXMuY3Jpc2lzQ2hvaWNlcy5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgY2hvaWNlIG9mIGNyaXNpcy5jaG9pY2VzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2J0biBjcmlzaXMtY2hvaWNlLWJ0bic7XG4gICAgICBidG4uZGlzYWJsZWQgPSBjdXJyZW50Q3AgPCBjaG9pY2UuY29zdENwO1xuXG4gICAgICBjb25zdCBsZWZ0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBsZWZ0LmNsYXNzTmFtZSA9ICdjcmlzaXMtY2hvaWNlLW1haW4nO1xuXG4gICAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHRpdGxlLmNsYXNzTmFtZSA9ICdjcmlzaXMtY2hvaWNlLXRpdGxlJztcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gY2hvaWNlLmxhYmVsO1xuXG4gICAgICBjb25zdCBlZmZlY3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBlZmZlY3QuY2xhc3NOYW1lID0gJ2NyaXNpcy1jaG9pY2UtZWZmZWN0JztcbiAgICAgIGVmZmVjdC50ZXh0Q29udGVudCA9IGNob2ljZS5lZmZlY3RUZXh0O1xuXG4gICAgICBsZWZ0LmFwcGVuZCh0aXRsZSwgZWZmZWN0KTtcblxuICAgICAgY29uc3QgY29zdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNvc3QuY2xhc3NOYW1lID0gJ2NyaXNpcy1jaG9pY2UtY29zdCc7XG4gICAgICBjb3N0LnRleHRDb250ZW50ID0gY2hvaWNlLmNvc3RDcCA+IDAgPyBgJHtjaG9pY2UuY29zdENwfSBDUGAgOiAnRnJlZSc7XG5cbiAgICAgIGJ0bi5hcHBlbmQobGVmdCwgY29zdCk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5yZXNvbHZlQ3Jpc2lzKGNob2ljZS5pZCkpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEaXBsb21hY3koKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmNyaXNpc0Nob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVuZE1vZGFsKHN0YXRlOiBTaW11bGF0aW9uU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmVuZEV5ZWJyb3cudGV4dENvbnRlbnQgPSBzdGF0ZS52aWN0b3J5XG4gICAgICA/ICc1LVllYXIgVHJhbnNib3VuZGFyeSBUcmVhdHkgQ29tcGxldGUnXG4gICAgICA6ICdSaXZlciBDb21taXNzaW9uIEVtZXJnZW5jeSBEaXNzb2x1dGlvbic7XG4gICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IHN0YXRlLnZpY3RvcnkgPyAnQmFzaW4gUGFjdCBSYXRpZmllZCcgOiAnVHJlYXR5IENvbGxhcHNlZCc7XG4gICAgdGhpcy5lbmREZXNjLnRleHRDb250ZW50ID0gc3RhdGUuZW5kUmVhc29uO1xuICAgIHRoaXMuZW5kU3RhYmlsaXR5LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0ZS50cmVhdHlTdGFiaWxpdHkpfSVgO1xuICAgIHRoaXMuZW5kUmljZS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUucmljZVlpZWxkKX0lYDtcbiAgICB0aGlzLmVuZEZpc2gudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmZpc2hIZWFsdGgpfSVgO1xuICAgIHRoaXMuZW5kU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zY29yZX0gKEJlc3QgJHtzdGF0ZS5oaWdoU2NvcmV9KWA7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHM6IFNpbXVsYXRpb25TdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzT3ZlciA9IHMuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMudG9wQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuICAgIHRoaXMuYm90dG9tRG9ja1dyYXAuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgdGhpcy5jcmlzaXNPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcgfHwgIXMuYWN0aXZlQ3Jpc2lzKTtcbiAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzT3Zlcik7XG5cbiAgICBpZiAocy5oaWdoU2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdFNjb3JlLnRleHRDb250ZW50ID0gYEJlc3QgVHJlYXR5IFNjb3JlOiAke3MuaGlnaFNjb3JlfWA7XG4gICAgICB0aGlzLnRpdGxlQmVzdFNjb3JlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIGlmIChpc1RpdGxlKSByZXR1cm47XG5cbiAgICAvLyBUb3AgQmFyXG4gICAgY29uc3Qgc2Vhc29uTmFtZSA9IHMuc2Vhc29uID09PSAnd2V0JyA/ICdXZXQgTW9uc29vbicgOiAnRHJ5IFNlYXNvbic7XG4gICAgdGhpcy5zZWFzb25MYWJlbC50ZXh0Q29udGVudCA9IGBZZWFyICR7cy55ZWFyfS81IFx1MDBCNyAke3NlYXNvbk5hbWV9YDtcbiAgICB0aGlzLnNlYXNvbkJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ2RyeScsIHMuc2Vhc29uID09PSAnZHJ5Jyk7XG4gICAgdGhpcy5zZWFzb25Qcm9ncmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHMuc2Vhc29uUHJvZ3Jlc3MgKiAxMDApfSVgO1xuXG4gICAgY29uc3Qgc3RhYiA9IE1hdGgucm91bmQocy50cmVhdHlTdGFiaWxpdHkpO1xuICAgIHRoaXMuc3RhYmlsaXR5VmFsLnRleHRDb250ZW50ID0gYCR7c3RhYn0lYDtcbiAgICB0aGlzLnN0YWJpbGl0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtzdGFifSVgO1xuICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSB0cnVzdENvbG9yKHN0YWIpO1xuICAgIHRoaXMuc3RhYmlsaXR5UGlsbC5jbGFzc05hbWUgPSBgc3RhdC1waWxsICR7c3RhYiA+PSA2NSA/ICdnb29kJyA6IHN0YWIgPj0gNDAgPyAnd2FybicgOiAnZGFuZ2VyJ31gO1xuXG4gICAgdGhpcy5jcFZhbC50ZXh0Q29udGVudCA9IGAke01hdGguZmxvb3Iocy5jb21taXNzaW9uQ3ApfSBDUGA7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHMucGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSBgJHtzLnNwZWVkTXVsdGlwbGllcn14YDtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNdXRlZCcgOiAnU291bmQgT24nO1xuXG4gICAgLy8gVHJ1c3QgYmFycyAmIGNhcmQgaGlnaGxpZ2h0c1xuICAgIChbJ3ZhcmRhbmlhJywgJ2thZWxvcicsICdzYW1hcnJhJ10gYXMgTmF0aW9uSWRbXSkuZm9yRWFjaCgoaWQpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IE1hdGgucm91bmQocy5uYXRpb25zW2lkXS50cnVzdCk7XG4gICAgICBjb25zdCBmaWxsID0gYnlJZDxIVE1MRWxlbWVudD4oYHRydXN0LSR7aWR9LWZpbGxgKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gYnlJZDxIVE1MRWxlbWVudD4oYHRydXN0LSR7aWR9LXZhbGApO1xuICAgICAgZmlsbC5zdHlsZS53aWR0aCA9IGAke3ZhbH0lYDtcbiAgICAgIGZpbGwuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gdHJ1c3RDb2xvcih2YWwpO1xuICAgICAgbGFiZWwudGV4dENvbnRlbnQgPSBgJHt2YWx9JWA7XG5cbiAgICAgIGNvbnN0IGNhcmQgPSBieUlkPEhUTUxFbGVtZW50PihgY2FyZC0ke2lkfWApO1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHRlZCcsIHMuc2VsZWN0ZWRUYXJnZXQgPT09IGlkKTtcbiAgICAgIGNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnbW9iaWxlLWFjdGl2ZScsIHRoaXMuYWN0aXZlTW9iaWxlVGFiID09PSBpZCk7XG4gICAgfSk7XG5cbiAgICAvLyBHYXVnZXNcbiAgICBieUlkPEhUTUxFbGVtZW50PignaHlkcm8tdmFsJykudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuaHlkcm9PdXRwdXQpfSBNV2A7XG4gICAgYnlJZDxIVE1MRWxlbWVudD4oJ3Jlc2Vydm9pci12YWwnKS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQocy5yZXNlcnZvaXJMZXZlbCl9JWA7XG4gICAgYnlJZDxIVE1MRWxlbWVudD4oJ21pZGZsb3ctdmFsJykudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMubWlkc3RyZWFtRmxvdyl9JWA7XG4gICAgYnlJZDxIVE1MRWxlbWVudD4oJ2Zpc2gtdmFsJykudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuZmlzaEhlYWx0aCl9JWA7XG5cbiAgICBjb25zdCBzYWxFbCA9IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdzYWxpbml0eS12YWwnKTtcbiAgICBzYWxFbC50ZXh0Q29udGVudCA9IGAke3Muc2FsaW5pdHkudG9GaXhlZCgxKX0gcHB0YDtcbiAgICBzYWxFbC5zdHlsZS5jb2xvciA9IHMuc2FsaW5pdHkgPj0gMTUgPyAnI2ZmNzY3MycgOiBzLnNhbGluaXR5ID49IDExID8gJyNmNWI5NWInIDogJyM2N2UwYTMnO1xuXG4gICAgY29uc3QgcmljZUVsID0gYnlJZDxIVE1MRWxlbWVudD4oJ3JpY2UtdmFsJyk7XG4gICAgcmljZUVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzLnJpY2VZaWVsZCl9JWA7XG4gICAgcmljZUVsLnN0eWxlLmNvbG9yID0gcy5yaWNlWWllbGQgPCA0NSA/ICcjZmY3NjczJyA6IHMucmljZVlpZWxkIDwgNjUgPyAnI2Y1Yjk1YicgOiAnIzY3ZTBhMyc7XG5cbiAgICAvLyBTbGlkZXJzICYgdG9nZ2xlc1xuICAgIHRoaXMuc2xpZGVyVmFyZGFuaWEudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSAqIDEwMCkpO1xuICAgIHRoaXMudmFyZGFuaWFSZWxlYXNlTGFiZWwudGV4dENvbnRlbnQgPSByZWxlYXNlRGVzY3JpcHRvcihzLmNvbnRyb2xzLnZhcmRhbmlhUmVsZWFzZSk7XG5cbiAgICB0aGlzLnNsaWRlckthZWxvci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHMuY29udHJvbHMua2FlbG9yUmVsZWFzZSAqIDEwMCkpO1xuICAgIHRoaXMua2FlbG9yUmVsZWFzZUxhYmVsLnRleHRDb250ZW50ID0gcmVsZWFzZURlc2NyaXB0b3Iocy5jb250cm9scy5rYWVsb3JSZWxlYXNlKTtcblxuICAgIHRoaXMuYnRuVmFyZGFuaWFTaWx0LnRleHRDb250ZW50ID0gYFNpbHQgR2F0ZTogJHtzLmNvbnRyb2xzLnZhcmRhbmlhU2lsdEdhdGUgPyAnT3BlbicgOiAnQ2xvc2VkJ31gO1xuICAgIHRoaXMuYnRuVmFyZGFuaWFTaWx0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMuY29udHJvbHMudmFyZGFuaWFTaWx0R2F0ZSk7XG5cbiAgICB0aGlzLmJ0blZhcmRhbmlhRmlzaC50ZXh0Q29udGVudCA9IGBGaXNoIExhZGRlcjogJHtzLmNvbnRyb2xzLnZhcmRhbmlhRmlzaExhZGRlciA/ICdPbicgOiAnT2ZmJ31gO1xuICAgIHRoaXMuYnRuVmFyZGFuaWFGaXNoLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMuY29udHJvbHMudmFyZGFuaWFGaXNoTGFkZGVyKTtcblxuICAgIHRoaXMuYnRuS2FlbG9yU2lsdC50ZXh0Q29udGVudCA9IGBTaWx0IEZsdXNoOiAke3MuY29udHJvbHMua2FlbG9yU2lsdEdhdGUgPyAnT3BlbicgOiAnQ2xvc2VkJ31gO1xuICAgIHRoaXMuYnRuS2FlbG9yU2lsdC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzLmNvbnRyb2xzLmthZWxvclNpbHRHYXRlKTtcblxuICAgIHRoaXMuYnRuS2FlbG9yRmlzaC50ZXh0Q29udGVudCA9IGBGaXNoIExhZGRlcjogJHtzLmNvbnRyb2xzLmthZWxvckZpc2hMYWRkZXIgPyAnT24nIDogJ09mZid9YDtcbiAgICB0aGlzLmJ0bkthZWxvckZpc2guY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5jb250cm9scy5rYWVsb3JGaXNoTGFkZGVyKTtcblxuICAgIC8vIFRhcmdldCBwaWxscyAmIERpcGxvbWFjeSBidXR0b25zXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50YXJnZXQtcGlsbCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQudGFyZ2V0ID09PSBzLnNlbGVjdGVkVGFyZ2V0KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGxvY2tlZCA9IEJvb2xlYW4ocy5hY3RpdmVDcmlzaXMpIHx8ICFpc1BsYXlpbmc7XG4gICAgdGhpcy5idG5JbmNlbnRpdmUuZGlzYWJsZWQgPSBsb2NrZWQgfHwgcy5jb21taXNzaW9uQ3AgPCAyMDtcbiAgICB0aGlzLmJ0blNhbmN0aW9uLmRpc2FibGVkID0gbG9ja2VkIHx8IHMuY29tbWlzc2lvbkNwIDwgMTU7XG4gICAgdGhpcy5idG5NZWRpYXRlLmRpc2FibGVkID0gbG9ja2VkIHx8IHMuY29tbWlzc2lvbkNwIDwgMjU7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtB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TUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsS0FBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQTtBQUFBLElBQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxLQUFNLEdBQUcsS0FBSztBQUFBO0FBQUEsRUFDckI7QUFFQSxNQUFNLHNCQUFnQztBQUFBLElBQ3BDO0FBQUEsTUFDRSxFQUFFLEdBQUcsS0FBTSxHQUFHLEtBQUs7QUFBQSxNQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxNQUNuQixFQUFFLEdBQUcsS0FBTSxHQUFHLEtBQUs7QUFBQSxNQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNyQjtBQUFBLElBQ0E7QUFBQSxNQUNFLEVBQUUsR0FBRyxLQUFNLEdBQUcsS0FBSztBQUFBLE1BQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLE1BQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLE1BQ25CLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ3JCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsRUFBRSxHQUFHLEtBQU0sR0FBRyxLQUFLO0FBQUEsTUFDbkIsRUFBRSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUEsTUFDbkIsRUFBRSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUEsTUFDbkIsRUFBRSxHQUFHLE1BQU0sR0FBRyxJQUFLO0FBQUEsSUFDckI7QUFBQSxJQUNBO0FBQUEsTUFDRSxFQUFFLEdBQUcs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LEtBQUssTUFBTSxFQUFFLFlBQVk7QUFBQSxZQUN2QyxjQUFjLEVBQUUsZUFBZSxFQUFFLGFBQWEsS0FBSztBQUFBLFVBQ3JEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBdUI7QUFDekIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEdBQUcsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLElBQUksSUFBSTtBQUFBLFFBQ25CO0FBQ0EsV0FBRyxPQUFPLElBQUksS0FBSztBQUFBLE1BQ3JCO0FBQUEsTUFDQSxRQUFjO0FBQ1osWUFBSSxVQUFVLElBQUk7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsU0FBZTtBQUNiLFlBQUksVUFBVSxLQUFLO0FBQUEsTUFDckI7QUFBQSxNQUNBLFlBQWtCO0FBQ2hCLFlBQUksYUFBYTtBQUFBLE1BQ25CO0FBQUEsTUFDQSxVQUFnQjtBQUNkLFlBQUksYUFBYTtBQUFBLE1BQ25CO0FBQUEsTUFDQSxhQUFtQjtBQUNqQixZQUFJLGlCQUFpQjtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxtQkFBbUIsT0FBcUI7QUFDdEMsWUFBSSxtQkFBbUIsS0FBSztBQUFBLE1BQzlCO0FBQUEsTUFDQSxpQkFBaUIsT0FBcUI7QUFDcEMsWUFBSSxpQkFBaUIsS0FBSztBQUFBLE1BQzVCO0FBQUEsTUFDQSxvQkFBMEI7QUFDeEIsWUFBSSxrQkFBa0I7QUFBQSxNQUN4QjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJsb2NhbCIsICJwIiwgInMiLCAiUGhhc2VyIl0KfQo=

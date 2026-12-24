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
  var SoundEngine = class {
    mgr;
    bgmLoaded = false;
    bgmStarted = false;
    lastSfxTime = {};
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.6,
        muteStorageKey: "thermal_transit_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        this.mgr.load({ bgm: "assets/audio/bgm_urban.mp3" }).then(({ loaded }) => {
          if (loaded.includes("bgm") && !this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    play(kind) {
      if (this.mgr.isMuted()) return;
      const ctx = this.mgr.context;
      const bus = this.mgr.sfxGain;
      if (!ctx || !bus || ctx.state !== "running") return;
      const nowMs = performance.now();
      if (nowMs - (this.lastSfxTime[kind] ?? 0) < 45) return;
      this.lastSfxTime[kind] = nowMs;
      const t = ctx.currentTime;
      switch (kind) {
        case "uiClick":
          this.tone(ctx, bus, "triangle", 620, 840, t, 0.055, 0.14);
          break;
        case "place":
          this.tone(ctx, bus, "triangle", 320, 480, t, 0.09, 0.22);
          this.tone(ctx, bus, "sine", 640, 720, t + 0.04, 0.09, 0.14);
          break;
        case "rail":
          this.tone(ctx, bus, "square", 880, 1240, t, 0.04, 0.08);
          this.tone(ctx, bus, "triangle", 440, 660, t + 0.025, 0.08, 0.18);
          break;
        case "park":
          this.tone(ctx, bus, "sine", 392, 523.25, t, 0.12, 0.18);
          this.tone(ctx, bus, "sine", 523.25, 659.25, t + 0.06, 0.15, 0.16);
          break;
        case "roof":
          this.tone(ctx, bus, "sine", 740, 1180, t, 0.14, 0.16);
          this.tone(ctx, bus, "triangle", 1180, 1480, t + 0.05, 0.12, 0.1);
          break;
        case "demolish":
          this.tone(ctx, bus, "sawtooth", 180, 72, t, 0.16, 0.2);
          this.noiseBurst(ctx, bus, t, 0.12, 0.14, 900);
          break;
        case "repair":
          this.tone(ctx, bus, "triangle", 440, 554, t, 0.09, 0.18);
          this.tone(ctx, bus, "triangle", 554, 880, t + 0.07, 0.14, 0.2);
          break;
        case "thermalOn":
          this.tone(ctx, bus, "sine", 280, 860, t, 0.16, 0.16);
          this.tone(ctx, bus, "triangle", 560, 1120, t + 0.05, 0.12, 0.09);
          break;
        case "thermalOff":
          this.tone(ctx, bus, "sine", 760, 300, t, 0.14, 0.15);
          break;
        case "tramChime":
          this.tone(ctx, bus, "sine", 784, 784, t, 0.14, 0.12);
          this.tone(ctx, bus, "sine", 1046.5, 1046.5, t + 0.11, 0.22, 0.13);
          break;
        case "heatSpike":
          this.tone(ctx, bus, "sawtooth", 240, 195, t, 0.22, 0.16);
          this.tone(ctx, bus, "sawtooth", 240, 195, t + 0.26, 0.26, 0.16);
          break;
        case "brownout":
          this.tone(ctx, bus, "sawtooth", 160, 58, t, 0.28, 0.18);
          break;
        case "boom":
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            this.tone(ctx, bus, "triangle", freq, freq, t + i * 0.07, 0.24, 0.18);
          });
          break;
        case "victory":
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
            this.tone(ctx, bus, "triangle", freq, freq, t + i * 0.09, 0.35, 0.22);
          });
          break;
        case "error":
          this.tone(ctx, bus, "square", 210, 165, t, 0.11, 0.12);
          break;
      }
    }
    tone(ctx, dest, type, f0, f1, start, dur, peak) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, start);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
      }
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.015, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(1e-4, start + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
    noiseBurst(ctx, dest, start, dur, peak, cutoff) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peak, start);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(start);
    }
  };

  // src/constants.ts
  var GRID_SIZE = 14;
  var TILE_W = 84;
  var TILE_H = 42;
  var STARTING_BUDGET = 2400;
  var GOAL_WALKABILITY = 80;
  var GOAL_TEMP = 31.5;
  var GOAL_EMISSIONS = 35;
  var BASE_AMBIENT_TEMP = 31;
  var HEAT_SPIKE_BONUS = 6.5;
  var HEAT_SPIKE_INTERVAL = 36;
  var HEAT_SPIKE_DURATION = 11;
  var BROWNOUT_THRESHOLD = 41.5;
  var SCORCH_THRESHOLD = 40.5;
  var TAX_INTERVAL = 5;
  var SUBSIDY_COOLDOWN = 28;
  var SUBSIDY_GRANT = 250;
  var TILE_HEAT_OFFSET = {
    vacant: 1,
    road: 5.5,
    parking: 9.2,
    commercial: 4.8,
    residential: 2.6,
    mixed_use: 1.2,
    park: -6.8,
    rail: 0.4,
    station: 0
  };
  var TILE_LABELS = {
    vacant: "Vacant Urban Lot",
    road: "Arterial Road",
    parking: "Paved Parking Lot",
    commercial: "Commercial Office Block",
    residential: "Car-Dependent Housing",
    mixed_use: "Mixed-Use Eco Housing",
    park: "Permeable Tree Park",
    rail: "Light-Rail Corridor",
    station: "Light-Rail Transit Hub"
  };
  var TOOLS = [
    {
      id: "rail",
      name: "Light Rail",
      shortName: "Rail",
      cost: 60,
      hotkey: "1",
      description: "Lay sleek light-rail tracks (works on vacant lots & over roads)",
      accent: "#38bdf8"
    },
    {
      id: "station",
      name: "Transit Hub",
      shortName: "Station",
      cost: 180,
      hotkey: "2",
      description: "Connect 2+ hubs with rail to launch trams & slash emissions",
      accent: "#2dd4bf"
    },
    {
      id: "mixed_use",
      name: "Mixed-Use",
      shortName: "Housing",
      cost: 140,
      hotkey: "3",
      description: "Walkable housing + retail; thrives near stations & parks",
      accent: "#fbbf24"
    },
    {
      id: "park",
      name: "Tree Park",
      shortName: "Park",
      cost: 90,
      hotkey: "4",
      description: "Permeable canopy park; radiates strong cooling to nearby blocks",
      accent: "#4ade80"
    },
    {
      id: "cool_roof",
      name: "Cool Roof",
      shortName: "Cool Roof",
      cost: 75,
      hotkey: "5",
      description: "Reflective solar roof retrofit (-5.5\xB0C & prevents brownouts)",
      accent: "#e2e8f0"
    },
    {
      id: "demolish",
      name: "Clear Asphalt",
      shortName: "Clear",
      cost: 40,
      hotkey: "6",
      description: "Remove heat-trapping parking lots or clear unwanted tiles",
      accent: "#fb7185"
    },
    {
      id: "repair",
      name: "Grid Repair",
      shortName: "Repair",
      cost: 70,
      hotkey: "7",
      description: "Restore browned-out buildings or fix scorched rail tracks",
      accent: "#f97316"
    }
  ];
  var TOOL_MAP = Object.fromEntries(
    TOOLS.map((t) => [t.id, t])
  );
  function tempToThermalRGB(temp) {
    const t = Math.max(0, Math.min(1, (temp - 22) / 26));
    const stops = [
      [0, 29, 78, 216],
      [0.26, 16, 185, 129],
      [0.5, 250, 204, 21],
      [0.74, 249, 115, 22],
      [0.92, 239, 68, 68],
      [1, 255, 45, 145]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const f = (t - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1] + (b[1] - a[1]) * f),
          Math.round(a[2] + (b[2] - a[2]) * f),
          Math.round(a[3] + (b[3] - a[3]) * f)
        ];
      }
    }
    return [255, 45, 145];
  }

  // src/renderer.ts
  var IsometricRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    // Camera state
    camX = 0;
    camY = 0;
    zoom = 1;
    // Thermal blend (0 = street view, 1 = full thermal infrared overlay)
    thermalBlend = 0;
    hoveredTile = null;
    selectedTool = "rail";
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.resize();
      this.centerCamera();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    centerCamera() {
      const centerIso = this.gridToWorld((GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2);
      this.camX = centerIso.x;
      this.camY = centerIso.y - 10;
      const boardPixelW = GRID_SIZE * TILE_W + 140;
      const boardPixelH = GRID_SIZE * TILE_H + 220;
      const fitZoom = Math.min(this.width / boardPixelW, this.height / boardPixelH);
      this.zoom = Math.max(0.58, Math.min(1.22, fitZoom * 1.05));
    }
    gridToWorld(gx, gy) {
      return {
        x: (gx - gy) * (TILE_W * 0.5),
        y: (gx + gy) * (TILE_H * 0.5)
      };
    }
    worldToScreen(wx, wy) {
      return {
        x: (wx - this.camX) * this.zoom + this.width * 0.5,
        y: (wy - this.camY) * this.zoom + this.height * 0.5
      };
    }
    screenToGrid(sx, sy) {
      const wx = (sx - this.width * 0.5) / this.zoom + this.camX;
      const wy = (sy - this.height * 0.5) / this.zoom + this.camY;
      const halfW = TILE_W * 0.5;
      const halfH = TILE_H * 0.5;
      const gx = Math.floor((wx / halfW + wy / halfH) * 0.5);
      const gy = Math.floor((wy / halfH - wx / halfW) * 0.5);
      if (gx >= 0 && gy >= 0 && gx < GRID_SIZE && gy < GRID_SIZE) {
        return { x: gx, y: gy };
      }
      return null;
    }
    render(sim, thermalTarget, dt) {
      const target = thermalTarget ? 1 : 0;
      this.thermalBlend += (target - this.thermalBlend) * Math.min(1, dt * 7.5);
      if (Math.abs(this.thermalBlend - target) < 5e-3) this.thermalBlend = target;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, sim);
      ctx.save();
      ctx.translate(this.width * 0.5, this.height * 0.5);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.camX, -this.camY);
      this.drawCitySlab(ctx);
      for (let sum = 0; sum <= (GRID_SIZE - 1) * 2; sum++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const y = sum - x;
          if (y < 0 || y >= GRID_SIZE) continue;
          const tile = sim.grid[y][x];
          this.drawTile(ctx, sim, tile);
        }
      }
      this.drawCars(ctx, sim);
      this.drawTrams(ctx, sim);
      if (this.thermalBlend > 0.01) {
        this.drawThermalOverlay(ctx, sim, this.thermalBlend);
      }
      if (this.hoveredTile) {
        const ht = sim.getTile(this.hoveredTile.x, this.hoveredTile.y);
        if (ht) {
          this.drawHoverHighlight(ctx, ht);
        }
      }
      this.drawParticles(ctx, sim);
      this.drawFloatingTexts(ctx, sim);
      ctx.restore();
      if (sim.heatSpikeActive) {
        const pulse = 0.12 + 0.08 * Math.sin(sim.simTime * 5.2);
        const grad = ctx.createRadialGradient(
          this.width * 0.5,
          this.height * 0.5,
          Math.min(this.width, this.height) * 0.3,
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.72
        );
        grad.addColorStop(0, "rgba(249, 115, 22, 0)");
        grad.addColorStop(1, `rgba(239, 68, 68, ${pulse})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (this.thermalBlend > 0.05) {
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.42 * this.thermalBlend})`;
        ctx.lineWidth = 2;
        const m = 18;
        const b = 18;
        ctx.beginPath();
        ctx.moveTo(m, m + b);
        ctx.lineTo(m, m);
        ctx.lineTo(m + b, m);
        ctx.moveTo(this.width - m - b, m);
        ctx.lineTo(this.width - m, m);
        ctx.lineTo(this.width - m, m + b);
        ctx.moveTo(m, this.height - m - b);
        ctx.lineTo(m, this.height - m);
        ctx.lineTo(m + b, this.height - m);
        ctx.moveTo(this.width - m - b, this.height - m);
        ctx.lineTo(this.width - m, this.height - m);
        ctx.lineTo(this.width - m, this.height - m - b);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawBackdrop(ctx, sim) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      if (this.thermalBlend > 0.5) {
        grad.addColorStop(0, "#070b16");
        grad.addColorStop(1, "#0f172a");
      } else if (sim.heatSpikeActive) {
        grad.addColorStop(0, "#2a2224");
        grad.addColorStop(1, "#1d2730");
      } else {
        grad.addColorStop(0, "#162836");
        grad.addColorStop(1, "#1e3a44");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = this.thermalBlend > 0.5 ? "rgba(56, 189, 248, 0.08)" : "rgba(148, 210, 189, 0.07)";
      const step = 36;
      for (let y = 18; y < this.height; y += step) {
        for (let x = 18; x < this.width; x += step) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    drawCitySlab(ctx) {
      const top = this.gridToWorld(0, 0);
      const right = this.gridToWorld(GRID_SIZE, 0);
      const bottom = this.gridToWorld(GRID_SIZE, GRID_SIZE);
      const left = this.gridToWorld(0, GRID_SIZE);
      const depth = 22;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(bottom.x, bottom.y + depth);
      ctx.lineTo(left.x, left.y + depth);
      ctx.closePath();
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bottom.x, bottom.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(right.x, right.y + depth);
      ctx.lineTo(bottom.x, bottom.y + depth);
      ctx.closePath();
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.strokeStyle = "rgba(148, 210, 189, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawTile(ctx, sim, tile) {
      const p = this.gridToWorld(tile.x, tile.y);
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      let groundFill = "#8aa88b";
      if (tile.type === "road") groundFill = "#3b424d";
      else if (tile.type === "parking") groundFill = "#313742";
      else if (tile.type === "park") groundFill = "#3f9b5e";
      else if (tile.type === "commercial") groundFill = "#64748b";
      else if (tile.type === "residential") groundFill = "#789879";
      else if (tile.type === "mixed_use") groundFill = "#5da47a";
      else if (tile.type === "rail") groundFill = tile.overRoad ? "#3b424d" : "#6c8d7a";
      else if (tile.type === "station") groundFill = "#4b6875";
      this.fillDiamond(ctx, p.x, p.y, hw, hh, groundFill, "rgba(15, 23, 42, 0.28)");
      const popScale = tile.buildAnim > 0 ? 1 + Math.sin(tile.buildAnim * Math.PI) * 0.12 : 1;
      ctx.save();
      if (popScale !== 1) {
        ctx.translate(p.x, p.y + hh);
        ctx.scale(1, popScale);
        ctx.translate(-p.x, -(p.y + hh));
      }
      switch (tile.type) {
        case "vacant":
          this.drawVacantDetails(ctx, p.x, p.y, tile);
          break;
        case "road":
          this.drawRoadDetails(ctx, sim, tile, p.x, p.y);
          break;
        case "parking":
          this.drawParkingLot(ctx, p.x, p.y, tile);
          break;
        case "park":
          this.drawPark(ctx, p.x, p.y, tile);
          break;
        case "commercial":
          this.drawCommercial(ctx, p.x, p.y, tile, sim.boomActive);
          break;
        case "residential":
          this.drawResidential(ctx, p.x, p.y, tile);
          break;
        case "mixed_use":
          this.drawMixedUse(ctx, p.x, p.y, tile, sim.boomActive);
          break;
        case "rail":
          if (tile.overRoad) {
            this.drawRoadDetails(ctx, sim, tile, p.x, p.y);
          }
          this.drawRailTrack(ctx, sim, tile, p.x, p.y);
          break;
        case "station":
          this.drawRailTrack(ctx, sim, tile, p.x, p.y);
          this.drawStation(ctx, p.x, p.y, tile);
          break;
      }
      ctx.restore();
      if (tile.brownout) {
        const blink = 0.55 + 0.45 * Math.sin(sim.simTime * 8 + tile.x);
        this.drawStatusBadge(ctx, p.x, p.y - 26, "\u26A1", `rgba(251, 191, 36, ${blink})`, "#78350f");
      } else if (tile.scorched) {
        const blink = 0.6 + 0.4 * Math.sin(sim.simTime * 9 + tile.y);
        this.drawStatusBadge(ctx, p.x, p.y - 12, "\u{1F525}", `rgba(249, 115, 22, ${blink})`, "#7c2d12");
      }
    }
    fillDiamond(ctx, x, y, hw, hh, fill, stroke) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + hw, y + hh);
      ctx.lineTo(x, y + hh * 2);
      ctx.lineTo(x - hw, y + hh);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    drawIsoBox(ctx, cx, cy, rx, ry, height, topColor, leftColor, rightColor, strokeColor = "rgba(15, 23, 42, 0.35)") {
      const topY = cy - height;
      ctx.beginPath();
      ctx.moveTo(cx - rx, topY);
      ctx.lineTo(cx, topY + ry);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.fillStyle = leftColor;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + rx, topY);
      ctx.lineTo(cx, topY + ry);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx + rx, cy);
      ctx.closePath();
      ctx.fillStyle = rightColor;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, topY - ry);
      ctx.lineTo(cx + rx, topY);
      ctx.lineTo(cx, topY + ry);
      ctx.lineTo(cx - rx, topY);
      ctx.closePath();
      ctx.fillStyle = topColor;
      ctx.fill();
      ctx.stroke();
    }
    drawVacantDetails(ctx, x, y, tile) {
      const cy = y + TILE_H * 0.5;
      ctx.fillStyle = "rgba(54, 102, 66, 0.45)";
      const off = (tile.variant - 1.5) * 6;
      ctx.beginPath();
      ctx.ellipse(x + off, cy, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRoadDetails(ctx, sim, tile, x, y) {
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      const cx = x;
      const cy = y + hh;
      this.fillDiamond(ctx, x, y + 2, hw - 4, hh - 2, "#47505e");
      ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      const dirs = [
        [1, 0, x + hw * 0.5, y + hh * 1.5],
        [-1, 0, x - hw * 0.5, y + hh * 0.5],
        [0, 1, x - hw * 0.5, y + hh * 1.5],
        [0, -1, x + hw * 0.5, y + hh * 0.5]
      ];
      for (const [dx, dy, ex, ey] of dirs) {
        const nb = sim.getTile(tile.x + dx, tile.y + dy);
        if (nb && sim.isRoadTraversable(nb)) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }
    drawParkingLot(ctx, x, y, tile) {
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      this.fillDiamond(ctx, x, y + 2, hw - 3, hh - 1.5, "#272c35", "#1e293b");
      ctx.strokeStyle = "rgba(226, 232, 240, 0.42)";
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        const ox = x + i * 10;
        const oy = y + hh + i * 5;
        ctx.beginPath();
        ctx.moveTo(ox - 10, oy + 5);
        ctx.lineTo(ox + 10, oy - 5);
        ctx.stroke();
      }
      const parkedColors = ["#cbd5e1", "#94a3b8", "#f87171", "#60a5fa"];
      for (let i = 0; i < 2; i++) {
        const px = x + (i === 0 ? -11 : 10);
        const py = y + hh + (i === 0 ? -2 : 3);
        ctx.fillStyle = parkedColors[(tile.variant + i) % parkedColors.length];
        ctx.beginPath();
        ctx.ellipse(px, py, 6, 3.2, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(15, 23, 42, 0.4)";
        ctx.fillRect(px - 2, py - 2, 4, 2);
      }
    }
    drawPark(ctx, x, y, tile) {
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      const cy = y + hh;
      this.fillDiamond(ctx, x, y + 2, hw - 4, hh - 2, "#47b86e");
      ctx.fillStyle = tile.variant % 2 === 0 ? "#38bdf8" : "#d6d3c4";
      ctx.beginPath();
      ctx.ellipse(x + 2, cy + 2, 11, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      const treePositions = [
        { dx: -13, dy: -2, r: 9.5, c: "#22c55e", top: "#86efac" },
        { dx: 12, dy: -4, r: 8.5, c: "#16a34a", top: "#4ade80" },
        { dx: -1, dy: -9, r: 10.5, c: "#15803d", top: "#4ade80" }
      ];
      for (const tr of treePositions) {
        const tx = x + tr.dx;
        const ty = cy + tr.dy;
        ctx.fillStyle = "rgba(15, 40, 25, 0.28)";
        ctx.beginPath();
        ctx.ellipse(tx + 3, ty + 6, tr.r * 0.9, tr.r * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#78350f";
        ctx.fillRect(tx - 1.5, ty - 2, 3, 7);
        ctx.fillStyle = tr.c;
        ctx.beginPath();
        ctx.arc(tx, ty - 6, tr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tr.top;
        ctx.beginPath();
        ctx.arc(tx - 2.2, ty - 8.5, tr.r * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawCommercial(ctx, x, y, tile, boomActive) {
      const cy = y + TILE_H * 0.5;
      const h = 34 + tile.variant * 7;
      const dim = tile.brownout;
      const topColor = tile.coolRoof ? "#f8fafc" : dim ? "#334155" : "#475569";
      const leftColor = dim ? "#1e293b" : "#64748b";
      const rightColor = dim ? "#0f172a" : "#3b4b61";
      this.drawIsoBox(ctx, x, cy + 4, 24, 12, h, topColor, leftColor, rightColor);
      const winColor = dim ? "rgba(30, 41, 59, 0.6)" : boomActive ? "rgba(254, 240, 138, 0.85)" : "rgba(125, 211, 252, 0.65)";
      ctx.fillStyle = winColor;
      for (let row = 0; row < 4; row++) {
        const wy = cy - 4 - row * 7;
        if (wy < cy - h + 6) break;
        ctx.fillRect(x - 18, wy, 12, 3.2);
        ctx.fillRect(x + 6, wy, 12, 3.2);
      }
      if (tile.coolRoof) {
        this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
      } else {
        this.drawIsoBox(ctx, x + 2, cy + 3 - h, 7, 3.5, 4, "#64748b", "#475569", "#334155");
      }
    }
    drawResidential(ctx, x, y, tile) {
      const cy = y + TILE_H * 0.5;
      const h = 17 + tile.variant % 2 * 4;
      const dim = tile.brownout;
      const topColor = tile.coolRoof ? "#f8fafc" : dim ? "#475569" : "#9a6b52";
      const leftColor = dim ? "#334155" : "#cbd5e1";
      const rightColor = dim ? "#1e293b" : "#94a3b8";
      this.drawIsoBox(ctx, x, cy + 4, 20, 10, h, topColor, leftColor, rightColor);
      ctx.fillStyle = dim ? "#1e293b" : "#fef08a";
      ctx.fillRect(x - 13, cy - 6, 5, 4);
      ctx.fillRect(x + 8, cy - 6, 5, 4);
      if (tile.coolRoof) {
        this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
      }
    }
    drawMixedUse(ctx, x, y, tile, boomActive) {
      const cy = y + TILE_H * 0.5;
      const h = 27 + tile.variant % 2 * 5;
      const dim = tile.brownout;
      const topColor = tile.coolRoof ? "#f8fafc" : dim ? "#334155" : "#4ade80";
      const leftColor = dim ? "#334155" : "#e2a378";
      const rightColor = dim ? "#1e293b" : "#c07a52";
      this.drawIsoBox(ctx, x, cy + 4, 23, 11.5, h, topColor, leftColor, rightColor);
      ctx.fillStyle = dim ? "#1e293b" : boomActive ? "#facc15" : "#2dd4bf";
      ctx.beginPath();
      ctx.moveTo(x - 21, cy - 3);
      ctx.lineTo(x - 2, cy + 6);
      ctx.lineTo(x - 2, cy + 10);
      ctx.lineTo(x - 21, cy + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dim ? "#0f172a" : "#fef9c3";
      for (let row = 1; row <= 2; row++) {
        const wy = cy - 6 - row * 7;
        ctx.fillRect(x - 16, wy, 10, 3.2);
        ctx.fillRect(x + 6, wy, 10, 3.2);
      }
      if (tile.coolRoof) {
        this.drawCoolRoofBadge(ctx, x, cy + 4 - h);
      }
    }
    drawCoolRoofBadge(ctx, x, topY) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(x, topY - 4);
      ctx.lineTo(x + 9, topY + 0.5);
      ctx.lineTo(x, topY + 5);
      ctx.lineTo(x - 9, topY + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    drawRailTrack(ctx, sim, tile, x, y) {
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      const cx = x;
      const cy = y + hh;
      const dirs = [
        [1, 0, x + hw * 0.5, y + hh * 1.5],
        [-1, 0, x - hw * 0.5, y + hh * 0.5],
        [0, 1, x - hw * 0.5, y + hh * 1.5],
        [0, -1, x + hw * 0.5, y + hh * 0.5]
      ];
      const connectedDirs = dirs.filter(([dx, dy]) => {
        const nb = sim.getTile(tile.x + dx, tile.y + dy);
        return nb !== null && sim.isRailTile(nb);
      });
      ctx.strokeStyle = tile.scorched ? "#7c2d12" : "#475569";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (connectedDirs.length === 0) {
        ctx.moveTo(cx - 12, cy - 6);
        ctx.lineTo(cx + 12, cy + 6);
      } else {
        for (const [, , ex, ey] of connectedDirs) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
        }
      }
      ctx.stroke();
      ctx.strokeStyle = tile.scorched ? "#f97316" : "#38bdf8";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      if (connectedDirs.length === 0) {
        ctx.moveTo(cx - 12, cy - 6);
        ctx.lineTo(cx + 12, cy + 6);
      } else {
        for (const [, , ex, ey] of connectedDirs) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
        }
      }
      ctx.stroke();
      ctx.fillStyle = tile.scorched ? "#fde047" : "#e0f2fe";
      ctx.beginPath();
      ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStation(ctx, x, y, tile) {
      const cy = y + TILE_H * 0.5;
      const canopyTop = tile.coolRoof ? "#f8fafc" : tile.connected ? "#2dd4bf" : "#94a3b8";
      this.drawIsoBox(ctx, x, cy - 2, 22, 11, 14, canopyTop, "#0f766e", "#115e59");
      ctx.fillStyle = tile.connected ? "#5eead4" : "#cbd5e1";
      ctx.beginPath();
      ctx.arc(x, cy - 19, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (tile.coolRoof) {
        this.drawCoolRoofBadge(ctx, x, cy - 16);
      }
    }
    drawCars(ctx, sim) {
      for (const car of sim.cars) {
        const gx = car.x + (car.tx - car.x) * car.progress;
        const gy = car.y + (car.ty - car.y) * car.progress;
        const p = this.gridToWorld(gx, gy);
        const cy = p.y + TILE_H * 0.5;
        ctx.fillStyle = "rgba(0,0,0,0.32)";
        ctx.beginPath();
        ctx.ellipse(p.x, cy + 2, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = car.stalled ? "#ef4444" : car.color;
        ctx.beginPath();
        ctx.roundRect(p.x - 5.5, cy - 3.5, 11, 6, 2.5);
        ctx.fill();
        ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
    drawTrams(ctx, sim) {
      for (const tram of sim.trams) {
        if (tram.path.length < 2) continue;
        for (let seg = 0; seg < 2; seg++) {
          const segProg = Math.max(
            0,
            Math.min(tram.path.length - 1, tram.progress - seg * 0.28 * tram.direction)
          );
          const idx = Math.min(tram.path.length - 2, Math.floor(segProg));
          const frac = segProg - idx;
          const a = tram.path[idx];
          const b = tram.path[idx + 1];
          const gx = a.x + (b.x - a.x) * frac;
          const gy = a.y + (b.y - a.y) * frac;
          const p = this.gridToWorld(gx, gy);
          const cy = p.y + TILE_H * 0.5;
          ctx.fillStyle = tram.stalled ? "rgba(249, 115, 22, 0.38)" : "rgba(45, 212, 191, 0.35)";
          ctx.beginPath();
          ctx.ellipse(p.x, cy + 2, 11, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          this.drawIsoBox(
            ctx,
            p.x,
            cy + 1,
            9,
            4.5,
            8,
            "#f8fafc",
            tram.stalled ? "#f97316" : tram.color,
            "#0f766e",
            "rgba(15, 23, 42, 0.65)"
          );
        }
      }
    }
    drawThermalOverlay(ctx, sim, alpha) {
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      ctx.save();
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const tile = sim.grid[y][x];
          const p = this.gridToWorld(x, y);
          const [r, g, b] = tempToThermalRGB(tile.temp);
          this.fillDiamond(
            ctx,
            p.x,
            p.y,
            hw,
            hh,
            `rgba(${r}, ${g}, ${b}, ${0.56 * alpha})`,
            `rgba(255, 255, 255, ${0.14 * alpha})`
          );
        }
      }
      ctx.globalCompositeOperation = "screen";
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const tile = sim.grid[y][x];
          if (tile.temp < 40 && tile.temp > 28.5) continue;
          const p = this.gridToWorld(x, y);
          const cy = p.y + hh;
          const [r, g, b] = tempToThermalRGB(tile.temp);
          const rad = tile.temp >= 40 ? 44 : 38;
          const grad = ctx.createRadialGradient(p.x, cy, 4, p.x, cy, rad);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.42 * alpha})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const tile = sim.grid[y][x];
          if ((x + y) % 2 !== 0 && tile.temp < 41.5 && tile.type !== "park") continue;
          const p = this.gridToWorld(x, y);
          const cy = p.y + hh;
          ctx.fillStyle = `rgba(10, 15, 25, ${0.66 * alpha})`;
          ctx.beginPath();
          ctx.roundRect(p.x - 15, cy - 7, 30, 14, 5);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * alpha})`;
          ctx.fillText(`${tile.temp.toFixed(0)}\xB0`, p.x, cy + 0.5);
        }
      }
      ctx.restore();
    }
    drawHoverHighlight(ctx, tile) {
      const p = this.gridToWorld(tile.x, tile.y);
      const hw = TILE_W * 0.5;
      const hh = TILE_H * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + hw, p.y + hh);
      ctx.lineTo(p.x, p.y + hh * 2);
      ctx.lineTo(p.x - hw, p.y + hh);
      ctx.closePath();
      ctx.fillStyle = "rgba(94, 234, 212, 0.22)";
      ctx.fill();
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      const label = `${tile.temp.toFixed(1)}\xB0C`;
      ctx.font = '700 11px "Space Mono", monospace';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = "rgba(13, 23, 30, 0.9)";
      ctx.beginPath();
      ctx.roundRect(p.x - tw * 0.5, p.y - 18, tw, 18, 6);
      ctx.fill();
      const [r, g, b] = tempToThermalRGB(tile.temp);
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, p.x, p.y - 9);
      ctx.restore();
    }
    drawStatusBadge(ctx, x, y, icon, bg, border) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(icon, x, y + 0.5);
      ctx.restore();
    }
    drawParticles(ctx, sim) {
      for (const pt of sim.particles) {
        const w = this.gridToWorld(pt.x, pt.y);
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(w.x, w.y + TILE_H * 0.5 - (1 - alpha) * 24, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawFloatingTexts(ctx, sim) {
      ctx.save();
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      for (const ft of sim.floatingTexts) {
        const w = this.gridToWorld(ft.wx, ft.wy);
        const frac = 1 - ft.life / ft.maxLife;
        const y = w.y - 10 - frac * 34;
        ctx.globalAlpha = Math.min(1, ft.life * 2);
        ctx.fillStyle = "rgba(9, 15, 22, 0.85)";
        ctx.fillText(ft.text, w.x + 1, y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, w.x, y);
      }
      ctx.restore();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var CAR_COLORS = ["#e2e8f0", "#94a3b8", "#f87171", "#60a5fa", "#fbbf24", "#cbd5e1"];
  var TRAM_COLORS = ["#2dd4bf", "#38bdf8", "#34d399", "#a7f3d0"];
  var CitySimulation = class extends eventemitter3_default {
    size = GRID_SIZE;
    grid = [];
    trams = [];
    cars = [];
    particles = [];
    floatingTexts = [];
    budget = STARTING_BUDGET;
    simTime = 0;
    heatSpikeTimer = 14;
    // first heatwave arrives after ~22s
    heatSpikeActive = false;
    heatSpikeRemaining = 0;
    heatSpikeDamageTick = 0;
    heatwavesSurvived = 0;
    taxTimer = 0;
    boomActive = false;
    boomRemaining = 0;
    boomCooldown = 0;
    subsidyCooldown = 0;
    victoryAchieved = false;
    endlessMode = false;
    metrics = {
      budget: STARTING_BUDGET,
      avgTemp: 38,
      peakTemp: 44,
      walkability: 22,
      emissions: 84,
      commuteMin: 45,
      population: 120,
      connectedStations: 0,
      activeTrams: 0,
      brownoutCount: 0,
      scorchedCount: 0,
      parkingCount: 0,
      parkCount: 0,
      coolRoofCount: 0,
      incomePerCycle: 120
    };
    nextEntityId = 1;
    prevConnectedStations = 0;
    constructor() {
      super();
      this.reset();
    }
    reset() {
      this.grid = [];
      this.trams = [];
      this.cars = [];
      this.particles = [];
      this.floatingTexts = [];
      this.budget = STARTING_BUDGET;
      this.simTime = 0;
      this.heatSpikeTimer = 14;
      this.heatSpikeActive = false;
      this.heatSpikeRemaining = 0;
      this.heatSpikeDamageTick = 0;
      this.heatwavesSurvived = 0;
      this.taxTimer = 0;
      this.boomActive = false;
      this.boomRemaining = 0;
      this.boomCooldown = 0;
      this.subsidyCooldown = 0;
      this.victoryAchieved = false;
      this.endlessMode = false;
      this.prevConnectedStations = 0;
      this.buildInitialMetropolis();
      this.computeTargetTemperatures();
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          this.grid[y][x].temp = this.grid[y][x].targetTemp;
        }
      }
      this.rebuildRailNetwork(false);
      this.spawnInitialCars();
      this.recalculateMetrics();
    }
    buildInitialMetropolis() {
      const layout = [
        "HH.G..R..H..HH",
        "H..H..R..H.H..",
        "..PP..R..PP...",
        "RRRRRRRRRRRRRR",
        "..CP..R..PC...",
        "..CC..R..CP..H",
        "..PP..R..PP...",
        "HHCP..R..CC.HH",
        "..PP..R..PC...",
        "..CC..R..PP...",
        "RRRRRRRRRRRRRR",
        "..PP..R..HP...",
        "H..H..R..H..G.",
        "HH....R.....HH"
      ];
      for (let y = 0; y < this.size; y++) {
        const row = [];
        for (let x = 0; x < this.size; x++) {
          const ch = layout[y]?.[x] ?? ".";
          let type = "vacant";
          if (ch === "R") type = "road";
          else if (ch === "P") type = "parking";
          else if (ch === "C") type = "commercial";
          else if (ch === "H") type = "residential";
          else if (ch === "G") type = "park";
          row.push({
            x,
            y,
            type,
            overRoad: false,
            coolRoof: false,
            temp: BASE_AMBIENT_TEMP,
            targetTemp: BASE_AMBIENT_TEMP,
            brownout: false,
            scorched: false,
            connected: false,
            variant: (x * 7 + y * 13) % 4,
            buildAnim: 0
          });
        }
        this.grid.push(row);
      }
    }
    inBounds(x, y) {
      return x >= 0 && y >= 0 && x < this.size && y < this.size;
    }
    getTile(x, y) {
      return this.inBounds(x, y) ? this.grid[y][x] : null;
    }
    isRailTile(t) {
      return t.type === "rail" || t.type === "station";
    }
    isRoadTraversable(t) {
      return t.type === "road" || t.type === "rail" && t.overRoad;
    }
    canApplyCoolRoof(t) {
      return !t.coolRoof && (t.type === "commercial" || t.type === "residential" || t.type === "mixed_use" || t.type === "station");
    }
    applyTool(x, y, toolId) {
      const tile = this.getTile(x, y);
      if (!tile) {
        return { ok: false, message: "Out of city bounds", sfx: "error" };
      }
      const cfg = TOOL_MAP[toolId];
      if (toolId === "repair") {
        if (!tile.brownout && !tile.scorched) {
          return {
            ok: false,
            message: "Select a browned-out building or scorched rail to repair",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} (or use Subsidy!)`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        tile.brownout = false;
        tile.scorched = false;
        tile.temp = Math.min(tile.temp, 34.5);
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "repair", 12);
        this.addFloatingText(x, y, "REPAIRED!", "#4ade80");
        this.rebuildRailNetwork(false);
        this.recalculateMetrics();
        return { ok: true, message: "Grid & track restored!", sfx: "repair", cost: cfg.cost };
      }
      if (toolId === "cool_roof") {
        if (!this.canApplyCoolRoof(tile)) {
          return {
            ok: false,
            message: tile.coolRoof ? "Already has a Cool Roof retrofit" : "Apply Cool Roof to buildings or transit stations",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} for Cool Roof`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        tile.coolRoof = true;
        tile.brownout = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "sparkle", 10);
        this.addFloatingText(x, y, "-5.5\xB0C ROOF", "#e0f2fe");
        this.computeTargetTemperatures();
        this.recalculateMetrics();
        return { ok: true, message: "Reflective Cool Roof installed (-5.5\xB0C)", sfx: "roof", cost: cfg.cost };
      }
      if (toolId === "demolish") {
        if (tile.type === "vacant") {
          return { ok: false, message: "Tile is already clear", sfx: "error" };
        }
        const wasParking = tile.type === "parking";
        const cost = wasParking ? cfg.cost : Math.round(cfg.cost * 0.75);
        if (this.budget < cost) {
          return { ok: false, message: `Need $${cost} to clear`, sfx: "error" };
        }
        this.budget -= cost;
        if (tile.type === "rail" && tile.overRoad) {
          tile.type = "road";
          tile.overRoad = false;
        } else {
          tile.type = "vacant";
          tile.overRoad = false;
        }
        tile.coolRoof = false;
        tile.brownout = false;
        tile.scorched = false;
        tile.connected = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "smoke", 9);
        this.addFloatingText(
          x,
          y,
          wasParking ? "ASPHALT CLEARED!" : "CLEARED",
          wasParking ? "#5eead4" : "#fca5a5"
        );
        this.computeTargetTemperatures();
        this.rebuildRailNetwork(false);
        this.recalculateMetrics();
        return {
          ok: true,
          message: wasParking ? "Paved parking lot removed! Heat island dropping." : "Tile cleared to vacant land",
          sfx: "demolish",
          cost
        };
      }
      if (toolId === "rail") {
        if (tile.type === "rail" || tile.type === "station") {
          return { ok: false, message: "Light rail already here", sfx: "error" };
        }
        if (tile.type !== "vacant" && tile.type !== "road" && tile.type !== "parking") {
          return {
            ok: false,
            message: "Lay rail on vacant lots, roads, or parking lots",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} for Light Rail`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        const onRoad = tile.type === "road";
        tile.type = "rail";
        tile.overRoad = onRoad;
        tile.coolRoof = false;
        tile.brownout = false;
        tile.scorched = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "sparkle", 8);
        this.addFloatingText(x, y, `-$${cfg.cost}`, "#7dd3fc");
        this.computeTargetTemperatures();
        this.rebuildRailNetwork(true);
        this.recalculateMetrics();
        return { ok: true, message: "Light-rail corridor laid", sfx: "rail", cost: cfg.cost };
      }
      if (toolId === "station") {
        if (tile.type === "station") {
          return { ok: false, message: "Transit Hub already here", sfx: "error" };
        }
        if (tile.type !== "vacant" && tile.type !== "parking" && tile.type !== "rail") {
          return {
            ok: false,
            message: "Place Transit Hubs on vacant lots, parking lots, or rail",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} for Transit Hub`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        tile.type = "station";
        tile.overRoad = false;
        tile.coolRoof = false;
        tile.brownout = false;
        tile.scorched = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "sparkle", 14);
        this.addFloatingText(x, y, "TRANSIT HUB", "#2dd4bf");
        this.computeTargetTemperatures();
        this.rebuildRailNetwork(true);
        this.recalculateMetrics();
        return { ok: true, message: "Transit Hub built! Connect 2+ hubs with rail.", sfx: "rail", cost: cfg.cost };
      }
      if (toolId === "mixed_use") {
        if (tile.type === "mixed_use") {
          return { ok: false, message: "Mixed-Use Housing already here", sfx: "error" };
        }
        if (tile.type !== "vacant" && tile.type !== "parking" && tile.type !== "residential") {
          return {
            ok: false,
            message: "Build Mixed-Use on vacant lots, parking lots, or old housing",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} for Mixed-Use`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        tile.type = "mixed_use";
        tile.overRoad = false;
        tile.brownout = false;
        tile.scorched = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "sparkle", 10);
        this.addFloatingText(x, y, "+WALKABLE", "#fde047");
        this.computeTargetTemperatures();
        this.recalculateMetrics();
        return { ok: true, message: "Mixed-Use Housing built!", sfx: "place", cost: cfg.cost };
      }
      if (toolId === "park") {
        if (tile.type === "park") {
          return { ok: false, message: "Tree Park already here", sfx: "error" };
        }
        if (tile.type !== "vacant" && tile.type !== "parking") {
          return {
            ok: false,
            message: "Plant Tree Parks on vacant lots or parking lots",
            sfx: "error"
          };
        }
        if (this.budget < cfg.cost) {
          return { ok: false, message: `Need $${cfg.cost} for Tree Park`, sfx: "error" };
        }
        this.budget -= cfg.cost;
        tile.type = "park";
        tile.overRoad = false;
        tile.coolRoof = false;
        tile.brownout = false;
        tile.scorched = false;
        tile.buildAnim = 1;
        this.spawnTileParticles(x, y, "leaf", 14);
        this.addFloatingText(x, y, "-6.8\xB0C COOL", "#4ade80");
        this.computeTargetTemperatures();
        this.recalculateMetrics();
        return { ok: true, message: "Permeable Tree Park planted! Cooling nearby blocks.", sfx: "park", cost: cfg.cost };
      }
      return { ok: false, message: "Invalid tool", sfx: "error" };
    }
    canUseSubsidy() {
      if (this.subsidyCooldown > 0) return false;
      return this.metrics.brownoutCount > 0 || this.metrics.scorchedCount > 0 || this.heatSpikeActive || this.budget < 160;
    }
    useEmergencySubsidy() {
      if (!this.canUseSubsidy()) return false;
      this.subsidyCooldown = SUBSIDY_COOLDOWN;
      this.budget += SUBSIDY_GRANT;
      let repaired = 0;
      for (let y = 0; y < this.size && repaired < 4; y++) {
        for (let x = 0; x < this.size && repaired < 4; x++) {
          const t = this.grid[y][x];
          if (t.brownout || t.scorched) {
            t.brownout = false;
            t.scorched = false;
            t.temp = Math.min(t.temp, 35);
            t.buildAnim = 1;
            this.spawnTileParticles(x, y, "repair", 10);
            this.addFloatingText(x, y, "RESTORED!", "#4ade80");
            repaired++;
          }
        }
      }
      this.rebuildRailNetwork(false);
      this.recalculateMetrics();
      this.emit("sfx", "repair");
      this.emit(
        "banner",
        repaired > 0 ? `Emergency Green Subsidy: +$${SUBSIDY_GRANT} & ${repaired} tiles restored!` : `Emergency Green Subsidy: +$${SUBSIDY_GRANT} for cooling projects!`,
        "boom"
      );
      return true;
    }
    triggerHeatSpike() {
      if (this.heatSpikeActive) return;
      this.heatSpikeActive = true;
      this.heatSpikeRemaining = HEAT_SPIKE_DURATION;
      this.heatSpikeTimer = 0;
      this.heatSpikeDamageTick = 1.6;
      this.computeTargetTemperatures();
      this.emit("sfx", "heatSpike");
      this.emit(
        "banner",
        "SUMMER HEAT SPIKE! +6.5\xB0C surge \u2014 Overheated blocks risk grid brownouts!",
        "hot"
      );
    }
    step(dt) {
      const clamped = Math.min(dt, 0.1);
      this.simTime += clamped;
      if (this.subsidyCooldown > 0) {
        this.subsidyCooldown = Math.max(0, this.subsidyCooldown - clamped);
      }
      if (this.boomCooldown > 0) {
        this.boomCooldown = Math.max(0, this.boomCooldown - clamped);
      }
      if (this.boomActive) {
        this.boomRemaining -= clamped;
        if (this.boomRemaining <= 0) {
          this.boomActive = false;
          this.boomRemaining = 0;
        }
      }
      if (this.heatSpikeActive) {
        this.heatSpikeRemaining -= clamped;
        this.heatSpikeDamageTick -= clamped;
        if (this.heatSpikeDamageTick <= 0) {
          this.heatSpikeDamageTick = 2.6;
          this.applyHeatSpikeDamage();
        }
        if (this.heatSpikeRemaining <= 0) {
          this.heatSpikeActive = false;
          this.heatSpikeRemaining = 0;
          this.heatwavesSurvived++;
          this.computeTargetTemperatures();
          this.emit("banner", "Heatwave subsided \u2014 surface temperatures normalizing.", "info");
        }
      } else {
        this.heatSpikeTimer += clamped;
        if (this.heatSpikeTimer >= HEAT_SPIKE_INTERVAL) {
          this.triggerHeatSpike();
        }
      }
      let sumTemp = 0;
      let peakTemp = -99;
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const t = this.grid[y][x];
          t.temp += (t.targetTemp - t.temp) * Math.min(1, clamped * 1.45);
          if (t.buildAnim > 0) {
            t.buildAnim = Math.max(0, t.buildAnim - clamped * 2.4);
          }
          sumTemp += t.temp;
          if (t.temp > peakTemp) peakTemp = t.temp;
          if ((t.scorched || t.temp > 42.5) && Math.random() < clamped * 0.45) {
            this.spawnTileParticles(x, y, "heat", 1);
          }
        }
      }
      this.metrics.avgTemp = sumTemp / (this.size * this.size);
      this.metrics.peakTemp = peakTemp;
      this.taxTimer += clamped;
      if (this.taxTimer >= TAX_INTERVAL) {
        this.taxTimer -= TAX_INTERVAL;
        this.recalculateMetrics();
        const mult = this.boomActive ? 1.55 : 1;
        const earned = Math.round(this.metrics.incomePerCycle * mult);
        this.budget += earned;
        if (!this.boomActive && this.boomCooldown <= 0 && this.metrics.walkability >= 65 && this.metrics.brownoutCount === 0) {
          this.boomActive = true;
          this.boomRemaining = 12;
          this.boomCooldown = 28;
          const bonus = 280;
          this.budget += bonus;
          this.emit("sfx", "boom");
          this.emit(
            "banner",
            `COMMERCIAL BOOM! High walkability attracted green retail (+$${bonus} & 1.5\xD7 tax)!`,
            "boom"
          );
          for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
              const t = this.grid[y][x];
              if (t.type === "mixed_use" || t.type === "commercial") {
                if (Math.random() < 0.45) {
                  this.spawnTileParticles(x, y, "sparkle", 4);
                }
              }
            }
          }
        }
        if (!this.victoryAchieved && this.metrics.walkability >= GOAL_WALKABILITY && this.metrics.avgTemp <= GOAL_TEMP && this.metrics.emissions <= GOAL_EMISSIONS) {
          this.victoryAchieved = true;
          this.emit("sfx", "victory");
          this.emit("victory", this.metrics);
        }
        this.emit("metricsChanged", this.metrics);
      }
      this.updateTrams(clamped);
      this.updateCars(clamped);
      this.updateParticles(clamped);
      this.updateFloatingTexts(clamped);
    }
    applyHeatSpikeDamage() {
      const hotBuildings = [];
      const hotTracks = [];
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const t = this.grid[y][x];
          if (!t.coolRoof && !t.brownout && (t.type === "commercial" || t.type === "residential" || t.type === "mixed_use") && t.temp >= BROWNOUT_THRESHOLD) {
            hotBuildings.push(t);
          }
          if (!t.scorched && (t.type === "rail" || t.type === "station") && !t.coolRoof && t.temp >= SCORCH_THRESHOLD) {
            hotTracks.push(t);
          }
        }
      }
      let triggered = false;
      if (hotBuildings.length > 0 && this.metrics.brownoutCount < 5) {
        hotBuildings.sort((a, b) => b.temp - a.temp);
        const target = hotBuildings[0];
        target.brownout = true;
        this.addFloatingText(target.x, target.y, "BROWNOUT!", "#fb7185");
        this.spawnTileParticles(target.x, target.y, "heat", 8);
        triggered = true;
      }
      if (hotTracks.length > 0 && this.metrics.scorchedCount < 2) {
        hotTracks.sort((a, b) => b.temp - a.temp);
        const rail = hotTracks[0];
        rail.scorched = true;
        this.addFloatingText(rail.x, rail.y, "SCORCHED RAIL!", "#f97316");
        this.spawnTileParticles(rail.x, rail.y, "heat", 8);
        triggered = true;
      }
      if (triggered) {
        this.emit("sfx", "brownout");
        this.recalculateMetrics();
      }
    }
    computeTargetTemperatures() {
      const ambient = BASE_AMBIENT_TEMP + (this.heatSpikeActive ? HEAT_SPIKE_BONUS : 0);
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const tile = this.grid[y][x];
          let temp = ambient + TILE_HEAT_OFFSET[tile.type];
          if (tile.overRoad) temp += 2.2;
          if (tile.coolRoof) temp -= 5.5;
          let influence = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (dx === 0 && dy === 0) continue;
              const dist = Math.abs(dx) + Math.abs(dy);
              if (dist > 2) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (!this.inBounds(nx, ny)) continue;
              const nb = this.grid[ny][nx];
              if (nb.type === "park") {
                influence += dist === 1 ? -2.7 : -1.25;
              } else if (nb.type === "parking") {
                influence += dist === 1 ? 1.7 : 0.65;
              } else if (nb.type === "road") {
                influence += dist === 1 ? 0.75 : 0.25;
              } else if (nb.type === "commercial" && !nb.coolRoof) {
                influence += dist === 1 ? 0.45 : 0;
              }
              if (nb.coolRoof && dist === 1) {
                influence -= 0.85;
              }
            }
          }
          influence = Math.max(-10.5, Math.min(8, influence));
          tile.targetTemp = Math.max(21.5, Math.min(49.5, temp + influence));
        }
      }
    }
    rebuildRailNetwork(notifyNewConnection) {
      const stations = [];
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const t = this.grid[y][x];
          t.connected = false;
          if (t.type === "station") stations.push(t);
        }
      }
      const routes = [];
      const pairedKeys = /* @__PURE__ */ new Set();
      for (let i = 0; i < stations.length; i++) {
        const start = stations[i];
        const visited = /* @__PURE__ */ new Set();
        const parent = /* @__PURE__ */ new Map();
        const queue = [{ x: start.x, y: start.y }];
        const startKey = `${start.x},${start.y}`;
        visited.add(startKey);
        parent.set(startKey, null);
        const foundTargets = [];
        while (queue.length > 0) {
          const cur = queue.shift();
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ];
          for (const [dx, dy] of dirs) {
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            if (!this.inBounds(nx, ny)) continue;
            const key = `${nx},${ny}`;
            if (visited.has(key)) continue;
            const nt = this.grid[ny][nx];
            if (!this.isRailTile(nt)) continue;
            visited.add(key);
            parent.set(key, cur);
            if (nt.type === "station") {
              foundTargets.push(nt);
            }
            queue.push({ x: nx, y: ny });
          }
        }
        if (foundTargets.length > 0) {
          start.connected = true;
          const target = foundTargets[foundTargets.length - 1];
          target.connected = true;
          const pairId = start.x * 100 + start.y < target.x * 100 + target.y ? `${start.x},${start.y}-${target.x},${target.y}` : `${target.x},${target.y}-${start.x},${start.y}`;
          if (!pairedKeys.has(pairId)) {
            pairedKeys.add(pairId);
            const path = [];
            let curr = { x: target.x, y: target.y };
            while (curr) {
              path.push(curr);
              curr = parent.get(`${curr.x},${curr.y}`) ?? null;
            }
            path.reverse();
            if (path.length >= 2) {
              routes.push(path);
            }
          }
        }
      }
      const activeRoutes = routes.slice(0, 6);
      this.trams = activeRoutes.map((path, idx) => ({
        id: this.nextEntityId++,
        path,
        progress: idx * 0.37 % Math.max(1, path.length - 1),
        direction: idx % 2 === 0 ? 1 : -1,
        speed: 2.1 + idx % 3 * 0.25,
        stalled: false,
        color: TRAM_COLORS[idx % TRAM_COLORS.length]
      }));
      const connectedCount = stations.filter((s) => s.connected).length;
      if (notifyNewConnection && connectedCount > this.prevConnectedStations && connectedCount >= 2) {
        this.emit("sfx", "tramChime");
        this.emit(
          "banner",
          `Light-Rail Line Online! ${this.trams.length} electric tram${this.trams.length > 1 ? "s" : ""} running \u2014 emissions dropping!`,
          "boom"
        );
      }
      this.prevConnectedStations = connectedCount;
    }
    updateTrams(dt) {
      for (const tram of this.trams) {
        if (tram.path.length < 2) continue;
        let hasScorch = false;
        for (const pt of tram.path) {
          if (this.grid[pt.y][pt.x].scorched) {
            hasScorch = true;
            break;
          }
        }
        tram.stalled = hasScorch;
        if (tram.stalled) continue;
        tram.progress += tram.direction * tram.speed * dt;
        const maxIdx = tram.path.length - 1;
        if (tram.progress >= maxIdx) {
          tram.progress = maxIdx;
          tram.direction = -1;
        } else if (tram.progress <= 0) {
          tram.progress = 0;
          tram.direction = 1;
        }
      }
    }
    spawnInitialCars() {
      this.cars = [];
      const roadTiles = [];
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          if (this.isRoadTraversable(this.grid[y][x])) {
            roadTiles.push({ x, y });
          }
        }
      }
      for (let i = 0; i < 16 && roadTiles.length > 0; i++) {
        const pt = roadTiles[i * 5 % roadTiles.length];
        this.spawnCarAt(pt.x, pt.y);
      }
    }
    spawnCarAt(x, y) {
      const nb = this.getRoadNeighbors(x, y);
      if (nb.length === 0) return;
      const next = nb[Math.floor(Math.random() * nb.length)];
      this.cars.push({
        id: this.nextEntityId++,
        x,
        y,
        tx: next.x,
        ty: next.y,
        progress: Math.random(),
        speed: 1.15 + Math.random() * 0.55,
        color: CAR_COLORS[this.nextEntityId % CAR_COLORS.length],
        stalled: false
      });
    }
    getRoadNeighbors(x, y) {
      const out = [];
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (this.inBounds(nx, ny) && this.isRoadTraversable(this.grid[ny][nx])) {
          out.push({ x: nx, y: ny });
        }
      }
      return out;
    }
    updateCars(dt) {
      const desiredCars = Math.max(3, Math.round(this.metrics.emissions / 100 * 18));
      if (this.cars.length > desiredCars) {
        this.cars.length = desiredCars;
      } else if (this.cars.length < desiredCars && Math.random() < dt * 2) {
        for (let tries = 0; tries < 8; tries++) {
          const rx = Math.floor(Math.random() * this.size);
          const ry = Math.floor(Math.random() * this.size);
          if (this.isRoadTraversable(this.grid[ry][rx])) {
            this.spawnCarAt(rx, ry);
            break;
          }
        }
      }
      for (let i = this.cars.length - 1; i >= 0; i--) {
        const car = this.cars[i];
        if (!this.isRoadTraversable(this.grid[car.y][car.x])) {
          this.cars.splice(i, 1);
          continue;
        }
        car.stalled = this.metrics.brownoutCount > 0 && this.hasAdjacentBrownout(car.x, car.y);
        if (car.stalled) continue;
        car.progress += car.speed * dt;
        if (car.progress >= 1) {
          const prevX = car.x;
          const prevY = car.y;
          car.x = car.tx;
          car.y = car.ty;
          car.progress = 0;
          const nbs = this.getRoadNeighbors(car.x, car.y);
          if (nbs.length === 0) {
            this.cars.splice(i, 1);
            continue;
          }
          const forward = nbs.filter((n) => n.x !== prevX || n.y !== prevY);
          const pool = forward.length > 0 ? forward : nbs;
          const next = pool[Math.floor(Math.random() * pool.length)];
          car.tx = next.x;
          car.ty = next.y;
        }
        if (Math.random() < dt * 0.4) {
          const cx = car.x + (car.tx - car.x) * car.progress;
          const cy = car.y + (car.ty - car.y) * car.progress;
          this.particles.push({
            x: cx,
            y: cy,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -0.4 - Math.random() * 0.2,
            life: 0.7,
            maxLife: 0.7,
            size: 2.5,
            color: "rgba(148, 163, 184, 0.55)",
            kind: "smoke"
          });
        }
      }
    }
    hasAdjacentBrownout(x, y) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const t = this.getTile(x + dx, y + dy);
          if (t && t.brownout) return true;
        }
      }
      return false;
    }
    recalculateMetrics() {
      let sumTemp = 0;
      let peakTemp = -99;
      let parkingCount = 0;
      let parkCount = 0;
      let coolRoofCount = 0;
      let brownoutCount = 0;
      let scorchedCount = 0;
      let mixedUseCount = 0;
      let commercialCount = 0;
      let residentialCount = 0;
      let connectedStations = 0;
      const connectedStationCoords = [];
      const parkCoords = [];
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const t = this.grid[y][x];
          sumTemp += t.temp;
          if (t.temp > peakTemp) peakTemp = t.temp;
          if (t.type === "parking") parkingCount++;
          if (t.type === "park") {
            parkCount++;
            parkCoords.push({ x, y });
          }
          if (t.coolRoof) coolRoofCount++;
          if (t.brownout) brownoutCount++;
          if (t.scorched) scorchedCount++;
          if (t.type === "mixed_use") mixedUseCount++;
          if (t.type === "commercial") commercialCount++;
          if (t.type === "residential") residentialCount++;
          if (t.type === "station" && t.connected) {
            connectedStations++;
            connectedStationCoords.push({ x, y });
          }
        }
      }
      let buildingsTotal = 0;
      let transitCovered = 0;
      let parkCovered = 0;
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          const t = this.grid[y][x];
          if (t.type === "commercial" || t.type === "residential" || t.type === "mixed_use") {
            buildingsTotal++;
            if (connectedStationCoords.some(
              (s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 3
            )) {
              transitCovered++;
            }
            if (parkCoords.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) <= 2)) {
              parkCovered++;
            }
          }
        }
      }
      const transitRatio = buildingsTotal > 0 ? transitCovered / buildingsTotal : 0;
      const parkRatio = buildingsTotal > 0 ? parkCovered / buildingsTotal : 0;
      const activeTrams = this.trams.filter((tr) => !tr.stalled).length;
      const rawWalk = 36 + transitRatio * 34 + parkRatio * 22 + Math.min(18, mixedUseCount * 3) + Math.min(12, connectedStations * 3.2) + Math.min(8, parkCount * 0.9) - parkingCount * 0.95 - brownoutCount * 4.5 - scorchedCount * 4;
      const walkability = Math.max(0, Math.min(100, Math.round(rawWalk)));
      const rawEmit = 74 + parkingCount * 0.85 - transitRatio * 32 - activeTrams * 6.5 - mixedUseCount * 1.6 - parkCount * 1.3 - coolRoofCount * 0.7 + brownoutCount * 2.5;
      const emissions = Math.max(8, Math.min(95, Math.round(rawEmit)));
      const rawCommute = 45 - transitRatio * 15 - activeTrams * 3.2 - mixedUseCount * 0.65 + parkingCount * 0.25 + brownoutCount * 2.2 + scorchedCount * 3.5;
      const commuteMin = Math.max(11, Math.min(54, Math.round(rawCommute)));
      const population = residentialCount * 12 + mixedUseCount * 24 + commercialCount * 8;
      const activeBuildings = commercialCount * 9 + mixedUseCount * 13 + residentialCount * 4;
      const walkBonus = Math.round(walkability * 1.15);
      const transitBonus = activeTrams * 18;
      const outagePenalty = brownoutCount * 18 + scorchedCount * 12;
      const incomePerCycle = Math.max(
        45,
        activeBuildings + walkBonus + transitBonus - outagePenalty
      );
      this.metrics = {
        budget: Math.round(this.budget),
        avgTemp: sumTemp / (this.size * this.size),
        peakTemp,
        walkability,
        emissions,
        commuteMin,
        population,
        connectedStations,
        activeTrams,
        brownoutCount,
        scorchedCount,
        parkingCount,
        parkCount,
        coolRoofCount,
        incomePerCycle
      };
    }
    spawnTileParticles(gx, gy, kind, count) {
      const palette = {
        smoke: ["#cbd5e1", "#94a3b8"],
        sparkle: ["#fde047", "#5eead4", "#ffffff"],
        leaf: ["#4ade80", "#22c55e", "#86efac"],
        heat: ["#fb923c", "#f43f5e", "#fde047"],
        repair: ["#38bdf8", "#4ade80", "#fef08a"]
      };
      const colors = palette[kind];
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: gx + (Math.random() - 0.5) * 0.55,
          y: gy + (Math.random() - 0.5) * 0.55,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -0.6 - Math.random() * 1,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1,
          size: kind === "heat" ? 3.5 : 3 + Math.random() * 2.5,
          color: colors[i % colors.length],
          kind
        });
      }
    }
    addFloatingText(gx, gy, text, color) {
      this.floatingTexts.push({
        wx: gx,
        wy: gy,
        text,
        color,
        life: 1.35,
        maxLife: 1.35
      });
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt * 0.35;
        p.y += p.vy * dt * 0.35;
      }
    }
    updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const f = this.floatingTexts[i];
        f.life -= dt;
        if (f.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }
  };

  // src/ui.ts
  var TOOL_SVGS = {
    rail: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M4 19L20 5M7 10l4 4M13 6l4 4M4 14l5 5"/></svg>`,
    station: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#2dd4bf" stroke-width="2"><rect x="4" y="5" width="16" height="12" rx="3"/><path d="M8 17l-2 3M16 17l2 3M9 11h6"/></svg>`,
    mixed_use: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2"><path d="M4 20V8l8-4 8 4v12H4z"/><path d="M9 20v-5h6v5M9 10h2M13 10h2"/></svg>`,
    park: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><circle cx="12" cy="9" r="5"/><path d="M12 14v6M8 20h8"/></svg>`,
    cool_roof: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" stroke-width="2"><path d="M3 13l9-6 9 6-9 6-9-6z"/><path d="M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5"/></svg>`,
    demolish: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#fb7185" stroke-width="2.2"><path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/></svg>`,
    repair: `<svg class="tool-icon" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.2 2.2-2-2 2.2-2.2z"/></svg>`
  };
  var UIController = class {
    constructor(cb) {
      this.cb = cb;
      this.buildToolDock();
      this.bindControls();
    }
    cb;
    titleOverlay = document.getElementById("title-overlay");
    hudLayer = document.getElementById("hud-layer");
    sideFloat = document.getElementById("side-float");
    victoryModal = document.getElementById("victory-modal");
    valBudget = document.getElementById("val-budget");
    valTemp = document.getElementById("val-temp");
    valWalk = document.getElementById("val-walk");
    valEmit = document.getElementById("val-emissions");
    valCommute = document.getElementById("val-commute");
    goalWalk = document.getElementById("goal-walk");
    goalTemp = document.getElementById("goal-temp");
    goalEmit = document.getElementById("goal-emit");
    heatwaveLabel = document.getElementById("heatwave-label");
    heatwaveFill = document.getElementById("heatwave-fill");
    btnThermal = document.getElementById("btn-thermal");
    btnSpeed = document.getElementById("btn-speed");
    btnMute = document.getElementById("btn-mute");
    btnSubsidy = document.getElementById("btn-subsidy");
    thermalLegend = document.getElementById("thermal-legend");
    inspectorBar = document.getElementById("inspector-bar");
    eventBanner = document.getElementById("event-banner");
    toolDock = document.getElementById("tool-dock");
    toolButtons = /* @__PURE__ */ new Map();
    bannerTimeout = null;
    buildToolDock() {
      this.toolDock.innerHTML = "";
      for (const tool of TOOLS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tool-btn";
        btn.dataset.tool = tool.id;
        btn.title = `${tool.name} ($${tool.cost}) [${tool.hotkey}]: ${tool.description}`;
        btn.innerHTML = `
        <span class="tool-key">${tool.hotkey}</span>
        ${TOOL_SVGS[tool.id]}
        <span class="tool-name">${tool.shortName}</span>
        <span class="tool-cost">$${tool.cost}</span>
      `;
        btn.addEventListener("click", () => this.cb.onSelectTool(tool.id));
        this.toolDock.appendChild(btn);
        this.toolButtons.set(tool.id, btn);
      }
    }
    bindControls() {
      document.getElementById("btn-start").addEventListener("click", () => this.cb.onStart());
      this.btnThermal.addEventListener("click", () => this.cb.onToggleThermal());
      this.btnSpeed.addEventListener("click", () => this.cb.onCycleSpeed());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      document.getElementById("btn-reset").addEventListener("click", () => this.cb.onReset());
      this.btnSubsidy.addEventListener("click", () => this.cb.onSubsidy());
      document.getElementById("btn-zoom-in").addEventListener("click", () => this.cb.onZoomIn());
      document.getElementById("btn-zoom-out").addEventListener("click", () => this.cb.onZoomOut());
      document.getElementById("btn-center").addEventListener("click", () => this.cb.onCenter());
      document.getElementById("btn-continue").addEventListener("click", () => {
        this.victoryModal.classList.remove("visible");
        this.cb.onContinueEndless();
      });
      document.getElementById("btn-new-city").addEventListener("click", () => {
        this.victoryModal.classList.remove("visible");
        this.cb.onReset();
      });
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.classList.remove("hud-hidden");
      this.sideFloat.classList.remove("hud-hidden");
    }
    showVictory(sim) {
      document.getElementById("v-temp").textContent = `${sim.metrics.avgTemp.toFixed(1)}\xB0C`;
      document.getElementById("v-walk").textContent = `${sim.metrics.walkability}/100`;
      document.getElementById("v-emit").textContent = `${sim.metrics.emissions}%`;
      document.getElementById("v-trams").textContent = `${sim.metrics.activeTrams}`;
      this.victoryModal.classList.add("visible");
    }
    setSelectedTool(toolId) {
      for (const [id, btn] of this.toolButtons) {
        btn.classList.toggle("selected", id === toolId);
      }
      const cfg = TOOL_MAP[toolId];
      this.inspectorBar.innerHTML = `<strong>${cfg.name} ($${cfg.cost})</strong> \xB7 ${cfg.description}`;
    }
    setThermalActive(active) {
      this.btnThermal.classList.toggle("active", active);
      this.thermalLegend.classList.toggle("visible", active);
      this.btnThermal.textContent = active ? "\u{1F321} IR Active [T]" : "\u{1F321} Thermal IR [T]";
    }
    setSpeed(speed) {
      if (speed === 0) {
        this.btnSpeed.textContent = "\u23F8 Paused";
        this.btnSpeed.classList.remove("active");
      } else if (speed === 1) {
        this.btnSpeed.textContent = "\u25B6 1\xD7";
        this.btnSpeed.classList.add("active");
      } else {
        this.btnSpeed.textContent = "\u23E9 2\xD7";
        this.btnSpeed.classList.add("active");
      }
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showBanner(message, tone = "info") {
      this.eventBanner.textContent = message;
      this.eventBanner.className = `show ${tone === "info" ? "" : tone}`;
      if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = window.setTimeout(() => {
        this.eventBanner.classList.remove("show");
      }, 4400);
    }
    updateHoveredTile(tile, toolId) {
      if (!tile) {
        const cfg = TOOL_MAP[toolId];
        this.inspectorBar.innerHTML = `<strong>${cfg.name} ($${cfg.cost})</strong> \xB7 ${cfg.description}`;
        return;
      }
      const statusParts = [];
      if (tile.coolRoof) statusParts.push("Cool Roof");
      if (tile.connected) statusParts.push("Connected Hub");
      if (tile.brownout) statusParts.push("\u26A1 BROWNOUT");
      if (tile.scorched) statusParts.push("\u{1F525} SCORCHED RAIL");
      const statusStr = statusParts.length > 0 ? ` \xB7 ${statusParts.join(", ")}` : "";
      const tempF = tile.temp * 9 / 5 + 32;
      this.inspectorBar.innerHTML = `<strong>${TILE_LABELS[tile.type]}</strong> \xB7 Surface: <strong>${tile.temp.toFixed(1)}\xB0C</strong> (${tempF.toFixed(0)}\xB0F)${statusStr}`;
    }
    updateMetrics(sim) {
      const m = sim.metrics;
      this.valBudget.textContent = `$${m.budget.toLocaleString()}`;
      this.valTemp.textContent = `${m.avgTemp.toFixed(1)}\xB0C`;
      this.valTemp.className = "metric-val " + (m.avgTemp <= GOAL_TEMP ? "good" : m.avgTemp <= 35.5 ? "warn" : "hot");
      this.valWalk.textContent = `${m.walkability}/100`;
      this.valWalk.className = "metric-val " + (m.walkability >= GOAL_WALKABILITY ? "good" : m.walkability >= 50 ? "warn" : "hot");
      this.valEmit.textContent = `${m.emissions}%`;
      this.valEmit.className = "metric-val " + (m.emissions <= GOAL_EMISSIONS ? "good" : m.emissions <= 58 ? "warn" : "hot");
      this.valCommute.textContent = `${m.commuteMin}m`;
      this.valCommute.className = "metric-val " + (m.commuteMin <= 22 ? "good" : m.commuteMin <= 34 ? "warn" : "hot");
      const walkDone = m.walkability >= GOAL_WALKABILITY;
      const tempDone = m.avgTemp <= GOAL_TEMP;
      const emitDone = m.emissions <= GOAL_EMISSIONS;
      this.goalWalk.textContent = `${walkDone ? "\u2713" : "\u25CB"} Walk \u2265 ${GOAL_WALKABILITY}`;
      this.goalWalk.classList.toggle("done", walkDone);
      this.goalTemp.textContent = `${tempDone ? "\u2713" : "\u25CB"} Temp \u2264 ${GOAL_TEMP}\xB0C`;
      this.goalTemp.classList.toggle("done", tempDone);
      this.goalEmit.textContent = `${emitDone ? "\u2713" : "\u25CB"} Emit \u2264 ${GOAL_EMISSIONS}%`;
      this.goalEmit.classList.toggle("done", emitDone);
      if (sim.heatSpikeActive) {
        this.heatwaveLabel.textContent = `\u{1F525} HEATWAVE (${Math.ceil(sim.heatSpikeRemaining)}s)`;
        this.heatwaveFill.style.width = "100%";
      } else {
        const pct = Math.min(100, Math.round(sim.heatSpikeTimer / HEAT_SPIKE_INTERVAL * 100));
        this.heatwaveLabel.textContent = "Next Heatwave";
        this.heatwaveFill.style.width = `${pct}%`;
      }
      this.btnSubsidy.classList.toggle("visible", sim.canUseSubsidy());
      const repairBtn = this.toolButtons.get("repair");
      if (repairBtn) {
        repairBtn.classList.toggle("alert-pulse", m.brownoutCount + m.scorchedCount > 0);
      }
    }
  };

  // src/main.ts
  var DEFAULT_RECORD = {
    bestWalkability: 24,
    lowestTemp: 38.5,
    victories: 0
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const canvas = document.getElementById("game-canvas");
    const sim = new CitySimulation();
    const renderer = new IsometricRenderer(canvas);
    const sound = new SoundEngine();
    let screen = "title";
    let thermalView = false;
    let selectedTool = "rail";
    let speed = 1;
    let record = { ...DEFAULT_RECORD };
    loadState("thermal_transit_records", DEFAULT_RECORD).then((loaded) => {
      if (loaded && typeof loaded === "object") {
        record = {
          bestWalkability: Number.isFinite(loaded.bestWalkability) ? loaded.bestWalkability : DEFAULT_RECORD.bestWalkability,
          lowestTemp: Number.isFinite(loaded.lowestTemp) ? loaded.lowestTemp : DEFAULT_RECORD.lowestTemp,
          victories: Number.isFinite(loaded.victories) ? loaded.victories : 0
        };
      }
    }).catch(() => void 0);
    const selectTool = (tool) => {
      selectedTool = tool;
      renderer.selectedTool = tool;
      ui.setSelectedTool(tool);
      sound.play("uiClick");
    };
    const toggleThermal = (force) => {
      thermalView = force !== void 0 ? force : !thermalView;
      ui.setThermalActive(thermalView);
      sound.play(thermalView ? "thermalOn" : "thermalOff");
    };
    const cycleSpeed = () => {
      speed = speed === 1 ? 2 : speed === 2 ? 0 : 1;
      ui.setSpeed(speed);
      sound.play("uiClick");
    };
    const startGame = () => {
      if (screen === "playing") return;
      screen = "playing";
      sound.unlockAndStartBgm();
      sound.play("tramChime");
      ui.showGameplay();
      ui.setSelectedTool(selectedTool);
      ui.updateMetrics(sim);
      ui.showBanner(
        "Tip: Press T for Thermal IR to locate red-hot parking lots, then connect Transit Hubs!",
        "info"
      );
    };
    const resetCity = () => {
      sim.reset();
      thermalView = false;
      speed = 1;
      ui.setThermalActive(false);
      ui.setSpeed(1);
      ui.updateMetrics(sim);
      renderer.centerCamera();
      sound.play("uiClick");
      ui.showBanner("New metropolis loaded \u2014 ready to cool the heat island!", "info");
    };
    const ui = new UIController({
      onStart: startGame,
      onSelectTool: selectTool,
      onToggleThermal: () => toggleThermal(),
      onCycleSpeed: cycleSpeed,
      onToggleMute: () => {
        sound.unlockAndStartBgm();
        const muted = sound.toggleMute();
        ui.setMuted(muted);
      },
      onReset: resetCity,
      onSubsidy: () => {
        sound.unlockAndStartBgm();
        sim.useEmergencySubsidy();
        ui.updateMetrics(sim);
      },
      onZoomIn: () => {
        renderer.zoom = Math.min(1.85, renderer.zoom * 1.18);
        sound.play("uiClick");
      },
      onZoomOut: () => {
        renderer.zoom = Math.max(0.5, renderer.zoom / 1.18);
        sound.play("uiClick");
      },
      onCenter: () => {
        renderer.centerCamera();
        sound.play("uiClick");
      },
      onContinueEndless: () => {
        sim.endlessMode = true;
        sound.play("uiClick");
      }
    });
    ui.setMuted(sound.isMuted());
    ui.setSelectedTool(selectedTool);
    ui.setSpeed(speed);
    ui.updateMetrics(sim);
    sim.on("banner", (msg, tone) => ui.showBanner(msg, tone));
    sim.on("sfx", (kind) => sound.play(kind));
    sim.on("metricsChanged", () => {
      ui.updateMetrics(sim);
      record.bestWalkability = Math.max(record.bestWalkability, sim.metrics.walkability);
      record.lowestTemp = Math.min(record.lowestTemp, sim.metrics.avgTemp);
    });
    sim.on("victory", () => {
      record.victories += 1;
      saveState("thermal_transit_records", record).catch(() => void 0);
      ui.showVictory(sim);
    });
    registerAutoSave(() => ({ thermal_transit_records: record }), { intervalMs: 15e3 });
    let dragging = false;
    let movedDist = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    const activePointers = /* @__PURE__ */ new Map();
    let prevPinchDist = 0;
    const applyToolAt = (gx, gy, tool = selectedTool) => {
      const res = sim.applyTool(gx, gy, tool);
      sound.play(res.sfx);
      if (!res.ok) {
        ui.showBanner(res.message, "info");
      } else {
        ui.updateMetrics(sim);
        const t = sim.getTile(gx, gy);
        ui.updateHoveredTile(t, selectedTool);
      }
      return res;
    };
    canvas.addEventListener("pointerdown", (e) => {
      if (screen !== "playing") return;
      sound.unlockAndStartBgm();
      canvas.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        dragging = true;
        movedDist = 0;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      } else if (activePointers.size === 2) {
        dragging = false;
        const pts = Array.from(activePointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDist > 0) {
          renderer.zoom = Math.max(0.5, Math.min(1.85, renderer.zoom * (dist / prevPinchDist)));
        }
        prevPinchDist = dist;
        return;
      }
      if (dragging) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        movedDist += Math.hypot(dx, dy);
        if (movedDist > 7) {
          canvas.classList.add("panning");
          renderer.camX -= dx / renderer.zoom;
          renderer.camY -= dy / renderer.zoom;
        }
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      }
      const hovered = renderer.screenToGrid(e.clientX, e.clientY);
      renderer.hoveredTile = hovered;
      if (screen === "playing") {
        ui.updateHoveredTile(hovered ? sim.getTile(hovered.x, hovered.y) : null, selectedTool);
      }
    });
    const finishPointer = (e) => {
      const wasSingleTap = dragging && movedDist <= 7 && activePointers.size === 1;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        dragging = false;
        canvas.classList.remove("panning");
      }
      if (wasSingleTap && screen === "playing") {
        const cell = renderer.screenToGrid(e.clientX, e.clientY);
        if (cell) {
          applyToolAt(cell.x, cell.y, selectedTool);
        }
      }
    };
    canvas.addEventListener("pointerup", finishPointer);
    canvas.addEventListener("pointercancel", finishPointer);
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        renderer.zoom = Math.max(0.5, Math.min(1.85, renderer.zoom * factor));
      },
      { passive: false }
    );
    const keysHeld = /* @__PURE__ */ new Set();
    window.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && screen === "title") {
        startGame();
        return;
      }
      if (screen !== "playing") return;
      const k = e.key.toLowerCase();
      keysHeld.add(k);
      if (k === "t") {
        toggleThermal();
      } else if (k === " ") {
        e.preventDefault();
        cycleSpeed();
      } else if (k === "=" || k === "+") {
        renderer.zoom = Math.min(1.85, renderer.zoom * 1.15);
      } else if (k === "-" || k === "_") {
        renderer.zoom = Math.max(0.5, renderer.zoom / 1.15);
      } else {
        const match = TOOLS.find((t) => t.hotkey === k);
        if (match) selectTool(match.id);
      }
    });
    window.addEventListener("keyup", (e) => {
      keysHeld.delete(e.key.toLowerCase());
    });
    window.addEventListener("resize", () => {
      renderer.resize();
    });
    const syncHandleState = () => {
      if (!window.game) return;
      window.game.state.screen = screen;
      window.game.state.score = sim.metrics.walkability;
      window.game.state.lives = Math.max(0, 5 - sim.metrics.brownoutCount);
      window.game.state.player = { x: Math.round(renderer.camX), y: Math.round(renderer.camY) };
      window.game.state.thermalView = thermalView;
      window.game.state.selectedTool = selectedTool;
      window.game.state.speed = speed;
      window.game.state.heatSpikeActive = sim.heatSpikeActive;
      window.game.state.boomActive = sim.boomActive;
      window.game.state.victoryAchieved = sim.victoryAchieved;
      window.game.state.metrics = { ...sim.metrics };
    };
    window.game = {
      state: {
        screen,
        score: sim.metrics.walkability,
        lives: 5,
        player: { x: 0, y: 0 },
        thermalView,
        selectedTool,
        speed,
        heatSpikeActive: false,
        boomActive: false,
        victoryAchieved: false,
        metrics: { ...sim.metrics }
      },
      sim(seconds) {
        const stepDt = 0.05;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(stepDt, remaining);
          sim.step(dt);
          remaining -= dt;
        }
        sim.recalculateMetrics();
        ui.updateMetrics(sim);
        syncHandleState();
      },
      pause() {
        speed = 0;
        ui.setSpeed(0);
        syncHandleState();
      },
      resume() {
        speed = 1;
        ui.setSpeed(1);
        syncHandleState();
      },
      start: startGame,
      toggleThermal,
      selectTool,
      applyToolAt,
      triggerHeatSpike() {
        sim.triggerHeatSpike();
        ui.updateMetrics(sim);
        syncHandleState();
      },
      useSubsidy() {
        const ok = sim.useEmergencySubsidy();
        ui.updateMetrics(sim);
        syncHandleState();
        return ok;
      },
      reset: resetCity
    };
    let lastTs = performance.now();
    let uiSyncAccum = 0;
    const frame = (ts) => {
      const rawDt = Math.min(0.05, Math.max(1e-3, (ts - lastTs) / 1e3));
      lastTs = ts;
      const panSpeed = 380 / renderer.zoom;
      if (keysHeld.has("w") || keysHeld.has("arrowup")) renderer.camY -= panSpeed * rawDt;
      if (keysHeld.has("s") || keysHeld.has("arrowdown")) renderer.camY += panSpeed * rawDt;
      if (keysHeld.has("a") || keysHeld.has("arrowleft")) renderer.camX -= panSpeed * rawDt;
      if (keysHeld.has("d") || keysHeld.has("arrowright")) renderer.camX += panSpeed * rawDt;
      const effectiveSpeed = screen === "title" ? 0.45 : speed;
      if (effectiveSpeed > 0) {
        sim.step(rawDt * effectiveSpeed);
      }
      renderer.render(sim, thermalView, rawDt);
      uiSyncAccum += rawDt;
      if (uiSyncAccum >= 0.25) {
        uiSyncAccum = 0;
        ui.updateMetrics(sim);
        syncHandleState();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbnN0YW50cy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtpbmQgPVxuICB8ICdyYWlsJ1xuICB8ICdwYXJrJ1xuICB8ICdwbGFjZSdcbiAgfCAncm9vZidcbiAgfCAnZGVtb2xpc2gnXG4gIHwgJ3JlcGFpcidcbiAgfCAndGhlcm1hbE9uJ1xuICB8ICd0aGVybWFsT2ZmJ1xuICB8ICd0cmFtQ2hpbWUnXG4gIHwgJ2hlYXRTcGlrZSdcbiAgfCAnYnJvd25vdXQnXG4gIHwgJ2Jvb20nXG4gIHwgJ3ZpY3RvcnknXG4gIHwgJ2Vycm9yJ1xuICB8ICd1aUNsaWNrJztcblxuZXhwb3J0IGNsYXNzIFNvdW5kRW5naW5lIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFNmeFRpbWU6IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7fTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0aGVybWFsX3RyYW5zaXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nclxuICAgICAgICAubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdXJiYW4ubXAzJyB9KVxuICAgICAgICAudGhlbigoeyBsb2FkZWQgfSkgPT4ge1xuICAgICAgICAgIGlmIChsb2FkZWQuaW5jbHVkZXMoJ2JnbScpICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIEdyYWNlZnVsIG5vLW9wIGlmIGF1ZGlvIGRlY29kaW5nIGZhaWxzIGluIGhlYWRsZXNzIG1vZGVcbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtpbmQ6IFNmeEtpbmQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tZ3IuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tZ3IuY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLm1nci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybjtcblxuICAgIGNvbnN0IG5vd01zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vd01zIC0gKHRoaXMubGFzdFNmeFRpbWVba2luZF0gPz8gMCkgPCA0NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFNmeFRpbWVba2luZF0gPSBub3dNcztcblxuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgc3dpdGNoIChraW5kKSB7XG4gICAgICBjYXNlICd1aUNsaWNrJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA2MjAsIDg0MCwgdCwgMC4wNTUsIDAuMTQpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3BsYWNlJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCAzMjAsIDQ4MCwgdCwgMC4wOSwgMC4yMik7XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3NpbmUnLCA2NDAsIDcyMCwgdCArIDAuMDQsIDAuMDksIDAuMTQpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3JhaWwnOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzcXVhcmUnLCA4ODAsIDEyNDAsIHQsIDAuMDQsIDAuMDgpO1xuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICd0cmlhbmdsZScsIDQ0MCwgNjYwLCB0ICsgMC4wMjUsIDAuMDgsIDAuMTgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3BhcmsnOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgMzkyLCA1MjMuMjUsIHQsIDAuMTIsIDAuMTgpO1xuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgNTIzLjI1LCA2NTkuMjUsIHQgKyAwLjA2LCAwLjE1LCAwLjE2KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdyb29mJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDc0MCwgMTE4MCwgdCwgMC4xNCwgMC4xNik7XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgMTE4MCwgMTQ4MCwgdCArIDAuMDUsIDAuMTIsIDAuMSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZGVtb2xpc2gnOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzYXd0b290aCcsIDE4MCwgNzIsIHQsIDAuMTYsIDAuMik7XG4gICAgICAgIHRoaXMubm9pc2VCdXJzdChjdHgsIGJ1cywgdCwgMC4xMiwgMC4xNCwgOTAwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdyZXBhaXInOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICd0cmlhbmdsZScsIDQ0MCwgNTU0LCB0LCAwLjA5LCAwLjE4KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA1NTQsIDg4MCwgdCArIDAuMDcsIDAuMTQsIDAuMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndGhlcm1hbE9uJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDI4MCwgODYwLCB0LCAwLjE2LCAwLjE2KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA1NjAsIDExMjAsIHQgKyAwLjA1LCAwLjEyLCAwLjA5KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0aGVybWFsT2ZmJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDc2MCwgMzAwLCB0LCAwLjE0LCAwLjE1KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0cmFtQ2hpbWUnOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgNzg0LCA3ODQsIHQsIDAuMTQsIDAuMTIpO1xuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgMTA0Ni41LCAxMDQ2LjUsIHQgKyAwLjExLCAwLjIyLCAwLjEzKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdoZWF0U3Bpa2UnOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzYXd0b290aCcsIDI0MCwgMTk1LCB0LCAwLjIyLCAwLjE2KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2F3dG9vdGgnLCAyNDAsIDE5NSwgdCArIDAuMjYsIDAuMjYsIDAuMTYpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Jyb3dub3V0JzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2F3dG9vdGgnLCAxNjAsIDU4LCB0LCAwLjI4LCAwLjE4KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdib29tJzpcbiAgICAgICAgWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV0uZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgZnJlcSwgZnJlcSwgdCArIGkgKiAwLjA3LCAwLjI0LCAwLjE4KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndmljdG9yeSc6XG4gICAgICAgIFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjUsIDEzMTguNV0uZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgZnJlcSwgZnJlcSwgdCArIGkgKiAwLjA5LCAwLjM1LCAwLjIyKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZXJyb3InOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzcXVhcmUnLCAyMTAsIDE2NSwgdCwgMC4xMSwgMC4xMik7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdG9uZShcbiAgICBjdHg6IEF1ZGlvQ29udGV4dCxcbiAgICBkZXN0OiBBdWRpb05vZGUsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgZjA6IG51bWJlcixcbiAgICBmMTogbnVtYmVyLFxuICAgIHN0YXJ0OiBudW1iZXIsXG4gICAgZHVyOiBudW1iZXIsXG4gICAgcGVhazogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSB0eXBlO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZjAsIHN0YXJ0KTtcbiAgICBpZiAoZjEgIT09IGYwKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMjAsIGYxKSwgc3RhcnQgKyBkdXIpO1xuICAgIH1cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHBlYWssIHN0YXJ0ICsgTWF0aC5taW4oMC4wMTUsIGR1ciAqIDAuMikpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgc3RhcnQgKyBkdXIpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgIG9zYy5zdG9wKHN0YXJ0ICsgZHVyICsgMC4wMik7XG4gIH1cblxuICBwcml2YXRlIG5vaXNlQnVyc3QoXG4gICAgY3R4OiBBdWRpb0NvbnRleHQsXG4gICAgZGVzdDogQXVkaW9Ob2RlLFxuICAgIHN0YXJ0OiBudW1iZXIsXG4gICAgZHVyOiBudW1iZXIsXG4gICAgcGVhazogbnVtYmVyLFxuICAgIGN1dG9mZjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiBkdXIpKTtcbiAgICBjb25zdCBidWYgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWYuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW47IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogKDEgLSBpIC8gbGVuKTtcbiAgICB9XG4gICAgY29uc3Qgc3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHNyYy5idWZmZXIgPSBidWY7XG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoY3V0b2ZmLCBzdGFydCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKHBlYWssIHN0YXJ0KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0ICsgZHVyKTtcbiAgICBzcmMuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICBzcmMuc3RhcnQoc3RhcnQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgVGlsZVR5cGUsIFRvb2xDb25maWcsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR1JJRF9TSVpFID0gMTQ7XG5leHBvcnQgY29uc3QgVElMRV9XID0gODQ7XG5leHBvcnQgY29uc3QgVElMRV9IID0gNDI7XG5cbmV4cG9ydCBjb25zdCBTVEFSVElOR19CVURHRVQgPSAyNDAwO1xuXG5leHBvcnQgY29uc3QgR09BTF9XQUxLQUJJTElUWSA9IDgwO1xuZXhwb3J0IGNvbnN0IEdPQUxfVEVNUCA9IDMxLjU7XG5leHBvcnQgY29uc3QgR09BTF9FTUlTU0lPTlMgPSAzNTtcblxuZXhwb3J0IGNvbnN0IEJBU0VfQU1CSUVOVF9URU1QID0gMzEuMDtcbmV4cG9ydCBjb25zdCBIRUFUX1NQSUtFX0JPTlVTID0gNi41O1xuZXhwb3J0IGNvbnN0IEhFQVRfU1BJS0VfSU5URVJWQUwgPSAzNjsgLy8gc2Vjb25kcyBvZiBzaW0gdGltZVxuZXhwb3J0IGNvbnN0IEhFQVRfU1BJS0VfRFVSQVRJT04gPSAxMTsgLy8gc2Vjb25kc1xuZXhwb3J0IGNvbnN0IEJST1dOT1VUX1RIUkVTSE9MRCA9IDQxLjU7XG5leHBvcnQgY29uc3QgU0NPUkNIX1RIUkVTSE9MRCA9IDQwLjU7XG5cbmV4cG9ydCBjb25zdCBUQVhfSU5URVJWQUwgPSA1LjA7IC8vIHNlY29uZHMgcGVyIGJ1ZGdldCB0aWNrXG5leHBvcnQgY29uc3QgU1VCU0lEWV9DT09MRE9XTiA9IDI4LjA7IC8vIHNlY29uZHNcbmV4cG9ydCBjb25zdCBTVUJTSURZX0dSQU5UID0gMjUwO1xuXG4vKiogSW50cmluc2ljIGxvY2FsIGhlYXQgZGVsdGEgKFx1MDBCMEMpIHBlciB0aWxlIHR5cGUgKi9cbmV4cG9ydCBjb25zdCBUSUxFX0hFQVRfT0ZGU0VUOiBSZWNvcmQ8VGlsZVR5cGUsIG51bWJlcj4gPSB7XG4gIHZhY2FudDogMS4wLFxuICByb2FkOiA1LjUsXG4gIHBhcmtpbmc6IDkuMixcbiAgY29tbWVyY2lhbDogNC44LFxuICByZXNpZGVudGlhbDogMi42LFxuICBtaXhlZF91c2U6IDEuMixcbiAgcGFyazogLTYuOCxcbiAgcmFpbDogMC40LFxuICBzdGF0aW9uOiAwLjAsXG59O1xuXG5leHBvcnQgY29uc3QgVElMRV9MQUJFTFM6IFJlY29yZDxUaWxlVHlwZSwgc3RyaW5nPiA9IHtcbiAgdmFjYW50OiAnVmFjYW50IFVyYmFuIExvdCcsXG4gIHJvYWQ6ICdBcnRlcmlhbCBSb2FkJyxcbiAgcGFya2luZzogJ1BhdmVkIFBhcmtpbmcgTG90JyxcbiAgY29tbWVyY2lhbDogJ0NvbW1lcmNpYWwgT2ZmaWNlIEJsb2NrJyxcbiAgcmVzaWRlbnRpYWw6ICdDYXItRGVwZW5kZW50IEhvdXNpbmcnLFxuICBtaXhlZF91c2U6ICdNaXhlZC1Vc2UgRWNvIEhvdXNpbmcnLFxuICBwYXJrOiAnUGVybWVhYmxlIFRyZWUgUGFyaycsXG4gIHJhaWw6ICdMaWdodC1SYWlsIENvcnJpZG9yJyxcbiAgc3RhdGlvbjogJ0xpZ2h0LVJhaWwgVHJhbnNpdCBIdWInLFxufTtcblxuZXhwb3J0IGNvbnN0IFRPT0xTOiBUb29sQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3JhaWwnLFxuICAgIG5hbWU6ICdMaWdodCBSYWlsJyxcbiAgICBzaG9ydE5hbWU6ICdSYWlsJyxcbiAgICBjb3N0OiA2MCxcbiAgICBob3RrZXk6ICcxJyxcbiAgICBkZXNjcmlwdGlvbjogJ0xheSBzbGVlayBsaWdodC1yYWlsIHRyYWNrcyAod29ya3Mgb24gdmFjYW50IGxvdHMgJiBvdmVyIHJvYWRzKScsXG4gICAgYWNjZW50OiAnIzM4YmRmOCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0YXRpb24nLFxuICAgIG5hbWU6ICdUcmFuc2l0IEh1YicsXG4gICAgc2hvcnROYW1lOiAnU3RhdGlvbicsXG4gICAgY29zdDogMTgwLFxuICAgIGhvdGtleTogJzInLFxuICAgIGRlc2NyaXB0aW9uOiAnQ29ubmVjdCAyKyBodWJzIHdpdGggcmFpbCB0byBsYXVuY2ggdHJhbXMgJiBzbGFzaCBlbWlzc2lvbnMnLFxuICAgIGFjY2VudDogJyMyZGQ0YmYnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaXhlZF91c2UnLFxuICAgIG5hbWU6ICdNaXhlZC1Vc2UnLFxuICAgIHNob3J0TmFtZTogJ0hvdXNpbmcnLFxuICAgIGNvc3Q6IDE0MCxcbiAgICBob3RrZXk6ICczJyxcbiAgICBkZXNjcmlwdGlvbjogJ1dhbGthYmxlIGhvdXNpbmcgKyByZXRhaWw7IHRocml2ZXMgbmVhciBzdGF0aW9ucyAmIHBhcmtzJyxcbiAgICBhY2NlbnQ6ICcjZmJiZjI0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGFyaycsXG4gICAgbmFtZTogJ1RyZWUgUGFyaycsXG4gICAgc2hvcnROYW1lOiAnUGFyaycsXG4gICAgY29zdDogOTAsXG4gICAgaG90a2V5OiAnNCcsXG4gICAgZGVzY3JpcHRpb246ICdQZXJtZWFibGUgY2Fub3B5IHBhcms7IHJhZGlhdGVzIHN0cm9uZyBjb29saW5nIHRvIG5lYXJieSBibG9ja3MnLFxuICAgIGFjY2VudDogJyM0YWRlODAnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb29sX3Jvb2YnLFxuICAgIG5hbWU6ICdDb29sIFJvb2YnLFxuICAgIHNob3J0TmFtZTogJ0Nvb2wgUm9vZicsXG4gICAgY29zdDogNzUsXG4gICAgaG90a2V5OiAnNScsXG4gICAgZGVzY3JpcHRpb246ICdSZWZsZWN0aXZlIHNvbGFyIHJvb2YgcmV0cm9maXQgKC01LjVcdTAwQjBDICYgcHJldmVudHMgYnJvd25vdXRzKScsXG4gICAgYWNjZW50OiAnI2UyZThmMCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlbW9saXNoJyxcbiAgICBuYW1lOiAnQ2xlYXIgQXNwaGFsdCcsXG4gICAgc2hvcnROYW1lOiAnQ2xlYXInLFxuICAgIGNvc3Q6IDQwLFxuICAgIGhvdGtleTogJzYnLFxuICAgIGRlc2NyaXB0aW9uOiAnUmVtb3ZlIGhlYXQtdHJhcHBpbmcgcGFya2luZyBsb3RzIG9yIGNsZWFyIHVud2FudGVkIHRpbGVzJyxcbiAgICBhY2NlbnQ6ICcjZmI3MTg1JyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmVwYWlyJyxcbiAgICBuYW1lOiAnR3JpZCBSZXBhaXInLFxuICAgIHNob3J0TmFtZTogJ1JlcGFpcicsXG4gICAgY29zdDogNzAsXG4gICAgaG90a2V5OiAnNycsXG4gICAgZGVzY3JpcHRpb246ICdSZXN0b3JlIGJyb3duZWQtb3V0IGJ1aWxkaW5ncyBvciBmaXggc2NvcmNoZWQgcmFpbCB0cmFja3MnLFxuICAgIGFjY2VudDogJyNmOTczMTYnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRPT0xfTUFQOiBSZWNvcmQ8VG9vbElkLCBUb29sQ29uZmlnPiA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgVE9PTFMubWFwKCh0KSA9PiBbdC5pZCwgdF0pXG4pIGFzIFJlY29yZDxUb29sSWQsIFRvb2xDb25maWc+O1xuXG4vKiogTWFwcyB0ZW1wZXJhdHVyZSAoXHUwMEIwQykgdG8gYW4gUkdCIHR1cGxlIGZvciB0aGUgVGhlcm1hbCBJbmZyYXJlZCBPdmVybGF5ICovXG5leHBvcnQgZnVuY3Rpb24gdGVtcFRvVGhlcm1hbFJHQih0ZW1wOiBudW1iZXIpOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl0ge1xuICAvLyBDbGFtcCAyMlx1MDBCMEMgLT4gNDhcdTAwQjBDXG4gIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAodGVtcCAtIDIyKSAvIDI2KSk7XG4gIC8vIDUtc3RvcCBzY2llbnRpZmljIEZMSVIgcGFsZXR0ZTpcbiAgLy8gMC4wMCBkZWVwIGJsdWUgKCMxZDRlZDgpIC0+IDAuMjggdGVhbC9ncmVlbiAoIzEwYjk4MSkgLT4gMC41MiB3YXJtIHllbGxvdyAoI2ZhY2MxNSlcbiAgLy8gLT4gMC43NiBob3Qgb3JhbmdlLXJlZCAoI2Y5NzMxNikgLT4gMS4wMCBpbnRlbnNlIG1hZ2VudGEtcmVkICgjZjQzZjVlIC8gI2ZmMmE4NSlcbiAgY29uc3Qgc3RvcHM6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gICAgWzAuMCwgMjksIDc4LCAyMTZdLFxuICAgIFswLjI2LCAxNiwgMTg1LCAxMjldLFxuICAgIFswLjUwLCAyNTAsIDIwNCwgMjFdLFxuICAgIFswLjc0LCAyNDksIDExNSwgMjJdLFxuICAgIFswLjkyLCAyMzksIDY4LCA2OF0sXG4gICAgWzEuMCwgMjU1LCA0NSwgMTQ1XSxcbiAgXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdG9wcy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICBjb25zdCBhID0gc3RvcHNbaV07XG4gICAgY29uc3QgYiA9IHN0b3BzW2kgKyAxXTtcbiAgICBpZiAodCA+PSBhWzBdICYmIHQgPD0gYlswXSkge1xuICAgICAgY29uc3QgZiA9ICh0IC0gYVswXSkgLyAoYlswXSAtIGFbMF0pO1xuICAgICAgcmV0dXJuIFtcbiAgICAgICAgTWF0aC5yb3VuZChhWzFdICsgKGJbMV0gLSBhWzFdKSAqIGYpLFxuICAgICAgICBNYXRoLnJvdW5kKGFbMl0gKyAoYlsyXSAtIGFbMl0pICogZiksXG4gICAgICAgIE1hdGgucm91bmQoYVszXSArIChiWzNdIC0gYVszXSkgKiBmKSxcbiAgICAgIF07XG4gICAgfVxuICB9XG4gIHJldHVybiBbMjU1LCA0NSwgMTQ1XTtcbn1cbiIsICJpbXBvcnQgeyBHUklEX1NJWkUsIFRJTEVfSCwgVElMRV9XLCB0ZW1wVG9UaGVybWFsUkdCIH0gZnJvbSAnLi9jb25zdGFudHMnO1xuaW1wb3J0IHsgQ2l0eVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgR3JpZFBvaW50LCBUaWxlLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIElzb21ldHJpY1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwdWJsaWMgd2lkdGggPSAxMjgwO1xuICBwdWJsaWMgaGVpZ2h0ID0gNzIwO1xuICBwdWJsaWMgZHByID0gMTtcblxuICAvLyBDYW1lcmEgc3RhdGVcbiAgcHVibGljIGNhbVggPSAwO1xuICBwdWJsaWMgY2FtWSA9IDA7XG4gIHB1YmxpYyB6b29tID0gMS4wO1xuXG4gIC8vIFRoZXJtYWwgYmxlbmQgKDAgPSBzdHJlZXQgdmlldywgMSA9IGZ1bGwgdGhlcm1hbCBpbmZyYXJlZCBvdmVybGF5KVxuICBwdWJsaWMgdGhlcm1hbEJsZW5kID0gMDtcbiAgcHVibGljIGhvdmVyZWRUaWxlOiBHcmlkUG9pbnQgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHNlbGVjdGVkVG9vbDogVG9vbElkID0gJ3JhaWwnO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5jZW50ZXJDYW1lcmEoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcikpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICB9XG5cbiAgcHVibGljIGNlbnRlckNhbWVyYSgpOiB2b2lkIHtcbiAgICAvLyBDZW50ZXIgb2YgMTR4MTQgZGlhbW9uZCBpbiB3b3JsZCBpc29tZXRyaWMgY29vcmRpbmF0ZXNcbiAgICBjb25zdCBjZW50ZXJJc28gPSB0aGlzLmdyaWRUb1dvcmxkKChHUklEX1NJWkUgLSAxKSAvIDIsIChHUklEX1NJWkUgLSAxKSAvIDIpO1xuICAgIHRoaXMuY2FtWCA9IGNlbnRlcklzby54O1xuICAgIHRoaXMuY2FtWSA9IGNlbnRlcklzby55IC0gMTA7XG5cbiAgICAvLyBGaXQgbmljZWx5IGFjcm9zcyBkZXNrdG9wLCBlZGl0b3IgcGFuZSAofjgyMHB4KSwgYW5kIHBob25lIHZpZXdwb3J0c1xuICAgIGNvbnN0IGJvYXJkUGl4ZWxXID0gR1JJRF9TSVpFICogVElMRV9XICsgMTQwO1xuICAgIGNvbnN0IGJvYXJkUGl4ZWxIID0gR1JJRF9TSVpFICogVElMRV9IICsgMjIwO1xuICAgIGNvbnN0IGZpdFpvb20gPSBNYXRoLm1pbih0aGlzLndpZHRoIC8gYm9hcmRQaXhlbFcsIHRoaXMuaGVpZ2h0IC8gYm9hcmRQaXhlbEgpO1xuICAgIHRoaXMuem9vbSA9IE1hdGgubWF4KDAuNTgsIE1hdGgubWluKDEuMjIsIGZpdFpvb20gKiAxLjA1KSk7XG4gIH1cblxuICBwdWJsaWMgZ3JpZFRvV29ybGQoZ3g6IG51bWJlciwgZ3k6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IChneCAtIGd5KSAqIChUSUxFX1cgKiAwLjUpLFxuICAgICAgeTogKGd4ICsgZ3kpICogKFRJTEVfSCAqIDAuNSksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyB3b3JsZFRvU2NyZWVuKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiAod3ggLSB0aGlzLmNhbVgpICogdGhpcy56b29tICsgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHk6ICh3eSAtIHRoaXMuY2FtWSkgKiB0aGlzLnpvb20gKyB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNjcmVlblRvR3JpZChzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogR3JpZFBvaW50IHwgbnVsbCB7XG4gICAgY29uc3Qgd3ggPSAoc3ggLSB0aGlzLndpZHRoICogMC41KSAvIHRoaXMuem9vbSArIHRoaXMuY2FtWDtcbiAgICBjb25zdCB3eSA9IChzeSAtIHRoaXMuaGVpZ2h0ICogMC41KSAvIHRoaXMuem9vbSArIHRoaXMuY2FtWTtcbiAgICBjb25zdCBoYWxmVyA9IFRJTEVfVyAqIDAuNTtcbiAgICBjb25zdCBoYWxmSCA9IFRJTEVfSCAqIDAuNTtcbiAgICBjb25zdCBneCA9IE1hdGguZmxvb3IoKHd4IC8gaGFsZlcgKyB3eSAvIGhhbGZIKSAqIDAuNSk7XG4gICAgY29uc3QgZ3kgPSBNYXRoLmZsb29yKCh3eSAvIGhhbGZIIC0gd3ggLyBoYWxmVykgKiAwLjUpO1xuICAgIGlmIChneCA+PSAwICYmIGd5ID49IDAgJiYgZ3ggPCBHUklEX1NJWkUgJiYgZ3kgPCBHUklEX1NJWkUpIHtcbiAgICAgIHJldHVybiB7IHg6IGd4LCB5OiBneSB9O1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2ltOiBDaXR5U2ltdWxhdGlvbiwgdGhlcm1hbFRhcmdldDogYm9vbGVhbiwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoZXJtYWxUYXJnZXQgPyAxIDogMDtcbiAgICB0aGlzLnRoZXJtYWxCbGVuZCArPSAodGFyZ2V0IC0gdGhpcy50aGVybWFsQmxlbmQpICogTWF0aC5taW4oMSwgZHQgKiA3LjUpO1xuICAgIGlmIChNYXRoLmFicyh0aGlzLnRoZXJtYWxCbGVuZCAtIHRhcmdldCkgPCAwLjAwNSkgdGhpcy50aGVybWFsQmxlbmQgPSB0YXJnZXQ7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gU2t5IC8gQmFja2Ryb3AgZ3JhZGllbnQgKHNoaWZ0cyB0byBkZWVwIHRoZXJtYWwgbmF2eSBpbiBJUiBtb2RlKVxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgc2ltKTtcblxuICAgIC8vIENhbWVyYSB0cmFuc2Zvcm1cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUodGhpcy53aWR0aCAqIDAuNSwgdGhpcy5oZWlnaHQgKiAwLjUpO1xuICAgIGN0eC5zY2FsZSh0aGlzLnpvb20sIHRoaXMuem9vbSk7XG4gICAgY3R4LnRyYW5zbGF0ZSgtdGhpcy5jYW1YLCAtdGhpcy5jYW1ZKTtcblxuICAgIC8vIDIuIElzb21ldHJpYyBiYXNlIGlzbGFuZCBzbGFiIHVuZGVybmVhdGggdGhlIDE0eDE0IGNpdHlcbiAgICB0aGlzLmRyYXdDaXR5U2xhYihjdHgpO1xuXG4gICAgLy8gMy4gRHJhdyB0aWxlcyBiYWNrLXRvLWZyb250IChwYWludGVyJ3Mgb3JkZXI6IHggKyB5IGFzY2VuZGluZylcbiAgICBmb3IgKGxldCBzdW0gPSAwOyBzdW0gPD0gKEdSSURfU0laRSAtIDEpICogMjsgc3VtKyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9TSVpFOyB4KyspIHtcbiAgICAgICAgY29uc3QgeSA9IHN1bSAtIHg7XG4gICAgICAgIGlmICh5IDwgMCB8fCB5ID49IEdSSURfU0laRSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHRpbGUgPSBzaW0uZ3JpZFt5XVt4XTtcbiAgICAgICAgdGhpcy5kcmF3VGlsZShjdHgsIHNpbSwgdGlsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gQW5pbWF0ZWQgY29tbXV0ZXIgY2FycyBvbiByb2Fkc1xuICAgIHRoaXMuZHJhd0NhcnMoY3R4LCBzaW0pO1xuXG4gICAgLy8gNS4gU2xlZWsgYW5pbWF0ZWQgbGlnaHQtcmFpbCB0cmFtc1xuICAgIHRoaXMuZHJhd1RyYW1zKGN0eCwgc2ltKTtcblxuICAgIC8vIDYuIFRoZXJtYWwgSW5mcmFyZWQgT3ZlcmxheSAoc21vb3RoIHJhZGlhbnQgaGVhdC1tYXAgKyBpc290aGVybSBjb250b3VycylcbiAgICBpZiAodGhpcy50aGVybWFsQmxlbmQgPiAwLjAxKSB7XG4gICAgICB0aGlzLmRyYXdUaGVybWFsT3ZlcmxheShjdHgsIHNpbSwgdGhpcy50aGVybWFsQmxlbmQpO1xuICAgIH1cblxuICAgIC8vIDcuIEhvdmVyZWQgdGlsZSBjdXJzb3IgJiBidWlsZCBwcmV2aWV3XG4gICAgaWYgKHRoaXMuaG92ZXJlZFRpbGUpIHtcbiAgICAgIGNvbnN0IGh0ID0gc2ltLmdldFRpbGUodGhpcy5ob3ZlcmVkVGlsZS54LCB0aGlzLmhvdmVyZWRUaWxlLnkpO1xuICAgICAgaWYgKGh0KSB7XG4gICAgICAgIHRoaXMuZHJhd0hvdmVySGlnaGxpZ2h0KGN0eCwgaHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDguIFBhcnRpY2xlcyAmIGZsb2F0aW5nIHRleHRzXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc2ltKTtcbiAgICB0aGlzLmRyYXdGbG9hdGluZ1RleHRzKGN0eCwgc2ltKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA5LiBTdWJ0bGUgc2NyZWVuLWVkZ2UgdGhlcm1hbCB2aWduZXR0ZSAvIGhlYXR3YXZlIHB1bHNlXG4gICAgaWYgKHNpbS5oZWF0U3Bpa2VBY3RpdmUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4xMiArIDAuMDggKiBNYXRoLnNpbihzaW0uc2ltVGltZSAqIDUuMik7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgICAgTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC4zLFxuICAgICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43MlxuICAgICAgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0OSwgMTE1LCAyMiwgMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKDIzOSwgNjgsIDY4LCAke3B1bHNlfSlgKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50aGVybWFsQmxlbmQgPiAwLjA1KSB7XG4gICAgICAvLyBTdWJ0bGUgSVIgdmlld2ZpbmRlciBjb3JuZXIgYnJhY2tldHNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MSwgMTQ2LCA2MCwgJHswLjQyICogdGhpcy50aGVybWFsQmxlbmR9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGNvbnN0IG0gPSAxODtcbiAgICAgIGNvbnN0IGIgPSAxODtcbiAgICAgIC8vIFRvcC1sZWZ0LCB0b3AtcmlnaHQsIGJvdHRvbS1sZWZ0LCBib3R0b20tcmlnaHQgc3VidGxlIGNvcm5lcnNcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8obSwgbSArIGIpOyBjdHgubGluZVRvKG0sIG0pOyBjdHgubGluZVRvKG0gKyBiLCBtKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy53aWR0aCAtIG0gLSBiLCBtKTsgY3R4LmxpbmVUbyh0aGlzLndpZHRoIC0gbSwgbSk7IGN0eC5saW5lVG8odGhpcy53aWR0aCAtIG0sIG0gKyBiKTtcbiAgICAgIGN0eC5tb3ZlVG8obSwgdGhpcy5oZWlnaHQgLSBtIC0gYik7IGN0eC5saW5lVG8obSwgdGhpcy5oZWlnaHQgLSBtKTsgY3R4LmxpbmVUbyhtICsgYiwgdGhpcy5oZWlnaHQgLSBtKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy53aWR0aCAtIG0gLSBiLCB0aGlzLmhlaWdodCAtIG0pOyBjdHgubGluZVRvKHRoaXMud2lkdGggLSBtLCB0aGlzLmhlaWdodCAtIG0pOyBjdHgubGluZVRvKHRoaXMud2lkdGggLSBtLCB0aGlzLmhlaWdodCAtIG0gLSBiKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogQ2l0eVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIHRoaXMuaGVpZ2h0KTtcbiAgICBpZiAodGhpcy50aGVybWFsQmxlbmQgPiAwLjUpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMDcwYjE2Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzBmMTcyYScpO1xuICAgIH0gZWxzZSBpZiAoc2ltLmhlYXRTcGlrZUFjdGl2ZSkge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMyYTIyMjQnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMWQyNzMwJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMTYyODM2Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzFlM2E0NCcpO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGFyY2hpdGVjdHVyYWwgYmx1ZXByaW50IGdyaWQgZG90cyBpbiBiYWNrZHJvcFxuICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgdGhpcy50aGVybWFsQmxlbmQgPiAwLjVcbiAgICAgICAgPyAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJ1xuICAgICAgICA6ICdyZ2JhKDE0OCwgMjEwLCAxODksIDAuMDcpJztcbiAgICBjb25zdCBzdGVwID0gMzY7XG4gICAgZm9yIChsZXQgeSA9IDE4OyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gc3RlcCkge1xuICAgICAgZm9yIChsZXQgeCA9IDE4OyB4IDwgdGhpcy53aWR0aDsgeCArPSBzdGVwKSB7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4LCB5LCAyLCAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDaXR5U2xhYihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHRvcCA9IHRoaXMuZ3JpZFRvV29ybGQoMCwgMCk7XG4gICAgY29uc3QgcmlnaHQgPSB0aGlzLmdyaWRUb1dvcmxkKEdSSURfU0laRSwgMCk7XG4gICAgY29uc3QgYm90dG9tID0gdGhpcy5ncmlkVG9Xb3JsZChHUklEX1NJWkUsIEdSSURfU0laRSk7XG4gICAgY29uc3QgbGVmdCA9IHRoaXMuZ3JpZFRvV29ybGQoMCwgR1JJRF9TSVpFKTtcbiAgICBjb25zdCBkZXB0aCA9IDIyO1xuXG4gICAgLy8gTGVmdCBmb3VuZGF0aW9uIHdhbGxcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhsZWZ0LngsIGxlZnQueSk7XG4gICAgY3R4LmxpbmVUbyhib3R0b20ueCwgYm90dG9tLnkpO1xuICAgIGN0eC5saW5lVG8oYm90dG9tLngsIGJvdHRvbS55ICsgZGVwdGgpO1xuICAgIGN0eC5saW5lVG8obGVmdC54LCBsZWZ0LnkgKyBkZXB0aCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFJpZ2h0IGZvdW5kYXRpb24gd2FsbFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGJvdHRvbS54LCBib3R0b20ueSk7XG4gICAgY3R4LmxpbmVUbyhyaWdodC54LCByaWdodC55KTtcbiAgICBjdHgubGluZVRvKHJpZ2h0LngsIHJpZ2h0LnkgKyBkZXB0aCk7XG4gICAgY3R4LmxpbmVUbyhib3R0b20ueCwgYm90dG9tLnkgKyBkZXB0aCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSByaW0gaGlnaGxpZ2h0XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odG9wLngsIHRvcC55KTtcbiAgICBjdHgubGluZVRvKHJpZ2h0LngsIHJpZ2h0LnkpO1xuICAgIGN0eC5saW5lVG8oYm90dG9tLngsIGJvdHRvbS55KTtcbiAgICBjdHgubGluZVRvKGxlZnQueCwgbGVmdC55KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAyMTAsIDE4OSwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpbGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogQ2l0eVNpbXVsYXRpb24sIHRpbGU6IFRpbGUpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9Xb3JsZCh0aWxlLngsIHRpbGUueSk7XG4gICAgY29uc3QgaHcgPSBUSUxFX1cgKiAwLjU7XG4gICAgY29uc3QgaGggPSBUSUxFX0ggKiAwLjU7XG5cbiAgICAvLyBHcm91bmQgZGlhbW9uZCBjb2xvciBieSB0aWxlIHR5cGVcbiAgICBsZXQgZ3JvdW5kRmlsbCA9ICcjOGFhODhiJzsgLy8gdmFjYW50IGRyeSB1cmJhbiBtZWFkb3dcbiAgICBpZiAodGlsZS50eXBlID09PSAncm9hZCcpIGdyb3VuZEZpbGwgPSAnIzNiNDI0ZCc7XG4gICAgZWxzZSBpZiAodGlsZS50eXBlID09PSAncGFya2luZycpIGdyb3VuZEZpbGwgPSAnIzMxMzc0Mic7XG4gICAgZWxzZSBpZiAodGlsZS50eXBlID09PSAncGFyaycpIGdyb3VuZEZpbGwgPSAnIzNmOWI1ZSc7XG4gICAgZWxzZSBpZiAodGlsZS50eXBlID09PSAnY29tbWVyY2lhbCcpIGdyb3VuZEZpbGwgPSAnIzY0NzQ4Yic7XG4gICAgZWxzZSBpZiAodGlsZS50eXBlID09PSAncmVzaWRlbnRpYWwnKSBncm91bmRGaWxsID0gJyM3ODk4NzknO1xuICAgIGVsc2UgaWYgKHRpbGUudHlwZSA9PT0gJ21peGVkX3VzZScpIGdyb3VuZEZpbGwgPSAnIzVkYTQ3YSc7XG4gICAgZWxzZSBpZiAodGlsZS50eXBlID09PSAncmFpbCcpIGdyb3VuZEZpbGwgPSB0aWxlLm92ZXJSb2FkID8gJyMzYjQyNGQnIDogJyM2YzhkN2EnO1xuICAgIGVsc2UgaWYgKHRpbGUudHlwZSA9PT0gJ3N0YXRpb24nKSBncm91bmRGaWxsID0gJyM0YjY4NzUnO1xuXG4gICAgLy8gQmFzZSBpc29tZXRyaWMgZGlhbW9uZFxuICAgIHRoaXMuZmlsbERpYW1vbmQoY3R4LCBwLngsIHAueSwgaHcsIGhoLCBncm91bmRGaWxsLCAncmdiYSgxNSwgMjMsIDQyLCAwLjI4KScpO1xuXG4gICAgLy8gVHlwZS1zcGVjaWZpYyBjcmlzcCBlY28tdXJiYW5pc3QgaXNvbWV0cmljIHN0cnVjdHVyZXNcbiAgICBjb25zdCBwb3BTY2FsZSA9IHRpbGUuYnVpbGRBbmltID4gMCA/IDEgKyBNYXRoLnNpbih0aWxlLmJ1aWxkQW5pbSAqIE1hdGguUEkpICogMC4xMiA6IDE7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAocG9wU2NhbGUgIT09IDEpIHtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkgKyBoaCk7XG4gICAgICBjdHguc2NhbGUoMSwgcG9wU2NhbGUpO1xuICAgICAgY3R4LnRyYW5zbGF0ZSgtcC54LCAtKHAueSArIGhoKSk7XG4gICAgfVxuXG4gICAgc3dpdGNoICh0aWxlLnR5cGUpIHtcbiAgICAgIGNhc2UgJ3ZhY2FudCc6XG4gICAgICAgIHRoaXMuZHJhd1ZhY2FudERldGFpbHMoY3R4LCBwLngsIHAueSwgdGlsZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncm9hZCc6XG4gICAgICAgIHRoaXMuZHJhd1JvYWREZXRhaWxzKGN0eCwgc2ltLCB0aWxlLCBwLngsIHAueSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncGFya2luZyc6XG4gICAgICAgIHRoaXMuZHJhd1BhcmtpbmdMb3QoY3R4LCBwLngsIHAueSwgdGlsZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncGFyayc6XG4gICAgICAgIHRoaXMuZHJhd1BhcmsoY3R4LCBwLngsIHAueSwgdGlsZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY29tbWVyY2lhbCc6XG4gICAgICAgIHRoaXMuZHJhd0NvbW1lcmNpYWwoY3R4LCBwLngsIHAueSwgdGlsZSwgc2ltLmJvb21BY3RpdmUpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3Jlc2lkZW50aWFsJzpcbiAgICAgICAgdGhpcy5kcmF3UmVzaWRlbnRpYWwoY3R4LCBwLngsIHAueSwgdGlsZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbWl4ZWRfdXNlJzpcbiAgICAgICAgdGhpcy5kcmF3TWl4ZWRVc2UoY3R4LCBwLngsIHAueSwgdGlsZSwgc2ltLmJvb21BY3RpdmUpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3JhaWwnOlxuICAgICAgICBpZiAodGlsZS5vdmVyUm9hZCkge1xuICAgICAgICAgIHRoaXMuZHJhd1JvYWREZXRhaWxzKGN0eCwgc2ltLCB0aWxlLCBwLngsIHAueSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kcmF3UmFpbFRyYWNrKGN0eCwgc2ltLCB0aWxlLCBwLngsIHAueSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3RhdGlvbic6XG4gICAgICAgIHRoaXMuZHJhd1JhaWxUcmFjayhjdHgsIHNpbSwgdGlsZSwgcC54LCBwLnkpO1xuICAgICAgICB0aGlzLmRyYXdTdGF0aW9uKGN0eCwgcC54LCBwLnksIHRpbGUpO1xuICAgICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQnJvd25vdXQgb3IgU2NvcmNoZWQgd2FybmluZyBiYWRnZVxuICAgIGlmICh0aWxlLmJyb3dub3V0KSB7XG4gICAgICBjb25zdCBibGluayA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4oc2ltLnNpbVRpbWUgKiA4ICsgdGlsZS54KTtcbiAgICAgIHRoaXMuZHJhd1N0YXR1c0JhZGdlKGN0eCwgcC54LCBwLnkgLSAyNiwgJ1x1MjZBMScsIGByZ2JhKDI1MSwgMTkxLCAzNiwgJHtibGlua30pYCwgJyM3ODM1MGYnKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUuc2NvcmNoZWQpIHtcbiAgICAgIGNvbnN0IGJsaW5rID0gMC42ICsgMC40ICogTWF0aC5zaW4oc2ltLnNpbVRpbWUgKiA5ICsgdGlsZS55KTtcbiAgICAgIHRoaXMuZHJhd1N0YXR1c0JhZGdlKGN0eCwgcC54LCBwLnkgLSAxMiwgJ1x1RDgzRFx1REQyNScsIGByZ2JhKDI0OSwgMTE1LCAyMiwgJHtibGlua30pYCwgJyM3YzJkMTInKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbGxEaWFtb25kKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgaHc6IG51bWJlcixcbiAgICBoaDogbnVtYmVyLFxuICAgIGZpbGw6IHN0cmluZyxcbiAgICBzdHJva2U/OiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgaHcsIHkgKyBoaCk7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgaGggKiAyKTtcbiAgICBjdHgubGluZVRvKHggLSBodywgeSArIGhoKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGZpbGw7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBpZiAoc3Ryb2tlKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJc29Cb3goXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJ4OiBudW1iZXIsXG4gICAgcnk6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICB0b3BDb2xvcjogc3RyaW5nLFxuICAgIGxlZnRDb2xvcjogc3RyaW5nLFxuICAgIHJpZ2h0Q29sb3I6IHN0cmluZyxcbiAgICBzdHJva2VDb2xvciA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuMzUpJ1xuICApOiB2b2lkIHtcbiAgICAvLyBCYXNlIGNlbnRlciBpcyAoY3gsIGN5KTsgdG9wIGRpYW1vbmQgc2l0cyBhdCBjeSAtIGhlaWdodFxuICAgIGNvbnN0IHRvcFkgPSBjeSAtIGhlaWdodDtcblxuICAgIC8vIExlZnQgd2FsbFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4IC0gcngsIHRvcFkpO1xuICAgIGN0eC5saW5lVG8oY3gsIHRvcFkgKyByeSk7XG4gICAgY3R4LmxpbmVUbyhjeCwgY3kgKyByeSk7XG4gICAgY3R4LmxpbmVUbyhjeCAtIHJ4LCBjeSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsZWZ0Q29sb3I7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2VDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMC45O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJpZ2h0IHdhbGxcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCArIHJ4LCB0b3BZKTtcbiAgICBjdHgubGluZVRvKGN4LCB0b3BZICsgcnkpO1xuICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgcnkpO1xuICAgIGN0eC5saW5lVG8oY3ggKyByeCwgY3kpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcmlnaHRDb2xvcjtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJvb2YgZGlhbW9uZFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCB0b3BZIC0gcnkpO1xuICAgIGN0eC5saW5lVG8oY3ggKyByeCwgdG9wWSk7XG4gICAgY3R4LmxpbmVUbyhjeCwgdG9wWSArIHJ5KTtcbiAgICBjdHgubGluZVRvKGN4IC0gcngsIHRvcFkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdG9wQ29sb3I7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdWYWNhbnREZXRhaWxzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgdGlsZTogVGlsZSk6IHZvaWQge1xuICAgIGNvbnN0IGN5ID0geSArIFRJTEVfSCAqIDAuNTtcbiAgICAvLyBTdWJ0bGUgZ3Jhc3MgdHVmdHNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTQsIDEwMiwgNjYsIDAuNDUpJztcbiAgICBjb25zdCBvZmYgPSAodGlsZS52YXJpYW50IC0gMS41KSAqIDY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKHggKyBvZmYsIGN5LCA1LCAyLjUsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Um9hZERldGFpbHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2ltOiBDaXR5U2ltdWxhdGlvbixcbiAgICB0aWxlOiBUaWxlLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaHcgPSBUSUxFX1cgKiAwLjU7XG4gICAgY29uc3QgaGggPSBUSUxFX0ggKiAwLjU7XG4gICAgY29uc3QgY3ggPSB4O1xuICAgIGNvbnN0IGN5ID0geSArIGhoO1xuXG4gICAgLy8gU3VidGxlIHNpZGV3YWxrIGN1cmIgYm9yZGVyXG4gICAgdGhpcy5maWxsRGlhbW9uZChjdHgsIHgsIHkgKyAyLCBodyAtIDQsIGhoIC0gMiwgJyM0NzUwNWUnKTtcblxuICAgIC8vIERhc2hlZCB5ZWxsb3cgY2VudGVybGluZXMgY29ubmVjdGluZyB0byBuZWlnaGJvcmluZyByb2Fkc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MCwgMjA0LCAyMSwgMC43MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG5cbiAgICBjb25zdCBkaXJzOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXVtdID0gW1xuICAgICAgWzEsIDAsIHggKyBodyAqIDAuNSwgeSArIGhoICogMS41XSxcbiAgICAgIFstMSwgMCwgeCAtIGh3ICogMC41LCB5ICsgaGggKiAwLjVdLFxuICAgICAgWzAsIDEsIHggLSBodyAqIDAuNSwgeSArIGhoICogMS41XSxcbiAgICAgIFswLCAtMSwgeCArIGh3ICogMC41LCB5ICsgaGggKiAwLjVdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbZHgsIGR5LCBleCwgZXldIG9mIGRpcnMpIHtcbiAgICAgIGNvbnN0IG5iID0gc2ltLmdldFRpbGUodGlsZS54ICsgZHgsIHRpbGUueSArIGR5KTtcbiAgICAgIGlmIChuYiAmJiBzaW0uaXNSb2FkVHJhdmVyc2FibGUobmIpKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICAgICAgICBjdHgubGluZVRvKGV4LCBleSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcmtpbmdMb3QoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHg6IG51bWJlciwgeTogbnVtYmVyLCB0aWxlOiBUaWxlKTogdm9pZCB7XG4gICAgY29uc3QgaHcgPSBUSUxFX1cgKiAwLjU7XG4gICAgY29uc3QgaGggPSBUSUxFX0ggKiAwLjU7XG4gICAgLy8gRGFyayBoZWF0LWFic29yYmluZyBhc3BoYWx0IHN1cmZhY2VcbiAgICB0aGlzLmZpbGxEaWFtb25kKGN0eCwgeCwgeSArIDIsIGh3IC0gMywgaGggLSAxLjUsICcjMjcyYzM1JywgJyMxZTI5M2InKTtcblxuICAgIC8vIFdoaXRlIHBhaW50ZWQgcGFya2luZyBzdGFsbCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuNDIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCBpID0gLTE7IGkgPD0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBveCA9IHggKyBpICogMTA7XG4gICAgICBjb25zdCBveSA9IHkgKyBoaCArIGkgKiA1O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhveCAtIDEwLCBveSArIDUpO1xuICAgICAgY3R4LmxpbmVUbyhveCArIDEwLCBveSAtIDUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIDIgdGlueSBwYXJrZWQgY2FycyBiYWtpbmcgb24gdGhlIGFzcGhhbHRcbiAgICBjb25zdCBwYXJrZWRDb2xvcnMgPSBbJyNjYmQ1ZTEnLCAnIzk0YTNiOCcsICcjZjg3MTcxJywgJyM2MGE1ZmEnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3QgcHggPSB4ICsgKGkgPT09IDAgPyAtMTEgOiAxMCk7XG4gICAgICBjb25zdCBweSA9IHkgKyBoaCArIChpID09PSAwID8gLTIgOiAzKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwYXJrZWRDb2xvcnNbKHRpbGUudmFyaWFudCArIGkpICUgcGFya2VkQ29sb3JzLmxlbmd0aF07XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShweCwgcHksIDYsIDMuMiwgLTAuNDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC40KSc7XG4gICAgICBjdHguZmlsbFJlY3QocHggLSAyLCBweSAtIDIsIDQsIDIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcmsoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHg6IG51bWJlciwgeTogbnVtYmVyLCB0aWxlOiBUaWxlKTogdm9pZCB7XG4gICAgY29uc3QgaHcgPSBUSUxFX1cgKiAwLjU7XG4gICAgY29uc3QgaGggPSBUSUxFX0ggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB5ICsgaGg7XG5cbiAgICAvLyBMdXNoIHBlcm1lYWJsZSB0dXJmIHdpdGggYmlvc3dhbGUgcG9uZCBvciBwYXRoXG4gICAgdGhpcy5maWxsRGlhbW9uZChjdHgsIHgsIHkgKyAyLCBodyAtIDQsIGhoIC0gMiwgJyM0N2I4NmUnKTtcblxuICAgIC8vIFBlcm1lYWJsZSBncmF2ZWwgcGF0aCAvIGJpb3N3YWxlIHdhdGVyIGZlYXR1cmVcbiAgICBjdHguZmlsbFN0eWxlID0gdGlsZS52YXJpYW50ICUgMiA9PT0gMCA/ICcjMzhiZGY4JyA6ICcjZDZkM2M0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoeCArIDIsIGN5ICsgMiwgMTEsIDUuNSwgMC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIDMgbGF5ZXJlZCBlY28tdXJiYW5pc3QgdHJlZXMgd2l0aCBzb2Z0IGdyb3VuZCBzaGFkb3dzXG4gICAgY29uc3QgdHJlZVBvc2l0aW9ucyA9IFtcbiAgICAgIHsgZHg6IC0xMywgZHk6IC0yLCByOiA5LjUsIGM6ICcjMjJjNTVlJywgdG9wOiAnIzg2ZWZhYycgfSxcbiAgICAgIHsgZHg6IDEyLCBkeTogLTQsIHI6IDguNSwgYzogJyMxNmEzNGEnLCB0b3A6ICcjNGFkZTgwJyB9LFxuICAgICAgeyBkeDogLTEsIGR5OiAtOSwgcjogMTAuNSwgYzogJyMxNTgwM2QnLCB0b3A6ICcjNGFkZTgwJyB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCB0ciBvZiB0cmVlUG9zaXRpb25zKSB7XG4gICAgICBjb25zdCB0eCA9IHggKyB0ci5keDtcbiAgICAgIGNvbnN0IHR5ID0gY3kgKyB0ci5keTtcbiAgICAgIC8vIFNoYWRvd1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCA0MCwgMjUsIDAuMjgpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKHR4ICsgMywgdHkgKyA2LCB0ci5yICogMC45LCB0ci5yICogMC40NSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIC8vIFRydW5rXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM3ODM1MGYnO1xuICAgICAgY3R4LmZpbGxSZWN0KHR4IC0gMS41LCB0eSAtIDIsIDMsIDcpO1xuICAgICAgLy8gRm9saWFnZSBjYW5vcHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB0ci5jO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0eCwgdHkgLSA2LCB0ci5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgLy8gU3VubGl0IGNhbm9weSBjcm93blxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRyLnRvcDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModHggLSAyLjIsIHR5IC0gOC41LCB0ci5yICogMC41NiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb21tZXJjaWFsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdGlsZTogVGlsZSxcbiAgICBib29tQWN0aXZlOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN5ID0geSArIFRJTEVfSCAqIDAuNTtcbiAgICBjb25zdCBoID0gMzQgKyB0aWxlLnZhcmlhbnQgKiA3O1xuICAgIGNvbnN0IGRpbSA9IHRpbGUuYnJvd25vdXQ7XG4gICAgY29uc3QgdG9wQ29sb3IgPSB0aWxlLmNvb2xSb29mXG4gICAgICA/ICcjZjhmYWZjJ1xuICAgICAgOiBkaW1cbiAgICAgICAgPyAnIzMzNDE1NSdcbiAgICAgICAgOiAnIzQ3NTU2OSc7XG4gICAgY29uc3QgbGVmdENvbG9yID0gZGltID8gJyMxZTI5M2InIDogJyM2NDc0OGInO1xuICAgIGNvbnN0IHJpZ2h0Q29sb3IgPSBkaW0gPyAnIzBmMTcyYScgOiAnIzNiNGI2MSc7XG5cbiAgICB0aGlzLmRyYXdJc29Cb3goY3R4LCB4LCBjeSArIDQsIDI0LCAxMiwgaCwgdG9wQ29sb3IsIGxlZnRDb2xvciwgcmlnaHRDb2xvcik7XG5cbiAgICAvLyBHbGFzcyBjdXJ0YWluLXdhbGwgd2luZG93c1xuICAgIGNvbnN0IHdpbkNvbG9yID0gZGltXG4gICAgICA/ICdyZ2JhKDMwLCA0MSwgNTksIDAuNiknXG4gICAgICA6IGJvb21BY3RpdmVcbiAgICAgICAgPyAncmdiYSgyNTQsIDI0MCwgMTM4LCAwLjg1KSdcbiAgICAgICAgOiAncmdiYSgxMjUsIDIxMSwgMjUyLCAwLjY1KSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHdpbkNvbG9yO1xuICAgIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IDQ7IHJvdysrKSB7XG4gICAgICBjb25zdCB3eSA9IGN5IC0gNCAtIHJvdyAqIDc7XG4gICAgICBpZiAod3kgPCBjeSAtIGggKyA2KSBicmVhaztcbiAgICAgIGN0eC5maWxsUmVjdCh4IC0gMTgsIHd5LCAxMiwgMy4yKTtcbiAgICAgIGN0eC5maWxsUmVjdCh4ICsgNiwgd3ksIDEyLCAzLjIpO1xuICAgIH1cblxuICAgIGlmICh0aWxlLmNvb2xSb29mKSB7XG4gICAgICB0aGlzLmRyYXdDb29sUm9vZkJhZGdlKGN0eCwgeCwgY3kgKyA0IC0gaCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERhcmsgSFZBQyBib3ggb24gdW5yZXRyb2ZpdHRlZCByb29mXG4gICAgICB0aGlzLmRyYXdJc29Cb3goY3R4LCB4ICsgMiwgY3kgKyAzIC0gaCwgNywgMy41LCA0LCAnIzY0NzQ4YicsICcjNDc1NTY5JywgJyMzMzQxNTUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdSZXNpZGVudGlhbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgeDogbnVtYmVyLCB5OiBudW1iZXIsIHRpbGU6IFRpbGUpOiB2b2lkIHtcbiAgICBjb25zdCBjeSA9IHkgKyBUSUxFX0ggKiAwLjU7XG4gICAgY29uc3QgaCA9IDE3ICsgKHRpbGUudmFyaWFudCAlIDIpICogNDtcbiAgICBjb25zdCBkaW0gPSB0aWxlLmJyb3dub3V0O1xuICAgIGNvbnN0IHRvcENvbG9yID0gdGlsZS5jb29sUm9vZiA/ICcjZjhmYWZjJyA6IGRpbSA/ICcjNDc1NTY5JyA6ICcjOWE2YjUyJztcbiAgICBjb25zdCBsZWZ0Q29sb3IgPSBkaW0gPyAnIzMzNDE1NScgOiAnI2NiZDVlMSc7XG4gICAgY29uc3QgcmlnaHRDb2xvciA9IGRpbSA/ICcjMWUyOTNiJyA6ICcjOTRhM2I4JztcblxuICAgIHRoaXMuZHJhd0lzb0JveChjdHgsIHgsIGN5ICsgNCwgMjAsIDEwLCBoLCB0b3BDb2xvciwgbGVmdENvbG9yLCByaWdodENvbG9yKTtcblxuICAgIC8vIFNtYWxsIHdpbmRvd3NcbiAgICBjdHguZmlsbFN0eWxlID0gZGltID8gJyMxZTI5M2InIDogJyNmZWYwOGEnO1xuICAgIGN0eC5maWxsUmVjdCh4IC0gMTMsIGN5IC0gNiwgNSwgNCk7XG4gICAgY3R4LmZpbGxSZWN0KHggKyA4LCBjeSAtIDYsIDUsIDQpO1xuXG4gICAgaWYgKHRpbGUuY29vbFJvb2YpIHtcbiAgICAgIHRoaXMuZHJhd0Nvb2xSb29mQmFkZ2UoY3R4LCB4LCBjeSArIDQgLSBoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdNaXhlZFVzZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHRpbGU6IFRpbGUsXG4gICAgYm9vbUFjdGl2ZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjeSA9IHkgKyBUSUxFX0ggKiAwLjU7XG4gICAgY29uc3QgaCA9IDI3ICsgKHRpbGUudmFyaWFudCAlIDIpICogNTtcbiAgICBjb25zdCBkaW0gPSB0aWxlLmJyb3dub3V0O1xuXG4gICAgLy8gV2FybSBlY28tdGltYmVyICYgdGVycmFjb3R0YSBtaWQtcmlzZSB3aXRoIGdyZWVuIHRlcnJhY2VcbiAgICBjb25zdCB0b3BDb2xvciA9IHRpbGUuY29vbFJvb2YgPyAnI2Y4ZmFmYycgOiBkaW0gPyAnIzMzNDE1NScgOiAnIzRhZGU4MCc7XG4gICAgY29uc3QgbGVmdENvbG9yID0gZGltID8gJyMzMzQxNTUnIDogJyNlMmEzNzgnO1xuICAgIGNvbnN0IHJpZ2h0Q29sb3IgPSBkaW0gPyAnIzFlMjkzYicgOiAnI2MwN2E1Mic7XG5cbiAgICB0aGlzLmRyYXdJc29Cb3goY3R4LCB4LCBjeSArIDQsIDIzLCAxMS41LCBoLCB0b3BDb2xvciwgbGVmdENvbG9yLCByaWdodENvbG9yKTtcblxuICAgIC8vIEdyb3VuZC1mbG9vciByZXRhaWwgYXduaW5nIChnbG93aW5nIGluIHRlYWwvZ29sZClcbiAgICBjdHguZmlsbFN0eWxlID0gZGltID8gJyMxZTI5M2InIDogYm9vbUFjdGl2ZSA/ICcjZmFjYzE1JyA6ICcjMmRkNGJmJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4IC0gMjEsIGN5IC0gMyk7XG4gICAgY3R4LmxpbmVUbyh4IC0gMiwgY3kgKyA2KTtcbiAgICBjdHgubGluZVRvKHggLSAyLCBjeSArIDEwKTtcbiAgICBjdHgubGluZVRvKHggLSAyMSwgY3kgKyAxKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFVwcGVyIGFwYXJ0bWVudCB3aW5kb3dzXG4gICAgY3R4LmZpbGxTdHlsZSA9IGRpbSA/ICcjMGYxNzJhJyA6ICcjZmVmOWMzJztcbiAgICBmb3IgKGxldCByb3cgPSAxOyByb3cgPD0gMjsgcm93KyspIHtcbiAgICAgIGNvbnN0IHd5ID0gY3kgLSA2IC0gcm93ICogNztcbiAgICAgIGN0eC5maWxsUmVjdCh4IC0gMTYsIHd5LCAxMCwgMy4yKTtcbiAgICAgIGN0eC5maWxsUmVjdCh4ICsgNiwgd3ksIDEwLCAzLjIpO1xuICAgIH1cblxuICAgIGlmICh0aWxlLmNvb2xSb29mKSB7XG4gICAgICB0aGlzLmRyYXdDb29sUm9vZkJhZGdlKGN0eCwgeCwgY3kgKyA0IC0gaCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29vbFJvb2ZCYWRnZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgeDogbnVtYmVyLCB0b3BZOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBDcmlzcCB3aGl0ZSByZWZsZWN0aXZlIHNoZWVuICsgbWluaSBibHVlIHNvbGFyIHBhbmVsIHN0cmlwXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCB0b3BZIC0gNCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgOSwgdG9wWSArIDAuNSk7XG4gICAgY3R4LmxpbmVUbyh4LCB0b3BZICsgNSk7XG4gICAgY3R4LmxpbmVUbyh4IC0gOSwgdG9wWSArIDAuNSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JhaWxUcmFjayhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IENpdHlTaW11bGF0aW9uLFxuICAgIHRpbGU6IFRpbGUsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBodyA9IFRJTEVfVyAqIDAuNTtcbiAgICBjb25zdCBoaCA9IFRJTEVfSCAqIDAuNTtcbiAgICBjb25zdCBjeCA9IHg7XG4gICAgY29uc3QgY3kgPSB5ICsgaGg7XG5cbiAgICBjb25zdCBkaXJzOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXVtdID0gW1xuICAgICAgWzEsIDAsIHggKyBodyAqIDAuNSwgeSArIGhoICogMS41XSxcbiAgICAgIFstMSwgMCwgeCAtIGh3ICogMC41LCB5ICsgaGggKiAwLjVdLFxuICAgICAgWzAsIDEsIHggLSBodyAqIDAuNSwgeSArIGhoICogMS41XSxcbiAgICAgIFswLCAtMSwgeCArIGh3ICogMC41LCB5ICsgaGggKiAwLjVdLFxuICAgIF07XG5cbiAgICBjb25zdCBjb25uZWN0ZWREaXJzID0gZGlycy5maWx0ZXIoKFtkeCwgZHldKSA9PiB7XG4gICAgICBjb25zdCBuYiA9IHNpbS5nZXRUaWxlKHRpbGUueCArIGR4LCB0aWxlLnkgKyBkeSk7XG4gICAgICByZXR1cm4gbmIgIT09IG51bGwgJiYgc2ltLmlzUmFpbFRpbGUobmIpO1xuICAgIH0pO1xuXG4gICAgLy8gR3JhdmVsIGJhbGxhc3QgYmVkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGlsZS5zY29yY2hlZCA/ICcjN2MyZDEyJyA6ICcjNDc1NTY5JztcbiAgICBjdHgubGluZVdpZHRoID0gOTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGlmIChjb25uZWN0ZWREaXJzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY3R4Lm1vdmVUbyhjeCAtIDEyLCBjeSAtIDYpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIDEyLCBjeSArIDYpO1xuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGNvbnN0IFssICwgZXgsIGV5XSBvZiBjb25uZWN0ZWREaXJzKSB7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3gsIGN5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhleCwgZXkpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTbGVlayBzaWx2ZXItY3lhbiBndWlkZSByYWlsXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGlsZS5zY29yY2hlZCA/ICcjZjk3MzE2JyA6ICcjMzhiZGY4JztcbiAgICBjdHgubGluZVdpZHRoID0gMy4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBpZiAoY29ubmVjdGVkRGlycy5sZW5ndGggPT09IDApIHtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggLSAxMiwgY3kgLSA2KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyAxMiwgY3kgKyA2KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZm9yIChjb25zdCBbLCAsIGV4LCBleV0gb2YgY29ubmVjdGVkRGlycykge1xuICAgICAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgICAgIGN0eC5saW5lVG8oZXgsIGV5KTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ2VudGVyIG1ldGFsbGljIGdsaW50XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRpbGUuc2NvcmNoZWQgPyAnI2ZkZTA0NycgOiAnI2UwZjJmZSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCAyLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGlvbihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgeDogbnVtYmVyLCB5OiBudW1iZXIsIHRpbGU6IFRpbGUpOiB2b2lkIHtcbiAgICBjb25zdCBjeSA9IHkgKyBUSUxFX0ggKiAwLjU7XG4gICAgLy8gU2xlZWsgZ2xhc3MgJiBzdGVlbCB0cmFuc2l0IGNhbm9weVxuICAgIGNvbnN0IGNhbm9weVRvcCA9IHRpbGUuY29vbFJvb2ZcbiAgICAgID8gJyNmOGZhZmMnXG4gICAgICA6IHRpbGUuY29ubmVjdGVkXG4gICAgICAgID8gJyMyZGQ0YmYnXG4gICAgICAgIDogJyM5NGEzYjgnO1xuICAgIHRoaXMuZHJhd0lzb0JveChjdHgsIHgsIGN5IC0gMiwgMjIsIDExLCAxNCwgY2Fub3B5VG9wLCAnIzBmNzY2ZScsICcjMTE1ZTU5Jyk7XG5cbiAgICAvLyBHbG93aW5nIHRyYW5zaXQgaHViIGJlYWNvblxuICAgIGN0eC5maWxsU3R5bGUgPSB0aWxlLmNvbm5lY3RlZCA/ICcjNWVlYWQ0JyA6ICcjY2JkNWUxJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCBjeSAtIDE5LCA0LjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGlmICh0aWxlLmNvb2xSb29mKSB7XG4gICAgICB0aGlzLmRyYXdDb29sUm9vZkJhZGdlKGN0eCwgeCwgY3kgLSAxNik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FycyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBDaXR5U2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2FyIG9mIHNpbS5jYXJzKSB7XG4gICAgICBjb25zdCBneCA9IGNhci54ICsgKGNhci50eCAtIGNhci54KSAqIGNhci5wcm9ncmVzcztcbiAgICAgIGNvbnN0IGd5ID0gY2FyLnkgKyAoY2FyLnR5IC0gY2FyLnkpICogY2FyLnByb2dyZXNzO1xuICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvV29ybGQoZ3gsIGd5KTtcbiAgICAgIGNvbnN0IGN5ID0gcC55ICsgVElMRV9IICogMC41O1xuXG4gICAgICAvLyBTaGFkb3dcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgwLDAsMCwwLjMyKSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShwLngsIGN5ICsgMiwgNiwgMywgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gQ2FyIGJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjYXIuc3RhbGxlZCA/ICcjZWY0NDQ0JyA6IGNhci5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QocC54IC0gNS41LCBjeSAtIDMuNSwgMTEsIDYsIDIuNSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC43KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMC45O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RyYW1zKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IENpdHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB0cmFtIG9mIHNpbS50cmFtcykge1xuICAgICAgaWYgKHRyYW0ucGF0aC5sZW5ndGggPCAyKSBjb250aW51ZTtcbiAgICAgIC8vIERyYXcgMiBhcnRpY3VsYXRlZCBzbGVlayBsaWdodC1yYWlsIGNhcnNcbiAgICAgIGZvciAobGV0IHNlZyA9IDA7IHNlZyA8IDI7IHNlZysrKSB7XG4gICAgICAgIGNvbnN0IHNlZ1Byb2cgPSBNYXRoLm1heChcbiAgICAgICAgICAwLFxuICAgICAgICAgIE1hdGgubWluKHRyYW0ucGF0aC5sZW5ndGggLSAxLCB0cmFtLnByb2dyZXNzIC0gc2VnICogMC4yOCAqIHRyYW0uZGlyZWN0aW9uKVxuICAgICAgICApO1xuICAgICAgICBjb25zdCBpZHggPSBNYXRoLm1pbih0cmFtLnBhdGgubGVuZ3RoIC0gMiwgTWF0aC5mbG9vcihzZWdQcm9nKSk7XG4gICAgICAgIGNvbnN0IGZyYWMgPSBzZWdQcm9nIC0gaWR4O1xuICAgICAgICBjb25zdCBhID0gdHJhbS5wYXRoW2lkeF07XG4gICAgICAgIGNvbnN0IGIgPSB0cmFtLnBhdGhbaWR4ICsgMV07XG4gICAgICAgIGNvbnN0IGd4ID0gYS54ICsgKGIueCAtIGEueCkgKiBmcmFjO1xuICAgICAgICBjb25zdCBneSA9IGEueSArIChiLnkgLSBhLnkpICogZnJhYztcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvV29ybGQoZ3gsIGd5KTtcbiAgICAgICAgY29uc3QgY3kgPSBwLnkgKyBUSUxFX0ggKiAwLjU7XG5cbiAgICAgICAgLy8gU29mdCBjeWFuIHVuZGVyZ2xvd1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gdHJhbS5zdGFsbGVkXG4gICAgICAgICAgPyAncmdiYSgyNDksIDExNSwgMjIsIDAuMzgpJ1xuICAgICAgICAgIDogJ3JnYmEoNDUsIDIxMiwgMTkxLCAwLjM1KSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmVsbGlwc2UocC54LCBjeSArIDIsIDExLCA1LjUsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICAvLyBTbGVlayB0cmFtIGNhcnJpYWdlXG4gICAgICAgIHRoaXMuZHJhd0lzb0JveChcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgcC54LFxuICAgICAgICAgIGN5ICsgMSxcbiAgICAgICAgICA5LFxuICAgICAgICAgIDQuNSxcbiAgICAgICAgICA4LFxuICAgICAgICAgICcjZjhmYWZjJyxcbiAgICAgICAgICB0cmFtLnN0YWxsZWQgPyAnI2Y5NzMxNicgOiB0cmFtLmNvbG9yLFxuICAgICAgICAgICcjMGY3NjZlJyxcbiAgICAgICAgICAncmdiYSgxNSwgMjMsIDQyLCAwLjY1KSdcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaGVybWFsT3ZlcmxheShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IENpdHlTaW11bGF0aW9uLFxuICAgIGFscGhhOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaHcgPSBUSUxFX1cgKiAwLjU7XG4gICAgY29uc3QgaGggPSBUSUxFX0ggKiAwLjU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIDEuIERhcmtlbiBzdHJlZXQgZGV0YWlsIHNsaWdodGx5IHNvIElSIGZhbHNlLWNvbG9yIHBvcHMgdml2aWRseVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9TSVpFOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9TSVpFOyB4KyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHNpbS5ncmlkW3ldW3hdO1xuICAgICAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9Xb3JsZCh4LCB5KTtcbiAgICAgICAgY29uc3QgW3IsIGcsIGJdID0gdGVtcFRvVGhlcm1hbFJHQih0aWxlLnRlbXApO1xuICAgICAgICB0aGlzLmZpbGxEaWFtb25kKFxuICAgICAgICAgIGN0eCxcbiAgICAgICAgICBwLngsXG4gICAgICAgICAgcC55LFxuICAgICAgICAgIGh3LFxuICAgICAgICAgIGhoLFxuICAgICAgICAgIGByZ2JhKCR7cn0sICR7Z30sICR7Yn0sICR7MC41NiAqIGFscGhhfSlgLFxuICAgICAgICAgIGByZ2JhKDI1NSwgMjU1LCAyNTUsICR7MC4xNCAqIGFscGhhfSlgXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gU29mdCByYWRpYW50IHRoZXJtYWwgcGx1bWVzIG9uIGV4dHJlbWUgaG90c3BvdHMgKD40MFx1MDBCMEMpICYgY29vbCBwYXJrcyAoPDI5XHUwMEIwQylcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NjcmVlbic7XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBHUklEX1NJWkU7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCBHUklEX1NJWkU7IHgrKykge1xuICAgICAgICBjb25zdCB0aWxlID0gc2ltLmdyaWRbeV1beF07XG4gICAgICAgIGlmICh0aWxlLnRlbXAgPCA0MCAmJiB0aWxlLnRlbXAgPiAyOC41KSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvV29ybGQoeCwgeSk7XG4gICAgICAgIGNvbnN0IGN5ID0gcC55ICsgaGg7XG4gICAgICAgIGNvbnN0IFtyLCBnLCBiXSA9IHRlbXBUb1RoZXJtYWxSR0IodGlsZS50ZW1wKTtcbiAgICAgICAgY29uc3QgcmFkID0gdGlsZS50ZW1wID49IDQwID8gNDQgOiAzODtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChwLngsIGN5LCA0LCBwLngsIGN5LCByYWQpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgke3J9LCAke2d9LCAke2J9LCAkezAuNDIgKiBhbHBoYX0pYCk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKCR7cn0sICR7Z30sICR7Yn0sIDApYCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBjeSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gQ3Jpc3AgbnVtZXJpYyB0ZW1wZXJhdHVyZSByZWFkb3V0cyBvbiBob3RzcG90L2Nvb2xzcG90IHRpbGVzXG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdzb3VyY2Utb3Zlcic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfU0laRTsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfU0laRTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSBzaW0uZ3JpZFt5XVt4XTtcbiAgICAgICAgaWYgKCh4ICsgeSkgJSAyICE9PSAwICYmIHRpbGUudGVtcCA8IDQxLjUgJiYgdGlsZS50eXBlICE9PSAncGFyaycpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9Xb3JsZCh4LCB5KTtcbiAgICAgICAgY29uc3QgY3kgPSBwLnkgKyBoaDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDEwLCAxNSwgMjUsICR7MC42NiAqIGFscGhhfSlgO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5yb3VuZFJlY3QocC54IC0gMTUsIGN5IC0gNywgMzAsIDE0LCA1KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjU1LCAyNTUsICR7MC45NSAqIGFscGhhfSlgO1xuICAgICAgICBjdHguZmlsbFRleHQoYCR7dGlsZS50ZW1wLnRvRml4ZWQoMCl9XHUwMEIwYCwgcC54LCBjeSArIDAuNSk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3ZlckhpZ2hsaWdodChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGlsZTogVGlsZSk6IHZvaWQge1xuICAgIGNvbnN0IHAgPSB0aGlzLmdyaWRUb1dvcmxkKHRpbGUueCwgdGlsZS55KTtcbiAgICBjb25zdCBodyA9IFRJTEVfVyAqIDAuNTtcbiAgICBjb25zdCBoaCA9IFRJTEVfSCAqIDAuNTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgIGN0eC5saW5lVG8ocC54ICsgaHcsIHAueSArIGhoKTtcbiAgICBjdHgubGluZVRvKHAueCwgcC55ICsgaGggKiAyKTtcbiAgICBjdHgubGluZVRvKHAueCAtIGh3LCBwLnkgKyBoaCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5NCwgMjM0LCAyMTIsIDAuMjIpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNWVlYWQ0JztcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZsb2F0aW5nIHRlbXBlcmF0dXJlIGJhZGdlIHJpZ2h0IGFib3ZlIGhvdmVyZWQgdGlsZVxuICAgIGNvbnN0IGxhYmVsID0gYCR7dGlsZS50ZW1wLnRvRml4ZWQoMSl9XHUwMEIwQ2A7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoICsgMTI7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEzLCAyMywgMzAsIDAuOSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHAueCAtIHR3ICogMC41LCBwLnkgLSAxOCwgdHcsIDE4LCA2KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGNvbnN0IFtyLCBnLCBiXSA9IHRlbXBUb1RoZXJtYWxSR0IodGlsZS50ZW1wKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiKCR7cn0sJHtnfSwke2J9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcC54LCBwLnkgLSA5KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdHVzQmFkZ2UoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBpY29uOiBzdHJpbmcsXG4gICAgYmc6IHN0cmluZyxcbiAgICBib3JkZXI6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHgsIHksIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYm9yZGVyO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5mb250ID0gJzExcHggc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoaWNvbiwgeCwgeSArIDAuNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBDaXR5U2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcHQgb2Ygc2ltLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgdyA9IHRoaXMuZ3JpZFRvV29ybGQocHQueCwgcHQueSk7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHB0LmxpZmUgLyBwdC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMody54LCB3LnkgKyBUSUxFX0ggKiAwLjUgLSAoMSAtIGFscGhhKSAqIDI0LCBwdC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbG9hdGluZ1RleHRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IENpdHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgZm9yIChjb25zdCBmdCBvZiBzaW0uZmxvYXRpbmdUZXh0cykge1xuICAgICAgY29uc3QgdyA9IHRoaXMuZ3JpZFRvV29ybGQoZnQud3gsIGZ0Lnd5KTtcbiAgICAgIGNvbnN0IGZyYWMgPSAxIC0gZnQubGlmZSAvIGZ0Lm1heExpZmU7XG4gICAgICBjb25zdCB5ID0gdy55IC0gMTAgLSBmcmFjICogMzQ7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1pbigxLCBmdC5saWZlICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoOSwgMTUsIDIyLCAwLjg1KSc7XG4gICAgICBjdHguZmlsbFRleHQoZnQudGV4dCwgdy54ICsgMSwgeSArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZ0LmNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KGZ0LnRleHQsIHcueCwgeSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgQkFTRV9BTUJJRU5UX1RFTVAsXG4gIEJST1dOT1VUX1RIUkVTSE9MRCxcbiAgR09BTF9FTUlTU0lPTlMsXG4gIEdPQUxfVEVNUCxcbiAgR09BTF9XQUxLQUJJTElUWSxcbiAgR1JJRF9TSVpFLFxuICBIRUFUX1NQSUtFX0JPTlVTLFxuICBIRUFUX1NQSUtFX0RVUkFUSU9OLFxuICBIRUFUX1NQSUtFX0lOVEVSVkFMLFxuICBTQ09SQ0hfVEhSRVNIT0xELFxuICBTVEFSVElOR19CVURHRVQsXG4gIFNVQlNJRFlfQ09PTERPV04sXG4gIFNVQlNJRFlfR1JBTlQsXG4gIFRBWF9JTlRFUlZBTCxcbiAgVElMRV9IRUFUX09GRlNFVCxcbiAgVE9PTF9NQVAsXG59IGZyb20gJy4vY29uc3RhbnRzJztcbmltcG9ydCB7XG4gIEFjdGlvblJlc3VsdCxcbiAgQ2FyLFxuICBDaXR5TWV0cmljcyxcbiAgRmxvYXRpbmdUZXh0LFxuICBHcmlkUG9pbnQsXG4gIFBhcnRpY2xlLFxuICBUaWxlLFxuICBUaWxlVHlwZSxcbiAgVG9vbElkLFxuICBUcmFtLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBiYW5uZXI6IChtc2c6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ2hvdCcgfCAnYm9vbScpID0+IHZvaWQ7XG4gIHNmeDogKGtpbmQ6IHN0cmluZykgPT4gdm9pZDtcbiAgdmljdG9yeTogKG1ldHJpY3M6IENpdHlNZXRyaWNzKSA9PiB2b2lkO1xuICBtZXRyaWNzQ2hhbmdlZDogKG1ldHJpY3M6IENpdHlNZXRyaWNzKSA9PiB2b2lkO1xufVxuXG5jb25zdCBDQVJfQ09MT1JTID0gWycjZTJlOGYwJywgJyM5NGEzYjgnLCAnI2Y4NzE3MScsICcjNjBhNWZhJywgJyNmYmJmMjQnLCAnI2NiZDVlMSddO1xuY29uc3QgVFJBTV9DT0xPUlMgPSBbJyMyZGQ0YmYnLCAnIzM4YmRmOCcsICcjMzRkMzk5JywgJyNhN2YzZDAnXTtcblxuZXhwb3J0IGNsYXNzIENpdHlTaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICBwdWJsaWMgcmVhZG9ubHkgc2l6ZSA9IEdSSURfU0laRTtcbiAgcHVibGljIGdyaWQ6IFRpbGVbXVtdID0gW107XG4gIHB1YmxpYyB0cmFtczogVHJhbVtdID0gW107XG4gIHB1YmxpYyBjYXJzOiBDYXJbXSA9IFtdO1xuICBwdWJsaWMgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHB1YmxpYyBmbG9hdGluZ1RleHRzOiBGbG9hdGluZ1RleHRbXSA9IFtdO1xuXG4gIHB1YmxpYyBidWRnZXQgPSBTVEFSVElOR19CVURHRVQ7XG4gIHB1YmxpYyBzaW1UaW1lID0gMDtcbiAgcHVibGljIGhlYXRTcGlrZVRpbWVyID0gMTQ7IC8vIGZpcnN0IGhlYXR3YXZlIGFycml2ZXMgYWZ0ZXIgfjIyc1xuICBwdWJsaWMgaGVhdFNwaWtlQWN0aXZlID0gZmFsc2U7XG4gIHB1YmxpYyBoZWF0U3Bpa2VSZW1haW5pbmcgPSAwO1xuICBwdWJsaWMgaGVhdFNwaWtlRGFtYWdlVGljayA9IDA7XG4gIHB1YmxpYyBoZWF0d2F2ZXNTdXJ2aXZlZCA9IDA7XG5cbiAgcHVibGljIHRheFRpbWVyID0gMDtcbiAgcHVibGljIGJvb21BY3RpdmUgPSBmYWxzZTtcbiAgcHVibGljIGJvb21SZW1haW5pbmcgPSAwO1xuICBwdWJsaWMgYm9vbUNvb2xkb3duID0gMDtcblxuICBwdWJsaWMgc3Vic2lkeUNvb2xkb3duID0gMDtcbiAgcHVibGljIHZpY3RvcnlBY2hpZXZlZCA9IGZhbHNlO1xuICBwdWJsaWMgZW5kbGVzc01vZGUgPSBmYWxzZTtcblxuICBwdWJsaWMgbWV0cmljczogQ2l0eU1ldHJpY3MgPSB7XG4gICAgYnVkZ2V0OiBTVEFSVElOR19CVURHRVQsXG4gICAgYXZnVGVtcDogMzguMCxcbiAgICBwZWFrVGVtcDogNDQuMCxcbiAgICB3YWxrYWJpbGl0eTogMjIsXG4gICAgZW1pc3Npb25zOiA4NCxcbiAgICBjb21tdXRlTWluOiA0NSxcbiAgICBwb3B1bGF0aW9uOiAxMjAsXG4gICAgY29ubmVjdGVkU3RhdGlvbnM6IDAsXG4gICAgYWN0aXZlVHJhbXM6IDAsXG4gICAgYnJvd25vdXRDb3VudDogMCxcbiAgICBzY29yY2hlZENvdW50OiAwLFxuICAgIHBhcmtpbmdDb3VudDogMCxcbiAgICBwYXJrQ291bnQ6IDAsXG4gICAgY29vbFJvb2ZDb3VudDogMCxcbiAgICBpbmNvbWVQZXJDeWNsZTogMTIwLFxuICB9O1xuXG4gIHByaXZhdGUgbmV4dEVudGl0eUlkID0gMTtcbiAgcHJpdmF0ZSBwcmV2Q29ubmVjdGVkU3RhdGlvbnMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5yZXNldCgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMuZ3JpZCA9IFtdO1xuICAgIHRoaXMudHJhbXMgPSBbXTtcbiAgICB0aGlzLmNhcnMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cyA9IFtdO1xuICAgIHRoaXMuYnVkZ2V0ID0gU1RBUlRJTkdfQlVER0VUO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5oZWF0U3Bpa2VUaW1lciA9IDE0O1xuICAgIHRoaXMuaGVhdFNwaWtlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5oZWF0U3Bpa2VSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMuaGVhdFNwaWtlRGFtYWdlVGljayA9IDA7XG4gICAgdGhpcy5oZWF0d2F2ZXNTdXJ2aXZlZCA9IDA7XG4gICAgdGhpcy50YXhUaW1lciA9IDA7XG4gICAgdGhpcy5ib29tQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5ib29tUmVtYWluaW5nID0gMDtcbiAgICB0aGlzLmJvb21Db29sZG93biA9IDA7XG4gICAgdGhpcy5zdWJzaWR5Q29vbGRvd24gPSAwO1xuICAgIHRoaXMudmljdG9yeUFjaGlldmVkID0gZmFsc2U7XG4gICAgdGhpcy5lbmRsZXNzTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMucHJldkNvbm5lY3RlZFN0YXRpb25zID0gMDtcblxuICAgIHRoaXMuYnVpbGRJbml0aWFsTWV0cm9wb2xpcygpO1xuICAgIHRoaXMuY29tcHV0ZVRhcmdldFRlbXBlcmF0dXJlcygpO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5zaXplOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5zaXplOyB4KyspIHtcbiAgICAgICAgdGhpcy5ncmlkW3ldW3hdLnRlbXAgPSB0aGlzLmdyaWRbeV1beF0udGFyZ2V0VGVtcDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkUmFpbE5ldHdvcmsoZmFsc2UpO1xuICAgIHRoaXMuc3Bhd25Jbml0aWFsQ2FycygpO1xuICAgIHRoaXMucmVjYWxjdWxhdGVNZXRyaWNzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSW5pdGlhbE1ldHJvcG9saXMoKTogdm9pZCB7XG4gICAgLy8gMTR4MTQgcHJlLWJ1aWx0IGNhci1jb25nZXN0ZWQsIGFzcGhhbHQtaGVhdnkgbWV0cm9wb2xpc1xuICAgIC8vIExlZ2VuZDpcbiAgICAvLyAuID0gdmFjYW50LCBSID0gcm9hZCwgUCA9IHBhcmtpbmcsIEMgPSBjb21tZXJjaWFsLCBIID0gcmVzaWRlbnRpYWwsIEcgPSBwYXJrXG4gICAgY29uc3QgbGF5b3V0ID0gW1xuICAgICAgJ0hILkcuLlIuLkguLkhIJyxcbiAgICAgICdILi5ILi5SLi5ILkguLicsXG4gICAgICAnLi5QUC4uUi4uUFAuLi4nLFxuICAgICAgJ1JSUlJSUlJSUlJSUlJSJyxcbiAgICAgICcuLkNQLi5SLi5QQy4uLicsXG4gICAgICAnLi5DQy4uUi4uQ1AuLkgnLFxuICAgICAgJy4uUFAuLlIuLlBQLi4uJyxcbiAgICAgICdISENQLi5SLi5DQy5ISCcsXG4gICAgICAnLi5QUC4uUi4uUEMuLi4nLFxuICAgICAgJy4uQ0MuLlIuLlBQLi4uJyxcbiAgICAgICdSUlJSUlJSUlJSUlJSUicsXG4gICAgICAnLi5QUC4uUi4uSFAuLi4nLFxuICAgICAgJ0guLkguLlIuLkguLkcuJyxcbiAgICAgICdISC4uLi5SLi4uLi5ISCcsXG4gICAgXTtcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5zaXplOyB5KyspIHtcbiAgICAgIGNvbnN0IHJvdzogVGlsZVtdID0gW107XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMuc2l6ZTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGNoID0gbGF5b3V0W3ldPy5beF0gPz8gJy4nO1xuICAgICAgICBsZXQgdHlwZTogVGlsZVR5cGUgPSAndmFjYW50JztcbiAgICAgICAgaWYgKGNoID09PSAnUicpIHR5cGUgPSAncm9hZCc7XG4gICAgICAgIGVsc2UgaWYgKGNoID09PSAnUCcpIHR5cGUgPSAncGFya2luZyc7XG4gICAgICAgIGVsc2UgaWYgKGNoID09PSAnQycpIHR5cGUgPSAnY29tbWVyY2lhbCc7XG4gICAgICAgIGVsc2UgaWYgKGNoID09PSAnSCcpIHR5cGUgPSAncmVzaWRlbnRpYWwnO1xuICAgICAgICBlbHNlIGlmIChjaCA9PT0gJ0cnKSB0eXBlID0gJ3BhcmsnO1xuXG4gICAgICAgIHJvdy5wdXNoKHtcbiAgICAgICAgICB4LFxuICAgICAgICAgIHksXG4gICAgICAgICAgdHlwZSxcbiAgICAgICAgICBvdmVyUm9hZDogZmFsc2UsXG4gICAgICAgICAgY29vbFJvb2Y6IGZhbHNlLFxuICAgICAgICAgIHRlbXA6IEJBU0VfQU1CSUVOVF9URU1QLFxuICAgICAgICAgIHRhcmdldFRlbXA6IEJBU0VfQU1CSUVOVF9URU1QLFxuICAgICAgICAgIGJyb3dub3V0OiBmYWxzZSxcbiAgICAgICAgICBzY29yY2hlZDogZmFsc2UsXG4gICAgICAgICAgY29ubmVjdGVkOiBmYWxzZSxcbiAgICAgICAgICB2YXJpYW50OiAoeCAqIDcgKyB5ICogMTMpICUgNCxcbiAgICAgICAgICBidWlsZEFuaW06IDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5ncmlkLnB1c2gocm93KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaW5Cb3VuZHMoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICByZXR1cm4geCA+PSAwICYmIHkgPj0gMCAmJiB4IDwgdGhpcy5zaXplICYmIHkgPCB0aGlzLnNpemU7XG4gIH1cblxuICBwdWJsaWMgZ2V0VGlsZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IFRpbGUgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5pbkJvdW5kcyh4LCB5KSA/IHRoaXMuZ3JpZFt5XVt4XSA6IG51bGw7XG4gIH1cblxuICBwdWJsaWMgaXNSYWlsVGlsZSh0OiBUaWxlKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHQudHlwZSA9PT0gJ3JhaWwnIHx8IHQudHlwZSA9PT0gJ3N0YXRpb24nO1xuICB9XG5cbiAgcHVibGljIGlzUm9hZFRyYXZlcnNhYmxlKHQ6IFRpbGUpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdC50eXBlID09PSAncm9hZCcgfHwgKHQudHlwZSA9PT0gJ3JhaWwnICYmIHQub3ZlclJvYWQpO1xuICB9XG5cbiAgcHVibGljIGNhbkFwcGx5Q29vbFJvb2YodDogVGlsZSk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdC5jb29sUm9vZiAmJlxuICAgICAgKHQudHlwZSA9PT0gJ2NvbW1lcmNpYWwnIHx8XG4gICAgICAgIHQudHlwZSA9PT0gJ3Jlc2lkZW50aWFsJyB8fFxuICAgICAgICB0LnR5cGUgPT09ICdtaXhlZF91c2UnIHx8XG4gICAgICAgIHQudHlwZSA9PT0gJ3N0YXRpb24nKVxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgYXBwbHlUb29sKHg6IG51bWJlciwgeTogbnVtYmVyLCB0b29sSWQ6IFRvb2xJZCk6IEFjdGlvblJlc3VsdCB7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZ2V0VGlsZSh4LCB5KTtcbiAgICBpZiAoIXRpbGUpIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJ091dCBvZiBjaXR5IGJvdW5kcycsIHNmeDogJ2Vycm9yJyB9O1xuICAgIH1cblxuICAgIGNvbnN0IGNmZyA9IFRPT0xfTUFQW3Rvb2xJZF07XG5cbiAgICAvLyBTcGVjaWFsIGNoZWNrIGZvciByZXBhaXIgKG9ubHkgdmFsaWQgb24gZGFtYWdlZCB0aWxlcylcbiAgICBpZiAodG9vbElkID09PSAncmVwYWlyJykge1xuICAgICAgaWYgKCF0aWxlLmJyb3dub3V0ICYmICF0aWxlLnNjb3JjaGVkKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICAgIG1lc3NhZ2U6ICdTZWxlY3QgYSBicm93bmVkLW91dCBidWlsZGluZyBvciBzY29yY2hlZCByYWlsIHRvIHJlcGFpcicsXG4gICAgICAgICAgc2Z4OiAnZXJyb3InLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYnVkZ2V0IDwgY2ZnLmNvc3QpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiBgTmVlZCAkJHtjZmcuY29zdH0gKG9yIHVzZSBTdWJzaWR5ISlgLCBzZng6ICdlcnJvcicgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYnVkZ2V0IC09IGNmZy5jb3N0O1xuICAgICAgdGlsZS5icm93bm91dCA9IGZhbHNlO1xuICAgICAgdGlsZS5zY29yY2hlZCA9IGZhbHNlO1xuICAgICAgdGlsZS50ZW1wID0gTWF0aC5taW4odGlsZS50ZW1wLCAzNC41KTtcbiAgICAgIHRpbGUuYnVpbGRBbmltID0gMTtcbiAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHgsIHksICdyZXBhaXInLCAxMik7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCh4LCB5LCAnUkVQQUlSRUQhJywgJyM0YWRlODAnKTtcbiAgICAgIHRoaXMucmVidWlsZFJhaWxOZXR3b3JrKGZhbHNlKTtcbiAgICAgIHRoaXMucmVjYWxjdWxhdGVNZXRyaWNzKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgbWVzc2FnZTogJ0dyaWQgJiB0cmFjayByZXN0b3JlZCEnLCBzZng6ICdyZXBhaXInLCBjb3N0OiBjZmcuY29zdCB9O1xuICAgIH1cblxuICAgIGlmICh0b29sSWQgPT09ICdjb29sX3Jvb2YnKSB7XG4gICAgICBpZiAoIXRoaXMuY2FuQXBwbHlDb29sUm9vZih0aWxlKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgICBtZXNzYWdlOiB0aWxlLmNvb2xSb29mXG4gICAgICAgICAgICA/ICdBbHJlYWR5IGhhcyBhIENvb2wgUm9vZiByZXRyb2ZpdCdcbiAgICAgICAgICAgIDogJ0FwcGx5IENvb2wgUm9vZiB0byBidWlsZGluZ3Mgb3IgdHJhbnNpdCBzdGF0aW9ucycsXG4gICAgICAgICAgc2Z4OiAnZXJyb3InLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYnVkZ2V0IDwgY2ZnLmNvc3QpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiBgTmVlZCAkJHtjZmcuY29zdH0gZm9yIENvb2wgUm9vZmAsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgdGhpcy5idWRnZXQgLT0gY2ZnLmNvc3Q7XG4gICAgICB0aWxlLmNvb2xSb29mID0gdHJ1ZTtcbiAgICAgIHRpbGUuYnJvd25vdXQgPSBmYWxzZTtcbiAgICAgIHRpbGUuYnVpbGRBbmltID0gMTtcbiAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHgsIHksICdzcGFya2xlJywgMTApO1xuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoeCwgeSwgJy01LjVcdTAwQjBDIFJPT0YnLCAnI2UwZjJmZScpO1xuICAgICAgdGhpcy5jb21wdXRlVGFyZ2V0VGVtcGVyYXR1cmVzKCk7XG4gICAgICB0aGlzLnJlY2FsY3VsYXRlTWV0cmljcygpO1xuICAgICAgcmV0dXJuIHsgb2s6IHRydWUsIG1lc3NhZ2U6ICdSZWZsZWN0aXZlIENvb2wgUm9vZiBpbnN0YWxsZWQgKC01LjVcdTAwQjBDKScsIHNmeDogJ3Jvb2YnLCBjb3N0OiBjZmcuY29zdCB9O1xuICAgIH1cblxuICAgIGlmICh0b29sSWQgPT09ICdkZW1vbGlzaCcpIHtcbiAgICAgIGlmICh0aWxlLnR5cGUgPT09ICd2YWNhbnQnKSB7XG4gICAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJ1RpbGUgaXMgYWxyZWFkeSBjbGVhcicsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgY29uc3Qgd2FzUGFya2luZyA9IHRpbGUudHlwZSA9PT0gJ3BhcmtpbmcnO1xuICAgICAgY29uc3QgY29zdCA9IHdhc1BhcmtpbmcgPyBjZmcuY29zdCA6IE1hdGgucm91bmQoY2ZnLmNvc3QgKiAwLjc1KTtcbiAgICAgIGlmICh0aGlzLmJ1ZGdldCA8IGNvc3QpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiBgTmVlZCAkJHtjb3N0fSB0byBjbGVhcmAsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgdGhpcy5idWRnZXQgLT0gY29zdDtcbiAgICAgIGlmICh0aWxlLnR5cGUgPT09ICdyYWlsJyAmJiB0aWxlLm92ZXJSb2FkKSB7XG4gICAgICAgIHRpbGUudHlwZSA9ICdyb2FkJztcbiAgICAgICAgdGlsZS5vdmVyUm9hZCA9IGZhbHNlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGlsZS50eXBlID0gJ3ZhY2FudCc7XG4gICAgICAgIHRpbGUub3ZlclJvYWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRpbGUuY29vbFJvb2YgPSBmYWxzZTtcbiAgICAgIHRpbGUuYnJvd25vdXQgPSBmYWxzZTtcbiAgICAgIHRpbGUuc2NvcmNoZWQgPSBmYWxzZTtcbiAgICAgIHRpbGUuY29ubmVjdGVkID0gZmFsc2U7XG4gICAgICB0aWxlLmJ1aWxkQW5pbSA9IDE7XG4gICAgICB0aGlzLnNwYXduVGlsZVBhcnRpY2xlcyh4LCB5LCAnc21va2UnLCA5KTtcbiAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB3YXNQYXJraW5nID8gJ0FTUEhBTFQgQ0xFQVJFRCEnIDogJ0NMRUFSRUQnLFxuICAgICAgICB3YXNQYXJraW5nID8gJyM1ZWVhZDQnIDogJyNmY2E1YTUnXG4gICAgICApO1xuICAgICAgdGhpcy5jb21wdXRlVGFyZ2V0VGVtcGVyYXR1cmVzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRSYWlsTmV0d29yayhmYWxzZSk7XG4gICAgICB0aGlzLnJlY2FsY3VsYXRlTWV0cmljcygpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgb2s6IHRydWUsXG4gICAgICAgIG1lc3NhZ2U6IHdhc1BhcmtpbmdcbiAgICAgICAgICA/ICdQYXZlZCBwYXJraW5nIGxvdCByZW1vdmVkISBIZWF0IGlzbGFuZCBkcm9wcGluZy4nXG4gICAgICAgICAgOiAnVGlsZSBjbGVhcmVkIHRvIHZhY2FudCBsYW5kJyxcbiAgICAgICAgc2Z4OiAnZGVtb2xpc2gnLFxuICAgICAgICBjb3N0LFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAodG9vbElkID09PSAncmFpbCcpIHtcbiAgICAgIGlmICh0aWxlLnR5cGUgPT09ICdyYWlsJyB8fCB0aWxlLnR5cGUgPT09ICdzdGF0aW9uJykge1xuICAgICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6ICdMaWdodCByYWlsIGFscmVhZHkgaGVyZScsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgaWYgKHRpbGUudHlwZSAhPT0gJ3ZhY2FudCcgJiYgdGlsZS50eXBlICE9PSAncm9hZCcgJiYgdGlsZS50eXBlICE9PSAncGFya2luZycpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBvazogZmFsc2UsXG4gICAgICAgICAgbWVzc2FnZTogJ0xheSByYWlsIG9uIHZhY2FudCBsb3RzLCByb2Fkcywgb3IgcGFya2luZyBsb3RzJyxcbiAgICAgICAgICBzZng6ICdlcnJvcicsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5idWRnZXQgPCBjZmcuY29zdCkge1xuICAgICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6IGBOZWVkICQke2NmZy5jb3N0fSBmb3IgTGlnaHQgUmFpbGAsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgdGhpcy5idWRnZXQgLT0gY2ZnLmNvc3Q7XG4gICAgICBjb25zdCBvblJvYWQgPSB0aWxlLnR5cGUgPT09ICdyb2FkJztcbiAgICAgIHRpbGUudHlwZSA9ICdyYWlsJztcbiAgICAgIHRpbGUub3ZlclJvYWQgPSBvblJvYWQ7XG4gICAgICB0aWxlLmNvb2xSb29mID0gZmFsc2U7XG4gICAgICB0aWxlLmJyb3dub3V0ID0gZmFsc2U7XG4gICAgICB0aWxlLnNjb3JjaGVkID0gZmFsc2U7XG4gICAgICB0aWxlLmJ1aWxkQW5pbSA9IDE7XG4gICAgICB0aGlzLnNwYXduVGlsZVBhcnRpY2xlcyh4LCB5LCAnc3BhcmtsZScsIDgpO1xuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoeCwgeSwgYC0kJHtjZmcuY29zdH1gLCAnIzdkZDNmYycpO1xuICAgICAgdGhpcy5jb21wdXRlVGFyZ2V0VGVtcGVyYXR1cmVzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRSYWlsTmV0d29yayh0cnVlKTtcbiAgICAgIHRoaXMucmVjYWxjdWxhdGVNZXRyaWNzKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgbWVzc2FnZTogJ0xpZ2h0LXJhaWwgY29ycmlkb3IgbGFpZCcsIHNmeDogJ3JhaWwnLCBjb3N0OiBjZmcuY29zdCB9O1xuICAgIH1cblxuICAgIGlmICh0b29sSWQgPT09ICdzdGF0aW9uJykge1xuICAgICAgaWYgKHRpbGUudHlwZSA9PT0gJ3N0YXRpb24nKSB7XG4gICAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJ1RyYW5zaXQgSHViIGFscmVhZHkgaGVyZScsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgaWYgKFxuICAgICAgICB0aWxlLnR5cGUgIT09ICd2YWNhbnQnICYmXG4gICAgICAgIHRpbGUudHlwZSAhPT0gJ3BhcmtpbmcnICYmXG4gICAgICAgIHRpbGUudHlwZSAhPT0gJ3JhaWwnXG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBvazogZmFsc2UsXG4gICAgICAgICAgbWVzc2FnZTogJ1BsYWNlIFRyYW5zaXQgSHVicyBvbiB2YWNhbnQgbG90cywgcGFya2luZyBsb3RzLCBvciByYWlsJyxcbiAgICAgICAgICBzZng6ICdlcnJvcicsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5idWRnZXQgPCBjZmcuY29zdCkge1xuICAgICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6IGBOZWVkICQke2NmZy5jb3N0fSBmb3IgVHJhbnNpdCBIdWJgLCBzZng6ICdlcnJvcicgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYnVkZ2V0IC09IGNmZy5jb3N0O1xuICAgICAgdGlsZS50eXBlID0gJ3N0YXRpb24nO1xuICAgICAgdGlsZS5vdmVyUm9hZCA9IGZhbHNlO1xuICAgICAgdGlsZS5jb29sUm9vZiA9IGZhbHNlO1xuICAgICAgdGlsZS5icm93bm91dCA9IGZhbHNlO1xuICAgICAgdGlsZS5zY29yY2hlZCA9IGZhbHNlO1xuICAgICAgdGlsZS5idWlsZEFuaW0gPSAxO1xuICAgICAgdGhpcy5zcGF3blRpbGVQYXJ0aWNsZXMoeCwgeSwgJ3NwYXJrbGUnLCAxNCk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCh4LCB5LCAnVFJBTlNJVCBIVUInLCAnIzJkZDRiZicpO1xuICAgICAgdGhpcy5jb21wdXRlVGFyZ2V0VGVtcGVyYXR1cmVzKCk7XG4gICAgICB0aGlzLnJlYnVpbGRSYWlsTmV0d29yayh0cnVlKTtcbiAgICAgIHRoaXMucmVjYWxjdWxhdGVNZXRyaWNzKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgbWVzc2FnZTogJ1RyYW5zaXQgSHViIGJ1aWx0ISBDb25uZWN0IDIrIGh1YnMgd2l0aCByYWlsLicsIHNmeDogJ3JhaWwnLCBjb3N0OiBjZmcuY29zdCB9O1xuICAgIH1cblxuICAgIGlmICh0b29sSWQgPT09ICdtaXhlZF91c2UnKSB7XG4gICAgICBpZiAodGlsZS50eXBlID09PSAnbWl4ZWRfdXNlJykge1xuICAgICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6ICdNaXhlZC1Vc2UgSG91c2luZyBhbHJlYWR5IGhlcmUnLCBzZng6ICdlcnJvcicgfTtcbiAgICAgIH1cbiAgICAgIGlmIChcbiAgICAgICAgdGlsZS50eXBlICE9PSAndmFjYW50JyAmJlxuICAgICAgICB0aWxlLnR5cGUgIT09ICdwYXJraW5nJyAmJlxuICAgICAgICB0aWxlLnR5cGUgIT09ICdyZXNpZGVudGlhbCdcbiAgICAgICkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgICBtZXNzYWdlOiAnQnVpbGQgTWl4ZWQtVXNlIG9uIHZhY2FudCBsb3RzLCBwYXJraW5nIGxvdHMsIG9yIG9sZCBob3VzaW5nJyxcbiAgICAgICAgICBzZng6ICdlcnJvcicsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5idWRnZXQgPCBjZmcuY29zdCkge1xuICAgICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6IGBOZWVkICQke2NmZy5jb3N0fSBmb3IgTWl4ZWQtVXNlYCwgc2Z4OiAnZXJyb3InIH07XG4gICAgICB9XG4gICAgICB0aGlzLmJ1ZGdldCAtPSBjZmcuY29zdDtcbiAgICAgIHRpbGUudHlwZSA9ICdtaXhlZF91c2UnO1xuICAgICAgdGlsZS5vdmVyUm9hZCA9IGZhbHNlO1xuICAgICAgdGlsZS5icm93bm91dCA9IGZhbHNlO1xuICAgICAgdGlsZS5zY29yY2hlZCA9IGZhbHNlO1xuICAgICAgdGlsZS5idWlsZEFuaW0gPSAxO1xuICAgICAgdGhpcy5zcGF3blRpbGVQYXJ0aWNsZXMoeCwgeSwgJ3NwYXJrbGUnLCAxMCk7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dCh4LCB5LCAnK1dBTEtBQkxFJywgJyNmZGUwNDcnKTtcbiAgICAgIHRoaXMuY29tcHV0ZVRhcmdldFRlbXBlcmF0dXJlcygpO1xuICAgICAgdGhpcy5yZWNhbGN1bGF0ZU1ldHJpY3MoKTtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBtZXNzYWdlOiAnTWl4ZWQtVXNlIEhvdXNpbmcgYnVpbHQhJywgc2Z4OiAncGxhY2UnLCBjb3N0OiBjZmcuY29zdCB9O1xuICAgIH1cblxuICAgIGlmICh0b29sSWQgPT09ICdwYXJrJykge1xuICAgICAgaWYgKHRpbGUudHlwZSA9PT0gJ3BhcmsnKSB7XG4gICAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJ1RyZWUgUGFyayBhbHJlYWR5IGhlcmUnLCBzZng6ICdlcnJvcicgfTtcbiAgICAgIH1cbiAgICAgIGlmICh0aWxlLnR5cGUgIT09ICd2YWNhbnQnICYmIHRpbGUudHlwZSAhPT0gJ3BhcmtpbmcnKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICAgIG1lc3NhZ2U6ICdQbGFudCBUcmVlIFBhcmtzIG9uIHZhY2FudCBsb3RzIG9yIHBhcmtpbmcgbG90cycsXG4gICAgICAgICAgc2Z4OiAnZXJyb3InLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYnVkZ2V0IDwgY2ZnLmNvc3QpIHtcbiAgICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiBgTmVlZCAkJHtjZmcuY29zdH0gZm9yIFRyZWUgUGFya2AsIHNmeDogJ2Vycm9yJyB9O1xuICAgICAgfVxuICAgICAgdGhpcy5idWRnZXQgLT0gY2ZnLmNvc3Q7XG4gICAgICB0aWxlLnR5cGUgPSAncGFyayc7XG4gICAgICB0aWxlLm92ZXJSb2FkID0gZmFsc2U7XG4gICAgICB0aWxlLmNvb2xSb29mID0gZmFsc2U7XG4gICAgICB0aWxlLmJyb3dub3V0ID0gZmFsc2U7XG4gICAgICB0aWxlLnNjb3JjaGVkID0gZmFsc2U7XG4gICAgICB0aWxlLmJ1aWxkQW5pbSA9IDE7XG4gICAgICB0aGlzLnNwYXduVGlsZVBhcnRpY2xlcyh4LCB5LCAnbGVhZicsIDE0KTtcbiAgICAgIHRoaXMuYWRkRmxvYXRpbmdUZXh0KHgsIHksICctNi44XHUwMEIwQyBDT09MJywgJyM0YWRlODAnKTtcbiAgICAgIHRoaXMuY29tcHV0ZVRhcmdldFRlbXBlcmF0dXJlcygpO1xuICAgICAgdGhpcy5yZWNhbGN1bGF0ZU1ldHJpY3MoKTtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBtZXNzYWdlOiAnUGVybWVhYmxlIFRyZWUgUGFyayBwbGFudGVkISBDb29saW5nIG5lYXJieSBibG9ja3MuJywgc2Z4OiAncGFyaycsIGNvc3Q6IGNmZy5jb3N0IH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiAnSW52YWxpZCB0b29sJywgc2Z4OiAnZXJyb3InIH07XG4gIH1cblxuICBwdWJsaWMgY2FuVXNlU3Vic2lkeSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdWJzaWR5Q29vbGRvd24gPiAwKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMubWV0cmljcy5icm93bm91dENvdW50ID4gMCB8fFxuICAgICAgdGhpcy5tZXRyaWNzLnNjb3JjaGVkQ291bnQgPiAwIHx8XG4gICAgICB0aGlzLmhlYXRTcGlrZUFjdGl2ZSB8fFxuICAgICAgdGhpcy5idWRnZXQgPCAxNjBcbiAgICApO1xuICB9XG5cbiAgcHVibGljIHVzZUVtZXJnZW5jeVN1YnNpZHkoKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLmNhblVzZVN1YnNpZHkoKSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuc3Vic2lkeUNvb2xkb3duID0gU1VCU0lEWV9DT09MRE9XTjtcbiAgICB0aGlzLmJ1ZGdldCArPSBTVUJTSURZX0dSQU5UO1xuXG4gICAgbGV0IHJlcGFpcmVkID0gMDtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuc2l6ZSAmJiByZXBhaXJlZCA8IDQ7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLnNpemUgJiYgcmVwYWlyZWQgPCA0OyB4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgaWYgKHQuYnJvd25vdXQgfHwgdC5zY29yY2hlZCkge1xuICAgICAgICAgIHQuYnJvd25vdXQgPSBmYWxzZTtcbiAgICAgICAgICB0LnNjb3JjaGVkID0gZmFsc2U7XG4gICAgICAgICAgdC50ZW1wID0gTWF0aC5taW4odC50ZW1wLCAzNSk7XG4gICAgICAgICAgdC5idWlsZEFuaW0gPSAxO1xuICAgICAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHgsIHksICdyZXBhaXInLCAxMCk7XG4gICAgICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQoeCwgeSwgJ1JFU1RPUkVEIScsICcjNGFkZTgwJyk7XG4gICAgICAgICAgcmVwYWlyZWQrKztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVidWlsZFJhaWxOZXR3b3JrKGZhbHNlKTtcbiAgICB0aGlzLnJlY2FsY3VsYXRlTWV0cmljcygpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3JlcGFpcicpO1xuICAgIHRoaXMuZW1pdChcbiAgICAgICdiYW5uZXInLFxuICAgICAgcmVwYWlyZWQgPiAwXG4gICAgICAgID8gYEVtZXJnZW5jeSBHcmVlbiBTdWJzaWR5OiArJCR7U1VCU0lEWV9HUkFOVH0gJiAke3JlcGFpcmVkfSB0aWxlcyByZXN0b3JlZCFgXG4gICAgICAgIDogYEVtZXJnZW5jeSBHcmVlbiBTdWJzaWR5OiArJCR7U1VCU0lEWV9HUkFOVH0gZm9yIGNvb2xpbmcgcHJvamVjdHMhYCxcbiAgICAgICdib29tJ1xuICAgICk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckhlYXRTcGlrZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5oZWF0U3Bpa2VBY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLmhlYXRTcGlrZUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5oZWF0U3Bpa2VSZW1haW5pbmcgPSBIRUFUX1NQSUtFX0RVUkFUSU9OO1xuICAgIHRoaXMuaGVhdFNwaWtlVGltZXIgPSAwO1xuICAgIHRoaXMuaGVhdFNwaWtlRGFtYWdlVGljayA9IDEuNjtcbiAgICB0aGlzLmNvbXB1dGVUYXJnZXRUZW1wZXJhdHVyZXMoKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdoZWF0U3Bpa2UnKTtcbiAgICB0aGlzLmVtaXQoXG4gICAgICAnYmFubmVyJyxcbiAgICAgICdTVU1NRVIgSEVBVCBTUElLRSEgKzYuNVx1MDBCMEMgc3VyZ2UgXHUyMDE0IE92ZXJoZWF0ZWQgYmxvY2tzIHJpc2sgZ3JpZCBicm93bm91dHMhJyxcbiAgICAgICdob3QnXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy5zaW1UaW1lICs9IGNsYW1wZWQ7XG5cbiAgICAvLyBDb29sZG93bnNcbiAgICBpZiAodGhpcy5zdWJzaWR5Q29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLnN1YnNpZHlDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuc3Vic2lkeUNvb2xkb3duIC0gY2xhbXBlZCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmJvb21Db29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuYm9vbUNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5ib29tQ29vbGRvd24gLSBjbGFtcGVkKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYm9vbUFjdGl2ZSkge1xuICAgICAgdGhpcy5ib29tUmVtYWluaW5nIC09IGNsYW1wZWQ7XG4gICAgICBpZiAodGhpcy5ib29tUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5ib29tQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuYm9vbVJlbWFpbmluZyA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGVhdCBzcGlrZSBjeWNsZVxuICAgIGlmICh0aGlzLmhlYXRTcGlrZUFjdGl2ZSkge1xuICAgICAgdGhpcy5oZWF0U3Bpa2VSZW1haW5pbmcgLT0gY2xhbXBlZDtcbiAgICAgIHRoaXMuaGVhdFNwaWtlRGFtYWdlVGljayAtPSBjbGFtcGVkO1xuICAgICAgaWYgKHRoaXMuaGVhdFNwaWtlRGFtYWdlVGljayA8PSAwKSB7XG4gICAgICAgIHRoaXMuaGVhdFNwaWtlRGFtYWdlVGljayA9IDIuNjtcbiAgICAgICAgdGhpcy5hcHBseUhlYXRTcGlrZURhbWFnZSgpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaGVhdFNwaWtlUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5oZWF0U3Bpa2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5oZWF0U3Bpa2VSZW1haW5pbmcgPSAwO1xuICAgICAgICB0aGlzLmhlYXR3YXZlc1N1cnZpdmVkKys7XG4gICAgICAgIHRoaXMuY29tcHV0ZVRhcmdldFRlbXBlcmF0dXJlcygpO1xuICAgICAgICB0aGlzLmVtaXQoJ2Jhbm5lcicsICdIZWF0d2F2ZSBzdWJzaWRlZCBcdTIwMTQgc3VyZmFjZSB0ZW1wZXJhdHVyZXMgbm9ybWFsaXppbmcuJywgJ2luZm8nKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5oZWF0U3Bpa2VUaW1lciArPSBjbGFtcGVkO1xuICAgICAgaWYgKHRoaXMuaGVhdFNwaWtlVGltZXIgPj0gSEVBVF9TUElLRV9JTlRFUlZBTCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJIZWF0U3Bpa2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTbW9vdGggdGVtcGVyYXR1cmUgZGlmZnVzaW9uICYgYnVpbGQgYW5pbWF0aW9uIGRlY2F5XG4gICAgbGV0IHN1bVRlbXAgPSAwO1xuICAgIGxldCBwZWFrVGVtcCA9IC05OTtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuc2l6ZTsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMuc2l6ZTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLmdyaWRbeV1beF07XG4gICAgICAgIHQudGVtcCArPSAodC50YXJnZXRUZW1wIC0gdC50ZW1wKSAqIE1hdGgubWluKDEsIGNsYW1wZWQgKiAxLjQ1KTtcbiAgICAgICAgaWYgKHQuYnVpbGRBbmltID4gMCkge1xuICAgICAgICAgIHQuYnVpbGRBbmltID0gTWF0aC5tYXgoMCwgdC5idWlsZEFuaW0gLSBjbGFtcGVkICogMi40KTtcbiAgICAgICAgfVxuICAgICAgICBzdW1UZW1wICs9IHQudGVtcDtcbiAgICAgICAgaWYgKHQudGVtcCA+IHBlYWtUZW1wKSBwZWFrVGVtcCA9IHQudGVtcDtcblxuICAgICAgICAvLyBBbWJpZW50IGhlYXQgc2hpbW1lciBwYXJ0aWNsZXMgb24gdmVyeSBob3Qgb3Igc2NvcmNoZWQgdGlsZXNcbiAgICAgICAgaWYgKCh0LnNjb3JjaGVkIHx8IHQudGVtcCA+IDQyLjUpICYmIE1hdGgucmFuZG9tKCkgPCBjbGFtcGVkICogMC40NSkge1xuICAgICAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHgsIHksICdoZWF0JywgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5tZXRyaWNzLmF2Z1RlbXAgPSBzdW1UZW1wIC8gKHRoaXMuc2l6ZSAqIHRoaXMuc2l6ZSk7XG4gICAgdGhpcy5tZXRyaWNzLnBlYWtUZW1wID0gcGVha1RlbXA7XG5cbiAgICAvLyBUYXggJiBDb21tZXJjaWFsIEJvb20gY3ljbGVcbiAgICB0aGlzLnRheFRpbWVyICs9IGNsYW1wZWQ7XG4gICAgaWYgKHRoaXMudGF4VGltZXIgPj0gVEFYX0lOVEVSVkFMKSB7XG4gICAgICB0aGlzLnRheFRpbWVyIC09IFRBWF9JTlRFUlZBTDtcbiAgICAgIHRoaXMucmVjYWxjdWxhdGVNZXRyaWNzKCk7XG4gICAgICBjb25zdCBtdWx0ID0gdGhpcy5ib29tQWN0aXZlID8gMS41NSA6IDEuMDtcbiAgICAgIGNvbnN0IGVhcm5lZCA9IE1hdGgucm91bmQodGhpcy5tZXRyaWNzLmluY29tZVBlckN5Y2xlICogbXVsdCk7XG4gICAgICB0aGlzLmJ1ZGdldCArPSBlYXJuZWQ7XG5cbiAgICAgIC8vIENoZWNrIENvbW1lcmNpYWwgQm9vbSB0cmlnZ2VyXG4gICAgICBpZiAoXG4gICAgICAgICF0aGlzLmJvb21BY3RpdmUgJiZcbiAgICAgICAgdGhpcy5ib29tQ29vbGRvd24gPD0gMCAmJlxuICAgICAgICB0aGlzLm1ldHJpY3Mud2Fsa2FiaWxpdHkgPj0gNjUgJiZcbiAgICAgICAgdGhpcy5tZXRyaWNzLmJyb3dub3V0Q291bnQgPT09IDBcbiAgICAgICkge1xuICAgICAgICB0aGlzLmJvb21BY3RpdmUgPSB0cnVlO1xuICAgICAgICB0aGlzLmJvb21SZW1haW5pbmcgPSAxMjtcbiAgICAgICAgdGhpcy5ib29tQ29vbGRvd24gPSAyODtcbiAgICAgICAgY29uc3QgYm9udXMgPSAyODA7XG4gICAgICAgIHRoaXMuYnVkZ2V0ICs9IGJvbnVzO1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdib29tJyk7XG4gICAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgICAnYmFubmVyJyxcbiAgICAgICAgICBgQ09NTUVSQ0lBTCBCT09NISBIaWdoIHdhbGthYmlsaXR5IGF0dHJhY3RlZCBncmVlbiByZXRhaWwgKCskJHtib251c30gJiAxLjVcdTAwRDcgdGF4KSFgLFxuICAgICAgICAgICdib29tJ1xuICAgICAgICApO1xuICAgICAgICAvLyBDZWxlYnJhdGUgb24gbWl4ZWQtdXNlICYgY29tbWVyY2lhbCB0aWxlc1xuICAgICAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuc2l6ZTsgeSsrKSB7XG4gICAgICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLnNpemU7IHgrKykge1xuICAgICAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgICAgIGlmICh0LnR5cGUgPT09ICdtaXhlZF91c2UnIHx8IHQudHlwZSA9PT0gJ2NvbW1lcmNpYWwnKSB7XG4gICAgICAgICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC40NSkge1xuICAgICAgICAgICAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHgsIHksICdzcGFya2xlJywgNCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgVmljdG9yeSBDb25kaXRpb25cbiAgICAgIGlmIChcbiAgICAgICAgIXRoaXMudmljdG9yeUFjaGlldmVkICYmXG4gICAgICAgIHRoaXMubWV0cmljcy53YWxrYWJpbGl0eSA+PSBHT0FMX1dBTEtBQklMSVRZICYmXG4gICAgICAgIHRoaXMubWV0cmljcy5hdmdUZW1wIDw9IEdPQUxfVEVNUCAmJlxuICAgICAgICB0aGlzLm1ldHJpY3MuZW1pc3Npb25zIDw9IEdPQUxfRU1JU1NJT05TXG4gICAgICApIHtcbiAgICAgICAgdGhpcy52aWN0b3J5QWNoaWV2ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd2aWN0b3J5Jyk7XG4gICAgICAgIHRoaXMuZW1pdCgndmljdG9yeScsIHRoaXMubWV0cmljcyk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW1pdCgnbWV0cmljc0NoYW5nZWQnLCB0aGlzLm1ldHJpY3MpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVHJhbXMoY2xhbXBlZCk7XG4gICAgdGhpcy51cGRhdGVDYXJzKGNsYW1wZWQpO1xuICAgIHRoaXMudXBkYXRlUGFydGljbGVzKGNsYW1wZWQpO1xuICAgIHRoaXMudXBkYXRlRmxvYXRpbmdUZXh0cyhjbGFtcGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlIZWF0U3Bpa2VEYW1hZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgaG90QnVpbGRpbmdzOiBUaWxlW10gPSBbXTtcbiAgICBjb25zdCBob3RUcmFja3M6IFRpbGVbXSA9IFtdO1xuXG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLnNpemU7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLnNpemU7IHgrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW3ldW3hdO1xuICAgICAgICBpZiAoXG4gICAgICAgICAgIXQuY29vbFJvb2YgJiZcbiAgICAgICAgICAhdC5icm93bm91dCAmJlxuICAgICAgICAgICh0LnR5cGUgPT09ICdjb21tZXJjaWFsJyB8fCB0LnR5cGUgPT09ICdyZXNpZGVudGlhbCcgfHwgdC50eXBlID09PSAnbWl4ZWRfdXNlJykgJiZcbiAgICAgICAgICB0LnRlbXAgPj0gQlJPV05PVVRfVEhSRVNIT0xEXG4gICAgICAgICkge1xuICAgICAgICAgIGhvdEJ1aWxkaW5ncy5wdXNoKHQpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChcbiAgICAgICAgICAhdC5zY29yY2hlZCAmJlxuICAgICAgICAgICh0LnR5cGUgPT09ICdyYWlsJyB8fCB0LnR5cGUgPT09ICdzdGF0aW9uJykgJiZcbiAgICAgICAgICAhdC5jb29sUm9vZiAmJlxuICAgICAgICAgIHQudGVtcCA+PSBTQ09SQ0hfVEhSRVNIT0xEXG4gICAgICAgICkge1xuICAgICAgICAgIGhvdFRyYWNrcy5wdXNoKHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgbGV0IHRyaWdnZXJlZCA9IGZhbHNlO1xuICAgIGlmIChob3RCdWlsZGluZ3MubGVuZ3RoID4gMCAmJiB0aGlzLm1ldHJpY3MuYnJvd25vdXRDb3VudCA8IDUpIHtcbiAgICAgIC8vIFBpY2sgaG90dGVzdCBidWlsZGluZ1xuICAgICAgaG90QnVpbGRpbmdzLnNvcnQoKGEsIGIpID0+IGIudGVtcCAtIGEudGVtcCk7XG4gICAgICBjb25zdCB0YXJnZXQgPSBob3RCdWlsZGluZ3NbMF07XG4gICAgICB0YXJnZXQuYnJvd25vdXQgPSB0cnVlO1xuICAgICAgdGhpcy5hZGRGbG9hdGluZ1RleHQodGFyZ2V0LngsIHRhcmdldC55LCAnQlJPV05PVVQhJywgJyNmYjcxODUnKTtcbiAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHRhcmdldC54LCB0YXJnZXQueSwgJ2hlYXQnLCA4KTtcbiAgICAgIHRyaWdnZXJlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGhvdFRyYWNrcy5sZW5ndGggPiAwICYmIHRoaXMubWV0cmljcy5zY29yY2hlZENvdW50IDwgMikge1xuICAgICAgaG90VHJhY2tzLnNvcnQoKGEsIGIpID0+IGIudGVtcCAtIGEudGVtcCk7XG4gICAgICBjb25zdCByYWlsID0gaG90VHJhY2tzWzBdO1xuICAgICAgcmFpbC5zY29yY2hlZCA9IHRydWU7XG4gICAgICB0aGlzLmFkZEZsb2F0aW5nVGV4dChyYWlsLngsIHJhaWwueSwgJ1NDT1JDSEVEIFJBSUwhJywgJyNmOTczMTYnKTtcbiAgICAgIHRoaXMuc3Bhd25UaWxlUGFydGljbGVzKHJhaWwueCwgcmFpbC55LCAnaGVhdCcsIDgpO1xuICAgICAgdHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodHJpZ2dlcmVkKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdicm93bm91dCcpO1xuICAgICAgdGhpcy5yZWNhbGN1bGF0ZU1ldHJpY3MoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY29tcHV0ZVRhcmdldFRlbXBlcmF0dXJlcygpOiB2b2lkIHtcbiAgICBjb25zdCBhbWJpZW50ID0gQkFTRV9BTUJJRU5UX1RFTVAgKyAodGhpcy5oZWF0U3Bpa2VBY3RpdmUgPyBIRUFUX1NQSUtFX0JPTlVTIDogMCk7XG5cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuc2l6ZTsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMuc2l6ZTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbeV1beF07XG4gICAgICAgIGxldCB0ZW1wID0gYW1iaWVudCArIFRJTEVfSEVBVF9PRkZTRVRbdGlsZS50eXBlXTtcbiAgICAgICAgaWYgKHRpbGUub3ZlclJvYWQpIHRlbXAgKz0gMi4yO1xuICAgICAgICBpZiAodGlsZS5jb29sUm9vZikgdGVtcCAtPSA1LjU7XG5cbiAgICAgICAgLy8gU3BhdGlhbCByYWRpYXRpb24gZnJvbSBzdXJyb3VuZGluZyB0aWxlcyAocmFkaXVzIDIpXG4gICAgICAgIGxldCBpbmZsdWVuY2UgPSAwO1xuICAgICAgICBmb3IgKGxldCBkeSA9IC0yOyBkeSA8PSAyOyBkeSsrKSB7XG4gICAgICAgICAgZm9yIChsZXQgZHggPSAtMjsgZHggPD0gMjsgZHgrKykge1xuICAgICAgICAgICAgaWYgKGR4ID09PSAwICYmIGR5ID09PSAwKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyhkeCkgKyBNYXRoLmFicyhkeSk7XG4gICAgICAgICAgICBpZiAoZGlzdCA+IDIpIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgbnggPSB4ICsgZHg7XG4gICAgICAgICAgICBjb25zdCBueSA9IHkgKyBkeTtcbiAgICAgICAgICAgIGlmICghdGhpcy5pbkJvdW5kcyhueCwgbnkpKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IG5iID0gdGhpcy5ncmlkW255XVtueF07XG5cbiAgICAgICAgICAgIGlmIChuYi50eXBlID09PSAncGFyaycpIHtcbiAgICAgICAgICAgICAgaW5mbHVlbmNlICs9IGRpc3QgPT09IDEgPyAtMi43IDogLTEuMjU7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKG5iLnR5cGUgPT09ICdwYXJraW5nJykge1xuICAgICAgICAgICAgICBpbmZsdWVuY2UgKz0gZGlzdCA9PT0gMSA/IDEuNyA6IDAuNjU7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKG5iLnR5cGUgPT09ICdyb2FkJykge1xuICAgICAgICAgICAgICBpbmZsdWVuY2UgKz0gZGlzdCA9PT0gMSA/IDAuNzUgOiAwLjI1O1xuICAgICAgICAgICAgfSBlbHNlIGlmIChuYi50eXBlID09PSAnY29tbWVyY2lhbCcgJiYgIW5iLmNvb2xSb29mKSB7XG4gICAgICAgICAgICAgIGluZmx1ZW5jZSArPSBkaXN0ID09PSAxID8gMC40NSA6IDA7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAobmIuY29vbFJvb2YgJiYgZGlzdCA9PT0gMSkge1xuICAgICAgICAgICAgICBpbmZsdWVuY2UgLT0gMC44NTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDbGFtcCByYWRpYWwgaW5mbHVlbmNlIHNvIGV4dHJlbWUgY2x1c3RlcmluZyBzdGF5cyBwaHlzaWNhbGx5IGdyb3VuZGVkXG4gICAgICAgIGluZmx1ZW5jZSA9IE1hdGgubWF4KC0xMC41LCBNYXRoLm1pbig4LjAsIGluZmx1ZW5jZSkpO1xuICAgICAgICB0aWxlLnRhcmdldFRlbXAgPSBNYXRoLm1heCgyMS41LCBNYXRoLm1pbig0OS41LCB0ZW1wICsgaW5mbHVlbmNlKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlYnVpbGRSYWlsTmV0d29yayhub3RpZnlOZXdDb25uZWN0aW9uOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhdGlvbnM6IFRpbGVbXSA9IFtdO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5zaXplOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5zaXplOyB4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgdC5jb25uZWN0ZWQgPSBmYWxzZTtcbiAgICAgICAgaWYgKHQudHlwZSA9PT0gJ3N0YXRpb24nKSBzdGF0aW9ucy5wdXNoKHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJvdXRlczogR3JpZFBvaW50W11bXSA9IFtdO1xuICAgIGNvbnN0IHBhaXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gc3RhdGlvbnNbaV07XG4gICAgICAvLyBCRlMgdG8gZmluZCByZWFjaGFibGUgc3RhdGlvbnMgYWxvbmcgcmFpbC9zdGF0aW9uIHRpbGVzXG4gICAgICBjb25zdCB2aXNpdGVkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgICBjb25zdCBwYXJlbnQgPSBuZXcgTWFwPHN0cmluZywgR3JpZFBvaW50IHwgbnVsbD4oKTtcbiAgICAgIGNvbnN0IHF1ZXVlOiBHcmlkUG9pbnRbXSA9IFt7IHg6IHN0YXJ0LngsIHk6IHN0YXJ0LnkgfV07XG4gICAgICBjb25zdCBzdGFydEtleSA9IGAke3N0YXJ0Lnh9LCR7c3RhcnQueX1gO1xuICAgICAgdmlzaXRlZC5hZGQoc3RhcnRLZXkpO1xuICAgICAgcGFyZW50LnNldChzdGFydEtleSwgbnVsbCk7XG5cbiAgICAgIGNvbnN0IGZvdW5kVGFyZ2V0czogVGlsZVtdID0gW107XG5cbiAgICAgIHdoaWxlIChxdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgICBjb25zdCBkaXJzID0gW1xuICAgICAgICAgIFsxLCAwXSxcbiAgICAgICAgICBbLTEsIDBdLFxuICAgICAgICAgIFswLCAxXSxcbiAgICAgICAgICBbMCwgLTFdLFxuICAgICAgICBdO1xuICAgICAgICBmb3IgKGNvbnN0IFtkeCwgZHldIG9mIGRpcnMpIHtcbiAgICAgICAgICBjb25zdCBueCA9IGN1ci54ICsgZHg7XG4gICAgICAgICAgY29uc3QgbnkgPSBjdXIueSArIGR5O1xuICAgICAgICAgIGlmICghdGhpcy5pbkJvdW5kcyhueCwgbnkpKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBrZXkgPSBgJHtueH0sJHtueX1gO1xuICAgICAgICAgIGlmICh2aXNpdGVkLmhhcyhrZXkpKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBudCA9IHRoaXMuZ3JpZFtueV1bbnhdO1xuICAgICAgICAgIGlmICghdGhpcy5pc1JhaWxUaWxlKG50KSkgY29udGludWU7XG4gICAgICAgICAgdmlzaXRlZC5hZGQoa2V5KTtcbiAgICAgICAgICBwYXJlbnQuc2V0KGtleSwgY3VyKTtcbiAgICAgICAgICBpZiAobnQudHlwZSA9PT0gJ3N0YXRpb24nKSB7XG4gICAgICAgICAgICBmb3VuZFRhcmdldHMucHVzaChudCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHF1ZXVlLnB1c2goeyB4OiBueCwgeTogbnkgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGZvdW5kVGFyZ2V0cy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHN0YXJ0LmNvbm5lY3RlZCA9IHRydWU7XG4gICAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGZhcnRoZXN0IG9yIHNlY29uZCBzdGF0aW9uIGZvciBuaWNlIGxvbmcgdHJhbSBjb3JyaWRvcnNcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gZm91bmRUYXJnZXRzW2ZvdW5kVGFyZ2V0cy5sZW5ndGggLSAxXTtcbiAgICAgICAgdGFyZ2V0LmNvbm5lY3RlZCA9IHRydWU7XG4gICAgICAgIGNvbnN0IHBhaXJJZCA9XG4gICAgICAgICAgc3RhcnQueCAqIDEwMCArIHN0YXJ0LnkgPCB0YXJnZXQueCAqIDEwMCArIHRhcmdldC55XG4gICAgICAgICAgICA/IGAke3N0YXJ0Lnh9LCR7c3RhcnQueX0tJHt0YXJnZXQueH0sJHt0YXJnZXQueX1gXG4gICAgICAgICAgICA6IGAke3RhcmdldC54fSwke3RhcmdldC55fS0ke3N0YXJ0Lnh9LCR7c3RhcnQueX1gO1xuICAgICAgICBpZiAoIXBhaXJlZEtleXMuaGFzKHBhaXJJZCkpIHtcbiAgICAgICAgICBwYWlyZWRLZXlzLmFkZChwYWlySWQpO1xuICAgICAgICAgIC8vIFJlY29uc3RydWN0IHBhdGhcbiAgICAgICAgICBjb25zdCBwYXRoOiBHcmlkUG9pbnRbXSA9IFtdO1xuICAgICAgICAgIGxldCBjdXJyOiBHcmlkUG9pbnQgfCBudWxsID0geyB4OiB0YXJnZXQueCwgeTogdGFyZ2V0LnkgfTtcbiAgICAgICAgICB3aGlsZSAoY3Vycikge1xuICAgICAgICAgICAgcGF0aC5wdXNoKGN1cnIpO1xuICAgICAgICAgICAgY3VyciA9IHBhcmVudC5nZXQoYCR7Y3Vyci54fSwke2N1cnIueX1gKSA/PyBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgICBwYXRoLnJldmVyc2UoKTtcbiAgICAgICAgICBpZiAocGF0aC5sZW5ndGggPj0gMikge1xuICAgICAgICAgICAgcm91dGVzLnB1c2gocGF0aCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVidWlsZCB0cmFtcyBjbGVhbmx5IGZvciBhY3RpdmUgcm91dGVzICh1cCB0byA2IHRyYW1zKVxuICAgIGNvbnN0IGFjdGl2ZVJvdXRlcyA9IHJvdXRlcy5zbGljZSgwLCA2KTtcbiAgICB0aGlzLnRyYW1zID0gYWN0aXZlUm91dGVzLm1hcCgocGF0aCwgaWR4KSA9PiAoe1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICBwYXRoLFxuICAgICAgcHJvZ3Jlc3M6IChpZHggKiAwLjM3KSAlIE1hdGgubWF4KDEsIHBhdGgubGVuZ3RoIC0gMSksXG4gICAgICBkaXJlY3Rpb246IGlkeCAlIDIgPT09IDAgPyAxIDogLTEsXG4gICAgICBzcGVlZDogMi4xICsgKGlkeCAlIDMpICogMC4yNSxcbiAgICAgIHN0YWxsZWQ6IGZhbHNlLFxuICAgICAgY29sb3I6IFRSQU1fQ09MT1JTW2lkeCAlIFRSQU1fQ09MT1JTLmxlbmd0aF0sXG4gICAgfSkpO1xuXG4gICAgY29uc3QgY29ubmVjdGVkQ291bnQgPSBzdGF0aW9ucy5maWx0ZXIoKHMpID0+IHMuY29ubmVjdGVkKS5sZW5ndGg7XG4gICAgaWYgKG5vdGlmeU5ld0Nvbm5lY3Rpb24gJiYgY29ubmVjdGVkQ291bnQgPiB0aGlzLnByZXZDb25uZWN0ZWRTdGF0aW9ucyAmJiBjb25uZWN0ZWRDb3VudCA+PSAyKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICd0cmFtQ2hpbWUnKTtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ2Jhbm5lcicsXG4gICAgICAgIGBMaWdodC1SYWlsIExpbmUgT25saW5lISAke3RoaXMudHJhbXMubGVuZ3RofSBlbGVjdHJpYyB0cmFtJHt0aGlzLnRyYW1zLmxlbmd0aCA+IDEgPyAncycgOiAnJ30gcnVubmluZyBcdTIwMTQgZW1pc3Npb25zIGRyb3BwaW5nIWAsXG4gICAgICAgICdib29tJ1xuICAgICAgKTtcbiAgICB9XG4gICAgdGhpcy5wcmV2Q29ubmVjdGVkU3RhdGlvbnMgPSBjb25uZWN0ZWRDb3VudDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHJhbXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdHJhbSBvZiB0aGlzLnRyYW1zKSB7XG4gICAgICBpZiAodHJhbS5wYXRoLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuICAgICAgLy8gQ2hlY2sgaWYgYW55IHRpbGUgb24gdGhpcyB0cmFtJ3Mgcm91dGUgaXMgc2NvcmNoZWRcbiAgICAgIGxldCBoYXNTY29yY2ggPSBmYWxzZTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2YgdHJhbS5wYXRoKSB7XG4gICAgICAgIGlmICh0aGlzLmdyaWRbcHQueV1bcHQueF0uc2NvcmNoZWQpIHtcbiAgICAgICAgICBoYXNTY29yY2ggPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0cmFtLnN0YWxsZWQgPSBoYXNTY29yY2g7XG4gICAgICBpZiAodHJhbS5zdGFsbGVkKSBjb250aW51ZTtcblxuICAgICAgdHJhbS5wcm9ncmVzcyArPSB0cmFtLmRpcmVjdGlvbiAqIHRyYW0uc3BlZWQgKiBkdDtcbiAgICAgIGNvbnN0IG1heElkeCA9IHRyYW0ucGF0aC5sZW5ndGggLSAxO1xuICAgICAgaWYgKHRyYW0ucHJvZ3Jlc3MgPj0gbWF4SWR4KSB7XG4gICAgICAgIHRyYW0ucHJvZ3Jlc3MgPSBtYXhJZHg7XG4gICAgICAgIHRyYW0uZGlyZWN0aW9uID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKHRyYW0ucHJvZ3Jlc3MgPD0gMCkge1xuICAgICAgICB0cmFtLnByb2dyZXNzID0gMDtcbiAgICAgICAgdHJhbS5kaXJlY3Rpb24gPSAxO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Jbml0aWFsQ2FycygpOiB2b2lkIHtcbiAgICB0aGlzLmNhcnMgPSBbXTtcbiAgICBjb25zdCByb2FkVGlsZXM6IEdyaWRQb2ludFtdID0gW107XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLnNpemU7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLnNpemU7IHgrKykge1xuICAgICAgICBpZiAodGhpcy5pc1JvYWRUcmF2ZXJzYWJsZSh0aGlzLmdyaWRbeV1beF0pKSB7XG4gICAgICAgICAgcm9hZFRpbGVzLnB1c2goeyB4LCB5IH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTYgJiYgcm9hZFRpbGVzLmxlbmd0aCA+IDA7IGkrKykge1xuICAgICAgY29uc3QgcHQgPSByb2FkVGlsZXNbKGkgKiA1KSAlIHJvYWRUaWxlcy5sZW5ndGhdO1xuICAgICAgdGhpcy5zcGF3bkNhckF0KHB0LngsIHB0LnkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DYXJBdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5iID0gdGhpcy5nZXRSb2FkTmVpZ2hib3JzKHgsIHkpO1xuICAgIGlmIChuYi5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBuZXh0ID0gbmJbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogbmIubGVuZ3RoKV07XG4gICAgdGhpcy5jYXJzLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEVudGl0eUlkKyssXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHR4OiBuZXh0LngsXG4gICAgICB0eTogbmV4dC55LFxuICAgICAgcHJvZ3Jlc3M6IE1hdGgucmFuZG9tKCksXG4gICAgICBzcGVlZDogMS4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjU1LFxuICAgICAgY29sb3I6IENBUl9DT0xPUlNbdGhpcy5uZXh0RW50aXR5SWQgJSBDQVJfQ09MT1JTLmxlbmd0aF0sXG4gICAgICBzdGFsbGVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Um9hZE5laWdoYm9ycyh4OiBudW1iZXIsIHk6IG51bWJlcik6IEdyaWRQb2ludFtdIHtcbiAgICBjb25zdCBvdXQ6IEdyaWRQb2ludFtdID0gW107XG4gICAgY29uc3QgZGlycyA9IFtcbiAgICAgIFsxLCAwXSxcbiAgICAgIFstMSwgMF0sXG4gICAgICBbMCwgMV0sXG4gICAgICBbMCwgLTFdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBkaXJzKSB7XG4gICAgICBjb25zdCBueCA9IHggKyBkeDtcbiAgICAgIGNvbnN0IG55ID0geSArIGR5O1xuICAgICAgaWYgKHRoaXMuaW5Cb3VuZHMobngsIG55KSAmJiB0aGlzLmlzUm9hZFRyYXZlcnNhYmxlKHRoaXMuZ3JpZFtueV1bbnhdKSkge1xuICAgICAgICBvdXQucHVzaCh7IHg6IG54LCB5OiBueSB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2FycyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gVGFyZ2V0IGNhciBjb3VudCBzY2FsZXMgd2l0aCBlbWlzc2lvbnMgKGZld2VyIGNhcnMgYXMgcmFpbCByaWRlcnNoaXAgZ3Jvd3MhKVxuICAgIGNvbnN0IGRlc2lyZWRDYXJzID0gTWF0aC5tYXgoMywgTWF0aC5yb3VuZCgodGhpcy5tZXRyaWNzLmVtaXNzaW9ucyAvIDEwMCkgKiAxOCkpO1xuICAgIGlmICh0aGlzLmNhcnMubGVuZ3RoID4gZGVzaXJlZENhcnMpIHtcbiAgICAgIHRoaXMuY2Fycy5sZW5ndGggPSBkZXNpcmVkQ2FycztcbiAgICB9IGVsc2UgaWYgKHRoaXMuY2Fycy5sZW5ndGggPCBkZXNpcmVkQ2FycyAmJiBNYXRoLnJhbmRvbSgpIDwgZHQgKiAyKSB7XG4gICAgICAvLyBGaW5kIGEgcm9hZCB0aWxlIHRvIHNwYXduIG9uXG4gICAgICBmb3IgKGxldCB0cmllcyA9IDA7IHRyaWVzIDwgODsgdHJpZXMrKykge1xuICAgICAgICBjb25zdCByeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMuc2l6ZSk7XG4gICAgICAgIGNvbnN0IHJ5ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5zaXplKTtcbiAgICAgICAgaWYgKHRoaXMuaXNSb2FkVHJhdmVyc2FibGUodGhpcy5ncmlkW3J5XVtyeF0pKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhckF0KHJ4LCByeSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjYXIgPSB0aGlzLmNhcnNbaV07XG4gICAgICBpZiAoIXRoaXMuaXNSb2FkVHJhdmVyc2FibGUodGhpcy5ncmlkW2Nhci55XVtjYXIueF0pKSB7XG4gICAgICAgIHRoaXMuY2Fycy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBDYXJzIHN0YWxsIGlmIGFkamFjZW50IGJ1aWxkaW5nIGhhcyBhIGJyb3dub3V0ICh0cmFmZmljIHNpZ25hbHMgb3V0ISlcbiAgICAgIGNhci5zdGFsbGVkID0gdGhpcy5tZXRyaWNzLmJyb3dub3V0Q291bnQgPiAwICYmIHRoaXMuaGFzQWRqYWNlbnRCcm93bm91dChjYXIueCwgY2FyLnkpO1xuICAgICAgaWYgKGNhci5zdGFsbGVkKSBjb250aW51ZTtcblxuICAgICAgY2FyLnByb2dyZXNzICs9IGNhci5zcGVlZCAqIGR0O1xuICAgICAgaWYgKGNhci5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIGNvbnN0IHByZXZYID0gY2FyLng7XG4gICAgICAgIGNvbnN0IHByZXZZID0gY2FyLnk7XG4gICAgICAgIGNhci54ID0gY2FyLnR4O1xuICAgICAgICBjYXIueSA9IGNhci50eTtcbiAgICAgICAgY2FyLnByb2dyZXNzID0gMDtcbiAgICAgICAgY29uc3QgbmJzID0gdGhpcy5nZXRSb2FkTmVpZ2hib3JzKGNhci54LCBjYXIueSk7XG4gICAgICAgIGlmIChuYnMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5jYXJzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICAvLyBQcmVmZXIgY29udGludWluZyBmb3J3YXJkIHJhdGhlciB0aGFuIGltbWVkaWF0ZSBVLXR1cm5cbiAgICAgICAgY29uc3QgZm9yd2FyZCA9IG5icy5maWx0ZXIoKG4pID0+IG4ueCAhPT0gcHJldlggfHwgbi55ICE9PSBwcmV2WSk7XG4gICAgICAgIGNvbnN0IHBvb2wgPSBmb3J3YXJkLmxlbmd0aCA+IDAgPyBmb3J3YXJkIDogbmJzO1xuICAgICAgICBjb25zdCBuZXh0ID0gcG9vbFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwb29sLmxlbmd0aCldO1xuICAgICAgICBjYXIudHggPSBuZXh0Lng7XG4gICAgICAgIGNhci50eSA9IG5leHQueTtcbiAgICAgIH1cblxuICAgICAgLy8gVGlueSBleGhhdXN0IHB1ZmYgaW4gaGlnaC1lbWlzc2lvbiBzdGF0ZVxuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIDAuNCkge1xuICAgICAgICBjb25zdCBjeCA9IGNhci54ICsgKGNhci50eCAtIGNhci54KSAqIGNhci5wcm9ncmVzcztcbiAgICAgICAgY29uc3QgY3kgPSBjYXIueSArIChjYXIudHkgLSBjYXIueSkgKiBjYXIucHJvZ3Jlc3M7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHg6IGN4LFxuICAgICAgICAgIHk6IGN5LFxuICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1LFxuICAgICAgICAgIHZ5OiAtMC40IC0gTWF0aC5yYW5kb20oKSAqIDAuMixcbiAgICAgICAgICBsaWZlOiAwLjcsXG4gICAgICAgICAgbWF4TGlmZTogMC43LFxuICAgICAgICAgIHNpemU6IDIuNSxcbiAgICAgICAgICBjb2xvcjogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC41NSknLFxuICAgICAgICAgIGtpbmQ6ICdzbW9rZScsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFzQWRqYWNlbnRCcm93bm91dCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGZvciAobGV0IGR5ID0gLTE7IGR5IDw9IDE7IGR5KyspIHtcbiAgICAgIGZvciAobGV0IGR4ID0gLTE7IGR4IDw9IDE7IGR4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ2V0VGlsZSh4ICsgZHgsIHkgKyBkeSk7XG4gICAgICAgIGlmICh0ICYmIHQuYnJvd25vdXQpIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgcmVjYWxjdWxhdGVNZXRyaWNzKCk6IHZvaWQge1xuICAgIGxldCBzdW1UZW1wID0gMDtcbiAgICBsZXQgcGVha1RlbXAgPSAtOTk7XG4gICAgbGV0IHBhcmtpbmdDb3VudCA9IDA7XG4gICAgbGV0IHBhcmtDb3VudCA9IDA7XG4gICAgbGV0IGNvb2xSb29mQ291bnQgPSAwO1xuICAgIGxldCBicm93bm91dENvdW50ID0gMDtcbiAgICBsZXQgc2NvcmNoZWRDb3VudCA9IDA7XG4gICAgbGV0IG1peGVkVXNlQ291bnQgPSAwO1xuICAgIGxldCBjb21tZXJjaWFsQ291bnQgPSAwO1xuICAgIGxldCByZXNpZGVudGlhbENvdW50ID0gMDtcbiAgICBsZXQgY29ubmVjdGVkU3RhdGlvbnMgPSAwO1xuXG4gICAgY29uc3QgY29ubmVjdGVkU3RhdGlvbkNvb3JkczogR3JpZFBvaW50W10gPSBbXTtcbiAgICBjb25zdCBwYXJrQ29vcmRzOiBHcmlkUG9pbnRbXSA9IFtdO1xuXG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLnNpemU7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPCB0aGlzLnNpemU7IHgrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5ncmlkW3ldW3hdO1xuICAgICAgICBzdW1UZW1wICs9IHQudGVtcDtcbiAgICAgICAgaWYgKHQudGVtcCA+IHBlYWtUZW1wKSBwZWFrVGVtcCA9IHQudGVtcDtcbiAgICAgICAgaWYgKHQudHlwZSA9PT0gJ3BhcmtpbmcnKSBwYXJraW5nQ291bnQrKztcbiAgICAgICAgaWYgKHQudHlwZSA9PT0gJ3BhcmsnKSB7XG4gICAgICAgICAgcGFya0NvdW50Kys7XG4gICAgICAgICAgcGFya0Nvb3Jkcy5wdXNoKHsgeCwgeSB9KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodC5jb29sUm9vZikgY29vbFJvb2ZDb3VudCsrO1xuICAgICAgICBpZiAodC5icm93bm91dCkgYnJvd25vdXRDb3VudCsrO1xuICAgICAgICBpZiAodC5zY29yY2hlZCkgc2NvcmNoZWRDb3VudCsrO1xuICAgICAgICBpZiAodC50eXBlID09PSAnbWl4ZWRfdXNlJykgbWl4ZWRVc2VDb3VudCsrO1xuICAgICAgICBpZiAodC50eXBlID09PSAnY29tbWVyY2lhbCcpIGNvbW1lcmNpYWxDb3VudCsrO1xuICAgICAgICBpZiAodC50eXBlID09PSAncmVzaWRlbnRpYWwnKSByZXNpZGVudGlhbENvdW50Kys7XG4gICAgICAgIGlmICh0LnR5cGUgPT09ICdzdGF0aW9uJyAmJiB0LmNvbm5lY3RlZCkge1xuICAgICAgICAgIGNvbm5lY3RlZFN0YXRpb25zKys7XG4gICAgICAgICAgY29ubmVjdGVkU3RhdGlvbkNvb3Jkcy5wdXNoKHsgeCwgeSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvdmVyYWdlIHNjb3JlOiBmcmFjdGlvbiBvZiBpbmhhYml0ZWQvY29tbWVyY2lhbCBidWlsZGluZ3MgbmVhciBjb25uZWN0ZWQgc3RhdGlvbnMgb3IgcGFya3NcbiAgICBsZXQgYnVpbGRpbmdzVG90YWwgPSAwO1xuICAgIGxldCB0cmFuc2l0Q292ZXJlZCA9IDA7XG4gICAgbGV0IHBhcmtDb3ZlcmVkID0gMDtcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgdGhpcy5zaXplOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgdGhpcy5zaXplOyB4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFt5XVt4XTtcbiAgICAgICAgaWYgKHQudHlwZSA9PT0gJ2NvbW1lcmNpYWwnIHx8IHQudHlwZSA9PT0gJ3Jlc2lkZW50aWFsJyB8fCB0LnR5cGUgPT09ICdtaXhlZF91c2UnKSB7XG4gICAgICAgICAgYnVpbGRpbmdzVG90YWwrKztcbiAgICAgICAgICBpZiAoXG4gICAgICAgICAgICBjb25uZWN0ZWRTdGF0aW9uQ29vcmRzLnNvbWUoXG4gICAgICAgICAgICAgIChzKSA9PiBNYXRoLmFicyhzLnggLSB4KSArIE1hdGguYWJzKHMueSAtIHkpIDw9IDNcbiAgICAgICAgICAgIClcbiAgICAgICAgICApIHtcbiAgICAgICAgICAgIHRyYW5zaXRDb3ZlcmVkKys7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChwYXJrQ29vcmRzLnNvbWUoKHApID0+IE1hdGguYWJzKHAueCAtIHgpICsgTWF0aC5hYnMocC55IC0geSkgPD0gMikpIHtcbiAgICAgICAgICAgIHBhcmtDb3ZlcmVkKys7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdHJhbnNpdFJhdGlvID0gYnVpbGRpbmdzVG90YWwgPiAwID8gdHJhbnNpdENvdmVyZWQgLyBidWlsZGluZ3NUb3RhbCA6IDA7XG4gICAgY29uc3QgcGFya1JhdGlvID0gYnVpbGRpbmdzVG90YWwgPiAwID8gcGFya0NvdmVyZWQgLyBidWlsZGluZ3NUb3RhbCA6IDA7XG5cbiAgICBjb25zdCBhY3RpdmVUcmFtcyA9IHRoaXMudHJhbXMuZmlsdGVyKCh0cikgPT4gIXRyLnN0YWxsZWQpLmxlbmd0aDtcblxuICAgIC8vIFdhbGthYmlsaXR5ICgwLi4xMDApXG4gICAgY29uc3QgcmF3V2FsayA9XG4gICAgICAzNiArXG4gICAgICB0cmFuc2l0UmF0aW8gKiAzNCArXG4gICAgICBwYXJrUmF0aW8gKiAyMiArXG4gICAgICBNYXRoLm1pbigxOCwgbWl4ZWRVc2VDb3VudCAqIDMuMCkgK1xuICAgICAgTWF0aC5taW4oMTIsIGNvbm5lY3RlZFN0YXRpb25zICogMy4yKSArXG4gICAgICBNYXRoLm1pbig4LCBwYXJrQ291bnQgKiAwLjkpIC1cbiAgICAgIHBhcmtpbmdDb3VudCAqIDAuOTUgLVxuICAgICAgYnJvd25vdXRDb3VudCAqIDQuNSAtXG4gICAgICBzY29yY2hlZENvdW50ICogNC4wO1xuICAgIGNvbnN0IHdhbGthYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHJhd1dhbGspKSk7XG5cbiAgICAvLyBFbWlzc2lvbnMgKDglLi45NSUpXG4gICAgY29uc3QgcmF3RW1pdCA9XG4gICAgICA3NCArXG4gICAgICBwYXJraW5nQ291bnQgKiAwLjg1IC1cbiAgICAgIHRyYW5zaXRSYXRpbyAqIDMyIC1cbiAgICAgIGFjdGl2ZVRyYW1zICogNi41IC1cbiAgICAgIG1peGVkVXNlQ291bnQgKiAxLjYgLVxuICAgICAgcGFya0NvdW50ICogMS4zIC1cbiAgICAgIGNvb2xSb29mQ291bnQgKiAwLjcgK1xuICAgICAgYnJvd25vdXRDb3VudCAqIDIuNTtcbiAgICBjb25zdCBlbWlzc2lvbnMgPSBNYXRoLm1heCg4LCBNYXRoLm1pbig5NSwgTWF0aC5yb3VuZChyYXdFbWl0KSkpO1xuXG4gICAgLy8gQ29tbXV0ZSB0aW1lICgxMS4uNTQgbWluKVxuICAgIGNvbnN0IHJhd0NvbW11dGUgPVxuICAgICAgNDUgLVxuICAgICAgdHJhbnNpdFJhdGlvICogMTUgLVxuICAgICAgYWN0aXZlVHJhbXMgKiAzLjIgLVxuICAgICAgbWl4ZWRVc2VDb3VudCAqIDAuNjUgK1xuICAgICAgcGFya2luZ0NvdW50ICogMC4yNSArXG4gICAgICBicm93bm91dENvdW50ICogMi4yICtcbiAgICAgIHNjb3JjaGVkQ291bnQgKiAzLjU7XG4gICAgY29uc3QgY29tbXV0ZU1pbiA9IE1hdGgubWF4KDExLCBNYXRoLm1pbig1NCwgTWF0aC5yb3VuZChyYXdDb21tdXRlKSkpO1xuXG4gICAgY29uc3QgcG9wdWxhdGlvbiA9XG4gICAgICByZXNpZGVudGlhbENvdW50ICogMTIgKyBtaXhlZFVzZUNvdW50ICogMjQgKyBjb21tZXJjaWFsQ291bnQgKiA4O1xuXG4gICAgLy8gVGF4IGluY29tZSBwZXIgNXMgY3ljbGVcbiAgICBjb25zdCBhY3RpdmVCdWlsZGluZ3MgPVxuICAgICAgY29tbWVyY2lhbENvdW50ICogOSArIG1peGVkVXNlQ291bnQgKiAxMyArIHJlc2lkZW50aWFsQ291bnQgKiA0O1xuICAgIGNvbnN0IHdhbGtCb251cyA9IE1hdGgucm91bmQod2Fsa2FiaWxpdHkgKiAxLjE1KTtcbiAgICBjb25zdCB0cmFuc2l0Qm9udXMgPSBhY3RpdmVUcmFtcyAqIDE4O1xuICAgIGNvbnN0IG91dGFnZVBlbmFsdHkgPSBicm93bm91dENvdW50ICogMTggKyBzY29yY2hlZENvdW50ICogMTI7XG4gICAgY29uc3QgaW5jb21lUGVyQ3ljbGUgPSBNYXRoLm1heChcbiAgICAgIDQ1LFxuICAgICAgYWN0aXZlQnVpbGRpbmdzICsgd2Fsa0JvbnVzICsgdHJhbnNpdEJvbnVzIC0gb3V0YWdlUGVuYWx0eVxuICAgICk7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSB7XG4gICAgICBidWRnZXQ6IE1hdGgucm91bmQodGhpcy5idWRnZXQpLFxuICAgICAgYXZnVGVtcDogc3VtVGVtcCAvICh0aGlzLnNpemUgKiB0aGlzLnNpemUpLFxuICAgICAgcGVha1RlbXAsXG4gICAgICB3YWxrYWJpbGl0eSxcbiAgICAgIGVtaXNzaW9ucyxcbiAgICAgIGNvbW11dGVNaW4sXG4gICAgICBwb3B1bGF0aW9uLFxuICAgICAgY29ubmVjdGVkU3RhdGlvbnMsXG4gICAgICBhY3RpdmVUcmFtcyxcbiAgICAgIGJyb3dub3V0Q291bnQsXG4gICAgICBzY29yY2hlZENvdW50LFxuICAgICAgcGFya2luZ0NvdW50LFxuICAgICAgcGFya0NvdW50LFxuICAgICAgY29vbFJvb2ZDb3VudCxcbiAgICAgIGluY29tZVBlckN5Y2xlLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3Bhd25UaWxlUGFydGljbGVzKFxuICAgIGd4OiBudW1iZXIsXG4gICAgZ3k6IG51bWJlcixcbiAgICBraW5kOiBQYXJ0aWNsZVsna2luZCddLFxuICAgIGNvdW50OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGFsZXR0ZTogUmVjb3JkPFBhcnRpY2xlWydraW5kJ10sIHN0cmluZ1tdPiA9IHtcbiAgICAgIHNtb2tlOiBbJyNjYmQ1ZTEnLCAnIzk0YTNiOCddLFxuICAgICAgc3BhcmtsZTogWycjZmRlMDQ3JywgJyM1ZWVhZDQnLCAnI2ZmZmZmZiddLFxuICAgICAgbGVhZjogWycjNGFkZTgwJywgJyMyMmM1NWUnLCAnIzg2ZWZhYyddLFxuICAgICAgaGVhdDogWycjZmI5MjNjJywgJyNmNDNmNWUnLCAnI2ZkZTA0NyddLFxuICAgICAgcmVwYWlyOiBbJyMzOGJkZjgnLCAnIzRhZGU4MCcsICcjZmVmMDhhJ10sXG4gICAgfTtcbiAgICBjb25zdCBjb2xvcnMgPSBwYWxldHRlW2tpbmRdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGd4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC41NSxcbiAgICAgICAgeTogZ3kgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjU1LFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC44LFxuICAgICAgICB2eTogLTAuNiAtIE1hdGgucmFuZG9tKCkgKiAxLjAsXG4gICAgICAgIGxpZmU6IDAuNjUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgbWF4TGlmZTogMS4xLFxuICAgICAgICBzaXplOiBraW5kID09PSAnaGVhdCcgPyAzLjUgOiAzICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIGtpbmQsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWRkRmxvYXRpbmdUZXh0KGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmxvYXRpbmdUZXh0cy5wdXNoKHtcbiAgICAgIHd4OiBneCxcbiAgICAgIHd5OiBneSxcbiAgICAgIHRleHQsXG4gICAgICBjb2xvcixcbiAgICAgIGxpZmU6IDEuMzUsXG4gICAgICBtYXhMaWZlOiAxLjM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0ICogMC4zNTtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQgKiAwLjM1O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRmxvYXRpbmdUZXh0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRpbmdUZXh0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZiA9IHRoaXMuZmxvYXRpbmdUZXh0c1tpXTtcbiAgICAgIGYubGlmZSAtPSBkdDtcbiAgICAgIGlmIChmLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmZsb2F0aW5nVGV4dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEdPQUxfRU1JU1NJT05TLFxuICBHT0FMX1RFTVAsXG4gIEdPQUxfV0FMS0FCSUxJVFksXG4gIEhFQVRfU1BJS0VfSU5URVJWQUwsXG4gIFRJTEVfTEFCRUxTLFxuICBUT09MUyxcbiAgVE9PTF9NQVAsXG59IGZyb20gJy4vY29uc3RhbnRzJztcbmltcG9ydCB7IENpdHlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFRpbGUsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUb29sOiAodG9vbDogVG9vbElkKSA9PiB2b2lkO1xuICBvblRvZ2dsZVRoZXJtYWw6ICgpID0+IHZvaWQ7XG4gIG9uQ3ljbGVTcGVlZDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblJlc2V0OiAoKSA9PiB2b2lkO1xuICBvblN1YnNpZHk6ICgpID0+IHZvaWQ7XG4gIG9uWm9vbUluOiAoKSA9PiB2b2lkO1xuICBvblpvb21PdXQ6ICgpID0+IHZvaWQ7XG4gIG9uQ2VudGVyOiAoKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlRW5kbGVzczogKCkgPT4gdm9pZDtcbn1cblxuY29uc3QgVE9PTF9TVkdTOiBSZWNvcmQ8VG9vbElkLCBzdHJpbmc+ID0ge1xuICByYWlsOiBgPHN2ZyBjbGFzcz1cInRvb2wtaWNvblwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiMzOGJkZjhcIiBzdHJva2Utd2lkdGg9XCIyLjJcIj48cGF0aCBkPVwiTTQgMTlMMjAgNU03IDEwbDQgNE0xMyA2bDQgNE00IDE0bDUgNVwiLz48L3N2Zz5gLFxuICBzdGF0aW9uOiBgPHN2ZyBjbGFzcz1cInRvb2wtaWNvblwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiMyZGQ0YmZcIiBzdHJva2Utd2lkdGg9XCIyXCI+PHJlY3QgeD1cIjRcIiB5PVwiNVwiIHdpZHRoPVwiMTZcIiBoZWlnaHQ9XCIxMlwiIHJ4PVwiM1wiLz48cGF0aCBkPVwiTTggMTdsLTIgM00xNiAxN2wyIDNNOSAxMWg2XCIvPjwvc3ZnPmAsXG4gIG1peGVkX3VzZTogYDxzdmcgY2xhc3M9XCJ0b29sLWljb25cIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZmJiZjI0XCIgc3Ryb2tlLXdpZHRoPVwiMlwiPjxwYXRoIGQ9XCJNNCAyMFY4bDgtNCA4IDR2MTJINHpcIi8+PHBhdGggZD1cIk05IDIwdi01aDZ2NU05IDEwaDJNMTMgMTBoMlwiLz48L3N2Zz5gLFxuICBwYXJrOiBgPHN2ZyBjbGFzcz1cInRvb2wtaWNvblwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiM0YWRlODBcIiBzdHJva2Utd2lkdGg9XCIyXCI+PGNpcmNsZSBjeD1cIjEyXCIgY3k9XCI5XCIgcj1cIjVcIi8+PHBhdGggZD1cIk0xMiAxNHY2TTggMjBoOFwiLz48L3N2Zz5gLFxuICBjb29sX3Jvb2Y6IGA8c3ZnIGNsYXNzPVwidG9vbC1pY29uXCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI2UyZThmMFwiIHN0cm9rZS13aWR0aD1cIjJcIj48cGF0aCBkPVwiTTMgMTNsOS02IDkgNi05IDYtOS02elwiLz48cGF0aCBkPVwiTTEyIDN2Mk01IDZsMS41IDEuNU0xOSA2bC0xLjUgMS41XCIvPjwvc3ZnPmAsXG4gIGRlbW9saXNoOiBgPHN2ZyBjbGFzcz1cInRvb2wtaWNvblwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNmYjcxODVcIiBzdHJva2Utd2lkdGg9XCIyLjJcIj48cGF0aCBkPVwiTTUgN2gxNE05IDdWNWg2djJNNyA3bDEgMTJoOGwxLTEyXCIvPjwvc3ZnPmAsXG4gIHJlcGFpcjogYDxzdmcgY2xhc3M9XCJ0b29sLWljb25cIiB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZjk3MzE2XCIgc3Ryb2tlLXdpZHRoPVwiMlwiPjxwYXRoIGQ9XCJNMTQuNyA2LjNhNCA0IDAgMCAwLTUuNCA1LjRMNCAxN2wzIDMgNS4zLTUuM2E0IDQgMCAwIDAgNS40LTUuNGwtMi4yIDIuMi0yLTIgMi4yLTIuMnpcIi8+PC9zdmc+YCxcbn07XG5cbmV4cG9ydCBjbGFzcyBVSUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgcHJpdmF0ZSBzaWRlRmxvYXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2lkZS1mbG9hdCcpITtcbiAgcHJpdmF0ZSB2aWN0b3J5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1tb2RhbCcpITtcblxuICBwcml2YXRlIHZhbEJ1ZGdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtYnVkZ2V0JykhO1xuICBwcml2YXRlIHZhbFRlbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXRlbXAnKSE7XG4gIHByaXZhdGUgdmFsV2FsayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtd2FsaycpITtcbiAgcHJpdmF0ZSB2YWxFbWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1lbWlzc2lvbnMnKSE7XG4gIHByaXZhdGUgdmFsQ29tbXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29tbXV0ZScpITtcblxuICBwcml2YXRlIGdvYWxXYWxrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWwtd2FsaycpITtcbiAgcHJpdmF0ZSBnb2FsVGVtcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnb2FsLXRlbXAnKSE7XG4gIHByaXZhdGUgZ29hbEVtaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ29hbC1lbWl0JykhO1xuICBwcml2YXRlIGhlYXR3YXZlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVhdHdhdmUtbGFiZWwnKSE7XG4gIHByaXZhdGUgaGVhdHdhdmVGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlYXR3YXZlLWZpbGwnKSE7XG5cbiAgcHJpdmF0ZSBidG5UaGVybWFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aGVybWFsJykhO1xuICBwcml2YXRlIGJ0blNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGVlZCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuICBwcml2YXRlIGJ0blN1YnNpZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1YnNpZHknKSE7XG4gIHByaXZhdGUgdGhlcm1hbExlZ2VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aGVybWFsLWxlZ2VuZCcpITtcbiAgcHJpdmF0ZSBpbnNwZWN0b3JCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcGVjdG9yLWJhcicpITtcbiAgcHJpdmF0ZSBldmVudEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1iYW5uZXInKSE7XG4gIHByaXZhdGUgdG9vbERvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1kb2NrJykhO1xuXG4gIHByaXZhdGUgdG9vbEJ1dHRvbnMgPSBuZXcgTWFwPFRvb2xJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+KCk7XG4gIHByaXZhdGUgYmFubmVyVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBjYjogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmJ1aWxkVG9vbERvY2soKTtcbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRvb2xEb2NrKCk6IHZvaWQge1xuICAgIHRoaXMudG9vbERvY2suaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCB0b29sIG9mIFRPT0xTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3Rvb2wtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LnRvb2wgPSB0b29sLmlkO1xuICAgICAgYnRuLnRpdGxlID0gYCR7dG9vbC5uYW1lfSAoJCR7dG9vbC5jb3N0fSkgWyR7dG9vbC5ob3RrZXl9XTogJHt0b29sLmRlc2NyaXB0aW9ufWA7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wta2V5XCI+JHt0b29sLmhvdGtleX08L3NwYW4+XG4gICAgICAgICR7VE9PTF9TVkdTW3Rvb2wuaWRdfVxuICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wtbmFtZVwiPiR7dG9vbC5zaG9ydE5hbWV9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wtY29zdFwiPiQke3Rvb2wuY29zdH08L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNlbGVjdFRvb2wodG9vbC5pZCkpO1xuICAgICAgdGhpcy50b29sRG9jay5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy50b29sQnV0dG9ucy5zZXQodG9vbC5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250cm9scygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuVGhlcm1hbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVUaGVybWFsKCkpO1xuICAgIHRoaXMuYnRuU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQ3ljbGVTcGVlZCgpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlc2V0KCkpO1xuICAgIHRoaXMuYnRuU3Vic2lkeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdWJzaWR5KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tem9vbS1pbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25ab29tSW4oKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi16b29tLW91dCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25ab29tT3V0KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VudGVyJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNlbnRlcigpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5jYi5vbkNvbnRpbnVlRW5kbGVzcygpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV3LWNpdHknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLmNiLm9uUmVzZXQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy5zaWRlRmxvYXQuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dWaWN0b3J5KHNpbTogQ2l0eVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndi10ZW1wJykhLnRleHRDb250ZW50ID0gYCR7c2ltLm1ldHJpY3MuYXZnVGVtcC50b0ZpeGVkKDEpfVx1MDBCMENgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2LXdhbGsnKSEudGV4dENvbnRlbnQgPSBgJHtzaW0ubWV0cmljcy53YWxrYWJpbGl0eX0vMTAwYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndi1lbWl0JykhLnRleHRDb250ZW50ID0gYCR7c2ltLm1ldHJpY3MuZW1pc3Npb25zfSVgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2LXRyYW1zJykhLnRleHRDb250ZW50ID0gYCR7c2ltLm1ldHJpY3MuYWN0aXZlVHJhbXN9YDtcbiAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2VsZWN0ZWRUb29sKHRvb2xJZDogVG9vbElkKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBbaWQsIGJ0bl0gb2YgdGhpcy50b29sQnV0dG9ucykge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWQgPT09IHRvb2xJZCk7XG4gICAgfVxuICAgIGNvbnN0IGNmZyA9IFRPT0xfTUFQW3Rvb2xJZF07XG4gICAgdGhpcy5pbnNwZWN0b3JCYXIuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtjZmcubmFtZX0gKCQke2NmZy5jb3N0fSk8L3N0cm9uZz4gXHUwMEI3ICR7Y2ZnLmRlc2NyaXB0aW9ufWA7XG4gIH1cblxuICBwdWJsaWMgc2V0VGhlcm1hbEFjdGl2ZShhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0blRoZXJtYWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYWN0aXZlKTtcbiAgICB0aGlzLnRoZXJtYWxMZWdlbmQuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIGFjdGl2ZSk7XG4gICAgdGhpcy5idG5UaGVybWFsLnRleHRDb250ZW50ID0gYWN0aXZlID8gJ1x1RDgzQ1x1REYyMSBJUiBBY3RpdmUgW1RdJyA6ICdcdUQ4M0NcdURGMjEgVGhlcm1hbCBJUiBbVF0nO1xuICB9XG5cbiAgcHVibGljIHNldFNwZWVkKHNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoc3BlZWQgPT09IDApIHtcbiAgICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSAnXHUyM0Y4IFBhdXNlZCc7XG4gICAgICB0aGlzLmJ0blNwZWVkLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgIH0gZWxzZSBpZiAoc3BlZWQgPT09IDEpIHtcbiAgICAgIHRoaXMuYnRuU3BlZWQudGV4dENvbnRlbnQgPSAnXHUyNUI2IDFcdTAwRDcnO1xuICAgICAgdGhpcy5idG5TcGVlZC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9ICdcdTIzRTkgMlx1MDBENyc7XG4gICAgICB0aGlzLmJ0blNwZWVkLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93QmFubmVyKG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ2hvdCcgfCAnYm9vbScgPSAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLmV2ZW50QmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTmFtZSA9IGBzaG93ICR7dG9uZSA9PT0gJ2luZm8nID8gJycgOiB0b25lfWA7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZW91dCAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVvdXQpO1xuICAgIHRoaXMuYmFubmVyVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIH0sIDQ0MDApO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUhvdmVyZWRUaWxlKHRpbGU6IFRpbGUgfCBudWxsLCB0b29sSWQ6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICghdGlsZSkge1xuICAgICAgY29uc3QgY2ZnID0gVE9PTF9NQVBbdG9vbElkXTtcbiAgICAgIHRoaXMuaW5zcGVjdG9yQmFyLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7Y2ZnLm5hbWV9ICgkJHtjZmcuY29zdH0pPC9zdHJvbmc+IFx1MDBCNyAke2NmZy5kZXNjcmlwdGlvbn1gO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzdGF0dXNQYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAodGlsZS5jb29sUm9vZikgc3RhdHVzUGFydHMucHVzaCgnQ29vbCBSb29mJyk7XG4gICAgaWYgKHRpbGUuY29ubmVjdGVkKSBzdGF0dXNQYXJ0cy5wdXNoKCdDb25uZWN0ZWQgSHViJyk7XG4gICAgaWYgKHRpbGUuYnJvd25vdXQpIHN0YXR1c1BhcnRzLnB1c2goJ1x1MjZBMSBCUk9XTk9VVCcpO1xuICAgIGlmICh0aWxlLnNjb3JjaGVkKSBzdGF0dXNQYXJ0cy5wdXNoKCdcdUQ4M0RcdUREMjUgU0NPUkNIRUQgUkFJTCcpO1xuICAgIGNvbnN0IHN0YXR1c1N0ciA9IHN0YXR1c1BhcnRzLmxlbmd0aCA+IDAgPyBgIFx1MDBCNyAke3N0YXR1c1BhcnRzLmpvaW4oJywgJyl9YCA6ICcnO1xuICAgIGNvbnN0IHRlbXBGID0gKHRpbGUudGVtcCAqIDkpIC8gNSArIDMyO1xuICAgIHRoaXMuaW5zcGVjdG9yQmFyLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7VElMRV9MQUJFTFNbdGlsZS50eXBlXX08L3N0cm9uZz4gXHUwMEI3IFN1cmZhY2U6IDxzdHJvbmc+JHt0aWxlLnRlbXAudG9GaXhlZCgxKX1cdTAwQjBDPC9zdHJvbmc+ICgke3RlbXBGLnRvRml4ZWQoMCl9XHUwMEIwRikke3N0YXR1c1N0cn1gO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZU1ldHJpY3Moc2ltOiBDaXR5U2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IG0gPSBzaW0ubWV0cmljcztcbiAgICB0aGlzLnZhbEJ1ZGdldC50ZXh0Q29udGVudCA9IGAkJHttLmJ1ZGdldC50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgdGhpcy52YWxUZW1wLnRleHRDb250ZW50ID0gYCR7bS5hdmdUZW1wLnRvRml4ZWQoMSl9XHUwMEIwQ2A7XG4gICAgdGhpcy52YWxUZW1wLmNsYXNzTmFtZSA9XG4gICAgICAnbWV0cmljLXZhbCAnICsgKG0uYXZnVGVtcCA8PSBHT0FMX1RFTVAgPyAnZ29vZCcgOiBtLmF2Z1RlbXAgPD0gMzUuNSA/ICd3YXJuJyA6ICdob3QnKTtcblxuICAgIHRoaXMudmFsV2Fsay50ZXh0Q29udGVudCA9IGAke20ud2Fsa2FiaWxpdHl9LzEwMGA7XG4gICAgdGhpcy52YWxXYWxrLmNsYXNzTmFtZSA9XG4gICAgICAnbWV0cmljLXZhbCAnICsgKG0ud2Fsa2FiaWxpdHkgPj0gR09BTF9XQUxLQUJJTElUWSA/ICdnb29kJyA6IG0ud2Fsa2FiaWxpdHkgPj0gNTAgPyAnd2FybicgOiAnaG90Jyk7XG5cbiAgICB0aGlzLnZhbEVtaXQudGV4dENvbnRlbnQgPSBgJHttLmVtaXNzaW9uc30lYDtcbiAgICB0aGlzLnZhbEVtaXQuY2xhc3NOYW1lID1cbiAgICAgICdtZXRyaWMtdmFsICcgKyAobS5lbWlzc2lvbnMgPD0gR09BTF9FTUlTU0lPTlMgPyAnZ29vZCcgOiBtLmVtaXNzaW9ucyA8PSA1OCA/ICd3YXJuJyA6ICdob3QnKTtcblxuICAgIHRoaXMudmFsQ29tbXV0ZS50ZXh0Q29udGVudCA9IGAke20uY29tbXV0ZU1pbn1tYDtcbiAgICB0aGlzLnZhbENvbW11dGUuY2xhc3NOYW1lID1cbiAgICAgICdtZXRyaWMtdmFsICcgKyAobS5jb21tdXRlTWluIDw9IDIyID8gJ2dvb2QnIDogbS5jb21tdXRlTWluIDw9IDM0ID8gJ3dhcm4nIDogJ2hvdCcpO1xuXG4gICAgLy8gR29hbHNcbiAgICBjb25zdCB3YWxrRG9uZSA9IG0ud2Fsa2FiaWxpdHkgPj0gR09BTF9XQUxLQUJJTElUWTtcbiAgICBjb25zdCB0ZW1wRG9uZSA9IG0uYXZnVGVtcCA8PSBHT0FMX1RFTVA7XG4gICAgY29uc3QgZW1pdERvbmUgPSBtLmVtaXNzaW9ucyA8PSBHT0FMX0VNSVNTSU9OUztcbiAgICB0aGlzLmdvYWxXYWxrLnRleHRDb250ZW50ID0gYCR7d2Fsa0RvbmUgPyAnXHUyNzEzJyA6ICdcdTI1Q0InfSBXYWxrIFx1MjI2NSAke0dPQUxfV0FMS0FCSUxJVFl9YDtcbiAgICB0aGlzLmdvYWxXYWxrLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCB3YWxrRG9uZSk7XG4gICAgdGhpcy5nb2FsVGVtcC50ZXh0Q29udGVudCA9IGAke3RlbXBEb25lID8gJ1x1MjcxMycgOiAnXHUyNUNCJ30gVGVtcCBcdTIyNjQgJHtHT0FMX1RFTVB9XHUwMEIwQ2A7XG4gICAgdGhpcy5nb2FsVGVtcC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgdGVtcERvbmUpO1xuICAgIHRoaXMuZ29hbEVtaXQudGV4dENvbnRlbnQgPSBgJHtlbWl0RG9uZSA/ICdcdTI3MTMnIDogJ1x1MjVDQid9IEVtaXQgXHUyMjY0ICR7R09BTF9FTUlTU0lPTlN9JWA7XG4gICAgdGhpcy5nb2FsRW1pdC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgZW1pdERvbmUpO1xuXG4gICAgLy8gSGVhdHdhdmUgcHJvZ3Jlc3MgYmFyXG4gICAgaWYgKHNpbS5oZWF0U3Bpa2VBY3RpdmUpIHtcbiAgICAgIHRoaXMuaGVhdHdhdmVMYWJlbC50ZXh0Q29udGVudCA9IGBcdUQ4M0RcdUREMjUgSEVBVFdBVkUgKCR7TWF0aC5jZWlsKHNpbS5oZWF0U3Bpa2VSZW1haW5pbmcpfXMpYDtcbiAgICAgIHRoaXMuaGVhdHdhdmVGaWxsLnN0eWxlLndpZHRoID0gJzEwMCUnO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHNpbS5oZWF0U3Bpa2VUaW1lciAvIEhFQVRfU1BJS0VfSU5URVJWQUwpICogMTAwKSk7XG4gICAgICB0aGlzLmhlYXR3YXZlTGFiZWwudGV4dENvbnRlbnQgPSAnTmV4dCBIZWF0d2F2ZSc7XG4gICAgICB0aGlzLmhlYXR3YXZlRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB9XG5cbiAgICAvLyBFbWVyZ2VuY3kgU3Vic2lkeSB2aXNpYmlsaXR5XG4gICAgdGhpcy5idG5TdWJzaWR5LmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzaW0uY2FuVXNlU3Vic2lkeSgpKTtcblxuICAgIC8vIFB1bHNlIHJlcGFpciB0b29sIHdoZW4gYnJvd25vdXRzIG9yIHNjb3JjaGVkIHRyYWNrcyBleGlzdFxuICAgIGNvbnN0IHJlcGFpckJ0biA9IHRoaXMudG9vbEJ1dHRvbnMuZ2V0KCdyZXBhaXInKTtcbiAgICBpZiAocmVwYWlyQnRuKSB7XG4gICAgICByZXBhaXJCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWxlcnQtcHVsc2UnLCBtLmJyb3dub3V0Q291bnQgKyBtLnNjb3JjaGVkQ291bnQgPiAwKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRFbmdpbmUsIHR5cGUgU2Z4S2luZCB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVE9PTFMgfSBmcm9tICcuL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBJc29tZXRyaWNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgQ2l0eVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQWN0aW9uUmVzdWx0LCBHYW1lU2NyZWVuLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuXG5pbnRlcmZhY2UgU2F2ZWRSZWNvcmQge1xuICBiZXN0V2Fsa2FiaWxpdHk6IG51bWJlcjtcbiAgbG93ZXN0VGVtcDogbnVtYmVyO1xuICB2aWN0b3JpZXM6IG51bWJlcjtcbn1cblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IFNhdmVkUmVjb3JkID0ge1xuICBiZXN0V2Fsa2FiaWxpdHk6IDI0LFxuICBsb3dlc3RUZW1wOiAzOC41LFxuICB2aWN0b3JpZXM6IDAsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIGNvbnN0IHNpbSA9IG5ldyBDaXR5U2ltdWxhdGlvbigpO1xuICBjb25zdCByZW5kZXJlciA9IG5ldyBJc29tZXRyaWNSZW5kZXJlcihjYW52YXMpO1xuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZEVuZ2luZSgpO1xuXG4gIGxldCBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBsZXQgdGhlcm1hbFZpZXcgPSBmYWxzZTtcbiAgbGV0IHNlbGVjdGVkVG9vbDogVG9vbElkID0gJ3JhaWwnO1xuICBsZXQgc3BlZWQgPSAxOyAvLyAwID0gcGF1c2VkLCAxID0gMXgsIDIgPSAyeFxuICBsZXQgcmVjb3JkOiBTYXZlZFJlY29yZCA9IHsgLi4uREVGQVVMVF9SRUNPUkQgfTtcblxuICBsb2FkU3RhdGU8U2F2ZWRSZWNvcmQ+KCd0aGVybWFsX3RyYW5zaXRfcmVjb3JkcycsIERFRkFVTFRfUkVDT1JEKVxuICAgIC50aGVuKChsb2FkZWQpID0+IHtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgcmVjb3JkID0ge1xuICAgICAgICAgIGJlc3RXYWxrYWJpbGl0eTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0V2Fsa2FiaWxpdHkpXG4gICAgICAgICAgICA/IGxvYWRlZC5iZXN0V2Fsa2FiaWxpdHlcbiAgICAgICAgICAgIDogREVGQVVMVF9SRUNPUkQuYmVzdFdhbGthYmlsaXR5LFxuICAgICAgICAgIGxvd2VzdFRlbXA6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQubG93ZXN0VGVtcClcbiAgICAgICAgICAgID8gbG9hZGVkLmxvd2VzdFRlbXBcbiAgICAgICAgICAgIDogREVGQVVMVF9SRUNPUkQubG93ZXN0VGVtcCxcbiAgICAgICAgICB2aWN0b3JpZXM6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQudmljdG9yaWVzKSA/IGxvYWRlZC52aWN0b3JpZXMgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0pXG4gICAgLmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG5cbiAgY29uc3Qgc2VsZWN0VG9vbCA9ICh0b29sOiBUb29sSWQpOiB2b2lkID0+IHtcbiAgICBzZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgIHJlbmRlcmVyLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgdWkuc2V0U2VsZWN0ZWRUb29sKHRvb2wpO1xuICAgIHNvdW5kLnBsYXkoJ3VpQ2xpY2snKTtcbiAgfTtcblxuICBjb25zdCB0b2dnbGVUaGVybWFsID0gKGZvcmNlPzogYm9vbGVhbik6IHZvaWQgPT4ge1xuICAgIHRoZXJtYWxWaWV3ID0gZm9yY2UgIT09IHVuZGVmaW5lZCA/IGZvcmNlIDogIXRoZXJtYWxWaWV3O1xuICAgIHVpLnNldFRoZXJtYWxBY3RpdmUodGhlcm1hbFZpZXcpO1xuICAgIHNvdW5kLnBsYXkodGhlcm1hbFZpZXcgPyAndGhlcm1hbE9uJyA6ICd0aGVybWFsT2ZmJyk7XG4gIH07XG5cbiAgY29uc3QgY3ljbGVTcGVlZCA9ICgpOiB2b2lkID0+IHtcbiAgICBzcGVlZCA9IHNwZWVkID09PSAxID8gMiA6IHNwZWVkID09PSAyID8gMCA6IDE7XG4gICAgdWkuc2V0U3BlZWQoc3BlZWQpO1xuICAgIHNvdW5kLnBsYXkoJ3VpQ2xpY2snKTtcbiAgfTtcblxuICBjb25zdCBzdGFydEdhbWUgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc291bmQucGxheSgndHJhbUNoaW1lJyk7XG4gICAgdWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdWkuc2V0U2VsZWN0ZWRUb29sKHNlbGVjdGVkVG9vbCk7XG4gICAgdWkudXBkYXRlTWV0cmljcyhzaW0pO1xuICAgIHVpLnNob3dCYW5uZXIoXG4gICAgICAnVGlwOiBQcmVzcyBUIGZvciBUaGVybWFsIElSIHRvIGxvY2F0ZSByZWQtaG90IHBhcmtpbmcgbG90cywgdGhlbiBjb25uZWN0IFRyYW5zaXQgSHVicyEnLFxuICAgICAgJ2luZm8nXG4gICAgKTtcbiAgfTtcblxuICBjb25zdCByZXNldENpdHkgPSAoKTogdm9pZCA9PiB7XG4gICAgc2ltLnJlc2V0KCk7XG4gICAgdGhlcm1hbFZpZXcgPSBmYWxzZTtcbiAgICBzcGVlZCA9IDE7XG4gICAgdWkuc2V0VGhlcm1hbEFjdGl2ZShmYWxzZSk7XG4gICAgdWkuc2V0U3BlZWQoMSk7XG4gICAgdWkudXBkYXRlTWV0cmljcyhzaW0pO1xuICAgIHJlbmRlcmVyLmNlbnRlckNhbWVyYSgpO1xuICAgIHNvdW5kLnBsYXkoJ3VpQ2xpY2snKTtcbiAgICB1aS5zaG93QmFubmVyKCdOZXcgbWV0cm9wb2xpcyBsb2FkZWQgXHUyMDE0IHJlYWR5IHRvIGNvb2wgdGhlIGhlYXQgaXNsYW5kIScsICdpbmZvJyk7XG4gIH07XG5cbiAgY29uc3QgdWkgPSBuZXcgVUlDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0OiBzdGFydEdhbWUsXG4gICAgb25TZWxlY3RUb29sOiBzZWxlY3RUb29sLFxuICAgIG9uVG9nZ2xlVGhlcm1hbDogKCkgPT4gdG9nZ2xlVGhlcm1hbCgpLFxuICAgIG9uQ3ljbGVTcGVlZDogY3ljbGVTcGVlZCxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHVpLnNldE11dGVkKG11dGVkKTtcbiAgICB9LFxuICAgIG9uUmVzZXQ6IHJlc2V0Q2l0eSxcbiAgICBvblN1YnNpZHk6ICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0udXNlRW1lcmdlbmN5U3Vic2lkeSgpO1xuICAgICAgdWkudXBkYXRlTWV0cmljcyhzaW0pO1xuICAgIH0sXG4gICAgb25ab29tSW46ICgpID0+IHtcbiAgICAgIHJlbmRlcmVyLnpvb20gPSBNYXRoLm1pbigxLjg1LCByZW5kZXJlci56b29tICogMS4xOCk7XG4gICAgICBzb3VuZC5wbGF5KCd1aUNsaWNrJyk7XG4gICAgfSxcbiAgICBvblpvb21PdXQ6ICgpID0+IHtcbiAgICAgIHJlbmRlcmVyLnpvb20gPSBNYXRoLm1heCgwLjUsIHJlbmRlcmVyLnpvb20gLyAxLjE4KTtcbiAgICAgIHNvdW5kLnBsYXkoJ3VpQ2xpY2snKTtcbiAgICB9LFxuICAgIG9uQ2VudGVyOiAoKSA9PiB7XG4gICAgICByZW5kZXJlci5jZW50ZXJDYW1lcmEoKTtcbiAgICAgIHNvdW5kLnBsYXkoJ3VpQ2xpY2snKTtcbiAgICB9LFxuICAgIG9uQ29udGludWVFbmRsZXNzOiAoKSA9PiB7XG4gICAgICBzaW0uZW5kbGVzc01vZGUgPSB0cnVlO1xuICAgICAgc291bmQucGxheSgndWlDbGljaycpO1xuICAgIH0sXG4gIH0pO1xuXG4gIHVpLnNldE11dGVkKHNvdW5kLmlzTXV0ZWQoKSk7XG4gIHVpLnNldFNlbGVjdGVkVG9vbChzZWxlY3RlZFRvb2wpO1xuICB1aS5zZXRTcGVlZChzcGVlZCk7XG4gIHVpLnVwZGF0ZU1ldHJpY3Moc2ltKTtcblxuICAvLyBTaW11bGF0aW9uIGV2ZW50IGhvb2tzXG4gIHNpbS5vbignYmFubmVyJywgKG1zZywgdG9uZSkgPT4gdWkuc2hvd0Jhbm5lcihtc2csIHRvbmUpKTtcbiAgc2ltLm9uKCdzZngnLCAoa2luZCkgPT4gc291bmQucGxheShraW5kIGFzIFNmeEtpbmQpKTtcbiAgc2ltLm9uKCdtZXRyaWNzQ2hhbmdlZCcsICgpID0+IHtcbiAgICB1aS51cGRhdGVNZXRyaWNzKHNpbSk7XG4gICAgcmVjb3JkLmJlc3RXYWxrYWJpbGl0eSA9IE1hdGgubWF4KHJlY29yZC5iZXN0V2Fsa2FiaWxpdHksIHNpbS5tZXRyaWNzLndhbGthYmlsaXR5KTtcbiAgICByZWNvcmQubG93ZXN0VGVtcCA9IE1hdGgubWluKHJlY29yZC5sb3dlc3RUZW1wLCBzaW0ubWV0cmljcy5hdmdUZW1wKTtcbiAgfSk7XG4gIHNpbS5vbigndmljdG9yeScsICgpID0+IHtcbiAgICByZWNvcmQudmljdG9yaWVzICs9IDE7XG4gICAgc2F2ZVN0YXRlKCd0aGVybWFsX3RyYW5zaXRfcmVjb3JkcycsIHJlY29yZCkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgICB1aS5zaG93VmljdG9yeShzaW0pO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IHRoZXJtYWxfdHJhbnNpdF9yZWNvcmRzOiByZWNvcmQgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgLy8gUG9pbnRlciAmIFRvdWNoIENvbnRyb2xzIChwYW4gKyB0YXAtdG8tYnVpbGQgKyBwaW5jaC10by16b29tKVxuICBsZXQgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgbGV0IG1vdmVkRGlzdCA9IDA7XG4gIGxldCBsYXN0UHRyWCA9IDA7XG4gIGxldCBsYXN0UHRyWSA9IDA7XG4gIGNvbnN0IGFjdGl2ZVBvaW50ZXJzID0gbmV3IE1hcDxudW1iZXIsIHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4oKTtcbiAgbGV0IHByZXZQaW5jaERpc3QgPSAwO1xuXG4gIGNvbnN0IGFwcGx5VG9vbEF0ID0gKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHRvb2w6IFRvb2xJZCA9IHNlbGVjdGVkVG9vbCk6IEFjdGlvblJlc3VsdCA9PiB7XG4gICAgY29uc3QgcmVzID0gc2ltLmFwcGx5VG9vbChneCwgZ3ksIHRvb2wpO1xuICAgIHNvdW5kLnBsYXkocmVzLnNmeCk7XG4gICAgaWYgKCFyZXMub2spIHtcbiAgICAgIHVpLnNob3dCYW5uZXIocmVzLm1lc3NhZ2UsICdpbmZvJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHVpLnVwZGF0ZU1ldHJpY3Moc2ltKTtcbiAgICAgIGNvbnN0IHQgPSBzaW0uZ2V0VGlsZShneCwgZ3kpO1xuICAgICAgdWkudXBkYXRlSG92ZXJlZFRpbGUodCwgc2VsZWN0ZWRUb29sKTtcbiAgICB9XG4gICAgcmV0dXJuIHJlcztcbiAgfTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICBhY3RpdmVQb2ludGVycy5zZXQoZS5wb2ludGVySWQsIHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfSk7XG5cbiAgICBpZiAoYWN0aXZlUG9pbnRlcnMuc2l6ZSA9PT0gMSkge1xuICAgICAgZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgbW92ZWREaXN0ID0gMDtcbiAgICAgIGxhc3RQdHJYID0gZS5jbGllbnRYO1xuICAgICAgbGFzdFB0clkgPSBlLmNsaWVudFk7XG4gICAgfSBlbHNlIGlmIChhY3RpdmVQb2ludGVycy5zaXplID09PSAyKSB7XG4gICAgICBkcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgY29uc3QgcHRzID0gQXJyYXkuZnJvbShhY3RpdmVQb2ludGVycy52YWx1ZXMoKSk7XG4gICAgICBwcmV2UGluY2hEaXN0ID0gTWF0aC5oeXBvdChwdHNbMF0ueCAtIHB0c1sxXS54LCBwdHNbMF0ueSAtIHB0c1sxXS55KTtcbiAgICB9XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgaWYgKGFjdGl2ZVBvaW50ZXJzLmhhcyhlLnBvaW50ZXJJZCkpIHtcbiAgICAgIGFjdGl2ZVBvaW50ZXJzLnNldChlLnBvaW50ZXJJZCwgeyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9KTtcbiAgICB9XG5cbiAgICBpZiAoYWN0aXZlUG9pbnRlcnMuc2l6ZSA9PT0gMikge1xuICAgICAgY29uc3QgcHRzID0gQXJyYXkuZnJvbShhY3RpdmVQb2ludGVycy52YWx1ZXMoKSk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChwdHNbMF0ueCAtIHB0c1sxXS54LCBwdHNbMF0ueSAtIHB0c1sxXS55KTtcbiAgICAgIGlmIChwcmV2UGluY2hEaXN0ID4gMCkge1xuICAgICAgICByZW5kZXJlci56b29tID0gTWF0aC5tYXgoMC41LCBNYXRoLm1pbigxLjg1LCByZW5kZXJlci56b29tICogKGRpc3QgLyBwcmV2UGluY2hEaXN0KSkpO1xuICAgICAgfVxuICAgICAgcHJldlBpbmNoRGlzdCA9IGRpc3Q7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGRyYWdnaW5nKSB7XG4gICAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIGxhc3RQdHJYO1xuICAgICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSBsYXN0UHRyWTtcbiAgICAgIG1vdmVkRGlzdCArPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICBpZiAobW92ZWREaXN0ID4gNykge1xuICAgICAgICBjYW52YXMuY2xhc3NMaXN0LmFkZCgncGFubmluZycpO1xuICAgICAgICByZW5kZXJlci5jYW1YIC09IGR4IC8gcmVuZGVyZXIuem9vbTtcbiAgICAgICAgcmVuZGVyZXIuY2FtWSAtPSBkeSAvIHJlbmRlcmVyLnpvb207XG4gICAgICB9XG4gICAgICBsYXN0UHRyWCA9IGUuY2xpZW50WDtcbiAgICAgIGxhc3RQdHJZID0gZS5jbGllbnRZO1xuICAgIH1cblxuICAgIGNvbnN0IGhvdmVyZWQgPSByZW5kZXJlci5zY3JlZW5Ub0dyaWQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIHJlbmRlcmVyLmhvdmVyZWRUaWxlID0gaG92ZXJlZDtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHVpLnVwZGF0ZUhvdmVyZWRUaWxlKGhvdmVyZWQgPyBzaW0uZ2V0VGlsZShob3ZlcmVkLngsIGhvdmVyZWQueSkgOiBudWxsLCBzZWxlY3RlZFRvb2wpO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgZmluaXNoUG9pbnRlciA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBjb25zdCB3YXNTaW5nbGVUYXAgPSBkcmFnZ2luZyAmJiBtb3ZlZERpc3QgPD0gNyAmJiBhY3RpdmVQb2ludGVycy5zaXplID09PSAxO1xuICAgIGFjdGl2ZVBvaW50ZXJzLmRlbGV0ZShlLnBvaW50ZXJJZCk7XG4gICAgaWYgKGFjdGl2ZVBvaW50ZXJzLnNpemUgPT09IDApIHtcbiAgICAgIGRyYWdnaW5nID0gZmFsc2U7XG4gICAgICBjYW52YXMuY2xhc3NMaXN0LnJlbW92ZSgncGFubmluZycpO1xuICAgIH1cbiAgICBpZiAod2FzU2luZ2xlVGFwICYmIHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBjZWxsID0gcmVuZGVyZXIuc2NyZWVuVG9HcmlkKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChjZWxsKSB7XG4gICAgICAgIGFwcGx5VG9vbEF0KGNlbGwueCwgY2VsbC55LCBzZWxlY3RlZFRvb2wpO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZmluaXNoUG9pbnRlcik7XG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZmluaXNoUG9pbnRlcik7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3doZWVsJyxcbiAgICAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29uc3QgZmFjdG9yID0gZS5kZWx0YVkgPCAwID8gMS4xMiA6IDEgLyAxLjEyO1xuICAgICAgcmVuZGVyZXIuem9vbSA9IE1hdGgubWF4KDAuNSwgTWF0aC5taW4oMS44NSwgcmVuZGVyZXIuem9vbSAqIGZhY3RvcikpO1xuICAgIH0sXG4gICAgeyBwYXNzaXZlOiBmYWxzZSB9XG4gICk7XG5cbiAgLy8gS2V5Ym9hcmQgY29udHJvbHMgKFdBU0QvQXJyb3dzIHBhbiwgVCB0aGVybWFsLCAxLTcgdG9vbHMsIFNwYWNlIHNwZWVkLCArLy0gem9vbSlcbiAgY29uc3Qga2V5c0hlbGQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiBzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IGsgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgIGtleXNIZWxkLmFkZChrKTtcblxuICAgIGlmIChrID09PSAndCcpIHtcbiAgICAgIHRvZ2dsZVRoZXJtYWwoKTtcbiAgICB9IGVsc2UgaWYgKGsgPT09ICcgJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY3ljbGVTcGVlZCgpO1xuICAgIH0gZWxzZSBpZiAoayA9PT0gJz0nIHx8IGsgPT09ICcrJykge1xuICAgICAgcmVuZGVyZXIuem9vbSA9IE1hdGgubWluKDEuODUsIHJlbmRlcmVyLnpvb20gKiAxLjE1KTtcbiAgICB9IGVsc2UgaWYgKGsgPT09ICctJyB8fCBrID09PSAnXycpIHtcbiAgICAgIHJlbmRlcmVyLnpvb20gPSBNYXRoLm1heCgwLjUsIHJlbmRlcmVyLnpvb20gLyAxLjE1KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbWF0Y2ggPSBUT09MUy5maW5kKCh0KSA9PiB0LmhvdGtleSA9PT0gayk7XG4gICAgICBpZiAobWF0Y2gpIHNlbGVjdFRvb2wobWF0Y2guaWQpO1xuICAgIH1cbiAgfSk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICBrZXlzSGVsZC5kZWxldGUoZS5rZXkudG9Mb3dlckNhc2UoKSk7XG4gIH0pO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgcmVuZGVyZXIucmVzaXplKCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIGNvbnN0IHN5bmNIYW5kbGVTdGF0ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NyZWVuID0gc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gc2ltLm1ldHJpY3Mud2Fsa2FiaWxpdHk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubGl2ZXMgPSBNYXRoLm1heCgwLCA1IC0gc2ltLm1ldHJpY3MuYnJvd25vdXRDb3VudCk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0geyB4OiBNYXRoLnJvdW5kKHJlbmRlcmVyLmNhbVgpLCB5OiBNYXRoLnJvdW5kKHJlbmRlcmVyLmNhbVkpIH07XG4gICAgd2luZG93LmdhbWUuc3RhdGUudGhlcm1hbFZpZXcgPSB0aGVybWFsVmlldztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zZWxlY3RlZFRvb2wgPSBzZWxlY3RlZFRvb2w7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc3BlZWQgPSBzcGVlZDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5oZWF0U3Bpa2VBY3RpdmUgPSBzaW0uaGVhdFNwaWtlQWN0aXZlO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmJvb21BY3RpdmUgPSBzaW0uYm9vbUFjdGl2ZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS52aWN0b3J5QWNoaWV2ZWQgPSBzaW0udmljdG9yeUFjaGlldmVkO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLm1ldHJpY3MgPSB7IC4uLnNpbS5tZXRyaWNzIH07XG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbixcbiAgICAgIHNjb3JlOiBzaW0ubWV0cmljcy53YWxrYWJpbGl0eSxcbiAgICAgIGxpdmVzOiA1LFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgIHRoZXJtYWxWaWV3LFxuICAgICAgc2VsZWN0ZWRUb29sLFxuICAgICAgc3BlZWQsXG4gICAgICBoZWF0U3Bpa2VBY3RpdmU6IGZhbHNlLFxuICAgICAgYm9vbUFjdGl2ZTogZmFsc2UsXG4gICAgICB2aWN0b3J5QWNoaWV2ZWQ6IGZhbHNlLFxuICAgICAgbWV0cmljczogeyAuLi5zaW0ubWV0cmljcyB9LFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcER0ID0gMC4wNTtcbiAgICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICAgIHdoaWxlIChyZW1haW5pbmcgPiAwKSB7XG4gICAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcER0LCByZW1haW5pbmcpO1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICAgIH1cbiAgICAgIHNpbS5yZWNhbGN1bGF0ZU1ldHJpY3MoKTtcbiAgICAgIHVpLnVwZGF0ZU1ldHJpY3Moc2ltKTtcbiAgICAgIHN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzcGVlZCA9IDA7XG4gICAgICB1aS5zZXRTcGVlZCgwKTtcbiAgICAgIHN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc3BlZWQgPSAxO1xuICAgICAgdWkuc2V0U3BlZWQoMSk7XG4gICAgICBzeW5jSGFuZGxlU3RhdGUoKTtcbiAgICB9LFxuICAgIHN0YXJ0OiBzdGFydEdhbWUsXG4gICAgdG9nZ2xlVGhlcm1hbCxcbiAgICBzZWxlY3RUb29sLFxuICAgIGFwcGx5VG9vbEF0LFxuICAgIHRyaWdnZXJIZWF0U3Bpa2UoKSB7XG4gICAgICBzaW0udHJpZ2dlckhlYXRTcGlrZSgpO1xuICAgICAgdWkudXBkYXRlTWV0cmljcyhzaW0pO1xuICAgICAgc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgfSxcbiAgICB1c2VTdWJzaWR5KCkge1xuICAgICAgY29uc3Qgb2sgPSBzaW0udXNlRW1lcmdlbmN5U3Vic2lkeSgpO1xuICAgICAgdWkudXBkYXRlTWV0cmljcyhzaW0pO1xuICAgICAgc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgICByZXR1cm4gb2s7XG4gICAgfSxcbiAgICByZXNldDogcmVzZXRDaXR5LFxuICB9O1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBsZXQgdWlTeW5jQWNjdW0gPSAwO1xuXG4gIGNvbnN0IGZyYW1lID0gKHRzOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCByYXdEdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAodHMgLSBsYXN0VHMpIC8gMTAwMCkpO1xuICAgIGxhc3RUcyA9IHRzO1xuXG4gICAgLy8gU21vb3RoIGtleWJvYXJkIGNhbWVyYSBwYW5cbiAgICBjb25zdCBwYW5TcGVlZCA9IDM4MCAvIHJlbmRlcmVyLnpvb207XG4gICAgaWYgKGtleXNIZWxkLmhhcygndycpIHx8IGtleXNIZWxkLmhhcygnYXJyb3d1cCcpKSByZW5kZXJlci5jYW1ZIC09IHBhblNwZWVkICogcmF3RHQ7XG4gICAgaWYgKGtleXNIZWxkLmhhcygncycpIHx8IGtleXNIZWxkLmhhcygnYXJyb3dkb3duJykpIHJlbmRlcmVyLmNhbVkgKz0gcGFuU3BlZWQgKiByYXdEdDtcbiAgICBpZiAoa2V5c0hlbGQuaGFzKCdhJykgfHwga2V5c0hlbGQuaGFzKCdhcnJvd2xlZnQnKSkgcmVuZGVyZXIuY2FtWCAtPSBwYW5TcGVlZCAqIHJhd0R0O1xuICAgIGlmIChrZXlzSGVsZC5oYXMoJ2QnKSB8fCBrZXlzSGVsZC5oYXMoJ2Fycm93cmlnaHQnKSkgcmVuZGVyZXIuY2FtWCArPSBwYW5TcGVlZCAqIHJhd0R0O1xuXG4gICAgLy8gU3RlcCBzaW11bGF0aW9uIChydW5zIGdlbnRseSBiZWhpbmQgdGl0bGUgc2NyZWVuIHRvbyBmb3IgbGl2ZSBhbmltYXRlZCBjaXR5ISlcbiAgICBjb25zdCBlZmZlY3RpdmVTcGVlZCA9IHNjcmVlbiA9PT0gJ3RpdGxlJyA/IDAuNDUgOiBzcGVlZDtcbiAgICBpZiAoZWZmZWN0aXZlU3BlZWQgPiAwKSB7XG4gICAgICBzaW0uc3RlcChyYXdEdCAqIGVmZmVjdGl2ZVNwZWVkKTtcbiAgICB9XG5cbiAgICByZW5kZXJlci5yZW5kZXIoc2ltLCB0aGVybWFsVmlldywgcmF3RHQpO1xuXG4gICAgdWlTeW5jQWNjdW0gKz0gcmF3RHQ7XG4gICAgaWYgKHVpU3luY0FjY3VtID49IDAuMjUpIHtcbiAgICAgIHVpU3luY0FjY3VtID0gMDtcbiAgICAgIHVpLnVwZGF0ZU1ldHJpY3Moc2ltKTtcbiAgICAgIHN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH1cblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gIH07XG5cbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbn1cblxuYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUNuUkEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7QUFvQkEsV0FBUyw2QkFDUCxNQUNBLFNBQ007QUFDTixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZix3QkFBa0IsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNyQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxpQkFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxJQUErQixHQUFHO0FBQ3BFLFlBQUksTUFBTSxPQUFXLG1CQUFrQixHQUFHLENBQUM7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsc0JBQ2IsTUFDQSxTQUNlO0FBQ2YsUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2YsWUFBTSxVQUFVLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDbkMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsSUFBK0IsRUFDM0MsT0FBTyxDQUFDLENBQUMsRUFBRSxDQUFDLE1BQU0sTUFBTSxNQUFTLEVBQ2pDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBT08sV0FBUyxpQkFDZCxVQUNBLFVBQTJCLENBQUMsR0FDaEI7QUFDWixVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxjQUFjLENBQUMsaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ3pELGFBQU8sUUFBUSxXQUFXLE9BQU8sV0FBVztBQUMxQyxjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsZ0JBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUN6QyxpQkFBTztBQUFBLFFBQ1Q7QUFJQSxxQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGVBQU87QUFBQSxNQUNULEdBQUcsT0FBTztBQUFBLElBQ1o7QUFFQSxRQUFJLFdBQVc7QUFDZixVQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxVQUFJLFNBQVU7QUFDZCxVQUFJO0FBQ0YsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLGNBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLE1BQzNDLFNBQVMsT0FBTztBQUNkLGdCQUFRLE1BQU0sd0JBQXdCLEtBQUs7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxlQUFlLEVBQUMsUUFBUSxNQUFNLE9BQU07QUFDMUMsVUFBTSxNQUFPLFdBQXFDO0FBQ2xELFVBQU0sTUFBTyxXQUFpQztBQUM5QyxTQUFLO0FBQUEsTUFDSDtBQUFBLE1BQ0EsTUFBTTtBQUNKLFlBQUksS0FBSyxvQkFBb0IsU0FBVSxNQUFLLElBQUksa0JBQWtCO0FBQUEsTUFDcEU7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUNBLFNBQUssaUJBQWlCLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFlBQVk7QUFFMUUsVUFBTSxjQUFjLFFBQVEsY0FBYztBQUMxQyxRQUFJLFFBQStDO0FBQ25ELFFBQUksT0FBTyxTQUFTLFdBQVcsS0FBSyxjQUFjLEdBQUc7QUFDbkQsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFNLFdBQVc7QUFDNUMsY0FBUSxZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxTQUFTO0FBQUEsSUFDM0Q7QUFFQSxXQUFPLE1BQU07QUFDWCxpQkFBVztBQUNYLFlBQU0sTUFBTTtBQUNaLFVBQUksVUFBVSxLQUFNLGVBQWMsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjs7O0FDdk1BLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ3phTyxNQUFNLGNBQU4sTUFBa0I7QUFBQSxJQUNmO0FBQUEsSUFDQSxZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUEsSUFDYixjQUFzQyxDQUFDO0FBQUEsSUFFL0MsY0FBYztBQUNaLFdBQUssTUFBTSxZQUFZO0FBQUEsUUFDckIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixXQUFLLElBQUksT0FBTztBQUNoQixVQUFJLENBQUMsS0FBSyxXQUFXO0FBQ25CLGFBQUssWUFBWTtBQUNqQixhQUFLLElBQ0YsS0FBSyxFQUFFLEtBQUssNkJBQTZCLENBQUMsRUFDMUMsS0FBSyxDQUFDLEVBQUUsT0FBTyxNQUFNO0FBQ3BCLGNBQUksT0FBTyxTQUFTLEtBQUssS0FBSyxDQUFDLEtBQUssWUFBWTtBQUM5QyxpQkFBSyxhQUFhO0FBQ2xCLGlCQUFLLElBQUksUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLFVBQ25FO0FBQUEsUUFDRixDQUFDLEVBQ0EsTUFBTSxNQUFNO0FBQUEsUUFFYixDQUFDO0FBQUEsTUFDTCxXQUFXLENBQUMsS0FBSyxZQUFZO0FBQzNCLGFBQUssYUFBYTtBQUNsQixhQUFLLElBQUksUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ25FO0FBQUEsSUFDRjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxJQUFJLFdBQVc7QUFDcEIsYUFBTyxLQUFLLElBQUksUUFBUTtBQUFBLElBQzFCO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssSUFBSSxRQUFRO0FBQUEsSUFDMUI7QUFBQSxJQUVPLEtBQUssTUFBcUI7QUFDL0IsVUFBSSxLQUFLLElBQUksUUFBUSxFQUFHO0FBQ3hCLFlBQU0sTUFBTSxLQUFLLElBQUk7QUFDckIsWUFBTSxNQUFNLEtBQUssSUFBSTtBQUNyQixVQUFJLENBQUMsT0FBTyxDQUFDLE9BQU8sSUFBSSxVQUFVLFVBQVc7QUFFN0MsWUFBTSxRQUFRLFlBQVksSUFBSTtBQUM5QixVQUFJLFNBQVMsS0FBSyxZQUFZLElBQUksS0FBSyxLQUFLLEdBQUk7QUFDaEQsV0FBSyxZQUFZLElBQUksSUFBSTtBQUV6QixZQUFNLElBQUksSUFBSTtBQUNkLGNBQVEsTUFBTTtBQUFBLFFBQ1osS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxLQUFLLEtBQUssR0FBRyxPQUFPLElBQUk7QUFDeEQ7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLEtBQUssS0FBSyxLQUFLLFlBQVksS0FBSyxLQUFLLEdBQUcsTUFBTSxJQUFJO0FBQ3ZELGVBQUssS0FBSyxLQUFLLEtBQUssUUFBUSxLQUFLLEtBQUssSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUMxRDtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLE1BQU0sR0FBRyxNQUFNLElBQUk7QUFDdEQsZUFBSyxLQUFLLEtBQUssS0FBSyxZQUFZLEtBQUssS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFJO0FBQy9EO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxLQUFLLEtBQUssS0FBSyxRQUFRLEtBQUssUUFBUSxHQUFHLE1BQU0sSUFBSTtBQUN0RCxlQUFLLEtBQUssS0FBSyxLQUFLLFFBQVEsUUFBUSxRQUFRLElBQUksTUFBTSxNQUFNLElBQUk7QUFDaEU7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLEtBQUssS0FBSyxLQUFLLFFBQVEsS0FBSyxNQUFNLEdBQUcsTUFBTSxJQUFJO0FBQ3BELGVBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxNQUFNLE1BQU0sSUFBSSxNQUFNLE1BQU0sR0FBRztBQUMvRDtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxLQUFLLElBQUksR0FBRyxNQUFNLEdBQUc7QUFDckQsZUFBSyxXQUFXLEtBQUssS0FBSyxHQUFHLE1BQU0sTUFBTSxHQUFHO0FBQzVDO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxLQUFLLEtBQUssS0FBSyxZQUFZLEtBQUssS0FBSyxHQUFHLE1BQU0sSUFBSTtBQUN2RCxlQUFLLEtBQUssS0FBSyxLQUFLLFlBQVksS0FBSyxLQUFLLElBQUksTUFBTSxNQUFNLEdBQUc7QUFDN0Q7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLEtBQUssS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLEdBQUcsTUFBTSxJQUFJO0FBQ25ELGVBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxLQUFLLE1BQU0sSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUMvRDtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssUUFBUSxLQUFLLEtBQUssR0FBRyxNQUFNLElBQUk7QUFDbkQ7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLEtBQUssS0FBSyxLQUFLLFFBQVEsS0FBSyxLQUFLLEdBQUcsTUFBTSxJQUFJO0FBQ25ELGVBQUssS0FBSyxLQUFLLEtBQUssUUFBUSxRQUFRLFFBQVEsSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUNoRTtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxLQUFLLEtBQUssR0FBRyxNQUFNLElBQUk7QUFDdkQsZUFBSyxLQUFLLEtBQUssS0FBSyxZQUFZLEtBQUssS0FBSyxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQzlEO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxLQUFLLEtBQUssS0FBSyxZQUFZLEtBQUssSUFBSSxHQUFHLE1BQU0sSUFBSTtBQUN0RDtBQUFBLFFBQ0YsS0FBSztBQUNILFdBQUMsUUFBUSxRQUFRLFFBQVEsTUFBTSxFQUFFLFFBQVEsQ0FBQyxNQUFNLE1BQU07QUFDcEQsaUJBQUssS0FBSyxLQUFLLEtBQUssWUFBWSxNQUFNLE1BQU0sSUFBSSxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQUEsVUFDdEUsQ0FBQztBQUNEO0FBQUEsUUFDRixLQUFLO0FBQ0gsV0FBQyxRQUFRLFFBQVEsUUFBUSxRQUFRLE1BQU0sRUFBRSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQzVELGlCQUFLLEtBQUssS0FBSyxLQUFLLFlBQVksTUFBTSxNQUFNLElBQUksSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUFBLFVBQ3RFLENBQUM7QUFDRDtBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLEtBQUssR0FBRyxNQUFNLElBQUk7QUFDckQ7QUFBQSxNQUNKO0FBQUEsSUFDRjtBQUFBLElBRVEsS0FDTixLQUNBLE1BQ0EsTUFDQSxJQUNBLElBQ0EsT0FDQSxLQUNBLE1BQ007QUFDTixZQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixVQUFJLE9BQU87QUFDWCxVQUFJLFVBQVUsZUFBZSxJQUFJLEtBQUs7QUFDdEMsVUFBSSxPQUFPLElBQUk7QUFDYixZQUFJLFVBQVUsNkJBQTZCLEtBQUssSUFBSSxJQUFJLEVBQUUsR0FBRyxRQUFRLEdBQUc7QUFBQSxNQUMxRTtBQUNBLFdBQUssS0FBSyxlQUFlLE1BQVEsS0FBSztBQUN0QyxXQUFLLEtBQUssd0JBQXdCLE1BQU0sUUFBUSxLQUFLLElBQUksT0FBTyxNQUFNLEdBQUcsQ0FBQztBQUMxRSxXQUFLLEtBQUssNkJBQTZCLE1BQVEsUUFBUSxHQUFHO0FBQzFELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxJQUFJO0FBQ2pCLFVBQUksTUFBTSxLQUFLO0FBQ2YsVUFBSSxLQUFLLFFBQVEsTUFBTSxJQUFJO0FBQUEsSUFDN0I7QUFBQSxJQUVRLFdBQ04sS0FDQSxNQUNBLE9BQ0EsS0FDQSxNQUNBLFFBQ007QUFDTixZQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLElBQUksYUFBYSxHQUFHLENBQUM7QUFDeEQsWUFBTSxNQUFNLElBQUksYUFBYSxHQUFHLEtBQUssSUFBSSxVQUFVO0FBQ25ELFlBQU0sT0FBTyxJQUFJLGVBQWUsQ0FBQztBQUNqQyxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSztBQUM1QixhQUFLLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQUEsTUFDL0M7QUFDQSxZQUFNLE1BQU0sSUFBSSxtQkFBbUI7QUFDbkMsVUFBSSxTQUFTO0FBQ2IsWUFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGFBQU8sT0FBTztBQUNkLGFBQU8sVUFBVSxlQUFlLFFBQVEsS0FBSztBQUM3QyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFdBQUssS0FBSyxlQUFlLE1BQU0sS0FBSztBQUNwQyxXQUFLLEtBQUssNkJBQTZCLE1BQVEsUUFBUSxHQUFHO0FBQzFELFVBQUksUUFBUSxNQUFNO0FBQ2xCLGFBQU8sUUFBUSxJQUFJO0FBQ25CLFdBQUssUUFBUSxJQUFJO0FBQ2pCLFVBQUksTUFBTSxLQUFLO0FBQUEsSUFDakI7QUFBQSxFQUNGOzs7QUM1TE8sTUFBTSxZQUFZO0FBQ2xCLE1BQU0sU0FBUztBQUNmLE1BQU0sU0FBUztBQUVmLE1BQU0sa0JBQWtCO0FBRXhCLE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0sWUFBWTtBQUNsQixNQUFNLGlCQUFpQjtBQUV2QixNQUFNLG9CQUFvQjtBQUMxQixNQUFNLG1CQUFtQjtBQUN6QixNQUFNLHNCQUFzQjtBQUM1QixNQUFNLHNCQUFzQjtBQUM1QixNQUFNLHFCQUFxQjtBQUMzQixNQUFNLG1CQUFtQjtBQUV6QixNQUFNLGVBQWU7QUFDckIsTUFBTSxtQkFBbUI7QUFDekIsTUFBTSxnQkFBZ0I7QUFHdEIsTUFBTSxtQkFBNkM7QUFBQSxJQUN4RCxRQUFRO0FBQUEsSUFDUixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUEsSUFDYixXQUFXO0FBQUEsSUFDWCxNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsRUFDWDtBQUVPLE1BQU0sY0FBd0M7QUFBQSxJQUNuRCxRQUFRO0FBQUEsSUFDUixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUEsSUFDYixXQUFXO0FBQUEsSUFDWCxNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsRUFDWDtBQUVPLE1BQU0sUUFBc0I7QUFBQSxJQUNqQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLElBQ1Y7QUFBQSxFQUNGO0FBRU8sTUFBTSxXQUF1QyxPQUFPO0FBQUEsSUFDekQsTUFBTSxJQUFJLENBQUMsTUFBTSxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUM7QUFBQSxFQUM1QjtBQUdPLFdBQVMsaUJBQWlCLE1BQXdDO0FBRXZFLFVBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksSUFBSSxPQUFPLE1BQU0sRUFBRSxDQUFDO0FBSW5ELFVBQU0sUUFBNEM7QUFBQSxNQUNoRCxDQUFDLEdBQUssSUFBSSxJQUFJLEdBQUc7QUFBQSxNQUNqQixDQUFDLE1BQU0sSUFBSSxLQUFLLEdBQUc7QUFBQSxNQUNuQixDQUFDLEtBQU0sS0FBSyxLQUFLLEVBQUU7QUFBQSxNQUNuQixDQUFDLE1BQU0sS0FBSyxLQUFLLEVBQUU7QUFBQSxNQUNuQixDQUFDLE1BQU0sS0FBSyxJQUFJLEVBQUU7QUFBQSxNQUNsQixDQUFDLEdBQUssS0FBSyxJQUFJLEdBQUc7QUFBQSxJQUNwQjtBQUNBLGFBQVMsSUFBSSxHQUFHLElBQUksTUFBTSxTQUFTLEdBQUcsS0FBSztBQUN6QyxZQUFNLElBQUksTUFBTSxDQUFDO0FBQ2pCLFlBQU0sSUFBSSxNQUFNLElBQUksQ0FBQztBQUNyQixVQUFJLEtBQUssRUFBRSxDQUFDLEtBQUssS0FBSyxFQUFFLENBQUMsR0FBRztBQUMxQixjQUFNLEtBQUssSUFBSSxFQUFFLENBQUMsTUFBTSxFQUFFLENBQUMsSUFBSSxFQUFFLENBQUM7QUFDbEMsZUFBTztBQUFBLFVBQ0wsS0FBSyxNQUFNLEVBQUUsQ0FBQyxLQUFLLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxLQUFLLENBQUM7QUFBQSxVQUNuQyxLQUFLLE1BQU0sRUFBRSxDQUFDLEtBQUssRUFBRSxDQUFDLElBQUksRUFBRSxDQUFDLEtBQUssQ0FBQztBQUFBLFVBQ25DLEtBQUssTUFBTSxFQUFFLENBQUMsS0FBSyxFQUFFLENBQUMsSUFBSSxFQUFFLENBQUMsS0FBSyxDQUFDO0FBQUEsUUFDckM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFdBQU8sQ0FBQyxLQUFLLElBQUksR0FBRztBQUFBLEVBQ3RCOzs7QUM5SU8sTUFBTSxvQkFBTixNQUF3QjtBQUFBLElBQ3JCO0FBQUEsSUFDQTtBQUFBLElBQ0QsUUFBUTtBQUFBLElBQ1IsU0FBUztBQUFBLElBQ1QsTUFBTTtBQUFBO0FBQUEsSUFHTixPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUE7QUFBQSxJQUdQLGVBQWU7QUFBQSxJQUNmLGNBQWdDO0FBQUEsSUFDaEMsZUFBdUI7QUFBQSxJQUU5QixZQUFZLFFBQTJCO0FBQ3JDLFdBQUssU0FBUztBQUNkLFlBQU0sTUFBTSxPQUFPLFdBQVcsSUFBSTtBQUNsQyxVQUFJLENBQUMsSUFBSyxPQUFNLElBQUksTUFBTSxxQ0FBcUM7QUFDL0QsV0FBSyxNQUFNO0FBQ1gsV0FBSyxPQUFPO0FBQ1osV0FBSyxhQUFhO0FBQUEsSUFDcEI7QUFBQSxJQUVPLFNBQWU7QUFDcEIsV0FBSyxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFDbkQsV0FBSyxRQUFRLE9BQU87QUFDcEIsV0FBSyxTQUFTLE9BQU87QUFDckIsV0FBSyxPQUFPLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUssUUFBUSxLQUFLLEdBQUcsQ0FBQztBQUNqRSxXQUFLLE9BQU8sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSyxTQUFTLEtBQUssR0FBRyxDQUFDO0FBQ25FLFdBQUssT0FBTyxNQUFNLFFBQVEsR0FBRyxLQUFLLEtBQUs7QUFDdkMsV0FBSyxPQUFPLE1BQU0sU0FBUyxHQUFHLEtBQUssTUFBTTtBQUFBLElBQzNDO0FBQUEsSUFFTyxlQUFxQjtBQUUxQixZQUFNLFlBQVksS0FBSyxhQUFhLFlBQVksS0FBSyxJQUFJLFlBQVksS0FBSyxDQUFDO0FBQzNFLFdBQUssT0FBTyxVQUFVO0FBQ3RCLFdBQUssT0FBTyxVQUFVLElBQUk7QUFHMUIsWUFBTSxjQUFjLFlBQVksU0FBUztBQUN6QyxZQUFNLGNBQWMsWUFBWSxTQUFTO0FBQ3pDLFlBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxRQUFRLGFBQWEsS0FBSyxTQUFTLFdBQVc7QUFDNUUsV0FBSyxPQUFPLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQUEsSUFDM0Q7QUFBQSxJQUVPLFlBQVksSUFBWSxJQUFzQztBQUNuRSxhQUFPO0FBQUEsUUFDTCxJQUFJLEtBQUssT0FBTyxTQUFTO0FBQUEsUUFDekIsSUFBSSxLQUFLLE9BQU8sU0FBUztBQUFBLE1BQzNCO0FBQUEsSUFDRjtBQUFBLElBRU8sY0FBYyxJQUFZLElBQXNDO0FBQ3JFLGFBQU87QUFBQSxRQUNMLElBQUksS0FBSyxLQUFLLFFBQVEsS0FBSyxPQUFPLEtBQUssUUFBUTtBQUFBLFFBQy9DLElBQUksS0FBSyxLQUFLLFFBQVEsS0FBSyxPQUFPLEtBQUssU0FBUztBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUFBLElBRU8sYUFBYSxJQUFZLElBQThCO0FBQzVELFlBQU0sTUFBTSxLQUFLLEtBQUssUUFBUSxPQUFPLEtBQUssT0FBTyxLQUFLO0FBQ3RELFlBQU0sTUFBTSxLQUFLLEtBQUssU0FBUyxPQUFPLEtBQUssT0FBTyxLQUFLO0FBQ3ZELFlBQU0sUUFBUSxTQUFTO0FBQ3ZCLFlBQU0sUUFBUSxTQUFTO0FBQ3ZCLFlBQU0sS0FBSyxLQUFLLE9BQU8sS0FBSyxRQUFRLEtBQUssU0FBUyxHQUFHO0FBQ3JELFlBQU0sS0FBSyxLQUFLLE9BQU8sS0FBSyxRQUFRLEtBQUssU0FBUyxHQUFHO0FBQ3JELFVBQUksTUFBTSxLQUFLLE1BQU0sS0FBSyxLQUFLLGFBQWEsS0FBSyxXQUFXO0FBQzFELGVBQU8sRUFBRSxHQUFHLElBQUksR0FBRyxHQUFHO0FBQUEsTUFDeEI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sT0FBTyxLQUFxQixlQUF3QixJQUFrQjtBQUMzRSxZQUFNLFNBQVMsZ0JBQWdCLElBQUk7QUFDbkMsV0FBSyxpQkFBaUIsU0FBUyxLQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFDeEUsVUFBSSxLQUFLLElBQUksS0FBSyxlQUFlLE1BQU0sSUFBSSxLQUFPLE1BQUssZUFBZTtBQUV0RSxZQUFNLE1BQU0sS0FBSztBQUNqQixVQUFJLEtBQUs7QUFDVCxVQUFJLE1BQU0sS0FBSyxLQUFLLEtBQUssR0FBRztBQUc1QixXQUFLLGFBQWEsS0FBSyxHQUFHO0FBRzFCLFVBQUksS0FBSztBQUNULFVBQUksVUFBVSxLQUFLLFFBQVEsS0FBSyxLQUFLLFNBQVMsR0FBRztBQUNqRCxVQUFJLE1BQU0sS0FBSyxNQUFNLEtBQUssSUFBSTtBQUM5QixVQUFJLFVBQVUsQ0FBQyxLQUFLLE1BQU0sQ0FBQyxLQUFLLElBQUk7QUFHcEMsV0FBSyxhQUFhLEdBQUc7QUFHckIsZUFBUyxNQUFNLEdBQUcsUUFBUSxZQUFZLEtBQUssR0FBRyxPQUFPO0FBQ25ELGlCQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxnQkFBTSxJQUFJLE1BQU07QUFDaEIsY0FBSSxJQUFJLEtBQUssS0FBSyxVQUFXO0FBQzdCLGdCQUFNLE9BQU8sSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQzFCLGVBQUssU0FBUyxLQUFLLEtBQUssSUFBSTtBQUFBLFFBQzlCO0FBQUEsTUFDRjtBQUdBLFdBQUssU0FBUyxLQUFLLEdBQUc7QUFHdEIsV0FBSyxVQUFVLEtBQUssR0FBRztBQUd2QixVQUFJLEtBQUssZUFBZSxNQUFNO0FBQzVCLGFBQUssbUJBQW1CLEtBQUssS0FBSyxLQUFLLFlBQVk7QUFBQSxNQUNyRDtBQUdBLFVBQUksS0FBSyxhQUFhO0FBQ3BCLGNBQU0sS0FBSyxJQUFJLFFBQVEsS0FBSyxZQUFZLEdBQUcsS0FBSyxZQUFZLENBQUM7QUFDN0QsWUFBSSxJQUFJO0FBQ04sZUFBSyxtQkFBbUIsS0FBSyxFQUFFO0FBQUEsUUFDakM7QUFBQSxNQUNGO0FBR0EsV0FBSyxjQUFjLEtBQUssR0FBRztBQUMzQixXQUFLLGtCQUFrQixLQUFLLEdBQUc7QUFFL0IsVUFBSSxRQUFRO0FBR1osVUFBSSxJQUFJLGlCQUFpQjtBQUN2QixjQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLFVBQVUsR0FBRztBQUN0RCxjQUFNLE9BQU8sSUFBSTtBQUFBLFVBQ2YsS0FBSyxRQUFRO0FBQUEsVUFDYixLQUFLLFNBQVM7QUFBQSxVQUNkLEtBQUssSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNLElBQUk7QUFBQSxVQUNwQyxLQUFLLFFBQVE7QUFBQSxVQUNiLEtBQUssU0FBUztBQUFBLFVBQ2QsS0FBSyxJQUFJLEtBQUssT0FBTyxLQUFLLE1BQU0sSUFBSTtBQUFBLFFBQ3RDO0FBQ0EsYUFBSyxhQUFhLEdBQUcsdUJBQXVCO0FBQzVDLGFBQUssYUFBYSxHQUFHLHFCQUFxQixLQUFLLEdBQUc7QUFDbEQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksU0FBUyxHQUFHLEdBQUcsS0FBSyxPQUFPLEtBQUssTUFBTTtBQUFBLE1BQzVDO0FBRUEsVUFBSSxLQUFLLGVBQWUsTUFBTTtBQUU1QixZQUFJLGNBQWMsc0JBQXNCLE9BQU8sS0FBSyxZQUFZO0FBQ2hFLFlBQUksWUFBWTtBQUNoQixjQUFNLElBQUk7QUFDVixjQUFNLElBQUk7QUFFVixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxJQUFJLENBQUM7QUFBRyxZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQUcsWUFBSSxPQUFPLElBQUksR0FBRyxDQUFDO0FBQzNELFlBQUksT0FBTyxLQUFLLFFBQVEsSUFBSSxHQUFHLENBQUM7QUFBRyxZQUFJLE9BQU8sS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUFHLFlBQUksT0FBTyxLQUFLLFFBQVEsR0FBRyxJQUFJLENBQUM7QUFDbEcsWUFBSSxPQUFPLEdBQUcsS0FBSyxTQUFTLElBQUksQ0FBQztBQUFHLFlBQUksT0FBTyxHQUFHLEtBQUssU0FBUyxDQUFDO0FBQUcsWUFBSSxPQUFPLElBQUksR0FBRyxLQUFLLFNBQVMsQ0FBQztBQUNyRyxZQUFJLE9BQU8sS0FBSyxRQUFRLElBQUksR0FBRyxLQUFLLFNBQVMsQ0FBQztBQUFHLFlBQUksT0FBTyxLQUFLLFFBQVEsR0FBRyxLQUFLLFNBQVMsQ0FBQztBQUFHLFlBQUksT0FBTyxLQUFLLFFBQVEsR0FBRyxLQUFLLFNBQVMsSUFBSSxDQUFDO0FBQzVJLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFFQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxhQUFhLEtBQStCLEtBQTJCO0FBQzdFLFlBQU0sT0FBTyxJQUFJLHFCQUFxQixHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU07QUFDMUQsVUFBSSxLQUFLLGVBQWUsS0FBSztBQUMzQixhQUFLLGFBQWEsR0FBRyxTQUFTO0FBQzlCLGFBQUssYUFBYSxHQUFHLFNBQVM7QUFBQSxNQUNoQyxXQUFXLElBQUksaUJBQWlCO0FBQzlCLGFBQUssYUFBYSxHQUFHLFNBQVM7QUFDOUIsYUFBSyxhQUFhLEdBQUcsU0FBUztBQUFBLE1BQ2hDLE9BQU87QUFDTCxhQUFLLGFBQWEsR0FBRyxTQUFTO0FBQzlCLGFBQUssYUFBYSxHQUFHLFNBQVM7QUFBQSxNQUNoQztBQUNBLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsR0FBRyxHQUFHLEtBQUssT0FBTyxLQUFLLE1BQU07QUFHMUMsVUFBSSxZQUNGLEtBQUssZUFBZSxNQUNoQiw2QkFDQTtBQUNOLFlBQU0sT0FBTztBQUNiLGVBQVMsSUFBSSxJQUFJLElBQUksS0FBSyxRQUFRLEtBQUssTUFBTTtBQUMzQyxpQkFBUyxJQUFJLElBQUksSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNO0FBQzFDLGNBQUksU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsYUFBYSxLQUFxQztBQUN4RCxZQUFNLE1BQU0sS0FBSyxZQUFZLEdBQUcsQ0FBQztBQUNqQyxZQUFNLFFBQVEsS0FBSyxZQUFZLFdBQVcsQ0FBQztBQUMzQyxZQUFNLFNBQVMsS0FBSyxZQUFZLFdBQVcsU0FBUztBQUNwRCxZQUFNLE9BQU8sS0FBSyxZQUFZLEdBQUcsU0FBUztBQUMxQyxZQUFNLFFBQVE7QUFHZCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxHQUFHLEtBQUssQ0FBQztBQUN6QixVQUFJLE9BQU8sT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUM3QixVQUFJLE9BQU8sT0FBTyxHQUFHLE9BQU8sSUFBSSxLQUFLO0FBQ3JDLFVBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxJQUFJLEtBQUs7QUFDakMsVUFBSSxVQUFVO0FBQ2QsVUFBSSxZQUFZO0FBQ2hCLFVBQUksS0FBSztBQUdULFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxPQUFPLEdBQUcsT0FBTyxDQUFDO0FBQzdCLFVBQUksT0FBTyxNQUFNLEdBQUcsTUFBTSxDQUFDO0FBQzNCLFVBQUksT0FBTyxNQUFNLEdBQUcsTUFBTSxJQUFJLEtBQUs7QUFDbkMsVUFBSSxPQUFPLE9BQU8sR0FBRyxPQUFPLElBQUksS0FBSztBQUNyQyxVQUFJLFVBQVU7QUFDZCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBR1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLElBQUksR0FBRyxJQUFJLENBQUM7QUFDdkIsVUFBSSxPQUFPLE1BQU0sR0FBRyxNQUFNLENBQUM7QUFDM0IsVUFBSSxPQUFPLE9BQU8sR0FBRyxPQUFPLENBQUM7QUFDN0IsVUFBSSxPQUFPLEtBQUssR0FBRyxLQUFLLENBQUM7QUFDekIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsSUFFUSxTQUFTLEtBQStCLEtBQXFCLE1BQWtCO0FBQ3JGLFlBQU0sSUFBSSxLQUFLLFlBQVksS0FBSyxHQUFHLEtBQUssQ0FBQztBQUN6QyxZQUFNLEtBQUssU0FBUztBQUNwQixZQUFNLEtBQUssU0FBUztBQUdwQixVQUFJLGFBQWE7QUFDakIsVUFBSSxLQUFLLFNBQVMsT0FBUSxjQUFhO0FBQUEsZUFDOUIsS0FBSyxTQUFTLFVBQVcsY0FBYTtBQUFBLGVBQ3RDLEtBQUssU0FBUyxPQUFRLGNBQWE7QUFBQSxlQUNuQyxLQUFLLFNBQVMsYUFBYyxjQUFhO0FBQUEsZUFDekMsS0FBSyxTQUFTLGNBQWUsY0FBYTtBQUFBLGVBQzFDLEtBQUssU0FBUyxZQUFhLGNBQWE7QUFBQSxlQUN4QyxLQUFLLFNBQVMsT0FBUSxjQUFhLEtBQUssV0FBVyxZQUFZO0FBQUEsZUFDL0QsS0FBSyxTQUFTLFVBQVcsY0FBYTtBQUcvQyxXQUFLLFlBQVksS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUksSUFBSSxZQUFZLHdCQUF3QjtBQUc1RSxZQUFNLFdBQVcsS0FBSyxZQUFZLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxZQUFZLEtBQUssRUFBRSxJQUFJLE9BQU87QUFDdEYsVUFBSSxLQUFLO0FBQ1QsVUFBSSxhQUFhLEdBQUc7QUFDbEIsWUFBSSxVQUFVLEVBQUUsR0FBRyxFQUFFLElBQUksRUFBRTtBQUMzQixZQUFJLE1BQU0sR0FBRyxRQUFRO0FBQ3JCLFlBQUksVUFBVSxDQUFDLEVBQUUsR0FBRyxFQUFFLEVBQUUsSUFBSSxHQUFHO0FBQUEsTUFDakM7QUFFQSxjQUFRLEtBQUssTUFBTTtBQUFBLFFBQ2pCLEtBQUs7QUFDSCxlQUFLLGtCQUFrQixLQUFLLEVBQUUsR0FBRyxFQUFFLEdBQUcsSUFBSTtBQUMxQztBQUFBLFFBQ0YsS0FBSztBQUNILGVBQUssZ0JBQWdCLEtBQUssS0FBSyxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDN0M7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLGVBQWUsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDdkM7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLFNBQVMsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDakM7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLGVBQWUsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLE1BQU0sSUFBSSxVQUFVO0FBQ3ZEO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxnQkFBZ0IsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDeEM7QUFBQSxRQUNGLEtBQUs7QUFDSCxlQUFLLGFBQWEsS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLE1BQU0sSUFBSSxVQUFVO0FBQ3JEO0FBQUEsUUFDRixLQUFLO0FBQ0gsY0FBSSxLQUFLLFVBQVU7QUFDakIsaUJBQUssZ0JBQWdCLEtBQUssS0FBSyxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxVQUMvQztBQUNBLGVBQUssY0FBYyxLQUFLLEtBQUssTUFBTSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQzNDO0FBQUEsUUFDRixLQUFLO0FBQ0gsZUFBSyxjQUFjLEtBQUssS0FBSyxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDM0MsZUFBSyxZQUFZLEtBQUssRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJO0FBQ3BDO0FBQUEsTUFDSjtBQUVBLFVBQUksUUFBUTtBQUdaLFVBQUksS0FBSyxVQUFVO0FBQ2pCLGNBQU0sUUFBUSxPQUFPLE9BQU8sS0FBSyxJQUFJLElBQUksVUFBVSxJQUFJLEtBQUssQ0FBQztBQUM3RCxhQUFLLGdCQUFnQixLQUFLLEVBQUUsR0FBRyxFQUFFLElBQUksSUFBSSxVQUFLLHNCQUFzQixLQUFLLEtBQUssU0FBUztBQUFBLE1BQ3pGLFdBQVcsS0FBSyxVQUFVO0FBQ3hCLGNBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxJQUFJLElBQUksVUFBVSxJQUFJLEtBQUssQ0FBQztBQUMzRCxhQUFLLGdCQUFnQixLQUFLLEVBQUUsR0FBRyxFQUFFLElBQUksSUFBSSxhQUFNLHNCQUFzQixLQUFLLEtBQUssU0FBUztBQUFBLE1BQzFGO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFDTixLQUNBLEdBQ0EsR0FDQSxJQUNBLElBQ0EsTUFDQSxRQUNNO0FBQ04sVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFVBQUksT0FBTyxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ3pCLFVBQUksT0FBTyxHQUFHLElBQUksS0FBSyxDQUFDO0FBQ3hCLFVBQUksT0FBTyxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ3pCLFVBQUksVUFBVTtBQUNkLFVBQUksWUFBWTtBQUNoQixVQUFJLEtBQUs7QUFDVCxVQUFJLFFBQVE7QUFDVixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFBQSxJQUNGO0FBQUEsSUFFUSxXQUNOLEtBQ0EsSUFDQSxJQUNBLElBQ0EsSUFDQSxRQUNBLFVBQ0EsV0FDQSxZQUNBLGNBQWMsMEJBQ1I7QUFFTixZQUFNLE9BQU8sS0FBSztBQUdsQixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxJQUFJLElBQUk7QUFDeEIsVUFBSSxPQUFPLElBQUksT0FBTyxFQUFFO0FBQ3hCLFVBQUksT0FBTyxJQUFJLEtBQUssRUFBRTtBQUN0QixVQUFJLE9BQU8sS0FBSyxJQUFJLEVBQUU7QUFDdEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxZQUFZO0FBQ2hCLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPO0FBR1gsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLEtBQUssSUFBSSxJQUFJO0FBQ3hCLFVBQUksT0FBTyxJQUFJLE9BQU8sRUFBRTtBQUN4QixVQUFJLE9BQU8sSUFBSSxLQUFLLEVBQUU7QUFDdEIsVUFBSSxPQUFPLEtBQUssSUFBSSxFQUFFO0FBQ3RCLFVBQUksVUFBVTtBQUNkLFVBQUksWUFBWTtBQUNoQixVQUFJLEtBQUs7QUFDVCxVQUFJLE9BQU87QUFHWCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxPQUFPLEVBQUU7QUFDeEIsVUFBSSxPQUFPLEtBQUssSUFBSSxJQUFJO0FBQ3hCLFVBQUksT0FBTyxJQUFJLE9BQU8sRUFBRTtBQUN4QixVQUFJLE9BQU8sS0FBSyxJQUFJLElBQUk7QUFDeEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxZQUFZO0FBQ2hCLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUFBLElBQ2I7QUFBQSxJQUVRLGtCQUFrQixLQUErQixHQUFXLEdBQVcsTUFBa0I7QUFDL0YsWUFBTSxLQUFLLElBQUksU0FBUztBQUV4QixVQUFJLFlBQVk7QUFDaEIsWUFBTSxPQUFPLEtBQUssVUFBVSxPQUFPO0FBQ25DLFVBQUksVUFBVTtBQUNkLFVBQUksUUFBUSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2xELFVBQUksS0FBSztBQUFBLElBQ1g7QUFBQSxJQUVRLGdCQUNOLEtBQ0EsS0FDQSxNQUNBLEdBQ0EsR0FDTTtBQUNOLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSztBQUNYLFlBQU0sS0FBSyxJQUFJO0FBR2YsV0FBSyxZQUFZLEtBQUssR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxTQUFTO0FBR3pELFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFFdEIsWUFBTSxPQUEyQztBQUFBLFFBQy9DLENBQUMsR0FBRyxHQUFHLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQUEsUUFDakMsQ0FBQyxJQUFJLEdBQUcsSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFBQSxRQUNsQyxDQUFDLEdBQUcsR0FBRyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssR0FBRztBQUFBLFFBQ2pDLENBQUMsR0FBRyxJQUFJLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQUEsTUFDcEM7QUFDQSxpQkFBVyxDQUFDLElBQUksSUFBSSxJQUFJLEVBQUUsS0FBSyxNQUFNO0FBQ25DLGNBQU0sS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDL0MsWUFBSSxNQUFNLElBQUksa0JBQWtCLEVBQUUsR0FBRztBQUNuQyxjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLGNBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFlBQVksQ0FBQyxDQUFDO0FBQUEsSUFDcEI7QUFBQSxJQUVRLGVBQWUsS0FBK0IsR0FBVyxHQUFXLE1BQWtCO0FBQzVGLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSyxTQUFTO0FBRXBCLFdBQUssWUFBWSxLQUFLLEdBQUcsSUFBSSxHQUFHLEtBQUssR0FBRyxLQUFLLEtBQUssV0FBVyxTQUFTO0FBR3RFLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsZUFBUyxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUs7QUFDNUIsY0FBTSxLQUFLLElBQUksSUFBSTtBQUNuQixjQUFNLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDeEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLEtBQUssSUFBSSxLQUFLLENBQUM7QUFDMUIsWUFBSSxPQUFPLEtBQUssSUFBSSxLQUFLLENBQUM7QUFDMUIsWUFBSSxPQUFPO0FBQUEsTUFDYjtBQUdBLFlBQU0sZUFBZSxDQUFDLFdBQVcsV0FBVyxXQUFXLFNBQVM7QUFDaEUsZUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsY0FBTSxLQUFLLEtBQUssTUFBTSxJQUFJLE1BQU07QUFDaEMsY0FBTSxLQUFLLElBQUksTUFBTSxNQUFNLElBQUksS0FBSztBQUNwQyxZQUFJLFlBQVksY0FBYyxLQUFLLFVBQVUsS0FBSyxhQUFhLE1BQU07QUFDckUsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLElBQUksSUFBSSxHQUFHLEtBQUssT0FBTyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pELFlBQUksS0FBSztBQUNULFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsS0FBSyxHQUFHLEtBQUssR0FBRyxHQUFHLENBQUM7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxJQUVRLFNBQVMsS0FBK0IsR0FBVyxHQUFXLE1BQWtCO0FBQ3RGLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSyxJQUFJO0FBR2YsV0FBSyxZQUFZLEtBQUssR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxTQUFTO0FBR3pELFVBQUksWUFBWSxLQUFLLFVBQVUsTUFBTSxJQUFJLFlBQVk7QUFDckQsVUFBSSxVQUFVO0FBQ2QsVUFBSSxRQUFRLElBQUksR0FBRyxLQUFLLEdBQUcsSUFBSSxLQUFLLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUN2RCxVQUFJLEtBQUs7QUFHVCxZQUFNLGdCQUFnQjtBQUFBLFFBQ3BCLEVBQUUsSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUssR0FBRyxXQUFXLEtBQUssVUFBVTtBQUFBLFFBQ3hELEVBQUUsSUFBSSxJQUFJLElBQUksSUFBSSxHQUFHLEtBQUssR0FBRyxXQUFXLEtBQUssVUFBVTtBQUFBLFFBQ3ZELEVBQUUsSUFBSSxJQUFJLElBQUksSUFBSSxHQUFHLE1BQU0sR0FBRyxXQUFXLEtBQUssVUFBVTtBQUFBLE1BQzFEO0FBQ0EsaUJBQVcsTUFBTSxlQUFlO0FBQzlCLGNBQU0sS0FBSyxJQUFJLEdBQUc7QUFDbEIsY0FBTSxLQUFLLEtBQUssR0FBRztBQUVuQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEtBQUssR0FBRyxLQUFLLEdBQUcsR0FBRyxJQUFJLEtBQUssR0FBRyxJQUFJLE1BQU0sR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3RFLFlBQUksS0FBSztBQUVULFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUssR0FBRyxHQUFHLENBQUM7QUFFbkMsWUFBSSxZQUFZLEdBQUc7QUFDbkIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksS0FBSyxHQUFHLEdBQUcsR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3hDLFlBQUksS0FBSztBQUVULFlBQUksWUFBWSxHQUFHO0FBQ25CLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLLEdBQUcsSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkQsWUFBSSxLQUFLO0FBQUEsTUFDWDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGVBQ04sS0FDQSxHQUNBLEdBQ0EsTUFDQSxZQUNNO0FBQ04sWUFBTSxLQUFLLElBQUksU0FBUztBQUN4QixZQUFNLElBQUksS0FBSyxLQUFLLFVBQVU7QUFDOUIsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxXQUFXLEtBQUssV0FDbEIsWUFDQSxNQUNFLFlBQ0E7QUFDTixZQUFNLFlBQVksTUFBTSxZQUFZO0FBQ3BDLFlBQU0sYUFBYSxNQUFNLFlBQVk7QUFFckMsV0FBSyxXQUFXLEtBQUssR0FBRyxLQUFLLEdBQUcsSUFBSSxJQUFJLEdBQUcsVUFBVSxXQUFXLFVBQVU7QUFHMUUsWUFBTSxXQUFXLE1BQ2IsMEJBQ0EsYUFDRSw4QkFDQTtBQUNOLFVBQUksWUFBWTtBQUNoQixlQUFTLE1BQU0sR0FBRyxNQUFNLEdBQUcsT0FBTztBQUNoQyxjQUFNLEtBQUssS0FBSyxJQUFJLE1BQU07QUFDMUIsWUFBSSxLQUFLLEtBQUssSUFBSSxFQUFHO0FBQ3JCLFlBQUksU0FBUyxJQUFJLElBQUksSUFBSSxJQUFJLEdBQUc7QUFDaEMsWUFBSSxTQUFTLElBQUksR0FBRyxJQUFJLElBQUksR0FBRztBQUFBLE1BQ2pDO0FBRUEsVUFBSSxLQUFLLFVBQVU7QUFDakIsYUFBSyxrQkFBa0IsS0FBSyxHQUFHLEtBQUssSUFBSSxDQUFDO0FBQUEsTUFDM0MsT0FBTztBQUVMLGFBQUssV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxHQUFHLEtBQUssR0FBRyxXQUFXLFdBQVcsU0FBUztBQUFBLE1BQ3BGO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEtBQStCLEdBQVcsR0FBVyxNQUFrQjtBQUM3RixZQUFNLEtBQUssSUFBSSxTQUFTO0FBQ3hCLFlBQU0sSUFBSSxLQUFNLEtBQUssVUFBVSxJQUFLO0FBQ3BDLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sV0FBVyxLQUFLLFdBQVcsWUFBWSxNQUFNLFlBQVk7QUFDL0QsWUFBTSxZQUFZLE1BQU0sWUFBWTtBQUNwQyxZQUFNLGFBQWEsTUFBTSxZQUFZO0FBRXJDLFdBQUssV0FBVyxLQUFLLEdBQUcsS0FBSyxHQUFHLElBQUksSUFBSSxHQUFHLFVBQVUsV0FBVyxVQUFVO0FBRzFFLFVBQUksWUFBWSxNQUFNLFlBQVk7QUFDbEMsVUFBSSxTQUFTLElBQUksSUFBSSxLQUFLLEdBQUcsR0FBRyxDQUFDO0FBQ2pDLFVBQUksU0FBUyxJQUFJLEdBQUcsS0FBSyxHQUFHLEdBQUcsQ0FBQztBQUVoQyxVQUFJLEtBQUssVUFBVTtBQUNqQixhQUFLLGtCQUFrQixLQUFLLEdBQUcsS0FBSyxJQUFJLENBQUM7QUFBQSxNQUMzQztBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQ04sS0FDQSxHQUNBLEdBQ0EsTUFDQSxZQUNNO0FBQ04sWUFBTSxLQUFLLElBQUksU0FBUztBQUN4QixZQUFNLElBQUksS0FBTSxLQUFLLFVBQVUsSUFBSztBQUNwQyxZQUFNLE1BQU0sS0FBSztBQUdqQixZQUFNLFdBQVcsS0FBSyxXQUFXLFlBQVksTUFBTSxZQUFZO0FBQy9ELFlBQU0sWUFBWSxNQUFNLFlBQVk7QUFDcEMsWUFBTSxhQUFhLE1BQU0sWUFBWTtBQUVyQyxXQUFLLFdBQVcsS0FBSyxHQUFHLEtBQUssR0FBRyxJQUFJLE1BQU0sR0FBRyxVQUFVLFdBQVcsVUFBVTtBQUc1RSxVQUFJLFlBQVksTUFBTSxZQUFZLGFBQWEsWUFBWTtBQUMzRCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxJQUFJLEtBQUssQ0FBQztBQUN6QixVQUFJLE9BQU8sSUFBSSxHQUFHLEtBQUssQ0FBQztBQUN4QixVQUFJLE9BQU8sSUFBSSxHQUFHLEtBQUssRUFBRTtBQUN6QixVQUFJLE9BQU8sSUFBSSxJQUFJLEtBQUssQ0FBQztBQUN6QixVQUFJLFVBQVU7QUFDZCxVQUFJLEtBQUs7QUFHVCxVQUFJLFlBQVksTUFBTSxZQUFZO0FBQ2xDLGVBQVMsTUFBTSxHQUFHLE9BQU8sR0FBRyxPQUFPO0FBQ2pDLGNBQU0sS0FBSyxLQUFLLElBQUksTUFBTTtBQUMxQixZQUFJLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxHQUFHO0FBQ2hDLFlBQUksU0FBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUc7QUFBQSxNQUNqQztBQUVBLFVBQUksS0FBSyxVQUFVO0FBQ2pCLGFBQUssa0JBQWtCLEtBQUssR0FBRyxLQUFLLElBQUksQ0FBQztBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEtBQStCLEdBQVcsTUFBb0I7QUFFdEYsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUN0QixVQUFJLE9BQU8sSUFBSSxHQUFHLE9BQU8sR0FBRztBQUM1QixVQUFJLE9BQU8sR0FBRyxPQUFPLENBQUM7QUFDdEIsVUFBSSxPQUFPLElBQUksR0FBRyxPQUFPLEdBQUc7QUFDNUIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsSUFFUSxjQUNOLEtBQ0EsS0FDQSxNQUNBLEdBQ0EsR0FDTTtBQUNOLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sS0FBSztBQUNYLFlBQU0sS0FBSyxJQUFJO0FBRWYsWUFBTSxPQUEyQztBQUFBLFFBQy9DLENBQUMsR0FBRyxHQUFHLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQUEsUUFDakMsQ0FBQyxJQUFJLEdBQUcsSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFBQSxRQUNsQyxDQUFDLEdBQUcsR0FBRyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssR0FBRztBQUFBLFFBQ2pDLENBQUMsR0FBRyxJQUFJLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQUEsTUFDcEM7QUFFQSxZQUFNLGdCQUFnQixLQUFLLE9BQU8sQ0FBQyxDQUFDLElBQUksRUFBRSxNQUFNO0FBQzlDLGNBQU0sS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDL0MsZUFBTyxPQUFPLFFBQVEsSUFBSSxXQUFXLEVBQUU7QUFBQSxNQUN6QyxDQUFDO0FBR0QsVUFBSSxjQUFjLEtBQUssV0FBVyxZQUFZO0FBQzlDLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFVBQVU7QUFDZCxVQUFJLGNBQWMsV0FBVyxHQUFHO0FBQzlCLFlBQUksT0FBTyxLQUFLLElBQUksS0FBSyxDQUFDO0FBQzFCLFlBQUksT0FBTyxLQUFLLElBQUksS0FBSyxDQUFDO0FBQUEsTUFDNUIsT0FBTztBQUNMLG1CQUFXLENBQUMsRUFBRSxFQUFFLElBQUksRUFBRSxLQUFLLGVBQWU7QUFDeEMsY0FBSSxPQUFPLElBQUksRUFBRTtBQUNqQixjQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQ0EsVUFBSSxPQUFPO0FBR1gsVUFBSSxjQUFjLEtBQUssV0FBVyxZQUFZO0FBQzlDLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLGNBQWMsV0FBVyxHQUFHO0FBQzlCLFlBQUksT0FBTyxLQUFLLElBQUksS0FBSyxDQUFDO0FBQzFCLFlBQUksT0FBTyxLQUFLLElBQUksS0FBSyxDQUFDO0FBQUEsTUFDNUIsT0FBTztBQUNMLG1CQUFXLENBQUMsRUFBRSxFQUFFLElBQUksRUFBRSxLQUFLLGVBQWU7QUFDeEMsY0FBSSxPQUFPLElBQUksRUFBRTtBQUNqQixjQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQ0EsVUFBSSxPQUFPO0FBR1gsVUFBSSxZQUFZLEtBQUssV0FBVyxZQUFZO0FBQzVDLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ25DLFVBQUksS0FBSztBQUFBLElBQ1g7QUFBQSxJQUVRLFlBQVksS0FBK0IsR0FBVyxHQUFXLE1BQWtCO0FBQ3pGLFlBQU0sS0FBSyxJQUFJLFNBQVM7QUFFeEIsWUFBTSxZQUFZLEtBQUssV0FDbkIsWUFDQSxLQUFLLFlBQ0gsWUFDQTtBQUNOLFdBQUssV0FBVyxLQUFLLEdBQUcsS0FBSyxHQUFHLElBQUksSUFBSSxJQUFJLFdBQVcsV0FBVyxTQUFTO0FBRzNFLFVBQUksWUFBWSxLQUFLLFlBQVksWUFBWTtBQUM3QyxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3ZDLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxPQUFPO0FBRVgsVUFBSSxLQUFLLFVBQVU7QUFDakIsYUFBSyxrQkFBa0IsS0FBSyxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLElBRVEsU0FBUyxLQUErQixLQUEyQjtBQUN6RSxpQkFBVyxPQUFPLElBQUksTUFBTTtBQUMxQixjQUFNLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUMxQyxjQUFNLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSTtBQUMxQyxjQUFNLElBQUksS0FBSyxZQUFZLElBQUksRUFBRTtBQUNqQyxjQUFNLEtBQUssRUFBRSxJQUFJLFNBQVM7QUFHMUIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxFQUFFLEdBQUcsS0FBSyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDaEQsWUFBSSxLQUFLO0FBR1QsWUFBSSxZQUFZLElBQUksVUFBVSxZQUFZLElBQUk7QUFDOUMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxVQUFVLEVBQUUsSUFBSSxLQUFLLEtBQUssS0FBSyxJQUFJLEdBQUcsR0FBRztBQUM3QyxZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFBQSxJQUNGO0FBQUEsSUFFUSxVQUFVLEtBQStCLEtBQTJCO0FBQzFFLGlCQUFXLFFBQVEsSUFBSSxPQUFPO0FBQzVCLFlBQUksS0FBSyxLQUFLLFNBQVMsRUFBRztBQUUxQixpQkFBUyxNQUFNLEdBQUcsTUFBTSxHQUFHLE9BQU87QUFDaEMsZ0JBQU0sVUFBVSxLQUFLO0FBQUEsWUFDbkI7QUFBQSxZQUNBLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxHQUFHLEtBQUssV0FBVyxNQUFNLE9BQU8sS0FBSyxTQUFTO0FBQUEsVUFDNUU7QUFDQSxnQkFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxHQUFHLEtBQUssTUFBTSxPQUFPLENBQUM7QUFDOUQsZ0JBQU0sT0FBTyxVQUFVO0FBQ3ZCLGdCQUFNLElBQUksS0FBSyxLQUFLLEdBQUc7QUFDdkIsZ0JBQU0sSUFBSSxLQUFLLEtBQUssTUFBTSxDQUFDO0FBQzNCLGdCQUFNLEtBQUssRUFBRSxLQUFLLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDL0IsZ0JBQU0sS0FBSyxFQUFFLEtBQUssRUFBRSxJQUFJLEVBQUUsS0FBSztBQUMvQixnQkFBTSxJQUFJLEtBQUssWUFBWSxJQUFJLEVBQUU7QUFDakMsZ0JBQU0sS0FBSyxFQUFFLElBQUksU0FBUztBQUcxQixjQUFJLFlBQVksS0FBSyxVQUNqQiw2QkFDQTtBQUNKLGNBQUksVUFBVTtBQUNkLGNBQUksUUFBUSxFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUksS0FBSyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkQsY0FBSSxLQUFLO0FBR1QsZUFBSztBQUFBLFlBQ0g7QUFBQSxZQUNBLEVBQUU7QUFBQSxZQUNGLEtBQUs7QUFBQSxZQUNMO0FBQUEsWUFDQTtBQUFBLFlBQ0E7QUFBQSxZQUNBO0FBQUEsWUFDQSxLQUFLLFVBQVUsWUFBWSxLQUFLO0FBQUEsWUFDaEM7QUFBQSxZQUNBO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQ04sS0FDQSxLQUNBLE9BQ007QUFDTixZQUFNLEtBQUssU0FBUztBQUNwQixZQUFNLEtBQUssU0FBUztBQUVwQixVQUFJLEtBQUs7QUFFVCxlQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxXQUFXLEtBQUs7QUFDbEMsZ0JBQU0sT0FBTyxJQUFJLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDMUIsZ0JBQU0sSUFBSSxLQUFLLFlBQVksR0FBRyxDQUFDO0FBQy9CLGdCQUFNLENBQUMsR0FBRyxHQUFHLENBQUMsSUFBSSxpQkFBaUIsS0FBSyxJQUFJO0FBQzVDLGVBQUs7QUFBQSxZQUNIO0FBQUEsWUFDQSxFQUFFO0FBQUEsWUFDRixFQUFFO0FBQUEsWUFDRjtBQUFBLFlBQ0E7QUFBQSxZQUNBLFFBQVEsQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDLEtBQUssT0FBTyxLQUFLO0FBQUEsWUFDdEMsdUJBQXVCLE9BQU8sS0FBSztBQUFBLFVBQ3JDO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLDJCQUEyQjtBQUMvQixlQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxXQUFXLEtBQUs7QUFDbEMsZ0JBQU0sT0FBTyxJQUFJLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDMUIsY0FBSSxLQUFLLE9BQU8sTUFBTSxLQUFLLE9BQU8sS0FBTTtBQUN4QyxnQkFBTSxJQUFJLEtBQUssWUFBWSxHQUFHLENBQUM7QUFDL0IsZ0JBQU0sS0FBSyxFQUFFLElBQUk7QUFDakIsZ0JBQU0sQ0FBQyxHQUFHLEdBQUcsQ0FBQyxJQUFJLGlCQUFpQixLQUFLLElBQUk7QUFDNUMsZ0JBQU0sTUFBTSxLQUFLLFFBQVEsS0FBSyxLQUFLO0FBQ25DLGdCQUFNLE9BQU8sSUFBSSxxQkFBcUIsRUFBRSxHQUFHLElBQUksR0FBRyxFQUFFLEdBQUcsSUFBSSxHQUFHO0FBQzlELGVBQUssYUFBYSxHQUFHLFFBQVEsQ0FBQyxLQUFLLENBQUMsS0FBSyxDQUFDLEtBQUssT0FBTyxLQUFLLEdBQUc7QUFDOUQsZUFBSyxhQUFhLEdBQUcsUUFBUSxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsTUFBTTtBQUNoRCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLEVBQUUsR0FBRyxJQUFJLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNwQyxjQUFJLEtBQUs7QUFBQSxRQUNYO0FBQUEsTUFDRjtBQUdBLFVBQUksMkJBQTJCO0FBQy9CLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsZUFBUyxJQUFJLEdBQUcsSUFBSSxXQUFXLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGdCQUFNLE9BQU8sSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQzFCLGVBQUssSUFBSSxLQUFLLE1BQU0sS0FBSyxLQUFLLE9BQU8sUUFBUSxLQUFLLFNBQVMsT0FBUTtBQUNuRSxnQkFBTSxJQUFJLEtBQUssWUFBWSxHQUFHLENBQUM7QUFDL0IsZ0JBQU0sS0FBSyxFQUFFLElBQUk7QUFDakIsY0FBSSxZQUFZLG9CQUFvQixPQUFPLEtBQUs7QUFDaEQsY0FBSSxVQUFVO0FBQ2QsY0FBSSxVQUFVLEVBQUUsSUFBSSxJQUFJLEtBQUssR0FBRyxJQUFJLElBQUksQ0FBQztBQUN6QyxjQUFJLEtBQUs7QUFDVCxjQUFJLFlBQVksdUJBQXVCLE9BQU8sS0FBSztBQUNuRCxjQUFJLFNBQVMsR0FBRyxLQUFLLEtBQUssUUFBUSxDQUFDLENBQUMsUUFBSyxFQUFFLEdBQUcsS0FBSyxHQUFHO0FBQUEsUUFDeEQ7QUFBQSxNQUNGO0FBQ0EsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsbUJBQW1CLEtBQStCLE1BQWtCO0FBQzFFLFlBQU0sSUFBSSxLQUFLLFlBQVksS0FBSyxHQUFHLEtBQUssQ0FBQztBQUN6QyxZQUFNLEtBQUssU0FBUztBQUNwQixZQUFNLEtBQUssU0FBUztBQUVwQixVQUFJLEtBQUs7QUFDVCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNuQixVQUFJLE9BQU8sRUFBRSxJQUFJLElBQUksRUFBRSxJQUFJLEVBQUU7QUFDN0IsVUFBSSxPQUFPLEVBQUUsR0FBRyxFQUFFLElBQUksS0FBSyxDQUFDO0FBQzVCLFVBQUksT0FBTyxFQUFFLElBQUksSUFBSSxFQUFFLElBQUksRUFBRTtBQUM3QixVQUFJLFVBQVU7QUFDZCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFHWCxZQUFNLFFBQVEsR0FBRyxLQUFLLEtBQUssUUFBUSxDQUFDLENBQUM7QUFDckMsVUFBSSxPQUFPO0FBQ1gsWUFBTSxLQUFLLElBQUksWUFBWSxLQUFLLEVBQUUsUUFBUTtBQUMxQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxVQUFVLEVBQUUsSUFBSSxLQUFLLEtBQUssRUFBRSxJQUFJLElBQUksSUFBSSxJQUFJLENBQUM7QUFDakQsVUFBSSxLQUFLO0FBQ1QsWUFBTSxDQUFDLEdBQUcsR0FBRyxDQUFDLElBQUksaUJBQWlCLEtBQUssSUFBSTtBQUM1QyxVQUFJLGNBQWMsT0FBTyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUM7QUFDcEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxlQUFlO0FBQ25CLFVBQUksU0FBUyxPQUFPLEVBQUUsR0FBRyxFQUFFLElBQUksQ0FBQztBQUNoQyxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxnQkFDTixLQUNBLEdBQ0EsR0FDQSxNQUNBLElBQ0EsUUFDTTtBQUNOLFVBQUksS0FBSztBQUNULFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2hDLFVBQUksWUFBWTtBQUNoQixVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLE1BQU0sR0FBRyxJQUFJLEdBQUc7QUFDN0IsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsY0FBYyxLQUErQixLQUEyQjtBQUM5RSxpQkFBVyxNQUFNLElBQUksV0FBVztBQUM5QixjQUFNLElBQUksS0FBSyxZQUFZLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDckMsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFDOUMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWSxHQUFHO0FBQ25CLFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxFQUFFLEdBQUcsRUFBRSxJQUFJLFNBQVMsT0FBTyxJQUFJLFNBQVMsSUFBSSxHQUFHLE1BQU0sR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMzRSxZQUFJLEtBQUs7QUFDVCxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEtBQStCLEtBQTJCO0FBQ2xGLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixpQkFBVyxNQUFNLElBQUksZUFBZTtBQUNsQyxjQUFNLElBQUksS0FBSyxZQUFZLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFDdkMsY0FBTSxPQUFPLElBQUksR0FBRyxPQUFPLEdBQUc7QUFDOUIsY0FBTSxJQUFJLEVBQUUsSUFBSSxLQUFLLE9BQU87QUFDNUIsWUFBSSxjQUFjLEtBQUssSUFBSSxHQUFHLEdBQUcsT0FBTyxDQUFDO0FBQ3pDLFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsR0FBRyxNQUFNLEVBQUUsSUFBSSxHQUFHLElBQUksQ0FBQztBQUNwQyxZQUFJLFlBQVksR0FBRztBQUNuQixZQUFJLFNBQVMsR0FBRyxNQUFNLEVBQUUsR0FBRyxDQUFDO0FBQUEsTUFDOUI7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsRUFDRjs7O0FDNzZCQSxxQkFBeUI7QUFHekIsTUFBTyx3QkFBUSxhQUFBQzs7O0FDb0NmLE1BQU0sYUFBYSxDQUFDLFdBQVcsV0FBVyxXQUFXLFdBQVcsV0FBVyxTQUFTO0FBQ3BGLE1BQU0sY0FBYyxDQUFDLFdBQVcsV0FBVyxXQUFXLFNBQVM7QUFFeEQsTUFBTSxpQkFBTixjQUE2QixzQkFBd0I7QUFBQSxJQUMxQyxPQUFPO0FBQUEsSUFDaEIsT0FBaUIsQ0FBQztBQUFBLElBQ2xCLFFBQWdCLENBQUM7QUFBQSxJQUNqQixPQUFjLENBQUM7QUFBQSxJQUNmLFlBQXdCLENBQUM7QUFBQSxJQUN6QixnQkFBZ0MsQ0FBQztBQUFBLElBRWpDLFNBQVM7QUFBQSxJQUNULFVBQVU7QUFBQSxJQUNWLGlCQUFpQjtBQUFBO0FBQUEsSUFDakIsa0JBQWtCO0FBQUEsSUFDbEIscUJBQXFCO0FBQUEsSUFDckIsc0JBQXNCO0FBQUEsSUFDdEIsb0JBQW9CO0FBQUEsSUFFcEIsV0FBVztBQUFBLElBQ1gsYUFBYTtBQUFBLElBQ2IsZ0JBQWdCO0FBQUEsSUFDaEIsZUFBZTtBQUFBLElBRWYsa0JBQWtCO0FBQUEsSUFDbEIsa0JBQWtCO0FBQUEsSUFDbEIsY0FBYztBQUFBLElBRWQsVUFBdUI7QUFBQSxNQUM1QixRQUFRO0FBQUEsTUFDUixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixtQkFBbUI7QUFBQSxNQUNuQixhQUFhO0FBQUEsTUFDYixlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixjQUFjO0FBQUEsTUFDZCxXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixnQkFBZ0I7QUFBQSxJQUNsQjtBQUFBLElBRVEsZUFBZTtBQUFBLElBQ2Ysd0JBQXdCO0FBQUEsSUFFaEMsY0FBYztBQUNaLFlBQU07QUFDTixXQUFLLE1BQU07QUFBQSxJQUNiO0FBQUEsSUFFTyxRQUFjO0FBQ25CLFdBQUssT0FBTyxDQUFDO0FBQ2IsV0FBSyxRQUFRLENBQUM7QUFDZCxXQUFLLE9BQU8sQ0FBQztBQUNiLFdBQUssWUFBWSxDQUFDO0FBQ2xCLFdBQUssZ0JBQWdCLENBQUM7QUFDdEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxVQUFVO0FBQ2YsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxXQUFXO0FBQ2hCLFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxjQUFjO0FBQ25CLFdBQUssd0JBQXdCO0FBRTdCLFdBQUssdUJBQXVCO0FBQzVCLFdBQUssMEJBQTBCO0FBQy9CLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZUFBSyxLQUFLLENBQUMsRUFBRSxDQUFDLEVBQUUsT0FBTyxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUMsRUFBRTtBQUFBLFFBQ3pDO0FBQUEsTUFDRjtBQUNBLFdBQUssbUJBQW1CLEtBQUs7QUFDN0IsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxtQkFBbUI7QUFBQSxJQUMxQjtBQUFBLElBRVEseUJBQStCO0FBSXJDLFlBQU0sU0FBUztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUVBLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsY0FBTSxNQUFjLENBQUM7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZ0JBQU0sS0FBSyxPQUFPLENBQUMsSUFBSSxDQUFDLEtBQUs7QUFDN0IsY0FBSSxPQUFpQjtBQUNyQixjQUFJLE9BQU8sSUFBSyxRQUFPO0FBQUEsbUJBQ2QsT0FBTyxJQUFLLFFBQU87QUFBQSxtQkFDbkIsT0FBTyxJQUFLLFFBQU87QUFBQSxtQkFDbkIsT0FBTyxJQUFLLFFBQU87QUFBQSxtQkFDbkIsT0FBTyxJQUFLLFFBQU87QUFFNUIsY0FBSSxLQUFLO0FBQUEsWUFDUDtBQUFBLFlBQ0E7QUFBQSxZQUNBO0FBQUEsWUFDQSxVQUFVO0FBQUEsWUFDVixVQUFVO0FBQUEsWUFDVixNQUFNO0FBQUEsWUFDTixZQUFZO0FBQUEsWUFDWixVQUFVO0FBQUEsWUFDVixVQUFVO0FBQUEsWUFDVixXQUFXO0FBQUEsWUFDWCxVQUFVLElBQUksSUFBSSxJQUFJLE1BQU07QUFBQSxZQUM1QixXQUFXO0FBQUEsVUFDYixDQUFDO0FBQUEsUUFDSDtBQUNBLGFBQUssS0FBSyxLQUFLLEdBQUc7QUFBQSxNQUNwQjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQVMsR0FBVyxHQUFvQjtBQUM3QyxhQUFPLEtBQUssS0FBSyxLQUFLLEtBQUssSUFBSSxLQUFLLFFBQVEsSUFBSSxLQUFLO0FBQUEsSUFDdkQ7QUFBQSxJQUVPLFFBQVEsR0FBVyxHQUF3QjtBQUNoRCxhQUFPLEtBQUssU0FBUyxHQUFHLENBQUMsSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUMsSUFBSTtBQUFBLElBQ2pEO0FBQUEsSUFFTyxXQUFXLEdBQWtCO0FBQ2xDLGFBQU8sRUFBRSxTQUFTLFVBQVUsRUFBRSxTQUFTO0FBQUEsSUFDekM7QUFBQSxJQUVPLGtCQUFrQixHQUFrQjtBQUN6QyxhQUFPLEVBQUUsU0FBUyxVQUFXLEVBQUUsU0FBUyxVQUFVLEVBQUU7QUFBQSxJQUN0RDtBQUFBLElBRU8saUJBQWlCLEdBQWtCO0FBQ3hDLGFBQ0UsQ0FBQyxFQUFFLGFBQ0YsRUFBRSxTQUFTLGdCQUNWLEVBQUUsU0FBUyxpQkFDWCxFQUFFLFNBQVMsZUFDWCxFQUFFLFNBQVM7QUFBQSxJQUVqQjtBQUFBLElBRU8sVUFBVSxHQUFXLEdBQVcsUUFBOEI7QUFDbkUsWUFBTSxPQUFPLEtBQUssUUFBUSxHQUFHLENBQUM7QUFDOUIsVUFBSSxDQUFDLE1BQU07QUFDVCxlQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsc0JBQXNCLEtBQUssUUFBUTtBQUFBLE1BQ2xFO0FBRUEsWUFBTSxNQUFNLFNBQVMsTUFBTTtBQUczQixVQUFJLFdBQVcsVUFBVTtBQUN2QixZQUFJLENBQUMsS0FBSyxZQUFZLENBQUMsS0FBSyxVQUFVO0FBQ3BDLGlCQUFPO0FBQUEsWUFDTCxJQUFJO0FBQUEsWUFDSixTQUFTO0FBQUEsWUFDVCxLQUFLO0FBQUEsVUFDUDtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssU0FBUyxJQUFJLE1BQU07QUFDMUIsaUJBQU8sRUFBRSxJQUFJLE9BQU8sU0FBUyxTQUFTLElBQUksSUFBSSxzQkFBc0IsS0FBSyxRQUFRO0FBQUEsUUFDbkY7QUFDQSxhQUFLLFVBQVUsSUFBSTtBQUNuQixhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssT0FBTyxLQUFLLElBQUksS0FBSyxNQUFNLElBQUk7QUFDcEMsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CLEdBQUcsR0FBRyxVQUFVLEVBQUU7QUFDMUMsYUFBSyxnQkFBZ0IsR0FBRyxHQUFHLGFBQWEsU0FBUztBQUNqRCxhQUFLLG1CQUFtQixLQUFLO0FBQzdCLGFBQUssbUJBQW1CO0FBQ3hCLGVBQU8sRUFBRSxJQUFJLE1BQU0sU0FBUywwQkFBMEIsS0FBSyxVQUFVLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDdEY7QUFFQSxVQUFJLFdBQVcsYUFBYTtBQUMxQixZQUFJLENBQUMsS0FBSyxpQkFBaUIsSUFBSSxHQUFHO0FBQ2hDLGlCQUFPO0FBQUEsWUFDTCxJQUFJO0FBQUEsWUFDSixTQUFTLEtBQUssV0FDVixxQ0FDQTtBQUFBLFlBQ0osS0FBSztBQUFBLFVBQ1A7QUFBQSxRQUNGO0FBQ0EsWUFBSSxLQUFLLFNBQVMsSUFBSSxNQUFNO0FBQzFCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsU0FBUyxJQUFJLElBQUksa0JBQWtCLEtBQUssUUFBUTtBQUFBLFFBQy9FO0FBQ0EsYUFBSyxVQUFVLElBQUk7QUFDbkIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFlBQVk7QUFDakIsYUFBSyxtQkFBbUIsR0FBRyxHQUFHLFdBQVcsRUFBRTtBQUMzQyxhQUFLLGdCQUFnQixHQUFHLEdBQUcsa0JBQWUsU0FBUztBQUNuRCxhQUFLLDBCQUEwQjtBQUMvQixhQUFLLG1CQUFtQjtBQUN4QixlQUFPLEVBQUUsSUFBSSxNQUFNLFNBQVMsOENBQTJDLEtBQUssUUFBUSxNQUFNLElBQUksS0FBSztBQUFBLE1BQ3JHO0FBRUEsVUFBSSxXQUFXLFlBQVk7QUFDekIsWUFBSSxLQUFLLFNBQVMsVUFBVTtBQUMxQixpQkFBTyxFQUFFLElBQUksT0FBTyxTQUFTLHlCQUF5QixLQUFLLFFBQVE7QUFBQSxRQUNyRTtBQUNBLGNBQU0sYUFBYSxLQUFLLFNBQVM7QUFDakMsY0FBTSxPQUFPLGFBQWEsSUFBSSxPQUFPLEtBQUssTUFBTSxJQUFJLE9BQU8sSUFBSTtBQUMvRCxZQUFJLEtBQUssU0FBUyxNQUFNO0FBQ3RCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsU0FBUyxJQUFJLGFBQWEsS0FBSyxRQUFRO0FBQUEsUUFDdEU7QUFDQSxhQUFLLFVBQVU7QUFDZixZQUFJLEtBQUssU0FBUyxVQUFVLEtBQUssVUFBVTtBQUN6QyxlQUFLLE9BQU87QUFDWixlQUFLLFdBQVc7QUFBQSxRQUNsQixPQUFPO0FBQ0wsZUFBSyxPQUFPO0FBQ1osZUFBSyxXQUFXO0FBQUEsUUFDbEI7QUFDQSxhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFlBQVk7QUFDakIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CLEdBQUcsR0FBRyxTQUFTLENBQUM7QUFDeEMsYUFBSztBQUFBLFVBQ0g7QUFBQSxVQUNBO0FBQUEsVUFDQSxhQUFhLHFCQUFxQjtBQUFBLFVBQ2xDLGFBQWEsWUFBWTtBQUFBLFFBQzNCO0FBQ0EsYUFBSywwQkFBMEI7QUFDL0IsYUFBSyxtQkFBbUIsS0FBSztBQUM3QixhQUFLLG1CQUFtQjtBQUN4QixlQUFPO0FBQUEsVUFDTCxJQUFJO0FBQUEsVUFDSixTQUFTLGFBQ0wscURBQ0E7QUFBQSxVQUNKLEtBQUs7QUFBQSxVQUNMO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLFdBQVcsUUFBUTtBQUNyQixZQUFJLEtBQUssU0FBUyxVQUFVLEtBQUssU0FBUyxXQUFXO0FBQ25ELGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsMkJBQTJCLEtBQUssUUFBUTtBQUFBLFFBQ3ZFO0FBQ0EsWUFBSSxLQUFLLFNBQVMsWUFBWSxLQUFLLFNBQVMsVUFBVSxLQUFLLFNBQVMsV0FBVztBQUM3RSxpQkFBTztBQUFBLFlBQ0wsSUFBSTtBQUFBLFlBQ0osU0FBUztBQUFBLFlBQ1QsS0FBSztBQUFBLFVBQ1A7QUFBQSxRQUNGO0FBQ0EsWUFBSSxLQUFLLFNBQVMsSUFBSSxNQUFNO0FBQzFCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsU0FBUyxJQUFJLElBQUksbUJBQW1CLEtBQUssUUFBUTtBQUFBLFFBQ2hGO0FBQ0EsYUFBSyxVQUFVLElBQUk7QUFDbkIsY0FBTSxTQUFTLEtBQUssU0FBUztBQUM3QixhQUFLLE9BQU87QUFDWixhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFdBQVc7QUFDaEIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CLEdBQUcsR0FBRyxXQUFXLENBQUM7QUFDMUMsYUFBSyxnQkFBZ0IsR0FBRyxHQUFHLEtBQUssSUFBSSxJQUFJLElBQUksU0FBUztBQUNyRCxhQUFLLDBCQUEwQjtBQUMvQixhQUFLLG1CQUFtQixJQUFJO0FBQzVCLGFBQUssbUJBQW1CO0FBQ3hCLGVBQU8sRUFBRSxJQUFJLE1BQU0sU0FBUyw0QkFBNEIsS0FBSyxRQUFRLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDdEY7QUFFQSxVQUFJLFdBQVcsV0FBVztBQUN4QixZQUFJLEtBQUssU0FBUyxXQUFXO0FBQzNCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsNEJBQTRCLEtBQUssUUFBUTtBQUFBLFFBQ3hFO0FBQ0EsWUFDRSxLQUFLLFNBQVMsWUFDZCxLQUFLLFNBQVMsYUFDZCxLQUFLLFNBQVMsUUFDZDtBQUNBLGlCQUFPO0FBQUEsWUFDTCxJQUFJO0FBQUEsWUFDSixTQUFTO0FBQUEsWUFDVCxLQUFLO0FBQUEsVUFDUDtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssU0FBUyxJQUFJLE1BQU07QUFDMUIsaUJBQU8sRUFBRSxJQUFJLE9BQU8sU0FBUyxTQUFTLElBQUksSUFBSSxvQkFBb0IsS0FBSyxRQUFRO0FBQUEsUUFDakY7QUFDQSxhQUFLLFVBQVUsSUFBSTtBQUNuQixhQUFLLE9BQU87QUFDWixhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFdBQVc7QUFDaEIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CLEdBQUcsR0FBRyxXQUFXLEVBQUU7QUFDM0MsYUFBSyxnQkFBZ0IsR0FBRyxHQUFHLGVBQWUsU0FBUztBQUNuRCxhQUFLLDBCQUEwQjtBQUMvQixhQUFLLG1CQUFtQixJQUFJO0FBQzVCLGFBQUssbUJBQW1CO0FBQ3hCLGVBQU8sRUFBRSxJQUFJLE1BQU0sU0FBUyxpREFBaUQsS0FBSyxRQUFRLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDM0c7QUFFQSxVQUFJLFdBQVcsYUFBYTtBQUMxQixZQUFJLEtBQUssU0FBUyxhQUFhO0FBQzdCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsa0NBQWtDLEtBQUssUUFBUTtBQUFBLFFBQzlFO0FBQ0EsWUFDRSxLQUFLLFNBQVMsWUFDZCxLQUFLLFNBQVMsYUFDZCxLQUFLLFNBQVMsZUFDZDtBQUNBLGlCQUFPO0FBQUEsWUFDTCxJQUFJO0FBQUEsWUFDSixTQUFTO0FBQUEsWUFDVCxLQUFLO0FBQUEsVUFDUDtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssU0FBUyxJQUFJLE1BQU07QUFDMUIsaUJBQU8sRUFBRSxJQUFJLE9BQU8sU0FBUyxTQUFTLElBQUksSUFBSSxrQkFBa0IsS0FBSyxRQUFRO0FBQUEsUUFDL0U7QUFDQSxhQUFLLFVBQVUsSUFBSTtBQUNuQixhQUFLLE9BQU87QUFDWixhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFlBQVk7QUFDakIsYUFBSyxtQkFBbUIsR0FBRyxHQUFHLFdBQVcsRUFBRTtBQUMzQyxhQUFLLGdCQUFnQixHQUFHLEdBQUcsYUFBYSxTQUFTO0FBQ2pELGFBQUssMEJBQTBCO0FBQy9CLGFBQUssbUJBQW1CO0FBQ3hCLGVBQU8sRUFBRSxJQUFJLE1BQU0sU0FBUyw0QkFBNEIsS0FBSyxTQUFTLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDdkY7QUFFQSxVQUFJLFdBQVcsUUFBUTtBQUNyQixZQUFJLEtBQUssU0FBUyxRQUFRO0FBQ3hCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsMEJBQTBCLEtBQUssUUFBUTtBQUFBLFFBQ3RFO0FBQ0EsWUFBSSxLQUFLLFNBQVMsWUFBWSxLQUFLLFNBQVMsV0FBVztBQUNyRCxpQkFBTztBQUFBLFlBQ0wsSUFBSTtBQUFBLFlBQ0osU0FBUztBQUFBLFlBQ1QsS0FBSztBQUFBLFVBQ1A7QUFBQSxRQUNGO0FBQ0EsWUFBSSxLQUFLLFNBQVMsSUFBSSxNQUFNO0FBQzFCLGlCQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsU0FBUyxJQUFJLElBQUksa0JBQWtCLEtBQUssUUFBUTtBQUFBLFFBQy9FO0FBQ0EsYUFBSyxVQUFVLElBQUk7QUFDbkIsYUFBSyxPQUFPO0FBQ1osYUFBSyxXQUFXO0FBQ2hCLGFBQUssV0FBVztBQUNoQixhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssWUFBWTtBQUNqQixhQUFLLG1CQUFtQixHQUFHLEdBQUcsUUFBUSxFQUFFO0FBQ3hDLGFBQUssZ0JBQWdCLEdBQUcsR0FBRyxrQkFBZSxTQUFTO0FBQ25ELGFBQUssMEJBQTBCO0FBQy9CLGFBQUssbUJBQW1CO0FBQ3hCLGVBQU8sRUFBRSxJQUFJLE1BQU0sU0FBUyx1REFBdUQsS0FBSyxRQUFRLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDakg7QUFFQSxhQUFPLEVBQUUsSUFBSSxPQUFPLFNBQVMsZ0JBQWdCLEtBQUssUUFBUTtBQUFBLElBQzVEO0FBQUEsSUFFTyxnQkFBeUI7QUFDOUIsVUFBSSxLQUFLLGtCQUFrQixFQUFHLFFBQU87QUFDckMsYUFDRSxLQUFLLFFBQVEsZ0JBQWdCLEtBQzdCLEtBQUssUUFBUSxnQkFBZ0IsS0FDN0IsS0FBSyxtQkFDTCxLQUFLLFNBQVM7QUFBQSxJQUVsQjtBQUFBLElBRU8sc0JBQStCO0FBQ3BDLFVBQUksQ0FBQyxLQUFLLGNBQWMsRUFBRyxRQUFPO0FBQ2xDLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssVUFBVTtBQUVmLFVBQUksV0FBVztBQUNmLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLFdBQVcsR0FBRyxLQUFLO0FBQ2xELGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssUUFBUSxXQUFXLEdBQUcsS0FBSztBQUNsRCxnQkFBTSxJQUFJLEtBQUssS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUN4QixjQUFJLEVBQUUsWUFBWSxFQUFFLFVBQVU7QUFDNUIsY0FBRSxXQUFXO0FBQ2IsY0FBRSxXQUFXO0FBQ2IsY0FBRSxPQUFPLEtBQUssSUFBSSxFQUFFLE1BQU0sRUFBRTtBQUM1QixjQUFFLFlBQVk7QUFDZCxpQkFBSyxtQkFBbUIsR0FBRyxHQUFHLFVBQVUsRUFBRTtBQUMxQyxpQkFBSyxnQkFBZ0IsR0FBRyxHQUFHLGFBQWEsU0FBUztBQUNqRDtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFdBQUssbUJBQW1CLEtBQUs7QUFDN0IsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxLQUFLLE9BQU8sUUFBUTtBQUN6QixXQUFLO0FBQUEsUUFDSDtBQUFBLFFBQ0EsV0FBVyxJQUNQLDhCQUE4QixhQUFhLE1BQU0sUUFBUSxxQkFDekQsOEJBQThCLGFBQWE7QUFBQSxRQUMvQztBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sbUJBQXlCO0FBQzlCLFVBQUksS0FBSyxnQkFBaUI7QUFDMUIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSywwQkFBMEI7QUFDL0IsV0FBSyxLQUFLLE9BQU8sV0FBVztBQUM1QixXQUFLO0FBQUEsUUFDSDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVPLEtBQUssSUFBa0I7QUFDNUIsWUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLEdBQUc7QUFDaEMsV0FBSyxXQUFXO0FBR2hCLFVBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM1QixhQUFLLGtCQUFrQixLQUFLLElBQUksR0FBRyxLQUFLLGtCQUFrQixPQUFPO0FBQUEsTUFDbkU7QUFDQSxVQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3pCLGFBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsT0FBTztBQUFBLE1BQzdEO0FBQ0EsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxpQkFBaUI7QUFDdEIsWUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGVBQUssYUFBYTtBQUNsQixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxpQkFBaUI7QUFDeEIsYUFBSyxzQkFBc0I7QUFDM0IsYUFBSyx1QkFBdUI7QUFDNUIsWUFBSSxLQUFLLHVCQUF1QixHQUFHO0FBQ2pDLGVBQUssc0JBQXNCO0FBQzNCLGVBQUsscUJBQXFCO0FBQUEsUUFDNUI7QUFDQSxZQUFJLEtBQUssc0JBQXNCLEdBQUc7QUFDaEMsZUFBSyxrQkFBa0I7QUFDdkIsZUFBSyxxQkFBcUI7QUFDMUIsZUFBSztBQUNMLGVBQUssMEJBQTBCO0FBQy9CLGVBQUssS0FBSyxVQUFVLDhEQUF5RCxNQUFNO0FBQUEsUUFDckY7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLGtCQUFrQjtBQUN2QixZQUFJLEtBQUssa0JBQWtCLHFCQUFxQjtBQUM5QyxlQUFLLGlCQUFpQjtBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUdBLFVBQUksVUFBVTtBQUNkLFVBQUksV0FBVztBQUNmLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZ0JBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDeEIsWUFBRSxTQUFTLEVBQUUsYUFBYSxFQUFFLFFBQVEsS0FBSyxJQUFJLEdBQUcsVUFBVSxJQUFJO0FBQzlELGNBQUksRUFBRSxZQUFZLEdBQUc7QUFDbkIsY0FBRSxZQUFZLEtBQUssSUFBSSxHQUFHLEVBQUUsWUFBWSxVQUFVLEdBQUc7QUFBQSxVQUN2RDtBQUNBLHFCQUFXLEVBQUU7QUFDYixjQUFJLEVBQUUsT0FBTyxTQUFVLFlBQVcsRUFBRTtBQUdwQyxlQUFLLEVBQUUsWUFBWSxFQUFFLE9BQU8sU0FBUyxLQUFLLE9BQU8sSUFBSSxVQUFVLE1BQU07QUFDbkUsaUJBQUssbUJBQW1CLEdBQUcsR0FBRyxRQUFRLENBQUM7QUFBQSxVQUN6QztBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsV0FBSyxRQUFRLFVBQVUsV0FBVyxLQUFLLE9BQU8sS0FBSztBQUNuRCxXQUFLLFFBQVEsV0FBVztBQUd4QixXQUFLLFlBQVk7QUFDakIsVUFBSSxLQUFLLFlBQVksY0FBYztBQUNqQyxhQUFLLFlBQVk7QUFDakIsYUFBSyxtQkFBbUI7QUFDeEIsY0FBTSxPQUFPLEtBQUssYUFBYSxPQUFPO0FBQ3RDLGNBQU0sU0FBUyxLQUFLLE1BQU0sS0FBSyxRQUFRLGlCQUFpQixJQUFJO0FBQzVELGFBQUssVUFBVTtBQUdmLFlBQ0UsQ0FBQyxLQUFLLGNBQ04sS0FBSyxnQkFBZ0IsS0FDckIsS0FBSyxRQUFRLGVBQWUsTUFDNUIsS0FBSyxRQUFRLGtCQUFrQixHQUMvQjtBQUNBLGVBQUssYUFBYTtBQUNsQixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGVBQWU7QUFDcEIsZ0JBQU0sUUFBUTtBQUNkLGVBQUssVUFBVTtBQUNmLGVBQUssS0FBSyxPQUFPLE1BQU07QUFDdkIsZUFBSztBQUFBLFlBQ0g7QUFBQSxZQUNBLCtEQUErRCxLQUFLO0FBQUEsWUFDcEU7QUFBQSxVQUNGO0FBRUEsbUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMscUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsb0JBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDeEIsa0JBQUksRUFBRSxTQUFTLGVBQWUsRUFBRSxTQUFTLGNBQWM7QUFDckQsb0JBQUksS0FBSyxPQUFPLElBQUksTUFBTTtBQUN4Qix1QkFBSyxtQkFBbUIsR0FBRyxHQUFHLFdBQVcsQ0FBQztBQUFBLGdCQUM1QztBQUFBLGNBQ0Y7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFHQSxZQUNFLENBQUMsS0FBSyxtQkFDTixLQUFLLFFBQVEsZUFBZSxvQkFDNUIsS0FBSyxRQUFRLFdBQVcsYUFDeEIsS0FBSyxRQUFRLGFBQWEsZ0JBQzFCO0FBQ0EsZUFBSyxrQkFBa0I7QUFDdkIsZUFBSyxLQUFLLE9BQU8sU0FBUztBQUMxQixlQUFLLEtBQUssV0FBVyxLQUFLLE9BQU87QUFBQSxRQUNuQztBQUVBLGFBQUssS0FBSyxrQkFBa0IsS0FBSyxPQUFPO0FBQUEsTUFDMUM7QUFFQSxXQUFLLFlBQVksT0FBTztBQUN4QixXQUFLLFdBQVcsT0FBTztBQUN2QixXQUFLLGdCQUFnQixPQUFPO0FBQzVCLFdBQUssb0JBQW9CLE9BQU87QUFBQSxJQUNsQztBQUFBLElBRVEsdUJBQTZCO0FBQ25DLFlBQU0sZUFBdUIsQ0FBQztBQUM5QixZQUFNLFlBQW9CLENBQUM7QUFFM0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE1BQU0sS0FBSztBQUNsQyxnQkFBTSxJQUFJLEtBQUssS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUN4QixjQUNFLENBQUMsRUFBRSxZQUNILENBQUMsRUFBRSxhQUNGLEVBQUUsU0FBUyxnQkFBZ0IsRUFBRSxTQUFTLGlCQUFpQixFQUFFLFNBQVMsZ0JBQ25FLEVBQUUsUUFBUSxvQkFDVjtBQUNBLHlCQUFhLEtBQUssQ0FBQztBQUFBLFVBQ3JCO0FBQ0EsY0FDRSxDQUFDLEVBQUUsYUFDRixFQUFFLFNBQVMsVUFBVSxFQUFFLFNBQVMsY0FDakMsQ0FBQyxFQUFFLFlBQ0gsRUFBRSxRQUFRLGtCQUNWO0FBQ0Esc0JBQVUsS0FBSyxDQUFDO0FBQUEsVUFDbEI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFVBQUksWUFBWTtBQUNoQixVQUFJLGFBQWEsU0FBUyxLQUFLLEtBQUssUUFBUSxnQkFBZ0IsR0FBRztBQUU3RCxxQkFBYSxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsT0FBTyxFQUFFLElBQUk7QUFDM0MsY0FBTSxTQUFTLGFBQWEsQ0FBQztBQUM3QixlQUFPLFdBQVc7QUFDbEIsYUFBSyxnQkFBZ0IsT0FBTyxHQUFHLE9BQU8sR0FBRyxhQUFhLFNBQVM7QUFDL0QsYUFBSyxtQkFBbUIsT0FBTyxHQUFHLE9BQU8sR0FBRyxRQUFRLENBQUM7QUFDckQsb0JBQVk7QUFBQSxNQUNkO0FBRUEsVUFBSSxVQUFVLFNBQVMsS0FBSyxLQUFLLFFBQVEsZ0JBQWdCLEdBQUc7QUFDMUQsa0JBQVUsS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLE9BQU8sRUFBRSxJQUFJO0FBQ3hDLGNBQU0sT0FBTyxVQUFVLENBQUM7QUFDeEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssZ0JBQWdCLEtBQUssR0FBRyxLQUFLLEdBQUcsa0JBQWtCLFNBQVM7QUFDaEUsYUFBSyxtQkFBbUIsS0FBSyxHQUFHLEtBQUssR0FBRyxRQUFRLENBQUM7QUFDakQsb0JBQVk7QUFBQSxNQUNkO0FBRUEsVUFBSSxXQUFXO0FBQ2IsYUFBSyxLQUFLLE9BQU8sVUFBVTtBQUMzQixhQUFLLG1CQUFtQjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLElBRU8sNEJBQWtDO0FBQ3ZDLFlBQU0sVUFBVSxxQkFBcUIsS0FBSyxrQkFBa0IsbUJBQW1CO0FBRS9FLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZ0JBQU0sT0FBTyxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDM0IsY0FBSSxPQUFPLFVBQVUsaUJBQWlCLEtBQUssSUFBSTtBQUMvQyxjQUFJLEtBQUssU0FBVSxTQUFRO0FBQzNCLGNBQUksS0FBSyxTQUFVLFNBQVE7QUFHM0IsY0FBSSxZQUFZO0FBQ2hCLG1CQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsTUFBTTtBQUMvQixxQkFBUyxLQUFLLElBQUksTUFBTSxHQUFHLE1BQU07QUFDL0Isa0JBQUksT0FBTyxLQUFLLE9BQU8sRUFBRztBQUMxQixvQkFBTSxPQUFPLEtBQUssSUFBSSxFQUFFLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDdkMsa0JBQUksT0FBTyxFQUFHO0FBQ2Qsb0JBQU0sS0FBSyxJQUFJO0FBQ2Ysb0JBQU0sS0FBSyxJQUFJO0FBQ2Ysa0JBQUksQ0FBQyxLQUFLLFNBQVMsSUFBSSxFQUFFLEVBQUc7QUFDNUIsb0JBQU0sS0FBSyxLQUFLLEtBQUssRUFBRSxFQUFFLEVBQUU7QUFFM0Isa0JBQUksR0FBRyxTQUFTLFFBQVE7QUFDdEIsNkJBQWEsU0FBUyxJQUFJLE9BQU87QUFBQSxjQUNuQyxXQUFXLEdBQUcsU0FBUyxXQUFXO0FBQ2hDLDZCQUFhLFNBQVMsSUFBSSxNQUFNO0FBQUEsY0FDbEMsV0FBVyxHQUFHLFNBQVMsUUFBUTtBQUM3Qiw2QkFBYSxTQUFTLElBQUksT0FBTztBQUFBLGNBQ25DLFdBQVcsR0FBRyxTQUFTLGdCQUFnQixDQUFDLEdBQUcsVUFBVTtBQUNuRCw2QkFBYSxTQUFTLElBQUksT0FBTztBQUFBLGNBQ25DO0FBQ0Esa0JBQUksR0FBRyxZQUFZLFNBQVMsR0FBRztBQUM3Qiw2QkFBYTtBQUFBLGNBQ2Y7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUdBLHNCQUFZLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxHQUFLLFNBQVMsQ0FBQztBQUNwRCxlQUFLLGFBQWEsS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU0sT0FBTyxTQUFTLENBQUM7QUFBQSxRQUNuRTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFTyxtQkFBbUIscUJBQW9DO0FBQzVELFlBQU0sV0FBbUIsQ0FBQztBQUMxQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGdCQUFNLElBQUksS0FBSyxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQ3hCLFlBQUUsWUFBWTtBQUNkLGNBQUksRUFBRSxTQUFTLFVBQVcsVUFBUyxLQUFLLENBQUM7QUFBQSxRQUMzQztBQUFBLE1BQ0Y7QUFFQSxZQUFNLFNBQXdCLENBQUM7QUFDL0IsWUFBTSxhQUFhLG9CQUFJLElBQVk7QUFFbkMsZUFBUyxJQUFJLEdBQUcsSUFBSSxTQUFTLFFBQVEsS0FBSztBQUN4QyxjQUFNLFFBQVEsU0FBUyxDQUFDO0FBRXhCLGNBQU0sVUFBVSxvQkFBSSxJQUFZO0FBQ2hDLGNBQU0sU0FBUyxvQkFBSSxJQUE4QjtBQUNqRCxjQUFNLFFBQXFCLENBQUMsRUFBRSxHQUFHLE1BQU0sR0FBRyxHQUFHLE1BQU0sRUFBRSxDQUFDO0FBQ3RELGNBQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxJQUFJLE1BQU0sQ0FBQztBQUN0QyxnQkFBUSxJQUFJLFFBQVE7QUFDcEIsZUFBTyxJQUFJLFVBQVUsSUFBSTtBQUV6QixjQUFNLGVBQXVCLENBQUM7QUFFOUIsZUFBTyxNQUFNLFNBQVMsR0FBRztBQUN2QixnQkFBTSxNQUFNLE1BQU0sTUFBTTtBQUN4QixnQkFBTSxPQUFPO0FBQUEsWUFDWCxDQUFDLEdBQUcsQ0FBQztBQUFBLFlBQ0wsQ0FBQyxJQUFJLENBQUM7QUFBQSxZQUNOLENBQUMsR0FBRyxDQUFDO0FBQUEsWUFDTCxDQUFDLEdBQUcsRUFBRTtBQUFBLFVBQ1I7QUFDQSxxQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLE1BQU07QUFDM0Isa0JBQU0sS0FBSyxJQUFJLElBQUk7QUFDbkIsa0JBQU0sS0FBSyxJQUFJLElBQUk7QUFDbkIsZ0JBQUksQ0FBQyxLQUFLLFNBQVMsSUFBSSxFQUFFLEVBQUc7QUFDNUIsa0JBQU0sTUFBTSxHQUFHLEVBQUUsSUFBSSxFQUFFO0FBQ3ZCLGdCQUFJLFFBQVEsSUFBSSxHQUFHLEVBQUc7QUFDdEIsa0JBQU0sS0FBSyxLQUFLLEtBQUssRUFBRSxFQUFFLEVBQUU7QUFDM0IsZ0JBQUksQ0FBQyxLQUFLLFdBQVcsRUFBRSxFQUFHO0FBQzFCLG9CQUFRLElBQUksR0FBRztBQUNmLG1CQUFPLElBQUksS0FBSyxHQUFHO0FBQ25CLGdCQUFJLEdBQUcsU0FBUyxXQUFXO0FBQ3pCLDJCQUFhLEtBQUssRUFBRTtBQUFBLFlBQ3RCO0FBQ0Esa0JBQU0sS0FBSyxFQUFFLEdBQUcsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQUFBLFVBQzdCO0FBQUEsUUFDRjtBQUVBLFlBQUksYUFBYSxTQUFTLEdBQUc7QUFDM0IsZ0JBQU0sWUFBWTtBQUVsQixnQkFBTSxTQUFTLGFBQWEsYUFBYSxTQUFTLENBQUM7QUFDbkQsaUJBQU8sWUFBWTtBQUNuQixnQkFBTSxTQUNKLE1BQU0sSUFBSSxNQUFNLE1BQU0sSUFBSSxPQUFPLElBQUksTUFBTSxPQUFPLElBQzlDLEdBQUcsTUFBTSxDQUFDLElBQUksTUFBTSxDQUFDLElBQUksT0FBTyxDQUFDLElBQUksT0FBTyxDQUFDLEtBQzdDLEdBQUcsT0FBTyxDQUFDLElBQUksT0FBTyxDQUFDLElBQUksTUFBTSxDQUFDLElBQUksTUFBTSxDQUFDO0FBQ25ELGNBQUksQ0FBQyxXQUFXLElBQUksTUFBTSxHQUFHO0FBQzNCLHVCQUFXLElBQUksTUFBTTtBQUVyQixrQkFBTSxPQUFvQixDQUFDO0FBQzNCLGdCQUFJLE9BQXlCLEVBQUUsR0FBRyxPQUFPLEdBQUcsR0FBRyxPQUFPLEVBQUU7QUFDeEQsbUJBQU8sTUFBTTtBQUNYLG1CQUFLLEtBQUssSUFBSTtBQUNkLHFCQUFPLE9BQU8sSUFBSSxHQUFHLEtBQUssQ0FBQyxJQUFJLEtBQUssQ0FBQyxFQUFFLEtBQUs7QUFBQSxZQUM5QztBQUNBLGlCQUFLLFFBQVE7QUFDYixnQkFBSSxLQUFLLFVBQVUsR0FBRztBQUNwQixxQkFBTyxLQUFLLElBQUk7QUFBQSxZQUNsQjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFlBQU0sZUFBZSxPQUFPLE1BQU0sR0FBRyxDQUFDO0FBQ3RDLFdBQUssUUFBUSxhQUFhLElBQUksQ0FBQyxNQUFNLFNBQVM7QUFBQSxRQUM1QyxJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQSxVQUFXLE1BQU0sT0FBUSxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsQ0FBQztBQUFBLFFBQ3BELFdBQVcsTUFBTSxNQUFNLElBQUksSUFBSTtBQUFBLFFBQy9CLE9BQU8sTUFBTyxNQUFNLElBQUs7QUFBQSxRQUN6QixTQUFTO0FBQUEsUUFDVCxPQUFPLFlBQVksTUFBTSxZQUFZLE1BQU07QUFBQSxNQUM3QyxFQUFFO0FBRUYsWUFBTSxpQkFBaUIsU0FBUyxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRTtBQUMzRCxVQUFJLHVCQUF1QixpQkFBaUIsS0FBSyx5QkFBeUIsa0JBQWtCLEdBQUc7QUFDN0YsYUFBSyxLQUFLLE9BQU8sV0FBVztBQUM1QixhQUFLO0FBQUEsVUFDSDtBQUFBLFVBQ0EsMkJBQTJCLEtBQUssTUFBTSxNQUFNLGlCQUFpQixLQUFLLE1BQU0sU0FBUyxJQUFJLE1BQU0sRUFBRTtBQUFBLFVBQzdGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxXQUFLLHdCQUF3QjtBQUFBLElBQy9CO0FBQUEsSUFFUSxZQUFZLElBQWtCO0FBQ3BDLGlCQUFXLFFBQVEsS0FBSyxPQUFPO0FBQzdCLFlBQUksS0FBSyxLQUFLLFNBQVMsRUFBRztBQUUxQixZQUFJLFlBQVk7QUFDaEIsbUJBQVcsTUFBTSxLQUFLLE1BQU07QUFDMUIsY0FBSSxLQUFLLEtBQUssR0FBRyxDQUFDLEVBQUUsR0FBRyxDQUFDLEVBQUUsVUFBVTtBQUNsQyx3QkFBWTtBQUNaO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFDQSxhQUFLLFVBQVU7QUFDZixZQUFJLEtBQUssUUFBUztBQUVsQixhQUFLLFlBQVksS0FBSyxZQUFZLEtBQUssUUFBUTtBQUMvQyxjQUFNLFNBQVMsS0FBSyxLQUFLLFNBQVM7QUFDbEMsWUFBSSxLQUFLLFlBQVksUUFBUTtBQUMzQixlQUFLLFdBQVc7QUFDaEIsZUFBSyxZQUFZO0FBQUEsUUFDbkIsV0FBVyxLQUFLLFlBQVksR0FBRztBQUM3QixlQUFLLFdBQVc7QUFDaEIsZUFBSyxZQUFZO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssT0FBTyxDQUFDO0FBQ2IsWUFBTSxZQUF5QixDQUFDO0FBQ2hDLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsY0FBSSxLQUFLLGtCQUFrQixLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUMsQ0FBQyxHQUFHO0FBQzNDLHNCQUFVLEtBQUssRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUFBLFVBQ3pCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxlQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sVUFBVSxTQUFTLEdBQUcsS0FBSztBQUNuRCxjQUFNLEtBQUssVUFBVyxJQUFJLElBQUssVUFBVSxNQUFNO0FBQy9DLGFBQUssV0FBVyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxXQUFXLEdBQVcsR0FBaUI7QUFDN0MsWUFBTSxLQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUNyQyxVQUFJLEdBQUcsV0FBVyxFQUFHO0FBQ3JCLFlBQU0sT0FBTyxHQUFHLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxHQUFHLE1BQU0sQ0FBQztBQUNyRCxXQUFLLEtBQUssS0FBSztBQUFBLFFBQ2IsSUFBSSxLQUFLO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBLElBQUksS0FBSztBQUFBLFFBQ1QsSUFBSSxLQUFLO0FBQUEsUUFDVCxVQUFVLEtBQUssT0FBTztBQUFBLFFBQ3RCLE9BQU8sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQzlCLE9BQU8sV0FBVyxLQUFLLGVBQWUsV0FBVyxNQUFNO0FBQUEsUUFDdkQsU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLGlCQUFpQixHQUFXLEdBQXdCO0FBQzFELFlBQU0sTUFBbUIsQ0FBQztBQUMxQixZQUFNLE9BQU87QUFBQSxRQUNYLENBQUMsR0FBRyxDQUFDO0FBQUEsUUFDTCxDQUFDLElBQUksQ0FBQztBQUFBLFFBQ04sQ0FBQyxHQUFHLENBQUM7QUFBQSxRQUNMLENBQUMsR0FBRyxFQUFFO0FBQUEsTUFDUjtBQUNBLGlCQUFXLENBQUMsSUFBSSxFQUFFLEtBQUssTUFBTTtBQUMzQixjQUFNLEtBQUssSUFBSTtBQUNmLGNBQU0sS0FBSyxJQUFJO0FBQ2YsWUFBSSxLQUFLLFNBQVMsSUFBSSxFQUFFLEtBQUssS0FBSyxrQkFBa0IsS0FBSyxLQUFLLEVBQUUsRUFBRSxFQUFFLENBQUMsR0FBRztBQUN0RSxjQUFJLEtBQUssRUFBRSxHQUFHLElBQUksR0FBRyxHQUFHLENBQUM7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsV0FBVyxJQUFrQjtBQUVuQyxZQUFNLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFPLEtBQUssUUFBUSxZQUFZLE1BQU8sRUFBRSxDQUFDO0FBQy9FLFVBQUksS0FBSyxLQUFLLFNBQVMsYUFBYTtBQUNsQyxhQUFLLEtBQUssU0FBUztBQUFBLE1BQ3JCLFdBQVcsS0FBSyxLQUFLLFNBQVMsZUFBZSxLQUFLLE9BQU8sSUFBSSxLQUFLLEdBQUc7QUFFbkUsaUJBQVMsUUFBUSxHQUFHLFFBQVEsR0FBRyxTQUFTO0FBQ3RDLGdCQUFNLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssSUFBSTtBQUMvQyxnQkFBTSxLQUFLLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLElBQUk7QUFDL0MsY0FBSSxLQUFLLGtCQUFrQixLQUFLLEtBQUssRUFBRSxFQUFFLEVBQUUsQ0FBQyxHQUFHO0FBQzdDLGlCQUFLLFdBQVcsSUFBSSxFQUFFO0FBQ3RCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsZUFBUyxJQUFJLEtBQUssS0FBSyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDOUMsY0FBTSxNQUFNLEtBQUssS0FBSyxDQUFDO0FBQ3ZCLFlBQUksQ0FBQyxLQUFLLGtCQUFrQixLQUFLLEtBQUssSUFBSSxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUMsR0FBRztBQUNwRCxlQUFLLEtBQUssT0FBTyxHQUFHLENBQUM7QUFDckI7QUFBQSxRQUNGO0FBR0EsWUFBSSxVQUFVLEtBQUssUUFBUSxnQkFBZ0IsS0FBSyxLQUFLLG9CQUFvQixJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ3JGLFlBQUksSUFBSSxRQUFTO0FBRWpCLFlBQUksWUFBWSxJQUFJLFFBQVE7QUFDNUIsWUFBSSxJQUFJLFlBQVksR0FBRztBQUNyQixnQkFBTSxRQUFRLElBQUk7QUFDbEIsZ0JBQU0sUUFBUSxJQUFJO0FBQ2xCLGNBQUksSUFBSSxJQUFJO0FBQ1osY0FBSSxJQUFJLElBQUk7QUFDWixjQUFJLFdBQVc7QUFDZixnQkFBTSxNQUFNLEtBQUssaUJBQWlCLElBQUksR0FBRyxJQUFJLENBQUM7QUFDOUMsY0FBSSxJQUFJLFdBQVcsR0FBRztBQUNwQixpQkFBSyxLQUFLLE9BQU8sR0FBRyxDQUFDO0FBQ3JCO0FBQUEsVUFDRjtBQUVBLGdCQUFNLFVBQVUsSUFBSSxPQUFPLENBQUMsTUFBTSxFQUFFLE1BQU0sU0FBUyxFQUFFLE1BQU0sS0FBSztBQUNoRSxnQkFBTSxPQUFPLFFBQVEsU0FBUyxJQUFJLFVBQVU7QUFDNUMsZ0JBQU0sT0FBTyxLQUFLLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLE1BQU0sQ0FBQztBQUN6RCxjQUFJLEtBQUssS0FBSztBQUNkLGNBQUksS0FBSyxLQUFLO0FBQUEsUUFDaEI7QUFHQSxZQUFJLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUM1QixnQkFBTSxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDMUMsZ0JBQU0sS0FBSyxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzFDLGVBQUssVUFBVSxLQUFLO0FBQUEsWUFDbEIsR0FBRztBQUFBLFlBQ0gsR0FBRztBQUFBLFlBQ0gsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsWUFDNUIsSUFBSSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsWUFDM0IsTUFBTTtBQUFBLFlBQ04sU0FBUztBQUFBLFlBQ1QsTUFBTTtBQUFBLFlBQ04sT0FBTztBQUFBLFlBQ1AsTUFBTTtBQUFBLFVBQ1IsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsb0JBQW9CLEdBQVcsR0FBb0I7QUFDekQsZUFBUyxLQUFLLElBQUksTUFBTSxHQUFHLE1BQU07QUFDL0IsaUJBQVMsS0FBSyxJQUFJLE1BQU0sR0FBRyxNQUFNO0FBQy9CLGdCQUFNLElBQUksS0FBSyxRQUFRLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDckMsY0FBSSxLQUFLLEVBQUUsU0FBVSxRQUFPO0FBQUEsUUFDOUI7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHFCQUEyQjtBQUNoQyxVQUFJLFVBQVU7QUFDZCxVQUFJLFdBQVc7QUFDZixVQUFJLGVBQWU7QUFDbkIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksZ0JBQWdCO0FBQ3BCLFVBQUksZ0JBQWdCO0FBQ3BCLFVBQUksZ0JBQWdCO0FBQ3BCLFVBQUksZ0JBQWdCO0FBQ3BCLFVBQUksa0JBQWtCO0FBQ3RCLFVBQUksbUJBQW1CO0FBQ3ZCLFVBQUksb0JBQW9CO0FBRXhCLFlBQU0seUJBQXNDLENBQUM7QUFDN0MsWUFBTSxhQUEwQixDQUFDO0FBRWpDLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsaUJBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLEtBQUs7QUFDbEMsZ0JBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDeEIscUJBQVcsRUFBRTtBQUNiLGNBQUksRUFBRSxPQUFPLFNBQVUsWUFBVyxFQUFFO0FBQ3BDLGNBQUksRUFBRSxTQUFTLFVBQVc7QUFDMUIsY0FBSSxFQUFFLFNBQVMsUUFBUTtBQUNyQjtBQUNBLHVCQUFXLEtBQUssRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUFBLFVBQzFCO0FBQ0EsY0FBSSxFQUFFLFNBQVU7QUFDaEIsY0FBSSxFQUFFLFNBQVU7QUFDaEIsY0FBSSxFQUFFLFNBQVU7QUFDaEIsY0FBSSxFQUFFLFNBQVMsWUFBYTtBQUM1QixjQUFJLEVBQUUsU0FBUyxhQUFjO0FBQzdCLGNBQUksRUFBRSxTQUFTLGNBQWU7QUFDOUIsY0FBSSxFQUFFLFNBQVMsYUFBYSxFQUFFLFdBQVc7QUFDdkM7QUFDQSxtQ0FBdUIsS0FBSyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsVUFDdEM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFVBQUksaUJBQWlCO0FBQ3JCLFVBQUksaUJBQWlCO0FBQ3JCLFVBQUksY0FBYztBQUVsQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLO0FBQ2xDLGdCQUFNLElBQUksS0FBSyxLQUFLLENBQUMsRUFBRSxDQUFDO0FBQ3hCLGNBQUksRUFBRSxTQUFTLGdCQUFnQixFQUFFLFNBQVMsaUJBQWlCLEVBQUUsU0FBUyxhQUFhO0FBQ2pGO0FBQ0EsZ0JBQ0UsdUJBQXVCO0FBQUEsY0FDckIsQ0FBQyxNQUFNLEtBQUssSUFBSSxFQUFFLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxFQUFFLElBQUksQ0FBQyxLQUFLO0FBQUEsWUFDbEQsR0FDQTtBQUNBO0FBQUEsWUFDRjtBQUNBLGdCQUFJLFdBQVcsS0FBSyxDQUFDLE1BQU0sS0FBSyxJQUFJLEVBQUUsSUFBSSxDQUFDLElBQUksS0FBSyxJQUFJLEVBQUUsSUFBSSxDQUFDLEtBQUssQ0FBQyxHQUFHO0FBQ3RFO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFlBQU0sZUFBZSxpQkFBaUIsSUFBSSxpQkFBaUIsaUJBQWlCO0FBQzVFLFlBQU0sWUFBWSxpQkFBaUIsSUFBSSxjQUFjLGlCQUFpQjtBQUV0RSxZQUFNLGNBQWMsS0FBSyxNQUFNLE9BQU8sQ0FBQyxPQUFPLENBQUMsR0FBRyxPQUFPLEVBQUU7QUFHM0QsWUFBTSxVQUNKLEtBQ0EsZUFBZSxLQUNmLFlBQVksS0FDWixLQUFLLElBQUksSUFBSSxnQkFBZ0IsQ0FBRyxJQUNoQyxLQUFLLElBQUksSUFBSSxvQkFBb0IsR0FBRyxJQUNwQyxLQUFLLElBQUksR0FBRyxZQUFZLEdBQUcsSUFDM0IsZUFBZSxPQUNmLGdCQUFnQixNQUNoQixnQkFBZ0I7QUFDbEIsWUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxPQUFPLENBQUMsQ0FBQztBQUdsRSxZQUFNLFVBQ0osS0FDQSxlQUFlLE9BQ2YsZUFBZSxLQUNmLGNBQWMsTUFDZCxnQkFBZ0IsTUFDaEIsWUFBWSxNQUNaLGdCQUFnQixNQUNoQixnQkFBZ0I7QUFDbEIsWUFBTSxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLEtBQUssTUFBTSxPQUFPLENBQUMsQ0FBQztBQUcvRCxZQUFNLGFBQ0osS0FDQSxlQUFlLEtBQ2YsY0FBYyxNQUNkLGdCQUFnQixPQUNoQixlQUFlLE9BQ2YsZ0JBQWdCLE1BQ2hCLGdCQUFnQjtBQUNsQixZQUFNLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxNQUFNLFVBQVUsQ0FBQyxDQUFDO0FBRXBFLFlBQU0sYUFDSixtQkFBbUIsS0FBSyxnQkFBZ0IsS0FBSyxrQkFBa0I7QUFHakUsWUFBTSxrQkFDSixrQkFBa0IsSUFBSSxnQkFBZ0IsS0FBSyxtQkFBbUI7QUFDaEUsWUFBTSxZQUFZLEtBQUssTUFBTSxjQUFjLElBQUk7QUFDL0MsWUFBTSxlQUFlLGNBQWM7QUFDbkMsWUFBTSxnQkFBZ0IsZ0JBQWdCLEtBQUssZ0JBQWdCO0FBQzNELFlBQU0saUJBQWlCLEtBQUs7QUFBQSxRQUMxQjtBQUFBLFFBQ0Esa0JBQWtCLFlBQVksZUFBZTtBQUFBLE1BQy9DO0FBRUEsV0FBSyxVQUFVO0FBQUEsUUFDYixRQUFRLEtBQUssTUFBTSxLQUFLLE1BQU07QUFBQSxRQUM5QixTQUFTLFdBQVcsS0FBSyxPQUFPLEtBQUs7QUFBQSxRQUNyQztBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFTyxtQkFDTCxJQUNBLElBQ0EsTUFDQSxPQUNNO0FBQ04sWUFBTSxVQUE4QztBQUFBLFFBQ2xELE9BQU8sQ0FBQyxXQUFXLFNBQVM7QUFBQSxRQUM1QixTQUFTLENBQUMsV0FBVyxXQUFXLFNBQVM7QUFBQSxRQUN6QyxNQUFNLENBQUMsV0FBVyxXQUFXLFNBQVM7QUFBQSxRQUN0QyxNQUFNLENBQUMsV0FBVyxXQUFXLFNBQVM7QUFBQSxRQUN0QyxRQUFRLENBQUMsV0FBVyxXQUFXLFNBQVM7QUFBQSxNQUMxQztBQUNBLFlBQU0sU0FBUyxRQUFRLElBQUk7QUFDM0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQ2hDLEdBQUcsTUFBTSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDaEMsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDNUIsSUFBSSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDM0IsTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDN0IsU0FBUztBQUFBLFVBQ1QsTUFBTSxTQUFTLFNBQVMsTUFBTSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDbEQsT0FBTyxPQUFPLElBQUksT0FBTyxNQUFNO0FBQUEsVUFDL0I7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRU8sZ0JBQWdCLElBQVksSUFBWSxNQUFjLE9BQXFCO0FBQ2hGLFdBQUssY0FBYyxLQUFLO0FBQUEsUUFDdEIsSUFBSTtBQUFBLFFBQ0osSUFBSTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsUUFDQSxNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsTUFDWCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZ0JBQWdCLElBQWtCO0FBQ3hDLGVBQVMsSUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ25ELGNBQU0sSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUMxQixVQUFFLFFBQVE7QUFDVixZQUFJLEVBQUUsUUFBUSxHQUFHO0FBQ2YsZUFBSyxVQUFVLE9BQU8sR0FBRyxDQUFDO0FBQzFCO0FBQUEsUUFDRjtBQUNBLFVBQUUsS0FBSyxFQUFFLEtBQUssS0FBSztBQUNuQixVQUFFLEtBQUssRUFBRSxLQUFLLEtBQUs7QUFBQSxNQUNyQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixJQUFrQjtBQUM1QyxlQUFTLElBQUksS0FBSyxjQUFjLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUN2RCxjQUFNLElBQUksS0FBSyxjQUFjLENBQUM7QUFDOUIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsR0FBRztBQUNmLGVBQUssY0FBYyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQ2hDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUM3bUNBLE1BQU0sWUFBb0M7QUFBQSxJQUN4QyxNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxNQUFNO0FBQUEsSUFDTixXQUFXO0FBQUEsSUFDWCxVQUFVO0FBQUEsSUFDVixRQUFRO0FBQUEsRUFDVjtBQUVPLE1BQU0sZUFBTixNQUFtQjtBQUFBLElBOEJ4QixZQUFvQixJQUFpQjtBQUFqQjtBQUNsQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxhQUFhO0FBQUEsSUFDcEI7QUFBQSxJQUhvQjtBQUFBLElBN0JaLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQ2hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUV0RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxVQUFVLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDakQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBRWxELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDeEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBRXRELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBRTlDLGNBQWMsb0JBQUksSUFBK0I7QUFBQSxJQUNqRCxnQkFBK0I7QUFBQSxJQU8vQixnQkFBc0I7QUFDNUIsV0FBSyxTQUFTLFlBQVk7QUFDMUIsaUJBQVcsUUFBUSxPQUFPO0FBQ3hCLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxRQUFRLE9BQU8sS0FBSztBQUN4QixZQUFJLFFBQVEsR0FBRyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksTUFBTSxLQUFLLE1BQU0sTUFBTSxLQUFLLFdBQVc7QUFDOUUsWUFBSSxZQUFZO0FBQUEsaUNBQ1csS0FBSyxNQUFNO0FBQUEsVUFDbEMsVUFBVSxLQUFLLEVBQUUsQ0FBQztBQUFBLGtDQUNNLEtBQUssU0FBUztBQUFBLG1DQUNiLEtBQUssSUFBSTtBQUFBO0FBRXRDLFlBQUksaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsYUFBYSxLQUFLLEVBQUUsQ0FBQztBQUNqRSxhQUFLLFNBQVMsWUFBWSxHQUFHO0FBQzdCLGFBQUssWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHO0FBQUEsTUFDbkM7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixlQUFTLGVBQWUsV0FBVyxFQUFHLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLFFBQVEsQ0FBQztBQUN2RixXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsZ0JBQWdCLENBQUM7QUFDekUsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGFBQWEsQ0FBQztBQUNwRSxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsYUFBYSxDQUFDO0FBQ25FLGVBQVMsZUFBZSxXQUFXLEVBQUcsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsUUFBUSxDQUFDO0FBQ3ZGLFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxVQUFVLENBQUM7QUFDbkUsZUFBUyxlQUFlLGFBQWEsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxTQUFTLENBQUM7QUFDMUYsZUFBUyxlQUFlLGNBQWMsRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxVQUFVLENBQUM7QUFDNUYsZUFBUyxlQUFlLFlBQVksRUFBRyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxTQUFTLENBQUM7QUFDekYsZUFBUyxlQUFlLGNBQWMsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZFLGFBQUssYUFBYSxVQUFVLE9BQU8sU0FBUztBQUM1QyxhQUFLLEdBQUcsa0JBQWtCO0FBQUEsTUFDNUIsQ0FBQztBQUNELGVBQVMsZUFBZSxjQUFjLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN2RSxhQUFLLGFBQWEsVUFBVSxPQUFPLFNBQVM7QUFDNUMsYUFBSyxHQUFHLFFBQVE7QUFBQSxNQUNsQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sZUFBcUI7QUFDMUIsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssU0FBUyxVQUFVLE9BQU8sWUFBWTtBQUMzQyxXQUFLLFVBQVUsVUFBVSxPQUFPLFlBQVk7QUFBQSxJQUM5QztBQUFBLElBRU8sWUFBWSxLQUEyQjtBQUM1QyxlQUFTLGVBQWUsUUFBUSxFQUFHLGNBQWMsR0FBRyxJQUFJLFFBQVEsUUFBUSxRQUFRLENBQUMsQ0FBQztBQUNsRixlQUFTLGVBQWUsUUFBUSxFQUFHLGNBQWMsR0FBRyxJQUFJLFFBQVEsV0FBVztBQUMzRSxlQUFTLGVBQWUsUUFBUSxFQUFHLGNBQWMsR0FBRyxJQUFJLFFBQVEsU0FBUztBQUN6RSxlQUFTLGVBQWUsU0FBUyxFQUFHLGNBQWMsR0FBRyxJQUFJLFFBQVEsV0FBVztBQUM1RSxXQUFLLGFBQWEsVUFBVSxJQUFJLFNBQVM7QUFBQSxJQUMzQztBQUFBLElBRU8sZ0JBQWdCLFFBQXNCO0FBQzNDLGlCQUFXLENBQUMsSUFBSSxHQUFHLEtBQUssS0FBSyxhQUFhO0FBQ3hDLFlBQUksVUFBVSxPQUFPLFlBQVksT0FBTyxNQUFNO0FBQUEsTUFDaEQ7QUFDQSxZQUFNLE1BQU0sU0FBUyxNQUFNO0FBQzNCLFdBQUssYUFBYSxZQUFZLFdBQVcsSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJLG1CQUFnQixJQUFJLFdBQVc7QUFBQSxJQUNoRztBQUFBLElBRU8saUJBQWlCLFFBQXVCO0FBQzdDLFdBQUssV0FBVyxVQUFVLE9BQU8sVUFBVSxNQUFNO0FBQ2pELFdBQUssY0FBYyxVQUFVLE9BQU8sV0FBVyxNQUFNO0FBQ3JELFdBQUssV0FBVyxjQUFjLFNBQVMsNEJBQXFCO0FBQUEsSUFDOUQ7QUFBQSxJQUVPLFNBQVMsT0FBcUI7QUFDbkMsVUFBSSxVQUFVLEdBQUc7QUFDZixhQUFLLFNBQVMsY0FBYztBQUM1QixhQUFLLFNBQVMsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUN6QyxXQUFXLFVBQVUsR0FBRztBQUN0QixhQUFLLFNBQVMsY0FBYztBQUM1QixhQUFLLFNBQVMsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUN0QyxPQUFPO0FBQ0wsYUFBSyxTQUFTLGNBQWM7QUFDNUIsYUFBSyxTQUFTLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDdEM7QUFBQSxJQUNGO0FBQUEsSUFFTyxTQUFTLE9BQXNCO0FBQ3BDLFdBQUssUUFBUSxjQUFjLFFBQVEsY0FBTztBQUFBLElBQzVDO0FBQUEsSUFFTyxXQUFXLFNBQWlCLE9BQWdDLFFBQWM7QUFDL0UsV0FBSyxZQUFZLGNBQWM7QUFDL0IsV0FBSyxZQUFZLFlBQVksUUFBUSxTQUFTLFNBQVMsS0FBSyxJQUFJO0FBQ2hFLFVBQUksS0FBSyxrQkFBa0IsS0FBTSxRQUFPLGFBQWEsS0FBSyxhQUFhO0FBQ3ZFLFdBQUssZ0JBQWdCLE9BQU8sV0FBVyxNQUFNO0FBQzNDLGFBQUssWUFBWSxVQUFVLE9BQU8sTUFBTTtBQUFBLE1BQzFDLEdBQUcsSUFBSTtBQUFBLElBQ1Q7QUFBQSxJQUVPLGtCQUFrQixNQUFtQixRQUFzQjtBQUNoRSxVQUFJLENBQUMsTUFBTTtBQUNULGNBQU0sTUFBTSxTQUFTLE1BQU07QUFDM0IsYUFBSyxhQUFhLFlBQVksV0FBVyxJQUFJLElBQUksTUFBTSxJQUFJLElBQUksbUJBQWdCLElBQUksV0FBVztBQUM5RjtBQUFBLE1BQ0Y7QUFDQSxZQUFNLGNBQXdCLENBQUM7QUFDL0IsVUFBSSxLQUFLLFNBQVUsYUFBWSxLQUFLLFdBQVc7QUFDL0MsVUFBSSxLQUFLLFVBQVcsYUFBWSxLQUFLLGVBQWU7QUFDcEQsVUFBSSxLQUFLLFNBQVUsYUFBWSxLQUFLLGlCQUFZO0FBQ2hELFVBQUksS0FBSyxTQUFVLGFBQVksS0FBSyx5QkFBa0I7QUFDdEQsWUFBTSxZQUFZLFlBQVksU0FBUyxJQUFJLFNBQU0sWUFBWSxLQUFLLElBQUksQ0FBQyxLQUFLO0FBQzVFLFlBQU0sUUFBUyxLQUFLLE9BQU8sSUFBSyxJQUFJO0FBQ3BDLFdBQUssYUFBYSxZQUFZLFdBQVcsWUFBWSxLQUFLLElBQUksQ0FBQyxtQ0FBZ0MsS0FBSyxLQUFLLFFBQVEsQ0FBQyxDQUFDLG1CQUFnQixNQUFNLFFBQVEsQ0FBQyxDQUFDLFNBQU0sU0FBUztBQUFBLElBQ3BLO0FBQUEsSUFFTyxjQUFjLEtBQTJCO0FBQzlDLFlBQU0sSUFBSSxJQUFJO0FBQ2QsV0FBSyxVQUFVLGNBQWMsSUFBSSxFQUFFLE9BQU8sZUFBZSxDQUFDO0FBQzFELFdBQUssUUFBUSxjQUFjLEdBQUcsRUFBRSxRQUFRLFFBQVEsQ0FBQyxDQUFDO0FBQ2xELFdBQUssUUFBUSxZQUNYLGlCQUFpQixFQUFFLFdBQVcsWUFBWSxTQUFTLEVBQUUsV0FBVyxPQUFPLFNBQVM7QUFFbEYsV0FBSyxRQUFRLGNBQWMsR0FBRyxFQUFFLFdBQVc7QUFDM0MsV0FBSyxRQUFRLFlBQ1gsaUJBQWlCLEVBQUUsZUFBZSxtQkFBbUIsU0FBUyxFQUFFLGVBQWUsS0FBSyxTQUFTO0FBRS9GLFdBQUssUUFBUSxjQUFjLEdBQUcsRUFBRSxTQUFTO0FBQ3pDLFdBQUssUUFBUSxZQUNYLGlCQUFpQixFQUFFLGFBQWEsaUJBQWlCLFNBQVMsRUFBRSxhQUFhLEtBQUssU0FBUztBQUV6RixXQUFLLFdBQVcsY0FBYyxHQUFHLEVBQUUsVUFBVTtBQUM3QyxXQUFLLFdBQVcsWUFDZCxpQkFBaUIsRUFBRSxjQUFjLEtBQUssU0FBUyxFQUFFLGNBQWMsS0FBSyxTQUFTO0FBRy9FLFlBQU0sV0FBVyxFQUFFLGVBQWU7QUFDbEMsWUFBTSxXQUFXLEVBQUUsV0FBVztBQUM5QixZQUFNLFdBQVcsRUFBRSxhQUFhO0FBQ2hDLFdBQUssU0FBUyxjQUFjLEdBQUcsV0FBVyxXQUFNLFFBQUcsZ0JBQVcsZ0JBQWdCO0FBQzlFLFdBQUssU0FBUyxVQUFVLE9BQU8sUUFBUSxRQUFRO0FBQy9DLFdBQUssU0FBUyxjQUFjLEdBQUcsV0FBVyxXQUFNLFFBQUcsZ0JBQVcsU0FBUztBQUN2RSxXQUFLLFNBQVMsVUFBVSxPQUFPLFFBQVEsUUFBUTtBQUMvQyxXQUFLLFNBQVMsY0FBYyxHQUFHLFdBQVcsV0FBTSxRQUFHLGdCQUFXLGNBQWM7QUFDNUUsV0FBSyxTQUFTLFVBQVUsT0FBTyxRQUFRLFFBQVE7QUFHL0MsVUFBSSxJQUFJLGlCQUFpQjtBQUN2QixhQUFLLGNBQWMsY0FBYyx1QkFBZ0IsS0FBSyxLQUFLLElBQUksa0JBQWtCLENBQUM7QUFDbEYsYUFBSyxhQUFhLE1BQU0sUUFBUTtBQUFBLE1BQ2xDLE9BQU87QUFDTCxjQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFPLElBQUksaUJBQWlCLHNCQUF1QixHQUFHLENBQUM7QUFDdEYsYUFBSyxjQUFjLGNBQWM7QUFDakMsYUFBSyxhQUFhLE1BQU0sUUFBUSxHQUFHLEdBQUc7QUFBQSxNQUN4QztBQUdBLFdBQUssV0FBVyxVQUFVLE9BQU8sV0FBVyxJQUFJLGNBQWMsQ0FBQztBQUcvRCxZQUFNLFlBQVksS0FBSyxZQUFZLElBQUksUUFBUTtBQUMvQyxVQUFJLFdBQVc7QUFDYixrQkFBVSxVQUFVLE9BQU8sZUFBZSxFQUFFLGdCQUFnQixFQUFFLGdCQUFnQixDQUFDO0FBQUEsTUFDakY7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDeE5BLE1BQU0saUJBQThCO0FBQUEsSUFDbEMsaUJBQWlCO0FBQUEsSUFDakIsWUFBWTtBQUFBLElBQ1osV0FBVztBQUFBLEVBQ2I7QUFFQSxpQkFBZSxZQUEyQjtBQUN4QyxRQUFJLFNBQVMsT0FBTyxPQUFPO0FBQ3pCLFlBQU0sU0FBUyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQVM7QUFBQSxJQUNsRDtBQUVBLFVBQU0sU0FBUyxTQUFTLGVBQWUsYUFBYTtBQUNwRCxVQUFNLE1BQU0sSUFBSSxlQUFlO0FBQy9CLFVBQU0sV0FBVyxJQUFJLGtCQUFrQixNQUFNO0FBQzdDLFVBQU0sUUFBUSxJQUFJLFlBQVk7QUFFOUIsUUFBSSxTQUFxQjtBQUN6QixRQUFJLGNBQWM7QUFDbEIsUUFBSSxlQUF1QjtBQUMzQixRQUFJLFFBQVE7QUFDWixRQUFJLFNBQXNCLEVBQUUsR0FBRyxlQUFlO0FBRTlDLGNBQXVCLDJCQUEyQixjQUFjLEVBQzdELEtBQUssQ0FBQyxXQUFXO0FBQ2hCLFVBQUksVUFBVSxPQUFPLFdBQVcsVUFBVTtBQUN4QyxpQkFBUztBQUFBLFVBQ1AsaUJBQWlCLE9BQU8sU0FBUyxPQUFPLGVBQWUsSUFDbkQsT0FBTyxrQkFDUCxlQUFlO0FBQUEsVUFDbkIsWUFBWSxPQUFPLFNBQVMsT0FBTyxVQUFVLElBQ3pDLE9BQU8sYUFDUCxlQUFlO0FBQUEsVUFDbkIsV0FBVyxPQUFPLFNBQVMsT0FBTyxTQUFTLElBQUksT0FBTyxZQUFZO0FBQUEsUUFDcEU7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDLEVBQ0EsTUFBTSxNQUFNLE1BQVM7QUFFeEIsVUFBTSxhQUFhLENBQUMsU0FBdUI7QUFDekMscUJBQWU7QUFDZixlQUFTLGVBQWU7QUFDeEIsU0FBRyxnQkFBZ0IsSUFBSTtBQUN2QixZQUFNLEtBQUssU0FBUztBQUFBLElBQ3RCO0FBRUEsVUFBTSxnQkFBZ0IsQ0FBQyxVQUEwQjtBQUMvQyxvQkFBYyxVQUFVLFNBQVksUUFBUSxDQUFDO0FBQzdDLFNBQUcsaUJBQWlCLFdBQVc7QUFDL0IsWUFBTSxLQUFLLGNBQWMsY0FBYyxZQUFZO0FBQUEsSUFDckQ7QUFFQSxVQUFNLGFBQWEsTUFBWTtBQUM3QixjQUFRLFVBQVUsSUFBSSxJQUFJLFVBQVUsSUFBSSxJQUFJO0FBQzVDLFNBQUcsU0FBUyxLQUFLO0FBQ2pCLFlBQU0sS0FBSyxTQUFTO0FBQUEsSUFDdEI7QUFFQSxVQUFNLFlBQVksTUFBWTtBQUM1QixVQUFJLFdBQVcsVUFBVztBQUMxQixlQUFTO0FBQ1QsWUFBTSxrQkFBa0I7QUFDeEIsWUFBTSxLQUFLLFdBQVc7QUFDdEIsU0FBRyxhQUFhO0FBQ2hCLFNBQUcsZ0JBQWdCLFlBQVk7QUFDL0IsU0FBRyxjQUFjLEdBQUc7QUFDcEIsU0FBRztBQUFBLFFBQ0Q7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFlBQVksTUFBWTtBQUM1QixVQUFJLE1BQU07QUFDVixvQkFBYztBQUNkLGNBQVE7QUFDUixTQUFHLGlCQUFpQixLQUFLO0FBQ3pCLFNBQUcsU0FBUyxDQUFDO0FBQ2IsU0FBRyxjQUFjLEdBQUc7QUFDcEIsZUFBUyxhQUFhO0FBQ3RCLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFNBQUcsV0FBVywrREFBMEQsTUFBTTtBQUFBLElBQ2hGO0FBRUEsVUFBTSxLQUFLLElBQUksYUFBYTtBQUFBLE1BQzFCLFNBQVM7QUFBQSxNQUNULGNBQWM7QUFBQSxNQUNkLGlCQUFpQixNQUFNLGNBQWM7QUFBQSxNQUNyQyxjQUFjO0FBQUEsTUFDZCxjQUFjLE1BQU07QUFDbEIsY0FBTSxrQkFBa0I7QUFDeEIsY0FBTSxRQUFRLE1BQU0sV0FBVztBQUMvQixXQUFHLFNBQVMsS0FBSztBQUFBLE1BQ25CO0FBQUEsTUFDQSxTQUFTO0FBQUEsTUFDVCxXQUFXLE1BQU07QUFDZixjQUFNLGtCQUFrQjtBQUN4QixZQUFJLG9CQUFvQjtBQUN4QixXQUFHLGNBQWMsR0FBRztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxVQUFVLE1BQU07QUFDZCxpQkFBUyxPQUFPLEtBQUssSUFBSSxNQUFNLFNBQVMsT0FBTyxJQUFJO0FBQ25ELGNBQU0sS0FBSyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFdBQVcsTUFBTTtBQUNmLGlCQUFTLE9BQU8sS0FBSyxJQUFJLEtBQUssU0FBUyxPQUFPLElBQUk7QUFDbEQsY0FBTSxLQUFLLFNBQVM7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsVUFBVSxNQUFNO0FBQ2QsaUJBQVMsYUFBYTtBQUN0QixjQUFNLEtBQUssU0FBUztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxtQkFBbUIsTUFBTTtBQUN2QixZQUFJLGNBQWM7QUFDbEIsY0FBTSxLQUFLLFNBQVM7QUFBQSxNQUN0QjtBQUFBLElBQ0YsQ0FBQztBQUVELE9BQUcsU0FBUyxNQUFNLFFBQVEsQ0FBQztBQUMzQixPQUFHLGdCQUFnQixZQUFZO0FBQy9CLE9BQUcsU0FBUyxLQUFLO0FBQ2pCLE9BQUcsY0FBYyxHQUFHO0FBR3BCLFFBQUksR0FBRyxVQUFVLENBQUMsS0FBSyxTQUFTLEdBQUcsV0FBVyxLQUFLLElBQUksQ0FBQztBQUN4RCxRQUFJLEdBQUcsT0FBTyxDQUFDLFNBQVMsTUFBTSxLQUFLLElBQWUsQ0FBQztBQUNuRCxRQUFJLEdBQUcsa0JBQWtCLE1BQU07QUFDN0IsU0FBRyxjQUFjLEdBQUc7QUFDcEIsYUFBTyxrQkFBa0IsS0FBSyxJQUFJLE9BQU8saUJBQWlCLElBQUksUUFBUSxXQUFXO0FBQ2pGLGFBQU8sYUFBYSxLQUFLLElBQUksT0FBTyxZQUFZLElBQUksUUFBUSxPQUFPO0FBQUEsSUFDckUsQ0FBQztBQUNELFFBQUksR0FBRyxXQUFXLE1BQU07QUFDdEIsYUFBTyxhQUFhO0FBQ3BCLGdCQUFVLDJCQUEyQixNQUFNLEVBQUUsTUFBTSxNQUFNLE1BQVM7QUFDbEUsU0FBRyxZQUFZLEdBQUc7QUFBQSxJQUNwQixDQUFDO0FBRUQscUJBQWlCLE9BQU8sRUFBRSx5QkFBeUIsT0FBTyxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHbkYsUUFBSSxXQUFXO0FBQ2YsUUFBSSxZQUFZO0FBQ2hCLFFBQUksV0FBVztBQUNmLFFBQUksV0FBVztBQUNmLFVBQU0saUJBQWlCLG9CQUFJLElBQXNDO0FBQ2pFLFFBQUksZ0JBQWdCO0FBRXBCLFVBQU0sY0FBYyxDQUFDLElBQVksSUFBWSxPQUFlLGlCQUErQjtBQUN6RixZQUFNLE1BQU0sSUFBSSxVQUFVLElBQUksSUFBSSxJQUFJO0FBQ3RDLFlBQU0sS0FBSyxJQUFJLEdBQUc7QUFDbEIsVUFBSSxDQUFDLElBQUksSUFBSTtBQUNYLFdBQUcsV0FBVyxJQUFJLFNBQVMsTUFBTTtBQUFBLE1BQ25DLE9BQU87QUFDTCxXQUFHLGNBQWMsR0FBRztBQUNwQixjQUFNLElBQUksSUFBSSxRQUFRLElBQUksRUFBRTtBQUM1QixXQUFHLGtCQUFrQixHQUFHLFlBQVk7QUFBQSxNQUN0QztBQUNBLGFBQU87QUFBQSxJQUNUO0FBRUEsV0FBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU07QUFDNUMsVUFBSSxXQUFXLFVBQVc7QUFDMUIsWUFBTSxrQkFBa0I7QUFDeEIsYUFBTyxrQkFBa0IsRUFBRSxTQUFTO0FBQ3BDLHFCQUFlLElBQUksRUFBRSxXQUFXLEVBQUUsR0FBRyxFQUFFLFNBQVMsR0FBRyxFQUFFLFFBQVEsQ0FBQztBQUU5RCxVQUFJLGVBQWUsU0FBUyxHQUFHO0FBQzdCLG1CQUFXO0FBQ1gsb0JBQVk7QUFDWixtQkFBVyxFQUFFO0FBQ2IsbUJBQVcsRUFBRTtBQUFBLE1BQ2YsV0FBVyxlQUFlLFNBQVMsR0FBRztBQUNwQyxtQkFBVztBQUNYLGNBQU0sTUFBTSxNQUFNLEtBQUssZUFBZSxPQUFPLENBQUM7QUFDOUMsd0JBQWdCLEtBQUssTUFBTSxJQUFJLENBQUMsRUFBRSxJQUFJLElBQUksQ0FBQyxFQUFFLEdBQUcsSUFBSSxDQUFDLEVBQUUsSUFBSSxJQUFJLENBQUMsRUFBRSxDQUFDO0FBQUEsTUFDckU7QUFBQSxJQUNGLENBQUM7QUFFRCxXQUFPLGlCQUFpQixlQUFlLENBQUMsTUFBTTtBQUM1QyxVQUFJLGVBQWUsSUFBSSxFQUFFLFNBQVMsR0FBRztBQUNuQyx1QkFBZSxJQUFJLEVBQUUsV0FBVyxFQUFFLEdBQUcsRUFBRSxTQUFTLEdBQUcsRUFBRSxRQUFRLENBQUM7QUFBQSxNQUNoRTtBQUVBLFVBQUksZUFBZSxTQUFTLEdBQUc7QUFDN0IsY0FBTSxNQUFNLE1BQU0sS0FBSyxlQUFlLE9BQU8sQ0FBQztBQUM5QyxjQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksQ0FBQyxFQUFFLElBQUksSUFBSSxDQUFDLEVBQUUsR0FBRyxJQUFJLENBQUMsRUFBRSxJQUFJLElBQUksQ0FBQyxFQUFFLENBQUM7QUFDaEUsWUFBSSxnQkFBZ0IsR0FBRztBQUNyQixtQkFBUyxPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVMsUUFBUSxPQUFPLGNBQWMsQ0FBQztBQUFBLFFBQ3RGO0FBQ0Esd0JBQWdCO0FBQ2hCO0FBQUEsTUFDRjtBQUVBLFVBQUksVUFBVTtBQUNaLGNBQU0sS0FBSyxFQUFFLFVBQVU7QUFDdkIsY0FBTSxLQUFLLEVBQUUsVUFBVTtBQUN2QixxQkFBYSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzlCLFlBQUksWUFBWSxHQUFHO0FBQ2pCLGlCQUFPLFVBQVUsSUFBSSxTQUFTO0FBQzlCLG1CQUFTLFFBQVEsS0FBSyxTQUFTO0FBQy9CLG1CQUFTLFFBQVEsS0FBSyxTQUFTO0FBQUEsUUFDakM7QUFDQSxtQkFBVyxFQUFFO0FBQ2IsbUJBQVcsRUFBRTtBQUFBLE1BQ2Y7QUFFQSxZQUFNLFVBQVUsU0FBUyxhQUFhLEVBQUUsU0FBUyxFQUFFLE9BQU87QUFDMUQsZUFBUyxjQUFjO0FBQ3ZCLFVBQUksV0FBVyxXQUFXO0FBQ3hCLFdBQUcsa0JBQWtCLFVBQVUsSUFBSSxRQUFRLFFBQVEsR0FBRyxRQUFRLENBQUMsSUFBSSxNQUFNLFlBQVk7QUFBQSxNQUN2RjtBQUFBLElBQ0YsQ0FBQztBQUVELFVBQU0sZ0JBQWdCLENBQUMsTUFBMEI7QUFDL0MsWUFBTSxlQUFlLFlBQVksYUFBYSxLQUFLLGVBQWUsU0FBUztBQUMzRSxxQkFBZSxPQUFPLEVBQUUsU0FBUztBQUNqQyxVQUFJLGVBQWUsU0FBUyxHQUFHO0FBQzdCLG1CQUFXO0FBQ1gsZUFBTyxVQUFVLE9BQU8sU0FBUztBQUFBLE1BQ25DO0FBQ0EsVUFBSSxnQkFBZ0IsV0FBVyxXQUFXO0FBQ3hDLGNBQU0sT0FBTyxTQUFTLGFBQWEsRUFBRSxTQUFTLEVBQUUsT0FBTztBQUN2RCxZQUFJLE1BQU07QUFDUixzQkFBWSxLQUFLLEdBQUcsS0FBSyxHQUFHLFlBQVk7QUFBQSxRQUMxQztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsV0FBTyxpQkFBaUIsYUFBYSxhQUFhO0FBQ2xELFdBQU8saUJBQWlCLGlCQUFpQixhQUFhO0FBRXRELFdBQU87QUFBQSxNQUNMO0FBQUEsTUFDQSxDQUFDLE1BQU07QUFDTCxVQUFFLGVBQWU7QUFDakIsY0FBTSxTQUFTLEVBQUUsU0FBUyxJQUFJLE9BQU8sSUFBSTtBQUN6QyxpQkFBUyxPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVMsT0FBTyxNQUFNLENBQUM7QUFBQSxNQUN0RTtBQUFBLE1BQ0EsRUFBRSxTQUFTLE1BQU07QUFBQSxJQUNuQjtBQUdBLFVBQU0sV0FBVyxvQkFBSSxJQUFZO0FBQ2pDLFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFVBQUksRUFBRSxRQUFRLFdBQVcsV0FBVyxTQUFTO0FBQzNDLGtCQUFVO0FBQ1Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxXQUFXLFVBQVc7QUFFMUIsWUFBTSxJQUFJLEVBQUUsSUFBSSxZQUFZO0FBQzVCLGVBQVMsSUFBSSxDQUFDO0FBRWQsVUFBSSxNQUFNLEtBQUs7QUFDYixzQkFBYztBQUFBLE1BQ2hCLFdBQVcsTUFBTSxLQUFLO0FBQ3BCLFVBQUUsZUFBZTtBQUNqQixtQkFBVztBQUFBLE1BQ2IsV0FBVyxNQUFNLE9BQU8sTUFBTSxLQUFLO0FBQ2pDLGlCQUFTLE9BQU8sS0FBSyxJQUFJLE1BQU0sU0FBUyxPQUFPLElBQUk7QUFBQSxNQUNyRCxXQUFXLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFDakMsaUJBQVMsT0FBTyxLQUFLLElBQUksS0FBSyxTQUFTLE9BQU8sSUFBSTtBQUFBLE1BQ3BELE9BQU87QUFDTCxjQUFNLFFBQVEsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFdBQVcsQ0FBQztBQUM5QyxZQUFJLE1BQU8sWUFBVyxNQUFNLEVBQUU7QUFBQSxNQUNoQztBQUFBLElBQ0YsQ0FBQztBQUVELFdBQU8saUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQ3RDLGVBQVMsT0FBTyxFQUFFLElBQUksWUFBWSxDQUFDO0FBQUEsSUFDckMsQ0FBQztBQUVELFdBQU8saUJBQWlCLFVBQVUsTUFBTTtBQUN0QyxlQUFTLE9BQU87QUFBQSxJQUNsQixDQUFDO0FBR0QsVUFBTSxrQkFBa0IsTUFBWTtBQUNsQyxVQUFJLENBQUMsT0FBTyxLQUFNO0FBQ2xCLGFBQU8sS0FBSyxNQUFNLFNBQVM7QUFDM0IsYUFBTyxLQUFLLE1BQU0sUUFBUSxJQUFJLFFBQVE7QUFDdEMsYUFBTyxLQUFLLE1BQU0sUUFBUSxLQUFLLElBQUksR0FBRyxJQUFJLElBQUksUUFBUSxhQUFhO0FBQ25FLGFBQU8sS0FBSyxNQUFNLFNBQVMsRUFBRSxHQUFHLEtBQUssTUFBTSxTQUFTLElBQUksR0FBRyxHQUFHLEtBQUssTUFBTSxTQUFTLElBQUksRUFBRTtBQUN4RixhQUFPLEtBQUssTUFBTSxjQUFjO0FBQ2hDLGFBQU8sS0FBSyxNQUFNLGVBQWU7QUFDakMsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUMxQixhQUFPLEtBQUssTUFBTSxrQkFBa0IsSUFBSTtBQUN4QyxhQUFPLEtBQUssTUFBTSxhQUFhLElBQUk7QUFDbkMsYUFBTyxLQUFLLE1BQU0sa0JBQWtCLElBQUk7QUFDeEMsYUFBTyxLQUFLLE1BQU0sVUFBVSxFQUFFLEdBQUcsSUFBSSxRQUFRO0FBQUEsSUFDL0M7QUFFQSxXQUFPLE9BQU87QUFBQSxNQUNaLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQSxPQUFPLElBQUksUUFBUTtBQUFBLFFBQ25CLE9BQU87QUFBQSxRQUNQLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDckI7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsaUJBQWlCO0FBQUEsUUFDakIsWUFBWTtBQUFBLFFBQ1osaUJBQWlCO0FBQUEsUUFDakIsU0FBUyxFQUFFLEdBQUcsSUFBSSxRQUFRO0FBQUEsTUFDNUI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxTQUFTO0FBQ2YsWUFBSSxZQUFZLEtBQUssSUFBSSxHQUFHLE9BQU87QUFDbkMsZUFBTyxZQUFZLEdBQUc7QUFDcEIsZ0JBQU0sS0FBSyxLQUFLLElBQUksUUFBUSxTQUFTO0FBQ3JDLGNBQUksS0FBSyxFQUFFO0FBQ1gsdUJBQWE7QUFBQSxRQUNmO0FBQ0EsWUFBSSxtQkFBbUI7QUFDdkIsV0FBRyxjQUFjLEdBQUc7QUFDcEIsd0JBQWdCO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFFBQVE7QUFDTixnQkFBUTtBQUNSLFdBQUcsU0FBUyxDQUFDO0FBQ2Isd0JBQWdCO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxnQkFBUTtBQUNSLFdBQUcsU0FBUyxDQUFDO0FBQ2Isd0JBQWdCO0FBQUEsTUFDbEI7QUFBQSxNQUNBLE9BQU87QUFBQSxNQUNQO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLG1CQUFtQjtBQUNqQixZQUFJLGlCQUFpQjtBQUNyQixXQUFHLGNBQWMsR0FBRztBQUNwQix3QkFBZ0I7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsYUFBYTtBQUNYLGNBQU0sS0FBSyxJQUFJLG9CQUFvQjtBQUNuQyxXQUFHLGNBQWMsR0FBRztBQUNwQix3QkFBZ0I7QUFDaEIsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLE9BQU87QUFBQSxJQUNUO0FBR0EsUUFBSSxTQUFTLFlBQVksSUFBSTtBQUM3QixRQUFJLGNBQWM7QUFFbEIsVUFBTSxRQUFRLENBQUMsT0FBcUI7QUFDbEMsWUFBTSxRQUFRLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxPQUFRLEtBQUssVUFBVSxHQUFJLENBQUM7QUFDbEUsZUFBUztBQUdULFlBQU0sV0FBVyxNQUFNLFNBQVM7QUFDaEMsVUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLFNBQVMsSUFBSSxTQUFTLEVBQUcsVUFBUyxRQUFRLFdBQVc7QUFDOUUsVUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLFNBQVMsSUFBSSxXQUFXLEVBQUcsVUFBUyxRQUFRLFdBQVc7QUFDaEYsVUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLFNBQVMsSUFBSSxXQUFXLEVBQUcsVUFBUyxRQUFRLFdBQVc7QUFDaEYsVUFBSSxTQUFTLElBQUksR0FBRyxLQUFLLFNBQVMsSUFBSSxZQUFZLEVBQUcsVUFBUyxRQUFRLFdBQVc7QUFHakYsWUFBTSxpQkFBaUIsV0FBVyxVQUFVLE9BQU87QUFDbkQsVUFBSSxpQkFBaUIsR0FBRztBQUN0QixZQUFJLEtBQUssUUFBUSxjQUFjO0FBQUEsTUFDakM7QUFFQSxlQUFTLE9BQU8sS0FBSyxhQUFhLEtBQUs7QUFFdkMscUJBQWU7QUFDZixVQUFJLGVBQWUsTUFBTTtBQUN2QixzQkFBYztBQUNkLFdBQUcsY0FBYyxHQUFHO0FBQ3BCLHdCQUFnQjtBQUFBLE1BQ2xCO0FBRUEsNEJBQXNCLEtBQUs7QUFBQSxJQUM3QjtBQUVBLDBCQUFzQixLQUFLO0FBQUEsRUFDN0I7QUFFQSxZQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiRXZlbnRFbWl0dGVyIl0KfQo=

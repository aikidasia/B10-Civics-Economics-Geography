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

  // ../tmp/pf-build-phaser-shim-0s9hNB/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-0s9hNB/phaser-global-shim.cjs"(exports, module) {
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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/courtroom_bgm.mp3",
    gavel: "assets/audio/sfx_gavel.wav",
    parchment: "assets/audio/sfx_parchment.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    scale_chime: "assets/audio/sfx_scale_chime.wav",
    affirm: "assets/audio/sfx_affirm.wav",
    overturn: "assets/audio/sfx_overturn.wav",
    murmur: "assets/audio/sfx_murmur.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var CourtroomAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "bor_bench_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(AUDIO_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      void this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
      }
    }
    play(key, volume = 0.8) {
      if (this.manager.isMuted()) return;
      this.manager.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/cases.ts
  var AMENDMENT_CARDS = [
    {
      id: "1st",
      numeral: "I",
      label: "1st Amendment",
      shortTitle: "Speech, Press & Assembly",
      summary: "Protects expression, peaceful assembly, press, and religion from government censorship."
    },
    {
      id: "4th",
      numeral: "IV",
      label: "4th Amendment",
      shortTitle: "Searches & Seizures",
      summary: "Requires probable cause and warrants for searches, subject to narrow exceptions."
    },
    {
      id: "5th",
      numeral: "V",
      label: "5th Amendment",
      shortTitle: "Self-Incrimination & Takings",
      summary: "Bars compelled self-incrimination, double jeopardy, and uncompensated takings."
    },
    {
      id: "6th",
      numeral: "VI",
      label: "6th Amendment",
      shortTitle: "Speedy Trial & Counsel",
      summary: "Guarantees a speedy public trial, impartial jury, confrontation, and counsel."
    },
    {
      id: "8th",
      numeral: "VIII",
      label: "8th Amendment",
      shortTitle: "Bail & Punishment",
      summary: "Forbids excessive bail, excessive fines, and cruel or unusual punishment."
    }
  ];
  var CASES = [
    {
      id: "case-1-student-speech",
      docketNumber: "No. 24-CV-0104",
      title: "Holloway v. Oakridge School District",
      category: "Student Symbolic Speech",
      summary: 'High school students wore silent black-and-gold "Save the Library" armbands to protest district library cuts. The principal suspended them for "unapproved political messaging" even though classes ran peacefully.',
      evidence: [
        {
          id: "ev-1a",
          title: "Principal Suspension Memo",
          tag: "Exhibit A",
          detail: 'States the armbands were banned solely to avoid "controversial budget debates" in the hallways, citing no fights or walkouts.',
          scaleShift: -0.22
        },
        {
          id: "ev-1b",
          title: "Homeroom Teacher Affidavit",
          tag: "Exhibit B",
          detail: "Confirms students sat quietly, completed all assignments, and caused zero classroom disruption.",
          scaleShift: -0.28
        },
        {
          id: "ev-1c",
          title: "District Dress Code Policy",
          tag: "Exhibit C",
          detail: "Allows sports ribbons and club pins, but singles out political armbands for immediate suspension.",
          scaleShift: -0.18
        }
      ],
      correctAmendment: "1st",
      legalTests: [
        {
          id: "tinker",
          name: "Substantial Disruption Test (Tinker)",
          description: "Student speech is protected unless officials prove it materially and substantially disrupts schoolwork."
        },
        {
          id: "exigent",
          name: "Exigent Circumstances Exception",
          description: "Allows warrantless entry when an immediate emergency threatens life or safety."
        },
        {
          id: "barker",
          name: "Four-Factor Delay Test (Barker)",
          description: "Balances length of delay, reason for delay, assertion of right, and prejudice to the defense."
        }
      ],
      correctTestId: "tinker",
      libertyRulingLabel: "Uphold Student Liberty",
      libertyRulingSub: "Void the suspensions; silent armbands caused no material disruption.",
      governmentRulingLabel: "Uphold School Ban",
      governmentRulingSub: "Allow the principal to ban any political message on campus.",
      correctRuling: "liberty",
      appellateExplanation: "Under the 1st Amendment and the Tinker substantial-disruption test, students do not shed constitutional speech rights at the schoolhouse gate. Fear of controversy without actual disruption cannot justify censorship."
    },
    {
      id: "case-2-smartphone-search",
      docketNumber: "No. 24-CR-0219",
      title: "United States v. Vance",
      category: "Warrantless Digital Search",
      summary: "After arresting a driver for an expired registration tag, an officer took the driver\u2019s unlocked smartphone and scrolled through private photos and texts at the roadside without a warrant or any immediate danger.",
      evidence: [
        {
          id: "ev-2a",
          title: "Roadside Arrest Report",
          tag: "Exhibit A",
          detail: "Driver was handcuffed in the patrol car; officer searched 400+ text messages hoping to find unrelated offenses.",
          scaleShift: -0.25
        },
        {
          id: "ev-2b",
          title: "Bodycam Transcript",
          tag: "Exhibit B",
          detail: 'Officer admits on audio: "No warrant yet, and he is secured, but I want to see what is in his phone."',
          scaleShift: -0.3
        },
        {
          id: "ev-2c",
          title: "Forensics Chain-of-Custody",
          tag: "Exhibit C",
          detail: "Confirms the phone could have been placed in a signal-blocking pouch while officers applied for a warrant.",
          scaleShift: -0.15
        }
      ],
      specialEvent: {
        type: "suppress",
        title: "Tainted Evidence Offered at Bench",
        prompt: 'The prosecutor moves to enter screenshots from the warrantless roadside phone search directly into the trial record as "search incident to arrest." How do you respond?',
        choices: [
          {
            id: "suppress-tainted",
            label: "Suppress Tainted Evidence",
            isProper: true,
            stamp: "SUPPRESSED",
            feedback: "Proper bench action: under the Exclusionary Rule, digital evidence obtained via an unlawful warrantless phone search is suppressed.",
            reputationDelta: 5,
            scaleShift: -0.2
          },
          {
            id: "admit-tainted",
            label: "Admit Screenshots Anyway",
            isProper: false,
            feedback: "Procedural error: admitting warrantless smartphone data without a valid exception taints the record with fruit of the poisonous tree.",
            reputationDelta: -6,
            scaleShift: 0.2
          }
        ]
      },
      correctAmendment: "4th",
      legalTests: [
        {
          id: "riley",
          name: "Digital Privacy & Warrant Rule (Riley)",
          description: "Police generally must obtain a warrant before searching digital data on a cell phone seized during an arrest."
        },
        {
          id: "takings",
          name: "Public Use & Just Compensation",
          description: "Requires government taking private property to serve a public use and pay fair market value."
        },
        {
          id: "tinker",
          name: "Substantial Disruption Test (Tinker)",
          description: "Protects student expression unless it causes material disruption to classes."
        }
      ],
      correctTestId: "riley",
      libertyRulingLabel: "Uphold Privacy Rights",
      libertyRulingSub: "Require a warrant; exclude the warrantless smartphone search.",
      governmentRulingLabel: "Uphold Warrantless Search",
      governmentRulingSub: "Treat a smartphone like an ordinary pocket wallet during arrest.",
      correctRuling: "liberty",
      appellateExplanation: "Under the 4th Amendment (Riley v. California), modern smartphones hold vast personal records and pose no physical weapon threat once secured. Officers must get a warrant absent a genuine emergency."
    },
    {
      id: "case-3-speedy-trial",
      docketNumber: "No. 24-CR-0341",
      title: "State v. Morales",
      category: "Speedy-Trial Delay",
      summary: "Charged with a minor warehouse theft, the defendant waited 26 months for trial because the prosecutor\u2019s office misplaced the file twice. During the delay, the defendant\u2019s sole alibi witness relocated abroad.",
      evidence: [
        {
          id: "ev-3a",
          title: "Court Docket Timeline",
          tag: "Exhibit A",
          detail: "Documents a 26-month gap from indictment to trial setting with zero continuances requested by the defense.",
          scaleShift: -0.24
        },
        {
          id: "ev-3b",
          title: "Three Speedy-Trial Motions",
          tag: "Exhibit B",
          detail: "Shows defense counsel formally demanded an immediate trial at months 6, 14, and 20.",
          scaleShift: -0.22
        },
        {
          id: "ev-3c",
          title: "Prosecutor Clerical Memo",
          tag: "Exhibit C",
          detail: "Admits the file sat untouched in an unindexed cabinet; key alibi witness is now unreachable.",
          scaleShift: -0.26
        }
      ],
      correctAmendment: "6th",
      legalTests: [
        {
          id: "barker",
          name: "Four-Factor Balancing Test (Barker v. Wingo)",
          description: "Weighs length of delay, reason for delay, defendant\u2019s assertion of the right, and prejudice caused."
        },
        {
          id: "salerno",
          name: "Non-Punitive Bail Proportionality",
          description: "Ensures pretrial bail is no higher than necessary to assure court appearance."
        },
        {
          id: "content-neutral",
          name: "Content-Neutral Time, Place & Manner",
          description: "Permits neutral safety rules for public speech while barring viewpoint discrimination."
        }
      ],
      correctTestId: "barker",
      libertyRulingLabel: "Uphold Speedy-Trial Right",
      libertyRulingSub: "Dismiss the indictment due to prejudicial government negligence.",
      governmentRulingLabel: "Deny Dismissal Motion",
      governmentRulingSub: "Proceed to trial despite the 26-month clerical delay and lost witness.",
      correctRuling: "liberty",
      appellateExplanation: "All four Barker v. Wingo factors under the 6th Amendment weigh heavily for the defendant: an extraordinary 26-month delay, government negligence, repeated timely demands, and concrete loss of an alibi witness."
    },
    {
      id: "case-4-eminent-domain",
      docketNumber: "No. 24-CV-0412",
      title: "Chen v. City of Harborview",
      category: "Eminent Domain & Takings",
      summary: "The City condemned a family-owned neighborhood bakery to build a dedicated public transit busway\u2014a valid public project\u2014but offered only 35% of fair market value because the municipal budget was tight.",
      evidence: [
        {
          id: "ev-4a",
          title: "Transit Corridor Blueprint",
          tag: "Exhibit A",
          detail: "Confirms the land will become a public municipal busway serving 18,000 daily commuters.",
          scaleShift: 0.16
        },
        {
          id: "ev-4b",
          title: "Independent Appraisal",
          tag: "Exhibit B",
          detail: "Certified valuation sets fair market value of the bakery lot and building at $420,000.",
          scaleShift: -0.32
        },
        {
          id: "ev-4c",
          title: "City Compensation Offer",
          tag: "Exhibit C",
          detail: 'City offers $147,000 (35% of value), stating "fiscal restraint prevents paying full market price."',
          scaleShift: -0.3
        }
      ],
      correctAmendment: "5th",
      legalTests: [
        {
          id: "takings",
          name: "Public Use & Just Compensation Test",
          description: "Eminent domain is lawful only when taken for a public use AND paired with full fair market value."
        },
        {
          id: "riley",
          name: "Digital Privacy & Warrant Rule (Riley)",
          description: "Requires a judicial warrant before searching digital contents of a seized phone."
        },
        {
          id: "griffin",
          name: "No-Adverse-Inference Privilege Rule",
          description: "Bars instructing a jury to treat silence under the 5th Amendment as proof of guilt."
        }
      ],
      correctTestId: "takings",
      libertyRulingLabel: "Require Just Compensation",
      libertyRulingSub: "Enjoin the lowball offer; order full $420,000 fair market compensation.",
      governmentRulingLabel: "Approve Discounted Taking",
      governmentRulingSub: "Let the city seize the bakery at 35% value to save public funds.",
      correctRuling: "liberty",
      appellateExplanation: 'The 5th Amendment Takings Clause permits eminent domain for genuine public use, such as transit, but strictly mandates "just compensation" measured by fair market value\u2014never a budget-driven discount.'
    },
    {
      id: "case-5-excessive-bail",
      docketNumber: "No. 24-CR-0508",
      title: "In re Dawson",
      category: "Excessive Bail Challenge",
      summary: 'A first-time misdemeanor defendant with lifelong local ties and a steady job was ordered held on $750,000 cash bail\u2014300 times the county schedule\u2014after the prosecutor urged the court to "send a tough message."',
      evidence: [
        {
          id: "ev-5a",
          title: "Pretrial Risk Assessment",
          tag: "Exhibit A",
          detail: "Scores defendant as lowest flight risk: zero prior missed court dates, local family, verified employment.",
          scaleShift: -0.26
        },
        {
          id: "ev-5b",
          title: "County Bail Schedule",
          tag: "Exhibit B",
          detail: "Standard bail for this non-violent misdemeanor ranges from personal recognizance to $2,500.",
          scaleShift: -0.26
        },
        {
          id: "ev-5c",
          title: "Arraignment Transcript",
          tag: "Exhibit C",
          detail: 'Prosecutor openly argued for $750,000 bail "to punish the neighborhood trend before trial."',
          scaleShift: -0.22
        }
      ],
      specialEvent: {
        type: "contempt",
        title: "Bad-Faith Conduct at Counsel Table",
        prompt: "When ordered to hand over the county bail schedule, the prosecutor loudly slams a binder shut and refuses to comply in open court. Exercise your bench authority:",
        choices: [
          {
            id: "issue-contempt",
            label: "Issue Contempt Citation",
            isProper: true,
            stamp: "CONTEMPT",
            feedback: "Proper bench authority: citing willful defiance of a direct court order preserves judicial integrity and fair proceedings.",
            reputationDelta: 5,
            scaleShift: -0.15
          },
          {
            id: "ignore-defiance",
            label: "Ignore & Waive the Schedule",
            isProper: false,
            feedback: "Judicial lapse: allowing bad-faith refusal of a court order undermines courtroom authority and conceals key facts.",
            reputationDelta: -6,
            scaleShift: 0.15
          }
        ]
      },
      correctAmendment: "8th",
      legalTests: [
        {
          id: "salerno",
          name: "Non-Punitive Bail Proportionality (Stack / Salerno)",
          description: "Bail must not be set higher than reasonably calculated to ensure the defendant appears at trial."
        },
        {
          id: "barker",
          name: "Four-Factor Delay Test (Barker)",
          description: "Evaluates whether pretrial delay violates the right to a speedy trial."
        },
        {
          id: "exigent",
          name: "Exigent Circumstances Exception",
          description: "Permits immediate warrantless action to prevent imminent physical harm."
        }
      ],
      correctTestId: "salerno",
      libertyRulingLabel: "Strike Down Excessive Bail",
      libertyRulingSub: "Reduce bail to proportional conditions matching actual flight risk.",
      governmentRulingLabel: "Keep $750,000 Bail",
      governmentRulingSub: "Uphold punitive pretrial bail to deter future neighborhood offenses.",
      correctRuling: "liberty",
      appellateExplanation: "Under the 8th Amendment, bail cannot be used as punishment before conviction. Setting $750,000 cash bail on a low-risk misdemeanor defendant is unconstitutionally excessive."
    },
    {
      id: "case-6-protest-decorum",
      docketNumber: "No. 24-CV-0617",
      title: "Rivera v. Metro Police Dept.",
      category: "Public Protest & Courtroom Decorum",
      summary: "Civic organizers held a valid permit for a peaceful Saturday sidewalk march criticizing new city parking fees. City hall abruptly revoked the permit because officials disliked the protest\u2019s message.",
      evidence: [
        {
          id: "ev-6a",
          title: "Approved Sidewalk Permit",
          tag: "Exhibit A",
          detail: "Issued 3 weeks earlier with approved route, marshals, and midday hours meeting all safety rules.",
          scaleShift: -0.22
        },
        {
          id: "ev-6b",
          title: "City Hall Cancellation Email",
          tag: "Exhibit B",
          detail: 'Director writes: "Revoke their permit\u2014we will not host signs attacking our parking fee plan."',
          scaleShift: -0.34
        },
        {
          id: "ev-6c",
          title: "Police Safety Assessment",
          tag: "Exhibit C",
          detail: "Reports zero credible threats, clear pedestrian lanes, and prior peaceful events by the same group.",
          scaleShift: -0.18
        }
      ],
      specialEvent: {
        type: "decorum",
        title: "High-Profile Gallery Disruption",
        prompt: "Mid-hearing, spectators in the courtroom gallery stand up chanting and waving signs, drowning out oral argument. Balance 1st Amendment respect with courtroom decorum:",
        choices: [
          {
            id: "neutral-decorum",
            label: "Issue Content-Neutral Decorum Warning",
            isProper: true,
            feedback: "Balanced stewardship: judges may enforce neutral order inside the courtroom while preserving peaceful speech outside.",
            reputationDelta: 5,
            scaleShift: -0.05
          },
          {
            id: "arrest-all-protesters",
            label: "Ban All Protesters Outside Courthouse Too",
            isProper: false,
            feedback: "Overbroad order: banning peaceful sidewalk demonstration outside the building violates the 1st Amendment.",
            reputationDelta: -7,
            scaleShift: 0.25
          }
        ]
      },
      correctAmendment: "1st",
      legalTests: [
        {
          id: "content-neutral",
          name: "Content-Neutral Time, Place & Manner Test",
          description: "Government may regulate public forums with neutral safety rules, never by discriminating against a viewpoint."
        },
        {
          id: "takings",
          name: "Public Use & Just Compensation Test",
          description: "Applies when government condemns private property for public use."
        },
        {
          id: "salerno",
          name: "Non-Punitive Bail Proportionality",
          description: "Ensures pretrial bail is tied strictly to court appearance and safety."
        }
      ],
      correctTestId: "content-neutral",
      libertyRulingLabel: "Restore Protest Permit",
      libertyRulingSub: "Strike down the viewpoint-based revocation on public sidewalks.",
      governmentRulingLabel: "Uphold Permit Revocation",
      governmentRulingSub: "Allow city officials to cancel permits that criticize city policy.",
      correctRuling: "liberty",
      appellateExplanation: "Public sidewalks are traditional public forums under the 1st Amendment. Revoking a permit because officials disagree with the group\u2019s viewpoint is unconstitutional viewpoint discrimination."
    },
    {
      id: "case-7-fifth-privilege",
      docketNumber: "No. 24-CR-0723",
      title: "United States v. Sterling Labs",
      category: "5th Amendment Witness Privilege",
      summary: "During a federal fraud trial, an expert chemist on the stand invokes the 5th Amendment privilege against self-incrimination when asked about altered test logs. The prosecution asks you to instruct the jury that his silence proves guilt.",
      evidence: [
        {
          id: "ev-7a",
          title: "Court Reporter Transcript",
          tag: "Exhibit A",
          detail: 'Witness calmly states: "On advice of counsel, I respectfully invoke my 5th Amendment privilege."',
          scaleShift: -0.24
        },
        {
          id: "ev-7b",
          title: "Prosecution Proposed Instruction",
          tag: "Exhibit B",
          detail: 'Requests telling jurors: "You may treat the witness\u2019s refusal to answer as direct evidence of criminal guilt."',
          scaleShift: -0.32
        },
        {
          id: "ev-7c",
          title: "Immunity Filing Status",
          tag: "Exhibit C",
          detail: "Notes the prosecution has NOT petitioned for formal statutory use immunity to compel testimony.",
          scaleShift: -0.16
        }
      ],
      specialEvent: {
        type: "fifth_privilege",
        title: "Witness Invokes 5th Amendment on the Stand",
        prompt: "Jurors look toward the bench after the chemist declines to answer. How do you address the privilege invocation?",
        choices: [
          {
            id: "jury-no-inference",
            label: "Instruct Jury: No Adverse Inference",
            isProper: true,
            feedback: "Constitutional precision: you protect the privilege by instructing the jury not to infer guilt from silence.",
            reputationDelta: 5,
            scaleShift: -0.18
          },
          {
            id: "force-answer-no-immunity",
            label: "Order Witness to Answer Without Immunity",
            isProper: false,
            feedback: "Constitutional error: a court cannot compel self-incriminating answers unless formal use immunity is granted.",
            reputationDelta: -7,
            scaleShift: 0.25
          }
        ]
      },
      correctAmendment: "5th",
      legalTests: [
        {
          id: "griffin",
          name: "Self-Incrimination & No-Adverse-Inference Rule",
          description: "Protects witnesses from compelled self-incrimination and forbids instructing criminal juries to infer guilt from silence."
        },
        {
          id: "riley",
          name: "Digital Privacy & Warrant Rule (Riley)",
          description: "Requires a warrant before searching digital data on a seized smartphone."
        },
        {
          id: "barker",
          name: "Four-Factor Delay Test (Barker)",
          description: "Measures unconstitutional delays in bringing a defendant to trial."
        }
      ],
      correctTestId: "griffin",
      libertyRulingLabel: "Protect 5th Amendment Privilege",
      libertyRulingSub: "Reject the adverse-inference instruction; protect the right to silence.",
      governmentRulingLabel: "Allow Adverse Inference",
      governmentRulingSub: "Instruct jurors that invoking the 5th Amendment indicates guilt.",
      correctRuling: "liberty",
      appellateExplanation: "The 5th Amendment shields individuals from being compelled to incriminate themselves. Treating a lawful invocation of that right as proof of guilt would hollow out the constitutional protection."
    },
    {
      id: "case-8-exigent-rescue",
      docketNumber: "No. 24-CR-0835",
      title: "United States v. Ortiz",
      category: "Emergency Aid Warrant Exception",
      summary: "Responding to a frantic 911 call, officers saw thick smoke pouring from an apartment window and heard someone screaming for medical help inside. They forced entry without waiting for a warrant, rescued an injured tenant, and saw illegal explosives in plain view.",
      evidence: [
        {
          id: "ev-8a",
          title: "911 Dispatch Recording",
          tag: "Exhibit A",
          detail: 'Caller cries "Fire\u2014he\u2019s hurt and can\u2019t breathe!" moments before the line cuts out.',
          scaleShift: 0.3
        },
        {
          id: "ev-8b",
          title: "Firefighter & Officer Affidavit",
          tag: "Exhibit B",
          detail: "Confirms heavy smoke, cries for help, and immediate rescue of an injured occupant inside the hallway.",
          scaleShift: 0.32
        },
        {
          id: "ev-8c",
          title: "Plain-View Scene Photo",
          tag: "Exhibit C",
          detail: "Shows illicit detonators sitting openly on the kitchen table directly along the rescue path\u2014no drawers were opened.",
          scaleShift: 0.2
        }
      ],
      correctAmendment: "4th",
      legalTests: [
        {
          id: "exigent",
          name: "Exigent Circumstances & Emergency Aid Exception",
          description: "Officers may enter without a warrant when an objective emergency threatens immediate life or safety, and may seize plain-view contraband."
        },
        {
          id: "tinker",
          name: "Substantial Disruption Test (Tinker)",
          description: "Governs student symbolic expression in public schools."
        },
        {
          id: "takings",
          name: "Public Use & Just Compensation Test",
          description: "Requires fair market compensation when government takes private land."
        }
      ],
      correctTestId: "exigent",
      libertyRulingLabel: "Suppress Evidence (No Warrant)",
      libertyRulingSub: "Rule that officers had to wait for a warrant despite the active fire.",
      governmentRulingLabel: "Uphold Emergency Entry",
      governmentRulingSub: "Apply the narrow emergency-aid exception and admit plain-view items.",
      correctRuling: "government",
      appellateExplanation: "While the 4th Amendment strongly protects the home, the Supreme Court recognizes a narrow Exigent Circumstances / Emergency Aid exception when officers have an objective basis to believe someone inside needs immediate life-saving assistance."
    }
  ];
  var REVIEW_QUESTIONS = [
    {
      id: "rev-1",
      prompt: "Under the 1st Amendment, when may a public school restrict silent student symbolic speech like armbands?",
      options: [
        { id: "a", label: "Only when it causes material and substantial disruption to schoolwork." },
        { id: "b", label: "Whenever administrators disagree with the political viewpoint." },
        { id: "c", label: "Whenever any student complains about the topic." }
      ],
      correctOptionId: "a",
      explanation: "Tinker v. Des Moines requires evidence of material and substantial disruption."
    },
    {
      id: "rev-2",
      prompt: "Under the 4th Amendment, which situation qualifies as a narrow warrantless exception?",
      options: [
        { id: "a", label: "Browsing a handcuffed suspect\u2019s smartphone photos after a traffic stop." },
        { id: "b", label: "Entering a burning apartment after hearing cries for medical help." },
        { id: "c", label: "Searching a home based on an unverified hunch." }
      ],
      correctOptionId: "b",
      explanation: "Immediate threat to life or safety triggers the Emergency Aid / Exigent Circumstances exception."
    },
    {
      id: "rev-3",
      prompt: "What does the 5th Amendment Takings Clause require when a city condemns private land for a public road?",
      options: [
        { id: "a", label: "Only a public vote, with no payment required." },
        { id: "b", label: "A valid public use paired with just compensation at fair market value." },
        { id: "c", label: "Whatever partial amount fits the current city budget." }
      ],
      correctOptionId: "b",
      explanation: "Private property shall not be taken for public use without just compensation."
    },
    {
      id: "rev-4",
      prompt: "Which Amendment guarantees a defendant the right to a speedy and public trial?",
      options: [
        { id: "a", label: "4th Amendment" },
        { id: "b", label: "6th Amendment" },
        { id: "c", label: "8th Amendment" }
      ],
      correctOptionId: "b",
      explanation: "The 6th Amendment guarantees a speedy public trial, impartial jury, and assistance of counsel."
    },
    {
      id: "rev-5",
      prompt: "Under the 8th Amendment, what is the primary constitutional limit on setting pretrial bail?",
      options: [
        { id: "a", label: "Bail may not be excessive or higher than needed to ensure court appearance." },
        { id: "b", label: "Bail must always be set above $100,000 to deter crime." },
        { id: "c", label: "Bail is completely prohibited in all federal cases." }
      ],
      correctOptionId: "a",
      explanation: "Excessive bail shall not be required; bail is non-punitive and tied to appearance risk."
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var bus = new eventemitter3_default();

  // src/game/GameController.ts
  var DEFAULT_RECORD = {
    bestReputation: 0,
    bestAffirmancePct: 0,
    termsCompleted: 0,
    totalAffirmed: 0
  };
  var STORAGE_KEY_RECORD = "bor_bench_lifetime_record";
  var GameController = class {
    state;
    audio;
    lifetimeRecord = { ...DEFAULT_RECORD };
    outcomes = [];
    hearingQueue = [];
    paused = false;
    unsubscribeAutoSave = null;
    constructor(audio) {
      this.audio = audio;
      this.state = this.createInitialState("title");
    }
    createInitialState(screen) {
      const rep = 75;
      return {
        screen,
        step: "evidence",
        caseIndex: 0,
        totalCases: CASES.length,
        score: 0,
        reputation: rep,
        lives: 3,
        affirmedCount: 0,
        overturnedCount: 0,
        consecutiveReversals: 0,
        specialActionsProper: 0,
        scaleBalance: 0,
        inspectedEvidenceIds: [],
        specialEventResolved: false,
        specialEventResultText: null,
        specialEventWasProper: null,
        selectedAmendment: null,
        selectedTestId: null,
        selectedRuling: null,
        lastOutcome: null,
        hearingIndex: 0,
        hearingCorrect: 0,
        hearingTotal: 3,
        hearingFeedback: null,
        removedFromBench: false,
        muted: this.audio.isMuted(),
        player: {
          rank: this.computeRank(rep, 100, false),
          reputation: rep
        }
      };
    }
    async initStorage() {
      try {
        const raw = await loadState(STORAGE_KEY_RECORD, DEFAULT_RECORD);
        this.lifetimeRecord = {
          bestReputation: Number.isFinite(raw?.bestReputation) ? Number(raw.bestReputation) : 0,
          bestAffirmancePct: Number.isFinite(raw?.bestAffirmancePct) ? Number(raw.bestAffirmancePct) : 0,
          termsCompleted: Number.isFinite(raw?.termsCompleted) ? Number(raw.termsCompleted) : 0,
          totalAffirmed: Number.isFinite(raw?.totalAffirmed) ? Number(raw.totalAffirmed) : 0
        };
      } catch {
        this.lifetimeRecord = { ...DEFAULT_RECORD };
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ [STORAGE_KEY_RECORD]: this.lifetimeRecord }),
        { intervalMs: 15e3 }
      );
      this.emitState();
    }
    getState() {
      return {
        ...this.state,
        inspectedEvidenceIds: [...this.state.inspectedEvidenceIds],
        player: { ...this.state.player }
      };
    }
    getLifetimeRecord() {
      return { ...this.lifetimeRecord };
    }
    getCurrentCase() {
      return CASES[Math.min(this.state.caseIndex, CASES.length - 1)];
    }
    getCurrentHearingQuestion() {
      if (this.state.screen !== "hearing") return null;
      return this.hearingQueue[this.state.hearingIndex] ?? null;
    }
    getOutcomes() {
      return [...this.outcomes];
    }
    startNewTerm() {
      this.audio.unlockAndStartBgm();
      this.audio.play("gavel", 0.85);
      this.outcomes = [];
      this.hearingQueue = [];
      this.state = this.createInitialState("playing");
      this.state.muted = this.audio.isMuted();
      bus.emit("bench:gavel-strike", 0.9);
      bus.emit("bench:scale-tilt", 0);
      this.emitState();
    }
    setStep(step) {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      this.audio.play("parchment", 0.65);
      this.state.step = step;
      this.emitState();
    }
    inspectEvidence(evidenceId) {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      const currentCase = this.getCurrentCase();
      const item = currentCase.evidence.find((e) => e.id === evidenceId);
      if (!item) return;
      this.audio.unlockAndStartBgm();
      if (!this.state.inspectedEvidenceIds.includes(evidenceId)) {
        this.state.inspectedEvidenceIds.push(evidenceId);
        this.state.scaleBalance = this.clampBalance(this.state.scaleBalance + item.scaleShift);
        this.audio.play("parchment", 0.72);
        this.audio.play("scale_chime", 0.52);
        bus.emit("bench:scale-tilt", this.state.scaleBalance);
        if (currentCase.specialEvent && this.state.inspectedEvidenceIds.length === 2) {
          this.audio.play("murmur", 0.55);
          bus.emit("bench:murmur");
        }
      } else {
        this.audio.play("click", 0.4);
      }
      this.emitState();
    }
    resolveSpecialEvent(choiceId) {
      if (this.state.screen !== "playing" || this.state.specialEventResolved) return;
      const currentCase = this.getCurrentCase();
      const evt = currentCase.specialEvent;
      if (!evt) return;
      const choice = evt.choices.find((c) => c.id === choiceId);
      if (!choice) return;
      this.state.specialEventResolved = true;
      this.state.specialEventResultText = choice.feedback;
      this.state.specialEventWasProper = choice.isProper;
      this.state.reputation = this.clampRep(this.state.reputation + choice.reputationDelta);
      this.state.scaleBalance = this.clampBalance(this.state.scaleBalance + choice.scaleShift);
      if (choice.isProper) {
        this.state.specialActionsProper += 1;
        this.state.score += 50;
        this.audio.play("gavel", 0.85);
        bus.emit("bench:gavel-strike", 1);
      } else {
        this.audio.play("overturn", 0.65);
      }
      if (choice.stamp) {
        this.audio.play("stamp", 0.85);
        bus.emit("bench:stamp", choice.stamp);
      }
      bus.emit("bench:scale-tilt", this.state.scaleBalance);
      this.syncPlayerSummary();
      this.emitState();
    }
    selectAmendment(id) {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      this.state.selectedAmendment = id;
      this.audio.play("parchment", 0.7);
      this.emitState();
    }
    selectLegalTest(testId) {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      this.state.selectedTestId = testId;
      this.audio.play("click", 0.6);
      this.emitState();
    }
    selectRuling(side) {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      this.state.selectedRuling = side;
      const shift = side === "liberty" ? -0.35 : 0.35;
      this.state.scaleBalance = this.clampBalance(this.state.scaleBalance * 0.5 + shift);
      this.audio.play("scale_chime", 0.65);
      bus.emit("bench:scale-tilt", this.state.scaleBalance);
      this.emitState();
    }
    submitRuling() {
      if (this.state.screen !== "playing" || this.state.step === "feedback") return;
      if (!this.state.selectedAmendment || !this.state.selectedTestId || !this.state.selectedRuling) {
        return;
      }
      const currentCase = this.getCurrentCase();
      const amendmentCorrect = this.state.selectedAmendment === currentCase.correctAmendment;
      const testCorrect = this.state.selectedTestId === currentCase.correctTestId;
      const rulingCorrect = this.state.selectedRuling === currentCase.correctRuling;
      const affirmed = amendmentCorrect && testCorrect && rulingCorrect;
      let repDelta = 0;
      if (affirmed) {
        const inspectedAll = this.state.inspectedEvidenceIds.length >= currentCase.evidence.length;
        repDelta = inspectedAll ? 12 : 9;
        this.state.affirmedCount += 1;
        this.state.consecutiveReversals = 0;
        this.state.score += inspectedAll ? 150 : 120;
      } else {
        const partialCredit = (amendmentCorrect ? 1 : 0) + (testCorrect ? 1 : 0) + (rulingCorrect ? 1 : 0);
        repDelta = partialCredit >= 2 ? -16 : -22;
        this.state.overturnedCount += 1;
        this.state.consecutiveReversals += 1;
        this.state.lives = Math.max(0, this.state.lives - 1);
      }
      this.state.reputation = this.clampRep(this.state.reputation + repDelta);
      const outcome = {
        caseId: currentCase.id,
        caseTitle: currentCase.title,
        affirmed,
        amendmentCorrect,
        testCorrect,
        rulingCorrect,
        specialActionProper: currentCase.specialEvent ? this.state.specialEventWasProper : null,
        reputationDelta: repDelta,
        explanation: currentCase.appellateExplanation
      };
      this.outcomes.push(outcome);
      this.state.lastOutcome = outcome;
      this.state.step = "feedback";
      this.audio.play("gavel", 0.9);
      this.audio.play("stamp", 0.85);
      bus.emit("bench:gavel-strike", 1.15);
      bus.emit("bench:stamp", affirmed ? "AFFIRMED" : "OVERTURNED");
      if (affirmed) {
        this.audio.play("affirm", 0.8);
      } else {
        this.audio.play("overturn", 0.8);
      }
      this.syncPlayerSummary();
      this.emitState();
    }
    nextCase() {
      if (this.state.screen !== "playing" || this.state.step !== "feedback") return;
      this.audio.play("parchment", 0.7);
      const needsHearing = (this.state.reputation <= 38 || this.state.consecutiveReversals >= 2) && this.state.caseIndex < CASES.length - 1;
      if (needsHearing) {
        this.startJudicialReviewHearing();
        return;
      }
      if (this.state.caseIndex + 1 >= CASES.length) {
        this.finishTerm(false);
        return;
      }
      this.advanceToCase(this.state.caseIndex + 1);
    }
    startJudicialReviewHearing() {
      this.audio.play("murmur", 0.75);
      this.audio.play("overturn", 0.65);
      bus.emit("bench:murmur");
      const offset = this.state.caseIndex % REVIEW_QUESTIONS.length;
      this.hearingQueue = [];
      for (let i = 0; i < 3; i++) {
        this.hearingQueue.push(REVIEW_QUESTIONS[(offset + i) % REVIEW_QUESTIONS.length]);
      }
      this.state.screen = "hearing";
      this.state.hearingIndex = 0;
      this.state.hearingCorrect = 0;
      this.state.hearingTotal = this.hearingQueue.length;
      this.state.hearingFeedback = null;
      this.emitState();
    }
    answerHearing(optionId) {
      if (this.state.screen !== "hearing") return;
      const q = this.getCurrentHearingQuestion();
      if (!q) return;
      const correct = optionId === q.correctOptionId;
      if (correct) {
        this.state.hearingCorrect += 1;
        this.audio.play("affirm", 0.7);
        this.state.hearingFeedback = `Correct: ${q.explanation}`;
      } else {
        this.audio.play("overturn", 0.7);
        this.state.hearingFeedback = `Incorrect: ${q.explanation}`;
      }
      if (this.state.hearingIndex + 1 < this.hearingQueue.length) {
        this.state.hearingIndex += 1;
        this.emitState();
        return;
      }
      const passed = this.state.hearingCorrect >= 2;
      if (passed) {
        this.state.reputation = this.clampRep(Math.max(55, this.state.reputation + 22));
        this.state.consecutiveReversals = 0;
        this.state.lives = Math.max(1, this.state.lives);
        this.audio.play("gavel", 0.9);
        bus.emit("bench:gavel-strike", 1);
        bus.emit("bench:stamp", "AFFIRMED");
        this.advanceToCase(this.state.caseIndex + 1);
      } else {
        this.finishTerm(true);
      }
    }
    advanceToCase(nextIndex) {
      this.state.screen = "playing";
      this.state.caseIndex = nextIndex;
      this.state.step = "evidence";
      this.state.scaleBalance = 0;
      this.state.inspectedEvidenceIds = [];
      this.state.specialEventResolved = false;
      this.state.specialEventResultText = null;
      this.state.specialEventWasProper = null;
      this.state.selectedAmendment = null;
      this.state.selectedTestId = null;
      this.state.selectedRuling = null;
      this.state.lastOutcome = null;
      this.state.hearingFeedback = null;
      bus.emit("bench:scale-tilt", 0);
      this.syncPlayerSummary();
      this.emitState();
    }
    finishTerm(removedFromBench) {
      this.state.screen = "gameover";
      this.state.removedFromBench = removedFromBench;
      this.syncPlayerSummary();
      const casesHeard = this.state.affirmedCount + this.state.overturnedCount;
      const pct = casesHeard > 0 ? Math.round(this.state.affirmedCount / casesHeard * 100) : 0;
      this.lifetimeRecord = {
        bestReputation: Math.max(this.lifetimeRecord.bestReputation, this.state.reputation),
        bestAffirmancePct: Math.max(this.lifetimeRecord.bestAffirmancePct, pct),
        termsCompleted: this.lifetimeRecord.termsCompleted + 1,
        totalAffirmed: this.lifetimeRecord.totalAffirmed + this.state.affirmedCount
      };
      void saveState(STORAGE_KEY_RECORD, this.lifetimeRecord).catch(() => {
      });
      if (removedFromBench) {
        this.audio.play("overturn", 0.85);
      } else {
        this.audio.play("affirm", 0.85);
      }
      this.emitState();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.state.muted = muted;
      this.emitState();
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    sim(_seconds) {
      if (this.paused) return;
    }
    dispose() {
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    }
    clampRep(val) {
      return Math.max(0, Math.min(100, Math.round(val)));
    }
    clampBalance(val) {
      return Math.max(-1, Math.min(1, val));
    }
    computeRank(rep, affirmPct, removed) {
      if (removed) return "Removed by Appellate Panel";
      if (rep >= 90 && affirmPct >= 85) return "Chief Constitutional Jurist";
      if (rep >= 75 && affirmPct >= 70) return "Distinguished Federal Magistrate";
      if (rep >= 55) return "Circuit Bench Jurist";
      return "Probationary Magistrate";
    }
    syncPlayerSummary() {
      const heard = this.state.affirmedCount + this.state.overturnedCount;
      const pct = heard > 0 ? Math.round(this.state.affirmedCount / heard * 100) : 100;
      this.state.player = {
        reputation: this.state.reputation,
        rank: this.computeRank(this.state.reputation, pct, this.state.removedFromBench)
      };
    }
    emitState() {
      bus.emit("state:changed", this.getState());
    }
  };

  // src/scenes/BenchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BenchScene = class extends import_phaser.default.Scene {
    bg;
    vignette;
    // Brass Justice Scale assembly
    scaleRoot;
    scalePillar;
    scaleBeam;
    leftPan;
    rightPan;
    leftPanLabel;
    rightPanLabel;
    // Gavel assembly
    gavelRoot;
    soundBlock;
    gavelSprite;
    // Stamp overlay on canvas
    stampContainer;
    stampBg;
    stampText;
    // Ambient dust motes
    motes = [];
    // Scale spring physics state
    targetBalance = 0;
    // -1 (Liberty) to +1 (State)
    currentBalance = 0;
    balanceVelocity = 0;
    idleTime = 0;
    boundOnTilt;
    boundOnGavel;
    boundOnStamp;
    boundOnMurmur;
    boundOnResize;
    constructor() {
      super({ key: "BenchScene" });
    }
    preload() {
      this.load.image("bench_bg", "assets/backgrounds/bench_bg.png");
      this.load.image("scale_pillar", "assets/sprites/scale_pillar.png");
      this.load.image("scale_beam", "assets/sprites/scale_beam.png");
      this.load.image("scale_pan", "assets/sprites/scale_pan.png");
      this.load.image("gavel", "assets/sprites/gavel.png");
      this.load.image("sound_block", "assets/sprites/sound_block.png");
      this.load.image("seal_emblem", "assets/sprites/seal_emblem.png");
    }
    create() {
      this.targetBalance = 0;
      this.currentBalance = 0;
      this.balanceVelocity = 0;
      this.idleTime = 0;
      this.motes = [];
      this.bg = this.add.image(0, 0, "bench_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.vignette = this.add.graphics().setDepth(1);
      this.scaleRoot = this.add.container(0, 0).setDepth(4);
      this.scalePillar = this.add.image(0, 0, "scale_pillar").setOrigin(0.5, 0.96);
      this.scaleBeam = this.add.image(0, -252, "scale_beam").setOrigin(0.5, 0.62);
      this.leftPan = this.add.image(-172, -252, "scale_pan").setOrigin(0.5, 0.07);
      this.rightPan = this.add.image(172, -252, "scale_pan").setOrigin(0.5, 0.07);
      const labelStyle = {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "18px",
        color: "#fdf3dc",
        backgroundColor: "#26140acc",
        padding: { x: 8, y: 3 },
        align: "center"
      };
      this.leftPanLabel = this.add.text(-172, -16, "LIBERTY", labelStyle).setOrigin(0.5, 0.5);
      this.rightPanLabel = this.add.text(172, -16, "STATE", labelStyle).setOrigin(0.5, 0.5);
      this.scaleRoot.add([
        this.scalePillar,
        this.leftPan,
        this.rightPan,
        this.scaleBeam,
        this.leftPanLabel,
        this.rightPanLabel
      ]);
      this.gavelRoot = this.add.container(0, 0).setDepth(5);
      this.soundBlock = this.add.image(0, 42, "sound_block").setOrigin(0.5, 0.5).setScale(0.68);
      this.gavelSprite = this.add.image(-42, -14, "gavel").setOrigin(0.28, 0.72).setScale(0.64).setAngle(-12);
      this.gavelRoot.add([this.soundBlock, this.gavelSprite]);
      this.stampContainer = this.add.container(0, 0).setDepth(12).setAlpha(0);
      this.stampBg = this.add.graphics();
      this.stampText = this.add.text(0, 0, "AFFIRMED", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#1b5e36"
      }).setOrigin(0.5, 0.5);
      this.stampContainer.add([this.stampBg, this.stampText]);
      const w = this.scale.width;
      const h = this.scale.height;
      for (let i = 0; i < 18; i++) {
        const mote = this.add.circle(
          import_phaser.default.Math.Between(20, Math.max(40, w - 20)),
          import_phaser.default.Math.Between(20, Math.max(40, h - 20)),
          import_phaser.default.Math.FloatBetween(1.4, 3.2),
          16044938,
          0.22
        ).setDepth(2);
        this.motes.push({
          sprite: mote,
          vx: import_phaser.default.Math.FloatBetween(-6, 8),
          vy: import_phaser.default.Math.FloatBetween(-9, -3),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.12, 0.32),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.boundOnTilt = (bal) => {
        this.targetBalance = import_phaser.default.Math.Clamp(bal, -1, 1);
        this.spawnBrassGlints();
      };
      this.boundOnGavel = (intensity = 1) => {
        this.animateGavelStrike(intensity);
      };
      this.boundOnStamp = (stamp) => {
        this.animateStampSlam(stamp);
      };
      this.boundOnMurmur = () => {
        this.cameras.main.shake(180, 25e-4);
      };
      this.boundOnResize = (gameSize) => {
        this.layoutBench(gameSize.width, gameSize.height);
      };
      bus.on("bench:scale-tilt", this.boundOnTilt);
      bus.on("bench:gavel-strike", this.boundOnGavel);
      bus.on("bench:stamp", this.boundOnStamp);
      bus.on("bench:murmur", this.boundOnMurmur);
      this.scale.on("resize", this.boundOnResize);
      this.events.once("shutdown", () => {
        bus.off("bench:scale-tilt", this.boundOnTilt);
        bus.off("bench:gavel-strike", this.boundOnGavel);
        bus.off("bench:stamp", this.boundOnStamp);
        bus.off("bench:murmur", this.boundOnMurmur);
        this.scale.off("resize", this.boundOnResize);
      });
      this.layoutBench(this.scale.width, this.scale.height);
    }
    layoutBench(width, height) {
      if (!this.bg) return;
      const bgScale = Math.max(width / this.bg.width, height / this.bg.height);
      this.bg.setPosition(width * 0.5, height * 0.5).setScale(bgScale);
      this.vignette.clear();
      const compact = width < 920 || height < 460;
      const scaleX = width < 640 ? width * 0.24 : Math.max(138, Math.min(width * 0.15, 200));
      const scaleY = height * (compact ? 0.62 : 0.61);
      const desiredScaleH = Math.min(height * 0.4, width * 0.23, 300);
      const scaleFactor = import_phaser.default.Math.Clamp(desiredScaleH / 380, 0.34, 0.72);
      this.scaleRoot.setPosition(scaleX, scaleY).setScale(scaleFactor);
      const gavelScale = import_phaser.default.Math.Clamp(scaleFactor * 0.8, 0.3, 0.56);
      this.gavelRoot.setPosition(scaleX + 8, Math.min(height - 122, scaleY + 96 * scaleFactor)).setScale(gavelScale);
      this.gavelRoot.setVisible(height > 470 && width >= 640);
      this.stampContainer.setPosition(scaleX, height * 0.2);
    }
    animateGavelStrike(intensity) {
      if (!this.gavelSprite) return;
      this.tweens.killTweensOf(this.gavelSprite);
      this.gavelSprite.setAngle(-12);
      this.tweens.chain({
        targets: this.gavelSprite,
        tweens: [
          { angle: -42, duration: 110, ease: "Cubic.easeOut" },
          {
            angle: 14,
            duration: 85,
            ease: "Cubic.easeIn",
            onComplete: () => {
              this.cameras.main.shake(130, 4e-3 * intensity);
              this.spawnImpactSparks();
            }
          },
          { angle: -12, duration: 240, ease: "Back.easeOut" }
        ]
      });
    }
    animateStampSlam(stamp) {
      if (!this.stampContainer) return;
      const isGreen = stamp === "AFFIRMED";
      const isAmber = stamp === "SUPPRESSED";
      const colorHex = isGreen ? "#1b5e36" : isAmber ? "#7a4b12" : "#961e1e";
      const strokeNum = isGreen ? 1793590 : isAmber ? 8014610 : 9838110;
      this.stampText.setText(stamp).setColor(colorHex);
      const padX = 24;
      const padY = 12;
      const boxW = Math.max(180, this.stampText.width + padX * 2);
      const boxH = this.stampText.height + padY * 2;
      this.stampBg.clear();
      this.stampBg.fillStyle(16314591, 0.92);
      this.stampBg.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 8);
      this.stampBg.lineStyle(5, strokeNum, 0.95);
      this.stampBg.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 8);
      this.tweens.killTweensOf(this.stampContainer);
      this.stampContainer.setAlpha(0).setScale(1.85).setAngle(-9);
      this.tweens.chain({
        targets: this.stampContainer,
        tweens: [
          { alpha: 1, scale: 0.92, duration: 140, ease: "Cubic.easeIn" },
          { scale: 1, duration: 120, ease: "Back.easeOut" },
          { alpha: 1, duration: 1650 },
          { alpha: 0, duration: 420, ease: "Sine.easeIn" }
        ]
      });
    }
    spawnBrassGlints() {
      if (!this.scaleRoot) return;
      const cx = this.scaleRoot.x;
      const cy = this.scaleRoot.y - 160 * this.scaleRoot.scaleY;
      for (let i = 0; i < 6; i++) {
        const p = this.add.circle(
          cx + import_phaser.default.Math.Between(-50, 50),
          cy + import_phaser.default.Math.Between(-25, 25),
          import_phaser.default.Math.FloatBetween(2, 4),
          16242818,
          0.85
        ).setDepth(10);
        this.tweens.add({
          targets: p,
          x: p.x + import_phaser.default.Math.Between(-24, 24),
          y: p.y - import_phaser.default.Math.Between(18, 42),
          alpha: 0,
          scale: 0.2,
          duration: 520,
          ease: "Quad.easeOut",
          onComplete: () => p.destroy()
        });
      }
    }
    spawnImpactSparks() {
      if (!this.gavelRoot || !this.gavelRoot.visible) return;
      const cx = this.gavelRoot.x + 10;
      const cy = this.gavelRoot.y + 12;
      for (let i = 0; i < 8; i++) {
        const ang = import_phaser.default.Math.FloatBetween(-Math.PI, 0);
        const dist = import_phaser.default.Math.FloatBetween(18, 44);
        const p = this.add.circle(cx, cy, import_phaser.default.Math.FloatBetween(2, 3.6), 15977588, 0.9).setDepth(11);
        this.tweens.add({
          targets: p,
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist,
          alpha: 0,
          duration: 360,
          ease: "Cubic.easeOut",
          onComplete: () => p.destroy()
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.idleTime += dt;
      const subtleIdle = Math.sin(this.idleTime * 1.4) * 0.04;
      const desired = import_phaser.default.Math.Clamp(this.targetBalance + subtleIdle, -1, 1);
      const springK = 22;
      const damping = 5.4;
      const accel = (desired - this.currentBalance) * springK - this.balanceVelocity * damping;
      this.balanceVelocity += accel * dt;
      this.currentBalance += this.balanceVelocity * dt;
      const maxAngleRad = import_phaser.default.Math.DegToRad(16);
      const beamAngleRad = this.currentBalance * maxAngleRad;
      this.scaleBeam.setRotation(beamAngleRad);
      const pivotY = -252;
      const armLen = 172;
      const cos = Math.cos(beamAngleRad);
      const sin = Math.sin(beamAngleRad);
      const leftTipX = -armLen * cos;
      const leftTipY = pivotY - armLen * sin;
      const rightTipX = armLen * cos;
      const rightTipY = pivotY + armLen * sin;
      this.leftPan.setPosition(leftTipX, leftTipY);
      this.rightPan.setPosition(rightTipX, rightTipY);
      const panSway = -this.balanceVelocity * 0.08;
      this.leftPan.setRotation(panSway);
      this.rightPan.setRotation(panSway);
      this.leftPanLabel.setPosition(leftTipX, leftTipY + 232);
      this.rightPanLabel.setPosition(rightTipX, rightTipY + 232);
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.motes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.idleTime * 1.6 + m.phase));
        if (m.sprite.y < -10) {
          m.sprite.y = h + 10;
          m.sprite.x = import_phaser.default.Math.Between(10, Math.max(20, w - 10));
        }
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
      }
    }
  };

  // src/ui/CourtroomUI.ts
  var CourtroomUI = class {
    container;
    controller;
    boundRender;
    constructor(container, controller) {
      this.container = container;
      this.controller = controller;
      this.boundRender = (state) => this.render(state);
      bus.on("state:changed", this.boundRender);
      this.render(this.controller.getState());
    }
    destroy() {
      bus.off("state:changed", this.boundRender);
    }
    render(state) {
      if (state.screen === "title") {
        this.renderTitleScreen();
        return;
      }
      if (state.screen === "gameover") {
        this.renderBenchSummary(state);
        return;
      }
      if (state.screen === "hearing") {
        this.renderHearingModal(state);
        return;
      }
      this.renderCourtroomDesk(state);
    }
    renderTitleScreen() {
      const rec = this.controller.getLifetimeRecord();
      const hasRecord = rec.termsCompleted > 0;
      this.container.innerHTML = `
      <div class="title-screen interactive">
        <div class="title-card">
          <img class="title-seal" src="assets/sprites/seal_emblem.png" alt="Federal Judicial Seal" />
          <p class="title-kicker">United States District Bench &middot; Civics Edition</p>
          <h1 class="title-heading">Bill of Rights Bench</h1>
          <p class="title-subtitle">
            Preside over eight constitutional disputes. Inspect evidence, match the governing
            Amendment and legal test, and weigh individual liberty against government interest.
          </p>
          ${hasRecord ? `<div class="title-record">Best Affirmance: ${rec.bestAffirmancePct}% &middot; Peak Reputation: ${rec.bestReputation}/100</div>` : ""}
          <button type="button" id="btn-start-term" class="btn-primary">Start Bench</button>
        </div>
      </div>
    `;
      const titleEl = this.container.querySelector(".title-screen");
      const triggerStart = () => {
        if (this.controller.getState().screen === "title") {
          this.controller.startNewTerm();
        }
      };
      titleEl?.addEventListener("click", triggerStart);
      const onKey = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          window.removeEventListener("keydown", onKey);
          triggerStart();
        }
      };
      window.addEventListener("keydown", onKey);
    }
    renderHudBar(state) {
      const lowRep = state.reputation <= 40;
      const muteLabel = state.muted ? "Sound: Off" : "Sound: On";
      return `
      <header class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Docket</span>
            <strong>Case ${state.caseIndex + 1} / ${state.totalCases}</strong>
          </div>
          <div class="hud-pill interactive" title="Judicial Reputation">
            <span>Reputation</span>
            <div class="rep-track">
              <div class="rep-fill ${lowRep ? "low" : ""}" style="width: ${state.reputation}%"></div>
            </div>
            <strong>${state.reputation}</strong>
          </div>
          <div class="hud-pill interactive">
            <span>Affirmed</span>
            <strong>${state.affirmedCount}</strong>
          </div>
        </div>
        <div class="hud-group">
          <button type="button" id="btn-mute-toggle" class="hud-icon-btn interactive" aria-label="Toggle Audio">
            ${muteLabel}
          </button>
        </div>
      </header>
    `;
    }
    renderCourtroomDesk(state) {
      const currentCase = this.controller.getCurrentCase();
      const balanceLabel = state.scaleBalance < -0.15 ? "Tilting: Individual Liberty" : state.scaleBalance > 0.15 ? "Tilting: Government Interest" : "Scales Balanced";
      const inspectedCount = state.inspectedEvidenceIds.length;
      const totalEvidence = currentCase.evidence.length;
      let bodyHtml = "";
      let footerHtml = "";
      if (state.step === "evidence") {
        const evidenceCards = currentCase.evidence.map((ev) => {
          const isInspected = state.inspectedEvidenceIds.includes(ev.id);
          return `
            <button type="button" class="evidence-card ${isInspected ? "inspected" : ""}" data-evidence="${ev.id}">
              <div class="evidence-card-head">
                <span>${ev.title}</span>
                <span class="evidence-badge">${isInspected ? "Reviewed" : ev.tag}</span>
              </div>
              <div class="evidence-text">
                ${isInspected ? ev.detail : "Tap to unseal and inspect this exhibit."}
              </div>
            </button>
          `;
        }).join("");
        let incidentHtml = "";
        if (currentCase.specialEvent) {
          const evt = currentCase.specialEvent;
          if (!state.specialEventResolved) {
            const choiceBtns = evt.choices.map(
              (c, idx) => `
              <button type="button" class="${idx === 0 ? "btn-brass" : "btn-crimson"}" data-event-choice="${c.id}">
                ${c.label}
              </button>`
            ).join("");
            incidentHtml = `
            <div class="incident-box">
              <div class="incident-title">Courtroom Incident &mdash; ${evt.title}</div>
              <div class="incident-desc">${evt.prompt}</div>
              <div class="incident-actions">${choiceBtns}</div>
            </div>
          `;
          } else {
            incidentHtml = `
            <div class="incident-box resolved">
              <div class="incident-title">Bench Order Recorded</div>
              <div class="incident-desc">${state.specialEventResultText ?? ""}</div>
            </div>
          `;
          }
        }
        bodyHtml = `
        <div class="case-brief-box">
          <strong>${currentCase.category}:</strong> ${currentCase.summary}
        </div>
        <div class="section-label">
          <span>Case Evidence Files (${inspectedCount}/${totalEvidence} Reviewed)</span>
          <span>Tap exhibits to weigh facts</span>
        </div>
        <div class="evidence-grid">${evidenceCards}</div>
        ${incidentHtml}
      `;
        const eventPending = Boolean(currentCase.specialEvent && !state.specialEventResolved);
        footerHtml = `
        <span class="footer-status">
          ${eventPending ? "Address the courtroom incident before selecting an Amendment." : "Inspect exhibits, then select the governing Amendment."}
        </span>
        <button type="button" id="btn-to-amendment" class="btn-primary" ${eventPending ? "disabled" : ""}>
          Select Amendment &rarr;
        </button>
      `;
      } else if (state.step === "amendment") {
        const cards = AMENDMENT_CARDS.map((am) => {
          const selected = state.selectedAmendment === am.id;
          return `
          <button type="button" class="amendment-card ${selected ? "selected" : ""}" data-amendment="${am.id}">
            <div class="amendment-num">${am.numeral}</div>
            <div class="amendment-name">${am.label}</div>
            <div class="amendment-summary">${am.summary}</div>
          </button>
        `;
        }).join("");
        bodyHtml = `
        <div class="case-brief-box">
          <strong>Issue Before the Bench:</strong> ${currentCase.summary}
        </div>
        <div class="section-label">
          <span>Bill of Rights Parchment Deck</span>
          <span>Select the governing Amendment</span>
        </div>
        <div class="amendment-grid">${cards}</div>
      `;
        footerHtml = `
        <button type="button" id="btn-back-evidence" class="btn-brass">&larr; Evidence</button>
        <button type="button" id="btn-to-ruling" class="btn-primary" ${state.selectedAmendment ? "" : "disabled"}>
          Apply Legal Test &rarr;
        </button>
      `;
      } else if (state.step === "ruling") {
        const testsHtml = currentCase.legalTests.map((t) => {
          const selected = state.selectedTestId === t.id;
          return `
            <button type="button" class="choice-btn ${selected ? "selected" : ""}" data-test="${t.id}">
              <span class="choice-btn-title">${t.name}</span>
              <span class="choice-btn-sub">${t.description}</span>
            </button>
          `;
        }).join("");
        const canRule = Boolean(state.selectedAmendment && state.selectedTestId && state.selectedRuling);
        bodyHtml = `
        <div class="section-label">
          <span>Step 3A &middot; Governing Legal Test</span>
          <span>Selected: ${state.selectedAmendment ?? ""} Amendment</span>
        </div>
        <div class="choice-list">${testsHtml}</div>
        <div class="section-label">
          <span>Step 3B &middot; Constitutional Balance Ruling</span>
          <span>Weigh Liberty vs. Government Interest</span>
        </div>
        <div class="ruling-pair">
          <button type="button" class="choice-btn ${state.selectedRuling === "liberty" ? "selected" : ""}" data-ruling="liberty">
            <span class="choice-btn-title">${currentCase.libertyRulingLabel}</span>
            <span class="choice-btn-sub">${currentCase.libertyRulingSub}</span>
          </button>
          <button type="button" class="choice-btn ${state.selectedRuling === "government" ? "selected" : ""}" data-ruling="government">
            <span class="choice-btn-title">${currentCase.governmentRulingLabel}</span>
            <span class="choice-btn-sub">${currentCase.governmentRulingSub}</span>
          </button>
        </div>
      `;
        footerHtml = `
        <button type="button" id="btn-back-amendment" class="btn-brass">&larr; Amendment</button>
        <button type="button" id="btn-submit-ruling" class="btn-primary" ${canRule ? "" : "disabled"}>
          Strike Gavel &amp; Rule
        </button>
      `;
      } else if (state.step === "feedback" && state.lastOutcome) {
        const out = state.lastOutcome;
        const repSign = out.reputationDelta >= 0 ? `+${out.reputationDelta}` : `${out.reputationDelta}`;
        bodyHtml = `
        <div class="feedback-banner ${out.affirmed ? "" : "overturned"}">
          <div>
            <div style="font-family: 'VarelaRound', sans-serif; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em;">
              Circuit Court of Appeals Decision
            </div>
            <div style="font-size: 17px; font-weight: 700; margin-top: 2px;">
              ${out.affirmed ? "Your constitutional ruling stands!" : "Your ruling was reversed on appeal."}
              (${repSign} Reputation)
            </div>
          </div>
          <div class="stamp-badge ${out.affirmed ? "affirmed" : "overturned"}">
            ${out.affirmed ? "AFFIRMED" : "OVERTURNED"}
          </div>
        </div>
        <div class="feedback-breakdown">
          <div class="breakdown-item ${out.amendmentCorrect ? "ok" : "miss"}">
            <strong>Amendment</strong>
            ${out.amendmentCorrect ? "Matched: " : "Correct: "}${currentCase.correctAmendment} Amendment
          </div>
          <div class="breakdown-item ${out.testCorrect ? "ok" : "miss"}">
            <strong>Legal Test</strong>
            ${out.testCorrect ? "Applied Properly" : "Misapplied Test"}
          </div>
          <div class="breakdown-item ${out.rulingCorrect ? "ok" : "miss"}">
            <strong>Balance Ruling</strong>
            ${out.rulingCorrect ? "Constitutionally Sound" : "Reversed on Balance"}
          </div>
        </div>
        <div class="case-brief-box">
          <strong>Appellate Opinion:</strong> ${out.explanation}
        </div>
      `;
        const isLast = state.caseIndex + 1 >= state.totalCases;
        footerHtml = `
        <span class="footer-status">
          ${state.reputation <= 38 || state.consecutiveReversals >= 2 ? "Warning: Appellate Panel Judicial Review pending!" : "Docket opinion recorded."}
        </span>
        <button type="button" id="btn-next-case" class="btn-primary">
          ${isLast ? "View Bench Summary &rarr;" : "Next Case &rarr;"}
        </button>
      `;
      }
      const tabClass = (t) => {
        if (state.step === t) return "step-tab active";
        if (t === "evidence" && state.step !== "evidence") return "step-tab done";
        if (t === "amendment" && (state.step === "ruling" || state.step === "feedback")) return "step-tab done";
        if (t === "ruling" && state.step === "feedback") return "step-tab done";
        return "step-tab";
      };
      this.container.innerHTML = `
      ${this.renderHudBar(state)}
      <main class="bench-workspace">
        <aside class="scale-stage-col">
          <div class="scale-readout">
            <div class="scale-readout-title">Brass Justice Scale</div>
            <div class="scale-readout-balance">${balanceLabel}</div>
            <div class="scale-readout-hint">Liberty &larr; &bull; &rarr; State</div>
          </div>
        </aside>
        <section class="docket-panel interactive">
          <div class="docket-header">
            <div>
              <div class="docket-case-num">${currentCase.docketNumber}</div>
              <h2 class="docket-title">${currentCase.title}</h2>
            </div>
            <div class="step-tabs">
              <button type="button" class="${tabClass("evidence")}" data-step-tab="evidence">1. Evidence</button>
              <button type="button" class="${tabClass("amendment")}" data-step-tab="amendment">2. Amendment</button>
              <button type="button" class="${tabClass("ruling")}" data-step-tab="ruling">3. Ruling</button>
            </div>
          </div>
          <div class="docket-body">${bodyHtml}</div>
          <div class="docket-footer">${footerHtml}</div>
        </section>
      </main>
    `;
      this.bindDeskListeners(state);
    }
    bindDeskListeners(state) {
      this.container.querySelector("#btn-mute-toggle")?.addEventListener("click", () => {
        this.controller.toggleMute();
      });
      if (state.step !== "feedback") {
        const currentCase = this.controller.getCurrentCase();
        const eventPending = Boolean(currentCase.specialEvent && !state.specialEventResolved);
        this.container.querySelectorAll("[data-step-tab]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const target = btn.dataset.stepTab;
            if (target === "evidence") this.controller.setStep("evidence");
            else if (target === "amendment" && !eventPending) this.controller.setStep("amendment");
            else if (target === "ruling" && !eventPending && state.selectedAmendment) {
              this.controller.setStep("ruling");
            }
          });
        });
      }
      this.container.querySelectorAll("[data-evidence]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.evidence) this.controller.inspectEvidence(btn.dataset.evidence);
        });
      });
      this.container.querySelectorAll("[data-event-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.eventChoice) this.controller.resolveSpecialEvent(btn.dataset.eventChoice);
        });
      });
      this.container.querySelectorAll("[data-amendment]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.amendment) {
            this.controller.selectAmendment(btn.dataset.amendment);
          }
        });
      });
      this.container.querySelectorAll("[data-test]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.test) this.controller.selectLegalTest(btn.dataset.test);
        });
      });
      this.container.querySelectorAll("[data-ruling]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.ruling) this.controller.selectRuling(btn.dataset.ruling);
        });
      });
      this.container.querySelector("#btn-to-amendment")?.addEventListener("click", () => {
        this.controller.setStep("amendment");
      });
      this.container.querySelector("#btn-back-evidence")?.addEventListener("click", () => {
        this.controller.setStep("evidence");
      });
      this.container.querySelector("#btn-to-ruling")?.addEventListener("click", () => {
        this.controller.setStep("ruling");
      });
      this.container.querySelector("#btn-back-amendment")?.addEventListener("click", () => {
        this.controller.setStep("amendment");
      });
      this.container.querySelector("#btn-submit-ruling")?.addEventListener("click", () => {
        this.controller.submitRuling();
      });
      this.container.querySelector("#btn-next-case")?.addEventListener("click", () => {
        this.controller.nextCase();
      });
    }
    renderHearingModal(state) {
      const q = this.controller.getCurrentHearingQuestion();
      if (!q) return;
      const optionsHtml = q.options.map(
        (opt) => `
        <button type="button" class="choice-btn" data-hearing-opt="${opt.id}">
          <span class="choice-btn-title">${opt.label}</span>
        </button>`
      ).join("");
      this.container.innerHTML = `
      ${this.renderHudBar(state)}
      <div class="modal-backdrop interactive">
        <div class="modal-card hearing">
          <div class="incident-title">Mandatory Judicial Review Hearing</div>
          <h2 class="docket-title">Appellate Panel Summons (${state.hearingIndex + 1} / ${state.hearingTotal})</h2>
          <p style="margin: 0; font-size: 14.5px; color: var(--ink-muted);">
            Repeated reversals have triggered a review of your seat. Answer at least 2 of 3 constitutional principles accurately to retain your bench.
          </p>
          ${state.hearingFeedback ? `<div class="case-brief-box">${state.hearingFeedback}</div>` : ""}
          <div class="case-brief-box">
            <strong>Panel Question:</strong> ${q.prompt}
          </div>
          <div class="choice-list">${optionsHtml}</div>
        </div>
      </div>
    `;
      this.container.querySelector("#btn-mute-toggle")?.addEventListener("click", () => {
        this.controller.toggleMute();
      });
      this.container.querySelectorAll("[data-hearing-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.hearingOpt) this.controller.answerHearing(btn.dataset.hearingOpt);
        });
      });
    }
    renderBenchSummary(state) {
      const heard = state.affirmedCount + state.overturnedCount;
      const affirmPct = heard > 0 ? Math.round(state.affirmedCount / heard * 100) : 0;
      const rec = this.controller.getLifetimeRecord();
      this.container.innerHTML = `
      <div class="modal-backdrop interactive">
        <div class="modal-card" style="text-align: center; align-items: center;">
          <img class="title-seal" src="assets/sprites/seal_emblem.png" alt="Judicial Seal" />
          <p class="title-kicker">${state.removedFromBench ? "Appellate Panel Removal" : "Term Concluded"}</p>
          <h2 class="title-heading" style="font-size: 30px;">${state.player.rank}</h2>
          <div class="summary-stats" style="width: 100%;">
            <div class="stat-tile">
              <div class="val">${heard}</div>
              <div class="lbl">Cases Heard</div>
            </div>
            <div class="stat-tile">
              <div class="val">${affirmPct}%</div>
              <div class="lbl">Affirmance Rate</div>
            </div>
            <div class="stat-tile">
              <div class="val">${state.reputation}/100</div>
              <div class="lbl">Reputation</div>
            </div>
          </div>
          <div class="case-brief-box" style="width: 100%; text-align: left;">
            <strong>Docket Record:</strong> ${state.affirmedCount} Affirmed, ${state.overturnedCount} Overturned,
            ${state.specialActionsProper} Special Bench Orders upheld.
            Lifetime Best: ${rec.bestAffirmancePct}% Affirmance &middot; ${rec.bestReputation}/100 Reputation.
          </div>
          <button type="button" id="btn-restart-term" class="btn-primary">Preside New Term</button>
        </div>
      </div>
    `;
      this.container.querySelector("#btn-restart-term")?.addEventListener("click", () => {
        this.controller.startNewTerm();
      });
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
    const audio = new CourtroomAudio();
    void audio.preload();
    const controller = new GameController(audio);
    await controller.initStorage();
    const phaserParent = document.getElementById("phaser-container");
    const uiOverlay = document.getElementById("ui-overlay");
    if (!phaserParent || !uiOverlay) {
      throw new Error("Missing #phaser-container or #ui-overlay in index.html");
    }
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: phaserParent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1d100a",
      antialias: true,
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: [BenchScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    new CourtroomUI(uiOverlay, controller);
    window.game = {
      get state() {
        return controller.getState();
      },
      sim(seconds) {
        controller.sim(seconds);
      },
      pause() {
        controller.pause();
        game.scene.pause("BenchScene");
      },
      resume() {
        controller.resume();
        game.scene.resume("BenchScene");
      },
      startNewTerm: () => controller.startNewTerm(),
      inspectEvidence: (id) => controller.inspectEvidence(id),
      resolveSpecialEvent: (choiceId) => controller.resolveSpecialEvent(choiceId),
      selectAmendment: (id) => controller.selectAmendment(id),
      selectLegalTest: (testId) => controller.selectLegalTest(testId),
      selectRuling: (side) => controller.selectRuling(side),
      submitRuling: () => controller.submitRuling(),
      nextCase: () => controller.nextCase(),
      answerHearing: (optId) => controller.answerHearing(optId),
      toggleMute: () => controller.toggleMute()
    };
    const onFirstGesture = () => {
      audio.unlockAndStartBgm();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTBzOWhOQi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL2Nhc2VzLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvZ2FtZS9HYW1lQ29udHJvbGxlci50cyIsICIuLi9zcmMvc2NlbmVzL0JlbmNoU2NlbmUudHMiLCAiLi4vc3JjL3VpL0NvdXJ0cm9vbVVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDb3VydHJvb21BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuL2dhbWUvR2FtZUNvbnRyb2xsZXInO1xuaW1wb3J0IHsgQmVuY2hTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0JlbmNoU2NlbmUnO1xuaW1wb3J0IHsgQ291cnRyb29tVUkgfSBmcm9tICcuL3VpL0NvdXJ0cm9vbVVJJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBvZmZsaW5lIEBmb250LWZhY2UgZm9udHMgYmVmb3JlIGluaXRpYWxpemluZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgZm9udHMgaWYgbmVlZGVkXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQ291cnRyb29tQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgY29udHJvbGxlciA9IG5ldyBHYW1lQ29udHJvbGxlcihhdWRpbyk7XG4gIGF3YWl0IGNvbnRyb2xsZXIuaW5pdFN0b3JhZ2UoKTtcblxuICBjb25zdCBwaGFzZXJQYXJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2VyLWNvbnRhaW5lcicpO1xuICBjb25zdCB1aU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktb3ZlcmxheScpO1xuICBpZiAoIXBoYXNlclBhcmVudCB8fCAhdWlPdmVybGF5KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNwaGFzZXItY29udGFpbmVyIG9yICN1aS1vdmVybGF5IGluIGluZGV4Lmh0bWwnKTtcbiAgfVxuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogcGhhc2VyUGFyZW50LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMWQxMDBhJyxcbiAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgcmVuZGVyOiB7XG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICBzY2VuZTogW0JlbmNoU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIG5ldyBDb3VydHJvb21VSSh1aU92ZXJsYXksIGNvbnRyb2xsZXIpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIGRlYnVnL3BsYXl0ZXN0IGhhbmRsZSBvbiB3aW5kb3cuZ2FtZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gY29udHJvbGxlci5nZXRTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29udHJvbGxlci5zaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGNvbnRyb2xsZXIucGF1c2UoKTtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0JlbmNoU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGNvbnRyb2xsZXIucmVzdW1lKCk7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnQmVuY2hTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnROZXdUZXJtOiAoKSA9PiBjb250cm9sbGVyLnN0YXJ0TmV3VGVybSgpLFxuICAgIGluc3BlY3RFdmlkZW5jZTogKGlkKSA9PiBjb250cm9sbGVyLmluc3BlY3RFdmlkZW5jZShpZCksXG4gICAgcmVzb2x2ZVNwZWNpYWxFdmVudDogKGNob2ljZUlkKSA9PiBjb250cm9sbGVyLnJlc29sdmVTcGVjaWFsRXZlbnQoY2hvaWNlSWQpLFxuICAgIHNlbGVjdEFtZW5kbWVudDogKGlkKSA9PiBjb250cm9sbGVyLnNlbGVjdEFtZW5kbWVudChpZCksXG4gICAgc2VsZWN0TGVnYWxUZXN0OiAodGVzdElkKSA9PiBjb250cm9sbGVyLnNlbGVjdExlZ2FsVGVzdCh0ZXN0SWQpLFxuICAgIHNlbGVjdFJ1bGluZzogKHNpZGUpID0+IGNvbnRyb2xsZXIuc2VsZWN0UnVsaW5nKHNpZGUpLFxuICAgIHN1Ym1pdFJ1bGluZzogKCkgPT4gY29udHJvbGxlci5zdWJtaXRSdWxpbmcoKSxcbiAgICBuZXh0Q2FzZTogKCkgPT4gY29udHJvbGxlci5uZXh0Q2FzZSgpLFxuICAgIGFuc3dlckhlYXJpbmc6IChvcHRJZCkgPT4gY29udHJvbGxlci5hbnN3ZXJIZWFyaW5nKG9wdElkKSxcbiAgICB0b2dnbGVNdXRlOiAoKSA9PiBjb250cm9sbGVyLnRvZ2dsZU11dGUoKSxcbiAgfTtcblxuICAvLyBVbmxvY2sgV2ViQXVkaW8gb24gdGhlIHZlcnkgZmlyc3QgdXNlciBnZXN0dXJlIGFueXdoZXJlIG9uIHNjcmVlblxuICBjb25zdCBvbkZpcnN0R2VzdHVyZSA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uRmlyc3RHZXN0dXJlKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uRmlyc3RHZXN0dXJlKTtcbiAgfTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25GaXJzdEdlc3R1cmUsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkZpcnN0R2VzdHVyZSwgeyBwYXNzaXZlOiB0cnVlIH0pO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnZ2F2ZWwnXG4gIHwgJ3BhcmNobWVudCdcbiAgfCAnc3RhbXAnXG4gIHwgJ3NjYWxlX2NoaW1lJ1xuICB8ICdhZmZpcm0nXG4gIHwgJ292ZXJ0dXJuJ1xuICB8ICdtdXJtdXInXG4gIHwgJ2NsaWNrJztcblxuY29uc3QgQVVESU9fVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY291cnRyb29tX2JnbS5tcDMnLFxuICBnYXZlbDogJ2Fzc2V0cy9hdWRpby9zZnhfZ2F2ZWwud2F2JyxcbiAgcGFyY2htZW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXJjaG1lbnQud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHNjYWxlX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FsZV9jaGltZS53YXYnLFxuICBhZmZpcm06ICdhc3NldHMvYXVkaW8vc2Z4X2FmZmlybS53YXYnLFxuICBvdmVydHVybjogJ2Fzc2V0cy9hdWRpby9zZnhfb3ZlcnR1cm4ud2F2JyxcbiAgbXVybXVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9tdXJtdXIud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgQ291cnRyb29tQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdib3JfYmVuY2hfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoQVVESU9fVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBhdWRpbyBmaWxlcyBmYWlsIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuOCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQW1lbmRtZW50Q2FyZCwgQ2FzZURhdGEsIFJldmlld1F1ZXN0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQU1FTkRNRU5UX0NBUkRTOiBBbWVuZG1lbnRDYXJkW10gPSBbXG4gIHtcbiAgICBpZDogJzFzdCcsXG4gICAgbnVtZXJhbDogJ0knLFxuICAgIGxhYmVsOiAnMXN0IEFtZW5kbWVudCcsXG4gICAgc2hvcnRUaXRsZTogJ1NwZWVjaCwgUHJlc3MgJiBBc3NlbWJseScsXG4gICAgc3VtbWFyeTogJ1Byb3RlY3RzIGV4cHJlc3Npb24sIHBlYWNlZnVsIGFzc2VtYmx5LCBwcmVzcywgYW5kIHJlbGlnaW9uIGZyb20gZ292ZXJubWVudCBjZW5zb3JzaGlwLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJzR0aCcsXG4gICAgbnVtZXJhbDogJ0lWJyxcbiAgICBsYWJlbDogJzR0aCBBbWVuZG1lbnQnLFxuICAgIHNob3J0VGl0bGU6ICdTZWFyY2hlcyAmIFNlaXp1cmVzJyxcbiAgICBzdW1tYXJ5OiAnUmVxdWlyZXMgcHJvYmFibGUgY2F1c2UgYW5kIHdhcnJhbnRzIGZvciBzZWFyY2hlcywgc3ViamVjdCB0byBuYXJyb3cgZXhjZXB0aW9ucy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICc1dGgnLFxuICAgIG51bWVyYWw6ICdWJyxcbiAgICBsYWJlbDogJzV0aCBBbWVuZG1lbnQnLFxuICAgIHNob3J0VGl0bGU6ICdTZWxmLUluY3JpbWluYXRpb24gJiBUYWtpbmdzJyxcbiAgICBzdW1tYXJ5OiAnQmFycyBjb21wZWxsZWQgc2VsZi1pbmNyaW1pbmF0aW9uLCBkb3VibGUgamVvcGFyZHksIGFuZCB1bmNvbXBlbnNhdGVkIHRha2luZ3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnNnRoJyxcbiAgICBudW1lcmFsOiAnVkknLFxuICAgIGxhYmVsOiAnNnRoIEFtZW5kbWVudCcsXG4gICAgc2hvcnRUaXRsZTogJ1NwZWVkeSBUcmlhbCAmIENvdW5zZWwnLFxuICAgIHN1bW1hcnk6ICdHdWFyYW50ZWVzIGEgc3BlZWR5IHB1YmxpYyB0cmlhbCwgaW1wYXJ0aWFsIGp1cnksIGNvbmZyb250YXRpb24sIGFuZCBjb3Vuc2VsLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJzh0aCcsXG4gICAgbnVtZXJhbDogJ1ZJSUknLFxuICAgIGxhYmVsOiAnOHRoIEFtZW5kbWVudCcsXG4gICAgc2hvcnRUaXRsZTogJ0JhaWwgJiBQdW5pc2htZW50JyxcbiAgICBzdW1tYXJ5OiAnRm9yYmlkcyBleGNlc3NpdmUgYmFpbCwgZXhjZXNzaXZlIGZpbmVzLCBhbmQgY3J1ZWwgb3IgdW51c3VhbCBwdW5pc2htZW50LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ0FTRVM6IENhc2VEYXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ2Nhc2UtMS1zdHVkZW50LXNwZWVjaCcsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LUNWLTAxMDQnLFxuICAgIHRpdGxlOiAnSG9sbG93YXkgdi4gT2FrcmlkZ2UgU2Nob29sIERpc3RyaWN0JyxcbiAgICBjYXRlZ29yeTogJ1N0dWRlbnQgU3ltYm9saWMgU3BlZWNoJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0hpZ2ggc2Nob29sIHN0dWRlbnRzIHdvcmUgc2lsZW50IGJsYWNrLWFuZC1nb2xkIFwiU2F2ZSB0aGUgTGlicmFyeVwiIGFybWJhbmRzIHRvIHByb3Rlc3QgZGlzdHJpY3QgbGlicmFyeSBjdXRzLiBUaGUgcHJpbmNpcGFsIHN1c3BlbmRlZCB0aGVtIGZvciBcInVuYXBwcm92ZWQgcG9saXRpY2FsIG1lc3NhZ2luZ1wiIGV2ZW4gdGhvdWdoIGNsYXNzZXMgcmFuIHBlYWNlZnVsbHkuJyxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2V2LTFhJyxcbiAgICAgICAgdGl0bGU6ICdQcmluY2lwYWwgU3VzcGVuc2lvbiBNZW1vJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBBJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdTdGF0ZXMgdGhlIGFybWJhbmRzIHdlcmUgYmFubmVkIHNvbGVseSB0byBhdm9pZCBcImNvbnRyb3ZlcnNpYWwgYnVkZ2V0IGRlYmF0ZXNcIiBpbiB0aGUgaGFsbHdheXMsIGNpdGluZyBubyBmaWdodHMgb3Igd2Fsa291dHMuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V2LTFiJyxcbiAgICAgICAgdGl0bGU6ICdIb21lcm9vbSBUZWFjaGVyIEFmZmlkYXZpdCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnQ29uZmlybXMgc3R1ZGVudHMgc2F0IHF1aWV0bHksIGNvbXBsZXRlZCBhbGwgYXNzaWdubWVudHMsIGFuZCBjYXVzZWQgemVybyBjbGFzc3Jvb20gZGlzcnVwdGlvbi4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4yOCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtMWMnLFxuICAgICAgICB0aXRsZTogJ0Rpc3RyaWN0IERyZXNzIENvZGUgUG9saWN5JyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBDJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdBbGxvd3Mgc3BvcnRzIHJpYmJvbnMgYW5kIGNsdWIgcGlucywgYnV0IHNpbmdsZXMgb3V0IHBvbGl0aWNhbCBhcm1iYW5kcyBmb3IgaW1tZWRpYXRlIHN1c3BlbnNpb24uJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMTgsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdEFtZW5kbWVudDogJzFzdCcsXG4gICAgbGVnYWxUZXN0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3RpbmtlcicsXG4gICAgICAgIG5hbWU6ICdTdWJzdGFudGlhbCBEaXNydXB0aW9uIFRlc3QgKFRpbmtlciknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnU3R1ZGVudCBzcGVlY2ggaXMgcHJvdGVjdGVkIHVubGVzcyBvZmZpY2lhbHMgcHJvdmUgaXQgbWF0ZXJpYWxseSBhbmQgc3Vic3RhbnRpYWxseSBkaXNydXB0cyBzY2hvb2x3b3JrLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V4aWdlbnQnLFxuICAgICAgICBuYW1lOiAnRXhpZ2VudCBDaXJjdW1zdGFuY2VzIEV4Y2VwdGlvbicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdBbGxvd3Mgd2FycmFudGxlc3MgZW50cnkgd2hlbiBhbiBpbW1lZGlhdGUgZW1lcmdlbmN5IHRocmVhdGVucyBsaWZlIG9yIHNhZmV0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiYXJrZXInLFxuICAgICAgICBuYW1lOiAnRm91ci1GYWN0b3IgRGVsYXkgVGVzdCAoQmFya2VyKScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdCYWxhbmNlcyBsZW5ndGggb2YgZGVsYXksIHJlYXNvbiBmb3IgZGVsYXksIGFzc2VydGlvbiBvZiByaWdodCwgYW5kIHByZWp1ZGljZSB0byB0aGUgZGVmZW5zZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RUZXN0SWQ6ICd0aW5rZXInLFxuICAgIGxpYmVydHlSdWxpbmdMYWJlbDogJ1VwaG9sZCBTdHVkZW50IExpYmVydHknLFxuICAgIGxpYmVydHlSdWxpbmdTdWI6ICdWb2lkIHRoZSBzdXNwZW5zaW9uczsgc2lsZW50IGFybWJhbmRzIGNhdXNlZCBubyBtYXRlcmlhbCBkaXNydXB0aW9uLicsXG4gICAgZ292ZXJubWVudFJ1bGluZ0xhYmVsOiAnVXBob2xkIFNjaG9vbCBCYW4nLFxuICAgIGdvdmVybm1lbnRSdWxpbmdTdWI6ICdBbGxvdyB0aGUgcHJpbmNpcGFsIHRvIGJhbiBhbnkgcG9saXRpY2FsIG1lc3NhZ2Ugb24gY2FtcHVzLicsXG4gICAgY29ycmVjdFJ1bGluZzogJ2xpYmVydHknLFxuICAgIGFwcGVsbGF0ZUV4cGxhbmF0aW9uOlxuICAgICAgJ1VuZGVyIHRoZSAxc3QgQW1lbmRtZW50IGFuZCB0aGUgVGlua2VyIHN1YnN0YW50aWFsLWRpc3J1cHRpb24gdGVzdCwgc3R1ZGVudHMgZG8gbm90IHNoZWQgY29uc3RpdHV0aW9uYWwgc3BlZWNoIHJpZ2h0cyBhdCB0aGUgc2Nob29saG91c2UgZ2F0ZS4gRmVhciBvZiBjb250cm92ZXJzeSB3aXRob3V0IGFjdHVhbCBkaXNydXB0aW9uIGNhbm5vdCBqdXN0aWZ5IGNlbnNvcnNoaXAuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0yLXNtYXJ0cGhvbmUtc2VhcmNoJyxcbiAgICBkb2NrZXROdW1iZXI6ICdOby4gMjQtQ1ItMDIxOScsXG4gICAgdGl0bGU6ICdVbml0ZWQgU3RhdGVzIHYuIFZhbmNlJyxcbiAgICBjYXRlZ29yeTogJ1dhcnJhbnRsZXNzIERpZ2l0YWwgU2VhcmNoJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FmdGVyIGFycmVzdGluZyBhIGRyaXZlciBmb3IgYW4gZXhwaXJlZCByZWdpc3RyYXRpb24gdGFnLCBhbiBvZmZpY2VyIHRvb2sgdGhlIGRyaXZlclx1MjAxOXMgdW5sb2NrZWQgc21hcnRwaG9uZSBhbmQgc2Nyb2xsZWQgdGhyb3VnaCBwcml2YXRlIHBob3RvcyBhbmQgdGV4dHMgYXQgdGhlIHJvYWRzaWRlIHdpdGhvdXQgYSB3YXJyYW50IG9yIGFueSBpbW1lZGlhdGUgZGFuZ2VyLicsXG4gICAgZXZpZGVuY2U6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi0yYScsXG4gICAgICAgIHRpdGxlOiAnUm9hZHNpZGUgQXJyZXN0IFJlcG9ydCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQScsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnRHJpdmVyIHdhcyBoYW5kY3VmZmVkIGluIHRoZSBwYXRyb2wgY2FyOyBvZmZpY2VyIHNlYXJjaGVkIDQwMCsgdGV4dCBtZXNzYWdlcyBob3BpbmcgdG8gZmluZCB1bnJlbGF0ZWQgb2ZmZW5zZXMuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V2LTJiJyxcbiAgICAgICAgdGl0bGU6ICdCb2R5Y2FtIFRyYW5zY3JpcHQnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEInLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ09mZmljZXIgYWRtaXRzIG9uIGF1ZGlvOiBcIk5vIHdhcnJhbnQgeWV0LCBhbmQgaGUgaXMgc2VjdXJlZCwgYnV0IEkgd2FudCB0byBzZWUgd2hhdCBpcyBpbiBoaXMgcGhvbmUuXCInLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4zLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi0yYycsXG4gICAgICAgIHRpdGxlOiAnRm9yZW5zaWNzIENoYWluLW9mLUN1c3RvZHknLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEMnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0NvbmZpcm1zIHRoZSBwaG9uZSBjb3VsZCBoYXZlIGJlZW4gcGxhY2VkIGluIGEgc2lnbmFsLWJsb2NraW5nIHBvdWNoIHdoaWxlIG9mZmljZXJzIGFwcGxpZWQgZm9yIGEgd2FycmFudC4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4xNSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzcGVjaWFsRXZlbnQ6IHtcbiAgICAgIHR5cGU6ICdzdXBwcmVzcycsXG4gICAgICB0aXRsZTogJ1RhaW50ZWQgRXZpZGVuY2UgT2ZmZXJlZCBhdCBCZW5jaCcsXG4gICAgICBwcm9tcHQ6XG4gICAgICAgICdUaGUgcHJvc2VjdXRvciBtb3ZlcyB0byBlbnRlciBzY3JlZW5zaG90cyBmcm9tIHRoZSB3YXJyYW50bGVzcyByb2Fkc2lkZSBwaG9uZSBzZWFyY2ggZGlyZWN0bHkgaW50byB0aGUgdHJpYWwgcmVjb3JkIGFzIFwic2VhcmNoIGluY2lkZW50IHRvIGFycmVzdC5cIiBIb3cgZG8geW91IHJlc3BvbmQ/JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc3VwcHJlc3MtdGFpbnRlZCcsXG4gICAgICAgICAgbGFiZWw6ICdTdXBwcmVzcyBUYWludGVkIEV2aWRlbmNlJyxcbiAgICAgICAgICBpc1Byb3BlcjogdHJ1ZSxcbiAgICAgICAgICBzdGFtcDogJ1NVUFBSRVNTRUQnLFxuICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgJ1Byb3BlciBiZW5jaCBhY3Rpb246IHVuZGVyIHRoZSBFeGNsdXNpb25hcnkgUnVsZSwgZGlnaXRhbCBldmlkZW5jZSBvYnRhaW5lZCB2aWEgYW4gdW5sYXdmdWwgd2FycmFudGxlc3MgcGhvbmUgc2VhcmNoIGlzIHN1cHByZXNzZWQuJyxcbiAgICAgICAgICByZXB1dGF0aW9uRGVsdGE6IDUsXG4gICAgICAgICAgc2NhbGVTaGlmdDogLTAuMixcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYWRtaXQtdGFpbnRlZCcsXG4gICAgICAgICAgbGFiZWw6ICdBZG1pdCBTY3JlZW5zaG90cyBBbnl3YXknLFxuICAgICAgICAgIGlzUHJvcGVyOiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICdQcm9jZWR1cmFsIGVycm9yOiBhZG1pdHRpbmcgd2FycmFudGxlc3Mgc21hcnRwaG9uZSBkYXRhIHdpdGhvdXQgYSB2YWxpZCBleGNlcHRpb24gdGFpbnRzIHRoZSByZWNvcmQgd2l0aCBmcnVpdCBvZiB0aGUgcG9pc29ub3VzIHRyZWUuJyxcbiAgICAgICAgICByZXB1dGF0aW9uRGVsdGE6IC02LFxuICAgICAgICAgIHNjYWxlU2hpZnQ6IDAuMixcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBjb3JyZWN0QW1lbmRtZW50OiAnNHRoJyxcbiAgICBsZWdhbFRlc3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncmlsZXknLFxuICAgICAgICBuYW1lOiAnRGlnaXRhbCBQcml2YWN5ICYgV2FycmFudCBSdWxlIChSaWxleSknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnUG9saWNlIGdlbmVyYWxseSBtdXN0IG9idGFpbiBhIHdhcnJhbnQgYmVmb3JlIHNlYXJjaGluZyBkaWdpdGFsIGRhdGEgb24gYSBjZWxsIHBob25lIHNlaXplZCBkdXJpbmcgYW4gYXJyZXN0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rha2luZ3MnLFxuICAgICAgICBuYW1lOiAnUHVibGljIFVzZSAmIEp1c3QgQ29tcGVuc2F0aW9uJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1JlcXVpcmVzIGdvdmVybm1lbnQgdGFraW5nIHByaXZhdGUgcHJvcGVydHkgdG8gc2VydmUgYSBwdWJsaWMgdXNlIGFuZCBwYXkgZmFpciBtYXJrZXQgdmFsdWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndGlua2VyJyxcbiAgICAgICAgbmFtZTogJ1N1YnN0YW50aWFsIERpc3J1cHRpb24gVGVzdCAoVGlua2VyKScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdQcm90ZWN0cyBzdHVkZW50IGV4cHJlc3Npb24gdW5sZXNzIGl0IGNhdXNlcyBtYXRlcmlhbCBkaXNydXB0aW9uIHRvIGNsYXNzZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VGVzdElkOiAncmlsZXknLFxuICAgIGxpYmVydHlSdWxpbmdMYWJlbDogJ1VwaG9sZCBQcml2YWN5IFJpZ2h0cycsXG4gICAgbGliZXJ0eVJ1bGluZ1N1YjogJ1JlcXVpcmUgYSB3YXJyYW50OyBleGNsdWRlIHRoZSB3YXJyYW50bGVzcyBzbWFydHBob25lIHNlYXJjaC4nLFxuICAgIGdvdmVybm1lbnRSdWxpbmdMYWJlbDogJ1VwaG9sZCBXYXJyYW50bGVzcyBTZWFyY2gnLFxuICAgIGdvdmVybm1lbnRSdWxpbmdTdWI6ICdUcmVhdCBhIHNtYXJ0cGhvbmUgbGlrZSBhbiBvcmRpbmFyeSBwb2NrZXQgd2FsbGV0IGR1cmluZyBhcnJlc3QuJyxcbiAgICBjb3JyZWN0UnVsaW5nOiAnbGliZXJ0eScsXG4gICAgYXBwZWxsYXRlRXhwbGFuYXRpb246XG4gICAgICAnVW5kZXIgdGhlIDR0aCBBbWVuZG1lbnQgKFJpbGV5IHYuIENhbGlmb3JuaWEpLCBtb2Rlcm4gc21hcnRwaG9uZXMgaG9sZCB2YXN0IHBlcnNvbmFsIHJlY29yZHMgYW5kIHBvc2Ugbm8gcGh5c2ljYWwgd2VhcG9uIHRocmVhdCBvbmNlIHNlY3VyZWQuIE9mZmljZXJzIG11c3QgZ2V0IGEgd2FycmFudCBhYnNlbnQgYSBnZW51aW5lIGVtZXJnZW5jeS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTMtc3BlZWR5LXRyaWFsJyxcbiAgICBkb2NrZXROdW1iZXI6ICdOby4gMjQtQ1ItMDM0MScsXG4gICAgdGl0bGU6ICdTdGF0ZSB2LiBNb3JhbGVzJyxcbiAgICBjYXRlZ29yeTogJ1NwZWVkeS1UcmlhbCBEZWxheScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdDaGFyZ2VkIHdpdGggYSBtaW5vciB3YXJlaG91c2UgdGhlZnQsIHRoZSBkZWZlbmRhbnQgd2FpdGVkIDI2IG1vbnRocyBmb3IgdHJpYWwgYmVjYXVzZSB0aGUgcHJvc2VjdXRvclx1MjAxOXMgb2ZmaWNlIG1pc3BsYWNlZCB0aGUgZmlsZSB0d2ljZS4gRHVyaW5nIHRoZSBkZWxheSwgdGhlIGRlZmVuZGFudFx1MjAxOXMgc29sZSBhbGliaSB3aXRuZXNzIHJlbG9jYXRlZCBhYnJvYWQuJyxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2V2LTNhJyxcbiAgICAgICAgdGl0bGU6ICdDb3VydCBEb2NrZXQgVGltZWxpbmUnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEEnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0RvY3VtZW50cyBhIDI2LW1vbnRoIGdhcCBmcm9tIGluZGljdG1lbnQgdG8gdHJpYWwgc2V0dGluZyB3aXRoIHplcm8gY29udGludWFuY2VzIHJlcXVlc3RlZCBieSB0aGUgZGVmZW5zZS4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4yNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtM2InLFxuICAgICAgICB0aXRsZTogJ1RocmVlIFNwZWVkeS1UcmlhbCBNb3Rpb25zJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBCJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdTaG93cyBkZWZlbnNlIGNvdW5zZWwgZm9ybWFsbHkgZGVtYW5kZWQgYW4gaW1tZWRpYXRlIHRyaWFsIGF0IG1vbnRocyA2LCAxNCwgYW5kIDIwLicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IC0wLjIyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi0zYycsXG4gICAgICAgIHRpdGxlOiAnUHJvc2VjdXRvciBDbGVyaWNhbCBNZW1vJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBDJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdBZG1pdHMgdGhlIGZpbGUgc2F0IHVudG91Y2hlZCBpbiBhbiB1bmluZGV4ZWQgY2FiaW5ldDsga2V5IGFsaWJpIHdpdG5lc3MgaXMgbm93IHVucmVhY2hhYmxlLicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IC0wLjI2LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RBbWVuZG1lbnQ6ICc2dGgnLFxuICAgIGxlZ2FsVGVzdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiYXJrZXInLFxuICAgICAgICBuYW1lOiAnRm91ci1GYWN0b3IgQmFsYW5jaW5nIFRlc3QgKEJhcmtlciB2LiBXaW5nbyknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnV2VpZ2hzIGxlbmd0aCBvZiBkZWxheSwgcmVhc29uIGZvciBkZWxheSwgZGVmZW5kYW50XHUyMDE5cyBhc3NlcnRpb24gb2YgdGhlIHJpZ2h0LCBhbmQgcHJlanVkaWNlIGNhdXNlZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzYWxlcm5vJyxcbiAgICAgICAgbmFtZTogJ05vbi1QdW5pdGl2ZSBCYWlsIFByb3BvcnRpb25hbGl0eScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdFbnN1cmVzIHByZXRyaWFsIGJhaWwgaXMgbm8gaGlnaGVyIHRoYW4gbmVjZXNzYXJ5IHRvIGFzc3VyZSBjb3VydCBhcHBlYXJhbmNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NvbnRlbnQtbmV1dHJhbCcsXG4gICAgICAgIG5hbWU6ICdDb250ZW50LU5ldXRyYWwgVGltZSwgUGxhY2UgJiBNYW5uZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnUGVybWl0cyBuZXV0cmFsIHNhZmV0eSBydWxlcyBmb3IgcHVibGljIHNwZWVjaCB3aGlsZSBiYXJyaW5nIHZpZXdwb2ludCBkaXNjcmltaW5hdGlvbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RUZXN0SWQ6ICdiYXJrZXInLFxuICAgIGxpYmVydHlSdWxpbmdMYWJlbDogJ1VwaG9sZCBTcGVlZHktVHJpYWwgUmlnaHQnLFxuICAgIGxpYmVydHlSdWxpbmdTdWI6ICdEaXNtaXNzIHRoZSBpbmRpY3RtZW50IGR1ZSB0byBwcmVqdWRpY2lhbCBnb3Zlcm5tZW50IG5lZ2xpZ2VuY2UuJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nTGFiZWw6ICdEZW55IERpc21pc3NhbCBNb3Rpb24nLFxuICAgIGdvdmVybm1lbnRSdWxpbmdTdWI6ICdQcm9jZWVkIHRvIHRyaWFsIGRlc3BpdGUgdGhlIDI2LW1vbnRoIGNsZXJpY2FsIGRlbGF5IGFuZCBsb3N0IHdpdG5lc3MuJyxcbiAgICBjb3JyZWN0UnVsaW5nOiAnbGliZXJ0eScsXG4gICAgYXBwZWxsYXRlRXhwbGFuYXRpb246XG4gICAgICAnQWxsIGZvdXIgQmFya2VyIHYuIFdpbmdvIGZhY3RvcnMgdW5kZXIgdGhlIDZ0aCBBbWVuZG1lbnQgd2VpZ2ggaGVhdmlseSBmb3IgdGhlIGRlZmVuZGFudDogYW4gZXh0cmFvcmRpbmFyeSAyNi1tb250aCBkZWxheSwgZ292ZXJubWVudCBuZWdsaWdlbmNlLCByZXBlYXRlZCB0aW1lbHkgZGVtYW5kcywgYW5kIGNvbmNyZXRlIGxvc3Mgb2YgYW4gYWxpYmkgd2l0bmVzcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTQtZW1pbmVudC1kb21haW4nLFxuICAgIGRvY2tldE51bWJlcjogJ05vLiAyNC1DVi0wNDEyJyxcbiAgICB0aXRsZTogJ0NoZW4gdi4gQ2l0eSBvZiBIYXJib3J2aWV3JyxcbiAgICBjYXRlZ29yeTogJ0VtaW5lbnQgRG9tYWluICYgVGFraW5ncycsXG4gICAgc3VtbWFyeTpcbiAgICAgICdUaGUgQ2l0eSBjb25kZW1uZWQgYSBmYW1pbHktb3duZWQgbmVpZ2hib3Job29kIGJha2VyeSB0byBidWlsZCBhIGRlZGljYXRlZCBwdWJsaWMgdHJhbnNpdCBidXN3YXlcdTIwMTRhIHZhbGlkIHB1YmxpYyBwcm9qZWN0XHUyMDE0YnV0IG9mZmVyZWQgb25seSAzNSUgb2YgZmFpciBtYXJrZXQgdmFsdWUgYmVjYXVzZSB0aGUgbXVuaWNpcGFsIGJ1ZGdldCB3YXMgdGlnaHQuJyxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2V2LTRhJyxcbiAgICAgICAgdGl0bGU6ICdUcmFuc2l0IENvcnJpZG9yIEJsdWVwcmludCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQScsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnQ29uZmlybXMgdGhlIGxhbmQgd2lsbCBiZWNvbWUgYSBwdWJsaWMgbXVuaWNpcGFsIGJ1c3dheSBzZXJ2aW5nIDE4LDAwMCBkYWlseSBjb21tdXRlcnMuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogMC4xNixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtNGInLFxuICAgICAgICB0aXRsZTogJ0luZGVwZW5kZW50IEFwcHJhaXNhbCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnQ2VydGlmaWVkIHZhbHVhdGlvbiBzZXRzIGZhaXIgbWFya2V0IHZhbHVlIG9mIHRoZSBiYWtlcnkgbG90IGFuZCBidWlsZGluZyBhdCAkNDIwLDAwMC4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4zMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtNGMnLFxuICAgICAgICB0aXRsZTogJ0NpdHkgQ29tcGVuc2F0aW9uIE9mZmVyJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBDJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdDaXR5IG9mZmVycyAkMTQ3LDAwMCAoMzUlIG9mIHZhbHVlKSwgc3RhdGluZyBcImZpc2NhbCByZXN0cmFpbnQgcHJldmVudHMgcGF5aW5nIGZ1bGwgbWFya2V0IHByaWNlLlwiJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0QW1lbmRtZW50OiAnNXRoJyxcbiAgICBsZWdhbFRlc3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndGFraW5ncycsXG4gICAgICAgIG5hbWU6ICdQdWJsaWMgVXNlICYgSnVzdCBDb21wZW5zYXRpb24gVGVzdCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdFbWluZW50IGRvbWFpbiBpcyBsYXdmdWwgb25seSB3aGVuIHRha2VuIGZvciBhIHB1YmxpYyB1c2UgQU5EIHBhaXJlZCB3aXRoIGZ1bGwgZmFpciBtYXJrZXQgdmFsdWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmlsZXknLFxuICAgICAgICBuYW1lOiAnRGlnaXRhbCBQcml2YWN5ICYgV2FycmFudCBSdWxlIChSaWxleSknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnUmVxdWlyZXMgYSBqdWRpY2lhbCB3YXJyYW50IGJlZm9yZSBzZWFyY2hpbmcgZGlnaXRhbCBjb250ZW50cyBvZiBhIHNlaXplZCBwaG9uZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdncmlmZmluJyxcbiAgICAgICAgbmFtZTogJ05vLUFkdmVyc2UtSW5mZXJlbmNlIFByaXZpbGVnZSBSdWxlJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0JhcnMgaW5zdHJ1Y3RpbmcgYSBqdXJ5IHRvIHRyZWF0IHNpbGVuY2UgdW5kZXIgdGhlIDV0aCBBbWVuZG1lbnQgYXMgcHJvb2Ygb2YgZ3VpbHQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VGVzdElkOiAndGFraW5ncycsXG4gICAgbGliZXJ0eVJ1bGluZ0xhYmVsOiAnUmVxdWlyZSBKdXN0IENvbXBlbnNhdGlvbicsXG4gICAgbGliZXJ0eVJ1bGluZ1N1YjogJ0Vuam9pbiB0aGUgbG93YmFsbCBvZmZlcjsgb3JkZXIgZnVsbCAkNDIwLDAwMCBmYWlyIG1hcmtldCBjb21wZW5zYXRpb24uJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nTGFiZWw6ICdBcHByb3ZlIERpc2NvdW50ZWQgVGFraW5nJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nU3ViOiAnTGV0IHRoZSBjaXR5IHNlaXplIHRoZSBiYWtlcnkgYXQgMzUlIHZhbHVlIHRvIHNhdmUgcHVibGljIGZ1bmRzLicsXG4gICAgY29ycmVjdFJ1bGluZzogJ2xpYmVydHknLFxuICAgIGFwcGVsbGF0ZUV4cGxhbmF0aW9uOlxuICAgICAgJ1RoZSA1dGggQW1lbmRtZW50IFRha2luZ3MgQ2xhdXNlIHBlcm1pdHMgZW1pbmVudCBkb21haW4gZm9yIGdlbnVpbmUgcHVibGljIHVzZSwgc3VjaCBhcyB0cmFuc2l0LCBidXQgc3RyaWN0bHkgbWFuZGF0ZXMgXCJqdXN0IGNvbXBlbnNhdGlvblwiIG1lYXN1cmVkIGJ5IGZhaXIgbWFya2V0IHZhbHVlXHUyMDE0bmV2ZXIgYSBidWRnZXQtZHJpdmVuIGRpc2NvdW50LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtNS1leGNlc3NpdmUtYmFpbCcsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LUNSLTA1MDgnLFxuICAgIHRpdGxlOiAnSW4gcmUgRGF3c29uJyxcbiAgICBjYXRlZ29yeTogJ0V4Y2Vzc2l2ZSBCYWlsIENoYWxsZW5nZScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBIGZpcnN0LXRpbWUgbWlzZGVtZWFub3IgZGVmZW5kYW50IHdpdGggbGlmZWxvbmcgbG9jYWwgdGllcyBhbmQgYSBzdGVhZHkgam9iIHdhcyBvcmRlcmVkIGhlbGQgb24gJDc1MCwwMDAgY2FzaCBiYWlsXHUyMDE0MzAwIHRpbWVzIHRoZSBjb3VudHkgc2NoZWR1bGVcdTIwMTRhZnRlciB0aGUgcHJvc2VjdXRvciB1cmdlZCB0aGUgY291cnQgdG8gXCJzZW5kIGEgdG91Z2ggbWVzc2FnZS5cIicsXG4gICAgZXZpZGVuY2U6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi01YScsXG4gICAgICAgIHRpdGxlOiAnUHJldHJpYWwgUmlzayBBc3Nlc3NtZW50JyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBBJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdTY29yZXMgZGVmZW5kYW50IGFzIGxvd2VzdCBmbGlnaHQgcmlzazogemVybyBwcmlvciBtaXNzZWQgY291cnQgZGF0ZXMsIGxvY2FsIGZhbWlseSwgdmVyaWZpZWQgZW1wbG95bWVudC4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4yNixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtNWInLFxuICAgICAgICB0aXRsZTogJ0NvdW50eSBCYWlsIFNjaGVkdWxlJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBCJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdTdGFuZGFyZCBiYWlsIGZvciB0aGlzIG5vbi12aW9sZW50IG1pc2RlbWVhbm9yIHJhbmdlcyBmcm9tIHBlcnNvbmFsIHJlY29nbml6YW5jZSB0byAkMiw1MDAuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMjYsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2V2LTVjJyxcbiAgICAgICAgdGl0bGU6ICdBcnJhaWdubWVudCBUcmFuc2NyaXB0JyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBDJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdQcm9zZWN1dG9yIG9wZW5seSBhcmd1ZWQgZm9yICQ3NTAsMDAwIGJhaWwgXCJ0byBwdW5pc2ggdGhlIG5laWdoYm9yaG9vZCB0cmVuZCBiZWZvcmUgdHJpYWwuXCInLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4yMixcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzcGVjaWFsRXZlbnQ6IHtcbiAgICAgIHR5cGU6ICdjb250ZW1wdCcsXG4gICAgICB0aXRsZTogJ0JhZC1GYWl0aCBDb25kdWN0IGF0IENvdW5zZWwgVGFibGUnLFxuICAgICAgcHJvbXB0OlxuICAgICAgICAnV2hlbiBvcmRlcmVkIHRvIGhhbmQgb3ZlciB0aGUgY291bnR5IGJhaWwgc2NoZWR1bGUsIHRoZSBwcm9zZWN1dG9yIGxvdWRseSBzbGFtcyBhIGJpbmRlciBzaHV0IGFuZCByZWZ1c2VzIHRvIGNvbXBseSBpbiBvcGVuIGNvdXJ0LiBFeGVyY2lzZSB5b3VyIGJlbmNoIGF1dGhvcml0eTonLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdpc3N1ZS1jb250ZW1wdCcsXG4gICAgICAgICAgbGFiZWw6ICdJc3N1ZSBDb250ZW1wdCBDaXRhdGlvbicsXG4gICAgICAgICAgaXNQcm9wZXI6IHRydWUsXG4gICAgICAgICAgc3RhbXA6ICdDT05URU1QVCcsXG4gICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAnUHJvcGVyIGJlbmNoIGF1dGhvcml0eTogY2l0aW5nIHdpbGxmdWwgZGVmaWFuY2Ugb2YgYSBkaXJlY3QgY291cnQgb3JkZXIgcHJlc2VydmVzIGp1ZGljaWFsIGludGVncml0eSBhbmQgZmFpciBwcm9jZWVkaW5ncy4nLFxuICAgICAgICAgIHJlcHV0YXRpb25EZWx0YTogNSxcbiAgICAgICAgICBzY2FsZVNoaWZ0OiAtMC4xNSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnaWdub3JlLWRlZmlhbmNlJyxcbiAgICAgICAgICBsYWJlbDogJ0lnbm9yZSAmIFdhaXZlIHRoZSBTY2hlZHVsZScsXG4gICAgICAgICAgaXNQcm9wZXI6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgJ0p1ZGljaWFsIGxhcHNlOiBhbGxvd2luZyBiYWQtZmFpdGggcmVmdXNhbCBvZiBhIGNvdXJ0IG9yZGVyIHVuZGVybWluZXMgY291cnRyb29tIGF1dGhvcml0eSBhbmQgY29uY2VhbHMga2V5IGZhY3RzLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkRlbHRhOiAtNixcbiAgICAgICAgICBzY2FsZVNoaWZ0OiAwLjE1LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGNvcnJlY3RBbWVuZG1lbnQ6ICc4dGgnLFxuICAgIGxlZ2FsVGVzdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzYWxlcm5vJyxcbiAgICAgICAgbmFtZTogJ05vbi1QdW5pdGl2ZSBCYWlsIFByb3BvcnRpb25hbGl0eSAoU3RhY2sgLyBTYWxlcm5vKScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdCYWlsIG11c3Qgbm90IGJlIHNldCBoaWdoZXIgdGhhbiByZWFzb25hYmx5IGNhbGN1bGF0ZWQgdG8gZW5zdXJlIHRoZSBkZWZlbmRhbnQgYXBwZWFycyBhdCB0cmlhbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiYXJrZXInLFxuICAgICAgICBuYW1lOiAnRm91ci1GYWN0b3IgRGVsYXkgVGVzdCAoQmFya2VyKScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdFdmFsdWF0ZXMgd2hldGhlciBwcmV0cmlhbCBkZWxheSB2aW9sYXRlcyB0aGUgcmlnaHQgdG8gYSBzcGVlZHkgdHJpYWwuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXhpZ2VudCcsXG4gICAgICAgIG5hbWU6ICdFeGlnZW50IENpcmN1bXN0YW5jZXMgRXhjZXB0aW9uJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1Blcm1pdHMgaW1tZWRpYXRlIHdhcnJhbnRsZXNzIGFjdGlvbiB0byBwcmV2ZW50IGltbWluZW50IHBoeXNpY2FsIGhhcm0uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VGVzdElkOiAnc2FsZXJubycsXG4gICAgbGliZXJ0eVJ1bGluZ0xhYmVsOiAnU3RyaWtlIERvd24gRXhjZXNzaXZlIEJhaWwnLFxuICAgIGxpYmVydHlSdWxpbmdTdWI6ICdSZWR1Y2UgYmFpbCB0byBwcm9wb3J0aW9uYWwgY29uZGl0aW9ucyBtYXRjaGluZyBhY3R1YWwgZmxpZ2h0IHJpc2suJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nTGFiZWw6ICdLZWVwICQ3NTAsMDAwIEJhaWwnLFxuICAgIGdvdmVybm1lbnRSdWxpbmdTdWI6ICdVcGhvbGQgcHVuaXRpdmUgcHJldHJpYWwgYmFpbCB0byBkZXRlciBmdXR1cmUgbmVpZ2hib3Job29kIG9mZmVuc2VzLicsXG4gICAgY29ycmVjdFJ1bGluZzogJ2xpYmVydHknLFxuICAgIGFwcGVsbGF0ZUV4cGxhbmF0aW9uOlxuICAgICAgJ1VuZGVyIHRoZSA4dGggQW1lbmRtZW50LCBiYWlsIGNhbm5vdCBiZSB1c2VkIGFzIHB1bmlzaG1lbnQgYmVmb3JlIGNvbnZpY3Rpb24uIFNldHRpbmcgJDc1MCwwMDAgY2FzaCBiYWlsIG9uIGEgbG93LXJpc2sgbWlzZGVtZWFub3IgZGVmZW5kYW50IGlzIHVuY29uc3RpdHV0aW9uYWxseSBleGNlc3NpdmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS02LXByb3Rlc3QtZGVjb3J1bScsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LUNWLTA2MTcnLFxuICAgIHRpdGxlOiAnUml2ZXJhIHYuIE1ldHJvIFBvbGljZSBEZXB0LicsXG4gICAgY2F0ZWdvcnk6ICdQdWJsaWMgUHJvdGVzdCAmIENvdXJ0cm9vbSBEZWNvcnVtJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0NpdmljIG9yZ2FuaXplcnMgaGVsZCBhIHZhbGlkIHBlcm1pdCBmb3IgYSBwZWFjZWZ1bCBTYXR1cmRheSBzaWRld2FsayBtYXJjaCBjcml0aWNpemluZyBuZXcgY2l0eSBwYXJraW5nIGZlZXMuIENpdHkgaGFsbCBhYnJ1cHRseSByZXZva2VkIHRoZSBwZXJtaXQgYmVjYXVzZSBvZmZpY2lhbHMgZGlzbGlrZWQgdGhlIHByb3Rlc3RcdTIwMTlzIG1lc3NhZ2UuJyxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2V2LTZhJyxcbiAgICAgICAgdGl0bGU6ICdBcHByb3ZlZCBTaWRld2FsayBQZXJtaXQnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEEnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0lzc3VlZCAzIHdlZWtzIGVhcmxpZXIgd2l0aCBhcHByb3ZlZCByb3V0ZSwgbWFyc2hhbHMsIGFuZCBtaWRkYXkgaG91cnMgbWVldGluZyBhbGwgc2FmZXR5IHJ1bGVzLicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IC0wLjIyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi02YicsXG4gICAgICAgIHRpdGxlOiAnQ2l0eSBIYWxsIENhbmNlbGxhdGlvbiBFbWFpbCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnRGlyZWN0b3Igd3JpdGVzOiBcIlJldm9rZSB0aGVpciBwZXJtaXRcdTIwMTR3ZSB3aWxsIG5vdCBob3N0IHNpZ25zIGF0dGFja2luZyBvdXIgcGFya2luZyBmZWUgcGxhbi5cIicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IC0wLjM0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi02YycsXG4gICAgICAgIHRpdGxlOiAnUG9saWNlIFNhZmV0eSBBc3Nlc3NtZW50JyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBDJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdSZXBvcnRzIHplcm8gY3JlZGlibGUgdGhyZWF0cywgY2xlYXIgcGVkZXN0cmlhbiBsYW5lcywgYW5kIHByaW9yIHBlYWNlZnVsIGV2ZW50cyBieSB0aGUgc2FtZSBncm91cC4nLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4xOCxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzcGVjaWFsRXZlbnQ6IHtcbiAgICAgIHR5cGU6ICdkZWNvcnVtJyxcbiAgICAgIHRpdGxlOiAnSGlnaC1Qcm9maWxlIEdhbGxlcnkgRGlzcnVwdGlvbicsXG4gICAgICBwcm9tcHQ6XG4gICAgICAgICdNaWQtaGVhcmluZywgc3BlY3RhdG9ycyBpbiB0aGUgY291cnRyb29tIGdhbGxlcnkgc3RhbmQgdXAgY2hhbnRpbmcgYW5kIHdhdmluZyBzaWducywgZHJvd25pbmcgb3V0IG9yYWwgYXJndW1lbnQuIEJhbGFuY2UgMXN0IEFtZW5kbWVudCByZXNwZWN0IHdpdGggY291cnRyb29tIGRlY29ydW06JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbmV1dHJhbC1kZWNvcnVtJyxcbiAgICAgICAgICBsYWJlbDogJ0lzc3VlIENvbnRlbnQtTmV1dHJhbCBEZWNvcnVtIFdhcm5pbmcnLFxuICAgICAgICAgIGlzUHJvcGVyOiB0cnVlLFxuICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgJ0JhbGFuY2VkIHN0ZXdhcmRzaGlwOiBqdWRnZXMgbWF5IGVuZm9yY2UgbmV1dHJhbCBvcmRlciBpbnNpZGUgdGhlIGNvdXJ0cm9vbSB3aGlsZSBwcmVzZXJ2aW5nIHBlYWNlZnVsIHNwZWVjaCBvdXRzaWRlLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkRlbHRhOiA1LFxuICAgICAgICAgIHNjYWxlU2hpZnQ6IC0wLjA1LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdhcnJlc3QtYWxsLXByb3Rlc3RlcnMnLFxuICAgICAgICAgIGxhYmVsOiAnQmFuIEFsbCBQcm90ZXN0ZXJzIE91dHNpZGUgQ291cnRob3VzZSBUb28nLFxuICAgICAgICAgIGlzUHJvcGVyOiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICdPdmVyYnJvYWQgb3JkZXI6IGJhbm5pbmcgcGVhY2VmdWwgc2lkZXdhbGsgZGVtb25zdHJhdGlvbiBvdXRzaWRlIHRoZSBidWlsZGluZyB2aW9sYXRlcyB0aGUgMXN0IEFtZW5kbWVudC4nLFxuICAgICAgICAgIHJlcHV0YXRpb25EZWx0YTogLTcsXG4gICAgICAgICAgc2NhbGVTaGlmdDogMC4yNSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBjb3JyZWN0QW1lbmRtZW50OiAnMXN0JyxcbiAgICBsZWdhbFRlc3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29udGVudC1uZXV0cmFsJyxcbiAgICAgICAgbmFtZTogJ0NvbnRlbnQtTmV1dHJhbCBUaW1lLCBQbGFjZSAmIE1hbm5lciBUZXN0JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0dvdmVybm1lbnQgbWF5IHJlZ3VsYXRlIHB1YmxpYyBmb3J1bXMgd2l0aCBuZXV0cmFsIHNhZmV0eSBydWxlcywgbmV2ZXIgYnkgZGlzY3JpbWluYXRpbmcgYWdhaW5zdCBhIHZpZXdwb2ludC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0YWtpbmdzJyxcbiAgICAgICAgbmFtZTogJ1B1YmxpYyBVc2UgJiBKdXN0IENvbXBlbnNhdGlvbiBUZXN0JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0FwcGxpZXMgd2hlbiBnb3Zlcm5tZW50IGNvbmRlbW5zIHByaXZhdGUgcHJvcGVydHkgZm9yIHB1YmxpYyB1c2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2FsZXJubycsXG4gICAgICAgIG5hbWU6ICdOb24tUHVuaXRpdmUgQmFpbCBQcm9wb3J0aW9uYWxpdHknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnRW5zdXJlcyBwcmV0cmlhbCBiYWlsIGlzIHRpZWQgc3RyaWN0bHkgdG8gY291cnQgYXBwZWFyYW5jZSBhbmQgc2FmZXR5LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFRlc3RJZDogJ2NvbnRlbnQtbmV1dHJhbCcsXG4gICAgbGliZXJ0eVJ1bGluZ0xhYmVsOiAnUmVzdG9yZSBQcm90ZXN0IFBlcm1pdCcsXG4gICAgbGliZXJ0eVJ1bGluZ1N1YjogJ1N0cmlrZSBkb3duIHRoZSB2aWV3cG9pbnQtYmFzZWQgcmV2b2NhdGlvbiBvbiBwdWJsaWMgc2lkZXdhbGtzLicsXG4gICAgZ292ZXJubWVudFJ1bGluZ0xhYmVsOiAnVXBob2xkIFBlcm1pdCBSZXZvY2F0aW9uJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nU3ViOiAnQWxsb3cgY2l0eSBvZmZpY2lhbHMgdG8gY2FuY2VsIHBlcm1pdHMgdGhhdCBjcml0aWNpemUgY2l0eSBwb2xpY3kuJyxcbiAgICBjb3JyZWN0UnVsaW5nOiAnbGliZXJ0eScsXG4gICAgYXBwZWxsYXRlRXhwbGFuYXRpb246XG4gICAgICAnUHVibGljIHNpZGV3YWxrcyBhcmUgdHJhZGl0aW9uYWwgcHVibGljIGZvcnVtcyB1bmRlciB0aGUgMXN0IEFtZW5kbWVudC4gUmV2b2tpbmcgYSBwZXJtaXQgYmVjYXVzZSBvZmZpY2lhbHMgZGlzYWdyZWUgd2l0aCB0aGUgZ3JvdXBcdTIwMTlzIHZpZXdwb2ludCBpcyB1bmNvbnN0aXR1dGlvbmFsIHZpZXdwb2ludCBkaXNjcmltaW5hdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTctZmlmdGgtcHJpdmlsZWdlJyxcbiAgICBkb2NrZXROdW1iZXI6ICdOby4gMjQtQ1ItMDcyMycsXG4gICAgdGl0bGU6ICdVbml0ZWQgU3RhdGVzIHYuIFN0ZXJsaW5nIExhYnMnLFxuICAgIGNhdGVnb3J5OiAnNXRoIEFtZW5kbWVudCBXaXRuZXNzIFByaXZpbGVnZScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdEdXJpbmcgYSBmZWRlcmFsIGZyYXVkIHRyaWFsLCBhbiBleHBlcnQgY2hlbWlzdCBvbiB0aGUgc3RhbmQgaW52b2tlcyB0aGUgNXRoIEFtZW5kbWVudCBwcml2aWxlZ2UgYWdhaW5zdCBzZWxmLWluY3JpbWluYXRpb24gd2hlbiBhc2tlZCBhYm91dCBhbHRlcmVkIHRlc3QgbG9ncy4gVGhlIHByb3NlY3V0aW9uIGFza3MgeW91IHRvIGluc3RydWN0IHRoZSBqdXJ5IHRoYXQgaGlzIHNpbGVuY2UgcHJvdmVzIGd1aWx0LicsXG4gICAgZXZpZGVuY2U6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdldi03YScsXG4gICAgICAgIHRpdGxlOiAnQ291cnQgUmVwb3J0ZXIgVHJhbnNjcmlwdCcsXG4gICAgICAgIHRhZzogJ0V4aGliaXQgQScsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnV2l0bmVzcyBjYWxtbHkgc3RhdGVzOiBcIk9uIGFkdmljZSBvZiBjb3Vuc2VsLCBJIHJlc3BlY3RmdWxseSBpbnZva2UgbXkgNXRoIEFtZW5kbWVudCBwcml2aWxlZ2UuXCInLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4yNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtN2InLFxuICAgICAgICB0aXRsZTogJ1Byb3NlY3V0aW9uIFByb3Bvc2VkIEluc3RydWN0aW9uJyxcbiAgICAgICAgdGFnOiAnRXhoaWJpdCBCJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdSZXF1ZXN0cyB0ZWxsaW5nIGp1cm9yczogXCJZb3UgbWF5IHRyZWF0IHRoZSB3aXRuZXNzXHUyMDE5cyByZWZ1c2FsIHRvIGFuc3dlciBhcyBkaXJlY3QgZXZpZGVuY2Ugb2YgY3JpbWluYWwgZ3VpbHQuXCInLFxuICAgICAgICBzY2FsZVNoaWZ0OiAtMC4zMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtN2MnLFxuICAgICAgICB0aXRsZTogJ0ltbXVuaXR5IEZpbGluZyBTdGF0dXMnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEMnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ05vdGVzIHRoZSBwcm9zZWN1dGlvbiBoYXMgTk9UIHBldGl0aW9uZWQgZm9yIGZvcm1hbCBzdGF0dXRvcnkgdXNlIGltbXVuaXR5IHRvIGNvbXBlbCB0ZXN0aW1vbnkuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogLTAuMTYsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3BlY2lhbEV2ZW50OiB7XG4gICAgICB0eXBlOiAnZmlmdGhfcHJpdmlsZWdlJyxcbiAgICAgIHRpdGxlOiAnV2l0bmVzcyBJbnZva2VzIDV0aCBBbWVuZG1lbnQgb24gdGhlIFN0YW5kJyxcbiAgICAgIHByb21wdDpcbiAgICAgICAgJ0p1cm9ycyBsb29rIHRvd2FyZCB0aGUgYmVuY2ggYWZ0ZXIgdGhlIGNoZW1pc3QgZGVjbGluZXMgdG8gYW5zd2VyLiBIb3cgZG8geW91IGFkZHJlc3MgdGhlIHByaXZpbGVnZSBpbnZvY2F0aW9uPycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2p1cnktbm8taW5mZXJlbmNlJyxcbiAgICAgICAgICBsYWJlbDogJ0luc3RydWN0IEp1cnk6IE5vIEFkdmVyc2UgSW5mZXJlbmNlJyxcbiAgICAgICAgICBpc1Byb3BlcjogdHJ1ZSxcbiAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICdDb25zdGl0dXRpb25hbCBwcmVjaXNpb246IHlvdSBwcm90ZWN0IHRoZSBwcml2aWxlZ2UgYnkgaW5zdHJ1Y3RpbmcgdGhlIGp1cnkgbm90IHRvIGluZmVyIGd1aWx0IGZyb20gc2lsZW5jZS4nLFxuICAgICAgICAgIHJlcHV0YXRpb25EZWx0YTogNSxcbiAgICAgICAgICBzY2FsZVNoaWZ0OiAtMC4xOCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnZm9yY2UtYW5zd2VyLW5vLWltbXVuaXR5JyxcbiAgICAgICAgICBsYWJlbDogJ09yZGVyIFdpdG5lc3MgdG8gQW5zd2VyIFdpdGhvdXQgSW1tdW5pdHknLFxuICAgICAgICAgIGlzUHJvcGVyOiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICdDb25zdGl0dXRpb25hbCBlcnJvcjogYSBjb3VydCBjYW5ub3QgY29tcGVsIHNlbGYtaW5jcmltaW5hdGluZyBhbnN3ZXJzIHVubGVzcyBmb3JtYWwgdXNlIGltbXVuaXR5IGlzIGdyYW50ZWQuJyxcbiAgICAgICAgICByZXB1dGF0aW9uRGVsdGE6IC03LFxuICAgICAgICAgIHNjYWxlU2hpZnQ6IDAuMjUsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgY29ycmVjdEFtZW5kbWVudDogJzV0aCcsXG4gICAgbGVnYWxUZXN0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2dyaWZmaW4nLFxuICAgICAgICBuYW1lOiAnU2VsZi1JbmNyaW1pbmF0aW9uICYgTm8tQWR2ZXJzZS1JbmZlcmVuY2UgUnVsZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdQcm90ZWN0cyB3aXRuZXNzZXMgZnJvbSBjb21wZWxsZWQgc2VsZi1pbmNyaW1pbmF0aW9uIGFuZCBmb3JiaWRzIGluc3RydWN0aW5nIGNyaW1pbmFsIGp1cmllcyB0byBpbmZlciBndWlsdCBmcm9tIHNpbGVuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmlsZXknLFxuICAgICAgICBuYW1lOiAnRGlnaXRhbCBQcml2YWN5ICYgV2FycmFudCBSdWxlIChSaWxleSknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnUmVxdWlyZXMgYSB3YXJyYW50IGJlZm9yZSBzZWFyY2hpbmcgZGlnaXRhbCBkYXRhIG9uIGEgc2VpemVkIHNtYXJ0cGhvbmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYmFya2VyJyxcbiAgICAgICAgbmFtZTogJ0ZvdXItRmFjdG9yIERlbGF5IFRlc3QgKEJhcmtlciknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTWVhc3VyZXMgdW5jb25zdGl0dXRpb25hbCBkZWxheXMgaW4gYnJpbmdpbmcgYSBkZWZlbmRhbnQgdG8gdHJpYWwuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VGVzdElkOiAnZ3JpZmZpbicsXG4gICAgbGliZXJ0eVJ1bGluZ0xhYmVsOiAnUHJvdGVjdCA1dGggQW1lbmRtZW50IFByaXZpbGVnZScsXG4gICAgbGliZXJ0eVJ1bGluZ1N1YjogJ1JlamVjdCB0aGUgYWR2ZXJzZS1pbmZlcmVuY2UgaW5zdHJ1Y3Rpb247IHByb3RlY3QgdGhlIHJpZ2h0IHRvIHNpbGVuY2UuJyxcbiAgICBnb3Zlcm5tZW50UnVsaW5nTGFiZWw6ICdBbGxvdyBBZHZlcnNlIEluZmVyZW5jZScsXG4gICAgZ292ZXJubWVudFJ1bGluZ1N1YjogJ0luc3RydWN0IGp1cm9ycyB0aGF0IGludm9raW5nIHRoZSA1dGggQW1lbmRtZW50IGluZGljYXRlcyBndWlsdC4nLFxuICAgIGNvcnJlY3RSdWxpbmc6ICdsaWJlcnR5JyxcbiAgICBhcHBlbGxhdGVFeHBsYW5hdGlvbjpcbiAgICAgICdUaGUgNXRoIEFtZW5kbWVudCBzaGllbGRzIGluZGl2aWR1YWxzIGZyb20gYmVpbmcgY29tcGVsbGVkIHRvIGluY3JpbWluYXRlIHRoZW1zZWx2ZXMuIFRyZWF0aW5nIGEgbGF3ZnVsIGludm9jYXRpb24gb2YgdGhhdCByaWdodCBhcyBwcm9vZiBvZiBndWlsdCB3b3VsZCBob2xsb3cgb3V0IHRoZSBjb25zdGl0dXRpb25hbCBwcm90ZWN0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtOC1leGlnZW50LXJlc2N1ZScsXG4gICAgZG9ja2V0TnVtYmVyOiAnTm8uIDI0LUNSLTA4MzUnLFxuICAgIHRpdGxlOiAnVW5pdGVkIFN0YXRlcyB2LiBPcnRpeicsXG4gICAgY2F0ZWdvcnk6ICdFbWVyZ2VuY3kgQWlkIFdhcnJhbnQgRXhjZXB0aW9uJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1Jlc3BvbmRpbmcgdG8gYSBmcmFudGljIDkxMSBjYWxsLCBvZmZpY2VycyBzYXcgdGhpY2sgc21va2UgcG91cmluZyBmcm9tIGFuIGFwYXJ0bWVudCB3aW5kb3cgYW5kIGhlYXJkIHNvbWVvbmUgc2NyZWFtaW5nIGZvciBtZWRpY2FsIGhlbHAgaW5zaWRlLiBUaGV5IGZvcmNlZCBlbnRyeSB3aXRob3V0IHdhaXRpbmcgZm9yIGEgd2FycmFudCwgcmVzY3VlZCBhbiBpbmp1cmVkIHRlbmFudCwgYW5kIHNhdyBpbGxlZ2FsIGV4cGxvc2l2ZXMgaW4gcGxhaW4gdmlldy4nLFxuICAgIGV2aWRlbmNlOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtOGEnLFxuICAgICAgICB0aXRsZTogJzkxMSBEaXNwYXRjaCBSZWNvcmRpbmcnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEEnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0NhbGxlciBjcmllcyBcIkZpcmVcdTIwMTRoZVx1MjAxOXMgaHVydCBhbmQgY2FuXHUyMDE5dCBicmVhdGhlIVwiIG1vbWVudHMgYmVmb3JlIHRoZSBsaW5lIGN1dHMgb3V0LicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IDAuMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtOGInLFxuICAgICAgICB0aXRsZTogJ0ZpcmVmaWdodGVyICYgT2ZmaWNlciBBZmZpZGF2aXQnLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEInLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0NvbmZpcm1zIGhlYXZ5IHNtb2tlLCBjcmllcyBmb3IgaGVscCwgYW5kIGltbWVkaWF0ZSByZXNjdWUgb2YgYW4gaW5qdXJlZCBvY2N1cGFudCBpbnNpZGUgdGhlIGhhbGx3YXkuJyxcbiAgICAgICAgc2NhbGVTaGlmdDogMC4zMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXYtOGMnLFxuICAgICAgICB0aXRsZTogJ1BsYWluLVZpZXcgU2NlbmUgUGhvdG8nLFxuICAgICAgICB0YWc6ICdFeGhpYml0IEMnLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ1Nob3dzIGlsbGljaXQgZGV0b25hdG9ycyBzaXR0aW5nIG9wZW5seSBvbiB0aGUga2l0Y2hlbiB0YWJsZSBkaXJlY3RseSBhbG9uZyB0aGUgcmVzY3VlIHBhdGhcdTIwMTRubyBkcmF3ZXJzIHdlcmUgb3BlbmVkLicsXG4gICAgICAgIHNjYWxlU2hpZnQ6IDAuMixcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0QW1lbmRtZW50OiAnNHRoJyxcbiAgICBsZWdhbFRlc3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXhpZ2VudCcsXG4gICAgICAgIG5hbWU6ICdFeGlnZW50IENpcmN1bXN0YW5jZXMgJiBFbWVyZ2VuY3kgQWlkIEV4Y2VwdGlvbicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdPZmZpY2VycyBtYXkgZW50ZXIgd2l0aG91dCBhIHdhcnJhbnQgd2hlbiBhbiBvYmplY3RpdmUgZW1lcmdlbmN5IHRocmVhdGVucyBpbW1lZGlhdGUgbGlmZSBvciBzYWZldHksIGFuZCBtYXkgc2VpemUgcGxhaW4tdmlldyBjb250cmFiYW5kLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RpbmtlcicsXG4gICAgICAgIG5hbWU6ICdTdWJzdGFudGlhbCBEaXNydXB0aW9uIFRlc3QgKFRpbmtlciknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnR292ZXJucyBzdHVkZW50IHN5bWJvbGljIGV4cHJlc3Npb24gaW4gcHVibGljIHNjaG9vbHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndGFraW5ncycsXG4gICAgICAgIG5hbWU6ICdQdWJsaWMgVXNlICYgSnVzdCBDb21wZW5zYXRpb24gVGVzdCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdSZXF1aXJlcyBmYWlyIG1hcmtldCBjb21wZW5zYXRpb24gd2hlbiBnb3Zlcm5tZW50IHRha2VzIHByaXZhdGUgbGFuZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RUZXN0SWQ6ICdleGlnZW50JyxcbiAgICBsaWJlcnR5UnVsaW5nTGFiZWw6ICdTdXBwcmVzcyBFdmlkZW5jZSAoTm8gV2FycmFudCknLFxuICAgIGxpYmVydHlSdWxpbmdTdWI6ICdSdWxlIHRoYXQgb2ZmaWNlcnMgaGFkIHRvIHdhaXQgZm9yIGEgd2FycmFudCBkZXNwaXRlIHRoZSBhY3RpdmUgZmlyZS4nLFxuICAgIGdvdmVybm1lbnRSdWxpbmdMYWJlbDogJ1VwaG9sZCBFbWVyZ2VuY3kgRW50cnknLFxuICAgIGdvdmVybm1lbnRSdWxpbmdTdWI6ICdBcHBseSB0aGUgbmFycm93IGVtZXJnZW5jeS1haWQgZXhjZXB0aW9uIGFuZCBhZG1pdCBwbGFpbi12aWV3IGl0ZW1zLicsXG4gICAgY29ycmVjdFJ1bGluZzogJ2dvdmVybm1lbnQnLFxuICAgIGFwcGVsbGF0ZUV4cGxhbmF0aW9uOlxuICAgICAgJ1doaWxlIHRoZSA0dGggQW1lbmRtZW50IHN0cm9uZ2x5IHByb3RlY3RzIHRoZSBob21lLCB0aGUgU3VwcmVtZSBDb3VydCByZWNvZ25pemVzIGEgbmFycm93IEV4aWdlbnQgQ2lyY3Vtc3RhbmNlcyAvIEVtZXJnZW5jeSBBaWQgZXhjZXB0aW9uIHdoZW4gb2ZmaWNlcnMgaGF2ZSBhbiBvYmplY3RpdmUgYmFzaXMgdG8gYmVsaWV2ZSBzb21lb25lIGluc2lkZSBuZWVkcyBpbW1lZGlhdGUgbGlmZS1zYXZpbmcgYXNzaXN0YW5jZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFJFVklFV19RVUVTVElPTlM6IFJldmlld1F1ZXN0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ3Jldi0xJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnVW5kZXIgdGhlIDFzdCBBbWVuZG1lbnQsIHdoZW4gbWF5IGEgcHVibGljIHNjaG9vbCByZXN0cmljdCBzaWxlbnQgc3R1ZGVudCBzeW1ib2xpYyBzcGVlY2ggbGlrZSBhcm1iYW5kcz8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdPbmx5IHdoZW4gaXQgY2F1c2VzIG1hdGVyaWFsIGFuZCBzdWJzdGFudGlhbCBkaXNydXB0aW9uIHRvIHNjaG9vbHdvcmsuJyB9LFxuICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ1doZW5ldmVyIGFkbWluaXN0cmF0b3JzIGRpc2FncmVlIHdpdGggdGhlIHBvbGl0aWNhbCB2aWV3cG9pbnQuJyB9LFxuICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ1doZW5ldmVyIGFueSBzdHVkZW50IGNvbXBsYWlucyBhYm91dCB0aGUgdG9waWMuJyB9LFxuICAgIF0sXG4gICAgY29ycmVjdE9wdGlvbklkOiAnYScsXG4gICAgZXhwbGFuYXRpb246ICdUaW5rZXIgdi4gRGVzIE1vaW5lcyByZXF1aXJlcyBldmlkZW5jZSBvZiBtYXRlcmlhbCBhbmQgc3Vic3RhbnRpYWwgZGlzcnVwdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZXYtMicsXG4gICAgcHJvbXB0OlxuICAgICAgJ1VuZGVyIHRoZSA0dGggQW1lbmRtZW50LCB3aGljaCBzaXR1YXRpb24gcXVhbGlmaWVzIGFzIGEgbmFycm93IHdhcnJhbnRsZXNzIGV4Y2VwdGlvbj8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdCcm93c2luZyBhIGhhbmRjdWZmZWQgc3VzcGVjdFx1MjAxOXMgc21hcnRwaG9uZSBwaG90b3MgYWZ0ZXIgYSB0cmFmZmljIHN0b3AuJyB9LFxuICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ0VudGVyaW5nIGEgYnVybmluZyBhcGFydG1lbnQgYWZ0ZXIgaGVhcmluZyBjcmllcyBmb3IgbWVkaWNhbCBoZWxwLicgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdTZWFyY2hpbmcgYSBob21lIGJhc2VkIG9uIGFuIHVudmVyaWZpZWQgaHVuY2guJyB9LFxuICAgIF0sXG4gICAgY29ycmVjdE9wdGlvbklkOiAnYicsXG4gICAgZXhwbGFuYXRpb246ICdJbW1lZGlhdGUgdGhyZWF0IHRvIGxpZmUgb3Igc2FmZXR5IHRyaWdnZXJzIHRoZSBFbWVyZ2VuY3kgQWlkIC8gRXhpZ2VudCBDaXJjdW1zdGFuY2VzIGV4Y2VwdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZXYtMycsXG4gICAgcHJvbXB0OlxuICAgICAgJ1doYXQgZG9lcyB0aGUgNXRoIEFtZW5kbWVudCBUYWtpbmdzIENsYXVzZSByZXF1aXJlIHdoZW4gYSBjaXR5IGNvbmRlbW5zIHByaXZhdGUgbGFuZCBmb3IgYSBwdWJsaWMgcm9hZD8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdPbmx5IGEgcHVibGljIHZvdGUsIHdpdGggbm8gcGF5bWVudCByZXF1aXJlZC4nIH0sXG4gICAgICB7IGlkOiAnYicsIGxhYmVsOiAnQSB2YWxpZCBwdWJsaWMgdXNlIHBhaXJlZCB3aXRoIGp1c3QgY29tcGVuc2F0aW9uIGF0IGZhaXIgbWFya2V0IHZhbHVlLicgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdXaGF0ZXZlciBwYXJ0aWFsIGFtb3VudCBmaXRzIHRoZSBjdXJyZW50IGNpdHkgYnVkZ2V0LicgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RPcHRpb25JZDogJ2InLFxuICAgIGV4cGxhbmF0aW9uOiAnUHJpdmF0ZSBwcm9wZXJ0eSBzaGFsbCBub3QgYmUgdGFrZW4gZm9yIHB1YmxpYyB1c2Ugd2l0aG91dCBqdXN0IGNvbXBlbnNhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZXYtNCcsXG4gICAgcHJvbXB0OlxuICAgICAgJ1doaWNoIEFtZW5kbWVudCBndWFyYW50ZWVzIGEgZGVmZW5kYW50IHRoZSByaWdodCB0byBhIHNwZWVkeSBhbmQgcHVibGljIHRyaWFsPycsXG4gICAgb3B0aW9uczogW1xuICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJzR0aCBBbWVuZG1lbnQnIH0sXG4gICAgICB7IGlkOiAnYicsIGxhYmVsOiAnNnRoIEFtZW5kbWVudCcgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICc4dGggQW1lbmRtZW50JyB9LFxuICAgIF0sXG4gICAgY29ycmVjdE9wdGlvbklkOiAnYicsXG4gICAgZXhwbGFuYXRpb246ICdUaGUgNnRoIEFtZW5kbWVudCBndWFyYW50ZWVzIGEgc3BlZWR5IHB1YmxpYyB0cmlhbCwgaW1wYXJ0aWFsIGp1cnksIGFuZCBhc3Npc3RhbmNlIG9mIGNvdW5zZWwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmV2LTUnLFxuICAgIHByb21wdDpcbiAgICAgICdVbmRlciB0aGUgOHRoIEFtZW5kbWVudCwgd2hhdCBpcyB0aGUgcHJpbWFyeSBjb25zdGl0dXRpb25hbCBsaW1pdCBvbiBzZXR0aW5nIHByZXRyaWFsIGJhaWw/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7IGlkOiAnYScsIGxhYmVsOiAnQmFpbCBtYXkgbm90IGJlIGV4Y2Vzc2l2ZSBvciBoaWdoZXIgdGhhbiBuZWVkZWQgdG8gZW5zdXJlIGNvdXJ0IGFwcGVhcmFuY2UuJyB9LFxuICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ0JhaWwgbXVzdCBhbHdheXMgYmUgc2V0IGFib3ZlICQxMDAsMDAwIHRvIGRldGVyIGNyaW1lLicgfSxcbiAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdCYWlsIGlzIGNvbXBsZXRlbHkgcHJvaGliaXRlZCBpbiBhbGwgZmVkZXJhbCBjYXNlcy4nIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0T3B0aW9uSWQ6ICdhJyxcbiAgICBleHBsYW5hdGlvbjogJ0V4Y2Vzc2l2ZSBiYWlsIHNoYWxsIG5vdCBiZSByZXF1aXJlZDsgYmFpbCBpcyBub24tcHVuaXRpdmUgYW5kIHRpZWQgdG8gYXBwZWFyYW5jZSByaXNrLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBTdGFtcFR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBDb3VydHJvb21FdmVudHMge1xuICAnc3RhdGU6Y2hhbmdlZCc6IChzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpID0+IHZvaWQ7XG4gICdiZW5jaDpzY2FsZS10aWx0JzogKHRhcmdldEJhbGFuY2U6IG51bWJlcikgPT4gdm9pZDtcbiAgJ2JlbmNoOmdhdmVsLXN0cmlrZSc6IChpbnRlbnNpdHk/OiBudW1iZXIpID0+IHZvaWQ7XG4gICdiZW5jaDpzdGFtcCc6IChzdGFtcDogU3RhbXBUeXBlKSA9PiB2b2lkO1xuICAnYmVuY2g6bXVybXVyJzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXI8Q291cnRyb29tRXZlbnRzPigpO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQVNFUywgUkVWSUVXX1FVRVNUSU9OUyB9IGZyb20gJy4uL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgYnVzIH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHsgQ291cnRyb29tQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFtZW5kbWVudElkLFxuICBCZW5jaFN0ZXAsXG4gIENhc2VEYXRhLFxuICBDYXNlT3V0Y29tZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFJldmlld1F1ZXN0aW9uLFxuICBSdWxpbmdTaWRlLFxuICBTYXZlZExpZmV0aW1lUmVjb3JkLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEOiBTYXZlZExpZmV0aW1lUmVjb3JkID0ge1xuICBiZXN0UmVwdXRhdGlvbjogMCxcbiAgYmVzdEFmZmlybWFuY2VQY3Q6IDAsXG4gIHRlcm1zQ29tcGxldGVkOiAwLFxuICB0b3RhbEFmZmlybWVkOiAwLFxufTtcblxuY29uc3QgU1RPUkFHRV9LRVlfUkVDT1JEID0gJ2Jvcl9iZW5jaF9saWZldGltZV9yZWNvcmQnO1xuXG5leHBvcnQgY2xhc3MgR2FtZUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdDtcbiAgcHJpdmF0ZSBhdWRpbzogQ291cnRyb29tQXVkaW87XG4gIHByaXZhdGUgbGlmZXRpbWVSZWNvcmQ6IFNhdmVkTGlmZXRpbWVSZWNvcmQgPSB7IC4uLkRFRkFVTFRfUkVDT1JEIH07XG4gIHByaXZhdGUgb3V0Y29tZXM6IENhc2VPdXRjb21lW10gPSBbXTtcbiAgcHJpdmF0ZSBoZWFyaW5nUXVldWU6IFJldmlld1F1ZXN0aW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogQ291cnRyb29tQXVkaW8pIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCd0aXRsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsU3RhdGUoc2NyZWVuOiBHYW1lU3RhdGVTbmFwc2hvdFsnc2NyZWVuJ10pOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgcmVwID0gNzU7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbixcbiAgICAgIHN0ZXA6ICdldmlkZW5jZScsXG4gICAgICBjYXNlSW5kZXg6IDAsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBzY29yZTogMCxcbiAgICAgIHJlcHV0YXRpb246IHJlcCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgYWZmaXJtZWRDb3VudDogMCxcbiAgICAgIG92ZXJ0dXJuZWRDb3VudDogMCxcbiAgICAgIGNvbnNlY3V0aXZlUmV2ZXJzYWxzOiAwLFxuICAgICAgc3BlY2lhbEFjdGlvbnNQcm9wZXI6IDAsXG4gICAgICBzY2FsZUJhbGFuY2U6IDAsXG4gICAgICBpbnNwZWN0ZWRFdmlkZW5jZUlkczogW10sXG4gICAgICBzcGVjaWFsRXZlbnRSZXNvbHZlZDogZmFsc2UsXG4gICAgICBzcGVjaWFsRXZlbnRSZXN1bHRUZXh0OiBudWxsLFxuICAgICAgc3BlY2lhbEV2ZW50V2FzUHJvcGVyOiBudWxsLFxuICAgICAgc2VsZWN0ZWRBbWVuZG1lbnQ6IG51bGwsXG4gICAgICBzZWxlY3RlZFRlc3RJZDogbnVsbCxcbiAgICAgIHNlbGVjdGVkUnVsaW5nOiBudWxsLFxuICAgICAgbGFzdE91dGNvbWU6IG51bGwsXG4gICAgICBoZWFyaW5nSW5kZXg6IDAsXG4gICAgICBoZWFyaW5nQ29ycmVjdDogMCxcbiAgICAgIGhlYXJpbmdUb3RhbDogMyxcbiAgICAgIGhlYXJpbmdGZWVkYmFjazogbnVsbCxcbiAgICAgIHJlbW92ZWRGcm9tQmVuY2g6IGZhbHNlLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbms6IHRoaXMuY29tcHV0ZVJhbmsocmVwLCAxMDAsIGZhbHNlKSxcbiAgICAgICAgcmVwdXRhdGlvbjogcmVwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGluaXRTdG9yYWdlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZExpZmV0aW1lUmVjb3JkPj4oU1RPUkFHRV9LRVlfUkVDT1JELCBERUZBVUxUX1JFQ09SRCk7XG4gICAgICB0aGlzLmxpZmV0aW1lUmVjb3JkID0ge1xuICAgICAgICBiZXN0UmVwdXRhdGlvbjogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdFJlcHV0YXRpb24pID8gTnVtYmVyKHJhdy5iZXN0UmVwdXRhdGlvbikgOiAwLFxuICAgICAgICBiZXN0QWZmaXJtYW5jZVBjdDogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdEFmZmlybWFuY2VQY3QpID8gTnVtYmVyKHJhdy5iZXN0QWZmaXJtYW5jZVBjdCkgOiAwLFxuICAgICAgICB0ZXJtc0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKHJhdz8udGVybXNDb21wbGV0ZWQpID8gTnVtYmVyKHJhdy50ZXJtc0NvbXBsZXRlZCkgOiAwLFxuICAgICAgICB0b3RhbEFmZmlybWVkOiBOdW1iZXIuaXNGaW5pdGUocmF3Py50b3RhbEFmZmlybWVkKSA/IE51bWJlcihyYXcudG90YWxBZmZpcm1lZCkgOiAwLFxuICAgICAgfTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMubGlmZXRpbWVSZWNvcmQgPSB7IC4uLkRFRkFVTFRfUkVDT1JEIH07XG4gICAgfVxuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7IFtTVE9SQUdFX0tFWV9SRUNPUkRdOiB0aGlzLmxpZmV0aW1lUmVjb3JkIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxNTAwMCB9XG4gICAgKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4udGhpcy5zdGF0ZSxcbiAgICAgIGluc3BlY3RlZEV2aWRlbmNlSWRzOiBbLi4udGhpcy5zdGF0ZS5pbnNwZWN0ZWRFdmlkZW5jZUlkc10sXG4gICAgICBwbGF5ZXI6IHsgLi4udGhpcy5zdGF0ZS5wbGF5ZXIgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldExpZmV0aW1lUmVjb3JkKCk6IFNhdmVkTGlmZXRpbWVSZWNvcmQge1xuICAgIHJldHVybiB7IC4uLnRoaXMubGlmZXRpbWVSZWNvcmQgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50Q2FzZSgpOiBDYXNlRGF0YSB7XG4gICAgcmV0dXJuIENBU0VTW01hdGgubWluKHRoaXMuc3RhdGUuY2FzZUluZGV4LCBDQVNFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudEhlYXJpbmdRdWVzdGlvbigpOiBSZXZpZXdRdWVzdGlvbiB8IG51bGwge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ2hlYXJpbmcnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5oZWFyaW5nUXVldWVbdGhpcy5zdGF0ZS5oZWFyaW5nSW5kZXhdID8/IG51bGw7XG4gIH1cblxuICBwdWJsaWMgZ2V0T3V0Y29tZXMoKTogQ2FzZU91dGNvbWVbXSB7XG4gICAgcmV0dXJuIFsuLi50aGlzLm91dGNvbWVzXTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1Rlcm0oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZ2F2ZWwnLCAwLjg1KTtcbiAgICB0aGlzLm91dGNvbWVzID0gW107XG4gICAgdGhpcy5oZWFyaW5nUXVldWUgPSBbXTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnN0YXRlLm11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgYnVzLmVtaXQoJ2JlbmNoOmdhdmVsLXN0cmlrZScsIDAuOSk7XG4gICAgYnVzLmVtaXQoJ2JlbmNoOnNjYWxlLXRpbHQnLCAwKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFN0ZXAoc3RlcDogQmVuY2hTdGVwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5KCdwYXJjaG1lbnQnLCAwLjY1KTtcbiAgICB0aGlzLnN0YXRlLnN0ZXAgPSBzdGVwO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaW5zcGVjdEV2aWRlbmNlKGV2aWRlbmNlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuc3RlcCA9PT0gJ2ZlZWRiYWNrJykgcmV0dXJuO1xuICAgIGNvbnN0IGN1cnJlbnRDYXNlID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGl0ZW0gPSBjdXJyZW50Q2FzZS5ldmlkZW5jZS5maW5kKChlKSA9PiBlLmlkID09PSBldmlkZW5jZUlkKTtcbiAgICBpZiAoIWl0ZW0pIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoIXRoaXMuc3RhdGUuaW5zcGVjdGVkRXZpZGVuY2VJZHMuaW5jbHVkZXMoZXZpZGVuY2VJZCkpIHtcbiAgICAgIHRoaXMuc3RhdGUuaW5zcGVjdGVkRXZpZGVuY2VJZHMucHVzaChldmlkZW5jZUlkKTtcbiAgICAgIHRoaXMuc3RhdGUuc2NhbGVCYWxhbmNlID0gdGhpcy5jbGFtcEJhbGFuY2UodGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UgKyBpdGVtLnNjYWxlU2hpZnQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwYXJjaG1lbnQnLCAwLjcyKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2NhbGVfY2hpbWUnLCAwLjUyKTtcbiAgICAgIGJ1cy5lbWl0KCdiZW5jaDpzY2FsZS10aWx0JywgdGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UpO1xuXG4gICAgICAvLyBUcmlnZ2VyIHN1YnRsZSBjb3VydHJvb20gbXVybXVyIHdoZW4gYSBjYXNlIGhhcyBhIHNwZWNpYWwgZXZlbnQgYW5kIHBsYXllciBpbnNwZWN0cyAybmQgZXhoaWJpdFxuICAgICAgaWYgKGN1cnJlbnRDYXNlLnNwZWNpYWxFdmVudCAmJiB0aGlzLnN0YXRlLmluc3BlY3RlZEV2aWRlbmNlSWRzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ211cm11cicsIDAuNTUpO1xuICAgICAgICBidXMuZW1pdCgnYmVuY2g6bXVybXVyJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCAwLjQpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVTcGVjaWFsRXZlbnQoY2hvaWNlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuc3BlY2lhbEV2ZW50UmVzb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdXJyZW50Q2FzZSA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBldnQgPSBjdXJyZW50Q2FzZS5zcGVjaWFsRXZlbnQ7XG4gICAgaWYgKCFldnQpIHJldHVybjtcblxuICAgIGNvbnN0IGNob2ljZSA9IGV2dC5jaG9pY2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNob2ljZUlkKTtcbiAgICBpZiAoIWNob2ljZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5zdGF0ZS5zcGVjaWFsRXZlbnRSZXNvbHZlZCA9IHRydWU7XG4gICAgdGhpcy5zdGF0ZS5zcGVjaWFsRXZlbnRSZXN1bHRUZXh0ID0gY2hvaWNlLmZlZWRiYWNrO1xuICAgIHRoaXMuc3RhdGUuc3BlY2lhbEV2ZW50V2FzUHJvcGVyID0gY2hvaWNlLmlzUHJvcGVyO1xuICAgIHRoaXMuc3RhdGUucmVwdXRhdGlvbiA9IHRoaXMuY2xhbXBSZXAodGhpcy5zdGF0ZS5yZXB1dGF0aW9uICsgY2hvaWNlLnJlcHV0YXRpb25EZWx0YSk7XG4gICAgdGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UgPSB0aGlzLmNsYW1wQmFsYW5jZSh0aGlzLnN0YXRlLnNjYWxlQmFsYW5jZSArIGNob2ljZS5zY2FsZVNoaWZ0KTtcblxuICAgIGlmIChjaG9pY2UuaXNQcm9wZXIpIHtcbiAgICAgIHRoaXMuc3RhdGUuc3BlY2lhbEFjdGlvbnNQcm9wZXIgKz0gMTtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gNTA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2dhdmVsJywgMC44NSk7XG4gICAgICBidXMuZW1pdCgnYmVuY2g6Z2F2ZWwtc3RyaWtlJywgMS4wKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdvdmVydHVybicsIDAuNjUpO1xuICAgIH1cblxuICAgIGlmIChjaG9pY2Uuc3RhbXApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RhbXAnLCAwLjg1KTtcbiAgICAgIGJ1cy5lbWl0KCdiZW5jaDpzdGFtcCcsIGNob2ljZS5zdGFtcCk7XG4gICAgfVxuICAgIGJ1cy5lbWl0KCdiZW5jaDpzY2FsZS10aWx0JywgdGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UpO1xuICAgIHRoaXMuc3luY1BsYXllclN1bW1hcnkoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdEFtZW5kbWVudChpZDogQW1lbmRtZW50SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnN0ZXAgPT09ICdmZWVkYmFjaycpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkQW1lbmRtZW50ID0gaWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdwYXJjaG1lbnQnLCAwLjcpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0TGVnYWxUZXN0KHRlc3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFRlc3RJZCA9IHRlc3RJZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgMC42KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFJ1bGluZyhzaWRlOiBSdWxpbmdTaWRlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFJ1bGluZyA9IHNpZGU7XG4gICAgY29uc3Qgc2hpZnQgPSBzaWRlID09PSAnbGliZXJ0eScgPyAtMC4zNSA6IDAuMzU7XG4gICAgdGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UgPSB0aGlzLmNsYW1wQmFsYW5jZSh0aGlzLnN0YXRlLnNjYWxlQmFsYW5jZSAqIDAuNSArIHNoaWZ0KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NjYWxlX2NoaW1lJywgMC42NSk7XG4gICAgYnVzLmVtaXQoJ2JlbmNoOnNjYWxlLXRpbHQnLCB0aGlzLnN0YXRlLnNjYWxlQmFsYW5jZSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdWJtaXRSdWxpbmcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLnN0YXRlLnNlbGVjdGVkQW1lbmRtZW50IHx8ICF0aGlzLnN0YXRlLnNlbGVjdGVkVGVzdElkIHx8ICF0aGlzLnN0YXRlLnNlbGVjdGVkUnVsaW5nKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY3VycmVudENhc2UgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgYW1lbmRtZW50Q29ycmVjdCA9IHRoaXMuc3RhdGUuc2VsZWN0ZWRBbWVuZG1lbnQgPT09IGN1cnJlbnRDYXNlLmNvcnJlY3RBbWVuZG1lbnQ7XG4gICAgY29uc3QgdGVzdENvcnJlY3QgPSB0aGlzLnN0YXRlLnNlbGVjdGVkVGVzdElkID09PSBjdXJyZW50Q2FzZS5jb3JyZWN0VGVzdElkO1xuICAgIGNvbnN0IHJ1bGluZ0NvcnJlY3QgPSB0aGlzLnN0YXRlLnNlbGVjdGVkUnVsaW5nID09PSBjdXJyZW50Q2FzZS5jb3JyZWN0UnVsaW5nO1xuICAgIGNvbnN0IGFmZmlybWVkID0gYW1lbmRtZW50Q29ycmVjdCAmJiB0ZXN0Q29ycmVjdCAmJiBydWxpbmdDb3JyZWN0O1xuXG4gICAgbGV0IHJlcERlbHRhID0gMDtcbiAgICBpZiAoYWZmaXJtZWQpIHtcbiAgICAgIGNvbnN0IGluc3BlY3RlZEFsbCA9IHRoaXMuc3RhdGUuaW5zcGVjdGVkRXZpZGVuY2VJZHMubGVuZ3RoID49IGN1cnJlbnRDYXNlLmV2aWRlbmNlLmxlbmd0aDtcbiAgICAgIHJlcERlbHRhID0gaW5zcGVjdGVkQWxsID8gMTIgOiA5O1xuICAgICAgdGhpcy5zdGF0ZS5hZmZpcm1lZENvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0YXRlLmNvbnNlY3V0aXZlUmV2ZXJzYWxzID0gMDtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gaW5zcGVjdGVkQWxsID8gMTUwIDogMTIwO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwYXJ0aWFsQ3JlZGl0ID0gKGFtZW5kbWVudENvcnJlY3QgPyAxIDogMCkgKyAodGVzdENvcnJlY3QgPyAxIDogMCkgKyAocnVsaW5nQ29ycmVjdCA/IDEgOiAwKTtcbiAgICAgIHJlcERlbHRhID0gcGFydGlhbENyZWRpdCA+PSAyID8gLTE2IDogLTIyO1xuICAgICAgdGhpcy5zdGF0ZS5vdmVydHVybmVkQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RhdGUuY29uc2VjdXRpdmVSZXZlcnNhbHMgKz0gMTtcbiAgICAgIHRoaXMuc3RhdGUubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmxpdmVzIC0gMSk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5yZXB1dGF0aW9uID0gdGhpcy5jbGFtcFJlcCh0aGlzLnN0YXRlLnJlcHV0YXRpb24gKyByZXBEZWx0YSk7XG4gICAgY29uc3Qgb3V0Y29tZTogQ2FzZU91dGNvbWUgPSB7XG4gICAgICBjYXNlSWQ6IGN1cnJlbnRDYXNlLmlkLFxuICAgICAgY2FzZVRpdGxlOiBjdXJyZW50Q2FzZS50aXRsZSxcbiAgICAgIGFmZmlybWVkLFxuICAgICAgYW1lbmRtZW50Q29ycmVjdCxcbiAgICAgIHRlc3RDb3JyZWN0LFxuICAgICAgcnVsaW5nQ29ycmVjdCxcbiAgICAgIHNwZWNpYWxBY3Rpb25Qcm9wZXI6IGN1cnJlbnRDYXNlLnNwZWNpYWxFdmVudCA/IHRoaXMuc3RhdGUuc3BlY2lhbEV2ZW50V2FzUHJvcGVyIDogbnVsbCxcbiAgICAgIHJlcHV0YXRpb25EZWx0YTogcmVwRGVsdGEsXG4gICAgICBleHBsYW5hdGlvbjogY3VycmVudENhc2UuYXBwZWxsYXRlRXhwbGFuYXRpb24sXG4gICAgfTtcblxuICAgIHRoaXMub3V0Y29tZXMucHVzaChvdXRjb21lKTtcbiAgICB0aGlzLnN0YXRlLmxhc3RPdXRjb21lID0gb3V0Y29tZTtcbiAgICB0aGlzLnN0YXRlLnN0ZXAgPSAnZmVlZGJhY2snO1xuXG4gICAgLy8gQ291cnRyb29tIGF1ZGlvdmlzdWFsIGZlZWRiYWNrXG4gICAgdGhpcy5hdWRpby5wbGF5KCdnYXZlbCcsIDAuOSk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzdGFtcCcsIDAuODUpO1xuICAgIGJ1cy5lbWl0KCdiZW5jaDpnYXZlbC1zdHJpa2UnLCAxLjE1KTtcbiAgICBidXMuZW1pdCgnYmVuY2g6c3RhbXAnLCBhZmZpcm1lZCA/ICdBRkZJUk1FRCcgOiAnT1ZFUlRVUk5FRCcpO1xuXG4gICAgaWYgKGFmZmlybWVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2FmZmlybScsIDAuOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnb3ZlcnR1cm4nLCAwLjgpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1BsYXllclN1bW1hcnkoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIG5leHRDYXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuc3RlcCAhPT0gJ2ZlZWRiYWNrJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGFyY2htZW50JywgMC43KTtcblxuICAgIC8vIENoZWNrIGlmIE1hbmRhdG9yeSBKdWRpY2lhbCBSZXZpZXcgSGVhcmluZyBpcyB0cmlnZ2VyZWRcbiAgICBjb25zdCBuZWVkc0hlYXJpbmcgPVxuICAgICAgKHRoaXMuc3RhdGUucmVwdXRhdGlvbiA8PSAzOCB8fCB0aGlzLnN0YXRlLmNvbnNlY3V0aXZlUmV2ZXJzYWxzID49IDIpICYmXG4gICAgICB0aGlzLnN0YXRlLmNhc2VJbmRleCA8IENBU0VTLmxlbmd0aCAtIDE7XG5cbiAgICBpZiAobmVlZHNIZWFyaW5nKSB7XG4gICAgICB0aGlzLnN0YXJ0SnVkaWNpYWxSZXZpZXdIZWFyaW5nKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuY2FzZUluZGV4ICsgMSA+PSBDQVNFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoVGVybShmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hZHZhbmNlVG9DYXNlKHRoaXMuc3RhdGUuY2FzZUluZGV4ICsgMSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0SnVkaWNpYWxSZXZpZXdIZWFyaW5nKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgnbXVybXVyJywgMC43NSk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdvdmVydHVybicsIDAuNjUpO1xuICAgIGJ1cy5lbWl0KCdiZW5jaDptdXJtdXInKTtcblxuICAgIC8vIFBpY2sgMyByZXZpZXcgcXVlc3Rpb25zIGRldGVybWluaXN0aWNhbGx5IGJhc2VkIG9uIGNhc2VJbmRleFxuICAgIGNvbnN0IG9mZnNldCA9IHRoaXMuc3RhdGUuY2FzZUluZGV4ICUgUkVWSUVXX1FVRVNUSU9OUy5sZW5ndGg7XG4gICAgdGhpcy5oZWFyaW5nUXVldWUgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgdGhpcy5oZWFyaW5nUXVldWUucHVzaChSRVZJRVdfUVVFU1RJT05TWyhvZmZzZXQgKyBpKSAlIFJFVklFV19RVUVTVElPTlMubGVuZ3RoXSk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnaGVhcmluZyc7XG4gICAgdGhpcy5zdGF0ZS5oZWFyaW5nSW5kZXggPSAwO1xuICAgIHRoaXMuc3RhdGUuaGVhcmluZ0NvcnJlY3QgPSAwO1xuICAgIHRoaXMuc3RhdGUuaGVhcmluZ1RvdGFsID0gdGhpcy5oZWFyaW5nUXVldWUubGVuZ3RoO1xuICAgIHRoaXMuc3RhdGUuaGVhcmluZ0ZlZWRiYWNrID0gbnVsbDtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGFuc3dlckhlYXJpbmcob3B0aW9uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ2hlYXJpbmcnKSByZXR1cm47XG4gICAgY29uc3QgcSA9IHRoaXMuZ2V0Q3VycmVudEhlYXJpbmdRdWVzdGlvbigpO1xuICAgIGlmICghcSkgcmV0dXJuO1xuXG4gICAgY29uc3QgY29ycmVjdCA9IG9wdGlvbklkID09PSBxLmNvcnJlY3RPcHRpb25JZDtcbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgdGhpcy5zdGF0ZS5oZWFyaW5nQ29ycmVjdCArPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdhZmZpcm0nLCAwLjcpO1xuICAgICAgdGhpcy5zdGF0ZS5oZWFyaW5nRmVlZGJhY2sgPSBgQ29ycmVjdDogJHtxLmV4cGxhbmF0aW9ufWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnb3ZlcnR1cm4nLCAwLjcpO1xuICAgICAgdGhpcy5zdGF0ZS5oZWFyaW5nRmVlZGJhY2sgPSBgSW5jb3JyZWN0OiAke3EuZXhwbGFuYXRpb259YDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5oZWFyaW5nSW5kZXggKyAxIDwgdGhpcy5oZWFyaW5nUXVldWUubGVuZ3RoKSB7XG4gICAgICB0aGlzLnN0YXRlLmhlYXJpbmdJbmRleCArPSAxO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBIZWFyaW5nIGNvbXBsZXRlOiByZXF1aXJlIGF0IGxlYXN0IDIvMyBjb3JyZWN0IHRvIHJldGFpbiBiZW5jaFxuICAgIGNvbnN0IHBhc3NlZCA9IHRoaXMuc3RhdGUuaGVhcmluZ0NvcnJlY3QgPj0gMjtcbiAgICBpZiAocGFzc2VkKSB7XG4gICAgICB0aGlzLnN0YXRlLnJlcHV0YXRpb24gPSB0aGlzLmNsYW1wUmVwKE1hdGgubWF4KDU1LCB0aGlzLnN0YXRlLnJlcHV0YXRpb24gKyAyMikpO1xuICAgICAgdGhpcy5zdGF0ZS5jb25zZWN1dGl2ZVJldmVyc2FscyA9IDA7XG4gICAgICB0aGlzLnN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMSwgdGhpcy5zdGF0ZS5saXZlcyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2dhdmVsJywgMC45KTtcbiAgICAgIGJ1cy5lbWl0KCdiZW5jaDpnYXZlbC1zdHJpa2UnLCAxLjApO1xuICAgICAgYnVzLmVtaXQoJ2JlbmNoOnN0YW1wJywgJ0FGRklSTUVEJyk7XG4gICAgICB0aGlzLmFkdmFuY2VUb0Nhc2UodGhpcy5zdGF0ZS5jYXNlSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5maW5pc2hUZXJtKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvQ2FzZShuZXh0SW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuY2FzZUluZGV4ID0gbmV4dEluZGV4O1xuICAgIHRoaXMuc3RhdGUuc3RlcCA9ICdldmlkZW5jZSc7XG4gICAgdGhpcy5zdGF0ZS5zY2FsZUJhbGFuY2UgPSAwO1xuICAgIHRoaXMuc3RhdGUuaW5zcGVjdGVkRXZpZGVuY2VJZHMgPSBbXTtcbiAgICB0aGlzLnN0YXRlLnNwZWNpYWxFdmVudFJlc29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5zcGVjaWFsRXZlbnRSZXN1bHRUZXh0ID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnNwZWNpYWxFdmVudFdhc1Byb3BlciA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZEFtZW5kbWVudCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFRlc3RJZCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFJ1bGluZyA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5sYXN0T3V0Y29tZSA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5oZWFyaW5nRmVlZGJhY2sgPSBudWxsO1xuICAgIGJ1cy5lbWl0KCdiZW5jaDpzY2FsZS10aWx0JywgMCk7XG4gICAgdGhpcy5zeW5jUGxheWVyU3VtbWFyeSgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFRlcm0ocmVtb3ZlZEZyb21CZW5jaDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnN0YXRlLnJlbW92ZWRGcm9tQmVuY2ggPSByZW1vdmVkRnJvbUJlbmNoO1xuICAgIHRoaXMuc3luY1BsYXllclN1bW1hcnkoKTtcblxuICAgIGNvbnN0IGNhc2VzSGVhcmQgPSB0aGlzLnN0YXRlLmFmZmlybWVkQ291bnQgKyB0aGlzLnN0YXRlLm92ZXJ0dXJuZWRDb3VudDtcbiAgICBjb25zdCBwY3QgPSBjYXNlc0hlYXJkID4gMCA/IE1hdGgucm91bmQoKHRoaXMuc3RhdGUuYWZmaXJtZWRDb3VudCAvIGNhc2VzSGVhcmQpICogMTAwKSA6IDA7XG5cbiAgICB0aGlzLmxpZmV0aW1lUmVjb3JkID0ge1xuICAgICAgYmVzdFJlcHV0YXRpb246IE1hdGgubWF4KHRoaXMubGlmZXRpbWVSZWNvcmQuYmVzdFJlcHV0YXRpb24sIHRoaXMuc3RhdGUucmVwdXRhdGlvbiksXG4gICAgICBiZXN0QWZmaXJtYW5jZVBjdDogTWF0aC5tYXgodGhpcy5saWZldGltZVJlY29yZC5iZXN0QWZmaXJtYW5jZVBjdCwgcGN0KSxcbiAgICAgIHRlcm1zQ29tcGxldGVkOiB0aGlzLmxpZmV0aW1lUmVjb3JkLnRlcm1zQ29tcGxldGVkICsgMSxcbiAgICAgIHRvdGFsQWZmaXJtZWQ6IHRoaXMubGlmZXRpbWVSZWNvcmQudG90YWxBZmZpcm1lZCArIHRoaXMuc3RhdGUuYWZmaXJtZWRDb3VudCxcbiAgICB9O1xuXG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVlfUkVDT1JELCB0aGlzLmxpZmV0aW1lUmVjb3JkKS5jYXRjaCgoKSA9PiB7fSk7XG5cbiAgICBpZiAocmVtb3ZlZEZyb21CZW5jaCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdvdmVydHVybicsIDAuODUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2FmZmlybScsIDAuODUpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnN0YXRlLm11dGVkID0gbXV0ZWQ7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgcmVzdW1lKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc2ltKF9zZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBEZXRlcm1pbmlzdGljIGhvb2sgZm9yIGF1dG9tYXRlZCBwbGF5dGVzdGluZzsgYW5pbWF0aW9ucyBhcmUgZnJhbWUtZHJpdmVuIGluIEJlbmNoU2NlbmVcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHtcbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsYW1wUmVwKHZhbDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHZhbCkpKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xhbXBCYWxhbmNlKHZhbDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoLTEsIE1hdGgubWluKDEsIHZhbCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlUmFuayhyZXA6IG51bWJlciwgYWZmaXJtUGN0OiBudW1iZXIsIHJlbW92ZWQ6IGJvb2xlYW4pOiBzdHJpbmcge1xuICAgIGlmIChyZW1vdmVkKSByZXR1cm4gJ1JlbW92ZWQgYnkgQXBwZWxsYXRlIFBhbmVsJztcbiAgICBpZiAocmVwID49IDkwICYmIGFmZmlybVBjdCA+PSA4NSkgcmV0dXJuICdDaGllZiBDb25zdGl0dXRpb25hbCBKdXJpc3QnO1xuICAgIGlmIChyZXAgPj0gNzUgJiYgYWZmaXJtUGN0ID49IDcwKSByZXR1cm4gJ0Rpc3Rpbmd1aXNoZWQgRmVkZXJhbCBNYWdpc3RyYXRlJztcbiAgICBpZiAocmVwID49IDU1KSByZXR1cm4gJ0NpcmN1aXQgQmVuY2ggSnVyaXN0JztcbiAgICByZXR1cm4gJ1Byb2JhdGlvbmFyeSBNYWdpc3RyYXRlJztcbiAgfVxuXG4gIHByaXZhdGUgc3luY1BsYXllclN1bW1hcnkoKTogdm9pZCB7XG4gICAgY29uc3QgaGVhcmQgPSB0aGlzLnN0YXRlLmFmZmlybWVkQ291bnQgKyB0aGlzLnN0YXRlLm92ZXJ0dXJuZWRDb3VudDtcbiAgICBjb25zdCBwY3QgPSBoZWFyZCA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLnN0YXRlLmFmZmlybWVkQ291bnQgLyBoZWFyZCkgKiAxMDApIDogMTAwO1xuICAgIHRoaXMuc3RhdGUucGxheWVyID0ge1xuICAgICAgcmVwdXRhdGlvbjogdGhpcy5zdGF0ZS5yZXB1dGF0aW9uLFxuICAgICAgcmFuazogdGhpcy5jb21wdXRlUmFuayh0aGlzLnN0YXRlLnJlcHV0YXRpb24sIHBjdCwgdGhpcy5zdGF0ZS5yZW1vdmVkRnJvbUJlbmNoKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3RhdGUoKTogdm9pZCB7XG4gICAgYnVzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnLCB0aGlzLmdldFN0YXRlKCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgYnVzIH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHsgU3RhbXBUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQmVuY2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmlnbmV0dGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgLy8gQnJhc3MgSnVzdGljZSBTY2FsZSBhc3NlbWJseVxuICBwcml2YXRlIHNjYWxlUm9vdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc2NhbGVQaWxsYXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2NhbGVCZWFtITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxlZnRQYW4hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRQYW4hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVmdFBhbkxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmlnaHRQYW5MYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIEdhdmVsIGFzc2VtYmx5XG4gIHByaXZhdGUgZ2F2ZWxSb290ITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzb3VuZEJsb2NrITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdhdmVsU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIC8vIFN0YW1wIG92ZXJsYXkgb24gY2FudmFzXG4gIHByaXZhdGUgc3RhbXBDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHN0YW1wQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhbXBUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gQW1iaWVudCBkdXN0IG1vdGVzXG4gIHByaXZhdGUgbW90ZXM6IER1c3RNb3RlW10gPSBbXTtcblxuICAvLyBTY2FsZSBzcHJpbmcgcGh5c2ljcyBzdGF0ZVxuICBwcml2YXRlIHRhcmdldEJhbGFuY2UgPSAwOyAvLyAtMSAoTGliZXJ0eSkgdG8gKzEgKFN0YXRlKVxuICBwcml2YXRlIGN1cnJlbnRCYWxhbmNlID0gMDtcbiAgcHJpdmF0ZSBiYWxhbmNlVmVsb2NpdHkgPSAwO1xuICBwcml2YXRlIGlkbGVUaW1lID0gMDtcblxuICBwcml2YXRlIGJvdW5kT25UaWx0ITogKGJhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kT25HYXZlbCE6IChpbnRlbnNpdHk/OiBudW1iZXIpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPblN0YW1wITogKHN0YW1wOiBTdGFtcFR5cGUpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPbk11cm11ciE6ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZSE6IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0JlbmNoU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZW5jaF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvYmVuY2hfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzY2FsZV9waWxsYXInLCAnYXNzZXRzL3Nwcml0ZXMvc2NhbGVfcGlsbGFyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2NhbGVfYmVhbScsICdhc3NldHMvc3ByaXRlcy9zY2FsZV9iZWFtLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2NhbGVfcGFuJywgJ2Fzc2V0cy9zcHJpdGVzL3NjYWxlX3Bhbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhdmVsJywgJ2Fzc2V0cy9zcHJpdGVzL2dhdmVsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc291bmRfYmxvY2snLCAnYXNzZXRzL3Nwcml0ZXMvc291bmRfYmxvY2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzZWFsX2VtYmxlbScsICdhc3NldHMvc3ByaXRlcy9zZWFsX2VtYmxlbS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRCYWxhbmNlID0gMDtcbiAgICB0aGlzLmN1cnJlbnRCYWxhbmNlID0gMDtcbiAgICB0aGlzLmJhbGFuY2VWZWxvY2l0eSA9IDA7XG4gICAgdGhpcy5pZGxlVGltZSA9IDA7XG4gICAgdGhpcy5tb3RlcyA9IFtdO1xuXG4gICAgLy8gQmFja2dyb3VuZCBtYWhvZ2FueSBjb3VydHJvb20gYmVuY2hcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JlbmNoX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSB3YXJtIGxhbXAgZ2xvdyB2aWduZXR0ZVxuICAgIHRoaXMudmlnbmV0dGUgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gQnVpbGQgQnJhc3MgSnVzdGljZSBTY2FsZSBhc3NlbWJseVxuICAgIHRoaXMuc2NhbGVSb290ID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDQpO1xuICAgIHRoaXMuc2NhbGVQaWxsYXIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2NhbGVfcGlsbGFyJykuc2V0T3JpZ2luKDAuNSwgMC45Nik7XG4gICAgLy8gQmVhbSBwaXZvdHMgYXQgdGhlIHVwcGVyIGNvbGxhciBvZiB0aGUgcGlsbGFyXG4gICAgdGhpcy5zY2FsZUJlYW0gPSB0aGlzLmFkZC5pbWFnZSgwLCAtMjUyLCAnc2NhbGVfYmVhbScpLnNldE9yaWdpbigwLjUsIDAuNjIpO1xuICAgIC8vIFBhbnMgaGFuZyBmcm9tIGxlZnQvcmlnaHQgYmVhbSB0aXBzOyByaW5nIGNlbnRlciBpcyBuZWFyIHRvcCBvZiAyNTZ4MjU2IHBhbiB0ZXh0dXJlXG4gICAgdGhpcy5sZWZ0UGFuID0gdGhpcy5hZGQuaW1hZ2UoLTE3MiwgLTI1MiwgJ3NjYWxlX3BhbicpLnNldE9yaWdpbigwLjUsIDAuMDcpO1xuICAgIHRoaXMucmlnaHRQYW4gPSB0aGlzLmFkZC5pbWFnZSgxNzIsIC0yNTIsICdzY2FsZV9wYW4nKS5zZXRPcmlnaW4oMC41LCAwLjA3KTtcblxuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgY29sb3I6ICcjZmRmM2RjJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMyNjE0MGFjYycsXG4gICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICB9O1xuICAgIHRoaXMubGVmdFBhbkxhYmVsID0gdGhpcy5hZGQudGV4dCgtMTcyLCAtMTYsICdMSUJFUlRZJywgbGFiZWxTdHlsZSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnJpZ2h0UGFuTGFiZWwgPSB0aGlzLmFkZC50ZXh0KDE3MiwgLTE2LCAnU1RBVEUnLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5zY2FsZVJvb3QuYWRkKFtcbiAgICAgIHRoaXMuc2NhbGVQaWxsYXIsXG4gICAgICB0aGlzLmxlZnRQYW4sXG4gICAgICB0aGlzLnJpZ2h0UGFuLFxuICAgICAgdGhpcy5zY2FsZUJlYW0sXG4gICAgICB0aGlzLmxlZnRQYW5MYWJlbCxcbiAgICAgIHRoaXMucmlnaHRQYW5MYWJlbCxcbiAgICBdKTtcblxuICAgIC8vIEJ1aWxkIFdvb2RlbiBHYXZlbCAmIFNvdW5kIEJsb2NrIGFzc2VtYmx5XG4gICAgdGhpcy5nYXZlbFJvb3QgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5zb3VuZEJsb2NrID0gdGhpcy5hZGQuaW1hZ2UoMCwgNDIsICdzb3VuZF9ibG9jaycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0U2NhbGUoMC42OCk7XG4gICAgdGhpcy5nYXZlbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKC00MiwgLTE0LCAnZ2F2ZWwnKS5zZXRPcmlnaW4oMC4yOCwgMC43Mikuc2V0U2NhbGUoMC42NCkuc2V0QW5nbGUoLTEyKTtcbiAgICB0aGlzLmdhdmVsUm9vdC5hZGQoW3RoaXMuc291bmRCbG9jaywgdGhpcy5nYXZlbFNwcml0ZV0pO1xuXG4gICAgLy8gQXBwZWxsYXRlIFJldmlldyBTdGFtcCBpbXByZXNzaW9uIChhbmltYXRlcyBvbnRvIGRlc2spXG4gICAgdGhpcy5zdGFtcENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMikuc2V0QWxwaGEoMCk7XG4gICAgdGhpcy5zdGFtcEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnN0YW1wVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQUZGSVJNRUQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzM0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMWI1ZTM2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLmFkZChbdGhpcy5zdGFtcEJnLCB0aGlzLnN0YW1wVGV4dF0pO1xuXG4gICAgLy8gQW1iaWVudCB3YXJtIGdvbGRlbiBkdXN0IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgICAgY29uc3QgbW90ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigyMCwgTWF0aC5tYXgoNDAsIHcgLSAyMCkpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMjAsIE1hdGgubWF4KDQwLCBoIC0gMjApKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS40LCAzLjIpLFxuICAgICAgICAgIDB4ZjRkMzhhLFxuICAgICAgICAgIDAuMjJcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoMik7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IG1vdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTYsIDgpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC05LCAtMyksXG4gICAgICAgIGJhc2VBbHBoYTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTIsIDAuMzIpLFxuICAgICAgICBwaGFzZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAsIE1hdGguUEkgKiAyKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEJpbmQgZXZlbnRzXG4gICAgdGhpcy5ib3VuZE9uVGlsdCA9IChiYWw6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy50YXJnZXRCYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAoYmFsLCAtMSwgMSk7XG4gICAgICB0aGlzLnNwYXduQnJhc3NHbGludHMoKTtcbiAgICB9O1xuICAgIHRoaXMuYm91bmRPbkdhdmVsID0gKGludGVuc2l0eSA9IDEpID0+IHtcbiAgICAgIHRoaXMuYW5pbWF0ZUdhdmVsU3RyaWtlKGludGVuc2l0eSk7XG4gICAgfTtcbiAgICB0aGlzLmJvdW5kT25TdGFtcCA9IChzdGFtcDogU3RhbXBUeXBlKSA9PiB7XG4gICAgICB0aGlzLmFuaW1hdGVTdGFtcFNsYW0oc3RhbXApO1xuICAgIH07XG4gICAgdGhpcy5ib3VuZE9uTXVybXVyID0gKCkgPT4ge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwMjUpO1xuICAgIH07XG4gICAgdGhpcy5ib3VuZE9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEJlbmNoKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG5cbiAgICBidXMub24oJ2JlbmNoOnNjYWxlLXRpbHQnLCB0aGlzLmJvdW5kT25UaWx0KTtcbiAgICBidXMub24oJ2JlbmNoOmdhdmVsLXN0cmlrZScsIHRoaXMuYm91bmRPbkdhdmVsKTtcbiAgICBidXMub24oJ2JlbmNoOnN0YW1wJywgdGhpcy5ib3VuZE9uU3RhbXApO1xuICAgIGJ1cy5vbignYmVuY2g6bXVybXVyJywgdGhpcy5ib3VuZE9uTXVybXVyKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kT25SZXNpemUpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBidXMub2ZmKCdiZW5jaDpzY2FsZS10aWx0JywgdGhpcy5ib3VuZE9uVGlsdCk7XG4gICAgICBidXMub2ZmKCdiZW5jaDpnYXZlbC1zdHJpa2UnLCB0aGlzLmJvdW5kT25HYXZlbCk7XG4gICAgICBidXMub2ZmKCdiZW5jaDpzdGFtcCcsIHRoaXMuYm91bmRPblN0YW1wKTtcbiAgICAgIGJ1cy5vZmYoJ2JlbmNoOm11cm11cicsIHRoaXMuYm91bmRPbk11cm11cik7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0QmVuY2godGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRCZW5jaCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItZml0IG1haG9nYW55IGJlbmNoIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyB0aGlzLmJnLndpZHRoLCBoZWlnaHQgLyB0aGlzLmJnLmhlaWdodCk7XG4gICAgdGhpcy5iZy5zZXRQb3NpdGlvbih3aWR0aCAqIDAuNSwgaGVpZ2h0ICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIEtlZXAgdmlnbmV0dGUgY2xlYXJlZCAoYmVuY2hfYmcucG5nIGFscmVhZHkgaGFzIHBhaW50ZXJseSBkZXNrLWxhbXAgbGlnaHRpbmcpXG4gICAgdGhpcy52aWduZXR0ZS5jbGVhcigpO1xuXG4gICAgLy8gUG9zaXRpb24gQnJhc3MgU2NhbGUgaW4gdGhlIGxlZnQgYmVuY2ggc2hvd2Nhc2Ugem9uZSB3aXRoIGNvbWZvcnRhYmxlIGxlZnQgbWFyZ2luXG4gICAgY29uc3QgY29tcGFjdCA9IHdpZHRoIDwgOTIwIHx8IGhlaWdodCA8IDQ2MDtcbiAgICBjb25zdCBzY2FsZVggPSB3aWR0aCA8IDY0MCA/IHdpZHRoICogMC4yNCA6IE1hdGgubWF4KDEzOCwgTWF0aC5taW4od2lkdGggKiAwLjE1LCAyMDApKTtcbiAgICBjb25zdCBzY2FsZVkgPSBoZWlnaHQgKiAoY29tcGFjdCA/IDAuNjIgOiAwLjYxKTtcbiAgICBjb25zdCBkZXNpcmVkU2NhbGVIID0gTWF0aC5taW4oaGVpZ2h0ICogMC40LCB3aWR0aCAqIDAuMjMsIDMwMCk7XG4gICAgY29uc3Qgc2NhbGVGYWN0b3IgPSBQaGFzZXIuTWF0aC5DbGFtcChkZXNpcmVkU2NhbGVIIC8gMzgwLCAwLjM0LCAwLjcyKTtcbiAgICB0aGlzLnNjYWxlUm9vdC5zZXRQb3NpdGlvbihzY2FsZVgsIHNjYWxlWSkuc2V0U2NhbGUoc2NhbGVGYWN0b3IpO1xuXG4gICAgLy8gUG9zaXRpb24gR2F2ZWwgJiBTb3VuZCBCbG9jayBjbGVhbmx5IGJlbG93IHRoZSBzY2FsZSBiYXNlIGFuZCBhYm92ZSB0aGUgYm90dG9tIHJlYWRvdXRcbiAgICBjb25zdCBnYXZlbFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoc2NhbGVGYWN0b3IgKiAwLjgsIDAuMywgMC41Nik7XG4gICAgdGhpcy5nYXZlbFJvb3Quc2V0UG9zaXRpb24oc2NhbGVYICsgOCwgTWF0aC5taW4oaGVpZ2h0IC0gMTIyLCBzY2FsZVkgKyA5NiAqIHNjYWxlRmFjdG9yKSkuc2V0U2NhbGUoZ2F2ZWxTY2FsZSk7XG4gICAgdGhpcy5nYXZlbFJvb3Quc2V0VmlzaWJsZShoZWlnaHQgPiA0NzAgJiYgd2lkdGggPj0gNjQwKTtcblxuICAgIC8vIFBvc2l0aW9uIHN0YW1wIG92ZXJsYXkgY2xlYW5seSBhYm92ZSB0aGUgc2NhbGVcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFBvc2l0aW9uKHNjYWxlWCwgaGVpZ2h0ICogMC4yKTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZUdhdmVsU3RyaWtlKGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmdhdmVsU3ByaXRlKSByZXR1cm47XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuZ2F2ZWxTcHJpdGUpO1xuICAgIHRoaXMuZ2F2ZWxTcHJpdGUuc2V0QW5nbGUoLTEyKTtcblxuICAgIHRoaXMudHdlZW5zLmNoYWluKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxTcHJpdGUsXG4gICAgICB0d2VlbnM6IFtcbiAgICAgICAgeyBhbmdsZTogLTQyLCBkdXJhdGlvbjogMTEwLCBlYXNlOiAnQ3ViaWMuZWFzZU91dCcgfSxcbiAgICAgICAge1xuICAgICAgICAgIGFuZ2xlOiAxNCxcbiAgICAgICAgICBkdXJhdGlvbjogODUsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTMwLCAwLjAwNCAqIGludGVuc2l0eSk7XG4gICAgICAgICAgICB0aGlzLnNwYXduSW1wYWN0U3BhcmtzKCk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyBhbmdsZTogLTEyLCBkdXJhdGlvbjogMjQwLCBlYXNlOiAnQmFjay5lYXNlT3V0JyB9LFxuICAgICAgXSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZVN0YW1wU2xhbShzdGFtcDogU3RhbXBUeXBlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YW1wQ29udGFpbmVyKSByZXR1cm47XG4gICAgY29uc3QgaXNHcmVlbiA9IHN0YW1wID09PSAnQUZGSVJNRUQnO1xuICAgIGNvbnN0IGlzQW1iZXIgPSBzdGFtcCA9PT0gJ1NVUFBSRVNTRUQnO1xuICAgIGNvbnN0IGNvbG9ySGV4ID0gaXNHcmVlbiA/ICcjMWI1ZTM2JyA6IGlzQW1iZXIgPyAnIzdhNGIxMicgOiAnIzk2MWUxZSc7XG4gICAgY29uc3Qgc3Ryb2tlTnVtID0gaXNHcmVlbiA/IDB4MWI1ZTM2IDogaXNBbWJlciA/IDB4N2E0YjEyIDogMHg5NjFlMWU7XG5cbiAgICB0aGlzLnN0YW1wVGV4dC5zZXRUZXh0KHN0YW1wKS5zZXRDb2xvcihjb2xvckhleCk7XG4gICAgY29uc3QgcGFkWCA9IDI0O1xuICAgIGNvbnN0IHBhZFkgPSAxMjtcbiAgICBjb25zdCBib3hXID0gTWF0aC5tYXgoMTgwLCB0aGlzLnN0YW1wVGV4dC53aWR0aCArIHBhZFggKiAyKTtcbiAgICBjb25zdCBib3hIID0gdGhpcy5zdGFtcFRleHQuaGVpZ2h0ICsgcGFkWSAqIDI7XG5cbiAgICB0aGlzLnN0YW1wQmcuY2xlYXIoKTtcbiAgICB0aGlzLnN0YW1wQmcuZmlsbFN0eWxlKDB4ZjhmMGRmLCAwLjkyKTtcbiAgICB0aGlzLnN0YW1wQmcuZmlsbFJvdW5kZWRSZWN0KC1ib3hXIC8gMiwgLWJveEggLyAyLCBib3hXLCBib3hILCA4KTtcbiAgICB0aGlzLnN0YW1wQmcubGluZVN0eWxlKDUsIHN0cm9rZU51bSwgMC45NSk7XG4gICAgdGhpcy5zdGFtcEJnLnN0cm9rZVJvdW5kZWRSZWN0KC1ib3hXIC8gMiwgLWJveEggLyAyLCBib3hXLCBib3hILCA4KTtcblxuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLnN0YW1wQ29udGFpbmVyKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldEFscGhhKDApLnNldFNjYWxlKDEuODUpLnNldEFuZ2xlKC05KTtcblxuICAgIHRoaXMudHdlZW5zLmNoYWluKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuc3RhbXBDb250YWluZXIsXG4gICAgICB0d2VlbnM6IFtcbiAgICAgICAgeyBhbHBoYTogMSwgc2NhbGU6IDAuOTIsIGR1cmF0aW9uOiAxNDAsIGVhc2U6ICdDdWJpYy5lYXNlSW4nIH0sXG4gICAgICAgIHsgc2NhbGU6IDEuMCwgZHVyYXRpb246IDEyMCwgZWFzZTogJ0JhY2suZWFzZU91dCcgfSxcbiAgICAgICAgeyBhbHBoYTogMSwgZHVyYXRpb246IDE2NTAgfSxcbiAgICAgICAgeyBhbHBoYTogMCwgZHVyYXRpb246IDQyMCwgZWFzZTogJ1NpbmUuZWFzZUluJyB9LFxuICAgICAgXSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CcmFzc0dsaW50cygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NhbGVSb290KSByZXR1cm47XG4gICAgY29uc3QgY3ggPSB0aGlzLnNjYWxlUm9vdC54O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZVJvb3QueSAtIDE2MCAqIHRoaXMuc2NhbGVSb290LnNjYWxlWTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoXG4gICAgICAgICAgY3ggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC01MCwgNTApLFxuICAgICAgICAgIGN5ICsgUGhhc2VyLk1hdGguQmV0d2VlbigtMjUsIDI1KSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMiwgNCksXG4gICAgICAgICAgMHhmN2Q4ODIsXG4gICAgICAgICAgMC44NVxuICAgICAgICApXG4gICAgICAgIC5zZXREZXB0aCgxMCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBwLFxuICAgICAgICB4OiBwLnggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yNCwgMjQpLFxuICAgICAgICB5OiBwLnkgLSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDE4LCA0MiksXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBkdXJhdGlvbjogNTIwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gcC5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW1wYWN0U3BhcmtzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5nYXZlbFJvb3QgfHwgIXRoaXMuZ2F2ZWxSb290LnZpc2libGUpIHJldHVybjtcbiAgICBjb25zdCBjeCA9IHRoaXMuZ2F2ZWxSb290LnggKyAxMDtcbiAgICBjb25zdCBjeSA9IHRoaXMuZ2F2ZWxSb290LnkgKyAxMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC1NYXRoLlBJLCAwKTtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMTgsIDQ0KTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmFkZC5jaXJjbGUoY3gsIGN5LCBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMiwgMy42KSwgMHhmM2NjNzQsIDAuOSkuc2V0RGVwdGgoMTEpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogcCxcbiAgICAgICAgeDogY3ggKyBNYXRoLmNvcyhhbmcpICogZGlzdCxcbiAgICAgICAgeTogY3kgKyBNYXRoLnNpbihhbmcpICogZGlzdCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAzNjAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gcC5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5pZGxlVGltZSArPSBkdDtcblxuICAgIC8vIFNtb290aCBzcHJpbmcgcGh5c2ljcyBmb3IgdGhlIEJyYXNzIEp1c3RpY2UgU2NhbGUgYmVhbVxuICAgIGNvbnN0IHN1YnRsZUlkbGUgPSBNYXRoLnNpbih0aGlzLmlkbGVUaW1lICogMS40KSAqIDAuMDQ7XG4gICAgY29uc3QgZGVzaXJlZCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudGFyZ2V0QmFsYW5jZSArIHN1YnRsZUlkbGUsIC0xLCAxKTtcbiAgICBjb25zdCBzcHJpbmdLID0gMjI7XG4gICAgY29uc3QgZGFtcGluZyA9IDUuNDtcbiAgICBjb25zdCBhY2NlbCA9IChkZXNpcmVkIC0gdGhpcy5jdXJyZW50QmFsYW5jZSkgKiBzcHJpbmdLIC0gdGhpcy5iYWxhbmNlVmVsb2NpdHkgKiBkYW1waW5nO1xuICAgIHRoaXMuYmFsYW5jZVZlbG9jaXR5ICs9IGFjY2VsICogZHQ7XG4gICAgdGhpcy5jdXJyZW50QmFsYW5jZSArPSB0aGlzLmJhbGFuY2VWZWxvY2l0eSAqIGR0O1xuXG4gICAgLy8gUm90YXRlIGJlYW0gYW5kIGtlZXAgcGFucyBoYW5naW5nIHZlcnRpY2FsbHkgZnJvbSB0aGUgcm90YXRlZCBob29rIHRpcHNcbiAgICBjb25zdCBtYXhBbmdsZVJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKDE2KTtcbiAgICBjb25zdCBiZWFtQW5nbGVSYWQgPSB0aGlzLmN1cnJlbnRCYWxhbmNlICogbWF4QW5nbGVSYWQ7XG4gICAgdGhpcy5zY2FsZUJlYW0uc2V0Um90YXRpb24oYmVhbUFuZ2xlUmFkKTtcblxuICAgIGNvbnN0IHBpdm90WSA9IC0yNTI7XG4gICAgY29uc3QgYXJtTGVuID0gMTcyO1xuICAgIGNvbnN0IGNvcyA9IE1hdGguY29zKGJlYW1BbmdsZVJhZCk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4oYmVhbUFuZ2xlUmFkKTtcblxuICAgIGNvbnN0IGxlZnRUaXBYID0gLWFybUxlbiAqIGNvcztcbiAgICBjb25zdCBsZWZ0VGlwWSA9IHBpdm90WSAtIGFybUxlbiAqIHNpbjtcbiAgICBjb25zdCByaWdodFRpcFggPSBhcm1MZW4gKiBjb3M7XG4gICAgY29uc3QgcmlnaHRUaXBZID0gcGl2b3RZICsgYXJtTGVuICogc2luO1xuXG4gICAgdGhpcy5sZWZ0UGFuLnNldFBvc2l0aW9uKGxlZnRUaXBYLCBsZWZ0VGlwWSk7XG4gICAgdGhpcy5yaWdodFBhbi5zZXRQb3NpdGlvbihyaWdodFRpcFgsIHJpZ2h0VGlwWSk7XG4gICAgLy8gU3VidGxlIHBlbmR1bHVtIHN3YXkgb24gdGhlIGhhbmdpbmcgcGFuc1xuICAgIGNvbnN0IHBhblN3YXkgPSAtdGhpcy5iYWxhbmNlVmVsb2NpdHkgKiAwLjA4O1xuICAgIHRoaXMubGVmdFBhbi5zZXRSb3RhdGlvbihwYW5Td2F5KTtcbiAgICB0aGlzLnJpZ2h0UGFuLnNldFJvdGF0aW9uKHBhblN3YXkpO1xuXG4gICAgdGhpcy5sZWZ0UGFuTGFiZWwuc2V0UG9zaXRpb24obGVmdFRpcFgsIGxlZnRUaXBZICsgMjMyKTtcbiAgICB0aGlzLnJpZ2h0UGFuTGFiZWwuc2V0UG9zaXRpb24ocmlnaHRUaXBYLCByaWdodFRpcFkgKyAyMzIpO1xuXG4gICAgLy8gRHJpZnQgYW1iaWVudCBkdXN0IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnNwcml0ZS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0uc3ByaXRlLnkgKz0gbS52eSAqIGR0O1xuICAgICAgbS5zcHJpdGUuYWxwaGEgPSBtLmJhc2VBbHBoYSAqICgwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuaWRsZVRpbWUgKiAxLjYgKyBtLnBoYXNlKSk7XG4gICAgICBpZiAobS5zcHJpdGUueSA8IC0xMCkge1xuICAgICAgICBtLnNwcml0ZS55ID0gaCArIDEwO1xuICAgICAgICBtLnNwcml0ZS54ID0gUGhhc2VyLk1hdGguQmV0d2VlbigxMCwgTWF0aC5tYXgoMjAsIHcgLSAxMCkpO1xuICAgICAgfVxuICAgICAgaWYgKG0uc3ByaXRlLnggPCAtMTApIG0uc3ByaXRlLnggPSB3ICsgMTA7XG4gICAgICBpZiAobS5zcHJpdGUueCA+IHcgKyAxMCkgbS5zcHJpdGUueCA9IC0xMDtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBTUVORE1FTlRfQ0FSRFMgfSBmcm9tICcuLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IGJ1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVDb250cm9sbGVyIH0gZnJvbSAnLi4vZ2FtZS9HYW1lQ29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IEFtZW5kbWVudElkLCBHYW1lU3RhdGVTbmFwc2hvdCwgUnVsaW5nU2lkZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIENvdXJ0cm9vbVVJIHtcbiAgcHJpdmF0ZSBjb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xsZXI6IEdhbWVDb250cm9sbGVyO1xuICBwcml2YXRlIGJvdW5kUmVuZGVyOiAoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIGNvbnRyb2xsZXI6IEdhbWVDb250cm9sbGVyKSB7XG4gICAgdGhpcy5jb250YWluZXIgPSBjb250YWluZXI7XG4gICAgdGhpcy5jb250cm9sbGVyID0gY29udHJvbGxlcjtcbiAgICB0aGlzLmJvdW5kUmVuZGVyID0gKHN0YXRlKSA9PiB0aGlzLnJlbmRlcihzdGF0ZSk7XG4gICAgYnVzLm9uKCdzdGF0ZTpjaGFuZ2VkJywgdGhpcy5ib3VuZFJlbmRlcik7XG4gICAgdGhpcy5yZW5kZXIodGhpcy5jb250cm9sbGVyLmdldFN0YXRlKCkpO1xuICB9XG5cbiAgcHVibGljIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgYnVzLm9mZignc3RhdGU6Y2hhbmdlZCcsIHRoaXMuYm91bmRSZW5kZXIpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZVNjcmVlbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMucmVuZGVyQmVuY2hTdW1tYXJ5KHN0YXRlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnaGVhcmluZycpIHtcbiAgICAgIHRoaXMucmVuZGVySGVhcmluZ01vZGFsKHN0YXRlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNvdXJ0cm9vbURlc2soc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVNjcmVlbigpOiB2b2lkIHtcbiAgICBjb25zdCByZWMgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0TGlmZXRpbWVSZWNvcmQoKTtcbiAgICBjb25zdCBoYXNSZWNvcmQgPSByZWMudGVybXNDb21wbGV0ZWQgPiAwO1xuXG4gICAgdGhpcy5jb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXNjcmVlbiBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxpbWcgY2xhc3M9XCJ0aXRsZS1zZWFsXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc2VhbF9lbWJsZW0ucG5nXCIgYWx0PVwiRmVkZXJhbCBKdWRpY2lhbCBTZWFsXCIgLz5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLWtpY2tlclwiPlVuaXRlZCBTdGF0ZXMgRGlzdHJpY3QgQmVuY2ggJm1pZGRvdDsgQ2l2aWNzIEVkaXRpb248L3A+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkJpbGwgb2YgUmlnaHRzIEJlbmNoPC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICBQcmVzaWRlIG92ZXIgZWlnaHQgY29uc3RpdHV0aW9uYWwgZGlzcHV0ZXMuIEluc3BlY3QgZXZpZGVuY2UsIG1hdGNoIHRoZSBnb3Zlcm5pbmdcbiAgICAgICAgICAgIEFtZW5kbWVudCBhbmQgbGVnYWwgdGVzdCwgYW5kIHdlaWdoIGluZGl2aWR1YWwgbGliZXJ0eSBhZ2FpbnN0IGdvdmVybm1lbnQgaW50ZXJlc3QuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBoYXNSZWNvcmRcbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInRpdGxlLXJlY29yZFwiPkJlc3QgQWZmaXJtYW5jZTogJHtyZWMuYmVzdEFmZmlybWFuY2VQY3R9JSAmbWlkZG90OyBQZWFrIFJlcHV0YXRpb246ICR7cmVjLmJlc3RSZXB1dGF0aW9ufS8xMDA8L2Rpdj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tc3RhcnQtdGVybVwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5TdGFydCBCZW5jaDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCB0aXRsZUVsID0gdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJy50aXRsZS1zY3JlZW4nKTtcbiAgICBjb25zdCB0cmlnZ2VyU3RhcnQgPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5jb250cm9sbGVyLmdldFN0YXRlKCkuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5zdGFydE5ld1Rlcm0oKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHRpdGxlRWw/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdHJpZ2dlclN0YXJ0KTtcblxuICAgIGNvbnN0IG9uS2V5ID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25LZXkpO1xuICAgICAgICB0cmlnZ2VyU3RhcnQoKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25LZXkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWRCYXIoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICBjb25zdCBsb3dSZXAgPSBzdGF0ZS5yZXB1dGF0aW9uIDw9IDQwO1xuICAgIGNvbnN0IG11dGVMYWJlbCA9IHN0YXRlLm11dGVkID8gJ1NvdW5kOiBPZmYnIDogJ1NvdW5kOiBPbic7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxzcGFuPkRvY2tldDwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmc+Q2FzZSAke3N0YXRlLmNhc2VJbmRleCArIDF9IC8gJHtzdGF0ZS50b3RhbENhc2VzfTwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBpbnRlcmFjdGl2ZVwiIHRpdGxlPVwiSnVkaWNpYWwgUmVwdXRhdGlvblwiPlxuICAgICAgICAgICAgPHNwYW4+UmVwdXRhdGlvbjwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXAtdHJhY2tcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlcC1maWxsICR7bG93UmVwID8gJ2xvdycgOiAnJ31cIiBzdHlsZT1cIndpZHRoOiAke3N0YXRlLnJlcHV0YXRpb259JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3Ryb25nPiR7c3RhdGUucmVwdXRhdGlvbn08L3N0cm9uZz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxzcGFuPkFmZmlybWVkPC9zcGFuPlxuICAgICAgICAgICAgPHN0cm9uZz4ke3N0YXRlLmFmZmlybWVkQ291bnR9PC9zdHJvbmc+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tbXV0ZS10b2dnbGVcIiBjbGFzcz1cImh1ZC1pY29uLWJ0biBpbnRlcmFjdGl2ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgQXVkaW9cIj5cbiAgICAgICAgICAgICR7bXV0ZUxhYmVsfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvdXJ0cm9vbURlc2soc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgY3VycmVudENhc2UgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBiYWxhbmNlTGFiZWwgPVxuICAgICAgc3RhdGUuc2NhbGVCYWxhbmNlIDwgLTAuMTVcbiAgICAgICAgPyAnVGlsdGluZzogSW5kaXZpZHVhbCBMaWJlcnR5J1xuICAgICAgICA6IHN0YXRlLnNjYWxlQmFsYW5jZSA+IDAuMTVcbiAgICAgICAgICA/ICdUaWx0aW5nOiBHb3Zlcm5tZW50IEludGVyZXN0J1xuICAgICAgICAgIDogJ1NjYWxlcyBCYWxhbmNlZCc7XG5cbiAgICBjb25zdCBpbnNwZWN0ZWRDb3VudCA9IHN0YXRlLmluc3BlY3RlZEV2aWRlbmNlSWRzLmxlbmd0aDtcbiAgICBjb25zdCB0b3RhbEV2aWRlbmNlID0gY3VycmVudENhc2UuZXZpZGVuY2UubGVuZ3RoO1xuXG4gICAgbGV0IGJvZHlIdG1sID0gJyc7XG4gICAgbGV0IGZvb3Rlckh0bWwgPSAnJztcblxuICAgIGlmIChzdGF0ZS5zdGVwID09PSAnZXZpZGVuY2UnKSB7XG4gICAgICBjb25zdCBldmlkZW5jZUNhcmRzID0gY3VycmVudENhc2UuZXZpZGVuY2VcbiAgICAgICAgLm1hcCgoZXYpID0+IHtcbiAgICAgICAgICBjb25zdCBpc0luc3BlY3RlZCA9IHN0YXRlLmluc3BlY3RlZEV2aWRlbmNlSWRzLmluY2x1ZGVzKGV2LmlkKTtcbiAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJldmlkZW5jZS1jYXJkICR7aXNJbnNwZWN0ZWQgPyAnaW5zcGVjdGVkJyA6ICcnfVwiIGRhdGEtZXZpZGVuY2U9XCIke2V2LmlkfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXZpZGVuY2UtY2FyZC1oZWFkXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4+JHtldi50aXRsZX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJldmlkZW5jZS1iYWRnZVwiPiR7aXNJbnNwZWN0ZWQgPyAnUmV2aWV3ZWQnIDogZXYudGFnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJldmlkZW5jZS10ZXh0XCI+XG4gICAgICAgICAgICAgICAgJHtpc0luc3BlY3RlZCA/IGV2LmRldGFpbCA6ICdUYXAgdG8gdW5zZWFsIGFuZCBpbnNwZWN0IHRoaXMgZXhoaWJpdC4nfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIGA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgbGV0IGluY2lkZW50SHRtbCA9ICcnO1xuICAgICAgaWYgKGN1cnJlbnRDYXNlLnNwZWNpYWxFdmVudCkge1xuICAgICAgICBjb25zdCBldnQgPSBjdXJyZW50Q2FzZS5zcGVjaWFsRXZlbnQ7XG4gICAgICAgIGlmICghc3RhdGUuc3BlY2lhbEV2ZW50UmVzb2x2ZWQpIHtcbiAgICAgICAgICBjb25zdCBjaG9pY2VCdG5zID0gZXZ0LmNob2ljZXNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChjLCBpZHgpID0+IGBcbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCIke2lkeCA9PT0gMCA/ICdidG4tYnJhc3MnIDogJ2J0bi1jcmltc29uJ31cIiBkYXRhLWV2ZW50LWNob2ljZT1cIiR7Yy5pZH1cIj5cbiAgICAgICAgICAgICAgICAke2MubGFiZWx9XG4gICAgICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKTtcbiAgICAgICAgICBpbmNpZGVudEh0bWwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5jaWRlbnQtYm94XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbmNpZGVudC10aXRsZVwiPkNvdXJ0cm9vbSBJbmNpZGVudCAmbWRhc2g7ICR7ZXZ0LnRpdGxlfTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5jaWRlbnQtZGVzY1wiPiR7ZXZ0LnByb21wdH08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImluY2lkZW50LWFjdGlvbnNcIj4ke2Nob2ljZUJ0bnN9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGluY2lkZW50SHRtbCA9IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbmNpZGVudC1ib3ggcmVzb2x2ZWRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImluY2lkZW50LXRpdGxlXCI+QmVuY2ggT3JkZXIgUmVjb3JkZWQ8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImluY2lkZW50LWRlc2NcIj4ke3N0YXRlLnNwZWNpYWxFdmVudFJlc3VsdFRleHQgPz8gJyd9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGJvZHlIdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FzZS1icmllZi1ib3hcIj5cbiAgICAgICAgICA8c3Ryb25nPiR7Y3VycmVudENhc2UuY2F0ZWdvcnl9Ojwvc3Ryb25nPiAke2N1cnJlbnRDYXNlLnN1bW1hcnl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPlxuICAgICAgICAgIDxzcGFuPkNhc2UgRXZpZGVuY2UgRmlsZXMgKCR7aW5zcGVjdGVkQ291bnR9LyR7dG90YWxFdmlkZW5jZX0gUmV2aWV3ZWQpPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPlRhcCBleGhpYml0cyB0byB3ZWlnaCBmYWN0czwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJldmlkZW5jZS1ncmlkXCI+JHtldmlkZW5jZUNhcmRzfTwvZGl2PlxuICAgICAgICAke2luY2lkZW50SHRtbH1cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGV2ZW50UGVuZGluZyA9IEJvb2xlYW4oY3VycmVudENhc2Uuc3BlY2lhbEV2ZW50ICYmICFzdGF0ZS5zcGVjaWFsRXZlbnRSZXNvbHZlZCk7XG4gICAgICBmb290ZXJIdG1sID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cImZvb3Rlci1zdGF0dXNcIj5cbiAgICAgICAgICAke2V2ZW50UGVuZGluZyA/ICdBZGRyZXNzIHRoZSBjb3VydHJvb20gaW5jaWRlbnQgYmVmb3JlIHNlbGVjdGluZyBhbiBBbWVuZG1lbnQuJyA6ICdJbnNwZWN0IGV4aGliaXRzLCB0aGVuIHNlbGVjdCB0aGUgZ292ZXJuaW5nIEFtZW5kbWVudC4nfVxuICAgICAgICA8L3NwYW4+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLXRvLWFtZW5kbWVudFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiAke2V2ZW50UGVuZGluZyA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgU2VsZWN0IEFtZW5kbWVudCAmcmFycjtcbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc3RlcCA9PT0gJ2FtZW5kbWVudCcpIHtcbiAgICAgIGNvbnN0IGNhcmRzID0gQU1FTkRNRU5UX0NBUkRTLm1hcCgoYW0pID0+IHtcbiAgICAgICAgY29uc3Qgc2VsZWN0ZWQgPSBzdGF0ZS5zZWxlY3RlZEFtZW5kbWVudCA9PT0gYW0uaWQ7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhbWVuZG1lbnQtY2FyZCAke3NlbGVjdGVkID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtYW1lbmRtZW50PVwiJHthbS5pZH1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbWVuZG1lbnQtbnVtXCI+JHthbS5udW1lcmFsfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFtZW5kbWVudC1uYW1lXCI+JHthbS5sYWJlbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbWVuZG1lbnQtc3VtbWFyeVwiPiR7YW0uc3VtbWFyeX08L2Rpdj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pLmpvaW4oJycpO1xuXG4gICAgICBib2R5SHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNhc2UtYnJpZWYtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5Jc3N1ZSBCZWZvcmUgdGhlIEJlbmNoOjwvc3Ryb25nPiAke2N1cnJlbnRDYXNlLnN1bW1hcnl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPlxuICAgICAgICAgIDxzcGFuPkJpbGwgb2YgUmlnaHRzIFBhcmNobWVudCBEZWNrPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPlNlbGVjdCB0aGUgZ292ZXJuaW5nIEFtZW5kbWVudDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhbWVuZG1lbnQtZ3JpZFwiPiR7Y2FyZHN9PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBmb290ZXJIdG1sID0gYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1iYWNrLWV2aWRlbmNlXCIgY2xhc3M9XCJidG4tYnJhc3NcIj4mbGFycjsgRXZpZGVuY2U8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tdG8tcnVsaW5nXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiICR7c3RhdGUuc2VsZWN0ZWRBbWVuZG1lbnQgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgIEFwcGx5IExlZ2FsIFRlc3QgJnJhcnI7XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnN0ZXAgPT09ICdydWxpbmcnKSB7XG4gICAgICBjb25zdCB0ZXN0c0h0bWwgPSBjdXJyZW50Q2FzZS5sZWdhbFRlc3RzXG4gICAgICAgIC5tYXAoKHQpID0+IHtcbiAgICAgICAgICBjb25zdCBzZWxlY3RlZCA9IHN0YXRlLnNlbGVjdGVkVGVzdElkID09PSB0LmlkO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImNob2ljZS1idG4gJHtzZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXRlc3Q9XCIke3QuaWR9XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWJ0bi10aXRsZVwiPiR7dC5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYnRuLXN1YlwiPiR7dC5kZXNjcmlwdGlvbn08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICBgO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIGNvbnN0IGNhblJ1bGUgPSBCb29sZWFuKHN0YXRlLnNlbGVjdGVkQW1lbmRtZW50ICYmIHN0YXRlLnNlbGVjdGVkVGVzdElkICYmIHN0YXRlLnNlbGVjdGVkUnVsaW5nKTtcblxuICAgICAgYm9keUh0bWwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCI+XG4gICAgICAgICAgPHNwYW4+U3RlcCAzQSAmbWlkZG90OyBHb3Zlcm5pbmcgTGVnYWwgVGVzdDwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5TZWxlY3RlZDogJHtzdGF0ZS5zZWxlY3RlZEFtZW5kbWVudCA/PyAnJ30gQW1lbmRtZW50PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1saXN0XCI+JHt0ZXN0c0h0bWx9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCI+XG4gICAgICAgICAgPHNwYW4+U3RlcCAzQiAmbWlkZG90OyBDb25zdGl0dXRpb25hbCBCYWxhbmNlIFJ1bGluZzwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5XZWlnaCBMaWJlcnR5IHZzLiBHb3Zlcm5tZW50IEludGVyZXN0PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJ1bGluZy1wYWlyXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJjaG9pY2UtYnRuICR7c3RhdGUuc2VsZWN0ZWRSdWxpbmcgPT09ICdsaWJlcnR5JyA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXJ1bGluZz1cImxpYmVydHlcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWJ0bi10aXRsZVwiPiR7Y3VycmVudENhc2UubGliZXJ0eVJ1bGluZ0xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWJ0bi1zdWJcIj4ke2N1cnJlbnRDYXNlLmxpYmVydHlSdWxpbmdTdWJ9PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiY2hvaWNlLWJ0biAke3N0YXRlLnNlbGVjdGVkUnVsaW5nID09PSAnZ292ZXJubWVudCcgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1ydWxpbmc9XCJnb3Zlcm5tZW50XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1idG4tdGl0bGVcIj4ke2N1cnJlbnRDYXNlLmdvdmVybm1lbnRSdWxpbmdMYWJlbH08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1idG4tc3ViXCI+JHtjdXJyZW50Q2FzZS5nb3Zlcm5tZW50UnVsaW5nU3VifTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBmb290ZXJIdG1sID0gYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1iYWNrLWFtZW5kbWVudFwiIGNsYXNzPVwiYnRuLWJyYXNzXCI+JmxhcnI7IEFtZW5kbWVudDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1zdWJtaXQtcnVsaW5nXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiICR7Y2FuUnVsZSA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgU3RyaWtlIEdhdmVsICZhbXA7IFJ1bGVcbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc3RlcCA9PT0gJ2ZlZWRiYWNrJyAmJiBzdGF0ZS5sYXN0T3V0Y29tZSkge1xuICAgICAgY29uc3Qgb3V0ID0gc3RhdGUubGFzdE91dGNvbWU7XG4gICAgICBjb25zdCByZXBTaWduID0gb3V0LnJlcHV0YXRpb25EZWx0YSA+PSAwID8gYCske291dC5yZXB1dGF0aW9uRGVsdGF9YCA6IGAke291dC5yZXB1dGF0aW9uRGVsdGF9YDtcbiAgICAgIGJvZHlIdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYmFubmVyICR7b3V0LmFmZmlybWVkID8gJycgOiAnb3ZlcnR1cm5lZCd9XCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTogJ1ZhcmVsYVJvdW5kJywgc2Fucy1zZXJpZjsgZm9udC1zaXplOiAxM3B4OyB0ZXh0LXRyYW5zZm9ybTogdXBwZXJjYXNlOyBsZXR0ZXItc3BhY2luZzogMC4wNmVtO1wiPlxuICAgICAgICAgICAgICBDaXJjdWl0IENvdXJ0IG9mIEFwcGVhbHMgRGVjaXNpb25cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZTogMTdweDsgZm9udC13ZWlnaHQ6IDcwMDsgbWFyZ2luLXRvcDogMnB4O1wiPlxuICAgICAgICAgICAgICAke291dC5hZmZpcm1lZCA/ICdZb3VyIGNvbnN0aXR1dGlvbmFsIHJ1bGluZyBzdGFuZHMhJyA6ICdZb3VyIHJ1bGluZyB3YXMgcmV2ZXJzZWQgb24gYXBwZWFsLid9XG4gICAgICAgICAgICAgICgke3JlcFNpZ259IFJlcHV0YXRpb24pXG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtYmFkZ2UgJHtvdXQuYWZmaXJtZWQgPyAnYWZmaXJtZWQnIDogJ292ZXJ0dXJuZWQnfVwiPlxuICAgICAgICAgICAgJHtvdXQuYWZmaXJtZWQgPyAnQUZGSVJNRUQnIDogJ09WRVJUVVJORUQnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJyZWFrZG93blwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2Rvd24taXRlbSAke291dC5hbWVuZG1lbnRDb3JyZWN0ID8gJ29rJyA6ICdtaXNzJ31cIj5cbiAgICAgICAgICAgIDxzdHJvbmc+QW1lbmRtZW50PC9zdHJvbmc+XG4gICAgICAgICAgICAke291dC5hbWVuZG1lbnRDb3JyZWN0ID8gJ01hdGNoZWQ6ICcgOiAnQ29ycmVjdDogJ30ke2N1cnJlbnRDYXNlLmNvcnJlY3RBbWVuZG1lbnR9IEFtZW5kbWVudFxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2Rvd24taXRlbSAke291dC50ZXN0Q29ycmVjdCA/ICdvaycgOiAnbWlzcyd9XCI+XG4gICAgICAgICAgICA8c3Ryb25nPkxlZ2FsIFRlc3Q8L3N0cm9uZz5cbiAgICAgICAgICAgICR7b3V0LnRlc3RDb3JyZWN0ID8gJ0FwcGxpZWQgUHJvcGVybHknIDogJ01pc2FwcGxpZWQgVGVzdCd9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyZWFrZG93bi1pdGVtICR7b3V0LnJ1bGluZ0NvcnJlY3QgPyAnb2snIDogJ21pc3MnfVwiPlxuICAgICAgICAgICAgPHN0cm9uZz5CYWxhbmNlIFJ1bGluZzwvc3Ryb25nPlxuICAgICAgICAgICAgJHtvdXQucnVsaW5nQ29ycmVjdCA/ICdDb25zdGl0dXRpb25hbGx5IFNvdW5kJyA6ICdSZXZlcnNlZCBvbiBCYWxhbmNlJ31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLWJyaWVmLWJveFwiPlxuICAgICAgICAgIDxzdHJvbmc+QXBwZWxsYXRlIE9waW5pb246PC9zdHJvbmc+ICR7b3V0LmV4cGxhbmF0aW9ufVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGlzTGFzdCA9IHN0YXRlLmNhc2VJbmRleCArIDEgPj0gc3RhdGUudG90YWxDYXNlcztcbiAgICAgIGZvb3Rlckh0bWwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiZm9vdGVyLXN0YXR1c1wiPlxuICAgICAgICAgICR7c3RhdGUucmVwdXRhdGlvbiA8PSAzOCB8fCBzdGF0ZS5jb25zZWN1dGl2ZVJldmVyc2FscyA+PSAyID8gJ1dhcm5pbmc6IEFwcGVsbGF0ZSBQYW5lbCBKdWRpY2lhbCBSZXZpZXcgcGVuZGluZyEnIDogJ0RvY2tldCBvcGluaW9uIHJlY29yZGVkLid9XG4gICAgICAgIDwvc3Bhbj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tbmV4dC1jYXNlXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPlxuICAgICAgICAgICR7aXNMYXN0ID8gJ1ZpZXcgQmVuY2ggU3VtbWFyeSAmcmFycjsnIDogJ05leHQgQ2FzZSAmcmFycjsnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgY29uc3QgdGFiQ2xhc3MgPSAodDogJ2V2aWRlbmNlJyB8ICdhbWVuZG1lbnQnIHwgJ3J1bGluZycpID0+IHtcbiAgICAgIGlmIChzdGF0ZS5zdGVwID09PSB0KSByZXR1cm4gJ3N0ZXAtdGFiIGFjdGl2ZSc7XG4gICAgICBpZiAodCA9PT0gJ2V2aWRlbmNlJyAmJiBzdGF0ZS5zdGVwICE9PSAnZXZpZGVuY2UnKSByZXR1cm4gJ3N0ZXAtdGFiIGRvbmUnO1xuICAgICAgaWYgKHQgPT09ICdhbWVuZG1lbnQnICYmIChzdGF0ZS5zdGVwID09PSAncnVsaW5nJyB8fCBzdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSkgcmV0dXJuICdzdGVwLXRhYiBkb25lJztcbiAgICAgIGlmICh0ID09PSAncnVsaW5nJyAmJiBzdGF0ZS5zdGVwID09PSAnZmVlZGJhY2snKSByZXR1cm4gJ3N0ZXAtdGFiIGRvbmUnO1xuICAgICAgcmV0dXJuICdzdGVwLXRhYic7XG4gICAgfTtcblxuICAgIHRoaXMuY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgICR7dGhpcy5yZW5kZXJIdWRCYXIoc3RhdGUpfVxuICAgICAgPG1haW4gY2xhc3M9XCJiZW5jaC13b3Jrc3BhY2VcIj5cbiAgICAgICAgPGFzaWRlIGNsYXNzPVwic2NhbGUtc3RhZ2UtY29sXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNjYWxlLXJlYWRvdXRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY2FsZS1yZWFkb3V0LXRpdGxlXCI+QnJhc3MgSnVzdGljZSBTY2FsZTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjYWxlLXJlYWRvdXQtYmFsYW5jZVwiPiR7YmFsYW5jZUxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjYWxlLXJlYWRvdXQtaGludFwiPkxpYmVydHkgJmxhcnI7ICZidWxsOyAmcmFycjsgU3RhdGU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9hc2lkZT5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJkb2NrZXQtcGFuZWwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZG9ja2V0LWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvY2tldC1jYXNlLW51bVwiPiR7Y3VycmVudENhc2UuZG9ja2V0TnVtYmVyfTwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJkb2NrZXQtdGl0bGVcIj4ke2N1cnJlbnRDYXNlLnRpdGxlfTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXRhYnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCIke3RhYkNsYXNzKCdldmlkZW5jZScpfVwiIGRhdGEtc3RlcC10YWI9XCJldmlkZW5jZVwiPjEuIEV2aWRlbmNlPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiJHt0YWJDbGFzcygnYW1lbmRtZW50Jyl9XCIgZGF0YS1zdGVwLXRhYj1cImFtZW5kbWVudFwiPjIuIEFtZW5kbWVudDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIiR7dGFiQ2xhc3MoJ3J1bGluZycpfVwiIGRhdGEtc3RlcC10YWI9XCJydWxpbmdcIj4zLiBSdWxpbmc8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkb2NrZXQtYm9keVwiPiR7Ym9keUh0bWx9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRvY2tldC1mb290ZXJcIj4ke2Zvb3Rlckh0bWx9PC9kaXY+XG4gICAgICAgIDwvc2VjdGlvbj5cbiAgICAgIDwvbWFpbj5cbiAgICBgO1xuXG4gICAgdGhpcy5iaW5kRGVza0xpc3RlbmVycyhzdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmREZXNrTGlzdGVuZXJzKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZS10b2dnbGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuXG4gICAgaWYgKHN0YXRlLnN0ZXAgIT09ICdmZWVkYmFjaycpIHtcbiAgICAgIGNvbnN0IGN1cnJlbnRDYXNlID0gdGhpcy5jb250cm9sbGVyLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgICBjb25zdCBldmVudFBlbmRpbmcgPSBCb29sZWFuKGN1cnJlbnRDYXNlLnNwZWNpYWxFdmVudCAmJiAhc3RhdGUuc3BlY2lhbEV2ZW50UmVzb2x2ZWQpO1xuXG4gICAgICB0aGlzLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RlcC10YWJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjb25zdCB0YXJnZXQgPSBidG4uZGF0YXNldC5zdGVwVGFiIGFzICdldmlkZW5jZScgfCAnYW1lbmRtZW50JyB8ICdydWxpbmcnO1xuICAgICAgICAgIGlmICh0YXJnZXQgPT09ICdldmlkZW5jZScpIHRoaXMuY29udHJvbGxlci5zZXRTdGVwKCdldmlkZW5jZScpO1xuICAgICAgICAgIGVsc2UgaWYgKHRhcmdldCA9PT0gJ2FtZW5kbWVudCcgJiYgIWV2ZW50UGVuZGluZykgdGhpcy5jb250cm9sbGVyLnNldFN0ZXAoJ2FtZW5kbWVudCcpO1xuICAgICAgICAgIGVsc2UgaWYgKHRhcmdldCA9PT0gJ3J1bGluZycgJiYgIWV2ZW50UGVuZGluZyAmJiBzdGF0ZS5zZWxlY3RlZEFtZW5kbWVudCkge1xuICAgICAgICAgICAgdGhpcy5jb250cm9sbGVyLnNldFN0ZXAoJ3J1bGluZycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZXZpZGVuY2VdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChidG4uZGF0YXNldC5ldmlkZW5jZSkgdGhpcy5jb250cm9sbGVyLmluc3BlY3RFdmlkZW5jZShidG4uZGF0YXNldC5ldmlkZW5jZSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1ldmVudC1jaG9pY2VdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChidG4uZGF0YXNldC5ldmVudENob2ljZSkgdGhpcy5jb250cm9sbGVyLnJlc29sdmVTcGVjaWFsRXZlbnQoYnRuLmRhdGFzZXQuZXZlbnRDaG9pY2UpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtYW1lbmRtZW50XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoYnRuLmRhdGFzZXQuYW1lbmRtZW50KSB7XG4gICAgICAgICAgdGhpcy5jb250cm9sbGVyLnNlbGVjdEFtZW5kbWVudChidG4uZGF0YXNldC5hbWVuZG1lbnQgYXMgQW1lbmRtZW50SWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS10ZXN0XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoYnRuLmRhdGFzZXQudGVzdCkgdGhpcy5jb250cm9sbGVyLnNlbGVjdExlZ2FsVGVzdChidG4uZGF0YXNldC50ZXN0KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXJ1bGluZ10nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGJ0bi5kYXRhc2V0LnJ1bGluZykgdGhpcy5jb250cm9sbGVyLnNlbGVjdFJ1bGluZyhidG4uZGF0YXNldC5ydWxpbmcgYXMgUnVsaW5nU2lkZSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tdG8tYW1lbmRtZW50Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnNldFN0ZXAoJ2FtZW5kbWVudCcpO1xuICAgIH0pO1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tYmFjay1ldmlkZW5jZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zZXRTdGVwKCdldmlkZW5jZScpO1xuICAgIH0pO1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tdG8tcnVsaW5nJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnNldFN0ZXAoJ3J1bGluZycpO1xuICAgIH0pO1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tYmFjay1hbWVuZG1lbnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0U3RlcCgnYW1lbmRtZW50Jyk7XG4gICAgfSk7XG4gICAgdGhpcy5jb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi1zdWJtaXQtcnVsaW5nJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnN1Ym1pdFJ1bGluZygpO1xuICAgIH0pO1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1jYXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLm5leHRDYXNlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckhlYXJpbmdNb2RhbChzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBxID0gdGhpcy5jb250cm9sbGVyLmdldEN1cnJlbnRIZWFyaW5nUXVlc3Rpb24oKTtcbiAgICBpZiAoIXEpIHJldHVybjtcblxuICAgIGNvbnN0IG9wdGlvbnNIdG1sID0gcS5vcHRpb25zXG4gICAgICAubWFwKFxuICAgICAgICAob3B0KSA9PiBgXG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtaGVhcmluZy1vcHQ9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1idG4tdGl0bGVcIj4ke29wdC5sYWJlbH08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPmBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgICR7dGhpcy5yZW5kZXJIdWRCYXIoc3RhdGUpfVxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIGhlYXJpbmdcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5jaWRlbnQtdGl0bGVcIj5NYW5kYXRvcnkgSnVkaWNpYWwgUmV2aWV3IEhlYXJpbmc8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJkb2NrZXQtdGl0bGVcIj5BcHBlbGxhdGUgUGFuZWwgU3VtbW9ucyAoJHtzdGF0ZS5oZWFyaW5nSW5kZXggKyAxfSAvICR7c3RhdGUuaGVhcmluZ1RvdGFsfSk8L2gyPlxuICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOiAwOyBmb250LXNpemU6IDE0LjVweDsgY29sb3I6IHZhcigtLWluay1tdXRlZCk7XCI+XG4gICAgICAgICAgICBSZXBlYXRlZCByZXZlcnNhbHMgaGF2ZSB0cmlnZ2VyZWQgYSByZXZpZXcgb2YgeW91ciBzZWF0LiBBbnN3ZXIgYXQgbGVhc3QgMiBvZiAzIGNvbnN0aXR1dGlvbmFsIHByaW5jaXBsZXMgYWNjdXJhdGVseSB0byByZXRhaW4geW91ciBiZW5jaC5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHN0YXRlLmhlYXJpbmdGZWVkYmFja1xuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiY2FzZS1icmllZi1ib3hcIj4ke3N0YXRlLmhlYXJpbmdGZWVkYmFja308L2Rpdj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhc2UtYnJpZWYtYm94XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlBhbmVsIFF1ZXN0aW9uOjwvc3Ryb25nPiAke3EucHJvbXB0fVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiPiR7b3B0aW9uc0h0bWx9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZS10b2dnbGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1oZWFyaW5nLW9wdF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGJ0bi5kYXRhc2V0LmhlYXJpbmdPcHQpIHRoaXMuY29udHJvbGxlci5hbnN3ZXJIZWFyaW5nKGJ0bi5kYXRhc2V0LmhlYXJpbmdPcHQpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJlbmNoU3VtbWFyeShzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBoZWFyZCA9IHN0YXRlLmFmZmlybWVkQ291bnQgKyBzdGF0ZS5vdmVydHVybmVkQ291bnQ7XG4gICAgY29uc3QgYWZmaXJtUGN0ID0gaGVhcmQgPiAwID8gTWF0aC5yb3VuZCgoc3RhdGUuYWZmaXJtZWRDb3VudCAvIGhlYXJkKSAqIDEwMCkgOiAwO1xuICAgIGNvbnN0IHJlYyA9IHRoaXMuY29udHJvbGxlci5nZXRMaWZldGltZVJlY29yZCgpO1xuXG4gICAgdGhpcy5jb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgc3R5bGU9XCJ0ZXh0LWFsaWduOiBjZW50ZXI7IGFsaWduLWl0ZW1zOiBjZW50ZXI7XCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cInRpdGxlLXNlYWxcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9zZWFsX2VtYmxlbS5wbmdcIiBhbHQ9XCJKdWRpY2lhbCBTZWFsXCIgLz5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLWtpY2tlclwiPiR7c3RhdGUucmVtb3ZlZEZyb21CZW5jaCA/ICdBcHBlbGxhdGUgUGFuZWwgUmVtb3ZhbCcgOiAnVGVybSBDb25jbHVkZWQnfTwvcD5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCIgc3R5bGU9XCJmb250LXNpemU6IDMwcHg7XCI+JHtzdGF0ZS5wbGF5ZXIucmFua308L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCIgc3R5bGU9XCJ3aWR0aDogMTAwJTtcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZhbFwiPiR7aGVhcmR9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYmxcIj5DYXNlcyBIZWFyZDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIj4ke2FmZmlybVBjdH0lPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYmxcIj5BZmZpcm1hbmNlIFJhdGU8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmFsXCI+JHtzdGF0ZS5yZXB1dGF0aW9ufS8xMDA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPlJlcHV0YXRpb248L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLWJyaWVmLWJveFwiIHN0eWxlPVwid2lkdGg6IDEwMCU7IHRleHQtYWxpZ246IGxlZnQ7XCI+XG4gICAgICAgICAgICA8c3Ryb25nPkRvY2tldCBSZWNvcmQ6PC9zdHJvbmc+ICR7c3RhdGUuYWZmaXJtZWRDb3VudH0gQWZmaXJtZWQsICR7c3RhdGUub3ZlcnR1cm5lZENvdW50fSBPdmVydHVybmVkLFxuICAgICAgICAgICAgJHtzdGF0ZS5zcGVjaWFsQWN0aW9uc1Byb3Blcn0gU3BlY2lhbCBCZW5jaCBPcmRlcnMgdXBoZWxkLlxuICAgICAgICAgICAgTGlmZXRpbWUgQmVzdDogJHtyZWMuYmVzdEFmZmlybWFuY2VQY3R9JSBBZmZpcm1hbmNlICZtaWRkb3Q7ICR7cmVjLmJlc3RSZXB1dGF0aW9ufS8xMDAgUmVwdXRhdGlvbi5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1yZXN0YXJ0LXRlcm1cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+UHJlc2lkZSBOZXcgVGVybTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3RhcnQtdGVybScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zdGFydE5ld1Rlcm0oKTtcbiAgICB9KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFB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QUFpQjtBQUNuQixtQkFBVyxJQUFJLE9BQU87QUFBQSxNQUN4QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLE1BQU07QUFDakIsYUFBSyxNQUFNLE1BQU0sWUFBWTtBQUFBLE1BQy9CO0FBQUEsTUFDQSxTQUFTO0FBQ1AsbUJBQVcsT0FBTztBQUNsQixhQUFLLE1BQU0sT0FBTyxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBLGNBQWMsTUFBTSxXQUFXLGFBQWE7QUFBQSxNQUM1QyxpQkFBaUIsQ0FBQyxPQUFPLFdBQVcsZ0JBQWdCLEVBQUU7QUFBQSxNQUN0RCxxQkFBcUIsQ0FBQyxhQUFhLFdBQVcsb0JBQW9CLFFBQVE7QUFBQSxNQUMxRSxpQkFBaUIsQ0FBQyxPQUFPLFdBQVcsZ0JBQWdCLEVBQUU7QUFBQSxNQUN0RCxpQkFBaUIsQ0FBQyxXQUFXLFdBQVcsZ0JBQWdCLE1BQU07QUFBQSxNQUM5RCxjQUFjLENBQUMsU0FBUyxXQUFXLGFBQWEsSUFBSTtBQUFBLE1BQ3BELGNBQWMsTUFBTSxXQUFXLGFBQWE7QUFBQSxNQUM1QyxVQUFVLE1BQU0sV0FBVyxTQUFTO0FBQUEsTUFDcEMsZUFBZSxDQUFDLFVBQVUsV0FBVyxjQUFjLEtBQUs7QUFBQSxNQUN4RCxZQUFZLE1BQU0sV0FBVyxXQUFXO0FBQUEsSUFDMUM7QUFHQSxVQUFNLGlCQUFpQixNQUFNO0FBQzNCLFlBQU0sa0JBQWtCO0FBQ3hCLGFBQU8sb0JBQW9CLGVBQWUsY0FBYztBQUN4RCxhQUFPLG9CQUFvQixXQUFXLGNBQWM7QUFBQSxJQUN0RDtBQUNBLFdBQU8saUJBQWlCLGVBQWUsZ0JBQWdCLEVBQUUsU0FBUyxLQUFLLENBQUM7QUFDeEUsV0FBTyxpQkFBaUIsV0FBVyxnQkFBZ0IsRUFBRSxTQUFTLEtBQUssQ0FBQztBQUFBLEVBQ3RFO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K

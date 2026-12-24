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
    bgm: "assets/audio/bgm_civic_tension.mp3",
    stamp: "assets/audio/sfx_stamp.wav",
    sunset: "assets/audio/sfx_sunset.wav",
    veto: "assets/audio/sfx_veto.wav",
    wire: "assets/audio/sfx_wire.wav",
    gavel: "assets/audio/sfx_gavel.wav",
    warning: "assets/audio/sfx_warning.wav",
    click: "assets/audio/sfx_click.wav",
    victory: "assets/audio/sfx_victory.wav",
    collapse: "assets/audio/sfx_collapse.wav"
  };
  var FulcrumAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    loadingPromise = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "fulcrum_liberty_mute",
        defaultSfxMinGapMs: 50
      });
    }
    async preload() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      return this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loaded) {
        void this.preload().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.72) {
      this.manager.unlock();
      if (!this.loaded) return;
      this.manager.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      const next = !this.manager.isMuted();
      this.manager.setMuted(next);
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/canvasRenderer.ts
  var MAP_NODES = [
    { x: 0.24, y: 0.32, label: "NORTH SPAN" },
    { x: 0.44, y: 0.66, label: "SOUTH DOCK" },
    { x: 0.6, y: 0.44, label: "HARBOR GRID" },
    { x: 0.76, y: 0.28, label: "EAST BASIN" },
    { x: 0.51, y: 0.26, label: "CIVIC CORE" }
  ];
  var CanvasRenderer = class {
    bgCanvas;
    bgCtx;
    fulcrumCanvas;
    fulcrumCtx;
    bgImage;
    bgReady = false;
    width = 1280;
    height = 720;
    time = 0;
    // Spring physics for fulcrum needle (-1 = full liberty tilt, +1 = full security tilt)
    needleAngle = 0;
    needleVel = 0;
    shockwaves = [];
    constructor(bgCanvas, fulcrumCanvas) {
      this.bgCanvas = bgCanvas;
      const bgCtx = bgCanvas.getContext("2d");
      if (!bgCtx) throw new Error("Could not acquire 2D context for bg-canvas");
      this.bgCtx = bgCtx;
      this.fulcrumCanvas = fulcrumCanvas;
      const fCtx = fulcrumCanvas.getContext("2d");
      if (!fCtx) throw new Error("Could not acquire 2D context for fulcrum-canvas");
      this.fulcrumCtx = fCtx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/bg_command_desk.png";
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.bgCanvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.bgCanvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fRect = this.fulcrumCanvas.getBoundingClientRect();
      const fw = Math.max(200, Math.round(fRect.width || 220));
      const fh = Math.max(50, Math.round(fRect.height || 60));
      this.fulcrumCanvas.width = Math.floor(fw * dpr);
      this.fulcrumCanvas.height = Math.floor(fh * dpr);
      this.fulcrumCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    triggerStampEffect(decision) {
      const color = decision === "sunset" ? "rgba(245, 158, 11, 0.85)" : decision === "veto" ? "rgba(239, 68, 68, 0.85)" : "rgba(56, 189, 248, 0.85)";
      this.shockwaves.push({
        x: this.width * 0.5,
        y: this.height * 0.56,
        radius: 28,
        maxRadius: Math.min(this.width, this.height) * 0.55,
        alpha: 0.72,
        color
      });
    }
    render(dt, state) {
      this.time += dt;
      this.renderBackground(dt, state);
      this.renderFulcrum(dt, state);
    }
    renderBackground(dt, state) {
      const ctx = this.bgCtx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#090e1a";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady && this.bgImage.naturalWidth > 0) {
        const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        if (viewAspect > imgAspect) {
          drawW = w * 1.04;
          drawH = drawW / imgAspect;
        } else {
          drawH = h * 1.04;
          drawW = drawH * imgAspect;
        }
        const driftX = Math.sin(this.time * 0.14) * 8;
        const driftY = Math.cos(this.time * 0.11) * 6;
        const dx = (w - drawW) * 0.5 + driftX;
        const dy = (h - drawH) * 0.5 + driftY;
        ctx.save();
        ctx.globalAlpha = 0.44;
        ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
        ctx.restore();
      }
      const baseGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        Math.min(w, h) * 0.18,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      baseGrad.addColorStop(0, "rgba(15, 23, 42, 0.25)");
      baseGrad.addColorStop(1, "rgba(9, 14, 26, 0.82)");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);
      const sweepY = this.time * 42 % (h + 120) - 60;
      const sweepGrad = ctx.createLinearGradient(0, sweepY - 36, 0, sweepY + 36);
      sweepGrad.addColorStop(0, "rgba(212, 175, 55, 0)");
      sweepGrad.addColorStop(0.5, "rgba(212, 175, 55, 0.08)");
      sweepGrad.addColorStop(1, "rgba(212, 175, 55, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, sweepY - 36, w, 72);
      const stabilizedRatio = Math.max(0, Math.min(1, state.response / 75));
      for (let i = 0; i < MAP_NODES.length; i++) {
        const node = MAP_NODES[i];
        const nx = node.x * w;
        const ny = node.y * h;
        const isStable = i / MAP_NODES.length < stabilizedRatio;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.6 + i * 1.4);
        const nodeColor = isStable ? "52, 211, 153" : state.response < 30 ? "239, 68, 68" : "245, 158, 11";
        ctx.beginPath();
        ctx.arc(nx, ny, 6 + pulse * 10, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${nodeColor}, ${0.32 * (1 - pulse * 0.5)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${nodeColor}, 0.85)`;
        ctx.fill();
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += dt * 440;
        sw.alpha = Math.max(0, sw.alpha - dt * 1.35);
        if (sw.alpha <= 0.01 || sw.radius >= sw.maxRadius) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
      if (state.screen === "playing" && state.liberties <= 40) {
        const severity = Math.min(1, (42 - state.liberties) / 42);
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 4.2);
        const edgeAlpha = (0.28 + severity * 0.34) * pulse;
        const vig = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          Math.min(w, h) * 0.32,
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.68
        );
        vig.addColorStop(0, "rgba(185, 28, 28, 0)");
        vig.addColorStop(0.7, `rgba(185, 28, 28, ${edgeAlpha * 0.45})`);
        vig.addColorStop(1, `rgba(220, 38, 38, ${edgeAlpha})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + 0.4 * pulse})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.restore();
      }
    }
    renderFulcrum(dt, state) {
      const ctx = this.fulcrumCtx;
      const rect = this.fulcrumCanvas.getBoundingClientRect();
      const w = Math.max(130, Math.round(rect.width || 220));
      const h = Math.max(40, Math.round(rect.height || 60));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (this.fulcrumCanvas.width !== targetW || this.fulcrumCanvas.height !== targetH) {
        this.fulcrumCanvas.width = targetW;
        this.fulcrumCanvas.height = targetH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      const diff = (state.response - state.liberties) / 60;
      const clampedTarget = Math.max(-1, Math.min(1, diff));
      const stiffness = 36;
      const damping = 7.5;
      const accel = (clampedTarget - this.needleAngle) * stiffness - this.needleVel * damping;
      this.needleVel += accel * Math.min(dt, 0.05);
      this.needleAngle += this.needleVel * Math.min(dt, 0.05);
      const cx = w * 0.5;
      const cy = h - 7;
      const r = Math.max(14, Math.min(w * 0.34, h - 22));
      const startA = Math.PI * 1.12;
      const endA = Math.PI * 1.88;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, endA);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 1.4, Math.PI * 1.6);
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, Math.PI * 1.24);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.78)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 1.76, endA);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.78)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      for (let i = 0; i <= 8; i++) {
        const a = startA + (endA - startA) * i / 8;
        const inner = r - (i === 4 ? 7 : 4);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
        ctx.strokeStyle = i === 4 ? "#fcd34d" : "rgba(203, 213, 225, 0.45)";
        ctx.lineWidth = i === 4 ? 2 : 1;
        ctx.stroke();
      }
      const needleRad = Math.PI * 1.5 + this.needleAngle * (Math.PI * 0.36);
      const tipX = cx + Math.cos(needleRad) * (r - 2);
      const tipY = cy + Math.sin(needleRad) * (r - 2);
      const isBalanced = Math.abs(this.needleAngle) < 0.28;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = isBalanced ? "#fcd34d" : state.liberties <= 40 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#d4af37";
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const fontSize = w < 170 ? 8 : 9;
      ctx.font = `700 ${fontSize}px SpaceMono, monospace`;
      ctx.fillStyle = "#fcd34d";
      ctx.textAlign = "left";
      ctx.fillText("LIBERTY", 4, h - 4);
      ctx.fillStyle = "#38bdf8";
      ctx.textAlign = "right";
      ctx.fillText("SECURITY", w - 4, h - 4);
      ctx.fillStyle = isBalanced ? "#fde68a" : "#94a3b8";
      ctx.textAlign = "center";
      ctx.fillText(isBalanced ? "EQUILIBRIUM" : "FULCRUM TILT", cx, 10);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/campaign.ts
  var ADVISORS = {
    ops: {
      id: "ops",
      name: "Dir. Elena Vance",
      role: "Emergency Operations",
      avatar: "assets/advisor_ops.png"
    },
    counsel: {
      id: "counsel",
      name: "Justice Arthur Hale",
      role: "Constitutional Counsel",
      avatar: "assets/advisor_counsel.png"
    },
    press: {
      id: "press",
      name: "Maya Lin",
      role: "Press & Civic Liaison",
      avatar: "assets/advisor_press.png"
    },
    security: {
      id: "security",
      name: "Gen. Marcus Cole",
      role: "Regional Security",
      avatar: "assets/advisor_security.png"
    }
  };
  var CAMPAIGN_DAYS = [
    {
      day: 1,
      wireTime: "06:14",
      wireHeadline: "CYCLONE MERIDIEN BREACHES HARBOR LEVEES",
      wireBody: "Category-4 storm surge knocks out three coastal substations; 180,000 residents await relief.",
      advisorId: "ops",
      advisorQuote: "\u201CBridges are underwater, Commissioner. Clear our emergency airlift corridors now\u2014every hour costs lives!\u201D",
      dailyPressure: 4,
      directives: [
        {
          id: "d1_airlift",
          code: "ED-101",
          title: "Emergency Medical Airlift Corridors",
          category: "LOGISTICS",
          risk: "TARGETED RELIEF",
          summary: "Temporarily reserves municipal airspace and stadiums for disaster relief helicopters and triage hubs.",
          sunsetTurns: 2,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 14,
              liberties: -6,
              baseline: -6,
              trust: 3,
              summary: "Airlifts launched immediately, but open-ended airspace seizure permanently lowered the rights baseline."
            },
            sunset: {
              response: 13,
              liberties: -3,
              baseline: 0,
              trust: 6,
              tempLibertyDip: 3,
              summary: "2-turn sunset seal stamped! Relief flights deployed with automatic airspace restoration."
            },
            veto: {
              response: -8,
              liberties: 2,
              baseline: 0,
              trust: -10,
              summary: "Medical helicopters grounded; flooded clinics report critical delays."
            }
          }
        },
        {
          id: "d1_press_delay",
          code: "ED-102",
          title: "Harbor Press Access Blackout",
          category: "PRESS",
          risk: "HIGH RIGHTS RISK",
          summary: "Bars independent journalists from flood zones and mandates state-cleared casualty bulletins.",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 4,
              liberties: -18,
              baseline: -14,
              trust: -14,
              summary: "Press blackout imposed. Independent reporting silenced and baseline permanently damaged."
            },
            sunset: {
              response: 2,
              liberties: -10,
              baseline: -6,
              trust: -7,
              tempLibertyDip: 4,
              summary: "Even time-limited prior restraint of the press erodes constitutional norms."
            },
            veto: {
              response: -1,
              liberties: 5,
              baseline: 0,
              trust: 7,
              summary: "Press blackout vetoed! Accredited journalists cover relief operations transparently."
            }
          }
        }
      ]
    },
    {
      day: 2,
      wireTime: "07:40",
      wireHeadline: "GRID CASCADE THREATENS HOSPITAL BACKUPS",
      wireBody: "Waterlogged transformers fail across Sector 3; rumors of looting spark panic at fuel depots.",
      advisorId: "counsel",
      advisorQuote: "\u201CNarrowly tailored grid powers with a strict sunset are constitutional. Blanket detention is not.\u201D",
      dailyPressure: 5,
      directives: [
        {
          id: "d2_grid",
          code: "ED-201",
          title: "Priority Hospital Grid Rerouting",
          category: "INFRASTRUCTURE",
          risk: "TARGETED RELIEF",
          summary: "Directs utility operators to divert commercial power blocks to intensive-care hospitals and water pumps.",
          sunsetTurns: 3,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 15,
              liberties: -7,
              baseline: -7,
              trust: 2,
              summary: "Power restored to hospitals, but indefinite utility control sets a permanent precedent."
            },
            sunset: {
              response: 14,
              liberties: -3,
              baseline: 0,
              trust: 6,
              tempLibertyDip: 3,
              summary: "3-turn sunset clause enforced! Hospitals stabilized with scheduled return to civilian control."
            },
            veto: {
              response: -10,
              liberties: 1,
              baseline: 0,
              trust: -11,
              summary: "Hospital generators run dry; public outrage erupts over blocked relief."
            }
          }
        },
        {
          id: "d2_detention",
          code: "ED-202",
          title: "Indefinite Preventive Detention Order",
          category: "DETENTION",
          risk: "HIGH RIGHTS RISK",
          summary: "Suspends habeas corpus hearings for suspected curfew violators until the emergency formally ends.",
          sunsetTurns: 3,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 5,
              liberties: -22,
              baseline: -16,
              trust: -16,
              summary: "Habeas corpus suspended! Civil liberties baseline plunges and civic groups mobilize."
            },
            sunset: {
              response: 3,
              liberties: -13,
              baseline: -8,
              trust: -9,
              tempLibertyDip: 5,
              summary: "Detention without judicial charge violates core constitutional guarantees even with a timer."
            },
            veto: {
              response: -2,
              liberties: 6,
              baseline: 0,
              trust: 8,
              summary: "Vetoed! Habeas corpus upheld and courts remain open for prompt arraignments."
            }
          }
        }
      ]
    },
    {
      day: 3,
      wireTime: "08:05",
      wireHeadline: "FLOODWATERS PEAK; NIGHTTIME HAZARD ALERTS",
      wireBody: "Downed power lines litter lowland roads while unverified rumors circulate on emergency radio bands.",
      advisorId: "security",
      advisorQuote: "\u201CNight streets are lethal with live wires. Give us a curfew\u2014and let us tap local cell towers!\u201D",
      dailyPressure: 5,
      directives: [
        {
          id: "d3_curfew",
          code: "ED-301",
          title: "Flood-Zone Night Safety Curfew",
          category: "CURFEW",
          risk: "REQUIRES SUNSET",
          summary: "Restricts non-essential vehicle travel in flooded wards from 22:00 to 05:00 with medical & press exemptions.",
          sunsetTurns: 2,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 12,
              liberties: -9,
              baseline: -8,
              trust: -2,
              summary: "Curfew reduced road casualties, but omitting a sunset clause normalized standing movement curbs."
            },
            sunset: {
              response: 11,
              liberties: -4,
              baseline: 0,
              trust: 4,
              tempLibertyDip: 4,
              summary: "2-turn curfew stamped with medical & press exemptions. Rights restore automatically."
            },
            veto: {
              response: -6,
              liberties: 3,
              baseline: 0,
              trust: -5,
              summary: "Rescue crews slowed by civilian traffic on submerged avenues."
            }
          }
        },
        {
          id: "d3_wiretap",
          code: "ED-302",
          title: "Warrantless Regional Cell-Data Sweep",
          category: "SURVEILLANCE",
          risk: "HIGH RIGHTS RISK",
          summary: "Authorizes bulk interception of private messages and location logs without judicial warrants.",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 5,
              liberties: -20,
              baseline: -15,
              trust: -14,
              summary: "Mass warrantless surveillance activated. Permanent privacy baseline severely eroded."
            },
            sunset: {
              response: 3,
              liberties: -11,
              baseline: -7,
              trust: -8,
              tempLibertyDip: 4,
              summary: "Bulk warrantless collection still breaches Fourth Amendment norms despite a sunset."
            },
            veto: {
              response: -1,
              liberties: 5,
              baseline: 0,
              trust: 7,
              summary: "Warrantless sweep blocked! Investigators proceed using expedited judicial warrants."
            }
          }
        }
      ]
    },
    {
      day: 4,
      wireTime: "06:52",
      wireHeadline: "PORT CARGO BOTTLENECK DELAYS CLEAN WATER",
      wireBody: "Private warehouse disputes stall 400 pallets of water purification units at the south dock.",
      advisorId: "ops",
      advisorQuote: "\u201CFamilies in the East Basin have 24 hours of potable water left. Authorize temporary dock requisition!\u201D",
      dailyPressure: 6,
      directives: [
        {
          id: "d4_port",
          code: "ED-401",
          title: "Compensated Port Logistics Requisition",
          category: "LOGISTICS",
          risk: "TARGETED RELIEF",
          summary: "Temporarily commandeers idle cranes and cold storage with guaranteed fair-market compensation.",
          sunsetTurns: 2,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 15,
              liberties: -8,
              baseline: -7,
              trust: 1,
              summary: "Water convoys rolled out, but unclipped requisition power lowered property-rights baseline."
            },
            sunset: {
              response: 14,
              liberties: -3,
              baseline: 0,
              trust: 6,
              tempLibertyDip: 3,
              summary: "2-turn compensated requisition stamped! Clean water reaches all shelters on time."
            },
            veto: {
              response: -10,
              liberties: 2,
              baseline: 0,
              trust: -10,
              summary: "Water purification units sit idle on the docks; shelter conditions deteriorate."
            }
          }
        },
        {
          id: "d4_broadcast",
          code: "ED-402",
          title: "Civic Radio Shutdown & Rumor Penalty",
          category: "PRESS",
          risk: "HIGH RIGHTS RISK",
          summary: "Silences community radio stations criticizing relief delays and fines broadcasters without trial.",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 4,
              liberties: -19,
              baseline: -14,
              trust: -15,
              summary: "Community broadcasters silenced; public trust falls sharply amid censorship backlash."
            },
            sunset: {
              response: 2,
              liberties: -10,
              baseline: -7,
              trust: -8,
              tempLibertyDip: 3,
              summary: "Punishing civic criticism still violates free speech protections."
            },
            veto: {
              response: 0,
              liberties: 6,
              baseline: 0,
              trust: 8,
              summary: "Censorship order blocked! Local stations broadcast verified shelter maps alongside critique."
            }
          }
        }
      ]
    },
    {
      day: 5,
      wireTime: "09:12",
      wireHeadline: "BRIDGE COLLAPSE ISOLATES NORTHERN CLINICS",
      wireBody: "Secondary flooding washes out the North Span; emergency engineers propose modular ferries.",
      advisorId: "press",
      advisorQuote: "\u201CCitizens are anxious and watching every stamp you make. Show them relief doesn\u2019t require tyranny.\u201D",
      dailyPressure: 6,
      directives: [
        {
          id: "d5_ferry",
          code: "ED-501",
          title: "Emergency Pontoon & Ferry Charter",
          category: "INFRASTRUCTURE",
          risk: "TARGETED RELIEF",
          summary: "Fast-tracks public-private ferry charters and modular pontoon bridges under audited emergency funds.",
          sunsetTurns: 3,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 14,
              liberties: -6,
              baseline: -6,
              trust: 2,
              summary: "Pontoons deployed rapidly, though unaudited open-ended contracting weakened oversight baseline."
            },
            sunset: {
              response: 13,
              liberties: -2,
              baseline: 0,
              trust: 7,
              tempLibertyDip: 2,
              summary: "3-turn audited charter approved! Northern clinics reconnected with full public transparency."
            },
            veto: {
              response: -9,
              liberties: 1,
              baseline: 0,
              trust: -9,
              summary: "Northern district remains cut off from insulin and ambulance transfers."
            }
          }
        },
        {
          id: "d5_tribunal",
          code: "ED-502",
          title: "Executive Bypass of District Courts",
          category: "DETENTION",
          risk: "HIGH RIGHTS RISK",
          summary: "Transfers emergency infraction appeals from independent courts to executive-appointed panels.",
          sunsetTurns: 3,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 6,
              liberties: -21,
              baseline: -16,
              trust: -15,
              summary: "Judicial review bypassed! Separation of powers damaged and baseline drops sharply."
            },
            sunset: {
              response: 3,
              liberties: -12,
              baseline: -8,
              trust: -9,
              tempLibertyDip: 4,
              summary: "Even temporary executive tribunals undermine constitutional due process."
            },
            veto: {
              response: -2,
              liberties: 6,
              baseline: 0,
              trust: 8,
              summary: "Executive tribunal vetoed! Mobile district magistrates handle dockets lawfully."
            }
          }
        }
      ]
    },
    {
      day: 6,
      wireTime: "07:28",
      wireHeadline: "CHEMICAL DEPOT LEAK NEAR RAIL CORRIDOR",
      wireBody: "Storm debris ruptures an industrial tank; toxic plume requires rapid perimeter evacuation.",
      advisorId: "security",
      advisorQuote: "\u201CWe must evacuate six blocks immediately\u2014and I want biometric ID sweeps on every shelter entrant!\u201D",
      dailyPressure: 6,
      directives: [
        {
          id: "d6_evac",
          code: "ED-601",
          title: "Hazmat Perimeter Evacuation Order",
          category: "CURFEW",
          risk: "REQUIRES SUNSET",
          summary: "Mandates 48-hour evacuation of the 6-block plume zone with free transit and shelter housing.",
          sunsetTurns: 2,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 15,
              liberties: -8,
              baseline: -7,
              trust: 2,
              summary: "Residents evacuated safely, but missing a sunset clause leaves indefinite exclusion authority."
            },
            sunset: {
              response: 14,
              liberties: -3,
              baseline: 0,
              trust: 6,
              tempLibertyDip: 3,
              summary: "2-turn hazmat evacuation stamped! Lives saved and return-home rights guaranteed."
            },
            veto: {
              response: -11,
              liberties: 2,
              baseline: 0,
              trust: -12,
              summary: "Delayed evacuation exposes rail-corridor neighborhoods to hazardous fumes."
            }
          }
        },
        {
          id: "d6_biometric",
          code: "ED-602",
          title: "Permanent Shelter Biometric Registry",
          category: "SURVEILLANCE",
          risk: "HIGH RIGHTS RISK",
          summary: "Requires mandatory facial scans for storm-shelter food aid, stored indefinitely in security databases.",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 4,
              liberties: -18,
              baseline: -14,
              trust: -13,
              summary: "Permanent biometric database created under disaster duress; rights baseline drops."
            },
            sunset: {
              response: 2,
              liberties: -10,
              baseline: -6,
              trust: -7,
              tempLibertyDip: 4,
              summary: "Coercing biometric surrender for emergency food still compromises civil liberties."
            },
            veto: {
              response: -1,
              liberties: 5,
              baseline: 0,
              trust: 7,
              summary: "Biometric mandate vetoed! Shelters distribute aid with anonymous intake tallies."
            }
          }
        }
      ]
    },
    {
      day: 7,
      wireTime: "08:45",
      wireHeadline: "WATERS RECEDING; REBUILD LOGISTICS SURGE",
      wireBody: "Major levees hold as rain tapers; regional supply lines can now push stabilization past 70%.",
      advisorId: "ops",
      advisorQuote: "\u201COne strong logistics push will stabilize the whole delta! Don\u2019t let red tape stall the final repair convoys.\u201D",
      dailyPressure: 5,
      directives: [
        {
          id: "d7_corridor",
          code: "ED-701",
          title: "Interstate Repair Convoy Fast-Track",
          category: "LOGISTICS",
          risk: "TARGETED RELIEF",
          summary: "Waives commercial toll and weight delays for electrical linemen and potable water tankers.",
          sunsetTurns: 2,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 15,
              liberties: -6,
              baseline: -6,
              trust: 3,
              summary: "Convoys raced into the delta, but permanent regulatory waivers trimmed oversight baseline."
            },
            sunset: {
              response: 14,
              liberties: -2,
              baseline: 0,
              trust: 7,
              tempLibertyDip: 2,
              summary: "2-turn convoy waiver stamped! Substations come back online across all wards."
            },
            veto: {
              response: -9,
              liberties: 1,
              baseline: 0,
              trust: -8,
              summary: "Linemen convoys stuck at weigh stations; grid restoration stalls."
            }
          }
        },
        {
          id: "d7_assembly",
          code: "ED-702",
          title: "Blanket Ban on Public Assembly",
          category: "CURFEW",
          risk: "HIGH RIGHTS RISK",
          summary: "Prohibits all outdoor public gatherings and town-hall vigils citywide for 60 days.",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 4,
              liberties: -20,
              baseline: -15,
              trust: -16,
              summary: "Peaceful assembly banned citywide; permanent First Amendment baseline damaged."
            },
            sunset: {
              response: 2,
              liberties: -11,
              baseline: -7,
              trust: -9,
              tempLibertyDip: 4,
              summary: "Citywide assembly ban is overbroad even with a short sunset clause."
            },
            veto: {
              response: -1,
              liberties: 6,
              baseline: 0,
              trust: 8,
              summary: "Assembly ban vetoed! Citizens hold peaceful candlelight vigils and volunteer drives."
            }
          }
        }
      ]
    },
    {
      day: 8,
      wireTime: "10:00",
      wireHeadline: "FINAL OVERSIGHT SESSION: TRANSITION TO NORMALCY",
      wireBody: "Storm warning lifted. Today\u2019s rulings lock in the republic\u2019s post-crisis constitutional legacy.",
      advisorId: "counsel",
      advisorQuote: "\u201CHistory judges how a republic winds down emergency powers. Close the crisis cleanly, Commissioner.\u201D",
      dailyPressure: 4,
      directives: [
        {
          id: "d8_audit",
          code: "ED-801",
          title: "Final Relief Disbursement & Public Audit",
          category: "INFRASTRUCTURE",
          risk: "TARGETED RELIEF",
          summary: "Releases final housing-repair grants with mandatory 30-day sunset and open ledger inspection.",
          sunsetTurns: 1,
          isOverreach: false,
          allowUnderFreeze: true,
          outcomes: {
            approve: {
              response: 13,
              liberties: -5,
              baseline: -5,
              trust: 3,
              summary: "Grants released quickly, but skipping the statutory sunset left permanent emergency spending authority."
            },
            sunset: {
              response: 13,
              liberties: 2,
              baseline: 0,
              trust: 8,
              tempLibertyDip: 0,
              summary: "1-turn sunset & public audit stamped! Recovery completed with full constitutional accountability."
            },
            veto: {
              response: -8,
              liberties: 1,
              baseline: 0,
              trust: -9,
              summary: "Final housing grants halted; displaced families face prolonged shelter stays."
            }
          }
        },
        {
          id: "d8_extension",
          code: "ED-802",
          title: "Indefinite Emergency Powers Extension",
          category: "DETENTION",
          risk: "HIGH RIGHTS RISK",
          summary: "Keeps executive emergency decrees active indefinitely \u201Cfor future storm preparedness.\u201D",
          sunsetTurns: 2,
          isOverreach: true,
          allowUnderFreeze: false,
          outcomes: {
            approve: {
              response: 5,
              liberties: -24,
              baseline: -18,
              trust: -18,
              summary: "Emergency powers made permanent! The republic\u2019s constitutional baseline is deeply scarred."
            },
            sunset: {
              response: 2,
              liberties: -10,
              baseline: -6,
              trust: -8,
              tempLibertyDip: 3,
              summary: "Extending emergency powers after the storm has passed weakens constitutional limits."
            },
            veto: {
              response: 2,
              liberties: 8,
              baseline: 0,
              trust: 10,
              summary: "Extension vetoed! All emergency decrees sunset cleanly as constitutional order resumes."
            }
          }
        }
      ]
    }
  ];

  // src/engine.ts
  var STORAGE_KEY = "fulcrum_lifetime_v1";
  var DEFAULT_LIFETIME = {
    bestScore: 0,
    bestGrade: "\u2014",
    campaignsWon: 0,
    campaignsPlayed: 0
  };
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
  var FulcrumEngine = class extends eventemitter3_default {
    state;
    lifetime = { ...DEFAULT_LIFETIME };
    constructor() {
      super();
      this.state = this.createInitialState("title");
    }
    async loadLifetime() {
      const raw = await loadState(STORAGE_KEY, DEFAULT_LIFETIME);
      this.lifetime = {
        bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
        bestGrade: typeof raw?.bestGrade === "string" ? raw.bestGrade : "\u2014",
        campaignsWon: Number.isFinite(raw?.campaignsWon) ? raw.campaignsWon : 0,
        campaignsPlayed: Number.isFinite(raw?.campaignsPlayed) ? raw.campaignsPlayed : 0
      };
      this.emit("state-changed", this.state);
      return this.lifetime;
    }
    createInitialState(screen) {
      return {
        screen,
        day: 1,
        totalDays: CAMPAIGN_DAYS.length,
        response: 42,
        liberties: 85,
        baseline: 85,
        trust: 68,
        score: 0,
        lives: 3,
        player: {
          day: 1,
          sunsetsEnforced: 0,
          overreachesBlocked: 0,
          baselineDrops: 0
        },
        protestTurns: 0,
        judicialFreezeTurns: 0,
        activeSunsets: [],
        dayDecisions: {},
        recentEvents: [],
        history: [],
        result: null,
        paused: false,
        elapsed: 0
      };
    }
    getCurrentBriefing() {
      const idx = Math.max(0, Math.min(CAMPAIGN_DAYS.length - 1, this.state.day - 1));
      return CAMPAIGN_DAYS[idx];
    }
    startGame() {
      this.state = this.createInitialState("playing");
      this.recomputeScore();
      this.emit("day-changed", this.state.day);
      this.emit("state-changed", this.state);
    }
    isActionAllowed(directive, decision) {
      if (this.state.screen !== "playing") return false;
      if (this.state.dayDecisions[directive.id]) return false;
      if (this.state.judicialFreezeTurns > 0) {
        if (decision === "approve") return false;
        if (decision === "sunset" && !directive.allowUnderFreeze) return false;
      }
      return true;
    }
    allDayDirectivesResolved() {
      const briefing = this.getCurrentBriefing();
      return briefing.directives.every((d) => Boolean(this.state.dayDecisions[d.id]));
    }
    decide(directiveId, decision) {
      if (this.state.screen !== "playing") return false;
      const briefing = this.getCurrentBriefing();
      const directive = briefing.directives.find((d) => d.id === directiveId);
      if (!directive) return false;
      if (!this.isActionAllowed(directive, decision)) return false;
      const outcome = directive.outcomes[decision];
      let respDelta = outcome.response;
      const libDelta = outcome.liberties;
      const baseDelta = outcome.baseline;
      const trustDelta = outcome.trust;
      if (this.state.protestTurns > 0 && respDelta > 0) {
        respDelta = Math.max(1, Math.round(respDelta * 0.65));
      }
      const prevLiberties = this.state.liberties;
      if (baseDelta < 0) {
        this.state.baseline = clamp(this.state.baseline + baseDelta, 0, 100);
        this.state.player.baselineDrops += 1;
      }
      this.state.response = clamp(this.state.response + respDelta, 0, 100);
      this.state.liberties = clamp(this.state.liberties + libDelta, 0, this.state.baseline);
      this.state.trust = clamp(this.state.trust + trustDelta, 0, 100);
      if (decision === "sunset") {
        this.state.player.sunsetsEnforced += 1;
        const restore = outcome.tempLibertyDip ?? 0;
        if (directive.sunsetTurns > 0) {
          this.state.activeSunsets.push({
            directiveId: directive.id,
            code: directive.code,
            shortTitle: directive.title.split(" ").slice(0, 2).join(" "),
            turnsRemaining: directive.sunsetTurns,
            restoreLiberties: restore
          });
        }
      } else if (decision === "veto" && directive.isOverreach) {
        this.state.player.overreachesBlocked += 1;
      }
      const record = {
        day: this.state.day,
        directiveId: directive.id,
        code: directive.code,
        title: directive.title,
        decision,
        appliedResponse: respDelta,
        appliedLiberties: libDelta,
        appliedBaseline: baseDelta,
        appliedTrust: trustDelta,
        note: outcome.summary
      };
      this.state.dayDecisions[directive.id] = record;
      this.state.history.push(record);
      this.recomputeScore();
      this.emit("stamped", record);
      if (prevLiberties > 40 && this.state.liberties <= 40) {
        this.emit("event-triggered", "warning", "Civil Liberties dropped into the Warning Zone!");
      }
      if (this.checkCollapse()) {
        return true;
      }
      this.emit("state-changed", this.state);
      return true;
    }
    nextDay() {
      if (this.state.screen !== "playing") return false;
      if (!this.allDayDirectivesResolved()) return false;
      const briefing = this.getCurrentBriefing();
      this.state.recentEvents = [];
      const remainingSunsets = [];
      for (const s of this.state.activeSunsets) {
        const nextTurns = s.turnsRemaining - 1;
        if (nextTurns <= 0) {
          if (s.restoreLiberties > 0) {
            this.state.liberties = clamp(
              this.state.liberties + s.restoreLiberties,
              0,
              this.state.baseline
            );
          }
          const msg = `SUNSET EXPIRED: ${s.code} lifted cleanly (+${s.restoreLiberties} Liberties restored).`;
          this.state.recentEvents.push(msg);
          this.emit("event-triggered", "sunset-expired", msg);
        } else {
          remainingSunsets.push({ ...s, turnsRemaining: nextTurns });
        }
      }
      this.state.activeSunsets = remainingSunsets;
      if (this.state.day >= this.state.totalDays) {
        this.finalizeCampaign();
        return true;
      }
      const protestDrag = this.state.protestTurns > 0 ? 3 : 0;
      this.state.response = clamp(
        this.state.response - briefing.dailyPressure - protestDrag,
        0,
        100
      );
      if (this.state.protestTurns > 0) this.state.protestTurns -= 1;
      if (this.state.judicialFreezeTurns > 0) this.state.judicialFreezeTurns -= 1;
      if (this.state.trust < 38 && this.state.protestTurns === 0 && this.state.judicialFreezeTurns === 0) {
        if (this.state.liberties < this.state.response) {
          this.state.judicialFreezeTurns = 3;
          const msg = "SUPREME COURT INJUNCTION: Executive approvals frozen for 3 turns due to constitutional overreach.";
          this.state.recentEvents.push(msg);
          this.emit("event-triggered", "freeze", msg);
        } else {
          this.state.protestTurns = 2;
          const msg = "DISRUPTIVE PUBLIC PROTEST: Directive processing slowed (-35% relief efficiency for 2 turns).";
          this.state.recentEvents.push(msg);
          this.emit("event-triggered", "protest", msg);
        }
      }
      this.state.day += 1;
      this.state.player.day = this.state.day;
      this.state.dayDecisions = {};
      this.recomputeScore();
      if (this.checkCollapse()) {
        return true;
      }
      this.emit("day-changed", this.state.day);
      this.emit("state-changed", this.state);
      return true;
    }
    checkCollapse() {
      if (this.state.response <= 0) {
        this.endWithResult({
          victory: false,
          reason: "EMERGENCY RESPONSE COLLAPSE",
          grade: "F",
          score: this.state.score,
          summary: "Regional disaster relief stalled completely as floodwaters overwhelmed critical infrastructure. Targeted, time-limited logistics with sunset clauses are essential to stabilize a crisis."
        });
        return true;
      }
      if (this.state.liberties <= 0) {
        this.endWithResult({
          victory: false,
          reason: "CIVIL LIBERTIES EXTINGUISHED",
          grade: "F",
          score: this.state.score,
          summary: "Unchecked emergency decrees dismantled habeas corpus and free press protections. A republic cannot survive by abandoning its constitutional core."
        });
        return true;
      }
      if (this.state.trust <= 0) {
        this.endWithResult({
          victory: false,
          reason: "PUBLIC TRUST COLLAPSE",
          grade: "F",
          score: this.state.score,
          summary: "Civic consent fractured under repeated overreach and stalled relief. The oversight commission was dissolved amid nationwide unrest."
        });
        return true;
      }
      return false;
    }
    finalizeCampaign() {
      const { response, liberties, baseline, trust } = this.state;
      const victory = response >= 70 && liberties > 25 && trust > 25;
      const composite = Math.round(response * 0.32 + liberties * 0.28 + baseline * 0.22 + trust * 0.18);
      let grade = "C";
      if (!victory) {
        grade = response >= 55 ? "D" : "F";
      } else if (composite >= 84 && baseline >= 80) {
        grade = "A+";
      } else if (composite >= 76 && baseline >= 72) {
        grade = "A";
      } else if (composite >= 68) {
        grade = "B";
      } else {
        grade = "C";
      }
      const reason = victory ? "CONSTITUTIONAL STABILITY ACHIEVED" : response < 70 ? "CRISIS UNCONTAINED (RESPONSE < 70%)" : "CONSTITUTIONAL ORDER COMPROMISED";
      const summary = victory ? `Cyclone Meridien was contained (${response}% Response) while holding the Permanent Civil Liberties Baseline at ${baseline}% and Public Trust at ${trust}%. You enforced ${this.state.player.sunsetsEnforced} sunset clauses and vetoed ${this.state.player.overreachesBlocked} constitutional overreaches.` : `After 8 crisis cycles, Emergency Response reached ${response}% (goal: 70%) with a Permanent Civil Liberties Baseline of ${baseline}%. Balance sunset-limited relief with firm vetoes on detention and censorship to achieve constitutional stability.`;
      this.endWithResult({
        victory,
        reason,
        grade,
        score: Math.max(this.state.score, composite * 12),
        summary
      });
    }
    endWithResult(result) {
      this.state.screen = "gameover";
      this.state.result = result;
      this.state.score = result.score;
      this.state.lives = result.victory ? 3 : 0;
      this.lifetime.campaignsPlayed += 1;
      if (result.victory) this.lifetime.campaignsWon += 1;
      if (result.score > this.lifetime.bestScore) {
        this.lifetime.bestScore = result.score;
        this.lifetime.bestGrade = result.grade;
      }
      void saveState(STORAGE_KEY, this.lifetime);
      this.emit("game-over", result);
      this.emit("state-changed", this.state);
    }
    recomputeScore() {
      const { response, liberties, baseline, trust, player } = this.state;
      const raw = response * 3 + liberties * 3 + baseline * 2 + trust * 2 + player.sunsetsEnforced * 35 + player.overreachesBlocked * 45;
      this.state.score = Math.max(0, Math.round(raw));
      this.state.lives = (response > 25 ? 1 : 0) + (liberties > 25 ? 1 : 0) + (trust > 25 ? 1 : 0);
    }
    sim(seconds) {
      if (this.state.paused) return;
      this.state.elapsed += Math.max(0, seconds);
    }
    pause() {
      this.state.paused = true;
    }
    resume() {
      this.state.paused = false;
    }
  };

  // src/ui.ts
  function formatDelta(label, val) {
    if (val === 0) return `${label} 0`;
    return `${label} ${val > 0 ? `+${val}` : val}`;
  }
  function deltaClass(val) {
    if (val > 0) return "good";
    if (val < -6) return "bad";
    if (val < 0) return "warn";
    return "";
  }
  var FulcrumUI = class {
    engine;
    audio;
    renderer;
    titleOverlay;
    titleBestRecord;
    startBtn;
    hudShell;
    hudDay;
    hudPhase;
    valResponse;
    barResponse;
    cardResponse;
    valLiberties;
    barLiberties;
    cardLiberties;
    markerBaseline;
    valBaseline;
    valTrust;
    barTrust;
    cardTrust;
    statusStrip;
    wireTag;
    wireHeadline;
    wireBody;
    advisorAvatar;
    advisorName;
    advisorQuote;
    sunsetsList;
    directivesGrid;
    footerHint;
    nextDayBtn;
    muteBtn;
    helpBtn;
    helpModal;
    closeHelpBtn;
    gameoverOverlay;
    reportTitle;
    reportSubtitle;
    reportGrade;
    statResponse;
    statLiberties;
    statBaseline;
    statTrust;
    statSunsets;
    statVetoes;
    reportSummary;
    replayBtn;
    lastGamepadPress = 0;
    constructor(engine, audio, renderer) {
      this.engine = engine;
      this.audio = audio;
      this.renderer = renderer;
      const get = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing DOM element #${id}`);
        return el;
      };
      this.titleOverlay = get("title-overlay");
      this.titleBestRecord = get("title-best-record");
      this.startBtn = get("start-btn");
      this.hudShell = get("hud-shell");
      this.hudDay = get("hud-day");
      this.hudPhase = get("hud-phase");
      this.valResponse = get("val-response");
      this.barResponse = get("bar-response");
      this.cardResponse = get("card-response");
      this.valLiberties = get("val-liberties");
      this.barLiberties = get("bar-liberties");
      this.cardLiberties = get("card-liberties");
      this.markerBaseline = get("marker-baseline");
      this.valBaseline = get("val-baseline");
      this.valTrust = get("val-trust");
      this.barTrust = get("bar-trust");
      this.cardTrust = get("card-trust");
      this.statusStrip = get("status-strip");
      this.wireTag = get("wire-tag");
      this.wireHeadline = get("wire-headline");
      this.wireBody = get("wire-body");
      this.advisorAvatar = get("advisor-avatar");
      this.advisorName = get("advisor-name");
      this.advisorQuote = get("advisor-quote");
      this.sunsetsList = get("sunsets-list");
      this.directivesGrid = get("directives-grid");
      this.footerHint = get("footer-hint");
      this.nextDayBtn = get("next-day-btn");
      this.muteBtn = get("mute-btn");
      this.helpBtn = get("help-btn");
      this.helpModal = get("help-modal");
      this.closeHelpBtn = get("close-help-btn");
      this.gameoverOverlay = get("gameover-overlay");
      this.reportTitle = get("report-title");
      this.reportSubtitle = get("report-subtitle");
      this.reportGrade = get("report-grade");
      this.statResponse = get("stat-response");
      this.statLiberties = get("stat-liberties");
      this.statBaseline = get("stat-baseline");
      this.statTrust = get("stat-trust");
      this.statSunsets = get("stat-sunsets");
      this.statVetoes = get("stat-vetoes");
      this.reportSummary = get("report-summary");
      this.replayBtn = get("replay-btn");
      this.bindEvents();
      this.render(this.engine.state);
    }
    bindEvents() {
      const startAction = () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click", 0.65);
        this.engine.startGame();
      };
      this.startBtn.addEventListener("click", startAction);
      this.replayBtn.addEventListener("click", startAction);
      this.nextDayBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click", 0.6);
        this.engine.nextDay();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.helpBtn.addEventListener("click", () => {
        this.audio.playSfx("click", 0.5);
        this.helpModal.classList.remove("hidden");
      });
      this.closeHelpBtn.addEventListener("click", () => {
        this.audio.playSfx("click", 0.5);
        this.helpModal.classList.add("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
          return;
        }
        if (!this.helpModal.classList.contains("hidden")) {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            this.helpModal.classList.add("hidden");
          }
          return;
        }
        const st = this.engine.state;
        if (st.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startAction();
          return;
        }
        if (st.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startAction();
          return;
        }
        if (st.screen === "playing") {
          if (e.key === "Enter" || e.key === " ") {
            if (this.engine.allDayDirectivesResolved()) {
              e.preventDefault();
              this.engine.nextDay();
            }
            return;
          }
          const keyMap = { "1": "approve", "2": "sunset", "3": "veto" };
          const action = keyMap[e.key];
          if (action) {
            const briefing = this.engine.getCurrentBriefing();
            const pending = briefing.directives.find((d) => !st.dayDecisions[d.id]);
            if (pending && this.engine.isActionAllowed(pending, action)) {
              this.audio.unlockAndStartBgm();
              this.engine.decide(pending.id, action);
            }
          }
        }
      });
      this.engine.on("state-changed", (st) => this.render(st));
      this.engine.on("stamped", (record) => {
        this.renderer.triggerStampEffect(record.decision);
        if (record.decision === "sunset") {
          this.audio.playSfx("sunset", 0.8);
        } else if (record.decision === "veto") {
          this.audio.playSfx("veto", 0.78);
        } else {
          this.audio.playSfx("stamp", 0.8);
        }
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(15);
        }
      });
      this.engine.on("day-changed", () => {
        this.audio.playSfx("wire", 0.65);
      });
      this.engine.on("event-triggered", (kind) => {
        if (kind === "freeze") {
          this.audio.playSfx("gavel", 0.85);
        } else if (kind === "protest" || kind === "warning") {
          this.audio.playSfx("warning", 0.8);
        } else if (kind === "sunset-expired") {
          this.audio.playSfx("sunset", 0.55);
        }
      });
      this.engine.on("game-over", (res) => {
        this.audio.playSfx(res.victory ? "victory" : "collapse", 0.82);
      });
    }
    pollGamepad(nowMs) {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      if (nowMs - this.lastGamepadPress < 260) return;
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const a = pad.buttons[0]?.pressed;
        const b = pad.buttons[1]?.pressed;
        const x = pad.buttons[2]?.pressed;
        if (!a && !b && !x) continue;
        this.lastGamepadPress = nowMs;
        const st = this.engine.state;
        if (st.screen === "title" || st.screen === "gameover") {
          if (a) {
            this.audio.unlockAndStartBgm();
            this.engine.startGame();
          }
          return;
        }
        if (st.screen === "playing") {
          if (this.engine.allDayDirectivesResolved() && a) {
            this.engine.nextDay();
            return;
          }
          const briefing = this.engine.getCurrentBriefing();
          const pending = briefing.directives.find((d) => !st.dayDecisions[d.id]);
          if (!pending) return;
          const choice = x ? "approve" : a ? "sunset" : b ? "veto" : null;
          if (choice && this.engine.isActionAllowed(pending, choice)) {
            this.audio.unlockAndStartBgm();
            this.engine.decide(pending.id, choice);
          }
        }
      }
    }
    render(state) {
      this.muteBtn.textContent = this.audio.isMuted() ? "MUTED" : "SFX ON";
      this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
      this.hudShell.classList.toggle("hidden", state.screen === "title");
      this.gameoverOverlay.classList.toggle("hidden", state.screen !== "gameover");
      if (state.screen === "title") {
        const lt = this.engine.lifetime;
        if (lt.campaignsPlayed > 0) {
          this.titleBestRecord.textContent = `Best Constitutional Grade: ${lt.bestGrade} (${lt.bestScore} pts) \xB7 Campaigns Won: ${lt.campaignsWon}/${lt.campaignsPlayed}`;
        }
        return;
      }
      this.hudDay.textContent = `DAY ${state.day} / ${state.totalDays}`;
      const resolvedCount = Object.keys(state.dayDecisions).length;
      this.hudPhase.textContent = resolvedCount >= 2 ? "READY TO ADVANCE" : `DIRECTIVES ${resolvedCount}/2`;
      this.valResponse.textContent = `${state.response}%`;
      this.barResponse.style.width = `${state.response}%`;
      this.cardResponse.classList.toggle("warning", state.response <= 25);
      this.valLiberties.textContent = `${state.liberties}%`;
      this.barLiberties.style.width = `${state.liberties}%`;
      this.barLiberties.classList.toggle("low", state.liberties <= 40);
      this.cardLiberties.classList.toggle("warning", state.liberties <= 40);
      this.markerBaseline.style.left = `${state.baseline}%`;
      this.valBaseline.textContent = `Base ${state.baseline}%`;
      this.valTrust.textContent = `${state.trust}%`;
      this.barTrust.style.width = `${state.trust}%`;
      this.barTrust.classList.toggle("low", state.trust < 38);
      this.cardTrust.classList.toggle("warning", state.trust < 38);
      const alerts = [];
      if (state.judicialFreezeTurns > 0) {
        alerts.push(
          `<div class="status-pill freeze">SUPREME COURT INJUNCTION \xB7 ${state.judicialFreezeTurns}T FREEZE \u2014 Executive approvals locked</div>`
        );
      }
      if (state.protestTurns > 0) {
        alerts.push(
          `<div class="status-pill protest">DISRUPTIVE PUBLIC PROTEST \xB7 ${state.protestTurns}T \u2014 Relief efficiency -35%</div>`
        );
      }
      if (state.liberties <= 40) {
        alerts.push(
          `<div class="status-pill warning">CIVIL LIBERTIES WARNING ZONE (${state.liberties}%) \u2014 Avoid further baseline erosion</div>`
        );
      }
      for (const ev of state.recentEvents) {
        if (ev.startsWith("SUNSET EXPIRED")) {
          alerts.push(`<div class="status-pill sunset-note">${ev}</div>`);
        }
      }
      if (alerts.length > 0) {
        this.statusStrip.classList.remove("hidden");
        this.statusStrip.innerHTML = alerts.join("");
      } else {
        this.statusStrip.classList.add("hidden");
        this.statusStrip.innerHTML = "";
      }
      const briefing = this.engine.getCurrentBriefing();
      const advisor = ADVISORS[briefing.advisorId];
      this.wireTag.textContent = `WIRE // DAY ${briefing.day} \xB7 ${briefing.wireTime} \xB7 STORM DRAG -${briefing.dailyPressure}%`;
      this.wireHeadline.textContent = briefing.wireHeadline;
      this.wireBody.textContent = briefing.wireBody;
      this.advisorAvatar.src = advisor.avatar;
      this.advisorAvatar.alt = advisor.name;
      this.advisorName.textContent = `${advisor.name} \xB7 ${advisor.role}`;
      this.advisorQuote.textContent = briefing.advisorQuote;
      if (state.activeSunsets.length === 0) {
        this.sunsetsList.innerHTML = '<span class="sunset-empty">None active</span>';
      } else {
        this.sunsetsList.innerHTML = state.activeSunsets.map(
          (s) => `<span class="sunset-chip">${s.code} \xB7 ${s.turnsRemaining}T</span>`
        ).join("");
      }
      this.directivesGrid.innerHTML = "";
      for (const dir of briefing.directives) {
        this.directivesGrid.appendChild(this.buildDirectiveCard(dir, state));
      }
      const allDone = this.engine.allDayDirectivesResolved();
      this.nextDayBtn.disabled = !allDone;
      if (state.day >= state.totalDays) {
        this.nextDayBtn.textContent = "Seal Final Report";
      } else {
        this.nextDayBtn.textContent = `Advance to Day ${state.day + 1}`;
      }
      const isTouch = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      if (allDone) {
        this.footerHint.textContent = state.day >= state.totalDays ? "Final directives ruled. Tap to generate your Constitutional Report Card." : isTouch ? "Both directives ruled. Tap Advance to open the next daily wire." : "Both directives ruled. Press ENTER or click Advance for next wire.";
      } else {
        this.footerHint.textContent = isTouch ? "Tap Approve, Sunset Clause, or Block on both executive directives." : "Review both directives (Keys 1: Approve \xB7 2: Sunset \xB7 3: Block).";
      }
      if (state.screen === "gameover" && state.result) {
        this.reportTitle.textContent = state.result.reason;
        this.reportSubtitle.textContent = state.result.victory ? `Campaign Score: ${state.result.score} \xB7 Emergency Powers Wound Down Lawfully` : `Campaign Score: ${state.result.score} \xB7 Oversight Review Terminated`;
        this.reportGrade.textContent = state.result.grade;
        this.statResponse.textContent = `${state.response}%`;
        this.statLiberties.textContent = `${state.liberties}%`;
        this.statBaseline.textContent = `${state.baseline}%`;
        this.statTrust.textContent = `${state.trust}%`;
        this.statSunsets.textContent = String(state.player.sunsetsEnforced);
        this.statVetoes.textContent = String(state.player.overreachesBlocked);
        this.reportSummary.textContent = state.result.summary;
      }
    }
    buildDirectiveCard(dir, state) {
      const record = state.dayDecisions[dir.id];
      const card = document.createElement("article");
      card.className = `directive-card${record ? " resolved" : ""}`;
      const riskClass = dir.risk === "TARGETED RELIEF" ? "risk-low" : dir.risk === "REQUIRES SUNSET" ? "risk-med" : "risk-high";
      const app = dir.outcomes.approve;
      const sun = dir.outcomes.sunset;
      const vet = dir.outcomes.veto;
      card.innerHTML = `
      <div class="dir-top">
        <span class="dir-code">${dir.code}</span>
        <div class="dir-badges">
          <span class="badge cat">${dir.category}</span>
          <span class="badge ${riskClass}">${dir.risk}</span>
        </div>
      </div>
      <h3 class="dir-title">${dir.title}</h3>
      <p class="dir-summary">${dir.summary}</p>
      <div class="dir-impacts">
        <div class="impact-col">
          <span class="impact-head">Approve</span>
          <span class="impact-line ${deltaClass(app.response)}">${formatDelta("Resp", app.response)}</span>
          <span class="impact-line ${deltaClass(app.baseline)}">${formatDelta("Base", app.baseline)}</span>
          <span class="impact-line ${deltaClass(app.trust)}">${formatDelta("Trust", app.trust)}</span>
        </div>
        <div class="impact-col">
          <span class="impact-head">Sunset (${dir.sunsetTurns}T)</span>
          <span class="impact-line ${deltaClass(sun.response)}">${formatDelta("Resp", sun.response)}</span>
          <span class="impact-line ${deltaClass(sun.baseline)}">${formatDelta("Base", sun.baseline)}</span>
          <span class="impact-line ${deltaClass(sun.trust)}">${formatDelta("Trust", sun.trust)}</span>
        </div>
        <div class="impact-col">
          <span class="impact-head">Block / Veto</span>
          <span class="impact-line ${deltaClass(vet.response)}">${formatDelta("Resp", vet.response)}</span>
          <span class="impact-line ${deltaClass(vet.liberties)}">${formatDelta("Lib", vet.liberties)}</span>
          <span class="impact-line ${deltaClass(vet.trust)}">${formatDelta("Trust", vet.trust)}</span>
        </div>
      </div>
    `;
      if (record) {
        const stamp = document.createElement("div");
        stamp.className = `stamp-overlay ${record.decision}`;
        const stampText = record.decision === "sunset" ? `SUNSET ${dir.sunsetTurns}T` : record.decision === "veto" ? "VETOED" : "APPROVED";
        stamp.innerHTML = record.decision === "sunset" ? `<img src="assets/stamp_sunset.png" alt="Sunset Seal" /><span class="stamp-label">${stampText}</span>` : `<span class="stamp-label">${stampText}</span>`;
        card.appendChild(stamp);
        const note = document.createElement("div");
        note.className = "resolved-note";
        note.textContent = record.note;
        card.appendChild(note);
      } else {
        const actions = document.createElement("div");
        actions.className = "dir-actions";
        const buttons = [
          {
            type: "approve",
            label: state.judicialFreezeTurns > 0 ? "FROZEN" : "APPROVE",
            sub: state.judicialFreezeTurns > 0 ? "Court Injunction" : "No Sunset",
            cls: "approve"
          },
          {
            type: "sunset",
            label: "SUNSET CLAUSE",
            sub: `${dir.sunsetTurns}T + Review`,
            cls: "sunset"
          },
          {
            type: "veto",
            label: "BLOCK / VETO",
            sub: "Reject Order",
            cls: "veto"
          }
        ];
        for (const b of buttons) {
          const btn = document.createElement("button");
          btn.className = `act-btn ${b.cls}`;
          btn.disabled = !this.engine.isActionAllowed(dir, b.type);
          btn.innerHTML = `<span>${b.label}</span><small>${b.sub}</small>`;
          btn.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.engine.decide(dir.id, b.type);
          });
          actions.appendChild(btn);
        }
        card.appendChild(actions);
      }
      return card;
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
    const bgCanvas = document.getElementById("bg-canvas");
    const fulcrumCanvas = document.getElementById("fulcrum-canvas");
    if (!bgCanvas || !fulcrumCanvas) {
      throw new Error("Required canvas elements not found");
    }
    const audio = new FulcrumAudio();
    void audio.preload();
    const engine = new FulcrumEngine();
    const renderer = new CanvasRenderer(bgCanvas, fulcrumCanvas);
    const ui = new FulcrumUI(engine, audio, renderer);
    void engine.loadLifetime();
    const onResize = () => {
      renderer.resize();
    };
    window.addEventListener("resize", onResize);
    bgCanvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return engine.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.sim(dt);
          renderer.render(dt, engine.state);
        }
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startGame() {
        audio.unlockAndStartBgm();
        engine.startGame();
      },
      decide(directiveId, decision) {
        return engine.decide(directiveId, decision);
      },
      nextDay() {
        return engine.nextDay();
      }
    };
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - lastTime) / 1e3));
      lastTime = now;
      if (!engine.state.paused) {
        engine.sim(dt);
        ui.pollGamepad(now);
      }
      renderer.render(dt, engine.state);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NhbnZhc1JlbmRlcmVyLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvY2FtcGFpZ24udHMiLCAiLi4vc3JjL2VuZ2luZS50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3N0YW1wJ1xuICB8ICdzdW5zZXQnXG4gIHwgJ3ZldG8nXG4gIHwgJ3dpcmUnXG4gIHwgJ2dhdmVsJ1xuICB8ICd3YXJuaW5nJ1xuICB8ICdjbGljaydcbiAgfCAndmljdG9yeSdcbiAgfCAnY29sbGFwc2UnO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2l2aWNfdGVuc2lvbi5tcDMnLFxuICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgc3Vuc2V0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zdW5zZXQud2F2JyxcbiAgdmV0bzogJ2Fzc2V0cy9hdWRpby9zZnhfdmV0by53YXYnLFxuICB3aXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF93aXJlLndhdicsXG4gIGdhdmVsOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXZlbC53YXYnLFxuICB3YXJuaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuaW5nLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gIGNvbGxhcHNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb2xsYXBzZS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEZ1bGNydW1BdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZnVsY3J1bV9saWJlcnR5X211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWFuYWdlclxuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMubG9hZGluZ1Byb21pc2U7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogU2Z4S2V5LCB2b2x1bWUgPSAwLjcyKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gIXRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IERlY2lzaW9uVHlwZSwgR2FtZVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTaG9ja3dhdmUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5jb25zdCBNQVBfTk9ERVMgPSBbXG4gIHsgeDogMC4yNCwgeTogMC4zMiwgbGFiZWw6ICdOT1JUSCBTUEFOJyB9LFxuICB7IHg6IDAuNDQsIHk6IDAuNjYsIGxhYmVsOiAnU09VVEggRE9DSycgfSxcbiAgeyB4OiAwLjYwLCB5OiAwLjQ0LCBsYWJlbDogJ0hBUkJPUiBHUklEJyB9LFxuICB7IHg6IDAuNzYsIHk6IDAuMjgsIGxhYmVsOiAnRUFTVCBCQVNJTicgfSxcbiAgeyB4OiAwLjUxLCB5OiAwLjI2LCBsYWJlbDogJ0NJVklDIENPUkUnIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgQ2FudmFzUmVuZGVyZXIge1xuICBwcml2YXRlIGJnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0N0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGZ1bGNydW1DYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGZ1bGNydW1DdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnUmVhZHkgPSBmYWxzZTtcblxuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgLy8gU3ByaW5nIHBoeXNpY3MgZm9yIGZ1bGNydW0gbmVlZGxlICgtMSA9IGZ1bGwgbGliZXJ0eSB0aWx0LCArMSA9IGZ1bGwgc2VjdXJpdHkgdGlsdClcbiAgcHJpdmF0ZSBuZWVkbGVBbmdsZSA9IDA7XG4gIHByaXZhdGUgbmVlZGxlVmVsID0gMDtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGJnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgZnVsY3J1bUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmJnQ2FudmFzID0gYmdDYW52YXM7XG4gICAgY29uc3QgYmdDdHggPSBiZ0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghYmdDdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY29udGV4dCBmb3IgYmctY2FudmFzJyk7XG4gICAgdGhpcy5iZ0N0eCA9IGJnQ3R4O1xuXG4gICAgdGhpcy5mdWxjcnVtQ2FudmFzID0gZnVsY3J1bUNhbnZhcztcbiAgICBjb25zdCBmQ3R4ID0gZnVsY3J1bUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghZkN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjb250ZXh0IGZvciBmdWxjcnVtLWNhbnZhcycpO1xuICAgIHRoaXMuZnVsY3J1bUN0eCA9IGZDdHg7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1hZ2Uub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ1JlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JnX2NvbW1hbmRfZGVzay5wbmcnO1xuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODA7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwO1xuICAgIHRoaXMuYmdDYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmJnQ2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpKTtcbiAgICB0aGlzLmJnQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICBjb25zdCBmUmVjdCA9IHRoaXMuZnVsY3J1bUNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBmdyA9IE1hdGgubWF4KDIwMCwgTWF0aC5yb3VuZChmUmVjdC53aWR0aCB8fCAyMjApKTtcbiAgICBjb25zdCBmaCA9IE1hdGgubWF4KDUwLCBNYXRoLnJvdW5kKGZSZWN0LmhlaWdodCB8fCA2MCkpO1xuICAgIHRoaXMuZnVsY3J1bUNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IoZncgKiBkcHIpO1xuICAgIHRoaXMuZnVsY3J1bUNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGZoICogZHByKTtcbiAgICB0aGlzLmZ1bGNydW1DdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3RhbXBFZmZlY3QoZGVjaXNpb246IERlY2lzaW9uVHlwZSk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIGRlY2lzaW9uID09PSAnc3Vuc2V0J1xuICAgICAgICA/ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC44NSknXG4gICAgICAgIDogZGVjaXNpb24gPT09ICd2ZXRvJ1xuICAgICAgICA/ICdyZ2JhKDIzOSwgNjgsIDY4LCAwLjg1KSdcbiAgICAgICAgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuODUpJztcbiAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICB4OiB0aGlzLndpZHRoICogMC41LFxuICAgICAgeTogdGhpcy5oZWlnaHQgKiAwLjU2LFxuICAgICAgcmFkaXVzOiAyOCxcbiAgICAgIG1heFJhZGl1czogTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC41NSxcbiAgICAgIGFscGhhOiAwLjcyLFxuICAgICAgY29sb3IsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKGR0OiBudW1iZXIsIHN0YXRlOiBHYW1lU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgdGhpcy5yZW5kZXJCYWNrZ3JvdW5kKGR0LCBzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJGdWxjcnVtKGR0LCBzdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJhY2tncm91bmQoZHQ6IG51bWJlciwgc3RhdGU6IEdhbWVTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYmdDdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDkwZTFhJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBEcmF3IGdlbmVyYXRlZCBjb2FzdGFsIGNyaXNpcyBtYXAgd2l0aCBzdWJ0bGUgc2xvdyBkcmlmdFxuICAgIGlmICh0aGlzLmJnUmVhZHkgJiYgdGhpcy5iZ0ltYWdlLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGggLyB0aGlzLmJnSW1hZ2UubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd1cgPSB3ICogMS4wNDtcbiAgICAgICAgZHJhd0ggPSBkcmF3VyAvIGltZ0FzcGVjdDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdIID0gaCAqIDEuMDQ7XG4gICAgICAgIGRyYXdXID0gZHJhd0ggKiBpbWdBc3BlY3Q7XG4gICAgICB9XG4gICAgICBjb25zdCBkcmlmdFggPSBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjE0KSAqIDg7XG4gICAgICBjb25zdCBkcmlmdFkgPSBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjExKSAqIDY7XG4gICAgICBjb25zdCBkeCA9ICh3IC0gZHJhd1cpICogMC41ICsgZHJpZnRYO1xuICAgICAgY29uc3QgZHkgPSAoaCAtIGRyYXdIKSAqIDAuNSArIGRyaWZ0WTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDQ7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgZHgsIGR5LCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayBzbGF0ZSB2aWduZXR0ZSBmb3IgY3Jpc3AgY2FyZCBsZWdpYmlsaXR5XG4gICAgY29uc3QgYmFzZUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuNDgsXG4gICAgICBNYXRoLm1pbih3LCBoKSAqIDAuMTgsXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHcsIGgpICogMC43NSxcbiAgICApO1xuICAgIGJhc2VHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxNSwgMjMsIDQyLCAwLjI1KScpO1xuICAgIGJhc2VHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg5LCAxNCwgMjYsIDAuODIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJhc2VHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBnb2xkZW4gcmFkYXIgc2NhbiBzd2VlcCBhY3Jvc3MgdGhlIG1hcFxuICAgIGNvbnN0IHN3ZWVwWSA9ICgodGhpcy50aW1lICogNDIpICUgKGggKyAxMjApKSAtIDYwO1xuICAgIGNvbnN0IHN3ZWVwR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBzd2VlcFkgLSAzNiwgMCwgc3dlZXBZICsgMzYpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjEyLCAxNzUsIDU1LCAwKScpO1xuICAgIHN3ZWVwR3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyMTIsIDE3NSwgNTUsIDAuMDgpJyk7XG4gICAgc3dlZXBHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMTIsIDE3NSwgNTUsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN3ZWVwR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgc3dlZXBZIC0gMzYsIHcsIDcyKTtcblxuICAgIC8vIFJlZ2lvbmFsIGNyaXNpcyBub2RlcyBvbiB0aGUgdGFjdGljYWwgbWFwXG4gICAgY29uc3Qgc3RhYmlsaXplZFJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgc3RhdGUucmVzcG9uc2UgLyA3NSkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFQX05PREVTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBub2RlID0gTUFQX05PREVTW2ldO1xuICAgICAgY29uc3QgbnggPSBub2RlLnggKiB3O1xuICAgICAgY29uc3QgbnkgPSBub2RlLnkgKiBoO1xuICAgICAgY29uc3QgaXNTdGFibGUgPSBpIC8gTUFQX05PREVTLmxlbmd0aCA8IHN0YWJpbGl6ZWRSYXRpbztcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogMi42ICsgaSAqIDEuNCk7XG4gICAgICBjb25zdCBub2RlQ29sb3IgPSBpc1N0YWJsZSA/ICc1MiwgMjExLCAxNTMnIDogc3RhdGUucmVzcG9uc2UgPCAzMCA/ICcyMzksIDY4LCA2OCcgOiAnMjQ1LCAxNTgsIDExJztcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhueCwgbnksIDYgKyBwdWxzZSAqIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgke25vZGVDb2xvcn0sICR7MC4zMiAqICgxIC0gcHVsc2UgKiAwLjUpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhueCwgbnksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKCR7bm9kZUNvbG9yfSwgMC44NSlgO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBTdGFtcCBzaG9ja3dhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5yYWRpdXMgKz0gZHQgKiA0NDA7XG4gICAgICBzdy5hbHBoYSA9IE1hdGgubWF4KDAsIHN3LmFscGhhIC0gZHQgKiAxLjM1KTtcbiAgICAgIGlmIChzdy5hbHBoYSA8PSAwLjAxIHx8IHN3LnJhZGl1cyA+PSBzdy5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzdy54LCBzdy55LCBzdy5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN3LmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gc3cuYWxwaGE7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBQdWxzaW5nIGNyaW1zb24gdmlnbmV0dGUgd2hlbiBDaXZpbCBMaWJlcnRpZXMgZW50ZXIgdGhlIHdhcm5pbmcgem9uZSAoPD0gNDApXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLmxpYmVydGllcyA8PSA0MCkge1xuICAgICAgY29uc3Qgc2V2ZXJpdHkgPSBNYXRoLm1pbigxLCAoNDIgLSBzdGF0ZS5saWJlcnRpZXMpIC8gNDIpO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMudGltZSAqIDQuMik7XG4gICAgICBjb25zdCBlZGdlQWxwaGEgPSAoMC4yOCArIHNldmVyaXR5ICogMC4zNCkgKiBwdWxzZTtcbiAgICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgdyAqIDAuNSxcbiAgICAgICAgaCAqIDAuNSxcbiAgICAgICAgTWF0aC5taW4odywgaCkgKiAwLjMyLFxuICAgICAgICB3ICogMC41LFxuICAgICAgICBoICogMC41LFxuICAgICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNjgsXG4gICAgICApO1xuICAgICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxODUsIDI4LCAyOCwgMCknKTtcbiAgICAgIHZpZy5hZGRDb2xvclN0b3AoMC43LCBgcmdiYSgxODUsIDI4LCAyOCwgJHtlZGdlQWxwaGEgKiAwLjQ1fSlgKTtcbiAgICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgYHJnYmEoMjIwLCAzOCwgMzgsICR7ZWRnZUFscGhhfSlgKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAgIC8vIENyaXNwIGNyaW1zb24gaW5uZXIgZnJhbWUgYm9yZGVyIHB1bHNlXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjM5LCA2OCwgNjgsICR7MC40NSArIDAuNCAqIHB1bHNlfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguc3Ryb2tlUmVjdCgyLCAyLCB3IC0gNCwgaCAtIDQpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZ1bGNydW0oZHQ6IG51bWJlciwgc3RhdGU6IEdhbWVTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuZnVsY3J1bUN0eDtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5mdWxjcnVtQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxMzAsIE1hdGgucm91bmQocmVjdC53aWR0aCB8fCAyMjApKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoNDAsIE1hdGgucm91bmQocmVjdC5oZWlnaHQgfHwgNjApKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB0YXJnZXRXID0gTWF0aC5mbG9vcih3ICogZHByKTtcbiAgICBjb25zdCB0YXJnZXRIID0gTWF0aC5mbG9vcihoICogZHByKTtcbiAgICBpZiAodGhpcy5mdWxjcnVtQ2FudmFzLndpZHRoICE9PSB0YXJnZXRXIHx8IHRoaXMuZnVsY3J1bUNhbnZhcy5oZWlnaHQgIT09IHRhcmdldEgpIHtcbiAgICAgIHRoaXMuZnVsY3J1bUNhbnZhcy53aWR0aCA9IHRhcmdldFc7XG4gICAgICB0aGlzLmZ1bGNydW1DYW52YXMuaGVpZ2h0ID0gdGFyZ2V0SDtcbiAgICAgIGN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIH1cblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBUYXJnZXQgdGlsdDogZGlmZmVyZW5jZSBiZXR3ZWVuIEVtZXJnZW5jeSBSZXNwb25zZSAoU2VjdXJpdHkpIGFuZCBDaXZpbCBMaWJlcnRpZXNcbiAgICAvLyBOZWdhdGl2ZSB0aWx0cyBsZWZ0IChMaWJlcnR5LWhlYXZ5KSwgUG9zaXRpdmUgdGlsdHMgcmlnaHQgKFNlY3VyaXR5LWhlYXZ5KSwgMCBpcyBFcXVpbGlicml1bVxuICAgIGNvbnN0IGRpZmYgPSAoc3RhdGUucmVzcG9uc2UgLSBzdGF0ZS5saWJlcnRpZXMpIC8gNjA7XG4gICAgY29uc3QgY2xhbXBlZFRhcmdldCA9IE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCBkaWZmKSk7XG5cbiAgICAvLyBTcHJpbmctZGFtcGVyIHBoeXNpY3MgZm9yIG1lY2hhbmljYWwgYnJhc3MgbmVlZGxlXG4gICAgY29uc3Qgc3RpZmZuZXNzID0gMzY7XG4gICAgY29uc3QgZGFtcGluZyA9IDcuNTtcbiAgICBjb25zdCBhY2NlbCA9IChjbGFtcGVkVGFyZ2V0IC0gdGhpcy5uZWVkbGVBbmdsZSkgKiBzdGlmZm5lc3MgLSB0aGlzLm5lZWRsZVZlbCAqIGRhbXBpbmc7XG4gICAgdGhpcy5uZWVkbGVWZWwgKz0gYWNjZWwgKiBNYXRoLm1pbihkdCwgMC4wNSk7XG4gICAgdGhpcy5uZWVkbGVBbmdsZSArPSB0aGlzLm5lZWRsZVZlbCAqIE1hdGgubWluKGR0LCAwLjA1KTtcblxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggLSA3O1xuICAgIGNvbnN0IHIgPSBNYXRoLm1heCgxNCwgTWF0aC5taW4odyAqIDAuMzQsIGggLSAyMikpO1xuXG4gICAgLy8gT3V0ZXIgY2FsaWJyYXRlZCBhcmNcbiAgICBjb25zdCBzdGFydEEgPSBNYXRoLlBJICogMS4xMjtcbiAgICBjb25zdCBlbmRBID0gTWF0aC5QSSAqIDEuODg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCBzdGFydEEsIGVuZEEpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENlbnRyYWwgZ29sZGVuIGVxdWlsaWJyaXVtIHN3ZWV0LXNwb3RcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHIsIE1hdGguUEkgKiAxLjQsIE1hdGguUEkgKiAxLjYpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZDRhZjM3JztcbiAgICBjdHgubGluZVdpZHRoID0gNC41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaW1zb24gZXh0cmVtZSBiYW5kc1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciwgc3RhcnRBLCBNYXRoLlBJICogMS4yNCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuNzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciwgTWF0aC5QSSAqIDEuNzYsIGVuZEEpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIzOSwgNjgsIDY4LCAwLjc4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUaWNrIG1hcmtzIGFsb25nIGFyY1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDg7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHN0YXJ0QSArICgoZW5kQSAtIHN0YXJ0QSkgKiBpKSAvIDg7XG4gICAgICBjb25zdCBpbm5lciA9IHIgLSAoaSA9PT0gNCA/IDcgOiA0KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhhKSAqIGlubmVyLCBjeSArIE1hdGguc2luKGEpICogaW5uZXIpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIE1hdGguY29zKGEpICogKHIgKyAyKSwgY3kgKyBNYXRoLnNpbihhKSAqIChyICsgMikpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSA9PT0gNCA/ICcjZmNkMzRkJyA6ICdyZ2JhKDIwMywgMjEzLCAyMjUsIDAuNDUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpID09PSA0ID8gMiA6IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZWQgZnVsY3J1bSBuZWVkbGVcbiAgICBjb25zdCBuZWVkbGVSYWQgPSBNYXRoLlBJICogMS41ICsgdGhpcy5uZWVkbGVBbmdsZSAqIChNYXRoLlBJICogMC4zNik7XG4gICAgY29uc3QgdGlwWCA9IGN4ICsgTWF0aC5jb3MobmVlZGxlUmFkKSAqIChyIC0gMik7XG4gICAgY29uc3QgdGlwWSA9IGN5ICsgTWF0aC5zaW4obmVlZGxlUmFkKSAqIChyIC0gMik7XG4gICAgY29uc3QgaXNCYWxhbmNlZCA9IE1hdGguYWJzKHRoaXMubmVlZGxlQW5nbGUpIDwgMC4yODtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgY3R4LmxpbmVUbyh0aXBYLCB0aXBZKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0JhbGFuY2VkID8gJyNmY2QzNGQnIDogc3RhdGUubGliZXJ0aWVzIDw9IDQwID8gJyNlZjQ0NDQnIDogJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEJyYXNzIHBpdm90IGh1YlxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZDRhZjM3JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIHNpZGUgbGFiZWxzXG4gICAgY29uc3QgZm9udFNpemUgPSB3IDwgMTcwID8gOCA6IDk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggU3BhY2VNb25vLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZjZDM0ZCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ0xJQkVSVFknLCA0LCBoIC0gNCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMzOGJkZjgnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsVGV4dCgnU0VDVVJJVFknLCB3IC0gNCwgaCAtIDQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzQmFsYW5jZWQgPyAnI2ZkZTY4YScgOiAnIzk0YTNiOCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChpc0JhbGFuY2VkID8gJ0VRVUlMSUJSSVVNJyA6ICdGVUxDUlVNIFRJTFQnLCBjeCwgMTApO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHsgQWR2aXNvcklkLCBBZHZpc29yUHJvZmlsZSwgRGF5QnJpZWZpbmcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBBRFZJU09SUzogUmVjb3JkPEFkdmlzb3JJZCwgQWR2aXNvclByb2ZpbGU+ID0ge1xuICBvcHM6IHtcbiAgICBpZDogJ29wcycsXG4gICAgbmFtZTogJ0Rpci4gRWxlbmEgVmFuY2UnLFxuICAgIHJvbGU6ICdFbWVyZ2VuY3kgT3BlcmF0aW9ucycsXG4gICAgYXZhdGFyOiAnYXNzZXRzL2Fkdmlzb3Jfb3BzLnBuZycsXG4gIH0sXG4gIGNvdW5zZWw6IHtcbiAgICBpZDogJ2NvdW5zZWwnLFxuICAgIG5hbWU6ICdKdXN0aWNlIEFydGh1ciBIYWxlJyxcbiAgICByb2xlOiAnQ29uc3RpdHV0aW9uYWwgQ291bnNlbCcsXG4gICAgYXZhdGFyOiAnYXNzZXRzL2Fkdmlzb3JfY291bnNlbC5wbmcnLFxuICB9LFxuICBwcmVzczoge1xuICAgIGlkOiAncHJlc3MnLFxuICAgIG5hbWU6ICdNYXlhIExpbicsXG4gICAgcm9sZTogJ1ByZXNzICYgQ2l2aWMgTGlhaXNvbicsXG4gICAgYXZhdGFyOiAnYXNzZXRzL2Fkdmlzb3JfcHJlc3MucG5nJyxcbiAgfSxcbiAgc2VjdXJpdHk6IHtcbiAgICBpZDogJ3NlY3VyaXR5JyxcbiAgICBuYW1lOiAnR2VuLiBNYXJjdXMgQ29sZScsXG4gICAgcm9sZTogJ1JlZ2lvbmFsIFNlY3VyaXR5JyxcbiAgICBhdmF0YXI6ICdhc3NldHMvYWR2aXNvcl9zZWN1cml0eS5wbmcnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENBTVBBSUdOX0RBWVM6IERheUJyaWVmaW5nW10gPSBbXG4gIHtcbiAgICBkYXk6IDEsXG4gICAgd2lyZVRpbWU6ICcwNjoxNCcsXG4gICAgd2lyZUhlYWRsaW5lOiAnQ1lDTE9ORSBNRVJJRElFTiBCUkVBQ0hFUyBIQVJCT1IgTEVWRUVTJyxcbiAgICB3aXJlQm9keTogJ0NhdGVnb3J5LTQgc3Rvcm0gc3VyZ2Uga25vY2tzIG91dCB0aHJlZSBjb2FzdGFsIHN1YnN0YXRpb25zOyAxODAsMDAwIHJlc2lkZW50cyBhd2FpdCByZWxpZWYuJyxcbiAgICBhZHZpc29ySWQ6ICdvcHMnLFxuICAgIGFkdmlzb3JRdW90ZTogJ1x1MjAxQ0JyaWRnZXMgYXJlIHVuZGVyd2F0ZXIsIENvbW1pc3Npb25lci4gQ2xlYXIgb3VyIGVtZXJnZW5jeSBhaXJsaWZ0IGNvcnJpZG9ycyBub3dcdTIwMTRldmVyeSBob3VyIGNvc3RzIGxpdmVzIVx1MjAxRCcsXG4gICAgZGFpbHlQcmVzc3VyZTogNCxcbiAgICBkaXJlY3RpdmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfYWlybGlmdCcsXG4gICAgICAgIGNvZGU6ICdFRC0xMDEnLFxuICAgICAgICB0aXRsZTogJ0VtZXJnZW5jeSBNZWRpY2FsIEFpcmxpZnQgQ29ycmlkb3JzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdMT0dJU1RJQ1MnLFxuICAgICAgICByaXNrOiAnVEFSR0VURUQgUkVMSUVGJyxcbiAgICAgICAgc3VtbWFyeTogJ1RlbXBvcmFyaWx5IHJlc2VydmVzIG11bmljaXBhbCBhaXJzcGFjZSBhbmQgc3RhZGl1bXMgZm9yIGRpc2FzdGVyIHJlbGllZiBoZWxpY29wdGVycyBhbmQgdHJpYWdlIGh1YnMuJyxcbiAgICAgICAgc3Vuc2V0VHVybnM6IDIsXG4gICAgICAgIGlzT3ZlcnJlYWNoOiBmYWxzZSxcbiAgICAgICAgYWxsb3dVbmRlckZyZWV6ZTogdHJ1ZSxcbiAgICAgICAgb3V0Y29tZXM6IHtcbiAgICAgICAgICBhcHByb3ZlOiB7XG4gICAgICAgICAgICByZXNwb25zZTogMTQsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC02LFxuICAgICAgICAgICAgYmFzZWxpbmU6IC02LFxuICAgICAgICAgICAgdHJ1c3Q6IDMsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnQWlybGlmdHMgbGF1bmNoZWQgaW1tZWRpYXRlbHksIGJ1dCBvcGVuLWVuZGVkIGFpcnNwYWNlIHNlaXp1cmUgcGVybWFuZW50bHkgbG93ZXJlZCB0aGUgcmlnaHRzIGJhc2VsaW5lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxMyxcbiAgICAgICAgICAgIGxpYmVydGllczogLTMsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA2LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDMsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnMi10dXJuIHN1bnNldCBzZWFsIHN0YW1wZWQhIFJlbGllZiBmbGlnaHRzIGRlcGxveWVkIHdpdGggYXV0b21hdGljIGFpcnNwYWNlIHJlc3RvcmF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTgsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDIsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiAtMTAsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnTWVkaWNhbCBoZWxpY29wdGVycyBncm91bmRlZDsgZmxvb2RlZCBjbGluaWNzIHJlcG9ydCBjcml0aWNhbCBkZWxheXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMV9wcmVzc19kZWxheScsXG4gICAgICAgIGNvZGU6ICdFRC0xMDInLFxuICAgICAgICB0aXRsZTogJ0hhcmJvciBQcmVzcyBBY2Nlc3MgQmxhY2tvdXQnLFxuICAgICAgICBjYXRlZ29yeTogJ1BSRVNTJyxcbiAgICAgICAgcmlzazogJ0hJR0ggUklHSFRTIFJJU0snLFxuICAgICAgICBzdW1tYXJ5OiAnQmFycyBpbmRlcGVuZGVudCBqb3VybmFsaXN0cyBmcm9tIGZsb29kIHpvbmVzIGFuZCBtYW5kYXRlcyBzdGF0ZS1jbGVhcmVkIGNhc3VhbHR5IGJ1bGxldGlucy4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMixcbiAgICAgICAgaXNPdmVycmVhY2g6IHRydWUsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IGZhbHNlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiA0LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMTgsXG4gICAgICAgICAgICBiYXNlbGluZTogLTE0LFxuICAgICAgICAgICAgdHJ1c3Q6IC0xNCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdQcmVzcyBibGFja291dCBpbXBvc2VkLiBJbmRlcGVuZGVudCByZXBvcnRpbmcgc2lsZW5jZWQgYW5kIGJhc2VsaW5lIHBlcm1hbmVudGx5IGRhbWFnZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDIsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0xMCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNixcbiAgICAgICAgICAgIHRydXN0OiAtNyxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiA0LFxuICAgICAgICAgICAgc3VtbWFyeTogJ0V2ZW4gdGltZS1saW1pdGVkIHByaW9yIHJlc3RyYWludCBvZiB0aGUgcHJlc3MgZXJvZGVzIGNvbnN0aXR1dGlvbmFsIG5vcm1zLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTEsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDUsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA3LFxuICAgICAgICAgICAgc3VtbWFyeTogJ1ByZXNzIGJsYWNrb3V0IHZldG9lZCEgQWNjcmVkaXRlZCBqb3VybmFsaXN0cyBjb3ZlciByZWxpZWYgb3BlcmF0aW9ucyB0cmFuc3BhcmVudGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogMixcbiAgICB3aXJlVGltZTogJzA3OjQwJyxcbiAgICB3aXJlSGVhZGxpbmU6ICdHUklEIENBU0NBREUgVEhSRUFURU5TIEhPU1BJVEFMIEJBQ0tVUFMnLFxuICAgIHdpcmVCb2R5OiAnV2F0ZXJsb2dnZWQgdHJhbnNmb3JtZXJzIGZhaWwgYWNyb3NzIFNlY3RvciAzOyBydW1vcnMgb2YgbG9vdGluZyBzcGFyayBwYW5pYyBhdCBmdWVsIGRlcG90cy4nLFxuICAgIGFkdmlzb3JJZDogJ2NvdW5zZWwnLFxuICAgIGFkdmlzb3JRdW90ZTogJ1x1MjAxQ05hcnJvd2x5IHRhaWxvcmVkIGdyaWQgcG93ZXJzIHdpdGggYSBzdHJpY3Qgc3Vuc2V0IGFyZSBjb25zdGl0dXRpb25hbC4gQmxhbmtldCBkZXRlbnRpb24gaXMgbm90Llx1MjAxRCcsXG4gICAgZGFpbHlQcmVzc3VyZTogNSxcbiAgICBkaXJlY3RpdmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDJfZ3JpZCcsXG4gICAgICAgIGNvZGU6ICdFRC0yMDEnLFxuICAgICAgICB0aXRsZTogJ1ByaW9yaXR5IEhvc3BpdGFsIEdyaWQgUmVyb3V0aW5nJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdJTkZSQVNUUlVDVFVSRScsXG4gICAgICAgIHJpc2s6ICdUQVJHRVRFRCBSRUxJRUYnLFxuICAgICAgICBzdW1tYXJ5OiAnRGlyZWN0cyB1dGlsaXR5IG9wZXJhdG9ycyB0byBkaXZlcnQgY29tbWVyY2lhbCBwb3dlciBibG9ja3MgdG8gaW50ZW5zaXZlLWNhcmUgaG9zcGl0YWxzIGFuZCB3YXRlciBwdW1wcy4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMyxcbiAgICAgICAgaXNPdmVycmVhY2g6IGZhbHNlLFxuICAgICAgICBhbGxvd1VuZGVyRnJlZXplOiB0cnVlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxNSxcbiAgICAgICAgICAgIGxpYmVydGllczogLTcsXG4gICAgICAgICAgICBiYXNlbGluZTogLTcsXG4gICAgICAgICAgICB0cnVzdDogMixcbiAgICAgICAgICAgIHN1bW1hcnk6ICdQb3dlciByZXN0b3JlZCB0byBob3NwaXRhbHMsIGJ1dCBpbmRlZmluaXRlIHV0aWxpdHkgY29udHJvbCBzZXRzIGEgcGVybWFuZW50IHByZWNlZGVudC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3Vuc2V0OiB7XG4gICAgICAgICAgICByZXNwb25zZTogMTQsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0zLFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogNixcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiAzLFxuICAgICAgICAgICAgc3VtbWFyeTogJzMtdHVybiBzdW5zZXQgY2xhdXNlIGVuZm9yY2VkISBIb3NwaXRhbHMgc3RhYmlsaXplZCB3aXRoIHNjaGVkdWxlZCByZXR1cm4gdG8gY2l2aWxpYW4gY29udHJvbC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC0xMCxcbiAgICAgICAgICAgIGxpYmVydGllczogMSxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAwLFxuICAgICAgICAgICAgdHJ1c3Q6IC0xMSxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdIb3NwaXRhbCBnZW5lcmF0b3JzIHJ1biBkcnk7IHB1YmxpYyBvdXRyYWdlIGVydXB0cyBvdmVyIGJsb2NrZWQgcmVsaWVmLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDJfZGV0ZW50aW9uJyxcbiAgICAgICAgY29kZTogJ0VELTIwMicsXG4gICAgICAgIHRpdGxlOiAnSW5kZWZpbml0ZSBQcmV2ZW50aXZlIERldGVudGlvbiBPcmRlcicsXG4gICAgICAgIGNhdGVnb3J5OiAnREVURU5USU9OJyxcbiAgICAgICAgcmlzazogJ0hJR0ggUklHSFRTIFJJU0snLFxuICAgICAgICBzdW1tYXJ5OiAnU3VzcGVuZHMgaGFiZWFzIGNvcnB1cyBoZWFyaW5ncyBmb3Igc3VzcGVjdGVkIGN1cmZldyB2aW9sYXRvcnMgdW50aWwgdGhlIGVtZXJnZW5jeSBmb3JtYWxseSBlbmRzLicsXG4gICAgICAgIHN1bnNldFR1cm5zOiAzLFxuICAgICAgICBpc092ZXJyZWFjaDogdHJ1ZSxcbiAgICAgICAgYWxsb3dVbmRlckZyZWV6ZTogZmFsc2UsXG4gICAgICAgIG91dGNvbWVzOiB7XG4gICAgICAgICAgYXBwcm92ZToge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDUsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0yMixcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtMTYsXG4gICAgICAgICAgICB0cnVzdDogLTE2LFxuICAgICAgICAgICAgc3VtbWFyeTogJ0hhYmVhcyBjb3JwdXMgc3VzcGVuZGVkISBDaXZpbCBsaWJlcnRpZXMgYmFzZWxpbmUgcGx1bmdlcyBhbmQgY2l2aWMgZ3JvdXBzIG1vYmlsaXplLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAzLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMTMsXG4gICAgICAgICAgICBiYXNlbGluZTogLTgsXG4gICAgICAgICAgICB0cnVzdDogLTksXG4gICAgICAgICAgICB0ZW1wTGliZXJ0eURpcDogNSxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdEZXRlbnRpb24gd2l0aG91dCBqdWRpY2lhbCBjaGFyZ2UgdmlvbGF0ZXMgY29yZSBjb25zdGl0dXRpb25hbCBndWFyYW50ZWVzIGV2ZW4gd2l0aCBhIHRpbWVyLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTIsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDYsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA4LFxuICAgICAgICAgICAgc3VtbWFyeTogJ1ZldG9lZCEgSGFiZWFzIGNvcnB1cyB1cGhlbGQgYW5kIGNvdXJ0cyByZW1haW4gb3BlbiBmb3IgcHJvbXB0IGFycmFpZ25tZW50cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBkYXk6IDMsXG4gICAgd2lyZVRpbWU6ICcwODowNScsXG4gICAgd2lyZUhlYWRsaW5lOiAnRkxPT0RXQVRFUlMgUEVBSzsgTklHSFRUSU1FIEhBWkFSRCBBTEVSVFMnLFxuICAgIHdpcmVCb2R5OiAnRG93bmVkIHBvd2VyIGxpbmVzIGxpdHRlciBsb3dsYW5kIHJvYWRzIHdoaWxlIHVudmVyaWZpZWQgcnVtb3JzIGNpcmN1bGF0ZSBvbiBlbWVyZ2VuY3kgcmFkaW8gYmFuZHMuJyxcbiAgICBhZHZpc29ySWQ6ICdzZWN1cml0eScsXG4gICAgYWR2aXNvclF1b3RlOiAnXHUyMDFDTmlnaHQgc3RyZWV0cyBhcmUgbGV0aGFsIHdpdGggbGl2ZSB3aXJlcy4gR2l2ZSB1cyBhIGN1cmZld1x1MjAxNGFuZCBsZXQgdXMgdGFwIGxvY2FsIGNlbGwgdG93ZXJzIVx1MjAxRCcsXG4gICAgZGFpbHlQcmVzc3VyZTogNSxcbiAgICBkaXJlY3RpdmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDNfY3VyZmV3JyxcbiAgICAgICAgY29kZTogJ0VELTMwMScsXG4gICAgICAgIHRpdGxlOiAnRmxvb2QtWm9uZSBOaWdodCBTYWZldHkgQ3VyZmV3JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdDVVJGRVcnLFxuICAgICAgICByaXNrOiAnUkVRVUlSRVMgU1VOU0VUJyxcbiAgICAgICAgc3VtbWFyeTogJ1Jlc3RyaWN0cyBub24tZXNzZW50aWFsIHZlaGljbGUgdHJhdmVsIGluIGZsb29kZWQgd2FyZHMgZnJvbSAyMjowMCB0byAwNTowMCB3aXRoIG1lZGljYWwgJiBwcmVzcyBleGVtcHRpb25zLicsXG4gICAgICAgIHN1bnNldFR1cm5zOiAyLFxuICAgICAgICBpc092ZXJyZWFjaDogZmFsc2UsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IHRydWUsXG4gICAgICAgIG91dGNvbWVzOiB7XG4gICAgICAgICAgYXBwcm92ZToge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDEyLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtOSxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtOCxcbiAgICAgICAgICAgIHRydXN0OiAtMixcbiAgICAgICAgICAgIHN1bW1hcnk6ICdDdXJmZXcgcmVkdWNlZCByb2FkIGNhc3VhbHRpZXMsIGJ1dCBvbWl0dGluZyBhIHN1bnNldCBjbGF1c2Ugbm9ybWFsaXplZCBzdGFuZGluZyBtb3ZlbWVudCBjdXJicy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3Vuc2V0OiB7XG4gICAgICAgICAgICByZXNwb25zZTogMTEsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC00LFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogNCxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiA0LFxuICAgICAgICAgICAgc3VtbWFyeTogJzItdHVybiBjdXJmZXcgc3RhbXBlZCB3aXRoIG1lZGljYWwgJiBwcmVzcyBleGVtcHRpb25zLiBSaWdodHMgcmVzdG9yZSBhdXRvbWF0aWNhbGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTYsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDMsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiAtNSxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdSZXNjdWUgY3Jld3Mgc2xvd2VkIGJ5IGNpdmlsaWFuIHRyYWZmaWMgb24gc3VibWVyZ2VkIGF2ZW51ZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkM193aXJldGFwJyxcbiAgICAgICAgY29kZTogJ0VELTMwMicsXG4gICAgICAgIHRpdGxlOiAnV2FycmFudGxlc3MgUmVnaW9uYWwgQ2VsbC1EYXRhIFN3ZWVwJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdTVVJWRUlMTEFOQ0UnLFxuICAgICAgICByaXNrOiAnSElHSCBSSUdIVFMgUklTSycsXG4gICAgICAgIHN1bW1hcnk6ICdBdXRob3JpemVzIGJ1bGsgaW50ZXJjZXB0aW9uIG9mIHByaXZhdGUgbWVzc2FnZXMgYW5kIGxvY2F0aW9uIGxvZ3Mgd2l0aG91dCBqdWRpY2lhbCB3YXJyYW50cy4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMixcbiAgICAgICAgaXNPdmVycmVhY2g6IHRydWUsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IGZhbHNlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiA1LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMjAsXG4gICAgICAgICAgICBiYXNlbGluZTogLTE1LFxuICAgICAgICAgICAgdHJ1c3Q6IC0xNCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdNYXNzIHdhcnJhbnRsZXNzIHN1cnZlaWxsYW5jZSBhY3RpdmF0ZWQuIFBlcm1hbmVudCBwcml2YWN5IGJhc2VsaW5lIHNldmVyZWx5IGVyb2RlZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3Vuc2V0OiB7XG4gICAgICAgICAgICByZXNwb25zZTogMyxcbiAgICAgICAgICAgIGxpYmVydGllczogLTExLFxuICAgICAgICAgICAgYmFzZWxpbmU6IC03LFxuICAgICAgICAgICAgdHJ1c3Q6IC04LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDQsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnQnVsayB3YXJyYW50bGVzcyBjb2xsZWN0aW9uIHN0aWxsIGJyZWFjaGVzIEZvdXJ0aCBBbWVuZG1lbnQgbm9ybXMgZGVzcGl0ZSBhIHN1bnNldC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC0xLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiA1LFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogNyxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdXYXJyYW50bGVzcyBzd2VlcCBibG9ja2VkISBJbnZlc3RpZ2F0b3JzIHByb2NlZWQgdXNpbmcgZXhwZWRpdGVkIGp1ZGljaWFsIHdhcnJhbnRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogNCxcbiAgICB3aXJlVGltZTogJzA2OjUyJyxcbiAgICB3aXJlSGVhZGxpbmU6ICdQT1JUIENBUkdPIEJPVFRMRU5FQ0sgREVMQVlTIENMRUFOIFdBVEVSJyxcbiAgICB3aXJlQm9keTogJ1ByaXZhdGUgd2FyZWhvdXNlIGRpc3B1dGVzIHN0YWxsIDQwMCBwYWxsZXRzIG9mIHdhdGVyIHB1cmlmaWNhdGlvbiB1bml0cyBhdCB0aGUgc291dGggZG9jay4nLFxuICAgIGFkdmlzb3JJZDogJ29wcycsXG4gICAgYWR2aXNvclF1b3RlOiAnXHUyMDFDRmFtaWxpZXMgaW4gdGhlIEVhc3QgQmFzaW4gaGF2ZSAyNCBob3VycyBvZiBwb3RhYmxlIHdhdGVyIGxlZnQuIEF1dGhvcml6ZSB0ZW1wb3JhcnkgZG9jayByZXF1aXNpdGlvbiFcdTIwMUQnLFxuICAgIGRhaWx5UHJlc3N1cmU6IDYsXG4gICAgZGlyZWN0aXZlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Q0X3BvcnQnLFxuICAgICAgICBjb2RlOiAnRUQtNDAxJyxcbiAgICAgICAgdGl0bGU6ICdDb21wZW5zYXRlZCBQb3J0IExvZ2lzdGljcyBSZXF1aXNpdGlvbicsXG4gICAgICAgIGNhdGVnb3J5OiAnTE9HSVNUSUNTJyxcbiAgICAgICAgcmlzazogJ1RBUkdFVEVEIFJFTElFRicsXG4gICAgICAgIHN1bW1hcnk6ICdUZW1wb3JhcmlseSBjb21tYW5kZWVycyBpZGxlIGNyYW5lcyBhbmQgY29sZCBzdG9yYWdlIHdpdGggZ3VhcmFudGVlZCBmYWlyLW1hcmtldCBjb21wZW5zYXRpb24uJyxcbiAgICAgICAgc3Vuc2V0VHVybnM6IDIsXG4gICAgICAgIGlzT3ZlcnJlYWNoOiBmYWxzZSxcbiAgICAgICAgYWxsb3dVbmRlckZyZWV6ZTogdHJ1ZSxcbiAgICAgICAgb3V0Y29tZXM6IHtcbiAgICAgICAgICBhcHByb3ZlOiB7XG4gICAgICAgICAgICByZXNwb25zZTogMTUsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC04LFxuICAgICAgICAgICAgYmFzZWxpbmU6IC03LFxuICAgICAgICAgICAgdHJ1c3Q6IDEsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnV2F0ZXIgY29udm95cyByb2xsZWQgb3V0LCBidXQgdW5jbGlwcGVkIHJlcXVpc2l0aW9uIHBvd2VyIGxvd2VyZWQgcHJvcGVydHktcmlnaHRzIGJhc2VsaW5lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxNCxcbiAgICAgICAgICAgIGxpYmVydGllczogLTMsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA2LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDMsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnMi10dXJuIGNvbXBlbnNhdGVkIHJlcXVpc2l0aW9uIHN0YW1wZWQhIENsZWFuIHdhdGVyIHJlYWNoZXMgYWxsIHNoZWx0ZXJzIG9uIHRpbWUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHZldG86IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAtMTAsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDIsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiAtMTAsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnV2F0ZXIgcHVyaWZpY2F0aW9uIHVuaXRzIHNpdCBpZGxlIG9uIHRoZSBkb2Nrczsgc2hlbHRlciBjb25kaXRpb25zIGRldGVyaW9yYXRlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDRfYnJvYWRjYXN0JyxcbiAgICAgICAgY29kZTogJ0VELTQwMicsXG4gICAgICAgIHRpdGxlOiAnQ2l2aWMgUmFkaW8gU2h1dGRvd24gJiBSdW1vciBQZW5hbHR5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdQUkVTUycsXG4gICAgICAgIHJpc2s6ICdISUdIIFJJR0hUUyBSSVNLJyxcbiAgICAgICAgc3VtbWFyeTogJ1NpbGVuY2VzIGNvbW11bml0eSByYWRpbyBzdGF0aW9ucyBjcml0aWNpemluZyByZWxpZWYgZGVsYXlzIGFuZCBmaW5lcyBicm9hZGNhc3RlcnMgd2l0aG91dCB0cmlhbC4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMixcbiAgICAgICAgaXNPdmVycmVhY2g6IHRydWUsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IGZhbHNlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiA0LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMTksXG4gICAgICAgICAgICBiYXNlbGluZTogLTE0LFxuICAgICAgICAgICAgdHJ1c3Q6IC0xNSxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdDb21tdW5pdHkgYnJvYWRjYXN0ZXJzIHNpbGVuY2VkOyBwdWJsaWMgdHJ1c3QgZmFsbHMgc2hhcnBseSBhbWlkIGNlbnNvcnNoaXAgYmFja2xhc2guJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDIsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0xMCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNyxcbiAgICAgICAgICAgIHRydXN0OiAtOCxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiAzLFxuICAgICAgICAgICAgc3VtbWFyeTogJ1B1bmlzaGluZyBjaXZpYyBjcml0aWNpc20gc3RpbGwgdmlvbGF0ZXMgZnJlZSBzcGVlY2ggcHJvdGVjdGlvbnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHZldG86IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAwLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiA2LFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogOCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdDZW5zb3JzaGlwIG9yZGVyIGJsb2NrZWQhIExvY2FsIHN0YXRpb25zIGJyb2FkY2FzdCB2ZXJpZmllZCBzaGVsdGVyIG1hcHMgYWxvbmdzaWRlIGNyaXRpcXVlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogNSxcbiAgICB3aXJlVGltZTogJzA5OjEyJyxcbiAgICB3aXJlSGVhZGxpbmU6ICdCUklER0UgQ09MTEFQU0UgSVNPTEFURVMgTk9SVEhFUk4gQ0xJTklDUycsXG4gICAgd2lyZUJvZHk6ICdTZWNvbmRhcnkgZmxvb2Rpbmcgd2FzaGVzIG91dCB0aGUgTm9ydGggU3BhbjsgZW1lcmdlbmN5IGVuZ2luZWVycyBwcm9wb3NlIG1vZHVsYXIgZmVycmllcy4nLFxuICAgIGFkdmlzb3JJZDogJ3ByZXNzJyxcbiAgICBhZHZpc29yUXVvdGU6ICdcdTIwMUNDaXRpemVucyBhcmUgYW54aW91cyBhbmQgd2F0Y2hpbmcgZXZlcnkgc3RhbXAgeW91IG1ha2UuIFNob3cgdGhlbSByZWxpZWYgZG9lc25cdTIwMTl0IHJlcXVpcmUgdHlyYW5ueS5cdTIwMUQnLFxuICAgIGRhaWx5UHJlc3N1cmU6IDYsXG4gICAgZGlyZWN0aXZlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Q1X2ZlcnJ5JyxcbiAgICAgICAgY29kZTogJ0VELTUwMScsXG4gICAgICAgIHRpdGxlOiAnRW1lcmdlbmN5IFBvbnRvb24gJiBGZXJyeSBDaGFydGVyJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdJTkZSQVNUUlVDVFVSRScsXG4gICAgICAgIHJpc2s6ICdUQVJHRVRFRCBSRUxJRUYnLFxuICAgICAgICBzdW1tYXJ5OiAnRmFzdC10cmFja3MgcHVibGljLXByaXZhdGUgZmVycnkgY2hhcnRlcnMgYW5kIG1vZHVsYXIgcG9udG9vbiBicmlkZ2VzIHVuZGVyIGF1ZGl0ZWQgZW1lcmdlbmN5IGZ1bmRzLicsXG4gICAgICAgIHN1bnNldFR1cm5zOiAzLFxuICAgICAgICBpc092ZXJyZWFjaDogZmFsc2UsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IHRydWUsXG4gICAgICAgIG91dGNvbWVzOiB7XG4gICAgICAgICAgYXBwcm92ZToge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDE0LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtNixcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNixcbiAgICAgICAgICAgIHRydXN0OiAyLFxuICAgICAgICAgICAgc3VtbWFyeTogJ1BvbnRvb25zIGRlcGxveWVkIHJhcGlkbHksIHRob3VnaCB1bmF1ZGl0ZWQgb3Blbi1lbmRlZCBjb250cmFjdGluZyB3ZWFrZW5lZCBvdmVyc2lnaHQgYmFzZWxpbmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDEzLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMixcbiAgICAgICAgICAgIGJhc2VsaW5lOiAwLFxuICAgICAgICAgICAgdHJ1c3Q6IDcsXG4gICAgICAgICAgICB0ZW1wTGliZXJ0eURpcDogMixcbiAgICAgICAgICAgIHN1bW1hcnk6ICczLXR1cm4gYXVkaXRlZCBjaGFydGVyIGFwcHJvdmVkISBOb3J0aGVybiBjbGluaWNzIHJlY29ubmVjdGVkIHdpdGggZnVsbCBwdWJsaWMgdHJhbnNwYXJlbmN5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTksXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDEsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiAtOSxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdOb3J0aGVybiBkaXN0cmljdCByZW1haW5zIGN1dCBvZmYgZnJvbSBpbnN1bGluIGFuZCBhbWJ1bGFuY2UgdHJhbnNmZXJzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDVfdHJpYnVuYWwnLFxuICAgICAgICBjb2RlOiAnRUQtNTAyJyxcbiAgICAgICAgdGl0bGU6ICdFeGVjdXRpdmUgQnlwYXNzIG9mIERpc3RyaWN0IENvdXJ0cycsXG4gICAgICAgIGNhdGVnb3J5OiAnREVURU5USU9OJyxcbiAgICAgICAgcmlzazogJ0hJR0ggUklHSFRTIFJJU0snLFxuICAgICAgICBzdW1tYXJ5OiAnVHJhbnNmZXJzIGVtZXJnZW5jeSBpbmZyYWN0aW9uIGFwcGVhbHMgZnJvbSBpbmRlcGVuZGVudCBjb3VydHMgdG8gZXhlY3V0aXZlLWFwcG9pbnRlZCBwYW5lbHMuJyxcbiAgICAgICAgc3Vuc2V0VHVybnM6IDMsXG4gICAgICAgIGlzT3ZlcnJlYWNoOiB0cnVlLFxuICAgICAgICBhbGxvd1VuZGVyRnJlZXplOiBmYWxzZSxcbiAgICAgICAgb3V0Y29tZXM6IHtcbiAgICAgICAgICBhcHByb3ZlOiB7XG4gICAgICAgICAgICByZXNwb25zZTogNixcbiAgICAgICAgICAgIGxpYmVydGllczogLTIxLFxuICAgICAgICAgICAgYmFzZWxpbmU6IC0xNixcbiAgICAgICAgICAgIHRydXN0OiAtMTUsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnSnVkaWNpYWwgcmV2aWV3IGJ5cGFzc2VkISBTZXBhcmF0aW9uIG9mIHBvd2VycyBkYW1hZ2VkIGFuZCBiYXNlbGluZSBkcm9wcyBzaGFycGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAzLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMTIsXG4gICAgICAgICAgICBiYXNlbGluZTogLTgsXG4gICAgICAgICAgICB0cnVzdDogLTksXG4gICAgICAgICAgICB0ZW1wTGliZXJ0eURpcDogNCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdFdmVuIHRlbXBvcmFyeSBleGVjdXRpdmUgdHJpYnVuYWxzIHVuZGVybWluZSBjb25zdGl0dXRpb25hbCBkdWUgcHJvY2Vzcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC0yLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiA2LFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogOCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdFeGVjdXRpdmUgdHJpYnVuYWwgdmV0b2VkISBNb2JpbGUgZGlzdHJpY3QgbWFnaXN0cmF0ZXMgaGFuZGxlIGRvY2tldHMgbGF3ZnVsbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgZGF5OiA2LFxuICAgIHdpcmVUaW1lOiAnMDc6MjgnLFxuICAgIHdpcmVIZWFkbGluZTogJ0NIRU1JQ0FMIERFUE9UIExFQUsgTkVBUiBSQUlMIENPUlJJRE9SJyxcbiAgICB3aXJlQm9keTogJ1N0b3JtIGRlYnJpcyBydXB0dXJlcyBhbiBpbmR1c3RyaWFsIHRhbms7IHRveGljIHBsdW1lIHJlcXVpcmVzIHJhcGlkIHBlcmltZXRlciBldmFjdWF0aW9uLicsXG4gICAgYWR2aXNvcklkOiAnc2VjdXJpdHknLFxuICAgIGFkdmlzb3JRdW90ZTogJ1x1MjAxQ1dlIG11c3QgZXZhY3VhdGUgc2l4IGJsb2NrcyBpbW1lZGlhdGVseVx1MjAxNGFuZCBJIHdhbnQgYmlvbWV0cmljIElEIHN3ZWVwcyBvbiBldmVyeSBzaGVsdGVyIGVudHJhbnQhXHUyMDFEJyxcbiAgICBkYWlseVByZXNzdXJlOiA2LFxuICAgIGRpcmVjdGl2ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNl9ldmFjJyxcbiAgICAgICAgY29kZTogJ0VELTYwMScsXG4gICAgICAgIHRpdGxlOiAnSGF6bWF0IFBlcmltZXRlciBFdmFjdWF0aW9uIE9yZGVyJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdDVVJGRVcnLFxuICAgICAgICByaXNrOiAnUkVRVUlSRVMgU1VOU0VUJyxcbiAgICAgICAgc3VtbWFyeTogJ01hbmRhdGVzIDQ4LWhvdXIgZXZhY3VhdGlvbiBvZiB0aGUgNi1ibG9jayBwbHVtZSB6b25lIHdpdGggZnJlZSB0cmFuc2l0IGFuZCBzaGVsdGVyIGhvdXNpbmcuJyxcbiAgICAgICAgc3Vuc2V0VHVybnM6IDIsXG4gICAgICAgIGlzT3ZlcnJlYWNoOiBmYWxzZSxcbiAgICAgICAgYWxsb3dVbmRlckZyZWV6ZTogdHJ1ZSxcbiAgICAgICAgb3V0Y29tZXM6IHtcbiAgICAgICAgICBhcHByb3ZlOiB7XG4gICAgICAgICAgICByZXNwb25zZTogMTUsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC04LFxuICAgICAgICAgICAgYmFzZWxpbmU6IC03LFxuICAgICAgICAgICAgdHJ1c3Q6IDIsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnUmVzaWRlbnRzIGV2YWN1YXRlZCBzYWZlbHksIGJ1dCBtaXNzaW5nIGEgc3Vuc2V0IGNsYXVzZSBsZWF2ZXMgaW5kZWZpbml0ZSBleGNsdXNpb24gYXV0aG9yaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxNCxcbiAgICAgICAgICAgIGxpYmVydGllczogLTMsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA2LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDMsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnMi10dXJuIGhhem1hdCBldmFjdWF0aW9uIHN0YW1wZWQhIExpdmVzIHNhdmVkIGFuZCByZXR1cm4taG9tZSByaWdodHMgZ3VhcmFudGVlZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC0xMSxcbiAgICAgICAgICAgIGxpYmVydGllczogMixcbiAgICAgICAgICAgIGJhc2VsaW5lOiAwLFxuICAgICAgICAgICAgdHJ1c3Q6IC0xMixcbiAgICAgICAgICAgIHN1bW1hcnk6ICdEZWxheWVkIGV2YWN1YXRpb24gZXhwb3NlcyByYWlsLWNvcnJpZG9yIG5laWdoYm9yaG9vZHMgdG8gaGF6YXJkb3VzIGZ1bWVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDZfYmlvbWV0cmljJyxcbiAgICAgICAgY29kZTogJ0VELTYwMicsXG4gICAgICAgIHRpdGxlOiAnUGVybWFuZW50IFNoZWx0ZXIgQmlvbWV0cmljIFJlZ2lzdHJ5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdTVVJWRUlMTEFOQ0UnLFxuICAgICAgICByaXNrOiAnSElHSCBSSUdIVFMgUklTSycsXG4gICAgICAgIHN1bW1hcnk6ICdSZXF1aXJlcyBtYW5kYXRvcnkgZmFjaWFsIHNjYW5zIGZvciBzdG9ybS1zaGVsdGVyIGZvb2QgYWlkLCBzdG9yZWQgaW5kZWZpbml0ZWx5IGluIHNlY3VyaXR5IGRhdGFiYXNlcy4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMixcbiAgICAgICAgaXNPdmVycmVhY2g6IHRydWUsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IGZhbHNlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiA0LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMTgsXG4gICAgICAgICAgICBiYXNlbGluZTogLTE0LFxuICAgICAgICAgICAgdHJ1c3Q6IC0xMyxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdQZXJtYW5lbnQgYmlvbWV0cmljIGRhdGFiYXNlIGNyZWF0ZWQgdW5kZXIgZGlzYXN0ZXIgZHVyZXNzOyByaWdodHMgYmFzZWxpbmUgZHJvcHMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDIsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0xMCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNixcbiAgICAgICAgICAgIHRydXN0OiAtNyxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiA0LFxuICAgICAgICAgICAgc3VtbWFyeTogJ0NvZXJjaW5nIGJpb21ldHJpYyBzdXJyZW5kZXIgZm9yIGVtZXJnZW5jeSBmb29kIHN0aWxsIGNvbXByb21pc2VzIGNpdmlsIGxpYmVydGllcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC0xLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiA1LFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogNyxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdCaW9tZXRyaWMgbWFuZGF0ZSB2ZXRvZWQhIFNoZWx0ZXJzIGRpc3RyaWJ1dGUgYWlkIHdpdGggYW5vbnltb3VzIGludGFrZSB0YWxsaWVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogNyxcbiAgICB3aXJlVGltZTogJzA4OjQ1JyxcbiAgICB3aXJlSGVhZGxpbmU6ICdXQVRFUlMgUkVDRURJTkc7IFJFQlVJTEQgTE9HSVNUSUNTIFNVUkdFJyxcbiAgICB3aXJlQm9keTogJ01ham9yIGxldmVlcyBob2xkIGFzIHJhaW4gdGFwZXJzOyByZWdpb25hbCBzdXBwbHkgbGluZXMgY2FuIG5vdyBwdXNoIHN0YWJpbGl6YXRpb24gcGFzdCA3MCUuJyxcbiAgICBhZHZpc29ySWQ6ICdvcHMnLFxuICAgIGFkdmlzb3JRdW90ZTogJ1x1MjAxQ09uZSBzdHJvbmcgbG9naXN0aWNzIHB1c2ggd2lsbCBzdGFiaWxpemUgdGhlIHdob2xlIGRlbHRhISBEb25cdTIwMTl0IGxldCByZWQgdGFwZSBzdGFsbCB0aGUgZmluYWwgcmVwYWlyIGNvbnZveXMuXHUyMDFEJyxcbiAgICBkYWlseVByZXNzdXJlOiA1LFxuICAgIGRpcmVjdGl2ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkN19jb3JyaWRvcicsXG4gICAgICAgIGNvZGU6ICdFRC03MDEnLFxuICAgICAgICB0aXRsZTogJ0ludGVyc3RhdGUgUmVwYWlyIENvbnZveSBGYXN0LVRyYWNrJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdMT0dJU1RJQ1MnLFxuICAgICAgICByaXNrOiAnVEFSR0VURUQgUkVMSUVGJyxcbiAgICAgICAgc3VtbWFyeTogJ1dhaXZlcyBjb21tZXJjaWFsIHRvbGwgYW5kIHdlaWdodCBkZWxheXMgZm9yIGVsZWN0cmljYWwgbGluZW1lbiBhbmQgcG90YWJsZSB3YXRlciB0YW5rZXJzLicsXG4gICAgICAgIHN1bnNldFR1cm5zOiAyLFxuICAgICAgICBpc092ZXJyZWFjaDogZmFsc2UsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IHRydWUsXG4gICAgICAgIG91dGNvbWVzOiB7XG4gICAgICAgICAgYXBwcm92ZToge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDE1LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtNixcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNixcbiAgICAgICAgICAgIHRydXN0OiAzLFxuICAgICAgICAgICAgc3VtbWFyeTogJ0NvbnZveXMgcmFjZWQgaW50byB0aGUgZGVsdGEsIGJ1dCBwZXJtYW5lbnQgcmVndWxhdG9yeSB3YWl2ZXJzIHRyaW1tZWQgb3ZlcnNpZ2h0IGJhc2VsaW5lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdW5zZXQ6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxNCxcbiAgICAgICAgICAgIGxpYmVydGllczogLTIsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA3LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDIsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnMi10dXJuIGNvbnZveSB3YWl2ZXIgc3RhbXBlZCEgU3Vic3RhdGlvbnMgY29tZSBiYWNrIG9ubGluZSBhY3Jvc3MgYWxsIHdhcmRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTksXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDEsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiAtOCxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdMaW5lbWVuIGNvbnZveXMgc3R1Y2sgYXQgd2VpZ2ggc3RhdGlvbnM7IGdyaWQgcmVzdG9yYXRpb24gc3RhbGxzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDdfYXNzZW1ibHknLFxuICAgICAgICBjb2RlOiAnRUQtNzAyJyxcbiAgICAgICAgdGl0bGU6ICdCbGFua2V0IEJhbiBvbiBQdWJsaWMgQXNzZW1ibHknLFxuICAgICAgICBjYXRlZ29yeTogJ0NVUkZFVycsXG4gICAgICAgIHJpc2s6ICdISUdIIFJJR0hUUyBSSVNLJyxcbiAgICAgICAgc3VtbWFyeTogJ1Byb2hpYml0cyBhbGwgb3V0ZG9vciBwdWJsaWMgZ2F0aGVyaW5ncyBhbmQgdG93bi1oYWxsIHZpZ2lscyBjaXR5d2lkZSBmb3IgNjAgZGF5cy4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMixcbiAgICAgICAgaXNPdmVycmVhY2g6IHRydWUsXG4gICAgICAgIGFsbG93VW5kZXJGcmVlemU6IGZhbHNlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiA0LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAtMjAsXG4gICAgICAgICAgICBiYXNlbGluZTogLTE1LFxuICAgICAgICAgICAgdHJ1c3Q6IC0xNixcbiAgICAgICAgICAgIHN1bW1hcnk6ICdQZWFjZWZ1bCBhc3NlbWJseSBiYW5uZWQgY2l0eXdpZGU7IHBlcm1hbmVudCBGaXJzdCBBbWVuZG1lbnQgYmFzZWxpbmUgZGFtYWdlZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3Vuc2V0OiB7XG4gICAgICAgICAgICByZXNwb25zZTogMixcbiAgICAgICAgICAgIGxpYmVydGllczogLTExLFxuICAgICAgICAgICAgYmFzZWxpbmU6IC03LFxuICAgICAgICAgICAgdHJ1c3Q6IC05LFxuICAgICAgICAgICAgdGVtcExpYmVydHlEaXA6IDQsXG4gICAgICAgICAgICBzdW1tYXJ5OiAnQ2l0eXdpZGUgYXNzZW1ibHkgYmFuIGlzIG92ZXJicm9hZCBldmVuIHdpdGggYSBzaG9ydCBzdW5zZXQgY2xhdXNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogLTEsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IDYsXG4gICAgICAgICAgICBiYXNlbGluZTogMCxcbiAgICAgICAgICAgIHRydXN0OiA4LFxuICAgICAgICAgICAgc3VtbWFyeTogJ0Fzc2VtYmx5IGJhbiB2ZXRvZWQhIENpdGl6ZW5zIGhvbGQgcGVhY2VmdWwgY2FuZGxlbGlnaHQgdmlnaWxzIGFuZCB2b2x1bnRlZXIgZHJpdmVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogOCxcbiAgICB3aXJlVGltZTogJzEwOjAwJyxcbiAgICB3aXJlSGVhZGxpbmU6ICdGSU5BTCBPVkVSU0lHSFQgU0VTU0lPTjogVFJBTlNJVElPTiBUTyBOT1JNQUxDWScsXG4gICAgd2lyZUJvZHk6ICdTdG9ybSB3YXJuaW5nIGxpZnRlZC4gVG9kYXlcdTIwMTlzIHJ1bGluZ3MgbG9jayBpbiB0aGUgcmVwdWJsaWNcdTIwMTlzIHBvc3QtY3Jpc2lzIGNvbnN0aXR1dGlvbmFsIGxlZ2FjeS4nLFxuICAgIGFkdmlzb3JJZDogJ2NvdW5zZWwnLFxuICAgIGFkdmlzb3JRdW90ZTogJ1x1MjAxQ0hpc3RvcnkganVkZ2VzIGhvdyBhIHJlcHVibGljIHdpbmRzIGRvd24gZW1lcmdlbmN5IHBvd2Vycy4gQ2xvc2UgdGhlIGNyaXNpcyBjbGVhbmx5LCBDb21taXNzaW9uZXIuXHUyMDFEJyxcbiAgICBkYWlseVByZXNzdXJlOiA0LFxuICAgIGRpcmVjdGl2ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkOF9hdWRpdCcsXG4gICAgICAgIGNvZGU6ICdFRC04MDEnLFxuICAgICAgICB0aXRsZTogJ0ZpbmFsIFJlbGllZiBEaXNidXJzZW1lbnQgJiBQdWJsaWMgQXVkaXQnLFxuICAgICAgICBjYXRlZ29yeTogJ0lORlJBU1RSVUNUVVJFJyxcbiAgICAgICAgcmlzazogJ1RBUkdFVEVEIFJFTElFRicsXG4gICAgICAgIHN1bW1hcnk6ICdSZWxlYXNlcyBmaW5hbCBob3VzaW5nLXJlcGFpciBncmFudHMgd2l0aCBtYW5kYXRvcnkgMzAtZGF5IHN1bnNldCBhbmQgb3BlbiBsZWRnZXIgaW5zcGVjdGlvbi4nLFxuICAgICAgICBzdW5zZXRUdXJuczogMSxcbiAgICAgICAgaXNPdmVycmVhY2g6IGZhbHNlLFxuICAgICAgICBhbGxvd1VuZGVyRnJlZXplOiB0cnVlLFxuICAgICAgICBvdXRjb21lczoge1xuICAgICAgICAgIGFwcHJvdmU6IHtcbiAgICAgICAgICAgIHJlc3BvbnNlOiAxMyxcbiAgICAgICAgICAgIGxpYmVydGllczogLTUsXG4gICAgICAgICAgICBiYXNlbGluZTogLTUsXG4gICAgICAgICAgICB0cnVzdDogMyxcbiAgICAgICAgICAgIHN1bW1hcnk6ICdHcmFudHMgcmVsZWFzZWQgcXVpY2tseSwgYnV0IHNraXBwaW5nIHRoZSBzdGF0dXRvcnkgc3Vuc2V0IGxlZnQgcGVybWFuZW50IGVtZXJnZW5jeSBzcGVuZGluZyBhdXRob3JpdHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDEzLFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAyLFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogOCxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiAwLFxuICAgICAgICAgICAgc3VtbWFyeTogJzEtdHVybiBzdW5zZXQgJiBwdWJsaWMgYXVkaXQgc3RhbXBlZCEgUmVjb3ZlcnkgY29tcGxldGVkIHdpdGggZnVsbCBjb25zdGl0dXRpb25hbCBhY2NvdW50YWJpbGl0eS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdmV0bzoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IC04LFxuICAgICAgICAgICAgbGliZXJ0aWVzOiAxLFxuICAgICAgICAgICAgYmFzZWxpbmU6IDAsXG4gICAgICAgICAgICB0cnVzdDogLTksXG4gICAgICAgICAgICBzdW1tYXJ5OiAnRmluYWwgaG91c2luZyBncmFudHMgaGFsdGVkOyBkaXNwbGFjZWQgZmFtaWxpZXMgZmFjZSBwcm9sb25nZWQgc2hlbHRlciBzdGF5cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q4X2V4dGVuc2lvbicsXG4gICAgICAgIGNvZGU6ICdFRC04MDInLFxuICAgICAgICB0aXRsZTogJ0luZGVmaW5pdGUgRW1lcmdlbmN5IFBvd2VycyBFeHRlbnNpb24nLFxuICAgICAgICBjYXRlZ29yeTogJ0RFVEVOVElPTicsXG4gICAgICAgIHJpc2s6ICdISUdIIFJJR0hUUyBSSVNLJyxcbiAgICAgICAgc3VtbWFyeTogJ0tlZXBzIGV4ZWN1dGl2ZSBlbWVyZ2VuY3kgZGVjcmVlcyBhY3RpdmUgaW5kZWZpbml0ZWx5IFx1MjAxQ2ZvciBmdXR1cmUgc3Rvcm0gcHJlcGFyZWRuZXNzLlx1MjAxRCcsXG4gICAgICAgIHN1bnNldFR1cm5zOiAyLFxuICAgICAgICBpc092ZXJyZWFjaDogdHJ1ZSxcbiAgICAgICAgYWxsb3dVbmRlckZyZWV6ZTogZmFsc2UsXG4gICAgICAgIG91dGNvbWVzOiB7XG4gICAgICAgICAgYXBwcm92ZToge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDUsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0yNCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtMTgsXG4gICAgICAgICAgICB0cnVzdDogLTE4LFxuICAgICAgICAgICAgc3VtbWFyeTogJ0VtZXJnZW5jeSBwb3dlcnMgbWFkZSBwZXJtYW5lbnQhIFRoZSByZXB1YmxpY1x1MjAxOXMgY29uc3RpdHV0aW9uYWwgYmFzZWxpbmUgaXMgZGVlcGx5IHNjYXJyZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHN1bnNldDoge1xuICAgICAgICAgICAgcmVzcG9uc2U6IDIsXG4gICAgICAgICAgICBsaWJlcnRpZXM6IC0xMCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAtNixcbiAgICAgICAgICAgIHRydXN0OiAtOCxcbiAgICAgICAgICAgIHRlbXBMaWJlcnR5RGlwOiAzLFxuICAgICAgICAgICAgc3VtbWFyeTogJ0V4dGVuZGluZyBlbWVyZ2VuY3kgcG93ZXJzIGFmdGVyIHRoZSBzdG9ybSBoYXMgcGFzc2VkIHdlYWtlbnMgY29uc3RpdHV0aW9uYWwgbGltaXRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB2ZXRvOiB7XG4gICAgICAgICAgICByZXNwb25zZTogMixcbiAgICAgICAgICAgIGxpYmVydGllczogOCxcbiAgICAgICAgICAgIGJhc2VsaW5lOiAwLFxuICAgICAgICAgICAgdHJ1c3Q6IDEwLFxuICAgICAgICAgICAgc3VtbWFyeTogJ0V4dGVuc2lvbiB2ZXRvZWQhIEFsbCBlbWVyZ2VuY3kgZGVjcmVlcyBzdW5zZXQgY2xlYW5seSBhcyBjb25zdGl0dXRpb25hbCBvcmRlciByZXN1bWVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQU1QQUlHTl9EQVlTIH0gZnJvbSAnLi9kYXRhL2NhbXBhaWduJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlU3Vuc2V0LFxuICBDYW1wYWlnblJlc3VsdCxcbiAgRGF5QnJpZWZpbmcsXG4gIERlY2lzaW9uUmVjb3JkLFxuICBEZWNpc2lvblR5cGUsXG4gIERpcmVjdGl2ZURlZixcbiAgR2FtZVN0YXRlLFxuICBMaWZldGltZVN0YXRzLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnZnVsY3J1bV9saWZldGltZV92MSc7XG5jb25zdCBERUZBVUxUX0xJRkVUSU1FOiBMaWZldGltZVN0YXRzID0ge1xuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RHcmFkZTogJ1x1MjAxNCcsXG4gIGNhbXBhaWduc1dvbjogMCxcbiAgY2FtcGFpZ25zUGxheWVkOiAwLFxufTtcblxuY29uc3QgY2xhbXAgPSAodjogbnVtYmVyLCBsbzogbnVtYmVyLCBoaTogbnVtYmVyKTogbnVtYmVyID0+IE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgTWF0aC5yb3VuZCh2KSkpO1xuXG5leHBvcnQgaW50ZXJmYWNlIEVuZ2luZUV2ZW50cyB7XG4gICdzdGF0ZS1jaGFuZ2VkJzogKHN0YXRlOiBHYW1lU3RhdGUpID0+IHZvaWQ7XG4gIHN0YW1wZWQ6IChyZWNvcmQ6IERlY2lzaW9uUmVjb3JkKSA9PiB2b2lkO1xuICAnZGF5LWNoYW5nZWQnOiAoZGF5OiBudW1iZXIpID0+IHZvaWQ7XG4gICdldmVudC10cmlnZ2VyZWQnOiAoa2luZDogJ3Byb3Rlc3QnIHwgJ2ZyZWV6ZScgfCAnd2FybmluZycgfCAnc3Vuc2V0LWV4cGlyZWQnLCBtZXNzYWdlOiBzdHJpbmcpID0+IHZvaWQ7XG4gICdnYW1lLW92ZXInOiAocmVzdWx0OiBDYW1wYWlnblJlc3VsdCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEZ1bGNydW1FbmdpbmUgZXh0ZW5kcyBFdmVudEVtaXR0ZXI8RW5naW5lRXZlbnRzPiB7XG4gIHB1YmxpYyBzdGF0ZTogR2FtZVN0YXRlO1xuICBwdWJsaWMgbGlmZXRpbWU6IExpZmV0aW1lU3RhdHMgPSB7IC4uLkRFRkFVTFRfTElGRVRJTUUgfTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSgndGl0bGUnKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkTGlmZXRpbWUoKTogUHJvbWlzZTxMaWZldGltZVN0YXRzPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPExpZmV0aW1lU3RhdHM+KFNUT1JBR0VfS0VZLCBERUZBVUxUX0xJRkVUSU1FKTtcbiAgICB0aGlzLmxpZmV0aW1lID0ge1xuICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U2NvcmUpID8gcmF3LmJlc3RTY29yZSA6IDAsXG4gICAgICBiZXN0R3JhZGU6IHR5cGVvZiByYXc/LmJlc3RHcmFkZSA9PT0gJ3N0cmluZycgPyByYXcuYmVzdEdyYWRlIDogJ1x1MjAxNCcsXG4gICAgICBjYW1wYWlnbnNXb246IE51bWJlci5pc0Zpbml0ZShyYXc/LmNhbXBhaWduc1dvbikgPyByYXcuY2FtcGFpZ25zV29uIDogMCxcbiAgICAgIGNhbXBhaWduc1BsYXllZDogTnVtYmVyLmlzRmluaXRlKHJhdz8uY2FtcGFpZ25zUGxheWVkKSA/IHJhdy5jYW1wYWlnbnNQbGF5ZWQgOiAwLFxuICAgIH07XG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRoaXMubGlmZXRpbWU7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxTdGF0ZShzY3JlZW46IEdhbWVTdGF0ZVsnc2NyZWVuJ10pOiBHYW1lU3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBkYXk6IDEsXG4gICAgICB0b3RhbERheXM6IENBTVBBSUdOX0RBWVMubGVuZ3RoLFxuICAgICAgcmVzcG9uc2U6IDQyLFxuICAgICAgbGliZXJ0aWVzOiA4NSxcbiAgICAgIGJhc2VsaW5lOiA4NSxcbiAgICAgIHRydXN0OiA2OCxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgZGF5OiAxLFxuICAgICAgICBzdW5zZXRzRW5mb3JjZWQ6IDAsXG4gICAgICAgIG92ZXJyZWFjaGVzQmxvY2tlZDogMCxcbiAgICAgICAgYmFzZWxpbmVEcm9wczogMCxcbiAgICAgIH0sXG4gICAgICBwcm90ZXN0VHVybnM6IDAsXG4gICAgICBqdWRpY2lhbEZyZWV6ZVR1cm5zOiAwLFxuICAgICAgYWN0aXZlU3Vuc2V0czogW10sXG4gICAgICBkYXlEZWNpc2lvbnM6IHt9LFxuICAgICAgcmVjZW50RXZlbnRzOiBbXSxcbiAgICAgIGhpc3Rvcnk6IFtdLFxuICAgICAgcmVzdWx0OiBudWxsLFxuICAgICAgcGF1c2VkOiBmYWxzZSxcbiAgICAgIGVsYXBzZWQ6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50QnJpZWZpbmcoKTogRGF5QnJpZWZpbmcge1xuICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKENBTVBBSUdOX0RBWVMubGVuZ3RoIC0gMSwgdGhpcy5zdGF0ZS5kYXkgLSAxKSk7XG4gICAgcmV0dXJuIENBTVBBSUdOX0RBWVNbaWR4XTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgIHRoaXMuZW1pdCgnZGF5LWNoYW5nZWQnLCB0aGlzLnN0YXRlLmRheSk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgaXNBY3Rpb25BbGxvd2VkKGRpcmVjdGl2ZTogRGlyZWN0aXZlRGVmLCBkZWNpc2lvbjogRGVjaXNpb25UeXBlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGF0ZS5kYXlEZWNpc2lvbnNbZGlyZWN0aXZlLmlkXSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnN0YXRlLmp1ZGljaWFsRnJlZXplVHVybnMgPiAwKSB7XG4gICAgICAvLyBTdXByZW1lIENvdXJ0IEluanVuY3Rpb24gZnJlZXplcyBleGVjdXRpdmUgYXBwcm92YWxzIGZvciAzIHR1cm5zLlxuICAgICAgLy8gT25seSBuYXJyb3cgc3Vuc2V0LWxpbWl0ZWQgcmVsaWVmIChvbiBhbGxvd1VuZGVyRnJlZXplIGRpcmVjdGl2ZXMpIG9yIFZFVE8gaXMgcGVybWl0dGVkLlxuICAgICAgaWYgKGRlY2lzaW9uID09PSAnYXBwcm92ZScpIHJldHVybiBmYWxzZTtcbiAgICAgIGlmIChkZWNpc2lvbiA9PT0gJ3N1bnNldCcgJiYgIWRpcmVjdGl2ZS5hbGxvd1VuZGVyRnJlZXplKSByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGFsbERheURpcmVjdGl2ZXNSZXNvbHZlZCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBicmllZmluZyA9IHRoaXMuZ2V0Q3VycmVudEJyaWVmaW5nKCk7XG4gICAgcmV0dXJuIGJyaWVmaW5nLmRpcmVjdGl2ZXMuZXZlcnkoKGQpID0+IEJvb2xlYW4odGhpcy5zdGF0ZS5kYXlEZWNpc2lvbnNbZC5pZF0pKTtcbiAgfVxuXG4gIHB1YmxpYyBkZWNpZGUoZGlyZWN0aXZlSWQ6IHN0cmluZywgZGVjaXNpb246IERlY2lzaW9uVHlwZSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgYnJpZWZpbmcgPSB0aGlzLmdldEN1cnJlbnRCcmllZmluZygpO1xuICAgIGNvbnN0IGRpcmVjdGl2ZSA9IGJyaWVmaW5nLmRpcmVjdGl2ZXMuZmluZCgoZCkgPT4gZC5pZCA9PT0gZGlyZWN0aXZlSWQpO1xuICAgIGlmICghZGlyZWN0aXZlKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKCF0aGlzLmlzQWN0aW9uQWxsb3dlZChkaXJlY3RpdmUsIGRlY2lzaW9uKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3Qgb3V0Y29tZSA9IGRpcmVjdGl2ZS5vdXRjb21lc1tkZWNpc2lvbl07XG4gICAgbGV0IHJlc3BEZWx0YSA9IG91dGNvbWUucmVzcG9uc2U7XG4gICAgY29uc3QgbGliRGVsdGEgPSBvdXRjb21lLmxpYmVydGllcztcbiAgICBjb25zdCBiYXNlRGVsdGEgPSBvdXRjb21lLmJhc2VsaW5lO1xuICAgIGNvbnN0IHRydXN0RGVsdGEgPSBvdXRjb21lLnRydXN0O1xuXG4gICAgLy8gRGlzcnVwdGl2ZSBQdWJsaWMgUHJvdGVzdCByZWR1Y2VzIHBvc2l0aXZlIEVtZXJnZW5jeSBSZXNwb25zZSBnYWlucyBieSAzNSVcbiAgICBpZiAodGhpcy5zdGF0ZS5wcm90ZXN0VHVybnMgPiAwICYmIHJlc3BEZWx0YSA+IDApIHtcbiAgICAgIHJlc3BEZWx0YSA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQocmVzcERlbHRhICogMC42NSkpO1xuICAgIH1cblxuICAgIGNvbnN0IHByZXZMaWJlcnRpZXMgPSB0aGlzLnN0YXRlLmxpYmVydGllcztcblxuICAgIC8vIEFwcGx5IGJhc2VsaW5lIHNoaWZ0IGZpcnN0IChwZXJtYW5lbnQgZG93bndhcmQgc2hpZnQgd2hlbiBzdW5zZXQgY2xhdXNlcyBhcmUgc2tpcHBlZCBvciByaWdodHMgdmlvbGF0ZWQpXG4gICAgaWYgKGJhc2VEZWx0YSA8IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuYmFzZWxpbmUgPSBjbGFtcCh0aGlzLnN0YXRlLmJhc2VsaW5lICsgYmFzZURlbHRhLCAwLCAxMDApO1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuYmFzZWxpbmVEcm9wcyArPSAxO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUucmVzcG9uc2UgPSBjbGFtcCh0aGlzLnN0YXRlLnJlc3BvbnNlICsgcmVzcERlbHRhLCAwLCAxMDApO1xuICAgIC8vIENpdmlsIExpYmVydGllcyBjYW4gbmV2ZXIgZXhjZWVkIHRoZSBQZXJtYW5lbnQgQmFzZWxpbmVcbiAgICB0aGlzLnN0YXRlLmxpYmVydGllcyA9IGNsYW1wKHRoaXMuc3RhdGUubGliZXJ0aWVzICsgbGliRGVsdGEsIDAsIHRoaXMuc3RhdGUuYmFzZWxpbmUpO1xuICAgIHRoaXMuc3RhdGUudHJ1c3QgPSBjbGFtcCh0aGlzLnN0YXRlLnRydXN0ICsgdHJ1c3REZWx0YSwgMCwgMTAwKTtcblxuICAgIGlmIChkZWNpc2lvbiA9PT0gJ3N1bnNldCcpIHtcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLnN1bnNldHNFbmZvcmNlZCArPSAxO1xuICAgICAgY29uc3QgcmVzdG9yZSA9IG91dGNvbWUudGVtcExpYmVydHlEaXAgPz8gMDtcbiAgICAgIGlmIChkaXJlY3RpdmUuc3Vuc2V0VHVybnMgPiAwKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYWN0aXZlU3Vuc2V0cy5wdXNoKHtcbiAgICAgICAgICBkaXJlY3RpdmVJZDogZGlyZWN0aXZlLmlkLFxuICAgICAgICAgIGNvZGU6IGRpcmVjdGl2ZS5jb2RlLFxuICAgICAgICAgIHNob3J0VGl0bGU6IGRpcmVjdGl2ZS50aXRsZS5zcGxpdCgnICcpLnNsaWNlKDAsIDIpLmpvaW4oJyAnKSxcbiAgICAgICAgICB0dXJuc1JlbWFpbmluZzogZGlyZWN0aXZlLnN1bnNldFR1cm5zLFxuICAgICAgICAgIHJlc3RvcmVMaWJlcnRpZXM6IHJlc3RvcmUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZGVjaXNpb24gPT09ICd2ZXRvJyAmJiBkaXJlY3RpdmUuaXNPdmVycmVhY2gpIHtcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLm92ZXJyZWFjaGVzQmxvY2tlZCArPSAxO1xuICAgIH1cblxuICAgIGNvbnN0IHJlY29yZDogRGVjaXNpb25SZWNvcmQgPSB7XG4gICAgICBkYXk6IHRoaXMuc3RhdGUuZGF5LFxuICAgICAgZGlyZWN0aXZlSWQ6IGRpcmVjdGl2ZS5pZCxcbiAgICAgIGNvZGU6IGRpcmVjdGl2ZS5jb2RlLFxuICAgICAgdGl0bGU6IGRpcmVjdGl2ZS50aXRsZSxcbiAgICAgIGRlY2lzaW9uLFxuICAgICAgYXBwbGllZFJlc3BvbnNlOiByZXNwRGVsdGEsXG4gICAgICBhcHBsaWVkTGliZXJ0aWVzOiBsaWJEZWx0YSxcbiAgICAgIGFwcGxpZWRCYXNlbGluZTogYmFzZURlbHRhLFxuICAgICAgYXBwbGllZFRydXN0OiB0cnVzdERlbHRhLFxuICAgICAgbm90ZTogb3V0Y29tZS5zdW1tYXJ5LFxuICAgIH07XG5cbiAgICB0aGlzLnN0YXRlLmRheURlY2lzaW9uc1tkaXJlY3RpdmUuaWRdID0gcmVjb3JkO1xuICAgIHRoaXMuc3RhdGUuaGlzdG9yeS5wdXNoKHJlY29yZCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuXG4gICAgdGhpcy5lbWl0KCdzdGFtcGVkJywgcmVjb3JkKTtcblxuICAgIGlmIChwcmV2TGliZXJ0aWVzID4gNDAgJiYgdGhpcy5zdGF0ZS5saWJlcnRpZXMgPD0gNDApIHtcbiAgICAgIHRoaXMuZW1pdCgnZXZlbnQtdHJpZ2dlcmVkJywgJ3dhcm5pbmcnLCAnQ2l2aWwgTGliZXJ0aWVzIGRyb3BwZWQgaW50byB0aGUgV2FybmluZyBab25lIScpO1xuICAgIH1cblxuICAgIC8vIEltbWVkaWF0ZSBjb2xsYXBzZSBjaGVja1xuICAgIGlmICh0aGlzLmNoZWNrQ29sbGFwc2UoKSkge1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgbmV4dERheSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5hbGxEYXlEaXJlY3RpdmVzUmVzb2x2ZWQoKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgYnJpZWZpbmcgPSB0aGlzLmdldEN1cnJlbnRCcmllZmluZygpO1xuICAgIHRoaXMuc3RhdGUucmVjZW50RXZlbnRzID0gW107XG5cbiAgICAvLyAxLiBUaWNrIGFjdGl2ZSBzdW5zZXQgY2xhdXNlcyAmIHJlc3RvcmUgdGVtcG9yYXJ5IGxpYmVydHkgZGlwc1xuICAgIGNvbnN0IHJlbWFpbmluZ1N1bnNldHM6IEFjdGl2ZVN1bnNldFtdID0gW107XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhdGUuYWN0aXZlU3Vuc2V0cykge1xuICAgICAgY29uc3QgbmV4dFR1cm5zID0gcy50dXJuc1JlbWFpbmluZyAtIDE7XG4gICAgICBpZiAobmV4dFR1cm5zIDw9IDApIHtcbiAgICAgICAgaWYgKHMucmVzdG9yZUxpYmVydGllcyA+IDApIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLmxpYmVydGllcyA9IGNsYW1wKFxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5saWJlcnRpZXMgKyBzLnJlc3RvcmVMaWJlcnRpZXMsXG4gICAgICAgICAgICAwLFxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5iYXNlbGluZSxcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG1zZyA9IGBTVU5TRVQgRVhQSVJFRDogJHtzLmNvZGV9IGxpZnRlZCBjbGVhbmx5ICgrJHtzLnJlc3RvcmVMaWJlcnRpZXN9IExpYmVydGllcyByZXN0b3JlZCkuYDtcbiAgICAgICAgdGhpcy5zdGF0ZS5yZWNlbnRFdmVudHMucHVzaChtc2cpO1xuICAgICAgICB0aGlzLmVtaXQoJ2V2ZW50LXRyaWdnZXJlZCcsICdzdW5zZXQtZXhwaXJlZCcsIG1zZyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZW1haW5pbmdTdW5zZXRzLnB1c2goeyAuLi5zLCB0dXJuc1JlbWFpbmluZzogbmV4dFR1cm5zIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVN1bnNldHMgPSByZW1haW5pbmdTdW5zZXRzO1xuXG4gICAgLy8gMi4gRmluYWwgZGF5IGNvbXBsZXRpb24gY2hlY2sgKGFmdGVyIERheSA4IHJ1bGluZ3MpXG4gICAgaWYgKHRoaXMuc3RhdGUuZGF5ID49IHRoaXMuc3RhdGUudG90YWxEYXlzKSB7XG4gICAgICB0aGlzLmZpbmFsaXplQ2FtcGFpZ24oKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIDMuIEFwcGx5IG9uZ29pbmcgY3Jpc2lzIHByZXNzdXJlIChleHRyYSBkcmFnIGlmIFByb3Rlc3QgaXMgYWN0aXZlKVxuICAgIGNvbnN0IHByb3Rlc3REcmFnID0gdGhpcy5zdGF0ZS5wcm90ZXN0VHVybnMgPiAwID8gMyA6IDA7XG4gICAgdGhpcy5zdGF0ZS5yZXNwb25zZSA9IGNsYW1wKFxuICAgICAgdGhpcy5zdGF0ZS5yZXNwb25zZSAtIGJyaWVmaW5nLmRhaWx5UHJlc3N1cmUgLSBwcm90ZXN0RHJhZyxcbiAgICAgIDAsXG4gICAgICAxMDAsXG4gICAgKTtcblxuICAgIC8vIDQuIERlY3JlbWVudCBhY3RpdmUgUHJvdGVzdCAvIEp1ZGljaWFsIEZyZWV6ZSB0aW1lcnNcbiAgICBpZiAodGhpcy5zdGF0ZS5wcm90ZXN0VHVybnMgPiAwKSB0aGlzLnN0YXRlLnByb3Rlc3RUdXJucyAtPSAxO1xuICAgIGlmICh0aGlzLnN0YXRlLmp1ZGljaWFsRnJlZXplVHVybnMgPiAwKSB0aGlzLnN0YXRlLmp1ZGljaWFsRnJlZXplVHVybnMgLT0gMTtcblxuICAgIC8vIDUuIExvdyBQdWJsaWMgVHJ1c3QgdHJpZ2dlcnMgUHJvdGVzdCBvciBTdWRkZW4gSnVkaWNpYWwgSW50ZXJ2ZW50aW9uICgzLXR1cm4gZnJlZXplKVxuICAgIGlmIChcbiAgICAgIHRoaXMuc3RhdGUudHJ1c3QgPCAzOCAmJlxuICAgICAgdGhpcy5zdGF0ZS5wcm90ZXN0VHVybnMgPT09IDAgJiZcbiAgICAgIHRoaXMuc3RhdGUuanVkaWNpYWxGcmVlemVUdXJucyA9PT0gMFxuICAgICkge1xuICAgICAgaWYgKHRoaXMuc3RhdGUubGliZXJ0aWVzIDwgdGhpcy5zdGF0ZS5yZXNwb25zZSkge1xuICAgICAgICB0aGlzLnN0YXRlLmp1ZGljaWFsRnJlZXplVHVybnMgPSAzO1xuICAgICAgICBjb25zdCBtc2cgPSAnU1VQUkVNRSBDT1VSVCBJTkpVTkNUSU9OOiBFeGVjdXRpdmUgYXBwcm92YWxzIGZyb3plbiBmb3IgMyB0dXJucyBkdWUgdG8gY29uc3RpdHV0aW9uYWwgb3ZlcnJlYWNoLic7XG4gICAgICAgIHRoaXMuc3RhdGUucmVjZW50RXZlbnRzLnB1c2gobXNnKTtcbiAgICAgICAgdGhpcy5lbWl0KCdldmVudC10cmlnZ2VyZWQnLCAnZnJlZXplJywgbXNnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhdGUucHJvdGVzdFR1cm5zID0gMjtcbiAgICAgICAgY29uc3QgbXNnID0gJ0RJU1JVUFRJVkUgUFVCTElDIFBST1RFU1Q6IERpcmVjdGl2ZSBwcm9jZXNzaW5nIHNsb3dlZCAoLTM1JSByZWxpZWYgZWZmaWNpZW5jeSBmb3IgMiB0dXJucykuJztcbiAgICAgICAgdGhpcy5zdGF0ZS5yZWNlbnRFdmVudHMucHVzaChtc2cpO1xuICAgICAgICB0aGlzLmVtaXQoJ2V2ZW50LXRyaWdnZXJlZCcsICdwcm90ZXN0JywgbXNnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA2LiBBZHZhbmNlIHRvIG5leHQgZGF5XG4gICAgdGhpcy5zdGF0ZS5kYXkgKz0gMTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5kYXkgPSB0aGlzLnN0YXRlLmRheTtcbiAgICB0aGlzLnN0YXRlLmRheURlY2lzaW9ucyA9IHt9O1xuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcblxuICAgIGlmICh0aGlzLmNoZWNrQ29sbGFwc2UoKSkge1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdkYXktY2hhbmdlZCcsIHRoaXMuc3RhdGUuZGF5KTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlLWNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tDb2xsYXBzZSgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5yZXNwb25zZSA8PSAwKSB7XG4gICAgICB0aGlzLmVuZFdpdGhSZXN1bHQoe1xuICAgICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgICAgcmVhc29uOiAnRU1FUkdFTkNZIFJFU1BPTlNFIENPTExBUFNFJyxcbiAgICAgICAgZ3JhZGU6ICdGJyxcbiAgICAgICAgc2NvcmU6IHRoaXMuc3RhdGUuc2NvcmUsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1JlZ2lvbmFsIGRpc2FzdGVyIHJlbGllZiBzdGFsbGVkIGNvbXBsZXRlbHkgYXMgZmxvb2R3YXRlcnMgb3ZlcndoZWxtZWQgY3JpdGljYWwgaW5mcmFzdHJ1Y3R1cmUuIFRhcmdldGVkLCB0aW1lLWxpbWl0ZWQgbG9naXN0aWNzIHdpdGggc3Vuc2V0IGNsYXVzZXMgYXJlIGVzc2VudGlhbCB0byBzdGFiaWxpemUgYSBjcmlzaXMuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YXRlLmxpYmVydGllcyA8PSAwKSB7XG4gICAgICB0aGlzLmVuZFdpdGhSZXN1bHQoe1xuICAgICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgICAgcmVhc29uOiAnQ0lWSUwgTElCRVJUSUVTIEVYVElOR1VJU0hFRCcsXG4gICAgICAgIGdyYWRlOiAnRicsXG4gICAgICAgIHNjb3JlOiB0aGlzLnN0YXRlLnNjb3JlLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdVbmNoZWNrZWQgZW1lcmdlbmN5IGRlY3JlZXMgZGlzbWFudGxlZCBoYWJlYXMgY29ycHVzIGFuZCBmcmVlIHByZXNzIHByb3RlY3Rpb25zLiBBIHJlcHVibGljIGNhbm5vdCBzdXJ2aXZlIGJ5IGFiYW5kb25pbmcgaXRzIGNvbnN0aXR1dGlvbmFsIGNvcmUuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YXRlLnRydXN0IDw9IDApIHtcbiAgICAgIHRoaXMuZW5kV2l0aFJlc3VsdCh7XG4gICAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgICByZWFzb246ICdQVUJMSUMgVFJVU1QgQ09MTEFQU0UnLFxuICAgICAgICBncmFkZTogJ0YnLFxuICAgICAgICBzY29yZTogdGhpcy5zdGF0ZS5zY29yZSxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQ2l2aWMgY29uc2VudCBmcmFjdHVyZWQgdW5kZXIgcmVwZWF0ZWQgb3ZlcnJlYWNoIGFuZCBzdGFsbGVkIHJlbGllZi4gVGhlIG92ZXJzaWdodCBjb21taXNzaW9uIHdhcyBkaXNzb2x2ZWQgYW1pZCBuYXRpb253aWRlIHVucmVzdC4nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5hbGl6ZUNhbXBhaWduKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgcmVzcG9uc2UsIGxpYmVydGllcywgYmFzZWxpbmUsIHRydXN0IH0gPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IHZpY3RvcnkgPSByZXNwb25zZSA+PSA3MCAmJiBsaWJlcnRpZXMgPiAyNSAmJiB0cnVzdCA+IDI1O1xuICAgIGNvbnN0IGNvbXBvc2l0ZSA9IE1hdGgucm91bmQocmVzcG9uc2UgKiAwLjMyICsgbGliZXJ0aWVzICogMC4yOCArIGJhc2VsaW5lICogMC4yMiArIHRydXN0ICogMC4xOCk7XG5cbiAgICBsZXQgZ3JhZGUgPSAnQyc7XG4gICAgaWYgKCF2aWN0b3J5KSB7XG4gICAgICBncmFkZSA9IHJlc3BvbnNlID49IDU1ID8gJ0QnIDogJ0YnO1xuICAgIH0gZWxzZSBpZiAoY29tcG9zaXRlID49IDg0ICYmIGJhc2VsaW5lID49IDgwKSB7XG4gICAgICBncmFkZSA9ICdBKyc7XG4gICAgfSBlbHNlIGlmIChjb21wb3NpdGUgPj0gNzYgJiYgYmFzZWxpbmUgPj0gNzIpIHtcbiAgICAgIGdyYWRlID0gJ0EnO1xuICAgIH0gZWxzZSBpZiAoY29tcG9zaXRlID49IDY4KSB7XG4gICAgICBncmFkZSA9ICdCJztcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZGUgPSAnQyc7XG4gICAgfVxuXG4gICAgY29uc3QgcmVhc29uID0gdmljdG9yeVxuICAgICAgPyAnQ09OU1RJVFVUSU9OQUwgU1RBQklMSVRZIEFDSElFVkVEJ1xuICAgICAgOiByZXNwb25zZSA8IDcwXG4gICAgICA/ICdDUklTSVMgVU5DT05UQUlORUQgKFJFU1BPTlNFIDwgNzAlKSdcbiAgICAgIDogJ0NPTlNUSVRVVElPTkFMIE9SREVSIENPTVBST01JU0VEJztcblxuICAgIGNvbnN0IHN1bW1hcnkgPSB2aWN0b3J5XG4gICAgICA/IGBDeWNsb25lIE1lcmlkaWVuIHdhcyBjb250YWluZWQgKCR7cmVzcG9uc2V9JSBSZXNwb25zZSkgd2hpbGUgaG9sZGluZyB0aGUgUGVybWFuZW50IENpdmlsIExpYmVydGllcyBCYXNlbGluZSBhdCAke2Jhc2VsaW5lfSUgYW5kIFB1YmxpYyBUcnVzdCBhdCAke3RydXN0fSUuIFlvdSBlbmZvcmNlZCAke3RoaXMuc3RhdGUucGxheWVyLnN1bnNldHNFbmZvcmNlZH0gc3Vuc2V0IGNsYXVzZXMgYW5kIHZldG9lZCAke3RoaXMuc3RhdGUucGxheWVyLm92ZXJyZWFjaGVzQmxvY2tlZH0gY29uc3RpdHV0aW9uYWwgb3ZlcnJlYWNoZXMuYFxuICAgICAgOiBgQWZ0ZXIgOCBjcmlzaXMgY3ljbGVzLCBFbWVyZ2VuY3kgUmVzcG9uc2UgcmVhY2hlZCAke3Jlc3BvbnNlfSUgKGdvYWw6IDcwJSkgd2l0aCBhIFBlcm1hbmVudCBDaXZpbCBMaWJlcnRpZXMgQmFzZWxpbmUgb2YgJHtiYXNlbGluZX0lLiBCYWxhbmNlIHN1bnNldC1saW1pdGVkIHJlbGllZiB3aXRoIGZpcm0gdmV0b2VzIG9uIGRldGVudGlvbiBhbmQgY2Vuc29yc2hpcCB0byBhY2hpZXZlIGNvbnN0aXR1dGlvbmFsIHN0YWJpbGl0eS5gO1xuXG4gICAgdGhpcy5lbmRXaXRoUmVzdWx0KHtcbiAgICAgIHZpY3RvcnksXG4gICAgICByZWFzb24sXG4gICAgICBncmFkZSxcbiAgICAgIHNjb3JlOiBNYXRoLm1heCh0aGlzLnN0YXRlLnNjb3JlLCBjb21wb3NpdGUgKiAxMiksXG4gICAgICBzdW1tYXJ5LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBlbmRXaXRoUmVzdWx0KHJlc3VsdDogQ2FtcGFpZ25SZXN1bHQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zdGF0ZS5yZXN1bHQgPSByZXN1bHQ7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IHJlc3VsdC5zY29yZTtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gcmVzdWx0LnZpY3RvcnkgPyAzIDogMDtcblxuICAgIHRoaXMubGlmZXRpbWUuY2FtcGFpZ25zUGxheWVkICs9IDE7XG4gICAgaWYgKHJlc3VsdC52aWN0b3J5KSB0aGlzLmxpZmV0aW1lLmNhbXBhaWduc1dvbiArPSAxO1xuICAgIGlmIChyZXN1bHQuc2NvcmUgPiB0aGlzLmxpZmV0aW1lLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5saWZldGltZS5iZXN0U2NvcmUgPSByZXN1bHQuc2NvcmU7XG4gICAgICB0aGlzLmxpZmV0aW1lLmJlc3RHcmFkZSA9IHJlc3VsdC5ncmFkZTtcbiAgICB9XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMubGlmZXRpbWUpO1xuXG4gICAgdGhpcy5lbWl0KCdnYW1lLW92ZXInLCByZXN1bHQpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVTY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCB7IHJlc3BvbnNlLCBsaWJlcnRpZXMsIGJhc2VsaW5lLCB0cnVzdCwgcGxheWVyIH0gPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IHJhdyA9XG4gICAgICByZXNwb25zZSAqIDMgK1xuICAgICAgbGliZXJ0aWVzICogMyArXG4gICAgICBiYXNlbGluZSAqIDIgK1xuICAgICAgdHJ1c3QgKiAyICtcbiAgICAgIHBsYXllci5zdW5zZXRzRW5mb3JjZWQgKiAzNSArXG4gICAgICBwbGF5ZXIub3ZlcnJlYWNoZXNCbG9ja2VkICogNDU7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQocmF3KSk7XG4gICAgLy8gTGl2ZXMgcmVmbGVjdHMgaGVhbHRoeSBnYXVnZSBjb3VudCAocmVzcG9uc2UgPiAyNSwgbGliZXJ0aWVzID4gMjUsIHRydXN0ID4gMjUpXG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9XG4gICAgICAocmVzcG9uc2UgPiAyNSA/IDEgOiAwKSArIChsaWJlcnRpZXMgPiAyNSA/IDEgOiAwKSArICh0cnVzdCA+IDI1ID8gMSA6IDApO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLmVsYXBzZWQgKz0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gIH1cblxuICBwdWJsaWMgcGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wYXVzZWQgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlc3VtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQURWSVNPUlMgfSBmcm9tICcuL2RhdGEvY2FtcGFpZ24nO1xuaW1wb3J0IHR5cGUgeyBGdWxjcnVtQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgQ2FudmFzUmVuZGVyZXIgfSBmcm9tICcuL2NhbnZhc1JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHsgRnVsY3J1bUVuZ2luZSB9IGZyb20gJy4vZW5naW5lJztcbmltcG9ydCB0eXBlIHsgRGVjaXNpb25UeXBlLCBEaXJlY3RpdmVEZWYsIEdhbWVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBmb3JtYXREZWx0YShsYWJlbDogc3RyaW5nLCB2YWw6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmICh2YWwgPT09IDApIHJldHVybiBgJHtsYWJlbH0gMGA7XG4gIHJldHVybiBgJHtsYWJlbH0gJHt2YWwgPiAwID8gYCske3ZhbH1gIDogdmFsfWA7XG59XG5cbmZ1bmN0aW9uIGRlbHRhQ2xhc3ModmFsOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAodmFsID4gMCkgcmV0dXJuICdnb29kJztcbiAgaWYgKHZhbCA8IC02KSByZXR1cm4gJ2JhZCc7XG4gIGlmICh2YWwgPCAwKSByZXR1cm4gJ3dhcm4nO1xuICByZXR1cm4gJyc7XG59XG5cbmV4cG9ydCBjbGFzcyBGdWxjcnVtVUkge1xuICBwcml2YXRlIGVuZ2luZTogRnVsY3J1bUVuZ2luZTtcbiAgcHJpdmF0ZSBhdWRpbzogRnVsY3J1bUF1ZGlvO1xuICBwcml2YXRlIHJlbmRlcmVyOiBDYW52YXNSZW5kZXJlcjtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0UmVjb3JkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2hlbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZERheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUGhhc2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFJlc3BvbnNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJSZXNwb25zZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZFJlc3BvbnNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxMaWJlcnRpZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhckxpYmVydGllczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZExpYmVydGllczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWFya2VyQmFzZWxpbmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEJhc2VsaW5lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxUcnVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyVHJ1c3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcmRUcnVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdHVzU3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpcmVUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpcmVIZWFkbGluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2lyZUJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFkdmlzb3JBdmF0YXI6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYWR2aXNvck5hbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFkdmlzb3JRdW90ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3Vuc2V0c0xpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpcmVjdGl2ZXNHcmlkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmb290ZXJIaW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBuZXh0RGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsb3NlSGVscEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZW92ZXJPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXBvcnRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwb3J0U3VidGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcG9ydEdyYWRlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0UmVzcG9uc2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRMaWJlcnRpZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRCYXNlbGluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdFRydXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0U3Vuc2V0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdFZldG9lczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwb3J0U3VtbWFyeTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwbGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhc3RHYW1lcGFkUHJlc3MgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGVuZ2luZTogRnVsY3J1bUVuZ2luZSwgYXVkaW86IEZ1bGNydW1BdWRpbywgcmVuZGVyZXI6IENhbnZhc1JlbmRlcmVyKSB7XG4gICAgdGhpcy5lbmdpbmUgPSBlbmdpbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMucmVuZGVyZXIgPSByZW5kZXJlcjtcblxuICAgIGNvbnN0IGdldCA9IDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUID0+IHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgICAgcmV0dXJuIGVsIGFzIFQ7XG4gICAgfTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZ2V0KCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy50aXRsZUJlc3RSZWNvcmQgPSBnZXQoJ3RpdGxlLWJlc3QtcmVjb3JkJyk7XG4gICAgdGhpcy5zdGFydEJ0biA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ3N0YXJ0LWJ0bicpO1xuICAgIHRoaXMuaHVkU2hlbGwgPSBnZXQoJ2h1ZC1zaGVsbCcpO1xuICAgIHRoaXMuaHVkRGF5ID0gZ2V0KCdodWQtZGF5Jyk7XG4gICAgdGhpcy5odWRQaGFzZSA9IGdldCgnaHVkLXBoYXNlJyk7XG4gICAgdGhpcy52YWxSZXNwb25zZSA9IGdldCgndmFsLXJlc3BvbnNlJyk7XG4gICAgdGhpcy5iYXJSZXNwb25zZSA9IGdldCgnYmFyLXJlc3BvbnNlJyk7XG4gICAgdGhpcy5jYXJkUmVzcG9uc2UgPSBnZXQoJ2NhcmQtcmVzcG9uc2UnKTtcbiAgICB0aGlzLnZhbExpYmVydGllcyA9IGdldCgndmFsLWxpYmVydGllcycpO1xuICAgIHRoaXMuYmFyTGliZXJ0aWVzID0gZ2V0KCdiYXItbGliZXJ0aWVzJyk7XG4gICAgdGhpcy5jYXJkTGliZXJ0aWVzID0gZ2V0KCdjYXJkLWxpYmVydGllcycpO1xuICAgIHRoaXMubWFya2VyQmFzZWxpbmUgPSBnZXQoJ21hcmtlci1iYXNlbGluZScpO1xuICAgIHRoaXMudmFsQmFzZWxpbmUgPSBnZXQoJ3ZhbC1iYXNlbGluZScpO1xuICAgIHRoaXMudmFsVHJ1c3QgPSBnZXQoJ3ZhbC10cnVzdCcpO1xuICAgIHRoaXMuYmFyVHJ1c3QgPSBnZXQoJ2Jhci10cnVzdCcpO1xuICAgIHRoaXMuY2FyZFRydXN0ID0gZ2V0KCdjYXJkLXRydXN0Jyk7XG4gICAgdGhpcy5zdGF0dXNTdHJpcCA9IGdldCgnc3RhdHVzLXN0cmlwJyk7XG4gICAgdGhpcy53aXJlVGFnID0gZ2V0KCd3aXJlLXRhZycpO1xuICAgIHRoaXMud2lyZUhlYWRsaW5lID0gZ2V0KCd3aXJlLWhlYWRsaW5lJyk7XG4gICAgdGhpcy53aXJlQm9keSA9IGdldCgnd2lyZS1ib2R5Jyk7XG4gICAgdGhpcy5hZHZpc29yQXZhdGFyID0gZ2V0PEhUTUxJbWFnZUVsZW1lbnQ+KCdhZHZpc29yLWF2YXRhcicpO1xuICAgIHRoaXMuYWR2aXNvck5hbWUgPSBnZXQoJ2Fkdmlzb3ItbmFtZScpO1xuICAgIHRoaXMuYWR2aXNvclF1b3RlID0gZ2V0KCdhZHZpc29yLXF1b3RlJyk7XG4gICAgdGhpcy5zdW5zZXRzTGlzdCA9IGdldCgnc3Vuc2V0cy1saXN0Jyk7XG4gICAgdGhpcy5kaXJlY3RpdmVzR3JpZCA9IGdldCgnZGlyZWN0aXZlcy1ncmlkJyk7XG4gICAgdGhpcy5mb290ZXJIaW50ID0gZ2V0KCdmb290ZXItaGludCcpO1xuICAgIHRoaXMubmV4dERheUJ0biA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ25leHQtZGF5LWJ0bicpO1xuICAgIHRoaXMubXV0ZUJ0biA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ211dGUtYnRuJyk7XG4gICAgdGhpcy5oZWxwQnRuID0gZ2V0PEhUTUxCdXR0b25FbGVtZW50PignaGVscC1idG4nKTtcbiAgICB0aGlzLmhlbHBNb2RhbCA9IGdldCgnaGVscC1tb2RhbCcpO1xuICAgIHRoaXMuY2xvc2VIZWxwQnRuID0gZ2V0PEhUTUxCdXR0b25FbGVtZW50PignY2xvc2UtaGVscC1idG4nKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheSA9IGdldCgnZ2FtZW92ZXItb3ZlcmxheScpO1xuICAgIHRoaXMucmVwb3J0VGl0bGUgPSBnZXQoJ3JlcG9ydC10aXRsZScpO1xuICAgIHRoaXMucmVwb3J0U3VidGl0bGUgPSBnZXQoJ3JlcG9ydC1zdWJ0aXRsZScpO1xuICAgIHRoaXMucmVwb3J0R3JhZGUgPSBnZXQoJ3JlcG9ydC1ncmFkZScpO1xuICAgIHRoaXMuc3RhdFJlc3BvbnNlID0gZ2V0KCdzdGF0LXJlc3BvbnNlJyk7XG4gICAgdGhpcy5zdGF0TGliZXJ0aWVzID0gZ2V0KCdzdGF0LWxpYmVydGllcycpO1xuICAgIHRoaXMuc3RhdEJhc2VsaW5lID0gZ2V0KCdzdGF0LWJhc2VsaW5lJyk7XG4gICAgdGhpcy5zdGF0VHJ1c3QgPSBnZXQoJ3N0YXQtdHJ1c3QnKTtcbiAgICB0aGlzLnN0YXRTdW5zZXRzID0gZ2V0KCdzdGF0LXN1bnNldHMnKTtcbiAgICB0aGlzLnN0YXRWZXRvZXMgPSBnZXQoJ3N0YXQtdmV0b2VzJyk7XG4gICAgdGhpcy5yZXBvcnRTdW1tYXJ5ID0gZ2V0KCdyZXBvcnQtc3VtbWFyeScpO1xuICAgIHRoaXMucmVwbGF5QnRuID0gZ2V0PEhUTUxCdXR0b25FbGVtZW50PigncmVwbGF5LWJ0bicpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXIodGhpcy5lbmdpbmUuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIDAuNjUpO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnRHYW1lKCk7XG4gICAgfTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG4gICAgdGhpcy5yZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG5cbiAgICB0aGlzLm5leHREYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgMC42KTtcbiAgICAgIHRoaXMuZW5naW5lLm5leHREYXkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICB9KTtcblxuICAgIHRoaXMuaGVscEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCAwLjUpO1xuICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNsb3NlSGVscEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCAwLjUpO1xuICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdCA9IHRoaXMuZW5naW5lLnN0YXRlO1xuICAgICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzdGFydEFjdGlvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoc3Quc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHN0YXJ0QWN0aW9uKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzdC5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGlmICh0aGlzLmVuZ2luZS5hbGxEYXlEaXJlY3RpdmVzUmVzb2x2ZWQoKSkge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5lbmdpbmUubmV4dERheSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qga2V5TWFwOiBSZWNvcmQ8c3RyaW5nLCBEZWNpc2lvblR5cGU+ID0geyAnMSc6ICdhcHByb3ZlJywgJzInOiAnc3Vuc2V0JywgJzMnOiAndmV0bycgfTtcbiAgICAgICAgY29uc3QgYWN0aW9uID0ga2V5TWFwW2Uua2V5XTtcbiAgICAgICAgaWYgKGFjdGlvbikge1xuICAgICAgICAgIGNvbnN0IGJyaWVmaW5nID0gdGhpcy5lbmdpbmUuZ2V0Q3VycmVudEJyaWVmaW5nKCk7XG4gICAgICAgICAgY29uc3QgcGVuZGluZyA9IGJyaWVmaW5nLmRpcmVjdGl2ZXMuZmluZCgoZCkgPT4gIXN0LmRheURlY2lzaW9uc1tkLmlkXSk7XG4gICAgICAgICAgaWYgKHBlbmRpbmcgJiYgdGhpcy5lbmdpbmUuaXNBY3Rpb25BbGxvd2VkKHBlbmRpbmcsIGFjdGlvbikpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICAgIHRoaXMuZW5naW5lLmRlY2lkZShwZW5kaW5nLmlkLCBhY3Rpb24pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbmdpbmUub24oJ3N0YXRlLWNoYW5nZWQnLCAoc3QpID0+IHRoaXMucmVuZGVyKHN0KSk7XG5cbiAgICB0aGlzLmVuZ2luZS5vbignc3RhbXBlZCcsIChyZWNvcmQpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlclN0YW1wRWZmZWN0KHJlY29yZC5kZWNpc2lvbik7XG4gICAgICBpZiAocmVjb3JkLmRlY2lzaW9uID09PSAnc3Vuc2V0Jykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N1bnNldCcsIDAuOCk7XG4gICAgICB9IGVsc2UgaWYgKHJlY29yZC5kZWNpc2lvbiA9PT0gJ3ZldG8nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmV0bycsIDAuNzgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdGFtcCcsIDAuOCk7XG4gICAgICB9XG4gICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgdHlwZW9mIG5hdmlnYXRvci52aWJyYXRlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDE1KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZW5naW5lLm9uKCdkYXktY2hhbmdlZCcsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2lyZScsIDAuNjUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbmdpbmUub24oJ2V2ZW50LXRyaWdnZXJlZCcsIChraW5kKSA9PiB7XG4gICAgICBpZiAoa2luZCA9PT0gJ2ZyZWV6ZScpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdnYXZlbCcsIDAuODUpO1xuICAgICAgfSBlbHNlIGlmIChraW5kID09PSAncHJvdGVzdCcgfHwga2luZCA9PT0gJ3dhcm5pbmcnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2FybmluZycsIDAuOCk7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzdW5zZXQtZXhwaXJlZCcpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdW5zZXQnLCAwLjU1KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZW5naW5lLm9uKCdnYW1lLW92ZXInLCAocmVzKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngocmVzLnZpY3RvcnkgPyAndmljdG9yeScgOiAnY29sbGFwc2UnLCAwLjgyKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwb2xsR2FtZXBhZChub3dNczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgPT09ICd1bmRlZmluZWQnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RHYW1lcGFkUHJlc3MgPCAyNjApIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYSA9IHBhZC5idXR0b25zWzBdPy5wcmVzc2VkOyAvLyBTdW5zZXQgLyBTdGFydCAvIE5leHRcbiAgICAgIGNvbnN0IGIgPSBwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZDsgLy8gVmV0b1xuICAgICAgY29uc3QgeCA9IHBhZC5idXR0b25zWzJdPy5wcmVzc2VkOyAvLyBBcHByb3ZlXG4gICAgICBpZiAoIWEgJiYgIWIgJiYgIXgpIGNvbnRpbnVlO1xuICAgICAgdGhpcy5sYXN0R2FtZXBhZFByZXNzID0gbm93TXM7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuZW5naW5lLnN0YXRlO1xuICAgICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCBzdC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGEpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmICh0aGlzLmVuZ2luZS5hbGxEYXlEaXJlY3RpdmVzUmVzb2x2ZWQoKSAmJiBhKSB7XG4gICAgICAgICAgdGhpcy5lbmdpbmUubmV4dERheSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBicmllZmluZyA9IHRoaXMuZW5naW5lLmdldEN1cnJlbnRCcmllZmluZygpO1xuICAgICAgICBjb25zdCBwZW5kaW5nID0gYnJpZWZpbmcuZGlyZWN0aXZlcy5maW5kKChkKSA9PiAhc3QuZGF5RGVjaXNpb25zW2QuaWRdKTtcbiAgICAgICAgaWYgKCFwZW5kaW5nKSByZXR1cm47XG4gICAgICAgIGNvbnN0IGNob2ljZTogRGVjaXNpb25UeXBlIHwgbnVsbCA9IHggPyAnYXBwcm92ZScgOiBhID8gJ3N1bnNldCcgOiBiID8gJ3ZldG8nIDogbnVsbDtcbiAgICAgICAgaWYgKGNob2ljZSAmJiB0aGlzLmVuZ2luZS5pc0FjdGlvbkFsbG93ZWQocGVuZGluZywgY2hvaWNlKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5kZWNpZGUocGVuZGluZy5pZCwgY2hvaWNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IEdhbWVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEVEJyA6ICdTRlggT04nO1xuXG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHlcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkU2hlbGwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgbHQgPSB0aGlzLmVuZ2luZS5saWZldGltZTtcbiAgICAgIGlmIChsdC5jYW1wYWlnbnNQbGF5ZWQgPiAwKSB7XG4gICAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLnRleHRDb250ZW50ID0gYEJlc3QgQ29uc3RpdHV0aW9uYWwgR3JhZGU6ICR7bHQuYmVzdEdyYWRlfSAoJHtsdC5iZXN0U2NvcmV9IHB0cykgXHUwMEI3IENhbXBhaWducyBXb246ICR7bHQuY2FtcGFpZ25zV29ufS8ke2x0LmNhbXBhaWduc1BsYXllZH1gO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRvcCBIVUQgdGVsZW1ldHJ5XG4gICAgdGhpcy5odWREYXkudGV4dENvbnRlbnQgPSBgREFZICR7c3RhdGUuZGF5fSAvICR7c3RhdGUudG90YWxEYXlzfWA7XG4gICAgY29uc3QgcmVzb2x2ZWRDb3VudCA9IE9iamVjdC5rZXlzKHN0YXRlLmRheURlY2lzaW9ucykubGVuZ3RoO1xuICAgIHRoaXMuaHVkUGhhc2UudGV4dENvbnRlbnQgPVxuICAgICAgcmVzb2x2ZWRDb3VudCA+PSAyID8gJ1JFQURZIFRPIEFEVkFOQ0UnIDogYERJUkVDVElWRVMgJHtyZXNvbHZlZENvdW50fS8yYDtcblxuICAgIHRoaXMudmFsUmVzcG9uc2UudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5yZXNwb25zZX0lYDtcbiAgICB0aGlzLmJhclJlc3BvbnNlLnN0eWxlLndpZHRoID0gYCR7c3RhdGUucmVzcG9uc2V9JWA7XG4gICAgdGhpcy5jYXJkUmVzcG9uc2UuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybmluZycsIHN0YXRlLnJlc3BvbnNlIDw9IDI1KTtcblxuICAgIHRoaXMudmFsTGliZXJ0aWVzLnRleHRDb250ZW50ID0gYCR7c3RhdGUubGliZXJ0aWVzfSVgO1xuICAgIHRoaXMuYmFyTGliZXJ0aWVzLnN0eWxlLndpZHRoID0gYCR7c3RhdGUubGliZXJ0aWVzfSVgO1xuICAgIHRoaXMuYmFyTGliZXJ0aWVzLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIHN0YXRlLmxpYmVydGllcyA8PSA0MCk7XG4gICAgdGhpcy5jYXJkTGliZXJ0aWVzLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm5pbmcnLCBzdGF0ZS5saWJlcnRpZXMgPD0gNDApO1xuICAgIHRoaXMubWFya2VyQmFzZWxpbmUuc3R5bGUubGVmdCA9IGAke3N0YXRlLmJhc2VsaW5lfSVgO1xuICAgIHRoaXMudmFsQmFzZWxpbmUudGV4dENvbnRlbnQgPSBgQmFzZSAke3N0YXRlLmJhc2VsaW5lfSVgO1xuXG4gICAgdGhpcy52YWxUcnVzdC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnRydXN0fSVgO1xuICAgIHRoaXMuYmFyVHJ1c3Quc3R5bGUud2lkdGggPSBgJHtzdGF0ZS50cnVzdH0lYDtcbiAgICB0aGlzLmJhclRydXN0LmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIHN0YXRlLnRydXN0IDwgMzgpO1xuICAgIHRoaXMuY2FyZFRydXN0LmNsYXNzTGlzdC50b2dnbGUoJ3dhcm5pbmcnLCBzdGF0ZS50cnVzdCA8IDM4KTtcblxuICAgIC8vIFN0YXR1cyBBbGVydHMgU3RyaXBcbiAgICBjb25zdCBhbGVydHM6IHN0cmluZ1tdID0gW107XG4gICAgaWYgKHN0YXRlLmp1ZGljaWFsRnJlZXplVHVybnMgPiAwKSB7XG4gICAgICBhbGVydHMucHVzaChcbiAgICAgICAgYDxkaXYgY2xhc3M9XCJzdGF0dXMtcGlsbCBmcmVlemVcIj5TVVBSRU1FIENPVVJUIElOSlVOQ1RJT04gXHUwMEI3ICR7c3RhdGUuanVkaWNpYWxGcmVlemVUdXJuc31UIEZSRUVaRSBcdTIwMTQgRXhlY3V0aXZlIGFwcHJvdmFscyBsb2NrZWQ8L2Rpdj5gLFxuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKHN0YXRlLnByb3Rlc3RUdXJucyA+IDApIHtcbiAgICAgIGFsZXJ0cy5wdXNoKFxuICAgICAgICBgPGRpdiBjbGFzcz1cInN0YXR1cy1waWxsIHByb3Rlc3RcIj5ESVNSVVBUSVZFIFBVQkxJQyBQUk9URVNUIFx1MDBCNyAke3N0YXRlLnByb3Rlc3RUdXJuc31UIFx1MjAxNCBSZWxpZWYgZWZmaWNpZW5jeSAtMzUlPC9kaXY+YCxcbiAgICAgICk7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5saWJlcnRpZXMgPD0gNDApIHtcbiAgICAgIGFsZXJ0cy5wdXNoKFxuICAgICAgICBgPGRpdiBjbGFzcz1cInN0YXR1cy1waWxsIHdhcm5pbmdcIj5DSVZJTCBMSUJFUlRJRVMgV0FSTklORyBaT05FICgke3N0YXRlLmxpYmVydGllc30lKSBcdTIwMTQgQXZvaWQgZnVydGhlciBiYXNlbGluZSBlcm9zaW9uPC9kaXY+YCxcbiAgICAgICk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgZXYgb2Ygc3RhdGUucmVjZW50RXZlbnRzKSB7XG4gICAgICBpZiAoZXYuc3RhcnRzV2l0aCgnU1VOU0VUIEVYUElSRUQnKSkge1xuICAgICAgICBhbGVydHMucHVzaChgPGRpdiBjbGFzcz1cInN0YXR1cy1waWxsIHN1bnNldC1ub3RlXCI+JHtldn08L2Rpdj5gKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGFsZXJ0cy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnN0YXR1c1N0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGF0dXNTdHJpcC5pbm5lckhUTUwgPSBhbGVydHMuam9pbignJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzU3RyaXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN0YXR1c1N0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIH1cblxuICAgIC8vIFdpcmUgRGlzcGF0Y2ggJiBBZHZpc29yIEJyaWVmaW5nXG4gICAgY29uc3QgYnJpZWZpbmcgPSB0aGlzLmVuZ2luZS5nZXRDdXJyZW50QnJpZWZpbmcoKTtcbiAgICBjb25zdCBhZHZpc29yID0gQURWSVNPUlNbYnJpZWZpbmcuYWR2aXNvcklkXTtcbiAgICB0aGlzLndpcmVUYWcudGV4dENvbnRlbnQgPSBgV0lSRSAvLyBEQVkgJHticmllZmluZy5kYXl9IFx1MDBCNyAke2JyaWVmaW5nLndpcmVUaW1lfSBcdTAwQjcgU1RPUk0gRFJBRyAtJHticmllZmluZy5kYWlseVByZXNzdXJlfSVgO1xuICAgIHRoaXMud2lyZUhlYWRsaW5lLnRleHRDb250ZW50ID0gYnJpZWZpbmcud2lyZUhlYWRsaW5lO1xuICAgIHRoaXMud2lyZUJvZHkudGV4dENvbnRlbnQgPSBicmllZmluZy53aXJlQm9keTtcbiAgICB0aGlzLmFkdmlzb3JBdmF0YXIuc3JjID0gYWR2aXNvci5hdmF0YXI7XG4gICAgdGhpcy5hZHZpc29yQXZhdGFyLmFsdCA9IGFkdmlzb3IubmFtZTtcbiAgICB0aGlzLmFkdmlzb3JOYW1lLnRleHRDb250ZW50ID0gYCR7YWR2aXNvci5uYW1lfSBcdTAwQjcgJHthZHZpc29yLnJvbGV9YDtcbiAgICB0aGlzLmFkdmlzb3JRdW90ZS50ZXh0Q29udGVudCA9IGJyaWVmaW5nLmFkdmlzb3JRdW90ZTtcblxuICAgIC8vIEFjdGl2ZSBTdW5zZXQgQ2xhdXNlc1xuICAgIGlmIChzdGF0ZS5hY3RpdmVTdW5zZXRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5zdW5zZXRzTGlzdC5pbm5lckhUTUwgPSAnPHNwYW4gY2xhc3M9XCJzdW5zZXQtZW1wdHlcIj5Ob25lIGFjdGl2ZTwvc3Bhbj4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1bnNldHNMaXN0LmlubmVySFRNTCA9IHN0YXRlLmFjdGl2ZVN1bnNldHNcbiAgICAgICAgLm1hcChcbiAgICAgICAgICAocykgPT5cbiAgICAgICAgICAgIGA8c3BhbiBjbGFzcz1cInN1bnNldC1jaGlwXCI+JHtzLmNvZGV9IFx1MDBCNyAke3MudHVybnNSZW1haW5pbmd9VDwvc3Bhbj5gLFxuICAgICAgICApXG4gICAgICAgIC5qb2luKCcnKTtcbiAgICB9XG5cbiAgICAvLyBEaXJlY3RpdmUgQ2FyZHNcbiAgICB0aGlzLmRpcmVjdGl2ZXNHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZGlyIG9mIGJyaWVmaW5nLmRpcmVjdGl2ZXMpIHtcbiAgICAgIHRoaXMuZGlyZWN0aXZlc0dyaWQuYXBwZW5kQ2hpbGQodGhpcy5idWlsZERpcmVjdGl2ZUNhcmQoZGlyLCBzdGF0ZSkpO1xuICAgIH1cblxuICAgIC8vIEZvb3RlciAmIE5leHQgRGF5IGJ1dHRvblxuICAgIGNvbnN0IGFsbERvbmUgPSB0aGlzLmVuZ2luZS5hbGxEYXlEaXJlY3RpdmVzUmVzb2x2ZWQoKTtcbiAgICB0aGlzLm5leHREYXlCdG4uZGlzYWJsZWQgPSAhYWxsRG9uZTtcbiAgICBpZiAoc3RhdGUuZGF5ID49IHN0YXRlLnRvdGFsRGF5cykge1xuICAgICAgdGhpcy5uZXh0RGF5QnRuLnRleHRDb250ZW50ID0gJ1NlYWwgRmluYWwgUmVwb3J0JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5uZXh0RGF5QnRuLnRleHRDb250ZW50ID0gYEFkdmFuY2UgdG8gRGF5ICR7c3RhdGUuZGF5ICsgMX1gO1xuICAgIH1cblxuICAgIGNvbnN0IGlzVG91Y2ggPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhICYmXG4gICAgICB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChhbGxEb25lKSB7XG4gICAgICB0aGlzLmZvb3RlckhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICBzdGF0ZS5kYXkgPj0gc3RhdGUudG90YWxEYXlzXG4gICAgICAgICAgPyAnRmluYWwgZGlyZWN0aXZlcyBydWxlZC4gVGFwIHRvIGdlbmVyYXRlIHlvdXIgQ29uc3RpdHV0aW9uYWwgUmVwb3J0IENhcmQuJ1xuICAgICAgICAgIDogaXNUb3VjaFxuICAgICAgICAgID8gJ0JvdGggZGlyZWN0aXZlcyBydWxlZC4gVGFwIEFkdmFuY2UgdG8gb3BlbiB0aGUgbmV4dCBkYWlseSB3aXJlLidcbiAgICAgICAgICA6ICdCb3RoIGRpcmVjdGl2ZXMgcnVsZWQuIFByZXNzIEVOVEVSIG9yIGNsaWNrIEFkdmFuY2UgZm9yIG5leHQgd2lyZS4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZvb3RlckhpbnQudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgICAgID8gJ1RhcCBBcHByb3ZlLCBTdW5zZXQgQ2xhdXNlLCBvciBCbG9jayBvbiBib3RoIGV4ZWN1dGl2ZSBkaXJlY3RpdmVzLidcbiAgICAgICAgOiAnUmV2aWV3IGJvdGggZGlyZWN0aXZlcyAoS2V5cyAxOiBBcHByb3ZlIFx1MDBCNyAyOiBTdW5zZXQgXHUwMEI3IDM6IEJsb2NrKS4nO1xuICAgIH1cblxuICAgIC8vIEdhbWUgT3ZlciAvIENvbnN0aXR1dGlvbmFsIFJlcG9ydCBDYXJkXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiBzdGF0ZS5yZXN1bHQpIHtcbiAgICAgIHRoaXMucmVwb3J0VGl0bGUudGV4dENvbnRlbnQgPSBzdGF0ZS5yZXN1bHQucmVhc29uO1xuICAgICAgdGhpcy5yZXBvcnRTdWJ0aXRsZS50ZXh0Q29udGVudCA9IHN0YXRlLnJlc3VsdC52aWN0b3J5XG4gICAgICAgID8gYENhbXBhaWduIFNjb3JlOiAke3N0YXRlLnJlc3VsdC5zY29yZX0gXHUwMEI3IEVtZXJnZW5jeSBQb3dlcnMgV291bmQgRG93biBMYXdmdWxseWBcbiAgICAgICAgOiBgQ2FtcGFpZ24gU2NvcmU6ICR7c3RhdGUucmVzdWx0LnNjb3JlfSBcdTAwQjcgT3ZlcnNpZ2h0IFJldmlldyBUZXJtaW5hdGVkYDtcbiAgICAgIHRoaXMucmVwb3J0R3JhZGUudGV4dENvbnRlbnQgPSBzdGF0ZS5yZXN1bHQuZ3JhZGU7XG4gICAgICB0aGlzLnN0YXRSZXNwb25zZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLnJlc3BvbnNlfSVgO1xuICAgICAgdGhpcy5zdGF0TGliZXJ0aWVzLnRleHRDb250ZW50ID0gYCR7c3RhdGUubGliZXJ0aWVzfSVgO1xuICAgICAgdGhpcy5zdGF0QmFzZWxpbmUudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5iYXNlbGluZX0lYDtcbiAgICAgIHRoaXMuc3RhdFRydXN0LnRleHRDb250ZW50ID0gYCR7c3RhdGUudHJ1c3R9JWA7XG4gICAgICB0aGlzLnN0YXRTdW5zZXRzLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnBsYXllci5zdW5zZXRzRW5mb3JjZWQpO1xuICAgICAgdGhpcy5zdGF0VmV0b2VzLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnBsYXllci5vdmVycmVhY2hlc0Jsb2NrZWQpO1xuICAgICAgdGhpcy5yZXBvcnRTdW1tYXJ5LnRleHRDb250ZW50ID0gc3RhdGUucmVzdWx0LnN1bW1hcnk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZERpcmVjdGl2ZUNhcmQoZGlyOiBEaXJlY3RpdmVEZWYsIHN0YXRlOiBHYW1lU3RhdGUpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgcmVjb3JkID0gc3RhdGUuZGF5RGVjaXNpb25zW2Rpci5pZF07XG4gICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2FydGljbGUnKTtcbiAgICBjYXJkLmNsYXNzTmFtZSA9IGBkaXJlY3RpdmUtY2FyZCR7cmVjb3JkID8gJyByZXNvbHZlZCcgOiAnJ31gO1xuXG4gICAgY29uc3Qgcmlza0NsYXNzID1cbiAgICAgIGRpci5yaXNrID09PSAnVEFSR0VURUQgUkVMSUVGJ1xuICAgICAgICA/ICdyaXNrLWxvdydcbiAgICAgICAgOiBkaXIucmlzayA9PT0gJ1JFUVVJUkVTIFNVTlNFVCdcbiAgICAgICAgPyAncmlzay1tZWQnXG4gICAgICAgIDogJ3Jpc2staGlnaCc7XG5cbiAgICBjb25zdCBhcHAgPSBkaXIub3V0Y29tZXMuYXBwcm92ZTtcbiAgICBjb25zdCBzdW4gPSBkaXIub3V0Y29tZXMuc3Vuc2V0O1xuICAgIGNvbnN0IHZldCA9IGRpci5vdXRjb21lcy52ZXRvO1xuXG4gICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZGlyLXRvcFwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImRpci1jb2RlXCI+JHtkaXIuY29kZX08L3NwYW4+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaXItYmFkZ2VzXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZSBjYXRcIj4ke2Rpci5jYXRlZ29yeX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZSAke3Jpc2tDbGFzc31cIj4ke2Rpci5yaXNrfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxoMyBjbGFzcz1cImRpci10aXRsZVwiPiR7ZGlyLnRpdGxlfTwvaDM+XG4gICAgICA8cCBjbGFzcz1cImRpci1zdW1tYXJ5XCI+JHtkaXIuc3VtbWFyeX08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGlyLWltcGFjdHNcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImltcGFjdC1jb2xcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1oZWFkXCI+QXBwcm92ZTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1saW5lICR7ZGVsdGFDbGFzcyhhcHAucmVzcG9uc2UpfVwiPiR7Zm9ybWF0RGVsdGEoJ1Jlc3AnLCBhcHAucmVzcG9uc2UpfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1saW5lICR7ZGVsdGFDbGFzcyhhcHAuYmFzZWxpbmUpfVwiPiR7Zm9ybWF0RGVsdGEoJ0Jhc2UnLCBhcHAuYmFzZWxpbmUpfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1saW5lICR7ZGVsdGFDbGFzcyhhcHAudHJ1c3QpfVwiPiR7Zm9ybWF0RGVsdGEoJ1RydXN0JywgYXBwLnRydXN0KX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW1wYWN0LWNvbFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaW1wYWN0LWhlYWRcIj5TdW5zZXQgKCR7ZGlyLnN1bnNldFR1cm5zfVQpPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaW1wYWN0LWxpbmUgJHtkZWx0YUNsYXNzKHN1bi5yZXNwb25zZSl9XCI+JHtmb3JtYXREZWx0YSgnUmVzcCcsIHN1bi5yZXNwb25zZSl9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaW1wYWN0LWxpbmUgJHtkZWx0YUNsYXNzKHN1bi5iYXNlbGluZSl9XCI+JHtmb3JtYXREZWx0YSgnQmFzZScsIHN1bi5iYXNlbGluZSl9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaW1wYWN0LWxpbmUgJHtkZWx0YUNsYXNzKHN1bi50cnVzdCl9XCI+JHtmb3JtYXREZWx0YSgnVHJ1c3QnLCBzdW4udHJ1c3QpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJpbXBhY3QtY29sXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJpbXBhY3QtaGVhZFwiPkJsb2NrIC8gVmV0bzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1saW5lICR7ZGVsdGFDbGFzcyh2ZXQucmVzcG9uc2UpfVwiPiR7Zm9ybWF0RGVsdGEoJ1Jlc3AnLCB2ZXQucmVzcG9uc2UpfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImltcGFjdC1saW5lICR7ZGVsdGFDbGFzcyh2ZXQubGliZXJ0aWVzKX1cIj4ke2Zvcm1hdERlbHRhKCdMaWInLCB2ZXQubGliZXJ0aWVzKX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJpbXBhY3QtbGluZSAke2RlbHRhQ2xhc3ModmV0LnRydXN0KX1cIj4ke2Zvcm1hdERlbHRhKCdUcnVzdCcsIHZldC50cnVzdCl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBpZiAocmVjb3JkKSB7XG4gICAgICBjb25zdCBzdGFtcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc3RhbXAuY2xhc3NOYW1lID0gYHN0YW1wLW92ZXJsYXkgJHtyZWNvcmQuZGVjaXNpb259YDtcbiAgICAgIGNvbnN0IHN0YW1wVGV4dCA9XG4gICAgICAgIHJlY29yZC5kZWNpc2lvbiA9PT0gJ3N1bnNldCdcbiAgICAgICAgICA/IGBTVU5TRVQgJHtkaXIuc3Vuc2V0VHVybnN9VGBcbiAgICAgICAgICA6IHJlY29yZC5kZWNpc2lvbiA9PT0gJ3ZldG8nXG4gICAgICAgICAgPyAnVkVUT0VEJ1xuICAgICAgICAgIDogJ0FQUFJPVkVEJztcbiAgICAgIHN0YW1wLmlubmVySFRNTCA9XG4gICAgICAgIHJlY29yZC5kZWNpc2lvbiA9PT0gJ3N1bnNldCdcbiAgICAgICAgICA/IGA8aW1nIHNyYz1cImFzc2V0cy9zdGFtcF9zdW5zZXQucG5nXCIgYWx0PVwiU3Vuc2V0IFNlYWxcIiAvPjxzcGFuIGNsYXNzPVwic3RhbXAtbGFiZWxcIj4ke3N0YW1wVGV4dH08L3NwYW4+YFxuICAgICAgICAgIDogYDxzcGFuIGNsYXNzPVwic3RhbXAtbGFiZWxcIj4ke3N0YW1wVGV4dH08L3NwYW4+YDtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoc3RhbXApO1xuXG4gICAgICBjb25zdCBub3RlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBub3RlLmNsYXNzTmFtZSA9ICdyZXNvbHZlZC1ub3RlJztcbiAgICAgIG5vdGUudGV4dENvbnRlbnQgPSByZWNvcmQubm90ZTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQobm90ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGFjdGlvbnMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGFjdGlvbnMuY2xhc3NOYW1lID0gJ2Rpci1hY3Rpb25zJztcblxuICAgICAgY29uc3QgYnV0dG9uczogQXJyYXk8e1xuICAgICAgICB0eXBlOiBEZWNpc2lvblR5cGU7XG4gICAgICAgIGxhYmVsOiBzdHJpbmc7XG4gICAgICAgIHN1Yjogc3RyaW5nO1xuICAgICAgICBjbHM6IHN0cmluZztcbiAgICAgIH0+ID0gW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ2FwcHJvdmUnLFxuICAgICAgICAgIGxhYmVsOiBzdGF0ZS5qdWRpY2lhbEZyZWV6ZVR1cm5zID4gMCA/ICdGUk9aRU4nIDogJ0FQUFJPVkUnLFxuICAgICAgICAgIHN1Yjogc3RhdGUuanVkaWNpYWxGcmVlemVUdXJucyA+IDAgPyAnQ291cnQgSW5qdW5jdGlvbicgOiAnTm8gU3Vuc2V0JyxcbiAgICAgICAgICBjbHM6ICdhcHByb3ZlJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzdW5zZXQnLFxuICAgICAgICAgIGxhYmVsOiAnU1VOU0VUIENMQVVTRScsXG4gICAgICAgICAgc3ViOiBgJHtkaXIuc3Vuc2V0VHVybnN9VCArIFJldmlld2AsXG4gICAgICAgICAgY2xzOiAnc3Vuc2V0JyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd2ZXRvJyxcbiAgICAgICAgICBsYWJlbDogJ0JMT0NLIC8gVkVUTycsXG4gICAgICAgICAgc3ViOiAnUmVqZWN0IE9yZGVyJyxcbiAgICAgICAgICBjbHM6ICd2ZXRvJyxcbiAgICAgICAgfSxcbiAgICAgIF07XG5cbiAgICAgIGZvciAoY29uc3QgYiBvZiBidXR0b25zKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gYGFjdC1idG4gJHtiLmNsc31gO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSAhdGhpcy5lbmdpbmUuaXNBY3Rpb25BbGxvd2VkKGRpciwgYi50eXBlKTtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Bhbj4ke2IubGFiZWx9PC9zcGFuPjxzbWFsbD4ke2Iuc3VifTwvc21hbGw+YDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5kZWNpZGUoZGlyLmlkLCBiLnR5cGUpO1xuICAgICAgICB9KTtcbiAgICAgICAgYWN0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGFjdGlvbnMpO1xuICAgIH1cblxuICAgIHJldHVybiBjYXJkO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRnVsY3J1bUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDYW52YXNSZW5kZXJlciB9IGZyb20gJy4vY2FudmFzUmVuZGVyZXInO1xuaW1wb3J0IHsgRnVsY3J1bUVuZ2luZSB9IGZyb20gJy4vZW5naW5lJztcbmltcG9ydCB7IEZ1bGNydW1VSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHR5cGUgeyBEZWNpc2lvblR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgYSBmb250IGZhaWxzIHRvIHJlcG9ydCByZWFkeVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGJnQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgZnVsY3J1bUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmdWxjcnVtLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFiZ0NhbnZhcyB8fCAhZnVsY3J1bUNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignUmVxdWlyZWQgY2FudmFzIGVsZW1lbnRzIG5vdCBmb3VuZCcpO1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgRnVsY3J1bUF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBGdWxjcnVtRW5naW5lKCk7XG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IENhbnZhc1JlbmRlcmVyKGJnQ2FudmFzLCBmdWxjcnVtQ2FudmFzKTtcbiAgY29uc3QgdWkgPSBuZXcgRnVsY3J1bVVJKGVuZ2luZSwgYXVkaW8sIHJlbmRlcmVyKTtcbiAgdm9pZCBlbmdpbmUubG9hZExpZmV0aW1lKCk7XG5cbiAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiB7XG4gICAgcmVuZGVyZXIucmVzaXplKCk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdML0NhbnZhcyBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseSBpZiBldmVyIHRyaWdnZXJlZFxuICBiZ0NhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgaW5zcGVjdGlvbiAmIGF1dG9tYXRlZCBwbGF5dGVzdHNcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGVuZ2luZS5zdGF0ZTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGVuZ2luZS5zaW0oZHQpO1xuICAgICAgICByZW5kZXJlci5yZW5kZXIoZHQsIGVuZ2luZS5zdGF0ZSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGVuZ2luZS5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZW5naW5lLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGVuZ2luZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIGRlY2lkZShkaXJlY3RpdmVJZDogc3RyaW5nLCBkZWNpc2lvbjogRGVjaXNpb25UeXBlKSB7XG4gICAgICByZXR1cm4gZW5naW5lLmRlY2lkZShkaXJlY3RpdmVJZCwgZGVjaXNpb24pO1xuICAgIH0sXG4gICAgbmV4dERheSgpIHtcbiAgICAgIHJldHVybiBlbmdpbmUubmV4dERheSgpO1xuICAgIH0sXG4gIH07XG5cbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gbGFzdFRpbWUpIC8gMTAwMCkpO1xuICAgIGxhc3RUaW1lID0gbm93O1xuXG4gICAgaWYgKCFlbmdpbmUuc3RhdGUucGF1c2VkKSB7XG4gICAgICBlbmdpbmUuc2ltKGR0KTtcbiAgICAgIHVpLnBvbGxHYW1lcGFkKG5vdyk7XG4gICAgfVxuICAgIHJlbmRlcmVyLnJlbmRlcihkdCwgZW5naW5lLnN0YXRlKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH07XG5cbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVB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QUEsSUFDdEQ7QUFFQSxVQUFNLFFBQVEsSUFBSSxhQUFhO0FBQy9CLFNBQUssTUFBTSxRQUFRO0FBRW5CLFVBQU0sU0FBUyxJQUFJLGNBQWM7QUFDakMsVUFBTSxXQUFXLElBQUksZUFBZSxVQUFVLGFBQWE7QUFDM0QsVUFBTSxLQUFLLElBQUksVUFBVSxRQUFRLE9BQU8sUUFBUTtBQUNoRCxTQUFLLE9BQU8sYUFBYTtBQUV6QixVQUFNLFdBQVcsTUFBTTtBQUNyQixlQUFTLE9BQU87QUFBQSxJQUNsQjtBQUNBLFdBQU8saUJBQWlCLFVBQVUsUUFBUTtBQUcxQyxhQUFTLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ25ELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sT0FBTztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFPLElBQUksRUFBRTtBQUNiLG1CQUFTLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFBQSxRQUNsQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixlQUFPLE1BQU07QUFBQSxNQUNmO0FBQUEsTUFDQSxTQUFTO0FBQ1AsZUFBTyxPQUFPO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLGtCQUFrQjtBQUN4QixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsT0FBTyxhQUFxQixVQUF3QjtBQUNsRCxlQUFPLE9BQU8sT0FBTyxhQUFhLFFBQVE7QUFBQSxNQUM1QztBQUFBLE1BQ0EsVUFBVTtBQUNSLGVBQU8sT0FBTyxRQUFRO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBRUEsUUFBSSxXQUFXLFlBQVksSUFBSTtBQUMvQixVQUFNLE9BQU8sQ0FBQyxRQUFnQjtBQUM1QixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE9BQVEsTUFBTSxZQUFZLEdBQUksQ0FBQztBQUNsRSxpQkFBVztBQUVYLFVBQUksQ0FBQyxPQUFPLE1BQU0sUUFBUTtBQUN4QixlQUFPLElBQUksRUFBRTtBQUNiLFdBQUcsWUFBWSxHQUFHO0FBQUEsTUFDcEI7QUFDQSxlQUFTLE9BQU8sSUFBSSxPQUFPLEtBQUs7QUFDaEMsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUVBLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJFdmVudEVtaXR0ZXIiXQp9Cg==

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

  // ../tmp/pf-build-phaser-shim-ENaBIW/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ENaBIW/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/sound.ts
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_terminal.mp3",
    click: "assets/audio/sfx_click.wav",
    ticker: "assets/audio/sfx_ticker.wav",
    crane: "assets/audio/sfx_crane.wav",
    dispatch: "assets/audio/sfx_dispatch.wav",
    tariff: "assets/audio/sfx_tariff.wav",
    concession: "assets/audio/sfx_concession.wav",
    crash: "assets/audio/sfx_crash.wav",
    shift_end: "assets/audio/sfx_shift_end.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "tariff_tide_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loaded && !this.loadingPromise) {
        this.loadingPromise = this.audio.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      if (this.loadingPromise) {
        await this.loadingPromise;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, opts);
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

  // src/econ/config.ts
  var NATION_ORDER = ["AUR", "VRD", "SOL"];
  var NATIONS = {
    AUR: {
      id: "AUR",
      name: "Aurelia",
      currencyName: "Aurelian Crown",
      baseRate: 1,
      colorHex: "#f5b942",
      colorInt: 16103746,
      volatility: 0.09,
      retaliationRate: 1,
      shipTexture: "ship_aurelia",
      specialty: "Electronics Hub"
    },
    VRD: {
      id: "VRD",
      name: "Veridia",
      currencyName: "Veridian Mark",
      baseRate: 1.25,
      colorHex: "#2dd4a8",
      colorInt: 3003560,
      volatility: 0.11,
      retaliationRate: 1.15,
      shipTexture: "ship_veridia",
      specialty: "Agri & Bio-Trade"
    },
    SOL: {
      id: "SOL",
      name: "Solaria",
      currencyName: "Solarian Peso",
      baseRate: 0.85,
      colorHex: "#f4685d",
      colorInt: 16017501,
      volatility: 0.16,
      retaliationRate: 1.4,
      shipTexture: "ship_solaria",
      specialty: "Volatile Growth Market"
    }
  };
  function getShiftConfig(shift) {
    const s = Math.max(1, shift);
    return {
      shift: s,
      name: s === 1 ? "Morning Tide" : s === 2 ? "Tariff Squall" : `Global Surge ${s}`,
      durationSec: 120,
      targetVolume: 9500 + (s - 1) * 3e3,
      maxCpi: 135,
      minAccountBalance: -2400,
      minTreasury: -2e3,
      invoiceIntervalSec: Math.max(3.4, 5.2 - (s - 1) * 0.45),
      shockIntervalSec: Math.max(13, 20 - (s - 1) * 2.2)
    };
  }
  var TARIFF_STEPS = [0, 15, 30];
  var ECON_TIPS = {
    forex: {
      title: "Exchange Rates: Appreciation vs. Depreciation",
      body: "Rates show how much Foreign Currency (FC) 1 Harbor Dollar (HBD) buys.",
      bullets: [
        "HBD APPRECIATION (Rate \u2191): 1 HBD buys more FC \u2192 Imports cost less HBD (higher import margin), while domestic Exports become pricier for foreign buyers.",
        "HBD DEPRECIATION (Rate \u2193): 1 HBD buys less FC \u2192 Domestic Exports are cheaper abroad (higher export payout), while Imports cost more HBD.",
        "Watch the live sparklines and route Exports when HBD is weak, Imports when HBD is strong!"
      ]
    },
    invoices: {
      title: "Invoice Currency Conversion & Routing",
      body: "Each shipment is invoiced in the partner nation\u2019s currency and converts at the live market rate when routed.",
      bullets: [
        "EXPORT: Ships domestic Electronics/Agri abroad. Earns more HBD when HBD depreciates, but suffers if the partner imposes retaliatory tariffs.",
        "IMPORT: Brings foreign goods into port. Costs less HBD when HBD appreciates, and helps cool Domestic CPI when tariffs are low.",
        "Use PASS to decline unprofitable shipments during bad swings (small demurrage fee)."
      ]
    },
    cpi: {
      title: "Domestic Consumer Price Index (CPI)",
      body: "Tracks domestic consumer price pressure. Keep CPI below 135.0 to avoid an inflation crisis.",
      bullets: [
        "Raising protective import tariffs (15% or 30%) pushes CPI upward because consumers pay more for imported goods and components.",
        "Routing low-tariff imports cools CPI back toward 100.0."
      ]
    },
    balance: {
      title: "Current-Account Trade Balance",
      body: "Measures Net Exports (Exports minus Imports) across all three partner nations.",
      bullets: [
        "Exports push the scale right (Surplus); Imports push it left (Deficit).",
        "Keep the Current Account above -2,400 HBD by balancing export and import flows."
      ]
    },
    volume: {
      title: "Shift Trade Volume & Tariffs",
      body: "Hit the Shift Trade Volume target before time runs out while keeping CPI and Current Account healthy.",
      bullets: [
        "Raising tariffs invites Retaliatory Export Tariffs from that partner nation.",
        "When a partner retaliates (>0%), click MATCH to launch a reciprocal restriction and force a Concession (resetting their tariff to 0%!)."
      ]
    }
  };

  // src/econ/simulation.ts
  var TradeSimulation = class extends eventemitter3_default {
    screen = "title";
    shiftCfg = getShiftConfig(1);
    timeLeft = 120;
    score = 0;
    volume = 0;
    currentAccount = 0;
    cpi = 100;
    peakCpi = 100;
    concessionsWon = 0;
    routedCount = 0;
    activeNation = "AUR";
    nations;
    invoices = [];
    banner = null;
    summary = null;
    nextInvoiceId = 1;
    nextEventId = 1;
    invoiceSpawnTimer = 1;
    fxTickTimer = 0;
    shockTimer = 14;
    simTime = 0;
    seed = 1337;
    constructor() {
      super();
      this.nations = this.createInitialNations();
    }
    rand() {
      this.seed = this.seed * 1664525 + 1013904223 >>> 0;
      return this.seed / 4294967295;
    }
    createInitialNations() {
      const out = {};
      for (const id of NATION_ORDER) {
        const cfg = NATIONS[id];
        const history = [];
        for (let i = 0; i < 20; i++) {
          history.push(cfg.baseRate);
        }
        out[id] = {
          id,
          name: cfg.name,
          rate: cfg.baseRate,
          baseRate: cfg.baseRate,
          prevRate: cfg.baseRate,
          history,
          ourTariff: 0,
          retaliatoryTariff: 0,
          retaliationMeter: 0,
          restrictionTimer: 0,
          restrictionCooldown: 0,
          concessionsWon: 0,
          crashFlashTimer: 0
        };
      }
      return out;
    }
    getScreen() {
      return this.screen;
    }
    startShift(shiftNum = 1) {
      this.shiftCfg = getShiftConfig(shiftNum);
      this.screen = "playing";
      this.timeLeft = this.shiftCfg.durationSec;
      this.score = 0;
      this.volume = 0;
      this.currentAccount = 0;
      this.cpi = 100;
      this.peakCpi = 100;
      this.concessionsWon = 0;
      this.routedCount = 0;
      this.summary = null;
      this.banner = null;
      this.invoices = [];
      this.nations = this.createInitialNations();
      this.simTime = 0;
      this.fxTickTimer = 0;
      this.invoiceSpawnTimer = 0.6;
      this.shockTimer = this.shiftCfg.shockIntervalSec * 0.75;
      this.seed = 2026 + shiftNum * 7919;
      this.spawnInvoice("AUR", "EXPORT", "ELECTRONICS");
      this.spawnInvoice("VRD", "IMPORT", "AGRICULTURAL");
      if (shiftNum >= 2) {
        this.nations.SOL.retaliatoryTariff = 15;
        this.nations.SOL.retaliationMeter = 55;
        this.setBanner("SOLARIA OPENED SHIFT WITH 15% EXPORT TARIFF \u2014 USE MATCH QUOTA TO FORCE CONCESSION!", "info", "SOL", 6.5);
      } else {
        this.setBanner("SHIFT 1 LIVE \u2014 CONVERT INVOICES AT FAVORABLE HBD EXCHANGE RATES!", "info", void 0, 5.5);
      }
      this.emit("screenChange", this.screen);
      this.emit("update", this.getSnapshot());
    }
    pause() {
      if (this.screen === "playing") {
        this.screen = "paused";
        this.emit("screenChange", this.screen);
        this.emit("update", this.getSnapshot());
      }
    }
    resume() {
      if (this.screen === "paused") {
        this.screen = "playing";
        this.emit("screenChange", this.screen);
        this.emit("update", this.getSnapshot());
      }
    }
    step(dtSeconds) {
      const dt = Math.max(0, Math.min(dtSeconds, 0.25));
      this.simTime += dt;
      if (this.screen === "title") {
        this.fxTickTimer += dt;
        if (this.fxTickTimer >= 0.9) {
          this.fxTickTimer = 0;
          this.updateExchangeRates(0.9);
        }
        return;
      }
      if (this.screen !== "playing") return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.banner) {
        this.banner.timeLeft -= dt;
        if (this.banner.timeLeft <= 0) {
          this.banner = null;
        }
      }
      let totalTariffLoad = 0;
      for (const id of NATION_ORDER) {
        const n = this.nations[id];
        const cfg = NATIONS[id];
        if (n.crashFlashTimer > 0) n.crashFlashTimer = Math.max(0, n.crashFlashTimer - dt);
        if (n.restrictionCooldown > 0) n.restrictionCooldown = Math.max(0, n.restrictionCooldown - dt);
        if (n.restrictionTimer > 0) {
          n.restrictionTimer = Math.max(0, n.restrictionTimer - dt);
          this.cpi += 0.35 * dt;
          if (n.restrictionTimer === 0) {
            if (n.retaliatoryTariff > 0) {
              n.retaliatoryTariff = 0;
              n.retaliationMeter = 0;
              n.concessionsWon += 1;
              this.concessionsWon += 1;
              const bonus = 260;
              this.score += bonus;
              this.setBanner(
                `${cfg.name.toUpperCase()} CONCESSION! RETALIATORY TARIFF DROPPED TO 0% (+${bonus} HBD)`,
                "good",
                id,
                5.5
              );
              this.emit("concession", id, bonus);
            }
          }
        }
        totalTariffLoad += n.ourTariff;
        if (n.ourTariff > 0) {
          const pressure = n.ourTariff / 15 * 4.4 * cfg.retaliationRate;
          n.retaliationMeter = Math.min(100, n.retaliationMeter + pressure * dt);
          if (n.retaliationMeter >= 48 && n.retaliatoryTariff < 15) {
            n.retaliatoryTariff = 15;
            this.setBanner(
              `${cfg.name.toUpperCase()} RETALIATES! 15% TARIFF IMPOSED ON OUR EXPORTS`,
              "crash",
              id,
              5
            );
            this.emit("tariff", id, n.ourTariff, n.retaliatoryTariff);
          } else if (n.retaliationMeter >= 88 && n.retaliatoryTariff < 30) {
            n.retaliatoryTariff = 30;
            this.setBanner(
              `TRADE WAR ESCALATION! ${cfg.name.toUpperCase()} HIKES EXPORT TARIFF TO 30%`,
              "crash",
              id,
              5.5
            );
            this.emit("tariff", id, n.ourTariff, n.retaliatoryTariff);
          }
        } else {
          n.retaliationMeter = Math.max(0, n.retaliationMeter - 2.4 * dt);
          if (n.retaliationMeter < 20 && n.retaliatoryTariff > 0 && n.restrictionTimer === 0) {
            n.retaliatoryTariff = 0;
          }
        }
      }
      const targetCpi = 100 + totalTariffLoad * 0.58;
      const cpiDriftRate = totalTariffLoad > 0 ? 0.16 : 0.12;
      this.cpi += (targetCpi - this.cpi) * cpiDriftRate * dt;
      this.cpi = Math.max(94, Math.min(145, this.cpi));
      if (this.cpi > this.peakCpi) this.peakCpi = this.cpi;
      this.fxTickTimer += dt;
      if (this.fxTickTimer >= 0.75) {
        this.fxTickTimer -= 0.75;
        this.updateExchangeRates(0.75);
      }
      this.shockTimer -= dt;
      if (this.shockTimer <= 0) {
        this.shockTimer = this.shiftCfg.shockIntervalSec * (0.85 + this.rand() * 0.35);
        this.triggerCurrencyShock();
      }
      for (let i = this.invoices.length - 1; i >= 0; i--) {
        const inv = this.invoices[i];
        inv.timeLeft -= dt;
        if (inv.timeLeft <= 0) {
          this.invoices.splice(i, 1);
          this.score -= 35;
        }
      }
      this.invoiceSpawnTimer -= dt;
      if (this.invoiceSpawnTimer <= 0 && this.invoices.length < 3) {
        this.spawnInvoice();
        this.invoiceSpawnTimer = this.shiftCfg.invoiceIntervalSec * (0.8 + this.rand() * 0.35);
      }
      if (this.cpi >= this.shiftCfg.maxCpi) {
        this.finishShift(false, "Domestic Consumer Prices (CPI) spiked past 135.0 \u2014 Inflation Crisis!");
        return;
      }
      if (this.score <= this.shiftCfg.minTreasury) {
        this.finishShift(false, "Port Treasury fell into severe deficit. Watch FX swings and tariffs!");
        return;
      }
      if (this.timeLeft <= 0) {
        const volumeMet = this.volume >= this.shiftCfg.targetVolume;
        const accountHealthy = this.currentAccount >= this.shiftCfg.minAccountBalance;
        const won = volumeMet && accountHealthy;
        const reason = won ? "Target trade volume cleared with a sustainable current account and controlled CPI." : !volumeMet ? `Trade volume (${Math.round(this.volume).toLocaleString()} HBD) fell short of the ${this.shiftCfg.targetVolume.toLocaleString()} HBD shift goal.` : `Current-Account deficit (${Math.round(this.currentAccount).toLocaleString()} HBD) exceeded safe port limits.`;
        this.finishShift(won, reason);
        return;
      }
      this.emit("update", this.getSnapshot());
    }
    updateExchangeRates(stepSec) {
      for (const id of NATION_ORDER) {
        const n = this.nations[id];
        const cfg = NATIONS[id];
        n.prevRate = n.rate;
        const wave = Math.sin(this.simTime * (0.18 + cfg.volatility) + (id === "AUR" ? 0 : id === "VRD" ? 2.1 : 4.2));
        const meanPull = (cfg.baseRate - n.rate) * 0.22;
        const noise = (this.rand() - 0.5) * 2 * cfg.volatility * 0.28;
        const delta = (meanPull + wave * cfg.volatility * 0.12 + noise) * stepSec;
        n.rate = Math.max(cfg.baseRate * 0.68, Math.min(cfg.baseRate * 1.38, n.rate + delta));
        n.history.push(n.rate);
        if (n.history.length > 24) n.history.shift();
      }
    }
    triggerCurrencyShock() {
      const idx = Math.floor(this.rand() * NATION_ORDER.length);
      const id = NATION_ORDER[idx];
      const n = this.nations[id];
      const cfg = NATIONS[id];
      const hbdSurges = this.rand() > 0.45;
      const magnitude = 0.16 + this.rand() * 0.08;
      const oldRate = n.rate;
      n.rate = hbdSurges ? Math.min(cfg.baseRate * 1.42, n.rate * (1 + magnitude)) : Math.max(cfg.baseRate * 0.66, n.rate * (1 - magnitude));
      n.history.push(n.rate);
      if (n.history.length > 24) n.history.shift();
      n.crashFlashTimer = 2.6;
      const deltaPct = Math.round((n.rate - oldRate) / oldRate * 100);
      const msg = hbdSurges ? `${cfg.name.toUpperCase()} CURRENCY CRASH! HBD SURGES +${Math.abs(deltaPct)}% \u2014 ${id} IMPORTS CHEAPER, EXPORTS PRICIER!` : `${cfg.name.toUpperCase()} RATE HIKE! HBD DIPS -${Math.abs(deltaPct)}% \u2014 ${id} EXPORTS BOOM, IMPORTS PRICIER!`;
      this.setBanner(msg, "crash", id, 5.5);
      this.emit("crash", { nationId: id, deltaPct, message: msg });
    }
    spawnInvoice(forcedNation, forcedDir, forcedCargo) {
      const nationId = forcedNation ?? NATION_ORDER[Math.floor(this.rand() * NATION_ORDER.length)];
      const cfg = NATIONS[nationId];
      const direction = forcedDir ?? (this.currentAccount < -700 && this.rand() < 0.68 ? "EXPORT" : this.rand() < 0.52 ? "EXPORT" : "IMPORT");
      const cargo = forcedCargo ?? (nationId === "VRD" && this.rand() < 0.65 ? "AGRICULTURAL" : this.rand() < 0.55 ? "ELECTRONICS" : "AGRICULTURAL");
      const baseHbdValue = Math.round((850 + this.rand() * 850) / 50) * 50;
      const foreignAmount = Math.round(baseHbdValue * cfg.baseRate / 10) * 10;
      const maxTime = Math.max(15, 22 - (this.shiftCfg.shift - 1) * 1.5);
      this.invoices.push({
        id: this.nextInvoiceId++,
        nationId,
        direction,
        cargo,
        foreignAmount,
        baseHbdValue,
        timeLeft: maxTime,
        maxTime
      });
    }
    evaluateInvoice(inv) {
      const n = this.nations[inv.nationId];
      const convertedHbd = inv.foreignAmount / n.rate;
      const fxRatio = n.rate / n.baseRate;
      if (inv.direction === "EXPORT") {
        const tariffMult = 1 - n.retaliatoryTariff / 100;
        const grossHbd = convertedHbd * tariffMult;
        const productionCost = inv.baseHbdValue * 0.62;
        const netHbd = Math.round(grossHbd - productionCost);
        const fxDeltaPct = Math.round((1 / fxRatio - 1) * 100);
        return {
          netHbd,
          volumeHbd: Math.round(grossHbd),
          accountDelta: Math.round(grossHbd),
          fxDeltaPct,
          tariffDeltaPct: -n.retaliatoryTariff,
          cpiDelta: 0.3
        };
      } else {
        const domesticSaleValue = inv.baseHbdValue * 1.36;
        const tariffRate = n.ourTariff / 100;
        const tariffDutyCollected = convertedHbd * tariffRate * 0.45;
        const quotaFriction = n.restrictionTimer > 0 ? inv.baseHbdValue * 0.25 : 0;
        const netHbd = Math.round(domesticSaleValue - convertedHbd + tariffDutyCollected - quotaFriction);
        const fxDeltaPct = Math.round((fxRatio - 1) * 100);
        const cpiDelta = n.ourTariff === 0 ? -1.4 : n.ourTariff === 15 ? 1.8 : 4.2;
        return {
          netHbd,
          volumeHbd: Math.round(convertedHbd),
          accountDelta: -Math.round(convertedHbd),
          fxDeltaPct,
          tariffDeltaPct: n.ourTariff,
          cpiDelta
        };
      }
    }
    routeInvoice(invoiceId) {
      if (this.screen !== "playing") return false;
      const idx = this.invoices.findIndex((i) => i.id === invoiceId);
      if (idx === -1) return false;
      const inv = this.invoices[idx];
      const val = this.evaluateInvoice(inv);
      this.invoices.splice(idx, 1);
      this.activeNation = inv.nationId;
      this.score += val.netHbd;
      this.volume += val.volumeHbd;
      this.currentAccount += val.accountDelta;
      this.cpi = Math.max(94, Math.min(145, this.cpi + val.cpiDelta));
      if (this.cpi > this.peakCpi) this.peakCpi = this.cpi;
      this.routedCount += 1;
      if (this.invoices.length < 2) {
        this.invoiceSpawnTimer = Math.min(this.invoiceSpawnTimer, 0.9);
      }
      this.emit("routed", { invoice: inv, valuation: val });
      this.emit("update", this.getSnapshot());
      return true;
    }
    routeFirstForNation(nationId) {
      const inv = this.invoices.find((i) => i.nationId === nationId);
      if (!inv) return false;
      return this.routeInvoice(inv.id);
    }
    passInvoice(invoiceId) {
      if (this.screen !== "playing") return false;
      const idx = this.invoices.findIndex((i) => i.id === invoiceId);
      if (idx === -1) return false;
      const inv = this.invoices[idx];
      this.invoices.splice(idx, 1);
      this.score -= 15;
      this.emit("passed", inv);
      this.emit("update", this.getSnapshot());
      return true;
    }
    adjustTariff(nationId, deltaStep) {
      if (this.screen !== "playing") return;
      const n = this.nations[nationId];
      const curIdx = TARIFF_STEPS.indexOf(n.ourTariff);
      const nextIdx = Math.max(0, Math.min(TARIFF_STEPS.length - 1, curIdx + deltaStep));
      const nextTariff = TARIFF_STEPS[nextIdx];
      if (nextTariff === n.ourTariff) return;
      const increased = nextTariff > n.ourTariff;
      n.ourTariff = nextTariff;
      this.activeNation = nationId;
      if (increased) {
        this.cpi = Math.min(145, this.cpi + 1.8);
        n.retaliationMeter = Math.min(100, n.retaliationMeter + 14);
      }
      this.emit("tariff", nationId, n.ourTariff, n.retaliatoryTariff);
      this.emit("update", this.getSnapshot());
    }
    launchRestriction(nationId) {
      if (this.screen !== "playing") return false;
      const n = this.nations[nationId];
      const cfg = NATIONS[nationId];
      if (n.restrictionTimer > 0 || n.restrictionCooldown > 0) return false;
      this.activeNation = nationId;
      if (n.retaliatoryTariff > 0) {
        n.restrictionTimer = 7;
        n.restrictionCooldown = 16;
        this.setBanner(
          `MATCHING QUOTA ACTIVE ON ${cfg.name.toUpperCase()} \u2014 FORCING TARIFF CONCESSION IN 7s!`,
          "info",
          nationId,
          4.5
        );
        this.emit("tariff", nationId, n.ourTariff, n.retaliatoryTariff);
        this.emit("update", this.getSnapshot());
        return true;
      } else {
        n.restrictionCooldown = 10;
        n.retaliatoryTariff = 15;
        n.retaliationMeter = 60;
        this.cpi = Math.min(145, this.cpi + 2.5);
        this.setBanner(
          `UNPROVOKED QUOTA ON ${cfg.name.toUpperCase()}! PARTNER RETALIATED WITH 15% TARIFF`,
          "crash",
          nationId,
          5
        );
        this.emit("tariff", nationId, n.ourTariff, n.retaliatoryTariff);
        this.emit("update", this.getSnapshot());
        return true;
      }
    }
    setBanner(text, kind, nationId, duration = 4.5) {
      this.banner = {
        id: this.nextEventId++,
        text,
        kind,
        nationId,
        timeLeft: duration
      };
    }
    finishShift(won, reason) {
      this.screen = "gameover";
      let rank = "F";
      if (won) {
        if (this.score >= 3800 && this.peakCpi < 118 && this.currentAccount >= 0) rank = "S";
        else if (this.score >= 2400 && this.peakCpi < 126) rank = "A";
        else if (this.score >= 1200) rank = "B";
        else rank = "C";
      }
      const takeaway = !won ? this.cpi >= this.shiftCfg.maxCpi ? "Econ Takeaway: High protective tariffs raise domestic consumer prices (CPI). Lower tariffs and route affordable imports when HBD appreciates to cool inflation." : "Econ Takeaway: Route Exports when HBD depreciates (weaker HBD = stronger foreign demand) and Imports when HBD appreciates to keep trade volume and balance healthy." : this.concessionsWon > 0 ? `Econ Takeaway: Great trade diplomacy! You used ${this.concessionsWon} matching restriction(s) to force partner tariff concessions while navigating live currency swings.` : "Econ Takeaway: Solid currency desk coordination! You leveraged HBD appreciation for cheaper imports and HBD depreciation for higher export margins.";
      this.summary = {
        shiftNumber: this.shiftCfg.shift,
        won,
        reason,
        rank,
        score: Math.round(this.score),
        volume: Math.round(this.volume),
        targetVolume: this.shiftCfg.targetVolume,
        currentAccount: Math.round(this.currentAccount),
        cpi: Number(this.cpi.toFixed(1)),
        peakCpi: Number(this.peakCpi.toFixed(1)),
        concessionsWon: this.concessionsWon,
        routedCount: this.routedCount,
        takeaway
      };
      this.emit("shiftEnd", this.summary);
      this.emit("screenChange", this.screen);
      this.emit("update", this.getSnapshot());
    }
    getSnapshot() {
      const nationsCopy = {};
      for (const id of NATION_ORDER) {
        const n = this.nations[id];
        nationsCopy[id] = { ...n, history: [...n.history] };
      }
      return {
        screen: this.screen,
        shift: this.shiftCfg.shift,
        timeLeft: this.timeLeft,
        score: Math.round(this.score),
        lives: Math.max(0, Math.round((this.shiftCfg.maxCpi - this.cpi) / 10)),
        volume: Math.round(this.volume),
        targetVolume: this.shiftCfg.targetVolume,
        currentAccount: Math.round(this.currentAccount),
        cpi: Number(this.cpi.toFixed(1)),
        peakCpi: Number(this.peakCpi.toFixed(1)),
        concessionsWon: this.concessionsWon,
        routedCount: this.routedCount,
        player: {
          activeNation: this.activeNation,
          treasury: Math.round(this.score),
          cpi: Number(this.cpi.toFixed(1))
        },
        nations: nationsCopy,
        invoices: this.invoices.map((i) => ({ ...i })),
        banner: this.banner ? { ...this.banner } : null,
        summary: this.summary ? { ...this.summary } : null
      };
    }
  };

  // src/scenes/PortScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var PortScene = class extends import_phaser.default.Scene {
    sim;
    onBerthClick;
    waterTile;
    quayDeck;
    crashOverlay;
    berths = {};
    decorContainers = [];
    wakeLines = [];
    elapsed = 0;
    boundResize;
    boundRouted;
    boundCrash;
    boundConcession;
    constructor() {
      super({ key: "PortScene" });
    }
    setDependencies(sim, onBerthClick) {
      this.sim = sim;
      this.onBerthClick = onBerthClick;
    }
    preload() {
      this.load.image("harbor_water", "assets/backgrounds/harbor_water.png");
      this.load.image("port_dock_deck", "assets/backgrounds/port_dock_deck.png");
      this.load.image("ship_aurelia", "assets/sprites/ship_aurelia.png");
      this.load.image("ship_veridia", "assets/sprites/ship_veridia.png");
      this.load.image("ship_solaria", "assets/sprites/ship_solaria.png");
      this.load.image("gantry_crane", "assets/sprites/gantry_crane.png");
      this.load.image("container_elec", "assets/sprites/container_elec.png");
      this.load.image("container_agri", "assets/sprites/container_agri.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.waterTile = this.add.tileSprite(w * 0.5, h * 0.5, w, h, "harbor_water").setDepth(0);
      this.wakeLines = [];
      for (let i = 0; i < 12; i++) {
        const wake = this.add.rectangle(
          import_phaser.default.Math.Between(0, Math.max(100, w)),
          import_phaser.default.Math.Between(Math.round(h * 0.44), Math.round(h * 0.92)),
          import_phaser.default.Math.Between(36, 90),
          2,
          8053503,
          0.14
        ).setDepth(1);
        this.wakeLines.push(wake);
      }
      this.quayDeck = this.add.tileSprite(w * 0.5, h * 0.24, w, Math.max(180, h * 0.44), "port_dock_deck").setDepth(2);
      this.decorContainers = [];
      for (let i = 0; i < 6; i++) {
        const tex = i % 2 === 0 ? "container_elec" : "container_agri";
        const c = this.add.image(0, 0, tex).setDepth(3).setAlpha(0.92);
        this.decorContainers.push(c);
      }
      this.berths = {};
      NATION_ORDER.forEach((nationId, idx) => {
        const cfg = NATIONS[nationId];
        const ship = this.add.image(0, 0, cfg.shipTexture).setDepth(4).setInteractive({ useHandCursor: true });
        ship.on("pointerdown", () => {
          this.onBerthClick?.(nationId);
        });
        const crane = this.add.image(0, 0, "gantry_crane").setDepth(6);
        const beacon = this.add.circle(0, 0, 7, cfg.colorInt, 0.95).setDepth(7);
        const berthLabel = this.add.text(0, 0, `BERTH ${idx + 1} \u2022 ${nationId}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          color: "#ffffff",
          backgroundColor: "rgba(7, 17, 28, 0.78)",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5, 0.5).setDepth(8);
        const rateLabel = this.add.text(0, 0, `${cfg.baseRate.toFixed(2)} ${nationId}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: cfg.colorHex,
          backgroundColor: "rgba(7, 17, 28, 0.75)",
          padding: { x: 5, y: 1 }
        }).setOrigin(0.5, 0.5).setDepth(8);
        this.berths[nationId] = {
          nationId,
          ship,
          crane,
          beacon,
          berthLabel,
          rateLabel,
          baseShipX: 0,
          baseShipY: 0,
          baseCraneX: 0,
          baseCraneY: 0,
          craneBusy: false,
          bobPhase: idx * 2.1
        };
      });
      this.crashOverlay = this.add.rectangle(w * 0.5, h * 0.5, w, h, 16724807, 0).setDepth(20);
      this.layoutPort(w, h);
      this.boundResize = () => {
        this.layoutPort(this.scale.width, this.scale.height);
      };
      this.scale.on("resize", this.boundResize);
      if (this.sim) {
        this.boundRouted = (payload) => this.animateCargoTransfer(payload);
        this.boundCrash = (payload) => this.animateCurrencyCrash(payload);
        this.boundConcession = (nationId, bonus) => this.animateConcession(nationId, bonus);
        this.sim.on("routed", this.boundRouted);
        this.sim.on("crash", this.boundCrash);
        this.sim.on("concession", this.boundConcession);
      }
      this.events.once("shutdown", () => {
        if (this.boundResize) this.scale.off("resize", this.boundResize);
        if (this.sim) {
          if (this.boundRouted) this.sim.off("routed", this.boundRouted);
          if (this.boundCrash) this.sim.off("crash", this.boundCrash);
          if (this.boundConcession) this.sim.off("concession", this.boundConcession);
        }
      });
    }
    layoutPort(w, h) {
      if (!this.waterTile || !this.quayDeck) return;
      this.waterTile.setPosition(w * 0.5, h * 0.5).setSize(w, h);
      const compact = h < 500 || w < 860;
      const quayBottomY = compact ? h * 0.44 : h * 0.45;
      const quayHeight = Math.max(150, quayBottomY + 24);
      this.quayDeck.setPosition(w * 0.5, quayBottomY - quayHeight * 0.5).setSize(w, quayHeight);
      const deckTileScale = quayHeight / 1024;
      this.quayDeck.setTileScale(deckTileScale, deckTileScale);
      this.crashOverlay.setPosition(w * 0.5, h * 0.5).setSize(w, h);
      const colXs = [w * 0.2, w * 0.5, w * 0.8];
      const shipScale = import_phaser.default.Math.Clamp(w / 3 / 560, 0.34, compact ? 0.52 : 0.68);
      const craneScale = import_phaser.default.Math.Clamp(h / 1950, 0.22, compact ? 0.32 : 0.44);
      const shipY = quayBottomY + (compact ? 42 : 56);
      const craneY = quayBottomY - (compact ? 18 : 26);
      NATION_ORDER.forEach((id, idx) => {
        const b = this.berths[id];
        if (!b) return;
        b.baseShipX = colXs[idx];
        b.baseShipY = shipY;
        b.baseCraneX = colXs[idx];
        b.baseCraneY = craneY;
        b.ship.setPosition(b.baseShipX, b.baseShipY).setScale(shipScale);
        if (!b.craneBusy) {
          b.crane.setPosition(b.baseCraneX, b.baseCraneY);
        }
        b.crane.setScale(craneScale);
        b.beacon.setPosition(b.baseShipX - b.ship.displayWidth * 0.42, quayBottomY - 12);
        b.berthLabel.setPosition(b.baseShipX, quayBottomY - (compact ? 64 : 84));
        b.rateLabel.setPosition(b.baseShipX, shipY + (compact ? 30 : 40));
      });
      const contScale = import_phaser.default.Math.Clamp(w / 7200, 0.09, 0.16);
      const yardY = quayBottomY - (compact ? 48 : 66);
      const containerXs = [w * 0.08, w * 0.34, w * 0.37, w * 0.63, w * 0.66, w * 0.92];
      this.decorContainers.forEach((c, i) => {
        c.setPosition(containerXs[i] ?? w * 0.5, yardY + i % 2 * 18).setScale(contScale);
      });
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      if (this.waterTile) {
        this.waterTile.tilePositionX += 11 * dt;
        this.waterTile.tilePositionY += 3 * dt;
      }
      const w = this.scale.width;
      for (const wake of this.wakeLines) {
        wake.x += 18 * dt;
        if (wake.x - wake.width > w) {
          wake.x = -wake.width;
        }
      }
      const snap = this.sim?.getSnapshot();
      for (const id of NATION_ORDER) {
        const b = this.berths[id];
        if (!b) continue;
        const bobY = Math.sin(this.elapsed * 1.8 + b.bobPhase) * 2.5;
        const bobAngle = Math.sin(this.elapsed * 1.1 + b.bobPhase) * 0.6;
        b.ship.y = b.baseShipY + bobY;
        b.ship.angle = bobAngle;
        if (!b.craneBusy) {
          b.crane.x = b.baseCraneX + Math.sin(this.elapsed * 0.55 + b.bobPhase) * 14;
        }
        if (snap) {
          const ns = snap.nations[id];
          const diff = (ns.rate - ns.baseRate) / ns.baseRate * 100;
          const sign = diff >= 0 ? "+" : "";
          b.rateLabel.setText(`${ns.rate.toFixed(2)} ${id} (${sign}${diff.toFixed(0)}%)`);
          const pulse = ns.crashFlashTimer > 0 ? 0.4 + Math.abs(Math.sin(this.elapsed * 12)) * 0.6 : 0.9;
          b.beacon.setAlpha(pulse);
        }
      }
    }
    animateCargoTransfer(payload) {
      const { invoice, valuation } = payload;
      const b = this.berths[invoice.nationId];
      if (!b) return;
      b.craneBusy = true;
      const tex = invoice.cargo === "ELECTRONICS" ? "container_elec" : "container_agri";
      const isExport = invoice.direction === "EXPORT";
      const startY = isExport ? b.baseCraneY - 34 : b.baseShipY;
      const endY = isExport ? b.baseShipY : b.baseCraneY - 34;
      const cargoSprite = this.add.image(b.baseCraneX, startY, tex).setDepth(9).setScale(import_phaser.default.Math.Clamp(this.scale.width / 6200, 0.11, 0.18));
      this.tweens.add({
        targets: b.crane,
        x: b.baseShipX,
        duration: 240,
        ease: "Sine.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: cargoSprite,
            y: endY,
            scaleX: cargoSprite.scaleX * 1.14,
            scaleY: cargoSprite.scaleY * 1.14,
            duration: 380,
            ease: "Cubic.easeInOut",
            onComplete: () => {
              cargoSprite.destroy();
              b.craneBusy = false;
            }
          });
        }
      });
      this.tweens.add({
        targets: b.ship,
        scaleX: b.ship.scaleX * 1.03,
        scaleY: b.ship.scaleY * 1.03,
        yoyo: true,
        duration: 180,
        ease: "Quad.easeOut"
      });
      const sign = valuation.netHbd >= 0 ? "+" : "";
      const color = valuation.netHbd >= 0 ? "#2dd4a8" : "#ff6b6b";
      const popup = this.add.text(b.baseShipX, b.baseShipY - 26, `${sign}${valuation.netHbd} HBD`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        color,
        stroke: "#040c14",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(15);
      this.tweens.add({
        targets: popup,
        y: popup.y - 46,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => popup.destroy()
      });
    }
    animateCurrencyCrash(payload) {
      this.cameras.main.shake(320, 55e-4);
      this.crashOverlay.setAlpha(0.24);
      this.tweens.add({
        targets: this.crashOverlay,
        alpha: 0,
        duration: 480,
        ease: "Quad.easeOut"
      });
      const b = this.berths[payload.nationId];
      if (b) {
        const sign = payload.deltaPct >= 0 ? "+" : "";
        const alertTxt = this.add.text(b.baseShipX, b.baseShipY - 12, `FX SHOCK ${sign}${payload.deltaPct}%`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "16px",
          color: "#ff5e6c",
          stroke: "#040c14",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(16);
        this.tweens.add({
          targets: alertTxt,
          y: alertTxt.y - 42,
          alpha: 0,
          duration: 1200,
          ease: "Sine.easeOut",
          onComplete: () => alertTxt.destroy()
        });
      }
    }
    animateConcession(nationId, bonus) {
      const b = this.berths[nationId];
      if (!b) return;
      const txt = this.add.text(b.baseShipX, b.baseShipY - 20, `CONCESSION +${bonus} HBD!`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "17px",
        color: "#4ef5c0",
        stroke: "#040c14",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(16);
      this.tweens.add({
        targets: txt,
        y: txt.y - 48,
        alpha: 0,
        duration: 1300,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
  };

  // src/ui/hud.ts
  var HudController = class {
    sim;
    sound;
    topBar = document.getElementById("top-bar");
    bottomDock = document.getElementById("bottom-dock");
    eventBanner = document.getElementById("event-banner");
    nationsGrid = document.getElementById("nations-grid");
    invoiceList = document.getElementById("invoice-list");
    shiftLabel = document.getElementById("shift-label");
    hudTimer = document.getElementById("hud-timer");
    hudVolume = document.getElementById("hud-volume");
    barVolume = document.getElementById("bar-volume");
    scaleBeam = document.getElementById("scale-beam");
    hudBalance = document.getElementById("hud-balance");
    hudCpi = document.getElementById("hud-cpi");
    barCpi = document.getElementById("bar-cpi");
    hudScore = document.getElementById("hud-score");
    btnEcon = document.getElementById("btn-econ");
    btnPause = document.getElementById("btn-pause");
    btnMute = document.getElementById("btn-mute");
    tooltipEl = document.getElementById("econ-tooltip");
    tipTitle = document.getElementById("tip-title");
    tipBody = document.getElementById("tip-body");
    tipBullets = document.getElementById("tip-bullets");
    btnCloseTip = document.getElementById("btn-close-tip");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    summaryOverlay = document.getElementById("summary-overlay");
    summaryKicker = document.getElementById("summary-kicker");
    summaryTitle = document.getElementById("summary-title");
    summaryStats = document.getElementById("summary-stats");
    summaryTakeaway = document.getElementById("summary-takeaway");
    btnNextShift = document.getElementById("btn-next-shift");
    btnRestart = document.getElementById("btn-restart");
    pauseOverlay = document.getElementById("pause-overlay");
    btnResume = document.getElementById("btn-resume");
    btnPauseRestart = document.getElementById("btn-pause-restart");
    currentShift = 1;
    lastUiRenderMs = 0;
    constructor(sim, sound) {
      this.sim = sim;
      this.sound = sound;
      this.bindStaticControls();
      this.bindSimulationEvents();
      this.syncMuteLabel();
    }
    bindStaticControls() {
      this.btnStart.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.play("click");
        this.currentShift = 1;
        this.sim.startShift(1);
      });
      this.btnNextShift.addEventListener("click", () => {
        this.sound.play("click");
        this.currentShift += 1;
        this.sim.startShift(this.currentShift);
      });
      this.btnRestart.addEventListener("click", () => {
        this.sound.play("click");
        this.sim.startShift(this.currentShift);
      });
      this.btnPause.addEventListener("click", () => {
        this.sound.play("click");
        if (this.sim.getScreen() === "playing") this.sim.pause();
        else if (this.sim.getScreen() === "paused") this.sim.resume();
      });
      this.btnResume.addEventListener("click", () => {
        this.sound.play("click");
        this.sim.resume();
      });
      this.btnPauseRestart.addEventListener("click", () => {
        this.sound.play("click");
        this.sim.startShift(this.currentShift);
      });
      this.btnMute.addEventListener("click", () => {
        void this.sound.unlockAndStartBgm();
        this.sound.toggleMute();
        this.syncMuteLabel();
      });
      this.btnEcon.addEventListener("click", () => {
        this.sound.play("click");
        if (this.tooltipEl.classList.contains("hidden")) {
          this.showTip("forex");
        } else {
          this.tooltipEl.classList.add("hidden");
        }
      });
      this.btnCloseTip.addEventListener("click", () => {
        this.sound.play("click");
        this.tooltipEl.classList.add("hidden");
      });
      document.querySelectorAll(".info-dot").forEach((dot) => {
        const tipKey = dot.dataset.tip ?? "forex";
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          this.sound.play("click");
          this.showTip(tipKey);
        });
      });
      this.nationsGrid.addEventListener("click", (e) => {
        const target = e.target.closest("button[data-action]");
        if (!target) return;
        const nationId = target.dataset.nation;
        const action = target.dataset.action;
        if (!nationId || !action) return;
        if (action === "tariff-up") {
          this.sim.adjustTariff(nationId, 1);
        } else if (action === "tariff-down") {
          this.sim.adjustTariff(nationId, -1);
        } else if (action === "match") {
          this.sim.launchRestriction(nationId);
        }
      });
      this.invoiceList.addEventListener("click", (e) => {
        const target = e.target.closest("button[data-action]");
        if (!target) return;
        const invId = Number(target.dataset.id);
        const action = target.dataset.action;
        if (!invId || !action) return;
        if (action === "route") {
          this.sim.routeInvoice(invId);
        } else if (action === "pass") {
          this.sound.play("click");
          this.sim.passInvoice(invId);
        }
      });
    }
    bindSimulationEvents() {
      this.sim.on("screenChange", (screen) => {
        this.titleOverlay.classList.toggle("hidden", screen !== "title");
        this.pauseOverlay.classList.toggle("hidden", screen !== "paused");
        this.summaryOverlay.classList.toggle("hidden", screen !== "gameover");
        const showHud = screen === "playing";
        this.topBar.classList.toggle("hidden", !showHud);
        this.bottomDock.classList.toggle("hidden", !showHud);
        if (!showHud) {
          this.eventBanner.classList.add("hidden");
          this.tooltipEl.classList.add("hidden");
        }
      });
      this.sim.on("routed", () => {
        this.sound.play("crane", { volume: 0.72 });
        this.sound.play("dispatch", { volume: 0.65 });
        this.render(this.sim.getSnapshot(), true);
      });
      this.sim.on("tariff", () => {
        this.sound.play("tariff", { volume: 0.7 });
        this.render(this.sim.getSnapshot(), true);
      });
      this.sim.on("concession", () => {
        this.sound.play("concession", { volume: 0.85 });
        this.render(this.sim.getSnapshot(), true);
      });
      this.sim.on("crash", () => {
        this.sound.play("crash", { volume: 0.8 });
        this.render(this.sim.getSnapshot(), true);
      });
      this.sim.on("shiftEnd", (summary) => {
        this.sound.play("shift_end", { volume: 0.75 });
        this.renderSummary(summary);
      });
      this.sim.on("update", (snap) => {
        this.render(snap, false);
      });
    }
    syncMuteLabel() {
      const muted = this.sound.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.btnMute.classList.toggle("active", !muted);
    }
    showTip(key) {
      const tip = ECON_TIPS[key] ?? ECON_TIPS.forex;
      this.tipTitle.textContent = tip.title;
      this.tipBody.textContent = tip.body;
      this.tipBullets.innerHTML = tip.bullets.map((b) => `<li>${b}</li>`).join("");
      this.tooltipEl.classList.remove("hidden");
    }
    render(snap, force) {
      const now = performance.now();
      if (!force && now - this.lastUiRenderMs < 110) return;
      this.lastUiRenderMs = now;
      this.shiftLabel.textContent = `SHIFT ${snap.shift}`;
      const mins = Math.floor(snap.timeLeft / 60);
      const secs = Math.floor(snap.timeLeft % 60);
      this.hudTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.hudTimer.className = `hud-value ${snap.timeLeft < 20 ? "warn" : ""}`;
      this.hudVolume.textContent = `${snap.volume.toLocaleString()} / ${snap.targetVolume.toLocaleString()}`;
      const volPct = Math.min(100, snap.volume / Math.max(1, snap.targetVolume) * 100);
      this.barVolume.style.width = `${volPct.toFixed(1)}%`;
      this.barVolume.style.background = volPct >= 100 ? "var(--emerald)" : "var(--cyan)";
      const tilt = Math.max(-18, Math.min(18, snap.currentAccount / 2200 * 18));
      this.scaleBeam.style.transform = `rotate(${tilt.toFixed(1)}deg)`;
      const balSign = snap.currentAccount >= 0 ? "+" : "";
      this.hudBalance.textContent = `${balSign}${snap.currentAccount.toLocaleString()} HBD`;
      this.hudBalance.className = `hud-value ${snap.currentAccount < -1600 ? "bad" : snap.currentAccount >= 0 ? "good" : "warn"}`;
      this.hudCpi.textContent = snap.cpi.toFixed(1);
      this.hudCpi.className = `hud-value ${snap.cpi >= 124 ? "bad" : snap.cpi >= 112 ? "warn" : "good"}`;
      const cpiPct = Math.max(0, Math.min(100, (snap.cpi - 95) / 40 * 100));
      this.barCpi.style.width = `${cpiPct.toFixed(1)}%`;
      this.barCpi.style.background = snap.cpi >= 124 ? "var(--danger)" : snap.cpi >= 112 ? "var(--amber)" : "var(--emerald)";
      const scoreSign = snap.score >= 0 ? "+" : "";
      this.hudScore.textContent = `${scoreSign}${snap.score.toLocaleString()} HBD`;
      this.hudScore.className = `hud-value ${snap.score >= 0 ? "good" : "bad"}`;
      if (snap.banner) {
        this.eventBanner.textContent = snap.banner.text;
        this.eventBanner.className = snap.banner.kind === "crash" ? "crash" : snap.banner.kind === "good" ? "good" : "";
      } else {
        this.eventBanner.className = "hidden";
      }
      this.renderNations(snap);
      this.renderInvoices(snap);
    }
    renderNations(snap) {
      const cardsHtml = NATION_ORDER.map((id) => {
        const n = snap.nations[id];
        const cfg = NATIONS[id];
        const pct = (n.rate - n.baseRate) / n.baseRate * 100;
        const sign = pct >= 0 ? "+" : "";
        const strengthClass = pct >= 4 ? "strong" : pct <= -4 ? "weak" : "neutral";
        const strengthText = pct >= 4 ? "HBD \u2191" : pct <= -4 ? "HBD \u2193" : "EVEN";
        const fxHint = pct >= 4 ? "Imports cheaper \u2022 Exports \u2193" : pct <= -4 ? "Exports boom \u2022 Imports \u2193" : "Balanced FX conversion";
        const sparkline = this.buildSparkline(n.history, cfg.colorHex, n.baseRate);
        const matchReady = n.retaliatoryTariff > 0 && n.restrictionTimer === 0 && n.restrictionCooldown === 0;
        const matchDisabled = n.restrictionTimer > 0 || n.restrictionCooldown > 0;
        const matchLabel = n.restrictionTimer > 0 ? `QUOTA ${Math.ceil(n.restrictionTimer)}s` : n.restrictionCooldown > 0 ? `CD ${Math.ceil(n.restrictionCooldown)}s` : "MATCH";
        return `
        <div class="nation-card ${n.crashFlashTimer > 0 ? "flash-crash" : ""}" style="border-top-color:${cfg.colorHex};">
          <div class="nation-top">
            <span class="nation-name" style="color:${cfg.colorHex};">${id} ${cfg.name}</span>
            <span class="fx-tag ${strengthClass}">${strengthText}</span>
          </div>
          <div class="rate-row">
            <span class="rate-num">${n.rate.toFixed(2)}</span>
            <span class="rate-delta ${pct >= 0 ? "up" : "down"}">${sign}${pct.toFixed(1)}%</span>
          </div>
          ${sparkline}
          <div class="fx-effect-hint">${fxHint}</div>
          <div class="retal-row">
            <span>TARIFF: <strong>${n.ourTariff}%</strong></span>
            <span class="retal-val ${n.retaliatoryTariff > 0 ? "active" : ""}">RETAL: ${n.retaliatoryTariff}%</span>
          </div>
          <div class="tariff-controls">
            <div class="tariff-btn-group">
              <button class="mini-btn" data-action="tariff-down" data-nation="${id}" ${n.ourTariff === 0 ? "disabled" : ""}>\u2212</button>
              <button class="mini-btn" data-action="tariff-up" data-nation="${id}" ${n.ourTariff === 30 ? "disabled" : ""}>+</button>
            </div>
            <button class="match-btn ${matchReady ? "ready" : ""}" data-action="match" data-nation="${id}" ${matchDisabled ? "disabled" : ""} title="Launch matching trade restriction to force partner tariff concession">${matchLabel}</button>
          </div>
        </div>
      `;
      }).join("");
      this.nationsGrid.innerHTML = cardsHtml;
    }
    buildSparkline(history, color, baseRate) {
      const w = 120;
      const h = 24;
      const min = Math.min(...history, baseRate * 0.85);
      const max = Math.max(...history, baseRate * 1.15);
      const span = Math.max(0.01, max - min);
      const pts = history.map((val, i) => {
        const x = i / Math.max(1, history.length - 1) * w;
        const y = h - 3 - (val - min) / span * (h - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      const baseY = h - 3 - (baseRate - min) / span * (h - 6);
      return `
      <svg class="sparkline-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="0" y1="${baseY.toFixed(1)}" x2="${w}" y2="${baseY.toFixed(1)}" stroke="rgba(255,255,255,0.18)" stroke-dasharray="3 3" stroke-width="1" />
        <polyline fill="none" stroke="${color}" stroke-width="2" points="${pts}" />
      </svg>
    `;
    }
    renderInvoices(snap) {
      const slots = [];
      for (let i = 0; i < 3; i++) {
        const inv = snap.invoices[i];
        if (!inv) {
          slots.push(`<div class="empty-slot">AWAITING VESSEL<br/>MANIFEST...</div>`);
          continue;
        }
        const cfg = NATIONS[inv.nationId];
        const val = this.sim.evaluateInvoice(inv);
        const timerPct = Math.max(0, Math.min(100, inv.timeLeft / inv.maxTime * 100));
        const hbdSign = val.netHbd >= 0 ? "+" : "";
        const fxSign = val.fxDeltaPct >= 0 ? "+" : "";
        const cargoShort = inv.cargo === "ELECTRONICS" ? "ELEC" : "AGRI";
        slots.push(`
        <div class="invoice-card" style="border-left-color:${cfg.colorHex};">
          <div class="inv-head">
            <span class="inv-dir ${inv.direction.toLowerCase()}">${inv.direction}</span>
            <span class="inv-cargo" style="color:${cfg.colorHex};">${inv.nationId} &bull; ${cargoShort}</span>
          </div>
          <div class="inv-amounts">
            <span class="inv-foreign">${inv.foreignAmount.toLocaleString()} ${inv.nationId} @ ${snap.nations[inv.nationId].rate.toFixed(2)}</span>
            <span class="inv-hbd ${val.netHbd >= 0 ? "profit" : "loss"}">${hbdSign}${val.netHbd} HBD</span>
          </div>
          <div class="inv-mods">
            <span class="mod-pill ${val.fxDeltaPct >= 0 ? "pos" : "neg"}">FX ${fxSign}${val.fxDeltaPct}%</span>
            ${val.tariffDeltaPct !== 0 ? `<span class="mod-pill ${inv.direction === "EXPORT" ? "neg" : "pos"}">TAR ${val.tariffDeltaPct > 0 ? "+" : ""}${val.tariffDeltaPct}%</span>` : ""}
          </div>
          <div class="inv-timer-track">
            <div class="inv-timer-bar" style="width:${timerPct.toFixed(1)}%; background:${timerPct < 28 ? "var(--coral)" : "var(--cyan)"};"></div>
          </div>
          <div class="inv-actions">
            <button class="btn-route" data-action="route" data-id="${inv.id}">ROUTE [${i + 1}]</button>
            <button class="btn-pass" data-action="pass" data-id="${inv.id}">PASS</button>
          </div>
        </div>
      `);
      }
      this.invoiceList.innerHTML = slots.join("");
    }
    renderSummary(summary) {
      this.summaryKicker.textContent = summary.won ? `SHIFT ${summary.shiftNumber} CLEARED \u2022 RANK ${summary.rank}` : `SHIFT ${summary.shiftNumber} HALTED \u2022 PORT ALERT`;
      this.summaryTitle.textContent = summary.won ? "TRADE LEDGER BALANCED" : "TERMINAL DEFICIT / CPI ALERT";
      const balSign = summary.currentAccount >= 0 ? "+" : "";
      const scoreSign = summary.score >= 0 ? "+" : "";
      this.summaryStats.innerHTML = `
      <div class="summary-box">
        <div class="k">NET TREASURY</div>
        <div class="v" style="color:${summary.score >= 0 ? "var(--emerald)" : "var(--coral)"};">${scoreSign}${summary.score.toLocaleString()} HBD</div>
      </div>
      <div class="summary-box">
        <div class="k">TRADE VOLUME</div>
        <div class="v" style="color:var(--cyan);">${summary.volume.toLocaleString()} / ${summary.targetVolume.toLocaleString()}</div>
      </div>
      <div class="summary-box">
        <div class="k">CURRENT ACCOUNT</div>
        <div class="v" style="color:${summary.currentAccount >= 0 ? "var(--emerald)" : "var(--amber)"};">${balSign}${summary.currentAccount.toLocaleString()} HBD</div>
      </div>
      <div class="summary-box">
        <div class="k">PEAK CPI / CONCESSIONS</div>
        <div class="v">${summary.peakCpi.toFixed(1)} CPI &bull; ${summary.concessionsWon} WON</div>
      </div>
    `;
      this.summaryTakeaway.innerHTML = `<strong>${summary.reason}</strong><br/><br/>${summary.takeaway}`;
      this.btnNextShift.classList.toggle("hidden", !summary.won);
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const sim = new TradeSimulation();
    const sound = new SoundController();
    const hud = new HudController(sim, sound);
    let bestScore = await loadState("tariff_tide_best_score", 0);
    sim.on("shiftEnd", (summary) => {
      if (summary.won && summary.score > bestScore) {
        bestScore = summary.score;
        void saveState("tariff_tide_best_score", bestScore);
      }
    });
    const portScene = new PortScene();
    portScene.setDependencies(sim, (nationId) => {
      void sound.unlockAndStartBgm();
      if (sim.getScreen() === "playing") {
        const routed = sim.routeFirstForNation(nationId);
        if (!routed) {
          sound.play("ticker", { volume: 0.45 });
        }
      }
    });
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#07111c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scene: [portScene],
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      }
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    let lastFrameMs = performance.now();
    let gamepadCooldown = 0;
    const tick = (nowMs) => {
      const dt = Math.min((nowMs - lastFrameMs) / 1e3, 0.1);
      lastFrameMs = nowMs;
      sim.step(dt);
      if (gamepadCooldown > 0) {
        gamepadCooldown -= dt;
      } else if (typeof navigator.getGamepads === "function") {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad && sim.getScreen() === "playing") {
          const snap = sim.getSnapshot();
          if (pad.buttons[0]?.pressed && snap.invoices[0]) {
            sim.routeInvoice(snap.invoices[0].id);
            gamepadCooldown = 0.35;
          } else if (pad.buttons[1]?.pressed && snap.invoices[1]) {
            sim.routeInvoice(snap.invoices[1].id);
            gamepadCooldown = 0.35;
          } else if (pad.buttons[2]?.pressed && snap.invoices[2]) {
            sim.routeInvoice(snap.invoices[2].id);
            gamepadCooldown = 0.35;
          } else if (pad.buttons[9]?.pressed) {
            sim.pause();
            gamepadCooldown = 0.4;
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const screen = sim.getScreen();
      if (e.code === "KeyM") {
        void sound.unlockAndStartBgm();
        sound.toggleMute();
        hud.syncMuteLabel();
        return;
      }
      if (screen === "title" && (e.code === "Enter" || e.code === "Space")) {
        e.preventDefault();
        void sound.unlockAndStartBgm();
        sound.play("click");
        sim.startShift(1);
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        if (screen === "playing") {
          e.preventDefault();
          sim.pause();
        } else if (screen === "paused") {
          e.preventDefault();
          sim.resume();
        }
        return;
      }
      if (screen === "playing") {
        const snap = sim.getSnapshot();
        if (e.key === "1" && snap.invoices[0]) sim.routeInvoice(snap.invoices[0].id);
        else if (e.key === "2" && snap.invoices[1]) sim.routeInvoice(snap.invoices[1].id);
        else if (e.key === "3" && snap.invoices[2]) sim.routeInvoice(snap.invoices[2].id);
      }
    });
    const handle = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.render(sim.getSnapshot(), true);
      },
      pause() {
        sim.pause();
      },
      resume() {
        sim.resume();
      },
      startShift(shiftNum = 1) {
        sim.startShift(shiftNum);
      },
      routeInvoice(invoiceId) {
        return sim.routeInvoice(invoiceId);
      },
      adjustTariff(nationId, delta) {
        sim.adjustTariff(nationId, delta);
      },
      launchRestriction(nationId) {
        return sim.launchRestriction(nationId);
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUVOYUJJVy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NvdW5kLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2Vjb24vY29uZmlnLnRzIiwgIi4uL3NyYy9lY29uL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9Qb3J0U2NlbmUudHMiLCAiLi4vc3JjL3VpL2h1ZC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8vc291bmQnO1xuaW1wb3J0IHsgVHJhZGVTaW11bGF0aW9uIH0gZnJvbSAnLi9lY29uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgUG9ydFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvUG9ydFNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL2h1ZCc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIE5hdGlvbklkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBUcmFkZVNpbXVsYXRpb24oKTtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgc291bmQpO1xuXG4gIC8vIExvYWQgcGVyc2lzdGVkIGJlc3Qgc2NvcmUgc2lsZW50bHkgaW4gYmFja2dyb3VuZFxuICBsZXQgYmVzdFNjb3JlID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oJ3RhcmlmZl90aWRlX2Jlc3Rfc2NvcmUnLCAwKTtcbiAgc2ltLm9uKCdzaGlmdEVuZCcsIChzdW1tYXJ5KSA9PiB7XG4gICAgaWYgKHN1bW1hcnkud29uICYmIHN1bW1hcnkuc2NvcmUgPiBiZXN0U2NvcmUpIHtcbiAgICAgIGJlc3RTY29yZSA9IHN1bW1hcnkuc2NvcmU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgndGFyaWZmX3RpZGVfYmVzdF9zY29yZScsIGJlc3RTY29yZSk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBwb3J0U2NlbmUgPSBuZXcgUG9ydFNjZW5lKCk7XG4gIHBvcnRTY2VuZS5zZXREZXBlbmRlbmNpZXMoc2ltLCAobmF0aW9uSWQ6IE5hdGlvbklkKSA9PiB7XG4gICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmIChzaW0uZ2V0U2NyZWVuKCkgPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3Qgcm91dGVkID0gc2ltLnJvdXRlRmlyc3RGb3JOYXRpb24obmF0aW9uSWQpO1xuICAgICAgaWYgKCFyb3V0ZWQpIHtcbiAgICAgICAgc291bmQucGxheSgndGlja2VyJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICB9XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MTExYycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgIH0sXG4gICAgc2NlbmU6IFtwb3J0U2NlbmVdLFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gTWFpbiBmaXhlZC1zdGVwIHNpbXVsYXRpb24gbG9vcCBob29rZWQgdG8gcmVxdWVzdEFuaW1hdGlvbkZyYW1lXG4gIGxldCBsYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBsZXQgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICBjb25zdCB0aWNrID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3dNcyAtIGxhc3RGcmFtZU1zKSAvIDEwMDAsIDAuMSk7XG4gICAgbGFzdEZyYW1lTXMgPSBub3dNcztcblxuICAgIHNpbS5zdGVwKGR0KTtcblxuICAgIC8vIE9wdGlvbmFsIGhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyAoQS9CL1ggcm91dGUgaW52b2ljZXMgMS0zLCBTdGFydCBwYXVzZXMpXG4gICAgaWYgKGdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIGdhbWVwYWRDb29sZG93biAtPSBkdDtcbiAgICB9IGVsc2UgaWYgKHR5cGVvZiBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICAgIGlmIChwYWQgJiYgc2ltLmdldFNjcmVlbigpID09PSAncGxheWluZycpIHtcbiAgICAgICAgY29uc3Qgc25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgJiYgc25hcC5pbnZvaWNlc1swXSkge1xuICAgICAgICAgIHNpbS5yb3V0ZUludm9pY2Uoc25hcC5pbnZvaWNlc1swXS5pZCk7XG4gICAgICAgICAgZ2FtZXBhZENvb2xkb3duID0gMC4zNTtcbiAgICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZCAmJiBzbmFwLmludm9pY2VzWzFdKSB7XG4gICAgICAgICAgc2ltLnJvdXRlSW52b2ljZShzbmFwLmludm9pY2VzWzFdLmlkKTtcbiAgICAgICAgICBnYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkICYmIHNuYXAuaW52b2ljZXNbMl0pIHtcbiAgICAgICAgICBzaW0ucm91dGVJbnZvaWNlKHNuYXAuaW52b2ljZXNbMl0uaWQpO1xuICAgICAgICAgIGdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbOV0/LnByZXNzZWQpIHtcbiAgICAgICAgICBzaW0ucGF1c2UoKTtcbiAgICAgICAgICBnYW1lcGFkQ29vbGRvd24gPSAwLjQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgIGNvbnN0IHNjcmVlbiA9IHNpbS5nZXRTY3JlZW4oKTtcblxuICAgIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgaHVkLnN5bmNNdXRlTGFiZWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHNpbS5zdGFydFNoaWZ0KDEpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChlLmNvZGUgPT09ICdLZXlQJyB8fCBlLmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0ucGF1c2UoKTtcbiAgICAgIH0gZWxzZSBpZiAoc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNpbS5yZXN1bWUoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHNuYXAgPSBzaW0uZ2V0U25hcHNob3QoKTtcbiAgICAgIGlmIChlLmtleSA9PT0gJzEnICYmIHNuYXAuaW52b2ljZXNbMF0pIHNpbS5yb3V0ZUludm9pY2Uoc25hcC5pbnZvaWNlc1swXS5pZCk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInICYmIHNuYXAuaW52b2ljZXNbMV0pIHNpbS5yb3V0ZUludm9pY2Uoc25hcC5pbnZvaWNlc1sxXS5pZCk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnICYmIHNuYXAuaW52b2ljZXNbMl0pIHNpbS5yb3V0ZUludm9pY2Uoc25hcC5pbnZvaWNlc1syXS5pZCk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgZGVidWdnaW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgaHVkLnJlbmRlcihzaW0uZ2V0U25hcHNob3QoKSwgdHJ1ZSk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnRTaGlmdChzaGlmdE51bSA9IDEpIHtcbiAgICAgIHNpbS5zdGFydFNoaWZ0KHNoaWZ0TnVtKTtcbiAgICB9LFxuICAgIHJvdXRlSW52b2ljZShpbnZvaWNlSWQ6IG51bWJlcikge1xuICAgICAgcmV0dXJuIHNpbS5yb3V0ZUludm9pY2UoaW52b2ljZUlkKTtcbiAgICB9LFxuICAgIGFkanVzdFRhcmlmZihuYXRpb25JZDogTmF0aW9uSWQsIGRlbHRhOiBudW1iZXIpIHtcbiAgICAgIHNpbS5hZGp1c3RUYXJpZmYobmF0aW9uSWQsIGRlbHRhKTtcbiAgICB9LFxuICAgIGxhdW5jaFJlc3RyaWN0aW9uKG5hdGlvbklkOiBOYXRpb25JZCkge1xuICAgICAgcmV0dXJuIHNpbS5sYXVuY2hSZXN0cmljdGlvbihuYXRpb25JZCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICd0aWNrZXInXG4gIHwgJ2NyYW5lJ1xuICB8ICdkaXNwYXRjaCdcbiAgfCAndGFyaWZmJ1xuICB8ICdjb25jZXNzaW9uJ1xuICB8ICdjcmFzaCdcbiAgfCAnc2hpZnRfZW5kJztcblxuY29uc3QgQVVESU9fVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3Rlcm1pbmFsLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICB0aWNrZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2tlci53YXYnLFxuICBjcmFuZTogJ2Fzc2V0cy9hdWRpby9zZnhfY3JhbmUud2F2JyxcbiAgZGlzcGF0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X2Rpc3BhdGNoLndhdicsXG4gIHRhcmlmZjogJ2Fzc2V0cy9hdWRpby9zZnhfdGFyaWZmLndhdicsXG4gIGNvbmNlc3Npb246ICdhc3NldHMvYXVkaW8vc2Z4X2NvbmNlc3Npb24ud2F2JyxcbiAgY3Jhc2g6ICdhc3NldHMvYXVkaW8vc2Z4X2NyYXNoLndhdicsXG4gIHNoaWZ0X2VuZDogJ2Fzc2V0cy9hdWRpby9zZnhfc2hpZnRfZW5kLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RhcmlmZl90aWRlX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydEJnbSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQgJiYgIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLmF1ZGlvXG4gICAgICAgIC5sb2FkKEFVRElPX1RSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAodGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBOYXRpb25Db25maWcsIE5hdGlvbklkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTkFUSU9OX09SREVSOiBOYXRpb25JZFtdID0gWydBVVInLCAnVlJEJywgJ1NPTCddO1xuXG5leHBvcnQgY29uc3QgTkFUSU9OUzogUmVjb3JkPE5hdGlvbklkLCBOYXRpb25Db25maWc+ID0ge1xuICBBVVI6IHtcbiAgICBpZDogJ0FVUicsXG4gICAgbmFtZTogJ0F1cmVsaWEnLFxuICAgIGN1cnJlbmN5TmFtZTogJ0F1cmVsaWFuIENyb3duJyxcbiAgICBiYXNlUmF0ZTogMS4wLFxuICAgIGNvbG9ySGV4OiAnI2Y1Yjk0MicsXG4gICAgY29sb3JJbnQ6IDB4ZjViOTQyLFxuICAgIHZvbGF0aWxpdHk6IDAuMDksXG4gICAgcmV0YWxpYXRpb25SYXRlOiAxLjAsXG4gICAgc2hpcFRleHR1cmU6ICdzaGlwX2F1cmVsaWEnLFxuICAgIHNwZWNpYWx0eTogJ0VsZWN0cm9uaWNzIEh1YicsXG4gIH0sXG4gIFZSRDoge1xuICAgIGlkOiAnVlJEJyxcbiAgICBuYW1lOiAnVmVyaWRpYScsXG4gICAgY3VycmVuY3lOYW1lOiAnVmVyaWRpYW4gTWFyaycsXG4gICAgYmFzZVJhdGU6IDEuMjUsXG4gICAgY29sb3JIZXg6ICcjMmRkNGE4JyxcbiAgICBjb2xvckludDogMHgyZGQ0YTgsXG4gICAgdm9sYXRpbGl0eTogMC4xMSxcbiAgICByZXRhbGlhdGlvblJhdGU6IDEuMTUsXG4gICAgc2hpcFRleHR1cmU6ICdzaGlwX3ZlcmlkaWEnLFxuICAgIHNwZWNpYWx0eTogJ0FncmkgJiBCaW8tVHJhZGUnLFxuICB9LFxuICBTT0w6IHtcbiAgICBpZDogJ1NPTCcsXG4gICAgbmFtZTogJ1NvbGFyaWEnLFxuICAgIGN1cnJlbmN5TmFtZTogJ1NvbGFyaWFuIFBlc28nLFxuICAgIGJhc2VSYXRlOiAwLjg1LFxuICAgIGNvbG9ySGV4OiAnI2Y0Njg1ZCcsXG4gICAgY29sb3JJbnQ6IDB4ZjQ2ODVkLFxuICAgIHZvbGF0aWxpdHk6IDAuMTYsXG4gICAgcmV0YWxpYXRpb25SYXRlOiAxLjQsXG4gICAgc2hpcFRleHR1cmU6ICdzaGlwX3NvbGFyaWEnLFxuICAgIHNwZWNpYWx0eTogJ1ZvbGF0aWxlIEdyb3d0aCBNYXJrZXQnLFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBTaGlmdENvbmZpZyB7XG4gIHNoaWZ0OiBudW1iZXI7XG4gIG5hbWU6IHN0cmluZztcbiAgZHVyYXRpb25TZWM6IG51bWJlcjtcbiAgdGFyZ2V0Vm9sdW1lOiBudW1iZXI7XG4gIG1heENwaTogbnVtYmVyO1xuICBtaW5BY2NvdW50QmFsYW5jZTogbnVtYmVyO1xuICBtaW5UcmVhc3VyeTogbnVtYmVyO1xuICBpbnZvaWNlSW50ZXJ2YWxTZWM6IG51bWJlcjtcbiAgc2hvY2tJbnRlcnZhbFNlYzogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hpZnRDb25maWcoc2hpZnQ6IG51bWJlcik6IFNoaWZ0Q29uZmlnIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDEsIHNoaWZ0KTtcbiAgcmV0dXJuIHtcbiAgICBzaGlmdDogcyxcbiAgICBuYW1lOiBzID09PSAxID8gJ01vcm5pbmcgVGlkZScgOiBzID09PSAyID8gJ1RhcmlmZiBTcXVhbGwnIDogYEdsb2JhbCBTdXJnZSAke3N9YCxcbiAgICBkdXJhdGlvblNlYzogMTIwLFxuICAgIHRhcmdldFZvbHVtZTogOTUwMCArIChzIC0gMSkgKiAzMDAwLFxuICAgIG1heENwaTogMTM1LFxuICAgIG1pbkFjY291bnRCYWxhbmNlOiAtMjQwMCxcbiAgICBtaW5UcmVhc3VyeTogLTIwMDAsXG4gICAgaW52b2ljZUludGVydmFsU2VjOiBNYXRoLm1heCgzLjQsIDUuMiAtIChzIC0gMSkgKiAwLjQ1KSxcbiAgICBzaG9ja0ludGVydmFsU2VjOiBNYXRoLm1heCgxMywgMjAgLSAocyAtIDEpICogMi4yKSxcbiAgfTtcbn1cblxuZXhwb3J0IGNvbnN0IFRBUklGRl9TVEVQUyA9IFswLCAxNSwgMzBdO1xuXG5leHBvcnQgaW50ZXJmYWNlIEVjb25UaXBDb250ZW50IHtcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICBidWxsZXRzOiBzdHJpbmdbXTtcbn1cblxuZXhwb3J0IGNvbnN0IEVDT05fVElQUzogUmVjb3JkPHN0cmluZywgRWNvblRpcENvbnRlbnQ+ID0ge1xuICBmb3JleDoge1xuICAgIHRpdGxlOiAnRXhjaGFuZ2UgUmF0ZXM6IEFwcHJlY2lhdGlvbiB2cy4gRGVwcmVjaWF0aW9uJyxcbiAgICBib2R5OiAnUmF0ZXMgc2hvdyBob3cgbXVjaCBGb3JlaWduIEN1cnJlbmN5IChGQykgMSBIYXJib3IgRG9sbGFyIChIQkQpIGJ1eXMuJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnSEJEIEFQUFJFQ0lBVElPTiAoUmF0ZSBcdTIxOTEpOiAxIEhCRCBidXlzIG1vcmUgRkMgXHUyMTkyIEltcG9ydHMgY29zdCBsZXNzIEhCRCAoaGlnaGVyIGltcG9ydCBtYXJnaW4pLCB3aGlsZSBkb21lc3RpYyBFeHBvcnRzIGJlY29tZSBwcmljaWVyIGZvciBmb3JlaWduIGJ1eWVycy4nLFxuICAgICAgJ0hCRCBERVBSRUNJQVRJT04gKFJhdGUgXHUyMTkzKTogMSBIQkQgYnV5cyBsZXNzIEZDIFx1MjE5MiBEb21lc3RpYyBFeHBvcnRzIGFyZSBjaGVhcGVyIGFicm9hZCAoaGlnaGVyIGV4cG9ydCBwYXlvdXQpLCB3aGlsZSBJbXBvcnRzIGNvc3QgbW9yZSBIQkQuJyxcbiAgICAgICdXYXRjaCB0aGUgbGl2ZSBzcGFya2xpbmVzIGFuZCByb3V0ZSBFeHBvcnRzIHdoZW4gSEJEIGlzIHdlYWssIEltcG9ydHMgd2hlbiBIQkQgaXMgc3Ryb25nIScsXG4gICAgXSxcbiAgfSxcbiAgaW52b2ljZXM6IHtcbiAgICB0aXRsZTogJ0ludm9pY2UgQ3VycmVuY3kgQ29udmVyc2lvbiAmIFJvdXRpbmcnLFxuICAgIGJvZHk6ICdFYWNoIHNoaXBtZW50IGlzIGludm9pY2VkIGluIHRoZSBwYXJ0bmVyIG5hdGlvblx1MjAxOXMgY3VycmVuY3kgYW5kIGNvbnZlcnRzIGF0IHRoZSBsaXZlIG1hcmtldCByYXRlIHdoZW4gcm91dGVkLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ0VYUE9SVDogU2hpcHMgZG9tZXN0aWMgRWxlY3Ryb25pY3MvQWdyaSBhYnJvYWQuIEVhcm5zIG1vcmUgSEJEIHdoZW4gSEJEIGRlcHJlY2lhdGVzLCBidXQgc3VmZmVycyBpZiB0aGUgcGFydG5lciBpbXBvc2VzIHJldGFsaWF0b3J5IHRhcmlmZnMuJyxcbiAgICAgICdJTVBPUlQ6IEJyaW5ncyBmb3JlaWduIGdvb2RzIGludG8gcG9ydC4gQ29zdHMgbGVzcyBIQkQgd2hlbiBIQkQgYXBwcmVjaWF0ZXMsIGFuZCBoZWxwcyBjb29sIERvbWVzdGljIENQSSB3aGVuIHRhcmlmZnMgYXJlIGxvdy4nLFxuICAgICAgJ1VzZSBQQVNTIHRvIGRlY2xpbmUgdW5wcm9maXRhYmxlIHNoaXBtZW50cyBkdXJpbmcgYmFkIHN3aW5ncyAoc21hbGwgZGVtdXJyYWdlIGZlZSkuJyxcbiAgICBdLFxuICB9LFxuICBjcGk6IHtcbiAgICB0aXRsZTogJ0RvbWVzdGljIENvbnN1bWVyIFByaWNlIEluZGV4IChDUEkpJyxcbiAgICBib2R5OiAnVHJhY2tzIGRvbWVzdGljIGNvbnN1bWVyIHByaWNlIHByZXNzdXJlLiBLZWVwIENQSSBiZWxvdyAxMzUuMCB0byBhdm9pZCBhbiBpbmZsYXRpb24gY3Jpc2lzLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ1JhaXNpbmcgcHJvdGVjdGl2ZSBpbXBvcnQgdGFyaWZmcyAoMTUlIG9yIDMwJSkgcHVzaGVzIENQSSB1cHdhcmQgYmVjYXVzZSBjb25zdW1lcnMgcGF5IG1vcmUgZm9yIGltcG9ydGVkIGdvb2RzIGFuZCBjb21wb25lbnRzLicsXG4gICAgICAnUm91dGluZyBsb3ctdGFyaWZmIGltcG9ydHMgY29vbHMgQ1BJIGJhY2sgdG93YXJkIDEwMC4wLicsXG4gICAgXSxcbiAgfSxcbiAgYmFsYW5jZToge1xuICAgIHRpdGxlOiAnQ3VycmVudC1BY2NvdW50IFRyYWRlIEJhbGFuY2UnLFxuICAgIGJvZHk6ICdNZWFzdXJlcyBOZXQgRXhwb3J0cyAoRXhwb3J0cyBtaW51cyBJbXBvcnRzKSBhY3Jvc3MgYWxsIHRocmVlIHBhcnRuZXIgbmF0aW9ucy4nLFxuICAgIGJ1bGxldHM6IFtcbiAgICAgICdFeHBvcnRzIHB1c2ggdGhlIHNjYWxlIHJpZ2h0IChTdXJwbHVzKTsgSW1wb3J0cyBwdXNoIGl0IGxlZnQgKERlZmljaXQpLicsXG4gICAgICAnS2VlcCB0aGUgQ3VycmVudCBBY2NvdW50IGFib3ZlIC0yLDQwMCBIQkQgYnkgYmFsYW5jaW5nIGV4cG9ydCBhbmQgaW1wb3J0IGZsb3dzLicsXG4gICAgXSxcbiAgfSxcbiAgdm9sdW1lOiB7XG4gICAgdGl0bGU6ICdTaGlmdCBUcmFkZSBWb2x1bWUgJiBUYXJpZmZzJyxcbiAgICBib2R5OiAnSGl0IHRoZSBTaGlmdCBUcmFkZSBWb2x1bWUgdGFyZ2V0IGJlZm9yZSB0aW1lIHJ1bnMgb3V0IHdoaWxlIGtlZXBpbmcgQ1BJIGFuZCBDdXJyZW50IEFjY291bnQgaGVhbHRoeS4nLFxuICAgIGJ1bGxldHM6IFtcbiAgICAgICdSYWlzaW5nIHRhcmlmZnMgaW52aXRlcyBSZXRhbGlhdG9yeSBFeHBvcnQgVGFyaWZmcyBmcm9tIHRoYXQgcGFydG5lciBuYXRpb24uJyxcbiAgICAgICdXaGVuIGEgcGFydG5lciByZXRhbGlhdGVzICg+MCUpLCBjbGljayBNQVRDSCB0byBsYXVuY2ggYSByZWNpcHJvY2FsIHJlc3RyaWN0aW9uIGFuZCBmb3JjZSBhIENvbmNlc3Npb24gKHJlc2V0dGluZyB0aGVpciB0YXJpZmYgdG8gMCUhKS4nLFxuICAgIF0sXG4gIH0sXG59O1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBnZXRTaGlmdENvbmZpZywgTkFUSU9OX09SREVSLCBOQVRJT05TLCBUQVJJRkZfU1RFUFMsIHR5cGUgU2hpZnRDb25maWcgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgdHlwZSB7XG4gIENhcmdvVHlwZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEludm9pY2UsXG4gIEludm9pY2VEaXJlY3Rpb24sXG4gIEludm9pY2VWYWx1YXRpb24sXG4gIE1hcmtldEV2ZW50LFxuICBOYXRpb25JZCxcbiAgTmF0aW9uU3RhdGUsXG4gIFNoaWZ0U3VtbWFyeSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJvdXRlZEV2ZW50UGF5bG9hZCB7XG4gIGludm9pY2U6IEludm9pY2U7XG4gIHZhbHVhdGlvbjogSW52b2ljZVZhbHVhdGlvbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBDcmFzaEV2ZW50UGF5bG9hZCB7XG4gIG5hdGlvbklkOiBOYXRpb25JZDtcbiAgZGVsdGFQY3Q6IG51bWJlcjtcbiAgbWVzc2FnZTogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNpbXVsYXRpb25FdmVudHMge1xuICB1cGRhdGU6IFtHYW1lU3RhdGVTbmFwc2hvdF07XG4gIHJvdXRlZDogW1JvdXRlZEV2ZW50UGF5bG9hZF07XG4gIHBhc3NlZDogW0ludm9pY2VdO1xuICBjcmFzaDogW0NyYXNoRXZlbnRQYXlsb2FkXTtcbiAgdGFyaWZmOiBbTmF0aW9uSWQsIG51bWJlciwgbnVtYmVyXTtcbiAgY29uY2Vzc2lvbjogW05hdGlvbklkLCBudW1iZXJdO1xuICBzaGlmdEVuZDogW1NoaWZ0U3VtbWFyeV07XG4gIHNjcmVlbkNoYW5nZTogW0dhbWVTY3JlZW5dO1xufVxuXG5leHBvcnQgY2xhc3MgVHJhZGVTaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbXVsYXRpb25FdmVudHM+IHtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHNoaWZ0Q2ZnOiBTaGlmdENvbmZpZyA9IGdldFNoaWZ0Q29uZmlnKDEpO1xuICBwcml2YXRlIHRpbWVMZWZ0ID0gMTIwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB2b2x1bWUgPSAwO1xuICBwcml2YXRlIGN1cnJlbnRBY2NvdW50ID0gMDtcbiAgcHJpdmF0ZSBjcGkgPSAxMDAuMDtcbiAgcHJpdmF0ZSBwZWFrQ3BpID0gMTAwLjA7XG4gIHByaXZhdGUgY29uY2Vzc2lvbnNXb24gPSAwO1xuICBwcml2YXRlIHJvdXRlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVOYXRpb246IE5hdGlvbklkID0gJ0FVUic7XG5cbiAgcHJpdmF0ZSBuYXRpb25zOiBSZWNvcmQ8TmF0aW9uSWQsIE5hdGlvblN0YXRlPjtcbiAgcHJpdmF0ZSBpbnZvaWNlczogSW52b2ljZVtdID0gW107XG4gIHByaXZhdGUgYmFubmVyOiBNYXJrZXRFdmVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN1bW1hcnk6IFNoaWZ0U3VtbWFyeSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgbmV4dEludm9pY2VJZCA9IDE7XG4gIHByaXZhdGUgbmV4dEV2ZW50SWQgPSAxO1xuICBwcml2YXRlIGludm9pY2VTcGF3blRpbWVyID0gMS4wO1xuICBwcml2YXRlIGZ4VGlja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBzaG9ja1RpbWVyID0gMTQuMDtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBzZWVkID0gMTMzNztcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMubmF0aW9ucyA9IHRoaXMuY3JlYXRlSW5pdGlhbE5hdGlvbnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIC8vIERldGVybWluaXN0aWMgTXVsYmVycnkzMi1saWtlIExDRyBmb3IgcmVwcm9kdWNpYmxlIHNpbShzZWNvbmRzKVxuICAgIHRoaXMuc2VlZCA9ICh0aGlzLnNlZWQgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHRoaXMuc2VlZCAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxOYXRpb25zKCk6IFJlY29yZDxOYXRpb25JZCwgTmF0aW9uU3RhdGU+IHtcbiAgICBjb25zdCBvdXQgPSB7fSBhcyBSZWNvcmQ8TmF0aW9uSWQsIE5hdGlvblN0YXRlPjtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIE5BVElPTl9PUkRFUikge1xuICAgICAgY29uc3QgY2ZnID0gTkFUSU9OU1tpZF07XG4gICAgICBjb25zdCBoaXN0b3J5OiBudW1iZXJbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICAgIGhpc3RvcnkucHVzaChjZmcuYmFzZVJhdGUpO1xuICAgICAgfVxuICAgICAgb3V0W2lkXSA9IHtcbiAgICAgICAgaWQsXG4gICAgICAgIG5hbWU6IGNmZy5uYW1lLFxuICAgICAgICByYXRlOiBjZmcuYmFzZVJhdGUsXG4gICAgICAgIGJhc2VSYXRlOiBjZmcuYmFzZVJhdGUsXG4gICAgICAgIHByZXZSYXRlOiBjZmcuYmFzZVJhdGUsXG4gICAgICAgIGhpc3RvcnksXG4gICAgICAgIG91clRhcmlmZjogMCxcbiAgICAgICAgcmV0YWxpYXRvcnlUYXJpZmY6IDAsXG4gICAgICAgIHJldGFsaWF0aW9uTWV0ZXI6IDAsXG4gICAgICAgIHJlc3RyaWN0aW9uVGltZXI6IDAsXG4gICAgICAgIHJlc3RyaWN0aW9uQ29vbGRvd246IDAsXG4gICAgICAgIGNvbmNlc3Npb25zV29uOiAwLFxuICAgICAgICBjcmFzaEZsYXNoVGltZXI6IDAsXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgcHVibGljIGdldFNjcmVlbigpOiBHYW1lU2NyZWVuIHtcbiAgICByZXR1cm4gdGhpcy5zY3JlZW47XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdChzaGlmdE51bSA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLnNoaWZ0Q2ZnID0gZ2V0U2hpZnRDb25maWcoc2hpZnROdW0pO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGltZUxlZnQgPSB0aGlzLnNoaWZ0Q2ZnLmR1cmF0aW9uU2VjO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudm9sdW1lID0gMDtcbiAgICB0aGlzLmN1cnJlbnRBY2NvdW50ID0gMDtcbiAgICB0aGlzLmNwaSA9IDEwMC4wO1xuICAgIHRoaXMucGVha0NwaSA9IDEwMC4wO1xuICAgIHRoaXMuY29uY2Vzc2lvbnNXb24gPSAwO1xuICAgIHRoaXMucm91dGVkQ291bnQgPSAwO1xuICAgIHRoaXMuc3VtbWFyeSA9IG51bGw7XG4gICAgdGhpcy5iYW5uZXIgPSBudWxsO1xuICAgIHRoaXMuaW52b2ljZXMgPSBbXTtcbiAgICB0aGlzLm5hdGlvbnMgPSB0aGlzLmNyZWF0ZUluaXRpYWxOYXRpb25zKCk7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmZ4VGlja1RpbWVyID0gMDtcbiAgICB0aGlzLmludm9pY2VTcGF3blRpbWVyID0gMC42O1xuICAgIHRoaXMuc2hvY2tUaW1lciA9IHRoaXMuc2hpZnRDZmcuc2hvY2tJbnRlcnZhbFNlYyAqIDAuNzU7XG4gICAgdGhpcy5zZWVkID0gMjAyNiArIHNoaWZ0TnVtICogNzkxOTtcblxuICAgIC8vIFNlZWQgMiBzdGFydGVyIGludm9pY2VzIGltbWVkaWF0ZWx5IHNvIHRoZSBkZXNrIGlzIGxpdmVseSBmcm9tIGZyYW1lIDFcbiAgICB0aGlzLnNwYXduSW52b2ljZSgnQVVSJywgJ0VYUE9SVCcsICdFTEVDVFJPTklDUycpO1xuICAgIHRoaXMuc3Bhd25JbnZvaWNlKCdWUkQnLCAnSU1QT1JUJywgJ0FHUklDVUxUVVJBTCcpO1xuXG4gICAgLy8gU2hpZnQgMisgc3RhcnRzIHdpdGggYSBwYXJ0bmVyIGFscmVhZHkgdGVzdGluZyBhIDE1JSB0YXJpZmZcbiAgICBpZiAoc2hpZnROdW0gPj0gMikge1xuICAgICAgdGhpcy5uYXRpb25zLlNPTC5yZXRhbGlhdG9yeVRhcmlmZiA9IDE1O1xuICAgICAgdGhpcy5uYXRpb25zLlNPTC5yZXRhbGlhdGlvbk1ldGVyID0gNTU7XG4gICAgICB0aGlzLnNldEJhbm5lcignU09MQVJJQSBPUEVORUQgU0hJRlQgV0lUSCAxNSUgRVhQT1JUIFRBUklGRiBcdTIwMTQgVVNFIE1BVENIIFFVT1RBIFRPIEZPUkNFIENPTkNFU1NJT04hJywgJ2luZm8nLCAnU09MJywgNi41KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZXRCYW5uZXIoJ1NISUZUIDEgTElWRSBcdTIwMTQgQ09OVkVSVCBJTlZPSUNFUyBBVCBGQVZPUkFCTEUgSEJEIEVYQ0hBTkdFIFJBVEVTIScsICdpbmZvJywgdW5kZWZpbmVkLCA1LjUpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc2NyZWVuQ2hhbmdlJywgdGhpcy5zY3JlZW4pO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGF1c2VkJztcbiAgICAgIHRoaXMuZW1pdCgnc2NyZWVuQ2hhbmdlJywgdGhpcy5zY3JlZW4pO1xuICAgICAgdGhpcy5lbWl0KCd1cGRhdGUnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmVtaXQoJ3NjcmVlbkNoYW5nZScsIHRoaXMuc2NyZWVuKTtcbiAgICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oZHRTZWNvbmRzLCAwLjI1KSk7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIGJhY2tncm91bmQgZm9yZXggbW90aW9uIGV2ZW4gb24gdGl0bGUgc2NyZWVuIGZvciBsaXZpbmcgcG9ydCBiYWNrZHJvcFxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5meFRpY2tUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmZ4VGlja1RpbWVyID49IDAuOSkge1xuICAgICAgICB0aGlzLmZ4VGlja1RpbWVyID0gMDtcbiAgICAgICAgdGhpcy51cGRhdGVFeGNoYW5nZVJhdGVzKDAuOSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gZHQpO1xuXG4gICAgLy8gVXBkYXRlIGJhbm5lciBjb3VudGRvd25cbiAgICBpZiAodGhpcy5iYW5uZXIpIHtcbiAgICAgIHRoaXMuYmFubmVyLnRpbWVMZWZ0IC09IGR0O1xuICAgICAgaWYgKHRoaXMuYmFubmVyLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5iYW5uZXIgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBuYXRpb25zOiB0aW1lcnMsIENQSSBkcmlmdCwgcmV0YWxpYXRpb24gYnVpbGQtdXAsIHJlc3RyaWN0aW9uIGNvbmNlc3Npb24gY29tcGxldGlvblxuICAgIGxldCB0b3RhbFRhcmlmZkxvYWQgPSAwO1xuICAgIGZvciAoY29uc3QgaWQgb2YgTkFUSU9OX09SREVSKSB7XG4gICAgICBjb25zdCBuID0gdGhpcy5uYXRpb25zW2lkXTtcbiAgICAgIGNvbnN0IGNmZyA9IE5BVElPTlNbaWRdO1xuXG4gICAgICBpZiAobi5jcmFzaEZsYXNoVGltZXIgPiAwKSBuLmNyYXNoRmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIG4uY3Jhc2hGbGFzaFRpbWVyIC0gZHQpO1xuICAgICAgaWYgKG4ucmVzdHJpY3Rpb25Db29sZG93biA+IDApIG4ucmVzdHJpY3Rpb25Db29sZG93biA9IE1hdGgubWF4KDAsIG4ucmVzdHJpY3Rpb25Db29sZG93biAtIGR0KTtcblxuICAgICAgLy8gQWN0aXZlIG1hdGNoaW5nIHJlc3RyaWN0aW9uIGNvdW50ZG93blxuICAgICAgaWYgKG4ucmVzdHJpY3Rpb25UaW1lciA+IDApIHtcbiAgICAgICAgbi5yZXN0cmljdGlvblRpbWVyID0gTWF0aC5tYXgoMCwgbi5yZXN0cmljdGlvblRpbWVyIC0gZHQpO1xuICAgICAgICB0aGlzLmNwaSArPSAwLjM1ICogZHQ7IC8vIFNob3J0LXRlcm0gcXVvdGEgZnJpY3Rpb24gb24gY29uc3VtZXIgcHJpY2VzXG4gICAgICAgIGlmIChuLnJlc3RyaWN0aW9uVGltZXIgPT09IDApIHtcbiAgICAgICAgICAvLyBGb3JjZSBjb25jZXNzaW9uIVxuICAgICAgICAgIGlmIChuLnJldGFsaWF0b3J5VGFyaWZmID4gMCkge1xuICAgICAgICAgICAgbi5yZXRhbGlhdG9yeVRhcmlmZiA9IDA7XG4gICAgICAgICAgICBuLnJldGFsaWF0aW9uTWV0ZXIgPSAwO1xuICAgICAgICAgICAgbi5jb25jZXNzaW9uc1dvbiArPSAxO1xuICAgICAgICAgICAgdGhpcy5jb25jZXNzaW9uc1dvbiArPSAxO1xuICAgICAgICAgICAgY29uc3QgYm9udXMgPSAyNjA7XG4gICAgICAgICAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuICAgICAgICAgICAgdGhpcy5zZXRCYW5uZXIoXG4gICAgICAgICAgICAgIGAke2NmZy5uYW1lLnRvVXBwZXJDYXNlKCl9IENPTkNFU1NJT04hIFJFVEFMSUFUT1JZIFRBUklGRiBEUk9QUEVEIFRPIDAlICgrJHtib251c30gSEJEKWAsXG4gICAgICAgICAgICAgICdnb29kJyxcbiAgICAgICAgICAgICAgaWQsXG4gICAgICAgICAgICAgIDUuNVxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnY29uY2Vzc2lvbicsIGlkLCBib251cyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFByb3RlY3RpdmUgdGFyaWZmIHJldGFsaWF0aW9uIGJ1aWxkLXVwXG4gICAgICB0b3RhbFRhcmlmZkxvYWQgKz0gbi5vdXJUYXJpZmY7XG4gICAgICBpZiAobi5vdXJUYXJpZmYgPiAwKSB7XG4gICAgICAgIGNvbnN0IHByZXNzdXJlID0gKG4ub3VyVGFyaWZmIC8gMTUpICogNC40ICogY2ZnLnJldGFsaWF0aW9uUmF0ZTtcbiAgICAgICAgbi5yZXRhbGlhdGlvbk1ldGVyID0gTWF0aC5taW4oMTAwLCBuLnJldGFsaWF0aW9uTWV0ZXIgKyBwcmVzc3VyZSAqIGR0KTtcbiAgICAgICAgaWYgKG4ucmV0YWxpYXRpb25NZXRlciA+PSA0OCAmJiBuLnJldGFsaWF0b3J5VGFyaWZmIDwgMTUpIHtcbiAgICAgICAgICBuLnJldGFsaWF0b3J5VGFyaWZmID0gMTU7XG4gICAgICAgICAgdGhpcy5zZXRCYW5uZXIoXG4gICAgICAgICAgICBgJHtjZmcubmFtZS50b1VwcGVyQ2FzZSgpfSBSRVRBTElBVEVTISAxNSUgVEFSSUZGIElNUE9TRUQgT04gT1VSIEVYUE9SVFNgLFxuICAgICAgICAgICAgJ2NyYXNoJyxcbiAgICAgICAgICAgIGlkLFxuICAgICAgICAgICAgNS4wXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ3RhcmlmZicsIGlkLCBuLm91clRhcmlmZiwgbi5yZXRhbGlhdG9yeVRhcmlmZik7XG4gICAgICAgIH0gZWxzZSBpZiAobi5yZXRhbGlhdGlvbk1ldGVyID49IDg4ICYmIG4ucmV0YWxpYXRvcnlUYXJpZmYgPCAzMCkge1xuICAgICAgICAgIG4ucmV0YWxpYXRvcnlUYXJpZmYgPSAzMDtcbiAgICAgICAgICB0aGlzLnNldEJhbm5lcihcbiAgICAgICAgICAgIGBUUkFERSBXQVIgRVNDQUxBVElPTiEgJHtjZmcubmFtZS50b1VwcGVyQ2FzZSgpfSBISUtFUyBFWFBPUlQgVEFSSUZGIFRPIDMwJWAsXG4gICAgICAgICAgICAnY3Jhc2gnLFxuICAgICAgICAgICAgaWQsXG4gICAgICAgICAgICA1LjVcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuZW1pdCgndGFyaWZmJywgaWQsIG4ub3VyVGFyaWZmLCBuLnJldGFsaWF0b3J5VGFyaWZmKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ29vbCBkb3duIHJldGFsaWF0aW9uIHNsb3dseSB3aGVuIG91ciB0YXJpZmZzIGFyZSAwJVxuICAgICAgICBuLnJldGFsaWF0aW9uTWV0ZXIgPSBNYXRoLm1heCgwLCBuLnJldGFsaWF0aW9uTWV0ZXIgLSAyLjQgKiBkdCk7XG4gICAgICAgIGlmIChuLnJldGFsaWF0aW9uTWV0ZXIgPCAyMCAmJiBuLnJldGFsaWF0b3J5VGFyaWZmID4gMCAmJiBuLnJlc3RyaWN0aW9uVGltZXIgPT09IDApIHtcbiAgICAgICAgICBuLnJldGFsaWF0b3J5VGFyaWZmID0gMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERvbWVzdGljIENQSSBkeW5hbWljczogcHJvdGVjdGl2ZSB0YXJpZmZzIHB1c2ggY29uc3VtZXIgcHJpY2VzIHVwOyBmcmVlIHRyYWRlIGNvb2xzIENQSSB0b3dhcmQgMTAwXG4gICAgY29uc3QgdGFyZ2V0Q3BpID0gMTAwICsgdG90YWxUYXJpZmZMb2FkICogMC41ODtcbiAgICBjb25zdCBjcGlEcmlmdFJhdGUgPSB0b3RhbFRhcmlmZkxvYWQgPiAwID8gMC4xNiA6IDAuMTI7XG4gICAgdGhpcy5jcGkgKz0gKHRhcmdldENwaSAtIHRoaXMuY3BpKSAqIGNwaURyaWZ0UmF0ZSAqIGR0O1xuICAgIHRoaXMuY3BpID0gTWF0aC5tYXgoOTQsIE1hdGgubWluKDE0NSwgdGhpcy5jcGkpKTtcbiAgICBpZiAodGhpcy5jcGkgPiB0aGlzLnBlYWtDcGkpIHRoaXMucGVha0NwaSA9IHRoaXMuY3BpO1xuXG4gICAgLy8gUGVyaW9kaWMgRlggcmF0ZSB0aWNrc1xuICAgIHRoaXMuZnhUaWNrVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMuZnhUaWNrVGltZXIgPj0gMC43NSkge1xuICAgICAgdGhpcy5meFRpY2tUaW1lciAtPSAwLjc1O1xuICAgICAgdGhpcy51cGRhdGVFeGNoYW5nZVJhdGVzKDAuNzUpO1xuICAgIH1cblxuICAgIC8vIFBlcmlvZGljIEN1cnJlbmN5IFNob2NrIC8gQ3Jhc2ggZXZlbnRzXG4gICAgdGhpcy5zaG9ja1RpbWVyIC09IGR0O1xuICAgIGlmICh0aGlzLnNob2NrVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zaG9ja1RpbWVyID0gdGhpcy5zaGlmdENmZy5zaG9ja0ludGVydmFsU2VjICogKDAuODUgKyB0aGlzLnJhbmQoKSAqIDAuMzUpO1xuICAgICAgdGhpcy50cmlnZ2VyQ3VycmVuY3lTaG9jaygpO1xuICAgIH1cblxuICAgIC8vIEludm9pY2UgdGltZXJzICYgc3Bhd25pbmdcbiAgICBmb3IgKGxldCBpID0gdGhpcy5pbnZvaWNlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgaW52ID0gdGhpcy5pbnZvaWNlc1tpXTtcbiAgICAgIGludi50aW1lTGVmdCAtPSBkdDtcbiAgICAgIGlmIChpbnYudGltZUxlZnQgPD0gMCkge1xuICAgICAgICB0aGlzLmludm9pY2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgdGhpcy5zY29yZSAtPSAzNTsgLy8gRXhwaXJlZCBjYXJnbyBkZW11cnJhZ2UgcGVuYWx0eVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuaW52b2ljZVNwYXduVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuaW52b2ljZVNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmludm9pY2VzLmxlbmd0aCA8IDMpIHtcbiAgICAgIHRoaXMuc3Bhd25JbnZvaWNlKCk7XG4gICAgICB0aGlzLmludm9pY2VTcGF3blRpbWVyID0gdGhpcy5zaGlmdENmZy5pbnZvaWNlSW50ZXJ2YWxTZWMgKiAoMC44ICsgdGhpcy5yYW5kKCkgKiAwLjM1KTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBlYXJseSBmYWlsdXJlIG9yIHNoaWZ0IGNvbXBsZXRpb25cbiAgICBpZiAodGhpcy5jcGkgPj0gdGhpcy5zaGlmdENmZy5tYXhDcGkpIHtcbiAgICAgIHRoaXMuZmluaXNoU2hpZnQoZmFsc2UsICdEb21lc3RpYyBDb25zdW1lciBQcmljZXMgKENQSSkgc3Bpa2VkIHBhc3QgMTM1LjAgXHUyMDE0IEluZmxhdGlvbiBDcmlzaXMhJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnNjb3JlIDw9IHRoaXMuc2hpZnRDZmcubWluVHJlYXN1cnkpIHtcbiAgICAgIHRoaXMuZmluaXNoU2hpZnQoZmFsc2UsICdQb3J0IFRyZWFzdXJ5IGZlbGwgaW50byBzZXZlcmUgZGVmaWNpdC4gV2F0Y2ggRlggc3dpbmdzIGFuZCB0YXJpZmZzIScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICBjb25zdCB2b2x1bWVNZXQgPSB0aGlzLnZvbHVtZSA+PSB0aGlzLnNoaWZ0Q2ZnLnRhcmdldFZvbHVtZTtcbiAgICAgIGNvbnN0IGFjY291bnRIZWFsdGh5ID0gdGhpcy5jdXJyZW50QWNjb3VudCA+PSB0aGlzLnNoaWZ0Q2ZnLm1pbkFjY291bnRCYWxhbmNlO1xuICAgICAgY29uc3Qgd29uID0gdm9sdW1lTWV0ICYmIGFjY291bnRIZWFsdGh5O1xuICAgICAgY29uc3QgcmVhc29uID0gd29uXG4gICAgICAgID8gJ1RhcmdldCB0cmFkZSB2b2x1bWUgY2xlYXJlZCB3aXRoIGEgc3VzdGFpbmFibGUgY3VycmVudCBhY2NvdW50IGFuZCBjb250cm9sbGVkIENQSS4nXG4gICAgICAgIDogIXZvbHVtZU1ldFxuICAgICAgICAgID8gYFRyYWRlIHZvbHVtZSAoJHtNYXRoLnJvdW5kKHRoaXMudm9sdW1lKS50b0xvY2FsZVN0cmluZygpfSBIQkQpIGZlbGwgc2hvcnQgb2YgdGhlICR7dGhpcy5zaGlmdENmZy50YXJnZXRWb2x1bWUudG9Mb2NhbGVTdHJpbmcoKX0gSEJEIHNoaWZ0IGdvYWwuYFxuICAgICAgICAgIDogYEN1cnJlbnQtQWNjb3VudCBkZWZpY2l0ICgke01hdGgucm91bmQodGhpcy5jdXJyZW50QWNjb3VudCkudG9Mb2NhbGVTdHJpbmcoKX0gSEJEKSBleGNlZWRlZCBzYWZlIHBvcnQgbGltaXRzLmA7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KHdvbiwgcmVhc29uKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUV4Y2hhbmdlUmF0ZXMoc3RlcFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpZCBvZiBOQVRJT05fT1JERVIpIHtcbiAgICAgIGNvbnN0IG4gPSB0aGlzLm5hdGlvbnNbaWRdO1xuICAgICAgY29uc3QgY2ZnID0gTkFUSU9OU1tpZF07XG4gICAgICBuLnByZXZSYXRlID0gbi5yYXRlO1xuXG4gICAgICAvLyBNZWFuLXJldmVydGluZyBzbW9vdGggd2F2ZSArIHJhbmRvbSB3YWxrXG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogKDAuMTggKyBjZmcudm9sYXRpbGl0eSkgKyAoaWQgPT09ICdBVVInID8gMCA6IGlkID09PSAnVlJEJyA/IDIuMSA6IDQuMikpO1xuICAgICAgY29uc3QgbWVhblB1bGwgPSAoY2ZnLmJhc2VSYXRlIC0gbi5yYXRlKSAqIDAuMjI7XG4gICAgICBjb25zdCBub2lzZSA9ICh0aGlzLnJhbmQoKSAtIDAuNSkgKiAyICogY2ZnLnZvbGF0aWxpdHkgKiAwLjI4O1xuICAgICAgY29uc3QgZGVsdGEgPSAobWVhblB1bGwgKyB3YXZlICogY2ZnLnZvbGF0aWxpdHkgKiAwLjEyICsgbm9pc2UpICogc3RlcFNlYztcblxuICAgICAgbi5yYXRlID0gTWF0aC5tYXgoY2ZnLmJhc2VSYXRlICogMC42OCwgTWF0aC5taW4oY2ZnLmJhc2VSYXRlICogMS4zOCwgbi5yYXRlICsgZGVsdGEpKTtcbiAgICAgIG4uaGlzdG9yeS5wdXNoKG4ucmF0ZSk7XG4gICAgICBpZiAobi5oaXN0b3J5Lmxlbmd0aCA+IDI0KSBuLmhpc3Rvcnkuc2hpZnQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDdXJyZW5jeVNob2NrKCk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBOQVRJT05fT1JERVIubGVuZ3RoKTtcbiAgICBjb25zdCBpZCA9IE5BVElPTl9PUkRFUltpZHhdO1xuICAgIGNvbnN0IG4gPSB0aGlzLm5hdGlvbnNbaWRdO1xuICAgIGNvbnN0IGNmZyA9IE5BVElPTlNbaWRdO1xuXG4gICAgLy8gQWx0ZXJuYXRlIGJldHdlZW4gc2hhcnAgZm9yZWlnbiBjcmFzaCAoSEJEIHNwaWtlcyBVUCAtPiBpbXBvcnRzIHN1cGVyIGNoZWFwLCBleHBvcnRzIHByaWNleSlcbiAgICAvLyBhbmQgZm9yZWlnbiBzdXJnZSAoSEJEIGRyb3BzIERPV04gLT4gZXhwb3J0cyBib29tLCBpbXBvcnRzIHByaWNleSlcbiAgICBjb25zdCBoYmRTdXJnZXMgPSB0aGlzLnJhbmQoKSA+IDAuNDU7XG4gICAgY29uc3QgbWFnbml0dWRlID0gMC4xNiArIHRoaXMucmFuZCgpICogMC4wODtcbiAgICBjb25zdCBvbGRSYXRlID0gbi5yYXRlO1xuICAgIG4ucmF0ZSA9IGhiZFN1cmdlc1xuICAgICAgPyBNYXRoLm1pbihjZmcuYmFzZVJhdGUgKiAxLjQyLCBuLnJhdGUgKiAoMSArIG1hZ25pdHVkZSkpXG4gICAgICA6IE1hdGgubWF4KGNmZy5iYXNlUmF0ZSAqIDAuNjYsIG4ucmF0ZSAqICgxIC0gbWFnbml0dWRlKSk7XG4gICAgbi5oaXN0b3J5LnB1c2gobi5yYXRlKTtcbiAgICBpZiAobi5oaXN0b3J5Lmxlbmd0aCA+IDI0KSBuLmhpc3Rvcnkuc2hpZnQoKTtcbiAgICBuLmNyYXNoRmxhc2hUaW1lciA9IDIuNjtcblxuICAgIGNvbnN0IGRlbHRhUGN0ID0gTWF0aC5yb3VuZCgoKG4ucmF0ZSAtIG9sZFJhdGUpIC8gb2xkUmF0ZSkgKiAxMDApO1xuICAgIGNvbnN0IG1zZyA9IGhiZFN1cmdlc1xuICAgICAgPyBgJHtjZmcubmFtZS50b1VwcGVyQ2FzZSgpfSBDVVJSRU5DWSBDUkFTSCEgSEJEIFNVUkdFUyArJHtNYXRoLmFicyhkZWx0YVBjdCl9JSBcdTIwMTQgJHtpZH0gSU1QT1JUUyBDSEVBUEVSLCBFWFBPUlRTIFBSSUNJRVIhYFxuICAgICAgOiBgJHtjZmcubmFtZS50b1VwcGVyQ2FzZSgpfSBSQVRFIEhJS0UhIEhCRCBESVBTIC0ke01hdGguYWJzKGRlbHRhUGN0KX0lIFx1MjAxNCAke2lkfSBFWFBPUlRTIEJPT00sIElNUE9SVFMgUFJJQ0lFUiFgO1xuXG4gICAgdGhpcy5zZXRCYW5uZXIobXNnLCAnY3Jhc2gnLCBpZCwgNS41KTtcbiAgICB0aGlzLmVtaXQoJ2NyYXNoJywgeyBuYXRpb25JZDogaWQsIGRlbHRhUGN0LCBtZXNzYWdlOiBtc2cgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW52b2ljZShcbiAgICBmb3JjZWROYXRpb24/OiBOYXRpb25JZCxcbiAgICBmb3JjZWREaXI/OiBJbnZvaWNlRGlyZWN0aW9uLFxuICAgIGZvcmNlZENhcmdvPzogQ2FyZ29UeXBlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG5hdGlvbklkID0gZm9yY2VkTmF0aW9uID8/IE5BVElPTl9PUkRFUltNYXRoLmZsb29yKHRoaXMucmFuZCgpICogTkFUSU9OX09SREVSLmxlbmd0aCldO1xuICAgIGNvbnN0IGNmZyA9IE5BVElPTlNbbmF0aW9uSWRdO1xuICAgIGNvbnN0IGRpcmVjdGlvbjogSW52b2ljZURpcmVjdGlvbiA9XG4gICAgICBmb3JjZWREaXIgPz8gKHRoaXMuY3VycmVudEFjY291bnQgPCAtNzAwICYmIHRoaXMucmFuZCgpIDwgMC42OCA/ICdFWFBPUlQnIDogdGhpcy5yYW5kKCkgPCAwLjUyID8gJ0VYUE9SVCcgOiAnSU1QT1JUJyk7XG4gICAgY29uc3QgY2FyZ286IENhcmdvVHlwZSA9XG4gICAgICBmb3JjZWRDYXJnbyA/PyAobmF0aW9uSWQgPT09ICdWUkQnICYmIHRoaXMucmFuZCgpIDwgMC42NSA/ICdBR1JJQ1VMVFVSQUwnIDogdGhpcy5yYW5kKCkgPCAwLjU1ID8gJ0VMRUNUUk9OSUNTJyA6ICdBR1JJQ1VMVFVSQUwnKTtcblxuICAgIGNvbnN0IGJhc2VIYmRWYWx1ZSA9IE1hdGgucm91bmQoKDg1MCArIHRoaXMucmFuZCgpICogODUwKSAvIDUwKSAqIDUwO1xuICAgIGNvbnN0IGZvcmVpZ25BbW91bnQgPSBNYXRoLnJvdW5kKChiYXNlSGJkVmFsdWUgKiBjZmcuYmFzZVJhdGUpIC8gMTApICogMTA7XG4gICAgY29uc3QgbWF4VGltZSA9IE1hdGgubWF4KDE1LCAyMiAtICh0aGlzLnNoaWZ0Q2ZnLnNoaWZ0IC0gMSkgKiAxLjUpO1xuXG4gICAgdGhpcy5pbnZvaWNlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRJbnZvaWNlSWQrKyxcbiAgICAgIG5hdGlvbklkLFxuICAgICAgZGlyZWN0aW9uLFxuICAgICAgY2FyZ28sXG4gICAgICBmb3JlaWduQW1vdW50LFxuICAgICAgYmFzZUhiZFZhbHVlLFxuICAgICAgdGltZUxlZnQ6IG1heFRpbWUsXG4gICAgICBtYXhUaW1lLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGV2YWx1YXRlSW52b2ljZShpbnY6IEludm9pY2UpOiBJbnZvaWNlVmFsdWF0aW9uIHtcbiAgICBjb25zdCBuID0gdGhpcy5uYXRpb25zW2ludi5uYXRpb25JZF07XG4gICAgY29uc3QgY29udmVydGVkSGJkID0gaW52LmZvcmVpZ25BbW91bnQgLyBuLnJhdGU7XG4gICAgY29uc3QgZnhSYXRpbyA9IG4ucmF0ZSAvIG4uYmFzZVJhdGU7IC8vID4gMSBtZWFucyBIQkQgYXBwcmVjaWF0ZWQ7IDwgMSBtZWFucyBIQkQgZGVwcmVjaWF0ZWRcblxuICAgIGlmIChpbnYuZGlyZWN0aW9uID09PSAnRVhQT1JUJykge1xuICAgICAgLy8gU3Ryb25nZXIgSEJEIChyYXRlIFVQKSAtPiBjb252ZXJ0ZWQgSEJEIGlzIExPV0VSIChmb3JlaWduIGJ1eWVycyBwYXkgbW9yZSwgcmVkdWNpbmcgSEJEIHBheW91dClcbiAgICAgIC8vIFdlYWtlciBIQkQgKHJhdGUgRE9XTikgLT4gY29udmVydGVkIEhCRCBpcyBISUdIRVIgKGV4cG9ydHMgY2hlYXBlciBhYnJvYWQgLT4gYm9vbSEpXG4gICAgICBjb25zdCB0YXJpZmZNdWx0ID0gMSAtIG4ucmV0YWxpYXRvcnlUYXJpZmYgLyAxMDA7XG4gICAgICBjb25zdCBncm9zc0hiZCA9IGNvbnZlcnRlZEhiZCAqIHRhcmlmZk11bHQ7XG4gICAgICBjb25zdCBwcm9kdWN0aW9uQ29zdCA9IGludi5iYXNlSGJkVmFsdWUgKiAwLjYyO1xuICAgICAgY29uc3QgbmV0SGJkID0gTWF0aC5yb3VuZChncm9zc0hiZCAtIHByb2R1Y3Rpb25Db3N0KTtcbiAgICAgIGNvbnN0IGZ4RGVsdGFQY3QgPSBNYXRoLnJvdW5kKCgxIC8gZnhSYXRpbyAtIDEpICogMTAwKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG5ldEhiZCxcbiAgICAgICAgdm9sdW1lSGJkOiBNYXRoLnJvdW5kKGdyb3NzSGJkKSxcbiAgICAgICAgYWNjb3VudERlbHRhOiBNYXRoLnJvdW5kKGdyb3NzSGJkKSxcbiAgICAgICAgZnhEZWx0YVBjdCxcbiAgICAgICAgdGFyaWZmRGVsdGFQY3Q6IC1uLnJldGFsaWF0b3J5VGFyaWZmLFxuICAgICAgICBjcGlEZWx0YTogMC4zLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gSU1QT1JUOiBTdHJvbmdlciBIQkQgKHJhdGUgVVApIC0+IGNvbnZlcnRlZCBIQkQgY29zdCBpcyBMT1dFUiAoaW1wb3J0cyBjaGVhcGVyISlcbiAgICAgIC8vIE91ciBwcm90ZWN0aXZlIHRhcmlmZiBjb2xsZWN0cyBwYXJ0aWFsIGN1c3RvbXMgZHV0eSwgYnV0IGh1cnRzIGRvbWVzdGljIENQSVxuICAgICAgY29uc3QgZG9tZXN0aWNTYWxlVmFsdWUgPSBpbnYuYmFzZUhiZFZhbHVlICogMS4zNjtcbiAgICAgIGNvbnN0IHRhcmlmZlJhdGUgPSBuLm91clRhcmlmZiAvIDEwMDtcbiAgICAgIGNvbnN0IHRhcmlmZkR1dHlDb2xsZWN0ZWQgPSBjb252ZXJ0ZWRIYmQgKiB0YXJpZmZSYXRlICogMC40NTtcbiAgICAgIGNvbnN0IHF1b3RhRnJpY3Rpb24gPSBuLnJlc3RyaWN0aW9uVGltZXIgPiAwID8gaW52LmJhc2VIYmRWYWx1ZSAqIDAuMjUgOiAwO1xuICAgICAgY29uc3QgbmV0SGJkID0gTWF0aC5yb3VuZChkb21lc3RpY1NhbGVWYWx1ZSAtIGNvbnZlcnRlZEhiZCArIHRhcmlmZkR1dHlDb2xsZWN0ZWQgLSBxdW90YUZyaWN0aW9uKTtcbiAgICAgIGNvbnN0IGZ4RGVsdGFQY3QgPSBNYXRoLnJvdW5kKChmeFJhdGlvIC0gMSkgKiAxMDApO1xuICAgICAgY29uc3QgY3BpRGVsdGEgPSBuLm91clRhcmlmZiA9PT0gMCA/IC0xLjQgOiBuLm91clRhcmlmZiA9PT0gMTUgPyAxLjggOiA0LjI7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBuZXRIYmQsXG4gICAgICAgIHZvbHVtZUhiZDogTWF0aC5yb3VuZChjb252ZXJ0ZWRIYmQpLFxuICAgICAgICBhY2NvdW50RGVsdGE6IC1NYXRoLnJvdW5kKGNvbnZlcnRlZEhiZCksXG4gICAgICAgIGZ4RGVsdGFQY3QsXG4gICAgICAgIHRhcmlmZkRlbHRhUGN0OiBuLm91clRhcmlmZixcbiAgICAgICAgY3BpRGVsdGEsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByb3V0ZUludm9pY2UoaW52b2ljZUlkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuaW52b2ljZXMuZmluZEluZGV4KChpKSA9PiBpLmlkID09PSBpbnZvaWNlSWQpO1xuICAgIGlmIChpZHggPT09IC0xKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBpbnYgPSB0aGlzLmludm9pY2VzW2lkeF07XG4gICAgY29uc3QgdmFsID0gdGhpcy5ldmFsdWF0ZUludm9pY2UoaW52KTtcbiAgICB0aGlzLmludm9pY2VzLnNwbGljZShpZHgsIDEpO1xuXG4gICAgdGhpcy5hY3RpdmVOYXRpb24gPSBpbnYubmF0aW9uSWQ7XG4gICAgdGhpcy5zY29yZSArPSB2YWwubmV0SGJkO1xuICAgIHRoaXMudm9sdW1lICs9IHZhbC52b2x1bWVIYmQ7XG4gICAgdGhpcy5jdXJyZW50QWNjb3VudCArPSB2YWwuYWNjb3VudERlbHRhO1xuICAgIHRoaXMuY3BpID0gTWF0aC5tYXgoOTQsIE1hdGgubWluKDE0NSwgdGhpcy5jcGkgKyB2YWwuY3BpRGVsdGEpKTtcbiAgICBpZiAodGhpcy5jcGkgPiB0aGlzLnBlYWtDcGkpIHRoaXMucGVha0NwaSA9IHRoaXMuY3BpO1xuICAgIHRoaXMucm91dGVkQ291bnQgKz0gMTtcblxuICAgIC8vIEVuc3VyZSBzdGVhZHkgcXVldWUgZmxvd1xuICAgIGlmICh0aGlzLmludm9pY2VzLmxlbmd0aCA8IDIpIHtcbiAgICAgIHRoaXMuaW52b2ljZVNwYXduVGltZXIgPSBNYXRoLm1pbih0aGlzLmludm9pY2VTcGF3blRpbWVyLCAwLjkpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgncm91dGVkJywgeyBpbnZvaWNlOiBpbnYsIHZhbHVhdGlvbjogdmFsIH0pO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByb3V0ZUZpcnN0Rm9yTmF0aW9uKG5hdGlvbklkOiBOYXRpb25JZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGludiA9IHRoaXMuaW52b2ljZXMuZmluZCgoaSkgPT4gaS5uYXRpb25JZCA9PT0gbmF0aW9uSWQpO1xuICAgIGlmICghaW52KSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHRoaXMucm91dGVJbnZvaWNlKGludi5pZCk7XG4gIH1cblxuICBwdWJsaWMgcGFzc0ludm9pY2UoaW52b2ljZUlkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuaW52b2ljZXMuZmluZEluZGV4KChpKSA9PiBpLmlkID09PSBpbnZvaWNlSWQpO1xuICAgIGlmIChpZHggPT09IC0xKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgaW52ID0gdGhpcy5pbnZvaWNlc1tpZHhdO1xuICAgIHRoaXMuaW52b2ljZXMuc3BsaWNlKGlkeCwgMSk7XG4gICAgdGhpcy5zY29yZSAtPSAxNTsgLy8gU21hbGwgZGVtdXJyYWdlIGZlZSBmb3IgZGVjbGluaW5nXG4gICAgdGhpcy5lbWl0KCdwYXNzZWQnLCBpbnYpO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBhZGp1c3RUYXJpZmYobmF0aW9uSWQ6IE5hdGlvbklkLCBkZWx0YVN0ZXA6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgbiA9IHRoaXMubmF0aW9uc1tuYXRpb25JZF07XG4gICAgY29uc3QgY3VySWR4ID0gVEFSSUZGX1NURVBTLmluZGV4T2Yobi5vdXJUYXJpZmYpO1xuICAgIGNvbnN0IG5leHRJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihUQVJJRkZfU1RFUFMubGVuZ3RoIC0gMSwgY3VySWR4ICsgZGVsdGFTdGVwKSk7XG4gICAgY29uc3QgbmV4dFRhcmlmZiA9IFRBUklGRl9TVEVQU1tuZXh0SWR4XTtcbiAgICBpZiAobmV4dFRhcmlmZiA9PT0gbi5vdXJUYXJpZmYpIHJldHVybjtcblxuICAgIGNvbnN0IGluY3JlYXNlZCA9IG5leHRUYXJpZmYgPiBuLm91clRhcmlmZjtcbiAgICBuLm91clRhcmlmZiA9IG5leHRUYXJpZmY7XG4gICAgdGhpcy5hY3RpdmVOYXRpb24gPSBuYXRpb25JZDtcbiAgICBpZiAoaW5jcmVhc2VkKSB7XG4gICAgICB0aGlzLmNwaSA9IE1hdGgubWluKDE0NSwgdGhpcy5jcGkgKyAxLjgpO1xuICAgICAgbi5yZXRhbGlhdGlvbk1ldGVyID0gTWF0aC5taW4oMTAwLCBuLnJldGFsaWF0aW9uTWV0ZXIgKyAxNCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgndGFyaWZmJywgbmF0aW9uSWQsIG4ub3VyVGFyaWZmLCBuLnJldGFsaWF0b3J5VGFyaWZmKTtcbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgbGF1bmNoUmVzdHJpY3Rpb24obmF0aW9uSWQ6IE5hdGlvbklkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBuID0gdGhpcy5uYXRpb25zW25hdGlvbklkXTtcbiAgICBjb25zdCBjZmcgPSBOQVRJT05TW25hdGlvbklkXTtcbiAgICBpZiAobi5yZXN0cmljdGlvblRpbWVyID4gMCB8fCBuLnJlc3RyaWN0aW9uQ29vbGRvd24gPiAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmFjdGl2ZU5hdGlvbiA9IG5hdGlvbklkO1xuICAgIGlmIChuLnJldGFsaWF0b3J5VGFyaWZmID4gMCkge1xuICAgICAgLy8gU3RyYXRlZ2ljIG1hdGNoaW5nIHJlc3RyaWN0aW9uIC0+IGZvcmNlcyBjb25jZXNzaW9uIGFmdGVyIDcgc2Vjb25kcyFcbiAgICAgIG4ucmVzdHJpY3Rpb25UaW1lciA9IDcuMDtcbiAgICAgIG4ucmVzdHJpY3Rpb25Db29sZG93biA9IDE2LjA7XG4gICAgICB0aGlzLnNldEJhbm5lcihcbiAgICAgICAgYE1BVENISU5HIFFVT1RBIEFDVElWRSBPTiAke2NmZy5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MjAxNCBGT1JDSU5HIFRBUklGRiBDT05DRVNTSU9OIElOIDdzIWAsXG4gICAgICAgICdpbmZvJyxcbiAgICAgICAgbmF0aW9uSWQsXG4gICAgICAgIDQuNVxuICAgICAgKTtcbiAgICAgIHRoaXMuZW1pdCgndGFyaWZmJywgbmF0aW9uSWQsIG4ub3VyVGFyaWZmLCBuLnJldGFsaWF0b3J5VGFyaWZmKTtcbiAgICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVbnByb3Zva2VkIHJlc3RyaWN0aW9uIHByb3Zva2VzIHJldGFsaWF0aW9uIVxuICAgICAgbi5yZXN0cmljdGlvbkNvb2xkb3duID0gMTAuMDtcbiAgICAgIG4ucmV0YWxpYXRvcnlUYXJpZmYgPSAxNTtcbiAgICAgIG4ucmV0YWxpYXRpb25NZXRlciA9IDYwO1xuICAgICAgdGhpcy5jcGkgPSBNYXRoLm1pbigxNDUsIHRoaXMuY3BpICsgMi41KTtcbiAgICAgIHRoaXMuc2V0QmFubmVyKFxuICAgICAgICBgVU5QUk9WT0tFRCBRVU9UQSBPTiAke2NmZy5uYW1lLnRvVXBwZXJDYXNlKCl9ISBQQVJUTkVSIFJFVEFMSUFURUQgV0lUSCAxNSUgVEFSSUZGYCxcbiAgICAgICAgJ2NyYXNoJyxcbiAgICAgICAgbmF0aW9uSWQsXG4gICAgICAgIDUuMFxuICAgICAgKTtcbiAgICAgIHRoaXMuZW1pdCgndGFyaWZmJywgbmF0aW9uSWQsIG4ub3VyVGFyaWZmLCBuLnJldGFsaWF0b3J5VGFyaWZmKTtcbiAgICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0QmFubmVyKHRleHQ6IHN0cmluZywga2luZDogJ2luZm8nIHwgJ2NyYXNoJyB8ICdnb29kJywgbmF0aW9uSWQ/OiBOYXRpb25JZCwgZHVyYXRpb24gPSA0LjUpOiB2b2lkIHtcbiAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRFdmVudElkKyssXG4gICAgICB0ZXh0LFxuICAgICAga2luZCxcbiAgICAgIG5hdGlvbklkLFxuICAgICAgdGltZUxlZnQ6IGR1cmF0aW9uLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNoaWZ0KHdvbjogYm9vbGVhbiwgcmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG5cbiAgICBsZXQgcmFuazogU2hpZnRTdW1tYXJ5WydyYW5rJ10gPSAnRic7XG4gICAgaWYgKHdvbikge1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPj0gMzgwMCAmJiB0aGlzLnBlYWtDcGkgPCAxMTggJiYgdGhpcy5jdXJyZW50QWNjb3VudCA+PSAwKSByYW5rID0gJ1MnO1xuICAgICAgZWxzZSBpZiAodGhpcy5zY29yZSA+PSAyNDAwICYmIHRoaXMucGVha0NwaSA8IDEyNikgcmFuayA9ICdBJztcbiAgICAgIGVsc2UgaWYgKHRoaXMuc2NvcmUgPj0gMTIwMCkgcmFuayA9ICdCJztcbiAgICAgIGVsc2UgcmFuayA9ICdDJztcbiAgICB9XG5cbiAgICBjb25zdCB0YWtlYXdheSA9ICF3b25cbiAgICAgID8gdGhpcy5jcGkgPj0gdGhpcy5zaGlmdENmZy5tYXhDcGlcbiAgICAgICAgPyAnRWNvbiBUYWtlYXdheTogSGlnaCBwcm90ZWN0aXZlIHRhcmlmZnMgcmFpc2UgZG9tZXN0aWMgY29uc3VtZXIgcHJpY2VzIChDUEkpLiBMb3dlciB0YXJpZmZzIGFuZCByb3V0ZSBhZmZvcmRhYmxlIGltcG9ydHMgd2hlbiBIQkQgYXBwcmVjaWF0ZXMgdG8gY29vbCBpbmZsYXRpb24uJ1xuICAgICAgICA6ICdFY29uIFRha2Vhd2F5OiBSb3V0ZSBFeHBvcnRzIHdoZW4gSEJEIGRlcHJlY2lhdGVzICh3ZWFrZXIgSEJEID0gc3Ryb25nZXIgZm9yZWlnbiBkZW1hbmQpIGFuZCBJbXBvcnRzIHdoZW4gSEJEIGFwcHJlY2lhdGVzIHRvIGtlZXAgdHJhZGUgdm9sdW1lIGFuZCBiYWxhbmNlIGhlYWx0aHkuJ1xuICAgICAgOiB0aGlzLmNvbmNlc3Npb25zV29uID4gMFxuICAgICAgICA/IGBFY29uIFRha2Vhd2F5OiBHcmVhdCB0cmFkZSBkaXBsb21hY3khIFlvdSB1c2VkICR7dGhpcy5jb25jZXNzaW9uc1dvbn0gbWF0Y2hpbmcgcmVzdHJpY3Rpb24ocykgdG8gZm9yY2UgcGFydG5lciB0YXJpZmYgY29uY2Vzc2lvbnMgd2hpbGUgbmF2aWdhdGluZyBsaXZlIGN1cnJlbmN5IHN3aW5ncy5gXG4gICAgICAgIDogJ0Vjb24gVGFrZWF3YXk6IFNvbGlkIGN1cnJlbmN5IGRlc2sgY29vcmRpbmF0aW9uISBZb3UgbGV2ZXJhZ2VkIEhCRCBhcHByZWNpYXRpb24gZm9yIGNoZWFwZXIgaW1wb3J0cyBhbmQgSEJEIGRlcHJlY2lhdGlvbiBmb3IgaGlnaGVyIGV4cG9ydCBtYXJnaW5zLic7XG5cbiAgICB0aGlzLnN1bW1hcnkgPSB7XG4gICAgICBzaGlmdE51bWJlcjogdGhpcy5zaGlmdENmZy5zaGlmdCxcbiAgICAgIHdvbixcbiAgICAgIHJlYXNvbixcbiAgICAgIHJhbmssXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSxcbiAgICAgIHZvbHVtZTogTWF0aC5yb3VuZCh0aGlzLnZvbHVtZSksXG4gICAgICB0YXJnZXRWb2x1bWU6IHRoaXMuc2hpZnRDZmcudGFyZ2V0Vm9sdW1lLFxuICAgICAgY3VycmVudEFjY291bnQ6IE1hdGgucm91bmQodGhpcy5jdXJyZW50QWNjb3VudCksXG4gICAgICBjcGk6IE51bWJlcih0aGlzLmNwaS50b0ZpeGVkKDEpKSxcbiAgICAgIHBlYWtDcGk6IE51bWJlcih0aGlzLnBlYWtDcGkudG9GaXhlZCgxKSksXG4gICAgICBjb25jZXNzaW9uc1dvbjogdGhpcy5jb25jZXNzaW9uc1dvbixcbiAgICAgIHJvdXRlZENvdW50OiB0aGlzLnJvdXRlZENvdW50LFxuICAgICAgdGFrZWF3YXksXG4gICAgfTtcblxuICAgIHRoaXMuZW1pdCgnc2hpZnRFbmQnLCB0aGlzLnN1bW1hcnkpO1xuICAgIHRoaXMuZW1pdCgnc2NyZWVuQ2hhbmdlJywgdGhpcy5zY3JlZW4pO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbmF0aW9uc0NvcHkgPSB7fSBhcyBSZWNvcmQ8TmF0aW9uSWQsIE5hdGlvblN0YXRlPjtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIE5BVElPTl9PUkRFUikge1xuICAgICAgY29uc3QgbiA9IHRoaXMubmF0aW9uc1tpZF07XG4gICAgICBuYXRpb25zQ29weVtpZF0gPSB7IC4uLm4sIGhpc3Rvcnk6IFsuLi5uLmhpc3RvcnldIH07XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2hpZnQ6IHRoaXMuc2hpZnRDZmcuc2hpZnQsXG4gICAgICB0aW1lTGVmdDogdGhpcy50aW1lTGVmdCxcbiAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKHRoaXMuc2hpZnRDZmcubWF4Q3BpIC0gdGhpcy5jcGkpIC8gMTApKSxcbiAgICAgIHZvbHVtZTogTWF0aC5yb3VuZCh0aGlzLnZvbHVtZSksXG4gICAgICB0YXJnZXRWb2x1bWU6IHRoaXMuc2hpZnRDZmcudGFyZ2V0Vm9sdW1lLFxuICAgICAgY3VycmVudEFjY291bnQ6IE1hdGgucm91bmQodGhpcy5jdXJyZW50QWNjb3VudCksXG4gICAgICBjcGk6IE51bWJlcih0aGlzLmNwaS50b0ZpeGVkKDEpKSxcbiAgICAgIHBlYWtDcGk6IE51bWJlcih0aGlzLnBlYWtDcGkudG9GaXhlZCgxKSksXG4gICAgICBjb25jZXNzaW9uc1dvbjogdGhpcy5jb25jZXNzaW9uc1dvbixcbiAgICAgIHJvdXRlZENvdW50OiB0aGlzLnJvdXRlZENvdW50LFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGFjdGl2ZU5hdGlvbjogdGhpcy5hY3RpdmVOYXRpb24sXG4gICAgICAgIHRyZWFzdXJ5OiBNYXRoLnJvdW5kKHRoaXMuc2NvcmUpLFxuICAgICAgICBjcGk6IE51bWJlcih0aGlzLmNwaS50b0ZpeGVkKDEpKSxcbiAgICAgIH0sXG4gICAgICBuYXRpb25zOiBuYXRpb25zQ29weSxcbiAgICAgIGludm9pY2VzOiB0aGlzLmludm9pY2VzLm1hcCgoaSkgPT4gKHsgLi4uaSB9KSksXG4gICAgICBiYW5uZXI6IHRoaXMuYmFubmVyID8geyAuLi50aGlzLmJhbm5lciB9IDogbnVsbCxcbiAgICAgIHN1bW1hcnk6IHRoaXMuc3VtbWFyeSA/IHsgLi4udGhpcy5zdW1tYXJ5IH0gOiBudWxsLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBOQVRJT05fT1JERVIsIE5BVElPTlMgfSBmcm9tICcuLi9lY29uL2NvbmZpZyc7XG5pbXBvcnQgdHlwZSB7IENyYXNoRXZlbnRQYXlsb2FkLCBSb3V0ZWRFdmVudFBheWxvYWQsIFRyYWRlU2ltdWxhdGlvbiB9IGZyb20gJy4uL2Vjb24vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IE5hdGlvbklkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQmVydGhWaXN1YWwge1xuICBuYXRpb25JZDogTmF0aW9uSWQ7XG4gIHNoaXA6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgY3JhbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYmVhY29uOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBiZXJ0aExhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcmF0ZUxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgYmFzZVNoaXBYOiBudW1iZXI7XG4gIGJhc2VTaGlwWTogbnVtYmVyO1xuICBiYXNlQ3JhbmVYOiBudW1iZXI7XG4gIGJhc2VDcmFuZVk6IG51bWJlcjtcbiAgY3JhbmVCdXN5OiBib29sZWFuO1xuICBib2JQaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgUG9ydFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBUcmFkZVNpbXVsYXRpb247XG4gIHByaXZhdGUgb25CZXJ0aENsaWNrPzogKG5hdGlvbklkOiBOYXRpb25JZCkgPT4gdm9pZDtcblxuICBwcml2YXRlIHdhdGVyVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHF1YXlEZWNrITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgY3Jhc2hPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBiZXJ0aHM6IFJlY29yZDxOYXRpb25JZCwgQmVydGhWaXN1YWw+ID0ge30gYXMgUmVjb3JkPE5hdGlvbklkLCBCZXJ0aFZpc3VhbD47XG4gIHByaXZhdGUgZGVjb3JDb250YWluZXJzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHdha2VMaW5lczogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZVtdID0gW107XG5cbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZT86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRSb3V0ZWQ/OiAocGF5bG9hZDogUm91dGVkRXZlbnRQYXlsb2FkKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kQ3Jhc2g/OiAocGF5bG9hZDogQ3Jhc2hFdmVudFBheWxvYWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRDb25jZXNzaW9uPzogKG5hdGlvbklkOiBOYXRpb25JZCwgYm9udXM6IG51bWJlcikgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1BvcnRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0RGVwZW5kZW5jaWVzKHNpbTogVHJhZGVTaW11bGF0aW9uLCBvbkJlcnRoQ2xpY2s6IChuYXRpb25JZDogTmF0aW9uSWQpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLm9uQmVydGhDbGljayA9IG9uQmVydGhDbGljaztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGFyYm9yX3dhdGVyJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9oYXJib3Jfd2F0ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwb3J0X2RvY2tfZGVjaycsICdhc3NldHMvYmFja2dyb3VuZHMvcG9ydF9kb2NrX2RlY2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaGlwX2F1cmVsaWEnLCAnYXNzZXRzL3Nwcml0ZXMvc2hpcF9hdXJlbGlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF92ZXJpZGlhJywgJ2Fzc2V0cy9zcHJpdGVzL3NoaXBfdmVyaWRpYS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoaXBfc29sYXJpYScsICdhc3NldHMvc3ByaXRlcy9zaGlwX3NvbGFyaWEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYW50cnlfY3JhbmUnLCAnYXNzZXRzL3Nwcml0ZXMvZ2FudHJ5X2NyYW5lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udGFpbmVyX2VsZWMnLCAnYXNzZXRzL3Nwcml0ZXMvY29udGFpbmVyX2VsZWMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb250YWluZXJfYWdyaScsICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfYWdyaS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gU2VhbWxlc3Mgb2NlYW4gd2F0ZXIgYmFja2Ryb3BcbiAgICB0aGlzLndhdGVyVGlsZSA9IHRoaXMuYWRkLnRpbGVTcHJpdGUodyAqIDAuNSwgaCAqIDAuNSwgdywgaCwgJ2hhcmJvcl93YXRlcicpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIHdhdGVyIHdha2UgcmlwcGxlc1xuICAgIHRoaXMud2FrZUxpbmVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCB3YWtlID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZShcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDAsIE1hdGgubWF4KDEwMCwgdykpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oTWF0aC5yb3VuZChoICogMC40NCksIE1hdGgucm91bmQoaCAqIDAuOTIpKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDM2LCA5MCksXG4gICAgICAgICAgMixcbiAgICAgICAgICAweDdhZTJmZixcbiAgICAgICAgICAwLjE0XG4gICAgICAgIClcbiAgICAgICAgLnNldERlcHRoKDEpO1xuICAgICAgdGhpcy53YWtlTGluZXMucHVzaCh3YWtlKTtcbiAgICB9XG5cbiAgICAvLyBDb25jcmV0ZSBjb250YWluZXIgdGVybWluYWwgcXVheSBkZWNrIGFsb25nIHVwcGVyIHBvcnQgYXByb25cbiAgICB0aGlzLnF1YXlEZWNrID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKHcgKiAwLjUsIGggKiAwLjI0LCB3LCBNYXRoLm1heCgxODAsIGggKiAwLjQ0KSwgJ3BvcnRfZG9ja19kZWNrJylcbiAgICAgIC5zZXREZXB0aCgyKTtcblxuICAgIC8vIERlY29yYXRpdmUgc3RhZ2VkIGNvbnRhaW5lcnMgb24gdGhlIHF1YXkgeWFyZFxuICAgIHRoaXMuZGVjb3JDb250YWluZXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IHRleCA9IGkgJSAyID09PSAwID8gJ2NvbnRhaW5lcl9lbGVjJyA6ICdjb250YWluZXJfYWdyaSc7XG4gICAgICBjb25zdCBjID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4KS5zZXREZXB0aCgzKS5zZXRBbHBoYSgwLjkyKTtcbiAgICAgIHRoaXMuZGVjb3JDb250YWluZXJzLnB1c2goYyk7XG4gICAgfVxuXG4gICAgLy8gMyBQYXJ0bmVyIE5hdGlvbiBCZXJ0aHMgKFNoaXAgKyBHYW50cnkgQ3JhbmUgKyBHbG93aW5nIEJlYWNvbiArIEluLVdvcmxkIFRhZylcbiAgICB0aGlzLmJlcnRocyA9IHt9IGFzIFJlY29yZDxOYXRpb25JZCwgQmVydGhWaXN1YWw+O1xuICAgIE5BVElPTl9PUkRFUi5mb3JFYWNoKChuYXRpb25JZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjZmcgPSBOQVRJT05TW25hdGlvbklkXTtcbiAgICAgIGNvbnN0IHNoaXAgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgY2ZnLnNoaXBUZXh0dXJlKVxuICAgICAgICAuc2V0RGVwdGgoNClcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgc2hpcC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIHRoaXMub25CZXJ0aENsaWNrPy4obmF0aW9uSWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGNyYW5lID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2dhbnRyeV9jcmFuZScpLnNldERlcHRoKDYpO1xuICAgICAgY29uc3QgYmVhY29uID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDcsIGNmZy5jb2xvckludCwgMC45NSkuc2V0RGVwdGgoNyk7XG5cbiAgICAgIGNvbnN0IGJlcnRoTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgQkVSVEggJHtpZHggKyAxfSBcdTIwMjIgJHtuYXRpb25JZH1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LCAxNywgMjgsIDAuNzgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgICBjb25zdCByYXRlTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgJHtjZmcuYmFzZVJhdGUudG9GaXhlZCgyKX0gJHtuYXRpb25JZH1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiBjZmcuY29sb3JIZXgsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LCAxNywgMjgsIDAuNzUpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDEgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgICB0aGlzLmJlcnRoc1tuYXRpb25JZF0gPSB7XG4gICAgICAgIG5hdGlvbklkLFxuICAgICAgICBzaGlwLFxuICAgICAgICBjcmFuZSxcbiAgICAgICAgYmVhY29uLFxuICAgICAgICBiZXJ0aExhYmVsLFxuICAgICAgICByYXRlTGFiZWwsXG4gICAgICAgIGJhc2VTaGlwWDogMCxcbiAgICAgICAgYmFzZVNoaXBZOiAwLFxuICAgICAgICBiYXNlQ3JhbmVYOiAwLFxuICAgICAgICBiYXNlQ3JhbmVZOiAwLFxuICAgICAgICBjcmFuZUJ1c3k6IGZhbHNlLFxuICAgICAgICBib2JQaGFzZTogaWR4ICogMi4xLFxuICAgICAgfTtcbiAgICB9KTtcblxuICAgIC8vIFJlZCBmbGFzaCBvdmVybGF5IGZvciBjdXJyZW5jeSBjcmFzaGVzXG4gICAgdGhpcy5jcmFzaE92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSh3ICogMC41LCBoICogMC41LCB3LCBoLCAweGZmMzM0NywgMClcbiAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICAvLyBJbml0aWFsIHJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRQb3J0KHcsIGgpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIHJlc2l6ZSAmIHNpbXVsYXRpb24gZXZlbnRzIGNsZWFubHlcbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKCkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRQb3J0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuXG4gICAgaWYgKHRoaXMuc2ltKSB7XG4gICAgICB0aGlzLmJvdW5kUm91dGVkID0gKHBheWxvYWQpID0+IHRoaXMuYW5pbWF0ZUNhcmdvVHJhbnNmZXIocGF5bG9hZCk7XG4gICAgICB0aGlzLmJvdW5kQ3Jhc2ggPSAocGF5bG9hZCkgPT4gdGhpcy5hbmltYXRlQ3VycmVuY3lDcmFzaChwYXlsb2FkKTtcbiAgICAgIHRoaXMuYm91bmRDb25jZXNzaW9uID0gKG5hdGlvbklkLCBib251cykgPT4gdGhpcy5hbmltYXRlQ29uY2Vzc2lvbihuYXRpb25JZCwgYm9udXMpO1xuICAgICAgdGhpcy5zaW0ub24oJ3JvdXRlZCcsIHRoaXMuYm91bmRSb3V0ZWQpO1xuICAgICAgdGhpcy5zaW0ub24oJ2NyYXNoJywgdGhpcy5ib3VuZENyYXNoKTtcbiAgICAgIHRoaXMuc2ltLm9uKCdjb25jZXNzaW9uJywgdGhpcy5ib3VuZENvbmNlc3Npb24pO1xuICAgIH1cblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemUpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcbiAgICAgIGlmICh0aGlzLnNpbSkge1xuICAgICAgICBpZiAodGhpcy5ib3VuZFJvdXRlZCkgdGhpcy5zaW0ub2ZmKCdyb3V0ZWQnLCB0aGlzLmJvdW5kUm91dGVkKTtcbiAgICAgICAgaWYgKHRoaXMuYm91bmRDcmFzaCkgdGhpcy5zaW0ub2ZmKCdjcmFzaCcsIHRoaXMuYm91bmRDcmFzaCk7XG4gICAgICAgIGlmICh0aGlzLmJvdW5kQ29uY2Vzc2lvbikgdGhpcy5zaW0ub2ZmKCdjb25jZXNzaW9uJywgdGhpcy5ib3VuZENvbmNlc3Npb24pO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRQb3J0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLndhdGVyVGlsZSB8fCAhdGhpcy5xdWF5RGVjaykgcmV0dXJuO1xuXG4gICAgdGhpcy53YXRlclRpbGUuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2l6ZSh3LCBoKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgNTAwIHx8IHcgPCA4NjA7XG4gICAgY29uc3QgcXVheUJvdHRvbVkgPSBjb21wYWN0ID8gaCAqIDAuNDQgOiBoICogMC40NTtcbiAgICBjb25zdCBxdWF5SGVpZ2h0ID0gTWF0aC5tYXgoMTUwLCBxdWF5Qm90dG9tWSArIDI0KTtcbiAgICB0aGlzLnF1YXlEZWNrLnNldFBvc2l0aW9uKHcgKiAwLjUsIHF1YXlCb3R0b21ZIC0gcXVheUhlaWdodCAqIDAuNSkuc2V0U2l6ZSh3LCBxdWF5SGVpZ2h0KTtcbiAgICBjb25zdCBkZWNrVGlsZVNjYWxlID0gcXVheUhlaWdodCAvIDEwMjQ7XG4gICAgdGhpcy5xdWF5RGVjay5zZXRUaWxlU2NhbGUoZGVja1RpbGVTY2FsZSwgZGVja1RpbGVTY2FsZSk7XG5cbiAgICB0aGlzLmNyYXNoT3ZlcmxheS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTaXplKHcsIGgpO1xuXG4gICAgLy8gQ29tcHV0ZSAzIGV2ZW5seSBzcGFjZWQgYmVydGggY29sdW1uc1xuICAgIGNvbnN0IGNvbFhzID0gW3cgKiAwLjIsIHcgKiAwLjUsIHcgKiAwLjhdO1xuICAgIGNvbnN0IHNoaXBTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKCh3IC8gMykgLyA1NjAsIDAuMzQsIGNvbXBhY3QgPyAwLjUyIDogMC42OCk7XG4gICAgY29uc3QgY3JhbmVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKGggLyAxOTUwLCAwLjIyLCBjb21wYWN0ID8gMC4zMiA6IDAuNDQpO1xuICAgIGNvbnN0IHNoaXBZID0gcXVheUJvdHRvbVkgKyAoY29tcGFjdCA/IDQyIDogNTYpO1xuICAgIGNvbnN0IGNyYW5lWSA9IHF1YXlCb3R0b21ZIC0gKGNvbXBhY3QgPyAxOCA6IDI2KTtcblxuICAgIE5BVElPTl9PUkRFUi5mb3JFYWNoKChpZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iZXJ0aHNbaWRdO1xuICAgICAgaWYgKCFiKSByZXR1cm47XG4gICAgICBiLmJhc2VTaGlwWCA9IGNvbFhzW2lkeF07XG4gICAgICBiLmJhc2VTaGlwWSA9IHNoaXBZO1xuICAgICAgYi5iYXNlQ3JhbmVYID0gY29sWHNbaWR4XTtcbiAgICAgIGIuYmFzZUNyYW5lWSA9IGNyYW5lWTtcblxuICAgICAgYi5zaGlwLnNldFBvc2l0aW9uKGIuYmFzZVNoaXBYLCBiLmJhc2VTaGlwWSkuc2V0U2NhbGUoc2hpcFNjYWxlKTtcbiAgICAgIGlmICghYi5jcmFuZUJ1c3kpIHtcbiAgICAgICAgYi5jcmFuZS5zZXRQb3NpdGlvbihiLmJhc2VDcmFuZVgsIGIuYmFzZUNyYW5lWSk7XG4gICAgICB9XG4gICAgICBiLmNyYW5lLnNldFNjYWxlKGNyYW5lU2NhbGUpO1xuICAgICAgYi5iZWFjb24uc2V0UG9zaXRpb24oYi5iYXNlU2hpcFggLSBiLnNoaXAuZGlzcGxheVdpZHRoICogMC40MiwgcXVheUJvdHRvbVkgLSAxMik7XG4gICAgICBiLmJlcnRoTGFiZWwuc2V0UG9zaXRpb24oYi5iYXNlU2hpcFgsIHF1YXlCb3R0b21ZIC0gKGNvbXBhY3QgPyA2NCA6IDg0KSk7XG4gICAgICBiLnJhdGVMYWJlbC5zZXRQb3NpdGlvbihiLmJhc2VTaGlwWCwgc2hpcFkgKyAoY29tcGFjdCA/IDMwIDogNDApKTtcbiAgICB9KTtcblxuICAgIC8vIFBsYWNlIHN0YWdlZCBjYXJnbyBjb250YWluZXJzIG5lYXRseSBvbiB0aGUgcXVheSBhcHJvbiBiZXR3ZWVuIGNyYW5lc1xuICAgIGNvbnN0IGNvbnRTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHcgLyA3MjAwLCAwLjA5LCAwLjE2KTtcbiAgICBjb25zdCB5YXJkWSA9IHF1YXlCb3R0b21ZIC0gKGNvbXBhY3QgPyA0OCA6IDY2KTtcbiAgICBjb25zdCBjb250YWluZXJYcyA9IFt3ICogMC4wOCwgdyAqIDAuMzQsIHcgKiAwLjM3LCB3ICogMC42MywgdyAqIDAuNjYsIHcgKiAwLjkyXTtcbiAgICB0aGlzLmRlY29yQ29udGFpbmVycy5mb3JFYWNoKChjLCBpKSA9PiB7XG4gICAgICBjLnNldFBvc2l0aW9uKGNvbnRhaW5lclhzW2ldID8/IHcgKiAwLjUsIHlhcmRZICsgKGkgJSAyKSAqIDE4KS5zZXRTY2FsZShjb250U2NhbGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIG9jZWFuIHdhdGVyIGRyaWZ0XG4gICAgaWYgKHRoaXMud2F0ZXJUaWxlKSB7XG4gICAgICB0aGlzLndhdGVyVGlsZS50aWxlUG9zaXRpb25YICs9IDExICogZHQ7XG4gICAgICB0aGlzLndhdGVyVGlsZS50aWxlUG9zaXRpb25ZICs9IDMgKiBkdDtcbiAgICB9XG5cbiAgICAvLyBEcmlmdCBzdWJ0bGUgd2FrZSBoaWdobGlnaHRzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgZm9yIChjb25zdCB3YWtlIG9mIHRoaXMud2FrZUxpbmVzKSB7XG4gICAgICB3YWtlLnggKz0gMTggKiBkdDtcbiAgICAgIGlmICh3YWtlLnggLSB3YWtlLndpZHRoID4gdykge1xuICAgICAgICB3YWtlLnggPSAtd2FrZS53aWR0aDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc2hpcHMgYm9iYmluZyAmIGxpdmUgcmF0ZSBsYWJlbHNcbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0/LmdldFNuYXBzaG90KCk7XG4gICAgZm9yIChjb25zdCBpZCBvZiBOQVRJT05fT1JERVIpIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJlcnRoc1tpZF07XG4gICAgICBpZiAoIWIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYm9iWSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuOCArIGIuYm9iUGhhc2UpICogMi41O1xuICAgICAgY29uc3QgYm9iQW5nbGUgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjEgKyBiLmJvYlBoYXNlKSAqIDAuNjtcbiAgICAgIGIuc2hpcC55ID0gYi5iYXNlU2hpcFkgKyBib2JZO1xuICAgICAgYi5zaGlwLmFuZ2xlID0gYm9iQW5nbGU7XG5cbiAgICAgIC8vIFN1YnRsZSBpZGxlIGNyYW5lIHBhdHJvbCB3aGVuIG5vdCB0cmFuc2ZlcnJpbmdcbiAgICAgIGlmICghYi5jcmFuZUJ1c3kpIHtcbiAgICAgICAgYi5jcmFuZS54ID0gYi5iYXNlQ3JhbmVYICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC41NSArIGIuYm9iUGhhc2UpICogMTQ7XG4gICAgICB9XG5cbiAgICAgIGlmIChzbmFwKSB7XG4gICAgICAgIGNvbnN0IG5zID0gc25hcC5uYXRpb25zW2lkXTtcbiAgICAgICAgY29uc3QgZGlmZiA9ICgobnMucmF0ZSAtIG5zLmJhc2VSYXRlKSAvIG5zLmJhc2VSYXRlKSAqIDEwMDtcbiAgICAgICAgY29uc3Qgc2lnbiA9IGRpZmYgPj0gMCA/ICcrJyA6ICcnO1xuICAgICAgICBiLnJhdGVMYWJlbC5zZXRUZXh0KGAke25zLnJhdGUudG9GaXhlZCgyKX0gJHtpZH0gKCR7c2lnbn0ke2RpZmYudG9GaXhlZCgwKX0lKWApO1xuICAgICAgICBjb25zdCBwdWxzZSA9IG5zLmNyYXNoRmxhc2hUaW1lciA+IDAgPyAwLjQgKyBNYXRoLmFicyhNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxMikpICogMC42IDogMC45O1xuICAgICAgICBiLmJlYWNvbi5zZXRBbHBoYShwdWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlQ2FyZ29UcmFuc2ZlcihwYXlsb2FkOiBSb3V0ZWRFdmVudFBheWxvYWQpOiB2b2lkIHtcbiAgICBjb25zdCB7IGludm9pY2UsIHZhbHVhdGlvbiB9ID0gcGF5bG9hZDtcbiAgICBjb25zdCBiID0gdGhpcy5iZXJ0aHNbaW52b2ljZS5uYXRpb25JZF07XG4gICAgaWYgKCFiKSByZXR1cm47XG5cbiAgICBiLmNyYW5lQnVzeSA9IHRydWU7XG4gICAgY29uc3QgdGV4ID0gaW52b2ljZS5jYXJnbyA9PT0gJ0VMRUNUUk9OSUNTJyA/ICdjb250YWluZXJfZWxlYycgOiAnY29udGFpbmVyX2FncmknO1xuICAgIGNvbnN0IGlzRXhwb3J0ID0gaW52b2ljZS5kaXJlY3Rpb24gPT09ICdFWFBPUlQnO1xuXG4gICAgY29uc3Qgc3RhcnRZID0gaXNFeHBvcnQgPyBiLmJhc2VDcmFuZVkgLSAzNCA6IGIuYmFzZVNoaXBZO1xuICAgIGNvbnN0IGVuZFkgPSBpc0V4cG9ydCA/IGIuYmFzZVNoaXBZIDogYi5iYXNlQ3JhbmVZIC0gMzQ7XG5cbiAgICBjb25zdCBjYXJnb1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoYi5iYXNlQ3JhbmVYLCBzdGFydFksIHRleClcbiAgICAgIC5zZXREZXB0aCg5KVxuICAgICAgLnNldFNjYWxlKFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc2NhbGUud2lkdGggLyA2MjAwLCAwLjExLCAwLjE4KSk7XG5cbiAgICAvLyBTbGlkZSBjcmFuZSBzbW9vdGhseSBvdmVyIHNoaXAgJiB0cmFuc2ZlciBjb250YWluZXJcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogYi5jcmFuZSxcbiAgICAgIHg6IGIuYmFzZVNoaXBYLFxuICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNhcmdvU3ByaXRlLFxuICAgICAgICAgIHk6IGVuZFksXG4gICAgICAgICAgc2NhbGVYOiBjYXJnb1Nwcml0ZS5zY2FsZVggKiAxLjE0LFxuICAgICAgICAgIHNjYWxlWTogY2FyZ29TcHJpdGUuc2NhbGVZICogMS4xNCxcbiAgICAgICAgICBkdXJhdGlvbjogMzgwLFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW5PdXQnLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICAgIGNhcmdvU3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICAgIGIuY3JhbmVCdXN5ID0gZmFsc2U7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gU3VidGxlIHNoaXAgc2V0dGxlIGJvdW5jZVxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBiLnNoaXAsXG4gICAgICBzY2FsZVg6IGIuc2hpcC5zY2FsZVggKiAxLjAzLFxuICAgICAgc2NhbGVZOiBiLnNoaXAuc2NhbGVZICogMS4wMyxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICAvLyBGbG9hdGluZyBIQkQgcHJvZml0L2xvc3MgcG9wdXAgb3ZlciBiZXJ0aFxuICAgIGNvbnN0IHNpZ24gPSB2YWx1YXRpb24ubmV0SGJkID49IDAgPyAnKycgOiAnJztcbiAgICBjb25zdCBjb2xvciA9IHZhbHVhdGlvbi5uZXRIYmQgPj0gMCA/ICcjMmRkNGE4JyA6ICcjZmY2YjZiJztcbiAgICBjb25zdCBwb3B1cCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChiLmJhc2VTaGlwWCwgYi5iYXNlU2hpcFkgLSAyNiwgYCR7c2lnbn0ke3ZhbHVhdGlvbi5uZXRIYmR9IEhCRGAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwNDBjMTQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcG9wdXAsXG4gICAgICB5OiBwb3B1cC55IC0gNDYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA5NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBwb3B1cC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVDdXJyZW5jeUNyYXNoKHBheWxvYWQ6IENyYXNoRXZlbnRQYXlsb2FkKTogdm9pZCB7XG4gICAgLy8gU3VidGxlIHNjcmVlbiBzaGFrZSArIGJyaWVmIGNyaW1zb24gYWxlcnQgdmlnbmV0dGVcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMjAsIDAuMDA1NSk7XG4gICAgdGhpcy5jcmFzaE92ZXJsYXkuc2V0QWxwaGEoMC4yNCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuY3Jhc2hPdmVybGF5LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNDgwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICBjb25zdCBiID0gdGhpcy5iZXJ0aHNbcGF5bG9hZC5uYXRpb25JZF07XG4gICAgaWYgKGIpIHtcbiAgICAgIGNvbnN0IHNpZ24gPSBwYXlsb2FkLmRlbHRhUGN0ID49IDAgPyAnKycgOiAnJztcbiAgICAgIGNvbnN0IGFsZXJ0VHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoYi5iYXNlU2hpcFgsIGIuYmFzZVNoaXBZIC0gMTIsIGBGWCBTSE9DSyAke3NpZ259JHtwYXlsb2FkLmRlbHRhUGN0fSVgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmNWU2YycsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA0MGMxNCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBhbGVydFR4dCxcbiAgICAgICAgeTogYWxlcnRUeHQueSAtIDQyLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDEyMDAsXG4gICAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBhbGVydFR4dC5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVDb25jZXNzaW9uKG5hdGlvbklkOiBOYXRpb25JZCwgYm9udXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLmJlcnRoc1tuYXRpb25JZF07XG4gICAgaWYgKCFiKSByZXR1cm47XG5cbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoYi5iYXNlU2hpcFgsIGIuYmFzZVNoaXBZIC0gMjAsIGBDT05DRVNTSU9OICske2JvbnVzfSBIQkQhYCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICBjb2xvcjogJyM0ZWY1YzAnLFxuICAgICAgICBzdHJva2U6ICcjMDQwYzE0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHR4dC55IC0gNDgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMzAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEVDT05fVElQUywgTkFUSU9OX09SREVSLCBOQVRJT05TIH0gZnJvbSAnLi4vZWNvbi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBUcmFkZVNpbXVsYXRpb24gfSBmcm9tICcuLi9lY29uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZCc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBOYXRpb25JZCwgU2hpZnRTdW1tYXJ5IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBUcmFkZVNpbXVsYXRpb247XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcblxuICBwcml2YXRlIHRvcEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtYmFyJykhO1xuICBwcml2YXRlIGJvdHRvbURvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWRvY2snKSE7XG4gIHByaXZhdGUgZXZlbnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtYmFubmVyJykhO1xuICBwcml2YXRlIG5hdGlvbnNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25hdGlvbnMtZ3JpZCcpITtcbiAgcHJpdmF0ZSBpbnZvaWNlTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnZvaWNlLWxpc3QnKSE7XG5cbiAgcHJpdmF0ZSBzaGlmdExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaWZ0LWxhYmVsJykhO1xuICBwcml2YXRlIGh1ZFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSBodWRWb2x1bWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXZvbHVtZScpITtcbiAgcHJpdmF0ZSBiYXJWb2x1bWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXZvbHVtZScpITtcbiAgcHJpdmF0ZSBzY2FsZUJlYW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NhbGUtYmVhbScpITtcbiAgcHJpdmF0ZSBodWRCYWxhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYWxhbmNlJykhO1xuICBwcml2YXRlIGh1ZENwaSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3BpJykhO1xuICBwcml2YXRlIGJhckNwaSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItY3BpJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcblxuICBwcml2YXRlIGJ0bkVjb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVjb24nKSE7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG5cbiAgcHJpdmF0ZSB0b29sdGlwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWNvbi10b29sdGlwJykhO1xuICBwcml2YXRlIHRpcFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpcC10aXRsZScpITtcbiAgcHJpdmF0ZSB0aXBCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpcC1ib2R5JykhO1xuICBwcml2YXRlIHRpcEJ1bGxldHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlwLWJ1bGxldHMnKSE7XG4gIHByaXZhdGUgYnRuQ2xvc2VUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLXRpcCcpITtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpITtcblxuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnkta2lja2VyJykhO1xuICBwcml2YXRlIHN1bW1hcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhO1xuICBwcml2YXRlIHN1bW1hcnlTdGF0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN0YXRzJykhO1xuICBwcml2YXRlIHN1bW1hcnlUYWtlYXdheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRha2Vhd2F5JykhO1xuICBwcml2YXRlIGJ0bk5leHRTaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1zaGlmdCcpITtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykhO1xuXG4gIHByaXZhdGUgcGF1c2VPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhdXNlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuUmVzdW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bWUnKSE7XG4gIHByaXZhdGUgYnRuUGF1c2VSZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZS1yZXN0YXJ0JykhO1xuXG4gIHByaXZhdGUgY3VycmVudFNoaWZ0ID0gMTtcbiAgcHJpdmF0ZSBsYXN0VWlSZW5kZXJNcyA9IDA7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBUcmFkZVNpbXVsYXRpb24sIHNvdW5kOiBTb3VuZENvbnRyb2xsZXIpIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLnNvdW5kID0gc291bmQ7XG5cbiAgICB0aGlzLmJpbmRTdGF0aWNDb250cm9scygpO1xuICAgIHRoaXMuYmluZFNpbXVsYXRpb25FdmVudHMoKTtcbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFN0YXRpY0NvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY3VycmVudFNoaWZ0ID0gMTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U2hpZnQoMSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRTaGlmdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY3VycmVudFNoaWZ0ICs9IDE7XG4gICAgICB0aGlzLnNpbS5zdGFydFNoaWZ0KHRoaXMuY3VycmVudFNoaWZ0KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U2hpZnQodGhpcy5jdXJyZW50U2hpZnQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIGlmICh0aGlzLnNpbS5nZXRTY3JlZW4oKSA9PT0gJ3BsYXlpbmcnKSB0aGlzLnNpbS5wYXVzZSgpO1xuICAgICAgZWxzZSBpZiAodGhpcy5zaW0uZ2V0U2NyZWVuKCkgPT09ICdwYXVzZWQnKSB0aGlzLnNpbS5yZXN1bWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zaW0ucmVzdW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBhdXNlUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U2hpZnQodGhpcy5jdXJyZW50U2hpZnQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FY29uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgaWYgKHRoaXMudG9vbHRpcEVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgdGhpcy5zaG93VGlwKCdmb3JleCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50b29sdGlwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsb3NlVGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy50b29sdGlwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBDbGlja2FibGUgZWNvbm9taWNzIGluZm8gZG90cyAod29ya3Mgb24gYm90aCBkZXNrdG9wIGhvdmVyL2NsaWNrICYgbW9iaWxlIHRhcClcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmluZm8tZG90JykuZm9yRWFjaCgoZG90KSA9PiB7XG4gICAgICBjb25zdCB0aXBLZXkgPSBkb3QuZGF0YXNldC50aXAgPz8gJ2ZvcmV4JztcbiAgICAgIGRvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zaG93VGlwKHRpcEtleSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEV2ZW50IGRlbGVnYXRpb24gZm9yIGR5bmFtaWMgTmF0aW9uIGNhcmRzICYgSW52b2ljZSBjYXJkc1xuICAgIHRoaXMubmF0aW9uc0dyaWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxFbGVtZW50PignYnV0dG9uW2RhdGEtYWN0aW9uXScpO1xuICAgICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICAgIGNvbnN0IG5hdGlvbklkID0gdGFyZ2V0LmRhdGFzZXQubmF0aW9uIGFzIE5hdGlvbklkO1xuICAgICAgY29uc3QgYWN0aW9uID0gdGFyZ2V0LmRhdGFzZXQuYWN0aW9uO1xuICAgICAgaWYgKCFuYXRpb25JZCB8fCAhYWN0aW9uKSByZXR1cm47XG5cbiAgICAgIGlmIChhY3Rpb24gPT09ICd0YXJpZmYtdXAnKSB7XG4gICAgICAgIHRoaXMuc2ltLmFkanVzdFRhcmlmZihuYXRpb25JZCwgMSk7XG4gICAgICB9IGVsc2UgaWYgKGFjdGlvbiA9PT0gJ3RhcmlmZi1kb3duJykge1xuICAgICAgICB0aGlzLnNpbS5hZGp1c3RUYXJpZmYobmF0aW9uSWQsIC0xKTtcbiAgICAgIH0gZWxzZSBpZiAoYWN0aW9uID09PSAnbWF0Y2gnKSB7XG4gICAgICAgIHRoaXMuc2ltLmxhdW5jaFJlc3RyaWN0aW9uKG5hdGlvbklkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW52b2ljZUxpc3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxFbGVtZW50PignYnV0dG9uW2RhdGEtYWN0aW9uXScpO1xuICAgICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGludklkID0gTnVtYmVyKHRhcmdldC5kYXRhc2V0LmlkKTtcbiAgICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcbiAgICAgIGlmICghaW52SWQgfHwgIWFjdGlvbikgcmV0dXJuO1xuXG4gICAgICBpZiAoYWN0aW9uID09PSAncm91dGUnKSB7XG4gICAgICAgIHRoaXMuc2ltLnJvdXRlSW52b2ljZShpbnZJZCk7XG4gICAgICB9IGVsc2UgaWYgKGFjdGlvbiA9PT0gJ3Bhc3MnKSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zaW0ucGFzc0ludm9pY2UoaW52SWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2ltdWxhdGlvbkV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5vbignc2NyZWVuQ2hhbmdlJywgKHNjcmVlbikgPT4ge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMucGF1c2VPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ3BhdXNlZCcpO1xuICAgICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgICBjb25zdCBzaG93SHVkID0gc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgICB0aGlzLnRvcEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0h1ZCk7XG4gICAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dIdWQpO1xuICAgICAgaWYgKCFzaG93SHVkKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMudG9vbHRpcEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ3JvdXRlZCcsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY3JhbmUnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnZGlzcGF0Y2gnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIHRoaXMucmVuZGVyKHRoaXMuc2ltLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ3RhcmlmZicsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndGFyaWZmJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgIHRoaXMucmVuZGVyKHRoaXMuc2ltLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ2NvbmNlc3Npb24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NvbmNlc3Npb24nLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIHRoaXMucmVuZGVyKHRoaXMuc2ltLmdldFNuYXBzaG90KCksIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ2NyYXNoJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjcmFzaCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnNpbS5nZXRTbmFwc2hvdCgpLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2ltLm9uKCdzaGlmdEVuZCcsIChzdW1tYXJ5KSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3NoaWZ0X2VuZCcsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgdGhpcy5yZW5kZXJTdW1tYXJ5KHN1bW1hcnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaW0ub24oJ3VwZGF0ZScsIChzbmFwKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcihzbmFwLCBmYWxzZSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3luY011dGVMYWJlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQuaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VGlwKGtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdGlwID0gRUNPTl9USVBTW2tleV0gPz8gRUNPTl9USVBTLmZvcmV4O1xuICAgIHRoaXMudGlwVGl0bGUudGV4dENvbnRlbnQgPSB0aXAudGl0bGU7XG4gICAgdGhpcy50aXBCb2R5LnRleHRDb250ZW50ID0gdGlwLmJvZHk7XG4gICAgdGhpcy50aXBCdWxsZXRzLmlubmVySFRNTCA9IHRpcC5idWxsZXRzLm1hcCgoYikgPT4gYDxsaT4ke2J9PC9saT5gKS5qb2luKCcnKTtcbiAgICB0aGlzLnRvb2x0aXBFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc25hcDogR2FtZVN0YXRlU25hcHNob3QsIGZvcmNlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgbm93ID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKCFmb3JjZSAmJiBub3cgLSB0aGlzLmxhc3RVaVJlbmRlck1zIDwgMTEwKSByZXR1cm47XG4gICAgdGhpcy5sYXN0VWlSZW5kZXJNcyA9IG5vdztcblxuICAgIC8vIFRvcCBiYXIgc3RhdHNcbiAgICB0aGlzLnNoaWZ0TGFiZWwudGV4dENvbnRlbnQgPSBgU0hJRlQgJHtzbmFwLnNoaWZ0fWA7XG4gICAgY29uc3QgbWlucyA9IE1hdGguZmxvb3Ioc25hcC50aW1lTGVmdCAvIDYwKTtcbiAgICBjb25zdCBzZWNzID0gTWF0aC5mbG9vcihzbmFwLnRpbWVMZWZ0ICUgNjApO1xuICAgIHRoaXMuaHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHtTdHJpbmcobWlucykucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoc2VjcykucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgIHRoaXMuaHVkVGltZXIuY2xhc3NOYW1lID0gYGh1ZC12YWx1ZSAke3NuYXAudGltZUxlZnQgPCAyMCA/ICd3YXJuJyA6ICcnfWA7XG5cbiAgICB0aGlzLmh1ZFZvbHVtZS50ZXh0Q29udGVudCA9IGAke3NuYXAudm9sdW1lLnRvTG9jYWxlU3RyaW5nKCl9IC8gJHtzbmFwLnRhcmdldFZvbHVtZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgY29uc3Qgdm9sUGN0ID0gTWF0aC5taW4oMTAwLCAoc25hcC52b2x1bWUgLyBNYXRoLm1heCgxLCBzbmFwLnRhcmdldFZvbHVtZSkpICogMTAwKTtcbiAgICB0aGlzLmJhclZvbHVtZS5zdHlsZS53aWR0aCA9IGAke3ZvbFBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuYmFyVm9sdW1lLnN0eWxlLmJhY2tncm91bmQgPSB2b2xQY3QgPj0gMTAwID8gJ3ZhcigtLWVtZXJhbGQpJyA6ICd2YXIoLS1jeWFuKSc7XG5cbiAgICAvLyBUcmFkZSBCYWxhbmNlIFNjYWxlIHRpbHQgKC0xOCBkZWcgZGVmaWNpdCAuLiArMTggZGVnIHN1cnBsdXMpXG4gICAgY29uc3QgdGlsdCA9IE1hdGgubWF4KC0xOCwgTWF0aC5taW4oMTgsIChzbmFwLmN1cnJlbnRBY2NvdW50IC8gMjIwMCkgKiAxOCkpO1xuICAgIHRoaXMuc2NhbGVCZWFtLnN0eWxlLnRyYW5zZm9ybSA9IGByb3RhdGUoJHt0aWx0LnRvRml4ZWQoMSl9ZGVnKWA7XG4gICAgY29uc3QgYmFsU2lnbiA9IHNuYXAuY3VycmVudEFjY291bnQgPj0gMCA/ICcrJyA6ICcnO1xuICAgIHRoaXMuaHVkQmFsYW5jZS50ZXh0Q29udGVudCA9IGAke2JhbFNpZ259JHtzbmFwLmN1cnJlbnRBY2NvdW50LnRvTG9jYWxlU3RyaW5nKCl9IEhCRGA7XG4gICAgdGhpcy5odWRCYWxhbmNlLmNsYXNzTmFtZSA9IGBodWQtdmFsdWUgJHtzbmFwLmN1cnJlbnRBY2NvdW50IDwgLTE2MDAgPyAnYmFkJyA6IHNuYXAuY3VycmVudEFjY291bnQgPj0gMCA/ICdnb29kJyA6ICd3YXJuJ31gO1xuXG4gICAgLy8gRG9tZXN0aWMgQ1BJXG4gICAgdGhpcy5odWRDcGkudGV4dENvbnRlbnQgPSBzbmFwLmNwaS50b0ZpeGVkKDEpO1xuICAgIHRoaXMuaHVkQ3BpLmNsYXNzTmFtZSA9IGBodWQtdmFsdWUgJHtzbmFwLmNwaSA+PSAxMjQgPyAnYmFkJyA6IHNuYXAuY3BpID49IDExMiA/ICd3YXJuJyA6ICdnb29kJ31gO1xuICAgIGNvbnN0IGNwaVBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKChzbmFwLmNwaSAtIDk1KSAvIDQwKSAqIDEwMCkpO1xuICAgIHRoaXMuYmFyQ3BpLnN0eWxlLndpZHRoID0gYCR7Y3BpUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5iYXJDcGkuc3R5bGUuYmFja2dyb3VuZCA9IHNuYXAuY3BpID49IDEyNCA/ICd2YXIoLS1kYW5nZXIpJyA6IHNuYXAuY3BpID49IDExMiA/ICd2YXIoLS1hbWJlciknIDogJ3ZhcigtLWVtZXJhbGQpJztcblxuICAgIC8vIFRyZWFzdXJ5IHNjb3JlXG4gICAgY29uc3Qgc2NvcmVTaWduID0gc25hcC5zY29yZSA+PSAwID8gJysnIDogJyc7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGAke3Njb3JlU2lnbn0ke3NuYXAuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gSEJEYDtcbiAgICB0aGlzLmh1ZFNjb3JlLmNsYXNzTmFtZSA9IGBodWQtdmFsdWUgJHtzbmFwLnNjb3JlID49IDAgPyAnZ29vZCcgOiAnYmFkJ31gO1xuXG4gICAgLy8gTWFya2V0IEV2ZW50IEJhbm5lclxuICAgIGlmIChzbmFwLmJhbm5lcikge1xuICAgICAgdGhpcy5ldmVudEJhbm5lci50ZXh0Q29udGVudCA9IHNuYXAuYmFubmVyLnRleHQ7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTmFtZSA9IHNuYXAuYmFubmVyLmtpbmQgPT09ICdjcmFzaCcgPyAnY3Jhc2gnIDogc25hcC5iYW5uZXIua2luZCA9PT0gJ2dvb2QnID8gJ2dvb2QnIDogJyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NOYW1lID0gJ2hpZGRlbic7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJOYXRpb25zKHNuYXApO1xuICAgIHRoaXMucmVuZGVySW52b2ljZXMoc25hcCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck5hdGlvbnMoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkc0h0bWwgPSBOQVRJT05fT1JERVIubWFwKChpZCkgPT4ge1xuICAgICAgY29uc3QgbiA9IHNuYXAubmF0aW9uc1tpZF07XG4gICAgICBjb25zdCBjZmcgPSBOQVRJT05TW2lkXTtcbiAgICAgIGNvbnN0IHBjdCA9ICgobi5yYXRlIC0gbi5iYXNlUmF0ZSkgLyBuLmJhc2VSYXRlKSAqIDEwMDtcbiAgICAgIGNvbnN0IHNpZ24gPSBwY3QgPj0gMCA/ICcrJyA6ICcnO1xuICAgICAgY29uc3Qgc3RyZW5ndGhDbGFzcyA9IHBjdCA+PSA0ID8gJ3N0cm9uZycgOiBwY3QgPD0gLTQgPyAnd2VhaycgOiAnbmV1dHJhbCc7XG4gICAgICBjb25zdCBzdHJlbmd0aFRleHQgPSBwY3QgPj0gNCA/ICdIQkQgXHUyMTkxJyA6IHBjdCA8PSAtNCA/ICdIQkQgXHUyMTkzJyA6ICdFVkVOJztcbiAgICAgIGNvbnN0IGZ4SGludCA9XG4gICAgICAgIHBjdCA+PSA0XG4gICAgICAgICAgPyAnSW1wb3J0cyBjaGVhcGVyIFx1MjAyMiBFeHBvcnRzIFx1MjE5MydcbiAgICAgICAgICA6IHBjdCA8PSAtNFxuICAgICAgICAgICAgPyAnRXhwb3J0cyBib29tIFx1MjAyMiBJbXBvcnRzIFx1MjE5MydcbiAgICAgICAgICAgIDogJ0JhbGFuY2VkIEZYIGNvbnZlcnNpb24nO1xuXG4gICAgICBjb25zdCBzcGFya2xpbmUgPSB0aGlzLmJ1aWxkU3BhcmtsaW5lKG4uaGlzdG9yeSwgY2ZnLmNvbG9ySGV4LCBuLmJhc2VSYXRlKTtcbiAgICAgIGNvbnN0IG1hdGNoUmVhZHkgPSBuLnJldGFsaWF0b3J5VGFyaWZmID4gMCAmJiBuLnJlc3RyaWN0aW9uVGltZXIgPT09IDAgJiYgbi5yZXN0cmljdGlvbkNvb2xkb3duID09PSAwO1xuICAgICAgY29uc3QgbWF0Y2hEaXNhYmxlZCA9IG4ucmVzdHJpY3Rpb25UaW1lciA+IDAgfHwgbi5yZXN0cmljdGlvbkNvb2xkb3duID4gMDtcbiAgICAgIGNvbnN0IG1hdGNoTGFiZWwgPVxuICAgICAgICBuLnJlc3RyaWN0aW9uVGltZXIgPiAwXG4gICAgICAgICAgPyBgUVVPVEEgJHtNYXRoLmNlaWwobi5yZXN0cmljdGlvblRpbWVyKX1zYFxuICAgICAgICAgIDogbi5yZXN0cmljdGlvbkNvb2xkb3duID4gMFxuICAgICAgICAgICAgPyBgQ0QgJHtNYXRoLmNlaWwobi5yZXN0cmljdGlvbkNvb2xkb3duKX1zYFxuICAgICAgICAgICAgOiAnTUFUQ0gnO1xuXG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibmF0aW9uLWNhcmQgJHtuLmNyYXNoRmxhc2hUaW1lciA+IDAgPyAnZmxhc2gtY3Jhc2gnIDogJyd9XCIgc3R5bGU9XCJib3JkZXItdG9wLWNvbG9yOiR7Y2ZnLmNvbG9ySGV4fTtcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibmF0aW9uLXRvcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJuYXRpb24tbmFtZVwiIHN0eWxlPVwiY29sb3I6JHtjZmcuY29sb3JIZXh9O1wiPiR7aWR9ICR7Y2ZnLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmeC10YWcgJHtzdHJlbmd0aENsYXNzfVwiPiR7c3RyZW5ndGhUZXh0fTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmF0ZS1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmF0ZS1udW1cIj4ke24ucmF0ZS50b0ZpeGVkKDIpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmF0ZS1kZWx0YSAke3BjdCA+PSAwID8gJ3VwJyA6ICdkb3duJ31cIj4ke3NpZ259JHtwY3QudG9GaXhlZCgxKX0lPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7c3BhcmtsaW5lfVxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmeC1lZmZlY3QtaGludFwiPiR7ZnhIaW50fTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXRhbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPlRBUklGRjogPHN0cm9uZz4ke24ub3VyVGFyaWZmfSU8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJldGFsLXZhbCAke24ucmV0YWxpYXRvcnlUYXJpZmYgPiAwID8gJ2FjdGl2ZScgOiAnJ31cIj5SRVRBTDogJHtuLnJldGFsaWF0b3J5VGFyaWZmfSU8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRhcmlmZi1jb250cm9sc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRhcmlmZi1idG4tZ3JvdXBcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1pbmktYnRuXCIgZGF0YS1hY3Rpb249XCJ0YXJpZmYtZG93blwiIGRhdGEtbmF0aW9uPVwiJHtpZH1cIiAke24ub3VyVGFyaWZmID09PSAwID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1pbmktYnRuXCIgZGF0YS1hY3Rpb249XCJ0YXJpZmYtdXBcIiBkYXRhLW5hdGlvbj1cIiR7aWR9XCIgJHtuLm91clRhcmlmZiA9PT0gMzAgPyAnZGlzYWJsZWQnIDogJyd9Pis8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1hdGNoLWJ0biAke21hdGNoUmVhZHkgPyAncmVhZHknIDogJyd9XCIgZGF0YS1hY3Rpb249XCJtYXRjaFwiIGRhdGEtbmF0aW9uPVwiJHtpZH1cIiAke21hdGNoRGlzYWJsZWQgPyAnZGlzYWJsZWQnIDogJyd9IHRpdGxlPVwiTGF1bmNoIG1hdGNoaW5nIHRyYWRlIHJlc3RyaWN0aW9uIHRvIGZvcmNlIHBhcnRuZXIgdGFyaWZmIGNvbmNlc3Npb25cIj4ke21hdGNoTGFiZWx9PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMubmF0aW9uc0dyaWQuaW5uZXJIVE1MID0gY2FyZHNIdG1sO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNwYXJrbGluZShoaXN0b3J5OiBudW1iZXJbXSwgY29sb3I6IHN0cmluZywgYmFzZVJhdGU6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgdyA9IDEyMDtcbiAgICBjb25zdCBoID0gMjQ7XG4gICAgY29uc3QgbWluID0gTWF0aC5taW4oLi4uaGlzdG9yeSwgYmFzZVJhdGUgKiAwLjg1KTtcbiAgICBjb25zdCBtYXggPSBNYXRoLm1heCguLi5oaXN0b3J5LCBiYXNlUmF0ZSAqIDEuMTUpO1xuICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgwLjAxLCBtYXggLSBtaW4pO1xuXG4gICAgY29uc3QgcHRzID0gaGlzdG9yeVxuICAgICAgLm1hcCgodmFsLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IHggPSAoaSAvIE1hdGgubWF4KDEsIGhpc3RvcnkubGVuZ3RoIC0gMSkpICogdztcbiAgICAgICAgY29uc3QgeSA9IGggLSAzIC0gKCh2YWwgLSBtaW4pIC8gc3BhbikgKiAoaCAtIDYpO1xuICAgICAgICByZXR1cm4gYCR7eC50b0ZpeGVkKDEpfSwke3kudG9GaXhlZCgxKX1gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcgJyk7XG5cbiAgICBjb25zdCBiYXNlWSA9IGggLSAzIC0gKChiYXNlUmF0ZSAtIG1pbikgLyBzcGFuKSAqIChoIC0gNik7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxzdmcgY2xhc3M9XCJzcGFya2xpbmUtc3ZnXCIgdmlld0JveD1cIjAgMCAke3d9ICR7aH1cIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPVwibm9uZVwiPlxuICAgICAgICA8bGluZSB4MT1cIjBcIiB5MT1cIiR7YmFzZVkudG9GaXhlZCgxKX1cIiB4Mj1cIiR7d31cIiB5Mj1cIiR7YmFzZVkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCJyZ2JhKDI1NSwyNTUsMjU1LDAuMTgpXCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiIHN0cm9rZS13aWR0aD1cIjFcIiAvPlxuICAgICAgICA8cG9seWxpbmUgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIke2NvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjJcIiBwb2ludHM9XCIke3B0c31cIiAvPlxuICAgICAgPC9zdmc+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW52b2ljZXMoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90czogc3RyaW5nW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgaW52ID0gc25hcC5pbnZvaWNlc1tpXTtcbiAgICAgIGlmICghaW52KSB7XG4gICAgICAgIHNsb3RzLnB1c2goYDxkaXYgY2xhc3M9XCJlbXB0eS1zbG90XCI+QVdBSVRJTkcgVkVTU0VMPGJyLz5NQU5JRkVTVC4uLjwvZGl2PmApO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGNmZyA9IE5BVElPTlNbaW52Lm5hdGlvbklkXTtcbiAgICAgIGNvbnN0IHZhbCA9IHRoaXMuc2ltLmV2YWx1YXRlSW52b2ljZShpbnYpO1xuICAgICAgY29uc3QgdGltZXJQY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChpbnYudGltZUxlZnQgLyBpbnYubWF4VGltZSkgKiAxMDApKTtcbiAgICAgIGNvbnN0IGhiZFNpZ24gPSB2YWwubmV0SGJkID49IDAgPyAnKycgOiAnJztcbiAgICAgIGNvbnN0IGZ4U2lnbiA9IHZhbC5meERlbHRhUGN0ID49IDAgPyAnKycgOiAnJztcbiAgICAgIGNvbnN0IGNhcmdvU2hvcnQgPSBpbnYuY2FyZ28gPT09ICdFTEVDVFJPTklDUycgPyAnRUxFQycgOiAnQUdSSSc7XG5cbiAgICAgIHNsb3RzLnB1c2goYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW52b2ljZS1jYXJkXCIgc3R5bGU9XCJib3JkZXItbGVmdC1jb2xvcjoke2NmZy5jb2xvckhleH07XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImludi1oZWFkXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImludi1kaXIgJHtpbnYuZGlyZWN0aW9uLnRvTG93ZXJDYXNlKCl9XCI+JHtpbnYuZGlyZWN0aW9ufTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaW52LWNhcmdvXCIgc3R5bGU9XCJjb2xvcjoke2NmZy5jb2xvckhleH07XCI+JHtpbnYubmF0aW9uSWR9ICZidWxsOyAke2NhcmdvU2hvcnR9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnYtYW1vdW50c1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJpbnYtZm9yZWlnblwiPiR7aW52LmZvcmVpZ25BbW91bnQudG9Mb2NhbGVTdHJpbmcoKX0gJHtpbnYubmF0aW9uSWR9IEAgJHtzbmFwLm5hdGlvbnNbaW52Lm5hdGlvbklkXS5yYXRlLnRvRml4ZWQoMil9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJpbnYtaGJkICR7dmFsLm5ldEhiZCA+PSAwID8gJ3Byb2ZpdCcgOiAnbG9zcyd9XCI+JHtoYmRTaWdufSR7dmFsLm5ldEhiZH0gSEJEPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnYtbW9kc1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2QtcGlsbCAke3ZhbC5meERlbHRhUGN0ID49IDAgPyAncG9zJyA6ICduZWcnfVwiPkZYICR7ZnhTaWdufSR7dmFsLmZ4RGVsdGFQY3R9JTwvc3Bhbj5cbiAgICAgICAgICAgICR7dmFsLnRhcmlmZkRlbHRhUGN0ICE9PSAwID8gYDxzcGFuIGNsYXNzPVwibW9kLXBpbGwgJHtpbnYuZGlyZWN0aW9uID09PSAnRVhQT1JUJyA/ICduZWcnIDogJ3Bvcyd9XCI+VEFSICR7dmFsLnRhcmlmZkRlbHRhUGN0ID4gMCA/ICcrJyA6ICcnfSR7dmFsLnRhcmlmZkRlbHRhUGN0fSU8L3NwYW4+YCA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnYtdGltZXItdHJhY2tcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnYtdGltZXItYmFyXCIgc3R5bGU9XCJ3aWR0aDoke3RpbWVyUGN0LnRvRml4ZWQoMSl9JTsgYmFja2dyb3VuZDoke3RpbWVyUGN0IDwgMjggPyAndmFyKC0tY29yYWwpJyA6ICd2YXIoLS1jeWFuKSd9O1wiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnYtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1yb3V0ZVwiIGRhdGEtYWN0aW9uPVwicm91dGVcIiBkYXRhLWlkPVwiJHtpbnYuaWR9XCI+Uk9VVEUgWyR7aSArIDF9XTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wYXNzXCIgZGF0YS1hY3Rpb249XCJwYXNzXCIgZGF0YS1pZD1cIiR7aW52LmlkfVwiPlBBU1M8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgKTtcbiAgICB9XG4gICAgdGhpcy5pbnZvaWNlTGlzdC5pbm5lckhUTUwgPSBzbG90cy5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3VtbWFyeShzdW1tYXJ5OiBTaGlmdFN1bW1hcnkpOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1hcnlLaWNrZXIudGV4dENvbnRlbnQgPSBzdW1tYXJ5LndvblxuICAgICAgPyBgU0hJRlQgJHtzdW1tYXJ5LnNoaWZ0TnVtYmVyfSBDTEVBUkVEIFx1MjAyMiBSQU5LICR7c3VtbWFyeS5yYW5rfWBcbiAgICAgIDogYFNISUZUICR7c3VtbWFyeS5zaGlmdE51bWJlcn0gSEFMVEVEIFx1MjAyMiBQT1JUIEFMRVJUYDtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9IHN1bW1hcnkud29uID8gJ1RSQURFIExFREdFUiBCQUxBTkNFRCcgOiAnVEVSTUlOQUwgREVGSUNJVCAvIENQSSBBTEVSVCc7XG5cbiAgICBjb25zdCBiYWxTaWduID0gc3VtbWFyeS5jdXJyZW50QWNjb3VudCA+PSAwID8gJysnIDogJyc7XG4gICAgY29uc3Qgc2NvcmVTaWduID0gc3VtbWFyeS5zY29yZSA+PSAwID8gJysnIDogJyc7XG4gICAgdGhpcy5zdW1tYXJ5U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJrXCI+TkVUIFRSRUFTVVJZPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2XCIgc3R5bGU9XCJjb2xvcjoke3N1bW1hcnkuc2NvcmUgPj0gMCA/ICd2YXIoLS1lbWVyYWxkKScgOiAndmFyKC0tY29yYWwpJ307XCI+JHtzY29yZVNpZ259JHtzdW1tYXJ5LnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IEhCRDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImtcIj5UUkFERSBWT0xVTUU8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZcIiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pO1wiPiR7c3VtbWFyeS52b2x1bWUudG9Mb2NhbGVTdHJpbmcoKX0gLyAke3N1bW1hcnkudGFyZ2V0Vm9sdW1lLnRvTG9jYWxlU3RyaW5nKCl9PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwia1wiPkNVUlJFTlQgQUNDT1VOVDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidlwiIHN0eWxlPVwiY29sb3I6JHtzdW1tYXJ5LmN1cnJlbnRBY2NvdW50ID49IDAgPyAndmFyKC0tZW1lcmFsZCknIDogJ3ZhcigtLWFtYmVyKSd9O1wiPiR7YmFsU2lnbn0ke3N1bW1hcnkuY3VycmVudEFjY291bnQudG9Mb2NhbGVTdHJpbmcoKX0gSEJEPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwia1wiPlBFQUsgQ1BJIC8gQ09OQ0VTU0lPTlM8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZcIj4ke3N1bW1hcnkucGVha0NwaS50b0ZpeGVkKDEpfSBDUEkgJmJ1bGw7ICR7c3VtbWFyeS5jb25jZXNzaW9uc1dvbn0gV09OPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5zdW1tYXJ5VGFrZWF3YXkuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtzdW1tYXJ5LnJlYXNvbn08L3N0cm9uZz48YnIvPjxici8+JHtzdW1tYXJ5LnRha2Vhd2F5fWA7XG4gICAgdGhpcy5idG5OZXh0U2hpZnQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXN1bW1hcnkud29uKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FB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SyxTQUFTLENBQUMsRUFBRSxFQUFFO0FBQUEsaUJBQ3ZFLEVBQUUsUUFBUSxPQUFPLEtBQUssU0FBUyxDQUFDLEVBQUcsS0FBSSxhQUFhLEtBQUssU0FBUyxDQUFDLEVBQUUsRUFBRTtBQUFBLE1BQ2xGO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSSxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0EsWUFBSSxPQUFPLElBQUksWUFBWSxHQUFHLElBQUk7QUFBQSxNQUNwQztBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksTUFBTTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLE9BQU87QUFBQSxNQUNiO0FBQUEsTUFDQSxXQUFXLFdBQVcsR0FBRztBQUN2QixZQUFJLFdBQVcsUUFBUTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxhQUFhLFdBQW1CO0FBQzlCLGVBQU8sSUFBSSxhQUFhLFNBQVM7QUFBQSxNQUNuQztBQUFBLE1BQ0EsYUFBYSxVQUFvQixPQUFlO0FBQzlDLFlBQUksYUFBYSxVQUFVLEtBQUs7QUFBQSxNQUNsQztBQUFBLE1BQ0Esa0JBQWtCLFVBQW9CO0FBQ3BDLGVBQU8sSUFBSSxrQkFBa0IsUUFBUTtBQUFBLE1BQ3ZDO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K

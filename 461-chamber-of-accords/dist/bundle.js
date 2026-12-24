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

  // ../tmp/pf-build-phaser-shim-Ob4SGC/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Ob4SGC/phaser-global-shim.cjs"(exports, module) {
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
  var CouncilAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.78,
        muteStorageKey: "chamber_of_accords_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/chamber_bgm.mp3",
        gavel_veto: "assets/audio/gavel_veto.wav",
        gavel_ratify: "assets/audio/gavel_ratify.wav",
        paper_click: "assets/audio/paper_click.wav",
        airlift_chime: "assets/audio/airlift_chime.wav",
        crisis_alert: "assets/audio/crisis_alert.wav",
        lobby_pulse: "assets/audio/lobby_pulse.wav",
        opt_out: "assets/audio/opt_out.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    playSfx(key, rate = 1) {
      this.manager.unlock();
      this.manager.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var councilAudio = new CouncilAudio();

  // src/scenes/ChamberScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/gameData.ts
  var MAX_TURNS = 14;
  var BASE_DC_PER_TURN = 4;
  var GA_CONSENSUS_TARGET = 65;
  var P5_VETO_THRESHOLD = 45;
  var MAX_AIRLIFTS_PER_TURN = 2;
  var TIER_CONFIGS = {
    voluntary: {
      id: "voluntary",
      name: "Voluntary Pledge",
      p5Delta: 10,
      gaBonus: 6,
      trustBonus: 3,
      optOutRisk: false,
      summary: "+10 P5 | +6 GA | Low Opt-Out"
    },
    subsidized: {
      id: "subsidized",
      name: "Subsidized Audit",
      p5Delta: 4,
      gaBonus: 14,
      trustBonus: 7,
      optOutRisk: false,
      summary: "+4 P5 | +14 GA | Balanced"
    },
    binding: {
      id: "binding",
      name: "Binding Sanctions",
      p5Delta: -12,
      gaBonus: 22,
      trustBonus: 12,
      optOutRisk: true,
      summary: "-12 P5 | +22 GA | Opt-Out Risk"
    }
  };
  function createInitialAccords() {
    return {
      health: {
        id: "health",
        name: "Public Health Accord",
        shortName: "Health",
        tier: "subsidized",
        sovereignSafeguard: true,
        ratified: false,
        vetoCount: 0,
        clauseDraftedThisTurn: false
      },
      maritime: {
        id: "maritime",
        name: "Maritime Law Accord",
        shortName: "Maritime",
        tier: "voluntary",
        sovereignSafeguard: true,
        ratified: false,
        vetoCount: 0,
        clauseDraftedThisTurn: false
      },
      climate: {
        id: "climate",
        name: "Climate Accord",
        shortName: "Climate",
        tier: "binding",
        sovereignSafeguard: false,
        ratified: false,
        vetoCount: 0,
        clauseDraftedThisTurn: false
      }
    };
  }
  function createInitialP5() {
    return [
      {
        id: "p5_atlantic",
        name: "Atlantic Union",
        shortCode: "ATL",
        seatIndex: 0,
        approval: 58,
        sovereigntySensitivity: "medium",
        optedOut: false,
        alliedBlocId: "bloc_americas",
        favoredAccord: "health"
      },
      {
        id: "p5_europe",
        name: "Continental Europe",
        shortCode: "EUR",
        seatIndex: 1,
        approval: 64,
        sovereigntySensitivity: "low",
        optedOut: false,
        alliedBlocId: "bloc_alpine",
        favoredAccord: "climate"
      },
      {
        id: "p5_eurasia",
        name: "Eurasian Federation",
        shortCode: "EAF",
        seatIndex: 2,
        approval: 40,
        // Starts in Veto Risk!
        sovereigntySensitivity: "high",
        optedOut: false,
        alliedBlocId: "bloc_south",
        favoredAccord: "maritime"
      },
      {
        id: "p5_pacific",
        name: "Pacific Republic",
        shortCode: "PAC",
        seatIndex: 3,
        approval: 43,
        // Starts in Veto Risk!
        sovereigntySensitivity: "high",
        optedOut: false,
        alliedBlocId: "bloc_maritime",
        favoredAccord: "maritime"
      },
      {
        id: "p5_commonwealth",
        name: "Commonwealth Seat",
        shortCode: "CWL",
        seatIndex: 4,
        approval: 60,
        sovereigntySensitivity: "medium",
        optedOut: false,
        alliedBlocId: "bloc_south",
        favoredAccord: "health"
      }
    ];
  }
  function createInitialBlocs() {
    return [
      {
        id: "bloc_americas",
        name: "Americas & Pacific",
        shortName: "Americas",
        support: 54,
        optedOut: false,
        crisisSeverity: 0,
        seatSide: "left",
        seatSlot: 0,
        mapOffsetX: -0.45,
        mapOffsetY: 0.08
      },
      {
        id: "bloc_alpine",
        name: "Alpine & Nordic",
        shortName: "Alpine",
        support: 62,
        optedOut: false,
        crisisSeverity: 0,
        seatSide: "left",
        seatSlot: 1,
        mapOffsetX: 0.03,
        mapOffsetY: -0.34
      },
      {
        id: "bloc_south",
        name: "Global South",
        shortName: "G. South",
        support: 48,
        optedOut: false,
        crisisSeverity: 1,
        seatSide: "right",
        seatSlot: 0,
        mapOffsetX: 0.09,
        mapOffsetY: 0.22
      },
      {
        id: "bloc_maritime",
        name: "Maritime Coalition",
        shortName: "Maritime",
        support: 52,
        optedOut: false,
        crisisSeverity: 0,
        seatSide: "right",
        seatSlot: 1,
        mapOffsetX: 0.5,
        mapOffsetY: 0.14
      }
    ];
  }

  // src/scenes/ChamberScene.ts
  var ChamberScene = class extends import_phaser.default.Scene {
    sim;
    onReadyCallback;
    bgImage;
    treatyLinesGraphics;
    envoyContainer;
    envoySprite;
    envoyHalo;
    p5Visuals = [];
    blocVisuals = [];
    stampContainer;
    gavelSprite;
    stampText;
    // Layout metrics updated on resize
    mapCenterX = 640;
    mapCenterY = 340;
    mapRadius = 180;
    chamberScale = 1;
    pulseTime = 0;
    boundStateHandler;
    boundAirliftHandler;
    boundVoteHandler;
    boundBlocPulseHandler;
    constructor() {
      super({ key: "ChamberScene" });
    }
    init(data) {
      this.sim = data.sim;
      this.onReadyCallback = data.onReady;
      this.p5Visuals = [];
      this.blocVisuals = [];
      this.pulseTime = 0;
    }
    preload() {
      this.load.image("chamber_bg", "assets/backgrounds/chamber_bg.png");
      this.load.image("envoy", "assets/sprites/envoy.png");
      this.load.image("delegate_p5", "assets/sprites/delegate_p5.png");
      this.load.image("delegate_bloc", "assets/sprites/delegate_bloc.png");
      this.load.image("airlift_plane", "assets/sprites/airlift_plane.png");
      this.load.image("gavel", "assets/sprites/gavel.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "chamber_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.treatyLinesGraphics = this.add.graphics().setDepth(5);
      const snap = this.sim.getSnapshot();
      for (const p5 of snap.p5Members) {
        const container = this.add.container(0, 0).setDepth(15);
        const sprite = this.add.image(0, 0, "delegate_p5").setOrigin(0.5, 0.5);
        const badgeBg = this.add.graphics();
        badgeBg.fillStyle(992066, 0.92);
        badgeBg.lineStyle(1.5, 13016137, 1);
        badgeBg.fillRoundedRect(-44, 24, 88, 34, 5);
        badgeBg.strokeRoundedRect(-44, 24, 88, 34, 5);
        const nameText = this.add.text(0, 31, `${p5.shortCode} ${p5.approval}%`, {
          fontFamily: "SpaceMonoUI, monospace",
          fontSize: "11px",
          color: "#F5F0E6",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5);
        const barBg = this.add.rectangle(0, 43, 72, 6, 2506595).setOrigin(0.5, 0.5);
        const barFill = this.add.rectangle(-36, 43, 40, 6, 40667).setOrigin(0, 0.5);
        const statusText = this.add.text(0, 52, "ABSTAIN", {
          fontFamily: "SpaceMonoUI, monospace",
          fontSize: "9px",
          color: "#FFE082"
        }).setOrigin(0.5, 0.5);
        const optOutCross = this.add.graphics();
        optOutCross.lineStyle(4, 13187892, 0.95);
        optOutCross.lineBetween(-26, -26, 26, 26);
        optOutCross.lineBetween(26, -26, -26, 26);
        optOutCross.setVisible(false);
        container.add([sprite, optOutCross, badgeBg, nameText, barBg, barFill, statusText]);
        this.p5Visuals.push({
          id: p5.id,
          container,
          sprite,
          badgeBg,
          nameText,
          barBg,
          barFill,
          statusText,
          optOutCross
        });
      }
      for (const bloc of snap.blocs) {
        const seatContainer = this.add.container(0, 0).setDepth(14);
        const seatSprite = this.add.image(0, 0, "delegate_bloc").setOrigin(0.5, 0.5);
        const plate = this.add.graphics();
        plate.fillStyle(1717853, 0.92);
        plate.lineStyle(1.5, 40667, 1);
        plate.fillRoundedRect(-48, 24, 96, 30, 5);
        plate.strokeRoundedRect(-48, 24, 96, 30, 5);
        const seatLabel = this.add.text(0, 33, `${bloc.shortName} ${bloc.support}%`, {
          fontFamily: "SpaceMonoUI, monospace",
          fontSize: "10px",
          color: "#F5F0E6"
        }).setOrigin(0.5, 0.5);
        const seatBarBg = this.add.rectangle(0, 45, 78, 5, 2506595).setOrigin(0.5, 0.5);
        const seatBarFill = this.add.rectangle(-39, 45, 42, 5, 2329439).setOrigin(0, 0.5);
        seatContainer.add([seatSprite, plate, seatLabel, seatBarBg, seatBarFill]);
        seatContainer.setInteractive(
          new import_phaser.default.Geom.Rectangle(-52, -36, 104, 92),
          import_phaser.default.Geom.Rectangle.Contains
        );
        seatContainer.on("pointerdown", () => this.handleBlocInteraction(bloc.id));
        const mapPin = this.add.container(0, 0).setDepth(16);
        const mapPulse = this.add.circle(0, 0, 18, 40667, 0.25);
        const mapCircle = this.add.circle(0, 0, 11, 40667, 0.92).setStrokeStyle(2, 16117990);
        const mapLabel = this.add.text(0, 18, bloc.shortName.toUpperCase(), {
          fontFamily: "SpaceMonoUI, monospace",
          fontSize: "9px",
          color: "#FFFFFF",
          backgroundColor: "rgba(15,35,66,0.82)",
          padding: { x: 4, y: 2 }
        }).setOrigin(0.5, 0.5);
        mapPin.add([mapPulse, mapCircle, mapLabel]);
        mapPin.setInteractive(
          new import_phaser.default.Geom.Circle(0, 0, 26),
          import_phaser.default.Geom.Circle.Contains
        );
        mapPin.on("pointerdown", () => this.handleBlocInteraction(bloc.id));
        this.blocVisuals.push({
          id: bloc.id,
          seatContainer,
          seatSprite,
          seatLabel,
          seatBarFill,
          mapPin,
          mapCircle,
          mapPulse,
          mapLabel
        });
      }
      this.envoyContainer = this.add.container(0, 0).setDepth(18);
      this.envoyHalo = this.add.circle(0, 0, 38, 40667, 0.18).setStrokeStyle(2, 13016137, 0.9);
      this.envoySprite = this.add.image(0, 0, "envoy").setOrigin(0.5, 0.5);
      const envoyTagBg = this.add.graphics();
      envoyTagBg.fillStyle(992066, 0.94);
      envoyTagBg.lineStyle(1.5, 13016137, 1);
      envoyTagBg.fillRoundedRect(-52, 26, 104, 20, 4);
      envoyTagBg.strokeRoundedRect(-52, 26, 104, 20, 4);
      const envoyTag = this.add.text(0, 36, "YOUR ENVOY", {
        fontFamily: "SpaceMonoUI, monospace",
        fontSize: "10px",
        color: "#FFE082",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5);
      this.envoyContainer.add([this.envoyHalo, this.envoySprite, envoyTagBg, envoyTag]);
      this.stampContainer = this.add.container(0, 0).setDepth(40).setVisible(false);
      this.gavelSprite = this.add.image(0, -18, "gavel").setOrigin(0.5, 0.5).setScale(0.55);
      this.stampText = this.add.text(0, 56, "VETOED", {
        fontFamily: "SpectralTitle, serif",
        fontSize: "42px",
        color: "#FFD2CF",
        stroke: "#5C110D",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5);
      this.stampContainer.add([this.gavelSprite, this.stampText]);
      this.boundStateHandler = (s) => this.syncVisuals(s);
      this.boundAirliftHandler = (p) => this.playAirliftAnimation(p);
      this.boundVoteHandler = (v) => this.playVoteAnimation(v);
      this.boundBlocPulseHandler = (id) => this.playBlocPulse(id);
      this.sim.on("stateChanged", this.boundStateHandler);
      this.sim.on("airlift", this.boundAirliftHandler);
      this.sim.on("voteResult", this.boundVoteHandler);
      this.sim.on("blocPulse", this.boundBlocPulseHandler);
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        if (this.boundStateHandler) this.sim.off("stateChanged", this.boundStateHandler);
        if (this.boundAirliftHandler) this.sim.off("airlift", this.boundAirliftHandler);
        if (this.boundVoteHandler) this.sim.off("voteResult", this.boundVoteHandler);
        if (this.boundBlocPulseHandler) this.sim.off("blocPulse", this.boundBlocPulseHandler);
      });
      this.syncVisuals(snap);
      this.onReadyCallback?.();
    }
    update(_time, delta) {
      this.pulseTime += delta * 3e-3;
      const pulse = 1 + Math.sin(this.pulseTime * 2.2) * 0.14;
      if (this.envoyHalo) {
        this.envoyHalo.setScale(0.95 + Math.sin(this.pulseTime * 1.4) * 0.05);
      }
      const snap = this.sim.getSnapshot();
      for (const bv of this.blocVisuals) {
        const data = snap.blocs.find((b) => b.id === bv.id);
        if (!data) continue;
        if (data.crisisSeverity > 0 || snap.targetMode !== "none") {
          bv.mapPulse.setScale(pulse * 1.35);
          bv.mapPulse.setAlpha(0.25 + Math.abs(Math.sin(this.pulseTime * 2.5)) * 0.35);
        } else {
          bv.mapPulse.setScale(1);
          bv.mapPulse.setAlpha(0.18);
        }
      }
    }
    handleBlocInteraction(blocId) {
      const snap = this.sim.getSnapshot();
      if (snap.screen !== "playing") return;
      if (snap.targetMode === "airlift") {
        this.sim.dispatchAirlift(blocId);
      } else {
        this.sim.lobbyBloc(blocId);
      }
    }
    layout(width, height) {
      const topSafe = height < 480 ? 44 : 68;
      const bottomSafe = height < 480 ? 104 : 174;
      const availH = Math.max(210, height - topSafe - bottomSafe);
      const centerX = width * 0.5;
      const centerY = topSafe + availH * 0.48;
      this.mapCenterX = centerX;
      this.mapCenterY = centerY;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(centerX, centerY).setScale(bgScale);
      this.mapRadius = Math.min(availH * 0.34, width * 0.21);
      this.chamberScale = import_phaser.default.Math.Clamp(this.mapRadius / 155, 0.5, 1.02);
      const arcRadius = this.mapRadius * 1.42;
      const p5AnglesDeg = [-152, -121, -90, -59, -28];
      this.p5Visuals.forEach((pv, idx) => {
        const rad = import_phaser.default.Math.DegToRad(p5AnglesDeg[idx]);
        const px = centerX + Math.cos(rad) * arcRadius;
        const py = centerY + Math.sin(rad) * arcRadius * 0.86;
        pv.container.setPosition(px, py).setScale(this.chamberScale);
        pv.sprite.setScale(0.28);
        pv.sprite.setRotation(rad + Math.PI * 0.5);
      });
      const wingXOffset = Math.min(width * 0.39, this.mapRadius * 2.18);
      const wingYOffsets = [-this.mapRadius * 0.2, this.mapRadius * 0.44];
      const snap = this.sim.getSnapshot();
      this.blocVisuals.forEach((bv) => {
        const data = snap.blocs.find((b) => b.id === bv.id);
        if (!data) return;
        const dir = data.seatSide === "left" ? -1 : 1;
        const sx = centerX + dir * wingXOffset;
        const sy = centerY + wingYOffsets[data.seatSlot];
        bv.seatContainer.setPosition(sx, sy).setScale(this.chamberScale);
        bv.seatSprite.setScale(0.26);
        bv.seatSprite.setRotation(dir < 0 ? -Math.PI * 0.35 : Math.PI * 0.35);
        const mx = centerX + data.mapOffsetX * this.mapRadius;
        const my = centerY + data.mapOffsetY * this.mapRadius;
        bv.mapPin.setPosition(mx, my).setScale(Math.max(0.72, this.chamberScale));
      });
      const envoyY = Math.min(height - bottomSafe - 46 * this.chamberScale, centerY + this.mapRadius * 1.04);
      this.envoyContainer.setPosition(centerX, envoyY).setScale(this.chamberScale);
      this.envoySprite.setScale(0.28);
      this.stampContainer.setPosition(centerX, centerY);
      this.drawTreatyLines(snap);
    }
    syncVisuals(snap) {
      for (const pv of this.p5Visuals) {
        const m = snap.p5Members.find((x) => x.id === pv.id);
        if (!m) continue;
        pv.nameText.setText(`${m.shortCode} ${m.approval}%`);
        pv.barFill.setDisplaySize(Math.max(2, m.approval / 100 * 72), 6);
        if (m.optedOut) {
          pv.barFill.setFillStyle(13187892);
          pv.statusText.setText("OPTED OUT").setColor("#FF8A80");
          pv.sprite.setAlpha(0.55);
          pv.optOutCross.setVisible(true);
        } else if (m.approval < P5_VETO_THRESHOLD) {
          pv.barFill.setFillStyle(13187892);
          pv.statusText.setText("VETO RISK").setColor("#FF8A80");
          pv.sprite.setAlpha(1);
          pv.optOutCross.setVisible(false);
        } else if (m.approval < 65) {
          pv.barFill.setFillStyle(14254635);
          pv.statusText.setText("ABSTAIN").setColor("#FFE082");
          pv.sprite.setAlpha(1);
          pv.optOutCross.setVisible(false);
        } else {
          pv.barFill.setFillStyle(2329439);
          pv.statusText.setText("SUPPORT").setColor("#8CF0C2");
          pv.sprite.setAlpha(1);
          pv.optOutCross.setVisible(false);
        }
      }
      for (const bv of this.blocVisuals) {
        const b = snap.blocs.find((x) => x.id === bv.id);
        if (!b) continue;
        bv.seatLabel.setText(`${b.shortName} ${b.support}%`);
        bv.seatBarFill.setDisplaySize(Math.max(2, b.support / 100 * 78), 5);
        const fillColor = b.crisisSeverity > 0 ? 13187892 : b.support >= 65 ? 2329439 : 40667;
        bv.seatBarFill.setFillStyle(fillColor);
        bv.mapCircle.setFillStyle(fillColor, 0.95);
        bv.mapPulse.setFillStyle(b.crisisSeverity > 0 ? 13187892 : 40667, 0.35);
        bv.mapLabel.setText(b.crisisSeverity > 0 ? `! ${b.shortName.toUpperCase()}` : b.shortName.toUpperCase());
      }
      this.drawTreatyLines(snap);
    }
    drawTreatyLines(snap) {
      if (!this.treatyLinesGraphics) return;
      this.treatyLinesGraphics.clear();
      const activeAccord = snap.accords[snap.activeAccordId];
      const lineColor = activeAccord.ratified ? 2329439 : activeAccord.sovereignSafeguard ? 40667 : 14254635;
      this.treatyLinesGraphics.lineStyle(2.5, lineColor, 0.55);
      this.treatyLinesGraphics.strokeCircle(this.mapCenterX, this.mapCenterY, this.mapRadius * 1.03);
      const ex = this.envoyContainer.x;
      const ey = this.envoyContainer.y - 12;
      for (const pv of this.p5Visuals) {
        const m = snap.p5Members.find((x) => x.id === pv.id);
        if (!m || m.optedOut) continue;
        const alpha = m.approval >= P5_VETO_THRESHOLD ? 0.35 : 0.14;
        const color = m.approval >= P5_VETO_THRESHOLD ? 40667 : 13187892;
        this.treatyLinesGraphics.lineStyle(2, color, alpha);
        this.treatyLinesGraphics.lineBetween(ex, ey, pv.container.x, pv.container.y);
      }
    }
    playBlocPulse(blocId) {
      const bv = this.blocVisuals.find((b) => b.id === blocId);
      if (!bv) return;
      const ring = this.add.circle(bv.mapPin.x, bv.mapPin.y, 14, 40667, 0).setStrokeStyle(3, 9236674, 1).setDepth(25);
      this.tweens.add({
        targets: ring,
        scale: 2.8,
        alpha: 0,
        duration: 520,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
    }
    playAirliftAnimation(payload) {
      const startX = this.envoyContainer.x;
      const startY = this.envoyContainer.y - 20;
      const endX = this.mapCenterX + payload.toOffsetX * this.mapRadius;
      const endY = this.mapCenterY + payload.toOffsetY * this.mapRadius;
      const ctrlX = (startX + endX) * 0.5 + (endX > startX ? -45 : 45);
      const ctrlY = Math.min(startY, endY) - 65;
      const curve = new import_phaser.default.Curves.QuadraticBezier(
        new import_phaser.default.Math.Vector2(startX, startY),
        new import_phaser.default.Math.Vector2(ctrlX, ctrlY),
        new import_phaser.default.Math.Vector2(endX, endY)
      );
      const pathGfx = this.add.graphics().setDepth(24);
      pathGfx.lineStyle(2.5, 9236674, 0.85);
      curve.draw(pathGfx, 28);
      const plane = this.add.image(startX, startY, "airlift_plane").setDepth(28).setScale(0.22 * this.chamberScale);
      const progress = { t: 0 };
      this.tweens.add({
        targets: progress,
        t: 1,
        duration: 1150,
        ease: "Sine.easeInOut",
        onUpdate: () => {
          const pt = curve.getPoint(progress.t);
          const tangent = curve.getTangent(progress.t);
          plane.setPosition(pt.x, pt.y);
          plane.setRotation(Math.atan2(tangent.y, tangent.x) + Math.PI);
        },
        onComplete: () => {
          plane.destroy();
          const ripple = this.add.circle(endX, endY, 12, 40667, 0.25).setStrokeStyle(3, 9236674, 1).setDepth(27);
          const dropLabel = this.add.text(endX, endY - 16, `${payload.agency} AID DELIVERED`, {
            fontFamily: "SpaceMonoUI, monospace",
            fontSize: "11px",
            color: "#C7F9E3",
            backgroundColor: "rgba(15,35,66,0.9)",
            padding: { x: 5, y: 2 }
          }).setOrigin(0.5, 0.5).setDepth(29);
          this.tweens.add({
            targets: ripple,
            scale: 3.2,
            alpha: 0,
            duration: 650,
            onComplete: () => ripple.destroy()
          });
          this.tweens.add({
            targets: [dropLabel, pathGfx],
            alpha: 0,
            y: "-=18",
            duration: 1100,
            delay: 350,
            onComplete: () => {
              dropLabel.destroy();
              pathGfx.destroy();
            }
          });
        }
      });
    }
    playVoteAnimation(result) {
      if (result.outcome === "tabled") return;
      this.stampContainer.setVisible(true).setAlpha(1).setScale(1.45);
      if (result.outcome === "vetoed") {
        this.stampText.setText(`VETOED \xB7 ${result.vetoMember?.shortCode ?? "P5"}`).setColor("#FFD2CF").setStroke("#6B130E", 6);
        this.cameras.main.shake(260, 0.011);
      } else {
        this.stampText.setText("ACCORD RATIFIED").setColor("#C7F9E3").setStroke("#134E36", 6);
        this.cameras.main.flash(220, 220, 248, 255, false);
      }
      this.gavelSprite.setAngle(-32);
      this.tweens.add({
        targets: this.gavelSprite,
        angle: 14,
        duration: 140,
        ease: "Back.easeIn",
        yoyo: false
      });
      this.tweens.add({
        targets: this.stampContainer,
        scale: 1,
        duration: 180,
        ease: "Cubic.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: this.stampContainer,
            alpha: 0,
            duration: 420,
            delay: 950,
            onComplete: () => {
              this.stampContainer.setVisible(false);
            }
          });
        }
      });
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }
  var DiplomacySimulation = class extends eventemitter3_default {
    screen = "title";
    turn = 1;
    diplomaticCapital = BASE_DC_PER_TURN;
    globalTrust = 70;
    activeAccordId = "health";
    targetMode = "none";
    selectedBlocId = null;
    airliftsThisTurn = 0;
    accords = createInitialAccords();
    p5Members = createInitialP5();
    blocs = createInitialBlocs();
    activeCrisis = null;
    won = false;
    endReason = "";
    score = 0;
    pandemicTriggeredCount = 0;
    leakTriggeredCount = 0;
    elapsedSeconds = 0;
    constructor() {
      super();
      this.recomputeScore();
    }
    getSnapshot() {
      const gaConsensus = this.computeGaConsensus();
      const vetoRiskCount = this.p5Members.filter((m) => m.approval < P5_VETO_THRESHOLD).length;
      const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.globalTrust,
        turn: this.turn,
        maxTurns: MAX_TURNS,
        diplomaticCapital: this.diplomaticCapital,
        maxCapital: BASE_DC_PER_TURN + 2,
        globalTrust: this.globalTrust,
        gaConsensus,
        activeAccordId: this.activeAccordId,
        targetMode: this.targetMode,
        selectedBlocId: this.selectedBlocId,
        airliftsThisTurn: this.airliftsThisTurn,
        accords: {
          health: { ...this.accords.health },
          maritime: { ...this.accords.maritime },
          climate: { ...this.accords.climate }
        },
        p5Members: this.p5Members.map((m) => ({ ...m })),
        blocs: this.blocs.map((b) => ({ ...b })),
        activeCrisis: this.activeCrisis ? { ...this.activeCrisis } : null,
        vetoRiskCount,
        ratifiedCount,
        won: this.won,
        endReason: this.endReason,
        player: {
          x: 0.5,
          y: 0.82,
          role: "Diplomatic Envoy"
        }
      };
    }
    startSession() {
      this.resetInternal("playing");
      this.emit("toast", "Session 1 convened. Draft clauses, build blocs, and avoid P5 vetoes.");
      this.emitState();
    }
    restartSession() {
      this.resetInternal("playing");
      this.emit("toast", "New UN Security & Humanitarian Council session convened.");
      this.emitState();
    }
    resetInternal(targetScreen) {
      this.screen = targetScreen;
      this.turn = 1;
      this.diplomaticCapital = BASE_DC_PER_TURN;
      this.globalTrust = 70;
      this.activeAccordId = "health";
      this.targetMode = "none";
      this.selectedBlocId = null;
      this.airliftsThisTurn = 0;
      this.accords = createInitialAccords();
      this.p5Members = createInitialP5();
      this.blocs = createInitialBlocs();
      this.activeCrisis = null;
      this.won = false;
      this.endReason = "";
      this.pandemicTriggeredCount = 0;
      this.leakTriggeredCount = 0;
      this.elapsedSeconds = 0;
      this.recomputeScore();
    }
    sim(seconds) {
      this.elapsedSeconds += Math.max(0, seconds);
    }
    selectAccord(id) {
      if (this.screen !== "playing") return;
      this.activeAccordId = id;
      this.targetMode = "none";
      this.emitState();
    }
    setTargetMode(mode) {
      if (this.screen !== "playing") return;
      this.targetMode = this.targetMode === mode ? "none" : mode;
      if (this.targetMode === "lobby") {
        this.emit("toast", "Select a Regional Voting Bloc on the chamber wings or world map to lobby (1 DC).");
      } else if (this.targetMode === "airlift") {
        this.emit("toast", "Select a region on the UN-blue world map to dispatch a WHO/UNICEF airlift (1 DC).");
      }
      this.emitState();
    }
    draftTier(tier) {
      if (this.screen !== "playing") return false;
      const accord = this.accords[this.activeAccordId];
      if (accord.ratified) {
        this.emit("toast", `${accord.name} is already ratified!`);
        return false;
      }
      if (accord.tier === tier) {
        return false;
      }
      if (this.diplomaticCapital < 1) {
        this.emit("toast", "Not enough Diplomatic Capital (DC). Advance to Next Session to refresh.");
        return false;
      }
      this.diplomaticCapital -= 1;
      const oldCfg = TIER_CONFIGS[accord.tier];
      const newCfg = TIER_CONFIGS[tier];
      accord.tier = tier;
      accord.clauseDraftedThisTurn = true;
      const p5Shift = Math.round((newCfg.p5Delta - oldCfg.p5Delta) * 0.55);
      const optedOutNames = [];
      for (const p5 of this.p5Members) {
        let delta = p5Shift;
        if (tier === "binding" && p5.sovereigntySensitivity === "high" && !accord.sovereignSafeguard) {
          delta -= 8;
          p5.optedOut = true;
          optedOutNames.push(p5.name);
        } else if (tier !== "binding" && accord.sovereignSafeguard) {
          p5.optedOut = false;
        }
        p5.approval = clamp(p5.approval + delta, 5, 100);
      }
      if (optedOutNames.length > 0) {
        this.emit("optOutTriggered", optedOutNames);
        this.emit(
          "toast",
          `Drafted ${newCfg.name}. Warning: ${optedOutNames.join(", ")} opted out over sovereignty!`
        );
      } else {
        this.emit("toast", `Drafted ${newCfg.name} for ${accord.name}.`);
      }
      this.recomputeScore();
      this.emitState();
      return true;
    }
    toggleSovereignSafeguard() {
      if (this.screen !== "playing") return false;
      const accord = this.accords[this.activeAccordId];
      if (accord.ratified) {
        this.emit("toast", `${accord.name} is already ratified.`);
        return false;
      }
      if (this.diplomaticCapital < 1) {
        this.emit("toast", "Need 1 DC to amend Sovereign Verification Safeguards.");
        return false;
      }
      this.diplomaticCapital -= 1;
      accord.sovereignSafeguard = !accord.sovereignSafeguard;
      if (accord.sovereignSafeguard) {
        for (const p5 of this.p5Members) {
          p5.optedOut = false;
          const boost = p5.sovereigntySensitivity === "high" ? 11 : 6;
          p5.approval = clamp(p5.approval + boost, 5, 100);
        }
        for (const b of this.blocs) {
          b.optedOut = false;
        }
        this.emit("toast", "Sovereign Verification Safeguard ENABLED \u2014 opt-outs cleared & P5 reassured.");
      } else {
        const optedOutNames = [];
        for (const p5 of this.p5Members) {
          if (p5.sovereigntySensitivity === "high") {
            p5.approval = clamp(p5.approval - 9, 5, 100);
            p5.optedOut = true;
            optedOutNames.push(p5.name);
          }
        }
        if (optedOutNames.length > 0) {
          this.emit("optOutTriggered", optedOutNames);
        }
        this.emit("toast", "Sovereign Safeguard REMOVED \u2014 +6% GA enthusiasm, but sovereign powers opted out!");
      }
      this.recomputeScore();
      this.emitState();
      return true;
    }
    lobbyBloc(blocId) {
      if (this.screen !== "playing") return false;
      if (this.diplomaticCapital < 1) {
        this.emit("toast", "Not enough DC to lobby. End session to refresh 4 DC.");
        return false;
      }
      const bloc = this.blocs.find((b) => b.id === blocId);
      if (!bloc) return false;
      this.diplomaticCapital -= 1;
      this.selectedBlocId = blocId;
      this.targetMode = "none";
      bloc.support = clamp(bloc.support + 16, 10, 100);
      bloc.optedOut = false;
      for (const p5 of this.p5Members) {
        if (p5.alliedBlocId === blocId) {
          p5.approval = clamp(p5.approval + 7, 5, 100);
          if (p5.approval >= P5_VETO_THRESHOLD) {
            p5.optedOut = false;
          }
        }
      }
      this.globalTrust = clamp(this.globalTrust + 2, 0, 100);
      this.emit("blocPulse", blocId);
      this.emit("toast", `Lobbied ${bloc.name} (+16% support) and pressured allied Permanent Members.`);
      this.recomputeScore();
      this.emitState();
      return true;
    }
    dispatchAirlift(blocId) {
      if (this.screen !== "playing") return false;
      if (this.diplomaticCapital < 1) {
        this.emit("toast", "Not enough DC to dispatch a WHO/UNICEF airlift.");
        return false;
      }
      if (this.airliftsThisTurn >= MAX_AIRLIFTS_PER_TURN) {
        this.emit("toast", "Maximum 2 humanitarian airlifts per session reached.");
        return false;
      }
      let target = blocId ? this.blocs.find((b) => b.id === blocId) : void 0;
      if (!target) {
        target = [...this.blocs].sort((a, b) => {
          if (b.crisisSeverity !== a.crisisSeverity) return b.crisisSeverity - a.crisisSeverity;
          return a.support - b.support;
        })[0];
      }
      if (!target) return false;
      this.diplomaticCapital -= 1;
      this.airliftsThisTurn += 1;
      this.targetMode = "none";
      this.selectedBlocId = target.id;
      target.support = clamp(target.support + 14, 10, 100);
      target.optedOut = false;
      const hadCrisis = target.crisisSeverity > 0;
      if (target.crisisSeverity > 0) {
        target.crisisSeverity = Math.max(0, target.crisisSeverity - 1);
      }
      this.globalTrust = clamp(this.globalTrust + (hadCrisis ? 10 : 8), 0, 100);
      for (const p5 of this.p5Members) {
        p5.approval = clamp(p5.approval + 4, 5, 100);
      }
      const agency = this.activeCrisis?.type === "pandemic" ? "WHO" : "UNICEF";
      this.emit("airlift", {
        blocId: target.id,
        fromX: 0,
        fromY: 0.72,
        toOffsetX: target.mapOffsetX,
        toOffsetY: target.mapOffsetY,
        agency
      });
      if (this.activeCrisis && !this.activeCrisis.resolved && this.activeCrisis.type === "pandemic" && this.activeCrisis.targetBlocId === target.id && target.crisisSeverity === 0) {
        this.activeCrisis.resolved = true;
        this.activeCrisis = null;
        this.diplomaticCapital = Math.min(BASE_DC_PER_TURN + 2, this.diplomaticCapital + 1);
        this.emit("toast", `${agency} Airlift contained the pandemic in ${target.name}! (+1 Bonus DC)`);
      } else {
        this.emit(
          "toast",
          `${agency} Relief Airlift reached ${target.name} (+14% bloc, +${hadCrisis ? 10 : 8}% Trust).`
        );
      }
      this.recomputeScore();
      this.emitState();
      return true;
    }
    callCouncilVote() {
      if (this.screen !== "playing") return null;
      const accord = this.accords[this.activeAccordId];
      if (accord.ratified) {
        this.emit("toast", `${accord.name} is already ratified!`);
        return null;
      }
      if (this.diplomaticCapital < 1) {
        this.emit("toast", "Need 1 DC to call a Security Council & General Assembly vote.");
        return null;
      }
      this.diplomaticCapital -= 1;
      this.targetMode = "none";
      const gaConsensus = this.computeGaConsensus();
      const vetoingMembers = this.p5Members.filter((m) => {
        if (m.approval >= P5_VETO_THRESHOLD) return false;
        if (gaConsensus >= 80 && m.approval >= 38) return false;
        return true;
      }).sort((a, b) => a.approval - b.approval);
      if (vetoingMembers.length > 0) {
        const vetoMember = vetoingMembers[0];
        accord.vetoCount += 1;
        this.globalTrust = clamp(this.globalTrust - 8, 0, 100);
        const result2 = {
          accordId: accord.id,
          outcome: "vetoed",
          vetoMember: { ...vetoMember },
          gaConsensus
        };
        this.emit("voteResult", result2);
        this.emit(
          "toast",
          `VETOED by ${vetoMember.name} (${vetoMember.approval}% approval)! Raise P5 approval to 45%+ or enable Sovereign Safeguards.`
        );
        this.checkEndConditions();
        this.recomputeScore();
        this.emitState();
        return result2;
      }
      if (gaConsensus < GA_CONSENSUS_TARGET) {
        const result2 = {
          accordId: accord.id,
          outcome: "tabled",
          gaConsensus
        };
        this.emit("voteResult", result2);
        this.emit(
          "toast",
          `Motion tabled: GA Consensus is ${gaConsensus}% (need ${GA_CONSENSUS_TARGET}%). Lobby blocs or upgrade compliance tier.`
        );
        this.emitState();
        return result2;
      }
      accord.ratified = true;
      const tierCfg = TIER_CONFIGS[accord.tier];
      this.globalTrust = clamp(this.globalTrust + 10 + tierCfg.trustBonus, 0, 100);
      for (const p5 of this.p5Members) {
        p5.approval = clamp(p5.approval + 6, 5, 100);
        p5.optedOut = false;
      }
      if (accord.id === "health" && this.activeCrisis?.type === "pandemic") {
        this.activeCrisis.resolved = true;
        this.activeCrisis = null;
      }
      const result = {
        accordId: accord.id,
        outcome: "ratified",
        gaConsensus
      };
      this.emit("voteResult", result);
      this.emit("toast", `${accord.name} RATIFIED with ${gaConsensus}% General Assembly consensus!`);
      const nextAccord = ["health", "maritime", "climate"].find(
        (id) => !this.accords[id].ratified
      );
      if (nextAccord) {
        this.activeAccordId = nextAccord;
      }
      this.checkEndConditions();
      this.recomputeScore();
      this.emitState();
      return result;
    }
    resolveCrisisAction(actionId) {
      if (this.screen !== "playing" || !this.activeCrisis) return false;
      const cost = actionId === "emergency_protocol" ? 2 : 1;
      if (this.diplomaticCapital < cost) {
        this.emit("toast", `Need ${cost} DC for this crisis response.`);
        return false;
      }
      this.diplomaticCapital -= cost;
      if (this.activeCrisis.type === "pandemic" && actionId === "emergency_protocol") {
        this.globalTrust = clamp(this.globalTrust + 10, 0, 100);
        for (const b of this.blocs) {
          b.crisisSeverity = 0;
          b.support = clamp(b.support + 6, 10, 100);
        }
        this.activeCrisis = null;
        this.emit("toast", "Emergency WHO Health Protocol enacted! Pandemic contained (+10% Trust).");
      } else if (this.activeCrisis.type === "leak" && actionId === "audit") {
        this.globalTrust = clamp(this.globalTrust + 12, 0, 100);
        for (const b of this.blocs) {
          b.support = clamp(b.support + 6, 10, 100);
        }
        const p5 = this.p5Members.find((m) => m.id === this.activeCrisis?.implicatedP5Id);
        if (p5) p5.approval = clamp(p5.approval - 8, 5, 100);
        this.activeCrisis = null;
        this.emit("toast", "Independent Verification Audit launched: Global Trust restored (+12%).");
      } else if (this.activeCrisis.type === "leak" && actionId === "backchannel") {
        this.globalTrust = clamp(this.globalTrust + 5, 0, 100);
        const p5 = this.p5Members.find((m) => m.id === this.activeCrisis?.implicatedP5Id);
        if (p5) p5.approval = clamp(p5.approval + 8, 5, 100);
        for (const b of this.blocs) {
          b.support = clamp(b.support - 4, 10, 100);
        }
        this.activeCrisis = null;
        this.emit("toast", "Quiet Backchannel settled the leak: P5 stabilized (+8%), modest Trust recovery.");
      }
      this.recomputeScore();
      this.emitState();
      return true;
    }
    endTurn() {
      if (this.screen !== "playing") return;
      this.turn += 1;
      this.diplomaticCapital = BASE_DC_PER_TURN;
      this.airliftsThisTurn = 0;
      this.targetMode = "none";
      for (const acc of Object.values(this.accords)) {
        acc.clauseDraftedThisTurn = false;
      }
      const activeAccord = this.accords[this.activeAccordId];
      if (!activeAccord.ratified && !activeAccord.sovereignSafeguard) {
        const optedOut = [];
        for (const p5 of this.p5Members) {
          if (p5.sovereigntySensitivity === "high") {
            p5.approval = clamp(p5.approval - 5, 5, 100);
            p5.optedOut = true;
            optedOut.push(p5.name);
          }
        }
        if (optedOut.length > 0) {
          this.emit("optOutTriggered", optedOut);
        }
      }
      if (this.activeCrisis && !this.activeCrisis.resolved) {
        this.activeCrisis.turnsRemaining -= 1;
        if (this.activeCrisis.turnsRemaining <= 0) {
          const penalty = this.activeCrisis.type === "pandemic" ? 20 : 12;
          this.globalTrust = clamp(this.globalTrust - penalty, 0, 100);
          this.emit(
            "toast",
            `${this.activeCrisis.title} deadline missed! Global Trust fell by -${penalty}%.`
          );
          this.activeCrisis = null;
        }
      }
      for (const b of this.blocs) {
        if (b.crisisSeverity > 0) {
          b.support = clamp(b.support - 4, 10, 100);
          this.globalTrust = clamp(this.globalTrust - 2, 0, 100);
        }
      }
      if (!this.activeCrisis && this.turn <= MAX_TURNS) {
        if ((this.turn === 3 || this.turn === 8) && !this.accords.health.ratified && this.pandemicTriggeredCount < 2) {
          this.triggerPandemicCrisis();
        } else if ((this.turn === 5 || this.turn === 10) && this.leakTriggeredCount < 2) {
          this.triggerWhistleblowerLeak();
        }
      }
      this.checkEndConditions();
      this.recomputeScore();
      this.emitState();
    }
    triggerPandemicCrisis() {
      this.pandemicTriggeredCount += 1;
      const targetBloc = this.blocs[this.pandemicTriggeredCount === 1 ? 2 : 3];
      targetBloc.crisisSeverity = 1;
      targetBloc.support = clamp(targetBloc.support - 8, 10, 100);
      this.globalTrust = clamp(this.globalTrust - 6, 0, 100);
      const crisis = {
        id: `pandemic_${this.turn}`,
        type: "pandemic",
        title: "SUDDEN GLOBAL PANDEMIC ALERT",
        description: `Outbreak in ${targetBloc.name}! Dispatch a WHO Airlift to ${targetBloc.shortName}, enact Emergency Protocol (2 DC), or ratify Public Health within 2 sessions.`,
        turnsRemaining: 2,
        targetBlocId: targetBloc.id,
        resolved: false
      };
      this.activeCrisis = crisis;
      this.emit("crisisTriggered", crisis);
    }
    triggerWhistleblowerLeak() {
      this.leakTriggeredCount += 1;
      const implicated = this.p5Members[this.leakTriggeredCount === 1 ? 2 : 3];
      this.globalTrust = clamp(this.globalTrust - 12, 0, 100);
      const crisis = {
        id: `leak_${this.turn}`,
        type: "leak",
        title: "WHISTLEBLOWER VERIFICATION LEAK",
        description: `Leaked cables reveal ${implicated.name} bypassed voluntary verification pacts (-12% Trust). Choose an Independent Audit or Quiet Backchannel within 2 sessions.`,
        turnsRemaining: 2,
        implicatedP5Id: implicated.id,
        resolved: false
      };
      this.activeCrisis = crisis;
      this.emit("crisisTriggered", crisis);
    }
    computeGaConsensus() {
      const accord = this.accords[this.activeAccordId];
      const avgBloc = this.blocs.reduce((sum, b) => sum + b.support, 0) / Math.max(1, this.blocs.length);
      const tierBonus = TIER_CONFIGS[accord.tier].gaBonus;
      const safeguardMod = accord.sovereignSafeguard ? -3 : 5;
      const optOutPenalty = this.p5Members.filter((m) => m.optedOut).length * 9 + this.blocs.filter((b) => b.optedOut).length * 10;
      return clamp(avgBloc + tierBonus * 0.65 + safeguardMod - optOutPenalty, 0, 100);
    }
    checkEndConditions() {
      const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;
      if (ratifiedCount === 3) {
        this.screen = "gameover";
        this.won = true;
        this.endReason = `All three global accords ratified in ${this.turn} sessions with ${this.globalTrust}% Global Trust.`;
        return;
      }
      if (this.globalTrust <= 0) {
        this.screen = "gameover";
        this.won = false;
        this.endReason = "Global Trust collapsed to 0%. Multilateral negotiations have broken down.";
        return;
      }
      if (this.turn > MAX_TURNS) {
        this.screen = "gameover";
        this.won = false;
        this.endReason = `Session ${MAX_TURNS} concluded with ${ratifiedCount} of 3 accords ratified.`;
      }
    }
    recomputeScore() {
      const ratifiedCount = Object.values(this.accords).filter((a) => a.ratified).length;
      const avgP5 = this.p5Members.reduce((s, m) => s + m.approval, 0) / this.p5Members.length;
      const turnsBonus = this.won ? (MAX_TURNS - this.turn + 1) * 50 : 0;
      this.score = Math.round(ratifiedCount * 350 + this.globalTrust * 4 + avgP5 * 2 + turnsBonus);
    }
    emitState() {
      this.emit("stateChanged", this.getSnapshot());
    }
  };

  // src/ui.ts
  var CouncilUI = class {
    sim;
    toastTimer = null;
    hudTrustVal = document.getElementById("hud-trust-val");
    hudTrustBar = document.getElementById("hud-trust-bar");
    hudGaVal = document.getElementById("hud-ga-val");
    hudGaBar = document.getElementById("hud-ga-bar");
    hudTurn = document.getElementById("hud-turn");
    hudDc = document.getElementById("hud-dc");
    hudVeto = document.getElementById("hud-veto");
    btnMute = document.getElementById("btn-mute");
    crisisBanner = document.getElementById("crisis-banner");
    crisisTitle = document.getElementById("crisis-title");
    crisisDesc = document.getElementById("crisis-desc");
    crisisActions = document.getElementById("crisis-actions");
    statusToast = document.getElementById("status-toast");
    consoleAccordTitle = document.getElementById("console-accord-title");
    consoleAccordStatus = document.getElementById("console-accord-status");
    btnSafeguard = document.getElementById("btn-safeguard");
    safeguardHint = document.getElementById("safeguard-hint");
    targetHint = document.getElementById("target-hint");
    btnLobby = document.getElementById("btn-lobby");
    btnAirlift = document.getElementById("btn-airlift");
    btnVote = document.getElementById("btn-vote");
    btnEndTurn = document.getElementById("btn-end-turn");
    titleModal = document.getElementById("title-modal");
    btnStart = document.getElementById("btn-start");
    gameoverModal = document.getElementById("gameover-modal");
    gameoverEmblem = document.getElementById("gameover-emblem");
    gameoverTitle = document.getElementById("gameover-title");
    gameoverDesc = document.getElementById("gameover-desc");
    statRatified = document.getElementById("stat-ratified");
    statTrust = document.getElementById("stat-trust");
    statScore = document.getElementById("stat-score");
    btnRestart = document.getElementById("btn-restart");
    constructor(sim) {
      this.sim = sim;
      this.bindControls();
      this.bindSimEvents();
      this.render(this.sim.getSnapshot());
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        councilAudio.unlockAndStartBgm();
        councilAudio.playSfx("gavel_ratify");
        this.sim.startSession();
      });
      this.btnRestart.addEventListener("click", () => {
        councilAudio.unlockAndStartBgm();
        councilAudio.playSfx("paper_click");
        this.sim.restartSession();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = councilAudio.toggleMute();
        this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
      });
      document.querySelectorAll("#accord-pills .accord-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.accord;
          councilAudio.playSfx("paper_click");
          this.sim.selectAccord(id);
        });
      });
      document.querySelectorAll("#clause-grid .clause-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tier = btn.dataset.tier;
          if (this.sim.draftTier(tier)) {
            councilAudio.playSfx("paper_click");
          }
        });
      });
      this.btnSafeguard.addEventListener("click", () => {
        if (this.sim.toggleSovereignSafeguard()) {
          councilAudio.playSfx("paper_click");
        }
      });
      this.btnLobby.addEventListener("click", () => {
        councilAudio.playSfx("paper_click");
        this.sim.setTargetMode("lobby");
      });
      this.btnAirlift.addEventListener("click", () => {
        const snap = this.sim.getSnapshot();
        if (snap.targetMode === "airlift") {
          this.sim.dispatchAirlift();
        } else {
          councilAudio.playSfx("paper_click");
          this.sim.setTargetMode("airlift");
        }
      });
      this.btnVote.addEventListener("click", () => {
        this.sim.callCouncilVote();
      });
      this.btnEndTurn.addEventListener("click", () => {
        councilAudio.playSfx("paper_click", 0.9);
        this.sim.endTurn();
      });
    }
    bindSimEvents() {
      this.sim.on("stateChanged", (snap) => this.render(snap));
      this.sim.on("toast", (msg) => this.showToast(msg));
      this.sim.on("airlift", () => councilAudio.playSfx("airlift_chime"));
      this.sim.on("blocPulse", () => councilAudio.playSfx("lobby_pulse"));
      this.sim.on("optOutTriggered", () => councilAudio.playSfx("opt_out"));
      this.sim.on("crisisTriggered", () => councilAudio.playSfx("crisis_alert"));
      this.sim.on("voteResult", (res) => {
        if (res.outcome === "vetoed") {
          councilAudio.playSfx("gavel_veto");
        } else if (res.outcome === "ratified") {
          councilAudio.playSfx("gavel_ratify");
        } else {
          councilAudio.playSfx("paper_click");
        }
      });
    }
    showToast(msg) {
      this.statusToast.textContent = msg;
      this.statusToast.classList.add("show");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.statusToast.classList.remove("show");
      }, 4200);
    }
    render(snap) {
      const uiLayer = document.getElementById("ui-layer");
      uiLayer?.classList.toggle("hidden", snap.screen !== "playing");
      this.titleModal.classList.toggle("hidden", snap.screen !== "title");
      this.gameoverModal.classList.toggle("hidden", snap.screen !== "gameover");
      if (snap.screen === "gameover") {
        this.gameoverEmblem.textContent = snap.won ? "MULTILATERAL TRIUMPH" : "SESSION SUSPENDED";
        this.gameoverTitle.textContent = snap.won ? "Global Accords Ratified" : "Diplomatic Impasse";
        this.gameoverDesc.textContent = snap.endReason;
        this.statRatified.textContent = `${snap.ratifiedCount} / 3`;
        this.statTrust.textContent = `${snap.globalTrust}%`;
        this.statScore.textContent = String(snap.score);
      }
      this.hudTrustVal.textContent = `${snap.globalTrust}%`;
      this.hudTrustBar.style.width = `${snap.globalTrust}%`;
      this.hudTrustBar.style.background = snap.globalTrust <= 25 ? "#C93B34" : snap.globalTrust <= 50 ? "#D9822B" : "#009EDB";
      this.hudGaVal.textContent = `${snap.gaConsensus}%`;
      this.hudGaBar.style.width = `${snap.gaConsensus}%`;
      this.hudGaBar.style.background = snap.gaConsensus >= 65 ? "#238B5F" : "#D9822B";
      this.hudTurn.textContent = `SESSION ${Math.min(snap.turn, snap.maxTurns)} / ${snap.maxTurns}`;
      this.hudDc.textContent = `DC: ${snap.diplomaticCapital}`;
      this.hudVeto.textContent = snap.vetoRiskCount > 0 ? `VETO RISK: ${snap.vetoRiskCount}` : "NO VETO RISK";
      this.hudVeto.classList.toggle("veto-danger", snap.vetoRiskCount > 0);
      this.hudVeto.classList.toggle("veto-safe", snap.vetoRiskCount === 0);
      document.querySelectorAll("#accord-pills .accord-pill").forEach((btn) => {
        const id = btn.dataset.accord;
        const acc = snap.accords[id];
        btn.classList.toggle("active", id === snap.activeAccordId && !acc.ratified);
        btn.classList.toggle("ratified", acc.ratified);
        btn.textContent = acc.ratified ? `\u2713 ${acc.shortName}` : acc.shortName;
      });
      if (snap.activeCrisis && !snap.activeCrisis.resolved) {
        this.crisisBanner.classList.add("visible");
        this.crisisTitle.textContent = `${snap.activeCrisis.title} (${snap.activeCrisis.turnsRemaining} TURN${snap.activeCrisis.turnsRemaining === 1 ? "" : "S"} LEFT)`;
        this.crisisDesc.textContent = snap.activeCrisis.description;
        this.crisisActions.innerHTML = "";
        if (snap.activeCrisis.type === "pandemic") {
          const btn = document.createElement("button");
          btn.className = "crisis-btn";
          btn.textContent = "Emergency Protocol (2 DC)";
          btn.disabled = snap.diplomaticCapital < 2;
          btn.onclick = () => {
            if (this.sim.resolveCrisisAction("emergency_protocol")) {
              councilAudio.playSfx("gavel_ratify");
            }
          };
          this.crisisActions.appendChild(btn);
        } else {
          const btnAudit = document.createElement("button");
          btnAudit.className = "crisis-btn";
          btnAudit.textContent = "Independent Audit (1 DC)";
          btnAudit.disabled = snap.diplomaticCapital < 1;
          btnAudit.onclick = () => {
            if (this.sim.resolveCrisisAction("audit")) {
              councilAudio.playSfx("paper_click");
            }
          };
          const btnBack = document.createElement("button");
          btnBack.className = "crisis-btn";
          btnBack.textContent = "Quiet Backchannel (1 DC)";
          btnBack.disabled = snap.diplomaticCapital < 1;
          btnBack.onclick = () => {
            if (this.sim.resolveCrisisAction("backchannel")) {
              councilAudio.playSfx("paper_click");
            }
          };
          this.crisisActions.appendChild(btnAudit);
          this.crisisActions.appendChild(btnBack);
        }
      } else {
        this.crisisBanner.classList.remove("visible");
      }
      const activeAccord = snap.accords[snap.activeAccordId];
      this.consoleAccordTitle.textContent = `${activeAccord.name} \u2014 Treaty Clauses`;
      this.consoleAccordStatus.textContent = activeAccord.ratified ? "RATIFIED" : `Vetoes: ${activeAccord.vetoCount}`;
      document.querySelectorAll("#clause-grid .clause-card").forEach((btn) => {
        const tier = btn.dataset.tier;
        btn.classList.toggle("selected", activeAccord.tier === tier);
        btn.disabled = activeAccord.ratified || snap.diplomaticCapital < 1 && activeAccord.tier !== tier;
      });
      this.btnSafeguard.classList.toggle("on", activeAccord.sovereignSafeguard);
      this.btnSafeguard.classList.toggle("off", !activeAccord.sovereignSafeguard);
      this.btnSafeguard.textContent = activeAccord.sovereignSafeguard ? "SAFEGUARD: ON (1 DC)" : "SAFEGUARD: OFF (1 DC)";
      this.btnSafeguard.disabled = activeAccord.ratified || snap.diplomaticCapital < 1;
      this.safeguardHint.textContent = activeAccord.sovereignSafeguard ? "Voluntary inspection active \u2014 prevents sovereign opt-outs" : "WARNING: Sovereign powers will opt out without safeguards!";
      this.btnLobby.classList.toggle("mode-active", snap.targetMode === "lobby");
      this.btnLobby.disabled = snap.diplomaticCapital < 1;
      this.btnAirlift.classList.toggle("mode-active", snap.targetMode === "airlift");
      this.btnAirlift.disabled = snap.diplomaticCapital < 1 || snap.airliftsThisTurn >= 2;
      this.btnVote.disabled = activeAccord.ratified || snap.diplomaticCapital < 1;
      if (snap.targetMode === "lobby") {
        this.targetHint.textContent = "TAP A BLOC SEAT OR MAP PIN TO LOBBY";
      } else if (snap.targetMode === "airlift") {
        this.targetHint.textContent = "TAP A REGION ON MAP (OR CLICK AIRLIFT AGAIN)";
      } else {
        this.targetHint.textContent = "Tap any regional bloc on the map to lobby";
      }
      this.btnMute.textContent = councilAudio.isMuted() ? "SFX OFF" : "SFX ON";
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new DiplomacySimulation();
    new CouncilUI(sim);
    void councilAudio.init();
    const startBtn = document.getElementById("btn-start");
    if (startBtn) startBtn.disabled = true;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0F2342",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: []
    });
    game.scene.add("ChamberScene", ChamberScene, true, {
      sim,
      onReady: () => {
        if (startBtn) startBtn.disabled = false;
      }
    });
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    window.game = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        sim.sim(seconds);
      },
      pause() {
        game.scene.pause("ChamberScene");
      },
      resume() {
        game.scene.resume("ChamberScene");
      },
      startSession() {
        sim.startSession();
      },
      restartSession() {
        sim.restartSession();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU9iNFNHQy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2hhbWJlclNjZW5lLnRzIiwgIi4uL3NyYy9nYW1lRGF0YS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgY291bmNpbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDaGFtYmVyU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9DaGFtYmVyU2NlbmUnO1xuaW1wb3J0IHsgRGlwbG9tYWN5U2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDb3VuY2lsVUkgfSBmcm9tICcuL3VpJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgT0ZMIGZvbnRzIGFyZSBsb2FkZWQgYmVmb3JlIFBoYXNlciBkcmF3cyBjYW52YXMgbGFiZWxzXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250IGxvYWRpbmcgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNpbSA9IG5ldyBEaXBsb21hY3lTaW11bGF0aW9uKCk7XG4gIG5ldyBDb3VuY2lsVUkoc2ltKTtcbiAgdm9pZCBjb3VuY2lsQXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgaWYgKHN0YXJ0QnRuKSBzdGFydEJ0bi5kaXNhYmxlZCA9IHRydWU7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMEYyMzQyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbXSxcbiAgfSk7XG5cbiAgLy8gQWRkIGFuZCBzdGFydCBDaGFtYmVyU2NlbmUgd2l0aCBzaW11bGF0aW9uIGluc3RhbmNlXG4gIGdhbWUuc2NlbmUuYWRkKCdDaGFtYmVyU2NlbmUnLCBDaGFtYmVyU2NlbmUsIHRydWUsIHtcbiAgICBzaW0sXG4gICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgaWYgKHN0YXJ0QnRuKSBzdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIH0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChldikgPT4ge1xuICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgc2ltLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQ2hhbWJlclNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnQ2hhbWJlclNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydFNlc3Npb24oKSB7XG4gICAgICBzaW0uc3RhcnRTZXNzaW9uKCk7XG4gICAgfSxcbiAgICByZXN0YXJ0U2Vzc2lvbigpIHtcbiAgICAgIHNpbS5yZXN0YXJ0U2Vzc2lvbigpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnZ2F2ZWxfdmV0bydcbiAgfCAnZ2F2ZWxfcmF0aWZ5J1xuICB8ICdwYXBlcl9jbGljaydcbiAgfCAnYWlybGlmdF9jaGltZSdcbiAgfCAnY3Jpc2lzX2FsZXJ0J1xuICB8ICdsb2JieV9wdWxzZSdcbiAgfCAnb3B0X291dCc7XG5cbmNsYXNzIENvdW5jaWxBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NoYW1iZXJfb2ZfYWNjb3Jkc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NoYW1iZXJfYmdtLm1wMycsXG4gICAgICBnYXZlbF92ZXRvOiAnYXNzZXRzL2F1ZGlvL2dhdmVsX3ZldG8ud2F2JyxcbiAgICAgIGdhdmVsX3JhdGlmeTogJ2Fzc2V0cy9hdWRpby9nYXZlbF9yYXRpZnkud2F2JyxcbiAgICAgIHBhcGVyX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3BhcGVyX2NsaWNrLndhdicsXG4gICAgICBhaXJsaWZ0X2NoaW1lOiAnYXNzZXRzL2F1ZGlvL2FpcmxpZnRfY2hpbWUud2F2JyxcbiAgICAgIGNyaXNpc19hbGVydDogJ2Fzc2V0cy9hdWRpby9jcmlzaXNfYWxlcnQud2F2JyxcbiAgICAgIGxvYmJ5X3B1bHNlOiAnYXNzZXRzL2F1ZGlvL2xvYmJ5X3B1bHNlLndhdicsXG4gICAgICBvcHRfb3V0OiAnYXNzZXRzL2F1ZGlvL29wdF9vdXQud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGNvdW5jaWxBdWRpbyA9IG5ldyBDb3VuY2lsQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBQNV9WRVRPX1RIUkVTSE9MRCB9IGZyb20gJy4uL2dhbWVEYXRhJztcbmltcG9ydCB7IERpcGxvbWFjeVNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEFpcmxpZnRFdmVudFBheWxvYWQsIEdhbWVTdGF0ZVNuYXBzaG90LCBWb3RlUmVzdWx0UGF5bG9hZCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFA1VmlzdWFsIHtcbiAgaWQ6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGJhckJnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBiYXJGaWxsOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBzdGF0dXNUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgb3B0T3V0Q3Jvc3M6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbn1cblxuaW50ZXJmYWNlIEJsb2NWaXN1YWwge1xuICBpZDogc3RyaW5nO1xuICBzZWF0Q29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzZWF0U3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHNlYXRMYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHNlYXRCYXJGaWxsOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBtYXBQaW46IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIG1hcENpcmNsZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgbWFwUHVsc2U6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIG1hcExhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuZXhwb3J0IGNsYXNzIENoYW1iZXJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogRGlwbG9tYWN5U2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0cmVhdHlMaW5lc0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGVudm95Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBlbnZveVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbnZveUhhbG8hOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIHA1VmlzdWFsczogUDVWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGJsb2NWaXN1YWxzOiBCbG9jVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFtcENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZ2F2ZWxTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhbXBUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gTGF5b3V0IG1ldHJpY3MgdXBkYXRlZCBvbiByZXNpemVcbiAgcHJpdmF0ZSBtYXBDZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIG1hcENlbnRlclkgPSAzNDA7XG4gIHByaXZhdGUgbWFwUmFkaXVzID0gMTgwO1xuICBwcml2YXRlIGNoYW1iZXJTY2FsZSA9IDE7XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcblxuICBwcml2YXRlIGJvdW5kU3RhdGVIYW5kbGVyPzogKHM6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kQWlybGlmdEhhbmRsZXI/OiAocDogQWlybGlmdEV2ZW50UGF5bG9hZCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFZvdGVIYW5kbGVyPzogKHY6IFZvdGVSZXN1bHRQYXlsb2FkKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kQmxvY1B1bHNlSGFuZGxlcj86IChpZDogc3RyaW5nKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQ2hhbWJlclNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE6IHsgc2ltOiBEaXBsb21hY3lTaW11bGF0aW9uOyBvblJlYWR5PzogKCkgPT4gdm9pZCB9KTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBkYXRhLnNpbTtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGRhdGEub25SZWFkeTtcbiAgICB0aGlzLnA1VmlzdWFscyA9IFtdO1xuICAgIHRoaXMuYmxvY1Zpc3VhbHMgPSBbXTtcbiAgICB0aGlzLnB1bHNlVGltZSA9IDA7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoYW1iZXJfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NoYW1iZXJfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdlbnZveScsICdhc3NldHMvc3ByaXRlcy9lbnZveS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RlbGVnYXRlX3A1JywgJ2Fzc2V0cy9zcHJpdGVzL2RlbGVnYXRlX3A1LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVsZWdhdGVfYmxvYycsICdhc3NldHMvc3ByaXRlcy9kZWxlZ2F0ZV9ibG9jLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYWlybGlmdF9wbGFuZScsICdhc3NldHMvc3ByaXRlcy9haXJsaWZ0X3BsYW5lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F2ZWwnLCAnYXNzZXRzL3Nwcml0ZXMvZ2F2ZWwucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIEJhY2tncm91bmQgY2hhbWJlciBmbG9vciAmIFVOLWJsdWUgd29ybGQgbWFwXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NoYW1iZXJfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gR2xvd2luZyB0cmVhdHkgY2xhdXNlIGFyY3MgJiBjb25uZWN0aW9uIGxpbmVzXG4gICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcblxuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuXG4gICAgLy8gQ3JlYXRlIDUgUGVybWFuZW50IENvdW5jaWwgTWVtYmVyIHZpc3VhbHNcbiAgICBmb3IgKGNvbnN0IHA1IG9mIHNuYXAucDVNZW1iZXJzKSB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTUpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RlbGVnYXRlX3A1Jykuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBiYWRnZUJnLmZpbGxTdHlsZSgweDBmMjM0MiwgMC45Mik7XG4gICAgICBiYWRnZUJnLmxpbmVTdHlsZSgxLjUsIDB4YzY5YzQ5LCAxKTtcbiAgICAgIGJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KC00NCwgMjQsIDg4LCAzNCwgNSk7XG4gICAgICBiYWRnZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC00NCwgMjQsIDg4LCAzNCwgNSk7XG5cbiAgICAgIGNvbnN0IG5hbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzEsIGAke3A1LnNob3J0Q29kZX0gJHtwNS5hcHByb3ZhbH0lYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm9VSSwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI0Y1RjBFNicsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBiYXJCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCA0MywgNzIsIDYsIDB4MjYzZjYzKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgY29uc3QgYmFyRmlsbCA9IHRoaXMuYWRkLnJlY3RhbmdsZSgtMzYsIDQzLCA0MCwgNiwgMHgwMDllZGIpLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjb25zdCBzdGF0dXNUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNTIsICdBQlNUQUlOJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm9VSSwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzlweCcsXG4gICAgICAgICAgY29sb3I6ICcjRkZFMDgyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IG9wdE91dENyb3NzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIG9wdE91dENyb3NzLmxpbmVTdHlsZSg0LCAweGM5M2IzNCwgMC45NSk7XG4gICAgICBvcHRPdXRDcm9zcy5saW5lQmV0d2VlbigtMjYsIC0yNiwgMjYsIDI2KTtcbiAgICAgIG9wdE91dENyb3NzLmxpbmVCZXR3ZWVuKDI2LCAtMjYsIC0yNiwgMjYpO1xuICAgICAgb3B0T3V0Q3Jvc3Muc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3Nwcml0ZSwgb3B0T3V0Q3Jvc3MsIGJhZGdlQmcsIG5hbWVUZXh0LCBiYXJCZywgYmFyRmlsbCwgc3RhdHVzVGV4dF0pO1xuICAgICAgdGhpcy5wNVZpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBwNS5pZCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGJhZGdlQmcsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBiYXJCZyxcbiAgICAgICAgYmFyRmlsbCxcbiAgICAgICAgc3RhdHVzVGV4dCxcbiAgICAgICAgb3B0T3V0Q3Jvc3MsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgNCBSZWdpb25hbCBWb3RpbmcgQmxvYyB2aXN1YWxzICh3aW5nIHNlYXRzICsgbWFwIHBpbnMpXG4gICAgZm9yIChjb25zdCBibG9jIG9mIHNuYXAuYmxvY3MpIHtcbiAgICAgIGNvbnN0IHNlYXRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTQpO1xuICAgICAgY29uc3Qgc2VhdFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkZWxlZ2F0ZV9ibG9jJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3QgcGxhdGUgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgcGxhdGUuZmlsbFN0eWxlKDB4MWEzNjVkLCAwLjkyKTtcbiAgICAgIHBsYXRlLmxpbmVTdHlsZSgxLjUsIDB4MDA5ZWRiLCAxKTtcbiAgICAgIHBsYXRlLmZpbGxSb3VuZGVkUmVjdCgtNDgsIDI0LCA5NiwgMzAsIDUpO1xuICAgICAgcGxhdGUuc3Ryb2tlUm91bmRlZFJlY3QoLTQ4LCAyNCwgOTYsIDMwLCA1KTtcblxuICAgICAgY29uc3Qgc2VhdExhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzMsIGAke2Jsb2Muc2hvcnROYW1lfSAke2Jsb2Muc3VwcG9ydH0lYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm9VSSwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI0Y1RjBFNicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBzZWF0QmFyQmcgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgNDUsIDc4LCA1LCAweDI2M2Y2Mykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnN0IHNlYXRCYXJGaWxsID0gdGhpcy5hZGQucmVjdGFuZ2xlKC0zOSwgNDUsIDQyLCA1LCAweDIzOGI1Zikuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICAgIHNlYXRDb250YWluZXIuYWRkKFtzZWF0U3ByaXRlLCBwbGF0ZSwgc2VhdExhYmVsLCBzZWF0QmFyQmcsIHNlYXRCYXJGaWxsXSk7XG4gICAgICBzZWF0Q29udGFpbmVyLnNldEludGVyYWN0aXZlKFxuICAgICAgICBuZXcgUGhhc2VyLkdlb20uUmVjdGFuZ2xlKC01MiwgLTM2LCAxMDQsIDkyKSxcbiAgICAgICAgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zXG4gICAgICApO1xuICAgICAgc2VhdENvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLmhhbmRsZUJsb2NJbnRlcmFjdGlvbihibG9jLmlkKSk7XG5cbiAgICAgIC8vIFdvcmxkIG1hcCBob3RzcG90IHBpblxuICAgICAgY29uc3QgbWFwUGluID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE2KTtcbiAgICAgIGNvbnN0IG1hcFB1bHNlID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDE4LCAweDAwOWVkYiwgMC4yNSk7XG4gICAgICBjb25zdCBtYXBDaXJjbGUgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMTEsIDB4MDA5ZWRiLCAwLjkyKS5zZXRTdHJva2VTdHlsZSgyLCAweGY1ZjBlNik7XG4gICAgICBjb25zdCBtYXBMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDE4LCBibG9jLnNob3J0TmFtZS50b1VwcGVyQ2FzZSgpLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ub1VJLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnOXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNGRkZGRkYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTUsMzUsNjYsMC44MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgbWFwUGluLmFkZChbbWFwUHVsc2UsIG1hcENpcmNsZSwgbWFwTGFiZWxdKTtcbiAgICAgIG1hcFBpbi5zZXRJbnRlcmFjdGl2ZShcbiAgICAgICAgbmV3IFBoYXNlci5HZW9tLkNpcmNsZSgwLCAwLCAyNiksXG4gICAgICAgIFBoYXNlci5HZW9tLkNpcmNsZS5Db250YWluc1xuICAgICAgKTtcbiAgICAgIG1hcFBpbi5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLmhhbmRsZUJsb2NJbnRlcmFjdGlvbihibG9jLmlkKSk7XG5cbiAgICAgIHRoaXMuYmxvY1Zpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBibG9jLmlkLFxuICAgICAgICBzZWF0Q29udGFpbmVyLFxuICAgICAgICBzZWF0U3ByaXRlLFxuICAgICAgICBzZWF0TGFiZWwsXG4gICAgICAgIHNlYXRCYXJGaWxsLFxuICAgICAgICBtYXBQaW4sXG4gICAgICAgIG1hcENpcmNsZSxcbiAgICAgICAgbWFwUHVsc2UsXG4gICAgICAgIG1hcExhYmVsLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gUGxheWVyIEVudm95IGF0IGJvdHRvbSBmb2NhbCBwb2ludCBvZiB0aGUgc2VtaWNpcmN1bGFyIHRhYmxlXG4gICAgdGhpcy5lbnZveUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5lbnZveUhhbG8gPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMzgsIDB4MDA5ZWRiLCAwLjE4KS5zZXRTdHJva2VTdHlsZSgyLCAweGM2OWM0OSwgMC45KTtcbiAgICB0aGlzLmVudm95U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Vudm95Jykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBjb25zdCBlbnZveVRhZ0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBlbnZveVRhZ0JnLmZpbGxTdHlsZSgweDBmMjM0MiwgMC45NCk7XG4gICAgZW52b3lUYWdCZy5saW5lU3R5bGUoMS41LCAweGM2OWM0OSwgMSk7XG4gICAgZW52b3lUYWdCZy5maWxsUm91bmRlZFJlY3QoLTUyLCAyNiwgMTA0LCAyMCwgNCk7XG4gICAgZW52b3lUYWdCZy5zdHJva2VSb3VuZGVkUmVjdCgtNTIsIDI2LCAxMDQsIDIwLCA0KTtcbiAgICBjb25zdCBlbnZveVRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAzNiwgJ1lPVVIgRU5WT1knLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm9VSSwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgY29sb3I6ICcjRkZFMDgyJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5lbnZveUNvbnRhaW5lci5hZGQoW3RoaXMuZW52b3lIYWxvLCB0aGlzLmVudm95U3ByaXRlLCBlbnZveVRhZ0JnLCBlbnZveVRhZ10pO1xuXG4gICAgLy8gRHJhbWF0aWMgR2F2ZWwgJiBTdGFtcCBvdmVybGF5IGZvciBWZXRvZXMgLyBSYXRpZmljYXRpb25zXG4gICAgdGhpcy5zdGFtcENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg0MCkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5nYXZlbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIC0xOCwgJ2dhdmVsJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXRTY2FsZSgwLjU1KTtcbiAgICB0aGlzLnN0YW1wVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA1NiwgJ1ZFVE9FRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsVGl0bGUsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICc0MnB4JyxcbiAgICAgICAgY29sb3I6ICcjRkZEMkNGJyxcbiAgICAgICAgc3Ryb2tlOiAnIzVDMTEwRCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNixcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLmFkZChbdGhpcy5nYXZlbFNwcml0ZSwgdGhpcy5zdGFtcFRleHRdKTtcblxuICAgIC8vIFN1YnNjcmliZSB0byBzaW11bGF0aW9uIGV2ZW50c1xuICAgIHRoaXMuYm91bmRTdGF0ZUhhbmRsZXIgPSAocykgPT4gdGhpcy5zeW5jVmlzdWFscyhzKTtcbiAgICB0aGlzLmJvdW5kQWlybGlmdEhhbmRsZXIgPSAocCkgPT4gdGhpcy5wbGF5QWlybGlmdEFuaW1hdGlvbihwKTtcbiAgICB0aGlzLmJvdW5kVm90ZUhhbmRsZXIgPSAodikgPT4gdGhpcy5wbGF5Vm90ZUFuaW1hdGlvbih2KTtcbiAgICB0aGlzLmJvdW5kQmxvY1B1bHNlSGFuZGxlciA9IChpZCkgPT4gdGhpcy5wbGF5QmxvY1B1bHNlKGlkKTtcblxuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmJvdW5kU3RhdGVIYW5kbGVyKTtcbiAgICB0aGlzLnNpbS5vbignYWlybGlmdCcsIHRoaXMuYm91bmRBaXJsaWZ0SGFuZGxlcik7XG4gICAgdGhpcy5zaW0ub24oJ3ZvdGVSZXN1bHQnLCB0aGlzLmJvdW5kVm90ZUhhbmRsZXIpO1xuICAgIHRoaXMuc2ltLm9uKCdibG9jUHVsc2UnLCB0aGlzLmJvdW5kQmxvY1B1bHNlSGFuZGxlcik7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICBpZiAodGhpcy5ib3VuZFN0YXRlSGFuZGxlcikgdGhpcy5zaW0ub2ZmKCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmJvdW5kU3RhdGVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kQWlybGlmdEhhbmRsZXIpIHRoaXMuc2ltLm9mZignYWlybGlmdCcsIHRoaXMuYm91bmRBaXJsaWZ0SGFuZGxlcik7XG4gICAgICBpZiAodGhpcy5ib3VuZFZvdGVIYW5kbGVyKSB0aGlzLnNpbS5vZmYoJ3ZvdGVSZXN1bHQnLCB0aGlzLmJvdW5kVm90ZUhhbmRsZXIpO1xuICAgICAgaWYgKHRoaXMuYm91bmRCbG9jUHVsc2VIYW5kbGVyKSB0aGlzLnNpbS5vZmYoJ2Jsb2NQdWxzZScsIHRoaXMuYm91bmRCbG9jUHVsc2VIYW5kbGVyKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3luY1Zpc3VhbHMoc25hcCk7XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZGVsdGEgKiAwLjAwMztcbiAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDIuMikgKiAwLjE0O1xuICAgIGlmICh0aGlzLmVudm95SGFsbykge1xuICAgICAgdGhpcy5lbnZveUhhbG8uc2V0U2NhbGUoMC45NSArIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogMS40KSAqIDAuMDUpO1xuICAgIH1cblxuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIGZvciAoY29uc3QgYnYgb2YgdGhpcy5ibG9jVmlzdWFscykge1xuICAgICAgY29uc3QgZGF0YSA9IHNuYXAuYmxvY3MuZmluZCgoYikgPT4gYi5pZCA9PT0gYnYuaWQpO1xuICAgICAgaWYgKCFkYXRhKSBjb250aW51ZTtcbiAgICAgIGlmIChkYXRhLmNyaXNpc1NldmVyaXR5ID4gMCB8fCBzbmFwLnRhcmdldE1vZGUgIT09ICdub25lJykge1xuICAgICAgICBidi5tYXBQdWxzZS5zZXRTY2FsZShwdWxzZSAqIDEuMzUpO1xuICAgICAgICBidi5tYXBQdWxzZS5zZXRBbHBoYSgwLjI1ICsgTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiAyLjUpKSAqIDAuMzUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnYubWFwUHVsc2Uuc2V0U2NhbGUoMS4wKTtcbiAgICAgICAgYnYubWFwUHVsc2Uuc2V0QWxwaGEoMC4xOCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVCbG9jSW50ZXJhY3Rpb24oYmxvY0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0uZ2V0U25hcHNob3QoKTtcbiAgICBpZiAoc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChzbmFwLnRhcmdldE1vZGUgPT09ICdhaXJsaWZ0Jykge1xuICAgICAgdGhpcy5zaW0uZGlzcGF0Y2hBaXJsaWZ0KGJsb2NJZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERpcmVjdCB0YXAgb24gYSBibG9jIG9yIG1hcCBob3RzcG90IGRlZmF1bHRzIHRvIExvYmJ5aW5nIChvciBBaXJsaWZ0IGlmIGluIGFpcmxpZnQgbW9kZSlcbiAgICAgIHRoaXMuc2ltLmxvYmJ5QmxvYyhibG9jSWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdG9wU2FmZSA9IGhlaWdodCA8IDQ4MCA/IDQ0IDogNjg7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGhlaWdodCA8IDQ4MCA/IDEwNCA6IDE3NDtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMTAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBjZW50ZXJYID0gd2lkdGggKiAwLjU7XG4gICAgY29uc3QgY2VudGVyWSA9IHRvcFNhZmUgKyBhdmFpbEggKiAwLjQ4O1xuXG4gICAgdGhpcy5tYXBDZW50ZXJYID0gY2VudGVyWDtcbiAgICB0aGlzLm1hcENlbnRlclkgPSBjZW50ZXJZO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBjbGVhbmx5IHdoaWxlIGtlZXBpbmcgY2VudHJhbCBnbG9iZSBjZW50ZXJlZCBpbiB0aGUgcGxheWFibGUgY2hhbWJlciB3aW5kb3dcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgod2lkdGggLyAyMDQ4LCBoZWlnaHQgLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oY2VudGVyWCwgY2VudGVyWSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBHbG9iZSByYWRpdXMgZml0cyBjbGVhbmx5IHdpdGhpbiB0aGUgYXZhaWxhYmxlIG1pZGRsZSBiYW5kXG4gICAgdGhpcy5tYXBSYWRpdXMgPSBNYXRoLm1pbihhdmFpbEggKiAwLjM0LCB3aWR0aCAqIDAuMjEpO1xuICAgIHRoaXMuY2hhbWJlclNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5tYXBSYWRpdXMgLyAxNTUsIDAuNSwgMS4wMik7XG5cbiAgICAvLyBQb3NpdGlvbiA1IFA1IG1lbWJlcnMgYWxvbmcgdGhlIHVwcGVyIGhvcnNlc2hvZSBhcmMgKC0xNTIgZGVnIHRvIC0yOCBkZWcpXG4gICAgY29uc3QgYXJjUmFkaXVzID0gdGhpcy5tYXBSYWRpdXMgKiAxLjQyO1xuICAgIGNvbnN0IHA1QW5nbGVzRGVnID0gWy0xNTIsIC0xMjEsIC05MCwgLTU5LCAtMjhdO1xuICAgIHRoaXMucDVWaXN1YWxzLmZvckVhY2goKHB2LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHA1QW5nbGVzRGVnW2lkeF0pO1xuICAgICAgY29uc3QgcHggPSBjZW50ZXJYICsgTWF0aC5jb3MocmFkKSAqIGFyY1JhZGl1cztcbiAgICAgIGNvbnN0IHB5ID0gY2VudGVyWSArIE1hdGguc2luKHJhZCkgKiBhcmNSYWRpdXMgKiAwLjg2O1xuICAgICAgcHYuY29udGFpbmVyLnNldFBvc2l0aW9uKHB4LCBweSkuc2V0U2NhbGUodGhpcy5jaGFtYmVyU2NhbGUpO1xuICAgICAgcHYuc3ByaXRlLnNldFNjYWxlKDAuMjgpO1xuICAgICAgLy8gU2xpZ2h0IGlud2FyZCBhbmdsZSB3aGlsZSBrZWVwaW5nIGJhZGdlcyB1cHJpZ2h0XG4gICAgICBwdi5zcHJpdGUuc2V0Um90YXRpb24ocmFkICsgTWF0aC5QSSAqIDAuNSk7XG4gICAgfSk7XG5cbiAgICAvLyBQb3NpdGlvbiA0IFJlZ2lvbmFsIEJsb2Mgc2VhdHMgb24gbGVmdCAmIHJpZ2h0IHdpbmdzXG4gICAgY29uc3Qgd2luZ1hPZmZzZXQgPSBNYXRoLm1pbih3aWR0aCAqIDAuMzksIHRoaXMubWFwUmFkaXVzICogMi4xOCk7XG4gICAgY29uc3Qgd2luZ1lPZmZzZXRzID0gWy10aGlzLm1hcFJhZGl1cyAqIDAuMiwgdGhpcy5tYXBSYWRpdXMgKiAwLjQ0XTtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5zaW0uZ2V0U25hcHNob3QoKTtcbiAgICB0aGlzLmJsb2NWaXN1YWxzLmZvckVhY2goKGJ2KSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gc25hcC5ibG9jcy5maW5kKChiKSA9PiBiLmlkID09PSBidi5pZCk7XG4gICAgICBpZiAoIWRhdGEpIHJldHVybjtcbiAgICAgIGNvbnN0IGRpciA9IGRhdGEuc2VhdFNpZGUgPT09ICdsZWZ0JyA/IC0xIDogMTtcbiAgICAgIGNvbnN0IHN4ID0gY2VudGVyWCArIGRpciAqIHdpbmdYT2Zmc2V0O1xuICAgICAgY29uc3Qgc3kgPSBjZW50ZXJZICsgd2luZ1lPZmZzZXRzW2RhdGEuc2VhdFNsb3RdO1xuICAgICAgYnYuc2VhdENvbnRhaW5lci5zZXRQb3NpdGlvbihzeCwgc3kpLnNldFNjYWxlKHRoaXMuY2hhbWJlclNjYWxlKTtcbiAgICAgIGJ2LnNlYXRTcHJpdGUuc2V0U2NhbGUoMC4yNik7XG4gICAgICBidi5zZWF0U3ByaXRlLnNldFJvdGF0aW9uKGRpciA8IDAgPyAtTWF0aC5QSSAqIDAuMzUgOiBNYXRoLlBJICogMC4zNSk7XG5cbiAgICAgIC8vIE1hcCBob3RzcG90IHBpbiBpbnNpZGUgdGhlIGNlbnRyYWwgVU4tYmx1ZSBnbG9iZVxuICAgICAgY29uc3QgbXggPSBjZW50ZXJYICsgZGF0YS5tYXBPZmZzZXRYICogdGhpcy5tYXBSYWRpdXM7XG4gICAgICBjb25zdCBteSA9IGNlbnRlclkgKyBkYXRhLm1hcE9mZnNldFkgKiB0aGlzLm1hcFJhZGl1cztcbiAgICAgIGJ2Lm1hcFBpbi5zZXRQb3NpdGlvbihteCwgbXkpLnNldFNjYWxlKE1hdGgubWF4KDAuNzIsIHRoaXMuY2hhbWJlclNjYWxlKSk7XG4gICAgfSk7XG5cbiAgICAvLyBQbGF5ZXIgRW52b3kgYXQgYm90dG9tIGZvY2FsIHBvZGl1bSB3aXRoIGZ1bGwgY2xlYXJhbmNlIGFib3ZlIGJvdHRvbSBjb25zb2xlXG4gICAgY29uc3QgZW52b3lZID0gTWF0aC5taW4oaGVpZ2h0IC0gYm90dG9tU2FmZSAtIDQ2ICogdGhpcy5jaGFtYmVyU2NhbGUsIGNlbnRlclkgKyB0aGlzLm1hcFJhZGl1cyAqIDEuMDQpO1xuICAgIHRoaXMuZW52b3lDb250YWluZXJcbiAgICAgIC5zZXRQb3NpdGlvbihjZW50ZXJYLCBlbnZveVkpXG4gICAgICAuc2V0U2NhbGUodGhpcy5jaGFtYmVyU2NhbGUpO1xuICAgIHRoaXMuZW52b3lTcHJpdGUuc2V0U2NhbGUoMC4yOCk7XG5cbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFBvc2l0aW9uKGNlbnRlclgsIGNlbnRlclkpO1xuXG4gICAgdGhpcy5kcmF3VHJlYXR5TGluZXMoc25hcCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNWaXN1YWxzKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gVXBkYXRlIFA1IHNlYXRzXG4gICAgZm9yIChjb25zdCBwdiBvZiB0aGlzLnA1VmlzdWFscykge1xuICAgICAgY29uc3QgbSA9IHNuYXAucDVNZW1iZXJzLmZpbmQoKHgpID0+IHguaWQgPT09IHB2LmlkKTtcbiAgICAgIGlmICghbSkgY29udGludWU7XG4gICAgICBwdi5uYW1lVGV4dC5zZXRUZXh0KGAke20uc2hvcnRDb2RlfSAke20uYXBwcm92YWx9JWApO1xuICAgICAgcHYuYmFyRmlsbC5zZXREaXNwbGF5U2l6ZShNYXRoLm1heCgyLCAobS5hcHByb3ZhbCAvIDEwMCkgKiA3MiksIDYpO1xuXG4gICAgICBpZiAobS5vcHRlZE91dCkge1xuICAgICAgICBwdi5iYXJGaWxsLnNldEZpbGxTdHlsZSgweGM5M2IzNCk7XG4gICAgICAgIHB2LnN0YXR1c1RleHQuc2V0VGV4dCgnT1BURUQgT1VUJykuc2V0Q29sb3IoJyNGRjhBODAnKTtcbiAgICAgICAgcHYuc3ByaXRlLnNldEFscGhhKDAuNTUpO1xuICAgICAgICBwdi5vcHRPdXRDcm9zcy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChtLmFwcHJvdmFsIDwgUDVfVkVUT19USFJFU0hPTEQpIHtcbiAgICAgICAgcHYuYmFyRmlsbC5zZXRGaWxsU3R5bGUoMHhjOTNiMzQpO1xuICAgICAgICBwdi5zdGF0dXNUZXh0LnNldFRleHQoJ1ZFVE8gUklTSycpLnNldENvbG9yKCcjRkY4QTgwJyk7XG4gICAgICAgIHB2LnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgcHYub3B0T3V0Q3Jvc3Muc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKG0uYXBwcm92YWwgPCA2NSkge1xuICAgICAgICBwdi5iYXJGaWxsLnNldEZpbGxTdHlsZSgweGQ5ODIyYik7XG4gICAgICAgIHB2LnN0YXR1c1RleHQuc2V0VGV4dCgnQUJTVEFJTicpLnNldENvbG9yKCcjRkZFMDgyJyk7XG4gICAgICAgIHB2LnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgcHYub3B0T3V0Q3Jvc3Muc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwdi5iYXJGaWxsLnNldEZpbGxTdHlsZSgweDIzOGI1Zik7XG4gICAgICAgIHB2LnN0YXR1c1RleHQuc2V0VGV4dCgnU1VQUE9SVCcpLnNldENvbG9yKCcjOENGMEMyJyk7XG4gICAgICAgIHB2LnNwcml0ZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgcHYub3B0T3V0Q3Jvc3Muc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFJlZ2lvbmFsIEJsb2NzICYgTWFwIFBpbnNcbiAgICBmb3IgKGNvbnN0IGJ2IG9mIHRoaXMuYmxvY1Zpc3VhbHMpIHtcbiAgICAgIGNvbnN0IGIgPSBzbmFwLmJsb2NzLmZpbmQoKHgpID0+IHguaWQgPT09IGJ2LmlkKTtcbiAgICAgIGlmICghYikgY29udGludWU7XG4gICAgICBidi5zZWF0TGFiZWwuc2V0VGV4dChgJHtiLnNob3J0TmFtZX0gJHtiLnN1cHBvcnR9JWApO1xuICAgICAgYnYuc2VhdEJhckZpbGwuc2V0RGlzcGxheVNpemUoTWF0aC5tYXgoMiwgKGIuc3VwcG9ydCAvIDEwMCkgKiA3OCksIDUpO1xuICAgICAgY29uc3QgZmlsbENvbG9yID0gYi5jcmlzaXNTZXZlcml0eSA+IDAgPyAweGM5M2IzNCA6IGIuc3VwcG9ydCA+PSA2NSA/IDB4MjM4YjVmIDogMHgwMDllZGI7XG4gICAgICBidi5zZWF0QmFyRmlsbC5zZXRGaWxsU3R5bGUoZmlsbENvbG9yKTtcbiAgICAgIGJ2Lm1hcENpcmNsZS5zZXRGaWxsU3R5bGUoZmlsbENvbG9yLCAwLjk1KTtcbiAgICAgIGJ2Lm1hcFB1bHNlLnNldEZpbGxTdHlsZShiLmNyaXNpc1NldmVyaXR5ID4gMCA/IDB4YzkzYjM0IDogMHgwMDllZGIsIDAuMzUpO1xuICAgICAgYnYubWFwTGFiZWwuc2V0VGV4dChiLmNyaXNpc1NldmVyaXR5ID4gMCA/IGAhICR7Yi5zaG9ydE5hbWUudG9VcHBlckNhc2UoKX1gIDogYi5zaG9ydE5hbWUudG9VcHBlckNhc2UoKSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3VHJlYXR5TGluZXMoc25hcCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcmVhdHlMaW5lcyhzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzKSByZXR1cm47XG4gICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzLmNsZWFyKCk7XG5cbiAgICBjb25zdCBhY3RpdmVBY2NvcmQgPSBzbmFwLmFjY29yZHNbc25hcC5hY3RpdmVBY2NvcmRJZF07XG4gICAgY29uc3QgbGluZUNvbG9yID0gYWN0aXZlQWNjb3JkLnJhdGlmaWVkXG4gICAgICA/IDB4MjM4YjVmXG4gICAgICA6IGFjdGl2ZUFjY29yZC5zb3ZlcmVpZ25TYWZlZ3VhcmRcbiAgICAgID8gMHgwMDllZGJcbiAgICAgIDogMHhkOTgyMmI7XG5cbiAgICAvLyBTdWJ0bGUgZ2xvd2luZyByaW5nIGFyb3VuZCBjZW50cmFsIGdsb2JlXG4gICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIGxpbmVDb2xvciwgMC41NSk7XG4gICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzLnN0cm9rZUNpcmNsZSh0aGlzLm1hcENlbnRlclgsIHRoaXMubWFwQ2VudGVyWSwgdGhpcy5tYXBSYWRpdXMgKiAxLjAzKTtcblxuICAgIC8vIERyYXcgZGlwbG9tYXRpYyBjb25uZWN0aW9uIGJlYW1zIGZyb20gZW52b3kgdG8gc3VwcG9ydGluZyBQNSBzZWF0c1xuICAgIGNvbnN0IGV4ID0gdGhpcy5lbnZveUNvbnRhaW5lci54O1xuICAgIGNvbnN0IGV5ID0gdGhpcy5lbnZveUNvbnRhaW5lci55IC0gMTI7XG5cbiAgICBmb3IgKGNvbnN0IHB2IG9mIHRoaXMucDVWaXN1YWxzKSB7XG4gICAgICBjb25zdCBtID0gc25hcC5wNU1lbWJlcnMuZmluZCgoeCkgPT4geC5pZCA9PT0gcHYuaWQpO1xuICAgICAgaWYgKCFtIHx8IG0ub3B0ZWRPdXQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYWxwaGEgPSBtLmFwcHJvdmFsID49IFA1X1ZFVE9fVEhSRVNIT0xEID8gMC4zNSA6IDAuMTQ7XG4gICAgICBjb25zdCBjb2xvciA9IG0uYXBwcm92YWwgPj0gUDVfVkVUT19USFJFU0hPTEQgPyAweDAwOWVkYiA6IDB4YzkzYjM0O1xuICAgICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzLmxpbmVTdHlsZSgyLCBjb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy50cmVhdHlMaW5lc0dyYXBoaWNzLmxpbmVCZXR3ZWVuKGV4LCBleSwgcHYuY29udGFpbmVyLngsIHB2LmNvbnRhaW5lci55KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlCbG9jUHVsc2UoYmxvY0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBidiA9IHRoaXMuYmxvY1Zpc3VhbHMuZmluZCgoYikgPT4gYi5pZCA9PT0gYmxvY0lkKTtcbiAgICBpZiAoIWJ2KSByZXR1cm47XG4gICAgY29uc3QgcmluZyA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKGJ2Lm1hcFBpbi54LCBidi5tYXBQaW4ueSwgMTQsIDB4MDA5ZWRiLCAwKVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDMsIDB4OGNmMGMyLCAxKVxuICAgICAgLnNldERlcHRoKDI1KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgIHNjYWxlOiAyLjgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA1MjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheUFpcmxpZnRBbmltYXRpb24ocGF5bG9hZDogQWlybGlmdEV2ZW50UGF5bG9hZCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMuZW52b3lDb250YWluZXIueDtcbiAgICBjb25zdCBzdGFydFkgPSB0aGlzLmVudm95Q29udGFpbmVyLnkgLSAyMDtcbiAgICBjb25zdCBlbmRYID0gdGhpcy5tYXBDZW50ZXJYICsgcGF5bG9hZC50b09mZnNldFggKiB0aGlzLm1hcFJhZGl1cztcbiAgICBjb25zdCBlbmRZID0gdGhpcy5tYXBDZW50ZXJZICsgcGF5bG9hZC50b09mZnNldFkgKiB0aGlzLm1hcFJhZGl1cztcbiAgICBjb25zdCBjdHJsWCA9IChzdGFydFggKyBlbmRYKSAqIDAuNSArIChlbmRYID4gc3RhcnRYID8gLTQ1IDogNDUpO1xuICAgIGNvbnN0IGN0cmxZID0gTWF0aC5taW4oc3RhcnRZLCBlbmRZKSAtIDY1O1xuXG4gICAgY29uc3QgY3VydmUgPSBuZXcgUGhhc2VyLkN1cnZlcy5RdWFkcmF0aWNCZXppZXIoXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihzdGFydFgsIHN0YXJ0WSksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjdHJsWCwgY3RybFkpLFxuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoZW5kWCwgZW5kWSlcbiAgICApO1xuXG4gICAgY29uc3QgcGF0aEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjQpO1xuICAgIHBhdGhHZngubGluZVN0eWxlKDIuNSwgMHg4Y2YwYzIsIDAuODUpO1xuICAgIGN1cnZlLmRyYXcocGF0aEdmeCwgMjgpO1xuXG4gICAgY29uc3QgcGxhbmUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHN0YXJ0WCwgc3RhcnRZLCAnYWlybGlmdF9wbGFuZScpXG4gICAgICAuc2V0RGVwdGgoMjgpXG4gICAgICAuc2V0U2NhbGUoMC4yMiAqIHRoaXMuY2hhbWJlclNjYWxlKTtcblxuICAgIGNvbnN0IHByb2dyZXNzID0geyB0OiAwIH07XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHByb2dyZXNzLFxuICAgICAgdDogMSxcbiAgICAgIGR1cmF0aW9uOiAxMTUwLFxuICAgICAgZWFzZTogJ1NpbmUuZWFzZUluT3V0JyxcbiAgICAgIG9uVXBkYXRlOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHB0ID0gY3VydmUuZ2V0UG9pbnQocHJvZ3Jlc3MudCk7XG4gICAgICAgIGNvbnN0IHRhbmdlbnQgPSBjdXJ2ZS5nZXRUYW5nZW50KHByb2dyZXNzLnQpO1xuICAgICAgICBwbGFuZS5zZXRQb3NpdGlvbihwdC54LCBwdC55KTtcbiAgICAgICAgLy8gU3ByaXRlIG5vc2UgcG9pbnRzIGxlZnQgaW4gc291cmNlIFBORyAtPiBhZGQgTWF0aC5QSVxuICAgICAgICBwbGFuZS5zZXRSb3RhdGlvbihNYXRoLmF0YW4yKHRhbmdlbnQueSwgdGFuZ2VudC54KSArIE1hdGguUEkpO1xuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgcGxhbmUuZGVzdHJveSgpO1xuICAgICAgICAvLyBDYXJnbyBkcm9wIHJpcHBsZSArIGFnZW5jeSB0YWdcbiAgICAgICAgY29uc3QgcmlwcGxlID0gdGhpcy5hZGRcbiAgICAgICAgICAuY2lyY2xlKGVuZFgsIGVuZFksIDEyLCAweDAwOWVkYiwgMC4yNSlcbiAgICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMywgMHg4Y2YwYzIsIDEpXG4gICAgICAgICAgLnNldERlcHRoKDI3KTtcbiAgICAgICAgY29uc3QgZHJvcExhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChlbmRYLCBlbmRZIC0gMTYsIGAke3BheWxvYWQuYWdlbmN5fSBBSUQgREVMSVZFUkVEYCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ub1VJLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnI0M3RjlFMycsXG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE1LDM1LDY2LDAuOSknLFxuICAgICAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgyOSk7XG5cbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiByaXBwbGUsXG4gICAgICAgICAgc2NhbGU6IDMuMixcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICBkdXJhdGlvbjogNjUwLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHJpcHBsZS5kZXN0cm95KCksXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IFtkcm9wTGFiZWwsIHBhdGhHZnhdLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIHk6ICctPTE4JyxcbiAgICAgICAgICBkdXJhdGlvbjogMTEwMCxcbiAgICAgICAgICBkZWxheTogMzUwLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICAgIGRyb3BMYWJlbC5kZXN0cm95KCk7XG4gICAgICAgICAgICBwYXRoR2Z4LmRlc3Ryb3koKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlWb3RlQW5pbWF0aW9uKHJlc3VsdDogVm90ZVJlc3VsdFBheWxvYWQpOiB2b2lkIHtcbiAgICBpZiAocmVzdWx0Lm91dGNvbWUgPT09ICd0YWJsZWQnKSByZXR1cm47XG5cbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSkuc2V0QWxwaGEoMSkuc2V0U2NhbGUoMS40NSk7XG4gICAgaWYgKHJlc3VsdC5vdXRjb21lID09PSAndmV0b2VkJykge1xuICAgICAgdGhpcy5zdGFtcFRleHRcbiAgICAgICAgLnNldFRleHQoYFZFVE9FRCBcdTAwQjcgJHtyZXN1bHQudmV0b01lbWJlcj8uc2hvcnRDb2RlID8/ICdQNSd9YClcbiAgICAgICAgLnNldENvbG9yKCcjRkZEMkNGJylcbiAgICAgICAgLnNldFN0cm9rZSgnIzZCMTMwRScsIDYpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjYwLCAwLjAxMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhbXBUZXh0XG4gICAgICAgIC5zZXRUZXh0KCdBQ0NPUkQgUkFUSUZJRUQnKVxuICAgICAgICAuc2V0Q29sb3IoJyNDN0Y5RTMnKVxuICAgICAgICAuc2V0U3Ryb2tlKCcjMTM0RTM2JywgNik7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5mbGFzaCgyMjAsIDIyMCwgMjQ4LCAyNTUsIGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLmdhdmVsU3ByaXRlLnNldEFuZ2xlKC0zMik7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxTcHJpdGUsXG4gICAgICBhbmdsZTogMTQsXG4gICAgICBkdXJhdGlvbjogMTQwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZUluJyxcbiAgICAgIHlveW86IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wQ29udGFpbmVyLFxuICAgICAgc2NhbGU6IDEuMCxcbiAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcENvbnRhaW5lcixcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICAgIGRlbGF5OiA5NTAsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBY2NvcmRJZCwgQWNjb3JkU3RhdGUsIENvbXBsaWFuY2VUaWVyLCBQZXJtYW5lbnRNZW1iZXIsIFJlZ2lvbmFsQmxvYyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFYX1RVUk5TID0gMTQ7XG5leHBvcnQgY29uc3QgQkFTRV9EQ19QRVJfVFVSTiA9IDQ7XG5leHBvcnQgY29uc3QgR0FfQ09OU0VOU1VTX1RBUkdFVCA9IDY1O1xuZXhwb3J0IGNvbnN0IFA1X1ZFVE9fVEhSRVNIT0xEID0gNDU7XG5leHBvcnQgY29uc3QgTUFYX0FJUkxJRlRTX1BFUl9UVVJOID0gMjtcblxuZXhwb3J0IGludGVyZmFjZSBUaWVyQ29uZmlnIHtcbiAgaWQ6IENvbXBsaWFuY2VUaWVyO1xuICBuYW1lOiBzdHJpbmc7XG4gIHA1RGVsdGE6IG51bWJlcjtcbiAgZ2FCb251czogbnVtYmVyO1xuICB0cnVzdEJvbnVzOiBudW1iZXI7XG4gIG9wdE91dFJpc2s6IGJvb2xlYW47XG4gIHN1bW1hcnk6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFRJRVJfQ09ORklHUzogUmVjb3JkPENvbXBsaWFuY2VUaWVyLCBUaWVyQ29uZmlnPiA9IHtcbiAgdm9sdW50YXJ5OiB7XG4gICAgaWQ6ICd2b2x1bnRhcnknLFxuICAgIG5hbWU6ICdWb2x1bnRhcnkgUGxlZGdlJyxcbiAgICBwNURlbHRhOiAxMCxcbiAgICBnYUJvbnVzOiA2LFxuICAgIHRydXN0Qm9udXM6IDMsXG4gICAgb3B0T3V0UmlzazogZmFsc2UsXG4gICAgc3VtbWFyeTogJysxMCBQNSB8ICs2IEdBIHwgTG93IE9wdC1PdXQnLFxuICB9LFxuICBzdWJzaWRpemVkOiB7XG4gICAgaWQ6ICdzdWJzaWRpemVkJyxcbiAgICBuYW1lOiAnU3Vic2lkaXplZCBBdWRpdCcsXG4gICAgcDVEZWx0YTogNCxcbiAgICBnYUJvbnVzOiAxNCxcbiAgICB0cnVzdEJvbnVzOiA3LFxuICAgIG9wdE91dFJpc2s6IGZhbHNlLFxuICAgIHN1bW1hcnk6ICcrNCBQNSB8ICsxNCBHQSB8IEJhbGFuY2VkJyxcbiAgfSxcbiAgYmluZGluZzoge1xuICAgIGlkOiAnYmluZGluZycsXG4gICAgbmFtZTogJ0JpbmRpbmcgU2FuY3Rpb25zJyxcbiAgICBwNURlbHRhOiAtMTIsXG4gICAgZ2FCb251czogMjIsXG4gICAgdHJ1c3RCb251czogMTIsXG4gICAgb3B0T3V0UmlzazogdHJ1ZSxcbiAgICBzdW1tYXJ5OiAnLTEyIFA1IHwgKzIyIEdBIHwgT3B0LU91dCBSaXNrJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsQWNjb3JkcygpOiBSZWNvcmQ8QWNjb3JkSWQsIEFjY29yZFN0YXRlPiB7XG4gIHJldHVybiB7XG4gICAgaGVhbHRoOiB7XG4gICAgICBpZDogJ2hlYWx0aCcsXG4gICAgICBuYW1lOiAnUHVibGljIEhlYWx0aCBBY2NvcmQnLFxuICAgICAgc2hvcnROYW1lOiAnSGVhbHRoJyxcbiAgICAgIHRpZXI6ICdzdWJzaWRpemVkJyxcbiAgICAgIHNvdmVyZWlnblNhZmVndWFyZDogdHJ1ZSxcbiAgICAgIHJhdGlmaWVkOiBmYWxzZSxcbiAgICAgIHZldG9Db3VudDogMCxcbiAgICAgIGNsYXVzZURyYWZ0ZWRUaGlzVHVybjogZmFsc2UsXG4gICAgfSxcbiAgICBtYXJpdGltZToge1xuICAgICAgaWQ6ICdtYXJpdGltZScsXG4gICAgICBuYW1lOiAnTWFyaXRpbWUgTGF3IEFjY29yZCcsXG4gICAgICBzaG9ydE5hbWU6ICdNYXJpdGltZScsXG4gICAgICB0aWVyOiAndm9sdW50YXJ5JyxcbiAgICAgIHNvdmVyZWlnblNhZmVndWFyZDogdHJ1ZSxcbiAgICAgIHJhdGlmaWVkOiBmYWxzZSxcbiAgICAgIHZldG9Db3VudDogMCxcbiAgICAgIGNsYXVzZURyYWZ0ZWRUaGlzVHVybjogZmFsc2UsXG4gICAgfSxcbiAgICBjbGltYXRlOiB7XG4gICAgICBpZDogJ2NsaW1hdGUnLFxuICAgICAgbmFtZTogJ0NsaW1hdGUgQWNjb3JkJyxcbiAgICAgIHNob3J0TmFtZTogJ0NsaW1hdGUnLFxuICAgICAgdGllcjogJ2JpbmRpbmcnLFxuICAgICAgc292ZXJlaWduU2FmZWd1YXJkOiBmYWxzZSxcbiAgICAgIHJhdGlmaWVkOiBmYWxzZSxcbiAgICAgIHZldG9Db3VudDogMCxcbiAgICAgIGNsYXVzZURyYWZ0ZWRUaGlzVHVybjogZmFsc2UsXG4gICAgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxQNSgpOiBQZXJtYW5lbnRNZW1iZXJbXSB7XG4gIHJldHVybiBbXG4gICAge1xuICAgICAgaWQ6ICdwNV9hdGxhbnRpYycsXG4gICAgICBuYW1lOiAnQXRsYW50aWMgVW5pb24nLFxuICAgICAgc2hvcnRDb2RlOiAnQVRMJyxcbiAgICAgIHNlYXRJbmRleDogMCxcbiAgICAgIGFwcHJvdmFsOiA1OCxcbiAgICAgIHNvdmVyZWlnbnR5U2Vuc2l0aXZpdHk6ICdtZWRpdW0nLFxuICAgICAgb3B0ZWRPdXQ6IGZhbHNlLFxuICAgICAgYWxsaWVkQmxvY0lkOiAnYmxvY19hbWVyaWNhcycsXG4gICAgICBmYXZvcmVkQWNjb3JkOiAnaGVhbHRoJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAncDVfZXVyb3BlJyxcbiAgICAgIG5hbWU6ICdDb250aW5lbnRhbCBFdXJvcGUnLFxuICAgICAgc2hvcnRDb2RlOiAnRVVSJyxcbiAgICAgIHNlYXRJbmRleDogMSxcbiAgICAgIGFwcHJvdmFsOiA2NCxcbiAgICAgIHNvdmVyZWlnbnR5U2Vuc2l0aXZpdHk6ICdsb3cnLFxuICAgICAgb3B0ZWRPdXQ6IGZhbHNlLFxuICAgICAgYWxsaWVkQmxvY0lkOiAnYmxvY19hbHBpbmUnLFxuICAgICAgZmF2b3JlZEFjY29yZDogJ2NsaW1hdGUnLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdwNV9ldXJhc2lhJyxcbiAgICAgIG5hbWU6ICdFdXJhc2lhbiBGZWRlcmF0aW9uJyxcbiAgICAgIHNob3J0Q29kZTogJ0VBRicsXG4gICAgICBzZWF0SW5kZXg6IDIsXG4gICAgICBhcHByb3ZhbDogNDAsIC8vIFN0YXJ0cyBpbiBWZXRvIFJpc2shXG4gICAgICBzb3ZlcmVpZ250eVNlbnNpdGl2aXR5OiAnaGlnaCcsXG4gICAgICBvcHRlZE91dDogZmFsc2UsXG4gICAgICBhbGxpZWRCbG9jSWQ6ICdibG9jX3NvdXRoJyxcbiAgICAgIGZhdm9yZWRBY2NvcmQ6ICdtYXJpdGltZScsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3A1X3BhY2lmaWMnLFxuICAgICAgbmFtZTogJ1BhY2lmaWMgUmVwdWJsaWMnLFxuICAgICAgc2hvcnRDb2RlOiAnUEFDJyxcbiAgICAgIHNlYXRJbmRleDogMyxcbiAgICAgIGFwcHJvdmFsOiA0MywgLy8gU3RhcnRzIGluIFZldG8gUmlzayFcbiAgICAgIHNvdmVyZWlnbnR5U2Vuc2l0aXZpdHk6ICdoaWdoJyxcbiAgICAgIG9wdGVkT3V0OiBmYWxzZSxcbiAgICAgIGFsbGllZEJsb2NJZDogJ2Jsb2NfbWFyaXRpbWUnLFxuICAgICAgZmF2b3JlZEFjY29yZDogJ21hcml0aW1lJyxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAncDVfY29tbW9ud2VhbHRoJyxcbiAgICAgIG5hbWU6ICdDb21tb253ZWFsdGggU2VhdCcsXG4gICAgICBzaG9ydENvZGU6ICdDV0wnLFxuICAgICAgc2VhdEluZGV4OiA0LFxuICAgICAgYXBwcm92YWw6IDYwLFxuICAgICAgc292ZXJlaWdudHlTZW5zaXRpdml0eTogJ21lZGl1bScsXG4gICAgICBvcHRlZE91dDogZmFsc2UsXG4gICAgICBhbGxpZWRCbG9jSWQ6ICdibG9jX3NvdXRoJyxcbiAgICAgIGZhdm9yZWRBY2NvcmQ6ICdoZWFsdGgnLFxuICAgIH0sXG4gIF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsQmxvY3MoKTogUmVnaW9uYWxCbG9jW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnYmxvY19hbWVyaWNhcycsXG4gICAgICBuYW1lOiAnQW1lcmljYXMgJiBQYWNpZmljJyxcbiAgICAgIHNob3J0TmFtZTogJ0FtZXJpY2FzJyxcbiAgICAgIHN1cHBvcnQ6IDU0LFxuICAgICAgb3B0ZWRPdXQ6IGZhbHNlLFxuICAgICAgY3Jpc2lzU2V2ZXJpdHk6IDAsXG4gICAgICBzZWF0U2lkZTogJ2xlZnQnLFxuICAgICAgc2VhdFNsb3Q6IDAsXG4gICAgICBtYXBPZmZzZXRYOiAtMC40NSxcbiAgICAgIG1hcE9mZnNldFk6IDAuMDgsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2Jsb2NfYWxwaW5lJyxcbiAgICAgIG5hbWU6ICdBbHBpbmUgJiBOb3JkaWMnLFxuICAgICAgc2hvcnROYW1lOiAnQWxwaW5lJyxcbiAgICAgIHN1cHBvcnQ6IDYyLFxuICAgICAgb3B0ZWRPdXQ6IGZhbHNlLFxuICAgICAgY3Jpc2lzU2V2ZXJpdHk6IDAsXG4gICAgICBzZWF0U2lkZTogJ2xlZnQnLFxuICAgICAgc2VhdFNsb3Q6IDEsXG4gICAgICBtYXBPZmZzZXRYOiAwLjAzLFxuICAgICAgbWFwT2Zmc2V0WTogLTAuMzQsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2Jsb2Nfc291dGgnLFxuICAgICAgbmFtZTogJ0dsb2JhbCBTb3V0aCcsXG4gICAgICBzaG9ydE5hbWU6ICdHLiBTb3V0aCcsXG4gICAgICBzdXBwb3J0OiA0OCxcbiAgICAgIG9wdGVkT3V0OiBmYWxzZSxcbiAgICAgIGNyaXNpc1NldmVyaXR5OiAxLFxuICAgICAgc2VhdFNpZGU6ICdyaWdodCcsXG4gICAgICBzZWF0U2xvdDogMCxcbiAgICAgIG1hcE9mZnNldFg6IDAuMDksXG4gICAgICBtYXBPZmZzZXRZOiAwLjIyLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdibG9jX21hcml0aW1lJyxcbiAgICAgIG5hbWU6ICdNYXJpdGltZSBDb2FsaXRpb24nLFxuICAgICAgc2hvcnROYW1lOiAnTWFyaXRpbWUnLFxuICAgICAgc3VwcG9ydDogNTIsXG4gICAgICBvcHRlZE91dDogZmFsc2UsXG4gICAgICBjcmlzaXNTZXZlcml0eTogMCxcbiAgICAgIHNlYXRTaWRlOiAncmlnaHQnLFxuICAgICAgc2VhdFNsb3Q6IDEsXG4gICAgICBtYXBPZmZzZXRYOiAwLjUwLFxuICAgICAgbWFwT2Zmc2V0WTogMC4xNCxcbiAgICB9LFxuICBdO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBCQVNFX0RDX1BFUl9UVVJOLFxuICBHQV9DT05TRU5TVVNfVEFSR0VULFxuICBNQVhfQUlSTElGVFNfUEVSX1RVUk4sXG4gIE1BWF9UVVJOUyxcbiAgUDVfVkVUT19USFJFU0hPTEQsXG4gIFRJRVJfQ09ORklHUyxcbiAgY3JlYXRlSW5pdGlhbEFjY29yZHMsXG4gIGNyZWF0ZUluaXRpYWxCbG9jcyxcbiAgY3JlYXRlSW5pdGlhbFA1LFxufSBmcm9tICcuL2dhbWVEYXRhJztcbmltcG9ydCB7XG4gIEFjY29yZElkLFxuICBBY2NvcmRTdGF0ZSxcbiAgQWN0aXZlQ3Jpc2lzLFxuICBBaXJsaWZ0RXZlbnRQYXlsb2FkLFxuICBDb21wbGlhbmNlVGllcixcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBlcm1hbmVudE1lbWJlcixcbiAgUmVnaW9uYWxCbG9jLFxuICBUYXJnZXRNb2RlLFxuICBWb3RlUmVzdWx0UGF5bG9hZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbG86IG51bWJlciwgaGk6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIE1hdGgucm91bmQodikpKTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzdGF0ZUNoYW5nZWQ6IChzbmFwc2hvdDogR2FtZVN0YXRlU25hcHNob3QpID0+IHZvaWQ7XG4gIHRvYXN0OiAobWVzc2FnZTogc3RyaW5nKSA9PiB2b2lkO1xuICBhaXJsaWZ0OiAocGF5bG9hZDogQWlybGlmdEV2ZW50UGF5bG9hZCkgPT4gdm9pZDtcbiAgdm90ZVJlc3VsdDogKHBheWxvYWQ6IFZvdGVSZXN1bHRQYXlsb2FkKSA9PiB2b2lkO1xuICBjcmlzaXNUcmlnZ2VyZWQ6IChjcmlzaXM6IEFjdGl2ZUNyaXNpcykgPT4gdm9pZDtcbiAgYmxvY1B1bHNlOiAoYmxvY0lkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9wdE91dFRyaWdnZXJlZDogKG5hbWVzOiBzdHJpbmdbXSkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIERpcGxvbWFjeVNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSB0dXJuID0gMTtcbiAgcHJpdmF0ZSBkaXBsb21hdGljQ2FwaXRhbCA9IEJBU0VfRENfUEVSX1RVUk47XG4gIHByaXZhdGUgZ2xvYmFsVHJ1c3QgPSA3MDtcbiAgcHJpdmF0ZSBhY3RpdmVBY2NvcmRJZDogQWNjb3JkSWQgPSAnaGVhbHRoJztcbiAgcHJpdmF0ZSB0YXJnZXRNb2RlOiBUYXJnZXRNb2RlID0gJ25vbmUnO1xuICBwcml2YXRlIHNlbGVjdGVkQmxvY0lkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhaXJsaWZ0c1RoaXNUdXJuID0gMDtcbiAgcHJpdmF0ZSBhY2NvcmRzOiBSZWNvcmQ8QWNjb3JkSWQsIEFjY29yZFN0YXRlPiA9IGNyZWF0ZUluaXRpYWxBY2NvcmRzKCk7XG4gIHByaXZhdGUgcDVNZW1iZXJzOiBQZXJtYW5lbnRNZW1iZXJbXSA9IGNyZWF0ZUluaXRpYWxQNSgpO1xuICBwcml2YXRlIGJsb2NzOiBSZWdpb25hbEJsb2NbXSA9IGNyZWF0ZUluaXRpYWxCbG9jcygpO1xuICBwcml2YXRlIGFjdGl2ZUNyaXNpczogQWN0aXZlQ3Jpc2lzIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd29uID0gZmFsc2U7XG4gIHByaXZhdGUgZW5kUmVhc29uID0gJyc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHBhbmRlbWljVHJpZ2dlcmVkQ291bnQgPSAwO1xuICBwcml2YXRlIGxlYWtUcmlnZ2VyZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZFNlY29uZHMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBnYUNvbnNlbnN1cyA9IHRoaXMuY29tcHV0ZUdhQ29uc2Vuc3VzKCk7XG4gICAgY29uc3QgdmV0b1Jpc2tDb3VudCA9IHRoaXMucDVNZW1iZXJzLmZpbHRlcigobSkgPT4gbS5hcHByb3ZhbCA8IFA1X1ZFVE9fVEhSRVNIT0xEKS5sZW5ndGg7XG4gICAgY29uc3QgcmF0aWZpZWRDb3VudCA9IE9iamVjdC52YWx1ZXModGhpcy5hY2NvcmRzKS5maWx0ZXIoKGEpID0+IGEucmF0aWZpZWQpLmxlbmd0aDtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5nbG9iYWxUcnVzdCxcbiAgICAgIHR1cm46IHRoaXMudHVybixcbiAgICAgIG1heFR1cm5zOiBNQVhfVFVSTlMsXG4gICAgICBkaXBsb21hdGljQ2FwaXRhbDogdGhpcy5kaXBsb21hdGljQ2FwaXRhbCxcbiAgICAgIG1heENhcGl0YWw6IEJBU0VfRENfUEVSX1RVUk4gKyAyLFxuICAgICAgZ2xvYmFsVHJ1c3Q6IHRoaXMuZ2xvYmFsVHJ1c3QsXG4gICAgICBnYUNvbnNlbnN1cyxcbiAgICAgIGFjdGl2ZUFjY29yZElkOiB0aGlzLmFjdGl2ZUFjY29yZElkLFxuICAgICAgdGFyZ2V0TW9kZTogdGhpcy50YXJnZXRNb2RlLFxuICAgICAgc2VsZWN0ZWRCbG9jSWQ6IHRoaXMuc2VsZWN0ZWRCbG9jSWQsXG4gICAgICBhaXJsaWZ0c1RoaXNUdXJuOiB0aGlzLmFpcmxpZnRzVGhpc1R1cm4sXG4gICAgICBhY2NvcmRzOiB7XG4gICAgICAgIGhlYWx0aDogeyAuLi50aGlzLmFjY29yZHMuaGVhbHRoIH0sXG4gICAgICAgIG1hcml0aW1lOiB7IC4uLnRoaXMuYWNjb3Jkcy5tYXJpdGltZSB9LFxuICAgICAgICBjbGltYXRlOiB7IC4uLnRoaXMuYWNjb3Jkcy5jbGltYXRlIH0sXG4gICAgICB9LFxuICAgICAgcDVNZW1iZXJzOiB0aGlzLnA1TWVtYmVycy5tYXAoKG0pID0+ICh7IC4uLm0gfSkpLFxuICAgICAgYmxvY3M6IHRoaXMuYmxvY3MubWFwKChiKSA9PiAoeyAuLi5iIH0pKSxcbiAgICAgIGFjdGl2ZUNyaXNpczogdGhpcy5hY3RpdmVDcmlzaXMgPyB7IC4uLnRoaXMuYWN0aXZlQ3Jpc2lzIH0gOiBudWxsLFxuICAgICAgdmV0b1Jpc2tDb3VudCxcbiAgICAgIHJhdGlmaWVkQ291bnQsXG4gICAgICB3b246IHRoaXMud29uLFxuICAgICAgZW5kUmVhc29uOiB0aGlzLmVuZFJlYXNvbixcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiAwLjUsXG4gICAgICAgIHk6IDAuODIsXG4gICAgICAgIHJvbGU6ICdEaXBsb21hdGljIEVudm95JyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldEludGVybmFsKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsICdTZXNzaW9uIDEgY29udmVuZWQuIERyYWZ0IGNsYXVzZXMsIGJ1aWxkIGJsb2NzLCBhbmQgYXZvaWQgUDUgdmV0b2VzLicpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydFNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldEludGVybmFsKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsICdOZXcgVU4gU2VjdXJpdHkgJiBIdW1hbml0YXJpYW4gQ291bmNpbCBzZXNzaW9uIGNvbnZlbmVkLicpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0SW50ZXJuYWwodGFyZ2V0U2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSB0YXJnZXRTY3JlZW47XG4gICAgdGhpcy50dXJuID0gMTtcbiAgICB0aGlzLmRpcGxvbWF0aWNDYXBpdGFsID0gQkFTRV9EQ19QRVJfVFVSTjtcbiAgICB0aGlzLmdsb2JhbFRydXN0ID0gNzA7XG4gICAgdGhpcy5hY3RpdmVBY2NvcmRJZCA9ICdoZWFsdGgnO1xuICAgIHRoaXMudGFyZ2V0TW9kZSA9ICdub25lJztcbiAgICB0aGlzLnNlbGVjdGVkQmxvY0lkID0gbnVsbDtcbiAgICB0aGlzLmFpcmxpZnRzVGhpc1R1cm4gPSAwO1xuICAgIHRoaXMuYWNjb3JkcyA9IGNyZWF0ZUluaXRpYWxBY2NvcmRzKCk7XG4gICAgdGhpcy5wNU1lbWJlcnMgPSBjcmVhdGVJbml0aWFsUDUoKTtcbiAgICB0aGlzLmJsb2NzID0gY3JlYXRlSW5pdGlhbEJsb2NzKCk7XG4gICAgdGhpcy5hY3RpdmVDcmlzaXMgPSBudWxsO1xuICAgIHRoaXMud29uID0gZmFsc2U7XG4gICAgdGhpcy5lbmRSZWFzb24gPSAnJztcbiAgICB0aGlzLnBhbmRlbWljVHJpZ2dlcmVkQ291bnQgPSAwO1xuICAgIHRoaXMubGVha1RyaWdnZXJlZENvdW50ID0gMDtcbiAgICB0aGlzLmVsYXBzZWRTZWNvbmRzID0gMDtcbiAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZFNlY29uZHMgKz0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0QWNjb3JkKGlkOiBBY2NvcmRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVBY2NvcmRJZCA9IGlkO1xuICAgIHRoaXMudGFyZ2V0TW9kZSA9ICdub25lJztcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFRhcmdldE1vZGUobW9kZTogVGFyZ2V0TW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy50YXJnZXRNb2RlID0gdGhpcy50YXJnZXRNb2RlID09PSBtb2RlID8gJ25vbmUnIDogbW9kZTtcbiAgICBpZiAodGhpcy50YXJnZXRNb2RlID09PSAnbG9iYnknKSB7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ1NlbGVjdCBhIFJlZ2lvbmFsIFZvdGluZyBCbG9jIG9uIHRoZSBjaGFtYmVyIHdpbmdzIG9yIHdvcmxkIG1hcCB0byBsb2JieSAoMSBEQykuJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnRhcmdldE1vZGUgPT09ICdhaXJsaWZ0Jykge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdTZWxlY3QgYSByZWdpb24gb24gdGhlIFVOLWJsdWUgd29ybGQgbWFwIHRvIGRpc3BhdGNoIGEgV0hPL1VOSUNFRiBhaXJsaWZ0ICgxIERDKS4nKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBkcmFmdFRpZXIodGllcjogQ29tcGxpYW5jZVRpZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGFjY29yZCA9IHRoaXMuYWNjb3Jkc1t0aGlzLmFjdGl2ZUFjY29yZElkXTtcbiAgICBpZiAoYWNjb3JkLnJhdGlmaWVkKSB7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgYCR7YWNjb3JkLm5hbWV9IGlzIGFscmVhZHkgcmF0aWZpZWQhYCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGlmIChhY2NvcmQudGllciA9PT0gdGllcikge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy5kaXBsb21hdGljQ2FwaXRhbCA8IDEpIHtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCAnTm90IGVub3VnaCBEaXBsb21hdGljIENhcGl0YWwgKERDKS4gQWR2YW5jZSB0byBOZXh0IFNlc3Npb24gdG8gcmVmcmVzaC4nKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIC09IDE7XG4gICAgY29uc3Qgb2xkQ2ZnID0gVElFUl9DT05GSUdTW2FjY29yZC50aWVyXTtcbiAgICBjb25zdCBuZXdDZmcgPSBUSUVSX0NPTkZJR1NbdGllcl07XG4gICAgYWNjb3JkLnRpZXIgPSB0aWVyO1xuICAgIGFjY29yZC5jbGF1c2VEcmFmdGVkVGhpc1R1cm4gPSB0cnVlO1xuXG4gICAgY29uc3QgcDVTaGlmdCA9IE1hdGgucm91bmQoKG5ld0NmZy5wNURlbHRhIC0gb2xkQ2ZnLnA1RGVsdGEpICogMC41NSk7XG4gICAgY29uc3Qgb3B0ZWRPdXROYW1lczogc3RyaW5nW10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgcDUgb2YgdGhpcy5wNU1lbWJlcnMpIHtcbiAgICAgIGxldCBkZWx0YSA9IHA1U2hpZnQ7XG4gICAgICBpZiAodGllciA9PT0gJ2JpbmRpbmcnICYmIHA1LnNvdmVyZWlnbnR5U2Vuc2l0aXZpdHkgPT09ICdoaWdoJyAmJiAhYWNjb3JkLnNvdmVyZWlnblNhZmVndWFyZCkge1xuICAgICAgICBkZWx0YSAtPSA4O1xuICAgICAgICBwNS5vcHRlZE91dCA9IHRydWU7XG4gICAgICAgIG9wdGVkT3V0TmFtZXMucHVzaChwNS5uYW1lKTtcbiAgICAgIH0gZWxzZSBpZiAodGllciAhPT0gJ2JpbmRpbmcnICYmIGFjY29yZC5zb3ZlcmVpZ25TYWZlZ3VhcmQpIHtcbiAgICAgICAgcDUub3B0ZWRPdXQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHA1LmFwcHJvdmFsID0gY2xhbXAocDUuYXBwcm92YWwgKyBkZWx0YSwgNSwgMTAwKTtcbiAgICB9XG5cbiAgICBpZiAob3B0ZWRPdXROYW1lcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmVtaXQoJ29wdE91dFRyaWdnZXJlZCcsIG9wdGVkT3V0TmFtZXMpO1xuICAgICAgdGhpcy5lbWl0KFxuICAgICAgICAndG9hc3QnLFxuICAgICAgICBgRHJhZnRlZCAke25ld0NmZy5uYW1lfS4gV2FybmluZzogJHtvcHRlZE91dE5hbWVzLmpvaW4oJywgJyl9IG9wdGVkIG91dCBvdmVyIHNvdmVyZWlnbnR5IWBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCBgRHJhZnRlZCAke25ld0NmZy5uYW1lfSBmb3IgJHthY2NvcmQubmFtZX0uYCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlU292ZXJlaWduU2FmZWd1YXJkKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgYWNjb3JkID0gdGhpcy5hY2NvcmRzW3RoaXMuYWN0aXZlQWNjb3JkSWRdO1xuICAgIGlmIChhY2NvcmQucmF0aWZpZWQpIHtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCBgJHthY2NvcmQubmFtZX0gaXMgYWxyZWFkeSByYXRpZmllZC5gKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZGlwbG9tYXRpY0NhcGl0YWwgPCAxKSB7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ05lZWQgMSBEQyB0byBhbWVuZCBTb3ZlcmVpZ24gVmVyaWZpY2F0aW9uIFNhZmVndWFyZHMuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5kaXBsb21hdGljQ2FwaXRhbCAtPSAxO1xuICAgIGFjY29yZC5zb3ZlcmVpZ25TYWZlZ3VhcmQgPSAhYWNjb3JkLnNvdmVyZWlnblNhZmVndWFyZDtcblxuICAgIGlmIChhY2NvcmQuc292ZXJlaWduU2FmZWd1YXJkKSB7XG4gICAgICBmb3IgKGNvbnN0IHA1IG9mIHRoaXMucDVNZW1iZXJzKSB7XG4gICAgICAgIHA1Lm9wdGVkT3V0ID0gZmFsc2U7XG4gICAgICAgIGNvbnN0IGJvb3N0ID0gcDUuc292ZXJlaWdudHlTZW5zaXRpdml0eSA9PT0gJ2hpZ2gnID8gMTEgOiA2O1xuICAgICAgICBwNS5hcHByb3ZhbCA9IGNsYW1wKHA1LmFwcHJvdmFsICsgYm9vc3QsIDUsIDEwMCk7XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ibG9jcykge1xuICAgICAgICBiLm9wdGVkT3V0ID0gZmFsc2U7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ1NvdmVyZWlnbiBWZXJpZmljYXRpb24gU2FmZWd1YXJkIEVOQUJMRUQgXHUyMDE0IG9wdC1vdXRzIGNsZWFyZWQgJiBQNSByZWFzc3VyZWQuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG9wdGVkT3V0TmFtZXM6IHN0cmluZ1tdID0gW107XG4gICAgICBmb3IgKGNvbnN0IHA1IG9mIHRoaXMucDVNZW1iZXJzKSB7XG4gICAgICAgIGlmIChwNS5zb3ZlcmVpZ250eVNlbnNpdGl2aXR5ID09PSAnaGlnaCcpIHtcbiAgICAgICAgICBwNS5hcHByb3ZhbCA9IGNsYW1wKHA1LmFwcHJvdmFsIC0gOSwgNSwgMTAwKTtcbiAgICAgICAgICBwNS5vcHRlZE91dCA9IHRydWU7XG4gICAgICAgICAgb3B0ZWRPdXROYW1lcy5wdXNoKHA1Lm5hbWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAob3B0ZWRPdXROYW1lcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuZW1pdCgnb3B0T3V0VHJpZ2dlcmVkJywgb3B0ZWRPdXROYW1lcyk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ1NvdmVyZWlnbiBTYWZlZ3VhcmQgUkVNT1ZFRCBcdTIwMTQgKzYlIEdBIGVudGh1c2lhc20sIGJ1dCBzb3ZlcmVpZ24gcG93ZXJzIG9wdGVkIG91dCEnKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBsb2JieUJsb2MoYmxvY0lkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIDwgMSkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdOb3QgZW5vdWdoIERDIHRvIGxvYmJ5LiBFbmQgc2Vzc2lvbiB0byByZWZyZXNoIDQgREMuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGNvbnN0IGJsb2MgPSB0aGlzLmJsb2NzLmZpbmQoKGIpID0+IGIuaWQgPT09IGJsb2NJZCk7XG4gICAgaWYgKCFibG9jKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIC09IDE7XG4gICAgdGhpcy5zZWxlY3RlZEJsb2NJZCA9IGJsb2NJZDtcbiAgICB0aGlzLnRhcmdldE1vZGUgPSAnbm9uZSc7XG5cbiAgICBibG9jLnN1cHBvcnQgPSBjbGFtcChibG9jLnN1cHBvcnQgKyAxNiwgMTAsIDEwMCk7XG4gICAgYmxvYy5vcHRlZE91dCA9IGZhbHNlO1xuXG4gICAgLy8gTG9iYnlpbmcgYSByZWdpb25hbCBibG9jIGFsc28gcHJlc3N1cmVzIGFsbGllZCBQNSBtZW1iZXJzXG4gICAgZm9yIChjb25zdCBwNSBvZiB0aGlzLnA1TWVtYmVycykge1xuICAgICAgaWYgKHA1LmFsbGllZEJsb2NJZCA9PT0gYmxvY0lkKSB7XG4gICAgICAgIHA1LmFwcHJvdmFsID0gY2xhbXAocDUuYXBwcm92YWwgKyA3LCA1LCAxMDApO1xuICAgICAgICBpZiAocDUuYXBwcm92YWwgPj0gUDVfVkVUT19USFJFU0hPTEQpIHtcbiAgICAgICAgICBwNS5vcHRlZE91dCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgKyAyLCAwLCAxMDApO1xuICAgIHRoaXMuZW1pdCgnYmxvY1B1bHNlJywgYmxvY0lkKTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0JywgYExvYmJpZWQgJHtibG9jLm5hbWV9ICgrMTYlIHN1cHBvcnQpIGFuZCBwcmVzc3VyZWQgYWxsaWVkIFBlcm1hbmVudCBNZW1iZXJzLmApO1xuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGRpc3BhdGNoQWlybGlmdChibG9jSWQ/OiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIDwgMSkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdOb3QgZW5vdWdoIERDIHRvIGRpc3BhdGNoIGEgV0hPL1VOSUNFRiBhaXJsaWZ0LicpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy5haXJsaWZ0c1RoaXNUdXJuID49IE1BWF9BSVJMSUZUU19QRVJfVFVSTikge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdNYXhpbXVtIDIgaHVtYW5pdGFyaWFuIGFpcmxpZnRzIHBlciBzZXNzaW9uIHJlYWNoZWQuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gUGljayB0YXJnZXQgYmxvYzogZXhwbGljaXQsIG9yIGhpZ2hlc3QgY3Jpc2lzU2V2ZXJpdHkgLyBsb3dlc3Qgc3VwcG9ydFxuICAgIGxldCB0YXJnZXQgPSBibG9jSWQgPyB0aGlzLmJsb2NzLmZpbmQoKGIpID0+IGIuaWQgPT09IGJsb2NJZCkgOiB1bmRlZmluZWQ7XG4gICAgaWYgKCF0YXJnZXQpIHtcbiAgICAgIHRhcmdldCA9IFsuLi50aGlzLmJsb2NzXS5zb3J0KChhLCBiKSA9PiB7XG4gICAgICAgIGlmIChiLmNyaXNpc1NldmVyaXR5ICE9PSBhLmNyaXNpc1NldmVyaXR5KSByZXR1cm4gYi5jcmlzaXNTZXZlcml0eSAtIGEuY3Jpc2lzU2V2ZXJpdHk7XG4gICAgICAgIHJldHVybiBhLnN1cHBvcnQgLSBiLnN1cHBvcnQ7XG4gICAgICB9KVswXTtcbiAgICB9XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuZGlwbG9tYXRpY0NhcGl0YWwgLT0gMTtcbiAgICB0aGlzLmFpcmxpZnRzVGhpc1R1cm4gKz0gMTtcbiAgICB0aGlzLnRhcmdldE1vZGUgPSAnbm9uZSc7XG4gICAgdGhpcy5zZWxlY3RlZEJsb2NJZCA9IHRhcmdldC5pZDtcblxuICAgIHRhcmdldC5zdXBwb3J0ID0gY2xhbXAodGFyZ2V0LnN1cHBvcnQgKyAxNCwgMTAsIDEwMCk7XG4gICAgdGFyZ2V0Lm9wdGVkT3V0ID0gZmFsc2U7XG4gICAgY29uc3QgaGFkQ3Jpc2lzID0gdGFyZ2V0LmNyaXNpc1NldmVyaXR5ID4gMDtcbiAgICBpZiAodGFyZ2V0LmNyaXNpc1NldmVyaXR5ID4gMCkge1xuICAgICAgdGFyZ2V0LmNyaXNpc1NldmVyaXR5ID0gTWF0aC5tYXgoMCwgdGFyZ2V0LmNyaXNpc1NldmVyaXR5IC0gMSk7XG4gICAgfVxuXG4gICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgKyAoaGFkQ3Jpc2lzID8gMTAgOiA4KSwgMCwgMTAwKTtcbiAgICBmb3IgKGNvbnN0IHA1IG9mIHRoaXMucDVNZW1iZXJzKSB7XG4gICAgICBwNS5hcHByb3ZhbCA9IGNsYW1wKHA1LmFwcHJvdmFsICsgNCwgNSwgMTAwKTtcbiAgICB9XG5cbiAgICBjb25zdCBhZ2VuY3k6ICdXSE8nIHwgJ1VOSUNFRicgPSB0aGlzLmFjdGl2ZUNyaXNpcz8udHlwZSA9PT0gJ3BhbmRlbWljJyA/ICdXSE8nIDogJ1VOSUNFRic7XG4gICAgdGhpcy5lbWl0KCdhaXJsaWZ0Jywge1xuICAgICAgYmxvY0lkOiB0YXJnZXQuaWQsXG4gICAgICBmcm9tWDogMCxcbiAgICAgIGZyb21ZOiAwLjcyLFxuICAgICAgdG9PZmZzZXRYOiB0YXJnZXQubWFwT2Zmc2V0WCxcbiAgICAgIHRvT2Zmc2V0WTogdGFyZ2V0Lm1hcE9mZnNldFksXG4gICAgICBhZ2VuY3ksXG4gICAgfSk7XG5cbiAgICAvLyBDaGVjayBpZiBwYW5kZW1pYyBjcmlzaXMgd2FzIHJlc29sdmVkIGJ5IGFpcmxpZnQgdG8gY3Jpc2lzIHJlZ2lvblxuICAgIGlmIChcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzICYmXG4gICAgICAhdGhpcy5hY3RpdmVDcmlzaXMucmVzb2x2ZWQgJiZcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzLnR5cGUgPT09ICdwYW5kZW1pYycgJiZcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzLnRhcmdldEJsb2NJZCA9PT0gdGFyZ2V0LmlkICYmXG4gICAgICB0YXJnZXQuY3Jpc2lzU2V2ZXJpdHkgPT09IDBcbiAgICApIHtcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzLnJlc29sdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzID0gbnVsbDtcbiAgICAgIHRoaXMuZGlwbG9tYXRpY0NhcGl0YWwgPSBNYXRoLm1pbihCQVNFX0RDX1BFUl9UVVJOICsgMiwgdGhpcy5kaXBsb21hdGljQ2FwaXRhbCArIDEpO1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIGAke2FnZW5jeX0gQWlybGlmdCBjb250YWluZWQgdGhlIHBhbmRlbWljIGluICR7dGFyZ2V0Lm5hbWV9ISAoKzEgQm9udXMgREMpYCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ3RvYXN0JyxcbiAgICAgICAgYCR7YWdlbmN5fSBSZWxpZWYgQWlybGlmdCByZWFjaGVkICR7dGFyZ2V0Lm5hbWV9ICgrMTQlIGJsb2MsICske2hhZENyaXNpcyA/IDEwIDogOH0lIFRydXN0KS5gXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGNhbGxDb3VuY2lsVm90ZSgpOiBWb3RlUmVzdWx0UGF5bG9hZCB8IG51bGwge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBhY2NvcmQgPSB0aGlzLmFjY29yZHNbdGhpcy5hY3RpdmVBY2NvcmRJZF07XG4gICAgaWYgKGFjY29yZC5yYXRpZmllZCkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIGAke2FjY29yZC5uYW1lfSBpcyBhbHJlYWR5IHJhdGlmaWVkIWApO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIDwgMSkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdOZWVkIDEgREMgdG8gY2FsbCBhIFNlY3VyaXR5IENvdW5jaWwgJiBHZW5lcmFsIEFzc2VtYmx5IHZvdGUuJyk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIC09IDE7XG4gICAgdGhpcy50YXJnZXRNb2RlID0gJ25vbmUnO1xuXG4gICAgY29uc3QgZ2FDb25zZW5zdXMgPSB0aGlzLmNvbXB1dGVHYUNvbnNlbnN1cygpO1xuXG4gICAgLy8gQ2hlY2sgZm9yIFA1IHZldG86IDwgNDUlIHZldG9lcyB1bmxlc3Mgc3VwZXJtYWpvcml0eSBHQSBjb25zZW5zdXMgPj0gODAlIHByZXNzdXJlcyBhIGJvcmRlcmxpbmUgMzgtNDQlIG1lbWJlciB0byBhYnN0YWluXG4gICAgY29uc3QgdmV0b2luZ01lbWJlcnMgPSB0aGlzLnA1TWVtYmVyc1xuICAgICAgLmZpbHRlcigobSkgPT4ge1xuICAgICAgICBpZiAobS5hcHByb3ZhbCA+PSBQNV9WRVRPX1RIUkVTSE9MRCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICBpZiAoZ2FDb25zZW5zdXMgPj0gODAgJiYgbS5hcHByb3ZhbCA+PSAzOCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH0pXG4gICAgICAuc29ydCgoYSwgYikgPT4gYS5hcHByb3ZhbCAtIGIuYXBwcm92YWwpO1xuXG4gICAgaWYgKHZldG9pbmdNZW1iZXJzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHZldG9NZW1iZXIgPSB2ZXRvaW5nTWVtYmVyc1swXTtcbiAgICAgIGFjY29yZC52ZXRvQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuZ2xvYmFsVHJ1c3QgPSBjbGFtcCh0aGlzLmdsb2JhbFRydXN0IC0gOCwgMCwgMTAwKTtcbiAgICAgIGNvbnN0IHJlc3VsdDogVm90ZVJlc3VsdFBheWxvYWQgPSB7XG4gICAgICAgIGFjY29yZElkOiBhY2NvcmQuaWQsXG4gICAgICAgIG91dGNvbWU6ICd2ZXRvZWQnLFxuICAgICAgICB2ZXRvTWVtYmVyOiB7IC4uLnZldG9NZW1iZXIgfSxcbiAgICAgICAgZ2FDb25zZW5zdXMsXG4gICAgICB9O1xuICAgICAgdGhpcy5lbWl0KCd2b3RlUmVzdWx0JywgcmVzdWx0KTtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ3RvYXN0JyxcbiAgICAgICAgYFZFVE9FRCBieSAke3ZldG9NZW1iZXIubmFtZX0gKCR7dmV0b01lbWJlci5hcHByb3ZhbH0lIGFwcHJvdmFsKSEgUmFpc2UgUDUgYXBwcm92YWwgdG8gNDUlKyBvciBlbmFibGUgU292ZXJlaWduIFNhZmVndWFyZHMuYFxuICAgICAgKTtcbiAgICAgIHRoaXMuY2hlY2tFbmRDb25kaXRpb25zKCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG5cbiAgICBpZiAoZ2FDb25zZW5zdXMgPCBHQV9DT05TRU5TVVNfVEFSR0VUKSB7XG4gICAgICBjb25zdCByZXN1bHQ6IFZvdGVSZXN1bHRQYXlsb2FkID0ge1xuICAgICAgICBhY2NvcmRJZDogYWNjb3JkLmlkLFxuICAgICAgICBvdXRjb21lOiAndGFibGVkJyxcbiAgICAgICAgZ2FDb25zZW5zdXMsXG4gICAgICB9O1xuICAgICAgdGhpcy5lbWl0KCd2b3RlUmVzdWx0JywgcmVzdWx0KTtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ3RvYXN0JyxcbiAgICAgICAgYE1vdGlvbiB0YWJsZWQ6IEdBIENvbnNlbnN1cyBpcyAke2dhQ29uc2Vuc3VzfSUgKG5lZWQgJHtHQV9DT05TRU5TVVNfVEFSR0VUfSUpLiBMb2JieSBibG9jcyBvciB1cGdyYWRlIGNvbXBsaWFuY2UgdGllci5gXG4gICAgICApO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgLy8gUkFUSUZJRUQhXG4gICAgYWNjb3JkLnJhdGlmaWVkID0gdHJ1ZTtcbiAgICBjb25zdCB0aWVyQ2ZnID0gVElFUl9DT05GSUdTW2FjY29yZC50aWVyXTtcbiAgICB0aGlzLmdsb2JhbFRydXN0ID0gY2xhbXAodGhpcy5nbG9iYWxUcnVzdCArIDEwICsgdGllckNmZy50cnVzdEJvbnVzLCAwLCAxMDApO1xuICAgIGZvciAoY29uc3QgcDUgb2YgdGhpcy5wNU1lbWJlcnMpIHtcbiAgICAgIHA1LmFwcHJvdmFsID0gY2xhbXAocDUuYXBwcm92YWwgKyA2LCA1LCAxMDApO1xuICAgICAgcDUub3B0ZWRPdXQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiBwYW5kZW1pYyBjcmlzaXMgd2FzIGFjdGl2ZSBhbmQgSGVhbHRoIEFjY29yZCByYXRpZmllZCwgcmVzb2x2ZSBwYW5kZW1pYyFcbiAgICBpZiAoYWNjb3JkLmlkID09PSAnaGVhbHRoJyAmJiB0aGlzLmFjdGl2ZUNyaXNpcz8udHlwZSA9PT0gJ3BhbmRlbWljJykge1xuICAgICAgdGhpcy5hY3RpdmVDcmlzaXMucmVzb2x2ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hY3RpdmVDcmlzaXMgPSBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc3VsdDogVm90ZVJlc3VsdFBheWxvYWQgPSB7XG4gICAgICBhY2NvcmRJZDogYWNjb3JkLmlkLFxuICAgICAgb3V0Y29tZTogJ3JhdGlmaWVkJyxcbiAgICAgIGdhQ29uc2Vuc3VzLFxuICAgIH07XG4gICAgdGhpcy5lbWl0KCd2b3RlUmVzdWx0JywgcmVzdWx0KTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0JywgYCR7YWNjb3JkLm5hbWV9IFJBVElGSUVEIHdpdGggJHtnYUNvbnNlbnN1c30lIEdlbmVyYWwgQXNzZW1ibHkgY29uc2Vuc3VzIWApO1xuXG4gICAgLy8gQXV0by1zZWxlY3QgbmV4dCB1bnJhdGlmaWVkIGFjY29yZCBmb3Igc21vb3RoIGZsb3dcbiAgICBjb25zdCBuZXh0QWNjb3JkID0gKFsnaGVhbHRoJywgJ21hcml0aW1lJywgJ2NsaW1hdGUnXSBhcyBBY2NvcmRJZFtdKS5maW5kKFxuICAgICAgKGlkKSA9PiAhdGhpcy5hY2NvcmRzW2lkXS5yYXRpZmllZFxuICAgICk7XG4gICAgaWYgKG5leHRBY2NvcmQpIHtcbiAgICAgIHRoaXMuYWN0aXZlQWNjb3JkSWQgPSBuZXh0QWNjb3JkO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2tFbmRDb25kaXRpb25zKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgcmV0dXJuIHJlc3VsdDtcbiAgfVxuXG4gIHB1YmxpYyByZXNvbHZlQ3Jpc2lzQWN0aW9uKGFjdGlvbklkOiAnYXVkaXQnIHwgJ2JhY2tjaGFubmVsJyB8ICdlbWVyZ2VuY3lfcHJvdG9jb2wnKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuYWN0aXZlQ3Jpc2lzKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY29zdCA9IGFjdGlvbklkID09PSAnZW1lcmdlbmN5X3Byb3RvY29sJyA/IDIgOiAxO1xuICAgIGlmICh0aGlzLmRpcGxvbWF0aWNDYXBpdGFsIDwgY29zdCkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIGBOZWVkICR7Y29zdH0gREMgZm9yIHRoaXMgY3Jpc2lzIHJlc3BvbnNlLmApO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuZGlwbG9tYXRpY0NhcGl0YWwgLT0gY29zdDtcblxuICAgIGlmICh0aGlzLmFjdGl2ZUNyaXNpcy50eXBlID09PSAncGFuZGVtaWMnICYmIGFjdGlvbklkID09PSAnZW1lcmdlbmN5X3Byb3RvY29sJykge1xuICAgICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgKyAxMCwgMCwgMTAwKTtcbiAgICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJsb2NzKSB7XG4gICAgICAgIGIuY3Jpc2lzU2V2ZXJpdHkgPSAwO1xuICAgICAgICBiLnN1cHBvcnQgPSBjbGFtcChiLnN1cHBvcnQgKyA2LCAxMCwgMTAwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzID0gbnVsbDtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCAnRW1lcmdlbmN5IFdITyBIZWFsdGggUHJvdG9jb2wgZW5hY3RlZCEgUGFuZGVtaWMgY29udGFpbmVkICgrMTAlIFRydXN0KS4nKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlQ3Jpc2lzLnR5cGUgPT09ICdsZWFrJyAmJiBhY3Rpb25JZCA9PT0gJ2F1ZGl0Jykge1xuICAgICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgKyAxMiwgMCwgMTAwKTtcbiAgICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJsb2NzKSB7XG4gICAgICAgIGIuc3VwcG9ydCA9IGNsYW1wKGIuc3VwcG9ydCArIDYsIDEwLCAxMDApO1xuICAgICAgfVxuICAgICAgY29uc3QgcDUgPSB0aGlzLnA1TWVtYmVycy5maW5kKChtKSA9PiBtLmlkID09PSB0aGlzLmFjdGl2ZUNyaXNpcz8uaW1wbGljYXRlZFA1SWQpO1xuICAgICAgaWYgKHA1KSBwNS5hcHByb3ZhbCA9IGNsYW1wKHA1LmFwcHJvdmFsIC0gOCwgNSwgMTAwKTtcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzID0gbnVsbDtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCAnSW5kZXBlbmRlbnQgVmVyaWZpY2F0aW9uIEF1ZGl0IGxhdW5jaGVkOiBHbG9iYWwgVHJ1c3QgcmVzdG9yZWQgKCsxMiUpLicpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVDcmlzaXMudHlwZSA9PT0gJ2xlYWsnICYmIGFjdGlvbklkID09PSAnYmFja2NoYW5uZWwnKSB7XG4gICAgICB0aGlzLmdsb2JhbFRydXN0ID0gY2xhbXAodGhpcy5nbG9iYWxUcnVzdCArIDUsIDAsIDEwMCk7XG4gICAgICBjb25zdCBwNSA9IHRoaXMucDVNZW1iZXJzLmZpbmQoKG0pID0+IG0uaWQgPT09IHRoaXMuYWN0aXZlQ3Jpc2lzPy5pbXBsaWNhdGVkUDVJZCk7XG4gICAgICBpZiAocDUpIHA1LmFwcHJvdmFsID0gY2xhbXAocDUuYXBwcm92YWwgKyA4LCA1LCAxMDApO1xuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmxvY3MpIHtcbiAgICAgICAgYi5zdXBwb3J0ID0gY2xhbXAoYi5zdXBwb3J0IC0gNCwgMTAsIDEwMCk7XG4gICAgICB9XG4gICAgICB0aGlzLmFjdGl2ZUNyaXNpcyA9IG51bGw7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ1F1aWV0IEJhY2tjaGFubmVsIHNldHRsZWQgdGhlIGxlYWs6IFA1IHN0YWJpbGl6ZWQgKCs4JSksIG1vZGVzdCBUcnVzdCByZWNvdmVyeS4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBlbmRUdXJuKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICB0aGlzLnR1cm4gKz0gMTtcbiAgICB0aGlzLmRpcGxvbWF0aWNDYXBpdGFsID0gQkFTRV9EQ19QRVJfVFVSTjtcbiAgICB0aGlzLmFpcmxpZnRzVGhpc1R1cm4gPSAwO1xuICAgIHRoaXMudGFyZ2V0TW9kZSA9ICdub25lJztcblxuICAgIGZvciAoY29uc3QgYWNjIG9mIE9iamVjdC52YWx1ZXModGhpcy5hY2NvcmRzKSkge1xuICAgICAgYWNjLmNsYXVzZURyYWZ0ZWRUaGlzVHVybiA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIDEuIFNvdmVyZWlnbiBWZXJpZmljYXRpb24gU2FmZWd1YXJkIGNoZWNrIG9uIGFjdGl2ZSBhY2NvcmRcbiAgICBjb25zdCBhY3RpdmVBY2NvcmQgPSB0aGlzLmFjY29yZHNbdGhpcy5hY3RpdmVBY2NvcmRJZF07XG4gICAgaWYgKCFhY3RpdmVBY2NvcmQucmF0aWZpZWQgJiYgIWFjdGl2ZUFjY29yZC5zb3ZlcmVpZ25TYWZlZ3VhcmQpIHtcbiAgICAgIGNvbnN0IG9wdGVkT3V0OiBzdHJpbmdbXSA9IFtdO1xuICAgICAgZm9yIChjb25zdCBwNSBvZiB0aGlzLnA1TWVtYmVycykge1xuICAgICAgICBpZiAocDUuc292ZXJlaWdudHlTZW5zaXRpdml0eSA9PT0gJ2hpZ2gnKSB7XG4gICAgICAgICAgcDUuYXBwcm92YWwgPSBjbGFtcChwNS5hcHByb3ZhbCAtIDUsIDUsIDEwMCk7XG4gICAgICAgICAgcDUub3B0ZWRPdXQgPSB0cnVlO1xuICAgICAgICAgIG9wdGVkT3V0LnB1c2gocDUubmFtZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChvcHRlZE91dC5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuZW1pdCgnb3B0T3V0VHJpZ2dlcmVkJywgb3B0ZWRPdXQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIFRpY2sgYWN0aXZlIGNyaXNpcyBkZWFkbGluZVxuICAgIGlmICh0aGlzLmFjdGl2ZUNyaXNpcyAmJiAhdGhpcy5hY3RpdmVDcmlzaXMucmVzb2x2ZWQpIHtcbiAgICAgIHRoaXMuYWN0aXZlQ3Jpc2lzLnR1cm5zUmVtYWluaW5nIC09IDE7XG4gICAgICBpZiAodGhpcy5hY3RpdmVDcmlzaXMudHVybnNSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICBjb25zdCBwZW5hbHR5ID0gdGhpcy5hY3RpdmVDcmlzaXMudHlwZSA9PT0gJ3BhbmRlbWljJyA/IDIwIDogMTI7XG4gICAgICAgIHRoaXMuZ2xvYmFsVHJ1c3QgPSBjbGFtcCh0aGlzLmdsb2JhbFRydXN0IC0gcGVuYWx0eSwgMCwgMTAwKTtcbiAgICAgICAgdGhpcy5lbWl0KFxuICAgICAgICAgICd0b2FzdCcsXG4gICAgICAgICAgYCR7dGhpcy5hY3RpdmVDcmlzaXMudGl0bGV9IGRlYWRsaW5lIG1pc3NlZCEgR2xvYmFsIFRydXN0IGZlbGwgYnkgLSR7cGVuYWx0eX0lLmBcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5hY3RpdmVDcmlzaXMgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIFN1YnRsZSBkaXBsb21hdGljIGRyaWZ0XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmxvY3MpIHtcbiAgICAgIGlmIChiLmNyaXNpc1NldmVyaXR5ID4gMCkge1xuICAgICAgICBiLnN1cHBvcnQgPSBjbGFtcChiLnN1cHBvcnQgLSA0LCAxMCwgMTAwKTtcbiAgICAgICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgLSAyLCAwLCAxMDApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFRyaWdnZXIgZHluYW1pYyBjcmlzaXMgZXZlbnRzIG9uIGtleSB0dXJuc1xuICAgIGlmICghdGhpcy5hY3RpdmVDcmlzaXMgJiYgdGhpcy50dXJuIDw9IE1BWF9UVVJOUykge1xuICAgICAgaWYgKCh0aGlzLnR1cm4gPT09IDMgfHwgdGhpcy50dXJuID09PSA4KSAmJiAhdGhpcy5hY2NvcmRzLmhlYWx0aC5yYXRpZmllZCAmJiB0aGlzLnBhbmRlbWljVHJpZ2dlcmVkQ291bnQgPCAyKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclBhbmRlbWljQ3Jpc2lzKCk7XG4gICAgICB9IGVsc2UgaWYgKCh0aGlzLnR1cm4gPT09IDUgfHwgdGhpcy50dXJuID09PSAxMCkgJiYgdGhpcy5sZWFrVHJpZ2dlcmVkQ291bnQgPCAyKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcldoaXN0bGVibG93ZXJMZWFrKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5jaGVja0VuZENvbmRpdGlvbnMoKTtcbiAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclBhbmRlbWljQ3Jpc2lzKCk6IHZvaWQge1xuICAgIHRoaXMucGFuZGVtaWNUcmlnZ2VyZWRDb3VudCArPSAxO1xuICAgIGNvbnN0IHRhcmdldEJsb2MgPSB0aGlzLmJsb2NzW3RoaXMucGFuZGVtaWNUcmlnZ2VyZWRDb3VudCA9PT0gMSA/IDIgOiAzXTsgLy8gR2xvYmFsIFNvdXRoIG9yIE1hcml0aW1lXG4gICAgdGFyZ2V0QmxvYy5jcmlzaXNTZXZlcml0eSA9IDE7XG4gICAgdGFyZ2V0QmxvYy5zdXBwb3J0ID0gY2xhbXAodGFyZ2V0QmxvYy5zdXBwb3J0IC0gOCwgMTAsIDEwMCk7XG4gICAgdGhpcy5nbG9iYWxUcnVzdCA9IGNsYW1wKHRoaXMuZ2xvYmFsVHJ1c3QgLSA2LCAwLCAxMDApO1xuXG4gICAgY29uc3QgY3Jpc2lzOiBBY3RpdmVDcmlzaXMgPSB7XG4gICAgICBpZDogYHBhbmRlbWljXyR7dGhpcy50dXJufWAsXG4gICAgICB0eXBlOiAncGFuZGVtaWMnLFxuICAgICAgdGl0bGU6ICdTVURERU4gR0xPQkFMIFBBTkRFTUlDIEFMRVJUJyxcbiAgICAgIGRlc2NyaXB0aW9uOiBgT3V0YnJlYWsgaW4gJHt0YXJnZXRCbG9jLm5hbWV9ISBEaXNwYXRjaCBhIFdITyBBaXJsaWZ0IHRvICR7dGFyZ2V0QmxvYy5zaG9ydE5hbWV9LCBlbmFjdCBFbWVyZ2VuY3kgUHJvdG9jb2wgKDIgREMpLCBvciByYXRpZnkgUHVibGljIEhlYWx0aCB3aXRoaW4gMiBzZXNzaW9ucy5gLFxuICAgICAgdHVybnNSZW1haW5pbmc6IDIsXG4gICAgICB0YXJnZXRCbG9jSWQ6IHRhcmdldEJsb2MuaWQsXG4gICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmFjdGl2ZUNyaXNpcyA9IGNyaXNpcztcbiAgICB0aGlzLmVtaXQoJ2NyaXNpc1RyaWdnZXJlZCcsIGNyaXNpcyk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJXaGlzdGxlYmxvd2VyTGVhaygpOiB2b2lkIHtcbiAgICB0aGlzLmxlYWtUcmlnZ2VyZWRDb3VudCArPSAxO1xuICAgIGNvbnN0IGltcGxpY2F0ZWQgPSB0aGlzLnA1TWVtYmVyc1t0aGlzLmxlYWtUcmlnZ2VyZWRDb3VudCA9PT0gMSA/IDIgOiAzXTsgLy8gRXVyYXNpYW4gb3IgUGFjaWZpY1xuICAgIHRoaXMuZ2xvYmFsVHJ1c3QgPSBjbGFtcCh0aGlzLmdsb2JhbFRydXN0IC0gMTIsIDAsIDEwMCk7XG5cbiAgICBjb25zdCBjcmlzaXM6IEFjdGl2ZUNyaXNpcyA9IHtcbiAgICAgIGlkOiBgbGVha18ke3RoaXMudHVybn1gLFxuICAgICAgdHlwZTogJ2xlYWsnLFxuICAgICAgdGl0bGU6ICdXSElTVExFQkxPV0VSIFZFUklGSUNBVElPTiBMRUFLJyxcbiAgICAgIGRlc2NyaXB0aW9uOiBgTGVha2VkIGNhYmxlcyByZXZlYWwgJHtpbXBsaWNhdGVkLm5hbWV9IGJ5cGFzc2VkIHZvbHVudGFyeSB2ZXJpZmljYXRpb24gcGFjdHMgKC0xMiUgVHJ1c3QpLiBDaG9vc2UgYW4gSW5kZXBlbmRlbnQgQXVkaXQgb3IgUXVpZXQgQmFja2NoYW5uZWwgd2l0aGluIDIgc2Vzc2lvbnMuYCxcbiAgICAgIHR1cm5zUmVtYWluaW5nOiAyLFxuICAgICAgaW1wbGljYXRlZFA1SWQ6IGltcGxpY2F0ZWQuaWQsXG4gICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmFjdGl2ZUNyaXNpcyA9IGNyaXNpcztcbiAgICB0aGlzLmVtaXQoJ2NyaXNpc1RyaWdnZXJlZCcsIGNyaXNpcyk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVHYUNvbnNlbnN1cygpOiBudW1iZXIge1xuICAgIGNvbnN0IGFjY29yZCA9IHRoaXMuYWNjb3Jkc1t0aGlzLmFjdGl2ZUFjY29yZElkXTtcbiAgICBjb25zdCBhdmdCbG9jID1cbiAgICAgIHRoaXMuYmxvY3MucmVkdWNlKChzdW0sIGIpID0+IHN1bSArIGIuc3VwcG9ydCwgMCkgLyBNYXRoLm1heCgxLCB0aGlzLmJsb2NzLmxlbmd0aCk7XG4gICAgY29uc3QgdGllckJvbnVzID0gVElFUl9DT05GSUdTW2FjY29yZC50aWVyXS5nYUJvbnVzO1xuICAgIGNvbnN0IHNhZmVndWFyZE1vZCA9IGFjY29yZC5zb3ZlcmVpZ25TYWZlZ3VhcmQgPyAtMyA6IDU7XG4gICAgY29uc3Qgb3B0T3V0UGVuYWx0eSA9XG4gICAgICB0aGlzLnA1TWVtYmVycy5maWx0ZXIoKG0pID0+IG0ub3B0ZWRPdXQpLmxlbmd0aCAqIDkgK1xuICAgICAgdGhpcy5ibG9jcy5maWx0ZXIoKGIpID0+IGIub3B0ZWRPdXQpLmxlbmd0aCAqIDEwO1xuXG4gICAgcmV0dXJuIGNsYW1wKGF2Z0Jsb2MgKyB0aWVyQm9udXMgKiAwLjY1ICsgc2FmZWd1YXJkTW9kIC0gb3B0T3V0UGVuYWx0eSwgMCwgMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tFbmRDb25kaXRpb25zKCk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGlmaWVkQ291bnQgPSBPYmplY3QudmFsdWVzKHRoaXMuYWNjb3JkcykuZmlsdGVyKChhKSA9PiBhLnJhdGlmaWVkKS5sZW5ndGg7XG4gICAgaWYgKHJhdGlmaWVkQ291bnQgPT09IDMpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMud29uID0gdHJ1ZTtcbiAgICAgIHRoaXMuZW5kUmVhc29uID0gYEFsbCB0aHJlZSBnbG9iYWwgYWNjb3JkcyByYXRpZmllZCBpbiAke3RoaXMudHVybn0gc2Vzc2lvbnMgd2l0aCAke3RoaXMuZ2xvYmFsVHJ1c3R9JSBHbG9iYWwgVHJ1c3QuYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5nbG9iYWxUcnVzdCA8PSAwKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLndvbiA9IGZhbHNlO1xuICAgICAgdGhpcy5lbmRSZWFzb24gPSAnR2xvYmFsIFRydXN0IGNvbGxhcHNlZCB0byAwJS4gTXVsdGlsYXRlcmFsIG5lZ290aWF0aW9ucyBoYXZlIGJyb2tlbiBkb3duLic7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudHVybiA+IE1BWF9UVVJOUykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy53b24gPSBmYWxzZTtcbiAgICAgIHRoaXMuZW5kUmVhc29uID0gYFNlc3Npb24gJHtNQVhfVFVSTlN9IGNvbmNsdWRlZCB3aXRoICR7cmF0aWZpZWRDb3VudH0gb2YgMyBhY2NvcmRzIHJhdGlmaWVkLmA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVTY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCByYXRpZmllZENvdW50ID0gT2JqZWN0LnZhbHVlcyh0aGlzLmFjY29yZHMpLmZpbHRlcigoYSkgPT4gYS5yYXRpZmllZCkubGVuZ3RoO1xuICAgIGNvbnN0IGF2Z1A1ID0gdGhpcy5wNU1lbWJlcnMucmVkdWNlKChzLCBtKSA9PiBzICsgbS5hcHByb3ZhbCwgMCkgLyB0aGlzLnA1TWVtYmVycy5sZW5ndGg7XG4gICAgY29uc3QgdHVybnNCb251cyA9IHRoaXMud29uID8gKE1BWF9UVVJOUyAtIHRoaXMudHVybiArIDEpICogNTAgOiAwO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLnJvdW5kKHJhdGlmaWVkQ291bnQgKiAzNTAgKyB0aGlzLmdsb2JhbFRydXN0ICogNCArIGF2Z1A1ICogMiArIHR1cm5zQm9udXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgY291bmNpbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEaXBsb21hY3lTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEFjY29yZElkLCBDb21wbGlhbmNlVGllciwgR2FtZVN0YXRlU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIENvdW5jaWxVSSB7XG4gIHByaXZhdGUgc2ltOiBEaXBsb21hY3lTaW11bGF0aW9uO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgaHVkVHJ1c3RWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRydXN0LXZhbCcpITtcbiAgcHJpdmF0ZSBodWRUcnVzdEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdHJ1c3QtYmFyJykhO1xuICBwcml2YXRlIGh1ZEdhVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1nYS12YWwnKSE7XG4gIHByaXZhdGUgaHVkR2FCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWdhLWJhcicpITtcbiAgcHJpdmF0ZSBodWRUdXJuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10dXJuJykhO1xuICBwcml2YXRlIGh1ZERjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kYycpITtcbiAgcHJpdmF0ZSBodWRWZXRvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC12ZXRvJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNyaXNpc0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjcmlzaXMtYmFubmVyJykhO1xuICBwcml2YXRlIGNyaXNpc1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NyaXNpcy10aXRsZScpITtcbiAgcHJpdmF0ZSBjcmlzaXNEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NyaXNpcy1kZXNjJykhO1xuICBwcml2YXRlIGNyaXNpc0FjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3Jpc2lzLWFjdGlvbnMnKSE7XG4gIHByaXZhdGUgc3RhdHVzVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXRvYXN0JykhO1xuXG4gIHByaXZhdGUgY29uc29sZUFjY29yZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnNvbGUtYWNjb3JkLXRpdGxlJykhO1xuICBwcml2YXRlIGNvbnNvbGVBY2NvcmRTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uc29sZS1hY2NvcmQtc3RhdHVzJykhO1xuICBwcml2YXRlIGJ0blNhZmVndWFyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2FmZWd1YXJkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2FmZWd1YXJkSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzYWZlZ3VhcmQtaGludCcpITtcbiAgcHJpdmF0ZSB0YXJnZXRIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1oaW50JykhO1xuXG4gIHByaXZhdGUgYnRuTG9iYnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvYmJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQWlybGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWlybGlmdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blZvdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZvdGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FbmRUdXJuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmQtdHVybicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdhbWVvdmVyTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItbW9kYWwnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJFbWJsZW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItZW1ibGVtJykhO1xuICBwcml2YXRlIGdhbWVvdmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLWRlc2MnKSE7XG4gIHByaXZhdGUgc3RhdFJhdGlmaWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcmF0aWZpZWQnKSE7XG4gIHByaXZhdGUgc3RhdFRydXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtdHJ1c3QnKSE7XG4gIHByaXZhdGUgc3RhdFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc2NvcmUnKSE7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogRGlwbG9tYWN5U2ltdWxhdGlvbikge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kU2ltRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXIodGhpcy5zaW0uZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250cm9scygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY291bmNpbEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb3VuY2lsQXVkaW8ucGxheVNmeCgnZ2F2ZWxfcmF0aWZ5Jyk7XG4gICAgICB0aGlzLnNpbS5zdGFydFNlc3Npb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvdW5jaWxBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICB0aGlzLnNpbS5yZXN0YXJ0U2Vzc2lvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBjb3VuY2lsQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcjYWNjb3JkLXBpbGxzIC5hY2NvcmQtcGlsbCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LmFjY29yZCBhcyBBY2NvcmRJZDtcbiAgICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2ltLnNlbGVjdEFjY29yZChpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcjY2xhdXNlLWdyaWQgLmNsYXVzZS1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHRpZXIgPSBidG4uZGF0YXNldC50aWVyIGFzIENvbXBsaWFuY2VUaWVyO1xuICAgICAgICBpZiAodGhpcy5zaW0uZHJhZnRUaWVyKHRpZXIpKSB7XG4gICAgICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TYWZlZ3VhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zaW0udG9nZ2xlU292ZXJlaWduU2FmZWd1YXJkKCkpIHtcbiAgICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxvYmJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICB0aGlzLnNpbS5zZXRUYXJnZXRNb2RlKCdsb2JieScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5BaXJsaWZ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltLmdldFNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC50YXJnZXRNb2RlID09PSAnYWlybGlmdCcpIHtcbiAgICAgICAgLy8gQ2xpY2tpbmcgQWlybGlmdCBhIHNlY29uZCB0aW1lIGRpc3BhdGNoZXMgaW1tZWRpYXRlbHkgdG8gaGlnaGVzdC1wcmlvcml0eSByZWdpb25cbiAgICAgICAgdGhpcy5zaW0uZGlzcGF0Y2hBaXJsaWZ0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb3VuY2lsQXVkaW8ucGxheVNmeCgncGFwZXJfY2xpY2snKTtcbiAgICAgICAgdGhpcy5zaW0uc2V0VGFyZ2V0TW9kZSgnYWlybGlmdCcpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Wb3RlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaW0uY2FsbENvdW5jaWxWb3RlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkVuZFR1cm4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb3VuY2lsQXVkaW8ucGxheVNmeCgncGFwZXJfY2xpY2snLCAwLjkpO1xuICAgICAgdGhpcy5zaW0uZW5kVHVybigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2ltRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZUNoYW5nZWQnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICAgIHRoaXMuc2ltLm9uKCd0b2FzdCcsIChtc2cpID0+IHRoaXMuc2hvd1RvYXN0KG1zZykpO1xuICAgIHRoaXMuc2ltLm9uKCdhaXJsaWZ0JywgKCkgPT4gY291bmNpbEF1ZGlvLnBsYXlTZngoJ2FpcmxpZnRfY2hpbWUnKSk7XG4gICAgdGhpcy5zaW0ub24oJ2Jsb2NQdWxzZScsICgpID0+IGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdsb2JieV9wdWxzZScpKTtcbiAgICB0aGlzLnNpbS5vbignb3B0T3V0VHJpZ2dlcmVkJywgKCkgPT4gY291bmNpbEF1ZGlvLnBsYXlTZngoJ29wdF9vdXQnKSk7XG4gICAgdGhpcy5zaW0ub24oJ2NyaXNpc1RyaWdnZXJlZCcsICgpID0+IGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdjcmlzaXNfYWxlcnQnKSk7XG4gICAgdGhpcy5zaW0ub24oJ3ZvdGVSZXN1bHQnLCAocmVzKSA9PiB7XG4gICAgICBpZiAocmVzLm91dGNvbWUgPT09ICd2ZXRvZWQnKSB7XG4gICAgICAgIGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdnYXZlbF92ZXRvJyk7XG4gICAgICB9IGVsc2UgaWYgKHJlcy5vdXRjb21lID09PSAncmF0aWZpZWQnKSB7XG4gICAgICAgIGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdnYXZlbF9yYXRpZnknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdwYXBlcl9jbGljaycpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c1RvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuc3RhdHVzVG9hc3QuY2xhc3NMaXN0LmFkZCgnc2hvdycpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0dXNUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdzaG93Jyk7XG4gICAgfSwgNDIwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcihzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIC8vIE1vZGFscyAmIGdhbWVwbGF5IEhVRCB2aXNpYmlsaXR5XG4gICAgY29uc3QgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpO1xuICAgIHVpTGF5ZXI/LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5nYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5nYW1lb3ZlckVtYmxlbS50ZXh0Q29udGVudCA9IHNuYXAud29uID8gJ01VTFRJTEFURVJBTCBUUklVTVBIJyA6ICdTRVNTSU9OIFNVU1BFTkRFRCc7XG4gICAgICB0aGlzLmdhbWVvdmVyVGl0bGUudGV4dENvbnRlbnQgPSBzbmFwLndvblxuICAgICAgICA/ICdHbG9iYWwgQWNjb3JkcyBSYXRpZmllZCdcbiAgICAgICAgOiAnRGlwbG9tYXRpYyBJbXBhc3NlJztcbiAgICAgIHRoaXMuZ2FtZW92ZXJEZXNjLnRleHRDb250ZW50ID0gc25hcC5lbmRSZWFzb247XG4gICAgICB0aGlzLnN0YXRSYXRpZmllZC50ZXh0Q29udGVudCA9IGAke3NuYXAucmF0aWZpZWRDb3VudH0gLyAzYDtcbiAgICAgIHRoaXMuc3RhdFRydXN0LnRleHRDb250ZW50ID0gYCR7c25hcC5nbG9iYWxUcnVzdH0lYDtcbiAgICAgIHRoaXMuc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIH1cblxuICAgIC8vIFRvcCBIVUQgbWV0ZXJzXG4gICAgdGhpcy5odWRUcnVzdFZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAuZ2xvYmFsVHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAuZ2xvYmFsVHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIHNuYXAuZ2xvYmFsVHJ1c3QgPD0gMjUgPyAnI0M5M0IzNCcgOiBzbmFwLmdsb2JhbFRydXN0IDw9IDUwID8gJyNEOTgyMkInIDogJyMwMDlFREInO1xuXG4gICAgdGhpcy5odWRHYVZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAuZ2FDb25zZW5zdXN9JWA7XG4gICAgdGhpcy5odWRHYUJhci5zdHlsZS53aWR0aCA9IGAke3NuYXAuZ2FDb25zZW5zdXN9JWA7XG4gICAgdGhpcy5odWRHYUJhci5zdHlsZS5iYWNrZ3JvdW5kID0gc25hcC5nYUNvbnNlbnN1cyA+PSA2NSA/ICcjMjM4QjVGJyA6ICcjRDk4MjJCJztcblxuICAgIHRoaXMuaHVkVHVybi50ZXh0Q29udGVudCA9IGBTRVNTSU9OICR7TWF0aC5taW4oc25hcC50dXJuLCBzbmFwLm1heFR1cm5zKX0gLyAke3NuYXAubWF4VHVybnN9YDtcbiAgICB0aGlzLmh1ZERjLnRleHRDb250ZW50ID0gYERDOiAke3NuYXAuZGlwbG9tYXRpY0NhcGl0YWx9YDtcblxuICAgIHRoaXMuaHVkVmV0by50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLnZldG9SaXNrQ291bnQgPiAwID8gYFZFVE8gUklTSzogJHtzbmFwLnZldG9SaXNrQ291bnR9YCA6ICdOTyBWRVRPIFJJU0snO1xuICAgIHRoaXMuaHVkVmV0by5jbGFzc0xpc3QudG9nZ2xlKCd2ZXRvLWRhbmdlcicsIHNuYXAudmV0b1Jpc2tDb3VudCA+IDApO1xuICAgIHRoaXMuaHVkVmV0by5jbGFzc0xpc3QudG9nZ2xlKCd2ZXRvLXNhZmUnLCBzbmFwLnZldG9SaXNrQ291bnQgPT09IDApO1xuXG4gICAgLy8gQWNjb3JkIHNlbGVjdG9yIHBpbGxzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJyNhY2NvcmQtcGlsbHMgLmFjY29yZC1waWxsJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LmFjY29yZCBhcyBBY2NvcmRJZDtcbiAgICAgIGNvbnN0IGFjYyA9IHNuYXAuYWNjb3Jkc1tpZF07XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWQgPT09IHNuYXAuYWN0aXZlQWNjb3JkSWQgJiYgIWFjYy5yYXRpZmllZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgncmF0aWZpZWQnLCBhY2MucmF0aWZpZWQpO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYWNjLnJhdGlmaWVkID8gYFx1MjcxMyAke2FjYy5zaG9ydE5hbWV9YCA6IGFjYy5zaG9ydE5hbWU7XG4gICAgfSk7XG5cbiAgICAvLyBDcmlzaXMgQmFubmVyXG4gICAgaWYgKHNuYXAuYWN0aXZlQ3Jpc2lzICYmICFzbmFwLmFjdGl2ZUNyaXNpcy5yZXNvbHZlZCkge1xuICAgICAgdGhpcy5jcmlzaXNCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgdGhpcy5jcmlzaXNUaXRsZS50ZXh0Q29udGVudCA9IGAke3NuYXAuYWN0aXZlQ3Jpc2lzLnRpdGxlfSAoJHtzbmFwLmFjdGl2ZUNyaXNpcy50dXJuc1JlbWFpbmluZ30gVFVSTiR7c25hcC5hY3RpdmVDcmlzaXMudHVybnNSZW1haW5pbmcgPT09IDEgPyAnJyA6ICdTJ30gTEVGVClgO1xuICAgICAgdGhpcy5jcmlzaXNEZXNjLnRleHRDb250ZW50ID0gc25hcC5hY3RpdmVDcmlzaXMuZGVzY3JpcHRpb247XG4gICAgICB0aGlzLmNyaXNpc0FjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAgIGlmIChzbmFwLmFjdGl2ZUNyaXNpcy50eXBlID09PSAncGFuZGVtaWMnKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2NyaXNpcy1idG4nO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnRW1lcmdlbmN5IFByb3RvY29sICgyIERDKSc7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IHNuYXAuZGlwbG9tYXRpY0NhcGl0YWwgPCAyO1xuICAgICAgICBidG4ub25jbGljayA9ICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zaW0ucmVzb2x2ZUNyaXNpc0FjdGlvbignZW1lcmdlbmN5X3Byb3RvY29sJykpIHtcbiAgICAgICAgICAgIGNvdW5jaWxBdWRpby5wbGF5U2Z4KCdnYXZlbF9yYXRpZnknKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuY3Jpc2lzQWN0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgYnRuQXVkaXQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuQXVkaXQuY2xhc3NOYW1lID0gJ2NyaXNpcy1idG4nO1xuICAgICAgICBidG5BdWRpdC50ZXh0Q29udGVudCA9ICdJbmRlcGVuZGVudCBBdWRpdCAoMSBEQyknO1xuICAgICAgICBidG5BdWRpdC5kaXNhYmxlZCA9IHNuYXAuZGlwbG9tYXRpY0NhcGl0YWwgPCAxO1xuICAgICAgICBidG5BdWRpdC5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLnNpbS5yZXNvbHZlQ3Jpc2lzQWN0aW9uKCdhdWRpdCcpKSB7XG4gICAgICAgICAgICBjb3VuY2lsQXVkaW8ucGxheVNmeCgncGFwZXJfY2xpY2snKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3QgYnRuQmFjayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG5CYWNrLmNsYXNzTmFtZSA9ICdjcmlzaXMtYnRuJztcbiAgICAgICAgYnRuQmFjay50ZXh0Q29udGVudCA9ICdRdWlldCBCYWNrY2hhbm5lbCAoMSBEQyknO1xuICAgICAgICBidG5CYWNrLmRpc2FibGVkID0gc25hcC5kaXBsb21hdGljQ2FwaXRhbCA8IDE7XG4gICAgICAgIGJ0bkJhY2sub25jbGljayA9ICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zaW0ucmVzb2x2ZUNyaXNpc0FjdGlvbignYmFja2NoYW5uZWwnKSkge1xuICAgICAgICAgICAgY291bmNpbEF1ZGlvLnBsYXlTZngoJ3BhcGVyX2NsaWNrJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIHRoaXMuY3Jpc2lzQWN0aW9ucy5hcHBlbmRDaGlsZChidG5BdWRpdCk7XG4gICAgICAgIHRoaXMuY3Jpc2lzQWN0aW9ucy5hcHBlbmRDaGlsZChidG5CYWNrKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jcmlzaXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH1cblxuICAgIC8vIEJvdHRvbSBEaXBsb21hdGljIENvbnNvbGVcbiAgICBjb25zdCBhY3RpdmVBY2NvcmQgPSBzbmFwLmFjY29yZHNbc25hcC5hY3RpdmVBY2NvcmRJZF07XG4gICAgdGhpcy5jb25zb2xlQWNjb3JkVGl0bGUudGV4dENvbnRlbnQgPSBgJHthY3RpdmVBY2NvcmQubmFtZX0gXHUyMDE0IFRyZWF0eSBDbGF1c2VzYDtcbiAgICB0aGlzLmNvbnNvbGVBY2NvcmRTdGF0dXMudGV4dENvbnRlbnQgPSBhY3RpdmVBY2NvcmQucmF0aWZpZWRcbiAgICAgID8gJ1JBVElGSUVEJ1xuICAgICAgOiBgVmV0b2VzOiAke2FjdGl2ZUFjY29yZC52ZXRvQ291bnR9YDtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcjY2xhdXNlLWdyaWQgLmNsYXVzZS1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCB0aWVyID0gYnRuLmRhdGFzZXQudGllciBhcyBDb21wbGlhbmNlVGllcjtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIGFjdGl2ZUFjY29yZC50aWVyID09PSB0aWVyKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IGFjdGl2ZUFjY29yZC5yYXRpZmllZCB8fCAoc25hcC5kaXBsb21hdGljQ2FwaXRhbCA8IDEgJiYgYWN0aXZlQWNjb3JkLnRpZXIgIT09IHRpZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TYWZlZ3VhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnb24nLCBhY3RpdmVBY2NvcmQuc292ZXJlaWduU2FmZWd1YXJkKTtcbiAgICB0aGlzLmJ0blNhZmVndWFyZC5jbGFzc0xpc3QudG9nZ2xlKCdvZmYnLCAhYWN0aXZlQWNjb3JkLnNvdmVyZWlnblNhZmVndWFyZCk7XG4gICAgdGhpcy5idG5TYWZlZ3VhcmQudGV4dENvbnRlbnQgPSBhY3RpdmVBY2NvcmQuc292ZXJlaWduU2FmZWd1YXJkXG4gICAgICA/ICdTQUZFR1VBUkQ6IE9OICgxIERDKSdcbiAgICAgIDogJ1NBRkVHVUFSRDogT0ZGICgxIERDKSc7XG4gICAgdGhpcy5idG5TYWZlZ3VhcmQuZGlzYWJsZWQgPSBhY3RpdmVBY2NvcmQucmF0aWZpZWQgfHwgc25hcC5kaXBsb21hdGljQ2FwaXRhbCA8IDE7XG4gICAgdGhpcy5zYWZlZ3VhcmRIaW50LnRleHRDb250ZW50ID0gYWN0aXZlQWNjb3JkLnNvdmVyZWlnblNhZmVndWFyZFxuICAgICAgPyAnVm9sdW50YXJ5IGluc3BlY3Rpb24gYWN0aXZlIFx1MjAxNCBwcmV2ZW50cyBzb3ZlcmVpZ24gb3B0LW91dHMnXG4gICAgICA6ICdXQVJOSU5HOiBTb3ZlcmVpZ24gcG93ZXJzIHdpbGwgb3B0IG91dCB3aXRob3V0IHNhZmVndWFyZHMhJztcblxuICAgIHRoaXMuYnRuTG9iYnkuY2xhc3NMaXN0LnRvZ2dsZSgnbW9kZS1hY3RpdmUnLCBzbmFwLnRhcmdldE1vZGUgPT09ICdsb2JieScpO1xuICAgIHRoaXMuYnRuTG9iYnkuZGlzYWJsZWQgPSBzbmFwLmRpcGxvbWF0aWNDYXBpdGFsIDwgMTtcblxuICAgIHRoaXMuYnRuQWlybGlmdC5jbGFzc0xpc3QudG9nZ2xlKCdtb2RlLWFjdGl2ZScsIHNuYXAudGFyZ2V0TW9kZSA9PT0gJ2FpcmxpZnQnKTtcbiAgICB0aGlzLmJ0bkFpcmxpZnQuZGlzYWJsZWQgPSBzbmFwLmRpcGxvbWF0aWNDYXBpdGFsIDwgMSB8fCBzbmFwLmFpcmxpZnRzVGhpc1R1cm4gPj0gMjtcblxuICAgIHRoaXMuYnRuVm90ZS5kaXNhYmxlZCA9IGFjdGl2ZUFjY29yZC5yYXRpZmllZCB8fCBzbmFwLmRpcGxvbWF0aWNDYXBpdGFsIDwgMTtcblxuICAgIGlmIChzbmFwLnRhcmdldE1vZGUgPT09ICdsb2JieScpIHtcbiAgICAgIHRoaXMudGFyZ2V0SGludC50ZXh0Q29udGVudCA9ICdUQVAgQSBCTE9DIFNFQVQgT1IgTUFQIFBJTiBUTyBMT0JCWSc7XG4gICAgfSBlbHNlIGlmIChzbmFwLnRhcmdldE1vZGUgPT09ICdhaXJsaWZ0Jykge1xuICAgICAgdGhpcy50YXJnZXRIaW50LnRleHRDb250ZW50ID0gJ1RBUCBBIFJFR0lPTiBPTiBNQVAgKE9SIENMSUNLIEFJUkxJRlQgQUdBSU4pJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50YXJnZXRIaW50LnRleHRDb250ZW50ID0gJ1RhcCBhbnkgcmVnaW9uYWwgYmxvYyBvbiB0aGUgbWFwIHRvIGxvYmJ5JztcbiAgICB9XG5cbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBjb3VuY2lsQXVkaW8uaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFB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QSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUM7QUFBQSxJQUNWLENBQUM7QUFHRCxTQUFLLE1BQU0sSUFBSSxnQkFBZ0IsY0FBYyxNQUFNO0FBQUEsTUFDakQ7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLFlBQUksU0FBVSxVQUFTLFdBQVc7QUFBQSxNQUNwQztBQUFBLElBQ0YsQ0FBQztBQUdELFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUN4RCxTQUFHLGVBQWU7QUFBQSxJQUNwQixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLElBQUksWUFBWTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLFlBQUksSUFBSSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxjQUFjO0FBQUEsTUFDakM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxjQUFjO0FBQUEsTUFDbEM7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsaUJBQWlCO0FBQ2YsWUFBSSxlQUFlO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJyZXN1bHQiLCAiUGhhc2VyIl0KfQo=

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

  // ../tmp/pf-build-phaser-shim-yWkXRm/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-yWkXRm/phaser-global-shim.cjs"(exports, module) {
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
  var GameAudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "corridor_consensus_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_corridor.mp3",
          pin_click: "assets/audio/pin_click.wav",
          petition_chime: "assets/audio/petition_chime.wav",
          approval_up: "assets/audio/approval_up.wav",
          warning_cue: "assets/audio/warning_cue.wav",
          gavel_strike: "assets/audio/gavel_strike.wav",
          hearing_bell: "assets/audio/hearing_bell.wav",
          victory_fanfare: "assets/audio/victory_fanfare.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 700 });
      }
    }
    playSfx(key, volume = 0.72) {
      if (!this.loaded) return;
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
  var gameAudio = new GameAudioController();

  // src/scenes/CorridorScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data.ts
  var VISION_COSTS = {
    empty: 0,
    bikeway: 2,
    housing: 3,
    park: 2,
    compromise: 0,
    // funded via Compromise Clause public benefit
    corporate: 0
    // corporate buyout
  };
  var VISION_LABELS = {
    empty: "Unassigned Rail Bed",
    bikeway: "Protected Bikeway",
    housing: "Affordable Housing",
    park: "Storm-Retention Park",
    compromise: "Pocket Park & Local Shops",
    corporate: "Corporate Complex"
  };
  var STAKEHOLDERS = [
    {
      id: "commuters",
      groupName: "Commuters",
      repName: "Maya Chen",
      role: "West Depot Transit & Cycling Coalition",
      portraitKey: "portrait_commuters",
      portraitUrl: "assets/sprites/portrait_commuters.png",
      nx: 0.195,
      ny: 0.72,
      priorities: ["Protected Bikeway", "Continuous Corridor", "Safe Crossings"]
    },
    {
      id: "shops",
      groupName: "Small Shops",
      repName: "Hector Morales",
      role: "Main Street Independent Merchants",
      portraitKey: "portrait_shops",
      portraitUrl: "assets/sprites/portrait_shops.png",
      nx: 0.305,
      ny: 0.25,
      priorities: ["Foot Traffic", "Affordable Housing", "Local Storefronts"]
    },
    {
      id: "homeowners",
      groupName: "Flood-Zone Homeowners",
      repName: "Evelyn Brooks",
      role: "Creekside Residents Association",
      portraitKey: "portrait_homeowners",
      portraitUrl: "assets/sprites/portrait_homeowners.png",
      nx: 0.505,
      ny: 0.76,
      priorities: ["Storm-Retention Park", "Creek Drainage", "Low Runoff"]
    },
    {
      id: "youth",
      groupName: "Neighborhood Youth",
      repName: "Devon Taylor",
      role: "Oakridge Youth & School Council",
      portraitKey: "portrait_youth",
      portraitUrl: "assets/sprites/portrait_youth.png",
      nx: 0.73,
      ny: 0.23,
      priorities: ["Safe Bike Routes", "Green Play Space", "Family Housing"]
    }
  ];
  var CORRIDOR_SEGMENTS = [
    {
      id: 0,
      name: "West Depot",
      zoneNote: "Transit plaza & commuter hub",
      nx: 0.125,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 24, housing: 6, park: 4, compromise: 14, corporate: -8 },
        shops: { bikeway: 10, housing: 12, park: 2, compromise: 14, corporate: -6 },
        homeowners: { bikeway: 4, housing: -2, park: 10, compromise: 8, corporate: -8 },
        youth: { bikeway: 10, housing: 6, park: 8, compromise: 10, corporate: -8 }
      }
    },
    {
      id: 1,
      name: "Market Row",
      zoneNote: "Adjacent to local main-street shops",
      nx: 0.275,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 16, housing: 4, park: 2, compromise: 12, corporate: -6 },
        shops: { bikeway: 14, housing: 22, park: 4, compromise: 24, corporate: -18 },
        homeowners: { bikeway: 4, housing: -4, park: 10, compromise: 10, corporate: -10 },
        youth: { bikeway: 8, housing: 10, park: 6, compromise: 14, corporate: -10 }
      }
    },
    {
      id: 2,
      name: "Main Plaza",
      zoneNote: "Central junction near creek & shops",
      nx: 0.425,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 16, housing: 6, park: 6, compromise: 14, corporate: -10 },
        shops: { bikeway: 12, housing: 20, park: 6, compromise: 22, corporate: -20 },
        homeowners: { bikeway: 2, housing: -10, park: 20, compromise: 14, corporate: -22 },
        youth: { bikeway: 8, housing: 10, park: 12, compromise: 16, corporate: -14 }
      }
    },
    {
      id: 3,
      name: "Creek Basin",
      zoneNote: "Low-lying floodplain above the creek",
      nx: 0.575,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 14, housing: 2, park: 6, compromise: 10, corporate: -8 },
        shops: { bikeway: 6, housing: 10, park: 8, compromise: 12, corporate: -12 },
        homeowners: { bikeway: 2, housing: -18, park: 34, compromise: 16, corporate: -26 },
        youth: { bikeway: 8, housing: 6, park: 18, compromise: 14, corporate: -14 }
      }
    },
    {
      id: 4,
      name: "School Spur",
      zoneNote: "Direct access to track & schoolyard",
      nx: 0.725,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 16, housing: 4, park: 4, compromise: 10, corporate: -8 },
        shops: { bikeway: 8, housing: 12, park: 4, compromise: 12, corporate: -8 },
        homeowners: { bikeway: 4, housing: -4, park: 16, compromise: 10, corporate: -10 },
        youth: { bikeway: 20, housing: 12, park: 22, compromise: 18, corporate: -18 }
      }
    },
    {
      id: 5,
      name: "East Junction",
      zoneNote: "Eastern residential & greenway link",
      nx: 0.875,
      ny: 0.5,
      affinities: {
        commuters: { bikeway: 20, housing: 8, park: 4, compromise: 12, corporate: -6 },
        shops: { bikeway: 8, housing: 16, park: 4, compromise: 12, corporate: -6 },
        homeowners: { bikeway: 4, housing: -2, park: 14, compromise: 10, corporate: -8 },
        youth: { bikeway: 12, housing: 12, park: 12, compromise: 12, corporate: -8 }
      }
    }
  ];
  var PETITION_SPAWN_SLOTS = [
    { nx: 0.14, ny: 0.24, neighborhood: "West Blocks" },
    { nx: 0.44, ny: 0.2, neighborhood: "Main Street" },
    { nx: 0.56, ny: 0.25, neighborhood: "Oakridge Homes" },
    { nx: 0.86, ny: 0.22, neighborhood: "School Campus" },
    { nx: 0.11, ny: 0.8, neighborhood: "Depot Square" },
    { nx: 0.34, ny: 0.78, neighborhood: "West Creek" },
    { nx: 0.67, ny: 0.78, neighborhood: "East Creek" },
    { nx: 0.88, ny: 0.76, neighborhood: "Cedar Lane" }
  ];
  var HEARING_ACTIONS_ROUND_1 = [
    {
      id: "open_qa",
      title: "Host Open Listening Session",
      description: "Publish all map drafts publicly and record resident amendments for every zone.",
      tag: "+10 Trust \xB7 +6 All Groups",
      trustDelta: 10,
      approvalDeltas: { commuters: 6, shops: 6, homeowners: 6, youth: 6 }
    },
    {
      id: "drainage_study",
      title: "Commission Creek Drainage Study",
      description: "Share transparent flood modeling with Creekside Homeowners and add permeable curbs.",
      tag: "+8 Trust \xB7 +16 Homeowners \xB7 +6 Youth",
      trustDelta: 8,
      approvalDeltas: { homeowners: 16, youth: 6, commuters: 2 }
    },
    {
      id: "merchant_voucher",
      title: "Co-Design Main Street Crossings",
      description: "Add bike racks, loading bays, and wayfinding signs that bring commuters into local shops.",
      tag: "+8 Trust \xB7 +14 Shops \xB7 +10 Commuters",
      trustDelta: 8,
      approvalDeltas: { shops: 14, commuters: 10, youth: 4 }
    }
  ];
  var HEARING_ACTIONS_ROUND_2 = [
    {
      id: "community_benefits",
      title: "Sign Community Benefits Agreement",
      description: "Use verified resident petitions to guarantee local hiring, youth play spaces, and flood safeguards.",
      tag: "Needs 4 Petitions \xB7 +12 Trust \xB7 +10 All",
      minPetitions: 4,
      trustDelta: 12,
      approvalDeltas: { commuters: 10, shops: 10, homeowners: 10, youth: 12 }
    },
    {
      id: "green_grant",
      title: "Apply for Regional Greenway Grant",
      description: "Submit your hybrid sketch for state matching funds to finish remaining corridor segments.",
      tag: "+$3.0M Budget \xB7 +6 Trust",
      budgetDelta: 3,
      trustDelta: 6,
      approvalDeltas: { commuters: 6, homeowners: 6, youth: 6 }
    },
    {
      id: "expedite_vote",
      title: "Fast-Track Hearing (Skip Q&A)",
      description: "Save administrative overhead (+$2.0M) but residents resent rushed public comment.",
      tag: "+$2.0M \xB7 -16 Trust \xB7 -8 All",
      budgetDelta: 2,
      trustDelta: -16,
      approvalDeltas: { commuters: -8, shops: -8, homeowners: -8, youth: -8 }
    }
  ];
  function buildStakeholderQuote(id, approval, opposed, counts) {
    if (opposed) {
      switch (id) {
        case "commuters":
          return "We were left out of the draft! Our cycling coalition is mobilizing to oppose this at City Council.";
        case "shops":
          return "Main Street merchants feel ignored. Without foot traffic and local protection, we are rallying NO votes.";
        case "homeowners":
          return "Paving near the creek puts our basements underwater! Creekside residents are organizing against this plan.";
        case "youth":
          return "You forgot the schoolyard and our families. Students and parents are packing the council chamber to protest.";
      }
    }
    if (approval >= 68) {
      switch (id) {
        case "commuters":
          return "This greenway link finally gives cyclists and depot commuters a safe, connected route across town!";
        case "shops":
          return "Foot traffic from the housing and bikeway will keep our independent storefronts thriving for years.";
        case "homeowners":
          return "The storm-retention basins above the creek give our neighborhood real flood protection and beauty.";
        case "youth":
          return "Safe paths to the track, green hangouts, and housing for local families\u2014we are proud to back this!";
      }
    }
    if (approval >= 45) {
      switch (id) {
        case "commuters":
          return counts.bikeway < 2 ? "A promising start, though adding another Protected Bikeway segment near the depots would seal our support." : "We appreciate being heard. Keep the corridor connected as you finalize the hybrid proposal.";
        case "shops":
          return counts.housing < 1 ? "Parks are lovely, but Affordable Housing or a Pocket Park near Market Row would bring steady customers." : "Good momentum for Main Street\u2014just keep corporate chains from crowding out our local shops.";
        case "homeowners":
          return counts.park < 1 ? "Please assign Storm-Retention Park space near Creek Basin before we can fully endorse the plan." : "We are cautiously optimistic as long as runoff stays controlled along the creek.";
        case "youth":
          return "We like the direction! Adding a Storm Park or Bikeway by the School Spur would really win us over.";
      }
    }
    switch (id) {
      case "commuters":
        return "Right now this plan leaves commuters stranded with disconnected crossings. We need Protected Bikeways!";
      case "shops":
        return "Nothing here brings shoppers to Market Row\u2014and corporate sprawl would hurt our small businesses.";
      case "homeowners":
        return "Warning: Creek Basin has no flood retention! Heavy rain will flood our homes if this passes.";
      case "youth":
        return "Where do students walk, bike, or gather? Please include safe routes and green space by the school.";
    }
  }

  // src/scenes/CorridorScene.ts
  var STAMP_KEYS = {
    empty: null,
    bikeway: "stamp_bikeway",
    housing: "stamp_housing",
    park: "stamp_park",
    compromise: "stamp_compromise",
    corporate: "stamp_housing"
  };
  var CorridorScene = class extends import_phaser.default.Scene {
    sim;
    mapSprite;
    mapBounds = { x: 0, y: 0, w: 1280, h: 720 };
    segmentVisuals = [];
    stakeholderPins = [];
    petitionVisuals = /* @__PURE__ */ new Map();
    pulseClock = 0;
    boundOnStateChanged;
    boundOnSegmentUpdated;
    boundOnPetitionCollected;
    boundOnResize;
    constructor(sim) {
      super({ key: "CorridorScene" });
      this.sim = sim;
    }
    init(data) {
      if (data?.sim) {
        this.sim = data.sim;
      }
      this.segmentVisuals = [];
      this.stakeholderPins = [];
      this.petitionVisuals.clear();
      this.pulseClock = 0;
    }
    preload() {
      this.load.image("corridor_map", "assets/backgrounds/corridor_map.png");
      this.load.image("portrait_commuters", "assets/sprites/portrait_commuters.png");
      this.load.image("portrait_shops", "assets/sprites/portrait_shops.png");
      this.load.image("portrait_homeowners", "assets/sprites/portrait_homeowners.png");
      this.load.image("portrait_youth", "assets/sprites/portrait_youth.png");
      this.load.image("pin_petition", "assets/sprites/pin_petition.png");
      this.load.image("stamp_bikeway", "assets/sprites/stamp_bikeway.png");
      this.load.image("stamp_housing", "assets/sprites/stamp_housing.png");
      this.load.image("stamp_park", "assets/sprites/stamp_park.png");
      this.load.image("stamp_compromise", "assets/sprites/stamp_compromise.png");
    }
    create() {
      this.cameras.main.setBackgroundColor("#e9dfc9");
      this.mapSprite = this.add.image(0, 0, "corridor_map").setOrigin(0.5, 0.5).setDepth(0);
      this.buildSegmentVisuals();
      this.buildStakeholderPins();
      this.layoutAll(this.scale.width, this.scale.height);
      this.syncFromSim();
      this.boundOnStateChanged = () => this.syncFromSim();
      this.boundOnSegmentUpdated = (id) => this.animateSegmentPop(id);
      this.boundOnPetitionCollected = (marker) => this.playPetitionBurst(marker);
      this.boundOnResize = (gameSize) => {
        this.layoutAll(gameSize.width, gameSize.height);
        this.syncFromSim();
      };
      this.sim.on("state-changed", this.boundOnStateChanged);
      this.sim.on("segment-updated", this.boundOnSegmentUpdated);
      this.sim.on("petition-collected", this.boundOnPetitionCollected);
      this.scale.on("resize", this.boundOnResize);
      this.events.once("shutdown", () => {
        if (this.boundOnStateChanged) this.sim.off("state-changed", this.boundOnStateChanged);
        if (this.boundOnSegmentUpdated) this.sim.off("segment-updated", this.boundOnSegmentUpdated);
        if (this.boundOnPetitionCollected) {
          this.sim.off("petition-collected", this.boundOnPetitionCollected);
        }
        if (this.boundOnResize) this.scale.off("resize", this.boundOnResize);
      });
    }
    mapToWorld(nx, ny) {
      return {
        x: this.mapBounds.x + nx * this.mapBounds.w,
        y: this.mapBounds.y + ny * this.mapBounds.h
      };
    }
    layoutAll(viewW, viewH) {
      const tex = this.textures.get("corridor_map").getSourceImage();
      const imgW = tex ? tex.width : 2048;
      const imgH = tex ? tex.height : 1024;
      const scaleCover = Math.max(viewW / imgW, viewH / imgH);
      const scaleFit = Math.min(viewW / imgW, viewH / imgH);
      const useScale = viewW / viewH > 1.45 ? Math.max(scaleFit, scaleCover * 0.92) : scaleFit * 1.06;
      const dispW = imgW * useScale;
      const dispH = imgH * useScale;
      this.mapSprite.setPosition(viewW / 2, viewH / 2);
      this.mapSprite.setDisplaySize(dispW, dispH);
      this.mapBounds = {
        x: viewW / 2 - dispW / 2,
        y: viewH / 2 - dispH / 2,
        w: dispW,
        h: dispH
      };
      const segW = dispW * 0.142;
      const segH = dispH * 0.145;
      for (const vis of this.segmentVisuals) {
        const cfg = CORRIDOR_SEGMENTS[vis.id];
        const pos = this.mapToWorld(cfg.nx, cfg.ny);
        vis.container.setPosition(pos.x, pos.y);
        vis.hitZone.setSize(segW, segH);
        vis.labelBg.setPosition(0, segH * 0.56);
        vis.labelText.setPosition(0, segH * 0.56);
        this.redrawSegmentVisual(vis, segW, segH);
      }
      const pinScale = import_phaser.default.Math.Clamp(Math.min(viewW, viewH) / 700, 0.62, 1.08);
      for (const pin of this.stakeholderPins) {
        const cfg = STAKEHOLDERS.find((s) => s.id === pin.id);
        const pos = this.mapToWorld(cfg.nx, cfg.ny);
        const clampedX = import_phaser.default.Math.Clamp(pos.x, 76, viewW - 76);
        const clampedY = import_phaser.default.Math.Clamp(pos.y, 96, viewH - 120);
        pin.container.setPosition(clampedX, clampedY);
        pin.container.setScale(pinScale);
      }
      for (const pv of this.petitionVisuals.values()) {
        const marker = this.sim.petitions.find((p) => p.id === pv.id);
        if (marker) {
          const pos = this.mapToWorld(marker.nx, marker.ny);
          pv.baseY = import_phaser.default.Math.Clamp(pos.y, 92, viewH - 124);
          pv.container.setPosition(import_phaser.default.Math.Clamp(pos.x, 58, viewW - 58), pv.baseY);
          pv.container.setScale(pinScale);
        }
      }
    }
    buildSegmentVisuals() {
      for (const cfg of CORRIDOR_SEGMENTS) {
        const container = this.add.container(0, 0).setDepth(5);
        const frameGfx = this.add.graphics();
        const stampImg = this.add.image(0, 0, "stamp_bikeway").setVisible(false);
        const labelBg = this.add.rectangle(0, 44, 108, 22, 16183522, 0.92).setStrokeStyle(1.5, 3886416, 0.55);
        const labelText = this.add.text(0, 44, cfg.name, {
          fontFamily: "VarelaUI, sans-serif",
          fontSize: "12px",
          color: "#273437",
          align: "center"
        }).setOrigin(0.5);
        const hitZone = this.add.zone(0, 0, 140, 96).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          if (this.sim.screen !== "playing") return;
          this.sim.selectSegment(cfg.id);
        });
        container.add([frameGfx, stampImg, labelBg, labelText, hitZone]);
        this.segmentVisuals.push({
          id: cfg.id,
          container,
          frameGfx,
          stampImg,
          labelBg,
          labelText,
          hitZone
        });
      }
    }
    redrawSegmentVisual(vis, segW, segH) {
      const segState = this.sim.segments[vis.id];
      const isSelected = this.sim.selectedSegmentId === vis.id;
      vis.frameGfx.clear();
      const strokeColor = isSelected ? 13130820 : segState.vision === "empty" ? 3886416 : 3107914;
      const strokeAlpha = isSelected ? 0.98 : segState.vision === "empty" ? 0.55 : 0.72;
      const fillAlpha = segState.vision === "empty" ? isSelected ? 0.24 : 0.12 : 0.08;
      const fillColor = isSelected ? 16775398 : 16183522;
      vis.frameGfx.fillStyle(fillColor, fillAlpha);
      vis.frameGfx.fillRoundedRect(-segW / 2, -segH / 2, segW, segH, 10);
      vis.frameGfx.lineStyle(isSelected ? 3.5 : 2, strokeColor, strokeAlpha);
      vis.frameGfx.strokeRoundedRect(-segW / 2, -segH / 2, segW, segH, 10);
      const stampKey = STAMP_KEYS[segState.vision];
      if (stampKey) {
        if (segState.vision === "bikeway") {
          vis.frameGfx.fillStyle(14214866, 0.92);
          vis.frameGfx.fillRoundedRect(-segW / 2 + 2, -segH / 2 + 2, segW - 4, segH - 4, 8);
        }
        vis.stampImg.setTexture(stampKey).setVisible(true);
        if (segState.vision === "bikeway") {
          vis.stampImg.setDisplaySize(segW * 0.96, segH * 0.76);
        } else {
          vis.stampImg.setDisplaySize(segW * 0.94, segH * 0.92);
        }
        if (segState.vision === "corporate") {
          vis.stampImg.setTint(10266027);
        } else {
          vis.stampImg.clearTint();
        }
      } else {
        vis.stampImg.setVisible(false);
      }
      vis.labelBg.setSize(Math.max(94, segW * 0.78), 21);
      vis.labelBg.setFillStyle(isSelected ? 2569271 : 16183522, 0.94);
      vis.labelText.setColor(isSelected ? "#fdf8ec" : "#273437");
    }
    animateSegmentPop(segmentId) {
      const vis = this.segmentVisuals[segmentId];
      if (!vis) return;
      this.tweens.add({
        targets: vis.stampImg,
        scaleX: { from: vis.stampImg.scaleX * 0.8, to: vis.stampImg.scaleX },
        scaleY: { from: vis.stampImg.scaleY * 0.8, to: vis.stampImg.scaleY },
        duration: 210,
        ease: "Back.easeOut"
      });
    }
    buildStakeholderPins() {
      for (const cfg of STAKEHOLDERS) {
        const container = this.add.container(0, 0).setDepth(15);
        const pulseRing = this.add.circle(0, 0, 42, 4160856, 0.22);
        const ringGfx = this.add.graphics();
        const portrait = this.add.image(0, -2, cfg.portraitKey).setDisplaySize(56, 56);
        const badgeBg = this.add.graphics();
        const badgeText = this.add.text(0, 42, `${cfg.groupName} \xB7 40%`, {
          fontFamily: "VarelaUI, sans-serif",
          fontSize: "12px",
          color: "#273437",
          align: "center"
        }).setOrigin(0.5);
        const opposedTag = this.add.text(0, -45, "OPPOSED!", {
          fontFamily: "SpectralDisplay, Georgia, serif",
          fontSize: "12px",
          color: "#ffffff",
          backgroundColor: "#c0392b",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setVisible(false);
        const hitZone = this.add.zone(0, 0, 92, 96).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          if (this.sim.screen !== "playing") return;
          this.sim.selectStakeholder(cfg.id);
        });
        container.add([pulseRing, ringGfx, portrait, badgeBg, badgeText, opposedTag, hitZone]);
        this.stakeholderPins.push({
          id: cfg.id,
          container,
          ringGfx,
          pulseRing,
          portrait,
          badgeText,
          badgeBg,
          opposedTag,
          hitZone
        });
      }
    }
    syncStakeholderPins() {
      for (const pin of this.stakeholderPins) {
        const cfg = STAKEHOLDERS.find((s) => s.id === pin.id);
        const rt = this.sim.stakeholders[pin.id];
        const isSelected = this.sim.selectedStakeholderId === pin.id;
        let ringColor = 4160856;
        if (rt.approval < 45 || rt.organizedOpposition) {
          ringColor = 12597547;
        } else if (rt.approval < 60) {
          ringColor = 14063148;
        }
        pin.pulseRing.setFillStyle(ringColor, rt.approval < 45 ? 0.34 : 0.2);
        pin.ringGfx.clear();
        pin.ringGfx.fillStyle(16183522, 0.96);
        pin.ringGfx.fillCircle(0, 0, 33);
        pin.ringGfx.lineStyle(6, 2569271, 0.14);
        pin.ringGfx.strokeCircle(0, 0, 35);
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * rt.approval / 100;
        pin.ringGfx.lineStyle(6, ringColor, 1);
        pin.ringGfx.beginPath();
        pin.ringGfx.arc(0, 0, 35, startAngle, endAngle, false);
        pin.ringGfx.strokePath();
        if (isSelected) {
          pin.ringGfx.lineStyle(2.5, 2569271, 0.9);
          pin.ringGfx.strokeCircle(0, 0, 41);
        }
        const shortName = cfg.id === "homeowners" ? "Homeowners" : cfg.id === "youth" ? "Youth" : cfg.groupName;
        pin.badgeText.setText(`${shortName} ${rt.approval}%`);
        const tw = Math.max(98, pin.badgeText.width + 16);
        pin.badgeBg.clear();
        pin.badgeBg.fillStyle(16183522, 0.95);
        pin.badgeBg.lineStyle(1.8, ringColor, 0.95);
        pin.badgeBg.fillRoundedRect(-tw / 2, 31, tw, 22, 11);
        pin.badgeBg.strokeRoundedRect(-tw / 2, 31, tw, 22, 11);
        pin.opposedTag.setVisible(rt.organizedOpposition);
      }
    }
    syncPetitions() {
      const activeIds = /* @__PURE__ */ new Set();
      const viewW = this.scale.width;
      const viewH = this.scale.height;
      const pinScale = import_phaser.default.Math.Clamp(Math.min(viewW, viewH) / 700, 0.62, 1.08);
      for (const marker of this.sim.petitions) {
        if (marker.collected) continue;
        activeIds.add(marker.id);
        if (!this.petitionVisuals.has(marker.id)) {
          const pos = this.mapToWorld(marker.nx, marker.ny);
          const clampedX = import_phaser.default.Math.Clamp(pos.x, 58, viewW - 58);
          const clampedY = import_phaser.default.Math.Clamp(pos.y, 92, viewH - 124);
          const container = this.add.container(clampedX, clampedY).setDepth(18).setScale(pinScale);
          const halo = this.add.circle(0, 0, 28, 15251531, 0.34);
          const icon = this.add.image(0, 0, "pin_petition").setDisplaySize(44, 44).setInteractive({ useHandCursor: true });
          icon.on("pointerdown", () => {
            this.sim.collectPetition(marker.id);
          });
          container.add([halo, icon]);
          this.petitionVisuals.set(marker.id, {
            id: marker.id,
            container,
            halo,
            icon,
            baseY: clampedY
          });
        }
      }
      for (const [id, pv] of this.petitionVisuals.entries()) {
        if (!activeIds.has(id)) {
          pv.container.destroy();
          this.petitionVisuals.delete(id);
        }
      }
    }
    playPetitionBurst(marker) {
      const pos = this.mapToWorld(marker.nx, marker.ny);
      const x = import_phaser.default.Math.Clamp(pos.x, 60, this.scale.width - 60);
      const y = import_phaser.default.Math.Clamp(pos.y, 92, this.scale.height - 124);
      const floatText = this.add.text(x, y - 10, `+1 Verified \xB7 +$${marker.grantValue.toFixed(1)}M`, {
        fontFamily: "SpectralDisplay, Georgia, serif",
        fontSize: "16px",
        color: "#255a3b",
        backgroundColor: "#f6f0e2",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setDepth(25);
      this.tweens.add({
        targets: floatText,
        y: y - 58,
        alpha: 0,
        duration: 1100,
        ease: "Cubic.easeOut",
        onComplete: () => floatText.destroy()
      });
    }
    syncFromSim() {
      if (!this.mapBounds.w) return;
      const segW = this.mapBounds.w * 0.142;
      const segH = this.mapBounds.h * 0.145;
      for (const vis of this.segmentVisuals) {
        this.redrawSegmentVisual(vis, segW, segH);
      }
      this.syncStakeholderPins();
      this.syncPetitions();
    }
    update(_time, delta) {
      const dt = delta / 1e3;
      this.pulseClock += dt;
      this.sim.step(dt);
      for (let i = 0; i < this.stakeholderPins.length; i++) {
        const pin = this.stakeholderPins[i];
        const rt = this.sim.stakeholders[pin.id];
        const speed = rt.approval < 45 ? 5.2 : 2.3;
        const amp = rt.approval < 45 ? 0.14 : 0.06;
        const s = 1 + Math.sin(this.pulseClock * speed + i * 1.4) * amp;
        pin.pulseRing.setScale(s);
      }
      let idx = 0;
      for (const pv of this.petitionVisuals.values()) {
        idx += 1;
        pv.container.y = pv.baseY + Math.sin(this.pulseClock * 3.1 + idx * 1.7) * 5;
        pv.halo.setScale(1 + Math.sin(this.pulseClock * 3.8 + idx) * 0.14);
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var DEFAULT_SAVE = { bestScore: 0, wins: 0 };
  var CorridorSim = class extends eventemitter3_default {
    screen = "title";
    phase = "planning_1";
    budget = 10;
    petitionsVerified = 0;
    publicTrust = 68;
    recallRisk = 0;
    developerDecision = "pending";
    selectedSegmentId = 0;
    selectedStakeholderId = null;
    segments = [];
    stakeholders = {};
    petitions = [];
    outcome = null;
    saveRecord = { ...DEFAULT_SAVE };
    simTime = 0;
    nextPetitionSpawnAt = 4.5;
    petitionSerial = 0;
    paused = false;
    constructor() {
      super();
      this.resetRunState();
    }
    async hydrateSave() {
      const raw = await loadState("corridor_consensus_record", DEFAULT_SAVE);
      this.saveRecord = {
        bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
        wins: Number.isFinite(raw?.wins) ? raw.wins : 0
      };
      this.emit("state-changed");
    }
    resetRunState() {
      this.phase = "planning_1";
      this.budget = 10;
      this.petitionsVerified = 0;
      this.publicTrust = 68;
      this.recallRisk = 0;
      this.developerDecision = "pending";
      this.selectedSegmentId = 0;
      this.selectedStakeholderId = null;
      this.outcome = null;
      this.simTime = 0;
      this.nextPetitionSpawnAt = 3.5;
      this.petitionSerial = 0;
      this.segments = CORRIDOR_SEGMENTS.map((seg) => ({
        id: seg.id,
        vision: "empty",
        locked: false
      }));
      this.stakeholders = {
        commuters: {
          id: "commuters",
          approval: 40,
          bonusApproval: 0,
          organizedOpposition: false,
          quote: ""
        },
        shops: {
          id: "shops",
          approval: 40,
          bonusApproval: 0,
          organizedOpposition: false,
          quote: ""
        },
        homeowners: {
          id: "homeowners",
          approval: 40,
          bonusApproval: 0,
          organizedOpposition: false,
          quote: ""
        },
        youth: {
          id: "youth",
          approval: 40,
          bonusApproval: 0,
          organizedOpposition: false,
          quote: ""
        }
      };
      this.petitions = [];
      this.spawnPetitionAtSlot(0);
      this.spawnPetitionAtSlot(4);
      this.spawnPetitionAtSlot(6);
      this.recomputeApprovals();
    }
    startGame() {
      this.resetRunState();
      this.screen = "playing";
      this.emit("state-changed");
      this.emit("toast", "Tap rail corridor segments to plan, and collect glowing resident petitions!");
    }
    restartGame() {
      this.resetRunState();
      this.screen = "playing";
      this.emit("state-changed");
      this.emit("toast", "New facilitation started. Build consensus across all 4 neighborhoods!");
    }
    setPaused(p) {
      this.paused = p;
    }
    selectSegment(id) {
      this.selectedSegmentId = id;
      this.emit("state-changed");
    }
    selectStakeholder(id) {
      this.selectedStakeholderId = id;
      this.emit("state-changed");
    }
    getConsensus() {
      const vals = STAKEHOLDERS.map((s) => this.stakeholders[s.id].approval);
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    }
    getAssignedCount() {
      return this.segments.filter((s) => s.vision !== "empty").length;
    }
    getVisionCounts() {
      const counts = {
        empty: 0,
        bikeway: 0,
        housing: 0,
        park: 0,
        compromise: 0,
        corporate: 0
      };
      for (const seg of this.segments) {
        counts[seg.vision] += 1;
      }
      return counts;
    }
    assignSegmentVision(segmentId, vision) {
      if (this.screen !== "playing") return { ok: false };
      if (this.phase !== "planning_1" && this.phase !== "planning_2" && this.phase !== "planning_3") {
        return { ok: false, message: "Finish the current civic session first." };
      }
      const seg = this.segments[segmentId];
      if (!seg) return { ok: false };
      if (seg.locked) {
        return { ok: false, message: "This segment is locked by a signed agreement." };
      }
      if (seg.vision === vision) {
        return { ok: true };
      }
      const refund = VISION_COSTS[seg.vision] || 0;
      const cost = VISION_COSTS[vision] || 0;
      const projectedBudget = Math.round((this.budget + refund - cost) * 10) / 10;
      if (projectedBudget < 0) {
        this.emit("sfx", "warning_cue");
        this.emit(
          "toast",
          `Need $${cost.toFixed(1)}M for ${VISION_LABELS[vision]}. Verify more resident petitions for civic grants!`
        );
        return { ok: false, message: "Insufficient budget." };
      }
      const prevConsensus = this.getConsensus();
      this.budget = projectedBudget;
      seg.vision = vision;
      this.selectedSegmentId = segmentId;
      this.recomputeApprovals();
      const newConsensus = this.getConsensus();
      this.emit("sfx", newConsensus > prevConsensus ? "approval_up" : "pin_click");
      this.emit("segment-updated", segmentId, vision);
      this.emit("state-changed");
      return { ok: true };
    }
    collectPetition(petitionId) {
      if (this.screen !== "playing") return false;
      const marker = this.petitions.find((p) => p.id === petitionId && !p.collected);
      if (!marker) return false;
      marker.collected = true;
      this.petitionsVerified += 1;
      this.budget = Math.round((this.budget + marker.grantValue) * 10) / 10;
      this.adjustTrust(marker.trustBonus);
      this.emit("sfx", "petition_chime");
      this.emit("petition-collected", marker);
      this.emit(
        "toast",
        `Verified ${marker.neighborhood} petition! +$${marker.grantValue.toFixed(1)}M Civic Grant & +${marker.trustBonus} Trust.`
      );
      this.emit("state-changed");
      return true;
    }
    spawnPetitionAtSlot(slotIndex) {
      const slot = PETITION_SPAWN_SLOTS[slotIndex % PETITION_SPAWN_SLOTS.length];
      this.petitionSerial += 1;
      this.petitions.push({
        id: `pet_${this.petitionSerial}`,
        nx: slot.nx,
        ny: slot.ny,
        neighborhood: slot.neighborhood,
        grantValue: 1.5,
        trustBonus: 4,
        collected: false
      });
    }
    maybeSpawnNextPetition() {
      const active = this.petitions.filter((p) => !p.collected);
      if (active.length >= 3 || this.petitions.length >= PETITION_SPAWN_SLOTS.length + 4) return;
      const usedCoords = new Set(active.map((p) => `${p.nx},${p.ny}`));
      const candidates = PETITION_SPAWN_SLOTS.map((s, idx) => ({ s, idx })).filter(
        ({ s }) => !usedCoords.has(`${s.nx},${s.ny}`)
      );
      if (candidates.length === 0) return;
      const pick = candidates[this.petitionSerial % candidates.length];
      this.spawnPetitionAtSlot(pick.idx);
      this.emit("state-changed");
    }
    recomputeApprovals() {
      const counts = this.getVisionCounts();
      const hasHybrid = counts.bikeway >= 1 && (counts.housing >= 1 || counts.compromise >= 1) && counts.park >= 1;
      for (const cfg of STAKEHOLDERS) {
        const rt = this.stakeholders[cfg.id];
        let score = 24 + rt.bonusApproval;
        for (const seg of this.segments) {
          if (seg.vision === "empty") continue;
          const segCfg = CORRIDOR_SEGMENTS[seg.id];
          score += segCfg.affinities[cfg.id][seg.vision] ?? 0;
        }
        if (cfg.id === "commuters" && counts.bikeway >= 2) {
          score += 10;
        }
        if (hasHybrid) {
          score += 8;
        }
        score += Math.min(8, this.petitionsVerified * 1.5);
        rt.approval = Math.max(5, Math.min(100, Math.round(score)));
        rt.quote = buildStakeholderQuote(cfg.id, rt.approval, rt.organizedOpposition, counts);
      }
    }
    adjustTrust(delta) {
      this.publicTrust = Math.max(0, Math.min(100, Math.round(this.publicTrust + delta)));
      if (this.publicTrust < 40) {
        this.recallRisk = Math.min(100, Math.round(this.recallRisk + (40 - this.publicTrust) * 0.65));
      } else if (delta > 0 && this.recallRisk > 0) {
        this.recallRisk = Math.max(0, Math.round(this.recallRisk - delta * 1.4));
      }
      if (this.publicTrust <= 0 || this.recallRisk >= 100) {
        this.triggerRecallDefeat();
      }
    }
    triggerPhaseAction() {
      if (this.screen !== "playing") return;
      if (this.phase === "planning_1") {
        if (this.getAssignedCount() < 2) {
          this.emit("sfx", "warning_cue");
          this.emit("toast", "Assign at least 2 corridor segments before convening Public Hearing #1.");
          return;
        }
        this.evaluateOppositionCheckpoint();
        this.phase = "hearing_1";
        this.emit("sfx", "hearing_bell");
        this.emit("state-changed");
        return;
      }
      if (this.phase === "planning_2") {
        if (this.getAssignedCount() < 4) {
          this.emit("sfx", "warning_cue");
          this.emit("toast", "Assign at least 4 corridor segments before convening Public Hearing #2.");
          return;
        }
        this.evaluateOppositionCheckpoint();
        this.phase = "hearing_2";
        this.emit("sfx", "hearing_bell");
        this.emit("state-changed");
        return;
      }
      if (this.phase === "planning_3") {
        if (this.getAssignedCount() < 5) {
          this.emit("sfx", "warning_cue");
          this.emit("toast", "Assign at least 5 corridor segments before presenting to City Council.");
          return;
        }
        this.evaluateOppositionCheckpoint();
        this.runCityCouncilVote();
      }
    }
    evaluateOppositionCheckpoint() {
      let anyRed = false;
      for (const cfg of STAKEHOLDERS) {
        const rt = this.stakeholders[cfg.id];
        if (rt.approval < 45) {
          rt.organizedOpposition = true;
          anyRed = true;
        } else if (rt.approval >= 58) {
          rt.organizedOpposition = false;
        }
      }
      this.recomputeApprovals();
      if (anyRed) {
        this.adjustTrust(-10);
        this.emit("sfx", "warning_cue");
      }
    }
    getActiveHearingActions() {
      if (this.phase === "hearing_1") return HEARING_ACTIONS_ROUND_1;
      if (this.phase === "hearing_2") return HEARING_ACTIONS_ROUND_2;
      return [];
    }
    resolveHearingAction(actionId) {
      const actions = this.getActiveHearingActions();
      const action = actions.find((a) => a.id === actionId);
      if (!action) return;
      if (action.minPetitions && this.petitionsVerified < action.minPetitions) {
        this.emit("sfx", "warning_cue");
        return;
      }
      if (action.budgetDelta) {
        this.budget = Math.round((this.budget + action.budgetDelta) * 10) / 10;
      }
      for (const [id, delta] of Object.entries(action.approvalDeltas)) {
        const rt = this.stakeholders[id];
        if (rt && typeof delta === "number") {
          rt.bonusApproval += delta;
        }
      }
      this.recomputeApprovals();
      for (const cfg of STAKEHOLDERS) {
        const rt = this.stakeholders[cfg.id];
        if (rt.approval >= 58) rt.organizedOpposition = false;
      }
      this.recomputeApprovals();
      this.adjustTrust(action.trustDelta);
      if (this.screen === "gameover") return;
      this.emit("sfx", action.trustDelta >= 0 ? "approval_up" : "warning_cue");
      if (this.phase === "hearing_1") {
        this.phase = "developer_bid";
        this.maybeSpawnNextPetition();
        this.emit("sfx", "hearing_bell");
      } else if (this.phase === "hearing_2") {
        this.phase = "planning_3";
        this.maybeSpawnNextPetition();
        this.emit("toast", "Final revisions open! Balance any amber/red rings before the City Council vote.");
      }
      this.emit("state-changed");
    }
    resolveDeveloperBid(choice) {
      if (this.phase !== "developer_bid") return;
      if (choice === "compromise") {
        if (this.petitionsVerified < 3) {
          this.emit("sfx", "warning_cue");
          this.emit("toast", "Collect at least 3 verified resident petitions to enforce the Compromise Clause!");
          return;
        }
        this.developerDecision = "compromise";
        this.budget = Math.round((this.budget + 3) * 10) / 10;
        const targetSeg = this.segments[2];
        this.budget = Math.round((this.budget + (VISION_COSTS[targetSeg.vision] || 0)) * 10) / 10;
        targetSeg.vision = "compromise";
        targetSeg.locked = true;
        this.stakeholders.shops.bonusApproval += 10;
        this.stakeholders.youth.bonusApproval += 8;
        this.stakeholders.homeowners.bonusApproval += 8;
        this.adjustTrust(12);
        this.emit("sfx", "approval_up");
        this.emit("toast", "Compromise Clause signed! Smaller footprint + mandatory pocket parks & +$3.0M funding.");
      } else if (choice === "rejected") {
        this.developerDecision = "rejected";
        this.stakeholders.homeowners.bonusApproval += 6;
        this.stakeholders.shops.bonusApproval += 6;
        this.adjustTrust(10);
        this.emit("sfx", "approval_up");
        this.emit("toast", "Corporate bid rejected! Residents applaud keeping the entire corridor public.");
      } else {
        this.developerDecision = "accepted";
        this.budget = Math.round((this.budget + 6) * 10) / 10;
        const targetSeg = this.segments[2];
        this.budget = Math.round((this.budget + (VISION_COSTS[targetSeg.vision] || 0)) * 10) / 10;
        targetSeg.vision = "corporate";
        targetSeg.locked = true;
        this.stakeholders.shops.bonusApproval -= 12;
        this.stakeholders.homeowners.bonusApproval -= 14;
        this.stakeholders.youth.bonusApproval -= 10;
        this.stakeholders.homeowners.organizedOpposition = true;
        this.adjustTrust(-28);
        if (this.screen === "gameover") return;
        this.emit("sfx", "warning_cue");
        this.emit("toast", "Quick cash accepted (+$6.0M), but Public Trust plunged and Recall Risk is rising!");
      }
      this.recomputeApprovals();
      this.phase = "planning_2";
      this.maybeSpawnNextPetition();
      this.emit("state-changed");
    }
    triggerRecallDefeat() {
      this.phase = "ended";
      this.screen = "gameover";
      this.outcome = {
        won: false,
        reason: "recall_petition",
        yesVotes: 0,
        noVotes: 7,
        councilSeats: [],
        finalScore: Math.max(0, this.getConsensus() * 5),
        summary: "Public Trust collapsed and neighborhood residents filed a successful Recall Petition, halting the corridor facilitation before the City Council vote."
      };
      this.emit("sfx", "gavel_strike");
      this.emit("state-changed");
    }
    runCityCouncilVote() {
      this.phase = "council_vote";
      this.recomputeApprovals();
      const s = this.stakeholders;
      const consensus = this.getConsensus();
      const opposedGroups = STAKEHOLDERS.filter((c) => s[c.id].organizedOpposition);
      const counts = this.getVisionCounts();
      const isHybrid = counts.bikeway >= 1 && (counts.housing >= 1 || counts.compromise >= 1) && counts.park >= 1;
      const seats = [
        {
          name: "Councilor Lin",
          role: "Transit & Mobility Chair",
          voteYes: s.commuters.approval >= 55 && !s.commuters.organizedOpposition,
          reason: s.commuters.approval >= 55 && !s.commuters.organizedOpposition ? "Strong commuter bikeway connectivity." : "Commuters lack protected corridor access."
        },
        {
          name: "Councilor Ortiz",
          role: "Small Business District Rep",
          voteYes: s.shops.approval >= 55 && !s.shops.organizedOpposition,
          reason: s.shops.approval >= 55 && !s.shops.organizedOpposition ? "Main Street merchants endorse the foot traffic." : "Small shops voiced strong opposition."
        },
        {
          name: "Councilor Grant",
          role: "Floodplain & Watershed Lead",
          voteYes: s.homeowners.approval >= 55 && !s.homeowners.organizedOpposition,
          reason: s.homeowners.approval >= 55 && !s.homeowners.organizedOpposition ? "Creek retention safeguards flood-zone homes." : "Flood-zone homeowners are protesting runoff risk."
        },
        {
          name: "Councilor Patel",
          role: "Youth & Education Liaison",
          voteYes: s.youth.approval >= 55 && !s.youth.organizedOpposition,
          reason: s.youth.approval >= 55 && !s.youth.organizedOpposition ? "Safe routes and park space support local youth." : "Schoolyard and youth needs were overlooked."
        },
        {
          name: "Councilor Vance",
          role: "Housing & Equity Chair",
          voteYes: (counts.housing >= 1 || counts.compromise >= 1) && consensus >= 56,
          reason: (counts.housing >= 1 || counts.compromise >= 1) && consensus >= 56 ? "Balanced hybrid housing serves working families." : "Needs affordable housing and broader consensus."
        },
        {
          name: "Councilor Cho",
          role: "Fiscal & Grants Watchdog",
          voteYes: this.budget >= 0 && this.petitionsVerified >= 3 && isHybrid,
          reason: this.budget >= 0 && this.petitionsVerified >= 3 && isHybrid ? "Well-funded hybrid plan backed by verified petitions." : "Needs stronger hybrid balance and verified resident support."
        },
        {
          name: "Mayor Alvarez",
          role: "At-Large Civic Presiding Vote",
          voteYes: this.publicTrust >= 50 && opposedGroups.length === 0 && consensus >= 60,
          reason: this.publicTrust >= 50 && opposedGroups.length === 0 && consensus >= 60 ? "Transparent public hearings united every neighborhood!" : opposedGroups.length > 0 ? `Organized opposition from ${opposedGroups.map((g) => g.groupName).join(", ")} stalled unity.` : "Public trust or overall consensus fell short."
        }
      ];
      if (opposedGroups.length >= 2) {
        seats[4].voteYes = false;
        seats[4].reason = "Organized neighborhood opposition blocked council consensus.";
      }
      const yesVotes = seats.filter((x) => x.voteYes).length;
      const noVotes = seats.length - yesVotes;
      const won = yesVotes >= 4 && opposedGroups.length <= 1;
      const finalScore = Math.round(
        consensus * 6 + this.publicTrust * 3 + this.petitionsVerified * 35 + yesVotes * 45 + (this.developerDecision === "compromise" ? 120 : 0) + Math.round(this.budget * 10)
      );
      this.screen = "gameover";
      this.phase = "ended";
      this.outcome = {
        won,
        reason: won ? "council_approved" : "council_rejected",
        yesVotes,
        noVotes,
        councilSeats: seats,
        finalScore,
        summary: won ? `City Council approved your funded hybrid corridor proposal (${yesVotes}\u2013${noVotes})! Residents across the neighborhood celebrate a transparent, shared future.` : opposedGroups.length > 0 ? `City Council voted the proposal down (${yesVotes}\u2013${noVotes}). Organized opposition from ${opposedGroups.map((g) => g.groupName).join(" & ")} swayed key seats.` : `City Council voted the proposal down (${yesVotes}\u2013${noVotes}). Build higher stakeholder consensus and verify more resident petitions before the final vote.`
      };
      if (won) {
        this.saveRecord.wins += 1;
        this.saveRecord.bestScore = Math.max(this.saveRecord.bestScore, finalScore);
        void saveState("corridor_consensus_record", this.saveRecord);
        this.emit("sfx", "victory_fanfare");
      } else {
        this.emit("sfx", "gavel_strike");
      }
      this.emit("state-changed");
    }
    /** Deterministic simulation tick (used by game loop and window.game.sim) */
    step(dtSeconds) {
      if (this.paused || this.screen !== "playing") return;
      const dt = Math.max(0, Math.min(dtSeconds, 0.25));
      this.simTime += dt;
      if ((this.phase === "planning_1" || this.phase === "planning_2" || this.phase === "planning_3") && this.simTime >= this.nextPetitionSpawnAt) {
        this.nextPetitionSpawnAt = this.simTime + 8;
        this.maybeSpawnNextPetition();
      }
      if (this.publicTrust < 35 && this.phase !== "ended") {
        const rate = (35 - this.publicTrust) * 0.12;
        this.recallRisk = Math.min(100, this.recallRisk + rate * dt);
        if (this.recallRisk >= 100) {
          this.triggerRecallDefeat();
        }
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    sim;
    toastTimer = null;
    lastModalKey = "";
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    titleModal = document.getElementById("title-modal");
    eventModal = document.getElementById("event-modal");
    eventModalContent = document.getElementById("event-modal-content");
    stakeholderDrawer = document.getElementById("stakeholder-drawer");
    toastBanner = document.getElementById("toast-banner");
    elPhase = document.getElementById("hud-phase");
    elBudget = document.getElementById("hud-budget");
    elPetitions = document.getElementById("hud-petitions");
    elConsensusVal = document.getElementById("hud-consensus-val");
    elConsensusBar = document.getElementById("hud-consensus-bar");
    elTrustVal = document.getElementById("hud-trust-val");
    elTrustBar = document.getElementById("hud-trust-bar");
    elRecallBadge = document.getElementById("hud-recall-badge");
    elRecallVal = document.getElementById("hud-recall-val");
    elBestScore = document.getElementById("best-score-badge");
    elSegName = document.getElementById("selected-seg-name");
    elSegHint = document.getElementById("selected-seg-hint");
    btnPhaseCta = document.getElementById("btn-phase-cta");
    btnMute = document.getElementById("btn-mute");
    btnRestart = document.getElementById("btn-restart");
    btnStart = document.getElementById("btn-start");
    btnDrawerClose = document.getElementById("drawer-close");
    visionButtons;
    constructor(sim) {
      this.sim = sim;
      this.visionButtons = Array.from(document.querySelectorAll(".vision-btn"));
      this.bindEvents();
      this.render();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        void gameAudio.initAndUnlock();
        gameAudio.playSfx("hearing_bell", 0.65);
        this.sim.startGame();
      });
      this.btnRestart.addEventListener("click", () => {
        void gameAudio.initAndUnlock();
        gameAudio.playSfx("pin_click");
        this.sim.restartGame();
      });
      this.btnMute.addEventListener("click", () => {
        void gameAudio.initAndUnlock();
        const muted = gameAudio.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "Sound On";
      });
      this.btnDrawerClose.addEventListener("click", () => {
        this.sim.selectStakeholder(null);
      });
      this.btnPhaseCta.addEventListener("click", () => {
        void gameAudio.initAndUnlock();
        this.sim.triggerPhaseAction();
      });
      for (const btn of this.visionButtons) {
        btn.addEventListener("click", () => {
          void gameAudio.initAndUnlock();
          const vision = btn.dataset.vision;
          const segId = this.sim.selectedSegmentId ?? 0;
          this.sim.assignSegmentVision(segId, vision);
        });
      }
      this.sim.on("state-changed", () => this.render());
      this.sim.on("toast", (msg) => this.showToast(msg));
      this.sim.on("sfx", (key) => gameAudio.playSfx(key));
    }
    showToast(message) {
      this.toastBanner.textContent = message;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
        this.toastTimer = null;
      }, 3800);
    }
    render() {
      const isTitle = this.sim.screen === "title";
      this.titleModal.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle || this.sim.screen === "gameover");
      this.elBestScore.textContent = this.sim.saveRecord.bestScore > 0 ? `Best Council Score: ${this.sim.saveRecord.bestScore} (${this.sim.saveRecord.wins} Approved)` : "Best Council Score: \u2014";
      this.btnMute.textContent = gameAudio.isMuted() ? "Muted" : "Sound On";
      const phaseLabels = {
        planning_1: "Round 1 \xB7 Draft Plan",
        hearing_1: "Public Hearing #1",
        developer_bid: "Developer Bid Event",
        planning_2: "Round 2 \xB7 Revise Plan",
        hearing_2: "Public Hearing #2",
        planning_3: "Final Hybrid Plan",
        council_vote: "City Council Vote",
        ended: "Session Complete"
      };
      this.elPhase.textContent = phaseLabels[this.sim.phase] ?? this.sim.phase;
      this.elBudget.textContent = `$${this.sim.budget.toFixed(1)}M`;
      this.elPetitions.textContent = `${this.sim.petitionsVerified} verified`;
      const consensus = this.sim.getConsensus();
      this.elConsensusVal.textContent = `${consensus}%`;
      this.elConsensusBar.style.width = `${consensus}%`;
      this.elConsensusBar.style.backgroundColor = consensus >= 62 ? "var(--sage)" : consensus >= 45 ? "var(--ochre)" : "var(--danger)";
      this.elTrustVal.textContent = `${this.sim.publicTrust}%`;
      this.elTrustBar.style.width = `${this.sim.publicTrust}%`;
      this.elTrustBar.style.backgroundColor = this.sim.publicTrust >= 55 ? "var(--creek)" : this.sim.publicTrust >= 38 ? "var(--ochre)" : "var(--danger)";
      const showRecall = this.sim.recallRisk > 0 || this.sim.publicTrust < 40;
      this.elRecallBadge.classList.toggle("hidden", !showRecall);
      this.elRecallVal.textContent = `${Math.round(this.sim.recallRisk)}%`;
      if (this.sim.selectedSegmentId !== null) {
        const segCfg = CORRIDOR_SEGMENTS[this.sim.selectedSegmentId];
        const segState = this.sim.segments[this.sim.selectedSegmentId];
        this.elSegName.textContent = `${segCfg.name}${segState.locked ? " (Locked)" : ""}`;
        this.elSegHint.textContent = `${VISION_LABELS[segState.vision]} \xB7 ${segCfg.zoneNote}`;
        for (const btn of this.visionButtons) {
          const v = btn.dataset.vision;
          btn.classList.toggle("active", segState.vision === v);
          btn.disabled = Boolean(segState.locked);
        }
      } else {
        this.elSegName.textContent = "Select a Segment";
        this.elSegHint.textContent = "Tap any rail segment to assign a vision";
        for (const btn of this.visionButtons) {
          btn.classList.remove("active");
          btn.disabled = false;
        }
      }
      if (this.sim.phase === "planning_1") {
        this.btnPhaseCta.textContent = "Convene Public Hearing #1";
        this.btnPhaseCta.classList.remove("council-mode");
      } else if (this.sim.phase === "planning_2") {
        this.btnPhaseCta.textContent = "Convene Public Hearing #2";
        this.btnPhaseCta.classList.remove("council-mode");
      } else if (this.sim.phase === "planning_3") {
        this.btnPhaseCta.textContent = "Present to City Council";
        this.btnPhaseCta.classList.add("council-mode");
      }
      this.renderStakeholderDrawer();
      this.renderEventModal();
    }
    renderStakeholderDrawer() {
      const id = this.sim.selectedStakeholderId;
      if (!id || this.sim.screen !== "playing" || this.isModalPhase()) {
        this.stakeholderDrawer.classList.add("hidden");
        return;
      }
      const cfg = STAKEHOLDERS.find((s) => s.id === id);
      const rt = this.sim.stakeholders[id];
      this.stakeholderDrawer.classList.remove("hidden");
      const portrait = document.getElementById("drawer-portrait");
      portrait.src = cfg.portraitUrl;
      portrait.alt = cfg.repName;
      portrait.style.borderColor = rt.approval >= 60 ? "var(--sage)" : rt.approval >= 45 ? "var(--ochre)" : "var(--danger)";
      document.getElementById("drawer-name").textContent = `${cfg.repName} (${cfg.groupName})`;
      document.getElementById("drawer-role").textContent = rt.organizedOpposition ? `${cfg.role} \xB7 ORGANIZED OPPOSITION` : cfg.role;
      document.getElementById("drawer-approval-val").textContent = `${rt.approval}%`;
      const bar = document.getElementById("drawer-approval-bar");
      bar.style.width = `${rt.approval}%`;
      bar.style.backgroundColor = rt.approval >= 60 ? "var(--sage)" : rt.approval >= 45 ? "var(--ochre)" : "var(--danger)";
      const quoteEl = document.getElementById("drawer-quote");
      quoteEl.textContent = `"${rt.quote}"`;
      quoteEl.style.borderLeftColor = rt.approval >= 60 ? "var(--sage)" : rt.approval >= 45 ? "var(--ochre)" : "var(--danger)";
      const chips = document.getElementById("drawer-chips");
      chips.innerHTML = cfg.priorities.map((p) => `<span class="chip">${p}</span>`).join("");
    }
    isModalPhase() {
      return this.sim.phase === "hearing_1" || this.sim.phase === "hearing_2" || this.sim.phase === "developer_bid" || this.sim.phase === "ended";
    }
    renderEventModal() {
      if (!this.isModalPhase() || this.sim.screen === "title") {
        this.eventModal.classList.add("hidden");
        this.lastModalKey = "";
        return;
      }
      const modalKey = `${this.sim.phase}_${this.sim.petitionsVerified}_${this.sim.outcome?.finalScore ?? 0}`;
      if (modalKey === this.lastModalKey) return;
      this.lastModalKey = modalKey;
      this.eventModal.classList.remove("hidden");
      if (this.sim.phase === "hearing_1" || this.sim.phase === "hearing_2") {
        const roundNum = this.sim.phase === "hearing_1" ? 1 : 2;
        const actions = this.sim.getActiveHearingActions();
        const voicesHtml = STAKEHOLDERS.map((cfg) => {
          const rt = this.sim.stakeholders[cfg.id];
          const statusClass = rt.approval < 45 || rt.organizedOpposition ? "status-red" : rt.approval < 60 ? "status-amber" : "status-green";
          return `
          <div class="voice-card ${statusClass}">
            <img src="${cfg.portraitUrl}" alt="${cfg.repName}" />
            <div>
              <div style="font-weight:700;font-size:14px;">${cfg.groupName} \xB7 ${rt.approval}% ${rt.organizedOpposition ? "\u26A0 OPPOSED" : ""}</div>
              <div style="font-size:12.5px;color:var(--ink-muted);margin-top:3px;line-height:1.35;">"${rt.quote}"</div>
            </div>
          </div>
        `;
        }).join("");
        const choicesHtml = actions.map((a) => {
          const locked = Boolean(a.minPetitions && this.sim.petitionsVerified < a.minPetitions);
          return `
            <button class="choice-btn" data-hearing-action="${a.id}" type="button" ${locked ? "disabled" : ""}>
              <span>
                <span class="choice-title">${a.title}</span>
                <span class="choice-desc">${a.description}</span>
              </span>
              <span class="choice-tag">${a.tag}</span>
            </button>
          `;
        }).join("");
        this.eventModalContent.innerHTML = `
        <div class="modal-kicker">Transparent Public Hearing #${roundNum}</div>
        <h2 class="modal-title">Neighborhood Feedback & Amendments</h2>
        <p class="modal-subtitle">Listen to every corridor neighborhood. Addressing red-ringed groups prevents Organized Opposition at the City Council vote.</p>
        <div class="hearing-voices">${voicesHtml}</div>
        <div class="choice-list">${choicesHtml}</div>
      `;
        this.eventModalContent.querySelectorAll("[data-hearing-action]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.sim.resolveHearingAction(btn.dataset.hearingAction);
          });
        });
        return;
      }
      if (this.sim.phase === "developer_bid") {
        const canCompromise = this.sim.petitionsVerified >= 3;
        this.eventModalContent.innerHTML = `
        <div class="modal-kicker" style="color:var(--terracotta);">Urgent Mid-Session Proposal</div>
        <h2 class="modal-title">Corporate Developer Bid Arrives!</h2>
        <p class="modal-subtitle">
          <strong>Apex Corridor Partners</strong> offers <strong>+$6.0M quick cash</strong> to acquire Main Plaza for a commercial complex. Residents worry it will displace small shops and worsen creek runoff\u2014unless you counter with a <strong>Compromise Clause</strong>.
        </p>
        <div class="choice-list">
          <button class="choice-btn" data-dev-choice="compromise" type="button" ${canCompromise ? "" : "disabled"}>
            <span>
              <span class="choice-title">Counter with Compromise Clause (Recommended)</span>
              <span class="choice-desc">Enforce a smaller footprint, mandatory pocket parks, and local-shop storefronts on Main Plaza.</span>
            </span>
            <span class="choice-tag">${canCompromise ? "+$3.0M \xB7 +12 Trust" : `Needs 3 Petitions (${this.sim.petitionsVerified}/3)`}</span>
          </button>
          <button class="choice-btn" data-dev-choice="rejected" type="button">
            <span>
              <span class="choice-title">Reject Corporate Bid Outright</span>
              <span class="choice-desc">Keep all 6 corridor segments 100% public. No developer cash, but strong grassroots goodwill.</span>
            </span>
            <span class="choice-tag">+10 Trust \xB7 +6 Shops/Homes</span>
          </button>
          <button class="choice-btn" data-dev-choice="accepted" type="button">
            <span>
              <span class="choice-title">Accept Quick Cash Offer</span>
              <span class="choice-desc">Take +$6.0M immediately, but privatizing Main Plaza slashes Public Trust and sparks Recall Risk.</span>
            </span>
            <span class="choice-tag" style="background:#fde8e6;color:var(--danger);">+$6.0M \xB7 -28 Trust</span>
          </button>
        </div>
      `;
        this.eventModalContent.querySelectorAll("[data-dev-choice]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.sim.resolveDeveloperBid(btn.dataset.devChoice);
          });
        });
        return;
      }
      if (this.sim.phase === "ended" && this.sim.outcome) {
        const o = this.sim.outcome;
        const kicker = o.reason === "recall_petition" ? "Recall Petition Triggered" : o.won ? "City Council Resolution Approved!" : "City Council Vote Failed";
        const title = o.reason === "recall_petition" ? "Facilitation Halted by Recall" : o.won ? `Corridor Plan Passed (${o.yesVotes}\u2013${o.noVotes})` : `Proposal Voted Down (${o.yesVotes}\u2013${o.noVotes})`;
        const seatsHtml = o.councilSeats.length > 0 ? `<div class="council-grid">${o.councilSeats.map(
          (seat) => `
                <div class="seat-card ${seat.voteYes ? "vote-yes" : "vote-no"}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:13px;">${seat.name}</strong>
                    <span class="seat-vote-badge" style="color:${seat.voteYes ? "var(--sage)" : "var(--danger)"};">${seat.voteYes ? "YES" : "NO"}</span>
                  </div>
                  <div style="font-size:11px;color:var(--ink-muted);">${seat.role}</div>
                  <div style="font-size:12px;margin-top:2px;">${seat.reason}</div>
                </div>
              `
        ).join("")}</div>` : "";
        this.eventModalContent.innerHTML = `
        <div class="modal-kicker" style="color:${o.won ? "var(--sage)" : "var(--danger)"};">${kicker}</div>
        <h2 class="modal-title">${title}</h2>
        <p class="modal-subtitle">${o.summary}</p>
        ${seatsHtml}
        <div class="score-summary">
          <div class="score-tile">
            <div class="hud-label">Council Score</div>
            <div class="hud-value">${o.finalScore}</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Consensus</div>
            <div class="hud-value">${this.sim.getConsensus()}%</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Public Trust</div>
            <div class="hud-value">${this.sim.publicTrust}%</div>
          </div>
          <div class="score-tile">
            <div class="hud-label">Petitions</div>
            <div class="hud-value">${this.sim.petitionsVerified}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button id="btn-play-again" class="primary-cta" type="button">New Facilitation</button>
        </div>
      `;
        document.getElementById("btn-play-again")?.addEventListener("click", () => {
          gameAudio.playSfx("pin_click");
          this.sim.restartGame();
        });
      }
    }
  };

  // src/main.ts
  async function boot() {
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    const sim = new CorridorSim();
    await sim.hydrateSave();
    const hud = new HudController(sim);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#e9dfc9",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [new CorridorScene(sim)]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.addEventListener("keydown", (e) => {
      if (sim.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        void gameAudio.initAndUnlock();
        sim.startGame();
        return;
      }
      if (sim.screen !== "playing") return;
      if (e.key >= "1" && e.key <= "6") {
        sim.selectSegment(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === "b" && sim.selectedSegmentId !== null) {
        sim.assignSegmentVision(sim.selectedSegmentId, "bikeway");
      } else if (e.key.toLowerCase() === "h" && sim.selectedSegmentId !== null) {
        sim.assignSegmentVision(sim.selectedSegmentId, "housing");
      } else if (e.key.toLowerCase() === "p" && sim.selectedSegmentId !== null) {
        sim.assignSegmentVision(sim.selectedSegmentId, "park");
      } else if (e.key.toLowerCase() === "m") {
        gameAudio.toggleMute();
        hud.render();
      } else if (e.key === "Escape") {
        sim.selectStakeholder(null);
      }
    });
    const handle = {
      get state() {
        return {
          screen: sim.screen,
          phase: sim.phase,
          score: sim.outcome?.finalScore ?? sim.getConsensus() * 10,
          lives: Math.max(0, Math.round(100 - sim.recallRisk)),
          budget: sim.budget,
          petitionsVerified: sim.petitionsVerified,
          publicTrust: sim.publicTrust,
          recallRisk: sim.recallRisk,
          consensus: sim.getConsensus(),
          developerDecision: sim.developerDecision,
          player: {
            selectedSegmentId: sim.selectedSegmentId,
            selectedStakeholderId: sim.selectedStakeholderId
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.render();
      },
      pause() {
        sim.setPaused(true);
        phaserGame.scene.pause("CorridorScene");
      },
      resume() {
        sim.setPaused(false);
        phaserGame.scene.resume("CorridorScene");
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXlXa1hSbS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29ycmlkb3JTY2VuZS50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENvcnJpZG9yU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Db3JyaWRvclNjZW5lJztcbmltcG9ydCB7IENvcnJpZG9yU2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gRmFsbGJhY2sgZ3JhY2VmdWxseSBpZiBmb250IGxvYWRpbmcgcmVqZWN0c1xuICB9XG5cbiAgY29uc3Qgc2ltID0gbmV3IENvcnJpZG9yU2ltKCk7XG4gIGF3YWl0IHNpbS5oeWRyYXRlU2F2ZSgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZTlkZmM5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtuZXcgQ29ycmlkb3JTY2VuZShzaW0pXSxcbiAgfTtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBhY2Nlc3NpYmlsaXR5ICYgcXVpY2sgc2VnbWVudCBlZGl0aW5nXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHNpbS5zdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNicpIHtcbiAgICAgIHNpbS5zZWxlY3RTZWdtZW50KE51bWJlcihlLmtleSkgLSAxKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdiJyAmJiBzaW0uc2VsZWN0ZWRTZWdtZW50SWQgIT09IG51bGwpIHtcbiAgICAgIHNpbS5hc3NpZ25TZWdtZW50VmlzaW9uKHNpbS5zZWxlY3RlZFNlZ21lbnRJZCwgJ2Jpa2V3YXknKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdoJyAmJiBzaW0uc2VsZWN0ZWRTZWdtZW50SWQgIT09IG51bGwpIHtcbiAgICAgIHNpbS5hc3NpZ25TZWdtZW50VmlzaW9uKHNpbS5zZWxlY3RlZFNlZ21lbnRJZCwgJ2hvdXNpbmcnKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdwJyAmJiBzaW0uc2VsZWN0ZWRTZWdtZW50SWQgIT09IG51bGwpIHtcbiAgICAgIHNpbS5hc3NpZ25TZWdtZW50VmlzaW9uKHNpbS5zZWxlY3RlZFNlZ21lbnRJZCwgJ3BhcmsnKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIGh1ZC5yZW5kZXIoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgc2ltLnNlbGVjdFN0YWtlaG9sZGVyKG51bGwpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyB0ZXN0aW5nIGFuZCBzdGF0ZSBpbnNwZWN0aW9uXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICAgIHBoYXNlOiBzaW0ucGhhc2UsXG4gICAgICAgIHNjb3JlOiBzaW0ub3V0Y29tZT8uZmluYWxTY29yZSA/PyBzaW0uZ2V0Q29uc2Vuc3VzKCkgKiAxMCxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGgucm91bmQoMTAwIC0gc2ltLnJlY2FsbFJpc2spKSxcbiAgICAgICAgYnVkZ2V0OiBzaW0uYnVkZ2V0LFxuICAgICAgICBwZXRpdGlvbnNWZXJpZmllZDogc2ltLnBldGl0aW9uc1ZlcmlmaWVkLFxuICAgICAgICBwdWJsaWNUcnVzdDogc2ltLnB1YmxpY1RydXN0LFxuICAgICAgICByZWNhbGxSaXNrOiBzaW0ucmVjYWxsUmlzayxcbiAgICAgICAgY29uc2Vuc3VzOiBzaW0uZ2V0Q29uc2Vuc3VzKCksXG4gICAgICAgIGRldmVsb3BlckRlY2lzaW9uOiBzaW0uZGV2ZWxvcGVyRGVjaXNpb24sXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHNlbGVjdGVkU2VnbWVudElkOiBzaW0uc2VsZWN0ZWRTZWdtZW50SWQsXG4gICAgICAgICAgc2VsZWN0ZWRTdGFrZWhvbGRlcklkOiBzaW0uc2VsZWN0ZWRTdGFrZWhvbGRlcklkLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICBodWQucmVuZGVyKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICBwaGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdDb3JyaWRvclNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIHBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdDb3JyaWRvclNjZW5lJyk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGluX2NsaWNrJ1xuICB8ICdwZXRpdGlvbl9jaGltZSdcbiAgfCAnYXBwcm92YWxfdXAnXG4gIHwgJ3dhcm5pbmdfY3VlJ1xuICB8ICdnYXZlbF9zdHJpa2UnXG4gIHwgJ2hlYXJpbmdfYmVsbCdcbiAgfCAndmljdG9yeV9mYW5mYXJlJztcblxuY2xhc3MgR2FtZUF1ZGlvQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29ycmlkb3JfY29uc2Vuc3VzX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NvcnJpZG9yLm1wMycsXG4gICAgICAgIHBpbl9jbGljazogJ2Fzc2V0cy9hdWRpby9waW5fY2xpY2sud2F2JyxcbiAgICAgICAgcGV0aXRpb25fY2hpbWU6ICdhc3NldHMvYXVkaW8vcGV0aXRpb25fY2hpbWUud2F2JyxcbiAgICAgICAgYXBwcm92YWxfdXA6ICdhc3NldHMvYXVkaW8vYXBwcm92YWxfdXAud2F2JyxcbiAgICAgICAgd2FybmluZ19jdWU6ICdhc3NldHMvYXVkaW8vd2FybmluZ19jdWUud2F2JyxcbiAgICAgICAgZ2F2ZWxfc3RyaWtlOiAnYXNzZXRzL2F1ZGlvL2dhdmVsX3N0cmlrZS53YXYnLFxuICAgICAgICBoZWFyaW5nX2JlbGw6ICdhc3NldHMvYXVkaW8vaGVhcmluZ19iZWxsLndhdicsXG4gICAgICAgIHZpY3RvcnlfZmFuZmFyZTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5X2ZhbmZhcmUud2F2JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNzAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuNzIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENPUlJJRE9SX1NFR01FTlRTLCBTVEFLRUhPTERFUlMgfSBmcm9tICcuLi9kYXRhJztcbmltcG9ydCB7IENvcnJpZG9yU2ltIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBTdGFrZWhvbGRlcklkLCBWaXNpb25UeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2VnbWVudFZpc3VhbCB7XG4gIGlkOiBudW1iZXI7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgZnJhbWVHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgc3RhbXBJbWc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFiZWxCZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgbGFiZWxUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG59XG5cbmludGVyZmFjZSBTdGFrZWhvbGRlclBpblZpc3VhbCB7XG4gIGlkOiBTdGFrZWhvbGRlcklkO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHJpbmdHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHVsc2VSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwb3J0cmFpdDogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBiYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBiYWRnZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIG9wcG9zZWRUYWc6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbn1cblxuaW50ZXJmYWNlIFBldGl0aW9uVmlzdWFsIHtcbiAgaWQ6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBoYWxvOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBpY29uOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhc2VZOiBudW1iZXI7XG59XG5cbmNvbnN0IFNUQU1QX0tFWVM6IFJlY29yZDxWaXNpb25UeXBlLCBzdHJpbmcgfCBudWxsPiA9IHtcbiAgZW1wdHk6IG51bGwsXG4gIGJpa2V3YXk6ICdzdGFtcF9iaWtld2F5JyxcbiAgaG91c2luZzogJ3N0YW1wX2hvdXNpbmcnLFxuICBwYXJrOiAnc3RhbXBfcGFyaycsXG4gIGNvbXByb21pc2U6ICdzdGFtcF9jb21wcm9taXNlJyxcbiAgY29ycG9yYXRlOiAnc3RhbXBfaG91c2luZycsXG59O1xuXG5leHBvcnQgY2xhc3MgQ29ycmlkb3JTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogQ29ycmlkb3JTaW07XG4gIHByaXZhdGUgbWFwU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1hcEJvdW5kcyA9IHsgeDogMCwgeTogMCwgdzogMTI4MCwgaDogNzIwIH07XG5cbiAgcHJpdmF0ZSBzZWdtZW50VmlzdWFsczogU2VnbWVudFZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgc3Rha2Vob2xkZXJQaW5zOiBTdGFrZWhvbGRlclBpblZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgcGV0aXRpb25WaXN1YWxzOiBNYXA8c3RyaW5nLCBQZXRpdGlvblZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgcHVsc2VDbG9jayA9IDA7XG5cbiAgcHJpdmF0ZSBib3VuZE9uU3RhdGVDaGFuZ2VkPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE9uU2VnbWVudFVwZGF0ZWQ/OiAoaWQ6IG51bWJlciwgdmlzaW9uOiBWaXNpb25UeXBlKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kT25QZXRpdGlvbkNvbGxlY3RlZD86IChtYXJrZXI6IHsgbng6IG51bWJlcjsgbnk6IG51bWJlcjsgZ3JhbnRWYWx1ZTogbnVtYmVyIH0pID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihzaW06IENvcnJpZG9yU2ltKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDb3JyaWRvclNjZW5lJyB9KTtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgfVxuXG4gIGluaXQoZGF0YT86IHsgc2ltPzogQ29ycmlkb3JTaW0gfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltID0gZGF0YS5zaW07XG4gICAgfVxuICAgIHRoaXMuc2VnbWVudFZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLnN0YWtlaG9sZGVyUGlucyA9IFtdO1xuICAgIHRoaXMucGV0aXRpb25WaXN1YWxzLmNsZWFyKCk7XG4gICAgdGhpcy5wdWxzZUNsb2NrID0gMDtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb3JyaWRvcl9tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NvcnJpZG9yX21hcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BvcnRyYWl0X2NvbW11dGVycycsICdhc3NldHMvc3ByaXRlcy9wb3J0cmFpdF9jb21tdXRlcnMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwb3J0cmFpdF9zaG9wcycsICdhc3NldHMvc3ByaXRlcy9wb3J0cmFpdF9zaG9wcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BvcnRyYWl0X2hvbWVvd25lcnMnLCAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfaG9tZW93bmVycy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BvcnRyYWl0X3lvdXRoJywgJ2Fzc2V0cy9zcHJpdGVzL3BvcnRyYWl0X3lvdXRoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGluX3BldGl0aW9uJywgJ2Fzc2V0cy9zcHJpdGVzL3Bpbl9wZXRpdGlvbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX2Jpa2V3YXknLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfYmlrZXdheS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX2hvdXNpbmcnLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfaG91c2luZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX3BhcmsnLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfcGFyay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX2NvbXByb21pc2UnLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfY29tcHJvbWlzZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCYWNrZ3JvdW5kQ29sb3IoJyNlOWRmYzknKTtcblxuICAgIC8vIEZ1bGwtYmxlZWQgbmVpZ2hib3Job29kIGNvcnJpZG9yIG1hcFxuICAgIHRoaXMubWFwU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvcnJpZG9yX21hcCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICB0aGlzLmJ1aWxkU2VnbWVudFZpc3VhbHMoKTtcbiAgICB0aGlzLmJ1aWxkU3Rha2Vob2xkZXJQaW5zKCk7XG5cbiAgICB0aGlzLmxheW91dEFsbCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zeW5jRnJvbVNpbSgpO1xuXG4gICAgdGhpcy5ib3VuZE9uU3RhdGVDaGFuZ2VkID0gKCkgPT4gdGhpcy5zeW5jRnJvbVNpbSgpO1xuICAgIHRoaXMuYm91bmRPblNlZ21lbnRVcGRhdGVkID0gKGlkOiBudW1iZXIpID0+IHRoaXMuYW5pbWF0ZVNlZ21lbnRQb3AoaWQpO1xuICAgIHRoaXMuYm91bmRPblBldGl0aW9uQ29sbGVjdGVkID0gKG1hcmtlcikgPT4gdGhpcy5wbGF5UGV0aXRpb25CdXJzdChtYXJrZXIpO1xuICAgIHRoaXMuYm91bmRPblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRBbGwoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLnN5bmNGcm9tU2ltKCk7XG4gICAgfTtcblxuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZS1jaGFuZ2VkJywgdGhpcy5ib3VuZE9uU3RhdGVDaGFuZ2VkKTtcbiAgICB0aGlzLnNpbS5vbignc2VnbWVudC11cGRhdGVkJywgdGhpcy5ib3VuZE9uU2VnbWVudFVwZGF0ZWQpO1xuICAgIHRoaXMuc2ltLm9uKCdwZXRpdGlvbi1jb2xsZWN0ZWQnLCB0aGlzLmJvdW5kT25QZXRpdGlvbkNvbGxlY3RlZCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRPblN0YXRlQ2hhbmdlZCkgdGhpcy5zaW0ub2ZmKCdzdGF0ZS1jaGFuZ2VkJywgdGhpcy5ib3VuZE9uU3RhdGVDaGFuZ2VkKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kT25TZWdtZW50VXBkYXRlZCkgdGhpcy5zaW0ub2ZmKCdzZWdtZW50LXVwZGF0ZWQnLCB0aGlzLmJvdW5kT25TZWdtZW50VXBkYXRlZCk7XG4gICAgICBpZiAodGhpcy5ib3VuZE9uUGV0aXRpb25Db2xsZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5zaW0ub2ZmKCdwZXRpdGlvbi1jb2xsZWN0ZWQnLCB0aGlzLmJvdW5kT25QZXRpdGlvbkNvbGxlY3RlZCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5ib3VuZE9uUmVzaXplKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbWFwVG9Xb3JsZChueDogbnVtYmVyLCBueTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5tYXBCb3VuZHMueCArIG54ICogdGhpcy5tYXBCb3VuZHMudyxcbiAgICAgIHk6IHRoaXMubWFwQm91bmRzLnkgKyBueSAqIHRoaXMubWFwQm91bmRzLmgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QWxsKHZpZXdXOiBudW1iZXIsIHZpZXdIOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldCgnY29ycmlkb3JfbWFwJykuZ2V0U291cmNlSW1hZ2UoKTtcbiAgICBjb25zdCBpbWdXID0gdGV4ID8gdGV4LndpZHRoIDogMjA0ODtcbiAgICBjb25zdCBpbWdIID0gdGV4ID8gdGV4LmhlaWdodCA6IDEwMjQ7XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCBnZW50bHkgd2hpbGUga2VlcGluZyBhbGwgNiBzZWdtZW50cyBhbmQgNCBwaW5zIHNhZmVseSBpbnNpZGUgdGhlIHZpc2libGUgZnJhbWVcbiAgICBjb25zdCBzY2FsZUNvdmVyID0gTWF0aC5tYXgodmlld1cgLyBpbWdXLCB2aWV3SCAvIGltZ0gpO1xuICAgIGNvbnN0IHNjYWxlRml0ID0gTWF0aC5taW4odmlld1cgLyBpbWdXLCB2aWV3SCAvIGltZ0gpO1xuICAgIC8vIEJsZW5kIHRvd2FyZCBmaXQgb24gdWx0cmEtdGFsbCBvciB1bHRyYS13aWRlIHZpZXdwb3J0cyBzbyBhbGwgcGlucyBzdGF5IG9uLXNjcmVlblxuICAgIGNvbnN0IHVzZVNjYWxlID0gdmlld1cgLyB2aWV3SCA+IDEuNDUgPyBNYXRoLm1heChzY2FsZUZpdCwgc2NhbGVDb3ZlciAqIDAuOTIpIDogc2NhbGVGaXQgKiAxLjA2O1xuXG4gICAgY29uc3QgZGlzcFcgPSBpbWdXICogdXNlU2NhbGU7XG4gICAgY29uc3QgZGlzcEggPSBpbWdIICogdXNlU2NhbGU7XG5cbiAgICB0aGlzLm1hcFNwcml0ZS5zZXRQb3NpdGlvbih2aWV3VyAvIDIsIHZpZXdIIC8gMik7XG4gICAgdGhpcy5tYXBTcHJpdGUuc2V0RGlzcGxheVNpemUoZGlzcFcsIGRpc3BIKTtcblxuICAgIHRoaXMubWFwQm91bmRzID0ge1xuICAgICAgeDogdmlld1cgLyAyIC0gZGlzcFcgLyAyLFxuICAgICAgeTogdmlld0ggLyAyIC0gZGlzcEggLyAyLFxuICAgICAgdzogZGlzcFcsXG4gICAgICBoOiBkaXNwSCxcbiAgICB9O1xuXG4gICAgY29uc3Qgc2VnVyA9IGRpc3BXICogMC4xNDI7XG4gICAgY29uc3Qgc2VnSCA9IGRpc3BIICogMC4xNDU7XG5cbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnNlZ21lbnRWaXN1YWxzKSB7XG4gICAgICBjb25zdCBjZmcgPSBDT1JSSURPUl9TRUdNRU5UU1t2aXMuaWRdO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5tYXBUb1dvcmxkKGNmZy5ueCwgY2ZnLm55KTtcbiAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KTtcbiAgICAgIHZpcy5oaXRab25lLnNldFNpemUoc2VnVywgc2VnSCk7XG4gICAgICB2aXMubGFiZWxCZy5zZXRQb3NpdGlvbigwLCBzZWdIICogMC41Nik7XG4gICAgICB2aXMubGFiZWxUZXh0LnNldFBvc2l0aW9uKDAsIHNlZ0ggKiAwLjU2KTtcbiAgICAgIHRoaXMucmVkcmF3U2VnbWVudFZpc3VhbCh2aXMsIHNlZ1csIHNlZ0gpO1xuICAgIH1cblxuICAgIGNvbnN0IHBpblNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odmlld1csIHZpZXdIKSAvIDcwMCwgMC42MiwgMS4wOCk7XG4gICAgZm9yIChjb25zdCBwaW4gb2YgdGhpcy5zdGFrZWhvbGRlclBpbnMpIHtcbiAgICAgIGNvbnN0IGNmZyA9IFNUQUtFSE9MREVSUy5maW5kKChzKSA9PiBzLmlkID09PSBwaW4uaWQpITtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubWFwVG9Xb3JsZChjZmcubngsIGNmZy5ueSk7XG4gICAgICAvLyBDbGFtcCBwaW5zIGluc2lkZSBIVUQgc2FmZSB6b25lc1xuICAgICAgY29uc3QgY2xhbXBlZFggPSBQaGFzZXIuTWF0aC5DbGFtcChwb3MueCwgNzYsIHZpZXdXIC0gNzYpO1xuICAgICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcChwb3MueSwgOTYsIHZpZXdIIC0gMTIwKTtcbiAgICAgIHBpbi5jb250YWluZXIuc2V0UG9zaXRpb24oY2xhbXBlZFgsIGNsYW1wZWRZKTtcbiAgICAgIHBpbi5jb250YWluZXIuc2V0U2NhbGUocGluU2NhbGUpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5wZXRpdGlvblZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IG1hcmtlciA9IHRoaXMuc2ltLnBldGl0aW9ucy5maW5kKChwKSA9PiBwLmlkID09PSBwdi5pZCk7XG4gICAgICBpZiAobWFya2VyKSB7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMubWFwVG9Xb3JsZChtYXJrZXIubngsIG1hcmtlci5ueSk7XG4gICAgICAgIHB2LmJhc2VZID0gUGhhc2VyLk1hdGguQ2xhbXAocG9zLnksIDkyLCB2aWV3SCAtIDEyNCk7XG4gICAgICAgIHB2LmNvbnRhaW5lci5zZXRQb3NpdGlvbihQaGFzZXIuTWF0aC5DbGFtcChwb3MueCwgNTgsIHZpZXdXIC0gNTgpLCBwdi5iYXNlWSk7XG4gICAgICAgIHB2LmNvbnRhaW5lci5zZXRTY2FsZShwaW5TY2FsZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNlZ21lbnRWaXN1YWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2ZnIG9mIENPUlJJRE9SX1NFR01FTlRTKSB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNSk7XG4gICAgICBjb25zdCBmcmFtZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBzdGFtcEltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGFtcF9iaWtld2F5Jykuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZFxuICAgICAgICAucmVjdGFuZ2xlKDAsIDQ0LCAxMDgsIDIyLCAweGY2ZjBlMiwgMC45MilcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNSwgMHgzYjRkNTAsIDAuNTUpO1xuXG4gICAgICBjb25zdCBsYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA0NCwgY2ZnLm5hbWUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhVUksIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjMjczNDM3JyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAgIC56b25lKDAsIDAsIDE0MCwgOTYpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0U2VnbWVudChjZmcuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2ZyYW1lR2Z4LCBzdGFtcEltZywgbGFiZWxCZywgbGFiZWxUZXh0LCBoaXRab25lXSk7XG5cbiAgICAgIHRoaXMuc2VnbWVudFZpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBjZmcuaWQsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgZnJhbWVHZngsXG4gICAgICAgIHN0YW1wSW1nLFxuICAgICAgICBsYWJlbEJnLFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd1NlZ21lbnRWaXN1YWwodmlzOiBTZWdtZW50VmlzdWFsLCBzZWdXOiBudW1iZXIsIHNlZ0g6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNlZ1N0YXRlID0gdGhpcy5zaW0uc2VnbWVudHNbdmlzLmlkXTtcbiAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zaW0uc2VsZWN0ZWRTZWdtZW50SWQgPT09IHZpcy5pZDtcblxuICAgIHZpcy5mcmFtZUdmeC5jbGVhcigpO1xuXG4gICAgLy8gQmFzZSBkYXNoZWQvYXJjaGl0ZWN0dXJhbCBvdXRsaW5lIG92ZXIgdGhlIGFiYW5kb25lZCB0cmFja3NcbiAgICBjb25zdCBzdHJva2VDb2xvciA9IGlzU2VsZWN0ZWQgPyAweGM4NWM0NCA6IHNlZ1N0YXRlLnZpc2lvbiA9PT0gJ2VtcHR5JyA/IDB4M2I0ZDUwIDogMHgyZjZjNGE7XG4gICAgY29uc3Qgc3Ryb2tlQWxwaGEgPSBpc1NlbGVjdGVkID8gMC45OCA6IHNlZ1N0YXRlLnZpc2lvbiA9PT0gJ2VtcHR5JyA/IDAuNTUgOiAwLjcyO1xuICAgIGNvbnN0IGZpbGxBbHBoYSA9IHNlZ1N0YXRlLnZpc2lvbiA9PT0gJ2VtcHR5JyA/IChpc1NlbGVjdGVkID8gMC4yNCA6IDAuMTIpIDogMC4wODtcbiAgICBjb25zdCBmaWxsQ29sb3IgPSBpc1NlbGVjdGVkID8gMHhmZmY4ZTYgOiAweGY2ZjBlMjtcblxuICAgIHZpcy5mcmFtZUdmeC5maWxsU3R5bGUoZmlsbENvbG9yLCBmaWxsQWxwaGEpO1xuICAgIHZpcy5mcmFtZUdmeC5maWxsUm91bmRlZFJlY3QoLXNlZ1cgLyAyLCAtc2VnSCAvIDIsIHNlZ1csIHNlZ0gsIDEwKTtcblxuICAgIHZpcy5mcmFtZUdmeC5saW5lU3R5bGUoaXNTZWxlY3RlZCA/IDMuNSA6IDIsIHN0cm9rZUNvbG9yLCBzdHJva2VBbHBoYSk7XG4gICAgdmlzLmZyYW1lR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KC1zZWdXIC8gMiwgLXNlZ0ggLyAyLCBzZWdXLCBzZWdILCAxMCk7XG5cbiAgICBjb25zdCBzdGFtcEtleSA9IFNUQU1QX0tFWVNbc2VnU3RhdGUudmlzaW9uXTtcbiAgICBpZiAoc3RhbXBLZXkpIHtcbiAgICAgIGlmIChzZWdTdGF0ZS52aXNpb24gPT09ICdiaWtld2F5Jykge1xuICAgICAgICB2aXMuZnJhbWVHZnguZmlsbFN0eWxlKDB4ZDhlNmQyLCAwLjkyKTtcbiAgICAgICAgdmlzLmZyYW1lR2Z4LmZpbGxSb3VuZGVkUmVjdCgtc2VnVyAvIDIgKyAyLCAtc2VnSCAvIDIgKyAyLCBzZWdXIC0gNCwgc2VnSCAtIDQsIDgpO1xuICAgICAgfVxuICAgICAgdmlzLnN0YW1wSW1nLnNldFRleHR1cmUoc3RhbXBLZXkpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAvLyBQcmVzZXJ2ZSBzdGFtcCBwcm9wb3J0aW9ucyBuaWNlbHkgaW5zaWRlIHRoZSBjb3JyaWRvciBzdHJpcFxuICAgICAgaWYgKHNlZ1N0YXRlLnZpc2lvbiA9PT0gJ2Jpa2V3YXknKSB7XG4gICAgICAgIHZpcy5zdGFtcEltZy5zZXREaXNwbGF5U2l6ZShzZWdXICogMC45Niwgc2VnSCAqIDAuNzYpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLnN0YW1wSW1nLnNldERpc3BsYXlTaXplKHNlZ1cgKiAwLjk0LCBzZWdIICogMC45Mik7XG4gICAgICB9XG4gICAgICBpZiAoc2VnU3RhdGUudmlzaW9uID09PSAnY29ycG9yYXRlJykge1xuICAgICAgICB2aXMuc3RhbXBJbWcuc2V0VGludCgweDljYTVhYik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aXMuc3RhbXBJbWcuY2xlYXJUaW50KCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHZpcy5zdGFtcEltZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICB2aXMubGFiZWxCZy5zZXRTaXplKE1hdGgubWF4KDk0LCBzZWdXICogMC43OCksIDIxKTtcbiAgICB2aXMubGFiZWxCZy5zZXRGaWxsU3R5bGUoaXNTZWxlY3RlZCA/IDB4MjczNDM3IDogMHhmNmYwZTIsIDAuOTQpO1xuICAgIHZpcy5sYWJlbFRleHQuc2V0Q29sb3IoaXNTZWxlY3RlZCA/ICcjZmRmOGVjJyA6ICcjMjczNDM3Jyk7XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVTZWdtZW50UG9wKHNlZ21lbnRJZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdmlzID0gdGhpcy5zZWdtZW50VmlzdWFsc1tzZWdtZW50SWRdO1xuICAgIGlmICghdmlzKSByZXR1cm47XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHZpcy5zdGFtcEltZyxcbiAgICAgIHNjYWxlWDogeyBmcm9tOiB2aXMuc3RhbXBJbWcuc2NhbGVYICogMC44LCB0bzogdmlzLnN0YW1wSW1nLnNjYWxlWCB9LFxuICAgICAgc2NhbGVZOiB7IGZyb206IHZpcy5zdGFtcEltZy5zY2FsZVkgKiAwLjgsIHRvOiB2aXMuc3RhbXBJbWcuc2NhbGVZIH0sXG4gICAgICBkdXJhdGlvbjogMjEwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3Rha2Vob2xkZXJQaW5zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2ZnIG9mIFNUQUtFSE9MREVSUykge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE1KTtcblxuICAgICAgY29uc3QgcHVsc2VSaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDQyLCAweDNmN2Q1OCwgMC4yMik7XG4gICAgICBjb25zdCByaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgICAgY29uc3QgcG9ydHJhaXQgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgLTIsIGNmZy5wb3J0cmFpdEtleSlcbiAgICAgICAgLnNldERpc3BsYXlTaXplKDU2LCA1Nik7XG5cbiAgICAgIC8vIENpcmN1bGFyIG1hc2sgZmVlbCB2aWEgY3Jpc3AgcGFyY2htZW50IHJpbmcgZHJhd24gb3ZlciBlZGdlc1xuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBiYWRnZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA0MiwgYCR7Y2ZnLmdyb3VwTmFtZX0gXHUwMEI3IDQwJWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhVUksIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjMjczNDM3JyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3Qgb3Bwb3NlZFRhZyA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIC00NSwgJ09QUE9TRUQhJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbERpc3BsYXksIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2MwMzkyYicsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCA5MiwgOTYpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5zaW0uc2VsZWN0U3Rha2Vob2xkZXIoY2ZnLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtwdWxzZVJpbmcsIHJpbmdHZngsIHBvcnRyYWl0LCBiYWRnZUJnLCBiYWRnZVRleHQsIG9wcG9zZWRUYWcsIGhpdFpvbmVdKTtcblxuICAgICAgdGhpcy5zdGFrZWhvbGRlclBpbnMucHVzaCh7XG4gICAgICAgIGlkOiBjZmcuaWQsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgcmluZ0dmeCxcbiAgICAgICAgcHVsc2VSaW5nLFxuICAgICAgICBwb3J0cmFpdCxcbiAgICAgICAgYmFkZ2VUZXh0LFxuICAgICAgICBiYWRnZUJnLFxuICAgICAgICBvcHBvc2VkVGFnLFxuICAgICAgICBoaXRab25lLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU3Rha2Vob2xkZXJQaW5zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcGluIG9mIHRoaXMuc3Rha2Vob2xkZXJQaW5zKSB7XG4gICAgICBjb25zdCBjZmcgPSBTVEFLRUhPTERFUlMuZmluZCgocykgPT4gcy5pZCA9PT0gcGluLmlkKSE7XG4gICAgICBjb25zdCBydCA9IHRoaXMuc2ltLnN0YWtlaG9sZGVyc1twaW4uaWRdO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2ltLnNlbGVjdGVkU3Rha2Vob2xkZXJJZCA9PT0gcGluLmlkO1xuXG4gICAgICAvLyBDb2xvciBiYXNlZCBvbiBhY3RpdmUgcHJvcG9zYWwgYXBwcm92YWxcbiAgICAgIGxldCByaW5nQ29sb3IgPSAweDNmN2Q1ODsgLy8gZ3JlZW5cbiAgICAgIGlmIChydC5hcHByb3ZhbCA8IDQ1IHx8IHJ0Lm9yZ2FuaXplZE9wcG9zaXRpb24pIHtcbiAgICAgICAgcmluZ0NvbG9yID0gMHhjMDM5MmI7IC8vIHJlZFxuICAgICAgfSBlbHNlIGlmIChydC5hcHByb3ZhbCA8IDYwKSB7XG4gICAgICAgIHJpbmdDb2xvciA9IDB4ZDY5NjJjOyAvLyBhbWJlclxuICAgICAgfVxuXG4gICAgICBwaW4ucHVsc2VSaW5nLnNldEZpbGxTdHlsZShyaW5nQ29sb3IsIHJ0LmFwcHJvdmFsIDwgNDUgPyAwLjM0IDogMC4yKTtcblxuICAgICAgcGluLnJpbmdHZnguY2xlYXIoKTtcbiAgICAgIC8vIFdhcm0gcGFyY2htZW50IGRpc2MgYmFja2luZ1xuICAgICAgcGluLnJpbmdHZnguZmlsbFN0eWxlKDB4ZjZmMGUyLCAwLjk2KTtcbiAgICAgIHBpbi5yaW5nR2Z4LmZpbGxDaXJjbGUoMCwgMCwgMzMpO1xuXG4gICAgICAvLyBPdXRlciBnbG93aW5nIGFwcHJvdmFsIHJpbmcgdHJhY2tcbiAgICAgIHBpbi5yaW5nR2Z4LmxpbmVTdHlsZSg2LCAweDI3MzQzNywgMC4xNCk7XG4gICAgICBwaW4ucmluZ0dmeC5zdHJva2VDaXJjbGUoMCwgMCwgMzUpO1xuXG4gICAgICAvLyBBY3RpdmUgYXBwcm92YWwgYXJjXG4gICAgICBjb25zdCBzdGFydEFuZ2xlID0gLU1hdGguUEkgLyAyO1xuICAgICAgY29uc3QgZW5kQW5nbGUgPSBzdGFydEFuZ2xlICsgKE1hdGguUEkgKiAyICogcnQuYXBwcm92YWwpIC8gMTAwO1xuICAgICAgcGluLnJpbmdHZngubGluZVN0eWxlKDYsIHJpbmdDb2xvciwgMSk7XG4gICAgICBwaW4ucmluZ0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHBpbi5yaW5nR2Z4LmFyYygwLCAwLCAzNSwgc3RhcnRBbmdsZSwgZW5kQW5nbGUsIGZhbHNlKTtcbiAgICAgIHBpbi5yaW5nR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgaWYgKGlzU2VsZWN0ZWQpIHtcbiAgICAgICAgcGluLnJpbmdHZngubGluZVN0eWxlKDIuNSwgMHgyNzM0MzcsIDAuOSk7XG4gICAgICAgIHBpbi5yaW5nR2Z4LnN0cm9rZUNpcmNsZSgwLCAwLCA0MSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFBpbGwgcGxhdGUgZm9yIG5hbWUgKyBwZXJjZW50YWdlXG4gICAgICBjb25zdCBzaG9ydE5hbWUgPVxuICAgICAgICBjZmcuaWQgPT09ICdob21lb3duZXJzJ1xuICAgICAgICAgID8gJ0hvbWVvd25lcnMnXG4gICAgICAgICAgOiBjZmcuaWQgPT09ICd5b3V0aCdcbiAgICAgICAgICAgID8gJ1lvdXRoJ1xuICAgICAgICAgICAgOiBjZmcuZ3JvdXBOYW1lO1xuICAgICAgcGluLmJhZGdlVGV4dC5zZXRUZXh0KGAke3Nob3J0TmFtZX0gJHtydC5hcHByb3ZhbH0lYCk7XG4gICAgICBjb25zdCB0dyA9IE1hdGgubWF4KDk4LCBwaW4uYmFkZ2VUZXh0LndpZHRoICsgMTYpO1xuICAgICAgcGluLmJhZGdlQmcuY2xlYXIoKTtcbiAgICAgIHBpbi5iYWRnZUJnLmZpbGxTdHlsZSgweGY2ZjBlMiwgMC45NSk7XG4gICAgICBwaW4uYmFkZ2VCZy5saW5lU3R5bGUoMS44LCByaW5nQ29sb3IsIDAuOTUpO1xuICAgICAgcGluLmJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KC10dyAvIDIsIDMxLCB0dywgMjIsIDExKTtcbiAgICAgIHBpbi5iYWRnZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC10dyAvIDIsIDMxLCB0dywgMjIsIDExKTtcblxuICAgICAgcGluLm9wcG9zZWRUYWcuc2V0VmlzaWJsZShydC5vcmdhbml6ZWRPcHBvc2l0aW9uKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNQZXRpdGlvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgY29uc3Qgdmlld1cgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgcGluU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih2aWV3Vywgdmlld0gpIC8gNzAwLCAwLjYyLCAxLjA4KTtcblxuICAgIGZvciAoY29uc3QgbWFya2VyIG9mIHRoaXMuc2ltLnBldGl0aW9ucykge1xuICAgICAgaWYgKG1hcmtlci5jb2xsZWN0ZWQpIGNvbnRpbnVlO1xuICAgICAgYWN0aXZlSWRzLmFkZChtYXJrZXIuaWQpO1xuXG4gICAgICBpZiAoIXRoaXMucGV0aXRpb25WaXN1YWxzLmhhcyhtYXJrZXIuaWQpKSB7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMubWFwVG9Xb3JsZChtYXJrZXIubngsIG1hcmtlci5ueSk7XG4gICAgICAgIGNvbnN0IGNsYW1wZWRYID0gUGhhc2VyLk1hdGguQ2xhbXAocG9zLngsIDU4LCB2aWV3VyAtIDU4KTtcbiAgICAgICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcChwb3MueSwgOTIsIHZpZXdIIC0gMTI0KTtcblxuICAgICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoY2xhbXBlZFgsIGNsYW1wZWRZKS5zZXREZXB0aCgxOCkuc2V0U2NhbGUocGluU2NhbGUpO1xuICAgICAgICBjb25zdCBoYWxvID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDI4LCAweGU4Yjg0YiwgMC4zNCk7XG4gICAgICAgIGNvbnN0IGljb24gPSB0aGlzLmFkZFxuICAgICAgICAgIC5pbWFnZSgwLCAwLCAncGluX3BldGl0aW9uJylcbiAgICAgICAgICAuc2V0RGlzcGxheVNpemUoNDQsIDQ0KVxuICAgICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgICAgaWNvbi5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zaW0uY29sbGVjdFBldGl0aW9uKG1hcmtlci5pZCk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnRhaW5lci5hZGQoW2hhbG8sIGljb25dKTtcbiAgICAgICAgdGhpcy5wZXRpdGlvblZpc3VhbHMuc2V0KG1hcmtlci5pZCwge1xuICAgICAgICAgIGlkOiBtYXJrZXIuaWQsXG4gICAgICAgICAgY29udGFpbmVyLFxuICAgICAgICAgIGhhbG8sXG4gICAgICAgICAgaWNvbixcbiAgICAgICAgICBiYXNlWTogY2xhbXBlZFksXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlbW92ZSBjb2xsZWN0ZWQgcGV0aXRpb25zXG4gICAgZm9yIChjb25zdCBbaWQsIHB2XSBvZiB0aGlzLnBldGl0aW9uVmlzdWFscy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgcHYuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wZXRpdGlvblZpc3VhbHMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlQZXRpdGlvbkJ1cnN0KG1hcmtlcjogeyBueDogbnVtYmVyOyBueTogbnVtYmVyOyBncmFudFZhbHVlOiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGNvbnN0IHBvcyA9IHRoaXMubWFwVG9Xb3JsZChtYXJrZXIubngsIG1hcmtlci5ueSk7XG4gICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkNsYW1wKHBvcy54LCA2MCwgdGhpcy5zY2FsZS53aWR0aCAtIDYwKTtcbiAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguQ2xhbXAocG9zLnksIDkyLCB0aGlzLnNjYWxlLmhlaWdodCAtIDEyNCk7XG5cbiAgICBjb25zdCBmbG9hdFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSAtIDEwLCBgKzEgVmVyaWZpZWQgXHUwMEI3ICskJHttYXJrZXIuZ3JhbnRWYWx1ZS50b0ZpeGVkKDEpfU1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbERpc3BsYXksIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjMjU1YTNiJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2Y2ZjBlMicsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDI1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBmbG9hdFRleHQsXG4gICAgICB5OiB5IC0gNTgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMTAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gZmxvYXRUZXh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0Zyb21TaW0oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1hcEJvdW5kcy53KSByZXR1cm47XG4gICAgY29uc3Qgc2VnVyA9IHRoaXMubWFwQm91bmRzLncgKiAwLjE0MjtcbiAgICBjb25zdCBzZWdIID0gdGhpcy5tYXBCb3VuZHMuaCAqIDAuMTQ1O1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuc2VnbWVudFZpc3VhbHMpIHtcbiAgICAgIHRoaXMucmVkcmF3U2VnbWVudFZpc3VhbCh2aXMsIHNlZ1csIHNlZ0gpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNTdGFrZWhvbGRlclBpbnMoKTtcbiAgICB0aGlzLnN5bmNQZXRpdGlvbnMoKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBkZWx0YSAvIDEwMDA7XG4gICAgdGhpcy5wdWxzZUNsb2NrICs9IGR0O1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuXG4gICAgLy8gR2VudGxlIGxpdmluZyBwdWxzZSBvbiBzdGFrZWhvbGRlciBhcHByb3ZhbCByaW5nc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zdGFrZWhvbGRlclBpbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpbiA9IHRoaXMuc3Rha2Vob2xkZXJQaW5zW2ldO1xuICAgICAgY29uc3QgcnQgPSB0aGlzLnNpbS5zdGFrZWhvbGRlcnNbcGluLmlkXTtcbiAgICAgIGNvbnN0IHNwZWVkID0gcnQuYXBwcm92YWwgPCA0NSA/IDUuMiA6IDIuMztcbiAgICAgIGNvbnN0IGFtcCA9IHJ0LmFwcHJvdmFsIDwgNDUgPyAwLjE0IDogMC4wNjtcbiAgICAgIGNvbnN0IHMgPSAxICsgTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogc3BlZWQgKyBpICogMS40KSAqIGFtcDtcbiAgICAgIHBpbi5wdWxzZVJpbmcuc2V0U2NhbGUocyk7XG4gICAgfVxuXG4gICAgLy8gR2VudGxlIGJvYmJpbmcgb24gdW5jb2xsZWN0ZWQgcmVzaWRlbnQgcGV0aXRpb24gY2xpcGJvYXJkc1xuICAgIGxldCBpZHggPSAwO1xuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5wZXRpdGlvblZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIGlkeCArPSAxO1xuICAgICAgcHYuY29udGFpbmVyLnkgPSBwdi5iYXNlWSArIE1hdGguc2luKHRoaXMucHVsc2VDbG9jayAqIDMuMSArIGlkeCAqIDEuNykgKiA1O1xuICAgICAgcHYuaGFsby5zZXRTY2FsZSgxICsgTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogMy44ICsgaWR4KSAqIDAuMTQpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIENvcnJpZG9yU2VnbWVudENvbmZpZyxcbiAgSGVhcmluZ0FjdGlvbk9wdGlvbixcbiAgU3Rha2Vob2xkZXJDb25maWcsXG4gIFN0YWtlaG9sZGVySWQsXG4gIFZpc2lvblR5cGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVklTSU9OX0NPU1RTOiBSZWNvcmQ8VmlzaW9uVHlwZSwgbnVtYmVyPiA9IHtcbiAgZW1wdHk6IDAsXG4gIGJpa2V3YXk6IDIuMCxcbiAgaG91c2luZzogMy4wLFxuICBwYXJrOiAyLjAsXG4gIGNvbXByb21pc2U6IDAsIC8vIGZ1bmRlZCB2aWEgQ29tcHJvbWlzZSBDbGF1c2UgcHVibGljIGJlbmVmaXRcbiAgY29ycG9yYXRlOiAwLCAvLyBjb3Jwb3JhdGUgYnV5b3V0XG59O1xuXG5leHBvcnQgY29uc3QgVklTSU9OX0xBQkVMUzogUmVjb3JkPFZpc2lvblR5cGUsIHN0cmluZz4gPSB7XG4gIGVtcHR5OiAnVW5hc3NpZ25lZCBSYWlsIEJlZCcsXG4gIGJpa2V3YXk6ICdQcm90ZWN0ZWQgQmlrZXdheScsXG4gIGhvdXNpbmc6ICdBZmZvcmRhYmxlIEhvdXNpbmcnLFxuICBwYXJrOiAnU3Rvcm0tUmV0ZW50aW9uIFBhcmsnLFxuICBjb21wcm9taXNlOiAnUG9ja2V0IFBhcmsgJiBMb2NhbCBTaG9wcycsXG4gIGNvcnBvcmF0ZTogJ0NvcnBvcmF0ZSBDb21wbGV4Jyxcbn07XG5cbmV4cG9ydCBjb25zdCBTVEFLRUhPTERFUlM6IFN0YWtlaG9sZGVyQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2NvbW11dGVycycsXG4gICAgZ3JvdXBOYW1lOiAnQ29tbXV0ZXJzJyxcbiAgICByZXBOYW1lOiAnTWF5YSBDaGVuJyxcbiAgICByb2xlOiAnV2VzdCBEZXBvdCBUcmFuc2l0ICYgQ3ljbGluZyBDb2FsaXRpb24nLFxuICAgIHBvcnRyYWl0S2V5OiAncG9ydHJhaXRfY29tbXV0ZXJzJyxcbiAgICBwb3J0cmFpdFVybDogJ2Fzc2V0cy9zcHJpdGVzL3BvcnRyYWl0X2NvbW11dGVycy5wbmcnLFxuICAgIG54OiAwLjE5NSxcbiAgICBueTogMC43MixcbiAgICBwcmlvcml0aWVzOiBbJ1Byb3RlY3RlZCBCaWtld2F5JywgJ0NvbnRpbnVvdXMgQ29ycmlkb3InLCAnU2FmZSBDcm9zc2luZ3MnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2hvcHMnLFxuICAgIGdyb3VwTmFtZTogJ1NtYWxsIFNob3BzJyxcbiAgICByZXBOYW1lOiAnSGVjdG9yIE1vcmFsZXMnLFxuICAgIHJvbGU6ICdNYWluIFN0cmVldCBJbmRlcGVuZGVudCBNZXJjaGFudHMnLFxuICAgIHBvcnRyYWl0S2V5OiAncG9ydHJhaXRfc2hvcHMnLFxuICAgIHBvcnRyYWl0VXJsOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfc2hvcHMucG5nJyxcbiAgICBueDogMC4zMDUsXG4gICAgbnk6IDAuMjUsXG4gICAgcHJpb3JpdGllczogWydGb290IFRyYWZmaWMnLCAnQWZmb3JkYWJsZSBIb3VzaW5nJywgJ0xvY2FsIFN0b3JlZnJvbnRzJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvbWVvd25lcnMnLFxuICAgIGdyb3VwTmFtZTogJ0Zsb29kLVpvbmUgSG9tZW93bmVycycsXG4gICAgcmVwTmFtZTogJ0V2ZWx5biBCcm9va3MnLFxuICAgIHJvbGU6ICdDcmVla3NpZGUgUmVzaWRlbnRzIEFzc29jaWF0aW9uJyxcbiAgICBwb3J0cmFpdEtleTogJ3BvcnRyYWl0X2hvbWVvd25lcnMnLFxuICAgIHBvcnRyYWl0VXJsOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfaG9tZW93bmVycy5wbmcnLFxuICAgIG54OiAwLjUwNSxcbiAgICBueTogMC43NixcbiAgICBwcmlvcml0aWVzOiBbJ1N0b3JtLVJldGVudGlvbiBQYXJrJywgJ0NyZWVrIERyYWluYWdlJywgJ0xvdyBSdW5vZmYnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAneW91dGgnLFxuICAgIGdyb3VwTmFtZTogJ05laWdoYm9yaG9vZCBZb3V0aCcsXG4gICAgcmVwTmFtZTogJ0Rldm9uIFRheWxvcicsXG4gICAgcm9sZTogJ09ha3JpZGdlIFlvdXRoICYgU2Nob29sIENvdW5jaWwnLFxuICAgIHBvcnRyYWl0S2V5OiAncG9ydHJhaXRfeW91dGgnLFxuICAgIHBvcnRyYWl0VXJsOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfeW91dGgucG5nJyxcbiAgICBueDogMC43MyxcbiAgICBueTogMC4yMyxcbiAgICBwcmlvcml0aWVzOiBbJ1NhZmUgQmlrZSBSb3V0ZXMnLCAnR3JlZW4gUGxheSBTcGFjZScsICdGYW1pbHkgSG91c2luZyddLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPUlJJRE9SX1NFR01FTlRTOiBDb3JyaWRvclNlZ21lbnRDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIG5hbWU6ICdXZXN0IERlcG90JyxcbiAgICB6b25lTm90ZTogJ1RyYW5zaXQgcGxhemEgJiBjb21tdXRlciBodWInLFxuICAgIG54OiAwLjEyNSxcbiAgICBueTogMC41MCxcbiAgICBhZmZpbml0aWVzOiB7XG4gICAgICBjb21tdXRlcnM6IHsgYmlrZXdheTogMjQsIGhvdXNpbmc6IDYsIHBhcms6IDQsIGNvbXByb21pc2U6IDE0LCBjb3Jwb3JhdGU6IC04IH0sXG4gICAgICBzaG9wczogeyBiaWtld2F5OiAxMCwgaG91c2luZzogMTIsIHBhcms6IDIsIGNvbXByb21pc2U6IDE0LCBjb3Jwb3JhdGU6IC02IH0sXG4gICAgICBob21lb3duZXJzOiB7IGJpa2V3YXk6IDQsIGhvdXNpbmc6IC0yLCBwYXJrOiAxMCwgY29tcHJvbWlzZTogOCwgY29ycG9yYXRlOiAtOCB9LFxuICAgICAgeW91dGg6IHsgYmlrZXdheTogMTAsIGhvdXNpbmc6IDYsIHBhcms6IDgsIGNvbXByb21pc2U6IDEwLCBjb3Jwb3JhdGU6IC04IH0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdNYXJrZXQgUm93JyxcbiAgICB6b25lTm90ZTogJ0FkamFjZW50IHRvIGxvY2FsIG1haW4tc3RyZWV0IHNob3BzJyxcbiAgICBueDogMC4yNzUsXG4gICAgbnk6IDAuNTAsXG4gICAgYWZmaW5pdGllczoge1xuICAgICAgY29tbXV0ZXJzOiB7IGJpa2V3YXk6IDE2LCBob3VzaW5nOiA0LCBwYXJrOiAyLCBjb21wcm9taXNlOiAxMiwgY29ycG9yYXRlOiAtNiB9LFxuICAgICAgc2hvcHM6IHsgYmlrZXdheTogMTQsIGhvdXNpbmc6IDIyLCBwYXJrOiA0LCBjb21wcm9taXNlOiAyNCwgY29ycG9yYXRlOiAtMTggfSxcbiAgICAgIGhvbWVvd25lcnM6IHsgYmlrZXdheTogNCwgaG91c2luZzogLTQsIHBhcms6IDEwLCBjb21wcm9taXNlOiAxMCwgY29ycG9yYXRlOiAtMTAgfSxcbiAgICAgIHlvdXRoOiB7IGJpa2V3YXk6IDgsIGhvdXNpbmc6IDEwLCBwYXJrOiA2LCBjb21wcm9taXNlOiAxNCwgY29ycG9yYXRlOiAtMTAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ01haW4gUGxhemEnLFxuICAgIHpvbmVOb3RlOiAnQ2VudHJhbCBqdW5jdGlvbiBuZWFyIGNyZWVrICYgc2hvcHMnLFxuICAgIG54OiAwLjQyNSxcbiAgICBueTogMC41MCxcbiAgICBhZmZpbml0aWVzOiB7XG4gICAgICBjb21tdXRlcnM6IHsgYmlrZXdheTogMTYsIGhvdXNpbmc6IDYsIHBhcms6IDYsIGNvbXByb21pc2U6IDE0LCBjb3Jwb3JhdGU6IC0xMCB9LFxuICAgICAgc2hvcHM6IHsgYmlrZXdheTogMTIsIGhvdXNpbmc6IDIwLCBwYXJrOiA2LCBjb21wcm9taXNlOiAyMiwgY29ycG9yYXRlOiAtMjAgfSxcbiAgICAgIGhvbWVvd25lcnM6IHsgYmlrZXdheTogMiwgaG91c2luZzogLTEwLCBwYXJrOiAyMCwgY29tcHJvbWlzZTogMTQsIGNvcnBvcmF0ZTogLTIyIH0sXG4gICAgICB5b3V0aDogeyBiaWtld2F5OiA4LCBob3VzaW5nOiAxMCwgcGFyazogMTIsIGNvbXByb21pc2U6IDE2LCBjb3Jwb3JhdGU6IC0xNCB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnQ3JlZWsgQmFzaW4nLFxuICAgIHpvbmVOb3RlOiAnTG93LWx5aW5nIGZsb29kcGxhaW4gYWJvdmUgdGhlIGNyZWVrJyxcbiAgICBueDogMC41NzUsXG4gICAgbnk6IDAuNTAsXG4gICAgYWZmaW5pdGllczoge1xuICAgICAgY29tbXV0ZXJzOiB7IGJpa2V3YXk6IDE0LCBob3VzaW5nOiAyLCBwYXJrOiA2LCBjb21wcm9taXNlOiAxMCwgY29ycG9yYXRlOiAtOCB9LFxuICAgICAgc2hvcHM6IHsgYmlrZXdheTogNiwgaG91c2luZzogMTAsIHBhcms6IDgsIGNvbXByb21pc2U6IDEyLCBjb3Jwb3JhdGU6IC0xMiB9LFxuICAgICAgaG9tZW93bmVyczogeyBiaWtld2F5OiAyLCBob3VzaW5nOiAtMTgsIHBhcms6IDM0LCBjb21wcm9taXNlOiAxNiwgY29ycG9yYXRlOiAtMjYgfSxcbiAgICAgIHlvdXRoOiB7IGJpa2V3YXk6IDgsIGhvdXNpbmc6IDYsIHBhcms6IDE4LCBjb21wcm9taXNlOiAxNCwgY29ycG9yYXRlOiAtMTQgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ1NjaG9vbCBTcHVyJyxcbiAgICB6b25lTm90ZTogJ0RpcmVjdCBhY2Nlc3MgdG8gdHJhY2sgJiBzY2hvb2x5YXJkJyxcbiAgICBueDogMC43MjUsXG4gICAgbnk6IDAuNTAsXG4gICAgYWZmaW5pdGllczoge1xuICAgICAgY29tbXV0ZXJzOiB7IGJpa2V3YXk6IDE2LCBob3VzaW5nOiA0LCBwYXJrOiA0LCBjb21wcm9taXNlOiAxMCwgY29ycG9yYXRlOiAtOCB9LFxuICAgICAgc2hvcHM6IHsgYmlrZXdheTogOCwgaG91c2luZzogMTIsIHBhcms6IDQsIGNvbXByb21pc2U6IDEyLCBjb3Jwb3JhdGU6IC04IH0sXG4gICAgICBob21lb3duZXJzOiB7IGJpa2V3YXk6IDQsIGhvdXNpbmc6IC00LCBwYXJrOiAxNiwgY29tcHJvbWlzZTogMTAsIGNvcnBvcmF0ZTogLTEwIH0sXG4gICAgICB5b3V0aDogeyBiaWtld2F5OiAyMCwgaG91c2luZzogMTIsIHBhcms6IDIyLCBjb21wcm9taXNlOiAxOCwgY29ycG9yYXRlOiAtMTggfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ0Vhc3QgSnVuY3Rpb24nLFxuICAgIHpvbmVOb3RlOiAnRWFzdGVybiByZXNpZGVudGlhbCAmIGdyZWVud2F5IGxpbmsnLFxuICAgIG54OiAwLjg3NSxcbiAgICBueTogMC41MCxcbiAgICBhZmZpbml0aWVzOiB7XG4gICAgICBjb21tdXRlcnM6IHsgYmlrZXdheTogMjAsIGhvdXNpbmc6IDgsIHBhcms6IDQsIGNvbXByb21pc2U6IDEyLCBjb3Jwb3JhdGU6IC02IH0sXG4gICAgICBzaG9wczogeyBiaWtld2F5OiA4LCBob3VzaW5nOiAxNiwgcGFyazogNCwgY29tcHJvbWlzZTogMTIsIGNvcnBvcmF0ZTogLTYgfSxcbiAgICAgIGhvbWVvd25lcnM6IHsgYmlrZXdheTogNCwgaG91c2luZzogLTIsIHBhcms6IDE0LCBjb21wcm9taXNlOiAxMCwgY29ycG9yYXRlOiAtOCB9LFxuICAgICAgeW91dGg6IHsgYmlrZXdheTogMTIsIGhvdXNpbmc6IDEyLCBwYXJrOiAxMiwgY29tcHJvbWlzZTogMTIsIGNvcnBvcmF0ZTogLTggfSxcbiAgICB9LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFBFVElUSU9OX1NQQVdOX1NMT1RTOiBBcnJheTx7IG54OiBudW1iZXI7IG55OiBudW1iZXI7IG5laWdoYm9yaG9vZDogc3RyaW5nIH0+ID0gW1xuICB7IG54OiAwLjE0LCBueTogMC4yNCwgbmVpZ2hib3Job29kOiAnV2VzdCBCbG9ja3MnIH0sXG4gIHsgbng6IDAuNDQsIG55OiAwLjIwLCBuZWlnaGJvcmhvb2Q6ICdNYWluIFN0cmVldCcgfSxcbiAgeyBueDogMC41Niwgbnk6IDAuMjUsIG5laWdoYm9yaG9vZDogJ09ha3JpZGdlIEhvbWVzJyB9LFxuICB7IG54OiAwLjg2LCBueTogMC4yMiwgbmVpZ2hib3Job29kOiAnU2Nob29sIENhbXB1cycgfSxcbiAgeyBueDogMC4xMSwgbnk6IDAuODAsIG5laWdoYm9yaG9vZDogJ0RlcG90IFNxdWFyZScgfSxcbiAgeyBueDogMC4zNCwgbnk6IDAuNzgsIG5laWdoYm9yaG9vZDogJ1dlc3QgQ3JlZWsnIH0sXG4gIHsgbng6IDAuNjcsIG55OiAwLjc4LCBuZWlnaGJvcmhvb2Q6ICdFYXN0IENyZWVrJyB9LFxuICB7IG54OiAwLjg4LCBueTogMC43NiwgbmVpZ2hib3Job29kOiAnQ2VkYXIgTGFuZScgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBIRUFSSU5HX0FDVElPTlNfUk9VTkRfMTogSGVhcmluZ0FjdGlvbk9wdGlvbltdID0gW1xuICB7XG4gICAgaWQ6ICdvcGVuX3FhJyxcbiAgICB0aXRsZTogJ0hvc3QgT3BlbiBMaXN0ZW5pbmcgU2Vzc2lvbicsXG4gICAgZGVzY3JpcHRpb246ICdQdWJsaXNoIGFsbCBtYXAgZHJhZnRzIHB1YmxpY2x5IGFuZCByZWNvcmQgcmVzaWRlbnQgYW1lbmRtZW50cyBmb3IgZXZlcnkgem9uZS4nLFxuICAgIHRhZzogJysxMCBUcnVzdCBcdTAwQjcgKzYgQWxsIEdyb3VwcycsXG4gICAgdHJ1c3REZWx0YTogMTAsXG4gICAgYXBwcm92YWxEZWx0YXM6IHsgY29tbXV0ZXJzOiA2LCBzaG9wczogNiwgaG9tZW93bmVyczogNiwgeW91dGg6IDYgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZHJhaW5hZ2Vfc3R1ZHknLFxuICAgIHRpdGxlOiAnQ29tbWlzc2lvbiBDcmVlayBEcmFpbmFnZSBTdHVkeScsXG4gICAgZGVzY3JpcHRpb246ICdTaGFyZSB0cmFuc3BhcmVudCBmbG9vZCBtb2RlbGluZyB3aXRoIENyZWVrc2lkZSBIb21lb3duZXJzIGFuZCBhZGQgcGVybWVhYmxlIGN1cmJzLicsXG4gICAgdGFnOiAnKzggVHJ1c3QgXHUwMEI3ICsxNiBIb21lb3duZXJzIFx1MDBCNyArNiBZb3V0aCcsXG4gICAgdHJ1c3REZWx0YTogOCxcbiAgICBhcHByb3ZhbERlbHRhczogeyBob21lb3duZXJzOiAxNiwgeW91dGg6IDYsIGNvbW11dGVyczogMiB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZXJjaGFudF92b3VjaGVyJyxcbiAgICB0aXRsZTogJ0NvLURlc2lnbiBNYWluIFN0cmVldCBDcm9zc2luZ3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnQWRkIGJpa2UgcmFja3MsIGxvYWRpbmcgYmF5cywgYW5kIHdheWZpbmRpbmcgc2lnbnMgdGhhdCBicmluZyBjb21tdXRlcnMgaW50byBsb2NhbCBzaG9wcy4nLFxuICAgIHRhZzogJys4IFRydXN0IFx1MDBCNyArMTQgU2hvcHMgXHUwMEI3ICsxMCBDb21tdXRlcnMnLFxuICAgIHRydXN0RGVsdGE6IDgsXG4gICAgYXBwcm92YWxEZWx0YXM6IHsgc2hvcHM6IDE0LCBjb21tdXRlcnM6IDEwLCB5b3V0aDogNCB9LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEhFQVJJTkdfQUNUSU9OU19ST1VORF8yOiBIZWFyaW5nQWN0aW9uT3B0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ2NvbW11bml0eV9iZW5lZml0cycsXG4gICAgdGl0bGU6ICdTaWduIENvbW11bml0eSBCZW5lZml0cyBBZ3JlZW1lbnQnLFxuICAgIGRlc2NyaXB0aW9uOiAnVXNlIHZlcmlmaWVkIHJlc2lkZW50IHBldGl0aW9ucyB0byBndWFyYW50ZWUgbG9jYWwgaGlyaW5nLCB5b3V0aCBwbGF5IHNwYWNlcywgYW5kIGZsb29kIHNhZmVndWFyZHMuJyxcbiAgICB0YWc6ICdOZWVkcyA0IFBldGl0aW9ucyBcdTAwQjcgKzEyIFRydXN0IFx1MDBCNyArMTAgQWxsJyxcbiAgICBtaW5QZXRpdGlvbnM6IDQsXG4gICAgdHJ1c3REZWx0YTogMTIsXG4gICAgYXBwcm92YWxEZWx0YXM6IHsgY29tbXV0ZXJzOiAxMCwgc2hvcHM6IDEwLCBob21lb3duZXJzOiAxMCwgeW91dGg6IDEyIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyZWVuX2dyYW50JyxcbiAgICB0aXRsZTogJ0FwcGx5IGZvciBSZWdpb25hbCBHcmVlbndheSBHcmFudCcsXG4gICAgZGVzY3JpcHRpb246ICdTdWJtaXQgeW91ciBoeWJyaWQgc2tldGNoIGZvciBzdGF0ZSBtYXRjaGluZyBmdW5kcyB0byBmaW5pc2ggcmVtYWluaW5nIGNvcnJpZG9yIHNlZ21lbnRzLicsXG4gICAgdGFnOiAnKyQzLjBNIEJ1ZGdldCBcdTAwQjcgKzYgVHJ1c3QnLFxuICAgIGJ1ZGdldERlbHRhOiAzLjAsXG4gICAgdHJ1c3REZWx0YTogNixcbiAgICBhcHByb3ZhbERlbHRhczogeyBjb21tdXRlcnM6IDYsIGhvbWVvd25lcnM6IDYsIHlvdXRoOiA2IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2V4cGVkaXRlX3ZvdGUnLFxuICAgIHRpdGxlOiAnRmFzdC1UcmFjayBIZWFyaW5nIChTa2lwIFEmQSknLFxuICAgIGRlc2NyaXB0aW9uOiAnU2F2ZSBhZG1pbmlzdHJhdGl2ZSBvdmVyaGVhZCAoKyQyLjBNKSBidXQgcmVzaWRlbnRzIHJlc2VudCBydXNoZWQgcHVibGljIGNvbW1lbnQuJyxcbiAgICB0YWc6ICcrJDIuME0gXHUwMEI3IC0xNiBUcnVzdCBcdTAwQjcgLTggQWxsJyxcbiAgICBidWRnZXREZWx0YTogMi4wLFxuICAgIHRydXN0RGVsdGE6IC0xNixcbiAgICBhcHByb3ZhbERlbHRhczogeyBjb21tdXRlcnM6IC04LCBzaG9wczogLTgsIGhvbWVvd25lcnM6IC04LCB5b3V0aDogLTggfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFN0YWtlaG9sZGVyUXVvdGUoXG4gIGlkOiBTdGFrZWhvbGRlcklkLFxuICBhcHByb3ZhbDogbnVtYmVyLFxuICBvcHBvc2VkOiBib29sZWFuLFxuICBjb3VudHM6IFJlY29yZDxWaXNpb25UeXBlLCBudW1iZXI+LFxuKTogc3RyaW5nIHtcbiAgaWYgKG9wcG9zZWQpIHtcbiAgICBzd2l0Y2ggKGlkKSB7XG4gICAgICBjYXNlICdjb21tdXRlcnMnOlxuICAgICAgICByZXR1cm4gJ1dlIHdlcmUgbGVmdCBvdXQgb2YgdGhlIGRyYWZ0ISBPdXIgY3ljbGluZyBjb2FsaXRpb24gaXMgbW9iaWxpemluZyB0byBvcHBvc2UgdGhpcyBhdCBDaXR5IENvdW5jaWwuJztcbiAgICAgIGNhc2UgJ3Nob3BzJzpcbiAgICAgICAgcmV0dXJuICdNYWluIFN0cmVldCBtZXJjaGFudHMgZmVlbCBpZ25vcmVkLiBXaXRob3V0IGZvb3QgdHJhZmZpYyBhbmQgbG9jYWwgcHJvdGVjdGlvbiwgd2UgYXJlIHJhbGx5aW5nIE5PIHZvdGVzLic7XG4gICAgICBjYXNlICdob21lb3duZXJzJzpcbiAgICAgICAgcmV0dXJuICdQYXZpbmcgbmVhciB0aGUgY3JlZWsgcHV0cyBvdXIgYmFzZW1lbnRzIHVuZGVyd2F0ZXIhIENyZWVrc2lkZSByZXNpZGVudHMgYXJlIG9yZ2FuaXppbmcgYWdhaW5zdCB0aGlzIHBsYW4uJztcbiAgICAgIGNhc2UgJ3lvdXRoJzpcbiAgICAgICAgcmV0dXJuICdZb3UgZm9yZ290IHRoZSBzY2hvb2x5YXJkIGFuZCBvdXIgZmFtaWxpZXMuIFN0dWRlbnRzIGFuZCBwYXJlbnRzIGFyZSBwYWNraW5nIHRoZSBjb3VuY2lsIGNoYW1iZXIgdG8gcHJvdGVzdC4nO1xuICAgIH1cbiAgfVxuXG4gIGlmIChhcHByb3ZhbCA+PSA2OCkge1xuICAgIHN3aXRjaCAoaWQpIHtcbiAgICAgIGNhc2UgJ2NvbW11dGVycyc6XG4gICAgICAgIHJldHVybiAnVGhpcyBncmVlbndheSBsaW5rIGZpbmFsbHkgZ2l2ZXMgY3ljbGlzdHMgYW5kIGRlcG90IGNvbW11dGVycyBhIHNhZmUsIGNvbm5lY3RlZCByb3V0ZSBhY3Jvc3MgdG93biEnO1xuICAgICAgY2FzZSAnc2hvcHMnOlxuICAgICAgICByZXR1cm4gJ0Zvb3QgdHJhZmZpYyBmcm9tIHRoZSBob3VzaW5nIGFuZCBiaWtld2F5IHdpbGwga2VlcCBvdXIgaW5kZXBlbmRlbnQgc3RvcmVmcm9udHMgdGhyaXZpbmcgZm9yIHllYXJzLic7XG4gICAgICBjYXNlICdob21lb3duZXJzJzpcbiAgICAgICAgcmV0dXJuICdUaGUgc3Rvcm0tcmV0ZW50aW9uIGJhc2lucyBhYm92ZSB0aGUgY3JlZWsgZ2l2ZSBvdXIgbmVpZ2hib3Job29kIHJlYWwgZmxvb2QgcHJvdGVjdGlvbiBhbmQgYmVhdXR5Lic7XG4gICAgICBjYXNlICd5b3V0aCc6XG4gICAgICAgIHJldHVybiAnU2FmZSBwYXRocyB0byB0aGUgdHJhY2ssIGdyZWVuIGhhbmdvdXRzLCBhbmQgaG91c2luZyBmb3IgbG9jYWwgZmFtaWxpZXNcdTIwMTR3ZSBhcmUgcHJvdWQgdG8gYmFjayB0aGlzISc7XG4gICAgfVxuICB9XG5cbiAgaWYgKGFwcHJvdmFsID49IDQ1KSB7XG4gICAgc3dpdGNoIChpZCkge1xuICAgICAgY2FzZSAnY29tbXV0ZXJzJzpcbiAgICAgICAgcmV0dXJuIGNvdW50cy5iaWtld2F5IDwgMlxuICAgICAgICAgID8gJ0EgcHJvbWlzaW5nIHN0YXJ0LCB0aG91Z2ggYWRkaW5nIGFub3RoZXIgUHJvdGVjdGVkIEJpa2V3YXkgc2VnbWVudCBuZWFyIHRoZSBkZXBvdHMgd291bGQgc2VhbCBvdXIgc3VwcG9ydC4nXG4gICAgICAgICAgOiAnV2UgYXBwcmVjaWF0ZSBiZWluZyBoZWFyZC4gS2VlcCB0aGUgY29ycmlkb3IgY29ubmVjdGVkIGFzIHlvdSBmaW5hbGl6ZSB0aGUgaHlicmlkIHByb3Bvc2FsLic7XG4gICAgICBjYXNlICdzaG9wcyc6XG4gICAgICAgIHJldHVybiBjb3VudHMuaG91c2luZyA8IDFcbiAgICAgICAgICA/ICdQYXJrcyBhcmUgbG92ZWx5LCBidXQgQWZmb3JkYWJsZSBIb3VzaW5nIG9yIGEgUG9ja2V0IFBhcmsgbmVhciBNYXJrZXQgUm93IHdvdWxkIGJyaW5nIHN0ZWFkeSBjdXN0b21lcnMuJ1xuICAgICAgICAgIDogJ0dvb2QgbW9tZW50dW0gZm9yIE1haW4gU3RyZWV0XHUyMDE0anVzdCBrZWVwIGNvcnBvcmF0ZSBjaGFpbnMgZnJvbSBjcm93ZGluZyBvdXQgb3VyIGxvY2FsIHNob3BzLic7XG4gICAgICBjYXNlICdob21lb3duZXJzJzpcbiAgICAgICAgcmV0dXJuIGNvdW50cy5wYXJrIDwgMVxuICAgICAgICAgID8gJ1BsZWFzZSBhc3NpZ24gU3Rvcm0tUmV0ZW50aW9uIFBhcmsgc3BhY2UgbmVhciBDcmVlayBCYXNpbiBiZWZvcmUgd2UgY2FuIGZ1bGx5IGVuZG9yc2UgdGhlIHBsYW4uJ1xuICAgICAgICAgIDogJ1dlIGFyZSBjYXV0aW91c2x5IG9wdGltaXN0aWMgYXMgbG9uZyBhcyBydW5vZmYgc3RheXMgY29udHJvbGxlZCBhbG9uZyB0aGUgY3JlZWsuJztcbiAgICAgIGNhc2UgJ3lvdXRoJzpcbiAgICAgICAgcmV0dXJuICdXZSBsaWtlIHRoZSBkaXJlY3Rpb24hIEFkZGluZyBhIFN0b3JtIFBhcmsgb3IgQmlrZXdheSBieSB0aGUgU2Nob29sIFNwdXIgd291bGQgcmVhbGx5IHdpbiB1cyBvdmVyLic7XG4gICAgfVxuICB9XG5cbiAgc3dpdGNoIChpZCkge1xuICAgIGNhc2UgJ2NvbW11dGVycyc6XG4gICAgICByZXR1cm4gJ1JpZ2h0IG5vdyB0aGlzIHBsYW4gbGVhdmVzIGNvbW11dGVycyBzdHJhbmRlZCB3aXRoIGRpc2Nvbm5lY3RlZCBjcm9zc2luZ3MuIFdlIG5lZWQgUHJvdGVjdGVkIEJpa2V3YXlzISc7XG4gICAgY2FzZSAnc2hvcHMnOlxuICAgICAgcmV0dXJuICdOb3RoaW5nIGhlcmUgYnJpbmdzIHNob3BwZXJzIHRvIE1hcmtldCBSb3dcdTIwMTRhbmQgY29ycG9yYXRlIHNwcmF3bCB3b3VsZCBodXJ0IG91ciBzbWFsbCBidXNpbmVzc2VzLic7XG4gICAgY2FzZSAnaG9tZW93bmVycyc6XG4gICAgICByZXR1cm4gJ1dhcm5pbmc6IENyZWVrIEJhc2luIGhhcyBubyBmbG9vZCByZXRlbnRpb24hIEhlYXZ5IHJhaW4gd2lsbCBmbG9vZCBvdXIgaG9tZXMgaWYgdGhpcyBwYXNzZXMuJztcbiAgICBjYXNlICd5b3V0aCc6XG4gICAgICByZXR1cm4gJ1doZXJlIGRvIHN0dWRlbnRzIHdhbGssIGJpa2UsIG9yIGdhdGhlcj8gUGxlYXNlIGluY2x1ZGUgc2FmZSByb3V0ZXMgYW5kIGdyZWVuIHNwYWNlIGJ5IHRoZSBzY2hvb2wuJztcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgYnVpbGRTdGFrZWhvbGRlclF1b3RlLFxuICBDT1JSSURPUl9TRUdNRU5UUyxcbiAgSEVBUklOR19BQ1RJT05TX1JPVU5EXzEsXG4gIEhFQVJJTkdfQUNUSU9OU19ST1VORF8yLFxuICBQRVRJVElPTl9TUEFXTl9TTE9UUyxcbiAgU1RBS0VIT0xERVJTLFxuICBWSVNJT05fQ09TVFMsXG4gIFZJU0lPTl9MQUJFTFMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBDb3JyaWRvclNlZ21lbnRTdGF0ZSxcbiAgQ291bmNpbFNlYXRWb3RlLFxuICBFbmRPdXRjb21lLFxuICBHYW1lUGhhc2UsXG4gIEdhbWVTY3JlZW4sXG4gIEhlYXJpbmdBY3Rpb25PcHRpb24sXG4gIFBldGl0aW9uTWFya2VyLFxuICBTYXZlUmVjb3JkLFxuICBTdGFrZWhvbGRlcklkLFxuICBTdGFrZWhvbGRlclJ1bnRpbWUsXG4gIFZpc2lvblR5cGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVSZWNvcmQgPSB7IGJlc3RTY29yZTogMCwgd2luczogMCB9O1xuXG5leHBvcnQgY2xhc3MgQ29ycmlkb3JTaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwaGFzZTogR2FtZVBoYXNlID0gJ3BsYW5uaW5nXzEnO1xuICBidWRnZXQgPSAxMC4wO1xuICBwZXRpdGlvbnNWZXJpZmllZCA9IDA7XG4gIHB1YmxpY1RydXN0ID0gNjg7XG4gIHJlY2FsbFJpc2sgPSAwO1xuICBkZXZlbG9wZXJEZWNpc2lvbjogJ3BlbmRpbmcnIHwgJ2NvbXByb21pc2UnIHwgJ3JlamVjdGVkJyB8ICdhY2NlcHRlZCcgPSAncGVuZGluZyc7XG5cbiAgc2VsZWN0ZWRTZWdtZW50SWQ6IG51bWJlciB8IG51bGwgPSAwO1xuICBzZWxlY3RlZFN0YWtlaG9sZGVySWQ6IFN0YWtlaG9sZGVySWQgfCBudWxsID0gbnVsbDtcblxuICBzZWdtZW50czogQ29ycmlkb3JTZWdtZW50U3RhdGVbXSA9IFtdO1xuICBzdGFrZWhvbGRlcnM6IFJlY29yZDxTdGFrZWhvbGRlcklkLCBTdGFrZWhvbGRlclJ1bnRpbWU+ID0ge30gYXMgUmVjb3JkPFxuICAgIFN0YWtlaG9sZGVySWQsXG4gICAgU3Rha2Vob2xkZXJSdW50aW1lXG4gID47XG4gIHBldGl0aW9uczogUGV0aXRpb25NYXJrZXJbXSA9IFtdO1xuICBvdXRjb21lOiBFbmRPdXRjb21lIHwgbnVsbCA9IG51bGw7XG4gIHNhdmVSZWNvcmQ6IFNhdmVSZWNvcmQgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgbmV4dFBldGl0aW9uU3Bhd25BdCA9IDQuNTtcbiAgcHJpdmF0ZSBwZXRpdGlvblNlcmlhbCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgfVxuXG4gIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlUmVjb3JkPignY29ycmlkb3JfY29uc2Vuc3VzX3JlY29yZCcsIERFRkFVTFRfU0FWRSk7XG4gICAgdGhpcy5zYXZlUmVjb3JkID0ge1xuICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U2NvcmUpID8gcmF3LmJlc3RTY29yZSA6IDAsXG4gICAgICB3aW5zOiBOdW1iZXIuaXNGaW5pdGUocmF3Py53aW5zKSA/IHJhdy53aW5zIDogMCxcbiAgICB9O1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcpO1xuICB9XG5cbiAgcmVzZXRSdW5TdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3BsYW5uaW5nXzEnO1xuICAgIHRoaXMuYnVkZ2V0ID0gMTAuMDtcbiAgICB0aGlzLnBldGl0aW9uc1ZlcmlmaWVkID0gMDtcbiAgICB0aGlzLnB1YmxpY1RydXN0ID0gNjg7XG4gICAgdGhpcy5yZWNhbGxSaXNrID0gMDtcbiAgICB0aGlzLmRldmVsb3BlckRlY2lzaW9uID0gJ3BlbmRpbmcnO1xuICAgIHRoaXMuc2VsZWN0ZWRTZWdtZW50SWQgPSAwO1xuICAgIHRoaXMuc2VsZWN0ZWRTdGFrZWhvbGRlcklkID0gbnVsbDtcbiAgICB0aGlzLm91dGNvbWUgPSBudWxsO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5uZXh0UGV0aXRpb25TcGF3bkF0ID0gMy41O1xuICAgIHRoaXMucGV0aXRpb25TZXJpYWwgPSAwO1xuXG4gICAgdGhpcy5zZWdtZW50cyA9IENPUlJJRE9SX1NFR01FTlRTLm1hcCgoc2VnKSA9PiAoe1xuICAgICAgaWQ6IHNlZy5pZCxcbiAgICAgIHZpc2lvbjogJ2VtcHR5JyxcbiAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5zdGFrZWhvbGRlcnMgPSB7XG4gICAgICBjb21tdXRlcnM6IHtcbiAgICAgICAgaWQ6ICdjb21tdXRlcnMnLFxuICAgICAgICBhcHByb3ZhbDogNDAsXG4gICAgICAgIGJvbnVzQXBwcm92YWw6IDAsXG4gICAgICAgIG9yZ2FuaXplZE9wcG9zaXRpb246IGZhbHNlLFxuICAgICAgICBxdW90ZTogJycsXG4gICAgICB9LFxuICAgICAgc2hvcHM6IHtcbiAgICAgICAgaWQ6ICdzaG9wcycsXG4gICAgICAgIGFwcHJvdmFsOiA0MCxcbiAgICAgICAgYm9udXNBcHByb3ZhbDogMCxcbiAgICAgICAgb3JnYW5pemVkT3Bwb3NpdGlvbjogZmFsc2UsXG4gICAgICAgIHF1b3RlOiAnJyxcbiAgICAgIH0sXG4gICAgICBob21lb3duZXJzOiB7XG4gICAgICAgIGlkOiAnaG9tZW93bmVycycsXG4gICAgICAgIGFwcHJvdmFsOiA0MCxcbiAgICAgICAgYm9udXNBcHByb3ZhbDogMCxcbiAgICAgICAgb3JnYW5pemVkT3Bwb3NpdGlvbjogZmFsc2UsXG4gICAgICAgIHF1b3RlOiAnJyxcbiAgICAgIH0sXG4gICAgICB5b3V0aDoge1xuICAgICAgICBpZDogJ3lvdXRoJyxcbiAgICAgICAgYXBwcm92YWw6IDQwLFxuICAgICAgICBib251c0FwcHJvdmFsOiAwLFxuICAgICAgICBvcmdhbml6ZWRPcHBvc2l0aW9uOiBmYWxzZSxcbiAgICAgICAgcXVvdGU6ICcnLFxuICAgICAgfSxcbiAgICB9O1xuXG4gICAgLy8gU3Bhd24gMyBpbml0aWFsIHZlcmlmaWVkLXJlYWR5IHJlc2lkZW50IHBldGl0aW9uIG1hcmtlcnMgYWNyb3NzIHRoZSBuZWlnaGJvcmhvb2RcbiAgICB0aGlzLnBldGl0aW9ucyA9IFtdO1xuICAgIHRoaXMuc3Bhd25QZXRpdGlvbkF0U2xvdCgwKTtcbiAgICB0aGlzLnNwYXduUGV0aXRpb25BdFNsb3QoNCk7XG4gICAgdGhpcy5zcGF3blBldGl0aW9uQXRTbG90KDYpO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbHMoKTtcbiAgfVxuXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVtaXQoJ3N0YXRlLWNoYW5nZWQnKTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ1RhcCByYWlsIGNvcnJpZG9yIHNlZ21lbnRzIHRvIHBsYW4sIGFuZCBjb2xsZWN0IGdsb3dpbmcgcmVzaWRlbnQgcGV0aXRpb25zIScpO1xuICB9XG5cbiAgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldFJ1blN0YXRlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gICAgdGhpcy5lbWl0KCd0b2FzdCcsICdOZXcgZmFjaWxpdGF0aW9uIHN0YXJ0ZWQuIEJ1aWxkIGNvbnNlbnN1cyBhY3Jvc3MgYWxsIDQgbmVpZ2hib3Job29kcyEnKTtcbiAgfVxuXG4gIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgc2VsZWN0U2VnbWVudChpZDogbnVtYmVyIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRTZWdtZW50SWQgPSBpZDtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlLWNoYW5nZWQnKTtcbiAgfVxuXG4gIHNlbGVjdFN0YWtlaG9sZGVyKGlkOiBTdGFrZWhvbGRlcklkIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRTdGFrZWhvbGRlcklkID0gaWQ7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gIH1cblxuICBnZXRDb25zZW5zdXMoKTogbnVtYmVyIHtcbiAgICBjb25zdCB2YWxzID0gU1RBS0VIT0xERVJTLm1hcCgocykgPT4gdGhpcy5zdGFrZWhvbGRlcnNbcy5pZF0uYXBwcm92YWwpO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHZhbHMucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCkgLyB2YWxzLmxlbmd0aCk7XG4gIH1cblxuICBnZXRBc3NpZ25lZENvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuc2VnbWVudHMuZmlsdGVyKChzKSA9PiBzLnZpc2lvbiAhPT0gJ2VtcHR5JykubGVuZ3RoO1xuICB9XG5cbiAgZ2V0VmlzaW9uQ291bnRzKCk6IFJlY29yZDxWaXNpb25UeXBlLCBudW1iZXI+IHtcbiAgICBjb25zdCBjb3VudHM6IFJlY29yZDxWaXNpb25UeXBlLCBudW1iZXI+ID0ge1xuICAgICAgZW1wdHk6IDAsXG4gICAgICBiaWtld2F5OiAwLFxuICAgICAgaG91c2luZzogMCxcbiAgICAgIHBhcms6IDAsXG4gICAgICBjb21wcm9taXNlOiAwLFxuICAgICAgY29ycG9yYXRlOiAwLFxuICAgIH07XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5zZWdtZW50cykge1xuICAgICAgY291bnRzW3NlZy52aXNpb25dICs9IDE7XG4gICAgfVxuICAgIHJldHVybiBjb3VudHM7XG4gIH1cblxuICBhc3NpZ25TZWdtZW50VmlzaW9uKHNlZ21lbnRJZDogbnVtYmVyLCB2aXNpb246IFZpc2lvblR5cGUpOiB7IG9rOiBib29sZWFuOyBtZXNzYWdlPzogc3RyaW5nIH0ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4geyBvazogZmFsc2UgfTtcbiAgICBpZiAoXG4gICAgICB0aGlzLnBoYXNlICE9PSAncGxhbm5pbmdfMScgJiZcbiAgICAgIHRoaXMucGhhc2UgIT09ICdwbGFubmluZ18yJyAmJlxuICAgICAgdGhpcy5waGFzZSAhPT0gJ3BsYW5uaW5nXzMnXG4gICAgKSB7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6ICdGaW5pc2ggdGhlIGN1cnJlbnQgY2l2aWMgc2Vzc2lvbiBmaXJzdC4nIH07XG4gICAgfVxuXG4gICAgY29uc3Qgc2VnID0gdGhpcy5zZWdtZW50c1tzZWdtZW50SWRdO1xuICAgIGlmICghc2VnKSByZXR1cm4geyBvazogZmFsc2UgfTtcbiAgICBpZiAoc2VnLmxvY2tlZCkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiAnVGhpcyBzZWdtZW50IGlzIGxvY2tlZCBieSBhIHNpZ25lZCBhZ3JlZW1lbnQuJyB9O1xuICAgIH1cbiAgICBpZiAoc2VnLnZpc2lvbiA9PT0gdmlzaW9uKSB7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSB9O1xuICAgIH1cblxuICAgIGNvbnN0IHJlZnVuZCA9IFZJU0lPTl9DT1NUU1tzZWcudmlzaW9uXSB8fCAwO1xuICAgIGNvbnN0IGNvc3QgPSBWSVNJT05fQ09TVFNbdmlzaW9uXSB8fCAwO1xuICAgIGNvbnN0IHByb2plY3RlZEJ1ZGdldCA9IE1hdGgucm91bmQoKHRoaXMuYnVkZ2V0ICsgcmVmdW5kIC0gY29zdCkgKiAxMCkgLyAxMDtcblxuICAgIGlmIChwcm9qZWN0ZWRCdWRnZXQgPCAwKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICd3YXJuaW5nX2N1ZScpO1xuICAgICAgdGhpcy5lbWl0KFxuICAgICAgICAndG9hc3QnLFxuICAgICAgICBgTmVlZCAkJHtjb3N0LnRvRml4ZWQoMSl9TSBmb3IgJHtWSVNJT05fTEFCRUxTW3Zpc2lvbl19LiBWZXJpZnkgbW9yZSByZXNpZGVudCBwZXRpdGlvbnMgZm9yIGNpdmljIGdyYW50cyFgLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJ0luc3VmZmljaWVudCBidWRnZXQuJyB9O1xuICAgIH1cblxuICAgIGNvbnN0IHByZXZDb25zZW5zdXMgPSB0aGlzLmdldENvbnNlbnN1cygpO1xuICAgIHRoaXMuYnVkZ2V0ID0gcHJvamVjdGVkQnVkZ2V0O1xuICAgIHNlZy52aXNpb24gPSB2aXNpb247XG4gICAgdGhpcy5zZWxlY3RlZFNlZ21lbnRJZCA9IHNlZ21lbnRJZDtcbiAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFscygpO1xuXG4gICAgY29uc3QgbmV3Q29uc2Vuc3VzID0gdGhpcy5nZXRDb25zZW5zdXMoKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsIG5ld0NvbnNlbnN1cyA+IHByZXZDb25zZW5zdXMgPyAnYXBwcm92YWxfdXAnIDogJ3Bpbl9jbGljaycpO1xuICAgIHRoaXMuZW1pdCgnc2VnbWVudC11cGRhdGVkJywgc2VnbWVudElkLCB2aXNpb24pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcpO1xuICAgIHJldHVybiB7IG9rOiB0cnVlIH07XG4gIH1cblxuICBjb2xsZWN0UGV0aXRpb24ocGV0aXRpb25JZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBtYXJrZXIgPSB0aGlzLnBldGl0aW9ucy5maW5kKChwKSA9PiBwLmlkID09PSBwZXRpdGlvbklkICYmICFwLmNvbGxlY3RlZCk7XG4gICAgaWYgKCFtYXJrZXIpIHJldHVybiBmYWxzZTtcblxuICAgIG1hcmtlci5jb2xsZWN0ZWQgPSB0cnVlO1xuICAgIHRoaXMucGV0aXRpb25zVmVyaWZpZWQgKz0gMTtcbiAgICB0aGlzLmJ1ZGdldCA9IE1hdGgucm91bmQoKHRoaXMuYnVkZ2V0ICsgbWFya2VyLmdyYW50VmFsdWUpICogMTApIC8gMTA7XG4gICAgdGhpcy5hZGp1c3RUcnVzdChtYXJrZXIudHJ1c3RCb251cyk7XG5cbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdwZXRpdGlvbl9jaGltZScpO1xuICAgIHRoaXMuZW1pdCgncGV0aXRpb24tY29sbGVjdGVkJywgbWFya2VyKTtcbiAgICB0aGlzLmVtaXQoXG4gICAgICAndG9hc3QnLFxuICAgICAgYFZlcmlmaWVkICR7bWFya2VyLm5laWdoYm9yaG9vZH0gcGV0aXRpb24hICskJHttYXJrZXIuZ3JhbnRWYWx1ZS50b0ZpeGVkKDEpfU0gQ2l2aWMgR3JhbnQgJiArJHttYXJrZXIudHJ1c3RCb251c30gVHJ1c3QuYCxcbiAgICApO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBldGl0aW9uQXRTbG90KHNsb3RJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdCA9IFBFVElUSU9OX1NQQVdOX1NMT1RTW3Nsb3RJbmRleCAlIFBFVElUSU9OX1NQQVdOX1NMT1RTLmxlbmd0aF07XG4gICAgdGhpcy5wZXRpdGlvblNlcmlhbCArPSAxO1xuICAgIHRoaXMucGV0aXRpb25zLnB1c2goe1xuICAgICAgaWQ6IGBwZXRfJHt0aGlzLnBldGl0aW9uU2VyaWFsfWAsXG4gICAgICBueDogc2xvdC5ueCxcbiAgICAgIG55OiBzbG90Lm55LFxuICAgICAgbmVpZ2hib3Job29kOiBzbG90Lm5laWdoYm9yaG9vZCxcbiAgICAgIGdyYW50VmFsdWU6IDEuNSxcbiAgICAgIHRydXN0Qm9udXM6IDQsXG4gICAgICBjb2xsZWN0ZWQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVNwYXduTmV4dFBldGl0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMucGV0aXRpb25zLmZpbHRlcigocCkgPT4gIXAuY29sbGVjdGVkKTtcbiAgICBpZiAoYWN0aXZlLmxlbmd0aCA+PSAzIHx8IHRoaXMucGV0aXRpb25zLmxlbmd0aCA+PSBQRVRJVElPTl9TUEFXTl9TTE9UUy5sZW5ndGggKyA0KSByZXR1cm47XG4gICAgY29uc3QgdXNlZENvb3JkcyA9IG5ldyBTZXQoYWN0aXZlLm1hcCgocCkgPT4gYCR7cC5ueH0sJHtwLm55fWApKTtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gUEVUSVRJT05fU1BBV05fU0xPVFMubWFwKChzLCBpZHgpID0+ICh7IHMsIGlkeCB9KSkuZmlsdGVyKFxuICAgICAgKHsgcyB9KSA9PiAhdXNlZENvb3Jkcy5oYXMoYCR7cy5ueH0sJHtzLm55fWApLFxuICAgICk7XG4gICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgcGljayA9IGNhbmRpZGF0ZXNbdGhpcy5wZXRpdGlvblNlcmlhbCAlIGNhbmRpZGF0ZXMubGVuZ3RoXTtcbiAgICB0aGlzLnNwYXduUGV0aXRpb25BdFNsb3QocGljay5pZHgpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcpO1xuICB9XG5cbiAgcmVjb21wdXRlQXBwcm92YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50cyA9IHRoaXMuZ2V0VmlzaW9uQ291bnRzKCk7XG4gICAgY29uc3QgaGFzSHlicmlkID1cbiAgICAgIGNvdW50cy5iaWtld2F5ID49IDEgJiYgKGNvdW50cy5ob3VzaW5nID49IDEgfHwgY291bnRzLmNvbXByb21pc2UgPj0gMSkgJiYgY291bnRzLnBhcmsgPj0gMTtcblxuICAgIGZvciAoY29uc3QgY2ZnIG9mIFNUQUtFSE9MREVSUykge1xuICAgICAgY29uc3QgcnQgPSB0aGlzLnN0YWtlaG9sZGVyc1tjZmcuaWRdO1xuICAgICAgbGV0IHNjb3JlID0gMjQgKyBydC5ib251c0FwcHJvdmFsO1xuXG4gICAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLnNlZ21lbnRzKSB7XG4gICAgICAgIGlmIChzZWcudmlzaW9uID09PSAnZW1wdHknKSBjb250aW51ZTtcbiAgICAgICAgY29uc3Qgc2VnQ2ZnID0gQ09SUklET1JfU0VHTUVOVFNbc2VnLmlkXTtcbiAgICAgICAgc2NvcmUgKz0gc2VnQ2ZnLmFmZmluaXRpZXNbY2ZnLmlkXVtzZWcudmlzaW9uXSA/PyAwO1xuICAgICAgfVxuXG4gICAgICAvLyBDb250aW51aXR5IGJvbnVzIGZvciBjb21tdXRlcnMgaWYgMisgYmlrZXdheSBzZWdtZW50cyBleGlzdFxuICAgICAgaWYgKGNmZy5pZCA9PT0gJ2NvbW11dGVycycgJiYgY291bnRzLmJpa2V3YXkgPj0gMikge1xuICAgICAgICBzY29yZSArPSAxMDtcbiAgICAgIH1cbiAgICAgIC8vIEh5YnJpZCB2aXNpb24gc3luZXJneSBib251cyBmb3IgYWxsIHN0YWtlaG9sZGVyc1xuICAgICAgaWYgKGhhc0h5YnJpZCkge1xuICAgICAgICBzY29yZSArPSA4O1xuICAgICAgfVxuICAgICAgLy8gVmVyaWZpZWQgcmVzaWRlbnQgcGV0aXRpb25zIGdlbnRseSBib29zdCBjaXZpYyBjb25maWRlbmNlXG4gICAgICBzY29yZSArPSBNYXRoLm1pbig4LCB0aGlzLnBldGl0aW9uc1ZlcmlmaWVkICogMS41KTtcblxuICAgICAgcnQuYXBwcm92YWwgPSBNYXRoLm1heCg1LCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoc2NvcmUpKSk7XG4gICAgICBydC5xdW90ZSA9IGJ1aWxkU3Rha2Vob2xkZXJRdW90ZShjZmcuaWQsIHJ0LmFwcHJvdmFsLCBydC5vcmdhbml6ZWRPcHBvc2l0aW9uLCBjb3VudHMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRqdXN0VHJ1c3QoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVibGljVHJ1c3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQodGhpcy5wdWJsaWNUcnVzdCArIGRlbHRhKSkpO1xuICAgIGlmICh0aGlzLnB1YmxpY1RydXN0IDwgNDApIHtcbiAgICAgIHRoaXMucmVjYWxsUmlzayA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCh0aGlzLnJlY2FsbFJpc2sgKyAoNDAgLSB0aGlzLnB1YmxpY1RydXN0KSAqIDAuNjUpKTtcbiAgICB9IGVsc2UgaWYgKGRlbHRhID4gMCAmJiB0aGlzLnJlY2FsbFJpc2sgPiAwKSB7XG4gICAgICB0aGlzLnJlY2FsbFJpc2sgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHRoaXMucmVjYWxsUmlzayAtIGRlbHRhICogMS40KSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHVibGljVHJ1c3QgPD0gMCB8fCB0aGlzLnJlY2FsbFJpc2sgPj0gMTAwKSB7XG4gICAgICB0aGlzLnRyaWdnZXJSZWNhbGxEZWZlYXQoKTtcbiAgICB9XG4gIH1cblxuICB0cmlnZ2VyUGhhc2VBY3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAncGxhbm5pbmdfMScpIHtcbiAgICAgIGlmICh0aGlzLmdldEFzc2lnbmVkQ291bnQoKSA8IDIpIHtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnd2FybmluZ19jdWUnKTtcbiAgICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdBc3NpZ24gYXQgbGVhc3QgMiBjb3JyaWRvciBzZWdtZW50cyBiZWZvcmUgY29udmVuaW5nIFB1YmxpYyBIZWFyaW5nICMxLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmV2YWx1YXRlT3Bwb3NpdGlvbkNoZWNrcG9pbnQoKTtcbiAgICAgIHRoaXMucGhhc2UgPSAnaGVhcmluZ18xJztcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2hlYXJpbmdfYmVsbCcpO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwbGFubmluZ18yJykge1xuICAgICAgaWYgKHRoaXMuZ2V0QXNzaWduZWRDb3VudCgpIDwgNCkge1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd3YXJuaW5nX2N1ZScpO1xuICAgICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ0Fzc2lnbiBhdCBsZWFzdCA0IGNvcnJpZG9yIHNlZ21lbnRzIGJlZm9yZSBjb252ZW5pbmcgUHVibGljIEhlYXJpbmcgIzIuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZXZhbHVhdGVPcHBvc2l0aW9uQ2hlY2twb2ludCgpO1xuICAgICAgdGhpcy5waGFzZSA9ICdoZWFyaW5nXzInO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnaGVhcmluZ19iZWxsJyk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlLWNoYW5nZWQnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYW5uaW5nXzMnKSB7XG4gICAgICBpZiAodGhpcy5nZXRBc3NpZ25lZENvdW50KCkgPCA1KSB7XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3dhcm5pbmdfY3VlJyk7XG4gICAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCAnQXNzaWduIGF0IGxlYXN0IDUgY29ycmlkb3Igc2VnbWVudHMgYmVmb3JlIHByZXNlbnRpbmcgdG8gQ2l0eSBDb3VuY2lsLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmV2YWx1YXRlT3Bwb3NpdGlvbkNoZWNrcG9pbnQoKTtcbiAgICAgIHRoaXMucnVuQ2l0eUNvdW5jaWxWb3RlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZU9wcG9zaXRpb25DaGVja3BvaW50KCk6IHZvaWQge1xuICAgIGxldCBhbnlSZWQgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBTVEFLRUhPTERFUlMpIHtcbiAgICAgIGNvbnN0IHJ0ID0gdGhpcy5zdGFrZWhvbGRlcnNbY2ZnLmlkXTtcbiAgICAgIGlmIChydC5hcHByb3ZhbCA8IDQ1KSB7XG4gICAgICAgIHJ0Lm9yZ2FuaXplZE9wcG9zaXRpb24gPSB0cnVlO1xuICAgICAgICBhbnlSZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChydC5hcHByb3ZhbCA+PSA1OCkge1xuICAgICAgICBydC5vcmdhbml6ZWRPcHBvc2l0aW9uID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlQXBwcm92YWxzKCk7XG4gICAgaWYgKGFueVJlZCkge1xuICAgICAgdGhpcy5hZGp1c3RUcnVzdCgtMTApO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnd2FybmluZ19jdWUnKTtcbiAgICB9XG4gIH1cblxuICBnZXRBY3RpdmVIZWFyaW5nQWN0aW9ucygpOiBIZWFyaW5nQWN0aW9uT3B0aW9uW10ge1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaGVhcmluZ18xJykgcmV0dXJuIEhFQVJJTkdfQUNUSU9OU19ST1VORF8xO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaGVhcmluZ18yJykgcmV0dXJuIEhFQVJJTkdfQUNUSU9OU19ST1VORF8yO1xuICAgIHJldHVybiBbXTtcbiAgfVxuXG4gIHJlc29sdmVIZWFyaW5nQWN0aW9uKGFjdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBhY3Rpb25zID0gdGhpcy5nZXRBY3RpdmVIZWFyaW5nQWN0aW9ucygpO1xuICAgIGNvbnN0IGFjdGlvbiA9IGFjdGlvbnMuZmluZCgoYSkgPT4gYS5pZCA9PT0gYWN0aW9uSWQpO1xuICAgIGlmICghYWN0aW9uKSByZXR1cm47XG4gICAgaWYgKGFjdGlvbi5taW5QZXRpdGlvbnMgJiYgdGhpcy5wZXRpdGlvbnNWZXJpZmllZCA8IGFjdGlvbi5taW5QZXRpdGlvbnMpIHtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3dhcm5pbmdfY3VlJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGFjdGlvbi5idWRnZXREZWx0YSkge1xuICAgICAgdGhpcy5idWRnZXQgPSBNYXRoLnJvdW5kKCh0aGlzLmJ1ZGdldCArIGFjdGlvbi5idWRnZXREZWx0YSkgKiAxMCkgLyAxMDtcbiAgICB9XG4gICAgZm9yIChjb25zdCBbaWQsIGRlbHRhXSBvZiBPYmplY3QuZW50cmllcyhhY3Rpb24uYXBwcm92YWxEZWx0YXMpKSB7XG4gICAgICBjb25zdCBydCA9IHRoaXMuc3Rha2Vob2xkZXJzW2lkIGFzIFN0YWtlaG9sZGVySWRdO1xuICAgICAgaWYgKHJ0ICYmIHR5cGVvZiBkZWx0YSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgcnQuYm9udXNBcHByb3ZhbCArPSBkZWx0YTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFscygpO1xuICAgIC8vIENsZWFyIG9wcG9zaXRpb24gaWYgYXBwcm92YWwgcmVjb3ZlcmVkIHN0cm9uZ2x5XG4gICAgZm9yIChjb25zdCBjZmcgb2YgU1RBS0VIT0xERVJTKSB7XG4gICAgICBjb25zdCBydCA9IHRoaXMuc3Rha2Vob2xkZXJzW2NmZy5pZF07XG4gICAgICBpZiAocnQuYXBwcm92YWwgPj0gNTgpIHJ0Lm9yZ2FuaXplZE9wcG9zaXRpb24gPSBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbHMoKTtcbiAgICB0aGlzLmFkanVzdFRydXN0KGFjdGlvbi50cnVzdERlbHRhKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHJldHVybjtcblxuICAgIHRoaXMuZW1pdCgnc2Z4JywgYWN0aW9uLnRydXN0RGVsdGEgPj0gMCA/ICdhcHByb3ZhbF91cCcgOiAnd2FybmluZ19jdWUnKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaGVhcmluZ18xJykge1xuICAgICAgLy8gTWlkLXNlc3Npb24gQ29ycG9yYXRlIERldmVsb3BlciBCaWQgYXJyaXZlcyByaWdodCBhZnRlciBIZWFyaW5nICMxIVxuICAgICAgdGhpcy5waGFzZSA9ICdkZXZlbG9wZXJfYmlkJztcbiAgICAgIHRoaXMubWF5YmVTcGF3bk5leHRQZXRpdGlvbigpO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnaGVhcmluZ19iZWxsJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnaGVhcmluZ18yJykge1xuICAgICAgdGhpcy5waGFzZSA9ICdwbGFubmluZ18zJztcbiAgICAgIHRoaXMubWF5YmVTcGF3bk5leHRQZXRpdGlvbigpO1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdGaW5hbCByZXZpc2lvbnMgb3BlbiEgQmFsYW5jZSBhbnkgYW1iZXIvcmVkIHJpbmdzIGJlZm9yZSB0aGUgQ2l0eSBDb3VuY2lsIHZvdGUuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gIH1cblxuICByZXNvbHZlRGV2ZWxvcGVyQmlkKGNob2ljZTogJ2NvbXByb21pc2UnIHwgJ3JlamVjdGVkJyB8ICdhY2NlcHRlZCcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2RldmVsb3Blcl9iaWQnKSByZXR1cm47XG5cbiAgICBpZiAoY2hvaWNlID09PSAnY29tcHJvbWlzZScpIHtcbiAgICAgIGlmICh0aGlzLnBldGl0aW9uc1ZlcmlmaWVkIDwgMykge1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICd3YXJuaW5nX2N1ZScpO1xuICAgICAgICB0aGlzLmVtaXQoJ3RvYXN0JywgJ0NvbGxlY3QgYXQgbGVhc3QgMyB2ZXJpZmllZCByZXNpZGVudCBwZXRpdGlvbnMgdG8gZW5mb3JjZSB0aGUgQ29tcHJvbWlzZSBDbGF1c2UhJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZGV2ZWxvcGVyRGVjaXNpb24gPSAnY29tcHJvbWlzZSc7XG4gICAgICB0aGlzLmJ1ZGdldCA9IE1hdGgucm91bmQoKHRoaXMuYnVkZ2V0ICsgMy4wKSAqIDEwKSAvIDEwO1xuICAgICAgLy8gUGxhY2UgYSBsb2NrZWQgQ29tcHJvbWlzZSBQb2NrZXQgUGFyayAmIExvY2FsIFNob3BzIG9uIE1haW4gUGxhemEgKHNlZyAyKSwgcmVmdW5kaW5nIHByaW9yIHZpc2lvblxuICAgICAgY29uc3QgdGFyZ2V0U2VnID0gdGhpcy5zZWdtZW50c1syXTtcbiAgICAgIHRoaXMuYnVkZ2V0ID0gTWF0aC5yb3VuZCgodGhpcy5idWRnZXQgKyAoVklTSU9OX0NPU1RTW3RhcmdldFNlZy52aXNpb25dIHx8IDApKSAqIDEwKSAvIDEwO1xuICAgICAgdGFyZ2V0U2VnLnZpc2lvbiA9ICdjb21wcm9taXNlJztcbiAgICAgIHRhcmdldFNlZy5sb2NrZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zdGFrZWhvbGRlcnMuc2hvcHMuYm9udXNBcHByb3ZhbCArPSAxMDtcbiAgICAgIHRoaXMuc3Rha2Vob2xkZXJzLnlvdXRoLmJvbnVzQXBwcm92YWwgKz0gODtcbiAgICAgIHRoaXMuc3Rha2Vob2xkZXJzLmhvbWVvd25lcnMuYm9udXNBcHByb3ZhbCArPSA4O1xuICAgICAgdGhpcy5hZGp1c3RUcnVzdCgxMik7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhcHByb3ZhbF91cCcpO1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdDb21wcm9taXNlIENsYXVzZSBzaWduZWQhIFNtYWxsZXIgZm9vdHByaW50ICsgbWFuZGF0b3J5IHBvY2tldCBwYXJrcyAmICskMy4wTSBmdW5kaW5nLicpO1xuICAgIH0gZWxzZSBpZiAoY2hvaWNlID09PSAncmVqZWN0ZWQnKSB7XG4gICAgICB0aGlzLmRldmVsb3BlckRlY2lzaW9uID0gJ3JlamVjdGVkJztcbiAgICAgIHRoaXMuc3Rha2Vob2xkZXJzLmhvbWVvd25lcnMuYm9udXNBcHByb3ZhbCArPSA2O1xuICAgICAgdGhpcy5zdGFrZWhvbGRlcnMuc2hvcHMuYm9udXNBcHByb3ZhbCArPSA2O1xuICAgICAgdGhpcy5hZGp1c3RUcnVzdCgxMCk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICdhcHByb3ZhbF91cCcpO1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsICdDb3Jwb3JhdGUgYmlkIHJlamVjdGVkISBSZXNpZGVudHMgYXBwbGF1ZCBrZWVwaW5nIHRoZSBlbnRpcmUgY29ycmlkb3IgcHVibGljLicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRldmVsb3BlckRlY2lzaW9uID0gJ2FjY2VwdGVkJztcbiAgICAgIHRoaXMuYnVkZ2V0ID0gTWF0aC5yb3VuZCgodGhpcy5idWRnZXQgKyA2LjApICogMTApIC8gMTA7XG4gICAgICBjb25zdCB0YXJnZXRTZWcgPSB0aGlzLnNlZ21lbnRzWzJdO1xuICAgICAgdGhpcy5idWRnZXQgPSBNYXRoLnJvdW5kKCh0aGlzLmJ1ZGdldCArIChWSVNJT05fQ09TVFNbdGFyZ2V0U2VnLnZpc2lvbl0gfHwgMCkpICogMTApIC8gMTA7XG4gICAgICB0YXJnZXRTZWcudmlzaW9uID0gJ2NvcnBvcmF0ZSc7XG4gICAgICB0YXJnZXRTZWcubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3Rha2Vob2xkZXJzLnNob3BzLmJvbnVzQXBwcm92YWwgLT0gMTI7XG4gICAgICB0aGlzLnN0YWtlaG9sZGVycy5ob21lb3duZXJzLmJvbnVzQXBwcm92YWwgLT0gMTQ7XG4gICAgICB0aGlzLnN0YWtlaG9sZGVycy55b3V0aC5ib251c0FwcHJvdmFsIC09IDEwO1xuICAgICAgdGhpcy5zdGFrZWhvbGRlcnMuaG9tZW93bmVycy5vcmdhbml6ZWRPcHBvc2l0aW9uID0gdHJ1ZTtcbiAgICAgIHRoaXMuYWRqdXN0VHJ1c3QoLTI4KTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgcmV0dXJuO1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnd2FybmluZ19jdWUnKTtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCAnUXVpY2sgY2FzaCBhY2NlcHRlZCAoKyQ2LjBNKSwgYnV0IFB1YmxpYyBUcnVzdCBwbHVuZ2VkIGFuZCBSZWNhbGwgUmlzayBpcyByaXNpbmchJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbHMoKTtcbiAgICB0aGlzLnBoYXNlID0gJ3BsYW5uaW5nXzInO1xuICAgIHRoaXMubWF5YmVTcGF3bk5leHRQZXRpdGlvbigpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGUtY2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUmVjYWxsRGVmZWF0KCk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnZW5kZWQnO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLm91dGNvbWUgPSB7XG4gICAgICB3b246IGZhbHNlLFxuICAgICAgcmVhc29uOiAncmVjYWxsX3BldGl0aW9uJyxcbiAgICAgIHllc1ZvdGVzOiAwLFxuICAgICAgbm9Wb3RlczogNyxcbiAgICAgIGNvdW5jaWxTZWF0czogW10sXG4gICAgICBmaW5hbFNjb3JlOiBNYXRoLm1heCgwLCB0aGlzLmdldENvbnNlbnN1cygpICogNSksXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnUHVibGljIFRydXN0IGNvbGxhcHNlZCBhbmQgbmVpZ2hib3Job29kIHJlc2lkZW50cyBmaWxlZCBhIHN1Y2Nlc3NmdWwgUmVjYWxsIFBldGl0aW9uLCBoYWx0aW5nIHRoZSBjb3JyaWRvciBmYWNpbGl0YXRpb24gYmVmb3JlIHRoZSBDaXR5IENvdW5jaWwgdm90ZS4nLFxuICAgIH07XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnZ2F2ZWxfc3RyaWtlJyk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gIH1cblxuICBydW5DaXR5Q291bmNpbFZvdGUoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb3VuY2lsX3ZvdGUnO1xuICAgIHRoaXMucmVjb21wdXRlQXBwcm92YWxzKCk7XG5cbiAgICBjb25zdCBzID0gdGhpcy5zdGFrZWhvbGRlcnM7XG4gICAgY29uc3QgY29uc2Vuc3VzID0gdGhpcy5nZXRDb25zZW5zdXMoKTtcbiAgICBjb25zdCBvcHBvc2VkR3JvdXBzID0gU1RBS0VIT0xERVJTLmZpbHRlcigoYykgPT4gc1tjLmlkXS5vcmdhbml6ZWRPcHBvc2l0aW9uKTtcbiAgICBjb25zdCBjb3VudHMgPSB0aGlzLmdldFZpc2lvbkNvdW50cygpO1xuICAgIGNvbnN0IGlzSHlicmlkID1cbiAgICAgIGNvdW50cy5iaWtld2F5ID49IDEgJiYgKGNvdW50cy5ob3VzaW5nID49IDEgfHwgY291bnRzLmNvbXByb21pc2UgPj0gMSkgJiYgY291bnRzLnBhcmsgPj0gMTtcblxuICAgIGNvbnN0IHNlYXRzOiBDb3VuY2lsU2VhdFZvdGVbXSA9IFtcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ0NvdW5jaWxvciBMaW4nLFxuICAgICAgICByb2xlOiAnVHJhbnNpdCAmIE1vYmlsaXR5IENoYWlyJyxcbiAgICAgICAgdm90ZVllczogcy5jb21tdXRlcnMuYXBwcm92YWwgPj0gNTUgJiYgIXMuY29tbXV0ZXJzLm9yZ2FuaXplZE9wcG9zaXRpb24sXG4gICAgICAgIHJlYXNvbjpcbiAgICAgICAgICBzLmNvbW11dGVycy5hcHByb3ZhbCA+PSA1NSAmJiAhcy5jb21tdXRlcnMub3JnYW5pemVkT3Bwb3NpdGlvblxuICAgICAgICAgICAgPyAnU3Ryb25nIGNvbW11dGVyIGJpa2V3YXkgY29ubmVjdGl2aXR5LidcbiAgICAgICAgICAgIDogJ0NvbW11dGVycyBsYWNrIHByb3RlY3RlZCBjb3JyaWRvciBhY2Nlc3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdDb3VuY2lsb3IgT3J0aXonLFxuICAgICAgICByb2xlOiAnU21hbGwgQnVzaW5lc3MgRGlzdHJpY3QgUmVwJyxcbiAgICAgICAgdm90ZVllczogcy5zaG9wcy5hcHByb3ZhbCA+PSA1NSAmJiAhcy5zaG9wcy5vcmdhbml6ZWRPcHBvc2l0aW9uLFxuICAgICAgICByZWFzb246XG4gICAgICAgICAgcy5zaG9wcy5hcHByb3ZhbCA+PSA1NSAmJiAhcy5zaG9wcy5vcmdhbml6ZWRPcHBvc2l0aW9uXG4gICAgICAgICAgICA/ICdNYWluIFN0cmVldCBtZXJjaGFudHMgZW5kb3JzZSB0aGUgZm9vdCB0cmFmZmljLidcbiAgICAgICAgICAgIDogJ1NtYWxsIHNob3BzIHZvaWNlZCBzdHJvbmcgb3Bwb3NpdGlvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ0NvdW5jaWxvciBHcmFudCcsXG4gICAgICAgIHJvbGU6ICdGbG9vZHBsYWluICYgV2F0ZXJzaGVkIExlYWQnLFxuICAgICAgICB2b3RlWWVzOiBzLmhvbWVvd25lcnMuYXBwcm92YWwgPj0gNTUgJiYgIXMuaG9tZW93bmVycy5vcmdhbml6ZWRPcHBvc2l0aW9uLFxuICAgICAgICByZWFzb246XG4gICAgICAgICAgcy5ob21lb3duZXJzLmFwcHJvdmFsID49IDU1ICYmICFzLmhvbWVvd25lcnMub3JnYW5pemVkT3Bwb3NpdGlvblxuICAgICAgICAgICAgPyAnQ3JlZWsgcmV0ZW50aW9uIHNhZmVndWFyZHMgZmxvb2Qtem9uZSBob21lcy4nXG4gICAgICAgICAgICA6ICdGbG9vZC16b25lIGhvbWVvd25lcnMgYXJlIHByb3Rlc3RpbmcgcnVub2ZmIHJpc2suJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdDb3VuY2lsb3IgUGF0ZWwnLFxuICAgICAgICByb2xlOiAnWW91dGggJiBFZHVjYXRpb24gTGlhaXNvbicsXG4gICAgICAgIHZvdGVZZXM6IHMueW91dGguYXBwcm92YWwgPj0gNTUgJiYgIXMueW91dGgub3JnYW5pemVkT3Bwb3NpdGlvbixcbiAgICAgICAgcmVhc29uOlxuICAgICAgICAgIHMueW91dGguYXBwcm92YWwgPj0gNTUgJiYgIXMueW91dGgub3JnYW5pemVkT3Bwb3NpdGlvblxuICAgICAgICAgICAgPyAnU2FmZSByb3V0ZXMgYW5kIHBhcmsgc3BhY2Ugc3VwcG9ydCBsb2NhbCB5b3V0aC4nXG4gICAgICAgICAgICA6ICdTY2hvb2x5YXJkIGFuZCB5b3V0aCBuZWVkcyB3ZXJlIG92ZXJsb29rZWQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdDb3VuY2lsb3IgVmFuY2UnLFxuICAgICAgICByb2xlOiAnSG91c2luZyAmIEVxdWl0eSBDaGFpcicsXG4gICAgICAgIHZvdGVZZXM6IChjb3VudHMuaG91c2luZyA+PSAxIHx8IGNvdW50cy5jb21wcm9taXNlID49IDEpICYmIGNvbnNlbnN1cyA+PSA1NixcbiAgICAgICAgcmVhc29uOlxuICAgICAgICAgIChjb3VudHMuaG91c2luZyA+PSAxIHx8IGNvdW50cy5jb21wcm9taXNlID49IDEpICYmIGNvbnNlbnN1cyA+PSA1NlxuICAgICAgICAgICAgPyAnQmFsYW5jZWQgaHlicmlkIGhvdXNpbmcgc2VydmVzIHdvcmtpbmcgZmFtaWxpZXMuJ1xuICAgICAgICAgICAgOiAnTmVlZHMgYWZmb3JkYWJsZSBob3VzaW5nIGFuZCBicm9hZGVyIGNvbnNlbnN1cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ0NvdW5jaWxvciBDaG8nLFxuICAgICAgICByb2xlOiAnRmlzY2FsICYgR3JhbnRzIFdhdGNoZG9nJyxcbiAgICAgICAgdm90ZVllczogdGhpcy5idWRnZXQgPj0gMCAmJiB0aGlzLnBldGl0aW9uc1ZlcmlmaWVkID49IDMgJiYgaXNIeWJyaWQsXG4gICAgICAgIHJlYXNvbjpcbiAgICAgICAgICB0aGlzLmJ1ZGdldCA+PSAwICYmIHRoaXMucGV0aXRpb25zVmVyaWZpZWQgPj0gMyAmJiBpc0h5YnJpZFxuICAgICAgICAgICAgPyAnV2VsbC1mdW5kZWQgaHlicmlkIHBsYW4gYmFja2VkIGJ5IHZlcmlmaWVkIHBldGl0aW9ucy4nXG4gICAgICAgICAgICA6ICdOZWVkcyBzdHJvbmdlciBoeWJyaWQgYmFsYW5jZSBhbmQgdmVyaWZpZWQgcmVzaWRlbnQgc3VwcG9ydC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ01heW9yIEFsdmFyZXonLFxuICAgICAgICByb2xlOiAnQXQtTGFyZ2UgQ2l2aWMgUHJlc2lkaW5nIFZvdGUnLFxuICAgICAgICB2b3RlWWVzOiB0aGlzLnB1YmxpY1RydXN0ID49IDUwICYmIG9wcG9zZWRHcm91cHMubGVuZ3RoID09PSAwICYmIGNvbnNlbnN1cyA+PSA2MCxcbiAgICAgICAgcmVhc29uOlxuICAgICAgICAgIHRoaXMucHVibGljVHJ1c3QgPj0gNTAgJiYgb3Bwb3NlZEdyb3Vwcy5sZW5ndGggPT09IDAgJiYgY29uc2Vuc3VzID49IDYwXG4gICAgICAgICAgICA/ICdUcmFuc3BhcmVudCBwdWJsaWMgaGVhcmluZ3MgdW5pdGVkIGV2ZXJ5IG5laWdoYm9yaG9vZCEnXG4gICAgICAgICAgICA6IG9wcG9zZWRHcm91cHMubGVuZ3RoID4gMFxuICAgICAgICAgICAgICA/IGBPcmdhbml6ZWQgb3Bwb3NpdGlvbiBmcm9tICR7b3Bwb3NlZEdyb3Vwcy5tYXAoKGcpID0+IGcuZ3JvdXBOYW1lKS5qb2luKCcsICcpfSBzdGFsbGVkIHVuaXR5LmBcbiAgICAgICAgICAgICAgOiAnUHVibGljIHRydXN0IG9yIG92ZXJhbGwgY29uc2Vuc3VzIGZlbGwgc2hvcnQuJyxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIC8vIElmIDIrIG5laWdoYm9yaG9vZHMgaGF2ZSBvcmdhbml6ZWQgb3Bwb3NpdGlvbiwgdGhleSBsb2JieSBzd2luZyBzZWF0c1xuICAgIGlmIChvcHBvc2VkR3JvdXBzLmxlbmd0aCA+PSAyKSB7XG4gICAgICBzZWF0c1s0XS52b3RlWWVzID0gZmFsc2U7XG4gICAgICBzZWF0c1s0XS5yZWFzb24gPSAnT3JnYW5pemVkIG5laWdoYm9yaG9vZCBvcHBvc2l0aW9uIGJsb2NrZWQgY291bmNpbCBjb25zZW5zdXMuJztcbiAgICB9XG5cbiAgICBjb25zdCB5ZXNWb3RlcyA9IHNlYXRzLmZpbHRlcigoeCkgPT4geC52b3RlWWVzKS5sZW5ndGg7XG4gICAgY29uc3Qgbm9Wb3RlcyA9IHNlYXRzLmxlbmd0aCAtIHllc1ZvdGVzO1xuICAgIGNvbnN0IHdvbiA9IHllc1ZvdGVzID49IDQgJiYgb3Bwb3NlZEdyb3Vwcy5sZW5ndGggPD0gMTtcblxuICAgIGNvbnN0IGZpbmFsU2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgICAgY29uc2Vuc3VzICogNiArXG4gICAgICAgIHRoaXMucHVibGljVHJ1c3QgKiAzICtcbiAgICAgICAgdGhpcy5wZXRpdGlvbnNWZXJpZmllZCAqIDM1ICtcbiAgICAgICAgeWVzVm90ZXMgKiA0NSArXG4gICAgICAgICh0aGlzLmRldmVsb3BlckRlY2lzaW9uID09PSAnY29tcHJvbWlzZScgPyAxMjAgOiAwKSArXG4gICAgICAgIE1hdGgucm91bmQodGhpcy5idWRnZXQgKiAxMCksXG4gICAgKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnBoYXNlID0gJ2VuZGVkJztcbiAgICB0aGlzLm91dGNvbWUgPSB7XG4gICAgICB3b24sXG4gICAgICByZWFzb246IHdvbiA/ICdjb3VuY2lsX2FwcHJvdmVkJyA6ICdjb3VuY2lsX3JlamVjdGVkJyxcbiAgICAgIHllc1ZvdGVzLFxuICAgICAgbm9Wb3RlcyxcbiAgICAgIGNvdW5jaWxTZWF0czogc2VhdHMsXG4gICAgICBmaW5hbFNjb3JlLFxuICAgICAgc3VtbWFyeTogd29uXG4gICAgICAgID8gYENpdHkgQ291bmNpbCBhcHByb3ZlZCB5b3VyIGZ1bmRlZCBoeWJyaWQgY29ycmlkb3IgcHJvcG9zYWwgKCR7eWVzVm90ZXN9XHUyMDEzJHtub1ZvdGVzfSkhIFJlc2lkZW50cyBhY3Jvc3MgdGhlIG5laWdoYm9yaG9vZCBjZWxlYnJhdGUgYSB0cmFuc3BhcmVudCwgc2hhcmVkIGZ1dHVyZS5gXG4gICAgICAgIDogb3Bwb3NlZEdyb3Vwcy5sZW5ndGggPiAwXG4gICAgICAgICAgPyBgQ2l0eSBDb3VuY2lsIHZvdGVkIHRoZSBwcm9wb3NhbCBkb3duICgke3llc1ZvdGVzfVx1MjAxMyR7bm9Wb3Rlc30pLiBPcmdhbml6ZWQgb3Bwb3NpdGlvbiBmcm9tICR7b3Bwb3NlZEdyb3Vwcy5tYXAoKGcpID0+IGcuZ3JvdXBOYW1lKS5qb2luKCcgJiAnKX0gc3dheWVkIGtleSBzZWF0cy5gXG4gICAgICAgICAgOiBgQ2l0eSBDb3VuY2lsIHZvdGVkIHRoZSBwcm9wb3NhbCBkb3duICgke3llc1ZvdGVzfVx1MjAxMyR7bm9Wb3Rlc30pLiBCdWlsZCBoaWdoZXIgc3Rha2Vob2xkZXIgY29uc2Vuc3VzIGFuZCB2ZXJpZnkgbW9yZSByZXNpZGVudCBwZXRpdGlvbnMgYmVmb3JlIHRoZSBmaW5hbCB2b3RlLmAsXG4gICAgfTtcblxuICAgIGlmICh3b24pIHtcbiAgICAgIHRoaXMuc2F2ZVJlY29yZC53aW5zICs9IDE7XG4gICAgICB0aGlzLnNhdmVSZWNvcmQuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlUmVjb3JkLmJlc3RTY29yZSwgZmluYWxTY29yZSk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnY29ycmlkb3JfY29uc2Vuc3VzX3JlY29yZCcsIHRoaXMuc2F2ZVJlY29yZCk7XG4gICAgICB0aGlzLmVtaXQoJ3NmeCcsICd2aWN0b3J5X2ZhbmZhcmUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbWl0KCdzZngnLCAnZ2F2ZWxfc3RyaWtlJyk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZS1jaGFuZ2VkJyk7XG4gIH1cblxuICAvKiogRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHRpY2sgKHVzZWQgYnkgZ2FtZSBsb29wIGFuZCB3aW5kb3cuZ2FtZS5zaW0pICovXG4gIHN0ZXAoZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oZHRTZWNvbmRzLCAwLjI1KSk7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gUGVyaW9kaWNhbGx5IHNwYXduIGEgbmV3IHJlc2lkZW50IHBldGl0aW9uIG1hcmtlciB3aGlsZSBwbGFubmluZ1xuICAgIGlmIChcbiAgICAgICh0aGlzLnBoYXNlID09PSAncGxhbm5pbmdfMScgfHxcbiAgICAgICAgdGhpcy5waGFzZSA9PT0gJ3BsYW5uaW5nXzInIHx8XG4gICAgICAgIHRoaXMucGhhc2UgPT09ICdwbGFubmluZ18zJykgJiZcbiAgICAgIHRoaXMuc2ltVGltZSA+PSB0aGlzLm5leHRQZXRpdGlvblNwYXduQXRcbiAgICApIHtcbiAgICAgIHRoaXMubmV4dFBldGl0aW9uU3Bhd25BdCA9IHRoaXMuc2ltVGltZSArIDguMDtcbiAgICAgIHRoaXMubWF5YmVTcGF3bk5leHRQZXRpdGlvbigpO1xuICAgIH1cblxuICAgIC8vIElmIHB1YmxpYyB0cnVzdCBpcyBjcml0aWNhbGx5IGxvdyAoPCAzNSksIHJlY2FsbCBwZXRpdGlvbiByaXNrIHNsb3dseSBjbGltYnNcbiAgICBpZiAodGhpcy5wdWJsaWNUcnVzdCA8IDM1ICYmIHRoaXMucGhhc2UgIT09ICdlbmRlZCcpIHtcbiAgICAgIGNvbnN0IHJhdGUgPSAoMzUgLSB0aGlzLnB1YmxpY1RydXN0KSAqIDAuMTI7XG4gICAgICB0aGlzLnJlY2FsbFJpc2sgPSBNYXRoLm1pbigxMDAsIHRoaXMucmVjYWxsUmlzayArIHJhdGUgKiBkdCk7XG4gICAgICBpZiAodGhpcy5yZWNhbGxSaXNrID49IDEwMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJSZWNhbGxEZWZlYXQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBnYW1lQXVkaW8sIFNmeEtleSB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IENPUlJJRE9SX1NFR01FTlRTLCBTVEFLRUhPTERFUlMsIFZJU0lPTl9MQUJFTFMgfSBmcm9tICcuLi9kYXRhJztcbmltcG9ydCB7IENvcnJpZG9yU2ltIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBWaXNpb25UeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2ltOiBDb3JyaWRvclNpbTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0TW9kYWxLZXkgPSAnJztcblxuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHRpdGxlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgZXZlbnRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBldmVudE1vZGFsQ29udGVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmVudC1tb2RhbC1jb250ZW50JykhO1xuICBwcml2YXRlIHN0YWtlaG9sZGVyRHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWtlaG9sZGVyLWRyYXdlcicpITtcbiAgcHJpdmF0ZSB0b2FzdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG5cbiAgcHJpdmF0ZSBlbFBoYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1waGFzZScpITtcbiAgcHJpdmF0ZSBlbEJ1ZGdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYnVkZ2V0JykhO1xuICBwcml2YXRlIGVsUGV0aXRpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wZXRpdGlvbnMnKSE7XG4gIHByaXZhdGUgZWxDb25zZW5zdXNWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnNlbnN1cy12YWwnKSE7XG4gIHByaXZhdGUgZWxDb25zZW5zdXNCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnNlbnN1cy1iYXInKSE7XG4gIHByaXZhdGUgZWxUcnVzdFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdHJ1c3QtdmFsJykhO1xuICBwcml2YXRlIGVsVHJ1c3RCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRydXN0LWJhcicpITtcbiAgcHJpdmF0ZSBlbFJlY2FsbEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZWNhbGwtYmFkZ2UnKSE7XG4gIHByaXZhdGUgZWxSZWNhbGxWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlY2FsbC12YWwnKSE7XG4gIHByaXZhdGUgZWxCZXN0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmVzdC1zY29yZS1iYWRnZScpITtcblxuICBwcml2YXRlIGVsU2VnTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWxlY3RlZC1zZWctbmFtZScpITtcbiAgcHJpdmF0ZSBlbFNlZ0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VsZWN0ZWQtc2VnLWhpbnQnKSE7XG4gIHByaXZhdGUgYnRuUGhhc2VDdGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBoYXNlLWN0YScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRHJhd2VyQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB2aXNpb25CdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogQ29ycmlkb3JTaW0pIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLnZpc2lvbkJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudmlzaW9uLWJ0bicpKTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdoZWFyaW5nX2JlbGwnLCAwLjY1KTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCBnYW1lQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3Bpbl9jbGljaycpO1xuICAgICAgdGhpcy5zaW0ucmVzdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGNvbnN0IG11dGVkID0gZ2FtZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkRyYXdlckNsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaW0uc2VsZWN0U3Rha2Vob2xkZXIobnVsbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBoYXNlQ3RhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCBnYW1lQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5zaW0udHJpZ2dlclBoYXNlQWN0aW9uKCk7XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLnZpc2lvbkJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCBnYW1lQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgICBjb25zdCB2aXNpb24gPSBidG4uZGF0YXNldC52aXNpb24gYXMgVmlzaW9uVHlwZTtcbiAgICAgICAgY29uc3Qgc2VnSWQgPSB0aGlzLnNpbS5zZWxlY3RlZFNlZ21lbnRJZCA/PyAwO1xuICAgICAgICB0aGlzLnNpbS5hc3NpZ25TZWdtZW50VmlzaW9uKHNlZ0lkLCB2aXNpb24pO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zaW0ub24oJ3N0YXRlLWNoYW5nZWQnLCAoKSA9PiB0aGlzLnJlbmRlcigpKTtcbiAgICB0aGlzLnNpbS5vbigndG9hc3QnLCAobXNnOiBzdHJpbmcpID0+IHRoaXMuc2hvd1RvYXN0KG1zZykpO1xuICAgIHRoaXMuc2ltLm9uKCdzZngnLCAoa2V5OiBTZnhLZXkpID0+IGdhbWVBdWRpby5wbGF5U2Z4KGtleSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIDM4MDApO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVGl0bGUgPSB0aGlzLnNpbS5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlIHx8IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyk7XG5cbiAgICB0aGlzLmVsQmVzdFNjb3JlLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc2ltLnNhdmVSZWNvcmQuYmVzdFNjb3JlID4gMFxuICAgICAgICA/IGBCZXN0IENvdW5jaWwgU2NvcmU6ICR7dGhpcy5zaW0uc2F2ZVJlY29yZC5iZXN0U2NvcmV9ICgke3RoaXMuc2ltLnNhdmVSZWNvcmQud2luc30gQXBwcm92ZWQpYFxuICAgICAgICA6ICdCZXN0IENvdW5jaWwgU2NvcmU6IFx1MjAxNCc7XG5cbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBnYW1lQXVkaW8uaXNNdXRlZCgpID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG5cbiAgICAvLyBUb3AgSFVEIHZhbHVlc1xuICAgIGNvbnN0IHBoYXNlTGFiZWxzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICAgcGxhbm5pbmdfMTogJ1JvdW5kIDEgXHUwMEI3IERyYWZ0IFBsYW4nLFxuICAgICAgaGVhcmluZ18xOiAnUHVibGljIEhlYXJpbmcgIzEnLFxuICAgICAgZGV2ZWxvcGVyX2JpZDogJ0RldmVsb3BlciBCaWQgRXZlbnQnLFxuICAgICAgcGxhbm5pbmdfMjogJ1JvdW5kIDIgXHUwMEI3IFJldmlzZSBQbGFuJyxcbiAgICAgIGhlYXJpbmdfMjogJ1B1YmxpYyBIZWFyaW5nICMyJyxcbiAgICAgIHBsYW5uaW5nXzM6ICdGaW5hbCBIeWJyaWQgUGxhbicsXG4gICAgICBjb3VuY2lsX3ZvdGU6ICdDaXR5IENvdW5jaWwgVm90ZScsXG4gICAgICBlbmRlZDogJ1Nlc3Npb24gQ29tcGxldGUnLFxuICAgIH07XG4gICAgdGhpcy5lbFBoYXNlLnRleHRDb250ZW50ID0gcGhhc2VMYWJlbHNbdGhpcy5zaW0ucGhhc2VdID8/IHRoaXMuc2ltLnBoYXNlO1xuICAgIHRoaXMuZWxCdWRnZXQudGV4dENvbnRlbnQgPSBgJCR7dGhpcy5zaW0uYnVkZ2V0LnRvRml4ZWQoMSl9TWA7XG4gICAgdGhpcy5lbFBldGl0aW9ucy50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnBldGl0aW9uc1ZlcmlmaWVkfSB2ZXJpZmllZGA7XG5cbiAgICBjb25zdCBjb25zZW5zdXMgPSB0aGlzLnNpbS5nZXRDb25zZW5zdXMoKTtcbiAgICB0aGlzLmVsQ29uc2Vuc3VzVmFsLnRleHRDb250ZW50ID0gYCR7Y29uc2Vuc3VzfSVgO1xuICAgIHRoaXMuZWxDb25zZW5zdXNCYXIuc3R5bGUud2lkdGggPSBgJHtjb25zZW5zdXN9JWA7XG4gICAgdGhpcy5lbENvbnNlbnN1c0Jhci5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPVxuICAgICAgY29uc2Vuc3VzID49IDYyID8gJ3ZhcigtLXNhZ2UpJyA6IGNvbnNlbnN1cyA+PSA0NSA/ICd2YXIoLS1vY2hyZSknIDogJ3ZhcigtLWRhbmdlciknO1xuXG4gICAgdGhpcy5lbFRydXN0VmFsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0ucHVibGljVHJ1c3R9JWA7XG4gICAgdGhpcy5lbFRydXN0QmFyLnN0eWxlLndpZHRoID0gYCR7dGhpcy5zaW0ucHVibGljVHJ1c3R9JWA7XG4gICAgdGhpcy5lbFRydXN0QmFyLnN0eWxlLmJhY2tncm91bmRDb2xvciA9XG4gICAgICB0aGlzLnNpbS5wdWJsaWNUcnVzdCA+PSA1NVxuICAgICAgICA/ICd2YXIoLS1jcmVlayknXG4gICAgICAgIDogdGhpcy5zaW0ucHVibGljVHJ1c3QgPj0gMzhcbiAgICAgICAgICA/ICd2YXIoLS1vY2hyZSknXG4gICAgICAgICAgOiAndmFyKC0tZGFuZ2VyKSc7XG5cbiAgICBjb25zdCBzaG93UmVjYWxsID0gdGhpcy5zaW0ucmVjYWxsUmlzayA+IDAgfHwgdGhpcy5zaW0ucHVibGljVHJ1c3QgPCA0MDtcbiAgICB0aGlzLmVsUmVjYWxsQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3dSZWNhbGwpO1xuICAgIHRoaXMuZWxSZWNhbGxWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnJlY2FsbFJpc2spfSVgO1xuXG4gICAgLy8gQm90dG9tIFByb3Bvc2FsIEJ1aWxkZXJcbiAgICBpZiAodGhpcy5zaW0uc2VsZWN0ZWRTZWdtZW50SWQgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHNlZ0NmZyA9IENPUlJJRE9SX1NFR01FTlRTW3RoaXMuc2ltLnNlbGVjdGVkU2VnbWVudElkXTtcbiAgICAgIGNvbnN0IHNlZ1N0YXRlID0gdGhpcy5zaW0uc2VnbWVudHNbdGhpcy5zaW0uc2VsZWN0ZWRTZWdtZW50SWRdO1xuICAgICAgdGhpcy5lbFNlZ05hbWUudGV4dENvbnRlbnQgPSBgJHtzZWdDZmcubmFtZX0ke3NlZ1N0YXRlLmxvY2tlZCA/ICcgKExvY2tlZCknIDogJyd9YDtcbiAgICAgIHRoaXMuZWxTZWdIaW50LnRleHRDb250ZW50ID0gYCR7VklTSU9OX0xBQkVMU1tzZWdTdGF0ZS52aXNpb25dfSBcdTAwQjcgJHtzZWdDZmcuem9uZU5vdGV9YDtcblxuICAgICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy52aXNpb25CdXR0b25zKSB7XG4gICAgICAgIGNvbnN0IHYgPSBidG4uZGF0YXNldC52aXNpb24gYXMgVmlzaW9uVHlwZTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNlZ1N0YXRlLnZpc2lvbiA9PT0gdik7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IEJvb2xlYW4oc2VnU3RhdGUubG9ja2VkKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFNlZ05hbWUudGV4dENvbnRlbnQgPSAnU2VsZWN0IGEgU2VnbWVudCc7XG4gICAgICB0aGlzLmVsU2VnSGludC50ZXh0Q29udGVudCA9ICdUYXAgYW55IHJhaWwgc2VnbWVudCB0byBhc3NpZ24gYSB2aXNpb24nO1xuICAgICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy52aXNpb25CdXR0b25zKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUHJpbWFyeSBQaGFzZSBDVEFcbiAgICBpZiAodGhpcy5zaW0ucGhhc2UgPT09ICdwbGFubmluZ18xJykge1xuICAgICAgdGhpcy5idG5QaGFzZUN0YS50ZXh0Q29udGVudCA9ICdDb252ZW5lIFB1YmxpYyBIZWFyaW5nICMxJztcbiAgICAgIHRoaXMuYnRuUGhhc2VDdGEuY2xhc3NMaXN0LnJlbW92ZSgnY291bmNpbC1tb2RlJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpbS5waGFzZSA9PT0gJ3BsYW5uaW5nXzInKSB7XG4gICAgICB0aGlzLmJ0blBoYXNlQ3RhLnRleHRDb250ZW50ID0gJ0NvbnZlbmUgUHVibGljIEhlYXJpbmcgIzInO1xuICAgICAgdGhpcy5idG5QaGFzZUN0YS5jbGFzc0xpc3QucmVtb3ZlKCdjb3VuY2lsLW1vZGUnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnBoYXNlID09PSAncGxhbm5pbmdfMycpIHtcbiAgICAgIHRoaXMuYnRuUGhhc2VDdGEudGV4dENvbnRlbnQgPSAnUHJlc2VudCB0byBDaXR5IENvdW5jaWwnO1xuICAgICAgdGhpcy5idG5QaGFzZUN0YS5jbGFzc0xpc3QuYWRkKCdjb3VuY2lsLW1vZGUnKTtcbiAgICB9XG5cbiAgICAvLyBTdGFrZWhvbGRlciBEcmF3ZXJcbiAgICB0aGlzLnJlbmRlclN0YWtlaG9sZGVyRHJhd2VyKCk7XG5cbiAgICAvLyBNb2RhbHMgKFB1YmxpYyBIZWFyaW5nLCBEZXZlbG9wZXIgQmlkLCBFbmQgT3V0Y29tZSlcbiAgICB0aGlzLnJlbmRlckV2ZW50TW9kYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3Rha2Vob2xkZXJEcmF3ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSB0aGlzLnNpbS5zZWxlY3RlZFN0YWtlaG9sZGVySWQ7XG4gICAgaWYgKCFpZCB8fCB0aGlzLnNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzTW9kYWxQaGFzZSgpKSB7XG4gICAgICB0aGlzLnN0YWtlaG9sZGVyRHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGNmZyA9IFNUQUtFSE9MREVSUy5maW5kKChzKSA9PiBzLmlkID09PSBpZCkhO1xuICAgIGNvbnN0IHJ0ID0gdGhpcy5zaW0uc3Rha2Vob2xkZXJzW2lkXTtcblxuICAgIHRoaXMuc3Rha2Vob2xkZXJEcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3QgcG9ydHJhaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLXBvcnRyYWl0JykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICBwb3J0cmFpdC5zcmMgPSBjZmcucG9ydHJhaXRVcmw7XG4gICAgcG9ydHJhaXQuYWx0ID0gY2ZnLnJlcE5hbWU7XG4gICAgcG9ydHJhaXQuc3R5bGUuYm9yZGVyQ29sb3IgPVxuICAgICAgcnQuYXBwcm92YWwgPj0gNjAgPyAndmFyKC0tc2FnZSknIDogcnQuYXBwcm92YWwgPj0gNDUgPyAndmFyKC0tb2NocmUpJyA6ICd2YXIoLS1kYW5nZXIpJztcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmF3ZXItbmFtZScpIS50ZXh0Q29udGVudCA9IGAke2NmZy5yZXBOYW1lfSAoJHtjZmcuZ3JvdXBOYW1lfSlgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmF3ZXItcm9sZScpIS50ZXh0Q29udGVudCA9IHJ0Lm9yZ2FuaXplZE9wcG9zaXRpb25cbiAgICAgID8gYCR7Y2ZnLnJvbGV9IFx1MDBCNyBPUkdBTklaRUQgT1BQT1NJVElPTmBcbiAgICAgIDogY2ZnLnJvbGU7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLWFwcHJvdmFsLXZhbCcpIS50ZXh0Q29udGVudCA9IGAke3J0LmFwcHJvdmFsfSVgO1xuICAgIGNvbnN0IGJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmF3ZXItYXBwcm92YWwtYmFyJykhO1xuICAgIGJhci5zdHlsZS53aWR0aCA9IGAke3J0LmFwcHJvdmFsfSVgO1xuICAgIGJhci5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPVxuICAgICAgcnQuYXBwcm92YWwgPj0gNjAgPyAndmFyKC0tc2FnZSknIDogcnQuYXBwcm92YWwgPj0gNDUgPyAndmFyKC0tb2NocmUpJyA6ICd2YXIoLS1kYW5nZXIpJztcblxuICAgIGNvbnN0IHF1b3RlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLXF1b3RlJykhO1xuICAgIHF1b3RlRWwudGV4dENvbnRlbnQgPSBgXCIke3J0LnF1b3RlfVwiYDtcbiAgICBxdW90ZUVsLnN0eWxlLmJvcmRlckxlZnRDb2xvciA9XG4gICAgICBydC5hcHByb3ZhbCA+PSA2MCA/ICd2YXIoLS1zYWdlKScgOiBydC5hcHByb3ZhbCA+PSA0NSA/ICd2YXIoLS1vY2hyZSknIDogJ3ZhcigtLWRhbmdlciknO1xuXG4gICAgY29uc3QgY2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLWNoaXBzJykhO1xuICAgIGNoaXBzLmlubmVySFRNTCA9IGNmZy5wcmlvcml0aWVzLm1hcCgocCkgPT4gYDxzcGFuIGNsYXNzPVwiY2hpcFwiPiR7cH08L3NwYW4+YCkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIGlzTW9kYWxQaGFzZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5zaW0ucGhhc2UgPT09ICdoZWFyaW5nXzEnIHx8XG4gICAgICB0aGlzLnNpbS5waGFzZSA9PT0gJ2hlYXJpbmdfMicgfHxcbiAgICAgIHRoaXMuc2ltLnBoYXNlID09PSAnZGV2ZWxvcGVyX2JpZCcgfHxcbiAgICAgIHRoaXMuc2ltLnBoYXNlID09PSAnZW5kZWQnXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRXZlbnRNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaXNNb2RhbFBoYXNlKCkgfHwgdGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmV2ZW50TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxhc3RNb2RhbEtleSA9ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG1vZGFsS2V5ID0gYCR7dGhpcy5zaW0ucGhhc2V9XyR7dGhpcy5zaW0ucGV0aXRpb25zVmVyaWZpZWR9XyR7dGhpcy5zaW0ub3V0Y29tZT8uZmluYWxTY29yZSA/PyAwfWA7XG4gICAgaWYgKG1vZGFsS2V5ID09PSB0aGlzLmxhc3RNb2RhbEtleSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdE1vZGFsS2V5ID0gbW9kYWxLZXk7XG5cbiAgICB0aGlzLmV2ZW50TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAodGhpcy5zaW0ucGhhc2UgPT09ICdoZWFyaW5nXzEnIHx8IHRoaXMuc2ltLnBoYXNlID09PSAnaGVhcmluZ18yJykge1xuICAgICAgY29uc3Qgcm91bmROdW0gPSB0aGlzLnNpbS5waGFzZSA9PT0gJ2hlYXJpbmdfMScgPyAxIDogMjtcbiAgICAgIGNvbnN0IGFjdGlvbnMgPSB0aGlzLnNpbS5nZXRBY3RpdmVIZWFyaW5nQWN0aW9ucygpO1xuXG4gICAgICBjb25zdCB2b2ljZXNIdG1sID0gU1RBS0VIT0xERVJTLm1hcCgoY2ZnKSA9PiB7XG4gICAgICAgIGNvbnN0IHJ0ID0gdGhpcy5zaW0uc3Rha2Vob2xkZXJzW2NmZy5pZF07XG4gICAgICAgIGNvbnN0IHN0YXR1c0NsYXNzID1cbiAgICAgICAgICBydC5hcHByb3ZhbCA8IDQ1IHx8IHJ0Lm9yZ2FuaXplZE9wcG9zaXRpb25cbiAgICAgICAgICAgID8gJ3N0YXR1cy1yZWQnXG4gICAgICAgICAgICA6IHJ0LmFwcHJvdmFsIDwgNjBcbiAgICAgICAgICAgICAgPyAnc3RhdHVzLWFtYmVyJ1xuICAgICAgICAgICAgICA6ICdzdGF0dXMtZ3JlZW4nO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2b2ljZS1jYXJkICR7c3RhdHVzQ2xhc3N9XCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cIiR7Y2ZnLnBvcnRyYWl0VXJsfVwiIGFsdD1cIiR7Y2ZnLnJlcE5hbWV9XCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7Zm9udC1zaXplOjE0cHg7XCI+JHtjZmcuZ3JvdXBOYW1lfSBcdTAwQjcgJHtydC5hcHByb3ZhbH0lICR7cnQub3JnYW5pemVkT3Bwb3NpdGlvbiA/ICdcdTI2QTAgT1BQT1NFRCcgOiAnJ308L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMi41cHg7Y29sb3I6dmFyKC0taW5rLW11dGVkKTttYXJnaW4tdG9wOjNweDtsaW5lLWhlaWdodDoxLjM1O1wiPlwiJHtydC5xdW90ZX1cIjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KS5qb2luKCcnKTtcblxuICAgICAgY29uc3QgY2hvaWNlc0h0bWwgPSBhY3Rpb25zXG4gICAgICAgIC5tYXAoKGEpID0+IHtcbiAgICAgICAgICBjb25zdCBsb2NrZWQgPSBCb29sZWFuKGEubWluUGV0aXRpb25zICYmIHRoaXMuc2ltLnBldGl0aW9uc1ZlcmlmaWVkIDwgYS5taW5QZXRpdGlvbnMpO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtaGVhcmluZy1hY3Rpb249XCIke2EuaWR9XCIgdHlwZT1cImJ1dHRvblwiICR7bG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgPHNwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj4ke2EudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWRlc2NcIj4ke2EuZGVzY3JpcHRpb259PC9zcGFuPlxuICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRhZ1wiPiR7YS50YWd9PC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgYDtcbiAgICAgICAgfSlcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICB0aGlzLmV2ZW50TW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPlRyYW5zcGFyZW50IFB1YmxpYyBIZWFyaW5nICMke3JvdW5kTnVtfTwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk5laWdoYm9yaG9vZCBGZWVkYmFjayAmIEFtZW5kbWVudHM8L2gyPlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+TGlzdGVuIHRvIGV2ZXJ5IGNvcnJpZG9yIG5laWdoYm9yaG9vZC4gQWRkcmVzc2luZyByZWQtcmluZ2VkIGdyb3VwcyBwcmV2ZW50cyBPcmdhbml6ZWQgT3Bwb3NpdGlvbiBhdCB0aGUgQ2l0eSBDb3VuY2lsIHZvdGUuPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaGVhcmluZy12b2ljZXNcIj4ke3ZvaWNlc0h0bWx9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiPiR7Y2hvaWNlc0h0bWx9PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLmV2ZW50TW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1oZWFyaW5nLWFjdGlvbl0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc2ltLnJlc29sdmVIZWFyaW5nQWN0aW9uKGJ0bi5kYXRhc2V0LmhlYXJpbmdBY3Rpb24hKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaW0ucGhhc2UgPT09ICdkZXZlbG9wZXJfYmlkJykge1xuICAgICAgY29uc3QgY2FuQ29tcHJvbWlzZSA9IHRoaXMuc2ltLnBldGl0aW9uc1ZlcmlmaWVkID49IDM7XG4gICAgICB0aGlzLmV2ZW50TW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiIHN0eWxlPVwiY29sb3I6dmFyKC0tdGVycmFjb3R0YSk7XCI+VXJnZW50IE1pZC1TZXNzaW9uIFByb3Bvc2FsPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+Q29ycG9yYXRlIERldmVsb3BlciBCaWQgQXJyaXZlcyE8L2gyPlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+XG4gICAgICAgICAgPHN0cm9uZz5BcGV4IENvcnJpZG9yIFBhcnRuZXJzPC9zdHJvbmc+IG9mZmVycyA8c3Ryb25nPiskNi4wTSBxdWljayBjYXNoPC9zdHJvbmc+IHRvIGFjcXVpcmUgTWFpbiBQbGF6YSBmb3IgYSBjb21tZXJjaWFsIGNvbXBsZXguIFJlc2lkZW50cyB3b3JyeSBpdCB3aWxsIGRpc3BsYWNlIHNtYWxsIHNob3BzIGFuZCB3b3JzZW4gY3JlZWsgcnVub2ZmXHUyMDE0dW5sZXNzIHlvdSBjb3VudGVyIHdpdGggYSA8c3Ryb25nPkNvbXByb21pc2UgQ2xhdXNlPC9zdHJvbmc+LlxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1kZXYtY2hvaWNlPVwiY29tcHJvbWlzZVwiIHR5cGU9XCJidXR0b25cIiAke2NhbkNvbXByb21pc2UgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgICAgPHNwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRpdGxlXCI+Q291bnRlciB3aXRoIENvbXByb21pc2UgQ2xhdXNlIChSZWNvbW1lbmRlZCk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWRlc2NcIj5FbmZvcmNlIGEgc21hbGxlciBmb290cHJpbnQsIG1hbmRhdG9yeSBwb2NrZXQgcGFya3MsIGFuZCBsb2NhbC1zaG9wIHN0b3JlZnJvbnRzIG9uIE1haW4gUGxhemEuPC9zcGFuPlxuICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGFnXCI+JHtjYW5Db21wcm9taXNlID8gJyskMy4wTSBcdTAwQjcgKzEyIFRydXN0JyA6IGBOZWVkcyAzIFBldGl0aW9ucyAoJHt0aGlzLnNpbS5wZXRpdGlvbnNWZXJpZmllZH0vMylgfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtZGV2LWNob2ljZT1cInJlamVjdGVkXCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgPHNwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRpdGxlXCI+UmVqZWN0IENvcnBvcmF0ZSBCaWQgT3V0cmlnaHQ8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWRlc2NcIj5LZWVwIGFsbCA2IGNvcnJpZG9yIHNlZ21lbnRzIDEwMCUgcHVibGljLiBObyBkZXZlbG9wZXIgY2FzaCwgYnV0IHN0cm9uZyBncmFzc3Jvb3RzIGdvb2R3aWxsLjwvc3Bhbj5cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRhZ1wiPisxMCBUcnVzdCBcdTAwQjcgKzYgU2hvcHMvSG9tZXM8L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLWRldi1jaG9pY2U9XCJhY2NlcHRlZFwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIDxzcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS10aXRsZVwiPkFjY2VwdCBRdWljayBDYXNoIE9mZmVyPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1kZXNjXCI+VGFrZSArJDYuME0gaW1tZWRpYXRlbHksIGJ1dCBwcml2YXRpemluZyBNYWluIFBsYXphIHNsYXNoZXMgUHVibGljIFRydXN0IGFuZCBzcGFya3MgUmVjYWxsIFJpc2suPC9zcGFuPlxuICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGFnXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiNmZGU4ZTY7Y29sb3I6dmFyKC0tZGFuZ2VyKTtcIj4rJDYuME0gXHUwMEI3IC0yOCBUcnVzdDwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLmV2ZW50TW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1kZXYtY2hvaWNlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zaW0ucmVzb2x2ZURldmVsb3BlckJpZChidG4uZGF0YXNldC5kZXZDaG9pY2UgYXMgJ2NvbXByb21pc2UnIHwgJ3JlamVjdGVkJyB8ICdhY2NlcHRlZCcpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNpbS5waGFzZSA9PT0gJ2VuZGVkJyAmJiB0aGlzLnNpbS5vdXRjb21lKSB7XG4gICAgICBjb25zdCBvID0gdGhpcy5zaW0ub3V0Y29tZTtcbiAgICAgIGNvbnN0IGtpY2tlciA9XG4gICAgICAgIG8ucmVhc29uID09PSAncmVjYWxsX3BldGl0aW9uJ1xuICAgICAgICAgID8gJ1JlY2FsbCBQZXRpdGlvbiBUcmlnZ2VyZWQnXG4gICAgICAgICAgOiBvLndvblxuICAgICAgICAgICAgPyAnQ2l0eSBDb3VuY2lsIFJlc29sdXRpb24gQXBwcm92ZWQhJ1xuICAgICAgICAgICAgOiAnQ2l0eSBDb3VuY2lsIFZvdGUgRmFpbGVkJztcbiAgICAgIGNvbnN0IHRpdGxlID1cbiAgICAgICAgby5yZWFzb24gPT09ICdyZWNhbGxfcGV0aXRpb24nXG4gICAgICAgICAgPyAnRmFjaWxpdGF0aW9uIEhhbHRlZCBieSBSZWNhbGwnXG4gICAgICAgICAgOiBvLndvblxuICAgICAgICAgICAgPyBgQ29ycmlkb3IgUGxhbiBQYXNzZWQgKCR7by55ZXNWb3Rlc31cdTIwMTMke28ubm9Wb3Rlc30pYFxuICAgICAgICAgICAgOiBgUHJvcG9zYWwgVm90ZWQgRG93biAoJHtvLnllc1ZvdGVzfVx1MjAxMyR7by5ub1ZvdGVzfSlgO1xuXG4gICAgICBjb25zdCBzZWF0c0h0bWwgPVxuICAgICAgICBvLmNvdW5jaWxTZWF0cy5sZW5ndGggPiAwXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImNvdW5jaWwtZ3JpZFwiPiR7by5jb3VuY2lsU2VhdHNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoc2VhdCkgPT4gYFxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWF0LWNhcmQgJHtzZWF0LnZvdGVZZXMgPyAndm90ZS15ZXMnIDogJ3ZvdGUtbm8nfVwiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7XCI+XG4gICAgICAgICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LXNpemU6MTNweDtcIj4ke3NlYXQubmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzZWF0LXZvdGUtYmFkZ2VcIiBzdHlsZT1cImNvbG9yOiR7c2VhdC52b3RlWWVzID8gJ3ZhcigtLXNhZ2UpJyA6ICd2YXIoLS1kYW5nZXIpJ307XCI+JHtzZWF0LnZvdGVZZXMgPyAnWUVTJyA6ICdOTyd9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6dmFyKC0taW5rLW11dGVkKTtcIj4ke3NlYXQucm9sZX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDttYXJnaW4tdG9wOjJweDtcIj4ke3NlYXQucmVhc29ufTwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICBgLFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX08L2Rpdj5gXG4gICAgICAgICAgOiAnJztcblxuICAgICAgdGhpcy5ldmVudE1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIiBzdHlsZT1cImNvbG9yOiR7by53b24gPyAndmFyKC0tc2FnZSknIDogJ3ZhcigtLWRhbmdlciknfTtcIj4ke2tpY2tlcn08L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3RpdGxlfTwvaDI+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtc3VidGl0bGVcIj4ke28uc3VtbWFyeX08L3A+XG4gICAgICAgICR7c2VhdHNIdG1sfVxuICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtc3VtbWFyeVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS10aWxlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxhYmVsXCI+Q291bmNpbCBTY29yZTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC12YWx1ZVwiPiR7by5maW5hbFNjb3JlfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS10aWxlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxhYmVsXCI+Q29uc2Vuc3VzPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXZhbHVlXCI+JHt0aGlzLnNpbS5nZXRDb25zZW5zdXMoKX0lPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbGFiZWxcIj5QdWJsaWMgVHJ1c3Q8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdmFsdWVcIj4ke3RoaXMuc2ltLnB1YmxpY1RydXN0fSU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1sYWJlbFwiPlBldGl0aW9uczwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC12YWx1ZVwiPiR7dGhpcy5zaW0ucGV0aXRpb25zVmVyaWZpZWR9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1wbGF5LWFnYWluXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIHR5cGU9XCJidXR0b25cIj5OZXcgRmFjaWxpdGF0aW9uPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgncGluX2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc2ltLnJlc3RhcnRHYW1lKCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJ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LFlBQUksb0JBQW9CLElBQUksbUJBQW1CLFNBQVM7QUFBQSxNQUMxRCxXQUFXLEVBQUUsSUFBSSxZQUFZLE1BQU0sT0FBTyxJQUFJLHNCQUFzQixNQUFNO0FBQ3hFLFlBQUksb0JBQW9CLElBQUksbUJBQW1CLFNBQVM7QUFBQSxNQUMxRCxXQUFXLEVBQUUsSUFBSSxZQUFZLE1BQU0sT0FBTyxJQUFJLHNCQUFzQixNQUFNO0FBQ3hFLFlBQUksb0JBQW9CLElBQUksbUJBQW1CLE1BQU07QUFBQSxNQUN2RCxXQUFXLEVBQUUsSUFBSSxZQUFZLE1BQU0sS0FBSztBQUN0QyxrQkFBVSxXQUFXO0FBQ3JCLFlBQUksT0FBTztBQUFBLE1BQ2IsV0FBVyxFQUFFLFFBQVEsVUFBVTtBQUM3QixZQUFJLGtCQUFrQixJQUFJO0FBQUEsTUFDNUI7QUFBQSxJQUNGLENBQUM7QUFHRCxVQUFNLFNBQXFCO0FBQUEsTUFDekIsSUFBSSxRQUFRO0FBQ1YsZUFBTztBQUFBLFVBQ0wsUUFBUSxJQUFJO0FBQUEsVUFDWixPQUFPLElBQUk7QUFBQSxVQUNYLE9BQU8sSUFBSSxTQUFTLGNBQWMsSUFBSSxhQUFhLElBQUk7QUFBQSxVQUN2RCxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxNQUFNLElBQUksVUFBVSxDQUFDO0FBQUEsVUFDbkQsUUFBUSxJQUFJO0FBQUEsVUFDWixtQkFBbUIsSUFBSTtBQUFBLFVBQ3ZCLGFBQWEsSUFBSTtBQUFBLFVBQ2pCLFlBQVksSUFBSTtBQUFBLFVBQ2hCLFdBQVcsSUFBSSxhQUFhO0FBQUEsVUFDNUIsbUJBQW1CLElBQUk7QUFBQSxVQUN2QixRQUFRO0FBQUEsWUFDTixtQkFBbUIsSUFBSTtBQUFBLFlBQ3ZCLHVCQUF1QixJQUFJO0FBQUEsVUFDN0I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxDQUFDO0FBQ25ELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxZQUFJLE9BQU87QUFBQSxNQUNiO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxVQUFVLElBQUk7QUFDbEIsbUJBQVcsTUFBTSxNQUFNLGVBQWU7QUFBQSxNQUN4QztBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksVUFBVSxLQUFLO0FBQ25CLG1CQUFXLE1BQU0sT0FBTyxlQUFlO0FBQUEsTUFDekM7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=

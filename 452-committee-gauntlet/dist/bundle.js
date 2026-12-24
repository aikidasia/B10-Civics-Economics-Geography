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

  // ../tmp/pf-build-phaser-shim-D3bpB6/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-D3bpB6/phaser-global-shim.cjs"(exports, module) {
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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.72,
    muteStorageKey: "committee-gauntlet-muted",
    defaultSfxMinGapMs: 40
  });
  var loaded = false;
  var bgmStarted = false;
  async function initAudioAssets() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/capitol_bgm.mp3",
      gavel: "assets/audio/gavel.wav",
      parchment: "assets/audio/parchment.wav",
      vote_chime: "assets/audio/vote_chime.wav",
      red_tape: "assets/audio/red_tape.wav",
      compromise: "assets/audio/compromise.wav",
      tactic: "assets/audio/tactic.wav",
      victory: "assets/audio/victory.wav",
      stall: "assets/audio/stall.wav",
      click: "assets/audio/click.wav"
    });
  }
  function unlockAndStartBgm() {
    void audio.unlock().then(() => {
      if (!bgmStarted) {
        bgmStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    });
  }
  function playSfx(key, opts) {
    audio.playSfx(key, opts);
  }
  function toggleMute() {
    return audio.toggleMute();
  }
  function isMuted() {
    return audio.isMuted();
  }

  // src/data/legislation.ts
  var PIPELINE_LABELS = [
    "1. Subcommittee",
    "2. Rules Comm.",
    "3. Senate Floor",
    "4. Conference",
    "5. President"
  ];
  var CHAMBERS = [
    {
      id: "house-subcommittee",
      shortName: "Subcommittee",
      name: "House Subcommittee Markup",
      totalSeats: 21,
      neededYeas: 12,
      startingYeas: 7,
      sessionSeconds: 48,
      bottlenecks: [
        {
          id: "jurisdiction-hold",
          label: "Jurisdiction Hold",
          description: "Energy & Water subcommittees dispute markup authority."
        }
      ],
      amendments: [
        {
          id: "sub-filter-grants",
          title: "Municipal Filter Grants",
          description: "Funds lead-pipe testing for local town water systems.",
          yeasDelta: 3,
          perkDelta: 0
        },
        {
          id: "sub-jurisdiction-waiver",
          title: "Joint Jurisdiction Waiver",
          description: "Shares oversight report to clear the Jurisdiction Hold.",
          yeasDelta: 1,
          perkDelta: -5,
          clearsBottleneckId: "jurisdiction-hold"
        },
        {
          id: "sub-industrial-caps",
          title: "Strict Runoff Caps",
          description: "Strong clean-water rule \u2014 sparks committee debate!",
          yeasDelta: 3,
          perkDelta: 5,
          controversial: true,
          argumentPrompt: "Industry-district reps are arguing over strict runoff fines! Apply Compromise Pressure to trade a minor paperwork perk and win stubborn votes.",
          compromisePerkCost: 12,
          compromiseBonusYeas: 3
        }
      ]
    },
    {
      id: "house-rules",
      shortName: "Rules Comm.",
      name: "House Rules Committee Scheduling",
      totalSeats: 13,
      neededYeas: 8,
      startingYeas: 4,
      sessionSeconds: 48,
      bottlenecks: [
        {
          id: "calendar-logjam",
          label: "Calendar Logjam",
          description: "Bill is stuck behind three appropriations resolutions."
        },
        {
          id: "rule-dispute",
          label: "Closed-Rule Hold",
          description: "Minority members demand floor amendment time."
        }
      ],
      amendments: [
        {
          id: "rules-structured-debate",
          title: "Structured Debate Rule",
          description: "Sets a 2-hour floor clock, clearing the Calendar Logjam.",
          yeasDelta: 2,
          perkDelta: 0,
          clearsBottleneckId: "calendar-logjam"
        },
        {
          id: "rules-open-slot",
          title: "Bipartisan Floor Slot",
          description: "Allows 2 germane floor amendments to lift Closed-Rule Hold.",
          yeasDelta: 2,
          perkDelta: -5,
          clearsBottleneckId: "rule-dispute"
        },
        {
          id: "rules-fast-track",
          title: "Fast-Track Suspension",
          description: "Skips procedural delay \u2014 triggers Rules Committee dispute!",
          yeasDelta: 2,
          perkDelta: 0,
          controversial: true,
          argumentPrompt: "Rules Committee hawks object to fast-tracking debate! Trade a minor regional study perk with Compromise Pressure to secure the rule.",
          compromisePerkCost: 12,
          compromiseBonusYeas: 2
        }
      ]
    },
    {
      id: "senate-floor",
      shortName: "Senate Floor",
      name: "Senate Floor Amendments",
      totalSeats: 100,
      neededYeas: 60,
      startingYeas: 44,
      sessionSeconds: 52,
      bottlenecks: [
        {
          id: "senate-hold",
          label: "Procedural Hold",
          description: "A senator placed an anonymous hold blocking floor debate."
        }
      ],
      amendments: [
        {
          id: "sen-watershed-compact",
          title: "State Watershed Compacts",
          description: "Lets neighboring states co-manage river basin cleanup.",
          yeasDelta: 9,
          perkDelta: 0
        },
        {
          id: "sen-unanimous-consent",
          title: "Unanimous Consent Deal",
          description: "Guarantees a floor speech slot to lift the Procedural Hold.",
          yeasDelta: 5,
          perkDelta: -5,
          clearsBottleneckId: "senate-hold"
        },
        {
          id: "sen-nitrate-standard",
          title: "Federal Nitrate Standard",
          description: "Sets uniform river limits \u2014 sparks a fierce floor argument!",
          yeasDelta: 7,
          perkDelta: 5,
          controversial: true,
          argumentPrompt: "Farm-state senators are deadlocked over nitrate compliance! Use Compromise Pressure to trim an urban fountain perk and secure 60-vote cloture.",
          compromisePerkCost: 15,
          compromiseBonusYeas: 8
        }
      ]
    },
    {
      id: "conference-committee",
      shortName: "Conference",
      name: "Bicameral Conference Committee",
      totalSeats: 10,
      neededYeas: 6,
      startingYeas: 4,
      sessionSeconds: 58,
      isConference: true,
      bottlenecks: [
        {
          id: "text-discrepancy",
          label: "Text Mismatch Flag",
          description: "House and Senate passed differing clauses \u2014 reconcile all 3 sections!"
        }
      ],
      amendments: [],
      conferenceClauses: [
        {
          id: "sec-101",
          section: "Sec. 101 Funding",
          houseText: "$4.2B over 5 yrs",
          senateText: "$2.8B over 5 yrs",
          compromiseText: "$3.5B over 5 yrs"
        },
        {
          id: "sec-204",
          section: "Sec. 204 Oversight",
          houseText: "Federal EPA Boards",
          senateText: "State Commissions",
          compromiseText: "Joint Fed-State Board"
        },
        {
          id: "sec-310",
          section: "Sec. 310 Deadline",
          houseText: "24-Month Retrofit",
          senateText: "48-Month Phase-In",
          compromiseText: "36-Month Tiered Plan"
        }
      ]
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

  // src/game/GameEngine.ts
  var GameEngine = class {
    screen = "title";
    stageIndex = 0;
    yeas = 0;
    neededYeas = 12;
    totalSeats = 21;
    timeRemaining = 48;
    maxTime = 48;
    clockFrozenSeconds = 0;
    perks = 100;
    score = 0;
    bottlenecks = [];
    amendments = [];
    conferenceClauses = [];
    activeArgument = null;
    tacticsUsed = { speech: false, store: false, rider: false };
    compromisesMade = 0;
    amendmentsPassed = 0;
    stallReason = "";
    civicsLesson = "";
    paused = false;
    constructor() {
      this.loadStage(0, false);
    }
    getSnapshot() {
      const stageName = this.stageIndex >= CHAMBERS.length ? "The President's Desk" : CHAMBERS[this.stageIndex].name;
      return {
        screen: this.screen,
        stageIndex: this.stageIndex,
        stageName,
        yeas: this.yeas,
        neededYeas: this.neededYeas,
        totalSeats: this.totalSeats,
        timeRemaining: Math.max(0, this.timeRemaining),
        maxTime: this.maxTime,
        clockFrozenSeconds: Math.max(0, this.clockFrozenSeconds),
        perks: this.perks,
        score: this.score,
        lives: this.screen === "stall" ? 0 : 1,
        bottlenecks: this.bottlenecks.map((b) => ({ ...b })),
        amendments: this.amendments.map((a) => ({ ...a })),
        conferenceClauses: this.conferenceClauses.map((c) => ({ ...c })),
        activeArgument: this.activeArgument ? { ...this.activeArgument } : null,
        tacticsUsed: { ...this.tacticsUsed },
        compromisesMade: this.compromisesMade,
        amendmentsPassed: this.amendmentsPassed,
        stallReason: this.stallReason,
        civicsLesson: this.civicsLesson,
        player: {
          chamberIndex: this.stageIndex,
          billIntegrity: this.perks
        }
      };
    }
    start() {
      this.screen = "playing";
      this.perks = 100;
      this.score = 0;
      this.compromisesMade = 0;
      this.amendmentsPassed = 0;
      this.tacticsUsed = { speech: false, store: false, rider: false };
      this.stallReason = "";
      this.civicsLesson = "";
      this.paused = false;
      this.loadStage(0, true);
      playSfx("parchment");
      this.emitState();
      gameEvents.emit("toast", {
        text: "H.R. 452 introduced! Negotiate amendments & clear red-tape bottlenecks.",
        tone: "info"
      });
    }
    restart() {
      this.start();
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    loadStage(index, resetScoreBonus) {
      this.stageIndex = index;
      const cfg = CHAMBERS[index];
      this.yeas = cfg.startingYeas;
      this.neededYeas = cfg.neededYeas;
      this.totalSeats = cfg.totalSeats;
      this.timeRemaining = cfg.sessionSeconds;
      this.maxTime = cfg.sessionSeconds;
      this.clockFrozenSeconds = 0;
      this.activeArgument = null;
      this.bottlenecks = cfg.bottlenecks.map((b) => ({ ...b, cleared: false }));
      this.amendments = cfg.amendments.map((a) => ({ ...a, used: false }));
      this.conferenceClauses = (cfg.conferenceClauses ?? []).map((c) => ({
        ...c,
        choice: "mismatched"
      }));
      if (resetScoreBonus) {
      }
    }
    tick(dtSeconds) {
      if (this.paused || this.screen !== "playing") return;
      if (dtSeconds <= 0) return;
      if (this.clockFrozenSeconds > 0) {
        this.clockFrozenSeconds = Math.max(0, this.clockFrozenSeconds - dtSeconds);
        this.emitState();
        return;
      }
      this.timeRemaining -= dtSeconds;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        const anyTacticLeft = !this.tacticsUsed.speech || !this.tacticsUsed.store || !this.tacticsUsed.rider;
        if (anyTacticLeft) {
          this.screen = "emergency";
          playSfx("red_tape");
          gameEvents.emit("toast", {
            text: "Session clock expired! Deploy an Emergency Tactic to keep H.R. 452 alive.",
            tone: "warn"
          });
        } else {
          this.triggerStall(
            "Session Adjourned \u2014 Out of Time",
            'In Congress, bills that fail to clear committee or floor votes before a session adjourns "die in committee" unless rescued by floor maneuvers or carried over.'
          );
        }
      }
      this.emitState();
    }
    applyAmendment(amendmentId) {
      if (this.screen !== "playing") return;
      if (this.activeArgument) {
        playSfx("red_tape");
        gameEvents.emit("toast", {
          text: "Committee members are arguing! Use Compromise Pressure first.",
          tone: "warn"
        });
        return;
      }
      const card = this.amendments.find((a) => a.id === amendmentId);
      if (!card || card.used) return;
      card.used = true;
      this.amendmentsPassed += 1;
      this.yeas = Math.min(this.totalSeats, this.yeas + card.yeasDelta);
      this.perks = Math.max(10, Math.min(100, this.perks + card.perkDelta));
      this.score += 120;
      let clearedTape = false;
      if (card.clearsBottleneckId) {
        const bn = this.bottlenecks.find((b) => b.id === card.clearsBottleneckId);
        if (bn && !bn.cleared) {
          bn.cleared = true;
          clearedTape = true;
          this.score += 150;
        }
      }
      if (card.controversial) {
        this.activeArgument = {
          amendmentTitle: card.title,
          prompt: card.argumentPrompt ?? "Committee members are arguing over this clause! Apply Compromise Pressure to win stubborn votes.",
          perkCost: card.compromisePerkCost ?? 10,
          bonusYeas: card.compromiseBonusYeas ?? 3
        };
        playSfx("red_tape");
        gameEvents.emit("fx:argument");
        gameEvents.emit("toast", {
          text: `Controversial amendment! Lawmakers are arguing over "${card.title}".`,
          tone: "warn"
        });
      } else {
        playSfx(clearedTape ? "gavel" : "vote_chime");
        gameEvents.emit("fx:amendment", { yeasDelta: card.yeasDelta, clearedTape });
        gameEvents.emit("toast", {
          text: clearedTape ? `${card.title} adopted! +${card.yeasDelta} Yeas & Red-Tape bottleneck cleared.` : `${card.title} adopted! +${card.yeasDelta} Yeas.`,
          tone: "good"
        });
      }
      this.emitState();
    }
    applyCompromise() {
      if (this.screen !== "playing" || !this.activeArgument) return;
      const arg = this.activeArgument;
      this.perks = Math.max(10, this.perks - arg.perkCost);
      this.yeas = Math.min(this.totalSeats, this.yeas + arg.bonusYeas);
      this.compromisesMade += 1;
      this.score += 180;
      this.activeArgument = null;
      playSfx("compromise");
      gameEvents.emit("fx:compromise", { bonusYeas: arg.bonusYeas });
      gameEvents.emit("toast", {
        text: `Compromise Pressure worked! Traded ${arg.perkCost}% perks for +${arg.bonusYeas} stubborn Yeas.`,
        tone: "good"
      });
      this.emitState();
    }
    reconcileClause(clauseId, choice) {
      if (this.screen !== "playing") return;
      if (this.activeArgument) {
        playSfx("red_tape");
        gameEvents.emit("toast", {
          text: "Resolve the committee argument with Compromise Pressure first!",
          tone: "warn"
        });
        return;
      }
      const clause = this.conferenceClauses.find((c) => c.id === clauseId);
      if (!clause) return;
      const wasMismatched = clause.choice === "mismatched";
      clause.choice = choice;
      if (wasMismatched) {
        if (choice === "compromise") {
          this.yeas = Math.min(this.totalSeats, this.yeas + 2);
          this.perks = Math.max(10, this.perks - 5);
          this.score += 200;
          playSfx("compromise");
        } else {
          this.yeas = Math.min(this.totalSeats, this.yeas + 1);
          this.score += 120;
          playSfx("vote_chime");
          if (!this.activeArgument && this.yeas < this.neededYeas) {
            this.activeArgument = {
              amendmentTitle: clause.section,
              prompt: `The opposing chamber's conferees object to adopting only the ${choice === "house" ? "House" : "Senate"} text! Use Compromise Pressure to trade a minor perk and lock in their votes.`,
              perkCost: 10,
              bonusYeas: 2
            };
            gameEvents.emit("fx:argument");
          }
        }
      } else {
        playSfx("click");
      }
      const allMatched = this.conferenceClauses.every((c) => c.choice !== "mismatched");
      if (allMatched) {
        const bn = this.bottlenecks.find((b) => b.id === "text-discrepancy");
        if (bn && !bn.cleared) {
          bn.cleared = true;
          this.score += 250;
          playSfx("gavel");
          gameEvents.emit("fx:amendment", { yeasDelta: 0, clearedTape: true });
          gameEvents.emit("toast", {
            text: "Identical bicameral text achieved! Text Mismatch Flag cleared.",
            tone: "good"
          });
        }
      } else {
        gameEvents.emit("toast", {
          text: `${clause.section} unified (${choice === "compromise" ? "Bicameral Compromise" : choice.toUpperCase() + " text"}).`,
          tone: "info"
        });
      }
      this.emitState();
    }
    attemptAdvance() {
      if (this.screen !== "playing") return;
      const cfg = CHAMBERS[this.stageIndex];
      const activeBottlenecks = this.bottlenecks.filter((b) => !b.cleared);
      if (cfg.isConference) {
        const mismatched = this.conferenceClauses.filter((c) => c.choice === "mismatched");
        if (mismatched.length > 0) {
          this.triggerStall(
            "STALLED: Mismatched House & Senate Texts Sent to White House",
            "Under the U.S. Constitution (Article I, Section 7 \u2014 Presentment Clause), BOTH the House and Senate must pass the exact same identical text before a bill can be sent to the President."
          );
          return;
        }
      }
      if (activeBottlenecks.length > 0) {
        const names = activeBottlenecks.map((b) => b.label).join(", ");
        this.triggerStall(
          `STALLED: Ignored Committee Bottleneck (${names})`,
          "Ignoring procedural bottlenecks \u2014 such as Jurisdiction Holds, Rules Calendar Logjams, or Senate Holds \u2014 causes a bill to stall automatically before reaching a valid floor vote."
        );
        return;
      }
      if (this.activeArgument) {
        playSfx("red_tape");
        gameEvents.emit("toast", {
          text: "Members are still arguing! Use Compromise Pressure before calling the vote.",
          tone: "warn"
        });
        return;
      }
      if (this.yeas < this.neededYeas) {
        playSfx("red_tape");
        gameEvents.emit("toast", {
          text: `Not enough votes yet (${this.yeas}/${this.neededYeas} Yeas). Negotiate more amendments!`,
          tone: "warn"
        });
        return;
      }
      const timeBonus = Math.round(this.timeRemaining * 8);
      this.score += 300 + timeBonus;
      playSfx("gavel");
      const fromStage = this.stageIndex;
      const nextStage = this.stageIndex + 1;
      if (nextStage >= CHAMBERS.length) {
        this.stageIndex = nextStage;
        this.screen = "victory";
        this.score += this.perks * 5;
        this.civicsLesson = "By clearing House Subcommittee markup, Rules Committee scheduling, Senate floor amendments, and reconciling one identical text in Conference Committee, H.R. 452 fulfilled the Constitutional legislative process and was signed into law!";
        playSfx("victory");
        gameEvents.emit("fx:chamber-cleared", { fromStage, toStage: nextStage });
        gameEvents.emit("fx:victory");
        this.emitState();
        return;
      }
      this.loadStage(nextStage, false);
      gameEvents.emit("fx:chamber-cleared", { fromStage, toStage: nextStage });
      gameEvents.emit("toast", {
        text: `Vote Passed! Advancing to ${CHAMBERS[nextStage].name}.`,
        tone: "good"
      });
      this.emitState();
    }
    deployTactic(tactic) {
      if (this.screen !== "playing" && this.screen !== "emergency") return;
      if (this.tacticsUsed[tactic]) {
        playSfx("red_tape");
        gameEvents.emit("toast", {
          text: "That emergency tactic has already been used this session.",
          tone: "warn"
        });
        return;
      }
      this.tacticsUsed[tactic] = true;
      const wasEmergency = this.screen === "emergency";
      this.screen = "playing";
      if (tactic === "speech") {
        this.clockFrozenSeconds = 18;
        if (this.timeRemaining < 10) this.timeRemaining = 10;
        gameEvents.emit("toast", {
          text: "Marathon Floor Speech deployed! Session clock halted for 18 seconds.",
          tone: "good"
        });
      } else if (tactic === "store") {
        this.timeRemaining = this.maxTime;
        this.clockFrozenSeconds = 0;
        this.score = Math.max(0, this.score - 80);
        gameEvents.emit("toast", {
          text: "Bill stored for Next Session! Timer reset with all progress preserved.",
          tone: "good"
        });
      } else if (tactic === "rider") {
        let clearedCount = 0;
        for (const b of this.bottlenecks) {
          if (!b.cleared) {
            b.cleared = true;
            clearedCount += 1;
          }
        }
        if (CHAMBERS[this.stageIndex]?.isConference) {
          const mismatch = this.conferenceClauses.find((c) => c.choice === "mismatched");
          if (mismatch) mismatch.choice = "compromise";
        }
        const boost = Math.max(2, Math.ceil((this.neededYeas - this.yeas) * 0.6));
        this.yeas = Math.min(this.totalSeats, this.yeas + boost);
        this.perks = Math.max(10, this.perks - 10);
        if (wasEmergency || this.timeRemaining < 15) {
          this.timeRemaining = Math.max(this.timeRemaining, 18);
        }
        this.activeArgument = null;
        gameEvents.emit("toast", {
          text: `Snuck into Spending Package! Bypassed ${clearedCount} bottleneck(s) & gained +${boost} Yeas.`,
          tone: "good"
        });
      }
      playSfx("tactic");
      gameEvents.emit("fx:tactic", { tactic });
      this.emitState();
    }
    triggerStall(reason, lesson) {
      this.screen = "stall";
      this.stallReason = reason;
      this.civicsLesson = lesson;
      playSfx("stall");
      gameEvents.emit("fx:stall", { reason });
      this.emitState();
    }
    emitState() {
      gameEvents.emit("state:changed", this.getSnapshot());
    }
  };

  // src/scenes/CapitolScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var CHAMBER_NODES = [
    { label: "1. House Subcomm.", rx: 0.19, ry: 0.59 },
    { label: "2. Rules Comm.", rx: 0.21, ry: 0.35 },
    { label: "3. Senate Floor", rx: 0.79, ry: 0.35 },
    { label: "4. Conference", rx: 0.81, ry: 0.59 },
    { label: "President's Desk", rx: 0.5, ry: 0.47 }
  ];
  var CapitolScene = class extends import_phaser.default.Scene {
    bg;
    pipelineGfx;
    glowGfx;
    billSprite;
    staffSprite;
    memberLeft;
    memberRight;
    gavelSprite;
    redTapeIcons = [];
    stationBadges = [];
    sparkles = [];
    currentStage = 0;
    latestState = null;
    billPos = { x: 0, y: 0 };
    bgBounds = { x: 0, y: 0, w: 1280, h: 720 };
    elapsed = 0;
    memberMood = "neutral";
    moodResetTimer = 0;
    resizeHandler;
    eventUnsubs = [];
    constructor() {
      super("CapitolScene");
    }
    preload() {
      this.load.image("capitol_bg", "assets/backgrounds/capitol_cutaway.png");
      this.load.image("bill_parchment", "assets/sprites/bill_parchment.png");
      this.load.image("staff_director", "assets/sprites/staff_director.png");
      this.load.image("red_tape", "assets/sprites/red_tape.png");
      this.load.image("gavel_icon", "assets/sprites/gavel_icon.png");
      this.load.spritesheet("committee_member", "assets/sprites/committee_member_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("senator_member", "assets/sprites/senator_member_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.elapsed = 0;
      this.sparkles = [];
      this.redTapeIcons = [];
      this.stationBadges = [];
      this.bg = this.add.image(0, 0, "capitol_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.pipelineGfx = this.add.graphics().setDepth(2);
      this.glowGfx = this.add.graphics().setDepth(5);
      for (let i = 0; i < CHAMBER_NODES.length; i++) {
        const container = this.add.container(0, 0).setDepth(3);
        const pillBg = this.add.graphics();
        pillBg.fillStyle(1055792, 0.86);
        pillBg.lineStyle(2, 14263361, 0.9);
        pillBg.fillRoundedRect(-68, -15, 136, 30, 8);
        pillBg.strokeRoundedRect(-68, -15, 136, 30, 8);
        const label = this.add.text(0, 0, CHAMBER_NODES[i].label, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#f6eedc"
        }).setOrigin(0.5, 0.5);
        container.add([pillBg, label]);
        container.setData("pillBg", pillBg);
        container.setData("label", label);
        this.stationBadges.push(container);
      }
      this.memberLeft = this.add.sprite(0, 0, "committee_member", 0).setOrigin(0.5, 0.85).setDepth(6);
      this.memberRight = this.add.sprite(0, 0, "senator_member", 0).setOrigin(0.5, 0.85).setDepth(6);
      this.staffSprite = this.add.image(0, 0, "staff_director").setOrigin(0.5, 0.9).setDepth(8);
      this.billSprite = this.add.image(0, 0, "bill_parchment").setOrigin(0.5, 0.5).setDepth(9);
      for (let i = 0; i < 2; i++) {
        const rt = this.add.image(0, 0, "red_tape").setOrigin(0.5, 0.5).setDepth(10).setVisible(false);
        this.redTapeIcons.push(rt);
      }
      this.gavelSprite = this.add.image(0, 0, "gavel_icon").setOrigin(0.5, 0.5).setDepth(12).setAlpha(0);
      this.bindEvents();
      this.layout();
      this.snapActorsToStage(this.currentStage);
      this.resizeHandler = () => {
        this.layout();
        this.snapActorsToStage(this.currentStage);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        for (const unsub of this.eventUnsubs) unsub();
        this.eventUnsubs = [];
      });
    }
    bindEvents() {
      const onState = (state) => {
        this.latestState = state;
        if (state.activeArgument) {
          this.setMemberMood("arguing", 0);
        } else if (this.memberMood === "arguing") {
          this.setMemberMood("neutral", 0);
        }
        this.updateRedTapeVisuals();
        this.drawPipeline();
      };
      const onAmendment = (payload) => {
        this.setMemberMood("agreeing", 1.6);
        this.spawnSparkles(this.billPos.x, this.billPos.y, payload.clearedTape ? 5952739 : 7270580, 14);
      };
      const onArgument = () => {
        this.setMemberMood("arguing", 0);
        this.cameras.main.shake(180, 4e-3);
        this.spawnSparkles(this.billPos.x, this.billPos.y - 20, 16734810, 14);
      };
      const onCompromise = () => {
        this.setMemberMood("agreeing", 2);
        this.spawnSparkles(this.billPos.x, this.billPos.y, 15976555, 18);
      };
      const onChamberCleared = (payload) => {
        this.setMemberMood("passed", 1.4);
        this.playGavelStrike(this.billPos.x, this.billPos.y - 35);
        this.spawnSparkles(this.billPos.x, this.billPos.y, 15976555, 26);
        this.currentStage = Math.min(payload.toStage, CHAMBER_NODES.length - 1);
        const target = this.getNodeWorldPos(this.currentStage);
        this.tweens.killTweensOf(this.billPos);
        this.tweens.add({
          targets: this.billPos,
          x: target.x,
          y: target.y,
          duration: 750,
          ease: "Cubic.easeInOut",
          onComplete: () => {
            this.updateRedTapeVisuals();
            this.drawPipeline();
          }
        });
      };
      const onTactic = () => {
        this.spawnSparkles(this.billPos.x, this.billPos.y, 5952739, 22);
        this.cameras.main.flash(220, 90, 212, 227, false);
      };
      const onVictory = () => {
        this.setMemberMood("passed", 0);
        const center = this.getNodeWorldPos(4);
        this.spawnSparkles(center.x, center.y, 15976555, 40);
        this.spawnSparkles(center.x, center.y, 5952739, 30);
      };
      const onStall = () => {
        this.setMemberMood("arguing", 0);
        this.cameras.main.shake(260, 6e-3);
      };
      gameEvents.on("state:changed", onState);
      gameEvents.on("fx:amendment", onAmendment);
      gameEvents.on("fx:argument", onArgument);
      gameEvents.on("fx:compromise", onCompromise);
      gameEvents.on("fx:chamber-cleared", onChamberCleared);
      gameEvents.on("fx:tactic", onTactic);
      gameEvents.on("fx:victory", onVictory);
      gameEvents.on("fx:stall", onStall);
      this.eventUnsubs.push(
        () => gameEvents.off("state:changed", onState),
        () => gameEvents.off("fx:amendment", onAmendment),
        () => gameEvents.off("fx:argument", onArgument),
        () => gameEvents.off("fx:compromise", onCompromise),
        () => gameEvents.off("fx:chamber-cleared", onChamberCleared),
        () => gameEvents.off("fx:tactic", onTactic),
        () => gameEvents.off("fx:victory", onVictory),
        () => gameEvents.off("fx:stall", onStall)
      );
    }
    setMemberMood(mood, duration) {
      this.memberMood = mood;
      this.moodResetTimer = duration;
      const frameMap = { neutral: 0, arguing: 1, agreeing: 2, passed: 3 };
      const f = frameMap[mood];
      if (this.memberLeft && this.memberLeft.scene) this.memberLeft.setFrame(f);
      if (this.memberRight && this.memberRight.scene) this.memberRight.setFrame(f);
    }
    playGavelStrike(x, y) {
      this.gavelSprite.setPosition(x, y).setAlpha(1).setScale(0.32).setAngle(-35);
      this.tweens.add({
        targets: this.gavelSprite,
        angle: 12,
        duration: 140,
        ease: "Back.easeIn",
        yoyo: true,
        repeat: 1,
        onYoyo: () => {
          this.cameras.main.shake(90, 3e-3);
        },
        onComplete: () => {
          this.tweens.add({
            targets: this.gavelSprite,
            alpha: 0,
            duration: 300
          });
        }
      });
    }
    spawnSparkles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.4;
        const speed = 55 + Math.random() * 110;
        const arc = this.add.circle(x, y, 3 + Math.random() * 3, color, 0.95).setDepth(13);
        this.sparkles.push({
          gfx: arc,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 25,
          life: 0.75 + Math.random() * 0.4
        });
      }
    }
    getNodeWorldPos(stageIdx) {
      const node = CHAMBER_NODES[Math.min(stageIdx, CHAMBER_NODES.length - 1)];
      return {
        x: this.bgBounds.x + node.rx * this.bgBounds.w,
        y: this.bgBounds.y + node.ry * this.bgBounds.h
      };
    }
    layout() {
      const vw = this.scale.width;
      const vh = this.scale.height;
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(vw / texW, vh / texH);
      const drawW = texW * scale;
      const drawH = texH * scale;
      const centerX = vw * 0.5;
      const centerY = vh * 0.44;
      this.bg.setPosition(centerX, centerY).setDisplaySize(drawW, drawH);
      this.bgBounds = {
        x: centerX - drawW * 0.5,
        y: centerY - drawH * 0.5,
        w: drawW,
        h: drawH
      };
      const unit = Math.min(vw, vh) / 720;
      const clampedUnit = import_phaser.default.Math.Clamp(unit, 0.55, 1.15);
      this.billSprite.setScale(0.27 * clampedUnit);
      this.staffSprite.setScale(0.42 * clampedUnit);
      this.memberLeft.setScale(0.36 * clampedUnit);
      this.memberRight.setScale(0.36 * clampedUnit);
      for (const rt of this.redTapeIcons) {
        rt.setScale(0.24 * clampedUnit);
      }
      for (let i = 0; i < CHAMBER_NODES.length; i++) {
        const pos = this.getNodeWorldPos(i);
        this.stationBadges[i].setPosition(pos.x, pos.y + 44 * clampedUnit);
        this.stationBadges[i].setScale(clampedUnit * 0.92);
      }
      this.drawPipeline();
      this.updateRedTapeVisuals();
    }
    snapActorsToStage(stageIdx) {
      const pos = this.getNodeWorldPos(stageIdx);
      this.billPos.x = pos.x;
      this.billPos.y = pos.y;
      this.positionActors();
    }
    positionActors() {
      const unit = import_phaser.default.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
      const bob = Math.sin(this.elapsed * 3.2) * 5 * unit;
      this.billSprite.setPosition(this.billPos.x, this.billPos.y - 10 * unit + bob);
      this.staffSprite.setPosition(this.billPos.x - 52 * unit, this.billPos.y + 34 * unit);
      const activePos = this.getNodeWorldPos(this.currentStage);
      const argueJitter = this.memberMood === "arguing" ? Math.sin(this.elapsed * 24) * 2.5 * unit : 0;
      this.memberLeft.setPosition(activePos.x - 86 * unit + argueJitter, activePos.y + 26 * unit);
      this.memberRight.setPosition(activePos.x + 86 * unit - argueJitter, activePos.y + 26 * unit);
    }
    updateRedTapeVisuals() {
      const unit = import_phaser.default.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
      const activeBottlenecks = (this.latestState?.bottlenecks ?? []).filter((b) => !b.cleared);
      const stagePos = this.getNodeWorldPos(this.currentStage);
      for (let i = 0; i < this.redTapeIcons.length; i++) {
        const icon = this.redTapeIcons[i];
        if (i < activeBottlenecks.length && this.latestState?.screen !== "victory") {
          const offsetX = activeBottlenecks.length === 1 ? 48 * unit : (i === 0 ? 44 : -44) * unit;
          icon.setVisible(true);
          icon.setPosition(stagePos.x + offsetX, stagePos.y - 34 * unit);
        } else {
          icon.setVisible(false);
        }
      }
    }
    drawPipeline() {
      this.pipelineGfx.clear();
      for (let i = 0; i < CHAMBER_NODES.length - 1; i++) {
        const a = this.getNodeWorldPos(i);
        const b = this.getNodeWorldPos(i + 1);
        const passed = i < this.currentStage;
        this.pipelineGfx.lineStyle(passed ? 6 : 4, passed ? 3584894 : 14263361, passed ? 0.9 : 0.45);
        this.pipelineGfx.beginPath();
        this.pipelineGfx.moveTo(a.x, a.y);
        this.pipelineGfx.lineTo(b.x, b.y);
        this.pipelineGfx.strokePath();
      }
      for (let i = 0; i < this.stationBadges.length; i++) {
        const badge = this.stationBadges[i];
        const pillBg = badge.getData("pillBg");
        const isCurrent = i === this.currentStage;
        const isDone = i < this.currentStage;
        pillBg.clear();
        pillBg.fillStyle(isCurrent ? 1717078 : isDone ? 1194796 : 1055792, 0.9);
        pillBg.lineStyle(2, isCurrent ? 15976555 : isDone ? 3584894 : 8162982, 0.95);
        pillBg.fillRoundedRect(-68, -15, 136, 30, 8);
        pillBg.strokeRoundedRect(-68, -15, 136, 30, 8);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      if (this.moodResetTimer > 0) {
        this.moodResetTimer -= dt;
        if (this.moodResetTimer <= 0 && !this.latestState?.activeArgument) {
          this.setMemberMood("neutral", 0);
        }
      }
      if (this.latestState && this.latestState.stageIndex !== this.currentStage) {
        if (this.latestState.stageIndex === 0 && this.currentStage > 0) {
          this.currentStage = 0;
          this.snapActorsToStage(0);
          this.drawPipeline();
          this.updateRedTapeVisuals();
        }
      }
      this.positionActors();
      this.glowGfx.clear();
      const unit = import_phaser.default.Math.Clamp(Math.min(this.scale.width, this.scale.height) / 720, 0.55, 1.15);
      const pulse = 1 + Math.sin(this.elapsed * 4) * 0.14;
      const isFrozen = (this.latestState?.clockFrozenSeconds ?? 0) > 0;
      const auraColor = isFrozen ? 5952739 : 15976555;
      this.glowGfx.fillStyle(auraColor, 0.22);
      this.glowGfx.fillCircle(this.billSprite.x, this.billSprite.y, 44 * unit * pulse);
      this.glowGfx.fillStyle(5952739, 0.14);
      this.glowGfx.fillCircle(this.billSprite.x, this.billSprite.y, 30 * unit * pulse);
      const rtPulse = 0.24 * unit * (1 + Math.sin(this.elapsed * 7) * 0.08);
      for (const rt of this.redTapeIcons) {
        if (rt.visible) {
          rt.setScale(rtPulse);
          rt.setAngle(Math.sin(this.elapsed * 5) * 6);
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life -= dt;
        if (s.life <= 0) {
          s.gfx.destroy();
          this.sparkles.splice(i, 1);
        } else {
          s.gfx.x += s.vx * dt;
          s.gfx.y += s.vy * dt;
          s.vy += 120 * dt;
          s.gfx.setAlpha(Math.min(1, s.life * 1.4));
        }
      }
    }
  };

  // src/ui/GameUI.ts
  var GameUI = class {
    engine;
    toastTimeout = null;
    topHud = document.getElementById("top-hud");
    bottomDock = document.getElementById("bottom-dock");
    pipelineSteps = document.getElementById("pipeline-steps");
    hudPerks = document.getElementById("hud-perks");
    hudScore = document.getElementById("hud-score");
    hudTimer = document.getElementById("hud-timer");
    hudTimerLabel = document.getElementById("hud-timer-label");
    btnMute = document.getElementById("btn-mute");
    toastBanner = document.getElementById("toast-banner");
    chamberName = document.getElementById("chamber-name");
    bottleneckStrip = document.getElementById("bottleneck-strip");
    voteBarFill = document.getElementById("vote-bar-fill");
    voteBarThreshold = document.getElementById("vote-bar-threshold");
    voteCountLabel = document.getElementById("vote-count-label");
    chamberBody = document.getElementById("chamber-body");
    btnAdvance = document.getElementById("btn-advance");
    btnAdvanceLabel = document.getElementById("btn-advance-label");
    btnAdvanceSub = document.getElementById("btn-advance-sub");
    btnTacticSpeech = document.getElementById("tactic-speech");
    btnTacticStore = document.getElementById("tactic-store");
    btnTacticRider = document.getElementById("tactic-rider");
    titleModal = document.getElementById("title-modal");
    btnStart = document.getElementById("btn-start");
    emergencyModal = document.getElementById("emergency-modal");
    emSpeech = document.getElementById("em-speech");
    emStore = document.getElementById("em-store");
    emRider = document.getElementById("em-rider");
    outcomeModal = document.getElementById("outcome-modal");
    outcomeKicker = document.getElementById("outcome-kicker");
    outcomeTitle = document.getElementById("outcome-title");
    outcomeDesc = document.getElementById("outcome-desc");
    outcomeCivics = document.getElementById("outcome-civics");
    outScore = document.getElementById("out-score");
    outPerks = document.getElementById("out-perks");
    outStage = document.getElementById("out-stage");
    btnRestart = document.getElementById("btn-restart");
    lastStructureKey = "";
    constructor(engine) {
      this.engine = engine;
      this.bindControls();
      this.bindEvents();
      this.updateMuteIcon();
      this.render(this.engine.getSnapshot());
    }
    bindControls() {
      const startAction = () => {
        unlockAndStartBgm();
        playSfx("click");
        this.engine.start();
      };
      this.btnStart.addEventListener("click", startAction);
      this.btnRestart.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("click");
        this.engine.restart();
      });
      this.btnMute.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleMute();
        this.updateMuteIcon();
      });
      this.btnAdvance.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.attemptAdvance();
      });
      this.btnTacticSpeech.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("speech");
      });
      this.btnTacticStore.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("store");
      });
      this.btnTacticRider.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("rider");
      });
      this.emSpeech.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("speech");
      });
      this.emStore.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("store");
      });
      this.emRider.addEventListener("click", () => {
        unlockAndStartBgm();
        this.engine.deployTactic("rider");
      });
      window.addEventListener("keydown", (e) => {
        const snap = this.engine.getSnapshot();
        if (snap.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startAction();
          return;
        }
        if (snap.screen === "playing") {
          if (e.key === "m" || e.key === "M") {
            toggleMute();
            this.updateMuteIcon();
          } else if (e.key === "v" || e.key === "V") {
            this.engine.attemptAdvance();
          } else if ((e.key === "c" || e.key === "C") && snap.activeArgument) {
            this.engine.applyCompromise();
          } else if (e.key === "1" || e.key === "2" || e.key === "3") {
            const idx = Number(e.key) - 1;
            const amend = snap.amendments[idx];
            if (amend && !amend.used) this.engine.applyAmendment(amend.id);
          }
        }
      });
    }
    bindEvents() {
      gameEvents.on("state:changed", (state) => this.render(state));
      gameEvents.on("toast", ({ text, tone }) => this.showToast(text, tone ?? "info"));
    }
    updateMuteIcon() {
      this.btnMute.textContent = isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    showToast(text, tone) {
      if (this.engine.getSnapshot().screen !== "playing") {
        this.toastBanner.classList.remove("visible");
        return;
      }
      this.toastBanner.textContent = text;
      this.toastBanner.className = `visible ${tone === "info" ? "" : tone}`;
      if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
      this.toastTimeout = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
      }, 3400);
    }
    render(state) {
      const isPlaying = state.screen === "playing";
      if (!isPlaying) {
        this.toastBanner.classList.remove("visible");
      }
      this.titleModal.classList.toggle("hidden", state.screen !== "title");
      this.topHud.classList.toggle("hidden", !isPlaying);
      this.bottomDock.classList.toggle("hidden", !isPlaying);
      this.emergencyModal.classList.toggle("hidden", state.screen !== "emergency");
      this.outcomeModal.classList.toggle(
        "hidden",
        state.screen !== "victory" && state.screen !== "stall"
      );
      if (state.screen === "emergency") {
        this.emSpeech.disabled = state.tacticsUsed.speech;
        this.emStore.disabled = state.tacticsUsed.store;
        this.emRider.disabled = state.tacticsUsed.rider;
      }
      if (state.screen === "victory" || state.screen === "stall") {
        const won = state.screen === "victory";
        this.outcomeKicker.textContent = won ? "Public Law Enacted \u2022 Clean Water Act" : "Legislative Pipeline Stalled";
        this.outcomeTitle.textContent = won ? "Signed Into Law!" : "Bill Stalled in Congress";
        this.outcomeTitle.style.color = won ? "#6ef0b4" : "#ff8c8c";
        this.outcomeDesc.textContent = won ? `H.R. 452 cleared all four Capitol committees with identical bicameral text and reached the President's Desk!` : state.stallReason;
        this.outcomeCivics.textContent = state.civicsLesson;
        this.outScore.textContent = String(state.score);
        this.outPerks.textContent = `${state.perks}%`;
        this.outStage.textContent = `${Math.min(state.stageIndex, 4)} / 4`;
      }
      if (!isPlaying) return;
      this.hudPerks.textContent = `${state.perks}%`;
      this.hudScore.textContent = String(state.score);
      if (state.clockFrozenSeconds > 0) {
        this.hudTimerLabel.textContent = "SPEECH HOLD";
        this.hudTimer.textContent = `${Math.ceil(state.clockFrozenSeconds)}s`;
        this.hudTimer.className = "stat-value timer-frozen";
      } else {
        this.hudTimerLabel.textContent = "Session";
        this.hudTimer.textContent = `${Math.ceil(state.timeRemaining)}s`;
        this.hudTimer.className = state.timeRemaining <= 12 ? "stat-value timer-urgent" : "stat-value";
      }
      this.pipelineSteps.innerHTML = PIPELINE_LABELS.map((lbl, idx) => {
        const cls = idx < state.stageIndex ? "done" : idx === state.stageIndex ? "active" : "";
        const arrow = idx < PIPELINE_LABELS.length - 1 ? '<span class="pipe-arrow">\u25B8</span>' : "";
        return `<span class="pipe-step ${cls}">${lbl}</span>${arrow}`;
      }).join("");
      this.chamberName.textContent = state.stageName;
      const pct = Math.min(100, state.yeas / state.totalSeats * 100);
      const threshPct = Math.min(100, state.neededYeas / state.totalSeats * 100);
      this.voteBarFill.style.width = `${pct}%`;
      this.voteBarFill.classList.toggle("passing", state.yeas >= state.neededYeas);
      this.voteBarThreshold.style.left = `${threshPct}%`;
      this.voteCountLabel.textContent = `${state.yeas} / ${state.neededYeas} Yeas (${state.totalSeats} seats)`;
      const activeBottlenecks = state.bottlenecks.filter((b) => !b.cleared);
      if (activeBottlenecks.length === 0) {
        this.bottleneckStrip.innerHTML = `<span class="clear-pill">\u2713 Red Tape Clear</span>`;
      } else {
        this.bottleneckStrip.innerHTML = activeBottlenecks.map((b) => `<span class="red-tape-pill">\u26A0 Red Tape: ${b.label}</span>`).join("");
      }
      const isConference = state.conferenceClauses.length > 0;
      const mismatchedCount = state.conferenceClauses.filter(
        (c) => c.choice === "mismatched"
      ).length;
      const hasRisk = activeBottlenecks.length > 0 || mismatchedCount > 0;
      this.btnAdvance.classList.toggle("caution", hasRisk);
      if (isConference) {
        this.btnAdvanceLabel.textContent = "Send to President's Desk";
        this.btnAdvanceSub.textContent = mismatchedCount > 0 ? `\u26A0 ${mismatchedCount} text mismatch(es) will stall!` : state.yeas >= state.neededYeas ? "Identical text ready \u2014 sign into law!" : `Need ${state.neededYeas - state.yeas} more Yea(s)`;
      } else {
        this.btnAdvanceLabel.textContent = "Call Committee Vote";
        this.btnAdvanceSub.textContent = activeBottlenecks.length > 0 ? "\u26A0 Active Red Tape will stall bill!" : state.yeas >= state.neededYeas ? "Majority reached \u2014 advance bill!" : `Need ${state.neededYeas - state.yeas} more Yea(s)`;
      }
      this.btnTacticSpeech.disabled = state.tacticsUsed.speech;
      this.btnTacticStore.disabled = state.tacticsUsed.store;
      this.btnTacticRider.disabled = state.tacticsUsed.rider;
      const structureKey = JSON.stringify({
        stage: state.stageIndex,
        arg: state.activeArgument?.amendmentTitle ?? null,
        amends: state.amendments.map((a) => a.used),
        conf: state.conferenceClauses.map((c) => c.choice)
      });
      if (structureKey !== this.lastStructureKey) {
        this.lastStructureKey = structureKey;
        this.renderChamberBody(state);
      }
    }
    renderChamberBody(state) {
      if (state.activeArgument) {
        const arg = state.activeArgument;
        this.chamberBody.innerHTML = `
        <div class="argument-box">
          <div class="argument-copy">
            <div class="argument-title">\u{1F525} Floor Argument: ${arg.amendmentTitle}</div>
            <div class="argument-desc">${arg.prompt}</div>
          </div>
          <button class="btn-compromise" id="btn-compromise">
            Apply Compromise Pressure<br>
            <small>Trade -${arg.perkCost}% Perks \u2192 +${arg.bonusYeas} Stubborn Yeas</small>
          </button>
        </div>
      `;
        document.getElementById("btn-compromise")?.addEventListener("click", () => {
          unlockAndStartBgm();
          this.engine.applyCompromise();
        });
        return;
      }
      if (state.conferenceClauses.length > 0) {
        const rowsHtml = state.conferenceClauses.map((c) => {
          const matched = c.choice !== "mismatched";
          return `
            <div class="conf-row ${matched ? "matched" : ""}">
              <div class="conf-sec">${c.section}</div>
              <div class="conf-ver"><strong>House:</strong> ${c.houseText}</div>
              <div class="conf-ver"><strong>Senate:</strong> ${c.senateText}</div>
              <div class="conf-actions">
                <button class="conf-btn ${c.choice === "house" ? "selected" : ""}" data-cid="${c.id}" data-choice="house">House</button>
                <button class="conf-btn primary ${c.choice === "compromise" ? "selected" : ""}" data-cid="${c.id}" data-choice="compromise">Reconcile</button>
                <button class="conf-btn ${c.choice === "senate" ? "selected" : ""}" data-cid="${c.id}" data-choice="senate">Senate</button>
                <span class="conf-status ${matched ? "ok" : "diff"}">${matched ? "MATCHED" : "DIFFERS"}</span>
              </div>
            </div>
          `;
        }).join("");
        this.chamberBody.innerHTML = `<div class="conference-grid">${rowsHtml}</div>`;
        this.chamberBody.querySelectorAll(".conf-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            unlockAndStartBgm();
            const cid = btn.dataset.cid;
            const choice = btn.dataset.choice;
            this.engine.reconcileClause(cid, choice);
          });
        });
        return;
      }
      const cardsHtml = state.amendments.map((a) => {
        const cls = [
          "amend-card",
          a.controversial ? "controversial" : "",
          a.clearsBottleneckId ? "clears-tape" : ""
        ].filter(Boolean).join(" ");
        const tags = [];
        if (a.yeasDelta > 0) tags.push(`<span class="tag tag-yea">+${a.yeasDelta} Yeas</span>`);
        if (a.clearsBottleneckId) tags.push(`<span class="tag tag-tape">Clears Red Tape</span>`);
        if (a.controversial) tags.push(`<span class="tag tag-risk">\u26A0 Controversial</span>`);
        if (a.perkDelta < 0) tags.push(`<span class="tag tag-perk">${a.perkDelta}% Perks</span>`);
        return `
          <button class="${cls}" data-aid="${a.id}" ${a.used ? "disabled" : ""}>
            <div class="card-top">
              <span class="card-title">${a.used ? "\u2713 " : ""}${a.title}</span>
            </div>
            <div class="card-desc">${a.description}</div>
            <div class="card-tags">${tags.join("")}</div>
          </button>
        `;
      }).join("");
      this.chamberBody.innerHTML = `<div class="cards-grid">${cardsHtml}</div>`;
      this.chamberBody.querySelectorAll(".amend-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          unlockAndStartBgm();
          this.engine.applyAmendment(btn.dataset.aid);
        });
      });
    }
  };

  // src/main.ts
  async function boot() {
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    void initAudioAssets();
    const engine = new GameEngine();
    new GameUI(engine);
    const phaserConfig = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0f1929",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [CapitolScene]
    };
    const phaserGame = new import_phaser2.default.Game(phaserConfig);
    let lastTs = performance.now();
    const stepLoop = (now) => {
      const dt = Math.min((now - lastTs) / 1e3, 0.1);
      lastTs = now;
      engine.tick(dt);
      requestAnimationFrame(stepLoop);
    };
    requestAnimationFrame(stepLoop);
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return engine.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.tick(dt);
        }
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      start() {
        engine.start();
      },
      restart() {
        engine.restart();
      },
      applyAmendment(id) {
        engine.applyAmendment(id);
      },
      applyCompromise() {
        engine.applyCompromise();
      },
      reconcileClause(clauseId, choice) {
        engine.reconcileClause(clauseId, choice);
      },
      attemptAdvance() {
        engine.attemptAdvance();
      },
      deployTactic(tactic) {
        engine.deployTactic(tactic);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUQzYnBCNi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL2xlZ2lzbGF0aW9uLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvZ2FtZS9HYW1lRW5naW5lLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2FwaXRvbFNjZW5lLnRzIiwgIi4uL3NyYy91aS9HYW1lVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGluaXRBdWRpb0Fzc2V0cyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgR2FtZUVuZ2luZSB9IGZyb20gJy4vZ2FtZS9HYW1lRW5naW5lJztcbmltcG9ydCB7IENhcGl0b2xTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NhcGl0b2xTY2VuZSc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuL3VpL0dhbWVVSSc7XG5pbXBvcnQgdHlwZSB7IEVtZXJnZW5jeVRhY3RpY0lkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgY2xlYW5seSBpZiBmb250IEFQSSB1bmF2YWlsYWJsZVxuICB9XG5cbiAgdm9pZCBpbml0QXVkaW9Bc3NldHMoKTtcblxuICBjb25zdCBlbmdpbmUgPSBuZXcgR2FtZUVuZ2luZSgpO1xuICBuZXcgR2FtZVVJKGVuZ2luZSk7XG5cbiAgY29uc3QgcGhhc2VyQ29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBmMTkyOScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0NhcGl0b2xTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShwaGFzZXJDb25maWcpO1xuXG4gIC8vIERyaXZlIGRldGVybWluaXN0aWMgc2Vzc2lvbiBjbG9jayB2aWEgcmVxdWVzdEFuaW1hdGlvbkZyYW1lXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3Qgc3RlcExvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSBsYXN0VHMpIC8gMTAwMCwgMC4xKTtcbiAgICBsYXN0VHMgPSBub3c7XG4gICAgZW5naW5lLnRpY2soZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwTG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwTG9vcCk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGVuZ2luZS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGVuZ2luZS50aWNrKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZW5naW5lLnBhdXNlKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBlbmdpbmUucmVzdW1lKCk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIGVuZ2luZS5zdGFydCgpO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIGVuZ2luZS5yZXN0YXJ0KCk7XG4gICAgfSxcbiAgICBhcHBseUFtZW5kbWVudChpZDogc3RyaW5nKSB7XG4gICAgICBlbmdpbmUuYXBwbHlBbWVuZG1lbnQoaWQpO1xuICAgIH0sXG4gICAgYXBwbHlDb21wcm9taXNlKCkge1xuICAgICAgZW5naW5lLmFwcGx5Q29tcHJvbWlzZSgpO1xuICAgIH0sXG4gICAgcmVjb25jaWxlQ2xhdXNlKGNsYXVzZUlkOiBzdHJpbmcsIGNob2ljZTogJ2hvdXNlJyB8ICdzZW5hdGUnIHwgJ2NvbXByb21pc2UnKSB7XG4gICAgICBlbmdpbmUucmVjb25jaWxlQ2xhdXNlKGNsYXVzZUlkLCBjaG9pY2UpO1xuICAgIH0sXG4gICAgYXR0ZW1wdEFkdmFuY2UoKSB7XG4gICAgICBlbmdpbmUuYXR0ZW1wdEFkdmFuY2UoKTtcbiAgICB9LFxuICAgIGRlcGxveVRhY3RpYyh0YWN0aWM6IEVtZXJnZW5jeVRhY3RpY0lkKSB7XG4gICAgICBlbmdpbmUuZGVwbG95VGFjdGljKHRhY3RpYyk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMjgsXG4gIHNmeFZvbHVtZTogMC43MixcbiAgbXV0ZVN0b3JhZ2VLZXk6ICdjb21taXR0ZWUtZ2F1bnRsZXQtbXV0ZWQnLFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxufSk7XG5cbmxldCBsb2FkZWQgPSBmYWxzZTtcbmxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBpbml0QXVkaW9Bc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChsb2FkZWQpIHJldHVybjtcbiAgbG9hZGVkID0gdHJ1ZTtcbiAgYXdhaXQgYXVkaW8ubG9hZCh7XG4gICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NhcGl0b2xfYmdtLm1wMycsXG4gICAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vZ2F2ZWwud2F2JyxcbiAgICBwYXJjaG1lbnQ6ICdhc3NldHMvYXVkaW8vcGFyY2htZW50LndhdicsXG4gICAgdm90ZV9jaGltZTogJ2Fzc2V0cy9hdWRpby92b3RlX2NoaW1lLndhdicsXG4gICAgcmVkX3RhcGU6ICdhc3NldHMvYXVkaW8vcmVkX3RhcGUud2F2JyxcbiAgICBjb21wcm9taXNlOiAnYXNzZXRzL2F1ZGlvL2NvbXByb21pc2Uud2F2JyxcbiAgICB0YWN0aWM6ICdhc3NldHMvYXVkaW8vdGFjdGljLndhdicsXG4gICAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsXG4gICAgc3RhbGw6ICdhc3NldHMvYXVkaW8vc3RhbGwud2F2JyxcbiAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9jbGljay53YXYnLFxuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICB2b2lkIGF1ZGlvLnVubG9jaygpLnRoZW4oKCkgPT4ge1xuICAgIGlmICghYmdtU3RhcnRlZCkge1xuICAgICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTZngoXG4gIGtleTogJ2dhdmVsJyB8ICdwYXJjaG1lbnQnIHwgJ3ZvdGVfY2hpbWUnIHwgJ3JlZF90YXBlJyB8ICdjb21wcm9taXNlJyB8ICd0YWN0aWMnIHwgJ3ZpY3RvcnknIHwgJ3N0YWxsJyB8ICdjbGljaycsXG4gIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH1cbik6IHZvaWQge1xuICBhdWRpby5wbGF5U2Z4KGtleSwgb3B0cyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgcmV0dXJuIGF1ZGlvLmlzTXV0ZWQoKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IENoYW1iZXJDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQSVBFTElORV9MQUJFTFMgPSBbXG4gICcxLiBTdWJjb21taXR0ZWUnLFxuICAnMi4gUnVsZXMgQ29tbS4nLFxuICAnMy4gU2VuYXRlIEZsb29yJyxcbiAgJzQuIENvbmZlcmVuY2UnLFxuICAnNS4gUHJlc2lkZW50Jyxcbl07XG5cbmV4cG9ydCBjb25zdCBDSEFNQkVSUzogQ2hhbWJlckNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdob3VzZS1zdWJjb21taXR0ZWUnLFxuICAgIHNob3J0TmFtZTogJ1N1YmNvbW1pdHRlZScsXG4gICAgbmFtZTogJ0hvdXNlIFN1YmNvbW1pdHRlZSBNYXJrdXAnLFxuICAgIHRvdGFsU2VhdHM6IDIxLFxuICAgIG5lZWRlZFllYXM6IDEyLFxuICAgIHN0YXJ0aW5nWWVhczogNyxcbiAgICBzZXNzaW9uU2Vjb25kczogNDgsXG4gICAgYm90dGxlbmVja3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdqdXJpc2RpY3Rpb24taG9sZCcsXG4gICAgICAgIGxhYmVsOiAnSnVyaXNkaWN0aW9uIEhvbGQnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0VuZXJneSAmIFdhdGVyIHN1YmNvbW1pdHRlZXMgZGlzcHV0ZSBtYXJrdXAgYXV0aG9yaXR5LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYW1lbmRtZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N1Yi1maWx0ZXItZ3JhbnRzJyxcbiAgICAgICAgdGl0bGU6ICdNdW5pY2lwYWwgRmlsdGVyIEdyYW50cycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnRnVuZHMgbGVhZC1waXBlIHRlc3RpbmcgZm9yIGxvY2FsIHRvd24gd2F0ZXIgc3lzdGVtcy4nLFxuICAgICAgICB5ZWFzRGVsdGE6IDMsXG4gICAgICAgIHBlcmtEZWx0YTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3ViLWp1cmlzZGljdGlvbi13YWl2ZXInLFxuICAgICAgICB0aXRsZTogJ0pvaW50IEp1cmlzZGljdGlvbiBXYWl2ZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NoYXJlcyBvdmVyc2lnaHQgcmVwb3J0IHRvIGNsZWFyIHRoZSBKdXJpc2RpY3Rpb24gSG9sZC4nLFxuICAgICAgICB5ZWFzRGVsdGE6IDEsXG4gICAgICAgIHBlcmtEZWx0YTogLTUsXG4gICAgICAgIGNsZWFyc0JvdHRsZW5lY2tJZDogJ2p1cmlzZGljdGlvbi1ob2xkJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3ViLWluZHVzdHJpYWwtY2FwcycsXG4gICAgICAgIHRpdGxlOiAnU3RyaWN0IFJ1bm9mZiBDYXBzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdTdHJvbmcgY2xlYW4td2F0ZXIgcnVsZSBcdTIwMTQgc3BhcmtzIGNvbW1pdHRlZSBkZWJhdGUhJyxcbiAgICAgICAgeWVhc0RlbHRhOiAzLFxuICAgICAgICBwZXJrRGVsdGE6IDUsXG4gICAgICAgIGNvbnRyb3ZlcnNpYWw6IHRydWUsXG4gICAgICAgIGFyZ3VtZW50UHJvbXB0OiAnSW5kdXN0cnktZGlzdHJpY3QgcmVwcyBhcmUgYXJndWluZyBvdmVyIHN0cmljdCBydW5vZmYgZmluZXMhIEFwcGx5IENvbXByb21pc2UgUHJlc3N1cmUgdG8gdHJhZGUgYSBtaW5vciBwYXBlcndvcmsgcGVyayBhbmQgd2luIHN0dWJib3JuIHZvdGVzLicsXG4gICAgICAgIGNvbXByb21pc2VQZXJrQ29zdDogMTIsXG4gICAgICAgIGNvbXByb21pc2VCb251c1llYXM6IDMsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvdXNlLXJ1bGVzJyxcbiAgICBzaG9ydE5hbWU6ICdSdWxlcyBDb21tLicsXG4gICAgbmFtZTogJ0hvdXNlIFJ1bGVzIENvbW1pdHRlZSBTY2hlZHVsaW5nJyxcbiAgICB0b3RhbFNlYXRzOiAxMyxcbiAgICBuZWVkZWRZZWFzOiA4LFxuICAgIHN0YXJ0aW5nWWVhczogNCxcbiAgICBzZXNzaW9uU2Vjb25kczogNDgsXG4gICAgYm90dGxlbmVja3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYWxlbmRhci1sb2dqYW0nLFxuICAgICAgICBsYWJlbDogJ0NhbGVuZGFyIExvZ2phbScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQmlsbCBpcyBzdHVjayBiZWhpbmQgdGhyZWUgYXBwcm9wcmlhdGlvbnMgcmVzb2x1dGlvbnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncnVsZS1kaXNwdXRlJyxcbiAgICAgICAgbGFiZWw6ICdDbG9zZWQtUnVsZSBIb2xkJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdNaW5vcml0eSBtZW1iZXJzIGRlbWFuZCBmbG9vciBhbWVuZG1lbnQgdGltZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGFtZW5kbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdydWxlcy1zdHJ1Y3R1cmVkLWRlYmF0ZScsXG4gICAgICAgIHRpdGxlOiAnU3RydWN0dXJlZCBEZWJhdGUgUnVsZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnU2V0cyBhIDItaG91ciBmbG9vciBjbG9jaywgY2xlYXJpbmcgdGhlIENhbGVuZGFyIExvZ2phbS4nLFxuICAgICAgICB5ZWFzRGVsdGE6IDIsXG4gICAgICAgIHBlcmtEZWx0YTogMCxcbiAgICAgICAgY2xlYXJzQm90dGxlbmVja0lkOiAnY2FsZW5kYXItbG9namFtJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncnVsZXMtb3Blbi1zbG90JyxcbiAgICAgICAgdGl0bGU6ICdCaXBhcnRpc2FuIEZsb29yIFNsb3QnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0FsbG93cyAyIGdlcm1hbmUgZmxvb3IgYW1lbmRtZW50cyB0byBsaWZ0IENsb3NlZC1SdWxlIEhvbGQuJyxcbiAgICAgICAgeWVhc0RlbHRhOiAyLFxuICAgICAgICBwZXJrRGVsdGE6IC01LFxuICAgICAgICBjbGVhcnNCb3R0bGVuZWNrSWQ6ICdydWxlLWRpc3B1dGUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdydWxlcy1mYXN0LXRyYWNrJyxcbiAgICAgICAgdGl0bGU6ICdGYXN0LVRyYWNrIFN1c3BlbnNpb24nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NraXBzIHByb2NlZHVyYWwgZGVsYXkgXHUyMDE0IHRyaWdnZXJzIFJ1bGVzIENvbW1pdHRlZSBkaXNwdXRlIScsXG4gICAgICAgIHllYXNEZWx0YTogMixcbiAgICAgICAgcGVya0RlbHRhOiAwLFxuICAgICAgICBjb250cm92ZXJzaWFsOiB0cnVlLFxuICAgICAgICBhcmd1bWVudFByb21wdDogJ1J1bGVzIENvbW1pdHRlZSBoYXdrcyBvYmplY3QgdG8gZmFzdC10cmFja2luZyBkZWJhdGUhIFRyYWRlIGEgbWlub3IgcmVnaW9uYWwgc3R1ZHkgcGVyayB3aXRoIENvbXByb21pc2UgUHJlc3N1cmUgdG8gc2VjdXJlIHRoZSBydWxlLicsXG4gICAgICAgIGNvbXByb21pc2VQZXJrQ29zdDogMTIsXG4gICAgICAgIGNvbXByb21pc2VCb251c1llYXM6IDIsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlbmF0ZS1mbG9vcicsXG4gICAgc2hvcnROYW1lOiAnU2VuYXRlIEZsb29yJyxcbiAgICBuYW1lOiAnU2VuYXRlIEZsb29yIEFtZW5kbWVudHMnLFxuICAgIHRvdGFsU2VhdHM6IDEwMCxcbiAgICBuZWVkZWRZZWFzOiA2MCxcbiAgICBzdGFydGluZ1llYXM6IDQ0LFxuICAgIHNlc3Npb25TZWNvbmRzOiA1MixcbiAgICBib3R0bGVuZWNrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NlbmF0ZS1ob2xkJyxcbiAgICAgICAgbGFiZWw6ICdQcm9jZWR1cmFsIEhvbGQnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0Egc2VuYXRvciBwbGFjZWQgYW4gYW5vbnltb3VzIGhvbGQgYmxvY2tpbmcgZmxvb3IgZGViYXRlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYW1lbmRtZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3Nlbi13YXRlcnNoZWQtY29tcGFjdCcsXG4gICAgICAgIHRpdGxlOiAnU3RhdGUgV2F0ZXJzaGVkIENvbXBhY3RzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdMZXRzIG5laWdoYm9yaW5nIHN0YXRlcyBjby1tYW5hZ2Ugcml2ZXIgYmFzaW4gY2xlYW51cC4nLFxuICAgICAgICB5ZWFzRGVsdGE6IDksXG4gICAgICAgIHBlcmtEZWx0YTogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VuLXVuYW5pbW91cy1jb25zZW50JyxcbiAgICAgICAgdGl0bGU6ICdVbmFuaW1vdXMgQ29uc2VudCBEZWFsJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdHdWFyYW50ZWVzIGEgZmxvb3Igc3BlZWNoIHNsb3QgdG8gbGlmdCB0aGUgUHJvY2VkdXJhbCBIb2xkLicsXG4gICAgICAgIHllYXNEZWx0YTogNSxcbiAgICAgICAgcGVya0RlbHRhOiAtNSxcbiAgICAgICAgY2xlYXJzQm90dGxlbmVja0lkOiAnc2VuYXRlLWhvbGQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZW4tbml0cmF0ZS1zdGFuZGFyZCcsXG4gICAgICAgIHRpdGxlOiAnRmVkZXJhbCBOaXRyYXRlIFN0YW5kYXJkJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdTZXRzIHVuaWZvcm0gcml2ZXIgbGltaXRzIFx1MjAxNCBzcGFya3MgYSBmaWVyY2UgZmxvb3IgYXJndW1lbnQhJyxcbiAgICAgICAgeWVhc0RlbHRhOiA3LFxuICAgICAgICBwZXJrRGVsdGE6IDUsXG4gICAgICAgIGNvbnRyb3ZlcnNpYWw6IHRydWUsXG4gICAgICAgIGFyZ3VtZW50UHJvbXB0OiAnRmFybS1zdGF0ZSBzZW5hdG9ycyBhcmUgZGVhZGxvY2tlZCBvdmVyIG5pdHJhdGUgY29tcGxpYW5jZSEgVXNlIENvbXByb21pc2UgUHJlc3N1cmUgdG8gdHJpbSBhbiB1cmJhbiBmb3VudGFpbiBwZXJrIGFuZCBzZWN1cmUgNjAtdm90ZSBjbG90dXJlLicsXG4gICAgICAgIGNvbXByb21pc2VQZXJrQ29zdDogMTUsXG4gICAgICAgIGNvbXByb21pc2VCb251c1llYXM6IDgsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbmZlcmVuY2UtY29tbWl0dGVlJyxcbiAgICBzaG9ydE5hbWU6ICdDb25mZXJlbmNlJyxcbiAgICBuYW1lOiAnQmljYW1lcmFsIENvbmZlcmVuY2UgQ29tbWl0dGVlJyxcbiAgICB0b3RhbFNlYXRzOiAxMCxcbiAgICBuZWVkZWRZZWFzOiA2LFxuICAgIHN0YXJ0aW5nWWVhczogNCxcbiAgICBzZXNzaW9uU2Vjb25kczogNTgsXG4gICAgaXNDb25mZXJlbmNlOiB0cnVlLFxuICAgIGJvdHRsZW5lY2tzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndGV4dC1kaXNjcmVwYW5jeScsXG4gICAgICAgIGxhYmVsOiAnVGV4dCBNaXNtYXRjaCBGbGFnJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdIb3VzZSBhbmQgU2VuYXRlIHBhc3NlZCBkaWZmZXJpbmcgY2xhdXNlcyBcdTIwMTQgcmVjb25jaWxlIGFsbCAzIHNlY3Rpb25zIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYW1lbmRtZW50czogW10sXG4gICAgY29uZmVyZW5jZUNsYXVzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWMtMTAxJyxcbiAgICAgICAgc2VjdGlvbjogJ1NlYy4gMTAxIEZ1bmRpbmcnLFxuICAgICAgICBob3VzZVRleHQ6ICckNC4yQiBvdmVyIDUgeXJzJyxcbiAgICAgICAgc2VuYXRlVGV4dDogJyQyLjhCIG92ZXIgNSB5cnMnLFxuICAgICAgICBjb21wcm9taXNlVGV4dDogJyQzLjVCIG92ZXIgNSB5cnMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWMtMjA0JyxcbiAgICAgICAgc2VjdGlvbjogJ1NlYy4gMjA0IE92ZXJzaWdodCcsXG4gICAgICAgIGhvdXNlVGV4dDogJ0ZlZGVyYWwgRVBBIEJvYXJkcycsXG4gICAgICAgIHNlbmF0ZVRleHQ6ICdTdGF0ZSBDb21taXNzaW9ucycsXG4gICAgICAgIGNvbXByb21pc2VUZXh0OiAnSm9pbnQgRmVkLVN0YXRlIEJvYXJkJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjLTMxMCcsXG4gICAgICAgIHNlY3Rpb246ICdTZWMuIDMxMCBEZWFkbGluZScsXG4gICAgICAgIGhvdXNlVGV4dDogJzI0LU1vbnRoIFJldHJvZml0JyxcbiAgICAgICAgc2VuYXRlVGV4dDogJzQ4LU1vbnRoIFBoYXNlLUluJyxcbiAgICAgICAgY29tcHJvbWlzZVRleHQ6ICczNi1Nb250aCBUaWVyZWQgUGxhbicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7IEVtZXJnZW5jeVRhY3RpY0lkLCBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudHMge1xuICAnc3RhdGU6Y2hhbmdlZCc6IChzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpID0+IHZvaWQ7XG4gICd0b2FzdCc6IChwYXlsb2FkOiB7IHRleHQ6IHN0cmluZzsgdG9uZT86ICdpbmZvJyB8ICdnb29kJyB8ICd3YXJuJyB9KSA9PiB2b2lkO1xuICAnZng6YW1lbmRtZW50JzogKHBheWxvYWQ6IHsgeWVhc0RlbHRhOiBudW1iZXI7IGNsZWFyZWRUYXBlOiBib29sZWFuIH0pID0+IHZvaWQ7XG4gICdmeDphcmd1bWVudCc6ICgpID0+IHZvaWQ7XG4gICdmeDpjb21wcm9taXNlJzogKHBheWxvYWQ6IHsgYm9udXNZZWFzOiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgJ2Z4OmNoYW1iZXItY2xlYXJlZCc6IChwYXlsb2FkOiB7IGZyb21TdGFnZTogbnVtYmVyOyB0b1N0YWdlOiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgJ2Z4OnRhY3RpYyc6IChwYXlsb2FkOiB7IHRhY3RpYzogRW1lcmdlbmN5VGFjdGljSWQgfSkgPT4gdm9pZDtcbiAgJ2Z4OnZpY3RvcnknOiAoKSA9PiB2b2lkO1xuICAnZng6c3RhbGwnOiAocGF5bG9hZDogeyByZWFzb246IHN0cmluZyB9KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4oKTtcbiIsICJpbXBvcnQgeyBDSEFNQkVSUyB9IGZyb20gJy4uL2RhdGEvbGVnaXNsYXRpb24nO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBwbGF5U2Z4IH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUge1xuICBBY3RpdmVBcmd1bWVudCxcbiAgQW1lbmRtZW50Q2FyZCxcbiAgQm90dGxlbmVjayxcbiAgQ29uZmVyZW5jZUNsYXVzZSxcbiAgRW1lcmdlbmN5VGFjdGljSWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTY3JlZW5TdGF0ZSxcbiAgVGFjdGljVXNhZ2UsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEdhbWVFbmdpbmUge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHN0YWdlSW5kZXggPSAwO1xuICBwcml2YXRlIHllYXMgPSAwO1xuICBwcml2YXRlIG5lZWRlZFllYXMgPSAxMjtcbiAgcHJpdmF0ZSB0b3RhbFNlYXRzID0gMjE7XG4gIHByaXZhdGUgdGltZVJlbWFpbmluZyA9IDQ4O1xuICBwcml2YXRlIG1heFRpbWUgPSA0ODtcbiAgcHJpdmF0ZSBjbG9ja0Zyb3plblNlY29uZHMgPSAwO1xuICBwcml2YXRlIHBlcmtzID0gMTAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBib3R0bGVuZWNrczogQm90dGxlbmVja1tdID0gW107XG4gIHByaXZhdGUgYW1lbmRtZW50czogQW1lbmRtZW50Q2FyZFtdID0gW107XG4gIHByaXZhdGUgY29uZmVyZW5jZUNsYXVzZXM6IENvbmZlcmVuY2VDbGF1c2VbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUFyZ3VtZW50OiBBY3RpdmVBcmd1bWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRhY3RpY3NVc2VkOiBUYWN0aWNVc2FnZSA9IHsgc3BlZWNoOiBmYWxzZSwgc3RvcmU6IGZhbHNlLCByaWRlcjogZmFsc2UgfTtcbiAgcHJpdmF0ZSBjb21wcm9taXNlc01hZGUgPSAwO1xuICBwcml2YXRlIGFtZW5kbWVudHNQYXNzZWQgPSAwO1xuICBwcml2YXRlIHN0YWxsUmVhc29uID0gJyc7XG4gIHByaXZhdGUgY2l2aWNzTGVzc29uID0gJyc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5sb2FkU3RhZ2UoMCwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzdGFnZU5hbWUgPVxuICAgICAgdGhpcy5zdGFnZUluZGV4ID49IENIQU1CRVJTLmxlbmd0aFxuICAgICAgICA/IFwiVGhlIFByZXNpZGVudCdzIERlc2tcIlxuICAgICAgICA6IENIQU1CRVJTW3RoaXMuc3RhZ2VJbmRleF0ubmFtZTtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc3RhZ2VJbmRleDogdGhpcy5zdGFnZUluZGV4LFxuICAgICAgc3RhZ2VOYW1lLFxuICAgICAgeWVhczogdGhpcy55ZWFzLFxuICAgICAgbmVlZGVkWWVhczogdGhpcy5uZWVkZWRZZWFzLFxuICAgICAgdG90YWxTZWF0czogdGhpcy50b3RhbFNlYXRzLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nKSxcbiAgICAgIG1heFRpbWU6IHRoaXMubWF4VGltZSxcbiAgICAgIGNsb2NrRnJvemVuU2Vjb25kczogTWF0aC5tYXgoMCwgdGhpcy5jbG9ja0Zyb3plblNlY29uZHMpLFxuICAgICAgcGVya3M6IHRoaXMucGVya3MsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLnNjcmVlbiA9PT0gJ3N0YWxsJyA/IDAgOiAxLFxuICAgICAgYm90dGxlbmVja3M6IHRoaXMuYm90dGxlbmVja3MubWFwKChiKSA9PiAoeyAuLi5iIH0pKSxcbiAgICAgIGFtZW5kbWVudHM6IHRoaXMuYW1lbmRtZW50cy5tYXAoKGEpID0+ICh7IC4uLmEgfSkpLFxuICAgICAgY29uZmVyZW5jZUNsYXVzZXM6IHRoaXMuY29uZmVyZW5jZUNsYXVzZXMubWFwKChjKSA9PiAoeyAuLi5jIH0pKSxcbiAgICAgIGFjdGl2ZUFyZ3VtZW50OiB0aGlzLmFjdGl2ZUFyZ3VtZW50ID8geyAuLi50aGlzLmFjdGl2ZUFyZ3VtZW50IH0gOiBudWxsLFxuICAgICAgdGFjdGljc1VzZWQ6IHsgLi4udGhpcy50YWN0aWNzVXNlZCB9LFxuICAgICAgY29tcHJvbWlzZXNNYWRlOiB0aGlzLmNvbXByb21pc2VzTWFkZSxcbiAgICAgIGFtZW5kbWVudHNQYXNzZWQ6IHRoaXMuYW1lbmRtZW50c1Bhc3NlZCxcbiAgICAgIHN0YWxsUmVhc29uOiB0aGlzLnN0YWxsUmVhc29uLFxuICAgICAgY2l2aWNzTGVzc29uOiB0aGlzLmNpdmljc0xlc3NvbixcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjaGFtYmVySW5kZXg6IHRoaXMuc3RhZ2VJbmRleCxcbiAgICAgICAgYmlsbEludGVncml0eTogdGhpcy5wZXJrcyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBlcmtzID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY29tcHJvbWlzZXNNYWRlID0gMDtcbiAgICB0aGlzLmFtZW5kbWVudHNQYXNzZWQgPSAwO1xuICAgIHRoaXMudGFjdGljc1VzZWQgPSB7IHNwZWVjaDogZmFsc2UsIHN0b3JlOiBmYWxzZSwgcmlkZXI6IGZhbHNlIH07XG4gICAgdGhpcy5zdGFsbFJlYXNvbiA9ICcnO1xuICAgIHRoaXMuY2l2aWNzTGVzc29uID0gJyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxvYWRTdGFnZSgwLCB0cnVlKTtcbiAgICBwbGF5U2Z4KCdwYXJjaG1lbnQnKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3QnLCB7XG4gICAgICB0ZXh0OiAnSC5SLiA0NTIgaW50cm9kdWNlZCEgTmVnb3RpYXRlIGFtZW5kbWVudHMgJiBjbGVhciByZWQtdGFwZSBib3R0bGVuZWNrcy4nLFxuICAgICAgdG9uZTogJ2luZm8nLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlc3RhcnQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydCgpO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFN0YWdlKGluZGV4OiBudW1iZXIsIHJlc2V0U2NvcmVCb251czogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGNmZyA9IENIQU1CRVJTW2luZGV4XTtcbiAgICB0aGlzLnllYXMgPSBjZmcuc3RhcnRpbmdZZWFzO1xuICAgIHRoaXMubmVlZGVkWWVhcyA9IGNmZy5uZWVkZWRZZWFzO1xuICAgIHRoaXMudG90YWxTZWF0cyA9IGNmZy50b3RhbFNlYXRzO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IGNmZy5zZXNzaW9uU2Vjb25kcztcbiAgICB0aGlzLm1heFRpbWUgPSBjZmcuc2Vzc2lvblNlY29uZHM7XG4gICAgdGhpcy5jbG9ja0Zyb3plblNlY29uZHMgPSAwO1xuICAgIHRoaXMuYWN0aXZlQXJndW1lbnQgPSBudWxsO1xuICAgIHRoaXMuYm90dGxlbmVja3MgPSBjZmcuYm90dGxlbmVja3MubWFwKChiKSA9PiAoeyAuLi5iLCBjbGVhcmVkOiBmYWxzZSB9KSk7XG4gICAgdGhpcy5hbWVuZG1lbnRzID0gY2ZnLmFtZW5kbWVudHMubWFwKChhKSA9PiAoeyAuLi5hLCB1c2VkOiBmYWxzZSB9KSk7XG4gICAgdGhpcy5jb25mZXJlbmNlQ2xhdXNlcyA9IChjZmcuY29uZmVyZW5jZUNsYXVzZXMgPz8gW10pLm1hcCgoYykgPT4gKHtcbiAgICAgIC4uLmMsXG4gICAgICBjaG9pY2U6ICdtaXNtYXRjaGVkJyxcbiAgICB9KSk7XG4gICAgaWYgKHJlc2V0U2NvcmVCb251cykge1xuICAgICAgLy8gRnJlc2ggc3RhZ2Ugc3RhdGVcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdGljayhkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKGR0U2Vjb25kcyA8PSAwKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5jbG9ja0Zyb3plblNlY29uZHMgPiAwKSB7XG4gICAgICB0aGlzLmNsb2NrRnJvemVuU2Vjb25kcyA9IE1hdGgubWF4KDAsIHRoaXMuY2xvY2tGcm96ZW5TZWNvbmRzIC0gZHRTZWNvbmRzKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50aW1lUmVtYWluaW5nIC09IGR0U2Vjb25kcztcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IDA7XG4gICAgICBjb25zdCBhbnlUYWN0aWNMZWZ0ID1cbiAgICAgICAgIXRoaXMudGFjdGljc1VzZWQuc3BlZWNoIHx8ICF0aGlzLnRhY3RpY3NVc2VkLnN0b3JlIHx8ICF0aGlzLnRhY3RpY3NVc2VkLnJpZGVyO1xuICAgICAgaWYgKGFueVRhY3RpY0xlZnQpIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZW1lcmdlbmN5JztcbiAgICAgICAgcGxheVNmeCgncmVkX3RhcGUnKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgICB0ZXh0OiAnU2Vzc2lvbiBjbG9jayBleHBpcmVkISBEZXBsb3kgYW4gRW1lcmdlbmN5IFRhY3RpYyB0byBrZWVwIEguUi4gNDUyIGFsaXZlLicsXG4gICAgICAgICAgdG9uZTogJ3dhcm4nLFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclN0YWxsKFxuICAgICAgICAgICdTZXNzaW9uIEFkam91cm5lZCBcdTIwMTQgT3V0IG9mIFRpbWUnLFxuICAgICAgICAgICdJbiBDb25ncmVzcywgYmlsbHMgdGhhdCBmYWlsIHRvIGNsZWFyIGNvbW1pdHRlZSBvciBmbG9vciB2b3RlcyBiZWZvcmUgYSBzZXNzaW9uIGFkam91cm5zIFwiZGllIGluIGNvbW1pdHRlZVwiIHVubGVzcyByZXNjdWVkIGJ5IGZsb29yIG1hbmV1dmVycyBvciBjYXJyaWVkIG92ZXIuJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5QW1lbmRtZW50KGFtZW5kbWVudElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmFjdGl2ZUFyZ3VtZW50KSB7XG4gICAgICBwbGF5U2Z4KCdyZWRfdGFwZScpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogJ0NvbW1pdHRlZSBtZW1iZXJzIGFyZSBhcmd1aW5nISBVc2UgQ29tcHJvbWlzZSBQcmVzc3VyZSBmaXJzdC4nLFxuICAgICAgICB0b25lOiAnd2FybicsXG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjYXJkID0gdGhpcy5hbWVuZG1lbnRzLmZpbmQoKGEpID0+IGEuaWQgPT09IGFtZW5kbWVudElkKTtcbiAgICBpZiAoIWNhcmQgfHwgY2FyZC51c2VkKSByZXR1cm47XG5cbiAgICBjYXJkLnVzZWQgPSB0cnVlO1xuICAgIHRoaXMuYW1lbmRtZW50c1Bhc3NlZCArPSAxO1xuICAgIHRoaXMueWVhcyA9IE1hdGgubWluKHRoaXMudG90YWxTZWF0cywgdGhpcy55ZWFzICsgY2FyZC55ZWFzRGVsdGEpO1xuICAgIHRoaXMucGVya3MgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTAwLCB0aGlzLnBlcmtzICsgY2FyZC5wZXJrRGVsdGEpKTtcbiAgICB0aGlzLnNjb3JlICs9IDEyMDtcblxuICAgIGxldCBjbGVhcmVkVGFwZSA9IGZhbHNlO1xuICAgIGlmIChjYXJkLmNsZWFyc0JvdHRsZW5lY2tJZCkge1xuICAgICAgY29uc3QgYm4gPSB0aGlzLmJvdHRsZW5lY2tzLmZpbmQoKGIpID0+IGIuaWQgPT09IGNhcmQuY2xlYXJzQm90dGxlbmVja0lkKTtcbiAgICAgIGlmIChibiAmJiAhYm4uY2xlYXJlZCkge1xuICAgICAgICBibi5jbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgY2xlYXJlZFRhcGUgPSB0cnVlO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2FyZC5jb250cm92ZXJzaWFsKSB7XG4gICAgICB0aGlzLmFjdGl2ZUFyZ3VtZW50ID0ge1xuICAgICAgICBhbWVuZG1lbnRUaXRsZTogY2FyZC50aXRsZSxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgIGNhcmQuYXJndW1lbnRQcm9tcHQgPz9cbiAgICAgICAgICAnQ29tbWl0dGVlIG1lbWJlcnMgYXJlIGFyZ3Vpbmcgb3ZlciB0aGlzIGNsYXVzZSEgQXBwbHkgQ29tcHJvbWlzZSBQcmVzc3VyZSB0byB3aW4gc3R1YmJvcm4gdm90ZXMuJyxcbiAgICAgICAgcGVya0Nvc3Q6IGNhcmQuY29tcHJvbWlzZVBlcmtDb3N0ID8/IDEwLFxuICAgICAgICBib251c1llYXM6IGNhcmQuY29tcHJvbWlzZUJvbnVzWWVhcyA/PyAzLFxuICAgICAgfTtcbiAgICAgIHBsYXlTZngoJ3JlZF90YXBlJyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ2Z4OmFyZ3VtZW50Jyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiBgQ29udHJvdmVyc2lhbCBhbWVuZG1lbnQhIExhd21ha2VycyBhcmUgYXJndWluZyBvdmVyIFwiJHtjYXJkLnRpdGxlfVwiLmAsXG4gICAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBwbGF5U2Z4KGNsZWFyZWRUYXBlID8gJ2dhdmVsJyA6ICd2b3RlX2NoaW1lJyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ2Z4OmFtZW5kbWVudCcsIHsgeWVhc0RlbHRhOiBjYXJkLnllYXNEZWx0YSwgY2xlYXJlZFRhcGUgfSk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiBjbGVhcmVkVGFwZVxuICAgICAgICAgID8gYCR7Y2FyZC50aXRsZX0gYWRvcHRlZCEgKyR7Y2FyZC55ZWFzRGVsdGF9IFllYXMgJiBSZWQtVGFwZSBib3R0bGVuZWNrIGNsZWFyZWQuYFxuICAgICAgICAgIDogYCR7Y2FyZC50aXRsZX0gYWRvcHRlZCEgKyR7Y2FyZC55ZWFzRGVsdGF9IFllYXMuYCxcbiAgICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseUNvbXByb21pc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuYWN0aXZlQXJndW1lbnQpIHJldHVybjtcblxuICAgIGNvbnN0IGFyZyA9IHRoaXMuYWN0aXZlQXJndW1lbnQ7XG4gICAgdGhpcy5wZXJrcyA9IE1hdGgubWF4KDEwLCB0aGlzLnBlcmtzIC0gYXJnLnBlcmtDb3N0KTtcbiAgICB0aGlzLnllYXMgPSBNYXRoLm1pbih0aGlzLnRvdGFsU2VhdHMsIHRoaXMueWVhcyArIGFyZy5ib251c1llYXMpO1xuICAgIHRoaXMuY29tcHJvbWlzZXNNYWRlICs9IDE7XG4gICAgdGhpcy5zY29yZSArPSAxODA7XG4gICAgdGhpcy5hY3RpdmVBcmd1bWVudCA9IG51bGw7XG5cbiAgICBwbGF5U2Z4KCdjb21wcm9taXNlJyk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdmeDpjb21wcm9taXNlJywgeyBib251c1llYXM6IGFyZy5ib251c1llYXMgfSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgIHRleHQ6IGBDb21wcm9taXNlIFByZXNzdXJlIHdvcmtlZCEgVHJhZGVkICR7YXJnLnBlcmtDb3N0fSUgcGVya3MgZm9yICske2FyZy5ib251c1llYXN9IHN0dWJib3JuIFllYXMuYCxcbiAgICAgIHRvbmU6ICdnb29kJyxcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVjb25jaWxlQ2xhdXNlKGNsYXVzZUlkOiBzdHJpbmcsIGNob2ljZTogJ2hvdXNlJyB8ICdzZW5hdGUnIHwgJ2NvbXByb21pc2UnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5hY3RpdmVBcmd1bWVudCkge1xuICAgICAgcGxheVNmeCgncmVkX3RhcGUnKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRleHQ6ICdSZXNvbHZlIHRoZSBjb21taXR0ZWUgYXJndW1lbnQgd2l0aCBDb21wcm9taXNlIFByZXNzdXJlIGZpcnN0IScsXG4gICAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGNsYXVzZSA9IHRoaXMuY29uZmVyZW5jZUNsYXVzZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2xhdXNlSWQpO1xuICAgIGlmICghY2xhdXNlKSByZXR1cm47XG5cbiAgICBjb25zdCB3YXNNaXNtYXRjaGVkID0gY2xhdXNlLmNob2ljZSA9PT0gJ21pc21hdGNoZWQnO1xuICAgIGNsYXVzZS5jaG9pY2UgPSBjaG9pY2U7XG5cbiAgICBpZiAod2FzTWlzbWF0Y2hlZCkge1xuICAgICAgaWYgKGNob2ljZSA9PT0gJ2NvbXByb21pc2UnKSB7XG4gICAgICAgIHRoaXMueWVhcyA9IE1hdGgubWluKHRoaXMudG90YWxTZWF0cywgdGhpcy55ZWFzICsgMik7XG4gICAgICAgIHRoaXMucGVya3MgPSBNYXRoLm1heCgxMCwgdGhpcy5wZXJrcyAtIDUpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDIwMDtcbiAgICAgICAgcGxheVNmeCgnY29tcHJvbWlzZScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy55ZWFzID0gTWF0aC5taW4odGhpcy50b3RhbFNlYXRzLCB0aGlzLnllYXMgKyAxKTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxMjA7XG4gICAgICAgIHBsYXlTZngoJ3ZvdGVfY2hpbWUnKTtcbiAgICAgICAgLy8gUGlja2luZyBvbmUgY2hhbWJlcidzIHZlcnNpb24gd2l0aG91dCBjb21wcm9taXNlIHNwYXJrcyBhIGJpY2FtZXJhbCBkaXNwdXRlXG4gICAgICAgIGlmICghdGhpcy5hY3RpdmVBcmd1bWVudCAmJiB0aGlzLnllYXMgPCB0aGlzLm5lZWRlZFllYXMpIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZUFyZ3VtZW50ID0ge1xuICAgICAgICAgICAgYW1lbmRtZW50VGl0bGU6IGNsYXVzZS5zZWN0aW9uLFxuICAgICAgICAgICAgcHJvbXB0OiBgVGhlIG9wcG9zaW5nIGNoYW1iZXIncyBjb25mZXJlZXMgb2JqZWN0IHRvIGFkb3B0aW5nIG9ubHkgdGhlICR7Y2hvaWNlID09PSAnaG91c2UnID8gJ0hvdXNlJyA6ICdTZW5hdGUnfSB0ZXh0ISBVc2UgQ29tcHJvbWlzZSBQcmVzc3VyZSB0byB0cmFkZSBhIG1pbm9yIHBlcmsgYW5kIGxvY2sgaW4gdGhlaXIgdm90ZXMuYCxcbiAgICAgICAgICAgIHBlcmtDb3N0OiAxMCxcbiAgICAgICAgICAgIGJvbnVzWWVhczogMixcbiAgICAgICAgICB9O1xuICAgICAgICAgIGdhbWVFdmVudHMuZW1pdCgnZng6YXJndW1lbnQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGFsbCAzIGNsYXVzZXMgYXJlIG5vdyByZWNvbmNpbGVkIC0+IGNsZWFyIFRleHQgTWlzbWF0Y2ggRmxhZyFcbiAgICBjb25zdCBhbGxNYXRjaGVkID0gdGhpcy5jb25mZXJlbmNlQ2xhdXNlcy5ldmVyeSgoYykgPT4gYy5jaG9pY2UgIT09ICdtaXNtYXRjaGVkJyk7XG4gICAgaWYgKGFsbE1hdGNoZWQpIHtcbiAgICAgIGNvbnN0IGJuID0gdGhpcy5ib3R0bGVuZWNrcy5maW5kKChiKSA9PiBiLmlkID09PSAndGV4dC1kaXNjcmVwYW5jeScpO1xuICAgICAgaWYgKGJuICYmICFibi5jbGVhcmVkKSB7XG4gICAgICAgIGJuLmNsZWFyZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDI1MDtcbiAgICAgICAgcGxheVNmeCgnZ2F2ZWwnKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdmeDphbWVuZG1lbnQnLCB7IHllYXNEZWx0YTogMCwgY2xlYXJlZFRhcGU6IHRydWUgfSk7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgICAgdGV4dDogJ0lkZW50aWNhbCBiaWNhbWVyYWwgdGV4dCBhY2hpZXZlZCEgVGV4dCBNaXNtYXRjaCBGbGFnIGNsZWFyZWQuJyxcbiAgICAgICAgICB0b25lOiAnZ29vZCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiBgJHtjbGF1c2Uuc2VjdGlvbn0gdW5pZmllZCAoJHtjaG9pY2UgPT09ICdjb21wcm9taXNlJyA/ICdCaWNhbWVyYWwgQ29tcHJvbWlzZScgOiBjaG9pY2UudG9VcHBlckNhc2UoKSArICcgdGV4dCd9KS5gLFxuICAgICAgICB0b25lOiAnaW5mbycsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGF0dGVtcHRBZHZhbmNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBjZmcgPSBDSEFNQkVSU1t0aGlzLnN0YWdlSW5kZXhdO1xuICAgIGNvbnN0IGFjdGl2ZUJvdHRsZW5lY2tzID0gdGhpcy5ib3R0bGVuZWNrcy5maWx0ZXIoKGIpID0+ICFiLmNsZWFyZWQpO1xuXG4gICAgLy8gMS4gQ2hlY2sgQmljYW1lcmFsIENvbmZlcmVuY2UgaWRlbnRpY2FsIHRleHQgcnVsZSBmaXJzdCFcbiAgICBpZiAoY2ZnLmlzQ29uZmVyZW5jZSkge1xuICAgICAgY29uc3QgbWlzbWF0Y2hlZCA9IHRoaXMuY29uZmVyZW5jZUNsYXVzZXMuZmlsdGVyKChjKSA9PiBjLmNob2ljZSA9PT0gJ21pc21hdGNoZWQnKTtcbiAgICAgIGlmIChtaXNtYXRjaGVkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU3RhbGwoXG4gICAgICAgICAgJ1NUQUxMRUQ6IE1pc21hdGNoZWQgSG91c2UgJiBTZW5hdGUgVGV4dHMgU2VudCB0byBXaGl0ZSBIb3VzZScsXG4gICAgICAgICAgJ1VuZGVyIHRoZSBVLlMuIENvbnN0aXR1dGlvbiAoQXJ0aWNsZSBJLCBTZWN0aW9uIDcgXHUyMDE0IFByZXNlbnRtZW50IENsYXVzZSksIEJPVEggdGhlIEhvdXNlIGFuZCBTZW5hdGUgbXVzdCBwYXNzIHRoZSBleGFjdCBzYW1lIGlkZW50aWNhbCB0ZXh0IGJlZm9yZSBhIGJpbGwgY2FuIGJlIHNlbnQgdG8gdGhlIFByZXNpZGVudC4nXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBJZ25vcmluZyBjb21taXR0ZWUgYm90dGxlbmVja3Mgc3RhbGxzIHRoZSBiaWxsIGF1dG9tYXRpY2FsbHkhXG4gICAgaWYgKGFjdGl2ZUJvdHRsZW5lY2tzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5hbWVzID0gYWN0aXZlQm90dGxlbmVja3MubWFwKChiKSA9PiBiLmxhYmVsKS5qb2luKCcsICcpO1xuICAgICAgdGhpcy50cmlnZ2VyU3RhbGwoXG4gICAgICAgIGBTVEFMTEVEOiBJZ25vcmVkIENvbW1pdHRlZSBCb3R0bGVuZWNrICgke25hbWVzfSlgLFxuICAgICAgICAnSWdub3JpbmcgcHJvY2VkdXJhbCBib3R0bGVuZWNrcyBcdTIwMTQgc3VjaCBhcyBKdXJpc2RpY3Rpb24gSG9sZHMsIFJ1bGVzIENhbGVuZGFyIExvZ2phbXMsIG9yIFNlbmF0ZSBIb2xkcyBcdTIwMTQgY2F1c2VzIGEgYmlsbCB0byBzdGFsbCBhdXRvbWF0aWNhbGx5IGJlZm9yZSByZWFjaGluZyBhIHZhbGlkIGZsb29yIHZvdGUuJ1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAzLiBBY3RpdmUgdW5yZXNvbHZlZCBhcmd1bWVudCBibG9ja3MgYWR2YW5jaW5nXG4gICAgaWYgKHRoaXMuYWN0aXZlQXJndW1lbnQpIHtcbiAgICAgIHBsYXlTZngoJ3JlZF90YXBlJyk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiAnTWVtYmVycyBhcmUgc3RpbGwgYXJndWluZyEgVXNlIENvbXByb21pc2UgUHJlc3N1cmUgYmVmb3JlIGNhbGxpbmcgdGhlIHZvdGUuJyxcbiAgICAgICAgdG9uZTogJ3dhcm4nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gNC4gTmVlZCBtYWpvcml0eSAvIGNsb3R1cmUgdGhyZXNob2xkXG4gICAgaWYgKHRoaXMueWVhcyA8IHRoaXMubmVlZGVkWWVhcykge1xuICAgICAgcGxheVNmeCgncmVkX3RhcGUnKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRleHQ6IGBOb3QgZW5vdWdoIHZvdGVzIHlldCAoJHt0aGlzLnllYXN9LyR7dGhpcy5uZWVkZWRZZWFzfSBZZWFzKS4gTmVnb3RpYXRlIG1vcmUgYW1lbmRtZW50cyFgLFxuICAgICAgICB0b25lOiAnd2FybicsXG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGFtYmVyIGNsZWFyZWQhXG4gICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiA4KTtcbiAgICB0aGlzLnNjb3JlICs9IDMwMCArIHRpbWVCb251cztcbiAgICBwbGF5U2Z4KCdnYXZlbCcpO1xuXG4gICAgY29uc3QgZnJvbVN0YWdlID0gdGhpcy5zdGFnZUluZGV4O1xuICAgIGNvbnN0IG5leHRTdGFnZSA9IHRoaXMuc3RhZ2VJbmRleCArIDE7XG5cbiAgICBpZiAobmV4dFN0YWdlID49IENIQU1CRVJTLmxlbmd0aCkge1xuICAgICAgLy8gUmVhY2hlZCBUaGUgUHJlc2lkZW50J3MgRGVzayAtPiBWaWN0b3J5IVxuICAgICAgdGhpcy5zdGFnZUluZGV4ID0gbmV4dFN0YWdlO1xuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICB0aGlzLnNjb3JlICs9IHRoaXMucGVya3MgKiA1O1xuICAgICAgdGhpcy5jaXZpY3NMZXNzb24gPVxuICAgICAgICAnQnkgY2xlYXJpbmcgSG91c2UgU3ViY29tbWl0dGVlIG1hcmt1cCwgUnVsZXMgQ29tbWl0dGVlIHNjaGVkdWxpbmcsIFNlbmF0ZSBmbG9vciBhbWVuZG1lbnRzLCBhbmQgcmVjb25jaWxpbmcgb25lIGlkZW50aWNhbCB0ZXh0IGluIENvbmZlcmVuY2UgQ29tbWl0dGVlLCBILlIuIDQ1MiBmdWxmaWxsZWQgdGhlIENvbnN0aXR1dGlvbmFsIGxlZ2lzbGF0aXZlIHByb2Nlc3MgYW5kIHdhcyBzaWduZWQgaW50byBsYXchJztcbiAgICAgIHBsYXlTZngoJ3ZpY3RvcnknKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnZng6Y2hhbWJlci1jbGVhcmVkJywgeyBmcm9tU3RhZ2UsIHRvU3RhZ2U6IG5leHRTdGFnZSB9KTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnZng6dmljdG9yeScpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmxvYWRTdGFnZShuZXh0U3RhZ2UsIGZhbHNlKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ2Z4OmNoYW1iZXItY2xlYXJlZCcsIHsgZnJvbVN0YWdlLCB0b1N0YWdlOiBuZXh0U3RhZ2UgfSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgIHRleHQ6IGBWb3RlIFBhc3NlZCEgQWR2YW5jaW5nIHRvICR7Q0hBTUJFUlNbbmV4dFN0YWdlXS5uYW1lfS5gLFxuICAgICAgdG9uZTogJ2dvb2QnLFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgZGVwbG95VGFjdGljKHRhY3RpYzogRW1lcmdlbmN5VGFjdGljSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyAmJiB0aGlzLnNjcmVlbiAhPT0gJ2VtZXJnZW5jeScpIHJldHVybjtcbiAgICBpZiAodGhpcy50YWN0aWNzVXNlZFt0YWN0aWNdKSB7XG4gICAgICBwbGF5U2Z4KCdyZWRfdGFwZScpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogJ1RoYXQgZW1lcmdlbmN5IHRhY3RpYyBoYXMgYWxyZWFkeSBiZWVuIHVzZWQgdGhpcyBzZXNzaW9uLicsXG4gICAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGFjdGljc1VzZWRbdGFjdGljXSA9IHRydWU7XG4gICAgY29uc3Qgd2FzRW1lcmdlbmN5ID0gdGhpcy5zY3JlZW4gPT09ICdlbWVyZ2VuY3knO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgaWYgKHRhY3RpYyA9PT0gJ3NwZWVjaCcpIHtcbiAgICAgIC8vIE1hcmF0aG9uIEZsb29yIFNwZWVjaDogaGFsdHMgdGhlIGNsb2NrIGZvciAxOHMgKGFuZCBhZGRzIDhzIHNhZmV0eSBidWZmZXIgaWYgZXhwaXJlZClcbiAgICAgIHRoaXMuY2xvY2tGcm96ZW5TZWNvbmRzID0gMTg7XG4gICAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDwgMTApIHRoaXMudGltZVJlbWFpbmluZyA9IDEwO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogJ01hcmF0aG9uIEZsb29yIFNwZWVjaCBkZXBsb3llZCEgU2Vzc2lvbiBjbG9jayBoYWx0ZWQgZm9yIDE4IHNlY29uZHMuJyxcbiAgICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0YWN0aWMgPT09ICdzdG9yZScpIHtcbiAgICAgIC8vIFN0b3JlIGZvciBOZXh0IFNlc3Npb246IHJlc2V0cyBzZXNzaW9uIHRpbWVyIHRvIGZ1bGwgd2hpbGUga2VlcGluZyB2b3RlcyAmIGNsZWFyZWQgdGFwZVxuICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gdGhpcy5tYXhUaW1lO1xuICAgICAgdGhpcy5jbG9ja0Zyb3plblNlY29uZHMgPSAwO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSA4MCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiAnQmlsbCBzdG9yZWQgZm9yIE5leHQgU2Vzc2lvbiEgVGltZXIgcmVzZXQgd2l0aCBhbGwgcHJvZ3Jlc3MgcHJlc2VydmVkLicsXG4gICAgICAgIHRvbmU6ICdnb29kJyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGFjdGljID09PSAncmlkZXInKSB7XG4gICAgICAvLyBTbmVhayBpbnRvIFVucmVsYXRlZCBTcGVuZGluZyBQYWNrYWdlOiBieXBhc3NlcyBhY3RpdmUgYm90dGxlbmVja3MgJiBhZGRzIG1vbWVudHVtIHZvdGVzXG4gICAgICBsZXQgY2xlYXJlZENvdW50ID0gMDtcbiAgICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJvdHRsZW5lY2tzKSB7XG4gICAgICAgIGlmICghYi5jbGVhcmVkKSB7XG4gICAgICAgICAgYi5jbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgICBjbGVhcmVkQ291bnQgKz0gMTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgLy8gSWYgaW4gQ29uZmVyZW5jZSBDb21taXR0ZWUsIGFsc28gcmVjb25jaWxlIG9uZSBtaXNtYXRjaGVkIGNsYXVzZSBhdXRvbWF0aWNhbGx5IGFzIGEgcmlkZXJcbiAgICAgIGlmIChDSEFNQkVSU1t0aGlzLnN0YWdlSW5kZXhdPy5pc0NvbmZlcmVuY2UpIHtcbiAgICAgICAgY29uc3QgbWlzbWF0Y2ggPSB0aGlzLmNvbmZlcmVuY2VDbGF1c2VzLmZpbmQoKGMpID0+IGMuY2hvaWNlID09PSAnbWlzbWF0Y2hlZCcpO1xuICAgICAgICBpZiAobWlzbWF0Y2gpIG1pc21hdGNoLmNob2ljZSA9ICdjb21wcm9taXNlJztcbiAgICAgIH1cbiAgICAgIGNvbnN0IGJvb3N0ID0gTWF0aC5tYXgoMiwgTWF0aC5jZWlsKCh0aGlzLm5lZWRlZFllYXMgLSB0aGlzLnllYXMpICogMC42KSk7XG4gICAgICB0aGlzLnllYXMgPSBNYXRoLm1pbih0aGlzLnRvdGFsU2VhdHMsIHRoaXMueWVhcyArIGJvb3N0KTtcbiAgICAgIHRoaXMucGVya3MgPSBNYXRoLm1heCgxMCwgdGhpcy5wZXJrcyAtIDEwKTtcbiAgICAgIGlmICh3YXNFbWVyZ2VuY3kgfHwgdGhpcy50aW1lUmVtYWluaW5nIDwgMTUpIHtcbiAgICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgodGhpcy50aW1lUmVtYWluaW5nLCAxOCk7XG4gICAgICB9XG4gICAgICB0aGlzLmFjdGl2ZUFyZ3VtZW50ID0gbnVsbDtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRleHQ6IGBTbnVjayBpbnRvIFNwZW5kaW5nIFBhY2thZ2UhIEJ5cGFzc2VkICR7Y2xlYXJlZENvdW50fSBib3R0bGVuZWNrKHMpICYgZ2FpbmVkICske2Jvb3N0fSBZZWFzLmAsXG4gICAgICAgIHRvbmU6ICdnb29kJyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHBsYXlTZngoJ3RhY3RpYycpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnZng6dGFjdGljJywgeyB0YWN0aWMgfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclN0YWxsKHJlYXNvbjogc3RyaW5nLCBsZXNzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3N0YWxsJztcbiAgICB0aGlzLnN0YWxsUmVhc29uID0gcmVhc29uO1xuICAgIHRoaXMuY2l2aWNzTGVzc29uID0gbGVzc29uO1xuICAgIHBsYXlTZngoJ3N0YWxsJyk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdmeDpzdGFsbCcsIHsgcmVhc29uIH0pO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQ2hhbWJlck5vZGUge1xuICBsYWJlbDogc3RyaW5nO1xuICByeDogbnVtYmVyOyAvLyBub3JtYWxpemVkIFggb24gYmFja2dyb3VuZCAoMC4uMSlcbiAgcnk6IG51bWJlcjsgLy8gbm9ybWFsaXplZCBZIG9uIGJhY2tncm91bmQgKDAuLjEpXG59XG5cbi8vIDUgQ2FwaXRvbCBDdXRhd2F5IFN0YXRpb25zIGFsaWduZWQgdG8gdGhlIGFyY2hpdGVjdHVyYWwgcm9vbXMgb2YgY2FwaXRvbF9jdXRhd2F5LnBuZ1xuY29uc3QgQ0hBTUJFUl9OT0RFUzogQ2hhbWJlck5vZGVbXSA9IFtcbiAgeyBsYWJlbDogJzEuIEhvdXNlIFN1YmNvbW0uJywgcng6IDAuMTksIHJ5OiAwLjU5IH0sXG4gIHsgbGFiZWw6ICcyLiBSdWxlcyBDb21tLicsIHJ4OiAwLjIxLCByeTogMC4zNSB9LFxuICB7IGxhYmVsOiAnMy4gU2VuYXRlIEZsb29yJywgcng6IDAuNzksIHJ5OiAwLjM1IH0sXG4gIHsgbGFiZWw6ICc0LiBDb25mZXJlbmNlJywgcng6IDAuODEsIHJ5OiAwLjU5IH0sXG4gIHsgbGFiZWw6IFwiUHJlc2lkZW50J3MgRGVza1wiLCByeDogMC41MCwgcnk6IDAuNDcgfSxcbl07XG5cbmV4cG9ydCBjbGFzcyBDYXBpdG9sU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBpcGVsaW5lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdsb3dHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBiaWxsU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YWZmU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1lbWJlckxlZnQhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIG1lbWJlclJpZ2h0ITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBnYXZlbFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIHJlZFRhcGVJY29uczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGF0aW9uQmFkZ2VzOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya2xlczogeyBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7IHZ4OiBudW1iZXI7IHZ5OiBudW1iZXI7IGxpZmU6IG51bWJlciB9W10gPSBbXTtcblxuICBwcml2YXRlIGN1cnJlbnRTdGFnZSA9IDA7XG4gIHByaXZhdGUgbGF0ZXN0U3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmlsbFBvcyA9IHsgeDogMCwgeTogMCB9O1xuICBwcml2YXRlIGJnQm91bmRzID0geyB4OiAwLCB5OiAwLCB3OiAxMjgwLCBoOiA3MjAgfTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBtZW1iZXJNb29kOiAnbmV1dHJhbCcgfCAnYXJndWluZycgfCAnYWdyZWVpbmcnIHwgJ3Bhc3NlZCcgPSAnbmV1dHJhbCc7XG4gIHByaXZhdGUgbW9vZFJlc2V0VGltZXIgPSAwO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgZXZlbnRVbnN1YnM6ICgoKSA9PiB2b2lkKVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0NhcGl0b2xTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYXBpdG9sX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jYXBpdG9sX2N1dGF3YXkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiaWxsX3BhcmNobWVudCcsICdhc3NldHMvc3ByaXRlcy9iaWxsX3BhcmNobWVudC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YWZmX2RpcmVjdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YWZmX2RpcmVjdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVkX3RhcGUnLCAnYXNzZXRzL3Nwcml0ZXMvcmVkX3RhcGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYXZlbF9pY29uJywgJ2Fzc2V0cy9zcHJpdGVzL2dhdmVsX2ljb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdjb21taXR0ZWVfbWVtYmVyJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbW1pdHRlZV9tZW1iZXJfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdzZW5hdG9yX21lbWJlcicsICdhc3NldHMvc3ByaXRlcy9zZW5hdG9yX21lbWJlcl80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnNwYXJrbGVzID0gW107XG4gICAgdGhpcy5yZWRUYXBlSWNvbnMgPSBbXTtcbiAgICB0aGlzLnN0YXRpb25CYWRnZXMgPSBbXTtcblxuICAgIC8vIDEuIENhcGl0b2wgQ3V0YXdheSBCYWNrZ3JvdW5kXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjYXBpdG9sX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIFBpcGVsaW5lIHRyYWNrICsgYXVyYSBncmFwaGljc1xuICAgIHRoaXMucGlwZWxpbmVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZ2xvd0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyAzLiBDaGFtYmVyIFN0YXRpb24gQmFkZ2VzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBDSEFNQkVSX05PREVTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMyk7XG4gICAgICBjb25zdCBwaWxsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgcGlsbEJnLmZpbGxTdHlsZSgweDEwMWMzMCwgMC44Nik7XG4gICAgICBwaWxsQmcubGluZVN0eWxlKDIsIDB4ZDlhNDQxLCAwLjkpO1xuICAgICAgcGlsbEJnLmZpbGxSb3VuZGVkUmVjdCgtNjgsIC0xNSwgMTM2LCAzMCwgOCk7XG4gICAgICBwaWxsQmcuc3Ryb2tlUm91bmRlZFJlY3QoLTY4LCAtMTUsIDEzNiwgMzAsIDgpO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIENIQU1CRVJfTk9ERVNbaV0ubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y2ZWVkYycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtwaWxsQmcsIGxhYmVsXSk7XG4gICAgICBjb250YWluZXIuc2V0RGF0YSgncGlsbEJnJywgcGlsbEJnKTtcbiAgICAgIGNvbnRhaW5lci5zZXREYXRhKCdsYWJlbCcsIGxhYmVsKTtcbiAgICAgIHRoaXMuc3RhdGlvbkJhZGdlcy5wdXNoKGNvbnRhaW5lcik7XG4gICAgfVxuXG4gICAgLy8gNC4gQW5pbWF0ZWQgQ29tbWl0dGVlIE1lbWJlcnMgKDIgc2VhdGVkIGxhd21ha2VycyBpbiB0aGUgYWN0aXZlIGNoYW1iZXIpXG4gICAgdGhpcy5tZW1iZXJMZWZ0ID0gdGhpcy5hZGRcbiAgICAgIC5zcHJpdGUoMCwgMCwgJ2NvbW1pdHRlZV9tZW1iZXInLCAwKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuODUpXG4gICAgICAuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5tZW1iZXJSaWdodCA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKDAsIDAsICdzZW5hdG9yX21lbWJlcicsIDApXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC44NSlcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIC8vIDUuIFN0YWZmIERpcmVjdG9yICYgR2xvd2luZyBQYXJjaG1lbnQgQmlsbFxuICAgIHRoaXMuc3RhZmZTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzdGFmZl9kaXJlY3RvcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC45KVxuICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy5iaWxsU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnYmlsbF9wYXJjaG1lbnQnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgIC8vIDYuIFJlZC1UYXBlIEhhemFyZCBJY29ucyAodXAgdG8gMiBhY3RpdmUgYm90dGxlbmVja3MpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyOyBpKyspIHtcbiAgICAgIGNvbnN0IHJ0ID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdyZWRfdGFwZScpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5yZWRUYXBlSWNvbnMucHVzaChydCk7XG4gICAgfVxuXG4gICAgLy8gNy4gR2F2ZWwgU3RyaWtlIFByb3AgKGFuaW1hdGVzIHdoZW4gdm90ZXMgcGFzcylcbiAgICB0aGlzLmdhdmVsU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnZ2F2ZWxfaWNvbicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEyKVxuICAgICAgLnNldEFscGhhKDApO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIGdhbWUgZXZlbnRzXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0KCk7XG4gICAgdGhpcy5zbmFwQWN0b3JzVG9TdGFnZSh0aGlzLmN1cnJlbnRTdGFnZSk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLmxheW91dCgpO1xuICAgICAgdGhpcy5zbmFwQWN0b3JzVG9TdGFnZSh0aGlzLmN1cnJlbnRTdGFnZSk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCB1bnN1YiBvZiB0aGlzLmV2ZW50VW5zdWJzKSB1bnN1YigpO1xuICAgICAgdGhpcy5ldmVudFVuc3VicyA9IFtdO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IG9uU3RhdGUgPSAoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB7XG4gICAgICB0aGlzLmxhdGVzdFN0YXRlID0gc3RhdGU7XG4gICAgICBpZiAoc3RhdGUuYWN0aXZlQXJndW1lbnQpIHtcbiAgICAgICAgdGhpcy5zZXRNZW1iZXJNb29kKCdhcmd1aW5nJywgMCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubWVtYmVyTW9vZCA9PT0gJ2FyZ3VpbmcnKSB7XG4gICAgICAgIHRoaXMuc2V0TWVtYmVyTW9vZCgnbmV1dHJhbCcsIDApO1xuICAgICAgfVxuICAgICAgdGhpcy51cGRhdGVSZWRUYXBlVmlzdWFscygpO1xuICAgICAgdGhpcy5kcmF3UGlwZWxpbmUoKTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25BbWVuZG1lbnQgPSAocGF5bG9hZDogeyB5ZWFzRGVsdGE6IG51bWJlcjsgY2xlYXJlZFRhcGU6IGJvb2xlYW4gfSkgPT4ge1xuICAgICAgdGhpcy5zZXRNZW1iZXJNb29kKCdhZ3JlZWluZycsIDEuNik7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXModGhpcy5iaWxsUG9zLngsIHRoaXMuYmlsbFBvcy55LCBwYXlsb2FkLmNsZWFyZWRUYXBlID8gMHg1YWQ0ZTMgOiAweDZlZjBiNCwgMTQpO1xuICAgIH07XG5cbiAgICBjb25zdCBvbkFyZ3VtZW50ID0gKCkgPT4ge1xuICAgICAgdGhpcy5zZXRNZW1iZXJNb29kKCdhcmd1aW5nJywgMCk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0KTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlcyh0aGlzLmJpbGxQb3MueCwgdGhpcy5iaWxsUG9zLnkgLSAyMCwgMHhmZjVhNWEsIDE0KTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25Db21wcm9taXNlID0gKCkgPT4ge1xuICAgICAgdGhpcy5zZXRNZW1iZXJNb29kKCdhZ3JlZWluZycsIDIuMCk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXModGhpcy5iaWxsUG9zLngsIHRoaXMuYmlsbFBvcy55LCAweGYzYzg2YiwgMTgpO1xuICAgIH07XG5cbiAgICBjb25zdCBvbkNoYW1iZXJDbGVhcmVkID0gKHBheWxvYWQ6IHsgZnJvbVN0YWdlOiBudW1iZXI7IHRvU3RhZ2U6IG51bWJlciB9KSA9PiB7XG4gICAgICB0aGlzLnNldE1lbWJlck1vb2QoJ3Bhc3NlZCcsIDEuNCk7XG4gICAgICB0aGlzLnBsYXlHYXZlbFN0cmlrZSh0aGlzLmJpbGxQb3MueCwgdGhpcy5iaWxsUG9zLnkgLSAzNSk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXModGhpcy5iaWxsUG9zLngsIHRoaXMuYmlsbFBvcy55LCAweGYzYzg2YiwgMjYpO1xuXG4gICAgICB0aGlzLmN1cnJlbnRTdGFnZSA9IE1hdGgubWluKHBheWxvYWQudG9TdGFnZSwgQ0hBTUJFUl9OT0RFUy5sZW5ndGggLSAxKTtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0Tm9kZVdvcmxkUG9zKHRoaXMuY3VycmVudFN0YWdlKTtcblxuICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuYmlsbFBvcyk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmJpbGxQb3MsXG4gICAgICAgIHg6IHRhcmdldC54LFxuICAgICAgICB5OiB0YXJnZXQueSxcbiAgICAgICAgZHVyYXRpb246IDc1MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbk91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnVwZGF0ZVJlZFRhcGVWaXN1YWxzKCk7XG4gICAgICAgICAgdGhpcy5kcmF3UGlwZWxpbmUoKTtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICBjb25zdCBvblRhY3RpYyA9ICgpID0+IHtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlcyh0aGlzLmJpbGxQb3MueCwgdGhpcy5iaWxsUG9zLnksIDB4NWFkNGUzLCAyMik7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5mbGFzaCgyMjAsIDkwLCAyMTIsIDIyNywgZmFsc2UpO1xuICAgIH07XG5cbiAgICBjb25zdCBvblZpY3RvcnkgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNldE1lbWJlck1vb2QoJ3Bhc3NlZCcsIDApO1xuICAgICAgY29uc3QgY2VudGVyID0gdGhpcy5nZXROb2RlV29ybGRQb3MoNCk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXMoY2VudGVyLngsIGNlbnRlci55LCAweGYzYzg2YiwgNDApO1xuICAgICAgdGhpcy5zcGF3blNwYXJrbGVzKGNlbnRlci54LCBjZW50ZXIueSwgMHg1YWQ0ZTMsIDMwKTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25TdGFsbCA9ICgpID0+IHtcbiAgICAgIHRoaXMuc2V0TWVtYmVyTW9vZCgnYXJndWluZycsIDApO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjYwLCAwLjAwNik7XG4gICAgfTtcblxuICAgIGdhbWVFdmVudHMub24oJ3N0YXRlOmNoYW5nZWQnLCBvblN0YXRlKTtcbiAgICBnYW1lRXZlbnRzLm9uKCdmeDphbWVuZG1lbnQnLCBvbkFtZW5kbWVudCk7XG4gICAgZ2FtZUV2ZW50cy5vbignZng6YXJndW1lbnQnLCBvbkFyZ3VtZW50KTtcbiAgICBnYW1lRXZlbnRzLm9uKCdmeDpjb21wcm9taXNlJywgb25Db21wcm9taXNlKTtcbiAgICBnYW1lRXZlbnRzLm9uKCdmeDpjaGFtYmVyLWNsZWFyZWQnLCBvbkNoYW1iZXJDbGVhcmVkKTtcbiAgICBnYW1lRXZlbnRzLm9uKCdmeDp0YWN0aWMnLCBvblRhY3RpYyk7XG4gICAgZ2FtZUV2ZW50cy5vbignZng6dmljdG9yeScsIG9uVmljdG9yeSk7XG4gICAgZ2FtZUV2ZW50cy5vbignZng6c3RhbGwnLCBvblN0YWxsKTtcblxuICAgIHRoaXMuZXZlbnRVbnN1YnMucHVzaChcbiAgICAgICgpID0+IGdhbWVFdmVudHMub2ZmKCdzdGF0ZTpjaGFuZ2VkJywgb25TdGF0ZSksXG4gICAgICAoKSA9PiBnYW1lRXZlbnRzLm9mZignZng6YW1lbmRtZW50Jywgb25BbWVuZG1lbnQpLFxuICAgICAgKCkgPT4gZ2FtZUV2ZW50cy5vZmYoJ2Z4OmFyZ3VtZW50Jywgb25Bcmd1bWVudCksXG4gICAgICAoKSA9PiBnYW1lRXZlbnRzLm9mZignZng6Y29tcHJvbWlzZScsIG9uQ29tcHJvbWlzZSksXG4gICAgICAoKSA9PiBnYW1lRXZlbnRzLm9mZignZng6Y2hhbWJlci1jbGVhcmVkJywgb25DaGFtYmVyQ2xlYXJlZCksXG4gICAgICAoKSA9PiBnYW1lRXZlbnRzLm9mZignZng6dGFjdGljJywgb25UYWN0aWMpLFxuICAgICAgKCkgPT4gZ2FtZUV2ZW50cy5vZmYoJ2Z4OnZpY3RvcnknLCBvblZpY3RvcnkpLFxuICAgICAgKCkgPT4gZ2FtZUV2ZW50cy5vZmYoJ2Z4OnN0YWxsJywgb25TdGFsbClcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNZW1iZXJNb29kKG1vb2Q6ICduZXV0cmFsJyB8ICdhcmd1aW5nJyB8ICdhZ3JlZWluZycgfCAncGFzc2VkJywgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubWVtYmVyTW9vZCA9IG1vb2Q7XG4gICAgdGhpcy5tb29kUmVzZXRUaW1lciA9IGR1cmF0aW9uO1xuICAgIGNvbnN0IGZyYW1lTWFwID0geyBuZXV0cmFsOiAwLCBhcmd1aW5nOiAxLCBhZ3JlZWluZzogMiwgcGFzc2VkOiAzIH07XG4gICAgY29uc3QgZiA9IGZyYW1lTWFwW21vb2RdO1xuICAgIGlmICh0aGlzLm1lbWJlckxlZnQgJiYgdGhpcy5tZW1iZXJMZWZ0LnNjZW5lKSB0aGlzLm1lbWJlckxlZnQuc2V0RnJhbWUoZik7XG4gICAgaWYgKHRoaXMubWVtYmVyUmlnaHQgJiYgdGhpcy5tZW1iZXJSaWdodC5zY2VuZSkgdGhpcy5tZW1iZXJSaWdodC5zZXRGcmFtZShmKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheUdhdmVsU3RyaWtlKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5nYXZlbFNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KS5zZXRBbHBoYSgxKS5zZXRTY2FsZSgwLjMyKS5zZXRBbmdsZSgtMzUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmdhdmVsU3ByaXRlLFxuICAgICAgYW5nbGU6IDEyLFxuICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VJbicsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgcmVwZWF0OiAxLFxuICAgICAgb25Zb3lvOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDkwLCAwLjAwMyk7XG4gICAgICB9LFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxTcHJpdGUsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZHVyYXRpb246IDMwMCxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrbGVzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSA1NSArIE1hdGgucmFuZG9tKCkgKiAxMTA7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMyArIE1hdGgucmFuZG9tKCkgKiAzLCBjb2xvciwgMC45NSkuc2V0RGVwdGgoMTMpO1xuICAgICAgdGhpcy5zcGFya2xlcy5wdXNoKHtcbiAgICAgICAgZ2Z4OiBhcmMsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMjUsXG4gICAgICAgIGxpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXROb2RlV29ybGRQb3Moc3RhZ2VJZHg6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3Qgbm9kZSA9IENIQU1CRVJfTk9ERVNbTWF0aC5taW4oc3RhZ2VJZHgsIENIQU1CRVJfTk9ERVMubGVuZ3RoIC0gMSldO1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmJnQm91bmRzLnggKyBub2RlLnJ4ICogdGhpcy5iZ0JvdW5kcy53LFxuICAgICAgeTogdGhpcy5iZ0JvdW5kcy55ICsgbm9kZS5yeSAqIHRoaXMuYmdCb3VuZHMuaCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgdncgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHZoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBDb3Zlci1maXQgQ2FwaXRvbCBjdXRhd2F5IGluIHVwcGVyL2NlbnRlciBwbGF5YWJsZSByZWdpb24gKGxlYXZpbmcgcm9vbSBmb3IgYm90dG9tIGRvY2spXG4gICAgY29uc3QgdGV4VyA9IDIwNDg7XG4gICAgY29uc3QgdGV4SCA9IDEwMjQ7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh2dyAvIHRleFcsIHZoIC8gdGV4SCk7XG4gICAgY29uc3QgZHJhd1cgPSB0ZXhXICogc2NhbGU7XG4gICAgY29uc3QgZHJhd0ggPSB0ZXhIICogc2NhbGU7XG4gICAgY29uc3QgY2VudGVyWCA9IHZ3ICogMC41O1xuICAgIGNvbnN0IGNlbnRlclkgPSB2aCAqIDAuNDQ7IC8vIHNoaWZ0IHNsaWdodGx5IHVwIHNvIGJvdHRvbSBIVUQgZG9jayBuZXZlciBoaWRlcyB0aGUgcm9vbXNcblxuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24oY2VudGVyWCwgY2VudGVyWSkuc2V0RGlzcGxheVNpemUoZHJhd1csIGRyYXdIKTtcbiAgICB0aGlzLmJnQm91bmRzID0ge1xuICAgICAgeDogY2VudGVyWCAtIGRyYXdXICogMC41LFxuICAgICAgeTogY2VudGVyWSAtIGRyYXdIICogMC41LFxuICAgICAgdzogZHJhd1csXG4gICAgICBoOiBkcmF3SCxcbiAgICB9O1xuXG4gICAgY29uc3QgdW5pdCA9IE1hdGgubWluKHZ3LCB2aCkgLyA3MjA7XG4gICAgY29uc3QgY2xhbXBlZFVuaXQgPSBQaGFzZXIuTWF0aC5DbGFtcCh1bml0LCAwLjU1LCAxLjE1KTtcblxuICAgIHRoaXMuYmlsbFNwcml0ZS5zZXRTY2FsZSgwLjI3ICogY2xhbXBlZFVuaXQpO1xuICAgIHRoaXMuc3RhZmZTcHJpdGUuc2V0U2NhbGUoMC40MiAqIGNsYW1wZWRVbml0KTtcbiAgICB0aGlzLm1lbWJlckxlZnQuc2V0U2NhbGUoMC4zNiAqIGNsYW1wZWRVbml0KTtcbiAgICB0aGlzLm1lbWJlclJpZ2h0LnNldFNjYWxlKDAuMzYgKiBjbGFtcGVkVW5pdCk7XG4gICAgZm9yIChjb25zdCBydCBvZiB0aGlzLnJlZFRhcGVJY29ucykge1xuICAgICAgcnQuc2V0U2NhbGUoMC4yNCAqIGNsYW1wZWRVbml0KTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBjaGFtYmVyIHN0YXRpb24gYmFkZ2VzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBDSEFNQkVSX05PREVTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdldE5vZGVXb3JsZFBvcyhpKTtcbiAgICAgIHRoaXMuc3RhdGlvbkJhZGdlc1tpXS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyA0NCAqIGNsYW1wZWRVbml0KTtcbiAgICAgIHRoaXMuc3RhdGlvbkJhZGdlc1tpXS5zZXRTY2FsZShjbGFtcGVkVW5pdCAqIDAuOTIpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1BpcGVsaW5lKCk7XG4gICAgdGhpcy51cGRhdGVSZWRUYXBlVmlzdWFscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzbmFwQWN0b3JzVG9TdGFnZShzdGFnZUlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXROb2RlV29ybGRQb3Moc3RhZ2VJZHgpO1xuICAgIHRoaXMuYmlsbFBvcy54ID0gcG9zLng7XG4gICAgdGhpcy5iaWxsUG9zLnkgPSBwb3MueTtcbiAgICB0aGlzLnBvc2l0aW9uQWN0b3JzKCk7XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uQWN0b3JzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVuaXQgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkgLyA3MjAsIDAuNTUsIDEuMTUpO1xuICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMikgKiA1ICogdW5pdDtcblxuICAgIHRoaXMuYmlsbFNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmJpbGxQb3MueCwgdGhpcy5iaWxsUG9zLnkgLSAxMCAqIHVuaXQgKyBib2IpO1xuICAgIHRoaXMuc3RhZmZTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5iaWxsUG9zLnggLSA1MiAqIHVuaXQsIHRoaXMuYmlsbFBvcy55ICsgMzQgKiB1bml0KTtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSB0d28gY29tbWl0dGVlIGxhd21ha2VycyBmbGFua2luZyB0aGUgYWN0aXZlIGNoYW1iZXJcbiAgICBjb25zdCBhY3RpdmVQb3MgPSB0aGlzLmdldE5vZGVXb3JsZFBvcyh0aGlzLmN1cnJlbnRTdGFnZSk7XG4gICAgY29uc3QgYXJndWVKaXR0ZXIgPVxuICAgICAgdGhpcy5tZW1iZXJNb29kID09PSAnYXJndWluZycgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyNCkgKiAyLjUgKiB1bml0IDogMDtcblxuICAgIHRoaXMubWVtYmVyTGVmdC5zZXRQb3NpdGlvbihhY3RpdmVQb3MueCAtIDg2ICogdW5pdCArIGFyZ3VlSml0dGVyLCBhY3RpdmVQb3MueSArIDI2ICogdW5pdCk7XG4gICAgdGhpcy5tZW1iZXJSaWdodC5zZXRQb3NpdGlvbihhY3RpdmVQb3MueCArIDg2ICogdW5pdCAtIGFyZ3VlSml0dGVyLCBhY3RpdmVQb3MueSArIDI2ICogdW5pdCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVJlZFRhcGVWaXN1YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVuaXQgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkgLyA3MjAsIDAuNTUsIDEuMTUpO1xuICAgIGNvbnN0IGFjdGl2ZUJvdHRsZW5lY2tzID0gKHRoaXMubGF0ZXN0U3RhdGU/LmJvdHRsZW5lY2tzID8/IFtdKS5maWx0ZXIoKGIpID0+ICFiLmNsZWFyZWQpO1xuICAgIGNvbnN0IHN0YWdlUG9zID0gdGhpcy5nZXROb2RlV29ybGRQb3ModGhpcy5jdXJyZW50U3RhZ2UpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnJlZFRhcGVJY29ucy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgaWNvbiA9IHRoaXMucmVkVGFwZUljb25zW2ldO1xuICAgICAgaWYgKGkgPCBhY3RpdmVCb3R0bGVuZWNrcy5sZW5ndGggJiYgdGhpcy5sYXRlc3RTdGF0ZT8uc2NyZWVuICE9PSAndmljdG9yeScpIHtcbiAgICAgICAgY29uc3Qgb2Zmc2V0WCA9IGFjdGl2ZUJvdHRsZW5lY2tzLmxlbmd0aCA9PT0gMSA/IDQ4ICogdW5pdCA6IChpID09PSAwID8gNDQgOiAtNDQpICogdW5pdDtcbiAgICAgICAgaWNvbi5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICBpY29uLnNldFBvc2l0aW9uKHN0YWdlUG9zLnggKyBvZmZzZXRYLCBzdGFnZVBvcy55IC0gMzQgKiB1bml0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGljb24uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGlwZWxpbmUoKTogdm9pZCB7XG4gICAgdGhpcy5waXBlbGluZUdmeC5jbGVhcigpO1xuXG4gICAgLy8gRHJhdyBnb2xkZW4gbGVnaXNsYXRpdmUgcGlwZWxpbmUgY29ubmVjdGluZyBjaGFtYmVycyAwIC0+IDEgLT4gMiAtPiAzIC0+IDRcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IENIQU1CRVJfTk9ERVMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5nZXROb2RlV29ybGRQb3MoaSk7XG4gICAgICBjb25zdCBiID0gdGhpcy5nZXROb2RlV29ybGRQb3MoaSArIDEpO1xuICAgICAgY29uc3QgcGFzc2VkID0gaSA8IHRoaXMuY3VycmVudFN0YWdlO1xuXG4gICAgICB0aGlzLnBpcGVsaW5lR2Z4LmxpbmVTdHlsZShwYXNzZWQgPyA2IDogNCwgcGFzc2VkID8gMHgzNmIzN2UgOiAweGQ5YTQ0MSwgcGFzc2VkID8gMC45IDogMC40NSk7XG4gICAgICB0aGlzLnBpcGVsaW5lR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5waXBlbGluZUdmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5waXBlbGluZUdmeC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgdGhpcy5waXBlbGluZUdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IGFjdGl2ZSBzdGF0aW9uIGJhZGdlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0YXRpb25CYWRnZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5zdGF0aW9uQmFkZ2VzW2ldO1xuICAgICAgY29uc3QgcGlsbEJnID0gYmFkZ2UuZ2V0RGF0YSgncGlsbEJnJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICAgICAgY29uc3QgaXNDdXJyZW50ID0gaSA9PT0gdGhpcy5jdXJyZW50U3RhZ2U7XG4gICAgICBjb25zdCBpc0RvbmUgPSBpIDwgdGhpcy5jdXJyZW50U3RhZ2U7XG4gICAgICBwaWxsQmcuY2xlYXIoKTtcbiAgICAgIHBpbGxCZy5maWxsU3R5bGUoaXNDdXJyZW50ID8gMHgxYTMzNTYgOiBpc0RvbmUgPyAweDEyM2IyYyA6IDB4MTAxYzMwLCAwLjkpO1xuICAgICAgcGlsbEJnLmxpbmVTdHlsZSgyLCBpc0N1cnJlbnQgPyAweGYzYzg2YiA6IGlzRG9uZSA/IDB4MzZiMzdlIDogMHg3YzhlYTYsIDAuOTUpO1xuICAgICAgcGlsbEJnLmZpbGxSb3VuZGVkUmVjdCgtNjgsIC0xNSwgMTM2LCAzMCwgOCk7XG4gICAgICBwaWxsQmcuc3Ryb2tlUm91bmRlZFJlY3QoLTY4LCAtMTUsIDEzNiwgMzAsIDgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5tb29kUmVzZXRUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubW9vZFJlc2V0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5tb29kUmVzZXRUaW1lciA8PSAwICYmICF0aGlzLmxhdGVzdFN0YXRlPy5hY3RpdmVBcmd1bWVudCkge1xuICAgICAgICB0aGlzLnNldE1lbWJlck1vb2QoJ25ldXRyYWwnLCAwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTeW5jIHN0YWdlIGlmIHJlc3RhcnRlZFxuICAgIGlmICh0aGlzLmxhdGVzdFN0YXRlICYmIHRoaXMubGF0ZXN0U3RhdGUuc3RhZ2VJbmRleCAhPT0gdGhpcy5jdXJyZW50U3RhZ2UpIHtcbiAgICAgIGlmICh0aGlzLmxhdGVzdFN0YXRlLnN0YWdlSW5kZXggPT09IDAgJiYgdGhpcy5jdXJyZW50U3RhZ2UgPiAwKSB7XG4gICAgICAgIHRoaXMuY3VycmVudFN0YWdlID0gMDtcbiAgICAgICAgdGhpcy5zbmFwQWN0b3JzVG9TdGFnZSgwKTtcbiAgICAgICAgdGhpcy5kcmF3UGlwZWxpbmUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVSZWRUYXBlVmlzdWFscygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucG9zaXRpb25BY3RvcnMoKTtcblxuICAgIC8vIEdsb3dpbmcgcGFyY2htZW50IGF1cmFcbiAgICB0aGlzLmdsb3dHZnguY2xlYXIoKTtcbiAgICBjb25zdCB1bml0ID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpIC8gNzIwLCAwLjU1LCAxLjE1KTtcbiAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0KSAqIDAuMTQ7XG4gICAgY29uc3QgaXNGcm96ZW4gPSAodGhpcy5sYXRlc3RTdGF0ZT8uY2xvY2tGcm96ZW5TZWNvbmRzID8/IDApID4gMDtcbiAgICBjb25zdCBhdXJhQ29sb3IgPSBpc0Zyb3plbiA/IDB4NWFkNGUzIDogMHhmM2M4NmI7XG4gICAgdGhpcy5nbG93R2Z4LmZpbGxTdHlsZShhdXJhQ29sb3IsIDAuMjIpO1xuICAgIHRoaXMuZ2xvd0dmeC5maWxsQ2lyY2xlKHRoaXMuYmlsbFNwcml0ZS54LCB0aGlzLmJpbGxTcHJpdGUueSwgNDQgKiB1bml0ICogcHVsc2UpO1xuICAgIHRoaXMuZ2xvd0dmeC5maWxsU3R5bGUoMHg1YWQ0ZTMsIDAuMTQpO1xuICAgIHRoaXMuZ2xvd0dmeC5maWxsQ2lyY2xlKHRoaXMuYmlsbFNwcml0ZS54LCB0aGlzLmJpbGxTcHJpdGUueSwgMzAgKiB1bml0ICogcHVsc2UpO1xuXG4gICAgLy8gUHVsc2UgcmVkIHRhcGUgaWNvbnNcbiAgICBjb25zdCBydFB1bHNlID0gMC4yNCAqIHVuaXQgKiAoMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDcpICogMC4wOCk7XG4gICAgZm9yIChjb25zdCBydCBvZiB0aGlzLnJlZFRhcGVJY29ucykge1xuICAgICAgaWYgKHJ0LnZpc2libGUpIHtcbiAgICAgICAgcnQuc2V0U2NhbGUocnRQdWxzZSk7XG4gICAgICAgIHJ0LnNldEFuZ2xlKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUpICogNik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNwYXJrbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrbGVzW2ldO1xuICAgICAgcy5saWZlIC09IGR0O1xuICAgICAgaWYgKHMubGlmZSA8PSAwKSB7XG4gICAgICAgIHMuZ2Z4LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zcGFya2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLmdmeC54ICs9IHMudnggKiBkdDtcbiAgICAgICAgcy5nZngueSArPSBzLnZ5ICogZHQ7XG4gICAgICAgIHMudnkgKz0gMTIwICogZHQ7XG4gICAgICAgIHMuZ2Z4LnNldEFscGhhKE1hdGgubWluKDEsIHMubGlmZSAqIDEuNCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFBJUEVMSU5FX0xBQkVMUyB9IGZyb20gJy4uL2RhdGEvbGVnaXNsYXRpb24nO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBpc011dGVkLCBwbGF5U2Z4LCB0b2dnbGVNdXRlLCB1bmxvY2tBbmRTdGFydEJnbSB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgR2FtZUVuZ2luZSB9IGZyb20gJy4uL2dhbWUvR2FtZUVuZ2luZSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBlbmdpbmU6IEdhbWVFbmdpbmU7XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHRvcEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtaHVkJykhO1xuICBwcml2YXRlIGJvdHRvbURvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWRvY2snKSE7XG4gIHByaXZhdGUgcGlwZWxpbmVTdGVwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaXBlbGluZS1zdGVwcycpITtcbiAgcHJpdmF0ZSBodWRQZXJrcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGVya3MnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSBodWRUaW1lckxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lci1sYWJlbCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgY2hhbWJlck5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhbWJlci1uYW1lJykhO1xuICBwcml2YXRlIGJvdHRsZW5lY2tTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0bGVuZWNrLXN0cmlwJykhO1xuICBwcml2YXRlIHZvdGVCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZvdGUtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgdm90ZUJhclRocmVzaG9sZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2b3RlLWJhci10aHJlc2hvbGQnKSE7XG4gIHByaXZhdGUgdm90ZUNvdW50TGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndm90ZS1jb3VudC1sYWJlbCcpITtcbiAgcHJpdmF0ZSBjaGFtYmVyQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFtYmVyLWJvZHknKSE7XG5cbiAgcHJpdmF0ZSBidG5BZHZhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZHZhbmNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQWR2YW5jZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZHZhbmNlLWxhYmVsJykhO1xuICBwcml2YXRlIGJ0bkFkdmFuY2VTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFkdmFuY2Utc3ViJykhO1xuXG4gIHByaXZhdGUgYnRuVGFjdGljU3BlZWNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhY3RpYy1zcGVlY2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UYWN0aWNTdG9yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWN0aWMtc3RvcmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UYWN0aWNSaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWN0aWMtcmlkZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRpdGxlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbWVyZ2VuY3lNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbWVyZ2VuY3ktbW9kYWwnKSE7XG4gIHByaXZhdGUgZW1TcGVlY2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW0tc3BlZWNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZW1TdG9yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbS1zdG9yZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVtUmlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW0tcmlkZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG91dGNvbWVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdXRjb21lLW1vZGFsJykhO1xuICBwcml2YXRlIG91dGNvbWVLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1raWNrZXInKSE7XG4gIHByaXZhdGUgb3V0Y29tZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ291dGNvbWUtdGl0bGUnKSE7XG4gIHByaXZhdGUgb3V0Y29tZURlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1kZXNjJykhO1xuICBwcml2YXRlIG91dGNvbWVDaXZpY3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1jaXZpY3MnKSE7XG4gIHByaXZhdGUgb3V0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0LXNjb3JlJykhO1xuICBwcml2YXRlIG91dFBlcmtzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ291dC1wZXJrcycpITtcbiAgcHJpdmF0ZSBvdXRTdGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdXQtc3RhZ2UnKSE7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbGFzdFN0cnVjdHVyZUtleSA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKGVuZ2luZTogR2FtZUVuZ2luZSkge1xuICAgIHRoaXMuZW5naW5lID0gZW5naW5lO1xuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRBY3Rpb24gPSAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgcGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0KCk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVuZ2luZS5yZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlSWNvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5BZHZhbmNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZW5naW5lLmF0dGVtcHRBZHZhbmNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRhY3RpY1NwZWVjaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5kZXBsb3lUYWN0aWMoJ3NwZWVjaCcpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuVGFjdGljU3RvcmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5lbmdpbmUuZGVwbG95VGFjdGljKCdzdG9yZScpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuVGFjdGljUmlkZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5lbmdpbmUuZGVwbG95VGFjdGljKCdyaWRlcicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbVNwZWVjaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5kZXBsb3lUYWN0aWMoJ3NwZWVjaCcpO1xuICAgIH0pO1xuICAgIHRoaXMuZW1TdG9yZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5kZXBsb3lUYWN0aWMoJ3N0b3JlJyk7XG4gICAgfSk7XG4gICAgdGhpcy5lbVJpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZW5naW5lLmRlcGxveVRhY3RpYygncmlkZXInKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBhY2Nlc3NpYmlsaXR5XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhcnRBY3Rpb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICAgIHRvZ2dsZU11dGUoKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICd2JyB8fCBlLmtleSA9PT0gJ1YnKSB7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuYXR0ZW1wdEFkdmFuY2UoKTtcbiAgICAgICAgfSBlbHNlIGlmICgoZS5rZXkgPT09ICdjJyB8fCBlLmtleSA9PT0gJ0MnKSAmJiBzbmFwLmFjdGl2ZUFyZ3VtZW50KSB7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuYXBwbHlDb21wcm9taXNlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJyB8fCBlLmtleSA9PT0gJzInIHx8IGUua2V5ID09PSAnMycpIHtcbiAgICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgICBjb25zdCBhbWVuZCA9IHNuYXAuYW1lbmRtZW50c1tpZHhdO1xuICAgICAgICAgIGlmIChhbWVuZCAmJiAhYW1lbmQudXNlZCkgdGhpcy5lbmdpbmUuYXBwbHlBbWVuZG1lbnQoYW1lbmQuaWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vbignc3RhdGU6Y2hhbmdlZCcsIChzdGF0ZSkgPT4gdGhpcy5yZW5kZXIoc3RhdGUpKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd0b2FzdCcsICh7IHRleHQsIHRvbmUgfSkgPT4gdGhpcy5zaG93VG9hc3QodGV4dCwgdG9uZSA/PyAnaW5mbycpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUljb24oKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gaXNNdXRlZCgpID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KHRleHQ6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ2dvb2QnIHwgJ3dhcm4nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZW5naW5lLmdldFNuYXBzaG90KCkuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7dG9uZSA9PT0gJ2luZm8nID8gJycgOiB0b25lfWA7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lb3V0ICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lb3V0KTtcbiAgICB0aGlzLnRvYXN0VGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDM0MDApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZyc7XG5cbiAgICBpZiAoIWlzUGxheWluZykge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfVxuXG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5ib3R0b21Eb2NrLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcpO1xuICAgIHRoaXMuZW1lcmdlbmN5TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAnZW1lcmdlbmN5Jyk7XG4gICAgdGhpcy5vdXRjb21lTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICdoaWRkZW4nLFxuICAgICAgc3RhdGUuc2NyZWVuICE9PSAndmljdG9yeScgJiYgc3RhdGUuc2NyZWVuICE9PSAnc3RhbGwnXG4gICAgKTtcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdlbWVyZ2VuY3knKSB7XG4gICAgICB0aGlzLmVtU3BlZWNoLmRpc2FibGVkID0gc3RhdGUudGFjdGljc1VzZWQuc3BlZWNoO1xuICAgICAgdGhpcy5lbVN0b3JlLmRpc2FibGVkID0gc3RhdGUudGFjdGljc1VzZWQuc3RvcmU7XG4gICAgICB0aGlzLmVtUmlkZXIuZGlzYWJsZWQgPSBzdGF0ZS50YWN0aWNzVXNlZC5yaWRlcjtcbiAgICB9XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndmljdG9yeScgfHwgc3RhdGUuc2NyZWVuID09PSAnc3RhbGwnKSB7XG4gICAgICBjb25zdCB3b24gPSBzdGF0ZS5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICAgIHRoaXMub3V0Y29tZUtpY2tlci50ZXh0Q29udGVudCA9IHdvblxuICAgICAgICA/ICdQdWJsaWMgTGF3IEVuYWN0ZWQgXHUyMDIyIENsZWFuIFdhdGVyIEFjdCdcbiAgICAgICAgOiAnTGVnaXNsYXRpdmUgUGlwZWxpbmUgU3RhbGxlZCc7XG4gICAgICB0aGlzLm91dGNvbWVUaXRsZS50ZXh0Q29udGVudCA9IHdvbiA/ICdTaWduZWQgSW50byBMYXchJyA6ICdCaWxsIFN0YWxsZWQgaW4gQ29uZ3Jlc3MnO1xuICAgICAgdGhpcy5vdXRjb21lVGl0bGUuc3R5bGUuY29sb3IgPSB3b24gPyAnIzZlZjBiNCcgOiAnI2ZmOGM4Yyc7XG4gICAgICB0aGlzLm91dGNvbWVEZXNjLnRleHRDb250ZW50ID0gd29uXG4gICAgICAgID8gYEguUi4gNDUyIGNsZWFyZWQgYWxsIGZvdXIgQ2FwaXRvbCBjb21taXR0ZWVzIHdpdGggaWRlbnRpY2FsIGJpY2FtZXJhbCB0ZXh0IGFuZCByZWFjaGVkIHRoZSBQcmVzaWRlbnQncyBEZXNrIWBcbiAgICAgICAgOiBzdGF0ZS5zdGFsbFJlYXNvbjtcbiAgICAgIHRoaXMub3V0Y29tZUNpdmljcy50ZXh0Q29udGVudCA9IHN0YXRlLmNpdmljc0xlc3NvbjtcbiAgICAgIHRoaXMub3V0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc2NvcmUpO1xuICAgICAgdGhpcy5vdXRQZXJrcy50ZXh0Q29udGVudCA9IGAke3N0YXRlLnBlcmtzfSVgO1xuICAgICAgdGhpcy5vdXRTdGFnZS50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHN0YXRlLnN0YWdlSW5kZXgsIDQpfSAvIDRgO1xuICAgIH1cblxuICAgIGlmICghaXNQbGF5aW5nKSByZXR1cm47XG5cbiAgICAvLyBVcGRhdGUgdG9wIEhVRCBudW1iZXJzXG4gICAgdGhpcy5odWRQZXJrcy50ZXh0Q29udGVudCA9IGAke3N0YXRlLnBlcmtzfSVgO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc2NvcmUpO1xuXG4gICAgaWYgKHN0YXRlLmNsb2NrRnJvemVuU2Vjb25kcyA+IDApIHtcbiAgICAgIHRoaXMuaHVkVGltZXJMYWJlbC50ZXh0Q29udGVudCA9ICdTUEVFQ0ggSE9MRCc7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKHN0YXRlLmNsb2NrRnJvemVuU2Vjb25kcyl9c2A7XG4gICAgICB0aGlzLmh1ZFRpbWVyLmNsYXNzTmFtZSA9ICdzdGF0LXZhbHVlIHRpbWVyLWZyb3plbic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkVGltZXJMYWJlbC50ZXh0Q29udGVudCA9ICdTZXNzaW9uJztcbiAgICAgIHRoaXMuaHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHtNYXRoLmNlaWwoc3RhdGUudGltZVJlbWFpbmluZyl9c2A7XG4gICAgICB0aGlzLmh1ZFRpbWVyLmNsYXNzTmFtZSA9XG4gICAgICAgIHN0YXRlLnRpbWVSZW1haW5pbmcgPD0gMTIgPyAnc3RhdC12YWx1ZSB0aW1lci11cmdlbnQnIDogJ3N0YXQtdmFsdWUnO1xuICAgIH1cblxuICAgIC8vIFBpcGVsaW5lIHN0ZXBwZXJcbiAgICB0aGlzLnBpcGVsaW5lU3RlcHMuaW5uZXJIVE1MID0gUElQRUxJTkVfTEFCRUxTLm1hcCgobGJsLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNscyA9XG4gICAgICAgIGlkeCA8IHN0YXRlLnN0YWdlSW5kZXggPyAnZG9uZScgOiBpZHggPT09IHN0YXRlLnN0YWdlSW5kZXggPyAnYWN0aXZlJyA6ICcnO1xuICAgICAgY29uc3QgYXJyb3cgPSBpZHggPCBQSVBFTElORV9MQUJFTFMubGVuZ3RoIC0gMSA/ICc8c3BhbiBjbGFzcz1cInBpcGUtYXJyb3dcIj5cdTI1Qjg8L3NwYW4+JyA6ICcnO1xuICAgICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cInBpcGUtc3RlcCAke2Nsc31cIj4ke2xibH08L3NwYW4+JHthcnJvd31gO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgLy8gQ2hhbWJlciBuYW1lICYgdm90ZSBiYXJcbiAgICB0aGlzLmNoYW1iZXJOYW1lLnRleHRDb250ZW50ID0gc3RhdGUuc3RhZ2VOYW1lO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgKHN0YXRlLnllYXMgLyBzdGF0ZS50b3RhbFNlYXRzKSAqIDEwMCk7XG4gICAgY29uc3QgdGhyZXNoUGN0ID0gTWF0aC5taW4oMTAwLCAoc3RhdGUubmVlZGVkWWVhcyAvIHN0YXRlLnRvdGFsU2VhdHMpICogMTAwKTtcbiAgICB0aGlzLnZvdGVCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMudm90ZUJhckZpbGwuY2xhc3NMaXN0LnRvZ2dsZSgncGFzc2luZycsIHN0YXRlLnllYXMgPj0gc3RhdGUubmVlZGVkWWVhcyk7XG4gICAgdGhpcy52b3RlQmFyVGhyZXNob2xkLnN0eWxlLmxlZnQgPSBgJHt0aHJlc2hQY3R9JWA7XG4gICAgdGhpcy52b3RlQ291bnRMYWJlbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnllYXN9IC8gJHtzdGF0ZS5uZWVkZWRZZWFzfSBZZWFzICgke3N0YXRlLnRvdGFsU2VhdHN9IHNlYXRzKWA7XG5cbiAgICAvLyBCb3R0bGVuZWNrIHN0cmlwXG4gICAgY29uc3QgYWN0aXZlQm90dGxlbmVja3MgPSBzdGF0ZS5ib3R0bGVuZWNrcy5maWx0ZXIoKGIpID0+ICFiLmNsZWFyZWQpO1xuICAgIGlmIChhY3RpdmVCb3R0bGVuZWNrcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuYm90dGxlbmVja1N0cmlwLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImNsZWFyLXBpbGxcIj5cdTI3MTMgUmVkIFRhcGUgQ2xlYXI8L3NwYW4+YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ib3R0bGVuZWNrU3RyaXAuaW5uZXJIVE1MID0gYWN0aXZlQm90dGxlbmVja3NcbiAgICAgICAgLm1hcCgoYikgPT4gYDxzcGFuIGNsYXNzPVwicmVkLXRhcGUtcGlsbFwiPlx1MjZBMCBSZWQgVGFwZTogJHtiLmxhYmVsfTwvc3Bhbj5gKVxuICAgICAgICAuam9pbignJyk7XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSAvIFNlbmQgdG8gUHJlc2lkZW50IGJ1dHRvblxuICAgIGNvbnN0IGlzQ29uZmVyZW5jZSA9IHN0YXRlLmNvbmZlcmVuY2VDbGF1c2VzLmxlbmd0aCA+IDA7XG4gICAgY29uc3QgbWlzbWF0Y2hlZENvdW50ID0gc3RhdGUuY29uZmVyZW5jZUNsYXVzZXMuZmlsdGVyKFxuICAgICAgKGMpID0+IGMuY2hvaWNlID09PSAnbWlzbWF0Y2hlZCdcbiAgICApLmxlbmd0aDtcbiAgICBjb25zdCBoYXNSaXNrID0gYWN0aXZlQm90dGxlbmVja3MubGVuZ3RoID4gMCB8fCBtaXNtYXRjaGVkQ291bnQgPiAwO1xuXG4gICAgdGhpcy5idG5BZHZhbmNlLmNsYXNzTGlzdC50b2dnbGUoJ2NhdXRpb24nLCBoYXNSaXNrKTtcbiAgICBpZiAoaXNDb25mZXJlbmNlKSB7XG4gICAgICB0aGlzLmJ0bkFkdmFuY2VMYWJlbC50ZXh0Q29udGVudCA9IFwiU2VuZCB0byBQcmVzaWRlbnQncyBEZXNrXCI7XG4gICAgICB0aGlzLmJ0bkFkdmFuY2VTdWIudGV4dENvbnRlbnQgPVxuICAgICAgICBtaXNtYXRjaGVkQ291bnQgPiAwXG4gICAgICAgICAgPyBgXHUyNkEwICR7bWlzbWF0Y2hlZENvdW50fSB0ZXh0IG1pc21hdGNoKGVzKSB3aWxsIHN0YWxsIWBcbiAgICAgICAgICA6IHN0YXRlLnllYXMgPj0gc3RhdGUubmVlZGVkWWVhc1xuICAgICAgICAgICAgPyAnSWRlbnRpY2FsIHRleHQgcmVhZHkgXHUyMDE0IHNpZ24gaW50byBsYXchJ1xuICAgICAgICAgICAgOiBgTmVlZCAke3N0YXRlLm5lZWRlZFllYXMgLSBzdGF0ZS55ZWFzfSBtb3JlIFllYShzKWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuQWR2YW5jZUxhYmVsLnRleHRDb250ZW50ID0gJ0NhbGwgQ29tbWl0dGVlIFZvdGUnO1xuICAgICAgdGhpcy5idG5BZHZhbmNlU3ViLnRleHRDb250ZW50ID1cbiAgICAgICAgYWN0aXZlQm90dGxlbmVja3MubGVuZ3RoID4gMFxuICAgICAgICAgID8gJ1x1MjZBMCBBY3RpdmUgUmVkIFRhcGUgd2lsbCBzdGFsbCBiaWxsISdcbiAgICAgICAgICA6IHN0YXRlLnllYXMgPj0gc3RhdGUubmVlZGVkWWVhc1xuICAgICAgICAgICAgPyAnTWFqb3JpdHkgcmVhY2hlZCBcdTIwMTQgYWR2YW5jZSBiaWxsISdcbiAgICAgICAgICAgIDogYE5lZWQgJHtzdGF0ZS5uZWVkZWRZZWFzIC0gc3RhdGUueWVhc30gbW9yZSBZZWEocylgO1xuICAgIH1cblxuICAgIC8vIEVtZXJnZW5jeSB0YWN0aWNzIGJ1dHRvbnNcbiAgICB0aGlzLmJ0blRhY3RpY1NwZWVjaC5kaXNhYmxlZCA9IHN0YXRlLnRhY3RpY3NVc2VkLnNwZWVjaDtcbiAgICB0aGlzLmJ0blRhY3RpY1N0b3JlLmRpc2FibGVkID0gc3RhdGUudGFjdGljc1VzZWQuc3RvcmU7XG4gICAgdGhpcy5idG5UYWN0aWNSaWRlci5kaXNhYmxlZCA9IHN0YXRlLnRhY3RpY3NVc2VkLnJpZGVyO1xuXG4gICAgLy8gUmVidWlsZCBjaGFtYmVyIGJvZHkgb25seSB3aGVuIGludGVyYWN0aXZlIHN0YXRlIGNoYW5nZXMgKGF2b2lkcyBmbGlja2VyIG9uIHRpbWVyIHRpY2tzKVxuICAgIGNvbnN0IHN0cnVjdHVyZUtleSA9IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgIHN0YWdlOiBzdGF0ZS5zdGFnZUluZGV4LFxuICAgICAgYXJnOiBzdGF0ZS5hY3RpdmVBcmd1bWVudD8uYW1lbmRtZW50VGl0bGUgPz8gbnVsbCxcbiAgICAgIGFtZW5kczogc3RhdGUuYW1lbmRtZW50cy5tYXAoKGEpID0+IGEudXNlZCksXG4gICAgICBjb25mOiBzdGF0ZS5jb25mZXJlbmNlQ2xhdXNlcy5tYXAoKGMpID0+IGMuY2hvaWNlKSxcbiAgICB9KTtcblxuICAgIGlmIChzdHJ1Y3R1cmVLZXkgIT09IHRoaXMubGFzdFN0cnVjdHVyZUtleSkge1xuICAgICAgdGhpcy5sYXN0U3RydWN0dXJlS2V5ID0gc3RydWN0dXJlS2V5O1xuICAgICAgdGhpcy5yZW5kZXJDaGFtYmVyQm9keShzdGF0ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaGFtYmVyQm9keShzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICAvLyAxLiBDb250cm92ZXJzaWFsIEFtZW5kbWVudCBBcmd1bWVudCAtPiBDb21wcm9taXNlIFByZXNzdXJlIHBhbmVsXG4gICAgaWYgKHN0YXRlLmFjdGl2ZUFyZ3VtZW50KSB7XG4gICAgICBjb25zdCBhcmcgPSBzdGF0ZS5hY3RpdmVBcmd1bWVudDtcbiAgICAgIHRoaXMuY2hhbWJlckJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXJndW1lbnQtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImFyZ3VtZW50LWNvcHlcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhcmd1bWVudC10aXRsZVwiPlx1RDgzRFx1REQyNSBGbG9vciBBcmd1bWVudDogJHthcmcuYW1lbmRtZW50VGl0bGV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXJndW1lbnQtZGVzY1wiPiR7YXJnLnByb21wdH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLWNvbXByb21pc2VcIiBpZD1cImJ0bi1jb21wcm9taXNlXCI+XG4gICAgICAgICAgICBBcHBseSBDb21wcm9taXNlIFByZXNzdXJlPGJyPlxuICAgICAgICAgICAgPHNtYWxsPlRyYWRlIC0ke2FyZy5wZXJrQ29zdH0lIFBlcmtzIFx1MjE5MiArJHthcmcuYm9udXNZZWFzfSBTdHViYm9ybiBZZWFzPC9zbWFsbD5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb21wcm9taXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmVuZ2luZS5hcHBseUNvbXByb21pc2UoKTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIEJpY2FtZXJhbCBDb25mZXJlbmNlIENvbW1pdHRlZSBSZWNvbmNpbGlhdGlvbiBQYW5lbFxuICAgIGlmIChzdGF0ZS5jb25mZXJlbmNlQ2xhdXNlcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCByb3dzSHRtbCA9IHN0YXRlLmNvbmZlcmVuY2VDbGF1c2VzXG4gICAgICAgIC5tYXAoKGMpID0+IHtcbiAgICAgICAgICBjb25zdCBtYXRjaGVkID0gYy5jaG9pY2UgIT09ICdtaXNtYXRjaGVkJztcbiAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmYtcm93ICR7bWF0Y2hlZCA/ICdtYXRjaGVkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uZi1zZWNcIj4ke2Muc2VjdGlvbn08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmYtdmVyXCI+PHN0cm9uZz5Ib3VzZTo8L3N0cm9uZz4gJHtjLmhvdXNlVGV4dH08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmYtdmVyXCI+PHN0cm9uZz5TZW5hdGU6PC9zdHJvbmc+ICR7Yy5zZW5hdGVUZXh0fTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uZi1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNvbmYtYnRuICR7Yy5jaG9pY2UgPT09ICdob3VzZScgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1jaWQ9XCIke2MuaWR9XCIgZGF0YS1jaG9pY2U9XCJob3VzZVwiPkhvdXNlPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNvbmYtYnRuIHByaW1hcnkgJHtjLmNob2ljZSA9PT0gJ2NvbXByb21pc2UnID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtY2lkPVwiJHtjLmlkfVwiIGRhdGEtY2hvaWNlPVwiY29tcHJvbWlzZVwiPlJlY29uY2lsZTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjb25mLWJ0biAke2MuY2hvaWNlID09PSAnc2VuYXRlJyA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWNpZD1cIiR7Yy5pZH1cIiBkYXRhLWNob2ljZT1cInNlbmF0ZVwiPlNlbmF0ZTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29uZi1zdGF0dXMgJHttYXRjaGVkID8gJ29rJyA6ICdkaWZmJ31cIj4ke21hdGNoZWQgPyAnTUFUQ0hFRCcgOiAnRElGRkVSUyd9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIGA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgdGhpcy5jaGFtYmVyQm9keS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImNvbmZlcmVuY2UtZ3JpZFwiPiR7cm93c0h0bWx9PC9kaXY+YDtcbiAgICAgIHRoaXMuY2hhbWJlckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5jb25mLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICBjb25zdCBjaWQgPSBidG4uZGF0YXNldC5jaWQhO1xuICAgICAgICAgIGNvbnN0IGNob2ljZSA9IGJ0bi5kYXRhc2V0LmNob2ljZSBhcyAnaG91c2UnIHwgJ3NlbmF0ZScgfCAnY29tcHJvbWlzZSc7XG4gICAgICAgICAgdGhpcy5lbmdpbmUucmVjb25jaWxlQ2xhdXNlKGNpZCwgY2hvaWNlKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAzLiBUYXJnZXRlZCBBbWVuZG1lbnQgQ2FyZHNcbiAgICBjb25zdCBjYXJkc0h0bWwgPSBzdGF0ZS5hbWVuZG1lbnRzXG4gICAgICAubWFwKChhKSA9PiB7XG4gICAgICAgIGNvbnN0IGNscyA9IFtcbiAgICAgICAgICAnYW1lbmQtY2FyZCcsXG4gICAgICAgICAgYS5jb250cm92ZXJzaWFsID8gJ2NvbnRyb3ZlcnNpYWwnIDogJycsXG4gICAgICAgICAgYS5jbGVhcnNCb3R0bGVuZWNrSWQgPyAnY2xlYXJzLXRhcGUnIDogJycsXG4gICAgICAgIF1cbiAgICAgICAgICAuZmlsdGVyKEJvb2xlYW4pXG4gICAgICAgICAgLmpvaW4oJyAnKTtcblxuICAgICAgICBjb25zdCB0YWdzOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgICBpZiAoYS55ZWFzRGVsdGEgPiAwKSB0YWdzLnB1c2goYDxzcGFuIGNsYXNzPVwidGFnIHRhZy15ZWFcIj4rJHthLnllYXNEZWx0YX0gWWVhczwvc3Bhbj5gKTtcbiAgICAgICAgaWYgKGEuY2xlYXJzQm90dGxlbmVja0lkKSB0YWdzLnB1c2goYDxzcGFuIGNsYXNzPVwidGFnIHRhZy10YXBlXCI+Q2xlYXJzIFJlZCBUYXBlPC9zcGFuPmApO1xuICAgICAgICBpZiAoYS5jb250cm92ZXJzaWFsKSB0YWdzLnB1c2goYDxzcGFuIGNsYXNzPVwidGFnIHRhZy1yaXNrXCI+XHUyNkEwIENvbnRyb3ZlcnNpYWw8L3NwYW4+YCk7XG4gICAgICAgIGlmIChhLnBlcmtEZWx0YSA8IDApIHRhZ3MucHVzaChgPHNwYW4gY2xhc3M9XCJ0YWcgdGFnLXBlcmtcIj4ke2EucGVya0RlbHRhfSUgUGVya3M8L3NwYW4+YCk7XG5cbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiJHtjbHN9XCIgZGF0YS1haWQ9XCIke2EuaWR9XCIgJHthLnVzZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC10aXRsZVwiPiR7YS51c2VkID8gJ1x1MjcxMyAnIDogJyd9JHthLnRpdGxlfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtZGVzY1wiPiR7YS5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRhZ3NcIj4ke3RhZ3Muam9pbignJyl9PC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5jaGFtYmVyQm9keS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImNhcmRzLWdyaWRcIj4ke2NhcmRzSHRtbH08L2Rpdj5gO1xuICAgIHRoaXMuY2hhbWJlckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5hbWVuZC1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuZW5naW5lLmFwcGx5QW1lbmRtZW50KGJ0bi5kYXRhc2V0LmFpZCEpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdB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Q2hDO0FBQ0EsMEJBQXNCLFFBQVE7QUFHOUIsZUFBVyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQzdELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sT0FBTyxZQUFZO0FBQUEsTUFDNUI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQU8sS0FBSyxFQUFFO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sZUFBTyxNQUFNO0FBQUEsTUFDZjtBQUFBLE1BQ0EsU0FBUztBQUNQLGVBQU8sT0FBTztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxRQUFRO0FBQ04sZUFBTyxNQUFNO0FBQUEsTUFDZjtBQUFBLE1BQ0EsVUFBVTtBQUNSLGVBQU8sUUFBUTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxlQUFlLElBQVk7QUFDekIsZUFBTyxlQUFlLEVBQUU7QUFBQSxNQUMxQjtBQUFBLE1BQ0Esa0JBQWtCO0FBQ2hCLGVBQU8sZ0JBQWdCO0FBQUEsTUFDekI7QUFBQSxNQUNBLGdCQUFnQixVQUFrQixRQUEyQztBQUMzRSxlQUFPLGdCQUFnQixVQUFVLE1BQU07QUFBQSxNQUN6QztBQUFBLE1BQ0EsaUJBQWlCO0FBQ2YsZUFBTyxlQUFlO0FBQUEsTUFDeEI7QUFBQSxNQUNBLGFBQWEsUUFBMkI7QUFDdEMsZUFBTyxhQUFhLE1BQU07QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJsb2FkZWQiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

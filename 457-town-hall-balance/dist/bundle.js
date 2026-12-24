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

  // ../tmp/pf-build-phaser-shim-22SVR5/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-22SVR5/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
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
  var CivicAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "town_hall_balance_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async initAndUnlock() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm: "assets/audio/bgm_town_hall.mp3",
          dial: "assets/audio/sfx_dial.wav",
          lock_budget: "assets/audio/sfx_lock_budget.wav",
          bubble: "assets/audio/sfx_bubble.wav",
          warning: "assets/audio/sfx_warning.wav",
          winter: "assets/audio/sfx_winter.wav",
          crisis: "assets/audio/sfx_crisis.wav",
          unlock: "assets/audio/sfx_unlock.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.manager.playSfx(key, {
        rate,
        jitter: key === "dial" || key === "bubble" ? 0.06 : 0,
        minGapMs: key === "dial" ? 65 : 120
      });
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
  var civicAudio = new CivicAudio();

  // src/scenes/CityScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/simulation.ts
  var DEPARTMENTS = [
    {
      id: "schools",
      name: "Public Schools",
      shortName: "Schools",
      color: "#f59e0b",
      baseNeed: 10,
      description: "Drives family growth, student outcomes, and unlocks State Education Grant bonuses.",
      underfundWarning: "Crowded classrooms hurt approval and slow city growth.",
      spriteKey: "building_school"
    },
    {
      id: "transit",
      name: "Transit Hub",
      shortName: "Transit",
      color: "#0ea5e9",
      baseNeed: 6.5,
      description: "Keeps commuters moving and boosts downtown retail sales tax revenue.",
      underfundWarning: "Bus delays cool downtown retail and frustrate commuters.",
      spriteKey: "building_transit"
    },
    {
      id: "fireEms",
      name: "Fire & EMS",
      shortName: "Fire/EMS",
      color: "#ef4444",
      baseNeed: 6,
      description: "Fast emergency response lowers damage from winter storms and civic crises.",
      underfundWarning: "Slow response times make emergencies far more costly.",
      spriteKey: "building_fire_ems"
    },
    {
      id: "libraries",
      name: "Public Libraries",
      shortName: "Libraries",
      color: "#8b5cf6",
      baseNeed: 3.5,
      description: "Affordable community anchor that lifts morale and softens tax frustration.",
      underfundWarning: "Shorter hours upset families, seniors, and students.",
      spriteKey: "building_library"
    },
    {
      id: "waterPipes",
      name: "Water Pipes",
      shortName: "Water",
      color: "#14b8a6",
      baseNeed: 5.5,
      description: "Maintains aging water mains and filtration to prevent costly pipe bursts.",
      underfundWarning: "Underfunding triggers expensive pipe bursts next year!",
      spriteKey: "building_water_works"
    }
  ];
  var POLICIES = [
    {
      id: "greenInitiatives",
      name: "Green Initiatives",
      unlockYear: 2,
      unlockPop: 46500,
      description: "Weatherizes civic buildings & adds solar microgrids: -35% Winter Storm costs, +$1.8M/yr Green State Grant, +3 approval/yr. Upkeep: $1.2M/yr.",
      annualCost: 1.2
    },
    {
      id: "megaprojectGrants",
      name: "Megaproject Grants",
      unlockYear: 3,
      unlockPop: 49500,
      description: "Unlocks +$4.5M/yr in matching State Infrastructure Grants whenever Public Schools and Transit are funded at 85%+.",
      annualCost: 0.8
    },
    {
      id: "austerityMeasures",
      name: "Austerity Measures",
      unlockYear: 2,
      unlockPop: 45e3,
      description: "Emergency belt-tightening: cuts department baseline needs by 12% to balance tight budgets, at the cost of -5 approval/yr and slower growth.",
      annualCost: 0
    }
  ];
  var EMERGENCY_POOL = [
    {
      id: "bridge_crack",
      title: "Riverfront Bridge Fracture",
      description: "Inspectors found a structural crack on the commuter bridge. Immediate shoring is required to keep buses and trucks rolling.",
      cost: 4.2,
      affectedDept: "transit",
      approvalPenaltyIfCut: 9
    },
    {
      id: "grid_transformer",
      title: "Substation Transformer Failure",
      description: "A peak-load surge knocked out a downtown electrical transformer, threatening school heating and streetlights.",
      cost: 3.8,
      affectedDept: "fireEms",
      approvalPenaltyIfCut: 8
    },
    {
      id: "flu_surge",
      title: "Winter EMS & Clinic Surge",
      description: "A regional flu wave spiked ambulance calls across town, straining Fire/EMS overtime and medical supplies.",
      cost: 3.5,
      affectedDept: "fireEms",
      approvalPenaltyIfCut: 9
    },
    {
      id: "roof_storm",
      title: "Civic Roof Wind Damage",
      description: "High gusts tore tiles off the Public Library and Elementary wings, needing rapid waterproofing before rain arrives.",
      cost: 3.2,
      affectedDept: "libraries",
      approvalPenaltyIfCut: 7
    },
    {
      id: "main_valve",
      title: "Pumping Station Valve Rupture",
      description: "A high-pressure main valve failed at the Water Works, requiring overnight replacement crews.",
      cost: 4.5,
      affectedDept: "waterPipes",
      approvalPenaltyIfCut: 10
    }
  ];
  function round1(n) {
    return Math.round(n * 10) / 10;
  }
  function getWinterForecast(year) {
    if (year === 1) return { severity: "mild", baseCost: 0 };
    if (year % 2 === 0) {
      const cost = round1(2.2 + Math.min(year, 10) * 0.45);
      return { severity: year >= 4 ? "severe" : "moderate", baseCost: cost };
    }
    return { severity: "moderate", baseCost: round1(1 + year * 0.15) };
  }
  function createInitialState(bestScore = 0) {
    const winter = getWinterForecast(1);
    return {
      screen: "title",
      year: 1,
      maxYears: 8,
      endlessMode: false,
      population: 45e3,
      approval: 72,
      reserves: 6,
      propertyTaxRate: 1.4,
      salesTaxRate: 4,
      allocations: {
        schools: 10,
        transit: 6.5,
        fireEms: 6,
        libraries: 3.5,
        waterPipes: 5.5
      },
      activePolicies: {
        greenInitiatives: false,
        megaprojectGrants: false,
        austerityMeasures: false
      },
      unlockedPolicies: {
        greenInitiatives: false,
        megaprojectGrants: false,
        austerityMeasures: false
      },
      debtYearsRemaining: 0,
      debtAnnualPayment: 0,
      winterSeverity: winter.severity,
      winterBaseCost: winter.baseCost,
      pipeUnderfundCarryover: 0,
      pipeBurstActive: false,
      pendingEmergency: null,
      lastReport: null,
      score: 0,
      bestScore,
      selectedDept: null,
      gameOverReason: ""
    };
  }
  function computeMetrics(state2) {
    const popScale = state2.population / 45e3;
    const austerityFactor = state2.activePolicies.austerityMeasures ? 0.88 : 1;
    const departmentNeeds = {
      schools: round1(10 * popScale * austerityFactor),
      transit: round1(6.5 * popScale * austerityFactor),
      fireEms: round1(6 * popScale * austerityFactor),
      libraries: round1(3.5 * popScale * austerityFactor),
      waterPipes: round1(5.5 * popScale * austerityFactor)
    };
    const departmentRatios = {};
    const departmentHealth = {};
    for (const dept of DEPARTMENTS) {
      const need = Math.max(0.5, departmentNeeds[dept.id]);
      const ratio = state2.allocations[dept.id] / need;
      departmentRatios[dept.id] = ratio;
      if (ratio >= 0.9) {
        departmentHealth[dept.id] = "healthy";
      } else if (ratio >= 0.65) {
        departmentHealth[dept.id] = "strained";
      } else {
        departmentHealth[dept.id] = "critical";
      }
    }
    let retailMultiplier = 1;
    if (state2.salesTaxRate > 5) {
      retailMultiplier -= (state2.salesTaxRate - 5) * 0.065;
    } else if (state2.salesTaxRate <= 3) {
      retailMultiplier += (3 - state2.salesTaxRate) * 0.03;
    }
    retailMultiplier += Math.max(-0.1, Math.min(0.12, (departmentRatios.transit - 0.85) * 0.3));
    retailMultiplier = Math.max(0.62, Math.min(1.18, retailMultiplier));
    const propertyTaxRevenue = round1(state2.propertyTaxRate * 13.8 * popScale);
    const salesTaxRevenue = round1(state2.salesTaxRate * 2.25 * popScale * retailMultiplier);
    let stateGrantsRevenue = 4.8 + (state2.year - 1) * 0.25;
    if (departmentRatios.schools >= 0.95) stateGrantsRevenue += 1.2;
    if (departmentRatios.libraries >= 0.9) stateGrantsRevenue += 0.5;
    if (state2.activePolicies.greenInitiatives) stateGrantsRevenue += 1.8;
    if (state2.activePolicies.megaprojectGrants && departmentRatios.schools >= 0.85 && departmentRatios.transit >= 0.85) {
      stateGrantsRevenue += 4.5;
    }
    stateGrantsRevenue = round1(stateGrantsRevenue);
    const totalRevenue = round1(propertyTaxRevenue + salesTaxRevenue + stateGrantsRevenue);
    const departmentSpending = round1(
      state2.allocations.schools + state2.allocations.transit + state2.allocations.fireEms + state2.allocations.libraries + state2.allocations.waterPipes
    );
    let winterSurgeCost = state2.winterBaseCost;
    if (state2.activePolicies.greenInitiatives) winterSurgeCost *= 0.65;
    if (departmentRatios.fireEms >= 1) winterSurgeCost *= 0.9;
    winterSurgeCost = round1(winterSurgeCost);
    const debtServiceCost = state2.debtYearsRemaining > 0 ? round1(state2.debtAnnualPayment) : 0;
    let policyUpkeepCost = 0;
    for (const p of POLICIES) {
      if (state2.activePolicies[p.id]) policyUpkeepCost += p.annualCost;
    }
    policyUpkeepCost = round1(policyUpkeepCost);
    const totalSpending = round1(departmentSpending + winterSurgeCost + debtServiceCost + policyUpkeepCost);
    const balance = round1(totalRevenue - totalSpending);
    const isBalanced = balance >= -1e-3;
    let waterBurstRisk = 0;
    if (departmentRatios.waterPipes < 0.85) {
      waterBurstRisk = Math.min(100, Math.round((0.85 - departmentRatios.waterPipes) * 210));
    }
    let approvalDelta = 0;
    for (const dept of DEPARTMENTS) {
      const r = departmentRatios[dept.id];
      const weight = dept.id === "schools" ? 1.3 : dept.id === "libraries" ? 1.15 : 1;
      if (r >= 1.05) approvalDelta += 2.2 * weight;
      else if (r >= 0.9) approvalDelta += 0.9 * weight;
      else if (r >= 0.7) approvalDelta -= 2 * weight;
      else approvalDelta -= 5.2 * weight;
    }
    if (state2.propertyTaxRate > 1.8) {
      approvalDelta -= (state2.propertyTaxRate - 1.8) * 9;
    } else if (state2.propertyTaxRate <= 1.2) {
      approvalDelta += (1.2 - state2.propertyTaxRate) * 4;
    }
    if (state2.salesTaxRate > 5) {
      approvalDelta -= (state2.salesTaxRate - 5) * 3.4;
    } else if (state2.salesTaxRate <= 3) {
      approvalDelta += (3 - state2.salesTaxRate) * 1.4;
    }
    if (state2.activePolicies.greenInitiatives) approvalDelta += 3;
    if (state2.activePolicies.austerityMeasures) approvalDelta -= 5;
    const projectedApprovalDelta = Math.round(approvalDelta);
    return {
      propertyTaxRevenue,
      salesTaxRevenue,
      stateGrantsRevenue,
      totalRevenue,
      departmentSpending,
      winterSurgeCost,
      debtServiceCost,
      policyUpkeepCost,
      totalSpending,
      balance,
      isBalanced,
      retailMultiplier,
      departmentNeeds,
      departmentRatios,
      departmentHealth,
      projectedApprovalDelta,
      waterBurstRisk
    };
  }
  function getResidentBubbleForChange(kind, state2, metrics) {
    if (kind === "property") {
      if (state2.propertyTaxRate >= 2.1) {
        return { target: "residential", text: "Whoa! High property taxes are squeezing homeowners!", tone: "bad" };
      }
      if (state2.propertyTaxRate <= 1.1) {
        return { target: "residential", text: "Low property taxes! Great time to settle down here.", tone: "good" };
      }
      return { target: "residential", text: "Fair property tax rate\u2014keep our services strong!", tone: "good" };
    }
    if (kind === "sales") {
      if (state2.salesTaxRate >= 6.5) {
        return { target: "residential", text: "Spiking sales tax hurts families & cools downtown shops!", tone: "bad" };
      }
      if (state2.salesTaxRate >= 5.5) {
        return { target: "transit", text: "Downtown retail is slowing down from that sales tax.", tone: "warn" };
      }
      if (state2.salesTaxRate <= 3) {
        return { target: "residential", text: "Affordable sales tax! Downtown caf\xE9s are bustling!", tone: "good" };
      }
      return { target: "townHall", text: "Sales tax looks steady for local merchants.", tone: "good" };
    }
    const health = metrics.departmentHealth[kind];
    const messages = {
      schools: {
        healthy: "Our classrooms are thriving\u2014new supplies and teachers!",
        strained: "Class sizes are creeping up at the public school.",
        critical: "Schools are severely underfunded! Parents are speaking out!"
      },
      transit: {
        healthy: "Buses and trams run right on time\u2014downtown is booming!",
        strained: "Commuters are waiting longer at the Transit Hub.",
        critical: "Transit routes slashed! Workers can barely reach downtown!"
      },
      fireEms: {
        healthy: "Fire & EMS crews are fully staffed and ready!",
        strained: "Firehouse equipment needs funding before winter hits.",
        critical: "Response times are dangerously slow! Fund Fire & EMS!"
      },
      libraries: {
        healthy: "Story hour and study rooms are packed at the Library!",
        strained: "The Public Library had to trim weekend hours.",
        critical: "Library shelves are bare\u2014residents miss their community hub!"
      },
      waterPipes: {
        healthy: "Water pressure is spotless and mains are well-maintained.",
        strained: "Old pipes are creaking\u2014watch out for winter bursts!",
        critical: "Warning! Underfunded water pipes will burst next year!"
      }
    };
    const tone = health === "healthy" ? "good" : health === "strained" ? "warn" : "bad";
    return { target: kind, text: messages[kind][health], tone };
  }
  function advanceFiscalYear(state2) {
    const metrics = computeMetrics(state2);
    const highlights = [];
    state2.reserves = round1(state2.reserves + metrics.balance);
    if (metrics.balance > 0.2) {
      highlights.push(`Added +$${metrics.balance.toFixed(1)}M surplus to City Reserves.`);
    } else {
      highlights.push(`Passed a razor-sharp balanced zero-deficit budget!`);
    }
    let pipeBurstOccurred = false;
    let pipeBurstCost = 0;
    if (state2.pipeUnderfundCarryover >= 35) {
      pipeBurstOccurred = true;
      pipeBurstCost = round1(3.2 + state2.pipeUnderfundCarryover / 100 * 3.4);
      state2.reserves = round1(state2.reserves - pipeBurstCost);
      highlights.push(`WATER MAIN BURST! Last year's underfunding cost $${pipeBurstCost.toFixed(1)}M in emergency repairs.`);
    }
    state2.pipeBurstActive = pipeBurstOccurred;
    state2.pipeUnderfundCarryover = metrics.waterBurstRisk;
    if (metrics.waterBurstRisk >= 35) {
      highlights.push(`Warning: Aging water pipes are underfunded (${metrics.waterBurstRisk}% burst risk next year!).`);
    }
    if (metrics.winterSurgeCost > 0) {
      highlights.push(
        `Winter heating & snowplows cost $${metrics.winterSurgeCost.toFixed(1)}M${state2.activePolicies.greenInitiatives ? " (reduced by Green Initiatives!)" : "."}`
      );
    }
    if (state2.salesTaxRate >= 6) {
      highlights.push(`High sales tax (${state2.salesTaxRate.toFixed(1)}%) cooled downtown retail to ${Math.round(metrics.retailMultiplier * 100)}%.`);
    }
    let approvalDelta = metrics.projectedApprovalDelta;
    if (pipeBurstOccurred) approvalDelta -= 7;
    state2.approval = Math.max(0, Math.min(100, Math.round(state2.approval + approvalDelta)));
    const growthRate = 0.025 + (metrics.departmentRatios.schools - 0.85) * 0.04 + (metrics.retailMultiplier - 1) * 0.05 - Math.max(0, state2.propertyTaxRate - 1.9) * 0.025 - (state2.activePolicies.austerityMeasures ? 0.018 : 0);
    const popDelta = Math.round(state2.population * Math.max(-0.04, Math.min(0.08, growthRate)));
    state2.population = Math.max(25e3, state2.population + popDelta);
    if (state2.debtYearsRemaining > 0) {
      state2.debtYearsRemaining -= 1;
      if (state2.debtYearsRemaining === 0) {
        state2.debtAnnualPayment = 0;
        highlights.push("Emergency municipal bond fully paid off!");
      }
    }
    const yearPoints = Math.round(
      state2.approval * 12 + state2.population / 1e3 * 15 + Math.max(0, state2.reserves) * 20 - (pipeBurstOccurred ? 180 : 0)
    );
    state2.score += Math.max(100, yearPoints);
    if (state2.score > state2.bestScore) {
      state2.bestScore = state2.score;
    }
    const finishedYear = state2.year;
    state2.year += 1;
    const newPoliciesUnlocked = [];
    for (const p of POLICIES) {
      if (!state2.unlockedPolicies[p.id]) {
        const meetsYearAndPop = state2.year >= p.unlockYear && state2.population >= p.unlockPop;
        const austerityFallback = p.id === "austerityMeasures" && state2.reserves < 2.5;
        if (meetsYearAndPop || austerityFallback) {
          state2.unlockedPolicies[p.id] = true;
          newPoliciesUnlocked.push(p.id);
          highlights.push(`New Council Policy Unlocked: ${p.name}!`);
        }
      }
    }
    const nextWinter = getWinterForecast(state2.year);
    state2.winterSeverity = nextWinter.severity;
    state2.winterBaseCost = nextWinter.baseCost;
    if (state2.approval < 20) {
      state2.screen = "gameover";
      state2.gameOverReason = "Approval fell below 20%. Residents voted for a recall election!";
    } else if (state2.reserves < -12) {
      state2.screen = "gameover";
      state2.gameOverReason = "City Reserves collapsed into insolvency (-$12M). The state appointed an emergency manager.";
    } else if (!state2.endlessMode && finishedYear >= state2.maxYears) {
      state2.screen = "victory";
    }
    let triggeredEmergency = null;
    if (state2.screen === "playing") {
      const shouldTrigger = finishedYear === 2 || finishedYear === 4 || finishedYear === 6 || finishedYear > 8 && finishedYear % 2 === 0;
      if (shouldTrigger) {
        const base = EMERGENCY_POOL[(finishedYear + Math.floor(state2.population / 500)) % EMERGENCY_POOL.length];
        const fireDiscount = metrics.departmentRatios.fireEms >= 0.95 ? 0.75 : 1;
        triggeredEmergency = {
          ...base,
          cost: round1(base.cost * fireDiscount)
        };
        state2.pendingEmergency = triggeredEmergency;
      }
    }
    const report = {
      year: finishedYear,
      totalRevenue: metrics.totalRevenue,
      totalSpending: metrics.totalSpending,
      surplus: metrics.balance,
      winterCost: metrics.winterSurgeCost,
      pipeBurstOccurred,
      pipeBurstCost,
      approvalDelta,
      popDelta,
      retailHealth: Math.round(metrics.retailMultiplier * 100),
      highlights,
      newPoliciesUnlocked
    };
    state2.lastReport = report;
    if (state2.screen === "playing") {
      state2.screen = "year_report";
    }
    return { report, triggeredEmergency };
  }
  function resolveEmergencyChoice(state2, choice) {
    const em = state2.pendingEmergency;
    if (!em) return "";
    let outcome = "";
    if (choice === "reserves" && state2.reserves >= em.cost) {
      state2.reserves = round1(state2.reserves - em.cost);
      state2.approval = Math.min(100, state2.approval + 3);
      outcome = `Paid $${em.cost.toFixed(1)}M from Reserves. Residents applauded your preparedness (+3% Approval)!`;
    } else if (choice === "bond") {
      const annual = round1(em.cost * 1.2 / 3);
      state2.debtAnnualPayment = round1(state2.debtAnnualPayment + annual);
      state2.debtYearsRemaining = Math.max(state2.debtYearsRemaining, 3);
      state2.approval = Math.max(0, state2.approval - 2);
      outcome = `Issued an Emergency Bond (+$${annual.toFixed(1)}M/yr debt service for 3 years).`;
    } else {
      state2.approval = Math.max(0, state2.approval - em.approvalPenaltyIfCut);
      state2.allocations[em.affectedDept] = round1(Math.max(1, state2.allocations[em.affectedDept] - 1.5));
      outcome = `Enacted emergency cuts to cover the crisis (-${em.approvalPenaltyIfCut}% Approval).`;
    }
    state2.pendingEmergency = null;
    if (state2.approval < 20) {
      state2.screen = "gameover";
      state2.gameOverReason = "Emergency cuts pushed Mayor Approval below 20%!";
    } else {
      state2.screen = "playing";
    }
    return outcome;
  }

  // src/scenes/CityScene.ts
  var WORLD_W = 2048;
  var WORLD_H = 1024;
  var BUILDING_LAYOUT = [
    { id: "townHall", spriteKey: "building_town_hall", label: "Town Hall", x: 890, y: 285, scale: 0.68 },
    { id: "waterPipes", spriteKey: "building_water_works", label: "Water Works", x: 1295, y: 345, scale: 0.64, deptId: "waterPipes" },
    { id: "schools", spriteKey: "building_school", label: "Public School", x: 465, y: 445, scale: 0.64, deptId: "schools" },
    { id: "fireEms", spriteKey: "building_fire_ems", label: "Fire & EMS", x: 1220, y: 575, scale: 0.62, deptId: "fireEms" },
    { id: "libraries", spriteKey: "building_library", label: "Public Library", x: 675, y: 600, scale: 0.62, deptId: "libraries" },
    { id: "transit", spriteKey: "building_transit", label: "Transit Hub", x: 965, y: 745, scale: 0.68, deptId: "transit" },
    { id: "residential1", spriteKey: "building_residential", label: "Westside Homes", x: 345, y: 705, scale: 0.6 },
    { id: "residential2", spriteKey: "building_residential", label: "Riverview Homes", x: 1410, y: 735, scale: 0.6 }
  ];
  var CityScene = class extends import_phaser.default.Scene {
    buildings = /* @__PURE__ */ new Map();
    bubbles = [];
    snowFlakes = [];
    waterDrops = [];
    winterTintOverlay = null;
    pipeBurstBadge = null;
    pipeBurstActive = false;
    winterActive = false;
    elapsedSec = 0;
    waterSpawnAccum = 0;
    onSelectBuilding;
    currentSelectedDept = null;
    isReady = false;
    pendingState = null;
    resizeHandler;
    constructor() {
      super({ key: "CityScene" });
    }
    setSelectCallback(cb) {
      this.onSelectBuilding = cb;
    }
    preload() {
      this.load.image("city_bg", "assets/backgrounds/city_meadow_bg.png");
      this.load.image("building_town_hall", "assets/sprites/building_town_hall.png");
      this.load.image("building_school", "assets/sprites/building_school.png");
      this.load.image("building_transit", "assets/sprites/building_transit.png");
      this.load.image("building_fire_ems", "assets/sprites/building_fire_ems.png");
      this.load.image("building_library", "assets/sprites/building_library.png");
      this.load.image("building_water_works", "assets/sprites/building_water_works.png");
      this.load.image("building_residential", "assets/sprites/building_residential.png");
    }
    create() {
      this.buildings.clear();
      this.bubbles = [];
      this.snowFlakes = [];
      this.waterDrops = [];
      this.elapsedSec = 0;
      this.waterSpawnAccum = 0;
      this.currentSelectedDept = null;
      this.isReady = true;
      this.cameras.main.setBackgroundColor("#5ca949");
      this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
      const bg = this.add.image(WORLD_W / 2, WORLD_H / 2, "city_bg");
      bg.setOrigin(0.5, 0.5);
      bg.setDepth(0);
      this.winterTintOverlay = this.add.rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 13363455, 0).setDepth(500);
      const sorted = [...BUILDING_LAYOUT].sort((a, b) => a.y - b.y);
      for (const b of sorted) {
        const ringGfx = this.add.graphics().setDepth(b.y - 10);
        const sprite = this.add.image(b.x, b.y, b.spriteKey);
        sprite.setOrigin(0.5, 0.72);
        sprite.setScale(b.scale);
        sprite.setDepth(b.y);
        if (b.deptId) {
          sprite.setInteractive({ useHandCursor: true });
          sprite.on("pointerdown", () => {
            this.onSelectBuilding?.(b.deptId);
            this.pulseBuilding(b.id);
          });
          sprite.on("pointerover", () => {
            this.tweens.add({
              targets: sprite,
              scale: b.scale * 1.05,
              duration: 110,
              ease: "Quad.easeOut"
            });
          });
          sprite.on("pointerout", () => {
            this.tweens.add({
              targets: sprite,
              scale: b.scale,
              duration: 130,
              ease: "Quad.easeOut"
            });
          });
        }
        const labelBg = this.add.graphics().setDepth(b.y + 40);
        const labelText = this.add.text(b.x, b.y + 40, b.label, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: "18px",
          fontStyle: "bold",
          color: "#fffdf7"
        }).setOrigin(0.5, 0.5).setDepth(b.y + 41);
        const visual = {
          placement: b,
          sprite,
          ringGfx,
          labelBg,
          labelText,
          health: "healthy",
          baseScale: b.scale
        };
        this.buildings.set(b.id, visual);
        this.drawLabelPill(visual);
      }
      this.createPipeBurstBadge();
      for (let i = 0; i < 42; i++) {
        const flake = this.add.circle(
          import_phaser.default.Math.Between(0, WORLD_W),
          import_phaser.default.Math.Between(0, WORLD_H),
          import_phaser.default.Math.Between(3, 6),
          16777215,
          0.85
        ).setDepth(650).setVisible(false);
        this.snowFlakes.push({
          gfx: flake,
          vx: import_phaser.default.Math.FloatBetween(-45, -15),
          vy: import_phaser.default.Math.FloatBetween(65, 130)
        });
      }
      this.updateCameraLayout();
      this.resizeHandler = () => this.updateCameraLayout();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.isReady = false;
      });
      if (this.pendingState) {
        this.syncState(this.pendingState.state, this.pendingState.metrics);
        this.pendingState = null;
      }
    }
    createPipeBurstBadge() {
      const water = this.buildings.get("waterPipes");
      const bx = water ? water.placement.x - 85 : 1210;
      const by = water ? water.placement.y + 42 : 387;
      const container = this.add.container(bx, by).setDepth(700).setVisible(false);
      const bg = this.add.graphics();
      bg.fillStyle(14427686, 0.96);
      bg.lineStyle(3, 16777215, 1);
      bg.fillRoundedRect(-86, -22, 172, 44, 14);
      bg.strokeRoundedRect(-86, -22, 172, 44, 14);
      const txt = this.add.text(0, 0, "PIPE BURST!", {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: "22px",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5);
      container.add([bg, txt]);
      this.pipeBurstBadge = container;
    }
    updateCameraLayout() {
      if (!this.cameras?.main) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const coverZoom = Math.max(vw / WORLD_W, vh / WORLD_H);
      const panelWidth = vw > 900 ? 390 : vw > 640 ? 330 : 0;
      const usableW = Math.max(320, vw - panelWidth);
      const usableH = Math.max(260, vh - 56);
      const fitZoom = Math.min(usableW / 1280, usableH / 760);
      const zoom = Math.max(coverZoom, Math.min(1.05, fitZoom));
      this.cameras.main.setZoom(zoom);
      const offsetWorldX = panelWidth * 0.48 / zoom;
      this.cameras.main.centerOn(865 + offsetWorldX, 515);
    }
    syncState(state2, metrics) {
      if (!this.isReady) {
        this.pendingState = { state: state2, metrics };
        return;
      }
      this.currentSelectedDept = state2.selectedDept;
      this.pipeBurstActive = state2.pipeBurstActive;
      this.winterActive = state2.winterSeverity === "severe" || state2.winterSeverity === "moderate" && state2.year > 1;
      for (const dept of DEPARTMENTS) {
        const v = this.buildings.get(dept.id);
        if (v) {
          v.health = metrics.departmentHealth[dept.id];
          this.drawLabelPill(v);
        }
      }
      const th = this.buildings.get("townHall");
      if (th) {
        th.health = state2.approval >= 65 ? "healthy" : state2.approval >= 42 ? "strained" : "critical";
        this.drawLabelPill(th);
      }
      const resHealth = state2.salesTaxRate >= 6.5 || state2.propertyTaxRate >= 2.2 || state2.approval < 42 ? "critical" : state2.salesTaxRate >= 5.5 || state2.propertyTaxRate >= 1.9 || state2.approval < 62 ? "strained" : "healthy";
      for (const key of ["residential1", "residential2"]) {
        const rv = this.buildings.get(key);
        if (rv) {
          rv.health = resHealth;
          this.drawLabelPill(rv);
        }
      }
      if (this.pipeBurstBadge) {
        this.pipeBurstBadge.setVisible(this.pipeBurstActive);
      }
      if (this.winterTintOverlay) {
        const targetAlpha = state2.winterSeverity === "severe" ? 0.22 : state2.winterSeverity === "moderate" && state2.year > 1 ? 0.1 : 0;
        this.tweens.add({
          targets: this.winterTintOverlay,
          alpha: targetAlpha,
          duration: 400
        });
      }
      for (const f of this.snowFlakes) {
        f.gfx.setVisible(this.winterActive);
      }
    }
    drawLabelPill(v) {
      const g = v.labelBg;
      g.clear();
      const padX = 14;
      const w = Math.max(106, v.labelText.width + padX * 2 + 12);
      const h = 30;
      const cx = v.placement.x;
      const cy = v.placement.y + 42;
      const isSelected = Boolean(v.placement.deptId && v.placement.deptId === this.currentSelectedDept);
      const borderCol = isSelected ? 16436245 : 1451069;
      const dotCol = v.health === "healthy" ? 2278750 : v.health === "strained" ? 16096779 : 15680580;
      g.fillStyle(1451069, 0.9);
      g.lineStyle(isSelected ? 3 : 2, borderCol, 1);
      g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);
      g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);
      g.fillStyle(dotCol, 1);
      g.fillCircle(cx - w / 2 + 13, cy, 5.5);
      v.labelText.setPosition(cx + 6, cy);
    }
    pulseBuilding(id) {
      const v = this.buildings.get(id);
      if (!v) return;
      this.tweens.killTweensOf(v.sprite);
      this.tweens.add({
        targets: v.sprite,
        scaleX: v.baseScale * 1.09,
        scaleY: v.baseScale * 1.09,
        duration: 120,
        yoyo: true,
        ease: "Back.easeOut"
      });
    }
    celebrateYear() {
      for (const v of this.buildings.values()) {
        if (v.health === "healthy") {
          this.pulseBuilding(v.placement.id);
        }
      }
    }
    showResidentBubble(target, text, tone) {
      if (!this.isReady) return;
      const targetKey = target === "residential" ? Math.random() < 0.5 ? "residential1" : "residential2" : target;
      const b = this.buildings.get(targetKey);
      if (!b) return;
      while (this.bubbles.length >= 2) {
        const oldest = this.bubbles.shift();
        oldest?.container.destroy();
      }
      const bx = import_phaser.default.Math.Clamp(b.placement.x, 300, 1180);
      const by = Math.max(120, b.placement.y - 120);
      const container = this.add.container(bx, by).setDepth(900);
      const accent = tone === "good" ? 1483594 : tone === "warn" ? 14251782 : 14427686;
      const txt = this.add.text(0, 0, text, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#16243d",
        wordWrap: { width: 280 },
        align: "center"
      }).setOrigin(0.5, 0.5);
      const w = Math.max(170, txt.width + 32);
      const h = Math.max(46, txt.height + 24);
      const bg = this.add.graphics();
      bg.fillStyle(16776695, 0.98);
      bg.lineStyle(3, 1451069, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
      bg.fillStyle(accent, 1);
      bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 4, w - 16, 5, 3);
      bg.fillStyle(16776695, 1);
      bg.fillTriangle(-10, h / 2 - 2, 10, h / 2 - 2, 0, h / 2 + 14);
      bg.lineStyle(3, 1451069, 1);
      bg.lineBetween(-10, h / 2, 0, h / 2 + 14);
      bg.lineBetween(10, h / 2, 0, h / 2 + 14);
      container.add([bg, txt]);
      container.setScale(0.3);
      this.tweens.add({
        targets: container,
        scale: 1,
        y: by - 10,
        duration: 220,
        ease: "Back.easeOut"
      });
      this.bubbles.push({
        container,
        expiresAt: this.elapsedSec + 4.4
      });
    }
    stepSimulation(dtSec) {
      this.elapsedSec += dtSec;
      for (const v of this.buildings.values()) {
        const g = v.ringGfx;
        g.clear();
        const cx = v.placement.x;
        const cy = v.placement.y + 8;
        const isSelected = Boolean(v.placement.deptId && v.placement.deptId === this.currentSelectedDept);
        const color = v.health === "healthy" ? 2278750 : v.health === "strained" ? 16096779 : 15680580;
        const pulseSpeed = v.health === "critical" ? 5.5 : v.health === "strained" ? 3.2 : 1.8;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsedSec * pulseSpeed + cx * 0.01);
        const rx = 122 + (isSelected ? 12 : 0) + pulse * (v.health === "critical" ? 14 : 6);
        const ry = rx * 0.52;
        g.fillStyle(color, v.health === "critical" ? 0.24 + pulse * 0.14 : 0.16 + pulse * 0.06);
        g.fillEllipse(cx, cy, rx * 2, ry * 2);
        g.lineStyle(isSelected ? 5 : 3.5, color, 0.72 + pulse * 0.28);
        g.strokeEllipse(cx, cy, rx * 2, ry * 2);
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (this.elapsedSec >= b.expiresAt) {
          b.container.destroy();
          this.bubbles.splice(i, 1);
        }
      }
      if (this.winterActive) {
        for (const f of this.snowFlakes) {
          f.gfx.x += f.vx * dtSec;
          f.gfx.y += f.vy * dtSec;
          if (f.gfx.y > WORLD_H + 10) f.gfx.y = -10;
          if (f.gfx.x < -10) f.gfx.x = WORLD_W + 10;
        }
      }
      if (this.pipeBurstActive) {
        this.waterSpawnAccum += dtSec;
        const water = this.buildings.get("waterPipes");
        const gx = water ? water.placement.x - 95 : 1380;
        const gy = water ? water.placement.y + 82 : 445;
        while (this.waterSpawnAccum >= 0.055) {
          this.waterSpawnAccum -= 0.055;
          const drop = this.add.circle(gx, gy, import_phaser.default.Math.Between(4, 7), 3718648, 0.92).setDepth(680);
          this.waterDrops.push({
            gfx: drop,
            vx: import_phaser.default.Math.FloatBetween(-95, 95),
            vy: import_phaser.default.Math.FloatBetween(-240, -140),
            life: 0,
            maxLife: import_phaser.default.Math.FloatBetween(0.55, 0.9)
          });
        }
        if (this.pipeBurstBadge) {
          const s = 1 + 0.07 * Math.sin(this.elapsedSec * 7);
          this.pipeBurstBadge.setScale(s);
        }
      }
      for (let i = this.waterDrops.length - 1; i >= 0; i--) {
        const d = this.waterDrops[i];
        d.life += dtSec;
        d.vy += 520 * dtSec;
        d.gfx.x += d.vx * dtSec;
        d.gfx.y += d.vy * dtSec;
        d.gfx.setAlpha(Math.max(0, 1 - d.life / d.maxLife));
        if (d.life >= d.maxLife) {
          d.gfx.destroy();
          this.waterDrops.splice(i, 1);
        }
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dtSec);
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    cb;
    activeTab = "budget";
    onboardingDismissed = false;
    mobileCollapsed = false;
    controlsMounted = false;
    // Cached DOM references
    topBar = document.getElementById("top-bar");
    playLayout = document.getElementById("play-layout");
    titleOverlay = document.getElementById("title-overlay");
    titleBestRecord = document.getElementById("title-best-record");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalCard = document.getElementById("modal-card");
    hudYear = document.getElementById("hud-year");
    hudApproval = document.getElementById("hud-approval");
    hudPop = document.getElementById("hud-pop");
    hudReserves = document.getElementById("hud-reserves");
    hudForecast = document.getElementById("hud-forecast");
    hudForecastText = document.getElementById("hud-forecast-text");
    btnMute = document.getElementById("btn-mute");
    btnHelp = document.getElementById("btn-help");
    btnMobileToggle = document.getElementById("mobile-ledger-toggle");
    budgetPanel = document.getElementById("budget-panel");
    onboardingBanner = document.getElementById("onboarding-banner");
    buildingInspector = document.getElementById("building-inspector");
    mayorQuote = document.getElementById("mayor-quote");
    pieSvg = document.getElementById("pie-svg");
    pieTotal = document.getElementById("pie-total");
    sumRevenue = document.getElementById("sum-revenue");
    sumSpending = document.getElementById("sum-spending");
    balanceBarFill = document.getElementById("balance-bar-fill");
    balanceStatusBadge = document.getElementById("balance-status-badge");
    revSubtotal = document.getElementById("rev-subtotal");
    spendSubtotal = document.getElementById("spend-subtotal");
    revenueControls = document.getElementById("revenue-controls");
    spendingControls = document.getElementById("spending-controls");
    fixedCostsContainer = document.getElementById("fixed-costs-container");
    policiesList = document.getElementById("policies-list");
    policiesUnlockedCount = document.getElementById("policies-unlocked-count");
    tabBudget = document.getElementById("tab-budget");
    tabPolicies = document.getElementById("tab-policies");
    panelBudgetView = document.getElementById("panel-budget-view");
    panelPoliciesView = document.getElementById("panel-policies-view");
    btnLockBudget = document.getElementById("btn-lock-budget");
    constructor(callbacks) {
      this.cb = callbacks;
      this.bindStaticEvents();
    }
    bindStaticEvents() {
      document.getElementById("btn-start-game")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onStartGame();
      });
      this.titleOverlay.addEventListener("click", () => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          this.cb.onStartGame();
        }
      });
      window.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && !this.titleOverlay.classList.contains("hidden")) {
          e.preventDefault();
          this.cb.onStartGame();
        }
      });
      document.getElementById("onboarding-close")?.addEventListener("click", () => {
        this.onboardingDismissed = true;
        this.onboardingBanner.classList.add("hidden");
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      this.btnHelp.addEventListener("click", () => {
        this.showHelpModal();
      });
      this.btnMobileToggle.addEventListener("click", () => {
        this.mobileCollapsed = !this.mobileCollapsed;
        this.budgetPanel.classList.toggle("mobile-collapsed", this.mobileCollapsed);
        this.btnMobileToggle.textContent = this.mobileCollapsed ? "Budget" : "Map";
      });
      this.tabBudget.addEventListener("click", () => this.switchTab("budget"));
      this.tabPolicies.addEventListener("click", () => this.switchTab("policies"));
      this.btnLockBudget.addEventListener("click", () => {
        this.cb.onLockBudget();
      });
    }
    setMutedIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    switchTab(tab) {
      this.activeTab = tab;
      this.tabBudget.classList.toggle("active", tab === "budget");
      this.tabPolicies.classList.toggle("active", tab === "policies");
      this.panelBudgetView.classList.toggle("hidden", tab !== "budget");
      this.panelPoliciesView.classList.toggle("hidden", tab !== "policies");
    }
    mountSlidersOnce() {
      if (this.controlsMounted) return;
      this.controlsMounted = true;
      this.revenueControls.innerHTML = `
      <div class="control-card" id="card-prop-tax">
        <div class="control-top">
          <span class="control-name">Property Tax</span>
          <span class="control-val" id="val-prop-tax">1.4% ($19.3M)</span>
        </div>
        <input type="range" class="civic-slider" id="slider-prop-tax" min="0.5" max="3.0" step="0.1" value="1.4" aria-label="Property Tax Rate" />
        <div class="control-meta">
          <span>Steady municipal backbone</span>
          <span id="meta-prop-tax">Homeowners: Calm</span>
        </div>
      </div>
      <div class="control-card" id="card-sales-tax">
        <div class="control-top">
          <span class="control-name">Sales Tax</span>
          <span class="control-val" id="val-sales-tax">4.0% ($9.0M)</span>
        </div>
        <input type="range" class="civic-slider" id="slider-sales-tax" min="0.0" max="10.0" step="0.5" value="4.0" aria-label="Sales Tax Rate" />
        <div class="control-meta">
          <span id="meta-sales-retail">Downtown Retail: 100%</span>
          <span id="meta-sales-warn">Regressive above 5.5%</span>
        </div>
      </div>
      <div class="control-card" id="card-state-grants">
        <div class="control-top">
          <span class="control-name">State Grants</span>
          <span class="control-val" id="val-state-grants">$6.5M</span>
        </div>
        <div class="control-meta">
          <span>Bonus when Schools &amp; Libraries are healthy</span>
          <span id="meta-grants-bonus">Auto-matched</span>
        </div>
      </div>
    `;
      const propSlider = document.getElementById("slider-prop-tax");
      propSlider.addEventListener("input", () => {
        this.cb.onChangeTax("property", parseFloat(propSlider.value));
      });
      const salesSlider = document.getElementById("slider-sales-tax");
      salesSlider.addEventListener("input", () => {
        this.cb.onChangeTax("sales", parseFloat(salesSlider.value));
      });
      this.spendingControls.innerHTML = DEPARTMENTS.map(
        (d) => `
      <div class="control-card" id="card-dept-${d.id}" data-dept="${d.id}">
        <div class="control-top">
          <span class="control-name">
            <span class="swatch-dot" style="background:${d.color}"></span>
            ${d.name}
            <span class="status-chip healthy" id="chip-${d.id}">Healthy</span>
          </span>
          <span class="control-val" id="val-${d.id}">$${d.baseNeed.toFixed(1)}M</span>
        </div>
        <input type="range" class="civic-slider" id="slider-${d.id}" min="1.0" max="24.0" step="0.5" value="${d.baseNeed.toFixed(1)}" aria-label="${d.name} Budget" />
        <div class="control-meta">
          <span id="need-${d.id}">Need: $${d.baseNeed.toFixed(1)}M</span>
          <span id="tip-${d.id}">${d.shortName}</span>
        </div>
      </div>
    `
      ).join("");
      for (const d of DEPARTMENTS) {
        const slider = document.getElementById(`slider-${d.id}`);
        slider.addEventListener("input", () => {
          this.cb.onChangeAllocation(d.id, parseFloat(slider.value));
        });
        const card = document.getElementById(`card-dept-${d.id}`);
        card?.addEventListener("click", () => {
          this.cb.onSelectDept(d.id);
        });
      }
    }
    render(state2, metrics) {
      const m = metrics ?? computeMetrics(state2);
      this.mountSlidersOnce();
      const isTitle = state2.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.topBar.classList.toggle("hidden", isTitle);
      this.playLayout.classList.toggle("hidden", isTitle);
      if (isTitle) {
        this.titleBestRecord.textContent = state2.bestScore > 0 ? `Best Mayoral Score: ${state2.bestScore.toLocaleString()}` : "";
        this.modalBackdrop.classList.add("hidden");
        return;
      }
      this.onboardingBanner.classList.toggle("hidden", this.onboardingDismissed || state2.year > 1);
      this.hudYear.textContent = state2.endlessMode ? `Year ${state2.year} (Endless)` : `Year ${state2.year} / ${state2.maxYears}`;
      this.hudApproval.textContent = `${state2.approval}%`;
      this.hudApproval.style.color = state2.approval >= 65 ? "#15803d" : state2.approval >= 42 ? "#b45309" : "#b91c1c";
      this.hudPop.textContent = state2.population.toLocaleString();
      this.hudReserves.textContent = `${state2.reserves < 0 ? "-" : ""}$${Math.abs(state2.reserves).toFixed(1)}M`;
      this.hudReserves.style.color = state2.reserves >= 3 ? "#15803d" : state2.reserves >= 0 ? "#b45309" : "#b91c1c";
      const isSevere = state2.winterSeverity === "severe";
      this.hudForecast.classList.toggle("severe", isSevere);
      const winterLabel = state2.winterSeverity === "mild" ? "Winter: Mild ($0.0M)" : state2.winterSeverity === "moderate" ? `\u2744\uFE0F Winter Freeze (+$${m.winterSurgeCost.toFixed(1)}M)` : `\u2744\uFE0F Heavy Blizzard (+$${m.winterSurgeCost.toFixed(1)}M)`;
      this.hudForecastText.textContent = winterLabel;
      this.mayorQuote.textContent = this.pickMayorQuote(state2, m);
      this.renderPieChart(state2, m);
      this.sumRevenue.textContent = `$${m.totalRevenue.toFixed(1)}M`;
      this.sumSpending.textContent = `$${m.totalSpending.toFixed(1)}M`;
      const ratioPct = Math.min(100, Math.round(m.totalSpending / Math.max(0.1, m.totalRevenue) * 100));
      this.balanceBarFill.style.width = `${ratioPct}%`;
      this.balanceBarFill.style.background = m.isBalanced ? "#16a34a" : "#dc2626";
      if (m.isBalanced) {
        this.balanceStatusBadge.className = "balance-status-badge ok";
        this.balanceStatusBadge.textContent = m.balance > 0.05 ? `Balanced: +$${m.balance.toFixed(1)}M Surplus` : `Zero-Deficit Balanced ($0.0M)`;
      } else {
        this.balanceStatusBadge.className = "balance-status-badge deficit";
        this.balanceStatusBadge.textContent = `DEFICIT: -$${Math.abs(m.balance).toFixed(1)}M (Illegal!)`;
      }
      this.revSubtotal.textContent = `$${m.totalRevenue.toFixed(1)}M`;
      document.getElementById("slider-prop-tax").value = state2.propertyTaxRate.toFixed(1);
      document.getElementById("val-prop-tax").textContent = `${state2.propertyTaxRate.toFixed(1)}% ($${m.propertyTaxRevenue.toFixed(1)}M)`;
      document.getElementById("meta-prop-tax").textContent = state2.propertyTaxRate >= 2.1 ? "Homeowners: Strained!" : state2.propertyTaxRate <= 1.2 ? "Homeowners: Thrilled" : "Homeowners: Steady";
      document.getElementById("slider-sales-tax").value = state2.salesTaxRate.toFixed(1);
      document.getElementById("val-sales-tax").textContent = `${state2.salesTaxRate.toFixed(1)}% ($${m.salesTaxRevenue.toFixed(1)}M)`;
      const retailPct = Math.round(m.retailMultiplier * 100);
      document.getElementById("meta-sales-retail").textContent = `Downtown Retail: ${retailPct}%`;
      document.getElementById("meta-sales-warn").textContent = state2.salesTaxRate >= 6 ? "Cooling retail & hurting families!" : "Balanced retail rate";
      document.getElementById("val-state-grants").textContent = `$${m.stateGrantsRevenue.toFixed(1)}M`;
      this.spendSubtotal.textContent = `$${m.totalSpending.toFixed(1)}M`;
      for (const d of DEPARTMENTS) {
        const val = state2.allocations[d.id];
        const need = m.departmentNeeds[d.id];
        const health = m.departmentHealth[d.id];
        const slider = document.getElementById(`slider-${d.id}`);
        const maxSlider = Math.max(20, Math.ceil(need * 1.9));
        slider.max = String(maxSlider);
        slider.value = val.toFixed(1);
        document.getElementById(`val-${d.id}`).textContent = `$${val.toFixed(1)}M`;
        document.getElementById(`need-${d.id}`).textContent = `Target: $${need.toFixed(1)}M`;
        const chip = document.getElementById(`chip-${d.id}`);
        chip.className = `status-chip ${health}`;
        chip.textContent = health === "healthy" ? "Healthy" : health === "strained" ? "Strained" : "Critical";
        const tip = document.getElementById(`tip-${d.id}`);
        if (d.id === "waterPipes") {
          tip.textContent = m.waterBurstRisk >= 35 ? `\u26A0\uFE0F ${m.waterBurstRisk}% Burst Risk!` : "Mains secure";
        } else {
          tip.textContent = `${Math.round(m.departmentRatios[d.id] * 100)}% funded`;
        }
        const card = document.getElementById(`card-dept-${d.id}`);
        card.classList.toggle("highlighted", state2.selectedDept === d.id);
      }
      const fixedItems = [];
      if (m.winterSurgeCost > 0) {
        fixedItems.push(
          `<div class="fixed-cost-note"><span>\u2744\uFE0F Winter Heating &amp; Roads</span><strong>$${m.winterSurgeCost.toFixed(1)}M</strong></div>`
        );
      }
      if (m.debtServiceCost > 0) {
        fixedItems.push(
          `<div class="fixed-cost-note"><span>\u{1F3DB}\uFE0F Emergency Bond (${state2.debtYearsRemaining}y left)</span><strong>$${m.debtServiceCost.toFixed(1)}M</strong></div>`
        );
      }
      if (m.policyUpkeepCost > 0) {
        fixedItems.push(
          `<div class="fixed-cost-note"><span>\u{1F4DC} Active Council Policies</span><strong>$${m.policyUpkeepCost.toFixed(1)}M</strong></div>`
        );
      }
      this.fixedCostsContainer.innerHTML = fixedItems.join("");
      this.renderPolicies(state2);
      this.renderBuildingInspector(state2, m);
      if (m.isBalanced) {
        this.btnLockBudget.disabled = false;
        this.btnLockBudget.textContent = `Lock Year ${state2.year} Budget`;
      } else {
        this.btnLockBudget.disabled = true;
        this.btnLockBudget.textContent = `Cut $${Math.abs(m.balance).toFixed(1)}M or Raise Tax to Balance`;
      }
      if (state2.screen === "year_report" && state2.lastReport) {
        this.showYearReportModal(state2);
      } else if (state2.screen === "emergency" && state2.pendingEmergency) {
        this.showEmergencyModal(state2);
      } else if (state2.screen === "gameover") {
        this.showGameOverModal(state2, false);
      } else if (state2.screen === "victory") {
        this.showGameOverModal(state2, true);
      } else {
        this.modalBackdrop.classList.add("hidden");
      }
    }
    renderPieChart(state2, m) {
      const total = Math.max(0.1, m.departmentSpending);
      this.pieTotal.textContent = `$${m.totalSpending.toFixed(0)}M`;
      const r = 36;
      const circ = 2 * Math.PI * r;
      let offset = 0;
      const circles = [];
      for (const d of DEPARTMENTS) {
        const val = state2.allocations[d.id];
        const frac = val / total;
        const dash = frac * circ;
        circles.push(
          `<circle cx="50" cy="50" r="${r}" fill="transparent" stroke="${d.color}" stroke-width="20" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`
        );
        offset += dash;
      }
      this.pieSvg.innerHTML = `<circle cx="50" cy="50" r="${r}" fill="transparent" stroke="#e2e8f0" stroke-width="20" />` + circles.join("") + `<circle cx="50" cy="50" r="24" fill="#fffdf7" />`;
    }
    renderPolicies(state2) {
      const activeCount = POLICIES.filter((p) => state2.activePolicies[p.id]).length;
      this.policiesUnlockedCount.textContent = `${activeCount} / ${POLICIES.length} Active`;
      this.policiesList.innerHTML = POLICIES.map((p) => {
        const unlocked = state2.unlockedPolicies[p.id];
        const active = state2.activePolicies[p.id];
        return `
        <div class="policy-card ${active ? "active" : ""} ${!unlocked ? "locked" : ""}">
          <div class="policy-header">
            <span class="policy-name">${p.name}</span>
            <span class="status-chip ${active ? "healthy" : unlocked ? "strained" : "critical"}">
              ${active ? "Active" : unlocked ? "Unlocked" : `Yr ${p.unlockYear} / ${(p.unlockPop / 1e3).toFixed(1)}k Pop`}
            </span>
          </div>
          <div class="policy-desc">${p.description}</div>
          <button class="policy-btn ${active ? "enabled" : ""}" data-policy="${p.id}" ${!unlocked ? "disabled" : ""}>
            ${!unlocked ? "Locked" : active ? "Disable Policy" : "Enact Policy"}
          </button>
        </div>
      `;
      }).join("");
      this.policiesList.querySelectorAll("button[data-policy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pid = btn.dataset.policy;
          this.cb.onTogglePolicy(pid);
        });
      });
    }
    renderBuildingInspector(state2, m) {
      if (!state2.selectedDept) {
        this.buildingInspector.classList.add("hidden");
        return;
      }
      const dept = DEPARTMENTS.find((d) => d.id === state2.selectedDept);
      if (!dept) return;
      const health = m.departmentHealth[dept.id];
      const ratio = Math.round(m.departmentRatios[dept.id] * 100);
      this.buildingInspector.classList.remove("hidden");
      this.buildingInspector.innerHTML = `
      <div class="insp-title">
        <span>${dept.name}</span>
        <span class="status-chip ${health}">${ratio}% Funded</span>
      </div>
      <div style="color:#475569; margin-bottom:4px;">${dept.description}</div>
      <div style="font-size:12px; font-weight:700; color:${health === "healthy" ? "#15803d" : "#b91c1c"};">
        ${health === "healthy" ? "Service running smoothly!" : dept.underfundWarning}
      </div>
    `;
    }
    pickMayorQuote(state2, m) {
      if (!m.isBalanced) {
        return `"Hold on! Law requires Spending <= Revenue. Trim $${Math.abs(m.balance).toFixed(1)}M or adjust taxes."`;
      }
      if (m.waterBurstRisk >= 40) {
        return `"Careful! Underfunded water pipes will trigger costly bursts next year."`;
      }
      if (state2.salesTaxRate >= 6) {
        return `"High sales taxes are cooling downtown shops and squeezing families."`;
      }
      if (state2.winterSeverity === "severe") {
        return `"Blizzard forecast ahead! Keep reserves ready for winter road & heating surges."`;
      }
      if (m.balance >= 2) {
        return `"Looking sharp! That +$${m.balance.toFixed(1)}M surplus builds a strong rainy-day reserve."`;
      }
      return `"Budget is balanced! Check building rings before locking in Year ${state2.year}."`;
    }
    showYearReportModal(state2) {
      const r = state2.lastReport;
      this.modalBackdrop.classList.remove("hidden");
      this.modalCard.innerHTML = `
      <h2 class="modal-title">Year ${r.year} Town Hall Report</h2>
      <div class="modal-body">
        <div class="report-grid">
          <div class="report-tile">
            <div class="k">Budget Balance</div>
            <div class="v" style="color:#15803d">+$${r.surplus.toFixed(1)}M</div>
          </div>
          <div class="report-tile">
            <div class="k">Approval Shift</div>
            <div class="v" style="color:${r.approvalDelta >= 0 ? "#15803d" : "#b91c1c"}">
              ${r.approvalDelta >= 0 ? "+" : ""}${r.approvalDelta}% (Now ${state2.approval}%)
            </div>
          </div>
          <div class="report-tile">
            <div class="k">City Growth</div>
            <div class="v">${r.popDelta >= 0 ? "+" : ""}${r.popDelta.toLocaleString()}</div>
          </div>
          <div class="report-tile">
            <div class="k">Downtown Retail</div>
            <div class="v">${r.retailHealth}%</div>
          </div>
        </div>
        <ul class="event-list">
          ${r.highlights.map((h) => `<li>${h}</li>`).join("")}
        </ul>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn primary" id="btn-report-next">
          ${state2.pendingEmergency ? "Address Civic Emergency \u2192" : `Begin Year ${state2.year} Budget \u2192`}
        </button>
      </div>
    `;
      document.getElementById("btn-report-next")?.addEventListener("click", () => {
        this.cb.onContinueFromReport();
      });
    }
    showEmergencyModal(state2) {
      const em = state2.pendingEmergency;
      const canPayReserves = state2.reserves >= em.cost;
      const annualBond = Math.round(em.cost * 1.2 / 3 * 10) / 10;
      this.modalBackdrop.classList.remove("hidden");
      this.modalCard.innerHTML = `
      <h2 class="modal-title" style="color:#b91c1c">\u{1F6A8} Civic Emergency!</h2>
      <div class="modal-body">
        <p><strong>${em.title}</strong></p>
        <p>${em.description}</p>
        <p><strong>Emergency Cost:</strong> $${em.cost.toFixed(1)}M &nbsp;|&nbsp; <strong>Your Reserves:</strong> $${state2.reserves.toFixed(1)}M</p>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn" id="btn-em-reserves" ${!canPayReserves ? "disabled" : ""}>
          <span>Pay from Reserves ($${em.cost.toFixed(1)}M)</span>
          <span style="color:#15803d">+3% Approval</span>
        </button>
        <button class="modal-choice-btn" id="btn-em-bond">
          <span>Issue Emergency Bond (+$${annualBond.toFixed(1)}M/yr \xD7 3y)</span>
          <span style="color:#b45309">-2% Approval</span>
        </button>
        <button class="modal-choice-btn" id="btn-em-cuts">
          <span>Emergency Service Cuts (No Debt)</span>
          <span style="color:#b91c1c">-${em.approvalPenaltyIfCut}% Approval</span>
        </button>
      </div>
    `;
      document.getElementById("btn-em-reserves")?.addEventListener("click", () => this.cb.onEmergencyChoice("reserves"));
      document.getElementById("btn-em-bond")?.addEventListener("click", () => this.cb.onEmergencyChoice("bond"));
      document.getElementById("btn-em-cuts")?.addEventListener("click", () => this.cb.onEmergencyChoice("cuts"));
    }
    showGameOverModal(state2, isVictory) {
      this.modalBackdrop.classList.remove("hidden");
      this.modalCard.innerHTML = `
      <h2 class="modal-title" style="color:${isVictory ? "#15803d" : "#b91c1c"}">
        ${isVictory ? "\u{1F3C6} Re-Elected! Term Complete!" : "\u{1F4C9} Term Ended"}
      </h2>
      <div class="modal-body">
        <p>${isVictory ? `Congratulations, Mayor! You balanced all ${state2.maxYears} municipal budgets and guided your city to ${state2.population.toLocaleString()} residents.` : state2.gameOverReason}</p>
        <div class="report-grid">
          <div class="report-tile"><div class="k">Final Score</div><div class="v">${state2.score.toLocaleString()}</div></div>
          <div class="report-tile"><div class="k">Best Score</div><div class="v">${state2.bestScore.toLocaleString()}</div></div>
          <div class="report-tile"><div class="k">Approval</div><div class="v">${state2.approval}%</div></div>
          <div class="report-tile"><div class="k">Reserves</div><div class="v">$${state2.reserves.toFixed(1)}M</div></div>
        </div>
      </div>
      <div class="modal-actions">
        ${isVictory ? `<button class="modal-choice-btn primary" id="btn-endless">Continue Endless Term</button>` : ""}
        <button class="modal-choice-btn ${isVictory ? "" : "primary"}" id="btn-restart">Start New Term</button>
      </div>
    `;
      document.getElementById("btn-endless")?.addEventListener("click", () => this.cb.onContinueEndless());
      document.getElementById("btn-restart")?.addEventListener("click", () => this.cb.onRestart());
    }
    showHelpModal() {
      this.modalBackdrop.classList.remove("hidden");
      this.modalCard.innerHTML = `
      <h2 class="modal-title">Civic Budgeting Guide</h2>
      <div class="modal-body">
        <ul class="event-list">
          <li><strong>Zero-Deficit Law:</strong> Total Spending must be &le; Total Revenue before locking each year's budget. Surpluses build Reserves.</li>
          <li><strong>Water Pipes:</strong> Underfunding Water Works causes expensive pipe bursts the following year!</li>
          <li><strong>Sales Tax Trade-off:</strong> Spiking Sales Tax (&ge; 6%) burdens lower-income households and cools downtown retail.</li>
          <li><strong>Winter Storms:</strong> Watch the top forecast banner\u2014heavy winters spike heating and road repair costs.</li>
          <li><strong>Civic Emergencies:</strong> Keep Reserve Funds healthy so you don't have to borrow bonds or slash services!</li>
          <li><strong>Building Rings:</strong> Green = Healthy, Amber = Strained, Red = Critical. Tap any building to inspect it.</li>
        </ul>
      </div>
      <div class="modal-actions">
        <button class="modal-choice-btn primary" id="btn-close-help">Got It!</button>
      </div>
    `;
      document.getElementById("btn-close-help")?.addEventListener("click", () => {
        this.modalBackdrop.classList.add("hidden");
      });
    }
  };

  // src/main.ts
  var SAVE_BEST_KEY = "town_hall_best_score";
  var state = createInitialState(0);
  var cityScene;
  var hud;
  var phaserGame;
  var lastBubbleAt = 0;
  function syncAll() {
    const metrics = computeMetrics(state);
    hud.render(state, metrics);
    cityScene?.syncState(state, metrics);
    syncWindowGameHandle(metrics);
  }
  function syncWindowGameHandle(metrics = computeMetrics(state)) {
    if (!window.game) return;
    window.game.state.screen = state.screen;
    window.game.state.score = state.score;
    window.game.state.lives = state.approval >= 20 ? Math.max(1, Math.ceil(state.approval / 25)) : 0;
    window.game.state.year = state.year;
    window.game.state.approval = state.approval;
    window.game.state.population = state.population;
    window.game.state.reserves = state.reserves;
    window.game.state.isBalanced = metrics.isBalanced;
  }
  function maybeEmitResidentBubble(kind) {
    const now = performance.now();
    if (now - lastBubbleAt < 650) return;
    lastBubbleAt = now;
    const metrics = computeMetrics(state);
    const reaction = getResidentBubbleForChange(kind, state, metrics);
    cityScene?.showResidentBubble(reaction.target, reaction.text, reaction.tone);
    civicAudio.play("bubble");
  }
  function handleStartGame() {
    void civicAudio.initAndUnlock();
    civicAudio.play("lock_budget", 1.1);
    state.screen = "playing";
    syncAll();
    cityScene?.showResidentBubble(
      "townHall",
      "Welcome, Mayor! Balance Spending <= Revenue for Year 1!",
      "good"
    );
  }
  function handleChangeTax(kind, value) {
    if (state.screen !== "playing") return;
    void civicAudio.initAndUnlock();
    if (kind === "property") {
      state.propertyTaxRate = Math.max(0.5, Math.min(3, Math.round(value * 10) / 10));
    } else {
      state.salesTaxRate = Math.max(0, Math.min(10, Math.round(value * 2) / 2));
    }
    civicAudio.play("dial");
    syncAll();
    maybeEmitResidentBubble(kind);
  }
  function handleChangeAllocation(dept, value) {
    if (state.screen !== "playing") return;
    void civicAudio.initAndUnlock();
    state.allocations[dept] = Math.max(1, Math.round(value * 2) / 2);
    state.selectedDept = dept;
    civicAudio.play("dial");
    syncAll();
    maybeEmitResidentBubble(dept);
  }
  function handleTogglePolicy(policyId) {
    if (state.screen !== "playing" || !state.unlockedPolicies[policyId]) return;
    void civicAudio.initAndUnlock();
    state.activePolicies[policyId] = !state.activePolicies[policyId];
    civicAudio.play(state.activePolicies[policyId] ? "unlock" : "dial");
    syncAll();
    cityScene?.showResidentBubble(
      "townHall",
      state.activePolicies[policyId] ? "Council policy enacted!" : "Council policy repealed.",
      "good"
    );
  }
  function handleLockBudget() {
    if (state.screen !== "playing") return false;
    void civicAudio.initAndUnlock();
    const metrics = computeMetrics(state);
    if (!metrics.isBalanced) {
      civicAudio.play("warning");
      cityScene?.showResidentBubble("townHall", "Deficit blocked! Spending must be <= Revenue!", "bad");
      return false;
    }
    const { report } = advanceFiscalYear(state);
    void saveState(SAVE_BEST_KEY, state.bestScore);
    if (report.pipeBurstOccurred) {
      civicAudio.play("crisis");
      cityScene?.showResidentBubble("waterPipes", "Water main burst! Flooding on Main Street!", "bad");
    } else if (state.winterSeverity === "severe") {
      civicAudio.play("winter");
      cityScene?.celebrateYear();
    } else {
      civicAudio.play("lock_budget");
      cityScene?.celebrateYear();
    }
    if (report.newPoliciesUnlocked.length > 0) {
      civicAudio.play("unlock");
    }
    syncAll();
    return true;
  }
  function handleContinueFromReport() {
    void civicAudio.initAndUnlock();
    if (state.pendingEmergency) {
      state.screen = "emergency";
      civicAudio.play("crisis");
    } else {
      state.screen = "playing";
      civicAudio.play("dial");
      if (state.winterSeverity === "severe") {
        cityScene?.showResidentBubble("townHall", "Heavy Blizzard forecast this year\u2014plan ahead!", "warn");
      }
    }
    syncAll();
  }
  function handleEmergencyChoice(choice) {
    void civicAudio.initAndUnlock();
    const outcome = resolveEmergencyChoice(state, choice);
    civicAudio.play(choice === "reserves" ? "lock_budget" : "warning");
    syncAll();
    if (outcome) {
      cityScene?.showResidentBubble("townHall", outcome, choice === "reserves" ? "good" : "warn");
    }
  }
  function handleContinueEndless() {
    state.endlessMode = true;
    state.screen = "playing";
    civicAudio.play("unlock");
    syncAll();
  }
  function handleRestart() {
    const best = state.bestScore;
    state = createInitialState(best);
    state.screen = "playing";
    civicAudio.play("lock_budget", 1.05);
    syncAll();
  }
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const savedBest = await loadState(SAVE_BEST_KEY, 0);
    state = createInitialState(Number.isFinite(savedBest) ? savedBest : 0);
    hud = new HudController({
      onStartGame: handleStartGame,
      onChangeTax: handleChangeTax,
      onChangeAllocation: handleChangeAllocation,
      onTogglePolicy: handleTogglePolicy,
      onLockBudget: handleLockBudget,
      onEmergencyChoice: handleEmergencyChoice,
      onContinueFromReport: handleContinueFromReport,
      onContinueEndless: handleContinueEndless,
      onRestart: handleRestart,
      onToggleMute: () => civicAudio.toggleMute(),
      onSelectDept: (dept) => {
        state.selectedDept = dept;
        syncAll();
      }
    });
    hud.setMutedIcon(civicAudio.isMuted());
    cityScene = new CityScene();
    cityScene.setSelectCallback((deptId) => {
      void civicAudio.initAndUnlock();
      state.selectedDept = deptId;
      civicAudio.play("dial", 1.15);
      syncAll();
      const metrics = computeMetrics(state);
      const bubble = getResidentBubbleForChange(deptId, state, metrics);
      cityScene.showResidentBubble(bubble.target, bubble.text, bubble.tone);
    });
    const container = document.getElementById("game-container");
    phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#5ca949",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [cityScene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    registerAutoSave(() => ({ [SAVE_BEST_KEY]: state.bestScore }), { intervalMs: 15e3 });
    window.game = {
      state: {
        screen: state.screen,
        score: state.score,
        lives: 3,
        year: state.year,
        approval: state.approval,
        population: state.population,
        reserves: state.reserves,
        isBalanced: true,
        player: { x: 960, y: 270 }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          cityScene?.stepSimulation(dt);
        }
        syncAll();
      },
      pause() {
        phaserGame?.scene.pause("CityScene");
      },
      resume() {
        phaserGame?.scene.resume("CityScene");
      },
      startGame: handleStartGame,
      lockBudget: handleLockBudget,
      setTax: handleChangeTax,
      setAllocation: handleChangeAllocation
    };
    syncAll();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTIyU1ZSNS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9DaXR5U2NlbmUudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IGNpdmljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENpdHlTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NpdHlTY2VuZSc7XG5pbXBvcnQge1xuICBhZHZhbmNlRmlzY2FsWWVhcixcbiAgY29tcHV0ZU1ldHJpY3MsXG4gIGNyZWF0ZUluaXRpYWxTdGF0ZSxcbiAgZ2V0UmVzaWRlbnRCdWJibGVGb3JDaGFuZ2UsXG4gIHJlc29sdmVFbWVyZ2VuY3lDaG9pY2UsXG59IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBEZXBhcnRtZW50SWQsIFBvbGljeUlkLCBTaW1TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5cbmNvbnN0IFNBVkVfQkVTVF9LRVkgPSAndG93bl9oYWxsX2Jlc3Rfc2NvcmUnO1xuXG5sZXQgc3RhdGU6IFNpbVN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKDApO1xubGV0IGNpdHlTY2VuZTogQ2l0eVNjZW5lO1xubGV0IGh1ZDogSHVkQ29udHJvbGxlcjtcbmxldCBwaGFzZXJHYW1lOiBQaGFzZXIuR2FtZTtcbmxldCBsYXN0QnViYmxlQXQgPSAwO1xuXG5mdW5jdGlvbiBzeW5jQWxsKCk6IHZvaWQge1xuICBjb25zdCBtZXRyaWNzID0gY29tcHV0ZU1ldHJpY3Moc3RhdGUpO1xuICBodWQucmVuZGVyKHN0YXRlLCBtZXRyaWNzKTtcbiAgY2l0eVNjZW5lPy5zeW5jU3RhdGUoc3RhdGUsIG1ldHJpY3MpO1xuICBzeW5jV2luZG93R2FtZUhhbmRsZShtZXRyaWNzKTtcbn1cblxuZnVuY3Rpb24gc3luY1dpbmRvd0dhbWVIYW5kbGUobWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKHN0YXRlKSk6IHZvaWQge1xuICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHN0YXRlLnNjcmVlbjtcbiAgd2luZG93LmdhbWUuc3RhdGUuc2NvcmUgPSBzdGF0ZS5zY29yZTtcbiAgd2luZG93LmdhbWUuc3RhdGUubGl2ZXMgPSBzdGF0ZS5hcHByb3ZhbCA+PSAyMCA/IE1hdGgubWF4KDEsIE1hdGguY2VpbChzdGF0ZS5hcHByb3ZhbCAvIDI1KSkgOiAwO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS55ZWFyID0gc3RhdGUueWVhcjtcbiAgd2luZG93LmdhbWUuc3RhdGUuYXBwcm92YWwgPSBzdGF0ZS5hcHByb3ZhbDtcbiAgd2luZG93LmdhbWUuc3RhdGUucG9wdWxhdGlvbiA9IHN0YXRlLnBvcHVsYXRpb247XG4gIHdpbmRvdy5nYW1lLnN0YXRlLnJlc2VydmVzID0gc3RhdGUucmVzZXJ2ZXM7XG4gIHdpbmRvdy5nYW1lLnN0YXRlLmlzQmFsYW5jZWQgPSBtZXRyaWNzLmlzQmFsYW5jZWQ7XG59XG5cbmZ1bmN0aW9uIG1heWJlRW1pdFJlc2lkZW50QnViYmxlKGtpbmQ6ICdwcm9wZXJ0eScgfCAnc2FsZXMnIHwgRGVwYXJ0bWVudElkKTogdm9pZCB7XG4gIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBpZiAobm93IC0gbGFzdEJ1YmJsZUF0IDwgNjUwKSByZXR1cm47XG4gIGxhc3RCdWJibGVBdCA9IG5vdztcbiAgY29uc3QgbWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKHN0YXRlKTtcbiAgY29uc3QgcmVhY3Rpb24gPSBnZXRSZXNpZGVudEJ1YmJsZUZvckNoYW5nZShraW5kLCBzdGF0ZSwgbWV0cmljcyk7XG4gIGNpdHlTY2VuZT8uc2hvd1Jlc2lkZW50QnViYmxlKHJlYWN0aW9uLnRhcmdldCwgcmVhY3Rpb24udGV4dCwgcmVhY3Rpb24udG9uZSk7XG4gIGNpdmljQXVkaW8ucGxheSgnYnViYmxlJyk7XG59XG5cbmZ1bmN0aW9uIGhhbmRsZVN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgdm9pZCBjaXZpY0F1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgY2l2aWNBdWRpby5wbGF5KCdsb2NrX2J1ZGdldCcsIDEuMSk7XG4gIHN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgc3luY0FsbCgpO1xuICBjaXR5U2NlbmU/LnNob3dSZXNpZGVudEJ1YmJsZShcbiAgICAndG93bkhhbGwnLFxuICAgICdXZWxjb21lLCBNYXlvciEgQmFsYW5jZSBTcGVuZGluZyA8PSBSZXZlbnVlIGZvciBZZWFyIDEhJyxcbiAgICAnZ29vZCdcbiAgKTtcbn1cblxuZnVuY3Rpb24gaGFuZGxlQ2hhbmdlVGF4KGtpbmQ6ICdwcm9wZXJ0eScgfCAnc2FsZXMnLCB2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICB2b2lkIGNpdmljQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICBpZiAoa2luZCA9PT0gJ3Byb3BlcnR5Jykge1xuICAgIHN0YXRlLnByb3BlcnR5VGF4UmF0ZSA9IE1hdGgubWF4KDAuNSwgTWF0aC5taW4oMy4wLCBNYXRoLnJvdW5kKHZhbHVlICogMTApIC8gMTApKTtcbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS5zYWxlc1RheFJhdGUgPSBNYXRoLm1heCgwLjAsIE1hdGgubWluKDEwLjAsIE1hdGgucm91bmQodmFsdWUgKiAyKSAvIDIpKTtcbiAgfVxuICBjaXZpY0F1ZGlvLnBsYXkoJ2RpYWwnKTtcbiAgc3luY0FsbCgpO1xuICBtYXliZUVtaXRSZXNpZGVudEJ1YmJsZShraW5kKTtcbn1cblxuZnVuY3Rpb24gaGFuZGxlQ2hhbmdlQWxsb2NhdGlvbihkZXB0OiBEZXBhcnRtZW50SWQsIHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgaWYgKHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gIHZvaWQgY2l2aWNBdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gIHN0YXRlLmFsbG9jYXRpb25zW2RlcHRdID0gTWF0aC5tYXgoMS4wLCBNYXRoLnJvdW5kKHZhbHVlICogMikgLyAyKTtcbiAgc3RhdGUuc2VsZWN0ZWREZXB0ID0gZGVwdDtcbiAgY2l2aWNBdWRpby5wbGF5KCdkaWFsJyk7XG4gIHN5bmNBbGwoKTtcbiAgbWF5YmVFbWl0UmVzaWRlbnRCdWJibGUoZGVwdCk7XG59XG5cbmZ1bmN0aW9uIGhhbmRsZVRvZ2dsZVBvbGljeShwb2xpY3lJZDogUG9saWN5SWQpOiB2b2lkIHtcbiAgaWYgKHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFzdGF0ZS51bmxvY2tlZFBvbGljaWVzW3BvbGljeUlkXSkgcmV0dXJuO1xuICB2b2lkIGNpdmljQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICBzdGF0ZS5hY3RpdmVQb2xpY2llc1twb2xpY3lJZF0gPSAhc3RhdGUuYWN0aXZlUG9saWNpZXNbcG9saWN5SWRdO1xuICBjaXZpY0F1ZGlvLnBsYXkoc3RhdGUuYWN0aXZlUG9saWNpZXNbcG9saWN5SWRdID8gJ3VubG9jaycgOiAnZGlhbCcpO1xuICBzeW5jQWxsKCk7XG4gIGNpdHlTY2VuZT8uc2hvd1Jlc2lkZW50QnViYmxlKFxuICAgICd0b3duSGFsbCcsXG4gICAgc3RhdGUuYWN0aXZlUG9saWNpZXNbcG9saWN5SWRdID8gJ0NvdW5jaWwgcG9saWN5IGVuYWN0ZWQhJyA6ICdDb3VuY2lsIHBvbGljeSByZXBlYWxlZC4nLFxuICAgICdnb29kJ1xuICApO1xufVxuXG5mdW5jdGlvbiBoYW5kbGVMb2NrQnVkZ2V0KCk6IGJvb2xlYW4ge1xuICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgdm9pZCBjaXZpY0F1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgY29uc3QgbWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKHN0YXRlKTtcbiAgaWYgKCFtZXRyaWNzLmlzQmFsYW5jZWQpIHtcbiAgICBjaXZpY0F1ZGlvLnBsYXkoJ3dhcm5pbmcnKTtcbiAgICBjaXR5U2NlbmU/LnNob3dSZXNpZGVudEJ1YmJsZSgndG93bkhhbGwnLCAnRGVmaWNpdCBibG9ja2VkISBTcGVuZGluZyBtdXN0IGJlIDw9IFJldmVudWUhJywgJ2JhZCcpO1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIGNvbnN0IHsgcmVwb3J0IH0gPSBhZHZhbmNlRmlzY2FsWWVhcihzdGF0ZSk7XG4gIHZvaWQgc2F2ZVN0YXRlKFNBVkVfQkVTVF9LRVksIHN0YXRlLmJlc3RTY29yZSk7XG5cbiAgaWYgKHJlcG9ydC5waXBlQnVyc3RPY2N1cnJlZCkge1xuICAgIGNpdmljQXVkaW8ucGxheSgnY3Jpc2lzJyk7XG4gICAgY2l0eVNjZW5lPy5zaG93UmVzaWRlbnRCdWJibGUoJ3dhdGVyUGlwZXMnLCAnV2F0ZXIgbWFpbiBidXJzdCEgRmxvb2Rpbmcgb24gTWFpbiBTdHJlZXQhJywgJ2JhZCcpO1xuICB9IGVsc2UgaWYgKHN0YXRlLndpbnRlclNldmVyaXR5ID09PSAnc2V2ZXJlJykge1xuICAgIGNpdmljQXVkaW8ucGxheSgnd2ludGVyJyk7XG4gICAgY2l0eVNjZW5lPy5jZWxlYnJhdGVZZWFyKCk7XG4gIH0gZWxzZSB7XG4gICAgY2l2aWNBdWRpby5wbGF5KCdsb2NrX2J1ZGdldCcpO1xuICAgIGNpdHlTY2VuZT8uY2VsZWJyYXRlWWVhcigpO1xuICB9XG5cbiAgaWYgKHJlcG9ydC5uZXdQb2xpY2llc1VubG9ja2VkLmxlbmd0aCA+IDApIHtcbiAgICBjaXZpY0F1ZGlvLnBsYXkoJ3VubG9jaycpO1xuICB9XG5cbiAgc3luY0FsbCgpO1xuICByZXR1cm4gdHJ1ZTtcbn1cblxuZnVuY3Rpb24gaGFuZGxlQ29udGludWVGcm9tUmVwb3J0KCk6IHZvaWQge1xuICB2b2lkIGNpdmljQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICBpZiAoc3RhdGUucGVuZGluZ0VtZXJnZW5jeSkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdlbWVyZ2VuY3knO1xuICAgIGNpdmljQXVkaW8ucGxheSgnY3Jpc2lzJyk7XG4gIH0gZWxzZSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGNpdmljQXVkaW8ucGxheSgnZGlhbCcpO1xuICAgIGlmIChzdGF0ZS53aW50ZXJTZXZlcml0eSA9PT0gJ3NldmVyZScpIHtcbiAgICAgIGNpdHlTY2VuZT8uc2hvd1Jlc2lkZW50QnViYmxlKCd0b3duSGFsbCcsICdIZWF2eSBCbGl6emFyZCBmb3JlY2FzdCB0aGlzIHllYXJcdTIwMTRwbGFuIGFoZWFkIScsICd3YXJuJyk7XG4gICAgfVxuICB9XG4gIHN5bmNBbGwoKTtcbn1cblxuZnVuY3Rpb24gaGFuZGxlRW1lcmdlbmN5Q2hvaWNlKGNob2ljZTogJ3Jlc2VydmVzJyB8ICdib25kJyB8ICdjdXRzJyk6IHZvaWQge1xuICB2b2lkIGNpdmljQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICBjb25zdCBvdXRjb21lID0gcmVzb2x2ZUVtZXJnZW5jeUNob2ljZShzdGF0ZSwgY2hvaWNlKTtcbiAgY2l2aWNBdWRpby5wbGF5KGNob2ljZSA9PT0gJ3Jlc2VydmVzJyA/ICdsb2NrX2J1ZGdldCcgOiAnd2FybmluZycpO1xuICBzeW5jQWxsKCk7XG4gIGlmIChvdXRjb21lKSB7XG4gICAgY2l0eVNjZW5lPy5zaG93UmVzaWRlbnRCdWJibGUoJ3Rvd25IYWxsJywgb3V0Y29tZSwgY2hvaWNlID09PSAncmVzZXJ2ZXMnID8gJ2dvb2QnIDogJ3dhcm4nKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBoYW5kbGVDb250aW51ZUVuZGxlc3MoKTogdm9pZCB7XG4gIHN0YXRlLmVuZGxlc3NNb2RlID0gdHJ1ZTtcbiAgc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICBjaXZpY0F1ZGlvLnBsYXkoJ3VubG9jaycpO1xuICBzeW5jQWxsKCk7XG59XG5cbmZ1bmN0aW9uIGhhbmRsZVJlc3RhcnQoKTogdm9pZCB7XG4gIGNvbnN0IGJlc3QgPSBzdGF0ZS5iZXN0U2NvcmU7XG4gIHN0YXRlID0gY3JlYXRlSW5pdGlhbFN0YXRlKGJlc3QpO1xuICBzdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gIGNpdmljQXVkaW8ucGxheSgnbG9ja19idWRnZXQnLCAxLjA1KTtcbiAgc3luY0FsbCgpO1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBPRkwgZm9udHMgc28gQ2FudmFzIHRleHQgdXNlcyBMaWxpdGEgT25lICYgVmFyZWxhIFJvdW5kXG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGdyYWNlZnVsbHlcbiAgfVxuXG4gIGNvbnN0IHNhdmVkQmVzdCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KFNBVkVfQkVTVF9LRVksIDApO1xuICBzdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZShOdW1iZXIuaXNGaW5pdGUoc2F2ZWRCZXN0KSA/IHNhdmVkQmVzdCA6IDApO1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0R2FtZTogaGFuZGxlU3RhcnRHYW1lLFxuICAgIG9uQ2hhbmdlVGF4OiBoYW5kbGVDaGFuZ2VUYXgsXG4gICAgb25DaGFuZ2VBbGxvY2F0aW9uOiBoYW5kbGVDaGFuZ2VBbGxvY2F0aW9uLFxuICAgIG9uVG9nZ2xlUG9saWN5OiBoYW5kbGVUb2dnbGVQb2xpY3ksXG4gICAgb25Mb2NrQnVkZ2V0OiBoYW5kbGVMb2NrQnVkZ2V0LFxuICAgIG9uRW1lcmdlbmN5Q2hvaWNlOiBoYW5kbGVFbWVyZ2VuY3lDaG9pY2UsXG4gICAgb25Db250aW51ZUZyb21SZXBvcnQ6IGhhbmRsZUNvbnRpbnVlRnJvbVJlcG9ydCxcbiAgICBvbkNvbnRpbnVlRW5kbGVzczogaGFuZGxlQ29udGludWVFbmRsZXNzLFxuICAgIG9uUmVzdGFydDogaGFuZGxlUmVzdGFydCxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGNpdmljQXVkaW8udG9nZ2xlTXV0ZSgpLFxuICAgIG9uU2VsZWN0RGVwdDogKGRlcHQpID0+IHtcbiAgICAgIHN0YXRlLnNlbGVjdGVkRGVwdCA9IGRlcHQ7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgfSk7XG4gIGh1ZC5zZXRNdXRlZEljb24oY2l2aWNBdWRpby5pc011dGVkKCkpO1xuXG4gIGNpdHlTY2VuZSA9IG5ldyBDaXR5U2NlbmUoKTtcbiAgY2l0eVNjZW5lLnNldFNlbGVjdENhbGxiYWNrKChkZXB0SWQpID0+IHtcbiAgICB2b2lkIGNpdmljQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHN0YXRlLnNlbGVjdGVkRGVwdCA9IGRlcHRJZDtcbiAgICBjaXZpY0F1ZGlvLnBsYXkoJ2RpYWwnLCAxLjE1KTtcbiAgICBzeW5jQWxsKCk7XG4gICAgY29uc3QgbWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKHN0YXRlKTtcbiAgICBjb25zdCBidWJibGUgPSBnZXRSZXNpZGVudEJ1YmJsZUZvckNoYW5nZShkZXB0SWQsIHN0YXRlLCBtZXRyaWNzKTtcbiAgICBjaXR5U2NlbmUuc2hvd1Jlc2lkZW50QnViYmxlKGJ1YmJsZS50YXJnZXQsIGJ1YmJsZS50ZXh0LCBidWJibGUudG9uZSk7XG4gIH0pO1xuXG4gIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNvbnRhaW5lcicpITtcbiAgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiBjb250YWluZXIsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyM1Y2E5NDknLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtjaXR5U2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBSZWdpc3RlciBwbGF0Zm9ybSBhdXRvLXNhdmUgZm9yIGJlc3Qgc2NvcmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9CRVNUX0tFWV06IHN0YXRlLmJlc3RTY29yZSB9KSwgeyBpbnRlcnZhbE1zOiAxNTAwMCB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGF1dG9tYXRlZCBwbGF5dGVzdHNcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogc3RhdGUuc2NyZWVuLFxuICAgICAgc2NvcmU6IHN0YXRlLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICB5ZWFyOiBzdGF0ZS55ZWFyLFxuICAgICAgYXBwcm92YWw6IHN0YXRlLmFwcHJvdmFsLFxuICAgICAgcG9wdWxhdGlvbjogc3RhdGUucG9wdWxhdGlvbixcbiAgICAgIHJlc2VydmVzOiBzdGF0ZS5yZXNlcnZlcyxcbiAgICAgIGlzQmFsYW5jZWQ6IHRydWUsXG4gICAgICBwbGF5ZXI6IHsgeDogOTYwLCB5OiAyNzAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNpdHlTY2VuZT8uc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBwaGFzZXJHYW1lPy5zY2VuZS5wYXVzZSgnQ2l0eVNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwaGFzZXJHYW1lPy5zY2VuZS5yZXN1bWUoJ0NpdHlTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lOiBoYW5kbGVTdGFydEdhbWUsXG4gICAgbG9ja0J1ZGdldDogaGFuZGxlTG9ja0J1ZGdldCxcbiAgICBzZXRUYXg6IGhhbmRsZUNoYW5nZVRheCxcbiAgICBzZXRBbGxvY2F0aW9uOiBoYW5kbGVDaGFuZ2VBbGxvY2F0aW9uLFxuICB9O1xuXG4gIHN5bmNBbGwoKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdkaWFsJ1xuICB8ICdsb2NrX2J1ZGdldCdcbiAgfCAnYnViYmxlJ1xuICB8ICd3YXJuaW5nJ1xuICB8ICd3aW50ZXInXG4gIHwgJ2NyaXNpcydcbiAgfCAndW5sb2NrJztcblxuY2xhc3MgQ2l2aWNBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3Rvd25faGFsbF9iYWxhbmNlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fdG93bl9oYWxsLm1wMycsXG4gICAgICAgIGRpYWw6ICdhc3NldHMvYXVkaW8vc2Z4X2RpYWwud2F2JyxcbiAgICAgICAgbG9ja19idWRnZXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2tfYnVkZ2V0LndhdicsXG4gICAgICAgIGJ1YmJsZTogJ2Fzc2V0cy9hdWRpby9zZnhfYnViYmxlLndhdicsXG4gICAgICAgIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgICAgICAgd2ludGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF93aW50ZXIud2F2JyxcbiAgICAgICAgY3Jpc2lzOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmlzaXMud2F2JyxcbiAgICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF91bmxvY2sud2F2JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwge1xuICAgICAgcmF0ZSxcbiAgICAgIGppdHRlcjoga2V5ID09PSAnZGlhbCcgfHwga2V5ID09PSAnYnViYmxlJyA/IDAuMDYgOiAwLFxuICAgICAgbWluR2FwTXM6IGtleSA9PT0gJ2RpYWwnID8gNjUgOiAxMjAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm1hbmFnZXIuc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBjaXZpY0F1ZGlvID0gbmV3IENpdmljQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBERVBBUlRNRU5UUyB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQnVkZ2V0TWV0cmljcywgQnVpbGRpbmdIZWFsdGgsIERlcGFydG1lbnRJZCwgU2ltU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQnVpbGRpbmdQbGFjZW1lbnQge1xuICBpZDogRGVwYXJ0bWVudElkIHwgJ3Rvd25IYWxsJyB8ICdyZXNpZGVudGlhbDEnIHwgJ3Jlc2lkZW50aWFsMic7XG4gIHNwcml0ZUtleTogc3RyaW5nO1xuICBsYWJlbDogc3RyaW5nO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbiAgZGVwdElkPzogRGVwYXJ0bWVudElkO1xufVxuXG5jb25zdCBXT1JMRF9XID0gMjA0ODtcbmNvbnN0IFdPUkxEX0ggPSAxMDI0O1xuXG5jb25zdCBCVUlMRElOR19MQVlPVVQ6IEJ1aWxkaW5nUGxhY2VtZW50W10gPSBbXG4gIHsgaWQ6ICd0b3duSGFsbCcsIHNwcml0ZUtleTogJ2J1aWxkaW5nX3Rvd25faGFsbCcsIGxhYmVsOiAnVG93biBIYWxsJywgeDogODkwLCB5OiAyODUsIHNjYWxlOiAwLjY4IH0sXG4gIHsgaWQ6ICd3YXRlclBpcGVzJywgc3ByaXRlS2V5OiAnYnVpbGRpbmdfd2F0ZXJfd29ya3MnLCBsYWJlbDogJ1dhdGVyIFdvcmtzJywgeDogMTI5NSwgeTogMzQ1LCBzY2FsZTogMC42NCwgZGVwdElkOiAnd2F0ZXJQaXBlcycgfSxcbiAgeyBpZDogJ3NjaG9vbHMnLCBzcHJpdGVLZXk6ICdidWlsZGluZ19zY2hvb2wnLCBsYWJlbDogJ1B1YmxpYyBTY2hvb2wnLCB4OiA0NjUsIHk6IDQ0NSwgc2NhbGU6IDAuNjQsIGRlcHRJZDogJ3NjaG9vbHMnIH0sXG4gIHsgaWQ6ICdmaXJlRW1zJywgc3ByaXRlS2V5OiAnYnVpbGRpbmdfZmlyZV9lbXMnLCBsYWJlbDogJ0ZpcmUgJiBFTVMnLCB4OiAxMjIwLCB5OiA1NzUsIHNjYWxlOiAwLjYyLCBkZXB0SWQ6ICdmaXJlRW1zJyB9LFxuICB7IGlkOiAnbGlicmFyaWVzJywgc3ByaXRlS2V5OiAnYnVpbGRpbmdfbGlicmFyeScsIGxhYmVsOiAnUHVibGljIExpYnJhcnknLCB4OiA2NzUsIHk6IDYwMCwgc2NhbGU6IDAuNjIsIGRlcHRJZDogJ2xpYnJhcmllcycgfSxcbiAgeyBpZDogJ3RyYW5zaXQnLCBzcHJpdGVLZXk6ICdidWlsZGluZ190cmFuc2l0JywgbGFiZWw6ICdUcmFuc2l0IEh1YicsIHg6IDk2NSwgeTogNzQ1LCBzY2FsZTogMC42OCwgZGVwdElkOiAndHJhbnNpdCcgfSxcbiAgeyBpZDogJ3Jlc2lkZW50aWFsMScsIHNwcml0ZUtleTogJ2J1aWxkaW5nX3Jlc2lkZW50aWFsJywgbGFiZWw6ICdXZXN0c2lkZSBIb21lcycsIHg6IDM0NSwgeTogNzA1LCBzY2FsZTogMC42IH0sXG4gIHsgaWQ6ICdyZXNpZGVudGlhbDInLCBzcHJpdGVLZXk6ICdidWlsZGluZ19yZXNpZGVudGlhbCcsIGxhYmVsOiAnUml2ZXJ2aWV3IEhvbWVzJywgeDogMTQxMCwgeTogNzM1LCBzY2FsZTogMC42IH0sXG5dO1xuXG5pbnRlcmZhY2UgQnVpbGRpbmdWaXN1YWwge1xuICBwbGFjZW1lbnQ6IEJ1aWxkaW5nUGxhY2VtZW50O1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZ0dmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBsYWJlbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhlYWx0aDogQnVpbGRpbmdIZWFsdGg7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3BlZWNoQnViYmxlIHtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBleHBpcmVzQXQ6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNub3dGbGFrZSB7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFdhdGVyRHJvcCB7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBDaXR5U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJ1aWxkaW5ncyA9IG5ldyBNYXA8c3RyaW5nLCBCdWlsZGluZ1Zpc3VhbD4oKTtcbiAgcHJpdmF0ZSBidWJibGVzOiBTcGVlY2hCdWJibGVbXSA9IFtdO1xuICBwcml2YXRlIHNub3dGbGFrZXM6IFNub3dGbGFrZVtdID0gW107XG4gIHByaXZhdGUgd2F0ZXJEcm9wczogV2F0ZXJEcm9wW10gPSBbXTtcbiAgcHJpdmF0ZSB3aW50ZXJUaW50T3ZlcmxheTogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBpcGVCdXJzdEJhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGlwZUJ1cnN0QWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgd2ludGVyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZWxhcHNlZFNlYyA9IDA7XG4gIHByaXZhdGUgd2F0ZXJTcGF3bkFjY3VtID0gMDtcbiAgcHJpdmF0ZSBvblNlbGVjdEJ1aWxkaW5nPzogKGRlcHRJZDogRGVwYXJ0bWVudElkKSA9PiB2b2lkO1xuICBwcml2YXRlIGN1cnJlbnRTZWxlY3RlZERlcHQ6IERlcGFydG1lbnRJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwZW5kaW5nU3RhdGU6IHsgc3RhdGU6IFNpbVN0YXRlOyBtZXRyaWNzOiBCdWRnZXRNZXRyaWNzIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NpdHlTY2VuZScgfSk7XG4gIH1cblxuICBzZXRTZWxlY3RDYWxsYmFjayhjYjogKGRlcHRJZDogRGVwYXJ0bWVudElkKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vblNlbGVjdEJ1aWxkaW5nID0gY2I7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2l0eV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY2l0eV9tZWFkb3dfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdidWlsZGluZ190b3duX2hhbGwnLCAnYXNzZXRzL3Nwcml0ZXMvYnVpbGRpbmdfdG93bl9oYWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnVpbGRpbmdfc2Nob29sJywgJ2Fzc2V0cy9zcHJpdGVzL2J1aWxkaW5nX3NjaG9vbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1aWxkaW5nX3RyYW5zaXQnLCAnYXNzZXRzL3Nwcml0ZXMvYnVpbGRpbmdfdHJhbnNpdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1aWxkaW5nX2ZpcmVfZW1zJywgJ2Fzc2V0cy9zcHJpdGVzL2J1aWxkaW5nX2ZpcmVfZW1zLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnVpbGRpbmdfbGlicmFyeScsICdhc3NldHMvc3ByaXRlcy9idWlsZGluZ19saWJyYXJ5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnVpbGRpbmdfd2F0ZXJfd29ya3MnLCAnYXNzZXRzL3Nwcml0ZXMvYnVpbGRpbmdfd2F0ZXJfd29ya3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdidWlsZGluZ19yZXNpZGVudGlhbCcsICdhc3NldHMvc3ByaXRlcy9idWlsZGluZ19yZXNpZGVudGlhbC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIHN0YXRlIGNsZWFubHlcbiAgICB0aGlzLmJ1aWxkaW5ncy5jbGVhcigpO1xuICAgIHRoaXMuYnViYmxlcyA9IFtdO1xuICAgIHRoaXMuc25vd0ZsYWtlcyA9IFtdO1xuICAgIHRoaXMud2F0ZXJEcm9wcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy53YXRlclNwYXduQWNjdW0gPSAwO1xuICAgIHRoaXMuY3VycmVudFNlbGVjdGVkRGVwdCA9IG51bGw7XG4gICAgdGhpcy5pc1JlYWR5ID0gdHJ1ZTtcblxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJhY2tncm91bmRDb2xvcignIzVjYTk0OScpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJvdW5kcygwLCAwLCBXT1JMRF9XLCBXT1JMRF9IKTtcblxuICAgIC8vIEJhY2tncm91bmQgZ3JvdW5kIHBsYW5lXG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5pbWFnZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsICdjaXR5X2JnJyk7XG4gICAgYmcuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBiZy5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSB3aW50ZXIgYXRtb3NwaGVyaWMgb3ZlcmxheSAoYWxwaGEgMCB1bmxlc3Mgd2ludGVyIHN0b3JtKVxuICAgIHRoaXMud2ludGVyVGludE92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsIFdPUkxEX1csIFdPUkxEX0gsIDB4Y2JlOGZmLCAwKVxuICAgICAgLnNldERlcHRoKDUwMCk7XG5cbiAgICAvLyBQbGFjZSBidWlsZGluZ3Mgc29ydGVkIGJ5IFkgZm9yIHByb3BlciBpc29tZXRyaWMgcGFpbnRlcidzIG9yZGVyXG4gICAgY29uc3Qgc29ydGVkID0gWy4uLkJVSUxESU5HX0xBWU9VVF0uc29ydCgoYSwgYikgPT4gYS55IC0gYi55KTtcbiAgICBmb3IgKGNvbnN0IGIgb2Ygc29ydGVkKSB7XG4gICAgICBjb25zdCByaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aChiLnkgLSAxMCk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZShiLngsIGIueSwgYi5zcHJpdGVLZXkpO1xuICAgICAgc3ByaXRlLnNldE9yaWdpbigwLjUsIDAuNzIpO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKGIuc2NhbGUpO1xuICAgICAgc3ByaXRlLnNldERlcHRoKGIueSk7XG5cbiAgICAgIC8vIEludGVyYWN0aXZlIHRhcC9jbGljayBvbiBkZXBhcnRtZW50IGJ1aWxkaW5nc1xuICAgICAgaWYgKGIuZGVwdElkKSB7XG4gICAgICAgIHNwcml0ZS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICAgIHNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5vblNlbGVjdEJ1aWxkaW5nPy4oYi5kZXB0SWQhKTtcbiAgICAgICAgICB0aGlzLnB1bHNlQnVpbGRpbmcoYi5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgICBzcHJpdGUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICAgICAgICBzY2FsZTogYi5zY2FsZSAqIDEuMDUsXG4gICAgICAgICAgICBkdXJhdGlvbjogMTEwLFxuICAgICAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0pO1xuICAgICAgICBzcHJpdGUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgICAgIHNjYWxlOiBiLnNjYWxlLFxuICAgICAgICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYW4gcmVhZGFibGUgZmxvYXRpbmcgbGFiZWwgcGlsbCBiZW5lYXRoIGJ1aWxkaW5nIGJhc2VcbiAgICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKGIueSArIDQwKTtcbiAgICAgIGNvbnN0IGxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KGIueCwgYi55ICsgNDAsIGIubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZkZjcnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoYi55ICsgNDEpO1xuXG4gICAgICBjb25zdCB2aXN1YWw6IEJ1aWxkaW5nVmlzdWFsID0ge1xuICAgICAgICBwbGFjZW1lbnQ6IGIsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcmluZ0dmeCxcbiAgICAgICAgbGFiZWxCZyxcbiAgICAgICAgbGFiZWxUZXh0LFxuICAgICAgICBoZWFsdGg6ICdoZWFsdGh5JyxcbiAgICAgICAgYmFzZVNjYWxlOiBiLnNjYWxlLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYnVpbGRpbmdzLnNldChiLmlkLCB2aXN1YWwpO1xuICAgICAgdGhpcy5kcmF3TGFiZWxQaWxsKHZpc3VhbCk7XG4gICAgfVxuXG4gICAgLy8gUGlwZSBidXJzdCBhbGVydCBiYWRnZSAoaGlkZGVuIHVudGlsIGEgd2F0ZXIgbWFpbiBidXJzdHMpXG4gICAgdGhpcy5jcmVhdGVQaXBlQnVyc3RCYWRnZSgpO1xuXG4gICAgLy8gUHJlLWNyZWF0ZSByZXVzYWJsZSBzbm93IHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgY29uc3QgZmxha2UgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgV09STERfVyksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigwLCBXT1JMRF9IKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDMsIDYpLFxuICAgICAgICAgIDB4ZmZmZmZmLFxuICAgICAgICAgIDAuODVcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoNjUwKVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLnNub3dGbGFrZXMucHVzaCh7XG4gICAgICAgIGdmeDogZmxha2UsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTQ1LCAtMTUpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDY1LCAxMzApLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gUmVzcG9uc2l2ZSBjYW1lcmEgZnJhbWluZ1xuICAgIHRoaXMudXBkYXRlQ2FtZXJhTGF5b3V0KCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy51cGRhdGVDYW1lcmFMYXlvdXQoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaXNSZWFkeSA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMucGVuZGluZ1N0YXRlKSB7XG4gICAgICB0aGlzLnN5bmNTdGF0ZSh0aGlzLnBlbmRpbmdTdGF0ZS5zdGF0ZSwgdGhpcy5wZW5kaW5nU3RhdGUubWV0cmljcyk7XG4gICAgICB0aGlzLnBlbmRpbmdTdGF0ZSA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVQaXBlQnVyc3RCYWRnZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3YXRlciA9IHRoaXMuYnVpbGRpbmdzLmdldCgnd2F0ZXJQaXBlcycpO1xuICAgIGNvbnN0IGJ4ID0gd2F0ZXIgPyB3YXRlci5wbGFjZW1lbnQueCAtIDg1IDogMTIxMDtcbiAgICBjb25zdCBieSA9IHdhdGVyID8gd2F0ZXIucGxhY2VtZW50LnkgKyA0MiA6IDM4NztcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihieCwgYnkpLnNldERlcHRoKDcwMCkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGJnLmZpbGxTdHlsZSgweGRjMjYyNiwgMC45Nik7XG4gICAgYmcubGluZVN0eWxlKDMsIDB4ZmZmZmZmLCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLTg2LCAtMjIsIDE3MiwgNDQsIDE0KTtcbiAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtODYsIC0yMiwgMTcyLCA0NCwgMTQpO1xuXG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdQSVBFIEJVUlNUIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiTGlsaXRhIE9uZVwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2JnLCB0eHRdKTtcbiAgICB0aGlzLnBpcGVCdXJzdEJhZGdlID0gY29udGFpbmVyO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNhbWVyYUxheW91dCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FtZXJhcz8ubWFpbikgcmV0dXJuO1xuICAgIGNvbnN0IHZ3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCB2aCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gTWluaW11bSB6b29tIHRoYXQgZ3VhcmFudGVlcyB0aGUgMjA0OHgxMDI0IG1lYWRvdyBiYWNrZ3JvdW5kIGNvdmVycyAxMDAlIG9mIHRoZSB2aWV3cG9ydFxuICAgIGNvbnN0IGNvdmVyWm9vbSA9IE1hdGgubWF4KHZ3IC8gV09STERfVywgdmggLyBXT1JMRF9IKTtcblxuICAgIC8vIFJlc2VydmUgc3BhY2UgZm9yIHJpZ2h0LXNpZGUgYnVkZ2V0IHBhbmVsIG9uIGRlc2t0b3AvbGFuZHNjYXBlICg+IDY0MHB4KVxuICAgIGNvbnN0IHBhbmVsV2lkdGggPSB2dyA+IDkwMCA/IDM5MCA6IHZ3ID4gNjQwID8gMzMwIDogMDtcbiAgICBjb25zdCB1c2FibGVXID0gTWF0aC5tYXgoMzIwLCB2dyAtIHBhbmVsV2lkdGgpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgyNjAsIHZoIC0gNTYpO1xuXG4gICAgY29uc3QgZml0Wm9vbSA9IE1hdGgubWluKHVzYWJsZVcgLyAxMjgwLCB1c2FibGVIIC8gNzYwKTtcbiAgICBjb25zdCB6b29tID0gTWF0aC5tYXgoY292ZXJab29tLCBNYXRoLm1pbigxLjA1LCBmaXRab29tKSk7XG5cbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRab29tKHpvb20pO1xuXG4gICAgLy8gQ2VudGVyIHRoZSBjaXZpYyBjb3JlIGF0ICg4NjUsIDUxNSkgaW5zaWRlIHRoZSBvcGVuIGxlZnQgYXJlYVxuICAgIGNvbnN0IG9mZnNldFdvcmxkWCA9IChwYW5lbFdpZHRoICogMC40OCkgLyB6b29tO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLmNlbnRlck9uKDg2NSArIG9mZnNldFdvcmxkWCwgNTE1KTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUoc3RhdGU6IFNpbVN0YXRlLCBtZXRyaWNzOiBCdWRnZXRNZXRyaWNzKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzUmVhZHkpIHtcbiAgICAgIHRoaXMucGVuZGluZ1N0YXRlID0geyBzdGF0ZSwgbWV0cmljcyB9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuY3VycmVudFNlbGVjdGVkRGVwdCA9IHN0YXRlLnNlbGVjdGVkRGVwdDtcbiAgICB0aGlzLnBpcGVCdXJzdEFjdGl2ZSA9IHN0YXRlLnBpcGVCdXJzdEFjdGl2ZTtcbiAgICB0aGlzLndpbnRlckFjdGl2ZSA9IHN0YXRlLndpbnRlclNldmVyaXR5ID09PSAnc2V2ZXJlJyB8fCAoc3RhdGUud2ludGVyU2V2ZXJpdHkgPT09ICdtb2RlcmF0ZScgJiYgc3RhdGUueWVhciA+IDEpO1xuXG4gICAgLy8gVXBkYXRlIGVhY2ggYnVpbGRpbmcncyBoZWFsdGggc3RhdGVcbiAgICBmb3IgKGNvbnN0IGRlcHQgb2YgREVQQVJUTUVOVFMpIHtcbiAgICAgIGNvbnN0IHYgPSB0aGlzLmJ1aWxkaW5ncy5nZXQoZGVwdC5pZCk7XG4gICAgICBpZiAodikge1xuICAgICAgICB2LmhlYWx0aCA9IG1ldHJpY3MuZGVwYXJ0bWVudEhlYWx0aFtkZXB0LmlkXTtcbiAgICAgICAgdGhpcy5kcmF3TGFiZWxQaWxsKHYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRvd24gaGFsbCByZWZsZWN0cyBvdmVyYWxsIGFwcHJvdmFsXG4gICAgY29uc3QgdGggPSB0aGlzLmJ1aWxkaW5ncy5nZXQoJ3Rvd25IYWxsJyk7XG4gICAgaWYgKHRoKSB7XG4gICAgICB0aC5oZWFsdGggPSBzdGF0ZS5hcHByb3ZhbCA+PSA2NSA/ICdoZWFsdGh5JyA6IHN0YXRlLmFwcHJvdmFsID49IDQyID8gJ3N0cmFpbmVkJyA6ICdjcml0aWNhbCc7XG4gICAgICB0aGlzLmRyYXdMYWJlbFBpbGwodGgpO1xuICAgIH1cblxuICAgIC8vIFJlc2lkZW50aWFsIG5laWdoYm9yaG9vZHMgcmVmbGVjdCB0YXggYnVyZGVuICYgYXBwcm92YWxcbiAgICBjb25zdCByZXNIZWFsdGg6IEJ1aWxkaW5nSGVhbHRoID1cbiAgICAgIHN0YXRlLnNhbGVzVGF4UmF0ZSA+PSA2LjUgfHwgc3RhdGUucHJvcGVydHlUYXhSYXRlID49IDIuMiB8fCBzdGF0ZS5hcHByb3ZhbCA8IDQyXG4gICAgICAgID8gJ2NyaXRpY2FsJ1xuICAgICAgICA6IHN0YXRlLnNhbGVzVGF4UmF0ZSA+PSA1LjUgfHwgc3RhdGUucHJvcGVydHlUYXhSYXRlID49IDEuOSB8fCBzdGF0ZS5hcHByb3ZhbCA8IDYyXG4gICAgICAgICAgPyAnc3RyYWluZWQnXG4gICAgICAgICAgOiAnaGVhbHRoeSc7XG4gICAgZm9yIChjb25zdCBrZXkgb2YgWydyZXNpZGVudGlhbDEnLCAncmVzaWRlbnRpYWwyJ10pIHtcbiAgICAgIGNvbnN0IHJ2ID0gdGhpcy5idWlsZGluZ3MuZ2V0KGtleSk7XG4gICAgICBpZiAocnYpIHtcbiAgICAgICAgcnYuaGVhbHRoID0gcmVzSGVhbHRoO1xuICAgICAgICB0aGlzLmRyYXdMYWJlbFBpbGwocnYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnBpcGVCdXJzdEJhZGdlKSB7XG4gICAgICB0aGlzLnBpcGVCdXJzdEJhZGdlLnNldFZpc2libGUodGhpcy5waXBlQnVyc3RBY3RpdmUpO1xuICAgIH1cbiAgICBpZiAodGhpcy53aW50ZXJUaW50T3ZlcmxheSkge1xuICAgICAgY29uc3QgdGFyZ2V0QWxwaGEgPSBzdGF0ZS53aW50ZXJTZXZlcml0eSA9PT0gJ3NldmVyZScgPyAwLjIyIDogc3RhdGUud2ludGVyU2V2ZXJpdHkgPT09ICdtb2RlcmF0ZScgJiYgc3RhdGUueWVhciA+IDEgPyAwLjEgOiAwO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy53aW50ZXJUaW50T3ZlcmxheSxcbiAgICAgICAgYWxwaGE6IHRhcmdldEFscGhhLFxuICAgICAgICBkdXJhdGlvbjogNDAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLnNub3dGbGFrZXMpIHtcbiAgICAgIGYuZ2Z4LnNldFZpc2libGUodGhpcy53aW50ZXJBY3RpdmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhYmVsUGlsbCh2OiBCdWlsZGluZ1Zpc3VhbCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB2LmxhYmVsQmc7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHBhZFggPSAxNDtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTA2LCB2LmxhYmVsVGV4dC53aWR0aCArIHBhZFggKiAyICsgMTIpO1xuICAgIGNvbnN0IGggPSAzMDtcbiAgICBjb25zdCBjeCA9IHYucGxhY2VtZW50Lng7XG4gICAgY29uc3QgY3kgPSB2LnBsYWNlbWVudC55ICsgNDI7XG5cbiAgICBjb25zdCBpc1NlbGVjdGVkID0gQm9vbGVhbih2LnBsYWNlbWVudC5kZXB0SWQgJiYgdi5wbGFjZW1lbnQuZGVwdElkID09PSB0aGlzLmN1cnJlbnRTZWxlY3RlZERlcHQpO1xuICAgIGNvbnN0IGJvcmRlckNvbCA9IGlzU2VsZWN0ZWQgPyAweGZhY2MxNSA6IDB4MTYyNDNkO1xuICAgIGNvbnN0IGRvdENvbCA9IHYuaGVhbHRoID09PSAnaGVhbHRoeScgPyAweDIyYzU1ZSA6IHYuaGVhbHRoID09PSAnc3RyYWluZWQnID8gMHhmNTllMGIgOiAweGVmNDQ0NDtcblxuICAgIGcuZmlsbFN0eWxlKDB4MTYyNDNkLCAwLjkpO1xuICAgIGcubGluZVN0eWxlKGlzU2VsZWN0ZWQgPyAzIDogMiwgYm9yZGVyQ29sLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjeCAtIHcgLyAyLCBjeSAtIGggLyAyLCB3LCBoLCAxMik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIHcgLyAyLCBjeSAtIGggLyAyLCB3LCBoLCAxMik7XG5cbiAgICAvLyBTdGF0dXMgZG90IG9uIGxlZnQgb2YgcGlsbFxuICAgIGcuZmlsbFN0eWxlKGRvdENvbCwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4IC0gdyAvIDIgKyAxMywgY3ksIDUuNSk7XG5cbiAgICB2LmxhYmVsVGV4dC5zZXRQb3NpdGlvbihjeCArIDYsIGN5KTtcbiAgfVxuXG4gIHB1YmxpYyBwdWxzZUJ1aWxkaW5nKGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB2ID0gdGhpcy5idWlsZGluZ3MuZ2V0KGlkKTtcbiAgICBpZiAoIXYpIHJldHVybjtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2Yodi5zcHJpdGUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB2LnNwcml0ZSxcbiAgICAgIHNjYWxlWDogdi5iYXNlU2NhbGUgKiAxLjA5LFxuICAgICAgc2NhbGVZOiB2LmJhc2VTY2FsZSAqIDEuMDksXG4gICAgICBkdXJhdGlvbjogMTIwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGNlbGVicmF0ZVllYXIoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMuYnVpbGRpbmdzLnZhbHVlcygpKSB7XG4gICAgICBpZiAodi5oZWFsdGggPT09ICdoZWFsdGh5Jykge1xuICAgICAgICB0aGlzLnB1bHNlQnVpbGRpbmcodi5wbGFjZW1lbnQuaWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93UmVzaWRlbnRCdWJibGUoXG4gICAgdGFyZ2V0OiBEZXBhcnRtZW50SWQgfCAncmVzaWRlbnRpYWwnIHwgJ3Rvd25IYWxsJyxcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgdG9uZTogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2JhZCdcbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzUmVhZHkpIHJldHVybjtcblxuICAgIGNvbnN0IHRhcmdldEtleSA9XG4gICAgICB0YXJnZXQgPT09ICdyZXNpZGVudGlhbCdcbiAgICAgICAgPyBNYXRoLnJhbmRvbSgpIDwgMC41XG4gICAgICAgICAgPyAncmVzaWRlbnRpYWwxJ1xuICAgICAgICAgIDogJ3Jlc2lkZW50aWFsMidcbiAgICAgICAgOiB0YXJnZXQ7XG4gICAgY29uc3QgYiA9IHRoaXMuYnVpbGRpbmdzLmdldCh0YXJnZXRLZXkpO1xuICAgIGlmICghYikgcmV0dXJuO1xuXG4gICAgLy8gS2VlcCBhdCBtb3N0IDIgYWN0aXZlIHNwZWVjaCBidWJibGVzIHNvIHRoZSBtYXAgc3RheXMgY2xlYW5cbiAgICB3aGlsZSAodGhpcy5idWJibGVzLmxlbmd0aCA+PSAyKSB7XG4gICAgICBjb25zdCBvbGRlc3QgPSB0aGlzLmJ1YmJsZXMuc2hpZnQoKTtcbiAgICAgIG9sZGVzdD8uY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG5cbiAgICBjb25zdCBieCA9IFBoYXNlci5NYXRoLkNsYW1wKGIucGxhY2VtZW50LngsIDMwMCwgMTE4MCk7XG4gICAgY29uc3QgYnkgPSBNYXRoLm1heCgxMjAsIGIucGxhY2VtZW50LnkgLSAxMjApO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKGJ4LCBieSkuc2V0RGVwdGgoOTAwKTtcbiAgICBjb25zdCBhY2NlbnQgPSB0b25lID09PSAnZ29vZCcgPyAweDE2YTM0YSA6IHRvbmUgPT09ICd3YXJuJyA/IDB4ZDk3NzA2IDogMHhkYzI2MjY7XG5cbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMxNjI0M2QnLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogMjgwIH0sXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxNzAsIHR4dC53aWR0aCArIDMyKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoNDYsIHR4dC5oZWlnaHQgKyAyNCk7XG5cbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmZGY3LCAwLjk4KTtcbiAgICBiZy5saW5lU3R5bGUoMywgMHgxNjI0M2QsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTYpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxNik7XG5cbiAgICAvLyBDb2xvcmVkIHRvcCBhY2NlbnQgYmFyXG4gICAgYmcuZmlsbFN0eWxlKGFjY2VudCwgMSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiArIDgsIC1oIC8gMiArIDQsIHcgLSAxNiwgNSwgMyk7XG5cbiAgICAvLyBTcGVlY2ggYnViYmxlIHBvaW50ZXIgdHJpYW5nbGVcbiAgICBiZy5maWxsU3R5bGUoMHhmZmZkZjcsIDEpO1xuICAgIGJnLmZpbGxUcmlhbmdsZSgtMTAsIGggLyAyIC0gMiwgMTAsIGggLyAyIC0gMiwgMCwgaCAvIDIgKyAxNCk7XG4gICAgYmcubGluZVN0eWxlKDMsIDB4MTYyNDNkLCAxKTtcbiAgICBiZy5saW5lQmV0d2VlbigtMTAsIGggLyAyLCAwLCBoIC8gMiArIDE0KTtcbiAgICBiZy5saW5lQmV0d2VlbigxMCwgaCAvIDIsIDAsIGggLyAyICsgMTQpO1xuXG4gICAgY29udGFpbmVyLmFkZChbYmcsIHR4dF0pO1xuICAgIGNvbnRhaW5lci5zZXRTY2FsZSgwLjMpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBjb250YWluZXIsXG4gICAgICBzY2FsZTogMSxcbiAgICAgIHk6IGJ5IC0gMTAsXG4gICAgICBkdXJhdGlvbjogMjIwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1YmJsZXMucHVzaCh7XG4gICAgICBjb250YWluZXIsXG4gICAgICBleHBpcmVzQXQ6IHRoaXMuZWxhcHNlZFNlYyArIDQuNCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0U2VjO1xuXG4gICAgLy8gMS4gQW5pbWF0ZSBpc29tZXRyaWMgc3RhdHVzIGdsb3dzICYgcHVsc2luZyB3YXJuaW5nIHJpbmdzIGJlbmVhdGggYnVpbGRpbmdzXG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMuYnVpbGRpbmdzLnZhbHVlcygpKSB7XG4gICAgICBjb25zdCBnID0gdi5yaW5nR2Z4O1xuICAgICAgZy5jbGVhcigpO1xuICAgICAgY29uc3QgY3ggPSB2LnBsYWNlbWVudC54O1xuICAgICAgY29uc3QgY3kgPSB2LnBsYWNlbWVudC55ICsgODtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBCb29sZWFuKHYucGxhY2VtZW50LmRlcHRJZCAmJiB2LnBsYWNlbWVudC5kZXB0SWQgPT09IHRoaXMuY3VycmVudFNlbGVjdGVkRGVwdCk7XG5cbiAgICAgIGNvbnN0IGNvbG9yID0gdi5oZWFsdGggPT09ICdoZWFsdGh5JyA/IDB4MjJjNTVlIDogdi5oZWFsdGggPT09ICdzdHJhaW5lZCcgPyAweGY1OWUwYiA6IDB4ZWY0NDQ0O1xuICAgICAgY29uc3QgcHVsc2VTcGVlZCA9IHYuaGVhbHRoID09PSAnY3JpdGljYWwnID8gNS41IDogdi5oZWFsdGggPT09ICdzdHJhaW5lZCcgPyAzLjIgOiAxLjg7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIHB1bHNlU3BlZWQgKyBjeCAqIDAuMDEpO1xuXG4gICAgICBjb25zdCByeCA9IDEyMiArIChpc1NlbGVjdGVkID8gMTIgOiAwKSArIHB1bHNlICogKHYuaGVhbHRoID09PSAnY3JpdGljYWwnID8gMTQgOiA2KTtcbiAgICAgIGNvbnN0IHJ5ID0gcnggKiAwLjUyO1xuXG4gICAgICAvLyBTb2Z0IGdyb3VuZCBzdGF0dXMgZ2xvd1xuICAgICAgZy5maWxsU3R5bGUoY29sb3IsIHYuaGVhbHRoID09PSAnY3JpdGljYWwnID8gMC4yNCArIHB1bHNlICogMC4xNCA6IDAuMTYgKyBwdWxzZSAqIDAuMDYpO1xuICAgICAgZy5maWxsRWxsaXBzZShjeCwgY3ksIHJ4ICogMiwgcnkgKiAyKTtcblxuICAgICAgLy8gQ3Jpc3Agb3V0ZXIgd2FybmluZyByaW5nXG4gICAgICBnLmxpbmVTdHlsZShpc1NlbGVjdGVkID8gNSA6IDMuNSwgY29sb3IsIDAuNzIgKyBwdWxzZSAqIDAuMjgpO1xuICAgICAgZy5zdHJva2VFbGxpcHNlKGN4LCBjeSwgcnggKiAyLCByeSAqIDIpO1xuICAgIH1cblxuICAgIC8vIDIuIEV4cGlyZSBvbGQgc3BlZWNoIGJ1YmJsZXMgc21vb3RobHlcbiAgICBmb3IgKGxldCBpID0gdGhpcy5idWJibGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5idWJibGVzW2ldO1xuICAgICAgaWYgKHRoaXMuZWxhcHNlZFNlYyA+PSBiLmV4cGlyZXNBdCkge1xuICAgICAgICBiLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYnViYmxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gV2ludGVyIHN0b3JtIHNub3cgZHJpZnRcbiAgICBpZiAodGhpcy53aW50ZXJBY3RpdmUpIHtcbiAgICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLnNub3dGbGFrZXMpIHtcbiAgICAgICAgZi5nZngueCArPSBmLnZ4ICogZHRTZWM7XG4gICAgICAgIGYuZ2Z4LnkgKz0gZi52eSAqIGR0U2VjO1xuICAgICAgICBpZiAoZi5nZngueSA+IFdPUkxEX0ggKyAxMCkgZi5nZngueSA9IC0xMDtcbiAgICAgICAgaWYgKGYuZ2Z4LnggPCAtMTApIGYuZ2Z4LnggPSBXT1JMRF9XICsgMTA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gUGlwZSBidXJzdCB3YXRlciBnZXlzZXIgcGFydGljbGVzXG4gICAgaWYgKHRoaXMucGlwZUJ1cnN0QWN0aXZlKSB7XG4gICAgICB0aGlzLndhdGVyU3Bhd25BY2N1bSArPSBkdFNlYztcbiAgICAgIGNvbnN0IHdhdGVyID0gdGhpcy5idWlsZGluZ3MuZ2V0KCd3YXRlclBpcGVzJyk7XG4gICAgICBjb25zdCBneCA9IHdhdGVyID8gd2F0ZXIucGxhY2VtZW50LnggLSA5NSA6IDEzODA7XG4gICAgICBjb25zdCBneSA9IHdhdGVyID8gd2F0ZXIucGxhY2VtZW50LnkgKyA4MiA6IDQ0NTtcblxuICAgICAgd2hpbGUgKHRoaXMud2F0ZXJTcGF3bkFjY3VtID49IDAuMDU1KSB7XG4gICAgICAgIHRoaXMud2F0ZXJTcGF3bkFjY3VtIC09IDAuMDU1O1xuICAgICAgICBjb25zdCBkcm9wID0gdGhpcy5hZGQuY2lyY2xlKGd4LCBneSwgUGhhc2VyLk1hdGguQmV0d2Vlbig0LCA3KSwgMHgzOGJkZjgsIDAuOTIpLnNldERlcHRoKDY4MCk7XG4gICAgICAgIHRoaXMud2F0ZXJEcm9wcy5wdXNoKHtcbiAgICAgICAgICBnZng6IGRyb3AsXG4gICAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtOTUsIDk1KSxcbiAgICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yNDAsIC0xNDApLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuNTUsIDAuOSksXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waXBlQnVyc3RCYWRnZSkge1xuICAgICAgICBjb25zdCBzID0gMSArIDAuMDcgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA3KTtcbiAgICAgICAgdGhpcy5waXBlQnVyc3RCYWRnZS5zZXRTY2FsZShzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy53YXRlckRyb3BzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBkID0gdGhpcy53YXRlckRyb3BzW2ldO1xuICAgICAgZC5saWZlICs9IGR0U2VjO1xuICAgICAgZC52eSArPSA1MjAgKiBkdFNlYztcbiAgICAgIGQuZ2Z4LnggKz0gZC52eCAqIGR0U2VjO1xuICAgICAgZC5nZngueSArPSBkLnZ5ICogZHRTZWM7XG4gICAgICBkLmdmeC5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gZC5saWZlIC8gZC5tYXhMaWZlKSk7XG4gICAgICBpZiAoZC5saWZlID49IGQubWF4TGlmZSkge1xuICAgICAgICBkLmdmeC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMud2F0ZXJEcm9wcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdFNlYyk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBCdWRnZXRNZXRyaWNzLFxuICBCdWlsZGluZ0hlYWx0aCxcbiAgQ2l2aWNFbWVyZ2VuY3ksXG4gIERlcGFydG1lbnRJZCxcbiAgRGVwYXJ0bWVudE1ldGEsXG4gIFBvbGljeUlkLFxuICBQb2xpY3lNZXRhLFxuICBTaW1TdGF0ZSxcbiAgWWVhclJlcG9ydCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERVBBUlRNRU5UUzogRGVwYXJ0bWVudE1ldGFbXSA9IFtcbiAge1xuICAgIGlkOiAnc2Nob29scycsXG4gICAgbmFtZTogJ1B1YmxpYyBTY2hvb2xzJyxcbiAgICBzaG9ydE5hbWU6ICdTY2hvb2xzJyxcbiAgICBjb2xvcjogJyNmNTllMGInLFxuICAgIGJhc2VOZWVkOiAxMC4wLFxuICAgIGRlc2NyaXB0aW9uOiAnRHJpdmVzIGZhbWlseSBncm93dGgsIHN0dWRlbnQgb3V0Y29tZXMsIGFuZCB1bmxvY2tzIFN0YXRlIEVkdWNhdGlvbiBHcmFudCBib251c2VzLicsXG4gICAgdW5kZXJmdW5kV2FybmluZzogJ0Nyb3dkZWQgY2xhc3Nyb29tcyBodXJ0IGFwcHJvdmFsIGFuZCBzbG93IGNpdHkgZ3Jvd3RoLicsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfc2Nob29sJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJhbnNpdCcsXG4gICAgbmFtZTogJ1RyYW5zaXQgSHViJyxcbiAgICBzaG9ydE5hbWU6ICdUcmFuc2l0JyxcbiAgICBjb2xvcjogJyMwZWE1ZTknLFxuICAgIGJhc2VOZWVkOiA2LjUsXG4gICAgZGVzY3JpcHRpb246ICdLZWVwcyBjb21tdXRlcnMgbW92aW5nIGFuZCBib29zdHMgZG93bnRvd24gcmV0YWlsIHNhbGVzIHRheCByZXZlbnVlLicsXG4gICAgdW5kZXJmdW5kV2FybmluZzogJ0J1cyBkZWxheXMgY29vbCBkb3dudG93biByZXRhaWwgYW5kIGZydXN0cmF0ZSBjb21tdXRlcnMuJyxcbiAgICBzcHJpdGVLZXk6ICdidWlsZGluZ190cmFuc2l0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmlyZUVtcycsXG4gICAgbmFtZTogJ0ZpcmUgJiBFTVMnLFxuICAgIHNob3J0TmFtZTogJ0ZpcmUvRU1TJyxcbiAgICBjb2xvcjogJyNlZjQ0NDQnLFxuICAgIGJhc2VOZWVkOiA2LjAsXG4gICAgZGVzY3JpcHRpb246ICdGYXN0IGVtZXJnZW5jeSByZXNwb25zZSBsb3dlcnMgZGFtYWdlIGZyb20gd2ludGVyIHN0b3JtcyBhbmQgY2l2aWMgY3Jpc2VzLicsXG4gICAgdW5kZXJmdW5kV2FybmluZzogJ1Nsb3cgcmVzcG9uc2UgdGltZXMgbWFrZSBlbWVyZ2VuY2llcyBmYXIgbW9yZSBjb3N0bHkuJyxcbiAgICBzcHJpdGVLZXk6ICdidWlsZGluZ19maXJlX2VtcycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpYnJhcmllcycsXG4gICAgbmFtZTogJ1B1YmxpYyBMaWJyYXJpZXMnLFxuICAgIHNob3J0TmFtZTogJ0xpYnJhcmllcycsXG4gICAgY29sb3I6ICcjOGI1Y2Y2JyxcbiAgICBiYXNlTmVlZDogMy41LFxuICAgIGRlc2NyaXB0aW9uOiAnQWZmb3JkYWJsZSBjb21tdW5pdHkgYW5jaG9yIHRoYXQgbGlmdHMgbW9yYWxlIGFuZCBzb2Z0ZW5zIHRheCBmcnVzdHJhdGlvbi4nLFxuICAgIHVuZGVyZnVuZFdhcm5pbmc6ICdTaG9ydGVyIGhvdXJzIHVwc2V0IGZhbWlsaWVzLCBzZW5pb3JzLCBhbmQgc3R1ZGVudHMuJyxcbiAgICBzcHJpdGVLZXk6ICdidWlsZGluZ19saWJyYXJ5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2F0ZXJQaXBlcycsXG4gICAgbmFtZTogJ1dhdGVyIFBpcGVzJyxcbiAgICBzaG9ydE5hbWU6ICdXYXRlcicsXG4gICAgY29sb3I6ICcjMTRiOGE2JyxcbiAgICBiYXNlTmVlZDogNS41LFxuICAgIGRlc2NyaXB0aW9uOiAnTWFpbnRhaW5zIGFnaW5nIHdhdGVyIG1haW5zIGFuZCBmaWx0cmF0aW9uIHRvIHByZXZlbnQgY29zdGx5IHBpcGUgYnVyc3RzLicsXG4gICAgdW5kZXJmdW5kV2FybmluZzogJ1VuZGVyZnVuZGluZyB0cmlnZ2VycyBleHBlbnNpdmUgcGlwZSBidXJzdHMgbmV4dCB5ZWFyIScsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfd2F0ZXJfd29ya3MnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFBPTElDSUVTOiBQb2xpY3lNZXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ2dyZWVuSW5pdGlhdGl2ZXMnLFxuICAgIG5hbWU6ICdHcmVlbiBJbml0aWF0aXZlcycsXG4gICAgdW5sb2NrWWVhcjogMixcbiAgICB1bmxvY2tQb3A6IDQ2NTAwLFxuICAgIGRlc2NyaXB0aW9uOiAnV2VhdGhlcml6ZXMgY2l2aWMgYnVpbGRpbmdzICYgYWRkcyBzb2xhciBtaWNyb2dyaWRzOiAtMzUlIFdpbnRlciBTdG9ybSBjb3N0cywgKyQxLjhNL3lyIEdyZWVuIFN0YXRlIEdyYW50LCArMyBhcHByb3ZhbC95ci4gVXBrZWVwOiAkMS4yTS95ci4nLFxuICAgIGFubnVhbENvc3Q6IDEuMixcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVnYXByb2plY3RHcmFudHMnLFxuICAgIG5hbWU6ICdNZWdhcHJvamVjdCBHcmFudHMnLFxuICAgIHVubG9ja1llYXI6IDMsXG4gICAgdW5sb2NrUG9wOiA0OTUwMCxcbiAgICBkZXNjcmlwdGlvbjogJ1VubG9ja3MgKyQ0LjVNL3lyIGluIG1hdGNoaW5nIFN0YXRlIEluZnJhc3RydWN0dXJlIEdyYW50cyB3aGVuZXZlciBQdWJsaWMgU2Nob29scyBhbmQgVHJhbnNpdCBhcmUgZnVuZGVkIGF0IDg1JSsuJyxcbiAgICBhbm51YWxDb3N0OiAwLjgsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F1c3Rlcml0eU1lYXN1cmVzJyxcbiAgICBuYW1lOiAnQXVzdGVyaXR5IE1lYXN1cmVzJyxcbiAgICB1bmxvY2tZZWFyOiAyLFxuICAgIHVubG9ja1BvcDogNDUwMDAsXG4gICAgZGVzY3JpcHRpb246ICdFbWVyZ2VuY3kgYmVsdC10aWdodGVuaW5nOiBjdXRzIGRlcGFydG1lbnQgYmFzZWxpbmUgbmVlZHMgYnkgMTIlIHRvIGJhbGFuY2UgdGlnaHQgYnVkZ2V0cywgYXQgdGhlIGNvc3Qgb2YgLTUgYXBwcm92YWwveXIgYW5kIHNsb3dlciBncm93dGguJyxcbiAgICBhbm51YWxDb3N0OiAwLjAsXG4gIH0sXG5dO1xuXG5jb25zdCBFTUVSR0VOQ1lfUE9PTDogQ2l2aWNFbWVyZ2VuY3lbXSA9IFtcbiAge1xuICAgIGlkOiAnYnJpZGdlX2NyYWNrJyxcbiAgICB0aXRsZTogJ1JpdmVyZnJvbnQgQnJpZGdlIEZyYWN0dXJlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0luc3BlY3RvcnMgZm91bmQgYSBzdHJ1Y3R1cmFsIGNyYWNrIG9uIHRoZSBjb21tdXRlciBicmlkZ2UuIEltbWVkaWF0ZSBzaG9yaW5nIGlzIHJlcXVpcmVkIHRvIGtlZXAgYnVzZXMgYW5kIHRydWNrcyByb2xsaW5nLicsXG4gICAgY29zdDogNC4yLFxuICAgIGFmZmVjdGVkRGVwdDogJ3RyYW5zaXQnLFxuICAgIGFwcHJvdmFsUGVuYWx0eUlmQ3V0OiA5LFxuICB9LFxuICB7XG4gICAgaWQ6ICdncmlkX3RyYW5zZm9ybWVyJyxcbiAgICB0aXRsZTogJ1N1YnN0YXRpb24gVHJhbnNmb3JtZXIgRmFpbHVyZScsXG4gICAgZGVzY3JpcHRpb246ICdBIHBlYWstbG9hZCBzdXJnZSBrbm9ja2VkIG91dCBhIGRvd250b3duIGVsZWN0cmljYWwgdHJhbnNmb3JtZXIsIHRocmVhdGVuaW5nIHNjaG9vbCBoZWF0aW5nIGFuZCBzdHJlZXRsaWdodHMuJyxcbiAgICBjb3N0OiAzLjgsXG4gICAgYWZmZWN0ZWREZXB0OiAnZmlyZUVtcycsXG4gICAgYXBwcm92YWxQZW5hbHR5SWZDdXQ6IDgsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZsdV9zdXJnZScsXG4gICAgdGl0bGU6ICdXaW50ZXIgRU1TICYgQ2xpbmljIFN1cmdlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0EgcmVnaW9uYWwgZmx1IHdhdmUgc3Bpa2VkIGFtYnVsYW5jZSBjYWxscyBhY3Jvc3MgdG93biwgc3RyYWluaW5nIEZpcmUvRU1TIG92ZXJ0aW1lIGFuZCBtZWRpY2FsIHN1cHBsaWVzLicsXG4gICAgY29zdDogMy41LFxuICAgIGFmZmVjdGVkRGVwdDogJ2ZpcmVFbXMnLFxuICAgIGFwcHJvdmFsUGVuYWx0eUlmQ3V0OiA5LFxuICB9LFxuICB7XG4gICAgaWQ6ICdyb29mX3N0b3JtJyxcbiAgICB0aXRsZTogJ0NpdmljIFJvb2YgV2luZCBEYW1hZ2UnLFxuICAgIGRlc2NyaXB0aW9uOiAnSGlnaCBndXN0cyB0b3JlIHRpbGVzIG9mZiB0aGUgUHVibGljIExpYnJhcnkgYW5kIEVsZW1lbnRhcnkgd2luZ3MsIG5lZWRpbmcgcmFwaWQgd2F0ZXJwcm9vZmluZyBiZWZvcmUgcmFpbiBhcnJpdmVzLicsXG4gICAgY29zdDogMy4yLFxuICAgIGFmZmVjdGVkRGVwdDogJ2xpYnJhcmllcycsXG4gICAgYXBwcm92YWxQZW5hbHR5SWZDdXQ6IDcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21haW5fdmFsdmUnLFxuICAgIHRpdGxlOiAnUHVtcGluZyBTdGF0aW9uIFZhbHZlIFJ1cHR1cmUnLFxuICAgIGRlc2NyaXB0aW9uOiAnQSBoaWdoLXByZXNzdXJlIG1haW4gdmFsdmUgZmFpbGVkIGF0IHRoZSBXYXRlciBXb3JrcywgcmVxdWlyaW5nIG92ZXJuaWdodCByZXBsYWNlbWVudCBjcmV3cy4nLFxuICAgIGNvc3Q6IDQuNSxcbiAgICBhZmZlY3RlZERlcHQ6ICd3YXRlclBpcGVzJyxcbiAgICBhcHByb3ZhbFBlbmFsdHlJZkN1dDogMTAsXG4gIH0sXG5dO1xuXG5mdW5jdGlvbiByb3VuZDEobjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgucm91bmQobiAqIDEwKSAvIDEwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0V2ludGVyRm9yZWNhc3QoeWVhcjogbnVtYmVyKTogeyBzZXZlcml0eTogJ21pbGQnIHwgJ21vZGVyYXRlJyB8ICdzZXZlcmUnOyBiYXNlQ29zdDogbnVtYmVyIH0ge1xuICAvLyBQcmVkaWN0YWJsZSBzZWFzb25hbCBwYXR0ZXJuIHNvIHBsYXllcnMgY2FuIHBsYW4gcmVzZXJ2ZXMhXG4gIGlmICh5ZWFyID09PSAxKSByZXR1cm4geyBzZXZlcml0eTogJ21pbGQnLCBiYXNlQ29zdDogMC4wIH07XG4gIGlmICh5ZWFyICUgMiA9PT0gMCkge1xuICAgIC8vIEV2ZW4geWVhcnMgYnJpbmcgbm90aWNlYWJsZSB3aW50ZXIgc3Rvcm0gc3VyZ2VzXG4gICAgY29uc3QgY29zdCA9IHJvdW5kMSgyLjIgKyBNYXRoLm1pbih5ZWFyLCAxMCkgKiAwLjQ1KTtcbiAgICByZXR1cm4geyBzZXZlcml0eTogeWVhciA+PSA0ID8gJ3NldmVyZScgOiAnbW9kZXJhdGUnLCBiYXNlQ29zdDogY29zdCB9O1xuICB9XG4gIHJldHVybiB7IHNldmVyaXR5OiAnbW9kZXJhdGUnLCBiYXNlQ29zdDogcm91bmQxKDEuMCArIHllYXIgKiAwLjE1KSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbFN0YXRlKGJlc3RTY29yZSA9IDApOiBTaW1TdGF0ZSB7XG4gIGNvbnN0IHdpbnRlciA9IGdldFdpbnRlckZvcmVjYXN0KDEpO1xuICByZXR1cm4ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICB5ZWFyOiAxLFxuICAgIG1heFllYXJzOiA4LFxuICAgIGVuZGxlc3NNb2RlOiBmYWxzZSxcbiAgICBwb3B1bGF0aW9uOiA0NTAwMCxcbiAgICBhcHByb3ZhbDogNzIsXG4gICAgcmVzZXJ2ZXM6IDYuMCxcbiAgICBwcm9wZXJ0eVRheFJhdGU6IDEuNCxcbiAgICBzYWxlc1RheFJhdGU6IDQuMCxcbiAgICBhbGxvY2F0aW9uczoge1xuICAgICAgc2Nob29sczogMTAuMCxcbiAgICAgIHRyYW5zaXQ6IDYuNSxcbiAgICAgIGZpcmVFbXM6IDYuMCxcbiAgICAgIGxpYnJhcmllczogMy41LFxuICAgICAgd2F0ZXJQaXBlczogNS41LFxuICAgIH0sXG4gICAgYWN0aXZlUG9saWNpZXM6IHtcbiAgICAgIGdyZWVuSW5pdGlhdGl2ZXM6IGZhbHNlLFxuICAgICAgbWVnYXByb2plY3RHcmFudHM6IGZhbHNlLFxuICAgICAgYXVzdGVyaXR5TWVhc3VyZXM6IGZhbHNlLFxuICAgIH0sXG4gICAgdW5sb2NrZWRQb2xpY2llczoge1xuICAgICAgZ3JlZW5Jbml0aWF0aXZlczogZmFsc2UsXG4gICAgICBtZWdhcHJvamVjdEdyYW50czogZmFsc2UsXG4gICAgICBhdXN0ZXJpdHlNZWFzdXJlczogZmFsc2UsXG4gICAgfSxcbiAgICBkZWJ0WWVhcnNSZW1haW5pbmc6IDAsXG4gICAgZGVidEFubnVhbFBheW1lbnQ6IDAsXG4gICAgd2ludGVyU2V2ZXJpdHk6IHdpbnRlci5zZXZlcml0eSxcbiAgICB3aW50ZXJCYXNlQ29zdDogd2ludGVyLmJhc2VDb3N0LFxuICAgIHBpcGVVbmRlcmZ1bmRDYXJyeW92ZXI6IDAsXG4gICAgcGlwZUJ1cnN0QWN0aXZlOiBmYWxzZSxcbiAgICBwZW5kaW5nRW1lcmdlbmN5OiBudWxsLFxuICAgIGxhc3RSZXBvcnQ6IG51bGwsXG4gICAgc2NvcmU6IDAsXG4gICAgYmVzdFNjb3JlLFxuICAgIHNlbGVjdGVkRGVwdDogbnVsbCxcbiAgICBnYW1lT3ZlclJlYXNvbjogJycsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTWV0cmljcyhzdGF0ZTogU2ltU3RhdGUpOiBCdWRnZXRNZXRyaWNzIHtcbiAgY29uc3QgcG9wU2NhbGUgPSBzdGF0ZS5wb3B1bGF0aW9uIC8gNDUwMDA7XG4gIGNvbnN0IGF1c3Rlcml0eUZhY3RvciA9IHN0YXRlLmFjdGl2ZVBvbGljaWVzLmF1c3Rlcml0eU1lYXN1cmVzID8gMC44OCA6IDEuMDtcblxuICBjb25zdCBkZXBhcnRtZW50TmVlZHM6IFJlY29yZDxEZXBhcnRtZW50SWQsIG51bWJlcj4gPSB7XG4gICAgc2Nob29sczogcm91bmQxKDEwLjAgKiBwb3BTY2FsZSAqIGF1c3Rlcml0eUZhY3RvciksXG4gICAgdHJhbnNpdDogcm91bmQxKDYuNSAqIHBvcFNjYWxlICogYXVzdGVyaXR5RmFjdG9yKSxcbiAgICBmaXJlRW1zOiByb3VuZDEoNi4wICogcG9wU2NhbGUgKiBhdXN0ZXJpdHlGYWN0b3IpLFxuICAgIGxpYnJhcmllczogcm91bmQxKDMuNSAqIHBvcFNjYWxlICogYXVzdGVyaXR5RmFjdG9yKSxcbiAgICB3YXRlclBpcGVzOiByb3VuZDEoNS41ICogcG9wU2NhbGUgKiBhdXN0ZXJpdHlGYWN0b3IpLFxuICB9O1xuXG4gIGNvbnN0IGRlcGFydG1lbnRSYXRpb3MgPSB7fSBhcyBSZWNvcmQ8RGVwYXJ0bWVudElkLCBudW1iZXI+O1xuICBjb25zdCBkZXBhcnRtZW50SGVhbHRoID0ge30gYXMgUmVjb3JkPERlcGFydG1lbnRJZCwgQnVpbGRpbmdIZWFsdGg+O1xuXG4gIGZvciAoY29uc3QgZGVwdCBvZiBERVBBUlRNRU5UUykge1xuICAgIGNvbnN0IG5lZWQgPSBNYXRoLm1heCgwLjUsIGRlcGFydG1lbnROZWVkc1tkZXB0LmlkXSk7XG4gICAgY29uc3QgcmF0aW8gPSBzdGF0ZS5hbGxvY2F0aW9uc1tkZXB0LmlkXSAvIG5lZWQ7XG4gICAgZGVwYXJ0bWVudFJhdGlvc1tkZXB0LmlkXSA9IHJhdGlvO1xuICAgIGlmIChyYXRpbyA+PSAwLjkpIHtcbiAgICAgIGRlcGFydG1lbnRIZWFsdGhbZGVwdC5pZF0gPSAnaGVhbHRoeSc7XG4gICAgfSBlbHNlIGlmIChyYXRpbyA+PSAwLjY1KSB7XG4gICAgICBkZXBhcnRtZW50SGVhbHRoW2RlcHQuaWRdID0gJ3N0cmFpbmVkJztcbiAgICB9IGVsc2Uge1xuICAgICAgZGVwYXJ0bWVudEhlYWx0aFtkZXB0LmlkXSA9ICdjcml0aWNhbCc7XG4gICAgfVxuICB9XG5cbiAgLy8gU2FsZXMgdGF4IHJlZ3Jlc3NpdmUgY29vbGluZyBlZmZlY3Qgb24gZG93bnRvd24gcmV0YWlsXG4gIGxldCByZXRhaWxNdWx0aXBsaWVyID0gMS4wO1xuICBpZiAoc3RhdGUuc2FsZXNUYXhSYXRlID4gNS4wKSB7XG4gICAgLy8gU3Bpa2luZyBzYWxlcyB0YXggY29vbHMgZG93bnRvd24gcmV0YWlsIHByb2dyZXNzaXZlbHlcbiAgICByZXRhaWxNdWx0aXBsaWVyIC09IChzdGF0ZS5zYWxlc1RheFJhdGUgLSA1LjApICogMC4wNjU7XG4gIH0gZWxzZSBpZiAoc3RhdGUuc2FsZXNUYXhSYXRlIDw9IDMuMCkge1xuICAgIHJldGFpbE11bHRpcGxpZXIgKz0gKDMuMCAtIHN0YXRlLnNhbGVzVGF4UmF0ZSkgKiAwLjAzO1xuICB9XG4gIC8vIEdvb2QgdHJhbnNpdCBsaWZ0cyBkb3dudG93biBmb290IHRyYWZmaWNcbiAgcmV0YWlsTXVsdGlwbGllciArPSBNYXRoLm1heCgtMC4xLCBNYXRoLm1pbigwLjEyLCAoZGVwYXJ0bWVudFJhdGlvcy50cmFuc2l0IC0gMC44NSkgKiAwLjMpKTtcbiAgcmV0YWlsTXVsdGlwbGllciA9IE1hdGgubWF4KDAuNjIsIE1hdGgubWluKDEuMTgsIHJldGFpbE11bHRpcGxpZXIpKTtcblxuICAvLyBSZXZlbnVlIHNvdXJjZXMgKCRNKVxuICBjb25zdCBwcm9wZXJ0eVRheFJldmVudWUgPSByb3VuZDEoc3RhdGUucHJvcGVydHlUYXhSYXRlICogMTMuOCAqIHBvcFNjYWxlKTtcbiAgY29uc3Qgc2FsZXNUYXhSZXZlbnVlID0gcm91bmQxKHN0YXRlLnNhbGVzVGF4UmF0ZSAqIDIuMjUgKiBwb3BTY2FsZSAqIHJldGFpbE11bHRpcGxpZXIpO1xuXG4gIC8vIFN0YXRlIEdyYW50czogYmFzZSArIG1lcml0IGJvbnVzIGZvciBoZWFsdGh5IFNjaG9vbHMgJiBMaWJyYXJpZXMgKyBwb2xpY2llc1xuICBsZXQgc3RhdGVHcmFudHNSZXZlbnVlID0gNC44ICsgKHN0YXRlLnllYXIgLSAxKSAqIDAuMjU7XG4gIGlmIChkZXBhcnRtZW50UmF0aW9zLnNjaG9vbHMgPj0gMC45NSkgc3RhdGVHcmFudHNSZXZlbnVlICs9IDEuMjtcbiAgaWYgKGRlcGFydG1lbnRSYXRpb3MubGlicmFyaWVzID49IDAuOSkgc3RhdGVHcmFudHNSZXZlbnVlICs9IDAuNTtcbiAgaWYgKHN0YXRlLmFjdGl2ZVBvbGljaWVzLmdyZWVuSW5pdGlhdGl2ZXMpIHN0YXRlR3JhbnRzUmV2ZW51ZSArPSAxLjg7XG4gIGlmIChcbiAgICBzdGF0ZS5hY3RpdmVQb2xpY2llcy5tZWdhcHJvamVjdEdyYW50cyAmJlxuICAgIGRlcGFydG1lbnRSYXRpb3Muc2Nob29scyA+PSAwLjg1ICYmXG4gICAgZGVwYXJ0bWVudFJhdGlvcy50cmFuc2l0ID49IDAuODVcbiAgKSB7XG4gICAgc3RhdGVHcmFudHNSZXZlbnVlICs9IDQuNTtcbiAgfVxuICBzdGF0ZUdyYW50c1JldmVudWUgPSByb3VuZDEoc3RhdGVHcmFudHNSZXZlbnVlKTtcblxuICBjb25zdCB0b3RhbFJldmVudWUgPSByb3VuZDEocHJvcGVydHlUYXhSZXZlbnVlICsgc2FsZXNUYXhSZXZlbnVlICsgc3RhdGVHcmFudHNSZXZlbnVlKTtcblxuICAvLyBTcGVuZGluZyAoJE0pXG4gIGNvbnN0IGRlcGFydG1lbnRTcGVuZGluZyA9IHJvdW5kMShcbiAgICBzdGF0ZS5hbGxvY2F0aW9ucy5zY2hvb2xzICtcbiAgICAgIHN0YXRlLmFsbG9jYXRpb25zLnRyYW5zaXQgK1xuICAgICAgc3RhdGUuYWxsb2NhdGlvbnMuZmlyZUVtcyArXG4gICAgICBzdGF0ZS5hbGxvY2F0aW9ucy5saWJyYXJpZXMgK1xuICAgICAgc3RhdGUuYWxsb2NhdGlvbnMud2F0ZXJQaXBlc1xuICApO1xuXG4gIC8vIFdpbnRlciBTdG9ybSBTdXJnZSByZWR1Y2VkIGJ5IEdyZWVuIEluaXRpYXRpdmVzIGFuZCBoZWFsdGh5IEZpcmUvRU1TXG4gIGxldCB3aW50ZXJTdXJnZUNvc3QgPSBzdGF0ZS53aW50ZXJCYXNlQ29zdDtcbiAgaWYgKHN0YXRlLmFjdGl2ZVBvbGljaWVzLmdyZWVuSW5pdGlhdGl2ZXMpIHdpbnRlclN1cmdlQ29zdCAqPSAwLjY1O1xuICBpZiAoZGVwYXJ0bWVudFJhdGlvcy5maXJlRW1zID49IDEuMCkgd2ludGVyU3VyZ2VDb3N0ICo9IDAuOTtcbiAgd2ludGVyU3VyZ2VDb3N0ID0gcm91bmQxKHdpbnRlclN1cmdlQ29zdCk7XG5cbiAgY29uc3QgZGVidFNlcnZpY2VDb3N0ID0gc3RhdGUuZGVidFllYXJzUmVtYWluaW5nID4gMCA/IHJvdW5kMShzdGF0ZS5kZWJ0QW5udWFsUGF5bWVudCkgOiAwO1xuXG4gIGxldCBwb2xpY3lVcGtlZXBDb3N0ID0gMDtcbiAgZm9yIChjb25zdCBwIG9mIFBPTElDSUVTKSB7XG4gICAgaWYgKHN0YXRlLmFjdGl2ZVBvbGljaWVzW3AuaWRdKSBwb2xpY3lVcGtlZXBDb3N0ICs9IHAuYW5udWFsQ29zdDtcbiAgfVxuICBwb2xpY3lVcGtlZXBDb3N0ID0gcm91bmQxKHBvbGljeVVwa2VlcENvc3QpO1xuXG4gIGNvbnN0IHRvdGFsU3BlbmRpbmcgPSByb3VuZDEoZGVwYXJ0bWVudFNwZW5kaW5nICsgd2ludGVyU3VyZ2VDb3N0ICsgZGVidFNlcnZpY2VDb3N0ICsgcG9saWN5VXBrZWVwQ29zdCk7XG4gIGNvbnN0IGJhbGFuY2UgPSByb3VuZDEodG90YWxSZXZlbnVlIC0gdG90YWxTcGVuZGluZyk7XG4gIGNvbnN0IGlzQmFsYW5jZWQgPSBiYWxhbmNlID49IC0wLjAwMTtcblxuICAvLyBXYXRlciBQaXBlIEJ1cnN0IFJpc2sgZm9yIE5FWFQgeWVhclxuICBsZXQgd2F0ZXJCdXJzdFJpc2sgPSAwO1xuICBpZiAoZGVwYXJ0bWVudFJhdGlvcy53YXRlclBpcGVzIDwgMC44NSkge1xuICAgIHdhdGVyQnVyc3RSaXNrID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKCgwLjg1IC0gZGVwYXJ0bWVudFJhdGlvcy53YXRlclBpcGVzKSAqIDIxMCkpO1xuICB9XG5cbiAgLy8gUHJvamVjdGVkIEFwcHJvdmFsIERlbHRhXG4gIGxldCBhcHByb3ZhbERlbHRhID0gMDtcbiAgZm9yIChjb25zdCBkZXB0IG9mIERFUEFSVE1FTlRTKSB7XG4gICAgY29uc3QgciA9IGRlcGFydG1lbnRSYXRpb3NbZGVwdC5pZF07XG4gICAgY29uc3Qgd2VpZ2h0ID0gZGVwdC5pZCA9PT0gJ3NjaG9vbHMnID8gMS4zIDogZGVwdC5pZCA9PT0gJ2xpYnJhcmllcycgPyAxLjE1IDogMS4wO1xuICAgIGlmIChyID49IDEuMDUpIGFwcHJvdmFsRGVsdGEgKz0gMi4yICogd2VpZ2h0O1xuICAgIGVsc2UgaWYgKHIgPj0gMC45KSBhcHByb3ZhbERlbHRhICs9IDAuOSAqIHdlaWdodDtcbiAgICBlbHNlIGlmIChyID49IDAuNykgYXBwcm92YWxEZWx0YSAtPSAyLjAgKiB3ZWlnaHQ7XG4gICAgZWxzZSBhcHByb3ZhbERlbHRhIC09IDUuMiAqIHdlaWdodDtcbiAgfVxuXG4gIC8vIFRheCBpbXBhY3Qgb24gYXBwcm92YWxcbiAgaWYgKHN0YXRlLnByb3BlcnR5VGF4UmF0ZSA+IDEuOCkge1xuICAgIGFwcHJvdmFsRGVsdGEgLT0gKHN0YXRlLnByb3BlcnR5VGF4UmF0ZSAtIDEuOCkgKiA5LjA7XG4gIH0gZWxzZSBpZiAoc3RhdGUucHJvcGVydHlUYXhSYXRlIDw9IDEuMikge1xuICAgIGFwcHJvdmFsRGVsdGEgKz0gKDEuMiAtIHN0YXRlLnByb3BlcnR5VGF4UmF0ZSkgKiA0LjA7XG4gIH1cblxuICBpZiAoc3RhdGUuc2FsZXNUYXhSYXRlID4gNS4wKSB7XG4gICAgLy8gUmVncmVzc2l2ZSBzYWxlcyB0YXggaHVydHMgbG93ZXItaW5jb21lIGhvdXNlaG9sZHMgc3Ryb25nbHlcbiAgICBhcHByb3ZhbERlbHRhIC09IChzdGF0ZS5zYWxlc1RheFJhdGUgLSA1LjApICogMy40O1xuICB9IGVsc2UgaWYgKHN0YXRlLnNhbGVzVGF4UmF0ZSA8PSAzLjApIHtcbiAgICBhcHByb3ZhbERlbHRhICs9ICgzLjAgLSBzdGF0ZS5zYWxlc1RheFJhdGUpICogMS40O1xuICB9XG5cbiAgaWYgKHN0YXRlLmFjdGl2ZVBvbGljaWVzLmdyZWVuSW5pdGlhdGl2ZXMpIGFwcHJvdmFsRGVsdGEgKz0gMztcbiAgaWYgKHN0YXRlLmFjdGl2ZVBvbGljaWVzLmF1c3Rlcml0eU1lYXN1cmVzKSBhcHByb3ZhbERlbHRhIC09IDU7XG5cbiAgY29uc3QgcHJvamVjdGVkQXBwcm92YWxEZWx0YSA9IE1hdGgucm91bmQoYXBwcm92YWxEZWx0YSk7XG5cbiAgcmV0dXJuIHtcbiAgICBwcm9wZXJ0eVRheFJldmVudWUsXG4gICAgc2FsZXNUYXhSZXZlbnVlLFxuICAgIHN0YXRlR3JhbnRzUmV2ZW51ZSxcbiAgICB0b3RhbFJldmVudWUsXG4gICAgZGVwYXJ0bWVudFNwZW5kaW5nLFxuICAgIHdpbnRlclN1cmdlQ29zdCxcbiAgICBkZWJ0U2VydmljZUNvc3QsXG4gICAgcG9saWN5VXBrZWVwQ29zdCxcbiAgICB0b3RhbFNwZW5kaW5nLFxuICAgIGJhbGFuY2UsXG4gICAgaXNCYWxhbmNlZCxcbiAgICByZXRhaWxNdWx0aXBsaWVyLFxuICAgIGRlcGFydG1lbnROZWVkcyxcbiAgICBkZXBhcnRtZW50UmF0aW9zLFxuICAgIGRlcGFydG1lbnRIZWFsdGgsXG4gICAgcHJvamVjdGVkQXBwcm92YWxEZWx0YSxcbiAgICB3YXRlckJ1cnN0UmlzayxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFJlc2lkZW50QnViYmxlRm9yQ2hhbmdlKFxuICBraW5kOiAncHJvcGVydHknIHwgJ3NhbGVzJyB8IERlcGFydG1lbnRJZCxcbiAgc3RhdGU6IFNpbVN0YXRlLFxuICBtZXRyaWNzOiBCdWRnZXRNZXRyaWNzXG4pOiB7IHRhcmdldDogRGVwYXJ0bWVudElkIHwgJ3Jlc2lkZW50aWFsJyB8ICd0b3duSGFsbCc7IHRleHQ6IHN0cmluZzsgdG9uZTogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2JhZCcgfSB7XG4gIGlmIChraW5kID09PSAncHJvcGVydHknKSB7XG4gICAgaWYgKHN0YXRlLnByb3BlcnR5VGF4UmF0ZSA+PSAyLjEpIHtcbiAgICAgIHJldHVybiB7IHRhcmdldDogJ3Jlc2lkZW50aWFsJywgdGV4dDogJ1dob2EhIEhpZ2ggcHJvcGVydHkgdGF4ZXMgYXJlIHNxdWVlemluZyBob21lb3duZXJzIScsIHRvbmU6ICdiYWQnIH07XG4gICAgfVxuICAgIGlmIChzdGF0ZS5wcm9wZXJ0eVRheFJhdGUgPD0gMS4xKSB7XG4gICAgICByZXR1cm4geyB0YXJnZXQ6ICdyZXNpZGVudGlhbCcsIHRleHQ6ICdMb3cgcHJvcGVydHkgdGF4ZXMhIEdyZWF0IHRpbWUgdG8gc2V0dGxlIGRvd24gaGVyZS4nLCB0b25lOiAnZ29vZCcgfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgdGFyZ2V0OiAncmVzaWRlbnRpYWwnLCB0ZXh0OiAnRmFpciBwcm9wZXJ0eSB0YXggcmF0ZVx1MjAxNGtlZXAgb3VyIHNlcnZpY2VzIHN0cm9uZyEnLCB0b25lOiAnZ29vZCcgfTtcbiAgfVxuXG4gIGlmIChraW5kID09PSAnc2FsZXMnKSB7XG4gICAgaWYgKHN0YXRlLnNhbGVzVGF4UmF0ZSA+PSA2LjUpIHtcbiAgICAgIHJldHVybiB7IHRhcmdldDogJ3Jlc2lkZW50aWFsJywgdGV4dDogJ1NwaWtpbmcgc2FsZXMgdGF4IGh1cnRzIGZhbWlsaWVzICYgY29vbHMgZG93bnRvd24gc2hvcHMhJywgdG9uZTogJ2JhZCcgfTtcbiAgICB9XG4gICAgaWYgKHN0YXRlLnNhbGVzVGF4UmF0ZSA+PSA1LjUpIHtcbiAgICAgIHJldHVybiB7IHRhcmdldDogJ3RyYW5zaXQnLCB0ZXh0OiAnRG93bnRvd24gcmV0YWlsIGlzIHNsb3dpbmcgZG93biBmcm9tIHRoYXQgc2FsZXMgdGF4LicsIHRvbmU6ICd3YXJuJyB9O1xuICAgIH1cbiAgICBpZiAoc3RhdGUuc2FsZXNUYXhSYXRlIDw9IDMuMCkge1xuICAgICAgcmV0dXJuIHsgdGFyZ2V0OiAncmVzaWRlbnRpYWwnLCB0ZXh0OiAnQWZmb3JkYWJsZSBzYWxlcyB0YXghIERvd250b3duIGNhZlx1MDBFOXMgYXJlIGJ1c3RsaW5nIScsIHRvbmU6ICdnb29kJyB9O1xuICAgIH1cbiAgICByZXR1cm4geyB0YXJnZXQ6ICd0b3duSGFsbCcsIHRleHQ6ICdTYWxlcyB0YXggbG9va3Mgc3RlYWR5IGZvciBsb2NhbCBtZXJjaGFudHMuJywgdG9uZTogJ2dvb2QnIH07XG4gIH1cblxuICBjb25zdCBoZWFsdGggPSBtZXRyaWNzLmRlcGFydG1lbnRIZWFsdGhba2luZF07XG4gIGNvbnN0IG1lc3NhZ2VzOiBSZWNvcmQ8RGVwYXJ0bWVudElkLCBSZWNvcmQ8QnVpbGRpbmdIZWFsdGgsIHN0cmluZz4+ID0ge1xuICAgIHNjaG9vbHM6IHtcbiAgICAgIGhlYWx0aHk6ICdPdXIgY2xhc3Nyb29tcyBhcmUgdGhyaXZpbmdcdTIwMTRuZXcgc3VwcGxpZXMgYW5kIHRlYWNoZXJzIScsXG4gICAgICBzdHJhaW5lZDogJ0NsYXNzIHNpemVzIGFyZSBjcmVlcGluZyB1cCBhdCB0aGUgcHVibGljIHNjaG9vbC4nLFxuICAgICAgY3JpdGljYWw6ICdTY2hvb2xzIGFyZSBzZXZlcmVseSB1bmRlcmZ1bmRlZCEgUGFyZW50cyBhcmUgc3BlYWtpbmcgb3V0IScsXG4gICAgfSxcbiAgICB0cmFuc2l0OiB7XG4gICAgICBoZWFsdGh5OiAnQnVzZXMgYW5kIHRyYW1zIHJ1biByaWdodCBvbiB0aW1lXHUyMDE0ZG93bnRvd24gaXMgYm9vbWluZyEnLFxuICAgICAgc3RyYWluZWQ6ICdDb21tdXRlcnMgYXJlIHdhaXRpbmcgbG9uZ2VyIGF0IHRoZSBUcmFuc2l0IEh1Yi4nLFxuICAgICAgY3JpdGljYWw6ICdUcmFuc2l0IHJvdXRlcyBzbGFzaGVkISBXb3JrZXJzIGNhbiBiYXJlbHkgcmVhY2ggZG93bnRvd24hJyxcbiAgICB9LFxuICAgIGZpcmVFbXM6IHtcbiAgICAgIGhlYWx0aHk6ICdGaXJlICYgRU1TIGNyZXdzIGFyZSBmdWxseSBzdGFmZmVkIGFuZCByZWFkeSEnLFxuICAgICAgc3RyYWluZWQ6ICdGaXJlaG91c2UgZXF1aXBtZW50IG5lZWRzIGZ1bmRpbmcgYmVmb3JlIHdpbnRlciBoaXRzLicsXG4gICAgICBjcml0aWNhbDogJ1Jlc3BvbnNlIHRpbWVzIGFyZSBkYW5nZXJvdXNseSBzbG93ISBGdW5kIEZpcmUgJiBFTVMhJyxcbiAgICB9LFxuICAgIGxpYnJhcmllczoge1xuICAgICAgaGVhbHRoeTogJ1N0b3J5IGhvdXIgYW5kIHN0dWR5IHJvb21zIGFyZSBwYWNrZWQgYXQgdGhlIExpYnJhcnkhJyxcbiAgICAgIHN0cmFpbmVkOiAnVGhlIFB1YmxpYyBMaWJyYXJ5IGhhZCB0byB0cmltIHdlZWtlbmQgaG91cnMuJyxcbiAgICAgIGNyaXRpY2FsOiAnTGlicmFyeSBzaGVsdmVzIGFyZSBiYXJlXHUyMDE0cmVzaWRlbnRzIG1pc3MgdGhlaXIgY29tbXVuaXR5IGh1YiEnLFxuICAgIH0sXG4gICAgd2F0ZXJQaXBlczoge1xuICAgICAgaGVhbHRoeTogJ1dhdGVyIHByZXNzdXJlIGlzIHNwb3RsZXNzIGFuZCBtYWlucyBhcmUgd2VsbC1tYWludGFpbmVkLicsXG4gICAgICBzdHJhaW5lZDogJ09sZCBwaXBlcyBhcmUgY3JlYWtpbmdcdTIwMTR3YXRjaCBvdXQgZm9yIHdpbnRlciBidXJzdHMhJyxcbiAgICAgIGNyaXRpY2FsOiAnV2FybmluZyEgVW5kZXJmdW5kZWQgd2F0ZXIgcGlwZXMgd2lsbCBidXJzdCBuZXh0IHllYXIhJyxcbiAgICB9LFxuICB9O1xuXG4gIGNvbnN0IHRvbmUgPSBoZWFsdGggPT09ICdoZWFsdGh5JyA/ICdnb29kJyA6IGhlYWx0aCA9PT0gJ3N0cmFpbmVkJyA/ICd3YXJuJyA6ICdiYWQnO1xuICByZXR1cm4geyB0YXJnZXQ6IGtpbmQsIHRleHQ6IG1lc3NhZ2VzW2tpbmRdW2hlYWx0aF0sIHRvbmUgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFkdmFuY2VGaXNjYWxZZWFyKHN0YXRlOiBTaW1TdGF0ZSk6IHtcbiAgcmVwb3J0OiBZZWFyUmVwb3J0O1xuICB0cmlnZ2VyZWRFbWVyZ2VuY3k6IENpdmljRW1lcmdlbmN5IHwgbnVsbDtcbn0ge1xuICBjb25zdCBtZXRyaWNzID0gY29tcHV0ZU1ldHJpY3Moc3RhdGUpO1xuICBjb25zdCBoaWdobGlnaHRzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIC8vIDEuIEFkZCBzdXJwbHVzIHRvIHJlc2VydmVzXG4gIHN0YXRlLnJlc2VydmVzID0gcm91bmQxKHN0YXRlLnJlc2VydmVzICsgbWV0cmljcy5iYWxhbmNlKTtcbiAgaWYgKG1ldHJpY3MuYmFsYW5jZSA+IDAuMikge1xuICAgIGhpZ2hsaWdodHMucHVzaChgQWRkZWQgKyQke21ldHJpY3MuYmFsYW5jZS50b0ZpeGVkKDEpfU0gc3VycGx1cyB0byBDaXR5IFJlc2VydmVzLmApO1xuICB9IGVsc2Uge1xuICAgIGhpZ2hsaWdodHMucHVzaChgUGFzc2VkIGEgcmF6b3Itc2hhcnAgYmFsYW5jZWQgemVyby1kZWZpY2l0IGJ1ZGdldCFgKTtcbiAgfVxuXG4gIC8vIDIuIENoZWNrIGNhcnJ5LW92ZXIgV2F0ZXIgUGlwZSBCdXJzdCBmcm9tIFBSRVZJT1VTIHllYXIncyB1bmRlcmZ1bmRpbmchXG4gIGxldCBwaXBlQnVyc3RPY2N1cnJlZCA9IGZhbHNlO1xuICBsZXQgcGlwZUJ1cnN0Q29zdCA9IDA7XG4gIGlmIChzdGF0ZS5waXBlVW5kZXJmdW5kQ2FycnlvdmVyID49IDM1KSB7XG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBoaWdoLXJpc2sgYnVyc3Qgd2hlbiB3YXRlciBwaXBlcyB3ZXJlIHVuZGVyZnVuZGVkIGxhc3QgeWVhclxuICAgIHBpcGVCdXJzdE9jY3VycmVkID0gdHJ1ZTtcbiAgICBwaXBlQnVyc3RDb3N0ID0gcm91bmQxKDMuMiArIChzdGF0ZS5waXBlVW5kZXJmdW5kQ2FycnlvdmVyIC8gMTAwKSAqIDMuNCk7XG4gICAgc3RhdGUucmVzZXJ2ZXMgPSByb3VuZDEoc3RhdGUucmVzZXJ2ZXMgLSBwaXBlQnVyc3RDb3N0KTtcbiAgICBoaWdobGlnaHRzLnB1c2goYFdBVEVSIE1BSU4gQlVSU1QhIExhc3QgeWVhcidzIHVuZGVyZnVuZGluZyBjb3N0ICQke3BpcGVCdXJzdENvc3QudG9GaXhlZCgxKX1NIGluIGVtZXJnZW5jeSByZXBhaXJzLmApO1xuICB9XG4gIHN0YXRlLnBpcGVCdXJzdEFjdGl2ZSA9IHBpcGVCdXJzdE9jY3VycmVkO1xuXG4gIC8vIFN0b3JlIFRISVMgeWVhcidzIHdhdGVyIHBpcGUgcmlzayBmb3IgTkVYVCB5ZWFyXG4gIHN0YXRlLnBpcGVVbmRlcmZ1bmRDYXJyeW92ZXIgPSBtZXRyaWNzLndhdGVyQnVyc3RSaXNrO1xuICBpZiAobWV0cmljcy53YXRlckJ1cnN0UmlzayA+PSAzNSkge1xuICAgIGhpZ2hsaWdodHMucHVzaChgV2FybmluZzogQWdpbmcgd2F0ZXIgcGlwZXMgYXJlIHVuZGVyZnVuZGVkICgke21ldHJpY3Mud2F0ZXJCdXJzdFJpc2t9JSBidXJzdCByaXNrIG5leHQgeWVhciEpLmApO1xuICB9XG5cbiAgLy8gMy4gV2ludGVyIFN0b3JtIHJlcG9ydCBub3RlXG4gIGlmIChtZXRyaWNzLndpbnRlclN1cmdlQ29zdCA+IDApIHtcbiAgICBoaWdobGlnaHRzLnB1c2goXG4gICAgICBgV2ludGVyIGhlYXRpbmcgJiBzbm93cGxvd3MgY29zdCAkJHttZXRyaWNzLndpbnRlclN1cmdlQ29zdC50b0ZpeGVkKDEpfU0ke1xuICAgICAgICBzdGF0ZS5hY3RpdmVQb2xpY2llcy5ncmVlbkluaXRpYXRpdmVzID8gJyAocmVkdWNlZCBieSBHcmVlbiBJbml0aWF0aXZlcyEpJyA6ICcuJ1xuICAgICAgfWBcbiAgICApO1xuICB9XG5cbiAgLy8gNC4gU2FsZXMgVGF4IGNvb2xpbmcgbm90ZVxuICBpZiAoc3RhdGUuc2FsZXNUYXhSYXRlID49IDYuMCkge1xuICAgIGhpZ2hsaWdodHMucHVzaChgSGlnaCBzYWxlcyB0YXggKCR7c3RhdGUuc2FsZXNUYXhSYXRlLnRvRml4ZWQoMSl9JSkgY29vbGVkIGRvd250b3duIHJldGFpbCB0byAke01hdGgucm91bmQobWV0cmljcy5yZXRhaWxNdWx0aXBsaWVyICogMTAwKX0lLmApO1xuICB9XG5cbiAgLy8gNS4gQXBwcm92YWwgJiBQb3B1bGF0aW9uIEdyb3d0aFxuICBsZXQgYXBwcm92YWxEZWx0YSA9IG1ldHJpY3MucHJvamVjdGVkQXBwcm92YWxEZWx0YTtcbiAgaWYgKHBpcGVCdXJzdE9jY3VycmVkKSBhcHByb3ZhbERlbHRhIC09IDc7XG4gIHN0YXRlLmFwcHJvdmFsID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLmFwcHJvdmFsICsgYXBwcm92YWxEZWx0YSkpKTtcblxuICBjb25zdCBncm93dGhSYXRlID1cbiAgICAwLjAyNSArXG4gICAgKG1ldHJpY3MuZGVwYXJ0bWVudFJhdGlvcy5zY2hvb2xzIC0gMC44NSkgKiAwLjA0ICtcbiAgICAobWV0cmljcy5yZXRhaWxNdWx0aXBsaWVyIC0gMS4wKSAqIDAuMDUgLVxuICAgIE1hdGgubWF4KDAsIHN0YXRlLnByb3BlcnR5VGF4UmF0ZSAtIDEuOSkgKiAwLjAyNSAtXG4gICAgKHN0YXRlLmFjdGl2ZVBvbGljaWVzLmF1c3Rlcml0eU1lYXN1cmVzID8gMC4wMTggOiAwKTtcblxuICBjb25zdCBwb3BEZWx0YSA9IE1hdGgucm91bmQoc3RhdGUucG9wdWxhdGlvbiAqIE1hdGgubWF4KC0wLjA0LCBNYXRoLm1pbigwLjA4LCBncm93dGhSYXRlKSkpO1xuICBzdGF0ZS5wb3B1bGF0aW9uID0gTWF0aC5tYXgoMjUwMDAsIHN0YXRlLnBvcHVsYXRpb24gKyBwb3BEZWx0YSk7XG5cbiAgLy8gNi4gRGVjcmVtZW50IGJvbmQgZGVidCB0aW1lclxuICBpZiAoc3RhdGUuZGVidFllYXJzUmVtYWluaW5nID4gMCkge1xuICAgIHN0YXRlLmRlYnRZZWFyc1JlbWFpbmluZyAtPSAxO1xuICAgIGlmIChzdGF0ZS5kZWJ0WWVhcnNSZW1haW5pbmcgPT09IDApIHtcbiAgICAgIHN0YXRlLmRlYnRBbm51YWxQYXltZW50ID0gMDtcbiAgICAgIGhpZ2hsaWdodHMucHVzaCgnRW1lcmdlbmN5IG11bmljaXBhbCBib25kIGZ1bGx5IHBhaWQgb2ZmIScpO1xuICAgIH1cbiAgfVxuXG4gIC8vIDcuIFNjb3JlIGNhbGN1bGF0aW9uXG4gIGNvbnN0IHllYXJQb2ludHMgPSBNYXRoLnJvdW5kKFxuICAgIHN0YXRlLmFwcHJvdmFsICogMTIgK1xuICAgICAgKHN0YXRlLnBvcHVsYXRpb24gLyAxMDAwKSAqIDE1ICtcbiAgICAgIE1hdGgubWF4KDAsIHN0YXRlLnJlc2VydmVzKSAqIDIwIC1cbiAgICAgIChwaXBlQnVyc3RPY2N1cnJlZCA/IDE4MCA6IDApXG4gICk7XG4gIHN0YXRlLnNjb3JlICs9IE1hdGgubWF4KDEwMCwgeWVhclBvaW50cyk7XG4gIGlmIChzdGF0ZS5zY29yZSA+IHN0YXRlLmJlc3RTY29yZSkge1xuICAgIHN0YXRlLmJlc3RTY29yZSA9IHN0YXRlLnNjb3JlO1xuICB9XG5cbiAgLy8gOC4gQWR2YW5jZSB5ZWFyICYgY2hlY2sgcG9saWN5IHVubG9ja3NcbiAgY29uc3QgZmluaXNoZWRZZWFyID0gc3RhdGUueWVhcjtcbiAgc3RhdGUueWVhciArPSAxO1xuXG4gIGNvbnN0IG5ld1BvbGljaWVzVW5sb2NrZWQ6IFBvbGljeUlkW10gPSBbXTtcbiAgZm9yIChjb25zdCBwIG9mIFBPTElDSUVTKSB7XG4gICAgaWYgKCFzdGF0ZS51bmxvY2tlZFBvbGljaWVzW3AuaWRdKSB7XG4gICAgICBjb25zdCBtZWV0c1llYXJBbmRQb3AgPSBzdGF0ZS55ZWFyID49IHAudW5sb2NrWWVhciAmJiBzdGF0ZS5wb3B1bGF0aW9uID49IHAudW5sb2NrUG9wO1xuICAgICAgY29uc3QgYXVzdGVyaXR5RmFsbGJhY2sgPSBwLmlkID09PSAnYXVzdGVyaXR5TWVhc3VyZXMnICYmIHN0YXRlLnJlc2VydmVzIDwgMi41O1xuICAgICAgaWYgKG1lZXRzWWVhckFuZFBvcCB8fCBhdXN0ZXJpdHlGYWxsYmFjaykge1xuICAgICAgICBzdGF0ZS51bmxvY2tlZFBvbGljaWVzW3AuaWRdID0gdHJ1ZTtcbiAgICAgICAgbmV3UG9saWNpZXNVbmxvY2tlZC5wdXNoKHAuaWQpO1xuICAgICAgICBoaWdobGlnaHRzLnB1c2goYE5ldyBDb3VuY2lsIFBvbGljeSBVbmxvY2tlZDogJHtwLm5hbWV9IWApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vIDkuIE5leHQgeWVhcidzIFdpbnRlciBGb3JlY2FzdFxuICBjb25zdCBuZXh0V2ludGVyID0gZ2V0V2ludGVyRm9yZWNhc3Qoc3RhdGUueWVhcik7XG4gIHN0YXRlLndpbnRlclNldmVyaXR5ID0gbmV4dFdpbnRlci5zZXZlcml0eTtcbiAgc3RhdGUud2ludGVyQmFzZUNvc3QgPSBuZXh0V2ludGVyLmJhc2VDb3N0O1xuXG4gIC8vIDEwLiBDaGVjayBHYW1lIE92ZXIgb3IgVmljdG9yeVxuICBpZiAoc3RhdGUuYXBwcm92YWwgPCAyMCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3RhdGUuZ2FtZU92ZXJSZWFzb24gPSAnQXBwcm92YWwgZmVsbCBiZWxvdyAyMCUuIFJlc2lkZW50cyB2b3RlZCBmb3IgYSByZWNhbGwgZWxlY3Rpb24hJztcbiAgfSBlbHNlIGlmIChzdGF0ZS5yZXNlcnZlcyA8IC0xMikge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3RhdGUuZ2FtZU92ZXJSZWFzb24gPSAnQ2l0eSBSZXNlcnZlcyBjb2xsYXBzZWQgaW50byBpbnNvbHZlbmN5ICgtJDEyTSkuIFRoZSBzdGF0ZSBhcHBvaW50ZWQgYW4gZW1lcmdlbmN5IG1hbmFnZXIuJztcbiAgfSBlbHNlIGlmICghc3RhdGUuZW5kbGVzc01vZGUgJiYgZmluaXNoZWRZZWFyID49IHN0YXRlLm1heFllYXJzKSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICB9XG5cbiAgLy8gMTEuIFRyaWdnZXIgYSBDaXZpYyBFbWVyZ2VuY3kgb24gWWVhcnMgMiwgNCwgNiAob3IgNDAlIGNoYW5jZSBpbiBlbmRsZXNzKSBpZiBzdGlsbCBwbGF5aW5nXG4gIGxldCB0cmlnZ2VyZWRFbWVyZ2VuY3k6IENpdmljRW1lcmdlbmN5IHwgbnVsbCA9IG51bGw7XG4gIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgIGNvbnN0IHNob3VsZFRyaWdnZXIgPVxuICAgICAgZmluaXNoZWRZZWFyID09PSAyIHx8IGZpbmlzaGVkWWVhciA9PT0gNCB8fCBmaW5pc2hlZFllYXIgPT09IDYgfHwgKGZpbmlzaGVkWWVhciA+IDggJiYgZmluaXNoZWRZZWFyICUgMiA9PT0gMCk7XG4gICAgaWYgKHNob3VsZFRyaWdnZXIpIHtcbiAgICAgIGNvbnN0IGJhc2UgPSBFTUVSR0VOQ1lfUE9PTFsoZmluaXNoZWRZZWFyICsgTWF0aC5mbG9vcihzdGF0ZS5wb3B1bGF0aW9uIC8gNTAwKSkgJSBFTUVSR0VOQ1lfUE9PTC5sZW5ndGhdO1xuICAgICAgLy8gSGVhbHRoeSBGaXJlL0VNUyByZWR1Y2VzIGVtZXJnZW5jeSBiaWxsIGJ5IDI1JVxuICAgICAgY29uc3QgZmlyZURpc2NvdW50ID0gbWV0cmljcy5kZXBhcnRtZW50UmF0aW9zLmZpcmVFbXMgPj0gMC45NSA/IDAuNzUgOiAxLjA7XG4gICAgICB0cmlnZ2VyZWRFbWVyZ2VuY3kgPSB7XG4gICAgICAgIC4uLmJhc2UsXG4gICAgICAgIGNvc3Q6IHJvdW5kMShiYXNlLmNvc3QgKiBmaXJlRGlzY291bnQpLFxuICAgICAgfTtcbiAgICAgIHN0YXRlLnBlbmRpbmdFbWVyZ2VuY3kgPSB0cmlnZ2VyZWRFbWVyZ2VuY3k7XG4gICAgfVxuICB9XG5cbiAgY29uc3QgcmVwb3J0OiBZZWFyUmVwb3J0ID0ge1xuICAgIHllYXI6IGZpbmlzaGVkWWVhcixcbiAgICB0b3RhbFJldmVudWU6IG1ldHJpY3MudG90YWxSZXZlbnVlLFxuICAgIHRvdGFsU3BlbmRpbmc6IG1ldHJpY3MudG90YWxTcGVuZGluZyxcbiAgICBzdXJwbHVzOiBtZXRyaWNzLmJhbGFuY2UsXG4gICAgd2ludGVyQ29zdDogbWV0cmljcy53aW50ZXJTdXJnZUNvc3QsXG4gICAgcGlwZUJ1cnN0T2NjdXJyZWQsXG4gICAgcGlwZUJ1cnN0Q29zdCxcbiAgICBhcHByb3ZhbERlbHRhLFxuICAgIHBvcERlbHRhLFxuICAgIHJldGFpbEhlYWx0aDogTWF0aC5yb3VuZChtZXRyaWNzLnJldGFpbE11bHRpcGxpZXIgKiAxMDApLFxuICAgIGhpZ2hsaWdodHMsXG4gICAgbmV3UG9saWNpZXNVbmxvY2tlZCxcbiAgfTtcbiAgc3RhdGUubGFzdFJlcG9ydCA9IHJlcG9ydDtcblxuICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAneWVhcl9yZXBvcnQnO1xuICB9XG5cbiAgcmV0dXJuIHsgcmVwb3J0LCB0cmlnZ2VyZWRFbWVyZ2VuY3kgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVFbWVyZ2VuY3lDaG9pY2UoXG4gIHN0YXRlOiBTaW1TdGF0ZSxcbiAgY2hvaWNlOiAncmVzZXJ2ZXMnIHwgJ2JvbmQnIHwgJ2N1dHMnXG4pOiBzdHJpbmcge1xuICBjb25zdCBlbSA9IHN0YXRlLnBlbmRpbmdFbWVyZ2VuY3k7XG4gIGlmICghZW0pIHJldHVybiAnJztcbiAgbGV0IG91dGNvbWUgPSAnJztcbiAgaWYgKGNob2ljZSA9PT0gJ3Jlc2VydmVzJyAmJiBzdGF0ZS5yZXNlcnZlcyA+PSBlbS5jb3N0KSB7XG4gICAgc3RhdGUucmVzZXJ2ZXMgPSByb3VuZDEoc3RhdGUucmVzZXJ2ZXMgLSBlbS5jb3N0KTtcbiAgICBzdGF0ZS5hcHByb3ZhbCA9IE1hdGgubWluKDEwMCwgc3RhdGUuYXBwcm92YWwgKyAzKTtcbiAgICBvdXRjb21lID0gYFBhaWQgJCR7ZW0uY29zdC50b0ZpeGVkKDEpfU0gZnJvbSBSZXNlcnZlcy4gUmVzaWRlbnRzIGFwcGxhdWRlZCB5b3VyIHByZXBhcmVkbmVzcyAoKzMlIEFwcHJvdmFsKSFgO1xuICB9IGVsc2UgaWYgKGNob2ljZSA9PT0gJ2JvbmQnKSB7XG4gICAgY29uc3QgYW5udWFsID0gcm91bmQxKChlbS5jb3N0ICogMS4yKSAvIDMpO1xuICAgIHN0YXRlLmRlYnRBbm51YWxQYXltZW50ID0gcm91bmQxKHN0YXRlLmRlYnRBbm51YWxQYXltZW50ICsgYW5udWFsKTtcbiAgICBzdGF0ZS5kZWJ0WWVhcnNSZW1haW5pbmcgPSBNYXRoLm1heChzdGF0ZS5kZWJ0WWVhcnNSZW1haW5pbmcsIDMpO1xuICAgIHN0YXRlLmFwcHJvdmFsID0gTWF0aC5tYXgoMCwgc3RhdGUuYXBwcm92YWwgLSAyKTtcbiAgICBvdXRjb21lID0gYElzc3VlZCBhbiBFbWVyZ2VuY3kgQm9uZCAoKyQke2FubnVhbC50b0ZpeGVkKDEpfU0veXIgZGVidCBzZXJ2aWNlIGZvciAzIHllYXJzKS5gO1xuICB9IGVsc2Uge1xuICAgIHN0YXRlLmFwcHJvdmFsID0gTWF0aC5tYXgoMCwgc3RhdGUuYXBwcm92YWwgLSBlbS5hcHByb3ZhbFBlbmFsdHlJZkN1dCk7XG4gICAgc3RhdGUuYWxsb2NhdGlvbnNbZW0uYWZmZWN0ZWREZXB0XSA9IHJvdW5kMShNYXRoLm1heCgxLjAsIHN0YXRlLmFsbG9jYXRpb25zW2VtLmFmZmVjdGVkRGVwdF0gLSAxLjUpKTtcbiAgICBvdXRjb21lID0gYEVuYWN0ZWQgZW1lcmdlbmN5IGN1dHMgdG8gY292ZXIgdGhlIGNyaXNpcyAoLSR7ZW0uYXBwcm92YWxQZW5hbHR5SWZDdXR9JSBBcHByb3ZhbCkuYDtcbiAgfVxuICBzdGF0ZS5wZW5kaW5nRW1lcmdlbmN5ID0gbnVsbDtcbiAgaWYgKHN0YXRlLmFwcHJvdmFsIDwgMjApIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHN0YXRlLmdhbWVPdmVyUmVhc29uID0gJ0VtZXJnZW5jeSBjdXRzIHB1c2hlZCBNYXlvciBBcHByb3ZhbCBiZWxvdyAyMCUhJztcbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gIH1cbiAgcmV0dXJuIG91dGNvbWU7XG59XG4iLCAiaW1wb3J0IHtcbiAgREVQQVJUTUVOVFMsXG4gIFBPTElDSUVTLFxuICBjb21wdXRlTWV0cmljcyxcbn0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5pbXBvcnQge1xuICBCdWRnZXRNZXRyaWNzLFxuICBEZXBhcnRtZW50SWQsXG4gIFBvbGljeUlkLFxuICBTaW1TdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvbkNoYW5nZVRheDogKGtpbmQ6ICdwcm9wZXJ0eScgfCAnc2FsZXMnLCB2YWx1ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNoYW5nZUFsbG9jYXRpb246IChkZXB0OiBEZXBhcnRtZW50SWQsIHZhbHVlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUG9saWN5OiAocG9saWN5SWQ6IFBvbGljeUlkKSA9PiB2b2lkO1xuICBvbkxvY2tCdWRnZXQ6ICgpID0+IHZvaWQ7XG4gIG9uRW1lcmdlbmN5Q2hvaWNlOiAoY2hvaWNlOiAncmVzZXJ2ZXMnIHwgJ2JvbmQnIHwgJ2N1dHMnKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlRnJvbVJlcG9ydDogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZUVuZGxlc3M6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvblNlbGVjdERlcHQ6IChkZXB0OiBEZXBhcnRtZW50SWQgfCBudWxsKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6ICdidWRnZXQnIHwgJ3BvbGljaWVzJyA9ICdidWRnZXQnO1xuICBwcml2YXRlIG9uYm9hcmRpbmdEaXNtaXNzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb2JpbGVDb2xsYXBzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb250cm9sc01vdW50ZWQgPSBmYWxzZTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0b3BCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWJhcicpITtcbiAgcHJpdmF0ZSBwbGF5TGF5b3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYXktbGF5b3V0JykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRpdGxlQmVzdFJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXJlY29yZCcpITtcbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIG1vZGFsQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jYXJkJykhO1xuXG4gIHByaXZhdGUgaHVkWWVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQteWVhcicpITtcbiAgcHJpdmF0ZSBodWRBcHByb3ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXBwcm92YWwnKSE7XG4gIHByaXZhdGUgaHVkUG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wb3AnKSE7XG4gIHByaXZhdGUgaHVkUmVzZXJ2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJlc2VydmVzJykhO1xuICBwcml2YXRlIGh1ZEZvcmVjYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mb3JlY2FzdCcpITtcbiAgcHJpdmF0ZSBodWRGb3JlY2FzdFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZvcmVjYXN0LXRleHQnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBidG5IZWxwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwJykhO1xuICBwcml2YXRlIGJ0bk1vYmlsZVRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2JpbGUtbGVkZ2VyLXRvZ2dsZScpITtcbiAgcHJpdmF0ZSBidWRnZXRQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidWRnZXQtcGFuZWwnKSE7XG5cbiAgcHJpdmF0ZSBvbmJvYXJkaW5nQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29uYm9hcmRpbmctYmFubmVyJykhO1xuICBwcml2YXRlIGJ1aWxkaW5nSW5zcGVjdG9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1aWxkaW5nLWluc3BlY3RvcicpITtcbiAgcHJpdmF0ZSBtYXlvclF1b3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21heW9yLXF1b3RlJykhO1xuXG4gIHByaXZhdGUgcGllU3ZnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpZS1zdmcnKSE7XG4gIHByaXZhdGUgcGllVG90YWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGllLXRvdGFsJykhO1xuICBwcml2YXRlIHN1bVJldmVudWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXJldmVudWUnKSE7XG4gIHByaXZhdGUgc3VtU3BlbmRpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNwZW5kaW5nJykhO1xuICBwcml2YXRlIGJhbGFuY2VCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhbGFuY2UtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgYmFsYW5jZVN0YXR1c0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhbGFuY2Utc3RhdHVzLWJhZGdlJykhO1xuXG4gIHByaXZhdGUgcmV2U3VidG90YWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmV2LXN1YnRvdGFsJykhO1xuICBwcml2YXRlIHNwZW5kU3VidG90YWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlbmQtc3VidG90YWwnKSE7XG4gIHByaXZhdGUgcmV2ZW51ZUNvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JldmVudWUtY29udHJvbHMnKSE7XG4gIHByaXZhdGUgc3BlbmRpbmdDb250cm9scyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcGVuZGluZy1jb250cm9scycpITtcbiAgcHJpdmF0ZSBmaXhlZENvc3RzQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpeGVkLWNvc3RzLWNvbnRhaW5lcicpITtcbiAgcHJpdmF0ZSBwb2xpY2llc0xpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9saWNpZXMtbGlzdCcpITtcbiAgcHJpdmF0ZSBwb2xpY2llc1VubG9ja2VkQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9saWNpZXMtdW5sb2NrZWQtY291bnQnKSE7XG5cbiAgcHJpdmF0ZSB0YWJCdWRnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFiLWJ1ZGdldCcpITtcbiAgcHJpdmF0ZSB0YWJQb2xpY2llcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWItcG9saWNpZXMnKSE7XG4gIHByaXZhdGUgcGFuZWxCdWRnZXRWaWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLWJ1ZGdldC12aWV3JykhO1xuICBwcml2YXRlIHBhbmVsUG9saWNpZXNWaWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLXBvbGljaWVzLXZpZXcnKSE7XG4gIHByaXZhdGUgYnRuTG9ja0J1ZGdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9jay1idWRnZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5iaW5kU3RhdGljRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdGF0aWNFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmICF0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29uYm9hcmRpbmctY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9uYm9hcmRpbmdEaXNtaXNzZWQgPSB0cnVlO1xuICAgICAgdGhpcy5vbmJvYXJkaW5nQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaG93SGVscE1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk1vYmlsZVRvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMubW9iaWxlQ29sbGFwc2VkID0gIXRoaXMubW9iaWxlQ29sbGFwc2VkO1xuICAgICAgdGhpcy5idWRnZXRQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdtb2JpbGUtY29sbGFwc2VkJywgdGhpcy5tb2JpbGVDb2xsYXBzZWQpO1xuICAgICAgdGhpcy5idG5Nb2JpbGVUb2dnbGUudGV4dENvbnRlbnQgPSB0aGlzLm1vYmlsZUNvbGxhcHNlZCA/ICdCdWRnZXQnIDogJ01hcCc7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRhYkJ1ZGdldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3dpdGNoVGFiKCdidWRnZXQnKSk7XG4gICAgdGhpcy50YWJQb2xpY2llcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3dpdGNoVGFiKCdwb2xpY2llcycpKTtcblxuICAgIHRoaXMuYnRuTG9ja0J1ZGdldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25Mb2NrQnVkZ2V0KCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHJpdmF0ZSBzd2l0Y2hUYWIodGFiOiAnYnVkZ2V0JyB8ICdwb2xpY2llcycpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVRhYiA9IHRhYjtcbiAgICB0aGlzLnRhYkJ1ZGdldC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdidWRnZXQnKTtcbiAgICB0aGlzLnRhYlBvbGljaWVzLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRhYiA9PT0gJ3BvbGljaWVzJyk7XG4gICAgdGhpcy5wYW5lbEJ1ZGdldFZpZXcuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGFiICE9PSAnYnVkZ2V0Jyk7XG4gICAgdGhpcy5wYW5lbFBvbGljaWVzVmlldy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0YWIgIT09ICdwb2xpY2llcycpO1xuICB9XG5cbiAgcHJpdmF0ZSBtb3VudFNsaWRlcnNPbmNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNvbnRyb2xzTW91bnRlZCkgcmV0dXJuO1xuICAgIHRoaXMuY29udHJvbHNNb3VudGVkID0gdHJ1ZTtcblxuICAgIC8vIDMgUmV2ZW51ZSBzb3VyY2VzXG4gICAgdGhpcy5yZXZlbnVlQ29udHJvbHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtY2FyZFwiIGlkPVwiY2FyZC1wcm9wLXRheFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbmFtZVwiPlByb3BlcnR5IFRheDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtdmFsXCIgaWQ9XCJ2YWwtcHJvcC10YXhcIj4xLjQlICgkMTkuM00pPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGNsYXNzPVwiY2l2aWMtc2xpZGVyXCIgaWQ9XCJzbGlkZXItcHJvcC10YXhcIiBtaW49XCIwLjVcIiBtYXg9XCIzLjBcIiBzdGVwPVwiMC4xXCIgdmFsdWU9XCIxLjRcIiBhcmlhLWxhYmVsPVwiUHJvcGVydHkgVGF4IFJhdGVcIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1tZXRhXCI+XG4gICAgICAgICAgPHNwYW4+U3RlYWR5IG11bmljaXBhbCBiYWNrYm9uZTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cIm1ldGEtcHJvcC10YXhcIj5Ib21lb3duZXJzOiBDYWxtPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtY2FyZFwiIGlkPVwiY2FyZC1zYWxlcy10YXhcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLW5hbWVcIj5TYWxlcyBUYXg8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLXZhbFwiIGlkPVwidmFsLXNhbGVzLXRheFwiPjQuMCUgKCQ5LjBNKTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxpbnB1dCB0eXBlPVwicmFuZ2VcIiBjbGFzcz1cImNpdmljLXNsaWRlclwiIGlkPVwic2xpZGVyLXNhbGVzLXRheFwiIG1pbj1cIjAuMFwiIG1heD1cIjEwLjBcIiBzdGVwPVwiMC41XCIgdmFsdWU9XCI0LjBcIiBhcmlhLWxhYmVsPVwiU2FsZXMgVGF4IFJhdGVcIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1tZXRhXCI+XG4gICAgICAgICAgPHNwYW4gaWQ9XCJtZXRhLXNhbGVzLXJldGFpbFwiPkRvd250b3duIFJldGFpbDogMTAwJTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cIm1ldGEtc2FsZXMtd2FyblwiPlJlZ3Jlc3NpdmUgYWJvdmUgNS41JTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWNhcmRcIiBpZD1cImNhcmQtc3RhdGUtZ3JhbnRzXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29udHJvbC1uYW1lXCI+U3RhdGUgR3JhbnRzPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29udHJvbC12YWxcIiBpZD1cInZhbC1zdGF0ZS1ncmFudHNcIj4kNi41TTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLW1ldGFcIj5cbiAgICAgICAgICA8c3Bhbj5Cb251cyB3aGVuIFNjaG9vbHMgJmFtcDsgTGlicmFyaWVzIGFyZSBoZWFsdGh5PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGlkPVwibWV0YS1ncmFudHMtYm9udXNcIj5BdXRvLW1hdGNoZWQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IHByb3BTbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXByb3AtdGF4JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBwcm9wU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNoYW5nZVRheCgncHJvcGVydHknLCBwYXJzZUZsb2F0KHByb3BTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHNhbGVzU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1zYWxlcy10YXgnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHNhbGVzU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNoYW5nZVRheCgnc2FsZXMnLCBwYXJzZUZsb2F0KHNhbGVzU2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICAvLyA1IFNwZW5kaW5nIGNhdGVnb3JpZXNcbiAgICB0aGlzLnNwZW5kaW5nQ29udHJvbHMuaW5uZXJIVE1MID0gREVQQVJUTUVOVFMubWFwKFxuICAgICAgKGQpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWNhcmRcIiBpZD1cImNhcmQtZGVwdC0ke2QuaWR9XCIgZGF0YS1kZXB0PVwiJHtkLmlkfVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbmFtZVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzd2F0Y2gtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7ZC5jb2xvcn1cIj48L3NwYW4+XG4gICAgICAgICAgICAke2QubmFtZX1cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLWNoaXAgaGVhbHRoeVwiIGlkPVwiY2hpcC0ke2QuaWR9XCI+SGVhbHRoeTwvc3Bhbj5cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLXZhbFwiIGlkPVwidmFsLSR7ZC5pZH1cIj4kJHtkLmJhc2VOZWVkLnRvRml4ZWQoMSl9TTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxpbnB1dCB0eXBlPVwicmFuZ2VcIiBjbGFzcz1cImNpdmljLXNsaWRlclwiIGlkPVwic2xpZGVyLSR7ZC5pZH1cIiBtaW49XCIxLjBcIiBtYXg9XCIyNC4wXCIgc3RlcD1cIjAuNVwiIHZhbHVlPVwiJHtkLmJhc2VOZWVkLnRvRml4ZWQoMSl9XCIgYXJpYS1sYWJlbD1cIiR7ZC5uYW1lfSBCdWRnZXRcIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1tZXRhXCI+XG4gICAgICAgICAgPHNwYW4gaWQ9XCJuZWVkLSR7ZC5pZH1cIj5OZWVkOiAkJHtkLmJhc2VOZWVkLnRvRml4ZWQoMSl9TTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cInRpcC0ke2QuaWR9XCI+JHtkLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYFxuICAgICkuam9pbignJyk7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgREVQQVJUTUVOVFMpIHtcbiAgICAgIGNvbnN0IHNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGBzbGlkZXItJHtkLmlkfWApIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICBzbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25DaGFuZ2VBbGxvY2F0aW9uKGQuaWQsIHBhcnNlRmxvYXQoc2xpZGVyLnZhbHVlKSk7XG4gICAgICB9KTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgY2FyZC1kZXB0LSR7ZC5pZH1gKTtcbiAgICAgIGNhcmQ/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0RGVwdChkLmlkKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IFNpbVN0YXRlLCBtZXRyaWNzPzogQnVkZ2V0TWV0cmljcyk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSBtZXRyaWNzID8/IGNvbXB1dGVNZXRyaWNzKHN0YXRlKTtcbiAgICB0aGlzLm1vdW50U2xpZGVyc09uY2UoKTtcblxuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5XG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy50b3BCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgdGhpcy5wbGF5TGF5b3V0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuXG4gICAgaWYgKGlzVGl0bGUpIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLnRleHRDb250ZW50ID1cbiAgICAgICAgc3RhdGUuYmVzdFNjb3JlID4gMCA/IGBCZXN0IE1heW9yYWwgU2NvcmU6ICR7c3RhdGUuYmVzdFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9YCA6ICcnO1xuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE9uYm9hcmRpbmcgdGlwIGF1dG8taGlkZXMgYWZ0ZXIgWWVhciAxIG9yIGlmIGRpc21pc3NlZFxuICAgIHRoaXMub25ib2FyZGluZ0Jhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLm9uYm9hcmRpbmdEaXNtaXNzZWQgfHwgc3RhdGUueWVhciA+IDEpO1xuXG4gICAgLy8gVG9wIENpdmljIEJhclxuICAgIHRoaXMuaHVkWWVhci50ZXh0Q29udGVudCA9IHN0YXRlLmVuZGxlc3NNb2RlXG4gICAgICA/IGBZZWFyICR7c3RhdGUueWVhcn0gKEVuZGxlc3MpYFxuICAgICAgOiBgWWVhciAke3N0YXRlLnllYXJ9IC8gJHtzdGF0ZS5tYXhZZWFyc31gO1xuICAgIHRoaXMuaHVkQXBwcm92YWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5hcHByb3ZhbH0lYDtcbiAgICB0aGlzLmh1ZEFwcHJvdmFsLnN0eWxlLmNvbG9yID1cbiAgICAgIHN0YXRlLmFwcHJvdmFsID49IDY1ID8gJyMxNTgwM2QnIDogc3RhdGUuYXBwcm92YWwgPj0gNDIgPyAnI2I0NTMwOScgOiAnI2I5MWMxYyc7XG4gICAgdGhpcy5odWRQb3AudGV4dENvbnRlbnQgPSBzdGF0ZS5wb3B1bGF0aW9uLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5odWRSZXNlcnZlcy50ZXh0Q29udGVudCA9IGAke3N0YXRlLnJlc2VydmVzIDwgMCA/ICctJyA6ICcnfSQke01hdGguYWJzKHN0YXRlLnJlc2VydmVzKS50b0ZpeGVkKDEpfU1gO1xuICAgIHRoaXMuaHVkUmVzZXJ2ZXMuc3R5bGUuY29sb3IgPSBzdGF0ZS5yZXNlcnZlcyA+PSAzID8gJyMxNTgwM2QnIDogc3RhdGUucmVzZXJ2ZXMgPj0gMCA/ICcjYjQ1MzA5JyA6ICcjYjkxYzFjJztcblxuICAgIC8vIFdpbnRlciBGb3JlY2FzdCBQaWxsXG4gICAgY29uc3QgaXNTZXZlcmUgPSBzdGF0ZS53aW50ZXJTZXZlcml0eSA9PT0gJ3NldmVyZSc7XG4gICAgdGhpcy5odWRGb3JlY2FzdC5jbGFzc0xpc3QudG9nZ2xlKCdzZXZlcmUnLCBpc1NldmVyZSk7XG4gICAgY29uc3Qgd2ludGVyTGFiZWwgPVxuICAgICAgc3RhdGUud2ludGVyU2V2ZXJpdHkgPT09ICdtaWxkJ1xuICAgICAgICA/ICdXaW50ZXI6IE1pbGQgKCQwLjBNKSdcbiAgICAgICAgOiBzdGF0ZS53aW50ZXJTZXZlcml0eSA9PT0gJ21vZGVyYXRlJ1xuICAgICAgICAgID8gYFx1Mjc0NFx1RkUwRiBXaW50ZXIgRnJlZXplICgrJCR7bS53aW50ZXJTdXJnZUNvc3QudG9GaXhlZCgxKX1NKWBcbiAgICAgICAgICA6IGBcdTI3NDRcdUZFMEYgSGVhdnkgQmxpenphcmQgKCskJHttLndpbnRlclN1cmdlQ29zdC50b0ZpeGVkKDEpfU0pYDtcbiAgICB0aGlzLmh1ZEZvcmVjYXN0VGV4dC50ZXh0Q29udGVudCA9IHdpbnRlckxhYmVsO1xuXG4gICAgLy8gTWF5b3IgbGl2ZSBxdW90ZVxuICAgIHRoaXMubWF5b3JRdW90ZS50ZXh0Q29udGVudCA9IHRoaXMucGlja01heW9yUXVvdGUoc3RhdGUsIG0pO1xuXG4gICAgLy8gTGl2ZSBTVkcgUGllIENoYXJ0XG4gICAgdGhpcy5yZW5kZXJQaWVDaGFydChzdGF0ZSwgbSk7XG5cbiAgICAvLyBaZXJvLURlZmljaXQgQmFsYW5jZSBNZXRlclxuICAgIHRoaXMuc3VtUmV2ZW51ZS50ZXh0Q29udGVudCA9IGAkJHttLnRvdGFsUmV2ZW51ZS50b0ZpeGVkKDEpfU1gO1xuICAgIHRoaXMuc3VtU3BlbmRpbmcudGV4dENvbnRlbnQgPSBgJCR7bS50b3RhbFNwZW5kaW5nLnRvRml4ZWQoMSl9TWA7XG4gICAgY29uc3QgcmF0aW9QY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKG0udG90YWxTcGVuZGluZyAvIE1hdGgubWF4KDAuMSwgbS50b3RhbFJldmVudWUpKSAqIDEwMCkpO1xuICAgIHRoaXMuYmFsYW5jZUJhckZpbGwuc3R5bGUud2lkdGggPSBgJHtyYXRpb1BjdH0lYDtcbiAgICB0aGlzLmJhbGFuY2VCYXJGaWxsLnN0eWxlLmJhY2tncm91bmQgPSBtLmlzQmFsYW5jZWQgPyAnIzE2YTM0YScgOiAnI2RjMjYyNic7XG5cbiAgICBpZiAobS5pc0JhbGFuY2VkKSB7XG4gICAgICB0aGlzLmJhbGFuY2VTdGF0dXNCYWRnZS5jbGFzc05hbWUgPSAnYmFsYW5jZS1zdGF0dXMtYmFkZ2Ugb2snO1xuICAgICAgdGhpcy5iYWxhbmNlU3RhdHVzQmFkZ2UudGV4dENvbnRlbnQgPVxuICAgICAgICBtLmJhbGFuY2UgPiAwLjA1XG4gICAgICAgICAgPyBgQmFsYW5jZWQ6ICskJHttLmJhbGFuY2UudG9GaXhlZCgxKX1NIFN1cnBsdXNgXG4gICAgICAgICAgOiBgWmVyby1EZWZpY2l0IEJhbGFuY2VkICgkMC4wTSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJhbGFuY2VTdGF0dXNCYWRnZS5jbGFzc05hbWUgPSAnYmFsYW5jZS1zdGF0dXMtYmFkZ2UgZGVmaWNpdCc7XG4gICAgICB0aGlzLmJhbGFuY2VTdGF0dXNCYWRnZS50ZXh0Q29udGVudCA9IGBERUZJQ0lUOiAtJCR7TWF0aC5hYnMobS5iYWxhbmNlKS50b0ZpeGVkKDEpfU0gKElsbGVnYWwhKWA7XG4gICAgfVxuXG4gICAgLy8gUmV2ZW51ZSByZWFkb3V0c1xuICAgIHRoaXMucmV2U3VidG90YWwudGV4dENvbnRlbnQgPSBgJCR7bS50b3RhbFJldmVudWUudG9GaXhlZCgxKX1NYDtcbiAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1wcm9wLXRheCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlID0gc3RhdGUucHJvcGVydHlUYXhSYXRlLnRvRml4ZWQoMSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wcm9wLXRheCcpIS50ZXh0Q29udGVudCA9XG4gICAgICBgJHtzdGF0ZS5wcm9wZXJ0eVRheFJhdGUudG9GaXhlZCgxKX0lICgkJHttLnByb3BlcnR5VGF4UmV2ZW51ZS50b0ZpeGVkKDEpfU0pYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0YS1wcm9wLXRheCcpIS50ZXh0Q29udGVudCA9XG4gICAgICBzdGF0ZS5wcm9wZXJ0eVRheFJhdGUgPj0gMi4xXG4gICAgICAgID8gJ0hvbWVvd25lcnM6IFN0cmFpbmVkISdcbiAgICAgICAgOiBzdGF0ZS5wcm9wZXJ0eVRheFJhdGUgPD0gMS4yXG4gICAgICAgICAgPyAnSG9tZW93bmVyczogVGhyaWxsZWQnXG4gICAgICAgICAgOiAnSG9tZW93bmVyczogU3RlYWR5JztcblxuICAgIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXNhbGVzLXRheCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlID0gc3RhdGUuc2FsZXNUYXhSYXRlLnRvRml4ZWQoMSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zYWxlcy10YXgnKSEudGV4dENvbnRlbnQgPVxuICAgICAgYCR7c3RhdGUuc2FsZXNUYXhSYXRlLnRvRml4ZWQoMSl9JSAoJCR7bS5zYWxlc1RheFJldmVudWUudG9GaXhlZCgxKX1NKWA7XG4gICAgY29uc3QgcmV0YWlsUGN0ID0gTWF0aC5yb3VuZChtLnJldGFpbE11bHRpcGxpZXIgKiAxMDApO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRhLXNhbGVzLXJldGFpbCcpIS50ZXh0Q29udGVudCA9IGBEb3dudG93biBSZXRhaWw6ICR7cmV0YWlsUGN0fSVgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRhLXNhbGVzLXdhcm4nKSEudGV4dENvbnRlbnQgPVxuICAgICAgc3RhdGUuc2FsZXNUYXhSYXRlID49IDYuMCA/ICdDb29saW5nIHJldGFpbCAmIGh1cnRpbmcgZmFtaWxpZXMhJyA6ICdCYWxhbmNlZCByZXRhaWwgcmF0ZSc7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXN0YXRlLWdyYW50cycpIS50ZXh0Q29udGVudCA9IGAkJHttLnN0YXRlR3JhbnRzUmV2ZW51ZS50b0ZpeGVkKDEpfU1gO1xuXG4gICAgLy8gU3BlbmRpbmcgcmVhZG91dHNcbiAgICB0aGlzLnNwZW5kU3VidG90YWwudGV4dENvbnRlbnQgPSBgJCR7bS50b3RhbFNwZW5kaW5nLnRvRml4ZWQoMSl9TWA7XG4gICAgZm9yIChjb25zdCBkIG9mIERFUEFSVE1FTlRTKSB7XG4gICAgICBjb25zdCB2YWwgPSBzdGF0ZS5hbGxvY2F0aW9uc1tkLmlkXTtcbiAgICAgIGNvbnN0IG5lZWQgPSBtLmRlcGFydG1lbnROZWVkc1tkLmlkXTtcbiAgICAgIGNvbnN0IGhlYWx0aCA9IG0uZGVwYXJ0bWVudEhlYWx0aFtkLmlkXTtcbiAgICAgIGNvbnN0IHNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGBzbGlkZXItJHtkLmlkfWApIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICBjb25zdCBtYXhTbGlkZXIgPSBNYXRoLm1heCgyMCwgTWF0aC5jZWlsKG5lZWQgKiAxLjkpKTtcbiAgICAgIHNsaWRlci5tYXggPSBTdHJpbmcobWF4U2xpZGVyKTtcbiAgICAgIHNsaWRlci52YWx1ZSA9IHZhbC50b0ZpeGVkKDEpO1xuXG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgdmFsLSR7ZC5pZH1gKSEudGV4dENvbnRlbnQgPSBgJCR7dmFsLnRvRml4ZWQoMSl9TWA7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgbmVlZC0ke2QuaWR9YCkhLnRleHRDb250ZW50ID0gYFRhcmdldDogJCR7bmVlZC50b0ZpeGVkKDEpfU1gO1xuXG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGNoaXAtJHtkLmlkfWApITtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gYHN0YXR1cy1jaGlwICR7aGVhbHRofWA7XG4gICAgICBjaGlwLnRleHRDb250ZW50ID0gaGVhbHRoID09PSAnaGVhbHRoeScgPyAnSGVhbHRoeScgOiBoZWFsdGggPT09ICdzdHJhaW5lZCcgPyAnU3RyYWluZWQnIDogJ0NyaXRpY2FsJztcblxuICAgICAgY29uc3QgdGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYHRpcC0ke2QuaWR9YCkhO1xuICAgICAgaWYgKGQuaWQgPT09ICd3YXRlclBpcGVzJykge1xuICAgICAgICB0aXAudGV4dENvbnRlbnQgPVxuICAgICAgICAgIG0ud2F0ZXJCdXJzdFJpc2sgPj0gMzUgPyBgXHUyNkEwXHVGRTBGICR7bS53YXRlckJ1cnN0Umlza30lIEJ1cnN0IFJpc2shYCA6ICdNYWlucyBzZWN1cmUnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGlwLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChtLmRlcGFydG1lbnRSYXRpb3NbZC5pZF0gKiAxMDApfSUgZnVuZGVkYDtcbiAgICAgIH1cblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGBjYXJkLWRlcHQtJHtkLmlkfWApITtcbiAgICAgIGNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0ZWQnLCBzdGF0ZS5zZWxlY3RlZERlcHQgPT09IGQuaWQpO1xuICAgIH1cblxuICAgIC8vIE1hbmRhdG9yeSBmaXhlZCBjb3N0cyAoV2ludGVyIHN1cmdlLCBCb25kIGRlYnQsIFBvbGljeSB1cGtlZXApXG4gICAgY29uc3QgZml4ZWRJdGVtczogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAobS53aW50ZXJTdXJnZUNvc3QgPiAwKSB7XG4gICAgICBmaXhlZEl0ZW1zLnB1c2goXG4gICAgICAgIGA8ZGl2IGNsYXNzPVwiZml4ZWQtY29zdC1ub3RlXCI+PHNwYW4+XHUyNzQ0XHVGRTBGIFdpbnRlciBIZWF0aW5nICZhbXA7IFJvYWRzPC9zcGFuPjxzdHJvbmc+JCR7bS53aW50ZXJTdXJnZUNvc3QudG9GaXhlZCgxKX1NPC9zdHJvbmc+PC9kaXY+YFxuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKG0uZGVidFNlcnZpY2VDb3N0ID4gMCkge1xuICAgICAgZml4ZWRJdGVtcy5wdXNoKFxuICAgICAgICBgPGRpdiBjbGFzcz1cImZpeGVkLWNvc3Qtbm90ZVwiPjxzcGFuPlx1RDgzQ1x1REZEQlx1RkUwRiBFbWVyZ2VuY3kgQm9uZCAoJHtzdGF0ZS5kZWJ0WWVhcnNSZW1haW5pbmd9eSBsZWZ0KTwvc3Bhbj48c3Ryb25nPiQke20uZGVidFNlcnZpY2VDb3N0LnRvRml4ZWQoMSl9TTwvc3Ryb25nPjwvZGl2PmBcbiAgICAgICk7XG4gICAgfVxuICAgIGlmIChtLnBvbGljeVVwa2VlcENvc3QgPiAwKSB7XG4gICAgICBmaXhlZEl0ZW1zLnB1c2goXG4gICAgICAgIGA8ZGl2IGNsYXNzPVwiZml4ZWQtY29zdC1ub3RlXCI+PHNwYW4+XHVEODNEXHVEQ0RDIEFjdGl2ZSBDb3VuY2lsIFBvbGljaWVzPC9zcGFuPjxzdHJvbmc+JCR7bS5wb2xpY3lVcGtlZXBDb3N0LnRvRml4ZWQoMSl9TTwvc3Ryb25nPjwvZGl2PmBcbiAgICAgICk7XG4gICAgfVxuICAgIHRoaXMuZml4ZWRDb3N0c0NvbnRhaW5lci5pbm5lckhUTUwgPSBmaXhlZEl0ZW1zLmpvaW4oJycpO1xuXG4gICAgLy8gUG9saWNpZXMgdGFiXG4gICAgdGhpcy5yZW5kZXJQb2xpY2llcyhzdGF0ZSk7XG5cbiAgICAvLyBCdWlsZGluZyBJbnNwZWN0b3IgY2FyZCBvbiBsZWZ0IHNpZGUgd2hlbiBhIGJ1aWxkaW5nIGlzIGNsaWNrZWRcbiAgICB0aGlzLnJlbmRlckJ1aWxkaW5nSW5zcGVjdG9yKHN0YXRlLCBtKTtcblxuICAgIC8vIExvY2sgQnVkZ2V0IEJ1dHRvblxuICAgIGlmIChtLmlzQmFsYW5jZWQpIHtcbiAgICAgIHRoaXMuYnRuTG9ja0J1ZGdldC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5idG5Mb2NrQnVkZ2V0LnRleHRDb250ZW50ID0gYExvY2sgWWVhciAke3N0YXRlLnllYXJ9IEJ1ZGdldGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuTG9ja0J1ZGdldC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmJ0bkxvY2tCdWRnZXQudGV4dENvbnRlbnQgPSBgQ3V0ICQke01hdGguYWJzKG0uYmFsYW5jZSkudG9GaXhlZCgxKX1NIG9yIFJhaXNlIFRheCB0byBCYWxhbmNlYDtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgTW9kYWwgU2NyZWVuc1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd5ZWFyX3JlcG9ydCcgJiYgc3RhdGUubGFzdFJlcG9ydCkge1xuICAgICAgdGhpcy5zaG93WWVhclJlcG9ydE1vZGFsKHN0YXRlKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2VtZXJnZW5jeScgJiYgc3RhdGUucGVuZGluZ0VtZXJnZW5jeSkge1xuICAgICAgdGhpcy5zaG93RW1lcmdlbmN5TW9kYWwoc3RhdGUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnNob3dHYW1lT3Zlck1vZGFsKHN0YXRlLCBmYWxzZSk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgdGhpcy5zaG93R2FtZU92ZXJNb2RhbChzdGF0ZSwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpZUNoYXJ0KHN0YXRlOiBTaW1TdGF0ZSwgbTogQnVkZ2V0TWV0cmljcyk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMC4xLCBtLmRlcGFydG1lbnRTcGVuZGluZyk7XG4gICAgdGhpcy5waWVUb3RhbC50ZXh0Q29udGVudCA9IGAkJHttLnRvdGFsU3BlbmRpbmcudG9GaXhlZCgwKX1NYDtcblxuICAgIGNvbnN0IHIgPSAzNjtcbiAgICBjb25zdCBjaXJjID0gMiAqIE1hdGguUEkgKiByO1xuICAgIGxldCBvZmZzZXQgPSAwO1xuICAgIGNvbnN0IGNpcmNsZXM6IHN0cmluZ1tdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgREVQQVJUTUVOVFMpIHtcbiAgICAgIGNvbnN0IHZhbCA9IHN0YXRlLmFsbG9jYXRpb25zW2QuaWRdO1xuICAgICAgY29uc3QgZnJhYyA9IHZhbCAvIHRvdGFsO1xuICAgICAgY29uc3QgZGFzaCA9IGZyYWMgKiBjaXJjO1xuICAgICAgY2lyY2xlcy5wdXNoKFxuICAgICAgICBgPGNpcmNsZSBjeD1cIjUwXCIgY3k9XCI1MFwiIHI9XCIke3J9XCIgZmlsbD1cInRyYW5zcGFyZW50XCIgc3Ryb2tlPVwiJHtkLmNvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjIwXCIgc3Ryb2tlLWRhc2hhcnJheT1cIiR7ZGFzaC50b0ZpeGVkKDIpfSAke2NpcmMudG9GaXhlZCgyKX1cIiBzdHJva2UtZGFzaG9mZnNldD1cIiR7KC1vZmZzZXQpLnRvRml4ZWQoMil9XCIgLz5gXG4gICAgICApO1xuICAgICAgb2Zmc2V0ICs9IGRhc2g7XG4gICAgfVxuXG4gICAgdGhpcy5waWVTdmcuaW5uZXJIVE1MID1cbiAgICAgIGA8Y2lyY2xlIGN4PVwiNTBcIiBjeT1cIjUwXCIgcj1cIiR7cn1cIiBmaWxsPVwidHJhbnNwYXJlbnRcIiBzdHJva2U9XCIjZTJlOGYwXCIgc3Ryb2tlLXdpZHRoPVwiMjBcIiAvPmAgK1xuICAgICAgY2lyY2xlcy5qb2luKCcnKSArXG4gICAgICBgPGNpcmNsZSBjeD1cIjUwXCIgY3k9XCI1MFwiIHI9XCIyNFwiIGZpbGw9XCIjZmZmZGY3XCIgLz5gO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQb2xpY2llcyhzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVDb3VudCA9IFBPTElDSUVTLmZpbHRlcigocCkgPT4gc3RhdGUuYWN0aXZlUG9saWNpZXNbcC5pZF0pLmxlbmd0aDtcbiAgICB0aGlzLnBvbGljaWVzVW5sb2NrZWRDb3VudC50ZXh0Q29udGVudCA9IGAke2FjdGl2ZUNvdW50fSAvICR7UE9MSUNJRVMubGVuZ3RofSBBY3RpdmVgO1xuXG4gICAgdGhpcy5wb2xpY2llc0xpc3QuaW5uZXJIVE1MID0gUE9MSUNJRVMubWFwKChwKSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHN0YXRlLnVubG9ja2VkUG9saWNpZXNbcC5pZF07XG4gICAgICBjb25zdCBhY3RpdmUgPSBzdGF0ZS5hY3RpdmVQb2xpY2llc1twLmlkXTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb2xpY3ktY2FyZCAke2FjdGl2ZSA/ICdhY3RpdmUnIDogJyd9ICR7IXVubG9ja2VkID8gJ2xvY2tlZCcgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicG9saWN5LWhlYWRlclwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwb2xpY3ktbmFtZVwiPiR7cC5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLWNoaXAgJHthY3RpdmUgPyAnaGVhbHRoeScgOiB1bmxvY2tlZCA/ICdzdHJhaW5lZCcgOiAnY3JpdGljYWwnfVwiPlxuICAgICAgICAgICAgICAke2FjdGl2ZSA/ICdBY3RpdmUnIDogdW5sb2NrZWQgPyAnVW5sb2NrZWQnIDogYFlyICR7cC51bmxvY2tZZWFyfSAvICR7KHAudW5sb2NrUG9wIC8gMTAwMCkudG9GaXhlZCgxKX1rIFBvcGB9XG4gICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBvbGljeS1kZXNjXCI+JHtwLmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb2xpY3ktYnRuICR7YWN0aXZlID8gJ2VuYWJsZWQnIDogJyd9XCIgZGF0YS1wb2xpY3k9XCIke3AuaWR9XCIgJHshdW5sb2NrZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgJHshdW5sb2NrZWQgPyAnTG9ja2VkJyA6IGFjdGl2ZSA/ICdEaXNhYmxlIFBvbGljeScgOiAnRW5hY3QgUG9saWN5J31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5wb2xpY2llc0xpc3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbltkYXRhLXBvbGljeV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgcGlkID0gYnRuLmRhdGFzZXQucG9saWN5IGFzIFBvbGljeUlkO1xuICAgICAgICB0aGlzLmNiLm9uVG9nZ2xlUG9saWN5KHBpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQnVpbGRpbmdJbnNwZWN0b3Ioc3RhdGU6IFNpbVN0YXRlLCBtOiBCdWRnZXRNZXRyaWNzKTogdm9pZCB7XG4gICAgaWYgKCFzdGF0ZS5zZWxlY3RlZERlcHQpIHtcbiAgICAgIHRoaXMuYnVpbGRpbmdJbnNwZWN0b3IuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGRlcHQgPSBERVBBUlRNRU5UUy5maW5kKChkKSA9PiBkLmlkID09PSBzdGF0ZS5zZWxlY3RlZERlcHQpO1xuICAgIGlmICghZGVwdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaGVhbHRoID0gbS5kZXBhcnRtZW50SGVhbHRoW2RlcHQuaWRdO1xuICAgIGNvbnN0IHJhdGlvID0gTWF0aC5yb3VuZChtLmRlcGFydG1lbnRSYXRpb3NbZGVwdC5pZF0gKiAxMDApO1xuICAgIHRoaXMuYnVpbGRpbmdJbnNwZWN0b3IuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5idWlsZGluZ0luc3BlY3Rvci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaW5zcC10aXRsZVwiPlxuICAgICAgICA8c3Bhbj4ke2RlcHQubmFtZX08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLWNoaXAgJHtoZWFsdGh9XCI+JHtyYXRpb30lIEZ1bmRlZDwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImNvbG9yOiM0NzU1Njk7IG1hcmdpbi1ib3R0b206NHB4O1wiPiR7ZGVwdC5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDsgZm9udC13ZWlnaHQ6NzAwOyBjb2xvcjoke2hlYWx0aCA9PT0gJ2hlYWx0aHknID8gJyMxNTgwM2QnIDogJyNiOTFjMWMnfTtcIj5cbiAgICAgICAgJHtoZWFsdGggPT09ICdoZWFsdGh5JyA/ICdTZXJ2aWNlIHJ1bm5pbmcgc21vb3RobHkhJyA6IGRlcHQudW5kZXJmdW5kV2FybmluZ31cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHBpY2tNYXlvclF1b3RlKHN0YXRlOiBTaW1TdGF0ZSwgbTogQnVkZ2V0TWV0cmljcyk6IHN0cmluZyB7XG4gICAgaWYgKCFtLmlzQmFsYW5jZWQpIHtcbiAgICAgIHJldHVybiBgXCJIb2xkIG9uISBMYXcgcmVxdWlyZXMgU3BlbmRpbmcgPD0gUmV2ZW51ZS4gVHJpbSAkJHtNYXRoLmFicyhtLmJhbGFuY2UpLnRvRml4ZWQoMSl9TSBvciBhZGp1c3QgdGF4ZXMuXCJgO1xuICAgIH1cbiAgICBpZiAobS53YXRlckJ1cnN0UmlzayA+PSA0MCkge1xuICAgICAgcmV0dXJuIGBcIkNhcmVmdWwhIFVuZGVyZnVuZGVkIHdhdGVyIHBpcGVzIHdpbGwgdHJpZ2dlciBjb3N0bHkgYnVyc3RzIG5leHQgeWVhci5cImA7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5zYWxlc1RheFJhdGUgPj0gNi4wKSB7XG4gICAgICByZXR1cm4gYFwiSGlnaCBzYWxlcyB0YXhlcyBhcmUgY29vbGluZyBkb3dudG93biBzaG9wcyBhbmQgc3F1ZWV6aW5nIGZhbWlsaWVzLlwiYDtcbiAgICB9XG4gICAgaWYgKHN0YXRlLndpbnRlclNldmVyaXR5ID09PSAnc2V2ZXJlJykge1xuICAgICAgcmV0dXJuIGBcIkJsaXp6YXJkIGZvcmVjYXN0IGFoZWFkISBLZWVwIHJlc2VydmVzIHJlYWR5IGZvciB3aW50ZXIgcm9hZCAmIGhlYXRpbmcgc3VyZ2VzLlwiYDtcbiAgICB9XG4gICAgaWYgKG0uYmFsYW5jZSA+PSAyLjApIHtcbiAgICAgIHJldHVybiBgXCJMb29raW5nIHNoYXJwISBUaGF0ICskJHttLmJhbGFuY2UudG9GaXhlZCgxKX1NIHN1cnBsdXMgYnVpbGRzIGEgc3Ryb25nIHJhaW55LWRheSByZXNlcnZlLlwiYDtcbiAgICB9XG4gICAgcmV0dXJuIGBcIkJ1ZGdldCBpcyBiYWxhbmNlZCEgQ2hlY2sgYnVpbGRpbmcgcmluZ3MgYmVmb3JlIGxvY2tpbmcgaW4gWWVhciAke3N0YXRlLnllYXJ9LlwiYDtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1llYXJSZXBvcnRNb2RhbChzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCByID0gc3RhdGUubGFzdFJlcG9ydCE7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+WWVhciAke3IueWVhcn0gVG93biBIYWxsIFJlcG9ydDwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LWdyaWRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrXCI+QnVkZ2V0IEJhbGFuY2U8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2XCIgc3R5bGU9XCJjb2xvcjojMTU4MDNkXCI+KyQke3Iuc3VycGx1cy50b0ZpeGVkKDEpfU08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJrXCI+QXBwcm92YWwgU2hpZnQ8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2XCIgc3R5bGU9XCJjb2xvcjoke3IuYXBwcm92YWxEZWx0YSA+PSAwID8gJyMxNTgwM2QnIDogJyNiOTFjMWMnfVwiPlxuICAgICAgICAgICAgICAke3IuYXBwcm92YWxEZWx0YSA+PSAwID8gJysnIDogJyd9JHtyLmFwcHJvdmFsRGVsdGF9JSAoTm93ICR7c3RhdGUuYXBwcm92YWx9JSlcbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImtcIj5DaXR5IEdyb3d0aDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZcIj4ke3IucG9wRGVsdGEgPj0gMCA/ICcrJyA6ICcnfSR7ci5wb3BEZWx0YS50b0xvY2FsZVN0cmluZygpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImtcIj5Eb3dudG93biBSZXRhaWw8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2XCI+JHtyLnJldGFpbEhlYWx0aH0lPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8dWwgY2xhc3M9XCJldmVudC1saXN0XCI+XG4gICAgICAgICAgJHtyLmhpZ2hsaWdodHMubWFwKChoKSA9PiBgPGxpPiR7aH08L2xpPmApLmpvaW4oJycpfVxuICAgICAgICA8L3VsPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2hvaWNlLWJ0biBwcmltYXJ5XCIgaWQ9XCJidG4tcmVwb3J0LW5leHRcIj5cbiAgICAgICAgICAke3N0YXRlLnBlbmRpbmdFbWVyZ2VuY3kgPyAnQWRkcmVzcyBDaXZpYyBFbWVyZ2VuY3kgXHUyMTkyJyA6IGBCZWdpbiBZZWFyICR7c3RhdGUueWVhcn0gQnVkZ2V0IFx1MjE5MmB9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcG9ydC1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNvbnRpbnVlRnJvbVJlcG9ydCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RW1lcmdlbmN5TW9kYWwoc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgZW0gPSBzdGF0ZS5wZW5kaW5nRW1lcmdlbmN5ITtcbiAgICBjb25zdCBjYW5QYXlSZXNlcnZlcyA9IHN0YXRlLnJlc2VydmVzID49IGVtLmNvc3Q7XG4gICAgY29uc3QgYW5udWFsQm9uZCA9IE1hdGgucm91bmQoKChlbS5jb3N0ICogMS4yKSAvIDMpICogMTApIC8gMTA7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIiBzdHlsZT1cImNvbG9yOiNiOTFjMWNcIj5cdUQ4M0RcdURFQTggQ2l2aWMgRW1lcmdlbmN5ITwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD48c3Ryb25nPiR7ZW0udGl0bGV9PC9zdHJvbmc+PC9wPlxuICAgICAgICA8cD4ke2VtLmRlc2NyaXB0aW9ufTwvcD5cbiAgICAgICAgPHA+PHN0cm9uZz5FbWVyZ2VuY3kgQ29zdDo8L3N0cm9uZz4gJCR7ZW0uY29zdC50b0ZpeGVkKDEpfU0gJm5ic3A7fCZuYnNwOyA8c3Ryb25nPllvdXIgUmVzZXJ2ZXM6PC9zdHJvbmc+ICQke3N0YXRlLnJlc2VydmVzLnRvRml4ZWQoMSl9TTwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1vZGFsLWNob2ljZS1idG5cIiBpZD1cImJ0bi1lbS1yZXNlcnZlc1wiICR7IWNhblBheVJlc2VydmVzID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICA8c3Bhbj5QYXkgZnJvbSBSZXNlcnZlcyAoJCR7ZW0uY29zdC50b0ZpeGVkKDEpfU0pPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6IzE1ODAzZFwiPiszJSBBcHByb3ZhbDwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jaG9pY2UtYnRuXCIgaWQ9XCJidG4tZW0tYm9uZFwiPlxuICAgICAgICAgIDxzcGFuPklzc3VlIEVtZXJnZW5jeSBCb25kICgrJCR7YW5udWFsQm9uZC50b0ZpeGVkKDEpfU0veXIgXHUwMEQ3IDN5KTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiNiNDUzMDlcIj4tMiUgQXBwcm92YWw8L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2hvaWNlLWJ0blwiIGlkPVwiYnRuLWVtLWN1dHNcIj5cbiAgICAgICAgICA8c3Bhbj5FbWVyZ2VuY3kgU2VydmljZSBDdXRzIChObyBEZWJ0KTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiNiOTFjMWNcIj4tJHtlbS5hcHByb3ZhbFBlbmFsdHlJZkN1dH0lIEFwcHJvdmFsPC9zcGFuPlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVtLXJlc2VydmVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkVtZXJnZW5jeUNob2ljZSgncmVzZXJ2ZXMnKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbS1ib25kJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkVtZXJnZW5jeUNob2ljZSgnYm9uZCcpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVtLWN1dHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uRW1lcmdlbmN5Q2hvaWNlKCdjdXRzJykpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93R2FtZU92ZXJNb2RhbChzdGF0ZTogU2ltU3RhdGUsIGlzVmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiIHN0eWxlPVwiY29sb3I6JHtpc1ZpY3RvcnkgPyAnIzE1ODAzZCcgOiAnI2I5MWMxYyd9XCI+XG4gICAgICAgICR7aXNWaWN0b3J5ID8gJ1x1RDgzQ1x1REZDNiBSZS1FbGVjdGVkISBUZXJtIENvbXBsZXRlIScgOiAnXHVEODNEXHVEQ0M5IFRlcm0gRW5kZWQnfVxuICAgICAgPC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgIDxwPiR7XG4gICAgICAgICAgaXNWaWN0b3J5XG4gICAgICAgICAgICA/IGBDb25ncmF0dWxhdGlvbnMsIE1heW9yISBZb3UgYmFsYW5jZWQgYWxsICR7c3RhdGUubWF4WWVhcnN9IG11bmljaXBhbCBidWRnZXRzIGFuZCBndWlkZWQgeW91ciBjaXR5IHRvICR7c3RhdGUucG9wdWxhdGlvbi50b0xvY2FsZVN0cmluZygpfSByZXNpZGVudHMuYFxuICAgICAgICAgICAgOiBzdGF0ZS5nYW1lT3ZlclJlYXNvblxuICAgICAgICB9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LWdyaWRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVwb3J0LXRpbGVcIj48ZGl2IGNsYXNzPVwia1wiPkZpbmFsIFNjb3JlPC9kaXY+PGRpdiBjbGFzcz1cInZcIj4ke3N0YXRlLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlcG9ydC10aWxlXCI+PGRpdiBjbGFzcz1cImtcIj5CZXN0IFNjb3JlPC9kaXY+PGRpdiBjbGFzcz1cInZcIj4ke3N0YXRlLmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpfTwvZGl2PjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtdGlsZVwiPjxkaXYgY2xhc3M9XCJrXCI+QXBwcm92YWw8L2Rpdj48ZGl2IGNsYXNzPVwidlwiPiR7c3RhdGUuYXBwcm92YWx9JTwvZGl2PjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXBvcnQtdGlsZVwiPjxkaXYgY2xhc3M9XCJrXCI+UmVzZXJ2ZXM8L2Rpdj48ZGl2IGNsYXNzPVwidlwiPiQke3N0YXRlLnJlc2VydmVzLnRvRml4ZWQoMSl9TTwvZGl2PjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgJHtcbiAgICAgICAgICBpc1ZpY3RvcnlcbiAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJtb2RhbC1jaG9pY2UtYnRuIHByaW1hcnlcIiBpZD1cImJ0bi1lbmRsZXNzXCI+Q29udGludWUgRW5kbGVzcyBUZXJtPC9idXR0b24+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jaG9pY2UtYnRuICR7aXNWaWN0b3J5ID8gJycgOiAncHJpbWFyeSd9XCIgaWQ9XCJidG4tcmVzdGFydFwiPlN0YXJ0IE5ldyBUZXJtPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmRsZXNzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNvbnRpbnVlRW5kbGVzcygpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVzdGFydCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hlbHBNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5DaXZpYyBCdWRnZXRpbmcgR3VpZGU8L2gyPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgPHVsIGNsYXNzPVwiZXZlbnQtbGlzdFwiPlxuICAgICAgICAgIDxsaT48c3Ryb25nPlplcm8tRGVmaWNpdCBMYXc6PC9zdHJvbmc+IFRvdGFsIFNwZW5kaW5nIG11c3QgYmUgJmxlOyBUb3RhbCBSZXZlbnVlIGJlZm9yZSBsb2NraW5nIGVhY2ggeWVhcidzIGJ1ZGdldC4gU3VycGx1c2VzIGJ1aWxkIFJlc2VydmVzLjwvbGk+XG4gICAgICAgICAgPGxpPjxzdHJvbmc+V2F0ZXIgUGlwZXM6PC9zdHJvbmc+IFVuZGVyZnVuZGluZyBXYXRlciBXb3JrcyBjYXVzZXMgZXhwZW5zaXZlIHBpcGUgYnVyc3RzIHRoZSBmb2xsb3dpbmcgeWVhciE8L2xpPlxuICAgICAgICAgIDxsaT48c3Ryb25nPlNhbGVzIFRheCBUcmFkZS1vZmY6PC9zdHJvbmc+IFNwaWtpbmcgU2FsZXMgVGF4ICgmZ2U7IDYlKSBidXJkZW5zIGxvd2VyLWluY29tZSBob3VzZWhvbGRzIGFuZCBjb29scyBkb3dudG93biByZXRhaWwuPC9saT5cbiAgICAgICAgICA8bGk+PHN0cm9uZz5XaW50ZXIgU3Rvcm1zOjwvc3Ryb25nPiBXYXRjaCB0aGUgdG9wIGZvcmVjYXN0IGJhbm5lclx1MjAxNGhlYXZ5IHdpbnRlcnMgc3Bpa2UgaGVhdGluZyBhbmQgcm9hZCByZXBhaXIgY29zdHMuPC9saT5cbiAgICAgICAgICA8bGk+PHN0cm9uZz5DaXZpYyBFbWVyZ2VuY2llczo8L3N0cm9uZz4gS2VlcCBSZXNlcnZlIEZ1bmRzIGhlYWx0aHkgc28geW91IGRvbid0IGhhdmUgdG8gYm9ycm93IGJvbmRzIG9yIHNsYXNoIHNlcnZpY2VzITwvbGk+XG4gICAgICAgICAgPGxpPjxzdHJvbmc+QnVpbGRpbmcgUmluZ3M6PC9zdHJvbmc+IEdyZWVuID0gSGVhbHRoeSwgQW1iZXIgPSBTdHJhaW5lZCwgUmVkID0gQ3JpdGljYWwuIFRhcCBhbnkgYnVpbGRpbmcgdG8gaW5zcGVjdCBpdC48L2xpPlxuICAgICAgICA8L3VsPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2hvaWNlLWJ0biBwcmltYXJ5XCIgaWQ9XCJidG4tY2xvc2UtaGVscFwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1oZWxwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FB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QUNaLFFBQVEsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIscUJBQVcsZUFBZSxFQUFFO0FBQUEsUUFDOUI7QUFDQSxnQkFBUTtBQUFBLE1BQ1Y7QUFBQSxNQUNBLFFBQVE7QUFDTixvQkFBWSxNQUFNLE1BQU0sV0FBVztBQUFBLE1BQ3JDO0FBQUEsTUFDQSxTQUFTO0FBQ1Asb0JBQVksTUFBTSxPQUFPLFdBQVc7QUFBQSxNQUN0QztBQUFBLE1BQ0EsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsZUFBZTtBQUFBLElBQ2pCO0FBRUEsWUFBUTtBQUFBLEVBQ1Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAic3RhdGUiLCAiUGhhc2VyIiwgInN0YXRlIiwgInN0YXRlIiwgIlBoYXNlciJdCn0K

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

  // ../tmp/pf-build-phaser-shim-OUpeGO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-OUpeGO/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/island_bgm.mp3",
    slider_tick: "assets/audio/slider_tick.wav",
    efficient_chime: "assets/audio/efficient_chime.wav",
    inefficient_thud: "assets/audio/inefficient_thud.wav",
    unattainable_buzz: "assets/audio/unattainable_buzz.wav",
    tech_fanfare: "assets/audio/tech_fanfare.wav",
    event_alert: "assets/audio/event_alert.wav",
    ui_click: "assets/audio/ui_click.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "tradeoff_island_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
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
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    playTick(pitchRatio = 1) {
      this.manager.playSfx("slider_tick", {
        volume: 0.42,
        rate: Math.max(0.75, Math.min(1.45, pitchRatio)),
        minGapMs: 65
      });
    }
    playEfficient() {
      this.manager.playSfx("efficient_chime", { volume: 0.65, minGapMs: 250 });
    }
    playInefficient() {
      this.manager.playSfx("inefficient_thud", { volume: 0.6, minGapMs: 220 });
    }
    playUnattainable() {
      this.manager.playSfx("unattainable_buzz", { volume: 0.6, minGapMs: 220 });
    }
    playTechUpgrade() {
      this.manager.playSfx("tech_fanfare", { volume: 0.85, minGapMs: 300 });
    }
    playEventAlert() {
      this.manager.playSfx("event_alert", { volume: 0.72, minGapMs: 300 });
    }
    playClick() {
      this.manager.playSfx("ui_click", { volume: 0.5, minGapMs: 60 });
    }
  };

  // src/economy.ts
  var BASE_MAX_FOOD = 100;
  var BASE_MAX_BOATS = 20;
  var PPF_CONCAVITY = 1.75;
  var CYCLE_DURATION_SEC = 3;
  function createInitialTechs() {
    return [
      {
        id: "hydroponics",
        name: "Hydroponic Terraces",
        cost: 40,
        effectText: "+45% Food Cap (Vertical PPF Shift)",
        foodMult: 1.45,
        boatMult: 1,
        owned: false
      },
      {
        id: "composite_hulls",
        name: "Composite Hulls",
        cost: 50,
        effectText: "+45% Boat Cap (Horizontal PPF Shift)",
        foodMult: 1,
        boatMult: 1.45,
        owned: false
      },
      {
        id: "solar_microgrid",
        name: "Solar Microgrid",
        cost: 70,
        effectText: "+35% Entire PPF + Golden Frontier",
        foodMult: 1.35,
        boatMult: 1.35,
        owned: false
      },
      {
        id: "luxury_pavilions",
        name: "Artisan Pavilions",
        cost: 100,
        effectText: "+25% Entire PPF + Luxury Goods",
        foodMult: 1.25,
        boatMult: 1.25,
        unlocksLuxury: true,
        owned: false
      }
    ];
  }
  var EVENT_POOL = [
    {
      id: "fish_demand_spike",
      tag: "GLOBAL TRADE EVENT",
      title: "Global Fish Demand Spike!",
      description: "Neighboring ports are paying a huge premium for freshly built fishing fleets. Will you slide labor toward the shipyard?",
      choices: [
        {
          label: "Export Fleet Push",
          detail: "+65% Boat value for 18s (higher food opportunity cost!)",
          effectId: "fish_boom"
        },
        {
          label: "Keep Balanced Trade",
          detail: "Gain +22 Research Points immediately without shifting.",
          effectId: "steady_rp"
        }
      ]
    },
    {
      id: "tech_breakthrough",
      tag: "SCIENCE BREAKTHROUGH",
      title: "Kelp Fertilizer Discovery!",
      description: "Island botanists found a nutrient-rich seaweed blend that boosts coastal crop yields.",
      choices: [
        {
          label: "Deploy on Terraces",
          detail: "+18% temporary productivity boost for 18s & +18 RP.",
          effectId: "kelp_boost"
        },
        {
          label: "License Patent Abroad",
          detail: "Gain +42 Research Points immediately toward Tech Shifts.",
          effectId: "patent_rp"
        }
      ]
    },
    {
      id: "emergency_stimulus",
      tag: "POLICY CHOICE",
      title: "Coastal Stimulus Grant",
      description: "A regional trade council offers emergency funding. How should the island invest this scarce capital?",
      choices: [
        {
          label: "Solar R&D Lab",
          detail: "Instant +35 Research Points to accelerate PPF expansion.",
          effectId: "stimulus_rp"
        },
        {
          label: "Market Festival Subsidy",
          detail: "Instant +260 Score and +30% Food value for 18s.",
          effectId: "stimulus_food"
        }
      ]
    },
    {
      id: "tropical_squall",
      tag: "WEATHER SHOCK",
      title: "Passing Tropical Squall",
      description: "Storm clouds dim the solar panels! Without backup power, the PPF temporarily contracts inward by 15%.",
      choices: [
        {
          label: "Ride Out the Squall",
          detail: "PPF contracts -15% for 12s, then awards +30 RP resilience bonus.",
          effectId: "squall_contract"
        },
        {
          label: "Run Backup Batteries (-15 RP)",
          detail: "Spend 15 RP (if available) to keep the full frontier active.",
          effectId: "squall_shield"
        }
      ]
    },
    {
      id: "harvest_festival",
      tag: "SEASONAL DEMAND",
      title: "Sunlit Harvest Festival",
      description: "Island ferries bring visitors eager for fresh coastal produce and harbor boat tours.",
      choices: [
        {
          label: "Prioritize Farm Feast",
          detail: "+60% Food value for 18s (slide left toward Food Crops).",
          effectId: "food_boom"
        },
        {
          label: "Host Harbor Regatta",
          detail: "+60% Boat value for 18s (slide right toward Fishing Boats).",
          effectId: "fish_boom"
        }
      ]
    }
  ];
  function frontierFoodAtBoats(boats, maxBoats, maxFood) {
    const x = Math.max(0, Math.min(1, boats / Math.max(1e-3, maxBoats)));
    const inner = Math.max(0, 1 - Math.pow(x, PPF_CONCAVITY));
    return maxFood * Math.pow(inner, 1 / PPF_CONCAVITY);
  }
  function pointFromAllocation(u, utilization, maxBoats, maxFood) {
    const clampedU = Math.max(0, Math.min(1, u));
    const clampedUtil = Math.max(0.15, Math.min(1, utilization));
    const bFrontier = clampedU * maxBoats;
    const fFrontier = frontierFoodAtBoats(bFrontier, maxBoats, maxFood);
    return {
      boats: bFrontier * clampedUtil,
      food: fFrontier * clampedUtil
    };
  }
  function marginalCostFoodPerBoat(u, maxBoats, maxFood) {
    const x = Math.max(0.02, Math.min(0.985, u));
    const p = PPF_CONCAVITY;
    const baseRatio = maxFood / Math.max(1e-3, maxBoats);
    const numerator = Math.pow(x, p - 1);
    const denom = Math.pow(Math.max(4e-3, 1 - Math.pow(x, p)), 1 - 1 / p);
    return baseRatio * (numerator / denom);
  }
  function frontierRadius(boats, food, maxBoats, maxFood) {
    const xb = Math.max(0, boats) / Math.max(1e-3, maxBoats);
    const yf = Math.max(0, food) / Math.max(1e-3, maxFood);
    const sum = Math.pow(xb, PPF_CONCAVITY) + Math.pow(yf, PPF_CONCAVITY);
    return Math.pow(sum, 1 / PPF_CONCAVITY);
  }
  var EconomyEngine = class {
    state;
    eventCooldown = 16;
    eventIndex = 0;
    constructor() {
      this.state = this.buildInitialState();
    }
    buildInitialState() {
      const maxFood = BASE_MAX_FOOD;
      const maxBoats = BASE_MAX_BOATS;
      const allocation = 0.5;
      const utilization = 1;
      const pt = pointFromAllocation(allocation, utilization, maxBoats, maxFood);
      const moc = marginalCostFoodPerBoat(allocation, maxBoats, maxFood);
      return {
        screen: "title",
        score: 0,
        researchPoints: 15,
        cycle: 1,
        cycleProgress: 0,
        allocation,
        utilization,
        maxFood,
        maxBoats,
        prevMaxFood: maxFood,
        prevMaxBoats: maxBoats,
        food: pt.food,
        boats: pt.boats,
        marginalCostFoodPerBoat: moc,
        classification: "efficient",
        diagnosticMessage: "Efficient frontier! Full labor & solar power active (+50% RP bonus).",
        probe: null,
        goldenFrontier: false,
        luxuryUnlocked: false,
        luxuryBonusPerCycle: 0,
        shockMult: 1,
        shockTimer: 0,
        techs: createInitialTechs(),
        demand: this.makeStandardDemand(1, maxBoats, maxFood),
        demandMet: true,
        activeEvent: null,
        tierName: "Coastal Village",
        victoryShown: false,
        lives: 3,
        player: {
          allocation,
          utilization,
          food: pt.food,
          boats: pt.boats
        }
      };
    }
    makeStandardDemand(cycle, maxBoats, maxFood) {
      const mode = cycle % 3;
      if (mode === 1) {
        const minB2 = Math.round(maxBoats * 0.42);
        const minF2 = Math.round(maxFood * 0.65);
        return {
          id: `bal_${cycle}`,
          title: "Balanced Harbor & Harvest",
          description: `Reach at least ${minF2}t Food and ${minB2} Boats on the curve for +30% bonus.`,
          minBoats: minB2,
          minFood: minF2,
          foodValueMult: 1,
          boatValueMult: 1,
          timeRemaining: 24
        };
      }
      if (mode === 2) {
        const minB2 = Math.round(maxBoats * 0.68);
        const minF2 = Math.round(maxFood * 0.35);
        return {
          id: `fleet_${cycle}`,
          title: "Fishing Fleet Expansion",
          description: `Build at least ${minB2} Boats (with \u2265 ${minF2}t Food) to supply coastal markets.`,
          minBoats: minB2,
          minFood: minF2,
          foodValueMult: 0.95,
          boatValueMult: 1.35,
          timeRemaining: 24
        };
      }
      const minB = Math.round(maxBoats * 0.25);
      const minF = Math.round(maxFood * 0.82);
      return {
        id: `harvest_${cycle}`,
        title: "Island Food Reserve",
        description: `Harvest at least ${minF}t Food (with \u2265 ${minB} Boats) for winter stores.`,
        minBoats: minB,
        minFood: minF,
        foodValueMult: 1.35,
        boatValueMult: 0.95,
        timeRemaining: 24
      };
    }
    reset() {
      this.eventCooldown = 16;
      this.eventIndex = 0;
      this.state = this.buildInitialState();
      this.state.screen = "playing";
    }
    recomputeCapacities(saveGhost = false) {
      const s = this.state;
      if (saveGhost) {
        s.prevMaxFood = s.maxFood;
        s.prevMaxBoats = s.maxBoats;
      }
      let fMult = 1;
      let bMult = 1;
      let ownedCount = 0;
      let luxury = false;
      for (const t of s.techs) {
        if (t.owned) {
          fMult *= t.foodMult;
          bMult *= t.boatMult;
          ownedCount++;
          if (t.unlocksLuxury) luxury = true;
        }
      }
      s.maxFood = BASE_MAX_FOOD * fMult * s.shockMult;
      s.maxBoats = BASE_MAX_BOATS * bMult * s.shockMult;
      s.goldenFrontier = ownedCount >= 1;
      s.luxuryUnlocked = luxury;
      s.luxuryBonusPerCycle = luxury ? 18 : 0;
      if (ownedCount === 0) s.tierName = "Coastal Village";
      else if (ownedCount === 1) s.tierName = "Solar Outpost";
      else if (ownedCount === 2) s.tierName = "Trade Harbor";
      else if (ownedCount === 3) s.tierName = "Golden Archipelago";
      else s.tierName = "Frontier Master";
      this.recomputeOutputs();
    }
    recomputeOutputs() {
      const s = this.state;
      const pt = pointFromAllocation(s.allocation, s.utilization, s.maxBoats, s.maxFood);
      s.boats = pt.boats;
      s.food = pt.food;
      s.marginalCostFoodPerBoat = marginalCostFoodPerBoat(
        s.allocation,
        s.maxBoats,
        s.maxFood
      );
      s.player = {
        allocation: s.allocation,
        utilization: s.utilization,
        food: s.food,
        boats: s.boats
      };
      if (s.probe && s.probe.timer > 0) {
        s.classification = "unattainable";
        s.diagnosticMessage = "Unattainable exterior point! Invest in Tech Shifts to expand the PPF outward.";
      } else if (s.utilization >= 0.975) {
        s.utilization = 1;
        s.classification = "efficient";
        s.diagnosticMessage = "Efficient frontier! Full labor & solar power active (+50% RP bonus).";
      } else {
        const idlePct = Math.round((1 - s.utilization) * 100);
        s.classification = "inefficient";
        s.diagnosticMessage = `Inefficient interior point (${idlePct}% idle labor/solar). Drag outward for free extra output!`;
      }
      s.demandMet = s.boats >= s.demand.minBoats - 0.15 && s.food >= s.demand.minFood - 0.5;
    }
    setAllocation(u, utilization = 1) {
      this.state.allocation = Math.max(0, Math.min(1, u));
      this.state.utilization = Math.max(0.2, Math.min(1, utilization));
      this.state.probe = null;
      this.recomputeOutputs();
    }
    snapToFrontier() {
      this.state.utilization = 1;
      this.state.probe = null;
      this.recomputeOutputs();
    }
    /**
     * Handles a direct click/drag on the PPF chart in data coordinates (boats, food).
     */
    inspectPoint(boats, food) {
      const s = this.state;
      const b = Math.max(0, boats);
      const f = Math.max(0, food);
      const r = frontierRadius(b, f, s.maxBoats, s.maxFood);
      if (r > 1.055) {
        s.probe = { boats: b, food: f, timer: 4.5 };
        this.recomputeOutputs();
        return "unattainable";
      }
      const xb = b / Math.max(1e-3, s.maxBoats);
      const u = Math.max(0, Math.min(1, xb / Math.max(1e-3, r)));
      s.probe = null;
      s.allocation = u;
      if (r >= 0.935) {
        s.utilization = 1;
        this.recomputeOutputs();
        return "efficient";
      } else {
        s.utilization = Math.max(0.2, r);
        this.recomputeOutputs();
        return "inefficient";
      }
    }
    buyTech(id) {
      const s = this.state;
      const tech = s.techs.find((t) => t.id === id);
      if (!tech || tech.owned || s.researchPoints < tech.cost) return false;
      s.researchPoints -= tech.cost;
      tech.owned = true;
      s.score += tech.cost * 5;
      this.recomputeCapacities(true);
      return true;
    }
    allTechsOwned() {
      return this.state.techs.every((t) => t.owned);
    }
    triggerNextEvent() {
      const ev = EVENT_POOL[this.eventIndex % EVENT_POOL.length];
      this.eventIndex++;
      this.state.activeEvent = ev;
      return ev;
    }
    resolveEventChoice(effectId) {
      const s = this.state;
      s.activeEvent = null;
      this.eventCooldown = 20;
      switch (effectId) {
        case "fish_boom":
          s.demand = {
            id: "ev_fish_boom",
            title: "Global Fish Export Boom!",
            description: `Boat value +65%! Target \u2265 ${Math.round(s.maxBoats * 0.72)} Boats.`,
            minBoats: Math.round(s.maxBoats * 0.72),
            minFood: Math.round(s.maxFood * 0.2),
            foodValueMult: 1,
            boatValueMult: 1.65,
            timeRemaining: 18
          };
          this.recomputeOutputs();
          return "Fish Export Boom active (+65% Boat value)!";
        case "food_boom":
          s.demand = {
            id: "ev_food_boom",
            title: "Harvest Festival Feast!",
            description: `Food value +60%! Target \u2265 ${Math.round(s.maxFood * 0.8)}t Food.`,
            minBoats: Math.round(s.maxBoats * 0.2),
            minFood: Math.round(s.maxFood * 0.8),
            foodValueMult: 1.6,
            boatValueMult: 1,
            timeRemaining: 18
          };
          this.recomputeOutputs();
          return "Harvest Feast active (+60% Food value)!";
        case "steady_rp":
          s.researchPoints += 22;
          return "Earned +22 Research Points!";
        case "kelp_boost":
          s.shockMult = 1.18;
          s.shockTimer = 18;
          s.researchPoints += 18;
          this.recomputeCapacities(false);
          return "Kelp Fertilizer boosted frontier +18% & +18 RP!";
        case "patent_rp":
          s.researchPoints += 42;
          return "Patent licensed for +42 Research Points!";
        case "stimulus_rp":
          s.researchPoints += 35;
          return "Solar R&D funded (+35 RP)!";
        case "stimulus_food":
          s.score += 260;
          s.demand.foodValueMult = 1.3;
          return "Festival Subsidy: +260 Score & +30% Food value!";
        case "squall_contract":
          s.shockMult = 0.85;
          s.shockTimer = 12;
          s.researchPoints += 30;
          this.recomputeCapacities(false);
          return "Tropical Squall: PPF temporarily contracted -15% (+30 RP resilience)!";
        case "squall_shield":
          if (s.researchPoints >= 15) {
            s.researchPoints -= 15;
            return "Backup batteries held the full frontier (-15 RP)!";
          }
          s.shockMult = 0.85;
          s.shockTimer = 10;
          this.recomputeCapacities(false);
          return "Not enough RP \u2014 squall briefly contracted PPF -15%!";
        default:
          return "Island policy updated!";
      }
    }
    /**
     * Advances simulation by dt seconds. Returns flags for cycle completion,
     * newly triggered event, or victory milestone.
     */
    step(dt) {
      const res = {
        cycleCompleted: false,
        eventTriggered: false,
        victoryReached: false,
        rpEarned: 0,
        scoreEarned: 0
      };
      const s = this.state;
      if (s.screen !== "playing" || s.activeEvent) {
        return res;
      }
      if (s.probe) {
        s.probe.timer -= dt;
        if (s.probe.timer <= 0) {
          s.probe = null;
          this.recomputeOutputs();
        }
      }
      if (s.shockTimer > 0) {
        s.shockTimer -= dt;
        if (s.shockTimer <= 0) {
          s.shockTimer = 0;
          s.shockMult = 1;
          this.recomputeCapacities(false);
        }
      }
      s.demand.timeRemaining -= dt;
      if (s.demand.timeRemaining <= 0) {
        s.demand = this.makeStandardDemand(s.cycle + 1, s.maxBoats, s.maxFood);
        this.recomputeOutputs();
      }
      this.eventCooldown -= dt;
      if (this.eventCooldown <= 0) {
        this.triggerNextEvent();
        res.eventTriggered = true;
        return res;
      }
      s.cycleProgress += dt / CYCLE_DURATION_SEC;
      if (s.cycleProgress >= 1) {
        s.cycleProgress -= 1;
        s.cycle += 1;
        res.cycleCompleted = true;
        const isEff = s.utilization >= 0.975;
        const effMult = isEff ? 1.5 : 0.65 * s.utilization;
        const demandBonus = s.demandMet ? 1.3 : 1;
        const weightedOutput = s.food * 0.45 * s.demand.foodValueMult + s.boats * 2.3 * s.demand.boatValueMult;
        const rpEarned = Math.max(
          3,
          Math.round(weightedOutput / 11.5 * effMult * demandBonus)
        );
        const scoreEarned = Math.round(
          weightedOutput * effMult * demandBonus + s.luxuryBonusPerCycle * 4
        );
        s.researchPoints += rpEarned;
        s.score += scoreEarned;
        res.rpEarned = rpEarned;
        res.scoreEarned = scoreEarned;
        if (!s.victoryShown && this.allTechsOwned()) {
          s.victoryShown = true;
          res.victoryReached = true;
        }
      }
      return res;
    }
  };

  // src/ppfChart.ts
  var PPFChart = class {
    canvas;
    ctx;
    callbacks;
    dragging = false;
    displayMaxBoats = 26;
    displayMaxFood = 130;
    // Chart plot margins in CSS pixels
    pad = { top: 20, right: 18, bottom: 34, left: 46 };
    cssW = 360;
    cssH = 220;
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for PPFChart");
      this.ctx = ctx;
      this.callbacks = callbacks;
      this.resize();
      this.bindEvents();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(110, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cssW = w;
      this.cssH = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    bindEvents() {
      const handlePointer = (e, isDrag) => {
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const { boats, food } = this.pixelToData(px, py);
        this.callbacks.onInspectPoint(boats, food, isDrag);
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.canvas.setPointerCapture(e.pointerId);
        handlePointer(e, false);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        handlePointer(e, true);
      });
      const endDrag = (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
        }
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    plotBounds() {
      const x0 = this.pad.left;
      const y0 = this.pad.top;
      const w = Math.max(60, this.cssW - this.pad.left - this.pad.right);
      const h = Math.max(50, this.cssH - this.pad.top - this.pad.bottom);
      return { x0, y0, w, h, x1: x0 + w, y1: y0 + h };
    }
    dataToPixel(boats, food) {
      const b = this.plotBounds();
      const x = b.x0 + boats / this.displayMaxBoats * b.w;
      const y = b.y1 - food / this.displayMaxFood * b.h;
      return { x, y };
    }
    pixelToData(px, py) {
      const b = this.plotBounds();
      const nx = Math.max(0, Math.min(1.05, (px - b.x0) / b.w));
      const ny = Math.max(0, Math.min(1.05, (b.y1 - py) / b.h));
      return {
        boats: nx * this.displayMaxBoats,
        food: ny * this.displayMaxFood
      };
    }
    render(state, dt) {
      const targetMaxB = Math.max(26, state.maxBoats * 1.28);
      const targetMaxF = Math.max(130, state.maxFood * 1.28);
      const lerp = Math.min(1, dt * 6);
      this.displayMaxBoats += (targetMaxB - this.displayMaxBoats) * lerp;
      this.displayMaxFood += (targetMaxF - this.displayMaxFood) * lerp;
      const ctx = this.ctx;
      const { x0, y0, w, h, x1, y1 } = this.plotBounds();
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      ctx.fillStyle = "#fffefb";
      ctx.fillRect(0, 0, this.cssW, this.cssH);
      ctx.strokeStyle = "#efe5d1";
      ctx.lineWidth = 1;
      const gridSteps = 4;
      for (let i = 1; i <= gridSteps; i++) {
        const gx = x0 + w * i / gridSteps;
        const gy = y1 - h * i / gridSteps;
        ctx.beginPath();
        ctx.moveTo(gx, y0);
        ctx.lineTo(gx, y1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x1, gy);
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      const startPt = this.dataToPixel(0, state.maxFood);
      ctx.moveTo(x0, y1);
      ctx.lineTo(startPt.x, startPt.y);
      const steps = 64;
      for (let i = 1; i <= steps; i++) {
        const bVal = state.maxBoats * i / steps;
        const fVal = frontierFoodAtBoats(bVal, state.maxBoats, state.maxFood);
        const p = this.dataToPixel(bVal, fVal);
        ctx.lineTo(p.x, p.y);
      }
      ctx.lineTo(x0, y1);
      ctx.closePath();
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      if (state.goldenFrontier) {
        grad.addColorStop(0, "rgba(246, 185, 24, 0.22)");
        grad.addColorStop(1, "rgba(22, 138, 173, 0.14)");
      } else {
        grad.addColorStop(0, "rgba(25, 135, 84, 0.14)");
        grad.addColorStop(1, "rgba(22, 138, 173, 0.14)");
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.fillStyle = "rgba(19, 54, 71, 0.34)";
      ctx.textAlign = "left";
      ctx.fillText("INEFFICIENT", x0 + 8, y1 - 10);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(214, 69, 69, 0.45)";
      ctx.fillText("UNATTAINABLE", x1 - 6, y0 + 13);
      ctx.restore();
      if (Math.abs(state.prevMaxBoats - state.maxBoats) > 0.5 || Math.abs(state.prevMaxFood - state.maxFood) > 1) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(105, 138, 152, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const bVal = state.prevMaxBoats * i / steps;
          const fVal = frontierFoodAtBoats(
            bVal,
            state.prevMaxBoats,
            state.prevMaxFood
          );
          const p = this.dataToPixel(bVal, fVal);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      const demPt = this.dataToPixel(state.demand.minBoats, state.demand.minFood);
      if (demPt.x <= x1 && demPt.y >= y0) {
        ctx.save();
        ctx.strokeStyle = state.demandMet ? "rgba(25, 135, 84, 0.55)" : "rgba(217, 155, 0, 0.65)";
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(demPt.x, demPt.y);
        ctx.lineTo(demPt.x, y1);
        ctx.moveTo(x0, demPt.y);
        ctx.lineTo(demPt.x, demPt.y);
        ctx.stroke();
        ctx.fillStyle = state.demandMet ? "#198754" : "#d99b00";
        ctx.beginPath();
        ctx.arc(demPt.x, demPt.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      if (state.goldenFrontier) {
        ctx.shadowColor = "rgba(246, 185, 24, 0.55)";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "#e09a00";
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = "#0e7490";
        ctx.lineWidth = 3.5;
      }
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const bVal = state.maxBoats * i / steps;
        const fVal = frontierFoodAtBoats(bVal, state.maxBoats, state.maxFood);
        const p = this.dataToPixel(bVal, fVal);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "#133647";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0, y1);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.fillStyle = "#4b6b7a";
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= gridSteps; i++) {
        const val = Math.round(this.displayMaxFood * i / gridSteps);
        const gy = y1 - h * i / gridSteps;
        ctx.fillText(String(val), x0 - 6, gy);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let i = 0; i <= gridSteps; i++) {
        const val = Math.round(this.displayMaxBoats * i / gridSteps);
        const gx = x0 + w * i / gridSteps;
        ctx.fillText(String(val), gx, y1 + 5);
      }
      ctx.fillStyle = "#0b4f6c";
      ctx.font = "700 11px VarelaRound, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Fishing Boats \u2192", x0 + w * 0.5, this.cssH - 13);
      ctx.save();
      ctx.translate(12, y0 + h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillText("Food Crops (t) \u2192", 0, 0);
      ctx.restore();
      const activePt = this.dataToPixel(state.boats, state.food);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(19, 54, 71, 0.35)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(activePt.x, activePt.y);
      ctx.lineTo(activePt.x, y1);
      ctx.moveTo(x0, activePt.y);
      ctx.lineTo(activePt.x, activePt.y);
      ctx.stroke();
      ctx.restore();
      if (state.utilization >= 0.975 && state.allocation > 0.03 && state.allocation < 0.97) {
        const slopeData = -state.marginalCostFoodPerBoat;
        const dBoats = this.displayMaxBoats * 0.11;
        const pA = this.dataToPixel(
          state.boats - dBoats,
          state.food - slopeData * dBoats
        );
        const pB = this.dataToPixel(
          state.boats + dBoats,
          state.food + slopeData * dBoats
        );
        ctx.save();
        ctx.strokeStyle = "rgba(217, 119, 6, 0.72)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
        ctx.restore();
      }
      const dotColor = state.utilization >= 0.975 ? state.goldenFrontier ? "#f59e0b" : "#198754" : "#d97706";
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = dotColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(activePt.x, activePt.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(activePt.x, activePt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (state.probe && state.probe.timer > 0) {
        const probePt = this.dataToPixel(state.probe.boats, state.probe.food);
        const clampedX = Math.min(x1 - 8, Math.max(x0 + 8, probePt.x));
        const clampedY = Math.max(y0 + 8, Math.min(y1 - 8, probePt.y));
        ctx.save();
        ctx.strokeStyle = "#d64545";
        ctx.fillStyle = "#fde2e2";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(clampedX, clampedY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(clampedX - 3.5, clampedY - 3.5);
        ctx.lineTo(clampedX + 3.5, clampedY + 3.5);
        ctx.moveTo(clampedX + 3.5, clampedY - 3.5);
        ctx.lineTo(clampedX - 3.5, clampedY + 3.5);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  // src/scenes/DioramaScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var FARM_SLOTS = [
    { nx: 0.25, ny: 0.24, scale: 0.34 },
    { nx: 0.32, ny: 0.27, scale: 0.34 },
    { nx: 0.21, ny: 0.32, scale: 0.36 },
    { nx: 0.29, ny: 0.35, scale: 0.36 },
    { nx: 0.37, ny: 0.36, scale: 0.35 },
    { nx: 0.24, ny: 0.42, scale: 0.37 },
    { nx: 0.33, ny: 0.44, scale: 0.37 },
    { nx: 0.41, ny: 0.44, scale: 0.35 }
  ];
  var BOAT_SLOTS = [
    { nx: 0.62, ny: 0.64, scale: 0.34 },
    { nx: 0.72, ny: 0.66, scale: 0.35 },
    { nx: 0.56, ny: 0.74, scale: 0.36 },
    { nx: 0.68, ny: 0.76, scale: 0.37 },
    { nx: 0.79, ny: 0.73, scale: 0.36 },
    { nx: 0.48, ny: 0.78, scale: 0.35 },
    { nx: 0.85, ny: 0.62, scale: 0.32 },
    { nx: 0.63, ny: 0.84, scale: 0.38 }
  ];
  var SOLAR_SLOTS = [
    { nx: 0.48, ny: 0.19, scale: 0.29 },
    { nx: 0.55, ny: 0.21, scale: 0.3 },
    { nx: 0.61, ny: 0.24, scale: 0.29 },
    { nx: 0.52, ny: 0.27, scale: 0.3 }
  ];
  var LUXURY_SLOTS = [
    { nx: 0.74, ny: 0.34, scale: 0.36 },
    { nx: 0.82, ny: 0.39, scale: 0.35 }
  ];
  var SHIPYARD_SLOT = { nx: 0.54, ny: 0.59, scale: 0.44 };
  var DioramaScene = class extends import_phaser.default.Scene {
    islandBg;
    oceanGraphics;
    waveSparkles = [];
    farmSprites = [];
    boatSprites = [];
    solarSprites = [];
    luxurySprites = [];
    shipyardSprite;
    workers = [];
    goldenAura;
    clouds = [];
    latestState = null;
    elapsed = 0;
    islandRect = { x: 0, y: 0, w: 800, h: 400, scale: 0.5 };
    onReadyCallback;
    constructor() {
      super({ key: "DioramaScene" });
    }
    setReadyCallback(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("island_bg", "assets/backgrounds/island_diorama.png");
      this.load.image("crop_plot", "assets/sprites/crop_plot.png");
      this.load.image("fishing_boat", "assets/sprites/fishing_boat.png");
      this.load.image("solar_array", "assets/sprites/solar_array.png");
      this.load.image("shipyard_dock", "assets/sprites/shipyard_dock.png");
      this.load.image("luxury_villa", "assets/sprites/luxury_villa.png");
      this.load.image("islander", "assets/sprites/islander.png");
    }
    create() {
      this.elapsed = 0;
      this.farmSprites = [];
      this.boatSprites = [];
      this.solarSprites = [];
      this.luxurySprites = [];
      this.workers = [];
      this.clouds = [];
      this.oceanGraphics = this.add.graphics().setDepth(0);
      this.goldenAura = this.add.circle(0, 0, 220, 16766287, 0).setDepth(1).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.islandBg = this.add.image(0, 0, "island_bg").setDepth(2);
      this.waveSparkles = [];
      for (let i = 0; i < 28; i++) {
        this.waveSparkles.push({
          x: Math.random(),
          y: Math.random(),
          phase: Math.random() * Math.PI * 2,
          len: 12 + Math.random() * 20
        });
      }
      for (let i = 0; i < FARM_SLOTS.length; i++) {
        const sp = this.add.image(0, 0, "crop_plot").setDepth(4 + i * 0.05);
        this.farmSprites.push(sp);
      }
      for (let i = 0; i < SOLAR_SLOTS.length; i++) {
        const sp = this.add.image(0, 0, "solar_array").setDepth(5 + i * 0.05);
        this.solarSprites.push(sp);
      }
      for (let i = 0; i < LUXURY_SLOTS.length; i++) {
        const sp = this.add.image(0, 0, "luxury_villa").setDepth(6 + i * 0.05).setVisible(false);
        this.luxurySprites.push(sp);
      }
      this.shipyardSprite = this.add.image(0, 0, "shipyard_dock").setDepth(7);
      for (let i = 0; i < BOAT_SLOTS.length; i++) {
        const sp = this.add.image(0, 0, "fishing_boat").setDepth(8 + i * 0.05);
        this.boatSprites.push(sp);
      }
      for (let i = 0; i < 7; i++) {
        const sp = this.add.image(0, 0, "islander").setOrigin(0.5, 0.88).setDepth(10 + i * 0.05);
        const idleTag = this.add.text(0, 0, "Zzz", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#fff3c4",
          stroke: "#0b4f6c",
          strokeThickness: 3
        }).setOrigin(0.5, 1).setDepth(15).setVisible(false);
        this.workers.push({
          sprite: sp,
          idleTag,
          role: i < 4 ? "farm" : "boat",
          homeX: 0,
          homeY: 0,
          phase: i * 1.15
        });
      }
      for (let i = 0; i < 3; i++) {
        const c = this.add.ellipse(
          100 + i * 260,
          70 + i * 48,
          130 + i * 24,
          36,
          16777215,
          0.22
        ).setDepth(14);
        this.clouds.push(c);
      }
      this.layoutDiorama(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      if (this.latestState) {
        this.syncEconomy(this.latestState);
      }
      this.onReadyCallback?.();
    }
    handleResize(gameSize) {
      this.layoutDiorama(gameSize.width, gameSize.height);
    }
    islandPoint(nx, ny) {
      return {
        x: this.islandRect.x + (nx - 0.5) * this.islandRect.w,
        y: this.islandRect.y + (ny - 0.5) * this.islandRect.h
      };
    }
    layoutDiorama(vw, vh) {
      const isPortrait = vw <= 720 && vh > vw;
      const isTitle = !this.latestState || this.latestState.screen === "title";
      const panelEl = document.getElementById("ppf-panel");
      const panelW = !isTitle && !isPortrait && panelEl ? Math.max(330, panelEl.getBoundingClientRect().width + 20) : Math.min(472, Math.max(350, vw * 0.4));
      const availW = isTitle ? vw * 0.96 : isPortrait ? vw * 0.98 : Math.max(260, vw - panelW);
      const availH = isTitle ? vh * 0.92 : isPortrait ? vh * 0.44 : vh * 0.88;
      const imgW = 2048;
      const imgH = 1024;
      const scaleMult = isTitle ? 1.04 : isPortrait ? 1.02 : 0.94;
      const scale = Math.min(availW / imgW, availH / imgH) * scaleMult;
      const cx = isTitle ? vw * 0.5 : isPortrait ? vw * 0.5 : availW * 0.5;
      const cy = isTitle ? vh * 0.52 : isPortrait ? vh * 0.24 : vh * 0.53;
      this.islandRect = {
        x: cx,
        y: cy,
        w: imgW * scale,
        h: imgH * scale,
        scale
      };
      this.islandBg.setPosition(cx, cy).setScale(scale);
      this.goldenAura.setPosition(cx, cy).setRadius(this.islandRect.w * 0.46);
      const spriteScaleUnit = scale * 1.15;
      FARM_SLOTS.forEach((slot, i) => {
        const p = this.islandPoint(slot.nx, slot.ny);
        this.farmSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
      });
      SOLAR_SLOTS.forEach((slot, i) => {
        const p = this.islandPoint(slot.nx, slot.ny);
        this.solarSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
      });
      LUXURY_SLOTS.forEach((slot, i) => {
        const p = this.islandPoint(slot.nx, slot.ny);
        this.luxurySprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
      });
      const dockP = this.islandPoint(SHIPYARD_SLOT.nx, SHIPYARD_SLOT.ny);
      this.shipyardSprite.setPosition(dockP.x, dockP.y).setScale(SHIPYARD_SLOT.scale * spriteScaleUnit);
      BOAT_SLOTS.forEach((slot, i) => {
        const p = this.islandPoint(slot.nx, slot.ny);
        this.boatSprites[i].setPosition(p.x, p.y).setScale(slot.scale * spriteScaleUnit);
      });
      this.workers.forEach((w) => {
        w.sprite.setScale(0.24 * spriteScaleUnit);
      });
      if (this.latestState) {
        this.assignWorkerHomes(this.latestState);
      }
    }
    syncEconomy(state) {
      const screenChanged = !this.latestState || this.latestState.screen !== state.screen;
      this.latestState = state;
      if (!this.islandBg) return;
      if (screenChanged) {
        this.layoutDiorama(this.scale.width, this.scale.height);
      }
      const foodRatio = Math.min(1, state.food / Math.max(1, state.maxFood));
      const activeFarms = state.food < 1 ? 0 : Math.max(1, Math.round(foodRatio * FARM_SLOTS.length));
      this.farmSprites.forEach((sp, i) => {
        const visible = i < activeFarms;
        sp.setVisible(visible);
        if (visible) {
          sp.setAlpha(state.utilization < 0.97 ? 0.85 : 1);
        }
      });
      const boatRatio = Math.min(1, state.boats / Math.max(1, state.maxBoats));
      const activeBoats = state.boats < 0.3 ? 0 : Math.max(1, Math.round(boatRatio * BOAT_SLOTS.length));
      this.boatSprites.forEach((sp, i) => {
        sp.setVisible(i < activeBoats);
      });
      const ownedTechs = state.techs.filter((t) => t.owned).length;
      const activeSolars = Math.min(SOLAR_SLOTS.length, 2 + Math.ceil(ownedTechs * 0.6));
      this.solarSprites.forEach((sp, i) => {
        sp.setVisible(i < activeSolars);
        sp.setAlpha(state.shockMult < 1 ? 0.65 : 1);
      });
      this.luxurySprites.forEach((sp) => {
        sp.setVisible(state.luxuryUnlocked);
      });
      this.goldenAura.setFillStyle(
        16766287,
        state.goldenFrontier ? 0.14 : 0
      );
      this.assignWorkerHomes(state);
    }
    assignWorkerHomes(state) {
      const total = this.workers.length;
      const activeCount = Math.max(1, Math.round(total * state.utilization));
      const boatWorkers = Math.round(activeCount * state.allocation);
      const farmWorkers = activeCount - boatWorkers;
      let idleIdx = 0;
      this.workers.forEach((w, idx) => {
        if (idx < farmWorkers) {
          w.role = "farm";
          const slot = FARM_SLOTS[idx % FARM_SLOTS.length];
          const p = this.islandPoint(slot.nx + 0.02, slot.ny + 0.03);
          w.homeX = p.x;
          w.homeY = p.y;
          w.idleTag.setVisible(false);
        } else if (idx < farmWorkers + boatWorkers) {
          w.role = "boat";
          const boatIdx = idx - farmWorkers;
          const p = this.islandPoint(
            SHIPYARD_SLOT.nx - 0.05 + boatIdx % 4 * 0.038,
            SHIPYARD_SLOT.ny + 0.01 + Math.floor(boatIdx / 4) * 0.03
          );
          w.homeX = p.x;
          w.homeY = p.y;
          w.idleTag.setVisible(false);
        } else {
          w.role = "idle";
          const p = this.islandPoint(
            0.34 + idleIdx * 0.055,
            0.56 + idleIdx % 2 * 0.03
          );
          idleIdx++;
          w.homeX = p.x;
          w.homeY = p.y;
          w.idleTag.setVisible(true);
        }
      });
    }
    triggerExpansionVfx(label) {
      if (!this.islandBg) return;
      const { x, y, w } = this.islandRect;
      const ring = this.add.circle(x, y, w * 0.18, 16766287, 0).setStrokeStyle(5, 16769126, 0.95).setDepth(20);
      this.tweens.add({
        targets: ring,
        scale: 2.6,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
      const banner = this.add.text(x, y - this.islandRect.h * 0.2, `\u2728 ${label}`, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "26px",
        color: "#fff9d6",
        stroke: "#0b4f6c",
        strokeThickness: 6
      }).setOrigin(0.5).setDepth(22);
      this.tweens.add({
        targets: banner,
        y: banner.y - 42,
        alpha: 0,
        duration: 1450,
        ease: "Quad.easeOut",
        onComplete: () => banner.destroy()
      });
    }
    spawnCyclePopup(rpEarned, isEfficient) {
      if (!this.islandBg || !this.latestState || this.latestState.screen !== "playing") {
        return;
      }
      const p = this.islandPoint(0.5, 0.36);
      const text = isEfficient ? `+${rpEarned} RP \u2605` : `+${rpEarned} RP`;
      const color = isEfficient ? "#ffe382" : "#d7eff7";
      const popup = this.add.text(p.x, p.y, text, {
        fontFamily: "SpaceMono, monospace",
        fontSize: "18px",
        color,
        stroke: "#0b4f6c",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(21);
      this.tweens.add({
        targets: popup,
        y: popup.y - 36,
        alpha: 0,
        duration: 1050,
        ease: "Quad.easeOut",
        onComplete: () => popup.destroy()
      });
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.elapsed += dt;
      const vw = this.scale.width;
      const vh = this.scale.height;
      this.oceanGraphics.clear();
      this.oceanGraphics.fillGradientStyle(1479347, 1479347, 880526, 880526, 1);
      this.oceanGraphics.fillRect(0, 0, vw, vh);
      this.oceanGraphics.lineStyle(2, 13628927, 0.32);
      for (const s of this.waveSparkles) {
        const sx = (s.x * vw + this.elapsed * 10) % (vw + 40) - 20;
        const sy = s.y * vh;
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.2 + s.phase);
        this.oceanGraphics.lineStyle(2, 14875647, 0.14 + pulse * 0.28);
        this.oceanGraphics.beginPath();
        this.oceanGraphics.moveTo(sx, sy);
        this.oceanGraphics.lineTo(sx + s.len, sy);
        this.oceanGraphics.strokePath();
      }
      BOAT_SLOTS.forEach((slot, i) => {
        const sp = this.boatSprites[i];
        if (!sp.visible) return;
        const base = this.islandPoint(slot.nx, slot.ny);
        const bobY = Math.sin(this.elapsed * 2.4 + i * 1.1) * 3.5;
        const driftX = Math.cos(this.elapsed * 1.1 + i * 0.8) * 4;
        sp.setPosition(base.x + driftX, base.y + bobY);
        sp.setAngle(Math.sin(this.elapsed * 2.1 + i) * 2.5);
      });
      for (const w of this.workers) {
        if (w.role === "idle") {
          w.sprite.setPosition(w.homeX, w.homeY);
          w.sprite.setAngle(0);
          w.idleTag.setPosition(
            w.homeX + 4,
            w.homeY - 26 + Math.sin(this.elapsed * 3 + w.phase) * 3
          );
        } else {
          const walkX = Math.sin(this.elapsed * 1.9 + w.phase) * 9;
          const hopY = Math.abs(Math.sin(this.elapsed * 5.2 + w.phase)) * -3.5;
          w.sprite.setPosition(w.homeX + walkX, w.homeY + hopY);
          w.sprite.setFlipX(Math.cos(this.elapsed * 1.9 + w.phase) < 0);
        }
      }
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.x += (12 + i * 5) * dt;
        if (c.x > vw + 120) c.x = -120;
      }
      if (this.latestState?.goldenFrontier) {
        const a = 0.11 + 0.05 * Math.sin(this.elapsed * 2.4);
        this.goldenAura.setFillStyle(16766287, a);
      }
    }
  };

  // src/ui.ts
  var GameUI = class {
    callbacks;
    titleOverlay;
    hudLayer;
    btnStart;
    btnMute;
    btnSnap;
    slider;
    hudTier;
    hudScore;
    hudRp;
    hudCycleLabel;
    hudCycleFill;
    demandTitle;
    demandStatus;
    demandDesc;
    statusBadge;
    diagStrip;
    diagText;
    valFood;
    valBoats;
    valMoc;
    valUtil;
    techGrid;
    techButtons = /* @__PURE__ */ new Map();
    eventModal;
    eventTag;
    eventTitle;
    eventDesc;
    eventChoices;
    renderedEventId = null;
    victoryModal;
    victoryDesc;
    btnContinue;
    btnRestart;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = this.el("title-overlay");
      this.hudLayer = this.el("hud-layer");
      this.btnStart = this.el("btn-start");
      this.btnMute = this.el("btn-mute");
      this.btnSnap = this.el("btn-snap");
      this.slider = this.el("alloc-slider");
      this.hudTier = this.el("hud-tier");
      this.hudScore = this.el("hud-score");
      this.hudRp = this.el("hud-rp");
      this.hudCycleLabel = this.el("hud-cycle-label");
      this.hudCycleFill = this.el("hud-cycle-fill");
      this.demandTitle = this.el("demand-title");
      this.demandStatus = this.el("demand-status");
      this.demandDesc = this.el("demand-desc");
      this.statusBadge = this.el("status-badge");
      this.diagStrip = this.el("diag-strip");
      this.diagText = this.el("diag-text");
      this.valFood = this.el("val-food");
      this.valBoats = this.el("val-boats");
      this.valMoc = this.el("val-moc");
      this.valUtil = this.el("val-util");
      this.techGrid = this.el("tech-grid");
      this.eventModal = this.el("event-modal");
      this.eventTag = this.el("event-tag");
      this.eventTitle = this.el("event-title");
      this.eventDesc = this.el("event-desc");
      this.eventChoices = this.el("event-choices");
      this.victoryModal = this.el("victory-modal");
      this.victoryDesc = this.el("victory-desc");
      this.btnContinue = this.el("btn-continue");
      this.btnRestart = this.el("btn-restart");
      this.bindEvents();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing DOM element #${id}`);
      return node;
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnSnap.addEventListener("click", () => this.callbacks.onSnapToCurve());
      this.slider.addEventListener("input", () => {
        const u = parseFloat(this.slider.value) / 100;
        this.callbacks.onSliderInput(u);
      });
      this.btnContinue.addEventListener("click", () => {
        this.victoryModal.classList.add("hidden");
      });
      this.btnRestart.addEventListener("click", () => {
        this.victoryModal.classList.add("hidden");
        this.callbacks.onRestart();
      });
    }
    setMutedIcon(muted) {
      this.btnMute.innerHTML = muted ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffd866" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    }
    showVictory(state) {
      this.victoryDesc.textContent = `You unlocked every Tech Shift, expanded your island PPF to ${Math.round(state.maxFood)}t Food & ${Math.round(state.maxBoats)} Boats, and reached ${state.score} Prosperity Score!`;
      this.victoryModal.classList.remove("hidden");
    }
    ensureTechButtons(techs) {
      if (this.techButtons.size > 0) return;
      this.techGrid.innerHTML = "";
      for (const t of techs) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tech-btn";
        btn.innerHTML = `
        <div class="tech-top">
          <span class="tech-name">${t.name}</span>
          <span class="tech-cost">${t.cost} RP</span>
        </div>
        <div class="tech-effect">${t.effectText}</div>
      `;
        btn.addEventListener("click", () => this.callbacks.onBuyTech(t.id));
        this.techGrid.appendChild(btn);
        this.techButtons.set(t.id, btn);
      }
    }
    renderEventModal(ev) {
      if (!ev) {
        this.eventModal.classList.add("hidden");
        this.renderedEventId = null;
        return;
      }
      if (this.renderedEventId === ev.id) return;
      this.renderedEventId = ev.id;
      this.eventTag.textContent = ev.tag;
      this.eventTitle.textContent = ev.title;
      this.eventDesc.textContent = ev.description;
      this.eventChoices.innerHTML = "";
      for (const c of ev.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.innerHTML = `<strong>${c.label}</strong><span>${c.detail}</span>`;
        btn.addEventListener("click", () => this.callbacks.onEventChoice(c.effectId));
        this.eventChoices.appendChild(btn);
      }
      this.eventModal.classList.remove("hidden");
    }
    render(state) {
      const isTitle = state.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudLayer.classList.toggle("hidden", isTitle);
      this.hudTier.textContent = state.tierName;
      this.hudScore.textContent = state.score.toLocaleString();
      this.hudRp.textContent = `${state.researchPoints} RP`;
      this.hudCycleLabel.textContent = `Cycle ${state.cycle}`;
      this.hudCycleFill.style.width = `${Math.round(state.cycleProgress * 100)}%`;
      this.demandTitle.textContent = state.demand.title;
      this.demandDesc.textContent = state.demand.description;
      this.demandStatus.textContent = state.demandMet ? "MET +30%" : "TARGET";
      this.demandStatus.classList.toggle("met", state.demandMet);
      const cls = state.classification;
      this.statusBadge.className = `status-badge ${cls}`;
      this.statusBadge.textContent = cls === "efficient" ? "EFFICIENT" : cls === "inefficient" ? "INEFFICIENT" : "UNATTAINABLE";
      this.diagStrip.className = `diag-strip ${cls}`;
      this.diagText.textContent = state.diagnosticMessage;
      this.btnSnap.classList.toggle("visible", cls === "inefficient");
      this.valFood.textContent = `${state.food.toFixed(1)} t`;
      this.valBoats.textContent = state.boats.toFixed(1);
      const mocVal = state.marginalCostFoodPerBoat;
      this.valMoc.textContent = mocVal > 25 ? "1 Boat > 25 t" : `1 Boat = ${mocVal.toFixed(1)} t`;
      const utilPct = Math.round(state.utilization * 100);
      this.valUtil.textContent = utilPct >= 98 ? "100% Labor Active" : `${utilPct}% Active (Idle!)`;
      const targetSliderVal = Math.round(state.allocation * 1e3) / 10;
      if (Math.abs(parseFloat(this.slider.value) - targetSliderVal) > 0.6) {
        this.slider.value = String(targetSliderVal);
      }
      this.ensureTechButtons(state.techs);
      for (const t of state.techs) {
        const btn = this.techButtons.get(t.id);
        if (!btn) continue;
        const costEl = btn.querySelector(".tech-cost");
        const affordable = !t.owned && state.researchPoints >= t.cost;
        btn.classList.toggle("owned", t.owned);
        btn.classList.toggle("affordable", affordable);
        btn.disabled = t.owned || !affordable;
        if (costEl) {
          costEl.textContent = t.owned ? "OWNED \u2713" : `${t.cost} RP`;
        }
      }
      this.renderEventModal(state.activeEvent);
    }
  };

  // src/main.ts
  var TradeOffIslandApp = class {
    economy;
    audio;
    chart;
    ui;
    diorama;
    phaserGame;
    paused = false;
    lastTickTime = 0;
    lastClassification = "efficient";
    keysPressed = /* @__PURE__ */ new Set();
    constructor() {
      this.economy = new EconomyEngine();
      this.audio = new GameAudio();
      this.diorama = new DioramaScene();
      const ppfCanvas = document.getElementById("ppf-canvas");
      this.chart = new PPFChart(ppfCanvas, {
        onInspectPoint: (boats, food, isDrag) => {
          if (this.economy.state.screen !== "playing") return;
          this.audio.unlockAndStartBgm();
          const cls = this.economy.inspectPoint(boats, food);
          if (!isDrag || cls !== this.lastClassification) {
            if (cls === "efficient") this.audio.playEfficient();
            else if (cls === "inefficient") this.audio.playInefficient();
            else this.audio.playUnattainable();
          } else {
            this.audio.playTick(0.85 + this.economy.state.allocation * 0.5);
          }
          this.lastClassification = cls;
          this.syncAll();
        }
      });
      this.ui = new GameUI({
        onStart: () => this.startGame(),
        onRestart: () => this.restartGame(),
        onSliderInput: (u) => {
          if (this.economy.state.screen !== "playing") return;
          this.audio.unlockAndStartBgm();
          this.economy.setAllocation(u, 1);
          this.audio.playTick(0.85 + u * 0.5);
          this.lastClassification = "efficient";
          this.syncAll();
        },
        onSnapToCurve: () => {
          this.audio.unlockAndStartBgm();
          this.economy.snapToFrontier();
          this.audio.playEfficient();
          this.lastClassification = "efficient";
          this.syncAll();
        },
        onBuyTech: (id) => this.buyTech(id),
        onEventChoice: (effectId) => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          const msg = this.economy.resolveEventChoice(effectId);
          this.diorama.triggerExpansionVfx(msg.slice(0, 32));
          this.syncAll();
        },
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMutedIcon(muted);
        }
      });
      this.ui.setMutedIcon(this.audio.isMuted());
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "phaser-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#1692b3",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.diorama]
      });
      this.diorama.setReadyCallback(() => {
        this.diorama.syncEconomy(this.economy.state);
      });
      this.bindInputs();
      this.registerWindowHandle();
      void this.audio.preload();
      window.addEventListener("resize", () => {
        this.chart.resize();
      });
      document.fonts?.ready?.then(() => {
        this.chart.resize();
        this.syncAll();
      });
      this.syncAll();
      this.lastTickTime = performance.now();
      requestAnimationFrame((now) => this.frameLoop(now));
    }
    bindInputs() {
      window.addEventListener("keydown", (e) => {
        if (this.economy.state.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (e.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.ui.setMutedIcon(muted);
          return;
        }
        if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "KeyA" || e.code === "KeyD") {
          this.keysPressed.add(e.code);
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keysPressed.delete(e.code);
      });
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playEfficient();
      if (this.economy.state.screen === "title") {
        this.economy.state.screen = "playing";
      }
      this.chart.resize();
      this.syncAll();
    }
    restartGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.economy.reset();
      this.chart.resize();
      this.syncAll();
    }
    buyTech(id) {
      this.audio.unlockAndStartBgm();
      const ok = this.economy.buyTech(id);
      if (!ok) return false;
      this.audio.playTechUpgrade();
      const tech = this.economy.state.techs.find((t) => t.id === id);
      this.diorama.triggerExpansionVfx(
        tech ? `${tech.name} \u2014 PPF Expanded!` : "PPF Expanded!"
      );
      this.syncAll();
      return true;
    }
    pollControls(dt) {
      if (this.economy.state.screen !== "playing" || this.economy.state.activeEvent) {
        return;
      }
      let deltaAlloc = 0;
      if (this.keysPressed.has("ArrowLeft") || this.keysPressed.has("KeyA")) {
        deltaAlloc -= 0.48 * dt;
      }
      if (this.keysPressed.has("ArrowRight") || this.keysPressed.has("KeyD")) {
        deltaAlloc += 0.48 * dt;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        if (Math.abs(ax) > 0.22) deltaAlloc += ax * 0.55 * dt;
        if (pad.buttons[14]?.pressed) deltaAlloc -= 0.48 * dt;
        if (pad.buttons[15]?.pressed) deltaAlloc += 0.48 * dt;
      }
      if (Math.abs(deltaAlloc) > 1e-4) {
        const nextU = Math.max(
          0,
          Math.min(1, this.economy.state.allocation + deltaAlloc)
        );
        this.economy.setAllocation(nextU, 1);
        this.audio.playTick(0.85 + nextU * 0.5);
        this.syncAll();
      }
    }
    stepSimulation(dt) {
      const out = this.economy.step(dt);
      if (out.cycleCompleted) {
        this.diorama.spawnCyclePopup(
          out.rpEarned,
          this.economy.state.utilization >= 0.975
        );
      }
      if (out.eventTriggered) {
        this.audio.playEventAlert();
      }
      if (out.victoryReached) {
        this.audio.playTechUpgrade();
        this.ui.showVictory(this.economy.state);
      }
      this.syncAll();
    }
    syncAll() {
      this.ui.render(this.economy.state);
      this.diorama.syncEconomy(this.economy.state);
    }
    frameLoop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTickTime) / 1e3));
      this.lastTickTime = now;
      if (!this.paused) {
        this.pollControls(dt);
        this.stepSimulation(dt);
      }
      this.chart.render(this.economy.state, dt);
      requestAnimationFrame((t) => this.frameLoop(t));
    }
    registerWindowHandle() {
      const handle = {
        state: this.economy.state,
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.chart.render(this.economy.state, 0.05);
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        start: () => this.startGame(),
        restart: () => this.restartGame(),
        setAllocation: (u, utilization = 1) => {
          this.economy.setAllocation(u, utilization);
          this.syncAll();
        },
        inspectPoint: (boats, food) => {
          const cls = this.economy.inspectPoint(boats, food);
          this.syncAll();
          return cls;
        },
        buyTech: (id) => this.buyTech(id),
        triggerEventNow: () => {
          this.economy.triggerNextEvent();
          this.audio.playEventAlert();
          this.syncAll();
        }
      };
      window.game = handle;
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new TradeOffIslandApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU9VcGVHTy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2Vjb25vbXkudHMiLCAiLi4vc3JjL3BwZkNoYXJ0LnRzIiwgIi4uL3NyYy9zY2VuZXMvRGlvcmFtYVNjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEVjb25vbXlFbmdpbmUgfSBmcm9tICcuL2Vjb25vbXknO1xuaW1wb3J0IHsgUFBGQ2hhcnQgfSBmcm9tICcuL3BwZkNoYXJ0JztcbmltcG9ydCB7IERpb3JhbWFTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rpb3JhbWFTY2VuZSc7XG5pbXBvcnQgeyBHYW1lSGFuZGxlLCBQb2ludENsYXNzaWZpY2F0aW9uLCBUZWNoVXBncmFkZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNsYXNzIFRyYWRlT2ZmSXNsYW5kQXBwIHtcbiAgcHJpdmF0ZSBlY29ub215OiBFY29ub215RW5naW5lO1xuICBwcml2YXRlIGF1ZGlvOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgY2hhcnQ6IFBQRkNoYXJ0O1xuICBwcml2YXRlIHVpOiBHYW1lVUk7XG4gIHByaXZhdGUgZGlvcmFtYTogRGlvcmFtYVNjZW5lO1xuICBwcml2YXRlIHBoYXNlckdhbWU6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RUaWNrVGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdENsYXNzaWZpY2F0aW9uOiBQb2ludENsYXNzaWZpY2F0aW9uID0gJ2VmZmljaWVudCc7XG4gIHByaXZhdGUga2V5c1ByZXNzZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmVjb25vbXkgPSBuZXcgRWNvbm9teUVuZ2luZSgpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gICAgdGhpcy5kaW9yYW1hID0gbmV3IERpb3JhbWFTY2VuZSgpO1xuXG4gICAgY29uc3QgcHBmQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BwZi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmNoYXJ0ID0gbmV3IFBQRkNoYXJ0KHBwZkNhbnZhcywge1xuICAgICAgb25JbnNwZWN0UG9pbnQ6IChib2F0cywgZm9vZCwgaXNEcmFnKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmVjb25vbXkuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBjbHMgPSB0aGlzLmVjb25vbXkuaW5zcGVjdFBvaW50KGJvYXRzLCBmb29kKTtcbiAgICAgICAgaWYgKCFpc0RyYWcgfHwgY2xzICE9PSB0aGlzLmxhc3RDbGFzc2lmaWNhdGlvbikge1xuICAgICAgICAgIGlmIChjbHMgPT09ICdlZmZpY2llbnQnKSB0aGlzLmF1ZGlvLnBsYXlFZmZpY2llbnQoKTtcbiAgICAgICAgICBlbHNlIGlmIChjbHMgPT09ICdpbmVmZmljaWVudCcpIHRoaXMuYXVkaW8ucGxheUluZWZmaWNpZW50KCk7XG4gICAgICAgICAgZWxzZSB0aGlzLmF1ZGlvLnBsYXlVbmF0dGFpbmFibGUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDAuODUgKyB0aGlzLmVjb25vbXkuc3RhdGUuYWxsb2NhdGlvbiAqIDAuNSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5sYXN0Q2xhc3NpZmljYXRpb24gPSBjbHM7XG4gICAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMudWkgPSBuZXcgR2FtZVVJKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMucmVzdGFydEdhbWUoKSxcbiAgICAgIG9uU2xpZGVySW5wdXQ6ICh1KSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmVjb25vbXkuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmVjb25vbXkuc2V0QWxsb2NhdGlvbih1LCAxLjApO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDAuODUgKyB1ICogMC41KTtcbiAgICAgICAgdGhpcy5sYXN0Q2xhc3NpZmljYXRpb24gPSAnZWZmaWNpZW50JztcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgICAgb25TbmFwVG9DdXJ2ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuZWNvbm9teS5zbmFwVG9Gcm9udGllcigpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlFZmZpY2llbnQoKTtcbiAgICAgICAgdGhpcy5sYXN0Q2xhc3NpZmljYXRpb24gPSAnZWZmaWNpZW50JztcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgICAgb25CdXlUZWNoOiAoaWQpID0+IHRoaXMuYnV5VGVjaChpZCksXG4gICAgICBvbkV2ZW50Q2hvaWNlOiAoZWZmZWN0SWQpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCBtc2cgPSB0aGlzLmVjb25vbXkucmVzb2x2ZUV2ZW50Q2hvaWNlKGVmZmVjdElkKTtcbiAgICAgICAgdGhpcy5kaW9yYW1hLnRyaWdnZXJFeHBhbnNpb25WZngobXNnLnNsaWNlKDAsIDMyKSk7XG4gICAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkSWNvbihtdXRlZCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy51aS5zZXRNdXRlZEljb24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gQm9vdCBQaGFzZXIgNCBmb3IgdGhlIGxpdmUgY29hc3RhbCBpc2xhbmQgZGlvcmFtYVxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTY5MmIzJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5kaW9yYW1hXSxcbiAgICB9KTtcblxuICAgIHRoaXMuZGlvcmFtYS5zZXRSZWFkeUNhbGxiYWNrKCgpID0+IHtcbiAgICAgIHRoaXMuZGlvcmFtYS5zeW5jRWNvbm9teSh0aGlzLmVjb25vbXkuc3RhdGUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5jaGFydC5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIC8vIFdhaXQgZm9yIGZvbnRzIGJlZm9yZSBmaXJzdCBjaGFydCBwYWludCwgdGhlbiBydW4gckFGIGxvb3BcbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LnRoZW4oKCkgPT4ge1xuICAgICAgdGhpcy5jaGFydC5yZXNpemUoKTtcbiAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgdGhpcy5sYXN0VGlja1RpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5vdykgPT4gdGhpcy5mcmFtZUxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuZWNvbm9teS5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkSWNvbihtdXRlZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKFxuICAgICAgICBlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8XG4gICAgICAgIGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8XG4gICAgICAgIGUuY29kZSA9PT0gJ0tleUEnIHx8XG4gICAgICAgIGUuY29kZSA9PT0gJ0tleUQnXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5rZXlzUHJlc3NlZC5hZGQoZS5jb2RlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXNQcmVzc2VkLmRlbGV0ZShlLmNvZGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5RWZmaWNpZW50KCk7XG4gICAgaWYgKHRoaXMuZWNvbm9teS5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZWNvbm9teS5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuICAgIHRoaXMuY2hhcnQucmVzaXplKCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5lY29ub215LnJlc2V0KCk7XG4gICAgdGhpcy5jaGFydC5yZXNpemUoKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBidXlUZWNoKGlkOiBUZWNoVXBncmFkZVsnaWQnXSk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBvayA9IHRoaXMuZWNvbm9teS5idXlUZWNoKGlkKTtcbiAgICBpZiAoIW9rKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5hdWRpby5wbGF5VGVjaFVwZ3JhZGUoKTtcbiAgICBjb25zdCB0ZWNoID0gdGhpcy5lY29ub215LnN0YXRlLnRlY2hzLmZpbmQoKHQpID0+IHQuaWQgPT09IGlkKTtcbiAgICB0aGlzLmRpb3JhbWEudHJpZ2dlckV4cGFuc2lvblZmeChcbiAgICAgIHRlY2ggPyBgJHt0ZWNoLm5hbWV9IFx1MjAxNCBQUEYgRXhwYW5kZWQhYCA6ICdQUEYgRXhwYW5kZWQhJ1xuICAgICk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHBvbGxDb250cm9scyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZWNvbm9teS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmVjb25vbXkuc3RhdGUuYWN0aXZlRXZlbnQpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBsZXQgZGVsdGFBbGxvYyA9IDA7XG4gICAgaWYgKHRoaXMua2V5c1ByZXNzZWQuaGFzKCdBcnJvd0xlZnQnKSB8fCB0aGlzLmtleXNQcmVzc2VkLmhhcygnS2V5QScpKSB7XG4gICAgICBkZWx0YUFsbG9jIC09IDAuNDggKiBkdDtcbiAgICB9XG4gICAgaWYgKHRoaXMua2V5c1ByZXNzZWQuaGFzKCdBcnJvd1JpZ2h0JykgfHwgdGhpcy5rZXlzUHJlc3NlZC5oYXMoJ0tleUQnKSkge1xuICAgICAgZGVsdGFBbGxvYyArPSAwLjQ4ICogZHQ7XG4gICAgfVxuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0IChsZWZ0IHN0aWNrIFggb3IgRC1wYWQpXG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYXggPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgICAgaWYgKE1hdGguYWJzKGF4KSA+IDAuMjIpIGRlbHRhQWxsb2MgKz0gYXggKiAwLjU1ICogZHQ7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSBkZWx0YUFsbG9jIC09IDAuNDggKiBkdDtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQpIGRlbHRhQWxsb2MgKz0gMC40OCAqIGR0O1xuICAgIH1cblxuICAgIGlmIChNYXRoLmFicyhkZWx0YUFsbG9jKSA+IDAuMDAwMSkge1xuICAgICAgY29uc3QgbmV4dFUgPSBNYXRoLm1heChcbiAgICAgICAgMCxcbiAgICAgICAgTWF0aC5taW4oMSwgdGhpcy5lY29ub215LnN0YXRlLmFsbG9jYXRpb24gKyBkZWx0YUFsbG9jKVxuICAgICAgKTtcbiAgICAgIHRoaXMuZWNvbm9teS5zZXRBbGxvY2F0aW9uKG5leHRVLCAxLjApO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygwLjg1ICsgbmV4dFUgKiAwLjUpO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmVjb25vbXkuc3RlcChkdCk7XG4gICAgaWYgKG91dC5jeWNsZUNvbXBsZXRlZCkge1xuICAgICAgdGhpcy5kaW9yYW1hLnNwYXduQ3ljbGVQb3B1cChcbiAgICAgICAgb3V0LnJwRWFybmVkLFxuICAgICAgICB0aGlzLmVjb25vbXkuc3RhdGUudXRpbGl6YXRpb24gPj0gMC45NzVcbiAgICAgICk7XG4gICAgfVxuICAgIGlmIChvdXQuZXZlbnRUcmlnZ2VyZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUV2ZW50QWxlcnQoKTtcbiAgICB9XG4gICAgaWYgKG91dC52aWN0b3J5UmVhY2hlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGVjaFVwZ3JhZGUoKTtcbiAgICAgIHRoaXMudWkuc2hvd1ZpY3RvcnkodGhpcy5lY29ub215LnN0YXRlKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGwoKTogdm9pZCB7XG4gICAgdGhpcy51aS5yZW5kZXIodGhpcy5lY29ub215LnN0YXRlKTtcbiAgICB0aGlzLmRpb3JhbWEuc3luY0Vjb25vbXkodGhpcy5lY29ub215LnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgZnJhbWVMb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vdyAtIHRoaXMubGFzdFRpY2tUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUaWNrVGltZSA9IG5vdztcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMucG9sbENvbnRyb2xzKGR0KTtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cblxuICAgIHRoaXMuY2hhcnQucmVuZGVyKHRoaXMuZWNvbm9teS5zdGF0ZSwgZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5mcmFtZUxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5lY29ub215LnN0YXRlLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNoYXJ0LnJlbmRlcih0aGlzLmVjb25vbXkuc3RhdGUsIDAuMDUpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIHJlc3RhcnQ6ICgpID0+IHRoaXMucmVzdGFydEdhbWUoKSxcbiAgICAgIHNldEFsbG9jYXRpb246ICh1OiBudW1iZXIsIHV0aWxpemF0aW9uID0gMS4wKSA9PiB7XG4gICAgICAgIHRoaXMuZWNvbm9teS5zZXRBbGxvY2F0aW9uKHUsIHV0aWxpemF0aW9uKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgICAgaW5zcGVjdFBvaW50OiAoYm9hdHM6IG51bWJlciwgZm9vZDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGNscyA9IHRoaXMuZWNvbm9teS5pbnNwZWN0UG9pbnQoYm9hdHMsIGZvb2QpO1xuICAgICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICAgICAgcmV0dXJuIGNscztcbiAgICAgIH0sXG4gICAgICBidXlUZWNoOiAoaWQ6IFRlY2hVcGdyYWRlWydpZCddKSA9PiB0aGlzLmJ1eVRlY2goaWQpLFxuICAgICAgdHJpZ2dlckV2ZW50Tm93OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuZWNvbm9teS50cmlnZ2VyTmV4dEV2ZW50KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUV2ZW50QWxlcnQoKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBUcmFkZU9mZklzbGFuZEFwcCgpO1xufSk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9pc2xhbmRfYmdtLm1wMycsXG4gIHNsaWRlcl90aWNrOiAnYXNzZXRzL2F1ZGlvL3NsaWRlcl90aWNrLndhdicsXG4gIGVmZmljaWVudF9jaGltZTogJ2Fzc2V0cy9hdWRpby9lZmZpY2llbnRfY2hpbWUud2F2JyxcbiAgaW5lZmZpY2llbnRfdGh1ZDogJ2Fzc2V0cy9hdWRpby9pbmVmZmljaWVudF90aHVkLndhdicsXG4gIHVuYXR0YWluYWJsZV9idXp6OiAnYXNzZXRzL2F1ZGlvL3VuYXR0YWluYWJsZV9idXp6LndhdicsXG4gIHRlY2hfZmFuZmFyZTogJ2Fzc2V0cy9hdWRpby90ZWNoX2ZhbmZhcmUud2F2JyxcbiAgZXZlbnRfYWxlcnQ6ICdhc3NldHMvYXVkaW8vZXZlbnRfYWxlcnQud2F2JyxcbiAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0cmFkZW9mZl9pc2xhbmRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBhdWRpbyBkZXZpY2VcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGljayhwaXRjaFJhdGlvID0gMS4wKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NsaWRlcl90aWNrJywge1xuICAgICAgdm9sdW1lOiAwLjQyLFxuICAgICAgcmF0ZTogTWF0aC5tYXgoMC43NSwgTWF0aC5taW4oMS40NSwgcGl0Y2hSYXRpbykpLFxuICAgICAgbWluR2FwTXM6IDY1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFZmZpY2llbnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2VmZmljaWVudF9jaGltZScsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlJbmVmZmljaWVudCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnaW5lZmZpY2llbnRfdGh1ZCcsIHsgdm9sdW1lOiAwLjYsIG1pbkdhcE1zOiAyMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVuYXR0YWluYWJsZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndW5hdHRhaW5hYmxlX2J1enonLCB7IHZvbHVtZTogMC42LCBtaW5HYXBNczogMjIwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlUZWNoVXBncmFkZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndGVjaF9mYW5mYXJlJywgeyB2b2x1bWU6IDAuODUsIG1pbkdhcE1zOiAzMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUV2ZW50QWxlcnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2V2ZW50X2FsZXJ0JywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiAzMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1aV9jbGljaycsIHsgdm9sdW1lOiAwLjUsIG1pbkdhcE1zOiA2MCB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIERlbWFuZEdvYWwsXG4gIEVjb25vbXlTbmFwc2hvdCxcbiAgSXNsYW5kRXZlbnQsXG4gIFBvaW50Q2xhc3NpZmljYXRpb24sXG4gIFRlY2hVcGdyYWRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJBU0VfTUFYX0ZPT0QgPSAxMDA7XG5leHBvcnQgY29uc3QgQkFTRV9NQVhfQk9BVFMgPSAyMDtcbmV4cG9ydCBjb25zdCBQUEZfQ09OQ0FWSVRZID0gMS43NTsgLy8gQm93ZWQtb3V0IGN1cnZlIC0+IGluY3JlYXNpbmcgb3Bwb3J0dW5pdHkgY29zdFxuZXhwb3J0IGNvbnN0IENZQ0xFX0RVUkFUSU9OX1NFQyA9IDMuMDtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxUZWNocygpOiBUZWNoVXBncmFkZVtdIHtcbiAgcmV0dXJuIFtcbiAgICB7XG4gICAgICBpZDogJ2h5ZHJvcG9uaWNzJyxcbiAgICAgIG5hbWU6ICdIeWRyb3BvbmljIFRlcnJhY2VzJyxcbiAgICAgIGNvc3Q6IDQwLFxuICAgICAgZWZmZWN0VGV4dDogJys0NSUgRm9vZCBDYXAgKFZlcnRpY2FsIFBQRiBTaGlmdCknLFxuICAgICAgZm9vZE11bHQ6IDEuNDUsXG4gICAgICBib2F0TXVsdDogMS4wLFxuICAgICAgb3duZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdjb21wb3NpdGVfaHVsbHMnLFxuICAgICAgbmFtZTogJ0NvbXBvc2l0ZSBIdWxscycsXG4gICAgICBjb3N0OiA1MCxcbiAgICAgIGVmZmVjdFRleHQ6ICcrNDUlIEJvYXQgQ2FwIChIb3Jpem9udGFsIFBQRiBTaGlmdCknLFxuICAgICAgZm9vZE11bHQ6IDEuMCxcbiAgICAgIGJvYXRNdWx0OiAxLjQ1LFxuICAgICAgb3duZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdzb2xhcl9taWNyb2dyaWQnLFxuICAgICAgbmFtZTogJ1NvbGFyIE1pY3JvZ3JpZCcsXG4gICAgICBjb3N0OiA3MCxcbiAgICAgIGVmZmVjdFRleHQ6ICcrMzUlIEVudGlyZSBQUEYgKyBHb2xkZW4gRnJvbnRpZXInLFxuICAgICAgZm9vZE11bHQ6IDEuMzUsXG4gICAgICBib2F0TXVsdDogMS4zNSxcbiAgICAgIG93bmVkOiBmYWxzZSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnbHV4dXJ5X3BhdmlsaW9ucycsXG4gICAgICBuYW1lOiAnQXJ0aXNhbiBQYXZpbGlvbnMnLFxuICAgICAgY29zdDogMTAwLFxuICAgICAgZWZmZWN0VGV4dDogJysyNSUgRW50aXJlIFBQRiArIEx1eHVyeSBHb29kcycsXG4gICAgICBmb29kTXVsdDogMS4yNSxcbiAgICAgIGJvYXRNdWx0OiAxLjI1LFxuICAgICAgdW5sb2Nrc0x1eHVyeTogdHJ1ZSxcbiAgICAgIG93bmVkOiBmYWxzZSxcbiAgICB9LFxuICBdO1xufVxuXG5leHBvcnQgY29uc3QgRVZFTlRfUE9PTDogSXNsYW5kRXZlbnRbXSA9IFtcbiAge1xuICAgIGlkOiAnZmlzaF9kZW1hbmRfc3Bpa2UnLFxuICAgIHRhZzogJ0dMT0JBTCBUUkFERSBFVkVOVCcsXG4gICAgdGl0bGU6ICdHbG9iYWwgRmlzaCBEZW1hbmQgU3Bpa2UhJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdOZWlnaGJvcmluZyBwb3J0cyBhcmUgcGF5aW5nIGEgaHVnZSBwcmVtaXVtIGZvciBmcmVzaGx5IGJ1aWx0IGZpc2hpbmcgZmxlZXRzLiBXaWxsIHlvdSBzbGlkZSBsYWJvciB0b3dhcmQgdGhlIHNoaXB5YXJkPycsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ0V4cG9ydCBGbGVldCBQdXNoJyxcbiAgICAgICAgZGV0YWlsOiAnKzY1JSBCb2F0IHZhbHVlIGZvciAxOHMgKGhpZ2hlciBmb29kIG9wcG9ydHVuaXR5IGNvc3QhKScsXG4gICAgICAgIGVmZmVjdElkOiAnZmlzaF9ib29tJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnS2VlcCBCYWxhbmNlZCBUcmFkZScsXG4gICAgICAgIGRldGFpbDogJ0dhaW4gKzIyIFJlc2VhcmNoIFBvaW50cyBpbW1lZGlhdGVseSB3aXRob3V0IHNoaWZ0aW5nLicsXG4gICAgICAgIGVmZmVjdElkOiAnc3RlYWR5X3JwJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGVjaF9icmVha3Rocm91Z2gnLFxuICAgIHRhZzogJ1NDSUVOQ0UgQlJFQUtUSFJPVUdIJyxcbiAgICB0aXRsZTogJ0tlbHAgRmVydGlsaXplciBEaXNjb3ZlcnkhJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdJc2xhbmQgYm90YW5pc3RzIGZvdW5kIGEgbnV0cmllbnQtcmljaCBzZWF3ZWVkIGJsZW5kIHRoYXQgYm9vc3RzIGNvYXN0YWwgY3JvcCB5aWVsZHMuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnRGVwbG95IG9uIFRlcnJhY2VzJyxcbiAgICAgICAgZGV0YWlsOiAnKzE4JSB0ZW1wb3JhcnkgcHJvZHVjdGl2aXR5IGJvb3N0IGZvciAxOHMgJiArMTggUlAuJyxcbiAgICAgICAgZWZmZWN0SWQ6ICdrZWxwX2Jvb3N0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnTGljZW5zZSBQYXRlbnQgQWJyb2FkJyxcbiAgICAgICAgZGV0YWlsOiAnR2FpbiArNDIgUmVzZWFyY2ggUG9pbnRzIGltbWVkaWF0ZWx5IHRvd2FyZCBUZWNoIFNoaWZ0cy4nLFxuICAgICAgICBlZmZlY3RJZDogJ3BhdGVudF9ycCcsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VtZXJnZW5jeV9zdGltdWx1cycsXG4gICAgdGFnOiAnUE9MSUNZIENIT0lDRScsXG4gICAgdGl0bGU6ICdDb2FzdGFsIFN0aW11bHVzIEdyYW50JyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdBIHJlZ2lvbmFsIHRyYWRlIGNvdW5jaWwgb2ZmZXJzIGVtZXJnZW5jeSBmdW5kaW5nLiBIb3cgc2hvdWxkIHRoZSBpc2xhbmQgaW52ZXN0IHRoaXMgc2NhcmNlIGNhcGl0YWw/JyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnU29sYXIgUiZEIExhYicsXG4gICAgICAgIGRldGFpbDogJ0luc3RhbnQgKzM1IFJlc2VhcmNoIFBvaW50cyB0byBhY2NlbGVyYXRlIFBQRiBleHBhbnNpb24uJyxcbiAgICAgICAgZWZmZWN0SWQ6ICdzdGltdWx1c19ycCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ01hcmtldCBGZXN0aXZhbCBTdWJzaWR5JyxcbiAgICAgICAgZGV0YWlsOiAnSW5zdGFudCArMjYwIFNjb3JlIGFuZCArMzAlIEZvb2QgdmFsdWUgZm9yIDE4cy4nLFxuICAgICAgICBlZmZlY3RJZDogJ3N0aW11bHVzX2Zvb2QnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0cm9waWNhbF9zcXVhbGwnLFxuICAgIHRhZzogJ1dFQVRIRVIgU0hPQ0snLFxuICAgIHRpdGxlOiAnUGFzc2luZyBUcm9waWNhbCBTcXVhbGwnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ1N0b3JtIGNsb3VkcyBkaW0gdGhlIHNvbGFyIHBhbmVscyEgV2l0aG91dCBiYWNrdXAgcG93ZXIsIHRoZSBQUEYgdGVtcG9yYXJpbHkgY29udHJhY3RzIGlud2FyZCBieSAxNSUuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnUmlkZSBPdXQgdGhlIFNxdWFsbCcsXG4gICAgICAgIGRldGFpbDogJ1BQRiBjb250cmFjdHMgLTE1JSBmb3IgMTJzLCB0aGVuIGF3YXJkcyArMzAgUlAgcmVzaWxpZW5jZSBib251cy4nLFxuICAgICAgICBlZmZlY3RJZDogJ3NxdWFsbF9jb250cmFjdCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ1J1biBCYWNrdXAgQmF0dGVyaWVzICgtMTUgUlApJyxcbiAgICAgICAgZGV0YWlsOiAnU3BlbmQgMTUgUlAgKGlmIGF2YWlsYWJsZSkgdG8ga2VlcCB0aGUgZnVsbCBmcm9udGllciBhY3RpdmUuJyxcbiAgICAgICAgZWZmZWN0SWQ6ICdzcXVhbGxfc2hpZWxkJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGFydmVzdF9mZXN0aXZhbCcsXG4gICAgdGFnOiAnU0VBU09OQUwgREVNQU5EJyxcbiAgICB0aXRsZTogJ1N1bmxpdCBIYXJ2ZXN0IEZlc3RpdmFsJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdJc2xhbmQgZmVycmllcyBicmluZyB2aXNpdG9ycyBlYWdlciBmb3IgZnJlc2ggY29hc3RhbCBwcm9kdWNlIGFuZCBoYXJib3IgYm9hdCB0b3Vycy4nLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdQcmlvcml0aXplIEZhcm0gRmVhc3QnLFxuICAgICAgICBkZXRhaWw6ICcrNjAlIEZvb2QgdmFsdWUgZm9yIDE4cyAoc2xpZGUgbGVmdCB0b3dhcmQgRm9vZCBDcm9wcykuJyxcbiAgICAgICAgZWZmZWN0SWQ6ICdmb29kX2Jvb20nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdIb3N0IEhhcmJvciBSZWdhdHRhJyxcbiAgICAgICAgZGV0YWlsOiAnKzYwJSBCb2F0IHZhbHVlIGZvciAxOHMgKHNsaWRlIHJpZ2h0IHRvd2FyZCBGaXNoaW5nIEJvYXRzKS4nLFxuICAgICAgICBlZmZlY3RJZDogJ2Zpc2hfYm9vbScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG4vKipcbiAqIEdpdmVuIGJvYXQgb3V0cHV0IGBiYCBvbiBhIGZyb250aWVyIHdpdGggY2FwYWNpdGllcyAobWF4Qm9hdHMsIG1heEZvb2QpLFxuICogcmV0dXJucyB0aGUgbWF4aW11bSBmZWFzaWJsZSBmb29kIG91dHB1dCBvbiB0aGUgYm93ZWQtb3V0IFBQRiBjdXJ2ZS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZyb250aWVyRm9vZEF0Qm9hdHMoXG4gIGJvYXRzOiBudW1iZXIsXG4gIG1heEJvYXRzOiBudW1iZXIsXG4gIG1heEZvb2Q6IG51bWJlclxuKTogbnVtYmVyIHtcbiAgY29uc3QgeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGJvYXRzIC8gTWF0aC5tYXgoMC4wMDEsIG1heEJvYXRzKSkpO1xuICBjb25zdCBpbm5lciA9IE1hdGgubWF4KDAsIDEgLSBNYXRoLnBvdyh4LCBQUEZfQ09OQ0FWSVRZKSk7XG4gIHJldHVybiBtYXhGb29kICogTWF0aC5wb3coaW5uZXIsIDEgLyBQUEZfQ09OQ0FWSVRZKTtcbn1cblxuLyoqXG4gKiBHaXZlbiBzbGlkZXIgcGFyYW1ldGVyIHUgaW4gWzAsIDFdICgwID0gYWxsIGZvb2QsIDEgPSBhbGwgYm9hdHMpXG4gKiBhbmQgdXRpbGl6YXRpb24gaW4gWzAuMTUsIDEuMF0sIHJldHVybnMgZXhhY3QgKGJvYXRzLCBmb29kKSBwb2ludC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBvaW50RnJvbUFsbG9jYXRpb24oXG4gIHU6IG51bWJlcixcbiAgdXRpbGl6YXRpb246IG51bWJlcixcbiAgbWF4Qm9hdHM6IG51bWJlcixcbiAgbWF4Rm9vZDogbnVtYmVyXG4pOiB7IGJvYXRzOiBudW1iZXI7IGZvb2Q6IG51bWJlciB9IHtcbiAgY29uc3QgY2xhbXBlZFUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB1KSk7XG4gIGNvbnN0IGNsYW1wZWRVdGlsID0gTWF0aC5tYXgoMC4xNSwgTWF0aC5taW4oMS4wLCB1dGlsaXphdGlvbikpO1xuICBjb25zdCBiRnJvbnRpZXIgPSBjbGFtcGVkVSAqIG1heEJvYXRzO1xuICBjb25zdCBmRnJvbnRpZXIgPSBmcm9udGllckZvb2RBdEJvYXRzKGJGcm9udGllciwgbWF4Qm9hdHMsIG1heEZvb2QpO1xuICByZXR1cm4ge1xuICAgIGJvYXRzOiBiRnJvbnRpZXIgKiBjbGFtcGVkVXRpbCxcbiAgICBmb29kOiBmRnJvbnRpZXIgKiBjbGFtcGVkVXRpbCxcbiAgfTtcbn1cblxuLyoqXG4gKiBFeGFjdCBNYXJnaW5hbCBPcHBvcnR1bml0eSBDb3N0OiB8ZGYvZGJ8IGF0IGFsbG9jYXRpb24gZnJhY3Rpb24gdSBpbiBbMCwgMV0uXG4gKiBSZXR1cm5zIHRvbnMgb2YgZm9vZCBzYWNyaWZpY2VkIHBlciArMSBleHRyYSBmaXNoaW5nIGJvYXQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBtYXJnaW5hbENvc3RGb29kUGVyQm9hdChcbiAgdTogbnVtYmVyLFxuICBtYXhCb2F0czogbnVtYmVyLFxuICBtYXhGb29kOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGNvbnN0IHggPSBNYXRoLm1heCgwLjAyLCBNYXRoLm1pbigwLjk4NSwgdSkpO1xuICBjb25zdCBwID0gUFBGX0NPTkNBVklUWTtcbiAgY29uc3QgYmFzZVJhdGlvID0gbWF4Rm9vZCAvIE1hdGgubWF4KDAuMDAxLCBtYXhCb2F0cyk7XG4gIGNvbnN0IG51bWVyYXRvciA9IE1hdGgucG93KHgsIHAgLSAxKTtcbiAgY29uc3QgZGVub20gPSBNYXRoLnBvdyhNYXRoLm1heCgwLjAwNCwgMSAtIE1hdGgucG93KHgsIHApKSwgMSAtIDEgLyBwKTtcbiAgcmV0dXJuIGJhc2VSYXRpbyAqIChudW1lcmF0b3IgLyBkZW5vbSk7XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIG5vcm1hbGl6ZWQgZnJvbnRpZXIgcmFkaXVzIHIgPSAoKGIvQilecCArIChmL0YpXnApXigxL3ApLlxuICogciBcdTIyNDggMSAtPiBFZmZpY2llbnQ7IHIgPCAxIC0+IEluZWZmaWNpZW50IGludGVyaW9yOyByID4gMSAtPiBVbmF0dGFpbmFibGUgZXh0ZXJpb3IuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmcm9udGllclJhZGl1cyhcbiAgYm9hdHM6IG51bWJlcixcbiAgZm9vZDogbnVtYmVyLFxuICBtYXhCb2F0czogbnVtYmVyLFxuICBtYXhGb29kOiBudW1iZXJcbik6IG51bWJlciB7XG4gIGNvbnN0IHhiID0gTWF0aC5tYXgoMCwgYm9hdHMpIC8gTWF0aC5tYXgoMC4wMDEsIG1heEJvYXRzKTtcbiAgY29uc3QgeWYgPSBNYXRoLm1heCgwLCBmb29kKSAvIE1hdGgubWF4KDAuMDAxLCBtYXhGb29kKTtcbiAgY29uc3Qgc3VtID0gTWF0aC5wb3coeGIsIFBQRl9DT05DQVZJVFkpICsgTWF0aC5wb3coeWYsIFBQRl9DT05DQVZJVFkpO1xuICByZXR1cm4gTWF0aC5wb3coc3VtLCAxIC8gUFBGX0NPTkNBVklUWSk7XG59XG5cbmV4cG9ydCBjbGFzcyBFY29ub215RW5naW5lIHtcbiAgcHVibGljIHN0YXRlOiBFY29ub215U25hcHNob3Q7XG4gIHByaXZhdGUgZXZlbnRDb29sZG93biA9IDE2O1xuICBwcml2YXRlIGV2ZW50SW5kZXggPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmJ1aWxkSW5pdGlhbFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSW5pdGlhbFN0YXRlKCk6IEVjb25vbXlTbmFwc2hvdCB7XG4gICAgY29uc3QgbWF4Rm9vZCA9IEJBU0VfTUFYX0ZPT0Q7XG4gICAgY29uc3QgbWF4Qm9hdHMgPSBCQVNFX01BWF9CT0FUUztcbiAgICBjb25zdCBhbGxvY2F0aW9uID0gMC41O1xuICAgIGNvbnN0IHV0aWxpemF0aW9uID0gMS4wO1xuICAgIGNvbnN0IHB0ID0gcG9pbnRGcm9tQWxsb2NhdGlvbihhbGxvY2F0aW9uLCB1dGlsaXphdGlvbiwgbWF4Qm9hdHMsIG1heEZvb2QpO1xuICAgIGNvbnN0IG1vYyA9IG1hcmdpbmFsQ29zdEZvb2RQZXJCb2F0KGFsbG9jYXRpb24sIG1heEJvYXRzLCBtYXhGb29kKTtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIHJlc2VhcmNoUG9pbnRzOiAxNSxcbiAgICAgIGN5Y2xlOiAxLFxuICAgICAgY3ljbGVQcm9ncmVzczogMCxcbiAgICAgIGFsbG9jYXRpb24sXG4gICAgICB1dGlsaXphdGlvbixcbiAgICAgIG1heEZvb2QsXG4gICAgICBtYXhCb2F0cyxcbiAgICAgIHByZXZNYXhGb29kOiBtYXhGb29kLFxuICAgICAgcHJldk1heEJvYXRzOiBtYXhCb2F0cyxcbiAgICAgIGZvb2Q6IHB0LmZvb2QsXG4gICAgICBib2F0czogcHQuYm9hdHMsXG4gICAgICBtYXJnaW5hbENvc3RGb29kUGVyQm9hdDogbW9jLFxuICAgICAgY2xhc3NpZmljYXRpb246ICdlZmZpY2llbnQnLFxuICAgICAgZGlhZ25vc3RpY01lc3NhZ2U6XG4gICAgICAgICdFZmZpY2llbnQgZnJvbnRpZXIhIEZ1bGwgbGFib3IgJiBzb2xhciBwb3dlciBhY3RpdmUgKCs1MCUgUlAgYm9udXMpLicsXG4gICAgICBwcm9iZTogbnVsbCxcbiAgICAgIGdvbGRlbkZyb250aWVyOiBmYWxzZSxcbiAgICAgIGx1eHVyeVVubG9ja2VkOiBmYWxzZSxcbiAgICAgIGx1eHVyeUJvbnVzUGVyQ3ljbGU6IDAsXG4gICAgICBzaG9ja011bHQ6IDEuMCxcbiAgICAgIHNob2NrVGltZXI6IDAsXG4gICAgICB0ZWNoczogY3JlYXRlSW5pdGlhbFRlY2hzKCksXG4gICAgICBkZW1hbmQ6IHRoaXMubWFrZVN0YW5kYXJkRGVtYW5kKDEsIG1heEJvYXRzLCBtYXhGb29kKSxcbiAgICAgIGRlbWFuZE1ldDogdHJ1ZSxcbiAgICAgIGFjdGl2ZUV2ZW50OiBudWxsLFxuICAgICAgdGllck5hbWU6ICdDb2FzdGFsIFZpbGxhZ2UnLFxuICAgICAgdmljdG9yeVNob3duOiBmYWxzZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGFsbG9jYXRpb24sXG4gICAgICAgIHV0aWxpemF0aW9uLFxuICAgICAgICBmb29kOiBwdC5mb29kLFxuICAgICAgICBib2F0czogcHQuYm9hdHMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG1ha2VTdGFuZGFyZERlbWFuZChcbiAgICBjeWNsZTogbnVtYmVyLFxuICAgIG1heEJvYXRzOiBudW1iZXIsXG4gICAgbWF4Rm9vZDogbnVtYmVyXG4gICk6IERlbWFuZEdvYWwge1xuICAgIGNvbnN0IG1vZGUgPSBjeWNsZSAlIDM7XG4gICAgaWYgKG1vZGUgPT09IDEpIHtcbiAgICAgIGNvbnN0IG1pbkIgPSBNYXRoLnJvdW5kKG1heEJvYXRzICogMC40Mik7XG4gICAgICBjb25zdCBtaW5GID0gTWF0aC5yb3VuZChtYXhGb29kICogMC42NSk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpZDogYGJhbF8ke2N5Y2xlfWAsXG4gICAgICAgIHRpdGxlOiAnQmFsYW5jZWQgSGFyYm9yICYgSGFydmVzdCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiBgUmVhY2ggYXQgbGVhc3QgJHttaW5GfXQgRm9vZCBhbmQgJHttaW5CfSBCb2F0cyBvbiB0aGUgY3VydmUgZm9yICszMCUgYm9udXMuYCxcbiAgICAgICAgbWluQm9hdHM6IG1pbkIsXG4gICAgICAgIG1pbkZvb2Q6IG1pbkYsXG4gICAgICAgIGZvb2RWYWx1ZU11bHQ6IDEuMCxcbiAgICAgICAgYm9hdFZhbHVlTXVsdDogMS4wLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiAyNCxcbiAgICAgIH07XG4gICAgfVxuICAgIGlmIChtb2RlID09PSAyKSB7XG4gICAgICBjb25zdCBtaW5CID0gTWF0aC5yb3VuZChtYXhCb2F0cyAqIDAuNjgpO1xuICAgICAgY29uc3QgbWluRiA9IE1hdGgucm91bmQobWF4Rm9vZCAqIDAuMzUpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQ6IGBmbGVldF8ke2N5Y2xlfWAsXG4gICAgICAgIHRpdGxlOiAnRmlzaGluZyBGbGVldCBFeHBhbnNpb24nLFxuICAgICAgICBkZXNjcmlwdGlvbjogYEJ1aWxkIGF0IGxlYXN0ICR7bWluQn0gQm9hdHMgKHdpdGggXHUyMjY1ICR7bWluRn10IEZvb2QpIHRvIHN1cHBseSBjb2FzdGFsIG1hcmtldHMuYCxcbiAgICAgICAgbWluQm9hdHM6IG1pbkIsXG4gICAgICAgIG1pbkZvb2Q6IG1pbkYsXG4gICAgICAgIGZvb2RWYWx1ZU11bHQ6IDAuOTUsXG4gICAgICAgIGJvYXRWYWx1ZU11bHQ6IDEuMzUsXG4gICAgICAgIHRpbWVSZW1haW5pbmc6IDI0LFxuICAgICAgfTtcbiAgICB9XG4gICAgY29uc3QgbWluQiA9IE1hdGgucm91bmQobWF4Qm9hdHMgKiAwLjI1KTtcbiAgICBjb25zdCBtaW5GID0gTWF0aC5yb3VuZChtYXhGb29kICogMC44Mik7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBgaGFydmVzdF8ke2N5Y2xlfWAsXG4gICAgICB0aXRsZTogJ0lzbGFuZCBGb29kIFJlc2VydmUnLFxuICAgICAgZGVzY3JpcHRpb246IGBIYXJ2ZXN0IGF0IGxlYXN0ICR7bWluRn10IEZvb2QgKHdpdGggXHUyMjY1ICR7bWluQn0gQm9hdHMpIGZvciB3aW50ZXIgc3RvcmVzLmAsXG4gICAgICBtaW5Cb2F0czogbWluQixcbiAgICAgIG1pbkZvb2Q6IG1pbkYsXG4gICAgICBmb29kVmFsdWVNdWx0OiAxLjM1LFxuICAgICAgYm9hdFZhbHVlTXVsdDogMC45NSxcbiAgICAgIHRpbWVSZW1haW5pbmc6IDI0LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgdGhpcy5ldmVudENvb2xkb3duID0gMTY7XG4gICAgdGhpcy5ldmVudEluZGV4ID0gMDtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5idWlsZEluaXRpYWxTdGF0ZSgpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICB9XG5cbiAgcHVibGljIHJlY29tcHV0ZUNhcGFjaXRpZXMoc2F2ZUdob3N0ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAoc2F2ZUdob3N0KSB7XG4gICAgICBzLnByZXZNYXhGb29kID0gcy5tYXhGb29kO1xuICAgICAgcy5wcmV2TWF4Qm9hdHMgPSBzLm1heEJvYXRzO1xuICAgIH1cbiAgICBsZXQgZk11bHQgPSAxLjA7XG4gICAgbGV0IGJNdWx0ID0gMS4wO1xuICAgIGxldCBvd25lZENvdW50ID0gMDtcbiAgICBsZXQgbHV4dXJ5ID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCB0IG9mIHMudGVjaHMpIHtcbiAgICAgIGlmICh0Lm93bmVkKSB7XG4gICAgICAgIGZNdWx0ICo9IHQuZm9vZE11bHQ7XG4gICAgICAgIGJNdWx0ICo9IHQuYm9hdE11bHQ7XG4gICAgICAgIG93bmVkQ291bnQrKztcbiAgICAgICAgaWYgKHQudW5sb2Nrc0x1eHVyeSkgbHV4dXJ5ID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcy5tYXhGb29kID0gQkFTRV9NQVhfRk9PRCAqIGZNdWx0ICogcy5zaG9ja011bHQ7XG4gICAgcy5tYXhCb2F0cyA9IEJBU0VfTUFYX0JPQVRTICogYk11bHQgKiBzLnNob2NrTXVsdDtcbiAgICBzLmdvbGRlbkZyb250aWVyID0gb3duZWRDb3VudCA+PSAxO1xuICAgIHMubHV4dXJ5VW5sb2NrZWQgPSBsdXh1cnk7XG4gICAgcy5sdXh1cnlCb251c1BlckN5Y2xlID0gbHV4dXJ5ID8gMTggOiAwO1xuXG4gICAgaWYgKG93bmVkQ291bnQgPT09IDApIHMudGllck5hbWUgPSAnQ29hc3RhbCBWaWxsYWdlJztcbiAgICBlbHNlIGlmIChvd25lZENvdW50ID09PSAxKSBzLnRpZXJOYW1lID0gJ1NvbGFyIE91dHBvc3QnO1xuICAgIGVsc2UgaWYgKG93bmVkQ291bnQgPT09IDIpIHMudGllck5hbWUgPSAnVHJhZGUgSGFyYm9yJztcbiAgICBlbHNlIGlmIChvd25lZENvdW50ID09PSAzKSBzLnRpZXJOYW1lID0gJ0dvbGRlbiBBcmNoaXBlbGFnbyc7XG4gICAgZWxzZSBzLnRpZXJOYW1lID0gJ0Zyb250aWVyIE1hc3Rlcic7XG5cbiAgICB0aGlzLnJlY29tcHV0ZU91dHB1dHMoKTtcbiAgfVxuXG4gIHB1YmxpYyByZWNvbXB1dGVPdXRwdXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IHB0ID0gcG9pbnRGcm9tQWxsb2NhdGlvbihzLmFsbG9jYXRpb24sIHMudXRpbGl6YXRpb24sIHMubWF4Qm9hdHMsIHMubWF4Rm9vZCk7XG4gICAgcy5ib2F0cyA9IHB0LmJvYXRzO1xuICAgIHMuZm9vZCA9IHB0LmZvb2Q7XG4gICAgcy5tYXJnaW5hbENvc3RGb29kUGVyQm9hdCA9IG1hcmdpbmFsQ29zdEZvb2RQZXJCb2F0KFxuICAgICAgcy5hbGxvY2F0aW9uLFxuICAgICAgcy5tYXhCb2F0cyxcbiAgICAgIHMubWF4Rm9vZFxuICAgICk7XG4gICAgcy5wbGF5ZXIgPSB7XG4gICAgICBhbGxvY2F0aW9uOiBzLmFsbG9jYXRpb24sXG4gICAgICB1dGlsaXphdGlvbjogcy51dGlsaXphdGlvbixcbiAgICAgIGZvb2Q6IHMuZm9vZCxcbiAgICAgIGJvYXRzOiBzLmJvYXRzLFxuICAgIH07XG5cbiAgICBpZiAocy5wcm9iZSAmJiBzLnByb2JlLnRpbWVyID4gMCkge1xuICAgICAgcy5jbGFzc2lmaWNhdGlvbiA9ICd1bmF0dGFpbmFibGUnO1xuICAgICAgcy5kaWFnbm9zdGljTWVzc2FnZSA9XG4gICAgICAgICdVbmF0dGFpbmFibGUgZXh0ZXJpb3IgcG9pbnQhIEludmVzdCBpbiBUZWNoIFNoaWZ0cyB0byBleHBhbmQgdGhlIFBQRiBvdXR3YXJkLic7XG4gICAgfSBlbHNlIGlmIChzLnV0aWxpemF0aW9uID49IDAuOTc1KSB7XG4gICAgICBzLnV0aWxpemF0aW9uID0gMS4wO1xuICAgICAgcy5jbGFzc2lmaWNhdGlvbiA9ICdlZmZpY2llbnQnO1xuICAgICAgcy5kaWFnbm9zdGljTWVzc2FnZSA9XG4gICAgICAgICdFZmZpY2llbnQgZnJvbnRpZXIhIEZ1bGwgbGFib3IgJiBzb2xhciBwb3dlciBhY3RpdmUgKCs1MCUgUlAgYm9udXMpLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGlkbGVQY3QgPSBNYXRoLnJvdW5kKCgxIC0gcy51dGlsaXphdGlvbikgKiAxMDApO1xuICAgICAgcy5jbGFzc2lmaWNhdGlvbiA9ICdpbmVmZmljaWVudCc7XG4gICAgICBzLmRpYWdub3N0aWNNZXNzYWdlID0gYEluZWZmaWNpZW50IGludGVyaW9yIHBvaW50ICgke2lkbGVQY3R9JSBpZGxlIGxhYm9yL3NvbGFyKS4gRHJhZyBvdXR3YXJkIGZvciBmcmVlIGV4dHJhIG91dHB1dCFgO1xuICAgIH1cblxuICAgIHMuZGVtYW5kTWV0ID1cbiAgICAgIHMuYm9hdHMgPj0gcy5kZW1hbmQubWluQm9hdHMgLSAwLjE1ICYmIHMuZm9vZCA+PSBzLmRlbWFuZC5taW5Gb29kIC0gMC41O1xuICB9XG5cbiAgcHVibGljIHNldEFsbG9jYXRpb24odTogbnVtYmVyLCB1dGlsaXphdGlvbiA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYWxsb2NhdGlvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHUpKTtcbiAgICB0aGlzLnN0YXRlLnV0aWxpemF0aW9uID0gTWF0aC5tYXgoMC4yLCBNYXRoLm1pbigxLjAsIHV0aWxpemF0aW9uKSk7XG4gICAgdGhpcy5zdGF0ZS5wcm9iZSA9IG51bGw7XG4gICAgdGhpcy5yZWNvbXB1dGVPdXRwdXRzKCk7XG4gIH1cblxuICBwdWJsaWMgc25hcFRvRnJvbnRpZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS51dGlsaXphdGlvbiA9IDEuMDtcbiAgICB0aGlzLnN0YXRlLnByb2JlID0gbnVsbDtcbiAgICB0aGlzLnJlY29tcHV0ZU91dHB1dHMoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBIYW5kbGVzIGEgZGlyZWN0IGNsaWNrL2RyYWcgb24gdGhlIFBQRiBjaGFydCBpbiBkYXRhIGNvb3JkaW5hdGVzIChib2F0cywgZm9vZCkuXG4gICAqL1xuICBwdWJsaWMgaW5zcGVjdFBvaW50KGJvYXRzOiBudW1iZXIsIGZvb2Q6IG51bWJlcik6IFBvaW50Q2xhc3NpZmljYXRpb24ge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IGIgPSBNYXRoLm1heCgwLCBib2F0cyk7XG4gICAgY29uc3QgZiA9IE1hdGgubWF4KDAsIGZvb2QpO1xuICAgIGNvbnN0IHIgPSBmcm9udGllclJhZGl1cyhiLCBmLCBzLm1heEJvYXRzLCBzLm1heEZvb2QpO1xuXG4gICAgaWYgKHIgPiAxLjA1NSkge1xuICAgICAgLy8gVW5hdHRhaW5hYmxlIGV4dGVyaW9yIHBvaW50XG4gICAgICBzLnByb2JlID0geyBib2F0czogYiwgZm9vZDogZiwgdGltZXI6IDQuNSB9O1xuICAgICAgdGhpcy5yZWNvbXB1dGVPdXRwdXRzKCk7XG4gICAgICByZXR1cm4gJ3VuYXR0YWluYWJsZSc7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIGFuZ3VsYXIgYWxsb2NhdGlvbiB1IGZyb20gKGIvQiwgZi9GKSBwcm9qZWN0ZWQgdG8gY3VydmVcbiAgICBjb25zdCB4YiA9IGIgLyBNYXRoLm1heCgwLjAwMSwgcy5tYXhCb2F0cyk7XG4gICAgY29uc3QgdSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHhiIC8gTWF0aC5tYXgoMC4wMDEsIHIpKSk7XG5cbiAgICBzLnByb2JlID0gbnVsbDtcbiAgICBzLmFsbG9jYXRpb24gPSB1O1xuICAgIGlmIChyID49IDAuOTM1KSB7XG4gICAgICBzLnV0aWxpemF0aW9uID0gMS4wO1xuICAgICAgdGhpcy5yZWNvbXB1dGVPdXRwdXRzKCk7XG4gICAgICByZXR1cm4gJ2VmZmljaWVudCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHMudXRpbGl6YXRpb24gPSBNYXRoLm1heCgwLjIsIHIpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVPdXRwdXRzKCk7XG4gICAgICByZXR1cm4gJ2luZWZmaWNpZW50JztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYnV5VGVjaChpZDogVGVjaFVwZ3JhZGVbJ2lkJ10pOiBib29sZWFuIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCB0ZWNoID0gcy50ZWNocy5maW5kKCh0KSA9PiB0LmlkID09PSBpZCk7XG4gICAgaWYgKCF0ZWNoIHx8IHRlY2gub3duZWQgfHwgcy5yZXNlYXJjaFBvaW50cyA8IHRlY2guY29zdCkgcmV0dXJuIGZhbHNlO1xuICAgIHMucmVzZWFyY2hQb2ludHMgLT0gdGVjaC5jb3N0O1xuICAgIHRlY2gub3duZWQgPSB0cnVlO1xuICAgIHMuc2NvcmUgKz0gdGVjaC5jb3N0ICogNTtcbiAgICB0aGlzLnJlY29tcHV0ZUNhcGFjaXRpZXModHJ1ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYWxsVGVjaHNPd25lZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS50ZWNocy5ldmVyeSgodCkgPT4gdC5vd25lZCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlck5leHRFdmVudCgpOiBJc2xhbmRFdmVudCB7XG4gICAgY29uc3QgZXYgPSBFVkVOVF9QT09MW3RoaXMuZXZlbnRJbmRleCAlIEVWRU5UX1BPT0wubGVuZ3RoXTtcbiAgICB0aGlzLmV2ZW50SW5kZXgrKztcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZUV2ZW50ID0gZXY7XG4gICAgcmV0dXJuIGV2O1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVFdmVudENob2ljZShlZmZlY3RJZDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLmFjdGl2ZUV2ZW50ID0gbnVsbDtcbiAgICB0aGlzLmV2ZW50Q29vbGRvd24gPSAyMDtcblxuICAgIHN3aXRjaCAoZWZmZWN0SWQpIHtcbiAgICAgIGNhc2UgJ2Zpc2hfYm9vbSc6XG4gICAgICAgIHMuZGVtYW5kID0ge1xuICAgICAgICAgIGlkOiAnZXZfZmlzaF9ib29tJyxcbiAgICAgICAgICB0aXRsZTogJ0dsb2JhbCBGaXNoIEV4cG9ydCBCb29tIScsXG4gICAgICAgICAgZGVzY3JpcHRpb246IGBCb2F0IHZhbHVlICs2NSUhIFRhcmdldCBcdTIyNjUgJHtNYXRoLnJvdW5kKHMubWF4Qm9hdHMgKiAwLjcyKX0gQm9hdHMuYCxcbiAgICAgICAgICBtaW5Cb2F0czogTWF0aC5yb3VuZChzLm1heEJvYXRzICogMC43MiksXG4gICAgICAgICAgbWluRm9vZDogTWF0aC5yb3VuZChzLm1heEZvb2QgKiAwLjIpLFxuICAgICAgICAgIGZvb2RWYWx1ZU11bHQ6IDEuMCxcbiAgICAgICAgICBib2F0VmFsdWVNdWx0OiAxLjY1LFxuICAgICAgICAgIHRpbWVSZW1haW5pbmc6IDE4LFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnJlY29tcHV0ZU91dHB1dHMoKTtcbiAgICAgICAgcmV0dXJuICdGaXNoIEV4cG9ydCBCb29tIGFjdGl2ZSAoKzY1JSBCb2F0IHZhbHVlKSEnO1xuICAgICAgY2FzZSAnZm9vZF9ib29tJzpcbiAgICAgICAgcy5kZW1hbmQgPSB7XG4gICAgICAgICAgaWQ6ICdldl9mb29kX2Jvb20nLFxuICAgICAgICAgIHRpdGxlOiAnSGFydmVzdCBGZXN0aXZhbCBGZWFzdCEnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiBgRm9vZCB2YWx1ZSArNjAlISBUYXJnZXQgXHUyMjY1ICR7TWF0aC5yb3VuZChzLm1heEZvb2QgKiAwLjgpfXQgRm9vZC5gLFxuICAgICAgICAgIG1pbkJvYXRzOiBNYXRoLnJvdW5kKHMubWF4Qm9hdHMgKiAwLjIpLFxuICAgICAgICAgIG1pbkZvb2Q6IE1hdGgucm91bmQocy5tYXhGb29kICogMC44KSxcbiAgICAgICAgICBmb29kVmFsdWVNdWx0OiAxLjYsXG4gICAgICAgICAgYm9hdFZhbHVlTXVsdDogMS4wLFxuICAgICAgICAgIHRpbWVSZW1haW5pbmc6IDE4LFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnJlY29tcHV0ZU91dHB1dHMoKTtcbiAgICAgICAgcmV0dXJuICdIYXJ2ZXN0IEZlYXN0IGFjdGl2ZSAoKzYwJSBGb29kIHZhbHVlKSEnO1xuICAgICAgY2FzZSAnc3RlYWR5X3JwJzpcbiAgICAgICAgcy5yZXNlYXJjaFBvaW50cyArPSAyMjtcbiAgICAgICAgcmV0dXJuICdFYXJuZWQgKzIyIFJlc2VhcmNoIFBvaW50cyEnO1xuICAgICAgY2FzZSAna2VscF9ib29zdCc6XG4gICAgICAgIHMuc2hvY2tNdWx0ID0gMS4xODtcbiAgICAgICAgcy5zaG9ja1RpbWVyID0gMTg7XG4gICAgICAgIHMucmVzZWFyY2hQb2ludHMgKz0gMTg7XG4gICAgICAgIHRoaXMucmVjb21wdXRlQ2FwYWNpdGllcyhmYWxzZSk7XG4gICAgICAgIHJldHVybiAnS2VscCBGZXJ0aWxpemVyIGJvb3N0ZWQgZnJvbnRpZXIgKzE4JSAmICsxOCBSUCEnO1xuICAgICAgY2FzZSAncGF0ZW50X3JwJzpcbiAgICAgICAgcy5yZXNlYXJjaFBvaW50cyArPSA0MjtcbiAgICAgICAgcmV0dXJuICdQYXRlbnQgbGljZW5zZWQgZm9yICs0MiBSZXNlYXJjaCBQb2ludHMhJztcbiAgICAgIGNhc2UgJ3N0aW11bHVzX3JwJzpcbiAgICAgICAgcy5yZXNlYXJjaFBvaW50cyArPSAzNTtcbiAgICAgICAgcmV0dXJuICdTb2xhciBSJkQgZnVuZGVkICgrMzUgUlApISc7XG4gICAgICBjYXNlICdzdGltdWx1c19mb29kJzpcbiAgICAgICAgcy5zY29yZSArPSAyNjA7XG4gICAgICAgIHMuZGVtYW5kLmZvb2RWYWx1ZU11bHQgPSAxLjM7XG4gICAgICAgIHJldHVybiAnRmVzdGl2YWwgU3Vic2lkeTogKzI2MCBTY29yZSAmICszMCUgRm9vZCB2YWx1ZSEnO1xuICAgICAgY2FzZSAnc3F1YWxsX2NvbnRyYWN0JzpcbiAgICAgICAgcy5zaG9ja011bHQgPSAwLjg1O1xuICAgICAgICBzLnNob2NrVGltZXIgPSAxMjtcbiAgICAgICAgcy5yZXNlYXJjaFBvaW50cyArPSAzMDtcbiAgICAgICAgdGhpcy5yZWNvbXB1dGVDYXBhY2l0aWVzKGZhbHNlKTtcbiAgICAgICAgcmV0dXJuICdUcm9waWNhbCBTcXVhbGw6IFBQRiB0ZW1wb3JhcmlseSBjb250cmFjdGVkIC0xNSUgKCszMCBSUCByZXNpbGllbmNlKSEnO1xuICAgICAgY2FzZSAnc3F1YWxsX3NoaWVsZCc6XG4gICAgICAgIGlmIChzLnJlc2VhcmNoUG9pbnRzID49IDE1KSB7XG4gICAgICAgICAgcy5yZXNlYXJjaFBvaW50cyAtPSAxNTtcbiAgICAgICAgICByZXR1cm4gJ0JhY2t1cCBiYXR0ZXJpZXMgaGVsZCB0aGUgZnVsbCBmcm9udGllciAoLTE1IFJQKSEnO1xuICAgICAgICB9XG4gICAgICAgIHMuc2hvY2tNdWx0ID0gMC44NTtcbiAgICAgICAgcy5zaG9ja1RpbWVyID0gMTA7XG4gICAgICAgIHRoaXMucmVjb21wdXRlQ2FwYWNpdGllcyhmYWxzZSk7XG4gICAgICAgIHJldHVybiAnTm90IGVub3VnaCBSUCBcdTIwMTQgc3F1YWxsIGJyaWVmbHkgY29udHJhY3RlZCBQUEYgLTE1JSEnO1xuICAgICAgZGVmYXVsdDpcbiAgICAgICAgcmV0dXJuICdJc2xhbmQgcG9saWN5IHVwZGF0ZWQhJztcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQWR2YW5jZXMgc2ltdWxhdGlvbiBieSBkdCBzZWNvbmRzLiBSZXR1cm5zIGZsYWdzIGZvciBjeWNsZSBjb21wbGV0aW9uLFxuICAgKiBuZXdseSB0cmlnZ2VyZWQgZXZlbnQsIG9yIHZpY3RvcnkgbWlsZXN0b25lLlxuICAgKi9cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHtcbiAgICBjeWNsZUNvbXBsZXRlZDogYm9vbGVhbjtcbiAgICBldmVudFRyaWdnZXJlZDogYm9vbGVhbjtcbiAgICB2aWN0b3J5UmVhY2hlZDogYm9vbGVhbjtcbiAgICBycEVhcm5lZDogbnVtYmVyO1xuICAgIHNjb3JlRWFybmVkOiBudW1iZXI7XG4gIH0ge1xuICAgIGNvbnN0IHJlcyA9IHtcbiAgICAgIGN5Y2xlQ29tcGxldGVkOiBmYWxzZSxcbiAgICAgIGV2ZW50VHJpZ2dlcmVkOiBmYWxzZSxcbiAgICAgIHZpY3RvcnlSZWFjaGVkOiBmYWxzZSxcbiAgICAgIHJwRWFybmVkOiAwLFxuICAgICAgc2NvcmVFYXJuZWQ6IDAsXG4gICAgfTtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMuYWN0aXZlRXZlbnQpIHtcbiAgICAgIHJldHVybiByZXM7XG4gICAgfVxuXG4gICAgLy8gRXhwaXJlIHVuYXR0YWluYWJsZSBwcm9iZSBwaW4gZ2VudGx5XG4gICAgaWYgKHMucHJvYmUpIHtcbiAgICAgIHMucHJvYmUudGltZXIgLT0gZHQ7XG4gICAgICBpZiAocy5wcm9iZS50aW1lciA8PSAwKSB7XG4gICAgICAgIHMucHJvYmUgPSBudWxsO1xuICAgICAgICB0aGlzLnJlY29tcHV0ZU91dHB1dHMoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFeHBpcmUgdGVtcG9yYXJ5IHNob2NrXG4gICAgaWYgKHMuc2hvY2tUaW1lciA+IDApIHtcbiAgICAgIHMuc2hvY2tUaW1lciAtPSBkdDtcbiAgICAgIGlmIChzLnNob2NrVGltZXIgPD0gMCkge1xuICAgICAgICBzLnNob2NrVGltZXIgPSAwO1xuICAgICAgICBzLnNob2NrTXVsdCA9IDEuMDtcbiAgICAgICAgdGhpcy5yZWNvbXB1dGVDYXBhY2l0aWVzKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZW1hbmQgZ29hbCB0aW1lclxuICAgIHMuZGVtYW5kLnRpbWVSZW1haW5pbmcgLT0gZHQ7XG4gICAgaWYgKHMuZGVtYW5kLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgcy5kZW1hbmQgPSB0aGlzLm1ha2VTdGFuZGFyZERlbWFuZChzLmN5Y2xlICsgMSwgcy5tYXhCb2F0cywgcy5tYXhGb29kKTtcbiAgICAgIHRoaXMucmVjb21wdXRlT3V0cHV0cygpO1xuICAgIH1cblxuICAgIC8vIEV2ZW50IHRpbWVyXG4gICAgdGhpcy5ldmVudENvb2xkb3duIC09IGR0O1xuICAgIGlmICh0aGlzLmV2ZW50Q29vbGRvd24gPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyTmV4dEV2ZW50KCk7XG4gICAgICByZXMuZXZlbnRUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgcmV0dXJuIHJlcztcbiAgICB9XG5cbiAgICAvLyBQcm9kdWN0aW9uIGN5Y2xlIHByb2dyZXNzXG4gICAgcy5jeWNsZVByb2dyZXNzICs9IGR0IC8gQ1lDTEVfRFVSQVRJT05fU0VDO1xuICAgIGlmIChzLmN5Y2xlUHJvZ3Jlc3MgPj0gMS4wKSB7XG4gICAgICBzLmN5Y2xlUHJvZ3Jlc3MgLT0gMS4wO1xuICAgICAgcy5jeWNsZSArPSAxO1xuICAgICAgcmVzLmN5Y2xlQ29tcGxldGVkID0gdHJ1ZTtcblxuICAgICAgY29uc3QgaXNFZmYgPSBzLnV0aWxpemF0aW9uID49IDAuOTc1O1xuICAgICAgY29uc3QgZWZmTXVsdCA9IGlzRWZmID8gMS41IDogMC42NSAqIHMudXRpbGl6YXRpb247XG4gICAgICBjb25zdCBkZW1hbmRCb251cyA9IHMuZGVtYW5kTWV0ID8gMS4zIDogMS4wO1xuXG4gICAgICBjb25zdCB3ZWlnaHRlZE91dHB1dCA9XG4gICAgICAgIHMuZm9vZCAqIDAuNDUgKiBzLmRlbWFuZC5mb29kVmFsdWVNdWx0ICtcbiAgICAgICAgcy5ib2F0cyAqIDIuMyAqIHMuZGVtYW5kLmJvYXRWYWx1ZU11bHQ7XG5cbiAgICAgIGNvbnN0IHJwRWFybmVkID0gTWF0aC5tYXgoXG4gICAgICAgIDMsXG4gICAgICAgIE1hdGgucm91bmQoKHdlaWdodGVkT3V0cHV0IC8gMTEuNSkgKiBlZmZNdWx0ICogZGVtYW5kQm9udXMpXG4gICAgICApO1xuICAgICAgY29uc3Qgc2NvcmVFYXJuZWQgPSBNYXRoLnJvdW5kKFxuICAgICAgICB3ZWlnaHRlZE91dHB1dCAqIGVmZk11bHQgKiBkZW1hbmRCb251cyArIHMubHV4dXJ5Qm9udXNQZXJDeWNsZSAqIDRcbiAgICAgICk7XG5cbiAgICAgIHMucmVzZWFyY2hQb2ludHMgKz0gcnBFYXJuZWQ7XG4gICAgICBzLnNjb3JlICs9IHNjb3JlRWFybmVkO1xuICAgICAgcmVzLnJwRWFybmVkID0gcnBFYXJuZWQ7XG4gICAgICByZXMuc2NvcmVFYXJuZWQgPSBzY29yZUVhcm5lZDtcblxuICAgICAgaWYgKCFzLnZpY3RvcnlTaG93biAmJiB0aGlzLmFsbFRlY2hzT3duZWQoKSkge1xuICAgICAgICBzLnZpY3RvcnlTaG93biA9IHRydWU7XG4gICAgICAgIHJlcy52aWN0b3J5UmVhY2hlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHJlcztcbiAgfVxufVxuIiwgImltcG9ydCB7IGZyb250aWVyRm9vZEF0Qm9hdHMgfSBmcm9tICcuL2Vjb25vbXknO1xuaW1wb3J0IHsgRWNvbm9teVNuYXBzaG90IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUFBGQ2hhcnRDYWxsYmFja3Mge1xuICBvbkluc3BlY3RQb2ludDogKGJvYXRzOiBudW1iZXIsIGZvb2Q6IG51bWJlciwgaXNEcmFnOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUFBGQ2hhcnQge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBQUEZDaGFydENhbGxiYWNrcztcbiAgcHJpdmF0ZSBkcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGRpc3BsYXlNYXhCb2F0cyA9IDI2O1xuICBwcml2YXRlIGRpc3BsYXlNYXhGb29kID0gMTMwO1xuXG4gIC8vIENoYXJ0IHBsb3QgbWFyZ2lucyBpbiBDU1MgcGl4ZWxzXG4gIHByaXZhdGUgcGFkID0geyB0b3A6IDIwLCByaWdodDogMTgsIGJvdHRvbTogMzQsIGxlZnQ6IDQ2IH07XG4gIHByaXZhdGUgY3NzVyA9IDM2MDtcbiAgcHJpdmF0ZSBjc3NIID0gMjIwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGNhbGxiYWNrczogUFBGQ2hhcnRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciBQUEZDaGFydCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgyMDAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgxMTAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNzc1cgPSB3O1xuICAgIHRoaXMuY3NzSCA9IGg7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHcgKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGVQb2ludGVyID0gKGU6IFBvaW50ZXJFdmVudCwgaXNEcmFnOiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHB5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICBjb25zdCB7IGJvYXRzLCBmb29kIH0gPSB0aGlzLnBpeGVsVG9EYXRhKHB4LCBweSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkluc3BlY3RQb2ludChib2F0cywgZm9vZCwgaXNEcmFnKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICBoYW5kbGVQb2ludGVyKGUsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZykgcmV0dXJuO1xuICAgICAgaGFuZGxlUG9pbnRlcihlLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMuY2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIGlmIGFscmVhZHkgcmVsZWFzZWRcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbG90Qm91bmRzKCkge1xuICAgIGNvbnN0IHgwID0gdGhpcy5wYWQubGVmdDtcbiAgICBjb25zdCB5MCA9IHRoaXMucGFkLnRvcDtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoNjAsIHRoaXMuY3NzVyAtIHRoaXMucGFkLmxlZnQgLSB0aGlzLnBhZC5yaWdodCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDUwLCB0aGlzLmNzc0ggLSB0aGlzLnBhZC50b3AgLSB0aGlzLnBhZC5ib3R0b20pO1xuICAgIHJldHVybiB7IHgwLCB5MCwgdywgaCwgeDE6IHgwICsgdywgeTE6IHkwICsgaCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkYXRhVG9QaXhlbChib2F0czogbnVtYmVyLCBmb29kOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGIgPSB0aGlzLnBsb3RCb3VuZHMoKTtcbiAgICBjb25zdCB4ID0gYi54MCArIChib2F0cyAvIHRoaXMuZGlzcGxheU1heEJvYXRzKSAqIGIudztcbiAgICBjb25zdCB5ID0gYi55MSAtIChmb29kIC8gdGhpcy5kaXNwbGF5TWF4Rm9vZCkgKiBiLmg7XG4gICAgcmV0dXJuIHsgeCwgeSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwaXhlbFRvRGF0YShweDogbnVtYmVyLCBweTogbnVtYmVyKTogeyBib2F0czogbnVtYmVyOyBmb29kOiBudW1iZXIgfSB7XG4gICAgY29uc3QgYiA9IHRoaXMucGxvdEJvdW5kcygpO1xuICAgIGNvbnN0IG54ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMS4wNSwgKHB4IC0gYi54MCkgLyBiLncpKTtcbiAgICBjb25zdCBueSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEuMDUsIChiLnkxIC0gcHkpIC8gYi5oKSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGJvYXRzOiBueCAqIHRoaXMuZGlzcGxheU1heEJvYXRzLFxuICAgICAgZm9vZDogbnkgKiB0aGlzLmRpc3BsYXlNYXhGb29kLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBFY29ub215U25hcHNob3QsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTbW9vdGhseSBzY2FsZSBheGVzIHRvIGtlZXAgfjI2JSBleHRlcmlvciBzcGFjZSBmb3IgdGVzdGluZyB1bmF0dGFpbmFibGUgcG9pbnRzXG4gICAgY29uc3QgdGFyZ2V0TWF4QiA9IE1hdGgubWF4KDI2LCBzdGF0ZS5tYXhCb2F0cyAqIDEuMjgpO1xuICAgIGNvbnN0IHRhcmdldE1heEYgPSBNYXRoLm1heCgxMzAsIHN0YXRlLm1heEZvb2QgKiAxLjI4KTtcbiAgICBjb25zdCBsZXJwID0gTWF0aC5taW4oMSwgZHQgKiA2KTtcbiAgICB0aGlzLmRpc3BsYXlNYXhCb2F0cyArPSAodGFyZ2V0TWF4QiAtIHRoaXMuZGlzcGxheU1heEJvYXRzKSAqIGxlcnA7XG4gICAgdGhpcy5kaXNwbGF5TWF4Rm9vZCArPSAodGFyZ2V0TWF4RiAtIHRoaXMuZGlzcGxheU1heEZvb2QpICogbGVycDtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgeDAsIHkwLCB3LCBoLCB4MSwgeTEgfSA9IHRoaXMucGxvdEJvdW5kcygpO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLmNzc1csIHRoaXMuY3NzSCk7XG5cbiAgICAvLyBTdWJ0bGUgcGFwZXIgYmFja2dyb3VuZFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmVmYic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMuY3NzVywgdGhpcy5jc3NIKTtcblxuICAgIC8vIEdyaWQgbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2VmZTVkMSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgZ3JpZFN0ZXBzID0gNDtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBncmlkU3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSB4MCArICh3ICogaSkgLyBncmlkU3RlcHM7XG4gICAgICBjb25zdCBneSA9IHkxIC0gKGggKiBpKSAvIGdyaWRTdGVwcztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIHkwKTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIHkxKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgZ3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEZlYXNpYmxlIGludGVyaW9yIHNoYWRlZCByZWdpb25cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzdGFydFB0ID0gdGhpcy5kYXRhVG9QaXhlbCgwLCBzdGF0ZS5tYXhGb29kKTtcbiAgICBjdHgubW92ZVRvKHgwLCB5MSk7XG4gICAgY3R4LmxpbmVUbyhzdGFydFB0LngsIHN0YXJ0UHQueSk7XG4gICAgY29uc3Qgc3RlcHMgPSA2NDtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBiVmFsID0gKHN0YXRlLm1heEJvYXRzICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IGZWYWwgPSBmcm9udGllckZvb2RBdEJvYXRzKGJWYWwsIHN0YXRlLm1heEJvYXRzLCBzdGF0ZS5tYXhGb29kKTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmRhdGFUb1BpeGVsKGJWYWwsIGZWYWwpO1xuICAgICAgY3R4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgfVxuICAgIGN0eC5saW5lVG8oeDAsIHkxKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHgwLCB5MCwgeDEsIHkxKTtcbiAgICBpZiAoc3RhdGUuZ29sZGVuRnJvbnRpZXIpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NiwgMTg1LCAyNCwgMC4yMiknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIyLCAxMzgsIDE3MywgMC4xNCknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjUsIDEzNSwgODQsIDAuMTQpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMiwgMTM4LCAxNzMsIDAuMTQpJyk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFJlZ2lvbiB3YXRlcm1hcmtzIChGZWFzaWJsZSAvIFVuYXR0YWluYWJsZSlcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTksIDU0LCA3MSwgMC4zNCknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdJTkVGRklDSUVOVCcsIHgwICsgOCwgeTEgLSAxMCk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIxNCwgNjksIDY5LCAwLjQ1KSc7XG4gICAgY3R4LmZpbGxUZXh0KCdVTkFUVEFJTkFCTEUnLCB4MSAtIDYsIHkwICsgMTMpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBQcmV2aW91cyBmcm9udGllciBnaG9zdCBjdXJ2ZSAoYWZ0ZXIgdGVjaCB1cGdyYWRlcylcbiAgICBpZiAoXG4gICAgICBNYXRoLmFicyhzdGF0ZS5wcmV2TWF4Qm9hdHMgLSBzdGF0ZS5tYXhCb2F0cykgPiAwLjUgfHxcbiAgICAgIE1hdGguYWJzKHN0YXRlLnByZXZNYXhGb29kIC0gc3RhdGUubWF4Rm9vZCkgPiAxLjBcbiAgICApIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEwNSwgMTM4LCAxNTIsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCBiVmFsID0gKHN0YXRlLnByZXZNYXhCb2F0cyAqIGkpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IGZWYWwgPSBmcm9udGllckZvb2RBdEJvYXRzKFxuICAgICAgICAgIGJWYWwsXG4gICAgICAgICAgc3RhdGUucHJldk1heEJvYXRzLFxuICAgICAgICAgIHN0YXRlLnByZXZNYXhGb29kXG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmRhdGFUb1BpeGVsKGJWYWwsIGZWYWwpO1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhwLngsIHAueSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIERlbWFuZCBUYXJnZXQgY3Jvc3NoYWlyL3pvbmVcbiAgICBjb25zdCBkZW1QdCA9IHRoaXMuZGF0YVRvUGl4ZWwoc3RhdGUuZGVtYW5kLm1pbkJvYXRzLCBzdGF0ZS5kZW1hbmQubWluRm9vZCk7XG4gICAgaWYgKGRlbVB0LnggPD0geDEgJiYgZGVtUHQueSA+PSB5MCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmRlbWFuZE1ldFxuICAgICAgICA/ICdyZ2JhKDI1LCAxMzUsIDg0LCAwLjU1KSdcbiAgICAgICAgOiAncmdiYSgyMTcsIDE1NSwgMCwgMC42NSknO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhkZW1QdC54LCBkZW1QdC55KTtcbiAgICAgIGN0eC5saW5lVG8oZGVtUHQueCwgeTEpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgZGVtUHQueSk7XG4gICAgICBjdHgubGluZVRvKGRlbVB0LngsIGRlbVB0LnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuZGVtYW5kTWV0ID8gJyMxOTg3NTQnIDogJyNkOTliMDAnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhkZW1QdC54LCBkZW1QdC55LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBNYWluIGJvd2VkLW91dCBQUEYgY3VydmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChzdGF0ZS5nb2xkZW5Gcm9udGllcikge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMjQ2LCAxODUsIDI0LCAwLjU1KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlMDlhMDAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGU3NDkwJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgfVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBiVmFsID0gKHN0YXRlLm1heEJvYXRzICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IGZWYWwgPSBmcm9udGllckZvb2RBdEJvYXRzKGJWYWwsIHN0YXRlLm1heEJvYXRzLCBzdGF0ZS5tYXhGb29kKTtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmRhdGFUb1BpeGVsKGJWYWwsIGZWYWwpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHAueCwgcC55KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBeGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxMzM2NDcnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgwLCB5MCk7XG4gICAgY3R4LmxpbmVUbyh4MCwgeTEpO1xuICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBeGlzIHRpY2tzICYgbGFiZWxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNGI2YjdhJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGdyaWRTdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB2YWwgPSBNYXRoLnJvdW5kKCh0aGlzLmRpc3BsYXlNYXhGb29kICogaSkgLyBncmlkU3RlcHMpO1xuICAgICAgY29uc3QgZ3kgPSB5MSAtIChoICogaSkgLyBncmlkU3RlcHM7XG4gICAgICBjdHguZmlsbFRleHQoU3RyaW5nKHZhbCksIHgwIC0gNiwgZ3kpO1xuICAgIH1cbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGdyaWRTdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB2YWwgPSBNYXRoLnJvdW5kKCh0aGlzLmRpc3BsYXlNYXhCb2F0cyAqIGkpIC8gZ3JpZFN0ZXBzKTtcbiAgICAgIGNvbnN0IGd4ID0geDAgKyAodyAqIGkpIC8gZ3JpZFN0ZXBzO1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyh2YWwpLCBneCwgeTEgKyA1KTtcbiAgICB9XG5cbiAgICAvLyBBeGlzIHRpdGxlc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBiNGY2Yyc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0Zpc2hpbmcgQm9hdHMgXHUyMTkyJywgeDAgKyB3ICogMC41LCB0aGlzLmNzc0ggLSAxMyk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoMTIsIHkwICsgaCAqIDAuNSk7XG4gICAgY3R4LnJvdGF0ZSgtTWF0aC5QSSAvIDIpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0Zvb2QgQ3JvcHMgKHQpIFx1MjE5MicsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBBY3RpdmUgcHJvZHVjdGlvbiBwb2ludCAmIHRhbmdlbnQgc2xvcGUgbGluZVxuICAgIGNvbnN0IGFjdGl2ZVB0ID0gdGhpcy5kYXRhVG9QaXhlbChzdGF0ZS5ib2F0cywgc3RhdGUuZm9vZCk7XG5cbiAgICAvLyBEb3R0ZWQgcHJvamVjdGlvbiBsaW5lcyB0byBheGVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxOSwgNTQsIDcxLCAwLjM1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oYWN0aXZlUHQueCwgYWN0aXZlUHQueSk7XG4gICAgY3R4LmxpbmVUbyhhY3RpdmVQdC54LCB5MSk7XG4gICAgY3R4Lm1vdmVUbyh4MCwgYWN0aXZlUHQueSk7XG4gICAgY3R4LmxpbmVUbyhhY3RpdmVQdC54LCBhY3RpdmVQdC55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFRhbmdlbnQgc2xvcGUgdmlzdWFsaXphdGlvbiB3aGVuIGVmZmljaWVudFxuICAgIGlmIChzdGF0ZS51dGlsaXphdGlvbiA+PSAwLjk3NSAmJiBzdGF0ZS5hbGxvY2F0aW9uID4gMC4wMyAmJiBzdGF0ZS5hbGxvY2F0aW9uIDwgMC45Nykge1xuICAgICAgY29uc3Qgc2xvcGVEYXRhID0gLXN0YXRlLm1hcmdpbmFsQ29zdEZvb2RQZXJCb2F0O1xuICAgICAgY29uc3QgZEJvYXRzID0gdGhpcy5kaXNwbGF5TWF4Qm9hdHMgKiAwLjExO1xuICAgICAgY29uc3QgcEEgPSB0aGlzLmRhdGFUb1BpeGVsKFxuICAgICAgICBzdGF0ZS5ib2F0cyAtIGRCb2F0cyxcbiAgICAgICAgc3RhdGUuZm9vZCAtIHNsb3BlRGF0YSAqIGRCb2F0c1xuICAgICAgKTtcbiAgICAgIGNvbnN0IHBCID0gdGhpcy5kYXRhVG9QaXhlbChcbiAgICAgICAgc3RhdGUuYm9hdHMgKyBkQm9hdHMsXG4gICAgICAgIHN0YXRlLmZvb2QgKyBzbG9wZURhdGEgKiBkQm9hdHNcbiAgICAgICk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjE3LCAxMTksIDYsIDAuNzIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwQS54LCBwQS55KTtcbiAgICAgIGN0eC5saW5lVG8ocEIueCwgcEIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBQb2ludCBIYW5kbGVcbiAgICBjb25zdCBkb3RDb2xvciA9XG4gICAgICBzdGF0ZS51dGlsaXphdGlvbiA+PSAwLjk3NVxuICAgICAgICA/IHN0YXRlLmdvbGRlbkZyb250aWVyXG4gICAgICAgICAgPyAnI2Y1OWUwYidcbiAgICAgICAgICA6ICcjMTk4NzU0J1xuICAgICAgICA6ICcjZDk3NzA2JztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBkb3RDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGFjdGl2ZVB0LngsIGFjdGl2ZVB0LnksIDcuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGRvdENvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGFjdGl2ZVB0LngsIGFjdGl2ZVB0LnksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFVuYXR0YWluYWJsZSBFeHRlcmlvciBQcm9iZSBQaW5cbiAgICBpZiAoc3RhdGUucHJvYmUgJiYgc3RhdGUucHJvYmUudGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBwcm9iZVB0ID0gdGhpcy5kYXRhVG9QaXhlbChzdGF0ZS5wcm9iZS5ib2F0cywgc3RhdGUucHJvYmUuZm9vZCk7XG4gICAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWluKHgxIC0gOCwgTWF0aC5tYXgoeDAgKyA4LCBwcm9iZVB0LngpKTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gTWF0aC5tYXgoeTAgKyA4LCBNYXRoLm1pbih5MSAtIDgsIHByb2JlUHQueSkpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNkNjQ1NDUnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRlMmUyJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGNsYW1wZWRYLCBjbGFtcGVkWSwgNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gWCBtYXJrXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGNsYW1wZWRYIC0gMy41LCBjbGFtcGVkWSAtIDMuNSk7XG4gICAgICBjdHgubGluZVRvKGNsYW1wZWRYICsgMy41LCBjbGFtcGVkWSArIDMuNSk7XG4gICAgICBjdHgubW92ZVRvKGNsYW1wZWRYICsgMy41LCBjbGFtcGVkWSAtIDMuNSk7XG4gICAgICBjdHgubGluZVRvKGNsYW1wZWRYIC0gMy41LCBjbGFtcGVkWSArIDMuNSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEVjb25vbXlTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFNsb3RDb29yZCB7XG4gIG54OiBudW1iZXI7IC8vIE5vcm1hbGl6ZWQgMC4uMSBpbnNpZGUgaXNsYW5kX2Rpb3JhbWEgaW1hZ2VcbiAgbnk6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFdvcmtlckFjdG9yIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGlkbGVUYWc6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICByb2xlOiAnZmFybScgfCAnYm9hdCcgfCAnaWRsZSc7XG4gIGhvbWVYOiBudW1iZXI7XG4gIGhvbWVZOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmNvbnN0IEZBUk1fU0xPVFM6IFNsb3RDb29yZFtdID0gW1xuICB7IG54OiAwLjI1LCBueTogMC4yNCwgc2NhbGU6IDAuMzQgfSxcbiAgeyBueDogMC4zMiwgbnk6IDAuMjcsIHNjYWxlOiAwLjM0IH0sXG4gIHsgbng6IDAuMjEsIG55OiAwLjMyLCBzY2FsZTogMC4zNiB9LFxuICB7IG54OiAwLjI5LCBueTogMC4zNSwgc2NhbGU6IDAuMzYgfSxcbiAgeyBueDogMC4zNywgbnk6IDAuMzYsIHNjYWxlOiAwLjM1IH0sXG4gIHsgbng6IDAuMjQsIG55OiAwLjQyLCBzY2FsZTogMC4zNyB9LFxuICB7IG54OiAwLjMzLCBueTogMC40NCwgc2NhbGU6IDAuMzcgfSxcbiAgeyBueDogMC40MSwgbnk6IDAuNDQsIHNjYWxlOiAwLjM1IH0sXG5dO1xuXG5jb25zdCBCT0FUX1NMT1RTOiBTbG90Q29vcmRbXSA9IFtcbiAgeyBueDogMC42Miwgbnk6IDAuNjQsIHNjYWxlOiAwLjM0IH0sXG4gIHsgbng6IDAuNzIsIG55OiAwLjY2LCBzY2FsZTogMC4zNSB9LFxuICB7IG54OiAwLjU2LCBueTogMC43NCwgc2NhbGU6IDAuMzYgfSxcbiAgeyBueDogMC42OCwgbnk6IDAuNzYsIHNjYWxlOiAwLjM3IH0sXG4gIHsgbng6IDAuNzksIG55OiAwLjczLCBzY2FsZTogMC4zNiB9LFxuICB7IG54OiAwLjQ4LCBueTogMC43OCwgc2NhbGU6IDAuMzUgfSxcbiAgeyBueDogMC44NSwgbnk6IDAuNjIsIHNjYWxlOiAwLjMyIH0sXG4gIHsgbng6IDAuNjMsIG55OiAwLjg0LCBzY2FsZTogMC4zOCB9LFxuXTtcblxuY29uc3QgU09MQVJfU0xPVFM6IFNsb3RDb29yZFtdID0gW1xuICB7IG54OiAwLjQ4LCBueTogMC4xOSwgc2NhbGU6IDAuMjkgfSxcbiAgeyBueDogMC41NSwgbnk6IDAuMjEsIHNjYWxlOiAwLjMgfSxcbiAgeyBueDogMC42MSwgbnk6IDAuMjQsIHNjYWxlOiAwLjI5IH0sXG4gIHsgbng6IDAuNTIsIG55OiAwLjI3LCBzY2FsZTogMC4zIH0sXG5dO1xuXG5jb25zdCBMVVhVUllfU0xPVFM6IFNsb3RDb29yZFtdID0gW1xuICB7IG54OiAwLjc0LCBueTogMC4zNCwgc2NhbGU6IDAuMzYgfSxcbiAgeyBueDogMC44Miwgbnk6IDAuMzksIHNjYWxlOiAwLjM1IH0sXG5dO1xuXG5jb25zdCBTSElQWUFSRF9TTE9UOiBTbG90Q29vcmQgPSB7IG54OiAwLjU0LCBueTogMC41OSwgc2NhbGU6IDAuNDQgfTtcblxuZXhwb3J0IGNsYXNzIERpb3JhbWFTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgaXNsYW5kQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgb2NlYW5HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXZlU3BhcmtsZXM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHBoYXNlOiBudW1iZXI7IGxlbjogbnVtYmVyIH1bXSA9IFtdO1xuICBwcml2YXRlIGZhcm1TcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIGJvYXRTcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHNvbGFyU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBsdXh1cnlTcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHNoaXB5YXJkU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHdvcmtlcnM6IFdvcmtlckFjdG9yW10gPSBbXTtcbiAgcHJpdmF0ZSBnb2xkZW5BdXJhITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBjbG91ZHM6IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlW10gPSBbXTtcblxuICBwcml2YXRlIGxhdGVzdFN0YXRlOiBFY29ub215U25hcHNob3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBpc2xhbmRSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiA4MDAsIGg6IDQwMCwgc2NhbGU6IDAuNSB9O1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdEaW9yYW1hU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFJlYWR5Q2FsbGJhY2soY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpc2xhbmRfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2lzbGFuZF9kaW9yYW1hLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3JvcF9wbG90JywgJ2Fzc2V0cy9zcHJpdGVzL2Nyb3BfcGxvdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Zpc2hpbmdfYm9hdCcsICdhc3NldHMvc3ByaXRlcy9maXNoaW5nX2JvYXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzb2xhcl9hcnJheScsICdhc3NldHMvc3ByaXRlcy9zb2xhcl9hcnJheS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoaXB5YXJkX2RvY2snLCAnYXNzZXRzL3Nwcml0ZXMvc2hpcHlhcmRfZG9jay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2x1eHVyeV92aWxsYScsICdhc3NldHMvc3ByaXRlcy9sdXh1cnlfdmlsbGEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpc2xhbmRlcicsICdhc3NldHMvc3ByaXRlcy9pc2xhbmRlci5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmZhcm1TcHJpdGVzID0gW107XG4gICAgdGhpcy5ib2F0U3ByaXRlcyA9IFtdO1xuICAgIHRoaXMuc29sYXJTcHJpdGVzID0gW107XG4gICAgdGhpcy5sdXh1cnlTcHJpdGVzID0gW107XG4gICAgdGhpcy53b3JrZXJzID0gW107XG4gICAgdGhpcy5jbG91ZHMgPSBbXTtcblxuICAgIC8vIFNwYXJrbGluZyBvY2VhbiBiYWNrZHJvcCBmaWxsXG4gICAgdGhpcy5vY2VhbkdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBzdW5saXQgZ29sZGVuIGV4cGFuc2lvbiBnbG93IGJlaGluZCBpc2xhbmRcbiAgICB0aGlzLmdvbGRlbkF1cmEgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCAyMjAsIDB4ZmZkNTRmLCAwKVxuICAgICAgLnNldERlcHRoKDEpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG5cbiAgICAvLyBNYWluIGNvYXN0YWwgaXNsYW5kIGRpb3JhbWEgYXJ0d29ya1xuICAgIHRoaXMuaXNsYW5kQmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaXNsYW5kX2JnJykuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBDcmVhdGUgd2F2ZSBzcGFya2xlc1xuICAgIHRoaXMud2F2ZVNwYXJrbGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLndhdmVTcGFya2xlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgbGVuOiAxMiArIE1hdGgucmFuZG9tKCkgKiAyMCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIENyZWF0ZSBmYXJtIGNyb3AgcGxvdHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IEZBUk1fU0xPVFMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Nyb3BfcGxvdCcpLnNldERlcHRoKDQgKyBpICogMC4wNSk7XG4gICAgICB0aGlzLmZhcm1TcHJpdGVzLnB1c2goc3ApO1xuICAgIH1cblxuICAgIC8vIENyZWF0ZSBzb2xhciBhcnJheXMgb24gdGhlIHJvY2t5IHJpZGdlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBTT0xBUl9TTE9UUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc29sYXJfYXJyYXknKS5zZXREZXB0aCg1ICsgaSAqIDAuMDUpO1xuICAgICAgdGhpcy5zb2xhclNwcml0ZXMucHVzaChzcCk7XG4gICAgfVxuXG4gICAgLy8gQ3JlYXRlIGx1eHVyeSBhcnRpc2FuIHBhdmlsaW9ucyBvbiB0aGUgZWFzdGVybiBtZWFkb3dcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IExVWFVSWV9TTE9UUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2x1eHVyeV92aWxsYScpXG4gICAgICAgIC5zZXREZXB0aCg2ICsgaSAqIDAuMDUpXG4gICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMubHV4dXJ5U3ByaXRlcy5wdXNoKHNwKTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgc2hpcHlhcmQgZG9jayBpbiB0aGUgY292ZVxuICAgIHRoaXMuc2hpcHlhcmRTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzaGlweWFyZF9kb2NrJylcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIC8vIENyZWF0ZSBmaXNoaW5nIGJvYXRzIGluIHRoZSBoYXJib3Igd2F0ZXJcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IEJPQVRfU0xPVFMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Zpc2hpbmdfYm9hdCcpLnNldERlcHRoKDggKyBpICogMC4wNSk7XG4gICAgICB0aGlzLmJvYXRTcHJpdGVzLnB1c2goc3ApO1xuICAgIH1cblxuICAgIC8vIENyZWF0ZSB0aW55IGFuaW1hdGVkIGlzbGFuZGVyIHdvcmtlcnNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDc7IGkrKykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2lzbGFuZGVyJylcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuODgpXG4gICAgICAgIC5zZXREZXB0aCgxMCArIGkgKiAwLjA1KTtcbiAgICAgIGNvbnN0IGlkbGVUYWcgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnWnp6Jywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmYzYzQnLFxuICAgICAgICAgIHN0cm9rZTogJyMwYjRmNmMnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy53b3JrZXJzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IHNwLFxuICAgICAgICBpZGxlVGFnLFxuICAgICAgICByb2xlOiBpIDwgNCA/ICdmYXJtJyA6ICdib2F0JyxcbiAgICAgICAgaG9tZVg6IDAsXG4gICAgICAgIGhvbWVZOiAwLFxuICAgICAgICBwaGFzZTogaSAqIDEuMTUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTb2Z0IHN1bmxpdCBkcmlmdGluZyBjbG91ZHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuYWRkXG4gICAgICAgIC5lbGxpcHNlKFxuICAgICAgICAgIDEwMCArIGkgKiAyNjAsXG4gICAgICAgICAgNzAgKyBpICogNDgsXG4gICAgICAgICAgMTMwICsgaSAqIDI0LFxuICAgICAgICAgIDM2LFxuICAgICAgICAgIDB4ZmZmZmZmLFxuICAgICAgICAgIDAuMjJcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoMTQpO1xuICAgICAgdGhpcy5jbG91ZHMucHVzaChjKTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dERpb3JhbWEodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5sYXRlc3RTdGF0ZSkge1xuICAgICAgdGhpcy5zeW5jRWNvbm9teSh0aGlzLmxhdGVzdFN0YXRlKTtcbiAgICB9XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0RGlvcmFtYShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgaXNsYW5kUG9pbnQobng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuaXNsYW5kUmVjdC54ICsgKG54IC0gMC41KSAqIHRoaXMuaXNsYW5kUmVjdC53LFxuICAgICAgeTogdGhpcy5pc2xhbmRSZWN0LnkgKyAobnkgLSAwLjUpICogdGhpcy5pc2xhbmRSZWN0LmgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0RGlvcmFtYSh2dzogbnVtYmVyLCB2aDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHZ3IDw9IDcyMCAmJiB2aCA+IHZ3O1xuICAgIGNvbnN0IGlzVGl0bGUgPSAhdGhpcy5sYXRlc3RTdGF0ZSB8fCB0aGlzLmxhdGVzdFN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcblxuICAgIC8vIEZyYW1lIGlzbGFuZCBuaWNlbHkgaW4gbGVmdCBoYWxmIGR1cmluZyBnYW1lcGxheSAob3IgZnVsbCBjZW50ZXIgb24gdGl0bGUgc2NyZWVuKVxuICAgIGNvbnN0IHBhbmVsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHBmLXBhbmVsJyk7XG4gICAgY29uc3QgcGFuZWxXID1cbiAgICAgICFpc1RpdGxlICYmICFpc1BvcnRyYWl0ICYmIHBhbmVsRWxcbiAgICAgICAgPyBNYXRoLm1heCgzMzAsIHBhbmVsRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGggKyAyMClcbiAgICAgICAgOiBNYXRoLm1pbig0NzIsIE1hdGgubWF4KDM1MCwgdncgKiAwLjQpKTtcbiAgICBjb25zdCBhdmFpbFcgPSBpc1RpdGxlXG4gICAgICA/IHZ3ICogMC45NlxuICAgICAgOiBpc1BvcnRyYWl0XG4gICAgICAgID8gdncgKiAwLjk4XG4gICAgICAgIDogTWF0aC5tYXgoMjYwLCB2dyAtIHBhbmVsVyk7XG4gICAgY29uc3QgYXZhaWxIID0gaXNUaXRsZVxuICAgICAgPyB2aCAqIDAuOTJcbiAgICAgIDogaXNQb3J0cmFpdFxuICAgICAgICA/IHZoICogMC40NFxuICAgICAgICA6IHZoICogMC44ODtcblxuICAgIGNvbnN0IGltZ1cgPSAyMDQ4O1xuICAgIGNvbnN0IGltZ0ggPSAxMDI0O1xuICAgIGNvbnN0IHNjYWxlTXVsdCA9IGlzVGl0bGUgPyAxLjA0IDogaXNQb3J0cmFpdCA/IDEuMDIgOiAwLjk0O1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4oYXZhaWxXIC8gaW1nVywgYXZhaWxIIC8gaW1nSCkgKiBzY2FsZU11bHQ7XG4gICAgY29uc3QgY3ggPSBpc1RpdGxlID8gdncgKiAwLjUgOiBpc1BvcnRyYWl0ID8gdncgKiAwLjUgOiBhdmFpbFcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBpc1RpdGxlID8gdmggKiAwLjUyIDogaXNQb3J0cmFpdCA/IHZoICogMC4yNCA6IHZoICogMC41MztcblxuICAgIHRoaXMuaXNsYW5kUmVjdCA9IHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICB3OiBpbWdXICogc2NhbGUsXG4gICAgICBoOiBpbWdIICogc2NhbGUsXG4gICAgICBzY2FsZSxcbiAgICB9O1xuXG4gICAgdGhpcy5pc2xhbmRCZy5zZXRQb3NpdGlvbihjeCwgY3kpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB0aGlzLmdvbGRlbkF1cmEuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRSYWRpdXModGhpcy5pc2xhbmRSZWN0LncgKiAwLjQ2KTtcblxuICAgIGNvbnN0IHNwcml0ZVNjYWxlVW5pdCA9IHNjYWxlICogMS4xNTtcblxuICAgIEZBUk1fU0xPVFMuZm9yRWFjaCgoc2xvdCwgaSkgPT4ge1xuICAgICAgY29uc3QgcCA9IHRoaXMuaXNsYW5kUG9pbnQoc2xvdC5ueCwgc2xvdC5ueSk7XG4gICAgICB0aGlzLmZhcm1TcHJpdGVzW2ldLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXRTY2FsZShzbG90LnNjYWxlICogc3ByaXRlU2NhbGVVbml0KTtcbiAgICB9KTtcblxuICAgIFNPTEFSX1NMT1RTLmZvckVhY2goKHNsb3QsIGkpID0+IHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmlzbGFuZFBvaW50KHNsb3QubngsIHNsb3QubnkpO1xuICAgICAgdGhpcy5zb2xhclNwcml0ZXNbaV0uc2V0UG9zaXRpb24ocC54LCBwLnkpLnNldFNjYWxlKHNsb3Quc2NhbGUgKiBzcHJpdGVTY2FsZVVuaXQpO1xuICAgIH0pO1xuXG4gICAgTFVYVVJZX1NMT1RTLmZvckVhY2goKHNsb3QsIGkpID0+IHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmlzbGFuZFBvaW50KHNsb3QubngsIHNsb3QubnkpO1xuICAgICAgdGhpcy5sdXh1cnlTcHJpdGVzW2ldLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXRTY2FsZShzbG90LnNjYWxlICogc3ByaXRlU2NhbGVVbml0KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGRvY2tQID0gdGhpcy5pc2xhbmRQb2ludChTSElQWUFSRF9TTE9ULm54LCBTSElQWUFSRF9TTE9ULm55KTtcbiAgICB0aGlzLnNoaXB5YXJkU3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24oZG9ja1AueCwgZG9ja1AueSlcbiAgICAgIC5zZXRTY2FsZShTSElQWUFSRF9TTE9ULnNjYWxlICogc3ByaXRlU2NhbGVVbml0KTtcblxuICAgIEJPQVRfU0xPVFMuZm9yRWFjaCgoc2xvdCwgaSkgPT4ge1xuICAgICAgY29uc3QgcCA9IHRoaXMuaXNsYW5kUG9pbnQoc2xvdC5ueCwgc2xvdC5ueSk7XG4gICAgICB0aGlzLmJvYXRTcHJpdGVzW2ldLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXRTY2FsZShzbG90LnNjYWxlICogc3ByaXRlU2NhbGVVbml0KTtcbiAgICB9KTtcblxuICAgIHRoaXMud29ya2Vycy5mb3JFYWNoKCh3KSA9PiB7XG4gICAgICB3LnNwcml0ZS5zZXRTY2FsZSgwLjI0ICogc3ByaXRlU2NhbGVVbml0KTtcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLmxhdGVzdFN0YXRlKSB7XG4gICAgICB0aGlzLmFzc2lnbldvcmtlckhvbWVzKHRoaXMubGF0ZXN0U3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jRWNvbm9teShzdGF0ZTogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3Qgc2NyZWVuQ2hhbmdlZCA9XG4gICAgICAhdGhpcy5sYXRlc3RTdGF0ZSB8fCB0aGlzLmxhdGVzdFN0YXRlLnNjcmVlbiAhPT0gc3RhdGUuc2NyZWVuO1xuICAgIHRoaXMubGF0ZXN0U3RhdGUgPSBzdGF0ZTtcbiAgICBpZiAoIXRoaXMuaXNsYW5kQmcpIHJldHVybjtcblxuICAgIGlmIChzY3JlZW5DaGFuZ2VkKSB7XG4gICAgICB0aGlzLmxheW91dERpb3JhbWEodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFNjYWxlIHZpc2libGUgY3JvcCBwbG90cyB3aXRoIGN1cnJlbnQgZm9vZCBvdXRwdXRcbiAgICBjb25zdCBmb29kUmF0aW8gPSBNYXRoLm1pbigxLCBzdGF0ZS5mb29kIC8gTWF0aC5tYXgoMSwgc3RhdGUubWF4Rm9vZCkpO1xuICAgIGNvbnN0IGFjdGl2ZUZhcm1zID1cbiAgICAgIHN0YXRlLmZvb2QgPCAxID8gMCA6IE1hdGgubWF4KDEsIE1hdGgucm91bmQoZm9vZFJhdGlvICogRkFSTV9TTE9UUy5sZW5ndGgpKTtcbiAgICB0aGlzLmZhcm1TcHJpdGVzLmZvckVhY2goKHNwLCBpKSA9PiB7XG4gICAgICBjb25zdCB2aXNpYmxlID0gaSA8IGFjdGl2ZUZhcm1zO1xuICAgICAgc3Auc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICAgIGlmICh2aXNpYmxlKSB7XG4gICAgICAgIHNwLnNldEFscGhhKHN0YXRlLnV0aWxpemF0aW9uIDwgMC45NyA/IDAuODUgOiAxKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNjYWxlIHZpc2libGUgYm9hdHMgd2l0aCBjdXJyZW50IGJvYXQgb3V0cHV0XG4gICAgY29uc3QgYm9hdFJhdGlvID0gTWF0aC5taW4oMSwgc3RhdGUuYm9hdHMgLyBNYXRoLm1heCgxLCBzdGF0ZS5tYXhCb2F0cykpO1xuICAgIGNvbnN0IGFjdGl2ZUJvYXRzID1cbiAgICAgIHN0YXRlLmJvYXRzIDwgMC4zID8gMCA6IE1hdGgubWF4KDEsIE1hdGgucm91bmQoYm9hdFJhdGlvICogQk9BVF9TTE9UUy5sZW5ndGgpKTtcbiAgICB0aGlzLmJvYXRTcHJpdGVzLmZvckVhY2goKHNwLCBpKSA9PiB7XG4gICAgICBzcC5zZXRWaXNpYmxlKGkgPCBhY3RpdmVCb2F0cyk7XG4gICAgfSk7XG5cbiAgICAvLyBTb2xhciBwYW5lbHMgc2NhbGUgd2l0aCB1dGlsaXphdGlvbiAmIHRlY2ggdXBncmFkZXNcbiAgICBjb25zdCBvd25lZFRlY2hzID0gc3RhdGUudGVjaHMuZmlsdGVyKCh0KSA9PiB0Lm93bmVkKS5sZW5ndGg7XG4gICAgY29uc3QgYWN0aXZlU29sYXJzID0gTWF0aC5taW4oU09MQVJfU0xPVFMubGVuZ3RoLCAyICsgTWF0aC5jZWlsKG93bmVkVGVjaHMgKiAwLjYpKTtcbiAgICB0aGlzLnNvbGFyU3ByaXRlcy5mb3JFYWNoKChzcCwgaSkgPT4ge1xuICAgICAgc3Auc2V0VmlzaWJsZShpIDwgYWN0aXZlU29sYXJzKTtcbiAgICAgIHNwLnNldEFscGhhKHN0YXRlLnNob2NrTXVsdCA8IDEgPyAwLjY1IDogMSk7XG4gICAgfSk7XG5cbiAgICAvLyBMdXh1cnkgYXJ0aXNhbiBwYXZpbGlvbnNcbiAgICB0aGlzLmx1eHVyeVNwcml0ZXMuZm9yRWFjaCgoc3ApID0+IHtcbiAgICAgIHNwLnNldFZpc2libGUoc3RhdGUubHV4dXJ5VW5sb2NrZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gR29sZGVuIGZyb250aWVyIGF1cmFcbiAgICB0aGlzLmdvbGRlbkF1cmEuc2V0RmlsbFN0eWxlKFxuICAgICAgMHhmZmQ1NGYsXG4gICAgICBzdGF0ZS5nb2xkZW5Gcm9udGllciA/IDAuMTQgOiAwXG4gICAgKTtcblxuICAgIHRoaXMuYXNzaWduV29ya2VySG9tZXMoc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3NpZ25Xb3JrZXJIb21lcyhzdGF0ZTogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLndvcmtlcnMubGVuZ3RoO1xuICAgIGNvbnN0IGFjdGl2ZUNvdW50ID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCh0b3RhbCAqIHN0YXRlLnV0aWxpemF0aW9uKSk7XG4gICAgY29uc3QgYm9hdFdvcmtlcnMgPSBNYXRoLnJvdW5kKGFjdGl2ZUNvdW50ICogc3RhdGUuYWxsb2NhdGlvbik7XG4gICAgY29uc3QgZmFybVdvcmtlcnMgPSBhY3RpdmVDb3VudCAtIGJvYXRXb3JrZXJzO1xuXG4gICAgbGV0IGlkbGVJZHggPSAwO1xuICAgIHRoaXMud29ya2Vycy5mb3JFYWNoKCh3LCBpZHgpID0+IHtcbiAgICAgIGlmIChpZHggPCBmYXJtV29ya2Vycykge1xuICAgICAgICB3LnJvbGUgPSAnZmFybSc7XG4gICAgICAgIGNvbnN0IHNsb3QgPSBGQVJNX1NMT1RTW2lkeCAlIEZBUk1fU0xPVFMubGVuZ3RoXTtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuaXNsYW5kUG9pbnQoc2xvdC5ueCArIDAuMDIsIHNsb3QubnkgKyAwLjAzKTtcbiAgICAgICAgdy5ob21lWCA9IHAueDtcbiAgICAgICAgdy5ob21lWSA9IHAueTtcbiAgICAgICAgdy5pZGxlVGFnLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfSBlbHNlIGlmIChpZHggPCBmYXJtV29ya2VycyArIGJvYXRXb3JrZXJzKSB7XG4gICAgICAgIHcucm9sZSA9ICdib2F0JztcbiAgICAgICAgY29uc3QgYm9hdElkeCA9IGlkeCAtIGZhcm1Xb3JrZXJzO1xuICAgICAgICBjb25zdCBwID0gdGhpcy5pc2xhbmRQb2ludChcbiAgICAgICAgICBTSElQWUFSRF9TTE9ULm54IC0gMC4wNSArIChib2F0SWR4ICUgNCkgKiAwLjAzOCxcbiAgICAgICAgICBTSElQWUFSRF9TTE9ULm55ICsgMC4wMSArIE1hdGguZmxvb3IoYm9hdElkeCAvIDQpICogMC4wM1xuICAgICAgICApO1xuICAgICAgICB3LmhvbWVYID0gcC54O1xuICAgICAgICB3LmhvbWVZID0gcC55O1xuICAgICAgICB3LmlkbGVUYWcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB3LnJvbGUgPSAnaWRsZSc7XG4gICAgICAgIC8vIFJlc3RpbmcgYWxvbmcgdGhlIHNhbmR5IGNvdmUgYmVhY2ggd2l0aG91dCBvdmVybGFwcGluZ1xuICAgICAgICBjb25zdCBwID0gdGhpcy5pc2xhbmRQb2ludChcbiAgICAgICAgICAwLjM0ICsgaWRsZUlkeCAqIDAuMDU1LFxuICAgICAgICAgIDAuNTYgKyAoaWRsZUlkeCAlIDIpICogMC4wM1xuICAgICAgICApO1xuICAgICAgICBpZGxlSWR4Kys7XG4gICAgICAgIHcuaG9tZVggPSBwLng7XG4gICAgICAgIHcuaG9tZVkgPSBwLnk7XG4gICAgICAgIHcuaWRsZVRhZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJFeHBhbnNpb25WZngobGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc2xhbmRCZykgcmV0dXJuO1xuICAgIGNvbnN0IHsgeCwgeSwgdyB9ID0gdGhpcy5pc2xhbmRSZWN0O1xuICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSh4LCB5LCB3ICogMC4xOCwgMHhmZmQ1NGYsIDAuMClcbiAgICAgIC5zZXRTdHJva2VTdHlsZSg1LCAweGZmZTA2NiwgMC45NSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgIHNjYWxlOiAyLjYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA5NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGJhbm5lciA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5IC0gdGhpcy5pc2xhbmRSZWN0LmggKiAwLjIsIGBcdTI3MjggJHtsYWJlbH1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzI2cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmY5ZDYnLFxuICAgICAgICBzdHJva2U6ICcjMGI0ZjZjJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDIyKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBiYW5uZXIsXG4gICAgICB5OiBiYW5uZXIueSAtIDQyLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMTQ1MCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gYmFubmVyLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkN5Y2xlUG9wdXAocnBFYXJuZWQ6IG51bWJlciwgaXNFZmZpY2llbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaXNsYW5kQmcgfHwgIXRoaXMubGF0ZXN0U3RhdGUgfHwgdGhpcy5sYXRlc3RTdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwID0gdGhpcy5pc2xhbmRQb2ludCgwLjUsIDAuMzYpO1xuICAgIGNvbnN0IHRleHQgPSBpc0VmZmljaWVudCA/IGArJHtycEVhcm5lZH0gUlAgXHUyNjA1YCA6IGArJHtycEVhcm5lZH0gUlBgO1xuICAgIGNvbnN0IGNvbG9yID0gaXNFZmZpY2llbnQgPyAnI2ZmZTM4MicgOiAnI2Q3ZWZmNyc7XG4gICAgY29uc3QgcG9wdXAgPSB0aGlzLmFkZFxuICAgICAgLnRleHQocC54LCBwLnksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwYjRmNmMnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjEpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHBvcHVwLFxuICAgICAgeTogcG9wdXAueSAtIDM2LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMTA1MCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcG9wdXAuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIERyYXcgb2NlYW4gZ3JhZGllbnQgJiBhbmltYXRlZCBzcGFya2xlc1xuICAgIGNvbnN0IHZ3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCB2aCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIHRoaXMub2NlYW5HcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMub2NlYW5HcmFwaGljcy5maWxsR3JhZGllbnRTdHlsZSgweDE2OTJiMywgMHgxNjkyYjMsIDB4MGQ2ZjhlLCAweDBkNmY4ZSwgMSk7XG4gICAgdGhpcy5vY2VhbkdyYXBoaWNzLmZpbGxSZWN0KDAsIDAsIHZ3LCB2aCk7XG5cbiAgICB0aGlzLm9jZWFuR3JhcGhpY3MubGluZVN0eWxlKDIsIDB4Y2ZmNWZmLCAwLjMyKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy53YXZlU3BhcmtsZXMpIHtcbiAgICAgIGNvbnN0IHN4ID0gKChzLnggKiB2dyArIHRoaXMuZWxhcHNlZCAqIDEwKSAlICh2dyArIDQwKSkgLSAyMDtcbiAgICAgIGNvbnN0IHN5ID0gcy55ICogdmg7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMiArIHMucGhhc2UpO1xuICAgICAgdGhpcy5vY2VhbkdyYXBoaWNzLmxpbmVTdHlsZSgyLCAweGUyZmJmZiwgMC4xNCArIHB1bHNlICogMC4yOCk7XG4gICAgICB0aGlzLm9jZWFuR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLm9jZWFuR3JhcGhpY3MubW92ZVRvKHN4LCBzeSk7XG4gICAgICB0aGlzLm9jZWFuR3JhcGhpY3MubGluZVRvKHN4ICsgcy5sZW4sIHN5KTtcbiAgICAgIHRoaXMub2NlYW5HcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gR2VudGxlIGJvYXQgYm9iYmluZ1xuICAgIEJPQVRfU0xPVFMuZm9yRWFjaCgoc2xvdCwgaSkgPT4ge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmJvYXRTcHJpdGVzW2ldO1xuICAgICAgaWYgKCFzcC52aXNpYmxlKSByZXR1cm47XG4gICAgICBjb25zdCBiYXNlID0gdGhpcy5pc2xhbmRQb2ludChzbG90Lm54LCBzbG90Lm55KTtcbiAgICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQgKyBpICogMS4xKSAqIDMuNTtcbiAgICAgIGNvbnN0IGRyaWZ0WCA9IE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDEuMSArIGkgKiAwLjgpICogNDtcbiAgICAgIHNwLnNldFBvc2l0aW9uKGJhc2UueCArIGRyaWZ0WCwgYmFzZS55ICsgYm9iWSk7XG4gICAgICBzcC5zZXRBbmdsZShNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEgKyBpKSAqIDIuNSk7XG4gICAgfSk7XG5cbiAgICAvLyBHZW50bGUgd29ya2VyIG1vdmVtZW50ICYgaWRsZSBidWJibGVzXG4gICAgZm9yIChjb25zdCB3IG9mIHRoaXMud29ya2Vycykge1xuICAgICAgaWYgKHcucm9sZSA9PT0gJ2lkbGUnKSB7XG4gICAgICAgIHcuc3ByaXRlLnNldFBvc2l0aW9uKHcuaG9tZVgsIHcuaG9tZVkpO1xuICAgICAgICB3LnNwcml0ZS5zZXRBbmdsZSgwKTtcbiAgICAgICAgdy5pZGxlVGFnLnNldFBvc2l0aW9uKFxuICAgICAgICAgIHcuaG9tZVggKyA0LFxuICAgICAgICAgIHcuaG9tZVkgLSAyNiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMgKyB3LnBoYXNlKSAqIDNcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHdhbGtYID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS45ICsgdy5waGFzZSkgKiA5O1xuICAgICAgICBjb25zdCBob3BZID0gTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNS4yICsgdy5waGFzZSkpICogLTMuNTtcbiAgICAgICAgdy5zcHJpdGUuc2V0UG9zaXRpb24ody5ob21lWCArIHdhbGtYLCB3LmhvbWVZICsgaG9wWSk7XG4gICAgICAgIHcuc3ByaXRlLnNldEZsaXBYKE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDEuOSArIHcucGhhc2UpIDwgMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJpZnRpbmcgY2xvdWRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNsb3Vkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2xvdWRzW2ldO1xuICAgICAgYy54ICs9ICgxMiArIGkgKiA1KSAqIGR0O1xuICAgICAgaWYgKGMueCA+IHZ3ICsgMTIwKSBjLnggPSAtMTIwO1xuICAgIH1cblxuICAgIC8vIFB1bHNlIGdvbGRlbiBhdXJhIGlmIGV4cGFuZGVkXG4gICAgaWYgKHRoaXMubGF0ZXN0U3RhdGU/LmdvbGRlbkZyb250aWVyKSB7XG4gICAgICBjb25zdCBhID0gMC4xMSArIDAuMDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpO1xuICAgICAgdGhpcy5nb2xkZW5BdXJhLnNldEZpbGxTdHlsZSgweGZmZDU0ZiwgYSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgRWNvbm9teVNuYXBzaG90LCBJc2xhbmRFdmVudCwgVGVjaFVwZ3JhZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25TbGlkZXJJbnB1dDogKHU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TbmFwVG9DdXJ2ZTogKCkgPT4gdm9pZDtcbiAgb25CdXlUZWNoOiAoaWQ6IFRlY2hVcGdyYWRlWydpZCddKSA9PiB2b2lkO1xuICBvbkV2ZW50Q2hvaWNlOiAoZWZmZWN0SWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFVJQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMYXllcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNuYXA6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcblxuICBwcml2YXRlIGh1ZFRpZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRScDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ3ljbGVMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ3ljbGVGaWxsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGRlbWFuZFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZW1hbmRTdGF0dXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlbWFuZERlc2M6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdHVzQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpYWdTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlhZ1RleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEZvb2Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEJvYXRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxNb2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFV0aWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdGVjaEdyaWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRlY2hCdXR0b25zID0gbmV3IE1hcDxUZWNoVXBncmFkZVsnaWQnXSwgSFRNTEJ1dHRvbkVsZW1lbnQ+KCk7XG5cbiAgcHJpdmF0ZSBldmVudE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBldmVudFRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZlbnRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZlbnREZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBldmVudENob2ljZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVkRXZlbnRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSB2aWN0b3J5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZpY3RvcnlEZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5odWRMYXllciA9IHRoaXMuZWwoJ2h1ZC1sYXllcicpO1xuICAgIHRoaXMuYnRuU3RhcnQgPSB0aGlzLmVsKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLmVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuU25hcCA9IHRoaXMuZWwoJ2J0bi1zbmFwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zbGlkZXIgPSB0aGlzLmVsKCdhbGxvYy1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuXG4gICAgdGhpcy5odWRUaWVyID0gdGhpcy5lbCgnaHVkLXRpZXInKTtcbiAgICB0aGlzLmh1ZFNjb3JlID0gdGhpcy5lbCgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5odWRScCA9IHRoaXMuZWwoJ2h1ZC1ycCcpO1xuICAgIHRoaXMuaHVkQ3ljbGVMYWJlbCA9IHRoaXMuZWwoJ2h1ZC1jeWNsZS1sYWJlbCcpO1xuICAgIHRoaXMuaHVkQ3ljbGVGaWxsID0gdGhpcy5lbCgnaHVkLWN5Y2xlLWZpbGwnKTtcblxuICAgIHRoaXMuZGVtYW5kVGl0bGUgPSB0aGlzLmVsKCdkZW1hbmQtdGl0bGUnKTtcbiAgICB0aGlzLmRlbWFuZFN0YXR1cyA9IHRoaXMuZWwoJ2RlbWFuZC1zdGF0dXMnKTtcbiAgICB0aGlzLmRlbWFuZERlc2MgPSB0aGlzLmVsKCdkZW1hbmQtZGVzYycpO1xuXG4gICAgdGhpcy5zdGF0dXNCYWRnZSA9IHRoaXMuZWwoJ3N0YXR1cy1iYWRnZScpO1xuICAgIHRoaXMuZGlhZ1N0cmlwID0gdGhpcy5lbCgnZGlhZy1zdHJpcCcpO1xuICAgIHRoaXMuZGlhZ1RleHQgPSB0aGlzLmVsKCdkaWFnLXRleHQnKTtcbiAgICB0aGlzLnZhbEZvb2QgPSB0aGlzLmVsKCd2YWwtZm9vZCcpO1xuICAgIHRoaXMudmFsQm9hdHMgPSB0aGlzLmVsKCd2YWwtYm9hdHMnKTtcbiAgICB0aGlzLnZhbE1vYyA9IHRoaXMuZWwoJ3ZhbC1tb2MnKTtcbiAgICB0aGlzLnZhbFV0aWwgPSB0aGlzLmVsKCd2YWwtdXRpbCcpO1xuXG4gICAgdGhpcy50ZWNoR3JpZCA9IHRoaXMuZWwoJ3RlY2gtZ3JpZCcpO1xuXG4gICAgdGhpcy5ldmVudE1vZGFsID0gdGhpcy5lbCgnZXZlbnQtbW9kYWwnKTtcbiAgICB0aGlzLmV2ZW50VGFnID0gdGhpcy5lbCgnZXZlbnQtdGFnJyk7XG4gICAgdGhpcy5ldmVudFRpdGxlID0gdGhpcy5lbCgnZXZlbnQtdGl0bGUnKTtcbiAgICB0aGlzLmV2ZW50RGVzYyA9IHRoaXMuZWwoJ2V2ZW50LWRlc2MnKTtcbiAgICB0aGlzLmV2ZW50Q2hvaWNlcyA9IHRoaXMuZWwoJ2V2ZW50LWNob2ljZXMnKTtcblxuICAgIHRoaXMudmljdG9yeU1vZGFsID0gdGhpcy5lbCgndmljdG9yeS1tb2RhbCcpO1xuICAgIHRoaXMudmljdG9yeURlc2MgPSB0aGlzLmVsKCd2aWN0b3J5LWRlc2MnKTtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlID0gdGhpcy5lbCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXN0YXJ0ID0gdGhpcy5lbCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbChpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IG5vZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFub2RlKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIG5vZGU7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLmJ0blNuYXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblNuYXBUb0N1cnZlKCkpO1xuXG4gICAgdGhpcy5zbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB1ID0gcGFyc2VGbG9hdCh0aGlzLnNsaWRlci52YWx1ZSkgLyAxMDA7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNsaWRlcklucHV0KHUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudmljdG9yeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZEljb24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUuaW5uZXJIVE1MID0gbXV0ZWRcbiAgICAgID8gJzxzdmcgd2lkdGg9XCIyMFwiIGhlaWdodD1cIjIwXCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI2ZmZDg2NlwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiPjwvcG9seWdvbj48bGluZSB4MT1cIjIzXCIgeTE9XCI5XCIgeDI9XCIxN1wiIHkyPVwiMTVcIj48L2xpbmU+PGxpbmUgeDE9XCIxN1wiIHkxPVwiOVwiIHgyPVwiMjNcIiB5Mj1cIjE1XCI+PC9saW5lPjwvc3ZnPidcbiAgICAgIDogJzxzdmcgd2lkdGg9XCIyMFwiIGhlaWdodD1cIjIwXCIgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBvbHlnb24gcG9pbnRzPVwiMTEgNSA2IDkgMiA5IDIgMTUgNiAxNSAxMSAxOSAxMSA1XCI+PC9wb2x5Z29uPjxwYXRoIGQ9XCJNMTUuNTQgOC40NmE1IDUgMCAwIDEgMCA3LjA3XCI+PC9wYXRoPjxwYXRoIGQ9XCJNMTkuMDcgNC45M2ExMCAxMCAwIDAgMSAwIDE0LjE0XCI+PC9wYXRoPjwvc3ZnPic7XG4gIH1cblxuICBwdWJsaWMgc2hvd1ZpY3Rvcnkoc3RhdGU6IEVjb25vbXlTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMudmljdG9yeURlc2MudGV4dENvbnRlbnQgPSBgWW91IHVubG9ja2VkIGV2ZXJ5IFRlY2ggU2hpZnQsIGV4cGFuZGVkIHlvdXIgaXNsYW5kIFBQRiB0byAke01hdGgucm91bmQoc3RhdGUubWF4Rm9vZCl9dCBGb29kICYgJHtNYXRoLnJvdW5kKHN0YXRlLm1heEJvYXRzKX0gQm9hdHMsIGFuZCByZWFjaGVkICR7c3RhdGUuc2NvcmV9IFByb3NwZXJpdHkgU2NvcmUhYDtcbiAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlVGVjaEJ1dHRvbnModGVjaHM6IFRlY2hVcGdyYWRlW10pOiB2b2lkIHtcbiAgICBpZiAodGhpcy50ZWNoQnV0dG9ucy5zaXplID4gMCkgcmV0dXJuO1xuICAgIHRoaXMudGVjaEdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCB0IG9mIHRlY2hzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3RlY2gtYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZWNoLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVjaC1uYW1lXCI+JHt0Lm5hbWV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVjaC1jb3N0XCI+JHt0LmNvc3R9IFJQPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRlY2gtZWZmZWN0XCI+JHt0LmVmZmVjdFRleHR9PC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25CdXlUZWNoKHQuaWQpKTtcbiAgICAgIHRoaXMudGVjaEdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMudGVjaEJ1dHRvbnMuc2V0KHQuaWQsIGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFdmVudE1vZGFsKGV2OiBJc2xhbmRFdmVudCB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIWV2KSB7XG4gICAgICB0aGlzLmV2ZW50TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnJlbmRlcmVkRXZlbnRJZCA9PT0gZXYuaWQpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlcmVkRXZlbnRJZCA9IGV2LmlkO1xuXG4gICAgdGhpcy5ldmVudFRhZy50ZXh0Q29udGVudCA9IGV2LnRhZztcbiAgICB0aGlzLmV2ZW50VGl0bGUudGV4dENvbnRlbnQgPSBldi50aXRsZTtcbiAgICB0aGlzLmV2ZW50RGVzYy50ZXh0Q29udGVudCA9IGV2LmRlc2NyaXB0aW9uO1xuICAgIHRoaXMuZXZlbnRDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIGV2LmNob2ljZXMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtjLmxhYmVsfTwvc3Ryb25nPjxzcGFuPiR7Yy5kZXRhaWx9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkV2ZW50Q2hvaWNlKGMuZWZmZWN0SWQpKTtcbiAgICAgIHRoaXMuZXZlbnRDaG9pY2VzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5ldmVudE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogRWNvbm9teVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcblxuICAgIHRoaXMuaHVkVGllci50ZXh0Q29udGVudCA9IHN0YXRlLnRpZXJOYW1lO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBzdGF0ZS5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuaHVkUnAudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5yZXNlYXJjaFBvaW50c30gUlBgO1xuICAgIHRoaXMuaHVkQ3ljbGVMYWJlbC50ZXh0Q29udGVudCA9IGBDeWNsZSAke3N0YXRlLmN5Y2xlfWA7XG4gICAgdGhpcy5odWRDeWNsZUZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmN5Y2xlUHJvZ3Jlc3MgKiAxMDApfSVgO1xuXG4gICAgLy8gRGVtYW5kIGdvYWwgc3RyaXBcbiAgICB0aGlzLmRlbWFuZFRpdGxlLnRleHRDb250ZW50ID0gc3RhdGUuZGVtYW5kLnRpdGxlO1xuICAgIHRoaXMuZGVtYW5kRGVzYy50ZXh0Q29udGVudCA9IHN0YXRlLmRlbWFuZC5kZXNjcmlwdGlvbjtcbiAgICB0aGlzLmRlbWFuZFN0YXR1cy50ZXh0Q29udGVudCA9IHN0YXRlLmRlbWFuZE1ldCA/ICdNRVQgKzMwJScgOiAnVEFSR0VUJztcbiAgICB0aGlzLmRlbWFuZFN0YXR1cy5jbGFzc0xpc3QudG9nZ2xlKCdtZXQnLCBzdGF0ZS5kZW1hbmRNZXQpO1xuXG4gICAgLy8gQ2xhc3NpZmljYXRpb24gYmFkZ2UgJiBkaWFnbm9zdGljIHN0cmlwXG4gICAgY29uc3QgY2xzID0gc3RhdGUuY2xhc3NpZmljYXRpb247XG4gICAgdGhpcy5zdGF0dXNCYWRnZS5jbGFzc05hbWUgPSBgc3RhdHVzLWJhZGdlICR7Y2xzfWA7XG4gICAgdGhpcy5zdGF0dXNCYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICBjbHMgPT09ICdlZmZpY2llbnQnXG4gICAgICAgID8gJ0VGRklDSUVOVCdcbiAgICAgICAgOiBjbHMgPT09ICdpbmVmZmljaWVudCdcbiAgICAgICAgICA/ICdJTkVGRklDSUVOVCdcbiAgICAgICAgICA6ICdVTkFUVEFJTkFCTEUnO1xuXG4gICAgdGhpcy5kaWFnU3RyaXAuY2xhc3NOYW1lID0gYGRpYWctc3RyaXAgJHtjbHN9YDtcbiAgICB0aGlzLmRpYWdUZXh0LnRleHRDb250ZW50ID0gc3RhdGUuZGlhZ25vc3RpY01lc3NhZ2U7XG4gICAgdGhpcy5idG5TbmFwLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBjbHMgPT09ICdpbmVmZmljaWVudCcpO1xuXG4gICAgLy8gUmVhZG91dHNcbiAgICB0aGlzLnZhbEZvb2QudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5mb29kLnRvRml4ZWQoMSl9IHRgO1xuICAgIHRoaXMudmFsQm9hdHMudGV4dENvbnRlbnQgPSBzdGF0ZS5ib2F0cy50b0ZpeGVkKDEpO1xuICAgIGNvbnN0IG1vY1ZhbCA9IHN0YXRlLm1hcmdpbmFsQ29zdEZvb2RQZXJCb2F0O1xuICAgIHRoaXMudmFsTW9jLnRleHRDb250ZW50ID1cbiAgICAgIG1vY1ZhbCA+IDI1ID8gJzEgQm9hdCA+IDI1IHQnIDogYDEgQm9hdCA9ICR7bW9jVmFsLnRvRml4ZWQoMSl9IHRgO1xuXG4gICAgY29uc3QgdXRpbFBjdCA9IE1hdGgucm91bmQoc3RhdGUudXRpbGl6YXRpb24gKiAxMDApO1xuICAgIHRoaXMudmFsVXRpbC50ZXh0Q29udGVudCA9XG4gICAgICB1dGlsUGN0ID49IDk4ID8gJzEwMCUgTGFib3IgQWN0aXZlJyA6IGAke3V0aWxQY3R9JSBBY3RpdmUgKElkbGUhKWA7XG5cbiAgICAvLyBTeW5jIHNsaWRlciB3aXRob3V0IGJyZWFraW5nIHVzZXIgZHJhZ1xuICAgIGNvbnN0IHRhcmdldFNsaWRlclZhbCA9IE1hdGgucm91bmQoc3RhdGUuYWxsb2NhdGlvbiAqIDEwMDApIC8gMTA7XG4gICAgaWYgKE1hdGguYWJzKHBhcnNlRmxvYXQodGhpcy5zbGlkZXIudmFsdWUpIC0gdGFyZ2V0U2xpZGVyVmFsKSA+IDAuNikge1xuICAgICAgdGhpcy5zbGlkZXIudmFsdWUgPSBTdHJpbmcodGFyZ2V0U2xpZGVyVmFsKTtcbiAgICB9XG5cbiAgICAvLyBUZWNoIHVwZ3JhZGUgYnV0dG9uc1xuICAgIHRoaXMuZW5zdXJlVGVjaEJ1dHRvbnMoc3RhdGUudGVjaHMpO1xuICAgIGZvciAoY29uc3QgdCBvZiBzdGF0ZS50ZWNocykge1xuICAgICAgY29uc3QgYnRuID0gdGhpcy50ZWNoQnV0dG9ucy5nZXQodC5pZCk7XG4gICAgICBpZiAoIWJ0bikgY29udGludWU7XG4gICAgICBjb25zdCBjb3N0RWwgPSBidG4ucXVlcnlTZWxlY3RvcignLnRlY2gtY29zdCcpO1xuICAgICAgY29uc3QgYWZmb3JkYWJsZSA9ICF0Lm93bmVkICYmIHN0YXRlLnJlc2VhcmNoUG9pbnRzID49IHQuY29zdDtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdvd25lZCcsIHQub3duZWQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FmZm9yZGFibGUnLCBhZmZvcmRhYmxlKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHQub3duZWQgfHwgIWFmZm9yZGFibGU7XG4gICAgICBpZiAoY29zdEVsKSB7XG4gICAgICAgIGNvc3RFbC50ZXh0Q29udGVudCA9IHQub3duZWQgPyAnT1dORUQgXHUyNzEzJyA6IGAke3QuY29zdH0gUlBgO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEV2ZW50IG1vZGFsXG4gICAgdGhpcy5yZW5kZXJFdmVudE1vZGFsKHN0YXRlLmFjdGl2ZUV2ZW50KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFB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ZSxDQUFDLEdBQVcsY0FBYyxNQUFRO0FBQy9DLGVBQUssUUFBUSxjQUFjLEdBQUcsV0FBVztBQUN6QyxlQUFLLFFBQVE7QUFBQSxRQUNmO0FBQUEsUUFDQSxjQUFjLENBQUMsT0FBZSxTQUFpQjtBQUM3QyxnQkFBTSxNQUFNLEtBQUssUUFBUSxhQUFhLE9BQU8sSUFBSTtBQUNqRCxlQUFLLFFBQVE7QUFDYixpQkFBTztBQUFBLFFBQ1Q7QUFBQSxRQUNBLFNBQVMsQ0FBQyxPQUEwQixLQUFLLFFBQVEsRUFBRTtBQUFBLFFBQ25ELGlCQUFpQixNQUFNO0FBQ3JCLGVBQUssUUFBUSxpQkFBaUI7QUFDOUIsZUFBSyxNQUFNLGVBQWU7QUFDMUIsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLE9BQU87QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFQSxTQUFPLGlCQUFpQixvQkFBb0IsTUFBTTtBQUNoRCxRQUFJLGtCQUFrQjtBQUFBLEVBQ3hCLENBQUM7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAibWluQiIsICJtaW5GIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

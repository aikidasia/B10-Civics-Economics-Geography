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

  // ../tmp/pf-build-phaser-shim-iaquht/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-iaquht/phaser-global-shim.cjs"(exports, module) {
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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.62,
        muteStorageKey: "tide_and_tariff_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/coastal_theme.mp3",
        click: "assets/audio/click.wav",
        policy: "assets/audio/policy_stamp.wav",
        trade: "assets/audio/permit_trade.wav",
        upgrade: "assets/audio/upgrade_chime.wav",
        turn: "assets/audio/turn_bell.wav",
        heatwave: "assets/audio/heatwave_alarm.wav",
        banquet: "assets/audio/banquet_fanfare.wav",
        collapse: "assets/audio/collapse_horn.wav",
        victory: "assets/audio/victory_chime.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.mgr.unlock();
      this.mgr.playSfx(key, { rate, jitter: 0.04 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/BayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/sim.ts
  var ECO_NET_COST = 140;
  var SCRUBBER_COST = 160;
  var COOP_BROKER_COST = 60;
  var CRITICAL_THRESHOLD = 25;
  var MAX_TURNS = 12;
  function getSeasonForTurn(turn) {
    if (turn <= 3) return "Spring";
    if (turn <= 6) return "Summer";
    if (turn <= 9) return "Autumn";
    return "Winter";
  }
  function createInitialBoats() {
    return [
      {
        id: "boat_gullwing",
        name: "S.S. Gullwing",
        captain: "Capt. Mara",
        colorHex: "#E85D4A",
        textureKey: "boat_coral",
        baseCatch: 5.2,
        actualCatch: 5.2,
        privateProfit: 68,
        hasEcoNets: false,
        permitQuota: 5.2,
        permitDelta: 0,
        satisfaction: 75,
        homeNormX: 0.24,
        homeNormY: 0.34
      },
      {
        id: "boat_tidebreaker",
        name: "M.V. Tidebreaker",
        captain: "Capt. Bram",
        colorHex: "#E6A82E",
        textureKey: "boat_gold",
        baseCatch: 4.2,
        actualCatch: 4.2,
        privateProfit: 56,
        hasEcoNets: false,
        permitQuota: 4.2,
        permitDelta: 0,
        satisfaction: 78,
        homeNormX: 0.42,
        homeNormY: 0.44
      },
      {
        id: "boat_saltwind",
        name: "F.V. Saltwind",
        captain: "Capt. Lin",
        colorHex: "#1FA6A0",
        textureKey: "boat_teal",
        baseCatch: 3.6,
        actualCatch: 3.6,
        privateProfit: 50,
        hasEcoNets: false,
        permitQuota: 3.6,
        permitDelta: 0,
        satisfaction: 84,
        homeNormX: 0.56,
        homeNormY: 0.62
      },
      {
        id: "boat_barnacle",
        name: "S.S. Barnacle",
        captain: "Capt. Otto",
        colorHex: "#3B5BA5",
        textureKey: "boat_base",
        baseCatch: 4.6,
        actualCatch: 4.6,
        privateProfit: 60,
        hasEcoNets: false,
        permitQuota: 4.6,
        permitDelta: 0,
        satisfaction: 72,
        homeNormX: 0.22,
        homeNormY: 0.66
      },
      {
        id: "boat_pelagia",
        name: "F.V. Pelagia",
        captain: "Capt. Sora",
        colorHex: "#2E9E5B",
        textureKey: "boat_emerald",
        baseCatch: 3.9,
        actualCatch: 3.9,
        privateProfit: 52,
        hasEcoNets: false,
        permitQuota: 3.9,
        permitDelta: 0,
        satisfaction: 80,
        homeNormX: 0.39,
        homeNormY: 0.72
      }
    ];
  }
  function createInitialFactories() {
    return [
      {
        id: "fac_cannery",
        name: "Harbor Cannery",
        owner: "Ms. Vance",
        baseEmission: 4.4,
        actualEmission: 4.4,
        baseProfit: 82,
        privateProfit: 82,
        marginalAbatementCost: 16,
        hasScrubbers: false,
        permitQuota: 4.4,
        permitDelta: 0,
        satisfaction: 78,
        normX: 0.625,
        normY: 0.195
      },
      {
        id: "fac_kelp",
        name: "Kelp & Salt Works",
        owner: "Mr. Halvorsen",
        baseEmission: 4,
        actualEmission: 4,
        baseProfit: 78,
        privateProfit: 78,
        marginalAbatementCost: 24,
        hasScrubbers: false,
        permitQuota: 4,
        permitDelta: 0,
        satisfaction: 80,
        normX: 0.765,
        normY: 0.245
      },
      {
        id: "fac_shipwrights",
        name: "Bayshore Shipwrights",
        owner: "Ms. Okafor",
        baseEmission: 5,
        actualEmission: 5,
        baseProfit: 92,
        privateProfit: 92,
        marginalAbatementCost: 32,
        hasScrubbers: false,
        permitQuota: 5,
        permitDelta: 0,
        satisfaction: 74,
        normX: 0.845,
        normY: 0.385
      },
      {
        id: "fac_foundry",
        name: "Anchor Foundry",
        owner: "Mr. Krag",
        baseEmission: 6.4,
        actualEmission: 6.4,
        baseProfit: 112,
        privateProfit: 112,
        marginalAbatementCost: 42,
        hasScrubbers: false,
        permitQuota: 6.4,
        permitDelta: 0,
        satisfaction: 70,
        normX: 0.855,
        normY: 0.545
      }
    ];
  }
  function createInitialSimState(screen = "title") {
    const state = {
      screen,
      turn: 1,
      maxTurns: MAX_TURNS,
      season: "Spring",
      fishStock: 82,
      airQuality: 84,
      treasury: 450,
      cumulativeProfit: 0,
      cumulativeExternalCost: 0,
      cumulativeSocialWelfare: 0,
      cumulativeTaxRevenue: 0,
      tradesExecuted: 0,
      heatwaveTurnsLeft: 0,
      policy: {
        pigouvianTax: 0,
        capLevel: "off",
        cooperativeQuota: false,
        cooperativeStrength: 1,
        sanctuaryBonus: 0,
        citizenDividendActive: false
      },
      boats: createInitialBoats(),
      factories: createInitialFactories(),
      permitTrades: [],
      activeBanquet: null,
      history: [],
      outcome: null,
      lastTurnSummary: "Laissez-faire harbor: open-access boats and unpriced factory smoke.",
      warnings: [],
      score: 0,
      selectedEntityId: null
    };
    recomputeWarnings(state);
    return state;
  }
  function generatePermitTrades(state) {
    if (state.policy.capLevel === "off") return [];
    const priceBase = state.policy.capLevel === "strict" ? 32 : 24;
    const trades = [];
    const cannery = state.factories.find((f) => f.id === "fac_cannery");
    const foundry = state.factories.find((f) => f.id === "fac_foundry");
    const emUnits1 = state.policy.capLevel === "strict" ? 2 : 1.5;
    const emGain1 = Math.round(
      emUnits1 * (foundry.marginalAbatementCost - cannery.marginalAbatementCost) * 1.15
    );
    trades.push({
      id: `trade_em_1_t${state.turn}`,
      kind: "emissions",
      sellerName: cannery.name,
      buyerName: foundry.name,
      sellerId: cannery.id,
      buyerId: foundry.id,
      units: emUnits1,
      pricePerUnit: priceBase + 4,
      efficiencyGain: emGain1,
      executed: false
    });
    const kelp = state.factories.find((f) => f.id === "fac_kelp");
    const ship = state.factories.find((f) => f.id === "fac_shipwrights");
    const emUnits2 = state.policy.capLevel === "strict" ? 1.5 : 1;
    const emGain2 = Math.round(
      emUnits2 * (ship.marginalAbatementCost - kelp.marginalAbatementCost) * 1.4
    );
    trades.push({
      id: `trade_em_2_t${state.turn}`,
      kind: "emissions",
      sellerName: kelp.name,
      buyerName: ship.name,
      sellerId: kelp.id,
      buyerId: ship.id,
      units: emUnits2,
      pricePerUnit: priceBase,
      efficiencyGain: Math.max(18, emGain2),
      executed: false
    });
    const saltwind = state.boats.find((b) => b.id === "boat_saltwind");
    const gullwing = state.boats.find((b) => b.id === "boat_gullwing");
    const catchUnits = state.policy.capLevel === "strict" ? 1.5 : 1;
    const catchGain = Math.round(catchUnits * 22);
    trades.push({
      id: `trade_catch_t${state.turn}`,
      kind: "catch",
      sellerName: saltwind.name,
      buyerName: gullwing.name,
      sellerId: saltwind.id,
      buyerId: gullwing.id,
      units: catchUnits,
      pricePerUnit: priceBase - 2,
      efficiencyGain: catchGain,
      executed: false
    });
    return trades;
  }
  function computeBoatAndFactoryRates(state) {
    const { pigouvianTax, capLevel, cooperativeQuota, cooperativeStrength } = state.policy;
    const taxFraction = pigouvianTax / 45;
    const boatResults = /* @__PURE__ */ new Map();
    const facResults = /* @__PURE__ */ new Map();
    const capCatchMult = capLevel === "strict" ? 0.44 : capLevel === "moderate" ? 0.62 : 1;
    const capEmitMult = capLevel === "strict" ? 0.46 : capLevel === "moderate" ? 0.65 : 1;
    let totalCatch = 0;
    let totalEmissions = 0;
    let privateProfit = 0;
    let taxRevenue = 0;
    const stockAvail = state.fishStock > 20 ? 1 : Math.max(0.45, state.fishStock / 20);
    for (const boat of state.boats) {
      let effort = boat.baseCatch;
      effort *= 1 - taxFraction * 0.34;
      effort *= capCatchMult;
      if (cooperativeQuota) {
        const coopCut = Math.min(0.42, 0.3 * cooperativeStrength);
        effort *= 1 - coopCut;
      }
      const catchRevenue = effort * 14.5 * stockAvail;
      const stockDepletion = effort * (boat.hasEcoNets ? 0.56 : 1) * stockAvail;
      const boatTax = pigouvianTax > 0 ? stockDepletion * (pigouvianTax * 0.22) : 0;
      const netProfit = Math.max(8, catchRevenue - boatTax);
      totalCatch += stockDepletion;
      taxRevenue += boatTax;
      privateProfit += netProfit;
      boatResults.set(boat.id, { catchAmt: stockDepletion, profit: Math.round(netProfit) });
    }
    for (const fac of state.factories) {
      let emit = fac.baseEmission;
      let outputMult = 1;
      if (pigouvianTax > 0) {
        if (pigouvianTax >= fac.marginalAbatementCost) {
          emit *= 0.54;
          outputMult *= 0.9;
        } else {
          const partial = pigouvianTax / fac.marginalAbatementCost;
          emit *= 1 - 0.36 * partial;
          outputMult *= 1 - 0.06 * partial;
        }
      }
      if (capLevel !== "off") {
        emit *= capEmitMult;
        outputMult *= capLevel === "strict" ? 0.84 : 0.92;
      }
      if (fac.hasScrubbers) {
        emit *= 0.45;
      }
      const grossProfit = fac.baseProfit * outputMult;
      const facTax = pigouvianTax > 0 ? emit * (pigouvianTax * 0.32) : 0;
      const netProfit = Math.max(15, grossProfit - facTax);
      totalEmissions += emit;
      taxRevenue += facTax;
      privateProfit += netProfit;
      facResults.set(fac.id, { emissionAmt: emit, profit: Math.round(netProfit) });
    }
    const excessCatch = Math.max(0, totalCatch - 9.5);
    const excessEmit = Math.max(0, totalEmissions - 9.5);
    const heatMult = state.heatwaveTurnsLeft > 0 ? 1.35 : 1;
    const externalCost = Math.round((excessCatch * 15 + excessEmit * 17) * heatMult);
    const cleanRatio = (state.boats.filter((b) => b.hasEcoNets).length + state.factories.filter((f) => f.hasScrubbers).length) / 9;
    const policyScore = taxFraction * 0.48 + (capLevel === "strict" ? 0.45 : capLevel === "moderate" ? 0.3 : 0) + (cooperativeQuota ? 0.22 : 0) + cleanRatio * 0.35;
    const mpcMscRatio = Math.min(1, policyScore);
    return {
      totalCatch,
      totalEmissions,
      taxRevenue: Math.round(taxRevenue),
      privateProfit: Math.round(privateProfit),
      externalCost,
      mpcMscRatio,
      boatResults,
      facResults
    };
  }
  function forecastTurn(state) {
    const rates = computeBoatAndFactoryRates(state);
    const airFactor = Math.max(0.35, Math.min(1.05, state.airQuality / 85));
    const heatFishMult = state.heatwaveTurnsLeft > 0 ? 0.5 : 1;
    const heatAirMult = state.heatwaveTurnsLeft > 0 ? 1.35 : 1;
    const regen = 0.34 * state.fishStock * (1 - state.fishStock / 100) * airFactor * heatFishMult + state.policy.sanctuaryBonus + (state.fishStock > 10 ? 2.2 * airFactor * heatFishMult : 0);
    const fishDelta = Math.round((regen - rates.totalCatch) * 10) / 10;
    const airDispersion = 11.2;
    const airDelta = Math.round((airDispersion - rates.totalEmissions * heatAirMult) * 10) / 10;
    return {
      fishDelta,
      airDelta,
      estTaxRevenue: rates.taxRevenue,
      estPrivateProfit: rates.privateProfit,
      estExternalCost: rates.externalCost,
      mpcMscRatio: rates.mpcMscRatio
    };
  }
  function recomputeWarnings(state) {
    const warnings = [];
    if (state.heatwaveTurnsLeft > 0) {
      warnings.push(
        `EXTREME HEATWAVE (${state.heatwaveTurnsLeft}t): Fish regrowth -50%, Smog damage +35%`
      );
    }
    if (state.fishStock <= CRITICAL_THRESHOLD) {
      warnings.push("CRITICAL FISH STOCK: Below 25% tipping point \u2014 collapse imminent!");
    } else if (state.fishStock <= 45) {
      warnings.push("OVERFISHING WARNING: Bay fish stock declining rapidly.");
    }
    if (state.airQuality <= CRITICAL_THRESHOLD) {
      warnings.push("CRITICAL SMOG ALERT: Air quality below 25% \u2014 toxic runoff!");
    } else if (state.airQuality <= 45) {
      warnings.push("SMOG HAZE: Factory emissions hurting bay water & air.");
    }
    state.warnings = warnings;
  }
  function createBanquetForTurn(turn, state) {
    if (turn === 3) {
      return {
        id: "banquet_spring",
        season: "Spring",
        turn,
        title: "Spring Harbor Banquet Debate",
        speakerLeft: {
          name: "Capt. Mara (S.S. Gullwing)",
          role: "Fishing Fleet Rep",
          quote: '"The bay is still teeming\u2014lift limits for the Spring Feast and we will double dockside revenue!"'
        },
        speakerRight: {
          name: "Ms. Vance (Harbor Cannery)",
          role: "Factory Guild Rep",
          quote: '"If we co-fund a spawning cove sanctuary now, our canneries stay supplied all year long."'
        },
        summary: "Townspeople gather on the cobblestone pier. Choose how to balance immediate harvest demand against long-term commons stewardship:",
        choices: [
          {
            id: "spring_sanctuary",
            label: "Fund Spawning Cove",
            effectText: "-$90 Treasury, +3% Fish/turn permanently, +6% Fish now",
            treasuryDelta: -90,
            fishDelta: 6,
            airDelta: 2,
            profitDelta: 20,
            satisfactionDelta: 5,
            special: "marine_sanctuary"
          },
          {
            id: "spring_feast",
            label: "Approve Feast Harvest",
            effectText: "+$160 Profit, +$80 Treasury, -10% Fish Stock",
            treasuryDelta: 80,
            fishDelta: -10,
            airDelta: -3,
            profitDelta: 160,
            satisfactionDelta: 10,
            special: "festival_boom"
          },
          {
            id: "spring_coop",
            label: "Strengthen Fleet Charter",
            effectText: "-$40 Treasury, boosts Co-op Quota power & +5% Fish",
            treasuryDelta: -40,
            fishDelta: 5,
            airDelta: 0,
            profitDelta: 30,
            satisfactionDelta: 8,
            special: "strengthen_coop"
          }
        ]
      };
    }
    if (turn === 6) {
      return {
        id: "banquet_summer",
        season: "Summer",
        turn,
        title: "Midsummer Smog & Heat Summit",
        speakerLeft: {
          name: "Capt. Lin (F.V. Saltwind)",
          role: "Coastal Co-op Voice",
          quote: '"Factory smoke is turning our cove murky during the heatwave! Make polluters pay the true social cost."'
        },
        speakerRight: {
          name: "Mr. Krag (Anchor Foundry)",
          role: "Heavy Industry Rep",
          quote: '"Rebate part of the Pigouvian tax as a town dividend and give us a clean-air grant instead of shutting us down!"'
        },
        summary: `With Fish Stock at ${Math.round(state.fishStock)}% and Air Quality at ${Math.round(state.airQuality)}%, the town council demands a decisive compromise:`,
        choices: [
          {
            id: "summer_dividend",
            label: "Eco-Tax Citizen Dividend",
            effectText: "+$110 Profit, +6% Air Quality, +10 Fleet & Town Goodwill",
            treasuryDelta: -50,
            fishDelta: 3,
            airDelta: 6,
            profitDelta: 110,
            satisfactionDelta: 10,
            special: "tax_rebate"
          },
          {
            id: "summer_scrub_grant",
            label: "Emergency Air Cleanup",
            effectText: "-$100 Treasury, +14% Air Quality immediately",
            treasuryDelta: -100,
            fishDelta: 2,
            airDelta: 14,
            profitDelta: 25,
            satisfactionDelta: 4
          },
          {
            id: "summer_deregulate",
            label: "Summer Industry Boom",
            effectText: "+$210 Profit, +$90 Treasury, -11% Air Quality",
            treasuryDelta: 90,
            fishDelta: -4,
            airDelta: -11,
            profitDelta: 210,
            satisfactionDelta: 6
          }
        ]
      };
    }
    if (turn === 9) {
      return {
        id: "banquet_autumn",
        season: "Autumn",
        turn,
        title: "Autumn Harvest Banquet Debate",
        speakerLeft: {
          name: "Capt. Sora (F.V. Pelagia)",
          role: "Small-Boat Skipper",
          quote: '"Winter is coming. If we lock in sustainable quotas now, our children will inherit a thriving bay."'
        },
        speakerRight: {
          name: "Ms. Okafor (Bayshore Shipwrights)",
          role: "Harbor Industry",
          quote: '"Let us invest our surplus into green harbor tech so both profit and blue skies finish strong!"'
        },
        summary: "Three turns remain before the annual stewardship audit. Set the town\u2019s final seasonal priority:",
        choices: [
          {
            id: "autumn_green_bond",
            label: "Issue Green Harbor Bond",
            effectText: "+$140 Treasury now, +5% Fish & +5% Air",
            treasuryDelta: 140,
            fishDelta: 5,
            airDelta: 5,
            profitDelta: 60,
            satisfactionDelta: 8
          },
          {
            id: "autumn_export",
            label: "Autumn Export Push",
            effectText: "+$220 Profit, -8% Fish, -7% Air",
            treasuryDelta: 60,
            fishDelta: -8,
            airDelta: -7,
            profitDelta: 220,
            satisfactionDelta: 5
          },
          {
            id: "autumn_restoration",
            label: "Bay Restoration Pact",
            effectText: "-$80 Treasury, +12% Fish Stock, +10% Air Quality",
            treasuryDelta: -80,
            fishDelta: 12,
            airDelta: 10,
            profitDelta: 40,
            satisfactionDelta: 10
          }
        ]
      };
    }
    return null;
  }
  function advanceTurn(state) {
    if (state.screen !== "playing" || state.outcome !== null || state.activeBanquet !== null) {
      return { heatwaveStarted: false, banquetTriggered: false, collapsed: false, won: false };
    }
    const rates = computeBoatAndFactoryRates(state);
    const forecast = forecastTurn(state);
    for (const boat of state.boats) {
      const res = rates.boatResults.get(boat.id);
      if (res) {
        boat.actualCatch = Math.round(res.catchAmt * 10) / 10;
        boat.privateProfit = res.profit;
      }
      boat.permitDelta = 0;
    }
    for (const fac of state.factories) {
      const res = rates.facResults.get(fac.id);
      if (res) {
        fac.actualEmission = Math.round(res.emissionAmt * 10) / 10;
        fac.privateProfit = res.profit;
      }
      fac.permitDelta = 0;
    }
    state.fishStock = Math.max(0, Math.min(100, Math.round((state.fishStock + forecast.fishDelta) * 10) / 10));
    state.airQuality = Math.max(0, Math.min(100, Math.round((state.airQuality + forecast.airDelta) * 10) / 10));
    const coopMaint = state.policy.cooperativeQuota ? 15 : 0;
    const netTreasuryGain = rates.taxRevenue - coopMaint + Math.round(rates.privateProfit * 0.14);
    state.treasury = Math.round(state.treasury + netTreasuryGain);
    state.cumulativeProfit += rates.privateProfit;
    state.cumulativeTaxRevenue += rates.taxRevenue;
    state.cumulativeExternalCost += rates.externalCost;
    const turnSocialWelfare = rates.privateProfit + rates.taxRevenue - rates.externalCost;
    state.cumulativeSocialWelfare += turnSocialWelfare;
    state.history.push({
      turn: state.turn,
      season: state.season,
      fishStock: state.fishStock,
      airQuality: state.airQuality,
      treasury: state.treasury,
      privateProfit: rates.privateProfit,
      externalCost: rates.externalCost,
      socialWelfare: turnSocialWelfare,
      taxRevenue: rates.taxRevenue,
      heatwave: state.heatwaveTurnsLeft > 0
    });
    state.lastTurnSummary = `Turn ${state.turn} (${state.season}): Fish ${forecast.fishDelta >= 0 ? "+" : ""}${forecast.fishDelta}%, Air ${forecast.airDelta >= 0 ? "+" : ""}${forecast.airDelta}%, Profit +$${rates.privateProfit}${rates.taxRevenue > 0 ? `, Tax +$${rates.taxRevenue}` : ""}.`;
    state.score = Math.max(
      0,
      Math.round(
        state.cumulativeProfit * 0.4 + state.fishStock * 14 + state.airQuality * 14 + state.tradesExecuted * 80 - state.cumulativeExternalCost * 0.25
      )
    );
    if (state.fishStock <= 0) {
      state.outcome = "fish_collapse";
      state.screen = "gameover";
      recomputeWarnings(state);
      return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
    }
    if (state.airQuality <= 0) {
      state.outcome = "air_collapse";
      state.screen = "gameover";
      recomputeWarnings(state);
      return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
    }
    if (state.treasury < -250) {
      state.outcome = "economic_bust";
      state.screen = "gameover";
      recomputeWarnings(state);
      return { heatwaveStarted: false, banquetTriggered: false, collapsed: true, won: false };
    }
    if (state.turn >= state.maxTurns) {
      if (state.fishStock >= CRITICAL_THRESHOLD && state.airQuality >= CRITICAL_THRESHOLD) {
        state.outcome = "victory";
      } else if (state.fishStock < CRITICAL_THRESHOLD) {
        state.outcome = "fish_collapse";
      } else {
        state.outcome = "air_collapse";
      }
      state.screen = "gameover";
      recomputeWarnings(state);
      return {
        heatwaveStarted: false,
        banquetTriggered: false,
        collapsed: state.outcome !== "victory",
        won: state.outcome === "victory"
      };
    }
    const banquet = createBanquetForTurn(state.turn, state);
    state.turn += 1;
    state.season = getSeasonForTurn(state.turn);
    let heatwaveStarted = false;
    if (state.heatwaveTurnsLeft > 0) {
      state.heatwaveTurnsLeft -= 1;
    }
    if (state.turn === 4 || state.turn === 8) {
      state.heatwaveTurnsLeft = 2;
      heatwaveStarted = true;
    }
    state.permitTrades = generatePermitTrades(state);
    if (banquet) {
      state.activeBanquet = banquet;
    }
    recomputeWarnings(state);
    return {
      heatwaveStarted,
      banquetTriggered: banquet !== null,
      collapsed: false,
      won: false
    };
  }
  function executePermitTrade(state, tradeId) {
    const trade = state.permitTrades.find((t) => t.id === tradeId && !t.executed);
    if (!trade) return null;
    trade.executed = true;
    state.tradesExecuted += 1;
    state.cumulativeProfit += trade.efficiencyGain;
    state.cumulativeSocialWelfare += trade.efficiencyGain;
    state.treasury += Math.round(trade.efficiencyGain * 0.45);
    state.score += trade.efficiencyGain * 2;
    if (trade.kind === "emissions") {
      const seller = state.factories.find((f) => f.id === trade.sellerId);
      const buyer = state.factories.find((f) => f.id === trade.buyerId);
      if (seller) seller.permitDelta -= trade.units;
      if (buyer) buyer.permitDelta += trade.units;
    } else {
      const seller = state.boats.find((b) => b.id === trade.sellerId);
      const buyer = state.boats.find((b) => b.id === trade.buyerId);
      if (seller) seller.permitDelta -= trade.units;
      if (buyer) buyer.permitDelta += trade.units;
    }
    return trade;
  }
  function applyBanquetChoice(state, choiceId) {
    if (!state.activeBanquet) return false;
    const choice = state.activeBanquet.choices.find((c) => c.id === choiceId);
    if (!choice) return false;
    state.treasury += choice.treasuryDelta;
    state.fishStock = Math.max(0, Math.min(100, Math.round((state.fishStock + choice.fishDelta) * 10) / 10));
    state.airQuality = Math.max(0, Math.min(100, Math.round((state.airQuality + choice.airDelta) * 10) / 10));
    state.cumulativeProfit += choice.profitDelta;
    state.cumulativeSocialWelfare += choice.profitDelta;
    for (const b of state.boats) {
      b.satisfaction = Math.max(0, Math.min(100, b.satisfaction + choice.satisfactionDelta));
    }
    for (const f of state.factories) {
      f.satisfaction = Math.max(0, Math.min(100, f.satisfaction + choice.satisfactionDelta));
    }
    if (choice.special === "marine_sanctuary") {
      state.policy.sanctuaryBonus += 3;
    } else if (choice.special === "strengthen_coop") {
      state.policy.cooperativeStrength += 0.25;
      state.policy.cooperativeQuota = true;
    } else if (choice.special === "tax_rebate") {
      state.policy.citizenDividendActive = true;
    }
    state.lastTurnSummary = `Banquet Decision: ${choice.label} (${choice.effectText}).`;
    state.activeBanquet = null;
    recomputeWarnings(state);
    return true;
  }
  function getStewardGrade(state) {
    if (state.outcome !== "victory") {
      return { grade: "F", label: "Commons Collapsed" };
    }
    const ecoAvg = (state.fishStock + state.airQuality) / 2;
    if (ecoAvg >= 70 && state.cumulativeProfit >= 5200) {
      return { grade: "S", label: "Master Commons Steward" };
    }
    if (ecoAvg >= 55 && state.cumulativeProfit >= 4200) {
      return { grade: "A", label: "Balanced Economist" };
    }
    if (ecoAvg >= 40) {
      return { grade: "B", label: "Coastal Mediator" };
    }
    return { grade: "C", label: "Fragile Equilibrium" };
  }

  // src/scenes/BayScene.ts
  var BG_W = 2048;
  var BG_H = 1024;
  var BayScene = class extends import_phaser.default.Scene {
    simState;
    onSelectEntity;
    onReady;
    bg;
    murkyOverlay;
    heatOverlay;
    smogLayer = [];
    bayWarnRing;
    fishVisuals = [];
    boatVisuals = [];
    factoryVisuals = [];
    smokePuffs = [];
    wakeRings = [];
    bgScale = 1;
    bgOffsetX = 0;
    bgOffsetY = 0;
    simClock = 0;
    resizeHandler;
    constructor() {
      super("BayScene");
    }
    init(data) {
      this.simState = data.simState;
      this.onSelectEntity = data.onSelectEntity;
      this.onReady = data.onReady;
      this.smogLayer = [];
      this.fishVisuals = [];
      this.boatVisuals = [];
      this.factoryVisuals = [];
      this.smokePuffs = [];
      this.wakeRings = [];
      this.simClock = 0;
    }
    preload() {
      this.load.image("coastal_bay", "assets/backgrounds/coastal_bay.png");
      this.load.image("boat_base", "assets/sprites/boat_base.png");
      this.load.image("boat_coral", "assets/sprites/boat_coral.png");
      this.load.image("boat_gold", "assets/sprites/boat_gold.png");
      this.load.image("boat_teal", "assets/sprites/boat_teal.png");
      this.load.image("boat_emerald", "assets/sprites/boat_emerald.png");
      this.load.image("factory_base", "assets/sprites/factory_base.png");
      this.load.image("factory_clean", "assets/sprites/factory_clean.png");
      this.load.image("fish_school", "assets/sprites/fish_school.png");
    }
    create() {
      this.bg = this.add.image(0, 0, "coastal_bay").setOrigin(0, 0).setDepth(0);
      this.murkyOverlay = this.add.rectangle(0, 0, 100, 100, 5195549, 0).setOrigin(0, 0).setDepth(2);
      const fishAnchors = [
        { x: 0.16, y: 0.3, rx: 0.04, ry: 0.03, spd: 0.52 },
        { x: 0.28, y: 0.42, rx: 0.05, ry: 0.035, spd: 0.45 },
        { x: 0.18, y: 0.56, rx: 0.045, ry: 0.03, spd: 0.58 },
        { x: 0.36, y: 0.62, rx: 0.05, ry: 0.03, spd: 0.48 },
        { x: 0.52, y: 0.5, rx: 0.045, ry: 0.03, spd: 0.55 },
        { x: 0.44, y: 0.33, rx: 0.04, ry: 0.028, spd: 0.5 },
        { x: 0.26, y: 0.76, rx: 0.05, ry: 0.025, spd: 0.44 },
        { x: 0.5, y: 0.74, rx: 0.04, ry: 0.025, spd: 0.53 },
        { x: 0.12, y: 0.44, rx: 0.035, ry: 0.03, spd: 0.47 },
        { x: 0.61, y: 0.44, rx: 0.035, ry: 0.025, spd: 0.51 }
      ];
      fishAnchors.forEach((a, idx) => {
        const sp = this.add.image(0, 0, "fish_school").setDepth(3).setAlpha(0.75).setTint(13170687);
        this.fishVisuals.push({
          sprite: sp,
          homeNormX: a.x,
          homeNormY: a.y,
          phase: idx * 0.85,
          speed: a.spd,
          rx: a.rx,
          ry: a.ry
        });
      });
      this.bayWarnRing = this.add.circle(0, 0, 120, 16731469, 0).setStrokeStyle(4, 16734558, 0.85).setDepth(4).setVisible(false);
      this.simState.boats.forEach((boat, idx) => {
        const ring = this.add.circle(0, 0, 34, 16777215, 0).setStrokeStyle(3, import_phaser.default.Display.Color.HexStringToColor(boat.colorHex).color, 0.85).setDepth(6).setVisible(false);
        const sprite = this.add.image(0, 0, boat.textureKey).setDepth(7).setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => {
          this.onSelectEntity(boat.id);
        });
        const label = this.add.text(0, 0, boat.name, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "12px",
          color: "#f8f4e8",
          backgroundColor: "rgba(10, 26, 41, 0.72)",
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5, 0).setDepth(9);
        const ecoBadge = this.add.text(0, 0, "ECO", {
          fontFamily: "LilitaOne, sans-serif",
          fontSize: "11px",
          color: "#072212",
          backgroundColor: "#56d884",
          padding: { x: 4, y: 1 }
        }).setOrigin(0.5, 1).setDepth(9).setVisible(boat.hasEcoNets);
        const baseScaleMult = boat.textureKey === "boat_gold" ? 97 / 118 : 1;
        this.boatVisuals.push({
          id: boat.id,
          sprite,
          label,
          ecoBadge,
          ring,
          angle: idx * 1.1,
          phase: idx * 1.35,
          orbitRx: 0.042 + idx % 3 * 0.014,
          orbitRy: 0.035 + idx % 2 * 0.015,
          speed: 0.36 + idx % 3 * 0.08,
          wakeTimer: idx * 0.12,
          baseScaleMult
        });
      });
      this.simState.factories.forEach((fac) => {
        const warnRing = this.add.circle(0, 0, 48, 16734558, 0).setStrokeStyle(3, 16734558, 0.9).setDepth(7).setVisible(false);
        const sprite = this.add.image(0, 0, fac.hasScrubbers ? "factory_clean" : "factory_base").setDepth(8).setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => {
          this.onSelectEntity(fac.id);
        });
        const label = this.add.text(0, 0, fac.name, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "12px",
          color: "#ffd166",
          backgroundColor: "rgba(10, 26, 41, 0.78)",
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5, 0).setDepth(10);
        this.factoryVisuals.push({
          id: fac.id,
          sprite,
          label,
          warnRing,
          smokeTimer: Math.random() * 0.35,
          isCleanTexture: fac.hasScrubbers
        });
      });
      for (let i = 0; i < 14; i++) {
        const cloud = this.add.circle(0, 0, 70 + i % 4 * 32, 3883077, 0).setDepth(14);
        cloud.setData("nx", 0.1 + i * 0.09 % 0.85);
        cloud.setData("ny", 0.12 + i * 0.13 % 0.72);
        cloud.setData("spd", 8e-3 + i % 3 * 4e-3);
        this.smogLayer.push(cloud);
      }
      this.heatOverlay = this.add.rectangle(0, 0, 100, 100, 16743205, 0).setOrigin(0, 0).setDepth(15);
      this.layoutWorld(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutWorld(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.syncVisualsFromState();
      if (this.onReady) this.onReady();
    }
    normToWorld(nx, ny) {
      return {
        x: this.bgOffsetX + nx * BG_W * this.bgScale,
        y: this.bgOffsetY + ny * BG_H * this.bgScale
      };
    }
    layoutWorld(w, h) {
      const scaleX = w / BG_W;
      const scaleY = h / BG_H;
      this.bgScale = Math.max(scaleX, scaleY);
      const renderedW = BG_W * this.bgScale;
      const renderedH = BG_H * this.bgScale;
      this.bgOffsetX = (w - renderedW) * 0.62;
      this.bgOffsetY = (h - renderedH) * 0.5;
      this.bg.setPosition(this.bgOffsetX, this.bgOffsetY).setScale(this.bgScale);
      this.murkyOverlay.setPosition(0, 0).setSize(w, h);
      this.heatOverlay.setPosition(0, 0).setSize(w, h);
      const bayCenter = this.normToWorld(0.36, 0.54);
      this.bayWarnRing.setPosition(bayCenter.x, bayCenter.y);
      const boatBaseScale = 0.4 * this.bgScale;
      this.boatVisuals.forEach((bv) => {
        bv.sprite.setScale(boatBaseScale * bv.baseScaleMult);
      });
      const facBaseScale = 0.44 * this.bgScale;
      this.factoryVisuals.forEach((fv, idx) => {
        const fac = this.simState.factories[idx];
        const pos = this.normToWorld(fac.normX, fac.normY);
        fv.sprite.setPosition(pos.x, pos.y);
        const cleanMult = fv.isCleanTexture ? 241 / 255 : 1;
        fv.sprite.setScale(facBaseScale * cleanMult);
        fv.label.setPosition(pos.x, pos.y + 44 * this.bgScale);
        fv.warnRing.setPosition(pos.x, pos.y).setRadius(52 * this.bgScale);
      });
      const fishScale = 0.24 * this.bgScale;
      this.fishVisuals.forEach((fv) => {
        fv.sprite.setScale(fishScale);
      });
    }
    syncVisualsFromState() {
      if (!this.bg) return;
      const facBaseScale = 0.44 * this.bgScale;
      this.factoryVisuals.forEach((fv, idx) => {
        const fac = this.simState.factories[idx];
        if (!fac) return;
        if (fac.hasScrubbers && !fv.isCleanTexture) {
          fv.isCleanTexture = true;
          fv.sprite.setTexture("factory_clean");
          fv.sprite.setScale(facBaseScale * (241 / 255));
        } else if (!fac.hasScrubbers && fv.isCleanTexture) {
          fv.isCleanTexture = false;
          fv.sprite.setTexture("factory_base");
          fv.sprite.setScale(facBaseScale);
        }
        const isSelected = this.simState.selectedEntityId === fac.id;
        const isCriticalAir = this.simState.airQuality <= CRITICAL_THRESHOLD;
        fv.warnRing.setVisible(isSelected || isCriticalAir);
        fv.warnRing.setStrokeStyle(
          3,
          isSelected ? 16038210 : 16734558,
          isSelected ? 0.95 : 0.85
        );
      });
      this.boatVisuals.forEach((bv, idx) => {
        const boat = this.simState.boats[idx];
        if (!boat) return;
        bv.ecoBadge.setVisible(boat.hasEcoNets);
        const isSelected = this.simState.selectedEntityId === boat.id;
        bv.ring.setVisible(isSelected);
      });
      const fishDeficit = Math.max(0, (78 - this.simState.fishStock) / 78);
      this.murkyOverlay.setAlpha(fishDeficit * 0.42);
      const visibleSchools = Math.ceil(this.simState.fishStock / 100 * this.fishVisuals.length);
      this.fishVisuals.forEach((fv, idx) => {
        const active = idx < visibleSchools && this.simState.fishStock > 2;
        fv.sprite.setVisible(active);
        fv.sprite.setAlpha(active ? 0.45 + 0.35 * (this.simState.fishStock / 100) : 0);
      });
      this.bayWarnRing.setVisible(this.simState.fishStock <= CRITICAL_THRESHOLD);
    }
    spawnPopup(targetId, text, color = "#ffd166") {
      let x = this.scale.width * 0.5;
      let y = this.scale.height * 0.45;
      const bv = this.boatVisuals.find((b) => b.id === targetId);
      if (bv) {
        x = bv.sprite.x;
        y = bv.sprite.y - 24;
      } else {
        const fv = this.factoryVisuals.find((f) => f.id === targetId);
        if (fv) {
          x = fv.sprite.x;
          y = fv.sprite.y - 36;
        }
      }
      const txt = this.add.text(x, y, text, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "18px",
        color,
        stroke: "#0a1c2b",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(25);
      this.tweens.add({
        targets: txt,
        y: y - 46,
        alpha: 0,
        duration: 1350,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    flashTurnFeedback() {
      this.simState.boats.forEach((b) => {
        this.spawnPopup(b.id, `+$${b.privateProfit}`, "#80ed99");
      });
      this.simState.factories.forEach((f) => {
        this.spawnPopup(f.id, `+$${f.privateProfit}`, "#ffd166");
      });
    }
    stepSimulation(dtSec) {
      this.simClock += dtSec;
      this.fishVisuals.forEach((fv) => {
        if (!fv.sprite.visible) return;
        const t = this.simClock * fv.speed + fv.phase;
        const nx = fv.homeNormX + Math.cos(t) * fv.rx;
        const ny = fv.homeNormY + Math.sin(t * 1.15) * fv.ry;
        const dx = -Math.sin(t) * fv.rx;
        const dy = Math.cos(t * 1.15) * fv.ry * 1.15;
        const pos = this.normToWorld(nx, ny);
        fv.sprite.setPosition(pos.x, pos.y);
        fv.sprite.setRotation(Math.atan2(dy, dx));
      });
      this.boatVisuals.forEach((bv, idx) => {
        const boat = this.simState.boats[idx];
        if (!boat) return;
        const t = this.simClock * bv.speed + bv.phase;
        const nx = boat.homeNormX + Math.cos(t) * bv.orbitRx;
        const ny = boat.homeNormY + Math.sin(t * 0.85) * bv.orbitRy;
        const dx = -Math.sin(t) * bv.orbitRx;
        const dy = Math.cos(t * 0.85) * bv.orbitRy * 0.85;
        const pos = this.normToWorld(nx, ny);
        const bobY = Math.sin(this.simClock * 3.1 + idx) * 2.2;
        bv.sprite.setPosition(pos.x, pos.y + bobY);
        bv.angle = Math.atan2(dy, dx);
        bv.sprite.setRotation(bv.angle);
        bv.ring.setPosition(pos.x, pos.y + bobY);
        bv.label.setPosition(pos.x, pos.y + 24 * this.bgScale);
        bv.ecoBadge.setPosition(pos.x, pos.y - 22 * this.bgScale);
        bv.wakeTimer -= dtSec;
        if (bv.wakeTimer <= 0 && this.wakeRings.length < 36) {
          bv.wakeTimer = 0.42;
          const sternX = pos.x - Math.cos(bv.angle) * 24 * this.bgScale;
          const sternY = pos.y - Math.sin(bv.angle) * 24 * this.bgScale;
          const wake = this.add.circle(sternX, sternY, 5 * this.bgScale, 16777215, 0).setStrokeStyle(1.6, 14678271, 0.55).setDepth(5);
          this.wakeRings.push({ gfx: wake, life: 0, maxLife: 1.1 });
        }
      });
      for (let i = this.wakeRings.length - 1; i >= 0; i--) {
        const w = this.wakeRings[i];
        w.life += dtSec;
        const p = w.life / w.maxLife;
        if (p >= 1) {
          w.gfx.destroy();
          this.wakeRings.splice(i, 1);
        } else {
          w.gfx.setScale(1 + p * 2.3);
          w.gfx.setAlpha((1 - p) * 0.55);
        }
      }
      this.factoryVisuals.forEach((fv, idx) => {
        const fac = this.simState.factories[idx];
        if (!fac) return;
        const emitRatio = Math.max(0.25, Math.min(1.4, fac.actualEmission / 5.5));
        fv.smokeTimer -= dtSec * emitRatio;
        if (fv.smokeTimer <= 0 && this.smokePuffs.length < 65) {
          fv.smokeTimer = fac.hasScrubbers ? 0.55 : 0.24;
          const pos = this.normToWorld(fac.normX, fac.normY);
          const stackOffsetX = (Math.random() > 0.5 ? 14 : 26) * this.bgScale;
          const stackOffsetY = -22 * this.bgScale;
          const puffColor = fac.hasScrubbers ? 14477550 : this.simState.airQuality < 45 ? 2961459 : 5527902;
          const puffAlpha = fac.hasScrubbers ? 0.35 : 0.62;
          const puff = this.add.circle(pos.x + stackOffsetX, pos.y + stackOffsetY, 10 * this.bgScale, puffColor, puffAlpha).setDepth(12);
          this.smokePuffs.push({
            gfx: puff,
            vx: (-18 - Math.random() * 16) * this.bgScale,
            vy: (-14 - Math.random() * 14) * this.bgScale,
            life: 0,
            maxLife: 2.2 + Math.random() * 0.8,
            startScale: 0.7,
            endScale: fac.hasScrubbers ? 1.8 : 3.2
          });
        }
        if (fv.warnRing.visible) {
          const pulse = 0.55 + 0.45 * Math.sin(this.simClock * 5.2);
          fv.warnRing.setAlpha(pulse);
        }
      });
      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const s = this.smokePuffs[i];
        s.life += dtSec;
        const p = s.life / s.maxLife;
        if (p >= 1) {
          s.gfx.destroy();
          this.smokePuffs.splice(i, 1);
        } else {
          s.gfx.x += s.vx * dtSec;
          s.gfx.y += s.vy * dtSec;
          s.gfx.setScale(s.startScale + (s.endScale - s.startScale) * p);
          s.gfx.setAlpha((1 - p) * 0.55);
        }
      }
      const smogSeverity = Math.max(0, (76 - this.simState.airQuality) / 76);
      this.smogLayer.forEach((cloud) => {
        let nx = cloud.getData("nx") - cloud.getData("spd") * dtSec;
        if (nx < -0.1) nx = 1.1;
        cloud.setData("nx", nx);
        const ny = cloud.getData("ny");
        const pos = this.normToWorld(nx, ny);
        cloud.setPosition(pos.x, pos.y);
        cloud.setAlpha(smogSeverity * 0.28);
      });
      if (this.simState.heatwaveTurnsLeft > 0) {
        const shimmer = 0.12 + 0.06 * Math.sin(this.simClock * 3.5);
        this.heatOverlay.setAlpha(shimmer);
      } else {
        this.heatOverlay.setAlpha(0);
      }
      if (this.bayWarnRing.visible) {
        const pulse = 0.4 + 0.55 * Math.abs(Math.sin(this.simClock * 4.2));
        this.bayWarnRing.setAlpha(pulse);
        this.bayWarnRing.setScale(0.95 + 0.1 * Math.sin(this.simClock * 4.2));
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dtSec);
    }
  };

  // src/ui.ts
  var UIController = class {
    callbacks;
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    alertStack = document.getElementById("alert-stack");
    permitPanel = document.getElementById("permit-panel");
    permitCapBadge = document.getElementById("permit-cap-badge");
    permitCardsList = document.getElementById("permit-cards-list");
    entityInspector = document.getElementById("entity-inspector");
    meterFish = document.getElementById("meter-fish");
    meterAir = document.getElementById("meter-air");
    valFish = document.getElementById("val-fish");
    barFish = document.getElementById("bar-fish");
    valAir = document.getElementById("val-air");
    barAir = document.getElementById("bar-air");
    valTreasury = document.getElementById("val-treasury");
    valProfit = document.getElementById("val-profit");
    valSeason = document.getElementById("val-season");
    valTurn = document.getElementById("val-turn");
    btnMute = document.getElementById("btn-mute");
    cardTax = document.getElementById("card-tax");
    chipTax = document.getElementById("chip-tax");
    descTax = document.getElementById("desc-tax");
    ctrlTax = document.getElementById("ctrl-tax");
    cardCap = document.getElementById("card-cap");
    chipCap = document.getElementById("chip-cap");
    descCap = document.getElementById("desc-cap");
    ctrlCap = document.getElementById("ctrl-cap");
    cardCoop = document.getElementById("card-coop");
    chipCoop = document.getElementById("chip-coop");
    descCoop = document.getElementById("desc-coop");
    btnCoop = document.getElementById("btn-coop");
    cardTech = document.getElementById("card-tech");
    chipTech = document.getElementById("chip-tech");
    btnEcoNet = document.getElementById("btn-eco-net");
    btnScrubber = document.getElementById("btn-scrubber");
    forecastLine = document.getElementById("forecast-line");
    btnNextTurn = document.getElementById("btn-next-turn");
    banquetModal = document.getElementById("banquet-modal");
    banquetEyebrow = document.getElementById("banquet-eyebrow");
    banquetTitle = document.getElementById("banquet-title");
    banquetLeft = document.getElementById("banquet-left");
    banquetRight = document.getElementById("banquet-right");
    banquetSummary = document.getElementById("banquet-summary");
    banquetChoices = document.getElementById("banquet-choices");
    gameoverModal = document.getElementById("gameover-modal");
    goEyebrow = document.getElementById("go-eyebrow");
    goTitle = document.getElementById("go-title");
    goSubtitle = document.getElementById("go-subtitle");
    goStats = document.getElementById("go-stats");
    goCostBox = document.getElementById("go-cost-box");
    btnPlayAgain = document.getElementById("btn-play-again");
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.bindEvents();
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Stewardship";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.ctrlTax.querySelectorAll("button[data-tax]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number(btn.dataset.tax);
          this.callbacks.onSetTax(val);
        });
      });
      this.ctrlCap.querySelectorAll("button[data-cap]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.cap;
          this.callbacks.onSetCap(val);
        });
      });
      this.btnCoop.addEventListener("click", () => this.callbacks.onToggleCoop());
      this.btnEcoNet.addEventListener("click", () => this.callbacks.onBuyEcoNet());
      this.btnScrubber.addEventListener("click", () => this.callbacks.onBuyScrubber());
      this.btnNextTurn.addEventListener("click", () => this.callbacks.onEndTurn());
      this.btnPlayAgain.addEventListener("click", () => this.callbacks.onPlayAgain());
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
    }
    setMutedIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    render(state) {
      const isTitle = state.screen === "title";
      const isPlaying = state.screen === "playing";
      const isGameOver = state.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", !isPlaying);
      const fishPct = Math.round(state.fishStock);
      const airPct = Math.round(state.airQuality);
      this.valFish.textContent = `${fishPct}%`;
      this.barFish.style.width = `${fishPct}%`;
      this.barFish.classList.toggle("low", fishPct <= CRITICAL_THRESHOLD);
      this.meterFish.classList.toggle("danger", fishPct <= CRITICAL_THRESHOLD);
      this.valAir.textContent = `${airPct}%`;
      this.barAir.style.width = `${airPct}%`;
      this.barAir.classList.toggle("low", airPct <= CRITICAL_THRESHOLD);
      this.meterAir.classList.toggle("danger", airPct <= CRITICAL_THRESHOLD);
      this.valTreasury.textContent = `$${state.treasury}`;
      this.valProfit.textContent = `$${state.cumulativeProfit}`;
      this.valSeason.textContent = state.season;
      this.valTurn.textContent = `Turn ${state.turn} / ${state.maxTurns}`;
      if (isPlaying && state.warnings.length > 0) {
        this.alertStack.classList.remove("hidden");
        this.alertStack.innerHTML = "";
        state.warnings.forEach((w) => {
          const pill = document.createElement("div");
          pill.className = w.includes("HEATWAVE") ? "alert-pill heatwave" : "alert-pill";
          pill.textContent = w;
          this.alertStack.appendChild(pill);
        });
      } else {
        this.alertStack.classList.add("hidden");
      }
      const tax = state.policy.pigouvianTax;
      this.chipTax.textContent = `$${tax} / unit`;
      this.cardTax.classList.toggle("active-policy", tax > 0);
      this.descTax.textContent = tax === 0 ? "MPC < MSC (Unpriced externality)" : tax === 15 ? "Partial social cost pricing" : tax === 30 ? "MPC \u2248 MSC (Balanced pricing)" : "Strong internalizing tax";
      this.ctrlTax.querySelectorAll("button[data-tax]").forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.tax) === tax);
      });
      const cap = state.policy.capLevel;
      this.chipCap.textContent = cap === "off" ? "Off" : cap === "moderate" ? "Moderate" : "Strict";
      this.cardCap.classList.toggle("active-policy", cap !== "off");
      this.descCap.textContent = cap === "off" ? "Open-access commons" : cap === "moderate" ? "Permits tradable (-35% cap)" : "Strict eco-cap (-55% cap)";
      this.ctrlCap.querySelectorAll("button[data-cap]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.cap === cap);
      });
      const coop = state.policy.cooperativeQuota;
      this.chipCoop.textContent = coop ? "Active" : "Inactive";
      this.cardCoop.classList.toggle("active-policy", coop);
      this.descCoop.textContent = coop ? "5 fleets share sustainable quota" : `Voluntary catch pact ($${COOP_BROKER_COST})`;
      this.btnCoop.textContent = coop ? "Dissolve Pact" : `Broker Pact ($${COOP_BROKER_COST})`;
      this.btnCoop.classList.toggle("active", coop);
      this.btnCoop.disabled = !coop && state.treasury < COOP_BROKER_COST;
      const upgradedBoats = state.boats.filter((b) => b.hasEcoNets).length;
      const upgradedFacs = state.factories.filter((f) => f.hasScrubbers).length;
      const totalUpgrades = upgradedBoats + upgradedFacs;
      this.chipTech.textContent = `${totalUpgrades} / 9`;
      this.cardTech.classList.toggle("active-policy", totalUpgrades > 0);
      const anyBoatLeft = upgradedBoats < state.boats.length;
      const anyFacLeft = upgradedFacs < state.factories.length;
      this.btnEcoNet.textContent = anyBoatLeft ? `Eco-Net $${ECO_NET_COST}` : "All Boats Eco";
      this.btnEcoNet.disabled = !anyBoatLeft || state.treasury < ECO_NET_COST;
      this.btnScrubber.textContent = anyFacLeft ? `Scrubber $${SCRUBBER_COST}` : "All Clean";
      this.btnScrubber.disabled = !anyFacLeft || state.treasury < SCRUBBER_COST;
      const fc = forecastTurn(state);
      const fSign = fc.fishDelta >= 0 ? "+" : "";
      const aSign = fc.airDelta >= 0 ? "+" : "";
      this.forecastLine.textContent = `Est. Fish: ${fSign}${fc.fishDelta}% | Air: ${aSign}${fc.airDelta}% | Tax: +$${fc.estTaxRevenue}`;
      this.btnNextTurn.disabled = state.activeBanquet !== null;
      this.renderPermitMarket(state, isPlaying);
      this.renderEntityInspector(state, isPlaying);
      this.renderBanquetModal(state);
      this.renderGameOverModal(state, isGameOver);
    }
    renderPermitMarket(state, isPlaying) {
      if (!isPlaying || state.policy.capLevel === "off" || state.permitTrades.length === 0) {
        this.permitPanel.classList.add("hidden");
        return;
      }
      this.permitPanel.classList.remove("hidden");
      this.permitCapBadge.textContent = state.policy.capLevel === "strict" ? "Strict Cap" : "Moderate Cap";
      this.permitCardsList.innerHTML = "";
      state.permitTrades.forEach((trade) => {
        const card = document.createElement("div");
        card.className = trade.executed ? "permit-card done" : "permit-card";
        const kind = document.createElement("div");
        kind.className = "permit-card-kind";
        kind.textContent = trade.kind === "emissions" ? "Carbon / Smog Permit" : "Catch Quota Permit";
        const route = document.createElement("div");
        route.className = "permit-card-route";
        route.textContent = `${trade.sellerName} \u2192 ${trade.buyerName} (${trade.units}u @ $${trade.pricePerUnit})`;
        const meta = document.createElement("div");
        meta.className = "permit-card-meta";
        meta.innerHTML = `<span>Efficiency Gain</span><strong>+$${trade.efficiencyGain}</strong>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-trade";
        btn.disabled = trade.executed;
        btn.textContent = trade.executed ? "\u2713 Cleared" : "Clear Permit Trade";
        btn.addEventListener("click", () => this.callbacks.onExecuteTrade(trade.id));
        card.append(kind, route, meta, btn);
        this.permitCardsList.appendChild(card);
      });
    }
    renderEntityInspector(state, isPlaying) {
      if (!isPlaying || !state.selectedEntityId) {
        this.entityInspector.classList.add("hidden");
        return;
      }
      const boat = state.boats.find((b) => b.id === state.selectedEntityId);
      const fac = state.factories.find((f) => f.id === state.selectedEntityId);
      if (!boat && !fac) {
        this.entityInspector.classList.add("hidden");
        return;
      }
      this.entityInspector.classList.remove("hidden");
      this.entityInspector.innerHTML = "";
      const head = document.createElement("div");
      head.className = "insp-head";
      const title = document.createElement("span");
      title.className = "insp-title";
      title.textContent = boat ? boat.name : fac.name;
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "insp-close";
      closeBtn.textContent = "\xD7";
      closeBtn.addEventListener("click", () => this.callbacks.onCloseInspector());
      head.append(title, closeBtn);
      const sub = document.createElement("div");
      sub.className = "insp-sub";
      sub.textContent = boat ? `${boat.captain} \xB7 Fishing Trawler` : `${fac.owner} \xB7 Abatement Cost $${fac.marginalAbatementCost}/u`;
      this.entityInspector.append(head, sub);
      const addRow = (k, v) => {
        const r = document.createElement("div");
        r.className = "insp-row";
        r.innerHTML = `<span>${k}</span><strong>${v}</strong>`;
        this.entityInspector.appendChild(r);
      };
      if (boat) {
        addRow("Catch Impact", `${boat.actualCatch.toFixed(1)} stock/turn`);
        addRow("Turn Profit", `$${boat.privateProfit}`);
        addRow("Eco-Nets", boat.hasEcoNets ? "Installed (-44% depletion)" : "Standard Nets");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "insp-upgrade-btn";
        btn.disabled = boat.hasEcoNets || state.treasury < ECO_NET_COST;
        btn.textContent = boat.hasEcoNets ? "\u2713 Eco-Nets Active" : `Subsidize Eco-Nets ($${ECO_NET_COST})`;
        btn.addEventListener("click", () => this.callbacks.onBuyEcoNet(boat.id));
        this.entityInspector.appendChild(btn);
      } else if (fac) {
        addRow("Smog Output", `${fac.actualEmission.toFixed(1)} units/turn`);
        addRow("Turn Profit", `$${fac.privateProfit}`);
        addRow("Scrubbers", fac.hasScrubbers ? "Installed (-55% smog)" : "Unfiltered Stacks");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "insp-upgrade-btn";
        btn.disabled = fac.hasScrubbers || state.treasury < SCRUBBER_COST;
        btn.textContent = fac.hasScrubbers ? "\u2713 Clean Scrubbers Active" : `Subsidize Scrubbers ($${SCRUBBER_COST})`;
        btn.addEventListener("click", () => this.callbacks.onBuyScrubber(fac.id));
        this.entityInspector.appendChild(btn);
      }
    }
    renderBanquetModal(state) {
      const b = state.activeBanquet;
      if (!b || state.screen !== "playing") {
        this.banquetModal.classList.add("hidden");
        return;
      }
      this.banquetModal.classList.remove("hidden");
      this.banquetEyebrow.textContent = `${b.season.toUpperCase()} HARVEST BANQUET \xB7 TURN ${b.turn}`;
      this.banquetTitle.textContent = b.title;
      this.banquetLeft.innerHTML = `
      <div class="speaker-name">${b.speakerLeft.name}</div>
      <div class="speaker-role">${b.speakerLeft.role}</div>
      <div class="speaker-quote">${b.speakerLeft.quote}</div>
    `;
      this.banquetRight.innerHTML = `
      <div class="speaker-name">${b.speakerRight.name}</div>
      <div class="speaker-role">${b.speakerRight.role}</div>
      <div class="speaker-quote">${b.speakerRight.quote}</div>
    `;
      this.banquetSummary.textContent = b.summary;
      this.banquetChoices.innerHTML = "";
      b.choices.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "banquet-choice-btn";
        btn.innerHTML = `<span class="choice-label">${c.label}</span><span class="choice-effect">${c.effectText}</span>`;
        btn.addEventListener("click", () => this.callbacks.onBanquetChoice(c.id));
        this.banquetChoices.appendChild(btn);
      });
    }
    renderGameOverModal(state, isGameOver) {
      if (!isGameOver) {
        this.gameoverModal.classList.add("hidden");
        return;
      }
      this.gameoverModal.classList.remove("hidden");
      const gradeInfo = getStewardGrade(state);
      if (state.outcome === "victory") {
        this.goEyebrow.textContent = `STEWARDSHIP GRADE: ${gradeInfo.grade} \xB7 ${gradeInfo.label.toUpperCase()}`;
        this.goTitle.textContent = "Coastal Commons Sustained!";
        this.goSubtitle.textContent = "You guided the bay through all 4 seasons, balancing private livelihoods with true social cost.";
      } else if (state.outcome === "fish_collapse") {
        this.goEyebrow.textContent = `TRAGEDY OF THE COMMONS \xB7 TURN ${state.turn}`;
        this.goTitle.textContent = "Fishery Collapsed!";
        this.goSubtitle.textContent = "Unchecked overfishing and smog stress depleted the bay below recovery. Try combining Pigouvian taxes, Cap & Trade, or Co-op Quotas early.";
      } else if (state.outcome === "air_collapse") {
        this.goEyebrow.textContent = `NEGATIVE EXTERNALITY CRISIS \xB7 TURN ${state.turn}`;
        this.goTitle.textContent = "Toxic Smog Overwhelmed the Bay!";
        this.goSubtitle.textContent = "Unpriced factory emissions choked the town and poisoned the cove. Price emissions or subsidize Smokestack Scrubbers to shift MPC to MSC.";
      } else {
        this.goEyebrow.textContent = `FISCAL CRISIS \xB7 TURN ${state.turn}`;
        this.goTitle.textContent = "Town Treasury Insolvent!";
        this.goSubtitle.textContent = "Harbor funds ran dry. Use Pigouvian tax revenue and permit market gains to finance clean-tech upgrades sustainably.";
      }
      this.goStats.innerHTML = `
      <div class="summary-stat">
        <div class="summary-stat-label">Fish Stock</div>
        <div class="summary-stat-val">${Math.round(state.fishStock)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Air Quality</div>
        <div class="summary-stat-val">${Math.round(state.airQuality)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Town Profit</div>
        <div class="summary-stat-val">$${state.cumulativeProfit}</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Permits Traded</div>
        <div class="summary-stat-val">${state.tradesExecuted}</div>
      </div>
    `;
      this.goCostBox.innerHTML = `
      <strong>Private vs. Social Cost Ledger:</strong><br/>
      Cumulative Private Profit: <strong>$${state.cumulativeProfit}</strong> &nbsp;|&nbsp;
      Pigouvian Tax Raised: <strong>$${state.cumulativeTaxRevenue}</strong><br/>
      Unpriced External Damage: <strong>-$${state.cumulativeExternalCost}</strong> &nbsp;|&nbsp;
      Net True Social Welfare: <strong>$${state.cumulativeSocialWelfare}</strong>
    `;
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
    const audio = new GameAudio();
    void audio.preload();
    let simState = createInitialSimState("title");
    let bayScene = null;
    const syncAll = () => {
      ui.render(simState);
      bayScene?.syncVisualsFromState();
      syncWindowGameState();
    };
    const handleStart = () => {
      audio.unlockAndStartBgm();
      audio.play("policy");
      simState.screen = "playing";
      syncAll();
    };
    const handleSetTax = (tax) => {
      if (simState.screen !== "playing") return;
      audio.play("policy");
      simState.policy.pigouvianTax = tax;
      syncAll();
    };
    const handleSetCap = (level) => {
      if (simState.screen !== "playing") return;
      audio.play("policy");
      const prev = simState.policy.capLevel;
      simState.policy.capLevel = level;
      if (level !== "off" && prev !== level) {
        simState.permitTrades = generatePermitTrades(simState);
      } else if (level === "off") {
        simState.permitTrades = [];
      }
      syncAll();
    };
    const handleToggleCoop = () => {
      if (simState.screen !== "playing") return;
      if (!simState.policy.cooperativeQuota) {
        if (simState.treasury < COOP_BROKER_COST) return;
        simState.treasury -= COOP_BROKER_COST;
        simState.policy.cooperativeQuota = true;
        audio.play("policy");
        bayScene?.spawnPopup("boat_saltwind", "Fleet Co-op Signed!", "#2ec4b6");
      } else {
        simState.policy.cooperativeQuota = false;
        audio.play("click");
      }
      syncAll();
    };
    const handleBuyEcoNet = (boatId) => {
      if (simState.screen !== "playing" || simState.treasury < ECO_NET_COST) return false;
      const target = boatId ? simState.boats.find((b) => b.id === boatId && !b.hasEcoNets) : simState.boats.find((b) => !b.hasEcoNets);
      if (!target) return false;
      simState.treasury -= ECO_NET_COST;
      target.hasEcoNets = true;
      audio.play("upgrade");
      bayScene?.spawnPopup(target.id, "Eco-Nets Installed!", "#56d884");
      syncAll();
      return true;
    };
    const handleBuyScrubber = (factoryId) => {
      if (simState.screen !== "playing" || simState.treasury < SCRUBBER_COST) return false;
      const target = factoryId ? simState.factories.find((f) => f.id === factoryId && !f.hasScrubbers) : simState.factories.find((f) => !f.hasScrubbers);
      if (!target) return false;
      simState.treasury -= SCRUBBER_COST;
      target.hasScrubbers = true;
      audio.play("upgrade");
      bayScene?.spawnPopup(target.id, "Scrubbers Installed!", "#56d884");
      syncAll();
      return true;
    };
    const handleExecuteTrade = (tradeId) => {
      if (simState.screen !== "playing") return false;
      const trade = executePermitTrade(simState, tradeId);
      if (!trade) return false;
      audio.play("trade");
      bayScene?.spawnPopup(trade.buyerId, `Permit +$${trade.efficiencyGain}`, "#2ec4b6");
      syncAll();
      return true;
    };
    const handleEndTurn = () => {
      if (simState.screen !== "playing" || simState.activeBanquet !== null) return;
      const result = advanceTurn(simState);
      if (result.won) {
        audio.play("victory");
      } else if (result.collapsed) {
        audio.play("collapse");
      } else if (result.banquetTriggered) {
        audio.play("banquet");
      } else if (result.heatwaveStarted) {
        audio.play("heatwave");
      } else {
        audio.play("turn");
      }
      bayScene?.flashTurnFeedback();
      syncAll();
    };
    const handleBanquetChoice = (choiceId) => {
      if (applyBanquetChoice(simState, choiceId)) {
        audio.play("policy");
        syncAll();
      }
    };
    const handleRestart = () => {
      audio.play("policy");
      simState = createInitialSimState("playing");
      if (bayScene) {
        bayScene.scene.restart({
          simState,
          onSelectEntity: handleSelectEntity,
          onReady: () => {
            ui.markSceneReady();
            syncAll();
          }
        });
      } else {
        syncAll();
      }
    };
    const handleSelectEntity = (id) => {
      if (simState.screen !== "playing") return;
      audio.play("click");
      simState.selectedEntityId = simState.selectedEntityId === id ? null : id;
      syncAll();
    };
    const ui = new UIController({
      onStart: handleStart,
      onSetTax: handleSetTax,
      onSetCap: handleSetCap,
      onToggleCoop: handleToggleCoop,
      onBuyEcoNet: handleBuyEcoNet,
      onBuyScrubber: handleBuyScrubber,
      onExecuteTrade: handleExecuteTrade,
      onEndTurn: handleEndTurn,
      onBanquetChoice: handleBanquetChoice,
      onPlayAgain: handleRestart,
      onToggleMute: () => audio.toggleMute(),
      onCloseInspector: () => {
        simState.selectedEntityId = null;
        syncAll();
      }
    });
    ui.setMutedIcon(audio.isMuted());
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#133c55",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [BayScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    game.scene.start("BayScene", {
      simState,
      onSelectEntity: handleSelectEntity,
      onReady: () => {
        bayScene = game.scene.getScene("BayScene");
        ui.markSceneReady();
        syncAll();
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "m" || e.key === "M") {
        ui.setMutedIcon(audio.toggleMute());
      } else if (e.key === "Enter" || e.key === " ") {
        if (simState.screen === "title" && bayScene) {
          e.preventDefault();
          handleStart();
        } else if (simState.screen === "gameover") {
          e.preventDefault();
          handleRestart();
        }
      }
    });
    const handle = {
      state: {
        screen: simState.screen,
        score: simState.score,
        lives: 1,
        turn: simState.turn,
        fishStock: simState.fishStock,
        airQuality: simState.airQuality,
        treasury: simState.treasury,
        cumulativeProfit: simState.cumulativeProfit,
        outcome: simState.outcome,
        player: { x: 0, y: 0 }
      },
      sim(seconds) {
        if (!bayScene) return;
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          bayScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("BayScene");
      },
      resume() {
        game.scene.resume("BayScene");
      },
      startGame: handleStart,
      endTurn: handleEndTurn,
      setTax: handleSetTax,
      setCap: handleSetCap,
      toggleCoop: handleToggleCoop,
      buyEcoNet: handleBuyEcoNet,
      buyScrubber: handleBuyScrubber,
      executeTrade: handleExecuteTrade,
      resolveBanquet: handleBanquetChoice,
      restartGame: handleRestart
    };
    function syncWindowGameState() {
      recomputeWarnings(simState);
      handle.state.screen = simState.screen;
      handle.state.score = simState.score;
      handle.state.lives = simState.outcome === null || simState.outcome === "victory" ? 1 : 0;
      handle.state.turn = simState.turn;
      handle.state.fishStock = simState.fishStock;
      handle.state.airQuality = simState.airQuality;
      handle.state.treasury = simState.treasury;
      handle.state.cumulativeProfit = simState.cumulativeProfit;
      handle.state.outcome = simState.outcome;
      handle.state.warnings = simState.warnings;
      handle.state.heatwaveTurnsLeft = simState.heatwaveTurnsLeft;
      handle.state.activeBanquet = simState.activeBanquet?.id ?? null;
      handle.state.tradesCount = simState.permitTrades.length;
    }
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWlhcXVodC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9CYXlTY2VuZS50cyIsICIuLi9zcmMvc2ltLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJheVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQmF5U2NlbmUnO1xuaW1wb3J0IHtcbiAgQ09PUF9CUk9LRVJfQ09TVCxcbiAgRUNPX05FVF9DT1NULFxuICBTQ1JVQkJFUl9DT1NULFxuICBhZHZhbmNlVHVybixcbiAgYXBwbHlCYW5xdWV0Q2hvaWNlLFxuICBjcmVhdGVJbml0aWFsU2ltU3RhdGUsXG4gIGV4ZWN1dGVQZXJtaXRUcmFkZSxcbiAgZ2VuZXJhdGVQZXJtaXRUcmFkZXMsXG4gIHJlY29tcHV0ZVdhcm5pbmdzLFxufSBmcm9tICcuL3NpbSc7XG5pbXBvcnQgeyBDYXBMZXZlbCwgR2FtZUhhbmRsZSwgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IGxvYWQgZXJyb3JzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBsZXQgc2ltU3RhdGU6IFNpbVN0YXRlID0gY3JlYXRlSW5pdGlhbFNpbVN0YXRlKCd0aXRsZScpO1xuICBsZXQgYmF5U2NlbmU6IEJheVNjZW5lIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3Qgc3luY0FsbCA9ICgpID0+IHtcbiAgICB1aS5yZW5kZXIoc2ltU3RhdGUpO1xuICAgIGJheVNjZW5lPy5zeW5jVmlzdWFsc0Zyb21TdGF0ZSgpO1xuICAgIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgfTtcblxuICBjb25zdCBoYW5kbGVTdGFydCA9ICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGF1ZGlvLnBsYXkoJ3BvbGljeScpO1xuICAgIHNpbVN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBzeW5jQWxsKCk7XG4gIH07XG5cbiAgY29uc3QgaGFuZGxlU2V0VGF4ID0gKHRheDogMCB8IDE1IHwgMzAgfCA0NSkgPT4ge1xuICAgIGlmIChzaW1TdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGF1ZGlvLnBsYXkoJ3BvbGljeScpO1xuICAgIHNpbVN0YXRlLnBvbGljeS5waWdvdXZpYW5UYXggPSB0YXg7XG4gICAgc3luY0FsbCgpO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZVNldENhcCA9IChsZXZlbDogQ2FwTGV2ZWwpID0+IHtcbiAgICBpZiAoc2ltU3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBhdWRpby5wbGF5KCdwb2xpY3knKTtcbiAgICBjb25zdCBwcmV2ID0gc2ltU3RhdGUucG9saWN5LmNhcExldmVsO1xuICAgIHNpbVN0YXRlLnBvbGljeS5jYXBMZXZlbCA9IGxldmVsO1xuICAgIGlmIChsZXZlbCAhPT0gJ29mZicgJiYgcHJldiAhPT0gbGV2ZWwpIHtcbiAgICAgIHNpbVN0YXRlLnBlcm1pdFRyYWRlcyA9IGdlbmVyYXRlUGVybWl0VHJhZGVzKHNpbVN0YXRlKTtcbiAgICB9IGVsc2UgaWYgKGxldmVsID09PSAnb2ZmJykge1xuICAgICAgc2ltU3RhdGUucGVybWl0VHJhZGVzID0gW107XG4gICAgfVxuICAgIHN5bmNBbGwoKTtcbiAgfTtcblxuICBjb25zdCBoYW5kbGVUb2dnbGVDb29wID0gKCkgPT4ge1xuICAgIGlmIChzaW1TdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICghc2ltU3RhdGUucG9saWN5LmNvb3BlcmF0aXZlUXVvdGEpIHtcbiAgICAgIGlmIChzaW1TdGF0ZS50cmVhc3VyeSA8IENPT1BfQlJPS0VSX0NPU1QpIHJldHVybjtcbiAgICAgIHNpbVN0YXRlLnRyZWFzdXJ5IC09IENPT1BfQlJPS0VSX0NPU1Q7XG4gICAgICBzaW1TdGF0ZS5wb2xpY3kuY29vcGVyYXRpdmVRdW90YSA9IHRydWU7XG4gICAgICBhdWRpby5wbGF5KCdwb2xpY3knKTtcbiAgICAgIGJheVNjZW5lPy5zcGF3blBvcHVwKCdib2F0X3NhbHR3aW5kJywgJ0ZsZWV0IENvLW9wIFNpZ25lZCEnLCAnIzJlYzRiNicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzaW1TdGF0ZS5wb2xpY3kuY29vcGVyYXRpdmVRdW90YSA9IGZhbHNlO1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB9XG4gICAgc3luY0FsbCgpO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZUJ1eUVjb05ldCA9IChib2F0SWQ/OiBzdHJpbmcpOiBib29sZWFuID0+IHtcbiAgICBpZiAoc2ltU3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc2ltU3RhdGUudHJlYXN1cnkgPCBFQ09fTkVUX0NPU1QpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0YXJnZXQgPSBib2F0SWRcbiAgICAgID8gc2ltU3RhdGUuYm9hdHMuZmluZCgoYikgPT4gYi5pZCA9PT0gYm9hdElkICYmICFiLmhhc0Vjb05ldHMpXG4gICAgICA6IHNpbVN0YXRlLmJvYXRzLmZpbmQoKGIpID0+ICFiLmhhc0Vjb05ldHMpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm4gZmFsc2U7XG4gICAgc2ltU3RhdGUudHJlYXN1cnkgLT0gRUNPX05FVF9DT1NUO1xuICAgIHRhcmdldC5oYXNFY29OZXRzID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgYmF5U2NlbmU/LnNwYXduUG9wdXAodGFyZ2V0LmlkLCAnRWNvLU5ldHMgSW5zdGFsbGVkIScsICcjNTZkODg0Jyk7XG4gICAgc3luY0FsbCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZUJ1eVNjcnViYmVyID0gKGZhY3RvcnlJZD86IHN0cmluZyk6IGJvb2xlYW4gPT4ge1xuICAgIGlmIChzaW1TdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzaW1TdGF0ZS50cmVhc3VyeSA8IFNDUlVCQkVSX0NPU1QpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB0YXJnZXQgPSBmYWN0b3J5SWRcbiAgICAgID8gc2ltU3RhdGUuZmFjdG9yaWVzLmZpbmQoKGYpID0+IGYuaWQgPT09IGZhY3RvcnlJZCAmJiAhZi5oYXNTY3J1YmJlcnMpXG4gICAgICA6IHNpbVN0YXRlLmZhY3Rvcmllcy5maW5kKChmKSA9PiAhZi5oYXNTY3J1YmJlcnMpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm4gZmFsc2U7XG4gICAgc2ltU3RhdGUudHJlYXN1cnkgLT0gU0NSVUJCRVJfQ09TVDtcbiAgICB0YXJnZXQuaGFzU2NydWJiZXJzID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgYmF5U2NlbmU/LnNwYXduUG9wdXAodGFyZ2V0LmlkLCAnU2NydWJiZXJzIEluc3RhbGxlZCEnLCAnIzU2ZDg4NCcpO1xuICAgIHN5bmNBbGwoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfTtcblxuICBjb25zdCBoYW5kbGVFeGVjdXRlVHJhZGUgPSAodHJhZGVJZDogc3RyaW5nKTogYm9vbGVhbiA9PiB7XG4gICAgaWYgKHNpbVN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdHJhZGUgPSBleGVjdXRlUGVybWl0VHJhZGUoc2ltU3RhdGUsIHRyYWRlSWQpO1xuICAgIGlmICghdHJhZGUpIHJldHVybiBmYWxzZTtcbiAgICBhdWRpby5wbGF5KCd0cmFkZScpO1xuICAgIGJheVNjZW5lPy5zcGF3blBvcHVwKHRyYWRlLmJ1eWVySWQsIGBQZXJtaXQgKyQke3RyYWRlLmVmZmljaWVuY3lHYWlufWAsICcjMmVjNGI2Jyk7XG4gICAgc3luY0FsbCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZUVuZFR1cm4gPSAoKSA9PiB7XG4gICAgaWYgKHNpbVN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNpbVN0YXRlLmFjdGl2ZUJhbnF1ZXQgIT09IG51bGwpIHJldHVybjtcbiAgICBjb25zdCByZXN1bHQgPSBhZHZhbmNlVHVybihzaW1TdGF0ZSk7XG4gICAgaWYgKHJlc3VsdC53b24pIHtcbiAgICAgIGF1ZGlvLnBsYXkoJ3ZpY3RvcnknKTtcbiAgICB9IGVsc2UgaWYgKHJlc3VsdC5jb2xsYXBzZWQpIHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NvbGxhcHNlJyk7XG4gICAgfSBlbHNlIGlmIChyZXN1bHQuYmFucXVldFRyaWdnZXJlZCkge1xuICAgICAgYXVkaW8ucGxheSgnYmFucXVldCcpO1xuICAgIH0gZWxzZSBpZiAocmVzdWx0LmhlYXR3YXZlU3RhcnRlZCkge1xuICAgICAgYXVkaW8ucGxheSgnaGVhdHdhdmUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXVkaW8ucGxheSgndHVybicpO1xuICAgIH1cbiAgICBiYXlTY2VuZT8uZmxhc2hUdXJuRmVlZGJhY2soKTtcbiAgICBzeW5jQWxsKCk7XG4gIH07XG5cbiAgY29uc3QgaGFuZGxlQmFucXVldENob2ljZSA9IChjaG9pY2VJZDogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGFwcGx5QmFucXVldENob2ljZShzaW1TdGF0ZSwgY2hvaWNlSWQpKSB7XG4gICAgICBhdWRpby5wbGF5KCdwb2xpY3knKTtcbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgaGFuZGxlUmVzdGFydCA9ICgpID0+IHtcbiAgICBhdWRpby5wbGF5KCdwb2xpY3knKTtcbiAgICBzaW1TdGF0ZSA9IGNyZWF0ZUluaXRpYWxTaW1TdGF0ZSgncGxheWluZycpO1xuICAgIGlmIChiYXlTY2VuZSkge1xuICAgICAgYmF5U2NlbmUuc2NlbmUucmVzdGFydCh7XG4gICAgICAgIHNpbVN0YXRlLFxuICAgICAgICBvblNlbGVjdEVudGl0eTogaGFuZGxlU2VsZWN0RW50aXR5LFxuICAgICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgICAgdWkubWFya1NjZW5lUmVhZHkoKTtcbiAgICAgICAgICBzeW5jQWxsKCk7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3luY0FsbCgpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBoYW5kbGVTZWxlY3RFbnRpdHkgPSAoaWQ6IHN0cmluZykgPT4ge1xuICAgIGlmIChzaW1TdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgc2ltU3RhdGUuc2VsZWN0ZWRFbnRpdHlJZCA9IHNpbVN0YXRlLnNlbGVjdGVkRW50aXR5SWQgPT09IGlkID8gbnVsbCA6IGlkO1xuICAgIHN5bmNBbGwoKTtcbiAgfTtcblxuICBjb25zdCB1aSA9IG5ldyBVSUNvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6IGhhbmRsZVN0YXJ0LFxuICAgIG9uU2V0VGF4OiBoYW5kbGVTZXRUYXgsXG4gICAgb25TZXRDYXA6IGhhbmRsZVNldENhcCxcbiAgICBvblRvZ2dsZUNvb3A6IGhhbmRsZVRvZ2dsZUNvb3AsXG4gICAgb25CdXlFY29OZXQ6IGhhbmRsZUJ1eUVjb05ldCxcbiAgICBvbkJ1eVNjcnViYmVyOiBoYW5kbGVCdXlTY3J1YmJlcixcbiAgICBvbkV4ZWN1dGVUcmFkZTogaGFuZGxlRXhlY3V0ZVRyYWRlLFxuICAgIG9uRW5kVHVybjogaGFuZGxlRW5kVHVybixcbiAgICBvbkJhbnF1ZXRDaG9pY2U6IGhhbmRsZUJhbnF1ZXRDaG9pY2UsXG4gICAgb25QbGF5QWdhaW46IGhhbmRsZVJlc3RhcnQsXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gICAgb25DbG9zZUluc3BlY3RvcjogKCkgPT4ge1xuICAgICAgc2ltU3RhdGUuc2VsZWN0ZWRFbnRpdHlJZCA9IG51bGw7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgfSk7XG4gIHVpLnNldE11dGVkSWNvbihhdWRpby5pc011dGVkKCkpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzEzM2M1NScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0JheVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gR3VhcmQgV2ViR0wgY29udGV4dCBsb3NzXG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBTdGFydCBCYXlTY2VuZSB3aXRoIGRhdGFcbiAgZ2FtZS5zY2VuZS5zdGFydCgnQmF5U2NlbmUnLCB7XG4gICAgc2ltU3RhdGUsXG4gICAgb25TZWxlY3RFbnRpdHk6IGhhbmRsZVNlbGVjdEVudGl0eSxcbiAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICBiYXlTY2VuZSA9IGdhbWUuc2NlbmUuZ2V0U2NlbmUoJ0JheVNjZW5lJykgYXMgQmF5U2NlbmU7XG4gICAgICB1aS5tYXJrU2NlbmVSZWFkeSgpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoU3BhY2UvRW50ZXIgdG8gc3RhcnQgb3IgYWR2YW5jZSB0dXJuLCBNIHRvIG11dGUpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICB1aS5zZXRNdXRlZEljb24oYXVkaW8udG9nZ2xlTXV0ZSgpKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgIGlmIChzaW1TdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgYmF5U2NlbmUpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBoYW5kbGVTdGFydCgpO1xuICAgICAgfSBlbHNlIGlmIChzaW1TdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBoYW5kbGVSZXN0YXJ0KCk7XG4gICAgICB9XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiBzaW1TdGF0ZS5zY3JlZW4sXG4gICAgICBzY29yZTogc2ltU3RhdGUuc2NvcmUsXG4gICAgICBsaXZlczogMSxcbiAgICAgIHR1cm46IHNpbVN0YXRlLnR1cm4sXG4gICAgICBmaXNoU3RvY2s6IHNpbVN0YXRlLmZpc2hTdG9jayxcbiAgICAgIGFpclF1YWxpdHk6IHNpbVN0YXRlLmFpclF1YWxpdHksXG4gICAgICB0cmVhc3VyeTogc2ltU3RhdGUudHJlYXN1cnksXG4gICAgICBjdW11bGF0aXZlUHJvZml0OiBzaW1TdGF0ZS5jdW11bGF0aXZlUHJvZml0LFxuICAgICAgb3V0Y29tZTogc2ltU3RhdGUub3V0Y29tZSxcbiAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBpZiAoIWJheVNjZW5lKSByZXR1cm47XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGJheVNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQmF5U2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdCYXlTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lOiBoYW5kbGVTdGFydCxcbiAgICBlbmRUdXJuOiBoYW5kbGVFbmRUdXJuLFxuICAgIHNldFRheDogaGFuZGxlU2V0VGF4LFxuICAgIHNldENhcDogaGFuZGxlU2V0Q2FwLFxuICAgIHRvZ2dsZUNvb3A6IGhhbmRsZVRvZ2dsZUNvb3AsXG4gICAgYnV5RWNvTmV0OiBoYW5kbGVCdXlFY29OZXQsXG4gICAgYnV5U2NydWJiZXI6IGhhbmRsZUJ1eVNjcnViYmVyLFxuICAgIGV4ZWN1dGVUcmFkZTogaGFuZGxlRXhlY3V0ZVRyYWRlLFxuICAgIHJlc29sdmVCYW5xdWV0OiBoYW5kbGVCYW5xdWV0Q2hvaWNlLFxuICAgIHJlc3RhcnRHYW1lOiBoYW5kbGVSZXN0YXJ0LFxuICB9O1xuXG4gIGZ1bmN0aW9uIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTogdm9pZCB7XG4gICAgcmVjb21wdXRlV2FybmluZ3Moc2ltU3RhdGUpO1xuICAgIGhhbmRsZS5zdGF0ZS5zY3JlZW4gPSBzaW1TdGF0ZS5zY3JlZW47XG4gICAgaGFuZGxlLnN0YXRlLnNjb3JlID0gc2ltU3RhdGUuc2NvcmU7XG4gICAgaGFuZGxlLnN0YXRlLmxpdmVzID0gc2ltU3RhdGUub3V0Y29tZSA9PT0gbnVsbCB8fCBzaW1TdGF0ZS5vdXRjb21lID09PSAndmljdG9yeScgPyAxIDogMDtcbiAgICBoYW5kbGUuc3RhdGUudHVybiA9IHNpbVN0YXRlLnR1cm47XG4gICAgaGFuZGxlLnN0YXRlLmZpc2hTdG9jayA9IHNpbVN0YXRlLmZpc2hTdG9jaztcbiAgICBoYW5kbGUuc3RhdGUuYWlyUXVhbGl0eSA9IHNpbVN0YXRlLmFpclF1YWxpdHk7XG4gICAgaGFuZGxlLnN0YXRlLnRyZWFzdXJ5ID0gc2ltU3RhdGUudHJlYXN1cnk7XG4gICAgaGFuZGxlLnN0YXRlLmN1bXVsYXRpdmVQcm9maXQgPSBzaW1TdGF0ZS5jdW11bGF0aXZlUHJvZml0O1xuICAgIGhhbmRsZS5zdGF0ZS5vdXRjb21lID0gc2ltU3RhdGUub3V0Y29tZTtcbiAgICBoYW5kbGUuc3RhdGUud2FybmluZ3MgPSBzaW1TdGF0ZS53YXJuaW5ncztcbiAgICBoYW5kbGUuc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgPSBzaW1TdGF0ZS5oZWF0d2F2ZVR1cm5zTGVmdDtcbiAgICBoYW5kbGUuc3RhdGUuYWN0aXZlQmFucXVldCA9IHNpbVN0YXRlLmFjdGl2ZUJhbnF1ZXQ/LmlkID8/IG51bGw7XG4gICAgaGFuZGxlLnN0YXRlLnRyYWRlc0NvdW50ID0gc2ltU3RhdGUucGVybWl0VHJhZGVzLmxlbmd0aDtcbiAgfVxuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RpZGVfYW5kX3RhcmlmZl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29hc3RhbF90aGVtZS5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2JyxcbiAgICAgIHBvbGljeTogJ2Fzc2V0cy9hdWRpby9wb2xpY3lfc3RhbXAud2F2JyxcbiAgICAgIHRyYWRlOiAnYXNzZXRzL2F1ZGlvL3Blcm1pdF90cmFkZS53YXYnLFxuICAgICAgdXBncmFkZTogJ2Fzc2V0cy9hdWRpby91cGdyYWRlX2NoaW1lLndhdicsXG4gICAgICB0dXJuOiAnYXNzZXRzL2F1ZGlvL3R1cm5fYmVsbC53YXYnLFxuICAgICAgaGVhdHdhdmU6ICdhc3NldHMvYXVkaW8vaGVhdHdhdmVfYWxhcm0ud2F2JyxcbiAgICAgIGJhbnF1ZXQ6ICdhc3NldHMvYXVkaW8vYmFucXVldF9mYW5mYXJlLndhdicsXG4gICAgICBjb2xsYXBzZTogJ2Fzc2V0cy9hdWRpby9jb2xsYXBzZV9ob3JuLndhdicsXG4gICAgICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3ZpY3RvcnlfY2hpbWUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBzdHJpbmcsIHJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgeyByYXRlLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ1JJVElDQUxfVEhSRVNIT0xEIH0gZnJvbSAnLi4vc2ltJztcbmltcG9ydCB7IEJvYXRTdGF0ZSwgRmFjdG9yeVN0YXRlLCBTaW1TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEJvYXRWaXN1YWwge1xuICBpZDogc3RyaW5nO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBlY29CYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGFuZ2xlOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIG9yYml0Ung6IG51bWJlcjtcbiAgb3JiaXRSeTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICB3YWtlVGltZXI6IG51bWJlcjtcbiAgYmFzZVNjYWxlTXVsdDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmFjdG9yeVZpc3VhbCB7XG4gIGlkOiBzdHJpbmc7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHdhcm5SaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBzbW9rZVRpbWVyOiBudW1iZXI7XG4gIGlzQ2xlYW5UZXh0dXJlOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgRmlzaFNjaG9vbFZpc3VhbCB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBob21lTm9ybVg6IG51bWJlcjtcbiAgaG9tZU5vcm1ZOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHJ4OiBudW1iZXI7XG4gIHJ5OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTbW9rZVB1ZmYge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzdGFydFNjYWxlOiBudW1iZXI7XG4gIGVuZFNjYWxlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBXYWtlUmluZyB7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmNvbnN0IEJHX1cgPSAyMDQ4O1xuY29uc3QgQkdfSCA9IDEwMjQ7XG5cbmV4cG9ydCBjbGFzcyBCYXlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltU3RhdGUhOiBTaW1TdGF0ZTtcbiAgcHJpdmF0ZSBvblNlbGVjdEVudGl0eSE6IChpZDogc3RyaW5nKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbXVya3lPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBoZWF0T3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgc21vZ0xheWVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjW10gPSBbXTtcbiAgcHJpdmF0ZSBiYXlXYXJuUmluZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG5cbiAgcHJpdmF0ZSBmaXNoVmlzdWFsczogRmlzaFNjaG9vbFZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgYm9hdFZpc3VhbHM6IEJvYXRWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGZhY3RvcnlWaXN1YWxzOiBGYWN0b3J5VmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzbW9rZVB1ZmZzOiBTbW9rZVB1ZmZbXSA9IFtdO1xuICBwcml2YXRlIHdha2VSaW5nczogV2FrZVJpbmdbXSA9IFtdO1xuXG4gIHByaXZhdGUgYmdTY2FsZSA9IDE7XG4gIHByaXZhdGUgYmdPZmZzZXRYID0gMDtcbiAgcHJpdmF0ZSBiZ09mZnNldFkgPSAwO1xuICBwcml2YXRlIHNpbUNsb2NrID0gMDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdCYXlTY2VuZScpO1xuICB9XG5cbiAgaW5pdChkYXRhOiB7XG4gICAgc2ltU3RhdGU6IFNpbVN0YXRlO1xuICAgIG9uU2VsZWN0RW50aXR5OiAoaWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgICBvblJlYWR5PzogKCkgPT4gdm9pZDtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuc2ltU3RhdGUgPSBkYXRhLnNpbVN0YXRlO1xuICAgIHRoaXMub25TZWxlY3RFbnRpdHkgPSBkYXRhLm9uU2VsZWN0RW50aXR5O1xuICAgIHRoaXMub25SZWFkeSA9IGRhdGEub25SZWFkeTtcbiAgICB0aGlzLnNtb2dMYXllciA9IFtdO1xuICAgIHRoaXMuZmlzaFZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmJvYXRWaXN1YWxzID0gW107XG4gICAgdGhpcy5mYWN0b3J5VmlzdWFscyA9IFtdO1xuICAgIHRoaXMuc21va2VQdWZmcyA9IFtdO1xuICAgIHRoaXMud2FrZVJpbmdzID0gW107XG4gICAgdGhpcy5zaW1DbG9jayA9IDA7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29hc3RhbF9iYXknLCAnYXNzZXRzL2JhY2tncm91bmRzL2NvYXN0YWxfYmF5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9hdF9iYXNlJywgJ2Fzc2V0cy9zcHJpdGVzL2JvYXRfYmFzZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JvYXRfY29yYWwnLCAnYXNzZXRzL3Nwcml0ZXMvYm9hdF9jb3JhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JvYXRfZ29sZCcsICdhc3NldHMvc3ByaXRlcy9ib2F0X2dvbGQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib2F0X3RlYWwnLCAnYXNzZXRzL3Nwcml0ZXMvYm9hdF90ZWFsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9hdF9lbWVyYWxkJywgJ2Fzc2V0cy9zcHJpdGVzL2JvYXRfZW1lcmFsZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ZhY3RvcnlfYmFzZScsICdhc3NldHMvc3ByaXRlcy9mYWN0b3J5X2Jhc2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmYWN0b3J5X2NsZWFuJywgJ2Fzc2V0cy9zcHJpdGVzL2ZhY3RvcnlfY2xlYW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmaXNoX3NjaG9vbCcsICdhc3NldHMvc3ByaXRlcy9maXNoX3NjaG9vbC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGNvYXN0YWwgYmF5IGRpb3JhbWFcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvYXN0YWxfYmF5Jykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gRHluYW1pYyBtdXJreSB3YXRlciBvdmVybGF5ICh0aW50cyBiYXkgd2hlbiBmaXNoIHN0b2NrIGRyb3BzKVxuICAgIHRoaXMubXVya3lPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4NGY0NzFkLCAwKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDIpO1xuXG4gICAgLy8gMy4gVW5kZXJ3YXRlciBmaXNoIHNjaG9vbHMgKDEwIHNjaG9vbHMgYWNyb3NzIHRoZSBiYXkpXG4gICAgY29uc3QgZmlzaEFuY2hvcnMgPSBbXG4gICAgICB7IHg6IDAuMTYsIHk6IDAuMzAsIHJ4OiAwLjA0LCByeTogMC4wMywgc3BkOiAwLjUyIH0sXG4gICAgICB7IHg6IDAuMjgsIHk6IDAuNDIsIHJ4OiAwLjA1LCByeTogMC4wMzUsIHNwZDogMC40NSB9LFxuICAgICAgeyB4OiAwLjE4LCB5OiAwLjU2LCByeDogMC4wNDUsIHJ5OiAwLjAzLCBzcGQ6IDAuNTggfSxcbiAgICAgIHsgeDogMC4zNiwgeTogMC42Miwgcng6IDAuMDUsIHJ5OiAwLjAzLCBzcGQ6IDAuNDggfSxcbiAgICAgIHsgeDogMC41MiwgeTogMC41MCwgcng6IDAuMDQ1LCByeTogMC4wMywgc3BkOiAwLjU1IH0sXG4gICAgICB7IHg6IDAuNDQsIHk6IDAuMzMsIHJ4OiAwLjA0LCByeTogMC4wMjgsIHNwZDogMC41MCB9LFxuICAgICAgeyB4OiAwLjI2LCB5OiAwLjc2LCByeDogMC4wNSwgcnk6IDAuMDI1LCBzcGQ6IDAuNDQgfSxcbiAgICAgIHsgeDogMC41MCwgeTogMC43NCwgcng6IDAuMDQsIHJ5OiAwLjAyNSwgc3BkOiAwLjUzIH0sXG4gICAgICB7IHg6IDAuMTIsIHk6IDAuNDQsIHJ4OiAwLjAzNSwgcnk6IDAuMDMsIHNwZDogMC40NyB9LFxuICAgICAgeyB4OiAwLjYxLCB5OiAwLjQ0LCByeDogMC4wMzUsIHJ5OiAwLjAyNSwgc3BkOiAwLjUxIH0sXG4gICAgXTtcbiAgICBmaXNoQW5jaG9ycy5mb3JFYWNoKChhLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdmaXNoX3NjaG9vbCcpXG4gICAgICAgIC5zZXREZXB0aCgzKVxuICAgICAgICAuc2V0QWxwaGEoMC43NSlcbiAgICAgICAgLnNldFRpbnQoMHhjOGY3ZmYpO1xuICAgICAgdGhpcy5maXNoVmlzdWFscy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBzcCxcbiAgICAgICAgaG9tZU5vcm1YOiBhLngsXG4gICAgICAgIGhvbWVOb3JtWTogYS55LFxuICAgICAgICBwaGFzZTogaWR4ICogMC44NSxcbiAgICAgICAgc3BlZWQ6IGEuc3BkLFxuICAgICAgICByeDogYS5yeCxcbiAgICAgICAgcnk6IGEucnksXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIDQuIEJheSBlY29sb2dpY2FsIHdhcm5pbmcgcmluZyAocHVsc2VzIHdoZW4gZmlzaCBzdG9jayA8PSAyNSUpXG4gICAgdGhpcy5iYXlXYXJuUmluZyA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKDAsIDAsIDEyMCwgMHhmZjRkNGQsIDApXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoNCwgMHhmZjU5NWUsIDAuODUpXG4gICAgICAuc2V0RGVwdGgoNClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDUuIEZpdmUgZGlzdGluY3QgZmlzaGluZyBib2F0c1xuICAgIHRoaXMuc2ltU3RhdGUuYm9hdHMuZm9yRWFjaCgoYm9hdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAwLCAzNCwgMHhmZmZmZmYsIDApXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgzLCBQaGFzZXIuRGlzcGxheS5Db2xvci5IZXhTdHJpbmdUb0NvbG9yKGJvYXQuY29sb3JIZXgpLmNvbG9yLCAwLjg1KVxuICAgICAgICAuc2V0RGVwdGgoNilcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgYm9hdC50ZXh0dXJlS2V5KVxuICAgICAgICAuc2V0RGVwdGgoNylcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgdGhpcy5vblNlbGVjdEVudGl0eShib2F0LmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGJvYXQubmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmOGY0ZTgnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTAsIDI2LCA0MSwgMC43MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgICBjb25zdCBlY29CYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICdFQ08nLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyMwNzIyMTInLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyM1NmQ4ODQnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMSB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDkpXG4gICAgICAgIC5zZXRWaXNpYmxlKGJvYXQuaGFzRWNvTmV0cyk7XG5cbiAgICAgIC8vIGJvYXRfZ29sZC5wbmcgaGFzIDUxMngxMjggY2FudmFzIHdpdGggYm9keSBoZWlnaHQgMTE4IHZzIGJhc2UgOTcgLT4gMC44MjIgc2NhbGUgbWF0Y2hcbiAgICAgIGNvbnN0IGJhc2VTY2FsZU11bHQgPSBib2F0LnRleHR1cmVLZXkgPT09ICdib2F0X2dvbGQnID8gOTcgLyAxMTggOiAxLjA7XG5cbiAgICAgIHRoaXMuYm9hdFZpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBib2F0LmlkLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBlY29CYWRnZSxcbiAgICAgICAgcmluZyxcbiAgICAgICAgYW5nbGU6IGlkeCAqIDEuMSxcbiAgICAgICAgcGhhc2U6IGlkeCAqIDEuMzUsXG4gICAgICAgIG9yYml0Ung6IDAuMDQyICsgKGlkeCAlIDMpICogMC4wMTQsXG4gICAgICAgIG9yYml0Unk6IDAuMDM1ICsgKGlkeCAlIDIpICogMC4wMTUsXG4gICAgICAgIHNwZWVkOiAwLjM2ICsgKGlkeCAlIDMpICogMC4wOCxcbiAgICAgICAgd2FrZVRpbWVyOiBpZHggKiAwLjEyLFxuICAgICAgICBiYXNlU2NhbGVNdWx0LFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyA2LiBGb3VyIHNob3JlbGluZSBmYWN0b3JpZXNcbiAgICB0aGlzLnNpbVN0YXRlLmZhY3Rvcmllcy5mb3JFYWNoKChmYWMpID0+IHtcbiAgICAgIGNvbnN0IHdhcm5SaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAwLCA0OCwgMHhmZjU5NWUsIDApXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgzLCAweGZmNTk1ZSwgMC45KVxuICAgICAgICAuc2V0RGVwdGgoNylcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgZmFjLmhhc1NjcnViYmVycyA/ICdmYWN0b3J5X2NsZWFuJyA6ICdmYWN0b3J5X2Jhc2UnKVxuICAgICAgICAuc2V0RGVwdGgoOClcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgdGhpcy5vblNlbGVjdEVudGl0eShmYWMuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgZmFjLm5hbWUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZkMTY2JyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDEwLCAyNiwgNDEsIDAuNzgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDIgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICAgIHRoaXMuZmFjdG9yeVZpc3VhbHMucHVzaCh7XG4gICAgICAgIGlkOiBmYWMuaWQsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgbGFiZWwsXG4gICAgICAgIHdhcm5SaW5nLFxuICAgICAgICBzbW9rZVRpbWVyOiBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgaXNDbGVhblRleHR1cmU6IGZhYy5oYXNTY3J1YmJlcnMsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIDcuIEFtYmllbnQgc21vZyBjbG91ZCBwdWZmcyBkcmlmdGluZyBhY3Jvc3MgdGhlIHVwcGVyIGJheS90b3duXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBjbG91ZCA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoMCwgMCwgNzAgKyAoaSAlIDQpICogMzIsIDB4M2I0MDQ1LCAwKVxuICAgICAgICAuc2V0RGVwdGgoMTQpO1xuICAgICAgY2xvdWQuc2V0RGF0YSgnbngnLCAwLjEgKyAoKGkgKiAwLjA5KSAlIDAuODUpKTtcbiAgICAgIGNsb3VkLnNldERhdGEoJ255JywgMC4xMiArICgoaSAqIDAuMTMpICUgMC43MikpO1xuICAgICAgY2xvdWQuc2V0RGF0YSgnc3BkJywgMC4wMDggKyAoaSAlIDMpICogMC4wMDQpO1xuICAgICAgdGhpcy5zbW9nTGF5ZXIucHVzaChjbG91ZCk7XG4gICAgfVxuXG4gICAgLy8gOC4gSGVhdHdhdmUgc2hpbW1lciBvdmVybGF5XG4gICAgdGhpcy5oZWF0T3ZlcmxheSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwMCwgMTAwLCAweGZmN2IyNSwgMClcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyBJbml0aWFsIHJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRXb3JsZCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0V29ybGQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc3luY1Zpc3VhbHNGcm9tU3RhdGUoKTtcbiAgICBpZiAodGhpcy5vblJlYWR5KSB0aGlzLm9uUmVhZHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbm9ybVRvV29ybGQobng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuYmdPZmZzZXRYICsgbnggKiBCR19XICogdGhpcy5iZ1NjYWxlLFxuICAgICAgeTogdGhpcy5iZ09mZnNldFkgKyBueSAqIEJHX0ggKiB0aGlzLmJnU2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0V29ybGQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBDb3Zlci1maXQgMjA0OHgxMDI0IGNvYXN0YWwgYmF5IGRpb3JhbWEgY2xlYW5seSBhY3Jvc3MgYW55IGFzcGVjdCByYXRpb1xuICAgIGNvbnN0IHNjYWxlWCA9IHcgLyBCR19XO1xuICAgIGNvbnN0IHNjYWxlWSA9IGggLyBCR19IO1xuICAgIHRoaXMuYmdTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKTtcblxuICAgIC8vIFNsaWdodGx5IGZhdm9yIHNob3dpbmcgdGhlIHJpZ2h0LXNpZGUgdG93bi9mYWN0b3JpZXMgb24gbmFycm93IHNjcmVlbnNcbiAgICBjb25zdCByZW5kZXJlZFcgPSBCR19XICogdGhpcy5iZ1NjYWxlO1xuICAgIGNvbnN0IHJlbmRlcmVkSCA9IEJHX0ggKiB0aGlzLmJnU2NhbGU7XG4gICAgdGhpcy5iZ09mZnNldFggPSAodyAtIHJlbmRlcmVkVykgKiAwLjYyO1xuICAgIHRoaXMuYmdPZmZzZXRZID0gKGggLSByZW5kZXJlZEgpICogMC41O1xuXG4gICAgdGhpcy5iZy5zZXRQb3NpdGlvbih0aGlzLmJnT2Zmc2V0WCwgdGhpcy5iZ09mZnNldFkpLnNldFNjYWxlKHRoaXMuYmdTY2FsZSk7XG5cbiAgICB0aGlzLm11cmt5T3ZlcmxheS5zZXRQb3NpdGlvbigwLCAwKS5zZXRTaXplKHcsIGgpO1xuICAgIHRoaXMuaGVhdE92ZXJsYXkuc2V0UG9zaXRpb24oMCwgMCkuc2V0U2l6ZSh3LCBoKTtcblxuICAgIGNvbnN0IGJheUNlbnRlciA9IHRoaXMubm9ybVRvV29ybGQoMC4zNiwgMC41NCk7XG4gICAgdGhpcy5iYXlXYXJuUmluZy5zZXRQb3NpdGlvbihiYXlDZW50ZXIueCwgYmF5Q2VudGVyLnkpO1xuXG4gICAgLy8gU2NhbGUgYm9hdHMgJiBmYWN0b3JpZXMgcHJvcG9ydGlvbmFsbHkgdG8gZGlvcmFtYSBzY2FsZVxuICAgIGNvbnN0IGJvYXRCYXNlU2NhbGUgPSAwLjQwICogdGhpcy5iZ1NjYWxlO1xuICAgIHRoaXMuYm9hdFZpc3VhbHMuZm9yRWFjaCgoYnYpID0+IHtcbiAgICAgIGJ2LnNwcml0ZS5zZXRTY2FsZShib2F0QmFzZVNjYWxlICogYnYuYmFzZVNjYWxlTXVsdCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmYWNCYXNlU2NhbGUgPSAwLjQ0ICogdGhpcy5iZ1NjYWxlO1xuICAgIHRoaXMuZmFjdG9yeVZpc3VhbHMuZm9yRWFjaCgoZnYsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZmFjID0gdGhpcy5zaW1TdGF0ZS5mYWN0b3JpZXNbaWR4XTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvV29ybGQoZmFjLm5vcm1YLCBmYWMubm9ybVkpO1xuICAgICAgZnYuc3ByaXRlLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICAvLyBmYWN0b3J5X2NsZWFuLnBuZyBpcyA1MTJ4NTEyIHdpdGggYm9keSBoZWlnaHQgMjU1IHZzIGZhY3RvcnlfYmFzZSAyNDFcbiAgICAgIGNvbnN0IGNsZWFuTXVsdCA9IGZ2LmlzQ2xlYW5UZXh0dXJlID8gMjQxIC8gMjU1IDogMS4wO1xuICAgICAgZnYuc3ByaXRlLnNldFNjYWxlKGZhY0Jhc2VTY2FsZSAqIGNsZWFuTXVsdCk7XG4gICAgICBmdi5sYWJlbC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyA0NCAqIHRoaXMuYmdTY2FsZSk7XG4gICAgICBmdi53YXJuUmluZy5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFJhZGl1cyg1MiAqIHRoaXMuYmdTY2FsZSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaXNoU2NhbGUgPSAwLjI0ICogdGhpcy5iZ1NjYWxlO1xuICAgIHRoaXMuZmlzaFZpc3VhbHMuZm9yRWFjaCgoZnYpID0+IHtcbiAgICAgIGZ2LnNwcml0ZS5zZXRTY2FsZShmaXNoU2NhbGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN5bmNWaXN1YWxzRnJvbVN0YXRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgY29uc3QgZmFjQmFzZVNjYWxlID0gMC40NCAqIHRoaXMuYmdTY2FsZTtcbiAgICB0aGlzLmZhY3RvcnlWaXN1YWxzLmZvckVhY2goKGZ2LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGZhYyA9IHRoaXMuc2ltU3RhdGUuZmFjdG9yaWVzW2lkeF07XG4gICAgICBpZiAoIWZhYykgcmV0dXJuO1xuICAgICAgaWYgKGZhYy5oYXNTY3J1YmJlcnMgJiYgIWZ2LmlzQ2xlYW5UZXh0dXJlKSB7XG4gICAgICAgIGZ2LmlzQ2xlYW5UZXh0dXJlID0gdHJ1ZTtcbiAgICAgICAgZnYuc3ByaXRlLnNldFRleHR1cmUoJ2ZhY3RvcnlfY2xlYW4nKTtcbiAgICAgICAgZnYuc3ByaXRlLnNldFNjYWxlKGZhY0Jhc2VTY2FsZSAqICgyNDEgLyAyNTUpKTtcbiAgICAgIH0gZWxzZSBpZiAoIWZhYy5oYXNTY3J1YmJlcnMgJiYgZnYuaXNDbGVhblRleHR1cmUpIHtcbiAgICAgICAgZnYuaXNDbGVhblRleHR1cmUgPSBmYWxzZTtcbiAgICAgICAgZnYuc3ByaXRlLnNldFRleHR1cmUoJ2ZhY3RvcnlfYmFzZScpO1xuICAgICAgICBmdi5zcHJpdGUuc2V0U2NhbGUoZmFjQmFzZVNjYWxlKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnNpbVN0YXRlLnNlbGVjdGVkRW50aXR5SWQgPT09IGZhYy5pZDtcbiAgICAgIGNvbnN0IGlzQ3JpdGljYWxBaXIgPSB0aGlzLnNpbVN0YXRlLmFpclF1YWxpdHkgPD0gQ1JJVElDQUxfVEhSRVNIT0xEO1xuICAgICAgZnYud2FyblJpbmcuc2V0VmlzaWJsZShpc1NlbGVjdGVkIHx8IGlzQ3JpdGljYWxBaXIpO1xuICAgICAgZnYud2FyblJpbmcuc2V0U3Ryb2tlU3R5bGUoXG4gICAgICAgIDMsXG4gICAgICAgIGlzU2VsZWN0ZWQgPyAweGY0Yjk0MiA6IDB4ZmY1OTVlLFxuICAgICAgICBpc1NlbGVjdGVkID8gMC45NSA6IDAuODVcbiAgICAgICk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJvYXRWaXN1YWxzLmZvckVhY2goKGJ2LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJvYXQgPSB0aGlzLnNpbVN0YXRlLmJvYXRzW2lkeF07XG4gICAgICBpZiAoIWJvYXQpIHJldHVybjtcbiAgICAgIGJ2LmVjb0JhZGdlLnNldFZpc2libGUoYm9hdC5oYXNFY29OZXRzKTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnNpbVN0YXRlLnNlbGVjdGVkRW50aXR5SWQgPT09IGJvYXQuaWQ7XG4gICAgICBidi5yaW5nLnNldFZpc2libGUoaXNTZWxlY3RlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgbXVya3kgd2F0ZXIgdGludCBiYXNlZCBvbiBmaXNoIHN0b2NrXG4gICAgY29uc3QgZmlzaERlZmljaXQgPSBNYXRoLm1heCgwLCAoNzggLSB0aGlzLnNpbVN0YXRlLmZpc2hTdG9jaykgLyA3OCk7XG4gICAgdGhpcy5tdXJreU92ZXJsYXkuc2V0QWxwaGEoZmlzaERlZmljaXQgKiAwLjQyKTtcblxuICAgIC8vIFVwZGF0ZSBmaXNoIHNjaG9vbCB2aXNpYmlsaXR5IGJhc2VkIG9uIGZpc2hTdG9ja1xuICAgIGNvbnN0IHZpc2libGVTY2hvb2xzID0gTWF0aC5jZWlsKCh0aGlzLnNpbVN0YXRlLmZpc2hTdG9jayAvIDEwMCkgKiB0aGlzLmZpc2hWaXN1YWxzLmxlbmd0aCk7XG4gICAgdGhpcy5maXNoVmlzdWFscy5mb3JFYWNoKChmdiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBhY3RpdmUgPSBpZHggPCB2aXNpYmxlU2Nob29scyAmJiB0aGlzLnNpbVN0YXRlLmZpc2hTdG9jayA+IDI7XG4gICAgICBmdi5zcHJpdGUuc2V0VmlzaWJsZShhY3RpdmUpO1xuICAgICAgZnYuc3ByaXRlLnNldEFscGhhKGFjdGl2ZSA/IDAuNDUgKyAwLjM1ICogKHRoaXMuc2ltU3RhdGUuZmlzaFN0b2NrIC8gMTAwKSA6IDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iYXlXYXJuUmluZy5zZXRWaXNpYmxlKHRoaXMuc2ltU3RhdGUuZmlzaFN0b2NrIDw9IENSSVRJQ0FMX1RIUkVTSE9MRCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25Qb3B1cCh0YXJnZXRJZDogc3RyaW5nLCB0ZXh0OiBzdHJpbmcsIGNvbG9yID0gJyNmZmQxNjYnKTogdm9pZCB7XG4gICAgbGV0IHggPSB0aGlzLnNjYWxlLndpZHRoICogMC41O1xuICAgIGxldCB5ID0gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjQ1O1xuXG4gICAgY29uc3QgYnYgPSB0aGlzLmJvYXRWaXN1YWxzLmZpbmQoKGIpID0+IGIuaWQgPT09IHRhcmdldElkKTtcbiAgICBpZiAoYnYpIHtcbiAgICAgIHggPSBidi5zcHJpdGUueDtcbiAgICAgIHkgPSBidi5zcHJpdGUueSAtIDI0O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBmdiA9IHRoaXMuZmFjdG9yeVZpc3VhbHMuZmluZCgoZikgPT4gZi5pZCA9PT0gdGFyZ2V0SWQpO1xuICAgICAgaWYgKGZ2KSB7XG4gICAgICAgIHggPSBmdi5zcHJpdGUueDtcbiAgICAgICAgeSA9IGZ2LnNwcml0ZS55IC0gMzY7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMGExYzJiJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDI1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0eHQsXG4gICAgICB5OiB5IC0gNDYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMzUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBmbGFzaFR1cm5GZWVkYmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVN0YXRlLmJvYXRzLmZvckVhY2goKGIpID0+IHtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cChiLmlkLCBgKyQke2IucHJpdmF0ZVByb2ZpdH1gLCAnIzgwZWQ5OScpO1xuICAgIH0pO1xuICAgIHRoaXMuc2ltU3RhdGUuZmFjdG9yaWVzLmZvckVhY2goKGYpID0+IHtcbiAgICAgIHRoaXMuc3Bhd25Qb3B1cChmLmlkLCBgKyQke2YucHJpdmF0ZVByb2ZpdH1gLCAnI2ZmZDE2NicpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbUNsb2NrICs9IGR0U2VjO1xuXG4gICAgLy8gMS4gQW5pbWF0ZSBmaXNoIHNjaG9vbHNcbiAgICB0aGlzLmZpc2hWaXN1YWxzLmZvckVhY2goKGZ2KSA9PiB7XG4gICAgICBpZiAoIWZ2LnNwcml0ZS52aXNpYmxlKSByZXR1cm47XG4gICAgICBjb25zdCB0ID0gdGhpcy5zaW1DbG9jayAqIGZ2LnNwZWVkICsgZnYucGhhc2U7XG4gICAgICBjb25zdCBueCA9IGZ2LmhvbWVOb3JtWCArIE1hdGguY29zKHQpICogZnYucng7XG4gICAgICBjb25zdCBueSA9IGZ2LmhvbWVOb3JtWSArIE1hdGguc2luKHQgKiAxLjE1KSAqIGZ2LnJ5O1xuICAgICAgY29uc3QgZHggPSAtTWF0aC5zaW4odCkgKiBmdi5yeDtcbiAgICAgIGNvbnN0IGR5ID0gTWF0aC5jb3ModCAqIDEuMTUpICogZnYucnkgKiAxLjE1O1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChueCwgbnkpO1xuICAgICAgZnYuc3ByaXRlLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgICBmdi5zcHJpdGUuc2V0Um90YXRpb24oTWF0aC5hdGFuMihkeSwgZHgpKTtcbiAgICB9KTtcblxuICAgIC8vIDIuIEFuaW1hdGUgNSBmaXNoaW5nIGJvYXRzIChzbW9vdGggcGF0cm9sICsgZ2VudGxlIGJvYmJpbmcgKyB3YWtlIHJpbmdzKVxuICAgIHRoaXMuYm9hdFZpc3VhbHMuZm9yRWFjaCgoYnYsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYm9hdDogQm9hdFN0YXRlIHwgdW5kZWZpbmVkID0gdGhpcy5zaW1TdGF0ZS5ib2F0c1tpZHhdO1xuICAgICAgaWYgKCFib2F0KSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHQgPSB0aGlzLnNpbUNsb2NrICogYnYuc3BlZWQgKyBidi5waGFzZTtcbiAgICAgIGNvbnN0IG54ID0gYm9hdC5ob21lTm9ybVggKyBNYXRoLmNvcyh0KSAqIGJ2Lm9yYml0Ung7XG4gICAgICBjb25zdCBueSA9IGJvYXQuaG9tZU5vcm1ZICsgTWF0aC5zaW4odCAqIDAuODUpICogYnYub3JiaXRSeTtcbiAgICAgIGNvbnN0IGR4ID0gLU1hdGguc2luKHQpICogYnYub3JiaXRSeDtcbiAgICAgIGNvbnN0IGR5ID0gTWF0aC5jb3ModCAqIDAuODUpICogYnYub3JiaXRSeSAqIDAuODU7XG5cbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvV29ybGQobngsIG55KTtcbiAgICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLnNpbUNsb2NrICogMy4xICsgaWR4KSAqIDIuMjtcbiAgICAgIGJ2LnNwcml0ZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyBib2JZKTtcbiAgICAgIGJ2LmFuZ2xlID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuICAgICAgYnYuc3ByaXRlLnNldFJvdGF0aW9uKGJ2LmFuZ2xlKTtcblxuICAgICAgYnYucmluZy5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyBib2JZKTtcbiAgICAgIGJ2LmxhYmVsLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSArIDI0ICogdGhpcy5iZ1NjYWxlKTtcbiAgICAgIGJ2LmVjb0JhZGdlLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSAtIDIyICogdGhpcy5iZ1NjYWxlKTtcblxuICAgICAgLy8gU3VidGxlIGJvYXQgd2FrZSByaXBwbGVzXG4gICAgICBidi53YWtlVGltZXIgLT0gZHRTZWM7XG4gICAgICBpZiAoYnYud2FrZVRpbWVyIDw9IDAgJiYgdGhpcy53YWtlUmluZ3MubGVuZ3RoIDwgMzYpIHtcbiAgICAgICAgYnYud2FrZVRpbWVyID0gMC40MjtcbiAgICAgICAgY29uc3Qgc3Rlcm5YID0gcG9zLnggLSBNYXRoLmNvcyhidi5hbmdsZSkgKiAyNCAqIHRoaXMuYmdTY2FsZTtcbiAgICAgICAgY29uc3Qgc3Rlcm5ZID0gcG9zLnkgLSBNYXRoLnNpbihidi5hbmdsZSkgKiAyNCAqIHRoaXMuYmdTY2FsZTtcbiAgICAgICAgY29uc3Qgd2FrZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLmNpcmNsZShzdGVyblgsIHN0ZXJuWSwgNSAqIHRoaXMuYmdTY2FsZSwgMHhmZmZmZmYsIDApXG4gICAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNiwgMHhkZmY4ZmYsIDAuNTUpXG4gICAgICAgICAgLnNldERlcHRoKDUpO1xuICAgICAgICB0aGlzLndha2VSaW5ncy5wdXNoKHsgZ2Z4OiB3YWtlLCBsaWZlOiAwLCBtYXhMaWZlOiAxLjEgfSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgd2FrZSByaW5nc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLndha2VSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMud2FrZVJpbmdzW2ldO1xuICAgICAgdy5saWZlICs9IGR0U2VjO1xuICAgICAgY29uc3QgcCA9IHcubGlmZSAvIHcubWF4TGlmZTtcbiAgICAgIGlmIChwID49IDEpIHtcbiAgICAgICAgdy5nZnguZGVzdHJveSgpO1xuICAgICAgICB0aGlzLndha2VSaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB3LmdmeC5zZXRTY2FsZSgxICsgcCAqIDIuMyk7XG4gICAgICAgIHcuZ2Z4LnNldEFscGhhKCgxIC0gcCkgKiAwLjU1KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBGYWN0b3J5IHNtb2tlIHBsdW1lcyAoc2NhbGUgZGVuc2l0eSAmIGRhcmtuZXNzIGJ5IGVtaXNzaW9ucylcbiAgICB0aGlzLmZhY3RvcnlWaXN1YWxzLmZvckVhY2goKGZ2LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGZhYzogRmFjdG9yeVN0YXRlIHwgdW5kZWZpbmVkID0gdGhpcy5zaW1TdGF0ZS5mYWN0b3JpZXNbaWR4XTtcbiAgICAgIGlmICghZmFjKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IGVtaXRSYXRpbyA9IE1hdGgubWF4KDAuMjUsIE1hdGgubWluKDEuNCwgZmFjLmFjdHVhbEVtaXNzaW9uIC8gNS41KSk7XG4gICAgICBmdi5zbW9rZVRpbWVyIC09IGR0U2VjICogZW1pdFJhdGlvO1xuICAgICAgaWYgKGZ2LnNtb2tlVGltZXIgPD0gMCAmJiB0aGlzLnNtb2tlUHVmZnMubGVuZ3RoIDwgNjUpIHtcbiAgICAgICAgZnYuc21va2VUaW1lciA9IGZhYy5oYXNTY3J1YmJlcnMgPyAwLjU1IDogMC4yNDtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChmYWMubm9ybVgsIGZhYy5ub3JtWSk7XG4gICAgICAgIGNvbnN0IHN0YWNrT2Zmc2V0WCA9IChNYXRoLnJhbmRvbSgpID4gMC41ID8gMTQgOiAyNikgKiB0aGlzLmJnU2NhbGU7XG4gICAgICAgIGNvbnN0IHN0YWNrT2Zmc2V0WSA9IC0yMiAqIHRoaXMuYmdTY2FsZTtcblxuICAgICAgICBjb25zdCBwdWZmQ29sb3IgPSBmYWMuaGFzU2NydWJiZXJzXG4gICAgICAgICAgPyAweGRjZThlZVxuICAgICAgICAgIDogdGhpcy5zaW1TdGF0ZS5haXJRdWFsaXR5IDwgNDVcbiAgICAgICAgICAgID8gMHgyZDMwMzNcbiAgICAgICAgICAgIDogMHg1NDU5NWU7XG4gICAgICAgIGNvbnN0IHB1ZmZBbHBoYSA9IGZhYy5oYXNTY3J1YmJlcnMgPyAwLjM1IDogMC42MjtcbiAgICAgICAgY29uc3QgcHVmZiA9IHRoaXMuYWRkXG4gICAgICAgICAgLmNpcmNsZShwb3MueCArIHN0YWNrT2Zmc2V0WCwgcG9zLnkgKyBzdGFja09mZnNldFksIDEwICogdGhpcy5iZ1NjYWxlLCBwdWZmQ29sb3IsIHB1ZmZBbHBoYSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTIpO1xuXG4gICAgICAgIHRoaXMuc21va2VQdWZmcy5wdXNoKHtcbiAgICAgICAgICBnZng6IHB1ZmYsXG4gICAgICAgICAgdng6ICgtMTggLSBNYXRoLnJhbmRvbSgpICogMTYpICogdGhpcy5iZ1NjYWxlLFxuICAgICAgICAgIHZ5OiAoLTE0IC0gTWF0aC5yYW5kb20oKSAqIDE0KSAqIHRoaXMuYmdTY2FsZSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAwLjgsXG4gICAgICAgICAgc3RhcnRTY2FsZTogMC43LFxuICAgICAgICAgIGVuZFNjYWxlOiBmYWMuaGFzU2NydWJiZXJzID8gMS44IDogMy4yLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgaWYgKGZ2Lndhcm5SaW5nLnZpc2libGUpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuc2ltQ2xvY2sgKiA1LjIpO1xuICAgICAgICBmdi53YXJuUmluZy5zZXRBbHBoYShwdWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgc21va2UgcHVmZnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zbW9rZVB1ZmZzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zbW9rZVB1ZmZzW2ldO1xuICAgICAgcy5saWZlICs9IGR0U2VjO1xuICAgICAgY29uc3QgcCA9IHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIGlmIChwID49IDEpIHtcbiAgICAgICAgcy5nZnguZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNtb2tlUHVmZnMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcy5nZngueCArPSBzLnZ4ICogZHRTZWM7XG4gICAgICAgIHMuZ2Z4LnkgKz0gcy52eSAqIGR0U2VjO1xuICAgICAgICBzLmdmeC5zZXRTY2FsZShzLnN0YXJ0U2NhbGUgKyAocy5lbmRTY2FsZSAtIHMuc3RhcnRTY2FsZSkgKiBwKTtcbiAgICAgICAgcy5nZnguc2V0QWxwaGEoKDEgLSBwKSAqIDAuNTUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEFtYmllbnQgc21vZyBoYXplIGRyaWZ0aW5nIG92ZXIgYmF5IHdoZW4gYWlyUXVhbGl0eSA8IDc1JVxuICAgIGNvbnN0IHNtb2dTZXZlcml0eSA9IE1hdGgubWF4KDAsICg3NiAtIHRoaXMuc2ltU3RhdGUuYWlyUXVhbGl0eSkgLyA3Nik7XG4gICAgdGhpcy5zbW9nTGF5ZXIuZm9yRWFjaCgoY2xvdWQpID0+IHtcbiAgICAgIGxldCBueCA9IChjbG91ZC5nZXREYXRhKCdueCcpIGFzIG51bWJlcikgLSAoY2xvdWQuZ2V0RGF0YSgnc3BkJykgYXMgbnVtYmVyKSAqIGR0U2VjO1xuICAgICAgaWYgKG54IDwgLTAuMSkgbnggPSAxLjE7XG4gICAgICBjbG91ZC5zZXREYXRhKCdueCcsIG54KTtcbiAgICAgIGNvbnN0IG55ID0gY2xvdWQuZ2V0RGF0YSgnbnknKSBhcyBudW1iZXI7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLm5vcm1Ub1dvcmxkKG54LCBueSk7XG4gICAgICBjbG91ZC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgY2xvdWQuc2V0QWxwaGEoc21vZ1NldmVyaXR5ICogMC4yOCk7XG4gICAgfSk7XG5cbiAgICAvLyA1LiBIZWF0d2F2ZSBzaGltbWVyICYgYmF5IHdhcm5pbmcgcmluZyBwdWxzZVxuICAgIGlmICh0aGlzLnNpbVN0YXRlLmhlYXR3YXZlVHVybnNMZWZ0ID4gMCkge1xuICAgICAgY29uc3Qgc2hpbW1lciA9IDAuMTIgKyAwLjA2ICogTWF0aC5zaW4odGhpcy5zaW1DbG9jayAqIDMuNSk7XG4gICAgICB0aGlzLmhlYXRPdmVybGF5LnNldEFscGhhKHNoaW1tZXIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhlYXRPdmVybGF5LnNldEFscGhhKDApO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmJheVdhcm5SaW5nLnZpc2libGUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC40ICsgMC41NSAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMuc2ltQ2xvY2sgKiA0LjIpKTtcbiAgICAgIHRoaXMuYmF5V2FyblJpbmcuc2V0QWxwaGEocHVsc2UpO1xuICAgICAgdGhpcy5iYXlXYXJuUmluZy5zZXRTY2FsZSgwLjk1ICsgMC4xICogTWF0aC5zaW4odGhpcy5zaW1DbG9jayAqIDQuMikpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHRTZWMpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQmFucXVldEV2ZW50LFxuICBCb2F0U3RhdGUsXG4gIENhcExldmVsLFxuICBGYWN0b3J5U3RhdGUsXG4gIFBlcm1pdFRyYWRlT2ZmZXIsXG4gIFNlYXNvbk5hbWUsXG4gIFNpbVN0YXRlLFxuICBUdXJuRm9yZWNhc3QsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRUNPX05FVF9DT1NUID0gMTQwO1xuZXhwb3J0IGNvbnN0IFNDUlVCQkVSX0NPU1QgPSAxNjA7XG5leHBvcnQgY29uc3QgQ09PUF9CUk9LRVJfQ09TVCA9IDYwO1xuZXhwb3J0IGNvbnN0IENSSVRJQ0FMX1RIUkVTSE9MRCA9IDI1O1xuZXhwb3J0IGNvbnN0IE1BWF9UVVJOUyA9IDEyO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2Vhc29uRm9yVHVybih0dXJuOiBudW1iZXIpOiBTZWFzb25OYW1lIHtcbiAgaWYgKHR1cm4gPD0gMykgcmV0dXJuICdTcHJpbmcnO1xuICBpZiAodHVybiA8PSA2KSByZXR1cm4gJ1N1bW1lcic7XG4gIGlmICh0dXJuIDw9IDkpIHJldHVybiAnQXV0dW1uJztcbiAgcmV0dXJuICdXaW50ZXInO1xufVxuXG5mdW5jdGlvbiBjcmVhdGVJbml0aWFsQm9hdHMoKTogQm9hdFN0YXRlW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnYm9hdF9ndWxsd2luZycsXG4gICAgICBuYW1lOiAnUy5TLiBHdWxsd2luZycsXG4gICAgICBjYXB0YWluOiAnQ2FwdC4gTWFyYScsXG4gICAgICBjb2xvckhleDogJyNFODVENEEnLFxuICAgICAgdGV4dHVyZUtleTogJ2JvYXRfY29yYWwnLFxuICAgICAgYmFzZUNhdGNoOiA1LjIsXG4gICAgICBhY3R1YWxDYXRjaDogNS4yLFxuICAgICAgcHJpdmF0ZVByb2ZpdDogNjgsXG4gICAgICBoYXNFY29OZXRzOiBmYWxzZSxcbiAgICAgIHBlcm1pdFF1b3RhOiA1LjIsXG4gICAgICBwZXJtaXREZWx0YTogMCxcbiAgICAgIHNhdGlzZmFjdGlvbjogNzUsXG4gICAgICBob21lTm9ybVg6IDAuMjQsXG4gICAgICBob21lTm9ybVk6IDAuMzQsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2JvYXRfdGlkZWJyZWFrZXInLFxuICAgICAgbmFtZTogJ00uVi4gVGlkZWJyZWFrZXInLFxuICAgICAgY2FwdGFpbjogJ0NhcHQuIEJyYW0nLFxuICAgICAgY29sb3JIZXg6ICcjRTZBODJFJyxcbiAgICAgIHRleHR1cmVLZXk6ICdib2F0X2dvbGQnLFxuICAgICAgYmFzZUNhdGNoOiA0LjIsXG4gICAgICBhY3R1YWxDYXRjaDogNC4yLFxuICAgICAgcHJpdmF0ZVByb2ZpdDogNTYsXG4gICAgICBoYXNFY29OZXRzOiBmYWxzZSxcbiAgICAgIHBlcm1pdFF1b3RhOiA0LjIsXG4gICAgICBwZXJtaXREZWx0YTogMCxcbiAgICAgIHNhdGlzZmFjdGlvbjogNzgsXG4gICAgICBob21lTm9ybVg6IDAuNDIsXG4gICAgICBob21lTm9ybVk6IDAuNDQsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2JvYXRfc2FsdHdpbmQnLFxuICAgICAgbmFtZTogJ0YuVi4gU2FsdHdpbmQnLFxuICAgICAgY2FwdGFpbjogJ0NhcHQuIExpbicsXG4gICAgICBjb2xvckhleDogJyMxRkE2QTAnLFxuICAgICAgdGV4dHVyZUtleTogJ2JvYXRfdGVhbCcsXG4gICAgICBiYXNlQ2F0Y2g6IDMuNixcbiAgICAgIGFjdHVhbENhdGNoOiAzLjYsXG4gICAgICBwcml2YXRlUHJvZml0OiA1MCxcbiAgICAgIGhhc0Vjb05ldHM6IGZhbHNlLFxuICAgICAgcGVybWl0UXVvdGE6IDMuNixcbiAgICAgIHBlcm1pdERlbHRhOiAwLFxuICAgICAgc2F0aXNmYWN0aW9uOiA4NCxcbiAgICAgIGhvbWVOb3JtWDogMC41NixcbiAgICAgIGhvbWVOb3JtWTogMC42MixcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnYm9hdF9iYXJuYWNsZScsXG4gICAgICBuYW1lOiAnUy5TLiBCYXJuYWNsZScsXG4gICAgICBjYXB0YWluOiAnQ2FwdC4gT3R0bycsXG4gICAgICBjb2xvckhleDogJyMzQjVCQTUnLFxuICAgICAgdGV4dHVyZUtleTogJ2JvYXRfYmFzZScsXG4gICAgICBiYXNlQ2F0Y2g6IDQuNixcbiAgICAgIGFjdHVhbENhdGNoOiA0LjYsXG4gICAgICBwcml2YXRlUHJvZml0OiA2MCxcbiAgICAgIGhhc0Vjb05ldHM6IGZhbHNlLFxuICAgICAgcGVybWl0UXVvdGE6IDQuNixcbiAgICAgIHBlcm1pdERlbHRhOiAwLFxuICAgICAgc2F0aXNmYWN0aW9uOiA3MixcbiAgICAgIGhvbWVOb3JtWDogMC4yMixcbiAgICAgIGhvbWVOb3JtWTogMC42NixcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnYm9hdF9wZWxhZ2lhJyxcbiAgICAgIG5hbWU6ICdGLlYuIFBlbGFnaWEnLFxuICAgICAgY2FwdGFpbjogJ0NhcHQuIFNvcmEnLFxuICAgICAgY29sb3JIZXg6ICcjMkU5RTVCJyxcbiAgICAgIHRleHR1cmVLZXk6ICdib2F0X2VtZXJhbGQnLFxuICAgICAgYmFzZUNhdGNoOiAzLjksXG4gICAgICBhY3R1YWxDYXRjaDogMy45LFxuICAgICAgcHJpdmF0ZVByb2ZpdDogNTIsXG4gICAgICBoYXNFY29OZXRzOiBmYWxzZSxcbiAgICAgIHBlcm1pdFF1b3RhOiAzLjksXG4gICAgICBwZXJtaXREZWx0YTogMCxcbiAgICAgIHNhdGlzZmFjdGlvbjogODAsXG4gICAgICBob21lTm9ybVg6IDAuMzksXG4gICAgICBob21lTm9ybVk6IDAuNzIsXG4gICAgfSxcbiAgXTtcbn1cblxuZnVuY3Rpb24gY3JlYXRlSW5pdGlhbEZhY3RvcmllcygpOiBGYWN0b3J5U3RhdGVbXSB7XG4gIHJldHVybiBbXG4gICAge1xuICAgICAgaWQ6ICdmYWNfY2FubmVyeScsXG4gICAgICBuYW1lOiAnSGFyYm9yIENhbm5lcnknLFxuICAgICAgb3duZXI6ICdNcy4gVmFuY2UnLFxuICAgICAgYmFzZUVtaXNzaW9uOiA0LjQsXG4gICAgICBhY3R1YWxFbWlzc2lvbjogNC40LFxuICAgICAgYmFzZVByb2ZpdDogODIsXG4gICAgICBwcml2YXRlUHJvZml0OiA4MixcbiAgICAgIG1hcmdpbmFsQWJhdGVtZW50Q29zdDogMTYsXG4gICAgICBoYXNTY3J1YmJlcnM6IGZhbHNlLFxuICAgICAgcGVybWl0UXVvdGE6IDQuNCxcbiAgICAgIHBlcm1pdERlbHRhOiAwLFxuICAgICAgc2F0aXNmYWN0aW9uOiA3OCxcbiAgICAgIG5vcm1YOiAwLjYyNSxcbiAgICAgIG5vcm1ZOiAwLjE5NSxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAnZmFjX2tlbHAnLFxuICAgICAgbmFtZTogJ0tlbHAgJiBTYWx0IFdvcmtzJyxcbiAgICAgIG93bmVyOiAnTXIuIEhhbHZvcnNlbicsXG4gICAgICBiYXNlRW1pc3Npb246IDQuMCxcbiAgICAgIGFjdHVhbEVtaXNzaW9uOiA0LjAsXG4gICAgICBiYXNlUHJvZml0OiA3OCxcbiAgICAgIHByaXZhdGVQcm9maXQ6IDc4LFxuICAgICAgbWFyZ2luYWxBYmF0ZW1lbnRDb3N0OiAyNCxcbiAgICAgIGhhc1NjcnViYmVyczogZmFsc2UsXG4gICAgICBwZXJtaXRRdW90YTogNC4wLFxuICAgICAgcGVybWl0RGVsdGE6IDAsXG4gICAgICBzYXRpc2ZhY3Rpb246IDgwLFxuICAgICAgbm9ybVg6IDAuNzY1LFxuICAgICAgbm9ybVk6IDAuMjQ1LFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdmYWNfc2hpcHdyaWdodHMnLFxuICAgICAgbmFtZTogJ0JheXNob3JlIFNoaXB3cmlnaHRzJyxcbiAgICAgIG93bmVyOiAnTXMuIE9rYWZvcicsXG4gICAgICBiYXNlRW1pc3Npb246IDUuMCxcbiAgICAgIGFjdHVhbEVtaXNzaW9uOiA1LjAsXG4gICAgICBiYXNlUHJvZml0OiA5MixcbiAgICAgIHByaXZhdGVQcm9maXQ6IDkyLFxuICAgICAgbWFyZ2luYWxBYmF0ZW1lbnRDb3N0OiAzMixcbiAgICAgIGhhc1NjcnViYmVyczogZmFsc2UsXG4gICAgICBwZXJtaXRRdW90YTogNS4wLFxuICAgICAgcGVybWl0RGVsdGE6IDAsXG4gICAgICBzYXRpc2ZhY3Rpb246IDc0LFxuICAgICAgbm9ybVg6IDAuODQ1LFxuICAgICAgbm9ybVk6IDAuMzg1LFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdmYWNfZm91bmRyeScsXG4gICAgICBuYW1lOiAnQW5jaG9yIEZvdW5kcnknLFxuICAgICAgb3duZXI6ICdNci4gS3JhZycsXG4gICAgICBiYXNlRW1pc3Npb246IDYuNCxcbiAgICAgIGFjdHVhbEVtaXNzaW9uOiA2LjQsXG4gICAgICBiYXNlUHJvZml0OiAxMTIsXG4gICAgICBwcml2YXRlUHJvZml0OiAxMTIsXG4gICAgICBtYXJnaW5hbEFiYXRlbWVudENvc3Q6IDQyLFxuICAgICAgaGFzU2NydWJiZXJzOiBmYWxzZSxcbiAgICAgIHBlcm1pdFF1b3RhOiA2LjQsXG4gICAgICBwZXJtaXREZWx0YTogMCxcbiAgICAgIHNhdGlzZmFjdGlvbjogNzAsXG4gICAgICBub3JtWDogMC44NTUsXG4gICAgICBub3JtWTogMC41NDUsXG4gICAgfSxcbiAgXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTaW1TdGF0ZShzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgPSAndGl0bGUnKTogU2ltU3RhdGUge1xuICBjb25zdCBzdGF0ZTogU2ltU3RhdGUgPSB7XG4gICAgc2NyZWVuLFxuICAgIHR1cm46IDEsXG4gICAgbWF4VHVybnM6IE1BWF9UVVJOUyxcbiAgICBzZWFzb246ICdTcHJpbmcnLFxuICAgIGZpc2hTdG9jazogODIsXG4gICAgYWlyUXVhbGl0eTogODQsXG4gICAgdHJlYXN1cnk6IDQ1MCxcbiAgICBjdW11bGF0aXZlUHJvZml0OiAwLFxuICAgIGN1bXVsYXRpdmVFeHRlcm5hbENvc3Q6IDAsXG4gICAgY3VtdWxhdGl2ZVNvY2lhbFdlbGZhcmU6IDAsXG4gICAgY3VtdWxhdGl2ZVRheFJldmVudWU6IDAsXG4gICAgdHJhZGVzRXhlY3V0ZWQ6IDAsXG4gICAgaGVhdHdhdmVUdXJuc0xlZnQ6IDAsXG4gICAgcG9saWN5OiB7XG4gICAgICBwaWdvdXZpYW5UYXg6IDAsXG4gICAgICBjYXBMZXZlbDogJ29mZicsXG4gICAgICBjb29wZXJhdGl2ZVF1b3RhOiBmYWxzZSxcbiAgICAgIGNvb3BlcmF0aXZlU3RyZW5ndGg6IDEuMCxcbiAgICAgIHNhbmN0dWFyeUJvbnVzOiAwLFxuICAgICAgY2l0aXplbkRpdmlkZW5kQWN0aXZlOiBmYWxzZSxcbiAgICB9LFxuICAgIGJvYXRzOiBjcmVhdGVJbml0aWFsQm9hdHMoKSxcbiAgICBmYWN0b3JpZXM6IGNyZWF0ZUluaXRpYWxGYWN0b3JpZXMoKSxcbiAgICBwZXJtaXRUcmFkZXM6IFtdLFxuICAgIGFjdGl2ZUJhbnF1ZXQ6IG51bGwsXG4gICAgaGlzdG9yeTogW10sXG4gICAgb3V0Y29tZTogbnVsbCxcbiAgICBsYXN0VHVyblN1bW1hcnk6ICdMYWlzc2V6LWZhaXJlIGhhcmJvcjogb3Blbi1hY2Nlc3MgYm9hdHMgYW5kIHVucHJpY2VkIGZhY3Rvcnkgc21va2UuJyxcbiAgICB3YXJuaW5nczogW10sXG4gICAgc2NvcmU6IDAsXG4gICAgc2VsZWN0ZWRFbnRpdHlJZDogbnVsbCxcbiAgfTtcbiAgcmVjb21wdXRlV2FybmluZ3Moc3RhdGUpO1xuICByZXR1cm4gc3RhdGU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVBlcm1pdFRyYWRlcyhzdGF0ZTogU2ltU3RhdGUpOiBQZXJtaXRUcmFkZU9mZmVyW10ge1xuICBpZiAoc3RhdGUucG9saWN5LmNhcExldmVsID09PSAnb2ZmJykgcmV0dXJuIFtdO1xuXG4gIGNvbnN0IHByaWNlQmFzZSA9IHN0YXRlLnBvbGljeS5jYXBMZXZlbCA9PT0gJ3N0cmljdCcgPyAzMiA6IDI0O1xuICBjb25zdCB0cmFkZXM6IFBlcm1pdFRyYWRlT2ZmZXJbXSA9IFtdO1xuXG4gIC8vIEVtaXNzaW9ucyBwZXJtaXQgdHJhZGUgMTogSGFyYm9yIENhbm5lcnkgKGxvdyBNQUMgJDE2KSAtPiBBbmNob3IgRm91bmRyeSAoaGlnaCBNQUMgJDQyKVxuICBjb25zdCBjYW5uZXJ5ID0gc3RhdGUuZmFjdG9yaWVzLmZpbmQoKGYpID0+IGYuaWQgPT09ICdmYWNfY2FubmVyeScpITtcbiAgY29uc3QgZm91bmRyeSA9IHN0YXRlLmZhY3Rvcmllcy5maW5kKChmKSA9PiBmLmlkID09PSAnZmFjX2ZvdW5kcnknKSE7XG4gIGNvbnN0IGVtVW5pdHMxID0gc3RhdGUucG9saWN5LmNhcExldmVsID09PSAnc3RyaWN0JyA/IDIgOiAxLjU7XG4gIGNvbnN0IGVtR2FpbjEgPSBNYXRoLnJvdW5kKFxuICAgIGVtVW5pdHMxICogKGZvdW5kcnkubWFyZ2luYWxBYmF0ZW1lbnRDb3N0IC0gY2FubmVyeS5tYXJnaW5hbEFiYXRlbWVudENvc3QpICogMS4xNVxuICApO1xuICB0cmFkZXMucHVzaCh7XG4gICAgaWQ6IGB0cmFkZV9lbV8xX3Qke3N0YXRlLnR1cm59YCxcbiAgICBraW5kOiAnZW1pc3Npb25zJyxcbiAgICBzZWxsZXJOYW1lOiBjYW5uZXJ5Lm5hbWUsXG4gICAgYnV5ZXJOYW1lOiBmb3VuZHJ5Lm5hbWUsXG4gICAgc2VsbGVySWQ6IGNhbm5lcnkuaWQsXG4gICAgYnV5ZXJJZDogZm91bmRyeS5pZCxcbiAgICB1bml0czogZW1Vbml0czEsXG4gICAgcHJpY2VQZXJVbml0OiBwcmljZUJhc2UgKyA0LFxuICAgIGVmZmljaWVuY3lHYWluOiBlbUdhaW4xLFxuICAgIGV4ZWN1dGVkOiBmYWxzZSxcbiAgfSk7XG5cbiAgLy8gRW1pc3Npb25zIHBlcm1pdCB0cmFkZSAyOiBLZWxwIFdvcmtzIChNQUMgJDI0KSAtPiBCYXlzaG9yZSBTaGlwd3JpZ2h0cyAoTUFDICQzMilcbiAgY29uc3Qga2VscCA9IHN0YXRlLmZhY3Rvcmllcy5maW5kKChmKSA9PiBmLmlkID09PSAnZmFjX2tlbHAnKSE7XG4gIGNvbnN0IHNoaXAgPSBzdGF0ZS5mYWN0b3JpZXMuZmluZCgoZikgPT4gZi5pZCA9PT0gJ2ZhY19zaGlwd3JpZ2h0cycpITtcbiAgY29uc3QgZW1Vbml0czIgPSBzdGF0ZS5wb2xpY3kuY2FwTGV2ZWwgPT09ICdzdHJpY3QnID8gMS41IDogMTtcbiAgY29uc3QgZW1HYWluMiA9IE1hdGgucm91bmQoXG4gICAgZW1Vbml0czIgKiAoc2hpcC5tYXJnaW5hbEFiYXRlbWVudENvc3QgLSBrZWxwLm1hcmdpbmFsQWJhdGVtZW50Q29zdCkgKiAxLjRcbiAgKTtcbiAgdHJhZGVzLnB1c2goe1xuICAgIGlkOiBgdHJhZGVfZW1fMl90JHtzdGF0ZS50dXJufWAsXG4gICAga2luZDogJ2VtaXNzaW9ucycsXG4gICAgc2VsbGVyTmFtZToga2VscC5uYW1lLFxuICAgIGJ1eWVyTmFtZTogc2hpcC5uYW1lLFxuICAgIHNlbGxlcklkOiBrZWxwLmlkLFxuICAgIGJ1eWVySWQ6IHNoaXAuaWQsXG4gICAgdW5pdHM6IGVtVW5pdHMyLFxuICAgIHByaWNlUGVyVW5pdDogcHJpY2VCYXNlLFxuICAgIGVmZmljaWVuY3lHYWluOiBNYXRoLm1heCgxOCwgZW1HYWluMiksXG4gICAgZXhlY3V0ZWQ6IGZhbHNlLFxuICB9KTtcblxuICAvLyBDYXRjaCBxdW90YSB0cmFkZTogRi5WLiBTYWx0d2luZCAobG93IGNhdGNoKSAtPiBTLlMuIEd1bGx3aW5nIChoaWdoIGNhdGNoKVxuICBjb25zdCBzYWx0d2luZCA9IHN0YXRlLmJvYXRzLmZpbmQoKGIpID0+IGIuaWQgPT09ICdib2F0X3NhbHR3aW5kJykhO1xuICBjb25zdCBndWxsd2luZyA9IHN0YXRlLmJvYXRzLmZpbmQoKGIpID0+IGIuaWQgPT09ICdib2F0X2d1bGx3aW5nJykhO1xuICBjb25zdCBjYXRjaFVuaXRzID0gc3RhdGUucG9saWN5LmNhcExldmVsID09PSAnc3RyaWN0JyA/IDEuNSA6IDE7XG4gIGNvbnN0IGNhdGNoR2FpbiA9IE1hdGgucm91bmQoY2F0Y2hVbml0cyAqIDIyKTtcbiAgdHJhZGVzLnB1c2goe1xuICAgIGlkOiBgdHJhZGVfY2F0Y2hfdCR7c3RhdGUudHVybn1gLFxuICAgIGtpbmQ6ICdjYXRjaCcsXG4gICAgc2VsbGVyTmFtZTogc2FsdHdpbmQubmFtZSxcbiAgICBidXllck5hbWU6IGd1bGx3aW5nLm5hbWUsXG4gICAgc2VsbGVySWQ6IHNhbHR3aW5kLmlkLFxuICAgIGJ1eWVySWQ6IGd1bGx3aW5nLmlkLFxuICAgIHVuaXRzOiBjYXRjaFVuaXRzLFxuICAgIHByaWNlUGVyVW5pdDogcHJpY2VCYXNlIC0gMixcbiAgICBlZmZpY2llbmN5R2FpbjogY2F0Y2hHYWluLFxuICAgIGV4ZWN1dGVkOiBmYWxzZSxcbiAgfSk7XG5cbiAgcmV0dXJuIHRyYWRlcztcbn1cblxuZnVuY3Rpb24gY29tcHV0ZUJvYXRBbmRGYWN0b3J5UmF0ZXMoc3RhdGU6IFNpbVN0YXRlKToge1xuICB0b3RhbENhdGNoOiBudW1iZXI7XG4gIHRvdGFsRW1pc3Npb25zOiBudW1iZXI7XG4gIHRheFJldmVudWU6IG51bWJlcjtcbiAgcHJpdmF0ZVByb2ZpdDogbnVtYmVyO1xuICBleHRlcm5hbENvc3Q6IG51bWJlcjtcbiAgbXBjTXNjUmF0aW86IG51bWJlcjtcbiAgYm9hdFJlc3VsdHM6IE1hcDxzdHJpbmcsIHsgY2F0Y2hBbXQ6IG51bWJlcjsgcHJvZml0OiBudW1iZXIgfT47XG4gIGZhY1Jlc3VsdHM6IE1hcDxzdHJpbmcsIHsgZW1pc3Npb25BbXQ6IG51bWJlcjsgcHJvZml0OiBudW1iZXIgfT47XG59IHtcbiAgY29uc3QgeyBwaWdvdXZpYW5UYXgsIGNhcExldmVsLCBjb29wZXJhdGl2ZVF1b3RhLCBjb29wZXJhdGl2ZVN0cmVuZ3RoIH0gPSBzdGF0ZS5wb2xpY3k7XG4gIGNvbnN0IHRheEZyYWN0aW9uID0gcGlnb3V2aWFuVGF4IC8gNDU7IC8vIDAgLi4gMVxuXG4gIGNvbnN0IGJvYXRSZXN1bHRzID0gbmV3IE1hcDxzdHJpbmcsIHsgY2F0Y2hBbXQ6IG51bWJlcjsgcHJvZml0OiBudW1iZXIgfT4oKTtcbiAgY29uc3QgZmFjUmVzdWx0cyA9IG5ldyBNYXA8c3RyaW5nLCB7IGVtaXNzaW9uQW10OiBudW1iZXI7IHByb2ZpdDogbnVtYmVyIH0+KCk7XG5cbiAgLy8gQ2FwIG11bHRpcGxpZXJzXG4gIGNvbnN0IGNhcENhdGNoTXVsdCA9IGNhcExldmVsID09PSAnc3RyaWN0JyA/IDAuNDQgOiBjYXBMZXZlbCA9PT0gJ21vZGVyYXRlJyA/IDAuNjIgOiAxLjA7XG4gIGNvbnN0IGNhcEVtaXRNdWx0ID0gY2FwTGV2ZWwgPT09ICdzdHJpY3QnID8gMC40NiA6IGNhcExldmVsID09PSAnbW9kZXJhdGUnID8gMC42NSA6IDEuMDtcblxuICBsZXQgdG90YWxDYXRjaCA9IDA7XG4gIGxldCB0b3RhbEVtaXNzaW9ucyA9IDA7XG4gIGxldCBwcml2YXRlUHJvZml0ID0gMDtcbiAgbGV0IHRheFJldmVudWUgPSAwO1xuXG4gIC8vIFN0b2NrIGF2YWlsYWJpbGl0eSBmYWN0b3I6IGNhdGNoZXMgc3RheSBwYWluZnVsbHkgaGlnaCB1bmRlciBvcGVuIGFjY2VzcyB1bnRpbCBjb2xsYXBzZVxuICBjb25zdCBzdG9ja0F2YWlsID0gc3RhdGUuZmlzaFN0b2NrID4gMjAgPyAxLjAgOiBNYXRoLm1heCgwLjQ1LCBzdGF0ZS5maXNoU3RvY2sgLyAyMCk7XG5cbiAgZm9yIChjb25zdCBib2F0IG9mIHN0YXRlLmJvYXRzKSB7XG4gICAgbGV0IGVmZm9ydCA9IGJvYXQuYmFzZUNhdGNoO1xuICAgIC8vIFBpZ291dmlhbiB0YXggc2hpZnRzIHByaXZhdGUgbWFyZ2luYWwgY29zdCB1cCAtPiByZWR1Y2VzIG92ZXJmaXNoaW5nXG4gICAgZWZmb3J0ICo9IDEgLSB0YXhGcmFjdGlvbiAqIDAuMzQ7XG4gICAgLy8gQ2FwLWFuZC1UcmFkZSBoYXJkIGNhcFxuICAgIGVmZm9ydCAqPSBjYXBDYXRjaE11bHQ7XG4gICAgLy8gQ29vcGVyYXRpdmUgdm9sdW50YXJ5IHF1b3RhXG4gICAgaWYgKGNvb3BlcmF0aXZlUXVvdGEpIHtcbiAgICAgIGNvbnN0IGNvb3BDdXQgPSBNYXRoLm1pbigwLjQyLCAwLjMwICogY29vcGVyYXRpdmVTdHJlbmd0aCk7XG4gICAgICBlZmZvcnQgKj0gMSAtIGNvb3BDdXQ7XG4gICAgfVxuXG4gICAgY29uc3QgY2F0Y2hSZXZlbnVlID0gZWZmb3J0ICogMTQuNSAqIHN0b2NrQXZhaWw7XG4gICAgLy8gRWNvLU5ldHMgZHJhbWF0aWNhbGx5IGN1dCBiaW9sb2dpY2FsIGRlcGxldGlvbiB3aXRob3V0IGN1dHRpbmcgcmV2ZW51ZSFcbiAgICBjb25zdCBzdG9ja0RlcGxldGlvbiA9IGVmZm9ydCAqIChib2F0Lmhhc0Vjb05ldHMgPyAwLjU2IDogMS4wKSAqIHN0b2NrQXZhaWw7XG4gICAgY29uc3QgYm9hdFRheCA9IHBpZ291dmlhblRheCA+IDAgPyBzdG9ja0RlcGxldGlvbiAqIChwaWdvdXZpYW5UYXggKiAwLjIyKSA6IDA7XG4gICAgY29uc3QgbmV0UHJvZml0ID0gTWF0aC5tYXgoOCwgY2F0Y2hSZXZlbnVlIC0gYm9hdFRheCk7XG5cbiAgICB0b3RhbENhdGNoICs9IHN0b2NrRGVwbGV0aW9uO1xuICAgIHRheFJldmVudWUgKz0gYm9hdFRheDtcbiAgICBwcml2YXRlUHJvZml0ICs9IG5ldFByb2ZpdDtcbiAgICBib2F0UmVzdWx0cy5zZXQoYm9hdC5pZCwgeyBjYXRjaEFtdDogc3RvY2tEZXBsZXRpb24sIHByb2ZpdDogTWF0aC5yb3VuZChuZXRQcm9maXQpIH0pO1xuICB9XG5cbiAgZm9yIChjb25zdCBmYWMgb2Ygc3RhdGUuZmFjdG9yaWVzKSB7XG4gICAgbGV0IGVtaXQgPSBmYWMuYmFzZUVtaXNzaW9uO1xuICAgIGxldCBvdXRwdXRNdWx0ID0gMS4wO1xuXG4gICAgLy8gUGlnb3V2aWFuIHRheCB2cyBNYXJnaW5hbCBBYmF0ZW1lbnQgQ29zdCAoTUFDKVxuICAgIGlmIChwaWdvdXZpYW5UYXggPiAwKSB7XG4gICAgICBpZiAocGlnb3V2aWFuVGF4ID49IGZhYy5tYXJnaW5hbEFiYXRlbWVudENvc3QpIHtcbiAgICAgICAgZW1pdCAqPSAwLjU0O1xuICAgICAgICBvdXRwdXRNdWx0ICo9IDAuOTA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwYXJ0aWFsID0gcGlnb3V2aWFuVGF4IC8gZmFjLm1hcmdpbmFsQWJhdGVtZW50Q29zdDtcbiAgICAgICAgZW1pdCAqPSAxIC0gMC4zNiAqIHBhcnRpYWw7XG4gICAgICAgIG91dHB1dE11bHQgKj0gMSAtIDAuMDYgKiBwYXJ0aWFsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENhcC1hbmQtdHJhZGUgY2FwXG4gICAgaWYgKGNhcExldmVsICE9PSAnb2ZmJykge1xuICAgICAgZW1pdCAqPSBjYXBFbWl0TXVsdDtcbiAgICAgIG91dHB1dE11bHQgKj0gY2FwTGV2ZWwgPT09ICdzdHJpY3QnID8gMC44NCA6IDAuOTI7XG4gICAgfVxuXG4gICAgLy8gQ2xlYW4tVGVjaCBTY3J1YmJlcnMgc2xhc2ggZW1pc3Npb25zIGJ5IDU1JSB3aXRoIHplcm8gb3V0cHV0IGxvc3MhXG4gICAgaWYgKGZhYy5oYXNTY3J1YmJlcnMpIHtcbiAgICAgIGVtaXQgKj0gMC40NTtcbiAgICB9XG5cbiAgICBjb25zdCBncm9zc1Byb2ZpdCA9IGZhYy5iYXNlUHJvZml0ICogb3V0cHV0TXVsdDtcbiAgICBjb25zdCBmYWNUYXggPSBwaWdvdXZpYW5UYXggPiAwID8gZW1pdCAqIChwaWdvdXZpYW5UYXggKiAwLjMyKSA6IDA7XG4gICAgY29uc3QgbmV0UHJvZml0ID0gTWF0aC5tYXgoMTUsIGdyb3NzUHJvZml0IC0gZmFjVGF4KTtcblxuICAgIHRvdGFsRW1pc3Npb25zICs9IGVtaXQ7XG4gICAgdGF4UmV2ZW51ZSArPSBmYWNUYXg7XG4gICAgcHJpdmF0ZVByb2ZpdCArPSBuZXRQcm9maXQ7XG4gICAgZmFjUmVzdWx0cy5zZXQoZmFjLmlkLCB7IGVtaXNzaW9uQW10OiBlbWl0LCBwcm9maXQ6IE1hdGgucm91bmQobmV0UHJvZml0KSB9KTtcbiAgfVxuXG4gIC8vIEV4dGVybmFsIGRhbWFnZSBjb3N0ICh1bnByaWNlZCBzb2NpYWwgY29zdCBvZiBvdmVyZmlzaGluZyArIGFpciBwb2xsdXRpb24pXG4gIGNvbnN0IGV4Y2Vzc0NhdGNoID0gTWF0aC5tYXgoMCwgdG90YWxDYXRjaCAtIDkuNSk7XG4gIGNvbnN0IGV4Y2Vzc0VtaXQgPSBNYXRoLm1heCgwLCB0b3RhbEVtaXNzaW9ucyAtIDkuNSk7XG4gIGNvbnN0IGhlYXRNdWx0ID0gc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgPiAwID8gMS4zNSA6IDEuMDtcbiAgY29uc3QgZXh0ZXJuYWxDb3N0ID0gTWF0aC5yb3VuZCgoZXhjZXNzQ2F0Y2ggKiAxNSArIGV4Y2Vzc0VtaXQgKiAxNykgKiBoZWF0TXVsdCk7XG5cbiAgLy8gTWVhc3VyZSBob3cgY2xvc2UgTVBDIGlzIHRvIE1TQyAoMC4uMSlcbiAgY29uc3QgY2xlYW5SYXRpbyA9XG4gICAgKHN0YXRlLmJvYXRzLmZpbHRlcigoYikgPT4gYi5oYXNFY29OZXRzKS5sZW5ndGggK1xuICAgICAgc3RhdGUuZmFjdG9yaWVzLmZpbHRlcigoZikgPT4gZi5oYXNTY3J1YmJlcnMpLmxlbmd0aCkgL1xuICAgIDk7XG4gIGNvbnN0IHBvbGljeVNjb3JlID1cbiAgICB0YXhGcmFjdGlvbiAqIDAuNDggK1xuICAgIChjYXBMZXZlbCA9PT0gJ3N0cmljdCcgPyAwLjQ1IDogY2FwTGV2ZWwgPT09ICdtb2RlcmF0ZScgPyAwLjMwIDogMCkgK1xuICAgIChjb29wZXJhdGl2ZVF1b3RhID8gMC4yMiA6IDApICtcbiAgICBjbGVhblJhdGlvICogMC4zNTtcbiAgY29uc3QgbXBjTXNjUmF0aW8gPSBNYXRoLm1pbigxLCBwb2xpY3lTY29yZSk7XG5cbiAgcmV0dXJuIHtcbiAgICB0b3RhbENhdGNoLFxuICAgIHRvdGFsRW1pc3Npb25zLFxuICAgIHRheFJldmVudWU6IE1hdGgucm91bmQodGF4UmV2ZW51ZSksXG4gICAgcHJpdmF0ZVByb2ZpdDogTWF0aC5yb3VuZChwcml2YXRlUHJvZml0KSxcbiAgICBleHRlcm5hbENvc3QsXG4gICAgbXBjTXNjUmF0aW8sXG4gICAgYm9hdFJlc3VsdHMsXG4gICAgZmFjUmVzdWx0cyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcmVjYXN0VHVybihzdGF0ZTogU2ltU3RhdGUpOiBUdXJuRm9yZWNhc3Qge1xuICBjb25zdCByYXRlcyA9IGNvbXB1dGVCb2F0QW5kRmFjdG9yeVJhdGVzKHN0YXRlKTtcbiAgY29uc3QgYWlyRmFjdG9yID0gTWF0aC5tYXgoMC4zNSwgTWF0aC5taW4oMS4wNSwgc3RhdGUuYWlyUXVhbGl0eSAvIDg1KSk7XG4gIGNvbnN0IGhlYXRGaXNoTXVsdCA9IHN0YXRlLmhlYXR3YXZlVHVybnNMZWZ0ID4gMCA/IDAuNSA6IDEuMDtcbiAgY29uc3QgaGVhdEFpck11bHQgPSBzdGF0ZS5oZWF0d2F2ZVR1cm5zTGVmdCA+IDAgPyAxLjM1IDogMS4wO1xuXG4gIC8vIExvZ2lzdGljIGZpc2ggcmVnZW5lcmF0aW9uXG4gIGNvbnN0IHJlZ2VuID1cbiAgICAwLjM0ICogc3RhdGUuZmlzaFN0b2NrICogKDEgLSBzdGF0ZS5maXNoU3RvY2sgLyAxMDApICogYWlyRmFjdG9yICogaGVhdEZpc2hNdWx0ICtcbiAgICBzdGF0ZS5wb2xpY3kuc2FuY3R1YXJ5Qm9udXMgK1xuICAgIChzdGF0ZS5maXNoU3RvY2sgPiAxMCA/IDIuMiAqIGFpckZhY3RvciAqIGhlYXRGaXNoTXVsdCA6IDApO1xuXG4gIGNvbnN0IGZpc2hEZWx0YSA9IE1hdGgucm91bmQoKHJlZ2VuIC0gcmF0ZXMudG90YWxDYXRjaCkgKiAxMCkgLyAxMDtcbiAgY29uc3QgYWlyRGlzcGVyc2lvbiA9IDExLjI7XG4gIGNvbnN0IGFpckRlbHRhID0gTWF0aC5yb3VuZCgoYWlyRGlzcGVyc2lvbiAtIHJhdGVzLnRvdGFsRW1pc3Npb25zICogaGVhdEFpck11bHQpICogMTApIC8gMTA7XG5cbiAgcmV0dXJuIHtcbiAgICBmaXNoRGVsdGEsXG4gICAgYWlyRGVsdGEsXG4gICAgZXN0VGF4UmV2ZW51ZTogcmF0ZXMudGF4UmV2ZW51ZSxcbiAgICBlc3RQcml2YXRlUHJvZml0OiByYXRlcy5wcml2YXRlUHJvZml0LFxuICAgIGVzdEV4dGVybmFsQ29zdDogcmF0ZXMuZXh0ZXJuYWxDb3N0LFxuICAgIG1wY01zY1JhdGlvOiByYXRlcy5tcGNNc2NSYXRpbyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlY29tcHV0ZVdhcm5pbmdzKHN0YXRlOiBTaW1TdGF0ZSk6IHZvaWQge1xuICBjb25zdCB3YXJuaW5nczogc3RyaW5nW10gPSBbXTtcbiAgaWYgKHN0YXRlLmhlYXR3YXZlVHVybnNMZWZ0ID4gMCkge1xuICAgIHdhcm5pbmdzLnB1c2goXG4gICAgICBgRVhUUkVNRSBIRUFUV0FWRSAoJHtzdGF0ZS5oZWF0d2F2ZVR1cm5zTGVmdH10KTogRmlzaCByZWdyb3d0aCAtNTAlLCBTbW9nIGRhbWFnZSArMzUlYFxuICAgICk7XG4gIH1cbiAgaWYgKHN0YXRlLmZpc2hTdG9jayA8PSBDUklUSUNBTF9USFJFU0hPTEQpIHtcbiAgICB3YXJuaW5ncy5wdXNoKCdDUklUSUNBTCBGSVNIIFNUT0NLOiBCZWxvdyAyNSUgdGlwcGluZyBwb2ludCBcdTIwMTQgY29sbGFwc2UgaW1taW5lbnQhJyk7XG4gIH0gZWxzZSBpZiAoc3RhdGUuZmlzaFN0b2NrIDw9IDQ1KSB7XG4gICAgd2FybmluZ3MucHVzaCgnT1ZFUkZJU0hJTkcgV0FSTklORzogQmF5IGZpc2ggc3RvY2sgZGVjbGluaW5nIHJhcGlkbHkuJyk7XG4gIH1cbiAgaWYgKHN0YXRlLmFpclF1YWxpdHkgPD0gQ1JJVElDQUxfVEhSRVNIT0xEKSB7XG4gICAgd2FybmluZ3MucHVzaCgnQ1JJVElDQUwgU01PRyBBTEVSVDogQWlyIHF1YWxpdHkgYmVsb3cgMjUlIFx1MjAxNCB0b3hpYyBydW5vZmYhJyk7XG4gIH0gZWxzZSBpZiAoc3RhdGUuYWlyUXVhbGl0eSA8PSA0NSkge1xuICAgIHdhcm5pbmdzLnB1c2goJ1NNT0cgSEFaRTogRmFjdG9yeSBlbWlzc2lvbnMgaHVydGluZyBiYXkgd2F0ZXIgJiBhaXIuJyk7XG4gIH1cbiAgc3RhdGUud2FybmluZ3MgPSB3YXJuaW5ncztcbn1cblxuZnVuY3Rpb24gY3JlYXRlQmFucXVldEZvclR1cm4odHVybjogbnVtYmVyLCBzdGF0ZTogU2ltU3RhdGUpOiBCYW5xdWV0RXZlbnQgfCBudWxsIHtcbiAgaWYgKHR1cm4gPT09IDMpIHtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6ICdiYW5xdWV0X3NwcmluZycsXG4gICAgICBzZWFzb246ICdTcHJpbmcnLFxuICAgICAgdHVybixcbiAgICAgIHRpdGxlOiAnU3ByaW5nIEhhcmJvciBCYW5xdWV0IERlYmF0ZScsXG4gICAgICBzcGVha2VyTGVmdDoge1xuICAgICAgICBuYW1lOiAnQ2FwdC4gTWFyYSAoUy5TLiBHdWxsd2luZyknLFxuICAgICAgICByb2xlOiAnRmlzaGluZyBGbGVldCBSZXAnLFxuICAgICAgICBxdW90ZTpcbiAgICAgICAgICAnXCJUaGUgYmF5IGlzIHN0aWxsIHRlZW1pbmdcdTIwMTRsaWZ0IGxpbWl0cyBmb3IgdGhlIFNwcmluZyBGZWFzdCBhbmQgd2Ugd2lsbCBkb3VibGUgZG9ja3NpZGUgcmV2ZW51ZSFcIicsXG4gICAgICB9LFxuICAgICAgc3BlYWtlclJpZ2h0OiB7XG4gICAgICAgIG5hbWU6ICdNcy4gVmFuY2UgKEhhcmJvciBDYW5uZXJ5KScsXG4gICAgICAgIHJvbGU6ICdGYWN0b3J5IEd1aWxkIFJlcCcsXG4gICAgICAgIHF1b3RlOlxuICAgICAgICAgICdcIklmIHdlIGNvLWZ1bmQgYSBzcGF3bmluZyBjb3ZlIHNhbmN0dWFyeSBub3csIG91ciBjYW5uZXJpZXMgc3RheSBzdXBwbGllZCBhbGwgeWVhciBsb25nLlwiJyxcbiAgICAgIH0sXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnVG93bnNwZW9wbGUgZ2F0aGVyIG9uIHRoZSBjb2JibGVzdG9uZSBwaWVyLiBDaG9vc2UgaG93IHRvIGJhbGFuY2UgaW1tZWRpYXRlIGhhcnZlc3QgZGVtYW5kIGFnYWluc3QgbG9uZy10ZXJtIGNvbW1vbnMgc3Rld2FyZHNoaXA6JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc3ByaW5nX3NhbmN0dWFyeScsXG4gICAgICAgICAgbGFiZWw6ICdGdW5kIFNwYXduaW5nIENvdmUnLFxuICAgICAgICAgIGVmZmVjdFRleHQ6ICctJDkwIFRyZWFzdXJ5LCArMyUgRmlzaC90dXJuIHBlcm1hbmVudGx5LCArNiUgRmlzaCBub3cnLFxuICAgICAgICAgIHRyZWFzdXJ5RGVsdGE6IC05MCxcbiAgICAgICAgICBmaXNoRGVsdGE6IDYsXG4gICAgICAgICAgYWlyRGVsdGE6IDIsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDIwLFxuICAgICAgICAgIHNhdGlzZmFjdGlvbkRlbHRhOiA1LFxuICAgICAgICAgIHNwZWNpYWw6ICdtYXJpbmVfc2FuY3R1YXJ5JyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc3ByaW5nX2ZlYXN0JyxcbiAgICAgICAgICBsYWJlbDogJ0FwcHJvdmUgRmVhc3QgSGFydmVzdCcsXG4gICAgICAgICAgZWZmZWN0VGV4dDogJyskMTYwIFByb2ZpdCwgKyQ4MCBUcmVhc3VyeSwgLTEwJSBGaXNoIFN0b2NrJyxcbiAgICAgICAgICB0cmVhc3VyeURlbHRhOiA4MCxcbiAgICAgICAgICBmaXNoRGVsdGE6IC0xMCxcbiAgICAgICAgICBhaXJEZWx0YTogLTMsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDE2MCxcbiAgICAgICAgICBzYXRpc2ZhY3Rpb25EZWx0YTogMTAsXG4gICAgICAgICAgc3BlY2lhbDogJ2Zlc3RpdmFsX2Jvb20nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdzcHJpbmdfY29vcCcsXG4gICAgICAgICAgbGFiZWw6ICdTdHJlbmd0aGVuIEZsZWV0IENoYXJ0ZXInLFxuICAgICAgICAgIGVmZmVjdFRleHQ6ICctJDQwIFRyZWFzdXJ5LCBib29zdHMgQ28tb3AgUXVvdGEgcG93ZXIgJiArNSUgRmlzaCcsXG4gICAgICAgICAgdHJlYXN1cnlEZWx0YTogLTQwLFxuICAgICAgICAgIGZpc2hEZWx0YTogNSxcbiAgICAgICAgICBhaXJEZWx0YTogMCxcbiAgICAgICAgICBwcm9maXREZWx0YTogMzAsXG4gICAgICAgICAgc2F0aXNmYWN0aW9uRGVsdGE6IDgsXG4gICAgICAgICAgc3BlY2lhbDogJ3N0cmVuZ3RoZW5fY29vcCcsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH07XG4gIH1cblxuICBpZiAodHVybiA9PT0gNikge1xuICAgIHJldHVybiB7XG4gICAgICBpZDogJ2JhbnF1ZXRfc3VtbWVyJyxcbiAgICAgIHNlYXNvbjogJ1N1bW1lcicsXG4gICAgICB0dXJuLFxuICAgICAgdGl0bGU6ICdNaWRzdW1tZXIgU21vZyAmIEhlYXQgU3VtbWl0JyxcbiAgICAgIHNwZWFrZXJMZWZ0OiB7XG4gICAgICAgIG5hbWU6ICdDYXB0LiBMaW4gKEYuVi4gU2FsdHdpbmQpJyxcbiAgICAgICAgcm9sZTogJ0NvYXN0YWwgQ28tb3AgVm9pY2UnLFxuICAgICAgICBxdW90ZTpcbiAgICAgICAgICAnXCJGYWN0b3J5IHNtb2tlIGlzIHR1cm5pbmcgb3VyIGNvdmUgbXVya3kgZHVyaW5nIHRoZSBoZWF0d2F2ZSEgTWFrZSBwb2xsdXRlcnMgcGF5IHRoZSB0cnVlIHNvY2lhbCBjb3N0LlwiJyxcbiAgICAgIH0sXG4gICAgICBzcGVha2VyUmlnaHQ6IHtcbiAgICAgICAgbmFtZTogJ01yLiBLcmFnIChBbmNob3IgRm91bmRyeSknLFxuICAgICAgICByb2xlOiAnSGVhdnkgSW5kdXN0cnkgUmVwJyxcbiAgICAgICAgcXVvdGU6XG4gICAgICAgICAgJ1wiUmViYXRlIHBhcnQgb2YgdGhlIFBpZ291dmlhbiB0YXggYXMgYSB0b3duIGRpdmlkZW5kIGFuZCBnaXZlIHVzIGEgY2xlYW4tYWlyIGdyYW50IGluc3RlYWQgb2Ygc2h1dHRpbmcgdXMgZG93biFcIicsXG4gICAgICB9LFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgYFdpdGggRmlzaCBTdG9jayBhdCAke01hdGgucm91bmQoc3RhdGUuZmlzaFN0b2NrKX0lIGFuZCBBaXIgUXVhbGl0eSBhdCAke01hdGgucm91bmQoc3RhdGUuYWlyUXVhbGl0eSl9JSwgdGhlIHRvd24gY291bmNpbCBkZW1hbmRzIGEgZGVjaXNpdmUgY29tcHJvbWlzZTpgLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdzdW1tZXJfZGl2aWRlbmQnLFxuICAgICAgICAgIGxhYmVsOiAnRWNvLVRheCBDaXRpemVuIERpdmlkZW5kJyxcbiAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQxMTAgUHJvZml0LCArNiUgQWlyIFF1YWxpdHksICsxMCBGbGVldCAmIFRvd24gR29vZHdpbGwnLFxuICAgICAgICAgIHRyZWFzdXJ5RGVsdGE6IC01MCxcbiAgICAgICAgICBmaXNoRGVsdGE6IDMsXG4gICAgICAgICAgYWlyRGVsdGE6IDYsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDExMCxcbiAgICAgICAgICBzYXRpc2ZhY3Rpb25EZWx0YTogMTAsXG4gICAgICAgICAgc3BlY2lhbDogJ3RheF9yZWJhdGUnLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdzdW1tZXJfc2NydWJfZ3JhbnQnLFxuICAgICAgICAgIGxhYmVsOiAnRW1lcmdlbmN5IEFpciBDbGVhbnVwJyxcbiAgICAgICAgICBlZmZlY3RUZXh0OiAnLSQxMDAgVHJlYXN1cnksICsxNCUgQWlyIFF1YWxpdHkgaW1tZWRpYXRlbHknLFxuICAgICAgICAgIHRyZWFzdXJ5RGVsdGE6IC0xMDAsXG4gICAgICAgICAgZmlzaERlbHRhOiAyLFxuICAgICAgICAgIGFpckRlbHRhOiAxNCxcbiAgICAgICAgICBwcm9maXREZWx0YTogMjUsXG4gICAgICAgICAgc2F0aXNmYWN0aW9uRGVsdGE6IDQsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3N1bW1lcl9kZXJlZ3VsYXRlJyxcbiAgICAgICAgICBsYWJlbDogJ1N1bW1lciBJbmR1c3RyeSBCb29tJyxcbiAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQyMTAgUHJvZml0LCArJDkwIFRyZWFzdXJ5LCAtMTElIEFpciBRdWFsaXR5JyxcbiAgICAgICAgICB0cmVhc3VyeURlbHRhOiA5MCxcbiAgICAgICAgICBmaXNoRGVsdGE6IC00LFxuICAgICAgICAgIGFpckRlbHRhOiAtMTEsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDIxMCxcbiAgICAgICAgICBzYXRpc2ZhY3Rpb25EZWx0YTogNixcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfTtcbiAgfVxuXG4gIGlmICh0dXJuID09PSA5KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnYmFucXVldF9hdXR1bW4nLFxuICAgICAgc2Vhc29uOiAnQXV0dW1uJyxcbiAgICAgIHR1cm4sXG4gICAgICB0aXRsZTogJ0F1dHVtbiBIYXJ2ZXN0IEJhbnF1ZXQgRGViYXRlJyxcbiAgICAgIHNwZWFrZXJMZWZ0OiB7XG4gICAgICAgIG5hbWU6ICdDYXB0LiBTb3JhIChGLlYuIFBlbGFnaWEpJyxcbiAgICAgICAgcm9sZTogJ1NtYWxsLUJvYXQgU2tpcHBlcicsXG4gICAgICAgIHF1b3RlOlxuICAgICAgICAgICdcIldpbnRlciBpcyBjb21pbmcuIElmIHdlIGxvY2sgaW4gc3VzdGFpbmFibGUgcXVvdGFzIG5vdywgb3VyIGNoaWxkcmVuIHdpbGwgaW5oZXJpdCBhIHRocml2aW5nIGJheS5cIicsXG4gICAgICB9LFxuICAgICAgc3BlYWtlclJpZ2h0OiB7XG4gICAgICAgIG5hbWU6ICdNcy4gT2thZm9yIChCYXlzaG9yZSBTaGlwd3JpZ2h0cyknLFxuICAgICAgICByb2xlOiAnSGFyYm9yIEluZHVzdHJ5JyxcbiAgICAgICAgcXVvdGU6XG4gICAgICAgICAgJ1wiTGV0IHVzIGludmVzdCBvdXIgc3VycGx1cyBpbnRvIGdyZWVuIGhhcmJvciB0ZWNoIHNvIGJvdGggcHJvZml0IGFuZCBibHVlIHNraWVzIGZpbmlzaCBzdHJvbmchXCInLFxuICAgICAgfSxcbiAgICAgIHN1bW1hcnk6XG4gICAgICAgICdUaHJlZSB0dXJucyByZW1haW4gYmVmb3JlIHRoZSBhbm51YWwgc3Rld2FyZHNoaXAgYXVkaXQuIFNldCB0aGUgdG93blx1MjAxOXMgZmluYWwgc2Vhc29uYWwgcHJpb3JpdHk6JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYXV0dW1uX2dyZWVuX2JvbmQnLFxuICAgICAgICAgIGxhYmVsOiAnSXNzdWUgR3JlZW4gSGFyYm9yIEJvbmQnLFxuICAgICAgICAgIGVmZmVjdFRleHQ6ICcrJDE0MCBUcmVhc3VyeSBub3csICs1JSBGaXNoICYgKzUlIEFpcicsXG4gICAgICAgICAgdHJlYXN1cnlEZWx0YTogMTQwLFxuICAgICAgICAgIGZpc2hEZWx0YTogNSxcbiAgICAgICAgICBhaXJEZWx0YTogNSxcbiAgICAgICAgICBwcm9maXREZWx0YTogNjAsXG4gICAgICAgICAgc2F0aXNmYWN0aW9uRGVsdGE6IDgsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2F1dHVtbl9leHBvcnQnLFxuICAgICAgICAgIGxhYmVsOiAnQXV0dW1uIEV4cG9ydCBQdXNoJyxcbiAgICAgICAgICBlZmZlY3RUZXh0OiAnKyQyMjAgUHJvZml0LCAtOCUgRmlzaCwgLTclIEFpcicsXG4gICAgICAgICAgdHJlYXN1cnlEZWx0YTogNjAsXG4gICAgICAgICAgZmlzaERlbHRhOiAtOCxcbiAgICAgICAgICBhaXJEZWx0YTogLTcsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDIyMCxcbiAgICAgICAgICBzYXRpc2ZhY3Rpb25EZWx0YTogNSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYXV0dW1uX3Jlc3RvcmF0aW9uJyxcbiAgICAgICAgICBsYWJlbDogJ0JheSBSZXN0b3JhdGlvbiBQYWN0JyxcbiAgICAgICAgICBlZmZlY3RUZXh0OiAnLSQ4MCBUcmVhc3VyeSwgKzEyJSBGaXNoIFN0b2NrLCArMTAlIEFpciBRdWFsaXR5JyxcbiAgICAgICAgICB0cmVhc3VyeURlbHRhOiAtODAsXG4gICAgICAgICAgZmlzaERlbHRhOiAxMixcbiAgICAgICAgICBhaXJEZWx0YTogMTAsXG4gICAgICAgICAgcHJvZml0RGVsdGE6IDQwLFxuICAgICAgICAgIHNhdGlzZmFjdGlvbkRlbHRhOiAxMCxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfTtcbiAgfVxuXG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYWR2YW5jZVR1cm4oc3RhdGU6IFNpbVN0YXRlKToge1xuICBoZWF0d2F2ZVN0YXJ0ZWQ6IGJvb2xlYW47XG4gIGJhbnF1ZXRUcmlnZ2VyZWQ6IGJvb2xlYW47XG4gIGNvbGxhcHNlZDogYm9vbGVhbjtcbiAgd29uOiBib29sZWFuO1xufSB7XG4gIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzdGF0ZS5vdXRjb21lICE9PSBudWxsIHx8IHN0YXRlLmFjdGl2ZUJhbnF1ZXQgIT09IG51bGwpIHtcbiAgICByZXR1cm4geyBoZWF0d2F2ZVN0YXJ0ZWQ6IGZhbHNlLCBiYW5xdWV0VHJpZ2dlcmVkOiBmYWxzZSwgY29sbGFwc2VkOiBmYWxzZSwgd29uOiBmYWxzZSB9O1xuICB9XG5cbiAgY29uc3QgcmF0ZXMgPSBjb21wdXRlQm9hdEFuZEZhY3RvcnlSYXRlcyhzdGF0ZSk7XG4gIGNvbnN0IGZvcmVjYXN0ID0gZm9yZWNhc3RUdXJuKHN0YXRlKTtcblxuICAvLyBVcGRhdGUgZWFjaCBib2F0ICYgZmFjdG9yeSBzdGF0ZVxuICBmb3IgKGNvbnN0IGJvYXQgb2Ygc3RhdGUuYm9hdHMpIHtcbiAgICBjb25zdCByZXMgPSByYXRlcy5ib2F0UmVzdWx0cy5nZXQoYm9hdC5pZCk7XG4gICAgaWYgKHJlcykge1xuICAgICAgYm9hdC5hY3R1YWxDYXRjaCA9IE1hdGgucm91bmQocmVzLmNhdGNoQW10ICogMTApIC8gMTA7XG4gICAgICBib2F0LnByaXZhdGVQcm9maXQgPSByZXMucHJvZml0O1xuICAgIH1cbiAgICBib2F0LnBlcm1pdERlbHRhID0gMDtcbiAgfVxuICBmb3IgKGNvbnN0IGZhYyBvZiBzdGF0ZS5mYWN0b3JpZXMpIHtcbiAgICBjb25zdCByZXMgPSByYXRlcy5mYWNSZXN1bHRzLmdldChmYWMuaWQpO1xuICAgIGlmIChyZXMpIHtcbiAgICAgIGZhYy5hY3R1YWxFbWlzc2lvbiA9IE1hdGgucm91bmQocmVzLmVtaXNzaW9uQW10ICogMTApIC8gMTA7XG4gICAgICBmYWMucHJpdmF0ZVByb2ZpdCA9IHJlcy5wcm9maXQ7XG4gICAgfVxuICAgIGZhYy5wZXJtaXREZWx0YSA9IDA7XG4gIH1cblxuICAvLyBBcHBseSBmaXNoIHN0b2NrICYgYWlyIHF1YWxpdHkgY2hhbmdlc1xuICBzdGF0ZS5maXNoU3RvY2sgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHN0YXRlLmZpc2hTdG9jayArIGZvcmVjYXN0LmZpc2hEZWx0YSkgKiAxMCkgLyAxMCkpO1xuICBzdGF0ZS5haXJRdWFsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzdGF0ZS5haXJRdWFsaXR5ICsgZm9yZWNhc3QuYWlyRGVsdGEpICogMTApIC8gMTApKTtcblxuICAvLyBBcHBseSB0cmVhc3VyeSwgcHJvZml0LCBleHRlcm5hbCBjb3N0ICYgc29jaWFsIHdlbGZhcmVcbiAgY29uc3QgY29vcE1haW50ID0gc3RhdGUucG9saWN5LmNvb3BlcmF0aXZlUXVvdGEgPyAxNSA6IDA7XG4gIGNvbnN0IG5ldFRyZWFzdXJ5R2FpbiA9IHJhdGVzLnRheFJldmVudWUgLSBjb29wTWFpbnQgKyBNYXRoLnJvdW5kKHJhdGVzLnByaXZhdGVQcm9maXQgKiAwLjE0KTtcbiAgc3RhdGUudHJlYXN1cnkgPSBNYXRoLnJvdW5kKHN0YXRlLnRyZWFzdXJ5ICsgbmV0VHJlYXN1cnlHYWluKTtcbiAgc3RhdGUuY3VtdWxhdGl2ZVByb2ZpdCArPSByYXRlcy5wcml2YXRlUHJvZml0O1xuICBzdGF0ZS5jdW11bGF0aXZlVGF4UmV2ZW51ZSArPSByYXRlcy50YXhSZXZlbnVlO1xuICBzdGF0ZS5jdW11bGF0aXZlRXh0ZXJuYWxDb3N0ICs9IHJhdGVzLmV4dGVybmFsQ29zdDtcbiAgY29uc3QgdHVyblNvY2lhbFdlbGZhcmUgPSByYXRlcy5wcml2YXRlUHJvZml0ICsgcmF0ZXMudGF4UmV2ZW51ZSAtIHJhdGVzLmV4dGVybmFsQ29zdDtcbiAgc3RhdGUuY3VtdWxhdGl2ZVNvY2lhbFdlbGZhcmUgKz0gdHVyblNvY2lhbFdlbGZhcmU7XG5cbiAgLy8gUmVjb3JkIGhpc3RvcnlcbiAgc3RhdGUuaGlzdG9yeS5wdXNoKHtcbiAgICB0dXJuOiBzdGF0ZS50dXJuLFxuICAgIHNlYXNvbjogc3RhdGUuc2Vhc29uLFxuICAgIGZpc2hTdG9jazogc3RhdGUuZmlzaFN0b2NrLFxuICAgIGFpclF1YWxpdHk6IHN0YXRlLmFpclF1YWxpdHksXG4gICAgdHJlYXN1cnk6IHN0YXRlLnRyZWFzdXJ5LFxuICAgIHByaXZhdGVQcm9maXQ6IHJhdGVzLnByaXZhdGVQcm9maXQsXG4gICAgZXh0ZXJuYWxDb3N0OiByYXRlcy5leHRlcm5hbENvc3QsXG4gICAgc29jaWFsV2VsZmFyZTogdHVyblNvY2lhbFdlbGZhcmUsXG4gICAgdGF4UmV2ZW51ZTogcmF0ZXMudGF4UmV2ZW51ZSxcbiAgICBoZWF0d2F2ZTogc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgPiAwLFxuICB9KTtcblxuICBzdGF0ZS5sYXN0VHVyblN1bW1hcnkgPSBgVHVybiAke3N0YXRlLnR1cm59ICgke3N0YXRlLnNlYXNvbn0pOiBGaXNoICR7Zm9yZWNhc3QuZmlzaERlbHRhID49IDAgPyAnKycgOiAnJ30ke2ZvcmVjYXN0LmZpc2hEZWx0YX0lLCBBaXIgJHtmb3JlY2FzdC5haXJEZWx0YSA+PSAwID8gJysnIDogJyd9JHtmb3JlY2FzdC5haXJEZWx0YX0lLCBQcm9maXQgKyQke3JhdGVzLnByaXZhdGVQcm9maXR9JHtyYXRlcy50YXhSZXZlbnVlID4gMCA/IGAsIFRheCArJCR7cmF0ZXMudGF4UmV2ZW51ZX1gIDogJyd9LmA7XG5cbiAgLy8gVXBkYXRlIHNjb3JlXG4gIHN0YXRlLnNjb3JlID0gTWF0aC5tYXgoXG4gICAgMCxcbiAgICBNYXRoLnJvdW5kKFxuICAgICAgc3RhdGUuY3VtdWxhdGl2ZVByb2ZpdCAqIDAuNCArXG4gICAgICAgIHN0YXRlLmZpc2hTdG9jayAqIDE0ICtcbiAgICAgICAgc3RhdGUuYWlyUXVhbGl0eSAqIDE0ICtcbiAgICAgICAgc3RhdGUudHJhZGVzRXhlY3V0ZWQgKiA4MCAtXG4gICAgICAgIHN0YXRlLmN1bXVsYXRpdmVFeHRlcm5hbENvc3QgKiAwLjI1XG4gICAgKVxuICApO1xuXG4gIC8vIENoZWNrIGNvbGxhcHNlIGNvbmRpdGlvbnNcbiAgaWYgKHN0YXRlLmZpc2hTdG9jayA8PSAwKSB7XG4gICAgc3RhdGUub3V0Y29tZSA9ICdmaXNoX2NvbGxhcHNlJztcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHJlY29tcHV0ZVdhcm5pbmdzKHN0YXRlKTtcbiAgICByZXR1cm4geyBoZWF0d2F2ZVN0YXJ0ZWQ6IGZhbHNlLCBiYW5xdWV0VHJpZ2dlcmVkOiBmYWxzZSwgY29sbGFwc2VkOiB0cnVlLCB3b246IGZhbHNlIH07XG4gIH1cbiAgaWYgKHN0YXRlLmFpclF1YWxpdHkgPD0gMCkge1xuICAgIHN0YXRlLm91dGNvbWUgPSAnYWlyX2NvbGxhcHNlJztcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHJlY29tcHV0ZVdhcm5pbmdzKHN0YXRlKTtcbiAgICByZXR1cm4geyBoZWF0d2F2ZVN0YXJ0ZWQ6IGZhbHNlLCBiYW5xdWV0VHJpZ2dlcmVkOiBmYWxzZSwgY29sbGFwc2VkOiB0cnVlLCB3b246IGZhbHNlIH07XG4gIH1cbiAgaWYgKHN0YXRlLnRyZWFzdXJ5IDwgLTI1MCkge1xuICAgIHN0YXRlLm91dGNvbWUgPSAnZWNvbm9taWNfYnVzdCc7XG4gICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICByZWNvbXB1dGVXYXJuaW5ncyhzdGF0ZSk7XG4gICAgcmV0dXJuIHsgaGVhdHdhdmVTdGFydGVkOiBmYWxzZSwgYmFucXVldFRyaWdnZXJlZDogZmFsc2UsIGNvbGxhcHNlZDogdHJ1ZSwgd29uOiBmYWxzZSB9O1xuICB9XG5cbiAgLy8gQ2hlY2sgd2luIGNvbmRpdGlvbiBhdCBlbmQgb2YgVHVybiAxMlxuICBpZiAoc3RhdGUudHVybiA+PSBzdGF0ZS5tYXhUdXJucykge1xuICAgIGlmIChzdGF0ZS5maXNoU3RvY2sgPj0gQ1JJVElDQUxfVEhSRVNIT0xEICYmIHN0YXRlLmFpclF1YWxpdHkgPj0gQ1JJVElDQUxfVEhSRVNIT0xEKSB7XG4gICAgICBzdGF0ZS5vdXRjb21lID0gJ3ZpY3RvcnknO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuZmlzaFN0b2NrIDwgQ1JJVElDQUxfVEhSRVNIT0xEKSB7XG4gICAgICBzdGF0ZS5vdXRjb21lID0gJ2Zpc2hfY29sbGFwc2UnO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGF0ZS5vdXRjb21lID0gJ2Fpcl9jb2xsYXBzZSc7XG4gICAgfVxuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgcmVjb21wdXRlV2FybmluZ3Moc3RhdGUpO1xuICAgIHJldHVybiB7XG4gICAgICBoZWF0d2F2ZVN0YXJ0ZWQ6IGZhbHNlLFxuICAgICAgYmFucXVldFRyaWdnZXJlZDogZmFsc2UsXG4gICAgICBjb2xsYXBzZWQ6IHN0YXRlLm91dGNvbWUgIT09ICd2aWN0b3J5JyxcbiAgICAgIHdvbjogc3RhdGUub3V0Y29tZSA9PT0gJ3ZpY3RvcnknLFxuICAgIH07XG4gIH1cblxuICAvLyBDaGVjayBpZiBhIFNlYXNvbmFsIEhhcnZlc3QgQmFucXVldCB0cmlnZ2VycyBhdCBlbmQgb2YgVHVybiAzLCA2LCBvciA5XG4gIGNvbnN0IGJhbnF1ZXQgPSBjcmVhdGVCYW5xdWV0Rm9yVHVybihzdGF0ZS50dXJuLCBzdGF0ZSk7XG5cbiAgLy8gQWR2YW5jZSB0dXJuIGNvdW50ZXIgJiBzZWFzb25cbiAgc3RhdGUudHVybiArPSAxO1xuICBzdGF0ZS5zZWFzb24gPSBnZXRTZWFzb25Gb3JUdXJuKHN0YXRlLnR1cm4pO1xuXG4gIC8vIEhlYXR3YXZlIHNjaGVkdWxlOiBUdXJuIDQgKFN1bW1lciBoZWF0d2F2ZSwgMiB0dXJucykgJiBUdXJuIDggKExhdGUgU3VtbWVyL0F1dHVtbiBoZWF0d2F2ZSwgMiB0dXJucylcbiAgbGV0IGhlYXR3YXZlU3RhcnRlZCA9IGZhbHNlO1xuICBpZiAoc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgPiAwKSB7XG4gICAgc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgLT0gMTtcbiAgfVxuICBpZiAoc3RhdGUudHVybiA9PT0gNCB8fCBzdGF0ZS50dXJuID09PSA4KSB7XG4gICAgc3RhdGUuaGVhdHdhdmVUdXJuc0xlZnQgPSAyO1xuICAgIGhlYXR3YXZlU3RhcnRlZCA9IHRydWU7XG4gIH1cblxuICAvLyBSZWZyZXNoIHBlcm1pdCB0cmFkZXMgZm9yIHRoZSBuZXcgdHVybiBpZiBDYXAtYW5kLVRyYWRlIGlzIGFjdGl2ZVxuICBzdGF0ZS5wZXJtaXRUcmFkZXMgPSBnZW5lcmF0ZVBlcm1pdFRyYWRlcyhzdGF0ZSk7XG5cbiAgaWYgKGJhbnF1ZXQpIHtcbiAgICBzdGF0ZS5hY3RpdmVCYW5xdWV0ID0gYmFucXVldDtcbiAgfVxuXG4gIHJlY29tcHV0ZVdhcm5pbmdzKHN0YXRlKTtcbiAgcmV0dXJuIHtcbiAgICBoZWF0d2F2ZVN0YXJ0ZWQsXG4gICAgYmFucXVldFRyaWdnZXJlZDogYmFucXVldCAhPT0gbnVsbCxcbiAgICBjb2xsYXBzZWQ6IGZhbHNlLFxuICAgIHdvbjogZmFsc2UsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBleGVjdXRlUGVybWl0VHJhZGUoc3RhdGU6IFNpbVN0YXRlLCB0cmFkZUlkOiBzdHJpbmcpOiBQZXJtaXRUcmFkZU9mZmVyIHwgbnVsbCB7XG4gIGNvbnN0IHRyYWRlID0gc3RhdGUucGVybWl0VHJhZGVzLmZpbmQoKHQpID0+IHQuaWQgPT09IHRyYWRlSWQgJiYgIXQuZXhlY3V0ZWQpO1xuICBpZiAoIXRyYWRlKSByZXR1cm4gbnVsbDtcbiAgdHJhZGUuZXhlY3V0ZWQgPSB0cnVlO1xuICBzdGF0ZS50cmFkZXNFeGVjdXRlZCArPSAxO1xuXG4gIC8vIEVmZmljaWVuY3kgZ2FpbiBmcm9tIHRyYWRpbmcgcGVybWl0cyBiZXR3ZWVuIGxvdy1NQUMgc2VsbGVyICYgaGlnaC1NQUMgYnV5ZXIhXG4gIHN0YXRlLmN1bXVsYXRpdmVQcm9maXQgKz0gdHJhZGUuZWZmaWNpZW5jeUdhaW47XG4gIHN0YXRlLmN1bXVsYXRpdmVTb2NpYWxXZWxmYXJlICs9IHRyYWRlLmVmZmljaWVuY3lHYWluO1xuICBzdGF0ZS50cmVhc3VyeSArPSBNYXRoLnJvdW5kKHRyYWRlLmVmZmljaWVuY3lHYWluICogMC40NSk7XG4gIHN0YXRlLnNjb3JlICs9IHRyYWRlLmVmZmljaWVuY3lHYWluICogMjtcblxuICBpZiAodHJhZGUua2luZCA9PT0gJ2VtaXNzaW9ucycpIHtcbiAgICBjb25zdCBzZWxsZXIgPSBzdGF0ZS5mYWN0b3JpZXMuZmluZCgoZikgPT4gZi5pZCA9PT0gdHJhZGUuc2VsbGVySWQpO1xuICAgIGNvbnN0IGJ1eWVyID0gc3RhdGUuZmFjdG9yaWVzLmZpbmQoKGYpID0+IGYuaWQgPT09IHRyYWRlLmJ1eWVySWQpO1xuICAgIGlmIChzZWxsZXIpIHNlbGxlci5wZXJtaXREZWx0YSAtPSB0cmFkZS51bml0cztcbiAgICBpZiAoYnV5ZXIpIGJ1eWVyLnBlcm1pdERlbHRhICs9IHRyYWRlLnVuaXRzO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IHNlbGxlciA9IHN0YXRlLmJvYXRzLmZpbmQoKGIpID0+IGIuaWQgPT09IHRyYWRlLnNlbGxlcklkKTtcbiAgICBjb25zdCBidXllciA9IHN0YXRlLmJvYXRzLmZpbmQoKGIpID0+IGIuaWQgPT09IHRyYWRlLmJ1eWVySWQpO1xuICAgIGlmIChzZWxsZXIpIHNlbGxlci5wZXJtaXREZWx0YSAtPSB0cmFkZS51bml0cztcbiAgICBpZiAoYnV5ZXIpIGJ1eWVyLnBlcm1pdERlbHRhICs9IHRyYWRlLnVuaXRzO1xuICB9XG5cbiAgcmV0dXJuIHRyYWRlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXBwbHlCYW5xdWV0Q2hvaWNlKHN0YXRlOiBTaW1TdGF0ZSwgY2hvaWNlSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBpZiAoIXN0YXRlLmFjdGl2ZUJhbnF1ZXQpIHJldHVybiBmYWxzZTtcbiAgY29uc3QgY2hvaWNlID0gc3RhdGUuYWN0aXZlQmFucXVldC5jaG9pY2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNob2ljZUlkKTtcbiAgaWYgKCFjaG9pY2UpIHJldHVybiBmYWxzZTtcblxuICBzdGF0ZS50cmVhc3VyeSArPSBjaG9pY2UudHJlYXN1cnlEZWx0YTtcbiAgc3RhdGUuZmlzaFN0b2NrID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzdGF0ZS5maXNoU3RvY2sgKyBjaG9pY2UuZmlzaERlbHRhKSAqIDEwKSAvIDEwKSk7XG4gIHN0YXRlLmFpclF1YWxpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHN0YXRlLmFpclF1YWxpdHkgKyBjaG9pY2UuYWlyRGVsdGEpICogMTApIC8gMTApKTtcbiAgc3RhdGUuY3VtdWxhdGl2ZVByb2ZpdCArPSBjaG9pY2UucHJvZml0RGVsdGE7XG4gIHN0YXRlLmN1bXVsYXRpdmVTb2NpYWxXZWxmYXJlICs9IGNob2ljZS5wcm9maXREZWx0YTtcblxuICBmb3IgKGNvbnN0IGIgb2Ygc3RhdGUuYm9hdHMpIHtcbiAgICBiLnNhdGlzZmFjdGlvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgYi5zYXRpc2ZhY3Rpb24gKyBjaG9pY2Uuc2F0aXNmYWN0aW9uRGVsdGEpKTtcbiAgfVxuICBmb3IgKGNvbnN0IGYgb2Ygc3RhdGUuZmFjdG9yaWVzKSB7XG4gICAgZi5zYXRpc2ZhY3Rpb24gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGYuc2F0aXNmYWN0aW9uICsgY2hvaWNlLnNhdGlzZmFjdGlvbkRlbHRhKSk7XG4gIH1cblxuICBpZiAoY2hvaWNlLnNwZWNpYWwgPT09ICdtYXJpbmVfc2FuY3R1YXJ5Jykge1xuICAgIHN0YXRlLnBvbGljeS5zYW5jdHVhcnlCb251cyArPSAzO1xuICB9IGVsc2UgaWYgKGNob2ljZS5zcGVjaWFsID09PSAnc3RyZW5ndGhlbl9jb29wJykge1xuICAgIHN0YXRlLnBvbGljeS5jb29wZXJhdGl2ZVN0cmVuZ3RoICs9IDAuMjU7XG4gICAgc3RhdGUucG9saWN5LmNvb3BlcmF0aXZlUXVvdGEgPSB0cnVlO1xuICB9IGVsc2UgaWYgKGNob2ljZS5zcGVjaWFsID09PSAndGF4X3JlYmF0ZScpIHtcbiAgICBzdGF0ZS5wb2xpY3kuY2l0aXplbkRpdmlkZW5kQWN0aXZlID0gdHJ1ZTtcbiAgfVxuXG4gIHN0YXRlLmxhc3RUdXJuU3VtbWFyeSA9IGBCYW5xdWV0IERlY2lzaW9uOiAke2Nob2ljZS5sYWJlbH0gKCR7Y2hvaWNlLmVmZmVjdFRleHR9KS5gO1xuICBzdGF0ZS5hY3RpdmVCYW5xdWV0ID0gbnVsbDtcbiAgcmVjb21wdXRlV2FybmluZ3Moc3RhdGUpO1xuICByZXR1cm4gdHJ1ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFN0ZXdhcmRHcmFkZShzdGF0ZTogU2ltU3RhdGUpOiB7IGdyYWRlOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmcgfSB7XG4gIGlmIChzdGF0ZS5vdXRjb21lICE9PSAndmljdG9yeScpIHtcbiAgICByZXR1cm4geyBncmFkZTogJ0YnLCBsYWJlbDogJ0NvbW1vbnMgQ29sbGFwc2VkJyB9O1xuICB9XG4gIGNvbnN0IGVjb0F2ZyA9IChzdGF0ZS5maXNoU3RvY2sgKyBzdGF0ZS5haXJRdWFsaXR5KSAvIDI7XG4gIGlmIChlY29BdmcgPj0gNzAgJiYgc3RhdGUuY3VtdWxhdGl2ZVByb2ZpdCA+PSA1MjAwKSB7XG4gICAgcmV0dXJuIHsgZ3JhZGU6ICdTJywgbGFiZWw6ICdNYXN0ZXIgQ29tbW9ucyBTdGV3YXJkJyB9O1xuICB9XG4gIGlmIChlY29BdmcgPj0gNTUgJiYgc3RhdGUuY3VtdWxhdGl2ZVByb2ZpdCA+PSA0MjAwKSB7XG4gICAgcmV0dXJuIHsgZ3JhZGU6ICdBJywgbGFiZWw6ICdCYWxhbmNlZCBFY29ub21pc3QnIH07XG4gIH1cbiAgaWYgKGVjb0F2ZyA+PSA0MCkge1xuICAgIHJldHVybiB7IGdyYWRlOiAnQicsIGxhYmVsOiAnQ29hc3RhbCBNZWRpYXRvcicgfTtcbiAgfVxuICByZXR1cm4geyBncmFkZTogJ0MnLCBsYWJlbDogJ0ZyYWdpbGUgRXF1aWxpYnJpdW0nIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgQ09PUF9CUk9LRVJfQ09TVCxcbiAgQ1JJVElDQUxfVEhSRVNIT0xELFxuICBFQ09fTkVUX0NPU1QsXG4gIFNDUlVCQkVSX0NPU1QsXG4gIGZvcmVjYXN0VHVybixcbiAgZ2V0U3Rld2FyZEdyYWRlLFxufSBmcm9tICcuL3NpbSc7XG5pbXBvcnQgeyBDYXBMZXZlbCwgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2V0VGF4OiAodGF4OiAwIHwgMTUgfCAzMCB8IDQ1KSA9PiB2b2lkO1xuICBvblNldENhcDogKGxldmVsOiBDYXBMZXZlbCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVDb29wOiAoKSA9PiB2b2lkO1xuICBvbkJ1eUVjb05ldDogKGJvYXRJZD86IHN0cmluZykgPT4gdm9pZDtcbiAgb25CdXlTY3J1YmJlcjogKGZhY3RvcnlJZD86IHN0cmluZykgPT4gdm9pZDtcbiAgb25FeGVjdXRlVHJhZGU6ICh0cmFkZUlkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uRW5kVHVybjogKCkgPT4gdm9pZDtcbiAgb25CYW5xdWV0Q2hvaWNlOiAoY2hvaWNlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25QbGF5QWdhaW46ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25DbG9zZUluc3BlY3RvcjogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFVJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIGFsZXJ0U3RhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtc3RhY2snKSE7XG4gIHByaXZhdGUgcGVybWl0UGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGVybWl0LXBhbmVsJykhO1xuICBwcml2YXRlIHBlcm1pdENhcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Blcm1pdC1jYXAtYmFkZ2UnKSE7XG4gIHByaXZhdGUgcGVybWl0Q2FyZHNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Blcm1pdC1jYXJkcy1saXN0JykhO1xuICBwcml2YXRlIGVudGl0eUluc3BlY3RvciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbnRpdHktaW5zcGVjdG9yJykhO1xuXG4gIHByaXZhdGUgbWV0ZXJGaXNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLWZpc2gnKSE7XG4gIHByaXZhdGUgbWV0ZXJBaXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItYWlyJykhO1xuICBwcml2YXRlIHZhbEZpc2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWZpc2gnKSE7XG4gIHByaXZhdGUgYmFyRmlzaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZmlzaCcpITtcbiAgcHJpdmF0ZSB2YWxBaXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWFpcicpITtcbiAgcHJpdmF0ZSBiYXJBaXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWFpcicpITtcbiAgcHJpdmF0ZSB2YWxUcmVhc3VyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdHJlYXN1cnknKSE7XG4gIHByaXZhdGUgdmFsUHJvZml0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1wcm9maXQnKSE7XG4gIHByaXZhdGUgdmFsU2Vhc29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zZWFzb24nKSE7XG4gIHByaXZhdGUgdmFsVHVybiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdHVybicpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjYXJkVGF4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtdGF4JykhO1xuICBwcml2YXRlIGNoaXBUYXggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hpcC10YXgnKSE7XG4gIHByaXZhdGUgZGVzY1RheCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNjLXRheCcpITtcbiAgcHJpdmF0ZSBjdHJsVGF4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmwtdGF4JykhO1xuXG4gIHByaXZhdGUgY2FyZENhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLWNhcCcpITtcbiAgcHJpdmF0ZSBjaGlwQ2FwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtY2FwJykhO1xuICBwcml2YXRlIGRlc2NDYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzYy1jYXAnKSE7XG4gIHByaXZhdGUgY3RybENhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdHJsLWNhcCcpITtcblxuICBwcml2YXRlIGNhcmRDb29wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtY29vcCcpITtcbiAgcHJpdmF0ZSBjaGlwQ29vcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGlwLWNvb3AnKSE7XG4gIHByaXZhdGUgZGVzY0Nvb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzYy1jb29wJykhO1xuICBwcml2YXRlIGJ0bkNvb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvb3AnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNhcmRUZWNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtdGVjaCcpITtcbiAgcHJpdmF0ZSBjaGlwVGVjaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGlwLXRlY2gnKSE7XG4gIHByaXZhdGUgYnRuRWNvTmV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lY28tbmV0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU2NydWJiZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjcnViYmVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmb3JlY2FzdExpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9yZWNhc3QtbGluZScpITtcbiAgcHJpdmF0ZSBidG5OZXh0VHVybiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC10dXJuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBiYW5xdWV0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFucXVldC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBiYW5xdWV0RXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5xdWV0LWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgYmFucXVldFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhbnF1ZXQtdGl0bGUnKSE7XG4gIHByaXZhdGUgYmFucXVldExlZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFucXVldC1sZWZ0JykhO1xuICBwcml2YXRlIGJhbnF1ZXRSaWdodCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5xdWV0LXJpZ2h0JykhO1xuICBwcml2YXRlIGJhbnF1ZXRTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhbnF1ZXQtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBiYW5xdWV0Q2hvaWNlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5xdWV0LWNob2ljZXMnKSE7XG5cbiAgcHJpdmF0ZSBnYW1lb3Zlck1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW1vZGFsJykhO1xuICBwcml2YXRlIGdvRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1leWVicm93JykhO1xuICBwcml2YXRlIGdvVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tdGl0bGUnKSE7XG4gIHByaXZhdGUgZ29TdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBnb1N0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN0YXRzJykhO1xuICBwcml2YXRlIGdvQ29zdEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1jb3N0LWJveCcpITtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwdWJsaWMgbWFya1NjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgU3Rld2FyZHNoaXAnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuXG4gICAgdGhpcy5jdHJsVGF4LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidXR0b25bZGF0YS10YXhdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHZhbCA9IE51bWJlcihidG4uZGF0YXNldC50YXgpIGFzIDAgfCAxNSB8IDMwIHwgNDU7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2V0VGF4KHZhbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY3RybENhcC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignYnV0dG9uW2RhdGEtY2FwXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB2YWwgPSBidG4uZGF0YXNldC5jYXAgYXMgQ2FwTGV2ZWw7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2V0Q2FwKHZhbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29vcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlQ29vcCgpKTtcbiAgICB0aGlzLmJ0bkVjb05ldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uQnV5RWNvTmV0KCkpO1xuICAgIHRoaXMuYnRuU2NydWJiZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkJ1eVNjcnViYmVyKCkpO1xuICAgIHRoaXMuYnRuTmV4dFR1cm4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkVuZFR1cm4oKSk7XG4gICAgdGhpcy5idG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblBsYXlBZ2FpbigpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzR2FtZU92ZXIgPSBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgaXNUaXRsZSk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG5cbiAgICAvLyBUb3AgbWV0ZXJzXG4gICAgY29uc3QgZmlzaFBjdCA9IE1hdGgucm91bmQoc3RhdGUuZmlzaFN0b2NrKTtcbiAgICBjb25zdCBhaXJQY3QgPSBNYXRoLnJvdW5kKHN0YXRlLmFpclF1YWxpdHkpO1xuICAgIHRoaXMudmFsRmlzaC50ZXh0Q29udGVudCA9IGAke2Zpc2hQY3R9JWA7XG4gICAgdGhpcy5iYXJGaXNoLnN0eWxlLndpZHRoID0gYCR7ZmlzaFBjdH0lYDtcbiAgICB0aGlzLmJhckZpc2guY2xhc3NMaXN0LnRvZ2dsZSgnbG93JywgZmlzaFBjdCA8PSBDUklUSUNBTF9USFJFU0hPTEQpO1xuICAgIHRoaXMubWV0ZXJGaXNoLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIGZpc2hQY3QgPD0gQ1JJVElDQUxfVEhSRVNIT0xEKTtcblxuICAgIHRoaXMudmFsQWlyLnRleHRDb250ZW50ID0gYCR7YWlyUGN0fSVgO1xuICAgIHRoaXMuYmFyQWlyLnN0eWxlLndpZHRoID0gYCR7YWlyUGN0fSVgO1xuICAgIHRoaXMuYmFyQWlyLmNsYXNzTGlzdC50b2dnbGUoJ2xvdycsIGFpclBjdCA8PSBDUklUSUNBTF9USFJFU0hPTEQpO1xuICAgIHRoaXMubWV0ZXJBaXIuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyJywgYWlyUGN0IDw9IENSSVRJQ0FMX1RIUkVTSE9MRCk7XG5cbiAgICB0aGlzLnZhbFRyZWFzdXJ5LnRleHRDb250ZW50ID0gYCQke3N0YXRlLnRyZWFzdXJ5fWA7XG4gICAgdGhpcy52YWxQcm9maXQudGV4dENvbnRlbnQgPSBgJCR7c3RhdGUuY3VtdWxhdGl2ZVByb2ZpdH1gO1xuICAgIHRoaXMudmFsU2Vhc29uLnRleHRDb250ZW50ID0gc3RhdGUuc2Vhc29uO1xuICAgIHRoaXMudmFsVHVybi50ZXh0Q29udGVudCA9IGBUdXJuICR7c3RhdGUudHVybn0gLyAke3N0YXRlLm1heFR1cm5zfWA7XG5cbiAgICAvLyBBbGVydHMgJiBoZWF0d2F2ZSBzdGFja1xuICAgIGlmIChpc1BsYXlpbmcgJiYgc3RhdGUud2FybmluZ3MubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hbGVydFN0YWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5hbGVydFN0YWNrLmlubmVySFRNTCA9ICcnO1xuICAgICAgc3RhdGUud2FybmluZ3MuZm9yRWFjaCgodykgPT4ge1xuICAgICAgICBjb25zdCBwaWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHBpbGwuY2xhc3NOYW1lID0gdy5pbmNsdWRlcygnSEVBVFdBVkUnKSA/ICdhbGVydC1waWxsIGhlYXR3YXZlJyA6ICdhbGVydC1waWxsJztcbiAgICAgICAgcGlsbC50ZXh0Q29udGVudCA9IHc7XG4gICAgICAgIHRoaXMuYWxlcnRTdGFjay5hcHBlbmRDaGlsZChwaWxsKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsZXJ0U3RhY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gUG9saWN5IENhcmQgMTogUGlnb3V2aWFuIFRheFxuICAgIGNvbnN0IHRheCA9IHN0YXRlLnBvbGljeS5waWdvdXZpYW5UYXg7XG4gICAgdGhpcy5jaGlwVGF4LnRleHRDb250ZW50ID0gYCQke3RheH0gLyB1bml0YDtcbiAgICB0aGlzLmNhcmRUYXguY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXBvbGljeScsIHRheCA+IDApO1xuICAgIHRoaXMuZGVzY1RheC50ZXh0Q29udGVudCA9XG4gICAgICB0YXggPT09IDBcbiAgICAgICAgPyAnTVBDIDwgTVNDIChVbnByaWNlZCBleHRlcm5hbGl0eSknXG4gICAgICAgIDogdGF4ID09PSAxNVxuICAgICAgICAgID8gJ1BhcnRpYWwgc29jaWFsIGNvc3QgcHJpY2luZydcbiAgICAgICAgICA6IHRheCA9PT0gMzBcbiAgICAgICAgICAgID8gJ01QQyBcdTIyNDggTVNDIChCYWxhbmNlZCBwcmljaW5nKSdcbiAgICAgICAgICAgIDogJ1N0cm9uZyBpbnRlcm5hbGl6aW5nIHRheCc7XG4gICAgdGhpcy5jdHJsVGF4LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidXR0b25bZGF0YS10YXhdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgTnVtYmVyKGJ0bi5kYXRhc2V0LnRheCkgPT09IHRheCk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2xpY3kgQ2FyZCAyOiBDYXAgJiBUcmFkZVxuICAgIGNvbnN0IGNhcCA9IHN0YXRlLnBvbGljeS5jYXBMZXZlbDtcbiAgICB0aGlzLmNoaXBDYXAudGV4dENvbnRlbnQgPSBjYXAgPT09ICdvZmYnID8gJ09mZicgOiBjYXAgPT09ICdtb2RlcmF0ZScgPyAnTW9kZXJhdGUnIDogJ1N0cmljdCc7XG4gICAgdGhpcy5jYXJkQ2FwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1wb2xpY3knLCBjYXAgIT09ICdvZmYnKTtcbiAgICB0aGlzLmRlc2NDYXAudGV4dENvbnRlbnQgPVxuICAgICAgY2FwID09PSAnb2ZmJ1xuICAgICAgICA/ICdPcGVuLWFjY2VzcyBjb21tb25zJ1xuICAgICAgICA6IGNhcCA9PT0gJ21vZGVyYXRlJ1xuICAgICAgICAgID8gJ1Blcm1pdHMgdHJhZGFibGUgKC0zNSUgY2FwKSdcbiAgICAgICAgICA6ICdTdHJpY3QgZWNvLWNhcCAoLTU1JSBjYXApJztcbiAgICB0aGlzLmN0cmxDYXAucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbltkYXRhLWNhcF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5jYXAgPT09IGNhcCk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2xpY3kgQ2FyZCAzOiBGbGVldCBDby1vcFxuICAgIGNvbnN0IGNvb3AgPSBzdGF0ZS5wb2xpY3kuY29vcGVyYXRpdmVRdW90YTtcbiAgICB0aGlzLmNoaXBDb29wLnRleHRDb250ZW50ID0gY29vcCA/ICdBY3RpdmUnIDogJ0luYWN0aXZlJztcbiAgICB0aGlzLmNhcmRDb29wLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1wb2xpY3knLCBjb29wKTtcbiAgICB0aGlzLmRlc2NDb29wLnRleHRDb250ZW50ID0gY29vcFxuICAgICAgPyAnNSBmbGVldHMgc2hhcmUgc3VzdGFpbmFibGUgcXVvdGEnXG4gICAgICA6IGBWb2x1bnRhcnkgY2F0Y2ggcGFjdCAoJCR7Q09PUF9CUk9LRVJfQ09TVH0pYDtcbiAgICB0aGlzLmJ0bkNvb3AudGV4dENvbnRlbnQgPSBjb29wID8gJ0Rpc3NvbHZlIFBhY3QnIDogYEJyb2tlciBQYWN0ICgkJHtDT09QX0JST0tFUl9DT1NUfSlgO1xuICAgIHRoaXMuYnRuQ29vcC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBjb29wKTtcbiAgICB0aGlzLmJ0bkNvb3AuZGlzYWJsZWQgPSAhY29vcCAmJiBzdGF0ZS50cmVhc3VyeSA8IENPT1BfQlJPS0VSX0NPU1Q7XG5cbiAgICAvLyBQb2xpY3kgQ2FyZCA0OiBDbGVhbi1UZWNoXG4gICAgY29uc3QgdXBncmFkZWRCb2F0cyA9IHN0YXRlLmJvYXRzLmZpbHRlcigoYikgPT4gYi5oYXNFY29OZXRzKS5sZW5ndGg7XG4gICAgY29uc3QgdXBncmFkZWRGYWNzID0gc3RhdGUuZmFjdG9yaWVzLmZpbHRlcigoZikgPT4gZi5oYXNTY3J1YmJlcnMpLmxlbmd0aDtcbiAgICBjb25zdCB0b3RhbFVwZ3JhZGVzID0gdXBncmFkZWRCb2F0cyArIHVwZ3JhZGVkRmFjcztcbiAgICB0aGlzLmNoaXBUZWNoLnRleHRDb250ZW50ID0gYCR7dG90YWxVcGdyYWRlc30gLyA5YDtcbiAgICB0aGlzLmNhcmRUZWNoLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1wb2xpY3knLCB0b3RhbFVwZ3JhZGVzID4gMCk7XG5cbiAgICBjb25zdCBhbnlCb2F0TGVmdCA9IHVwZ3JhZGVkQm9hdHMgPCBzdGF0ZS5ib2F0cy5sZW5ndGg7XG4gICAgY29uc3QgYW55RmFjTGVmdCA9IHVwZ3JhZGVkRmFjcyA8IHN0YXRlLmZhY3Rvcmllcy5sZW5ndGg7XG4gICAgdGhpcy5idG5FY29OZXQudGV4dENvbnRlbnQgPSBhbnlCb2F0TGVmdCA/IGBFY28tTmV0ICQke0VDT19ORVRfQ09TVH1gIDogJ0FsbCBCb2F0cyBFY28nO1xuICAgIHRoaXMuYnRuRWNvTmV0LmRpc2FibGVkID0gIWFueUJvYXRMZWZ0IHx8IHN0YXRlLnRyZWFzdXJ5IDwgRUNPX05FVF9DT1NUO1xuXG4gICAgdGhpcy5idG5TY3J1YmJlci50ZXh0Q29udGVudCA9IGFueUZhY0xlZnQgPyBgU2NydWJiZXIgJCR7U0NSVUJCRVJfQ09TVH1gIDogJ0FsbCBDbGVhbic7XG4gICAgdGhpcy5idG5TY3J1YmJlci5kaXNhYmxlZCA9ICFhbnlGYWNMZWZ0IHx8IHN0YXRlLnRyZWFzdXJ5IDwgU0NSVUJCRVJfQ09TVDtcblxuICAgIC8vIFR1cm4gZm9yZWNhc3RcbiAgICBjb25zdCBmYyA9IGZvcmVjYXN0VHVybihzdGF0ZSk7XG4gICAgY29uc3QgZlNpZ24gPSBmYy5maXNoRGVsdGEgPj0gMCA/ICcrJyA6ICcnO1xuICAgIGNvbnN0IGFTaWduID0gZmMuYWlyRGVsdGEgPj0gMCA/ICcrJyA6ICcnO1xuICAgIHRoaXMuZm9yZWNhc3RMaW5lLnRleHRDb250ZW50ID0gYEVzdC4gRmlzaDogJHtmU2lnbn0ke2ZjLmZpc2hEZWx0YX0lIHwgQWlyOiAke2FTaWdufSR7ZmMuYWlyRGVsdGF9JSB8IFRheDogKyQke2ZjLmVzdFRheFJldmVudWV9YDtcbiAgICB0aGlzLmJ0bk5leHRUdXJuLmRpc2FibGVkID0gc3RhdGUuYWN0aXZlQmFucXVldCAhPT0gbnVsbDtcblxuICAgIC8vIFBlcm1pdCBNYXJrZXQgRHJhd2VyXG4gICAgdGhpcy5yZW5kZXJQZXJtaXRNYXJrZXQoc3RhdGUsIGlzUGxheWluZyk7XG5cbiAgICAvLyBTZWxlY3RlZCBFbnRpdHkgSW5zcGVjdG9yXG4gICAgdGhpcy5yZW5kZXJFbnRpdHlJbnNwZWN0b3Ioc3RhdGUsIGlzUGxheWluZyk7XG5cbiAgICAvLyBCYW5xdWV0IE1vZGFsXG4gICAgdGhpcy5yZW5kZXJCYW5xdWV0TW9kYWwoc3RhdGUpO1xuXG4gICAgLy8gR2FtZSBPdmVyIFN1bW1hcnkgTW9kYWxcbiAgICB0aGlzLnJlbmRlckdhbWVPdmVyTW9kYWwoc3RhdGUsIGlzR2FtZU92ZXIpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQZXJtaXRNYXJrZXQoc3RhdGU6IFNpbVN0YXRlLCBpc1BsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIWlzUGxheWluZyB8fCBzdGF0ZS5wb2xpY3kuY2FwTGV2ZWwgPT09ICdvZmYnIHx8IHN0YXRlLnBlcm1pdFRyYWRlcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMucGVybWl0UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5wZXJtaXRQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnBlcm1pdENhcEJhZGdlLnRleHRDb250ZW50ID1cbiAgICAgIHN0YXRlLnBvbGljeS5jYXBMZXZlbCA9PT0gJ3N0cmljdCcgPyAnU3RyaWN0IENhcCcgOiAnTW9kZXJhdGUgQ2FwJztcbiAgICB0aGlzLnBlcm1pdENhcmRzTGlzdC5pbm5lckhUTUwgPSAnJztcblxuICAgIHN0YXRlLnBlcm1pdFRyYWRlcy5mb3JFYWNoKCh0cmFkZSkgPT4ge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSB0cmFkZS5leGVjdXRlZCA/ICdwZXJtaXQtY2FyZCBkb25lJyA6ICdwZXJtaXQtY2FyZCc7XG5cbiAgICAgIGNvbnN0IGtpbmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGtpbmQuY2xhc3NOYW1lID0gJ3Blcm1pdC1jYXJkLWtpbmQnO1xuICAgICAga2luZC50ZXh0Q29udGVudCA9IHRyYWRlLmtpbmQgPT09ICdlbWlzc2lvbnMnID8gJ0NhcmJvbiAvIFNtb2cgUGVybWl0JyA6ICdDYXRjaCBRdW90YSBQZXJtaXQnO1xuXG4gICAgICBjb25zdCByb3V0ZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm91dGUuY2xhc3NOYW1lID0gJ3Blcm1pdC1jYXJkLXJvdXRlJztcbiAgICAgIHJvdXRlLnRleHRDb250ZW50ID0gYCR7dHJhZGUuc2VsbGVyTmFtZX0gXHUyMTkyICR7dHJhZGUuYnV5ZXJOYW1lfSAoJHt0cmFkZS51bml0c311IEAgJCR7dHJhZGUucHJpY2VQZXJVbml0fSlgO1xuXG4gICAgICBjb25zdCBtZXRhID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBtZXRhLmNsYXNzTmFtZSA9ICdwZXJtaXQtY2FyZC1tZXRhJztcbiAgICAgIG1ldGEuaW5uZXJIVE1MID0gYDxzcGFuPkVmZmljaWVuY3kgR2Fpbjwvc3Bhbj48c3Ryb25nPiskJHt0cmFkZS5lZmZpY2llbmN5R2Fpbn08L3N0cm9uZz5gO1xuXG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2J0bi10cmFkZSc7XG4gICAgICBidG4uZGlzYWJsZWQgPSB0cmFkZS5leGVjdXRlZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHRyYWRlLmV4ZWN1dGVkID8gJ1x1MjcxMyBDbGVhcmVkJyA6ICdDbGVhciBQZXJtaXQgVHJhZGUnO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25FeGVjdXRlVHJhZGUodHJhZGUuaWQpKTtcblxuICAgICAgY2FyZC5hcHBlbmQoa2luZCwgcm91dGUsIG1ldGEsIGJ0bik7XG4gICAgICB0aGlzLnBlcm1pdENhcmRzTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRW50aXR5SW5zcGVjdG9yKHN0YXRlOiBTaW1TdGF0ZSwgaXNQbGF5aW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCFpc1BsYXlpbmcgfHwgIXN0YXRlLnNlbGVjdGVkRW50aXR5SWQpIHtcbiAgICAgIHRoaXMuZW50aXR5SW5zcGVjdG9yLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGJvYXQgPSBzdGF0ZS5ib2F0cy5maW5kKChiKSA9PiBiLmlkID09PSBzdGF0ZS5zZWxlY3RlZEVudGl0eUlkKTtcbiAgICBjb25zdCBmYWMgPSBzdGF0ZS5mYWN0b3JpZXMuZmluZCgoZikgPT4gZi5pZCA9PT0gc3RhdGUuc2VsZWN0ZWRFbnRpdHlJZCk7XG4gICAgaWYgKCFib2F0ICYmICFmYWMpIHtcbiAgICAgIHRoaXMuZW50aXR5SW5zcGVjdG9yLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZW50aXR5SW5zcGVjdG9yLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW50aXR5SW5zcGVjdG9yLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3QgaGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGhlYWQuY2xhc3NOYW1lID0gJ2luc3AtaGVhZCc7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgdGl0bGUuY2xhc3NOYW1lID0gJ2luc3AtdGl0bGUnO1xuICAgIHRpdGxlLnRleHRDb250ZW50ID0gYm9hdCA/IGJvYXQubmFtZSA6IGZhYyEubmFtZTtcblxuICAgIGNvbnN0IGNsb3NlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgY2xvc2VCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIGNsb3NlQnRuLmNsYXNzTmFtZSA9ICdpbnNwLWNsb3NlJztcbiAgICBjbG9zZUJ0bi50ZXh0Q29udGVudCA9ICdcdTAwRDcnO1xuICAgIGNsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25DbG9zZUluc3BlY3RvcigpKTtcbiAgICBoZWFkLmFwcGVuZCh0aXRsZSwgY2xvc2VCdG4pO1xuXG4gICAgY29uc3Qgc3ViID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgc3ViLmNsYXNzTmFtZSA9ICdpbnNwLXN1Yic7XG4gICAgc3ViLnRleHRDb250ZW50ID0gYm9hdFxuICAgICAgPyBgJHtib2F0LmNhcHRhaW59IFx1MDBCNyBGaXNoaW5nIFRyYXdsZXJgXG4gICAgICA6IGAke2ZhYyEub3duZXJ9IFx1MDBCNyBBYmF0ZW1lbnQgQ29zdCAkJHtmYWMhLm1hcmdpbmFsQWJhdGVtZW50Q29zdH0vdWA7XG5cbiAgICB0aGlzLmVudGl0eUluc3BlY3Rvci5hcHBlbmQoaGVhZCwgc3ViKTtcblxuICAgIGNvbnN0IGFkZFJvdyA9IChrOiBzdHJpbmcsIHY6IHN0cmluZykgPT4ge1xuICAgICAgY29uc3QgciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgci5jbGFzc05hbWUgPSAnaW5zcC1yb3cnO1xuICAgICAgci5pbm5lckhUTUwgPSBgPHNwYW4+JHtrfTwvc3Bhbj48c3Ryb25nPiR7dn08L3N0cm9uZz5gO1xuICAgICAgdGhpcy5lbnRpdHlJbnNwZWN0b3IuYXBwZW5kQ2hpbGQocik7XG4gICAgfTtcblxuICAgIGlmIChib2F0KSB7XG4gICAgICBhZGRSb3coJ0NhdGNoIEltcGFjdCcsIGAke2JvYXQuYWN0dWFsQ2F0Y2gudG9GaXhlZCgxKX0gc3RvY2svdHVybmApO1xuICAgICAgYWRkUm93KCdUdXJuIFByb2ZpdCcsIGAkJHtib2F0LnByaXZhdGVQcm9maXR9YCk7XG4gICAgICBhZGRSb3coJ0Vjby1OZXRzJywgYm9hdC5oYXNFY29OZXRzID8gJ0luc3RhbGxlZCAoLTQ0JSBkZXBsZXRpb24pJyA6ICdTdGFuZGFyZCBOZXRzJyk7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnaW5zcC11cGdyYWRlLWJ0bic7XG4gICAgICBidG4uZGlzYWJsZWQgPSBib2F0Lmhhc0Vjb05ldHMgfHwgc3RhdGUudHJlYXN1cnkgPCBFQ09fTkVUX0NPU1Q7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBib2F0Lmhhc0Vjb05ldHNcbiAgICAgICAgPyAnXHUyNzEzIEVjby1OZXRzIEFjdGl2ZSdcbiAgICAgICAgOiBgU3Vic2lkaXplIEVjby1OZXRzICgkJHtFQ09fTkVUX0NPU1R9KWA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vbkJ1eUVjb05ldChib2F0LmlkKSk7XG4gICAgICB0aGlzLmVudGl0eUluc3BlY3Rvci5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0gZWxzZSBpZiAoZmFjKSB7XG4gICAgICBhZGRSb3coJ1Ntb2cgT3V0cHV0JywgYCR7ZmFjLmFjdHVhbEVtaXNzaW9uLnRvRml4ZWQoMSl9IHVuaXRzL3R1cm5gKTtcbiAgICAgIGFkZFJvdygnVHVybiBQcm9maXQnLCBgJCR7ZmFjLnByaXZhdGVQcm9maXR9YCk7XG4gICAgICBhZGRSb3coJ1NjcnViYmVycycsIGZhYy5oYXNTY3J1YmJlcnMgPyAnSW5zdGFsbGVkICgtNTUlIHNtb2cpJyA6ICdVbmZpbHRlcmVkIFN0YWNrcycpO1xuXG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2luc3AtdXBncmFkZS1idG4nO1xuICAgICAgYnRuLmRpc2FibGVkID0gZmFjLmhhc1NjcnViYmVycyB8fCBzdGF0ZS50cmVhc3VyeSA8IFNDUlVCQkVSX0NPU1Q7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBmYWMuaGFzU2NydWJiZXJzXG4gICAgICAgID8gJ1x1MjcxMyBDbGVhbiBTY3J1YmJlcnMgQWN0aXZlJ1xuICAgICAgICA6IGBTdWJzaWRpemUgU2NydWJiZXJzICgkJHtTQ1JVQkJFUl9DT1NUfSlgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25CdXlTY3J1YmJlcihmYWMuaWQpKTtcbiAgICAgIHRoaXMuZW50aXR5SW5zcGVjdG9yLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCYW5xdWV0TW9kYWwoc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHN0YXRlLmFjdGl2ZUJhbnF1ZXQ7XG4gICAgaWYgKCFiIHx8IHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmJhbnF1ZXRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmJhbnF1ZXRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJhbnF1ZXRFeWVicm93LnRleHRDb250ZW50ID0gYCR7Yi5zZWFzb24udG9VcHBlckNhc2UoKX0gSEFSVkVTVCBCQU5RVUVUIFx1MDBCNyBUVVJOICR7Yi50dXJufWA7XG4gICAgdGhpcy5iYW5xdWV0VGl0bGUudGV4dENvbnRlbnQgPSBiLnRpdGxlO1xuICAgIHRoaXMuYmFucXVldExlZnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItbmFtZVwiPiR7Yi5zcGVha2VyTGVmdC5uYW1lfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItcm9sZVwiPiR7Yi5zcGVha2VyTGVmdC5yb2xlfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItcXVvdGVcIj4ke2Iuc3BlYWtlckxlZnQucXVvdGV9PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmJhbnF1ZXRSaWdodC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3BlYWtlci1uYW1lXCI+JHtiLnNwZWFrZXJSaWdodC5uYW1lfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItcm9sZVwiPiR7Yi5zcGVha2VyUmlnaHQucm9sZX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzcGVha2VyLXF1b3RlXCI+JHtiLnNwZWFrZXJSaWdodC5xdW90ZX08L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuYmFucXVldFN1bW1hcnkudGV4dENvbnRlbnQgPSBiLnN1bW1hcnk7XG5cbiAgICB0aGlzLmJhbnF1ZXRDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuICAgIGIuY2hvaWNlcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2JhbnF1ZXQtY2hvaWNlLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hvaWNlLWxhYmVsXCI+JHtjLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImNob2ljZS1lZmZlY3RcIj4ke2MuZWZmZWN0VGV4dH08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uQmFucXVldENob2ljZShjLmlkKSk7XG4gICAgICB0aGlzLmJhbnF1ZXRDaG9pY2VzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdhbWVPdmVyTW9kYWwoc3RhdGU6IFNpbVN0YXRlLCBpc0dhbWVPdmVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCFpc0dhbWVPdmVyKSB7XG4gICAgICB0aGlzLmdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5nYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGdyYWRlSW5mbyA9IGdldFN0ZXdhcmRHcmFkZShzdGF0ZSk7XG5cbiAgICBpZiAoc3RhdGUub3V0Y29tZSA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB0aGlzLmdvRXllYnJvdy50ZXh0Q29udGVudCA9IGBTVEVXQVJEU0hJUCBHUkFERTogJHtncmFkZUluZm8uZ3JhZGV9IFx1MDBCNyAke2dyYWRlSW5mby5sYWJlbC50b1VwcGVyQ2FzZSgpfWA7XG4gICAgICB0aGlzLmdvVGl0bGUudGV4dENvbnRlbnQgPSAnQ29hc3RhbCBDb21tb25zIFN1c3RhaW5lZCEnO1xuICAgICAgdGhpcy5nb1N1YnRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1lvdSBndWlkZWQgdGhlIGJheSB0aHJvdWdoIGFsbCA0IHNlYXNvbnMsIGJhbGFuY2luZyBwcml2YXRlIGxpdmVsaWhvb2RzIHdpdGggdHJ1ZSBzb2NpYWwgY29zdC4nO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUub3V0Y29tZSA9PT0gJ2Zpc2hfY29sbGFwc2UnKSB7XG4gICAgICB0aGlzLmdvRXllYnJvdy50ZXh0Q29udGVudCA9IGBUUkFHRURZIE9GIFRIRSBDT01NT05TIFx1MDBCNyBUVVJOICR7c3RhdGUudHVybn1gO1xuICAgICAgdGhpcy5nb1RpdGxlLnRleHRDb250ZW50ID0gJ0Zpc2hlcnkgQ29sbGFwc2VkISc7XG4gICAgICB0aGlzLmdvU3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICAnVW5jaGVja2VkIG92ZXJmaXNoaW5nIGFuZCBzbW9nIHN0cmVzcyBkZXBsZXRlZCB0aGUgYmF5IGJlbG93IHJlY292ZXJ5LiBUcnkgY29tYmluaW5nIFBpZ291dmlhbiB0YXhlcywgQ2FwICYgVHJhZGUsIG9yIENvLW9wIFF1b3RhcyBlYXJseS4nO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUub3V0Y29tZSA9PT0gJ2Fpcl9jb2xsYXBzZScpIHtcbiAgICAgIHRoaXMuZ29FeWVicm93LnRleHRDb250ZW50ID0gYE5FR0FUSVZFIEVYVEVSTkFMSVRZIENSSVNJUyBcdTAwQjcgVFVSTiAke3N0YXRlLnR1cm59YDtcbiAgICAgIHRoaXMuZ29UaXRsZS50ZXh0Q29udGVudCA9ICdUb3hpYyBTbW9nIE92ZXJ3aGVsbWVkIHRoZSBCYXkhJztcbiAgICAgIHRoaXMuZ29TdWJ0aXRsZS50ZXh0Q29udGVudCA9XG4gICAgICAgICdVbnByaWNlZCBmYWN0b3J5IGVtaXNzaW9ucyBjaG9rZWQgdGhlIHRvd24gYW5kIHBvaXNvbmVkIHRoZSBjb3ZlLiBQcmljZSBlbWlzc2lvbnMgb3Igc3Vic2lkaXplIFNtb2tlc3RhY2sgU2NydWJiZXJzIHRvIHNoaWZ0IE1QQyB0byBNU0MuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nb0V5ZWJyb3cudGV4dENvbnRlbnQgPSBgRklTQ0FMIENSSVNJUyBcdTAwQjcgVFVSTiAke3N0YXRlLnR1cm59YDtcbiAgICAgIHRoaXMuZ29UaXRsZS50ZXh0Q29udGVudCA9ICdUb3duIFRyZWFzdXJ5IEluc29sdmVudCEnO1xuICAgICAgdGhpcy5nb1N1YnRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgICAgJ0hhcmJvciBmdW5kcyByYW4gZHJ5LiBVc2UgUGlnb3V2aWFuIHRheCByZXZlbnVlIGFuZCBwZXJtaXQgbWFya2V0IGdhaW5zIHRvIGZpbmFuY2UgY2xlYW4tdGVjaCB1cGdyYWRlcyBzdXN0YWluYWJseS4nO1xuICAgIH1cblxuICAgIHRoaXMuZ29TdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtbGFiZWxcIj5GaXNoIFN0b2NrPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtdmFsXCI+JHtNYXRoLnJvdW5kKHN0YXRlLmZpc2hTdG9jayl9JTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtbGFiZWxcIj5BaXIgUXVhbGl0eTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LXZhbFwiPiR7TWF0aC5yb3VuZChzdGF0ZS5haXJRdWFsaXR5KX0lPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC1sYWJlbFwiPlRvd24gUHJvZml0PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtdmFsXCI+JCR7c3RhdGUuY3VtdWxhdGl2ZVByb2ZpdH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LWxhYmVsXCI+UGVybWl0cyBUcmFkZWQ8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC12YWxcIj4ke3N0YXRlLnRyYWRlc0V4ZWN1dGVkfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuZ29Db3N0Qm94LmlubmVySFRNTCA9IGBcbiAgICAgIDxzdHJvbmc+UHJpdmF0ZSB2cy4gU29jaWFsIENvc3QgTGVkZ2VyOjwvc3Ryb25nPjxici8+XG4gICAgICBDdW11bGF0aXZlIFByaXZhdGUgUHJvZml0OiA8c3Ryb25nPiQke3N0YXRlLmN1bXVsYXRpdmVQcm9maXR9PC9zdHJvbmc+ICZuYnNwO3wmbmJzcDtcbiAgICAgIFBpZ291dmlhbiBUYXggUmFpc2VkOiA8c3Ryb25nPiQke3N0YXRlLmN1bXVsYXRpdmVUYXhSZXZlbnVlfTwvc3Ryb25nPjxici8+XG4gICAgICBVbnByaWNlZCBFeHRlcm5hbCBEYW1hZ2U6IDxzdHJvbmc+LSQke3N0YXRlLmN1bXVsYXRpdmVFeHRlcm5hbENvc3R9PC9zdHJvbmc+ICZuYnNwO3wmbmJzcDtcbiAgICAgIE5ldCBUcnVlIFNvY2lhbCBXZWxmYXJlOiA8c3Ryb25nPiQke3N0YXRlLmN1bXVsYXRpdmVTb2NpYWxXZWxmYXJlfTwvc3Ryb25nPlxuICAgIGA7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFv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LFlBQVksU0FBUztBQUFBLFFBQ3JCLFVBQVUsU0FBUztBQUFBLFFBQ25CLGtCQUFrQixTQUFTO0FBQUEsUUFDM0IsU0FBUyxTQUFTO0FBQUEsUUFDbEIsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixZQUFJLENBQUMsU0FBVTtBQUNmLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxFQUFFLENBQUM7QUFDakQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG1CQUFTLGVBQWUsRUFBRTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLFVBQVU7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGFBQUssTUFBTSxPQUFPLFVBQVU7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsV0FBVztBQUFBLE1BQ1gsU0FBUztBQUFBLE1BQ1QsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsY0FBYztBQUFBLE1BQ2QsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLElBQ2Y7QUFFQSxhQUFTLHNCQUE0QjtBQUNuQyx3QkFBa0IsUUFBUTtBQUMxQixhQUFPLE1BQU0sU0FBUyxTQUFTO0FBQy9CLGFBQU8sTUFBTSxRQUFRLFNBQVM7QUFDOUIsYUFBTyxNQUFNLFFBQVEsU0FBUyxZQUFZLFFBQVEsU0FBUyxZQUFZLFlBQVksSUFBSTtBQUN2RixhQUFPLE1BQU0sT0FBTyxTQUFTO0FBQzdCLGFBQU8sTUFBTSxZQUFZLFNBQVM7QUFDbEMsYUFBTyxNQUFNLGFBQWEsU0FBUztBQUNuQyxhQUFPLE1BQU0sV0FBVyxTQUFTO0FBQ2pDLGFBQU8sTUFBTSxtQkFBbUIsU0FBUztBQUN6QyxhQUFPLE1BQU0sVUFBVSxTQUFTO0FBQ2hDLGFBQU8sTUFBTSxXQUFXLFNBQVM7QUFDakMsYUFBTyxNQUFNLG9CQUFvQixTQUFTO0FBQzFDLGFBQU8sTUFBTSxnQkFBZ0IsU0FBUyxlQUFlLE1BQU07QUFDM0QsYUFBTyxNQUFNLGNBQWMsU0FBUyxhQUFhO0FBQUEsSUFDbkQ7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=

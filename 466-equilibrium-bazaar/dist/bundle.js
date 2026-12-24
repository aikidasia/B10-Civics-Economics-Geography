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

  // ../tmp/pf-build-phaser-shim-Hxdi9h/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Hxdi9h/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/market_bgm.mp3",
    bell: "assets/audio/sfx_bell.wav",
    crate: "assets/audio/sfx_crate.wav",
    queue: "assets/audio/sfx_queue.wav",
    click: "assets/audio/sfx_click.wav",
    shock: "assets/audio/sfx_shock.wav",
    correct: "assets/audio/sfx_correct.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    tool: "assets/audio/sfx_tool.wav"
  };
  var MarketAudio = class {
    mgr;
    ready = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        defaultSfxMinGapMs: 70,
        muteStorageKey: "eq_bazaar_muted"
      });
    }
    async initOnGesture() {
      try {
        await this.mgr.unlock();
        if (!this.ready) {
          await this.mgr.load(TRACKS);
          this.ready = true;
        }
        if (!this.bgmStarted && !this.mgr.isMuted()) {
          this.mgr.playBgm("bgm", { loop: true, fadeMs: 450 });
          this.bgmStarted = true;
        }
      } catch {
      }
    }
    play(key, opts) {
      if (!this.ready || this.mgr.isMuted()) return;
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.04,
        minGapMs: opts?.minGapMs ?? 70
      });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && this.ready && !this.bgmStarted) {
        this.mgr.playBgm("bgm", { loop: true, fadeMs: 300 });
        this.bgmStarted = true;
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/rounds.ts
  var MARKET_CONFIG = {
    coffee: {
      label: "Coffee Market",
      unit: "cups",
      minPrice: 1,
      maxPrice: 10,
      stepPrice: 0.25,
      basePrice: 5,
      slope: 10
      // Qd = 100 - 10P + dShift, Qs = 10P + sShift
    },
    bicycle: {
      label: "Bicycle Market",
      unit: "bikes",
      minPrice: 50,
      maxPrice: 500,
      stepPrice: 5,
      basePrice: 250,
      slope: 0.2
      // Qd = 100 - 0.2P + dShift, Qs = 0.2P + sShift
    }
  };
  var CAMPAIGN_ROUNDS = [
    {
      id: 1,
      market: "coffee",
      headline: "Sudden Frost Hits Highland Coffee Farms!",
      tag: "WEATHER SHOCK",
      curve: "supply",
      direction: "left",
      shiftAmount: -30,
      explanation: "Frost destroys coffee crops, so roasters can supply fewer cups at every price \u2014 Supply shifts Left."
    },
    {
      id: 2,
      market: "bicycle",
      headline: "Viral Bike-to-Work Craze Sweeps the City!",
      tag: "VIRAL TREND",
      curve: "demand",
      direction: "right",
      shiftAmount: 30,
      explanation: "More commuters want bicycles at every price \u2014 Demand shifts Right."
    },
    {
      id: 3,
      market: "bicycle",
      headline: "New Factory Robotics Slash Bike Assembly Costs!",
      tag: "TECH BOOST",
      curve: "supply",
      direction: "right",
      shiftAmount: 30,
      explanation: "Lower production costs let factories build more bikes at every price \u2014 Supply shifts Right."
    },
    {
      id: 4,
      market: "coffee",
      headline: "Health Study Praises Morning Espresso Focus!",
      tag: "CONSUMER BOOM",
      curve: "demand",
      direction: "right",
      shiftAmount: 20,
      explanation: "Positive health news boosts shopper appetite for coffee \u2014 Demand shifts Right."
    },
    {
      id: 5,
      market: "coffee",
      headline: "Trade Tariff Disrupts Imported Coffee Beans!",
      tag: "EXTREME SHOCK",
      curve: "supply",
      direction: "left",
      shiftAmount: -40,
      explanation: "Import tariffs raise bean costs sharply, reducing what stalls can supply \u2014 Supply shifts Left.",
      extreme: true
    },
    {
      id: 6,
      market: "bicycle",
      headline: "Regional Recession Cuts Household Spending!",
      tag: "EXTREME RECESSION",
      curve: "demand",
      direction: "left",
      shiftAmount: -40,
      explanation: "Lower incomes reduce how many bikes shoppers buy at every price \u2014 Demand shifts Left.",
      extreme: true
    },
    {
      id: 7,
      market: "coffee",
      headline: "Bumper Harvest Floods Regional Roasteries!",
      tag: "SUPPLY SURGE",
      curve: "supply",
      direction: "right",
      shiftAmount: 40,
      explanation: "Abundant raw beans make coffee cheaper and faster to roast \u2014 Supply shifts Right."
    },
    {
      id: 8,
      market: "bicycle",
      headline: "City Opens Free Express Subway Lines!",
      tag: "SUBSTITUTE SHIFT",
      curve: "demand",
      direction: "left",
      shiftAmount: -30,
      explanation: "Free subway rides act as a substitute for commuting by bike \u2014 Demand shifts Left."
    }
  ];
  var ENDLESS_POOL = [
    {
      market: "coffee",
      headline: "Artisan Oat-Milk Latte Goes Viral Downtown!",
      tag: "VIRAL TREND",
      curve: "demand",
      direction: "right",
      shiftAmount: 30,
      explanation: "Trendy drinks bring new coffee buyers into the bazaar \u2014 Demand shifts Right."
    },
    {
      market: "bicycle",
      headline: "Aluminum Shortage Raises Bike Frame Costs!",
      tag: "EXTREME SHOCK",
      curve: "supply",
      direction: "left",
      shiftAmount: -40,
      explanation: "Higher metal costs reduce how many bikes workshops can produce \u2014 Supply shifts Left.",
      extreme: true
    },
    {
      market: "coffee",
      headline: "Energy-Saving Roasters Cut Cafe Costs!",
      tag: "TECH BOOST",
      curve: "supply",
      direction: "right",
      shiftAmount: 30,
      explanation: "Cheaper roasting lets cafes supply more coffee at every price \u2014 Supply shifts Right."
    },
    {
      market: "bicycle",
      headline: "New Protected Bike Lanes Open Across Town!",
      tag: "CITY UPGRADE",
      curve: "demand",
      direction: "right",
      shiftAmount: 40,
      explanation: "Safer cycling infrastructure attracts more riders \u2014 Demand shifts Right."
    },
    {
      market: "coffee",
      headline: "Heatwave Sends Shoppers to Cold Smoothies!",
      tag: "SUBSTITUTE SHIFT",
      curve: "demand",
      direction: "left",
      shiftAmount: -30,
      explanation: "Shoppers switch from hot coffee to cold substitutes \u2014 Demand shifts Left."
    },
    {
      market: "bicycle",
      headline: "Automated Paint Line Speeds Up Bike Output!",
      tag: "SUPPLY SURGE",
      curve: "supply",
      direction: "right",
      shiftAmount: 40,
      explanation: "Faster assembly expands bicycle supply at every price \u2014 Supply shifts Right."
    }
  ];
  function getRoundByIndex(index) {
    if (index < CAMPAIGN_ROUNDS.length) {
      return CAMPAIGN_ROUNDS[index];
    }
    const poolIdx = (index - CAMPAIGN_ROUNDS.length) % ENDLESS_POOL.length;
    return {
      id: index + 1,
      ...ENDLESS_POOL[poolIdx]
    };
  }
  function formatPrice(market, price) {
    if (market === "coffee") {
      return `$${price.toFixed(2)}`;
    }
    return `$${Math.round(price)}`;
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function computeMarketMetrics(market, price, demandShift, supplyShift, reserveActive) {
    const cfg = MARKET_CONFIG[market];
    const p = clamp(price, cfg.minPrice, cfg.maxPrice);
    const qd = clamp(100 - cfg.slope * p + demandShift, 0, 100);
    const qs = clamp(cfg.slope * p + supplyShift, 0, 100);
    const rawEqPrice = (100 + demandShift - supplyShift) / (2 * cfg.slope);
    const eqPrice = clamp(
      Math.round(rawEqPrice / cfg.stepPrice) * cfg.stepPrice,
      cfg.minPrice,
      cfg.maxPrice
    );
    const eqQty = clamp(50 + (demandShift + supplyShift) / 2, 0, 100);
    const excess = qs - qd;
    const tolerance = reserveActive ? 15 : 5;
    let status = "equilibrium";
    if (excess > tolerance) status = "surplus";
    else if (excess < -tolerance) status = "shortage";
    return {
      price: p,
      minPrice: cfg.minPrice,
      maxPrice: cfg.maxPrice,
      stepPrice: cfg.stepPrice,
      basePrice: cfg.basePrice,
      qd: Math.round(qd),
      qs: Math.round(qs),
      eqPrice,
      eqQty: Math.round(eqQty),
      excess: Math.round(excess),
      tolerance,
      status,
      transactedQty: Math.round(Math.min(qd, qs))
    };
  }

  // src/graph.ts
  var SupplyDemandGraph = class {
    canvas;
    ctx;
    animDemandShift = 0;
    animSupplyShift = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for Supply & Demand graph");
      this.ctx = ctx;
    }
    resetAnimation() {
      this.animDemandShift = 0;
      this.animSupplyShift = 0;
    }
    stepAndDraw(state, dtSec) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      const goalD = state.phase === "diagnose" ? 0 : state.targetDemandShift;
      const goalS = state.phase === "diagnose" ? 0 : state.targetSupplyShift;
      const rate = Math.min(1, dtSec * 6.5);
      this.animDemandShift += (goalD - this.animDemandShift) * rate;
      this.animSupplyShift += (goalS - this.animSupplyShift) * rate;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const padL = 50;
      const padR = 18;
      const padT = 22;
      const padB = 30;
      const plotW = Math.max(40, w - padL - padR);
      const plotH = Math.max(40, h - padT - padB);
      const cfg = MARKET_CONFIG[state.market];
      const qToX = (q) => padL + q / 100 * plotW;
      const pToY = (p) => padT + plotH - (p - cfg.minPrice) / (cfg.maxPrice - cfg.minPrice) * plotH;
      ctx.fillStyle = "#17120e";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255, 247, 232, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gx = padL + plotW * i / 4;
        const gy = padT + plotH * i / 4;
        ctx.beginPath();
        ctx.moveTo(gx, padT);
        ctx.lineTo(gx, padT + plotH);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(padL + plotW, gy);
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, plotW, plotH);
      ctx.clip();
      const drawCurve = (isSupply, shift, color, dashed, glow) => {
        const pLow = cfg.minPrice;
        const pHigh = cfg.maxPrice;
        const qAtLow = isSupply ? cfg.slope * pLow + shift : 100 - cfg.slope * pLow + shift;
        const qAtHigh = isSupply ? cfg.slope * pHigh + shift : 100 - cfg.slope * pHigh + shift;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = dashed ? 1.8 : 3.2;
        if (dashed) ctx.setLineDash([5, 5]);
        if (glow) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.moveTo(qToX(qAtLow), pToY(pLow));
        ctx.lineTo(qToX(qAtHigh), pToY(pHigh));
        ctx.stroke();
        ctx.restore();
      };
      if (Math.abs(this.animSupplyShift) > 1) {
        drawCurve(true, 0, "rgba(78, 227, 215, 0.35)", true, false);
      }
      if (Math.abs(this.animDemandShift) > 1) {
        drawCurve(false, 0, "rgba(255, 134, 107, 0.35)", true, false);
      }
      if (state.phase !== "diagnose") {
        const { price, qd, qs, eqPrice, eqQty, status } = state.metrics;
        if (status !== "equilibrium") {
          const yP = pToY(price);
          const yEq = pToY(eqPrice);
          const xEq = qToX(eqQty);
          const xD = qToX(qd);
          const xS = qToX(qs);
          ctx.fillStyle = status === "surplus" ? "rgba(242, 169, 59, 0.28)" : "rgba(229, 91, 66, 0.28)";
          ctx.beginPath();
          ctx.moveTo(xEq, yEq);
          ctx.lineTo(xD, yP);
          ctx.lineTo(xS, yP);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = status === "surplus" ? "#ffd166" : "#ff7b63";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(xD, yP);
          ctx.lineTo(xS, yP);
          ctx.stroke();
          const midX = (xD + xS) * 0.5;
          ctx.font = "700 11px VarelaRound, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = status === "surplus" ? "#ffe08a" : "#ffb3a3";
          ctx.fillText(
            status === "surplus" ? "SURPLUS" : "SHORTAGE",
            Math.max(padL + 36, Math.min(padL + plotW - 36, midX)),
            status === "surplus" ? yP - 7 : yP + 15
          );
        }
      }
      drawCurve(true, this.animSupplyShift, "#34d1c6", false, true);
      drawCurve(false, this.animDemandShift, "#ff7357", false, true);
      const curY = pToY(state.metrics.price);
      ctx.save();
      ctx.strokeStyle = state.metrics.status === "equilibrium" && state.phase !== "diagnose" ? "#42e894" : "#ffd166";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, curY);
      ctx.lineTo(padL + plotW, curY);
      ctx.stroke();
      ctx.restore();
      const curEqPrice = (100 + this.animDemandShift - this.animSupplyShift) / (2 * cfg.slope);
      const curEqQty = 50 + (this.animDemandShift + this.animSupplyShift) / 2;
      const eqX = qToX(curEqQty);
      const eqY = pToY(curEqPrice);
      const pulse = 1 + 0.22 * Math.sin(state.timeSec * 5.2);
      ctx.save();
      ctx.fillStyle = state.metrics.status === "equilibrium" && state.phase !== "diagnose" ? "rgba(66, 232, 148, 0.35)" : "rgba(255, 209, 102, 0.25)";
      ctx.beginPath();
      ctx.arc(eqX, eqY, 9 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = state.metrics.status === "equilibrium" && state.phase !== "diagnose" ? "#42e894" : "#ffd166";
      ctx.beginPath();
      ctx.arc(eqX, eqY, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#17120e";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      ctx.font = "700 12px SpaceMono, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = "#4ee3d7";
      const sTopQ = Math.min(92, Math.max(8, cfg.slope * (cfg.maxPrice * 0.9) + this.animSupplyShift));
      ctx.fillText(Math.abs(this.animSupplyShift) > 2 ? "S\u2082" : "S", qToX(sTopQ) - 10, padT + 14);
      ctx.fillStyle = "#ff866b";
      const dBotQ = Math.min(92, Math.max(8, 100 - cfg.slope * (cfg.minPrice * 1.4) + this.animDemandShift));
      ctx.fillText(Math.abs(this.animDemandShift) > 2 ? "D\u2082" : "D", qToX(dBotQ) - 10, padT + plotH - 8);
      ctx.restore();
      ctx.strokeStyle = "rgba(255, 247, 232, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#d9c3a3";
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const pMid = (cfg.minPrice + cfg.maxPrice) / 2;
      ctx.fillText(formatPrice(state.market, cfg.maxPrice), padL - 6, padT + 4);
      ctx.fillText(formatPrice(state.market, pMid), padL - 6, padT + plotH / 2);
      ctx.fillText(formatPrice(state.market, cfg.minPrice), padL - 6, padT + plotH - 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("0", padL, padT + plotH + 6);
      ctx.fillText("50", padL + plotW / 2, padT + plotH + 6);
      ctx.fillText("100", padL + plotW - 4, padT + plotH + 6);
      ctx.fillStyle = "#ffd166";
      ctx.font = "700 10px VarelaRound, sans-serif";
      ctx.fillText(`Quantity (${cfg.unit})`, padL + plotW / 2, padT + plotH + 16);
      ctx.textAlign = "left";
      ctx.fillText("Price", 5, 4);
      ctx.restore();
    }
  };

  // src/scenes/MarketScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var SHORTAGE_QUIPS_COFFEE = ["Sold out!", "Need coffee!", "Long line!", "Out of beans?"];
  var SHORTAGE_QUIPS_BIKE = ["Sold out!", "Need a bike!", "Huge wait!", "No bikes left!"];
  var SURPLUS_QUIPS = ["Too pricey!", "Maybe later...", "Too high!"];
  var MarketScene = class extends import_phaser.default.Scene {
    bg;
    spotlight;
    coffeeStall;
    bikeStall;
    analyst;
    stallTagBg;
    stallTagText;
    crates = [];
    shoppers = [];
    confetti = [];
    popTexts = [];
    visualState = {
      screen: "title",
      market: "coffee",
      phase: "diagnose",
      status: "equilibrium",
      excess: 0
    };
    stageCenterX = 400;
    groundY = 500;
    stageScale = 1;
    elapsed = 0;
    lastCrateCount = 0;
    resizeHandler;
    onCrateThud;
    onQueueAlert;
    constructor() {
      super({ key: "MarketScene" });
    }
    setAudioCallbacks(onCrateThud, onQueueAlert) {
      this.onCrateThud = onCrateThud;
      this.onQueueAlert = onQueueAlert;
    }
    preload() {
      this.load.image("market_plaza", "assets/backgrounds/market_plaza.png");
      this.load.image("coffee_stall", "assets/sprites/coffee_stall.png");
      this.load.image("bike_stall", "assets/sprites/bike_stall.png");
      this.load.image("coffee_crate", "assets/sprites/coffee_crate.png");
      this.load.image("bike_crate", "assets/sprites/bike_crate.png");
      this.load.spritesheet("market_people", "assets/sprites/market_people_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.crates = [];
      this.shoppers = [];
      this.confetti = [];
      this.popTexts = [];
      this.lastCrateCount = 0;
      this.elapsed = 0;
      this.bg = this.add.image(0, 0, "market_plaza").setOrigin(0.5, 0.5).setDepth(0);
      this.spotlight = this.add.graphics().setDepth(2);
      this.coffeeStall = this.add.image(0, 0, "coffee_stall").setOrigin(0.5, 0.96).setDepth(4);
      this.bikeStall = this.add.image(0, 0, "bike_stall").setOrigin(0.5, 0.96).setDepth(4);
      this.stallTagBg = this.add.graphics().setDepth(12);
      this.stallTagText = this.add.text(0, 0, "ACTIVE: COFFEE", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "18px",
        color: "#fff7e8",
        stroke: "#2b1d14",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(13);
      this.analyst = this.add.sprite(0, 0, "market_people", 3).setOrigin(0.5, 0.96).setDepth(11);
      for (let i = 0; i < 10; i++) {
        const frameIndex = i % 3;
        const sprite = this.add.sprite(0, 0, "market_people", frameIndex).setOrigin(0.5, 0.96).setDepth(7 + i % 3);
        const bubbleBg = this.add.graphics().setDepth(15).setVisible(false);
        const bubbleText = this.add.text(0, 0, "", {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "12px",
          color: "#2b1d14",
          fontStyle: "bold"
        }).setOrigin(0.5).setDepth(16).setVisible(false);
        this.shoppers.push({
          sprite,
          bubbleBg,
          bubbleText,
          frameIndex,
          baseX: 0,
          baseY: 0,
          targetX: 0,
          targetY: 0,
          phaseOffset: i * 1.17,
          state: "stroll",
          bubbleTimer: 0,
          bubbleMsg: ""
        });
      }
      this.layoutMarket(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutMarket(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    setVisualState(next) {
      const marketChanged = next.market !== this.visualState.market;
      const screenChanged = next.screen !== this.visualState.screen;
      const prevStatus = this.visualState.status;
      this.visualState = { ...next };
      if (!this.scene.isActive()) return;
      if (screenChanged || marketChanged) {
        this.layoutMarket(this.scale.width, this.scale.height);
      }
      this.syncCrates();
      this.syncShopperTargets(prevStatus !== next.status && next.status === "shortage");
    }
    triggerEquilibriumCelebration() {
      if (!this.scene.isActive()) return;
      this.clearAllCrates();
      this.tweens.add({
        targets: this.analyst,
        y: this.analyst.y - 26 * this.stageScale,
        duration: 200,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeOut"
      });
      const colors = [16765286, 15903035, 3461574, 16741207, 4384916, 16775144];
      const originX = this.getActiveStall().x;
      const originY = this.getActiveStall().y - 120 * this.stageScale;
      for (let i = 0; i < 42; i++) {
        const angle = import_phaser.default.Math.FloatBetween(-Math.PI * 0.92, -Math.PI * 0.08);
        const speed = import_phaser.default.Math.FloatBetween(140, 390) * this.stageScale;
        const rect = this.add.rectangle(
          originX + import_phaser.default.Math.FloatBetween(-25, 25),
          originY,
          import_phaser.default.Math.Between(7, 12),
          import_phaser.default.Math.Between(5, 9),
          colors[i % colors.length]
        ).setDepth(25);
        this.confetti.push({
          rect,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          vr: import_phaser.default.Math.FloatBetween(-7, 7),
          life: import_phaser.default.Math.FloatBetween(1.1, 2)
        });
      }
      this.spawnFloatingText(originX, originY - 24 * this.stageScale, "EQUILIBRIUM CLEARED!", "#42e894");
    }
    triggerToolSparkle(label) {
      if (!this.scene.isActive()) return;
      this.spawnFloatingText(
        this.analyst.x,
        this.analyst.y - 115 * this.stageScale,
        label,
        "#4ee3d7"
      );
    }
    spawnFloatingText(x, y, text, color) {
      const obj = this.add.text(x, y, text, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: `${Math.round(22 * Math.max(0.75, this.stageScale))}px`,
        color,
        stroke: "#2b1d14",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(28);
      this.popTexts.push({ obj, vy: -58, life: 1.5 });
    }
    getActiveStall() {
      return this.visualState.market === "coffee" ? this.coffeeStall : this.bikeStall;
    }
    layoutMarket(w, h) {
      if (!this.bg) return;
      const bgScale = Math.max(w / this.bg.width, h / this.bg.height);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const isPortrait = h > w && w < 760;
      if (this.visualState.screen === "playing" && !isPortrait) {
        const panelEst = Math.min(470, Math.max(330, w * 0.41));
        const freeW = Math.max(260, w - panelEst - 20);
        this.stageCenterX = freeW * 0.5;
        this.groundY = h * 0.78;
        this.stageScale = Math.min(freeW / 660, h / 640);
      } else if (this.visualState.screen === "playing" && isPortrait) {
        this.stageCenterX = w * 0.5;
        this.groundY = h * 0.34;
        this.stageScale = Math.min(w / 520, h / 820);
      } else {
        this.stageCenterX = w * 0.5;
        this.groundY = h * 0.78;
        this.stageScale = Math.min(w / 1e3, h / 640);
      }
      this.stageScale = import_phaser.default.Math.Clamp(this.stageScale, 0.45, 1.15);
      const stallGap = 158 * this.stageScale;
      const stallY = this.groundY - 46 * this.stageScale;
      const baseStallScale = 0.56 * this.stageScale;
      const coffeeActive = this.visualState.market === "coffee";
      const isPlaying = this.visualState.screen === "playing";
      this.coffeeStall.setPosition(this.stageCenterX - stallGap, stallY).setScale(baseStallScale * (isPlaying ? coffeeActive ? 1.08 : 0.9 : 1)).setAlpha(isPlaying && !coffeeActive ? 0.65 : 1);
      this.bikeStall.setPosition(this.stageCenterX + stallGap, stallY).setScale(baseStallScale * (isPlaying ? !coffeeActive ? 1.08 : 0.9 : 1)).setAlpha(isPlaying && coffeeActive ? 0.65 : 1);
      const analystScale = 0.48 * this.stageScale;
      this.analyst.setPosition(this.stageCenterX, this.groundY + 72 * this.stageScale).setScale(analystScale);
      this.spotlight.clear();
      if (isPlaying) {
        const activeStall = this.getActiveStall();
        this.spotlight.fillStyle(16765286, 0.28);
        this.spotlight.fillEllipse(
          activeStall.x,
          activeStall.y - 10 * this.stageScale,
          240 * this.stageScale,
          62 * this.stageScale
        );
        this.spotlight.lineStyle(3, 16765286, 0.85);
        this.spotlight.strokeEllipse(
          activeStall.x,
          activeStall.y - 10 * this.stageScale,
          240 * this.stageScale,
          62 * this.stageScale
        );
        const tagY = activeStall.y - 215 * this.stageScale;
        const label = coffeeActive ? "COFFEE STALL" : "BICYCLE STALL";
        this.stallTagText.setText(label).setFontSize(`${Math.round(16 * Math.max(0.75, this.stageScale))}px`).setPosition(activeStall.x, tagY).setVisible(true);
        const tw = this.stallTagText.width + 20;
        const th = this.stallTagText.height + 10;
        this.stallTagBg.clear();
        this.stallTagBg.fillStyle(coffeeActive ? 1936004 : 15031106, 0.95);
        this.stallTagBg.fillRoundedRect(activeStall.x - tw / 2, tagY - th / 2, tw, th, 10);
        this.stallTagBg.lineStyle(2, 16765286, 1);
        this.stallTagBg.strokeRoundedRect(activeStall.x - tw / 2, tagY - th / 2, tw, th, 10);
        this.stallTagBg.setVisible(true);
      } else {
        this.stallTagBg.setVisible(false);
        this.stallTagText.setVisible(false);
      }
      this.syncCrates();
      this.syncShopperTargets(false);
    }
    clearAllCrates() {
      for (const c of this.crates) {
        c.destroy();
      }
      this.crates = [];
      this.lastCrateCount = 0;
    }
    syncCrates() {
      const showCrates = this.visualState.screen === "playing" && this.visualState.phase !== "diagnose" && this.visualState.status === "surplus";
      const targetCount = showCrates ? import_phaser.default.Math.Clamp(Math.ceil(this.visualState.excess / 4.5), 1, 15) : 0;
      const crateKey = this.visualState.market === "coffee" ? "coffee_crate" : "bike_crate";
      const activeStall = this.getActiveStall();
      const sideDir = this.visualState.market === "coffee" ? -1 : 1;
      const crateScale = 0.23 * this.stageScale;
      const colSpacing = 42 * this.stageScale;
      const rowSpacing = 33 * this.stageScale;
      const rawBaseX = activeStall.x + sideDir * 98 * this.stageScale;
      const baseCrateX = sideDir < 0 ? Math.max(colSpacing * 2.2 + 24, rawBaseX) : rawBaseX;
      const baseCrateY = activeStall.y + 8 * this.stageScale;
      if (this.crates.length > 0 && this.crates[0].texture.key !== crateKey) {
        this.clearAllCrates();
      }
      while (this.crates.length < targetCount) {
        const idx = this.crates.length;
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = baseCrateX + sideDir * (col * colSpacing - colSpacing * 0.4);
        const cy = baseCrateY - row * rowSpacing;
        const crate = this.add.image(cx, cy - 45 * this.stageScale, crateKey).setOrigin(0.5, 0.92).setScale(crateScale).setDepth(6 + row);
        this.tweens.add({
          targets: crate,
          y: cy,
          duration: 210,
          ease: "Bounce.easeOut"
        });
        this.crates.push(crate);
      }
      while (this.crates.length > targetCount) {
        const popped = this.crates.pop();
        popped?.destroy();
      }
      for (let i = 0; i < this.crates.length; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = baseCrateX + sideDir * (col * colSpacing - colSpacing * 0.4);
        const cy = baseCrateY - row * rowSpacing;
        this.crates[i].setPosition(cx, cy).setScale(crateScale).setDepth(6 + row);
      }
      if (targetCount > this.lastCrateCount && this.onCrateThud) {
        this.onCrateThud();
      }
      this.lastCrateCount = targetCount;
    }
    syncShopperTargets(enteredShortage) {
      const activeStall = this.getActiveStall();
      const isPlaying = this.visualState.screen === "playing";
      const isShortage = isPlaying && this.visualState.phase !== "diagnose" && this.visualState.status === "shortage";
      const isSurplus = isPlaying && this.visualState.phase !== "diagnose" && this.visualState.status === "surplus";
      const queueCount = isShortage ? import_phaser.default.Math.Clamp(Math.ceil(Math.abs(this.visualState.excess) / 5.5) + 2, 3, 9) : 0;
      if (enteredShortage && this.onQueueAlert) {
        this.onQueueAlert();
      }
      const shopperScale = 0.44 * this.stageScale;
      const quips = this.visualState.market === "coffee" ? SHORTAGE_QUIPS_COFFEE : SHORTAGE_QUIPS_BIKE;
      this.shoppers.forEach((actor, idx) => {
        actor.sprite.setScale(shopperScale);
        if (isShortage && idx < queueCount) {
          actor.state = "queue";
          const row = Math.floor(idx / 5);
          const pos = idx % 5;
          const dir = this.visualState.market === "coffee" ? 1 : -1;
          actor.targetX = activeStall.x + dir * (pos * 44 - 60) * this.stageScale;
          actor.targetY = activeStall.y + (55 + row * 38) * this.stageScale;
          if (idx < 3) {
            actor.bubbleMsg = quips[idx % quips.length];
            actor.bubbleTimer = 3.5;
          } else {
            actor.bubbleTimer = 0;
          }
        } else if (isSurplus && idx < 3) {
          actor.state = "leave";
          actor.targetX = this.stageCenterX + (idx - 1) * 140 * this.stageScale;
          actor.targetY = this.groundY + 62 * this.stageScale;
          if (idx === 0) {
            actor.bubbleMsg = SURPLUS_QUIPS[Math.floor(this.elapsed) % SURPLUS_QUIPS.length];
            actor.bubbleTimer = 2.8;
          } else {
            actor.bubbleTimer = 0;
          }
        } else {
          actor.state = "stroll";
          const spread = 240 * this.stageScale;
          actor.baseX = this.stageCenterX + import_phaser.default.Math.FloatBetween(-spread, spread);
          actor.baseY = this.groundY + import_phaser.default.Math.FloatBetween(12, 74) * this.stageScale;
          actor.targetX = actor.baseX;
          actor.targetY = actor.baseY;
          actor.bubbleTimer = 0;
        }
        if (actor.sprite.x === 0 && actor.sprite.y === 0) {
          actor.sprite.setPosition(actor.targetX, actor.targetY);
        }
      });
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      if (this.analyst) {
        const baseScale = 0.48 * this.stageScale;
        this.analyst.setScale(baseScale, baseScale * (1 + 0.015 * Math.sin(this.elapsed * 3.2)));
      }
      const isShortage = this.visualState.screen === "playing" && this.visualState.phase !== "diagnose" && this.visualState.status === "shortage";
      for (let i = 0; i < this.shoppers.length; i++) {
        const a = this.shoppers[i];
        if (a.state === "stroll") {
          const patrolX = this.stageCenterX + Math.sin(this.elapsed * 0.48 + a.phaseOffset) * 210 * this.stageScale;
          const patrolY = this.groundY + (22 + i * 19 % 52) * this.stageScale;
          a.targetX = patrolX;
          a.targetY = patrolY;
        }
        const dx = a.targetX - a.sprite.x;
        const dy = a.targetY - a.sprite.y;
        const moveSpeed = a.state === "queue" ? 5.2 : 2.6;
        a.sprite.x += dx * Math.min(1, dt * moveSpeed);
        a.sprite.y += dy * Math.min(1, dt * moveSpeed);
        if (Math.abs(dx) > 4) {
          a.sprite.setFlipX(dx < 0);
        }
        const bobAmp = a.state === "queue" && isShortage ? 7.5 : 3.2;
        const bobFreq = a.state === "queue" && isShortage ? 9.5 : 5.2;
        const bob = Math.abs(Math.sin(this.elapsed * bobFreq + a.phaseOffset)) * bobAmp * this.stageScale;
        a.sprite.setOrigin(0.5, 0.96 + bob / 480);
        if (a.bubbleTimer > 0 && a.bubbleMsg) {
          a.bubbleTimer = Math.max(0, a.bubbleTimer - dt);
          const bx = a.sprite.x;
          const by = a.sprite.y - 118 * this.stageScale;
          a.bubbleText.setText(a.bubbleMsg).setPosition(bx, by).setVisible(true);
          const bw = a.bubbleText.width + 14;
          const bh = a.bubbleText.height + 8;
          a.bubbleBg.clear();
          a.bubbleBg.fillStyle(16775144, 0.96);
          a.bubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
          a.bubbleBg.lineStyle(2, isShortage ? 15031106 : 15903035, 1);
          a.bubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
          a.bubbleBg.setVisible(true);
        } else {
          a.bubbleBg.setVisible(false);
          a.bubbleText.setVisible(false);
        }
      }
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.life -= dt;
        c.vy += 420 * dt;
        c.rect.x += c.vx * dt;
        c.rect.y += c.vy * dt;
        c.rect.rotation += c.vr * dt;
        c.rect.setAlpha(import_phaser.default.Math.Clamp(c.life, 0, 1));
        if (c.life <= 0) {
          c.rect.destroy();
          this.confetti.splice(i, 1);
        }
      }
      for (let i = this.popTexts.length - 1; i >= 0; i--) {
        const p = this.popTexts[i];
        p.life -= dt;
        p.obj.y += p.vy * dt;
        p.obj.setAlpha(import_phaser.default.Math.Clamp(p.life * 1.2, 0, 1));
        if (p.life <= 0) {
          p.obj.destroy();
          this.popTexts.splice(i, 1);
        }
      }
    }
  };

  // src/ui.ts
  var MarketUI = class {
    constructor(handlers) {
      this.handlers = handlers;
      this.bindEvents();
    }
    handlers;
    topHud = document.getElementById("top-hud");
    playLayout = document.getElementById("play-layout");
    titleOverlay = document.getElementById("title-overlay");
    helpOverlay = document.getElementById("help-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    hudRound = document.getElementById("hud-round");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudStabilityBar = document.getElementById("hud-stability-bar");
    hudStabilityVal = document.getElementById("hud-stability-val");
    btnMute = document.getElementById("btn-mute");
    statusDot = document.getElementById("status-dot");
    statusText = document.getElementById("status-text");
    feedbackToast = document.getElementById("feedback-toast");
    toastTitle = document.getElementById("toast-title");
    toastBody = document.getElementById("toast-body");
    marketBadge = document.getElementById("market-badge");
    shockTag = document.getElementById("shock-tag");
    headlineText = document.getElementById("headline-text");
    stepDiagnose = document.getElementById("step-diagnose");
    stepPrice = document.getElementById("step-price");
    priceHint = document.getElementById("price-hint");
    priceDisplay = document.getElementById("price-display");
    qtyDisplay = document.getElementById("qty-display");
    priceSlider = document.getElementById("price-slider");
    btnRingBell = document.getElementById("btn-ring-bell");
    toolSubsidy = document.getElementById("tool-subsidy");
    toolFreeze = document.getElementById("tool-freeze");
    toolReserve = document.getElementById("tool-reserve");
    countSubsidy = document.getElementById("count-subsidy");
    countFreeze = document.getElementById("count-freeze");
    countReserve = document.getElementById("count-reserve");
    summaryTitle = document.getElementById("summary-title");
    summarySubtitle = document.getElementById("summary-subtitle");
    sumScore = document.getElementById("sum-score");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumStreak = document.getElementById("sum-streak");
    sumRounds = document.getElementById("sum-rounds");
    toastTimer = null;
    bindEvents() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.handlers.onStart();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.handlers.onPlayAgain();
      });
      document.getElementById("btn-endless")?.addEventListener("click", () => {
        this.handlers.onStartEndless();
      });
      const openHelp = () => this.helpOverlay.classList.remove("hidden");
      const closeHelp = () => this.helpOverlay.classList.add("hidden");
      document.getElementById("btn-title-help")?.addEventListener("click", openHelp);
      document.getElementById("btn-help")?.addEventListener("click", openHelp);
      document.getElementById("btn-close-help")?.addEventListener("click", closeHelp);
      this.btnMute.addEventListener("click", () => this.handlers.onToggleMute());
      document.querySelectorAll(".diag-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const curve = btn.dataset.curve;
          const dir = btn.dataset.dir;
          this.handlers.onDiagnose(curve, dir);
        });
      });
      this.priceSlider.addEventListener("input", () => {
        this.handlers.onPriceChange(parseFloat(this.priceSlider.value));
      });
      document.getElementById("btn-price-down")?.addEventListener("click", () => {
        const step = parseFloat(this.priceSlider.step) || 0.25;
        const min = parseFloat(this.priceSlider.min);
        const next = Math.max(min, parseFloat(this.priceSlider.value) - step);
        this.priceSlider.value = String(next);
        this.handlers.onPriceChange(next);
      });
      document.getElementById("btn-price-up")?.addEventListener("click", () => {
        const step = parseFloat(this.priceSlider.step) || 0.25;
        const max = parseFloat(this.priceSlider.max);
        const next = Math.min(max, parseFloat(this.priceSlider.value) + step);
        this.priceSlider.value = String(next);
        this.handlers.onPriceChange(next);
      });
      this.btnRingBell.addEventListener("click", () => this.handlers.onRingBell());
      this.toolSubsidy.addEventListener("click", () => this.handlers.onUseTool("subsidy"));
      this.toolFreeze.addEventListener("click", () => this.handlers.onUseTool("freeze"));
      this.toolReserve.addEventListener("click", () => this.handlers.onUseTool("reserve"));
      window.addEventListener("keydown", (e) => {
        if (!this.helpOverlay.classList.contains("hidden")) {
          if (e.key === "Escape" || e.key === "Enter") closeHelp();
          return;
        }
        if (!this.titleOverlay.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.handlers.onStart();
          }
          return;
        }
        if (this.playLayout.classList.contains("hidden")) return;
        if (e.key === "m" || e.key === "M") {
          this.handlers.onToggleMute();
          return;
        }
        if (!this.stepDiagnose.classList.contains("hidden")) {
          if (e.key === "1") this.handlers.onDiagnose("supply", "left");
          if (e.key === "2") this.handlers.onDiagnose("supply", "right");
          if (e.key === "3") this.handlers.onDiagnose("demand", "left");
          if (e.key === "4") this.handlers.onDiagnose("demand", "right");
        } else if (!this.stepPrice.classList.contains("hidden")) {
          const step = parseFloat(this.priceSlider.step) || 0.25;
          const cur = parseFloat(this.priceSlider.value);
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = Math.max(parseFloat(this.priceSlider.min), cur - step);
            this.priceSlider.value = String(next);
            this.handlers.onPriceChange(next);
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            const next = Math.min(parseFloat(this.priceSlider.max), cur + step);
            this.priceSlider.value = String(next);
            this.handlers.onPriceChange(next);
          } else if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            this.handlers.onRingBell();
          }
        }
      });
    }
    setScreen(screen) {
      this.titleOverlay.classList.toggle("hidden", screen !== "title");
      this.summaryOverlay.classList.toggle("hidden", screen !== "gameover");
      this.topHud.classList.toggle("hidden", screen !== "playing");
      this.playLayout.classList.toggle("hidden", screen !== "playing");
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    showToast(title, body, kind, ms = 4200) {
      this.toastTitle.textContent = title;
      this.toastBody.textContent = body;
      this.feedbackToast.className = kind;
      this.feedbackToast.classList.remove("hidden");
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
        this.toastTimer = null;
      }, ms);
    }
    hideToast() {
      this.feedbackToast.classList.add("hidden");
    }
    updateRound(round, roundIndex, totalRounds, endless, phase, metrics) {
      this.hudRound.textContent = endless ? `R${roundIndex + 1}` : `${roundIndex + 1}/${totalRounds}`;
      const cfg = MARKET_CONFIG[round.market];
      this.marketBadge.textContent = cfg.label;
      this.marketBadge.className = `market-badge ${round.market}`;
      this.shockTag.textContent = round.tag;
      this.headlineText.textContent = round.headline;
      this.stepDiagnose.classList.toggle("hidden", phase !== "diagnose");
      this.stepPrice.classList.toggle("hidden", phase === "diagnose");
      this.priceSlider.min = String(cfg.minPrice);
      this.priceSlider.max = String(cfg.maxPrice);
      this.priceSlider.step = String(cfg.stepPrice);
      this.priceSlider.value = String(metrics.price);
      this.updateMetrics(round, phase, metrics);
    }
    updateMetrics(round, phase, metrics) {
      const cfg = MARKET_CONFIG[round.market];
      this.priceDisplay.textContent = formatPrice(round.market, metrics.price);
      if (phase === "diagnose") {
        this.statusDot.className = "status-dot equilibrium";
        this.statusText.textContent = "Step 1: Diagnose which curve shifts!";
        return;
      }
      if (metrics.status === "surplus") {
        this.statusDot.className = "status-dot surplus";
        this.statusText.textContent = `SURPLUS (+${metrics.excess} unsold ${cfg.unit}) \u2014 Lower Price!`;
        this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#ffd166">Surplus +${metrics.excess}</span>`;
        this.priceHint.textContent = "Crates piling up! Lower P";
        this.btnRingBell.classList.remove("ready");
        this.btnRingBell.textContent = "Ring Bell \u2014 Lock Equilibrium";
      } else if (metrics.status === "shortage") {
        const gap = Math.abs(metrics.excess);
        this.statusDot.className = "status-dot shortage";
        this.statusText.textContent = `SHORTAGE (\u2212${gap} waiting buyers) \u2014 Raise Price!`;
        this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#ff866b">Shortage \u2212${gap}</span>`;
        this.priceHint.textContent = "Queue growing! Raise P";
        this.btnRingBell.classList.remove("ready");
        this.btnRingBell.textContent = "Ring Bell \u2014 Lock Equilibrium";
      } else {
        this.statusDot.className = "status-dot equilibrium";
        this.statusText.textContent = `EQUILIBRIUM! P* = ${formatPrice(round.market, metrics.eqPrice)} | Q* = ${metrics.eqQty} ${cfg.unit}`;
        this.qtyDisplay.innerHTML = `Qs: ${metrics.qs} | Qd: ${metrics.qd}<br /><span style="color:#42e894">Market Cleared!</span>`;
        this.priceHint.textContent = "Balanced! Ring the bell!";
        this.btnRingBell.classList.add("ready");
        this.btnRingBell.textContent = "RING BELL \u2014 CLEAR MARKET!";
      }
    }
    updateHud(score, streak, stability) {
      this.hudScore.textContent = String(Math.round(score));
      this.hudStreak.textContent = `${streak}`;
      const stab = Math.max(0, Math.min(100, Math.round(stability)));
      this.hudStabilityVal.textContent = `${stab}%`;
      this.hudStabilityBar.style.width = `${stab}%`;
    }
    updateTools(tools, phase) {
      const canUse = phase === "price";
      this.countSubsidy.textContent = tools.subsidyActive ? "ACTIVE" : `\xD7${tools.subsidyCharges}`;
      this.countFreeze.textContent = tools.freezeTimer > 0 ? `${Math.ceil(tools.freezeTimer)}s` : `\xD7${tools.freezeCharges}`;
      this.countReserve.textContent = tools.reserveActive ? "ACTIVE" : `\xD7${tools.reserveCharges}`;
      this.toolSubsidy.disabled = !canUse || tools.subsidyActive || tools.subsidyCharges <= 0;
      this.toolFreeze.disabled = !canUse || tools.freezeTimer > 0 || tools.freezeCharges <= 0;
      this.toolReserve.disabled = !canUse || tools.reserveActive || tools.reserveCharges <= 0;
      this.toolSubsidy.classList.toggle("active", tools.subsidyActive);
      this.toolFreeze.classList.toggle("active", tools.freezeTimer > 0);
      this.toolReserve.classList.toggle("active", tools.reserveActive);
    }
    showSummary(victory, score, correctDiagnoses, totalDiagnoses, bestStreak, roundsCleared) {
      this.summaryTitle.textContent = victory ? "Bazaar Mastered!" : "Market Instability!";
      this.summarySubtitle.textContent = victory ? "Superb work, Analyst! You cleared every regional shock and kept Coffee & Bicycles in equilibrium." : "Extreme shortages and surpluses overwhelmed the bazaar. Reset the stalls and try again!";
      this.sumScore.textContent = String(Math.round(score));
      const acc = totalDiagnoses > 0 ? Math.round(correctDiagnoses / totalDiagnoses * 100) : 100;
      this.sumAccuracy.textContent = `${acc}%`;
      this.sumStreak.textContent = String(bestStreak);
      this.sumRounds.textContent = String(roundsCleared);
    }
  };

  // src/main.ts
  var EquilibriumBazaarGame = class {
    audio = new MarketAudio();
    scene;
    phaserGame;
    graph;
    ui;
    screen = "title";
    phase = "diagnose";
    endless = false;
    roundIndex = 0;
    currentRound = CAMPAIGN_ROUNDS[0];
    score = 0;
    stability = 100;
    streak = 0;
    bestStreak = 0;
    correctDiagnoses = 0;
    totalDiagnoses = 0;
    roundsCleared = 0;
    price = MARKET_CONFIG.coffee.basePrice;
    tools = {
      subsidyCharges: 2,
      freezeCharges: 2,
      reserveCharges: 2,
      subsidyActive: false,
      freezeTimer: 0,
      reserveActive: false
    };
    paused = false;
    timeSec = 0;
    lastRafMs = 0;
    roundTransitionTimer = 0;
    constructor() {
      this.scene = new MarketScene();
      this.scene.setAudioCallbacks(
        () => this.audio.play("crate", { volume: 0.65, minGapMs: 140 }),
        () => this.audio.play("queue", { volume: 0.6, minGapMs: 320 })
      );
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#2b1d14",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      const graphCanvas = document.getElementById("sd-graph");
      this.graph = new SupplyDemandGraph(graphCanvas);
      this.ui = new MarketUI({
        onStart: () => this.startGame(false),
        onPlayAgain: () => this.startGame(false),
        onStartEndless: () => this.startGame(true),
        onDiagnose: (curve, dir) => this.diagnose(curve, dir),
        onPriceChange: (p) => this.setPrice(p),
        onRingBell: () => this.ringBell(),
        onUseTool: (tool) => this.useTool(tool),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMuted(muted);
        }
      });
      this.ui.setMuted(this.audio.isMuted());
      this.ui.setScreen("title");
      window.addEventListener("webglcontextlost", (e) => e.preventDefault());
      this.exposeWindowHandle();
      this.lastRafMs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastRafMs) / 1e3));
        this.lastRafMs = now;
        if (!this.paused) {
          this.step(dt);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    getEffectiveShifts() {
      let demandShift = this.currentRound.curve === "demand" ? this.currentRound.shiftAmount : 0;
      let supplyShift = this.currentRound.curve === "supply" ? this.currentRound.shiftAmount : 0;
      if (this.tools.subsidyActive) {
        supplyShift += 15;
      }
      return { demandShift, supplyShift };
    }
    getCurrentMetrics() {
      const { demandShift, supplyShift } = this.getEffectiveShifts();
      return computeMarketMetrics(
        this.currentRound.market,
        this.price,
        this.phase === "diagnose" ? 0 : demandShift,
        this.phase === "diagnose" ? 0 : supplyShift,
        this.tools.reserveActive
      );
    }
    startGame(endless) {
      void this.audio.initOnGesture();
      this.endless = endless;
      this.screen = "playing";
      this.roundIndex = 0;
      this.score = 0;
      this.stability = 100;
      this.streak = 0;
      this.bestStreak = 0;
      this.correctDiagnoses = 0;
      this.totalDiagnoses = 0;
      this.roundsCleared = 0;
      this.roundTransitionTimer = 0;
      this.tools = {
        subsidyCharges: 2,
        freezeCharges: 2,
        reserveCharges: 2,
        subsidyActive: false,
        freezeTimer: 0,
        reserveActive: false
      };
      this.ui.setScreen("playing");
      this.ui.hideToast();
      this.loadRound(0);
    }
    loadRound(index) {
      this.roundIndex = index;
      this.currentRound = getRoundByIndex(index);
      this.phase = "diagnose";
      this.tools.subsidyActive = false;
      this.tools.reserveActive = false;
      this.price = MARKET_CONFIG[this.currentRound.market].basePrice;
      this.graph.resetAnimation();
      const metrics = this.getCurrentMetrics();
      this.ui.updateRound(
        this.currentRound,
        this.roundIndex,
        CAMPAIGN_ROUNDS.length,
        this.endless,
        this.phase,
        metrics
      );
      this.ui.updateHud(this.score, this.streak, this.stability);
      this.ui.updateTools(this.tools, this.phase);
      this.syncSceneVisuals(metrics);
      this.audio.play("shock", { volume: 0.72 });
    }
    diagnose(curve, dir) {
      if (this.screen !== "playing" || this.phase !== "diagnose") return;
      void this.audio.initOnGesture();
      this.totalDiagnoses++;
      const isCorrect = curve === this.currentRound.curve && dir === this.currentRound.direction;
      if (isCorrect) {
        this.correctDiagnoses++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const bonus = 150 + Math.min(this.streak, 5) * 25;
        this.score += bonus;
        this.audio.play("correct", { volume: 0.85 });
        this.ui.showToast(
          `Spot On! +${bonus} pts`,
          this.currentRound.explanation,
          "correct",
          4600
        );
      } else {
        this.streak = 0;
        this.stability = Math.max(10, this.stability - 8);
        this.audio.play("wrong", { volume: 0.8 });
        const curveLabel = this.currentRound.curve === "supply" ? "Supply" : "Demand";
        const dirLabel = this.currentRound.direction === "left" ? "Left (Decrease)" : "Right (Increase)";
        this.ui.showToast(
          `Actually: ${curveLabel} shifts ${dirLabel}`,
          this.currentRound.explanation,
          "coach",
          5400
        );
      }
      this.phase = "price";
      const metrics = this.getCurrentMetrics();
      this.ui.updateRound(
        this.currentRound,
        this.roundIndex,
        CAMPAIGN_ROUNDS.length,
        this.endless,
        this.phase,
        metrics
      );
      this.ui.updateHud(this.score, this.streak, this.stability);
      this.ui.updateTools(this.tools, this.phase);
      this.syncSceneVisuals(metrics);
    }
    setPrice(nextPrice) {
      if (this.screen !== "playing" || this.phase !== "price") return;
      void this.audio.initOnGesture();
      const cfg = MARKET_CONFIG[this.currentRound.market];
      const snapped = Math.round(Math.max(cfg.minPrice, Math.min(cfg.maxPrice, nextPrice)) / cfg.stepPrice) * cfg.stepPrice;
      if (Math.abs(snapped - this.price) < 1e-4) return;
      this.price = snapped;
      this.audio.play("click", { volume: 0.45, minGapMs: 45 });
      const metrics = this.getCurrentMetrics();
      this.ui.updateMetrics(this.currentRound, this.phase, metrics);
      this.syncSceneVisuals(metrics);
    }
    ringBell() {
      if (this.screen !== "playing" || this.phase !== "price") return false;
      void this.audio.initOnGesture();
      const metrics = this.getCurrentMetrics();
      const cfg = MARKET_CONFIG[this.currentRound.market];
      if (metrics.status === "equilibrium") {
        this.phase = "cleared";
        this.roundsCleared++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const exactBonus = Math.abs(metrics.price - metrics.eqPrice) < cfg.stepPrice * 0.5 ? 100 : 0;
        const roundPts = 250 + exactBonus + Math.min(this.streak, 6) * 30;
        this.score += roundPts;
        this.stability = Math.min(100, this.stability + 12);
        this.audio.play("bell", { volume: 0.95 });
        this.scene.triggerEquilibriumCelebration();
        this.ui.updateHud(this.score, this.streak, this.stability);
        this.ui.updateTools(this.tools, this.phase);
        this.ui.showToast(
          `Equilibrium Cleared! +${roundPts} pts`,
          `New P* = ${formatPrice(this.currentRound.market, metrics.eqPrice)}, Q* = ${metrics.eqQty} ${cfg.unit}.`,
          "correct",
          2600
        );
        this.roundTransitionTimer = 1.65;
        return true;
      }
      this.audio.play("wrong", { volume: 0.72 });
      this.stability = Math.max(0, this.stability - 7);
      this.ui.updateHud(this.score, this.streak, this.stability);
      if (metrics.status === "surplus") {
        this.ui.showToast(
          `Surplus of ${metrics.excess} ${cfg.unit}!`,
          "Unsold crates are piling up! Slide the Price Lever DOWN to attract buyers.",
          "alert",
          3400
        );
      } else {
        this.ui.showToast(
          `Shortage of ${Math.abs(metrics.excess)} ${cfg.unit}!`,
          "Queues are overflowing! Slide the Price Lever UP to balance supply and demand.",
          "alert",
          3400
        );
      }
      if (this.stability <= 0) {
        this.finishRun(false);
      }
      return false;
    }
    useTool(tool) {
      if (this.screen !== "playing" || this.phase !== "price") return;
      void this.audio.initOnGesture();
      if (tool === "subsidy" && this.tools.subsidyCharges > 0 && !this.tools.subsidyActive) {
        this.tools.subsidyCharges--;
        this.tools.subsidyActive = true;
        this.audio.play("tool");
        this.scene.triggerToolSparkle("SUBSIDY ACTIVE!");
        this.ui.showToast(
          "Emergency Subsidy Deployed!",
          "Supply shifts Right (+15) for this round, easing costs and prices.",
          "correct",
          3400
        );
      } else if (tool === "freeze" && this.tools.freezeCharges > 0 && this.tools.freezeTimer <= 0) {
        this.tools.freezeCharges--;
        this.tools.freezeTimer = 10;
        this.audio.play("tool");
        this.scene.triggerToolSparkle("PRICE FREEZE!");
        this.ui.showToast(
          "Temporary Price Freeze!",
          "Market panic halted \u2014 Stability drain frozen for 10 seconds.",
          "correct",
          3400
        );
      } else if (tool === "reserve" && this.tools.reserveCharges > 0 && !this.tools.reserveActive) {
        this.tools.reserveCharges--;
        this.tools.reserveActive = true;
        this.audio.play("tool");
        this.scene.triggerToolSparkle("BUFFER STOCK!");
        this.ui.showToast(
          "Market Buffer Reserve!",
          "Buffer stock absorbs excess shortages/surpluses, widening the equilibrium zone.",
          "correct",
          3400
        );
      } else {
        return;
      }
      const metrics = this.getCurrentMetrics();
      this.ui.updateMetrics(this.currentRound, this.phase, metrics);
      this.ui.updateTools(this.tools, this.phase);
      this.syncSceneVisuals(metrics);
    }
    finishRun(victory) {
      this.screen = "gameover";
      this.ui.setScreen("gameover");
      this.ui.showSummary(
        victory,
        this.score,
        this.correctDiagnoses,
        this.totalDiagnoses,
        this.bestStreak,
        this.roundsCleared
      );
      this.syncSceneVisuals(this.getCurrentMetrics());
    }
    syncSceneVisuals(metrics) {
      this.scene.setVisualState({
        screen: this.screen,
        market: this.currentRound.market,
        phase: this.phase,
        status: metrics.status,
        excess: metrics.excess
      });
    }
    step(dt) {
      this.timeSec += dt;
      if (this.screen === "playing") {
        if (this.tools.freezeTimer > 0) {
          this.tools.freezeTimer = Math.max(0, this.tools.freezeTimer - dt);
          this.ui.updateTools(this.tools, this.phase);
        }
        if (this.phase === "price") {
          const metrics = this.getCurrentMetrics();
          if (metrics.status !== "equilibrium" && this.tools.freezeTimer <= 0) {
            const severity = this.currentRound.extreme ? 1.55 : 0.85;
            const drain = Math.abs(metrics.excess) / 38 * severity * dt;
            this.stability = Math.max(0, this.stability - drain);
            this.ui.updateHud(this.score, this.streak, this.stability);
            if (this.stability <= 0) {
              this.finishRun(false);
            }
          }
        } else if (this.phase === "cleared" && this.roundTransitionTimer > 0) {
          this.roundTransitionTimer -= dt;
          if (this.roundTransitionTimer <= 0) {
            const nextIdx = this.roundIndex + 1;
            if (!this.endless && nextIdx >= CAMPAIGN_ROUNDS.length) {
              this.finishRun(true);
            } else {
              this.loadRound(nextIdx);
            }
          }
        }
        const { demandShift, supplyShift } = this.getEffectiveShifts();
        this.graph.stepAndDraw(
          {
            market: this.currentRound.market,
            phase: this.phase,
            targetDemandShift: demandShift,
            targetSupplyShift: supplyShift,
            metrics: this.getCurrentMetrics(),
            timeSec: this.timeSec
          },
          dt
        );
      }
      this.refreshWindowState();
    }
    getSnapshot() {
      const metrics = this.getCurrentMetrics();
      return {
        screen: this.screen,
        phase: this.phase,
        roundIndex: this.roundIndex,
        totalRounds: CAMPAIGN_ROUNDS.length,
        endless: this.endless,
        market: this.currentRound.market,
        score: Math.round(this.score),
        lives: Math.ceil(this.stability / 25),
        stability: Math.round(this.stability),
        streak: this.streak,
        bestStreak: this.bestStreak,
        correctDiagnoses: this.correctDiagnoses,
        totalDiagnoses: this.totalDiagnoses,
        roundsCleared: this.roundsCleared,
        price: metrics.price,
        eqPrice: metrics.eqPrice,
        eqQty: metrics.eqQty,
        status: metrics.status,
        excess: metrics.excess,
        player: {
          market: this.currentRound.market,
          price: metrics.price,
          phase: this.phase
        }
      };
    }
    refreshWindowState() {
      if (window.game) {
        window.game.state = this.getSnapshot();
      }
    }
    exposeWindowHandle() {
      window.game = {
        state: this.getSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: () => this.startGame(false),
        diagnose: (curve, dir) => this.diagnose(curve, dir),
        setPrice: (p) => this.setPrice(p),
        ringBell: () => this.ringBell()
      };
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new EquilibriumBazaarGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUh4ZGk5aC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3JvdW5kcy50cyIsICIuLi9zcmMvZ3JhcGgudHMiLCAiLi4vc3JjL3NjZW5lcy9NYXJrZXRTY2VuZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTWFya2V0QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFN1cHBseURlbWFuZEdyYXBoIH0gZnJvbSAnLi9ncmFwaCc7XG5pbXBvcnQge1xuICBDQU1QQUlHTl9ST1VORFMsXG4gIE1BUktFVF9DT05GSUcsXG4gIGNvbXB1dGVNYXJrZXRNZXRyaWNzLFxuICBmb3JtYXRQcmljZSxcbiAgZ2V0Um91bmRCeUluZGV4LFxufSBmcm9tICcuL3JvdW5kcyc7XG5pbXBvcnQgeyBNYXJrZXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL01hcmtldFNjZW5lJztcbmltcG9ydCB7XG4gIEN1cnZlVHlwZSxcbiAgRW1lcmdlbmN5VG9vbHNTdGF0ZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIE1hcmtldE1ldHJpY3MsXG4gIE1hcmtldFJvdW5kLFxuICBSb3VuZFBoYXNlLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2hpZnREaXIsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTWFya2V0VUkgfSBmcm9tICcuL3VpJztcblxuY2xhc3MgRXF1aWxpYnJpdW1CYXphYXJHYW1lIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBNYXJrZXRBdWRpbygpO1xuICBwcml2YXRlIHNjZW5lOiBNYXJrZXRTY2VuZTtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBncmFwaDogU3VwcGx5RGVtYW5kR3JhcGg7XG4gIHByaXZhdGUgdWk6IE1hcmtldFVJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFJvdW5kUGhhc2UgPSAnZGlhZ25vc2UnO1xuICBwcml2YXRlIGVuZGxlc3MgPSBmYWxzZTtcbiAgcHJpdmF0ZSByb3VuZEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjdXJyZW50Um91bmQ6IE1hcmtldFJvdW5kID0gQ0FNUEFJR05fUk9VTkRTWzBdO1xuXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0YWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGNvcnJlY3REaWFnbm9zZXMgPSAwO1xuICBwcml2YXRlIHRvdGFsRGlhZ25vc2VzID0gMDtcbiAgcHJpdmF0ZSByb3VuZHNDbGVhcmVkID0gMDtcblxuICBwcml2YXRlIHByaWNlID0gTUFSS0VUX0NPTkZJRy5jb2ZmZWUuYmFzZVByaWNlO1xuICBwcml2YXRlIHRvb2xzOiBFbWVyZ2VuY3lUb29sc1N0YXRlID0ge1xuICAgIHN1YnNpZHlDaGFyZ2VzOiAyLFxuICAgIGZyZWV6ZUNoYXJnZXM6IDIsXG4gICAgcmVzZXJ2ZUNoYXJnZXM6IDIsXG4gICAgc3Vic2lkeUFjdGl2ZTogZmFsc2UsXG4gICAgZnJlZXplVGltZXI6IDAsXG4gICAgcmVzZXJ2ZUFjdGl2ZTogZmFsc2UsXG4gIH07XG5cbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lU2VjID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmTXMgPSAwO1xuICBwcml2YXRlIHJvdW5kVHJhbnNpdGlvblRpbWVyID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnNjZW5lID0gbmV3IE1hcmtldFNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5zZXRBdWRpb0NhbGxiYWNrcyhcbiAgICAgICgpID0+IHRoaXMuYXVkaW8ucGxheSgnY3JhdGUnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDE0MCB9KSxcbiAgICAgICgpID0+IHRoaXMuYXVkaW8ucGxheSgncXVldWUnLCB7IHZvbHVtZTogMC42LCBtaW5HYXBNczogMzIwIH0pXG4gICAgKTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzJiMWQxNCcsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgY29uc3QgZ3JhcGhDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2QtZ3JhcGgnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmdyYXBoID0gbmV3IFN1cHBseURlbWFuZEdyYXBoKGdyYXBoQ2FudmFzKTtcblxuICAgIHRoaXMudWkgPSBuZXcgTWFya2V0VUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoZmFsc2UpLFxuICAgICAgb25QbGF5QWdhaW46ICgpID0+IHRoaXMuc3RhcnRHYW1lKGZhbHNlKSxcbiAgICAgIG9uU3RhcnRFbmRsZXNzOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSh0cnVlKSxcbiAgICAgIG9uRGlhZ25vc2U6IChjdXJ2ZSwgZGlyKSA9PiB0aGlzLmRpYWdub3NlKGN1cnZlLCBkaXIpLFxuICAgICAgb25QcmljZUNoYW5nZTogKHApID0+IHRoaXMuc2V0UHJpY2UocCksXG4gICAgICBvblJpbmdCZWxsOiAoKSA9PiB0aGlzLnJpbmdCZWxsKCksXG4gICAgICBvblVzZVRvb2w6ICh0b29sKSA9PiB0aGlzLnVzZVRvb2wodG9vbCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS5zZXRNdXRlZChtdXRlZCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy51aS5zZXRNdXRlZCh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgdGhpcy51aS5zZXRTY3JlZW4oJ3RpdGxlJyk7XG5cbiAgICAvLyBXZWJHTCBjb250ZXh0IGxvc3MgZ3VhcmRcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuXG4gICAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGVcbiAgICB0aGlzLmV4cG9zZVdpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gU3RhcnQgZ3JhcGggJiBzaW11bGF0aW9uIGxvb3BcbiAgICB0aGlzLmxhc3RSYWZNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RSYWZNcykgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RSYWZNcyA9IG5vdztcbiAgICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RWZmZWN0aXZlU2hpZnRzKCk6IHsgZGVtYW5kU2hpZnQ6IG51bWJlcjsgc3VwcGx5U2hpZnQ6IG51bWJlciB9IHtcbiAgICBsZXQgZGVtYW5kU2hpZnQgPSB0aGlzLmN1cnJlbnRSb3VuZC5jdXJ2ZSA9PT0gJ2RlbWFuZCcgPyB0aGlzLmN1cnJlbnRSb3VuZC5zaGlmdEFtb3VudCA6IDA7XG4gICAgbGV0IHN1cHBseVNoaWZ0ID0gdGhpcy5jdXJyZW50Um91bmQuY3VydmUgPT09ICdzdXBwbHknID8gdGhpcy5jdXJyZW50Um91bmQuc2hpZnRBbW91bnQgOiAwO1xuICAgIGlmICh0aGlzLnRvb2xzLnN1YnNpZHlBY3RpdmUpIHtcbiAgICAgIHN1cHBseVNoaWZ0ICs9IDE1O1xuICAgIH1cbiAgICByZXR1cm4geyBkZW1hbmRTaGlmdCwgc3VwcGx5U2hpZnQgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudE1ldHJpY3MoKTogTWFya2V0TWV0cmljcyB7XG4gICAgY29uc3QgeyBkZW1hbmRTaGlmdCwgc3VwcGx5U2hpZnQgfSA9IHRoaXMuZ2V0RWZmZWN0aXZlU2hpZnRzKCk7XG4gICAgcmV0dXJuIGNvbXB1dGVNYXJrZXRNZXRyaWNzKFxuICAgICAgdGhpcy5jdXJyZW50Um91bmQubWFya2V0LFxuICAgICAgdGhpcy5wcmljZSxcbiAgICAgIHRoaXMucGhhc2UgPT09ICdkaWFnbm9zZScgPyAwIDogZGVtYW5kU2hpZnQsXG4gICAgICB0aGlzLnBoYXNlID09PSAnZGlhZ25vc2UnID8gMCA6IHN1cHBseVNoaWZ0LFxuICAgICAgdGhpcy50b29scy5yZXNlcnZlQWN0aXZlXG4gICAgKTtcbiAgfVxuXG4gIHN0YXJ0R2FtZShlbmRsZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICB0aGlzLmVuZGxlc3MgPSBlbmRsZXNzO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucm91bmRJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5jb3JyZWN0RGlhZ25vc2VzID0gMDtcbiAgICB0aGlzLnRvdGFsRGlhZ25vc2VzID0gMDtcbiAgICB0aGlzLnJvdW5kc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMucm91bmRUcmFuc2l0aW9uVGltZXIgPSAwO1xuICAgIHRoaXMudG9vbHMgPSB7XG4gICAgICBzdWJzaWR5Q2hhcmdlczogMixcbiAgICAgIGZyZWV6ZUNoYXJnZXM6IDIsXG4gICAgICByZXNlcnZlQ2hhcmdlczogMixcbiAgICAgIHN1YnNpZHlBY3RpdmU6IGZhbHNlLFxuICAgICAgZnJlZXplVGltZXI6IDAsXG4gICAgICByZXNlcnZlQWN0aXZlOiBmYWxzZSxcbiAgICB9O1xuXG4gICAgdGhpcy51aS5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnVpLmhpZGVUb2FzdCgpO1xuICAgIHRoaXMubG9hZFJvdW5kKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkUm91bmQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucm91bmRJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuY3VycmVudFJvdW5kID0gZ2V0Um91bmRCeUluZGV4KGluZGV4KTtcbiAgICB0aGlzLnBoYXNlID0gJ2RpYWdub3NlJztcbiAgICB0aGlzLnRvb2xzLnN1YnNpZHlBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnRvb2xzLnJlc2VydmVBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnByaWNlID0gTUFSS0VUX0NPTkZJR1t0aGlzLmN1cnJlbnRSb3VuZC5tYXJrZXRdLmJhc2VQcmljZTtcbiAgICB0aGlzLmdyYXBoLnJlc2V0QW5pbWF0aW9uKCk7XG5cbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5nZXRDdXJyZW50TWV0cmljcygpO1xuICAgIHRoaXMudWkudXBkYXRlUm91bmQoXG4gICAgICB0aGlzLmN1cnJlbnRSb3VuZCxcbiAgICAgIHRoaXMucm91bmRJbmRleCxcbiAgICAgIENBTVBBSUdOX1JPVU5EUy5sZW5ndGgsXG4gICAgICB0aGlzLmVuZGxlc3MsXG4gICAgICB0aGlzLnBoYXNlLFxuICAgICAgbWV0cmljc1xuICAgICk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5zY29yZSwgdGhpcy5zdHJlYWssIHRoaXMuc3RhYmlsaXR5KTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xzKHRoaXMudG9vbHMsIHRoaXMucGhhc2UpO1xuICAgIHRoaXMuc3luY1NjZW5lVmlzdWFscyhtZXRyaWNzKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Nob2NrJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBkaWFnbm9zZShjdXJ2ZTogQ3VydmVUeXBlLCBkaXI6IFNoaWZ0RGlyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2RpYWdub3NlJykgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG5cbiAgICB0aGlzLnRvdGFsRGlhZ25vc2VzKys7XG4gICAgY29uc3QgaXNDb3JyZWN0ID1cbiAgICAgIGN1cnZlID09PSB0aGlzLmN1cnJlbnRSb3VuZC5jdXJ2ZSAmJiBkaXIgPT09IHRoaXMuY3VycmVudFJvdW5kLmRpcmVjdGlvbjtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdERpYWdub3NlcysrO1xuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgY29uc3QgYm9udXMgPSAxNTAgKyBNYXRoLm1pbih0aGlzLnN0cmVhaywgNSkgKiAyNTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gYm9udXM7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICBgU3BvdCBPbiEgKyR7Ym9udXN9IHB0c2AsXG4gICAgICAgIHRoaXMuY3VycmVudFJvdW5kLmV4cGxhbmF0aW9uLFxuICAgICAgICAnY29ycmVjdCcsXG4gICAgICAgIDQ2MDBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMTAsIHRoaXMuc3RhYmlsaXR5IC0gOCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3dyb25nJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgIGNvbnN0IGN1cnZlTGFiZWwgPSB0aGlzLmN1cnJlbnRSb3VuZC5jdXJ2ZSA9PT0gJ3N1cHBseScgPyAnU3VwcGx5JyA6ICdEZW1hbmQnO1xuICAgICAgY29uc3QgZGlyTGFiZWwgPSB0aGlzLmN1cnJlbnRSb3VuZC5kaXJlY3Rpb24gPT09ICdsZWZ0JyA/ICdMZWZ0IChEZWNyZWFzZSknIDogJ1JpZ2h0IChJbmNyZWFzZSknO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGBBY3R1YWxseTogJHtjdXJ2ZUxhYmVsfSBzaGlmdHMgJHtkaXJMYWJlbH1gLFxuICAgICAgICB0aGlzLmN1cnJlbnRSb3VuZC5leHBsYW5hdGlvbixcbiAgICAgICAgJ2NvYWNoJyxcbiAgICAgICAgNTQwMFxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnBoYXNlID0gJ3ByaWNlJztcbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5nZXRDdXJyZW50TWV0cmljcygpO1xuICAgIHRoaXMudWkudXBkYXRlUm91bmQoXG4gICAgICB0aGlzLmN1cnJlbnRSb3VuZCxcbiAgICAgIHRoaXMucm91bmRJbmRleCxcbiAgICAgIENBTVBBSUdOX1JPVU5EUy5sZW5ndGgsXG4gICAgICB0aGlzLmVuZGxlc3MsXG4gICAgICB0aGlzLnBoYXNlLFxuICAgICAgbWV0cmljc1xuICAgICk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5zY29yZSwgdGhpcy5zdHJlYWssIHRoaXMuc3RhYmlsaXR5KTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xzKHRoaXMudG9vbHMsIHRoaXMucGhhc2UpO1xuICAgIHRoaXMuc3luY1NjZW5lVmlzdWFscyhtZXRyaWNzKTtcbiAgfVxuXG4gIHNldFByaWNlKG5leHRQcmljZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3ByaWNlJykgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgY29uc3QgY2ZnID0gTUFSS0VUX0NPTkZJR1t0aGlzLmN1cnJlbnRSb3VuZC5tYXJrZXRdO1xuICAgIGNvbnN0IHNuYXBwZWQgPVxuICAgICAgTWF0aC5yb3VuZChNYXRoLm1heChjZmcubWluUHJpY2UsIE1hdGgubWluKGNmZy5tYXhQcmljZSwgbmV4dFByaWNlKSkgLyBjZmcuc3RlcFByaWNlKSAqXG4gICAgICBjZmcuc3RlcFByaWNlO1xuICAgIGlmIChNYXRoLmFicyhzbmFwcGVkIC0gdGhpcy5wcmljZSkgPCAwLjAwMDEpIHJldHVybjtcblxuICAgIHRoaXMucHJpY2UgPSBzbmFwcGVkO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC40NSwgbWluR2FwTXM6IDQ1IH0pO1xuXG4gICAgY29uc3QgbWV0cmljcyA9IHRoaXMuZ2V0Q3VycmVudE1ldHJpY3MoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU1ldHJpY3ModGhpcy5jdXJyZW50Um91bmQsIHRoaXMucGhhc2UsIG1ldHJpY3MpO1xuICAgIHRoaXMuc3luY1NjZW5lVmlzdWFscyhtZXRyaWNzKTtcbiAgfVxuXG4gIHJpbmdCZWxsKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdwcmljZScpIHJldHVybiBmYWxzZTtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuXG4gICAgY29uc3QgbWV0cmljcyA9IHRoaXMuZ2V0Q3VycmVudE1ldHJpY3MoKTtcbiAgICBjb25zdCBjZmcgPSBNQVJLRVRfQ09ORklHW3RoaXMuY3VycmVudFJvdW5kLm1hcmtldF07XG5cbiAgICBpZiAobWV0cmljcy5zdGF0dXMgPT09ICdlcXVpbGlicml1bScpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnY2xlYXJlZCc7XG4gICAgICB0aGlzLnJvdW5kc0NsZWFyZWQrKztcbiAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgZXhhY3RCb251cyA9IE1hdGguYWJzKG1ldHJpY3MucHJpY2UgLSBtZXRyaWNzLmVxUHJpY2UpIDwgY2ZnLnN0ZXBQcmljZSAqIDAuNSA/IDEwMCA6IDA7XG4gICAgICBjb25zdCByb3VuZFB0cyA9IDI1MCArIGV4YWN0Qm9udXMgKyBNYXRoLm1pbih0aGlzLnN0cmVhaywgNikgKiAzMDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcm91bmRQdHM7XG4gICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyAxMik7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnYmVsbCcsIHsgdm9sdW1lOiAwLjk1IH0pO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyRXF1aWxpYnJpdW1DZWxlYnJhdGlvbigpO1xuICAgICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5zY29yZSwgdGhpcy5zdHJlYWssIHRoaXMuc3RhYmlsaXR5KTtcbiAgICAgIHRoaXMudWkudXBkYXRlVG9vbHModGhpcy50b29scywgdGhpcy5waGFzZSk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgYEVxdWlsaWJyaXVtIENsZWFyZWQhICske3JvdW5kUHRzfSBwdHNgLFxuICAgICAgICBgTmV3IFAqID0gJHtmb3JtYXRQcmljZSh0aGlzLmN1cnJlbnRSb3VuZC5tYXJrZXQsIG1ldHJpY3MuZXFQcmljZSl9LCBRKiA9ICR7bWV0cmljcy5lcVF0eX0gJHtjZmcudW5pdH0uYCxcbiAgICAgICAgJ2NvcnJlY3QnLFxuICAgICAgICAyNjAwXG4gICAgICApO1xuXG4gICAgICB0aGlzLnJvdW5kVHJhbnNpdGlvblRpbWVyID0gMS42NTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIE9mZi1lcXVpbGlicml1bSBjb2FjaGluZ1xuICAgIHRoaXMuYXVkaW8ucGxheSgnd3JvbmcnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5IC0gNyk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5zY29yZSwgdGhpcy5zdHJlYWssIHRoaXMuc3RhYmlsaXR5KTtcblxuICAgIGlmIChtZXRyaWNzLnN0YXR1cyA9PT0gJ3N1cnBsdXMnKSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgYFN1cnBsdXMgb2YgJHttZXRyaWNzLmV4Y2Vzc30gJHtjZmcudW5pdH0hYCxcbiAgICAgICAgJ1Vuc29sZCBjcmF0ZXMgYXJlIHBpbGluZyB1cCEgU2xpZGUgdGhlIFByaWNlIExldmVyIERPV04gdG8gYXR0cmFjdCBidXllcnMuJyxcbiAgICAgICAgJ2FsZXJ0JyxcbiAgICAgICAgMzQwMFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGBTaG9ydGFnZSBvZiAke01hdGguYWJzKG1ldHJpY3MuZXhjZXNzKX0gJHtjZmcudW5pdH0hYCxcbiAgICAgICAgJ1F1ZXVlcyBhcmUgb3ZlcmZsb3dpbmchIFNsaWRlIHRoZSBQcmljZSBMZXZlciBVUCB0byBiYWxhbmNlIHN1cHBseSBhbmQgZGVtYW5kLicsXG4gICAgICAgICdhbGVydCcsXG4gICAgICAgIDM0MDBcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKGZhbHNlKTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgdXNlVG9vbCh0b29sOiAnc3Vic2lkeScgfCAnZnJlZXplJyB8ICdyZXNlcnZlJyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdwcmljZScpIHJldHVybjtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuXG4gICAgaWYgKHRvb2wgPT09ICdzdWJzaWR5JyAmJiB0aGlzLnRvb2xzLnN1YnNpZHlDaGFyZ2VzID4gMCAmJiAhdGhpcy50b29scy5zdWJzaWR5QWN0aXZlKSB7XG4gICAgICB0aGlzLnRvb2xzLnN1YnNpZHlDaGFyZ2VzLS07XG4gICAgICB0aGlzLnRvb2xzLnN1YnNpZHlBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b29sJyk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJUb29sU3BhcmtsZSgnU1VCU0lEWSBBQ1RJVkUhJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgJ0VtZXJnZW5jeSBTdWJzaWR5IERlcGxveWVkIScsXG4gICAgICAgICdTdXBwbHkgc2hpZnRzIFJpZ2h0ICgrMTUpIGZvciB0aGlzIHJvdW5kLCBlYXNpbmcgY29zdHMgYW5kIHByaWNlcy4nLFxuICAgICAgICAnY29ycmVjdCcsXG4gICAgICAgIDM0MDBcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAnZnJlZXplJyAmJiB0aGlzLnRvb2xzLmZyZWV6ZUNoYXJnZXMgPiAwICYmIHRoaXMudG9vbHMuZnJlZXplVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy50b29scy5mcmVlemVDaGFyZ2VzLS07XG4gICAgICB0aGlzLnRvb2xzLmZyZWV6ZVRpbWVyID0gMTA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Rvb2wnKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclRvb2xTcGFya2xlKCdQUklDRSBGUkVFWkUhJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgJ1RlbXBvcmFyeSBQcmljZSBGcmVlemUhJyxcbiAgICAgICAgJ01hcmtldCBwYW5pYyBoYWx0ZWQgXHUyMDE0IFN0YWJpbGl0eSBkcmFpbiBmcm96ZW4gZm9yIDEwIHNlY29uZHMuJyxcbiAgICAgICAgJ2NvcnJlY3QnLFxuICAgICAgICAzNDAwXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ3Jlc2VydmUnICYmIHRoaXMudG9vbHMucmVzZXJ2ZUNoYXJnZXMgPiAwICYmICF0aGlzLnRvb2xzLnJlc2VydmVBY3RpdmUpIHtcbiAgICAgIHRoaXMudG9vbHMucmVzZXJ2ZUNoYXJnZXMtLTtcbiAgICAgIHRoaXMudG9vbHMucmVzZXJ2ZUFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Rvb2wnKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclRvb2xTcGFya2xlKCdCVUZGRVIgU1RPQ0shJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgJ01hcmtldCBCdWZmZXIgUmVzZXJ2ZSEnLFxuICAgICAgICAnQnVmZmVyIHN0b2NrIGFic29yYnMgZXhjZXNzIHNob3J0YWdlcy9zdXJwbHVzZXMsIHdpZGVuaW5nIHRoZSBlcXVpbGlicml1bSB6b25lLicsXG4gICAgICAgICdjb3JyZWN0JyxcbiAgICAgICAgMzQwMFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG1ldHJpY3MgPSB0aGlzLmdldEN1cnJlbnRNZXRyaWNzKCk7XG4gICAgdGhpcy51aS51cGRhdGVNZXRyaWNzKHRoaXMuY3VycmVudFJvdW5kLCB0aGlzLnBoYXNlLCBtZXRyaWNzKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xzKHRoaXMudG9vbHMsIHRoaXMucGhhc2UpO1xuICAgIHRoaXMuc3luY1NjZW5lVmlzdWFscyhtZXRyaWNzKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUnVuKHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy51aS5zZXRTY3JlZW4oJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy51aS5zaG93U3VtbWFyeShcbiAgICAgIHZpY3RvcnksXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5jb3JyZWN0RGlhZ25vc2VzLFxuICAgICAgdGhpcy50b3RhbERpYWdub3NlcyxcbiAgICAgIHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHRoaXMucm91bmRzQ2xlYXJlZFxuICAgICk7XG4gICAgdGhpcy5zeW5jU2NlbmVWaXN1YWxzKHRoaXMuZ2V0Q3VycmVudE1ldHJpY3MoKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2VuZVZpc3VhbHMobWV0cmljczogTWFya2V0TWV0cmljcyk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuc2V0VmlzdWFsU3RhdGUoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1hcmtldDogdGhpcy5jdXJyZW50Um91bmQubWFya2V0LFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzdGF0dXM6IG1ldHJpY3Muc3RhdHVzLFxuICAgICAgZXhjZXNzOiBtZXRyaWNzLmV4Y2VzcyxcbiAgICB9KTtcbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZVNlYyArPSBkdDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy50b29scy5mcmVlemVUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy50b29scy5mcmVlemVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMudG9vbHMuZnJlZXplVGltZXIgLSBkdCk7XG4gICAgICAgIHRoaXMudWkudXBkYXRlVG9vbHModGhpcy50b29scywgdGhpcy5waGFzZSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncHJpY2UnKSB7XG4gICAgICAgIGNvbnN0IG1ldHJpY3MgPSB0aGlzLmdldEN1cnJlbnRNZXRyaWNzKCk7XG4gICAgICAgIGlmIChtZXRyaWNzLnN0YXR1cyAhPT0gJ2VxdWlsaWJyaXVtJyAmJiB0aGlzLnRvb2xzLmZyZWV6ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICBjb25zdCBzZXZlcml0eSA9IHRoaXMuY3VycmVudFJvdW5kLmV4dHJlbWUgPyAxLjU1IDogMC44NTtcbiAgICAgICAgICBjb25zdCBkcmFpbiA9IChNYXRoLmFicyhtZXRyaWNzLmV4Y2VzcykgLyAzOCkgKiBzZXZlcml0eSAqIGR0O1xuICAgICAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFiaWxpdHkgLSBkcmFpbik7XG4gICAgICAgICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5zY29yZSwgdGhpcy5zdHJlYWssIHRoaXMuc3RhYmlsaXR5KTtcbiAgICAgICAgICBpZiAodGhpcy5zdGFiaWxpdHkgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5maW5pc2hSdW4oZmFsc2UpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnY2xlYXJlZCcgJiYgdGhpcy5yb3VuZFRyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5yb3VuZFRyYW5zaXRpb25UaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMucm91bmRUcmFuc2l0aW9uVGltZXIgPD0gMCkge1xuICAgICAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLnJvdW5kSW5kZXggKyAxO1xuICAgICAgICAgIGlmICghdGhpcy5lbmRsZXNzICYmIG5leHRJZHggPj0gQ0FNUEFJR05fUk9VTkRTLmxlbmd0aCkge1xuICAgICAgICAgICAgdGhpcy5maW5pc2hSdW4odHJ1ZSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMubG9hZFJvdW5kKG5leHRJZHgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBEcmF3IGdsb3dpbmcgU3VwcGx5ICYgRGVtYW5kIGdyYXBoXG4gICAgICBjb25zdCB7IGRlbWFuZFNoaWZ0LCBzdXBwbHlTaGlmdCB9ID0gdGhpcy5nZXRFZmZlY3RpdmVTaGlmdHMoKTtcbiAgICAgIHRoaXMuZ3JhcGguc3RlcEFuZERyYXcoXG4gICAgICAgIHtcbiAgICAgICAgICBtYXJrZXQ6IHRoaXMuY3VycmVudFJvdW5kLm1hcmtldCxcbiAgICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgICAgICB0YXJnZXREZW1hbmRTaGlmdDogZGVtYW5kU2hpZnQsXG4gICAgICAgICAgdGFyZ2V0U3VwcGx5U2hpZnQ6IHN1cHBseVNoaWZ0LFxuICAgICAgICAgIG1ldHJpY3M6IHRoaXMuZ2V0Q3VycmVudE1ldHJpY3MoKSxcbiAgICAgICAgICB0aW1lU2VjOiB0aGlzLnRpbWVTZWMsXG4gICAgICAgIH0sXG4gICAgICAgIGR0XG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaFdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5nZXRDdXJyZW50TWV0cmljcygpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICByb3VuZEluZGV4OiB0aGlzLnJvdW5kSW5kZXgsXG4gICAgICB0b3RhbFJvdW5kczogQ0FNUEFJR05fUk9VTkRTLmxlbmd0aCxcbiAgICAgIGVuZGxlc3M6IHRoaXMuZW5kbGVzcyxcbiAgICAgIG1hcmtldDogdGhpcy5jdXJyZW50Um91bmQubWFya2V0LFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuc3RhYmlsaXR5IC8gMjUpLFxuICAgICAgc3RhYmlsaXR5OiBNYXRoLnJvdW5kKHRoaXMuc3RhYmlsaXR5KSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb3JyZWN0RGlhZ25vc2VzOiB0aGlzLmNvcnJlY3REaWFnbm9zZXMsXG4gICAgICB0b3RhbERpYWdub3NlczogdGhpcy50b3RhbERpYWdub3NlcyxcbiAgICAgIHJvdW5kc0NsZWFyZWQ6IHRoaXMucm91bmRzQ2xlYXJlZCxcbiAgICAgIHByaWNlOiBtZXRyaWNzLnByaWNlLFxuICAgICAgZXFQcmljZTogbWV0cmljcy5lcVByaWNlLFxuICAgICAgZXFRdHk6IG1ldHJpY3MuZXFRdHksXG4gICAgICBzdGF0dXM6IG1ldHJpY3Muc3RhdHVzLFxuICAgICAgZXhjZXNzOiBtZXRyaWNzLmV4Y2VzcyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBtYXJrZXQ6IHRoaXMuY3VycmVudFJvdW5kLm1hcmtldCxcbiAgICAgICAgcHJpY2U6IG1ldHJpY3MucHJpY2UsXG4gICAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHRoaXMuZ2V0U25hcHNob3QoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV4cG9zZVdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnRHYW1lKGZhbHNlKSxcbiAgICAgIGRpYWdub3NlOiAoY3VydmUsIGRpcikgPT4gdGhpcy5kaWFnbm9zZShjdXJ2ZSwgZGlyKSxcbiAgICAgIHNldFByaWNlOiAocCkgPT4gdGhpcy5zZXRQcmljZShwKSxcbiAgICAgIHJpbmdCZWxsOiAoKSA9PiB0aGlzLnJpbmdCZWxsKCksXG4gICAgfTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCBsb2FkaW5nIHJlcG9ydHMgYW4gZXJyb3JcbiAgfVxuICBuZXcgRXF1aWxpYnJpdW1CYXphYXJHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnYmVsbCdcbiAgfCAnY3JhdGUnXG4gIHwgJ3F1ZXVlJ1xuICB8ICdjbGljaydcbiAgfCAnc2hvY2snXG4gIHwgJ2NvcnJlY3QnXG4gIHwgJ3dyb25nJ1xuICB8ICd0b29sJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vbWFya2V0X2JnbS5tcDMnLFxuICBiZWxsOiAnYXNzZXRzL2F1ZGlvL3NmeF9iZWxsLndhdicsXG4gIGNyYXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmF0ZS53YXYnLFxuICBxdWV1ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcXVldWUud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIHNob2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaG9jay53YXYnLFxuICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gIHdyb25nOiAnYXNzZXRzL2F1ZGlvL3NmeF93cm9uZy53YXYnLFxuICB0b29sOiAnYXNzZXRzL2F1ZGlvL3NmeF90b29sLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgTWFya2V0QXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZXFfYmF6YWFyX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRPbkdlc3R1cmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLnVubG9jaygpO1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSB7XG4gICAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICAgICAgdGhpcy5yZWFkeSA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tZ3IuaXNNdXRlZCgpKSB7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA0NTAgfSk7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBmYWlsdXJlIHNob3VsZCBuZXZlciBibG9jayBnYW1lcGxheVxuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnJlYWR5IHx8IHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjg1LFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICAgIG1pbkdhcE1zOiBvcHRzPy5taW5HYXBNcyA/PyA3MCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLnJlYWR5ICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiAzMDAgfSk7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBNYXJrZXRNZXRyaWNzLCBNYXJrZXRSb3VuZCwgTWFya2V0VHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUFSS0VUX0NPTkZJRzogUmVjb3JkPFxuICBNYXJrZXRUeXBlLFxuICB7XG4gICAgbGFiZWw6IHN0cmluZztcbiAgICB1bml0OiBzdHJpbmc7XG4gICAgbWluUHJpY2U6IG51bWJlcjtcbiAgICBtYXhQcmljZTogbnVtYmVyO1xuICAgIHN0ZXBQcmljZTogbnVtYmVyO1xuICAgIGJhc2VQcmljZTogbnVtYmVyO1xuICAgIHNsb3BlOiBudW1iZXI7IC8vIHVuaXRzIHBlciBkb2xsYXJcbiAgfVxuPiA9IHtcbiAgY29mZmVlOiB7XG4gICAgbGFiZWw6ICdDb2ZmZWUgTWFya2V0JyxcbiAgICB1bml0OiAnY3VwcycsXG4gICAgbWluUHJpY2U6IDEuMCxcbiAgICBtYXhQcmljZTogMTAuMCxcbiAgICBzdGVwUHJpY2U6IDAuMjUsXG4gICAgYmFzZVByaWNlOiA1LjAsXG4gICAgc2xvcGU6IDEwLCAvLyBRZCA9IDEwMCAtIDEwUCArIGRTaGlmdCwgUXMgPSAxMFAgKyBzU2hpZnRcbiAgfSxcbiAgYmljeWNsZToge1xuICAgIGxhYmVsOiAnQmljeWNsZSBNYXJrZXQnLFxuICAgIHVuaXQ6ICdiaWtlcycsXG4gICAgbWluUHJpY2U6IDUwLFxuICAgIG1heFByaWNlOiA1MDAsXG4gICAgc3RlcFByaWNlOiA1LFxuICAgIGJhc2VQcmljZTogMjUwLFxuICAgIHNsb3BlOiAwLjIsIC8vIFFkID0gMTAwIC0gMC4yUCArIGRTaGlmdCwgUXMgPSAwLjJQICsgc1NoaWZ0XG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ0FNUEFJR05fUk9VTkRTOiBNYXJrZXRSb3VuZFtdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbWFya2V0OiAnY29mZmVlJyxcbiAgICBoZWFkbGluZTogJ1N1ZGRlbiBGcm9zdCBIaXRzIEhpZ2hsYW5kIENvZmZlZSBGYXJtcyEnLFxuICAgIHRhZzogJ1dFQVRIRVIgU0hPQ0snLFxuICAgIGN1cnZlOiAnc3VwcGx5JyxcbiAgICBkaXJlY3Rpb246ICdsZWZ0JyxcbiAgICBzaGlmdEFtb3VudDogLTMwLFxuICAgIGV4cGxhbmF0aW9uOiAnRnJvc3QgZGVzdHJveXMgY29mZmVlIGNyb3BzLCBzbyByb2FzdGVycyBjYW4gc3VwcGx5IGZld2VyIGN1cHMgYXQgZXZlcnkgcHJpY2UgXHUyMDE0IFN1cHBseSBzaGlmdHMgTGVmdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbWFya2V0OiAnYmljeWNsZScsXG4gICAgaGVhZGxpbmU6ICdWaXJhbCBCaWtlLXRvLVdvcmsgQ3JhemUgU3dlZXBzIHRoZSBDaXR5IScsXG4gICAgdGFnOiAnVklSQUwgVFJFTkQnLFxuICAgIGN1cnZlOiAnZGVtYW5kJyxcbiAgICBkaXJlY3Rpb246ICdyaWdodCcsXG4gICAgc2hpZnRBbW91bnQ6IDMwLFxuICAgIGV4cGxhbmF0aW9uOiAnTW9yZSBjb21tdXRlcnMgd2FudCBiaWN5Y2xlcyBhdCBldmVyeSBwcmljZSBcdTIwMTQgRGVtYW5kIHNoaWZ0cyBSaWdodC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbWFya2V0OiAnYmljeWNsZScsXG4gICAgaGVhZGxpbmU6ICdOZXcgRmFjdG9yeSBSb2JvdGljcyBTbGFzaCBCaWtlIEFzc2VtYmx5IENvc3RzIScsXG4gICAgdGFnOiAnVEVDSCBCT09TVCcsXG4gICAgY3VydmU6ICdzdXBwbHknLFxuICAgIGRpcmVjdGlvbjogJ3JpZ2h0JyxcbiAgICBzaGlmdEFtb3VudDogMzAsXG4gICAgZXhwbGFuYXRpb246ICdMb3dlciBwcm9kdWN0aW9uIGNvc3RzIGxldCBmYWN0b3JpZXMgYnVpbGQgbW9yZSBiaWtlcyBhdCBldmVyeSBwcmljZSBcdTIwMTQgU3VwcGx5IHNoaWZ0cyBSaWdodC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbWFya2V0OiAnY29mZmVlJyxcbiAgICBoZWFkbGluZTogJ0hlYWx0aCBTdHVkeSBQcmFpc2VzIE1vcm5pbmcgRXNwcmVzc28gRm9jdXMhJyxcbiAgICB0YWc6ICdDT05TVU1FUiBCT09NJyxcbiAgICBjdXJ2ZTogJ2RlbWFuZCcsXG4gICAgZGlyZWN0aW9uOiAncmlnaHQnLFxuICAgIHNoaWZ0QW1vdW50OiAyMCxcbiAgICBleHBsYW5hdGlvbjogJ1Bvc2l0aXZlIGhlYWx0aCBuZXdzIGJvb3N0cyBzaG9wcGVyIGFwcGV0aXRlIGZvciBjb2ZmZWUgXHUyMDE0IERlbWFuZCBzaGlmdHMgUmlnaHQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIG1hcmtldDogJ2NvZmZlZScsXG4gICAgaGVhZGxpbmU6ICdUcmFkZSBUYXJpZmYgRGlzcnVwdHMgSW1wb3J0ZWQgQ29mZmVlIEJlYW5zIScsXG4gICAgdGFnOiAnRVhUUkVNRSBTSE9DSycsXG4gICAgY3VydmU6ICdzdXBwbHknLFxuICAgIGRpcmVjdGlvbjogJ2xlZnQnLFxuICAgIHNoaWZ0QW1vdW50OiAtNDAsXG4gICAgZXhwbGFuYXRpb246ICdJbXBvcnQgdGFyaWZmcyByYWlzZSBiZWFuIGNvc3RzIHNoYXJwbHksIHJlZHVjaW5nIHdoYXQgc3RhbGxzIGNhbiBzdXBwbHkgXHUyMDE0IFN1cHBseSBzaGlmdHMgTGVmdC4nLFxuICAgIGV4dHJlbWU6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBtYXJrZXQ6ICdiaWN5Y2xlJyxcbiAgICBoZWFkbGluZTogJ1JlZ2lvbmFsIFJlY2Vzc2lvbiBDdXRzIEhvdXNlaG9sZCBTcGVuZGluZyEnLFxuICAgIHRhZzogJ0VYVFJFTUUgUkVDRVNTSU9OJyxcbiAgICBjdXJ2ZTogJ2RlbWFuZCcsXG4gICAgZGlyZWN0aW9uOiAnbGVmdCcsXG4gICAgc2hpZnRBbW91bnQ6IC00MCxcbiAgICBleHBsYW5hdGlvbjogJ0xvd2VyIGluY29tZXMgcmVkdWNlIGhvdyBtYW55IGJpa2VzIHNob3BwZXJzIGJ1eSBhdCBldmVyeSBwcmljZSBcdTIwMTQgRGVtYW5kIHNoaWZ0cyBMZWZ0LicsXG4gICAgZXh0cmVtZTogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiA3LFxuICAgIG1hcmtldDogJ2NvZmZlZScsXG4gICAgaGVhZGxpbmU6ICdCdW1wZXIgSGFydmVzdCBGbG9vZHMgUmVnaW9uYWwgUm9hc3RlcmllcyEnLFxuICAgIHRhZzogJ1NVUFBMWSBTVVJHRScsXG4gICAgY3VydmU6ICdzdXBwbHknLFxuICAgIGRpcmVjdGlvbjogJ3JpZ2h0JyxcbiAgICBzaGlmdEFtb3VudDogNDAsXG4gICAgZXhwbGFuYXRpb246ICdBYnVuZGFudCByYXcgYmVhbnMgbWFrZSBjb2ZmZWUgY2hlYXBlciBhbmQgZmFzdGVyIHRvIHJvYXN0IFx1MjAxNCBTdXBwbHkgc2hpZnRzIFJpZ2h0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICBtYXJrZXQ6ICdiaWN5Y2xlJyxcbiAgICBoZWFkbGluZTogJ0NpdHkgT3BlbnMgRnJlZSBFeHByZXNzIFN1YndheSBMaW5lcyEnLFxuICAgIHRhZzogJ1NVQlNUSVRVVEUgU0hJRlQnLFxuICAgIGN1cnZlOiAnZGVtYW5kJyxcbiAgICBkaXJlY3Rpb246ICdsZWZ0JyxcbiAgICBzaGlmdEFtb3VudDogLTMwLFxuICAgIGV4cGxhbmF0aW9uOiAnRnJlZSBzdWJ3YXkgcmlkZXMgYWN0IGFzIGEgc3Vic3RpdHV0ZSBmb3IgY29tbXV0aW5nIGJ5IGJpa2UgXHUyMDE0IERlbWFuZCBzaGlmdHMgTGVmdC4nLFxuICB9LFxuXTtcblxuY29uc3QgRU5ETEVTU19QT09MOiBPbWl0PE1hcmtldFJvdW5kLCAnaWQnPltdID0gW1xuICB7XG4gICAgbWFya2V0OiAnY29mZmVlJyxcbiAgICBoZWFkbGluZTogJ0FydGlzYW4gT2F0LU1pbGsgTGF0dGUgR29lcyBWaXJhbCBEb3dudG93biEnLFxuICAgIHRhZzogJ1ZJUkFMIFRSRU5EJyxcbiAgICBjdXJ2ZTogJ2RlbWFuZCcsXG4gICAgZGlyZWN0aW9uOiAncmlnaHQnLFxuICAgIHNoaWZ0QW1vdW50OiAzMCxcbiAgICBleHBsYW5hdGlvbjogJ1RyZW5keSBkcmlua3MgYnJpbmcgbmV3IGNvZmZlZSBidXllcnMgaW50byB0aGUgYmF6YWFyIFx1MjAxNCBEZW1hbmQgc2hpZnRzIFJpZ2h0LicsXG4gIH0sXG4gIHtcbiAgICBtYXJrZXQ6ICdiaWN5Y2xlJyxcbiAgICBoZWFkbGluZTogJ0FsdW1pbnVtIFNob3J0YWdlIFJhaXNlcyBCaWtlIEZyYW1lIENvc3RzIScsXG4gICAgdGFnOiAnRVhUUkVNRSBTSE9DSycsXG4gICAgY3VydmU6ICdzdXBwbHknLFxuICAgIGRpcmVjdGlvbjogJ2xlZnQnLFxuICAgIHNoaWZ0QW1vdW50OiAtNDAsXG4gICAgZXhwbGFuYXRpb246ICdIaWdoZXIgbWV0YWwgY29zdHMgcmVkdWNlIGhvdyBtYW55IGJpa2VzIHdvcmtzaG9wcyBjYW4gcHJvZHVjZSBcdTIwMTQgU3VwcGx5IHNoaWZ0cyBMZWZ0LicsXG4gICAgZXh0cmVtZTogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIG1hcmtldDogJ2NvZmZlZScsXG4gICAgaGVhZGxpbmU6ICdFbmVyZ3ktU2F2aW5nIFJvYXN0ZXJzIEN1dCBDYWZlIENvc3RzIScsXG4gICAgdGFnOiAnVEVDSCBCT09TVCcsXG4gICAgY3VydmU6ICdzdXBwbHknLFxuICAgIGRpcmVjdGlvbjogJ3JpZ2h0JyxcbiAgICBzaGlmdEFtb3VudDogMzAsXG4gICAgZXhwbGFuYXRpb246ICdDaGVhcGVyIHJvYXN0aW5nIGxldHMgY2FmZXMgc3VwcGx5IG1vcmUgY29mZmVlIGF0IGV2ZXJ5IHByaWNlIFx1MjAxNCBTdXBwbHkgc2hpZnRzIFJpZ2h0LicsXG4gIH0sXG4gIHtcbiAgICBtYXJrZXQ6ICdiaWN5Y2xlJyxcbiAgICBoZWFkbGluZTogJ05ldyBQcm90ZWN0ZWQgQmlrZSBMYW5lcyBPcGVuIEFjcm9zcyBUb3duIScsXG4gICAgdGFnOiAnQ0lUWSBVUEdSQURFJyxcbiAgICBjdXJ2ZTogJ2RlbWFuZCcsXG4gICAgZGlyZWN0aW9uOiAncmlnaHQnLFxuICAgIHNoaWZ0QW1vdW50OiA0MCxcbiAgICBleHBsYW5hdGlvbjogJ1NhZmVyIGN5Y2xpbmcgaW5mcmFzdHJ1Y3R1cmUgYXR0cmFjdHMgbW9yZSByaWRlcnMgXHUyMDE0IERlbWFuZCBzaGlmdHMgUmlnaHQuJyxcbiAgfSxcbiAge1xuICAgIG1hcmtldDogJ2NvZmZlZScsXG4gICAgaGVhZGxpbmU6ICdIZWF0d2F2ZSBTZW5kcyBTaG9wcGVycyB0byBDb2xkIFNtb290aGllcyEnLFxuICAgIHRhZzogJ1NVQlNUSVRVVEUgU0hJRlQnLFxuICAgIGN1cnZlOiAnZGVtYW5kJyxcbiAgICBkaXJlY3Rpb246ICdsZWZ0JyxcbiAgICBzaGlmdEFtb3VudDogLTMwLFxuICAgIGV4cGxhbmF0aW9uOiAnU2hvcHBlcnMgc3dpdGNoIGZyb20gaG90IGNvZmZlZSB0byBjb2xkIHN1YnN0aXR1dGVzIFx1MjAxNCBEZW1hbmQgc2hpZnRzIExlZnQuJyxcbiAgfSxcbiAge1xuICAgIG1hcmtldDogJ2JpY3ljbGUnLFxuICAgIGhlYWRsaW5lOiAnQXV0b21hdGVkIFBhaW50IExpbmUgU3BlZWRzIFVwIEJpa2UgT3V0cHV0IScsXG4gICAgdGFnOiAnU1VQUExZIFNVUkdFJyxcbiAgICBjdXJ2ZTogJ3N1cHBseScsXG4gICAgZGlyZWN0aW9uOiAncmlnaHQnLFxuICAgIHNoaWZ0QW1vdW50OiA0MCxcbiAgICBleHBsYW5hdGlvbjogJ0Zhc3RlciBhc3NlbWJseSBleHBhbmRzIGJpY3ljbGUgc3VwcGx5IGF0IGV2ZXJ5IHByaWNlIFx1MjAxNCBTdXBwbHkgc2hpZnRzIFJpZ2h0LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Um91bmRCeUluZGV4KGluZGV4OiBudW1iZXIpOiBNYXJrZXRSb3VuZCB7XG4gIGlmIChpbmRleCA8IENBTVBBSUdOX1JPVU5EUy5sZW5ndGgpIHtcbiAgICByZXR1cm4gQ0FNUEFJR05fUk9VTkRTW2luZGV4XTtcbiAgfVxuICBjb25zdCBwb29sSWR4ID0gKGluZGV4IC0gQ0FNUEFJR05fUk9VTkRTLmxlbmd0aCkgJSBFTkRMRVNTX1BPT0wubGVuZ3RoO1xuICByZXR1cm4ge1xuICAgIGlkOiBpbmRleCArIDEsXG4gICAgLi4uRU5ETEVTU19QT09MW3Bvb2xJZHhdLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UHJpY2UobWFya2V0OiBNYXJrZXRUeXBlLCBwcmljZTogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKG1hcmtldCA9PT0gJ2NvZmZlZScpIHtcbiAgICByZXR1cm4gYCQke3ByaWNlLnRvRml4ZWQoMil9YDtcbiAgfVxuICByZXR1cm4gYCQke01hdGgucm91bmQocHJpY2UpfWA7XG59XG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTWFya2V0TWV0cmljcyhcbiAgbWFya2V0OiBNYXJrZXRUeXBlLFxuICBwcmljZTogbnVtYmVyLFxuICBkZW1hbmRTaGlmdDogbnVtYmVyLFxuICBzdXBwbHlTaGlmdDogbnVtYmVyLFxuICByZXNlcnZlQWN0aXZlOiBib29sZWFuXG4pOiBNYXJrZXRNZXRyaWNzIHtcbiAgY29uc3QgY2ZnID0gTUFSS0VUX0NPTkZJR1ttYXJrZXRdO1xuICBjb25zdCBwID0gY2xhbXAocHJpY2UsIGNmZy5taW5QcmljZSwgY2ZnLm1heFByaWNlKTtcbiAgY29uc3QgcWQgPSBjbGFtcCgxMDAgLSBjZmcuc2xvcGUgKiBwICsgZGVtYW5kU2hpZnQsIDAsIDEwMCk7XG4gIGNvbnN0IHFzID0gY2xhbXAoY2ZnLnNsb3BlICogcCArIHN1cHBseVNoaWZ0LCAwLCAxMDApO1xuXG4gIC8vIEVxdWlsaWJyaXVtOiAxMDAgLSBzbG9wZSpQKiArIGRTaGlmdCA9IHNsb3BlKlAqICsgc1NoaWZ0XG4gIGNvbnN0IHJhd0VxUHJpY2UgPSAoMTAwICsgZGVtYW5kU2hpZnQgLSBzdXBwbHlTaGlmdCkgLyAoMiAqIGNmZy5zbG9wZSk7XG4gIGNvbnN0IGVxUHJpY2UgPSBjbGFtcChcbiAgICBNYXRoLnJvdW5kKHJhd0VxUHJpY2UgLyBjZmcuc3RlcFByaWNlKSAqIGNmZy5zdGVwUHJpY2UsXG4gICAgY2ZnLm1pblByaWNlLFxuICAgIGNmZy5tYXhQcmljZVxuICApO1xuICBjb25zdCBlcVF0eSA9IGNsYW1wKDUwICsgKGRlbWFuZFNoaWZ0ICsgc3VwcGx5U2hpZnQpIC8gMiwgMCwgMTAwKTtcblxuICBjb25zdCBleGNlc3MgPSBxcyAtIHFkO1xuICAvLyBCYXNlIHRvbGVyYW5jZSBpcyA1IHVuaXRzICh+JDAuMjUgZm9yIGNvZmZlZSwgfiQxMi41MCBmb3IgYmlrZXMpOyBCdWZmZXIgUmVzZXJ2ZSB3aWRlbnMgdG8gMTUgdW5pdHNcbiAgY29uc3QgdG9sZXJhbmNlID0gcmVzZXJ2ZUFjdGl2ZSA/IDE1IDogNTtcblxuICBsZXQgc3RhdHVzOiAnc3VycGx1cycgfCAnc2hvcnRhZ2UnIHwgJ2VxdWlsaWJyaXVtJyA9ICdlcXVpbGlicml1bSc7XG4gIGlmIChleGNlc3MgPiB0b2xlcmFuY2UpIHN0YXR1cyA9ICdzdXJwbHVzJztcbiAgZWxzZSBpZiAoZXhjZXNzIDwgLXRvbGVyYW5jZSkgc3RhdHVzID0gJ3Nob3J0YWdlJztcblxuICByZXR1cm4ge1xuICAgIHByaWNlOiBwLFxuICAgIG1pblByaWNlOiBjZmcubWluUHJpY2UsXG4gICAgbWF4UHJpY2U6IGNmZy5tYXhQcmljZSxcbiAgICBzdGVwUHJpY2U6IGNmZy5zdGVwUHJpY2UsXG4gICAgYmFzZVByaWNlOiBjZmcuYmFzZVByaWNlLFxuICAgIHFkOiBNYXRoLnJvdW5kKHFkKSxcbiAgICBxczogTWF0aC5yb3VuZChxcyksXG4gICAgZXFQcmljZSxcbiAgICBlcVF0eTogTWF0aC5yb3VuZChlcVF0eSksXG4gICAgZXhjZXNzOiBNYXRoLnJvdW5kKGV4Y2VzcyksXG4gICAgdG9sZXJhbmNlLFxuICAgIHN0YXR1cyxcbiAgICB0cmFuc2FjdGVkUXR5OiBNYXRoLnJvdW5kKE1hdGgubWluKHFkLCBxcykpLFxuICB9O1xufVxuIiwgImltcG9ydCB7IE1BUktFVF9DT05GSUcsIGZvcm1hdFByaWNlIH0gZnJvbSAnLi9yb3VuZHMnO1xuaW1wb3J0IHsgTWFya2V0TWV0cmljcywgTWFya2V0VHlwZSwgUm91bmRQaGFzZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdyYXBoUmVuZGVyU3RhdGUge1xuICBtYXJrZXQ6IE1hcmtldFR5cGU7XG4gIHBoYXNlOiBSb3VuZFBoYXNlO1xuICB0YXJnZXREZW1hbmRTaGlmdDogbnVtYmVyO1xuICB0YXJnZXRTdXBwbHlTaGlmdDogbnVtYmVyO1xuICBtZXRyaWNzOiBNYXJrZXRNZXRyaWNzO1xuICB0aW1lU2VjOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTdXBwbHlEZW1hbmRHcmFwaCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBhbmltRGVtYW5kU2hpZnQgPSAwO1xuICBwcml2YXRlIGFuaW1TdXBwbHlTaGlmdCA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUgZm9yIFN1cHBseSAmIERlbWFuZCBncmFwaCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICB9XG5cbiAgcmVzZXRBbmltYXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5hbmltRGVtYW5kU2hpZnQgPSAwO1xuICAgIHRoaXMuYW5pbVN1cHBseVNoaWZ0ID0gMDtcbiAgfVxuXG4gIHN0ZXBBbmREcmF3KHN0YXRlOiBHcmFwaFJlbmRlclN0YXRlLCBkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoIDwgMTAgfHwgcmVjdC5oZWlnaHQgPCAxMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgdGFyZ2V0VyA9IE1hdGgucm91bmQocmVjdC53aWR0aCAqIGRwcik7XG4gICAgY29uc3QgdGFyZ2V0SCA9IE1hdGgucm91bmQocmVjdC5oZWlnaHQgKiBkcHIpO1xuICAgIGlmICh0aGlzLmNhbnZhcy53aWR0aCAhPT0gdGFyZ2V0VyB8fCB0aGlzLmNhbnZhcy5oZWlnaHQgIT09IHRhcmdldEgpIHtcbiAgICAgIHRoaXMuY2FudmFzLndpZHRoID0gdGFyZ2V0VztcbiAgICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IHRhcmdldEg7XG4gICAgfVxuXG4gICAgLy8gU21vb3RobHkgaW50ZXJwb2xhdGUgY3VydmUgc2hpZnRzIG9uY2UgZGlhZ25vc2VkXG4gICAgY29uc3QgZ29hbEQgPSBzdGF0ZS5waGFzZSA9PT0gJ2RpYWdub3NlJyA/IDAgOiBzdGF0ZS50YXJnZXREZW1hbmRTaGlmdDtcbiAgICBjb25zdCBnb2FsUyA9IHN0YXRlLnBoYXNlID09PSAnZGlhZ25vc2UnID8gMCA6IHN0YXRlLnRhcmdldFN1cHBseVNoaWZ0O1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLCBkdFNlYyAqIDYuNSk7XG4gICAgdGhpcy5hbmltRGVtYW5kU2hpZnQgKz0gKGdvYWxEIC0gdGhpcy5hbmltRGVtYW5kU2hpZnQpICogcmF0ZTtcbiAgICB0aGlzLmFuaW1TdXBwbHlTaGlmdCArPSAoZ29hbFMgLSB0aGlzLmFuaW1TdXBwbHlTaGlmdCkgKiByYXRlO1xuXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUoZHByLCBkcHIpO1xuXG4gICAgY29uc3QgdyA9IHJlY3Qud2lkdGg7XG4gICAgY29uc3QgaCA9IHJlY3QuaGVpZ2h0O1xuICAgIGNvbnN0IHBhZEwgPSA1MDtcbiAgICBjb25zdCBwYWRSID0gMTg7XG4gICAgY29uc3QgcGFkVCA9IDIyO1xuICAgIGNvbnN0IHBhZEIgPSAzMDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDQwLCB3IC0gcGFkTCAtIHBhZFIpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoNDAsIGggLSBwYWRUIC0gcGFkQik7XG5cbiAgICBjb25zdCBjZmcgPSBNQVJLRVRfQ09ORklHW3N0YXRlLm1hcmtldF07XG4gICAgY29uc3QgcVRvWCA9IChxOiBudW1iZXIpID0+IHBhZEwgKyAocSAvIDEwMCkgKiBwbG90VztcbiAgICBjb25zdCBwVG9ZID0gKHA6IG51bWJlcikgPT5cbiAgICAgIHBhZFQgKyBwbG90SCAtICgocCAtIGNmZy5taW5QcmljZSkgLyAoY2ZnLm1heFByaWNlIC0gY2ZnLm1pblByaWNlKSkgKiBwbG90SDtcblxuICAgIC8vIEJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxNzEyMGUnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNDcsIDIzMiwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDQ7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSBwYWRMICsgKHBsb3RXICogaSkgLyA0O1xuICAgICAgY29uc3QgZ3kgPSBwYWRUICsgKHBsb3RIICogaSkgLyA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgcGFkVCk7XG4gICAgICBjdHgubGluZVRvKGd4LCBwYWRUICsgcGxvdEgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIGd5KTtcbiAgICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ2xpcCBjdXJ2ZXMgdG8gcGxvdCBhcmVhXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QocGFkTCwgcGFkVCwgcGxvdFcsIHBsb3RIKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgZHJhd0N1cnZlID0gKFxuICAgICAgaXNTdXBwbHk6IGJvb2xlYW4sXG4gICAgICBzaGlmdDogbnVtYmVyLFxuICAgICAgY29sb3I6IHN0cmluZyxcbiAgICAgIGRhc2hlZDogYm9vbGVhbixcbiAgICAgIGdsb3c6IGJvb2xlYW5cbiAgICApID0+IHtcbiAgICAgIGNvbnN0IHBMb3cgPSBjZmcubWluUHJpY2U7XG4gICAgICBjb25zdCBwSGlnaCA9IGNmZy5tYXhQcmljZTtcbiAgICAgIGNvbnN0IHFBdExvdyA9IGlzU3VwcGx5ID8gY2ZnLnNsb3BlICogcExvdyArIHNoaWZ0IDogMTAwIC0gY2ZnLnNsb3BlICogcExvdyArIHNoaWZ0O1xuICAgICAgY29uc3QgcUF0SGlnaCA9IGlzU3VwcGx5ID8gY2ZnLnNsb3BlICogcEhpZ2ggKyBzaGlmdCA6IDEwMCAtIGNmZy5zbG9wZSAqIHBIaWdoICsgc2hpZnQ7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBkYXNoZWQgPyAxLjggOiAzLjI7XG4gICAgICBpZiAoZGFzaGVkKSBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgIGlmIChnbG93KSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgfVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhxVG9YKHFBdExvdyksIHBUb1kocExvdykpO1xuICAgICAgY3R4LmxpbmVUbyhxVG9YKHFBdEhpZ2gpLCBwVG9ZKHBIaWdoKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH07XG5cbiAgICAvLyBCYXNlbGluZSBnaG9zdCBjdXJ2ZXMgaWYgc2hpZnRlZFxuICAgIGlmIChNYXRoLmFicyh0aGlzLmFuaW1TdXBwbHlTaGlmdCkgPiAxKSB7XG4gICAgICBkcmF3Q3VydmUodHJ1ZSwgMCwgJ3JnYmEoNzgsIDIyNywgMjE1LCAwLjM1KScsIHRydWUsIGZhbHNlKTtcbiAgICB9XG4gICAgaWYgKE1hdGguYWJzKHRoaXMuYW5pbURlbWFuZFNoaWZ0KSA+IDEpIHtcbiAgICAgIGRyYXdDdXJ2ZShmYWxzZSwgMCwgJ3JnYmEoMjU1LCAxMzQsIDEwNywgMC4zNSknLCB0cnVlLCBmYWxzZSk7XG4gICAgfVxuXG4gICAgLy8gU2hhZGVkIFN1cnBsdXMgLyBTaG9ydGFnZSB3ZWRnZSBpbiBwcmljZSBwaGFzZVxuICAgIGlmIChzdGF0ZS5waGFzZSAhPT0gJ2RpYWdub3NlJykge1xuICAgICAgY29uc3QgeyBwcmljZSwgcWQsIHFzLCBlcVByaWNlLCBlcVF0eSwgc3RhdHVzIH0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgICAgaWYgKHN0YXR1cyAhPT0gJ2VxdWlsaWJyaXVtJykge1xuICAgICAgICBjb25zdCB5UCA9IHBUb1kocHJpY2UpO1xuICAgICAgICBjb25zdCB5RXEgPSBwVG9ZKGVxUHJpY2UpO1xuICAgICAgICBjb25zdCB4RXEgPSBxVG9YKGVxUXR5KTtcbiAgICAgICAgY29uc3QgeEQgPSBxVG9YKHFkKTtcbiAgICAgICAgY29uc3QgeFMgPSBxVG9YKHFzKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgICAgICBzdGF0dXMgPT09ICdzdXJwbHVzJyA/ICdyZ2JhKDI0MiwgMTY5LCA1OSwgMC4yOCknIDogJ3JnYmEoMjI5LCA5MSwgNjYsIDAuMjgpJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHhFcSwgeUVxKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4RCwgeVApO1xuICAgICAgICBjdHgubGluZVRvKHhTLCB5UCk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICAvLyBIb3Jpem9udGFsIGdhcCBiYXIgc2hvd2luZyBTdXJwbHVzL1Nob3J0YWdlIHdpZHRoXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXR1cyA9PT0gJ3N1cnBsdXMnID8gJyNmZmQxNjYnIDogJyNmZjdiNjMnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHhELCB5UCk7XG4gICAgICAgIGN0eC5saW5lVG8oeFMsIHlQKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIExhYmVsIGluc2lkZSBvciBuZWFyIGdhcFxuICAgICAgICBjb25zdCBtaWRYID0gKHhEICsgeFMpICogMC41O1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0YXR1cyA9PT0gJ3N1cnBsdXMnID8gJyNmZmUwOGEnIDogJyNmZmIzYTMnO1xuICAgICAgICBjdHguZmlsbFRleHQoXG4gICAgICAgICAgc3RhdHVzID09PSAnc3VycGx1cycgPyAnU1VSUExVUycgOiAnU0hPUlRBR0UnLFxuICAgICAgICAgIE1hdGgubWF4KHBhZEwgKyAzNiwgTWF0aC5taW4ocGFkTCArIHBsb3RXIC0gMzYsIG1pZFgpKSxcbiAgICAgICAgICBzdGF0dXMgPT09ICdzdXJwbHVzJyA/IHlQIC0gNyA6IHlQICsgMTVcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgZ2xvd2luZyBTdXBwbHkgKFMpIGFuZCBEZW1hbmQgKEQpIGN1cnZlc1xuICAgIGRyYXdDdXJ2ZSh0cnVlLCB0aGlzLmFuaW1TdXBwbHlTaGlmdCwgJyMzNGQxYzYnLCBmYWxzZSwgdHJ1ZSk7XG4gICAgZHJhd0N1cnZlKGZhbHNlLCB0aGlzLmFuaW1EZW1hbmRTaGlmdCwgJyNmZjczNTcnLCBmYWxzZSwgdHJ1ZSk7XG5cbiAgICAvLyBDdXJyZW50IGhvcml6b250YWwgUHJpY2UgTGluZVxuICAgIGNvbnN0IGN1clkgPSBwVG9ZKHN0YXRlLm1ldHJpY3MucHJpY2UpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgIHN0YXRlLm1ldHJpY3Muc3RhdHVzID09PSAnZXF1aWxpYnJpdW0nICYmIHN0YXRlLnBoYXNlICE9PSAnZGlhZ25vc2UnXG4gICAgICAgID8gJyM0MmU4OTQnXG4gICAgICAgIDogJyNmZmQxNjYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIGN1clkpO1xuICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCBjdXJZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEVxdWlsaWJyaXVtIGludGVyc2VjdGlvbiBkb3QgKFAqLCBRKilcbiAgICBjb25zdCBjdXJFcVByaWNlID1cbiAgICAgICgxMDAgKyB0aGlzLmFuaW1EZW1hbmRTaGlmdCAtIHRoaXMuYW5pbVN1cHBseVNoaWZ0KSAvICgyICogY2ZnLnNsb3BlKTtcbiAgICBjb25zdCBjdXJFcVF0eSA9IDUwICsgKHRoaXMuYW5pbURlbWFuZFNoaWZ0ICsgdGhpcy5hbmltU3VwcGx5U2hpZnQpIC8gMjtcbiAgICBjb25zdCBlcVggPSBxVG9YKGN1ckVxUXR5KTtcbiAgICBjb25zdCBlcVkgPSBwVG9ZKGN1ckVxUHJpY2UpO1xuXG4gICAgY29uc3QgcHVsc2UgPSAxICsgMC4yMiAqIE1hdGguc2luKHN0YXRlLnRpbWVTZWMgKiA1LjIpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICBzdGF0ZS5tZXRyaWNzLnN0YXR1cyA9PT0gJ2VxdWlsaWJyaXVtJyAmJiBzdGF0ZS5waGFzZSAhPT0gJ2RpYWdub3NlJ1xuICAgICAgICA/ICdyZ2JhKDY2LCAyMzIsIDE0OCwgMC4zNSknXG4gICAgICAgIDogJ3JnYmEoMjU1LCAyMDksIDEwMiwgMC4yNSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGVxWCwgZXFZLCA5ICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICBzdGF0ZS5tZXRyaWNzLnN0YXR1cyA9PT0gJ2VxdWlsaWJyaXVtJyAmJiBzdGF0ZS5waGFzZSAhPT0gJ2RpYWdub3NlJ1xuICAgICAgICA/ICcjNDJlODk0J1xuICAgICAgICA6ICcjZmZkMTY2JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhlcVgsIGVxWSwgNC44LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzE3MTIwZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEN1cnZlIGJhZGdlcyBTIC8gRFxuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzRlZTNkNyc7XG4gICAgY29uc3Qgc1RvcFEgPSBNYXRoLm1pbig5MiwgTWF0aC5tYXgoOCwgY2ZnLnNsb3BlICogKGNmZy5tYXhQcmljZSAqIDAuOSkgKyB0aGlzLmFuaW1TdXBwbHlTaGlmdCkpO1xuICAgIGN0eC5maWxsVGV4dChNYXRoLmFicyh0aGlzLmFuaW1TdXBwbHlTaGlmdCkgPiAyID8gJ1NcdTIwODInIDogJ1MnLCBxVG9YKHNUb3BRKSAtIDEwLCBwYWRUICsgMTQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmY4NjZiJztcbiAgICBjb25zdCBkQm90USA9IE1hdGgubWluKDkyLCBNYXRoLm1heCg4LCAxMDAgLSBjZmcuc2xvcGUgKiAoY2ZnLm1pblByaWNlICogMS40KSArIHRoaXMuYW5pbURlbWFuZFNoaWZ0KSk7XG4gICAgY3R4LmZpbGxUZXh0KE1hdGguYWJzKHRoaXMuYW5pbURlbWFuZFNoaWZ0KSA+IDIgPyAnRFx1MjA4MicgOiAnRCcsIHFUb1goZEJvdFEpIC0gMTAsIHBhZFQgKyBwbG90SCAtIDgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTsgLy8gZW5kIGNsaXBcblxuICAgIC8vIEF4ZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI0NywgMjMyLCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGFkTCwgcGFkVCk7XG4gICAgY3R4LmxpbmVUbyhwYWRMLCBwYWRUICsgcGxvdEgpO1xuICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCBwYWRUICsgcGxvdEgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFktYXhpcyBQcmljZSB0aWNrc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Q5YzNhMyc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjb25zdCBwTWlkID0gKGNmZy5taW5QcmljZSArIGNmZy5tYXhQcmljZSkgLyAyO1xuICAgIGN0eC5maWxsVGV4dChmb3JtYXRQcmljZShzdGF0ZS5tYXJrZXQsIGNmZy5tYXhQcmljZSksIHBhZEwgLSA2LCBwYWRUICsgNCk7XG4gICAgY3R4LmZpbGxUZXh0KGZvcm1hdFByaWNlKHN0YXRlLm1hcmtldCwgcE1pZCksIHBhZEwgLSA2LCBwYWRUICsgcGxvdEggLyAyKTtcbiAgICBjdHguZmlsbFRleHQoZm9ybWF0UHJpY2Uoc3RhdGUubWFya2V0LCBjZmcubWluUHJpY2UpLCBwYWRMIC0gNiwgcGFkVCArIHBsb3RIIC0gMik7XG5cbiAgICAvLyBYLWF4aXMgUXVhbnRpdHkgdGlja3MgJiBsYWJlbFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KCcwJywgcGFkTCwgcGFkVCArIHBsb3RIICsgNik7XG4gICAgY3R4LmZpbGxUZXh0KCc1MCcsIHBhZEwgKyBwbG90VyAvIDIsIHBhZFQgKyBwbG90SCArIDYpO1xuICAgIGN0eC5maWxsVGV4dCgnMTAwJywgcGFkTCArIHBsb3RXIC0gNCwgcGFkVCArIHBsb3RIICsgNik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmQxNjYnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoYFF1YW50aXR5ICgke2NmZy51bml0fSlgLCBwYWRMICsgcGxvdFcgLyAyLCBwYWRUICsgcGxvdEggKyAxNik7XG5cbiAgICAvLyBQcmljZSBsYWJlbCByb3RhdGVkIG9uIGxlZnQ/IEtlZXAgY29tcGFjdCB0b3AtbGVmdCAnUCdcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnUHJpY2UnLCA1LCA0KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBNYXJrZXRUeXBlLCBSb3VuZFBoYXNlLCBTY3JlZW5TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFNob3BwZXJBY3RvciB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgYnViYmxlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYnViYmxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGZyYW1lSW5kZXg6IG51bWJlcjtcbiAgYmFzZVg6IG51bWJlcjtcbiAgYmFzZVk6IG51bWJlcjtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHBoYXNlT2Zmc2V0OiBudW1iZXI7XG4gIHN0YXRlOiAnc3Ryb2xsJyB8ICdxdWV1ZScgfCAnbGVhdmUnO1xuICBidWJibGVUaW1lcjogbnVtYmVyO1xuICBidWJibGVNc2c6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIENvbmZldHRpUGllY2Uge1xuICByZWN0OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB2cjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWFya2V0VmlzdWFsU3RhdGUge1xuICBzY3JlZW46IFNjcmVlblN0YXRlO1xuICBtYXJrZXQ6IE1hcmtldFR5cGU7XG4gIHBoYXNlOiBSb3VuZFBoYXNlO1xuICBzdGF0dXM6ICdzdXJwbHVzJyB8ICdzaG9ydGFnZScgfCAnZXF1aWxpYnJpdW0nO1xuICBleGNlc3M6IG51bWJlcjsgLy8gPjAgc3VycGx1cywgPDAgc2hvcnRhZ2Vcbn1cblxuY29uc3QgU0hPUlRBR0VfUVVJUFNfQ09GRkVFID0gWydTb2xkIG91dCEnLCAnTmVlZCBjb2ZmZWUhJywgJ0xvbmcgbGluZSEnLCAnT3V0IG9mIGJlYW5zPyddO1xuY29uc3QgU0hPUlRBR0VfUVVJUFNfQklLRSA9IFsnU29sZCBvdXQhJywgJ05lZWQgYSBiaWtlIScsICdIdWdlIHdhaXQhJywgJ05vIGJpa2VzIGxlZnQhJ107XG5jb25zdCBTVVJQTFVTX1FVSVBTID0gWydUb28gcHJpY2V5IScsICdNYXliZSBsYXRlci4uLicsICdUb28gaGlnaCEnXTtcblxuZXhwb3J0IGNsYXNzIE1hcmtldFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzcG90bGlnaHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29mZmVlU3RhbGwhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmlrZVN0YWxsITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFuYWx5c3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIHN0YWxsVGFnQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhbGxUYWdUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBjcmF0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgc2hvcHBlcnM6IFNob3BwZXJBY3RvcltdID0gW107XG4gIHByaXZhdGUgY29uZmV0dGk6IENvbmZldHRpUGllY2VbXSA9IFtdO1xuICBwcml2YXRlIHBvcFRleHRzOiB7IG9iajogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7IHZ5OiBudW1iZXI7IGxpZmU6IG51bWJlciB9W10gPSBbXTtcblxuICBwcml2YXRlIHZpc3VhbFN0YXRlOiBNYXJrZXRWaXN1YWxTdGF0ZSA9IHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgbWFya2V0OiAnY29mZmVlJyxcbiAgICBwaGFzZTogJ2RpYWdub3NlJyxcbiAgICBzdGF0dXM6ICdlcXVpbGlicml1bScsXG4gICAgZXhjZXNzOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgc3RhZ2VDZW50ZXJYID0gNDAwO1xuICBwcml2YXRlIGdyb3VuZFkgPSA1MDA7XG4gIHByaXZhdGUgc3RhZ2VTY2FsZSA9IDE7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgbGFzdENyYXRlQ291bnQgPSAwO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25DcmF0ZVRodWQ/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUXVldWVBbGVydD86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdNYXJrZXRTY2VuZScgfSk7XG4gIH1cblxuICBzZXRBdWRpb0NhbGxiYWNrcyhvbkNyYXRlVGh1ZDogKCkgPT4gdm9pZCwgb25RdWV1ZUFsZXJ0OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vbkNyYXRlVGh1ZCA9IG9uQ3JhdGVUaHVkO1xuICAgIHRoaXMub25RdWV1ZUFsZXJ0ID0gb25RdWV1ZUFsZXJ0O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hcmtldF9wbGF6YScsICdhc3NldHMvYmFja2dyb3VuZHMvbWFya2V0X3BsYXphLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29mZmVlX3N0YWxsJywgJ2Fzc2V0cy9zcHJpdGVzL2NvZmZlZV9zdGFsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Jpa2Vfc3RhbGwnLCAnYXNzZXRzL3Nwcml0ZXMvYmlrZV9zdGFsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvZmZlZV9jcmF0ZScsICdhc3NldHMvc3ByaXRlcy9jb2ZmZWVfY3JhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiaWtlX2NyYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL2Jpa2VfY3JhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdtYXJrZXRfcGVvcGxlJywgJ2Fzc2V0cy9zcHJpdGVzL21hcmtldF9wZW9wbGVfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDUxMixcbiAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgfSk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jcmF0ZXMgPSBbXTtcbiAgICB0aGlzLnNob3BwZXJzID0gW107XG4gICAgdGhpcy5jb25mZXR0aSA9IFtdO1xuICAgIHRoaXMucG9wVGV4dHMgPSBbXTtcbiAgICB0aGlzLmxhc3RDcmF0ZUNvdW50ID0gMDtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuXG4gICAgLy8gRnVsbC1ibGVlZCBiYWNrZ3JvdW5kXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdtYXJrZXRfcGxhemEnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gV2FybSBnb2xkZW4gc3BvdGxpZ2h0IHVuZGVyIHRoZSBhY3RpdmUgc3RhbGxcbiAgICB0aGlzLnNwb3RsaWdodCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBCb3RoIHJlZ2lvbmFsIHN0YWxscyB2aXNpYmxlIGluIHRoZSBidXN0bGluZyBwbGF6YVxuICAgIHRoaXMuY29mZmVlU3RhbGwgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29mZmVlX3N0YWxsJykuc2V0T3JpZ2luKDAuNSwgMC45Nikuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5iaWtlU3RhbGwgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmlrZV9zdGFsbCcpLnNldE9yaWdpbigwLjUsIDAuOTYpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gQWN0aXZlIG1hcmtldCBiYW5uZXIgdGFnIGFib3ZlIGFjdGl2ZSBzdGFsbFxuICAgIHRoaXMuc3RhbGxUYWdCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuc3RhbGxUYWdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdBQ1RJVkU6IENPRkZFRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjdlOCcsXG4gICAgICAgIHN0cm9rZTogJyMyYjFkMTQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTMpO1xuXG4gICAgLy8gUmVnaW9uYWwgTWFya2V0IEFuYWx5c3QgKGZyYW1lIDMpXG4gICAgdGhpcy5hbmFseXN0ID0gdGhpcy5hZGRcbiAgICAgIC5zcHJpdGUoMCwgMCwgJ21hcmtldF9wZW9wbGUnLCAzKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuOTYpXG4gICAgICAuc2V0RGVwdGgoMTEpO1xuXG4gICAgLy8gU3Bhd24gMTAgcmV1c2FibGUgc2hvcHBlciBhY3RvcnMgKGZyYW1lcyAwLCAxLCAyKVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTA7IGkrKykge1xuICAgICAgY29uc3QgZnJhbWVJbmRleCA9IGkgJSAzO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLnNwcml0ZSgwLCAwLCAnbWFya2V0X3Blb3BsZScsIGZyYW1lSW5kZXgpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk2KVxuICAgICAgICAuc2V0RGVwdGgoNyArIChpICUgMykpO1xuICAgICAgY29uc3QgYnViYmxlQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGNvbnN0IGJ1YmJsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyMyYjFkMTQnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE2KVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIHRoaXMuc2hvcHBlcnMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYnViYmxlQmcsXG4gICAgICAgIGJ1YmJsZVRleHQsXG4gICAgICAgIGZyYW1lSW5kZXgsXG4gICAgICAgIGJhc2VYOiAwLFxuICAgICAgICBiYXNlWTogMCxcbiAgICAgICAgdGFyZ2V0WDogMCxcbiAgICAgICAgdGFyZ2V0WTogMCxcbiAgICAgICAgcGhhc2VPZmZzZXQ6IGkgKiAxLjE3LFxuICAgICAgICBzdGF0ZTogJ3N0cm9sbCcsXG4gICAgICAgIGJ1YmJsZVRpbWVyOiAwLFxuICAgICAgICBidWJibGVNc2c6ICcnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gSW5pdGlhbCBsYXlvdXQgKyByZXNpemUgbGlzdGVuZXJcbiAgICB0aGlzLmxheW91dE1hcmtldCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dE1hcmtldChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc2V0VmlzdWFsU3RhdGUobmV4dDogTWFya2V0VmlzdWFsU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBtYXJrZXRDaGFuZ2VkID0gbmV4dC5tYXJrZXQgIT09IHRoaXMudmlzdWFsU3RhdGUubWFya2V0O1xuICAgIGNvbnN0IHNjcmVlbkNoYW5nZWQgPSBuZXh0LnNjcmVlbiAhPT0gdGhpcy52aXN1YWxTdGF0ZS5zY3JlZW47XG4gICAgY29uc3QgcHJldlN0YXR1cyA9IHRoaXMudmlzdWFsU3RhdGUuc3RhdHVzO1xuICAgIHRoaXMudmlzdWFsU3RhdGUgPSB7IC4uLm5leHQgfTtcblxuICAgIGlmICghdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSByZXR1cm47XG5cbiAgICBpZiAoc2NyZWVuQ2hhbmdlZCB8fCBtYXJrZXRDaGFuZ2VkKSB7XG4gICAgICB0aGlzLmxheW91dE1hcmtldCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQ3JhdGVzKCk7XG4gICAgdGhpcy5zeW5jU2hvcHBlclRhcmdldHMocHJldlN0YXR1cyAhPT0gbmV4dC5zdGF0dXMgJiYgbmV4dC5zdGF0dXMgPT09ICdzaG9ydGFnZScpO1xuICB9XG5cbiAgdHJpZ2dlckVxdWlsaWJyaXVtQ2VsZWJyYXRpb24oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lLmlzQWN0aXZlKCkpIHJldHVybjtcblxuICAgIC8vIENsZWFyIHN1cnBsdXMgY3JhdGVzIHNtb290aGx5XG4gICAgdGhpcy5jbGVhckFsbENyYXRlcygpO1xuXG4gICAgLy8gQW5hbHlzdCBjaGVlcnMhXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuYW5hbHlzdCxcbiAgICAgIHk6IHRoaXMuYW5hbHlzdC55IC0gMjYgKiB0aGlzLnN0YWdlU2NhbGUsXG4gICAgICBkdXJhdGlvbjogMjAwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIHJlcGVhdDogMixcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgLy8gR29sZGVuIGNvbmZldHRpIGJ1cnN0IGFjcm9zcyB0aGUgbWFya2V0IHBsYXphXG4gICAgY29uc3QgY29sb3JzID0gWzB4ZmZkMTY2LCAweGYyYTkzYiwgMHgzNGQxYzYsIDB4ZmY3MzU3LCAweDQyZTg5NCwgMHhmZmY3ZThdO1xuICAgIGNvbnN0IG9yaWdpblggPSB0aGlzLmdldEFjdGl2ZVN0YWxsKCkueDtcbiAgICBjb25zdCBvcmlnaW5ZID0gdGhpcy5nZXRBY3RpdmVTdGFsbCgpLnkgLSAxMjAgKiB0aGlzLnN0YWdlU2NhbGU7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC1NYXRoLlBJICogMC45MiwgLU1hdGguUEkgKiAwLjA4KTtcbiAgICAgIGNvbnN0IHNwZWVkID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDE0MCwgMzkwKSAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmFkZFxuICAgICAgICAucmVjdGFuZ2xlKFxuICAgICAgICAgIG9yaWdpblggKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTI1LCAyNSksXG4gICAgICAgICAgb3JpZ2luWSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDcsIDEyKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDUsIDkpLFxuICAgICAgICAgIGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF1cbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoMjUpO1xuICAgICAgdGhpcy5jb25mZXR0aS5wdXNoKHtcbiAgICAgICAgcmVjdCxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZyOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTcsIDcpLFxuICAgICAgICBsaWZlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS4xLCAyLjApLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgY2VsZWJyYXRvcnkgY2FsbG91dFxuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQob3JpZ2luWCwgb3JpZ2luWSAtIDI0ICogdGhpcy5zdGFnZVNjYWxlLCAnRVFVSUxJQlJJVU0gQ0xFQVJFRCEnLCAnIzQyZTg5NCcpO1xuICB9XG5cbiAgdHJpZ2dlclRvb2xTcGFya2xlKGxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICB0aGlzLmFuYWx5c3QueCxcbiAgICAgIHRoaXMuYW5hbHlzdC55IC0gMTE1ICogdGhpcy5zdGFnZVNjYWxlLFxuICAgICAgbGFiZWwsXG4gICAgICAnIzRlZTNkNydcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3Qgb2JqID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBgJHtNYXRoLnJvdW5kKDIyICogTWF0aC5tYXgoMC43NSwgdGhpcy5zdGFnZVNjYWxlKSl9cHhgLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzJiMWQxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyOCk7XG4gICAgdGhpcy5wb3BUZXh0cy5wdXNoKHsgb2JqLCB2eTogLTU4LCBsaWZlOiAxLjUgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVN0YWxsKCk6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB7XG4gICAgcmV0dXJuIHRoaXMudmlzdWFsU3RhdGUubWFya2V0ID09PSAnY29mZmVlJyA/IHRoaXMuY29mZmVlU3RhbGwgOiB0aGlzLmJpa2VTdGFsbDtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0TWFya2V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBmdWxsIHZpZXdwb3J0IHdpdGggc3VubGl0IHBsYXphIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmcud2lkdGgsIGggLyB0aGlzLmJnLmhlaWdodCk7XG4gICAgdGhpcy5iZy5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIER1cmluZyBnYW1lcGxheSBvbiBsYW5kc2NhcGUvZGVza3RvcCwgY2VudGVyIHRoZSBtYXJrZXQgcGxhemEgaW4gdGhlIGxlZnQgNTYlXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICYmIHcgPCA3NjA7XG4gICAgaWYgKHRoaXMudmlzdWFsU3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIWlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IHBhbmVsRXN0ID0gTWF0aC5taW4oNDcwLCBNYXRoLm1heCgzMzAsIHcgKiAwLjQxKSk7XG4gICAgICBjb25zdCBmcmVlVyA9IE1hdGgubWF4KDI2MCwgdyAtIHBhbmVsRXN0IC0gMjApO1xuICAgICAgdGhpcy5zdGFnZUNlbnRlclggPSBmcmVlVyAqIDAuNTtcbiAgICAgIHRoaXMuZ3JvdW5kWSA9IGggKiAwLjc4O1xuICAgICAgdGhpcy5zdGFnZVNjYWxlID0gTWF0aC5taW4oZnJlZVcgLyA2NjAsIGggLyA2NDApO1xuICAgIH0gZWxzZSBpZiAodGhpcy52aXN1YWxTdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBpc1BvcnRyYWl0KSB7XG4gICAgICB0aGlzLnN0YWdlQ2VudGVyWCA9IHcgKiAwLjU7XG4gICAgICB0aGlzLmdyb3VuZFkgPSBoICogMC4zNDtcbiAgICAgIHRoaXMuc3RhZ2VTY2FsZSA9IE1hdGgubWluKHcgLyA1MjAsIGggLyA4MjApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBUaXRsZSAvIFN1bW1hcnk6IGZ1bGwgc2NlbmljIGZyYW1pbmdcbiAgICAgIHRoaXMuc3RhZ2VDZW50ZXJYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMuZ3JvdW5kWSA9IGggKiAwLjc4O1xuICAgICAgdGhpcy5zdGFnZVNjYWxlID0gTWF0aC5taW4odyAvIDEwMDAsIGggLyA2NDApO1xuICAgIH1cbiAgICB0aGlzLnN0YWdlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnN0YWdlU2NhbGUsIDAuNDUsIDEuMTUpO1xuXG4gICAgY29uc3Qgc3RhbGxHYXAgPSAxNTggKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgY29uc3Qgc3RhbGxZID0gdGhpcy5ncm91bmRZIC0gNDYgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgY29uc3QgYmFzZVN0YWxsU2NhbGUgPSAwLjU2ICogdGhpcy5zdGFnZVNjYWxlO1xuXG4gICAgY29uc3QgY29mZmVlQWN0aXZlID0gdGhpcy52aXN1YWxTdGF0ZS5tYXJrZXQgPT09ICdjb2ZmZWUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHRoaXMudmlzdWFsU3RhdGUuc2NyZWVuID09PSAncGxheWluZyc7XG5cbiAgICB0aGlzLmNvZmZlZVN0YWxsXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5zdGFnZUNlbnRlclggLSBzdGFsbEdhcCwgc3RhbGxZKVxuICAgICAgLnNldFNjYWxlKGJhc2VTdGFsbFNjYWxlICogKGlzUGxheWluZyA/IChjb2ZmZWVBY3RpdmUgPyAxLjA4IDogMC45KSA6IDEuMCkpXG4gICAgICAuc2V0QWxwaGEoaXNQbGF5aW5nICYmICFjb2ZmZWVBY3RpdmUgPyAwLjY1IDogMSk7XG5cbiAgICB0aGlzLmJpa2VTdGFsbFxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuc3RhZ2VDZW50ZXJYICsgc3RhbGxHYXAsIHN0YWxsWSlcbiAgICAgIC5zZXRTY2FsZShiYXNlU3RhbGxTY2FsZSAqIChpc1BsYXlpbmcgPyAoIWNvZmZlZUFjdGl2ZSA/IDEuMDggOiAwLjkpIDogMS4wKSlcbiAgICAgIC5zZXRBbHBoYShpc1BsYXlpbmcgJiYgY29mZmVlQWN0aXZlID8gMC42NSA6IDEpO1xuXG4gICAgLy8gQW5hbHlzdCBzdGFuZHMgYXQgYm90dG9tIGVkZ2Ugb2YgcGxhemFcbiAgICBjb25zdCBhbmFseXN0U2NhbGUgPSAwLjQ4ICogdGhpcy5zdGFnZVNjYWxlO1xuICAgIHRoaXMuYW5hbHlzdFxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuc3RhZ2VDZW50ZXJYLCB0aGlzLmdyb3VuZFkgKyA3MiAqIHRoaXMuc3RhZ2VTY2FsZSlcbiAgICAgIC5zZXRTY2FsZShhbmFseXN0U2NhbGUpO1xuXG4gICAgLy8gQWN0aXZlIHN0YWxsIHNwb3RsaWdodCAmIGJhbm5lclxuICAgIHRoaXMuc3BvdGxpZ2h0LmNsZWFyKCk7XG4gICAgaWYgKGlzUGxheWluZykge1xuICAgICAgY29uc3QgYWN0aXZlU3RhbGwgPSB0aGlzLmdldEFjdGl2ZVN0YWxsKCk7XG4gICAgICB0aGlzLnNwb3RsaWdodC5maWxsU3R5bGUoMHhmZmQxNjYsIDAuMjgpO1xuICAgICAgdGhpcy5zcG90bGlnaHQuZmlsbEVsbGlwc2UoXG4gICAgICAgIGFjdGl2ZVN0YWxsLngsXG4gICAgICAgIGFjdGl2ZVN0YWxsLnkgLSAxMCAqIHRoaXMuc3RhZ2VTY2FsZSxcbiAgICAgICAgMjQwICogdGhpcy5zdGFnZVNjYWxlLFxuICAgICAgICA2MiAqIHRoaXMuc3RhZ2VTY2FsZVxuICAgICAgKTtcbiAgICAgIHRoaXMuc3BvdGxpZ2h0LmxpbmVTdHlsZSgzLCAweGZmZDE2NiwgMC44NSk7XG4gICAgICB0aGlzLnNwb3RsaWdodC5zdHJva2VFbGxpcHNlKFxuICAgICAgICBhY3RpdmVTdGFsbC54LFxuICAgICAgICBhY3RpdmVTdGFsbC55IC0gMTAgKiB0aGlzLnN0YWdlU2NhbGUsXG4gICAgICAgIDI0MCAqIHRoaXMuc3RhZ2VTY2FsZSxcbiAgICAgICAgNjIgKiB0aGlzLnN0YWdlU2NhbGVcbiAgICAgICk7XG5cbiAgICAgIGNvbnN0IHRhZ1kgPSBhY3RpdmVTdGFsbC55IC0gMjE1ICogdGhpcy5zdGFnZVNjYWxlO1xuICAgICAgY29uc3QgbGFiZWwgPSBjb2ZmZWVBY3RpdmUgPyAnQ09GRkVFIFNUQUxMJyA6ICdCSUNZQ0xFIFNUQUxMJztcbiAgICAgIHRoaXMuc3RhbGxUYWdUZXh0XG4gICAgICAgIC5zZXRUZXh0KGxhYmVsKVxuICAgICAgICAuc2V0Rm9udFNpemUoYCR7TWF0aC5yb3VuZCgxNiAqIE1hdGgubWF4KDAuNzUsIHRoaXMuc3RhZ2VTY2FsZSkpfXB4YClcbiAgICAgICAgLnNldFBvc2l0aW9uKGFjdGl2ZVN0YWxsLngsIHRhZ1kpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgICBjb25zdCB0dyA9IHRoaXMuc3RhbGxUYWdUZXh0LndpZHRoICsgMjA7XG4gICAgICBjb25zdCB0aCA9IHRoaXMuc3RhbGxUYWdUZXh0LmhlaWdodCArIDEwO1xuICAgICAgdGhpcy5zdGFsbFRhZ0JnLmNsZWFyKCk7XG4gICAgICB0aGlzLnN0YWxsVGFnQmcuZmlsbFN0eWxlKGNvZmZlZUFjdGl2ZSA/IDB4MWQ4YTg0IDogMHhlNTViNDIsIDAuOTUpO1xuICAgICAgdGhpcy5zdGFsbFRhZ0JnLmZpbGxSb3VuZGVkUmVjdChhY3RpdmVTdGFsbC54IC0gdHcgLyAyLCB0YWdZIC0gdGggLyAyLCB0dywgdGgsIDEwKTtcbiAgICAgIHRoaXMuc3RhbGxUYWdCZy5saW5lU3R5bGUoMiwgMHhmZmQxNjYsIDEpO1xuICAgICAgdGhpcy5zdGFsbFRhZ0JnLnN0cm9rZVJvdW5kZWRSZWN0KGFjdGl2ZVN0YWxsLnggLSB0dyAvIDIsIHRhZ1kgLSB0aCAvIDIsIHR3LCB0aCwgMTApO1xuICAgICAgdGhpcy5zdGFsbFRhZ0JnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhbGxUYWdCZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuc3RhbGxUYWdUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIFJlLWFuY2hvciBzaG9wcGVycyAmIGNyYXRlcyB0byB1cGRhdGVkIGNvb3JkaW5hdGVzXG4gICAgdGhpcy5zeW5jQ3JhdGVzKCk7XG4gICAgdGhpcy5zeW5jU2hvcHBlclRhcmdldHMoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbENyYXRlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jcmF0ZXMpIHtcbiAgICAgIGMuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmNyYXRlcyA9IFtdO1xuICAgIHRoaXMubGFzdENyYXRlQ291bnQgPSAwO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ3JhdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dDcmF0ZXMgPVxuICAgICAgdGhpcy52aXN1YWxTdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgdGhpcy52aXN1YWxTdGF0ZS5waGFzZSAhPT0gJ2RpYWdub3NlJyAmJlxuICAgICAgdGhpcy52aXN1YWxTdGF0ZS5zdGF0dXMgPT09ICdzdXJwbHVzJztcblxuICAgIGNvbnN0IHRhcmdldENvdW50ID0gc2hvd0NyYXRlc1xuICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLmNlaWwodGhpcy52aXN1YWxTdGF0ZS5leGNlc3MgLyA0LjUpLCAxLCAxNSlcbiAgICAgIDogMDtcblxuICAgIGNvbnN0IGNyYXRlS2V5ID0gdGhpcy52aXN1YWxTdGF0ZS5tYXJrZXQgPT09ICdjb2ZmZWUnID8gJ2NvZmZlZV9jcmF0ZScgOiAnYmlrZV9jcmF0ZSc7XG4gICAgY29uc3QgYWN0aXZlU3RhbGwgPSB0aGlzLmdldEFjdGl2ZVN0YWxsKCk7XG4gICAgY29uc3Qgc2lkZURpciA9IHRoaXMudmlzdWFsU3RhdGUubWFya2V0ID09PSAnY29mZmVlJyA/IC0xIDogMTtcbiAgICBjb25zdCBjcmF0ZVNjYWxlID0gMC4yMyAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICBjb25zdCBjb2xTcGFjaW5nID0gNDIgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgY29uc3Qgcm93U3BhY2luZyA9IDMzICogdGhpcy5zdGFnZVNjYWxlO1xuICAgIGNvbnN0IHJhd0Jhc2VYID0gYWN0aXZlU3RhbGwueCArIHNpZGVEaXIgKiA5OCAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICBjb25zdCBiYXNlQ3JhdGVYID1cbiAgICAgIHNpZGVEaXIgPCAwXG4gICAgICAgID8gTWF0aC5tYXgoY29sU3BhY2luZyAqIDIuMiArIDI0LCByYXdCYXNlWClcbiAgICAgICAgOiByYXdCYXNlWDtcbiAgICBjb25zdCBiYXNlQ3JhdGVZID0gYWN0aXZlU3RhbGwueSArIDggKiB0aGlzLnN0YWdlU2NhbGU7XG5cbiAgICAvLyBJZiB0ZXh0dXJlIGNoYW5nZWQsIHJlYnVpbGRcbiAgICBpZiAodGhpcy5jcmF0ZXMubGVuZ3RoID4gMCAmJiB0aGlzLmNyYXRlc1swXS50ZXh0dXJlLmtleSAhPT0gY3JhdGVLZXkpIHtcbiAgICAgIHRoaXMuY2xlYXJBbGxDcmF0ZXMoKTtcbiAgICB9XG5cbiAgICAvLyBBZGQgbWlzc2luZyBjcmF0ZXMgd2l0aCBqdWljeSBkcm9wLWluIGJvdW5jZVxuICAgIHdoaWxlICh0aGlzLmNyYXRlcy5sZW5ndGggPCB0YXJnZXRDb3VudCkge1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5jcmF0ZXMubGVuZ3RoO1xuICAgICAgY29uc3QgY29sID0gaWR4ICUgMztcbiAgICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoaWR4IC8gMyk7XG4gICAgICBjb25zdCBjeCA9IGJhc2VDcmF0ZVggKyBzaWRlRGlyICogKGNvbCAqIGNvbFNwYWNpbmcgLSBjb2xTcGFjaW5nICogMC40KTtcbiAgICAgIGNvbnN0IGN5ID0gYmFzZUNyYXRlWSAtIHJvdyAqIHJvd1NwYWNpbmc7XG5cbiAgICAgIGNvbnN0IGNyYXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKGN4LCBjeSAtIDQ1ICogdGhpcy5zdGFnZVNjYWxlLCBjcmF0ZUtleSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuOTIpXG4gICAgICAgIC5zZXRTY2FsZShjcmF0ZVNjYWxlKVxuICAgICAgICAuc2V0RGVwdGgoNiArIHJvdyk7XG5cbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNyYXRlLFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgICAgZWFzZTogJ0JvdW5jZS5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jcmF0ZXMucHVzaChjcmF0ZSk7XG4gICAgfVxuXG4gICAgLy8gUmVtb3ZlIGV4Y2VzcyBjcmF0ZXMgY2xlYW5seVxuICAgIHdoaWxlICh0aGlzLmNyYXRlcy5sZW5ndGggPiB0YXJnZXRDb3VudCkge1xuICAgICAgY29uc3QgcG9wcGVkID0gdGhpcy5jcmF0ZXMucG9wKCk7XG4gICAgICBwb3BwZWQ/LmRlc3Ryb3koKTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIGV4aXN0aW5nIGNyYXRlcyBjbGVhbmx5IG9uIHJlc2l6ZVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5jcmF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSAzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpIC8gMyk7XG4gICAgICBjb25zdCBjeCA9IGJhc2VDcmF0ZVggKyBzaWRlRGlyICogKGNvbCAqIGNvbFNwYWNpbmcgLSBjb2xTcGFjaW5nICogMC40KTtcbiAgICAgIGNvbnN0IGN5ID0gYmFzZUNyYXRlWSAtIHJvdyAqIHJvd1NwYWNpbmc7XG4gICAgICB0aGlzLmNyYXRlc1tpXS5zZXRQb3NpdGlvbihjeCwgY3kpLnNldFNjYWxlKGNyYXRlU2NhbGUpLnNldERlcHRoKDYgKyByb3cpO1xuICAgIH1cblxuICAgIGlmICh0YXJnZXRDb3VudCA+IHRoaXMubGFzdENyYXRlQ291bnQgJiYgdGhpcy5vbkNyYXRlVGh1ZCkge1xuICAgICAgdGhpcy5vbkNyYXRlVGh1ZCgpO1xuICAgIH1cbiAgICB0aGlzLmxhc3RDcmF0ZUNvdW50ID0gdGFyZ2V0Q291bnQ7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTaG9wcGVyVGFyZ2V0cyhlbnRlcmVkU2hvcnRhZ2U6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVTdGFsbCA9IHRoaXMuZ2V0QWN0aXZlU3RhbGwoKTtcbiAgICBjb25zdCBpc1BsYXlpbmcgPSB0aGlzLnZpc3VhbFN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzU2hvcnRhZ2UgPVxuICAgICAgaXNQbGF5aW5nICYmIHRoaXMudmlzdWFsU3RhdGUucGhhc2UgIT09ICdkaWFnbm9zZScgJiYgdGhpcy52aXN1YWxTdGF0ZS5zdGF0dXMgPT09ICdzaG9ydGFnZSc7XG4gICAgY29uc3QgaXNTdXJwbHVzID1cbiAgICAgIGlzUGxheWluZyAmJiB0aGlzLnZpc3VhbFN0YXRlLnBoYXNlICE9PSAnZGlhZ25vc2UnICYmIHRoaXMudmlzdWFsU3RhdGUuc3RhdHVzID09PSAnc3VycGx1cyc7XG5cbiAgICBjb25zdCBxdWV1ZUNvdW50ID0gaXNTaG9ydGFnZVxuICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLmNlaWwoTWF0aC5hYnModGhpcy52aXN1YWxTdGF0ZS5leGNlc3MpIC8gNS41KSArIDIsIDMsIDkpXG4gICAgICA6IDA7XG5cbiAgICBpZiAoZW50ZXJlZFNob3J0YWdlICYmIHRoaXMub25RdWV1ZUFsZXJ0KSB7XG4gICAgICB0aGlzLm9uUXVldWVBbGVydCgpO1xuICAgIH1cblxuICAgIGNvbnN0IHNob3BwZXJTY2FsZSA9IDAuNDQgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgY29uc3QgcXVpcHMgPVxuICAgICAgdGhpcy52aXN1YWxTdGF0ZS5tYXJrZXQgPT09ICdjb2ZmZWUnID8gU0hPUlRBR0VfUVVJUFNfQ09GRkVFIDogU0hPUlRBR0VfUVVJUFNfQklLRTtcblxuICAgIHRoaXMuc2hvcHBlcnMuZm9yRWFjaCgoYWN0b3IsIGlkeCkgPT4ge1xuICAgICAgYWN0b3Iuc3ByaXRlLnNldFNjYWxlKHNob3BwZXJTY2FsZSk7XG5cbiAgICAgIGlmIChpc1Nob3J0YWdlICYmIGlkeCA8IHF1ZXVlQ291bnQpIHtcbiAgICAgICAgYWN0b3Iuc3RhdGUgPSAncXVldWUnO1xuICAgICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGlkeCAvIDUpO1xuICAgICAgICBjb25zdCBwb3MgPSBpZHggJSA1O1xuICAgICAgICBjb25zdCBkaXIgPSB0aGlzLnZpc3VhbFN0YXRlLm1hcmtldCA9PT0gJ2NvZmZlZScgPyAxIDogLTE7XG4gICAgICAgIGFjdG9yLnRhcmdldFggPSBhY3RpdmVTdGFsbC54ICsgZGlyICogKHBvcyAqIDQ0IC0gNjApICogdGhpcy5zdGFnZVNjYWxlO1xuICAgICAgICBhY3Rvci50YXJnZXRZID0gYWN0aXZlU3RhbGwueSArICg1NSArIHJvdyAqIDM4KSAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICAgICAgaWYgKGlkeCA8IDMpIHtcbiAgICAgICAgICBhY3Rvci5idWJibGVNc2cgPSBxdWlwc1tpZHggJSBxdWlwcy5sZW5ndGhdO1xuICAgICAgICAgIGFjdG9yLmJ1YmJsZVRpbWVyID0gMy41O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGFjdG9yLmJ1YmJsZVRpbWVyID0gMDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChpc1N1cnBsdXMgJiYgaWR4IDwgMykge1xuICAgICAgICBhY3Rvci5zdGF0ZSA9ICdsZWF2ZSc7XG4gICAgICAgIGFjdG9yLnRhcmdldFggPSB0aGlzLnN0YWdlQ2VudGVyWCArIChpZHggLSAxKSAqIDE0MCAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICAgICAgYWN0b3IudGFyZ2V0WSA9IHRoaXMuZ3JvdW5kWSArIDYyICogdGhpcy5zdGFnZVNjYWxlO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSB7XG4gICAgICAgICAgYWN0b3IuYnViYmxlTXNnID0gU1VSUExVU19RVUlQU1tNYXRoLmZsb29yKHRoaXMuZWxhcHNlZCkgJSBTVVJQTFVTX1FVSVBTLmxlbmd0aF07XG4gICAgICAgICAgYWN0b3IuYnViYmxlVGltZXIgPSAyLjg7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYWN0b3IuYnViYmxlVGltZXIgPSAwO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3Rvci5zdGF0ZSA9ICdzdHJvbGwnO1xuICAgICAgICBjb25zdCBzcHJlYWQgPSAyNDAgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgICAgIGFjdG9yLmJhc2VYID0gdGhpcy5zdGFnZUNlbnRlclggKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLXNwcmVhZCwgc3ByZWFkKTtcbiAgICAgICAgYWN0b3IuYmFzZVkgPSB0aGlzLmdyb3VuZFkgKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMTIsIDc0KSAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICAgICAgYWN0b3IudGFyZ2V0WCA9IGFjdG9yLmJhc2VYO1xuICAgICAgICBhY3Rvci50YXJnZXRZID0gYWN0b3IuYmFzZVk7XG4gICAgICAgIGFjdG9yLmJ1YmJsZVRpbWVyID0gMDtcbiAgICAgIH1cblxuICAgICAgaWYgKGFjdG9yLnNwcml0ZS54ID09PSAwICYmIGFjdG9yLnNwcml0ZS55ID09PSAwKSB7XG4gICAgICAgIGFjdG9yLnNwcml0ZS5zZXRQb3NpdGlvbihhY3Rvci50YXJnZXRYLCBhY3Rvci50YXJnZXRZKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBpZGxlIGJyZWF0aGluZyBvbiBhbmFseXN0XG4gICAgaWYgKHRoaXMuYW5hbHlzdCkge1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gMC40OCAqIHRoaXMuc3RhZ2VTY2FsZTtcbiAgICAgIHRoaXMuYW5hbHlzdC5zZXRTY2FsZShiYXNlU2NhbGUsIGJhc2VTY2FsZSAqICgxICsgMC4wMTUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpKSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNob3BwZXJzIHNtb290aGx5XG4gICAgY29uc3QgaXNTaG9ydGFnZSA9XG4gICAgICB0aGlzLnZpc3VhbFN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICB0aGlzLnZpc3VhbFN0YXRlLnBoYXNlICE9PSAnZGlhZ25vc2UnICYmXG4gICAgICB0aGlzLnZpc3VhbFN0YXRlLnN0YXR1cyA9PT0gJ3Nob3J0YWdlJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zaG9wcGVycy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHRoaXMuc2hvcHBlcnNbaV07XG4gICAgICBpZiAoYS5zdGF0ZSA9PT0gJ3N0cm9sbCcpIHtcbiAgICAgICAgY29uc3QgcGF0cm9sWCA9XG4gICAgICAgICAgdGhpcy5zdGFnZUNlbnRlclggKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjQ4ICsgYS5waGFzZU9mZnNldCkgKiAyMTAgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgICAgIGNvbnN0IHBhdHJvbFkgPVxuICAgICAgICAgIHRoaXMuZ3JvdW5kWSArICgyMiArICgoaSAqIDE5KSAlIDUyKSkgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgICAgIGEudGFyZ2V0WCA9IHBhdHJvbFg7XG4gICAgICAgIGEudGFyZ2V0WSA9IHBhdHJvbFk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGR4ID0gYS50YXJnZXRYIC0gYS5zcHJpdGUueDtcbiAgICAgIGNvbnN0IGR5ID0gYS50YXJnZXRZIC0gYS5zcHJpdGUueTtcbiAgICAgIGNvbnN0IG1vdmVTcGVlZCA9IGEuc3RhdGUgPT09ICdxdWV1ZScgPyA1LjIgOiAyLjY7XG4gICAgICBhLnNwcml0ZS54ICs9IGR4ICogTWF0aC5taW4oMSwgZHQgKiBtb3ZlU3BlZWQpO1xuICAgICAgYS5zcHJpdGUueSArPSBkeSAqIE1hdGgubWluKDEsIGR0ICogbW92ZVNwZWVkKTtcblxuICAgICAgaWYgKE1hdGguYWJzKGR4KSA+IDQpIHtcbiAgICAgICAgYS5zcHJpdGUuc2V0RmxpcFgoZHggPCAwKTtcbiAgICAgIH1cblxuICAgICAgLy8gV2FsayBib2Igb3IgaW1wYXRpZW50IGhvcCBpbiBzaG9ydGFnZSBxdWV1ZVxuICAgICAgY29uc3QgYm9iQW1wID0gYS5zdGF0ZSA9PT0gJ3F1ZXVlJyAmJiBpc1Nob3J0YWdlID8gNy41IDogMy4yO1xuICAgICAgY29uc3QgYm9iRnJlcSA9IGEuc3RhdGUgPT09ICdxdWV1ZScgJiYgaXNTaG9ydGFnZSA/IDkuNSA6IDUuMjtcbiAgICAgIGNvbnN0IGJvYiA9IE1hdGguYWJzKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIGJvYkZyZXEgKyBhLnBoYXNlT2Zmc2V0KSkgKiBib2JBbXAgKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgICBhLnNwcml0ZS5zZXRPcmlnaW4oMC41LCAwLjk2ICsgYm9iIC8gNDgwKTtcblxuICAgICAgLy8gU3BlZWNoIGJ1YmJsZSByZW5kZXJpbmdcbiAgICAgIGlmIChhLmJ1YmJsZVRpbWVyID4gMCAmJiBhLmJ1YmJsZU1zZykge1xuICAgICAgICBhLmJ1YmJsZVRpbWVyID0gTWF0aC5tYXgoMCwgYS5idWJibGVUaW1lciAtIGR0KTtcbiAgICAgICAgY29uc3QgYnggPSBhLnNwcml0ZS54O1xuICAgICAgICBjb25zdCBieSA9IGEuc3ByaXRlLnkgLSAxMTggKiB0aGlzLnN0YWdlU2NhbGU7XG4gICAgICAgIGEuYnViYmxlVGV4dC5zZXRUZXh0KGEuYnViYmxlTXNnKS5zZXRQb3NpdGlvbihieCwgYnkpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIGNvbnN0IGJ3ID0gYS5idWJibGVUZXh0LndpZHRoICsgMTQ7XG4gICAgICAgIGNvbnN0IGJoID0gYS5idWJibGVUZXh0LmhlaWdodCArIDg7XG4gICAgICAgIGEuYnViYmxlQmcuY2xlYXIoKTtcbiAgICAgICAgYS5idWJibGVCZy5maWxsU3R5bGUoMHhmZmY3ZTgsIDAuOTYpO1xuICAgICAgICBhLmJ1YmJsZUJnLmZpbGxSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgOCk7XG4gICAgICAgIGEuYnViYmxlQmcubGluZVN0eWxlKDIsIGlzU2hvcnRhZ2UgPyAweGU1NWI0MiA6IDB4ZjJhOTNiLCAxKTtcbiAgICAgICAgYS5idWJibGVCZy5zdHJva2VSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgOCk7XG4gICAgICAgIGEuYnViYmxlQmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGEuYnViYmxlQmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIGEuYnViYmxlVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ29sZGVuIGNvbmZldHRpXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY29uZmV0dGkubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNvbmZldHRpW2ldO1xuICAgICAgYy5saWZlIC09IGR0O1xuICAgICAgYy52eSArPSA0MjAgKiBkdDtcbiAgICAgIGMucmVjdC54ICs9IGMudnggKiBkdDtcbiAgICAgIGMucmVjdC55ICs9IGMudnkgKiBkdDtcbiAgICAgIGMucmVjdC5yb3RhdGlvbiArPSBjLnZyICogZHQ7XG4gICAgICBjLnJlY3Quc2V0QWxwaGEoUGhhc2VyLk1hdGguQ2xhbXAoYy5saWZlLCAwLCAxKSk7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHtcbiAgICAgICAgYy5yZWN0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jb25mZXR0aS5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZsb2F0aW5nIGNhbGxvdXQgdGV4dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wb3BUZXh0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucG9wVGV4dHNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBwLm9iai55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAub2JqLnNldEFscGhhKFBoYXNlci5NYXRoLkNsYW1wKHAubGlmZSAqIDEuMiwgMCwgMSkpO1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHAub2JqLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wb3BUZXh0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgTUFSS0VUX0NPTkZJRywgZm9ybWF0UHJpY2UgfSBmcm9tICcuL3JvdW5kcyc7XG5pbXBvcnQge1xuICBDdXJ2ZVR5cGUsXG4gIEVtZXJnZW5jeVRvb2xzU3RhdGUsXG4gIE1hcmtldE1ldHJpY3MsXG4gIE1hcmtldFJvdW5kLFxuICBSb3VuZFBoYXNlLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2hpZnREaXIsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJSGFuZGxlcnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblBsYXlBZ2FpbjogKCkgPT4gdm9pZDtcbiAgb25TdGFydEVuZGxlc3M6ICgpID0+IHZvaWQ7XG4gIG9uRGlhZ25vc2U6IChjdXJ2ZTogQ3VydmVUeXBlLCBkaXI6IFNoaWZ0RGlyKSA9PiB2b2lkO1xuICBvblByaWNlQ2hhbmdlOiAocHJpY2U6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SaW5nQmVsbDogKCkgPT4gdm9pZDtcbiAgb25Vc2VUb29sOiAodG9vbDogJ3N1YnNpZHknIHwgJ2ZyZWV6ZScgfCAncmVzZXJ2ZScpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE1hcmtldFVJIHtcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBwbGF5TGF5b3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYXktbGF5b3V0JykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGhlbHBPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlbHAtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG5cbiAgcHJpdmF0ZSBodWRSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm91bmQnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBwcml2YXRlIGh1ZFN0YWJpbGl0eUJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhYmlsaXR5LWJhcicpITtcbiAgcHJpdmF0ZSBodWRTdGFiaWxpdHlWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWJpbGl0eS12YWwnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdHVzRG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1kb3QnKSE7XG4gIHByaXZhdGUgc3RhdHVzVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtdGV4dCcpITtcbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRvYXN0JykhO1xuICBwcml2YXRlIHRvYXN0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtdGl0bGUnKSE7XG4gIHByaXZhdGUgdG9hc3RCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJvZHknKSE7XG5cbiAgcHJpdmF0ZSBtYXJrZXRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXJrZXQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgc2hvY2tUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvY2stdGFnJykhO1xuICBwcml2YXRlIGhlYWRsaW5lVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWFkbGluZS10ZXh0JykhO1xuXG4gIHByaXZhdGUgc3RlcERpYWdub3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAtZGlhZ25vc2UnKSE7XG4gIHByaXZhdGUgc3RlcFByaWNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAtcHJpY2UnKSE7XG4gIHByaXZhdGUgcHJpY2VIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ByaWNlLWhpbnQnKSE7XG4gIHByaXZhdGUgcHJpY2VEaXNwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ByaWNlLWRpc3BsYXknKSE7XG4gIHByaXZhdGUgcXR5RGlzcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdHktZGlzcGxheScpITtcbiAgcHJpdmF0ZSBwcmljZVNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmljZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGJ0blJpbmdCZWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yaW5nLWJlbGwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvb2xTdWJzaWR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtc3Vic2lkeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRvb2xGcmVlemUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1mcmVlemUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sUmVzZXJ2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLXJlc2VydmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb3VudFN1YnNpZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY291bnQtc3Vic2lkeScpITtcbiAgcHJpdmF0ZSBjb3VudEZyZWV6ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3VudC1mcmVlemUnKSE7XG4gIHByaXZhdGUgY291bnRSZXNlcnZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvdW50LXJlc2VydmUnKSE7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSE7XG4gIHByaXZhdGUgc3VtQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHN1bVN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc3RyZWFrJykhO1xuICBwcml2YXRlIHN1bVJvdW5kcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tcm91bmRzJykhO1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnQoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUGxheUFnYWluKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmRsZXNzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0RW5kbGVzcygpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgb3BlbkhlbHAgPSAoKSA9PiB0aGlzLmhlbHBPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGNsb3NlSGVscCA9ICgpID0+IHRoaXMuaGVscE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1oZWxwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3BlbkhlbHApO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9wZW5IZWxwKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWhlbHAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZUhlbHApO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICAvLyBTdGVwIDE6IDJ4MiBkaWFnbm9zaXMgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZGlhZy1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY3VydmUgPSBidG4uZGF0YXNldC5jdXJ2ZSBhcyBDdXJ2ZVR5cGU7XG4gICAgICAgIGNvbnN0IGRpciA9IGJ0bi5kYXRhc2V0LmRpciBhcyBTaGlmdERpcjtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vbkRpYWdub3NlKGN1cnZlLCBkaXIpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdGVwIDI6IFByaWNlIHNsaWRlciAmICsvLSBudWRnZSBidXR0b25zXG4gICAgdGhpcy5wcmljZVNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25QcmljZUNoYW5nZShwYXJzZUZsb2F0KHRoaXMucHJpY2VTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHJpY2UtZG93bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBwYXJzZUZsb2F0KHRoaXMucHJpY2VTbGlkZXIuc3RlcCkgfHwgMC4yNTtcbiAgICAgIGNvbnN0IG1pbiA9IHBhcnNlRmxvYXQodGhpcy5wcmljZVNsaWRlci5taW4pO1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KG1pbiwgcGFyc2VGbG9hdCh0aGlzLnByaWNlU2xpZGVyLnZhbHVlKSAtIHN0ZXApO1xuICAgICAgdGhpcy5wcmljZVNsaWRlci52YWx1ZSA9IFN0cmluZyhuZXh0KTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25QcmljZUNoYW5nZShuZXh0KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHJpY2UtdXAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBzdGVwID0gcGFyc2VGbG9hdCh0aGlzLnByaWNlU2xpZGVyLnN0ZXApIHx8IDAuMjU7XG4gICAgICBjb25zdCBtYXggPSBwYXJzZUZsb2F0KHRoaXMucHJpY2VTbGlkZXIubWF4KTtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1pbihtYXgsIHBhcnNlRmxvYXQodGhpcy5wcmljZVNsaWRlci52YWx1ZSkgKyBzdGVwKTtcbiAgICAgIHRoaXMucHJpY2VTbGlkZXIudmFsdWUgPSBTdHJpbmcobmV4dCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUHJpY2VDaGFuZ2UobmV4dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJpbmdCZWxsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblJpbmdCZWxsKCkpO1xuXG4gICAgLy8gRW1lcmdlbmN5IHRvb2xzXG4gICAgdGhpcy50b29sU3Vic2lkeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25Vc2VUb29sKCdzdWJzaWR5JykpO1xuICAgIHRoaXMudG9vbEZyZWV6ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25Vc2VUb29sKCdmcmVlemUnKSk7XG4gICAgdGhpcy50b29sUmVzZXJ2ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25Vc2VUb29sKCdyZXNlcnZlJykpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmhlbHBPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ0VudGVyJykgY2xvc2VIZWxwKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnQoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wbGF5TGF5b3V0LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5zdGVwRGlhZ25vc2UuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5oYW5kbGVycy5vbkRpYWdub3NlKCdzdXBwbHknLCAnbGVmdCcpO1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcyJykgdGhpcy5oYW5kbGVycy5vbkRpYWdub3NlKCdzdXBwbHknLCAncmlnaHQnKTtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuaGFuZGxlcnMub25EaWFnbm9zZSgnZGVtYW5kJywgJ2xlZnQnKTtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnNCcpIHRoaXMuaGFuZGxlcnMub25EaWFnbm9zZSgnZGVtYW5kJywgJ3JpZ2h0Jyk7XG4gICAgICB9IGVsc2UgaWYgKCF0aGlzLnN0ZXBQcmljZS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSBwYXJzZUZsb2F0KHRoaXMucHJpY2VTbGlkZXIuc3RlcCkgfHwgMC4yNTtcbiAgICAgICAgY29uc3QgY3VyID0gcGFyc2VGbG9hdCh0aGlzLnByaWNlU2xpZGVyLnZhbHVlKTtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KHBhcnNlRmxvYXQodGhpcy5wcmljZVNsaWRlci5taW4pLCBjdXIgLSBzdGVwKTtcbiAgICAgICAgICB0aGlzLnByaWNlU2xpZGVyLnZhbHVlID0gU3RyaW5nKG5leHQpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlcnMub25QcmljZUNoYW5nZShuZXh0KTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnQXJyb3dVcCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKHBhcnNlRmxvYXQodGhpcy5wcmljZVNsaWRlci5tYXgpLCBjdXIgKyBzdGVwKTtcbiAgICAgICAgICB0aGlzLnByaWNlU2xpZGVyLnZhbHVlID0gU3RyaW5nKG5leHQpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlcnMub25QcmljZUNoYW5nZShuZXh0KTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlcnMub25SaW5nQmVsbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBzZXRTY3JlZW4oc2NyZWVuOiBTY3JlZW5TdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnBsYXlMYXlvdXQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAncGxheWluZycpO1xuICB9XG5cbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICB9XG5cbiAgc2hvd1RvYXN0KHRpdGxlOiBzdHJpbmcsIGJvZHk6IHN0cmluZywga2luZDogJ2NvcnJlY3QnIHwgJ2NvYWNoJyB8ICdhbGVydCcsIG1zID0gNDIwMCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RUaXRsZS50ZXh0Q29udGVudCA9IHRpdGxlO1xuICAgIHRoaXMudG9hc3RCb2R5LnRleHRDb250ZW50ID0gYm9keTtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NOYW1lID0ga2luZDtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgbXMpO1xuICB9XG5cbiAgaGlkZVRvYXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHVwZGF0ZVJvdW5kKFxuICAgIHJvdW5kOiBNYXJrZXRSb3VuZCxcbiAgICByb3VuZEluZGV4OiBudW1iZXIsXG4gICAgdG90YWxSb3VuZHM6IG51bWJlcixcbiAgICBlbmRsZXNzOiBib29sZWFuLFxuICAgIHBoYXNlOiBSb3VuZFBoYXNlLFxuICAgIG1ldHJpY3M6IE1hcmtldE1ldHJpY3NcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5odWRSb3VuZC50ZXh0Q29udGVudCA9IGVuZGxlc3MgPyBgUiR7cm91bmRJbmRleCArIDF9YCA6IGAke3JvdW5kSW5kZXggKyAxfS8ke3RvdGFsUm91bmRzfWA7XG4gICAgY29uc3QgY2ZnID0gTUFSS0VUX0NPTkZJR1tyb3VuZC5tYXJrZXRdO1xuXG4gICAgdGhpcy5tYXJrZXRCYWRnZS50ZXh0Q29udGVudCA9IGNmZy5sYWJlbDtcbiAgICB0aGlzLm1hcmtldEJhZGdlLmNsYXNzTmFtZSA9IGBtYXJrZXQtYmFkZ2UgJHtyb3VuZC5tYXJrZXR9YDtcbiAgICB0aGlzLnNob2NrVGFnLnRleHRDb250ZW50ID0gcm91bmQudGFnO1xuICAgIHRoaXMuaGVhZGxpbmVUZXh0LnRleHRDb250ZW50ID0gcm91bmQuaGVhZGxpbmU7XG5cbiAgICB0aGlzLnN0ZXBEaWFnbm9zZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBwaGFzZSAhPT0gJ2RpYWdub3NlJyk7XG4gICAgdGhpcy5zdGVwUHJpY2UuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcGhhc2UgPT09ICdkaWFnbm9zZScpO1xuXG4gICAgdGhpcy5wcmljZVNsaWRlci5taW4gPSBTdHJpbmcoY2ZnLm1pblByaWNlKTtcbiAgICB0aGlzLnByaWNlU2xpZGVyLm1heCA9IFN0cmluZyhjZmcubWF4UHJpY2UpO1xuICAgIHRoaXMucHJpY2VTbGlkZXIuc3RlcCA9IFN0cmluZyhjZmcuc3RlcFByaWNlKTtcbiAgICB0aGlzLnByaWNlU2xpZGVyLnZhbHVlID0gU3RyaW5nKG1ldHJpY3MucHJpY2UpO1xuXG4gICAgdGhpcy51cGRhdGVNZXRyaWNzKHJvdW5kLCBwaGFzZSwgbWV0cmljcyk7XG4gIH1cblxuICB1cGRhdGVNZXRyaWNzKHJvdW5kOiBNYXJrZXRSb3VuZCwgcGhhc2U6IFJvdW5kUGhhc2UsIG1ldHJpY3M6IE1hcmtldE1ldHJpY3MpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBNQVJLRVRfQ09ORklHW3JvdW5kLm1hcmtldF07XG4gICAgdGhpcy5wcmljZURpc3BsYXkudGV4dENvbnRlbnQgPSBmb3JtYXRQcmljZShyb3VuZC5tYXJrZXQsIG1ldHJpY3MucHJpY2UpO1xuXG4gICAgaWYgKHBoYXNlID09PSAnZGlhZ25vc2UnKSB7XG4gICAgICB0aGlzLnN0YXR1c0RvdC5jbGFzc05hbWUgPSAnc3RhdHVzLWRvdCBlcXVpbGlicml1bSc7XG4gICAgICB0aGlzLnN0YXR1c1RleHQudGV4dENvbnRlbnQgPSAnU3RlcCAxOiBEaWFnbm9zZSB3aGljaCBjdXJ2ZSBzaGlmdHMhJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobWV0cmljcy5zdGF0dXMgPT09ICdzdXJwbHVzJykge1xuICAgICAgdGhpcy5zdGF0dXNEb3QuY2xhc3NOYW1lID0gJ3N0YXR1cy1kb3Qgc3VycGx1cyc7XG4gICAgICB0aGlzLnN0YXR1c1RleHQudGV4dENvbnRlbnQgPSBgU1VSUExVUyAoKyR7bWV0cmljcy5leGNlc3N9IHVuc29sZCAke2NmZy51bml0fSkgXHUyMDE0IExvd2VyIFByaWNlIWA7XG4gICAgICB0aGlzLnF0eURpc3BsYXkuaW5uZXJIVE1MID0gYFFzOiAke21ldHJpY3MucXN9IHwgUWQ6ICR7bWV0cmljcy5xZH08YnIgLz48c3BhbiBzdHlsZT1cImNvbG9yOiNmZmQxNjZcIj5TdXJwbHVzICske21ldHJpY3MuZXhjZXNzfTwvc3Bhbj5gO1xuICAgICAgdGhpcy5wcmljZUhpbnQudGV4dENvbnRlbnQgPSAnQ3JhdGVzIHBpbGluZyB1cCEgTG93ZXIgUCc7XG4gICAgICB0aGlzLmJ0blJpbmdCZWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3JlYWR5Jyk7XG4gICAgICB0aGlzLmJ0blJpbmdCZWxsLnRleHRDb250ZW50ID0gJ1JpbmcgQmVsbCBcdTIwMTQgTG9jayBFcXVpbGlicml1bSc7XG4gICAgfSBlbHNlIGlmIChtZXRyaWNzLnN0YXR1cyA9PT0gJ3Nob3J0YWdlJykge1xuICAgICAgY29uc3QgZ2FwID0gTWF0aC5hYnMobWV0cmljcy5leGNlc3MpO1xuICAgICAgdGhpcy5zdGF0dXNEb3QuY2xhc3NOYW1lID0gJ3N0YXR1cy1kb3Qgc2hvcnRhZ2UnO1xuICAgICAgdGhpcy5zdGF0dXNUZXh0LnRleHRDb250ZW50ID0gYFNIT1JUQUdFIChcdTIyMTIke2dhcH0gd2FpdGluZyBidXllcnMpIFx1MjAxNCBSYWlzZSBQcmljZSFgO1xuICAgICAgdGhpcy5xdHlEaXNwbGF5LmlubmVySFRNTCA9IGBRczogJHttZXRyaWNzLnFzfSB8IFFkOiAke21ldHJpY3MucWR9PGJyIC8+PHNwYW4gc3R5bGU9XCJjb2xvcjojZmY4NjZiXCI+U2hvcnRhZ2UgXHUyMjEyJHtnYXB9PC9zcGFuPmA7XG4gICAgICB0aGlzLnByaWNlSGludC50ZXh0Q29udGVudCA9ICdRdWV1ZSBncm93aW5nISBSYWlzZSBQJztcbiAgICAgIHRoaXMuYnRuUmluZ0JlbGwuY2xhc3NMaXN0LnJlbW92ZSgncmVhZHknKTtcbiAgICAgIHRoaXMuYnRuUmluZ0JlbGwudGV4dENvbnRlbnQgPSAnUmluZyBCZWxsIFx1MjAxNCBMb2NrIEVxdWlsaWJyaXVtJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNEb3QuY2xhc3NOYW1lID0gJ3N0YXR1cy1kb3QgZXF1aWxpYnJpdW0nO1xuICAgICAgdGhpcy5zdGF0dXNUZXh0LnRleHRDb250ZW50ID0gYEVRVUlMSUJSSVVNISBQKiA9ICR7Zm9ybWF0UHJpY2Uocm91bmQubWFya2V0LCBtZXRyaWNzLmVxUHJpY2UpfSB8IFEqID0gJHttZXRyaWNzLmVxUXR5fSAke2NmZy51bml0fWA7XG4gICAgICB0aGlzLnF0eURpc3BsYXkuaW5uZXJIVE1MID0gYFFzOiAke21ldHJpY3MucXN9IHwgUWQ6ICR7bWV0cmljcy5xZH08YnIgLz48c3BhbiBzdHlsZT1cImNvbG9yOiM0MmU4OTRcIj5NYXJrZXQgQ2xlYXJlZCE8L3NwYW4+YDtcbiAgICAgIHRoaXMucHJpY2VIaW50LnRleHRDb250ZW50ID0gJ0JhbGFuY2VkISBSaW5nIHRoZSBiZWxsISc7XG4gICAgICB0aGlzLmJ0blJpbmdCZWxsLmNsYXNzTGlzdC5hZGQoJ3JlYWR5Jyk7XG4gICAgICB0aGlzLmJ0blJpbmdCZWxsLnRleHRDb250ZW50ID0gJ1JJTkcgQkVMTCBcdTIwMTQgQ0xFQVIgTUFSS0VUISc7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlSHVkKHNjb3JlOiBudW1iZXIsIHN0cmVhazogbnVtYmVyLCBzdGFiaWxpdHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5yb3VuZChzY29yZSkpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gYCR7c3RyZWFrfWA7XG4gICAgY29uc3Qgc3RhYiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChzdGFiaWxpdHkpKSk7XG4gICAgdGhpcy5odWRTdGFiaWxpdHlWYWwudGV4dENvbnRlbnQgPSBgJHtzdGFifSVgO1xuICAgIHRoaXMuaHVkU3RhYmlsaXR5QmFyLnN0eWxlLndpZHRoID0gYCR7c3RhYn0lYDtcbiAgfVxuXG4gIHVwZGF0ZVRvb2xzKHRvb2xzOiBFbWVyZ2VuY3lUb29sc1N0YXRlLCBwaGFzZTogUm91bmRQaGFzZSk6IHZvaWQge1xuICAgIGNvbnN0IGNhblVzZSA9IHBoYXNlID09PSAncHJpY2UnO1xuICAgIHRoaXMuY291bnRTdWJzaWR5LnRleHRDb250ZW50ID0gdG9vbHMuc3Vic2lkeUFjdGl2ZSA/ICdBQ1RJVkUnIDogYFx1MDBENyR7dG9vbHMuc3Vic2lkeUNoYXJnZXN9YDtcbiAgICB0aGlzLmNvdW50RnJlZXplLnRleHRDb250ZW50ID1cbiAgICAgIHRvb2xzLmZyZWV6ZVRpbWVyID4gMCA/IGAke01hdGguY2VpbCh0b29scy5mcmVlemVUaW1lcil9c2AgOiBgXHUwMEQ3JHt0b29scy5mcmVlemVDaGFyZ2VzfWA7XG4gICAgdGhpcy5jb3VudFJlc2VydmUudGV4dENvbnRlbnQgPSB0b29scy5yZXNlcnZlQWN0aXZlID8gJ0FDVElWRScgOiBgXHUwMEQ3JHt0b29scy5yZXNlcnZlQ2hhcmdlc31gO1xuXG4gICAgdGhpcy50b29sU3Vic2lkeS5kaXNhYmxlZCA9ICFjYW5Vc2UgfHwgdG9vbHMuc3Vic2lkeUFjdGl2ZSB8fCB0b29scy5zdWJzaWR5Q2hhcmdlcyA8PSAwO1xuICAgIHRoaXMudG9vbEZyZWV6ZS5kaXNhYmxlZCA9ICFjYW5Vc2UgfHwgdG9vbHMuZnJlZXplVGltZXIgPiAwIHx8IHRvb2xzLmZyZWV6ZUNoYXJnZXMgPD0gMDtcbiAgICB0aGlzLnRvb2xSZXNlcnZlLmRpc2FibGVkID0gIWNhblVzZSB8fCB0b29scy5yZXNlcnZlQWN0aXZlIHx8IHRvb2xzLnJlc2VydmVDaGFyZ2VzIDw9IDA7XG5cbiAgICB0aGlzLnRvb2xTdWJzaWR5LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRvb2xzLnN1YnNpZHlBY3RpdmUpO1xuICAgIHRoaXMudG9vbEZyZWV6ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0b29scy5mcmVlemVUaW1lciA+IDApO1xuICAgIHRoaXMudG9vbFJlc2VydmUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdG9vbHMucmVzZXJ2ZUFjdGl2ZSk7XG4gIH1cblxuICBzaG93U3VtbWFyeShcbiAgICB2aWN0b3J5OiBib29sZWFuLFxuICAgIHNjb3JlOiBudW1iZXIsXG4gICAgY29ycmVjdERpYWdub3NlczogbnVtYmVyLFxuICAgIHRvdGFsRGlhZ25vc2VzOiBudW1iZXIsXG4gICAgYmVzdFN0cmVhazogbnVtYmVyLFxuICAgIHJvdW5kc0NsZWFyZWQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9IHZpY3RvcnkgPyAnQmF6YWFyIE1hc3RlcmVkIScgOiAnTWFya2V0IEluc3RhYmlsaXR5ISc7XG4gICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPSB2aWN0b3J5XG4gICAgICA/ICdTdXBlcmIgd29yaywgQW5hbHlzdCEgWW91IGNsZWFyZWQgZXZlcnkgcmVnaW9uYWwgc2hvY2sgYW5kIGtlcHQgQ29mZmVlICYgQmljeWNsZXMgaW4gZXF1aWxpYnJpdW0uJ1xuICAgICAgOiAnRXh0cmVtZSBzaG9ydGFnZXMgYW5kIHN1cnBsdXNlcyBvdmVyd2hlbG1lZCB0aGUgYmF6YWFyLiBSZXNldCB0aGUgc3RhbGxzIGFuZCB0cnkgYWdhaW4hJztcbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgucm91bmQoc2NvcmUpKTtcbiAgICBjb25zdCBhY2MgPSB0b3RhbERpYWdub3NlcyA+IDAgPyBNYXRoLnJvdW5kKChjb3JyZWN0RGlhZ25vc2VzIC8gdG90YWxEaWFnbm9zZXMpICogMTAwKSA6IDEwMDtcbiAgICB0aGlzLnN1bUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuc3VtU3RyZWFrLnRleHRDb250ZW50ID0gU3RyaW5nKGJlc3RTdHJlYWspO1xuICAgIHRoaXMuc3VtUm91bmRzLnRleHRDb250ZW50ID0gU3RyaW5nKHJvdW5kc0NsZWFyZWQpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFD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R0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxLQUFLLEVBQUU7QUFBQSxVQUNkO0FBQUEsUUFDRjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxXQUFXLE1BQU0sS0FBSyxVQUFVLEtBQUs7QUFBQSxRQUNyQyxVQUFVLENBQUMsT0FBTyxRQUFRLEtBQUssU0FBUyxPQUFPLEdBQUc7QUFBQSxRQUNsRCxVQUFVLENBQUMsTUFBTSxLQUFLLFNBQVMsQ0FBQztBQUFBLFFBQ2hDLFVBQVUsTUFBTSxLQUFLLFNBQVM7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSTtBQUNGLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkIsUUFBUTtBQUFBLElBRVI7QUFDQSxRQUFJLHNCQUFzQjtBQUFBLEVBQzVCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==

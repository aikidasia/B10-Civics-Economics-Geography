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

  // ../tmp/pf-build-phaser-shim-wx1H7I/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wx1H7I/phaser-global-shim.cjs"(exports, module) {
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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var ValleyAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.65,
        muteStorageKey: "river_valley_steward_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_valley.mp3",
        build: "assets/audio/sfx_build.wav",
        click: "assets/audio/sfx_click.wav",
        splash: "assets/audio/sfx_splash.wav",
        coin: "assets/audio/sfx_coin.wav",
        monsoon: "assets/audio/sfx_monsoon.wav",
        era_unlock: "assets/audio/sfx_era_unlock.wav",
        demolish: "assets/audio/sfx_demolish.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.65,
        jitter: opts?.jitter ?? 0.06
      });
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/ValleyScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data.ts
  var GRID_COLS = 16;
  var GRID_ROWS = 10;
  var BUILDINGS = {
    paddy: {
      id: "paddy",
      name: "Terraced Paddy",
      shortName: "Paddy",
      era: 1,
      cost: 25,
      allowedTerrain: ["bank", "meadow", "highland"],
      spriteKey: "paddy",
      description: "Stepped emerald rice terraces. Yields Rice & Coins; protect bank plots with Dykes!",
      riceRate: 3.4,
      coinRate: 1.5,
      popBonus: 2,
      smogRate: -0.2,
      healthBonus: 2,
      cleanWaterBonus: 1,
      energyMw: -1
    },
    dyke: {
      id: "dyke",
      name: "Floodgate Dyke",
      shortName: "Dyke",
      era: 1,
      cost: 30,
      allowedTerrain: ["bank"],
      spriteKey: "dyke",
      description: "Sandstone & teak sluice embankment. Lowers flood surges and shields nearby tiles.",
      riceRate: 0,
      coinRate: 0.4,
      popBonus: 0,
      smogRate: 0,
      healthBonus: 2,
      cleanWaterBonus: 4,
      energyMw: 0
    },
    village: {
      id: "village",
      name: "Stilt Village",
      shortName: "Village",
      era: 1,
      cost: 35,
      allowedTerrain: ["bank", "meadow"],
      spriteKey: "village",
      description: "Teak stilt homes that grow your valley population and steady tax coins.",
      riceRate: -0.8,
      coinRate: 2.2,
      popBonus: 14,
      smogRate: 0.1,
      healthBonus: 0,
      cleanWaterBonus: -2,
      energyMw: -4
    },
    dock: {
      id: "dock",
      name: "River Trade Dock",
      shortName: "Dock",
      era: 2,
      cost: 45,
      allowedTerrain: ["bank"],
      spriteKey: "dock",
      description: "Launches bamboo trade rafts downstream along the current for rich Coin deliveries.",
      riceRate: 0,
      coinRate: 2.6,
      popBonus: 4,
      smogRate: 0.2,
      healthBonus: 0,
      cleanWaterBonus: 0,
      energyMw: -2
    },
    mill: {
      id: "mill",
      name: "Steam Foundry Mill",
      shortName: "Steam Mill",
      era: 3,
      cost: 65,
      allowedTerrain: ["bank", "meadow"],
      spriteKey: "mill",
      description: "High industrial Coin output, but emits heavy Smog clouds that cut valley efficiency.",
      riceRate: 0,
      coinRate: 8.5,
      popBonus: 6,
      smogRate: 4.8,
      healthBonus: -8,
      cleanWaterBonus: -6,
      energyMw: -8
    },
    greenroof: {
      id: "greenroof",
      name: "Green Rooftop Zone",
      shortName: "Green Roof",
      era: 3,
      cost: 50,
      allowedTerrain: ["meadow", "bank", "highland"],
      spriteKey: "greenroof",
      description: "Lush botanical rooftop gardens that absorb industrial carbon emissions and clear Smog!",
      riceRate: 0.8,
      coinRate: 1.2,
      popBonus: 4,
      smogRate: -5.4,
      healthBonus: 7,
      cleanWaterBonus: 4,
      energyMw: -1
    },
    clinic: {
      id: "clinic",
      name: "Community Clinic",
      shortName: "Clinic",
      era: 4,
      cost: 75,
      allowedTerrain: ["meadow", "bank", "highland"],
      spriteKey: "clinic",
      description: "Modern care pavilion that boosts Community Health Index and supports growing citizens.",
      riceRate: 0,
      coinRate: 1.5,
      popBonus: 10,
      smogRate: -0.6,
      healthBonus: 18,
      cleanWaterBonus: 3,
      energyMw: -5
    },
    waterworks: {
      id: "waterworks",
      name: "Clean Waterworks",
      shortName: "Waterworks",
      era: 4,
      cost: 70,
      allowedTerrain: ["bank"],
      spriteKey: "waterworks",
      description: "Aqueduct sand-filtration basins providing pure drinking water and flood resilience.",
      riceRate: 0.5,
      coinRate: 1.8,
      popBonus: 4,
      smogRate: -0.5,
      healthBonus: 14,
      cleanWaterBonus: 28,
      energyMw: -4
    },
    solar: {
      id: "solar",
      name: "Solar Canopy",
      shortName: "Solar Lotus",
      era: 5,
      cost: 85,
      allowedTerrain: ["highland", "meadow", "bank"],
      spriteKey: "solar",
      description: "Photovoltaic lotus canopy generating +24 MW clean solar energy and reducing smog.",
      riceRate: 0,
      coinRate: 3.5,
      popBonus: 2,
      smogRate: -3.2,
      healthBonus: 5,
      cleanWaterBonus: 2,
      energyMw: 24
    },
    civic_hub: {
      id: "civic_hub",
      name: "Civic Assembly Hub",
      shortName: "Civic Hub",
      era: 5,
      cost: 110,
      allowedTerrain: ["meadow", "highland"],
      spriteKey: "civic_hub",
      description: "Solar-powered democratic stewardship dome uniting clean energy, gardens, and citizens.",
      riceRate: 2,
      coinRate: 7,
      popBonus: 24,
      smogRate: -3.5,
      healthBonus: 14,
      cleanWaterBonus: 10,
      energyMw: 12
    }
  };
  var BUILDING_ORDER = [
    "paddy",
    "dyke",
    "village",
    "dock",
    "mill",
    "greenroof",
    "clinic",
    "waterworks",
    "solar",
    "civic_hub"
  ];
  var ERAS = {
    1: {
      id: 1,
      name: "Watershed Agriculture",
      subtitle: "Hydraulic Terraces & Monsoon Dykes",
      goalSummary: "Build 3 Terraced Paddies & 2 Flood Dykes along the banks",
      atmosphereTint: 16768168,
      atmosphereAlpha: 0.06,
      challenge: {
        domain: "Era 1 \u2022 Earth Science & Watershed Math",
        badgeTitle: "Watershed Engineer",
        badgeSkill: "Hydrology & Flood Ratios",
        question: "A monsoon surge raises the Surya-Mekha River by 180 cm. Each carved sandstone Floodgate Dyke safely diverts 45 cm of surge height, and terraced paddies absorb another 45 cm. How many dykes are needed at minimum to hold the remaining surge?",
        choices: [
          "2 dykes (2 \xD7 45 cm = 90 cm; plus 45 cm absorbed = 135 cm \u2014 still short)",
          "3 dykes (3 \xD7 45 cm = 135 cm; plus 45 cm absorbed = 180 cm total control)",
          "5 dykes (5 \xD7 45 cm = 225 cm, required before terraces work)"
        ],
        correctIndex: 1,
        hint: "Subtract the 45 cm absorbed by the terraced paddies from 180 cm first (135 cm left), then divide by 45 cm per dyke.",
        successNote: "Mastery Verified! Your watershed calculus unlocked Era 2: Maritime Trade & Ratios."
      }
    },
    2: {
      id: 2,
      name: "Maritime Trade & Ratios",
      subtitle: "Bamboo Rafts & River Currents",
      goalSummary: "Build 2 River Docks & deliver 3 Bamboo Trade Rafts",
      atmosphereTint: 16771509,
      atmosphereAlpha: 0.04,
      challenge: {
        domain: "Era 2 \u2022 Proportional Ratios & River Economics",
        badgeTitle: "River Navigator",
        badgeSkill: "Cargo Ratios & Current Speed",
        question: "Your bamboo trade raft packs rice and spice jars in a 3 : 2 ratio for balanced buoyancy. If a merchant loads 15 baskets of rice onto the raft, how many spice jars keep the exact 3 : 2 ratio?",
        choices: [
          "8 spice jars",
          "10 spice jars",
          "12 spice jars"
        ],
        correctIndex: 1,
        hint: "Since 15 is 5 times 3, multiply the spice part (2) by the same factor of 5.",
        successNote: "Mastery Verified! Balanced trade ratios unlocked Era 3: Industrial Physics & Algebra."
      }
    },
    3: {
      id: 3,
      name: "Industrial Physics & Algebra",
      subtitle: "Steam Power vs. Carbon-Absorbing Green Roofs",
      goalSummary: "Build 2 Steam Mills & 2 Green Rooftops (keep Smog \u2264 25%)",
      atmosphereTint: 14264444,
      atmosphereAlpha: 0.07,
      challenge: {
        domain: "Era 3 \u2022 Environmental Algebra & Atmospheric Physics",
        badgeTitle: "Clean-Air Alchemist",
        badgeSkill: "Linear Equations & Carbon Offset",
        question: "Each Steam Foundry Mill emits 6 units of carbon smog per cycle, while each Green Rooftop Zone absorbs 5 units. If the valley runs 5 Steam Mills (30 units emitted), what is the fewest Green Rooftop Zones needed so net smog is 0 or less?",
        choices: [
          "5 Green Rooftop Zones (absorbs 25 units)",
          "6 Green Rooftop Zones (absorbs 30 units)",
          "7 Green Rooftop Zones (absorbs 35 units)"
        ],
        correctIndex: 1,
        hint: "Solve 5g \u2265 30 by dividing 30 by 5.",
        successNote: "Mastery Verified! Carbon-offset algebra unlocked Era 4: Modern Public Health & Statistics."
      }
    },
    4: {
      id: 4,
      name: "Modern Public Health & Statistics",
      subtitle: "Clean Water Filtration & Community Wellness",
      goalSummary: "Build 1 Clinic & 1 Waterworks and reach \u2265 85% Health",
      atmosphereTint: 14284786,
      atmosphereAlpha: 0.04,
      challenge: {
        domain: "Era 4 \u2022 Epidemiology & Statistical Reasoning",
        badgeTitle: "Public Health Guardian",
        badgeSkill: "Data Rates & Water Quality",
        question: "After installing Clean Waterworks, waterborne illness across 400 river-valley residents dropped from 48 cases to 12 cases. What is the percentage reduction in illness?",
        choices: [
          "50% reduction (half as many cases)",
          "75% reduction (36 fewer cases out of 48)",
          "88% reduction (12% remaining)"
        ],
        correctIndex: 1,
        hint: "Find the drop (48 \u2212 12 = 36), then divide by the original 48: 36 / 48 = 3/4.",
        successNote: "Mastery Verified! Public health statistics unlocked Era 5: Sustainable Clean-Grid Governance."
      }
    },
    5: {
      id: 5,
      name: "Sustainable Clean-Grid Governance",
      subtitle: "Solar Metropolis & Civic Stewardship",
      goalSummary: "Build 2 Solar Canopies & 1 Civic Hub (Grid \u2265 100%, Smog \u2264 10%)",
      atmosphereTint: 10287065,
      atmosphereAlpha: 0.05,
      challenge: {
        domain: "Era 5 \u2022 Clean-Energy Physics & Democratic Economics",
        badgeTitle: "Grand Valley Steward",
        badgeSkill: "Solar Grid & Civic Synthesis",
        question: "The Surya-Mekha Civic Assembly votes on allocating a 60 MW solar clean grid: 45% powers homes & clinics, 35% powers clean waterworks & workshops, and the rest charges monsoon backup batteries. How many megawatts go to backup batteries?",
        choices: [
          "12 MW (20% of 60 MW)",
          "15 MW (25% of 60 MW)",
          "18 MW (30% of 60 MW)"
        ],
        correctIndex: 0,
        hint: "45% + 35% = 80%, leaving 20% for backup batteries. Compute 0.20 \xD7 60 MW.",
        successNote: "Grand Capstone Complete! You have earned all 5 Cross-Disciplinary Mastery Badges!"
      }
    }
  };
  var RIVER_CENTER_ROWS = [
    4,
    4,
    4,
    5,
    5,
    5,
    4,
    4,
    3,
    3,
    4,
    4,
    5,
    5,
    5,
    4
  ];
  function generateValleyTerrain() {
    const grid = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const row = [];
      for (let c = 0; c < GRID_COLS; c++) {
        const riverR = RIVER_CENTER_ROWS[c];
        const prevR = c > 0 ? RIVER_CENTER_ROWS[c - 1] : riverR;
        const isBendConnector = prevR !== riverR && r === prevR;
        const isRiver = r === riverR || isBendConnector || c >= 1 && c <= 14 && r === riverR + 1 && (c === 3 || c === 4 || c === 9 || c === 10 || c === 13 || c === 14);
        if (isRiver) {
          row.push("river");
        } else {
          row.push("meadow");
        }
      }
      grid.push(row);
    }
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (grid[r][c] === "river") continue;
        const nearRiver = r > 0 && grid[r - 1][c] === "river" || r < GRID_ROWS - 1 && grid[r + 1][c] === "river" || c > 0 && grid[r][c - 1] === "river" || c < GRID_COLS - 1 && grid[r][c + 1] === "river";
        if (nearRiver) {
          grid[r][c] = "bank";
        } else if (r === 0 || r === GRID_ROWS - 1 || r === 1 && (c <= 4 || c >= 11) || r === GRID_ROWS - 2 && (c <= 2 || c >= 12)) {
          grid[r][c] = "highland";
        }
      }
    }
    return grid;
  }

  // src/scenes/ValleyScene.ts
  var TILE_SIZE = 72;
  var WORLD_W = GRID_COLS * TILE_SIZE;
  var WORLD_H = GRID_ROWS * TILE_SIZE;
  var ValleyScene = class extends import_phaser.default.Scene {
    sim;
    onTileClick;
    onHoverTile;
    waterTileSprites = [];
    waterScrollX = 0;
    buildingSprites = /* @__PURE__ */ new Map();
    raftSprites = /* @__PURE__ */ new Map();
    smogGraphics;
    weatherGraphics;
    energyGraphics;
    hoverGraphics;
    atmosphereRect;
    rainDrops = [];
    hoverCol = null;
    hoverRow = null;
    resizeHandler = null;
    constructor() {
      super("ValleyScene");
    }
    setCallbacks(sim, onTileClick, onHoverTile) {
      this.sim = sim;
      this.onTileClick = onTileClick;
      this.onHoverTile = onHoverTile;
    }
    preload() {
      this.load.image("terrain_grass", "assets/terrain_grass.png");
      this.load.image("terrain_highland", "assets/terrain_highland.png");
      this.load.image("terrain_water", "assets/terrain_water.png");
      this.load.image("paddy", "assets/sprites/paddy.png");
      this.load.image("dyke", "assets/sprites/dyke.png");
      this.load.image("village", "assets/sprites/village.png");
      this.load.image("dock", "assets/sprites/dock.png");
      this.load.image("raft", "assets/sprites/raft.png");
      this.load.image("mill", "assets/sprites/mill.png");
      this.load.image("greenroof", "assets/sprites/greenroof.png");
      this.load.image("clinic", "assets/sprites/clinic.png");
      this.load.image("waterworks", "assets/sprites/waterworks.png");
      this.load.image("solar", "assets/sprites/solar.png");
      this.load.image("civic_hub", "assets/sprites/civic_hub.png");
    }
    create() {
      this.buildingSprites.clear();
      this.raftSprites.clear();
      this.hoverCol = null;
      this.hoverRow = null;
      this.add.tileSprite(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, "terrain_grass").setTileScale(0.28, 0.28).setDepth(1);
      const terrainGfx = this.add.graphics().setDepth(4);
      this.waterTileSprites = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.sim.grid[r][c];
          const cx = c * TILE_SIZE + TILE_SIZE / 2;
          const cy = r * TILE_SIZE + TILE_SIZE / 2;
          if (tile.terrain === "highland") {
            this.add.tileSprite(cx, cy, TILE_SIZE + 1, TILE_SIZE + 1, "terrain_highland").setTileScale(0.26, 0.26).setTilePosition(c * TILE_SIZE, r * TILE_SIZE).setDepth(2);
            terrainGfx.lineStyle(2, 15254650, 0.28);
            terrainGfx.strokeRect(c * TILE_SIZE + 1, r * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          } else if (tile.terrain === "river") {
            const wts = this.add.tileSprite(cx, cy, TILE_SIZE + 2, TILE_SIZE + 2, "terrain_water").setTileScale(0.32, 0.32).setTilePosition(c * TILE_SIZE, r * TILE_SIZE).setDepth(3);
            this.waterTileSprites.push({ sprite: wts, baseX: c * TILE_SIZE, baseY: r * TILE_SIZE });
            terrainGfx.lineStyle(3, 1460813, 0.45);
            if (r > 0 && this.sim.grid[r - 1][c].terrain !== "river") {
              terrainGfx.lineBetween(c * TILE_SIZE, r * TILE_SIZE + 1, (c + 1) * TILE_SIZE, r * TILE_SIZE + 1);
            }
            if (r < GRID_ROWS - 1 && this.sim.grid[r + 1][c].terrain !== "river") {
              terrainGfx.lineBetween(c * TILE_SIZE, (r + 1) * TILE_SIZE - 1, (c + 1) * TILE_SIZE, (r + 1) * TILE_SIZE - 1);
            }
          } else if (tile.terrain === "bank") {
            terrainGfx.fillStyle(14271098, 0.14);
            terrainGfx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
          terrainGfx.lineStyle(1, 1320478, tile.terrain === "river" ? 0.1 : 0.18);
          terrainGfx.strokeRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
      terrainGfx.lineStyle(5, 13146955, 0.85);
      terrainGfx.strokeRect(-2.5, -2.5, WORLD_W + 5, WORLD_H + 5);
      this.energyGraphics = this.add.graphics().setDepth(42);
      this.hoverGraphics = this.add.graphics().setDepth(45);
      this.smogGraphics = this.add.graphics().setDepth(55);
      this.weatherGraphics = this.add.graphics().setDepth(60);
      this.atmosphereRect = this.add.rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W, WORLD_H, 16768168, 0.05).setDepth(65);
      this.rainDrops = [];
      for (let i = 0; i < 64; i++) {
        this.rainDrops.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          len: 12 + Math.random() * 14,
          speed: 380 + Math.random() * 200
        });
      }
      this.input.on("pointermove", (pointer) => {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const col = Math.floor(worldPt.x / TILE_SIZE);
        const row = Math.floor(worldPt.y / TILE_SIZE);
        if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
          if (col !== this.hoverCol || row !== this.hoverRow) {
            this.hoverCol = col;
            this.hoverRow = row;
            this.onHoverTile(col, row);
          }
        } else if (this.hoverCol !== null || this.hoverRow !== null) {
          this.hoverCol = null;
          this.hoverRow = null;
          this.onHoverTile(null, null);
        }
      });
      this.input.on("pointerdown", (pointer) => {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const col = Math.floor(worldPt.x / TILE_SIZE);
        const row = Math.floor(worldPt.y / TILE_SIZE);
        if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
          this.hoverCol = col;
          this.hoverRow = row;
          this.onTileClick(col, row);
        }
      });
      this.resizeHandler = () => this.layoutCamera();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
      });
      this.layoutCamera();
      this.syncBuildings();
    }
    layoutCamera() {
      const cam = this.cameras.main;
      if (!cam) return;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const topHudReserve = vh < 480 ? 58 : 82;
      const bottomHudReserve = vh < 480 ? 82 : 108;
      const availW = Math.max(240, vw - 24);
      const availH = Math.max(180, vh - topHudReserve - bottomHudReserve);
      const zoom = Math.min(availW / WORLD_W, availH / WORLD_H);
      cam.setZoom(zoom);
      const verticalOffsetPx = (topHudReserve - bottomHudReserve) * 0.5;
      cam.centerOn(WORLD_W / 2, WORLD_H / 2 - verticalOffsetPx / zoom);
    }
    spawnFloatingText(col, row, text, color = "#f7f1e3") {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE * 0.25;
      const label = this.add.text(x, y, text, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#101d18",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(80);
      this.tweens.add({
        targets: label,
        y: y - 36,
        alpha: 0,
        duration: 1350,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    getRiverPoint(progress) {
      const clamped = import_phaser.default.Math.Clamp(progress, 0, 1);
      const fCol = clamped * (GRID_COLS - 1);
      const c0 = Math.floor(fCol);
      const c1 = Math.min(GRID_COLS - 1, c0 + 1);
      const t = fCol - c0;
      const r0 = RIVER_CENTER_ROWS[c0];
      const r1 = RIVER_CENTER_ROWS[c1];
      const rInterp = r0 + (r1 - r0) * t;
      return {
        x: fCol * TILE_SIZE + TILE_SIZE * 0.5,
        y: rInterp * TILE_SIZE + TILE_SIZE * 0.52
      };
    }
    syncBuildings() {
      const activeKeys = /* @__PURE__ */ new Set();
      const solarPositions = [];
      const hubPositions = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.sim.grid[r][c];
          const key = `${c},${r}`;
          if (!tile.building) continue;
          activeKeys.add(key);
          const cx = c * TILE_SIZE + TILE_SIZE / 2;
          const cy = r * TILE_SIZE + TILE_SIZE / 2;
          if (tile.building === "solar") solarPositions.push({ x: cx, y: cy });
          if (tile.building === "civic_hub") hubPositions.push({ x: cx, y: cy });
          let sprite = this.buildingSprites.get(key);
          const expectedTex = BUILDINGS[tile.building].spriteKey;
          if (!sprite || sprite.texture.key !== expectedTex) {
            if (sprite) sprite.destroy();
            sprite = this.add.image(cx, cy - 3, expectedTex).setDisplaySize(TILE_SIZE * 1.12, TILE_SIZE * 1.12).setDepth(10 + r * 2);
            this.buildingSprites.set(key, sprite);
            sprite.setScale(sprite.scaleX * 0.55);
            this.tweens.add({
              targets: sprite,
              displayWidth: TILE_SIZE * 1.12,
              displayHeight: TILE_SIZE * 1.12,
              duration: 240,
              ease: "Back.easeOut"
            });
          }
          if (tile.flooded) {
            sprite.setTint(8177919);
          } else {
            sprite.clearTint();
          }
        }
      }
      for (const [key, sprite] of this.buildingSprites.entries()) {
        if (!activeKeys.has(key)) {
          sprite.destroy();
          this.buildingSprites.delete(key);
        }
      }
      this.energyGraphics.clear();
      if (solarPositions.length > 0 && (hubPositions.length > 0 || solarPositions.length > 1)) {
        const pulse = 0.35 + 0.25 * Math.sin(this.sim.elapsedTime * 3.5);
        this.energyGraphics.lineStyle(2.5, 8254932, pulse);
        for (const s of solarPositions) {
          for (const h of hubPositions) {
            this.energyGraphics.lineBetween(s.x, s.y - 8, h.x, h.y - 10);
          }
        }
        if (hubPositions.length === 0 && solarPositions.length > 1) {
          for (let i = 0; i < solarPositions.length - 1; i++) {
            this.energyGraphics.lineBetween(
              solarPositions[i].x,
              solarPositions[i].y - 8,
              solarPositions[i + 1].x,
              solarPositions[i + 1].y - 8
            );
          }
        }
      }
    }
    syncRafts() {
      const aliveIds = /* @__PURE__ */ new Set();
      for (const raft of this.sim.rafts) {
        aliveIds.add(raft.id);
        const pos = this.getRiverPoint(raft.progress);
        const bobY = Math.sin(this.sim.elapsedTime * 4 + raft.id) * 2.5;
        let sprite = this.raftSprites.get(raft.id);
        if (!sprite) {
          sprite = this.add.image(pos.x, pos.y, "raft").setDisplaySize(TILE_SIZE * 0.92, TILE_SIZE * 0.92).setDepth(35);
          this.raftSprites.set(raft.id, sprite);
        }
        sprite.setPosition(pos.x, pos.y + bobY);
      }
      for (const [id, sprite] of this.raftSprites.entries()) {
        if (!aliveIds.has(id)) {
          sprite.destroy();
          this.raftSprites.delete(id);
        }
      }
    }
    drawHoverOverlay() {
      this.hoverGraphics.clear();
      if (this.hoverCol === null || this.hoverRow === null) return;
      const c = this.hoverCol;
      const r = this.hoverRow;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      let color = 4770186;
      if (this.sim.selectedTool === "demolish") {
        color = this.sim.grid[r][c].building ? 15766605 : 8947848;
      } else if (this.sim.selectedTool === "launch_raft") {
        color = 4834771;
      } else {
        const check = this.sim.canPlaceBuilding(c, r, this.sim.selectedTool);
        color = check.ok ? 4770186 : 15165787;
        if (this.sim.selectedTool === "dyke" && check.ok) {
          this.hoverGraphics.fillStyle(4834771, 0.16);
          for (let rr = Math.max(0, r - 2); rr <= Math.min(GRID_ROWS - 1, r + 2); rr++) {
            for (let cc = Math.max(0, c - 2); cc <= Math.min(GRID_COLS - 1, c + 2); cc++) {
              if (Math.abs(rr - r) + Math.abs(cc - c) <= 2) {
                this.hoverGraphics.fillRect(cc * TILE_SIZE + 2, rr * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
              }
            }
          }
        }
      }
      this.hoverGraphics.fillStyle(color, 0.22);
      this.hoverGraphics.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      this.hoverGraphics.lineStyle(3, color, 0.92);
      this.hoverGraphics.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
    drawSmogAndWeather(dt) {
      this.smogGraphics.clear();
      if (this.sim.smogClouds.length > 0) {
        for (const cloud of this.sim.smogClouds) {
          const cx = cloud.x * WORLD_W;
          const cy = cloud.y * WORLD_H;
          const rad = cloud.radius * WORLD_W;
          this.smogGraphics.fillStyle(4933186, cloud.alpha * 0.72);
          this.smogGraphics.fillCircle(cx, cy, rad);
          this.smogGraphics.fillStyle(6511442, cloud.alpha * 0.5);
          this.smogGraphics.fillCircle(cx + rad * 0.45, cy - rad * 0.15, rad * 0.75);
        }
      }
      this.weatherGraphics.clear();
      if (this.sim.monsoonActive) {
        this.weatherGraphics.fillStyle(1784395, 0.16);
        this.weatherGraphics.fillRect(0, 0, WORLD_W, WORLD_H);
        this.weatherGraphics.lineStyle(1.6, 12316415, 0.58);
        for (const drop of this.rainDrops) {
          drop.x -= drop.speed * 0.25 * dt;
          drop.y += drop.speed * dt;
          if (drop.y > WORLD_H) {
            drop.y = -15;
            drop.x = Math.random() * (WORLD_W + 120);
          }
          this.weatherGraphics.lineBetween(drop.x, drop.y, drop.x - drop.len * 0.25, drop.y + drop.len);
        }
      }
      const eraDef = ERAS[this.sim.era];
      this.atmosphereRect.setFillStyle(eraDef.atmosphereTint, eraDef.atmosphereAlpha);
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.1);
      const flowSpeed = this.sim.monsoonActive ? 42 : 20;
      this.waterScrollX -= flowSpeed * dt;
      const waveY = Math.sin(this.sim.elapsedTime * 0.9) * 3.5;
      for (const entry of this.waterTileSprites) {
        entry.sprite.tilePositionX = entry.baseX + this.waterScrollX;
        entry.sprite.tilePositionY = entry.baseY + waveY;
      }
      this.syncBuildings();
      this.syncRafts();
      this.drawHoverOverlay();
      this.drawSmogAndWeather(dt);
    }
  };

  // src/simulation.ts
  var ValleySimulation = class {
    grid = [];
    era = 1;
    coins = 180;
    rice = 60;
    population = 24;
    score = 0;
    waterLevel = 42;
    // 0..100 (flood danger > 72)
    smogLevel = 0;
    // 0..100 (efficiency penalty > 25)
    healthIndex = 82;
    // 0..100
    cleanWater = 70;
    // 0..100
    cleanGridPct = 0;
    // 0..100
    monsoonTimer = 18;
    monsoonActive = false;
    monsoonDuration = 0;
    rafts = [];
    raftsDelivered = 0;
    nextRaftId = 1;
    raftSpawnTimer = 6;
    smogClouds = [];
    nextCloudId = 1;
    badges = [
      { era: 1, earned: false, earnedAtScore: 0 },
      { era: 2, earned: false, earnedAtScore: 0 },
      { era: 3, earned: false, earnedAtScore: 0 },
      { era: 4, earned: false, earnedAtScore: 0 },
      { era: 5, earned: false, earnedAtScore: 0 }
    ];
    selectedTool = "paddy";
    paused = false;
    elapsedTime = 0;
    economyAccum = 0;
    pendingEvents = [];
    constructor() {
      this.resetNewValley();
    }
    resetNewValley() {
      const terrain = generateValleyTerrain();
      this.grid = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        const row = [];
        for (let c = 0; c < GRID_COLS; c++) {
          row.push({
            col: c,
            row: r,
            terrain: terrain[r][c],
            building: null,
            flooded: false,
            protectedByDyke: false,
            builtAtTime: 0
          });
        }
        this.grid.push(row);
      }
      this.grid[2][5].building = "village";
      this.grid[3][4].building = "paddy";
      this.era = 1;
      this.coins = 180;
      this.rice = 60;
      this.score = 100;
      this.waterLevel = 42;
      this.smogLevel = 0;
      this.healthIndex = 82;
      this.cleanWater = 72;
      this.cleanGridPct = 0;
      this.monsoonTimer = 18;
      this.monsoonActive = false;
      this.monsoonDuration = 0;
      this.rafts = [];
      this.raftsDelivered = 0;
      this.raftSpawnTimer = 5;
      this.smogClouds = [];
      this.selectedTool = "paddy";
      this.elapsedTime = 0;
      this.economyAccum = 0;
      this.badges = [1, 2, 3, 4, 5].map((e) => ({
        era: e,
        earned: false,
        earnedAtScore: 0
      }));
      this.recomputeDerivedStats();
    }
    hydrate(raw) {
      if (!raw || typeof raw !== "object") return;
      this.resetNewValley();
      if (Array.isArray(raw.buildings) && raw.buildings.length > 0) {
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            this.grid[r][c].building = null;
          }
        }
        for (const b of raw.buildings) {
          if (b && Number.isInteger(b.row) && Number.isInteger(b.col) && b.row >= 0 && b.row < GRID_ROWS && b.col >= 0 && b.col < GRID_COLS && BUILDINGS[b.id]) {
            this.grid[b.row][b.col].building = b.id;
          }
        }
      }
      if (raw.era && raw.era >= 1 && raw.era <= 5) this.era = raw.era;
      if (Number.isFinite(raw.coins)) this.coins = Math.max(0, raw.coins);
      if (Number.isFinite(raw.rice)) this.rice = Math.max(0, raw.rice);
      if (Number.isFinite(raw.score)) this.score = Math.max(0, raw.score);
      if (Number.isFinite(raw.raftsDelivered)) {
        this.raftsDelivered = Math.max(0, raw.raftsDelivered);
      }
      if (Array.isArray(raw.badges)) {
        for (const b of raw.badges) {
          const target = this.badges.find((x) => x.era === b?.era);
          if (target && typeof b.earned === "boolean") {
            target.earned = b.earned;
            target.earnedAtScore = Number.isFinite(b.earnedAtScore) ? b.earnedAtScore : 0;
          }
        }
      }
      this.recomputeDerivedStats();
    }
    serialize() {
      const buildings = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const b = this.grid[r][c].building;
          if (b) buildings.push({ col: c, row: r, id: b });
        }
      }
      return {
        schemaVersion: 1,
        era: this.era,
        coins: Math.round(this.coins),
        rice: Math.round(this.rice),
        score: Math.round(this.score),
        raftsDelivered: this.raftsDelivered,
        badges: this.badges.map((b) => ({ ...b })),
        buildings
      };
    }
    drainEvents() {
      const out = this.pendingEvents;
      this.pendingEvents = [];
      return out;
    }
    countBuildings(id) {
      let n = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (this.grid[r][c].building === id) n++;
        }
      }
      return n;
    }
    canPlaceBuilding(col, row, id) {
      if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
        return { ok: false, reason: "Outside valley bounds" };
      }
      const def = BUILDINGS[id];
      if (def.era > this.era) {
        return { ok: false, reason: `Unlocks in Era ${def.era}` };
      }
      const tile = this.grid[row][col];
      if (tile.building !== null) {
        return { ok: false, reason: "Tile already occupied" };
      }
      if (!def.allowedTerrain.includes(tile.terrain)) {
        const allowed = def.allowedTerrain.join(" or ");
        return { ok: false, reason: `Requires ${allowed} terrain` };
      }
      if (this.coins < def.cost) {
        return { ok: false, reason: `Needs ${def.cost} Coins` };
      }
      return { ok: true };
    }
    applyToolAt(col, row) {
      if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return false;
      const tile = this.grid[row][col];
      if (this.selectedTool === "demolish") {
        if (!tile.building) return false;
        const refund = Math.round(BUILDINGS[tile.building].cost * 0.5);
        tile.building = null;
        this.coins += refund;
        this.recomputeDerivedStats();
        this.pendingEvents.push({
          type: "demolish",
          col,
          row,
          text: `+${refund} Coins`,
          color: "#f2c45a"
        });
        return true;
      }
      if (this.selectedTool === "launch_raft") {
        return this.launchBambooRaft();
      }
      const id = this.selectedTool;
      const check = this.canPlaceBuilding(col, row, id);
      if (!check.ok) {
        if (check.reason) {
          this.pendingEvents.push({
            type: "toast",
            text: check.reason,
            alert: true
          });
        }
        return false;
      }
      const def = BUILDINGS[id];
      this.coins -= def.cost;
      tile.building = id;
      tile.builtAtTime = this.elapsedTime;
      this.score += 45 + def.era * 15;
      this.recomputeDerivedStats();
      this.pendingEvents.push({
        type: "build",
        col,
        row,
        text: `${def.shortName} Built!`,
        color: "#9cf5c7"
      });
      if (id === "dock") {
        this.launchBambooRaft(true);
      }
      return true;
    }
    launchBambooRaft(freeLaunch = false) {
      if (this.era < 2) {
        this.pendingEvents.push({
          type: "toast",
          text: "Unlock Era 2 (Maritime Trade) to launch bamboo rafts!",
          alert: true
        });
        return false;
      }
      const docks = this.countBuildings("dock");
      if (docks === 0) {
        this.pendingEvents.push({
          type: "toast",
          text: "Build a River Trade Dock on a riverbank first!",
          alert: true
        });
        return false;
      }
      if (this.rafts.length >= 6) {
        this.pendingEvents.push({
          type: "toast",
          text: "River traffic is full! Wait for a raft to deliver."
        });
        return false;
      }
      const cargoRice = freeLaunch ? 6 : Math.min(12, Math.max(3, Math.floor(this.rice * 0.15)));
      if (!freeLaunch && this.rice >= cargoRice) {
        this.rice -= cargoRice;
      }
      const cargoSpice = Math.round(cargoRice * 2 / 3);
      const rewardCoins = 28 + docks * 10 + cargoRice * 2;
      this.rafts.push({
        id: this.nextRaftId++,
        progress: 0.02,
        speed: 0.075 + Math.min(0.04, this.waterLevel * 5e-4),
        cargoRice,
        cargoSpice,
        rewardCoins
      });
      this.pendingEvents.push({
        type: "raft_launch",
        col: 1,
        row: RIVER_CENTER_ROWS[1],
        text: `Raft Launched (${cargoRice}:${cargoSpice})`,
        color: "#88e8f2"
      });
      return true;
    }
    getEngineeringGoalStatus() {
      if (this.era === 1) {
        const paddies = this.countBuildings("paddy");
        const dykes = this.countBuildings("dyke");
        const met2 = paddies >= 3 && dykes >= 2;
        return {
          met: met2,
          progressText: `Paddies ${paddies}/3 \u2022 Dykes ${dykes}/2${met2 ? " \u2014 Ready to Verify!" : ""}`
        };
      }
      if (this.era === 2) {
        const docks = this.countBuildings("dock");
        const met2 = docks >= 2 && this.raftsDelivered >= 3;
        return {
          met: met2,
          progressText: `Docks ${docks}/2 \u2022 Rafts Delivered ${this.raftsDelivered}/3${met2 ? " \u2014 Ready to Verify!" : ""}`
        };
      }
      if (this.era === 3) {
        const mills = this.countBuildings("mill");
        const roofs = this.countBuildings("greenroof");
        const met2 = mills >= 2 && roofs >= 2 && this.smogLevel <= 25;
        return {
          met: met2,
          progressText: `Mills ${mills}/2 \u2022 Green Roofs ${roofs}/2 \u2022 Smog ${Math.round(this.smogLevel)}% (\u226425%)${met2 ? " \u2014 Ready!" : ""}`
        };
      }
      if (this.era === 4) {
        const clinics = this.countBuildings("clinic");
        const waterworks = this.countBuildings("waterworks");
        const met2 = clinics >= 1 && waterworks >= 1 && this.healthIndex >= 85;
        return {
          met: met2,
          progressText: `Clinics ${clinics}/1 \u2022 Waterworks ${waterworks}/1 \u2022 Health ${Math.round(this.healthIndex)}% (\u226585%)${met2 ? " \u2014 Ready!" : ""}`
        };
      }
      const solars = this.countBuildings("solar");
      const hubs = this.countBuildings("civic_hub");
      const met = solars >= 2 && hubs >= 1 && this.cleanGridPct >= 100 && this.smogLevel <= 10;
      const allEarned = this.badges.every((b) => b.earned);
      if (allEarned) {
        return {
          met: false,
          progressText: "All 5 Era Badges Earned! Valley thriving in Solar Sandbox."
        };
      }
      return {
        met,
        progressText: `Solar ${solars}/2 \u2022 Civic Hub ${hubs}/1 \u2022 Grid ${Math.round(this.cleanGridPct)}%${met ? " \u2014 Ready!" : ""}`
      };
    }
    completeCurrentEraMastery() {
      const badge = this.badges.find((b) => b.era === this.era);
      if (badge && !badge.earned) {
        badge.earned = true;
        badge.earnedAtScore = Math.round(this.score);
      }
      this.score += 250 * this.era;
      this.coins += 90 + this.era * 25;
      const unlockedNext = this.era < 5;
      if (this.era < 5) {
        this.era = this.era + 1;
        const eraTool = {
          1: "paddy",
          2: "dock",
          3: "mill",
          4: "clinic",
          5: "solar"
        };
        this.selectedTool = eraTool[this.era];
      }
      this.recomputeDerivedStats();
      this.pendingEvents.push({
        type: "era_unlock",
        text: unlockedNext ? `Era ${this.era}: ${ERAS[this.era].name} Unlocked!` : "Grand Steward Capstone Complete!",
        color: "#f4cd74"
      });
      return unlockedNext;
    }
    recomputeDerivedStats() {
      const dykeCoords = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          this.grid[r][c].protectedByDyke = false;
          if (this.grid[r][c].building === "dyke") {
            dykeCoords.push({ r, c });
          }
        }
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          for (const d of dykeCoords) {
            if (Math.abs(d.r - r) + Math.abs(d.c - c) <= 2) {
              this.grid[r][c].protectedByDyke = true;
              break;
            }
          }
        }
      }
      let pop = 10;
      let cw = 64;
      let healthBase = 72;
      let energyGen = 0;
      let energyDemand = 12;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const b = this.grid[r][c].building;
          if (!b) continue;
          const def = BUILDINGS[b];
          pop += def.popBonus;
          cw += def.cleanWaterBonus;
          healthBase += def.healthBonus;
          if (def.energyMw > 0) energyGen += def.energyMw;
          else if (def.energyMw < 0) energyDemand += Math.abs(def.energyMw);
        }
      }
      this.population = pop;
      this.cleanWater = Math.max(15, Math.min(100, cw - this.smogLevel * 0.25));
      const riceHealthBonus = this.rice >= 20 ? 6 : -8;
      const smogPenalty = this.smogLevel * 0.45;
      const floodPenalty = this.monsoonActive && dykeCoords.length < 2 ? 8 : 0;
      this.healthIndex = Math.max(
        20,
        Math.min(100, healthBase + (this.cleanWater - 65) * 0.25 + riceHealthBonus - smogPenalty - floodPenalty)
      );
      this.cleanGridPct = energyDemand > 0 ? Math.min(100, Math.round(energyGen / energyDemand * 100)) : 0;
    }
    step(dt) {
      if (this.paused || dt <= 0) return;
      const clampedDt = Math.min(dt, 0.25);
      this.elapsedTime += clampedDt;
      const dykes = this.countBuildings("dyke");
      const waterworks = this.countBuildings("waterworks");
      const floodMitigation = dykes * 9 + waterworks * 6;
      if (!this.monsoonActive) {
        this.monsoonTimer -= clampedDt;
        const targetNormalWater = 42 + Math.sin(this.elapsedTime * 0.45) * 5;
        this.waterLevel += (targetNormalWater - this.waterLevel) * clampedDt * 1.4;
        if (this.monsoonTimer <= 0) {
          this.monsoonActive = true;
          this.monsoonDuration = 10;
          this.pendingEvents.push({
            type: "monsoon_start",
            text: dykes >= 2 ? "Monsoon Surge! Your Flood Dykes are holding the river!" : "Monsoon Flood Surge! Build Flood Dykes on riverbanks!",
            alert: dykes < 2
          });
        }
      } else {
        this.monsoonDuration -= clampedDt;
        const peakWater = Math.max(54, 92 - floodMitigation);
        this.waterLevel += (peakWater - this.waterLevel) * clampedDt * 1.1;
        if (this.monsoonDuration <= 0) {
          this.monsoonActive = false;
          this.monsoonTimer = 26;
          this.pendingEvents.push({
            type: "monsoon_end",
            text: "Monsoon receding \u2014 fertile silt enriches the valley!"
          });
        }
      }
      const isFloodHeight = this.waterLevel > 72;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.grid[r][c];
          t.flooded = isFloodHeight && t.terrain === "bank" && !t.protectedByDyke && t.building !== "dyke";
        }
      }
      const docks = this.countBuildings("dock");
      if (this.era >= 2 && docks > 0) {
        this.raftSpawnTimer -= clampedDt;
        if (this.raftSpawnTimer <= 0 && this.rafts.length < Math.min(5, docks + 1)) {
          this.raftSpawnTimer = Math.max(5.5, 11 - docks * 1.8);
          this.launchBambooRaft(true);
        }
      }
      for (let i = this.rafts.length - 1; i >= 0; i--) {
        const raft = this.rafts[i];
        raft.progress += raft.speed * clampedDt;
        if (raft.progress >= 1) {
          this.rafts.splice(i, 1);
          this.raftsDelivered++;
          this.coins += raft.rewardCoins;
          this.score += 60;
          this.pendingEvents.push({
            type: "raft_deliver",
            col: GRID_COLS - 1,
            row: RIVER_CENTER_ROWS[GRID_COLS - 1],
            text: `+${raft.rewardCoins} Trade Coins!`,
            color: "#f4cd74"
          });
        }
      }
      let netSmogRate = 0;
      let millCount = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const b = this.grid[r][c].building;
          if (!b) continue;
          netSmogRate += BUILDINGS[b].smogRate;
          if (b === "mill") millCount++;
        }
      }
      if (millCount === 0) netSmogRate -= 2.5;
      this.smogLevel = Math.max(0, Math.min(100, this.smogLevel + netSmogRate * clampedDt * 0.75));
      const desiredClouds = this.smogLevel > 8 ? Math.min(14, Math.ceil(this.smogLevel / 8)) : 0;
      while (this.smogClouds.length < desiredClouds) {
        this.smogClouds.push({
          id: this.nextCloudId++,
          x: Math.random(),
          y: 0.15 + Math.random() * 0.7,
          vx: 0.015 + Math.random() * 0.02,
          vy: (Math.random() - 0.5) * 8e-3,
          radius: 0.055 + Math.random() * 0.045,
          alpha: 0.25 + Math.random() * 0.25
        });
      }
      while (this.smogClouds.length > desiredClouds) {
        this.smogClouds.pop();
      }
      for (const cloud of this.smogClouds) {
        cloud.x += cloud.vx * clampedDt;
        cloud.y += cloud.vy * clampedDt;
        if (cloud.x > 1.1) cloud.x = -0.1;
        if (cloud.y < 0.08 || cloud.y > 0.92) cloud.vy *= -1;
      }
      this.economyAccum += clampedDt;
      if (this.economyAccum >= 1) {
        this.economyAccum -= 1;
        const smogEfficiency = this.smogLevel > 25 ? Math.max(0.45, 1 - (this.smogLevel - 25) * 8e-3) : 1;
        let coinGain = 1.5;
        let riceGain = 0.5;
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            const tile = this.grid[r][c];
            if (!tile.building) continue;
            const def = BUILDINGS[tile.building];
            const tileMult = tile.flooded ? 0.35 : 1;
            coinGain += def.coinRate * tileMult * smogEfficiency;
            riceGain += def.riceRate * tileMult * (tile.terrain === "bank" && tile.building === "paddy" ? 1.2 : 1);
          }
        }
        this.coins = Math.max(0, this.coins + coinGain);
        this.rice = Math.max(0, this.rice + riceGain);
        this.score += Math.max(1, Math.round((coinGain + Math.max(0, riceGain)) * 0.35));
        this.recomputeDerivedStats();
      }
    }
  };

  // src/ui.ts
  var ValleyUI = class {
    sim;
    audio;
    onStart;
    onNewValley;
    onSaveCheckpoint;
    titleOverlay = document.getElementById("title-overlay");
    uiLayer = document.getElementById("ui-layer");
    startBtn = document.getElementById("start-btn");
    eraNumEl = document.getElementById("hud-era-num");
    eraTitleEl = document.getElementById("hud-era-title");
    eraGoalEl = document.getElementById("hud-era-goal");
    verifyBtn = document.getElementById("verify-btn");
    resCoins = document.getElementById("res-coins");
    resRice = document.getElementById("res-rice");
    resPop = document.getElementById("res-pop");
    resWater = document.getElementById("res-water");
    resSmog = document.getElementById("res-smog");
    resHealth = document.getElementById("res-health");
    resGrid = document.getElementById("res-grid");
    chipWater = document.getElementById("chip-water");
    chipSmog = document.getElementById("chip-smog");
    chipHealth = document.getElementById("chip-health");
    chipGrid = document.getElementById("chip-grid");
    btnBadges = document.getElementById("btn-badges");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    toastBanner = document.getElementById("toast-banner");
    toolbarEl = document.getElementById("build-toolbar");
    toolHintEl = document.getElementById("tool-hint");
    masteryModal = document.getElementById("mastery-modal");
    masteryDomain = document.getElementById("mastery-domain");
    masteryTitle = document.getElementById("mastery-title");
    masteryQuestion = document.getElementById("mastery-question");
    masteryChoices = document.getElementById("mastery-choices");
    masteryFeedback = document.getElementById("mastery-feedback");
    masteryAdvance = document.getElementById("mastery-advance");
    masteryClose = document.getElementById("mastery-close");
    badgesModal = document.getElementById("badges-modal");
    badgesSummary = document.getElementById("badges-summary");
    badgeGrid = document.getElementById("badge-grid");
    badgesClose = document.getElementById("badges-close");
    btnExportCard = document.getElementById("btn-export-card");
    btnNewValley = document.getElementById("btn-new-valley");
    toastTimeout = null;
    lastBuiltEra = 0;
    constructor(sim, audio, callbacks) {
      this.sim = sim;
      this.audio = audio;
      this.onStart = callbacks.onStart;
      this.onNewValley = callbacks.onNewValley;
      this.onSaveCheckpoint = callbacks.onSaveCheckpoint;
      this.bindEvents();
      this.rebuildToolbar();
      this.refreshHud();
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.dismissTitle();
        this.onStart();
      });
      this.verifyBtn.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.openMasteryModal();
      });
      this.masteryClose.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.masteryModal.classList.add("hidden");
        this.sim.paused = false;
      });
      this.masteryAdvance.addEventListener("click", () => {
        this.audio.playSfx("era_unlock");
        const unlockedNext = this.sim.completeCurrentEraMastery();
        this.masteryModal.classList.add("hidden");
        this.sim.paused = false;
        this.rebuildToolbar();
        this.refreshHud();
        this.onSaveCheckpoint();
        if (!unlockedNext) {
          this.openBadgesModal();
        }
      });
      this.btnBadges.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.openBadgesModal();
      });
      this.badgesClose.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.badgesModal.classList.add("hidden");
      });
      this.btnExportCard.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.exportBadgeCardPng();
      });
      this.btnNewValley.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.badgesModal.classList.add("hidden");
        this.onNewValley();
        this.rebuildToolbar();
        this.refreshHud();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "Sound";
      });
      this.btnPause.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.sim.paused = !this.sim.paused;
        this.btnPause.textContent = this.sim.paused ? "Resume" : "Pause";
      });
      window.addEventListener("keydown", (e) => {
        if (this.titleOverlay.classList.contains("hidden") === false) {
          if (e.key === "Enter" || e.key === " ") {
            this.startBtn.click();
          }
          return;
        }
        if (e.key === "m" || e.key === "M") {
          this.btnMute.click();
        } else if (e.key === "b" || e.key === "B") {
          this.openBadgesModal();
        } else if (e.key === " ") {
          e.preventDefault();
          this.btnPause.click();
        } else if (e.key >= "1" && e.key <= "9") {
          const idx = parseInt(e.key, 10) - 1;
          const bId = BUILDING_ORDER[idx];
          if (bId && BUILDINGS[bId].era <= this.sim.era) {
            this.selectTool(bId);
          }
        }
      });
    }
    dismissTitle() {
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
    }
    showToast(text, alert = false) {
      this.toastBanner.textContent = text;
      this.toastBanner.classList.remove("hidden");
      this.toastBanner.classList.toggle("alert", alert);
      if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
      this.toastTimeout = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
      }, 3400);
    }
    selectTool(tool) {
      if (tool === "launch_raft") {
        this.sim.launchBambooRaft(false);
        return;
      }
      this.sim.selectedTool = tool;
      this.audio.playSfx("click", { volume: 0.45 });
      this.updateToolbarActiveState();
    }
    rebuildToolbar() {
      this.lastBuiltEra = this.sim.era;
      this.toolbarEl.innerHTML = "";
      for (const id of BUILDING_ORDER) {
        const def = BUILDINGS[id];
        const locked = def.era > this.sim.era;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tool-btn${locked ? " locked" : ""}${this.sim.selectedTool === id ? " active" : ""}`;
        btn.dataset.tool = id;
        btn.title = `${def.name} (${def.cost} Coins) \u2014 ${def.description}`;
        btn.innerHTML = `
        <span class="tool-era-tag">E${def.era}</span>
        <img src="assets/sprites/${def.spriteKey}.png" alt="${def.shortName}" />
        <span class="tool-name">${def.shortName}</span>
        <span class="tool-cost">${locked ? `Era ${def.era}` : `${def.cost}c`}</span>
      `;
        btn.addEventListener("click", () => {
          if (locked) {
            this.showToast(`Complete Era ${def.era - 1} Mastery to unlock ${def.name}!`, true);
            return;
          }
          this.selectTool(id);
        });
        this.toolbarEl.appendChild(btn);
      }
      const raftLocked = this.sim.era < 2;
      const raftBtn = document.createElement("button");
      raftBtn.type = "button";
      raftBtn.className = `tool-btn${raftLocked ? " locked" : ""}`;
      raftBtn.dataset.tool = "launch_raft";
      raftBtn.title = "Launch a Bamboo Trade Raft along the river current (Era 2+)";
      raftBtn.innerHTML = `
      <span class="tool-era-tag">E2</span>
      <img src="assets/sprites/raft.png" alt="Raft" />
      <span class="tool-name">Send Raft</span>
      <span class="tool-cost">${raftLocked ? "Era 2" : "Trade"}</span>
    `;
      raftBtn.addEventListener("click", () => {
        if (raftLocked) {
          this.showToast("Unlock Era 2 (Maritime Trade) to launch bamboo rafts!", true);
          return;
        }
        this.sim.launchBambooRaft(false);
      });
      this.toolbarEl.appendChild(raftBtn);
      const demoBtn = document.createElement("button");
      demoBtn.type = "button";
      demoBtn.className = `tool-btn${this.sim.selectedTool === "demolish" ? " active" : ""}`;
      demoBtn.dataset.tool = "demolish";
      demoBtn.title = "Clear a structure and refund 50% Coins";
      demoBtn.innerHTML = `
      <div class="tool-icon-glyph">\u2715</div>
      <span class="tool-name">Clear</span>
      <span class="tool-cost">50%</span>
    `;
      demoBtn.addEventListener("click", () => this.selectTool("demolish"));
      this.toolbarEl.appendChild(demoBtn);
      this.updateToolbarActiveState();
    }
    updateToolbarActiveState() {
      const buttons = this.toolbarEl.querySelectorAll(".tool-btn");
      buttons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === this.sim.selectedTool);
      });
      if (this.sim.selectedTool === "demolish") {
        this.toolHintEl.textContent = "Clear Tool: Tap any built structure to remove it and recover 50% Coins.";
        this.toolHintEl.classList.remove("hidden");
      } else if (this.sim.selectedTool !== "launch_raft") {
        const def = BUILDINGS[this.sim.selectedTool];
        this.toolHintEl.textContent = `${def.name} (${def.cost} Coins) \u2014 ${def.description}`;
        this.toolHintEl.classList.remove("hidden");
      } else {
        this.toolHintEl.classList.add("hidden");
      }
    }
    refreshHud() {
      if (this.lastBuiltEra !== this.sim.era) {
        this.rebuildToolbar();
      }
      const eraDef = ERAS[this.sim.era];
      const goal = this.sim.getEngineeringGoalStatus();
      this.eraNumEl.textContent = String(this.sim.era);
      this.eraTitleEl.textContent = `Era ${this.sim.era}: ${eraDef.name}`;
      this.eraGoalEl.textContent = goal.progressText;
      this.verifyBtn.classList.toggle("hidden", !goal.met);
      this.resCoins.textContent = String(Math.floor(this.sim.coins));
      this.resRice.textContent = String(Math.floor(this.sim.rice));
      this.resPop.textContent = String(Math.floor(this.sim.population));
      this.resWater.textContent = `${Math.round(this.sim.waterLevel)}%`;
      this.resSmog.textContent = `${Math.round(this.sim.smogLevel)}%`;
      this.resHealth.textContent = `${Math.round(this.sim.healthIndex)}%`;
      this.resGrid.textContent = `${Math.round(this.sim.cleanGridPct)}%`;
      this.chipWater.classList.toggle("warn", this.sim.waterLevel > 72);
      this.chipSmog.classList.toggle("warn", this.sim.smogLevel > 25);
      this.chipSmog.classList.toggle("good", this.sim.era >= 3 && this.sim.smogLevel <= 15);
      this.chipHealth.classList.toggle("warn", this.sim.healthIndex < 65);
      this.chipHealth.classList.toggle("good", this.sim.healthIndex >= 85);
      this.chipGrid.classList.toggle("good", this.sim.cleanGridPct >= 100);
      const earnedCount = this.sim.badges.filter((b) => b.earned).length;
      this.btnBadges.textContent = `Badges (${earnedCount}/5)`;
      this.btnMute.textContent = this.audio.isMuted() ? "Muted" : "Sound";
      this.btnPause.textContent = this.sim.paused ? "Resume" : "Pause";
    }
    openMasteryModal() {
      const eraDef = ERAS[this.sim.era];
      const ch = eraDef.challenge;
      this.sim.paused = true;
      this.masteryDomain.textContent = ch.domain;
      this.masteryTitle.textContent = `Era ${this.sim.era} Mastery: ${ch.badgeTitle}`;
      this.masteryQuestion.textContent = ch.question;
      this.masteryChoices.innerHTML = "";
      this.masteryFeedback.classList.add("hidden");
      this.masteryAdvance.classList.add("hidden");
      this.masteryAdvance.textContent = this.sim.era < 5 ? `Unlock Era ${this.sim.era + 1}` : "Claim Grand Steward Card";
      ch.choices.forEach((choiceText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = choiceText;
        btn.addEventListener("click", () => {
          if (idx === ch.correctIndex) {
            this.audio.playSfx("coin");
            btn.classList.add("correct");
            this.masteryFeedback.textContent = ch.successNote;
            this.masteryFeedback.className = "modal-feedback success";
            this.masteryAdvance.classList.remove("hidden");
            this.masteryChoices.querySelectorAll(".choice-btn").forEach((b) => b.disabled = true);
          } else {
            this.audio.playSfx("demolish", { volume: 0.45 });
            btn.classList.add("wrong");
            this.masteryFeedback.textContent = `Hint: ${ch.hint}`;
            this.masteryFeedback.className = "modal-feedback hint";
          }
        });
        this.masteryChoices.appendChild(btn);
      });
      this.masteryModal.classList.remove("hidden");
    }
    openBadgesModal() {
      const earnedCount = this.sim.badges.filter((b) => b.earned).length;
      this.badgesSummary.textContent = earnedCount === 5 ? `Grand Valley Steward! All 5 cross-disciplinary eras mastered \u2014 Valley Score: ${Math.round(this.sim.score)} \u2022 Population: ${this.sim.population} \u2022 Clean Grid: ${this.sim.cleanGridPct}%.` : `Progress: ${earnedCount}/5 Era Badges Earned \u2022 Current Valley Score: ${Math.round(this.sim.score)}. Export your personalized mastery card anytime!`;
      this.badgeGrid.innerHTML = "";
      for (const rec of this.sim.badges) {
        const eraDef = ERAS[rec.era];
        const tile = document.createElement("div");
        tile.className = `badge-tile${rec.earned ? " earned" : ""}`;
        tile.innerHTML = `
        <div class="badge-tile-head">
          <span>Era ${rec.era}</span>
          <span>${rec.earned ? "\u2605 Mastered" : "In Progress"}</span>
        </div>
        <div class="badge-tile-name">${eraDef.challenge.badgeTitle}</div>
        <div class="badge-tile-skill">${eraDef.challenge.badgeSkill}</div>
      `;
        this.badgeGrid.appendChild(tile);
      }
      this.badgesModal.classList.remove("hidden");
    }
    exportBadgeCardPng() {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 700;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const grad = ctx.createLinearGradient(0, 0, 1200, 700);
      grad.addColorStop(0, "#142620");
      grad.addColorStop(0.5, "#1d362d");
      grad.addColorStop(1, "#11201b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 700);
      ctx.strokeStyle = "#f2c45a";
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, 1152, 652);
      ctx.strokeStyle = "rgba(242, 196, 90, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 38, 1124, 624);
      ctx.fillStyle = "#49c5d3";
      ctx.font = "bold 20px VarelaRound, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SURYA-MEKHA RIVER VALLEY \u2022 CROSS-DISCIPLINARY CAPSTONE", 600, 90);
      ctx.fillStyle = "#f4cd74";
      ctx.font = "bold 48px Spectral, serif";
      ctx.fillText("River Valley Steward Mastery Card", 600, 148);
      const earnedCount = this.sim.badges.filter((b) => b.earned).length;
      ctx.fillStyle = "#e8f1e4";
      ctx.font = "22px VarelaRound, sans-serif";
      ctx.fillText(
        `Badges Earned: ${earnedCount} / 5   \u2022   Valley Score: ${Math.round(this.sim.score)}   \u2022   Population: ${this.sim.population}   \u2022   Clean Grid: ${this.sim.cleanGridPct}%`,
        600,
        195
      );
      const cardW = 204;
      const cardH = 310;
      const gap = 20;
      const startX = (1200 - (5 * cardW + 4 * gap)) / 2;
      const startY = 245;
      this.sim.badges.forEach((rec, i) => {
        const x = startX + i * (cardW + gap);
        const y = startY;
        const eraDef = ERAS[rec.era];
        ctx.fillStyle = rec.earned ? "rgba(72, 201, 138, 0.2)" : "rgba(255, 255, 255, 0.05)";
        ctx.strokeStyle = rec.earned ? "#f2c45a" : "rgba(229, 187, 108, 0.25)";
        ctx.lineWidth = rec.earned ? 3 : 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = rec.earned ? "#f2c45a" : "#354840";
        ctx.beginPath();
        ctx.arc(x + cardW / 2, y + 72, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rec.earned ? "#18241e" : "#96a69c";
        ctx.font = "bold 28px Spectral, serif";
        ctx.fillText(rec.earned ? "\u2605" : String(rec.era), x + cardW / 2, y + 82);
        ctx.fillStyle = "#49c5d3";
        ctx.font = "bold 14px VarelaRound, sans-serif";
        ctx.fillText(`ERA ${rec.era}`, x + cardW / 2, y + 132);
        ctx.fillStyle = "#f4cd74";
        ctx.font = "bold 18px Spectral, serif";
        ctx.fillText(eraDef.challenge.badgeTitle, x + cardW / 2, y + 165, cardW - 20);
        ctx.fillStyle = "#d3dfd1";
        ctx.font = "14px VarelaRound, sans-serif";
        ctx.fillText(eraDef.challenge.badgeSkill, x + cardW / 2, y + 202, cardW - 22);
        ctx.fillStyle = rec.earned ? "#9cf5c7" : "#8d9b92";
        ctx.font = "bold 15px VarelaRound, sans-serif";
        ctx.fillText(rec.earned ? "VERIFIED" : "LOCKED", x + cardW / 2, y + 265);
      });
      ctx.fillStyle = "#9bb0a4";
      ctx.font = "16px VarelaRound, sans-serif";
      ctx.fillText("Awarded for cross-disciplinary mastery in Science, Mathematics, History, Civics & Clean-Grid Economics", 600, 622);
      const link = document.createElement("a");
      link.download = "river-valley-steward-mastery-card.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      this.showToast("Personalized Mastery Badge Card exported as PNG!");
    }
  };

  // src/main.ts
  var SAVE_KEY = "river_valley_steward_save_v1";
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
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new ValleySimulation();
    const audio = new ValleyAudio();
    audio.preload().catch(() => {
    });
    const saved = await loadState(SAVE_KEY, null);
    if (saved && typeof saved === "object" && saved.schemaVersion === 1) {
      sim.hydrate(saved);
    }
    let screenState = "title";
    const scene = new ValleyScene();
    const ui = new ValleyUI(sim, audio, {
      onStart: () => {
        screenState = "playing";
        sim.paused = false;
        ui.refreshHud();
      },
      onNewValley: () => {
        sim.resetNewValley();
        deleteState(SAVE_KEY).catch(() => {
        });
        ui.showToast("Started a fresh Surya-Mekha River Valley!");
      },
      onSaveCheckpoint: () => {
        saveState(SAVE_KEY, sim.serialize()).catch(() => {
        });
      }
    });
    sim.paused = true;
    scene.setCallbacks(
      sim,
      (col, row) => {
        if (screenState !== "playing") return;
        audio.unlockAndStartBgm();
        const changed = sim.applyToolAt(col, row);
        if (changed) {
          saveState(SAVE_KEY, sim.serialize()).catch(() => {
          });
        }
        processSimEvents();
        ui.refreshHud();
      },
      () => {
      }
    );
    function processSimEvents() {
      const events = sim.drainEvents();
      for (const ev of events) {
        if (ev.type === "build") {
          audio.playSfx("build");
          if (ev.col !== void 0 && ev.row !== void 0 && ev.text) {
            scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
          }
        } else if (ev.type === "demolish") {
          audio.playSfx("demolish");
          if (ev.col !== void 0 && ev.row !== void 0 && ev.text) {
            scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
          }
        } else if (ev.type === "raft_launch") {
          audio.playSfx("splash");
          if (ev.col !== void 0 && ev.row !== void 0 && ev.text) {
            scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
          }
        } else if (ev.type === "raft_deliver") {
          audio.playSfx("coin");
          if (ev.col !== void 0 && ev.row !== void 0 && ev.text) {
            scene.spawnFloatingText(ev.col, ev.row, ev.text, ev.color);
          }
        } else if (ev.type === "monsoon_start") {
          audio.playSfx("monsoon");
          if (ev.text) ui.showToast(ev.text, Boolean(ev.alert));
        } else if (ev.type === "monsoon_end" || ev.type === "toast") {
          if (ev.text) ui.showToast(ev.text, Boolean(ev.alert));
        } else if (ev.type === "era_unlock") {
          if (ev.text) ui.showToast(ev.text, false);
        }
      }
    }
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#172722",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    let hudRefreshAccum = 0;
    game.events.on("step", (_time, deltaMs) => {
      const dt = Math.min(deltaMs / 1e3, 0.1);
      if (screenState === "playing") {
        sim.step(dt);
        processSimEvents();
        hudRefreshAccum += dt;
        if (hudRefreshAccum >= 0.2) {
          hudRefreshAccum = 0;
          ui.refreshHud();
        }
      }
    });
    registerAutoSave(
      () => ({
        [SAVE_KEY]: sim.serialize()
      }),
      { intervalMs: 12e3 }
    );
    const syncWindowState = () => {
      const goal = sim.getEngineeringGoalStatus();
      return {
        screen: screenState,
        score: Math.round(sim.score),
        era: sim.era,
        coins: Math.floor(sim.coins),
        rice: Math.floor(sim.rice),
        population: Math.floor(sim.population),
        waterLevel: Math.round(sim.waterLevel),
        smogLevel: Math.round(sim.smogLevel),
        healthIndex: Math.round(sim.healthIndex),
        cleanGridPct: Math.round(sim.cleanGridPct),
        monsoonActive: sim.monsoonActive,
        engineeringGoalMet: goal.met,
        badgesEarned: sim.badges.filter((b) => b.earned).length,
        raftsDelivered: sim.raftsDelivered,
        selectedTool: sim.selectedTool,
        paused: sim.paused
      };
    };
    window.game = {
      get state() {
        return syncWindowState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        const wasPaused = sim.paused;
        sim.paused = false;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        sim.paused = wasPaused;
        processSimEvents();
        ui.refreshHud();
      },
      pause() {
        sim.paused = true;
        ui.refreshHud();
      },
      resume() {
        sim.paused = false;
        ui.refreshHud();
      },
      startGame() {
        screenState = "playing";
        sim.paused = false;
        ui.dismissTitle();
        ui.refreshHud();
      },
      openMasteryModal() {
        ui.openMasteryModal();
      },
      openBadgesModal() {
        ui.openBadgesModal();
      }
    };
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXd4MUg3SS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9WYWxsZXlTY2VuZS50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgZGVsZXRlU3RhdGUsIGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBWYWxsZXlBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVmFsbGV5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9WYWxsZXlTY2VuZSc7XG5pbXBvcnQgeyBTYXZlZFZhbGxleURhdGEsIFZhbGxleVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgVmFsbGV5VUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAncml2ZXJfdmFsbGV5X3N0ZXdhcmRfc2F2ZV92MSc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChuOiBzdHJpbmcpID0+IGFueSB9IH0pXG4gICAgPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKHRoaXM6IGFueSwgY3R4OiBhbnksIGdvOiBhbnksIGVsOiBhbnkpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICBpZiAoaHdSZXBlYXQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgZm9udCBsb2FkaW5nIHRpbWVvdXRcbiAgICB9XG4gIH1cblxuICBjb25zdCBzaW0gPSBuZXcgVmFsbGV5U2ltdWxhdGlvbigpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBWYWxsZXlBdWRpbygpO1xuICBhdWRpby5wcmVsb2FkKCkuY2F0Y2goKCkgPT4ge30pO1xuXG4gIC8vIEh5ZHJhdGUgc2F2ZWQgdmFsbGV5IHByb2dyZXNzIGlmIHByZXNlbnRcbiAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRWYWxsZXlEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0JyAmJiBzYXZlZC5zY2hlbWFWZXJzaW9uID09PSAxKSB7XG4gICAgc2ltLmh5ZHJhdGUoc2F2ZWQpO1xuICB9XG5cbiAgbGV0IHNjcmVlblN0YXRlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIGNvbnN0IHNjZW5lID0gbmV3IFZhbGxleVNjZW5lKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgVmFsbGV5VUkoc2ltLCBhdWRpbywge1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIHNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdWkucmVmcmVzaEh1ZCgpO1xuICAgIH0sXG4gICAgb25OZXdWYWxsZXk6ICgpID0+IHtcbiAgICAgIHNpbS5yZXNldE5ld1ZhbGxleSgpO1xuICAgICAgZGVsZXRlU3RhdGUoU0FWRV9LRVkpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIHVpLnNob3dUb2FzdCgnU3RhcnRlZCBhIGZyZXNoIFN1cnlhLU1la2hhIFJpdmVyIFZhbGxleSEnKTtcbiAgICB9LFxuICAgIG9uU2F2ZUNoZWNrcG9pbnQ6ICgpID0+IHtcbiAgICAgIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2ltLnNlcmlhbGl6ZSgpKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfSk7XG5cbiAgLy8gUGF1c2Ugc2ltdWxhdGlvbiB1bnRpbCBwbGF5ZXIgY2xpY2tzIEJlZ2luIFN0ZXdhcmRzaGlwXG4gIHNpbS5wYXVzZWQgPSB0cnVlO1xuXG4gIHNjZW5lLnNldENhbGxiYWNrcyhcbiAgICBzaW0sXG4gICAgKGNvbCwgcm93KSA9PiB7XG4gICAgICBpZiAoc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IGNoYW5nZWQgPSBzaW0uYXBwbHlUb29sQXQoY29sLCByb3cpO1xuICAgICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgICAgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzaW0uc2VyaWFsaXplKCkpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICAgIHByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgIHVpLnJlZnJlc2hIdWQoKTtcbiAgICB9LFxuICAgICgpID0+IHtcbiAgICAgIC8vIEhvdmVyIGhhbmRsZWQgaW4gVmFsbGV5U2NlbmVcbiAgICB9XG4gICk7XG5cbiAgZnVuY3Rpb24gcHJvY2Vzc1NpbUV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBldmVudHMgPSBzaW0uZHJhaW5FdmVudHMoKTtcbiAgICBmb3IgKGNvbnN0IGV2IG9mIGV2ZW50cykge1xuICAgICAgaWYgKGV2LnR5cGUgPT09ICdidWlsZCcpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnYnVpbGQnKTtcbiAgICAgICAgaWYgKGV2LmNvbCAhPT0gdW5kZWZpbmVkICYmIGV2LnJvdyAhPT0gdW5kZWZpbmVkICYmIGV2LnRleHQpIHtcbiAgICAgICAgICBzY2VuZS5zcGF3bkZsb2F0aW5nVGV4dChldi5jb2wsIGV2LnJvdywgZXYudGV4dCwgZXYuY29sb3IpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdkZW1vbGlzaCcpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnZGVtb2xpc2gnKTtcbiAgICAgICAgaWYgKGV2LmNvbCAhPT0gdW5kZWZpbmVkICYmIGV2LnJvdyAhPT0gdW5kZWZpbmVkICYmIGV2LnRleHQpIHtcbiAgICAgICAgICBzY2VuZS5zcGF3bkZsb2F0aW5nVGV4dChldi5jb2wsIGV2LnJvdywgZXYudGV4dCwgZXYuY29sb3IpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LnR5cGUgPT09ICdyYWZ0X2xhdW5jaCcpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnc3BsYXNoJyk7XG4gICAgICAgIGlmIChldi5jb2wgIT09IHVuZGVmaW5lZCAmJiBldi5yb3cgIT09IHVuZGVmaW5lZCAmJiBldi50ZXh0KSB7XG4gICAgICAgICAgc2NlbmUuc3Bhd25GbG9hdGluZ1RleHQoZXYuY29sLCBldi5yb3csIGV2LnRleHQsIGV2LmNvbG9yKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldi50eXBlID09PSAncmFmdF9kZWxpdmVyJykge1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCdjb2luJyk7XG4gICAgICAgIGlmIChldi5jb2wgIT09IHVuZGVmaW5lZCAmJiBldi5yb3cgIT09IHVuZGVmaW5lZCAmJiBldi50ZXh0KSB7XG4gICAgICAgICAgc2NlbmUuc3Bhd25GbG9hdGluZ1RleHQoZXYuY29sLCBldi5yb3csIGV2LnRleHQsIGV2LmNvbG9yKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnbW9uc29vbl9zdGFydCcpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnbW9uc29vbicpO1xuICAgICAgICBpZiAoZXYudGV4dCkgdWkuc2hvd1RvYXN0KGV2LnRleHQsIEJvb2xlYW4oZXYuYWxlcnQpKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYudHlwZSA9PT0gJ21vbnNvb25fZW5kJyB8fCBldi50eXBlID09PSAndG9hc3QnKSB7XG4gICAgICAgIGlmIChldi50ZXh0KSB1aS5zaG93VG9hc3QoZXYudGV4dCwgQm9vbGVhbihldi5hbGVydCkpO1xuICAgICAgfSBlbHNlIGlmIChldi50eXBlID09PSAnZXJhX3VubG9jaycpIHtcbiAgICAgICAgaWYgKGV2LnRleHQpIHVpLnNob3dUb2FzdChldi50ZXh0LCBmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxNzI3MjInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gU3RlcCBzaW11bGF0aW9uIGRldGVybWluaXN0aWNhbGx5IGluc2lkZSBQaGFzZXIncyBwcmVzdGVwIGxvb3BcbiAgbGV0IGh1ZFJlZnJlc2hBY2N1bSA9IDA7XG4gIGdhbWUuZXZlbnRzLm9uKCdzdGVwJywgKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMSk7XG4gICAgaWYgKHNjcmVlblN0YXRlID09PSAncGxheWluZycpIHtcbiAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIHByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgIGh1ZFJlZnJlc2hBY2N1bSArPSBkdDtcbiAgICAgIGlmIChodWRSZWZyZXNoQWNjdW0gPj0gMC4yKSB7XG4gICAgICAgIGh1ZFJlZnJlc2hBY2N1bSA9IDA7XG4gICAgICAgIHVpLnJlZnJlc2hIdWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG8tc2F2ZVxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBbU0FWRV9LRVldOiBzaW0uc2VyaWFsaXplKCksXG4gICAgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3Qgc3luY1dpbmRvd1N0YXRlID0gKCkgPT4ge1xuICAgIGNvbnN0IGdvYWwgPSBzaW0uZ2V0RW5naW5lZXJpbmdHb2FsU3RhdHVzKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogc2NyZWVuU3RhdGUsXG4gICAgICBzY29yZTogTWF0aC5yb3VuZChzaW0uc2NvcmUpLFxuICAgICAgZXJhOiBzaW0uZXJhLFxuICAgICAgY29pbnM6IE1hdGguZmxvb3Ioc2ltLmNvaW5zKSxcbiAgICAgIHJpY2U6IE1hdGguZmxvb3Ioc2ltLnJpY2UpLFxuICAgICAgcG9wdWxhdGlvbjogTWF0aC5mbG9vcihzaW0ucG9wdWxhdGlvbiksXG4gICAgICB3YXRlckxldmVsOiBNYXRoLnJvdW5kKHNpbS53YXRlckxldmVsKSxcbiAgICAgIHNtb2dMZXZlbDogTWF0aC5yb3VuZChzaW0uc21vZ0xldmVsKSxcbiAgICAgIGhlYWx0aEluZGV4OiBNYXRoLnJvdW5kKHNpbS5oZWFsdGhJbmRleCksXG4gICAgICBjbGVhbkdyaWRQY3Q6IE1hdGgucm91bmQoc2ltLmNsZWFuR3JpZFBjdCksXG4gICAgICBtb25zb29uQWN0aXZlOiBzaW0ubW9uc29vbkFjdGl2ZSxcbiAgICAgIGVuZ2luZWVyaW5nR29hbE1ldDogZ29hbC5tZXQsXG4gICAgICBiYWRnZXNFYXJuZWQ6IHNpbS5iYWRnZXMuZmlsdGVyKChiKSA9PiBiLmVhcm5lZCkubGVuZ3RoLFxuICAgICAgcmFmdHNEZWxpdmVyZWQ6IHNpbS5yYWZ0c0RlbGl2ZXJlZCxcbiAgICAgIHNlbGVjdGVkVG9vbDogc2ltLnNlbGVjdGVkVG9vbCxcbiAgICAgIHBhdXNlZDogc2ltLnBhdXNlZCxcbiAgICB9O1xuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzeW5jV2luZG93U3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgY29uc3Qgd2FzUGF1c2VkID0gc2ltLnBhdXNlZDtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICB9XG4gICAgICBzaW0ucGF1c2VkID0gd2FzUGF1c2VkO1xuICAgICAgcHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgICAgdWkucmVmcmVzaEh1ZCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHVpLnJlZnJlc2hIdWQoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHVpLnJlZnJlc2hIdWQoKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdWkuZGlzbWlzc1RpdGxlKCk7XG4gICAgICB1aS5yZWZyZXNoSHVkKCk7XG4gICAgfSxcbiAgICBvcGVuTWFzdGVyeU1vZGFsKCkge1xuICAgICAgdWkub3Blbk1hc3RlcnlNb2RhbCgpO1xuICAgIH0sXG4gICAgb3BlbkJhZGdlc01vZGFsKCkge1xuICAgICAgdWkub3BlbkJhZGdlc01vZGFsKCk7XG4gICAgfSxcbiAgfTtcbn1cblxuYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdidWlsZCdcbiAgfCAnY2xpY2snXG4gIHwgJ3NwbGFzaCdcbiAgfCAnY29pbidcbiAgfCAnbW9uc29vbidcbiAgfCAnZXJhX3VubG9jaydcbiAgfCAnZGVtb2xpc2gnO1xuXG5leHBvcnQgY2xhc3MgVmFsbGV5QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3JpdmVyX3ZhbGxleV9zdGV3YXJkX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNzAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV92YWxsZXkubXAzJyxcbiAgICAgIGJ1aWxkOiAnYXNzZXRzL2F1ZGlvL3NmeF9idWlsZC53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBzcGxhc2g6ICdhc3NldHMvYXVkaW8vc2Z4X3NwbGFzaC53YXYnLFxuICAgICAgY29pbjogJ2Fzc2V0cy9hdWRpby9zZnhfY29pbi53YXYnLFxuICAgICAgbW9uc29vbjogJ2Fzc2V0cy9hdWRpby9zZnhfbW9uc29vbi53YXYnLFxuICAgICAgZXJhX3VubG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfZXJhX3VubG9jay53YXYnLFxuICAgICAgZGVtb2xpc2g6ICdhc3NldHMvYXVkaW8vc2Z4X2RlbW9saXNoLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNjUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA2LFxuICAgIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBCVUlMRElOR1MsIEVSQVMsIEdSSURfQ09MUywgR1JJRF9ST1dTLCBSSVZFUl9DRU5URVJfUk9XUyB9IGZyb20gJy4uL2RhdGEnO1xuaW1wb3J0IHsgVmFsbGV5U2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQnVpbGRpbmdJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgVElMRV9TSVpFID0gNzI7XG5jb25zdCBXT1JMRF9XID0gR1JJRF9DT0xTICogVElMRV9TSVpFO1xuY29uc3QgV09STERfSCA9IEdSSURfUk9XUyAqIFRJTEVfU0laRTtcblxuZXhwb3J0IGNsYXNzIFZhbGxleVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBWYWxsZXlTaW11bGF0aW9uO1xuICBwcml2YXRlIG9uVGlsZUNsaWNrITogKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcikgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbkhvdmVyVGlsZSE6IChjb2w6IG51bWJlciB8IG51bGwsIHJvdzogbnVtYmVyIHwgbnVsbCkgPT4gdm9pZDtcblxuICBwcml2YXRlIHdhdGVyVGlsZVNwcml0ZXM6IEFycmF5PHsgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTsgYmFzZVg6IG51bWJlcjsgYmFzZVk6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIHdhdGVyU2Nyb2xsWCA9IDA7XG4gIHByaXZhdGUgYnVpbGRpbmdTcHJpdGVzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHJhZnRTcHJpdGVzOiBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHNtb2dHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3ZWF0aGVyR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZW5lcmd5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaG92ZXJHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBhdG1vc3BoZXJlUmVjdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgcmFpbkRyb3BzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBsZW46IG51bWJlcjsgc3BlZWQ6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGhvdmVyQ29sOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlclJvdzogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ1ZhbGxleVNjZW5lJyk7XG4gIH1cblxuICBzZXRDYWxsYmFja3MoXG4gICAgc2ltOiBWYWxsZXlTaW11bGF0aW9uLFxuICAgIG9uVGlsZUNsaWNrOiAoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKSA9PiB2b2lkLFxuICAgIG9uSG92ZXJUaWxlOiAoY29sOiBudW1iZXIgfCBudWxsLCByb3c6IG51bWJlciB8IG51bGwpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5vblRpbGVDbGljayA9IG9uVGlsZUNsaWNrO1xuICAgIHRoaXMub25Ib3ZlclRpbGUgPSBvbkhvdmVyVGlsZTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0ZXJyYWluX2dyYXNzJywgJ2Fzc2V0cy90ZXJyYWluX2dyYXNzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGVycmFpbl9oaWdobGFuZCcsICdhc3NldHMvdGVycmFpbl9oaWdobGFuZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RlcnJhaW5fd2F0ZXInLCAnYXNzZXRzL3RlcnJhaW5fd2F0ZXIucG5nJyk7XG5cbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BhZGR5JywgJ2Fzc2V0cy9zcHJpdGVzL3BhZGR5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZHlrZScsICdhc3NldHMvc3ByaXRlcy9keWtlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlsbGFnZScsICdhc3NldHMvc3ByaXRlcy92aWxsYWdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZG9jaycsICdhc3NldHMvc3ByaXRlcy9kb2NrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmFmdCcsICdhc3NldHMvc3ByaXRlcy9yYWZ0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWlsbCcsICdhc3NldHMvc3ByaXRlcy9taWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ3JlZW5yb29mJywgJ2Fzc2V0cy9zcHJpdGVzL2dyZWVucm9vZi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NsaW5pYycsICdhc3NldHMvc3ByaXRlcy9jbGluaWMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3YXRlcndvcmtzJywgJ2Fzc2V0cy9zcHJpdGVzL3dhdGVyd29ya3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzb2xhcicsICdhc3NldHMvc3ByaXRlcy9zb2xhci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NpdmljX2h1YicsICdhc3NldHMvc3ByaXRlcy9jaXZpY19odWIucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5idWlsZGluZ1Nwcml0ZXMuY2xlYXIoKTtcbiAgICB0aGlzLnJhZnRTcHJpdGVzLmNsZWFyKCk7XG4gICAgdGhpcy5ob3ZlckNvbCA9IG51bGw7XG4gICAgdGhpcy5ob3ZlclJvdyA9IG51bGw7XG5cbiAgICAvLyAxLiBCYXNlIHNlYW1sZXNzIG1lYWRvdyBncmFzcyBhY3Jvc3MgdGhlIGVudGlyZSB2YWxsZXlcbiAgICB0aGlzLmFkZFxuICAgICAgLnRpbGVTcHJpdGUoV09STERfVyAvIDIsIFdPUkxEX0ggLyAyLCBXT1JMRF9XLCBXT1JMRF9ILCAndGVycmFpbl9ncmFzcycpXG4gICAgICAuc2V0VGlsZVNjYWxlKDAuMjgsIDAuMjgpXG4gICAgICAuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyAyLiBSZW5kZXIgaGlnaGxhbmQgcGxhdGVhdXMsIGZlcnRpbGUgcml2ZXJiYW5rcywgYW5kIGFuaW1hdGVkIHJpdmVyIHdhdGVyIHRpbGVzIHNlYW1sZXNzbHlcbiAgICBjb25zdCB0ZXJyYWluR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLndhdGVyVGlsZVNwcml0ZXMgPSBbXTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdyaWRbcl1bY107XG4gICAgICAgIGNvbnN0IGN4ID0gYyAqIFRJTEVfU0laRSArIFRJTEVfU0laRSAvIDI7XG4gICAgICAgIGNvbnN0IGN5ID0gciAqIFRJTEVfU0laRSArIFRJTEVfU0laRSAvIDI7XG5cbiAgICAgICAgaWYgKHRpbGUudGVycmFpbiA9PT0gJ2hpZ2hsYW5kJykge1xuICAgICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgICAudGlsZVNwcml0ZShjeCwgY3ksIFRJTEVfU0laRSArIDEsIFRJTEVfU0laRSArIDEsICd0ZXJyYWluX2hpZ2hsYW5kJylcbiAgICAgICAgICAgIC5zZXRUaWxlU2NhbGUoMC4yNiwgMC4yNilcbiAgICAgICAgICAgIC5zZXRUaWxlUG9zaXRpb24oYyAqIFRJTEVfU0laRSwgciAqIFRJTEVfU0laRSlcbiAgICAgICAgICAgIC5zZXREZXB0aCgyKTtcbiAgICAgICAgICAvLyBTdWJ0bGUgd2FybSByaWRnZSBoaWdobGlnaHRcbiAgICAgICAgICB0ZXJyYWluR2Z4LmxpbmVTdHlsZSgyLCAweGU4YzQ3YSwgMC4yOCk7XG4gICAgICAgICAgdGVycmFpbkdmeC5zdHJva2VSZWN0KGMgKiBUSUxFX1NJWkUgKyAxLCByICogVElMRV9TSVpFICsgMSwgVElMRV9TSVpFIC0gMiwgVElMRV9TSVpFIC0gMik7XG4gICAgICAgIH0gZWxzZSBpZiAodGlsZS50ZXJyYWluID09PSAncml2ZXInKSB7XG4gICAgICAgICAgY29uc3Qgd3RzID0gdGhpcy5hZGRcbiAgICAgICAgICAgIC50aWxlU3ByaXRlKGN4LCBjeSwgVElMRV9TSVpFICsgMiwgVElMRV9TSVpFICsgMiwgJ3RlcnJhaW5fd2F0ZXInKVxuICAgICAgICAgICAgLnNldFRpbGVTY2FsZSgwLjMyLCAwLjMyKVxuICAgICAgICAgICAgLnNldFRpbGVQb3NpdGlvbihjICogVElMRV9TSVpFLCByICogVElMRV9TSVpFKVxuICAgICAgICAgICAgLnNldERlcHRoKDMpO1xuICAgICAgICAgIHRoaXMud2F0ZXJUaWxlU3ByaXRlcy5wdXNoKHsgc3ByaXRlOiB3dHMsIGJhc2VYOiBjICogVElMRV9TSVpFLCBiYXNlWTogciAqIFRJTEVfU0laRSB9KTtcblxuICAgICAgICAgIC8vIFNvZnQgcmVjZXNzZWQgcml2ZXJiYW5rIGVkZ2Ugd2hlcmUgcml2ZXIgbWVldHMgbGFuZFxuICAgICAgICAgIHRlcnJhaW5HZngubGluZVN0eWxlKDMsIDB4MTY0YTRkLCAwLjQ1KTtcbiAgICAgICAgICBpZiAociA+IDAgJiYgdGhpcy5zaW0uZ3JpZFtyIC0gMV1bY10udGVycmFpbiAhPT0gJ3JpdmVyJykge1xuICAgICAgICAgICAgdGVycmFpbkdmeC5saW5lQmV0d2VlbihjICogVElMRV9TSVpFLCByICogVElMRV9TSVpFICsgMSwgKGMgKyAxKSAqIFRJTEVfU0laRSwgciAqIFRJTEVfU0laRSArIDEpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAociA8IEdSSURfUk9XUyAtIDEgJiYgdGhpcy5zaW0uZ3JpZFtyICsgMV1bY10udGVycmFpbiAhPT0gJ3JpdmVyJykge1xuICAgICAgICAgICAgdGVycmFpbkdmeC5saW5lQmV0d2VlbihjICogVElMRV9TSVpFLCAociArIDEpICogVElMRV9TSVpFIC0gMSwgKGMgKyAxKSAqIFRJTEVfU0laRSwgKHIgKyAxKSAqIFRJTEVfU0laRSAtIDEpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICh0aWxlLnRlcnJhaW4gPT09ICdiYW5rJykge1xuICAgICAgICAgIC8vIEZlcnRpbGUgZ29sZGVuLWxvYW0gcml2ZXJiYW5rIHRpbnQgJiBzb2Z0IHNob3JlbGluZSBtYXJrZXJcbiAgICAgICAgICB0ZXJyYWluR2Z4LmZpbGxTdHlsZSgweGQ5YzI3YSwgMC4xNCk7XG4gICAgICAgICAgdGVycmFpbkdmeC5maWxsUmVjdChjICogVElMRV9TSVpFLCByICogVElMRV9TSVpFLCBUSUxFX1NJWkUsIFRJTEVfU0laRSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTdWJ0bGUgYXRsYXMgZ3JpZGxpbmVzXG4gICAgICAgIHRlcnJhaW5HZngubGluZVN0eWxlKDEsIDB4MTQyNjFlLCB0aWxlLnRlcnJhaW4gPT09ICdyaXZlcicgPyAwLjEgOiAwLjE4KTtcbiAgICAgICAgdGVycmFpbkdmeC5zdHJva2VSZWN0KGMgKiBUSUxFX1NJWkUsIHIgKiBUSUxFX1NJWkUsIFRJTEVfU0laRSwgVElMRV9TSVpFKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBPcm5hdGUgZ29sZGVuLXRlYWsgYXRsYXMgYm9yZGVyIGFyb3VuZCB0aGUgdmFsbGV5IG1hcFxuICAgIHRlcnJhaW5HZngubGluZVN0eWxlKDUsIDB4Yzg5YjRiLCAwLjg1KTtcbiAgICB0ZXJyYWluR2Z4LnN0cm9rZVJlY3QoLTIuNSwgLTIuNSwgV09STERfVyArIDUsIFdPUkxEX0ggKyA1KTtcblxuICAgIC8vIDMuIENsZWFuLWdyaWQgZW5lcmd5IGxpbmVzLCBob3ZlciBoaWdobGlnaHQsIHNtb2cgY2xvdWRzLCBtb25zb29uIHJhaW4sIGVyYSBhdG1vc3BoZXJlIHRpbnRcbiAgICB0aGlzLmVuZXJneUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0Mik7XG4gICAgdGhpcy5ob3ZlckdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0NSk7XG4gICAgdGhpcy5zbW9nR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDU1KTtcbiAgICB0aGlzLndlYXRoZXJHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNjApO1xuICAgIHRoaXMuYXRtb3NwaGVyZVJlY3QgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsIFdPUkxEX1csIFdPUkxEX0gsIDB4ZmZkY2E4LCAwLjA1KVxuICAgICAgLnNldERlcHRoKDY1KTtcblxuICAgIC8vIFByZS1zZWVkIHJhaW5kcm9wIGFycmF5XG4gICAgdGhpcy5yYWluRHJvcHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY0OyBpKyspIHtcbiAgICAgIHRoaXMucmFpbkRyb3BzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogV09STERfVyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIFdPUkxEX0gsXG4gICAgICAgIGxlbjogMTIgKyBNYXRoLnJhbmRvbSgpICogMTQsXG4gICAgICAgIHNwZWVkOiAzODAgKyBNYXRoLnJhbmRvbSgpICogMjAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNC4gUG9pbnRlciBpbnRlcmFjdGlvbiAoY2xpY2svdGFwIGFuZCBob3ZlcilcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgY29uc3Qgd29ybGRQdCA9IHRoaXMuY2FtZXJhcy5tYWluLmdldFdvcmxkUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgY29uc3QgY29sID0gTWF0aC5mbG9vcih3b3JsZFB0LnggLyBUSUxFX1NJWkUpO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcih3b3JsZFB0LnkgLyBUSUxFX1NJWkUpO1xuICAgICAgaWYgKGNvbCA+PSAwICYmIGNvbCA8IEdSSURfQ09MUyAmJiByb3cgPj0gMCAmJiByb3cgPCBHUklEX1JPV1MpIHtcbiAgICAgICAgaWYgKGNvbCAhPT0gdGhpcy5ob3ZlckNvbCB8fCByb3cgIT09IHRoaXMuaG92ZXJSb3cpIHtcbiAgICAgICAgICB0aGlzLmhvdmVyQ29sID0gY29sO1xuICAgICAgICAgIHRoaXMuaG92ZXJSb3cgPSByb3c7XG4gICAgICAgICAgdGhpcy5vbkhvdmVyVGlsZShjb2wsIHJvdyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5ob3ZlckNvbCAhPT0gbnVsbCB8fCB0aGlzLmhvdmVyUm93ICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMuaG92ZXJDb2wgPSBudWxsO1xuICAgICAgICB0aGlzLmhvdmVyUm93ID0gbnVsbDtcbiAgICAgICAgdGhpcy5vbkhvdmVyVGlsZShudWxsLCBudWxsKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBjb25zdCB3b3JsZFB0ID0gdGhpcy5jYW1lcmFzLm1haW4uZ2V0V29ybGRQb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKHdvcmxkUHQueCAvIFRJTEVfU0laRSk7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKHdvcmxkUHQueSAvIFRJTEVfU0laRSk7XG4gICAgICBpZiAoY29sID49IDAgJiYgY29sIDwgR1JJRF9DT0xTICYmIHJvdyA+PSAwICYmIHJvdyA8IEdSSURfUk9XUykge1xuICAgICAgICB0aGlzLmhvdmVyQ29sID0gY29sO1xuICAgICAgICB0aGlzLmhvdmVyUm93ID0gcm93O1xuICAgICAgICB0aGlzLm9uVGlsZUNsaWNrKGNvbCwgcm93KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIDUuIFJlc3BvbnNpdmUgY2FtZXJhIGZyYW1pbmcgKGNhbGxlZCBpbiBjcmVhdGUgKyBvbiByZXNpemUsIGNsZWFuZWQgdXAgb24gc2h1dGRvd24pXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5sYXlvdXRDYW1lcmEoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0Q2FtZXJhKCk7XG4gICAgdGhpcy5zeW5jQnVpbGRpbmdzKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dENhbWVyYSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXMubWFpbjtcbiAgICBpZiAoIWNhbSkgcmV0dXJuO1xuICAgIGNvbnN0IHZ3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCB2aCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIHRvcCAmIGJvdHRvbSBicmVhdGhpbmcgcm9vbSBmb3IgdGhlIEhVRCBiYXJzXG4gICAgY29uc3QgdG9wSHVkUmVzZXJ2ZSA9IHZoIDwgNDgwID8gNTggOiA4MjtcbiAgICBjb25zdCBib3R0b21IdWRSZXNlcnZlID0gdmggPCA0ODAgPyA4MiA6IDEwODtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHZ3IC0gMjQpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgdmggLSB0b3BIdWRSZXNlcnZlIC0gYm90dG9tSHVkUmVzZXJ2ZSk7XG5cbiAgICBjb25zdCB6b29tID0gTWF0aC5taW4oYXZhaWxXIC8gV09STERfVywgYXZhaWxIIC8gV09STERfSCk7XG4gICAgY2FtLnNldFpvb20oem9vbSk7XG5cbiAgICAvLyBPZmZzZXQgY2FtZXJhIHZlcnRpY2FsbHkgc28gdGhlIHZhbGxleSBzaXRzIGNlbnRlcmVkIGJldHdlZW4gdG9wIGFuZCBib3R0b20gSFVEc1xuICAgIGNvbnN0IHZlcnRpY2FsT2Zmc2V0UHggPSAodG9wSHVkUmVzZXJ2ZSAtIGJvdHRvbUh1ZFJlc2VydmUpICogMC41O1xuICAgIGNhbS5jZW50ZXJPbihXT1JMRF9XIC8gMiwgV09STERfSCAvIDIgLSB2ZXJ0aWNhbE9mZnNldFB4IC8gem9vbSk7XG4gIH1cblxuICBzcGF3bkZsb2F0aW5nVGV4dChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3IgPSAnI2Y3ZjFlMycpOiB2b2lkIHtcbiAgICBjb25zdCB4ID0gY29sICogVElMRV9TSVpFICsgVElMRV9TSVpFIC8gMjtcbiAgICBjb25zdCB5ID0gcm93ICogVElMRV9TSVpFICsgVElMRV9TSVpFICogMC4yNTtcbiAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzEwMWQxOCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDgwKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBsYWJlbCxcbiAgICAgIHk6IHkgLSAzNixcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEzNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBsYWJlbC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldFJpdmVyUG9pbnQocHJvZ3Jlc3M6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgY2xhbXBlZCA9IFBoYXNlci5NYXRoLkNsYW1wKHByb2dyZXNzLCAwLCAxKTtcbiAgICBjb25zdCBmQ29sID0gY2xhbXBlZCAqIChHUklEX0NPTFMgLSAxKTtcbiAgICBjb25zdCBjMCA9IE1hdGguZmxvb3IoZkNvbCk7XG4gICAgY29uc3QgYzEgPSBNYXRoLm1pbihHUklEX0NPTFMgLSAxLCBjMCArIDEpO1xuICAgIGNvbnN0IHQgPSBmQ29sIC0gYzA7XG4gICAgY29uc3QgcjAgPSBSSVZFUl9DRU5URVJfUk9XU1tjMF07XG4gICAgY29uc3QgcjEgPSBSSVZFUl9DRU5URVJfUk9XU1tjMV07XG4gICAgY29uc3QgckludGVycCA9IHIwICsgKHIxIC0gcjApICogdDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogZkNvbCAqIFRJTEVfU0laRSArIFRJTEVfU0laRSAqIDAuNSxcbiAgICAgIHk6IHJJbnRlcnAgKiBUSUxFX1NJWkUgKyBUSUxFX1NJWkUgKiAwLjUyLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNCdWlsZGluZ3MoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGNvbnN0IHNvbGFyUG9zaXRpb25zOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgY29uc3QgaHViUG9zaXRpb25zOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnNpbS5ncmlkW3JdW2NdO1xuICAgICAgICBjb25zdCBrZXkgPSBgJHtjfSwke3J9YDtcbiAgICAgICAgaWYgKCF0aWxlLmJ1aWxkaW5nKSBjb250aW51ZTtcblxuICAgICAgICBhY3RpdmVLZXlzLmFkZChrZXkpO1xuICAgICAgICBjb25zdCBjeCA9IGMgKiBUSUxFX1NJWkUgKyBUSUxFX1NJWkUgLyAyO1xuICAgICAgICBjb25zdCBjeSA9IHIgKiBUSUxFX1NJWkUgKyBUSUxFX1NJWkUgLyAyO1xuXG4gICAgICAgIGlmICh0aWxlLmJ1aWxkaW5nID09PSAnc29sYXInKSBzb2xhclBvc2l0aW9ucy5wdXNoKHsgeDogY3gsIHk6IGN5IH0pO1xuICAgICAgICBpZiAodGlsZS5idWlsZGluZyA9PT0gJ2NpdmljX2h1YicpIGh1YlBvc2l0aW9ucy5wdXNoKHsgeDogY3gsIHk6IGN5IH0pO1xuXG4gICAgICAgIGxldCBzcHJpdGUgPSB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5nZXQoa2V5KTtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWRUZXggPSBCVUlMRElOR1NbdGlsZS5idWlsZGluZ10uc3ByaXRlS2V5O1xuXG4gICAgICAgIGlmICghc3ByaXRlIHx8IHNwcml0ZS50ZXh0dXJlLmtleSAhPT0gZXhwZWN0ZWRUZXgpIHtcbiAgICAgICAgICBpZiAoc3ByaXRlKSBzcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgIHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgICAgICAuaW1hZ2UoY3gsIGN5IC0gMywgZXhwZWN0ZWRUZXgpXG4gICAgICAgICAgICAuc2V0RGlzcGxheVNpemUoVElMRV9TSVpFICogMS4xMiwgVElMRV9TSVpFICogMS4xMilcbiAgICAgICAgICAgIC5zZXREZXB0aCgxMCArIHIgKiAyKTtcbiAgICAgICAgICB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5zZXQoa2V5LCBzcHJpdGUpO1xuXG4gICAgICAgICAgLy8gVGFjdGlsZSBidWlsZCBwb3AtaW4gYW5pbWF0aW9uXG4gICAgICAgICAgc3ByaXRlLnNldFNjYWxlKHNwcml0ZS5zY2FsZVggKiAwLjU1KTtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogc3ByaXRlLFxuICAgICAgICAgICAgZGlzcGxheVdpZHRoOiBUSUxFX1NJWkUgKiAxLjEyLFxuICAgICAgICAgICAgZGlzcGxheUhlaWdodDogVElMRV9TSVpFICogMS4xMixcbiAgICAgICAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFZpc3VhbCBmbG9vZCB3YXJuaW5nIHRpbnQgb24gdW5wcm90ZWN0ZWQgZmxvb2RlZCB0aWxlc1xuICAgICAgICBpZiAodGlsZS5mbG9vZGVkKSB7XG4gICAgICAgICAgc3ByaXRlLnNldFRpbnQoMHg3Y2M4ZmYpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlbW92ZSBkZW1vbGlzaGVkIHNwcml0ZXNcbiAgICBmb3IgKGNvbnN0IFtrZXksIHNwcml0ZV0gb2YgdGhpcy5idWlsZGluZ1Nwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUtleXMuaGFzKGtleSkpIHtcbiAgICAgICAgc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5idWlsZGluZ1Nwcml0ZXMuZGVsZXRlKGtleSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIHJhZGlhbnQgRXJhIDUgQ2xlYW4tR3JpZCBzb2xhciBlbmVyZ3kgbGluZXMgYmV0d2VlbiBTb2xhciBDYW5vcGllcyBhbmQgQ2l2aWMgSHVic1xuICAgIHRoaXMuZW5lcmd5R3JhcGhpY3MuY2xlYXIoKTtcbiAgICBpZiAoc29sYXJQb3NpdGlvbnMubGVuZ3RoID4gMCAmJiAoaHViUG9zaXRpb25zLmxlbmd0aCA+IDAgfHwgc29sYXJQb3NpdGlvbnMubGVuZ3RoID4gMSkpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4zNSArIDAuMjUgKiBNYXRoLnNpbih0aGlzLnNpbS5lbGFwc2VkVGltZSAqIDMuNSk7XG4gICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIDB4N2RmNWQ0LCBwdWxzZSk7XG4gICAgICBmb3IgKGNvbnN0IHMgb2Ygc29sYXJQb3NpdGlvbnMpIHtcbiAgICAgICAgZm9yIChjb25zdCBoIG9mIGh1YlBvc2l0aW9ucykge1xuICAgICAgICAgIHRoaXMuZW5lcmd5R3JhcGhpY3MubGluZUJldHdlZW4ocy54LCBzLnkgLSA4LCBoLngsIGgueSAtIDEwKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGh1YlBvc2l0aW9ucy5sZW5ndGggPT09IDAgJiYgc29sYXJQb3NpdGlvbnMubGVuZ3RoID4gMSkge1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNvbGFyUG9zaXRpb25zLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICAgIHRoaXMuZW5lcmd5R3JhcGhpY3MubGluZUJldHdlZW4oXG4gICAgICAgICAgICBzb2xhclBvc2l0aW9uc1tpXS54LFxuICAgICAgICAgICAgc29sYXJQb3NpdGlvbnNbaV0ueSAtIDgsXG4gICAgICAgICAgICBzb2xhclBvc2l0aW9uc1tpICsgMV0ueCxcbiAgICAgICAgICAgIHNvbGFyUG9zaXRpb25zW2kgKyAxXS55IC0gOFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNSYWZ0cygpOiB2b2lkIHtcbiAgICBjb25zdCBhbGl2ZUlkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgcmFmdCBvZiB0aGlzLnNpbS5yYWZ0cykge1xuICAgICAgYWxpdmVJZHMuYWRkKHJhZnQuaWQpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRSaXZlclBvaW50KHJhZnQucHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgYm9iWSA9IE1hdGguc2luKHRoaXMuc2ltLmVsYXBzZWRUaW1lICogNCArIHJhZnQuaWQpICogMi41O1xuICAgICAgbGV0IHNwcml0ZSA9IHRoaXMucmFmdFNwcml0ZXMuZ2V0KHJhZnQuaWQpO1xuICAgICAgaWYgKCFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UocG9zLngsIHBvcy55LCAncmFmdCcpXG4gICAgICAgICAgLnNldERpc3BsYXlTaXplKFRJTEVfU0laRSAqIDAuOTIsIFRJTEVfU0laRSAqIDAuOTIpXG4gICAgICAgICAgLnNldERlcHRoKDM1KTtcbiAgICAgICAgdGhpcy5yYWZ0U3ByaXRlcy5zZXQocmFmdC5pZCwgc3ByaXRlKTtcbiAgICAgIH1cbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyBib2JZKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgc3ByaXRlXSBvZiB0aGlzLnJhZnRTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFhbGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucmFmdFNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3Zlck92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5ob3ZlckdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuaG92ZXJDb2wgPT09IG51bGwgfHwgdGhpcy5ob3ZlclJvdyA9PT0gbnVsbCkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmhvdmVyQ29sO1xuICAgIGNvbnN0IHIgPSB0aGlzLmhvdmVyUm93O1xuICAgIGNvbnN0IHggPSBjICogVElMRV9TSVpFO1xuICAgIGNvbnN0IHkgPSByICogVElMRV9TSVpFO1xuXG4gICAgbGV0IGNvbG9yID0gMHg0OGM5OGE7XG4gICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ2RlbW9saXNoJykge1xuICAgICAgY29sb3IgPSB0aGlzLnNpbS5ncmlkW3JdW2NdLmJ1aWxkaW5nID8gMHhmMDk0NGQgOiAweDg4ODg4ODtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ2xhdW5jaF9yYWZ0Jykge1xuICAgICAgY29sb3IgPSAweDQ5YzVkMztcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgY2hlY2sgPSB0aGlzLnNpbS5jYW5QbGFjZUJ1aWxkaW5nKGMsIHIsIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCBhcyBCdWlsZGluZ0lkKTtcbiAgICAgIGNvbG9yID0gY2hlY2sub2sgPyAweDQ4Yzk4YSA6IDB4ZTc2OTViO1xuXG4gICAgICAvLyBTaG93IGR5a2UgcHJvdGVjdGlvbiByYWRpdXMgcHJldmlld1xuICAgICAgaWYgKHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ2R5a2UnICYmIGNoZWNrLm9rKSB7XG4gICAgICAgIHRoaXMuaG92ZXJHcmFwaGljcy5maWxsU3R5bGUoMHg0OWM1ZDMsIDAuMTYpO1xuICAgICAgICBmb3IgKGxldCByciA9IE1hdGgubWF4KDAsIHIgLSAyKTsgcnIgPD0gTWF0aC5taW4oR1JJRF9ST1dTIC0gMSwgciArIDIpOyBycisrKSB7XG4gICAgICAgICAgZm9yIChsZXQgY2MgPSBNYXRoLm1heCgwLCBjIC0gMik7IGNjIDw9IE1hdGgubWluKEdSSURfQ09MUyAtIDEsIGMgKyAyKTsgY2MrKykge1xuICAgICAgICAgICAgaWYgKE1hdGguYWJzKHJyIC0gcikgKyBNYXRoLmFicyhjYyAtIGMpIDw9IDIpIHtcbiAgICAgICAgICAgICAgdGhpcy5ob3ZlckdyYXBoaWNzLmZpbGxSZWN0KGNjICogVElMRV9TSVpFICsgMiwgcnIgKiBUSUxFX1NJWkUgKyAyLCBUSUxFX1NJWkUgLSA0LCBUSUxFX1NJWkUgLSA0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmhvdmVyR3JhcGhpY3MuZmlsbFN0eWxlKGNvbG9yLCAwLjIyKTtcbiAgICB0aGlzLmhvdmVyR3JhcGhpY3MuZmlsbFJlY3QoeCArIDIsIHkgKyAyLCBUSUxFX1NJWkUgLSA0LCBUSUxFX1NJWkUgLSA0KTtcbiAgICB0aGlzLmhvdmVyR3JhcGhpY3MubGluZVN0eWxlKDMsIGNvbG9yLCAwLjkyKTtcbiAgICB0aGlzLmhvdmVyR3JhcGhpY3Muc3Ryb2tlUmVjdCh4ICsgMiwgeSArIDIsIFRJTEVfU0laRSAtIDQsIFRJTEVfU0laRSAtIDQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U21vZ0FuZFdlYXRoZXIoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDEuIERyaWZ0aW5nIHNtb2cgY2xvdWRzXG4gICAgdGhpcy5zbW9nR3JhcGhpY3MuY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zaW0uc21vZ0Nsb3Vkcy5sZW5ndGggPiAwKSB7XG4gICAgICBmb3IgKGNvbnN0IGNsb3VkIG9mIHRoaXMuc2ltLnNtb2dDbG91ZHMpIHtcbiAgICAgICAgY29uc3QgY3ggPSBjbG91ZC54ICogV09STERfVztcbiAgICAgICAgY29uc3QgY3kgPSBjbG91ZC55ICogV09STERfSDtcbiAgICAgICAgY29uc3QgcmFkID0gY2xvdWQucmFkaXVzICogV09STERfVztcbiAgICAgICAgdGhpcy5zbW9nR3JhcGhpY3MuZmlsbFN0eWxlKDB4NGI0NjQyLCBjbG91ZC5hbHBoYSAqIDAuNzIpO1xuICAgICAgICB0aGlzLnNtb2dHcmFwaGljcy5maWxsQ2lyY2xlKGN4LCBjeSwgcmFkKTtcbiAgICAgICAgdGhpcy5zbW9nR3JhcGhpY3MuZmlsbFN0eWxlKDB4NjM1YjUyLCBjbG91ZC5hbHBoYSAqIDAuNSk7XG4gICAgICAgIHRoaXMuc21vZ0dyYXBoaWNzLmZpbGxDaXJjbGUoY3ggKyByYWQgKiAwLjQ1LCBjeSAtIHJhZCAqIDAuMTUsIHJhZCAqIDAuNzUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIE1vbnNvb24gcmFpbiBzdHJlYWtzICYgd2F0ZXIgc3VyZ2Ugc2hlZW5cbiAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5jbGVhcigpO1xuICAgIGlmICh0aGlzLnNpbS5tb25zb29uQWN0aXZlKSB7XG4gICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5maWxsU3R5bGUoMHgxYjNhNGIsIDAuMTYpO1xuICAgICAgdGhpcy53ZWF0aGVyR3JhcGhpY3MuZmlsbFJlY3QoMCwgMCwgV09STERfVywgV09STERfSCk7XG4gICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5saW5lU3R5bGUoMS42LCAweGJiZWVmZiwgMC41OCk7XG4gICAgICBmb3IgKGNvbnN0IGRyb3Agb2YgdGhpcy5yYWluRHJvcHMpIHtcbiAgICAgICAgZHJvcC54IC09IGRyb3Auc3BlZWQgKiAwLjI1ICogZHQ7XG4gICAgICAgIGRyb3AueSArPSBkcm9wLnNwZWVkICogZHQ7XG4gICAgICAgIGlmIChkcm9wLnkgPiBXT1JMRF9IKSB7XG4gICAgICAgICAgZHJvcC55ID0gLTE1O1xuICAgICAgICAgIGRyb3AueCA9IE1hdGgucmFuZG9tKCkgKiAoV09STERfVyArIDEyMCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy53ZWF0aGVyR3JhcGhpY3MubGluZUJldHdlZW4oZHJvcC54LCBkcm9wLnksIGRyb3AueCAtIGRyb3AubGVuICogMC4yNSwgZHJvcC55ICsgZHJvcC5sZW4pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEVyYSBhdG1vc3BoZXJlIHRpbnQgZXZvbHV0aW9uXG4gICAgY29uc3QgZXJhRGVmID0gRVJBU1t0aGlzLnNpbS5lcmFdO1xuICAgIHRoaXMuYXRtb3NwaGVyZVJlY3Quc2V0RmlsbFN0eWxlKGVyYURlZi5hdG1vc3BoZXJlVGludCwgZXJhRGVmLmF0bW9zcGhlcmVBbHBoYSk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YU1zIC8gMTAwMCwgMC4xKTtcblxuICAgIC8vIEdlbnRsZSBzY3JvbGxpbmcgcml2ZXIgY3VycmVudCAoZmFzdGVyIGR1cmluZyBtb25zb29uISlcbiAgICBjb25zdCBmbG93U3BlZWQgPSB0aGlzLnNpbS5tb25zb29uQWN0aXZlID8gNDIgOiAyMDtcbiAgICB0aGlzLndhdGVyU2Nyb2xsWCAtPSBmbG93U3BlZWQgKiBkdDtcbiAgICBjb25zdCB3YXZlWSA9IE1hdGguc2luKHRoaXMuc2ltLmVsYXBzZWRUaW1lICogMC45KSAqIDMuNTtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHRoaXMud2F0ZXJUaWxlU3ByaXRlcykge1xuICAgICAgZW50cnkuc3ByaXRlLnRpbGVQb3NpdGlvblggPSBlbnRyeS5iYXNlWCArIHRoaXMud2F0ZXJTY3JvbGxYO1xuICAgICAgZW50cnkuc3ByaXRlLnRpbGVQb3NpdGlvblkgPSBlbnRyeS5iYXNlWSArIHdhdmVZO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0J1aWxkaW5ncygpO1xuICAgIHRoaXMuc3luY1JhZnRzKCk7XG4gICAgdGhpcy5kcmF3SG92ZXJPdmVybGF5KCk7XG4gICAgdGhpcy5kcmF3U21vZ0FuZFdlYXRoZXIoZHQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQnVpbGRpbmdEZWYsIEJ1aWxkaW5nSWQsIEVyYURlZiwgRXJhSWQsIFRlcnJhaW5UeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX0NPTFMgPSAxNjtcbmV4cG9ydCBjb25zdCBHUklEX1JPV1MgPSAxMDtcblxuZXhwb3J0IGNvbnN0IEJVSUxESU5HUzogUmVjb3JkPEJ1aWxkaW5nSWQsIEJ1aWxkaW5nRGVmPiA9IHtcbiAgcGFkZHk6IHtcbiAgICBpZDogJ3BhZGR5JyxcbiAgICBuYW1lOiAnVGVycmFjZWQgUGFkZHknLFxuICAgIHNob3J0TmFtZTogJ1BhZGR5JyxcbiAgICBlcmE6IDEsXG4gICAgY29zdDogMjUsXG4gICAgYWxsb3dlZFRlcnJhaW46IFsnYmFuaycsICdtZWFkb3cnLCAnaGlnaGxhbmQnXSxcbiAgICBzcHJpdGVLZXk6ICdwYWRkeScsXG4gICAgZGVzY3JpcHRpb246ICdTdGVwcGVkIGVtZXJhbGQgcmljZSB0ZXJyYWNlcy4gWWllbGRzIFJpY2UgJiBDb2luczsgcHJvdGVjdCBiYW5rIHBsb3RzIHdpdGggRHlrZXMhJyxcbiAgICByaWNlUmF0ZTogMy40LFxuICAgIGNvaW5SYXRlOiAxLjUsXG4gICAgcG9wQm9udXM6IDIsXG4gICAgc21vZ1JhdGU6IC0wLjIsXG4gICAgaGVhbHRoQm9udXM6IDIsXG4gICAgY2xlYW5XYXRlckJvbnVzOiAxLFxuICAgIGVuZXJneU13OiAtMSxcbiAgfSxcbiAgZHlrZToge1xuICAgIGlkOiAnZHlrZScsXG4gICAgbmFtZTogJ0Zsb29kZ2F0ZSBEeWtlJyxcbiAgICBzaG9ydE5hbWU6ICdEeWtlJyxcbiAgICBlcmE6IDEsXG4gICAgY29zdDogMzAsXG4gICAgYWxsb3dlZFRlcnJhaW46IFsnYmFuayddLFxuICAgIHNwcml0ZUtleTogJ2R5a2UnLFxuICAgIGRlc2NyaXB0aW9uOiAnU2FuZHN0b25lICYgdGVhayBzbHVpY2UgZW1iYW5rbWVudC4gTG93ZXJzIGZsb29kIHN1cmdlcyBhbmQgc2hpZWxkcyBuZWFyYnkgdGlsZXMuJyxcbiAgICByaWNlUmF0ZTogMCxcbiAgICBjb2luUmF0ZTogMC40LFxuICAgIHBvcEJvbnVzOiAwLFxuICAgIHNtb2dSYXRlOiAwLFxuICAgIGhlYWx0aEJvbnVzOiAyLFxuICAgIGNsZWFuV2F0ZXJCb251czogNCxcbiAgICBlbmVyZ3lNdzogMCxcbiAgfSxcbiAgdmlsbGFnZToge1xuICAgIGlkOiAndmlsbGFnZScsXG4gICAgbmFtZTogJ1N0aWx0IFZpbGxhZ2UnLFxuICAgIHNob3J0TmFtZTogJ1ZpbGxhZ2UnLFxuICAgIGVyYTogMSxcbiAgICBjb3N0OiAzNSxcbiAgICBhbGxvd2VkVGVycmFpbjogWydiYW5rJywgJ21lYWRvdyddLFxuICAgIHNwcml0ZUtleTogJ3ZpbGxhZ2UnLFxuICAgIGRlc2NyaXB0aW9uOiAnVGVhayBzdGlsdCBob21lcyB0aGF0IGdyb3cgeW91ciB2YWxsZXkgcG9wdWxhdGlvbiBhbmQgc3RlYWR5IHRheCBjb2lucy4nLFxuICAgIHJpY2VSYXRlOiAtMC44LFxuICAgIGNvaW5SYXRlOiAyLjIsXG4gICAgcG9wQm9udXM6IDE0LFxuICAgIHNtb2dSYXRlOiAwLjEsXG4gICAgaGVhbHRoQm9udXM6IDAsXG4gICAgY2xlYW5XYXRlckJvbnVzOiAtMixcbiAgICBlbmVyZ3lNdzogLTQsXG4gIH0sXG4gIGRvY2s6IHtcbiAgICBpZDogJ2RvY2snLFxuICAgIG5hbWU6ICdSaXZlciBUcmFkZSBEb2NrJyxcbiAgICBzaG9ydE5hbWU6ICdEb2NrJyxcbiAgICBlcmE6IDIsXG4gICAgY29zdDogNDUsXG4gICAgYWxsb3dlZFRlcnJhaW46IFsnYmFuayddLFxuICAgIHNwcml0ZUtleTogJ2RvY2snLFxuICAgIGRlc2NyaXB0aW9uOiAnTGF1bmNoZXMgYmFtYm9vIHRyYWRlIHJhZnRzIGRvd25zdHJlYW0gYWxvbmcgdGhlIGN1cnJlbnQgZm9yIHJpY2ggQ29pbiBkZWxpdmVyaWVzLicsXG4gICAgcmljZVJhdGU6IDAsXG4gICAgY29pblJhdGU6IDIuNixcbiAgICBwb3BCb251czogNCxcbiAgICBzbW9nUmF0ZTogMC4yLFxuICAgIGhlYWx0aEJvbnVzOiAwLFxuICAgIGNsZWFuV2F0ZXJCb251czogMCxcbiAgICBlbmVyZ3lNdzogLTIsXG4gIH0sXG4gIG1pbGw6IHtcbiAgICBpZDogJ21pbGwnLFxuICAgIG5hbWU6ICdTdGVhbSBGb3VuZHJ5IE1pbGwnLFxuICAgIHNob3J0TmFtZTogJ1N0ZWFtIE1pbGwnLFxuICAgIGVyYTogMyxcbiAgICBjb3N0OiA2NSxcbiAgICBhbGxvd2VkVGVycmFpbjogWydiYW5rJywgJ21lYWRvdyddLFxuICAgIHNwcml0ZUtleTogJ21pbGwnLFxuICAgIGRlc2NyaXB0aW9uOiAnSGlnaCBpbmR1c3RyaWFsIENvaW4gb3V0cHV0LCBidXQgZW1pdHMgaGVhdnkgU21vZyBjbG91ZHMgdGhhdCBjdXQgdmFsbGV5IGVmZmljaWVuY3kuJyxcbiAgICByaWNlUmF0ZTogMCxcbiAgICBjb2luUmF0ZTogOC41LFxuICAgIHBvcEJvbnVzOiA2LFxuICAgIHNtb2dSYXRlOiA0LjgsXG4gICAgaGVhbHRoQm9udXM6IC04LFxuICAgIGNsZWFuV2F0ZXJCb251czogLTYsXG4gICAgZW5lcmd5TXc6IC04LFxuICB9LFxuICBncmVlbnJvb2Y6IHtcbiAgICBpZDogJ2dyZWVucm9vZicsXG4gICAgbmFtZTogJ0dyZWVuIFJvb2Z0b3AgWm9uZScsXG4gICAgc2hvcnROYW1lOiAnR3JlZW4gUm9vZicsXG4gICAgZXJhOiAzLFxuICAgIGNvc3Q6IDUwLFxuICAgIGFsbG93ZWRUZXJyYWluOiBbJ21lYWRvdycsICdiYW5rJywgJ2hpZ2hsYW5kJ10sXG4gICAgc3ByaXRlS2V5OiAnZ3JlZW5yb29mJyxcbiAgICBkZXNjcmlwdGlvbjogJ0x1c2ggYm90YW5pY2FsIHJvb2Z0b3AgZ2FyZGVucyB0aGF0IGFic29yYiBpbmR1c3RyaWFsIGNhcmJvbiBlbWlzc2lvbnMgYW5kIGNsZWFyIFNtb2chJyxcbiAgICByaWNlUmF0ZTogMC44LFxuICAgIGNvaW5SYXRlOiAxLjIsXG4gICAgcG9wQm9udXM6IDQsXG4gICAgc21vZ1JhdGU6IC01LjQsXG4gICAgaGVhbHRoQm9udXM6IDcsXG4gICAgY2xlYW5XYXRlckJvbnVzOiA0LFxuICAgIGVuZXJneU13OiAtMSxcbiAgfSxcbiAgY2xpbmljOiB7XG4gICAgaWQ6ICdjbGluaWMnLFxuICAgIG5hbWU6ICdDb21tdW5pdHkgQ2xpbmljJyxcbiAgICBzaG9ydE5hbWU6ICdDbGluaWMnLFxuICAgIGVyYTogNCxcbiAgICBjb3N0OiA3NSxcbiAgICBhbGxvd2VkVGVycmFpbjogWydtZWFkb3cnLCAnYmFuaycsICdoaWdobGFuZCddLFxuICAgIHNwcml0ZUtleTogJ2NsaW5pYycsXG4gICAgZGVzY3JpcHRpb246ICdNb2Rlcm4gY2FyZSBwYXZpbGlvbiB0aGF0IGJvb3N0cyBDb21tdW5pdHkgSGVhbHRoIEluZGV4IGFuZCBzdXBwb3J0cyBncm93aW5nIGNpdGl6ZW5zLicsXG4gICAgcmljZVJhdGU6IDAsXG4gICAgY29pblJhdGU6IDEuNSxcbiAgICBwb3BCb251czogMTAsXG4gICAgc21vZ1JhdGU6IC0wLjYsXG4gICAgaGVhbHRoQm9udXM6IDE4LFxuICAgIGNsZWFuV2F0ZXJCb251czogMyxcbiAgICBlbmVyZ3lNdzogLTUsXG4gIH0sXG4gIHdhdGVyd29ya3M6IHtcbiAgICBpZDogJ3dhdGVyd29ya3MnLFxuICAgIG5hbWU6ICdDbGVhbiBXYXRlcndvcmtzJyxcbiAgICBzaG9ydE5hbWU6ICdXYXRlcndvcmtzJyxcbiAgICBlcmE6IDQsXG4gICAgY29zdDogNzAsXG4gICAgYWxsb3dlZFRlcnJhaW46IFsnYmFuayddLFxuICAgIHNwcml0ZUtleTogJ3dhdGVyd29ya3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnQXF1ZWR1Y3Qgc2FuZC1maWx0cmF0aW9uIGJhc2lucyBwcm92aWRpbmcgcHVyZSBkcmlua2luZyB3YXRlciBhbmQgZmxvb2QgcmVzaWxpZW5jZS4nLFxuICAgIHJpY2VSYXRlOiAwLjUsXG4gICAgY29pblJhdGU6IDEuOCxcbiAgICBwb3BCb251czogNCxcbiAgICBzbW9nUmF0ZTogLTAuNSxcbiAgICBoZWFsdGhCb251czogMTQsXG4gICAgY2xlYW5XYXRlckJvbnVzOiAyOCxcbiAgICBlbmVyZ3lNdzogLTQsXG4gIH0sXG4gIHNvbGFyOiB7XG4gICAgaWQ6ICdzb2xhcicsXG4gICAgbmFtZTogJ1NvbGFyIENhbm9weScsXG4gICAgc2hvcnROYW1lOiAnU29sYXIgTG90dXMnLFxuICAgIGVyYTogNSxcbiAgICBjb3N0OiA4NSxcbiAgICBhbGxvd2VkVGVycmFpbjogWydoaWdobGFuZCcsICdtZWFkb3cnLCAnYmFuayddLFxuICAgIHNwcml0ZUtleTogJ3NvbGFyJyxcbiAgICBkZXNjcmlwdGlvbjogJ1Bob3Rvdm9sdGFpYyBsb3R1cyBjYW5vcHkgZ2VuZXJhdGluZyArMjQgTVcgY2xlYW4gc29sYXIgZW5lcmd5IGFuZCByZWR1Y2luZyBzbW9nLicsXG4gICAgcmljZVJhdGU6IDAsXG4gICAgY29pblJhdGU6IDMuNSxcbiAgICBwb3BCb251czogMixcbiAgICBzbW9nUmF0ZTogLTMuMixcbiAgICBoZWFsdGhCb251czogNSxcbiAgICBjbGVhbldhdGVyQm9udXM6IDIsXG4gICAgZW5lcmd5TXc6IDI0LFxuICB9LFxuICBjaXZpY19odWI6IHtcbiAgICBpZDogJ2NpdmljX2h1YicsXG4gICAgbmFtZTogJ0NpdmljIEFzc2VtYmx5IEh1YicsXG4gICAgc2hvcnROYW1lOiAnQ2l2aWMgSHViJyxcbiAgICBlcmE6IDUsXG4gICAgY29zdDogMTEwLFxuICAgIGFsbG93ZWRUZXJyYWluOiBbJ21lYWRvdycsICdoaWdobGFuZCddLFxuICAgIHNwcml0ZUtleTogJ2NpdmljX2h1YicsXG4gICAgZGVzY3JpcHRpb246ICdTb2xhci1wb3dlcmVkIGRlbW9jcmF0aWMgc3Rld2FyZHNoaXAgZG9tZSB1bml0aW5nIGNsZWFuIGVuZXJneSwgZ2FyZGVucywgYW5kIGNpdGl6ZW5zLicsXG4gICAgcmljZVJhdGU6IDIuMCxcbiAgICBjb2luUmF0ZTogNy4wLFxuICAgIHBvcEJvbnVzOiAyNCxcbiAgICBzbW9nUmF0ZTogLTMuNSxcbiAgICBoZWFsdGhCb251czogMTQsXG4gICAgY2xlYW5XYXRlckJvbnVzOiAxMCxcbiAgICBlbmVyZ3lNdzogMTIsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQlVJTERJTkdfT1JERVI6IEJ1aWxkaW5nSWRbXSA9IFtcbiAgJ3BhZGR5JyxcbiAgJ2R5a2UnLFxuICAndmlsbGFnZScsXG4gICdkb2NrJyxcbiAgJ21pbGwnLFxuICAnZ3JlZW5yb29mJyxcbiAgJ2NsaW5pYycsXG4gICd3YXRlcndvcmtzJyxcbiAgJ3NvbGFyJyxcbiAgJ2NpdmljX2h1YicsXG5dO1xuXG5leHBvcnQgY29uc3QgRVJBUzogUmVjb3JkPEVyYUlkLCBFcmFEZWY+ID0ge1xuICAxOiB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ1dhdGVyc2hlZCBBZ3JpY3VsdHVyZScsXG4gICAgc3VidGl0bGU6ICdIeWRyYXVsaWMgVGVycmFjZXMgJiBNb25zb29uIER5a2VzJyxcbiAgICBnb2FsU3VtbWFyeTogJ0J1aWxkIDMgVGVycmFjZWQgUGFkZGllcyAmIDIgRmxvb2QgRHlrZXMgYWxvbmcgdGhlIGJhbmtzJyxcbiAgICBhdG1vc3BoZXJlVGludDogMHhmZmRjYTgsXG4gICAgYXRtb3NwaGVyZUFscGhhOiAwLjA2LFxuICAgIGNoYWxsZW5nZToge1xuICAgICAgZG9tYWluOiAnRXJhIDEgXHUyMDIyIEVhcnRoIFNjaWVuY2UgJiBXYXRlcnNoZWQgTWF0aCcsXG4gICAgICBiYWRnZVRpdGxlOiAnV2F0ZXJzaGVkIEVuZ2luZWVyJyxcbiAgICAgIGJhZGdlU2tpbGw6ICdIeWRyb2xvZ3kgJiBGbG9vZCBSYXRpb3MnLFxuICAgICAgcXVlc3Rpb246XG4gICAgICAgICdBIG1vbnNvb24gc3VyZ2UgcmFpc2VzIHRoZSBTdXJ5YS1NZWtoYSBSaXZlciBieSAxODAgY20uIEVhY2ggY2FydmVkIHNhbmRzdG9uZSBGbG9vZGdhdGUgRHlrZSBzYWZlbHkgZGl2ZXJ0cyA0NSBjbSBvZiBzdXJnZSBoZWlnaHQsIGFuZCB0ZXJyYWNlZCBwYWRkaWVzIGFic29yYiBhbm90aGVyIDQ1IGNtLiBIb3cgbWFueSBkeWtlcyBhcmUgbmVlZGVkIGF0IG1pbmltdW0gdG8gaG9sZCB0aGUgcmVtYWluaW5nIHN1cmdlPycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgICcyIGR5a2VzICgyIFx1MDBENyA0NSBjbSA9IDkwIGNtOyBwbHVzIDQ1IGNtIGFic29yYmVkID0gMTM1IGNtIFx1MjAxNCBzdGlsbCBzaG9ydCknLFxuICAgICAgICAnMyBkeWtlcyAoMyBcdTAwRDcgNDUgY20gPSAxMzUgY207IHBsdXMgNDUgY20gYWJzb3JiZWQgPSAxODAgY20gdG90YWwgY29udHJvbCknLFxuICAgICAgICAnNSBkeWtlcyAoNSBcdTAwRDcgNDUgY20gPSAyMjUgY20sIHJlcXVpcmVkIGJlZm9yZSB0ZXJyYWNlcyB3b3JrKScsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgaGludDogJ1N1YnRyYWN0IHRoZSA0NSBjbSBhYnNvcmJlZCBieSB0aGUgdGVycmFjZWQgcGFkZGllcyBmcm9tIDE4MCBjbSBmaXJzdCAoMTM1IGNtIGxlZnQpLCB0aGVuIGRpdmlkZSBieSA0NSBjbSBwZXIgZHlrZS4nLFxuICAgICAgc3VjY2Vzc05vdGU6ICdNYXN0ZXJ5IFZlcmlmaWVkISBZb3VyIHdhdGVyc2hlZCBjYWxjdWx1cyB1bmxvY2tlZCBFcmEgMjogTWFyaXRpbWUgVHJhZGUgJiBSYXRpb3MuJyxcbiAgICB9LFxuICB9LFxuICAyOiB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ01hcml0aW1lIFRyYWRlICYgUmF0aW9zJyxcbiAgICBzdWJ0aXRsZTogJ0JhbWJvbyBSYWZ0cyAmIFJpdmVyIEN1cnJlbnRzJyxcbiAgICBnb2FsU3VtbWFyeTogJ0J1aWxkIDIgUml2ZXIgRG9ja3MgJiBkZWxpdmVyIDMgQmFtYm9vIFRyYWRlIFJhZnRzJyxcbiAgICBhdG1vc3BoZXJlVGludDogMHhmZmU5YjUsXG4gICAgYXRtb3NwaGVyZUFscGhhOiAwLjA0LFxuICAgIGNoYWxsZW5nZToge1xuICAgICAgZG9tYWluOiAnRXJhIDIgXHUyMDIyIFByb3BvcnRpb25hbCBSYXRpb3MgJiBSaXZlciBFY29ub21pY3MnLFxuICAgICAgYmFkZ2VUaXRsZTogJ1JpdmVyIE5hdmlnYXRvcicsXG4gICAgICBiYWRnZVNraWxsOiAnQ2FyZ28gUmF0aW9zICYgQ3VycmVudCBTcGVlZCcsXG4gICAgICBxdWVzdGlvbjpcbiAgICAgICAgJ1lvdXIgYmFtYm9vIHRyYWRlIHJhZnQgcGFja3MgcmljZSBhbmQgc3BpY2UgamFycyBpbiBhIDMgOiAyIHJhdGlvIGZvciBiYWxhbmNlZCBidW95YW5jeS4gSWYgYSBtZXJjaGFudCBsb2FkcyAxNSBiYXNrZXRzIG9mIHJpY2Ugb250byB0aGUgcmFmdCwgaG93IG1hbnkgc3BpY2UgamFycyBrZWVwIHRoZSBleGFjdCAzIDogMiByYXRpbz8nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnOCBzcGljZSBqYXJzJyxcbiAgICAgICAgJzEwIHNwaWNlIGphcnMnLFxuICAgICAgICAnMTIgc3BpY2UgamFycycsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgaGludDogJ1NpbmNlIDE1IGlzIDUgdGltZXMgMywgbXVsdGlwbHkgdGhlIHNwaWNlIHBhcnQgKDIpIGJ5IHRoZSBzYW1lIGZhY3RvciBvZiA1LicsXG4gICAgICBzdWNjZXNzTm90ZTogJ01hc3RlcnkgVmVyaWZpZWQhIEJhbGFuY2VkIHRyYWRlIHJhdGlvcyB1bmxvY2tlZCBFcmEgMzogSW5kdXN0cmlhbCBQaHlzaWNzICYgQWxnZWJyYS4nLFxuICAgIH0sXG4gIH0sXG4gIDM6IHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnSW5kdXN0cmlhbCBQaHlzaWNzICYgQWxnZWJyYScsXG4gICAgc3VidGl0bGU6ICdTdGVhbSBQb3dlciB2cy4gQ2FyYm9uLUFic29yYmluZyBHcmVlbiBSb29mcycsXG4gICAgZ29hbFN1bW1hcnk6ICdCdWlsZCAyIFN0ZWFtIE1pbGxzICYgMiBHcmVlbiBSb29mdG9wcyAoa2VlcCBTbW9nIFx1MjI2NCAyNSUpJyxcbiAgICBhdG1vc3BoZXJlVGludDogMHhkOWE4N2MsXG4gICAgYXRtb3NwaGVyZUFscGhhOiAwLjA3LFxuICAgIGNoYWxsZW5nZToge1xuICAgICAgZG9tYWluOiAnRXJhIDMgXHUyMDIyIEVudmlyb25tZW50YWwgQWxnZWJyYSAmIEF0bW9zcGhlcmljIFBoeXNpY3MnLFxuICAgICAgYmFkZ2VUaXRsZTogJ0NsZWFuLUFpciBBbGNoZW1pc3QnLFxuICAgICAgYmFkZ2VTa2lsbDogJ0xpbmVhciBFcXVhdGlvbnMgJiBDYXJib24gT2Zmc2V0JyxcbiAgICAgIHF1ZXN0aW9uOlxuICAgICAgICAnRWFjaCBTdGVhbSBGb3VuZHJ5IE1pbGwgZW1pdHMgNiB1bml0cyBvZiBjYXJib24gc21vZyBwZXIgY3ljbGUsIHdoaWxlIGVhY2ggR3JlZW4gUm9vZnRvcCBab25lIGFic29yYnMgNSB1bml0cy4gSWYgdGhlIHZhbGxleSBydW5zIDUgU3RlYW0gTWlsbHMgKDMwIHVuaXRzIGVtaXR0ZWQpLCB3aGF0IGlzIHRoZSBmZXdlc3QgR3JlZW4gUm9vZnRvcCBab25lcyBuZWVkZWQgc28gbmV0IHNtb2cgaXMgMCBvciBsZXNzPycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgICc1IEdyZWVuIFJvb2Z0b3AgWm9uZXMgKGFic29yYnMgMjUgdW5pdHMpJyxcbiAgICAgICAgJzYgR3JlZW4gUm9vZnRvcCBab25lcyAoYWJzb3JicyAzMCB1bml0cyknLFxuICAgICAgICAnNyBHcmVlbiBSb29mdG9wIFpvbmVzIChhYnNvcmJzIDM1IHVuaXRzKScsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgaGludDogJ1NvbHZlIDVnIFx1MjI2NSAzMCBieSBkaXZpZGluZyAzMCBieSA1LicsXG4gICAgICBzdWNjZXNzTm90ZTogJ01hc3RlcnkgVmVyaWZpZWQhIENhcmJvbi1vZmZzZXQgYWxnZWJyYSB1bmxvY2tlZCBFcmEgNDogTW9kZXJuIFB1YmxpYyBIZWFsdGggJiBTdGF0aXN0aWNzLicsXG4gICAgfSxcbiAgfSxcbiAgNDoge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdNb2Rlcm4gUHVibGljIEhlYWx0aCAmIFN0YXRpc3RpY3MnLFxuICAgIHN1YnRpdGxlOiAnQ2xlYW4gV2F0ZXIgRmlsdHJhdGlvbiAmIENvbW11bml0eSBXZWxsbmVzcycsXG4gICAgZ29hbFN1bW1hcnk6ICdCdWlsZCAxIENsaW5pYyAmIDEgV2F0ZXJ3b3JrcyBhbmQgcmVhY2ggXHUyMjY1IDg1JSBIZWFsdGgnLFxuICAgIGF0bW9zcGhlcmVUaW50OiAweGQ5ZjdmMixcbiAgICBhdG1vc3BoZXJlQWxwaGE6IDAuMDQsXG4gICAgY2hhbGxlbmdlOiB7XG4gICAgICBkb21haW46ICdFcmEgNCBcdTIwMjIgRXBpZGVtaW9sb2d5ICYgU3RhdGlzdGljYWwgUmVhc29uaW5nJyxcbiAgICAgIGJhZGdlVGl0bGU6ICdQdWJsaWMgSGVhbHRoIEd1YXJkaWFuJyxcbiAgICAgIGJhZGdlU2tpbGw6ICdEYXRhIFJhdGVzICYgV2F0ZXIgUXVhbGl0eScsXG4gICAgICBxdWVzdGlvbjpcbiAgICAgICAgJ0FmdGVyIGluc3RhbGxpbmcgQ2xlYW4gV2F0ZXJ3b3Jrcywgd2F0ZXJib3JuZSBpbGxuZXNzIGFjcm9zcyA0MDAgcml2ZXItdmFsbGV5IHJlc2lkZW50cyBkcm9wcGVkIGZyb20gNDggY2FzZXMgdG8gMTIgY2FzZXMuIFdoYXQgaXMgdGhlIHBlcmNlbnRhZ2UgcmVkdWN0aW9uIGluIGlsbG5lc3M/JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgJzUwJSByZWR1Y3Rpb24gKGhhbGYgYXMgbWFueSBjYXNlcyknLFxuICAgICAgICAnNzUlIHJlZHVjdGlvbiAoMzYgZmV3ZXIgY2FzZXMgb3V0IG9mIDQ4KScsXG4gICAgICAgICc4OCUgcmVkdWN0aW9uICgxMiUgcmVtYWluaW5nKScsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgaGludDogJ0ZpbmQgdGhlIGRyb3AgKDQ4IFx1MjIxMiAxMiA9IDM2KSwgdGhlbiBkaXZpZGUgYnkgdGhlIG9yaWdpbmFsIDQ4OiAzNiAvIDQ4ID0gMy80LicsXG4gICAgICBzdWNjZXNzTm90ZTogJ01hc3RlcnkgVmVyaWZpZWQhIFB1YmxpYyBoZWFsdGggc3RhdGlzdGljcyB1bmxvY2tlZCBFcmEgNTogU3VzdGFpbmFibGUgQ2xlYW4tR3JpZCBHb3Zlcm5hbmNlLicsXG4gICAgfSxcbiAgfSxcbiAgNToge1xuICAgIGlkOiA1LFxuICAgIG5hbWU6ICdTdXN0YWluYWJsZSBDbGVhbi1HcmlkIEdvdmVybmFuY2UnLFxuICAgIHN1YnRpdGxlOiAnU29sYXIgTWV0cm9wb2xpcyAmIENpdmljIFN0ZXdhcmRzaGlwJyxcbiAgICBnb2FsU3VtbWFyeTogJ0J1aWxkIDIgU29sYXIgQ2Fub3BpZXMgJiAxIENpdmljIEh1YiAoR3JpZCBcdTIyNjUgMTAwJSwgU21vZyBcdTIyNjQgMTAlKScsXG4gICAgYXRtb3NwaGVyZVRpbnQ6IDB4OWNmN2Q5LFxuICAgIGF0bW9zcGhlcmVBbHBoYTogMC4wNSxcbiAgICBjaGFsbGVuZ2U6IHtcbiAgICAgIGRvbWFpbjogJ0VyYSA1IFx1MjAyMiBDbGVhbi1FbmVyZ3kgUGh5c2ljcyAmIERlbW9jcmF0aWMgRWNvbm9taWNzJyxcbiAgICAgIGJhZGdlVGl0bGU6ICdHcmFuZCBWYWxsZXkgU3Rld2FyZCcsXG4gICAgICBiYWRnZVNraWxsOiAnU29sYXIgR3JpZCAmIENpdmljIFN5bnRoZXNpcycsXG4gICAgICBxdWVzdGlvbjpcbiAgICAgICAgJ1RoZSBTdXJ5YS1NZWtoYSBDaXZpYyBBc3NlbWJseSB2b3RlcyBvbiBhbGxvY2F0aW5nIGEgNjAgTVcgc29sYXIgY2xlYW4gZ3JpZDogNDUlIHBvd2VycyBob21lcyAmIGNsaW5pY3MsIDM1JSBwb3dlcnMgY2xlYW4gd2F0ZXJ3b3JrcyAmIHdvcmtzaG9wcywgYW5kIHRoZSByZXN0IGNoYXJnZXMgbW9uc29vbiBiYWNrdXAgYmF0dGVyaWVzLiBIb3cgbWFueSBtZWdhd2F0dHMgZ28gdG8gYmFja3VwIGJhdHRlcmllcz8nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnMTIgTVcgKDIwJSBvZiA2MCBNVyknLFxuICAgICAgICAnMTUgTVcgKDI1JSBvZiA2MCBNVyknLFxuICAgICAgICAnMTggTVcgKDMwJSBvZiA2MCBNVyknLFxuICAgICAgXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgIGhpbnQ6ICc0NSUgKyAzNSUgPSA4MCUsIGxlYXZpbmcgMjAlIGZvciBiYWNrdXAgYmF0dGVyaWVzLiBDb21wdXRlIDAuMjAgXHUwMEQ3IDYwIE1XLicsXG4gICAgICBzdWNjZXNzTm90ZTogJ0dyYW5kIENhcHN0b25lIENvbXBsZXRlISBZb3UgaGF2ZSBlYXJuZWQgYWxsIDUgQ3Jvc3MtRGlzY2lwbGluYXJ5IE1hc3RlcnkgQmFkZ2VzIScsXG4gICAgfSxcbiAgfSxcbn07XG5cbi8qKlxuICogV2luZGluZyByaXZlciBjZW50ZXJsaW5lIHJvdyBwZXIgY29sdW1uICgwLi4xNSkuXG4gKiBUd28gdGlsZXMgdGFsbCBpbiBzb21lIGJlbmRzIGZvciBhIGdyYWNlZnVsIHNoYWxsb3cgcml2ZXIgZmVlbC5cbiAqL1xuZXhwb3J0IGNvbnN0IFJJVkVSX0NFTlRFUl9ST1dTOiBudW1iZXJbXSA9IFtcbiAgNCwgNCwgNCwgNSwgNSwgNSwgNCwgNCwgMywgMywgNCwgNCwgNSwgNSwgNSwgNCxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVZhbGxleVRlcnJhaW4oKTogVGVycmFpblR5cGVbXVtdIHtcbiAgY29uc3QgZ3JpZDogVGVycmFpblR5cGVbXVtdID0gW107XG4gIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICBjb25zdCByb3c6IFRlcnJhaW5UeXBlW10gPSBbXTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICBjb25zdCByaXZlclIgPSBSSVZFUl9DRU5URVJfUk9XU1tjXTtcbiAgICAgIGNvbnN0IHByZXZSID0gYyA+IDAgPyBSSVZFUl9DRU5URVJfUk9XU1tjIC0gMV0gOiByaXZlclI7XG4gICAgICBjb25zdCBpc0JlbmRDb25uZWN0b3IgPSBwcmV2UiAhPT0gcml2ZXJSICYmIHIgPT09IHByZXZSO1xuICAgICAgY29uc3QgaXNSaXZlciA9XG4gICAgICAgIHIgPT09IHJpdmVyUiB8fFxuICAgICAgICBpc0JlbmRDb25uZWN0b3IgfHxcbiAgICAgICAgKGMgPj0gMSAmJiBjIDw9IDE0ICYmIHIgPT09IHJpdmVyUiArIDEgJiYgKGMgPT09IDMgfHwgYyA9PT0gNCB8fCBjID09PSA5IHx8IGMgPT09IDEwIHx8IGMgPT09IDEzIHx8IGMgPT09IDE0KSk7XG4gICAgICBpZiAoaXNSaXZlcikge1xuICAgICAgICByb3cucHVzaCgncml2ZXInKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJvdy5wdXNoKCdtZWFkb3cnKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZ3JpZC5wdXNoKHJvdyk7XG4gIH1cblxuICAvLyBNYXJrIGZlcnRpbGUgYmFua3MgYWRqYWNlbnQgKDQtd2F5KSB0byByaXZlciwgYW5kIGhpZ2hsYW5kcyBuZWFyIHRvcC9ib3R0b20gcmlkZ2VzXG4gIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICBpZiAoZ3JpZFtyXVtjXSA9PT0gJ3JpdmVyJykgY29udGludWU7XG4gICAgICBjb25zdCBuZWFyUml2ZXIgPVxuICAgICAgICAociA+IDAgJiYgZ3JpZFtyIC0gMV1bY10gPT09ICdyaXZlcicpIHx8XG4gICAgICAgIChyIDwgR1JJRF9ST1dTIC0gMSAmJiBncmlkW3IgKyAxXVtjXSA9PT0gJ3JpdmVyJykgfHxcbiAgICAgICAgKGMgPiAwICYmIGdyaWRbcl1bYyAtIDFdID09PSAncml2ZXInKSB8fFxuICAgICAgICAoYyA8IEdSSURfQ09MUyAtIDEgJiYgZ3JpZFtyXVtjICsgMV0gPT09ICdyaXZlcicpO1xuICAgICAgaWYgKG5lYXJSaXZlcikge1xuICAgICAgICBncmlkW3JdW2NdID0gJ2JhbmsnO1xuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgciA9PT0gMCB8fFxuICAgICAgICByID09PSBHUklEX1JPV1MgLSAxIHx8XG4gICAgICAgIChyID09PSAxICYmIChjIDw9IDQgfHwgYyA+PSAxMSkpIHx8XG4gICAgICAgIChyID09PSBHUklEX1JPV1MgLSAyICYmIChjIDw9IDIgfHwgYyA+PSAxMikpXG4gICAgICApIHtcbiAgICAgICAgZ3JpZFtyXVtjXSA9ICdoaWdobGFuZCc7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGdyaWQ7XG59XG4iLCAiaW1wb3J0IHtcbiAgQlVJTERJTkdTLFxuICBFUkFTLFxuICBHUklEX0NPTFMsXG4gIEdSSURfUk9XUyxcbiAgUklWRVJfQ0VOVEVSX1JPV1MsXG4gIGdlbmVyYXRlVmFsbGV5VGVycmFpbixcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIEJhZGdlUmVjb3JkLFxuICBCdWlsZGluZ0lkLFxuICBFcmFJZCxcbiAgUmFmdEVudGl0eSxcbiAgU2ltRXZlbnQsXG4gIFNtb2dDbG91ZCxcbiAgVGlsZVN0YXRlLFxuICBUb29sSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNhdmVkVmFsbGV5RGF0YSB7XG4gIHNjaGVtYVZlcnNpb246IG51bWJlcjtcbiAgZXJhOiBFcmFJZDtcbiAgY29pbnM6IG51bWJlcjtcbiAgcmljZTogbnVtYmVyO1xuICBzY29yZTogbnVtYmVyO1xuICByYWZ0c0RlbGl2ZXJlZDogbnVtYmVyO1xuICBiYWRnZXM6IEJhZGdlUmVjb3JkW107XG4gIGJ1aWxkaW5nczogQXJyYXk8eyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXI7IGlkOiBCdWlsZGluZ0lkIH0+O1xufVxuXG5leHBvcnQgY2xhc3MgVmFsbGV5U2ltdWxhdGlvbiB7XG4gIGdyaWQ6IFRpbGVTdGF0ZVtdW10gPSBbXTtcbiAgZXJhOiBFcmFJZCA9IDE7XG4gIGNvaW5zID0gMTgwO1xuICByaWNlID0gNjA7XG4gIHBvcHVsYXRpb24gPSAyNDtcbiAgc2NvcmUgPSAwO1xuXG4gIHdhdGVyTGV2ZWwgPSA0MjsgICAgICAvLyAwLi4xMDAgKGZsb29kIGRhbmdlciA+IDcyKVxuICBzbW9nTGV2ZWwgPSAwOyAgICAgICAgLy8gMC4uMTAwIChlZmZpY2llbmN5IHBlbmFsdHkgPiAyNSlcbiAgaGVhbHRoSW5kZXggPSA4MjsgICAgIC8vIDAuLjEwMFxuICBjbGVhbldhdGVyID0gNzA7ICAgICAgLy8gMC4uMTAwXG4gIGNsZWFuR3JpZFBjdCA9IDA7ICAgICAvLyAwLi4xMDBcblxuICBtb25zb29uVGltZXIgPSAxODtcbiAgbW9uc29vbkFjdGl2ZSA9IGZhbHNlO1xuICBtb25zb29uRHVyYXRpb24gPSAwO1xuXG4gIHJhZnRzOiBSYWZ0RW50aXR5W10gPSBbXTtcbiAgcmFmdHNEZWxpdmVyZWQgPSAwO1xuICBwcml2YXRlIG5leHRSYWZ0SWQgPSAxO1xuICBwcml2YXRlIHJhZnRTcGF3blRpbWVyID0gNjtcblxuICBzbW9nQ2xvdWRzOiBTbW9nQ2xvdWRbXSA9IFtdO1xuICBwcml2YXRlIG5leHRDbG91ZElkID0gMTtcblxuICBiYWRnZXM6IEJhZGdlUmVjb3JkW10gPSBbXG4gICAgeyBlcmE6IDEsIGVhcm5lZDogZmFsc2UsIGVhcm5lZEF0U2NvcmU6IDAgfSxcbiAgICB7IGVyYTogMiwgZWFybmVkOiBmYWxzZSwgZWFybmVkQXRTY29yZTogMCB9LFxuICAgIHsgZXJhOiAzLCBlYXJuZWQ6IGZhbHNlLCBlYXJuZWRBdFNjb3JlOiAwIH0sXG4gICAgeyBlcmE6IDQsIGVhcm5lZDogZmFsc2UsIGVhcm5lZEF0U2NvcmU6IDAgfSxcbiAgICB7IGVyYTogNSwgZWFybmVkOiBmYWxzZSwgZWFybmVkQXRTY29yZTogMCB9LFxuICBdO1xuXG4gIHNlbGVjdGVkVG9vbDogVG9vbElkID0gJ3BhZGR5JztcbiAgcGF1c2VkID0gZmFsc2U7XG4gIGVsYXBzZWRUaW1lID0gMDtcbiAgcHJpdmF0ZSBlY29ub215QWNjdW0gPSAwO1xuICBwcml2YXRlIHBlbmRpbmdFdmVudHM6IFNpbUV2ZW50W10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnJlc2V0TmV3VmFsbGV5KCk7XG4gIH1cblxuICByZXNldE5ld1ZhbGxleSgpOiB2b2lkIHtcbiAgICBjb25zdCB0ZXJyYWluID0gZ2VuZXJhdGVWYWxsZXlUZXJyYWluKCk7XG4gICAgdGhpcy5ncmlkID0gW107XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgY29uc3Qgcm93OiBUaWxlU3RhdGVbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICByb3cucHVzaCh7XG4gICAgICAgICAgY29sOiBjLFxuICAgICAgICAgIHJvdzogcixcbiAgICAgICAgICB0ZXJyYWluOiB0ZXJyYWluW3JdW2NdLFxuICAgICAgICAgIGJ1aWxkaW5nOiBudWxsLFxuICAgICAgICAgIGZsb29kZWQ6IGZhbHNlLFxuICAgICAgICAgIHByb3RlY3RlZEJ5RHlrZTogZmFsc2UsXG4gICAgICAgICAgYnVpbHRBdFRpbWU6IDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5ncmlkLnB1c2gocm93KTtcbiAgICB9XG5cbiAgICAvLyBQbGFjZSBhIGNoYXJtaW5nIHN0YXJ0ZXIgcml2ZXJzaWRlIHZpbGxhZ2UgJiBzdGFydGVyIHBhZGR5IHNvIHRoZSB2YWxsZXkgZmVlbHMgYWxpdmUgaW1tZWRpYXRlbHlcbiAgICB0aGlzLmdyaWRbMl1bNV0uYnVpbGRpbmcgPSAndmlsbGFnZSc7XG4gICAgdGhpcy5ncmlkWzNdWzRdLmJ1aWxkaW5nID0gJ3BhZGR5JztcblxuICAgIHRoaXMuZXJhID0gMTtcbiAgICB0aGlzLmNvaW5zID0gMTgwO1xuICAgIHRoaXMucmljZSA9IDYwO1xuICAgIHRoaXMuc2NvcmUgPSAxMDA7XG4gICAgdGhpcy53YXRlckxldmVsID0gNDI7XG4gICAgdGhpcy5zbW9nTGV2ZWwgPSAwO1xuICAgIHRoaXMuaGVhbHRoSW5kZXggPSA4MjtcbiAgICB0aGlzLmNsZWFuV2F0ZXIgPSA3MjtcbiAgICB0aGlzLmNsZWFuR3JpZFBjdCA9IDA7XG4gICAgdGhpcy5tb25zb29uVGltZXIgPSAxODtcbiAgICB0aGlzLm1vbnNvb25BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLm1vbnNvb25EdXJhdGlvbiA9IDA7XG4gICAgdGhpcy5yYWZ0cyA9IFtdO1xuICAgIHRoaXMucmFmdHNEZWxpdmVyZWQgPSAwO1xuICAgIHRoaXMucmFmdFNwYXduVGltZXIgPSA1O1xuICAgIHRoaXMuc21vZ0Nsb3VkcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRUb29sID0gJ3BhZGR5JztcbiAgICB0aGlzLmVsYXBzZWRUaW1lID0gMDtcbiAgICB0aGlzLmVjb25vbXlBY2N1bSA9IDA7XG4gICAgdGhpcy5iYWRnZXMgPSBbMSwgMiwgMywgNCwgNV0ubWFwKChlKSA9PiAoe1xuICAgICAgZXJhOiBlIGFzIEVyYUlkLFxuICAgICAgZWFybmVkOiBmYWxzZSxcbiAgICAgIGVhcm5lZEF0U2NvcmU6IDAsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVEZXJpdmVkU3RhdHMoKTtcbiAgfVxuXG4gIGh5ZHJhdGUocmF3OiBQYXJ0aWFsPFNhdmVkVmFsbGV5RGF0YT4gfCBudWxsIHwgdW5kZWZpbmVkKTogdm9pZCB7XG4gICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybjtcbiAgICB0aGlzLnJlc2V0TmV3VmFsbGV5KCk7XG4gICAgLy8gQ2xlYXIgc3RhcnRlciBidWlsZGluZ3MgaWYgc2F2ZSBoYXMgaXRzIG93biBsYXlvdXRcbiAgICBpZiAoQXJyYXkuaXNBcnJheShyYXcuYnVpbGRpbmdzKSAmJiByYXcuYnVpbGRpbmdzLmxlbmd0aCA+IDApIHtcbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICAgIHRoaXMuZ3JpZFtyXVtjXS5idWlsZGluZyA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgYiBvZiByYXcuYnVpbGRpbmdzKSB7XG4gICAgICAgIGlmIChcbiAgICAgICAgICBiICYmXG4gICAgICAgICAgTnVtYmVyLmlzSW50ZWdlcihiLnJvdykgJiZcbiAgICAgICAgICBOdW1iZXIuaXNJbnRlZ2VyKGIuY29sKSAmJlxuICAgICAgICAgIGIucm93ID49IDAgJiZcbiAgICAgICAgICBiLnJvdyA8IEdSSURfUk9XUyAmJlxuICAgICAgICAgIGIuY29sID49IDAgJiZcbiAgICAgICAgICBiLmNvbCA8IEdSSURfQ09MUyAmJlxuICAgICAgICAgIEJVSUxESU5HU1tiLmlkXVxuICAgICAgICApIHtcbiAgICAgICAgICB0aGlzLmdyaWRbYi5yb3ddW2IuY29sXS5idWlsZGluZyA9IGIuaWQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocmF3LmVyYSAmJiByYXcuZXJhID49IDEgJiYgcmF3LmVyYSA8PSA1KSB0aGlzLmVyYSA9IHJhdy5lcmE7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXcuY29pbnMpKSB0aGlzLmNvaW5zID0gTWF0aC5tYXgoMCwgcmF3LmNvaW5zISk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXcucmljZSkpIHRoaXMucmljZSA9IE1hdGgubWF4KDAsIHJhdy5yaWNlISk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXcuc2NvcmUpKSB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgcmF3LnNjb3JlISk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXcucmFmdHNEZWxpdmVyZWQpKSB7XG4gICAgICB0aGlzLnJhZnRzRGVsaXZlcmVkID0gTWF0aC5tYXgoMCwgcmF3LnJhZnRzRGVsaXZlcmVkISk7XG4gICAgfVxuICAgIGlmIChBcnJheS5pc0FycmF5KHJhdy5iYWRnZXMpKSB7XG4gICAgICBmb3IgKGNvbnN0IGIgb2YgcmF3LmJhZGdlcykge1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmJhZGdlcy5maW5kKCh4KSA9PiB4LmVyYSA9PT0gYj8uZXJhKTtcbiAgICAgICAgaWYgKHRhcmdldCAmJiB0eXBlb2YgYi5lYXJuZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHRhcmdldC5lYXJuZWQgPSBiLmVhcm5lZDtcbiAgICAgICAgICB0YXJnZXQuZWFybmVkQXRTY29yZSA9IE51bWJlci5pc0Zpbml0ZShiLmVhcm5lZEF0U2NvcmUpID8gYi5lYXJuZWRBdFNjb3JlIDogMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZURlcml2ZWRTdGF0cygpO1xuICB9XG5cbiAgc2VyaWFsaXplKCk6IFNhdmVkVmFsbGV5RGF0YSB7XG4gICAgY29uc3QgYnVpbGRpbmdzOiBBcnJheTx7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlcjsgaWQ6IEJ1aWxkaW5nSWQgfT4gPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLmdyaWRbcl1bY10uYnVpbGRpbmc7XG4gICAgICAgIGlmIChiKSBidWlsZGluZ3MucHVzaCh7IGNvbDogYywgcm93OiByLCBpZDogYiB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBlcmE6IHRoaXMuZXJhLFxuICAgICAgY29pbnM6IE1hdGgucm91bmQodGhpcy5jb2lucyksXG4gICAgICByaWNlOiBNYXRoLnJvdW5kKHRoaXMucmljZSksXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnNjb3JlKSxcbiAgICAgIHJhZnRzRGVsaXZlcmVkOiB0aGlzLnJhZnRzRGVsaXZlcmVkLFxuICAgICAgYmFkZ2VzOiB0aGlzLmJhZGdlcy5tYXAoKGIpID0+ICh7IC4uLmIgfSkpLFxuICAgICAgYnVpbGRpbmdzLFxuICAgIH07XG4gIH1cblxuICBkcmFpbkV2ZW50cygpOiBTaW1FdmVudFtdIHtcbiAgICBjb25zdCBvdXQgPSB0aGlzLnBlbmRpbmdFdmVudHM7XG4gICAgdGhpcy5wZW5kaW5nRXZlbnRzID0gW107XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuXG4gIGNvdW50QnVpbGRpbmdzKGlkOiBCdWlsZGluZ0lkKTogbnVtYmVyIHtcbiAgICBsZXQgbiA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBpZiAodGhpcy5ncmlkW3JdW2NdLmJ1aWxkaW5nID09PSBpZCkgbisrO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbjtcbiAgfVxuXG4gIGNhblBsYWNlQnVpbGRpbmcoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBpZDogQnVpbGRpbmdJZCk6IHsgb2s6IGJvb2xlYW47IHJlYXNvbj86IHN0cmluZyB9IHtcbiAgICBpZiAocm93IDwgMCB8fCByb3cgPj0gR1JJRF9ST1dTIHx8IGNvbCA8IDAgfHwgY29sID49IEdSSURfQ09MUykge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdPdXRzaWRlIHZhbGxleSBib3VuZHMnIH07XG4gICAgfVxuICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HU1tpZF07XG4gICAgaWYgKGRlZi5lcmEgPiB0aGlzLmVyYSkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246IGBVbmxvY2tzIGluIEVyYSAke2RlZi5lcmF9YCB9O1xuICAgIH1cbiAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW3Jvd11bY29sXTtcbiAgICBpZiAodGlsZS5idWlsZGluZyAhPT0gbnVsbCkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdUaWxlIGFscmVhZHkgb2NjdXBpZWQnIH07XG4gICAgfVxuICAgIGlmICghZGVmLmFsbG93ZWRUZXJyYWluLmluY2x1ZGVzKHRpbGUudGVycmFpbikpIHtcbiAgICAgIGNvbnN0IGFsbG93ZWQgPSBkZWYuYWxsb3dlZFRlcnJhaW4uam9pbignIG9yICcpO1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246IGBSZXF1aXJlcyAke2FsbG93ZWR9IHRlcnJhaW5gIH07XG4gICAgfVxuICAgIGlmICh0aGlzLmNvaW5zIDwgZGVmLmNvc3QpIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiBgTmVlZHMgJHtkZWYuY29zdH0gQ29pbnNgIH07XG4gICAgfVxuICAgIHJldHVybiB7IG9rOiB0cnVlIH07XG4gIH1cblxuICBhcHBseVRvb2xBdChjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAocm93IDwgMCB8fCByb3cgPj0gR1JJRF9ST1dTIHx8IGNvbCA8IDAgfHwgY29sID49IEdSSURfQ09MUykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbcm93XVtjb2xdO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sID09PSAnZGVtb2xpc2gnKSB7XG4gICAgICBpZiAoIXRpbGUuYnVpbGRpbmcpIHJldHVybiBmYWxzZTtcbiAgICAgIGNvbnN0IHJlZnVuZCA9IE1hdGgucm91bmQoQlVJTERJTkdTW3RpbGUuYnVpbGRpbmddLmNvc3QgKiAwLjUpO1xuICAgICAgdGlsZS5idWlsZGluZyA9IG51bGw7XG4gICAgICB0aGlzLmNvaW5zICs9IHJlZnVuZDtcbiAgICAgIHRoaXMucmVjb21wdXRlRGVyaXZlZFN0YXRzKCk7XG4gICAgICB0aGlzLnBlbmRpbmdFdmVudHMucHVzaCh7XG4gICAgICAgIHR5cGU6ICdkZW1vbGlzaCcsXG4gICAgICAgIGNvbCxcbiAgICAgICAgcm93LFxuICAgICAgICB0ZXh0OiBgKyR7cmVmdW5kfSBDb2luc2AsXG4gICAgICAgIGNvbG9yOiAnI2YyYzQ1YScsXG4gICAgICB9KTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbCA9PT0gJ2xhdW5jaF9yYWZ0Jykge1xuICAgICAgcmV0dXJuIHRoaXMubGF1bmNoQmFtYm9vUmFmdCgpO1xuICAgIH1cblxuICAgIGNvbnN0IGlkID0gdGhpcy5zZWxlY3RlZFRvb2w7XG4gICAgY29uc3QgY2hlY2sgPSB0aGlzLmNhblBsYWNlQnVpbGRpbmcoY29sLCByb3csIGlkKTtcbiAgICBpZiAoIWNoZWNrLm9rKSB7XG4gICAgICBpZiAoY2hlY2sucmVhc29uKSB7XG4gICAgICAgIHRoaXMucGVuZGluZ0V2ZW50cy5wdXNoKHtcbiAgICAgICAgICB0eXBlOiAndG9hc3QnLFxuICAgICAgICAgIHRleHQ6IGNoZWNrLnJlYXNvbixcbiAgICAgICAgICBhbGVydDogdHJ1ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgZGVmID0gQlVJTERJTkdTW2lkXTtcbiAgICB0aGlzLmNvaW5zIC09IGRlZi5jb3N0O1xuICAgIHRpbGUuYnVpbGRpbmcgPSBpZDtcbiAgICB0aWxlLmJ1aWx0QXRUaW1lID0gdGhpcy5lbGFwc2VkVGltZTtcbiAgICB0aGlzLnNjb3JlICs9IDQ1ICsgZGVmLmVyYSAqIDE1O1xuICAgIHRoaXMucmVjb21wdXRlRGVyaXZlZFN0YXRzKCk7XG5cbiAgICB0aGlzLnBlbmRpbmdFdmVudHMucHVzaCh7XG4gICAgICB0eXBlOiAnYnVpbGQnLFxuICAgICAgY29sLFxuICAgICAgcm93LFxuICAgICAgdGV4dDogYCR7ZGVmLnNob3J0TmFtZX0gQnVpbHQhYCxcbiAgICAgIGNvbG9yOiAnIzljZjVjNycsXG4gICAgfSk7XG5cbiAgICAvLyBMYXVuY2hpbmcgYSBkb2NrIGltbWVkaWF0ZWx5IGxhdW5jaGVzIGEgd2VsY29taW5nIHJhZnQhXG4gICAgaWYgKGlkID09PSAnZG9jaycpIHtcbiAgICAgIHRoaXMubGF1bmNoQmFtYm9vUmFmdCh0cnVlKTtcbiAgICB9XG5cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGxhdW5jaEJhbWJvb1JhZnQoZnJlZUxhdW5jaCA9IGZhbHNlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuZXJhIDwgMikge1xuICAgICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goe1xuICAgICAgICB0eXBlOiAndG9hc3QnLFxuICAgICAgICB0ZXh0OiAnVW5sb2NrIEVyYSAyIChNYXJpdGltZSBUcmFkZSkgdG8gbGF1bmNoIGJhbWJvbyByYWZ0cyEnLFxuICAgICAgICBhbGVydDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBjb25zdCBkb2NrcyA9IHRoaXMuY291bnRCdWlsZGluZ3MoJ2RvY2snKTtcbiAgICBpZiAoZG9ja3MgPT09IDApIHtcbiAgICAgIHRoaXMucGVuZGluZ0V2ZW50cy5wdXNoKHtcbiAgICAgICAgdHlwZTogJ3RvYXN0JyxcbiAgICAgICAgdGV4dDogJ0J1aWxkIGEgUml2ZXIgVHJhZGUgRG9jayBvbiBhIHJpdmVyYmFuayBmaXJzdCEnLFxuICAgICAgICBhbGVydDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy5yYWZ0cy5sZW5ndGggPj0gNikge1xuICAgICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goe1xuICAgICAgICB0eXBlOiAndG9hc3QnLFxuICAgICAgICB0ZXh0OiAnUml2ZXIgdHJhZmZpYyBpcyBmdWxsISBXYWl0IGZvciBhIHJhZnQgdG8gZGVsaXZlci4nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgY2FyZ29SaWNlID0gZnJlZUxhdW5jaCA/IDYgOiBNYXRoLm1pbigxMiwgTWF0aC5tYXgoMywgTWF0aC5mbG9vcih0aGlzLnJpY2UgKiAwLjE1KSkpO1xuICAgIGlmICghZnJlZUxhdW5jaCAmJiB0aGlzLnJpY2UgPj0gY2FyZ29SaWNlKSB7XG4gICAgICB0aGlzLnJpY2UgLT0gY2FyZ29SaWNlO1xuICAgIH1cbiAgICBjb25zdCBjYXJnb1NwaWNlID0gTWF0aC5yb3VuZCgoY2FyZ29SaWNlICogMikgLyAzKTsgLy8gMzoyIGJhbGFuY2VkIGNhcmdvIHJhdGlvIVxuICAgIGNvbnN0IHJld2FyZENvaW5zID0gMjggKyBkb2NrcyAqIDEwICsgY2FyZ29SaWNlICogMjtcblxuICAgIHRoaXMucmFmdHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0UmFmdElkKyssXG4gICAgICBwcm9ncmVzczogMC4wMixcbiAgICAgIHNwZWVkOiAwLjA3NSArIE1hdGgubWluKDAuMDQsIHRoaXMud2F0ZXJMZXZlbCAqIDAuMDAwNSksXG4gICAgICBjYXJnb1JpY2UsXG4gICAgICBjYXJnb1NwaWNlLFxuICAgICAgcmV3YXJkQ29pbnMsXG4gICAgfSk7XG5cbiAgICB0aGlzLnBlbmRpbmdFdmVudHMucHVzaCh7XG4gICAgICB0eXBlOiAncmFmdF9sYXVuY2gnLFxuICAgICAgY29sOiAxLFxuICAgICAgcm93OiBSSVZFUl9DRU5URVJfUk9XU1sxXSxcbiAgICAgIHRleHQ6IGBSYWZ0IExhdW5jaGVkICgke2NhcmdvUmljZX06JHtjYXJnb1NwaWNlfSlgLFxuICAgICAgY29sb3I6ICcjODhlOGYyJyxcbiAgICB9KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGdldEVuZ2luZWVyaW5nR29hbFN0YXR1cygpOiB7IG1ldDogYm9vbGVhbjsgcHJvZ3Jlc3NUZXh0OiBzdHJpbmcgfSB7XG4gICAgaWYgKHRoaXMuZXJhID09PSAxKSB7XG4gICAgICBjb25zdCBwYWRkaWVzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygncGFkZHknKTtcbiAgICAgIGNvbnN0IGR5a2VzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygnZHlrZScpO1xuICAgICAgY29uc3QgbWV0ID0gcGFkZGllcyA+PSAzICYmIGR5a2VzID49IDI7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtZXQsXG4gICAgICAgIHByb2dyZXNzVGV4dDogYFBhZGRpZXMgJHtwYWRkaWVzfS8zIFx1MjAyMiBEeWtlcyAke2R5a2VzfS8yJHttZXQgPyAnIFx1MjAxNCBSZWFkeSB0byBWZXJpZnkhJyA6ICcnfWAsXG4gICAgICB9O1xuICAgIH1cbiAgICBpZiAodGhpcy5lcmEgPT09IDIpIHtcbiAgICAgIGNvbnN0IGRvY2tzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygnZG9jaycpO1xuICAgICAgY29uc3QgbWV0ID0gZG9ja3MgPj0gMiAmJiB0aGlzLnJhZnRzRGVsaXZlcmVkID49IDM7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtZXQsXG4gICAgICAgIHByb2dyZXNzVGV4dDogYERvY2tzICR7ZG9ja3N9LzIgXHUyMDIyIFJhZnRzIERlbGl2ZXJlZCAke3RoaXMucmFmdHNEZWxpdmVyZWR9LzMke21ldCA/ICcgXHUyMDE0IFJlYWR5IHRvIFZlcmlmeSEnIDogJyd9YCxcbiAgICAgIH07XG4gICAgfVxuICAgIGlmICh0aGlzLmVyYSA9PT0gMykge1xuICAgICAgY29uc3QgbWlsbHMgPSB0aGlzLmNvdW50QnVpbGRpbmdzKCdtaWxsJyk7XG4gICAgICBjb25zdCByb29mcyA9IHRoaXMuY291bnRCdWlsZGluZ3MoJ2dyZWVucm9vZicpO1xuICAgICAgY29uc3QgbWV0ID0gbWlsbHMgPj0gMiAmJiByb29mcyA+PSAyICYmIHRoaXMuc21vZ0xldmVsIDw9IDI1O1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbWV0LFxuICAgICAgICBwcm9ncmVzc1RleHQ6IGBNaWxscyAke21pbGxzfS8yIFx1MjAyMiBHcmVlbiBSb29mcyAke3Jvb2ZzfS8yIFx1MjAyMiBTbW9nICR7TWF0aC5yb3VuZCh0aGlzLnNtb2dMZXZlbCl9JSAoXHUyMjY0MjUlKSR7bWV0ID8gJyBcdTIwMTQgUmVhZHkhJyA6ICcnfWAsXG4gICAgICB9O1xuICAgIH1cbiAgICBpZiAodGhpcy5lcmEgPT09IDQpIHtcbiAgICAgIGNvbnN0IGNsaW5pY3MgPSB0aGlzLmNvdW50QnVpbGRpbmdzKCdjbGluaWMnKTtcbiAgICAgIGNvbnN0IHdhdGVyd29ya3MgPSB0aGlzLmNvdW50QnVpbGRpbmdzKCd3YXRlcndvcmtzJyk7XG4gICAgICBjb25zdCBtZXQgPSBjbGluaWNzID49IDEgJiYgd2F0ZXJ3b3JrcyA+PSAxICYmIHRoaXMuaGVhbHRoSW5kZXggPj0gODU7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtZXQsXG4gICAgICAgIHByb2dyZXNzVGV4dDogYENsaW5pY3MgJHtjbGluaWNzfS8xIFx1MjAyMiBXYXRlcndvcmtzICR7d2F0ZXJ3b3Jrc30vMSBcdTIwMjIgSGVhbHRoICR7TWF0aC5yb3VuZCh0aGlzLmhlYWx0aEluZGV4KX0lIChcdTIyNjU4NSUpJHttZXQgPyAnIFx1MjAxNCBSZWFkeSEnIDogJyd9YCxcbiAgICAgIH07XG4gICAgfVxuICAgIC8vIEVyYSA1XG4gICAgY29uc3Qgc29sYXJzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygnc29sYXInKTtcbiAgICBjb25zdCBodWJzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygnY2l2aWNfaHViJyk7XG4gICAgY29uc3QgbWV0ID0gc29sYXJzID49IDIgJiYgaHVicyA+PSAxICYmIHRoaXMuY2xlYW5HcmlkUGN0ID49IDEwMCAmJiB0aGlzLnNtb2dMZXZlbCA8PSAxMDtcbiAgICBjb25zdCBhbGxFYXJuZWQgPSB0aGlzLmJhZGdlcy5ldmVyeSgoYikgPT4gYi5lYXJuZWQpO1xuICAgIGlmIChhbGxFYXJuZWQpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG1ldDogZmFsc2UsXG4gICAgICAgIHByb2dyZXNzVGV4dDogJ0FsbCA1IEVyYSBCYWRnZXMgRWFybmVkISBWYWxsZXkgdGhyaXZpbmcgaW4gU29sYXIgU2FuZGJveC4nLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIG1ldCxcbiAgICAgIHByb2dyZXNzVGV4dDogYFNvbGFyICR7c29sYXJzfS8yIFx1MjAyMiBDaXZpYyBIdWIgJHtodWJzfS8xIFx1MjAyMiBHcmlkICR7TWF0aC5yb3VuZCh0aGlzLmNsZWFuR3JpZFBjdCl9JSR7bWV0ID8gJyBcdTIwMTQgUmVhZHkhJyA6ICcnfWAsXG4gICAgfTtcbiAgfVxuXG4gIGNvbXBsZXRlQ3VycmVudEVyYU1hc3RlcnkoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgYmFkZ2UgPSB0aGlzLmJhZGdlcy5maW5kKChiKSA9PiBiLmVyYSA9PT0gdGhpcy5lcmEpO1xuICAgIGlmIChiYWRnZSAmJiAhYmFkZ2UuZWFybmVkKSB7XG4gICAgICBiYWRnZS5lYXJuZWQgPSB0cnVlO1xuICAgICAgYmFkZ2UuZWFybmVkQXRTY29yZSA9IE1hdGgucm91bmQodGhpcy5zY29yZSk7XG4gICAgfVxuICAgIHRoaXMuc2NvcmUgKz0gMjUwICogdGhpcy5lcmE7XG4gICAgdGhpcy5jb2lucyArPSA5MCArIHRoaXMuZXJhICogMjU7XG5cbiAgICBjb25zdCB1bmxvY2tlZE5leHQgPSB0aGlzLmVyYSA8IDU7XG4gICAgaWYgKHRoaXMuZXJhIDwgNSkge1xuICAgICAgdGhpcy5lcmEgPSAodGhpcy5lcmEgKyAxKSBhcyBFcmFJZDtcbiAgICAgIC8vIEF1dG8tc2VsZWN0IGZsYWdzaGlwIGJ1aWxkaW5nIG9mIHRoZSBuZXcgZXJhXG4gICAgICBjb25zdCBlcmFUb29sOiBSZWNvcmQ8RXJhSWQsIFRvb2xJZD4gPSB7XG4gICAgICAgIDE6ICdwYWRkeScsXG4gICAgICAgIDI6ICdkb2NrJyxcbiAgICAgICAgMzogJ21pbGwnLFxuICAgICAgICA0OiAnY2xpbmljJyxcbiAgICAgICAgNTogJ3NvbGFyJyxcbiAgICAgIH07XG4gICAgICB0aGlzLnNlbGVjdGVkVG9vbCA9IGVyYVRvb2xbdGhpcy5lcmFdO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlRGVyaXZlZFN0YXRzKCk7XG4gICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goe1xuICAgICAgdHlwZTogJ2VyYV91bmxvY2snLFxuICAgICAgdGV4dDogdW5sb2NrZWROZXh0XG4gICAgICAgID8gYEVyYSAke3RoaXMuZXJhfTogJHtFUkFTW3RoaXMuZXJhXS5uYW1lfSBVbmxvY2tlZCFgXG4gICAgICAgIDogJ0dyYW5kIFN0ZXdhcmQgQ2Fwc3RvbmUgQ29tcGxldGUhJyxcbiAgICAgIGNvbG9yOiAnI2Y0Y2Q3NCcsXG4gICAgfSk7XG4gICAgcmV0dXJuIHVubG9ja2VkTmV4dDtcbiAgfVxuXG4gIHJlY29tcHV0ZURlcml2ZWRTdGF0cygpOiB2b2lkIHtcbiAgICAvLyAxLiBNYXJrIGR5a2UtcHJvdGVjdGVkIHRpbGVzIChNYW5oYXR0YW4gZGlzdGFuY2UgPD0gMiBmcm9tIGFueSBkeWtlKVxuICAgIGNvbnN0IGR5a2VDb29yZHM6IEFycmF5PHsgcjogbnVtYmVyOyBjOiBudW1iZXIgfT4gPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIHRoaXMuZ3JpZFtyXVtjXS5wcm90ZWN0ZWRCeUR5a2UgPSBmYWxzZTtcbiAgICAgICAgaWYgKHRoaXMuZ3JpZFtyXVtjXS5idWlsZGluZyA9PT0gJ2R5a2UnKSB7XG4gICAgICAgICAgZHlrZUNvb3Jkcy5wdXNoKHsgciwgYyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGZvciAoY29uc3QgZCBvZiBkeWtlQ29vcmRzKSB7XG4gICAgICAgICAgaWYgKE1hdGguYWJzKGQuciAtIHIpICsgTWF0aC5hYnMoZC5jIC0gYykgPD0gMikge1xuICAgICAgICAgICAgdGhpcy5ncmlkW3JdW2NdLnByb3RlY3RlZEJ5RHlrZSA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBUYWxseSBwb3B1bGF0aW9uLCBjbGVhbiB3YXRlciwgaGVhbHRoIHRhcmdldCwgYW5kIGNsZWFuIGVuZXJneSBncmlkXG4gICAgbGV0IHBvcCA9IDEwO1xuICAgIGxldCBjdyA9IDY0O1xuICAgIGxldCBoZWFsdGhCYXNlID0gNzI7XG4gICAgbGV0IGVuZXJneUdlbiA9IDA7XG4gICAgbGV0IGVuZXJneURlbWFuZCA9IDEyOyAvLyBiYXNlbGluZSB0b3duIGRlbWFuZFxuXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ncmlkW3JdW2NdLmJ1aWxkaW5nO1xuICAgICAgICBpZiAoIWIpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBkZWYgPSBCVUlMRElOR1NbYl07XG4gICAgICAgIHBvcCArPSBkZWYucG9wQm9udXM7XG4gICAgICAgIGN3ICs9IGRlZi5jbGVhbldhdGVyQm9udXM7XG4gICAgICAgIGhlYWx0aEJhc2UgKz0gZGVmLmhlYWx0aEJvbnVzO1xuICAgICAgICBpZiAoZGVmLmVuZXJneU13ID4gMCkgZW5lcmd5R2VuICs9IGRlZi5lbmVyZ3lNdztcbiAgICAgICAgZWxzZSBpZiAoZGVmLmVuZXJneU13IDwgMCkgZW5lcmd5RGVtYW5kICs9IE1hdGguYWJzKGRlZi5lbmVyZ3lNdyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wb3B1bGF0aW9uID0gcG9wO1xuICAgIHRoaXMuY2xlYW5XYXRlciA9IE1hdGgubWF4KDE1LCBNYXRoLm1pbigxMDAsIGN3IC0gdGhpcy5zbW9nTGV2ZWwgKiAwLjI1KSk7XG4gICAgY29uc3QgcmljZUhlYWx0aEJvbnVzID0gdGhpcy5yaWNlID49IDIwID8gNiA6IC04O1xuICAgIGNvbnN0IHNtb2dQZW5hbHR5ID0gdGhpcy5zbW9nTGV2ZWwgKiAwLjQ1O1xuICAgIGNvbnN0IGZsb29kUGVuYWx0eSA9IHRoaXMubW9uc29vbkFjdGl2ZSAmJiBkeWtlQ29vcmRzLmxlbmd0aCA8IDIgPyA4IDogMDtcbiAgICB0aGlzLmhlYWx0aEluZGV4ID0gTWF0aC5tYXgoXG4gICAgICAyMCxcbiAgICAgIE1hdGgubWluKDEwMCwgaGVhbHRoQmFzZSArICh0aGlzLmNsZWFuV2F0ZXIgLSA2NSkgKiAwLjI1ICsgcmljZUhlYWx0aEJvbnVzIC0gc21vZ1BlbmFsdHkgLSBmbG9vZFBlbmFsdHkpXG4gICAgKTtcbiAgICB0aGlzLmNsZWFuR3JpZFBjdCA9IGVuZXJneURlbWFuZCA+IDAgPyBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKGVuZXJneUdlbiAvIGVuZXJneURlbWFuZCkgKiAxMDApKSA6IDA7XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgZHQgPD0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjI1KTtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGNsYW1wZWREdDtcblxuICAgIC8vIDEuIE1vbnNvb24gJiBXYXRlciBMZXZlbCBDeWNsZVxuICAgIGNvbnN0IGR5a2VzID0gdGhpcy5jb3VudEJ1aWxkaW5ncygnZHlrZScpO1xuICAgIGNvbnN0IHdhdGVyd29ya3MgPSB0aGlzLmNvdW50QnVpbGRpbmdzKCd3YXRlcndvcmtzJyk7XG4gICAgY29uc3QgZmxvb2RNaXRpZ2F0aW9uID0gZHlrZXMgKiA5ICsgd2F0ZXJ3b3JrcyAqIDY7XG5cbiAgICBpZiAoIXRoaXMubW9uc29vbkFjdGl2ZSkge1xuICAgICAgdGhpcy5tb25zb29uVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgY29uc3QgdGFyZ2V0Tm9ybWFsV2F0ZXIgPSA0MiArIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAwLjQ1KSAqIDU7XG4gICAgICB0aGlzLndhdGVyTGV2ZWwgKz0gKHRhcmdldE5vcm1hbFdhdGVyIC0gdGhpcy53YXRlckxldmVsKSAqIGNsYW1wZWREdCAqIDEuNDtcbiAgICAgIGlmICh0aGlzLm1vbnNvb25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMubW9uc29vbkFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMubW9uc29vbkR1cmF0aW9uID0gMTA7XG4gICAgICAgIHRoaXMucGVuZGluZ0V2ZW50cy5wdXNoKHtcbiAgICAgICAgICB0eXBlOiAnbW9uc29vbl9zdGFydCcsXG4gICAgICAgICAgdGV4dDpcbiAgICAgICAgICAgIGR5a2VzID49IDJcbiAgICAgICAgICAgICAgPyAnTW9uc29vbiBTdXJnZSEgWW91ciBGbG9vZCBEeWtlcyBhcmUgaG9sZGluZyB0aGUgcml2ZXIhJ1xuICAgICAgICAgICAgICA6ICdNb25zb29uIEZsb29kIFN1cmdlISBCdWlsZCBGbG9vZCBEeWtlcyBvbiByaXZlcmJhbmtzIScsXG4gICAgICAgICAgYWxlcnQ6IGR5a2VzIDwgMixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9uc29vbkR1cmF0aW9uIC09IGNsYW1wZWREdDtcbiAgICAgIGNvbnN0IHBlYWtXYXRlciA9IE1hdGgubWF4KDU0LCA5MiAtIGZsb29kTWl0aWdhdGlvbik7XG4gICAgICB0aGlzLndhdGVyTGV2ZWwgKz0gKHBlYWtXYXRlciAtIHRoaXMud2F0ZXJMZXZlbCkgKiBjbGFtcGVkRHQgKiAxLjE7XG4gICAgICBpZiAodGhpcy5tb25zb29uRHVyYXRpb24gPD0gMCkge1xuICAgICAgICB0aGlzLm1vbnNvb25BY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5tb25zb29uVGltZXIgPSAyNjtcbiAgICAgICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goe1xuICAgICAgICAgIHR5cGU6ICdtb25zb29uX2VuZCcsXG4gICAgICAgICAgdGV4dDogJ01vbnNvb24gcmVjZWRpbmcgXHUyMDE0IGZlcnRpbGUgc2lsdCBlbnJpY2hlcyB0aGUgdmFsbGV5IScsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0aWxlIGZsb29kIHN0YXRlc1xuICAgIGNvbnN0IGlzRmxvb2RIZWlnaHQgPSB0aGlzLndhdGVyTGV2ZWwgPiA3MjtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLmdyaWRbcl1bY107XG4gICAgICAgIHQuZmxvb2RlZCA9IGlzRmxvb2RIZWlnaHQgJiYgdC50ZXJyYWluID09PSAnYmFuaycgJiYgIXQucHJvdGVjdGVkQnlEeWtlICYmIHQuYnVpbGRpbmcgIT09ICdkeWtlJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBCYW1ib28gUmFmdHMgZ2xpZGluZyBkb3duc3RyZWFtXG4gICAgY29uc3QgZG9ja3MgPSB0aGlzLmNvdW50QnVpbGRpbmdzKCdkb2NrJyk7XG4gICAgaWYgKHRoaXMuZXJhID49IDIgJiYgZG9ja3MgPiAwKSB7XG4gICAgICB0aGlzLnJhZnRTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnJhZnRTcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5yYWZ0cy5sZW5ndGggPCBNYXRoLm1pbig1LCBkb2NrcyArIDEpKSB7XG4gICAgICAgIHRoaXMucmFmdFNwYXduVGltZXIgPSBNYXRoLm1heCg1LjUsIDExIC0gZG9ja3MgKiAxLjgpO1xuICAgICAgICB0aGlzLmxhdW5jaEJhbWJvb1JhZnQodHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmFmdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJhZnQgPSB0aGlzLnJhZnRzW2ldO1xuICAgICAgcmFmdC5wcm9ncmVzcyArPSByYWZ0LnNwZWVkICogY2xhbXBlZER0O1xuICAgICAgaWYgKHJhZnQucHJvZ3Jlc3MgPj0gMS4wKSB7XG4gICAgICAgIHRoaXMucmFmdHMuc3BsaWNlKGksIDEpO1xuICAgICAgICB0aGlzLnJhZnRzRGVsaXZlcmVkKys7XG4gICAgICAgIHRoaXMuY29pbnMgKz0gcmFmdC5yZXdhcmRDb2lucztcbiAgICAgICAgdGhpcy5zY29yZSArPSA2MDtcbiAgICAgICAgdGhpcy5wZW5kaW5nRXZlbnRzLnB1c2goe1xuICAgICAgICAgIHR5cGU6ICdyYWZ0X2RlbGl2ZXInLFxuICAgICAgICAgIGNvbDogR1JJRF9DT0xTIC0gMSxcbiAgICAgICAgICByb3c6IFJJVkVSX0NFTlRFUl9ST1dTW0dSSURfQ09MUyAtIDFdLFxuICAgICAgICAgIHRleHQ6IGArJHtyYWZ0LnJld2FyZENvaW5zfSBUcmFkZSBDb2lucyFgLFxuICAgICAgICAgIGNvbG9yOiAnI2Y0Y2Q3NCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIFNtb2cgRHluYW1pY3MgJiBEcmlmdGluZyBTbW9nIENsb3Vkc1xuICAgIGxldCBuZXRTbW9nUmF0ZSA9IDA7XG4gICAgbGV0IG1pbGxDb3VudCA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ncmlkW3JdW2NdLmJ1aWxkaW5nO1xuICAgICAgICBpZiAoIWIpIGNvbnRpbnVlO1xuICAgICAgICBuZXRTbW9nUmF0ZSArPSBCVUlMRElOR1NbYl0uc21vZ1JhdGU7XG4gICAgICAgIGlmIChiID09PSAnbWlsbCcpIG1pbGxDb3VudCsrO1xuICAgICAgfVxuICAgIH1cbiAgICAvLyBHZW50bGUgbmF0dXJhbCBicmVlemUgZGlzcGVyc2lvbiBpZiBubyBtaWxscyBhcmUgcnVubmluZ1xuICAgIGlmIChtaWxsQ291bnQgPT09IDApIG5ldFNtb2dSYXRlIC09IDIuNTtcbiAgICB0aGlzLnNtb2dMZXZlbCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5zbW9nTGV2ZWwgKyBuZXRTbW9nUmF0ZSAqIGNsYW1wZWREdCAqIDAuNzUpKTtcblxuICAgIGNvbnN0IGRlc2lyZWRDbG91ZHMgPSB0aGlzLnNtb2dMZXZlbCA+IDggPyBNYXRoLm1pbigxNCwgTWF0aC5jZWlsKHRoaXMuc21vZ0xldmVsIC8gOCkpIDogMDtcbiAgICB3aGlsZSAodGhpcy5zbW9nQ2xvdWRzLmxlbmd0aCA8IGRlc2lyZWRDbG91ZHMpIHtcbiAgICAgIHRoaXMuc21vZ0Nsb3Vkcy5wdXNoKHtcbiAgICAgICAgaWQ6IHRoaXMubmV4dENsb3VkSWQrKyxcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogMC4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgIHZ4OiAwLjAxNSArIE1hdGgucmFuZG9tKCkgKiAwLjAyLFxuICAgICAgICB2eTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMDgsXG4gICAgICAgIHJhZGl1czogMC4wNTUgKyBNYXRoLnJhbmRvbSgpICogMC4wNDUsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgd2hpbGUgKHRoaXMuc21vZ0Nsb3Vkcy5sZW5ndGggPiBkZXNpcmVkQ2xvdWRzKSB7XG4gICAgICB0aGlzLnNtb2dDbG91ZHMucG9wKCk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgY2xvdWQgb2YgdGhpcy5zbW9nQ2xvdWRzKSB7XG4gICAgICBjbG91ZC54ICs9IGNsb3VkLnZ4ICogY2xhbXBlZER0O1xuICAgICAgY2xvdWQueSArPSBjbG91ZC52eSAqIGNsYW1wZWREdDtcbiAgICAgIGlmIChjbG91ZC54ID4gMS4xKSBjbG91ZC54ID0gLTAuMTtcbiAgICAgIGlmIChjbG91ZC55IDwgMC4wOCB8fCBjbG91ZC55ID4gMC45MikgY2xvdWQudnkgKj0gLTE7XG4gICAgfVxuXG4gICAgLy8gNC4gRWNvbm9teSAmIEhlYWx0aCBUaWNrIChldmVyeSAxLjBzKVxuICAgIHRoaXMuZWNvbm9teUFjY3VtICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy5lY29ub215QWNjdW0gPj0gMS4wKSB7XG4gICAgICB0aGlzLmVjb25vbXlBY2N1bSAtPSAxLjA7XG4gICAgICBjb25zdCBzbW9nRWZmaWNpZW5jeSA9IHRoaXMuc21vZ0xldmVsID4gMjUgPyBNYXRoLm1heCgwLjQ1LCAxIC0gKHRoaXMuc21vZ0xldmVsIC0gMjUpICogMC4wMDgpIDogMS4wO1xuXG4gICAgICBsZXQgY29pbkdhaW4gPSAxLjU7IC8vIGJhc2VsaW5lIHZhbGxleSB0cmFkZVxuICAgICAgbGV0IHJpY2VHYWluID0gMC41O1xuICAgICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgICBpZiAoIXRpbGUuYnVpbGRpbmcpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HU1t0aWxlLmJ1aWxkaW5nXTtcbiAgICAgICAgICBjb25zdCB0aWxlTXVsdCA9IHRpbGUuZmxvb2RlZCA/IDAuMzUgOiAxLjA7XG4gICAgICAgICAgY29pbkdhaW4gKz0gZGVmLmNvaW5SYXRlICogdGlsZU11bHQgKiBzbW9nRWZmaWNpZW5jeTtcbiAgICAgICAgICByaWNlR2FpbiArPSBkZWYucmljZVJhdGUgKiB0aWxlTXVsdCAqICh0aWxlLnRlcnJhaW4gPT09ICdiYW5rJyAmJiB0aWxlLmJ1aWxkaW5nID09PSAncGFkZHknID8gMS4yIDogMS4wKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmNvaW5zID0gTWF0aC5tYXgoMCwgdGhpcy5jb2lucyArIGNvaW5HYWluKTtcbiAgICAgIHRoaXMucmljZSA9IE1hdGgubWF4KDAsIHRoaXMucmljZSArIHJpY2VHYWluKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCgoY29pbkdhaW4gKyBNYXRoLm1heCgwLCByaWNlR2FpbikpICogMC4zNSkpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVEZXJpdmVkU3RhdHMoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCVUlMRElOR19PUkRFUiwgQlVJTERJTkdTLCBFUkFTIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IFZhbGxleUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBWYWxsZXlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEVyYUlkLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIFZhbGxleVVJIHtcbiAgcHJpdmF0ZSBzaW06IFZhbGxleVNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW86IFZhbGxleUF1ZGlvO1xuICBwcml2YXRlIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25OZXdWYWxsZXk6ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TYXZlQ2hlY2twb2ludDogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gIHByaXZhdGUgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlcmFOdW1FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXJhLW51bScpITtcbiAgcHJpdmF0ZSBlcmFUaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lcmEtdGl0bGUnKSE7XG4gIHByaXZhdGUgZXJhR29hbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lcmEtZ29hbCcpITtcbiAgcHJpdmF0ZSB2ZXJpZnlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyaWZ5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVzQ29pbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWNvaW5zJykhO1xuICBwcml2YXRlIHJlc1JpY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXJpY2UnKSE7XG4gIHByaXZhdGUgcmVzUG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1wb3AnKSE7XG4gIHByaXZhdGUgcmVzV2F0ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXdhdGVyJykhO1xuICBwcml2YXRlIHJlc1Ntb2cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXNtb2cnKSE7XG4gIHByaXZhdGUgcmVzSGVhbHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1oZWFsdGgnKSE7XG4gIHByaXZhdGUgcmVzR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtZ3JpZCcpITtcblxuICBwcml2YXRlIGNoaXBXYXRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGlwLXdhdGVyJykhO1xuICBwcml2YXRlIGNoaXBTbW9nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtc21vZycpITtcbiAgcHJpdmF0ZSBjaGlwSGVhbHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtaGVhbHRoJykhO1xuICBwcml2YXRlIGNoaXBHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtZ3JpZCcpITtcblxuICBwcml2YXRlIGJ0bkJhZGdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmFkZ2VzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blBhdXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuICBwcml2YXRlIHRvb2xiYXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidWlsZC10b29sYmFyJykhO1xuICBwcml2YXRlIHRvb2xIaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1oaW50JykhO1xuXG4gIHByaXZhdGUgbWFzdGVyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc3RlcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgbWFzdGVyeURvbWFpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXN0ZXJ5LWRvbWFpbicpITtcbiAgcHJpdmF0ZSBtYXN0ZXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFzdGVyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBtYXN0ZXJ5UXVlc3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFzdGVyeS1xdWVzdGlvbicpITtcbiAgcHJpdmF0ZSBtYXN0ZXJ5Q2hvaWNlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXN0ZXJ5LWNob2ljZXMnKSE7XG4gIHByaXZhdGUgbWFzdGVyeUZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc3RlcnktZmVlZGJhY2snKSE7XG4gIHByaXZhdGUgbWFzdGVyeUFkdmFuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFzdGVyeS1hZHZhbmNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbWFzdGVyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hc3RlcnktY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJhZGdlc01vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhZGdlcy1tb2RhbCcpITtcbiAgcHJpdmF0ZSBiYWRnZXNTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhZGdlcy1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGJhZGdlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYWRnZS1ncmlkJykhO1xuICBwcml2YXRlIGJhZGdlc0Nsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhZGdlcy1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkV4cG9ydENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4cG9ydC1jYXJkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV3VmFsbGV5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXctdmFsbGV5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RCdWlsdEVyYTogRXJhSWQgfCAwID0gMDtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBzaW06IFZhbGxleVNpbXVsYXRpb24sXG4gICAgYXVkaW86IFZhbGxleUF1ZGlvLFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgICAgIG9uTmV3VmFsbGV5OiAoKSA9PiB2b2lkO1xuICAgICAgb25TYXZlQ2hlY2twb2ludDogKCkgPT4gdm9pZDtcbiAgICB9XG4gICkge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLm9uU3RhcnQgPSBjYWxsYmFja3Mub25TdGFydDtcbiAgICB0aGlzLm9uTmV3VmFsbGV5ID0gY2FsbGJhY2tzLm9uTmV3VmFsbGV5O1xuICAgIHRoaXMub25TYXZlQ2hlY2twb2ludCA9IGNhbGxiYWNrcy5vblNhdmVDaGVja3BvaW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWJ1aWxkVG9vbGJhcigpO1xuICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmRpc21pc3NUaXRsZSgpO1xuICAgICAgdGhpcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnZlcmlmeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbk1hc3RlcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tYXN0ZXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm1hc3RlcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tYXN0ZXJ5QWR2YW5jZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZXJhX3VubG9jaycpO1xuICAgICAgY29uc3QgdW5sb2NrZWROZXh0ID0gdGhpcy5zaW0uY29tcGxldGVDdXJyZW50RXJhTWFzdGVyeSgpO1xuICAgICAgdGhpcy5tYXN0ZXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVidWlsZFRvb2xiYXIoKTtcbiAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICAgICAgdGhpcy5vblNhdmVDaGVja3BvaW50KCk7XG4gICAgICBpZiAoIXVubG9ja2VkTmV4dCkge1xuICAgICAgICB0aGlzLm9wZW5CYWRnZXNNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5CYWRnZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5CYWRnZXNNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iYWRnZXNDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYmFkZ2VzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkV4cG9ydENhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmV4cG9ydEJhZGdlQ2FyZFBuZygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXdWYWxsZXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmJhZGdlc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5vbk5ld1ZhbGxleSgpO1xuICAgICAgdGhpcy5yZWJ1aWxkVG9vbGJhcigpO1xuICAgICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kJztcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNpbS5wYXVzZWQgPSAhdGhpcy5zaW0ucGF1c2VkO1xuICAgICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHRoaXMuc2ltLnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpID09PSBmYWxzZSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIHRoaXMuc3RhcnRCdG4uY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYnRuTXV0ZS5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2InIHx8IGUua2V5ID09PSAnQicpIHtcbiAgICAgICAgdGhpcy5vcGVuQmFkZ2VzTW9kYWwoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYnRuUGF1c2UuY2xpY2soKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPj0gJzEnICYmIGUua2V5IDw9ICc5Jykge1xuICAgICAgICBjb25zdCBpZHggPSBwYXJzZUludChlLmtleSwgMTApIC0gMTtcbiAgICAgICAgY29uc3QgYklkID0gQlVJTERJTkdfT1JERVJbaWR4XTtcbiAgICAgICAgaWYgKGJJZCAmJiBCVUlMRElOR1NbYklkXS5lcmEgPD0gdGhpcy5zaW0uZXJhKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RUb29sKGJJZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGRpc21pc3NUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93VG9hc3QodGV4dDogc3RyaW5nLCBhbGVydCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0JywgYWxlcnQpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0sIDM0MDApO1xuICB9XG5cbiAgc2VsZWN0VG9vbCh0b29sOiBUb29sSWQpOiB2b2lkIHtcbiAgICBpZiAodG9vbCA9PT0gJ2xhdW5jaF9yYWZ0Jykge1xuICAgICAgdGhpcy5zaW0ubGF1bmNoQmFtYm9vUmFmdChmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2ltLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgIHRoaXMudXBkYXRlVG9vbGJhckFjdGl2ZVN0YXRlKCk7XG4gIH1cblxuICByZWJ1aWxkVG9vbGJhcigpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RCdWlsdEVyYSA9IHRoaXMuc2ltLmVyYTtcbiAgICB0aGlzLnRvb2xiYXJFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgaWQgb2YgQlVJTERJTkdfT1JERVIpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HU1tpZF07XG4gICAgICBjb25zdCBsb2NrZWQgPSBkZWYuZXJhID4gdGhpcy5zaW0uZXJhO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGB0b29sLWJ0biR7bG9ja2VkID8gJyBsb2NrZWQnIDogJyd9JHt0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPT09IGlkID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIGJ0bi5kYXRhc2V0LnRvb2wgPSBpZDtcbiAgICAgIGJ0bi50aXRsZSA9IGAke2RlZi5uYW1lfSAoJHtkZWYuY29zdH0gQ29pbnMpIFx1MjAxNCAke2RlZi5kZXNjcmlwdGlvbn1gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLWVyYS10YWdcIj5FJHtkZWYuZXJhfTwvc3Bhbj5cbiAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy8ke2RlZi5zcHJpdGVLZXl9LnBuZ1wiIGFsdD1cIiR7ZGVmLnNob3J0TmFtZX1cIiAvPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInRvb2wtbmFtZVwiPiR7ZGVmLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidG9vbC1jb3N0XCI+JHtsb2NrZWQgPyBgRXJhICR7ZGVmLmVyYX1gIDogYCR7ZGVmLmNvc3R9Y2B9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGxvY2tlZCkge1xuICAgICAgICAgIHRoaXMuc2hvd1RvYXN0KGBDb21wbGV0ZSBFcmEgJHtkZWYuZXJhIC0gMX0gTWFzdGVyeSB0byB1bmxvY2sgJHtkZWYubmFtZX0hYCwgdHJ1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2VsZWN0VG9vbChpZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudG9vbGJhckVsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgLy8gTGF1bmNoIFJhZnQgYWN0aW9uIGJ1dHRvbiAoRXJhIDIrKVxuICAgIGNvbnN0IHJhZnRMb2NrZWQgPSB0aGlzLnNpbS5lcmEgPCAyO1xuICAgIGNvbnN0IHJhZnRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICByYWZ0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICByYWZ0QnRuLmNsYXNzTmFtZSA9IGB0b29sLWJ0biR7cmFmdExvY2tlZCA/ICcgbG9ja2VkJyA6ICcnfWA7XG4gICAgcmFmdEJ0bi5kYXRhc2V0LnRvb2wgPSAnbGF1bmNoX3JhZnQnO1xuICAgIHJhZnRCdG4udGl0bGUgPSAnTGF1bmNoIGEgQmFtYm9vIFRyYWRlIFJhZnQgYWxvbmcgdGhlIHJpdmVyIGN1cnJlbnQgKEVyYSAyKyknO1xuICAgIHJhZnRCdG4uaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLWVyYS10YWdcIj5FMjwvc3Bhbj5cbiAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcmFmdC5wbmdcIiBhbHQ9XCJSYWZ0XCIgLz5cbiAgICAgIDxzcGFuIGNsYXNzPVwidG9vbC1uYW1lXCI+U2VuZCBSYWZ0PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLWNvc3RcIj4ke3JhZnRMb2NrZWQgPyAnRXJhIDInIDogJ1RyYWRlJ308L3NwYW4+XG4gICAgYDtcbiAgICByYWZ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHJhZnRMb2NrZWQpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ1VubG9jayBFcmEgMiAoTWFyaXRpbWUgVHJhZGUpIHRvIGxhdW5jaCBiYW1ib28gcmFmdHMhJywgdHJ1ZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2ltLmxhdW5jaEJhbWJvb1JhZnQoZmFsc2UpO1xuICAgIH0pO1xuICAgIHRoaXMudG9vbGJhckVsLmFwcGVuZENoaWxkKHJhZnRCdG4pO1xuXG4gICAgLy8gRGVtb2xpc2ggdG9vbFxuICAgIGNvbnN0IGRlbW9CdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBkZW1vQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBkZW1vQnRuLmNsYXNzTmFtZSA9IGB0b29sLWJ0biR7dGhpcy5zaW0uc2VsZWN0ZWRUb29sID09PSAnZGVtb2xpc2gnID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICBkZW1vQnRuLmRhdGFzZXQudG9vbCA9ICdkZW1vbGlzaCc7XG4gICAgZGVtb0J0bi50aXRsZSA9ICdDbGVhciBhIHN0cnVjdHVyZSBhbmQgcmVmdW5kIDUwJSBDb2lucyc7XG4gICAgZGVtb0J0bi5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidG9vbC1pY29uLWdseXBoXCI+XHUyNzE1PC9kaXY+XG4gICAgICA8c3BhbiBjbGFzcz1cInRvb2wtbmFtZVwiPkNsZWFyPC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJ0b29sLWNvc3RcIj41MCU8L3NwYW4+XG4gICAgYDtcbiAgICBkZW1vQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RUb29sKCdkZW1vbGlzaCcpKTtcbiAgICB0aGlzLnRvb2xiYXJFbC5hcHBlbmRDaGlsZChkZW1vQnRuKTtcblxuICAgIHRoaXMudXBkYXRlVG9vbGJhckFjdGl2ZVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRvb2xiYXJBY3RpdmVTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBidXR0b25zID0gdGhpcy50b29sYmFyRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50b29sLWJ0bicpO1xuICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQudG9vbCA9PT0gdGhpcy5zaW0uc2VsZWN0ZWRUb29sKTtcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLnNpbS5zZWxlY3RlZFRvb2wgPT09ICdkZW1vbGlzaCcpIHtcbiAgICAgIHRoaXMudG9vbEhpbnRFbC50ZXh0Q29udGVudCA9ICdDbGVhciBUb29sOiBUYXAgYW55IGJ1aWx0IHN0cnVjdHVyZSB0byByZW1vdmUgaXQgYW5kIHJlY292ZXIgNTAlIENvaW5zLic7XG4gICAgICB0aGlzLnRvb2xIaW50RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNpbS5zZWxlY3RlZFRvb2wgIT09ICdsYXVuY2hfcmFmdCcpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HU1t0aGlzLnNpbS5zZWxlY3RlZFRvb2xdO1xuICAgICAgdGhpcy50b29sSGludEVsLnRleHRDb250ZW50ID0gYCR7ZGVmLm5hbWV9ICgke2RlZi5jb3N0fSBDb2lucykgXHUyMDE0ICR7ZGVmLmRlc2NyaXB0aW9ufWA7XG4gICAgICB0aGlzLnRvb2xIaW50RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudG9vbEhpbnRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICByZWZyZXNoSHVkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxhc3RCdWlsdEVyYSAhPT0gdGhpcy5zaW0uZXJhKSB7XG4gICAgICB0aGlzLnJlYnVpbGRUb29sYmFyKCk7XG4gICAgfVxuXG4gICAgY29uc3QgZXJhRGVmID0gRVJBU1t0aGlzLnNpbS5lcmFdO1xuICAgIGNvbnN0IGdvYWwgPSB0aGlzLnNpbS5nZXRFbmdpbmVlcmluZ0dvYWxTdGF0dXMoKTtcblxuICAgIHRoaXMuZXJhTnVtRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zaW0uZXJhKTtcbiAgICB0aGlzLmVyYVRpdGxlRWwudGV4dENvbnRlbnQgPSBgRXJhICR7dGhpcy5zaW0uZXJhfTogJHtlcmFEZWYubmFtZX1gO1xuICAgIHRoaXMuZXJhR29hbEVsLnRleHRDb250ZW50ID0gZ29hbC5wcm9ncmVzc1RleHQ7XG4gICAgdGhpcy52ZXJpZnlCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWdvYWwubWV0KTtcblxuICAgIHRoaXMucmVzQ29pbnMudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5mbG9vcih0aGlzLnNpbS5jb2lucykpO1xuICAgIHRoaXMucmVzUmljZS50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHRoaXMuc2ltLnJpY2UpKTtcbiAgICB0aGlzLnJlc1BvcC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLmZsb29yKHRoaXMuc2ltLnBvcHVsYXRpb24pKTtcbiAgICB0aGlzLnJlc1dhdGVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aGlzLnNpbS53YXRlckxldmVsKX0lYDtcbiAgICB0aGlzLnJlc1Ntb2cudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnNtb2dMZXZlbCl9JWA7XG4gICAgdGhpcy5yZXNIZWFsdGgudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmhlYWx0aEluZGV4KX0lYDtcbiAgICB0aGlzLnJlc0dyaWQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuc2ltLmNsZWFuR3JpZFBjdCl9JWA7XG5cbiAgICB0aGlzLmNoaXBXYXRlci5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgdGhpcy5zaW0ud2F0ZXJMZXZlbCA+IDcyKTtcbiAgICB0aGlzLmNoaXBTbW9nLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCB0aGlzLnNpbS5zbW9nTGV2ZWwgPiAyNSk7XG4gICAgdGhpcy5jaGlwU21vZy5jbGFzc0xpc3QudG9nZ2xlKCdnb29kJywgdGhpcy5zaW0uZXJhID49IDMgJiYgdGhpcy5zaW0uc21vZ0xldmVsIDw9IDE1KTtcbiAgICB0aGlzLmNoaXBIZWFsdGguY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHRoaXMuc2ltLmhlYWx0aEluZGV4IDwgNjUpO1xuICAgIHRoaXMuY2hpcEhlYWx0aC5jbGFzc0xpc3QudG9nZ2xlKCdnb29kJywgdGhpcy5zaW0uaGVhbHRoSW5kZXggPj0gODUpO1xuICAgIHRoaXMuY2hpcEdyaWQuY2xhc3NMaXN0LnRvZ2dsZSgnZ29vZCcsIHRoaXMuc2ltLmNsZWFuR3JpZFBjdCA+PSAxMDApO1xuXG4gICAgY29uc3QgZWFybmVkQ291bnQgPSB0aGlzLnNpbS5iYWRnZXMuZmlsdGVyKChiKSA9PiBiLmVhcm5lZCkubGVuZ3RoO1xuICAgIHRoaXMuYnRuQmFkZ2VzLnRleHRDb250ZW50ID0gYEJhZGdlcyAoJHtlYXJuZWRDb3VudH0vNSlgO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ011dGVkJyA6ICdTb3VuZCc7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHRoaXMuc2ltLnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcbiAgfVxuXG4gIG9wZW5NYXN0ZXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgZXJhRGVmID0gRVJBU1t0aGlzLnNpbS5lcmFdO1xuICAgIGNvbnN0IGNoID0gZXJhRGVmLmNoYWxsZW5nZTtcbiAgICB0aGlzLnNpbS5wYXVzZWQgPSB0cnVlO1xuXG4gICAgdGhpcy5tYXN0ZXJ5RG9tYWluLnRleHRDb250ZW50ID0gY2guZG9tYWluO1xuICAgIHRoaXMubWFzdGVyeVRpdGxlLnRleHRDb250ZW50ID0gYEVyYSAke3RoaXMuc2ltLmVyYX0gTWFzdGVyeTogJHtjaC5iYWRnZVRpdGxlfWA7XG4gICAgdGhpcy5tYXN0ZXJ5UXVlc3Rpb24udGV4dENvbnRlbnQgPSBjaC5xdWVzdGlvbjtcbiAgICB0aGlzLm1hc3RlcnlDaG9pY2VzLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMubWFzdGVyeUZlZWRiYWNrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWFzdGVyeUFkdmFuY2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tYXN0ZXJ5QWR2YW5jZS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnNpbS5lcmEgPCA1ID8gYFVubG9jayBFcmEgJHt0aGlzLnNpbS5lcmEgKyAxfWAgOiAnQ2xhaW0gR3JhbmQgU3Rld2FyZCBDYXJkJztcblxuICAgIGNoLmNob2ljZXMuZm9yRWFjaCgoY2hvaWNlVGV4dCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gY2hvaWNlVGV4dDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGlkeCA9PT0gY2guY29ycmVjdEluZGV4KSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb2luJyk7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgICAgICB0aGlzLm1hc3RlcnlGZWVkYmFjay50ZXh0Q29udGVudCA9IGNoLnN1Y2Nlc3NOb3RlO1xuICAgICAgICAgIHRoaXMubWFzdGVyeUZlZWRiYWNrLmNsYXNzTmFtZSA9ICdtb2RhbC1mZWVkYmFjayBzdWNjZXNzJztcbiAgICAgICAgICB0aGlzLm1hc3RlcnlBZHZhbmNlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICAgIC8vIERpc2FibGUgYWxsIGNob2ljZXMgb25jZSBhbnN3ZXJlZCBjb3JyZWN0bHlcbiAgICAgICAgICB0aGlzLm1hc3RlcnlDaG9pY2VzXG4gICAgICAgICAgICAucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5jaG9pY2UtYnRuJylcbiAgICAgICAgICAgIC5mb3JFYWNoKChiKSA9PiAoYi5kaXNhYmxlZCA9IHRydWUpKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RlbW9saXNoJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICAgICAgdGhpcy5tYXN0ZXJ5RmVlZGJhY2sudGV4dENvbnRlbnQgPSBgSGludDogJHtjaC5oaW50fWA7XG4gICAgICAgICAgdGhpcy5tYXN0ZXJ5RmVlZGJhY2suY2xhc3NOYW1lID0gJ21vZGFsLWZlZWRiYWNrIGhpbnQnO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMubWFzdGVyeUNob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMubWFzdGVyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgb3BlbkJhZGdlc01vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGVhcm5lZENvdW50ID0gdGhpcy5zaW0uYmFkZ2VzLmZpbHRlcigoYikgPT4gYi5lYXJuZWQpLmxlbmd0aDtcbiAgICB0aGlzLmJhZGdlc1N1bW1hcnkudGV4dENvbnRlbnQgPVxuICAgICAgZWFybmVkQ291bnQgPT09IDVcbiAgICAgICAgPyBgR3JhbmQgVmFsbGV5IFN0ZXdhcmQhIEFsbCA1IGNyb3NzLWRpc2NpcGxpbmFyeSBlcmFzIG1hc3RlcmVkIFx1MjAxNCBWYWxsZXkgU2NvcmU6ICR7TWF0aC5yb3VuZCh0aGlzLnNpbS5zY29yZSl9IFx1MjAyMiBQb3B1bGF0aW9uOiAke3RoaXMuc2ltLnBvcHVsYXRpb259IFx1MjAyMiBDbGVhbiBHcmlkOiAke3RoaXMuc2ltLmNsZWFuR3JpZFBjdH0lLmBcbiAgICAgICAgOiBgUHJvZ3Jlc3M6ICR7ZWFybmVkQ291bnR9LzUgRXJhIEJhZGdlcyBFYXJuZWQgXHUyMDIyIEN1cnJlbnQgVmFsbGV5IFNjb3JlOiAke01hdGgucm91bmQodGhpcy5zaW0uc2NvcmUpfS4gRXhwb3J0IHlvdXIgcGVyc29uYWxpemVkIG1hc3RlcnkgY2FyZCBhbnl0aW1lIWA7XG5cbiAgICB0aGlzLmJhZGdlR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHJlYyBvZiB0aGlzLnNpbS5iYWRnZXMpIHtcbiAgICAgIGNvbnN0IGVyYURlZiA9IEVSQVNbcmVjLmVyYV07XG4gICAgICBjb25zdCB0aWxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0aWxlLmNsYXNzTmFtZSA9IGBiYWRnZS10aWxlJHtyZWMuZWFybmVkID8gJyBlYXJuZWQnIDogJyd9YDtcbiAgICAgIHRpbGUuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtdGlsZS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4+RXJhICR7cmVjLmVyYX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4+JHtyZWMuZWFybmVkID8gJ1x1MjYwNSBNYXN0ZXJlZCcgOiAnSW4gUHJvZ3Jlc3MnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS10aWxlLW5hbWVcIj4ke2VyYURlZi5jaGFsbGVuZ2UuYmFkZ2VUaXRsZX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLXRpbGUtc2tpbGxcIj4ke2VyYURlZi5jaGFsbGVuZ2UuYmFkZ2VTa2lsbH08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmJhZGdlR3JpZC5hcHBlbmRDaGlsZCh0aWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLmJhZGdlc01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvcnRCYWRnZUNhcmRQbmcoKTogdm9pZCB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgY2FudmFzLndpZHRoID0gMTIwMDtcbiAgICBjYW52YXMuaGVpZ2h0ID0gNzAwO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSByZXR1cm47XG5cbiAgICAvLyBMdW1pbm91cyB0ZWFrLWFuZC1lbWVyYWxkIGNlcnRpZmljYXRlIGJhY2tkcm9wXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAxMjAwLCA3MDApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMTQyNjIwJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAnIzFkMzYyZCcpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMTEyMDFiJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIDEyMDAsIDcwMCk7XG5cbiAgICAvLyBPcm5hdGUgZ29sZGVuIGRvdWJsZSBib3JkZXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2YyYzQ1YSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDY7XG4gICAgY3R4LnN0cm9rZVJlY3QoMjQsIDI0LCAxMTUyLCA2NTIpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0MiwgMTk2LCA5MCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2VSZWN0KDM4LCAzOCwgMTEyNCwgNjI0KTtcblxuICAgIC8vIEhlYWRlciB0eXBvZ3JhcGh5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNDljNWQzJztcbiAgICBjdHguZm9udCA9ICdib2xkIDIwcHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ1NVUllBLU1FS0hBIFJJVkVSIFZBTExFWSBcdTIwMjIgQ1JPU1MtRElTQ0lQTElOQVJZIENBUFNUT05FJywgNjAwLCA5MCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNGNkNzQnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgNDhweCBTcGVjdHJhbCwgc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnUml2ZXIgVmFsbGV5IFN0ZXdhcmQgTWFzdGVyeSBDYXJkJywgNjAwLCAxNDgpO1xuXG4gICAgY29uc3QgZWFybmVkQ291bnQgPSB0aGlzLnNpbS5iYWRnZXMuZmlsdGVyKChiKSA9PiBiLmVhcm5lZCkubGVuZ3RoO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2U4ZjFlNCc7XG4gICAgY3R4LmZvbnQgPSAnMjJweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYEJhZGdlcyBFYXJuZWQ6ICR7ZWFybmVkQ291bnR9IC8gNSAgIFx1MjAyMiAgIFZhbGxleSBTY29yZTogJHtNYXRoLnJvdW5kKHRoaXMuc2ltLnNjb3JlKX0gICBcdTIwMjIgICBQb3B1bGF0aW9uOiAke3RoaXMuc2ltLnBvcHVsYXRpb259ICAgXHUyMDIyICAgQ2xlYW4gR3JpZDogJHt0aGlzLnNpbS5jbGVhbkdyaWRQY3R9JWAsXG4gICAgICA2MDAsXG4gICAgICAxOTVcbiAgICApO1xuXG4gICAgLy8gRml2ZSBFcmEgQmFkZ2UgQ2FyZHNcbiAgICBjb25zdCBjYXJkVyA9IDIwNDtcbiAgICBjb25zdCBjYXJkSCA9IDMxMDtcbiAgICBjb25zdCBnYXAgPSAyMDtcbiAgICBjb25zdCBzdGFydFggPSAoMTIwMCAtICg1ICogY2FyZFcgKyA0ICogZ2FwKSkgLyAyO1xuICAgIGNvbnN0IHN0YXJ0WSA9IDI0NTtcblxuICAgIHRoaXMuc2ltLmJhZGdlcy5mb3JFYWNoKChyZWMsIGkpID0+IHtcbiAgICAgIGNvbnN0IHggPSBzdGFydFggKyBpICogKGNhcmRXICsgZ2FwKTtcbiAgICAgIGNvbnN0IHkgPSBzdGFydFk7XG4gICAgICBjb25zdCBlcmFEZWYgPSBFUkFTW3JlYy5lcmFdO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gcmVjLmVhcm5lZCA/ICdyZ2JhKDcyLCAyMDEsIDEzOCwgMC4yKScgOiAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjA1KSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByZWMuZWFybmVkID8gJyNmMmM0NWEnIDogJ3JnYmEoMjI5LCAxODcsIDEwOCwgMC4yNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHJlYy5lYXJuZWQgPyAzIDogMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJvdW5kUmVjdCh4LCB5LCBjYXJkVywgY2FyZEgsIDE2KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFN0YXIgLyBFbWJsZW0gY2lyY2xlXG4gICAgICBjdHguZmlsbFN0eWxlID0gcmVjLmVhcm5lZCA/ICcjZjJjNDVhJyA6ICcjMzU0ODQwJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCArIGNhcmRXIC8gMiwgeSArIDcyLCAzNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJlYy5lYXJuZWQgPyAnIzE4MjQxZScgOiAnIzk2YTY5Yyc7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDI4cHggU3BlY3RyYWwsIHNlcmlmJztcbiAgICAgIGN0eC5maWxsVGV4dChyZWMuZWFybmVkID8gJ1x1MjYwNScgOiBTdHJpbmcocmVjLmVyYSksIHggKyBjYXJkVyAvIDIsIHkgKyA4Mik7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ5YzVkMyc7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDE0cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxUZXh0KGBFUkEgJHtyZWMuZXJhfWAsIHggKyBjYXJkVyAvIDIsIHkgKyAxMzIpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmNGNkNzQnO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxOHB4IFNwZWN0cmFsLCBzZXJpZic7XG4gICAgICBjdHguZmlsbFRleHQoZXJhRGVmLmNoYWxsZW5nZS5iYWRnZVRpdGxlLCB4ICsgY2FyZFcgLyAyLCB5ICsgMTY1LCBjYXJkVyAtIDIwKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZDNkZmQxJztcbiAgICAgIGN0eC5mb250ID0gJzE0cHggVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxUZXh0KGVyYURlZi5jaGFsbGVuZ2UuYmFkZ2VTa2lsbCwgeCArIGNhcmRXIC8gMiwgeSArIDIwMiwgY2FyZFcgLSAyMik7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSByZWMuZWFybmVkID8gJyM5Y2Y1YzcnIDogJyM4ZDliOTInO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxNXB4IFZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsVGV4dChyZWMuZWFybmVkID8gJ1ZFUklGSUVEJyA6ICdMT0NLRUQnLCB4ICsgY2FyZFcgLyAyLCB5ICsgMjY1KTtcbiAgICB9KTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzliYjBhNCc7XG4gICAgY3R4LmZvbnQgPSAnMTZweCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KCdBd2FyZGVkIGZvciBjcm9zcy1kaXNjaXBsaW5hcnkgbWFzdGVyeSBpbiBTY2llbmNlLCBNYXRoZW1hdGljcywgSGlzdG9yeSwgQ2l2aWNzICYgQ2xlYW4tR3JpZCBFY29ub21pY3MnLCA2MDAsIDYyMik7XG5cbiAgICBjb25zdCBsaW5rID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYScpO1xuICAgIGxpbmsuZG93bmxvYWQgPSAncml2ZXItdmFsbGV5LXN0ZXdhcmQtbWFzdGVyeS1jYXJkLnBuZyc7XG4gICAgbGluay5ocmVmID0gY2FudmFzLnRvRGF0YVVSTCgnaW1hZ2UvcG5nJyk7XG4gICAgbGluay5jbGljaygpO1xuICAgIHRoaXMuc2hvd1RvYXN0KCdQZXJzb25hbGl6ZWQgTWFzdGVyeSBCYWRnZSBDYXJkIGV4cG9ydGVkIGFzIFBORyEnKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFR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akMsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFdBQVc7QUFBQSxNQUNULElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLE1BQU07QUFBQSxNQUNOLGdCQUFnQixDQUFDLFVBQVUsUUFBUSxVQUFVO0FBQUEsTUFDN0MsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLE1BQU07QUFBQSxNQUNOLGdCQUFnQixDQUFDLFVBQVUsUUFBUSxVQUFVO0FBQUEsTUFDN0MsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLE1BQU07QUFBQSxNQUNOLGdCQUFnQixDQUFDLE1BQU07QUFBQSxNQUN2QixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixpQkFBaUI7QUFBQSxNQUNqQixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsT0FBTztBQUFBLE1BQ0wsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsTUFBTTtBQUFBLE1BQ04sZ0JBQWdCLENBQUMsWUFBWSxVQUFVLE1BQU07QUFBQSxNQUM3QyxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixpQkFBaUI7QUFBQSxNQUNqQixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsV0FBVztBQUFBLE1BQ1QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsTUFBTTtBQUFBLE1BQ04sZ0JBQWdCLENBQUMsVUFBVSxVQUFVO0FBQUEsTUFDckMsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsTUFDakIsVUFBVTtBQUFBLElBQ1o7QUFBQSxFQUNGO0FBRU8sTUFBTSxpQkFBK0I7QUFBQSxJQUMxQztBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7QUFFTyxNQUFNLE9BQThCO0FBQUEsSUFDekMsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsaUJBQWlCO0FBQUEsTUFDakIsV0FBVztBQUFBLFFBQ1QsUUFBUTtBQUFBLFFBQ1IsWUFBWTtBQUFBLFFBQ1osWUFBWTtBQUFBLFFBQ1osVUFDRTtBQUFBLFFBQ0YsU0FBUztBQUFBLFVBQ1A7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLGNBQWM7QUFBQSxRQUNkLE1BQU07QUFBQSxRQUNOLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsaUJBQWlCO0FBQUEsTUFDakIsV0FBVztBQUFBLFFBQ1QsUUFBUTtBQUFBLFFBQ1IsWUFBWTtBQUFBLFFBQ1osWUFBWTtBQUFBLFFBQ1osVUFDRTtBQUFBLFFBQ0YsU0FBUztBQUFBLFVBQ1A7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLGNBQWM7QUFBQSxRQUNkLE1BQU07QUFBQSxRQUNOLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsaUJBQWlCO0FBQUEsTUFDakIsV0FBVztBQUFBLFFBQ1QsUUFBUTtBQUFBLFFBQ1IsWUFBWTtBQUFBLFFBQ1osWUFBWTtBQUFBLFFBQ1osVUFDRTtBQUFBLFFBQ0YsU0FBUztBQUFBLFVBQ1A7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLGNBQWM7QUFBQSxRQUNkLE1BQU07QUFBQSxRQUNOLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsZ0JBQWdCO0FBQUEsTUFDaEIsaUJBQWlCO0FBQUEsTUFDakIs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

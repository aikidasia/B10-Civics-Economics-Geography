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

  // ../tmp/pf-build-phaser-shim-QASrZH/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-QASrZH/phaser-global-shim.cjs"(exports, module) {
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
  var AtlasAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.52,
        muteStorageKey: "terra_climate_atlas_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/atlas_ambient.mp3",
        click: "assets/audio/sfx_click.wav",
        sculpt: "assets/audio/sfx_sculpt.wav",
        whoosh: "assets/audio/sfx_whoosh.wav",
        chime: "assets/audio/sfx_chime.wav",
        adapt: "assets/audio/sfx_adapt.wav",
        mismatch: "assets/audio/sfx_mismatch.wav",
        volcano: "assets/audio/sfx_volcano.wav",
        goal: "assets/audio/sfx_goal.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    play(key, opts) {
      this.manager.playSfx(key, {
        volume: opts?.volume ?? 0.55,
        jitter: opts?.jitter ?? 0.06,
        minGapMs: opts?.minGapMs ?? 80
      });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/AtlasScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data.ts
  var BIOMES = {
    ocean: {
      id: "ocean",
      code: "OCN",
      name: "Deep Ocean",
      colorHex: "#0a2244",
      colorInt: 664132,
      contourInt: 1458798,
      description: "Heat reservoir & moisture source feeding prevailing winds.",
      tempHint: "Varies by latitude",
      rainHint: "Moisture source"
    },
    rainforest: {
      id: "rainforest",
      code: "Af",
      name: "Tropical Rainforest",
      colorHex: "#15803d",
      colorInt: 1409085,
      contourInt: 4906624,
      description: "Hot, humid equatorial & windward tropical zones with lush canopy.",
      tempHint: "\u2265 22\xB0C",
      rainHint: "\u2265 1700 mm/yr"
    },
    savanna: {
      id: "savanna",
      code: "Aw",
      name: "Tropical Savanna",
      colorHex: "#84a92c",
      colorInt: 8694060,
      contourInt: 14285213,
      description: "Warm tropical grasslands with distinct wet and dry seasons.",
      tempHint: "\u2265 20\xB0C",
      rainHint: "650\u20131700 mm/yr"
    },
    desert: {
      id: "desert",
      code: "BWh",
      name: "Arid Desert",
      colorHex: "#d9913b",
      colorInt: 14258491,
      contourInt: 16639626,
      description: "Sun-baked drylands often formed in leeward rain shadows or cold-current coasts.",
      tempHint: "Warm to Hot",
      rainHint: "< 550 mm/yr"
    },
    mediterranean: {
      id: "mediterranean",
      code: "Csa",
      name: "Mediterranean Coast",
      colorHex: "#b4783c",
      colorInt: 11827260,
      contourInt: 16701354,
      description: "Mild coastal climate with sunny dry summers and gentle rainy winters.",
      tempHint: "13\u201323\xB0C",
      rainHint: "550\u20131050 mm/yr"
    },
    temperate: {
      id: "temperate",
      code: "Cfb",
      name: "Temperate Forest",
      colorHex: "#2f8f63",
      colorInt: 3116899,
      contourInt: 8843180,
      description: "Mild four-season broadleaf woodlands nurtured by moist Westerlies.",
      tempHint: "8\u201321\xB0C",
      rainHint: "\u2265 950 mm/yr"
    },
    boreal: {
      id: "boreal",
      code: "Dfc",
      name: "Boreal Taiga",
      colorHex: "#2b6b68",
      colorInt: 2845544,
      contourInt: 10090212,
      description: "Subarctic evergreen conifer forests enduring long snowy winters.",
      tempHint: "0\u20138\xB0C",
      rainHint: "350\u20131400 mm/yr"
    },
    tundra: {
      id: "tundra",
      code: "ET",
      name: "Polar Tundra",
      colorHex: "#6c8ea4",
      colorInt: 7114404,
      contourInt: 13362421,
      description: "Treeless frozen plains with permafrost and hardy mosses.",
      tempHint: "-6\u20130\xB0C",
      rainHint: "Low snowfall"
    },
    alpine: {
      id: "alpine",
      code: "EF",
      name: "Alpine & Ice Cap",
      colorHex: "#d9ecf7",
      colorInt: 14281975,
      contourInt: 16777215,
      description: "High-altitude snow-capped peaks or polar glaciers where elevation cools air.",
      tempHint: "< -4\xB0C / High Peak",
      rainHint: "Glacial snow"
    }
  };
  var LAND_BIOME_ORDER = [
    "rainforest",
    "savanna",
    "desert",
    "mediterranean",
    "temperate",
    "boreal",
    "tundra",
    "alpine"
  ];
  var ADAPTATIONS = {
    house_stilt: {
      id: "house_stilt",
      kind: "housing",
      name: "Stilt House",
      shortName: "Stilt House",
      spriteKey: "house_stilt",
      spritePath: "assets/sprites/house_stilt.png",
      idealBiomes: ["rainforest"],
      compatibleBiomes: ["savanna", "temperate"],
      whyItWorks: "Elevated stilts stay dry above monsoon floods and catch cooling breezes.",
      mismatchHint: "Stilt Houses are built for wet Tropical Rainforests\u2014try placing on a humid windward slope!"
    },
    house_adobe: {
      id: "house_adobe",
      kind: "housing",
      name: "Adobe Home",
      shortName: "Adobe Home",
      spriteKey: "house_adobe",
      spritePath: "assets/sprites/house_adobe.png",
      idealBiomes: ["desert", "savanna"],
      compatibleBiomes: ["mediterranean"],
      whyItWorks: "Thick earthen clay walls absorb scorching midday heat and keep interiors cool.",
      mismatchHint: "Adobe clay erodes in heavy rain or freezes in polar cold\u2014place in Arid Deserts or Savannas!"
    },
    house_villa: {
      id: "house_villa",
      kind: "housing",
      name: "Stone Villa",
      shortName: "Stone Villa",
      spriteKey: "house_villa",
      spritePath: "assets/sprites/house_villa.png",
      idealBiomes: ["mediterranean", "temperate"],
      compatibleBiomes: ["savanna"],
      whyItWorks: "Whitewashed stone walls and terracotta roofs reflect sun while sheltering winter rain.",
      mismatchHint: "Stone Villas thrive in mild Mediterranean coasts or Temperate Forests!"
    },
    house_dome: {
      id: "house_dome",
      kind: "housing",
      name: "Tundra Dome",
      shortName: "Tundra Dome",
      spriteKey: "house_dome",
      spritePath: "assets/sprites/house_dome.png",
      idealBiomes: ["tundra", "boreal", "alpine"],
      compatibleBiomes: ["temperate"],
      whyItWorks: "Insulated geodesic timber-and-ice domes trap warmth and shed heavy snow.",
      mismatchHint: "Tundra Domes overheat in warm latitudes\u2014place in Polar Tundra, Boreal Taiga, or Alpine zones!"
    },
    crop_rice: {
      id: "crop_rice",
      kind: "crop",
      name: "Rice & Cacao",
      shortName: "Rice & Cacao",
      spriteKey: "crop_rice",
      spritePath: "assets/sprites/crop_rice.png",
      idealBiomes: ["rainforest"],
      compatibleBiomes: ["savanna", "temperate"],
      whyItWorks: "Abundant tropical rainfall floods terraced paddies and nourishes cacao pods.",
      mismatchHint: "Too dry or cold for Rice & Cacao\u2014move to a humid Tropical Rainforest or windward slope!"
    },
    crop_dates: {
      id: "crop_dates",
      kind: "crop",
      name: "Date Palms & Agave",
      shortName: "Date Palms",
      spriteKey: "crop_dates",
      spritePath: "assets/sprites/crop_dates.png",
      idealBiomes: ["desert", "savanna"],
      compatibleBiomes: ["mediterranean"],
      whyItWorks: "Deep roots and waxy leaves store water in scorching arid rain-shadow climates.",
      mismatchHint: "Date Palms need sunny Arid Deserts or Savannas\u2014too wet or cold here!"
    },
    crop_olives: {
      id: "crop_olives",
      kind: "crop",
      name: "Olives & Grapes",
      shortName: "Olives & Grapes",
      spriteKey: "crop_olives",
      spritePath: "assets/sprites/crop_olives.png",
      idealBiomes: ["mediterranean"],
      compatibleBiomes: ["temperate", "savanna"],
      whyItWorks: "Drought-hardy olive trees and grapevines flourish on sunny Mediterranean coasts.",
      mismatchHint: "Olives & Grapes need mild Mediterranean coasts\u2014try mid-latitudes near a coastline!"
    },
    crop_barley: {
      id: "crop_barley",
      kind: "crop",
      name: "Hardy Barley & Roots",
      shortName: "Hardy Barley",
      spriteKey: "crop_barley",
      spritePath: "assets/sprites/crop_barley.png",
      idealBiomes: ["boreal", "tundra", "temperate"],
      compatibleBiomes: ["alpine"],
      whyItWorks: "Fast-growing barley and root vegetables survive short, crisp high-latitude summers.",
      mismatchHint: "Hardy Barley prefers cool Boreal, Tundra, or Temperate zones\u2014too tropical here!"
    }
  };
  var ADAPTATION_LIST = [
    ADAPTATIONS.house_stilt,
    ADAPTATIONS.house_adobe,
    ADAPTATIONS.house_villa,
    ADAPTATIONS.house_dome,
    ADAPTATIONS.crop_rice,
    ADAPTATIONS.crop_dates,
    ADAPTATIONS.crop_olives,
    ADAPTATIONS.crop_barley
  ];
  var INITIAL_GOALS = [
    {
      id: "rain_shadow",
      title: "Create a Rain Shadow Desert",
      hint: "Place a mountain chain across prevailing winds to create a lush windward slope and an arid desert behind it.",
      completed: false
    },
    {
      id: "med_coast",
      title: "Craft a Mediterranean Coast",
      hint: "Sculpt mid-latitude coastal land (~30\xB0\u201345\xB0) with balanced moisture to form a Mediterranean (Csa) biome.",
      completed: false
    },
    {
      id: "adapt_three",
      title: "Adapt 3 Climate Zones",
      hint: "Switch to Housing & Crops and place 3 thriving settlements or crops matched to their biomes.",
      completed: false
    },
    {
      id: "biome_diversity",
      title: "Awaken 6 K\xF6ppen Biomes",
      hint: "Combine latitude bands, mountains, and warm/cold ocean currents so 6 distinct land biomes thrive simultaneously.",
      completed: false
    },
    {
      id: "volcano_test",
      title: "Observe Volcanic Cooling",
      hint: "Click Volcano (or press V) to watch an ash plume temporarily cool temperatures and shift winds.",
      completed: false
    }
  ];
  var PRESET_LIST = [
    {
      id: "rain_shadow_lab",
      name: "Rain Shadow Lab",
      description: "A glowing continent with coastal mountains, warm & cold currents, and vibrant biome bands ready to explore."
    },
    {
      id: "mediterranean_atlas",
      name: "Mediterranean Sea Basin",
      description: "Inland sea flanked by warm currents and alpine ridges\u2014ideal for Mediterranean villas & olive groves."
    },
    {
      id: "dual_continents",
      name: "Twin Hemispheres",
      description: "Two continents spanning Equator to Polar Tundra with dramatic wind belts and ocean gyres."
    },
    {
      id: "random",
      name: "Randomize Planet",
      description: "Generate a fresh procedural archipelago with random mountain chains and ocean currents."
    },
    {
      id: "clear",
      name: "Blank Ocean Canvas",
      description: "Start from pure deep indigo ocean and sculpt your own world from scratch."
    }
  ];

  // src/types.ts
  var GRID_COLS = 28;
  var GRID_ROWS = 16;

  // src/scenes/AtlasScene.ts
  var AtlasScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    activeTool = "land";
    isTitleScreen = true;
    callbacks = {};
    oceanBg;
    mapGraphics;
    overlayGraphics;
    fxGraphics;
    latLabels = [];
    spriteLayer;
    tileSprites = /* @__PURE__ */ new Map();
    mountainSprites = /* @__PURE__ */ new Map();
    clouds = [];
    sparkles = [];
    ashParticles = [];
    // Map layout metrics in screen space
    mapX = 0;
    mapY = 0;
    tileW = 36;
    tileH = 36;
    hoveredCol = -1;
    hoveredRow = -1;
    isPointerDown = false;
    lastPaintedKey = "";
    animTime = 0;
    needsTileRedraw = true;
    resizeBound = false;
    constructor() {
      super({ key: "AtlasScene" });
    }
    bindDependencies(sim, audio, callbacks) {
      this.sim = sim;
      this.audio = audio;
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("ocean_atlas", "assets/backgrounds/ocean_atlas.png");
      this.load.image("mountain_peak", "assets/sprites/mountain_peak.png");
      this.load.image("volcano_peak", "assets/sprites/volcano_peak.png");
      for (const item of ADAPTATION_LIST) {
        this.load.image(item.spriteKey, item.spritePath);
      }
    }
    create() {
      this.tileSprites.clear();
      this.mountainSprites.clear();
      this.latLabels = [];
      this.sparkles = [];
      this.ashParticles = [];
      this.hoveredCol = -1;
      this.hoveredRow = -1;
      this.isPointerDown = false;
      this.needsTileRedraw = true;
      const w = this.scale.width;
      const h = this.scale.height;
      this.oceanBg = this.add.tileSprite(0, 0, w, h, "ocean_atlas").setOrigin(0, 0).setDepth(0);
      this.oceanBg.setAlpha(0.95);
      this.mapGraphics = this.add.graphics().setDepth(2);
      this.spriteLayer = this.add.container(0, 0).setDepth(4);
      this.overlayGraphics = this.add.graphics().setDepth(6);
      this.fxGraphics = this.add.graphics().setDepth(8);
      const latDefs = [
        { row: 1, text: "65\xB0N Polar" },
        { row: 4, text: "45\xB0N Temp" },
        { row: 6, text: "23\xB0N Tropic" },
        { row: 8, text: "0\xB0 Equator" },
        { row: 10, text: "23\xB0S Tropic" },
        { row: 12, text: "45\xB0S Temp" },
        { row: 14, text: "65\xB0S Polar" }
      ];
      for (const ld of latDefs) {
        const txt = this.add.text(0, 0, ld.text, {
          fontFamily: "AtlasBody, sans-serif",
          fontSize: "11px",
          color: ld.row === 8 ? "#f5c969" : "#7dd3fc",
          backgroundColor: "rgba(7,19,38,0.68)",
          padding: { x: 4, y: 2 }
        }).setDepth(7).setOrigin(0, 0.5).setData("row", ld.row);
        this.latLabels.push(txt);
      }
      this.initClouds();
      this.layoutMap(w, h);
      this.syncSprites();
      this.input.on("pointermove", (p) => {
        if (this.isTitleScreen) return;
        this.handlePointerMove(p.x, p.y);
      });
      this.input.on("pointerdown", (p) => {
        if (this.isTitleScreen) return;
        this.audio.unlockAndStartBgm();
        this.isPointerDown = true;
        this.lastPaintedKey = "";
        this.handlePointerMove(p.x, p.y);
        this.applyActiveToolAt(this.hoveredCol, this.hoveredRow, false);
      });
      this.input.on("pointerup", () => {
        this.isPointerDown = false;
        this.lastPaintedKey = "";
      });
      this.input.on("gameout", () => {
        this.isPointerDown = false;
        this.hoveredCol = -1;
        this.hoveredRow = -1;
        this.callbacks.onHoverTile?.(null);
      });
      const onResize = (gameSize) => {
        this.layoutMap(gameSize.width, gameSize.height);
      };
      if (!this.resizeBound) {
        this.scale.on("resize", onResize);
        this.resizeBound = true;
        this.events.once("shutdown", () => {
          this.scale.off("resize", onResize);
          this.resizeBound = false;
        });
      }
    }
    layoutMap(viewW, viewH) {
      if (!this.oceanBg) return;
      this.oceanBg.setSize(viewW, viewH);
      const compact = viewH < 480 || viewW < 860;
      const topSafe = compact ? 50 : 62;
      const bottomSafe = compact ? 92 : 106;
      const sideSafe = compact ? 14 : 26;
      const availW = Math.max(200, viewW - sideSafe * 2);
      const availH = Math.max(160, viewH - topSafe - bottomSafe);
      const tileSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
      this.tileW = Math.max(12, tileSize);
      this.tileH = Math.max(12, tileSize);
      const mapTotalW = this.tileW * GRID_COLS;
      const mapTotalH = this.tileH * GRID_ROWS;
      this.mapX = Math.floor((viewW - mapTotalW) * 0.5);
      this.mapY = Math.floor(topSafe + (availH - mapTotalH) * 0.5);
      for (const lbl of this.latLabels) {
        const row = lbl.getData("row");
        const y = this.mapY + row * this.tileH;
        lbl.setPosition(Math.max(6, this.mapX + 4), y);
        lbl.setVisible(this.tileW >= 18);
      }
      this.needsTileRedraw = true;
      this.repositionSprites();
    }
    markDirty() {
      this.needsTileRedraw = true;
      this.syncSprites();
    }
    spawnBiomeSparkle(tile) {
      const cx = this.mapX + (tile.col + 0.5) * this.tileW;
      const cy = this.mapY + (tile.row + 0.5) * this.tileH;
      const colInt = BIOMES[tile.biome].contourInt;
      for (let i = 0; i < 8; i++) {
        const ang = Math.PI * 2 * i / 8 + Math.random() * 0.4;
        const spd = 16 + Math.random() * 28;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 6,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.4,
          color: colInt,
          radius: 2 + Math.random() * 2
        });
      }
    }
    spawnAdaptationSparkle(col, row, thriving) {
      const cx = this.mapX + (col + 0.5) * this.tileW;
      const cy = this.mapY + (row + 0.5) * this.tileH;
      const color = thriving ? 4906624 : 16498468;
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 22 + Math.random() * 44;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.45,
          color,
          radius: 2.2 + Math.random() * 2.5
        });
      }
    }
    initClouds() {
      this.clouds = [];
      for (let i = 0; i < 34; i++) {
        const row = Math.floor(i / 34 * GRID_ROWS);
        this.clouds.push({
          x: Math.random() * GRID_COLS,
          y: row + 0.2 + Math.random() * 0.6,
          row,
          speed: 0.65 + Math.random() * 0.55,
          scale: 0.7 + Math.random() * 0.6,
          alpha: 0.35 + Math.random() * 0.3,
          moisture: 0.8,
          raining: false
        });
      }
    }
    screenToGrid(sx, sy) {
      const col = Math.floor((sx - this.mapX) / this.tileW);
      const row = Math.floor((sy - this.mapY) / this.tileH);
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
      return { col, row };
    }
    handlePointerMove(sx, sy) {
      const cell = this.screenToGrid(sx, sy);
      if (!cell) {
        this.hoveredCol = -1;
        this.hoveredRow = -1;
        this.callbacks.onHoverTile?.(null);
        return;
      }
      this.hoveredCol = cell.col;
      this.hoveredRow = cell.row;
      const tile = this.sim.getTile(cell.col, cell.row);
      this.callbacks.onHoverTile?.(tile);
      if (this.isPointerDown) {
        const isDragTool = this.activeTool === "land" || this.activeTool === "ocean" || this.activeTool === "mountain" || this.activeTool === "warm_current" || this.activeTool === "cold_current";
        if (isDragTool) {
          this.applyActiveToolAt(cell.col, cell.row, true);
        }
      }
    }
    applyActiveToolAt(col, row, isDrag) {
      if (col < 0 || row < 0) return;
      const key = `${col},${row}`;
      if (isDrag && this.lastPaintedKey === key) return;
      this.lastPaintedKey = key;
      let changed = false;
      switch (this.activeTool) {
        case "inspect":
          this.audio.play("click", { volume: 0.35 });
          return;
        case "land":
          changed = this.sim.paintLand(col, row);
          if (changed) this.audio.play("sculpt", { volume: 0.45 });
          break;
        case "ocean":
          changed = this.sim.paintOcean(col, row);
          if (changed) this.audio.play("sculpt", { volume: 0.35 });
          break;
        case "mountain":
          changed = this.sim.paintMountain(col, row);
          if (changed) this.audio.play("sculpt", { volume: 0.55 });
          break;
        case "warm_current":
          changed = this.sim.paintCurrent(col, row, "warm");
          if (changed) this.audio.play("whoosh", { volume: 0.45 });
          break;
        case "cold_current":
          changed = this.sim.paintCurrent(col, row, "cold");
          if (changed) this.audio.play("whoosh", { volume: 0.45 });
          break;
        case "wind_flip": {
          const band = this.sim.flipWindBand(row);
          const arrow = band.dir === 1 ? "West \u2192 East" : "East \u2192 West";
          this.audio.play("whoosh", { volume: 0.55 });
          this.callbacks.onToast?.(`Flipped ${band.name} to blow ${arrow}.`, "info");
          changed = true;
          break;
        }
        default: {
          const res = this.sim.placeAdaptation(col, row, this.activeTool);
          if (res.status === "invalid") {
            this.audio.play("mismatch", { volume: 0.45 });
            this.callbacks.onToast?.(res.message, "warn");
          } else if (res.status === "thriving") {
            this.audio.play("adapt", { volume: 0.6 });
            this.spawnAdaptationSparkle(col, row, true);
            this.callbacks.onToast?.(res.message, "success");
            changed = true;
          } else if (res.status === "compatible") {
            this.audio.play("chime", { volume: 0.45 });
            this.spawnAdaptationSparkle(col, row, false);
            this.callbacks.onToast?.(res.message, "info");
            changed = true;
          } else {
            this.audio.play("mismatch", { volume: 0.5 });
            this.callbacks.onToast?.(res.message, "warn");
            changed = true;
          }
          break;
        }
      }
      if (changed) {
        this.needsTileRedraw = true;
        this.syncSprites();
        this.callbacks.onStatsChanged?.();
        const tile = this.sim.getTile(col, row);
        this.callbacks.onHoverTile?.(tile);
      }
    }
    syncSprites() {
      if (!this.spriteLayer) return;
      const neededMountains = /* @__PURE__ */ new Set();
      const neededAdaptations = /* @__PURE__ */ new Set();
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.sim.tiles[r][c];
          const key = `${c},${r}`;
          if (t.isLand && (t.elevation >= 2 || t.isVolcano)) {
            neededMountains.add(key);
            const texKey = t.isVolcano ? "volcano_peak" : "mountain_peak";
            let spr = this.mountainSprites.get(key);
            if (!spr) {
              spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.56);
              this.spriteLayer.add(spr);
              this.mountainSprites.set(key, spr);
            } else if (spr.texture.key !== texKey) {
              spr.setTexture(texKey);
            }
            spr.setData("elev", t.elevation);
            spr.setData("col", c);
            spr.setData("row", r);
            spr.setDepth(r * 2);
          }
          if (t.isLand && t.adaptation) {
            neededAdaptations.add(key);
            const texKey = t.adaptation;
            let spr = this.tileSprites.get(key);
            if (!spr) {
              spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.54);
              this.spriteLayer.add(spr);
              this.tileSprites.set(key, spr);
            } else if (spr.texture.key !== texKey) {
              spr.setTexture(texKey);
            }
            spr.setData("col", c);
            spr.setData("row", r);
            spr.setDepth(r * 2 + 1);
          }
        }
      }
      for (const [key, spr] of this.mountainSprites.entries()) {
        if (!neededMountains.has(key)) {
          spr.destroy();
          this.mountainSprites.delete(key);
        }
      }
      for (const [key, spr] of this.tileSprites.entries()) {
        if (!neededAdaptations.has(key)) {
          spr.destroy();
          this.tileSprites.delete(key);
        }
      }
      this.repositionSprites();
    }
    repositionSprites() {
      const baseScale = this.tileW / 256;
      for (const spr of this.mountainSprites.values()) {
        const c = spr.getData("col");
        const r = spr.getData("row");
        const elev = spr.getData("elev") || 2;
        const scaleMult = elev >= 3 ? 1.18 : 0.96;
        spr.setPosition(
          this.mapX + (c + 0.5) * this.tileW,
          this.mapY + (r + 0.5) * this.tileH
        );
        spr.setScale(baseScale * scaleMult);
      }
      for (const spr of this.tileSprites.values()) {
        const c = spr.getData("col");
        const r = spr.getData("row");
        spr.setPosition(
          this.mapX + (c + 0.5) * this.tileW,
          this.mapY + (r + 0.5) * this.tileH
        );
        spr.setScale(baseScale * 0.92);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.animTime += dt;
      if (this.oceanBg) {
        this.oceanBg.tilePositionX += dt * 4;
        this.oceanBg.tilePositionY += dt * 1.2;
      }
      this.sim.step(dt);
      if (this.needsTileRedraw) {
        this.drawTerrainLayer();
        this.needsTileRedraw = false;
      }
      this.updateClouds(dt);
      this.updateEffects(dt);
      this.drawDynamicOverlays();
    }
    drawTerrainLayer() {
      const g = this.mapGraphics;
      g.clear();
      const tw = this.tileW;
      const th = this.tileH;
      g.lineStyle(1.5, 6087142, 0.35);
      g.strokeRoundedRect(this.mapX - 2, this.mapY - 2, GRID_COLS * tw + 4, GRID_ROWS * th + 4, 8);
      g.lineStyle(1, 3718648, 0.08);
      for (let c = 1; c < GRID_COLS; c++) {
        g.lineBetween(this.mapX + c * tw, this.mapY, this.mapX + c * tw, this.mapY + GRID_ROWS * th);
      }
      for (let r = 1; r < GRID_ROWS; r++) {
        g.lineBetween(this.mapX, this.mapY + r * th, this.mapX + GRID_COLS * tw, this.mapY + r * th);
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.sim.tiles[r][c];
          if (!t.isLand) continue;
          const x = this.mapX + c * tw;
          const y = this.mapY + r * th;
          g.fillStyle(3718648, 0.22);
          g.fillRoundedRect(x - 3, y - 3, tw + 6, th + 6, 7);
        }
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.sim.tiles[r][c];
          if (!t.isLand) continue;
          const x = this.mapX + c * tw;
          const y = this.mapY + r * th;
          const bDef = BIOMES[t.biome];
          g.fillStyle(bDef.colorInt, 0.96);
          g.fillRoundedRect(x + 0.5, y + 0.5, tw - 1, th - 1, 5);
          g.lineStyle(1.1, bDef.contourInt, 0.42);
          g.strokeRoundedRect(x + 2, y + 2, tw - 4, th - 4, 4);
          if (t.isWindward) {
            g.lineStyle(1.2, 6809849, 0.5);
            g.strokeRoundedRect(x + 3.5, y + 3.5, tw - 7, th - 7, 3);
          } else if (t.isRainShadow) {
            g.lineStyle(1.1, 16639626, 0.42);
            g.lineBetween(x + 5, y + th * 0.65, x + tw - 5, y + th * 0.65);
          }
        }
      }
    }
    updateClouds(dt) {
      const stepMult = this.sim.paused ? 0.15 : 1;
      for (const cl of this.clouds) {
        const colIdx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(cl.x)));
        const rowIdx = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(cl.y)));
        const dir = this.sim.getEffectiveWindDir(rowIdx, colIdx);
        cl.x += dir * cl.speed * dt * stepMult;
        if (cl.x < 0) cl.x += GRID_COLS;
        if (cl.x >= GRID_COLS) cl.x -= GRID_COLS;
        const tile = this.sim.getTile(colIdx, rowIdx);
        if (tile) {
          cl.moisture = tile.moisture;
          cl.raining = tile.isLand && (tile.isWindward || tile.rainMm > 1400);
          const targetAlpha = tile.isRainShadow ? 0.12 : tile.isWindward ? 0.72 : 0.44;
          cl.alpha += (targetAlpha - cl.alpha) * Math.min(1, dt * 3);
        }
      }
    }
    updateEffects(dt) {
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
      if (this.sim.volcano.active && !this.sim.paused) {
        const vx = this.mapX + (this.sim.volcano.col + 0.5) * this.tileW;
        const vy = this.mapY + (this.sim.volcano.row + 0.5) * this.tileH;
        if (this.ashParticles.length < 70 && Math.random() < 0.75) {
          const windDir = this.sim.getWindBandForRow(this.sim.volcano.row).dir;
          this.ashParticles.push({
            x: vx + (Math.random() - 0.5) * this.tileW * 0.4,
            y: vy + (Math.random() - 0.5) * this.tileH * 0.4,
            vx: windDir * (20 + Math.random() * 42) + (Math.random() - 0.5) * 24,
            vy: -14 + (Math.random() - 0.5) * 32,
            life: 0,
            maxLife: 1.6 + Math.random() * 1.4,
            radius: this.tileW * (0.32 + Math.random() * 0.45)
          });
        }
      }
      for (let i = this.ashParticles.length - 1; i >= 0; i--) {
        const p = this.ashParticles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.radius += dt * 7;
        if (p.life >= p.maxLife) {
          this.ashParticles.splice(i, 1);
        }
      }
    }
    drawDynamicOverlays() {
      const g = this.overlayGraphics;
      const fx = this.fxGraphics;
      g.clear();
      fx.clear();
      const tw = this.tileW;
      const th = this.tileH;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.2);
      const guideRows = [2, 5, 8, 11, 14];
      for (const r of guideRows) {
        const y = this.mapY + r * th;
        const isEq = r === 8;
        g.lineStyle(isEq ? 1.5 : 1, isEq ? 16107881 : 8246268, isEq ? 0.45 : 0.18);
        g.lineBetween(this.mapX, y, this.mapX + GRID_COLS * tw, y);
      }
      for (const band of this.sim.windBands) {
        const midRow = (band.startRow + band.endRow + 1) * 0.5;
        const y = this.mapY + midRow * th;
        const dir = band.dir;
        const drift = this.animTime * 18 % (tw * 4) * dir;
        g.lineStyle(1.4, 12248829, 0.34);
        for (let c = 2; c < GRID_COLS - 1; c += 5) {
          const x = this.mapX + c * tw + drift * 0.25;
          const len = Math.max(8, tw * 0.42);
          const x0 = x - len * 0.5 * dir;
          const x1 = x + len * 0.5 * dir;
          g.lineBetween(x0, y, x1, y);
          g.lineBetween(x1, y, x1 - 4 * dir, y - 3.5);
          g.lineBetween(x1, y, x1 - 4 * dir, y + 3.5);
        }
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.sim.tiles[r][c];
          if (t.isLand || t.current === "none") continue;
          const cx = this.mapX + (c + 0.5) * tw;
          const cy = this.mapY + (r + 0.5) * th;
          const isWarm = t.current === "warm";
          const color = isWarm ? 16743252 : 3718648;
          const coreColor = isWarm ? 16639626 : 14742270;
          const neighbors = [[1, 0], [0, 1], [1, 1], [-1, 1]];
          for (const [dc, dr] of neighbors) {
            const n = this.sim.getTile(c + dc, r + dr);
            if (n && !n.isLand && n.current === t.current) {
              const nx = this.mapX + (n.col + 0.5) * tw;
              const ny = this.mapY + (n.row + 0.5) * th;
              g.lineStyle(tw * 0.44, color, 0.26 + pulse * 0.1);
              g.lineBetween(cx, cy, nx, ny);
              g.lineStyle(2.2, coreColor, 0.55);
              g.lineBetween(cx, cy, nx, ny);
            }
          }
          g.fillStyle(color, 0.28 + pulse * 0.14);
          g.fillCircle(cx, cy, tw * 0.42);
          const wave = Math.sin(this.animTime * 4 + c * 0.7 + r * 0.5) * 2.5;
          g.lineStyle(2, coreColor, 0.85);
          g.lineBetween(cx - tw * 0.2, cy + wave, cx + tw * 0.16, cy + wave);
          g.lineBetween(cx + tw * 0.16, cy + wave, cx + tw * 0.04, cy + wave - 3.5);
          g.lineBetween(cx + tw * 0.16, cy + wave, cx + tw * 0.04, cy + wave + 3.5);
        }
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = this.sim.tiles[r][c];
          if (!t.isLand || !t.adaptation) continue;
          const cx = this.mapX + (c + 0.5) * tw;
          const cy = this.mapY + (r + 0.5) * th;
          if (t.adaptationStatus === "thriving") {
            g.lineStyle(2, 4906624, 0.55 + pulse * 0.35);
            g.strokeCircle(cx, cy, tw * 0.44);
          } else if (t.adaptationStatus === "compatible") {
            g.lineStyle(1.6, 8246268, 0.6);
            g.strokeCircle(cx, cy, tw * 0.42);
          } else if (t.adaptationStatus === "stressed") {
            g.lineStyle(2.2, 16498468, 0.45 + pulse * 0.5);
            g.strokeCircle(cx, cy, tw * 0.45);
          }
        }
      }
      for (const cl of this.clouds) {
        const px = this.mapX + cl.x * tw;
        const py = this.mapY + cl.y * th;
        const rad = tw * 0.28 * cl.scale;
        const cloudColor = cl.raining ? 12248829 : 15792639;
        fx.fillStyle(cloudColor, cl.alpha);
        fx.fillCircle(px - rad * 0.55, py, rad * 0.78);
        fx.fillCircle(px + rad * 0.45, py + 1, rad * 0.72);
        fx.fillCircle(px, py - rad * 0.32, rad * 0.85);
        if (cl.raining) {
          fx.lineStyle(1.2, 3718648, 0.72);
          const dropOffset = this.animTime * 28 % 8;
          fx.lineBetween(px - 4, py + rad * 0.4 + dropOffset * 0.4, px - 6, py + rad * 0.9 + dropOffset * 0.4);
          fx.lineBetween(px + 3, py + rad * 0.5 + dropOffset * 0.5, px + 1, py + rad * 1 + dropOffset * 0.5);
        }
      }
      if (this.sim.volcano.active) {
        const vx = this.mapX + (this.sim.volcano.col + 0.5) * tw;
        const vy = this.mapY + (this.sim.volcano.row + 0.5) * th;
        const auraRad = this.sim.volcano.plumeRadius * tw * 0.85;
        fx.fillStyle(1976635, 0.22);
        fx.fillCircle(vx, vy, auraRad);
        fx.lineStyle(2, 16743252, 0.45 + pulse * 0.4);
        fx.strokeCircle(vx, vy, tw * (0.65 + pulse * 0.25));
      }
      for (const p of this.ashParticles) {
        const alpha = (1 - p.life / p.maxLife) * 0.48;
        fx.fillStyle(4674921, alpha);
        fx.fillCircle(p.x, p.y, p.radius);
      }
      for (const s of this.sparkles) {
        const alpha = 1 - s.life / s.maxLife;
        fx.fillStyle(s.color, alpha);
        fx.fillCircle(s.x, s.y, s.radius * (0.6 + alpha * 0.5));
      }
      if (!this.isTitleScreen && this.hoveredCol >= 0 && this.hoveredRow >= 0) {
        const hx = this.mapX + this.hoveredCol * tw;
        const hy = this.mapY + this.hoveredRow * th;
        fx.lineStyle(2, 16107881, 0.95);
        fx.strokeRoundedRect(hx + 1, hy + 1, tw - 2, th - 2, 5);
      }
    }
  };

  // src/simulation.ts
  var ClimateSimulation = class {
    cols = GRID_COLS;
    rows = GRID_ROWS;
    tiles = [];
    windBands = [];
    axialTiltDeg = 0;
    paused = false;
    goalsEnabled = false;
    simTimeSec = 0;
    autoVolcanoTimer = 75;
    volcano = {
      active: false,
      col: 14,
      row: 8,
      remainingSec: 0,
      durationSec: 18,
      plumeRadius: 6
    };
    goals = INITIAL_GOALS.map((g) => ({ ...g }));
    stats = {
      score: 0,
      highScore: 0,
      activeBiomes: [],
      thrivingCount: 0,
      stressedCount: 0,
      rainShadowCount: 0,
      windwardCount: 0,
      volcanoTriggeredCount: 0
    };
    callbacks;
    tickAccumulator = 0;
    chimeCooldown = 0;
    goalBonusPoints = 0;
    rngState = 1337;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.initWindBands();
      this.initGrid();
      this.applyPreset("rain_shadow_lab", false);
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967295;
    }
    initWindBands() {
      this.windBands = [
        { id: "polar_n", name: "N. Polar Easterlies", startRow: 0, endRow: 2, dir: -1 },
        { id: "west_n", name: "N. Westerlies", startRow: 3, endRow: 5, dir: 1 },
        { id: "trade_n", name: "N. Trade Winds", startRow: 6, endRow: 7, dir: -1 },
        { id: "trade_s", name: "S. Trade Winds", startRow: 8, endRow: 9, dir: -1 },
        { id: "west_s", name: "S. Westerlies", startRow: 10, endRow: 12, dir: 1 },
        { id: "polar_s", name: "S. Polar Easterlies", startRow: 13, endRow: 15, dir: -1 }
      ];
    }
    getWindBandForRow(row) {
      for (const band of this.windBands) {
        if (row >= band.startRow && row <= band.endRow) return band;
      }
      return this.windBands[0];
    }
    getEffectiveWindDir(row, col) {
      const baseDir = this.getWindBandForRow(row).dir;
      if (this.volcano.active && col !== void 0) {
        const dist = Math.hypot(col - this.volcano.col, row - this.volcano.row);
        if (dist <= this.volcano.plumeRadius * 0.65) {
          return baseDir * -1;
        }
      }
      return baseDir;
    }
    flipWindBand(row) {
      const band = this.getWindBandForRow(row);
      band.dir = band.dir * -1;
      this.recomputeClimate(false);
      return band;
    }
    rowToLatitude(row) {
      const norm = (row + 0.5) / this.rows;
      return Math.round((0.5 - norm) * 150);
    }
    initGrid() {
      this.tiles = [];
      for (let r = 0; r < this.rows; r++) {
        const rowArr = [];
        const latDeg = this.rowToLatitude(r);
        for (let c = 0; c < this.cols; c++) {
          rowArr.push({
            col: c,
            row: r,
            isLand: false,
            elevation: 0,
            current: "none",
            isVolcano: false,
            latDeg,
            tempC: 18,
            rainMm: 900,
            moisture: 1,
            isWindward: false,
            isRainShadow: false,
            warmCurrentNear: false,
            coldCurrentNear: false,
            volcanicCooling: 0,
            biome: "ocean",
            prevBiome: "ocean",
            stableTicks: 0,
            adaptation: null,
            adaptationStatus: "none"
          });
        }
        this.tiles.push(rowArr);
      }
    }
    getTile(col, row) {
      if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
      return this.tiles[row][col];
    }
    applyPreset(preset, announce = true) {
      this.initWindBands();
      this.initGrid();
      this.volcano.active = false;
      this.volcano.remainingSec = 0;
      const setLand = (c, r, elev = 1) => {
        const t = this.getTile(c, r);
        if (t) {
          t.isLand = true;
          t.elevation = elev;
          t.current = "none";
        }
      };
      const setCurrent = (c, r, type) => {
        const t = this.getTile(c, r);
        if (t && !t.isLand) {
          t.current = type;
        }
      };
      if (preset === "rain_shadow_lab") {
        for (let r = 1; r <= 14; r++) {
          for (let c = 5; c <= 17; c++) {
            const dx = (c - 11) / 6.5;
            const dy = (r - 7.5) / 6.8;
            const wobble = Math.sin(r * 0.7) * 0.14 + Math.cos(c * 0.6) * 0.12;
            if (dx * dx + dy * dy + wobble < 0.92) {
              setLand(c, r, 1);
            }
          }
        }
        for (let r = 6; r <= 10; r++) {
          for (let c = 21; c <= 24; c++) {
            if (Math.hypot(c - 22.5, r - 8) < 2.3) {
              setLand(c, r, 1);
            }
          }
        }
        const mountainCoords = [
          [9, 4, 2],
          [9, 5, 3],
          [10, 6, 2],
          [11, 7, 3],
          [11, 8, 2],
          [10, 9, 2],
          [9, 10, 3],
          [9, 11, 2],
          [12, 3, 2]
        ];
        for (const [c, r, el] of mountainCoords) {
          setLand(c, r, el);
        }
        const vTile = this.getTile(11, 7);
        if (vTile) vTile.isVolcano = true;
        for (const [c, r] of [[4, 5], [4, 6], [5, 7], [5, 8], [19, 7], [20, 8], [20, 9]]) {
          setCurrent(c, r, "warm");
        }
        for (const [c, r] of [[5, 11], [5, 12], [6, 13], [17, 3], [18, 4]]) {
          setCurrent(c, r, "cold");
        }
        const starterTile = this.getTile(22, 8);
        if (starterTile && starterTile.isLand) {
          starterTile.adaptation = "house_stilt";
        }
      } else if (preset === "mediterranean_atlas") {
        for (let r = 1; r <= 14; r++) {
          for (let c = 4; c <= 23; c++) {
            const inSea = c >= 10 && c <= 17 && r >= 5 && r <= 9;
            const inOuter = Math.hypot((c - 13.5) / 10.5, (r - 7.5) / 6.8) < 0.96;
            if (inOuter && !inSea) {
              setLand(c, r, 1);
            }
          }
        }
        for (let c = 9; c <= 18; c++) {
          setLand(c, 3, c % 2 === 0 ? 3 : 2);
        }
        const vTile = this.getTile(14, 3);
        if (vTile) vTile.isVolcano = true;
        for (const [c, r] of [[11, 6], [12, 6], [13, 6], [14, 7], [15, 7], [3, 5], [3, 6]]) {
          setCurrent(c, r, "warm");
        }
        for (const [c, r] of [[12, 11], [24, 9], [24, 10]]) {
          setCurrent(c, r, "cold");
        }
      } else if (preset === "dual_continents") {
        for (let r = 1; r <= 14; r++) {
          for (let c = 3; c <= 10; c++) {
            if (Math.hypot((c - 6.5) / 4.2, (r - 7.5) / 6.8) < 0.95) {
              setLand(c, r, 1);
            }
          }
        }
        for (let r = 2; r <= 13; r++) {
          for (let c = 17; c <= 24; c++) {
            if (Math.hypot((c - 20.5) / 4.2, (r - 7.5) / 6) < 0.95) {
              setLand(c, r, 1);
            }
          }
        }
        for (let r = 3; r <= 12; r++) {
          setLand(5, r, r % 3 === 0 ? 3 : 2);
          if (r >= 5 && r <= 10) setLand(21, r, 2);
        }
        const vTile = this.getTile(5, 7);
        if (vTile) vTile.isVolcano = true;
        for (const [c, r] of [[12, 7], [13, 7], [14, 6], [15, 5], [16, 5]]) {
          setCurrent(c, r, "warm");
        }
        for (const [c, r] of [[2, 9], [2, 10], [2, 11], [25, 4], [25, 5]]) {
          setCurrent(c, r, "cold");
        }
      } else if (preset === "random") {
        this.rngState = Date.now() & 268435455 ^ 369601;
        const centers = [
          { c: 7 + this.rand() * 5, r: 4 + this.rand() * 8, rx: 4 + this.rand() * 2.5, ry: 4 + this.rand() * 2.5 },
          { c: 16 + this.rand() * 6, r: 4 + this.rand() * 8, rx: 4 + this.rand() * 2.5, ry: 3.5 + this.rand() * 2.5 }
        ];
        for (let r = 1; r < this.rows - 1; r++) {
          for (let c = 2; c < this.cols - 2; c++) {
            for (const ctr of centers) {
              const d = Math.hypot((c - ctr.c) / ctr.rx, (r - ctr.r) / ctr.ry);
              if (d + (this.rand() - 0.5) * 0.35 < 0.95) {
                setLand(c, r, 1);
              }
            }
          }
        }
        let placedVolcano = false;
        for (let r = 2; r < this.rows - 2; r++) {
          for (let c = 3; c < this.cols - 3; c++) {
            const t = this.tiles[r][c];
            if (t.isLand && this.rand() < 0.14) {
              t.elevation = this.rand() < 0.35 ? 3 : 2;
              if (!placedVolcano && r >= 5 && r <= 10) {
                t.isVolcano = true;
                placedVolcano = true;
              }
            }
          }
        }
        for (let r = 2; r < this.rows - 2; r++) {
          for (let c = 1; c < this.cols - 1; c++) {
            const t = this.tiles[r][c];
            if (!t.isLand && this.hasAdjacentLand(c, r) && this.rand() < 0.22) {
              t.current = this.rand() < 0.55 ? "warm" : "cold";
            }
          }
        }
      }
      this.recomputeClimate(false);
      if (announce) {
        const label = preset === "clear" ? "Ocean canvas cleared\u2014sculpt your own continents!" : preset === "random" ? "Generated a new planetary archipelago!" : "Loaded atlas map template.";
        this.callbacks.onToast?.(label, "info");
      }
    }
    hasAdjacentLand(col, row) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dc, dr] of dirs) {
        const n = this.getTile(col + dc, row + dr);
        if (n?.isLand) return true;
      }
      return false;
    }
    hasAdjacentOcean(col, row) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dc, dr] of dirs) {
        const n = this.getTile(col + dc, row + dr);
        if (n && !n.isLand) return true;
      }
      return false;
    }
    setAxialTilt(deg) {
      this.axialTiltDeg = Math.max(-24, Math.min(24, deg));
      this.recomputeClimate(false);
    }
    paintLand(col, row) {
      const t = this.getTile(col, row);
      if (!t) return false;
      if (t.isLand && t.elevation === 1) return false;
      t.isLand = true;
      t.elevation = 1;
      t.current = "none";
      t.isVolcano = false;
      this.recomputeClimate(false);
      return true;
    }
    paintOcean(col, row) {
      const t = this.getTile(col, row);
      if (!t) return false;
      if (!t.isLand && t.current === "none") return false;
      t.isLand = false;
      t.elevation = 0;
      t.isVolcano = false;
      t.current = "none";
      t.adaptation = null;
      t.adaptationStatus = "none";
      this.recomputeClimate(false);
      return true;
    }
    paintMountain(col, row) {
      const t = this.getTile(col, row);
      if (!t) return false;
      if (t.isLand && t.elevation >= 3) return false;
      t.isLand = true;
      t.current = "none";
      t.elevation = t.elevation < 2 ? 2 : 3;
      this.recomputeClimate(false);
      return true;
    }
    paintCurrent(col, row, type) {
      const t = this.getTile(col, row);
      if (!t || t.isLand) return false;
      if (t.current === type) return false;
      t.current = type;
      this.recomputeClimate(false);
      return true;
    }
    placeAdaptation(col, row, adaptId) {
      const t = this.getTile(col, row);
      if (!t || !t.isLand) {
        return {
          ok: false,
          status: "invalid",
          message: "Place housing and crops on land tiles\u2014not open ocean!"
        };
      }
      const def = ADAPTATIONS[adaptId];
      t.adaptation = adaptId;
      const status = this.evaluateAdaptation(t);
      t.adaptationStatus = status;
      this.updateStatsAndGoals();
      const biomeName = BIOMES[t.biome].name;
      if (status === "thriving") {
        return {
          ok: true,
          status,
          message: `Thriving! ${def.name} excels in ${biomeName}. ${def.whyItWorks}`
        };
      }
      if (status === "compatible") {
        return {
          ok: true,
          status,
          message: `Adapted: ${def.name} works in ${biomeName}, though it prefers ${def.idealBiomes.map((b) => BIOMES[b].name).join(" / ")}.`
        };
      }
      return {
        ok: true,
        status: "stressed",
        message: `${def.name} is stressed in ${biomeName}. ${def.mismatchHint}`
      };
    }
    triggerVolcano(preferredCol, preferredRow) {
      let targetCol = preferredCol ?? -1;
      let targetRow = preferredRow ?? -1;
      if (targetCol < 0) {
        const volcanoes = [];
        const mountains = [];
        const lands = [];
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const t = this.tiles[r][c];
            if (t.isVolcano) volcanoes.push(t);
            else if (t.isLand && t.elevation >= 2) mountains.push(t);
            else if (t.isLand) lands.push(t);
          }
        }
        const chosen = volcanoes[0] ?? mountains[Math.floor(this.rand() * mountains.length)] ?? lands[Math.floor(this.rand() * lands.length)] ?? this.tiles[7][12];
        targetCol = chosen.col;
        targetRow = chosen.row;
        chosen.isLand = true;
        chosen.elevation = Math.max(2, chosen.elevation);
        chosen.isVolcano = true;
      }
      this.volcano = {
        active: true,
        col: targetCol,
        row: targetRow,
        remainingSec: 18,
        durationSec: 18,
        plumeRadius: 7.5
      };
      this.stats.volcanoTriggeredCount += 1;
      this.recomputeClimate(false);
      this.callbacks.onVolcanoStarted?.(this.volcano);
      this.callbacks.onToast?.(
        "Volcanic Eruption! Ash aerosols are blocking sunlight (cooling temperatures) and deflecting nearby winds.",
        "volcano"
      );
      return this.volcano;
    }
    step(dtSec) {
      if (this.paused) return;
      const clampedDt = Math.min(dtSec, 0.25);
      this.simTimeSec += clampedDt;
      if (this.chimeCooldown > 0) this.chimeCooldown -= clampedDt;
      if (this.volcano.active) {
        this.volcano.remainingSec -= clampedDt;
        if (this.volcano.remainingSec <= 0) {
          this.volcano.active = false;
          this.volcano.remainingSec = 0;
          this.recomputeClimate(false);
          this.callbacks.onVolcanoEnded?.();
          this.callbacks.onToast?.("Volcanic ash plume has settled\u2014solar warming & winds restored.", "info");
        }
      } else {
        this.autoVolcanoTimer -= clampedDt;
        if (this.autoVolcanoTimer <= 0) {
          this.autoVolcanoTimer = 85;
          this.triggerVolcano();
        }
      }
      this.tickAccumulator += clampedDt;
      if (this.tickAccumulator >= 0.45) {
        this.tickAccumulator = 0;
        this.recomputeClimate(true);
      }
    }
    recomputeClimate(advanceStability) {
      const currents = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.tiles[r][c];
          if (!t.isLand && t.current !== "none") {
            currents.push({ col: c, row: r, type: t.current });
          }
        }
      }
      const volcanoStrength = this.volcano.active ? Math.sin(this.volcano.remainingSec / this.volcano.durationSec * Math.PI) * 0.65 + 0.35 : 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.tiles[r][c];
          t.isWindward = false;
          t.isRainShadow = false;
          t.warmCurrentNear = false;
          t.coldCurrentNear = false;
          t.volcanicCooling = 0;
          const effLat = Math.abs(t.latDeg - this.axialTiltDeg * 0.65);
          const rad = Math.min(90, effLat) * Math.PI / 180;
          let temp = -16 + 45 * Math.pow(Math.cos(rad), 1.18);
          if (t.isLand) {
            if (t.elevation === 2) temp -= 7.5;
            else if (t.elevation >= 3) temp -= 15.5;
          }
          let currentTempDelta = 0;
          for (const cur of currents) {
            const dist = Math.hypot(c - cur.col, r - cur.row);
            if (dist <= 3.6) {
              const weight = 1 - dist / 3.8;
              if (cur.type === "warm") {
                currentTempDelta += 6.2 * weight;
                t.warmCurrentNear = true;
              } else if (cur.type === "cold") {
                currentTempDelta -= 5.8 * weight;
                t.coldCurrentNear = true;
              }
            }
          }
          temp += Math.max(-7.5, Math.min(7.5, currentTempDelta));
          if (this.volcano.active) {
            const distV = Math.hypot(c - this.volcano.col, r - this.volcano.row);
            const regional = distV < this.volcano.plumeRadius ? (1 - distV / this.volcano.plumeRadius) * 8.5 : 0;
            const cooling = (2.2 + regional) * volcanoStrength;
            t.volcanicCooling = Math.round(cooling * 10) / 10;
            temp -= cooling;
          }
          t.tempC = Math.round(temp * 10) / 10;
        }
      }
      for (let r = 0; r < this.rows; r++) {
        const band = this.getWindBandForRow(r);
        const dir = band.dir;
        const absLat = Math.abs(this.rowToLatitude(r));
        const latHumidity = absLat < 16 ? 1.18 : absLat < 32 ? 0.72 : absLat < 56 ? 0.96 : 0.65;
        let moisture = 0.85 * latHumidity;
        let shadowCarry = 0;
        for (let pass = 0; pass < 2; pass++) {
          for (let step = 0; step < this.cols; step++) {
            const c = dir === 1 ? step : this.cols - 1 - step;
            const t = this.tiles[r][c];
            if (!t.isLand) {
              let recharge = 0.24 * latHumidity;
              if (t.current === "warm") recharge += 0.22;
              if (t.current === "cold") recharge -= 0.14;
              moisture = Math.max(0.25, Math.min(1.45, moisture + recharge));
              shadowCarry = Math.max(0, shadowCarry - 0.55);
              if (pass === 1) {
                t.moisture = moisture;
                t.rainMm = Math.round(600 + moisture * 900);
              }
            } else {
              let localRain = 260 + moisture * 1180;
              if (t.warmCurrentNear) localRain += 280;
              if (t.coldCurrentNear) localRain -= 260;
              const nextC = (c + dir + this.cols) % this.cols;
              const nextTile = this.tiles[r][nextC];
              if (t.elevation >= 2) {
                if (moisture > 0.42) {
                  localRain += 620 * moisture;
                  t.isWindward = true;
                }
                moisture = Math.max(0.08, moisture * 0.24);
                shadowCarry = t.elevation >= 3 ? 4.2 : 3.2;
              } else {
                if (nextTile.isLand && nextTile.elevation >= 2 && moisture > 0.38) {
                  localRain += 640 * moisture;
                  t.isWindward = true;
                }
                if (shadowCarry > 0.3) {
                  localRain -= 540 * Math.min(1, shadowCarry * 0.45);
                  t.isRainShadow = true;
                  shadowCarry = Math.max(0, shadowCarry - 0.95);
                }
                moisture = Math.max(0.12, moisture - 0.12);
              }
              if (pass === 1) {
                t.moisture = Math.max(0, Math.min(1.5, moisture));
                t.rainMm = Math.max(40, Math.round(localRain));
              }
            }
          }
        }
      }
      let stabilizedThisTick = null;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.tiles[r][c];
          const nextBiome = this.classifyBiome(t);
          t.prevBiome = t.biome;
          t.biome = nextBiome;
          if (t.isLand) {
            if (t.biome === t.prevBiome) {
              if (advanceStability) {
                t.stableTicks += 1;
                if (t.stableTicks === 4 && !stabilizedThisTick) {
                  stabilizedThisTick = t;
                }
              }
            } else {
              t.stableTicks = 0;
            }
          } else {
            t.stableTicks = 0;
          }
          t.adaptationStatus = t.adaptation ? this.evaluateAdaptation(t) : "none";
        }
      }
      if (stabilizedThisTick && this.chimeCooldown <= 0) {
        this.chimeCooldown = 3.2;
        this.callbacks.onBiomeStabilized?.(stabilizedThisTick);
      }
      this.updateStatsAndGoals();
    }
    classifyBiome(t) {
      if (!t.isLand) return "ocean";
      const temp = t.tempC;
      const rain = t.rainMm;
      const absLat = Math.abs(t.latDeg);
      if (t.elevation >= 3 && temp < 4) return "alpine";
      if (temp < -4.5) return "alpine";
      if (temp < 1) return "tundra";
      if (temp < 8.5) {
        if (rain < 260) return "tundra";
        return "boreal";
      }
      if (rain < 520 || t.isRainShadow && rain < 680 && temp >= 12) {
        return "desert";
      }
      const coastal = this.hasAdjacentOcean(t.col, t.row);
      if (temp >= 12.5 && temp <= 23.5 && rain >= 520 && rain <= 1050 && (coastal || absLat >= 24 && absLat <= 48)) {
        return "mediterranean";
      }
      if (temp >= 21 && rain >= 1450) {
        return "rainforest";
      }
      if (temp >= 20.5 && rain >= 520) {
        return "savanna";
      }
      return "temperate";
    }
    evaluateAdaptation(t) {
      if (!t.adaptation || !t.isLand) return "none";
      const def = ADAPTATIONS[t.adaptation];
      if (def.idealBiomes.includes(t.biome)) return "thriving";
      if (def.compatibleBiomes.includes(t.biome)) return "compatible";
      return "stressed";
    }
    updateStatsAndGoals() {
      const biomeSet = /* @__PURE__ */ new Set();
      const adaptedTypes = /* @__PURE__ */ new Set();
      let thriving = 0;
      let compatible = 0;
      let stressed = 0;
      let rainShadowDesert = 0;
      let windwardCount = 0;
      let medCount = 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const t = this.tiles[r][c];
          if (!t.isLand) continue;
          biomeSet.add(t.biome);
          if (t.isWindward) windwardCount++;
          if (t.isRainShadow && t.biome === "desert") rainShadowDesert++;
          if (t.biome === "mediterranean") medCount++;
          if (t.adaptation) {
            if (t.adaptationStatus === "thriving") {
              thriving++;
              adaptedTypes.add(t.adaptation);
            } else if (t.adaptationStatus === "compatible") {
              compatible++;
            } else if (t.adaptationStatus === "stressed") {
              stressed++;
            }
          }
        }
      }
      if (this.goalsEnabled) {
        const checks = {
          rain_shadow: rainShadowDesert >= 2 && windwardCount >= 2,
          med_coast: medCount >= 2,
          adapt_three: thriving >= 3 && adaptedTypes.size >= 2,
          biome_diversity: biomeSet.size >= 6,
          volcano_test: this.stats.volcanoTriggeredCount >= 1
        };
        for (const g of this.goals) {
          if (!g.completed && checks[g.id]) {
            g.completed = true;
            this.goalBonusPoints += 250;
            this.callbacks.onGoalCompleted?.(g);
            this.callbacks.onToast?.(`Goal Completed: ${g.title}! +250 pts`, "success");
          }
        }
      }
      const score = biomeSet.size * 40 + thriving * 120 + compatible * 45 + rainShadowDesert * 15 + this.goalBonusPoints;
      this.stats.score = score;
      if (score > this.stats.highScore) {
        this.stats.highScore = score;
      }
      this.stats.activeBiomes = Array.from(biomeSet);
      this.stats.thrivingCount = thriving;
      this.stats.stressedCount = stressed;
      this.stats.rainShadowCount = rainShadowDesert;
      this.stats.windwardCount = windwardCount;
    }
    getNextGoal() {
      return this.goals.find((g) => !g.completed) ?? null;
    }
  };

  // src/ui.ts
  var CLIMATE_TOOLS = [
    { id: "inspect", label: "Inspect", dotColor: "#f5c969", keyHint: "1" },
    { id: "land", label: "Sculpt Land", dotColor: "#4ade80", keyHint: "2" },
    { id: "ocean", label: "Carve Ocean", dotColor: "#1d4ed8", keyHint: "3" },
    { id: "mountain", label: "Mountain", dotColor: "#cbd5e1", keyHint: "4" },
    { id: "warm_current", label: "Warm Current", dotColor: "#ff7b54", keyHint: "5" },
    { id: "cold_current", label: "Cold Current", dotColor: "#38bdf8", keyHint: "6" },
    { id: "wind_flip", label: "Flip Wind", dotColor: "#bae6fd", keyHint: "7" }
  ];
  var AtlasUI = class {
    sim;
    scene;
    audio;
    onStartCallback;
    titleOverlay;
    topBar;
    midLayer;
    bottomDock;
    scoreEl;
    biomesEl;
    goalSummaryEl;
    volcanoPill;
    volcanoTimerEl;
    playPauseBtn;
    muteBtn;
    solarSlider;
    solarValEl;
    toastEl;
    toastTimer = null;
    inspectorCard;
    inspSwatch;
    inspName;
    inspCode;
    inspTemp;
    inspRain;
    inspLat;
    inspElev;
    inspTags;
    legendDrawer;
    goalsDrawer;
    presetsDrawer;
    goalsListEl;
    climateStrip;
    adaptStrip;
    toolButtons = /* @__PURE__ */ new Map();
    constructor(sim, scene, audio, onStartCallback) {
      this.sim = sim;
      this.scene = scene;
      this.audio = audio;
      this.onStartCallback = onStartCallback;
      this.titleOverlay = document.getElementById("title-overlay");
      this.topBar = document.getElementById("top-bar");
      this.midLayer = document.getElementById("mid-layer");
      this.bottomDock = document.getElementById("bottom-dock");
      this.scoreEl = document.getElementById("hud-score");
      this.biomesEl = document.getElementById("hud-biomes");
      this.goalSummaryEl = document.getElementById("hud-goal-summary");
      this.volcanoPill = document.getElementById("hud-volcano-pill");
      this.volcanoTimerEl = document.getElementById("hud-volcano-timer");
      this.playPauseBtn = document.getElementById("btn-playpause");
      this.muteBtn = document.getElementById("btn-mute");
      this.solarSlider = document.getElementById("solar-slider");
      this.solarValEl = document.getElementById("solar-val");
      this.toastEl = document.getElementById("toast-banner");
      this.inspectorCard = document.getElementById("inspector-card");
      this.inspSwatch = document.getElementById("insp-swatch");
      this.inspName = document.getElementById("insp-name");
      this.inspCode = document.getElementById("insp-code");
      this.inspTemp = document.getElementById("insp-temp");
      this.inspRain = document.getElementById("insp-rain");
      this.inspLat = document.getElementById("insp-lat");
      this.inspElev = document.getElementById("insp-elev");
      this.inspTags = document.getElementById("insp-tags");
      this.legendDrawer = document.getElementById("legend-drawer");
      this.goalsDrawer = document.getElementById("goals-drawer");
      this.presetsDrawer = document.getElementById("presets-drawer");
      this.goalsListEl = document.getElementById("goals-list");
      this.climateStrip = document.getElementById("tools-climate");
      this.adaptStrip = document.getElementById("tools-adapt");
      this.buildToolbars();
      this.buildLegend();
      this.buildPresets();
      this.bindEvents();
      this.selectTool("land");
      this.refreshHUD();
    }
    buildToolbars() {
      this.climateStrip.innerHTML = "";
      for (const tool of CLIMATE_TOOLS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tool-btn";
        btn.dataset.tool = tool.id;
        btn.innerHTML = `<span class="tool-dot" style="background:${tool.dotColor};box-shadow:0 0 6px ${tool.dotColor};"></span><span>${tool.label}</span>`;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("click", { volume: 0.4 });
          this.selectTool(tool.id);
        });
        this.climateStrip.appendChild(btn);
        this.toolButtons.set(tool.id, btn);
      }
      this.adaptStrip.innerHTML = "";
      for (const item of ADAPTATION_LIST) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tool-btn";
        btn.dataset.tool = item.id;
        btn.innerHTML = `<img src="${item.spritePath}" alt="" /><span>${item.shortName}</span>`;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("click", { volume: 0.4 });
          this.selectTool(item.id);
        });
        this.adaptStrip.appendChild(btn);
        this.toolButtons.set(item.id, btn);
      }
    }
    buildLegend() {
      const list = document.getElementById("legend-list");
      list.innerHTML = "";
      for (const id of LAND_BIOME_ORDER) {
        const b = BIOMES[id];
        const row = document.createElement("div");
        row.className = "legend-row";
        row.innerHTML = `
        <span class="biome-swatch" style="background:${b.colorHex};margin-top:3px;"></span>
        <div>
          <div class="legend-name">${b.name} <span class="koppen-code">${b.code}</span></div>
          <div class="legend-desc">${b.tempHint} \u2022 ${b.rainHint} \u2014 ${b.description}</div>
        </div>
      `;
        list.appendChild(row);
      }
    }
    buildPresets() {
      const list = document.getElementById("presets-list");
      list.innerHTML = "";
      for (const preset of PRESET_LIST) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "preset-item";
        btn.innerHTML = `
        <div class="preset-item-title">${preset.name}</div>
        <div class="preset-item-desc">${preset.description}</div>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("click", { volume: 0.45 });
          this.applyPreset(preset.id);
          this.closeDrawers();
        });
        list.appendChild(btn);
      }
    }
    bindEvents() {
      const startBtn = document.getElementById("start-btn");
      startBtn.addEventListener("click", () => this.dismissTitle());
      document.getElementById("goal-btn").addEventListener("click", () => {
        this.audio.play("click", { volume: 0.35 });
        this.toggleDrawer(this.goalsDrawer);
      });
      document.getElementById("btn-legend").addEventListener("click", () => {
        this.audio.play("click", { volume: 0.35 });
        this.toggleDrawer(this.legendDrawer);
      });
      document.getElementById("btn-presets").addEventListener("click", () => {
        this.audio.play("click", { volume: 0.35 });
        this.toggleDrawer(this.presetsDrawer);
      });
      this.playPauseBtn.addEventListener("click", () => {
        this.audio.play("click", { volume: 0.4 });
        this.sim.paused = !this.sim.paused;
        this.refreshHUD();
      });
      document.getElementById("btn-volcano").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.sim.triggerVolcano();
        this.scene.markDirty();
        this.refreshHUD();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "Muted" : "Audio On";
      });
      document.querySelectorAll(".dock-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          this.audio.play("click", { volume: 0.35 });
          const mode = tab.dataset.tab;
          document.querySelectorAll(".dock-tab").forEach((t) => t.classList.remove("active"));
          tab.classList.add("active");
          if (mode === "adapt") {
            this.climateStrip.classList.add("hud-hidden");
            this.adaptStrip.classList.remove("hud-hidden");
            if (!this.scene.activeTool.startsWith("house_") && !this.scene.activeTool.startsWith("crop_")) {
              this.selectTool("house_stilt");
            }
          } else {
            this.adaptStrip.classList.add("hud-hidden");
            this.climateStrip.classList.remove("hud-hidden");
            if (this.scene.activeTool.startsWith("house_") || this.scene.activeTool.startsWith("crop_")) {
              this.selectTool("land");
            }
          }
        });
      });
      this.solarSlider.addEventListener("input", () => {
        const deg = Number(this.solarSlider.value);
        this.solarValEl.textContent = `${deg > 0 ? "+" : ""}${deg}\xB0`;
        this.sim.setAxialTilt(deg);
        this.scene.markDirty();
        this.refreshHUD();
      });
      document.querySelectorAll(".drawer-close").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click", { volume: 0.3 });
          this.closeDrawers();
        });
      });
      window.addEventListener("keydown", (ev) => {
        if (this.scene.isTitleScreen) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.dismissTitle();
          }
          return;
        }
        if (ev.key === " ") {
          ev.preventDefault();
          this.sim.paused = !this.sim.paused;
          this.refreshHUD();
        } else if (ev.key === "v" || ev.key === "V") {
          this.sim.triggerVolcano();
          this.scene.markDirty();
          this.refreshHUD();
        } else if (ev.key === "l" || ev.key === "L") {
          this.toggleDrawer(this.legendDrawer);
        } else if (ev.key === "m" || ev.key === "M") {
          const muted = this.audio.toggleMute();
          this.muteBtn.textContent = muted ? "Muted" : "Audio On";
        } else if (ev.key >= "1" && ev.key <= "7") {
          const idx = Number(ev.key) - 1;
          const tool = CLIMATE_TOOLS[idx];
          if (tool) this.selectTool(tool.id);
        } else if (ev.key === "Escape") {
          this.closeDrawers();
        }
      });
    }
    dismissTitle() {
      if (!this.scene.isTitleScreen) return;
      this.scene.isTitleScreen = false;
      this.titleOverlay.classList.add("hud-hidden");
      this.topBar.classList.remove("hud-hidden");
      this.midLayer.classList.remove("hud-hidden");
      this.bottomDock.classList.remove("hud-hidden");
      this.audio.unlockAndStartBgm();
      this.audio.play("chime", { volume: 0.5 });
      this.onStartCallback();
      this.showToast(
        "Sculpt mountains, ocean currents, or flip winds\u2014then switch to Housing & Crops to adapt settlements!",
        "info"
      );
      this.refreshHUD();
    }
    selectTool(tool) {
      this.scene.activeTool = tool;
      for (const [id, btn] of this.toolButtons.entries()) {
        btn.classList.toggle("active", id === tool);
      }
    }
    applyPreset(preset) {
      this.sim.applyPreset(preset, true);
      this.scene.markDirty();
      this.refreshHUD();
    }
    closeDrawers() {
      this.legendDrawer.classList.add("hud-hidden");
      this.goalsDrawer.classList.add("hud-hidden");
      this.presetsDrawer.classList.add("hud-hidden");
    }
    toggleDrawer(target) {
      const wasHidden = target.classList.contains("hud-hidden");
      this.closeDrawers();
      if (wasHidden) {
        target.classList.remove("hud-hidden");
      }
    }
    showToast(message, kind = "info") {
      this.toastEl.textContent = message;
      this.toastEl.className = `visible ${kind}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
      }, 4200);
    }
    updateInspector(tile) {
      if (!tile) {
        this.inspectorCard.classList.add("empty");
        return;
      }
      this.inspectorCard.classList.remove("empty");
      const bDef = BIOMES[tile.biome];
      this.inspSwatch.style.background = bDef.colorHex;
      this.inspName.textContent = bDef.name;
      this.inspCode.textContent = bDef.code;
      this.inspTemp.textContent = `${Math.round(tile.tempC)}\xB0C`;
      this.inspRain.textContent = `${tile.rainMm} mm`;
      const latLabel = tile.latDeg === 0 ? "0\xB0 Eq" : tile.latDeg > 0 ? `${tile.latDeg}\xB0N` : `${Math.abs(tile.latDeg)}\xB0S`;
      this.inspLat.textContent = latLabel;
      const elevMeters = !tile.isLand ? 0 : tile.elevation === 1 ? 350 : tile.elevation === 2 ? 2200 : 4100;
      this.inspElev.textContent = `${elevMeters} m`;
      const tags = [];
      if (tile.isWindward) tags.push({ text: "Orographic Rain", cls: "" });
      if (tile.isRainShadow) tags.push({ text: "Rain Shadow", cls: "dry" });
      if (tile.warmCurrentNear || tile.current === "warm") tags.push({ text: "Warm Current", cls: "warm" });
      if (tile.coldCurrentNear || tile.current === "cold") tags.push({ text: "Cold Current", cls: "" });
      if (tile.volcanicCooling > 0.5) tags.push({ text: `Ash -${Math.round(tile.volcanicCooling)}\xB0C`, cls: "warm" });
      if (tile.isVolcano) tags.push({ text: "Volcano Peak", cls: "warm" });
      if (tile.adaptation) {
        const aDef = ADAPTATIONS[tile.adaptation];
        const statusText = tile.adaptationStatus === "thriving" ? `${aDef.shortName}: Thriving` : tile.adaptationStatus === "compatible" ? `${aDef.shortName}: Mild Fit` : `${aDef.shortName}: Stressed`;
        tags.push({
          text: statusText,
          cls: tile.adaptationStatus === "thriving" ? "good" : "dry"
        });
      }
      this.inspTags.innerHTML = tags.map((tg) => `<span class="insp-tag ${tg.cls}">${tg.text}</span>`).join("");
    }
    refreshHUD() {
      this.scoreEl.textContent = String(this.sim.stats.score);
      this.biomesEl.textContent = `${this.sim.stats.activeBiomes.length}/8`;
      this.playPauseBtn.textContent = this.sim.paused ? "Resume" : "Pause";
      this.playPauseBtn.classList.toggle("active", this.sim.paused);
      if (this.sim.volcano.active) {
        this.volcanoPill.classList.remove("hud-hidden");
        this.volcanoTimerEl.textContent = `${Math.ceil(this.sim.volcano.remainingSec)}s`;
      } else {
        this.volcanoPill.classList.add("hud-hidden");
      }
      const doneCount = this.sim.goals.filter((g) => g.completed).length;
      const nextGoal = this.sim.getNextGoal();
      this.goalSummaryEl.textContent = nextGoal ? `Goal ${doneCount + 1}/${this.sim.goals.length}: ${nextGoal.title}` : `All ${this.sim.goals.length} Atlas Goals Mastered!`;
      this.goalsListEl.innerHTML = this.sim.goals.map(
        (g) => `
        <div class="goal-item ${g.completed ? "done" : ""}">
          <div class="goal-check">${g.completed ? "\u2713" : ""}</div>
          <div>
            <div style="font-weight:700;color:${g.completed ? "#bbf7d0" : "#fff"};">${g.title}</div>
            <div style="font-size:11.5px;color:#9db8d4;margin-top:2px;">${g.hint}</div>
          </div>
        </div>
      `
      ).join("");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedGoalIds: []
  };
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
      await document.fonts.ready;
    }
    const audio = new AtlasAudio();
    void audio.preload();
    let ui = null;
    let sim;
    const scene = new AtlasScene();
    const buildSavePayload = () => ({
      schemaVersion: 1,
      highScore: Math.max(sim.stats.highScore, sim.stats.score),
      completedGoalIds: sim.goals.filter((g) => g.completed).map((g) => g.id)
    });
    const persistProgress = async () => {
      if (!sim) return;
      await saveState("terra_atlas_records", buildSavePayload());
    };
    sim = new ClimateSimulation({
      onBiomeStabilized: (tile) => {
        if (!scene.isTitleScreen) {
          scene.spawnBiomeSparkle(tile);
          audio.play("chime", { volume: 0.35, minGapMs: 1800 });
        }
      },
      onGoalCompleted: () => {
        audio.play("goal", { volume: 0.6 });
        void persistProgress();
      },
      onVolcanoStarted: () => {
        audio.play("volcano", { volume: 0.65 });
        scene.markDirty();
        ui?.refreshHUD();
      },
      onVolcanoEnded: () => {
        scene.markDirty();
        ui?.refreshHUD();
      },
      onToast: (msg, kind) => {
        if (!scene.isTitleScreen) {
          ui?.showToast(msg, kind);
        }
      }
    });
    const saved = await loadState("terra_atlas_records", DEFAULT_SAVE);
    if (saved && typeof saved === "object") {
      if (Number.isFinite(saved.highScore)) {
        sim.stats.highScore = Math.max(sim.stats.highScore, saved.highScore);
      }
      if (Array.isArray(saved.completedGoalIds)) {
        for (const g of sim.goals) {
          if (saved.completedGoalIds.includes(g.id)) {
            g.completed = true;
          }
        }
      }
    }
    scene.bindDependencies(sim, audio, {
      onHoverTile: (tile) => ui?.updateInspector(tile),
      onToast: (msg, kind) => ui?.showToast(msg, kind),
      onStatsChanged: () => {
        ui?.refreshHUD();
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#071326",
      width: window.innerWidth,
      height: window.innerHeight,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          const canvas = game.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [scene]
    };
    new import_phaser2.default.Game(config);
    ui = new AtlasUI(sim, scene, audio, () => {
      sim.goalsEnabled = true;
      registerAutoSave(() => ({ terra_atlas_records: buildSavePayload() }), { intervalMs: 12e3 });
    });
    window.setInterval(() => {
      if (!scene.isTitleScreen) {
        ui?.refreshHUD();
      }
    }, 400);
    window.game = {
      get state() {
        const screen = scene.isTitleScreen ? "title" : "playing";
        return {
          screen,
          score: sim.stats.score,
          highScore: sim.stats.highScore,
          lives: 3,
          paused: sim.paused,
          activeTool: scene.activeTool,
          activeBiomes: sim.stats.activeBiomes.length,
          thrivingAdaptations: sim.stats.thrivingCount,
          volcanoActive: sim.volcano.active,
          goalsCompleted: sim.goals.filter((g) => g.completed).length,
          player: { x: sim.volcano.col, y: sim.volcano.row }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        scene.markDirty();
        ui?.refreshHUD();
      },
      pause() {
        sim.paused = true;
        ui?.refreshHUD();
      },
      resume() {
        sim.paused = false;
        ui?.refreshHUD();
      },
      start() {
        ui?.dismissTitle();
      },
      triggerVolcano() {
        sim.triggerVolcano();
        scene.markDirty();
        ui?.refreshHUD();
      },
      selectTool(tool) {
        ui?.selectTool(tool);
      },
      applyPreset(preset) {
        ui?.applyPreset(preset);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVFBU3JaSC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9BdGxhc1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy90eXBlcy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEF0bGFzQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEF0bGFzU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9BdGxhc1NjZW5lJztcbmltcG9ydCB7IENsaW1hdGVTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFBlcnNpc3RlZEF0bGFzRGF0YSwgUHJlc2V0SWQsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQXRsYXNVSSB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFBlcnNpc3RlZEF0bGFzRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBjb21wbGV0ZWRHb2FsSWRzOiBbXSxcbn07XG5cbi8vIFBoYXNlciA0IFRpbGVTcHJpdGUgaGFyZHdhcmUtcmVwZWF0IHBhdGNoIHRvIHByZXZlbnQgMS0ycHggbWlwbWFwIFVWIHNlYW1zXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAoazogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB9IH0pXG4gICAgPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7IF9yZW5kZXJPcHRpb25zOiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuOiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ6IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHNvdXJjZT86IHsgZ2xUZXh0dXJlPzogeyB3cmFwUzogbnVtYmVyOyB3cmFwVDogbnVtYmVyIH0gfTtcbiAgICAgICAgICB1MDogbnVtYmVyO1xuICAgICAgICAgIHYwOiBudW1iZXI7XG4gICAgICAgICAgdTE6IG51bWJlcjtcbiAgICAgICAgICB2MTogbnVtYmVyO1xuICAgICAgICB9O1xuICAgICAgICB1dk1hdHJpeDogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKGN0eCwgZ28sIGVsKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBBdGxhc0F1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCB1aTogQXRsYXNVSSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2ltOiBDbGltYXRlU2ltdWxhdGlvbjtcbiAgY29uc3Qgc2NlbmUgPSBuZXcgQXRsYXNTY2VuZSgpO1xuXG4gIGNvbnN0IGJ1aWxkU2F2ZVBheWxvYWQgPSAoKTogUGVyc2lzdGVkQXRsYXNEYXRhID0+ICh7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHNpbS5zdGF0cy5oaWdoU2NvcmUsIHNpbS5zdGF0cy5zY29yZSksXG4gICAgY29tcGxldGVkR29hbElkczogc2ltLmdvYWxzLmZpbHRlcigoZykgPT4gZy5jb21wbGV0ZWQpLm1hcCgoZykgPT4gZy5pZCksXG4gIH0pO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9IGFzeW5jICgpOiBQcm9taXNlPHZvaWQ+ID0+IHtcbiAgICBpZiAoIXNpbSkgcmV0dXJuO1xuICAgIGF3YWl0IHNhdmVTdGF0ZSgndGVycmFfYXRsYXNfcmVjb3JkcycsIGJ1aWxkU2F2ZVBheWxvYWQoKSk7XG4gIH07XG5cbiAgc2ltID0gbmV3IENsaW1hdGVTaW11bGF0aW9uKHtcbiAgICBvbkJpb21lU3RhYmlsaXplZDogKHRpbGUpID0+IHtcbiAgICAgIGlmICghc2NlbmUuaXNUaXRsZVNjcmVlbikge1xuICAgICAgICBzY2VuZS5zcGF3bkJpb21lU3BhcmtsZSh0aWxlKTtcbiAgICAgICAgYXVkaW8ucGxheSgnY2hpbWUnLCB7IHZvbHVtZTogMC4zNSwgbWluR2FwTXM6IDE4MDAgfSk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvbkdvYWxDb21wbGV0ZWQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2dvYWwnLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgdm9pZCBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICB9LFxuICAgIG9uVm9sY2Fub1N0YXJ0ZWQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ3ZvbGNhbm8nLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIHNjZW5lLm1hcmtEaXJ0eSgpO1xuICAgICAgdWk/LnJlZnJlc2hIVUQoKTtcbiAgICB9LFxuICAgIG9uVm9sY2Fub0VuZGVkOiAoKSA9PiB7XG4gICAgICBzY2VuZS5tYXJrRGlydHkoKTtcbiAgICAgIHVpPy5yZWZyZXNoSFVEKCk7XG4gICAgfSxcbiAgICBvblRvYXN0OiAobXNnLCBraW5kKSA9PiB7XG4gICAgICBpZiAoIXNjZW5lLmlzVGl0bGVTY3JlZW4pIHtcbiAgICAgICAgdWk/LnNob3dUb2FzdChtc2csIGtpbmQpO1xuICAgICAgfVxuICAgIH0sXG4gIH0pO1xuXG4gIC8vIEh5ZHJhdGUgcGVyc2lzdGVkIGhpZ2ggc2NvcmUgJiBjb21wbGV0ZWQgZ29hbHMgc2FmZWx5XG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFBlcnNpc3RlZEF0bGFzRGF0YT4oJ3RlcnJhX2F0bGFzX3JlY29yZHMnLCBERUZBVUxUX1NBVkUpO1xuICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuaGlnaFNjb3JlKSkge1xuICAgICAgc2ltLnN0YXRzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHNpbS5zdGF0cy5oaWdoU2NvcmUsIHNhdmVkLmhpZ2hTY29yZSk7XG4gICAgfVxuICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLmNvbXBsZXRlZEdvYWxJZHMpKSB7XG4gICAgICBmb3IgKGNvbnN0IGcgb2Ygc2ltLmdvYWxzKSB7XG4gICAgICAgIGlmIChzYXZlZC5jb21wbGV0ZWRHb2FsSWRzLmluY2x1ZGVzKGcuaWQpKSB7XG4gICAgICAgICAgZy5jb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc2NlbmUuYmluZERlcGVuZGVuY2llcyhzaW0sIGF1ZGlvLCB7XG4gICAgb25Ib3ZlclRpbGU6ICh0aWxlKSA9PiB1aT8udXBkYXRlSW5zcGVjdG9yKHRpbGUpLFxuICAgIG9uVG9hc3Q6IChtc2csIGtpbmQpID0+IHVpPy5zaG93VG9hc3QobXNnLCBraW5kKSxcbiAgICBvblN0YXRzQ2hhbmdlZDogKCkgPT4ge1xuICAgICAgdWk/LnJlZnJlc2hIVUQoKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzEzMjYnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnYW1lKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfTtcblxuICBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICB1aSA9IG5ldyBBdGxhc1VJKHNpbSwgc2NlbmUsIGF1ZGlvLCAoKSA9PiB7XG4gICAgc2ltLmdvYWxzRW5hYmxlZCA9IHRydWU7XG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyB0ZXJyYV9hdGxhc19yZWNvcmRzOiBidWlsZFNhdmVQYXlsb2FkKCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG4gIH0pO1xuXG4gIC8vIFBlcmlvZGljIGxpZ2h0d2VpZ2h0IEhVRCByZWZyZXNoIChmb3Igdm9sY2FubyBjb3VudGRvd24gJiBsaXZlIGNsaW1hdGUgc3RhdHMpXG4gIHdpbmRvdy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgaWYgKCFzY2VuZS5pc1RpdGxlU2NyZWVuKSB7XG4gICAgICB1aT8ucmVmcmVzaEhVRCgpO1xuICAgIH1cbiAgfSwgNDAwKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLXBsYXl0ZXN0ICYgcGYtaW5zcGVjdFxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gc2NlbmUuaXNUaXRsZVNjcmVlbiA/ICd0aXRsZScgOiAncGxheWluZyc7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0uc3RhdHMuc2NvcmUsXG4gICAgICAgIGhpZ2hTY29yZTogc2ltLnN0YXRzLmhpZ2hTY29yZSxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIHBhdXNlZDogc2ltLnBhdXNlZCxcbiAgICAgICAgYWN0aXZlVG9vbDogc2NlbmUuYWN0aXZlVG9vbCxcbiAgICAgICAgYWN0aXZlQmlvbWVzOiBzaW0uc3RhdHMuYWN0aXZlQmlvbWVzLmxlbmd0aCxcbiAgICAgICAgdGhyaXZpbmdBZGFwdGF0aW9uczogc2ltLnN0YXRzLnRocml2aW5nQ291bnQsXG4gICAgICAgIHZvbGNhbm9BY3RpdmU6IHNpbS52b2xjYW5vLmFjdGl2ZSxcbiAgICAgICAgZ29hbHNDb21wbGV0ZWQ6IHNpbS5nb2Fscy5maWx0ZXIoKGcpID0+IGcuY29tcGxldGVkKS5sZW5ndGgsXG4gICAgICAgIHBsYXllcjogeyB4OiBzaW0udm9sY2Fuby5jb2wsIHk6IHNpbS52b2xjYW5vLnJvdyB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHNjZW5lLm1hcmtEaXJ0eSgpO1xuICAgICAgdWk/LnJlZnJlc2hIVUQoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICB1aT8ucmVmcmVzaEhVRCgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdWk/LnJlZnJlc2hIVUQoKTtcbiAgICB9LFxuICAgIHN0YXJ0KCkge1xuICAgICAgdWk/LmRpc21pc3NUaXRsZSgpO1xuICAgIH0sXG4gICAgdHJpZ2dlclZvbGNhbm8oKSB7XG4gICAgICBzaW0udHJpZ2dlclZvbGNhbm8oKTtcbiAgICAgIHNjZW5lLm1hcmtEaXJ0eSgpO1xuICAgICAgdWk/LnJlZnJlc2hIVUQoKTtcbiAgICB9LFxuICAgIHNlbGVjdFRvb2wodG9vbDogVG9vbElkKSB7XG4gICAgICB1aT8uc2VsZWN0VG9vbCh0b29sKTtcbiAgICB9LFxuICAgIGFwcGx5UHJlc2V0KHByZXNldDogUHJlc2V0SWQpIHtcbiAgICAgIHVpPy5hcHBseVByZXNldChwcmVzZXQpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjbGljaydcbiAgfCAnc2N1bHB0J1xuICB8ICd3aG9vc2gnXG4gIHwgJ2NoaW1lJ1xuICB8ICdhZGFwdCdcbiAgfCAnbWlzbWF0Y2gnXG4gIHwgJ3ZvbGNhbm8nXG4gIHwgJ2dvYWwnO1xuXG5leHBvcnQgY2xhc3MgQXRsYXNBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNTIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RlcnJhX2NsaW1hdGVfYXRsYXNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYXRsYXNfYW1iaWVudC5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBzY3VscHQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NjdWxwdC53YXYnLFxuICAgICAgd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL3NmeF93aG9vc2gud2F2JyxcbiAgICAgIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICAgICAgYWRhcHQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FkYXB0LndhdicsXG4gICAgICBtaXNtYXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfbWlzbWF0Y2gud2F2JyxcbiAgICAgIHZvbGNhbm86ICdhc3NldHMvYXVkaW8vc2Z4X3ZvbGNhbm8ud2F2JyxcbiAgICAgIGdvYWw6ICdhc3NldHMvYXVkaW8vc2Z4X2dvYWwud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC41NSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDYsXG4gICAgICBtaW5HYXBNczogb3B0cz8ubWluR2FwTXMgPz8gODAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQXRsYXNBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IEFEQVBUQVRJT05fTElTVCwgQklPTUVTIH0gZnJvbSAnLi4vZGF0YSc7XG5pbXBvcnQgeyBDbGltYXRlU2ltdWxhdGlvbiB9IGZyb20gJy4uL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQWRhcHRhdGlvbklkLCBHUklEX0NPTFMsIEdSSURfUk9XUywgVGlsZURhdGEsIFRvb2xJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIENsb3VkUHVmZiB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByb3c6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbW9pc3R1cmU6IG51bWJlcjtcbiAgcmFpbmluZzogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrbGVGeCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBc2hQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvbkhvdmVyVGlsZT86ICh0aWxlOiBUaWxlRGF0YSB8IG51bGwpID0+IHZvaWQ7XG4gIG9uVG9hc3Q/OiAobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnd2FybicgfCAndm9sY2FubycpID0+IHZvaWQ7XG4gIG9uU3RhdHNDaGFuZ2VkPzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEF0bGFzU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2ltITogQ2xpbWF0ZVNpbXVsYXRpb247XG4gIHB1YmxpYyBhdWRpbyE6IEF0bGFzQXVkaW87XG4gIHB1YmxpYyBhY3RpdmVUb29sOiBUb29sSWQgPSAnbGFuZCc7XG4gIHB1YmxpYyBpc1RpdGxlU2NyZWVuID0gdHJ1ZTtcblxuICBwcml2YXRlIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MgPSB7fTtcbiAgcHJpdmF0ZSBvY2VhbkJnITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgbWFwR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGF0TGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgcHJpdmF0ZSBzcHJpdGVMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgdGlsZVNwcml0ZXM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgbW91bnRhaW5TcHJpdGVzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuXG4gIHByaXZhdGUgY2xvdWRzOiBDbG91ZFB1ZmZbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrbGVzOiBTcGFya2xlRnhbXSA9IFtdO1xuICBwcml2YXRlIGFzaFBhcnRpY2xlczogQXNoUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIE1hcCBsYXlvdXQgbWV0cmljcyBpbiBzY3JlZW4gc3BhY2VcbiAgcHJpdmF0ZSBtYXBYID0gMDtcbiAgcHJpdmF0ZSBtYXBZID0gMDtcbiAgcHJpdmF0ZSB0aWxlVyA9IDM2O1xuICBwcml2YXRlIHRpbGVIID0gMzY7XG5cbiAgcHJpdmF0ZSBob3ZlcmVkQ29sID0gLTE7XG4gIHByaXZhdGUgaG92ZXJlZFJvdyA9IC0xO1xuICBwcml2YXRlIGlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0UGFpbnRlZEtleSA9ICcnO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBuZWVkc1RpbGVSZWRyYXcgPSB0cnVlO1xuICBwcml2YXRlIHJlc2l6ZUJvdW5kID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdBdGxhc1NjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kRGVwZW5kZW5jaWVzKHNpbTogQ2xpbWF0ZVNpbXVsYXRpb24sIGF1ZGlvOiBBdGxhc0F1ZGlvLCBjYWxsYmFja3M6IFNjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvY2Vhbl9hdGxhcycsICdhc3NldHMvYmFja2dyb3VuZHMvb2NlYW5fYXRsYXMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtb3VudGFpbl9wZWFrJywgJ2Fzc2V0cy9zcHJpdGVzL21vdW50YWluX3BlYWsucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2b2xjYW5vX3BlYWsnLCAnYXNzZXRzL3Nwcml0ZXMvdm9sY2Fub19wZWFrLnBuZycpO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBBREFQVEFUSU9OX0xJU1QpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZShpdGVtLnNwcml0ZUtleSwgaXRlbS5zcHJpdGVQYXRoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMudGlsZVNwcml0ZXMuY2xlYXIoKTtcbiAgICB0aGlzLm1vdW50YWluU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMubGF0TGFiZWxzID0gW107XG4gICAgdGhpcy5zcGFya2xlcyA9IFtdO1xuICAgIHRoaXMuYXNoUGFydGljbGVzID0gW107XG4gICAgdGhpcy5ob3ZlcmVkQ29sID0gLTE7XG4gICAgdGhpcy5ob3ZlcmVkUm93ID0gLTE7XG4gICAgdGhpcy5pc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgdGhpcy5uZWVkc1RpbGVSZWRyYXcgPSB0cnVlO1xuXG4gICAgLy8gU2VhbWxlc3MgYmF0aHltZXRyaWMgb2NlYW4gYmFja2Ryb3AgKHBvd2VyLW9mLXR3byB0ZXh0dXJlIHdpdGggaGFyZHdhcmUgcmVwZWF0KVxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLm9jZWFuQmcgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHcsIGgsICdvY2Vhbl9hdGxhcycpLnNldE9yaWdpbigwLCAwKS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLm9jZWFuQmcuc2V0QWxwaGEoMC45NSk7XG5cbiAgICB0aGlzLm1hcEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnNwcml0ZUxheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDQpO1xuICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmZ4R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuXG4gICAgLy8gQ3JlYXRlIGxhdGl0dWRlIGd1aWRlIGxhYmVsc1xuICAgIGNvbnN0IGxhdERlZnMgPSBbXG4gICAgICB7IHJvdzogMSwgdGV4dDogJzY1XHUwMEIwTiBQb2xhcicgfSxcbiAgICAgIHsgcm93OiA0LCB0ZXh0OiAnNDVcdTAwQjBOIFRlbXAnIH0sXG4gICAgICB7IHJvdzogNiwgdGV4dDogJzIzXHUwMEIwTiBUcm9waWMnIH0sXG4gICAgICB7IHJvdzogOCwgdGV4dDogJzBcdTAwQjAgRXF1YXRvcicgfSxcbiAgICAgIHsgcm93OiAxMCwgdGV4dDogJzIzXHUwMEIwUyBUcm9waWMnIH0sXG4gICAgICB7IHJvdzogMTIsIHRleHQ6ICc0NVx1MDBCMFMgVGVtcCcgfSxcbiAgICAgIHsgcm93OiAxNCwgdGV4dDogJzY1XHUwMEIwUyBQb2xhcicgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgbGQgb2YgbGF0RGVmcykge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgbGQudGV4dCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdBdGxhc0JvZHksIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6IGxkLnJvdyA9PT0gOCA/ICcjZjVjOTY5JyA6ICcjN2RkM2ZjJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsMTksMzgsMC42OCknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0RGVwdGgoNylcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAgIC5zZXREYXRhKCdyb3cnLCBsZC5yb3cpO1xuICAgICAgdGhpcy5sYXRMYWJlbHMucHVzaCh0eHQpO1xuICAgIH1cblxuICAgIHRoaXMuaW5pdENsb3VkcygpO1xuICAgIHRoaXMubGF5b3V0TWFwKHcsIGgpO1xuICAgIHRoaXMuc3luY1Nwcml0ZXMoKTtcblxuICAgIC8vIFBvaW50ZXIgaW5wdXRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNUaXRsZVNjcmVlbikgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVQb2ludGVyTW92ZShwLngsIHAueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNUaXRsZVNjcmVlbikgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gdHJ1ZTtcbiAgICAgIHRoaXMubGFzdFBhaW50ZWRLZXkgPSAnJztcbiAgICAgIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUocC54LCBwLnkpO1xuICAgICAgdGhpcy5hcHBseUFjdGl2ZVRvb2xBdCh0aGlzLmhvdmVyZWRDb2wsIHRoaXMuaG92ZXJlZFJvdywgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgICB0aGlzLmxhc3RQYWludGVkS2V5ID0gJyc7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdnYW1lb3V0JywgKCkgPT4ge1xuICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgICB0aGlzLmhvdmVyZWRDb2wgPSAtMTtcbiAgICAgIHRoaXMuaG92ZXJlZFJvdyA9IC0xO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Ib3ZlclRpbGU/LihudWxsKTtcbiAgICB9KTtcblxuICAgIC8vIFJlc2l6ZSBsaXN0ZW5lciB3aXRoIHNodXRkb3duIGNsZWFudXBcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRNYXAoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICBpZiAoIXRoaXMucmVzaXplQm91bmQpIHtcbiAgICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICAgIHRoaXMucmVzaXplQm91bmQgPSB0cnVlO1xuICAgICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICAgIHRoaXMucmVzaXplQm91bmQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXRNYXAodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5vY2VhbkJnKSByZXR1cm47XG4gICAgdGhpcy5vY2VhbkJnLnNldFNpemUodmlld1csIHZpZXdIKTtcblxuICAgIC8vIFJlc2VydmUgc2FmZSB0b3AgJiBib3R0b20gbWFyZ2lucyBmb3IgSFVEIGJhcnNcbiAgICBjb25zdCBjb21wYWN0ID0gdmlld0ggPCA0ODAgfHwgdmlld1cgPCA4NjA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGNvbXBhY3QgPyA1MCA6IDYyO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0ID8gOTIgOiAxMDY7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBjb21wYWN0ID8gMTQgOiAyNjtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIwMCwgdmlld1cgLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgdmlld0ggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICBjb25zdCB0aWxlU2l6ZSA9IE1hdGguZmxvb3IoTWF0aC5taW4oYXZhaWxXIC8gR1JJRF9DT0xTLCBhdmFpbEggLyBHUklEX1JPV1MpKTtcbiAgICB0aGlzLnRpbGVXID0gTWF0aC5tYXgoMTIsIHRpbGVTaXplKTtcbiAgICB0aGlzLnRpbGVIID0gTWF0aC5tYXgoMTIsIHRpbGVTaXplKTtcblxuICAgIGNvbnN0IG1hcFRvdGFsVyA9IHRoaXMudGlsZVcgKiBHUklEX0NPTFM7XG4gICAgY29uc3QgbWFwVG90YWxIID0gdGhpcy50aWxlSCAqIEdSSURfUk9XUztcbiAgICB0aGlzLm1hcFggPSBNYXRoLmZsb29yKCh2aWV3VyAtIG1hcFRvdGFsVykgKiAwLjUpO1xuICAgIHRoaXMubWFwWSA9IE1hdGguZmxvb3IodG9wU2FmZSArIChhdmFpbEggLSBtYXBUb3RhbEgpICogMC41KTtcblxuICAgIC8vIFBvc2l0aW9uIGxhdGl0dWRlIGxhYmVscyBhbG9uZyBsZWZ0IGVkZ2Ugb2YgbWFwXG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy5sYXRMYWJlbHMpIHtcbiAgICAgIGNvbnN0IHJvdyA9IGxibC5nZXREYXRhKCdyb3cnKSBhcyBudW1iZXI7XG4gICAgICBjb25zdCB5ID0gdGhpcy5tYXBZICsgcm93ICogdGhpcy50aWxlSDtcbiAgICAgIGxibC5zZXRQb3NpdGlvbihNYXRoLm1heCg2LCB0aGlzLm1hcFggKyA0KSwgeSk7XG4gICAgICBsYmwuc2V0VmlzaWJsZSh0aGlzLnRpbGVXID49IDE4KTtcbiAgICB9XG5cbiAgICB0aGlzLm5lZWRzVGlsZVJlZHJhdyA9IHRydWU7XG4gICAgdGhpcy5yZXBvc2l0aW9uU3ByaXRlcygpO1xuICB9XG5cbiAgcHVibGljIG1hcmtEaXJ0eSgpOiB2b2lkIHtcbiAgICB0aGlzLm5lZWRzVGlsZVJlZHJhdyA9IHRydWU7XG4gICAgdGhpcy5zeW5jU3ByaXRlcygpO1xuICB9XG5cbiAgcHVibGljIHNwYXduQmlvbWVTcGFya2xlKHRpbGU6IFRpbGVEYXRhKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLm1hcFggKyAodGlsZS5jb2wgKyAwLjUpICogdGhpcy50aWxlVztcbiAgICBjb25zdCBjeSA9IHRoaXMubWFwWSArICh0aWxlLnJvdyArIDAuNSkgKiB0aGlzLnRpbGVIO1xuICAgIGNvbnN0IGNvbEludCA9IEJJT01FU1t0aWxlLmJpb21lXS5jb250b3VySW50O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDggKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gMTYgKyBNYXRoLnJhbmRvbSgpICogMjg7XG4gICAgICB0aGlzLnNwYXJrbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDYsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBjb2xvcjogY29sSW50LFxuICAgICAgICByYWRpdXM6IDIgKyBNYXRoLnJhbmRvbSgpICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkFkYXB0YXRpb25TcGFya2xlKGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwgdGhyaXZpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMubWFwWCArIChjb2wgKyAwLjUpICogdGhpcy50aWxlVztcbiAgICBjb25zdCBjeSA9IHRoaXMubWFwWSArIChyb3cgKyAwLjUpICogdGhpcy50aWxlSDtcbiAgICBjb25zdCBjb2xvciA9IHRocml2aW5nID8gMHg0YWRlODAgOiAweGZiYmYyNDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDIyICsgTWF0aC5yYW5kb20oKSAqIDQ0O1xuICAgICAgdGhpcy5zcGFya2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSAxMCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC44NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgcmFkaXVzOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbml0Q2xvdWRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xvdWRzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNDsgaSsrKSB7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKChpIC8gMzQpICogR1JJRF9ST1dTKTtcbiAgICAgIHRoaXMuY2xvdWRzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogR1JJRF9DT0xTLFxuICAgICAgICB5OiByb3cgKyAwLjIgKyBNYXRoLnJhbmRvbSgpICogMC42LFxuICAgICAgICByb3csXG4gICAgICAgIHNwZWVkOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICAgIHNjYWxlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC42LFxuICAgICAgICBhbHBoYTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIG1vaXN0dXJlOiAwLjgsXG4gICAgICAgIHJhaW5pbmc6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0dyaWQoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKChzeCAtIHRoaXMubWFwWCkgLyB0aGlzLnRpbGVXKTtcbiAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKChzeSAtIHRoaXMubWFwWSkgLyB0aGlzLnRpbGVIKTtcbiAgICBpZiAoY29sIDwgMCB8fCBjb2wgPj0gR1JJRF9DT0xTIHx8IHJvdyA8IDAgfHwgcm93ID49IEdSSURfUk9XUykgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY29sLCByb3cgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNlbGwgPSB0aGlzLnNjcmVlblRvR3JpZChzeCwgc3kpO1xuICAgIGlmICghY2VsbCkge1xuICAgICAgdGhpcy5ob3ZlcmVkQ29sID0gLTE7XG4gICAgICB0aGlzLmhvdmVyZWRSb3cgPSAtMTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uSG92ZXJUaWxlPy4obnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5ob3ZlcmVkQ29sID0gY2VsbC5jb2w7XG4gICAgdGhpcy5ob3ZlcmVkUm93ID0gY2VsbC5yb3c7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdldFRpbGUoY2VsbC5jb2wsIGNlbGwucm93KTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkhvdmVyVGlsZT8uKHRpbGUpO1xuXG4gICAgaWYgKHRoaXMuaXNQb2ludGVyRG93bikge1xuICAgICAgY29uc3QgaXNEcmFnVG9vbCA9XG4gICAgICAgIHRoaXMuYWN0aXZlVG9vbCA9PT0gJ2xhbmQnIHx8XG4gICAgICAgIHRoaXMuYWN0aXZlVG9vbCA9PT0gJ29jZWFuJyB8fFxuICAgICAgICB0aGlzLmFjdGl2ZVRvb2wgPT09ICdtb3VudGFpbicgfHxcbiAgICAgICAgdGhpcy5hY3RpdmVUb29sID09PSAnd2FybV9jdXJyZW50JyB8fFxuICAgICAgICB0aGlzLmFjdGl2ZVRvb2wgPT09ICdjb2xkX2N1cnJlbnQnO1xuICAgICAgaWYgKGlzRHJhZ1Rvb2wpIHtcbiAgICAgICAgdGhpcy5hcHBseUFjdGl2ZVRvb2xBdChjZWxsLmNvbCwgY2VsbC5yb3csIHRydWUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlBY3RpdmVUb29sQXQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCBpc0RyYWc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoY29sIDwgMCB8fCByb3cgPCAwKSByZXR1cm47XG4gICAgY29uc3Qga2V5ID0gYCR7Y29sfSwke3Jvd31gO1xuICAgIGlmIChpc0RyYWcgJiYgdGhpcy5sYXN0UGFpbnRlZEtleSA9PT0ga2V5KSByZXR1cm47XG4gICAgdGhpcy5sYXN0UGFpbnRlZEtleSA9IGtleTtcblxuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG4gICAgc3dpdGNoICh0aGlzLmFjdGl2ZVRvb2wpIHtcbiAgICAgIGNhc2UgJ2luc3BlY3QnOlxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIGNhc2UgJ2xhbmQnOlxuICAgICAgICBjaGFuZ2VkID0gdGhpcy5zaW0ucGFpbnRMYW5kKGNvbCwgcm93KTtcbiAgICAgICAgaWYgKGNoYW5nZWQpIHRoaXMuYXVkaW8ucGxheSgnc2N1bHB0JywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnb2NlYW4nOlxuICAgICAgICBjaGFuZ2VkID0gdGhpcy5zaW0ucGFpbnRPY2Vhbihjb2wsIHJvdyk7XG4gICAgICAgIGlmIChjaGFuZ2VkKSB0aGlzLmF1ZGlvLnBsYXkoJ3NjdWxwdCcsIHsgdm9sdW1lOiAwLjM1IH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ21vdW50YWluJzpcbiAgICAgICAgY2hhbmdlZCA9IHRoaXMuc2ltLnBhaW50TW91bnRhaW4oY29sLCByb3cpO1xuICAgICAgICBpZiAoY2hhbmdlZCkgdGhpcy5hdWRpby5wbGF5KCdzY3VscHQnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd3YXJtX2N1cnJlbnQnOlxuICAgICAgICBjaGFuZ2VkID0gdGhpcy5zaW0ucGFpbnRDdXJyZW50KGNvbCwgcm93LCAnd2FybScpO1xuICAgICAgICBpZiAoY2hhbmdlZCkgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjb2xkX2N1cnJlbnQnOlxuICAgICAgICBjaGFuZ2VkID0gdGhpcy5zaW0ucGFpbnRDdXJyZW50KGNvbCwgcm93LCAnY29sZCcpO1xuICAgICAgICBpZiAoY2hhbmdlZCkgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd3aW5kX2ZsaXAnOiB7XG4gICAgICAgIGNvbnN0IGJhbmQgPSB0aGlzLnNpbS5mbGlwV2luZEJhbmQocm93KTtcbiAgICAgICAgY29uc3QgYXJyb3cgPSBiYW5kLmRpciA9PT0gMSA/ICdXZXN0IFx1MjE5MiBFYXN0JyA6ICdFYXN0IFx1MjE5MiBXZXN0JztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd3aG9vc2gnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKGBGbGlwcGVkICR7YmFuZC5uYW1lfSB0byBibG93ICR7YXJyb3d9LmAsICdpbmZvJyk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgLy8gSHVtYW4gYWRhcHRhdGlvbiAoSG91c2luZyBvciBDcm9wKVxuICAgICAgICBjb25zdCByZXMgPSB0aGlzLnNpbS5wbGFjZUFkYXB0YXRpb24oY29sLCByb3csIHRoaXMuYWN0aXZlVG9vbCBhcyBBZGFwdGF0aW9uSWQpO1xuICAgICAgICBpZiAocmVzLnN0YXR1cyA9PT0gJ2ludmFsaWQnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdtaXNtYXRjaCcsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3Q/LihyZXMubWVzc2FnZSwgJ3dhcm4nKTtcbiAgICAgICAgfSBlbHNlIGlmIChyZXMuc3RhdHVzID09PSAndGhyaXZpbmcnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdhZGFwdCcsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgICAgICAgdGhpcy5zcGF3bkFkYXB0YXRpb25TcGFya2xlKGNvbCwgcm93LCB0cnVlKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0Py4ocmVzLm1lc3NhZ2UsICdzdWNjZXNzJyk7XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSBpZiAocmVzLnN0YXR1cyA9PT0gJ2NvbXBhdGlibGUnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjaGltZScsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICAgIHRoaXMuc3Bhd25BZGFwdGF0aW9uU3BhcmtsZShjb2wsIHJvdywgZmFsc2UpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3Q/LihyZXMubWVzc2FnZSwgJ2luZm8nKTtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ21pc21hdGNoJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0Py4ocmVzLm1lc3NhZ2UsICd3YXJuJyk7XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgIHRoaXMubmVlZHNUaWxlUmVkcmF3ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3luY1Nwcml0ZXMoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdHNDaGFuZ2VkPy4oKTtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnNpbS5nZXRUaWxlKGNvbCwgcm93KTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uSG92ZXJUaWxlPy4odGlsZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN5bmNTcHJpdGVzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zcHJpdGVMYXllcikgcmV0dXJuO1xuXG4gICAgY29uc3QgbmVlZGVkTW91bnRhaW5zID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgY29uc3QgbmVlZGVkQWRhcHRhdGlvbnMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9ST1dTOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuc2ltLnRpbGVzW3JdW2NdO1xuICAgICAgICBjb25zdCBrZXkgPSBgJHtjfSwke3J9YDtcblxuICAgICAgICAvLyBNb3VudGFpbiBvciBWb2xjYW5vIHJhc3RlciBzcHJpdGVcbiAgICAgICAgaWYgKHQuaXNMYW5kICYmICh0LmVsZXZhdGlvbiA+PSAyIHx8IHQuaXNWb2xjYW5vKSkge1xuICAgICAgICAgIG5lZWRlZE1vdW50YWlucy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0ZXhLZXkgPSB0LmlzVm9sY2FubyA/ICd2b2xjYW5vX3BlYWsnIDogJ21vdW50YWluX3BlYWsnO1xuICAgICAgICAgIGxldCBzcHIgPSB0aGlzLm1vdW50YWluU3ByaXRlcy5nZXQoa2V5KTtcbiAgICAgICAgICBpZiAoIXNwcikge1xuICAgICAgICAgICAgc3ByID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4S2V5KS5zZXRPcmlnaW4oMC41LCAwLjU2KTtcbiAgICAgICAgICAgIHRoaXMuc3ByaXRlTGF5ZXIuYWRkKHNwcik7XG4gICAgICAgICAgICB0aGlzLm1vdW50YWluU3ByaXRlcy5zZXQoa2V5LCBzcHIpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc3ByLnRleHR1cmUua2V5ICE9PSB0ZXhLZXkpIHtcbiAgICAgICAgICAgIHNwci5zZXRUZXh0dXJlKHRleEtleSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHNwci5zZXREYXRhKCdlbGV2JywgdC5lbGV2YXRpb24pO1xuICAgICAgICAgIHNwci5zZXREYXRhKCdjb2wnLCBjKTtcbiAgICAgICAgICBzcHIuc2V0RGF0YSgncm93Jywgcik7XG4gICAgICAgICAgc3ByLnNldERlcHRoKHIgKiAyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEFkYXB0YXRpb24gKEhvdXNpbmcgLyBDcm9wKSByYXN0ZXIgc3ByaXRlXG4gICAgICAgIGlmICh0LmlzTGFuZCAmJiB0LmFkYXB0YXRpb24pIHtcbiAgICAgICAgICBuZWVkZWRBZGFwdGF0aW9ucy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0ZXhLZXkgPSB0LmFkYXB0YXRpb247XG4gICAgICAgICAgbGV0IHNwciA9IHRoaXMudGlsZVNwcml0ZXMuZ2V0KGtleSk7XG4gICAgICAgICAgaWYgKCFzcHIpIHtcbiAgICAgICAgICAgIHNwciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHRleEtleSkuc2V0T3JpZ2luKDAuNSwgMC41NCk7XG4gICAgICAgICAgICB0aGlzLnNwcml0ZUxheWVyLmFkZChzcHIpO1xuICAgICAgICAgICAgdGhpcy50aWxlU3ByaXRlcy5zZXQoa2V5LCBzcHIpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc3ByLnRleHR1cmUua2V5ICE9PSB0ZXhLZXkpIHtcbiAgICAgICAgICAgIHNwci5zZXRUZXh0dXJlKHRleEtleSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHNwci5zZXREYXRhKCdjb2wnLCBjKTtcbiAgICAgICAgICBzcHIuc2V0RGF0YSgncm93Jywgcik7XG4gICAgICAgICAgc3ByLnNldERlcHRoKHIgKiAyICsgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZW1vdmUgc3RhbGUgc3ByaXRlc1xuICAgIGZvciAoY29uc3QgW2tleSwgc3ByXSBvZiB0aGlzLm1vdW50YWluU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghbmVlZGVkTW91bnRhaW5zLmhhcyhrZXkpKSB7XG4gICAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMubW91bnRhaW5TcHJpdGVzLmRlbGV0ZShrZXkpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IFtrZXksIHNwcl0gb2YgdGhpcy50aWxlU3ByaXRlcy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghbmVlZGVkQWRhcHRhdGlvbnMuaGFzKGtleSkpIHtcbiAgICAgICAgc3ByLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy50aWxlU3ByaXRlcy5kZWxldGUoa2V5KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlcG9zaXRpb25TcHJpdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25TcHJpdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGJhc2VTY2FsZSA9IHRoaXMudGlsZVcgLyAyNTY7XG4gICAgZm9yIChjb25zdCBzcHIgb2YgdGhpcy5tb3VudGFpblNwcml0ZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGMgPSBzcHIuZ2V0RGF0YSgnY29sJykgYXMgbnVtYmVyO1xuICAgICAgY29uc3QgciA9IHNwci5nZXREYXRhKCdyb3cnKSBhcyBudW1iZXI7XG4gICAgICBjb25zdCBlbGV2ID0gKHNwci5nZXREYXRhKCdlbGV2JykgYXMgbnVtYmVyKSB8fCAyO1xuICAgICAgY29uc3Qgc2NhbGVNdWx0ID0gZWxldiA+PSAzID8gMS4xOCA6IDAuOTY7XG4gICAgICBzcHIuc2V0UG9zaXRpb24oXG4gICAgICAgIHRoaXMubWFwWCArIChjICsgMC41KSAqIHRoaXMudGlsZVcsXG4gICAgICAgIHRoaXMubWFwWSArIChyICsgMC41KSAqIHRoaXMudGlsZUgsXG4gICAgICApO1xuICAgICAgc3ByLnNldFNjYWxlKGJhc2VTY2FsZSAqIHNjYWxlTXVsdCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzcHIgb2YgdGhpcy50aWxlU3ByaXRlcy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgYyA9IHNwci5nZXREYXRhKCdjb2wnKSBhcyBudW1iZXI7XG4gICAgICBjb25zdCByID0gc3ByLmdldERhdGEoJ3JvdycpIGFzIG51bWJlcjtcbiAgICAgIHNwci5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5tYXBYICsgKGMgKyAwLjUpICogdGhpcy50aWxlVyxcbiAgICAgICAgdGhpcy5tYXBZICsgKHIgKyAwLjUpICogdGhpcy50aWxlSCxcbiAgICAgICk7XG4gICAgICBzcHIuc2V0U2NhbGUoYmFzZVNjYWxlICogMC45Mik7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBiYXRoeW1ldHJpYyBkcmlmdCBvbiBvY2VhbiBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMub2NlYW5CZykge1xuICAgICAgdGhpcy5vY2VhbkJnLnRpbGVQb3NpdGlvblggKz0gZHQgKiA0O1xuICAgICAgdGhpcy5vY2VhbkJnLnRpbGVQb3NpdGlvblkgKz0gZHQgKiAxLjI7XG4gICAgfVxuXG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG5cbiAgICBpZiAodGhpcy5uZWVkc1RpbGVSZWRyYXcpIHtcbiAgICAgIHRoaXMuZHJhd1RlcnJhaW5MYXllcigpO1xuICAgICAgdGhpcy5uZWVkc1RpbGVSZWRyYXcgPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUNsb3VkcyhkdCk7XG4gICAgdGhpcy51cGRhdGVFZmZlY3RzKGR0KTtcbiAgICB0aGlzLmRyYXdEeW5hbWljT3ZlcmxheXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RlcnJhaW5MYXllcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5tYXBHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB0dyA9IHRoaXMudGlsZVc7XG4gICAgY29uc3QgdGggPSB0aGlzLnRpbGVIO1xuXG4gICAgLy8gT3V0ZXIgbHVtaW5vdXMgYXRsYXMgZnJhbWVcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4NWNlMWU2LCAwLjM1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHRoaXMubWFwWCAtIDIsIHRoaXMubWFwWSAtIDIsIEdSSURfQ09MUyAqIHR3ICsgNCwgR1JJRF9ST1dTICogdGggKyA0LCA4KTtcblxuICAgIC8vIFN1YnRsZSBncmlkIGhhaXJsaW5lcyBvdmVyIG9jZWFuXG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMDgpO1xuICAgIGZvciAobGV0IGMgPSAxOyBjIDwgR1JJRF9DT0xTOyBjKyspIHtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5tYXBYICsgYyAqIHR3LCB0aGlzLm1hcFksIHRoaXMubWFwWCArIGMgKiB0dywgdGhpcy5tYXBZICsgR1JJRF9ST1dTICogdGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCByID0gMTsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHRoaXMubWFwWCwgdGhpcy5tYXBZICsgciAqIHRoLCB0aGlzLm1hcFggKyBHUklEX0NPTFMgKiB0dywgdGhpcy5tYXBZICsgciAqIHRoKTtcbiAgICB9XG5cbiAgICAvLyBQYXNzIDE6IEdsb3dpbmcgY29udGluZW50YWwgY29hc3RhbCBzaGVsZiBoYWxvIHVuZGVyIGxhbmQgdGlsZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLnNpbS50aWxlc1tyXVtjXTtcbiAgICAgICAgaWYgKCF0LmlzTGFuZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHggPSB0aGlzLm1hcFggKyBjICogdHc7XG4gICAgICAgIGNvbnN0IHkgPSB0aGlzLm1hcFkgKyByICogdGg7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjIyKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoeCAtIDMsIHkgLSAzLCB0dyArIDYsIHRoICsgNiwgNyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGFzcyAyOiBDb2xvci1jb2RlZCBLXHUwMEY2cHBlbiBiaW9tZSBsYW5kbWFzc2VzICsgY3Jpc3AgZWxldmF0aW9uIGNvbnRvdXJzXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5zaW0udGlsZXNbcl1bY107XG4gICAgICAgIGlmICghdC5pc0xhbmQpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCB4ID0gdGhpcy5tYXBYICsgYyAqIHR3O1xuICAgICAgICBjb25zdCB5ID0gdGhpcy5tYXBZICsgciAqIHRoO1xuICAgICAgICBjb25zdCBiRGVmID0gQklPTUVTW3QuYmlvbWVdO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKGJEZWYuY29sb3JJbnQsIDAuOTYpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdCh4ICsgMC41LCB5ICsgMC41LCB0dyAtIDEsIHRoIC0gMSwgNSk7XG5cbiAgICAgICAgLy8gTHVtaW5vdXMgY29udG91ciBoaWdobGlnaHQgcmluZ1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjEsIGJEZWYuY29udG91ckludCwgMC40Mik7XG4gICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeCArIDIsIHkgKyAyLCB0dyAtIDQsIHRoIC0gNCwgNCk7XG5cbiAgICAgICAgLy8gU3VidGxlIHdpbmR3YXJkIG1vaXN0dXJlIHNoZWVuIG9yIHJhaW4gc2hhZG93IGRlc2VydCByaXBwbGVcbiAgICAgICAgaWYgKHQuaXNXaW5kd2FyZCkge1xuICAgICAgICAgIGcubGluZVN0eWxlKDEuMiwgMHg2N2U4ZjksIDAuNSk7XG4gICAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCh4ICsgMy41LCB5ICsgMy41LCB0dyAtIDcsIHRoIC0gNywgMyk7XG4gICAgICAgIH0gZWxzZSBpZiAodC5pc1JhaW5TaGFkb3cpIHtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjEsIDB4ZmRlNjhhLCAwLjQyKTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHggKyA1LCB5ICsgdGggKiAwLjY1LCB4ICsgdHcgLSA1LCB5ICsgdGggKiAwLjY1KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2xvdWRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwTXVsdCA9IHRoaXMuc2ltLnBhdXNlZCA/IDAuMTUgOiAxO1xuICAgIGZvciAoY29uc3QgY2wgb2YgdGhpcy5jbG91ZHMpIHtcbiAgICAgIGNvbnN0IGNvbElkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEdSSURfQ09MUyAtIDEsIE1hdGguZmxvb3IoY2wueCkpKTtcbiAgICAgIGNvbnN0IHJvd0lkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEdSSURfUk9XUyAtIDEsIE1hdGguZmxvb3IoY2wueSkpKTtcbiAgICAgIGNvbnN0IGRpciA9IHRoaXMuc2ltLmdldEVmZmVjdGl2ZVdpbmREaXIocm93SWR4LCBjb2xJZHgpO1xuICAgICAgY2wueCArPSBkaXIgKiBjbC5zcGVlZCAqIGR0ICogc3RlcE11bHQ7XG4gICAgICBpZiAoY2wueCA8IDApIGNsLnggKz0gR1JJRF9DT0xTO1xuICAgICAgaWYgKGNsLnggPj0gR1JJRF9DT0xTKSBjbC54IC09IEdSSURfQ09MUztcblxuICAgICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdldFRpbGUoY29sSWR4LCByb3dJZHgpO1xuICAgICAgaWYgKHRpbGUpIHtcbiAgICAgICAgY2wubW9pc3R1cmUgPSB0aWxlLm1vaXN0dXJlO1xuICAgICAgICBjbC5yYWluaW5nID0gdGlsZS5pc0xhbmQgJiYgKHRpbGUuaXNXaW5kd2FyZCB8fCB0aWxlLnJhaW5NbSA+IDE0MDApO1xuICAgICAgICAvLyBDbG91ZHMgdGhpbiBvdXQgZHJhbWF0aWNhbGx5IGluIGFyaWQgcmFpbiBzaGFkb3dzIVxuICAgICAgICBjb25zdCB0YXJnZXRBbHBoYSA9IHRpbGUuaXNSYWluU2hhZG93ID8gMC4xMiA6IHRpbGUuaXNXaW5kd2FyZCA/IDAuNzIgOiAwLjQ0O1xuICAgICAgICBjbC5hbHBoYSArPSAodGFyZ2V0QWxwaGEgLSBjbC5hbHBoYSkgKiBNYXRoLm1pbigxLCBkdCAqIDMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRWZmZWN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gU3BhcmtsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtsZXNbaV07XG4gICAgICBzLmxpZmUgKz0gZHQ7XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFZvbGNhbmljIGFzaCBwbHVtZSBwYXJ0aWNsZXNcbiAgICBpZiAodGhpcy5zaW0udm9sY2Fuby5hY3RpdmUgJiYgIXRoaXMuc2ltLnBhdXNlZCkge1xuICAgICAgY29uc3QgdnggPSB0aGlzLm1hcFggKyAodGhpcy5zaW0udm9sY2Fuby5jb2wgKyAwLjUpICogdGhpcy50aWxlVztcbiAgICAgIGNvbnN0IHZ5ID0gdGhpcy5tYXBZICsgKHRoaXMuc2ltLnZvbGNhbm8ucm93ICsgMC41KSAqIHRoaXMudGlsZUg7XG4gICAgICBpZiAodGhpcy5hc2hQYXJ0aWNsZXMubGVuZ3RoIDwgNzAgJiYgTWF0aC5yYW5kb20oKSA8IDAuNzUpIHtcbiAgICAgICAgY29uc3Qgd2luZERpciA9IHRoaXMuc2ltLmdldFdpbmRCYW5kRm9yUm93KHRoaXMuc2ltLnZvbGNhbm8ucm93KS5kaXI7XG4gICAgICAgIHRoaXMuYXNoUGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIHg6IHZ4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogdGhpcy50aWxlVyAqIDAuNCxcbiAgICAgICAgICB5OiB2eSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHRoaXMudGlsZUggKiAwLjQsXG4gICAgICAgICAgdng6IHdpbmREaXIgKiAoMjAgKyBNYXRoLnJhbmRvbSgpICogNDIpICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjQsXG4gICAgICAgICAgdnk6IC0xNCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMyLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMS42ICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgICByYWRpdXM6IHRoaXMudGlsZVcgKiAoMC4zMiArIE1hdGgucmFuZG9tKCkgKiAwLjQ1KSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYXNoUGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5hc2hQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAucmFkaXVzICs9IGR0ICogNztcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuYXNoUGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEeW5hbWljT3ZlcmxheXMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMub3ZlcmxheUdyYXBoaWNzO1xuICAgIGNvbnN0IGZ4ID0gdGhpcy5meEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBmeC5jbGVhcigpO1xuXG4gICAgY29uc3QgdHcgPSB0aGlzLnRpbGVXO1xuICAgIGNvbnN0IHRoID0gdGhpcy50aWxlSDtcbiAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA0LjIpO1xuXG4gICAgLy8gMS4gTGF0aXR1ZGUgYmFuZCBndWlkZSBsaW5lcyAoRXF1YXRvciBlbXBoYXNpemVkIGluIGdvbGQpXG4gICAgY29uc3QgZ3VpZGVSb3dzID0gWzIsIDUsIDgsIDExLCAxNF07XG4gICAgZm9yIChjb25zdCByIG9mIGd1aWRlUm93cykge1xuICAgICAgY29uc3QgeSA9IHRoaXMubWFwWSArIHIgKiB0aDtcbiAgICAgIGNvbnN0IGlzRXEgPSByID09PSA4O1xuICAgICAgZy5saW5lU3R5bGUoaXNFcSA/IDEuNSA6IDEsIGlzRXEgPyAweGY1Yzk2OSA6IDB4N2RkM2ZjLCBpc0VxID8gMC40NSA6IDAuMTgpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0aGlzLm1hcFgsIHksIHRoaXMubWFwWCArIEdSSURfQ09MUyAqIHR3LCB5KTtcbiAgICB9XG5cbiAgICAvLyAyLiBQcmV2YWlsaW5nIHdpbmQgZGlyZWN0aW9uIGFycm93cyBwZXIgbGF0aXR1ZGUgYmFuZFxuICAgIGZvciAoY29uc3QgYmFuZCBvZiB0aGlzLnNpbS53aW5kQmFuZHMpIHtcbiAgICAgIGNvbnN0IG1pZFJvdyA9IChiYW5kLnN0YXJ0Um93ICsgYmFuZC5lbmRSb3cgKyAxKSAqIDAuNTtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLm1hcFkgKyBtaWRSb3cgKiB0aDtcbiAgICAgIGNvbnN0IGRpciA9IGJhbmQuZGlyO1xuICAgICAgY29uc3QgZHJpZnQgPSAoKHRoaXMuYW5pbVRpbWUgKiAxOCkgJSAodHcgKiA0KSkgKiBkaXI7XG4gICAgICBnLmxpbmVTdHlsZSgxLjQsIDB4YmFlNmZkLCAwLjM0KTtcbiAgICAgIGZvciAobGV0IGMgPSAyOyBjIDwgR1JJRF9DT0xTIC0gMTsgYyArPSA1KSB7XG4gICAgICAgIGNvbnN0IHggPSB0aGlzLm1hcFggKyBjICogdHcgKyBkcmlmdCAqIDAuMjU7XG4gICAgICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KDgsIHR3ICogMC40Mik7XG4gICAgICAgIGNvbnN0IHgwID0geCAtIChsZW4gKiAwLjUpICogZGlyO1xuICAgICAgICBjb25zdCB4MSA9IHggKyAobGVuICogMC41KSAqIGRpcjtcbiAgICAgICAgZy5saW5lQmV0d2Vlbih4MCwgeSwgeDEsIHkpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHgxLCB5LCB4MSAtIDQgKiBkaXIsIHkgLSAzLjUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHgxLCB5LCB4MSAtIDQgKiBkaXIsIHkgKyAzLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEdsb3dpbmcgV2FybSAmIENvbGQgT2NlYW4gQ3VycmVudCBSaWJib25zIChjb25uZWN0ZWQgc3RyZWFtICsgYW5pbWF0ZWQgY2hldnJvbnMpXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5zaW0udGlsZXNbcl1bY107XG4gICAgICAgIGlmICh0LmlzTGFuZCB8fCB0LmN1cnJlbnQgPT09ICdub25lJykgY29udGludWU7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5tYXBYICsgKGMgKyAwLjUpICogdHc7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5tYXBZICsgKHIgKyAwLjUpICogdGg7XG4gICAgICAgIGNvbnN0IGlzV2FybSA9IHQuY3VycmVudCA9PT0gJ3dhcm0nO1xuICAgICAgICBjb25zdCBjb2xvciA9IGlzV2FybSA/IDB4ZmY3YjU0IDogMHgzOGJkZjg7XG4gICAgICAgIGNvbnN0IGNvcmVDb2xvciA9IGlzV2FybSA/IDB4ZmRlNjhhIDogMHhlMGYyZmU7XG5cbiAgICAgICAgLy8gQ29ubmVjdCByaWJib24gc21vb3RobHkgdG8gcmlnaHQsIGRvd24sIGFuZCBkaWFnb25hbCBuZWlnaGJvcnMgb2Ygc2FtZSBjdXJyZW50IHR5cGVcbiAgICAgICAgY29uc3QgbmVpZ2hib3JzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtbMSwgMF0sIFswLCAxXSwgWzEsIDFdLCBbLTEsIDFdXTtcbiAgICAgICAgZm9yIChjb25zdCBbZGMsIGRyXSBvZiBuZWlnaGJvcnMpIHtcbiAgICAgICAgICBjb25zdCBuID0gdGhpcy5zaW0uZ2V0VGlsZShjICsgZGMsIHIgKyBkcik7XG4gICAgICAgICAgaWYgKG4gJiYgIW4uaXNMYW5kICYmIG4uY3VycmVudCA9PT0gdC5jdXJyZW50KSB7XG4gICAgICAgICAgICBjb25zdCBueCA9IHRoaXMubWFwWCArIChuLmNvbCArIDAuNSkgKiB0dztcbiAgICAgICAgICAgIGNvbnN0IG55ID0gdGhpcy5tYXBZICsgKG4ucm93ICsgMC41KSAqIHRoO1xuICAgICAgICAgICAgZy5saW5lU3R5bGUodHcgKiAwLjQ0LCBjb2xvciwgMC4yNiArIHB1bHNlICogMC4xKTtcbiAgICAgICAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5LCBueCwgbnkpO1xuICAgICAgICAgICAgZy5saW5lU3R5bGUoMi4yLCBjb3JlQ29sb3IsIDAuNTUpO1xuICAgICAgICAgICAgZy5saW5lQmV0d2VlbihjeCwgY3ksIG54LCBueSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gU29mdCBnbG93aW5nIHJpYmJvbiBub2RlIGF1cmFcbiAgICAgICAgZy5maWxsU3R5bGUoY29sb3IsIDAuMjggKyBwdWxzZSAqIDAuMTQpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCB0dyAqIDAuNDIpO1xuXG4gICAgICAgIC8vIEFuaW1hdGVkIGZsb3cgY2hldnJvbiBpbnNpZGUgY3VycmVudCB0aWxlXG4gICAgICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNCArIGMgKiAwLjcgKyByICogMC41KSAqIDIuNTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgY29yZUNvbG9yLCAwLjg1KTtcbiAgICAgICAgZy5saW5lQmV0d2VlbihjeCAtIHR3ICogMC4yLCBjeSArIHdhdmUsIGN4ICsgdHcgKiAwLjE2LCBjeSArIHdhdmUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGN4ICsgdHcgKiAwLjE2LCBjeSArIHdhdmUsIGN4ICsgdHcgKiAwLjA0LCBjeSArIHdhdmUgLSAzLjUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGN4ICsgdHcgKiAwLjE2LCBjeSArIHdhdmUsIGN4ICsgdHcgKiAwLjA0LCBjeSArIHdhdmUgKyAzLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEFkYXB0YXRpb24gU3RhdHVzIFJpbmdzIChUaHJpdmluZyBFbWVyYWxkIC8gU3RyZXNzZWQgQW1iZXIpXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1JPV1M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0NPTFM7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy5zaW0udGlsZXNbcl1bY107XG4gICAgICAgIGlmICghdC5pc0xhbmQgfHwgIXQuYWRhcHRhdGlvbikgY29udGludWU7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5tYXBYICsgKGMgKyAwLjUpICogdHc7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5tYXBZICsgKHIgKyAwLjUpICogdGg7XG5cbiAgICAgICAgaWYgKHQuYWRhcHRhdGlvblN0YXR1cyA9PT0gJ3Rocml2aW5nJykge1xuICAgICAgICAgIGcubGluZVN0eWxlKDIsIDB4NGFkZTgwLCAwLjU1ICsgcHVsc2UgKiAwLjM1KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIHR3ICogMC40NCk7XG4gICAgICAgIH0gZWxzZSBpZiAodC5hZGFwdGF0aW9uU3RhdHVzID09PSAnY29tcGF0aWJsZScpIHtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLjYsIDB4N2RkM2ZjLCAwLjYpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgdHcgKiAwLjQyKTtcbiAgICAgICAgfSBlbHNlIGlmICh0LmFkYXB0YXRpb25TdGF0dXMgPT09ICdzdHJlc3NlZCcpIHtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLjIsIDB4ZmJiZjI0LCAwLjQ1ICsgcHVsc2UgKiAwLjUpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgdHcgKiAwLjQ1KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEFuaW1hdGVkIE1vaXN0dXJlIENsb3VkcyAmIE9yb2dyYXBoaWMgUmFpbiBTdHJlYWtzXG4gICAgZm9yIChjb25zdCBjbCBvZiB0aGlzLmNsb3Vkcykge1xuICAgICAgY29uc3QgcHggPSB0aGlzLm1hcFggKyBjbC54ICogdHc7XG4gICAgICBjb25zdCBweSA9IHRoaXMubWFwWSArIGNsLnkgKiB0aDtcbiAgICAgIGNvbnN0IHJhZCA9IHR3ICogMC4yOCAqIGNsLnNjYWxlO1xuICAgICAgY29uc3QgY2xvdWRDb2xvciA9IGNsLnJhaW5pbmcgPyAweGJhZTZmZCA6IDB4ZjBmOWZmO1xuXG4gICAgICBmeC5maWxsU3R5bGUoY2xvdWRDb2xvciwgY2wuYWxwaGEpO1xuICAgICAgZnguZmlsbENpcmNsZShweCAtIHJhZCAqIDAuNTUsIHB5LCByYWQgKiAwLjc4KTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUocHggKyByYWQgKiAwLjQ1LCBweSArIDEsIHJhZCAqIDAuNzIpO1xuICAgICAgZnguZmlsbENpcmNsZShweCwgcHkgLSByYWQgKiAwLjMyLCByYWQgKiAwLjg1KTtcblxuICAgICAgaWYgKGNsLnJhaW5pbmcpIHtcbiAgICAgICAgZngubGluZVN0eWxlKDEuMiwgMHgzOGJkZjgsIDAuNzIpO1xuICAgICAgICBjb25zdCBkcm9wT2Zmc2V0ID0gKHRoaXMuYW5pbVRpbWUgKiAyOCkgJSA4O1xuICAgICAgICBmeC5saW5lQmV0d2VlbihweCAtIDQsIHB5ICsgcmFkICogMC40ICsgZHJvcE9mZnNldCAqIDAuNCwgcHggLSA2LCBweSArIHJhZCAqIDAuOSArIGRyb3BPZmZzZXQgKiAwLjQpO1xuICAgICAgICBmeC5saW5lQmV0d2VlbihweCArIDMsIHB5ICsgcmFkICogMC41ICsgZHJvcE9mZnNldCAqIDAuNSwgcHggKyAxLCBweSArIHJhZCAqIDEuMCArIGRyb3BPZmZzZXQgKiAwLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDYuIFZvbGNhbmljIEFzaCBQbHVtZSAmIENvb2xpbmcgQXVyYVxuICAgIGlmICh0aGlzLnNpbS52b2xjYW5vLmFjdGl2ZSkge1xuICAgICAgY29uc3QgdnggPSB0aGlzLm1hcFggKyAodGhpcy5zaW0udm9sY2Fuby5jb2wgKyAwLjUpICogdHc7XG4gICAgICBjb25zdCB2eSA9IHRoaXMubWFwWSArICh0aGlzLnNpbS52b2xjYW5vLnJvdyArIDAuNSkgKiB0aDtcbiAgICAgIGNvbnN0IGF1cmFSYWQgPSB0aGlzLnNpbS52b2xjYW5vLnBsdW1lUmFkaXVzICogdHcgKiAwLjg1O1xuICAgICAgZnguZmlsbFN0eWxlKDB4MWUyOTNiLCAwLjIyKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUodngsIHZ5LCBhdXJhUmFkKTtcbiAgICAgIGZ4LmxpbmVTdHlsZSgyLCAweGZmN2I1NCwgMC40NSArIHB1bHNlICogMC40KTtcbiAgICAgIGZ4LnN0cm9rZUNpcmNsZSh2eCwgdnksIHR3ICogKDAuNjUgKyBwdWxzZSAqIDAuMjUpKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5hc2hQYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gKDEgLSBwLmxpZmUgLyBwLm1heExpZmUpICogMC40ODtcbiAgICAgIGZ4LmZpbGxTdHlsZSgweDQ3NTU2OSwgYWxwaGEpO1xuICAgICAgZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIDcuIFNwYXJrbGUgRm9saWFnZSBQYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgZnguZmlsbFN0eWxlKHMuY29sb3IsIGFscGhhKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUocy54LCBzLnksIHMucmFkaXVzICogKDAuNiArIGFscGhhICogMC41KSk7XG4gICAgfVxuXG4gICAgLy8gOC4gSG92ZXJlZCBUaWxlIEdvbGQgQ2FydG9ncmFwaGljIFJldGljbGVcbiAgICBpZiAoIXRoaXMuaXNUaXRsZVNjcmVlbiAmJiB0aGlzLmhvdmVyZWRDb2wgPj0gMCAmJiB0aGlzLmhvdmVyZWRSb3cgPj0gMCkge1xuICAgICAgY29uc3QgaHggPSB0aGlzLm1hcFggKyB0aGlzLmhvdmVyZWRDb2wgKiB0dztcbiAgICAgIGNvbnN0IGh5ID0gdGhpcy5tYXBZICsgdGhpcy5ob3ZlcmVkUm93ICogdGg7XG4gICAgICBmeC5saW5lU3R5bGUoMiwgMHhmNWM5NjksIDAuOTUpO1xuICAgICAgZnguc3Ryb2tlUm91bmRlZFJlY3QoaHggKyAxLCBoeSArIDEsIHR3IC0gMiwgdGggLSAyLCA1KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBZGFwdGF0aW9uRGVmaW5pdGlvbiwgQWRhcHRhdGlvbklkLCBCaW9tZURlZmluaXRpb24sIEJpb21lSWQsIEdvYWxJdGVtLCBQcmVzZXRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQklPTUVTOiBSZWNvcmQ8QmlvbWVJZCwgQmlvbWVEZWZpbml0aW9uPiA9IHtcbiAgb2NlYW46IHtcbiAgICBpZDogJ29jZWFuJyxcbiAgICBjb2RlOiAnT0NOJyxcbiAgICBuYW1lOiAnRGVlcCBPY2VhbicsXG4gICAgY29sb3JIZXg6ICcjMGEyMjQ0JyxcbiAgICBjb2xvckludDogMHgwYTIyNDQsXG4gICAgY29udG91ckludDogMHgxNjQyNmUsXG4gICAgZGVzY3JpcHRpb246ICdIZWF0IHJlc2Vydm9pciAmIG1vaXN0dXJlIHNvdXJjZSBmZWVkaW5nIHByZXZhaWxpbmcgd2luZHMuJyxcbiAgICB0ZW1wSGludDogJ1ZhcmllcyBieSBsYXRpdHVkZScsXG4gICAgcmFpbkhpbnQ6ICdNb2lzdHVyZSBzb3VyY2UnLFxuICB9LFxuICByYWluZm9yZXN0OiB7XG4gICAgaWQ6ICdyYWluZm9yZXN0JyxcbiAgICBjb2RlOiAnQWYnLFxuICAgIG5hbWU6ICdUcm9waWNhbCBSYWluZm9yZXN0JyxcbiAgICBjb2xvckhleDogJyMxNTgwM2QnLFxuICAgIGNvbG9ySW50OiAweDE1ODAzZCxcbiAgICBjb250b3VySW50OiAweDRhZGU4MCxcbiAgICBkZXNjcmlwdGlvbjogJ0hvdCwgaHVtaWQgZXF1YXRvcmlhbCAmIHdpbmR3YXJkIHRyb3BpY2FsIHpvbmVzIHdpdGggbHVzaCBjYW5vcHkuJyxcbiAgICB0ZW1wSGludDogJ1x1MjI2NSAyMlx1MDBCMEMnLFxuICAgIHJhaW5IaW50OiAnXHUyMjY1IDE3MDAgbW0veXInLFxuICB9LFxuICBzYXZhbm5hOiB7XG4gICAgaWQ6ICdzYXZhbm5hJyxcbiAgICBjb2RlOiAnQXcnLFxuICAgIG5hbWU6ICdUcm9waWNhbCBTYXZhbm5hJyxcbiAgICBjb2xvckhleDogJyM4NGE5MmMnLFxuICAgIGNvbG9ySW50OiAweDg0YTkyYyxcbiAgICBjb250b3VySW50OiAweGQ5Zjk5ZCxcbiAgICBkZXNjcmlwdGlvbjogJ1dhcm0gdHJvcGljYWwgZ3Jhc3NsYW5kcyB3aXRoIGRpc3RpbmN0IHdldCBhbmQgZHJ5IHNlYXNvbnMuJyxcbiAgICB0ZW1wSGludDogJ1x1MjI2NSAyMFx1MDBCMEMnLFxuICAgIHJhaW5IaW50OiAnNjUwXHUyMDEzMTcwMCBtbS95cicsXG4gIH0sXG4gIGRlc2VydDoge1xuICAgIGlkOiAnZGVzZXJ0JyxcbiAgICBjb2RlOiAnQldoJyxcbiAgICBuYW1lOiAnQXJpZCBEZXNlcnQnLFxuICAgIGNvbG9ySGV4OiAnI2Q5OTEzYicsXG4gICAgY29sb3JJbnQ6IDB4ZDk5MTNiLFxuICAgIGNvbnRvdXJJbnQ6IDB4ZmRlNjhhLFxuICAgIGRlc2NyaXB0aW9uOiAnU3VuLWJha2VkIGRyeWxhbmRzIG9mdGVuIGZvcm1lZCBpbiBsZWV3YXJkIHJhaW4gc2hhZG93cyBvciBjb2xkLWN1cnJlbnQgY29hc3RzLicsXG4gICAgdGVtcEhpbnQ6ICdXYXJtIHRvIEhvdCcsXG4gICAgcmFpbkhpbnQ6ICc8IDU1MCBtbS95cicsXG4gIH0sXG4gIG1lZGl0ZXJyYW5lYW46IHtcbiAgICBpZDogJ21lZGl0ZXJyYW5lYW4nLFxuICAgIGNvZGU6ICdDc2EnLFxuICAgIG5hbWU6ICdNZWRpdGVycmFuZWFuIENvYXN0JyxcbiAgICBjb2xvckhleDogJyNiNDc4M2MnLFxuICAgIGNvbG9ySW50OiAweGI0NzgzYyxcbiAgICBjb250b3VySW50OiAweGZlZDdhYSxcbiAgICBkZXNjcmlwdGlvbjogJ01pbGQgY29hc3RhbCBjbGltYXRlIHdpdGggc3VubnkgZHJ5IHN1bW1lcnMgYW5kIGdlbnRsZSByYWlueSB3aW50ZXJzLicsXG4gICAgdGVtcEhpbnQ6ICcxM1x1MjAxMzIzXHUwMEIwQycsXG4gICAgcmFpbkhpbnQ6ICc1NTBcdTIwMTMxMDUwIG1tL3lyJyxcbiAgfSxcbiAgdGVtcGVyYXRlOiB7XG4gICAgaWQ6ICd0ZW1wZXJhdGUnLFxuICAgIGNvZGU6ICdDZmInLFxuICAgIG5hbWU6ICdUZW1wZXJhdGUgRm9yZXN0JyxcbiAgICBjb2xvckhleDogJyMyZjhmNjMnLFxuICAgIGNvbG9ySW50OiAweDJmOGY2MyxcbiAgICBjb250b3VySW50OiAweDg2ZWZhYyxcbiAgICBkZXNjcmlwdGlvbjogJ01pbGQgZm91ci1zZWFzb24gYnJvYWRsZWFmIHdvb2RsYW5kcyBudXJ0dXJlZCBieSBtb2lzdCBXZXN0ZXJsaWVzLicsXG4gICAgdGVtcEhpbnQ6ICc4XHUyMDEzMjFcdTAwQjBDJyxcbiAgICByYWluSGludDogJ1x1MjI2NSA5NTAgbW0veXInLFxuICB9LFxuICBib3JlYWw6IHtcbiAgICBpZDogJ2JvcmVhbCcsXG4gICAgY29kZTogJ0RmYycsXG4gICAgbmFtZTogJ0JvcmVhbCBUYWlnYScsXG4gICAgY29sb3JIZXg6ICcjMmI2YjY4JyxcbiAgICBjb2xvckludDogMHgyYjZiNjgsXG4gICAgY29udG91ckludDogMHg5OWY2ZTQsXG4gICAgZGVzY3JpcHRpb246ICdTdWJhcmN0aWMgZXZlcmdyZWVuIGNvbmlmZXIgZm9yZXN0cyBlbmR1cmluZyBsb25nIHNub3d5IHdpbnRlcnMuJyxcbiAgICB0ZW1wSGludDogJzBcdTIwMTM4XHUwMEIwQycsXG4gICAgcmFpbkhpbnQ6ICczNTBcdTIwMTMxNDAwIG1tL3lyJyxcbiAgfSxcbiAgdHVuZHJhOiB7XG4gICAgaWQ6ICd0dW5kcmEnLFxuICAgIGNvZGU6ICdFVCcsXG4gICAgbmFtZTogJ1BvbGFyIFR1bmRyYScsXG4gICAgY29sb3JIZXg6ICcjNmM4ZWE0JyxcbiAgICBjb2xvckludDogMHg2YzhlYTQsXG4gICAgY29udG91ckludDogMHhjYmU0ZjUsXG4gICAgZGVzY3JpcHRpb246ICdUcmVlbGVzcyBmcm96ZW4gcGxhaW5zIHdpdGggcGVybWFmcm9zdCBhbmQgaGFyZHkgbW9zc2VzLicsXG4gICAgdGVtcEhpbnQ6ICctNlx1MjAxMzBcdTAwQjBDJyxcbiAgICByYWluSGludDogJ0xvdyBzbm93ZmFsbCcsXG4gIH0sXG4gIGFscGluZToge1xuICAgIGlkOiAnYWxwaW5lJyxcbiAgICBjb2RlOiAnRUYnLFxuICAgIG5hbWU6ICdBbHBpbmUgJiBJY2UgQ2FwJyxcbiAgICBjb2xvckhleDogJyNkOWVjZjcnLFxuICAgIGNvbG9ySW50OiAweGQ5ZWNmNyxcbiAgICBjb250b3VySW50OiAweGZmZmZmZixcbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2gtYWx0aXR1ZGUgc25vdy1jYXBwZWQgcGVha3Mgb3IgcG9sYXIgZ2xhY2llcnMgd2hlcmUgZWxldmF0aW9uIGNvb2xzIGFpci4nLFxuICAgIHRlbXBIaW50OiAnPCAtNFx1MDBCMEMgLyBIaWdoIFBlYWsnLFxuICAgIHJhaW5IaW50OiAnR2xhY2lhbCBzbm93JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBMQU5EX0JJT01FX09SREVSOiBCaW9tZUlkW10gPSBbXG4gICdyYWluZm9yZXN0JyxcbiAgJ3NhdmFubmEnLFxuICAnZGVzZXJ0JyxcbiAgJ21lZGl0ZXJyYW5lYW4nLFxuICAndGVtcGVyYXRlJyxcbiAgJ2JvcmVhbCcsXG4gICd0dW5kcmEnLFxuICAnYWxwaW5lJyxcbl07XG5cbmV4cG9ydCBjb25zdCBBREFQVEFUSU9OUzogUmVjb3JkPEFkYXB0YXRpb25JZCwgQWRhcHRhdGlvbkRlZmluaXRpb24+ID0ge1xuICBob3VzZV9zdGlsdDoge1xuICAgIGlkOiAnaG91c2Vfc3RpbHQnLFxuICAgIGtpbmQ6ICdob3VzaW5nJyxcbiAgICBuYW1lOiAnU3RpbHQgSG91c2UnLFxuICAgIHNob3J0TmFtZTogJ1N0aWx0IEhvdXNlJyxcbiAgICBzcHJpdGVLZXk6ICdob3VzZV9zdGlsdCcsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2hvdXNlX3N0aWx0LnBuZycsXG4gICAgaWRlYWxCaW9tZXM6IFsncmFpbmZvcmVzdCddLFxuICAgIGNvbXBhdGlibGVCaW9tZXM6IFsnc2F2YW5uYScsICd0ZW1wZXJhdGUnXSxcbiAgICB3aHlJdFdvcmtzOiAnRWxldmF0ZWQgc3RpbHRzIHN0YXkgZHJ5IGFib3ZlIG1vbnNvb24gZmxvb2RzIGFuZCBjYXRjaCBjb29saW5nIGJyZWV6ZXMuJyxcbiAgICBtaXNtYXRjaEhpbnQ6ICdTdGlsdCBIb3VzZXMgYXJlIGJ1aWx0IGZvciB3ZXQgVHJvcGljYWwgUmFpbmZvcmVzdHNcdTIwMTR0cnkgcGxhY2luZyBvbiBhIGh1bWlkIHdpbmR3YXJkIHNsb3BlIScsXG4gIH0sXG4gIGhvdXNlX2Fkb2JlOiB7XG4gICAgaWQ6ICdob3VzZV9hZG9iZScsXG4gICAga2luZDogJ2hvdXNpbmcnLFxuICAgIG5hbWU6ICdBZG9iZSBIb21lJyxcbiAgICBzaG9ydE5hbWU6ICdBZG9iZSBIb21lJyxcbiAgICBzcHJpdGVLZXk6ICdob3VzZV9hZG9iZScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2hvdXNlX2Fkb2JlLnBuZycsXG4gICAgaWRlYWxCaW9tZXM6IFsnZGVzZXJ0JywgJ3NhdmFubmEnXSxcbiAgICBjb21wYXRpYmxlQmlvbWVzOiBbJ21lZGl0ZXJyYW5lYW4nXSxcbiAgICB3aHlJdFdvcmtzOiAnVGhpY2sgZWFydGhlbiBjbGF5IHdhbGxzIGFic29yYiBzY29yY2hpbmcgbWlkZGF5IGhlYXQgYW5kIGtlZXAgaW50ZXJpb3JzIGNvb2wuJyxcbiAgICBtaXNtYXRjaEhpbnQ6ICdBZG9iZSBjbGF5IGVyb2RlcyBpbiBoZWF2eSByYWluIG9yIGZyZWV6ZXMgaW4gcG9sYXIgY29sZFx1MjAxNHBsYWNlIGluIEFyaWQgRGVzZXJ0cyBvciBTYXZhbm5hcyEnLFxuICB9LFxuICBob3VzZV92aWxsYToge1xuICAgIGlkOiAnaG91c2VfdmlsbGEnLFxuICAgIGtpbmQ6ICdob3VzaW5nJyxcbiAgICBuYW1lOiAnU3RvbmUgVmlsbGEnLFxuICAgIHNob3J0TmFtZTogJ1N0b25lIFZpbGxhJyxcbiAgICBzcHJpdGVLZXk6ICdob3VzZV92aWxsYScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2hvdXNlX3ZpbGxhLnBuZycsXG4gICAgaWRlYWxCaW9tZXM6IFsnbWVkaXRlcnJhbmVhbicsICd0ZW1wZXJhdGUnXSxcbiAgICBjb21wYXRpYmxlQmlvbWVzOiBbJ3NhdmFubmEnXSxcbiAgICB3aHlJdFdvcmtzOiAnV2hpdGV3YXNoZWQgc3RvbmUgd2FsbHMgYW5kIHRlcnJhY290dGEgcm9vZnMgcmVmbGVjdCBzdW4gd2hpbGUgc2hlbHRlcmluZyB3aW50ZXIgcmFpbi4nLFxuICAgIG1pc21hdGNoSGludDogJ1N0b25lIFZpbGxhcyB0aHJpdmUgaW4gbWlsZCBNZWRpdGVycmFuZWFuIGNvYXN0cyBvciBUZW1wZXJhdGUgRm9yZXN0cyEnLFxuICB9LFxuICBob3VzZV9kb21lOiB7XG4gICAgaWQ6ICdob3VzZV9kb21lJyxcbiAgICBraW5kOiAnaG91c2luZycsXG4gICAgbmFtZTogJ1R1bmRyYSBEb21lJyxcbiAgICBzaG9ydE5hbWU6ICdUdW5kcmEgRG9tZScsXG4gICAgc3ByaXRlS2V5OiAnaG91c2VfZG9tZScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2hvdXNlX2RvbWUucG5nJyxcbiAgICBpZGVhbEJpb21lczogWyd0dW5kcmEnLCAnYm9yZWFsJywgJ2FscGluZSddLFxuICAgIGNvbXBhdGlibGVCaW9tZXM6IFsndGVtcGVyYXRlJ10sXG4gICAgd2h5SXRXb3JrczogJ0luc3VsYXRlZCBnZW9kZXNpYyB0aW1iZXItYW5kLWljZSBkb21lcyB0cmFwIHdhcm10aCBhbmQgc2hlZCBoZWF2eSBzbm93LicsXG4gICAgbWlzbWF0Y2hIaW50OiAnVHVuZHJhIERvbWVzIG92ZXJoZWF0IGluIHdhcm0gbGF0aXR1ZGVzXHUyMDE0cGxhY2UgaW4gUG9sYXIgVHVuZHJhLCBCb3JlYWwgVGFpZ2EsIG9yIEFscGluZSB6b25lcyEnLFxuICB9LFxuICBjcm9wX3JpY2U6IHtcbiAgICBpZDogJ2Nyb3BfcmljZScsXG4gICAga2luZDogJ2Nyb3AnLFxuICAgIG5hbWU6ICdSaWNlICYgQ2FjYW8nLFxuICAgIHNob3J0TmFtZTogJ1JpY2UgJiBDYWNhbycsXG4gICAgc3ByaXRlS2V5OiAnY3JvcF9yaWNlJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY3JvcF9yaWNlLnBuZycsXG4gICAgaWRlYWxCaW9tZXM6IFsncmFpbmZvcmVzdCddLFxuICAgIGNvbXBhdGlibGVCaW9tZXM6IFsnc2F2YW5uYScsICd0ZW1wZXJhdGUnXSxcbiAgICB3aHlJdFdvcmtzOiAnQWJ1bmRhbnQgdHJvcGljYWwgcmFpbmZhbGwgZmxvb2RzIHRlcnJhY2VkIHBhZGRpZXMgYW5kIG5vdXJpc2hlcyBjYWNhbyBwb2RzLicsXG4gICAgbWlzbWF0Y2hIaW50OiAnVG9vIGRyeSBvciBjb2xkIGZvciBSaWNlICYgQ2FjYW9cdTIwMTRtb3ZlIHRvIGEgaHVtaWQgVHJvcGljYWwgUmFpbmZvcmVzdCBvciB3aW5kd2FyZCBzbG9wZSEnLFxuICB9LFxuICBjcm9wX2RhdGVzOiB7XG4gICAgaWQ6ICdjcm9wX2RhdGVzJyxcbiAgICBraW5kOiAnY3JvcCcsXG4gICAgbmFtZTogJ0RhdGUgUGFsbXMgJiBBZ2F2ZScsXG4gICAgc2hvcnROYW1lOiAnRGF0ZSBQYWxtcycsXG4gICAgc3ByaXRlS2V5OiAnY3JvcF9kYXRlcycsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2Nyb3BfZGF0ZXMucG5nJyxcbiAgICBpZGVhbEJpb21lczogWydkZXNlcnQnLCAnc2F2YW5uYSddLFxuICAgIGNvbXBhdGlibGVCaW9tZXM6IFsnbWVkaXRlcnJhbmVhbiddLFxuICAgIHdoeUl0V29ya3M6ICdEZWVwIHJvb3RzIGFuZCB3YXh5IGxlYXZlcyBzdG9yZSB3YXRlciBpbiBzY29yY2hpbmcgYXJpZCByYWluLXNoYWRvdyBjbGltYXRlcy4nLFxuICAgIG1pc21hdGNoSGludDogJ0RhdGUgUGFsbXMgbmVlZCBzdW5ueSBBcmlkIERlc2VydHMgb3IgU2F2YW5uYXNcdTIwMTR0b28gd2V0IG9yIGNvbGQgaGVyZSEnLFxuICB9LFxuICBjcm9wX29saXZlczoge1xuICAgIGlkOiAnY3JvcF9vbGl2ZXMnLFxuICAgIGtpbmQ6ICdjcm9wJyxcbiAgICBuYW1lOiAnT2xpdmVzICYgR3JhcGVzJyxcbiAgICBzaG9ydE5hbWU6ICdPbGl2ZXMgJiBHcmFwZXMnLFxuICAgIHNwcml0ZUtleTogJ2Nyb3Bfb2xpdmVzJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY3JvcF9vbGl2ZXMucG5nJyxcbiAgICBpZGVhbEJpb21lczogWydtZWRpdGVycmFuZWFuJ10sXG4gICAgY29tcGF0aWJsZUJpb21lczogWyd0ZW1wZXJhdGUnLCAnc2F2YW5uYSddLFxuICAgIHdoeUl0V29ya3M6ICdEcm91Z2h0LWhhcmR5IG9saXZlIHRyZWVzIGFuZCBncmFwZXZpbmVzIGZsb3VyaXNoIG9uIHN1bm55IE1lZGl0ZXJyYW5lYW4gY29hc3RzLicsXG4gICAgbWlzbWF0Y2hIaW50OiAnT2xpdmVzICYgR3JhcGVzIG5lZWQgbWlsZCBNZWRpdGVycmFuZWFuIGNvYXN0c1x1MjAxNHRyeSBtaWQtbGF0aXR1ZGVzIG5lYXIgYSBjb2FzdGxpbmUhJyxcbiAgfSxcbiAgY3JvcF9iYXJsZXk6IHtcbiAgICBpZDogJ2Nyb3BfYmFybGV5JyxcbiAgICBraW5kOiAnY3JvcCcsXG4gICAgbmFtZTogJ0hhcmR5IEJhcmxleSAmIFJvb3RzJyxcbiAgICBzaG9ydE5hbWU6ICdIYXJkeSBCYXJsZXknLFxuICAgIHNwcml0ZUtleTogJ2Nyb3BfYmFybGV5JyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY3JvcF9iYXJsZXkucG5nJyxcbiAgICBpZGVhbEJpb21lczogWydib3JlYWwnLCAndHVuZHJhJywgJ3RlbXBlcmF0ZSddLFxuICAgIGNvbXBhdGlibGVCaW9tZXM6IFsnYWxwaW5lJ10sXG4gICAgd2h5SXRXb3JrczogJ0Zhc3QtZ3Jvd2luZyBiYXJsZXkgYW5kIHJvb3QgdmVnZXRhYmxlcyBzdXJ2aXZlIHNob3J0LCBjcmlzcCBoaWdoLWxhdGl0dWRlIHN1bW1lcnMuJyxcbiAgICBtaXNtYXRjaEhpbnQ6ICdIYXJkeSBCYXJsZXkgcHJlZmVycyBjb29sIEJvcmVhbCwgVHVuZHJhLCBvciBUZW1wZXJhdGUgem9uZXNcdTIwMTR0b28gdHJvcGljYWwgaGVyZSEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEFEQVBUQVRJT05fTElTVDogQWRhcHRhdGlvbkRlZmluaXRpb25bXSA9IFtcbiAgQURBUFRBVElPTlMuaG91c2Vfc3RpbHQsXG4gIEFEQVBUQVRJT05TLmhvdXNlX2Fkb2JlLFxuICBBREFQVEFUSU9OUy5ob3VzZV92aWxsYSxcbiAgQURBUFRBVElPTlMuaG91c2VfZG9tZSxcbiAgQURBUFRBVElPTlMuY3JvcF9yaWNlLFxuICBBREFQVEFUSU9OUy5jcm9wX2RhdGVzLFxuICBBREFQVEFUSU9OUy5jcm9wX29saXZlcyxcbiAgQURBUFRBVElPTlMuY3JvcF9iYXJsZXksXG5dO1xuXG5leHBvcnQgY29uc3QgSU5JVElBTF9HT0FMUzogR29hbEl0ZW1bXSA9IFtcbiAge1xuICAgIGlkOiAncmFpbl9zaGFkb3cnLFxuICAgIHRpdGxlOiAnQ3JlYXRlIGEgUmFpbiBTaGFkb3cgRGVzZXJ0JyxcbiAgICBoaW50OiAnUGxhY2UgYSBtb3VudGFpbiBjaGFpbiBhY3Jvc3MgcHJldmFpbGluZyB3aW5kcyB0byBjcmVhdGUgYSBsdXNoIHdpbmR3YXJkIHNsb3BlIGFuZCBhbiBhcmlkIGRlc2VydCBiZWhpbmQgaXQuJyxcbiAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZWRfY29hc3QnLFxuICAgIHRpdGxlOiAnQ3JhZnQgYSBNZWRpdGVycmFuZWFuIENvYXN0JyxcbiAgICBoaW50OiAnU2N1bHB0IG1pZC1sYXRpdHVkZSBjb2FzdGFsIGxhbmQgKH4zMFx1MDBCMFx1MjAxMzQ1XHUwMEIwKSB3aXRoIGJhbGFuY2VkIG1vaXN0dXJlIHRvIGZvcm0gYSBNZWRpdGVycmFuZWFuIChDc2EpIGJpb21lLicsXG4gICAgY29tcGxldGVkOiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWRhcHRfdGhyZWUnLFxuICAgIHRpdGxlOiAnQWRhcHQgMyBDbGltYXRlIFpvbmVzJyxcbiAgICBoaW50OiAnU3dpdGNoIHRvIEhvdXNpbmcgJiBDcm9wcyBhbmQgcGxhY2UgMyB0aHJpdmluZyBzZXR0bGVtZW50cyBvciBjcm9wcyBtYXRjaGVkIHRvIHRoZWlyIGJpb21lcy4nLFxuICAgIGNvbXBsZXRlZDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Jpb21lX2RpdmVyc2l0eScsXG4gICAgdGl0bGU6ICdBd2FrZW4gNiBLXHUwMEY2cHBlbiBCaW9tZXMnLFxuICAgIGhpbnQ6ICdDb21iaW5lIGxhdGl0dWRlIGJhbmRzLCBtb3VudGFpbnMsIGFuZCB3YXJtL2NvbGQgb2NlYW4gY3VycmVudHMgc28gNiBkaXN0aW5jdCBsYW5kIGJpb21lcyB0aHJpdmUgc2ltdWx0YW5lb3VzbHkuJyxcbiAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2b2xjYW5vX3Rlc3QnLFxuICAgIHRpdGxlOiAnT2JzZXJ2ZSBWb2xjYW5pYyBDb29saW5nJyxcbiAgICBoaW50OiAnQ2xpY2sgVm9sY2FubyAob3IgcHJlc3MgVikgdG8gd2F0Y2ggYW4gYXNoIHBsdW1lIHRlbXBvcmFyaWx5IGNvb2wgdGVtcGVyYXR1cmVzIGFuZCBzaGlmdCB3aW5kcy4nLFxuICAgIGNvbXBsZXRlZDogZmFsc2UsXG4gIH0sXG5dO1xuXG5leHBvcnQgaW50ZXJmYWNlIFByZXNldE1ldGEge1xuICBpZDogUHJlc2V0SWQ7XG4gIG5hbWU6IHN0cmluZztcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFBSRVNFVF9MSVNUOiBQcmVzZXRNZXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ3JhaW5fc2hhZG93X2xhYicsXG4gICAgbmFtZTogJ1JhaW4gU2hhZG93IExhYicsXG4gICAgZGVzY3JpcHRpb246ICdBIGdsb3dpbmcgY29udGluZW50IHdpdGggY29hc3RhbCBtb3VudGFpbnMsIHdhcm0gJiBjb2xkIGN1cnJlbnRzLCBhbmQgdmlicmFudCBiaW9tZSBiYW5kcyByZWFkeSB0byBleHBsb3JlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21lZGl0ZXJyYW5lYW5fYXRsYXMnLFxuICAgIG5hbWU6ICdNZWRpdGVycmFuZWFuIFNlYSBCYXNpbicsXG4gICAgZGVzY3JpcHRpb246ICdJbmxhbmQgc2VhIGZsYW5rZWQgYnkgd2FybSBjdXJyZW50cyBhbmQgYWxwaW5lIHJpZGdlc1x1MjAxNGlkZWFsIGZvciBNZWRpdGVycmFuZWFuIHZpbGxhcyAmIG9saXZlIGdyb3Zlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkdWFsX2NvbnRpbmVudHMnLFxuICAgIG5hbWU6ICdUd2luIEhlbWlzcGhlcmVzJyxcbiAgICBkZXNjcmlwdGlvbjogJ1R3byBjb250aW5lbnRzIHNwYW5uaW5nIEVxdWF0b3IgdG8gUG9sYXIgVHVuZHJhIHdpdGggZHJhbWF0aWMgd2luZCBiZWx0cyBhbmQgb2NlYW4gZ3lyZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFuZG9tJyxcbiAgICBuYW1lOiAnUmFuZG9taXplIFBsYW5ldCcsXG4gICAgZGVzY3JpcHRpb246ICdHZW5lcmF0ZSBhIGZyZXNoIHByb2NlZHVyYWwgYXJjaGlwZWxhZ28gd2l0aCByYW5kb20gbW91bnRhaW4gY2hhaW5zIGFuZCBvY2VhbiBjdXJyZW50cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjbGVhcicsXG4gICAgbmFtZTogJ0JsYW5rIE9jZWFuIENhbnZhcycsXG4gICAgZGVzY3JpcHRpb246ICdTdGFydCBmcm9tIHB1cmUgZGVlcCBpbmRpZ28gb2NlYW4gYW5kIHNjdWxwdCB5b3VyIG93biB3b3JsZCBmcm9tIHNjcmF0Y2guJyxcbiAgfSxcbl07XG4iLCAiZXhwb3J0IGNvbnN0IEdSSURfQ09MUyA9IDI4O1xuZXhwb3J0IGNvbnN0IEdSSURfUk9XUyA9IDE2O1xuXG5leHBvcnQgdHlwZSBCaW9tZUlkID1cbiAgfCAnb2NlYW4nXG4gIHwgJ3JhaW5mb3Jlc3QnXG4gIHwgJ3NhdmFubmEnXG4gIHwgJ2Rlc2VydCdcbiAgfCAnbWVkaXRlcnJhbmVhbidcbiAgfCAndGVtcGVyYXRlJ1xuICB8ICdib3JlYWwnXG4gIHwgJ3R1bmRyYSdcbiAgfCAnYWxwaW5lJztcblxuZXhwb3J0IHR5cGUgQ2xpbWF0ZVRvb2xJZCA9XG4gIHwgJ2luc3BlY3QnXG4gIHwgJ2xhbmQnXG4gIHwgJ29jZWFuJ1xuICB8ICdtb3VudGFpbidcbiAgfCAnd2FybV9jdXJyZW50J1xuICB8ICdjb2xkX2N1cnJlbnQnXG4gIHwgJ3dpbmRfZmxpcCc7XG5cbmV4cG9ydCB0eXBlIEFkYXB0YXRpb25JZCA9XG4gIHwgJ2hvdXNlX3N0aWx0J1xuICB8ICdob3VzZV9hZG9iZSdcbiAgfCAnaG91c2VfdmlsbGEnXG4gIHwgJ2hvdXNlX2RvbWUnXG4gIHwgJ2Nyb3BfcmljZSdcbiAgfCAnY3JvcF9kYXRlcydcbiAgfCAnY3JvcF9vbGl2ZXMnXG4gIHwgJ2Nyb3BfYmFybGV5JztcblxuZXhwb3J0IHR5cGUgVG9vbElkID0gQ2xpbWF0ZVRvb2xJZCB8IEFkYXB0YXRpb25JZDtcblxuZXhwb3J0IHR5cGUgQ3VycmVudFR5cGUgPSAnbm9uZScgfCAnd2FybScgfCAnY29sZCc7XG5cbmV4cG9ydCB0eXBlIFByZXNldElkID0gJ3JhaW5fc2hhZG93X2xhYicgfCAnbWVkaXRlcnJhbmVhbl9hdGxhcycgfCAnZHVhbF9jb250aW5lbnRzJyB8ICdyYW5kb20nIHwgJ2NsZWFyJztcblxuZXhwb3J0IGludGVyZmFjZSBCaW9tZURlZmluaXRpb24ge1xuICBpZDogQmlvbWVJZDtcbiAgY29kZTogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIGNvbG9ySGV4OiBzdHJpbmc7XG4gIGNvbG9ySW50OiBudW1iZXI7XG4gIGNvbnRvdXJJbnQ6IG51bWJlcjtcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbiAgdGVtcEhpbnQ6IHN0cmluZztcbiAgcmFpbkhpbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBZGFwdGF0aW9uRGVmaW5pdGlvbiB7XG4gIGlkOiBBZGFwdGF0aW9uSWQ7XG4gIGtpbmQ6ICdob3VzaW5nJyB8ICdjcm9wJztcbiAgbmFtZTogc3RyaW5nO1xuICBzaG9ydE5hbWU6IHN0cmluZztcbiAgc3ByaXRlS2V5OiBzdHJpbmc7XG4gIHNwcml0ZVBhdGg6IHN0cmluZztcbiAgaWRlYWxCaW9tZXM6IEJpb21lSWRbXTtcbiAgY29tcGF0aWJsZUJpb21lczogQmlvbWVJZFtdO1xuICB3aHlJdFdvcmtzOiBzdHJpbmc7XG4gIG1pc21hdGNoSGludDogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRpbGVEYXRhIHtcbiAgY29sOiBudW1iZXI7XG4gIHJvdzogbnVtYmVyO1xuICBpc0xhbmQ6IGJvb2xlYW47XG4gIC8qKiAwID0gc2VhIGxldmVsIC8gb2NlYW4sIDEgPSBsb3dsYW5kLCAyID0gaGlnaGxhbmQvbW91bnRhaW4sIDMgPSBhbHBpbmUgcGVhayAqL1xuICBlbGV2YXRpb246IG51bWJlcjtcbiAgY3VycmVudDogQ3VycmVudFR5cGU7XG4gIGlzVm9sY2FubzogYm9vbGVhbjtcblxuICAvLyBDb21wdXRlZCBjbGltYXRlIHZhbHVlc1xuICBsYXREZWc6IG51bWJlcjtcbiAgdGVtcEM6IG51bWJlcjtcbiAgcmFpbk1tOiBudW1iZXI7XG4gIG1vaXN0dXJlOiBudW1iZXI7XG4gIGlzV2luZHdhcmQ6IGJvb2xlYW47XG4gIGlzUmFpblNoYWRvdzogYm9vbGVhbjtcbiAgd2FybUN1cnJlbnROZWFyOiBib29sZWFuO1xuICBjb2xkQ3VycmVudE5lYXI6IGJvb2xlYW47XG4gIHZvbGNhbmljQ29vbGluZzogbnVtYmVyO1xuXG4gIGJpb21lOiBCaW9tZUlkO1xuICBwcmV2QmlvbWU6IEJpb21lSWQ7XG4gIHN0YWJsZVRpY2tzOiBudW1iZXI7XG5cbiAgLy8gSHVtYW4gYWRhcHRhdGlvblxuICBhZGFwdGF0aW9uOiBBZGFwdGF0aW9uSWQgfCBudWxsO1xuICBhZGFwdGF0aW9uU3RhdHVzOiAnbm9uZScgfCAndGhyaXZpbmcnIHwgJ2NvbXBhdGlibGUnIHwgJ3N0cmVzc2VkJztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBXaW5kQmFuZCB7XG4gIGlkOiBzdHJpbmc7XG4gIG5hbWU6IHN0cmluZztcbiAgc3RhcnRSb3c6IG51bWJlcjtcbiAgZW5kUm93OiBudW1iZXI7XG4gIC8qKiArMSA9IFdlc3QgdG8gRWFzdCAoXHUyMTkyKSwgLTEgPSBFYXN0IHRvIFdlc3QgKFx1MjE5MCkgKi9cbiAgZGlyOiAxIHwgLTE7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVm9sY2Fub0V2ZW50IHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIHJlbWFpbmluZ1NlYzogbnVtYmVyO1xuICBkdXJhdGlvblNlYzogbnVtYmVyO1xuICBwbHVtZVJhZGl1czogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdvYWxJdGVtIHtcbiAgaWQ6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgaGludDogc3RyaW5nO1xuICBjb21wbGV0ZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQXRsYXNTdGF0cyB7XG4gIHNjb3JlOiBudW1iZXI7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xuICBhY3RpdmVCaW9tZXM6IEJpb21lSWRbXTtcbiAgdGhyaXZpbmdDb3VudDogbnVtYmVyO1xuICBzdHJlc3NlZENvdW50OiBudW1iZXI7XG4gIHJhaW5TaGFkb3dDb3VudDogbnVtYmVyO1xuICB3aW5kd2FyZENvdW50OiBudW1iZXI7XG4gIHZvbGNhbm9UcmlnZ2VyZWRDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFBlcnNpc3RlZEF0bGFzRGF0YSB7XG4gIHNjaGVtYVZlcnNpb246IG51bWJlcjtcbiAgaGlnaFNjb3JlOiBudW1iZXI7XG4gIGNvbXBsZXRlZEdvYWxJZHM6IHN0cmluZ1tdO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZToge1xuICAgIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgICBsaXZlczogbnVtYmVyO1xuICAgIHBhdXNlZDogYm9vbGVhbjtcbiAgICBhY3RpdmVUb29sOiBUb29sSWQ7XG4gICAgYWN0aXZlQmlvbWVzOiBudW1iZXI7XG4gICAgdGhyaXZpbmdBZGFwdGF0aW9uczogbnVtYmVyO1xuICAgIHZvbGNhbm9BY3RpdmU6IGJvb2xlYW47XG4gICAgZ29hbHNDb21wbGV0ZWQ6IG51bWJlcjtcbiAgICBwbGF5ZXI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfTtcbiAgfTtcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQ7XG4gIHBhdXNlKCk6IHZvaWQ7XG4gIHJlc3VtZSgpOiB2b2lkO1xuICBzdGFydCgpOiB2b2lkO1xuICB0cmlnZ2VyVm9sY2FubygpOiB2b2lkO1xuICBzZWxlY3RUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQ7XG4gIGFwcGx5UHJlc2V0KHByZXNldDogUHJlc2V0SWQpOiB2b2lkO1xufVxuXG5kZWNsYXJlIGdsb2JhbCB7XG4gIGludGVyZmFjZSBXaW5kb3cge1xuICAgIGdhbWU/OiBHYW1lSGFuZGxlO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQURBUFRBVElPTlMsIEJJT01FUywgSU5JVElBTF9HT0FMUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBBZGFwdGF0aW9uSWQsXG4gIEF0bGFzU3RhdHMsXG4gIEJpb21lSWQsXG4gIEN1cnJlbnRUeXBlLFxuICBHUklEX0NPTFMsXG4gIEdSSURfUk9XUyxcbiAgR29hbEl0ZW0sXG4gIFByZXNldElkLFxuICBUaWxlRGF0YSxcbiAgVm9sY2Fub0V2ZW50LFxuICBXaW5kQmFuZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25CaW9tZVN0YWJpbGl6ZWQ/OiAodGlsZTogVGlsZURhdGEpID0+IHZvaWQ7XG4gIG9uR29hbENvbXBsZXRlZD86IChnb2FsOiBHb2FsSXRlbSkgPT4gdm9pZDtcbiAgb25Wb2xjYW5vU3RhcnRlZD86IChldjogVm9sY2Fub0V2ZW50KSA9PiB2b2lkO1xuICBvblZvbGNhbm9FbmRlZD86ICgpID0+IHZvaWQ7XG4gIG9uVG9hc3Q/OiAobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnd2FybicgfCAndm9sY2FubycpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBDbGltYXRlU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyByZWFkb25seSBjb2xzID0gR1JJRF9DT0xTO1xuICBwdWJsaWMgcmVhZG9ubHkgcm93cyA9IEdSSURfUk9XUztcbiAgcHVibGljIHRpbGVzOiBUaWxlRGF0YVtdW10gPSBbXTtcbiAgcHVibGljIHdpbmRCYW5kczogV2luZEJhbmRbXSA9IFtdO1xuICBwdWJsaWMgYXhpYWxUaWx0RGVnID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuICBwdWJsaWMgZ29hbHNFbmFibGVkID0gZmFsc2U7XG4gIHB1YmxpYyBzaW1UaW1lU2VjID0gMDtcbiAgcHVibGljIGF1dG9Wb2xjYW5vVGltZXIgPSA3NTtcblxuICBwdWJsaWMgdm9sY2FubzogVm9sY2Fub0V2ZW50ID0ge1xuICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgY29sOiAxNCxcbiAgICByb3c6IDgsXG4gICAgcmVtYWluaW5nU2VjOiAwLFxuICAgIGR1cmF0aW9uU2VjOiAxOCxcbiAgICBwbHVtZVJhZGl1czogNixcbiAgfTtcblxuICBwdWJsaWMgZ29hbHM6IEdvYWxJdGVtW10gPSBJTklUSUFMX0dPQUxTLm1hcCgoZykgPT4gKHsgLi4uZyB9KSk7XG4gIHB1YmxpYyBzdGF0czogQXRsYXNTdGF0cyA9IHtcbiAgICBzY29yZTogMCxcbiAgICBoaWdoU2NvcmU6IDAsXG4gICAgYWN0aXZlQmlvbWVzOiBbXSxcbiAgICB0aHJpdmluZ0NvdW50OiAwLFxuICAgIHN0cmVzc2VkQ291bnQ6IDAsXG4gICAgcmFpblNoYWRvd0NvdW50OiAwLFxuICAgIHdpbmR3YXJkQ291bnQ6IDAsXG4gICAgdm9sY2Fub1RyaWdnZXJlZENvdW50OiAwLFxuICB9O1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgdGlja0FjY3VtdWxhdG9yID0gMDtcbiAgcHJpdmF0ZSBjaGltZUNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBnb2FsQm9udXNQb2ludHMgPSAwO1xuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pbml0V2luZEJhbmRzKCk7XG4gICAgdGhpcy5pbml0R3JpZCgpO1xuICAgIHRoaXMuYXBwbHlQcmVzZXQoJ3JhaW5fc2hhZG93X2xhYicsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIC8vIERldGVybWluaXN0aWMgTENHIGZvciBjbGVhbiByZXByb2R1Y2libGUgcHJlc2V0cyAmIHNpbVxuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwdWJsaWMgaW5pdFdpbmRCYW5kcygpOiB2b2lkIHtcbiAgICB0aGlzLndpbmRCYW5kcyA9IFtcbiAgICAgIHsgaWQ6ICdwb2xhcl9uJywgbmFtZTogJ04uIFBvbGFyIEVhc3RlcmxpZXMnLCBzdGFydFJvdzogMCwgZW5kUm93OiAyLCBkaXI6IC0xIH0sXG4gICAgICB7IGlkOiAnd2VzdF9uJywgbmFtZTogJ04uIFdlc3RlcmxpZXMnLCBzdGFydFJvdzogMywgZW5kUm93OiA1LCBkaXI6IDEgfSxcbiAgICAgIHsgaWQ6ICd0cmFkZV9uJywgbmFtZTogJ04uIFRyYWRlIFdpbmRzJywgc3RhcnRSb3c6IDYsIGVuZFJvdzogNywgZGlyOiAtMSB9LFxuICAgICAgeyBpZDogJ3RyYWRlX3MnLCBuYW1lOiAnUy4gVHJhZGUgV2luZHMnLCBzdGFydFJvdzogOCwgZW5kUm93OiA5LCBkaXI6IC0xIH0sXG4gICAgICB7IGlkOiAnd2VzdF9zJywgbmFtZTogJ1MuIFdlc3RlcmxpZXMnLCBzdGFydFJvdzogMTAsIGVuZFJvdzogMTIsIGRpcjogMSB9LFxuICAgICAgeyBpZDogJ3BvbGFyX3MnLCBuYW1lOiAnUy4gUG9sYXIgRWFzdGVybGllcycsIHN0YXJ0Um93OiAxMywgZW5kUm93OiAxNSwgZGlyOiAtMSB9LFxuICAgIF07XG4gIH1cblxuICBwdWJsaWMgZ2V0V2luZEJhbmRGb3JSb3cocm93OiBudW1iZXIpOiBXaW5kQmFuZCB7XG4gICAgZm9yIChjb25zdCBiYW5kIG9mIHRoaXMud2luZEJhbmRzKSB7XG4gICAgICBpZiAocm93ID49IGJhbmQuc3RhcnRSb3cgJiYgcm93IDw9IGJhbmQuZW5kUm93KSByZXR1cm4gYmFuZDtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMud2luZEJhbmRzWzBdO1xuICB9XG5cbiAgcHVibGljIGdldEVmZmVjdGl2ZVdpbmREaXIocm93OiBudW1iZXIsIGNvbD86IG51bWJlcik6IDEgfCAtMSB7XG4gICAgY29uc3QgYmFzZURpciA9IHRoaXMuZ2V0V2luZEJhbmRGb3JSb3cocm93KS5kaXI7XG4gICAgaWYgKHRoaXMudm9sY2Fuby5hY3RpdmUgJiYgY29sICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGNvbCAtIHRoaXMudm9sY2Fuby5jb2wsIHJvdyAtIHRoaXMudm9sY2Fuby5yb3cpO1xuICAgICAgaWYgKGRpc3QgPD0gdGhpcy52b2xjYW5vLnBsdW1lUmFkaXVzICogMC42NSkge1xuICAgICAgICByZXR1cm4gKGJhc2VEaXIgKiAtMSkgYXMgMSB8IC0xO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmFzZURpcjtcbiAgfVxuXG4gIHB1YmxpYyBmbGlwV2luZEJhbmQocm93OiBudW1iZXIpOiBXaW5kQmFuZCB7XG4gICAgY29uc3QgYmFuZCA9IHRoaXMuZ2V0V2luZEJhbmRGb3JSb3cocm93KTtcbiAgICBiYW5kLmRpciA9IChiYW5kLmRpciAqIC0xKSBhcyAxIHwgLTE7XG4gICAgdGhpcy5yZWNvbXB1dGVDbGltYXRlKGZhbHNlKTtcbiAgICByZXR1cm4gYmFuZDtcbiAgfVxuXG4gIHB1YmxpYyByb3dUb0xhdGl0dWRlKHJvdzogbnVtYmVyKTogbnVtYmVyIHtcbiAgICAvLyBSb3cgMCA9ICs3NVx1MDBCME4sIFJvdyA3LjUgPSAwXHUwMEIwIEVxdWF0b3IsIFJvdyAxNSA9IC03NVx1MDBCMFNcbiAgICBjb25zdCBub3JtID0gKHJvdyArIDAuNSkgLyB0aGlzLnJvd3M7IC8vIDAuLjFcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgoMC41IC0gbm9ybSkgKiAxNTApO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0R3JpZCgpOiB2b2lkIHtcbiAgICB0aGlzLnRpbGVzID0gW107XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLnJvd3M7IHIrKykge1xuICAgICAgY29uc3Qgcm93QXJyOiBUaWxlRGF0YVtdID0gW107XG4gICAgICBjb25zdCBsYXREZWcgPSB0aGlzLnJvd1RvTGF0aXR1ZGUocik7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuY29sczsgYysrKSB7XG4gICAgICAgIHJvd0Fyci5wdXNoKHtcbiAgICAgICAgICBjb2w6IGMsXG4gICAgICAgICAgcm93OiByLFxuICAgICAgICAgIGlzTGFuZDogZmFsc2UsXG4gICAgICAgICAgZWxldmF0aW9uOiAwLFxuICAgICAgICAgIGN1cnJlbnQ6ICdub25lJyxcbiAgICAgICAgICBpc1ZvbGNhbm86IGZhbHNlLFxuICAgICAgICAgIGxhdERlZyxcbiAgICAgICAgICB0ZW1wQzogMTgsXG4gICAgICAgICAgcmFpbk1tOiA5MDAsXG4gICAgICAgICAgbW9pc3R1cmU6IDEsXG4gICAgICAgICAgaXNXaW5kd2FyZDogZmFsc2UsXG4gICAgICAgICAgaXNSYWluU2hhZG93OiBmYWxzZSxcbiAgICAgICAgICB3YXJtQ3VycmVudE5lYXI6IGZhbHNlLFxuICAgICAgICAgIGNvbGRDdXJyZW50TmVhcjogZmFsc2UsXG4gICAgICAgICAgdm9sY2FuaWNDb29saW5nOiAwLFxuICAgICAgICAgIGJpb21lOiAnb2NlYW4nLFxuICAgICAgICAgIHByZXZCaW9tZTogJ29jZWFuJyxcbiAgICAgICAgICBzdGFibGVUaWNrczogMCxcbiAgICAgICAgICBhZGFwdGF0aW9uOiBudWxsLFxuICAgICAgICAgIGFkYXB0YXRpb25TdGF0dXM6ICdub25lJyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLnRpbGVzLnB1c2gocm93QXJyKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0VGlsZShjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBUaWxlRGF0YSB8IG51bGwge1xuICAgIGlmIChyb3cgPCAwIHx8IHJvdyA+PSB0aGlzLnJvd3MgfHwgY29sIDwgMCB8fCBjb2wgPj0gdGhpcy5jb2xzKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy50aWxlc1tyb3ddW2NvbF07XG4gIH1cblxuICBwdWJsaWMgYXBwbHlQcmVzZXQocHJlc2V0OiBQcmVzZXRJZCwgYW5ub3VuY2UgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5pbml0V2luZEJhbmRzKCk7XG4gICAgdGhpcy5pbml0R3JpZCgpO1xuICAgIHRoaXMudm9sY2Fuby5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnZvbGNhbm8ucmVtYWluaW5nU2VjID0gMDtcblxuICAgIGNvbnN0IHNldExhbmQgPSAoYzogbnVtYmVyLCByOiBudW1iZXIsIGVsZXYgPSAxKSA9PiB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5nZXRUaWxlKGMsIHIpO1xuICAgICAgaWYgKHQpIHtcbiAgICAgICAgdC5pc0xhbmQgPSB0cnVlO1xuICAgICAgICB0LmVsZXZhdGlvbiA9IGVsZXY7XG4gICAgICAgIHQuY3VycmVudCA9ICdub25lJztcbiAgICAgIH1cbiAgICB9O1xuICAgIGNvbnN0IHNldEN1cnJlbnQgPSAoYzogbnVtYmVyLCByOiBudW1iZXIsIHR5cGU6IEN1cnJlbnRUeXBlKSA9PiB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5nZXRUaWxlKGMsIHIpO1xuICAgICAgaWYgKHQgJiYgIXQuaXNMYW5kKSB7XG4gICAgICAgIHQuY3VycmVudCA9IHR5cGU7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGlmIChwcmVzZXQgPT09ICdyYWluX3NoYWRvd19sYWInKSB7XG4gICAgICAvLyBTY3VscHQgYSByaWNoIGNlbnRyYWwtd2VzdCBjb250aW5lbnQgc3Bhbm5pbmcgUG9sYXIgTm9ydGggdG8gVGVtcGVyYXRlIFNvdXRoXG4gICAgICAvLyB3aXRoIGEgY29hc3RhbCBtb3VudGFpbiBjaGFpbiBkZW1vbnN0cmF0aW5nIGNsZWFyIG9yb2dyYXBoaWMgcmFpbmZhbGwgJiByYWluIHNoYWRvd1xuICAgICAgZm9yIChsZXQgciA9IDE7IHIgPD0gMTQ7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gNTsgYyA8PSAxNzsgYysrKSB7XG4gICAgICAgICAgY29uc3QgZHggPSAoYyAtIDExKSAvIDYuNTtcbiAgICAgICAgICBjb25zdCBkeSA9IChyIC0gNy41KSAvIDYuODtcbiAgICAgICAgICBjb25zdCB3b2JibGUgPSBNYXRoLnNpbihyICogMC43KSAqIDAuMTQgKyBNYXRoLmNvcyhjICogMC42KSAqIDAuMTI7XG4gICAgICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5ICsgd29iYmxlIDwgMC45Mikge1xuICAgICAgICAgICAgc2V0TGFuZChjLCByLCAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIEVhc3Rlcm4gdHJvcGljYWwgYXJjaGlwZWxhZ28gZm9yIGV4dHJhIHJhaW5mb3Jlc3QgJiB0cmFkZSB3aW5kIGNvbnRyYXN0XG4gICAgICBmb3IgKGxldCByID0gNjsgciA8PSAxMDsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAyMTsgYyA8PSAyNDsgYysrKSB7XG4gICAgICAgICAgaWYgKE1hdGguaHlwb3QoYyAtIDIyLjUsIHIgLSA4KSA8IDIuMykge1xuICAgICAgICAgICAgc2V0TGFuZChjLCByLCAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIENvYXN0YWwgbW91bnRhaW4gY2hhaW4gaW4gV2VzdGVybGllcyAoTikgYW5kIFRyYWRlIFdpbmRzIChUcm9waWNzKVxuICAgICAgY29uc3QgbW91bnRhaW5Db29yZHM6IEFycmF5PFtudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICAgIFs5LCA0LCAyXSwgWzksIDUsIDNdLCBbMTAsIDYsIDJdLCBbMTEsIDcsIDNdLCBbMTEsIDgsIDJdLFxuICAgICAgICBbMTAsIDksIDJdLCBbOSwgMTAsIDNdLCBbOSwgMTEsIDJdLCBbMTIsIDMsIDJdLFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3QgW2MsIHIsIGVsXSBvZiBtb3VudGFpbkNvb3Jkcykge1xuICAgICAgICBzZXRMYW5kKGMsIHIsIGVsKTtcbiAgICAgIH1cbiAgICAgIC8vIFZvbGNhbm8gcGVhayBvbiB0aGUgcmlkZ2VcbiAgICAgIGNvbnN0IHZUaWxlID0gdGhpcy5nZXRUaWxlKDExLCA3KTtcbiAgICAgIGlmICh2VGlsZSkgdlRpbGUuaXNWb2xjYW5vID0gdHJ1ZTtcblxuICAgICAgLy8gV2FybSBvY2VhbiBjdXJyZW50IGFsb25nIHdlc3Rlcm4gdGVtcGVyYXRlIGNvYXN0ICYgZWFzdGVybiB0cm9waWNzXG4gICAgICBmb3IgKGNvbnN0IFtjLCByXSBvZiBbWzQsIDVdLCBbNCwgNl0sIFs1LCA3XSwgWzUsIDhdLCBbMTksIDddLCBbMjAsIDhdLCBbMjAsIDldXSkge1xuICAgICAgICBzZXRDdXJyZW50KGMsIHIsICd3YXJtJyk7XG4gICAgICB9XG4gICAgICAvLyBDb2xkIG9jZWFuIGN1cnJlbnQgYWxvbmcgc291dGhlcm4gd2VzdCBjb2FzdCAmIG5vcnRoZXJuIGVhc3QgY29hc3RcbiAgICAgIGZvciAoY29uc3QgW2MsIHJdIG9mIFtbNSwgMTFdLCBbNSwgMTJdLCBbNiwgMTNdLCBbMTcsIDNdLCBbMTgsIDRdXSkge1xuICAgICAgICBzZXRDdXJyZW50KGMsIHIsICdjb2xkJyk7XG4gICAgICB9XG4gICAgICAvLyBFeGFtcGxlIHRocml2aW5nIHJhaW5mb3Jlc3Qgc3RpbHQgaG91c2Ugb24gdGhlIGVhc3Rlcm4gdHJvcGljYWwgaXNsYW5kXG4gICAgICBjb25zdCBzdGFydGVyVGlsZSA9IHRoaXMuZ2V0VGlsZSgyMiwgOCk7XG4gICAgICBpZiAoc3RhcnRlclRpbGUgJiYgc3RhcnRlclRpbGUuaXNMYW5kKSB7XG4gICAgICAgIHN0YXJ0ZXJUaWxlLmFkYXB0YXRpb24gPSAnaG91c2Vfc3RpbHQnO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocHJlc2V0ID09PSAnbWVkaXRlcnJhbmVhbl9hdGxhcycpIHtcbiAgICAgIC8vIFR3aW4gbGFuZG1hc3NlcyBmcmFtaW5nIGEgbHVtaW5vdXMgaW5sYW5kIHNlYSBhcm91bmQgMzBcdTAwQjBcdTIwMTM0NVx1MDBCME4gJiBTXG4gICAgICBmb3IgKGxldCByID0gMTsgciA8PSAxNDsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSA0OyBjIDw9IDIzOyBjKyspIHtcbiAgICAgICAgICBjb25zdCBpblNlYSA9IGMgPj0gMTAgJiYgYyA8PSAxNyAmJiByID49IDUgJiYgciA8PSA5O1xuICAgICAgICAgIGNvbnN0IGluT3V0ZXIgPSBNYXRoLmh5cG90KChjIC0gMTMuNSkgLyAxMC41LCAociAtIDcuNSkgLyA2LjgpIDwgMC45NjtcbiAgICAgICAgICBpZiAoaW5PdXRlciAmJiAhaW5TZWEpIHtcbiAgICAgICAgICAgIHNldExhbmQoYywgciwgMSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICAvLyBOb3J0aGVybiBhbHBpbmUgYmFycmllclxuICAgICAgZm9yIChsZXQgYyA9IDk7IGMgPD0gMTg7IGMrKykge1xuICAgICAgICBzZXRMYW5kKGMsIDMsIGMgJSAyID09PSAwID8gMyA6IDIpO1xuICAgICAgfVxuICAgICAgY29uc3QgdlRpbGUgPSB0aGlzLmdldFRpbGUoMTQsIDMpO1xuICAgICAgaWYgKHZUaWxlKSB2VGlsZS5pc1ZvbGNhbm8gPSB0cnVlO1xuICAgICAgLy8gV2FybSBpbmxhbmQgc2VhIGN1cnJlbnQgJiB3ZXN0ZXJuIHdhcm0gc3RyZWFtXG4gICAgICBmb3IgKGNvbnN0IFtjLCByXSBvZiBbWzExLCA2XSwgWzEyLCA2XSwgWzEzLCA2XSwgWzE0LCA3XSwgWzE1LCA3XSwgWzMsIDVdLCBbMywgNl1dKSB7XG4gICAgICAgIHNldEN1cnJlbnQoYywgciwgJ3dhcm0nKTtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgW2MsIHJdIG9mIFtbMTIsIDExXSwgWzI0LCA5XSwgWzI0LCAxMF1dKSB7XG4gICAgICAgIHNldEN1cnJlbnQoYywgciwgJ2NvbGQnKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHByZXNldCA9PT0gJ2R1YWxfY29udGluZW50cycpIHtcbiAgICAgIC8vIFdlc3QgY29udGluZW50XG4gICAgICBmb3IgKGxldCByID0gMTsgciA8PSAxNDsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAzOyBjIDw9IDEwOyBjKyspIHtcbiAgICAgICAgICBpZiAoTWF0aC5oeXBvdCgoYyAtIDYuNSkgLyA0LjIsIChyIC0gNy41KSAvIDYuOCkgPCAwLjk1KSB7XG4gICAgICAgICAgICBzZXRMYW5kKGMsIHIsIDEpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgLy8gRWFzdCBjb250aW5lbnRcbiAgICAgIGZvciAobGV0IHIgPSAyOyByIDw9IDEzOyByKyspIHtcbiAgICAgICAgZm9yIChsZXQgYyA9IDE3OyBjIDw9IDI0OyBjKyspIHtcbiAgICAgICAgICBpZiAoTWF0aC5oeXBvdCgoYyAtIDIwLjUpIC8gNC4yLCAociAtIDcuNSkgLyA2LjApIDwgMC45NSkge1xuICAgICAgICAgICAgc2V0TGFuZChjLCByLCAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIE1vdW50YWluIHNwaW5lc1xuICAgICAgZm9yIChsZXQgciA9IDM7IHIgPD0gMTI7IHIrKykge1xuICAgICAgICBzZXRMYW5kKDUsIHIsIHIgJSAzID09PSAwID8gMyA6IDIpO1xuICAgICAgICBpZiAociA+PSA1ICYmIHIgPD0gMTApIHNldExhbmQoMjEsIHIsIDIpO1xuICAgICAgfVxuICAgICAgY29uc3QgdlRpbGUgPSB0aGlzLmdldFRpbGUoNSwgNyk7XG4gICAgICBpZiAodlRpbGUpIHZUaWxlLmlzVm9sY2FubyA9IHRydWU7XG5cbiAgICAgIGZvciAoY29uc3QgW2MsIHJdIG9mIFtbMTIsIDddLCBbMTMsIDddLCBbMTQsIDZdLCBbMTUsIDVdLCBbMTYsIDVdXSkge1xuICAgICAgICBzZXRDdXJyZW50KGMsIHIsICd3YXJtJyk7XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IFtjLCByXSBvZiBbWzIsIDldLCBbMiwgMTBdLCBbMiwgMTFdLCBbMjUsIDRdLCBbMjUsIDVdXSkge1xuICAgICAgICBzZXRDdXJyZW50KGMsIHIsICdjb2xkJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChwcmVzZXQgPT09ICdyYW5kb20nKSB7XG4gICAgICB0aGlzLnJuZ1N0YXRlID0gKERhdGUubm93KCkgJiAweGZmZmZmZmYpIF4gMHg1YTNjMTtcbiAgICAgIGNvbnN0IGNlbnRlcnMgPSBbXG4gICAgICAgIHsgYzogNyArIHRoaXMucmFuZCgpICogNSwgcjogNCArIHRoaXMucmFuZCgpICogOCwgcng6IDQgKyB0aGlzLnJhbmQoKSAqIDIuNSwgcnk6IDQgKyB0aGlzLnJhbmQoKSAqIDIuNSB9LFxuICAgICAgICB7IGM6IDE2ICsgdGhpcy5yYW5kKCkgKiA2LCByOiA0ICsgdGhpcy5yYW5kKCkgKiA4LCByeDogNCArIHRoaXMucmFuZCgpICogMi41LCByeTogMy41ICsgdGhpcy5yYW5kKCkgKiAyLjUgfSxcbiAgICAgIF07XG4gICAgICBmb3IgKGxldCByID0gMTsgciA8IHRoaXMucm93cyAtIDE7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gMjsgYyA8IHRoaXMuY29scyAtIDI7IGMrKykge1xuICAgICAgICAgIGZvciAoY29uc3QgY3RyIG9mIGNlbnRlcnMpIHtcbiAgICAgICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KChjIC0gY3RyLmMpIC8gY3RyLnJ4LCAociAtIGN0ci5yKSAvIGN0ci5yeSk7XG4gICAgICAgICAgICBpZiAoZCArICh0aGlzLnJhbmQoKSAtIDAuNSkgKiAwLjM1IDwgMC45NSkge1xuICAgICAgICAgICAgICBzZXRMYW5kKGMsIHIsIDEpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgLy8gU2NhdHRlciBhIG1vdW50YWluIHJpZGdlIG9uIGxhbmRcbiAgICAgIGxldCBwbGFjZWRWb2xjYW5vID0gZmFsc2U7XG4gICAgICBmb3IgKGxldCByID0gMjsgciA8IHRoaXMucm93cyAtIDI7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gMzsgYyA8IHRoaXMuY29scyAtIDM7IGMrKykge1xuICAgICAgICAgIGNvbnN0IHQgPSB0aGlzLnRpbGVzW3JdW2NdO1xuICAgICAgICAgIGlmICh0LmlzTGFuZCAmJiB0aGlzLnJhbmQoKSA8IDAuMTQpIHtcbiAgICAgICAgICAgIHQuZWxldmF0aW9uID0gdGhpcy5yYW5kKCkgPCAwLjM1ID8gMyA6IDI7XG4gICAgICAgICAgICBpZiAoIXBsYWNlZFZvbGNhbm8gJiYgciA+PSA1ICYmIHIgPD0gMTApIHtcbiAgICAgICAgICAgICAgdC5pc1ZvbGNhbm8gPSB0cnVlO1xuICAgICAgICAgICAgICBwbGFjZWRWb2xjYW5vID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIFNjYXR0ZXIgb2NlYW4gY3VycmVudHMgbmVhciBjb2FzdHNcbiAgICAgIGZvciAobGV0IHIgPSAyOyByIDwgdGhpcy5yb3dzIC0gMjsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAxOyBjIDwgdGhpcy5jb2xzIC0gMTsgYysrKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHRoaXMudGlsZXNbcl1bY107XG4gICAgICAgICAgaWYgKCF0LmlzTGFuZCAmJiB0aGlzLmhhc0FkamFjZW50TGFuZChjLCByKSAmJiB0aGlzLnJhbmQoKSA8IDAuMjIpIHtcbiAgICAgICAgICAgIHQuY3VycmVudCA9IHRoaXMucmFuZCgpIDwgMC41NSA/ICd3YXJtJyA6ICdjb2xkJztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZUNsaW1hdGUoZmFsc2UpO1xuICAgIGlmIChhbm5vdW5jZSkge1xuICAgICAgY29uc3QgbGFiZWwgPVxuICAgICAgICBwcmVzZXQgPT09ICdjbGVhcidcbiAgICAgICAgICA/ICdPY2VhbiBjYW52YXMgY2xlYXJlZFx1MjAxNHNjdWxwdCB5b3VyIG93biBjb250aW5lbnRzISdcbiAgICAgICAgICA6IHByZXNldCA9PT0gJ3JhbmRvbSdcbiAgICAgICAgICAgID8gJ0dlbmVyYXRlZCBhIG5ldyBwbGFuZXRhcnkgYXJjaGlwZWxhZ28hJ1xuICAgICAgICAgICAgOiAnTG9hZGVkIGF0bGFzIG1hcCB0ZW1wbGF0ZS4nO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKGxhYmVsLCAnaW5mbycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFzQWRqYWNlbnRMYW5kKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGRpcnMgPSBbWzEsIDBdLCBbLTEsIDBdLCBbMCwgMV0sIFswLCAtMV1dO1xuICAgIGZvciAoY29uc3QgW2RjLCBkcl0gb2YgZGlycykge1xuICAgICAgY29uc3QgbiA9IHRoaXMuZ2V0VGlsZShjb2wgKyBkYywgcm93ICsgZHIpO1xuICAgICAgaWYgKG4/LmlzTGFuZCkgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBoYXNBZGphY2VudE9jZWFuKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGRpcnMgPSBbWzEsIDBdLCBbLTEsIDBdLCBbMCwgMV0sIFswLCAtMV1dO1xuICAgIGZvciAoY29uc3QgW2RjLCBkcl0gb2YgZGlycykge1xuICAgICAgY29uc3QgbiA9IHRoaXMuZ2V0VGlsZShjb2wgKyBkYywgcm93ICsgZHIpO1xuICAgICAgaWYgKG4gJiYgIW4uaXNMYW5kKSByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHNldEF4aWFsVGlsdChkZWc6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXhpYWxUaWx0RGVnID0gTWF0aC5tYXgoLTI0LCBNYXRoLm1pbigyNCwgZGVnKSk7XG4gICAgdGhpcy5yZWNvbXB1dGVDbGltYXRlKGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBwYWludExhbmQoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgdCA9IHRoaXMuZ2V0VGlsZShjb2wsIHJvdyk7XG4gICAgaWYgKCF0KSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHQuaXNMYW5kICYmIHQuZWxldmF0aW9uID09PSAxKSByZXR1cm4gZmFsc2U7XG4gICAgdC5pc0xhbmQgPSB0cnVlO1xuICAgIHQuZWxldmF0aW9uID0gMTtcbiAgICB0LmN1cnJlbnQgPSAnbm9uZSc7XG4gICAgdC5pc1ZvbGNhbm8gPSBmYWxzZTtcbiAgICB0aGlzLnJlY29tcHV0ZUNsaW1hdGUoZmFsc2UpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHBhaW50T2NlYW4oY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgdCA9IHRoaXMuZ2V0VGlsZShjb2wsIHJvdyk7XG4gICAgaWYgKCF0KSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKCF0LmlzTGFuZCAmJiB0LmN1cnJlbnQgPT09ICdub25lJykgcmV0dXJuIGZhbHNlO1xuICAgIHQuaXNMYW5kID0gZmFsc2U7XG4gICAgdC5lbGV2YXRpb24gPSAwO1xuICAgIHQuaXNWb2xjYW5vID0gZmFsc2U7XG4gICAgdC5jdXJyZW50ID0gJ25vbmUnO1xuICAgIHQuYWRhcHRhdGlvbiA9IG51bGw7XG4gICAgdC5hZGFwdGF0aW9uU3RhdHVzID0gJ25vbmUnO1xuICAgIHRoaXMucmVjb21wdXRlQ2xpbWF0ZShmYWxzZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcGFpbnRNb3VudGFpbihjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCB0ID0gdGhpcy5nZXRUaWxlKGNvbCwgcm93KTtcbiAgICBpZiAoIXQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodC5pc0xhbmQgJiYgdC5lbGV2YXRpb24gPj0gMykgcmV0dXJuIGZhbHNlO1xuICAgIHQuaXNMYW5kID0gdHJ1ZTtcbiAgICB0LmN1cnJlbnQgPSAnbm9uZSc7XG4gICAgdC5lbGV2YXRpb24gPSB0LmVsZXZhdGlvbiA8IDIgPyAyIDogMztcbiAgICB0aGlzLnJlY29tcHV0ZUNsaW1hdGUoZmFsc2UpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHBhaW50Q3VycmVudChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIHR5cGU6IEN1cnJlbnRUeXBlKTogYm9vbGVhbiB7XG4gICAgY29uc3QgdCA9IHRoaXMuZ2V0VGlsZShjb2wsIHJvdyk7XG4gICAgaWYgKCF0IHx8IHQuaXNMYW5kKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHQuY3VycmVudCA9PT0gdHlwZSkgcmV0dXJuIGZhbHNlO1xuICAgIHQuY3VycmVudCA9IHR5cGU7XG4gICAgdGhpcy5yZWNvbXB1dGVDbGltYXRlKGZhbHNlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBwbGFjZUFkYXB0YXRpb24oXG4gICAgY29sOiBudW1iZXIsXG4gICAgcm93OiBudW1iZXIsXG4gICAgYWRhcHRJZDogQWRhcHRhdGlvbklkLFxuICApOiB7IG9rOiBib29sZWFuOyBzdGF0dXM6ICd0aHJpdmluZycgfCAnY29tcGF0aWJsZScgfCAnc3RyZXNzZWQnIHwgJ2ludmFsaWQnOyBtZXNzYWdlOiBzdHJpbmcgfSB7XG4gICAgY29uc3QgdCA9IHRoaXMuZ2V0VGlsZShjb2wsIHJvdyk7XG4gICAgaWYgKCF0IHx8ICF0LmlzTGFuZCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICBzdGF0dXM6ICdpbnZhbGlkJyxcbiAgICAgICAgbWVzc2FnZTogJ1BsYWNlIGhvdXNpbmcgYW5kIGNyb3BzIG9uIGxhbmQgdGlsZXNcdTIwMTRub3Qgb3BlbiBvY2VhbiEnLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBjb25zdCBkZWYgPSBBREFQVEFUSU9OU1thZGFwdElkXTtcbiAgICB0LmFkYXB0YXRpb24gPSBhZGFwdElkO1xuICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMuZXZhbHVhdGVBZGFwdGF0aW9uKHQpO1xuICAgIHQuYWRhcHRhdGlvblN0YXR1cyA9IHN0YXR1cztcbiAgICB0aGlzLnVwZGF0ZVN0YXRzQW5kR29hbHMoKTtcblxuICAgIGNvbnN0IGJpb21lTmFtZSA9IEJJT01FU1t0LmJpb21lXS5uYW1lO1xuICAgIGlmIChzdGF0dXMgPT09ICd0aHJpdmluZycpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG9rOiB0cnVlLFxuICAgICAgICBzdGF0dXMsXG4gICAgICAgIG1lc3NhZ2U6IGBUaHJpdmluZyEgJHtkZWYubmFtZX0gZXhjZWxzIGluICR7YmlvbWVOYW1lfS4gJHtkZWYud2h5SXRXb3Jrc31gLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKHN0YXR1cyA9PT0gJ2NvbXBhdGlibGUnKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogdHJ1ZSxcbiAgICAgICAgc3RhdHVzLFxuICAgICAgICBtZXNzYWdlOiBgQWRhcHRlZDogJHtkZWYubmFtZX0gd29ya3MgaW4gJHtiaW9tZU5hbWV9LCB0aG91Z2ggaXQgcHJlZmVycyAke2RlZi5pZGVhbEJpb21lcy5tYXAoKGIpID0+IEJJT01FU1tiXS5uYW1lKS5qb2luKCcgLyAnKX0uYCxcbiAgICAgIH07XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICBvazogdHJ1ZSxcbiAgICAgIHN0YXR1czogJ3N0cmVzc2VkJyxcbiAgICAgIG1lc3NhZ2U6IGAke2RlZi5uYW1lfSBpcyBzdHJlc3NlZCBpbiAke2Jpb21lTmFtZX0uICR7ZGVmLm1pc21hdGNoSGludH1gLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclZvbGNhbm8ocHJlZmVycmVkQ29sPzogbnVtYmVyLCBwcmVmZXJyZWRSb3c/OiBudW1iZXIpOiBWb2xjYW5vRXZlbnQge1xuICAgIGxldCB0YXJnZXRDb2wgPSBwcmVmZXJyZWRDb2wgPz8gLTE7XG4gICAgbGV0IHRhcmdldFJvdyA9IHByZWZlcnJlZFJvdyA/PyAtMTtcblxuICAgIGlmICh0YXJnZXRDb2wgPCAwKSB7XG4gICAgICAvLyBGaW5kIGV4aXN0aW5nIHZvbGNhbm8gdGlsZSwgb3IgdGFsbGVzdCBtb3VudGFpbiwgb3IgY2VudGVyIGxhbmRcbiAgICAgIGNvbnN0IHZvbGNhbm9lczogVGlsZURhdGFbXSA9IFtdO1xuICAgICAgY29uc3QgbW91bnRhaW5zOiBUaWxlRGF0YVtdID0gW107XG4gICAgICBjb25zdCBsYW5kczogVGlsZURhdGFbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLnJvd3M7IHIrKykge1xuICAgICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuY29sczsgYysrKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHRoaXMudGlsZXNbcl1bY107XG4gICAgICAgICAgaWYgKHQuaXNWb2xjYW5vKSB2b2xjYW5vZXMucHVzaCh0KTtcbiAgICAgICAgICBlbHNlIGlmICh0LmlzTGFuZCAmJiB0LmVsZXZhdGlvbiA+PSAyKSBtb3VudGFpbnMucHVzaCh0KTtcbiAgICAgICAgICBlbHNlIGlmICh0LmlzTGFuZCkgbGFuZHMucHVzaCh0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY29uc3QgY2hvc2VuID1cbiAgICAgICAgdm9sY2Fub2VzWzBdID8/XG4gICAgICAgIG1vdW50YWluc1tNYXRoLmZsb29yKHRoaXMucmFuZCgpICogbW91bnRhaW5zLmxlbmd0aCldID8/XG4gICAgICAgIGxhbmRzW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBsYW5kcy5sZW5ndGgpXSA/P1xuICAgICAgICB0aGlzLnRpbGVzWzddWzEyXTtcbiAgICAgIHRhcmdldENvbCA9IGNob3Nlbi5jb2w7XG4gICAgICB0YXJnZXRSb3cgPSBjaG9zZW4ucm93O1xuICAgICAgY2hvc2VuLmlzTGFuZCA9IHRydWU7XG4gICAgICBjaG9zZW4uZWxldmF0aW9uID0gTWF0aC5tYXgoMiwgY2hvc2VuLmVsZXZhdGlvbik7XG4gICAgICBjaG9zZW4uaXNWb2xjYW5vID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLnZvbGNhbm8gPSB7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICBjb2w6IHRhcmdldENvbCxcbiAgICAgIHJvdzogdGFyZ2V0Um93LFxuICAgICAgcmVtYWluaW5nU2VjOiAxOCxcbiAgICAgIGR1cmF0aW9uU2VjOiAxOCxcbiAgICAgIHBsdW1lUmFkaXVzOiA3LjUsXG4gICAgfTtcbiAgICB0aGlzLnN0YXRzLnZvbGNhbm9UcmlnZ2VyZWRDb3VudCArPSAxO1xuICAgIHRoaXMucmVjb21wdXRlQ2xpbWF0ZShmYWxzZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Wb2xjYW5vU3RhcnRlZD8uKHRoaXMudm9sY2Fubyk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKFxuICAgICAgJ1ZvbGNhbmljIEVydXB0aW9uISBBc2ggYWVyb3NvbHMgYXJlIGJsb2NraW5nIHN1bmxpZ2h0IChjb29saW5nIHRlbXBlcmF0dXJlcykgYW5kIGRlZmxlY3RpbmcgbmVhcmJ5IHdpbmRzLicsXG4gICAgICAndm9sY2FubycsXG4gICAgKTtcbiAgICByZXR1cm4gdGhpcy52b2xjYW5vO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0U2VjLCAwLjI1KTtcbiAgICB0aGlzLnNpbVRpbWVTZWMgKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmNoaW1lQ29vbGRvd24gPiAwKSB0aGlzLmNoaW1lQ29vbGRvd24gLT0gY2xhbXBlZER0O1xuXG4gICAgLy8gVm9sY2FubyBsaWZlY3ljbGVcbiAgICBpZiAodGhpcy52b2xjYW5vLmFjdGl2ZSkge1xuICAgICAgdGhpcy52b2xjYW5vLnJlbWFpbmluZ1NlYyAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy52b2xjYW5vLnJlbWFpbmluZ1NlYyA8PSAwKSB7XG4gICAgICAgIHRoaXMudm9sY2Fuby5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy52b2xjYW5vLnJlbWFpbmluZ1NlYyA9IDA7XG4gICAgICAgIHRoaXMucmVjb21wdXRlQ2xpbWF0ZShmYWxzZSk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVm9sY2Fub0VuZGVkPy4oKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKCdWb2xjYW5pYyBhc2ggcGx1bWUgaGFzIHNldHRsZWRcdTIwMTRzb2xhciB3YXJtaW5nICYgd2luZHMgcmVzdG9yZWQuJywgJ2luZm8nKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdXRvVm9sY2Fub1RpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmF1dG9Wb2xjYW5vVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmF1dG9Wb2xjYW5vVGltZXIgPSA4NTtcbiAgICAgICAgdGhpcy50cmlnZ2VyVm9sY2FubygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudGlja0FjY3VtdWxhdG9yICs9IGNsYW1wZWREdDtcbiAgICBpZiAodGhpcy50aWNrQWNjdW11bGF0b3IgPj0gMC40NSkge1xuICAgICAgdGhpcy50aWNrQWNjdW11bGF0b3IgPSAwO1xuICAgICAgdGhpcy5yZWNvbXB1dGVDbGltYXRlKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZWNvbXB1dGVDbGltYXRlKGFkdmFuY2VTdGFiaWxpdHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICAvLyAxLiBQcmUtY29sbGVjdCBvY2VhbiBjdXJyZW50cyBmb3IgY29hc3RhbCByYWRpdXMgaW5mbHVlbmNlXG4gICAgY29uc3QgY3VycmVudHM6IEFycmF5PHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyOyB0eXBlOiBDdXJyZW50VHlwZSB9PiA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgdGhpcy5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMudGlsZXNbcl1bY107XG4gICAgICAgIGlmICghdC5pc0xhbmQgJiYgdC5jdXJyZW50ICE9PSAnbm9uZScpIHtcbiAgICAgICAgICBjdXJyZW50cy5wdXNoKHsgY29sOiBjLCByb3c6IHIsIHR5cGU6IHQuY3VycmVudCB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHZvbGNhbm9TdHJlbmd0aCA9IHRoaXMudm9sY2Fuby5hY3RpdmVcbiAgICAgID8gTWF0aC5zaW4oKHRoaXMudm9sY2Fuby5yZW1haW5pbmdTZWMgLyB0aGlzLnZvbGNhbm8uZHVyYXRpb25TZWMpICogTWF0aC5QSSkgKiAwLjY1ICsgMC4zNVxuICAgICAgOiAwO1xuXG4gICAgLy8gMi4gQ29tcHV0ZSBUZW1wZXJhdHVyZSAmIEN1cnJlbnQgUHJveGltaXR5XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy50aWxlc1tyXVtjXTtcbiAgICAgICAgdC5pc1dpbmR3YXJkID0gZmFsc2U7XG4gICAgICAgIHQuaXNSYWluU2hhZG93ID0gZmFsc2U7XG4gICAgICAgIHQud2FybUN1cnJlbnROZWFyID0gZmFsc2U7XG4gICAgICAgIHQuY29sZEN1cnJlbnROZWFyID0gZmFsc2U7XG4gICAgICAgIHQudm9sY2FuaWNDb29saW5nID0gMDtcblxuICAgICAgICAvLyBFZmZlY3RpdmUgbGF0aXR1ZGUgc2hpZnRzIHdpdGggYXhpYWwgdGlsdFxuICAgICAgICBjb25zdCBlZmZMYXQgPSBNYXRoLmFicyh0LmxhdERlZyAtIHRoaXMuYXhpYWxUaWx0RGVnICogMC42NSk7XG4gICAgICAgIGNvbnN0IHJhZCA9IChNYXRoLm1pbig5MCwgZWZmTGF0KSAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgICAvLyBFcXVhdG9yIH4yOVx1MDBCMEMsIDQ1XHUwMEIwIH4xM1x1MDBCMEMsIDY1XHUwMEIwIH4tMVx1MDBCMEMgKFR1bmRyYSksIDc1XHUwMEIwIH4tOFx1MDBCMEMgKEFscGluZS9JY2UpXG4gICAgICAgIGxldCB0ZW1wID0gLTE2ICsgNDUgKiBNYXRoLnBvdyhNYXRoLmNvcyhyYWQpLCAxLjE4KTtcblxuICAgICAgICAvLyBBbHRpdHVkZSBsYXBzZSByYXRlXG4gICAgICAgIGlmICh0LmlzTGFuZCkge1xuICAgICAgICAgIGlmICh0LmVsZXZhdGlvbiA9PT0gMikgdGVtcCAtPSA3LjU7XG4gICAgICAgICAgZWxzZSBpZiAodC5lbGV2YXRpb24gPj0gMykgdGVtcCAtPSAxNS41O1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gT2NlYW4gY3VycmVudCB0aGVybWFsIGluZmx1ZW5jZVxuICAgICAgICBsZXQgY3VycmVudFRlbXBEZWx0YSA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgY3VyIG9mIGN1cnJlbnRzKSB7XG4gICAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYyAtIGN1ci5jb2wsIHIgLSBjdXIucm93KTtcbiAgICAgICAgICBpZiAoZGlzdCA8PSAzLjYpIHtcbiAgICAgICAgICAgIGNvbnN0IHdlaWdodCA9IDEgLSBkaXN0IC8gMy44O1xuICAgICAgICAgICAgaWYgKGN1ci50eXBlID09PSAnd2FybScpIHtcbiAgICAgICAgICAgICAgY3VycmVudFRlbXBEZWx0YSArPSA2LjIgKiB3ZWlnaHQ7XG4gICAgICAgICAgICAgIHQud2FybUN1cnJlbnROZWFyID0gdHJ1ZTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoY3VyLnR5cGUgPT09ICdjb2xkJykge1xuICAgICAgICAgICAgICBjdXJyZW50VGVtcERlbHRhIC09IDUuOCAqIHdlaWdodDtcbiAgICAgICAgICAgICAgdC5jb2xkQ3VycmVudE5lYXIgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0ZW1wICs9IE1hdGgubWF4KC03LjUsIE1hdGgubWluKDcuNSwgY3VycmVudFRlbXBEZWx0YSkpO1xuXG4gICAgICAgIC8vIFZvbGNhbmljIGFlcm9zb2wgY29vbGluZyAoZ2xvYmFsIG1pbGQgKyBzdHJvbmcgcmVnaW9uYWwgcGx1bWUpXG4gICAgICAgIGlmICh0aGlzLnZvbGNhbm8uYWN0aXZlKSB7XG4gICAgICAgICAgY29uc3QgZGlzdFYgPSBNYXRoLmh5cG90KGMgLSB0aGlzLnZvbGNhbm8uY29sLCByIC0gdGhpcy52b2xjYW5vLnJvdyk7XG4gICAgICAgICAgY29uc3QgcmVnaW9uYWwgPSBkaXN0ViA8IHRoaXMudm9sY2Fuby5wbHVtZVJhZGl1cyA/ICgxIC0gZGlzdFYgLyB0aGlzLnZvbGNhbm8ucGx1bWVSYWRpdXMpICogOC41IDogMDtcbiAgICAgICAgICBjb25zdCBjb29saW5nID0gKDIuMiArIHJlZ2lvbmFsKSAqIHZvbGNhbm9TdHJlbmd0aDtcbiAgICAgICAgICB0LnZvbGNhbmljQ29vbGluZyA9IE1hdGgucm91bmQoY29vbGluZyAqIDEwKSAvIDEwO1xuICAgICAgICAgIHRlbXAgLT0gY29vbGluZztcbiAgICAgICAgfVxuXG4gICAgICAgIHQudGVtcEMgPSBNYXRoLnJvdW5kKHRlbXAgKiAxMCkgLyAxMDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBNYXJjaCBtb2lzdHVyZSBwYWNrZXRzIGFsb25nIHByZXZhaWxpbmcgd2luZCBkaXJlY3Rpb24gKDIgcGFzc2VzIGZvciBwbGFuZXRhcnkgd3JhcClcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMucm93czsgcisrKSB7XG4gICAgICBjb25zdCBiYW5kID0gdGhpcy5nZXRXaW5kQmFuZEZvclJvdyhyKTtcbiAgICAgIGNvbnN0IGRpciA9IGJhbmQuZGlyO1xuICAgICAgY29uc3QgYWJzTGF0ID0gTWF0aC5hYnModGhpcy5yb3dUb0xhdGl0dWRlKHIpKTtcbiAgICAgIC8vIElUQ1ogbmVhciBlcXVhdG9yICYgc3Rvcm0gdHJhY2tzIG5lYXIgNDVcdTAwQjBcdTIwMTM1NVx1MDBCMCBjYXJyeSByaWNoZXIgYmFzZSBtb2lzdHVyZTsgc3VidHJvcGljcyAofjI1XHUwMEIwKSBhcmUgZHJpZXJcbiAgICAgIGNvbnN0IGxhdEh1bWlkaXR5ID1cbiAgICAgICAgYWJzTGF0IDwgMTYgPyAxLjE4IDogYWJzTGF0IDwgMzIgPyAwLjcyIDogYWJzTGF0IDwgNTYgPyAwLjk2IDogMC42NTtcblxuICAgICAgbGV0IG1vaXN0dXJlID0gMC44NSAqIGxhdEh1bWlkaXR5O1xuICAgICAgbGV0IHNoYWRvd0NhcnJ5ID0gMDtcblxuICAgICAgZm9yIChsZXQgcGFzcyA9IDA7IHBhc3MgPCAyOyBwYXNzKyspIHtcbiAgICAgICAgZm9yIChsZXQgc3RlcCA9IDA7IHN0ZXAgPCB0aGlzLmNvbHM7IHN0ZXArKykge1xuICAgICAgICAgIGNvbnN0IGMgPSBkaXIgPT09IDEgPyBzdGVwIDogdGhpcy5jb2xzIC0gMSAtIHN0ZXA7XG4gICAgICAgICAgY29uc3QgdCA9IHRoaXMudGlsZXNbcl1bY107XG5cbiAgICAgICAgICBpZiAoIXQuaXNMYW5kKSB7XG4gICAgICAgICAgICAvLyBPY2VhbiByZWNoYXJnZXMgYXRtb3NwaGVyaWMgbW9pc3R1cmVcbiAgICAgICAgICAgIGxldCByZWNoYXJnZSA9IDAuMjQgKiBsYXRIdW1pZGl0eTtcbiAgICAgICAgICAgIGlmICh0LmN1cnJlbnQgPT09ICd3YXJtJykgcmVjaGFyZ2UgKz0gMC4yMjtcbiAgICAgICAgICAgIGlmICh0LmN1cnJlbnQgPT09ICdjb2xkJykgcmVjaGFyZ2UgLT0gMC4xNDtcbiAgICAgICAgICAgIG1vaXN0dXJlID0gTWF0aC5tYXgoMC4yNSwgTWF0aC5taW4oMS40NSwgbW9pc3R1cmUgKyByZWNoYXJnZSkpO1xuICAgICAgICAgICAgc2hhZG93Q2FycnkgPSBNYXRoLm1heCgwLCBzaGFkb3dDYXJyeSAtIDAuNTUpO1xuICAgICAgICAgICAgaWYgKHBhc3MgPT09IDEpIHtcbiAgICAgICAgICAgICAgdC5tb2lzdHVyZSA9IG1vaXN0dXJlO1xuICAgICAgICAgICAgICB0LnJhaW5NbSA9IE1hdGgucm91bmQoNjAwICsgbW9pc3R1cmUgKiA5MDApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyBMYW5kIHJlY2VpdmVzIHJhaW4gZnJvbSBpbmNvbWluZyBtb2lzdHVyZVxuICAgICAgICAgICAgbGV0IGxvY2FsUmFpbiA9IDI2MCArIG1vaXN0dXJlICogMTE4MDtcblxuICAgICAgICAgICAgaWYgKHQud2FybUN1cnJlbnROZWFyKSBsb2NhbFJhaW4gKz0gMjgwO1xuICAgICAgICAgICAgaWYgKHQuY29sZEN1cnJlbnROZWFyKSBsb2NhbFJhaW4gLT0gMjYwO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiBuZXh0IHRpbGUgZG93bndpbmQgaXMgYSBtb3VudGFpbiAtPiBwcmUtb3JvZ3JhcGhpYyBsaWZ0IG9uIHdpbmR3YXJkIGZvb3RcbiAgICAgICAgICAgIGNvbnN0IG5leHRDID0gKGMgKyBkaXIgKyB0aGlzLmNvbHMpICUgdGhpcy5jb2xzO1xuICAgICAgICAgICAgY29uc3QgbmV4dFRpbGUgPSB0aGlzLnRpbGVzW3JdW25leHRDXTtcblxuICAgICAgICAgICAgaWYgKHQuZWxldmF0aW9uID49IDIpIHtcbiAgICAgICAgICAgICAgLy8gT3JvZ3JhcGhpYyBsaWZ0IHJpZ2h0IG9uIG1vdW50YWluIVxuICAgICAgICAgICAgICBpZiAobW9pc3R1cmUgPiAwLjQyKSB7XG4gICAgICAgICAgICAgICAgbG9jYWxSYWluICs9IDYyMCAqIG1vaXN0dXJlO1xuICAgICAgICAgICAgICAgIHQuaXNXaW5kd2FyZCA9IHRydWU7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgLy8gTW91bnRhaW4gc3RyaXBzIG1vaXN0dXJlICYgY2FzdHMgbGVld2FyZCByYWluIHNoYWRvd1xuICAgICAgICAgICAgICBtb2lzdHVyZSA9IE1hdGgubWF4KDAuMDgsIG1vaXN0dXJlICogMC4yNCk7XG4gICAgICAgICAgICAgIHNoYWRvd0NhcnJ5ID0gdC5lbGV2YXRpb24gPj0gMyA/IDQuMiA6IDMuMjtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIGlmIChuZXh0VGlsZS5pc0xhbmQgJiYgbmV4dFRpbGUuZWxldmF0aW9uID49IDIgJiYgbW9pc3R1cmUgPiAwLjM4KSB7XG4gICAgICAgICAgICAgICAgLy8gTHVzaCB3aW5kd2FyZCBjb2FzdGFsIHNsb3BlIHJpZ2h0IGluIGZyb250IG9mIG1vdW50YWlucyFcbiAgICAgICAgICAgICAgICBsb2NhbFJhaW4gKz0gNjQwICogbW9pc3R1cmU7XG4gICAgICAgICAgICAgICAgdC5pc1dpbmR3YXJkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBpZiAoc2hhZG93Q2FycnkgPiAwLjMpIHtcbiAgICAgICAgICAgICAgICAvLyBMZWV3YXJkIFJhaW4gU2hhZG93IVxuICAgICAgICAgICAgICAgIGxvY2FsUmFpbiAtPSA1NDAgKiBNYXRoLm1pbigxLCBzaGFkb3dDYXJyeSAqIDAuNDUpO1xuICAgICAgICAgICAgICAgIHQuaXNSYWluU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzaGFkb3dDYXJyeSA9IE1hdGgubWF4KDAsIHNoYWRvd0NhcnJ5IC0gMC45NSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgLy8gR3JhZHVhbCBjb250aW5lbnRhbCBkcnlpbmdcbiAgICAgICAgICAgICAgbW9pc3R1cmUgPSBNYXRoLm1heCgwLjEyLCBtb2lzdHVyZSAtIDAuMTIpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAocGFzcyA9PT0gMSkge1xuICAgICAgICAgICAgICB0Lm1vaXN0dXJlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMS41LCBtb2lzdHVyZSkpO1xuICAgICAgICAgICAgICB0LnJhaW5NbSA9IE1hdGgubWF4KDQwLCBNYXRoLnJvdW5kKGxvY2FsUmFpbikpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIENsYXNzaWZ5IEtcdTAwRjZwcGVuIEJpb21lcyAmIENoZWNrIFN0YWJpbGl6YXRpb24gKyBBZGFwdGF0aW9uc1xuICAgIGxldCBzdGFiaWxpemVkVGhpc1RpY2s6IFRpbGVEYXRhIHwgbnVsbCA9IG51bGw7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmNvbHM7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gdGhpcy50aWxlc1tyXVtjXTtcbiAgICAgICAgY29uc3QgbmV4dEJpb21lID0gdGhpcy5jbGFzc2lmeUJpb21lKHQpO1xuICAgICAgICB0LnByZXZCaW9tZSA9IHQuYmlvbWU7XG4gICAgICAgIHQuYmlvbWUgPSBuZXh0QmlvbWU7XG5cbiAgICAgICAgaWYgKHQuaXNMYW5kKSB7XG4gICAgICAgICAgaWYgKHQuYmlvbWUgPT09IHQucHJldkJpb21lKSB7XG4gICAgICAgICAgICBpZiAoYWR2YW5jZVN0YWJpbGl0eSkge1xuICAgICAgICAgICAgICB0LnN0YWJsZVRpY2tzICs9IDE7XG4gICAgICAgICAgICAgIGlmICh0LnN0YWJsZVRpY2tzID09PSA0ICYmICFzdGFiaWxpemVkVGhpc1RpY2spIHtcbiAgICAgICAgICAgICAgICBzdGFiaWxpemVkVGhpc1RpY2sgPSB0O1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHQuc3RhYmxlVGlja3MgPSAwO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0LnN0YWJsZVRpY2tzID0gMDtcbiAgICAgICAgfVxuXG4gICAgICAgIHQuYWRhcHRhdGlvblN0YXR1cyA9IHQuYWRhcHRhdGlvbiA/IHRoaXMuZXZhbHVhdGVBZGFwdGF0aW9uKHQpIDogJ25vbmUnO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzdGFiaWxpemVkVGhpc1RpY2sgJiYgdGhpcy5jaGltZUNvb2xkb3duIDw9IDApIHtcbiAgICAgIHRoaXMuY2hpbWVDb29sZG93biA9IDMuMjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQmlvbWVTdGFiaWxpemVkPy4oc3RhYmlsaXplZFRoaXNUaWNrKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVN0YXRzQW5kR29hbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xhc3NpZnlCaW9tZSh0OiBUaWxlRGF0YSk6IEJpb21lSWQge1xuICAgIGlmICghdC5pc0xhbmQpIHJldHVybiAnb2NlYW4nO1xuXG4gICAgY29uc3QgdGVtcCA9IHQudGVtcEM7XG4gICAgY29uc3QgcmFpbiA9IHQucmFpbk1tO1xuICAgIGNvbnN0IGFic0xhdCA9IE1hdGguYWJzKHQubGF0RGVnKTtcblxuICAgIC8vIEhpZ2ggQWxwaW5lIHBlYWtzIG9yIGRlZXAgZ2xhY2lhbCBjb2xkXG4gICAgaWYgKHQuZWxldmF0aW9uID49IDMgJiYgdGVtcCA8IDQpIHJldHVybiAnYWxwaW5lJztcbiAgICBpZiAodGVtcCA8IC00LjUpIHJldHVybiAnYWxwaW5lJztcblxuICAgIC8vIFBvbGFyIFR1bmRyYVxuICAgIGlmICh0ZW1wIDwgMS4wKSByZXR1cm4gJ3R1bmRyYSc7XG5cbiAgICAvLyBCb3JlYWwgLyBUYWlnYVxuICAgIGlmICh0ZW1wIDwgOC41KSB7XG4gICAgICBpZiAocmFpbiA8IDI2MCkgcmV0dXJuICd0dW5kcmEnO1xuICAgICAgcmV0dXJuICdib3JlYWwnO1xuICAgIH1cblxuICAgIC8vIEFyaWQgRGVzZXJ0IChSYWluIFNoYWRvdyBvciB2ZXJ5IGRyeSBzdWJ0cm9waWNzIC8gY29sZCBjdXJyZW50IGNvYXN0KVxuICAgIGlmIChyYWluIDwgNTIwIHx8ICh0LmlzUmFpblNoYWRvdyAmJiByYWluIDwgNjgwICYmIHRlbXAgPj0gMTIpKSB7XG4gICAgICByZXR1cm4gJ2Rlc2VydCc7XG4gICAgfVxuXG4gICAgLy8gTWVkaXRlcnJhbmVhbiBDb2FzdCAoQ3NhKTogTWlkLWxhdGl0dWRlIGNvYXN0YWwgd2FybXRoIHdpdGggbW9kZXJhdGUgcmFpbmZhbGxcbiAgICBjb25zdCBjb2FzdGFsID0gdGhpcy5oYXNBZGphY2VudE9jZWFuKHQuY29sLCB0LnJvdyk7XG4gICAgaWYgKFxuICAgICAgdGVtcCA+PSAxMi41ICYmXG4gICAgICB0ZW1wIDw9IDIzLjUgJiZcbiAgICAgIHJhaW4gPj0gNTIwICYmXG4gICAgICByYWluIDw9IDEwNTAgJiZcbiAgICAgIChjb2FzdGFsIHx8IChhYnNMYXQgPj0gMjQgJiYgYWJzTGF0IDw9IDQ4KSlcbiAgICApIHtcbiAgICAgIHJldHVybiAnbWVkaXRlcnJhbmVhbic7XG4gICAgfVxuXG4gICAgLy8gVHJvcGljYWwgUmFpbmZvcmVzdCAoQWYpXG4gICAgaWYgKHRlbXAgPj0gMjEuMCAmJiByYWluID49IDE0NTApIHtcbiAgICAgIHJldHVybiAncmFpbmZvcmVzdCc7XG4gICAgfVxuXG4gICAgLy8gVHJvcGljYWwgU2F2YW5uYSAoQXcpXG4gICAgaWYgKHRlbXAgPj0gMjAuNSAmJiByYWluID49IDUyMCkge1xuICAgICAgcmV0dXJuICdzYXZhbm5hJztcbiAgICB9XG5cbiAgICAvLyBUZW1wZXJhdGUgRm9yZXN0IChDZmIpXG4gICAgcmV0dXJuICd0ZW1wZXJhdGUnO1xuICB9XG5cbiAgcHVibGljIGV2YWx1YXRlQWRhcHRhdGlvbih0OiBUaWxlRGF0YSk6ICdub25lJyB8ICd0aHJpdmluZycgfCAnY29tcGF0aWJsZScgfCAnc3RyZXNzZWQnIHtcbiAgICBpZiAoIXQuYWRhcHRhdGlvbiB8fCAhdC5pc0xhbmQpIHJldHVybiAnbm9uZSc7XG4gICAgY29uc3QgZGVmID0gQURBUFRBVElPTlNbdC5hZGFwdGF0aW9uXTtcbiAgICBpZiAoZGVmLmlkZWFsQmlvbWVzLmluY2x1ZGVzKHQuYmlvbWUpKSByZXR1cm4gJ3Rocml2aW5nJztcbiAgICBpZiAoZGVmLmNvbXBhdGlibGVCaW9tZXMuaW5jbHVkZXModC5iaW9tZSkpIHJldHVybiAnY29tcGF0aWJsZSc7XG4gICAgcmV0dXJuICdzdHJlc3NlZCc7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0YXRzQW5kR29hbHMoKTogdm9pZCB7XG4gICAgY29uc3QgYmlvbWVTZXQgPSBuZXcgU2V0PEJpb21lSWQ+KCk7XG4gICAgY29uc3QgYWRhcHRlZFR5cGVzID0gbmV3IFNldDxBZGFwdGF0aW9uSWQ+KCk7XG4gICAgbGV0IHRocml2aW5nID0gMDtcbiAgICBsZXQgY29tcGF0aWJsZSA9IDA7XG4gICAgbGV0IHN0cmVzc2VkID0gMDtcbiAgICBsZXQgcmFpblNoYWRvd0Rlc2VydCA9IDA7XG4gICAgbGV0IHdpbmR3YXJkQ291bnQgPSAwO1xuICAgIGxldCBtZWRDb3VudCA9IDA7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMucm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLnRpbGVzW3JdW2NdO1xuICAgICAgICBpZiAoIXQuaXNMYW5kKSBjb250aW51ZTtcbiAgICAgICAgYmlvbWVTZXQuYWRkKHQuYmlvbWUpO1xuICAgICAgICBpZiAodC5pc1dpbmR3YXJkKSB3aW5kd2FyZENvdW50Kys7XG4gICAgICAgIGlmICh0LmlzUmFpblNoYWRvdyAmJiB0LmJpb21lID09PSAnZGVzZXJ0JykgcmFpblNoYWRvd0Rlc2VydCsrO1xuICAgICAgICBpZiAodC5iaW9tZSA9PT0gJ21lZGl0ZXJyYW5lYW4nKSBtZWRDb3VudCsrO1xuXG4gICAgICAgIGlmICh0LmFkYXB0YXRpb24pIHtcbiAgICAgICAgICBpZiAodC5hZGFwdGF0aW9uU3RhdHVzID09PSAndGhyaXZpbmcnKSB7XG4gICAgICAgICAgICB0aHJpdmluZysrO1xuICAgICAgICAgICAgYWRhcHRlZFR5cGVzLmFkZCh0LmFkYXB0YXRpb24pO1xuICAgICAgICAgIH0gZWxzZSBpZiAodC5hZGFwdGF0aW9uU3RhdHVzID09PSAnY29tcGF0aWJsZScpIHtcbiAgICAgICAgICAgIGNvbXBhdGlibGUrKztcbiAgICAgICAgICB9IGVsc2UgaWYgKHQuYWRhcHRhdGlvblN0YXR1cyA9PT0gJ3N0cmVzc2VkJykge1xuICAgICAgICAgICAgc3RyZXNzZWQrKztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVjayBkaXNjb3ZlcnkgZ29hbHMgb25seSBvbmNlIGFjdGl2ZSBnYW1lcGxheSBiZWdpbnNcbiAgICBpZiAodGhpcy5nb2Fsc0VuYWJsZWQpIHtcbiAgICAgIGNvbnN0IGNoZWNrczogUmVjb3JkPHN0cmluZywgYm9vbGVhbj4gPSB7XG4gICAgICAgIHJhaW5fc2hhZG93OiByYWluU2hhZG93RGVzZXJ0ID49IDIgJiYgd2luZHdhcmRDb3VudCA+PSAyLFxuICAgICAgICBtZWRfY29hc3Q6IG1lZENvdW50ID49IDIsXG4gICAgICAgIGFkYXB0X3RocmVlOiB0aHJpdmluZyA+PSAzICYmIGFkYXB0ZWRUeXBlcy5zaXplID49IDIsXG4gICAgICAgIGJpb21lX2RpdmVyc2l0eTogYmlvbWVTZXQuc2l6ZSA+PSA2LFxuICAgICAgICB2b2xjYW5vX3Rlc3Q6IHRoaXMuc3RhdHMudm9sY2Fub1RyaWdnZXJlZENvdW50ID49IDEsXG4gICAgICB9O1xuXG4gICAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nb2Fscykge1xuICAgICAgICBpZiAoIWcuY29tcGxldGVkICYmIGNoZWNrc1tnLmlkXSkge1xuICAgICAgICAgIGcuY29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmdvYWxCb251c1BvaW50cyArPSAyNTA7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Hb2FsQ29tcGxldGVkPy4oZyk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdD8uKGBHb2FsIENvbXBsZXRlZDogJHtnLnRpdGxlfSEgKzI1MCBwdHNgLCAnc3VjY2VzcycpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgc2NvcmUgPVxuICAgICAgYmlvbWVTZXQuc2l6ZSAqIDQwICtcbiAgICAgIHRocml2aW5nICogMTIwICtcbiAgICAgIGNvbXBhdGlibGUgKiA0NSArXG4gICAgICByYWluU2hhZG93RGVzZXJ0ICogMTUgK1xuICAgICAgdGhpcy5nb2FsQm9udXNQb2ludHM7XG5cbiAgICB0aGlzLnN0YXRzLnNjb3JlID0gc2NvcmU7XG4gICAgaWYgKHNjb3JlID4gdGhpcy5zdGF0cy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuc3RhdHMuaGlnaFNjb3JlID0gc2NvcmU7XG4gICAgfVxuICAgIHRoaXMuc3RhdHMuYWN0aXZlQmlvbWVzID0gQXJyYXkuZnJvbShiaW9tZVNldCk7XG4gICAgdGhpcy5zdGF0cy50aHJpdmluZ0NvdW50ID0gdGhyaXZpbmc7XG4gICAgdGhpcy5zdGF0cy5zdHJlc3NlZENvdW50ID0gc3RyZXNzZWQ7XG4gICAgdGhpcy5zdGF0cy5yYWluU2hhZG93Q291bnQgPSByYWluU2hhZG93RGVzZXJ0O1xuICAgIHRoaXMuc3RhdHMud2luZHdhcmRDb3VudCA9IHdpbmR3YXJkQ291bnQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0TmV4dEdvYWwoKTogR29hbEl0ZW0gfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5nb2Fscy5maW5kKChnKSA9PiAhZy5jb21wbGV0ZWQpID8/IG51bGw7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBBdGxhc0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBBREFQVEFUSU9OX0xJU1QsIEFEQVBUQVRJT05TLCBCSU9NRVMsIExBTkRfQklPTUVfT1JERVIsIFBSRVNFVF9MSVNUIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IEF0bGFzU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9BdGxhc1NjZW5lJztcbmltcG9ydCB7IENsaW1hdGVTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IENsaW1hdGVUb29sSWQsIFByZXNldElkLCBUaWxlRGF0YSwgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBDbGltYXRlVG9vbE1ldGEge1xuICBpZDogQ2xpbWF0ZVRvb2xJZDtcbiAgbGFiZWw6IHN0cmluZztcbiAgZG90Q29sb3I6IHN0cmluZztcbiAga2V5SGludDogc3RyaW5nO1xufVxuXG5jb25zdCBDTElNQVRFX1RPT0xTOiBDbGltYXRlVG9vbE1ldGFbXSA9IFtcbiAgeyBpZDogJ2luc3BlY3QnLCBsYWJlbDogJ0luc3BlY3QnLCBkb3RDb2xvcjogJyNmNWM5NjknLCBrZXlIaW50OiAnMScgfSxcbiAgeyBpZDogJ2xhbmQnLCBsYWJlbDogJ1NjdWxwdCBMYW5kJywgZG90Q29sb3I6ICcjNGFkZTgwJywga2V5SGludDogJzInIH0sXG4gIHsgaWQ6ICdvY2VhbicsIGxhYmVsOiAnQ2FydmUgT2NlYW4nLCBkb3RDb2xvcjogJyMxZDRlZDgnLCBrZXlIaW50OiAnMycgfSxcbiAgeyBpZDogJ21vdW50YWluJywgbGFiZWw6ICdNb3VudGFpbicsIGRvdENvbG9yOiAnI2NiZDVlMScsIGtleUhpbnQ6ICc0JyB9LFxuICB7IGlkOiAnd2FybV9jdXJyZW50JywgbGFiZWw6ICdXYXJtIEN1cnJlbnQnLCBkb3RDb2xvcjogJyNmZjdiNTQnLCBrZXlIaW50OiAnNScgfSxcbiAgeyBpZDogJ2NvbGRfY3VycmVudCcsIGxhYmVsOiAnQ29sZCBDdXJyZW50JywgZG90Q29sb3I6ICcjMzhiZGY4Jywga2V5SGludDogJzYnIH0sXG4gIHsgaWQ6ICd3aW5kX2ZsaXAnLCBsYWJlbDogJ0ZsaXAgV2luZCcsIGRvdENvbG9yOiAnI2JhZTZmZCcsIGtleUhpbnQ6ICc3JyB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIEF0bGFzVUkge1xuICBwcml2YXRlIHNpbTogQ2xpbWF0ZVNpbXVsYXRpb247XG4gIHByaXZhdGUgc2NlbmU6IEF0bGFzU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IEF0bGFzQXVkaW87XG4gIHByaXZhdGUgb25TdGFydENhbGxiYWNrOiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3BCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pZExheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBib3R0b21Eb2NrOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJpb21lc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2FsU3VtbWFyeUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2xjYW5vUGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9sY2Fub1RpbWVyRWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcGxheVBhdXNlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzb2xhclNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzb2xhclZhbEVsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgaW5zcGVjdG9yQ2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcFN3YXRjaDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcE5hbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BDb2RlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwVGVtcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcFJhaW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BMYXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BFbGV2OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwVGFnczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsZWdlbmREcmF3ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvYWxzRHJhd2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcmVzZXRzRHJhd2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2Fsc0xpc3RFbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjbGltYXRlU3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFkYXB0U3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvb2xCdXR0b25zOiBNYXA8VG9vbElkLCBIVE1MQnV0dG9uRWxlbWVudD4gPSBuZXcgTWFwKCk7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2ltOiBDbGltYXRlU2ltdWxhdGlvbixcbiAgICBzY2VuZTogQXRsYXNTY2VuZSxcbiAgICBhdWRpbzogQXRsYXNBdWRpbyxcbiAgICBvblN0YXJ0Q2FsbGJhY2s6ICgpID0+IHZvaWQsXG4gICkge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5vblN0YXJ0Q2FsbGJhY2sgPSBvblN0YXJ0Q2FsbGJhY2s7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudG9wQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1iYXInKSE7XG4gICAgdGhpcy5taWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaWQtbGF5ZXInKSE7XG4gICAgdGhpcy5ib3R0b21Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJykhO1xuXG4gICAgdGhpcy5zY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmJpb21lc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iaW9tZXMnKSE7XG4gICAgdGhpcy5nb2FsU3VtbWFyeUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1nb2FsLXN1bW1hcnknKSE7XG4gICAgdGhpcy52b2xjYW5vUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdm9sY2Fuby1waWxsJykhO1xuICAgIHRoaXMudm9sY2Fub1RpbWVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXZvbGNhbm8tdGltZXInKSE7XG5cbiAgICB0aGlzLnBsYXlQYXVzZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5tdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zb2xhclNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb2xhci1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc29sYXJWYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzb2xhci12YWwnKSE7XG4gICAgdGhpcy50b2FzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICAgIHRoaXMuaW5zcGVjdG9yQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwZWN0b3ItY2FyZCcpITtcbiAgICB0aGlzLmluc3BTd2F0Y2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1zd2F0Y2gnKSE7XG4gICAgdGhpcy5pbnNwTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLW5hbWUnKSE7XG4gICAgdGhpcy5pbnNwQ29kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLWNvZGUnKSE7XG4gICAgdGhpcy5pbnNwVGVtcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLXRlbXAnKSE7XG4gICAgdGhpcy5pbnNwUmFpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwLXJhaW4nKSE7XG4gICAgdGhpcy5pbnNwTGF0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3AtbGF0JykhO1xuICAgIHRoaXMuaW5zcEVsZXYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC1lbGV2JykhO1xuICAgIHRoaXMuaW5zcFRhZ3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcC10YWdzJykhO1xuXG4gICAgdGhpcy5sZWdlbmREcmF3ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLWRyYXdlcicpITtcbiAgICB0aGlzLmdvYWxzRHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvYWxzLWRyYXdlcicpITtcbiAgICB0aGlzLnByZXNldHNEcmF3ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJlc2V0cy1kcmF3ZXInKSE7XG4gICAgdGhpcy5nb2Fsc0xpc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnb2Fscy1saXN0JykhO1xuXG4gICAgdGhpcy5jbGltYXRlU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHMtY2xpbWF0ZScpITtcbiAgICB0aGlzLmFkYXB0U3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHMtYWRhcHQnKSE7XG5cbiAgICB0aGlzLmJ1aWxkVG9vbGJhcnMoKTtcbiAgICB0aGlzLmJ1aWxkTGVnZW5kKCk7XG4gICAgdGhpcy5idWlsZFByZXNldHMoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnNlbGVjdFRvb2woJ2xhbmQnKTtcbiAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUb29sYmFycygpOiB2b2lkIHtcbiAgICB0aGlzLmNsaW1hdGVTdHJpcC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRvb2wgb2YgQ0xJTUFURV9UT09MUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd0b29sLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC50b29sID0gdG9vbC5pZDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJ0b29sLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3Rvb2wuZG90Q29sb3J9O2JveC1zaGFkb3c6MCAwIDZweCAke3Rvb2wuZG90Q29sb3J9O1wiPjwvc3Bhbj48c3Bhbj4ke3Rvb2wubGFiZWx9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjQgfSk7XG4gICAgICAgIHRoaXMuc2VsZWN0VG9vbCh0b29sLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jbGltYXRlU3RyaXAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMudG9vbEJ1dHRvbnMuc2V0KHRvb2wuaWQsIGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5hZGFwdFN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBBREFQVEFUSU9OX0xJU1QpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAndG9vbC1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQudG9vbCA9IGl0ZW0uaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxpbWcgc3JjPVwiJHtpdGVtLnNwcml0ZVBhdGh9XCIgYWx0PVwiXCIgLz48c3Bhbj4ke2l0ZW0uc2hvcnROYW1lfTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC40IH0pO1xuICAgICAgICB0aGlzLnNlbGVjdFRvb2woaXRlbS5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYWRhcHRTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy50b29sQnV0dG9ucy5zZXQoaXRlbS5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkTGVnZW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLWxpc3QnKSE7XG4gICAgbGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIExBTkRfQklPTUVfT1JERVIpIHtcbiAgICAgIGNvbnN0IGIgPSBCSU9NRVNbaWRdO1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ2xlZ2VuZC1yb3cnO1xuICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJiaW9tZS1zd2F0Y2hcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtiLmNvbG9ySGV4fTttYXJnaW4tdG9wOjNweDtcIj48L3NwYW4+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1uYW1lXCI+JHtiLm5hbWV9IDxzcGFuIGNsYXNzPVwia29wcGVuLWNvZGVcIj4ke2IuY29kZX08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1kZXNjXCI+JHtiLnRlbXBIaW50fSBcdTIwMjIgJHtiLnJhaW5IaW50fSBcdTIwMTQgJHtiLmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFByZXNldHMoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmVzZXRzLWxpc3QnKSE7XG4gICAgbGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHByZXNldCBvZiBQUkVTRVRfTElTVCkge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdwcmVzZXQtaXRlbSc7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJlc2V0LWl0ZW0tdGl0bGVcIj4ke3ByZXNldC5uYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJlc2V0LWl0ZW0tZGVzY1wiPiR7cHJlc2V0LmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIHRoaXMuYXBwbHlQcmVzZXQocHJlc2V0LmlkKTtcbiAgICAgICAgdGhpcy5jbG9zZURyYXdlcnMoKTtcbiAgICAgIH0pO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSE7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmRpc21pc3NUaXRsZSgpKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnb2FsLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgIHRoaXMudG9nZ2xlRHJhd2VyKHRoaXMuZ29hbHNEcmF3ZXIpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZWdlbmQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICB0aGlzLnRvZ2dsZURyYXdlcih0aGlzLmxlZ2VuZERyYXdlcik7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXByZXNldHMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICB0aGlzLnRvZ2dsZURyYXdlcih0aGlzLnByZXNldHNEcmF3ZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wbGF5UGF1c2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNCB9KTtcbiAgICAgIHRoaXMuc2ltLnBhdXNlZCA9ICF0aGlzLnNpbS5wYXVzZWQ7XG4gICAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdm9sY2FubycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltLnRyaWdnZXJWb2xjYW5vKCk7XG4gICAgICB0aGlzLnNjZW5lLm1hcmtEaXJ0eSgpO1xuICAgICAgdGhpcy5yZWZyZXNoSFVEKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvIE9uJztcbiAgICB9KTtcblxuICAgIC8vIERvY2sgdGFiIHN3aXRjaGluZ1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZG9jay10YWInKS5mb3JFYWNoKCh0YWIpID0+IHtcbiAgICAgIHRhYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjM1IH0pO1xuICAgICAgICBjb25zdCBtb2RlID0gdGFiLmRhdGFzZXQudGFiO1xuICAgICAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuZG9jay10YWInKS5mb3JFYWNoKCh0KSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpKTtcbiAgICAgICAgdGFiLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgICBpZiAobW9kZSA9PT0gJ2FkYXB0Jykge1xuICAgICAgICAgIHRoaXMuY2xpbWF0ZVN0cmlwLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLmFkYXB0U3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgICAgICAgIGlmICghdGhpcy5zY2VuZS5hY3RpdmVUb29sLnN0YXJ0c1dpdGgoJ2hvdXNlXycpICYmICF0aGlzLnNjZW5lLmFjdGl2ZVRvb2wuc3RhcnRzV2l0aCgnY3JvcF8nKSkge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RUb29sKCdob3VzZV9zdGlsdCcpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmFkYXB0U3RyaXAuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgICAgIHRoaXMuY2xpbWF0ZVN0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgICAgICBpZiAodGhpcy5zY2VuZS5hY3RpdmVUb29sLnN0YXJ0c1dpdGgoJ2hvdXNlXycpIHx8IHRoaXMuc2NlbmUuYWN0aXZlVG9vbC5zdGFydHNXaXRoKCdjcm9wXycpKSB7XG4gICAgICAgICAgICB0aGlzLnNlbGVjdFRvb2woJ2xhbmQnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gQXhpYWwgdGlsdCBzbGlkZXJcbiAgICB0aGlzLnNvbGFyU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgZGVnID0gTnVtYmVyKHRoaXMuc29sYXJTbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5zb2xhclZhbEVsLnRleHRDb250ZW50ID0gYCR7ZGVnID4gMCA/ICcrJyA6ICcnfSR7ZGVnfVx1MDBCMGA7XG4gICAgICB0aGlzLnNpbS5zZXRBeGlhbFRpbHQoZGVnKTtcbiAgICAgIHRoaXMuc2NlbmUubWFya0RpcnR5KCk7XG4gICAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgICB9KTtcblxuICAgIC8vIENsb3NlIGRyYXdlciBidXR0b25zXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5kcmF3ZXItY2xvc2UnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjMgfSk7XG4gICAgICAgIHRoaXMuY2xvc2VEcmF3ZXJzKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY2VuZS5pc1RpdGxlU2NyZWVuKSB7XG4gICAgICAgIGlmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZGlzbWlzc1RpdGxlKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2ltLnBhdXNlZCA9ICF0aGlzLnNpbS5wYXVzZWQ7XG4gICAgICAgIHRoaXMucmVmcmVzaEhVRCgpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICd2JyB8fCBldi5rZXkgPT09ICdWJykge1xuICAgICAgICB0aGlzLnNpbS50cmlnZ2VyVm9sY2FubygpO1xuICAgICAgICB0aGlzLnNjZW5lLm1hcmtEaXJ0eSgpO1xuICAgICAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnbCcgfHwgZXYua2V5ID09PSAnTCcpIHtcbiAgICAgICAgdGhpcy50b2dnbGVEcmF3ZXIodGhpcy5sZWdlbmREcmF3ZXIpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdtJyB8fCBldi5rZXkgPT09ICdNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8gT24nO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPj0gJzEnICYmIGV2LmtleSA8PSAnNycpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGV2LmtleSkgLSAxO1xuICAgICAgICBjb25zdCB0b29sID0gQ0xJTUFURV9UT09MU1tpZHhdO1xuICAgICAgICBpZiAodG9vbCkgdGhpcy5zZWxlY3RUb29sKHRvb2wuaWQpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuY2xvc2VEcmF3ZXJzKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc1RpdGxlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZS5pc1RpdGxlU2NyZWVuKSByZXR1cm47XG4gICAgdGhpcy5zY2VuZS5pc1RpdGxlU2NyZWVuID0gZmFsc2U7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIHRoaXMudG9wQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICB0aGlzLm1pZExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICB0aGlzLm9uU3RhcnRDYWxsYmFjaygpO1xuICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgJ1NjdWxwdCBtb3VudGFpbnMsIG9jZWFuIGN1cnJlbnRzLCBvciBmbGlwIHdpbmRzXHUyMDE0dGhlbiBzd2l0Y2ggdG8gSG91c2luZyAmIENyb3BzIHRvIGFkYXB0IHNldHRsZW1lbnRzIScsXG4gICAgICAnaW5mbycsXG4gICAgKTtcbiAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuYWN0aXZlVG9vbCA9IHRvb2w7XG4gICAgZm9yIChjb25zdCBbaWQsIGJ0bl0gb2YgdGhpcy50b29sQnV0dG9ucy5lbnRyaWVzKCkpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpZCA9PT0gdG9vbCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFwcGx5UHJlc2V0KHByZXNldDogUHJlc2V0SWQpOiB2b2lkIHtcbiAgICB0aGlzLnNpbS5hcHBseVByZXNldChwcmVzZXQsIHRydWUpO1xuICAgIHRoaXMuc2NlbmUubWFya0RpcnR5KCk7XG4gICAgdGhpcy5yZWZyZXNoSFVEKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlRHJhd2VycygpOiB2b2lkIHtcbiAgICB0aGlzLmxlZ2VuZERyYXdlci5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy5nb2Fsc0RyYXdlci5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy5wcmVzZXRzRHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlRHJhd2VyKHRhcmdldDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCB3YXNIaWRkZW4gPSB0YXJnZXQuY2xhc3NMaXN0LmNvbnRhaW5zKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy5jbG9zZURyYXdlcnMoKTtcbiAgICBpZiAod2FzSGlkZGVuKSB7XG4gICAgICB0YXJnZXQuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnd2FybicgfCAndm9sY2FubycgPSAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc05hbWUgPSBgdmlzaWJsZSAke2tpbmR9YDtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgNDIwMCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSW5zcGVjdG9yKHRpbGU6IFRpbGVEYXRhIHwgbnVsbCk6IHZvaWQge1xuICAgIGlmICghdGlsZSkge1xuICAgICAgdGhpcy5pbnNwZWN0b3JDYXJkLmNsYXNzTGlzdC5hZGQoJ2VtcHR5Jyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuaW5zcGVjdG9yQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdlbXB0eScpO1xuICAgIGNvbnN0IGJEZWYgPSBCSU9NRVNbdGlsZS5iaW9tZV07XG4gICAgdGhpcy5pbnNwU3dhdGNoLnN0eWxlLmJhY2tncm91bmQgPSBiRGVmLmNvbG9ySGV4O1xuICAgIHRoaXMuaW5zcE5hbWUudGV4dENvbnRlbnQgPSBiRGVmLm5hbWU7XG4gICAgdGhpcy5pbnNwQ29kZS50ZXh0Q29udGVudCA9IGJEZWYuY29kZTtcbiAgICB0aGlzLmluc3BUZW1wLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZCh0aWxlLnRlbXBDKX1cdTAwQjBDYDtcbiAgICB0aGlzLmluc3BSYWluLnRleHRDb250ZW50ID0gYCR7dGlsZS5yYWluTW19IG1tYDtcblxuICAgIGNvbnN0IGxhdExhYmVsID1cbiAgICAgIHRpbGUubGF0RGVnID09PSAwXG4gICAgICAgID8gJzBcdTAwQjAgRXEnXG4gICAgICAgIDogdGlsZS5sYXREZWcgPiAwXG4gICAgICAgICAgPyBgJHt0aWxlLmxhdERlZ31cdTAwQjBOYFxuICAgICAgICAgIDogYCR7TWF0aC5hYnModGlsZS5sYXREZWcpfVx1MDBCMFNgO1xuICAgIHRoaXMuaW5zcExhdC50ZXh0Q29udGVudCA9IGxhdExhYmVsO1xuXG4gICAgY29uc3QgZWxldk1ldGVycyA9ICF0aWxlLmlzTGFuZCA/IDAgOiB0aWxlLmVsZXZhdGlvbiA9PT0gMSA/IDM1MCA6IHRpbGUuZWxldmF0aW9uID09PSAyID8gMjIwMCA6IDQxMDA7XG4gICAgdGhpcy5pbnNwRWxldi50ZXh0Q29udGVudCA9IGAke2VsZXZNZXRlcnN9IG1gO1xuXG4gICAgY29uc3QgdGFnczogQXJyYXk8eyB0ZXh0OiBzdHJpbmc7IGNsczogc3RyaW5nIH0+ID0gW107XG4gICAgaWYgKHRpbGUuaXNXaW5kd2FyZCkgdGFncy5wdXNoKHsgdGV4dDogJ09yb2dyYXBoaWMgUmFpbicsIGNsczogJycgfSk7XG4gICAgaWYgKHRpbGUuaXNSYWluU2hhZG93KSB0YWdzLnB1c2goeyB0ZXh0OiAnUmFpbiBTaGFkb3cnLCBjbHM6ICdkcnknIH0pO1xuICAgIGlmICh0aWxlLndhcm1DdXJyZW50TmVhciB8fCB0aWxlLmN1cnJlbnQgPT09ICd3YXJtJykgdGFncy5wdXNoKHsgdGV4dDogJ1dhcm0gQ3VycmVudCcsIGNsczogJ3dhcm0nIH0pO1xuICAgIGlmICh0aWxlLmNvbGRDdXJyZW50TmVhciB8fCB0aWxlLmN1cnJlbnQgPT09ICdjb2xkJykgdGFncy5wdXNoKHsgdGV4dDogJ0NvbGQgQ3VycmVudCcsIGNsczogJycgfSk7XG4gICAgaWYgKHRpbGUudm9sY2FuaWNDb29saW5nID4gMC41KSB0YWdzLnB1c2goeyB0ZXh0OiBgQXNoIC0ke01hdGgucm91bmQodGlsZS52b2xjYW5pY0Nvb2xpbmcpfVx1MDBCMENgLCBjbHM6ICd3YXJtJyB9KTtcbiAgICBpZiAodGlsZS5pc1ZvbGNhbm8pIHRhZ3MucHVzaCh7IHRleHQ6ICdWb2xjYW5vIFBlYWsnLCBjbHM6ICd3YXJtJyB9KTtcblxuICAgIGlmICh0aWxlLmFkYXB0YXRpb24pIHtcbiAgICAgIGNvbnN0IGFEZWYgPSBBREFQVEFUSU9OU1t0aWxlLmFkYXB0YXRpb25dO1xuICAgICAgY29uc3Qgc3RhdHVzVGV4dCA9XG4gICAgICAgIHRpbGUuYWRhcHRhdGlvblN0YXR1cyA9PT0gJ3Rocml2aW5nJ1xuICAgICAgICAgID8gYCR7YURlZi5zaG9ydE5hbWV9OiBUaHJpdmluZ2BcbiAgICAgICAgICA6IHRpbGUuYWRhcHRhdGlvblN0YXR1cyA9PT0gJ2NvbXBhdGlibGUnXG4gICAgICAgICAgICA/IGAke2FEZWYuc2hvcnROYW1lfTogTWlsZCBGaXRgXG4gICAgICAgICAgICA6IGAke2FEZWYuc2hvcnROYW1lfTogU3RyZXNzZWRgO1xuICAgICAgdGFncy5wdXNoKHtcbiAgICAgICAgdGV4dDogc3RhdHVzVGV4dCxcbiAgICAgICAgY2xzOiB0aWxlLmFkYXB0YXRpb25TdGF0dXMgPT09ICd0aHJpdmluZycgPyAnZ29vZCcgOiAnZHJ5JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuaW5zcFRhZ3MuaW5uZXJIVE1MID0gdGFnc1xuICAgICAgLm1hcCgodGcpID0+IGA8c3BhbiBjbGFzcz1cImluc3AtdGFnICR7dGcuY2xzfVwiPiR7dGcudGV4dH08L3NwYW4+YClcbiAgICAgIC5qb2luKCcnKTtcbiAgfVxuXG4gIHB1YmxpYyByZWZyZXNoSFVEKCk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNpbS5zdGF0cy5zY29yZSk7XG4gICAgdGhpcy5iaW9tZXNFbC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnN0YXRzLmFjdGl2ZUJpb21lcy5sZW5ndGh9LzhgO1xuICAgIHRoaXMucGxheVBhdXNlQnRuLnRleHRDb250ZW50ID0gdGhpcy5zaW0ucGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIHRoaXMucGxheVBhdXNlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2ltLnBhdXNlZCk7XG5cbiAgICBpZiAodGhpcy5zaW0udm9sY2Fuby5hY3RpdmUpIHtcbiAgICAgIHRoaXMudm9sY2Fub1BpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgICAgdGhpcy52b2xjYW5vVGltZXJFbC50ZXh0Q29udGVudCA9IGAke01hdGguY2VpbCh0aGlzLnNpbS52b2xjYW5vLnJlbWFpbmluZ1NlYyl9c2A7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudm9sY2Fub1BpbGwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIH1cblxuICAgIGNvbnN0IGRvbmVDb3VudCA9IHRoaXMuc2ltLmdvYWxzLmZpbHRlcigoZykgPT4gZy5jb21wbGV0ZWQpLmxlbmd0aDtcbiAgICBjb25zdCBuZXh0R29hbCA9IHRoaXMuc2ltLmdldE5leHRHb2FsKCk7XG4gICAgdGhpcy5nb2FsU3VtbWFyeUVsLnRleHRDb250ZW50ID0gbmV4dEdvYWxcbiAgICAgID8gYEdvYWwgJHtkb25lQ291bnQgKyAxfS8ke3RoaXMuc2ltLmdvYWxzLmxlbmd0aH06ICR7bmV4dEdvYWwudGl0bGV9YFxuICAgICAgOiBgQWxsICR7dGhpcy5zaW0uZ29hbHMubGVuZ3RofSBBdGxhcyBHb2FscyBNYXN0ZXJlZCFgO1xuXG4gICAgdGhpcy5nb2Fsc0xpc3RFbC5pbm5lckhUTUwgPSB0aGlzLnNpbS5nb2Fsc1xuICAgICAgLm1hcChcbiAgICAgICAgKGcpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdvYWwtaXRlbSAke2cuY29tcGxldGVkID8gJ2RvbmUnIDogJyd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdvYWwtY2hlY2tcIj4ke2cuY29tcGxldGVkID8gJ1x1MjcxMycgOiAnJ308L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtd2VpZ2h0OjcwMDtjb2xvcjoke2cuY29tcGxldGVkID8gJyNiYmY3ZDAnIDogJyNmZmYnfTtcIj4ke2cudGl0bGV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExLjVweDtjb2xvcjojOWRiOGQ0O21hcmdpbi10b3A6MnB4O1wiPiR7Zy5oaW50fTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElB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Q04sVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsUUFBUTtBQUFBLE1BQ04sSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsSUFDWjtBQUFBLEVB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UUFBUSxLQUFLLE9BQU8sT0FBTyxNQUFNO0FBQ3hDLFVBQUksZUFBZTtBQUNuQix1QkFBaUIsT0FBTyxFQUFFLHFCQUFxQixpQkFBaUIsRUFBRSxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFBQSxJQUM3RixDQUFDO0FBR0QsV0FBTyxZQUFZLE1BQU07QUFDdkIsVUFBSSxDQUFDLE1BQU0sZUFBZTtBQUN4QixZQUFJLFdBQVc7QUFBQSxNQUNqQjtBQUFBLElBQ0YsR0FBRyxHQUFHO0FBR04sV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixjQUFNLFNBQTJDLE1BQU0sZ0JBQWdCLFVBQVU7QUFDakYsZUFBTztBQUFBLFVBQ0w7QUFBQSxVQUNBLE9BQU8sSUFBSSxNQUFNO0FBQUEsVUFDakIsV0FBVyxJQUFJLE1BQU07QUFBQSxVQUNyQixPQUFPO0FBQUEsVUFDUCxRQUFRLElBQUk7QUFBQSxVQUNaLFlBQVksTUFBTTtBQUFBLFVBQ2xCLGNBQWMsSUFBSSxNQUFNLGFBQWE7QUFBQSxVQUNyQyxxQkFBcUIsSUFBSSxNQUFNO0FBQUEsVUFDL0IsZUFBZSxJQUFJLFFBQVE7QUFBQSxVQUMzQixnQkFBZ0IsSUFBSSxNQUFNLE9BQU8sQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFO0FBQUEsVUFDckQsUUFBUSxFQUFFLEdBQUcsSUFBSSxRQUFRLEtBQUssR0FBRyxJQUFJLFFBQVEsSUFBSTtBQUFBLFFBQ25EO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsR0FBRyxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxjQUFNLFVBQVU7QUFDaEIsWUFBSSxXQUFXO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFNBQVM7QUFDYixZQUFJLFdBQVc7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksU0FBUztBQUNiLFlBQUksV0FBVztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLFlBQUksZUFBZTtBQUNuQixjQUFNLFVBQVU7QUFDaEIsWUFBSSxXQUFXO0FBQUEsTUFDakI7QUFBQSxNQUNBLFdBQVcsTUFBYztBQUN2QixZQUFJLFdBQVcsSUFBSTtBQUFBLE1BQ3JCO0FBQUEsTUFDQSxZQUFZLFFBQWtCO0FBQzVCLFlBQUksWUFBWSxNQUFNO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=

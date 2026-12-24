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

  // ../tmp/pf-build-phaser-shim-Uv32jN/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Uv32jN/phaser-global-shim.cjs"(exports, module) {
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
  var SFX_TRACKS = {
    bgm: "assets/audio/valley_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    water: "assets/audio/sfx_water.wav",
    rain: "assets/audio/sfx_rain.wav",
    trade: "assets/audio/sfx_trade.wav",
    success: "assets/audio/sfx_success.wav",
    alert: "assets/audio/sfx_alert.wav",
    season: "assets/audio/sfx_season.wav"
  };
  var ValleyAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "valley_water_commons_muted",
        defaultSfxMinGapMs: 60
      });
    }
    async init() {
      if (this.loaded) return;
      try {
        await this.manager.load(SFX_TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      } else if (!this.bgmStarted) {
        this.init().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
          }
        });
      }
    }
    play(key, volume = 0.7) {
      if (!this.loaded) return;
      this.manager.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/CutawayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/simulation.ts
  var TOWN_EXTRACTION_M3 = 9500;
  var AQUIFER_MAX_M3 = 26e4;
  var AQUIFER_MIN_M3 = 4e4;
  var TOWN_WELL_DEPTH_M = 28;
  var MAX_YEARS = 10;
  var WEATHER_SCHEDULE = [
    { weather: "normal", rechargeM3: 72e3, label: "Normal Rain" },
    { weather: "dry", rechargeM3: 54e3, label: "Dry Spell" },
    { weather: "wet", rechargeM3: 92e3, label: "Wet Season" },
    { weather: "normal", rechargeM3: 74e3, label: "Normal Rain" },
    { weather: "drought", rechargeM3: 44e3, label: "Severe Drought" },
    { weather: "normal", rechargeM3: 75e3, label: "Normal Rain" },
    { weather: "wet", rechargeM3: 95e3, label: "Wet Season" },
    { weather: "dry", rechargeM3: 56e3, label: "Dry Spell" },
    { weather: "drought", rechargeM3: 46e3, label: "Severe Drought" },
    { weather: "normal", rechargeM3: 78e3, label: "Normal Rain" }
  ];
  function getWeatherInfo(year) {
    const idx = Math.max(0, Math.min(WEATHER_SCHEDULE.length - 1, year - 1));
    return WEATHER_SCHEDULE[idx];
  }
  function computeDepthFromVolume(volumeM3) {
    const clamped = Math.max(AQUIFER_MIN_M3, Math.min(AQUIFER_MAX_M3, volumeM3));
    const ratio = (AQUIFER_MAX_M3 - clamped) / (AQUIFER_MAX_M3 - AQUIFER_MIN_M3);
    return Math.round((12 + ratio * 40) * 10) / 10;
  }
  function computeWellStatus(depthM) {
    if (depthM >= TOWN_WELL_DEPTH_M) return "dry";
    if (depthM >= TOWN_WELL_DEPTH_M - 2.2) return "low";
    return "healthy";
  }
  function computeFarmAreaM2(farm) {
    if (farm.irrigationType === "pivot") {
      const r = farm.radiusM ?? 100;
      return Math.round(Math.PI * r * r);
    }
    const l = farm.lengthM ?? 150;
    const w = farm.widthM ?? 100;
    return Math.round(l * w);
  }
  function computeFarmNetVolumeM3(farm) {
    return Math.round(computeFarmAreaM2(farm) * farm.targetDepthM);
  }
  function estimateFarmGrossExtractionM3(farm, policy) {
    if (farm.viability <= 0) return 0;
    const netTarget = computeFarmNetVolumeM3(farm);
    const wasteFactor = farm.verifiedThisYear ? 1 : 1.12;
    let plannedGross = netTarget / farm.efficiency * farm.allocationPct * wasteFactor;
    if (plannedGross > farm.quotaM3 && policy.excessPrice > 0.35) {
      const priceDamp = Math.min(0.16, (policy.excessPrice - 0.35) * 0.24);
      plannedGross *= 1 - priceDamp;
    }
    if (policy.emergencyCapPct > 0) {
      plannedGross *= 1 - policy.emergencyCapPct / 100;
    }
    return Math.round(plannedGross);
  }
  function estimateValleyTotals(state2) {
    const farmExtractionM3 = state2.farms.reduce(
      (sum, f) => sum + estimateFarmGrossExtractionM3(f, state2.policy),
      0
    );
    const townExtractionM3 = TOWN_EXTRACTION_M3;
    const grossTotal = farmExtractionM3 + townExtractionM3;
    const catchmentOffsetM3 = Math.min(
      state2.policy.catchmentStoredM3,
      Math.round(farmExtractionM3 * 0.45)
    );
    const totalExtractionM3 = Math.max(0, grossTotal - catchmentOffsetM3);
    const expectedRechargeM3 = state2.expectedRechargeM3;
    const netBalanceM3 = expectedRechargeM3 - totalExtractionM3;
    return {
      farmExtractionM3,
      townExtractionM3,
      catchmentOffsetM3,
      totalExtractionM3,
      expectedRechargeM3,
      netBalanceM3
    };
  }
  function verifyFarmCalculation(farm, enteredAreaM2, enteredVolumeM3) {
    const exactArea = computeFarmAreaM2(farm);
    const exactVolume = computeFarmNetVolumeM3(farm);
    const areaErr = Math.abs(enteredAreaM2 - exactArea) / Math.max(1, exactArea);
    const volErr = Math.abs(enteredVolumeM3 - exactVolume) / Math.max(1, exactVolume);
    if (areaErr <= 0.025 && volErr <= 0.025) {
      return {
        ok: true,
        exactArea,
        exactVolume,
        message: `Verified! Exact crop water need is ${exactVolume.toLocaleString()} m\xB3. Over-watering waste (-12%) eliminated!`
      };
    }
    if (areaErr > 0.025) {
      const formulaHint = farm.irrigationType === "pivot" ? `Area = \u03C0 \xD7 ${farm.radiusM}\xB2 \u2248 ${exactArea.toLocaleString()} m\xB2` : `Area = ${farm.lengthM} \xD7 ${farm.widthM} = ${exactArea.toLocaleString()} m\xB2`;
      return {
        ok: false,
        exactArea,
        exactVolume,
        message: `Check your Area calculation. Hint: ${formulaHint}.`
      };
    }
    return {
      ok: false,
      exactArea,
      exactVolume,
      message: `Area looks right! Now multiply Area \xD7 Depth (${farm.targetDepthM} m) for Volume in m\xB3.`
    };
  }
  function generateMarketOffers(state2) {
    const offers = [];
    const surplusFarms = state2.farms.filter((f) => {
      const need = estimateFarmGrossExtractionM3(f, state2.policy);
      return f.viability > 0 && f.quotaM3 - need >= 2e3;
    });
    const deficitFarms = state2.farms.filter((f) => {
      const need = estimateFarmGrossExtractionM3(f, state2.policy);
      return f.viability > 0 && need - f.quotaM3 >= 2e3;
    });
    if (surplusFarms.length > 0 && deficitFarms.length > 0) {
      const seller = surplusFarms[0];
      const buyer = deficitFarms[0];
      const sellerSurplus = seller.quotaM3 - estimateFarmGrossExtractionM3(seller, state2.policy);
      const buyerDeficit = estimateFarmGrossExtractionM3(buyer, state2.policy) - buyer.quotaM3;
      const volumeM3 = Math.max(2e3, Math.round(Math.min(sellerSurplus, buyerDeficit, 6e3) / 500) * 500);
      const clearingPrice = Math.round((state2.policy.basePrice + state2.policy.excessPrice) * 0.5 * 100) / 100;
      offers.push({
        id: `trade_y${state2.year}_1`,
        sellerFarmId: seller.id,
        buyerFarmId: buyer.id,
        volumeM3,
        pricePerM3: clearingPrice,
        executed: false
      });
    } else if (state2.farms.length >= 3) {
      const seller = state2.farms[1];
      const buyer = state2.farms[2];
      if (seller.quotaM3 >= 11e3 && seller.viability > 0 && buyer.viability > 0) {
        const clearingPrice = Math.round((state2.policy.basePrice + state2.policy.excessPrice) * 0.48 * 100) / 100;
        offers.push({
          id: `trade_y${state2.year}_peer`,
          sellerFarmId: seller.id,
          buyerFarmId: buyer.id,
          volumeM3: 2500,
          pricePerM3: clearingPrice,
          executed: false
        });
      }
    }
    return offers;
  }
  function createInitialGameState(bestScore = 0) {
    const initialAquiferVol = 185e3;
    const depthM = computeDepthFromVolume(initialAquiferVol);
    const w1 = getWeatherInfo(1);
    const farms = [
      {
        id: "north_pivot",
        name: "North Pivot Farm",
        cropName: "Winter Wheat",
        irrigationType: "pivot",
        radiusM: 120,
        targetDepthM: 0.4,
        efficiency: 0.78,
        allocationPct: 1,
        verifiedThisYear: false,
        quotaM3: 24e3,
        viability: 86,
        lastYieldPct: 92,
        lastExtractionM3: 23200,
        canRetrofitDrip: true
      },
      {
        id: "meadow_drip",
        name: "Meadow Drip Farm",
        cropName: "Orchard & Greens",
        irrigationType: "drip",
        lengthM: 180,
        widthM: 110,
        targetDepthM: 0.5,
        efficiency: 0.94,
        allocationPct: 1,
        verifiedThisYear: false,
        quotaM3: 15e3,
        viability: 90,
        lastYieldPct: 96,
        lastExtractionM3: 10532,
        canRetrofitDrip: false
      },
      {
        id: "sunridge_pivot",
        name: "Sunridge Pivot Farm",
        cropName: "Valley Alfalfa",
        irrigationType: "pivot",
        radiusM: 140,
        targetDepthM: 0.45,
        efficiency: 0.78,
        allocationPct: 1,
        verifiedThisYear: false,
        quotaM3: 28e3,
        viability: 84,
        lastYieldPct: 94,
        lastExtractionM3: 35524,
        canRetrofitDrip: true
      }
    ];
    const policy = {
      basePrice: 0.12,
      excessPrice: 0.45,
      emergencyCapPct: 0,
      catchmentLevel: 1,
      catchmentStoredM3: 4e3,
      catchmentCapacityM3: 8e3
    };
    const aquifer = {
      volumeM3: initialAquiferVol,
      maxVolumeM3: AQUIFER_MAX_M3,
      minVolumeM3: AQUIFER_MIN_M3,
      waterTableDepthM: depthM,
      townWellDepthM: TOWN_WELL_DEPTH_M,
      consecutiveDryYears: 0,
      townWellStatus: computeWellStatus(depthM)
    };
    const state2 = {
      screen: "title",
      year: 1,
      maxYears: MAX_YEARS,
      weather: w1.weather,
      expectedRechargeM3: w1.rechargeM3,
      score: 0,
      bestScore,
      lives: 2,
      valleyCredits: 22e3,
      communityHealth: 92,
      aquifer,
      policy,
      farms,
      marketOffers: [],
      selectedFarmId: "north_pivot",
      activeDrawer: null,
      isSimulatingYear: false,
      lastReport: null,
      endReason: "",
      grade: "B",
      verifiedCalculationsTotal: 0,
      tradesCompletedTotal: 0
    };
    state2.marketOffers = generateMarketOffers(state2);
    return state2;
  }
  function executeMarketTrade(state2, offerId) {
    const offer = state2.marketOffers.find((o) => o.id === offerId && !o.executed);
    if (!offer) return false;
    const seller = state2.farms.find((f) => f.id === offer.sellerFarmId);
    const buyer = state2.farms.find((f) => f.id === offer.buyerFarmId);
    if (!seller || !buyer) return false;
    seller.quotaM3 = Math.max(4e3, seller.quotaM3 - offer.volumeM3);
    buyer.quotaM3 += offer.volumeM3;
    seller.viability = Math.min(100, seller.viability + 5);
    buyer.viability = Math.min(100, buyer.viability + 4);
    offer.executed = true;
    state2.tradesCompletedTotal += 1;
    state2.score += 150;
    return true;
  }
  function upgradeCatchment(state2) {
    if (state2.policy.catchmentLevel >= 3) return { ok: false, cost: 0 };
    const cost = state2.policy.catchmentLevel === 1 ? 8500 : 12e3;
    if (state2.valleyCredits < cost) return { ok: false, cost };
    state2.valleyCredits -= cost;
    state2.policy.catchmentLevel += 1;
    state2.policy.catchmentCapacityM3 = state2.policy.catchmentLevel * 8e3;
    state2.policy.catchmentStoredM3 = Math.min(
      state2.policy.catchmentCapacityM3,
      state2.policy.catchmentStoredM3 + 3500
    );
    state2.score += 250;
    return { ok: true, cost };
  }
  function retrofitFarmToDrip(state2, farmId) {
    const farm = state2.farms.find((f) => f.id === farmId);
    const cost = 9500;
    if (!farm || !farm.canRetrofitDrip || state2.valleyCredits < cost) {
      return { ok: false, cost };
    }
    state2.valleyCredits -= cost;
    const oldArea = computeFarmAreaM2(farm);
    const rectArea = Math.round(oldArea * 0.92);
    const lengthM = Math.round(Math.sqrt(rectArea * 1.25) / 10) * 10;
    const widthM = Math.round(rectArea / lengthM / 10) * 10;
    farm.irrigationType = "drip";
    farm.radiusM = void 0;
    farm.lengthM = lengthM;
    farm.widthM = widthM;
    farm.efficiency = 0.94;
    farm.canRetrofitDrip = false;
    farm.verifiedThisYear = false;
    farm.viability = Math.min(100, farm.viability + 8);
    state2.score += 350;
    return { ok: true, cost };
  }
  function setEmergencyCap(state2, level) {
    state2.policy.emergencyCapPct = level;
  }
  function simulateYearStep(state2) {
    const wInfo = getWeatherInfo(state2.year);
    const rainfallRechargeM3 = wInfo.rechargeM3;
    const capturePerLevel = wInfo.weather === "wet" ? 6e3 : wInfo.weather === "normal" ? 4e3 : wInfo.weather === "dry" ? 1800 : 600;
    const rawCapture = capturePerLevel * state2.policy.catchmentLevel;
    const spaceAvail = state2.policy.catchmentCapacityM3 - state2.policy.catchmentStoredM3;
    const catchmentCapturedM3 = Math.min(spaceAvail, rawCapture);
    state2.policy.catchmentStoredM3 += catchmentCapturedM3;
    let totalFarmExtraction = 0;
    let totalRevenue = 0;
    let totalYield = 0;
    let activeFarms = 0;
    for (const farm of state2.farms) {
      if (farm.viability <= 0) {
        farm.lastExtractionM3 = 0;
        farm.lastYieldPct = 0;
        continue;
      }
      activeFarms += 1;
      const grossExt = estimateFarmGrossExtractionM3(farm, state2.policy);
      farm.lastExtractionM3 = grossExt;
      totalFarmExtraction += grossExt;
      const netTarget = computeFarmNetVolumeM3(farm);
      const effectiveDelivered = grossExt * farm.efficiency * (farm.verifiedThisYear ? 1 : 0.91);
      const ratio = effectiveDelivered / Math.max(1, netTarget);
      let yieldPct = ratio >= 1 ? 100 : Math.max(35, Math.round(ratio * 100));
      if (farm.verifiedThisYear) {
        yieldPct = Math.min(100, yieldPct + 4);
      }
      farm.lastYieldPct = yieldPct;
      totalYield += yieldPct;
      const baseVol = Math.min(grossExt, farm.quotaM3);
      const excessVol = Math.max(0, grossExt - farm.quotaM3);
      const waterBill = baseVol * state2.policy.basePrice + excessVol * state2.policy.excessPrice;
      totalRevenue += Math.round(waterBill);
      const cropIncome = yieldPct / 100 * (netTarget * 0.28);
      const margin = cropIncome - waterBill;
      let deltaV = margin >= 0 ? Math.min(6, Math.round(margin / 1200)) : Math.max(-18, Math.round(margin / 600));
      if (state2.policy.emergencyCapPct === 30) deltaV -= 3;
      farm.viability = Math.max(0, Math.min(100, farm.viability + deltaV));
    }
    const catchmentUsedM3 = Math.min(
      state2.policy.catchmentStoredM3,
      Math.round(totalFarmExtraction * 0.45)
    );
    state2.policy.catchmentStoredM3 -= catchmentUsedM3;
    const netGroundwaterExtraction = Math.max(
      0,
      totalFarmExtraction + TOWN_EXTRACTION_M3 - catchmentUsedM3
    );
    const netAquiferChangeM3 = rainfallRechargeM3 - netGroundwaterExtraction;
    state2.aquifer.volumeM3 = Math.max(
      AQUIFER_MIN_M3,
      Math.min(AQUIFER_MAX_M3, state2.aquifer.volumeM3 + netAquiferChangeM3)
    );
    state2.aquifer.waterTableDepthM = computeDepthFromVolume(state2.aquifer.volumeM3);
    state2.aquifer.townWellStatus = computeWellStatus(state2.aquifer.waterTableDepthM);
    const townShortage = state2.aquifer.townWellStatus === "dry";
    if (townShortage) {
      state2.aquifer.consecutiveDryYears += 1;
      state2.communityHealth = Math.max(0, state2.communityHealth - 26);
      state2.lives = Math.max(0, 2 - state2.aquifer.consecutiveDryYears);
    } else {
      state2.aquifer.consecutiveDryYears = 0;
      state2.lives = 2;
      const heal = state2.aquifer.townWellStatus === "healthy" ? 5 : 0;
      const capPenalty = state2.policy.emergencyCapPct === 30 ? -4 : state2.policy.emergencyCapPct === 15 ? -1 : 0;
      state2.communityHealth = Math.max(0, Math.min(100, state2.communityHealth + heal + capPenalty));
    }
    const upkeep = 2400;
    const netCredits = totalRevenue - upkeep;
    state2.valleyCredits = Math.max(0, state2.valleyCredits + netCredits);
    const avgYieldPct = activeFarms > 0 ? Math.round(totalYield / activeFarms) : 0;
    const yearScore = (townShortage ? 0 : 400) + Math.round(avgYieldPct * 3) + (netAquiferChangeM3 >= 0 ? 250 : 0) + state2.farms.filter((f) => f.verifiedThisYear).length * 120;
    state2.score += yearScore;
    if (state2.score > state2.bestScore) {
      state2.bestScore = state2.score;
    }
    const sign = netAquiferChangeM3 >= 0 ? "+" : "";
    const summaryText = townShortage ? `Recharge ${rainfallRechargeM3.toLocaleString()} m\xB3 vs. Pumping ${netGroundwaterExtraction.toLocaleString()} m\xB3 (${sign}${netAquiferChangeM3.toLocaleString()} m\xB3). Water table fell to ${state2.aquifer.waterTableDepthM.toFixed(1)} m \u2014 BELOW shallow town wells!` : `Recharge ${rainfallRechargeM3.toLocaleString()} m\xB3 vs. Pumping ${netGroundwaterExtraction.toLocaleString()} m\xB3 (${sign}${netAquiferChangeM3.toLocaleString()} m\xB3). Catchment offset ${catchmentUsedM3.toLocaleString()} m\xB3. Avg crop yield: ${avgYieldPct}%.`;
    const report = {
      year: state2.year,
      weather: wInfo.weather,
      rainfallRechargeM3,
      catchmentCapturedM3,
      catchmentUsedM3,
      farmExtractionM3: totalFarmExtraction,
      townExtractionM3: TOWN_EXTRACTION_M3,
      netAquiferChangeM3,
      revenueCredits: netCredits,
      avgYieldPct,
      townShortage,
      summaryText
    };
    state2.lastReport = report;
    const viableFarmsCount = state2.farms.filter((f) => f.viability > 0).length;
    if (state2.aquifer.consecutiveDryYears >= 2) {
      state2.screen = "gameover";
      state2.endReason = "Willow Creek\u2019s shallow town wells remained dry for 2 consecutive years, triggering a valley-wide water emergency.";
      state2.grade = "F";
    } else if (state2.communityHealth <= 0) {
      state2.screen = "gameover";
      state2.endReason = "Community health collapsed due to sustained water shortages and hardship.";
      state2.grade = "F";
    } else if (viableFarmsCount === 0) {
      state2.screen = "gameover";
      state2.endReason = "All valley farms went bankrupt under unsustainable water pricing or cutbacks.";
      state2.grade = "F";
    } else if (state2.year >= state2.maxYears) {
      state2.screen = "victory";
      const healthyBonus = state2.aquifer.townWellStatus === "healthy" && state2.communityHealth >= 80 && viableFarmsCount === 3;
      state2.grade = healthyBonus && state2.score >= 5200 ? "S" : state2.aquifer.townWellStatus === "healthy" && state2.score >= 4200 ? "A" : state2.aquifer.townWellStatus !== "dry" ? "B" : "C";
      state2.endReason = `You guided Willow Creek Valley through all ${state2.maxYears} years with ${viableFarmsCount}/3 thriving farms and a ${state2.aquifer.waterTableDepthM.toFixed(1)} m water table!`;
    } else {
      state2.year += 1;
      const nextW = getWeatherInfo(state2.year);
      state2.weather = nextW.weather;
      state2.expectedRechargeM3 = nextW.rechargeM3;
      for (const f of state2.farms) {
        f.verifiedThisYear = false;
        if (state2.year % 2 === 0) {
          f.targetDepthM = Math.round((f.targetDepthM + (f.id === "meadow_drip" ? -0.05 : 0.05)) * 100) / 100;
        } else {
          f.targetDepthM = f.id === "north_pivot" ? 0.4 : f.id === "meadow_drip" ? 0.5 : 0.45;
        }
      }
      state2.marketOffers = generateMarketOffers(state2);
    }
    return report;
  }

  // src/CutawayScene.ts
  var CutawayScene = class extends import_phaser.default.Scene {
    gameState;
    callbacks;
    skyImage;
    weatherTint;
    cutawayGfx;
    waterGfx;
    flowGfx;
    rainGfx;
    landmarks = [];
    depthLabels = [];
    townThresholdLabel;
    aquiferBannerText;
    displayDepthM = 25.6;
    simTime = 0;
    yearAnimTimer = 0;
    rainDrops = [];
    resizeHandler;
    constructor() {
      super({ key: "CutawayScene" });
    }
    setContext(state2, callbacks) {
      this.gameState = state2;
      this.callbacks = callbacks;
      this.displayDepthM = state2.aquifer.waterTableDepthM;
    }
    preload() {
      this.load.image("valley_sky", "assets/backgrounds/valley_sky.png");
      this.load.image("town_cluster", "assets/sprites/town_cluster.png");
      this.load.image("farm_pivot", "assets/sprites/farm_pivot.png");
      this.load.image("farm_drip", "assets/sprites/farm_drip.png");
      this.load.image("catchment_basin", "assets/sprites/catchment_basin.png");
    }
    create() {
      this.landmarks = [];
      this.depthLabels = [];
      this.simTime = 0;
      this.yearAnimTimer = 0;
      this.skyImage = this.add.image(0, 0, "valley_sky").setOrigin(0.5, 0.62).setDepth(0);
      this.weatherTint = this.add.rectangle(0, 0, 100, 100, 0, 0).setOrigin(0, 0).setDepth(1);
      this.cutawayGfx = this.add.graphics().setDepth(3);
      this.waterGfx = this.add.graphics().setDepth(4);
      this.flowGfx = this.add.graphics().setDepth(6);
      this.rainGfx = this.add.graphics().setDepth(12);
      const configs = [
        {
          id: "town",
          tex: "town_cluster",
          normX: 0.12,
          title: "Willow Creek",
          sub: "Wells: 28m",
          onClick: () => this.callbacks?.onSelectTown()
        },
        {
          id: "north_pivot",
          tex: "farm_pivot",
          normX: 0.32,
          title: "North Pivot",
          sub: "Circle r=120m",
          onClick: () => this.callbacks?.onSelectFarm("north_pivot")
        },
        {
          id: "meadow_drip",
          tex: "farm_drip",
          normX: 0.52,
          title: "Meadow Drip",
          sub: "Rect 180\xD7110m",
          onClick: () => this.callbacks?.onSelectFarm("meadow_drip")
        },
        {
          id: "sunridge_pivot",
          tex: "farm_pivot",
          normX: 0.72,
          title: "Sunridge Pivot",
          sub: "Circle r=140m",
          onClick: () => this.callbacks?.onSelectFarm("sunridge_pivot")
        },
        {
          id: "catchment",
          tex: "catchment_basin",
          normX: 0.89,
          title: "Catchment",
          sub: "Rain Storage",
          onClick: () => this.callbacks?.onSelectCatchment()
        }
      ];
      for (const cfg of configs) {
        const sprite = this.add.image(0, 0, cfg.tex).setOrigin(0.5, 0.95).setDepth(5).setInteractive({ useHandCursor: true });
        if (cfg.id === "sunridge_pivot") {
          sprite.setTint(16182488);
        }
        const labelBg = this.add.graphics().setDepth(8);
        const labelText = this.add.text(0, 0, cfg.title, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5).setDepth(9);
        const subText = this.add.text(0, 0, cfg.sub, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "10px",
          color: "#bfe8ff"
        }).setOrigin(0.5, 0.5).setDepth(9);
        sprite.on("pointerdown", () => {
          if (this.gameState.screen === "playing") {
            cfg.onClick();
          }
        });
        sprite.on("pointerover", () => {
          if (this.gameState.screen === "playing") {
            sprite.setScale(this.getLandmarkScale(cfg.id) * 1.05);
          }
        });
        sprite.on("pointerout", () => {
          sprite.setScale(this.getLandmarkScale(cfg.id));
        });
        this.landmarks.push({
          id: cfg.id,
          sprite,
          labelBg,
          labelText,
          subText,
          normX: cfg.normX,
          baseScale: 1
        });
      }
      for (let i = 0; i < 4; i++) {
        const t = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#f5efe2",
          backgroundColor: "rgba(20, 34, 44, 0.62)",
          padding: { x: 5, y: 2 }
        }).setOrigin(0, 0.5).setDepth(9);
        this.depthLabels.push(t);
      }
      this.townThresholdLabel = this.add.text(0, 0, "SHALLOW TOWN WELL DEPTH (28.0 m)", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#ffe4df",
        backgroundColor: "rgba(182, 38, 30, 0.85)",
        padding: { x: 7, y: 3 }
      }).setOrigin(1, 0.5).setDepth(10);
      this.aquiferBannerText = this.add.text(0, 0, "SHARED UNDERGROUND AQUIFER", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#dff6ff",
        backgroundColor: "rgba(12, 58, 92, 0.65)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.rainDrops = Array.from({ length: 55 }, () => ({
        x: Math.random(),
        y: Math.random(),
        speed: 0.45 + Math.random() * 0.4,
        len: 10 + Math.random() * 12
      }));
      this.layoutScene(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.callbacks?.onReady();
    }
    triggerYearAnimation() {
      this.yearAnimTimer = 1.65;
    }
    getGroundY(h) {
      return Math.round(h * 0.45);
    }
    depthToScreenY(depthM, h) {
      const groundY = this.getGroundY(h);
      const bottomY = h - 18;
      const clamped = Math.max(0, Math.min(58, depthM));
      return groundY + clamped / 58 * (bottomY - groundY);
    }
    getLandmarkScale(id) {
      const lm = this.landmarks.find((l) => l.id === id);
      return lm ? lm.baseScale : 0.4;
    }
    layoutScene(w, h) {
      const groundY = this.getGroundY(h);
      const skyScaleX = w / 2048;
      const skyScaleY = groundY * 1.45 / 1024;
      const skyScale = Math.max(skyScaleX, skyScaleY);
      this.skyImage.setPosition(w * 0.5, groundY + 12).setScale(skyScale);
      this.weatherTint.setSize(w, groundY + 12);
      const unitW = Math.min(200, Math.max(110, w * 0.165));
      for (const lm of this.landmarks) {
        const texW = lm.sprite.width || 512;
        const factor = lm.id === "catchment" ? 1.05 : lm.id === "town" ? 1.06 : lm.id === "meadow_drip" ? 0.96 : 1.24;
        lm.baseScale = unitW * factor / texW;
        lm.sprite.setScale(lm.baseScale);
        const x = w * lm.normX;
        const yOffset = lm.id === "catchment" ? 14 : 6;
        lm.sprite.setPosition(x, groundY + yOffset);
      }
      const tickDepths = [12, 28, 40, 52];
      for (let i = 0; i < this.depthLabels.length; i++) {
        const d = tickDepths[i];
        this.depthLabels[i].setText(`${d} m`);
        this.depthLabels[i].setPosition(10, this.depthToScreenY(d, h));
      }
      const wellY = this.depthToScreenY(this.gameState?.aquifer.townWellDepthM ?? 28, h);
      this.townThresholdLabel.setPosition(w - 14, wellY - 12);
      this.aquiferBannerText.setPosition(w * 0.5, h - 88);
    }
    stepVisuals(dtSeconds) {
      this.simTime += dtSeconds;
      if (this.yearAnimTimer > 0) {
        this.yearAnimTimer = Math.max(0, this.yearAnimTimer - dtSeconds);
      }
      if (!this.gameState) return;
      const targetDepth = this.gameState.aquifer.waterTableDepthM;
      this.displayDepthM += (targetDepth - this.displayDepthM) * Math.min(1, dtSeconds * 3.8);
      for (const lm of this.landmarks) {
        const farm = this.gameState.farms.find((f) => f.id === lm.id);
        if (farm) {
          const expectedTex = farm.irrigationType === "drip" ? "farm_drip" : "farm_pivot";
          if (lm.sprite.texture.key !== expectedTex) {
            lm.sprite.setTexture(expectedTex);
            this.layoutScene(this.scale.width, this.scale.height);
          }
          if (farm.viability <= 0) {
            lm.sprite.setTint(8943462);
          } else if (farm.id === "sunridge_pivot" && farm.irrigationType === "pivot") {
            lm.sprite.setTint(16182488);
          } else {
            lm.sprite.clearTint();
          }
        }
      }
      this.drawWeatherTint();
      this.drawCutawayAndAquifer();
      this.drawLandmarkBadges();
      this.drawFlowsAndRain(dtSeconds);
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepVisuals(dt);
    }
    drawWeatherTint() {
      const w = this.gameState.weather;
      if (w === "wet") {
        this.weatherTint.setFillStyle(2644088, 0.14);
      } else if (w === "dry") {
        this.weatherTint.setFillStyle(15113016, 0.1);
      } else if (w === "drought") {
        this.weatherTint.setFillStyle(14248743, 0.2);
      } else {
        this.weatherTint.setFillStyle(0, 0);
      }
    }
    drawCutawayAndAquifer() {
      const w = this.scale.width;
      const h = this.scale.height;
      const groundY = this.getGroundY(h);
      this.cutawayGfx.clear();
      this.waterGfx.clear();
      this.cutawayGfx.fillStyle(6267459, 1);
      this.cutawayGfx.fillRect(0, groundY - 6, w, 14);
      this.cutawayGfx.fillStyle(4291116, 1);
      this.cutawayGfx.fillRect(0, groundY + 6, w, 6);
      const yRoot = this.depthToScreenY(7, h);
      const ySand = this.depthToScreenY(18, h);
      const yBedrock = this.depthToScreenY(54, h);
      this.cutawayGfx.fillStyle(7227950, 1);
      this.cutawayGfx.fillRect(0, groundY + 10, w, yRoot - (groundY + 10));
      this.cutawayGfx.fillStyle(12157003, 1);
      this.cutawayGfx.fillRect(0, yRoot, w, ySand - yRoot);
      this.cutawayGfx.fillStyle(13219990, 1);
      this.cutawayGfx.fillRect(0, ySand, w, yBedrock - ySand);
      this.cutawayGfx.lineStyle(1, 11048565, 0.45);
      for (let d = 22; d < 54; d += 6) {
        const ly = this.depthToScreenY(d, h);
        this.cutawayGfx.beginPath();
        this.cutawayGfx.moveTo(0, ly);
        this.cutawayGfx.lineTo(w, ly);
        this.cutawayGfx.strokePath();
      }
      this.cutawayGfx.fillStyle(4865850, 1);
      this.cutawayGfx.fillRect(0, yBedrock, w, h - yBedrock);
      this.cutawayGfx.lineStyle(2, 2770208, 0.8);
      this.cutawayGfx.beginPath();
      this.cutawayGfx.moveTo(0, groundY - 6);
      this.cutawayGfx.lineTo(w, groundY - 6);
      this.cutawayGfx.strokePath();
      const waterY = this.depthToScreenY(this.displayDepthM, h);
      const isShortage = this.gameState.aquifer.townWellStatus === "dry";
      this.waterGfx.fillStyle(isShortage ? 1471656 : 2003148, 0.78);
      this.waterGfx.beginPath();
      this.waterGfx.moveTo(0, yBedrock);
      this.waterGfx.lineTo(0, waterY);
      const segs = 36;
      for (let i = 0; i <= segs; i++) {
        const px = i / segs * w;
        const wave = Math.sin(this.simTime * 2.4 + i * 0.55) * 2.6 + Math.cos(this.simTime * 1.4 - i * 0.3) * 1.4;
        this.waterGfx.lineTo(px, waterY + wave);
      }
      this.waterGfx.lineTo(w, yBedrock);
      this.waterGfx.closePath();
      this.waterGfx.fillPath();
      const deepY = Math.min(yBedrock, waterY + (yBedrock - waterY) * 0.45);
      this.waterGfx.fillStyle(1007508, 0.45);
      this.waterGfx.fillRect(0, deepY, w, Math.max(0, yBedrock - deepY));
      this.waterGfx.lineStyle(3, 9167615, 0.95);
      this.waterGfx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const px = i / segs * w;
        const wave = Math.sin(this.simTime * 2.4 + i * 0.55) * 2.6 + Math.cos(this.simTime * 1.4 - i * 0.3) * 1.4;
        if (i === 0) this.waterGfx.moveTo(px, waterY + wave);
        else this.waterGfx.lineTo(px, waterY + wave);
      }
      this.waterGfx.strokePath();
      const wellY = this.depthToScreenY(this.gameState.aquifer.townWellDepthM, h);
      const dashColor = isShortage ? 16730942 : 15905080;
      const pulseAlpha = isShortage ? 0.65 + 0.35 * Math.sin(this.simTime * 7) : 0.85;
      this.waterGfx.lineStyle(2.5, dashColor, pulseAlpha);
      const dashLen = 12;
      const gapLen = 8;
      for (let x = 58; x < w - 12; x += dashLen + gapLen) {
        this.waterGfx.beginPath();
        this.waterGfx.moveTo(x, wellY);
        this.waterGfx.lineTo(Math.min(w - 12, x + dashLen), wellY);
        this.waterGfx.strokePath();
      }
      const pct = Math.round(
        (this.gameState.aquifer.volumeM3 - this.gameState.aquifer.minVolumeM3) / (this.gameState.aquifer.maxVolumeM3 - this.gameState.aquifer.minVolumeM3) * 100
      );
      this.aquiferBannerText.setText(
        `AQUIFER: ${this.gameState.aquifer.volumeM3.toLocaleString()} m\xB3 (${pct}% capacity \xB7 ${this.displayDepthM.toFixed(1)} m depth)`
      );
      this.aquiferBannerText.setPosition(w * 0.5, Math.min(yBedrock - 18, Math.max(waterY + 24, h - 92)));
    }
    drawLandmarkBadges() {
      const h = this.scale.height;
      const groundY = this.getGroundY(h);
      const showBadges = this.gameState.screen === "playing";
      for (const lm of this.landmarks) {
        lm.labelBg.clear();
        lm.labelText.setVisible(showBadges);
        lm.subText.setVisible(showBadges);
        if (!showBadges) continue;
        const x = lm.sprite.x;
        const topY = lm.sprite.y - lm.sprite.displayHeight - 18;
        const badgeY = Math.max(76, Math.min(groundY - 54, topY));
        let subStr = "";
        let borderCol = 8180984;
        let bgCol = 1254963;
        if (lm.id === "town") {
          const st = this.gameState.aquifer.townWellStatus;
          subStr = st === "dry" ? "WELLS DRY!" : st === "low" ? "WELLS LOW" : "Wells OK";
          borderCol = st === "dry" ? 16734799 : st === "low" ? 16102210 : 5560711;
          bgCol = st === "dry" ? 7215122 : 1254963;
        } else if (lm.id === "catchment") {
          subStr = `Lv.${this.gameState.policy.catchmentLevel} \xB7 ${Math.round(this.gameState.policy.catchmentStoredM3 / 1e3)}k m\xB3`;
          borderCol = 5031152;
        } else {
          const farm = this.gameState.farms.find((f) => f.id === lm.id);
          if (farm) {
            const check = farm.verifiedThisYear ? "\u2713 " : "";
            const typeLabel = farm.irrigationType === "pivot" ? `r=${farm.radiusM}m` : `${farm.lengthM}\xD7${farm.widthM}`;
            subStr = `${check}${typeLabel}`;
            const isSelected = this.gameState.activeDrawer === "calculator" && this.gameState.selectedFarmId === farm.id;
            borderCol = isSelected ? 16765286 : farm.verifiedThisYear ? 5560711 : 8180984;
          }
        }
        lm.subText.setText(subStr);
        const boxW = Math.max(lm.labelText.width, lm.subText.width) + 18;
        const boxH = 34;
        lm.labelBg.fillStyle(bgCol, 0.86);
        lm.labelBg.fillRoundedRect(x - boxW / 2, badgeY - boxH / 2, boxW, boxH, 8);
        lm.labelBg.lineStyle(1.5, borderCol, 0.95);
        lm.labelBg.strokeRoundedRect(x - boxW / 2, badgeY - boxH / 2, boxW, boxH, 8);
        lm.labelText.setPosition(x, badgeY - 7);
        lm.subText.setPosition(x, badgeY + 8);
      }
    }
    drawFlowsAndRain(dt) {
      const w = this.scale.width;
      const h = this.scale.height;
      const groundY = this.getGroundY(h);
      const waterY = this.depthToScreenY(this.displayDepthM, h);
      const townWellY = this.depthToScreenY(this.gameState.aquifer.townWellDepthM, h);
      const farmWellY = this.depthToScreenY(48, h);
      this.flowGfx.clear();
      this.rainGfx.clear();
      const townLm = this.landmarks.find((l) => l.id === "town");
      if (townLm) {
        const tx = townLm.sprite.x + 14;
        const isDry = this.gameState.aquifer.townWellStatus === "dry";
        this.flowGfx.lineStyle(6, 3886425, 1);
        this.flowGfx.beginPath();
        this.flowGfx.moveTo(tx, groundY);
        this.flowGfx.lineTo(tx, townWellY);
        this.flowGfx.strokePath();
        this.flowGfx.fillStyle(isDry ? 15087918 : 5031152, 1);
        this.flowGfx.fillRoundedRect(tx - 6, townWellY - 10, 12, 14, 3);
        if (!isDry) {
          for (let i = 0; i < 4; i++) {
            const prog = (this.simTime * 0.55 + i * 0.25) % 1;
            const py = townWellY - prog * (townWellY - groundY);
            this.flowGfx.fillStyle(11070719, 0.95);
            this.flowGfx.fillCircle(tx, py, 2.5);
          }
        } else {
          const rad = 10 + Math.sin(this.simTime * 7) * 4;
          this.flowGfx.lineStyle(2.5, 16730942, 0.9);
          this.flowGfx.strokeCircle(tx, townWellY - 2, rad);
        }
      }
      for (const farm of this.gameState.farms) {
        const lm = this.landmarks.find((l) => l.id === farm.id);
        if (!lm) continue;
        const fx = lm.sprite.x;
        const estExt = estimateFarmGrossExtractionM3(farm, this.gameState.policy);
        this.flowGfx.lineStyle(5, 5069411, 0.95);
        this.flowGfx.beginPath();
        this.flowGfx.moveTo(fx, groundY + 2);
        this.flowGfx.lineTo(fx, farmWellY);
        this.flowGfx.strokePath();
        this.flowGfx.fillStyle(2660564, 1);
        this.flowGfx.fillRoundedRect(fx - 5, farmWellY - 12, 10, 14, 2);
        if (farm.viability > 0 && estExt > 0) {
          const boost = this.yearAnimTimer > 0 ? 2.4 : 1;
          const speed = (0.3 + estExt / 4e4 * 0.55) * boost;
          const dots = estExt > 25e3 ? 6 : 4;
          for (let i = 0; i < dots; i++) {
            const prog = (this.simTime * speed + i / dots) % 1;
            const py = farmWellY - prog * (farmWellY - groundY);
            this.flowGfx.fillStyle(8315135, 0.92);
            this.flowGfx.fillCircle(fx, py, 2.4);
          }
          const mistAlpha = this.yearAnimTimer > 0 ? 0.85 : 0.4;
          this.flowGfx.fillStyle(10217215, mistAlpha);
          for (let m = -2; m <= 2; m++) {
            const mx = fx + m * 14 + Math.sin(this.simTime * 5 + m) * 2;
            const my = groundY - 12 - Math.abs(Math.sin(this.simTime * 4 + m)) * (farm.irrigationType === "pivot" ? 14 : 5);
            this.flowGfx.fillCircle(mx, my, 2);
          }
        }
      }
      const showRain = this.gameState.weather === "wet" || this.yearAnimTimer > 0 && this.gameState.weather !== "drought";
      if (showRain) {
        const intensity = this.gameState.weather === "wet" ? 1 : 0.55;
        const count = Math.floor(this.rainDrops.length * intensity);
        this.rainGfx.lineStyle(1.6, 13102847, 0.62);
        for (let i = 0; i < count; i++) {
          const d = this.rainDrops[i];
          d.y = (d.y + d.speed * dt) % 1;
          const rx = d.x * w;
          const ry = d.y * (groundY + 4);
          this.rainGfx.beginPath();
          this.rainGfx.moveTo(rx, ry);
          this.rainGfx.lineTo(rx - 3, ry + d.len);
          this.rainGfx.strokePath();
        }
        if (waterY > groundY + 18) {
          this.flowGfx.fillStyle(5424373, 0.65);
          for (let i = 0; i < 12; i++) {
            const px = (i + 0.5) / 12 * w;
            const prog = (this.simTime * 0.4 + i * 0.19) % 1;
            const py = groundY + 12 + prog * (waterY - groundY - 14);
            this.flowGfx.fillCircle(px, py, 2.2);
          }
        }
      }
    }
  };

  // src/ui.ts
  var ValleyUI = class {
    state;
    audio;
    actions;
    // Cached DOM nodes
    topHud = document.getElementById("top-hud");
    bottomDock = document.getElementById("bottom-dock");
    titleOverlay = document.getElementById("title-overlay");
    endOverlay = document.getElementById("end-overlay");
    sideDrawer = document.getElementById("side-drawer");
    drawerTitle = document.getElementById("drawer-title");
    drawerSubtitle = document.getElementById("drawer-subtitle");
    drawerContent = document.getElementById("drawer-content");
    shortageBanner = document.getElementById("shortage-banner");
    shortageText = document.getElementById("shortage-text");
    reportToast = document.getElementById("report-toast");
    reportTitle = document.getElementById("report-title");
    reportBody = document.getElementById("report-body");
    btnStart = document.getElementById("btn-start");
    btnReplay = document.getElementById("btn-replay");
    btnRunYear = document.getElementById("btn-run-year");
    btnRunLabel = document.getElementById("btn-run-label");
    btnMute = document.getElementById("btn-mute");
    btnHelp = document.getElementById("btn-help");
    btnCloseDrawer = document.getElementById("btn-close-drawer");
    btnCloseReport = document.getElementById("btn-close-report");
    marketBadge = document.getElementById("market-badge");
    titleBest = document.getElementById("title-best");
    calcFeedback = null;
    calcAreaDraft = "";
    calcVolDraft = "";
    constructor(state2, audio2, actions) {
      this.state = state2;
      this.audio = audio2;
      this.actions = actions;
      this.bindStaticEvents();
    }
    setStateRef(state2) {
      this.state = state2;
      this.calcFeedback = null;
      this.calcAreaDraft = "";
      this.calcVolDraft = "";
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Engineering";
      this.render();
    }
    openDrawer(tab, farmId) {
      if (farmId) {
        this.state.selectedFarmId = farmId;
        this.calcFeedback = null;
        this.calcAreaDraft = "";
        this.calcVolDraft = "";
      }
      this.state.activeDrawer = tab;
      this.render();
    }
    showReportToast() {
      const r = this.state.lastReport;
      if (!r) return;
      this.reportTitle.textContent = `Year ${r.year} Hydrology Report`;
      this.reportBody.textContent = r.summaryText;
      this.reportToast.classList.remove("hidden");
    }
    bindStaticEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("season");
        this.actions.onStartGame();
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.play("season");
        this.actions.onReplayGame();
      });
      this.btnRunYear.addEventListener("click", () => {
        if (this.state.isSimulatingYear) return;
        this.audio.unlockAndStartBgm();
        this.actions.onRunYear();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      this.btnHelp.addEventListener("click", () => {
        this.audio.play("click");
        this.openDrawer(this.state.activeDrawer === "help" ? null : "help");
      });
      this.btnCloseDrawer.addEventListener("click", () => {
        this.audio.play("click");
        this.openDrawer(null);
      });
      this.btnCloseReport.addEventListener("click", () => {
        this.audio.play("click");
        this.reportToast.classList.add("hidden");
      });
      const tabButtons = document.querySelectorAll("[data-panel]");
      tabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("click");
          const panel = btn.dataset.panel;
          this.openDrawer(this.state.activeDrawer === panel ? null : panel);
        });
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
        if (ev.key === "Escape" && this.state.activeDrawer) {
          this.openDrawer(null);
        } else if (ev.key === "Enter" && this.state.screen === "title" && !this.btnStart.disabled) {
          this.btnStart.click();
        } else if (ev.key === " " && this.state.screen === "playing" && !this.state.isSimulatingYear) {
          ev.preventDefault();
          this.actions.onRunYear();
        }
      });
    }
    render() {
      const s = this.state;
      this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
      const isTitle = s.screen === "title";
      const isPlaying = s.screen === "playing";
      const isEnd = s.screen === "gameover" || s.screen === "victory";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.topHud.classList.toggle("hidden", !isPlaying);
      this.bottomDock.classList.toggle("hidden", !isPlaying);
      this.endOverlay.classList.toggle("hidden", !isEnd);
      if (isTitle) {
        this.sideDrawer.classList.add("hidden");
        this.shortageBanner.classList.add("hidden");
        this.reportToast.classList.add("hidden");
        if (s.bestScore > 0) {
          this.titleBest.textContent = `Best Sustainability Score: ${s.bestScore.toLocaleString()}`;
          this.titleBest.classList.remove("hidden");
        } else {
          this.titleBest.classList.add("hidden");
        }
        return;
      }
      if (isEnd) {
        this.sideDrawer.classList.add("hidden");
        this.shortageBanner.classList.add("hidden");
        this.reportToast.classList.add("hidden");
        this.renderEndScreen();
        return;
      }
      const wInfo = getWeatherInfo(s.year);
      const totals = estimateValleyTotals(s);
      document.getElementById("hud-year-val").textContent = `${s.year} / ${s.maxYears}`;
      const weatherEl = document.getElementById("hud-weather-badge");
      weatherEl.textContent = wInfo.label;
      weatherEl.className = `weather-badge ${s.weather}`;
      document.getElementById("hud-aquifer-val").textContent = `${s.aquifer.volumeM3.toLocaleString()} m\xB3`;
      document.getElementById("hud-depth-val").textContent = `${s.aquifer.waterTableDepthM.toFixed(1)} m depth`;
      const netSign = totals.netBalanceM3 >= 0 ? "+" : "";
      const balEl = document.getElementById("hud-balance-val");
      balEl.textContent = `${netSign}${totals.netBalanceM3.toLocaleString()} m\xB3`;
      balEl.style.color = totals.netBalanceM3 >= 0 ? "#7ef0a6" : "#ff9c8f";
      document.getElementById("hud-re-val").textContent = `Rech ${Math.round(totals.expectedRechargeM3 / 1e3)}k \xB7 Ext ${Math.round(totals.totalExtractionM3 / 1e3)}k`;
      const wellsPill = document.getElementById("hud-wells-pill");
      const wellsVal = document.getElementById("hud-wells-val");
      wellsPill.classList.remove("status-ok", "status-low", "status-dry");
      if (s.aquifer.townWellStatus === "healthy") {
        wellsPill.classList.add("status-ok");
        wellsVal.textContent = "Healthy";
      } else if (s.aquifer.townWellStatus === "low") {
        wellsPill.classList.add("status-low");
        wellsVal.textContent = "Low Margin";
      } else {
        wellsPill.classList.add("status-dry");
        wellsVal.textContent = "SHORTAGE!";
      }
      document.getElementById("hud-funds-val").textContent = `$${s.valleyCredits.toLocaleString()}`;
      document.getElementById("hud-health-val").textContent = `${s.communityHealth}%`;
      if (s.aquifer.townWellStatus === "dry") {
        this.shortageText.textContent = `CRITICAL WATER SHORTAGE: Water table (${s.aquifer.waterTableDepthM.toFixed(1)} m) is below Willow Creek's 28 m shallow wells! Cut pumping or risk collapse.`;
        this.shortageBanner.classList.remove("hidden");
      } else {
        this.shortageBanner.classList.add("hidden");
      }
      const openOffers = s.marketOffers.filter((o) => !o.executed).length;
      this.marketBadge.textContent = String(openOffers);
      this.marketBadge.classList.toggle("hidden", openOffers === 0);
      document.querySelectorAll("[data-panel]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.panel === s.activeDrawer);
      });
      this.btnRunYear.disabled = s.isSimulatingYear;
      this.btnRunLabel.textContent = s.isSimulatingYear ? "Simulating..." : `Run Year ${s.year}`;
      if (s.activeDrawer) {
        this.sideDrawer.classList.remove("hidden");
        if (s.activeDrawer === "calculator") this.renderCalculatorDrawer();
        else if (s.activeDrawer === "policy") this.renderPolicyDrawer();
        else if (s.activeDrawer === "market") this.renderMarketDrawer();
        else if (s.activeDrawer === "help") this.renderHelpDrawer();
      } else {
        this.sideDrawer.classList.add("hidden");
      }
    }
    renderCalculatorDrawer() {
      this.drawerTitle.textContent = "Irrigation Volume Calculator";
      this.drawerSubtitle.textContent = "Compute exact Area & Volume (m\xB3) to eliminate over-watering waste";
      const farm = this.state.farms.find((f) => f.id === this.state.selectedFarmId) ?? this.state.farms[0];
      const exactArea = computeFarmAreaM2(farm);
      const exactVol = computeFarmNetVolumeM3(farm);
      const estGross = estimateFarmGrossExtractionM3(farm, this.state.policy);
      const farmChipsHtml = this.state.farms.map(
        (f) => `
      <button class="farm-chip ${f.id === farm.id ? "active" : ""}" data-select-farm="${f.id}">
        <span>${f.verifiedThisYear ? "\u2713 " : ""}${f.name.replace(" Farm", "")}</span>
        <small>${f.irrigationType === "pivot" ? "Center-Pivot" : "Drip Zone"} \xB7 ${f.viability}%</small>
      </button>
    `
      ).join("");
      const diagramSvg = farm.irrigationType === "pivot" ? `<svg class="geo-diagram" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r="36" fill="#d8f0d8" stroke="#2c8a4b" stroke-width="2.5"/>
            <line x1="45" y1="45" x2="81" y2="45" stroke="#1b82b8" stroke-width="2.5"/>
            <circle cx="45" cy="45" r="3.5" fill="#1b82b8"/>
            <text x="61" y="38" font-size="8.5" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">r=${farm.radiusM}m</text>
          </svg>` : `<svg class="geo-diagram" viewBox="0 0 90 90">
            <rect x="10" y="20" width="70" height="46" rx="4" fill="#d8f0d8" stroke="#2c8a4b" stroke-width="2.5"/>
            <line x1="14" y1="32" x2="76" y2="32" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="14" y1="44" x2="76" y2="44" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <line x1="14" y1="56" x2="76" y2="56" stroke="#1b82b8" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="45" y="15" font-size="9" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">L=${farm.lengthM}m</text>
            <text x="45" y="80" font-size="9" font-family="SpaceMono, monospace" fill="#133d54" text-anchor="middle">W=${farm.widthM}m</text>
          </svg>`;
      const formulaText = farm.irrigationType === "pivot" ? `Area = \u03C0 \xD7 r\xB2 (\u03C0 \u2248 3.14)  |  Volume = Area \xD7 depth` : `Area = L \xD7 W  |  Volume = Area \xD7 depth`;
      const dimsText = farm.irrigationType === "pivot" ? `Shape: <strong>Circular Center-Pivot</strong><br/>Radius (r): <span class="mono">${farm.radiusM} m</span><br/>Target Crop Depth (d): <span class="mono">${farm.targetDepthM.toFixed(2)} m</span>` : `Shape: <strong>Rectangular Drip Zone</strong><br/>Dimensions: <span class="mono">${farm.lengthM} m \xD7 ${farm.widthM} m</span><br/>Target Crop Depth (d): <span class="mono">${farm.targetDepthM.toFixed(2)} m</span>`;
      const feedbackHtml = this.calcFeedback ? `<div class="feedback-msg ${this.calcFeedback.type}">${this.calcFeedback.text}</div>` : farm.verifiedThisYear ? `<div class="feedback-msg ok">\u2713 Verified for Year ${this.state.year}: Exact crop need is ${exactVol.toLocaleString()} m\xB3 (-12% waste saved!).</div>` : `<div class="feedback-msg info">Verify exact Area &amp; Volume to eliminate 12% over-watering waste on this plot.</div>`;
      const areaVal = this.calcAreaDraft || (farm.verifiedThisYear ? String(exactArea) : "");
      const volVal = this.calcVolDraft || (farm.verifiedThisYear ? String(exactVol) : "");
      this.drawerContent.innerHTML = `
      <div class="farm-selector">${farmChipsHtml}</div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>${farm.name} \xB7 ${farm.cropName}</span>
          <span class="tag ${farm.irrigationType === "drip" ? "green" : "amber"}">${Math.round(farm.efficiency * 100)}% Eff.</span>
        </div>
        <div class="geo-box">
          ${diagramSvg}
          <div class="geo-specs">${dimsText}</div>
        </div>
        <div class="formula-pill">${formulaText}</div>
        <div class="calc-row">
          <div class="calc-input-group">
            <label for="inp-area">Plot Area (m\xB2)</label>
            <input id="inp-area" class="calc-input" type="number" inputmode="decimal" placeholder="Enter m\xB2" value="${areaVal}" />
          </div>
          <div class="calc-input-group">
            <label for="inp-vol">Crop Volume (m\xB3)</label>
            <input id="inp-vol" class="calc-input" type="number" inputmode="decimal" placeholder="Enter m\xB3" value="${volVal}" />
          </div>
        </div>
        <div class="calc-row">
          <button id="btn-verify-calc" class="btn-sm green" style="flex:1;">Verify &amp; Apply</button>
          <button id="btn-hint-calc" class="btn-sm outline">Auto-Compute</button>
        </div>
        ${feedbackHtml}
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Seasonal Irrigation Allocation</span>
          <span class="mono">${Math.round(farm.allocationPct * 100)}%</span>
        </div>
        <div class="slider-row">
          <input id="rng-alloc" type="range" min="60" max="110" step="5" value="${Math.round(farm.allocationPct * 100)}" />
        </div>
        <div class="stat-grid-2">
          <div class="mini-stat"><span>Est. Gross Pumping</span><strong class="mono">${estGross.toLocaleString()} m\xB3</strong></div>
          <div class="mini-stat"><span>Annual Quota</span><strong class="mono">${farm.quotaM3.toLocaleString()} m\xB3</strong></div>
          <div class="mini-stat"><span>Farm Viability</span><strong class="mono">${farm.viability}%</strong></div>
          <div class="mini-stat"><span>Last Crop Yield</span><strong class="mono">${farm.lastYieldPct}%</strong></div>
        </div>
        ${farm.canRetrofitDrip ? `<button id="btn-retrofit" class="btn-sm blue" ${this.state.valleyCredits < 9500 ? "disabled" : ""}>
                Retrofit to Drip Zone ($9,500) \u2192 94% Eff.
              </button>` : `<div class="feedback-msg ok" style="font-size:12px;">High-efficiency Drip Irrigation installed (94% delivery).</div>`}
      </div>
    `;
      this.drawerContent.querySelectorAll("[data-select-farm]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          this.state.selectedFarmId = btn.dataset.selectFarm;
          this.calcFeedback = null;
          this.calcAreaDraft = "";
          this.calcVolDraft = "";
          this.render();
        });
      });
      const inpArea = document.getElementById("inp-area");
      const inpVol = document.getElementById("inp-vol");
      inpArea.addEventListener("input", () => {
        this.calcAreaDraft = inpArea.value;
      });
      inpVol.addEventListener("input", () => {
        this.calcVolDraft = inpVol.value;
      });
      document.getElementById("btn-hint-calc").addEventListener("click", () => {
        this.audio.play("click");
        this.calcAreaDraft = String(exactArea);
        this.calcVolDraft = String(exactVol);
        inpArea.value = this.calcAreaDraft;
        inpVol.value = this.calcVolDraft;
        this.calcFeedback = {
          type: "info",
          text: `Computed: Area = ${exactArea.toLocaleString()} m\xB2 \xD7 ${farm.targetDepthM} m = ${exactVol.toLocaleString()} m\xB3. Click Verify & Apply!`
        };
        this.render();
      });
      document.getElementById("btn-verify-calc").addEventListener("click", () => {
        const a = Number(inpArea.value);
        const v = Number(inpVol.value);
        const res = verifyFarmCalculation(farm, a, v);
        if (res.ok) {
          if (!farm.verifiedThisYear) {
            farm.verifiedThisYear = true;
            this.state.verifiedCalculationsTotal += 1;
            this.state.score += 180;
          }
          this.audio.play("success");
          this.calcFeedback = { type: "ok", text: res.message };
          this.actions.onStateMutated();
        } else {
          this.audio.play("alert", 0.45);
          this.calcFeedback = { type: "err", text: res.message };
        }
        this.render();
      });
      const rngAlloc = document.getElementById("rng-alloc");
      rngAlloc.addEventListener("input", () => {
        farm.allocationPct = Number(rngAlloc.value) / 100;
        this.actions.onStateMutated();
        this.render();
      });
      const btnRetrofit = document.getElementById("btn-retrofit");
      if (btnRetrofit) {
        btnRetrofit.addEventListener("click", () => {
          const r = retrofitFarmToDrip(this.state, farm.id);
          if (r.ok) {
            this.audio.play("success");
            this.calcFeedback = {
              type: "ok",
              text: `Retrofitted ${farm.name} to rectangular Drip Irrigation! Re-verify its new L \xD7 W volume.`
            };
            this.calcAreaDraft = "";
            this.calcVolDraft = "";
            this.actions.onStateMutated();
            this.render();
          }
        });
      }
    }
    renderPolicyDrawer() {
      this.drawerTitle.textContent = "Water Policy & Catchments";
      this.drawerSubtitle.textContent = "Manage tiered pricing, emergency caps, and rainwater harvesting";
      const p = this.state.policy;
      const nextCost = p.catchmentLevel === 1 ? 8500 : p.catchmentLevel === 2 ? 12e3 : 0;
      this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title">
          <span>Tiered Water Pricing</span>
          <span class="tag">Commons Economics</span>
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>Base Tier (within quota)</span>
            <span class="mono">$${p.basePrice.toFixed(2)} / m\xB3</span>
          </div>
          <input id="rng-base-price" type="range" min="0.06" max="0.24" step="0.02" value="${p.basePrice.toFixed(2)}" />
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>Excess Tier (above quota)</span>
            <span class="mono">$${p.excessPrice.toFixed(2)} / m\xB3</span>
          </div>
          <input id="rng-excess-price" type="range" min="0.25" max="0.95" step="0.05" value="${p.excessPrice.toFixed(2)}" />
        </div>
        <p style="font-size:12px; color:#4e626f; line-height:1.4;">
          Higher excess pricing curbs wasteful over-pumping and funds catchments, while moderate base pricing keeps farms financially viable.
        </p>
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Emergency Extraction Cap</span>
          <span class="tag ${p.emergencyCapPct > 0 ? "red" : "green"}">${p.emergencyCapPct === 0 ? "Inactive" : `-${p.emergencyCapPct}% Cut`}</span>
        </div>
        <div class="cap-group">
          <button class="cap-btn ${p.emergencyCapPct === 0 ? "active" : ""}" data-cap="0">No Cap</button>
          <button class="cap-btn ${p.emergencyCapPct === 15 ? "active" : ""}" data-cap="15">-15% Cap</button>
          <button class="cap-btn ${p.emergencyCapPct === 30 ? "active" : ""}" data-cap="30">-30% Strict</button>
        </div>
        <p style="font-size:12px; color:#4e626f; line-height:1.4;">
          Mandate temporary cutbacks during dry spells and droughts to keep the water table above Willow Creek's 28 m shallow town wells.
        </p>
      </div>

      <div class="panel-card">
        <div class="panel-card-title">
          <span>Rainwater Harvesting Catchments</span>
          <span class="tag green">Level ${p.catchmentLevel} / 3</span>
        </div>
        <div class="stat-grid-2">
          <div class="mini-stat"><span>Stored Rainwater</span><strong class="mono">${p.catchmentStoredM3.toLocaleString()} m\xB3</strong></div>
          <div class="mini-stat"><span>Basin Capacity</span><strong class="mono">${p.catchmentCapacityM3.toLocaleString()} m\xB3</strong></div>
        </div>
        ${p.catchmentLevel < 3 ? `<button id="btn-upgrade-catchment" class="btn-sm green" ${this.state.valleyCredits < nextCost ? "disabled" : ""}>
                Expand Catchment to Lv.${p.catchmentLevel + 1} ($${nextCost.toLocaleString()})
              </button>` : `<div class="feedback-msg ok" style="font-size:12px;">Maximum rainwater catchment network built!</div>`}
      </div>
    `;
      const rngBase = document.getElementById("rng-base-price");
      const rngExcess = document.getElementById("rng-excess-price");
      rngBase.addEventListener("input", () => {
        this.state.policy.basePrice = Number(rngBase.value);
        this.actions.onStateMutated();
        this.render();
      });
      rngExcess.addEventListener("input", () => {
        this.state.policy.excessPrice = Number(rngExcess.value);
        this.actions.onStateMutated();
        this.render();
      });
      this.drawerContent.querySelectorAll("[data-cap]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          setEmergencyCap(this.state, Number(btn.dataset.cap));
          this.actions.onStateMutated();
          this.render();
        });
      });
      const btnUp = document.getElementById("btn-upgrade-catchment");
      if (btnUp) {
        btnUp.addEventListener("click", () => {
          const res = upgradeCatchment(this.state);
          if (res.ok) {
            this.audio.play("water");
            this.actions.onStateMutated();
            this.render();
          }
        });
      }
    }
    renderMarketDrawer() {
      this.drawerTitle.textContent = "Local Water Quota Market";
      this.drawerSubtitle.textContent = "Reallocate seasonal water allowances without increasing total valley pumping";
      const farmQuotaRows = this.state.farms.map((f) => {
        const need = estimateFarmGrossExtractionM3(f, this.state.policy);
        const diff = f.quotaM3 - need;
        const badgeClass = diff >= 0 ? "green" : "red";
        const diffLabel = diff >= 0 ? `+${diff.toLocaleString()} m\xB3 surplus` : `${diff.toLocaleString()} m\xB3 deficit`;
        return `
          <div class="mini-stat" style="grid-column: span 2; flex-direction: row; justify-content: space-between; align-items: center;">
            <div>
              <strong style="display:block; font-size:13px;">${f.name}</strong>
              <span>Quota: ${f.quotaM3.toLocaleString()} m\xB3 \xB7 Need: ${need.toLocaleString()} m\xB3</span>
            </div>
            <span class="tag ${badgeClass}">${diffLabel}</span>
          </div>
        `;
      }).join("");
      const offersHtml = this.state.marketOffers.length === 0 ? `<div class="feedback-msg info">No pending quota trades this season.</div>` : this.state.marketOffers.map((o) => {
        const seller = this.state.farms.find((f) => f.id === o.sellerFarmId)?.name ?? o.sellerFarmId;
        const buyer = this.state.farms.find((f) => f.id === o.buyerFarmId)?.name ?? o.buyerFarmId;
        const totalCost = Math.round(o.volumeM3 * o.pricePerM3);
        return `
                <div class="panel-card">
                  <div class="panel-card-title">
                    <span>Quota Transfer \xB7 ${o.volumeM3.toLocaleString()} m\xB3</span>
                    <span class="tag ${o.executed ? "green" : "amber"}">${o.executed ? "Completed" : `$${o.pricePerM3.toFixed(2)}/m\xB3`}</span>
                  </div>
                  <p style="font-size:13px; color:#3a505c;">
                    <strong>${seller}</strong> sells <span class="mono">${o.volumeM3.toLocaleString()} m\xB3</span> allowance to <strong>${buyer}</strong> for <span class="mono">$${totalCost.toLocaleString()}</span>.
                  </p>
                  ${o.executed ? `<div class="feedback-msg ok" style="font-size:12px;">\u2713 Trade settled! Both farms gained financial viability.</div>` : `<button class="btn-sm green" data-trade-id="${o.id}">Approve &amp; Settle Trade</button>`}
                </div>
              `;
      }).join("");
      this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title"><span>Farm Allowances vs. Demand</span></div>
        <div class="stat-grid-2">${farmQuotaRows}</div>
      </div>
      ${offersHtml}
    `;
      this.drawerContent.querySelectorAll("[data-trade-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ok = executeMarketTrade(this.state, btn.dataset.tradeId);
          if (ok) {
            this.audio.play("trade");
            this.actions.onStateMutated();
            this.render();
          }
        });
      });
    }
    renderHelpDrawer() {
      this.drawerTitle.textContent = "Hydrological Field Guide";
      this.drawerSubtitle.textContent = "How to sustain Willow Creek Valley for 10 years";
      this.drawerContent.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title"><span>1. Protect Shallow Town Wells (28 m)</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          If total pumping exceeds rainfall recharge, the blue underground water table drops. If it falls below the <strong>28.0 m red dashed line</strong> for 2 consecutive years, Willow Creek runs dry and the campaign fails.
        </p>
      </div>
      <div class="panel-card">
        <div class="panel-card-title"><span>2. Compute Exact Farm Volumes</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          Tap any farm (or open <strong>Calculator</strong>) to compute Area (<span class="mono">\u03C0\xD7r\xB2</span> for circular pivots, <span class="mono">L\xD7W</span> for rectangular drip zones) and Volume (<span class="mono">Area \xD7 depth</span>). Verified plots eliminate 12% over-watering waste!
        </p>
      </div>
      <div class="panel-card">
        <div class="panel-card-title"><span>3. Policy, Catchments &amp; Quotas</span></div>
        <p style="font-size:13px; line-height:1.45; color:#3a505c;">
          Raise <strong>Excess Pricing</strong> to deter over-pumping, expand <strong>Rainwater Catchments</strong> to buffer droughts, approve <strong>Quota Trades</strong> so surplus farms help deficit farms, and use <strong>Emergency Caps</strong> during severe droughts.
        </p>
      </div>
    `;
    }
    renderEndScreen() {
      const s = this.state;
      const isWin = s.screen === "victory";
      const badge = document.getElementById("end-badge");
      badge.textContent = isWin ? `SUSTAINABILITY GRADE: ${s.grade}` : "WATER CRISIS";
      badge.className = `end-badge ${isWin ? "" : "fail"}`;
      document.getElementById("end-title").textContent = isWin ? "Valley Aquifer Sustained!" : "Community Water Collapse";
      document.getElementById("end-summary").textContent = s.endReason;
      const viableFarms = s.farms.filter((f) => f.viability > 0).length;
      document.getElementById("end-stats").innerHTML = `
      <div class="mini-stat"><span>Final Score</span><strong class="mono">${s.score.toLocaleString()}</strong></div>
      <div class="mini-stat"><span>Best Score</span><strong class="mono">${s.bestScore.toLocaleString()}</strong></div>
      <div class="mini-stat"><span>Final Water Table</span><strong class="mono">${s.aquifer.waterTableDepthM.toFixed(1)} m</strong></div>
      <div class="mini-stat"><span>Thriving Farms</span><strong class="mono">${viableFarms} / ${s.farms.length}</strong></div>
      <div class="mini-stat"><span>Verified Calculations</span><strong class="mono">${s.verifiedCalculationsTotal}</strong></div>
      <div class="mini-stat"><span>Quota Trades Settled</span><strong class="mono">${s.tradesCompletedTotal}</strong></div>
    `;
    }
  };

  // src/main.ts
  var BEST_SCORE_KEY = "valley_water_commons_best_score";
  var state = createInitialGameState(0);
  var audio = new ValleyAudio();
  var cutawayScene = new CutawayScene();
  var ui;
  var phaserGame;
  var yearTimeoutId = null;
  var paused = false;
  function syncWindowGameState() {
    if (!window.game) return;
    window.game.state.screen = state.screen;
    window.game.state.score = state.score;
    window.game.state.lives = state.lives;
    window.game.state.year = state.year;
    window.game.state.aquiferVolumeM3 = state.aquifer.volumeM3;
    window.game.state.waterTableDepthM = state.aquifer.waterTableDepthM;
    window.game.state.townWellStatus = state.aquifer.townWellStatus;
    window.game.state.valleyCredits = state.valleyCredits;
    window.game.state.communityHealth = state.communityHealth;
  }
  function startNewRun(goToPlaying) {
    if (yearTimeoutId !== null) {
      window.clearTimeout(yearTimeoutId);
      yearTimeoutId = null;
    }
    const best = state.bestScore;
    state = createInitialGameState(best);
    if (goToPlaying) {
      state.screen = "playing";
    }
    cutawayScene.setContext(state, {
      onReady: () => ui.markSceneReady(),
      onSelectFarm: (farmId) => {
        audio.play("click");
        ui.openDrawer("calculator", farmId);
      },
      onSelectCatchment: () => {
        audio.play("click");
        ui.openDrawer("policy");
      },
      onSelectTown: () => {
        audio.play("click");
        ui.openDrawer("help");
      }
    });
    ui.setStateRef(state);
    syncWindowGameState();
    ui.render();
  }
  function runYearTurn() {
    if (state.screen !== "playing" || state.isSimulatingYear) return;
    state.isSimulatingYear = true;
    state.activeDrawer = null;
    ui.render();
    if (state.weather === "wet" || state.weather === "normal") {
      audio.play("rain", 0.65);
    } else {
      audio.play("water", 0.65);
    }
    cutawayScene.triggerYearAnimation();
    const report = simulateYearStep(state);
    syncWindowGameState();
    if (state.score >= state.bestScore && state.score > 0) {
      saveState(BEST_SCORE_KEY, state.bestScore).catch(() => {
      });
    }
    yearTimeoutId = window.setTimeout(() => {
      yearTimeoutId = null;
      state.isSimulatingYear = false;
      if (report.townShortage) {
        audio.play("alert", 0.78);
      } else {
        audio.play("season", 0.6);
      }
      syncWindowGameState();
      ui.render();
      if (state.screen === "playing") {
        ui.showReportToast();
      }
    }, 1150);
  }
  async function bootstrap() {
    try {
      const savedBest = await loadState(BEST_SCORE_KEY, 0);
      if (Number.isFinite(savedBest) && savedBest > 0) {
        state.bestScore = savedBest;
      }
    } catch {
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    audio.init();
    ui = new ValleyUI(state, audio, {
      onStartGame: () => {
        state.screen = "playing";
        syncWindowGameState();
        ui.render();
      },
      onReplayGame: () => {
        startNewRun(true);
      },
      onRunYear: () => {
        runYearTurn();
      },
      onStateMutated: () => {
        syncWindowGameState();
      }
    });
    cutawayScene.setContext(state, {
      onReady: () => {
        ui.markSceneReady();
      },
      onSelectFarm: (farmId) => {
        audio.play("click");
        ui.openDrawer("calculator", farmId);
      },
      onSelectCatchment: () => {
        audio.play("click");
        ui.openDrawer("policy");
      },
      onSelectTown: () => {
        audio.play("click");
        ui.openDrawer("help");
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#2b4a5c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [cutawayScene]
    };
    phaserGame = new import_phaser2.default.Game(config);
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(() => ({ [BEST_SCORE_KEY]: state.bestScore }), { intervalMs: 15e3 });
    const handle = {
      state: {
        screen: state.screen,
        score: state.score,
        lives: state.lives,
        year: state.year,
        aquiferVolumeM3: state.aquifer.volumeM3,
        waterTableDepthM: state.aquifer.waterTableDepthM,
        townWellStatus: state.aquifer.townWellStatus,
        valleyCredits: state.valleyCredits,
        communityHealth: state.communityHealth,
        player: { x: 0, y: 0 }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 30));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          cutawayScene.stepVisuals(dt);
        }
        syncWindowGameState();
      },
      pause() {
        paused = true;
        phaserGame.scene.pause("CutawayScene");
      },
      resume() {
        paused = false;
        phaserGame.scene.resume("CutawayScene");
      },
      startNewGame() {
        startNewRun(true);
      },
      advanceYear() {
        if (state.screen === "playing") {
          simulateYearStep(state);
          state.isSimulatingYear = false;
          syncWindowGameState();
          ui.render();
        }
      },
      openDrawer(tab, farmId) {
        ui.openDrawer(tab, farmId);
      }
    };
    window.game = handle;
    void paused;
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVV2MzJqTi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL0N1dGF3YXlTY2VuZS50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFZhbGxleUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDdXRhd2F5U2NlbmUgfSBmcm9tICcuL0N1dGF3YXlTY2VuZSc7XG5pbXBvcnQgeyBjcmVhdGVJbml0aWFsR2FtZVN0YXRlLCBzaW11bGF0ZVllYXJTdGVwIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgRHJhd2VyVGFiLCBHYW1lSGFuZGxlLCBHYW1lU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFZhbGxleVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IEJFU1RfU0NPUkVfS0VZID0gJ3ZhbGxleV93YXRlcl9jb21tb25zX2Jlc3Rfc2NvcmUnO1xuXG5sZXQgc3RhdGU6IEdhbWVTdGF0ZSA9IGNyZWF0ZUluaXRpYWxHYW1lU3RhdGUoMCk7XG5jb25zdCBhdWRpbyA9IG5ldyBWYWxsZXlBdWRpbygpO1xuY29uc3QgY3V0YXdheVNjZW5lID0gbmV3IEN1dGF3YXlTY2VuZSgpO1xubGV0IHVpOiBWYWxsZXlVSTtcbmxldCBwaGFzZXJHYW1lOiBQaGFzZXIuR2FtZTtcbmxldCB5ZWFyVGltZW91dElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbmxldCBwYXVzZWQgPSBmYWxzZTtcblxuZnVuY3Rpb24gc3luY1dpbmRvd0dhbWVTdGF0ZSgpOiB2b2lkIHtcbiAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY3JlZW4gPSBzdGF0ZS5zY3JlZW47XG4gIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gc3RhdGUuc2NvcmU7XG4gIHdpbmRvdy5nYW1lLnN0YXRlLmxpdmVzID0gc3RhdGUubGl2ZXM7XG4gIHdpbmRvdy5nYW1lLnN0YXRlLnllYXIgPSBzdGF0ZS55ZWFyO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS5hcXVpZmVyVm9sdW1lTTMgPSBzdGF0ZS5hcXVpZmVyLnZvbHVtZU0zO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS53YXRlclRhYmxlRGVwdGhNID0gc3RhdGUuYXF1aWZlci53YXRlclRhYmxlRGVwdGhNO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS50b3duV2VsbFN0YXR1cyA9IHN0YXRlLmFxdWlmZXIudG93bldlbGxTdGF0dXM7XG4gIHdpbmRvdy5nYW1lLnN0YXRlLnZhbGxleUNyZWRpdHMgPSBzdGF0ZS52YWxsZXlDcmVkaXRzO1xuICB3aW5kb3cuZ2FtZS5zdGF0ZS5jb21tdW5pdHlIZWFsdGggPSBzdGF0ZS5jb21tdW5pdHlIZWFsdGg7XG59XG5cbmZ1bmN0aW9uIHN0YXJ0TmV3UnVuKGdvVG9QbGF5aW5nOiBib29sZWFuKTogdm9pZCB7XG4gIGlmICh5ZWFyVGltZW91dElkICE9PSBudWxsKSB7XG4gICAgd2luZG93LmNsZWFyVGltZW91dCh5ZWFyVGltZW91dElkKTtcbiAgICB5ZWFyVGltZW91dElkID0gbnVsbDtcbiAgfVxuICBjb25zdCBiZXN0ID0gc3RhdGUuYmVzdFNjb3JlO1xuICBzdGF0ZSA9IGNyZWF0ZUluaXRpYWxHYW1lU3RhdGUoYmVzdCk7XG4gIGlmIChnb1RvUGxheWluZykge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgfVxuICBjdXRhd2F5U2NlbmUuc2V0Q29udGV4dChzdGF0ZSwge1xuICAgIG9uUmVhZHk6ICgpID0+IHVpLm1hcmtTY2VuZVJlYWR5KCksXG4gICAgb25TZWxlY3RGYXJtOiAoZmFybUlkKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdWkub3BlbkRyYXdlcignY2FsY3VsYXRvcicsIGZhcm1JZCk7XG4gICAgfSxcbiAgICBvblNlbGVjdENhdGNobWVudDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHVpLm9wZW5EcmF3ZXIoJ3BvbGljeScpO1xuICAgIH0sXG4gICAgb25TZWxlY3RUb3duOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdWkub3BlbkRyYXdlcignaGVscCcpO1xuICAgIH0sXG4gIH0pO1xuICB1aS5zZXRTdGF0ZVJlZihzdGF0ZSk7XG4gIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgdWkucmVuZGVyKCk7XG59XG5cbmZ1bmN0aW9uIHJ1blllYXJUdXJuKCk6IHZvaWQge1xuICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc3RhdGUuaXNTaW11bGF0aW5nWWVhcikgcmV0dXJuO1xuICBzdGF0ZS5pc1NpbXVsYXRpbmdZZWFyID0gdHJ1ZTtcbiAgc3RhdGUuYWN0aXZlRHJhd2VyID0gbnVsbDtcbiAgdWkucmVuZGVyKCk7XG5cbiAgaWYgKHN0YXRlLndlYXRoZXIgPT09ICd3ZXQnIHx8IHN0YXRlLndlYXRoZXIgPT09ICdub3JtYWwnKSB7XG4gICAgYXVkaW8ucGxheSgncmFpbicsIDAuNjUpO1xuICB9IGVsc2Uge1xuICAgIGF1ZGlvLnBsYXkoJ3dhdGVyJywgMC42NSk7XG4gIH1cblxuICBjdXRhd2F5U2NlbmUudHJpZ2dlclllYXJBbmltYXRpb24oKTtcblxuICAvLyBBcHBseSBoeWRyb2xvZ3kgc3RlcCByaWdodCBhd2F5IHNvIHRoZSB3YXRlciB0YWJsZSB2aXNpYmx5IGFuaW1hdGVzIHRvIGl0cyBuZXcgbGV2ZWxcbiAgY29uc3QgcmVwb3J0ID0gc2ltdWxhdGVZZWFyU3RlcChzdGF0ZSk7XG4gIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcblxuICBpZiAoc3RhdGUuc2NvcmUgPj0gc3RhdGUuYmVzdFNjb3JlICYmIHN0YXRlLnNjb3JlID4gMCkge1xuICAgIHNhdmVTdGF0ZShCRVNUX1NDT1JFX0tFWSwgc3RhdGUuYmVzdFNjb3JlKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICB5ZWFyVGltZW91dElkID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgIHllYXJUaW1lb3V0SWQgPSBudWxsO1xuICAgIHN0YXRlLmlzU2ltdWxhdGluZ1llYXIgPSBmYWxzZTtcbiAgICBpZiAocmVwb3J0LnRvd25TaG9ydGFnZSkge1xuICAgICAgYXVkaW8ucGxheSgnYWxlcnQnLCAwLjc4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXVkaW8ucGxheSgnc2Vhc29uJywgMC42KTtcbiAgICB9XG4gICAgc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICAgIHVpLnJlbmRlcigpO1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdWkuc2hvd1JlcG9ydFRvYXN0KCk7XG4gICAgfVxuICB9LCAxMTUwKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBMb2FkIHBlcnNpc3RlZCBiZXN0IHNjb3JlXG4gIHRyeSB7XG4gICAgY29uc3Qgc2F2ZWRCZXN0ID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oQkVTVF9TQ09SRV9LRVksIDApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoc2F2ZWRCZXN0KSAmJiBzYXZlZEJlc3QgPiAwKSB7XG4gICAgICBzdGF0ZS5iZXN0U2NvcmUgPSBzYXZlZEJlc3Q7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayB0byAwXG4gIH1cblxuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIC8vIFByZWxvYWQgYXVkaW8gYnVmZmVyc1xuICBhdWRpby5pbml0KCk7XG5cbiAgdWkgPSBuZXcgVmFsbGV5VUkoc3RhdGUsIGF1ZGlvLCB7XG4gICAgb25TdGFydEdhbWU6ICgpID0+IHtcbiAgICAgIHN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgICAgIHVpLnJlbmRlcigpO1xuICAgIH0sXG4gICAgb25SZXBsYXlHYW1lOiAoKSA9PiB7XG4gICAgICBzdGFydE5ld1J1bih0cnVlKTtcbiAgICB9LFxuICAgIG9uUnVuWWVhcjogKCkgPT4ge1xuICAgICAgcnVuWWVhclR1cm4oKTtcbiAgICB9LFxuICAgIG9uU3RhdGVNdXRhdGVkOiAoKSA9PiB7XG4gICAgICBzeW5jV2luZG93R2FtZVN0YXRlKCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY3V0YXdheVNjZW5lLnNldENvbnRleHQoc3RhdGUsIHtcbiAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICB1aS5tYXJrU2NlbmVSZWFkeSgpO1xuICAgIH0sXG4gICAgb25TZWxlY3RGYXJtOiAoZmFybUlkKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdWkub3BlbkRyYXdlcignY2FsY3VsYXRvcicsIGZhcm1JZCk7XG4gICAgfSxcbiAgICBvblNlbGVjdENhdGNobWVudDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHVpLm9wZW5EcmF3ZXIoJ3BvbGljeScpO1xuICAgIH0sXG4gICAgb25TZWxlY3RUb3duOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdWkub3BlbkRyYXdlcignaGVscCcpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdwaGFzZXItY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzJiNGE1YycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2N1dGF3YXlTY2VuZV0sXG4gIH07XG5cbiAgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBSZWdpc3RlciBhdXRvLXNhdmUgZm9yIGJlc3Qgc2NvcmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbQkVTVF9TQ09SRV9LRVldOiBzdGF0ZS5iZXN0U2NvcmUgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGRlYnVnZ2luZ1xuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogc3RhdGUuc2NyZWVuLFxuICAgICAgc2NvcmU6IHN0YXRlLnNjb3JlLFxuICAgICAgbGl2ZXM6IHN0YXRlLmxpdmVzLFxuICAgICAgeWVhcjogc3RhdGUueWVhcixcbiAgICAgIGFxdWlmZXJWb2x1bWVNMzogc3RhdGUuYXF1aWZlci52b2x1bWVNMyxcbiAgICAgIHdhdGVyVGFibGVEZXB0aE06IHN0YXRlLmFxdWlmZXIud2F0ZXJUYWJsZURlcHRoTSxcbiAgICAgIHRvd25XZWxsU3RhdHVzOiBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzLFxuICAgICAgdmFsbGV5Q3JlZGl0czogc3RhdGUudmFsbGV5Q3JlZGl0cyxcbiAgICAgIGNvbW11bml0eUhlYWx0aDogc3RhdGUuY29tbXVuaXR5SGVhbHRoLFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogMzApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGN1dGF3YXlTY2VuZS5zdGVwVmlzdWFscyhkdCk7XG4gICAgICB9XG4gICAgICBzeW5jV2luZG93R2FtZVN0YXRlKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIHBhdXNlZCA9IHRydWU7XG4gICAgICBwaGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdDdXRhd2F5U2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgICAgcGhhc2VyR2FtZS5zY2VuZS5yZXN1bWUoJ0N1dGF3YXlTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgICAgc3RhcnROZXdSdW4odHJ1ZSk7XG4gICAgfSxcbiAgICBhZHZhbmNlWWVhcigpOiB2b2lkIHtcbiAgICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBzaW11bGF0ZVllYXJTdGVwKHN0YXRlKTtcbiAgICAgICAgc3RhdGUuaXNTaW11bGF0aW5nWWVhciA9IGZhbHNlO1xuICAgICAgICBzeW5jV2luZG93R2FtZVN0YXRlKCk7XG4gICAgICAgIHVpLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb3BlbkRyYXdlcih0YWI6IERyYXdlclRhYiwgZmFybUlkPzogc3RyaW5nKTogdm9pZCB7XG4gICAgICB1aS5vcGVuRHJhd2VyKHRhYiwgZmFybUlkKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB2b2lkIHBhdXNlZDtcbn1cblxuYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBTRlhfVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vdmFsbGV5X2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgd2F0ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdGVyLndhdicsXG4gIHJhaW46ICdhc3NldHMvYXVkaW8vc2Z4X3JhaW4ud2F2JyxcbiAgdHJhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3RyYWRlLndhdicsXG4gIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FsZXJ0LndhdicsXG4gIHNlYXNvbjogJ2Fzc2V0cy9hdWRpby9zZnhfc2Vhc29uLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgVmFsbGV5QXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd2YWxsZXlfd2F0ZXJfY29tbW9uc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDYwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoU0ZYX1RSQUNLUyk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MvcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzAsIGZhZGVNczogNjAwIH0pO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5pbml0KCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzAsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogJ2NsaWNrJyB8ICd3YXRlcicgfCAncmFpbicgfCAndHJhZGUnIHwgJ3N1Y2Nlc3MnIHwgJ2FsZXJ0JyB8ICdzZWFzb24nLCB2b2x1bWUgPSAwLjcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBlc3RpbWF0ZUZhcm1Hcm9zc0V4dHJhY3Rpb25NMyB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdEZhcm06IChmYXJtSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25TZWxlY3RDYXRjaG1lbnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG93bjogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIExhbmRtYXJrU3ByaXRlIHtcbiAgaWQ6IHN0cmluZztcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgbGFiZWxUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgc3ViVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIG5vcm1YOiBudW1iZXI7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ3V0YXdheVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBnYW1lU3RhdGUhOiBHYW1lU3RhdGU7XG4gIHByaXZhdGUgY2FsbGJhY2tzITogU2NlbmVDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBza3lJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3ZWF0aGVyVGludCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgY3V0YXdheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXRlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbG93R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJhaW5HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBsYW5kbWFya3M6IExhbmRtYXJrU3ByaXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBkZXB0aExhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHRvd25UaHJlc2hvbGRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGFxdWlmZXJCYW5uZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBkaXNwbGF5RGVwdGhNID0gMjUuNjtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSB5ZWFyQW5pbVRpbWVyID0gMDtcbiAgcHJpdmF0ZSByYWluRHJvcHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHNwZWVkOiBudW1iZXI7IGxlbjogbnVtYmVyIH0+ID0gW107XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0N1dGF3YXlTY2VuZScgfSk7XG4gIH1cblxuICBzZXRDb250ZXh0KHN0YXRlOiBHYW1lU3RhdGUsIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmdhbWVTdGF0ZSA9IHN0YXRlO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuZGlzcGxheURlcHRoTSA9IHN0YXRlLmFxdWlmZXIud2F0ZXJUYWJsZURlcHRoTTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YWxsZXlfc2t5JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy92YWxsZXlfc2t5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndG93bl9jbHVzdGVyJywgJ2Fzc2V0cy9zcHJpdGVzL3Rvd25fY2x1c3Rlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Zhcm1fcGl2b3QnLCAnYXNzZXRzL3Nwcml0ZXMvZmFybV9waXZvdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Zhcm1fZHJpcCcsICdhc3NldHMvc3ByaXRlcy9mYXJtX2RyaXAucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYXRjaG1lbnRfYmFzaW4nLCAnYXNzZXRzL3Nwcml0ZXMvY2F0Y2htZW50X2Jhc2luLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMubGFuZG1hcmtzID0gW107XG4gICAgdGhpcy5kZXB0aExhYmVscyA9IFtdO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy55ZWFyQW5pbVRpbWVyID0gMDtcblxuICAgIC8vIDEuIFNreSBiYWNrZHJvcFxuICAgIHRoaXMuc2t5SW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndmFsbGV5X3NreScpLnNldE9yaWdpbigwLjUsIDAuNjIpLnNldERlcHRoKDApO1xuICAgIHRoaXMud2VhdGhlclRpbnQgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4MDAwMDAwLCAwKS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyAyLiBMYXllcmVkIGdlb2xvZ2ljYWwgY3V0YXdheSArIHdhdGVyIHRhYmxlIGdyYXBoaWNzXG4gICAgdGhpcy5jdXRhd2F5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLndhdGVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmZsb3dHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMucmFpbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gMy4gU3VyZmFjZSBMYW5kbWFya3MgKFRvd24sIDMgRmFybXMsIENhdGNobWVudCBCYXNpbilcbiAgICBjb25zdCBjb25maWdzOiBBcnJheTx7XG4gICAgICBpZDogc3RyaW5nO1xuICAgICAgdGV4OiBzdHJpbmc7XG4gICAgICBub3JtWDogbnVtYmVyO1xuICAgICAgdGl0bGU6IHN0cmluZztcbiAgICAgIHN1Yjogc3RyaW5nO1xuICAgICAgb25DbGljazogKCkgPT4gdm9pZDtcbiAgICB9PiA9IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b3duJyxcbiAgICAgICAgdGV4OiAndG93bl9jbHVzdGVyJyxcbiAgICAgICAgbm9ybVg6IDAuMTIsXG4gICAgICAgIHRpdGxlOiAnV2lsbG93IENyZWVrJyxcbiAgICAgICAgc3ViOiAnV2VsbHM6IDI4bScsXG4gICAgICAgIG9uQ2xpY2s6ICgpID0+IHRoaXMuY2FsbGJhY2tzPy5vblNlbGVjdFRvd24oKSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbm9ydGhfcGl2b3QnLFxuICAgICAgICB0ZXg6ICdmYXJtX3Bpdm90JyxcbiAgICAgICAgbm9ybVg6IDAuMzIsXG4gICAgICAgIHRpdGxlOiAnTm9ydGggUGl2b3QnLFxuICAgICAgICBzdWI6ICdDaXJjbGUgcj0xMjBtJyxcbiAgICAgICAgb25DbGljazogKCkgPT4gdGhpcy5jYWxsYmFja3M/Lm9uU2VsZWN0RmFybSgnbm9ydGhfcGl2b3QnKSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWVhZG93X2RyaXAnLFxuICAgICAgICB0ZXg6ICdmYXJtX2RyaXAnLFxuICAgICAgICBub3JtWDogMC41MixcbiAgICAgICAgdGl0bGU6ICdNZWFkb3cgRHJpcCcsXG4gICAgICAgIHN1YjogJ1JlY3QgMTgwXHUwMEQ3MTEwbScsXG4gICAgICAgIG9uQ2xpY2s6ICgpID0+IHRoaXMuY2FsbGJhY2tzPy5vblNlbGVjdEZhcm0oJ21lYWRvd19kcmlwJyksXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N1bnJpZGdlX3Bpdm90JyxcbiAgICAgICAgdGV4OiAnZmFybV9waXZvdCcsXG4gICAgICAgIG5vcm1YOiAwLjcyLFxuICAgICAgICB0aXRsZTogJ1N1bnJpZGdlIFBpdm90JyxcbiAgICAgICAgc3ViOiAnQ2lyY2xlIHI9MTQwbScsXG4gICAgICAgIG9uQ2xpY2s6ICgpID0+IHRoaXMuY2FsbGJhY2tzPy5vblNlbGVjdEZhcm0oJ3N1bnJpZGdlX3Bpdm90JyksXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NhdGNobWVudCcsXG4gICAgICAgIHRleDogJ2NhdGNobWVudF9iYXNpbicsXG4gICAgICAgIG5vcm1YOiAwLjg5LFxuICAgICAgICB0aXRsZTogJ0NhdGNobWVudCcsXG4gICAgICAgIHN1YjogJ1JhaW4gU3RvcmFnZScsXG4gICAgICAgIG9uQ2xpY2s6ICgpID0+IHRoaXMuY2FsbGJhY2tzPy5vblNlbGVjdENhdGNobWVudCgpLFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBjZmcgb2YgY29uZmlncykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsIGNmZy50ZXgpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk1KVxuICAgICAgICAuc2V0RGVwdGgoNSlcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgaWYgKGNmZy5pZCA9PT0gJ3N1bnJpZGdlX3Bpdm90Jykge1xuICAgICAgICBzcHJpdGUuc2V0VGludCgweGY2ZWNkOCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuICAgICAgY29uc3QgbGFiZWxUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgY2ZnLnRpdGxlLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg5KTtcblxuICAgICAgY29uc3Qgc3ViVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGNmZy5zdWIsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgY29sb3I6ICcjYmZlOGZmJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgICBzcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5nYW1lU3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICBjZmcub25DbGljaygpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuZ2FtZVN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgc3ByaXRlLnNldFNjYWxlKHRoaXMuZ2V0TGFuZG1hcmtTY2FsZShjZmcuaWQpICogMS4wNSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICBzcHJpdGUuc2V0U2NhbGUodGhpcy5nZXRMYW5kbWFya1NjYWxlKGNmZy5pZCkpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubGFuZG1hcmtzLnB1c2goe1xuICAgICAgICBpZDogY2ZnLmlkLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGxhYmVsQmcsXG4gICAgICAgIGxhYmVsVGV4dCxcbiAgICAgICAgc3ViVGV4dCxcbiAgICAgICAgbm9ybVg6IGNmZy5ub3JtWCxcbiAgICAgICAgYmFzZVNjYWxlOiAxLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNC4gVW5kZXJncm91bmQgZGVwdGggdGlja3MgJiB0aHJlc2hvbGQgbGFiZWxzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmNWVmZTInLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjAsIDM0LCA0NCwgMC42MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuICAgICAgdGhpcy5kZXB0aExhYmVscy5wdXNoKHQpO1xuICAgIH1cblxuICAgIHRoaXMudG93blRocmVzaG9sZExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTSEFMTE9XIFRPV04gV0VMTCBERVBUSCAoMjguMCBtKScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZlNGRmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxODIsIDM4LCAzMCwgMC44NSknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLmFxdWlmZXJCYW5uZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTSEFSRUQgVU5ERVJHUk9VTkQgQVFVSUZFUicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZGZmNmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMiwgNTgsIDkyLCAwLjY1KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMyB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICAvLyA1LiBJbml0aWFsaXplIHJhaW5kcm9wIHBvb2xcbiAgICB0aGlzLnJhaW5Ecm9wcyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IDU1IH0sICgpID0+ICh7XG4gICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgIHNwZWVkOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgIGxlbjogMTAgKyBNYXRoLnJhbmRvbSgpICogMTIsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gIH1cblxuICB0cmlnZ2VyWWVhckFuaW1hdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnllYXJBbmltVGltZXIgPSAxLjY1O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRHcm91bmRZKGg6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoaCAqIDAuNDUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkZXB0aFRvU2NyZWVuWShkZXB0aE06IG51bWJlciwgaDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBncm91bmRZID0gdGhpcy5nZXRHcm91bmRZKGgpO1xuICAgIGNvbnN0IGJvdHRvbVkgPSBoIC0gMTg7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDU4LCBkZXB0aE0pKTtcbiAgICByZXR1cm4gZ3JvdW5kWSArIChjbGFtcGVkIC8gNTgpICogKGJvdHRvbVkgLSBncm91bmRZKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TGFuZG1hcmtTY2FsZShpZDogc3RyaW5nKTogbnVtYmVyIHtcbiAgICBjb25zdCBsbSA9IHRoaXMubGFuZG1hcmtzLmZpbmQoKGwpID0+IGwuaWQgPT09IGlkKTtcbiAgICByZXR1cm4gbG0gPyBsbS5iYXNlU2NhbGUgOiAwLjQ7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZ3JvdW5kWSA9IHRoaXMuZ2V0R3JvdW5kWShoKTtcblxuICAgIC8vIEZpdCBza3kgaW1hZ2UgY2xlYW5seSBhYm92ZSBncm91bmQgbGluZVxuICAgIGNvbnN0IHNreVNjYWxlWCA9IHcgLyAyMDQ4O1xuICAgIGNvbnN0IHNreVNjYWxlWSA9IChncm91bmRZICogMS40NSkgLyAxMDI0O1xuICAgIGNvbnN0IHNreVNjYWxlID0gTWF0aC5tYXgoc2t5U2NhbGVYLCBza3lTY2FsZVkpO1xuICAgIHRoaXMuc2t5SW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgZ3JvdW5kWSArIDEyKS5zZXRTY2FsZShza3lTY2FsZSk7XG4gICAgdGhpcy53ZWF0aGVyVGludC5zZXRTaXplKHcsIGdyb3VuZFkgKyAxMik7XG5cbiAgICAvLyBTY2FsZSBzdXJmYWNlIHNwcml0ZXMgcHJvcG9ydGlvbmFsbHkgdG8gdmlld3BvcnQgd2lkdGhcbiAgICBjb25zdCB1bml0VyA9IE1hdGgubWluKDIwMCwgTWF0aC5tYXgoMTEwLCB3ICogMC4xNjUpKTtcbiAgICBmb3IgKGNvbnN0IGxtIG9mIHRoaXMubGFuZG1hcmtzKSB7XG4gICAgICBjb25zdCB0ZXhXID0gbG0uc3ByaXRlLndpZHRoIHx8IDUxMjtcbiAgICAgIGNvbnN0IGZhY3RvciA9XG4gICAgICAgIGxtLmlkID09PSAnY2F0Y2htZW50J1xuICAgICAgICAgID8gMS4wNVxuICAgICAgICAgIDogbG0uaWQgPT09ICd0b3duJ1xuICAgICAgICAgICAgPyAxLjA2XG4gICAgICAgICAgICA6IGxtLmlkID09PSAnbWVhZG93X2RyaXAnXG4gICAgICAgICAgICAgID8gMC45NlxuICAgICAgICAgICAgICA6IDEuMjQ7XG4gICAgICBsbS5iYXNlU2NhbGUgPSAodW5pdFcgKiBmYWN0b3IpIC8gdGV4VztcbiAgICAgIGxtLnNwcml0ZS5zZXRTY2FsZShsbS5iYXNlU2NhbGUpO1xuICAgICAgY29uc3QgeCA9IHcgKiBsbS5ub3JtWDtcbiAgICAgIGNvbnN0IHlPZmZzZXQgPSBsbS5pZCA9PT0gJ2NhdGNobWVudCcgPyAxNCA6IDY7XG4gICAgICBsbS5zcHJpdGUuc2V0UG9zaXRpb24oeCwgZ3JvdW5kWSArIHlPZmZzZXQpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIGRlcHRoIGxhYmVscyBvbiBsZWZ0IG1hcmdpblxuICAgIGNvbnN0IHRpY2tEZXB0aHMgPSBbMTIsIDI4LCA0MCwgNTJdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5kZXB0aExhYmVscy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZCA9IHRpY2tEZXB0aHNbaV07XG4gICAgICB0aGlzLmRlcHRoTGFiZWxzW2ldLnNldFRleHQoYCR7ZH0gbWApO1xuICAgICAgdGhpcy5kZXB0aExhYmVsc1tpXS5zZXRQb3NpdGlvbigxMCwgdGhpcy5kZXB0aFRvU2NyZWVuWShkLCBoKSk7XG4gICAgfVxuXG4gICAgY29uc3Qgd2VsbFkgPSB0aGlzLmRlcHRoVG9TY3JlZW5ZKHRoaXMuZ2FtZVN0YXRlPy5hcXVpZmVyLnRvd25XZWxsRGVwdGhNID8/IDI4LCBoKTtcbiAgICB0aGlzLnRvd25UaHJlc2hvbGRMYWJlbC5zZXRQb3NpdGlvbih3IC0gMTQsIHdlbGxZIC0gMTIpO1xuICAgIHRoaXMuYXF1aWZlckJhbm5lclRleHQuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAtIDg4KTtcbiAgfVxuXG4gIHN0ZXBWaXN1YWxzKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0U2Vjb25kcztcbiAgICBpZiAodGhpcy55ZWFyQW5pbVRpbWVyID4gMCkge1xuICAgICAgdGhpcy55ZWFyQW5pbVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy55ZWFyQW5pbVRpbWVyIC0gZHRTZWNvbmRzKTtcbiAgICB9XG5cbiAgICBpZiAoIXRoaXMuZ2FtZVN0YXRlKSByZXR1cm47XG5cbiAgICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZSBkaXNwbGF5ZWQgd2F0ZXIgdGFibGUgZGVwdGggdG93YXJkIGFjdHVhbCBkZXB0aFxuICAgIGNvbnN0IHRhcmdldERlcHRoID0gdGhpcy5nYW1lU3RhdGUuYXF1aWZlci53YXRlclRhYmxlRGVwdGhNO1xuICAgIHRoaXMuZGlzcGxheURlcHRoTSArPSAodGFyZ2V0RGVwdGggLSB0aGlzLmRpc3BsYXlEZXB0aE0pICogTWF0aC5taW4oMSwgZHRTZWNvbmRzICogMy44KTtcblxuICAgIC8vIFN3YXAgZmFybSB0ZXh0dXJlIGlmIHJldHJvZml0dGVkIHRvIGRyaXBcbiAgICBmb3IgKGNvbnN0IGxtIG9mIHRoaXMubGFuZG1hcmtzKSB7XG4gICAgICBjb25zdCBmYXJtID0gdGhpcy5nYW1lU3RhdGUuZmFybXMuZmluZCgoZikgPT4gZi5pZCA9PT0gbG0uaWQpO1xuICAgICAgaWYgKGZhcm0pIHtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWRUZXggPSBmYXJtLmlycmlnYXRpb25UeXBlID09PSAnZHJpcCcgPyAnZmFybV9kcmlwJyA6ICdmYXJtX3Bpdm90JztcbiAgICAgICAgaWYgKGxtLnNwcml0ZS50ZXh0dXJlLmtleSAhPT0gZXhwZWN0ZWRUZXgpIHtcbiAgICAgICAgICBsbS5zcHJpdGUuc2V0VGV4dHVyZShleHBlY3RlZFRleCk7XG4gICAgICAgICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU3VidGxlIHZpc3VhbCBmZWVkYmFjayBpZiBmYXJtIHZpYWJpbGl0eSBpcyBsb3dcbiAgICAgICAgaWYgKGZhcm0udmlhYmlsaXR5IDw9IDApIHtcbiAgICAgICAgICBsbS5zcHJpdGUuc2V0VGludCgweDg4Nzc2Nik7XG4gICAgICAgIH0gZWxzZSBpZiAoZmFybS5pZCA9PT0gJ3N1bnJpZGdlX3Bpdm90JyAmJiBmYXJtLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnKSB7XG4gICAgICAgICAgbG0uc3ByaXRlLnNldFRpbnQoMHhmNmVjZDgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGxtLnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZHJhd1dlYXRoZXJUaW50KCk7XG4gICAgdGhpcy5kcmF3Q3V0YXdheUFuZEFxdWlmZXIoKTtcbiAgICB0aGlzLmRyYXdMYW5kbWFya0JhZGdlcygpO1xuICAgIHRoaXMuZHJhd0Zsb3dzQW5kUmFpbihkdFNlY29uZHMpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwVmlzdWFscyhkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXZWF0aGVyVGludCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5nYW1lU3RhdGUud2VhdGhlcjtcbiAgICBpZiAodyA9PT0gJ3dldCcpIHtcbiAgICAgIHRoaXMud2VhdGhlclRpbnQuc2V0RmlsbFN0eWxlKDB4Mjg1ODc4LCAwLjE0KTtcbiAgICB9IGVsc2UgaWYgKHcgPT09ICdkcnknKSB7XG4gICAgICB0aGlzLndlYXRoZXJUaW50LnNldEZpbGxTdHlsZSgweGU2OWIzOCwgMC4xMCk7XG4gICAgfSBlbHNlIGlmICh3ID09PSAnZHJvdWdodCcpIHtcbiAgICAgIHRoaXMud2VhdGhlclRpbnQuc2V0RmlsbFN0eWxlKDB4ZDk2YjI3LCAwLjIwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53ZWF0aGVyVGludC5zZXRGaWxsU3R5bGUoMHgwMDAwMDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0N1dGF3YXlBbmRBcXVpZmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBncm91bmRZID0gdGhpcy5nZXRHcm91bmRZKGgpO1xuXG4gICAgdGhpcy5jdXRhd2F5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy53YXRlckdmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gU3VyZmFjZSBsdXNoIGdyYXNzIHZlcmdlXG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxTdHlsZSgweDVmYTI0MywgMSk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxSZWN0KDAsIGdyb3VuZFkgLSA2LCB3LCAxNCk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxTdHlsZSgweDQxN2EyYywgMSk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxSZWN0KDAsIGdyb3VuZFkgKyA2LCB3LCA2KTtcblxuICAgIC8vIDIuIEdlb2xvZ2ljYWwgc29pbCBzdHJhdGEgbGF5ZXJzXG4gICAgY29uc3QgeVJvb3QgPSB0aGlzLmRlcHRoVG9TY3JlZW5ZKDcsIGgpO1xuICAgIGNvbnN0IHlTYW5kID0gdGhpcy5kZXB0aFRvU2NyZWVuWSgxOCwgaCk7XG4gICAgY29uc3QgeUJlZHJvY2sgPSB0aGlzLmRlcHRoVG9TY3JlZW5ZKDU0LCBoKTtcblxuICAgIC8vIExheWVyIEE6IERhcmsgcmljaCB0b3Bzb2lsICgwIC0gN20pXG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxTdHlsZSgweDZlNGEyZSwgMSk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxSZWN0KDAsIGdyb3VuZFkgKyAxMCwgdywgeVJvb3QgLSAoZ3JvdW5kWSArIDEwKSk7XG5cbiAgICAvLyBMYXllciBCOiBQZXJtZWFibGUgb2NocmUgc2FuZCAmIGdyYXZlbCAoNyAtIDE4bSlcbiAgICB0aGlzLmN1dGF3YXlHZnguZmlsbFN0eWxlKDB4Yjk4MDRiLCAxKTtcbiAgICB0aGlzLmN1dGF3YXlHZnguZmlsbFJlY3QoMCwgeVJvb3QsIHcsIHlTYW5kIC0geVJvb3QpO1xuXG4gICAgLy8gTGF5ZXIgQzogUG9yb3VzIGxpbWVzdG9uZSBhcXVpZmVyIHJvY2sgKDE4IC0gNTRtKVxuICAgIHRoaXMuY3V0YXdheUdmeC5maWxsU3R5bGUoMHhjOWI4OTYsIDEpO1xuICAgIHRoaXMuY3V0YXdheUdmeC5maWxsUmVjdCgwLCB5U2FuZCwgdywgeUJlZHJvY2sgLSB5U2FuZCk7XG5cbiAgICAvLyBTdWJ0bGUgbGltZXN0b25lIHN0cmF0YSBsaW5lc1xuICAgIHRoaXMuY3V0YXdheUdmeC5saW5lU3R5bGUoMSwgMHhhODk2NzUsIDAuNDUpO1xuICAgIGZvciAobGV0IGQgPSAyMjsgZCA8IDU0OyBkICs9IDYpIHtcbiAgICAgIGNvbnN0IGx5ID0gdGhpcy5kZXB0aFRvU2NyZWVuWShkLCBoKTtcbiAgICAgIHRoaXMuY3V0YXdheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuY3V0YXdheUdmeC5tb3ZlVG8oMCwgbHkpO1xuICAgICAgdGhpcy5jdXRhd2F5R2Z4LmxpbmVUbyh3LCBseSk7XG4gICAgICB0aGlzLmN1dGF3YXlHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIExheWVyIEQ6IEltcGVybWVhYmxlIGNvbmZpbmluZyBjbGF5IGJlZHJvY2sgKDU0bSspXG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxTdHlsZSgweDRhM2YzYSwgMSk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmZpbGxSZWN0KDAsIHlCZWRyb2NrLCB3LCBoIC0geUJlZHJvY2spO1xuXG4gICAgLy8gQ3Jpc3AgZ3JvdW5kIGhvcml6b24gb3V0bGluZVxuICAgIHRoaXMuY3V0YXdheUdmeC5saW5lU3R5bGUoMiwgMHgyYTQ1MjAsIDAuOCk7XG4gICAgdGhpcy5jdXRhd2F5R2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuY3V0YXdheUdmeC5tb3ZlVG8oMCwgZ3JvdW5kWSAtIDYpO1xuICAgIHRoaXMuY3V0YXdheUdmeC5saW5lVG8odywgZ3JvdW5kWSAtIDYpO1xuICAgIHRoaXMuY3V0YXdheUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyAzLiBMaXZlIGZsdWN0dWF0aW5nIGJsdWUgdW5kZXJncm91bmQgd2F0ZXIgdGFibGUhXG4gICAgY29uc3Qgd2F0ZXJZID0gdGhpcy5kZXB0aFRvU2NyZWVuWSh0aGlzLmRpc3BsYXlEZXB0aE0sIGgpO1xuICAgIGNvbnN0IGlzU2hvcnRhZ2UgPSB0aGlzLmdhbWVTdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnZHJ5JztcblxuICAgIC8vIFNhdHVyYXRlZCBhcXVpZmVyIHBvbHlnb24gd2l0aCBhbmltYXRlZCBzdXJmYWNlIHJpcHBsZVxuICAgIHRoaXMud2F0ZXJHZnguZmlsbFN0eWxlKGlzU2hvcnRhZ2UgPyAweDE2NzRhOCA6IDB4MWU5MGNjLCAwLjc4KTtcbiAgICB0aGlzLndhdGVyR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMud2F0ZXJHZngubW92ZVRvKDAsIHlCZWRyb2NrKTtcbiAgICB0aGlzLndhdGVyR2Z4LmxpbmVUbygwLCB3YXRlclkpO1xuICAgIGNvbnN0IHNlZ3MgPSAzNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzZWdzOyBpKyspIHtcbiAgICAgIGNvbnN0IHB4ID0gKGkgLyBzZWdzKSAqIHc7XG4gICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi40ICsgaSAqIDAuNTUpICogMi42ICsgTWF0aC5jb3ModGhpcy5zaW1UaW1lICogMS40IC0gaSAqIDAuMykgKiAxLjQ7XG4gICAgICB0aGlzLndhdGVyR2Z4LmxpbmVUbyhweCwgd2F0ZXJZICsgd2F2ZSk7XG4gICAgfVxuICAgIHRoaXMud2F0ZXJHZngubGluZVRvKHcsIHlCZWRyb2NrKTtcbiAgICB0aGlzLndhdGVyR2Z4LmNsb3NlUGF0aCgpO1xuICAgIHRoaXMud2F0ZXJHZnguZmlsbFBhdGgoKTtcblxuICAgIC8vIERlZXBlciBjZXJ1bGVhbiBncmFkaWVudCBiYW5kIGluIGxvd2VyIGFxdWlmZXJcbiAgICBjb25zdCBkZWVwWSA9IE1hdGgubWluKHlCZWRyb2NrLCB3YXRlclkgKyAoeUJlZHJvY2sgLSB3YXRlclkpICogMC40NSk7XG4gICAgdGhpcy53YXRlckdmeC5maWxsU3R5bGUoMHgwZjVmOTQsIDAuNDUpO1xuICAgIHRoaXMud2F0ZXJHZnguZmlsbFJlY3QoMCwgZGVlcFksIHcsIE1hdGgubWF4KDAsIHlCZWRyb2NrIC0gZGVlcFkpKTtcblxuICAgIC8vIEJyaWdodCB3YXRlci10YWJsZSBjcmVzdCBoaWdobGlnaHQgbGluZVxuICAgIHRoaXMud2F0ZXJHZngubGluZVN0eWxlKDMsIDB4OGJlMmZmLCAwLjk1KTtcbiAgICB0aGlzLndhdGVyR2Z4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNlZ3M7IGkrKykge1xuICAgICAgY29uc3QgcHggPSAoaSAvIHNlZ3MpICogdztcbiAgICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQgKyBpICogMC41NSkgKiAyLjYgKyBNYXRoLmNvcyh0aGlzLnNpbVRpbWUgKiAxLjQgLSBpICogMC4zKSAqIDEuNDtcbiAgICAgIGlmIChpID09PSAwKSB0aGlzLndhdGVyR2Z4Lm1vdmVUbyhweCwgd2F0ZXJZICsgd2F2ZSk7XG4gICAgICBlbHNlIHRoaXMud2F0ZXJHZngubGluZVRvKHB4LCB3YXRlclkgKyB3YXZlKTtcbiAgICB9XG4gICAgdGhpcy53YXRlckdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyA0LiBTaGFsbG93IFRvd24gV2VsbCBEZXB0aCBUaHJlc2hvbGQgTGluZSAoMjggbSlcbiAgICBjb25zdCB3ZWxsWSA9IHRoaXMuZGVwdGhUb1NjcmVlblkodGhpcy5nYW1lU3RhdGUuYXF1aWZlci50b3duV2VsbERlcHRoTSwgaCk7XG4gICAgY29uc3QgZGFzaENvbG9yID0gaXNTaG9ydGFnZSA/IDB4ZmY0YjNlIDogMHhmMmIxMzg7XG4gICAgY29uc3QgcHVsc2VBbHBoYSA9IGlzU2hvcnRhZ2UgPyAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcpIDogMC44NTtcbiAgICB0aGlzLndhdGVyR2Z4LmxpbmVTdHlsZSgyLjUsIGRhc2hDb2xvciwgcHVsc2VBbHBoYSk7XG4gICAgY29uc3QgZGFzaExlbiA9IDEyO1xuICAgIGNvbnN0IGdhcExlbiA9IDg7XG4gICAgZm9yIChsZXQgeCA9IDU4OyB4IDwgdyAtIDEyOyB4ICs9IGRhc2hMZW4gKyBnYXBMZW4pIHtcbiAgICAgIHRoaXMud2F0ZXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLndhdGVyR2Z4Lm1vdmVUbyh4LCB3ZWxsWSk7XG4gICAgICB0aGlzLndhdGVyR2Z4LmxpbmVUbyhNYXRoLm1pbih3IC0gMTIsIHggKyBkYXNoTGVuKSwgd2VsbFkpO1xuICAgICAgdGhpcy53YXRlckdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFxdWlmZXIgYmFubmVyIGxhYmVsXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChcbiAgICAgICgodGhpcy5nYW1lU3RhdGUuYXF1aWZlci52b2x1bWVNMyAtIHRoaXMuZ2FtZVN0YXRlLmFxdWlmZXIubWluVm9sdW1lTTMpIC9cbiAgICAgICAgKHRoaXMuZ2FtZVN0YXRlLmFxdWlmZXIubWF4Vm9sdW1lTTMgLSB0aGlzLmdhbWVTdGF0ZS5hcXVpZmVyLm1pblZvbHVtZU0zKSkgKlxuICAgICAgICAxMDAsXG4gICAgKTtcbiAgICB0aGlzLmFxdWlmZXJCYW5uZXJUZXh0LnNldFRleHQoXG4gICAgICBgQVFVSUZFUjogJHt0aGlzLmdhbWVTdGF0ZS5hcXVpZmVyLnZvbHVtZU0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMgKCR7cGN0fSUgY2FwYWNpdHkgXHUwMEI3ICR7dGhpcy5kaXNwbGF5RGVwdGhNLnRvRml4ZWQoMSl9IG0gZGVwdGgpYCxcbiAgICApO1xuICAgIHRoaXMuYXF1aWZlckJhbm5lclRleHQuc2V0UG9zaXRpb24odyAqIDAuNSwgTWF0aC5taW4oeUJlZHJvY2sgLSAxOCwgTWF0aC5tYXgod2F0ZXJZICsgMjQsIGggLSA5MikpKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhbmRtYXJrQmFkZ2VzKCk6IHZvaWQge1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBncm91bmRZID0gdGhpcy5nZXRHcm91bmRZKGgpO1xuICAgIGNvbnN0IHNob3dCYWRnZXMgPSB0aGlzLmdhbWVTdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcblxuICAgIGZvciAoY29uc3QgbG0gb2YgdGhpcy5sYW5kbWFya3MpIHtcbiAgICAgIGxtLmxhYmVsQmcuY2xlYXIoKTtcbiAgICAgIGxtLmxhYmVsVGV4dC5zZXRWaXNpYmxlKHNob3dCYWRnZXMpO1xuICAgICAgbG0uc3ViVGV4dC5zZXRWaXNpYmxlKHNob3dCYWRnZXMpO1xuICAgICAgaWYgKCFzaG93QmFkZ2VzKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgeCA9IGxtLnNwcml0ZS54O1xuICAgICAgY29uc3QgdG9wWSA9IGxtLnNwcml0ZS55IC0gbG0uc3ByaXRlLmRpc3BsYXlIZWlnaHQgLSAxODtcbiAgICAgIGNvbnN0IGJhZGdlWSA9IE1hdGgubWF4KDc2LCBNYXRoLm1pbihncm91bmRZIC0gNTQsIHRvcFkpKTtcblxuICAgICAgbGV0IHN1YlN0ciA9ICcnO1xuICAgICAgbGV0IGJvcmRlckNvbCA9IDB4N2NkNGY4O1xuICAgICAgbGV0IGJnQ29sID0gMHgxMzI2MzM7XG5cbiAgICAgIGlmIChsbS5pZCA9PT0gJ3Rvd24nKSB7XG4gICAgICAgIGNvbnN0IHN0ID0gdGhpcy5nYW1lU3RhdGUuYXF1aWZlci50b3duV2VsbFN0YXR1cztcbiAgICAgICAgc3ViU3RyID0gc3QgPT09ICdkcnknID8gJ1dFTExTIERSWSEnIDogc3QgPT09ICdsb3cnID8gJ1dFTExTIExPVycgOiAnV2VsbHMgT0snO1xuICAgICAgICBib3JkZXJDb2wgPSBzdCA9PT0gJ2RyeScgPyAweGZmNWE0ZiA6IHN0ID09PSAnbG93JyA/IDB4ZjViMzQyIDogMHg1NGQ5ODc7XG4gICAgICAgIGJnQ29sID0gc3QgPT09ICdkcnknID8gMHg2ZTE4MTIgOiAweDEzMjYzMztcbiAgICAgIH0gZWxzZSBpZiAobG0uaWQgPT09ICdjYXRjaG1lbnQnKSB7XG4gICAgICAgIHN1YlN0ciA9IGBMdi4ke3RoaXMuZ2FtZVN0YXRlLnBvbGljeS5jYXRjaG1lbnRMZXZlbH0gXHUwMEI3ICR7TWF0aC5yb3VuZCh0aGlzLmdhbWVTdGF0ZS5wb2xpY3kuY2F0Y2htZW50U3RvcmVkTTMgLyAxMDAwKX1rIG1cdTAwQjNgO1xuICAgICAgICBib3JkZXJDb2wgPSAweDRjYzRmMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGZhcm0gPSB0aGlzLmdhbWVTdGF0ZS5mYXJtcy5maW5kKChmKSA9PiBmLmlkID09PSBsbS5pZCk7XG4gICAgICAgIGlmIChmYXJtKSB7XG4gICAgICAgICAgY29uc3QgY2hlY2sgPSBmYXJtLnZlcmlmaWVkVGhpc1llYXIgPyAnXHUyNzEzICcgOiAnJztcbiAgICAgICAgICBjb25zdCB0eXBlTGFiZWwgPSBmYXJtLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnID8gYHI9JHtmYXJtLnJhZGl1c019bWAgOiBgJHtmYXJtLmxlbmd0aE19XHUwMEQ3JHtmYXJtLndpZHRoTX1gO1xuICAgICAgICAgIHN1YlN0ciA9IGAke2NoZWNrfSR7dHlwZUxhYmVsfWA7XG4gICAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9XG4gICAgICAgICAgICB0aGlzLmdhbWVTdGF0ZS5hY3RpdmVEcmF3ZXIgPT09ICdjYWxjdWxhdG9yJyAmJiB0aGlzLmdhbWVTdGF0ZS5zZWxlY3RlZEZhcm1JZCA9PT0gZmFybS5pZDtcbiAgICAgICAgICBib3JkZXJDb2wgPSBpc1NlbGVjdGVkID8gMHhmZmQxNjYgOiBmYXJtLnZlcmlmaWVkVGhpc1llYXIgPyAweDU0ZDk4NyA6IDB4N2NkNGY4O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGxtLnN1YlRleHQuc2V0VGV4dChzdWJTdHIpO1xuICAgICAgY29uc3QgYm94VyA9IE1hdGgubWF4KGxtLmxhYmVsVGV4dC53aWR0aCwgbG0uc3ViVGV4dC53aWR0aCkgKyAxODtcbiAgICAgIGNvbnN0IGJveEggPSAzNDtcblxuICAgICAgbG0ubGFiZWxCZy5maWxsU3R5bGUoYmdDb2wsIDAuODYpO1xuICAgICAgbG0ubGFiZWxCZy5maWxsUm91bmRlZFJlY3QoeCAtIGJveFcgLyAyLCBiYWRnZVkgLSBib3hIIC8gMiwgYm94VywgYm94SCwgOCk7XG4gICAgICBsbS5sYWJlbEJnLmxpbmVTdHlsZSgxLjUsIGJvcmRlckNvbCwgMC45NSk7XG4gICAgICBsbS5sYWJlbEJnLnN0cm9rZVJvdW5kZWRSZWN0KHggLSBib3hXIC8gMiwgYmFkZ2VZIC0gYm94SCAvIDIsIGJveFcsIGJveEgsIDgpO1xuXG4gICAgICBsbS5sYWJlbFRleHQuc2V0UG9zaXRpb24oeCwgYmFkZ2VZIC0gNyk7XG4gICAgICBsbS5zdWJUZXh0LnNldFBvc2l0aW9uKHgsIGJhZGdlWSArIDgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Zsb3dzQW5kUmFpbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IGdyb3VuZFkgPSB0aGlzLmdldEdyb3VuZFkoaCk7XG4gICAgY29uc3Qgd2F0ZXJZID0gdGhpcy5kZXB0aFRvU2NyZWVuWSh0aGlzLmRpc3BsYXlEZXB0aE0sIGgpO1xuICAgIGNvbnN0IHRvd25XZWxsWSA9IHRoaXMuZGVwdGhUb1NjcmVlblkodGhpcy5nYW1lU3RhdGUuYXF1aWZlci50b3duV2VsbERlcHRoTSwgaCk7XG4gICAgY29uc3QgZmFybVdlbGxZID0gdGhpcy5kZXB0aFRvU2NyZWVuWSg0OCwgaCk7XG5cbiAgICB0aGlzLmZsb3dHZnguY2xlYXIoKTtcbiAgICB0aGlzLnJhaW5HZnguY2xlYXIoKTtcblxuICAgIC8vIDEuIFRvd24gU2hhbGxvdyBXZWxsIEJvcmVob2xlIFBpcGUgKGRvd24gdG8gMjhtKVxuICAgIGNvbnN0IHRvd25MbSA9IHRoaXMubGFuZG1hcmtzLmZpbmQoKGwpID0+IGwuaWQgPT09ICd0b3duJyk7XG4gICAgaWYgKHRvd25MbSkge1xuICAgICAgY29uc3QgdHggPSB0b3duTG0uc3ByaXRlLnggKyAxNDtcbiAgICAgIGNvbnN0IGlzRHJ5ID0gdGhpcy5nYW1lU3RhdGUuYXF1aWZlci50b3duV2VsbFN0YXR1cyA9PT0gJ2RyeSc7XG4gICAgICAvLyBQaXBlIGNhc2luZ1xuICAgICAgdGhpcy5mbG93R2Z4LmxpbmVTdHlsZSg2LCAweDNiNGQ1OSwgMSk7XG4gICAgICB0aGlzLmZsb3dHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZsb3dHZngubW92ZVRvKHR4LCBncm91bmRZKTtcbiAgICAgIHRoaXMuZmxvd0dmeC5saW5lVG8odHgsIHRvd25XZWxsWSk7XG4gICAgICB0aGlzLmZsb3dHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBXZWxsIHNjcmVlbiBhdCAyOG1cbiAgICAgIHRoaXMuZmxvd0dmeC5maWxsU3R5bGUoaXNEcnkgPyAweGU2MzkyZSA6IDB4NGNjNGYwLCAxKTtcbiAgICAgIHRoaXMuZmxvd0dmeC5maWxsUm91bmRlZFJlY3QodHggLSA2LCB0b3duV2VsbFkgLSAxMCwgMTIsIDE0LCAzKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgcmlzaW5nIHdhdGVyIGRyb3BsZXRzIGluc2lkZSB0b3duIHBpcGUgaWYgc3VibWVyZ2VkXG4gICAgICBpZiAoIWlzRHJ5KSB7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgcHJvZyA9ICh0aGlzLnNpbVRpbWUgKiAwLjU1ICsgaSAqIDAuMjUpICUgMTtcbiAgICAgICAgICBjb25zdCBweSA9IHRvd25XZWxsWSAtIHByb2cgKiAodG93bldlbGxZIC0gZ3JvdW5kWSk7XG4gICAgICAgICAgdGhpcy5mbG93R2Z4LmZpbGxTdHlsZSgweGE4ZWNmZiwgMC45NSk7XG4gICAgICAgICAgdGhpcy5mbG93R2Z4LmZpbGxDaXJjbGUodHgsIHB5LCAyLjUpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQdWxzaW5nIHJlZCB3YXJuaW5nIHJpbmcgYXQgZXhwb3NlZCB3ZWxsIGludGFrZVxuICAgICAgICBjb25zdCByYWQgPSAxMCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcpICogNDtcbiAgICAgICAgdGhpcy5mbG93R2Z4LmxpbmVTdHlsZSgyLjUsIDB4ZmY0YjNlLCAwLjkpO1xuICAgICAgICB0aGlzLmZsb3dHZnguc3Ryb2tlQ2lyY2xlKHR4LCB0b3duV2VsbFkgLSAyLCByYWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIERlZXAgRmFybSBJcnJpZ2F0aW9uIEJvcmVob2xlcyAoZG93biB0byA0OG0pICsgcHVtcGluZyBmbG93IGRvdHNcbiAgICBmb3IgKGNvbnN0IGZhcm0gb2YgdGhpcy5nYW1lU3RhdGUuZmFybXMpIHtcbiAgICAgIGNvbnN0IGxtID0gdGhpcy5sYW5kbWFya3MuZmluZCgobCkgPT4gbC5pZCA9PT0gZmFybS5pZCk7XG4gICAgICBpZiAoIWxtKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGZ4ID0gbG0uc3ByaXRlLng7XG4gICAgICBjb25zdCBlc3RFeHQgPSBlc3RpbWF0ZUZhcm1Hcm9zc0V4dHJhY3Rpb25NMyhmYXJtLCB0aGlzLmdhbWVTdGF0ZS5wb2xpY3kpO1xuXG4gICAgICAvLyBEZWVwIGJvcmVob2xlIGNhc2luZ1xuICAgICAgdGhpcy5mbG93R2Z4LmxpbmVTdHlsZSg1LCAweDRkNWE2MywgMC45NSk7XG4gICAgICB0aGlzLmZsb3dHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZsb3dHZngubW92ZVRvKGZ4LCBncm91bmRZICsgMik7XG4gICAgICB0aGlzLmZsb3dHZngubGluZVRvKGZ4LCBmYXJtV2VsbFkpO1xuICAgICAgdGhpcy5mbG93R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gUHVtcCBpbnRha2Ugc2NyZWVuXG4gICAgICB0aGlzLmZsb3dHZnguZmlsbFN0eWxlKDB4Mjg5OGQ0LCAxKTtcbiAgICAgIHRoaXMuZmxvd0dmeC5maWxsUm91bmRlZFJlY3QoZnggLSA1LCBmYXJtV2VsbFkgLSAxMiwgMTAsIDE0LCAyKTtcblxuICAgICAgLy8gUHVtcGluZyBzcGVlZCBwcm9wb3J0aW9uYWwgdG8gZXh0cmFjdGlvbiAoZmFzdGVyIGR1cmluZyBZZWFyIFNpbXVsYXRpb24pXG4gICAgICBpZiAoZmFybS52aWFiaWxpdHkgPiAwICYmIGVzdEV4dCA+IDApIHtcbiAgICAgICAgY29uc3QgYm9vc3QgPSB0aGlzLnllYXJBbmltVGltZXIgPiAwID8gMi40IDogMS4wO1xuICAgICAgICBjb25zdCBzcGVlZCA9ICgwLjMgKyAoZXN0RXh0IC8gNDAwMDApICogMC41NSkgKiBib29zdDtcbiAgICAgICAgY29uc3QgZG90cyA9IGVzdEV4dCA+IDI1MDAwID8gNiA6IDQ7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZG90czsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgcHJvZyA9ICh0aGlzLnNpbVRpbWUgKiBzcGVlZCArIGkgLyBkb3RzKSAlIDE7XG4gICAgICAgICAgY29uc3QgcHkgPSBmYXJtV2VsbFkgLSBwcm9nICogKGZhcm1XZWxsWSAtIGdyb3VuZFkpO1xuICAgICAgICAgIHRoaXMuZmxvd0dmeC5maWxsU3R5bGUoMHg3ZWUwZmYsIDAuOTIpO1xuICAgICAgICAgIHRoaXMuZmxvd0dmeC5maWxsQ2lyY2xlKGZ4LCBweSwgMi40KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFN1YnRsZSBzdXJmYWNlIHNwcmlua2xlci9kcmlwIG1pc3QgYW5pbWF0aW9uXG4gICAgICAgIGNvbnN0IG1pc3RBbHBoYSA9IHRoaXMueWVhckFuaW1UaW1lciA+IDAgPyAwLjg1IDogMC40O1xuICAgICAgICB0aGlzLmZsb3dHZnguZmlsbFN0eWxlKDB4OWJlNmZmLCBtaXN0QWxwaGEpO1xuICAgICAgICBmb3IgKGxldCBtID0gLTI7IG0gPD0gMjsgbSsrKSB7XG4gICAgICAgICAgY29uc3QgbXggPSBmeCArIG0gKiAxNCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUgKyBtKSAqIDI7XG4gICAgICAgICAgY29uc3QgbXkgPSBncm91bmRZIC0gMTIgLSBNYXRoLmFicyhNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0ICsgbSkpICogKGZhcm0uaXJyaWdhdGlvblR5cGUgPT09ICdwaXZvdCcgPyAxNCA6IDUpO1xuICAgICAgICAgIHRoaXMuZmxvd0dmeC5maWxsQ2lyY2xlKG14LCBteSwgMik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBTZWFzb25hbCByYWluZmFsbCAmIHNvaWwgaW5maWx0cmF0aW9uIHN0cmVha3MgKFdldCAvIE5vcm1hbCBvciBkdXJpbmcgWWVhciBBbmltKVxuICAgIGNvbnN0IHNob3dSYWluID1cbiAgICAgIHRoaXMuZ2FtZVN0YXRlLndlYXRoZXIgPT09ICd3ZXQnIHx8XG4gICAgICAodGhpcy55ZWFyQW5pbVRpbWVyID4gMCAmJiB0aGlzLmdhbWVTdGF0ZS53ZWF0aGVyICE9PSAnZHJvdWdodCcpO1xuICAgIGlmIChzaG93UmFpbikge1xuICAgICAgY29uc3QgaW50ZW5zaXR5ID0gdGhpcy5nYW1lU3RhdGUud2VhdGhlciA9PT0gJ3dldCcgPyAxLjAgOiAwLjU1O1xuICAgICAgY29uc3QgY291bnQgPSBNYXRoLmZsb29yKHRoaXMucmFpbkRyb3BzLmxlbmd0aCAqIGludGVuc2l0eSk7XG4gICAgICB0aGlzLnJhaW5HZngubGluZVN0eWxlKDEuNiwgMHhjN2VlZmYsIDAuNjIpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGQgPSB0aGlzLnJhaW5Ecm9wc1tpXTtcbiAgICAgICAgZC55ID0gKGQueSArIGQuc3BlZWQgKiBkdCkgJSAxO1xuICAgICAgICBjb25zdCByeCA9IGQueCAqIHc7XG4gICAgICAgIGNvbnN0IHJ5ID0gZC55ICogKGdyb3VuZFkgKyA0KTtcbiAgICAgICAgdGhpcy5yYWluR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLnJhaW5HZngubW92ZVRvKHJ4LCByeSk7XG4gICAgICAgIHRoaXMucmFpbkdmeC5saW5lVG8ocnggLSAzLCByeSArIGQubGVuKTtcbiAgICAgICAgdGhpcy5yYWluR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRG93bndhcmQgcGVyY29sYXRpb24gZHJvcGxldHMgaW4gdW5zYXR1cmF0ZWQgc29pbCBhYm92ZSB3YXRlciB0YWJsZVxuICAgICAgaWYgKHdhdGVyWSA+IGdyb3VuZFkgKyAxOCkge1xuICAgICAgICB0aGlzLmZsb3dHZnguZmlsbFN0eWxlKDB4NTJjNGY1LCAwLjY1KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgcHggPSAoKGkgKyAwLjUpIC8gMTIpICogdztcbiAgICAgICAgICBjb25zdCBwcm9nID0gKHRoaXMuc2ltVGltZSAqIDAuNCArIGkgKiAwLjE5KSAlIDE7XG4gICAgICAgICAgY29uc3QgcHkgPSBncm91bmRZICsgMTIgKyBwcm9nICogKHdhdGVyWSAtIGdyb3VuZFkgLSAxNCk7XG4gICAgICAgICAgdGhpcy5mbG93R2Z4LmZpbGxDaXJjbGUocHgsIHB5LCAyLjIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBcXVpZmVyU3RhdGUsXG4gIEVtZXJnZW5jeUNhcExldmVsLFxuICBGYXJtUGxvdCxcbiAgR2FtZVN0YXRlLFxuICBNYXJrZXRPZmZlcixcbiAgUG9saWN5U3RhdGUsXG4gIFdlYXRoZXJUeXBlLFxuICBZZWFyUmVwb3J0LFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRPV05fRVhUUkFDVElPTl9NMyA9IDk1MDA7XG5leHBvcnQgY29uc3QgQVFVSUZFUl9NQVhfTTMgPSAyNjAwMDA7XG5leHBvcnQgY29uc3QgQVFVSUZFUl9NSU5fTTMgPSA0MDAwMDtcbmV4cG9ydCBjb25zdCBUT1dOX1dFTExfREVQVEhfTSA9IDI4LjA7XG5leHBvcnQgY29uc3QgTUFYX1lFQVJTID0gMTA7XG5cbmludGVyZmFjZSBXZWF0aGVyU2NoZWR1bGVFbnRyeSB7XG4gIHdlYXRoZXI6IFdlYXRoZXJUeXBlO1xuICByZWNoYXJnZU0zOiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG59XG5cbmNvbnN0IFdFQVRIRVJfU0NIRURVTEU6IFdlYXRoZXJTY2hlZHVsZUVudHJ5W10gPSBbXG4gIHsgd2VhdGhlcjogJ25vcm1hbCcsIHJlY2hhcmdlTTM6IDcyMDAwLCBsYWJlbDogJ05vcm1hbCBSYWluJyB9LFxuICB7IHdlYXRoZXI6ICdkcnknLCByZWNoYXJnZU0zOiA1NDAwMCwgbGFiZWw6ICdEcnkgU3BlbGwnIH0sXG4gIHsgd2VhdGhlcjogJ3dldCcsIHJlY2hhcmdlTTM6IDkyMDAwLCBsYWJlbDogJ1dldCBTZWFzb24nIH0sXG4gIHsgd2VhdGhlcjogJ25vcm1hbCcsIHJlY2hhcmdlTTM6IDc0MDAwLCBsYWJlbDogJ05vcm1hbCBSYWluJyB9LFxuICB7IHdlYXRoZXI6ICdkcm91Z2h0JywgcmVjaGFyZ2VNMzogNDQwMDAsIGxhYmVsOiAnU2V2ZXJlIERyb3VnaHQnIH0sXG4gIHsgd2VhdGhlcjogJ25vcm1hbCcsIHJlY2hhcmdlTTM6IDc1MDAwLCBsYWJlbDogJ05vcm1hbCBSYWluJyB9LFxuICB7IHdlYXRoZXI6ICd3ZXQnLCByZWNoYXJnZU0zOiA5NTAwMCwgbGFiZWw6ICdXZXQgU2Vhc29uJyB9LFxuICB7IHdlYXRoZXI6ICdkcnknLCByZWNoYXJnZU0zOiA1NjAwMCwgbGFiZWw6ICdEcnkgU3BlbGwnIH0sXG4gIHsgd2VhdGhlcjogJ2Ryb3VnaHQnLCByZWNoYXJnZU0zOiA0NjAwMCwgbGFiZWw6ICdTZXZlcmUgRHJvdWdodCcgfSxcbiAgeyB3ZWF0aGVyOiAnbm9ybWFsJywgcmVjaGFyZ2VNMzogNzgwMDAsIGxhYmVsOiAnTm9ybWFsIFJhaW4nIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0V2VhdGhlckluZm8oeWVhcjogbnVtYmVyKTogV2VhdGhlclNjaGVkdWxlRW50cnkge1xuICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihXRUFUSEVSX1NDSEVEVUxFLmxlbmd0aCAtIDEsIHllYXIgLSAxKSk7XG4gIHJldHVybiBXRUFUSEVSX1NDSEVEVUxFW2lkeF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlRGVwdGhGcm9tVm9sdW1lKHZvbHVtZU0zOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoQVFVSUZFUl9NSU5fTTMsIE1hdGgubWluKEFRVUlGRVJfTUFYX00zLCB2b2x1bWVNMykpO1xuICBjb25zdCByYXRpbyA9IChBUVVJRkVSX01BWF9NMyAtIGNsYW1wZWQpIC8gKEFRVUlGRVJfTUFYX00zIC0gQVFVSUZFUl9NSU5fTTMpO1xuICByZXR1cm4gTWF0aC5yb3VuZCgoMTIuMCArIHJhdGlvICogNDAuMCkgKiAxMCkgLyAxMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVXZWxsU3RhdHVzKGRlcHRoTTogbnVtYmVyKTogJ2hlYWx0aHknIHwgJ2xvdycgfCAnZHJ5JyB7XG4gIGlmIChkZXB0aE0gPj0gVE9XTl9XRUxMX0RFUFRIX00pIHJldHVybiAnZHJ5JztcbiAgaWYgKGRlcHRoTSA+PSBUT1dOX1dFTExfREVQVEhfTSAtIDIuMikgcmV0dXJuICdsb3cnO1xuICByZXR1cm4gJ2hlYWx0aHknO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUZhcm1BcmVhTTIoZmFybTogRmFybVBsb3QpOiBudW1iZXIge1xuICBpZiAoZmFybS5pcnJpZ2F0aW9uVHlwZSA9PT0gJ3Bpdm90Jykge1xuICAgIGNvbnN0IHIgPSBmYXJtLnJhZGl1c00gPz8gMTAwO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKE1hdGguUEkgKiByICogcik7XG4gIH1cbiAgY29uc3QgbCA9IGZhcm0ubGVuZ3RoTSA/PyAxNTA7XG4gIGNvbnN0IHcgPSBmYXJtLndpZHRoTSA/PyAxMDA7XG4gIHJldHVybiBNYXRoLnJvdW5kKGwgKiB3KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVGYXJtTmV0Vm9sdW1lTTMoZmFybTogRmFybVBsb3QpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5yb3VuZChjb21wdXRlRmFybUFyZWFNMihmYXJtKSAqIGZhcm0udGFyZ2V0RGVwdGhNKTtcbn1cblxuLyoqXG4gKiBFc3RpbWF0ZXMgZ3Jvc3MgZ3JvdW5kd2F0ZXIgcHVtcCBkcmF3IChtXHUwMEIzKSBmb3IgYSBmYXJtIHVuZGVyIGN1cnJlbnQgcG9saWN5ICYgc2V0dGluZ3MuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBlc3RpbWF0ZUZhcm1Hcm9zc0V4dHJhY3Rpb25NMyhcbiAgZmFybTogRmFybVBsb3QsXG4gIHBvbGljeTogUG9saWN5U3RhdGUsXG4pOiBudW1iZXIge1xuICBpZiAoZmFybS52aWFiaWxpdHkgPD0gMCkgcmV0dXJuIDA7XG4gIGNvbnN0IG5ldFRhcmdldCA9IGNvbXB1dGVGYXJtTmV0Vm9sdW1lTTMoZmFybSk7XG4gIGNvbnN0IHdhc3RlRmFjdG9yID0gZmFybS52ZXJpZmllZFRoaXNZZWFyID8gMS4wIDogMS4xMjtcbiAgLy8gRXhjZXNzIHByaWNpbmcgbnVkZ2VzIGZhcm1zIHRvIHRyaW0gdm9sdW50YXJ5IHdhc3RlIHNsaWdodGx5IGlmIG92ZXIgcXVvdGFcbiAgbGV0IHBsYW5uZWRHcm9zcyA9IChuZXRUYXJnZXQgLyBmYXJtLmVmZmljaWVuY3kpICogZmFybS5hbGxvY2F0aW9uUGN0ICogd2FzdGVGYWN0b3I7XG4gIGlmIChwbGFubmVkR3Jvc3MgPiBmYXJtLnF1b3RhTTMgJiYgcG9saWN5LmV4Y2Vzc1ByaWNlID4gMC4zNSkge1xuICAgIGNvbnN0IHByaWNlRGFtcCA9IE1hdGgubWluKDAuMTYsIChwb2xpY3kuZXhjZXNzUHJpY2UgLSAwLjM1KSAqIDAuMjQpO1xuICAgIHBsYW5uZWRHcm9zcyAqPSAxIC0gcHJpY2VEYW1wO1xuICB9XG4gIC8vIEVtZXJnZW5jeSBjYXAgZW5mb3JjZXMgbWFuZGF0b3J5IGV4dHJhY3Rpb24gY3V0YmFja1xuICBpZiAocG9saWN5LmVtZXJnZW5jeUNhcFBjdCA+IDApIHtcbiAgICBwbGFubmVkR3Jvc3MgKj0gMSAtIHBvbGljeS5lbWVyZ2VuY3lDYXBQY3QgLyAxMDA7XG4gIH1cbiAgcmV0dXJuIE1hdGgucm91bmQocGxhbm5lZEdyb3NzKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGVzdGltYXRlVmFsbGV5VG90YWxzKHN0YXRlOiBHYW1lU3RhdGUpOiB7XG4gIGZhcm1FeHRyYWN0aW9uTTM6IG51bWJlcjtcbiAgdG93bkV4dHJhY3Rpb25NMzogbnVtYmVyO1xuICBjYXRjaG1lbnRPZmZzZXRNMzogbnVtYmVyO1xuICB0b3RhbEV4dHJhY3Rpb25NMzogbnVtYmVyO1xuICBleHBlY3RlZFJlY2hhcmdlTTM6IG51bWJlcjtcbiAgbmV0QmFsYW5jZU0zOiBudW1iZXI7XG59IHtcbiAgY29uc3QgZmFybUV4dHJhY3Rpb25NMyA9IHN0YXRlLmZhcm1zLnJlZHVjZShcbiAgICAoc3VtLCBmKSA9PiBzdW0gKyBlc3RpbWF0ZUZhcm1Hcm9zc0V4dHJhY3Rpb25NMyhmLCBzdGF0ZS5wb2xpY3kpLFxuICAgIDAsXG4gICk7XG4gIGNvbnN0IHRvd25FeHRyYWN0aW9uTTMgPSBUT1dOX0VYVFJBQ1RJT05fTTM7XG4gIGNvbnN0IGdyb3NzVG90YWwgPSBmYXJtRXh0cmFjdGlvbk0zICsgdG93bkV4dHJhY3Rpb25NMztcbiAgLy8gU3RvcmVkIGNhdGNobWVudCB3YXRlciBvZmZzZXRzIGdyb3VuZHdhdGVyIHB1bXBpbmcgYXV0b21hdGljYWxseVxuICBjb25zdCBjYXRjaG1lbnRPZmZzZXRNMyA9IE1hdGgubWluKFxuICAgIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRTdG9yZWRNMyxcbiAgICBNYXRoLnJvdW5kKGZhcm1FeHRyYWN0aW9uTTMgKiAwLjQ1KSxcbiAgKTtcbiAgY29uc3QgdG90YWxFeHRyYWN0aW9uTTMgPSBNYXRoLm1heCgwLCBncm9zc1RvdGFsIC0gY2F0Y2htZW50T2Zmc2V0TTMpO1xuICBjb25zdCBleHBlY3RlZFJlY2hhcmdlTTMgPSBzdGF0ZS5leHBlY3RlZFJlY2hhcmdlTTM7XG4gIGNvbnN0IG5ldEJhbGFuY2VNMyA9IGV4cGVjdGVkUmVjaGFyZ2VNMyAtIHRvdGFsRXh0cmFjdGlvbk0zO1xuICByZXR1cm4ge1xuICAgIGZhcm1FeHRyYWN0aW9uTTMsXG4gICAgdG93bkV4dHJhY3Rpb25NMyxcbiAgICBjYXRjaG1lbnRPZmZzZXRNMyxcbiAgICB0b3RhbEV4dHJhY3Rpb25NMyxcbiAgICBleHBlY3RlZFJlY2hhcmdlTTMsXG4gICAgbmV0QmFsYW5jZU0zLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdmVyaWZ5RmFybUNhbGN1bGF0aW9uKFxuICBmYXJtOiBGYXJtUGxvdCxcbiAgZW50ZXJlZEFyZWFNMjogbnVtYmVyLFxuICBlbnRlcmVkVm9sdW1lTTM6IG51bWJlcixcbik6IHsgb2s6IGJvb2xlYW47IGV4YWN0QXJlYTogbnVtYmVyOyBleGFjdFZvbHVtZTogbnVtYmVyOyBtZXNzYWdlOiBzdHJpbmcgfSB7XG4gIGNvbnN0IGV4YWN0QXJlYSA9IGNvbXB1dGVGYXJtQXJlYU0yKGZhcm0pO1xuICBjb25zdCBleGFjdFZvbHVtZSA9IGNvbXB1dGVGYXJtTmV0Vm9sdW1lTTMoZmFybSk7XG5cbiAgLy8gQWNjZXB0IGVpdGhlciBNYXRoLlBJICgzLjE0MTU5KSBvciAzLjE0IHdpdGhpbiAyLjUlIHRvbGVyYW5jZVxuICBjb25zdCBhcmVhRXJyID0gTWF0aC5hYnMoZW50ZXJlZEFyZWFNMiAtIGV4YWN0QXJlYSkgLyBNYXRoLm1heCgxLCBleGFjdEFyZWEpO1xuICBjb25zdCB2b2xFcnIgPSBNYXRoLmFicyhlbnRlcmVkVm9sdW1lTTMgLSBleGFjdFZvbHVtZSkgLyBNYXRoLm1heCgxLCBleGFjdFZvbHVtZSk7XG5cbiAgaWYgKGFyZWFFcnIgPD0gMC4wMjUgJiYgdm9sRXJyIDw9IDAuMDI1KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG9rOiB0cnVlLFxuICAgICAgZXhhY3RBcmVhLFxuICAgICAgZXhhY3RWb2x1bWUsXG4gICAgICBtZXNzYWdlOiBgVmVyaWZpZWQhIEV4YWN0IGNyb3Agd2F0ZXIgbmVlZCBpcyAke2V4YWN0Vm9sdW1lLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMuIE92ZXItd2F0ZXJpbmcgd2FzdGUgKC0xMiUpIGVsaW1pbmF0ZWQhYCxcbiAgICB9O1xuICB9XG4gIGlmIChhcmVhRXJyID4gMC4wMjUpIHtcbiAgICBjb25zdCBmb3JtdWxhSGludCA9XG4gICAgICBmYXJtLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnXG4gICAgICAgID8gYEFyZWEgPSBcdTAzQzAgXHUwMEQ3ICR7ZmFybS5yYWRpdXNNfVx1MDBCMiBcdTIyNDggJHtleGFjdEFyZWEudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMmBcbiAgICAgICAgOiBgQXJlYSA9ICR7ZmFybS5sZW5ndGhNfSBcdTAwRDcgJHtmYXJtLndpZHRoTX0gPSAke2V4YWN0QXJlYS50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIyYDtcbiAgICByZXR1cm4ge1xuICAgICAgb2s6IGZhbHNlLFxuICAgICAgZXhhY3RBcmVhLFxuICAgICAgZXhhY3RWb2x1bWUsXG4gICAgICBtZXNzYWdlOiBgQ2hlY2sgeW91ciBBcmVhIGNhbGN1bGF0aW9uLiBIaW50OiAke2Zvcm11bGFIaW50fS5gLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBvazogZmFsc2UsXG4gICAgZXhhY3RBcmVhLFxuICAgIGV4YWN0Vm9sdW1lLFxuICAgIG1lc3NhZ2U6IGBBcmVhIGxvb2tzIHJpZ2h0ISBOb3cgbXVsdGlwbHkgQXJlYSBcdTAwRDcgRGVwdGggKCR7ZmFybS50YXJnZXREZXB0aE19IG0pIGZvciBWb2x1bWUgaW4gbVx1MDBCMy5gLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVNYXJrZXRPZmZlcnMoc3RhdGU6IEdhbWVTdGF0ZSk6IE1hcmtldE9mZmVyW10ge1xuICBjb25zdCBvZmZlcnM6IE1hcmtldE9mZmVyW10gPSBbXTtcbiAgY29uc3Qgc3VycGx1c0Zhcm1zID0gc3RhdGUuZmFybXMuZmlsdGVyKChmKSA9PiB7XG4gICAgY29uc3QgbmVlZCA9IGVzdGltYXRlRmFybUdyb3NzRXh0cmFjdGlvbk0zKGYsIHN0YXRlLnBvbGljeSk7XG4gICAgcmV0dXJuIGYudmlhYmlsaXR5ID4gMCAmJiBmLnF1b3RhTTMgLSBuZWVkID49IDIwMDA7XG4gIH0pO1xuICBjb25zdCBkZWZpY2l0RmFybXMgPSBzdGF0ZS5mYXJtcy5maWx0ZXIoKGYpID0+IHtcbiAgICBjb25zdCBuZWVkID0gZXN0aW1hdGVGYXJtR3Jvc3NFeHRyYWN0aW9uTTMoZiwgc3RhdGUucG9saWN5KTtcbiAgICByZXR1cm4gZi52aWFiaWxpdHkgPiAwICYmIG5lZWQgLSBmLnF1b3RhTTMgPj0gMjAwMDtcbiAgfSk7XG5cbiAgaWYgKHN1cnBsdXNGYXJtcy5sZW5ndGggPiAwICYmIGRlZmljaXRGYXJtcy5sZW5ndGggPiAwKSB7XG4gICAgY29uc3Qgc2VsbGVyID0gc3VycGx1c0Zhcm1zWzBdO1xuICAgIGNvbnN0IGJ1eWVyID0gZGVmaWNpdEZhcm1zWzBdO1xuICAgIGNvbnN0IHNlbGxlclN1cnBsdXMgPSBzZWxsZXIucXVvdGFNMyAtIGVzdGltYXRlRmFybUdyb3NzRXh0cmFjdGlvbk0zKHNlbGxlciwgc3RhdGUucG9saWN5KTtcbiAgICBjb25zdCBidXllckRlZmljaXQgPSBlc3RpbWF0ZUZhcm1Hcm9zc0V4dHJhY3Rpb25NMyhidXllciwgc3RhdGUucG9saWN5KSAtIGJ1eWVyLnF1b3RhTTM7XG4gICAgY29uc3Qgdm9sdW1lTTMgPSBNYXRoLm1heCgyMDAwLCBNYXRoLnJvdW5kKE1hdGgubWluKHNlbGxlclN1cnBsdXMsIGJ1eWVyRGVmaWNpdCwgNjAwMCkgLyA1MDApICogNTAwKTtcbiAgICBjb25zdCBjbGVhcmluZ1ByaWNlID0gTWF0aC5yb3VuZCgoKHN0YXRlLnBvbGljeS5iYXNlUHJpY2UgKyBzdGF0ZS5wb2xpY3kuZXhjZXNzUHJpY2UpICogMC41KSAqIDEwMCkgLyAxMDA7XG4gICAgb2ZmZXJzLnB1c2goe1xuICAgICAgaWQ6IGB0cmFkZV95JHtzdGF0ZS55ZWFyfV8xYCxcbiAgICAgIHNlbGxlckZhcm1JZDogc2VsbGVyLmlkLFxuICAgICAgYnV5ZXJGYXJtSWQ6IGJ1eWVyLmlkLFxuICAgICAgdm9sdW1lTTMsXG4gICAgICBwcmljZVBlck0zOiBjbGVhcmluZ1ByaWNlLFxuICAgICAgZXhlY3V0ZWQ6IGZhbHNlLFxuICAgIH0pO1xuICB9IGVsc2UgaWYgKHN0YXRlLmZhcm1zLmxlbmd0aCA+PSAzKSB7XG4gICAgLy8gT2ZmZXIgYSBzbWFsbGVyIHBlZXIgYmFsYW5jaW5nIHRyYWRlIGJldHdlZW4gTWVhZG93IERyaXAgYW5kIFN1bnJpZGdlIFBpdm90XG4gICAgY29uc3Qgc2VsbGVyID0gc3RhdGUuZmFybXNbMV07XG4gICAgY29uc3QgYnV5ZXIgPSBzdGF0ZS5mYXJtc1syXTtcbiAgICBpZiAoc2VsbGVyLnF1b3RhTTMgPj0gMTEwMDAgJiYgc2VsbGVyLnZpYWJpbGl0eSA+IDAgJiYgYnV5ZXIudmlhYmlsaXR5ID4gMCkge1xuICAgICAgY29uc3QgY2xlYXJpbmdQcmljZSA9IE1hdGgucm91bmQoKChzdGF0ZS5wb2xpY3kuYmFzZVByaWNlICsgc3RhdGUucG9saWN5LmV4Y2Vzc1ByaWNlKSAqIDAuNDgpICogMTAwKSAvIDEwMDtcbiAgICAgIG9mZmVycy5wdXNoKHtcbiAgICAgICAgaWQ6IGB0cmFkZV95JHtzdGF0ZS55ZWFyfV9wZWVyYCxcbiAgICAgICAgc2VsbGVyRmFybUlkOiBzZWxsZXIuaWQsXG4gICAgICAgIGJ1eWVyRmFybUlkOiBidXllci5pZCxcbiAgICAgICAgdm9sdW1lTTM6IDI1MDAsXG4gICAgICAgIHByaWNlUGVyTTM6IGNsZWFyaW5nUHJpY2UsXG4gICAgICAgIGV4ZWN1dGVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuICByZXR1cm4gb2ZmZXJzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbEdhbWVTdGF0ZShiZXN0U2NvcmUgPSAwKTogR2FtZVN0YXRlIHtcbiAgY29uc3QgaW5pdGlhbEFxdWlmZXJWb2wgPSAxODUwMDA7XG4gIGNvbnN0IGRlcHRoTSA9IGNvbXB1dGVEZXB0aEZyb21Wb2x1bWUoaW5pdGlhbEFxdWlmZXJWb2wpO1xuICBjb25zdCB3MSA9IGdldFdlYXRoZXJJbmZvKDEpO1xuXG4gIGNvbnN0IGZhcm1zOiBGYXJtUGxvdFtdID0gW1xuICAgIHtcbiAgICAgIGlkOiAnbm9ydGhfcGl2b3QnLFxuICAgICAgbmFtZTogJ05vcnRoIFBpdm90IEZhcm0nLFxuICAgICAgY3JvcE5hbWU6ICdXaW50ZXIgV2hlYXQnLFxuICAgICAgaXJyaWdhdGlvblR5cGU6ICdwaXZvdCcsXG4gICAgICByYWRpdXNNOiAxMjAsXG4gICAgICB0YXJnZXREZXB0aE06IDAuNDAsXG4gICAgICBlZmZpY2llbmN5OiAwLjc4LFxuICAgICAgYWxsb2NhdGlvblBjdDogMS4wLFxuICAgICAgdmVyaWZpZWRUaGlzWWVhcjogZmFsc2UsXG4gICAgICBxdW90YU0zOiAyNDAwMCxcbiAgICAgIHZpYWJpbGl0eTogODYsXG4gICAgICBsYXN0WWllbGRQY3Q6IDkyLFxuICAgICAgbGFzdEV4dHJhY3Rpb25NMzogMjMyMDAsXG4gICAgICBjYW5SZXRyb2ZpdERyaXA6IHRydWUsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ21lYWRvd19kcmlwJyxcbiAgICAgIG5hbWU6ICdNZWFkb3cgRHJpcCBGYXJtJyxcbiAgICAgIGNyb3BOYW1lOiAnT3JjaGFyZCAmIEdyZWVucycsXG4gICAgICBpcnJpZ2F0aW9uVHlwZTogJ2RyaXAnLFxuICAgICAgbGVuZ3RoTTogMTgwLFxuICAgICAgd2lkdGhNOiAxMTAsXG4gICAgICB0YXJnZXREZXB0aE06IDAuNTAsXG4gICAgICBlZmZpY2llbmN5OiAwLjk0LFxuICAgICAgYWxsb2NhdGlvblBjdDogMS4wLFxuICAgICAgdmVyaWZpZWRUaGlzWWVhcjogZmFsc2UsXG4gICAgICBxdW90YU0zOiAxNTAwMCxcbiAgICAgIHZpYWJpbGl0eTogOTAsXG4gICAgICBsYXN0WWllbGRQY3Q6IDk2LFxuICAgICAgbGFzdEV4dHJhY3Rpb25NMzogMTA1MzIsXG4gICAgICBjYW5SZXRyb2ZpdERyaXA6IGZhbHNlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdzdW5yaWRnZV9waXZvdCcsXG4gICAgICBuYW1lOiAnU3VucmlkZ2UgUGl2b3QgRmFybScsXG4gICAgICBjcm9wTmFtZTogJ1ZhbGxleSBBbGZhbGZhJyxcbiAgICAgIGlycmlnYXRpb25UeXBlOiAncGl2b3QnLFxuICAgICAgcmFkaXVzTTogMTQwLFxuICAgICAgdGFyZ2V0RGVwdGhNOiAwLjQ1LFxuICAgICAgZWZmaWNpZW5jeTogMC43OCxcbiAgICAgIGFsbG9jYXRpb25QY3Q6IDEuMCxcbiAgICAgIHZlcmlmaWVkVGhpc1llYXI6IGZhbHNlLFxuICAgICAgcXVvdGFNMzogMjgwMDAsXG4gICAgICB2aWFiaWxpdHk6IDg0LFxuICAgICAgbGFzdFlpZWxkUGN0OiA5NCxcbiAgICAgIGxhc3RFeHRyYWN0aW9uTTM6IDM1NTI0LFxuICAgICAgY2FuUmV0cm9maXREcmlwOiB0cnVlLFxuICAgIH0sXG4gIF07XG5cbiAgY29uc3QgcG9saWN5OiBQb2xpY3lTdGF0ZSA9IHtcbiAgICBiYXNlUHJpY2U6IDAuMTIsXG4gICAgZXhjZXNzUHJpY2U6IDAuNDUsXG4gICAgZW1lcmdlbmN5Q2FwUGN0OiAwLFxuICAgIGNhdGNobWVudExldmVsOiAxLFxuICAgIGNhdGNobWVudFN0b3JlZE0zOiA0MDAwLFxuICAgIGNhdGNobWVudENhcGFjaXR5TTM6IDgwMDAsXG4gIH07XG5cbiAgY29uc3QgYXF1aWZlcjogQXF1aWZlclN0YXRlID0ge1xuICAgIHZvbHVtZU0zOiBpbml0aWFsQXF1aWZlclZvbCxcbiAgICBtYXhWb2x1bWVNMzogQVFVSUZFUl9NQVhfTTMsXG4gICAgbWluVm9sdW1lTTM6IEFRVUlGRVJfTUlOX00zLFxuICAgIHdhdGVyVGFibGVEZXB0aE06IGRlcHRoTSxcbiAgICB0b3duV2VsbERlcHRoTTogVE9XTl9XRUxMX0RFUFRIX00sXG4gICAgY29uc2VjdXRpdmVEcnlZZWFyczogMCxcbiAgICB0b3duV2VsbFN0YXR1czogY29tcHV0ZVdlbGxTdGF0dXMoZGVwdGhNKSxcbiAgfTtcblxuICBjb25zdCBzdGF0ZTogR2FtZVN0YXRlID0ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICB5ZWFyOiAxLFxuICAgIG1heFllYXJzOiBNQVhfWUVBUlMsXG4gICAgd2VhdGhlcjogdzEud2VhdGhlcixcbiAgICBleHBlY3RlZFJlY2hhcmdlTTM6IHcxLnJlY2hhcmdlTTMsXG4gICAgc2NvcmU6IDAsXG4gICAgYmVzdFNjb3JlLFxuICAgIGxpdmVzOiAyLFxuICAgIHZhbGxleUNyZWRpdHM6IDIyMDAwLFxuICAgIGNvbW11bml0eUhlYWx0aDogOTIsXG4gICAgYXF1aWZlcixcbiAgICBwb2xpY3ksXG4gICAgZmFybXMsXG4gICAgbWFya2V0T2ZmZXJzOiBbXSxcbiAgICBzZWxlY3RlZEZhcm1JZDogJ25vcnRoX3Bpdm90JyxcbiAgICBhY3RpdmVEcmF3ZXI6IG51bGwsXG4gICAgaXNTaW11bGF0aW5nWWVhcjogZmFsc2UsXG4gICAgbGFzdFJlcG9ydDogbnVsbCxcbiAgICBlbmRSZWFzb246ICcnLFxuICAgIGdyYWRlOiAnQicsXG4gICAgdmVyaWZpZWRDYWxjdWxhdGlvbnNUb3RhbDogMCxcbiAgICB0cmFkZXNDb21wbGV0ZWRUb3RhbDogMCxcbiAgfTtcblxuICBzdGF0ZS5tYXJrZXRPZmZlcnMgPSBnZW5lcmF0ZU1hcmtldE9mZmVycyhzdGF0ZSk7XG4gIHJldHVybiBzdGF0ZTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV4ZWN1dGVNYXJrZXRUcmFkZShzdGF0ZTogR2FtZVN0YXRlLCBvZmZlcklkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgY29uc3Qgb2ZmZXIgPSBzdGF0ZS5tYXJrZXRPZmZlcnMuZmluZCgobykgPT4gby5pZCA9PT0gb2ZmZXJJZCAmJiAhby5leGVjdXRlZCk7XG4gIGlmICghb2ZmZXIpIHJldHVybiBmYWxzZTtcbiAgY29uc3Qgc2VsbGVyID0gc3RhdGUuZmFybXMuZmluZCgoZikgPT4gZi5pZCA9PT0gb2ZmZXIuc2VsbGVyRmFybUlkKTtcbiAgY29uc3QgYnV5ZXIgPSBzdGF0ZS5mYXJtcy5maW5kKChmKSA9PiBmLmlkID09PSBvZmZlci5idXllckZhcm1JZCk7XG4gIGlmICghc2VsbGVyIHx8ICFidXllcikgcmV0dXJuIGZhbHNlO1xuXG4gIHNlbGxlci5xdW90YU0zID0gTWF0aC5tYXgoNDAwMCwgc2VsbGVyLnF1b3RhTTMgLSBvZmZlci52b2x1bWVNMyk7XG4gIGJ1eWVyLnF1b3RhTTMgKz0gb2ZmZXIudm9sdW1lTTM7XG4gIHNlbGxlci52aWFiaWxpdHkgPSBNYXRoLm1pbigxMDAsIHNlbGxlci52aWFiaWxpdHkgKyA1KTtcbiAgYnV5ZXIudmlhYmlsaXR5ID0gTWF0aC5taW4oMTAwLCBidXllci52aWFiaWxpdHkgKyA0KTtcbiAgb2ZmZXIuZXhlY3V0ZWQgPSB0cnVlO1xuICBzdGF0ZS50cmFkZXNDb21wbGV0ZWRUb3RhbCArPSAxO1xuICBzdGF0ZS5zY29yZSArPSAxNTA7XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdXBncmFkZUNhdGNobWVudChzdGF0ZTogR2FtZVN0YXRlKTogeyBvazogYm9vbGVhbjsgY29zdDogbnVtYmVyIH0ge1xuICBpZiAoc3RhdGUucG9saWN5LmNhdGNobWVudExldmVsID49IDMpIHJldHVybiB7IG9rOiBmYWxzZSwgY29zdDogMCB9O1xuICBjb25zdCBjb3N0ID0gc3RhdGUucG9saWN5LmNhdGNobWVudExldmVsID09PSAxID8gODUwMCA6IDEyMDAwO1xuICBpZiAoc3RhdGUudmFsbGV5Q3JlZGl0cyA8IGNvc3QpIHJldHVybiB7IG9rOiBmYWxzZSwgY29zdCB9O1xuICBzdGF0ZS52YWxsZXlDcmVkaXRzIC09IGNvc3Q7XG4gIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRMZXZlbCArPSAxO1xuICBzdGF0ZS5wb2xpY3kuY2F0Y2htZW50Q2FwYWNpdHlNMyA9IHN0YXRlLnBvbGljeS5jYXRjaG1lbnRMZXZlbCAqIDgwMDA7XG4gIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRTdG9yZWRNMyA9IE1hdGgubWluKFxuICAgIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRDYXBhY2l0eU0zLFxuICAgIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRTdG9yZWRNMyArIDM1MDAsXG4gICk7XG4gIHN0YXRlLnNjb3JlICs9IDI1MDtcbiAgcmV0dXJuIHsgb2s6IHRydWUsIGNvc3QgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJldHJvZml0RmFybVRvRHJpcChzdGF0ZTogR2FtZVN0YXRlLCBmYXJtSWQ6IHN0cmluZyk6IHsgb2s6IGJvb2xlYW47IGNvc3Q6IG51bWJlciB9IHtcbiAgY29uc3QgZmFybSA9IHN0YXRlLmZhcm1zLmZpbmQoKGYpID0+IGYuaWQgPT09IGZhcm1JZCk7XG4gIGNvbnN0IGNvc3QgPSA5NTAwO1xuICBpZiAoIWZhcm0gfHwgIWZhcm0uY2FuUmV0cm9maXREcmlwIHx8IHN0YXRlLnZhbGxleUNyZWRpdHMgPCBjb3N0KSB7XG4gICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBjb3N0IH07XG4gIH1cbiAgc3RhdGUudmFsbGV5Q3JlZGl0cyAtPSBjb3N0O1xuICBjb25zdCBvbGRBcmVhID0gY29tcHV0ZUZhcm1BcmVhTTIoZmFybSk7XG4gIC8vIENvbnZlcnQgY2lyY3VsYXIgcGl2b3QgdG8gYW4gZXF1aXZhbGVudCByZWN0YW5ndWxhciBkcmlwIHpvbmUgKH45MiUgZm9vdHByaW50LCA5NCUgZWZmaWNpZW5jeSlcbiAgY29uc3QgcmVjdEFyZWEgPSBNYXRoLnJvdW5kKG9sZEFyZWEgKiAwLjkyKTtcbiAgY29uc3QgbGVuZ3RoTSA9IE1hdGgucm91bmQoTWF0aC5zcXJ0KHJlY3RBcmVhICogMS4yNSkgLyAxMCkgKiAxMDtcbiAgY29uc3Qgd2lkdGhNID0gTWF0aC5yb3VuZCgocmVjdEFyZWEgLyBsZW5ndGhNKSAvIDEwKSAqIDEwO1xuICBmYXJtLmlycmlnYXRpb25UeXBlID0gJ2RyaXAnO1xuICBmYXJtLnJhZGl1c00gPSB1bmRlZmluZWQ7XG4gIGZhcm0ubGVuZ3RoTSA9IGxlbmd0aE07XG4gIGZhcm0ud2lkdGhNID0gd2lkdGhNO1xuICBmYXJtLmVmZmljaWVuY3kgPSAwLjk0O1xuICBmYXJtLmNhblJldHJvZml0RHJpcCA9IGZhbHNlO1xuICBmYXJtLnZlcmlmaWVkVGhpc1llYXIgPSBmYWxzZTtcbiAgZmFybS52aWFiaWxpdHkgPSBNYXRoLm1pbigxMDAsIGZhcm0udmlhYmlsaXR5ICsgOCk7XG4gIHN0YXRlLnNjb3JlICs9IDM1MDtcbiAgcmV0dXJuIHsgb2s6IHRydWUsIGNvc3QgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldEVtZXJnZW5jeUNhcChzdGF0ZTogR2FtZVN0YXRlLCBsZXZlbDogRW1lcmdlbmN5Q2FwTGV2ZWwpOiB2b2lkIHtcbiAgc3RhdGUucG9saWN5LmVtZXJnZW5jeUNhcFBjdCA9IGxldmVsO1xufVxuXG4vKipcbiAqIEFkdmFuY2VzIG9uZSBmdWxsIGh5ZHJvbG9naWNhbCB5ZWFyLCB1cGRhdGluZyBhcXVpZmVyIHZvbHVtZSwgdG93biB3ZWxscyxcbiAqIGZhcm0geWllbGRzL3ZpYWJpbGl0eSwgdmFsbGV5IGNyZWRpdHMsIGFuZCB3aW4vbG9zcyBjb25kaXRpb25zLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2ltdWxhdGVZZWFyU3RlcChzdGF0ZTogR2FtZVN0YXRlKTogWWVhclJlcG9ydCB7XG4gIGNvbnN0IHdJbmZvID0gZ2V0V2VhdGhlckluZm8oc3RhdGUueWVhcik7XG4gIGNvbnN0IHJhaW5mYWxsUmVjaGFyZ2VNMyA9IHdJbmZvLnJlY2hhcmdlTTM7XG5cbiAgLy8gMS4gUmFpbndhdGVyIGNhdGNobWVudCBjYXB0dXJlcyBzZWFzb25hbCByYWluIGJhc2VkIG9uIHdlYXRoZXIgJiBsZXZlbFxuICBjb25zdCBjYXB0dXJlUGVyTGV2ZWwgPVxuICAgIHdJbmZvLndlYXRoZXIgPT09ICd3ZXQnID8gNjAwMCA6IHdJbmZvLndlYXRoZXIgPT09ICdub3JtYWwnID8gNDAwMCA6IHdJbmZvLndlYXRoZXIgPT09ICdkcnknID8gMTgwMCA6IDYwMDtcbiAgY29uc3QgcmF3Q2FwdHVyZSA9IGNhcHR1cmVQZXJMZXZlbCAqIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRMZXZlbDtcbiAgY29uc3Qgc3BhY2VBdmFpbCA9IHN0YXRlLnBvbGljeS5jYXRjaG1lbnRDYXBhY2l0eU0zIC0gc3RhdGUucG9saWN5LmNhdGNobWVudFN0b3JlZE0zO1xuICBjb25zdCBjYXRjaG1lbnRDYXB0dXJlZE0zID0gTWF0aC5taW4oc3BhY2VBdmFpbCwgcmF3Q2FwdHVyZSk7XG4gIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRTdG9yZWRNMyArPSBjYXRjaG1lbnRDYXB0dXJlZE0zO1xuXG4gIC8vIDIuIENhbGN1bGF0ZSBlYWNoIGZhcm0ncyBleHRyYWN0aW9uLCB3YXRlciBmZWVzLCB5aWVsZCAmIHZpYWJpbGl0eVxuICBsZXQgdG90YWxGYXJtRXh0cmFjdGlvbiA9IDA7XG4gIGxldCB0b3RhbFJldmVudWUgPSAwO1xuICBsZXQgdG90YWxZaWVsZCA9IDA7XG4gIGxldCBhY3RpdmVGYXJtcyA9IDA7XG5cbiAgZm9yIChjb25zdCBmYXJtIG9mIHN0YXRlLmZhcm1zKSB7XG4gICAgaWYgKGZhcm0udmlhYmlsaXR5IDw9IDApIHtcbiAgICAgIGZhcm0ubGFzdEV4dHJhY3Rpb25NMyA9IDA7XG4gICAgICBmYXJtLmxhc3RZaWVsZFBjdCA9IDA7XG4gICAgICBjb250aW51ZTtcbiAgICB9XG4gICAgYWN0aXZlRmFybXMgKz0gMTtcbiAgICBjb25zdCBncm9zc0V4dCA9IGVzdGltYXRlRmFybUdyb3NzRXh0cmFjdGlvbk0zKGZhcm0sIHN0YXRlLnBvbGljeSk7XG4gICAgZmFybS5sYXN0RXh0cmFjdGlvbk0zID0gZ3Jvc3NFeHQ7XG4gICAgdG90YWxGYXJtRXh0cmFjdGlvbiArPSBncm9zc0V4dDtcblxuICAgIC8vIEVmZmVjdGl2ZSB3YXRlciBkZWxpdmVyZWQgdG8gY3JvcHNcbiAgICBjb25zdCBuZXRUYXJnZXQgPSBjb21wdXRlRmFybU5ldFZvbHVtZU0zKGZhcm0pO1xuICAgIGNvbnN0IGVmZmVjdGl2ZURlbGl2ZXJlZCA9IGdyb3NzRXh0ICogZmFybS5lZmZpY2llbmN5ICogKGZhcm0udmVyaWZpZWRUaGlzWWVhciA/IDEuMCA6IDAuOTEpO1xuICAgIGNvbnN0IHJhdGlvID0gZWZmZWN0aXZlRGVsaXZlcmVkIC8gTWF0aC5tYXgoMSwgbmV0VGFyZ2V0KTtcblxuICAgIC8vIFlpZWxkIHBlYWtzIG5lYXIgMS4wIHJhdGlvOyBvdmVyLXdhdGVyaW5nIHNsaWdodGx5IHdhc3RlcyB3aXRob3V0IGJvb3N0aW5nIHlpZWxkXG4gICAgbGV0IHlpZWxkUGN0ID0gcmF0aW8gPj0gMS4wID8gMTAwIDogTWF0aC5tYXgoMzUsIE1hdGgucm91bmQocmF0aW8gKiAxMDApKTtcbiAgICBpZiAoZmFybS52ZXJpZmllZFRoaXNZZWFyKSB7XG4gICAgICB5aWVsZFBjdCA9IE1hdGgubWluKDEwMCwgeWllbGRQY3QgKyA0KTtcbiAgICB9XG4gICAgZmFybS5sYXN0WWllbGRQY3QgPSB5aWVsZFBjdDtcbiAgICB0b3RhbFlpZWxkICs9IHlpZWxkUGN0O1xuXG4gICAgLy8gVGllcmVkIHdhdGVyIHByaWNpbmcgYmlsbGluZ1xuICAgIGNvbnN0IGJhc2VWb2wgPSBNYXRoLm1pbihncm9zc0V4dCwgZmFybS5xdW90YU0zKTtcbiAgICBjb25zdCBleGNlc3NWb2wgPSBNYXRoLm1heCgwLCBncm9zc0V4dCAtIGZhcm0ucXVvdGFNMyk7XG4gICAgY29uc3Qgd2F0ZXJCaWxsID0gYmFzZVZvbCAqIHN0YXRlLnBvbGljeS5iYXNlUHJpY2UgKyBleGNlc3NWb2wgKiBzdGF0ZS5wb2xpY3kuZXhjZXNzUHJpY2U7XG4gICAgdG90YWxSZXZlbnVlICs9IE1hdGgucm91bmQod2F0ZXJCaWxsKTtcblxuICAgIC8vIEZhcm0gcHJvZml0YWJpbGl0eSAmIHZpYWJpbGl0eSBhZGp1c3RtZW50XG4gICAgY29uc3QgY3JvcEluY29tZSA9ICh5aWVsZFBjdCAvIDEwMCkgKiAobmV0VGFyZ2V0ICogMC4yOCk7XG4gICAgY29uc3QgbWFyZ2luID0gY3JvcEluY29tZSAtIHdhdGVyQmlsbDtcbiAgICBsZXQgZGVsdGFWID0gbWFyZ2luID49IDAgPyBNYXRoLm1pbig2LCBNYXRoLnJvdW5kKG1hcmdpbiAvIDEyMDApKSA6IE1hdGgubWF4KC0xOCwgTWF0aC5yb3VuZChtYXJnaW4gLyA2MDApKTtcbiAgICBpZiAoc3RhdGUucG9saWN5LmVtZXJnZW5jeUNhcFBjdCA9PT0gMzApIGRlbHRhViAtPSAzO1xuICAgIGZhcm0udmlhYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBmYXJtLnZpYWJpbGl0eSArIGRlbHRhVikpO1xuICB9XG5cbiAgLy8gMy4gVXNlIHN1cmZhY2UgcmFpbndhdGVyIGNhdGNobWVudCB0byBvZmZzZXQgZ3JvdW5kd2F0ZXIgcHVtcGluZ1xuICBjb25zdCBjYXRjaG1lbnRVc2VkTTMgPSBNYXRoLm1pbihcbiAgICBzdGF0ZS5wb2xpY3kuY2F0Y2htZW50U3RvcmVkTTMsXG4gICAgTWF0aC5yb3VuZCh0b3RhbEZhcm1FeHRyYWN0aW9uICogMC40NSksXG4gICk7XG4gIHN0YXRlLnBvbGljeS5jYXRjaG1lbnRTdG9yZWRNMyAtPSBjYXRjaG1lbnRVc2VkTTM7XG5cbiAgY29uc3QgbmV0R3JvdW5kd2F0ZXJFeHRyYWN0aW9uID0gTWF0aC5tYXgoXG4gICAgMCxcbiAgICB0b3RhbEZhcm1FeHRyYWN0aW9uICsgVE9XTl9FWFRSQUNUSU9OX00zIC0gY2F0Y2htZW50VXNlZE0zLFxuICApO1xuICBjb25zdCBuZXRBcXVpZmVyQ2hhbmdlTTMgPSByYWluZmFsbFJlY2hhcmdlTTMgLSBuZXRHcm91bmR3YXRlckV4dHJhY3Rpb247XG5cbiAgLy8gNC4gVXBkYXRlIGFxdWlmZXIgdm9sdW1lIGFuZCB3YXRlciB0YWJsZSBkZXB0aFxuICBzdGF0ZS5hcXVpZmVyLnZvbHVtZU0zID0gTWF0aC5tYXgoXG4gICAgQVFVSUZFUl9NSU5fTTMsXG4gICAgTWF0aC5taW4oQVFVSUZFUl9NQVhfTTMsIHN0YXRlLmFxdWlmZXIudm9sdW1lTTMgKyBuZXRBcXVpZmVyQ2hhbmdlTTMpLFxuICApO1xuICBzdGF0ZS5hcXVpZmVyLndhdGVyVGFibGVEZXB0aE0gPSBjb21wdXRlRGVwdGhGcm9tVm9sdW1lKHN0YXRlLmFxdWlmZXIudm9sdW1lTTMpO1xuICBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID0gY29tcHV0ZVdlbGxTdGF0dXMoc3RhdGUuYXF1aWZlci53YXRlclRhYmxlRGVwdGhNKTtcblxuICBjb25zdCB0b3duU2hvcnRhZ2UgPSBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnZHJ5JztcbiAgaWYgKHRvd25TaG9ydGFnZSkge1xuICAgIHN0YXRlLmFxdWlmZXIuY29uc2VjdXRpdmVEcnlZZWFycyArPSAxO1xuICAgIHN0YXRlLmNvbW11bml0eUhlYWx0aCA9IE1hdGgubWF4KDAsIHN0YXRlLmNvbW11bml0eUhlYWx0aCAtIDI2KTtcbiAgICBzdGF0ZS5saXZlcyA9IE1hdGgubWF4KDAsIDIgLSBzdGF0ZS5hcXVpZmVyLmNvbnNlY3V0aXZlRHJ5WWVhcnMpO1xuICB9IGVsc2Uge1xuICAgIHN0YXRlLmFxdWlmZXIuY29uc2VjdXRpdmVEcnlZZWFycyA9IDA7XG4gICAgc3RhdGUubGl2ZXMgPSAyO1xuICAgIGNvbnN0IGhlYWwgPSBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnaGVhbHRoeScgPyA1IDogMDtcbiAgICBjb25zdCBjYXBQZW5hbHR5ID0gc3RhdGUucG9saWN5LmVtZXJnZW5jeUNhcFBjdCA9PT0gMzAgPyAtNCA6IHN0YXRlLnBvbGljeS5lbWVyZ2VuY3lDYXBQY3QgPT09IDE1ID8gLTEgOiAwO1xuICAgIHN0YXRlLmNvbW11bml0eUhlYWx0aCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdGUuY29tbXVuaXR5SGVhbHRoICsgaGVhbCArIGNhcFBlbmFsdHkpKTtcbiAgfVxuXG4gIC8vIDUuIFZhbGxleSBjcmVkaXRzICh3YXRlciBmZWUgcmV2ZW51ZSBtaW51cyB0b3duIHVwa2VlcClcbiAgY29uc3QgdXBrZWVwID0gMjQwMDtcbiAgY29uc3QgbmV0Q3JlZGl0cyA9IHRvdGFsUmV2ZW51ZSAtIHVwa2VlcDtcbiAgc3RhdGUudmFsbGV5Q3JlZGl0cyA9IE1hdGgubWF4KDAsIHN0YXRlLnZhbGxleUNyZWRpdHMgKyBuZXRDcmVkaXRzKTtcblxuICBjb25zdCBhdmdZaWVsZFBjdCA9IGFjdGl2ZUZhcm1zID4gMCA/IE1hdGgucm91bmQodG90YWxZaWVsZCAvIGFjdGl2ZUZhcm1zKSA6IDA7XG5cbiAgLy8gNi4gU2NvcmUgcHJvZ3Jlc3Npb25cbiAgY29uc3QgeWVhclNjb3JlID1cbiAgICAodG93blNob3J0YWdlID8gMCA6IDQwMCkgK1xuICAgIE1hdGgucm91bmQoYXZnWWllbGRQY3QgKiAzKSArXG4gICAgKG5ldEFxdWlmZXJDaGFuZ2VNMyA+PSAwID8gMjUwIDogMCkgK1xuICAgIHN0YXRlLmZhcm1zLmZpbHRlcigoZikgPT4gZi52ZXJpZmllZFRoaXNZZWFyKS5sZW5ndGggKiAxMjA7XG4gIHN0YXRlLnNjb3JlICs9IHllYXJTY29yZTtcbiAgaWYgKHN0YXRlLnNjb3JlID4gc3RhdGUuYmVzdFNjb3JlKSB7XG4gICAgc3RhdGUuYmVzdFNjb3JlID0gc3RhdGUuc2NvcmU7XG4gIH1cblxuICBjb25zdCBzaWduID0gbmV0QXF1aWZlckNoYW5nZU0zID49IDAgPyAnKycgOiAnJztcbiAgY29uc3Qgc3VtbWFyeVRleHQgPSB0b3duU2hvcnRhZ2VcbiAgICA/IGBSZWNoYXJnZSAke3JhaW5mYWxsUmVjaGFyZ2VNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzIHZzLiBQdW1waW5nICR7bmV0R3JvdW5kd2F0ZXJFeHRyYWN0aW9uLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMgKCR7c2lnbn0ke25ldEFxdWlmZXJDaGFuZ2VNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzKS4gV2F0ZXIgdGFibGUgZmVsbCB0byAke3N0YXRlLmFxdWlmZXIud2F0ZXJUYWJsZURlcHRoTS50b0ZpeGVkKDEpfSBtIFx1MjAxNCBCRUxPVyBzaGFsbG93IHRvd24gd2VsbHMhYFxuICAgIDogYFJlY2hhcmdlICR7cmFpbmZhbGxSZWNoYXJnZU0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMgdnMuIFB1bXBpbmcgJHtuZXRHcm91bmR3YXRlckV4dHJhY3Rpb24udG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMyAoJHtzaWdufSR7bmV0QXF1aWZlckNoYW5nZU0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMpLiBDYXRjaG1lbnQgb2Zmc2V0ICR7Y2F0Y2htZW50VXNlZE0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMuIEF2ZyBjcm9wIHlpZWxkOiAke2F2Z1lpZWxkUGN0fSUuYDtcblxuICBjb25zdCByZXBvcnQ6IFllYXJSZXBvcnQgPSB7XG4gICAgeWVhcjogc3RhdGUueWVhcixcbiAgICB3ZWF0aGVyOiB3SW5mby53ZWF0aGVyLFxuICAgIHJhaW5mYWxsUmVjaGFyZ2VNMyxcbiAgICBjYXRjaG1lbnRDYXB0dXJlZE0zLFxuICAgIGNhdGNobWVudFVzZWRNMyxcbiAgICBmYXJtRXh0cmFjdGlvbk0zOiB0b3RhbEZhcm1FeHRyYWN0aW9uLFxuICAgIHRvd25FeHRyYWN0aW9uTTM6IFRPV05fRVhUUkFDVElPTl9NMyxcbiAgICBuZXRBcXVpZmVyQ2hhbmdlTTMsXG4gICAgcmV2ZW51ZUNyZWRpdHM6IG5ldENyZWRpdHMsXG4gICAgYXZnWWllbGRQY3QsXG4gICAgdG93blNob3J0YWdlLFxuICAgIHN1bW1hcnlUZXh0LFxuICB9O1xuICBzdGF0ZS5sYXN0UmVwb3J0ID0gcmVwb3J0O1xuXG4gIC8vIDcuIENoZWNrIExvc3MgLyBXaW4gQ29uZGl0aW9uc1xuICBjb25zdCB2aWFibGVGYXJtc0NvdW50ID0gc3RhdGUuZmFybXMuZmlsdGVyKChmKSA9PiBmLnZpYWJpbGl0eSA+IDApLmxlbmd0aDtcbiAgaWYgKHN0YXRlLmFxdWlmZXIuY29uc2VjdXRpdmVEcnlZZWFycyA+PSAyKSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBzdGF0ZS5lbmRSZWFzb24gPVxuICAgICAgJ1dpbGxvdyBDcmVla1x1MjAxOXMgc2hhbGxvdyB0b3duIHdlbGxzIHJlbWFpbmVkIGRyeSBmb3IgMiBjb25zZWN1dGl2ZSB5ZWFycywgdHJpZ2dlcmluZyBhIHZhbGxleS13aWRlIHdhdGVyIGVtZXJnZW5jeS4nO1xuICAgIHN0YXRlLmdyYWRlID0gJ0YnO1xuICB9IGVsc2UgaWYgKHN0YXRlLmNvbW11bml0eUhlYWx0aCA8PSAwKSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBzdGF0ZS5lbmRSZWFzb24gPSAnQ29tbXVuaXR5IGhlYWx0aCBjb2xsYXBzZWQgZHVlIHRvIHN1c3RhaW5lZCB3YXRlciBzaG9ydGFnZXMgYW5kIGhhcmRzaGlwLic7XG4gICAgc3RhdGUuZ3JhZGUgPSAnRic7XG4gIH0gZWxzZSBpZiAodmlhYmxlRmFybXNDb3VudCA9PT0gMCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3RhdGUuZW5kUmVhc29uID0gJ0FsbCB2YWxsZXkgZmFybXMgd2VudCBiYW5rcnVwdCB1bmRlciB1bnN1c3RhaW5hYmxlIHdhdGVyIHByaWNpbmcgb3IgY3V0YmFja3MuJztcbiAgICBzdGF0ZS5ncmFkZSA9ICdGJztcbiAgfSBlbHNlIGlmIChzdGF0ZS55ZWFyID49IHN0YXRlLm1heFllYXJzKSB7XG4gICAgc3RhdGUuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgIGNvbnN0IGhlYWx0aHlCb251cyA9XG4gICAgICBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnaGVhbHRoeScgJiYgc3RhdGUuY29tbXVuaXR5SGVhbHRoID49IDgwICYmIHZpYWJsZUZhcm1zQ291bnQgPT09IDM7XG4gICAgc3RhdGUuZ3JhZGUgPVxuICAgICAgaGVhbHRoeUJvbnVzICYmIHN0YXRlLnNjb3JlID49IDUyMDBcbiAgICAgICAgPyAnUydcbiAgICAgICAgOiBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnaGVhbHRoeScgJiYgc3RhdGUuc2NvcmUgPj0gNDIwMFxuICAgICAgICAgID8gJ0EnXG4gICAgICAgICAgOiBzdGF0ZS5hcXVpZmVyLnRvd25XZWxsU3RhdHVzICE9PSAnZHJ5J1xuICAgICAgICAgICAgPyAnQidcbiAgICAgICAgICAgIDogJ0MnO1xuICAgIHN0YXRlLmVuZFJlYXNvbiA9IGBZb3UgZ3VpZGVkIFdpbGxvdyBDcmVlayBWYWxsZXkgdGhyb3VnaCBhbGwgJHtzdGF0ZS5tYXhZZWFyc30geWVhcnMgd2l0aCAke3ZpYWJsZUZhcm1zQ291bnR9LzMgdGhyaXZpbmcgZmFybXMgYW5kIGEgJHtzdGF0ZS5hcXVpZmVyLndhdGVyVGFibGVEZXB0aE0udG9GaXhlZCgxKX0gbSB3YXRlciB0YWJsZSFgO1xuICB9IGVsc2Uge1xuICAgIC8vIEFkdmFuY2UgdG8gbmV4dCB5ZWFyXG4gICAgc3RhdGUueWVhciArPSAxO1xuICAgIGNvbnN0IG5leHRXID0gZ2V0V2VhdGhlckluZm8oc3RhdGUueWVhcik7XG4gICAgc3RhdGUud2VhdGhlciA9IG5leHRXLndlYXRoZXI7XG4gICAgc3RhdGUuZXhwZWN0ZWRSZWNoYXJnZU0zID0gbmV4dFcucmVjaGFyZ2VNMztcbiAgICAvLyBTbGlnaHQgc2Vhc29uYWwgY3JvcCByb3RhdGlvbiAvIGRlcHRoIHNoaWZ0IHNvIGNhbGN1bGF0b3Igc3RheXMgZW5nYWdpbmchXG4gICAgZm9yIChjb25zdCBmIG9mIHN0YXRlLmZhcm1zKSB7XG4gICAgICBmLnZlcmlmaWVkVGhpc1llYXIgPSBmYWxzZTtcbiAgICAgIGlmIChzdGF0ZS55ZWFyICUgMiA9PT0gMCkge1xuICAgICAgICBmLnRhcmdldERlcHRoTSA9IE1hdGgucm91bmQoKGYudGFyZ2V0RGVwdGhNICsgKGYuaWQgPT09ICdtZWFkb3dfZHJpcCcgPyAtMC4wNSA6IDAuMDUpKSAqIDEwMCkgLyAxMDA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmLnRhcmdldERlcHRoTSA9IGYuaWQgPT09ICdub3J0aF9waXZvdCcgPyAwLjQwIDogZi5pZCA9PT0gJ21lYWRvd19kcmlwJyA/IDAuNTAgOiAwLjQ1O1xuICAgICAgfVxuICAgIH1cbiAgICBzdGF0ZS5tYXJrZXRPZmZlcnMgPSBnZW5lcmF0ZU1hcmtldE9mZmVycyhzdGF0ZSk7XG4gIH1cblxuICByZXR1cm4gcmVwb3J0O1xufVxuIiwgImltcG9ydCB0eXBlIHsgRHJhd2VyVGFiLCBFbWVyZ2VuY3lDYXBMZXZlbCwgRmFybVBsb3QsIEdhbWVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgY29tcHV0ZUZhcm1BcmVhTTIsXG4gIGNvbXB1dGVGYXJtTmV0Vm9sdW1lTTMsXG4gIGVzdGltYXRlRmFybUdyb3NzRXh0cmFjdGlvbk0zLFxuICBlc3RpbWF0ZVZhbGxleVRvdGFscyxcbiAgZXhlY3V0ZU1hcmtldFRyYWRlLFxuICBnZXRXZWF0aGVySW5mbyxcbiAgcmV0cm9maXRGYXJtVG9EcmlwLFxuICBzZXRFbWVyZ2VuY3lDYXAsXG4gIHVwZ3JhZGVDYXRjaG1lbnQsXG4gIHZlcmlmeUZhcm1DYWxjdWxhdGlvbixcbn0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgVmFsbGV5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXlHYW1lOiAoKSA9PiB2b2lkO1xuICBvblJ1blllYXI6ICgpID0+IHZvaWQ7XG4gIG9uU3RhdGVNdXRhdGVkOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVmFsbGV5VUkge1xuICBwcml2YXRlIHN0YXRlOiBHYW1lU3RhdGU7XG4gIHByaXZhdGUgYXVkaW86IFZhbGxleUF1ZGlvO1xuICBwcml2YXRlIGFjdGlvbnM6IFVJQWN0aW9ucztcblxuICAvLyBDYWNoZWQgRE9NIG5vZGVzXG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgYm90dG9tRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZG9jaycpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBlbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykhO1xuICBwcml2YXRlIHNpZGVEcmF3ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2lkZS1kcmF3ZXInKSE7XG4gIHByaXZhdGUgZHJhd2VyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLXRpdGxlJykhO1xuICBwcml2YXRlIGRyYXdlclN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYXdlci1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBkcmF3ZXJDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYXdlci1jb250ZW50JykhO1xuICBwcml2YXRlIHNob3J0YWdlQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3J0YWdlLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBzaG9ydGFnZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcnRhZ2UtdGV4dCcpITtcbiAgcHJpdmF0ZSByZXBvcnRUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBvcnQtdG9hc3QnKSE7XG4gIHByaXZhdGUgcmVwb3J0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlcG9ydEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwb3J0LWJvZHknKSE7XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJ1blllYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJ1bi15ZWFyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUnVuTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJ1bi1sYWJlbCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsb3NlRHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1kcmF3ZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbG9zZVJlcG9ydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtcmVwb3J0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbWFya2V0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFya2V0LWJhZGdlJykhO1xuICBwcml2YXRlIHRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykhO1xuXG4gIHByaXZhdGUgY2FsY0ZlZWRiYWNrOiB7IHR5cGU6ICdvaycgfCAnZXJyJyB8ICdpbmZvJzsgdGV4dDogc3RyaW5nIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjYWxjQXJlYURyYWZ0ID0gJyc7XG4gIHByaXZhdGUgY2FsY1ZvbERyYWZ0ID0gJyc7XG5cbiAgY29uc3RydWN0b3Ioc3RhdGU6IEdhbWVTdGF0ZSwgYXVkaW86IFZhbGxleUF1ZGlvLCBhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLnN0YXRlID0gc3RhdGU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kU3RhdGljRXZlbnRzKCk7XG4gIH1cblxuICBzZXRTdGF0ZVJlZihzdGF0ZTogR2FtZVN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZSA9IHN0YXRlO1xuICAgIHRoaXMuY2FsY0ZlZWRiYWNrID0gbnVsbDtcbiAgICB0aGlzLmNhbGNBcmVhRHJhZnQgPSAnJztcbiAgICB0aGlzLmNhbGNWb2xEcmFmdCA9ICcnO1xuICB9XG5cbiAgbWFya1NjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgRW5naW5lZXJpbmcnO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBvcGVuRHJhd2VyKHRhYjogRHJhd2VyVGFiLCBmYXJtSWQ/OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoZmFybUlkKSB7XG4gICAgICB0aGlzLnN0YXRlLnNlbGVjdGVkRmFybUlkID0gZmFybUlkO1xuICAgICAgdGhpcy5jYWxjRmVlZGJhY2sgPSBudWxsO1xuICAgICAgdGhpcy5jYWxjQXJlYURyYWZ0ID0gJyc7XG4gICAgICB0aGlzLmNhbGNWb2xEcmFmdCA9ICcnO1xuICAgIH1cbiAgICB0aGlzLnN0YXRlLmFjdGl2ZURyYXdlciA9IHRhYjtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgc2hvd1JlcG9ydFRvYXN0KCk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSB0aGlzLnN0YXRlLmxhc3RSZXBvcnQ7XG4gICAgaWYgKCFyKSByZXR1cm47XG4gICAgdGhpcy5yZXBvcnRUaXRsZS50ZXh0Q29udGVudCA9IGBZZWFyICR7ci55ZWFyfSBIeWRyb2xvZ3kgUmVwb3J0YDtcbiAgICB0aGlzLnJlcG9ydEJvZHkudGV4dENvbnRlbnQgPSByLnN1bW1hcnlUZXh0O1xuICAgIHRoaXMucmVwb3J0VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdGF0aWNFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2Vhc29uJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzZWFzb24nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJlcGxheUdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUnVuWWVhci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmlzU2ltdWxhdGluZ1llYXIpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJ1blllYXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhlbHAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5EcmF3ZXIodGhpcy5zdGF0ZS5hY3RpdmVEcmF3ZXIgPT09ICdoZWxwJyA/IG51bGwgOiAnaGVscCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZURyYXdlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub3BlbkRyYXdlcihudWxsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2xvc2VSZXBvcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlcG9ydFRvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgdGFiQnV0dG9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1wYW5lbF0nKTtcbiAgICB0YWJCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgcGFuZWwgPSBidG4uZGF0YXNldC5wYW5lbCBhcyBEcmF3ZXJUYWI7XG4gICAgICAgIHRoaXMub3BlbkRyYXdlcih0aGlzLnN0YXRlLmFjdGl2ZURyYXdlciA9PT0gcGFuZWwgPyBudWxsIDogcGFuZWwpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LnRhcmdldCBpbnN0YW5jZW9mIEhUTUxJbnB1dEVsZW1lbnQgfHwgZXYudGFyZ2V0IGluc3RhbmNlb2YgSFRNTFRleHRBcmVhRWxlbWVudCkgcmV0dXJuO1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScgJiYgdGhpcy5zdGF0ZS5hY3RpdmVEcmF3ZXIpIHtcbiAgICAgICAgdGhpcy5vcGVuRHJhd2VyKG51bGwpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdFbnRlcicgJiYgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgIXRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHtcbiAgICAgICAgdGhpcy5idG5TdGFydC5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICcgJyAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnN0YXRlLmlzU2ltdWxhdGluZ1llYXIpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uUnVuWWVhcigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcblxuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5XG4gICAgY29uc3QgaXNUaXRsZSA9IHMuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHMuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgY29uc3QgaXNFbmQgPSBzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCBzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcpO1xuICAgIHRoaXMuYm90dG9tRG9jay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLnNpZGVEcmF3ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNob3J0YWdlQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZXBvcnRUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGlmIChzLmJlc3RTY29yZSA+IDApIHtcbiAgICAgICAgdGhpcy50aXRsZUJlc3QudGV4dENvbnRlbnQgPSBgQmVzdCBTdXN0YWluYWJpbGl0eSBTY29yZTogJHtzLmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgICAgIHRoaXMudGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50aXRsZUJlc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlzRW5kKSB7XG4gICAgICB0aGlzLnNpZGVEcmF3ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNob3J0YWdlQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZXBvcnRUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVuZGVyRW5kU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFRvcCBIVUQgVGVsZW1ldHJ5XG4gICAgY29uc3Qgd0luZm8gPSBnZXRXZWF0aGVySW5mbyhzLnllYXIpO1xuICAgIGNvbnN0IHRvdGFscyA9IGVzdGltYXRlVmFsbGV5VG90YWxzKHMpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC15ZWFyLXZhbCcpIS50ZXh0Q29udGVudCA9IGAke3MueWVhcn0gLyAke3MubWF4WWVhcnN9YDtcbiAgICBjb25zdCB3ZWF0aGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdlYXRoZXItYmFkZ2UnKSE7XG4gICAgd2VhdGhlckVsLnRleHRDb250ZW50ID0gd0luZm8ubGFiZWw7XG4gICAgd2VhdGhlckVsLmNsYXNzTmFtZSA9IGB3ZWF0aGVyLWJhZGdlICR7cy53ZWF0aGVyfWA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFxdWlmZXItdmFsJykhLnRleHRDb250ZW50ID0gYCR7cy5hcXVpZmVyLnZvbHVtZU0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjNgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGVwdGgtdmFsJykhLnRleHRDb250ZW50ID0gYCR7cy5hcXVpZmVyLndhdGVyVGFibGVEZXB0aE0udG9GaXhlZCgxKX0gbSBkZXB0aGA7XG5cbiAgICBjb25zdCBuZXRTaWduID0gdG90YWxzLm5ldEJhbGFuY2VNMyA+PSAwID8gJysnIDogJyc7XG4gICAgY29uc3QgYmFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhbGFuY2UtdmFsJykhO1xuICAgIGJhbEVsLnRleHRDb250ZW50ID0gYCR7bmV0U2lnbn0ke3RvdGFscy5uZXRCYWxhbmNlTTMudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCM2A7XG4gICAgYmFsRWwuc3R5bGUuY29sb3IgPSB0b3RhbHMubmV0QmFsYW5jZU0zID49IDAgPyAnIzdlZjBhNicgOiAnI2ZmOWM4Zic7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZS12YWwnKSEudGV4dENvbnRlbnQgPVxuICAgICAgYFJlY2ggJHtNYXRoLnJvdW5kKHRvdGFscy5leHBlY3RlZFJlY2hhcmdlTTMgLyAxMDAwKX1rIFx1MDBCNyBFeHQgJHtNYXRoLnJvdW5kKHRvdGFscy50b3RhbEV4dHJhY3Rpb25NMyAvIDEwMDApfWtgO1xuXG4gICAgY29uc3Qgd2VsbHNQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13ZWxscy1waWxsJykhO1xuICAgIGNvbnN0IHdlbGxzVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13ZWxscy12YWwnKSE7XG4gICAgd2VsbHNQaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3N0YXR1cy1vaycsICdzdGF0dXMtbG93JywgJ3N0YXR1cy1kcnknKTtcbiAgICBpZiAocy5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnaGVhbHRoeScpIHtcbiAgICAgIHdlbGxzUGlsbC5jbGFzc0xpc3QuYWRkKCdzdGF0dXMtb2snKTtcbiAgICAgIHdlbGxzVmFsLnRleHRDb250ZW50ID0gJ0hlYWx0aHknO1xuICAgIH0gZWxzZSBpZiAocy5hcXVpZmVyLnRvd25XZWxsU3RhdHVzID09PSAnbG93Jykge1xuICAgICAgd2VsbHNQaWxsLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy1sb3cnKTtcbiAgICAgIHdlbGxzVmFsLnRleHRDb250ZW50ID0gJ0xvdyBNYXJnaW4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB3ZWxsc1BpbGwuY2xhc3NMaXN0LmFkZCgnc3RhdHVzLWRyeScpO1xuICAgICAgd2VsbHNWYWwudGV4dENvbnRlbnQgPSAnU0hPUlRBR0UhJztcbiAgICB9XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZ1bmRzLXZhbCcpIS50ZXh0Q29udGVudCA9IGAkJHtzLnZhbGxleUNyZWRpdHMudG9Mb2NhbGVTdHJpbmcoKX1gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGVhbHRoLXZhbCcpIS50ZXh0Q29udGVudCA9IGAke3MuY29tbXVuaXR5SGVhbHRofSVgO1xuXG4gICAgLy8gQ3JpdGljYWwgU2hvcnRhZ2UgQWxlcnQgQmFubmVyXG4gICAgaWYgKHMuYXF1aWZlci50b3duV2VsbFN0YXR1cyA9PT0gJ2RyeScpIHtcbiAgICAgIHRoaXMuc2hvcnRhZ2VUZXh0LnRleHRDb250ZW50ID0gYENSSVRJQ0FMIFdBVEVSIFNIT1JUQUdFOiBXYXRlciB0YWJsZSAoJHtzLmFxdWlmZXIud2F0ZXJUYWJsZURlcHRoTS50b0ZpeGVkKDEpfSBtKSBpcyBiZWxvdyBXaWxsb3cgQ3JlZWsncyAyOCBtIHNoYWxsb3cgd2VsbHMhIEN1dCBwdW1waW5nIG9yIHJpc2sgY29sbGFwc2UuYDtcbiAgICAgIHRoaXMuc2hvcnRhZ2VCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hvcnRhZ2VCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gQm90dG9tIERvY2sgQWN0aXZlIFN0YXRlcyAmIE1hcmtldCBCYWRnZVxuICAgIGNvbnN0IG9wZW5PZmZlcnMgPSBzLm1hcmtldE9mZmVycy5maWx0ZXIoKG8pID0+ICFvLmV4ZWN1dGVkKS5sZW5ndGg7XG4gICAgdGhpcy5tYXJrZXRCYWRnZS50ZXh0Q29udGVudCA9IFN0cmluZyhvcGVuT2ZmZXJzKTtcbiAgICB0aGlzLm1hcmtldEJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIG9wZW5PZmZlcnMgPT09IDApO1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXBhbmVsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0LnBhbmVsID09PSBzLmFjdGl2ZURyYXdlcik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJ1blllYXIuZGlzYWJsZWQgPSBzLmlzU2ltdWxhdGluZ1llYXI7XG4gICAgdGhpcy5idG5SdW5MYWJlbC50ZXh0Q29udGVudCA9IHMuaXNTaW11bGF0aW5nWWVhclxuICAgICAgPyAnU2ltdWxhdGluZy4uLidcbiAgICAgIDogYFJ1biBZZWFyICR7cy55ZWFyfWA7XG5cbiAgICAvLyBTaWRlIERyYXdlciByZW5kZXJpbmdcbiAgICBpZiAocy5hY3RpdmVEcmF3ZXIpIHtcbiAgICAgIHRoaXMuc2lkZURyYXdlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGlmIChzLmFjdGl2ZURyYXdlciA9PT0gJ2NhbGN1bGF0b3InKSB0aGlzLnJlbmRlckNhbGN1bGF0b3JEcmF3ZXIoKTtcbiAgICAgIGVsc2UgaWYgKHMuYWN0aXZlRHJhd2VyID09PSAncG9saWN5JykgdGhpcy5yZW5kZXJQb2xpY3lEcmF3ZXIoKTtcbiAgICAgIGVsc2UgaWYgKHMuYWN0aXZlRHJhd2VyID09PSAnbWFya2V0JykgdGhpcy5yZW5kZXJNYXJrZXREcmF3ZXIoKTtcbiAgICAgIGVsc2UgaWYgKHMuYWN0aXZlRHJhd2VyID09PSAnaGVscCcpIHRoaXMucmVuZGVySGVscERyYXdlcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNpZGVEcmF3ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYWxjdWxhdG9yRHJhd2VyKCk6IHZvaWQge1xuICAgIHRoaXMuZHJhd2VyVGl0bGUudGV4dENvbnRlbnQgPSAnSXJyaWdhdGlvbiBWb2x1bWUgQ2FsY3VsYXRvcic7XG4gICAgdGhpcy5kcmF3ZXJTdWJ0aXRsZS50ZXh0Q29udGVudCA9ICdDb21wdXRlIGV4YWN0IEFyZWEgJiBWb2x1bWUgKG1cdTAwQjMpIHRvIGVsaW1pbmF0ZSBvdmVyLXdhdGVyaW5nIHdhc3RlJztcblxuICAgIGNvbnN0IGZhcm0gPVxuICAgICAgdGhpcy5zdGF0ZS5mYXJtcy5maW5kKChmKSA9PiBmLmlkID09PSB0aGlzLnN0YXRlLnNlbGVjdGVkRmFybUlkKSA/PyB0aGlzLnN0YXRlLmZhcm1zWzBdO1xuICAgIGNvbnN0IGV4YWN0QXJlYSA9IGNvbXB1dGVGYXJtQXJlYU0yKGZhcm0pO1xuICAgIGNvbnN0IGV4YWN0Vm9sID0gY29tcHV0ZUZhcm1OZXRWb2x1bWVNMyhmYXJtKTtcbiAgICBjb25zdCBlc3RHcm9zcyA9IGVzdGltYXRlRmFybUdyb3NzRXh0cmFjdGlvbk0zKGZhcm0sIHRoaXMuc3RhdGUucG9saWN5KTtcblxuICAgIGNvbnN0IGZhcm1DaGlwc0h0bWwgPSB0aGlzLnN0YXRlLmZhcm1zXG4gICAgICAubWFwKFxuICAgICAgICAoZikgPT4gYFxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImZhcm0tY2hpcCAke2YuaWQgPT09IGZhcm0uaWQgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtc2VsZWN0LWZhcm09XCIke2YuaWR9XCI+XG4gICAgICAgIDxzcGFuPiR7Zi52ZXJpZmllZFRoaXNZZWFyID8gJ1x1MjcxMyAnIDogJyd9JHtmLm5hbWUucmVwbGFjZSgnIEZhcm0nLCAnJyl9PC9zcGFuPlxuICAgICAgICA8c21hbGw+JHtmLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnID8gJ0NlbnRlci1QaXZvdCcgOiAnRHJpcCBab25lJ30gXHUwMEI3ICR7Zi52aWFiaWxpdHl9JTwvc21hbGw+XG4gICAgICA8L2J1dHRvbj5cbiAgICBgLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgZGlhZ3JhbVN2ZyA9XG4gICAgICBmYXJtLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnXG4gICAgICAgID8gYDxzdmcgY2xhc3M9XCJnZW8tZGlhZ3JhbVwiIHZpZXdCb3g9XCIwIDAgOTAgOTBcIj5cbiAgICAgICAgICAgIDxjaXJjbGUgY3g9XCI0NVwiIGN5PVwiNDVcIiByPVwiMzZcIiBmaWxsPVwiI2Q4ZjBkOFwiIHN0cm9rZT1cIiMyYzhhNGJcIiBzdHJva2Utd2lkdGg9XCIyLjVcIi8+XG4gICAgICAgICAgICA8bGluZSB4MT1cIjQ1XCIgeTE9XCI0NVwiIHgyPVwiODFcIiB5Mj1cIjQ1XCIgc3Ryb2tlPVwiIzFiODJiOFwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgICAgIDxjaXJjbGUgY3g9XCI0NVwiIGN5PVwiNDVcIiByPVwiMy41XCIgZmlsbD1cIiMxYjgyYjhcIi8+XG4gICAgICAgICAgICA8dGV4dCB4PVwiNjFcIiB5PVwiMzhcIiBmb250LXNpemU9XCI4LjVcIiBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCIgZmlsbD1cIiMxMzNkNTRcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPnI9JHtmYXJtLnJhZGl1c019bTwvdGV4dD5cbiAgICAgICAgICA8L3N2Zz5gXG4gICAgICAgIDogYDxzdmcgY2xhc3M9XCJnZW8tZGlhZ3JhbVwiIHZpZXdCb3g9XCIwIDAgOTAgOTBcIj5cbiAgICAgICAgICAgIDxyZWN0IHg9XCIxMFwiIHk9XCIyMFwiIHdpZHRoPVwiNzBcIiBoZWlnaHQ9XCI0NlwiIHJ4PVwiNFwiIGZpbGw9XCIjZDhmMGQ4XCIgc3Ryb2tlPVwiIzJjOGE0YlwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgICAgIDxsaW5lIHgxPVwiMTRcIiB5MT1cIjMyXCIgeDI9XCI3NlwiIHkyPVwiMzJcIiBzdHJva2U9XCIjMWI4MmI4XCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiLz5cbiAgICAgICAgICAgIDxsaW5lIHgxPVwiMTRcIiB5MT1cIjQ0XCIgeDI9XCI3NlwiIHkyPVwiNDRcIiBzdHJva2U9XCIjMWI4MmI4XCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiLz5cbiAgICAgICAgICAgIDxsaW5lIHgxPVwiMTRcIiB5MT1cIjU2XCIgeDI9XCI3NlwiIHkyPVwiNTZcIiBzdHJva2U9XCIjMWI4MmI4XCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgc3Ryb2tlLWRhc2hhcnJheT1cIjMgM1wiLz5cbiAgICAgICAgICAgIDx0ZXh0IHg9XCI0NVwiIHk9XCIxNVwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCIgZmlsbD1cIiMxMzNkNTRcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPkw9JHtmYXJtLmxlbmd0aE19bTwvdGV4dD5cbiAgICAgICAgICAgIDx0ZXh0IHg9XCI0NVwiIHk9XCI4MFwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCIgZmlsbD1cIiMxMzNkNTRcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiPlc9JHtmYXJtLndpZHRoTX1tPC90ZXh0PlxuICAgICAgICAgIDwvc3ZnPmA7XG5cbiAgICBjb25zdCBmb3JtdWxhVGV4dCA9XG4gICAgICBmYXJtLmlycmlnYXRpb25UeXBlID09PSAncGl2b3QnXG4gICAgICAgID8gYEFyZWEgPSBcdTAzQzAgXHUwMEQ3IHJcdTAwQjIgKFx1MDNDMCBcdTIyNDggMy4xNCkgIHwgIFZvbHVtZSA9IEFyZWEgXHUwMEQ3IGRlcHRoYFxuICAgICAgICA6IGBBcmVhID0gTCBcdTAwRDcgVyAgfCAgVm9sdW1lID0gQXJlYSBcdTAwRDcgZGVwdGhgO1xuXG4gICAgY29uc3QgZGltc1RleHQgPVxuICAgICAgZmFybS5pcnJpZ2F0aW9uVHlwZSA9PT0gJ3Bpdm90J1xuICAgICAgICA/IGBTaGFwZTogPHN0cm9uZz5DaXJjdWxhciBDZW50ZXItUGl2b3Q8L3N0cm9uZz48YnIvPlJhZGl1cyAocik6IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZmFybS5yYWRpdXNNfSBtPC9zcGFuPjxici8+VGFyZ2V0IENyb3AgRGVwdGggKGQpOiA8c3BhbiBjbGFzcz1cIm1vbm9cIj4ke2Zhcm0udGFyZ2V0RGVwdGhNLnRvRml4ZWQoMil9IG08L3NwYW4+YFxuICAgICAgICA6IGBTaGFwZTogPHN0cm9uZz5SZWN0YW5ndWxhciBEcmlwIFpvbmU8L3N0cm9uZz48YnIvPkRpbWVuc2lvbnM6IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZmFybS5sZW5ndGhNfSBtIFx1MDBENyAke2Zhcm0ud2lkdGhNfSBtPC9zcGFuPjxici8+VGFyZ2V0IENyb3AgRGVwdGggKGQpOiA8c3BhbiBjbGFzcz1cIm1vbm9cIj4ke2Zhcm0udGFyZ2V0RGVwdGhNLnRvRml4ZWQoMil9IG08L3NwYW4+YDtcblxuICAgIGNvbnN0IGZlZWRiYWNrSHRtbCA9IHRoaXMuY2FsY0ZlZWRiYWNrXG4gICAgICA/IGA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stbXNnICR7dGhpcy5jYWxjRmVlZGJhY2sudHlwZX1cIj4ke3RoaXMuY2FsY0ZlZWRiYWNrLnRleHR9PC9kaXY+YFxuICAgICAgOiBmYXJtLnZlcmlmaWVkVGhpc1llYXJcbiAgICAgICAgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLW1zZyBva1wiPlx1MjcxMyBWZXJpZmllZCBmb3IgWWVhciAke3RoaXMuc3RhdGUueWVhcn06IEV4YWN0IGNyb3AgbmVlZCBpcyAke2V4YWN0Vm9sLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMgKC0xMiUgd2FzdGUgc2F2ZWQhKS48L2Rpdj5gXG4gICAgICAgIDogYDxkaXYgY2xhc3M9XCJmZWVkYmFjay1tc2cgaW5mb1wiPlZlcmlmeSBleGFjdCBBcmVhICZhbXA7IFZvbHVtZSB0byBlbGltaW5hdGUgMTIlIG92ZXItd2F0ZXJpbmcgd2FzdGUgb24gdGhpcyBwbG90LjwvZGl2PmA7XG5cbiAgICBjb25zdCBhcmVhVmFsID0gdGhpcy5jYWxjQXJlYURyYWZ0IHx8IChmYXJtLnZlcmlmaWVkVGhpc1llYXIgPyBTdHJpbmcoZXhhY3RBcmVhKSA6ICcnKTtcbiAgICBjb25zdCB2b2xWYWwgPSB0aGlzLmNhbGNWb2xEcmFmdCB8fCAoZmFybS52ZXJpZmllZFRoaXNZZWFyID8gU3RyaW5nKGV4YWN0Vm9sKSA6ICcnKTtcblxuICAgIHRoaXMuZHJhd2VyQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZmFybS1zZWxlY3RvclwiPiR7ZmFybUNoaXBzSHRtbH08L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQtdGl0bGVcIj5cbiAgICAgICAgICA8c3Bhbj4ke2Zhcm0ubmFtZX0gXHUwMEI3ICR7ZmFybS5jcm9wTmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0YWcgJHtmYXJtLmlycmlnYXRpb25UeXBlID09PSAnZHJpcCcgPyAnZ3JlZW4nIDogJ2FtYmVyJ31cIj4ke01hdGgucm91bmQoZmFybS5lZmZpY2llbmN5ICogMTAwKX0lIEVmZi48L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2VvLWJveFwiPlxuICAgICAgICAgICR7ZGlhZ3JhbVN2Z31cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2VvLXNwZWNzXCI+JHtkaW1zVGV4dH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmb3JtdWxhLXBpbGxcIj4ke2Zvcm11bGFUZXh0fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1pbnB1dC1ncm91cFwiPlxuICAgICAgICAgICAgPGxhYmVsIGZvcj1cImlucC1hcmVhXCI+UGxvdCBBcmVhIChtXHUwMEIyKTwvbGFiZWw+XG4gICAgICAgICAgICA8aW5wdXQgaWQ9XCJpbnAtYXJlYVwiIGNsYXNzPVwiY2FsYy1pbnB1dFwiIHR5cGU9XCJudW1iZXJcIiBpbnB1dG1vZGU9XCJkZWNpbWFsXCIgcGxhY2Vob2xkZXI9XCJFbnRlciBtXHUwMEIyXCIgdmFsdWU9XCIke2FyZWFWYWx9XCIgLz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1pbnB1dC1ncm91cFwiPlxuICAgICAgICAgICAgPGxhYmVsIGZvcj1cImlucC12b2xcIj5Dcm9wIFZvbHVtZSAobVx1MDBCMyk8L2xhYmVsPlxuICAgICAgICAgICAgPGlucHV0IGlkPVwiaW5wLXZvbFwiIGNsYXNzPVwiY2FsYy1pbnB1dFwiIHR5cGU9XCJudW1iZXJcIiBpbnB1dG1vZGU9XCJkZWNpbWFsXCIgcGxhY2Vob2xkZXI9XCJFbnRlciBtXHUwMEIzXCIgdmFsdWU9XCIke3ZvbFZhbH1cIiAvPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi12ZXJpZnktY2FsY1wiIGNsYXNzPVwiYnRuLXNtIGdyZWVuXCIgc3R5bGU9XCJmbGV4OjE7XCI+VmVyaWZ5ICZhbXA7IEFwcGx5PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1oaW50LWNhbGNcIiBjbGFzcz1cImJ0bi1zbSBvdXRsaW5lXCI+QXV0by1Db21wdXRlPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICAke2ZlZWRiYWNrSHRtbH1cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZC10aXRsZVwiPlxuICAgICAgICAgIDxzcGFuPlNlYXNvbmFsIElycmlnYXRpb24gQWxsb2NhdGlvbjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vbm9cIj4ke01hdGgucm91bmQoZmFybS5hbGxvY2F0aW9uUGN0ICogMTAwKX0lPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJybmctYWxsb2NcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCI2MFwiIG1heD1cIjExMFwiIHN0ZXA9XCI1XCIgdmFsdWU9XCIke01hdGgucm91bmQoZmFybS5hbGxvY2F0aW9uUGN0ICogMTAwKX1cIiAvPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtZ3JpZC0yXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPkVzdC4gR3Jvc3MgUHVtcGluZzwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7ZXN0R3Jvc3MudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMzwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXN0YXRcIj48c3Bhbj5Bbm51YWwgUXVvdGE8L3NwYW4+PHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4ke2Zhcm0ucXVvdGFNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPkZhcm0gVmlhYmlsaXR5PC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHtmYXJtLnZpYWJpbGl0eX0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPkxhc3QgQ3JvcCBZaWVsZDwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7ZmFybS5sYXN0WWllbGRQY3R9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgJHtcbiAgICAgICAgICBmYXJtLmNhblJldHJvZml0RHJpcFxuICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1yZXRyb2ZpdFwiIGNsYXNzPVwiYnRuLXNtIGJsdWVcIiAke3RoaXMuc3RhdGUudmFsbGV5Q3JlZGl0cyA8IDk1MDAgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgIFJldHJvZml0IHRvIERyaXAgWm9uZSAoJDksNTAwKSBcdTIxOTIgOTQlIEVmZi5cbiAgICAgICAgICAgICAgPC9idXR0b24+YFxuICAgICAgICAgICAgOiBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLW1zZyBva1wiIHN0eWxlPVwiZm9udC1zaXplOjEycHg7XCI+SGlnaC1lZmZpY2llbmN5IERyaXAgSXJyaWdhdGlvbiBpbnN0YWxsZWQgKDk0JSBkZWxpdmVyeSkuPC9kaXY+YFxuICAgICAgICB9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgLy8gQmluZCBpbnRlcmFjdGl2ZSBldmVudHNcbiAgICB0aGlzLmRyYXdlckNvbnRlbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNlbGVjdC1mYXJtXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRGYXJtSWQgPSBidG4uZGF0YXNldC5zZWxlY3RGYXJtITtcbiAgICAgICAgdGhpcy5jYWxjRmVlZGJhY2sgPSBudWxsO1xuICAgICAgICB0aGlzLmNhbGNBcmVhRHJhZnQgPSAnJztcbiAgICAgICAgdGhpcy5jYWxjVm9sRHJhZnQgPSAnJztcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3QgaW5wQXJlYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnAtYXJlYScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3QgaW5wVm9sID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lucC12b2wnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIGlucEFyZWEuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGNBcmVhRHJhZnQgPSBpbnBBcmVhLnZhbHVlO1xuICAgIH0pO1xuICAgIGlucFZvbC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsY1ZvbERyYWZ0ID0gaW5wVm9sLnZhbHVlO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50LWNhbGMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNhbGNBcmVhRHJhZnQgPSBTdHJpbmcoZXhhY3RBcmVhKTtcbiAgICAgIHRoaXMuY2FsY1ZvbERyYWZ0ID0gU3RyaW5nKGV4YWN0Vm9sKTtcbiAgICAgIGlucEFyZWEudmFsdWUgPSB0aGlzLmNhbGNBcmVhRHJhZnQ7XG4gICAgICBpbnBWb2wudmFsdWUgPSB0aGlzLmNhbGNWb2xEcmFmdDtcbiAgICAgIHRoaXMuY2FsY0ZlZWRiYWNrID0ge1xuICAgICAgICB0eXBlOiAnaW5mbycsXG4gICAgICAgIHRleHQ6IGBDb21wdXRlZDogQXJlYSA9ICR7ZXhhY3RBcmVhLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjIgXHUwMEQ3ICR7ZmFybS50YXJnZXREZXB0aE19IG0gPSAke2V4YWN0Vm9sLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjMuIENsaWNrIFZlcmlmeSAmIEFwcGx5IWAsXG4gICAgICB9O1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmVyaWZ5LWNhbGMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBhID0gTnVtYmVyKGlucEFyZWEudmFsdWUpO1xuICAgICAgY29uc3QgdiA9IE51bWJlcihpbnBWb2wudmFsdWUpO1xuICAgICAgY29uc3QgcmVzID0gdmVyaWZ5RmFybUNhbGN1bGF0aW9uKGZhcm0sIGEsIHYpO1xuICAgICAgaWYgKHJlcy5vaykge1xuICAgICAgICBpZiAoIWZhcm0udmVyaWZpZWRUaGlzWWVhcikge1xuICAgICAgICAgIGZhcm0udmVyaWZpZWRUaGlzWWVhciA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zdGF0ZS52ZXJpZmllZENhbGN1bGF0aW9uc1RvdGFsICs9IDE7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxODA7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdWNjZXNzJyk7XG4gICAgICAgIHRoaXMuY2FsY0ZlZWRiYWNrID0geyB0eXBlOiAnb2snLCB0ZXh0OiByZXMubWVzc2FnZSB9O1xuICAgICAgICB0aGlzLmFjdGlvbnMub25TdGF0ZU11dGF0ZWQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnYWxlcnQnLCAwLjQ1KTtcbiAgICAgICAgdGhpcy5jYWxjRmVlZGJhY2sgPSB7IHR5cGU6ICdlcnInLCB0ZXh0OiByZXMubWVzc2FnZSB9O1xuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHJuZ0FsbG9jID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JuZy1hbGxvYycpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgcm5nQWxsb2MuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBmYXJtLmFsbG9jYXRpb25QY3QgPSBOdW1iZXIocm5nQWxsb2MudmFsdWUpIC8gMTAwO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhdGVNdXRhdGVkKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgYnRuUmV0cm9maXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldHJvZml0Jyk7XG4gICAgaWYgKGJ0blJldHJvZml0KSB7XG4gICAgICBidG5SZXRyb2ZpdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgciA9IHJldHJvZml0RmFybVRvRHJpcCh0aGlzLnN0YXRlLCBmYXJtLmlkKTtcbiAgICAgICAgaWYgKHIub2spIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N1Y2Nlc3MnKTtcbiAgICAgICAgICB0aGlzLmNhbGNGZWVkYmFjayA9IHtcbiAgICAgICAgICAgIHR5cGU6ICdvaycsXG4gICAgICAgICAgICB0ZXh0OiBgUmV0cm9maXR0ZWQgJHtmYXJtLm5hbWV9IHRvIHJlY3Rhbmd1bGFyIERyaXAgSXJyaWdhdGlvbiEgUmUtdmVyaWZ5IGl0cyBuZXcgTCBcdTAwRDcgVyB2b2x1bWUuYCxcbiAgICAgICAgICB9O1xuICAgICAgICAgIHRoaXMuY2FsY0FyZWFEcmFmdCA9ICcnO1xuICAgICAgICAgIHRoaXMuY2FsY1ZvbERyYWZ0ID0gJyc7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhdGVNdXRhdGVkKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQb2xpY3lEcmF3ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5kcmF3ZXJUaXRsZS50ZXh0Q29udGVudCA9ICdXYXRlciBQb2xpY3kgJiBDYXRjaG1lbnRzJztcbiAgICB0aGlzLmRyYXdlclN1YnRpdGxlLnRleHRDb250ZW50ID0gJ01hbmFnZSB0aWVyZWQgcHJpY2luZywgZW1lcmdlbmN5IGNhcHMsIGFuZCByYWlud2F0ZXIgaGFydmVzdGluZyc7XG5cbiAgICBjb25zdCBwID0gdGhpcy5zdGF0ZS5wb2xpY3k7XG4gICAgY29uc3QgbmV4dENvc3QgPSBwLmNhdGNobWVudExldmVsID09PSAxID8gODUwMCA6IHAuY2F0Y2htZW50TGV2ZWwgPT09IDIgPyAxMjAwMCA6IDA7XG5cbiAgICB0aGlzLmRyYXdlckNvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQtdGl0bGVcIj5cbiAgICAgICAgICA8c3Bhbj5UaWVyZWQgV2F0ZXIgUHJpY2luZzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRhZ1wiPkNvbW1vbnMgRWNvbm9taWNzPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWhlYWRlclwiPlxuICAgICAgICAgICAgPHNwYW4+QmFzZSBUaWVyICh3aXRoaW4gcXVvdGEpPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb25vXCI+JCR7cC5iYXNlUHJpY2UudG9GaXhlZCgyKX0gLyBtXHUwMEIzPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInJuZy1iYXNlLXByaWNlXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMC4wNlwiIG1heD1cIjAuMjRcIiBzdGVwPVwiMC4wMlwiIHZhbHVlPVwiJHtwLmJhc2VQcmljZS50b0ZpeGVkKDIpfVwiIC8+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLXJvd1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItaGVhZGVyXCI+XG4gICAgICAgICAgICA8c3Bhbj5FeGNlc3MgVGllciAoYWJvdmUgcXVvdGEpPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb25vXCI+JCR7cC5leGNlc3NQcmljZS50b0ZpeGVkKDIpfSAvIG1cdTAwQjM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGlucHV0IGlkPVwicm5nLWV4Y2Vzcy1wcmljZVwiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIjAuMjVcIiBtYXg9XCIwLjk1XCIgc3RlcD1cIjAuMDVcIiB2YWx1ZT1cIiR7cC5leGNlc3NQcmljZS50b0ZpeGVkKDIpfVwiIC8+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxMnB4OyBjb2xvcjojNGU2MjZmOyBsaW5lLWhlaWdodDoxLjQ7XCI+XG4gICAgICAgICAgSGlnaGVyIGV4Y2VzcyBwcmljaW5nIGN1cmJzIHdhc3RlZnVsIG92ZXItcHVtcGluZyBhbmQgZnVuZHMgY2F0Y2htZW50cywgd2hpbGUgbW9kZXJhdGUgYmFzZSBwcmljaW5nIGtlZXBzIGZhcm1zIGZpbmFuY2lhbGx5IHZpYWJsZS5cbiAgICAgICAgPC9wPlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkLXRpdGxlXCI+XG4gICAgICAgICAgPHNwYW4+RW1lcmdlbmN5IEV4dHJhY3Rpb24gQ2FwPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGFnICR7cC5lbWVyZ2VuY3lDYXBQY3QgPiAwID8gJ3JlZCcgOiAnZ3JlZW4nfVwiPiR7cC5lbWVyZ2VuY3lDYXBQY3QgPT09IDAgPyAnSW5hY3RpdmUnIDogYC0ke3AuZW1lcmdlbmN5Q2FwUGN0fSUgQ3V0YH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FwLWdyb3VwXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNhcC1idG4gJHtwLmVtZXJnZW5jeUNhcFBjdCA9PT0gMCA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1jYXA9XCIwXCI+Tm8gQ2FwPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNhcC1idG4gJHtwLmVtZXJnZW5jeUNhcFBjdCA9PT0gMTUgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtY2FwPVwiMTVcIj4tMTUlIENhcDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjYXAtYnRuICR7cC5lbWVyZ2VuY3lDYXBQY3QgPT09IDMwID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLWNhcD1cIjMwXCI+LTMwJSBTdHJpY3Q8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIHN0eWxlPVwiZm9udC1zaXplOjEycHg7IGNvbG9yOiM0ZTYyNmY7IGxpbmUtaGVpZ2h0OjEuNDtcIj5cbiAgICAgICAgICBNYW5kYXRlIHRlbXBvcmFyeSBjdXRiYWNrcyBkdXJpbmcgZHJ5IHNwZWxscyBhbmQgZHJvdWdodHMgdG8ga2VlcCB0aGUgd2F0ZXIgdGFibGUgYWJvdmUgV2lsbG93IENyZWVrJ3MgMjggbSBzaGFsbG93IHRvd24gd2VsbHMuXG4gICAgICAgIDwvcD5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZC10aXRsZVwiPlxuICAgICAgICAgIDxzcGFuPlJhaW53YXRlciBIYXJ2ZXN0aW5nIENhdGNobWVudHM8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0YWcgZ3JlZW5cIj5MZXZlbCAke3AuY2F0Y2htZW50TGV2ZWx9IC8gMzwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWdyaWQtMlwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXN0YXRcIj48c3Bhbj5TdG9yZWQgUmFpbndhdGVyPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHtwLmNhdGNobWVudFN0b3JlZE0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjM8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS1zdGF0XCI+PHNwYW4+QmFzaW4gQ2FwYWNpdHk8L3NwYW4+PHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4ke3AuY2F0Y2htZW50Q2FwYWNpdHlNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICAke1xuICAgICAgICAgIHAuY2F0Y2htZW50TGV2ZWwgPCAzXG4gICAgICAgICAgICA/IGA8YnV0dG9uIGlkPVwiYnRuLXVwZ3JhZGUtY2F0Y2htZW50XCIgY2xhc3M9XCJidG4tc20gZ3JlZW5cIiAke3RoaXMuc3RhdGUudmFsbGV5Q3JlZGl0cyA8IG5leHRDb3N0ID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgICBFeHBhbmQgQ2F0Y2htZW50IHRvIEx2LiR7cC5jYXRjaG1lbnRMZXZlbCArIDF9ICgkJHtuZXh0Q29zdC50b0xvY2FsZVN0cmluZygpfSlcbiAgICAgICAgICAgICAgPC9idXR0b24+YFxuICAgICAgICAgICAgOiBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLW1zZyBva1wiIHN0eWxlPVwiZm9udC1zaXplOjEycHg7XCI+TWF4aW11bSByYWlud2F0ZXIgY2F0Y2htZW50IG5ldHdvcmsgYnVpbHQhPC9kaXY+YFxuICAgICAgICB9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3Qgcm5nQmFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdybmctYmFzZS1wcmljZScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3Qgcm5nRXhjZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JuZy1leGNlc3MtcHJpY2UnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuXG4gICAgcm5nQmFzZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhdGUucG9saWN5LmJhc2VQcmljZSA9IE51bWJlcihybmdCYXNlLnZhbHVlKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXRlTXV0YXRlZCgpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcbiAgICBybmdFeGNlc3MuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXRlLnBvbGljeS5leGNlc3NQcmljZSA9IE51bWJlcihybmdFeGNlc3MudmFsdWUpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhdGVNdXRhdGVkKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5kcmF3ZXJDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1jYXBdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgc2V0RW1lcmdlbmN5Q2FwKHRoaXMuc3RhdGUsIE51bWJlcihidG4uZGF0YXNldC5jYXApIGFzIEVtZXJnZW5jeUNhcExldmVsKTtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhdGVNdXRhdGVkKCk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGJ0blVwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGdyYWRlLWNhdGNobWVudCcpO1xuICAgIGlmIChidG5VcCkge1xuICAgICAgYnRuVXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJlcyA9IHVwZ3JhZGVDYXRjaG1lbnQodGhpcy5zdGF0ZSk7XG4gICAgICAgIGlmIChyZXMub2spIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3dhdGVyJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhdGVNdXRhdGVkKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNYXJrZXREcmF3ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5kcmF3ZXJUaXRsZS50ZXh0Q29udGVudCA9ICdMb2NhbCBXYXRlciBRdW90YSBNYXJrZXQnO1xuICAgIHRoaXMuZHJhd2VyU3VidGl0bGUudGV4dENvbnRlbnQgPSAnUmVhbGxvY2F0ZSBzZWFzb25hbCB3YXRlciBhbGxvd2FuY2VzIHdpdGhvdXQgaW5jcmVhc2luZyB0b3RhbCB2YWxsZXkgcHVtcGluZyc7XG5cbiAgICBjb25zdCBmYXJtUXVvdGFSb3dzID0gdGhpcy5zdGF0ZS5mYXJtc1xuICAgICAgLm1hcCgoZikgPT4ge1xuICAgICAgICBjb25zdCBuZWVkID0gZXN0aW1hdGVGYXJtR3Jvc3NFeHRyYWN0aW9uTTMoZiwgdGhpcy5zdGF0ZS5wb2xpY3kpO1xuICAgICAgICBjb25zdCBkaWZmID0gZi5xdW90YU0zIC0gbmVlZDtcbiAgICAgICAgY29uc3QgYmFkZ2VDbGFzcyA9IGRpZmYgPj0gMCA/ICdncmVlbicgOiAncmVkJztcbiAgICAgICAgY29uc3QgZGlmZkxhYmVsID0gZGlmZiA+PSAwID8gYCske2RpZmYudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMyBzdXJwbHVzYCA6IGAke2RpZmYudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMyBkZWZpY2l0YDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS1zdGF0XCIgc3R5bGU9XCJncmlkLWNvbHVtbjogc3BhbiAyOyBmbGV4LWRpcmVjdGlvbjogcm93OyBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47IGFsaWduLWl0ZW1zOiBjZW50ZXI7XCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiZGlzcGxheTpibG9jazsgZm9udC1zaXplOjEzcHg7XCI+JHtmLm5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxzcGFuPlF1b3RhOiAke2YucXVvdGFNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzIFx1MDBCNyBOZWVkOiAke25lZWQudG9Mb2NhbGVTdHJpbmcoKX0gbVx1MDBCMzwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0YWcgJHtiYWRnZUNsYXNzfVwiPiR7ZGlmZkxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBvZmZlcnNIdG1sID1cbiAgICAgIHRoaXMuc3RhdGUubWFya2V0T2ZmZXJzLmxlbmd0aCA9PT0gMFxuICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stbXNnIGluZm9cIj5ObyBwZW5kaW5nIHF1b3RhIHRyYWRlcyB0aGlzIHNlYXNvbi48L2Rpdj5gXG4gICAgICAgIDogdGhpcy5zdGF0ZS5tYXJrZXRPZmZlcnNcbiAgICAgICAgICAgIC5tYXAoKG8pID0+IHtcbiAgICAgICAgICAgICAgY29uc3Qgc2VsbGVyID0gdGhpcy5zdGF0ZS5mYXJtcy5maW5kKChmKSA9PiBmLmlkID09PSBvLnNlbGxlckZhcm1JZCk/Lm5hbWUgPz8gby5zZWxsZXJGYXJtSWQ7XG4gICAgICAgICAgICAgIGNvbnN0IGJ1eWVyID0gdGhpcy5zdGF0ZS5mYXJtcy5maW5kKChmKSA9PiBmLmlkID09PSBvLmJ1eWVyRmFybUlkKT8ubmFtZSA/PyBvLmJ1eWVyRmFybUlkO1xuICAgICAgICAgICAgICBjb25zdCB0b3RhbENvc3QgPSBNYXRoLnJvdW5kKG8udm9sdW1lTTMgKiBvLnByaWNlUGVyTTMpO1xuICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtY2FyZC10aXRsZVwiPlxuICAgICAgICAgICAgICAgICAgICA8c3Bhbj5RdW90YSBUcmFuc2ZlciBcdTAwQjcgJHtvLnZvbHVtZU0zLnRvTG9jYWxlU3RyaW5nKCl9IG1cdTAwQjM8L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGFnICR7by5leGVjdXRlZCA/ICdncmVlbicgOiAnYW1iZXInfVwiPiR7by5leGVjdXRlZCA/ICdDb21wbGV0ZWQnIDogYCQke28ucHJpY2VQZXJNMy50b0ZpeGVkKDIpfS9tXHUwMEIzYH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxwIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7IGNvbG9yOiMzYTUwNWM7XCI+XG4gICAgICAgICAgICAgICAgICAgIDxzdHJvbmc+JHtzZWxsZXJ9PC9zdHJvbmc+IHNlbGxzIDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7by52b2x1bWVNMy50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIzPC9zcGFuPiBhbGxvd2FuY2UgdG8gPHN0cm9uZz4ke2J1eWVyfTwvc3Ryb25nPiBmb3IgPHNwYW4gY2xhc3M9XCJtb25vXCI+JCR7dG90YWxDb3N0LnRvTG9jYWxlU3RyaW5nKCl9PC9zcGFuPi5cbiAgICAgICAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgIG8uZXhlY3V0ZWRcbiAgICAgICAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stbXNnIG9rXCIgc3R5bGU9XCJmb250LXNpemU6MTJweDtcIj5cdTI3MTMgVHJhZGUgc2V0dGxlZCEgQm90aCBmYXJtcyBnYWluZWQgZmluYW5jaWFsIHZpYWJpbGl0eS48L2Rpdj5gXG4gICAgICAgICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zbSBncmVlblwiIGRhdGEtdHJhZGUtaWQ9XCIke28uaWR9XCI+QXBwcm92ZSAmYW1wOyBTZXR0bGUgVHJhZGU8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5kcmF3ZXJDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkLXRpdGxlXCI+PHNwYW4+RmFybSBBbGxvd2FuY2VzIHZzLiBEZW1hbmQ8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWdyaWQtMlwiPiR7ZmFybVF1b3RhUm93c308L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgJHtvZmZlcnNIdG1sfVxuICAgIGA7XG5cbiAgICB0aGlzLmRyYXdlckNvbnRlbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXRyYWRlLWlkXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBvayA9IGV4ZWN1dGVNYXJrZXRUcmFkZSh0aGlzLnN0YXRlLCBidG4uZGF0YXNldC50cmFkZUlkISk7XG4gICAgICAgIGlmIChvaykge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgndHJhZGUnKTtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25TdGF0ZU11dGF0ZWQoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySGVscERyYXdlcigpOiB2b2lkIHtcbiAgICB0aGlzLmRyYXdlclRpdGxlLnRleHRDb250ZW50ID0gJ0h5ZHJvbG9naWNhbCBGaWVsZCBHdWlkZSc7XG4gICAgdGhpcy5kcmF3ZXJTdWJ0aXRsZS50ZXh0Q29udGVudCA9ICdIb3cgdG8gc3VzdGFpbiBXaWxsb3cgQ3JlZWsgVmFsbGV5IGZvciAxMCB5ZWFycyc7XG5cbiAgICB0aGlzLmRyYXdlckNvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQtdGl0bGVcIj48c3Bhbj4xLiBQcm90ZWN0IFNoYWxsb3cgVG93biBXZWxscyAoMjggbSk8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxwIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7IGxpbmUtaGVpZ2h0OjEuNDU7IGNvbG9yOiMzYTUwNWM7XCI+XG4gICAgICAgICAgSWYgdG90YWwgcHVtcGluZyBleGNlZWRzIHJhaW5mYWxsIHJlY2hhcmdlLCB0aGUgYmx1ZSB1bmRlcmdyb3VuZCB3YXRlciB0YWJsZSBkcm9wcy4gSWYgaXQgZmFsbHMgYmVsb3cgdGhlIDxzdHJvbmc+MjguMCBtIHJlZCBkYXNoZWQgbGluZTwvc3Ryb25nPiBmb3IgMiBjb25zZWN1dGl2ZSB5ZWFycywgV2lsbG93IENyZWVrIHJ1bnMgZHJ5IGFuZCB0aGUgY2FtcGFpZ24gZmFpbHMuXG4gICAgICAgIDwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWNhcmQtdGl0bGVcIj48c3Bhbj4yLiBDb21wdXRlIEV4YWN0IEZhcm0gVm9sdW1lczwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPHAgc3R5bGU9XCJmb250LXNpemU6MTNweDsgbGluZS1oZWlnaHQ6MS40NTsgY29sb3I6IzNhNTA1YztcIj5cbiAgICAgICAgICBUYXAgYW55IGZhcm0gKG9yIG9wZW4gPHN0cm9uZz5DYWxjdWxhdG9yPC9zdHJvbmc+KSB0byBjb21wdXRlIEFyZWEgKDxzcGFuIGNsYXNzPVwibW9ub1wiPlx1MDNDMFx1MDBEN3JcdTAwQjI8L3NwYW4+IGZvciBjaXJjdWxhciBwaXZvdHMsIDxzcGFuIGNsYXNzPVwibW9ub1wiPkxcdTAwRDdXPC9zcGFuPiBmb3IgcmVjdGFuZ3VsYXIgZHJpcCB6b25lcykgYW5kIFZvbHVtZSAoPHNwYW4gY2xhc3M9XCJtb25vXCI+QXJlYSBcdTAwRDcgZGVwdGg8L3NwYW4+KS4gVmVyaWZpZWQgcGxvdHMgZWxpbWluYXRlIDEyJSBvdmVyLXdhdGVyaW5nIHdhc3RlIVxuICAgICAgICA8L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1jYXJkLXRpdGxlXCI+PHNwYW4+My4gUG9saWN5LCBDYXRjaG1lbnRzICZhbXA7IFF1b3Rhczwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPHAgc3R5bGU9XCJmb250LXNpemU6MTNweDsgbGluZS1oZWlnaHQ6MS40NTsgY29sb3I6IzNhNTA1YztcIj5cbiAgICAgICAgICBSYWlzZSA8c3Ryb25nPkV4Y2VzcyBQcmljaW5nPC9zdHJvbmc+IHRvIGRldGVyIG92ZXItcHVtcGluZywgZXhwYW5kIDxzdHJvbmc+UmFpbndhdGVyIENhdGNobWVudHM8L3N0cm9uZz4gdG8gYnVmZmVyIGRyb3VnaHRzLCBhcHByb3ZlIDxzdHJvbmc+UXVvdGEgVHJhZGVzPC9zdHJvbmc+IHNvIHN1cnBsdXMgZmFybXMgaGVscCBkZWZpY2l0IGZhcm1zLCBhbmQgdXNlIDxzdHJvbmc+RW1lcmdlbmN5IENhcHM8L3N0cm9uZz4gZHVyaW5nIHNldmVyZSBkcm91Z2h0cy5cbiAgICAgICAgPC9wPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRW5kU2NyZWVuKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IGlzV2luID0gcy5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtYmFkZ2UnKSE7XG4gICAgYmFkZ2UudGV4dENvbnRlbnQgPSBpc1dpbiA/IGBTVVNUQUlOQUJJTElUWSBHUkFERTogJHtzLmdyYWRlfWAgOiAnV0FURVIgQ1JJU0lTJztcbiAgICBiYWRnZS5jbGFzc05hbWUgPSBgZW5kLWJhZGdlICR7aXNXaW4gPyAnJyA6ICdmYWlsJ31gO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpIS50ZXh0Q29udGVudCA9IGlzV2luXG4gICAgICA/ICdWYWxsZXkgQXF1aWZlciBTdXN0YWluZWQhJ1xuICAgICAgOiAnQ29tbXVuaXR5IFdhdGVyIENvbGxhcHNlJztcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN1bW1hcnknKSEudGV4dENvbnRlbnQgPSBzLmVuZFJlYXNvbjtcblxuICAgIGNvbnN0IHZpYWJsZUZhcm1zID0gcy5mYXJtcy5maWx0ZXIoKGYpID0+IGYudmlhYmlsaXR5ID4gMCkubGVuZ3RoO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3RhdHMnKSEuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPkZpbmFsIFNjb3JlPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHtzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWluaS1zdGF0XCI+PHNwYW4+QmVzdCBTY29yZTwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7cy5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtaW5pLXN0YXRcIj48c3Bhbj5GaW5hbCBXYXRlciBUYWJsZTwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7cy5hcXVpZmVyLndhdGVyVGFibGVEZXB0aE0udG9GaXhlZCgxKX0gbTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPlRocml2aW5nIEZhcm1zPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHt2aWFibGVGYXJtc30gLyAke3MuZmFybXMubGVuZ3RofTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPlZlcmlmaWVkIENhbGN1bGF0aW9uczwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ub1wiPiR7cy52ZXJpZmllZENhbGN1bGF0aW9uc1RvdGFsfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1pbmktc3RhdFwiPjxzcGFuPlF1b3RhIFRyYWRlcyBTZXR0bGVkPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHtzLnRyYWRlc0NvbXBsZXRlZFRvdGFsfTwvc3Ryb25nPjwvZGl2PlxuICAgIGA7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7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LFFBQzlCLGVBQWUsTUFBTTtBQUFBLFFBQ3JCLGlCQUFpQixNQUFNO0FBQUEsUUFDdkIsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsSUFBSSxTQUF1QjtBQUN6QixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5Qix1QkFBYSxZQUFZLEVBQUU7QUFBQSxRQUM3QjtBQUNBLDRCQUFvQjtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxRQUFjO0FBQ1osaUJBQVM7QUFDVCxtQkFBVyxNQUFNLE1BQU0sY0FBYztBQUFBLE1BQ3ZDO0FBQUEsTUFDQSxTQUFlO0FBQ2IsaUJBQVM7QUFDVCxtQkFBVyxNQUFNLE9BQU8sY0FBYztBQUFBLE1BQ3hDO0FBQUEsTUFDQSxlQUFxQjtBQUNuQixvQkFBWSxJQUFJO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGNBQW9CO0FBQ2xCLFlBQUksTUFBTSxXQUFXLFdBQVc7QUFDOUIsMkJBQWlCLEtBQUs7QUFDdEIsZ0JBQU0sbUJBQW1CO0FBQ3pCLDhCQUFvQjtBQUNwQixhQUFHLE9BQU87QUFBQSxRQUNaO0FBQUEsTUFDRjtBQUFBLE1BQ0EsV0FBVyxLQUFnQixRQUF1QjtBQUNoRCxXQUFHLFdBQVcsS0FBSyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQ2QsU0FBSztBQUFBLEVBQ1A7QUFFQSxZQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgInN0YXRlIiwgIlBoYXNlciIsICJzdGF0ZSIsICJzdGF0ZSIsICJhdWRpbyIsICJQaGFzZXIiXQp9Cg==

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

  // ../tmp/pf-build-phaser-shim-PXNTlQ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-PXNTlQ/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/sfx.ts
  var LabAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "relic_forensics_lab_muted"
      });
    }
    async preload() {
      if (this.bgmLoaded) return;
      const res = await this.manager.load({
        bgm: "assets/audio/lab_ambience.mp3"
      });
      this.bgmLoaded = res.loaded.includes("bgm");
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.bgmLoaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      } else if (!this.bgmStarted) {
        void this.preload().then(() => {
          if (!this.bgmStarted && this.bgmLoaded) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
          }
        });
      }
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    getCtx() {
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out || this.manager.isMuted()) return null;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      return { ctx, out };
    }
    playSliderTick(closeness01) {
      const nowMs = performance.now();
      if (nowMs - this.lastTickTime < 42) return;
      this.lastTickTime = nowMs;
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const freq = 320 + closeness01 * 560;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.025);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.028);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.032);
    }
    playSpecLock() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const start = t + i * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, start + 0.28);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    }
    playCardSnap() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.07);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    }
    playFormulaSolved() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const chord = [440, 554.37, 659.25, 880];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const st = t + i * 0.06;
        osc.frequency.setValueAtTime(freq, st);
        gain.gain.setValueAtTime(1e-3, st);
        gain.gain.linearRampToValueAtTime(0.15, st + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, st + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(st);
        osc.stop(st + 0.45);
      });
    }
    playPigmentScan() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, t);
      filter.frequency.exponentialRampToValueAtTime(1900, t + 0.45);
      filter.Q.value = 5;
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.linearRampToValueAtTime(340, t + 0.45);
      gain.gain.setValueAtTime(1e-3, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.5);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.52);
    }
    playStampThud() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.18);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
      const bufSize = Math.floor(ctx.sampleRate * 0.06);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = "lowpass";
      nFilter.frequency.value = 1200;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18, t);
      nGain.gain.exponentialRampToValueAtTime(1e-3, t + 0.06);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(out);
      noise.start(t);
    }
    playVerdictResult(correct) {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime + 0.12;
      if (correct) {
        [523.25, 659.25, 1046.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          const st = t + i * 0.07;
          osc.frequency.setValueAtTime(freq, st);
          gain.gain.setValueAtTime(0.16, st);
          gain.gain.exponentialRampToValueAtTime(1e-3, st + 0.35);
          osc.connect(gain);
          gain.connect(out);
          osc.start(st);
          osc.stop(st + 0.38);
        });
      } else {
        [220, 174.61].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 650;
          const st = t + i * 0.11;
          osc.frequency.setValueAtTime(freq, st);
          gain.gain.setValueAtTime(0.16, st);
          gain.gain.exponentialRampToValueAtTime(1e-3, st + 0.22);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(st);
          osc.stop(st + 0.25);
        });
      }
    }
    playErrorBuzz() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 500;
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.linearRampToValueAtTime(125, t + 0.14);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    }
    playClick() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.035);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.04);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  };

  // src/data/artifacts.ts
  var C14_HALF_LIFE = 5730;
  var BP_REFERENCE_YEAR = 1950;
  var SILK_ROAD_DYNASTIES = [
    {
      id: "han",
      name: "Han Dynasty",
      startYear: -202,
      endYear: 220,
      color: "#d89b48",
      region: "Chang\u2019an & Hexi Corridor"
    },
    {
      id: "kushan",
      name: "Kushan Empire",
      startYear: 30,
      endYear: 375,
      color: "#c96f53",
      region: "Bactria & Gandhara"
    },
    {
      id: "sogdian",
      name: "Sogdian Era",
      startYear: 400,
      endYear: 750,
      color: "#6b9ac4",
      region: "Samarkand & Transoxiana"
    },
    {
      id: "tang",
      name: "Tang Dynasty",
      startYear: 618,
      endYear: 907,
      color: "#4eb89b",
      region: "Dunhuang & Tarim Basin"
    },
    {
      id: "song",
      name: "Song Dynasty",
      startYear: 960,
      endYear: 1279,
      color: "#9b7ec8",
      region: "Kaifeng & Maritime Silk Road"
    }
  ];
  function getDynastyById(id) {
    return SILK_ROAD_DYNASTIES.find((d) => d.id === id) ?? SILK_ROAD_DYNASTIES[0];
  }
  function formatCalendarYear(year) {
    const rounded = Math.round(year);
    if (rounded < 0) {
      return `${Math.abs(rounded)} BCE`;
    }
    if (rounded === 0) {
      return "1 BCE";
    }
    return `${rounded} CE`;
  }
  function formatDynastySpan(d) {
    return `${formatCalendarYear(d.startYear)} \u2013 ${formatCalendarYear(d.endYear)}`;
  }
  function computeRadiocarbonAgeBP(c14Percent) {
    const ratio = c14Percent / 100;
    return Math.round(-C14_HALF_LIFE * Math.log(ratio) / Math.LN2);
  }
  function computeCalendarYear(c14Percent) {
    const ageBP = computeRadiocarbonAgeBP(c14Percent);
    return BP_REFERENCE_YEAR - ageBP;
  }
  function isYearInDynasty(year, dynastyId) {
    const d = getDynastyById(dynastyId);
    return year >= d.startYear - 45 && year <= d.endYear + 45;
  }
  function getPrestigeRank(prestige) {
    if (prestige >= 90) return "Royal Fellow";
    if (prestige >= 75) return "Chief Conservator";
    if (prestige >= 55) return "Senior Curator";
    if (prestige >= 35) return "Lab Analyst";
    return "On Probation";
  }
  var ARTIFACT_CATALOG = [
    {
      id: "han_scroll_authentic",
      catalogNo: "SR-014",
      title: "Hexi Caravan Ledger Scroll",
      spriteKey: "artifact_han_scroll",
      spritePath: "assets/sprites/artifact_han_scroll.png",
      material: "Hemp-fiber paper & vermilion seal",
      claimedDynastyId: "han",
      claimedOrigin: "Dunhuang Garrison, Han Dynasty",
      provenanceNote: "Excavated from dry sand strata; organic hemp fibers intact.",
      c14Percent: 79.5,
      // ln(0.795) = -0.2294 -> t = 1896 yr BP -> 54 CE (Han!)
      targetSliderValue: 34,
      waveFreq: 2.3,
      wavePhase: 0.4,
      pigment: {
        name: "Natural Cinnabar",
        formula: "HgS (Mercury Sulfide)",
        eraNote: "Mined in China & Central Asia since 2000 BCE.",
        isSynthetic: false,
        firstUsedYear: -2e3,
        swatchHex: "#c44536",
        spectralPeaksNm: [598, 632],
        microDescription: "Crystalline angular vermilion grains embedded in aged hemp fibers."
      },
      verdict: "authentic",
      forgeryReason: null,
      curatorNote: "Radiocarbon date (54 CE) falls squarely within the Han Dynasty and natural cinnabar matches period seal paste."
    },
    {
      id: "sogdian_codex_pigment_fake",
      catalogNo: "SR-029",
      title: "Samarkand Astral Folio",
      spriteKey: "artifact_sogdian_codex",
      spritePath: "assets/sprites/artifact_sogdian_codex.png",
      material: "Calfskin vellum & blue marginalia",
      claimedDynastyId: "sogdian",
      claimedOrigin: "Samarkand Monastery, Sogdian Era",
      provenanceNote: "Acquired at private auction; vellum shows authentic age creases.",
      c14Percent: 84.8,
      // ln(0.848) = -0.1649 -> t = 1363 yr BP -> 587 CE (Matches Sogdian!)
      targetSliderValue: 61,
      waveFreq: 3.1,
      wavePhase: 1.2,
      pigment: {
        name: "Prussian Blue",
        formula: "Fe\u2084[Fe(CN)\u2086]\u2083 (Synthetic)",
        eraNote: "First synthesized in Berlin in 1706 CE \u2014 impossible in ancient Sogdiana!",
        isSynthetic: true,
        firstUsedYear: 1706,
        swatchHex: "#1f4e8c",
        spectralPeaksNm: [462, 690],
        microDescription: "Ultra-fine uniform synthetic ferrocyanide particles over genuine antique parchment."
      },
      verdict: "forgery",
      forgeryReason: "synthetic_pigment",
      curatorNote: "Clever palimpsest forgery! The blank vellum genuinely dates to 587 CE, but the blue illumination uses modern Prussian Blue (1706 CE)."
    },
    {
      id: "tang_silk_date_fake",
      catalogNo: "SR-042",
      title: "Celestial Cloud Silk Banner",
      spriteKey: "artifact_tang_silk",
      spritePath: "assets/sprites/artifact_tang_silk.png",
      material: "Woven mulberry silk & mineral blue",
      claimedDynastyId: "tang",
      claimedOrigin: "Turpan Oasis, Tang Dynasty",
      provenanceNote: "Seller claims Tang imperial workshop origin; dye looks rich.",
      c14Percent: 95.8,
      // ln(0.958) = -0.0429 -> t = 355 yr BP -> 1595 CE (Too young for Tang 618-907!)
      targetSliderValue: 78,
      waveFreq: 1.9,
      wavePhase: 2.1,
      pigment: {
        name: "Lapis Lazuli",
        formula: "Na\u2088Al\u2086Si\u2086O\u2082\u2084S\u2099 (Natural)",
        eraNote: "Mined in Badakhshan (Afghanistan) since 4000 BCE.",
        isSynthetic: false,
        firstUsedYear: -4e3,
        swatchHex: "#2c5da9",
        spectralPeaksNm: [445, 595],
        microDescription: "Ground natural lazurite with tiny golden pyrite flecks."
      },
      verdict: "forgery",
      forgeryReason: "date_mismatch",
      curatorNote: "Although the forger used authentic ground Lapis Lazuli, C-14 dates the silk to ~1595 CE \u2014 nearly 700 years after the Tang Dynasty fell."
    },
    {
      id: "kushan_mirror_authentic",
      catalogNo: "SR-058",
      title: "Bactrian Beast Bronze Mirror",
      spriteKey: "artifact_bronze_mirror",
      spritePath: "assets/sprites/artifact_bronze_mirror.png",
      material: "Cast bronze with organic lacquer inlay",
      claimedDynastyId: "kushan",
      claimedOrigin: "Taxila Workshop, Kushan Empire",
      provenanceNote: "Organic tree-sap lacquer trapped inside rim relief allows C-14 testing.",
      c14Percent: 81,
      // ln(0.810) = -0.2107 -> t = 1742 yr BP -> 208 CE (Kushan 30-375 CE!)
      targetSliderValue: 44,
      waveFreq: 2.7,
      wavePhase: 0.9,
      pigment: {
        name: "Natural Malachite Patina",
        formula: "Cu\u2082CO\u2083(OH)\u2082 (Mineral)",
        eraNote: "Slow natural copper carbonate oxidation formed over centuries.",
        isSynthetic: false,
        firstUsedYear: -3e3,
        swatchHex: "#3c9d78",
        spectralPeaksNm: [518, 542],
        microDescription: "Layered crystalline green verdigris fused deeply into bronze grain."
      },
      verdict: "authentic",
      forgeryReason: null,
      curatorNote: "Lacquer core dates to 208 CE right in the Kushan golden age, and natural malachite oxidation confirms genuine antiquity."
    },
    {
      id: "song_tablet_pigment_fake",
      catalogNo: "SR-073",
      title: "Khotan Customs Tally Tablet",
      spriteKey: "artifact_wood_tablet",
      spritePath: "assets/sprites/artifact_wood_tablet.png",
      material: "Painted cedar plank & ochre trim",
      claimedDynastyId: "song",
      claimedOrigin: "Khotan Outpost, Song Dynasty",
      provenanceNote: "Weathered timber from oasis ruin; bright yellow-ochre border repainted.",
      c14Percent: 89.8,
      // ln(0.898) = -0.1076 -> t = 889 yr BP -> 1061 CE (Matches Song 960-1279!)
      targetSliderValue: 53,
      waveFreq: 3.4,
      wavePhase: 1.7,
      pigment: {
        name: "Cadmium Yellow",
        formula: "CdS (Synthetic Pigment)",
        eraNote: "First synthesized in 1817 CE \u2014 modern industrial colorant!",
        isSynthetic: true,
        firstUsedYear: 1817,
        swatchHex: "#e6b830",
        spectralPeaksNm: [572, 608],
        microDescription: "Intense synthetic cadmium sulfide fluorescence under UV microscopy."
      },
      verdict: "forgery",
      forgeryReason: "synthetic_pigment",
      curatorNote: "The wooden plank itself dates to 1061 CE (Song Dynasty), but the painted script uses modern Cadmium Yellow (1817 CE)."
    },
    {
      id: "han_censer_authentic",
      catalogNo: "SR-086",
      title: "Lotus Filigree Bronze Censer",
      spriteKey: "artifact_bronze_censer",
      spritePath: "assets/sprites/artifact_bronze_censer.png",
      material: "Gilded bronze with resin soot core",
      claimedDynastyId: "han",
      claimedOrigin: "Chang\u2019an Temple, Western Han",
      provenanceNote: "Carbonized frankincense resin inside lid provides clean C-14 sample.",
      c14Percent: 77.5,
      // ln(0.775) = -0.2549 -> t = 2107 yr BP -> 157 BCE (Han 202 BCE-220 CE!)
      targetSliderValue: 26,
      waveFreq: 2.1,
      wavePhase: 2.6,
      pigment: {
        name: "Mineral Azurite & Gold Leaf",
        formula: "Cu\u2083(CO\u2083)\u2082(OH)\u2082 / Au",
        eraNote: "Traditional ancient mineral pigment & hammered gold.",
        isSynthetic: false,
        firstUsedYear: -2500,
        swatchHex: "#3b7ea1",
        spectralPeaksNm: [470, 535],
        microDescription: "Coarse natural azurite crystals alongside aged mercury-gilded bronze."
      },
      verdict: "authentic",
      forgeryReason: null,
      curatorNote: "Resin soot dates to 157 BCE (early Western Han) and all trace mineral pigments are historically authentic."
    }
  ];
  function buildMathStepChoices(artifact, step) {
    const pct = artifact.c14Percent;
    const ratio = Number((pct / 100).toFixed(3));
    const lnVal = Number(Math.log(ratio).toFixed(3));
    const ageBP = computeRadiocarbonAgeBP(pct);
    const calYear = BP_REFERENCE_YEAR - ageBP;
    const seed = artifact.catalogNo.charCodeAt(artifact.catalogNo.length - 1) + step * 7;
    const rotateChoices = (items) => {
      const offset = seed % items.length;
      return [...items.slice(offset), ...items.slice(0, offset)];
    };
    if (step === 0) {
      const complement = Number((1 - ratio).toFixed(3));
      return {
        prompt: "Convert remaining C-14 percentage into decimal ratio N / N\u2080:",
        equationSlot: `N / N\u2080 = ${pct.toFixed(1)}% \xF7 100`,
        choices: rotateChoices([
          {
            label: `${ratio.toFixed(3)}`,
            value: ratio,
            isCorrect: true,
            hint: "Correct! Divide percentage by 100."
          },
          {
            label: `${complement.toFixed(3)}`,
            value: complement,
            isCorrect: false,
            hint: "That is the decayed fraction (1 \u2212 N/N\u2080). Use the remaining C-14!"
          },
          {
            label: `${pct.toFixed(1)}`,
            value: pct,
            isCorrect: false,
            hint: "Remember to divide the percentage by 100 before taking ln()."
          }
        ])
      };
    }
    if (step === 1) {
      const wrongPos = Math.abs(lnVal);
      const wrongHalf = Number((lnVal * 1.45).toFixed(3));
      return {
        prompt: "Apply the natural logarithm ln(N / N\u2080):",
        equationSlot: `ln(${ratio.toFixed(3)}) = ?`,
        choices: rotateChoices([
          {
            label: `${lnVal.toFixed(3)}`,
            value: lnVal,
            isCorrect: true,
            hint: "Exact! Since N/N\u2080 < 1, its natural log is negative."
          },
          {
            label: `+${wrongPos.toFixed(3)}`,
            value: wrongPos,
            isCorrect: false,
            hint: "Watch the sign: ln(x) is always negative when 0 < x < 1."
          },
          {
            label: `${wrongHalf.toFixed(3)}`,
            value: wrongHalf,
            isCorrect: false,
            hint: `Use ln(1 \u2212 d) \u2248 \u2212d for values near 1: ln(${ratio.toFixed(3)}) is close to ${lnVal.toFixed(2)}.`
          }
        ])
      };
    }
    if (step === 2) {
      const forgotLn2 = Math.round(-C14_HALF_LIFE * lnVal);
      const wrongMult = Math.round(ageBP * 1.38);
      return {
        prompt: "Solve decay age t = \u22125,730 \xD7 ln(N / N\u2080) \xF7 ln(2):",
        equationSlot: `t = \u22125730 \xD7 (${lnVal.toFixed(3)}) \xF7 0.693`,
        choices: rotateChoices([
          {
            label: `${ageBP.toLocaleString()} yr BP`,
            value: ageBP,
            isCorrect: true,
            hint: "Solved! Dividing by ln(2) \u2248 0.693 converts to exact radiocarbon years."
          },
          {
            label: `${forgotLn2.toLocaleString()} yr BP`,
            value: forgotLn2,
            isCorrect: false,
            hint: "Don\u2019t forget to divide by ln(2) \u2248 0.693!"
          },
          {
            label: `${wrongMult.toLocaleString()} yr BP`,
            value: wrongMult,
            isCorrect: false,
            hint: `Check the scale: \u22125730 \xF7 0.693 \u2248 \u22128,267, times ${lnVal.toFixed(3)}.`
          }
        ])
      };
    }
    const flippedEra = -calYear;
    const addedInstead = BP_REFERENCE_YEAR + ageBP;
    return {
      prompt: "Convert Radiocarbon Age (BP) to Calendar Year (1950 \u2212 t):",
      equationSlot: `Year = 1950 \u2212 ${ageBP.toLocaleString()}`,
      choices: rotateChoices([
        {
          label: formatCalendarYear(calYear),
          value: calYear,
          isCorrect: true,
          hint: "Calendar date locked! Cross-check it on the Dynasty Timeline."
        },
        {
          label: formatCalendarYear(flippedEra),
          value: flippedEra,
          isCorrect: false,
          hint: "Check BCE vs CE: if t > 1950 the year is BCE; if t < 1950 it is CE."
        },
        {
          label: formatCalendarYear(addedInstead),
          value: addedInstead,
          isCorrect: false,
          hint: "Subtract t from 1950 CE rather than adding it!"
        }
      ])
    };
  }

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bgImage;
    artifactSprite;
    artifactShadow;
    calibrationGfx;
    scanLineGfx;
    dustGfx;
    loupeContainer;
    loupeZoomSprite;
    loupeMaskGfx;
    loupeRingGfx;
    stampContainer;
    dustMotes = [];
    currentArtifact = ARTIFACT_CATALOG[0];
    resonance01 = 0;
    isLocked = false;
    scanProgress = -1;
    // 0..1 when scanning
    magnifierEnabled = false;
    pointerX = 0;
    pointerY = 0;
    pointerInBench = false;
    benchCenterX = 360;
    benchCenterY = 360;
    artifactBaseScale = 0.65;
    elapsed = 0;
    onReadyCallback;
    constructor() {
      super({ key: "LabScene" });
    }
    setOnReady(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("lab_bench", "assets/backgrounds/lab_bench.png");
      for (const art of ARTIFACT_CATALOG) {
        if (!this.textures.exists(art.spriteKey)) {
          this.load.image(art.spriteKey, art.spritePath);
        }
      }
    }
    create() {
      this.elapsed = 0;
      this.scanProgress = -1;
      this.magnifierEnabled = false;
      this.pointerX = 0;
      this.pointerY = 0;
      this.pointerInBench = false;
      this.dustMotes = [];
      this.bgImage = this.add.image(0, 0, "lab_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.artifactShadow = this.add.ellipse(0, 0, 260, 220, 329740, 0.14).setDepth(2);
      this.artifactSprite = this.add.image(0, 0, this.currentArtifact.spriteKey).setOrigin(0.5, 0.5).setDepth(4);
      this.calibrationGfx = this.add.graphics().setDepth(5);
      this.scanLineGfx = this.add.graphics().setDepth(7);
      this.dustGfx = this.add.graphics().setDepth(8);
      this.loupeMaskGfx = this.add.graphics().setVisible(false);
      this.loupeZoomSprite = this.add.image(0, 0, this.currentArtifact.spriteKey).setOrigin(0.5, 0.5).setDepth(11).setVisible(false);
      const mask = this.loupeMaskGfx.createGeometryMask();
      this.loupeZoomSprite.setMask(mask);
      this.loupeRingGfx = this.add.graphics().setDepth(12).setVisible(false);
      this.loupeContainer = this.add.container(0, 0).setDepth(12);
      this.stampContainer = this.add.container(0, 0).setDepth(15).setVisible(false);
      for (let i = 0; i < 28; i++) {
        this.dustMotes.push({
          x: Math.random() * this.scale.width,
          y: Math.random() * this.scale.height,
          vx: (Math.random() - 0.5) * 12,
          vy: -4 - Math.random() * 10,
          radius: 1 + Math.random() * 1.8,
          alpha: 0.14 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.input.on("pointermove", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        this.pointerInBench = this.isPointNearArtifact(p.x, p.y);
      });
      this.input.on("pointerdown", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        this.pointerInBench = this.isPointNearArtifact(p.x, p.y);
      });
      this.layout(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", this.handleShutdown, this);
      this.onReadyCallback?.();
    }
    handleResize(gameSize) {
      this.layout(gameSize.width, gameSize.height);
    }
    handleShutdown() {
      this.scale.off("resize", this.handleResize, this);
    }
    layout(width, height) {
      if (!this.bgImage || !this.artifactSprite) return;
      const tex = this.textures.get("lab_bench").getSourceImage();
      const bgW = tex?.width || 2048;
      const bgH = tex?.height || 1024;
      const coverScale = Math.max(width / bgW, height / bgH);
      this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(coverScale);
      const isPortraitNarrow = width <= 680;
      if (isPortraitNarrow) {
        this.benchCenterX = width * 0.5;
        this.benchCenterY = Math.max(130, height * 0.28);
        const maxDim = Math.min(width * 0.52, height * 0.26);
        this.artifactBaseScale = Math.max(0.28, maxDim / 512);
      } else {
        const drawerWidth = Math.min(470, Math.max(320, width * 0.41));
        const openWidth = Math.max(260, width - drawerWidth - 28);
        this.benchCenterX = openWidth * 0.5 + 14;
        this.benchCenterY = height * 0.54;
        const maxDim = Math.min(openWidth * 0.72, height * 0.54, 380);
        this.artifactBaseScale = Math.max(0.36, maxDim / 512);
      }
      this.artifactSprite.setPosition(this.benchCenterX, this.benchCenterY).setScale(this.artifactBaseScale);
      const shadowW = 390 * this.artifactBaseScale;
      const shadowH = 340 * this.artifactBaseScale;
      this.artifactShadow.setPosition(this.benchCenterX + 8, this.benchCenterY + 14).setSize(shadowW, shadowH);
      this.stampContainer.setPosition(this.benchCenterX, this.benchCenterY);
    }
    setArtifact(artifact) {
      this.currentArtifact = artifact;
      this.resonance01 = 0;
      this.isLocked = false;
      this.scanProgress = -1;
      this.stampContainer.setVisible(false);
      this.stampContainer.removeAll(true);
      if (this.artifactSprite && this.textures.exists(artifact.spriteKey)) {
        this.artifactSprite.setTexture(artifact.spriteKey);
        this.loupeZoomSprite.setTexture(artifact.spriteKey);
        this.tweens.killTweensOf(this.artifactSprite);
        this.artifactSprite.setAlpha(0).setScale(this.artifactBaseScale * 0.9).setAngle(-3);
        this.tweens.add({
          targets: this.artifactSprite,
          alpha: 1,
          scale: this.artifactBaseScale,
          angle: 0,
          duration: 340,
          ease: "Cubic.easeOut"
        });
      }
    }
    setSpectrometerState(resonance01, locked) {
      this.resonance01 = import_phaser.default.Math.Clamp(resonance01, 0, 1);
      this.isLocked = locked;
    }
    setMagnifier(enabled) {
      this.magnifierEnabled = enabled;
      if (enabled && !this.pointerInBench) {
        this.pointerX = this.benchCenterX;
        this.pointerY = this.benchCenterY;
        this.pointerInBench = true;
      }
      if (!enabled) {
        this.loupeZoomSprite.setVisible(false);
        this.loupeRingGfx.setVisible(false);
      }
    }
    triggerPigmentScan() {
      this.scanProgress = 0;
    }
    showVerdictStamp(verdict) {
      this.stampContainer.removeAll(true);
      this.stampContainer.setPosition(this.benchCenterX, this.benchCenterY);
      this.stampContainer.setVisible(true);
      const isAuth = verdict === "authentic";
      const colorHex = isAuth ? "#3fd28a" : "#e05252";
      const colorNum = isAuth ? 4182666 : 14701138;
      const label = isAuth ? "AUTHENTIC" : "FORGERY";
      const bg = this.add.graphics();
      bg.fillStyle(725272, 0.86);
      bg.lineStyle(4, colorNum, 0.96);
      bg.fillRoundedRect(-116, -34, 232, 68, 8);
      bg.strokeRoundedRect(-116, -34, 232, 68, 8);
      bg.lineStyle(1.5, colorNum, 0.55);
      bg.strokeRoundedRect(-108, -26, 216, 52, 5);
      const text = this.add.text(0, 0, label, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "30px",
        fontStyle: "bold",
        color: colorHex,
        letterSpacing: 4
      }).setOrigin(0.5, 0.5);
      this.stampContainer.add([bg, text]);
      this.stampContainer.setScale(1.85).setAlpha(0).setAngle(isAuth ? -9 : 11);
      this.tweens.add({
        targets: this.stampContainer,
        scale: 1,
        alpha: 1,
        duration: 210,
        ease: "Back.easeOut"
      });
      this.cameras.main.shake(150, 5e-3);
    }
    isPointNearArtifact(px, py) {
      const r = 240 * this.artifactBaseScale;
      const dx = px - this.benchCenterX;
      const dy = py - this.benchCenterY;
      return dx * dx + dy * dy <= r * r;
    }
    stepSimulation(dtSec) {
      this.elapsed += dtSec;
      this.dustGfx.clear();
      for (const m of this.dustMotes) {
        m.x += m.vx * dtSec;
        m.y += m.vy * dtSec;
        if (m.y < -10) {
          m.y = this.scale.height + 10;
          m.x = Math.random() * this.scale.width;
        }
        if (m.x < -10) m.x = this.scale.width + 10;
        if (m.x > this.scale.width + 10) m.x = -10;
        const flicker = 0.65 + 0.35 * Math.sin(this.elapsed * 1.8 + m.phase);
        this.dustGfx.fillStyle(15914908, m.alpha * flicker);
        this.dustGfx.fillCircle(m.x, m.y, m.radius);
      }
      this.calibrationGfx.clear();
      const baseR = 232 * this.artifactBaseScale;
      const ringColor = this.isLocked ? 4182666 : this.resonance01 > 0.72 ? 3531474 : 13148245;
      const ringAlpha = this.isLocked ? 0.55 : 0.16 + this.resonance01 * 0.35;
      this.calibrationGfx.lineStyle(1.5, ringColor, ringAlpha);
      this.calibrationGfx.strokeCircle(this.benchCenterX, this.benchCenterY, baseR);
      const arcAngle = this.elapsed * (0.35 + this.resonance01 * 0.6);
      this.calibrationGfx.lineStyle(2.5, ringColor, ringAlpha + 0.12);
      this.calibrationGfx.beginPath();
      this.calibrationGfx.arc(
        this.benchCenterX,
        this.benchCenterY,
        baseR + 8,
        arcAngle,
        arcAngle + 0.9
      );
      this.calibrationGfx.strokePath();
      this.calibrationGfx.beginPath();
      this.calibrationGfx.arc(
        this.benchCenterX,
        this.benchCenterY,
        baseR + 8,
        arcAngle + Math.PI,
        arcAngle + Math.PI + 0.9
      );
      this.calibrationGfx.strokePath();
      this.scanLineGfx.clear();
      if (this.scanProgress >= 0) {
        this.scanProgress += dtSec * 1.35;
        if (this.scanProgress >= 1) {
          this.scanProgress = -1;
        } else {
          const span = 210 * this.artifactBaseScale;
          const y = import_phaser.default.Math.Linear(
            this.benchCenterY - span,
            this.benchCenterY + span,
            this.scanProgress
          );
          this.scanLineGfx.lineStyle(3, 3531474, 0.92);
          this.scanLineGfx.lineBetween(
            this.benchCenterX - span,
            y,
            this.benchCenterX + span,
            y
          );
          this.scanLineGfx.fillStyle(3531474, 0.14);
          this.scanLineGfx.fillRect(this.benchCenterX - span, y - 14, span * 2, 28);
        }
      }
      if (this.magnifierEnabled && this.pointerInBench) {
        const loupeR = Math.min(72, Math.max(50, this.scale.width * 0.065));
        const zoomFactor = 2.15;
        const dx = this.pointerX - this.benchCenterX;
        const dy = this.pointerY - this.benchCenterY;
        this.loupeMaskGfx.clear();
        this.loupeMaskGfx.fillStyle(16777215, 1);
        this.loupeMaskGfx.fillCircle(this.pointerX, this.pointerY, loupeR);
        this.loupeZoomSprite.setVisible(true).setScale(this.artifactBaseScale * zoomFactor).setPosition(
          this.pointerX - dx * zoomFactor,
          this.pointerY - dy * zoomFactor
        );
        this.loupeRingGfx.clear().setVisible(true);
        this.loupeRingGfx.lineStyle(4, 13148245, 0.95);
        this.loupeRingGfx.strokeCircle(this.pointerX, this.pointerY, loupeR);
        this.loupeRingGfx.lineStyle(1.5, 3531474, 0.75);
        this.loupeRingGfx.strokeCircle(this.pointerX, this.pointerY, loupeR - 5);
        this.loupeRingGfx.lineBetween(
          this.pointerX - 10,
          this.pointerY,
          this.pointerX + 10,
          this.pointerY
        );
        this.loupeRingGfx.lineBetween(
          this.pointerX,
          this.pointerY - 10,
          this.pointerX,
          this.pointerY + 10
        );
      } else {
        this.loupeZoomSprite.setVisible(false);
        this.loupeRingGfx.setVisible(false);
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dtSec);
    }
  };

  // src/ui/WorkstationUI.ts
  var WorkstationUI = class {
    root;
    cb;
    showFormulaModal = false;
    showForgeryReasonPicker = false;
    scopeCanvas = null;
    scopeAnimPhase = 0;
    latestSnapshot = null;
    lastStructureKey = "";
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
    }
    resetTransientState() {
      this.showForgeryReasonPicker = false;
    }
    render(snap) {
      this.latestSnapshot = snap;
      const structureKey = [
        snap.screen,
        snap.artifactIndex,
        snap.activeTab,
        snap.progress.spectrometerLocked,
        snap.progress.mathStep,
        snap.progress.pigmentScanned,
        snap.progress.submittedVerdict ?? "none",
        this.showFormulaModal,
        this.showForgeryReasonPicker,
        snap.magnifierActive,
        snap.muted,
        snap.mathHint
      ].join("|");
      if (structureKey !== this.lastStructureKey) {
        this.lastStructureKey = structureKey;
        this.rebuildDOM(snap);
      } else {
        this.updateLiveReadouts(snap);
      }
    }
    tickOscilloscope(dtSec) {
      this.scopeAnimPhase += dtSec * 3.2;
      if (this.latestSnapshot && this.latestSnapshot.screen === "playing" && this.latestSnapshot.activeTab === "spectrometer" && this.scopeCanvas) {
        this.drawOscilloscope(this.scopeCanvas, this.latestSnapshot);
      }
    }
    formatClock(seconds) {
      const s = Math.max(0, Math.ceil(seconds));
      const mm = Math.floor(s / 60);
      const ss = s % 60;
      return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    }
    getResonance01(snap) {
      const diff = Math.abs(
        snap.progress.sliderValue - snap.artifact.targetSliderValue
      );
      return Math.max(0, 1 - diff / 26);
    }
    updateLiveReadouts(snap) {
      const timerEl = this.root.querySelector("[data-timer-val]");
      if (timerEl) {
        timerEl.textContent = this.formatClock(snap.timeRemaining);
        timerEl.className = "hud-val" + (snap.timeRemaining <= 20 ? " timer-crit" : snap.timeRemaining <= 60 ? " timer-warn" : "");
      }
      const resValEl = this.root.querySelector("[data-res-val]");
      const lockBtn = this.root.querySelector("[data-lock-btn]");
      if (resValEl) {
        const resPct = Math.round(this.getResonance01(snap) * 100);
        resValEl.textContent = snap.progress.spectrometerLocked ? `LOCKED \u2022 ${snap.artifact.c14Percent.toFixed(1)}% C-14` : `Signal Match: ${resPct}%`;
      }
      if (lockBtn && !snap.progress.spectrometerLocked) {
        const diff = Math.abs(
          snap.progress.sliderValue - snap.artifact.targetSliderValue
        );
        const canLock = diff <= 3;
        lockBtn.disabled = !canLock;
        lockBtn.textContent = canLock ? "LOCK C-14 READING" : "ALIGN CYAN WAVE TO AMBER SIGNAL";
      }
    }
    rebuildDOM(snap) {
      this.scopeCanvas = null;
      if (snap.screen === "title") {
        this.root.innerHTML = `
        <div class="title-screen">
          <div class="title-card">
            <div class="title-eyebrow">Silk Road Museum Authentication Unit</div>
            <h1 class="title-heading">Relic Forensics Lab</h1>
            <p class="title-subtitle">
              Authenticate suspected ancient Silk Road manuscripts and bronze relics before the museum audit deadline. Measure Carbon-14 decay, solve logarithmic dates, and expose modern synthetic forgeries.
            </p>
            <div class="title-pillars">
              <div class="pillar-chip">
                <span class="p-num">STEP 01</span>
                <span class="p-label">C-14 Spectrometer</span>
              </div>
              <div class="pillar-chip">
                <span class="p-num">STEP 02</span>
                <span class="p-label">Log Decay Cards</span>
              </div>
              <div class="pillar-chip">
                <span class="p-num">STEP 03</span>
                <span class="p-label">Pigment &amp; Era</span>
              </div>
            </div>
            <button type="button" class="primary-cta" id="btn-start-audit">Begin Audit Batch</button>
            ${snap.bestPrestige > 0 ? `<div class="title-best">Best Audit Prestige: ${snap.bestPrestige} (${getPrestigeRank(snap.bestPrestige)})</div>` : ""}
          </div>
        </div>
      `;
        this.root.querySelector("#btn-start-audit")?.addEventListener("click", () => this.cb.onStartAudit());
        return;
      }
      if (snap.screen === "gameover") {
        const correctCount = snap.records.filter((r) => r.correct).length;
        const total = snap.totalArtifacts;
        const accuracy = total > 0 ? Math.round(correctCount / total * 100) : 0;
        const rank2 = getPrestigeRank(snap.prestige);
        const timedOut = snap.timeRemaining <= 0 && snap.records.length < total;
        const rowsHtml = snap.records.map(
          (r) => `
          <div class="audit-row">
            <div>
              <strong style="color:var(--parchment)">${r.title}</strong>
              <div style="font-size:11px;font-family:var(--font-mono);color:var(--parchment-muted)">
                ${r.claimedDynasty} \u2022 ${r.expectedVerdict.toUpperCase()}${r.expectedReason === "date_mismatch" ? " (Date Mismatch)" : r.expectedReason === "synthetic_pigment" ? " (Synthetic Pigment)" : ""}
              </div>
            </div>
            <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${r.correct ? "var(--emerald)" : "var(--crimson)"}">${r.correct ? "VERIFIED" : "MISSED"} (${r.prestigeDelta >= 0 ? "+" : ""}${r.prestigeDelta})</span>
          </div>
        `
        ).join("");
        this.root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="title-eyebrow" style="text-align:center">${timedOut ? "Audit Funding Deadline Reached" : "Museum Audit Batch Complete"}</div>
            <h2 class="title-heading" style="font-size:30px;text-align:center;margin-bottom:6px">${rank2}</h2>
            <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:10px">
              <div class="hud-pill"><span class="hud-label">Prestige</span><span class="hud-val" style="color:var(--cyan)">${snap.prestige}/100</span></div>
              <div class="hud-pill"><span class="hud-label">Accuracy</span><span class="hud-val" style="color:var(--emerald)">${correctCount}/${total} (${accuracy}%)</span></div>
              <div class="hud-pill"><span class="hud-label">Score</span><span class="hud-val" style="color:var(--amber)">${snap.score}</span></div>
            </div>
            <div class="audit-summary-list">${rowsHtml || '<div class="audit-row">No artifacts stamped before deadline.</div>'}</div>
            <div style="text-align:center">
              <button type="button" class="primary-cta" id="btn-replay-audit">Audit New Batch</button>
            </div>
          </div>
        </div>
      `;
        this.root.querySelector("#btn-replay-audit")?.addEventListener("click", () => this.cb.onStartAudit());
        return;
      }
      const art = snap.artifact;
      const prog = snap.progress;
      const claimedDynasty = getDynastyById(art.claimedDynastyId);
      const rank = getPrestigeRank(snap.prestige);
      const timerClass = snap.timeRemaining <= 20 ? " timer-crit" : snap.timeRemaining <= 60 ? " timer-warn" : "";
      const tabContentHtml = snap.activeTab === "spectrometer" ? this.renderSpectrometerTab(snap) : snap.activeTab === "math" ? this.renderMathTab(snap) : this.renderPigmentTimelineTab(snap);
      const verdictFooterHtml = this.renderVerdictFooter(snap);
      const formulaModalHtml = this.showFormulaModal ? this.renderFormulaModal() : "";
      this.root.innerHTML = `
      <div class="top-hud">
        <div class="hud-group interactive">
          <div class="hud-pill">
            <span class="hud-label">Queue</span>
            <span class="hud-val">${snap.artifactIndex + 1} / ${snap.totalArtifacts}</span>
          </div>
          <div class="hud-pill">
            <span class="hud-label">Audit</span>
            <span class="hud-val${timerClass}" data-timer-val>${this.formatClock(snap.timeRemaining)}</span>
          </div>
          <div class="hud-pill">
            <span class="hud-label">Prestige</span>
            <div class="prestige-bar-wrap"><div class="prestige-bar-fill" style="width:${snap.prestige}%"></div></div>
            <span class="hud-val" style="color:var(--cyan)">${snap.prestige}</span>
            <span class="hud-label" style="color:var(--amber)">${rank}</span>
          </div>
        </div>
        <div class="hud-group interactive">
          <button type="button" class="icon-btn ${this.showFormulaModal ? "active" : ""}" id="btn-formula" title="Formula Reference">? Formula</button>
          <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">${snap.muted ? "Muted" : "Audio On"}</button>
        </div>
      </div>

      <div class="workspace-grid">
        <div class="bench-column">
          <div class="artifact-dossier interactive">
            <div class="dossier-top">
              <span class="dossier-cat">CATALOG ${art.catalogNo}</span>
              <span class="dossier-dynasty-badge">Claimed: ${claimedDynasty.name}</span>
            </div>
            <h2 class="dossier-title">${art.title}</h2>
            <p class="dossier-meta">${art.material} \u2014 ${art.provenanceNote}</p>
          </div>

          <div class="bench-bottom-controls interactive">
            <button type="button" class="icon-btn ${snap.magnifierActive ? "active" : ""}" id="btn-magnifier">
              ${snap.magnifierActive ? "Loupe: ON" : "Magnify Relic"}
            </button>
            <div class="bench-chip">
              C-14: <strong>${prog.spectrometerLocked ? `${art.c14Percent.toFixed(1)}%` : "Pending"}</strong>
            </div>
            <div class="bench-chip">
              Date: <strong>${prog.computedCalendarYear !== null ? formatCalendarYear(prog.computedCalendarYear) : "Unsolved"}</strong>
            </div>
          </div>
        </div>

        <aside class="workstation-panel interactive">
          <div class="step-tabs">
            <button type="button" class="step-tab ${snap.activeTab === "spectrometer" ? "active" : ""} ${prog.spectrometerLocked ? "done" : ""}" data-tab="spectrometer">
              <span class="done-dot"></span>1. C-14
            </button>
            <button type="button" class="step-tab ${snap.activeTab === "math" ? "active" : ""} ${prog.mathStep >= 4 ? "done" : ""}" data-tab="math">
              <span class="done-dot"></span>2. Math
            </button>
            <button type="button" class="step-tab ${snap.activeTab === "pigment" ? "active" : ""} ${prog.pigmentScanned ? "done" : ""}" data-tab="pigment">
              <span class="done-dot"></span>3. Era &amp; Dye
            </button>
          </div>

          <div class="tab-body">${tabContentHtml}</div>
          <div class="verdict-footer">${verdictFooterHtml}</div>
        </aside>
      </div>
      ${formulaModalHtml}
    `;
      this.bindPlayingEvents(snap);
      if (snap.activeTab === "spectrometer") {
        this.scopeCanvas = this.root.querySelector("#spec-scope-canvas");
        if (this.scopeCanvas) {
          this.drawOscilloscope(this.scopeCanvas, snap);
        }
      }
    }
    renderSpectrometerTab(snap) {
      const prog = snap.progress;
      const resPct = Math.round(this.getResonance01(snap) * 100);
      const canLock = Math.abs(prog.sliderValue - snap.artifact.targetSliderValue) <= 3;
      return `
      <div class="scope-canvas-wrap">
        <canvas id="spec-scope-canvas" width="420" height="138"></canvas>
        <div class="scope-legend">
          <span style="color:var(--amber)">\u25CF Sample C-14 Decay</span>
          <span style="color:var(--cyan)">\u25CF Tunable Beam</span>
        </div>
      </div>

      <div class="scope-readout-row">
        <span class="hud-label">Spectrometer</span>
        <span class="hud-val" style="color:${prog.spectrometerLocked ? "var(--emerald)" : "var(--cyan)"}" data-res-val>
          ${prog.spectrometerLocked ? `LOCKED \u2022 ${snap.artifact.c14Percent.toFixed(1)}% C-14` : `Signal Match: ${resPct}%`}
        </span>
      </div>

      <div class="slider-controls">
        <button type="button" class="nudge-btn" id="btn-nudge-minus" ${prog.spectrometerLocked ? "disabled" : ""}>\u2212</button>
        <input
          type="range"
          min="5"
          max="95"
          step="1"
          value="${prog.sliderValue}"
          class="spec-slider"
          id="spec-slider-input"
          ${prog.spectrometerLocked ? "disabled" : ""}
        />
        <button type="button" class="nudge-btn" id="btn-nudge-plus" ${prog.spectrometerLocked ? "disabled" : ""}>+</button>
      </div>

      ${prog.spectrometerLocked ? `<button type="button" class="lock-btn locked" id="btn-goto-math">C-14 = ${snap.artifact.c14Percent.toFixed(1)}% MEASURED \u2192 SOLVE LOG DATE</button>` : `<button type="button" class="lock-btn" id="btn-lock-spec" data-lock-btn ${canLock ? "" : "disabled"}>${canLock ? "LOCK C-14 READING" : "ALIGN CYAN WAVE TO AMBER SIGNAL"}</button>`}
    `;
    }
    renderMathTab(snap) {
      const prog = snap.progress;
      const art = snap.artifact;
      if (!prog.spectrometerLocked) {
        return `
        <div class="math-formula-strip" style="text-align:center;padding:18px 12px">
          <div style="color:var(--amber);font-weight:700;margin-bottom:6px">C-14 Reading Required First</div>
          <div style="font-size:12px;color:var(--parchment-muted);margin-bottom:12px">
            Align the spectrometer beam on Step 1 to measure the sample\u2019s remaining Carbon-14 percentage (N / N\u2080).
          </div>
          <button type="button" class="lock-btn" id="btn-back-spec">Open C-14 Spectrometer</button>
        </div>
      `;
      }
      const ratio = (art.c14Percent / 100).toFixed(3);
      const lnVal = Math.log(art.c14Percent / 100).toFixed(3);
      const ageBP = computeRadiocarbonAgeBP(art.c14Percent);
      const calYear = computeCalendarYear(art.c14Percent);
      const pills = [
        { label: "1. N/N\u2080", val: prog.mathStep > 0 ? ratio : "\u2014" },
        { label: "2. ln()", val: prog.mathStep > 1 ? lnVal : "\u2014" },
        { label: "3. Age BP", val: prog.mathStep > 2 ? `${ageBP}` : "\u2014" },
        {
          label: "4. Year",
          val: prog.mathStep > 3 ? formatCalendarYear(calYear) : "\u2014"
        }
      ];
      const pillsHtml = pills.map((p, i) => {
        const cls = i < prog.mathStep ? "done" : i === prog.mathStep ? "current" : "";
        return `<div class="math-slot-pill ${cls}"><div>${p.label}</div><strong>${p.val}</strong></div>`;
      }).join("");
      if (prog.mathStep >= 4) {
        return `
        <div class="math-slots-progress">${pillsHtml}</div>
        <div class="math-solved-box">
          <div class="hud-label" style="color:var(--emerald)">Radiocarbon Calendar Date Solved</div>
          <div class="math-solved-year">${formatCalendarYear(calYear)}</div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--parchment-muted);margin-bottom:10px">
            t = \u22125,730 \xD7 ln(${ratio}) \xF7 ln(2) = ${ageBP.toLocaleString()} yr BP
          </div>
          <button type="button" class="lock-btn locked" id="btn-goto-pigment">Cross-Check Pigment &amp; Timeline \u2192</button>
        </div>
      `;
      }
      const stepData = buildMathStepChoices(art, prog.mathStep);
      const cardsHtml = stepData.choices.map(
        (c, idx) => `
        <button type="button" class="math-card-btn" data-math-choice="${idx}">
          ${c.label}
        </button>
      `
      ).join("");
      return `
      <div class="math-slots-progress">${pillsHtml}</div>
      <div class="math-formula-strip">
        <div>t = \u22125,730 \xD7 ln(N / N\u2080) \xF7 ln(2) &nbsp;|&nbsp; N / N\u2080 = <span class="eq-highlight">${art.c14Percent.toFixed(1)}%</span></div>
        <div style="margin-top:4px;color:var(--amber)">Active Slot: <span class="eq-highlight">${stepData.equationSlot}</span></div>
      </div>
      <p class="math-prompt">${stepData.prompt}</p>
      <div class="math-cards-grid">${cardsHtml}</div>
      ${snap.mathHint ? `<div class="math-hint-box">${snap.mathHint}</div>` : ""}
    `;
    }
    renderPigmentTimelineTab(snap) {
      const art = snap.artifact;
      const prog = snap.progress;
      const claimed = getDynastyById(art.claimedDynastyId);
      const pigmentHtml = prog.pigmentScanned ? `
        <div class="pigment-card">
          <div class="pigment-header">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="pigment-swatch" style="background:${art.pigment.swatchHex}"></span>
              <div>
                <strong style="font-size:15px;color:var(--parchment)">${art.pigment.name}</strong>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--parchment-muted)">${art.pigment.formula}</div>
              </div>
            </div>
            <span class="pigment-badge ${art.pigment.isSynthetic ? "synthetic" : "natural"}">
              ${art.pigment.isSynthetic ? "SYNTHETIC" : "HISTORICAL"}
            </span>
          </div>
          <div style="font-size:13px;color:var(--parchment);line-height:1.35;margin-bottom:4px">${art.pigment.eraNote}</div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--cyan)">
            Peaks: ${art.pigment.spectralPeaksNm.join("nm, ")}nm \u2022 ${art.pigment.microDescription}
          </div>
        </div>
      ` : `
        <div class="pigment-card" style="text-align:center">
          <div style="font-size:13px;color:var(--parchment-muted);margin-bottom:8px">
            Run micro-Raman laser spectroscopy on the artifact\u2019s pigment and patina sample.
          </div>
          <button type="button" class="lock-btn" id="btn-scan-pigment">RUN PIGMENT SPECTRUM SCAN</button>
        </div>
      `;
      const minY = -300;
      const maxY = 1950;
      const toPct = (y) => Math.max(0, Math.min(100, (y - minY) / (maxY - minY) * 100));
      const barsHtml = SILK_ROAD_DYNASTIES.map((d, idx) => {
        const left = toPct(d.startYear);
        const right = toPct(d.endYear);
        const top = 16 + idx % 4 * 18;
        const isClaimed = d.id === art.claimedDynastyId;
        return `
        <div
          class="dynasty-bar ${isClaimed ? "claimed" : ""}"
          style="left:${left}%;width:${Math.max(6, right - left)}%;top:${top}px;background:${d.color}"
          title="${d.name}: ${formatDynastySpan(d)}"
        >${d.name.replace(" Dynasty", "").replace(" Empire", "").replace(" Era", "")}</div>
      `;
      }).join("");
      let pinHtml = "";
      let matchSummary = `<span style="color:var(--parchment-muted)">Solve Step 2 Log Math to plot the C-14 date pin.</span>`;
      if (prog.computedCalendarYear !== null) {
        const pinLeft = toPct(prog.computedCalendarYear);
        const matchesClaim = isYearInDynasty(
          prog.computedCalendarYear,
          art.claimedDynastyId
        );
        pinHtml = `
        <div class="timeline-pin" style="left:${pinLeft}%">
          <div class="timeline-pin-label">${formatCalendarYear(prog.computedCalendarYear)}</div>
        </div>
      `;
        matchSummary = matchesClaim ? `<span style="color:var(--emerald);font-weight:700">\u2713 Date (${formatCalendarYear(prog.computedCalendarYear)}) matches ${claimed.name} (${formatDynastySpan(claimed)})</span>` : `<span style="color:#ff8080;font-weight:700">\u2715 Date Mismatch! ${formatCalendarYear(prog.computedCalendarYear)} falls outside ${claimed.name} (${formatDynastySpan(claimed)})</span>`;
      }
      return `
      ${pigmentHtml}
      <div class="timeline-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="hud-label">Silk Road Dynasty Timeline</span>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--amber)">Claimed: ${claimed.name} (${formatDynastySpan(claimed)})</span>
        </div>
        <div class="timeline-track">
          ${barsHtml}
          ${pinHtml}
        </div>
        <div class="timeline-axis">
          <span>300 BCE</span>
          <span>250 CE</span>
          <span>800 CE</span>
          <span>1350 CE</span>
          <span>1950 CE</span>
        </div>
        <div style="font-size:12px;margin-top:6px;line-height:1.35">${matchSummary}</div>
      </div>
    `;
    }
    renderVerdictFooter(snap) {
      if (snap.lastVerdictResult) {
        const r = snap.lastVerdictResult;
        const isLast = snap.artifactIndex >= snap.totalArtifacts - 1;
        return `
        <div class="result-banner ${r.correct ? "ok" : "bad"}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-family:var(--font-mono);font-size:13px;color:${r.correct ? "var(--emerald)" : "#ff8e8e"}">${r.correct ? "AUTHENTICATION ACCURATE" : "AUDIT ERROR"} (${r.prestigeDelta >= 0 ? "+" : ""}${r.prestigeDelta} Prestige)</strong>
          </div>
          <div style="font-size:12.5px;line-height:1.35;color:var(--parchment)">${r.note}</div>
          <button type="button" class="primary-cta" style="padding:9px 18px;font-size:15px;min-height:42px;width:100%" id="btn-next-artifact">
            ${isLast ? "View Final Audit Review" : "Inspect Next Artifact \u2192"}
          </button>
        </div>
      `;
      }
      if (this.showForgeryReasonPicker) {
        return `
        <div class="reason-picker">
          <div class="reason-picker-label">Select Primary Forgery Evidence:</div>
          <div class="reason-btn-row">
            <button type="button" class="reason-btn" id="btn-reason-date">Date Mismatch</button>
            <button type="button" class="reason-btn" id="btn-reason-pigment">Synthetic Pigment</button>
          </div>
          <button type="button" style="background:none;border:none;color:var(--parchment-muted);font-family:var(--font-mono);font-size:11px;cursor:pointer;padding:2px" id="btn-reason-cancel">Cancel</button>
        </div>
      `;
      }
      const art = snap.artifact;
      const prog = snap.progress;
      const claimed = getDynastyById(art.claimedDynastyId);
      const dateStatus = prog.computedCalendarYear === null ? { text: "Unsolved", color: "var(--parchment-muted)" } : isYearInDynasty(prog.computedCalendarYear, art.claimedDynastyId) ? {
        text: `${formatCalendarYear(prog.computedCalendarYear)} \u2713`,
        color: "var(--emerald)"
      } : {
        text: `${formatCalendarYear(prog.computedCalendarYear)} \u2715`,
        color: "#ff8e8e"
      };
      const pigmentStatus = !prog.pigmentScanned ? { text: "Unscanned", color: "var(--parchment-muted)" } : art.pigment.isSynthetic ? { text: `${art.pigment.name} \u2715`, color: "#ff8e8e" } : { text: `${art.pigment.name} \u2713`, color: "var(--emerald)" };
      const evidenceSummaryHtml = `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:2px">
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">C-14 Ratio</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${prog.spectrometerLocked ? "var(--cyan)" : "var(--parchment-muted)"}">${prog.spectrometerLocked ? `${art.c14Percent.toFixed(1)}%` : "Pending"}</div>
        </div>
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">Vs ${claimed.name.split(" ")[0]}</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${dateStatus.color}">${dateStatus.text}</div>
        </div>
        <div style="background:rgba(16,24,34,0.85);border:1px solid rgba(200,160,85,0.22);border-radius:6px;padding:5px 7px">
          <div style="font-family:var(--font-mono);font-size:9px;color:var(--parchment-muted);text-transform:uppercase">Pigment</div>
          <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${pigmentStatus.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${pigmentStatus.text}</div>
        </div>
      </div>
    `;
      return `
      ${evidenceSummaryHtml}
      <div class="verdict-btn-row">
        <button type="button" class="verdict-btn authentic" id="btn-stamp-authentic">STAMP AUTHENTIC</button>
        <button type="button" class="verdict-btn forgery" id="btn-stamp-forgery">STAMP FORGERY</button>
      </div>
    `;
    }
    renderFormulaModal() {
      return `
      <div class="modal-backdrop" id="formula-modal-bg">
        <div class="modal-card" style="max-width:460px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h3 style="margin:0;font-size:22px;color:var(--brass-bright)">Forensic Field Guide</h3>
            <button type="button" class="icon-btn" id="btn-close-formula">Close</button>
          </div>
          <div class="math-formula-strip" style="margin-bottom:12px">
            <div><strong style="color:var(--cyan)">Carbon-14 Half-Life:</strong> T\xBD = 5,730 years</div>
            <div style="margin-top:6px"><strong style="color:var(--cyan)">Decay Formula:</strong> t = \u22125,730 \xD7 ln(N / N\u2080) \xF7 ln(2)</div>
            <div style="margin-top:6px"><strong style="color:var(--amber)">Constants:</strong> ln(2) \u2248 0.693 &nbsp;|&nbsp; \u22125,730 / ln(2) \u2248 \u22128,267</div>
            <div style="margin-top:6px"><strong style="color:var(--emerald)">Calendar Date:</strong> Year = 1950 \u2212 t (negative = BCE)</div>
          </div>
          <p style="font-size:14px;line-height:1.45;color:var(--parchment-muted);margin:0">
            <strong>Watch for clever forgeries:</strong> Some forgers paint modern synthetic pigments (such as <em>Prussian Blue</em>, 1706 CE, or <em>Cadmium Yellow</em>, 1817 CE) onto genuinely ancient blank parchment! Always check <strong>both</strong> the C-14 timeline date and the pigment spectrum before stamping.
          </p>
        </div>
      </div>
    `;
    }
    bindPlayingEvents(snap) {
      this.root.querySelector("#btn-formula")?.addEventListener("click", () => {
        this.showFormulaModal = !this.showFormulaModal;
        this.render(snap);
      });
      this.root.querySelector("#btn-close-formula")?.addEventListener("click", () => {
        this.showFormulaModal = false;
        this.render(snap);
      });
      this.root.querySelector("#formula-modal-bg")?.addEventListener("click", (e) => {
        if (e.target.id === "formula-modal-bg") {
          this.showFormulaModal = false;
          this.render(snap);
        }
      });
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => this.cb.onToggleMute());
      this.root.querySelector("#btn-magnifier")?.addEventListener("click", () => this.cb.onToggleMagnifier());
      this.root.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.tab;
          this.cb.onSelectTab(tab);
        });
      });
      const slider = this.root.querySelector("#spec-slider-input");
      slider?.addEventListener("input", () => {
        this.cb.onSliderChange(Number(slider.value));
      });
      this.root.querySelector("#btn-nudge-minus")?.addEventListener("click", () => {
        this.cb.onSliderChange(Math.max(5, snap.progress.sliderValue - 1));
      });
      this.root.querySelector("#btn-nudge-plus")?.addEventListener("click", () => {
        this.cb.onSliderChange(Math.min(95, snap.progress.sliderValue + 1));
      });
      this.root.querySelector("#btn-lock-spec")?.addEventListener("click", () => this.cb.onLockSpectrometer());
      this.root.querySelector("#btn-goto-math")?.addEventListener("click", () => this.cb.onSelectTab("math"));
      this.root.querySelector("#btn-back-spec")?.addEventListener("click", () => this.cb.onSelectTab("spectrometer"));
      if (snap.activeTab === "math" && snap.progress.spectrometerLocked && snap.progress.mathStep < 4) {
        const stepData = buildMathStepChoices(
          snap.artifact,
          snap.progress.mathStep
        );
        this.root.querySelectorAll("[data-math-choice]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.mathChoice);
            const choice = stepData.choices[idx];
            if (!choice) return;
            if (!choice.isCorrect) {
              btn.classList.add("wrong");
              setTimeout(() => btn.classList.remove("wrong"), 350);
            }
            this.cb.onSelectMathChoice(choice.isCorrect, choice.hint);
          });
        });
      }
      this.root.querySelector("#btn-goto-pigment")?.addEventListener("click", () => this.cb.onSelectTab("pigment"));
      this.root.querySelector("#btn-scan-pigment")?.addEventListener("click", () => this.cb.onScanPigment());
      this.root.querySelector("#btn-stamp-authentic")?.addEventListener("click", () => this.cb.onSubmitVerdict("authentic"));
      this.root.querySelector("#btn-stamp-forgery")?.addEventListener("click", () => {
        this.showForgeryReasonPicker = true;
        this.render(snap);
      });
      this.root.querySelector("#btn-reason-date")?.addEventListener("click", () => {
        this.showForgeryReasonPicker = false;
        this.cb.onSubmitVerdict("forgery", "date_mismatch");
      });
      this.root.querySelector("#btn-reason-pigment")?.addEventListener("click", () => {
        this.showForgeryReasonPicker = false;
        this.cb.onSubmitVerdict("forgery", "synthetic_pigment");
      });
      this.root.querySelector("#btn-reason-cancel")?.addEventListener("click", () => {
        this.showForgeryReasonPicker = false;
        this.render(snap);
      });
      this.root.querySelector("#btn-next-artifact")?.addEventListener("click", () => this.cb.onNextArtifact());
    }
    drawOscilloscope(canvas, snap) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(53, 226, 210, 0.1)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 35) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const art = snap.artifact;
      const targetNorm = art.targetSliderValue / 100;
      const playerNorm = snap.progress.sliderValue / 100;
      const res = this.getResonance01(snap);
      const drawDecayWave = (norm, strokeStyle, glowColor, lineWidth) => {
        ctx.save();
        ctx.strokeStyle = strokeStyle;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 8;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        const decayK = 0.8 + norm * 2.2;
        const freq = art.waveFreq + (norm - targetNorm) * 6.5;
        for (let x = 0; x <= w; x += 3) {
          const u = x / w;
          const env = Math.exp(-decayK * u * 1.15);
          const carrier = Math.sin(
            u * Math.PI * 2 * freq + art.wavePhase + this.scopeAnimPhase
          );
          const y = h * 0.84 - env * (h * 0.56) + carrier * env * 14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawDecayWave(targetNorm, "#f4a83b", "#f4a83b", 2.2);
      const beamColor = snap.progress.spectrometerLocked ? "#3fd28a" : res > 0.88 ? "#7efcf0" : "#35e2d2";
      drawDecayWave(playerNorm, beamColor, beamColor, 2.5);
    }
  };

  // src/main.ts
  var AUDIT_DURATION_SEC = 360;
  var SAVE_KEY = "relic_forensics_lab_best";
  var RelicForensicsApp = class {
    phaserGame;
    labScene;
    ui;
    audio;
    screen = "title";
    paused = false;
    timeRemaining = AUDIT_DURATION_SEC;
    prestige = 50;
    score = 0;
    bestPrestige = 0;
    lives = 3;
    batch = [...ARTIFACT_CATALOG];
    artifactIndex = 0;
    activeTab = "spectrometer";
    magnifierActive = false;
    mathHint = "";
    records = [];
    lastVerdictResult = null;
    progress = this.createFreshProgress();
    rafId = 0;
    lastFrameMs = 0;
    constructor() {
      this.audio = new LabAudio();
      void this.audio.preload();
      void this.hydrateBestScore();
      this.boot();
    }
    async hydrateBestScore() {
      const saved = await loadState(SAVE_KEY, {
        bestPrestige: 0
      });
      this.bestPrestige = saved?.bestPrestige ?? 0;
      this.renderUI();
    }
    createFreshProgress() {
      return {
        spectrometerLocked: false,
        sliderValue: 50,
        mathStep: 0,
        mathMistakes: 0,
        pigmentScanned: false,
        computedAgeBP: null,
        computedCalendarYear: null,
        submittedVerdict: null,
        submittedReason: null,
        isCorrect: null
      };
    }
    boot() {
      const overlayEl = document.getElementById("ui-overlay");
      if (!overlayEl) throw new Error("Missing #ui-overlay");
      this.labScene = new LabScene();
      this.labScene.setOnReady(() => {
        this.labScene.setArtifact(this.getCurrentArtifact());
        this.renderUI();
      });
      this.ui = new WorkstationUI(overlayEl, {
        onStartAudit: () => this.startAudit(),
        onSelectTab: (tab) => this.selectTab(tab),
        onSliderChange: (val) => this.setSlider(val),
        onLockSpectrometer: () => this.lockSpectrometer(),
        onSelectMathChoice: (ok, hint) => this.handleMathChoice(ok, hint),
        onScanPigment: () => this.scanPigment(),
        onSubmitVerdict: (verdict, reason) => this.submitVerdict(verdict, reason),
        onNextArtifact: () => this.nextArtifact(),
        onToggleMagnifier: () => this.toggleMagnifier(),
        onToggleMute: () => this.toggleMute()
      });
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "phaser-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0d131a",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        scene: [this.labScene]
      };
      this.phaserGame = new import_phaser2.default.Game(config);
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing" || this.paused) return;
        if (e.key === "1") this.selectTab("spectrometer");
        else if (e.key === "2") this.selectTab("math");
        else if (e.key === "3") this.selectTab("pigment");
        else if (e.key === "m" || e.key === "M") this.toggleMagnifier();
        else if (this.activeTab === "spectrometer" && !this.progress.spectrometerLocked) {
          if (e.key === "ArrowLeft" || e.key === "a") {
            this.setSlider(Math.max(5, this.progress.sliderValue - 1));
          } else if (e.key === "ArrowRight" || e.key === "d") {
            this.setSlider(Math.min(95, this.progress.sliderValue + 1));
          } else if (e.key === "Enter" || e.key === " ") {
            this.lockSpectrometer();
          }
        }
      });
      this.exposeWindowGame();
      this.renderUI();
      this.lastFrameMs = performance.now();
      const tick = (now) => {
        const dtSec = Math.min(0.1, Math.max(0, (now - this.lastFrameMs) / 1e3));
        this.lastFrameMs = now;
        this.step(dtSec);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    getCurrentArtifact() {
      return this.batch[this.artifactIndex] ?? ARTIFACT_CATALOG[0];
    }
    startAudit() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      this.paused = false;
      this.timeRemaining = AUDIT_DURATION_SEC;
      this.prestige = 50;
      this.score = 0;
      this.lives = 3;
      this.artifactIndex = 0;
      this.records = [];
      this.lastVerdictResult = null;
      this.activeTab = "spectrometer";
      this.mathHint = "";
      this.magnifierActive = false;
      this.batch = [...ARTIFACT_CATALOG];
      this.progress = this.createFreshProgress();
      this.ui.resetTransientState();
      this.labScene.setMagnifier(false);
      this.labScene.setArtifact(this.getCurrentArtifact());
      this.syncHandleState();
      this.renderUI();
    }
    selectTab(tab) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.activeTab = tab;
      this.syncHandleState();
      this.renderUI();
    }
    setSlider(val) {
      if (this.screen !== "playing" || this.progress.spectrometerLocked) return;
      this.audio.unlockAndStartBgm();
      const clamped = Math.max(5, Math.min(95, Math.round(val)));
      this.progress.sliderValue = clamped;
      const art = this.getCurrentArtifact();
      const diff = Math.abs(clamped - art.targetSliderValue);
      const closeness = Math.max(0, 1 - diff / 26);
      this.audio.playSliderTick(closeness);
      this.labScene.setSpectrometerState(closeness, false);
      this.syncHandleState();
      this.renderUI();
    }
    lockSpectrometer() {
      if (this.screen !== "playing" || this.progress.spectrometerLocked) return;
      const art = this.getCurrentArtifact();
      const diff = Math.abs(this.progress.sliderValue - art.targetSliderValue);
      if (diff > 3) {
        this.audio.playErrorBuzz();
        return;
      }
      this.progress.sliderValue = art.targetSliderValue;
      this.progress.spectrometerLocked = true;
      this.score += 50;
      this.audio.playSpecLock();
      this.labScene.setSpectrometerState(1, true);
      this.syncHandleState();
      this.renderUI();
    }
    handleMathChoice(isCorrect, hint) {
      if (this.screen !== "playing" || !this.progress.spectrometerLocked || this.progress.mathStep >= 4) {
        return;
      }
      this.audio.unlockAndStartBgm();
      if (isCorrect) {
        this.progress.mathStep += 1;
        this.mathHint = "";
        this.score += 40;
        if (this.progress.mathStep >= 4) {
          const art = this.getCurrentArtifact();
          this.progress.computedAgeBP = computeRadiocarbonAgeBP(art.c14Percent);
          this.progress.computedCalendarYear = computeCalendarYear(art.c14Percent);
          this.audio.playFormulaSolved();
        } else {
          this.audio.playCardSnap();
        }
      } else {
        this.progress.mathMistakes += 1;
        this.mathHint = hint;
        this.audio.playErrorBuzz();
      }
      this.syncHandleState();
      this.renderUI();
    }
    scanPigment() {
      if (this.screen !== "playing" || this.progress.pigmentScanned) return;
      this.audio.unlockAndStartBgm();
      this.progress.pigmentScanned = true;
      this.score += 40;
      this.audio.playPigmentScan();
      this.labScene.triggerPigmentScan();
      this.syncHandleState();
      this.renderUI();
    }
    submitVerdict(verdict, reason) {
      if (this.screen !== "playing" || this.progress.submittedVerdict !== null) {
        return;
      }
      this.audio.unlockAndStartBgm();
      const art = this.getCurrentArtifact();
      const expected = art.verdict;
      const expectedReason = art.forgeryReason;
      let isCorrect = false;
      if (verdict === "authentic" && expected === "authentic") {
        isCorrect = true;
      } else if (verdict === "forgery" && expected === "forgery" && (!reason || reason === expectedReason)) {
        isCorrect = true;
      }
      const prestigeDelta = isCorrect ? 10 : -14;
      this.prestige = Math.max(0, Math.min(100, this.prestige + prestigeDelta));
      if (isCorrect) {
        this.score += 150;
      } else {
        this.lives = Math.max(0, this.lives - 1);
      }
      this.progress.submittedVerdict = verdict;
      this.progress.submittedReason = reason ?? null;
      this.progress.isCorrect = isCorrect;
      this.records.push({
        artifactId: art.id,
        title: art.title,
        claimedDynasty: getDynastyById(art.claimedDynastyId).name,
        expectedVerdict: expected,
        expectedReason,
        playerVerdict: verdict,
        playerReason: reason ?? null,
        correct: isCorrect,
        prestigeDelta
      });
      this.lastVerdictResult = {
        correct: isCorrect,
        prestigeDelta,
        note: art.curatorNote
      };
      this.audio.playStampThud();
      this.audio.playVerdictResult(isCorrect);
      this.labScene.showVerdictStamp(verdict);
      this.syncHandleState();
      this.renderUI();
    }
    nextArtifact() {
      this.audio.playClick();
      if (this.artifactIndex >= this.batch.length - 1) {
        this.finishAudit();
        return;
      }
      this.artifactIndex += 1;
      this.activeTab = "spectrometer";
      this.mathHint = "";
      this.lastVerdictResult = null;
      this.progress = this.createFreshProgress();
      this.ui.resetTransientState();
      this.labScene.setArtifact(this.getCurrentArtifact());
      this.syncHandleState();
      this.renderUI();
    }
    finishAudit() {
      this.screen = "gameover";
      if (this.prestige > this.bestPrestige) {
        this.bestPrestige = this.prestige;
        void saveState(SAVE_KEY, { bestPrestige: this.bestPrestige });
      }
      this.syncHandleState();
      this.renderUI();
    }
    toggleMagnifier() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.magnifierActive = !this.magnifierActive;
      this.labScene.setMagnifier(this.magnifierActive);
      this.syncHandleState();
      this.renderUI();
    }
    toggleMute() {
      this.audio.toggleMute();
      this.renderUI();
    }
    step(dtSec) {
      if (this.paused) return;
      this.ui.tickOscilloscope(dtSec);
      if (this.screen === "playing" && !this.lastVerdictResult) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dtSec);
        this.syncHandleState();
        this.ui.render(this.buildSnapshot());
        if (this.timeRemaining <= 0) {
          this.finishAudit();
        }
      }
    }
    buildSnapshot() {
      return {
        screen: this.screen,
        timeRemaining: this.timeRemaining,
        prestige: this.prestige,
        score: this.score,
        bestPrestige: this.bestPrestige,
        artifactIndex: this.artifactIndex,
        totalArtifacts: this.batch.length,
        artifact: this.getCurrentArtifact(),
        progress: this.progress,
        activeTab: this.activeTab,
        magnifierActive: this.magnifierActive,
        muted: this.audio.isMuted(),
        mathHint: this.mathHint,
        records: this.records,
        lastVerdictResult: this.lastVerdictResult
      };
    }
    renderUI() {
      this.ui.render(this.buildSnapshot());
    }
    syncHandleState() {
      if (!window.game) return;
      const rank = getPrestigeRank(this.prestige);
      window.game.state = {
        screen: this.screen,
        score: this.score,
        prestige: this.prestige,
        prestigeRank: rank,
        lives: this.lives,
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        artifactIndex: this.artifactIndex,
        totalArtifacts: this.batch.length,
        currentArtifactId: this.getCurrentArtifact()?.id ?? null,
        activeTab: this.activeTab,
        spectrometerLocked: this.progress.spectrometerLocked,
        mathStep: this.progress.mathStep,
        pigmentScanned: this.progress.pigmentScanned,
        correctCount: this.records.filter((r) => r.correct).length,
        completedCount: this.records.length,
        player: {
          rank,
          prestige: this.prestige,
          magnifierActive: this.magnifierActive
        }
      };
    }
    exposeWindowGame() {
      const handle = {
        state: {
          screen: this.screen,
          score: this.score,
          prestige: this.prestige,
          prestigeRank: getPrestigeRank(this.prestige),
          lives: this.lives,
          timeRemaining: this.timeRemaining,
          artifactIndex: this.artifactIndex,
          totalArtifacts: this.batch.length,
          currentArtifactId: this.getCurrentArtifact()?.id ?? null,
          activeTab: this.activeTab,
          spectrometerLocked: this.progress.spectrometerLocked,
          mathStep: this.progress.mathStep,
          pigmentScanned: this.progress.pigmentScanned,
          correctCount: 0,
          completedCount: 0,
          player: {
            rank: getPrestigeRank(this.prestige),
            prestige: this.prestige,
            magnifierActive: this.magnifierActive
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
            this.labScene?.stepSimulation(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startAudit: () => this.startAudit(),
        setSlider: (val) => this.setSlider(val),
        scanPigment: () => this.scanPigment(),
        submitVerdict: (verdict, reason) => this.submitVerdict(verdict, reason)
      };
      window.game = handle;
      this.syncHandleState();
    }
  };
  async function init() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    new RelicForensicsApp();
  }
  void init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVBYTlRsUS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc2Z4LnRzIiwgIi4uL3NyYy9kYXRhL2FydGlmYWN0cy50cyIsICIuLi9zcmMvc2NlbmVzL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy91aS9Xb3Jrc3RhdGlvblVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8vc2Z4JztcbmltcG9ydCB7XG4gIEFSVElGQUNUX0NBVEFMT0csXG4gIGNvbXB1dGVDYWxlbmRhclllYXIsXG4gIGNvbXB1dGVSYWRpb2NhcmJvbkFnZUJQLFxuICBnZXREeW5hc3R5QnlJZCxcbiAgZ2V0UHJlc3RpZ2VSYW5rLFxufSBmcm9tICcuL2RhdGEvYXJ0aWZhY3RzJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHR5cGUge1xuICBBcnRpZmFjdENhc2UsXG4gIEFydGlmYWN0UHJvZ3Jlc3MsXG4gIEF1ZGl0UmVjb3JkLFxuICBGb3JnZXJ5UmVhc29uLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU2NyZWVuLFxuICBWZXJkaWN0VHlwZSxcbiAgV29ya3N0YXRpb25UYWIsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgV29ya3N0YXRpb25VSSwgdHlwZSBVSVNuYXBzaG90IH0gZnJvbSAnLi91aS9Xb3Jrc3RhdGlvblVJJztcblxuY29uc3QgQVVESVRfRFVSQVRJT05fU0VDID0gMzYwOyAvLyA2LW1pbnV0ZSBhdWRpdCBkZWFkbGluZSBmb3IgNiBhcnRpZmFjdHNcbmNvbnN0IFNBVkVfS0VZID0gJ3JlbGljX2ZvcmVuc2ljc19sYWJfYmVzdCc7XG5cbmNsYXNzIFJlbGljRm9yZW5zaWNzQXBwIHtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgbGFiU2NlbmUhOiBMYWJTY2VuZTtcbiAgcHJpdmF0ZSB1aSE6IFdvcmtzdGF0aW9uVUk7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gQVVESVRfRFVSQVRJT05fU0VDO1xuICBwcml2YXRlIHByZXN0aWdlID0gNTA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RQcmVzdGlnZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuXG4gIHByaXZhdGUgYmF0Y2g6IEFydGlmYWN0Q2FzZVtdID0gWy4uLkFSVElGQUNUX0NBVEFMT0ddO1xuICBwcml2YXRlIGFydGlmYWN0SW5kZXggPSAwO1xuICBwcml2YXRlIGFjdGl2ZVRhYjogV29ya3N0YXRpb25UYWIgPSAnc3BlY3Ryb21ldGVyJztcbiAgcHJpdmF0ZSBtYWduaWZpZXJBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtYXRoSGludCA9ICcnO1xuICBwcml2YXRlIHJlY29yZHM6IEF1ZGl0UmVjb3JkW10gPSBbXTtcbiAgcHJpdmF0ZSBsYXN0VmVyZGljdFJlc3VsdDoge1xuICAgIGNvcnJlY3Q6IGJvb2xlYW47XG4gICAgcHJlc3RpZ2VEZWx0YTogbnVtYmVyO1xuICAgIG5vdGU6IHN0cmluZztcbiAgfSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcHJvZ3Jlc3M6IEFydGlmYWN0UHJvZ3Jlc3MgPSB0aGlzLmNyZWF0ZUZyZXNoUHJvZ3Jlc3MoKTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlQmVzdFNjb3JlKCk7XG4gICAgdGhpcy5ib290KCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVCZXN0U2NvcmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8eyBiZXN0UHJlc3RpZ2U6IG51bWJlciB9PihTQVZFX0tFWSwge1xuICAgICAgYmVzdFByZXN0aWdlOiAwLFxuICAgIH0pO1xuICAgIHRoaXMuYmVzdFByZXN0aWdlID0gc2F2ZWQ/LmJlc3RQcmVzdGlnZSA/PyAwO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRnJlc2hQcm9ncmVzcygpOiBBcnRpZmFjdFByb2dyZXNzIHtcbiAgICByZXR1cm4ge1xuICAgICAgc3BlY3Ryb21ldGVyTG9ja2VkOiBmYWxzZSxcbiAgICAgIHNsaWRlclZhbHVlOiA1MCxcbiAgICAgIG1hdGhTdGVwOiAwLFxuICAgICAgbWF0aE1pc3Rha2VzOiAwLFxuICAgICAgcGlnbWVudFNjYW5uZWQ6IGZhbHNlLFxuICAgICAgY29tcHV0ZWRBZ2VCUDogbnVsbCxcbiAgICAgIGNvbXB1dGVkQ2FsZW5kYXJZZWFyOiBudWxsLFxuICAgICAgc3VibWl0dGVkVmVyZGljdDogbnVsbCxcbiAgICAgIHN1Ym1pdHRlZFJlYXNvbjogbnVsbCxcbiAgICAgIGlzQ29ycmVjdDogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBib290KCk6IHZvaWQge1xuICAgIGNvbnN0IG92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1vdmVybGF5Jyk7XG4gICAgaWYgKCFvdmVybGF5RWwpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjdWktb3ZlcmxheScpO1xuXG4gICAgdGhpcy5sYWJTY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuICAgIHRoaXMubGFiU2NlbmUuc2V0T25SZWFkeSgoKSA9PiB7XG4gICAgICB0aGlzLmxhYlNjZW5lLnNldEFydGlmYWN0KHRoaXMuZ2V0Q3VycmVudEFydGlmYWN0KCkpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy51aSA9IG5ldyBXb3Jrc3RhdGlvblVJKG92ZXJsYXlFbCwge1xuICAgICAgb25TdGFydEF1ZGl0OiAoKSA9PiB0aGlzLnN0YXJ0QXVkaXQoKSxcbiAgICAgIG9uU2VsZWN0VGFiOiAodGFiKSA9PiB0aGlzLnNlbGVjdFRhYih0YWIpLFxuICAgICAgb25TbGlkZXJDaGFuZ2U6ICh2YWwpID0+IHRoaXMuc2V0U2xpZGVyKHZhbCksXG4gICAgICBvbkxvY2tTcGVjdHJvbWV0ZXI6ICgpID0+IHRoaXMubG9ja1NwZWN0cm9tZXRlcigpLFxuICAgICAgb25TZWxlY3RNYXRoQ2hvaWNlOiAob2ssIGhpbnQpID0+IHRoaXMuaGFuZGxlTWF0aENob2ljZShvaywgaGludCksXG4gICAgICBvblNjYW5QaWdtZW50OiAoKSA9PiB0aGlzLnNjYW5QaWdtZW50KCksXG4gICAgICBvblN1Ym1pdFZlcmRpY3Q6ICh2ZXJkaWN0LCByZWFzb24pID0+IHRoaXMuc3VibWl0VmVyZGljdCh2ZXJkaWN0LCByZWFzb24pLFxuICAgICAgb25OZXh0QXJ0aWZhY3Q6ICgpID0+IHRoaXMubmV4dEFydGlmYWN0KCksXG4gICAgICBvblRvZ2dsZU1hZ25pZmllcjogKCkgPT4gdGhpcy50b2dnbGVNYWduaWZpZXIoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgfSk7XG5cbiAgICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGQxMzFhJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5sYWJTY2VuZV0sXG4gICAgfTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBmYXN0IGRlc2t0b3AgcGxheVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5zZWxlY3RUYWIoJ3NwZWN0cm9tZXRlcicpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcyJykgdGhpcy5zZWxlY3RUYWIoJ21hdGgnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc2VsZWN0VGFiKCdwaWdtZW50Jyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHRoaXMudG9nZ2xlTWFnbmlmaWVyKCk7XG4gICAgICBlbHNlIGlmIChcbiAgICAgICAgdGhpcy5hY3RpdmVUYWIgPT09ICdzcGVjdHJvbWV0ZXInICYmXG4gICAgICAgICF0aGlzLnByb2dyZXNzLnNwZWN0cm9tZXRlckxvY2tlZFxuICAgICAgKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJykge1xuICAgICAgICAgIHRoaXMuc2V0U2xpZGVyKE1hdGgubWF4KDUsIHRoaXMucHJvZ3Jlc3Muc2xpZGVyVmFsdWUgLSAxKSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnKSB7XG4gICAgICAgICAgdGhpcy5zZXRTbGlkZXIoTWF0aC5taW4oOTUsIHRoaXMucHJvZ3Jlc3Muc2xpZGVyVmFsdWUgKyAxKSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIHRoaXMubG9ja1NwZWN0cm9tZXRlcigpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmV4cG9zZVdpbmRvd0dhbWUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3c7XG4gICAgICB0aGlzLnN0ZXAoZHRTZWMpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRBcnRpZmFjdCgpOiBBcnRpZmFjdENhc2Uge1xuICAgIHJldHVybiB0aGlzLmJhdGNoW3RoaXMuYXJ0aWZhY3RJbmRleF0gPz8gQVJUSUZBQ1RfQ0FUQUxPR1swXTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEF1ZGl0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBBVURJVF9EVVJBVElPTl9TRUM7XG4gICAgdGhpcy5wcmVzdGlnZSA9IDUwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuYXJ0aWZhY3RJbmRleCA9IDA7XG4gICAgdGhpcy5yZWNvcmRzID0gW107XG4gICAgdGhpcy5sYXN0VmVyZGljdFJlc3VsdCA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSAnc3BlY3Ryb21ldGVyJztcbiAgICB0aGlzLm1hdGhIaW50ID0gJyc7XG4gICAgdGhpcy5tYWduaWZpZXJBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmJhdGNoID0gWy4uLkFSVElGQUNUX0NBVEFMT0ddO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSB0aGlzLmNyZWF0ZUZyZXNoUHJvZ3Jlc3MoKTtcblxuICAgIHRoaXMudWkucmVzZXRUcmFuc2llbnRTdGF0ZSgpO1xuICAgIHRoaXMubGFiU2NlbmUuc2V0TWFnbmlmaWVyKGZhbHNlKTtcbiAgICB0aGlzLmxhYlNjZW5lLnNldEFydGlmYWN0KHRoaXMuZ2V0Q3VycmVudEFydGlmYWN0KCkpO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RUYWIodGFiOiBXb3Jrc3RhdGlvblRhYik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuYWN0aXZlVGFiID0gdGFiO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHNldFNsaWRlcih2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCg1LCBNYXRoLm1pbig5NSwgTWF0aC5yb3VuZCh2YWwpKSk7XG4gICAgdGhpcy5wcm9ncmVzcy5zbGlkZXJWYWx1ZSA9IGNsYW1wZWQ7XG5cbiAgICBjb25zdCBhcnQgPSB0aGlzLmdldEN1cnJlbnRBcnRpZmFjdCgpO1xuICAgIGNvbnN0IGRpZmYgPSBNYXRoLmFicyhjbGFtcGVkIC0gYXJ0LnRhcmdldFNsaWRlclZhbHVlKTtcbiAgICBjb25zdCBjbG9zZW5lc3MgPSBNYXRoLm1heCgwLCAxIC0gZGlmZiAvIDI2KTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNsaWRlclRpY2soY2xvc2VuZXNzKTtcbiAgICB0aGlzLmxhYlNjZW5lLnNldFNwZWN0cm9tZXRlclN0YXRlKGNsb3NlbmVzcywgZmFsc2UpO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2NrU3BlY3Ryb21ldGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkKSByZXR1cm47XG4gICAgY29uc3QgYXJ0ID0gdGhpcy5nZXRDdXJyZW50QXJ0aWZhY3QoKTtcbiAgICBjb25zdCBkaWZmID0gTWF0aC5hYnModGhpcy5wcm9ncmVzcy5zbGlkZXJWYWx1ZSAtIGFydC50YXJnZXRTbGlkZXJWYWx1ZSk7XG4gICAgaWYgKGRpZmYgPiAzKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvckJ1enooKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnByb2dyZXNzLnNsaWRlclZhbHVlID0gYXJ0LnRhcmdldFNsaWRlclZhbHVlO1xuICAgIHRoaXMucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgIHRoaXMuYXVkaW8ucGxheVNwZWNMb2NrKCk7XG4gICAgdGhpcy5sYWJTY2VuZS5zZXRTcGVjdHJvbWV0ZXJTdGF0ZSgxLCB0cnVlKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTWF0aENob2ljZShpc0NvcnJlY3Q6IGJvb2xlYW4sIGhpbnQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHxcbiAgICAgICF0aGlzLnByb2dyZXNzLnNwZWN0cm9tZXRlckxvY2tlZCB8fFxuICAgICAgdGhpcy5wcm9ncmVzcy5tYXRoU3RlcCA+PSA0XG4gICAgKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MubWF0aFN0ZXAgKz0gMTtcbiAgICAgIHRoaXMubWF0aEhpbnQgPSAnJztcbiAgICAgIHRoaXMuc2NvcmUgKz0gNDA7XG5cbiAgICAgIGlmICh0aGlzLnByb2dyZXNzLm1hdGhTdGVwID49IDQpIHtcbiAgICAgICAgY29uc3QgYXJ0ID0gdGhpcy5nZXRDdXJyZW50QXJ0aWZhY3QoKTtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy5jb21wdXRlZEFnZUJQID0gY29tcHV0ZVJhZGlvY2FyYm9uQWdlQlAoYXJ0LmMxNFBlcmNlbnQpO1xuICAgICAgICB0aGlzLnByb2dyZXNzLmNvbXB1dGVkQ2FsZW5kYXJZZWFyID0gY29tcHV0ZUNhbGVuZGFyWWVhcihhcnQuYzE0UGVyY2VudCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUZvcm11bGFTb2x2ZWQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRTbmFwKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MubWF0aE1pc3Rha2VzICs9IDE7XG4gICAgICB0aGlzLm1hdGhIaW50ID0gaGludDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVycm9yQnV6eigpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHNjYW5QaWdtZW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucHJvZ3Jlc3MucGlnbWVudFNjYW5uZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5wcm9ncmVzcy5waWdtZW50U2Nhbm5lZCA9IHRydWU7XG4gICAgdGhpcy5zY29yZSArPSA0MDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaWdtZW50U2NhbigpO1xuICAgIHRoaXMubGFiU2NlbmUudHJpZ2dlclBpZ21lbnRTY2FuKCk7XG4gICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0VmVyZGljdCh2ZXJkaWN0OiBWZXJkaWN0VHlwZSwgcmVhc29uPzogRm9yZ2VyeVJlYXNvbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucHJvZ3Jlc3Muc3VibWl0dGVkVmVyZGljdCAhPT0gbnVsbCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBhcnQgPSB0aGlzLmdldEN1cnJlbnRBcnRpZmFjdCgpO1xuICAgIGNvbnN0IGV4cGVjdGVkID0gYXJ0LnZlcmRpY3Q7XG4gICAgY29uc3QgZXhwZWN0ZWRSZWFzb24gPSBhcnQuZm9yZ2VyeVJlYXNvbjtcblxuICAgIGxldCBpc0NvcnJlY3QgPSBmYWxzZTtcbiAgICBpZiAodmVyZGljdCA9PT0gJ2F1dGhlbnRpYycgJiYgZXhwZWN0ZWQgPT09ICdhdXRoZW50aWMnKSB7XG4gICAgICBpc0NvcnJlY3QgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAoXG4gICAgICB2ZXJkaWN0ID09PSAnZm9yZ2VyeScgJiZcbiAgICAgIGV4cGVjdGVkID09PSAnZm9yZ2VyeScgJiZcbiAgICAgICghcmVhc29uIHx8IHJlYXNvbiA9PT0gZXhwZWN0ZWRSZWFzb24pXG4gICAgKSB7XG4gICAgICBpc0NvcnJlY3QgPSB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IHByZXN0aWdlRGVsdGEgPSBpc0NvcnJlY3QgPyAxMCA6IC0xNDtcbiAgICB0aGlzLnByZXN0aWdlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnByZXN0aWdlICsgcHJlc3RpZ2VEZWx0YSkpO1xuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIH1cblxuICAgIHRoaXMucHJvZ3Jlc3Muc3VibWl0dGVkVmVyZGljdCA9IHZlcmRpY3Q7XG4gICAgdGhpcy5wcm9ncmVzcy5zdWJtaXR0ZWRSZWFzb24gPSByZWFzb24gPz8gbnVsbDtcbiAgICB0aGlzLnByb2dyZXNzLmlzQ29ycmVjdCA9IGlzQ29ycmVjdDtcblxuICAgIHRoaXMucmVjb3Jkcy5wdXNoKHtcbiAgICAgIGFydGlmYWN0SWQ6IGFydC5pZCxcbiAgICAgIHRpdGxlOiBhcnQudGl0bGUsXG4gICAgICBjbGFpbWVkRHluYXN0eTogZ2V0RHluYXN0eUJ5SWQoYXJ0LmNsYWltZWREeW5hc3R5SWQpLm5hbWUsXG4gICAgICBleHBlY3RlZFZlcmRpY3Q6IGV4cGVjdGVkLFxuICAgICAgZXhwZWN0ZWRSZWFzb24sXG4gICAgICBwbGF5ZXJWZXJkaWN0OiB2ZXJkaWN0LFxuICAgICAgcGxheWVyUmVhc29uOiByZWFzb24gPz8gbnVsbCxcbiAgICAgIGNvcnJlY3Q6IGlzQ29ycmVjdCxcbiAgICAgIHByZXN0aWdlRGVsdGEsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxhc3RWZXJkaWN0UmVzdWx0ID0ge1xuICAgICAgY29ycmVjdDogaXNDb3JyZWN0LFxuICAgICAgcHJlc3RpZ2VEZWx0YSxcbiAgICAgIG5vdGU6IGFydC5jdXJhdG9yTm90ZSxcbiAgICB9O1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U3RhbXBUaHVkKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VmVyZGljdFJlc3VsdChpc0NvcnJlY3QpO1xuICAgIHRoaXMubGFiU2NlbmUuc2hvd1ZlcmRpY3RTdGFtcCh2ZXJkaWN0KTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbmV4dEFydGlmYWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKHRoaXMuYXJ0aWZhY3RJbmRleCA+PSB0aGlzLmJhdGNoLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuZmluaXNoQXVkaXQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmFydGlmYWN0SW5kZXggKz0gMTtcbiAgICB0aGlzLmFjdGl2ZVRhYiA9ICdzcGVjdHJvbWV0ZXInO1xuICAgIHRoaXMubWF0aEhpbnQgPSAnJztcbiAgICB0aGlzLmxhc3RWZXJkaWN0UmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLnByb2dyZXNzID0gdGhpcy5jcmVhdGVGcmVzaFByb2dyZXNzKCk7XG4gICAgdGhpcy51aS5yZXNldFRyYW5zaWVudFN0YXRlKCk7XG4gICAgdGhpcy5sYWJTY2VuZS5zZXRBcnRpZmFjdCh0aGlzLmdldEN1cnJlbnRBcnRpZmFjdCgpKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoQXVkaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIGlmICh0aGlzLnByZXN0aWdlID4gdGhpcy5iZXN0UHJlc3RpZ2UpIHtcbiAgICAgIHRoaXMuYmVzdFByZXN0aWdlID0gdGhpcy5wcmVzdGlnZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB7IGJlc3RQcmVzdGlnZTogdGhpcy5iZXN0UHJlc3RpZ2UgfSk7XG4gICAgfVxuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNYWduaWZpZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5tYWduaWZpZXJBY3RpdmUgPSAhdGhpcy5tYWduaWZpZXJBY3RpdmU7XG4gICAgdGhpcy5sYWJTY2VuZS5zZXRNYWduaWZpZXIodGhpcy5tYWduaWZpZXJBY3RpdmUpO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIHRoaXMudWkudGlja09zY2lsbG9zY29wZShkdFNlYyk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5sYXN0VmVyZGljdFJlc3VsdCkge1xuICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gZHRTZWMpO1xuICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIHRoaXMudWkucmVuZGVyKHRoaXMuYnVpbGRTbmFwc2hvdCgpKTtcblxuICAgICAgaWYgKHRoaXMudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmluaXNoQXVkaXQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU25hcHNob3QoKTogVUlTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICB0aW1lUmVtYWluaW5nOiB0aGlzLnRpbWVSZW1haW5pbmcsXG4gICAgICBwcmVzdGlnZTogdGhpcy5wcmVzdGlnZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFByZXN0aWdlOiB0aGlzLmJlc3RQcmVzdGlnZSxcbiAgICAgIGFydGlmYWN0SW5kZXg6IHRoaXMuYXJ0aWZhY3RJbmRleCxcbiAgICAgIHRvdGFsQXJ0aWZhY3RzOiB0aGlzLmJhdGNoLmxlbmd0aCxcbiAgICAgIGFydGlmYWN0OiB0aGlzLmdldEN1cnJlbnRBcnRpZmFjdCgpLFxuICAgICAgcHJvZ3Jlc3M6IHRoaXMucHJvZ3Jlc3MsXG4gICAgICBhY3RpdmVUYWI6IHRoaXMuYWN0aXZlVGFiLFxuICAgICAgbWFnbmlmaWVyQWN0aXZlOiB0aGlzLm1hZ25pZmllckFjdGl2ZSxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIG1hdGhIaW50OiB0aGlzLm1hdGhIaW50LFxuICAgICAgcmVjb3JkczogdGhpcy5yZWNvcmRzLFxuICAgICAgbGFzdFZlcmRpY3RSZXN1bHQ6IHRoaXMubGFzdFZlcmRpY3RSZXN1bHQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVUkoKTogdm9pZCB7XG4gICAgdGhpcy51aS5yZW5kZXIodGhpcy5idWlsZFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSGFuZGxlU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIGNvbnN0IHJhbmsgPSBnZXRQcmVzdGlnZVJhbmsodGhpcy5wcmVzdGlnZSk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBwcmVzdGlnZTogdGhpcy5wcmVzdGlnZSxcbiAgICAgIHByZXN0aWdlUmFuazogcmFuayxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgdGltZVJlbWFpbmluZzogTnVtYmVyKHRoaXMudGltZVJlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgIGFydGlmYWN0SW5kZXg6IHRoaXMuYXJ0aWZhY3RJbmRleCxcbiAgICAgIHRvdGFsQXJ0aWZhY3RzOiB0aGlzLmJhdGNoLmxlbmd0aCxcbiAgICAgIGN1cnJlbnRBcnRpZmFjdElkOiB0aGlzLmdldEN1cnJlbnRBcnRpZmFjdCgpPy5pZCA/PyBudWxsLFxuICAgICAgYWN0aXZlVGFiOiB0aGlzLmFjdGl2ZVRhYixcbiAgICAgIHNwZWN0cm9tZXRlckxvY2tlZDogdGhpcy5wcm9ncmVzcy5zcGVjdHJvbWV0ZXJMb2NrZWQsXG4gICAgICBtYXRoU3RlcDogdGhpcy5wcm9ncmVzcy5tYXRoU3RlcCxcbiAgICAgIHBpZ21lbnRTY2FubmVkOiB0aGlzLnByb2dyZXNzLnBpZ21lbnRTY2FubmVkLFxuICAgICAgY29ycmVjdENvdW50OiB0aGlzLnJlY29yZHMuZmlsdGVyKChyKSA9PiByLmNvcnJlY3QpLmxlbmd0aCxcbiAgICAgIGNvbXBsZXRlZENvdW50OiB0aGlzLnJlY29yZHMubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbmssXG4gICAgICAgIHByZXN0aWdlOiB0aGlzLnByZXN0aWdlLFxuICAgICAgICBtYWduaWZpZXJBY3RpdmU6IHRoaXMubWFnbmlmaWVyQWN0aXZlLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICBwcmVzdGlnZTogdGhpcy5wcmVzdGlnZSxcbiAgICAgICAgcHJlc3RpZ2VSYW5rOiBnZXRQcmVzdGlnZVJhbmsodGhpcy5wcmVzdGlnZSksXG4gICAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiB0aGlzLnRpbWVSZW1haW5pbmcsXG4gICAgICAgIGFydGlmYWN0SW5kZXg6IHRoaXMuYXJ0aWZhY3RJbmRleCxcbiAgICAgICAgdG90YWxBcnRpZmFjdHM6IHRoaXMuYmF0Y2gubGVuZ3RoLFxuICAgICAgICBjdXJyZW50QXJ0aWZhY3RJZDogdGhpcy5nZXRDdXJyZW50QXJ0aWZhY3QoKT8uaWQgPz8gbnVsbCxcbiAgICAgICAgYWN0aXZlVGFiOiB0aGlzLmFjdGl2ZVRhYixcbiAgICAgICAgc3BlY3Ryb21ldGVyTG9ja2VkOiB0aGlzLnByb2dyZXNzLnNwZWN0cm9tZXRlckxvY2tlZCxcbiAgICAgICAgbWF0aFN0ZXA6IHRoaXMucHJvZ3Jlc3MubWF0aFN0ZXAsXG4gICAgICAgIHBpZ21lbnRTY2FubmVkOiB0aGlzLnByb2dyZXNzLnBpZ21lbnRTY2FubmVkLFxuICAgICAgICBjb3JyZWN0Q291bnQ6IDAsXG4gICAgICAgIGNvbXBsZXRlZENvdW50OiAwLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICByYW5rOiBnZXRQcmVzdGlnZVJhbmsodGhpcy5wcmVzdGlnZSksXG4gICAgICAgICAgcHJlc3RpZ2U6IHRoaXMucHJlc3RpZ2UsXG4gICAgICAgICAgbWFnbmlmaWVyQWN0aXZlOiB0aGlzLm1hZ25pZmllckFjdGl2ZSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICAgICAgdGhpcy5sYWJTY2VuZT8uc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0QXVkaXQ6ICgpID0+IHRoaXMuc3RhcnRBdWRpdCgpLFxuICAgICAgc2V0U2xpZGVyOiAodmFsOiBudW1iZXIpID0+IHRoaXMuc2V0U2xpZGVyKHZhbCksXG4gICAgICBzY2FuUGlnbWVudDogKCkgPT4gdGhpcy5zY2FuUGlnbWVudCgpLFxuICAgICAgc3VibWl0VmVyZGljdDogKHZlcmRpY3Q6IFZlcmRpY3RUeXBlLCByZWFzb24/OiBGb3JnZXJ5UmVhc29uKSA9PlxuICAgICAgICB0aGlzLnN1Ym1pdFZlcmRpY3QodmVyZGljdCwgcmVhc29uKSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cbiAgbmV3IFJlbGljRm9yZW5zaWNzQXBwKCk7XG59XG5cbnZvaWQgaW5pdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHVibGljIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3JlbGljX2ZvcmVuc2ljc19sYWJfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkKSByZXR1cm47XG4gICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xhYl9hbWJpZW5jZS5tcDMnLFxuICAgIH0pO1xuICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHgoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdm9pZCBjdHgucmVzdW1lKCk7XG4gICAgfVxuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICBwdWJsaWMgcGxheVNsaWRlclRpY2soY2xvc2VuZXNzMDE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vd01zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0VGlja1RpbWUgPCA0MikgcmV0dXJuO1xuICAgIHRoaXMubGFzdFRpY2tUaW1lID0gbm93TXM7XG5cbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBjb25zdCBmcmVxID0gMzIwICsgY2xvc2VuZXNzMDEgKiA1NjA7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZnJlcSAqIDAuNzIsIHQgKyAwLjAyNSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOCwgdCk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjAyOCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQodCk7XG4gICAgb3NjLnN0b3AodCArIDAuMDMyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3BlY0xvY2soKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHN0YXJ0ID0gdCArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgc3RhcnQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAwLjI4KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDYXJkU25hcCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBDcmlzcCBtZWNoYW5pY2FsIGNhcmQgY2xpY2sgKyBoYXJtb25pYyBwaW5nXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDY0MCwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDkyMCwgdCArIDAuMDcpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE1LCB0KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTEpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC4xMik7XG4gIH1cblxuICBwdWJsaWMgcGxheUZvcm11bGFTb2x2ZWQoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3QgY2hvcmQgPSBbNDQwLCA1NTQuMzcsIDY1OS4yNSwgODgwXTtcbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCBzdCA9IHQgKyBpICogMC4wNjtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3QpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNSwgc3QgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdCArIDAuNDIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChzdCk7XG4gICAgICBvc2Muc3RvcChzdCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaWdtZW50U2NhbigpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDIwLCB0KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTkwMCwgdCArIDAuNDUpO1xuICAgIGZpbHRlci5RLnZhbHVlID0gNTtcblxuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwLCB0KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDM0MCwgdCArIDAuNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNSk7XG5cbiAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC41Mik7XG4gIH1cblxuICBwdWJsaWMgcGxheVN0YW1wVGh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBMb3cgd29vZHkgdGh1ZFxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDUsIHQpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MiwgdCArIDAuMTQpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjM4LCB0KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTgpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC4yKTtcblxuICAgIC8vIFBhcGVyIHNuYXAgbm9pc2UgYnVyc3RcbiAgICBjb25zdCBidWZTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMDYpO1xuICAgIGNvbnN0IGJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWYuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZTaXplOyBpKyspIHtcbiAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqICgxIC0gaSAvIGJ1ZlNpemUpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWY7XG4gICAgY29uc3QgbkZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBuRmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgbkZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxMjAwO1xuICAgIGNvbnN0IG5HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBuR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIHQpO1xuICAgIG5HYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMDYpO1xuICAgIG5vaXNlLmNvbm5lY3QobkZpbHRlcik7XG4gICAgbkZpbHRlci5jb25uZWN0KG5HYWluKTtcbiAgICBuR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgbm9pc2Uuc3RhcnQodCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVZlcmRpY3RSZXN1bHQoY29ycmVjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZSArIDAuMTI7XG5cbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgWzUyMy4yNSwgNjU5LjI1LCAxMDQ2LjVdLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgICBjb25zdCBzdCA9IHQgKyBpICogMC4wNztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBzdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdCArIDAuMzUpO1xuICAgICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICAgIG9zYy5zdGFydChzdCk7XG4gICAgICAgIG9zYy5zdG9wKHN0ICsgMC4zOCk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgWzIyMCwgMTc0LjYxXS5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA2NTA7XG4gICAgICAgIGNvbnN0IHN0ID0gdCArIGkgKiAwLjExO1xuICAgICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHN0KTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTYsIHN0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHN0ICsgMC4yMik7XG4gICAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgICAgb3NjLnN0YXJ0KHN0KTtcbiAgICAgICAgb3NjLnN0b3Aoc3QgKyAwLjI1KTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXJyb3JCdXp6KCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc3F1YXJlJztcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDUwMDtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE2MCwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxMjUsIHQgKyAwLjE0KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMywgdCk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE2KTtcbiAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC4xOCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg3NjAsIHQpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0ODAsIHQgKyAwLjAzNSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDksIHQpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4wNCk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjA0NSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEFydGlmYWN0Q2FzZSwgRHluYXN0eUluZm8sIE1hdGhTdGVwQ2hvaWNlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQzE0X0hBTEZfTElGRSA9IDU3MzA7XG5leHBvcnQgY29uc3QgQlBfUkVGRVJFTkNFX1lFQVIgPSAxOTUwOyAvLyBTdGFuZGFyZCByYWRpb2NhcmJvbiBQcmVzZW50ICgxOTUwIENFKVxuXG5leHBvcnQgY29uc3QgU0lMS19ST0FEX0RZTkFTVElFUzogRHluYXN0eUluZm9bXSA9IFtcbiAge1xuICAgIGlkOiAnaGFuJyxcbiAgICBuYW1lOiAnSGFuIER5bmFzdHknLFxuICAgIHN0YXJ0WWVhcjogLTIwMixcbiAgICBlbmRZZWFyOiAyMjAsXG4gICAgY29sb3I6ICcjZDg5YjQ4JyxcbiAgICByZWdpb246ICdDaGFuZ1x1MjAxOWFuICYgSGV4aSBDb3JyaWRvcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2t1c2hhbicsXG4gICAgbmFtZTogJ0t1c2hhbiBFbXBpcmUnLFxuICAgIHN0YXJ0WWVhcjogMzAsXG4gICAgZW5kWWVhcjogMzc1LFxuICAgIGNvbG9yOiAnI2M5NmY1MycsXG4gICAgcmVnaW9uOiAnQmFjdHJpYSAmIEdhbmRoYXJhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc29nZGlhbicsXG4gICAgbmFtZTogJ1NvZ2RpYW4gRXJhJyxcbiAgICBzdGFydFllYXI6IDQwMCxcbiAgICBlbmRZZWFyOiA3NTAsXG4gICAgY29sb3I6ICcjNmI5YWM0JyxcbiAgICByZWdpb246ICdTYW1hcmthbmQgJiBUcmFuc294aWFuYScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RhbmcnLFxuICAgIG5hbWU6ICdUYW5nIER5bmFzdHknLFxuICAgIHN0YXJ0WWVhcjogNjE4LFxuICAgIGVuZFllYXI6IDkwNyxcbiAgICBjb2xvcjogJyM0ZWI4OWInLFxuICAgIHJlZ2lvbjogJ0R1bmh1YW5nICYgVGFyaW0gQmFzaW4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzb25nJyxcbiAgICBuYW1lOiAnU29uZyBEeW5hc3R5JyxcbiAgICBzdGFydFllYXI6IDk2MCxcbiAgICBlbmRZZWFyOiAxMjc5LFxuICAgIGNvbG9yOiAnIzliN2VjOCcsXG4gICAgcmVnaW9uOiAnS2FpZmVuZyAmIE1hcml0aW1lIFNpbGsgUm9hZCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RHluYXN0eUJ5SWQoaWQ6IHN0cmluZyk6IER5bmFzdHlJbmZvIHtcbiAgcmV0dXJuIChcbiAgICBTSUxLX1JPQURfRFlOQVNUSUVTLmZpbmQoKGQpID0+IGQuaWQgPT09IGlkKSA/PyBTSUxLX1JPQURfRFlOQVNUSUVTWzBdXG4gICk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDYWxlbmRhclllYXIoeWVhcjogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQoeWVhcik7XG4gIGlmIChyb3VuZGVkIDwgMCkge1xuICAgIHJldHVybiBgJHtNYXRoLmFicyhyb3VuZGVkKX0gQkNFYDtcbiAgfVxuICBpZiAocm91bmRlZCA9PT0gMCkge1xuICAgIHJldHVybiAnMSBCQ0UnO1xuICB9XG4gIHJldHVybiBgJHtyb3VuZGVkfSBDRWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXREeW5hc3R5U3BhbihkOiBEeW5hc3R5SW5mbyk6IHN0cmluZyB7XG4gIHJldHVybiBgJHtmb3JtYXRDYWxlbmRhclllYXIoZC5zdGFydFllYXIpfSBcdTIwMTMgJHtmb3JtYXRDYWxlbmRhclllYXIoZC5lbmRZZWFyKX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVJhZGlvY2FyYm9uQWdlQlAoYzE0UGVyY2VudDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgcmF0aW8gPSBjMTRQZXJjZW50IC8gMTAwO1xuICByZXR1cm4gTWF0aC5yb3VuZCgoLUMxNF9IQUxGX0xJRkUgKiBNYXRoLmxvZyhyYXRpbykpIC8gTWF0aC5MTjIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUNhbGVuZGFyWWVhcihjMTRQZXJjZW50OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBhZ2VCUCA9IGNvbXB1dGVSYWRpb2NhcmJvbkFnZUJQKGMxNFBlcmNlbnQpO1xuICByZXR1cm4gQlBfUkVGRVJFTkNFX1lFQVIgLSBhZ2VCUDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzWWVhckluRHluYXN0eSh5ZWFyOiBudW1iZXIsIGR5bmFzdHlJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gIGNvbnN0IGQgPSBnZXREeW5hc3R5QnlJZChkeW5hc3R5SWQpO1xuICAvLyBBbGxvdyArLy0gNDUgeWVhcnMgcmFkaW9jYXJib24gY2FsaWJyYXRpb24gdW5jZXJ0YWludHlcbiAgcmV0dXJuIHllYXIgPj0gZC5zdGFydFllYXIgLSA0NSAmJiB5ZWFyIDw9IGQuZW5kWWVhciArIDQ1O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UHJlc3RpZ2VSYW5rKHByZXN0aWdlOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAocHJlc3RpZ2UgPj0gOTApIHJldHVybiAnUm95YWwgRmVsbG93JztcbiAgaWYgKHByZXN0aWdlID49IDc1KSByZXR1cm4gJ0NoaWVmIENvbnNlcnZhdG9yJztcbiAgaWYgKHByZXN0aWdlID49IDU1KSByZXR1cm4gJ1NlbmlvciBDdXJhdG9yJztcbiAgaWYgKHByZXN0aWdlID49IDM1KSByZXR1cm4gJ0xhYiBBbmFseXN0JztcbiAgcmV0dXJuICdPbiBQcm9iYXRpb24nO1xufVxuXG5leHBvcnQgY29uc3QgQVJUSUZBQ1RfQ0FUQUxPRzogQXJ0aWZhY3RDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2hhbl9zY3JvbGxfYXV0aGVudGljJyxcbiAgICBjYXRhbG9nTm86ICdTUi0wMTQnLFxuICAgIHRpdGxlOiAnSGV4aSBDYXJhdmFuIExlZGdlciBTY3JvbGwnLFxuICAgIHNwcml0ZUtleTogJ2FydGlmYWN0X2hhbl9zY3JvbGwnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9hcnRpZmFjdF9oYW5fc2Nyb2xsLnBuZycsXG4gICAgbWF0ZXJpYWw6ICdIZW1wLWZpYmVyIHBhcGVyICYgdmVybWlsaW9uIHNlYWwnLFxuICAgIGNsYWltZWREeW5hc3R5SWQ6ICdoYW4nLFxuICAgIGNsYWltZWRPcmlnaW46ICdEdW5odWFuZyBHYXJyaXNvbiwgSGFuIER5bmFzdHknLFxuICAgIHByb3ZlbmFuY2VOb3RlOiAnRXhjYXZhdGVkIGZyb20gZHJ5IHNhbmQgc3RyYXRhOyBvcmdhbmljIGhlbXAgZmliZXJzIGludGFjdC4nLFxuICAgIGMxNFBlcmNlbnQ6IDc5LjUsIC8vIGxuKDAuNzk1KSA9IC0wLjIyOTQgLT4gdCA9IDE4OTYgeXIgQlAgLT4gNTQgQ0UgKEhhbiEpXG4gICAgdGFyZ2V0U2xpZGVyVmFsdWU6IDM0LFxuICAgIHdhdmVGcmVxOiAyLjMsXG4gICAgd2F2ZVBoYXNlOiAwLjQsXG4gICAgcGlnbWVudDoge1xuICAgICAgbmFtZTogJ05hdHVyYWwgQ2lubmFiYXInLFxuICAgICAgZm9ybXVsYTogJ0hnUyAoTWVyY3VyeSBTdWxmaWRlKScsXG4gICAgICBlcmFOb3RlOiAnTWluZWQgaW4gQ2hpbmEgJiBDZW50cmFsIEFzaWEgc2luY2UgMjAwMCBCQ0UuJyxcbiAgICAgIGlzU3ludGhldGljOiBmYWxzZSxcbiAgICAgIGZpcnN0VXNlZFllYXI6IC0yMDAwLFxuICAgICAgc3dhdGNoSGV4OiAnI2M0NDUzNicsXG4gICAgICBzcGVjdHJhbFBlYWtzTm06IFs1OTgsIDYzMl0sXG4gICAgICBtaWNyb0Rlc2NyaXB0aW9uOiAnQ3J5c3RhbGxpbmUgYW5ndWxhciB2ZXJtaWxpb24gZ3JhaW5zIGVtYmVkZGVkIGluIGFnZWQgaGVtcCBmaWJlcnMuJyxcbiAgICB9LFxuICAgIHZlcmRpY3Q6ICdhdXRoZW50aWMnLFxuICAgIGZvcmdlcnlSZWFzb246IG51bGwsXG4gICAgY3VyYXRvck5vdGU6ICdSYWRpb2NhcmJvbiBkYXRlICg1NCBDRSkgZmFsbHMgc3F1YXJlbHkgd2l0aGluIHRoZSBIYW4gRHluYXN0eSBhbmQgbmF0dXJhbCBjaW5uYWJhciBtYXRjaGVzIHBlcmlvZCBzZWFsIHBhc3RlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NvZ2RpYW5fY29kZXhfcGlnbWVudF9mYWtlJyxcbiAgICBjYXRhbG9nTm86ICdTUi0wMjknLFxuICAgIHRpdGxlOiAnU2FtYXJrYW5kIEFzdHJhbCBGb2xpbycsXG4gICAgc3ByaXRlS2V5OiAnYXJ0aWZhY3Rfc29nZGlhbl9jb2RleCcsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2FydGlmYWN0X3NvZ2RpYW5fY29kZXgucG5nJyxcbiAgICBtYXRlcmlhbDogJ0NhbGZza2luIHZlbGx1bSAmIGJsdWUgbWFyZ2luYWxpYScsXG4gICAgY2xhaW1lZER5bmFzdHlJZDogJ3NvZ2RpYW4nLFxuICAgIGNsYWltZWRPcmlnaW46ICdTYW1hcmthbmQgTW9uYXN0ZXJ5LCBTb2dkaWFuIEVyYScsXG4gICAgcHJvdmVuYW5jZU5vdGU6ICdBY3F1aXJlZCBhdCBwcml2YXRlIGF1Y3Rpb247IHZlbGx1bSBzaG93cyBhdXRoZW50aWMgYWdlIGNyZWFzZXMuJyxcbiAgICBjMTRQZXJjZW50OiA4NC44LCAvLyBsbigwLjg0OCkgPSAtMC4xNjQ5IC0+IHQgPSAxMzYzIHlyIEJQIC0+IDU4NyBDRSAoTWF0Y2hlcyBTb2dkaWFuISlcbiAgICB0YXJnZXRTbGlkZXJWYWx1ZTogNjEsXG4gICAgd2F2ZUZyZXE6IDMuMSxcbiAgICB3YXZlUGhhc2U6IDEuMixcbiAgICBwaWdtZW50OiB7XG4gICAgICBuYW1lOiAnUHJ1c3NpYW4gQmx1ZScsXG4gICAgICBmb3JtdWxhOiAnRmVcdTIwODRbRmUoQ04pXHUyMDg2XVx1MjA4MyAoU3ludGhldGljKScsXG4gICAgICBlcmFOb3RlOiAnRmlyc3Qgc3ludGhlc2l6ZWQgaW4gQmVybGluIGluIDE3MDYgQ0UgXHUyMDE0IGltcG9zc2libGUgaW4gYW5jaWVudCBTb2dkaWFuYSEnLFxuICAgICAgaXNTeW50aGV0aWM6IHRydWUsXG4gICAgICBmaXJzdFVzZWRZZWFyOiAxNzA2LFxuICAgICAgc3dhdGNoSGV4OiAnIzFmNGU4YycsXG4gICAgICBzcGVjdHJhbFBlYWtzTm06IFs0NjIsIDY5MF0sXG4gICAgICBtaWNyb0Rlc2NyaXB0aW9uOiAnVWx0cmEtZmluZSB1bmlmb3JtIHN5bnRoZXRpYyBmZXJyb2N5YW5pZGUgcGFydGljbGVzIG92ZXIgZ2VudWluZSBhbnRpcXVlIHBhcmNobWVudC4nLFxuICAgIH0sXG4gICAgdmVyZGljdDogJ2ZvcmdlcnknLFxuICAgIGZvcmdlcnlSZWFzb246ICdzeW50aGV0aWNfcGlnbWVudCcsXG4gICAgY3VyYXRvck5vdGU6ICdDbGV2ZXIgcGFsaW1wc2VzdCBmb3JnZXJ5ISBUaGUgYmxhbmsgdmVsbHVtIGdlbnVpbmVseSBkYXRlcyB0byA1ODcgQ0UsIGJ1dCB0aGUgYmx1ZSBpbGx1bWluYXRpb24gdXNlcyBtb2Rlcm4gUHJ1c3NpYW4gQmx1ZSAoMTcwNiBDRSkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGFuZ19zaWxrX2RhdGVfZmFrZScsXG4gICAgY2F0YWxvZ05vOiAnU1ItMDQyJyxcbiAgICB0aXRsZTogJ0NlbGVzdGlhbCBDbG91ZCBTaWxrIEJhbm5lcicsXG4gICAgc3ByaXRlS2V5OiAnYXJ0aWZhY3RfdGFuZ19zaWxrJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvYXJ0aWZhY3RfdGFuZ19zaWxrLnBuZycsXG4gICAgbWF0ZXJpYWw6ICdXb3ZlbiBtdWxiZXJyeSBzaWxrICYgbWluZXJhbCBibHVlJyxcbiAgICBjbGFpbWVkRHluYXN0eUlkOiAndGFuZycsXG4gICAgY2xhaW1lZE9yaWdpbjogJ1R1cnBhbiBPYXNpcywgVGFuZyBEeW5hc3R5JyxcbiAgICBwcm92ZW5hbmNlTm90ZTogJ1NlbGxlciBjbGFpbXMgVGFuZyBpbXBlcmlhbCB3b3Jrc2hvcCBvcmlnaW47IGR5ZSBsb29rcyByaWNoLicsXG4gICAgYzE0UGVyY2VudDogOTUuOCwgLy8gbG4oMC45NTgpID0gLTAuMDQyOSAtPiB0ID0gMzU1IHlyIEJQIC0+IDE1OTUgQ0UgKFRvbyB5b3VuZyBmb3IgVGFuZyA2MTgtOTA3ISlcbiAgICB0YXJnZXRTbGlkZXJWYWx1ZTogNzgsXG4gICAgd2F2ZUZyZXE6IDEuOSxcbiAgICB3YXZlUGhhc2U6IDIuMSxcbiAgICBwaWdtZW50OiB7XG4gICAgICBuYW1lOiAnTGFwaXMgTGF6dWxpJyxcbiAgICAgIGZvcm11bGE6ICdOYVx1MjA4OEFsXHUyMDg2U2lcdTIwODZPXHUyMDgyXHUyMDg0U1x1MjA5OSAoTmF0dXJhbCknLFxuICAgICAgZXJhTm90ZTogJ01pbmVkIGluIEJhZGFraHNoYW4gKEFmZ2hhbmlzdGFuKSBzaW5jZSA0MDAwIEJDRS4nLFxuICAgICAgaXNTeW50aGV0aWM6IGZhbHNlLFxuICAgICAgZmlyc3RVc2VkWWVhcjogLTQwMDAsXG4gICAgICBzd2F0Y2hIZXg6ICcjMmM1ZGE5JyxcbiAgICAgIHNwZWN0cmFsUGVha3NObTogWzQ0NSwgNTk1XSxcbiAgICAgIG1pY3JvRGVzY3JpcHRpb246ICdHcm91bmQgbmF0dXJhbCBsYXp1cml0ZSB3aXRoIHRpbnkgZ29sZGVuIHB5cml0ZSBmbGVja3MuJyxcbiAgICB9LFxuICAgIHZlcmRpY3Q6ICdmb3JnZXJ5JyxcbiAgICBmb3JnZXJ5UmVhc29uOiAnZGF0ZV9taXNtYXRjaCcsXG4gICAgY3VyYXRvck5vdGU6ICdBbHRob3VnaCB0aGUgZm9yZ2VyIHVzZWQgYXV0aGVudGljIGdyb3VuZCBMYXBpcyBMYXp1bGksIEMtMTQgZGF0ZXMgdGhlIHNpbGsgdG8gfjE1OTUgQ0UgXHUyMDE0IG5lYXJseSA3MDAgeWVhcnMgYWZ0ZXIgdGhlIFRhbmcgRHluYXN0eSBmZWxsLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2t1c2hhbl9taXJyb3JfYXV0aGVudGljJyxcbiAgICBjYXRhbG9nTm86ICdTUi0wNTgnLFxuICAgIHRpdGxlOiAnQmFjdHJpYW4gQmVhc3QgQnJvbnplIE1pcnJvcicsXG4gICAgc3ByaXRlS2V5OiAnYXJ0aWZhY3RfYnJvbnplX21pcnJvcicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2FydGlmYWN0X2Jyb256ZV9taXJyb3IucG5nJyxcbiAgICBtYXRlcmlhbDogJ0Nhc3QgYnJvbnplIHdpdGggb3JnYW5pYyBsYWNxdWVyIGlubGF5JyxcbiAgICBjbGFpbWVkRHluYXN0eUlkOiAna3VzaGFuJyxcbiAgICBjbGFpbWVkT3JpZ2luOiAnVGF4aWxhIFdvcmtzaG9wLCBLdXNoYW4gRW1waXJlJyxcbiAgICBwcm92ZW5hbmNlTm90ZTogJ09yZ2FuaWMgdHJlZS1zYXAgbGFjcXVlciB0cmFwcGVkIGluc2lkZSByaW0gcmVsaWVmIGFsbG93cyBDLTE0IHRlc3RpbmcuJyxcbiAgICBjMTRQZXJjZW50OiA4MS4wLCAvLyBsbigwLjgxMCkgPSAtMC4yMTA3IC0+IHQgPSAxNzQyIHlyIEJQIC0+IDIwOCBDRSAoS3VzaGFuIDMwLTM3NSBDRSEpXG4gICAgdGFyZ2V0U2xpZGVyVmFsdWU6IDQ0LFxuICAgIHdhdmVGcmVxOiAyLjcsXG4gICAgd2F2ZVBoYXNlOiAwLjksXG4gICAgcGlnbWVudDoge1xuICAgICAgbmFtZTogJ05hdHVyYWwgTWFsYWNoaXRlIFBhdGluYScsXG4gICAgICBmb3JtdWxhOiAnQ3VcdTIwODJDT1x1MjA4MyhPSClcdTIwODIgKE1pbmVyYWwpJyxcbiAgICAgIGVyYU5vdGU6ICdTbG93IG5hdHVyYWwgY29wcGVyIGNhcmJvbmF0ZSBveGlkYXRpb24gZm9ybWVkIG92ZXIgY2VudHVyaWVzLicsXG4gICAgICBpc1N5bnRoZXRpYzogZmFsc2UsXG4gICAgICBmaXJzdFVzZWRZZWFyOiAtMzAwMCxcbiAgICAgIHN3YXRjaEhleDogJyMzYzlkNzgnLFxuICAgICAgc3BlY3RyYWxQZWFrc05tOiBbNTE4LCA1NDJdLFxuICAgICAgbWljcm9EZXNjcmlwdGlvbjogJ0xheWVyZWQgY3J5c3RhbGxpbmUgZ3JlZW4gdmVyZGlncmlzIGZ1c2VkIGRlZXBseSBpbnRvIGJyb256ZSBncmFpbi4nLFxuICAgIH0sXG4gICAgdmVyZGljdDogJ2F1dGhlbnRpYycsXG4gICAgZm9yZ2VyeVJlYXNvbjogbnVsbCxcbiAgICBjdXJhdG9yTm90ZTogJ0xhY3F1ZXIgY29yZSBkYXRlcyB0byAyMDggQ0UgcmlnaHQgaW4gdGhlIEt1c2hhbiBnb2xkZW4gYWdlLCBhbmQgbmF0dXJhbCBtYWxhY2hpdGUgb3hpZGF0aW9uIGNvbmZpcm1zIGdlbnVpbmUgYW50aXF1aXR5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NvbmdfdGFibGV0X3BpZ21lbnRfZmFrZScsXG4gICAgY2F0YWxvZ05vOiAnU1ItMDczJyxcbiAgICB0aXRsZTogJ0tob3RhbiBDdXN0b21zIFRhbGx5IFRhYmxldCcsXG4gICAgc3ByaXRlS2V5OiAnYXJ0aWZhY3Rfd29vZF90YWJsZXQnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9hcnRpZmFjdF93b29kX3RhYmxldC5wbmcnLFxuICAgIG1hdGVyaWFsOiAnUGFpbnRlZCBjZWRhciBwbGFuayAmIG9jaHJlIHRyaW0nLFxuICAgIGNsYWltZWREeW5hc3R5SWQ6ICdzb25nJyxcbiAgICBjbGFpbWVkT3JpZ2luOiAnS2hvdGFuIE91dHBvc3QsIFNvbmcgRHluYXN0eScsXG4gICAgcHJvdmVuYW5jZU5vdGU6ICdXZWF0aGVyZWQgdGltYmVyIGZyb20gb2FzaXMgcnVpbjsgYnJpZ2h0IHllbGxvdy1vY2hyZSBib3JkZXIgcmVwYWludGVkLicsXG4gICAgYzE0UGVyY2VudDogODkuOCwgLy8gbG4oMC44OTgpID0gLTAuMTA3NiAtPiB0ID0gODg5IHlyIEJQIC0+IDEwNjEgQ0UgKE1hdGNoZXMgU29uZyA5NjAtMTI3OSEpXG4gICAgdGFyZ2V0U2xpZGVyVmFsdWU6IDUzLFxuICAgIHdhdmVGcmVxOiAzLjQsXG4gICAgd2F2ZVBoYXNlOiAxLjcsXG4gICAgcGlnbWVudDoge1xuICAgICAgbmFtZTogJ0NhZG1pdW0gWWVsbG93JyxcbiAgICAgIGZvcm11bGE6ICdDZFMgKFN5bnRoZXRpYyBQaWdtZW50KScsXG4gICAgICBlcmFOb3RlOiAnRmlyc3Qgc3ludGhlc2l6ZWQgaW4gMTgxNyBDRSBcdTIwMTQgbW9kZXJuIGluZHVzdHJpYWwgY29sb3JhbnQhJyxcbiAgICAgIGlzU3ludGhldGljOiB0cnVlLFxuICAgICAgZmlyc3RVc2VkWWVhcjogMTgxNyxcbiAgICAgIHN3YXRjaEhleDogJyNlNmI4MzAnLFxuICAgICAgc3BlY3RyYWxQZWFrc05tOiBbNTcyLCA2MDhdLFxuICAgICAgbWljcm9EZXNjcmlwdGlvbjogJ0ludGVuc2Ugc3ludGhldGljIGNhZG1pdW0gc3VsZmlkZSBmbHVvcmVzY2VuY2UgdW5kZXIgVVYgbWljcm9zY29weS4nLFxuICAgIH0sXG4gICAgdmVyZGljdDogJ2ZvcmdlcnknLFxuICAgIGZvcmdlcnlSZWFzb246ICdzeW50aGV0aWNfcGlnbWVudCcsXG4gICAgY3VyYXRvck5vdGU6ICdUaGUgd29vZGVuIHBsYW5rIGl0c2VsZiBkYXRlcyB0byAxMDYxIENFIChTb25nIER5bmFzdHkpLCBidXQgdGhlIHBhaW50ZWQgc2NyaXB0IHVzZXMgbW9kZXJuIENhZG1pdW0gWWVsbG93ICgxODE3IENFKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoYW5fY2Vuc2VyX2F1dGhlbnRpYycsXG4gICAgY2F0YWxvZ05vOiAnU1ItMDg2JyxcbiAgICB0aXRsZTogJ0xvdHVzIEZpbGlncmVlIEJyb256ZSBDZW5zZXInLFxuICAgIHNwcml0ZUtleTogJ2FydGlmYWN0X2Jyb256ZV9jZW5zZXInLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9hcnRpZmFjdF9icm9uemVfY2Vuc2VyLnBuZycsXG4gICAgbWF0ZXJpYWw6ICdHaWxkZWQgYnJvbnplIHdpdGggcmVzaW4gc29vdCBjb3JlJyxcbiAgICBjbGFpbWVkRHluYXN0eUlkOiAnaGFuJyxcbiAgICBjbGFpbWVkT3JpZ2luOiAnQ2hhbmdcdTIwMTlhbiBUZW1wbGUsIFdlc3Rlcm4gSGFuJyxcbiAgICBwcm92ZW5hbmNlTm90ZTogJ0NhcmJvbml6ZWQgZnJhbmtpbmNlbnNlIHJlc2luIGluc2lkZSBsaWQgcHJvdmlkZXMgY2xlYW4gQy0xNCBzYW1wbGUuJyxcbiAgICBjMTRQZXJjZW50OiA3Ny41LCAvLyBsbigwLjc3NSkgPSAtMC4yNTQ5IC0+IHQgPSAyMTA3IHlyIEJQIC0+IDE1NyBCQ0UgKEhhbiAyMDIgQkNFLTIyMCBDRSEpXG4gICAgdGFyZ2V0U2xpZGVyVmFsdWU6IDI2LFxuICAgIHdhdmVGcmVxOiAyLjEsXG4gICAgd2F2ZVBoYXNlOiAyLjYsXG4gICAgcGlnbWVudDoge1xuICAgICAgbmFtZTogJ01pbmVyYWwgQXp1cml0ZSAmIEdvbGQgTGVhZicsXG4gICAgICBmb3JtdWxhOiAnQ3VcdTIwODMoQ09cdTIwODMpXHUyMDgyKE9IKVx1MjA4MiAvIEF1JyxcbiAgICAgIGVyYU5vdGU6ICdUcmFkaXRpb25hbCBhbmNpZW50IG1pbmVyYWwgcGlnbWVudCAmIGhhbW1lcmVkIGdvbGQuJyxcbiAgICAgIGlzU3ludGhldGljOiBmYWxzZSxcbiAgICAgIGZpcnN0VXNlZFllYXI6IC0yNTAwLFxuICAgICAgc3dhdGNoSGV4OiAnIzNiN2VhMScsXG4gICAgICBzcGVjdHJhbFBlYWtzTm06IFs0NzAsIDUzNV0sXG4gICAgICBtaWNyb0Rlc2NyaXB0aW9uOiAnQ29hcnNlIG5hdHVyYWwgYXp1cml0ZSBjcnlzdGFscyBhbG9uZ3NpZGUgYWdlZCBtZXJjdXJ5LWdpbGRlZCBicm9uemUuJyxcbiAgICB9LFxuICAgIHZlcmRpY3Q6ICdhdXRoZW50aWMnLFxuICAgIGZvcmdlcnlSZWFzb246IG51bGwsXG4gICAgY3VyYXRvck5vdGU6ICdSZXNpbiBzb290IGRhdGVzIHRvIDE1NyBCQ0UgKGVhcmx5IFdlc3Rlcm4gSGFuKSBhbmQgYWxsIHRyYWNlIG1pbmVyYWwgcGlnbWVudHMgYXJlIGhpc3RvcmljYWxseSBhdXRoZW50aWMuJyxcbiAgfSxcbl07XG5cbi8qKlxuICogR2VuZXJhdGVzIGRldGVybWluaXN0aWMgMy1jaG9pY2UgbWF0aCBjYXJkcyBmb3IgZWFjaCBvZiB0aGUgNCBsb2dhcml0aG1pYyBzdGVwcy5cbiAqIFN0ZXAgMDogUmF0aW8gTi9OMCAoZGVjaW1hbClcbiAqIFN0ZXAgMTogbG4oTi9OMClcbiAqIFN0ZXAgMjogQWdlIHQgaW4geWVhcnMgQlAgPSAtNTczMCAqIGxuKE4vTjApIC8gbG4oMilcbiAqIFN0ZXAgMzogQ2FsZW5kYXIgWWVhciA9IDE5NTAgLSB0XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZE1hdGhTdGVwQ2hvaWNlcyhcbiAgYXJ0aWZhY3Q6IEFydGlmYWN0Q2FzZSxcbiAgc3RlcDogbnVtYmVyLFxuKTogeyBwcm9tcHQ6IHN0cmluZzsgZXF1YXRpb25TbG90OiBzdHJpbmc7IGNob2ljZXM6IE1hdGhTdGVwQ2hvaWNlW10gfSB7XG4gIGNvbnN0IHBjdCA9IGFydGlmYWN0LmMxNFBlcmNlbnQ7XG4gIGNvbnN0IHJhdGlvID0gTnVtYmVyKChwY3QgLyAxMDApLnRvRml4ZWQoMykpO1xuICBjb25zdCBsblZhbCA9IE51bWJlcihNYXRoLmxvZyhyYXRpbykudG9GaXhlZCgzKSk7XG4gIGNvbnN0IGFnZUJQID0gY29tcHV0ZVJhZGlvY2FyYm9uQWdlQlAocGN0KTtcbiAgY29uc3QgY2FsWWVhciA9IEJQX1JFRkVSRU5DRV9ZRUFSIC0gYWdlQlA7XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyByb3RhdGlvbiBzZWVkIGZyb20gY2F0YWxvZ05vIHNvIGNvcnJlY3QgYW5zd2VyIHBvc2l0aW9uIHZhcmllcyBjbGVhbmx5XG4gIGNvbnN0IHNlZWQgPSBhcnRpZmFjdC5jYXRhbG9nTm8uY2hhckNvZGVBdChhcnRpZmFjdC5jYXRhbG9nTm8ubGVuZ3RoIC0gMSkgKyBzdGVwICogNztcblxuICBjb25zdCByb3RhdGVDaG9pY2VzID0gKGl0ZW1zOiBNYXRoU3RlcENob2ljZVtdKTogTWF0aFN0ZXBDaG9pY2VbXSA9PiB7XG4gICAgY29uc3Qgb2Zmc2V0ID0gc2VlZCAlIGl0ZW1zLmxlbmd0aDtcbiAgICByZXR1cm4gWy4uLml0ZW1zLnNsaWNlKG9mZnNldCksIC4uLml0ZW1zLnNsaWNlKDAsIG9mZnNldCldO1xuICB9O1xuXG4gIGlmIChzdGVwID09PSAwKSB7XG4gICAgY29uc3QgY29tcGxlbWVudCA9IE51bWJlcigoMSAtIHJhdGlvKS50b0ZpeGVkKDMpKTtcbiAgICByZXR1cm4ge1xuICAgICAgcHJvbXB0OiAnQ29udmVydCByZW1haW5pbmcgQy0xNCBwZXJjZW50YWdlIGludG8gZGVjaW1hbCByYXRpbyBOIC8gTlx1MjA4MDonLFxuICAgICAgZXF1YXRpb25TbG90OiBgTiAvIE5cdTIwODAgPSAke3BjdC50b0ZpeGVkKDEpfSUgXHUwMEY3IDEwMGAsXG4gICAgICBjaG9pY2VzOiByb3RhdGVDaG9pY2VzKFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiBgJHtyYXRpby50b0ZpeGVkKDMpfWAsXG4gICAgICAgICAgdmFsdWU6IHJhdGlvLFxuICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICBoaW50OiAnQ29ycmVjdCEgRGl2aWRlIHBlcmNlbnRhZ2UgYnkgMTAwLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogYCR7Y29tcGxlbWVudC50b0ZpeGVkKDMpfWAsXG4gICAgICAgICAgdmFsdWU6IGNvbXBsZW1lbnQsXG4gICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICBoaW50OiAnVGhhdCBpcyB0aGUgZGVjYXllZCBmcmFjdGlvbiAoMSBcdTIyMTIgTi9OXHUyMDgwKS4gVXNlIHRoZSByZW1haW5pbmcgQy0xNCEnLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6IGAke3BjdC50b0ZpeGVkKDEpfWAsXG4gICAgICAgICAgdmFsdWU6IHBjdCxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGhpbnQ6ICdSZW1lbWJlciB0byBkaXZpZGUgdGhlIHBlcmNlbnRhZ2UgYnkgMTAwIGJlZm9yZSB0YWtpbmcgbG4oKS4nLFxuICAgICAgICB9LFxuICAgICAgXSksXG4gICAgfTtcbiAgfVxuXG4gIGlmIChzdGVwID09PSAxKSB7XG4gICAgY29uc3Qgd3JvbmdQb3MgPSBNYXRoLmFicyhsblZhbCk7XG4gICAgY29uc3Qgd3JvbmdIYWxmID0gTnVtYmVyKChsblZhbCAqIDEuNDUpLnRvRml4ZWQoMykpO1xuICAgIHJldHVybiB7XG4gICAgICBwcm9tcHQ6ICdBcHBseSB0aGUgbmF0dXJhbCBsb2dhcml0aG0gbG4oTiAvIE5cdTIwODApOicsXG4gICAgICBlcXVhdGlvblNsb3Q6IGBsbigke3JhdGlvLnRvRml4ZWQoMyl9KSA9ID9gLFxuICAgICAgY2hvaWNlczogcm90YXRlQ2hvaWNlcyhbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogYCR7bG5WYWwudG9GaXhlZCgzKX1gLFxuICAgICAgICAgIHZhbHVlOiBsblZhbCxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgaGludDogJ0V4YWN0ISBTaW5jZSBOL05cdTIwODAgPCAxLCBpdHMgbmF0dXJhbCBsb2cgaXMgbmVnYXRpdmUuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiBgKyR7d3JvbmdQb3MudG9GaXhlZCgzKX1gLFxuICAgICAgICAgIHZhbHVlOiB3cm9uZ1BvcyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGhpbnQ6ICdXYXRjaCB0aGUgc2lnbjogbG4oeCkgaXMgYWx3YXlzIG5lZ2F0aXZlIHdoZW4gMCA8IHggPCAxLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogYCR7d3JvbmdIYWxmLnRvRml4ZWQoMyl9YCxcbiAgICAgICAgICB2YWx1ZTogd3JvbmdIYWxmLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgaGludDogYFVzZSBsbigxIFx1MjIxMiBkKSBcdTIyNDggXHUyMjEyZCBmb3IgdmFsdWVzIG5lYXIgMTogbG4oJHtyYXRpby50b0ZpeGVkKDMpfSkgaXMgY2xvc2UgdG8gJHtsblZhbC50b0ZpeGVkKDIpfS5gLFxuICAgICAgICB9LFxuICAgICAgXSksXG4gICAgfTtcbiAgfVxuXG4gIGlmIChzdGVwID09PSAyKSB7XG4gICAgLy8gQ29tbW9uIG1pc3Rha2U6IGZvcmdldHRpbmcgdG8gZGl2aWRlIGJ5IGxuKDIpICh+MC42OTMpXG4gICAgY29uc3QgZm9yZ290TG4yID0gTWF0aC5yb3VuZCgtQzE0X0hBTEZfTElGRSAqIGxuVmFsKTtcbiAgICBjb25zdCB3cm9uZ011bHQgPSBNYXRoLnJvdW5kKGFnZUJQICogMS4zOCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHByb21wdDogJ1NvbHZlIGRlY2F5IGFnZSB0ID0gXHUyMjEyNSw3MzAgXHUwMEQ3IGxuKE4gLyBOXHUyMDgwKSBcdTAwRjcgbG4oMik6JyxcbiAgICAgIGVxdWF0aW9uU2xvdDogYHQgPSBcdTIyMTI1NzMwIFx1MDBENyAoJHtsblZhbC50b0ZpeGVkKDMpfSkgXHUwMEY3IDAuNjkzYCxcbiAgICAgIGNob2ljZXM6IHJvdGF0ZUNob2ljZXMoW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6IGAke2FnZUJQLnRvTG9jYWxlU3RyaW5nKCl9IHlyIEJQYCxcbiAgICAgICAgICB2YWx1ZTogYWdlQlAsXG4gICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIGhpbnQ6ICdTb2x2ZWQhIERpdmlkaW5nIGJ5IGxuKDIpIFx1MjI0OCAwLjY5MyBjb252ZXJ0cyB0byBleGFjdCByYWRpb2NhcmJvbiB5ZWFycy4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6IGAke2ZvcmdvdExuMi50b0xvY2FsZVN0cmluZygpfSB5ciBCUGAsXG4gICAgICAgICAgdmFsdWU6IGZvcmdvdExuMixcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGhpbnQ6ICdEb25cdTIwMTl0IGZvcmdldCB0byBkaXZpZGUgYnkgbG4oMikgXHUyMjQ4IDAuNjkzIScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogYCR7d3JvbmdNdWx0LnRvTG9jYWxlU3RyaW5nKCl9IHlyIEJQYCxcbiAgICAgICAgICB2YWx1ZTogd3JvbmdNdWx0LFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgaGludDogYENoZWNrIHRoZSBzY2FsZTogXHUyMjEyNTczMCBcdTAwRjcgMC42OTMgXHUyMjQ4IFx1MjIxMjgsMjY3LCB0aW1lcyAke2xuVmFsLnRvRml4ZWQoMyl9LmAsXG4gICAgICAgIH0sXG4gICAgICBdKSxcbiAgICB9O1xuICB9XG5cbiAgLy8gU3RlcCAzOiBDYWxlbmRhciBZZWFyID0gMTk1MCAtIHRcbiAgY29uc3QgZmxpcHBlZEVyYSA9IC1jYWxZZWFyO1xuICBjb25zdCBhZGRlZEluc3RlYWQgPSBCUF9SRUZFUkVOQ0VfWUVBUiArIGFnZUJQO1xuICByZXR1cm4ge1xuICAgIHByb21wdDogJ0NvbnZlcnQgUmFkaW9jYXJib24gQWdlIChCUCkgdG8gQ2FsZW5kYXIgWWVhciAoMTk1MCBcdTIyMTIgdCk6JyxcbiAgICBlcXVhdGlvblNsb3Q6IGBZZWFyID0gMTk1MCBcdTIyMTIgJHthZ2VCUC50b0xvY2FsZVN0cmluZygpfWAsXG4gICAgY2hvaWNlczogcm90YXRlQ2hvaWNlcyhbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiBmb3JtYXRDYWxlbmRhclllYXIoY2FsWWVhciksXG4gICAgICAgIHZhbHVlOiBjYWxZZWFyLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGhpbnQ6ICdDYWxlbmRhciBkYXRlIGxvY2tlZCEgQ3Jvc3MtY2hlY2sgaXQgb24gdGhlIER5bmFzdHkgVGltZWxpbmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiBmb3JtYXRDYWxlbmRhclllYXIoZmxpcHBlZEVyYSksXG4gICAgICAgIHZhbHVlOiBmbGlwcGVkRXJhLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBoaW50OiAnQ2hlY2sgQkNFIHZzIENFOiBpZiB0ID4gMTk1MCB0aGUgeWVhciBpcyBCQ0U7IGlmIHQgPCAxOTUwIGl0IGlzIENFLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogZm9ybWF0Q2FsZW5kYXJZZWFyKGFkZGVkSW5zdGVhZCksXG4gICAgICAgIHZhbHVlOiBhZGRlZEluc3RlYWQsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6ICdTdWJ0cmFjdCB0IGZyb20gMTk1MCBDRSByYXRoZXIgdGhhbiBhZGRpbmcgaXQhJyxcbiAgICAgIH0sXG4gICAgXSksXG4gIH07XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQVJUSUZBQ1RfQ0FUQUxPRyB9IGZyb20gJy4uL2RhdGEvYXJ0aWZhY3RzJztcbmltcG9ydCB0eXBlIHsgQXJ0aWZhY3RDYXNlLCBWZXJkaWN0VHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYXJ0aWZhY3RTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYXJ0aWZhY3RTaGFkb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuRWxsaXBzZTtcbiAgcHJpdmF0ZSBjYWxpYnJhdGlvbkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzY2FuTGluZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkdXN0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxvdXBlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsb3VwZVpvb21TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbG91cGVNYXNrR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxvdXBlUmluZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGFtcENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG5cbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBjdXJyZW50QXJ0aWZhY3Q6IEFydGlmYWN0Q2FzZSA9IEFSVElGQUNUX0NBVEFMT0dbMF07XG4gIHByaXZhdGUgcmVzb25hbmNlMDEgPSAwO1xuICBwcml2YXRlIGlzTG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgc2NhblByb2dyZXNzID0gLTE7IC8vIDAuLjEgd2hlbiBzY2FubmluZ1xuICBwcml2YXRlIG1hZ25pZmllckVuYWJsZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwb2ludGVyWCA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclkgPSAwO1xuICBwcml2YXRlIHBvaW50ZXJJbkJlbmNoID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBiZW5jaENlbnRlclggPSAzNjA7XG4gIHByaXZhdGUgYmVuY2hDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIGFydGlmYWN0QmFzZVNjYWxlID0gMC42NTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0T25SZWFkeShjYjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gY2I7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iZW5jaCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JlbmNoLnBuZycpO1xuICAgIGZvciAoY29uc3QgYXJ0IG9mIEFSVElGQUNUX0NBVEFMT0cpIHtcbiAgICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoYXJ0LnNwcml0ZUtleSkpIHtcbiAgICAgICAgdGhpcy5sb2FkLmltYWdlKGFydC5zcHJpdGVLZXksIGFydC5zcHJpdGVQYXRoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAtMTtcbiAgICB0aGlzLm1hZ25pZmllckVuYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBvaW50ZXJYID0gMDtcbiAgICB0aGlzLnBvaW50ZXJZID0gMDtcbiAgICB0aGlzLnBvaW50ZXJJbkJlbmNoID0gZmFsc2U7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmVuY2gnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIGFtYmllbnQgc2hhZG93IHVuZGVyIHRoZSBhcnRpZmFjdFxuICAgIHRoaXMuYXJ0aWZhY3RTaGFkb3cgPSB0aGlzLmFkZFxuICAgICAgLmVsbGlwc2UoMCwgMCwgMjYwLCAyMjAsIDB4MDUwODBjLCAwLjE0KVxuICAgICAgLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5hcnRpZmFjdFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgdGhpcy5jdXJyZW50QXJ0aWZhY3Quc3ByaXRlS2V5KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIC8vIENhbGlicmF0aW9uIHJldGljbGUgJiBkZWNheSBoYWxvXG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5zY2FuTGluZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNyk7XG4gICAgdGhpcy5kdXN0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIEludGVyYWN0aXZlIE1hZ25pZmllciBMb3VwZSAoem9vbWVkLWluIGNpcmN1bGFyIGxlbnMgb3ZlciBhcnRpZmFjdClcbiAgICB0aGlzLmxvdXBlTWFza0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5sb3VwZVpvb21TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsIHRoaXMuY3VycmVudEFydGlmYWN0LnNwcml0ZUtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTEpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3QgbWFzayA9IHRoaXMubG91cGVNYXNrR2Z4LmNyZWF0ZUdlb21ldHJ5TWFzaygpO1xuICAgIHRoaXMubG91cGVab29tU3ByaXRlLnNldE1hc2sobWFzayk7XG5cbiAgICB0aGlzLmxvdXBlUmluZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubG91cGVDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gVmVyZGljdCBzdGFtcCBvdmVybGF5IGNvbnRhaW5lclxuICAgIHRoaXMuc3RhbXBDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTUpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gU3Bhd24gZ2VudGxlIGF0bW9zcGhlcmljIGR1c3QgbW90ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy5zY2FsZS53aWR0aCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMuc2NhbGUuaGVpZ2h0LFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIsXG4gICAgICAgIHZ5OiAtNCAtIE1hdGgucmFuZG9tKCkgKiAxMCxcbiAgICAgICAgcmFkaXVzOiAxICsgTWF0aC5yYW5kb20oKSAqIDEuOCxcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcC54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHAueTtcbiAgICAgIHRoaXMucG9pbnRlckluQmVuY2ggPSB0aGlzLmlzUG9pbnROZWFyQXJ0aWZhY3QocC54LCBwLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlclggPSBwLng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcC55O1xuICAgICAgdGhpcy5wb2ludGVySW5CZW5jaCA9IHRoaXMuaXNQb2ludE5lYXJBcnRpZmFjdChwLngsIHAueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgdGhpcy5oYW5kbGVTaHV0ZG93biwgdGhpcyk7XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTaHV0ZG93bigpOiB2b2lkIHtcbiAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5hcnRpZmFjdFNwcml0ZSkgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdsYWJfYmVuY2gnKS5nZXRTb3VyY2VJbWFnZSgpO1xuICAgIGNvbnN0IGJnVyA9IHRleD8ud2lkdGggfHwgMjA0ODtcbiAgICBjb25zdCBiZ0ggPSB0ZXg/LmhlaWdodCB8fCAxMDI0O1xuICAgIGNvbnN0IGNvdmVyU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIGJnVywgaGVpZ2h0IC8gYmdIKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNSkuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG5cbiAgICAvLyBQbGFjZSBhcnRpZmFjdCBjbGVhbmx5IGluIHRoZSB1bm9ic3RydWN0ZWQgbGFiIGJlbmNoIHpvbmVcbiAgICBjb25zdCBpc1BvcnRyYWl0TmFycm93ID0gd2lkdGggPD0gNjgwO1xuICAgIGlmIChpc1BvcnRyYWl0TmFycm93KSB7XG4gICAgICB0aGlzLmJlbmNoQ2VudGVyWCA9IHdpZHRoICogMC41O1xuICAgICAgdGhpcy5iZW5jaENlbnRlclkgPSBNYXRoLm1heCgxMzAsIGhlaWdodCAqIDAuMjgpO1xuICAgICAgY29uc3QgbWF4RGltID0gTWF0aC5taW4od2lkdGggKiAwLjUyLCBoZWlnaHQgKiAwLjI2KTtcbiAgICAgIHRoaXMuYXJ0aWZhY3RCYXNlU2NhbGUgPSBNYXRoLm1heCgwLjI4LCBtYXhEaW0gLyA1MTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBkcmF3ZXJXaWR0aCA9IE1hdGgubWluKDQ3MCwgTWF0aC5tYXgoMzIwLCB3aWR0aCAqIDAuNDEpKTtcbiAgICAgIGNvbnN0IG9wZW5XaWR0aCA9IE1hdGgubWF4KDI2MCwgd2lkdGggLSBkcmF3ZXJXaWR0aCAtIDI4KTtcbiAgICAgIHRoaXMuYmVuY2hDZW50ZXJYID0gb3BlbldpZHRoICogMC41ICsgMTQ7XG4gICAgICB0aGlzLmJlbmNoQ2VudGVyWSA9IGhlaWdodCAqIDAuNTQ7XG4gICAgICBjb25zdCBtYXhEaW0gPSBNYXRoLm1pbihvcGVuV2lkdGggKiAwLjcyLCBoZWlnaHQgKiAwLjU0LCAzODApO1xuICAgICAgdGhpcy5hcnRpZmFjdEJhc2VTY2FsZSA9IE1hdGgubWF4KDAuMzYsIG1heERpbSAvIDUxMik7XG4gICAgfVxuXG4gICAgdGhpcy5hcnRpZmFjdFNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuYmVuY2hDZW50ZXJYLCB0aGlzLmJlbmNoQ2VudGVyWSlcbiAgICAgIC5zZXRTY2FsZSh0aGlzLmFydGlmYWN0QmFzZVNjYWxlKTtcblxuICAgIGNvbnN0IHNoYWRvd1cgPSAzOTAgKiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlO1xuICAgIGNvbnN0IHNoYWRvd0ggPSAzNDAgKiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlO1xuICAgIHRoaXMuYXJ0aWZhY3RTaGFkb3dcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmJlbmNoQ2VudGVyWCArIDgsIHRoaXMuYmVuY2hDZW50ZXJZICsgMTQpXG4gICAgICAuc2V0U2l6ZShzaGFkb3dXLCBzaGFkb3dIKTtcblxuICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5iZW5jaENlbnRlclgsIHRoaXMuYmVuY2hDZW50ZXJZKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBcnRpZmFjdChhcnRpZmFjdDogQXJ0aWZhY3RDYXNlKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50QXJ0aWZhY3QgPSBhcnRpZmFjdDtcbiAgICB0aGlzLnJlc29uYW5jZTAxID0gMDtcbiAgICB0aGlzLmlzTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAtMTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuXG4gICAgaWYgKHRoaXMuYXJ0aWZhY3RTcHJpdGUgJiYgdGhpcy50ZXh0dXJlcy5leGlzdHMoYXJ0aWZhY3Quc3ByaXRlS2V5KSkge1xuICAgICAgdGhpcy5hcnRpZmFjdFNwcml0ZS5zZXRUZXh0dXJlKGFydGlmYWN0LnNwcml0ZUtleSk7XG4gICAgICB0aGlzLmxvdXBlWm9vbVNwcml0ZS5zZXRUZXh0dXJlKGFydGlmYWN0LnNwcml0ZUtleSk7XG5cbiAgICAgIC8vIEdlbnRsZSBhcmNoaXZhbCBlbnRyYW5jZSBhbmltYXRpb25cbiAgICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmFydGlmYWN0U3ByaXRlKTtcbiAgICAgIHRoaXMuYXJ0aWZhY3RTcHJpdGVcbiAgICAgICAgLnNldEFscGhhKDApXG4gICAgICAgIC5zZXRTY2FsZSh0aGlzLmFydGlmYWN0QmFzZVNjYWxlICogMC45KVxuICAgICAgICAuc2V0QW5nbGUoLTMpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5hcnRpZmFjdFNwcml0ZSxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIHNjYWxlOiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlLFxuICAgICAgICBhbmdsZTogMCxcbiAgICAgICAgZHVyYXRpb246IDM0MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFNwZWN0cm9tZXRlclN0YXRlKHJlc29uYW5jZTAxOiBudW1iZXIsIGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmVzb25hbmNlMDEgPSBQaGFzZXIuTWF0aC5DbGFtcChyZXNvbmFuY2UwMSwgMCwgMSk7XG4gICAgdGhpcy5pc0xvY2tlZCA9IGxvY2tlZDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNYWduaWZpZXIoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWFnbmlmaWVyRW5hYmxlZCA9IGVuYWJsZWQ7XG4gICAgaWYgKGVuYWJsZWQgJiYgIXRoaXMucG9pbnRlckluQmVuY2gpIHtcbiAgICAgIHRoaXMucG9pbnRlclggPSB0aGlzLmJlbmNoQ2VudGVyWDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSB0aGlzLmJlbmNoQ2VudGVyWTtcbiAgICAgIHRoaXMucG9pbnRlckluQmVuY2ggPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoIWVuYWJsZWQpIHtcbiAgICAgIHRoaXMubG91cGVab29tU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5sb3VwZVJpbmdHZnguc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQaWdtZW50U2NhbigpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IDA7XG4gIH1cblxuICBwdWJsaWMgc2hvd1ZlcmRpY3RTdGFtcCh2ZXJkaWN0OiBWZXJkaWN0VHlwZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5iZW5jaENlbnRlclgsIHRoaXMuYmVuY2hDZW50ZXJZKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICBjb25zdCBpc0F1dGggPSB2ZXJkaWN0ID09PSAnYXV0aGVudGljJztcbiAgICBjb25zdCBjb2xvckhleCA9IGlzQXV0aCA/ICcjM2ZkMjhhJyA6ICcjZTA1MjUyJztcbiAgICBjb25zdCBjb2xvck51bSA9IGlzQXV0aCA/IDB4M2ZkMjhhIDogMHhlMDUyNTI7XG4gICAgY29uc3QgbGFiZWwgPSBpc0F1dGggPyAnQVVUSEVOVElDJyA6ICdGT1JHRVJZJztcblxuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBiZy5maWxsU3R5bGUoMHgwYjExMTgsIDAuODYpO1xuICAgIGJnLmxpbmVTdHlsZSg0LCBjb2xvck51bSwgMC45Nik7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC0xMTYsIC0zNCwgMjMyLCA2OCwgOCk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTExNiwgLTM0LCAyMzIsIDY4LCA4KTtcbiAgICBiZy5saW5lU3R5bGUoMS41LCBjb2xvck51bSwgMC41NSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTEwOCwgLTI2LCAyMTYsIDUyLCA1KTtcblxuICAgIGNvbnN0IHRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMzBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogY29sb3JIZXgsXG4gICAgICAgIGxldHRlclNwYWNpbmc6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLmFkZChbYmcsIHRleHRdKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFNjYWxlKDEuODUpLnNldEFscGhhKDApLnNldEFuZ2xlKGlzQXV0aCA/IC05IDogMTEpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuc3RhbXBDb250YWluZXIsXG4gICAgICBzY2FsZTogMSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwNSk7XG4gIH1cblxuICBwcml2YXRlIGlzUG9pbnROZWFyQXJ0aWZhY3QocHg6IG51bWJlciwgcHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHIgPSAyNDAgKiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlO1xuICAgIGNvbnN0IGR4ID0gcHggLSB0aGlzLmJlbmNoQ2VudGVyWDtcbiAgICBjb25zdCBkeSA9IHB5IC0gdGhpcy5iZW5jaENlbnRlclk7XG4gICAgcmV0dXJuIGR4ICogZHggKyBkeSAqIGR5IDw9IHIgKiByO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHRTZWM7XG5cbiAgICAvLyBEdXN0IG1vdGVzIGRyaWZ0XG4gICAgdGhpcy5kdXN0R2Z4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGR0U2VjO1xuICAgICAgbS55ICs9IG0udnkgKiBkdFNlYztcbiAgICAgIGlmIChtLnkgPCAtMTApIHtcbiAgICAgICAgbS55ID0gdGhpcy5zY2FsZS5oZWlnaHQgKyAxMDtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKSAqIHRoaXMuc2NhbGUud2lkdGg7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgLTEwKSBtLnggPSB0aGlzLnNjYWxlLndpZHRoICsgMTA7XG4gICAgICBpZiAobS54ID4gdGhpcy5zY2FsZS53aWR0aCArIDEwKSBtLnggPSAtMTA7XG4gICAgICBjb25zdCBmbGlja2VyID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjggKyBtLnBoYXNlKTtcbiAgICAgIHRoaXMuZHVzdEdmeC5maWxsU3R5bGUoMHhmMmQ3OWMsIG0uYWxwaGEgKiBmbGlja2VyKTtcbiAgICAgIHRoaXMuZHVzdEdmeC5maWxsQ2lyY2xlKG0ueCwgbS55LCBtLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgLy8gQ2FsaWJyYXRpb24gcmluZyBhcm91bmQgYXJ0aWZhY3RcbiAgICB0aGlzLmNhbGlicmF0aW9uR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgYmFzZVIgPSAyMzIgKiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlO1xuICAgIGNvbnN0IHJpbmdDb2xvciA9IHRoaXMuaXNMb2NrZWRcbiAgICAgID8gMHgzZmQyOGFcbiAgICAgIDogdGhpcy5yZXNvbmFuY2UwMSA+IDAuNzJcbiAgICAgICAgPyAweDM1ZTJkMlxuICAgICAgICA6IDB4YzhhMDU1O1xuICAgIGNvbnN0IHJpbmdBbHBoYSA9IHRoaXMuaXNMb2NrZWQgPyAwLjU1IDogMC4xNiArIHRoaXMucmVzb25hbmNlMDEgKiAwLjM1O1xuXG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5saW5lU3R5bGUoMS41LCByaW5nQ29sb3IsIHJpbmdBbHBoYSk7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5zdHJva2VDaXJjbGUodGhpcy5iZW5jaENlbnRlclgsIHRoaXMuYmVuY2hDZW50ZXJZLCBiYXNlUik7XG5cbiAgICAvLyBSb3RhdGluZyBzdWJ0bGUgdGVsZW1ldHJ5IGFyY3NcbiAgICBjb25zdCBhcmNBbmdsZSA9IHRoaXMuZWxhcHNlZCAqICgwLjM1ICsgdGhpcy5yZXNvbmFuY2UwMSAqIDAuNik7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5saW5lU3R5bGUoMi41LCByaW5nQ29sb3IsIHJpbmdBbHBoYSArIDAuMTIpO1xuICAgIHRoaXMuY2FsaWJyYXRpb25HZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5hcmMoXG4gICAgICB0aGlzLmJlbmNoQ2VudGVyWCxcbiAgICAgIHRoaXMuYmVuY2hDZW50ZXJZLFxuICAgICAgYmFzZVIgKyA4LFxuICAgICAgYXJjQW5nbGUsXG4gICAgICBhcmNBbmdsZSArIDAuOSxcbiAgICApO1xuICAgIHRoaXMuY2FsaWJyYXRpb25HZnguc3Ryb2tlUGF0aCgpO1xuICAgIHRoaXMuY2FsaWJyYXRpb25HZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5hcmMoXG4gICAgICB0aGlzLmJlbmNoQ2VudGVyWCxcbiAgICAgIHRoaXMuYmVuY2hDZW50ZXJZLFxuICAgICAgYmFzZVIgKyA4LFxuICAgICAgYXJjQW5nbGUgKyBNYXRoLlBJLFxuICAgICAgYXJjQW5nbGUgKyBNYXRoLlBJICsgMC45LFxuICAgICk7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBQaWdtZW50IGxhc2VyIHN3ZWVwIFZGWFxuICAgIHRoaXMuc2NhbkxpbmVHZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY2FuUHJvZ3Jlc3MgPj0gMCkge1xuICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MgKz0gZHRTZWMgKiAxLjM1O1xuICAgICAgaWYgKHRoaXMuc2NhblByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAtMTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHNwYW4gPSAyMTAgKiB0aGlzLmFydGlmYWN0QmFzZVNjYWxlO1xuICAgICAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguTGluZWFyKFxuICAgICAgICAgIHRoaXMuYmVuY2hDZW50ZXJZIC0gc3BhbixcbiAgICAgICAgICB0aGlzLmJlbmNoQ2VudGVyWSArIHNwYW4sXG4gICAgICAgICAgdGhpcy5zY2FuUHJvZ3Jlc3MsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuc2NhbkxpbmVHZngubGluZVN0eWxlKDMsIDB4MzVlMmQyLCAwLjkyKTtcbiAgICAgICAgdGhpcy5zY2FuTGluZUdmeC5saW5lQmV0d2VlbihcbiAgICAgICAgICB0aGlzLmJlbmNoQ2VudGVyWCAtIHNwYW4sXG4gICAgICAgICAgeSxcbiAgICAgICAgICB0aGlzLmJlbmNoQ2VudGVyWCArIHNwYW4sXG4gICAgICAgICAgeSxcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zY2FuTGluZUdmeC5maWxsU3R5bGUoMHgzNWUyZDIsIDAuMTQpO1xuICAgICAgICB0aGlzLnNjYW5MaW5lR2Z4LmZpbGxSZWN0KHRoaXMuYmVuY2hDZW50ZXJYIC0gc3BhbiwgeSAtIDE0LCBzcGFuICogMiwgMjgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEludGVyYWN0aXZlIE1hZ25pZmllciBMb3VwZVxuICAgIGlmICh0aGlzLm1hZ25pZmllckVuYWJsZWQgJiYgdGhpcy5wb2ludGVySW5CZW5jaCkge1xuICAgICAgY29uc3QgbG91cGVSID0gTWF0aC5taW4oNzIsIE1hdGgubWF4KDUwLCB0aGlzLnNjYWxlLndpZHRoICogMC4wNjUpKTtcbiAgICAgIGNvbnN0IHpvb21GYWN0b3IgPSAyLjE1O1xuICAgICAgY29uc3QgZHggPSB0aGlzLnBvaW50ZXJYIC0gdGhpcy5iZW5jaENlbnRlclg7XG4gICAgICBjb25zdCBkeSA9IHRoaXMucG9pbnRlclkgLSB0aGlzLmJlbmNoQ2VudGVyWTtcblxuICAgICAgdGhpcy5sb3VwZU1hc2tHZnguY2xlYXIoKTtcbiAgICAgIHRoaXMubG91cGVNYXNrR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgICB0aGlzLmxvdXBlTWFza0dmeC5maWxsQ2lyY2xlKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIGxvdXBlUik7XG5cbiAgICAgIHRoaXMubG91cGVab29tU3ByaXRlXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgIC5zZXRTY2FsZSh0aGlzLmFydGlmYWN0QmFzZVNjYWxlICogem9vbUZhY3RvcilcbiAgICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICAgIHRoaXMucG9pbnRlclggLSBkeCAqIHpvb21GYWN0b3IsXG4gICAgICAgICAgdGhpcy5wb2ludGVyWSAtIGR5ICogem9vbUZhY3RvcixcbiAgICAgICAgKTtcblxuICAgICAgdGhpcy5sb3VwZVJpbmdHZnguY2xlYXIoKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5sb3VwZVJpbmdHZngubGluZVN0eWxlKDQsIDB4YzhhMDU1LCAwLjk1KTtcbiAgICAgIHRoaXMubG91cGVSaW5nR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLnBvaW50ZXJYLCB0aGlzLnBvaW50ZXJZLCBsb3VwZVIpO1xuICAgICAgdGhpcy5sb3VwZVJpbmdHZngubGluZVN0eWxlKDEuNSwgMHgzNWUyZDIsIDAuNzUpO1xuICAgICAgdGhpcy5sb3VwZVJpbmdHZnguc3Ryb2tlQ2lyY2xlKHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIGxvdXBlUiAtIDUpO1xuICAgICAgLy8gQ3Jvc3NoYWlyIHRpY2tzXG4gICAgICB0aGlzLmxvdXBlUmluZ0dmeC5saW5lQmV0d2VlbihcbiAgICAgICAgdGhpcy5wb2ludGVyWCAtIDEwLFxuICAgICAgICB0aGlzLnBvaW50ZXJZLFxuICAgICAgICB0aGlzLnBvaW50ZXJYICsgMTAsXG4gICAgICAgIHRoaXMucG9pbnRlclksXG4gICAgICApO1xuICAgICAgdGhpcy5sb3VwZVJpbmdHZngubGluZUJldHdlZW4oXG4gICAgICAgIHRoaXMucG9pbnRlclgsXG4gICAgICAgIHRoaXMucG9pbnRlclkgLSAxMCxcbiAgICAgICAgdGhpcy5wb2ludGVyWCxcbiAgICAgICAgdGhpcy5wb2ludGVyWSArIDEwLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb3VwZVpvb21TcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmxvdXBlUmluZ0dmeC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdFNlYyk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBidWlsZE1hdGhTdGVwQ2hvaWNlcyxcbiAgY29tcHV0ZUNhbGVuZGFyWWVhcixcbiAgY29tcHV0ZVJhZGlvY2FyYm9uQWdlQlAsXG4gIGZvcm1hdENhbGVuZGFyWWVhcixcbiAgZm9ybWF0RHluYXN0eVNwYW4sXG4gIGdldER5bmFzdHlCeUlkLFxuICBnZXRQcmVzdGlnZVJhbmssXG4gIGlzWWVhckluRHluYXN0eSxcbiAgU0lMS19ST0FEX0RZTkFTVElFUyxcbn0gZnJvbSAnLi4vZGF0YS9hcnRpZmFjdHMnO1xuaW1wb3J0IHR5cGUge1xuICBBcnRpZmFjdENhc2UsXG4gIEFydGlmYWN0UHJvZ3Jlc3MsXG4gIEF1ZGl0UmVjb3JkLFxuICBGb3JnZXJ5UmVhc29uLFxuICBHYW1lU2NyZWVuLFxuICBWZXJkaWN0VHlwZSxcbiAgV29ya3N0YXRpb25UYWIsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRBdWRpdDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RUYWI6ICh0YWI6IFdvcmtzdGF0aW9uVGFiKSA9PiB2b2lkO1xuICBvblNsaWRlckNoYW5nZTogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkxvY2tTcGVjdHJvbWV0ZXI6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TWF0aENob2ljZTogKGlzQ29ycmVjdDogYm9vbGVhbiwgaGludDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblNjYW5QaWdtZW50OiAoKSA9PiB2b2lkO1xuICBvblN1Ym1pdFZlcmRpY3Q6ICh2ZXJkaWN0OiBWZXJkaWN0VHlwZSwgcmVhc29uPzogRm9yZ2VyeVJlYXNvbikgPT4gdm9pZDtcbiAgb25OZXh0QXJ0aWZhY3Q6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTWFnbmlmaWVyOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlTbmFwc2hvdCB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbjtcbiAgdGltZVJlbWFpbmluZzogbnVtYmVyO1xuICBwcmVzdGlnZTogbnVtYmVyO1xuICBzY29yZTogbnVtYmVyO1xuICBiZXN0UHJlc3RpZ2U6IG51bWJlcjtcbiAgYXJ0aWZhY3RJbmRleDogbnVtYmVyO1xuICB0b3RhbEFydGlmYWN0czogbnVtYmVyO1xuICBhcnRpZmFjdDogQXJ0aWZhY3RDYXNlO1xuICBwcm9ncmVzczogQXJ0aWZhY3RQcm9ncmVzcztcbiAgYWN0aXZlVGFiOiBXb3Jrc3RhdGlvblRhYjtcbiAgbWFnbmlmaWVyQWN0aXZlOiBib29sZWFuO1xuICBtdXRlZDogYm9vbGVhbjtcbiAgbWF0aEhpbnQ6IHN0cmluZztcbiAgcmVjb3JkczogQXVkaXRSZWNvcmRbXTtcbiAgbGFzdFZlcmRpY3RSZXN1bHQ6IHtcbiAgICBjb3JyZWN0OiBib29sZWFuO1xuICAgIHByZXN0aWdlRGVsdGE6IG51bWJlcjtcbiAgICBub3RlOiBzdHJpbmc7XG4gIH0gfCBudWxsO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya3N0YXRpb25VSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIHNob3dGb3JtdWxhTW9kYWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaG93Rm9yZ2VyeVJlYXNvblBpY2tlciA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3BlQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjb3BlQW5pbVBoYXNlID0gMDtcbiAgcHJpdmF0ZSBsYXRlc3RTbmFwc2hvdDogVUlTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RTdHJ1Y3R1cmVLZXkgPSAnJztcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyByZXNldFRyYW5zaWVudFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2hvd0ZvcmdlcnlSZWFzb25QaWNrZXIgPSBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc25hcDogVUlTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMubGF0ZXN0U25hcHNob3QgPSBzbmFwO1xuXG4gICAgY29uc3Qgc3RydWN0dXJlS2V5ID0gW1xuICAgICAgc25hcC5zY3JlZW4sXG4gICAgICBzbmFwLmFydGlmYWN0SW5kZXgsXG4gICAgICBzbmFwLmFjdGl2ZVRhYixcbiAgICAgIHNuYXAucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkLFxuICAgICAgc25hcC5wcm9ncmVzcy5tYXRoU3RlcCxcbiAgICAgIHNuYXAucHJvZ3Jlc3MucGlnbWVudFNjYW5uZWQsXG4gICAgICBzbmFwLnByb2dyZXNzLnN1Ym1pdHRlZFZlcmRpY3QgPz8gJ25vbmUnLFxuICAgICAgdGhpcy5zaG93Rm9ybXVsYU1vZGFsLFxuICAgICAgdGhpcy5zaG93Rm9yZ2VyeVJlYXNvblBpY2tlcixcbiAgICAgIHNuYXAubWFnbmlmaWVyQWN0aXZlLFxuICAgICAgc25hcC5tdXRlZCxcbiAgICAgIHNuYXAubWF0aEhpbnQsXG4gICAgXS5qb2luKCd8Jyk7XG5cbiAgICBpZiAoc3RydWN0dXJlS2V5ICE9PSB0aGlzLmxhc3RTdHJ1Y3R1cmVLZXkpIHtcbiAgICAgIHRoaXMubGFzdFN0cnVjdHVyZUtleSA9IHN0cnVjdHVyZUtleTtcbiAgICAgIHRoaXMucmVidWlsZERPTShzbmFwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51cGRhdGVMaXZlUmVhZG91dHMoc25hcCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRpY2tPc2NpbGxvc2NvcGUoZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2NvcGVBbmltUGhhc2UgKz0gZHRTZWMgKiAzLjI7XG4gICAgaWYgKFxuICAgICAgdGhpcy5sYXRlc3RTbmFwc2hvdCAmJlxuICAgICAgdGhpcy5sYXRlc3RTbmFwc2hvdC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgdGhpcy5sYXRlc3RTbmFwc2hvdC5hY3RpdmVUYWIgPT09ICdzcGVjdHJvbWV0ZXInICYmXG4gICAgICB0aGlzLnNjb3BlQ2FudmFzXG4gICAgKSB7XG4gICAgICB0aGlzLmRyYXdPc2NpbGxvc2NvcGUodGhpcy5zY29wZUNhbnZhcywgdGhpcy5sYXRlc3RTbmFwc2hvdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRDbG9jayhzZWNvbmRzOiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGNvbnN0IHMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc2Vjb25kcykpO1xuICAgIGNvbnN0IG1tID0gTWF0aC5mbG9vcihzIC8gNjApO1xuICAgIGNvbnN0IHNzID0gcyAlIDYwO1xuICAgIHJldHVybiBgJHtTdHJpbmcobW0pLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNzKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gIH1cblxuICBwcml2YXRlIGdldFJlc29uYW5jZTAxKHNuYXA6IFVJU25hcHNob3QpOiBudW1iZXIge1xuICAgIGNvbnN0IGRpZmYgPSBNYXRoLmFicyhcbiAgICAgIHNuYXAucHJvZ3Jlc3Muc2xpZGVyVmFsdWUgLSBzbmFwLmFydGlmYWN0LnRhcmdldFNsaWRlclZhbHVlLFxuICAgICk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIDEgLSBkaWZmIC8gMjYpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMaXZlUmVhZG91dHMoc25hcDogVUlTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHRpbWVyRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLXRpbWVyLXZhbF0nKTtcbiAgICBpZiAodGltZXJFbCkge1xuICAgICAgdGltZXJFbC50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0Q2xvY2soc25hcC50aW1lUmVtYWluaW5nKTtcbiAgICAgIHRpbWVyRWwuY2xhc3NOYW1lID1cbiAgICAgICAgJ2h1ZC12YWwnICtcbiAgICAgICAgKHNuYXAudGltZVJlbWFpbmluZyA8PSAyMFxuICAgICAgICAgID8gJyB0aW1lci1jcml0J1xuICAgICAgICAgIDogc25hcC50aW1lUmVtYWluaW5nIDw9IDYwXG4gICAgICAgICAgICA/ICcgdGltZXItd2FybidcbiAgICAgICAgICAgIDogJycpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc1ZhbEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCdbZGF0YS1yZXMtdmFsXScpO1xuICAgIGNvbnN0IGxvY2tCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWxvY2stYnRuXScpO1xuICAgIGlmIChyZXNWYWxFbCkge1xuICAgICAgY29uc3QgcmVzUGN0ID0gTWF0aC5yb3VuZCh0aGlzLmdldFJlc29uYW5jZTAxKHNuYXApICogMTAwKTtcbiAgICAgIHJlc1ZhbEVsLnRleHRDb250ZW50ID0gc25hcC5wcm9ncmVzcy5zcGVjdHJvbWV0ZXJMb2NrZWRcbiAgICAgICAgPyBgTE9DS0VEIFx1MjAyMiAke3NuYXAuYXJ0aWZhY3QuYzE0UGVyY2VudC50b0ZpeGVkKDEpfSUgQy0xNGBcbiAgICAgICAgOiBgU2lnbmFsIE1hdGNoOiAke3Jlc1BjdH0lYDtcbiAgICB9XG4gICAgaWYgKGxvY2tCdG4gJiYgIXNuYXAucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkKSB7XG4gICAgICBjb25zdCBkaWZmID0gTWF0aC5hYnMoXG4gICAgICAgIHNuYXAucHJvZ3Jlc3Muc2xpZGVyVmFsdWUgLSBzbmFwLmFydGlmYWN0LnRhcmdldFNsaWRlclZhbHVlLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGNhbkxvY2sgPSBkaWZmIDw9IDM7XG4gICAgICBsb2NrQnRuLmRpc2FibGVkID0gIWNhbkxvY2s7XG4gICAgICBsb2NrQnRuLnRleHRDb250ZW50ID0gY2FuTG9ja1xuICAgICAgICA/ICdMT0NLIEMtMTQgUkVBRElORydcbiAgICAgICAgOiAnQUxJR04gQ1lBTiBXQVZFIFRPIEFNQkVSIFNJR05BTCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkRE9NKHNuYXA6IFVJU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3BlQ2FudmFzID0gbnVsbDtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXNjcmVlblwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZXllYnJvd1wiPlNpbGsgUm9hZCBNdXNldW0gQXV0aGVudGljYXRpb24gVW5pdDwvZGl2PlxuICAgICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlJlbGljIEZvcmVuc2ljcyBMYWI8L2gxPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgICBBdXRoZW50aWNhdGUgc3VzcGVjdGVkIGFuY2llbnQgU2lsayBSb2FkIG1hbnVzY3JpcHRzIGFuZCBicm9uemUgcmVsaWNzIGJlZm9yZSB0aGUgbXVzZXVtIGF1ZGl0IGRlYWRsaW5lLiBNZWFzdXJlIENhcmJvbi0xNCBkZWNheSwgc29sdmUgbG9nYXJpdGhtaWMgZGF0ZXMsIGFuZCBleHBvc2UgbW9kZXJuIHN5bnRoZXRpYyBmb3JnZXJpZXMuXG4gICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNoaXBcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtbnVtXCI+U1RFUCAwMTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInAtbGFiZWxcIj5DLTE0IFNwZWN0cm9tZXRlcjwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItY2hpcFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1udW1cIj5TVEVQIDAyPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1sYWJlbFwiPkxvZyBEZWNheSBDYXJkczwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItY2hpcFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1udW1cIj5TVEVQIDAzPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicC1sYWJlbFwiPlBpZ21lbnQgJmFtcDsgRXJhPC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIGlkPVwiYnRuLXN0YXJ0LWF1ZGl0XCI+QmVnaW4gQXVkaXQgQmF0Y2g8L2J1dHRvbj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIHNuYXAuYmVzdFByZXN0aWdlID4gMFxuICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJ0aXRsZS1iZXN0XCI+QmVzdCBBdWRpdCBQcmVzdGlnZTogJHtzbmFwLmJlc3RQcmVzdGlnZX0gKCR7Z2V0UHJlc3RpZ2VSYW5rKHNuYXAuYmVzdFByZXN0aWdlKX0pPC9kaXY+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5yb290XG4gICAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LWF1ZGl0JylcbiAgICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydEF1ZGl0KCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgY29uc3QgY29ycmVjdENvdW50ID0gc25hcC5yZWNvcmRzLmZpbHRlcigocikgPT4gci5jb3JyZWN0KS5sZW5ndGg7XG4gICAgICBjb25zdCB0b3RhbCA9IHNuYXAudG90YWxBcnRpZmFjdHM7XG4gICAgICBjb25zdCBhY2N1cmFjeSA9IHRvdGFsID4gMCA/IE1hdGgucm91bmQoKGNvcnJlY3RDb3VudCAvIHRvdGFsKSAqIDEwMCkgOiAwO1xuICAgICAgY29uc3QgcmFuayA9IGdldFByZXN0aWdlUmFuayhzbmFwLnByZXN0aWdlKTtcbiAgICAgIGNvbnN0IHRpbWVkT3V0ID0gc25hcC50aW1lUmVtYWluaW5nIDw9IDAgJiYgc25hcC5yZWNvcmRzLmxlbmd0aCA8IHRvdGFsO1xuXG4gICAgICBjb25zdCByb3dzSHRtbCA9IHNuYXAucmVjb3Jkc1xuICAgICAgICAubWFwKFxuICAgICAgICAgIChyKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImF1ZGl0LXJvd1wiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLXBhcmNobWVudClcIj4ke3IudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTFweDtmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2NvbG9yOnZhcigtLXBhcmNobWVudC1tdXRlZClcIj5cbiAgICAgICAgICAgICAgICAke3IuY2xhaW1lZER5bmFzdHl9IFx1MjAyMiAke3IuZXhwZWN0ZWRWZXJkaWN0LnRvVXBwZXJDYXNlKCl9JHtcbiAgICAgICAgICAgICAgICAgIHIuZXhwZWN0ZWRSZWFzb24gPT09ICdkYXRlX21pc21hdGNoJ1xuICAgICAgICAgICAgICAgICAgICA/ICcgKERhdGUgTWlzbWF0Y2gpJ1xuICAgICAgICAgICAgICAgICAgICA6IHIuZXhwZWN0ZWRSZWFzb24gPT09ICdzeW50aGV0aWNfcGlnbWVudCdcbiAgICAgICAgICAgICAgICAgICAgICA/ICcgKFN5bnRoZXRpYyBQaWdtZW50KSdcbiAgICAgICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMnB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjoke1xuICAgICAgICAgICAgICByLmNvcnJlY3QgPyAndmFyKC0tZW1lcmFsZCknIDogJ3ZhcigtLWNyaW1zb24pJ1xuICAgICAgICAgICAgfVwiPiR7ci5jb3JyZWN0ID8gJ1ZFUklGSUVEJyA6ICdNSVNTRUQnfSAoJHtyLnByZXN0aWdlRGVsdGEgPj0gMCA/ICcrJyA6ICcnfSR7ci5wcmVzdGlnZURlbHRhfSk8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGAsXG4gICAgICAgIClcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyXCI+JHtcbiAgICAgICAgICAgICAgdGltZWRPdXQgPyAnQXVkaXQgRnVuZGluZyBEZWFkbGluZSBSZWFjaGVkJyA6ICdNdXNldW0gQXVkaXQgQmF0Y2ggQ29tcGxldGUnXG4gICAgICAgICAgICB9PC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCIgc3R5bGU9XCJmb250LXNpemU6MzBweDt0ZXh0LWFsaWduOmNlbnRlcjttYXJnaW4tYm90dG9tOjZweFwiPiR7cmFua308L2gyPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2dhcDoxNHB4O2ZsZXgtd3JhcDp3cmFwO21hcmdpbi1ib3R0b206MTBweFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj48c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPlByZXN0aWdlPC9zcGFuPjxzcGFuIGNsYXNzPVwiaHVkLXZhbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tY3lhbilcIj4ke3NuYXAucHJlc3RpZ2V9LzEwMDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+PHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5BY2N1cmFjeTwvc3Bhbj48c3BhbiBjbGFzcz1cImh1ZC12YWxcIiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpXCI+JHtjb3JyZWN0Q291bnR9LyR7dG90YWx9ICgke2FjY3VyYWN5fSUpPC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj48c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPlNjb3JlPC9zcGFuPjxzcGFuIGNsYXNzPVwiaHVkLXZhbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpXCI+JHtzbmFwLnNjb3JlfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImF1ZGl0LXN1bW1hcnktbGlzdFwiPiR7cm93c0h0bWwgfHwgJzxkaXYgY2xhc3M9XCJhdWRpdC1yb3dcIj5ObyBhcnRpZmFjdHMgc3RhbXBlZCBiZWZvcmUgZGVhZGxpbmUuPC9kaXY+J308L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJ0ZXh0LWFsaWduOmNlbnRlclwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktY3RhXCIgaWQ9XCJidG4tcmVwbGF5LWF1ZGl0XCI+QXVkaXQgTmV3IEJhdGNoPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5yb290XG4gICAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlcGxheS1hdWRpdCcpXG4gICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnRBdWRpdCgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQTEFZSU5HIEhVRCArIFdPUktTVEFUSU9OXG4gICAgY29uc3QgYXJ0ID0gc25hcC5hcnRpZmFjdDtcbiAgICBjb25zdCBwcm9nID0gc25hcC5wcm9ncmVzcztcbiAgICBjb25zdCBjbGFpbWVkRHluYXN0eSA9IGdldER5bmFzdHlCeUlkKGFydC5jbGFpbWVkRHluYXN0eUlkKTtcbiAgICBjb25zdCByYW5rID0gZ2V0UHJlc3RpZ2VSYW5rKHNuYXAucHJlc3RpZ2UpO1xuICAgIGNvbnN0IHRpbWVyQ2xhc3MgPVxuICAgICAgc25hcC50aW1lUmVtYWluaW5nIDw9IDIwXG4gICAgICAgID8gJyB0aW1lci1jcml0J1xuICAgICAgICA6IHNuYXAudGltZVJlbWFpbmluZyA8PSA2MFxuICAgICAgICAgID8gJyB0aW1lci13YXJuJ1xuICAgICAgICAgIDogJyc7XG5cbiAgICBjb25zdCB0YWJDb250ZW50SHRtbCA9XG4gICAgICBzbmFwLmFjdGl2ZVRhYiA9PT0gJ3NwZWN0cm9tZXRlcidcbiAgICAgICAgPyB0aGlzLnJlbmRlclNwZWN0cm9tZXRlclRhYihzbmFwKVxuICAgICAgICA6IHNuYXAuYWN0aXZlVGFiID09PSAnbWF0aCdcbiAgICAgICAgICA/IHRoaXMucmVuZGVyTWF0aFRhYihzbmFwKVxuICAgICAgICAgIDogdGhpcy5yZW5kZXJQaWdtZW50VGltZWxpbmVUYWIoc25hcCk7XG5cbiAgICBjb25zdCB2ZXJkaWN0Rm9vdGVySHRtbCA9IHRoaXMucmVuZGVyVmVyZGljdEZvb3RlcihzbmFwKTtcbiAgICBjb25zdCBmb3JtdWxhTW9kYWxIdG1sID0gdGhpcy5zaG93Rm9ybXVsYU1vZGFsXG4gICAgICA/IHRoaXMucmVuZGVyRm9ybXVsYU1vZGFsKClcbiAgICAgIDogJyc7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRvcC1odWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5RdWV1ZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbFwiPiR7c25hcC5hcnRpZmFjdEluZGV4ICsgMX0gLyAke3NuYXAudG90YWxBcnRpZmFjdHN9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5BdWRpdDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbCR7dGltZXJDbGFzc31cIiBkYXRhLXRpbWVyLXZhbD4ke3RoaXMuZm9ybWF0Q2xvY2soc25hcC50aW1lUmVtYWluaW5nKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPlByZXN0aWdlPC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInByZXN0aWdlLWJhci13cmFwXCI+PGRpdiBjbGFzcz1cInByZXN0aWdlLWJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3NuYXAucHJlc3RpZ2V9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1jeWFuKVwiPiR7c25hcC5wcmVzdGlnZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpXCI+JHtyYW5rfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXAgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImljb24tYnRuICR7dGhpcy5zaG93Rm9ybXVsYU1vZGFsID8gJ2FjdGl2ZScgOiAnJ31cIiBpZD1cImJ0bi1mb3JtdWxhXCIgdGl0bGU9XCJGb3JtdWxhIFJlZmVyZW5jZVwiPj8gRm9ybXVsYTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1tdXRlXCIgdGl0bGU9XCJUb2dnbGUgQXVkaW9cIj4ke3NuYXAubXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvIE9uJ308L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cIndvcmtzcGFjZS1ncmlkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiZW5jaC1jb2x1bW5cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWZhY3QtZG9zc2llciBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9zc2llci1jYXRcIj5DQVRBTE9HICR7YXJ0LmNhdGFsb2dOb308L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9zc2llci1keW5hc3R5LWJhZGdlXCI+Q2xhaW1lZDogJHtjbGFpbWVkRHluYXN0eS5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwiZG9zc2llci10aXRsZVwiPiR7YXJ0LnRpdGxlfTwvaDI+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImRvc3NpZXItbWV0YVwiPiR7YXJ0Lm1hdGVyaWFsfSBcdTIwMTQgJHthcnQucHJvdmVuYW5jZU5vdGV9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJlbmNoLWJvdHRvbS1jb250cm9scyBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJpY29uLWJ0biAke3NuYXAubWFnbmlmaWVyQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ31cIiBpZD1cImJ0bi1tYWduaWZpZXJcIj5cbiAgICAgICAgICAgICAgJHtzbmFwLm1hZ25pZmllckFjdGl2ZSA/ICdMb3VwZTogT04nIDogJ01hZ25pZnkgUmVsaWMnfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmVuY2gtY2hpcFwiPlxuICAgICAgICAgICAgICBDLTE0OiA8c3Ryb25nPiR7cHJvZy5zcGVjdHJvbWV0ZXJMb2NrZWQgPyBgJHthcnQuYzE0UGVyY2VudC50b0ZpeGVkKDEpfSVgIDogJ1BlbmRpbmcnfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmVuY2gtY2hpcFwiPlxuICAgICAgICAgICAgICBEYXRlOiA8c3Ryb25nPiR7cHJvZy5jb21wdXRlZENhbGVuZGFyWWVhciAhPT0gbnVsbCA/IGZvcm1hdENhbGVuZGFyWWVhcihwcm9nLmNvbXB1dGVkQ2FsZW5kYXJZZWFyKSA6ICdVbnNvbHZlZCd9PC9zdHJvbmc+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGFzaWRlIGNsYXNzPVwid29ya3N0YXRpb24tcGFuZWwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC10YWJzXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInN0ZXAtdGFiICR7c25hcC5hY3RpdmVUYWIgPT09ICdzcGVjdHJvbWV0ZXInID8gJ2FjdGl2ZScgOiAnJ30gJHtwcm9nLnNwZWN0cm9tZXRlckxvY2tlZCA/ICdkb25lJyA6ICcnfVwiIGRhdGEtdGFiPVwic3BlY3Ryb21ldGVyXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9uZS1kb3RcIj48L3NwYW4+MS4gQy0xNFxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInN0ZXAtdGFiICR7c25hcC5hY3RpdmVUYWIgPT09ICdtYXRoJyA/ICdhY3RpdmUnIDogJyd9ICR7cHJvZy5tYXRoU3RlcCA+PSA0ID8gJ2RvbmUnIDogJyd9XCIgZGF0YS10YWI9XCJtYXRoXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9uZS1kb3RcIj48L3NwYW4+Mi4gTWF0aFxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInN0ZXAtdGFiICR7c25hcC5hY3RpdmVUYWIgPT09ICdwaWdtZW50JyA/ICdhY3RpdmUnIDogJyd9ICR7cHJvZy5waWdtZW50U2Nhbm5lZCA/ICdkb25lJyA6ICcnfVwiIGRhdGEtdGFiPVwicGlnbWVudFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvbmUtZG90XCI+PC9zcGFuPjMuIEVyYSAmYW1wOyBEeWVcbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRhYi1ib2R5XCI+JHt0YWJDb250ZW50SHRtbH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidmVyZGljdC1mb290ZXJcIj4ke3ZlcmRpY3RGb290ZXJIdG1sfTwvZGl2PlxuICAgICAgICA8L2FzaWRlPlxuICAgICAgPC9kaXY+XG4gICAgICAke2Zvcm11bGFNb2RhbEh0bWx9XG4gICAgYDtcblxuICAgIHRoaXMuYmluZFBsYXlpbmdFdmVudHMoc25hcCk7XG5cbiAgICBpZiAoc25hcC5hY3RpdmVUYWIgPT09ICdzcGVjdHJvbWV0ZXInKSB7XG4gICAgICB0aGlzLnNjb3BlQ2FudmFzID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTENhbnZhc0VsZW1lbnQ+KCcjc3BlYy1zY29wZS1jYW52YXMnKTtcbiAgICAgIGlmICh0aGlzLnNjb3BlQ2FudmFzKSB7XG4gICAgICAgIHRoaXMuZHJhd09zY2lsbG9zY29wZSh0aGlzLnNjb3BlQ2FudmFzLCBzbmFwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNwZWN0cm9tZXRlclRhYihzbmFwOiBVSVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICBjb25zdCBwcm9nID0gc25hcC5wcm9ncmVzcztcbiAgICBjb25zdCByZXNQY3QgPSBNYXRoLnJvdW5kKHRoaXMuZ2V0UmVzb25hbmNlMDEoc25hcCkgKiAxMDApO1xuICAgIGNvbnN0IGNhbkxvY2sgPVxuICAgICAgTWF0aC5hYnMocHJvZy5zbGlkZXJWYWx1ZSAtIHNuYXAuYXJ0aWZhY3QudGFyZ2V0U2xpZGVyVmFsdWUpIDw9IDM7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInNjb3BlLWNhbnZhcy13cmFwXCI+XG4gICAgICAgIDxjYW52YXMgaWQ9XCJzcGVjLXNjb3BlLWNhbnZhc1wiIHdpZHRoPVwiNDIwXCIgaGVpZ2h0PVwiMTM4XCI+PC9jYW52YXM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY29wZS1sZWdlbmRcIj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKVwiPlx1MjVDRiBTYW1wbGUgQy0xNCBEZWNheTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+XHUyNUNGIFR1bmFibGUgQmVhbTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInNjb3BlLXJlYWRvdXQtcm93XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+U3BlY3Ryb21ldGVyPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWxcIiBzdHlsZT1cImNvbG9yOiR7cHJvZy5zcGVjdHJvbWV0ZXJMb2NrZWQgPyAndmFyKC0tZW1lcmFsZCknIDogJ3ZhcigtLWN5YW4pJ31cIiBkYXRhLXJlcy12YWw+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHByb2cuc3BlY3Ryb21ldGVyTG9ja2VkXG4gICAgICAgICAgICAgID8gYExPQ0tFRCBcdTIwMjIgJHtzbmFwLmFydGlmYWN0LmMxNFBlcmNlbnQudG9GaXhlZCgxKX0lIEMtMTRgXG4gICAgICAgICAgICAgIDogYFNpZ25hbCBNYXRjaDogJHtyZXNQY3R9JWBcbiAgICAgICAgICB9XG4gICAgICAgIDwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWNvbnRyb2xzXCI+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibnVkZ2UtYnRuXCIgaWQ9XCJidG4tbnVkZ2UtbWludXNcIiAke3Byb2cuc3BlY3Ryb21ldGVyTG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgPGlucHV0XG4gICAgICAgICAgdHlwZT1cInJhbmdlXCJcbiAgICAgICAgICBtaW49XCI1XCJcbiAgICAgICAgICBtYXg9XCI5NVwiXG4gICAgICAgICAgc3RlcD1cIjFcIlxuICAgICAgICAgIHZhbHVlPVwiJHtwcm9nLnNsaWRlclZhbHVlfVwiXG4gICAgICAgICAgY2xhc3M9XCJzcGVjLXNsaWRlclwiXG4gICAgICAgICAgaWQ9XCJzcGVjLXNsaWRlci1pbnB1dFwiXG4gICAgICAgICAgJHtwcm9nLnNwZWN0cm9tZXRlckxvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ31cbiAgICAgICAgLz5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJudWRnZS1idG5cIiBpZD1cImJ0bi1udWRnZS1wbHVzXCIgJHtwcm9nLnNwZWN0cm9tZXRlckxvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ30+KzwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG5cbiAgICAgICR7XG4gICAgICAgIHByb2cuc3BlY3Ryb21ldGVyTG9ja2VkXG4gICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJsb2NrLWJ0biBsb2NrZWRcIiBpZD1cImJ0bi1nb3RvLW1hdGhcIj5DLTE0ID0gJHtzbmFwLmFydGlmYWN0LmMxNFBlcmNlbnQudG9GaXhlZCgxKX0lIE1FQVNVUkVEIFx1MjE5MiBTT0xWRSBMT0cgREFURTwvYnV0dG9uPmBcbiAgICAgICAgICA6IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxvY2stYnRuXCIgaWQ9XCJidG4tbG9jay1zcGVjXCIgZGF0YS1sb2NrLWJ0biAke2NhbkxvY2sgPyAnJyA6ICdkaXNhYmxlZCd9PiR7XG4gICAgICAgICAgICAgIGNhbkxvY2sgPyAnTE9DSyBDLTE0IFJFQURJTkcnIDogJ0FMSUdOIENZQU4gV0FWRSBUTyBBTUJFUiBTSUdOQUwnXG4gICAgICAgICAgICB9PC9idXR0b24+YFxuICAgICAgfVxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1hdGhUYWIoc25hcDogVUlTbmFwc2hvdCk6IHN0cmluZyB7XG4gICAgY29uc3QgcHJvZyA9IHNuYXAucHJvZ3Jlc3M7XG4gICAgY29uc3QgYXJ0ID0gc25hcC5hcnRpZmFjdDtcblxuICAgIGlmICghcHJvZy5zcGVjdHJvbWV0ZXJMb2NrZWQpIHtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtYXRoLWZvcm11bGEtc3RyaXBcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO3BhZGRpbmc6MThweCAxMnB4XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKTtmb250LXdlaWdodDo3MDA7bWFyZ2luLWJvdHRvbTo2cHhcIj5DLTE0IFJlYWRpbmcgUmVxdWlyZWQgRmlyc3Q8L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0tcGFyY2htZW50LW11dGVkKTttYXJnaW4tYm90dG9tOjEycHhcIj5cbiAgICAgICAgICAgIEFsaWduIHRoZSBzcGVjdHJvbWV0ZXIgYmVhbSBvbiBTdGVwIDEgdG8gbWVhc3VyZSB0aGUgc2FtcGxlXHUyMDE5cyByZW1haW5pbmcgQ2FyYm9uLTE0IHBlcmNlbnRhZ2UgKE4gLyBOXHUyMDgwKS5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxvY2stYnRuXCIgaWQ9XCJidG4tYmFjay1zcGVjXCI+T3BlbiBDLTE0IFNwZWN0cm9tZXRlcjwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgY29uc3QgcmF0aW8gPSAoYXJ0LmMxNFBlcmNlbnQgLyAxMDApLnRvRml4ZWQoMyk7XG4gICAgY29uc3QgbG5WYWwgPSBNYXRoLmxvZyhhcnQuYzE0UGVyY2VudCAvIDEwMCkudG9GaXhlZCgzKTtcbiAgICBjb25zdCBhZ2VCUCA9IGNvbXB1dGVSYWRpb2NhcmJvbkFnZUJQKGFydC5jMTRQZXJjZW50KTtcbiAgICBjb25zdCBjYWxZZWFyID0gY29tcHV0ZUNhbGVuZGFyWWVhcihhcnQuYzE0UGVyY2VudCk7XG5cbiAgICBjb25zdCBwaWxscyA9IFtcbiAgICAgIHsgbGFiZWw6ICcxLiBOL05cdTIwODAnLCB2YWw6IHByb2cubWF0aFN0ZXAgPiAwID8gcmF0aW8gOiAnXHUyMDE0JyB9LFxuICAgICAgeyBsYWJlbDogJzIuIGxuKCknLCB2YWw6IHByb2cubWF0aFN0ZXAgPiAxID8gbG5WYWwgOiAnXHUyMDE0JyB9LFxuICAgICAgeyBsYWJlbDogJzMuIEFnZSBCUCcsIHZhbDogcHJvZy5tYXRoU3RlcCA+IDIgPyBgJHthZ2VCUH1gIDogJ1x1MjAxNCcgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICc0LiBZZWFyJyxcbiAgICAgICAgdmFsOiBwcm9nLm1hdGhTdGVwID4gMyA/IGZvcm1hdENhbGVuZGFyWWVhcihjYWxZZWFyKSA6ICdcdTIwMTQnLFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgY29uc3QgcGlsbHNIdG1sID0gcGlsbHNcbiAgICAgIC5tYXAoKHAsIGkpID0+IHtcbiAgICAgICAgY29uc3QgY2xzID1cbiAgICAgICAgICBpIDwgcHJvZy5tYXRoU3RlcFxuICAgICAgICAgICAgPyAnZG9uZSdcbiAgICAgICAgICAgIDogaSA9PT0gcHJvZy5tYXRoU3RlcFxuICAgICAgICAgICAgICA/ICdjdXJyZW50J1xuICAgICAgICAgICAgICA6ICcnO1xuICAgICAgICByZXR1cm4gYDxkaXYgY2xhc3M9XCJtYXRoLXNsb3QtcGlsbCAke2Nsc31cIj48ZGl2PiR7cC5sYWJlbH08L2Rpdj48c3Ryb25nPiR7cC52YWx9PC9zdHJvbmc+PC9kaXY+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBpZiAocHJvZy5tYXRoU3RlcCA+PSA0KSB7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0aC1zbG90cy1wcm9ncmVzc1wiPiR7cGlsbHNIdG1sfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWF0aC1zb2x2ZWQtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1sYWJlbFwiIHN0eWxlPVwiY29sb3I6dmFyKC0tZW1lcmFsZClcIj5SYWRpb2NhcmJvbiBDYWxlbmRhciBEYXRlIFNvbHZlZDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXRoLXNvbHZlZC15ZWFyXCI+JHtmb3JtYXRDYWxlbmRhclllYXIoY2FsWWVhcil9PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjExcHg7Y29sb3I6dmFyKC0tcGFyY2htZW50LW11dGVkKTttYXJnaW4tYm90dG9tOjEwcHhcIj5cbiAgICAgICAgICAgIHQgPSBcdTIyMTI1LDczMCBcdTAwRDcgbG4oJHtyYXRpb30pIFx1MDBGNyBsbigyKSA9ICR7YWdlQlAudG9Mb2NhbGVTdHJpbmcoKX0geXIgQlBcbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxvY2stYnRuIGxvY2tlZFwiIGlkPVwiYnRuLWdvdG8tcGlnbWVudFwiPkNyb3NzLUNoZWNrIFBpZ21lbnQgJmFtcDsgVGltZWxpbmUgXHUyMTkyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBjb25zdCBzdGVwRGF0YSA9IGJ1aWxkTWF0aFN0ZXBDaG9pY2VzKGFydCwgcHJvZy5tYXRoU3RlcCk7XG4gICAgY29uc3QgY2FyZHNIdG1sID0gc3RlcERhdGEuY2hvaWNlc1xuICAgICAgLm1hcChcbiAgICAgICAgKGMsIGlkeCkgPT4gYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1hdGgtY2FyZC1idG5cIiBkYXRhLW1hdGgtY2hvaWNlPVwiJHtpZHh9XCI+XG4gICAgICAgICAgJHtjLmxhYmVsfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1hdGgtc2xvdHMtcHJvZ3Jlc3NcIj4ke3BpbGxzSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtYXRoLWZvcm11bGEtc3RyaXBcIj5cbiAgICAgICAgPGRpdj50ID0gXHUyMjEyNSw3MzAgXHUwMEQ3IGxuKE4gLyBOXHUyMDgwKSBcdTAwRjcgbG4oMikgJm5ic3A7fCZuYnNwOyBOIC8gTlx1MjA4MCA9IDxzcGFuIGNsYXNzPVwiZXEtaGlnaGxpZ2h0XCI+JHthcnQuYzE0UGVyY2VudC50b0ZpeGVkKDEpfSU8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjRweDtjb2xvcjp2YXIoLS1hbWJlcilcIj5BY3RpdmUgU2xvdDogPHNwYW4gY2xhc3M9XCJlcS1oaWdobGlnaHRcIj4ke3N0ZXBEYXRhLmVxdWF0aW9uU2xvdH08L3NwYW4+PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxwIGNsYXNzPVwibWF0aC1wcm9tcHRcIj4ke3N0ZXBEYXRhLnByb21wdH08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwibWF0aC1jYXJkcy1ncmlkXCI+JHtjYXJkc0h0bWx9PC9kaXY+XG4gICAgICAke3NuYXAubWF0aEhpbnQgPyBgPGRpdiBjbGFzcz1cIm1hdGgtaGludC1ib3hcIj4ke3NuYXAubWF0aEhpbnR9PC9kaXY+YCA6ICcnfVxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpZ21lbnRUaW1lbGluZVRhYihzbmFwOiBVSVNuYXBzaG90KTogc3RyaW5nIHtcbiAgICBjb25zdCBhcnQgPSBzbmFwLmFydGlmYWN0O1xuICAgIGNvbnN0IHByb2cgPSBzbmFwLnByb2dyZXNzO1xuICAgIGNvbnN0IGNsYWltZWQgPSBnZXREeW5hc3R5QnlJZChhcnQuY2xhaW1lZER5bmFzdHlJZCk7XG5cbiAgICBjb25zdCBwaWdtZW50SHRtbCA9IHByb2cucGlnbWVudFNjYW5uZWRcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGlnbWVudC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBpZ21lbnQtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6OHB4XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlnbWVudC1zd2F0Y2hcIiBzdHlsZT1cImJhY2tncm91bmQ6JHthcnQucGlnbWVudC5zd2F0Y2hIZXh9XCI+PC9zcGFuPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LXNpemU6MTVweDtjb2xvcjp2YXIoLS1wYXJjaG1lbnQpXCI+JHthcnQucGlnbWVudC5uYW1lfTwvc3Ryb25nPlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMXB4O2NvbG9yOnZhcigtLXBhcmNobWVudC1tdXRlZClcIj4ke2FydC5waWdtZW50LmZvcm11bGF9PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpZ21lbnQtYmFkZ2UgJHthcnQucGlnbWVudC5pc1N5bnRoZXRpYyA/ICdzeW50aGV0aWMnIDogJ25hdHVyYWwnfVwiPlxuICAgICAgICAgICAgICAke2FydC5waWdtZW50LmlzU3ludGhldGljID8gJ1NZTlRIRVRJQycgOiAnSElTVE9SSUNBTCd9XG4gICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLXBhcmNobWVudCk7bGluZS1oZWlnaHQ6MS4zNTttYXJnaW4tYm90dG9tOjRweFwiPiR7YXJ0LnBpZ21lbnQuZXJhTm90ZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6MTFweDtjb2xvcjp2YXIoLS1jeWFuKVwiPlxuICAgICAgICAgICAgUGVha3M6ICR7YXJ0LnBpZ21lbnQuc3BlY3RyYWxQZWFrc05tLmpvaW4oJ25tLCAnKX1ubSBcdTIwMjIgJHthcnQucGlnbWVudC5taWNyb0Rlc2NyaXB0aW9ufVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIDogYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicGlnbWVudC1jYXJkXCIgc3R5bGU9XCJ0ZXh0LWFsaWduOmNlbnRlclwiPlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjp2YXIoLS1wYXJjaG1lbnQtbXV0ZWQpO21hcmdpbi1ib3R0b206OHB4XCI+XG4gICAgICAgICAgICBSdW4gbWljcm8tUmFtYW4gbGFzZXIgc3BlY3Ryb3Njb3B5IG9uIHRoZSBhcnRpZmFjdFx1MjAxOXMgcGlnbWVudCBhbmQgcGF0aW5hIHNhbXBsZS5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxvY2stYnRuXCIgaWQ9XCJidG4tc2Nhbi1waWdtZW50XCI+UlVOIFBJR01FTlQgU1BFQ1RSVU0gU0NBTjwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAvLyBJbnRlcmFjdGl2ZSBTaWxrIFJvYWQgRHluYXN0eSBUaW1lbGluZSAoLTMwMCB0byAxOTUwKVxuICAgIGNvbnN0IG1pblkgPSAtMzAwO1xuICAgIGNvbnN0IG1heFkgPSAxOTUwO1xuICAgIGNvbnN0IHRvUGN0ID0gKHk6IG51bWJlcikgPT5cbiAgICAgIE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKCh5IC0gbWluWSkgLyAobWF4WSAtIG1pblkpKSAqIDEwMCkpO1xuXG4gICAgY29uc3QgYmFyc0h0bWwgPSBTSUxLX1JPQURfRFlOQVNUSUVTLm1hcCgoZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBsZWZ0ID0gdG9QY3QoZC5zdGFydFllYXIpO1xuICAgICAgY29uc3QgcmlnaHQgPSB0b1BjdChkLmVuZFllYXIpO1xuICAgICAgY29uc3QgdG9wID0gMTYgKyAoaWR4ICUgNCkgKiAxODtcbiAgICAgIGNvbnN0IGlzQ2xhaW1lZCA9IGQuaWQgPT09IGFydC5jbGFpbWVkRHluYXN0eUlkO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdlxuICAgICAgICAgIGNsYXNzPVwiZHluYXN0eS1iYXIgJHtpc0NsYWltZWQgPyAnY2xhaW1lZCcgOiAnJ31cIlxuICAgICAgICAgIHN0eWxlPVwibGVmdDoke2xlZnR9JTt3aWR0aDoke01hdGgubWF4KDYsIHJpZ2h0IC0gbGVmdCl9JTt0b3A6JHt0b3B9cHg7YmFja2dyb3VuZDoke2QuY29sb3J9XCJcbiAgICAgICAgICB0aXRsZT1cIiR7ZC5uYW1lfTogJHtmb3JtYXREeW5hc3R5U3BhbihkKX1cIlxuICAgICAgICA+JHtkLm5hbWUucmVwbGFjZSgnIER5bmFzdHknLCAnJykucmVwbGFjZSgnIEVtcGlyZScsICcnKS5yZXBsYWNlKCcgRXJhJywgJycpfTwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIGxldCBwaW5IdG1sID0gJyc7XG4gICAgbGV0IG1hdGNoU3VtbWFyeSA9IGA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLXBhcmNobWVudC1tdXRlZClcIj5Tb2x2ZSBTdGVwIDIgTG9nIE1hdGggdG8gcGxvdCB0aGUgQy0xNCBkYXRlIHBpbi48L3NwYW4+YDtcblxuICAgIGlmIChwcm9nLmNvbXB1dGVkQ2FsZW5kYXJZZWFyICE9PSBudWxsKSB7XG4gICAgICBjb25zdCBwaW5MZWZ0ID0gdG9QY3QocHJvZy5jb21wdXRlZENhbGVuZGFyWWVhcik7XG4gICAgICBjb25zdCBtYXRjaGVzQ2xhaW0gPSBpc1llYXJJbkR5bmFzdHkoXG4gICAgICAgIHByb2cuY29tcHV0ZWRDYWxlbmRhclllYXIsXG4gICAgICAgIGFydC5jbGFpbWVkRHluYXN0eUlkLFxuICAgICAgKTtcbiAgICAgIHBpbkh0bWwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aW1lbGluZS1waW5cIiBzdHlsZT1cImxlZnQ6JHtwaW5MZWZ0fSVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGltZWxpbmUtcGluLWxhYmVsXCI+JHtmb3JtYXRDYWxlbmRhclllYXIocHJvZy5jb21wdXRlZENhbGVuZGFyWWVhcil9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIG1hdGNoU3VtbWFyeSA9IG1hdGNoZXNDbGFpbVxuICAgICAgICA/IGA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpO2ZvbnQtd2VpZ2h0OjcwMFwiPlx1MjcxMyBEYXRlICgke2Zvcm1hdENhbGVuZGFyWWVhcihwcm9nLmNvbXB1dGVkQ2FsZW5kYXJZZWFyKX0pIG1hdGNoZXMgJHtjbGFpbWVkLm5hbWV9ICgke2Zvcm1hdER5bmFzdHlTcGFuKGNsYWltZWQpfSk8L3NwYW4+YFxuICAgICAgICA6IGA8c3BhbiBzdHlsZT1cImNvbG9yOiNmZjgwODA7Zm9udC13ZWlnaHQ6NzAwXCI+XHUyNzE1IERhdGUgTWlzbWF0Y2ghICR7Zm9ybWF0Q2FsZW5kYXJZZWFyKHByb2cuY29tcHV0ZWRDYWxlbmRhclllYXIpfSBmYWxscyBvdXRzaWRlICR7Y2xhaW1lZC5uYW1lfSAoJHtmb3JtYXREeW5hc3R5U3BhbihjbGFpbWVkKX0pPC9zcGFuPmA7XG4gICAgfVxuXG4gICAgcmV0dXJuIGBcbiAgICAgICR7cGlnbWVudEh0bWx9XG4gICAgICA8ZGl2IGNsYXNzPVwidGltZWxpbmUtYm94XCI+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47YWxpZ24taXRlbXM6Y2VudGVyO2dhcDo2cHg7ZmxleC13cmFwOndyYXBcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPlNpbGsgUm9hZCBEeW5hc3R5IFRpbWVsaW5lPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6MTBweDtjb2xvcjp2YXIoLS1hbWJlcilcIj5DbGFpbWVkOiAke2NsYWltZWQubmFtZX0gKCR7Zm9ybWF0RHluYXN0eVNwYW4oY2xhaW1lZCl9KTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aW1lbGluZS10cmFja1wiPlxuICAgICAgICAgICR7YmFyc0h0bWx9XG4gICAgICAgICAgJHtwaW5IdG1sfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpbWVsaW5lLWF4aXNcIj5cbiAgICAgICAgICA8c3Bhbj4zMDAgQkNFPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPjI1MCBDRTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj44MDAgQ0U8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+MTM1MCBDRTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj4xOTUwIENFPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O21hcmdpbi10b3A6NnB4O2xpbmUtaGVpZ2h0OjEuMzVcIj4ke21hdGNoU3VtbWFyeX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZlcmRpY3RGb290ZXIoc25hcDogVUlTbmFwc2hvdCk6IHN0cmluZyB7XG4gICAgaWYgKHNuYXAubGFzdFZlcmRpY3RSZXN1bHQpIHtcbiAgICAgIGNvbnN0IHIgPSBzbmFwLmxhc3RWZXJkaWN0UmVzdWx0O1xuICAgICAgY29uc3QgaXNMYXN0ID0gc25hcC5hcnRpZmFjdEluZGV4ID49IHNuYXAudG90YWxBcnRpZmFjdHMgLSAxO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1iYW5uZXIgJHtyLmNvcnJlY3QgPyAnb2snIDogJ2JhZCd9XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXJcIj5cbiAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxM3B4O2NvbG9yOiR7XG4gICAgICAgICAgICAgIHIuY29ycmVjdCA/ICd2YXIoLS1lbWVyYWxkKScgOiAnI2ZmOGU4ZSdcbiAgICAgICAgICAgIH1cIj4ke3IuY29ycmVjdCA/ICdBVVRIRU5USUNBVElPTiBBQ0NVUkFURScgOiAnQVVESVQgRVJST1InfSAoJHtcbiAgICAgICAgICAgICAgci5wcmVzdGlnZURlbHRhID49IDAgPyAnKycgOiAnJ1xuICAgICAgICAgICAgfSR7ci5wcmVzdGlnZURlbHRhfSBQcmVzdGlnZSk8L3N0cm9uZz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEyLjVweDtsaW5lLWhlaWdodDoxLjM1O2NvbG9yOnZhcigtLXBhcmNobWVudClcIj4ke3Iubm90ZX08L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInByaW1hcnktY3RhXCIgc3R5bGU9XCJwYWRkaW5nOjlweCAxOHB4O2ZvbnQtc2l6ZToxNXB4O21pbi1oZWlnaHQ6NDJweDt3aWR0aDoxMDAlXCIgaWQ9XCJidG4tbmV4dC1hcnRpZmFjdFwiPlxuICAgICAgICAgICAgJHtpc0xhc3QgPyAnVmlldyBGaW5hbCBBdWRpdCBSZXZpZXcnIDogJ0luc3BlY3QgTmV4dCBBcnRpZmFjdCBcdTIxOTInfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2hvd0ZvcmdlcnlSZWFzb25QaWNrZXIpIHtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFzb24tcGlja2VyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYXNvbi1waWNrZXItbGFiZWxcIj5TZWxlY3QgUHJpbWFyeSBGb3JnZXJ5IEV2aWRlbmNlOjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWFzb24tYnRuLXJvd1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJyZWFzb24tYnRuXCIgaWQ9XCJidG4tcmVhc29uLWRhdGVcIj5EYXRlIE1pc21hdGNoPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInJlYXNvbi1idG5cIiBpZD1cImJ0bi1yZWFzb24tcGlnbWVudFwiPlN5bnRoZXRpYyBQaWdtZW50PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOm5vbmU7Ym9yZGVyOm5vbmU7Y29sb3I6dmFyKC0tcGFyY2htZW50LW11dGVkKTtmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMXB4O2N1cnNvcjpwb2ludGVyO3BhZGRpbmc6MnB4XCIgaWQ9XCJidG4tcmVhc29uLWNhbmNlbFwiPkNhbmNlbDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgY29uc3QgYXJ0ID0gc25hcC5hcnRpZmFjdDtcbiAgICBjb25zdCBwcm9nID0gc25hcC5wcm9ncmVzcztcbiAgICBjb25zdCBjbGFpbWVkID0gZ2V0RHluYXN0eUJ5SWQoYXJ0LmNsYWltZWREeW5hc3R5SWQpO1xuICAgIGNvbnN0IGRhdGVTdGF0dXMgPVxuICAgICAgcHJvZy5jb21wdXRlZENhbGVuZGFyWWVhciA9PT0gbnVsbFxuICAgICAgICA/IHsgdGV4dDogJ1Vuc29sdmVkJywgY29sb3I6ICd2YXIoLS1wYXJjaG1lbnQtbXV0ZWQpJyB9XG4gICAgICAgIDogaXNZZWFySW5EeW5hc3R5KHByb2cuY29tcHV0ZWRDYWxlbmRhclllYXIsIGFydC5jbGFpbWVkRHluYXN0eUlkKVxuICAgICAgICAgID8ge1xuICAgICAgICAgICAgICB0ZXh0OiBgJHtmb3JtYXRDYWxlbmRhclllYXIocHJvZy5jb21wdXRlZENhbGVuZGFyWWVhcil9IFx1MjcxM2AsXG4gICAgICAgICAgICAgIGNvbG9yOiAndmFyKC0tZW1lcmFsZCknLFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDoge1xuICAgICAgICAgICAgICB0ZXh0OiBgJHtmb3JtYXRDYWxlbmRhclllYXIocHJvZy5jb21wdXRlZENhbGVuZGFyWWVhcil9IFx1MjcxNWAsXG4gICAgICAgICAgICAgIGNvbG9yOiAnI2ZmOGU4ZScsXG4gICAgICAgICAgICB9O1xuXG4gICAgY29uc3QgcGlnbWVudFN0YXR1cyA9ICFwcm9nLnBpZ21lbnRTY2FubmVkXG4gICAgICA/IHsgdGV4dDogJ1Vuc2Nhbm5lZCcsIGNvbG9yOiAndmFyKC0tcGFyY2htZW50LW11dGVkKScgfVxuICAgICAgOiBhcnQucGlnbWVudC5pc1N5bnRoZXRpY1xuICAgICAgICA/IHsgdGV4dDogYCR7YXJ0LnBpZ21lbnQubmFtZX0gXHUyNzE1YCwgY29sb3I6ICcjZmY4ZThlJyB9XG4gICAgICAgIDogeyB0ZXh0OiBgJHthcnQucGlnbWVudC5uYW1lfSBcdTI3MTNgLCBjb2xvcjogJ3ZhcigtLWVtZXJhbGQpJyB9O1xuXG4gICAgY29uc3QgZXZpZGVuY2VTdW1tYXJ5SHRtbCA9IGBcbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgzLG1pbm1heCgwLDFmcikpO2dhcDo2cHg7bWFyZ2luLWJvdHRvbToycHhcIj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImJhY2tncm91bmQ6cmdiYSgxNiwyNCwzNCwwLjg1KTtib3JkZXI6MXB4IHNvbGlkIHJnYmEoMjAwLDE2MCw4NSwwLjIyKTtib3JkZXItcmFkaXVzOjZweDtwYWRkaW5nOjVweCA3cHhcIj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6OXB4O2NvbG9yOnZhcigtLXBhcmNobWVudC1tdXRlZCk7dGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlXCI+Qy0xNCBSYXRpbzwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjoke3Byb2cuc3BlY3Ryb21ldGVyTG9ja2VkID8gJ3ZhcigtLWN5YW4pJyA6ICd2YXIoLS1wYXJjaG1lbnQtbXV0ZWQpJ31cIj4ke3Byb2cuc3BlY3Ryb21ldGVyTG9ja2VkID8gYCR7YXJ0LmMxNFBlcmNlbnQudG9GaXhlZCgxKX0lYCA6ICdQZW5kaW5nJ308L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOnJnYmEoMTYsMjQsMzQsMC44NSk7Ym9yZGVyOjFweCBzb2xpZCByZ2JhKDIwMCwxNjAsODUsMC4yMik7Ym9yZGVyLXJhZGl1czo2cHg7cGFkZGluZzo1cHggN3B4XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjlweDtjb2xvcjp2YXIoLS1wYXJjaG1lbnQtbXV0ZWQpO3RleHQtdHJhbnNmb3JtOnVwcGVyY2FzZVwiPlZzICR7Y2xhaW1lZC5uYW1lLnNwbGl0KCcgJylbMF19PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjExcHg7Zm9udC13ZWlnaHQ6NzAwO2NvbG9yOiR7ZGF0ZVN0YXR1cy5jb2xvcn1cIj4ke2RhdGVTdGF0dXMudGV4dH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOnJnYmEoMTYsMjQsMzQsMC44NSk7Ym9yZGVyOjFweCBzb2xpZCByZ2JhKDIwMCwxNjAsODUsMC4yMik7Ym9yZGVyLXJhZGl1czo2cHg7cGFkZGluZzo1cHggN3B4XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjlweDtjb2xvcjp2YXIoLS1wYXJjaG1lbnQtbXV0ZWQpO3RleHQtdHJhbnNmb3JtOnVwcGVyY2FzZVwiPlBpZ21lbnQ8L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6MTFweDtmb250LXdlaWdodDo3MDA7Y29sb3I6JHtwaWdtZW50U3RhdHVzLmNvbG9yfTt3aGl0ZS1zcGFjZTpub3dyYXA7b3ZlcmZsb3c6aGlkZGVuO3RleHQtb3ZlcmZsb3c6ZWxsaXBzaXNcIj4ke3BpZ21lbnRTdGF0dXMudGV4dH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgICR7ZXZpZGVuY2VTdW1tYXJ5SHRtbH1cbiAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LWJ0bi1yb3dcIj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ2ZXJkaWN0LWJ0biBhdXRoZW50aWNcIiBpZD1cImJ0bi1zdGFtcC1hdXRoZW50aWNcIj5TVEFNUCBBVVRIRU5USUM8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ2ZXJkaWN0LWJ0biBmb3JnZXJ5XCIgaWQ9XCJidG4tc3RhbXAtZm9yZ2VyeVwiPlNUQU1QIEZPUkdFUlk8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZvcm11bGFNb2RhbCgpOiBzdHJpbmcge1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIiBpZD1cImZvcm11bGEtbW9kYWwtYmdcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiBzdHlsZT1cIm1heC13aWR0aDo0NjBweFwiPlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47YWxpZ24taXRlbXM6Y2VudGVyO21hcmdpbi1ib3R0b206MTBweFwiPlxuICAgICAgICAgICAgPGgzIHN0eWxlPVwibWFyZ2luOjA7Zm9udC1zaXplOjIycHg7Y29sb3I6dmFyKC0tYnJhc3MtYnJpZ2h0KVwiPkZvcmVuc2ljIEZpZWxkIEd1aWRlPC9oMz5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1jbG9zZS1mb3JtdWxhXCI+Q2xvc2U8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWF0aC1mb3JtdWxhLXN0cmlwXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjEycHhcIj5cbiAgICAgICAgICAgIDxkaXY+PHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+Q2FyYm9uLTE0IEhhbGYtTGlmZTo8L3N0cm9uZz4gVFx1MDBCRCA9IDUsNzMwIHllYXJzPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo2cHhcIj48c3Ryb25nIHN0eWxlPVwiY29sb3I6dmFyKC0tY3lhbilcIj5EZWNheSBGb3JtdWxhOjwvc3Ryb25nPiB0ID0gXHUyMjEyNSw3MzAgXHUwMEQ3IGxuKE4gLyBOXHUyMDgwKSBcdTAwRjcgbG4oMik8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjZweFwiPjxzdHJvbmcgc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj5Db25zdGFudHM6PC9zdHJvbmc+IGxuKDIpIFx1MjI0OCAwLjY5MyAmbmJzcDt8Jm5ic3A7IFx1MjIxMjUsNzMwIC8gbG4oMikgXHUyMjQ4IFx1MjIxMjgsMjY3PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo2cHhcIj48c3Ryb25nIHN0eWxlPVwiY29sb3I6dmFyKC0tZW1lcmFsZClcIj5DYWxlbmRhciBEYXRlOjwvc3Ryb25nPiBZZWFyID0gMTk1MCBcdTIyMTIgdCAobmVnYXRpdmUgPSBCQ0UpPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgc3R5bGU9XCJmb250LXNpemU6MTRweDtsaW5lLWhlaWdodDoxLjQ1O2NvbG9yOnZhcigtLXBhcmNobWVudC1tdXRlZCk7bWFyZ2luOjBcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+V2F0Y2ggZm9yIGNsZXZlciBmb3JnZXJpZXM6PC9zdHJvbmc+IFNvbWUgZm9yZ2VycyBwYWludCBtb2Rlcm4gc3ludGhldGljIHBpZ21lbnRzIChzdWNoIGFzIDxlbT5QcnVzc2lhbiBCbHVlPC9lbT4sIDE3MDYgQ0UsIG9yIDxlbT5DYWRtaXVtIFllbGxvdzwvZW0+LCAxODE3IENFKSBvbnRvIGdlbnVpbmVseSBhbmNpZW50IGJsYW5rIHBhcmNobWVudCEgQWx3YXlzIGNoZWNrIDxzdHJvbmc+Ym90aDwvc3Ryb25nPiB0aGUgQy0xNCB0aW1lbGluZSBkYXRlIGFuZCB0aGUgcGlnbWVudCBzcGVjdHJ1bSBiZWZvcmUgc3RhbXBpbmcuXG4gICAgICAgICAgPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmRQbGF5aW5nRXZlbnRzKHNuYXA6IFVJU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1mb3JtdWxhJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zaG93Rm9ybXVsYU1vZGFsID0gIXRoaXMuc2hvd0Zvcm11bGFNb2RhbDtcbiAgICAgIHRoaXMucmVuZGVyKHNuYXApO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtZm9ybXVsYScpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNob3dGb3JtdWxhTW9kYWwgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXIoc25hcCk7XG4gICAgICB9KTtcbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjZm9ybXVsYS1tb2RhbC1iZycpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgaWYgKChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuaWQgPT09ICdmb3JtdWxhLW1vZGFsLWJnJykge1xuICAgICAgICAgIHRoaXMuc2hvd0Zvcm11bGFNb2RhbCA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMucmVuZGVyKHNuYXApO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgIHRoaXMucm9vdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1hZ25pZmllcicpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU1hZ25pZmllcigpKTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtdGFiXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgV29ya3N0YXRpb25UYWI7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RUYWIodGFiKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gU3BlY3Ryb21ldGVyIGNvbnRyb2xzXG4gICAgY29uc3Qgc2xpZGVyID1cbiAgICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCcjc3BlYy1zbGlkZXItaW5wdXQnKTtcbiAgICBzbGlkZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNsaWRlckNoYW5nZShOdW1iZXIoc2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290XG4gICAgICAucXVlcnlTZWxlY3RvcignI2J0bi1udWRnZS1taW51cycpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uU2xpZGVyQ2hhbmdlKE1hdGgubWF4KDUsIHNuYXAucHJvZ3Jlc3Muc2xpZGVyVmFsdWUgLSAxKSk7XG4gICAgICB9KTtcbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLW51ZGdlLXBsdXMnKVxuICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vblNsaWRlckNoYW5nZShNYXRoLm1pbig5NSwgc25hcC5wcm9ncmVzcy5zbGlkZXJWYWx1ZSArIDEpKTtcbiAgICAgIH0pO1xuICAgIHRoaXMucm9vdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbG9jay1zcGVjJylcbiAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uTG9ja1NwZWN0cm9tZXRlcigpKTtcbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLWdvdG8tbWF0aCcpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNlbGVjdFRhYignbWF0aCcpKTtcbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLWJhY2stc3BlYycpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNlbGVjdFRhYignc3BlY3Ryb21ldGVyJykpO1xuXG4gICAgLy8gTWF0aCBjaG9pY2UgYnV0dG9uc1xuICAgIGlmIChcbiAgICAgIHNuYXAuYWN0aXZlVGFiID09PSAnbWF0aCcgJiZcbiAgICAgIHNuYXAucHJvZ3Jlc3Muc3BlY3Ryb21ldGVyTG9ja2VkICYmXG4gICAgICBzbmFwLnByb2dyZXNzLm1hdGhTdGVwIDwgNFxuICAgICkge1xuICAgICAgY29uc3Qgc3RlcERhdGEgPSBidWlsZE1hdGhTdGVwQ2hvaWNlcyhcbiAgICAgICAgc25hcC5hcnRpZmFjdCxcbiAgICAgICAgc25hcC5wcm9ncmVzcy5tYXRoU3RlcCxcbiAgICAgICk7XG4gICAgICB0aGlzLnJvb3RcbiAgICAgICAgLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1tYXRoLWNob2ljZV0nKVxuICAgICAgICAuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0Lm1hdGhDaG9pY2UpO1xuICAgICAgICAgICAgY29uc3QgY2hvaWNlID0gc3RlcERhdGEuY2hvaWNlc1tpZHhdO1xuICAgICAgICAgICAgaWYgKCFjaG9pY2UpIHJldHVybjtcbiAgICAgICAgICAgIGlmICghY2hvaWNlLmlzQ29ycmVjdCkge1xuICAgICAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgICAgICAgc2V0VGltZW91dCgoKSA9PiBidG4uY2xhc3NMaXN0LnJlbW92ZSgnd3JvbmcnKSwgMzUwKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuY2Iub25TZWxlY3RNYXRoQ2hvaWNlKGNob2ljZS5pc0NvcnJlY3QsIGNob2ljZS5oaW50KTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yb290XG4gICAgICAucXVlcnlTZWxlY3RvcignI2J0bi1nb3RvLXBpZ21lbnQnKVxuICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TZWxlY3RUYWIoJ3BpZ21lbnQnKSk7XG5cbiAgICAvLyBQaWdtZW50IHNjYW5cbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXNjYW4tcGlnbWVudCcpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNjYW5QaWdtZW50KCkpO1xuXG4gICAgLy8gVmVyZGljdCBidXR0b25zXG4gICAgdGhpcy5yb290XG4gICAgICAucXVlcnlTZWxlY3RvcignI2J0bi1zdGFtcC1hdXRoZW50aWMnKVxuICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdWJtaXRWZXJkaWN0KCdhdXRoZW50aWMnKSk7XG5cbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YW1wLWZvcmdlcnknKVxuICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zaG93Rm9yZ2VyeVJlYXNvblBpY2tlciA9IHRydWU7XG4gICAgICAgIHRoaXMucmVuZGVyKHNuYXApO1xuICAgICAgfSk7XG5cbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlYXNvbi1kYXRlJylcbiAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hvd0ZvcmdlcnlSZWFzb25QaWNrZXIgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jYi5vblN1Ym1pdFZlcmRpY3QoJ2ZvcmdlcnknLCAnZGF0ZV9taXNtYXRjaCcpO1xuICAgICAgfSk7XG5cbiAgICB0aGlzLnJvb3RcbiAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlYXNvbi1waWdtZW50JylcbiAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hvd0ZvcmdlcnlSZWFzb25QaWNrZXIgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jYi5vblN1Ym1pdFZlcmRpY3QoJ2ZvcmdlcnknLCAnc3ludGhldGljX3BpZ21lbnQnKTtcbiAgICAgIH0pO1xuXG4gICAgdGhpcy5yb290XG4gICAgICAucXVlcnlTZWxlY3RvcignI2J0bi1yZWFzb24tY2FuY2VsJylcbiAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hvd0ZvcmdlcnlSZWFzb25QaWNrZXIgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXIoc25hcCk7XG4gICAgICB9KTtcblxuICAgIHRoaXMucm9vdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1hcnRpZmFjdCcpXG4gICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk5leHRBcnRpZmFjdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09zY2lsbG9zY29wZShjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzbmFwOiBVSVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSBjYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBkYXJrIG9zY2lsbG9zY29wZSBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTMsIDIyNiwgMjEwLCAwLjEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDM1KSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gaDsgeSArPSAyOCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY29uc3QgYXJ0ID0gc25hcC5hcnRpZmFjdDtcbiAgICBjb25zdCB0YXJnZXROb3JtID0gYXJ0LnRhcmdldFNsaWRlclZhbHVlIC8gMTAwO1xuICAgIGNvbnN0IHBsYXllck5vcm0gPSBzbmFwLnByb2dyZXNzLnNsaWRlclZhbHVlIC8gMTAwO1xuICAgIGNvbnN0IHJlcyA9IHRoaXMuZ2V0UmVzb25hbmNlMDEoc25hcCk7XG5cbiAgICBjb25zdCBkcmF3RGVjYXlXYXZlID0gKFxuICAgICAgbm9ybTogbnVtYmVyLFxuICAgICAgc3Ryb2tlU3R5bGU6IHN0cmluZyxcbiAgICAgIGdsb3dDb2xvcjogc3RyaW5nLFxuICAgICAgbGluZVdpZHRoOiBudW1iZXIsXG4gICAgKSA9PiB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc3Ryb2tlU3R5bGU7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBnbG93Q29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHgubGluZVdpZHRoID0gbGluZVdpZHRoO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuXG4gICAgICBjb25zdCBkZWNheUsgPSAwLjggKyBub3JtICogMi4yO1xuICAgICAgY29uc3QgZnJlcSA9IGFydC53YXZlRnJlcSArIChub3JtIC0gdGFyZ2V0Tm9ybSkgKiA2LjU7XG5cbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gMykge1xuICAgICAgICBjb25zdCB1ID0geCAvIHc7XG4gICAgICAgIGNvbnN0IGVudiA9IE1hdGguZXhwKC1kZWNheUsgKiB1ICogMS4xNSk7XG4gICAgICAgIGNvbnN0IGNhcnJpZXIgPSBNYXRoLnNpbihcbiAgICAgICAgICB1ICogTWF0aC5QSSAqIDIgKiBmcmVxICsgYXJ0LndhdmVQaGFzZSArIHRoaXMuc2NvcGVBbmltUGhhc2UsXG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IHkgPSBoICogMC44NCAtIGVudiAqIChoICogMC41NikgKyBjYXJyaWVyICogZW52ICogMTQ7XG4gICAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH07XG5cbiAgICAvLyBBbWJlciBzYW1wbGUgc2lnbmFsXG4gICAgZHJhd0RlY2F5V2F2ZSh0YXJnZXROb3JtLCAnI2Y0YTgzYicsICcjZjRhODNiJywgMi4yKTtcblxuICAgIC8vIEN5YW4gdHVuYWJsZSBwbGF5ZXIgYmVhbSAodHVybnMgZW1lcmFsZCB3aGVuIGxvY2tlZClcbiAgICBjb25zdCBiZWFtQ29sb3IgPSBzbmFwLnByb2dyZXNzLnNwZWN0cm9tZXRlckxvY2tlZFxuICAgICAgPyAnIzNmZDI4YSdcbiAgICAgIDogcmVzID4gMC44OFxuICAgICAgICA/ICcjN2VmY2YwJ1xuICAgICAgICA6ICcjMzVlMmQyJztcbiAgICBkcmF3RGVjYXlXYXZlKHBsYXllck5vcm0sIGJlYW1Db2xvciwgYmVhbUNvbG9yLCAyLjUpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxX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
